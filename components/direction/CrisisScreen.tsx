"use client";

import Mongle from "@/components/mongle/Mongle";
import { CRISIS_RESOURCES } from "@/lib/crisis";

interface Props {
  onClose: () => void;
}

/**
 * 위기 안내 화면 — 일기에 위기 표현이 있을 때 AI 답변 대신 보여 준다.
 * AI를 부르지 않고, 보상이나 축하도 없다. 문구는 gratitude-lens의 안내문을 따랐다.
 */
export default function CrisisScreen({ onClose }: Props) {
  return (
    <div className="flex min-h-dvh flex-col bg-cream px-5 pb-10 pt-14">
      <div className="mb-5 flex justify-center"><Mongle width={110} /></div>
      <h1 className="mb-2 text-center text-[21px] leading-snug text-gray-900">What you wrote today<br />sounds very heavy.</h1>
      <p className="mb-6 text-center text-sm leading-relaxed text-gray-600">
        Instead of a question, here are people you can talk to right now. You don’t have to get through this alone.
      </p>
      <ul className="space-y-2.5" aria-label="Where to get help">
        {CRISIS_RESOURCES.map((r) => (
          <li key={r.label}>
            <a {...(r.url ? { href: r.url, target: "_blank", rel: "noopener noreferrer" } : { href: `tel:${r.phone}` })} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-sm">
              <span>
                <span className="block text-[15px] text-gray-900">{r.label}</span>
                <span className="block text-xs text-gray-500">{r.description}</span>
              </span>
              <span className="shrink-0 text-[17px] font-semibold tabular-nums text-green-deep">{r.phone ?? "Open"}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-xs leading-relaxed text-gray-500">
        Your entry is saved only in your own diary.<br />This app does not replace counseling or treatment.
      </p>
      <button type="button" onClick={onClose} className="mt-6 w-full rounded-full border border-gray-300 bg-white py-3.5 text-[15px] text-gray-700">
        Back to home
      </button>
    </div>
  );
}
