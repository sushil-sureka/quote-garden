import { Timestamp } from "firebase/firestore";
import { TRASH_RETENTION_MS } from "./trashRetention";
import type { Quote, UsageEntry } from "./types";
import { emptyQuoteBase } from "./types";

function toMillis(v: unknown): number | null {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  if (v instanceof Timestamp) return v.toMillis();
  return null;
}

function isUsageEntry(x: unknown): x is UsageEntry {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.at === "number" && typeof o.text === "string";
}

/** Serialize a quote for Firestore (no undefined fields). */
export function quoteToFirestore(q: Quote): Record<string, unknown> {
  return {
    id: q.id,
    text: q.text,
    author: q.author,
    category: q.category,
    tags: q.tags,
    favorite: q.favorite,
    personalStory: q.personalStory,
    usageChronology: q.usageChronology.map((u) => ({ at: u.at, text: u.text })),
    memoryTip: q.memoryTip,
    browseCount: q.browseCount,
    lastUsedAt: q.lastUsedAt,
    needsReview: q.needsReview,
    quizStruggled: q.quizStruggled,
    createdAt: q.createdAt,
    ...(typeof q.deletedAt === "number" ? { deletedAt: q.deletedAt } : {}),
  };
}

export function firestoreToQuote(data: Record<string, unknown>): Quote | null {
  if (typeof data.id !== "string" || typeof data.text !== "string") {
    return null;
  }
  const base = emptyQuoteBase();
  const chron: unknown = data.usageChronology;
  const usageChronology = Array.isArray(chron)
    ? chron.filter(isUsageEntry)
    : [];
  const tagsRaw = data.tags;
  const tags =
    Array.isArray(tagsRaw) && tagsRaw.every((t): t is string => typeof t === "string")
      ? tagsRaw
      : [];

  const createdAt = toMillis(data.createdAt) ?? Date.now();
  const lastUsedAt = toMillis(data.lastUsedAt);
  const deletedAtMs = toMillis(data.deletedAt);

  return {
    id: data.id,
    text: data.text,
    author: typeof data.author === "string" ? data.author : "",
    category: typeof data.category === "string" ? data.category : "",
    tags,
    favorite: typeof data.favorite === "boolean" ? data.favorite : base.favorite,
    personalStory:
      typeof data.personalStory === "string" ? data.personalStory : "",
    usageChronology,
    memoryTip: typeof data.memoryTip === "string" ? data.memoryTip : "",
    browseCount:
      typeof data.browseCount === "number" ? data.browseCount : base.browseCount,
    lastUsedAt,
    needsReview:
      typeof data.needsReview === "boolean" ? data.needsReview : base.needsReview,
    quizStruggled:
      typeof data.quizStruggled === "boolean"
        ? data.quizStruggled
        : base.quizStruggled,
    createdAt,
    ...(typeof deletedAtMs === "number" ? { deletedAt: deletedAtMs } : {}),
  };
}

/** Firestore docs without `deletedAt` are active; trashed quotes have a timestamp. */
export function isQuoteTrashed(q: Quote): boolean {
  return typeof q.deletedAt === "number";
}

/** Drop trashed quotes past retention (caller should hard-delete those docs). */
export function isTrashExpired(q: Quote, now: number = Date.now()): boolean {
  return (
    typeof q.deletedAt === "number" &&
    now - q.deletedAt > TRASH_RETENTION_MS
  );
}
