/**
 * Gratitude Discoveries — 감사 발자국과 큰 발견
 *
 * 원본: gratitude-lens/discoveries.js (읽기 전용 참조)
 *
 * - 각 SavorResult의 lensId를 집계해 사용자가 어떤 유형의 순간에 감사하는지 보여준다.
 * - 같은 계열의 렌즈를 N일 이상 확인하면 "큰 발견"이 열리고 Mongle 스킨을 준다.
 * - 연속 기록을 요구하지 않는다 (서로 다른 날짜 수 기준).
 */

import { LENSES, FAMILY_TO_CATEGORY, type LensFamily } from "./lens-bank";

// ─── Lens → Family 매핑 ──────────────────────────────────────────────────────

/** lens ID → family 역방향 조회 */
export const LENS_FAMILY: Record<string, LensFamily> = Object.fromEntries(
  Object.entries(LENSES).map(([id, lens]) => [id, lens.family])
) as Record<string, LensFamily>;

// ─── Theme Definitions ────────────────────────────────────────────────────────

export interface DiscoveryTheme {
  id: string;
  clue: string;
  title: string;
  line: string;
  /** Lens IDs that belong to this theme */
  lenses: string[];
}

export const THEMES: DiscoveryTheme[] = [
  {
    id: "talk",
    clue: "Conversation",
    title: "someone who finds strength in conversation",
    line: "I often felt grateful when I could talk freely and feel understood.",
    lenses: [
      "relationship.open_conversation",
      "relationship.being_understood",
      "relationship.mutual_attention",
      "relationship.authenticity",
    ],
  },
  {
    id: "together",
    clue: "Time together",
    title: "someone who shines around others",
    line: "I often felt grateful for laughing together, being close, and reconnecting.",
    lenses: [
      "relationship.shared_presence",
      "relationship.shared_energy",
      "relationship.reconnection",
      "value.belonging",
    ],
  },
  {
    id: "warmth",
    clue: "Kindness received",
    title: "someone who notices kindness",
    line: "I am quick to notice the care and effort people put in for me.",
    lenses: [
      "relationship.being_remembered",
      "relationship.time_given",
      "value.receiving_care",
      "value.practical_help",
    ],
  },
  {
    id: "giving",
    clue: "Kindness given",
    title: "someone who looks after people",
    line: "I treasure the moments when I helped someone or showed that I care.",
    lenses: ["value.care", "value.contribution"],
  },
  {
    id: "focus",
    clue: "Focus and achievement",
    title: "a craftsperson who takes it step by step",
    line: "I often felt grateful for being absorbed, making progress, and being recognized.",
    lenses: [
      "activity.absorption",
      "environment.focus",
      "activity.incremental_progress",
      "activity.completion",
      "value.recognition",
    ],
  },
  {
    id: "explore",
    clue: "Newness and challenge",
    title: "an explorer who follows excitement",
    line: "I often felt grateful for new places, for learning, and for being brave.",
    lenses: [
      "relationship.shared_discovery",
      "environment.discovery",
      "activity.growth",
      "emotion.anticipation",
      "self.courage",
    ],
  },
  {
    id: "joy",
    clue: "Small pleasures",
    title: "a collector of small joys",
    line: "I savor small pleasures like tastes, sounds, moods, and memories.",
    lenses: [
      "activity.savoring",
      "activity.sensory_pleasure",
      "activity.reminiscence",
      "environment.atmosphere",
    ],
  },
  {
    id: "rest",
    clue: "Rest and space",
    title: "someone who knows when to pause",
    line: "I often felt grateful for nature, for spare time, and for short breaks.",
    lenses: [
      "environment.nature",
      "value.balance",
      "value.time_margin",
      "environment.eased_routine",
    ],
  },
  {
    id: "self",
    clue: "Caring for myself",
    title: "someone who can comfort themselves",
    line: "I notice when I feel at ease, understand myself, and keep my own pace.",
    lenses: [
      "self.support",
      "self.compassion",
      "emotion.relief",
      "emotion.mixed",
      "value.choice",
      "environment.familiarity",
    ],
  },
];

