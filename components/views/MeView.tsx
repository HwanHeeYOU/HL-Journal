"use client";

import { useState } from "react";
import Mongle from "@/components/mongle/Mongle";
import { api } from "@/lib/api";
import { clearSettings, useSettings, type FeedbackTone } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";
import type { Entry, Me } from "@/types/journal";

interface Props {
  me: Me;
  entries: Entry[];
  skinId: string;
  onMe: (me: Me) => void;
  /** 로그아웃했거나 계정을 지웠을 때 */
  onSignedOut: () => void;
}

const TONES: Array<[FeedbackTone, string, string]> = [
  ["gentle", "Warm and gentle", "Starts with how you felt and asks softly."],
  ["sharp", "Clear and direct", "Separates what happened from how you read it."],
];

/** 나 — 이름, Tone of replies, 비밀번호, 백업, 로그아웃 */
export default function MeView({ me, entries, skinId, onMe, onSignedOut }: Props) {
  const { settings, update } = useSettings();
  const [name, setName] = useState(me.name);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [asking, setAsking] = useState(false);

  async function run(work: () => Promise<unknown>, done?: string) {
    setMessage(null);
    try {
      await work();
      if (done) setMessage({ text: done });
    } catch (err) {
      setMessage({ text: (err as Error).message, error: true });
    }
  }

  function backup() {
    const blob = new Blob([JSON.stringify({ app: "HL Journal", exportedAt: new Date().toISOString(), entries }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hl-journal-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const f = new FormData(el);
    if (f.get("next") !== f.get("again")) return setMessage({ text: "The new passwords don’t match.", error: true });
    void run(async () => {
      await api("/api/me", "PATCH", { password: { current: f.get("current"), next: f.get("next") } });
      el.reset();
    }, "Password changed. Other devices were logged out.");
  }

  const input = "w-full rounded-xl border border-gray-200 bg-cream/50 px-3.5 py-2.5 text-[16px] outline-none focus:border-green-deep";

  return (
    <div className="min-h-full bg-cream px-5 pb-28 pt-5">
      <div className="flex items-center gap-3">
        <Mongle width={76} skinId={skinId} />
        <div className="min-w-0">
          <h1 className="text-[19px] text-gray-900">{me.name}</h1>
          <p className="truncate text-[13px] text-gray-500">{me.isSample ? "Sample account (all entries are made up)" : me.email}</p>
        </div>
      </div>
      {message && <p role={message.error ? "alert" : "status"} className={cn("mt-3 rounded-xl px-3 py-2 text-[13px]", message.error ? "bg-red-50 text-red-700" : "bg-green-card text-green-deep")}>{message.text}</p>}

      <Group title="Name">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api("/api/me", "PATCH", { name }); onMe({ ...me, name: name.trim() }); }, "Name saved."); }}>
          <input aria-label="Name" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} className={input} />
          <button type="submit" disabled={!name.trim() || name === me.name} className="shrink-0 rounded-full bg-green-deep px-5 text-sm text-white disabled:opacity-40">Save</button>
        </form>
      </Group>

      <Group title="Tone of replies">
        <div role="radiogroup" aria-label="Tone of replies" className="space-y-2">
          {TONES.map(([value, title, note]) => (
            <button key={value} type="button" role="radio" aria-checked={settings.feedbackTone === value} onClick={() => update("feedbackTone", value)}
              className={cn("block w-full rounded-2xl border px-4 py-3 text-left", settings.feedbackTone === value ? "border-green-deep bg-green-card" : "border-gray-200")}>
              <span className="block text-[15px] text-gray-900">{title}</span>
              <span className="block text-xs text-gray-600">{note}</span>
            </button>
          ))}
        </div>
      </Group>

      {!me.isSample && (
        <Group title="Change password">
          <form className="space-y-2" onSubmit={changePassword}>
            <input name="current" type="password" required autoComplete="current-password" placeholder="Current password" aria-label="Current password" className={input} />
            <input name="next" type="password" required minLength={8} autoComplete="new-password" placeholder="New password (8 or more characters)" aria-label="New password" className={input} />
            <input name="again" type="password" required minLength={8} autoComplete="new-password" placeholder="New password again" aria-label="New password again" className={input} />
            <button type="submit" className="w-full rounded-full border border-gray-300 py-2.5 text-sm text-gray-700">Change</button>
          </form>
        </Group>
      )}

      <Group title="My data">
        <button type="button" onClick={backup} className="w-full rounded-full border border-gray-300 py-2.5 text-sm text-gray-700">Download as a file (JSON)</button>
        {!asking ? (
          <button type="button" onClick={() => setAsking(true)} className="mt-2 w-full py-2 text-[13px] text-red-700 underline underline-offset-4">Delete my account and all entries</button>
        ) : (
          <div role="alertdialog" aria-label="Delete account" className="mt-3 rounded-2xl bg-red-50 p-3 text-[13px] text-gray-800">
            <p>Delete your account, {entries.length} {entries.length === 1 ? "entry" : "entries"}, and all replies? This can’t be undone.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => run(async () => { await api("/api/me", "DELETE"); clearSettings(); onSignedOut(); })} className="rounded-full bg-red-700 px-4 py-2 text-white">Delete everything</button>
              <button type="button" onClick={() => setAsking(false)} className="rounded-full bg-white px-4 py-2">Keep it</button>
            </div>
          </div>
        )}
      </Group>

      <button type="button" onClick={() => run(async () => { await api("/api/auth/logout", "POST"); onSignedOut(); })} className="mt-5 w-full rounded-full bg-white py-3 text-[15px] text-gray-700 shadow-sm">Log out</button>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 rounded-3xl bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-[14px] text-gray-600">{title}</h2>
      {children}
    </section>
  );
}
