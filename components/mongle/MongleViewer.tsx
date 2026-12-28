"use client";

import { useMemo } from "react";
import {
  buildMongleSvg,
  MONGLE_REACTIONS,
  type MongleFace,
  type MongleReaction,
} from "@/lib/mongle";
import { cn } from "@/lib/utils";

interface Props {
  /** Which expression to show */
  face?: MongleFace;
  /** Theme/discovery skin ID ("" = default cream) */
  skinId?: string;
  /** Short reaction caption rendered as a speech bubble */
  reaction?: MongleReaction;
  /** Whether to hide the sprout (e.g. when wearing a hat accessory later) */
  showSprout?: boolean;
  /** Display size preset */
  size?: "sm" | "md" | "lg";
  /** Additional class on the wrapper div */
  className?: string;
}

const SIZE_MAP: Record<NonNullable<Props["size"]>, string> = {
  sm: "w-16 h-16",
  md: "w-24 h-24",
  lg: "w-36 h-36",
};

const BUBBLE_SIZE_MAP: Record<NonNullable<Props["size"]>, string> = {
  sm: "text-[11px] max-w-[160px]",
  md: "text-xs max-w-[200px]",
  lg: "text-sm max-w-[240px]",
};

/**
 * MongleViewer
 *
 * Renders the Mongle character SVG (from lib/mongle.ts) with an optional
 * speech bubble showing a contextual reaction string.
 *
 * MVP scope: face expression + skin colour + reaction text only.
 * Accessory layers (closet system) are wired up in a later phase.
 */
export default function MongleViewer({
  face = "default",
  skinId = "",
  reaction,
  showSprout = true,
  size = "md",
  className,
}: Props) {
  // Build the SVG string once; only rebuild when inputs change
  const svgString = useMemo(
    () => buildMongleSvg({ face, skinId, showSprout }),
    [face, skinId, showSprout]
  );

  const reactionText = reaction ? MONGLE_REACTIONS[reaction] : undefined;

  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)}>
      {/* SVG character */}
      <div
        className={cn("shrink-0", SIZE_MAP[size])}
        aria-label="Mongle character"
        // dangerouslySetInnerHTML is safe here: svgString is built entirely
        // from our own template in lib/mongle.ts, never from user input.
        dangerouslySetInnerHTML={{ __html: svgString }}
      />

      {/* Speech bubble */}
      {reactionText && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "relative bg-white rounded-2xl rounded-tl-sm px-3 py-2 shadow-sm",
            "text-gray-700 text-center leading-snug",
            BUBBLE_SIZE_MAP[size]
          )}
        >
          {reactionText}
          {/* Bubble tail */}
          <span
            aria-hidden="true"
            className="absolute -top-1.5 left-4 w-3 h-1.5 overflow-hidden"
          >
            <span className="block w-3 h-3 bg-white rotate-45 origin-bottom-left shadow-sm" />
          </span>
        </div>
      )}
    </div>
  );
}
