import type { Quote } from "./types";

export interface QuizSetupFilters {
  favoritesOnly: boolean;
  category: string;
  author: string;
  tag: string;
  dateFrom: string;
  dateTo: string;
}

function startOfDayMs(isoDate: string): number | null {
  if (!isoDate.trim()) return null;
  const d = new Date(isoDate + "T00:00:00");
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

function endOfDayMs(isoDate: string): number | null {
  if (!isoDate.trim()) return null;
  const d = new Date(isoDate + "T23:59:59.999");
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export function applyQuizFilters(
  quotes: Quote[],
  f: QuizSetupFilters,
): Quote[] {
  return quotes.filter((q) => {
    if (f.favoritesOnly && !q.favorite) return false;
    if (f.category && norm(q.category) !== norm(f.category)) return false;
    if (f.author && !norm(q.author).includes(norm(f.author))) return false;
    if (f.tag) {
      const nt = norm(f.tag);
      if (!q.tags.some((t) => norm(t).includes(nt) || norm(t) === nt)) {
        return false;
      }
    }
    const from = startOfDayMs(f.dateFrom);
    const to = endOfDayMs(f.dateTo);
    if (from !== null && q.createdAt < from) return false;
    if (to !== null && q.createdAt > to) return false;
    return true;
  });
}
