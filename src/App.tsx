import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { arrayUnion, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useAuth } from "./auth/AuthContext";
import { Sidebar } from "./components/Sidebar";
import { mergeWithQuoteCategories } from "./categoryRegistry";
import { getDb } from "./firebase";
import { useQuotes, type BulkQuotePatch } from "./hooks/useQuotes";
import { importLocalQuotesToCloud } from "./migrateLocalToCloud";
import type { Quote } from "./types";
import { SUGGESTED_CATEGORIES } from "./types";
import type { Route } from "./routes";
import { uniqueAuthors, uniqueCategories } from "./quoteHelpers";
import { clearLocalQuotes, loadQuotes } from "./storage";
import {
  getImportBannerDismissed,
  setImportBannerDismissed,
} from "./uiPrefs";
import { HomeScreen } from "./screens/HomeScreen";
import { BrowseScreen } from "./screens/BrowseScreen";
import { AddSingleScreen } from "./screens/AddSingleScreen";
import { BulkPasteScreen } from "./screens/BulkPasteScreen";
import { EditQuoteScreen } from "./screens/EditQuoteScreen";
import { QuizScreen } from "./screens/QuizScreen";
import { ReviewQueueScreen } from "./screens/ReviewQueueScreen";
import { ImportExportScreen } from "./screens/ImportExportScreen";
import { ManageCategoriesScreen } from "./screens/ManageCategoriesScreen";
import { TrashScreen } from "./screens/TrashScreen";
import { FirebaseSetupScreen } from "./screens/FirebaseSetupScreen";
import { LoginScreen } from "./screens/LoginScreen";
import "./App.css";

