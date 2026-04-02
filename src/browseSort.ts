import type { Quote } from "./types";

export type BrowseSortKey =
  | "newest"
  | "oldest"
  | "mostBrowsed"
  | "lastUsed"
  | "authorAz";

export function sortQuotes(quotes: Quote[], key: BrowseSortKey): Quote[] {
  const list = [...quotes];
  switch (key) {
    case "newest":
      return list.sort((a, b) => b.createdAt - a.createdAt);
    case "oldest":
      return list.sort((a, b) => a.createdAt - b.createdAt);
    case "mostBrowsed":
      return list.sort((a, b) => b.browseCount - a.browseCount);
    case "lastUsed": {
      return list.sort((a, b) => {
        const ta = a.lastUsedAt ?? 0;
        const tb = b.lastUsedAt ?? 0;
        return tb - ta;
      });
    }
    case "authorAz":
      return list.sort((a, b) =>
        normAuthor(a.author).localeCompare(normAuthor(b.author)),
      );
    default:
      return list;
  }
}

function normAuthor(a: string): string {
  return a.trim().toLowerCase() || "zzz";
}
