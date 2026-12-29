# 버전 2 메모

2026-12-29 피드백을 눈으로 볼 수 있게 만든 제안용 버전입니다. 원본 저장소([HwanHeeYOU/HL-Journal](https://github.com/HwanHeeYOU/HL-Journal))는 건드리지 않았습니다.
원본의 `b7c14f7` 커밋을 바탕으로 Gratitude Lens 코드를 가져와 합쳤습니다.

원본과 달라진 곳 전체 보기: https://github.com/HwanHeeYOU/HL-Journal/compare/main...sunnypark04:HL-Journal_v2:main

## 흐름

감정 고르기 → 일기 쓰기 → 위기 확인 → AI가 방향을 정해 답변 하나 → 사용자가 검토 → 몽글이 반응

Savor/Reframe을 고르는 화면이 없어졌습니다. AI가 일기에서 좋았던 구절과 힘들었던 구절을 뽑고, 서버가 그 구절이 일기에 정말 있는지 확인한 뒤 방향을 정합니다(`lib/direction.ts`).
힘든 쪽으로 정해지면 공감, 다른 시각, 질문 순서로 답합니다. 같은 일기에 좋았던 구절이 있을 때만 "The same day also had this moment"로 보여 줍니다. 없으면 감사를 권하지 않습니다.

## 언어

화면, 감정 이름, 렌즈 문장, AI 답변, 샘플 일기는 모두 영어입니다. 일기를 한국어로 써도 답변은 영어로 나오고, 위기 확인은 영어와 한국어를 모두 봅니다.
렌즈 문장 38개 묶음은 Gratitude Lens의 한국어 문장을 옮긴 것이라 논문에 싣기 전에 사람이 한 번 검토해야 합니다.

## 어디서 온 코드인가

| 기능 | 출처 | 파일 |
|---|---|---|
| 감정 고르기 (네 갈래, 25개 감정, 정도) | Gratitude Lens | `lib/emotions.ts`, `components/write/EmotionPicker.tsx` |
| 감정에 따라 움직이는 캐릭터 8종 | HL-Journal | `public/characters` |
| 음성 입력, 태그 제안 | HL-Journal | `hooks/useSpeechRecognition.ts`, `components/journal` |
| 위기 확인 | HL-Journal | `lib/crisis.ts` (번호를 109로 바꿈) |
| Savor 렌즈 38개 | Gratitude Lens (원본에 이미 옮겨져 있던 것) | `lib/savor-prompt.ts` |
| Reframe과 책 자료 검색 | HL-Journal | `lib/reframe-prompt.ts`, `lib/book-search.ts` |
| 몽글이 방, 소품, 스킨 | Gratitude Lens | `lib/mongle-closet.ts`, `components/mongle` |
| 달력, 인사이트, 큰 발견 | Gratitude Lens | `components/views` |
| 로그인 화면 | Gratitude Lens | `components/views/AuthView.tsx` |
| 로그인 서버 | 새로 씀 | `lib/auth.ts` |

Gratitude Lens의 로그인은 Supabase Auth를 씁니다. 여기서는 키 없이도 각자 컴퓨터에서 돌려 볼 수 있게, 이미 쓰는 Postgres에 이메일과 비밀번호 해시를 저장합니다. Supabase Auth로 바꿀 때는 `lib/auth.ts`와 `app/api/auth`를 바꾸면 됩니다.

## 원본에서 고친 것

- 로그인을 넣어 각자 자기 일기만 보이게 함
- Journal 탭에서 쓰면 위기 확인을 건너뛰던 문제
- 저장에 실패해도 "Saved"가 뜨던 문제
- Savor 답이 저장되지 않던 문제
- `npm run build` 실패
- 첫 마이그레이션 파일 맨 앞의 보이지 않는 글자(BOM)

## 버전 2에서 뺀 것 (원본에는 그대로 있음)

- 방향 선택 카드, 예전 Insight 화면, 단독 페이지 `/write`, `/insight`, `/insights`, `/profile`
- 로그인 확인이 없던 예전 API: `savor`, `reframe`, `insight`, `insights`, `reflect-choice`, `crisis-check`, `user`
- 다크 모드와 매일 알림 스위치

## 셋이 정할 것

1. **방향을 누가 정하나.** 명세 R1.4는 사용자가 카드 두 장 중에서 고르게 합니다. 버전 2는 AI가 정하고, 답변 아래에 "Look at the good part instead / Look at the hard part instead"만 남겼습니다. 바꾼 기록은 `ReflectChoiceLog`에 남습니다.
2. **로그인 시기.** 명세에서는 Phase 3인데 앞으로 당겼습니다.
3. **캐릭터.** 감정 캐릭터 8종과 몽글이가 함께 나옵니다. 하나로 합칠지 정해야 합니다.

## 실행

가장 쉬운 방법은 `bash start-local.sh`입니다. 내 컴퓨터 안의 연습용 DB로 켜지고 팀 Supabase에는 연결하지 않습니다. 직접 설정하려면 아래처럼 합니다.

```bash
npm ci
# .env.example을 .env로 복사해 값을 채운 뒤
npx prisma migrate deploy   # 빈 DB일 때. 이미 표가 있는 DB는 아래 참고
npm run dev
```

- **팀 Supabase에는 아직 적용하지 마세요.** 새 칸과 `Session` 표가 생깁니다. 추가만 하고 지우지는 않지만, 먼저 연습용 DB에서 확인하는 편이 안전합니다.
- 로그인 없이 쓰던 예전 일기는 지워지지 않지만, 새 계정에는 연결되지 않아 화면에 나오지 않습니다.
- `GEMINI_API_KEY`가 없으면 답변만 나오지 않고 나머지는 됩니다.
- `PINECONE_API_KEY`가 없으면 책 자료 30개를 `data/cbt_knowledge.json`에서 직접 찾습니다.
- 로그인 화면의 "Look around with sample entries"에 나오는 일기는 모두 지어낸 것입니다. 배포할 때는 `ENABLE_SAMPLE=1`을 넣어야만 보입니다.

## 아직 안 된 것

- 실제 Gemini로 답변의 품질과 방향의 정확도를 확인하지 않았습니다. 흐름은 흉내 낸 AI 응답으로 확인했습니다.
- 비밀번호 찾기, 이메일 확인, 로그인 시도 제한이 없습니다. 실제 사용자를 받기 전에 필요합니다.
- 영어 음성 입력은 실제 마이크로 확인하지 않았습니다.
