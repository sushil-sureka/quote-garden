export type QuizDifficulty = "easy" | "medium" | "hard";

const STOP = new Set(
  [
    "the",
    "a",
    "an",
    "and",
    "or",
    "but",
    "in",
    "on",
    "at",
    "to",
    "for",
    "of",
    "as",
    "by",
    "with",
    "from",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "being",
    "have",
    "has",
    "had",
    "do",
    "does",
    "did",
    "will",
    "would",
    "could",
    "should",
    "may",
    "might",
    "must",
    "can",
    "it",
    "its",
    "this",
    "that",
    "these",
    "those",
    "i",
    "you",
    "he",
    "she",
    "we",
    "they",
    "my",
    "your",
    "his",
    "her",
    "their",
    "not",
    "no",
    "so",
    "if",
    "than",
    "then",
    "too",
    "very",
    "just",
    "only",
    "also",
    "into",
    "out",
    "up",
    "down",
    "about",
    "over",
    "after",
    "before",
    "between",
    "both",
    "each",
    "few",
    "more",
    "most",
    "other",
    "some",
    "such",
    "same",
    "here",
    "there",
    "when",
    "where",
    "why",
    "how",
    "all",
    "any",
    "both",
    "nor",
    "yet",
  ].map((w) => w.toLowerCase()),
);

export interface BlankToken {
  index: number;
  word: string;
  /** Lowercase alnum for comparison. */
  key: string;
}

export interface QuizMask {
  /** Segments: string text or { blank: true, index } */
  segments: ({ type: "text"; value: string } | { type: "blank"; index: number })[];
  blanks: BlankToken[];
  originalText: string;
}

function tokenizeWords(text: string): { start: number; end: number; raw: string }[] {
  const out: { start: number; end: number; raw: string }[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.push({ start: m.index, end: m.index + m[0].length, raw: m[0] });
  }
  return out;
}

function alnumKey(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9']/g, "").toLowerCase();
}

function isMeaningful(raw: string): boolean {
  const key = alnumKey(raw);
  if (key.length < 2) return false;
  return !STOP.has(key);
}

/** Deterministic pseudo-random from seed string. */
function seededPick<T>(arr: T[], seed: string, count: number): T[] {
  if (arr.length <= count) return [...arr];
  const indices = new Set<number>();
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) | 0;
  }
  let guard = 0;
  while (indices.size < count && guard < 500) {
    h = (h * 1103515245 + 12345) | 0;
    indices.add(Math.abs(h) % arr.length);
    guard++;
  }
  return [...indices].sort((a, b) => a - b).map((i) => arr[i]);
}

export function buildQuizMask(
  text: string,
  difficulty: QuizDifficulty,
  seed: string,
): QuizMask | null {
  const words = tokenizeWords(text);
  const meaningful: { i: number; raw: string }[] = [];
  words.forEach((w, i) => {
    if (isMeaningful(w.raw)) meaningful.push({ i, raw: w.raw });
  });
  if (meaningful.length === 0) {
    /* fallback: blank any non-tiny words */
    words.forEach((w, i) => {
      if (alnumKey(w.raw).length >= 4) meaningful.push({ i, raw: w.raw });
    });
  }
  if (meaningful.length === 0) return null;

  let toBlank: { i: number; raw: string }[] = [];
  if (difficulty === "easy") {
    const n = Math.min(2, meaningful.length);
    toBlank = seededPick(meaningful, seed + "e", n);
  } else if (difficulty === "medium") {
    const n =
      meaningful.length <= 2
        ? meaningful.length
        : meaningful.length === 3
          ? 3
          : Math.min(meaningful.length, 3 + (Math.abs(seed.charCodeAt(0) + seed.length) % 2));
    toBlank = seededPick(meaningful, seed + "m", n);
  } else {
    const half = Math.ceil(meaningful.length / 2);
    toBlank = meaningful.slice(-half);
  }

  const blankWordIndices = new Set(toBlank.map((t) => t.i));
  const blanks: BlankToken[] = [];
  let bi = 0;

  const segments: QuizMask["segments"] = [];
  let pos = 0;
  words.forEach((w, wi) => {
    if (pos < w.start) {
      segments.push({ type: "text", value: text.slice(pos, w.start) });
    }
    if (blankWordIndices.has(wi)) {
      blanks.push({
        index: bi,
        word: w.raw,
        key: alnumKey(w.raw),
      });
      segments.push({ type: "blank", index: bi });
      bi++;
    } else {
      segments.push({ type: "text", value: w.raw });
    }
    pos = w.end;
  });
  if (pos < text.length) {
    segments.push({ type: "text", value: text.slice(pos) });
  }

  return { segments, blanks, originalText: text };
}

export function normalizeAnswer(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9']/g, "");
}

export function answersMatchBlank(user: string, expected: string): boolean {
  if (!expected) return !user;
  return normalizeAnswer(user) === normalizeAnswer(expected);
}
