"use client";

import { cn } from "@/lib/utils";
import type { ReflectDirection } from "@prisma/client";

interface Props {
  direction: ReflectDirection;
  selected: boolean;
  disabled?: boolean;
  onSelect: (direction: ReflectDirection) => void;
}

const COPY: Record<ReflectDirection, {
  emoji: string;
  title: string;
  subtitle: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}> = {
  SAVOR: {
    emoji: "🌱",
    title: "Savor",
    subtitle: "Notice what felt good — gratitude, connection, small joys.",
    accentBg: "bg-green-card",
    accentBorder: "border-green-deep",
    accentText: "text-green-deep",
  },
  REFRAME: {
    emoji: "🔄",
    title: "Reframe",
    subtitle: "Look at a difficult thought from a new angle.",
    accentBg: "bg-lavender-card",
    accentBorder: "border-purple-400",
    accentText: "text-purple-700",
  },
};

/**
 * DirectionCard
 *
 * Tappable card for one reflection direction.
 * Layout intentionally minimal — designer applies final colour/illustration.
 */
export default function DirectionCard({ direction, selected, disabled, onSelect }: Props) {
  const c = COPY[direction];

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(direction)}
      aria-pressed={selected}
      className={cn(
        "w-full text-left rounded-3xl border-2 p-5 transition-all duration-200",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-green-deep/40",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        selected
          ? cn(c.accentBg, c.accentBorder, "shadow-md")
          : "bg-white border-gray-200 hover:border-gray-300"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Emoji badge — placeholder for Mongle reaction art */}
        <span
          className={cn(
            "text-2xl w-10 h-10 rounded-full flex items-center justify-center shrink-0",
            selected ? "bg-white/60" : "bg-gray-50"
          )}
          aria-hidden="true"
        >
          {c.emoji}
        </span>

        <div className="flex-1 min-w-0 pt-0.5">
          <p className={cn("text-base font-semibold", selected ? c.accentText : "text-gray-900")}>
            {c.title}
          </p>
          <p className="text-sm text-gray-500 leading-snug mt-0.5">
            {c.subtitle}
          </p>
        </div>

        {/* Selection indicator */}
        <span
          className={cn(
            "shrink-0 w-5 h-5 mt-0.5 rounded-full border-2 flex items-center justify-center transition-colors",
            selected ? cn("border-transparent", c.accentBg === "bg-green-card" ? "bg-green-deep" : "bg-purple-500")
                     : "border-gray-300 bg-white"
          )}
          aria-hidden="true"
        >
          {selected && (
            <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3">
              <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      </div>
    </button>
  );
}