/** lens ID → theme ID 역방향 조회 */
const THEME_OF_LENS: Record<string, string> = {};
THEMES.forEach((theme) =>
  theme.lenses.forEach((lensId) => {
    THEME_OF_LENS[lensId] = theme.id;
  })
);

// ─── Thresholds ───────────────────────────────────────────────────────────────

/** 처음 큰 발견이 열리는 날 수 */
export const DISCOVER_AT = 3;
/** 발견이 깊어지는 날 수 */
export const DEEPEN_AT = 6;

// ─── Entry-compatible input type ─────────────────────────────────────────────

/**
 * Minimal shape of a saved SavorResult (or any entry with lensId + date).
 * Use this so the functions can work with Prisma query results directly.
 */
export interface SavorEntry {
  lensId: string;
  /** ISO date string — only the date part (YYYY-MM-DD) is used */
  confirmedAt: string | Date;
}

// ─── Core Functions ───────────────────────────────────────────────────────────

/** Extract YYYY-MM-DD from a date value */
function toDateString(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toISOString().slice(0, 10);
}

/** Category (People/Places/Activities/Feelings/Me) for a given lensId */
export function categoryOf(lensId: string): string {
  const family = LENS_FAMILY[lensId];
  return family ? FAMILY_TO_CATEGORY[family] : "";
}

/** Theme ID for a given lensId, or empty string */
export function themeOf(lensId: string): string {
  return THEME_OF_LENS[lensId] ?? "";
}

/**
 * Returns the count of each user-facing category across all entries,
 * sorted by the canonical display order: People, Places, Activities, Feelings, Me.
 */
export function footprints(entries: SavorEntry[]): Array<[string, number]> {
  const CATEGORY_ORDER = ["People", "Places", "Activities", "Feelings", "Me"];
  const counts = new Map<string, number>();

  for (const entry of entries) {
    const cat = categoryOf(entry.lensId);
    if (cat) counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }

  return [...counts.entries()].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a[0]);
    const ib = CATEGORY_ORDER.indexOf(b[0]);
    const rankA = ia === -1 ? CATEGORY_ORDER.length : ia;
    const rankB = ib === -1 ? CATEGORY_ORDER.length : ib;
    return rankA - rankB || b[1] - a[1];
  });
}

export interface ThemeProgress extends DiscoveryTheme {
  /** Distinct days on which a lens from this theme was confirmed */
  count: number;
  /** 0 = not discovered, 1 = discovered, 2 = deepened */
  level: 0 | 1 | 2;
  /** Day count needed for the next level, null if already maxed */
  next: number | null;
}

/**
 * Returns progress toward each theme's discovery levels,
 * counting distinct calendar days (not entry count).
 */
export function themeProgress(entries: SavorEntry[]): ThemeProgress[] {
  const days = new Map<string, Set<string>>(
    THEMES.map((t) => [t.id, new Set()])
  );

  for (const entry of entries) {
    const themeId = themeOf(entry.lensId);
    if (themeId) {
      days.get(themeId)?.add(toDateString(entry.confirmedAt));
    }
  }

  return THEMES.map((theme) => {
    const count = days.get(theme.id)?.size ?? 0;
    const level: 0 | 1 | 2 =
      count >= DEEPEN_AT ? 2 : count >= DISCOVER_AT ? 1 : 0;
    const next =
      level === 0 ? DISCOVER_AT : level === 1 ? DEEPEN_AT : null;
    return { ...theme, count, level, next };
  });
}

/**
 * Convenience map: theme ID → discovery level (0/1/2).
 */
export function discoveryLevels(
  entries: SavorEntry[]
): Record<string, 0 | 1 | 2> {
  return Object.fromEntries(
    themeProgress(entries).map((t) => [t.id, t.level])
  );
}

/** Look up a theme by ID */
export function themeById(id: string): DiscoveryTheme | null {
  return THEMES.find((t) => t.id === id) ?? null;
}
