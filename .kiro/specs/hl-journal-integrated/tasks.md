# Tasks — HL Journal Integrated

현재 뼈대 구현은 완료된 상태다. 아래는 MVP 완성까지 남은 작업과 이후 확장 작업이다.

---

## Phase 1 — MVP 완성 (현재 진행 중)

### T1.1 — SavorView 완성
- [ ] `components/savor/SavorView.tsx`: 렌즈 문장 표시, 옵션 2장 카드, 답변 입력 UI
- [ ] `PATCH /api/savor` 연동 (confirmedAnswer 저장)
- [ ] Mongle `happy`/`cozy` 표정 반응 (lensId 기반 `faceForLens()` 사용)
- [ ] 출처 뱃지 표시 (`sourcesFor(frameworkIds)` 반환값 활용)
- **요구사항**: R1.5

### T1.2 — InsightPanel / Reframe 뷰 완성
- [ ] `components/insight/InsightPanel.tsx`: BookInsight 카드 렌더링
  - `keyIdea` → "Paraphrased from …" 레이블로 표시 (인용구 아님 명시)
  - `evidence` → 일기 원문 하이라이트 (null이면 미표시)
  - `whyItRelates` → `bg-yellow-50` 카드
  - `reflectionQuestion` → `bg-lavender-card` 카드
- [ ] `components/insight/ReflectLoader.tsx`: AI 호출 중 로딩 상태
- [ ] Mongle `focus` 표정 반응
- **요구사항**: R1.6

### T1.3 — EntryDetailView 완성
- [ ] `components/views/EntryDetailView.tsx`: 일기 상세 화면
  - 방향이 SAVOR면 SavorView 렌더링
  - 방향이 REFRAME이면 InsightPanel 렌더링
  - 방향 미선택 항목 재진입 처리 (DirectionPicker 재표시)
- **요구사항**: R1.4, R1.5, R1.6

### T1.4 — InsightsView / 감정 추이 아카이브
- [ ] `components/views/InsightsView.tsx`: 무드별 일기 개수, 주간/월간 추이 차트
- [ ] `GET /api/insights` 응답 shape 확정 및 프론트 연동
- [ ] `JournalCardStack` 컴포넌트로 과거 일기 리스트 표시
- **요구사항**: R1.7

### T1.5 — MoodCheckIn ↔ JournalEntry 연결
- [ ] 무드 체크인 완료 후 `/write?mood=X`로 이동할 때 `checkInId`를 쿼리 파라미터 또는 세션으로 전달
- [ ] `POST /api/entries`에서 `checkInId`를 받아 `JournalEntry.checkIn`으로 연결
- **요구사항**: R1.1, R1.2

### T1.6 — CrisisScreen 완성
- [ ] `components/direction/CrisisScreen.tsx`: 위기 자원 목록 표시 (전화번호 클릭 → 전화 연결)
- [ ] 돌아가기 버튼: 일기 작성 화면으로 복귀
- **요구사항**: R1.3

---

## Phase 2 — 품질 / 안정성

### T2.1 — Quote Verification 테스트
- [ ] `evidence` 검증 로직 단위 테스트 작성
- [ ] `evidence`가 null로 올바르게 처리되는 케이스 확인

### T2.2 — PII 마스킹 검증
- [ ] `maskPII()` 커버리지 점검 (이름, 전화번호, 이메일, 주민번호 등)
- [ ] 모든 AI 호출 경로에서 마스킹이 적용됐는지 코드 리뷰

### T2.3 — Crisis 패턴 확장
- [ ] 추가 한국어 표현 커버리지 검토
- [ ] 오탐(false positive) 케이스 문서화

### T2.4 — 에러 핸들링 통일
- [ ] AI 타임아웃 / 502 에러 시 UI 피드백 일관성
- [ ] Pinecone 검색 실패 시 graceful fallback (청크 없이도 LLM 호출 가능하게)

---

## Phase 3 — 확장 (Post-MVP)

### T3.1 — Discovery / Mongle 성장 시스템
- [ ] `lib/discoveries.ts` Discovery 테마 확장
- [ ] `MongleProfile`과 `DiscoveryTheme`의 해금 로직 연결
- [ ] 소품(ACCESSORIES) 착용 UI
- [ ] 방 꾸미기(ROOM_ITEMS) UI

### T3.2 — Savor 다양성 개선
- [ ] `recentLensIds`, `recentAngles`를 클라이언트가 전달해 중복 렌즈 방지 활성화
- [ ] 렌즈 패밀리 분포 통계 집계

### T3.3 — 스페이스 맵 / 게임 요소
- [ ] 감정/렌즈 패턴 기반 공간 맵 시각화 설계
- [ ] 뱃지/성취 시스템 설계

### T3.4 — 인증 시스템
- [ ] Supabase Auth 또는 NextAuth 연동 (현재 `useUserId` 훅은 로컬 임시 ID 사용)
- [ ] 멀티 디바이스 세션 지원

### T3.5 — NVIDIA NeMo Guardrails
- [ ] AI 안전 가드레일 실제 구현 (현재 planned 상태)
- [ ] 위기 필터와의 레이어 구조 정의

---

## 작업 우선순위 요약

```
지금 당장 → T1.1 (SavorView) + T1.2 (InsightPanel)
다음 → T1.3 (EntryDetailView) + T1.5 (CheckIn 연결)
그 다음 → T1.4 (InsightsView) + T1.6 (CrisisScreen)
안정화 → Phase 2 전체
장기 → Phase 3 (Discovery, 인증, 게임)
```
