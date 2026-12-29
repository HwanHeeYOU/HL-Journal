/**
 * 감정 체크인 — valence(긍정·부정) × arousal(활성·차분) 네 갈래와 세부 감정
 *
 * 원본: gratitude-lens/app.js 의 emotionFamilies, moodValue, moodAverages 등
 * 저장 모양도 원본과 같다: { joy: 60, anxiety: 40, custom: ["후련함"] }
 */

import type { MoodType } from "@/types";

export type FamilyKey = "bright" | "cozy" | "tense" | "low";

/** { [감정 key]: 0–100, custom?: string[] } — MoodCheckIn.emotionIntensities 에 그대로 저장 */
export type Moods = Record<string, number | string[]> & { custom?: string[] };

export interface EmotionFamily {
  key: FamilyKey;
  title: string;
  color: string;
  soft: string;
  emotions: Array<[key: string, label: string, valence: number, arousal: number]>;
}

export const EMOTION_FAMILIES: EmotionFamily[] = [
  {
    key: "bright", title: "Bright and lively", color: "#E6B95E", soft: "#F6E5B8",
    emotions: [
      ["joy", "Joyful", .78, .62], ["excitement", "Excited", .72, .82], ["elation", "Elated", .86, .88],
      ["confidence", "Confident", .68, .55], ["pride", "Proud", .64, .61], ["interest", "Interested", .52, .57],
    ],
  },
  {
    key: "cozy", title: "Warm and settled", color: "#8FA879", soft: "#DDE7D1",
    emotions: [
      ["calm", "Calm", .72, -.72], ["satisfaction", "Satisfied", .66, -.32], ["relief", "Relieved", .58, -.46],
      ["gratitude", "Grateful", .78, -.28], ["love", "Loving", .88, -.12], ["tenderness", "Tender", .56, -.22],
      ["moved", "Moved", .62, .08],
    ],
  },
  {
    key: "tense", title: "Tense and wired", color: "#B791B5", soft: "#E9DCE8",
    emotions: [
      ["anxiety", "Anxious", -.64, .76], ["fear", "Afraid", -.82, .86], ["anger", "Angry", -.76, .82],
      ["irritation", "Irritated", -.56, .66], ["jealousy", "Jealous", -.64, .52], ["tension", "Tense", -.46, .72],
    ],
  },
  {
    key: "low", title: "Low and heavy", color: "#8FA7C5", soft: "#DCE5F0",
    emotions: [
      ["sadness", "Sad", -.72, -.58], ["loneliness", "Lonely", -.78, -.64], ["disappointment", "Disappointed", -.62, -.38],
      ["depression", "Depressed", -.84, -.78], ["lethargy", "Lethargic", -.66, -.86], ["fatigue", "Tired", -.42, -.74],
    ],
  },
];

export interface EmotionDef {
  key: string;
  label: string;
  valence: number;
  arousal: number;
  family: FamilyKey;
  color: string;
  soft: string;
}

export const EMOTIONS: EmotionDef[] = EMOTION_FAMILIES.flatMap((family) =>
  family.emotions.map(([key, label, valence, arousal]) => ({
    key, label, valence, arousal, family: family.key, color: family.color, soft: family.soft,
  }))
);

const BY_KEY = new Map(EMOTIONS.map((e) => [e.key, e]));

export const MAX_CUSTOM = 8;
export const MAX_CUSTOM_LEN = 20;
/** 감정을 처음 눌렀을 때의 정도 */
export const DEFAULT_INTENSITY = 50;

export const emotionByKey = (key: string) => BY_KEY.get(key) ?? null;

export function moodValue(moods: Moods | null | undefined, key: string): number {
  return Math.max(0, Math.min(100, Number(moods?.[key]) || 0));
}

export function customEmotions(moods: Moods | null | undefined): string[] {
  return Array.isArray(moods?.custom) ? moods.custom.map(String).filter(Boolean).slice(0, MAX_CUSTOM) : [];
}

export function selectedEmotions(moods: Moods | null | undefined): EmotionDef[] {
  return EMOTIONS.filter(({ key }) => Object.prototype.hasOwnProperty.call(moods ?? {}, key));
}

export function hasMoodData(moods: Moods | null | undefined): boolean {
  return selectedEmotions(moods).some(({ key }) => moodValue(moods, key) > 0) || customEmotions(moods).length > 0;
}

