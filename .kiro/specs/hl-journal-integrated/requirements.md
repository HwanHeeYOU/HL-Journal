# Requirements — HL Journal Integrated

## 프로젝트 개요

**HL Journal**은 "One Entry, Two Directions" 컨셉의 AI 성찰형 저널링 웹앱이다.
사용자가 하루의 일기를 작성하면 두 가지 성찰 방향 중 하나를 직접 고른다.

- **Savor (Gratitude Lens)**: Lens Bank(연구 기반 성찰 관점 템플릿)로 좋은 경험을 음미
- **Reframe (CBT)**: Prisma + PostgreSQL + Pinecone RAG 파이프라인으로 소크라테스식 성찰 질문 제공

---

## R1 — 사용자 흐름 (User Journey)

### R1.1 무드 체크인
- **MUST**: 앱 진입 시 사용자는 현재 기분(Mood 9종)을 선택할 수 있어야 한다.
- **MUST**: 선택한 무드는 `MoodCheckIn` 테이블에 저장되며, 이후 작성하는 `JournalEntry`와 연결된다.
- **SHOULD**: 무드 선택 화면에서 Mongle 캐릭터가 무드에 반응하는 표정을 표시한다.

### R1.2 일기 작성
- **MUST**: 사용자는 제목, 본문, 무드, 태그를 입력하고 저장할 수 있어야 한다.
- **MUST**: 저장 전 `maskPII()`를 거쳐 개인정보를 마스킹한 뒤 DB에 저장한다.
- **SHOULD**: 음성 입력(SpeechRecognition)을 지원한다.
- **SHOULD**: 태그 입력 시 `/api/context`를 통해 AI 해시태그를 실시간 추천한다 (디바운스 0.9s, 최소 20자).

### R1.3 위기 표현 필터링
- **MUST**: 일기 저장 직후(방향 선택 전) `/api/crisis-check`를 호출한다.
- **MUST**: `looksLikeCrisis()`가 true를 반환하면 AI 호출을 차단하고 `CrisisScreen`을 표시한다.
- **MUST**: 위기 표현이 감지되면 `JournalEntry.crisisFlag = true`로 저장한다.
- **MUST**: 위기 감지는 LLM 없이 규칙 기반으로만 수행한다 (한국어 + 영어 패턴).

### R1.4 방향 선택
- **MUST**: 위기 감지 통과 후 사용자에게 Savor / Reframe 카드 2장을 보여준다.
- **MUST**: 사용자의 선택은 `ReflectChoiceLog`에 기록되고, `JournalEntry.direction`이 갱신된다.
- **MUST**: 선택 거절/수정 로그도 저장한다.

### R1.5 Savor 방향
- **MUST**: `/api/savor`는 Gemini가 lensId 후보를 선택하고, 서버가 `lens-bank.ts`에서 최종 문장을 결정한다. LLM이 직접 문장을 생성하지 않는다.
- **MUST**: 렌즈 슬롯(`{person:와}`, `{place:은}`)은 일기 원문에 실제로 등장하는 단어로만 채운다.
- **MUST**: Savor 결과는 `SavorResult` 테이블에 저장된다.
- **MUST**: 사용자 답변(confirmedAnswer)은 `PATCH /api/savor`로 별도 저장한다.

### R1.6 Reframe 방향
- **MUST**: `/api/reframe`은 Pinecone에서 CBT 청크 최대 3개(min score 0.5)를 검색한 뒤 Gemini에게 전달한다.
- **MUST**: LLM이 생성하는 `evidence`는 사용자 일기 원문에 실제로 존재하는 구절이어야 한다. 서버가 검증하며, 없으면 `null`로 처리한다.
- **MUST**: 결과는 `CBTInsight` 테이블에 저장되며, 재방문 시 재활용한다.
- **MUST NOT**: LLM은 `chunk`, `source`, `label`, `kind` 필드를 생성하지 않는다. Pinecone 메타데이터에서만 가져온다.

### R1.7 성찰 기록 아카이브
- **MUST**: `/insights` 페이지에서 과거 일기 목록과 무드 추이를 확인할 수 있다.
- **SHOULD**: Mongle 발견(Discovery) 테마를 통해 감사 패턴을 시각화한다.

---

## R2 — 데이터 분리 원칙

- **MUST**: 사용자 원본 일기(`JournalEntry.content`)와 AI 생성 결과(`CBTInsight`, `SavorResult`)는 별도 테이블에 저장한다.
- **MUST**: `ReflectChoiceLog`는 사용자에게 노출하지 않고 운영 데이터로만 사용한다.

---

## R3 — 안전 / PII

- **MUST**: `entryText`가 외부 LLM 또는 Pinecone에 전달되기 전에 `maskPII()`를 반드시 적용한다.
- **MUST NOT**: 사용자 감정을 임상 진단명으로 단정하지 않는다.
- **MUST NOT**: "이것은 인지왜곡입니다"와 같은 진단적 단언을 AI가 하지 않는다.

---

## R4 — 기술 스택 및 제약

- **MUST**: 모든 코드 수정 및 파일 생성은 `HL-Journal` 폴더 안에서만 한다.
- **MUST**: `gratitude-lens` 폴더는 읽기 전용 참고용이다. 절대 수정하지 않는다.
- **MUST**: Next.js 15 App Router + TypeScript + Tailwind CSS를 유지한다.
- **MUST**: Prisma 5 + Supabase PostgreSQL + Pinecone(`hl-journal` index) 구조를 유지한다.
- **MUST**: 임베딩은 `gemini-embedding-001` (768차원), LLM은 `gemini-3.5-flash` (fallback: `gemini-3.5-flash-lite`)를 사용한다.
- **MUST NOT**: `gemini-2.0-flash`를 사용하지 않는다.
- **MUST**: Pinecone 접근은 `index.documents.upsert/search`만 사용한다. `index.upsert`는 사용하지 않는다.

---

## R5 — Mongle 캐릭터

- **MUST**: Mongle은 앱 상태(writing, directionReady, savorChosen, reframeChosen, crisis 등)에 따라 반응 문구와 표정을 표시한다.
- **SHOULD**: 활성화된 Discovery 테마에 따라 Mongle 스킨 색상이 변경된다.
- **COULD**: 소품(ACCESSORIES), 방 꾸미기(ROOM_ITEMS)는 MVP 이후 범위다.
