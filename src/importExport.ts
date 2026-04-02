import type { Quote, UsageEntry } from "./types";
import { emptyQuoteBase } from "./types";
import { newId } from "./storage";

export const EXPORT_VERSION = 2;

export interface ExportPayload {
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  quotes: Quote[];
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function coerceUsageEntry(x: unknown): UsageEntry | null {
  if (!isRecord(x)) return null;
  if (typeof x.at !== "number" || typeof x.text !== "string") return null;
  return { at: x.at, text: x.text.trim() };
}

export function coerceQuote(x: unknown): Quote | null {
  if (!isRecord(x)) return null;
  const text = typeof x.text === "string" ? x.text.trim() : "";
  if (!text) return null;
  const id = typeof x.id === "string" && x.id ? x.id : newId();
  const base = emptyQuoteBase();

  const author = typeof x.author === "string" ? x.author.trim() : "";
  let category = typeof x.category === "string" ? x.category.trim() : "";
  let tags: string[] = [];
  if (Array.isArray(x.tags)) {
    tags = x.tags.filter((t): t is string => typeof t === "string");
  }
  if (Array.isArray(x.categories)) {
    const cats = x.categories.filter((c): c is string => typeof c === "string");
    if (!category && cats.length > 0) {
      category = cats[0] ?? "";
      tags = [...tags, ...cats.slice(1)];
    }
  }

  const usageChronology: UsageEntry[] = [];
  if (Array.isArray(x.usageChronology)) {
    for (const e of x.usageChronology) {
      const u = coerceUsageEntry(e);
      if (u) usageChronology.push(u);
    }
  }

  const memoryTipRaw = x.memoryTip ?? x.memoryTips;
  const memoryTip =
    typeof memoryTipRaw === "string" ? memoryTipRaw.trim() : "";

  return {
    ...base,
    id,
    text,
    author,
    category,
    tags,
    favorite: typeof x.favorite === "boolean" ? x.favorite : false,
    personalStory:
      typeof x.personalStory === "string" ? x.personalStory.trim() : "",
    usageChronology,
    memoryTip,
    browseCount: typeof x.browseCount === "number" ? x.browseCount : 0,
    lastUsedAt:
      x.lastUsedAt === null || typeof x.lastUsedAt === "number"
        ? (x.lastUsedAt as number | null)
        : null,
    needsReview: typeof x.needsReview === "boolean" ? x.needsReview : false,
    quizStruggled:
      typeof x.quizStruggled === "boolean" ? x.quizStruggled : false,
    createdAt:
      typeof x.createdAt === "number" && Number.isFinite(x.createdAt)
        ? x.createdAt
        : Date.now(),
    ...(typeof x.deletedAt === "number" && Number.isFinite(x.deletedAt)
      ? { deletedAt: x.deletedAt }
      : {}),
  };
}

export function parseJsonQuotes(raw: string): { quotes: Quote[] } | { error: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw) as unknown;
  } catch {
    return { error: "Invalid JSON." };
  }

  let list: unknown[] | null = null;
  if (Array.isArray(data)) {
    list = data;
  } else if (isRecord(data) && Array.isArray(data.quotes)) {
    list = data.quotes;
  }

  if (!list) {
    return { error: "Expected a JSON array of quotes or { \"quotes\": [...] }." };
  }

  const quotes: Quote[] = [];
  for (const item of list) {
    const q = coerceQuote(item);
    if (q) quotes.push(q);
  }

  if (quotes.length === 0) {
    return { error: "No valid quotes found (each needs a non-empty \"text\")." };
  }

  return { quotes };
}

export function splitBulkPasteParagraphs(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  return normalized
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function quotesFromBulkPasteBodies(bodies: string[]): Omit<Quote, "id" | "createdAt">[] {
  const base = emptyQuoteBase();
  return bodies.map((text) => ({
    ...base,
    text,
    needsReview: true,
  }));
}

export function buildExportPayload(quotes: Quote[]): ExportPayload {
  return {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    quotes,
  };
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
