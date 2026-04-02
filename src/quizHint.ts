/** First alphanumeric character (for display / level-1 hint). */
export function firstAlnumChar(word: string): string {
  const m = word.match(/[a-zA-Z0-9]/);
  return m ? m[0] : "";
}

/**
 * Level-2 hint: longer prefix of the blank token (after first letter).
 * Keeps punctuation structure from the original token.
 */
export function secondHintPrefix(word: string): string {
  const w = word.trim();
  if (w.length <= 2) return w;
  const n = Math.min(
    w.length - 1,
    Math.max(2, Math.round(w.length * 0.45)),
  );
  return w.slice(0, n);
}