export function intensityLabel(value: number): string {
  if (value === 0) return "Hardly at all";
  if (value <= 25) return "A little";
  if (value <= 50) return "Somewhat";
  if (value <= 75) return "A lot";
  return "Very much";
}

/** 고른 감정 중 가장 강한 것 */
export function strongestEmotion(moods: Moods | null | undefined): (EmotionDef & { value: number }) | null {
  return selectedEmotions(moods)
    .map((e) => ({ ...e, value: moodValue(moods, e.key) }))
    .sort((a, b) => b.value - a.value)[0] ?? null;
}

/** 감정별 평균 강도 (그 감정을 고른 기록만으로 계산) */
export function moodAverages(list: Array<Moods | null>, defs: EmotionDef[] = EMOTIONS): Record<string, number> {
  return Object.fromEntries(defs.map(({ key }) => {
    const withMood = list.filter((m) => m && Object.prototype.hasOwnProperty.call(m, key));
    const sum = withMood.reduce((acc, m) => acc + moodValue(m, key), 0);
    return [key, withMood.length ? Math.round(sum / withMood.length) : 0];
  }));
}

/** 자주 고른 감정부터 */
export function topEmotions(list: Array<Moods | null>, limit = 4): EmotionDef[] {
  const counts = new Map<string, number>();
  list.forEach((m) => selectedEmotions(m).forEach(({ key }) => counts.set(key, (counts.get(key) ?? 0) + 1)));
  const averages = moodAverages(list);
  return EMOTIONS
    .filter(({ key }) => counts.has(key))
    .sort((a, b) => counts.get(b.key)! - counts.get(a.key)! || averages[b.key] - averages[a.key])
    .slice(0, limit);
}

/** 클라이언트가 보낸 값을 서버에서 다시 거른다 */
export function sanitizeMoods(raw: unknown): Moods {
  const out: Moods = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const src = raw as Record<string, unknown>;
  for (const { key } of EMOTIONS) {
    if (Object.prototype.hasOwnProperty.call(src, key) && Number.isFinite(Number(src[key]))) {
      out[key] = Math.round(Math.max(0, Math.min(100, Number(src[key]))));
    }
  }
  if (Array.isArray(src.custom)) {
    const custom = [...new Set(src.custom
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_LEN))
      .filter(Boolean))].slice(0, MAX_CUSTOM);
    if (custom.length) out.custom = custom;
  }
  return out;
}

// ── HL-Journal의 8가지 기분과 잇기 ────────────────────────────────────────────
// 움직이는 캐릭터(public/characters)와 DB의 Mood 칸을 그대로 쓰기 위한 표

const MOOD_OF_EMOTION: Record<string, MoodType> = {
  joy: "Happy", excitement: "Hopeful", elation: "Energetic", confidence: "Energetic", pride: "Happy", interest: "Hopeful",
  calm: "Calm", satisfaction: "Calm", relief: "Calm", gratitude: "Happy", love: "Happy", tenderness: "Calm", moved: "Happy",
  anxiety: "Anxious", fear: "Anxious", anger: "Angry", irritation: "Angry", jealousy: "Angry", tension: "Anxious",
  sadness: "Sad", loneliness: "Sad", disappointment: "Sad", depression: "Sad", lethargy: "Overwhelmed", fatigue: "Overwhelmed",
};

export const moodOfEmotion = (key: string): MoodType => MOOD_OF_EMOTION[key] ?? "Calm";

/** 가장 강한 감정을 기존 Mood 값 하나로 바꾼다. 고른 감정이 없으면 NotSure */
export function moodTypeOf(moods: Moods | null | undefined): MoodType | "NotSure" {
  const top = strongestEmotion(moods);
  return top && top.value > 0 ? moodOfEmotion(top.key) : "NotSure";
}

/** 긍정·부정 감정의 세기 (0–1). 방향 판단의 보조 신호로 쓴다 */
export function valenceBalance(moods: Moods | null | undefined): { positive: number; negative: number } {
  let positive = 0;
  let negative = 0;
  for (const e of selectedEmotions(moods)) {
    const v = moodValue(moods, e.key) / 100;
    if (e.valence > 0) positive = Math.max(positive, v);
    else negative = Math.max(negative, v);
  }
  return { positive, negative };
}
