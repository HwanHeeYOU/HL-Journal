"use client";

import { useEffect, useRef, useState } from "react";
import CrisisScreen from "@/components/direction/CrisisScreen";
import ContextSection from "@/components/journal/ContextSection";
import VoiceInput from "@/components/journal/VoiceInput";
import Mongle from "@/components/mongle/Mongle";
import ScreenHeader from "@/components/ui/ScreenHeader";
import AnswerCard from "@/components/write/AnswerCard";
import EmotionPicker from "@/components/write/EmotionPicker";
import { useContextSuggestions } from "@/hooks/useContextSuggestions";
import { getSettings } from "@/hooks/useSettings";
import { appendTranscript, useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { api, ApiError } from "@/lib/api";
import { hasMoodData, type Moods } from "@/lib/emotions";
import type { Entry } from "@/types/journal";

export interface Draft {
  moods: Moods;
  content: string;
  tags: string[];
}
export const EMPTY_DRAFT: Draft = { moods: {}, content: "", tags: [] };
export const hasDraft = (d: Draft) => d.content.trim().length > 0 || hasMoodData(d.moods);

type Step =
  | { kind: "emotion" | "write" }
  | { kind: "thinking" | "answer" | "crisis"; entry: Entry }
  | { kind: "failed"; entry: Entry; message: string };

interface Props {
  today: string;
  skinId: string;
  draft: Draft;
  onDraft: (d: Draft) => void;
  /** 저장됐거나 바뀐 기록 */
  onEntry: (e: Entry) => void;
  /** 끝. 새로 남긴 기록이 있으면 함께 넘긴다 */
  onClose: (saved: Entry | null) => void;
}

/** 일기 쓰기 — 감정 → 쓰기 → (위기 안내) → 답변 하나 → 검토 */
export default function WriteFlow({ today, skinId, draft, onDraft, onEntry, onClose }: Props) {
  const [step, setStep] = useState<Step>({ kind: draft.content.trim() ? "write" : "emotion" });
  const topRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { topRef.current?.scrollIntoView({ block: "start" }); }, [step.kind]);

  async function think(entry: Entry) {
    setStep({ kind: "thinking", entry });
    try {
      const res = await api<{ entry?: Entry; crisis?: boolean }>("/api/reflect", "POST", { entryId: entry.id, tone: getSettings().feedbackTone });
      if (res.crisis || !res.entry) {
        const flagged = { ...entry, crisisFlag: true };
        onEntry(flagged);
        if (alive.current) setStep({ kind: "crisis", entry: flagged });
        return;
      }
      onEntry(res.entry);
      if (alive.current) setStep({ kind: "answer", entry: res.entry });
    } catch (err) {
      if (alive.current) setStep({ kind: "failed", entry, message: (err as Error).message });
    }
  }

  if (step.kind === "crisis") return <CrisisScreen onClose={() => onClose(null)} />;

  return (
    <div ref={topRef} className="min-h-dvh bg-cream pb-10 pt-2">
      {step.kind === "emotion" && (
        <>
          <ScreenHeader title="지금 어떤 마음인가요?" onBack={() => onClose(null)} />
          <main className="px-5">
            <EmotionPicker moods={draft.moods} onChange={(moods) => onDraft({ ...draft, moods })} />
            <button type="button" onClick={() => setStep({ kind: "write" })} className="mt-5 w-full rounded-full bg-green-deep py-4 text-[16px] text-white">
              {hasMoodData(draft.moods) ? "이 마음과 함께 쓰기" : "감정은 건너뛰고 쓰기"}
            </button>
          </main>
        </>
      )}

      {step.kind === "write" && (
        <WriteStep
          draft={draft}
          today={today}
          onDraft={onDraft}
          onBack={() => setStep({ kind: "emotion" })}
          onSaved={(entry) => {
            onDraft(EMPTY_DRAFT);
            onEntry(entry);
            if (entry.crisisFlag) setStep({ kind: "crisis", entry });
            else void think(entry);
          }}
        />
      )}

      {step.kind === "thinking" && <Thinking skinId={skinId} />}

      {step.kind === "failed" && (
        <main className="flex min-h-[80dvh] flex-col items-center justify-center px-6 text-center">
          <Mongle width={120} skinId={skinId} />
          <p className="mb-6 mt-4 text-[15px] leading-relaxed text-gray-700">{step.message}</p>
          <button type="button" onClick={() => think(step.entry)} className="w-full rounded-full bg-green-deep py-3.5 text-[15px] text-white">다시 해 보기</button>
          <button type="button" onClick={() => onClose(step.entry)} className="mt-2 w-full py-3 text-sm text-gray-600 underline underline-offset-4">오늘은 일기만 남기기</button>
        </main>
      )}

      {step.kind === "answer" && (
        <>
          <ScreenHeader title="몽글의 답장" onBack={() => onClose(step.entry)} />
          <main className="px-5 pt-2">
            <AnswerCard
              key={step.entry.reflection!.direction}
              entry={step.entry}
              skinId={skinId}
              onChange={(entry) => { onEntry(entry); setStep({ kind: "answer", entry }); }}
              onCrisis={() => setStep({ kind: "crisis", entry: step.entry })}
              onConfirmed={onClose}
            />
          </main>
        </>
      )}
    </div>
  );
}

