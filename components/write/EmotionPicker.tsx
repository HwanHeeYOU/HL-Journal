"use client";

import { useState } from "react";
import { FamilyFace } from "@/components/mongle/Mongle";
import {
  DEFAULT_INTENSITY, EMOTION_FAMILIES, MAX_CUSTOM, MAX_CUSTOM_LEN,
  customEmotions, intensityLabel, moodOfEmotion, moodValue, selectedEmotions, type Moods,
} from "@/lib/emotions";
import { cn } from "@/lib/utils";

interface Props {
  moods: Moods;
  onChange: (next: Moods) => void;
}

/**
 * 감정 고르기 — 네 갈래 → 세부 감정 → 정도 (원본: gratitude-lens renderMoodCheck)
 * 누른 감정에 맞춰 HL-Journal의 움직이는 캐릭터가 바뀐다. 지금은 8종이고, 나중에 몽글의 감정 모션으로 바꾸면 된다.
 */
export default function EmotionPicker({ moods, onChange }: Props) {
  const [last, setLast] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const selected = selectedEmotions(moods);
  const custom = customEmotions(moods);
  const shown = selected.find((e) => e.key === last) ?? selected[selected.length - 1] ?? null;

  function toggle(key: string) {
    const next = { ...moods };
    if (key in next) delete next[key];
    else { next[key] = DEFAULT_INTENSITY; setLast(key); }
    onChange(next);
  }

  function addCustom() {
    const label = draft.replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_LEN);
    if (!label || custom.includes(label) || custom.length >= MAX_CUSTOM) return;
    onChange({ ...moods, custom: [...custom, label] });
    setDraft("");
  }

  function removeCustom(label: string) {
    const { custom: _, ...rest } = moods;
    const left = custom.filter((c) => c !== label);
    onChange((left.length ? { ...rest, custom: left } : rest) as Moods);
  }

  return (
    <div>
      <div className="mb-3 flex h-28 items-center gap-3 rounded-3xl px-4" style={{ background: shown?.soft ?? "#fff" }}>
        {shown ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- 움직이는 WebP라 next/image로 다시 압축하면 멈춘다 */}
            <img src={`/characters/${moodOfEmotion(shown.key).toLowerCase()}.webp`} alt="" width={104} height={104} className="h-[104px] w-[104px] object-contain" />
            <p className="text-[15px] leading-snug text-gray-800">
              <b className="block text-[18px]">{shown.label}</b>
              {intensityLabel(moodValue(moods, shown.key))}
            </p>
          </>
        ) : (
          <p className="w-full text-center text-sm leading-relaxed text-gray-600">Pick every feeling that was there.<br />Good and hard feelings can go together.</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {EMOTION_FAMILIES.map((family) => (
          <section
            key={family.key}
            aria-label={family.title}
            className="rounded-3xl p-3"
            style={{ background: `${family.soft}99`, ["--family-color" as string]: family.color }}
          >
            <div className="mb-2 flex items-center gap-1.5">
              <FamilyFace family={family.key} className="h-8 w-11 shrink-0" />
              <h2 className="text-[13px] leading-tight text-gray-800">{family.title}</h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {family.emotions.map(([key, label]) => {
                const on = key in moods;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(key)}
                    className={cn("min-h-[34px] rounded-full border px-3 text-[13px]", on ? "border-gray-700 bg-white text-gray-900 shadow-sm" : "border-transparent bg-white/60 text-gray-600")}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {selected.length > 0 && (
        <div className="mt-3 rounded-3xl bg-white p-4 shadow-sm">
          <h2 className="mb-3 text-[13px] text-gray-600">How strong was it?</h2>
          <MoodSliders moods={moods} onChange={(next, key) => { setLast(key); onChange(next); }} />
        </div>
      )}

      <div className="mt-3 rounded-3xl bg-white p-4 shadow-sm">
        <label htmlFor="custom-emotion" className="mb-2 block text-[13px] text-gray-600">Any other feelings?</label>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
          <input
            id="custom-emotion"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_CUSTOM_LEN}
            placeholder="e.g. torn, freed"
            className="min-w-0 flex-1 rounded-full border border-gray-200 px-4 py-2 text-[16px] outline-none placeholder:text-gray-400 focus:border-green-deep"
          />
          <button type="submit" disabled={!draft.trim()} className="shrink-0 rounded-full bg-green-deep px-4 text-sm text-white disabled:opacity-40">Add</button>
        </form>
        {custom.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {custom.map((label) => (
              <span key={label} className="flex items-center rounded-full bg-cream py-1 pl-3 text-[13px] text-gray-800">
                {label}
                <button type="button" onClick={() => removeCustom(label)} aria-label={`Remove ${label}`} className="px-2.5 text-gray-500">×</button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** 감정별 정도 0–100 */
export function MoodSliders({ moods, onChange }: { moods: Moods; onChange: (next: Moods, key: string) => void }) {
  return (
    <div className="space-y-4">
      {selectedEmotions(moods).map(({ key, label, color }) => {
        const value = moodValue(moods, key);
        return (
          <label key={key} className="block" style={{ ["--mood-color" as string]: color, ["--range-progress" as string]: `${value}%` }}>
            <span className="mb-2 flex justify-between text-[13px]">
              <span className="text-gray-900">{label}</span>
              <span className="tabular-nums text-gray-500">{value} · {intensityLabel(value)}</span>
            </span>
            <input
              type="range" min={0} max={100} step={10} value={value}
              onChange={(e) => onChange({ ...moods, [key]: Number(e.target.value) }, key)}
              aria-label={`How ${label.toLowerCase()}`}
              className="mood-range block"
            />
          </label>
        );
      })}
    </div>
  );
}
