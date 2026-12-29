"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// ── Minimal Web Speech API types (not shipped in TypeScript's DOM lib) ───────
interface SpeechRecognitionAlternativeLike { transcript: string }
interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: { readonly length: number; [index: number]: SpeechRecognitionResultLike };
}
interface SpeechRecognitionErrorEventLike { readonly error: string }
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (() => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed": "마이크가 막혀 있어요. 브라우저 설정에서 마이크를 허용해 주세요.",
  "service-not-allowed": "이 페이지에서는 음성 입력을 쓸 수 없어요.",
  "audio-capture": "마이크를 찾지 못했어요.",
  "no-speech": "잘 들리지 않았어요. 마이크에 조금 더 가까이 말해 주세요.",
  network: "음성 입력은 인터넷 연결이 필요해요.",
  "language-not-supported": "이 브라우저에서는 한국어 음성 입력을 쓸 수 없어요.",
};

/**
 * Append a recognized phrase to existing text with sensible spacing and capitalization.
 * Exported so callers can preview interim text the same way it will be committed.
 */
export function appendTranscript(base: string, phrase: string): string {
  const piece = phrase.replace(/\s+/g, " ").trim();
  if (!piece) return base;

  const startsSentence = !base.trim() || /[.!?]\s*$/.test(base);
  const formatted = startsSentence ? piece.charAt(0).toUpperCase() + piece.slice(1) : piece;
  const separator = !base || /\s$/.test(base) ? "" : " ";
  return base + separator + formatted;
}

interface Options {
  /** Called with each finalized phrase */
  onFinal: (phrase: string) => void;
  lang?: string;
  /** Auto-stop after this much silence (ms) — "stop when the user stops talking" */
  silenceTimeoutMs?: number;
}

export function useSpeechRecognition({ onFinal, lang = "ko-KR", silenceTimeoutMs = 5000 }: Options) {
  // null until mounted, so SSR and first client render match
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const interimRef = useRef("");
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    return () => recognitionRef.current?.abort();
  }, []);

  // Elapsed-time counter while listening
  useEffect(() => {
    if (!listening) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [listening]);

  const resetSilenceTimer = useCallback(() => {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    silenceTimer.current = setTimeout(() => recognitionRef.current?.stop(), silenceTimeoutMs);
  }, [silenceTimeoutMs]);

  const stop = useCallback(() => {
    recognitionRef.current?.stop(); // pending results are delivered before onend
  }, []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor || recognitionRef.current) return;

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;

    recognition.onstart = () => {
      setListening(true);
      setError(null);
      resetSilenceTimer();
    };

    recognition.onresult = (event) => {
      resetSilenceTimer();
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (finalText.trim()) onFinalRef.current(finalText);
      interimRef.current = interimText;
      setInterim(interimText);
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") return; // our own abort / stop
      setError(ERROR_MESSAGES[event.error] ?? "음성 입력이 멈췄어요. 다시 눌러 주세요.");
    };

    recognition.onend = () => {
      // Some browsers end without finalizing the last phrase — keep it instead of losing it
      if (interimRef.current.trim()) onFinalRef.current(interimRef.current);
      interimRef.current = "";
      setInterim("");
      setListening(false);
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setError("음성 입력을 시작하지 못했어요. 다시 눌러 주세요.");
    }
  }, [lang, resetSilenceTimer]);

  const toggle = useCallback(() => (listening ? stop() : start()), [listening, start, stop]);

  return { supported, listening, interim, error, elapsed, start, stop, toggle };
}
