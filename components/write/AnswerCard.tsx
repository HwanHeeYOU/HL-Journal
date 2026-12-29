"use client";

import { useState } from "react";
import Mongle from "@/components/mongle/Mongle";
import { api } from "@/lib/api";
import { faceForLens } from "@/lib/mongle";
import { getSettings } from "@/hooks/useSettings";
import type { Direction, Entry, Reflection } from "@/types/journal";

interface Props {
  entry: Entry;
  skinId: string;
  /** 답변이 바뀌거나 확정될 때 */
  onChange: (entry: Entry) => void;
  onCrisis: () => void;
  /** 확정한 뒤 (쓰기 흐름에서만) */
  onConfirmed?: (entry: Entry) => void;
}

/**
 * 일기 하나에 답변 하나 — 공감, 렌즈(또는 다른 시각), 질문
 * 방향은 앱이 고르고, 사용자는 여기서 맞는지만 살핀다.
 */
export default function AnswerCard({ entry, skinId, onChange, onCrisis, onConfirmed }: Props) {
  const r = entry.reflection!;
  const savor = r.direction === "SAVOR";
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(r.confirmedText ?? r.body);
  const [reply, setReply] = useState(r.reply ?? "");
  const [busy, setBusy] = useState<"save" | "switch" | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function confirm(finalText: string) {
    setBusy("save");
    setError("");
    try {
      const res = await api<{ entry: Entry }>("/api/reflect", "PATCH", { entryId: entry.id, text: finalText, reply });
      setEditing(false);
      setSaved(true);
      onChange(res.entry);
      onConfirmed?.(res.entry);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function switchTo(direction: Direction) {
    setBusy("switch");
    setError("");
    try {
      const res = await api<{ entry?: Entry; crisis?: boolean }>("/api/reflect", "POST", {
        entryId: entry.id, switchTo: direction, tone: getSettings().feedbackTone,
      });
      if (res.crisis || !res.entry) return onCrisis();
      setText(res.entry.reflection!.body);
      setReply("");
      setEditing(false);
      onChange(res.entry);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div aria-busy={busy !== null}>
      <div className="mb-3 flex items-end gap-2">
        <Mongle width={84} skinId={skinId} face={savor && r.lensId ? faceForLens(r.lensId) : "default"} />
        {r.acknowledgment && (
          <p className="mb-3 flex-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-[15px] leading-relaxed text-gray-800 shadow-sm">{r.acknowledgment}</p>
        )}
      </div>

      <div className={`rounded-3xl p-5 ${savor ? "bg-yellow-card" : "bg-lavender-card"}`}>
        {editing ? (
          <>
            <label htmlFor="answer-edit" className="mb-2 block text-[13px] text-gray-600">Want to put it in your own words?</label>
            <textarea id="answer-edit" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={4}
              className="w-full resize-none rounded-2xl border border-gray-300 bg-white p-3 text-[16px] leading-relaxed outline-none focus:border-green-deep" />
          </>
        ) : (
          <p className="text-[18px] leading-[1.65] text-gray-900">{r.confirmedText ?? r.body}</p>
        )}
        {r.clue && (
          <div className="mt-4 rounded-2xl bg-white/80 px-4 py-3">
            <p className="text-xs text-gray-500">The same day also had this moment</p>
            <p className="mt-1 text-[15px] leading-relaxed text-gray-800">“{r.clue}”</p>
          </div>
        )}
      </div>

      {r.question && (
        <div className="mt-3 rounded-3xl bg-white p-5 shadow-sm">
          <label htmlFor="answer-reply" className="block text-[15px] leading-relaxed text-gray-800">{r.question}</label>
          <input id="answer-reply" value={reply} onChange={(e) => setReply(e.target.value)} maxLength={280} placeholder="One line, if something comes to mind"
            className="mt-3 w-full border-b border-gray-300 bg-transparent pb-2 text-[16px] outline-none placeholder:text-gray-400 focus:border-green-deep" />
        </div>
      )}

      <Why r={r} />

      {saved && !error && <p role="status" className="mt-3 rounded-xl bg-green-card px-3 py-2 text-[13px] text-green-deep">Saved.</p>}
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}

      <div className="mt-5 space-y-2">
        <button type="button" disabled={busy !== null || !text.trim()} onClick={() => confirm(editing ? text : r.confirmedText ?? r.body)}
          className="w-full rounded-full bg-green-deep py-3.5 text-[16px] text-white disabled:opacity-60">
          {busy === "save" ? "Saving..." : editing ? "Save my words" : r.confirmedText ? "Save" : "That’s right"}
        </button>
        <button type="button" disabled={busy !== null} onClick={() => setEditing((v) => !v)}
          className="w-full rounded-full border border-gray-300 bg-white py-3 text-[15px] text-gray-700 disabled:opacity-60">
          {editing ? "Keep the original" : "Not quite"}
        </button>
        <button type="button" disabled={busy !== null} onClick={() => switchTo(savor ? "REFRAME" : "SAVOR")}
          className="w-full py-2 text-[13px] text-gray-600 underline underline-offset-4 disabled:opacity-60">
          {busy === "switch" ? "Reading again..." : savor ? "Look at the hard part instead" : "Look at the good part instead"}
        </button>
      </div>
    </div>
  );
}

function Why({ r }: { r: Reflection }) {
  return (
    <details className="mt-3 rounded-2xl border border-gray-200 px-4 py-3 text-[13px] leading-relaxed text-gray-700">
      <summary className="cursor-pointer text-gray-600">Why this reply?</summary>
      <p className="mt-2">
        {r.switched
          ? r.direction === "SAVOR" ? "You chose the good part, so this savors that moment." : "You chose the hard part, so this looks at it another way."
          : r.direction === "SAVOR" ? "The good feelings stood out more in your diary, so this savors that moment." : "The hard feelings stood out more in your diary, so this offers another way to see it."}
      </p>
      {r.evidence.length > 0 && <p className="mt-1.5 text-gray-600">From your diary: {r.evidence.map((q) => `“${q}”`).join(", ")}</p>}
      {r.basis && (
        <div className="mt-2.5 border-t border-gray-200 pt-2.5">
          <p><b>{r.basis.label}:</b> {r.basis.text}</p>
          {r.basis.sources.map((s) => (
            <p key={s.text} className="mt-1 text-xs text-gray-500">
              {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{s.text}</a> : s.text}
            </p>
          ))}
        </div>
      )}
    </details>
  );
}
