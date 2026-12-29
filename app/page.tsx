"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Mongle from "@/components/mongle/Mongle";
import type { Celebration } from "@/components/mongle/MongleRoom";
import SpaBottomNav, { type TabId } from "@/components/ui/SpaBottomNav";
import SwipeTabs from "@/components/ui/SwipeTabs";
import AuthView from "@/components/views/AuthView";
import EntryView from "@/components/views/EntryView";
import HomeView from "@/components/views/HomeView";
import InsightsView from "@/components/views/InsightsView";
import MeView from "@/components/views/MeView";
import RecordsView from "@/components/views/RecordsView";
import WriteFlow, { EMPTY_DRAFT, hasDraft, type Draft } from "@/components/write/WriteFlow";
import { api } from "@/lib/api";
import { localDayKey } from "@/lib/dates";
import { themes, accessoryForEntry, activeSkin, collection, recordedDays } from "@/lib/mongle-state";
import { ROOM_ITEMS } from "@/lib/mongle-closet";
import type { Entry, Me, MongleState } from "@/types/journal";

// 하단 탭과 스와이프의 순서
const TABS: TabId[] = ["home", "records", "insights", "me"];

/** n: 닫히는 중인 쓰기 화면을 다시 쓰지 않도록, 열 때마다 새 화면으로 만든다 */
type Overlay = { type: "write"; n: number } | { type: "entry"; id: string } | null;

const OVERLAY_CLASS = "fixed inset-0 z-20 mx-auto w-full max-w-[390px] overflow-y-auto bg-cream";
const OVERLAY_MOTION = {
  initial: { x: "100%" },
  animate: { x: 0 },
  exit: { x: "100%" },
  transition: { type: "spring" as const, damping: 32, stiffness: 300 },
};

const byNewest = (a: Entry, b: Entry) => b.occurredOn.localeCompare(a.occurredOn) || b.createdAt.localeCompare(a.createdAt);

/** 새 기록이 몽글에게 준 것. 기록하기 전과 후를 견주어 계산한다 */
function celebrate(before: Entry[], after: Entry[], entry: Entry): Celebration | null {
  const accessory = accessoryForEntry(entry);
  if (!accessory) return null;
  const [d0, d1] = [recordedDays(before), recordedDays(after)];
  const old = new Map(themes(before).map((t) => [t.id, t.level]));
  const theme = themes(after).find((t) => t.level > (old.get(t.id) ?? 0));
  return {
    accessory,
    isNew: !collection(before)[accessory],
    roomItem: ROOM_ITEMS.find((r) => d0 < r.days && d1 >= r.days)?.id ?? null,
    discovery: theme ? { id: theme.id, level: theme.level } : null,
  };
}

export default function App() {
  /** undefined = 아직 모름, null = 로그인 전 */
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loadError, setLoadError] = useState("");
  const [tab, setTab] = useState<TabId>("home");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [celebration, setCelebration] = useState<Celebration | null>(null);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const user = await api<Me | null>("/api/me");
      setEntries(user ? (await api<{ entries: Entry[] }>("/api/entries")).entries : []);
      setMe(user);
    } catch (err) {
      setLoadError((err as Error).message);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function signedOut() {
    setMe(null);
    setEntries([]);
    setDraft(EMPTY_DRAFT);
    setCelebration(null);
    setOverlay(null);
    setTab("home");
  }

  const upsert = (entry: Entry) =>
    setEntries((list) => [...list.filter((e) => e.id !== entry.id), entry].sort(byNewest));

  function goTab(next: TabId) {
    setTab(next);
    if (next !== "home") setCelebration(null);
  }

  function changeMongle(mongle: MongleState) {
    setMe((m) => (m ? { ...m, mongle } : m));
    api("/api/me", "PATCH", { mongle }).catch((err) => console.warn("[mongle]", err.message));
  }

  function finishWriting(saved: Entry | null) {
    setOverlay(null);
    if (!saved) return;
    setTab("home");
    setCelebration(celebrate(entries.filter((e) => e.id !== saved.id), [saved, ...entries.filter((e) => e.id !== saved.id)], saved));
  }

  if (me === undefined) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-cream px-6 text-center">
        <Mongle width={110} />
        <p role="status" className="text-sm text-gray-600">{loadError || "Opening your diary..."}</p>
        {loadError && <button type="button" onClick={load} className="rounded-full bg-green-deep px-6 py-2.5 text-sm text-white">Try again</button>}
      </div>
    );
  }
  if (!me) return <AuthView onDone={load} />;

  const today = localDayKey(new Date());
  const skinId = activeSkin(entries, me.mongle);
  const openEntry = (id: string) => setOverlay({ type: "entry", id });
  const openWrite = () => { setCelebration(null); setOverlay({ type: "write", n: Date.now() }); };
  const entry = overlay?.type === "entry" ? entries.find((e) => e.id === overlay.id) : null;

  return (
    <div className="relative mx-auto w-full max-w-[390px] overflow-clip">
      <div className={overlay ? "pointer-events-none select-none" : ""} aria-hidden={!!overlay}>
        <SwipeTabs index={TABS.indexOf(tab)} onIndexChange={(i) => goTab(TABS[i])} disabled={!!overlay}>
          <HomeView me={me} entries={entries} today={today} hasDraft={hasDraft(draft)} celebration={celebration}
            onWrite={openWrite} onOpenEntry={openEntry} onMongleChange={changeMongle} />
          <RecordsView entries={entries} today={today} onOpen={openEntry} onWrite={openWrite} />
          <InsightsView entries={entries} today={today} onOpen={openEntry} />
          <MeView key={me.id} me={me} entries={entries} skinId={skinId} onMe={setMe} onSignedOut={signedOut} />
        </SwipeTabs>
      </div>

      <AnimatePresence>
        {overlay?.type === "write" && (
          <motion.div key={`write-${overlay.n}`} className={OVERLAY_CLASS} {...OVERLAY_MOTION}>
            <WriteFlow today={today} skinId={skinId} draft={draft} onDraft={setDraft} onEntry={upsert} onClose={finishWriting} />
          </motion.div>
        )}
        {entry && (
          <motion.div key={`entry-${entry.id}`} className={OVERLAY_CLASS} {...OVERLAY_MOTION}>
            <EntryView entry={entry} today={today} skinId={skinId} onBack={() => setOverlay(null)} onChange={upsert}
              onDelete={(id) => { setOverlay(null); setEntries((list) => list.filter((e) => e.id !== id)); }} />
          </motion.div>
        )}
      </AnimatePresence>

      {!overlay && <SpaBottomNav active={tab} onChange={goTab} />}
    </div>
  );
}
