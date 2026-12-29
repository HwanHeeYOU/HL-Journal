# Design — HL Journal Integrated

## 1. 아키텍처 개요

```
사용자
  │
  ▼
[무드 체크인 /]
  │  MoodCheckIn 저장
  ▼
[일기 작성 /write]
  │  JournalEntry 저장 (PII 마스킹)
  ▼
[위기 필터 /api/crisis-check]  ──→ 위기 감지 시 → CrisisScreen
  │  통과
  ▼
[방향 선택 DirectionPicker]
  │  ReflectChoiceLog 기록 + JournalEntry.direction 갱신
  ├── SAVOR ──→ /api/savor → SavorResult 저장 → SavorView
  └── REFRAME ─→ /api/reframe → CBTInsight 저장 → InsightPanel
```

---

## 2. 데이터 모델

### 현재 Prisma 스키마 요약 (변경 없음 — 이미 통합 완료)

| 모델 | 역할 |
|---|---|
| `User` | 사용자 계정 (cuid PK) |
| `MoodCheckIn` | 무드 체크인 기록. `emotionTags[]`, `intensity(0–100)`, `emotionIntensities(Json)` |
| `JournalEntry` | 원본 일기. `content`, `mood`, `tags[]`, `direction(SAVOR\|REFRAME\|null)`, `crisisFlag` |
| `CBTInsight` | Reframe 결과. `entrySummary`, `bookInsights(Json)` — JournalEntry와 1:1 |
| `SavorResult` | Savor 결과. `lensId`, `lensStatement`, `angle`, `frameworkIds[]`, `reflectionLog(Json)` — JournalEntry와 1:1 |
| `ReflectChoiceLog` | 방향 선택/거절 로그. 사용자에게 노출 안 함 |
| `MongleProfile` | Mongle 스킨/소품/방 설정. 현재 `skinId`만 활성 |

### 감정 체계

9종 Mood enum: `Anxious | Overwhelmed | Calm | Sad | Energetic | Hopeful | Happy | Angry | NotSure`

`MoodCheckIn.emotionIntensities(Json)` 으로 세부 감정 강도 저장. shape:
```ts
{ joy?: number; calm?: number; sadness?: number; anxiety?: number }
```

---

## 3. API 엔드포인트 구조

### 일기 작성 파이프라인

```
POST /api/entries          — 일기 저장 (PII 마스킹 포함)
POST /api/crisis-check     — 위기 필터 (규칙 기반, LLM 없음)
POST /api/reflect-choice   — 방향 선택 기록 + JournalEntry.direction 갱신
POST /api/savor            — Savor AI 성찰 생성
PATCH /api/savor           — Savor confirmedAnswer 저장
POST /api/reframe          — Reframe CBT 성찰 생성 (Pinecone + Gemini)
PATCH /api/reframe         — Reframe reflectionAnswer 저장
```

### 보조 엔드포인트

```
POST /api/context          — 실시간 해시태그 추천 (debounce 0.9s, gemini-flash-lite)
GET  /api/entries          — 일기 목록 조회
GET  /api/entries/[id]     — 일기 상세 조회
GET  /api/insights         — 감정 추이 / 아카이브
GET  /api/insight          — CBTInsight 조회 (레거시 호환)
POST /api/insight          — CBTInsight 생성 (레거시 — /api/reframe 선호)
GET/PATCH /api/user        — 사용자 설정
```

### API 공통 규칙

- **PII 마스킹**: `entryText`가 Gemini/Pinecone에 전달되기 전 `maskPII()` 필수
- **위기 재검사**: `/api/savor`, `/api/reframe`은 서버에서 `looksLikeCrisis()`를 한 번 더 실행 (방어적 중복)
- **저장 결과 재활용**: `regenerate: false`이면 기존 `CBTInsight`/`SavorResult`를 반환
- **인용구 검증**: `evidence`는 서버에서 원문 포함 여부를 확인하고 없으면 `null`

---

## 4. Savor 방향 상세 설계

### Lens Bank 구조 (`lib/lens-bank.ts`)

```
SOURCES      — 학술 출처 정의 (11개)
FRAMEWORKS   — 이론적 프레임워크 (14개)
ANGLES       — 성찰 각도 (8개): contrast_facets, person_lens, place_lens,
               inner_state, enabling_condition, my_part, future_seed, step_back
LENSES       — 렌즈 정의 (45개+): 7개 family
               relationship | care | environment | activity | emotion | self | value
```

### Savor AI 흐름

1. `buildSavorPrompt()` → Gemini가 `angle`과 `options[].lensIds` 후보를 반환
2. `resolveSavorReflection()` → 서버가 lens-bank에서 최종 `lensId`, `lensStatement`, `variant` 결정
3. `{person:와}`, `{place:은}` 슬롯은 일기 원문에서만 추출 (없으면 슬롯 없는 기본 variant 사용)
4. `sourcesFor(frameworkIds)` → 화면에 표시할 학술 출처 목록 반환

### Savor 응답 shape

