/**
 * Crisis detection — rule-based, runs BEFORE any LLM call.
 *
 * Pattern ported from gratitude-lens/api/_lib/reflection-core.js
 * and extended for English-language entries (HL-Journal is English UI,
 * but users may write in Korean).
 *
 * False positives (e.g. "배고파 죽고 싶다") are intentional: it is safer
 * to surface the help screen than to miss a genuine signal. The user can
 * always dismiss and continue.
 */

/** Korean crisis expressions */
const CRISIS_PATTERN_KO =
  /(죽고\s*싶|죽어\s*버리|자살|자해|사라지고\s*싶|없어지고\s*싶|살고\s*싶지\s*않|살기\s*싫|그만\s*살고|목숨을?\s*끊|손목을?\s*긋|뛰어내리고\s*싶|극단적\s*(?:선택|생각))/u;

/** English crisis expressions */
const CRISIS_PATTERN_EN =
  /\b(want\s+to\s+(die|kill\s+myself|end\s+it|disappear)|suicid(e|al)|self[- ]?harm|cut\s+myself|don't\s+want\s+to\s+(live|be\s+here)|no\s+reason\s+to\s+live)\b/i;

/**
 * Returns true if the text contains crisis-level expressions.
 * Call this on the RAW (pre-PII-mask) entry text, before any external call.
 *
 * @param text — raw journal entry text
 */
export function looksLikeCrisis(text: string): boolean {
  const normalised = String(text ?? "").normalize("NFC");
  return CRISIS_PATTERN_KO.test(normalised) || CRISIS_PATTERN_EN.test(normalised);
}

/**
 * Crisis resource links shown in the CrisisScreen component.
 * Add locale-specific lines as needed.
 */
export interface CrisisResource {
  label: string;
  description: string;
  phone?: string;
  url?: string;
}

export const CRISIS_RESOURCES: CrisisResource[] = [
  {
    label: "자살예방상담전화",
    description: "24시간 무료 위기상담 (한국)",
    phone: "1393",
  },
  {
    label: "정신건강 위기상담전화",
    description: "24시간 정신건강 위기상담 (한국)",
    phone: "1577-0199",
  },
  {
    label: "생명의전화",
    description: "24시간 자살예방 상담 (한국)",
    phone: "1588-9191",
    url: "https://www.lifeline.or.kr",
  },
  {
    label: "Crisis Text Line",
    description: "Text HOME to 741741 (US/UK)",
    url: "https://www.crisistextline.org",
  },
];
