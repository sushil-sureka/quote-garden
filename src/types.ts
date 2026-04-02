export interface UsageEntry {
  at: number;
  text: string;
}

export interface Quote {
  id: string;
  text: string;
  author: string;
  /** Single primary category (dropdown everywhere). */
  category: string;
  /** Situational tags — separate from category. */
  tags: string[];
  favorite: boolean;
  personalStory: string;
  /** Newest first in UI. */
  usageChronology: UsageEntry[];
  memoryTip: string;
  browseCount: number;
  lastUsedAt: number | null;
  /** Bulk paste not yet enriched. */
  needsReview: boolean;
  /** Quiz “Struggled” — cleared when quote is saved from edit. */
  quizStruggled: boolean;
  createdAt: number;
  /**
   * Soft-delete: when set, quote is in trash and hidden from normal views.
   * Omitted on older Firestore documents — treated as active (backward compatible).
   */
  deletedAt?: number;
}

export const SUGGESTED_CATEGORIES = [
  "Finance",
  "Wisdom",
  "Life",
  "Work",
  "Health",
  "Relationships",
  "Growth",
  "Creativity",
] as const;

export function emptyQuoteBase(): Omit<Quote, "id" | "text" | "createdAt"> {
  return {
    author: "",
    category: "",
    tags: [],
    favorite: false,
    personalStory: "",
    usageChronology: [],
    memoryTip: "",
    browseCount: 0,
    lastUsedAt: null,
    needsReview: false,
    quizStruggled: false,
  };
}
