import type { Quote } from "./types";

export function uniqueCategories(quotes: Quote[]): string[] {
  const set = new Set<string>();
  for (const q of quotes) {
    if (q.category.trim()) set.add(q.category.trim());
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function uniqueTags(quotes: Quote[]): string[] {
  const set = new Set<string>();
  for (const q of quotes) {
    for (const t of q.tags) {
      if (t.trim()) set.add(t.trim());
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function uniqueAuthors(quotes: Quote[]): string[] {
  const set = new Set<string>();
  for (const q of quotes) {
    if (q.author.trim()) set.add(q.author.trim());
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function randomQuote(quotes: Quote[]): Quote | null {
  if (quotes.length === 0) return null;
  const i = Math.floor(Math.random() * quotes.length);
  return quotes[i] ?? null;
}

/** Split comma/semicolon/newline-separated tags from bulk-edit input. */
export function parseTagsInput(s: string): string[] {
  return s
    .split(/[,;\n]/)
    .map((t) => t.trim())
    .filter(Boolean);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
