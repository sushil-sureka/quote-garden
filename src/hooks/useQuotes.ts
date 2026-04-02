import type { User } from "firebase/auth";
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getDb } from "../firebase";
import {
  firestoreToQuote,
  isQuoteTrashed,
  isTrashExpired,
  quoteToFirestore,
} from "../firestoreQuoteMapper";
import { writeQuotesBatch } from "../migrateLocalToCloud";
import { newId } from "../storage";
import type { Quote } from "../types";

export interface QuoteFilters {
  query: string;
  category: string;
  author: string;
  tag: string;
  /** Partial match on any tag (Browse). */
  tagSearch: string;
  favoritesOnly: boolean;
}

function normalize(s: string): string {
  return s.trim().toLowerCase();
}

function matchesQuery(q: Quote, queryStr: string): boolean {
  if (!queryStr) return true;
  const n = normalize(queryStr);
  const hay = [
    q.text,
    q.author,
    q.personalStory,
    q.memoryTip,
    q.category,
    ...q.tags,
  ]
    .join("\n")
    .toLowerCase();
  return hay.includes(n);
}

function matchesCategory(q: Quote, category: string): boolean {
  if (!category) return true;
  return normalize(q.category) === normalize(category);
}

function matchesAuthor(q: Quote, author: string): boolean {
  if (!author) return true;
  return normalize(q.author).includes(normalize(author));
}

function matchesTag(q: Quote, tag: string): boolean {
  if (!tag) return true;
  return q.tags.some((t) => normalize(t) === normalize(tag));
}

function matchesTagSearch(q: Quote, tagSearch: string): boolean {
  if (!tagSearch.trim()) return true;
  const n = normalize(tagSearch);
  return q.tags.some((t) => normalize(t).includes(n));
}

function matchesFavorites(q: Quote, favoritesOnly: boolean): boolean {
  if (!favoritesOnly) return true;
  return q.favorite;
}

export function filterQuotes(quotes: Quote[], f: QuoteFilters): Quote[] {
  return quotes.filter(
    (q) =>
      matchesQuery(q, f.query) &&
      matchesCategory(q, f.category) &&
      matchesAuthor(q, f.author) &&
      matchesTag(q, f.tag) &&
      matchesTagSearch(q, f.tagSearch ?? "") &&
      matchesFavorites(q, f.favoritesOnly),
  );
}

export function defaultQuoteFilters(): QuoteFilters {
  return {
    query: "",
    category: "",
    author: "",
    tag: "",
    tagSearch: "",
    favoritesOnly: false,
  };
}

/** Fields to apply to many quotes at once (omit a field to leave it unchanged). */
export interface BulkQuotePatch {
  category?: string;
  author?: string;
  tagsAdd?: string[];
  tagsReplace?: string[];
}

function mergeQuoteForBulk(existing: Quote, patch: BulkQuotePatch): Quote {
  const next: Quote = {
    ...existing,
    needsReview: false,
    quizStruggled: false,
  };
  if (patch.category !== undefined) next.category = patch.category;
  if (patch.author !== undefined) next.author = patch.author;
  if (patch.tagsReplace !== undefined) {
    next.tags = [...patch.tagsReplace];
  } else if (patch.tagsAdd && patch.tagsAdd.length > 0) {
    const s = new Set<string>();
    for (const t of existing.tags) {
      if (t.trim()) s.add(t.trim());
    }
    for (const t of patch.tagsAdd) {
      if (t.trim()) s.add(t.trim());
    }
    next.tags = [...s].sort((a, b) => a.localeCompare(b));
  }
  return next;
}

export function hasBulkPatch(patch: BulkQuotePatch): boolean {
  return (
    patch.category !== undefined ||
    patch.author !== undefined ||
    patch.tagsReplace !== undefined ||
    (patch.tagsAdd !== undefined && patch.tagsAdd.length > 0)
  );
}

export function filtersActive(f: QuoteFilters): boolean {
  return (
    f.query.trim() !== "" ||
    f.category !== "" ||
    f.author.trim() !== "" ||
    f.tag !== "" ||
    (f.tagSearch ?? "").trim() !== "" ||
    f.favoritesOnly
  );
}