export default function App() {
  const { user, loading, logOut, firebaseConfigured } = useAuth();

  if (loading) {
    return (
      <div className="app app-shell app-auth-loading">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!firebaseConfigured) {
    return <FirebaseSetupScreen />;
  }

  if (!user) {
    return <LoginScreen />;
  }

  return <AppAuthenticated user={user} logOut={logOut} />;
}

function AppAuthenticated({
  user,
  logOut,
}: {
  user: User;
  logOut: () => Promise<void>;
}) {
  const {
    quotes,
    trashQuotes,
    addQuote: addQuoteBase,
    updateQuote: updateQuoteBase,
    addQuotesBulk: addQuotesBulkBase,
    restoreQuotes: restoreQuotesBase,
    softDeleteQuotes,
    restoreQuoteFromTrash,
    permanentlyDeleteQuote,
    recordQuoteOpened,
    setQuizStruggled,
    setQuoteFavorite,
    renameCategoryOnQuotes,
    reassignCategoryOnQuotesDelete,
    bulkUpdateQuotes: bulkUpdateQuotesBase,
  } = useQuotes(user);

  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [categories, setCategories] = useState<string[]>([
    ...SUGGESTED_CATEGORIES,
  ]);
  const [knownAuthors, setKnownAuthors] = useState<string[]>([]);

  useEffect(() => {
    const db = getDb();
    if (!db) return;
    const ref = doc(db, "users", user.uid);
    return onSnapshot(ref, (snap) => {
      const data = snap.data();
      const raw = data?.categories;
      if (
        Array.isArray(raw) &&
        raw.every((x): x is string => typeof x === "string")
      ) {
        setCategories(
          [...new Set([...SUGGESTED_CATEGORIES, ...raw])].sort((a, b) =>
            a.localeCompare(b),
          ),
        );
      } else {
        setCategories([...SUGGESTED_CATEGORIES]);
      }
      const rawAuthors = data?.knownAuthors;
      if (
        Array.isArray(rawAuthors) &&
        rawAuthors.every((x): x is string => typeof x === "string")
      ) {
        setKnownAuthors(
          [...new Set(rawAuthors.map((a) => a.trim()).filter(Boolean))].sort(
            (a, b) => a.localeCompare(b),
          ),
        );
      } else {
        setKnownAuthors([]);
      }
      setCategoriesLoaded(true);
    });
  }, [user.uid]);

  useEffect(() => {
    if (!categoriesLoaded) return;
    const db = getDb();
    if (!db) return;
    updateDoc(doc(db, "users", user.uid), { categories }).catch(console.error);
  }, [categories, categoriesLoaded, user.uid]);

  const categoryOptions = useMemo(
    () => mergeWithQuoteCategories(categories, uniqueCategories(quotes)),
    [categories, quotes],
  );

  const authorHints = useMemo(() => {
    const fromQuotes = uniqueAuthors(quotes);
    const set = new Set<string>([...knownAuthors, ...fromQuotes]);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [knownAuthors, quotes]);

  const rememberAuthors = useCallback(
    async (names: string[]) => {
      const trimmed = [...new Set(names.map((n) => n.trim()).filter(Boolean))];
      if (trimmed.length === 0) return;
      const db = getDb();
      if (!db) return;
      await updateDoc(doc(db, "users", user.uid), {
        knownAuthors: arrayUnion(...trimmed),
      });
    },
    [user.uid],
  );

  const [localBrowserCount, setLocalBrowserCount] = useState(0);
  const [importBannerHidden, setImportBannerHidden] = useState(
    getImportBannerDismissed,
  );
  useEffect(() => {
    try {
      setLocalBrowserCount(loadQuotes().length);
    } catch {
      setLocalBrowserCount(0);
    }
  }, [user.uid]);

  const addQuote = useCallback(
    (input: Omit<Quote, "id" | "createdAt">) => {
      void addQuoteBase(input);
      if (input.category.trim()) {
        setCategories((c) =>
          mergeWithQuoteCategories(c, [input.category.trim()]),
        );
      }
      if (input.author.trim()) {
        void rememberAuthors([input.author]);
      }
    },
    [addQuoteBase, rememberAuthors],
  );

  const updateQuote = useCallback(
    (id: string, input: Omit<Quote, "id" | "createdAt">) => {
      void updateQuoteBase(id, input);
      if (input.category.trim()) {
        setCategories((c) =>
          mergeWithQuoteCategories(c, [input.category.trim()]),
        );
      }
      if (input.author.trim()) {
        void rememberAuthors([input.author]);
      }
    },
    [updateQuoteBase, rememberAuthors],
  );

  const addQuotesBulk = useCallback(
    (items: Omit<Quote, "id" | "createdAt">[]) => {
      void addQuotesBulkBase(items);
      void rememberAuthors(items.map((i) => i.author.trim()).filter(Boolean));
    },
    [addQuotesBulkBase, rememberAuthors],
  );

  const bulkUpdateQuotes = useCallback(
    async (ids: string[], patch: BulkQuotePatch) => {
      await bulkUpdateQuotesBase(ids, patch);
      const cat = patch.category;
      if (cat !== undefined && cat.trim()) {
        const label = cat.trim();
        setCategories((c) => mergeWithQuoteCategories(c, [label]));
      }
      if (patch.author !== undefined && patch.author.trim()) {
        void rememberAuthors([patch.author]);
      }
    },
    [bulkUpdateQuotesBase, rememberAuthors],
  );

  const restoreQuotes = useCallback(
    async (incoming: Quote[]) => {
      await restoreQuotesBase(incoming);
      setCategories((c) =>
        mergeWithQuoteCategories(c, uniqueCategories(incoming)),
      );
      void rememberAuthors(uniqueAuthors(incoming));
    },
    [restoreQuotesBase, rememberAuthors],
  );

  const [route, setRoute] = useState<Route>({ name: "home" });
  const [addExpanded, setAddExpanded] = useState(false);

  useEffect(() => {
    if (route.name === "add-single" || route.name === "bulk-paste") {
      setAddExpanded(true);
    }
  }, [route.name]);

  function navigate(next: Route) {
    setRoute(next);
  }

  function openEdit(id: string) {
    void recordQuoteOpened(id);
    setRoute({ name: "edit", id });
  }

  const editQuote =
    route.name === "edit"
      ? quotes.find((q) => q.id === route.id) ?? null
      : null;

  async function handleImportLocal() {
    const local = loadQuotes();
    await importLocalQuotesToCloud(user.uid);
    void rememberAuthors(uniqueAuthors(local));
    clearLocalQuotes();
    setLocalBrowserCount(0);
  }

  function dismissImportBanner() {
    setImportBannerDismissed(true);
    setImportBannerHidden(true);
  }

  return (
    <div className="app app-shell">
      <Sidebar
        route={route}
        navigate={navigate}
        addExpanded={addExpanded}
        setAddExpanded={setAddExpanded}
        trashCount={trashQuotes.length}
        onSignOut={logOut}
      />
      <div className="app-main">
        {localBrowserCount > 0 && !importBannerHidden ? (
          <div className="card import-local-banner">
            <p className="import-local-banner-text">
              <strong>{localBrowserCount}</strong> quote
              {localBrowserCount === 1 ? "" : "s"} in this browser only — not
              in your cloud yet.
            </p>
            <div className="import-local-banner-actions">
              <button
                type="button"
                className="btn btn-secondary btn-small"
                onClick={() => void handleImportLocal()}
              >
                Import to cloud
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-small import-local-dismiss"
                onClick={dismissImportBanner}
                aria-label="Dismiss"
              >
                Dismiss
              </button>
            </div>
          </div>
        ) : null}
        <div
          className={`app-content ${
            route.name === "edit" ||
            route.name === "add-single" ||
            route.name === "bulk-paste"
              ? "app-content-wide"
              : ""
          }`}
        >
          {route.name === "home" ? (
            <HomeScreen
              quotes={quotes}
              onToggleFavorite={(id, next) => void setQuoteFavorite(id, next)}
              onOpenQuote={openEdit}
            />
          ) : null}
          {route.name === "browse" ? (
            <BrowseScreen
              quotes={quotes}
              categoryOptions={categoryOptions}
              onOpenQuote={(q) => openEdit(q.id)}
              onToggleFavorite={(id, next) => void setQuoteFavorite(id, next)}
              onSoftDeleteQuotes={(ids) => void softDeleteQuotes(ids)}
              onBulkUpdateQuotes={(ids, patch) =>
                void bulkUpdateQuotes(ids, patch)
              }
            />
          ) : null}
          {route.name === "add-single" ? (
            <AddSingleScreen
              quotes={quotes}
              categories={categoryOptions}
              authorHints={authorHints}
              onAdd={addQuote}
            />
          ) : null}
          {route.name === "bulk-paste" ? (
            <BulkPasteScreen onImport={(items) => void addQuotesBulk(items)} />
          ) : null}
          {route.name === "quiz" ? (
            <QuizScreen
              quotes={quotes}
              categoryOptions={categoryOptions}
              onQuizStruggled={(id) => void setQuizStruggled(id, true)}
            />
          ) : null}
          {route.name === "review" ? (
            <ReviewQueueScreen quotes={quotes} onOpenQuote={openEdit} />
          ) : null}
          {route.name === "trash" ? (
            <TrashScreen
              trashQuotes={trashQuotes}
              onRestore={(id) => void restoreQuoteFromTrash(id)}
              onPermanentDelete={(id) => void permanentlyDeleteQuote(id)}
            />
          ) : null}
          {route.name === "import-export" ? (
            <ImportExportScreen quotes={quotes} onRestore={restoreQuotes} />
          ) : null}
          {route.name === "manage-categories" ? (
            <ManageCategoriesScreen
              categories={categories}
              setCategories={setCategories}
              quotes={quotes}
              renameCategoryOnQuotes={renameCategoryOnQuotes}
              reassignCategoryOnQuotesDelete={reassignCategoryOnQuotesDelete}
            />
          ) : null}
          {route.name === "edit" ? (
            editQuote ? (
              <EditQuoteScreen
                quote={editQuote}
                quotes={quotes}
                categories={categoryOptions}
                authorHints={authorHints}
                onUpdate={updateQuote}
                onCancel={() => navigate({ name: "browse" })}
                onToggleFavorite={(id, next) =>
                  void setQuoteFavorite(id, next)
                }
                onDeleteQuote={(id) => {
                  void softDeleteQuotes([id]);
                  navigate({ name: "browse" });
                }}
              />
            ) : (
              <div className="screen">
                <h1 className="screen-title">Quote not found</h1>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => navigate({ name: "home" })}
                >
                  Go home
                </button>
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
