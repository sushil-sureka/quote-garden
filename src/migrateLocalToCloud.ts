import { doc, writeBatch } from "firebase/firestore";
import { getDb } from "./firebase";
import { quoteToFirestore } from "./firestoreQuoteMapper";
import type { Quote } from "./types";
import { loadQuotes } from "./storage";

const BATCH = 450;

export async function importLocalQuotesToCloud(uid: string): Promise<number> {
  const items = loadQuotes();
  if (items.length === 0) return 0;
  const db = getDb();
  if (!db) return 0;
  for (let i = 0; i < items.length; i += BATCH) {
    const slice = items.slice(i, i + BATCH);
    const batch = writeBatch(db);
    for (const q of slice) {
      batch.set(doc(db, "users", uid, "quotes", q.id), quoteToFirestore(q));
    }
    await batch.commit();
  }
  return items.length;
}

/** Bulk write quotes (e.g. import JSON) — caller ensures ids are unique. */
export async function writeQuotesBatch(uid: string, items: Quote[]): Promise<void> {
  if (items.length === 0) return;
  const db = getDb();
  if (!db) return;
  for (let i = 0; i < items.length; i += BATCH) {
    const slice = items.slice(i, i + BATCH);
    const batch = writeBatch(db);
    for (const q of slice) {
      batch.set(doc(db, "users", uid, "quotes", q.id), quoteToFirestore(q));
    }
    await batch.commit();
  }
}
