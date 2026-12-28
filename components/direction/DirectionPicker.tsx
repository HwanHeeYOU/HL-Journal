"use client";

import { useState } from "react";
import type { ReflectDirection } from "@prisma/client";
import type { CrisisResource } from "@/lib/crisis";
import DirectionCard from "./DirectionCard";
import CrisisScreen from "./CrisisScreen";
import MongleViewer from "@/components/mongle/MongleViewer";
import type { ReflectPayload } from "@/types";

interface Props {
  payload: ReflectPayload;
  userId: string;
  onBack: () => void;
  onDirectionChosen: (direction: ReflectDirection, payload: ReflectPayload) => void;
}

type Step =
  | { kind: "pick" }
  | { kind: "crisis"; resources?: CrisisResource[] }
  | { kind: "confirming"; direction: ReflectDirection };

/**
 * DirectionPicker
 *
 * Rendered in-line within /write (no page navigation).
 * Sequence:
 *   1. POST /api/crisis-check
 *   2a. Crisis detected → CrisisScreen
 *   2b. Clear → show Savor / Reframe cards
 *   3. User taps a card → POST /api/reflect-choice → parent callback
 */
export default function DirectionPicker({ payload, userId, onBack, onDirectionChosen }: Props) {
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const [selected, setSelected] = useState<ReflectDirection | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [crisisChecked, setCrisisChecked] = useState(false);
  const [crisisChecking, setCrisisChecking] = useState(false);

  // Run crisis check once on first render (fire-and-forget pattern:
  // the check is fast so we await it before showing direction cards)
  useState(() => {
    if (crisisChecked) return;
    setCrisisChecking(true);
    fetch("/api/crisis-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entryText: payload.entryText, entryId: payload.entryId }),
    })
      .then((r) => r.json())
      .then((data: { crisisFlag: boolean; resources?: CrisisResource[] }) => {
        setCrisisChecked(true);
        setCrisisChecking(false);
        if (data.crisisFlag) {
          setStep({ kind: "crisis", resources: data.resources });
        }
      })
      .catch(() => {
        // Non-fatal: if the check fails, allow the user to continue
        setCrisisChecked(true);
        setCrisisChecking(false);
      });
  });

  async function handleConfirm() {
    if (!selected || submitting) return;
    setSubmitting(true);
    setStep({ kind: "confirming", direction: selected });

    try {
      await fetch("/api/reflect-choice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entryId: payload.entryId,
          userId,
          chosenDirection: selected,
        }),
      });
    } catch {
      // Log only — the choice log failing must not block the user
      console.error("[DirectionPicker] reflect-choice log failed");
    }

    setSubmitting(false);
    onDirectionChosen(selected, payload);
  }

  // ── Crisis screen ───────────────────────────────────────────────────────────
  if (step.kind === "crisis") {
    return <CrisisScreen onBack={onBack} resources={step.resources} />;
  }

  // ── Loading (crisis check in progress) ─────────────────────────────────────
  if (crisisChecking) {
    return (
      <div className="flex flex-col min-h-dvh bg-cream safe-top items-center justify-center gap-4">
        <MongleViewer face="default" reaction="writing" size="sm" />
        <p className="text-sm text-gray-400">Just a moment…</p>
      </div>
    );
  }

  // ── Direction cards ─────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col min-h-dvh bg-cream safe-top">
      {/* Header */}
      <header className="flex items-center px-5 py-3 gap-2">
        <button onClick={onBack} className="p-1 shrink-0" aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
            className="w-5 h-5 text-gray-700">
            <path d="M19 12H5M12 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="font-serif text-[22px] text-gray-900">How would you like to reflect?</h1>
      </header>

      <main className="flex-1 px-5 pb-10 flex flex-col gap-5">
        {/* Mongle reacts to the current mood */}
        <div className="flex justify-center pt-2">
          <MongleViewer
            face={moodToFace(payload.mood)}
            reaction="directionReady"
            size="md"
          />
        </div>

        {/* Cards */}
        <div className="space-y-3">
          {(["SAVOR", "REFRAME"] as ReflectDirection[]).map((dir) => (
            <DirectionCard
              key={dir}
              direction={dir}
              selected={selected === dir}
              disabled={submitting}
              onSelect={setSelected}
            />
          ))}
        </div>

        {/* Confirm CTA */}
        <div className="mt-auto pt-4">
          <button
            onClick={handleConfirm}
            disabled={!selected || submitting}
            className="w-full bg-green-deep text-white text-base font-medium py-4 rounded-full hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition"
          >
            {submitting ? "Opening…" : "Continue"}
          </button>
        </div>
      </main>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

type MongleFace = "happy" | "focus" | "proud" | "cozy" | "default";

function moodToFace(mood?: string): MongleFace {
  switch (mood) {
    case "Happy":
    case "Hopeful":
    case "Energetic":
      return "happy";
    case "Calm":
      return "cozy";
    case "Anxious":
    case "Overwhelmed":
      return "focus";
    default:
      return "default";
  }
}
