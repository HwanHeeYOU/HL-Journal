"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import WriteView from "@/components/views/WriteView";
import InsightView from "@/components/views/InsightView";
import { useState } from "react";
import type { MoodType, ReflectPayload } from "@/types";

/**
 * /write page
 *
 * Acts as the shell for the full write → direction → savor/reframe flow.
 *
 * Steps handled here:
 *   "write"   → WriteView (writing + direction picker + savor are all nested inside)
 *   "reframe" → InsightView (only reached when user picks Reframe)
 *
 * The Savor step lives entirely inside WriteView to avoid an extra page transition.
 */
function WritePageContent() {
  const router = useRouter();
  const params = useSearchParams();
  const mood = (params.get("mood") ?? "NotSure") as MoodType | "NotSure";

  const [reframePayload, setReframePayload] = useState<ReflectPayload | null>(null);

  // ── Reframe branch ─────────────────────────────────────────────────────────
  if (reframePayload) {
    return (
      <InsightView
        entryId={reframePayload.entryId}
        entryText={reframePayload.entryText}
        mood={reframePayload.mood}
        contexts={reframePayload.contexts}
        onBack={() => setReframePayload(null)}
      />
    );
  }

  // ── Write + direction + savor branch ───────────────────────────────────────
  return (
    <WriteView
      mood={mood}
      onBack={() => router.push("/")}
      onReflect={(payload) => {
        if (payload) {
          // User chose Reframe — render InsightView in this same page shell
          setReframePayload(payload);
        } else {
          // Empty entry — go home
          router.push("/");
        }
      }}
    />
  );
}

export default function WritePage() {
  return (
    <Suspense>
      <WritePageContent />
    </Suspense>
  );
}
