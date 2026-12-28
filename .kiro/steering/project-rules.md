---
inclusion: always
---

# Integrated HL Journal Rules

- 모든 코드 수정 및 파일 생성은 HL-Journal 폴더 안에서만 진행한다.
- gratitude-lens 폴더는 읽기 전용(참고용)으로만 사용한다. 절대로 수정하지 않는다.
- 기술 스택은 Next.js + Prisma + PostgreSQL(Supabase) + Pinecone 구조를 유지한다.
- gratitude-lens의 인증/DB 구조는 연동하지 않고, Lens Bank(관점·문장), 25개 감정 체계, Mongle 관련 에셋/로직만 이식한다.
- 사용자 원본 저널과 AI 생성 결과(Reflection, Memory Echo)는 분리 저장한다.

# HL Journal — Project Rules

## Tech Stack
- Next.js 15 (App Router, TypeScript), Tailwind CSS — API routes in `app/api/*` (FastAPI planned, not built)
- Supabase Postgres via Prisma 5
- Pinecone `hl-journal` — document schema, field `vector` (dense, 768, cosine). Use `index.documents.upsert/search`, never `index.upsert`
- Embeddings: `gemini-embedding-001` with `outputDimensionality: 768` (`lib/embedding.ts`, shared by seed + app)
- LLM: `gemini-3.5-flash`, fallback `gemini-3.5-flash-lite` (`lib/gemini.ts`). `gemini-2.0-flash` is retired
- NVIDIA NeMo Guardrails for AI safety (planned)

## User Journey
1. `/` — Mood Check-in
2. `/write` — Guided Journaling (voice + text + tags)
3. `/insight` — Related Reading (RAG) + Reflection Question
4. `/insights` — Emotion History Dashboard

---

## RAG Architecture

### Knowledge base (`data/cbt_knowledge.json` → `npm run seed:pinecone`)
- Burns (Feeling Good), Beck (CBT Basics and Beyond), Carnegie (How to Win Friends)
- Fields: `id, source{title,author,chapter,page,edition}, distortionType, tags, text, socraticQuestions, relatedMoods`
- Content is mixed English / Korean; the app UI is English-only

### Two retrieval paths
- `/api/context` — live everyday hashtags while typing (debounce 0.9s, min 20 chars). `gemini-3.5-flash-lite` only, 3–4 tags, 1–2 words. No Pinecone, no CBT terms (server drops knowledge-base labels). CBT analysis happens only after Reflect
- `/api/insight` — Socratic feedback on Reflect. Entry + user contexts → search topK 3, min score 0.5 → one LLM call with `responseSchema`. Stored in `CBTInsight`; reopened entries reuse it

### Feedback field rules
| Field | Source |
|---|---|
| `chunk`, `source`, `label`, `kind` | Pinecone metadata — LLM must NOT generate |
| `keyIdea` | LLM English paraphrase, shown as "Paraphrased from …" — never presented as a quote |
| `evidence` | Must be an exact phrase from the user's entry — server verifies, else `null` |
| `whyItRelates`, `analysis` | LLM, factual, non-diagnostic |
| `reflectionQuestions` | Adapted from stored `socraticQuestions`; Socratic, non-diagnostic |
| `referenceId` | Server drops ids that weren't retrieved |

---

## Code Rules

### PII Safety
ALL `entryText` strings MUST pass through `maskPII()` in `lib/utils.ts`
**before** reaching any external LLM or Pinecone endpoint.

### CBT / Clinical Guardrails
- Never label the user's emotion as a clinical disorder
- Never say "this is cognitive distortion" as a diagnosis
- A user may have a valid grievance — don't assume distortion
- Reflection questions explore, never conclude

### UI Tokens (Figma)
- Background: `bg-cream` (#F5F2ED)
- Primary CTA: `bg-green-deep` (#2D5016), full-width, `rounded-full`
- Book quote card: white, `rounded-2xl`, left border accent
- Why it relates: `bg-yellow-50`
- Reflection question: `bg-lavender-card`
- Entry summary: `bg-green-card`
