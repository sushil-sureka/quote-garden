import { SUGGESTED_CATEGORIES } from "./types";

const KEY = "quote-garden.categories.v1";
const LEGACY_KEY = "openclaw.categories.v1";

export function loadCategoriesFromStorage(): string[] {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return [...SUGGESTED_CATEGORIES];
    const data = JSON.parse(raw) as unknown;
    if (Array.isArray(data) && data.every((x): x is string => typeof x === "string")) {
      const merged = new Set([...SUGGESTED_CATEGORIES, ...data]);
      if (localStorage.getItem(LEGACY_KEY) && !localStorage.getItem(KEY)) {
        localStorage.setItem(KEY, raw);
        localStorage.removeItem(LEGACY_KEY);
      }
      return [...merged].sort((a, b) => a.localeCompare(b));
    }
  } catch {
    /* ignore */
  }
  return [...SUGGESTED_CATEGORIES];
}

export function saveCategoriesToStorage(categories: string[]): void {
  localStorage.setItem(KEY, JSON.stringify(categories));
  localStorage.removeItem(LEGACY_KEY);
}

export function mergeWithQuoteCategories(
  categories: string[],
  quoteCategoryStrings: string[],
): string[] {
  const set = new Set([...categories, ...quoteCategoryStrings.map((c) => c.trim()).filter(Boolean)]);
  return [...set].sort((a, b) => a.localeCompare(b));
}
