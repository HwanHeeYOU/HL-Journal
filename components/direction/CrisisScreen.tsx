"use client";

import { CRISIS_RESOURCES, type CrisisResource } from "@/lib/crisis";
import ScreenHeader from "@/components/ui/ScreenHeader";

interface Props {
  onBack: () => void;
  /** Override resources if the API returned a different list */
  resources?: CrisisResource[];
}

/**
 * CrisisScreen
 *
 * Shown when the entry matches the crisis filter.
 * No AI is called — this screen displays static help resources only.
 *
 * Design note: intentionally plain and calm.
 * The designer can apply colour, illustration, and copy in a later pass.
 */
export default function CrisisScreen({ onBack, resources }: Props) {
  const list = resources ?? CRISIS_RESOURCES;

  return (
    <div className="flex flex-col min-h-dvh bg-cream safe-top">
      <ScreenHeader title="" onBack={onBack} />

      <main className="flex-1 px-5 pt-2 pb-10 flex flex-col gap-6">
        {/* Mongle placeholder — designer fills in illustration */}
        <div
          className="w-20 h-20 rounded-full bg-green-card mx-auto mt-2 flex items-center justify-center"
          aria-hidden="true"
        >
          <span className="text-3xl">🌿</span>
        </div>

        <div className="text-center space-y-2">
          <h2 className="font-serif text-[24px] text-gray-900 leading-snug">
            You don't have to be alone right now.
          </h2>
          <p className="text-sm text-gray-500 leading-relaxed">
            It sounds like things might be really hard. These people are here
            to listen — anytime.
          </p>
        </div>

        {/* Resource list */}
        <ul className="space-y-3" aria-label="Crisis resources">
          {list.map((r) => (
            <ResourceCard key={r.label} resource={r} />
          ))}
        </ul>

        {/* Continue writing — always available */}
        <div className="mt-auto pt-4 space-y-3">
          <p className="text-xs text-gray-400 text-center">
            Your entry has been saved. You can keep writing or come back later.
          </p>
          <button
            onClick={onBack}
            className="w-full py-4 rounded-full border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 active:scale-[0.98] transition"
          >
            Go back to my entry
          </button>
        </div>
      </main>
    </div>
  );
}

function ResourceCard({ resource }: { resource: CrisisResource }) {
  const href = resource.url ?? (resource.phone ? `tel:${resource.phone}` : undefined);

  const inner = (
    <div className="bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3 shadow-sm">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{resource.label}</p>
        <p className="text-xs text-gray-500 mt-0.5 leading-snug">{resource.description}</p>
      </div>
      {resource.phone && (
        <span className="shrink-0 text-sm font-semibold text-green-deep tabular-nums">
          {resource.phone}
        </span>
      )}
      {!resource.phone && resource.url && (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6}
          className="w-4 h-4 text-gray-400 shrink-0">
          <path d="M5 10h10M10 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );

  if (href) {
    return (
      <li>
        <a href={href} target="_blank" rel="noopener noreferrer" className="block">
          {inner}
        </a>
      </li>
    );
  }
  return <li>{inner}</li>;
}