```ts
{
  savorResultId: string;
  entryId: string;
  lensId: string;          // e.g. "relationship.shared_energy"
  lensStatement: string;   // 렌즈 은행에서 선택된 문장
  angle: string;           // e.g. "person_lens"
  frameworkIds: string[];
  reflectionLog: {
    question: string;
    acknowledgment: string;
    angle: string;
    options: ResolvedOption[];
    primaryBasis: { angleLabel, angleBasis, lensLabel, lensBasis };
    generatedAt: string;
  };
  confirmedAnswer: string | null;
  generatedAt: string;
}
```

---

## 5. Reframe 방향 상세 설계

### RAG 파이프라인

```
entryText + contexts
  │
  ▼
Gemini Embedding (768d) → Pinecone "hl-journal" index
  │  topK=3, minScore=0.5
  ▼
BookChunk[] (Burns/Beck/Carnegie)
  │
  ▼
buildFeedbackPrompt() → Gemini → FeedbackLLMOutput
  │
  ▼
toResponse() — 인용구 검증 + 필드 필터링
  │
  ▼
CBTInsight 저장
```

### BookInsight 필드 출처 규칙

| 필드 | 출처 | LLM 생성 가능? |
|---|---|---|
| `chunk`, `source`, `label`, `kind` | Pinecone 메타데이터 | ❌ |
| `keyIdea` | LLM 영어 paraphrase | ✅ |
| `evidence` | 일기 원문 구절 (서버 검증) | ✅ (검증 후) |
| `whyItRelates`, `analysis` | LLM | ✅ |
| `reflectionQuestions` | Pinecone `socraticQuestions` 기반 LLM 가공 | ✅ |
| `referenceId` | 서버가 검색된 ID로 필터 | ❌ |

---

## 6. 컴포넌트 트리

```
app/
├── page.tsx                        # 무드 체크인 (/)
├── write/page.tsx                  # 일기 작성 셸 (/write)
├── insight/page.tsx                # CBT 인사이트 개별 뷰 (/insight)
├── insights/page.tsx               # 감정 아카이브 (/insights)
└── profile/page.tsx                # 사용자 설정 (/profile)

components/
├── views/
│   ├── TodayView.tsx               # 메인 홈 (무드 체크인 포함)
│   ├── WriteView.tsx               # 일기 작성 + 방향 선택 + Savor (인라인)
│   ├── InsightView.tsx             # Reframe 결과 뷰
│   ├── InsightsView.tsx            # 아카이브 목록
│   ├── JournalView.tsx             # 과거 일기 목록
│   ├── EntryDetailView.tsx         # 일기 상세 (Savor/Reframe 결과 포함)
│   └── ProfileView.tsx             # 프로필/설정
├── direction/
│   ├── DirectionPicker.tsx         # Savor | Reframe 선택 카드 + 위기 체크
│   ├── DirectionCard.tsx           # 방향 선택 카드 1장
│   └── CrisisScreen.tsx            # 위기 감지 화면 (상담 전화 안내)
├── savor/
│   └── SavorView.tsx               # Savor 렌즈 결과 + 답변 입력
├── insight/
│   ├── InsightPanel.tsx            # CBT 북 카드 + 성찰 질문
│   └── ReflectLoader.tsx           # AI 호출 로딩 상태
├── journal/
│   ├── EntryTitleInput.tsx
│   ├── ContextSection.tsx          # 해시태그 추천 영역
│   └── VoiceInput.tsx
├── mongle/
│   └── MongleViewer.tsx            # Mongle SVG 렌더링 + 반응 문구
└── ui/
    ├── BottomNav.tsx
    ├── SpaBotomNav.tsx
    ├── SwipeTabs.tsx
    ├── JournalCardStack.tsx
    ├── MoodEmoji.tsx
    ├── CalendarPicker.tsx
    ├── ScreenHeader.tsx
    └── PageTransitionWrapper.tsx
```

---

## 7. Mongle 캐릭터 시스템

### 표정 → 앱 상태 매핑

| 표정 | 트리거 |
|---|---|
| `default` | 기본 / 아이들 |
| `happy` | Savor 렌즈 확인, 긍정 무드 (Happy/Hopeful/Energetic) |
| `focus` | Reframe 방향 선택, 성찰 질문 화면, Anxious/Overwhelmed 무드 |
| `proud` | 완료/마무리 렌즈, Discovery 해금 |
| `cozy` | 쉼/여유 렌즈, Calm 무드 |

### 스킨 테마 (10종)

기본 크림 + 복숭아/햇살/장미/살구/새싹/하늘/라벤더/민트/라테.
`MongleProfile.skinId`와 `DiscoveryTheme.id`가 연동.

---

## 8. UI 토큰

| 역할 | 값 |
|---|---|
| 배경 | `bg-cream` (#F5F2ED) |
| Primary CTA | `bg-green-deep` (#2D5016), full-width, `rounded-full` |
| 북 인용 카드 | white, `rounded-2xl`, left border accent |
| Why it relates | `bg-yellow-50` |
| 성찰 질문 | `bg-lavender-card` |
| 일기 요약 | `bg-green-card` |

---

## 9. 환경변수

```
DATABASE_URL       — Supabase Postgres (pgBouncer, port 6543)
DIRECT_URL         — Supabase Postgres (direct, port 5432)
GEMINI_API_KEY     — Google AI Studio
GEMINI_MODEL       — optional override (default: gemini-3.5-flash)
PINECONE_API_KEY
PINECONE_INDEX_NAME — "hl-journal"
PINECONE_HOST
```