function WriteStep({ draft, today, onDraft, onBack, onSaved }: {
  draft: Draft; today: string; onDraft: (d: Draft) => void; onBack: () => void; onSaved: (e: Entry) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const { suggestions, loading } = useContextSuggestions(draft.content);
  const speech = useSpeechRecognition({
    onFinal: (phrase) => onDraft({ ...draftRef.current, content: appendTranscript(draftRef.current.content, phrase) }),
  });
  const shown = speech.interim ? appendTranscript(draft.content, speech.interim) : draft.content;
  const ready = shown.trim().length >= 5;

  useEffect(() => {
    const el = areaRef.current;
    if (el) { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; }
  }, [shown]);

  async function save() {
    setSaving(true);
    setError("");
    speech.stop();
    try {
      const res = await api<{ entry: Entry }>("/api/entries", "POST", { content: shown, tags: draft.tags, moods: draft.moods, occurredOn: today });
      onSaved(res.entry); // 서버가 저장했다고 답한 뒤에만 다음으로 간다
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? "로그인이 풀렸어요. 쓰던 글을 복사해 둔 뒤 새로고침해서 다시 로그인해주세요." : (err as Error).message);
      setSaving(false);
    }
  }

  return (
    <>
      <ScreenHeader title="오늘의 일기" onBack={onBack} />
      <main className="px-5">
        <textarea
          ref={areaRef}
          value={shown}
          onChange={(e) => onDraft({ ...draft, content: e.target.value })}
          readOnly={speech.listening}
          maxLength={4000}
          aria-label="일기"
          placeholder="오늘 있었던 일을 편하게 적어요. 좋았던 일도, 속상했던 일도 괜찮아요."
          className="mb-3 min-h-[220px] w-full resize-none rounded-3xl bg-white p-5 text-[17px] leading-[1.8] text-gray-900 shadow-sm outline-none placeholder:text-gray-400"
        />
        <VoiceInput supported={speech.supported} listening={speech.listening} elapsed={speech.elapsed} error={speech.error} onToggle={speech.toggle} />
        <ContextSection contexts={draft.tags} onChange={(tags) => onDraft({ ...draft, tags })} suggestions={suggestions} loadingSuggestions={loading} />
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
        <button type="button" disabled={!ready || saving} onClick={save} className="mt-5 w-full rounded-full bg-green-deep py-4 text-[16px] text-white disabled:opacity-40">
          {saving ? "저장하는 중..." : "다 썼어요"}
        </button>
        <p className="mt-3 text-center text-xs leading-relaxed text-gray-500">태그와 답장을 만들 때 일기를 AI(Google Gemini)에 보내요.<br />전화번호와 이메일은 가리고 보내요.</p>
      </main>
    </>
  );
}

const LINES = ["일기를 천천히 읽고 있어요", "어떤 마음이 컸는지 살펴보고 있어요", "답장을 쓰고 있어요"];

function Thinking({ skinId }: { skinId: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => Math.min(n + 1, LINES.length - 1)), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <main className="flex min-h-[80dvh] flex-col items-center justify-center px-6">
      <div className="motion-safe:animate-pulse"><Mongle width={150} skinId={skinId} face="focus" /></div>
      <p role="status" className="mt-5 text-[16px] text-gray-700">{LINES[i]}</p>
    </main>
  );
}
