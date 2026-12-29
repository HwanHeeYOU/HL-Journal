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

/** English crisis expressions. Curly apostrophes are straightened before matching */
const CRISIS_PATTERN_EN = new RegExp(
  [
    "(?:want(?:ed)?\\s+to|wanna)\\s+(?:die|disappear|end\\s+it|not\\s+(?:exist|wake\\s+up))",
    "(?:kill|killing|hang|hanging)\\s+myself",
    "(?:hurt|hurting|cut|cutting|harm|harming)\\s+myself",
    "suicid(?:e|al)",
    "self[-\\s]?harm(?:ing|ed)?",
    "(?:end|ending|take|taking)\\s+my\\s+(?:own\\s+)?life",
    "(?:wish|wished)\\s+(?:i\\s+(?:was|were)\\s+(?:dead|never\\s+born)|i(?:'d|\\s+had)\\s+never\\s+been\\s+born)",
    "better\\s+off\\s+(?:dead|without\\s+me)",
    "(?:don't|do\\s+not|didn't|did\\s+not)\\s+want\\s+to\\s+(?:live|be\\s+alive|be\\s+here|exist|wake\\s+up\\s+(?:again|anymore))",
    "no\\s+(?:reason|point)\\s+(?:to\\s+live|(?:in|to)\\s+living)",
    "not\\s+worth\\s+living|isn't\\s+worth\\s+living",
    "tired\\s+of\\s+(?:living|being\\s+alive)",
    "can(?:'t|not)\\s+go\\s+on\\s+(?:living|anymore|like\\s+this)",
  ].map((p) => `\\b${p}\\b`).join("|"),
  "i"
);

/**
 * Returns true if the text contains crisis-level expressions.
 * Call this on the RAW (pre-PII-mask) entry text, before any external call.
 *
 * @param text — raw journal entry text
 */
export function looksLikeCrisis(text: string): boolean {
  const normalised = String(text ?? "").normalize("NFC").replace(/[‘’ʼ]/g, "'");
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
  { label: "Suicide prevention hotline", description: "Korea, free, 24 hours", phone: "109" },
  { label: "Mental health crisis line", description: "Korea, 24 hours", phone: "1577-0199" },
  { label: "LifeLine Korea", description: "Korea, 24 hours", phone: "1588-9191" },
  { label: "In immediate danger", description: "Korea: ambulance 119, police 112", phone: "119" },
  { label: "Outside Korea", description: "Find a helpline in your country", url: "https://findahelpline.com" },
];
