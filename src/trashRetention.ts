/** Quotes in trash are permanently deleted after this window. */
export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export function daysLeftInTrash(deletedAt: number): number {
  const expiresAt = deletedAt + TRASH_RETENTION_MS;
  return Math.max(0, Math.ceil((expiresAt - Date.now()) / (24 * 60 * 60 * 1000)));
}
