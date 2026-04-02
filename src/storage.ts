import type { Quote, UsageEntry } from "./types";
import { emptyQuoteBase } from "./types";

const KEY_V2 = "quote-garden.quotes.v2";
const KEY_V1 = "quote-garden.quotes.v1";
const LEGACY_V2 = "openclaw.quotes.v2";
const LEGACY_V1 = "openclaw.quotes.v1";

function isUsageEntry(x: unknown): x is UsageEntry {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.at === "number" &&
    typeof o.text === "string"
  );
}

function isQuoteV2(x: unknown): x is Quote {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  if (
    typeof o.id !== "string" ||
    typeof o.text !== "string" ||
    typeof o.author !== "string" ||
    typeof o.category !== "string" ||
    !Array.isArray(o.tags) ||
    !o.tags.every((t): t is string => typeof t === "string") ||
    typeof o.favorite !== "boolean" ||
    typeof o.personalStory !== "string" ||
    !Array.isArray(o.usageChronology) ||
    !o.usageChronology.every(isUsageEntry) ||
    typeof o.memoryTip !== "string" ||
    typeof o.browseCount !== "number" ||
    (o.lastUsedAt !== null && typeof o.lastUsedAt !== "number") ||
    typeof o.needsReview !== "boolean" ||
    typeof o.quizStruggled !== "boolean" ||
    typeof o.createdAt !== "number" ||
    (o.deletedAt !== undefined && typeof o.deletedAt !== "number")
  ) {
    return false;
  }
  return true;
}

/** Legacy shape before v2. */
function isQuoteV1(x: unknown): x is {
  id: string;
  text: string;
  categories: string[];
  author: string;
  personalStory: string;
  memoryTips: string;
  createdAt: number;
} {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.text === "string" &&
    Array.isArray(o.categories) &&
    o.categories.every((c): c is string => typeof c === "string") &&
    typeof o.author === "string" &&
    typeof o.personalStory === "string" &&
    typeof o.memoryTips === "string" &&
    typeof o.createdAt === "number"
  );
}

function migrateV1ToV2(q: {
  id: string;
  text: string;
  categories: string[];
  author: string;
  personalStory: string;
  memoryTips: string;
  createdAt: number;
}): Quote {
  const cats = q.categories.map((c) => c.trim()).filter(Boolean);
  const category = cats[0] ?? "";
  const tags = cats.slice(1);
  const base = emptyQuoteBase();
  return {
    ...base,
    id: q.id,
    text: q.text,
    author: q.author,
    category,
    tags,
    personalStory: q.personalStory,
    memoryTip: q.memoryTips,
    createdAt: q.createdAt,
  };
}

function migrateLegacyQuoteKeys(): void {
  if (!localStorage.getItem(KEY_V2) && localStorage.getItem(LEGACY_V2)) {
    localStorage.setItem(KEY_V2, localStorage.getItem(LEGACY_V2)!);
    localStorage.removeItem(LEGACY_V2);
  }
  if (!localStorage.getItem(KEY_V1) && localStorage.getItem(LEGACY_V1)) {
    localStorage.setItem(KEY_V1, localStorage.getItem(LEGACY_V1)!);
    localStorage.removeItem(LEGACY_V1);
  }
}

function loadRaw(): unknown[] {
  migrateLegacyQuoteKeys();

  const v2 = localStorage.getItem(KEY_V2);
  if (v2) {
    try {
      const data = JSON.parse(v2) as unknown;
      if (Array.isArray(data)) return data;
    } catch {
      /* fall through */
    }
  }
  const v1 = localStorage.getItem(KEY_V1);
  if (v1) {
    try {
      const data = JSON.parse(v1) as unknown;
      if (Array.isArray(data)) {
        const migrated = data
          .map((item) =>
            isQuoteV1(item) ? migrateV1ToV2(item) : null,
          )
          .filter((x): x is Quote => x !== null && isQuoteV2(x));
        localStorage.setItem(KEY_V2, JSON.stringify(migrated));
        return migrated;
      }
    } catch {
      /* ignore */
    }
  }
  return [];
}

export function loadQuotes(): Quote[] {
  const raw = loadRaw();
  const out: Quote[] = [];
  for (const item of raw) {
    if (isQuoteV2(item)) {
      out.push(item);
    } else if (isQuoteV1(item)) {
      out.push(migrateV1ToV2(item));
    }
  }
  return out;
}

export function saveQuotes(quotes: Quote[]): void {
  localStorage.setItem(KEY_V2, JSON.stringify(quotes));
}

/** Clears legacy browser-only storage after migrating to cloud. */
export function clearLocalQuotes(): void {
  localStorage.removeItem(KEY_V2);
  localStorage.removeItem(KEY_V1);
  localStorage.removeItem(LEGACY_V2);
  localStorage.removeItem(LEGACY_V1);
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
