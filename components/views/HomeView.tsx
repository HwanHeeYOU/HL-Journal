"use client";

import { useState } from "react";
import Closet from "@/components/mongle/Closet";
import MongleRoom, { type Celebration } from "@/components/mongle/MongleRoom";
import { nextRoomItem } from "@/lib/mongle-closet";
import { activeSkin, currentLook, recordedDays } from "@/lib/mongle-state";
import type { Entry, Me, MongleState } from "@/types/journal";

interface Props {
  me: Me;
  entries: Entry[];
  today: string;
  hasDraft: boolean;
  celebration: Celebration | null;
  onWrite: () => void;
  onOpenEntry: (id: string) => void;
  onMongleChange: (next: MongleState) => void;
}

/** 홈 — 기록할수록 채워지는 몽글의 방 (원본: gratitude-lens renderHome) */
export default function HomeView({ me, entries, today, hasDraft, celebration, onWrite, onOpenEntry, onMongleChange }: Props) {
  const [closet, setCloset] = useState(false);
  const days = recordedDays(entries);
  const next = nextRoomItem(days);
  const todays = entries.find((e) => e.occurredOn === today);

  return (
    <div className="flex min-h-full flex-col bg-cream px-5 pb-28 pt-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[19px] text-gray-900">{me.name}’s Mongle</h1>
        <p className="rounded-full bg-white px-3 py-1 text-[13px] text-gray-700 shadow-sm"><b className="text-[15px] text-green-deep">{days}</b> {days === 1 ? "day" : "days"} written</p>
      </div>
      <p className="min-h-[18px] text-xs text-gray-500">
        {next ? <><b>{next.days - days}</b> more {next.days - days === 1 ? "day" : "days"} until the {next.name.toLowerCase().replace("mongle", "Mongle")}. It’s fine to skip days.</> : "The room is complete."}
      </p>

      <MongleRoom
        key={celebration ? "celebrate" : "room"}
        days={days}
        look={currentLook(entries, me.mongle, today)}
        skinId={activeSkin(entries, me.mongle)}
        hiddenRoom={me.mongle.hiddenRoom}
        celebration={celebration}
        onOpenCloset={() => setCloset(true)}
      />

      <p className="mb-3 text-center text-[17px] leading-relaxed text-gray-900">
        {todays ? "Thanks for writing today." : "How did today feel?"}
      </p>
      <button type="button" onClick={onWrite} className="w-full rounded-full bg-green-deep py-4 text-[16px] text-white shadow-lg shadow-green-deep/15 active:scale-[.99]">
        {hasDraft ? "Continue writing" : todays ? "Write another" : "Write"}
      </button>
      {todays ? (
        <button type="button" onClick={() => onOpenEntry(todays.id)} className="mt-3 text-sm text-gray-600 underline underline-offset-4">See today’s entry</button>
      ) : (
        <p className="mt-3 text-center text-xs text-gray-500">Good day or hard day, one sentence is enough.</p>
      )}

      <Closet open={closet} onClose={() => setCloset(false)} entries={entries} mongle={me.mongle} today={today} onChange={onMongleChange} />
    </div>
  );
}