export function useQuotes(user: User | null) {
  const [snapshotQuotes, setSnapshotQuotes] = useState<Quote[]>([]);
  const uid = user?.uid ?? null;

  const quotes = useMemo(
    () => snapshotQuotes.filter((q) => !isQuoteTrashed(q)),
    [snapshotQuotes],
  );

  const trashQuotes = useMemo(
    () =>
      [...snapshotQuotes.filter((q) => isQuoteTrashed(q))].sort(
        (a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0),
      ),
    [snapshotQuotes],
  );

  useEffect(() => {
    if (!uid) {
      setSnapshotQuotes([]);
      return;
    }
    const db = getDb();
    if (!db) {
      setSnapshotQuotes([]);
      return;
    }
    const q = query(
      collection(db, "users", uid, "quotes"),
      orderBy("createdAt", "desc"),
    );
    return onSnapshot(q, (snap) => {
      const next: Quote[] = [];
      for (const d of snap.docs) {
        const parsed = firestoreToQuote(d.data() as Record<string, unknown>);
        if (parsed) next.push(parsed);
      }
      setSnapshotQuotes(next);
    });
  }, [uid]);

  const quoteRef = useCallback(
    (id: string) => {
      const db = getDb();
      if (!db || !uid) {
        throw new Error("Firestore not available");
      }
      return doc(db, "users", uid, "quotes", id);
    },
    [uid],
  );

  const addQuote = useCallback(
    async (input: Omit<Quote, "id" | "createdAt">) => {
      if (!uid || !getDb()) return;
      const id = newId();
      const q: Quote = { ...input, id, createdAt: Date.now() };
      await setDoc(quoteRef(id), quoteToFirestore(q));
    },
    [uid, quoteRef],
  );

  const softDeleteQuotes = useCallback(
    async (ids: string[]) => {
      if (!uid || !getDb() || ids.length === 0) return;
      const db = getDb();
      if (!db) return;
      const now = Date.now();
      for (let i = 0; i < ids.length; i += 450) {
        const batch = writeBatch(db);
        for (const id of ids.slice(i, i + 450)) {
          batch.update(quoteRef(id), { deletedAt: now });
        }
        await batch.commit();
      }
    },
    [uid, quoteRef],
  );

  const restoreQuoteFromTrash = useCallback(
    async (id: string) => {
      if (!uid || !getDb()) return;
      await updateDoc(quoteRef(id), { deletedAt: deleteField() });
    },
    [uid, quoteRef],
  );

  const permanentlyDeleteQuote = useCallback(
    async (id: string) => {
      if (!uid || !getDb()) return;
      await deleteDoc(quoteRef(id));
    },
    [uid, quoteRef],
  );

  useEffect(() => {
    if (!uid || !getDb()) return;
    const expired = trashQuotes.filter((q) => isTrashExpired(q));
    if (expired.length === 0) return;
    const db = getDb();
    if (!db) return;
    void (async () => {
      for (let i = 0; i < expired.length; i += 450) {
        const batch = writeBatch(db);
        for (const q of expired.slice(i, i + 450)) {
          batch.delete(quoteRef(q.id));
        }
        await batch.commit();
      }
    })();
  }, [uid, trashQuotes, quoteRef]);

  const bulkUpdateQuotes = useCallback(
    async (ids: string[], patch: BulkQuotePatch) => {
      if (!uid || !getDb() || ids.length === 0 || !hasBulkPatch(patch)) return;
      const db = getDb();
      if (!db) return;
      const byId = new Map(quotes.map((q) => [q.id, q]));
      for (let i = 0; i < ids.length; i += 450) {
        const batch = writeBatch(db);
        const slice = ids.slice(i, i + 450);
        for (const id of slice) {
          const existing = byId.get(id);
          if (!existing) continue;
          const merged = mergeQuoteForBulk(existing, patch);
          const payload = { ...quoteToFirestore(merged) };
          if (typeof merged.deletedAt !== "number") {
            payload.deletedAt = deleteField();
          }
          batch.set(quoteRef(id), payload, { merge: true });
        }
        await batch.commit();
      }
    },
    [uid, quotes, quoteRef],
  );

  const updateQuote = useCallback(
    async (id: string, input: Omit<Quote, "id" | "createdAt">) => {
      if (!uid || !getDb()) return;
      const ref = quoteRef(id);
      const snap = await getDoc(ref);
      if (!snap.exists()) return;
      const existing = firestoreToQuote(snap.data() as Record<string, unknown>);
      if (!existing) return;
      const merged: Quote = {
        ...existing,
        ...input,
        id,
        createdAt: existing.createdAt,
        needsReview: false,
        quizStruggled: false,
      };
      const payload = { ...quoteToFirestore(merged) };
      if (typeof merged.deletedAt !== "number") {
        payload.deletedAt = deleteField();
      }
      await setDoc(ref, payload, { merge: true });
    },
    [uid, quoteRef],
  );

  const addQuotesBulk = useCallback(
    async (items: Omit<Quote, "id" | "createdAt">[]) => {
      if (!uid || items.length === 0) return;
      const db = getDb();
      if (!db) return;
      const base = Date.now();
      for (let i = 0; i < items.length; i += 450) {
        const slice = items.slice(i, i + 450);
        const batch = writeBatch(db);
        let j = 0;
        for (const input of slice) {
          const id = newId();
          const q: Quote = { ...input, id, createdAt: base + j };
          batch.set(doc(db, "users", uid, "quotes", id), quoteToFirestore(q));
          j += 1;
        }
        await batch.commit();
      }
    },
    [uid],
  );

  const mergeImportedQuotes = useCallback(
    async (incoming: Quote[]) => {
      if (!uid || incoming.length === 0) return;
      await writeQuotesBatch(uid, incoming);
    },
    [uid],
  );

  const restoreQuotes = useCallback(
    async (incoming: Quote[]) => {
      if (!uid) return;
      const db = getDb();
      if (!db) return;
      const col = collection(db, "users", uid, "quotes");
      const snap = await getDocs(col);
      const refs = snap.docs.map((d) => d.ref);
      for (let i = 0; i < refs.length; i += 450) {
        const batch = writeBatch(db);
        for (const r of refs.slice(i, i + 450)) {
          batch.delete(r);
        }
        await batch.commit();
      }
      await writeQuotesBatch(uid, incoming);
    },
    [uid],
  );

  const recordQuoteOpened = useCallback(
    async (id: string) => {
      if (!uid || !getDb()) return;
      const now = Date.now();
      await updateDoc(quoteRef(id), {
        browseCount: increment(1),
        lastUsedAt: now,
      });
    },
    [uid, quoteRef],
  );

  const setQuizStruggled = useCallback(
    async (id: string, struggled: boolean) => {
      if (!uid || !getDb()) return;
      await updateDoc(quoteRef(id), { quizStruggled: struggled });
    },
    [uid, quoteRef],
  );

  const setQuoteFavorite = useCallback(
    async (id: string, favorite: boolean) => {
      if (!uid || !getDb()) return;
      await updateDoc(quoteRef(id), { favorite });
    },
    [uid, quoteRef],
  );

  const renameCategoryOnQuotes = useCallback(
    async (from: string, to: string) => {
      if (!uid) return;
      const db = getDb();
      if (!db) return;
      const targets = quotes.filter(
        (q) => q.category.trim() === from.trim() && to.trim() && to !== from,
      );
      for (let i = 0; i < targets.length; i += 450) {
        const batch = writeBatch(db);
        for (const q of targets.slice(i, i + 450)) {
          batch.update(quoteRef(q.id), { category: to.trim() });
        }
        await batch.commit();
      }
    },
    [uid, quotes, quoteRef],
  );

  const reassignCategoryOnQuotesDelete = useCallback(
    async (deleteTarget: string, reassign: string) => {
      if (!uid) return;
      const db = getDb();
      if (!db) return;
      const targets = quotes.filter((q) => q.category === deleteTarget);
      for (let i = 0; i < targets.length; i += 450) {
        const batch = writeBatch(db);
        for (const q of targets.slice(i, i + 450)) {
          batch.update(quoteRef(q.id), { category: reassign });
        }
        await batch.commit();
      }
    },
    [uid, quotes, quoteRef],
  );

  return useMemo(
    () => ({
      quotes,
      trashQuotes,
      addQuote,
      softDeleteQuotes,
      restoreQuoteFromTrash,
      permanentlyDeleteQuote,
      bulkUpdateQuotes,
      updateQuote,
      addQuotesBulk,
      mergeImportedQuotes,
      restoreQuotes,
      recordQuoteOpened,
      setQuizStruggled,
      setQuoteFavorite,
      renameCategoryOnQuotes,
      reassignCategoryOnQuotesDelete,
    }),
    [
      quotes,
      trashQuotes,
      addQuote,
      softDeleteQuotes,
      restoreQuoteFromTrash,
      permanentlyDeleteQuote,
      bulkUpdateQuotes,
      updateQuote,
      addQuotesBulk,
      mergeImportedQuotes,
      restoreQuotes,
      recordQuoteOpened,
      setQuizStruggled,
      setQuoteFavorite,
      renameCategoryOnQuotes,
      reassignCategoryOnQuotesDelete,
    ],
  );
}
