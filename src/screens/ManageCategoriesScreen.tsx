import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import type { Quote } from "../types";

interface Props {
  categories: string[];
  setCategories: Dispatch<SetStateAction<string[]>>;
  quotes: Quote[];
  renameCategoryOnQuotes: (from: string, to: string) => Promise<void>;
  reassignCategoryOnQuotesDelete: (
    deleteTarget: string,
    reassign: string,
  ) => Promise<void>;
}

export function ManageCategoriesScreen({
  categories,
  setCategories,
  quotes,
  renameCategoryOnQuotes,
  reassignCategoryOnQuotesDelete,
}: Props) {
  const [newName, setNewName] = useState("");
  const [renameFrom, setRenameFrom] = useState<string | null>(null);
  const [renameTo, setRenameTo] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleteReassign, setDeleteReassign] = useState("");

  const sorted = useMemo(
    () => [...categories].sort((a, b) => a.localeCompare(b)),
    [categories],
  );

  const otherCategories = useMemo(() => {
    if (!deleteTarget) return sorted;
    return sorted.filter((c) => c !== deleteTarget);
  }, [sorted, deleteTarget]);

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const t = newName.trim();
    if (!t) return;
    setCategories((prev) =>
      [...new Set([...prev, t])].sort((a, b) => a.localeCompare(b)),
    );
    setNewName("");
  }

  function startRename(c: string) {
    setRenameFrom(c);
    setRenameTo(c);
  }

  async function applyRename(e: React.FormEvent) {
    e.preventDefault();
    if (!renameFrom) return;
    const to = renameTo.trim();
    if (!to || to === renameFrom) {
      setRenameFrom(null);
      return;
    }
    await renameCategoryOnQuotes(renameFrom, to);
    setCategories((prev) => {
      const next = prev.map((c) => (c === renameFrom ? to : c));
      return [...new Set(next)].sort((a, b) => a.localeCompare(b));
    });
    setRenameFrom(null);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const reassign =
      deleteReassign === "__blank__" ? "" : deleteReassign.trim();
    await reassignCategoryOnQuotesDelete(deleteTarget, reassign);
    setCategories((prev) => prev.filter((c) => c !== deleteTarget));
    setDeleteTarget(null);
    setDeleteReassign("");
  }

  const countUsing = (name: string) =>
    quotes.filter((q) => q.category === name).length;

  return (
    <div className="screen">
      <h1 className="screen-title">Manage categories</h1>
      <p className="screen-lead">
        Categories power dropdowns on Add, Edit, Browse, and Quiz. Renaming
        updates every quote that uses the old name.
      </p>

      <section className="card">
        <h2 className="card-title">Add category</h2>
        <form className="field-row" onSubmit={handleAdd}>
          <input
            className="input flex-grow"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category name"
          />
          <button type="submit" className="btn btn-secondary">
            Add
          </button>
        </form>
      </section>

      <section className="card">
        <h2 className="card-title">All categories</h2>
        <ul className="category-manage-list">
          {sorted.map((c) => (
            <li key={c} className="category-manage-row">
              <span className="category-manage-name">{c}</span>
              <span className="muted category-manage-count">
                {countUsing(c)} quote{countUsing(c) === 1 ? "" : "s"}
              </span>
              <div className="category-manage-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => startRename(c)}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => setDeleteTarget(c)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {renameFrom ? (
        <div className="modal-backdrop" role="presentation">
          <div className="modal card" role="dialog" aria-modal="true">
            <h2 className="card-title">Rename category</h2>
            <p className="bulk-desc">
              Rename <strong>{renameFrom}</strong> to a new label. All quotes
              using this category will be updated.
            </p>
            <form onSubmit={applyRename}>
              <label className="field">
                <span className="field-label">New name</span>
                <input
                  className="input"
                  value={renameTo}
                  onChange={(e) => setRenameTo(e.target.value)}
                  autoFocus
                />
              </label>
              <div className="bulk-row">
                <button type="submit" className="btn btn-primary">
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRenameFrom(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div className="modal-backdrop" role="presentation">
          <div className="modal card" role="dialog" aria-modal="true">
            <h2 className="card-title">Delete category</h2>
            <p className="bulk-desc">
              <strong>{deleteTarget}</strong> is used by{" "}
              {countUsing(deleteTarget)} quote
              {countUsing(deleteTarget) === 1 ? "" : "s"}. Reassign those
              quotes to another category, or leave them uncategorized.
            </p>
            <label className="field">
              <span className="field-label">Reassign to</span>
              <select
                className="input"
                value={deleteReassign}
                onChange={(e) => setDeleteReassign(e.target.value)}
              >
                <option value="__blank__">— Leave blank —</option>
                {otherCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <div className="bulk-row">
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmDelete}
              >
                Delete category
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteReassign("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
