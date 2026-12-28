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
    clue: "대화",
    title: "대화에서 힘을 얻는 사람",
    line: "편하게 이야기 나누고 이해받는 순간에 자주 감사했어요.",
    lenses: [
      "relationship.open_conversation",
      "relationship.being_understood",
      "relationship.mutual_attention",
      "relationship.authenticity",
    ],
  },
  {
    id: "together",
    clue: "함께하는 시간",
    title: "함께일 때 빛나는 사람",
    line: "같이 웃고, 곁에 있고, 다시 이어지는 순간에 자주 감사했어요.",
    lenses: [
      "relationship.shared_presence",
      "relationship.shared_energy",
      "relationship.reconnection",
      "value.belonging",
    ],
  },
  {
    id: "warmth",
    clue: "받은 다정함",
    title: "다정함을 알아보는 사람",
    line: "누군가 나를 챙겨 준 마음과 수고를 잘 알아차려요.",
    lenses: [
      "relationship.being_remembered",
      "relationship.time_given",
      "value.receiving_care",
      "value.practical_help",
    ],
  },
  {
    id: "giving",
    clue: "나눈 다정함",
    title: "곁을 챙기는 따뜻한 사람",
    line: "내가 누군가에게 힘이 되고 마음을 표현한 순간을 소중히 여겨요.",
    lenses: ["value.care", "value.contribution"],
  },
  {
    id: "focus",
    clue: "몰입과 성취",
    title: "차근차근 몰입하는 장인",
    line: "하나에 빠져들고, 조금씩 해내고, 인정받는 순간에 자주 감사했어요.",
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
    clue: "새로움과 도전",
    title: "설렘을 따라가는 탐험가",
    line: "새로운 곳과 배움, 용기 낸 순간에 자주 감사했어요.",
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
    clue: "작은 즐거움",
    title: "작은 기쁨 수집가",
    line: "맛, 소리, 분위기, 추억 같은 작은 즐거움을 잘 음미해요.",
    lenses: [
      "activity.savoring",
      "activity.sensory_pleasure",
      "activity.reminiscence",
      "environment.atmosphere",
    ],
  },
  {
    id: "rest",
    clue: "쉼과 여유",
    title: "쉼표를 아는 사람",
    line: "자연과 여유, 잠깐 멈추는 시간에 자주 감사했어요.",
    lenses: [
      "environment.nature",
      "value.balance",
      "value.time_margin",
      "environment.eased_routine",
    ],
  },
  {
    id: "self",
    clue: "나를 돌봄",
    title: "나를 다독일 줄 아는 사람",
    line: "마음이 놓이고, 나를 이해하고, 내 속도를 지키는 순간을 잘 알아차려요.",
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

/** Category (사람/장소/활동/감정/나) for a given lensId */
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
 * sorted by the canonical display order: 사람, 장소, 활동, 감정, 나.
 */
export function footprints(entries: SavorEntry[]): Array<[string, number]> {
  const CATEGORY_ORDER = ["사람", "장소", "활동", "감정", "나"];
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
