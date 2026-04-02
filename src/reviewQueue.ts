import type { Quote } from "./types";

const DAY_MS = 86_400_000;

/** Stale if last reference (open) was 30+ days ago, using createdAt if never opened. */
export function isStaleNotOpened(q: Quote, now: number): boolean {
  const ref = q.lastUsedAt ?? q.createdAt;
  return now - ref >= 30 * DAY_MS;
}

export function isInReviewQueue(q: Quote, now: number): boolean {
  return q.needsReview || q.quizStruggled || isStaleNotOpened(q, now);
}

export function reviewReasons(q: Quote, now: number): string[] {
  const reasons: string[] = [];
  if (q.needsReview) reasons.push("Needs review (bulk paste)");
  if (q.quizStruggled) reasons.push("Struggled in Quiz");
  if (isStaleNotOpened(q, now)) reasons.push("Not opened in 30+ days");
  return reasons;
}
