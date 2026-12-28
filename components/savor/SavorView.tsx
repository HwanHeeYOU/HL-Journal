"use client";

import { useState, useEffect, useCallback } from "react";
import ScreenHeader from "@/components/ui/ScreenHeader";
import MongleViewer from "@/components/mongle/MongleViewer";
import { cn } from "@/lib/utils";
import type { ReflectPayload } from "@/types";
import { faceForLens } from "@/lib/mongle";

// ─── Types (mirrors /api/savor response) ─────────────────────────────────────

interface SavorOption {
  label: string;
  lensId: string;
  lensStatement: string;
  frameworkIds: string[];
}

interface ReflectionLog {
  question: string;
  acknowledgment: string;
  angle: string;
  options: SavorOption[];
  primaryBasis: {
    angleLabel: string;
    angleBasis: string;
    lensLabel: string;
    lensBasis: string;
  };
  generatedAt: string;
}

interface SavorResponse {
  savorResultId: string;
  entryId: string;
  lensId: string;
  lensStatement: string;
  angle: string;
  frameworkIds: string[];
  reflectionLog: ReflectionLog;
  confirmedAnswer: string | null;
  generatedAt: string;
  crisisFlag?: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  payload: ReflectPayload;
  onBack: () => void;
  /** Called when the user confirms, dismisses, or rejects — lets the parent decide next nav */
  onDone?: () => void;
}

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: SavorResponse };

/**
 * SavorView
 *
 * Fetches the Savor reflection from /api/savor, then shows:
 *   - Mongle character reacting to the confirmed lens
 *   - AI acknowledgment + Socratic question
 *   - Two option buttons (the user picks the one that resonates)
 *   - Lens statement (research-grounded sentence)
 *   - Confirm / Edit / Reject controls
 *
 * This is the MVP skeleton — the designer applies final colours and
 * micro-copy. All structural data is real (from the API).
 */
