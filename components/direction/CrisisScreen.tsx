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
      <h1 className="mb-2 text-center text-[21px] leading-snug text-gray-900">오늘 적어준 마음이<br />많이 무겁게 느껴져요.</h1>
      <p className="mb-6 text-center text-sm leading-relaxed text-gray-600">
        오늘은 질문 대신, 지금의 마음을 함께 나눌 수 있는 곳을 먼저 알려드릴게요. 혼자 견디지 않아도 괜찮아요.
      </p>
      <ul className="space-y-2.5" aria-label="도움받을 수 있는 곳">
        {CRISIS_RESOURCES.map((r) => (
          <li key={r.label}>
            <a href={`tel:${r.phone}`} className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-sm">
              <span>
                <span className="block text-[15px] text-gray-900">{r.label}</span>
                <span className="block text-xs text-gray-500">{r.description}</span>
              </span>
              <span className="shrink-0 text-[17px] font-semibold tabular-nums text-green-deep">{r.phone}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-center text-xs leading-relaxed text-gray-500">
        일기는 내 기록에만 저장되어 있어요.<br />이 앱은 상담이나 치료를 대신하지 않아요.
      </p>
      <button type="button" onClick={onClose} className="mt-6 w-full rounded-full border border-gray-300 bg-white py-3.5 text-[15px] text-gray-700">
        홈으로 돌아가기
      </button>
    </div>
  );
}
