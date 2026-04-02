import { doc, getDoc, setDoc } from "firebase/firestore";
import { getDb } from "./firebase";
import { SUGGESTED_CATEGORIES } from "./types";

/** Ensure `users/{uid}` exists with default category list. */
export async function ensureUserProfile(uid: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      categories: [...SUGGESTED_CATEGORIES],
    });
  }
}