export default function SavorView({ payload, onBack, onDone }: Props) {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [chosenOption, setChosenOption] = useState<SavorOption | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showBasis, setShowBasis] = useState(false);

  // ── Fetch reflection ────────────────────────────────────────────────────────
  const fetchReflection = useCallback(
    async (regenerate = false) => {
      setLoadState({ status: "loading" });
      setChosenOption(null);
      setSaved(false);
      setAnswerText("");
      try {
        const res = await fetch("/api/savor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entryId: payload.entryId,
            entryText: payload.entryText,
            mood: payload.mood,
            contexts: payload.contexts,
            regenerate,
          }),
        });
        const data: SavorResponse = await res.json();
        if (!res.ok) throw new Error((data as { error?: string }).error ?? "Failed");
        setLoadState({ status: "ready", data });
        // Pre-select the first option so the user can confirm right away
        setChosenOption(data.reflectionLog?.options?.[0] ?? null);
      } catch (err) {
        setLoadState({
          status: "error",
          message: err instanceof Error ? err.message : "Could not load reflection.",
        });
      }
    },
    [payload]
  );

  useEffect(() => { fetchReflection(); }, [fetchReflection]);

  // ── Confirm answer ──────────────────────────────────────────────────────────
  async function handleConfirm() {
    if (loadState.status !== "ready" || saving) return;
    setSaving(true);
    try {
      await fetch(`/api/savor/${loadState.data.savorResultId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: answerText }),
      });
      setSaved(true);
    } catch {
      // Non-fatal
    } finally {
      setSaving(false);
    }
  }

  // ── Reject + log ────────────────────────────────────────────────────────────
  async function handleReject() {
    if (loadState.status !== "ready") return;
    // Log the rejection before regenerating
    await fetch("/api/reflect-choice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entryId: payload.entryId,
        userId: "unknown", // userId not passed here; server ignores it for log-only calls
        chosenDirection: "SAVOR",
        rejected: true,
        rejectReason: "user_rejected_savor",
      }),
    }).catch(() => null);
    fetchReflection(true);
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  const activeLensId =
    loadState.status === "ready"
      ? (chosenOption?.lensId ?? loadState.data.lensId)
      : "";

  return (
    <div className="flex flex-col min-h-dvh bg-cream safe-top">
      <ScreenHeader title="Savor" onBack={onBack} />

      <main className="flex-1 px-5 pt-2 pb-10 overflow-y-auto space-y-5">

        {/* ── Loading ── */}
        {loadState.status === "loading" && (
          <div className="flex flex-col items-center gap-4 pt-10">
            <MongleViewer face="default" reaction="savorChosen" size="md" />
            <p className="text-sm text-gray-400">Finding what felt good today…</p>
          </div>
        )}

        {/* ── Error ── */}
        {loadState.status === "error" && (
          <div className="flex flex-col items-center gap-4 pt-10 text-center">
            <MongleViewer face="default" size="sm" />
            <p className="text-sm text-gray-600">{loadState.message}</p>
            <button
              onClick={() => fetchReflection()}
              className="px-5 py-2.5 rounded-full border border-gray-300 text-sm text-gray-700 hover:bg-gray-50"
            >
              Try again
            </button>
          </div>
        )}

        {/* ── Ready ── */}
        {loadState.status === "ready" && (() => {
          const { data } = loadState;
          const log = data.reflectionLog;
          const options = log?.options ?? [];

          return (
            <>
              {/* Mongle reacts to the confirmed lens */}
              <div className="flex justify-center pt-1">
                <MongleViewer
                  face={activeLensId ? faceForLens(activeLensId) : "happy"}
                  skinId=""
                  reaction={saved ? "savorDone" : "savorChosen"}
                  size="md"
                />
              </div>

              {/* Acknowledgment */}
              {log?.acknowledgment && (
                <p className="text-sm text-gray-500 italic text-center px-2 leading-relaxed">
                  "{log.acknowledgment}"
                </p>
              )}

              {/* Question */}
              {log?.question && (
                <div className="bg-green-card rounded-2xl px-4 py-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-green-deep mb-1.5">
                    Reflection Question
                  </p>
                  <p className="text-[15px] text-gray-800 leading-snug font-medium">
                    {log.question}
                  </p>
                </div>
              )}

              {/* Option picker */}
              {options.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Which resonates?</p>
                  {options.map((opt) => (
                    <button
                      key={opt.lensId}
                      onClick={() => setChosenOption(opt)}
                      className={cn(
                        "w-full text-left rounded-2xl border-2 px-4 py-3 text-sm transition-all",
                        "focus:outline-none focus-visible:ring-2 focus-visible:ring-green-deep/40",
                        chosenOption?.lensId === opt.lensId
                          ? "bg-green-card border-green-deep text-gray-900 font-medium"
                          : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Lens statement */}
              {chosenOption && (
                <div className="bg-white rounded-2xl border-l-4 border-green-deep px-4 py-3.5 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-green-deep mb-1">
                    {chosenOption.lensId.replace(".", " · ")}
                  </p>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {chosenOption.lensStatement}
                  </p>

                  {/* Basis toggle */}
                  <button
                    onClick={() => setShowBasis((v) => !v)}
                    className="mt-2 text-xs text-gray-400 underline underline-offset-2"
                  >
                    {showBasis ? "Hide source" : "Why this lens?"}
                  </button>
                  {showBasis && log?.primaryBasis && (
                    <p className="mt-1.5 text-xs text-gray-400 leading-relaxed">
                      {log.primaryBasis.lensBasis}
                    </p>
                  )}
                </div>
              )}

              {/* Free-text answer (optional) */}
              {!saved && (
                <div className="space-y-2">
                  <label
                    htmlFor="savor-answer"
                    className="text-xs text-gray-400 uppercase tracking-wide"
                  >
                    Your reflection (optional)
                  </label>
                  <textarea
                    id="savor-answer"
                    value={answerText}
                    onChange={(e) => setAnswerText(e.target.value)}
                    placeholder="Write a few words about what came up…"
                    maxLength={280}
                    rows={3}
                    className="w-full text-sm text-gray-700 bg-white border border-gray-200 rounded-2xl px-4 py-3 outline-none resize-none focus:border-green-deep/60 transition placeholder:text-gray-300"
                  />
                </div>
              )}

              {/* ── Action buttons ── */}
              {saved ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 justify-center text-sm text-green-deep">
                    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                      <path fillRule="evenodd" clipRule="evenodd"
                        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm3.707-9.293a1 1 0 0 0-1.414-1.414L9 10.586 7.707 9.293a1 1 0 0 0-1.414 1.414l2 2a1 1 0 0 0 1.414 0l4-4z"
                      />
                    </svg>
                    Saved
                  </div>
                  {onDone && (
                    <button
                      onClick={onDone}
                      className="w-full py-4 rounded-full bg-green-deep text-white text-base font-medium hover:opacity-90 active:scale-[0.98] transition"
                    >
                      Done
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <button
                    onClick={handleConfirm}
                    disabled={saving || !chosenOption}
                    className="w-full py-4 rounded-full bg-green-deep text-white text-base font-medium hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition"
                  >
                    {saving ? "Saving…" : "Confirm this lens"}
                  </button>

                  <button
                    onClick={handleReject}
                    className="w-full py-3 rounded-full border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 active:scale-[0.98] transition"
                  >
                    Try a different lens
                  </button>
                </div>
              )}
            </>
          );
        })()}

      </main>
    </div>
  );
}
