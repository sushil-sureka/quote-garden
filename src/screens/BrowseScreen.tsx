import { useEffect, useMemo, useState } from "react";
import type { Quote } from "../types";
import { BrowseQuoteCard } from "../components/BrowseQuoteCard";
import { SearchBar } from "../components/SearchBar";
import {
  defaultQuoteFilters,
  filterQuotes,
  filtersActive,
  hasBulkPatch,
  type BulkQuotePatch,
  type QuoteFilters,
} from "../hooks/useQuotes";
import { parseTagsInput, uniqueCategories, uniqueTags } from "../quoteHelpers";
import { sortQuotes, type BrowseSortKey } from "../browseSort";
import {
  getBrowseCompact,
  getBrowseFiltersExpanded,
  setBrowseCompact,
  setBrowseFiltersExpanded,
} from "../uiPrefs";

interface Props {
  quotes: Quote[];
  categoryOptions: string[];
  onOpenQuote: (quote: Quote) => void;
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onSoftDeleteQuotes: (ids: string[]) => void | Promise<void>;
  onBulkUpdateQuotes: (ids: string[], patch: BulkQuotePatch) => void | Promise<void>;
}

export function BrowseScreen({
  quotes,
  categoryOptions,
  onOpenQuote,
  onToggleFavorite,
  onSoftDeleteQuotes,
  onBulkUpdateQuotes,
}: Props) {
  const [filters, setFilters] = useState<QuoteFilters>(() =>
    defaultQuoteFilters(),
  );
  const [sort, setSort] = useState<BrowseSortKey>("newest");
  const [filtersExpanded, setFiltersExpanded] = useState(
    getBrowseFiltersExpanded,
  );
  const [compact, setCompact] = useState(getBrowseCompact);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(() => new Set<string>());
  const [bulkCategory, setBulkCategory] = useState("");
  const [bulkAuthor, setBulkAuthor] = useState("");
  const [bulkAuthorClear, setBulkAuthorClear] = useState(false);
  const [bulkTagsInput, setBulkTagsInput] = useState("");
  const [bulkTagsMode, setBulkTagsMode] = useState<"add" | "replace">("add");
  const [bulkTagsClearAll, setBulkTagsClearAll] = useState(false);

  useEffect(() => {
    setBrowseFiltersExpanded(filtersExpanded);
  }, [filtersExpanded]);

  useEffect(() => {
    setBrowseCompact(compact);
  }, [compact]);

  const mergedCategoryOptions = useMemo(() => {
    const set = new Set<string>([...categoryOptions, ...uniqueCategories(quotes)]);
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [categoryOptions, quotes]);

  const tagOptions = useMemo(() => uniqueTags(quotes), [quotes]);

  const filtered = useMemo(
    () => filterQuotes(quotes, filters),
    [quotes, filters],
  );

  const visible = useMemo(
    () => sortQuotes(filtered, sort),
    [filtered, sort],
  );

  const active = filtersActive(filters);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitSelectMode() {
    setSelectMode(false);
    setSelectedIds(new Set());
    setBulkCategory("");
    setBulkAuthor("");
    setBulkAuthorClear(false);
    setBulkTagsInput("");
    setBulkTagsMode("add");
    setBulkTagsClearAll(false);
  }

  function buildBulkPatch(): BulkQuotePatch | null {
    const patch: BulkQuotePatch = {};
    if (bulkCategory === "__BULK_CLEAR__") patch.category = "";
    else if (bulkCategory.trim()) patch.category = bulkCategory;

    if (bulkAuthorClear) patch.author = "";
    else if (bulkAuthor.trim()) patch.author = bulkAuthor.trim();

    const parsed = parseTagsInput(bulkTagsInput);
    if (bulkTagsMode === "replace") {
      if (bulkTagsClearAll) {
        patch.tagsReplace = [];
      } else if (parsed.length > 0) {
        patch.tagsReplace = parsed;
      }
    } else if (parsed.length > 0) {
      patch.tagsAdd = parsed;
    }

    if (!hasBulkPatch(patch)) return null;
    return patch;
  }

  function bulkConfirmLines(patch: BulkQuotePatch): string {
    const lines: string[] = [];
    if (patch.category !== undefined) {
      lines.push(
        `Category: ${patch.category === "" ? "(none)" : patch.category}`,
      );
    }
    if (patch.author !== undefined) {
      lines.push(
        `Author: ${patch.author === "" ? "(none)" : patch.author}`,
      );
    }
    if (patch.tagsReplace !== undefined) {
      lines.push(
        `Tags (replace): ${
          patch.tagsReplace.length === 0
            ? "(clear all)"
            : patch.tagsReplace.join(", ")
        }`,
      );
    } else if (patch.tagsAdd && patch.tagsAdd.length > 0) {
      lines.push(`Tags (add): ${patch.tagsAdd.join(", ")}`);
    }
    return lines.join("\n");
  }

  function applyBulkEdit() {
    if (selectedIds.size === 0) return;
    const patch = buildBulkPatch();
    if (!patch) {
      window.alert(
        "Choose at least one change: category, author, or tags (Add or Replace).",
      );
      return;
    }
    const n = selectedIds.size;
    if (
      !window.confirm(
        `Update ${n} selected quote${n === 1 ? "" : "s"}?\n\n${bulkConfirmLines(patch)}`,
      )
    ) {
      return;
    }
    void onBulkUpdateQuotes([...selectedIds], patch);
  }

  function bulkMoveToTrash() {
    if (selectedIds.size === 0) return;
    const n = selectedIds.size;
    if (
      !window.confirm(
        `Move ${n} quote${n === 1 ? "" : "s"} to Trash? You can restore them for up to 30 days.`,
      )
    ) {
      return;
    }
    void onSoftDeleteQuotes([...selectedIds]);
    exitSelectMode();
  }

  return (
    <div className="screen browse-screen">
      <div className="browse-sticky">
        <div className="browse-sticky-header">
          <h1 className="screen-title browse-screen-title">Browse</h1>
          <button
            type="button"
            className={`browse-density-toggle ${compact ? "browse-compact-on" : ""}`}
            onClick={() => setCompact((c) => !c)}
            aria-pressed={compact}
            title="Switch list spacing"
          >
            {compact ? "Comfortable" : "Compact"}
          </button>
        </div>
        <SearchBar
          filters={filters}
          onChange={setFilters}
          categoryOptions={mergedCategoryOptions}
          tagOptions={tagOptions}
          sort={sort}
          onSortChange={setSort}
          filtersExpanded={filtersExpanded}
          onToggleFilters={() => setFiltersExpanded((v) => !v)}
        />
        <div className="browse-toolbar">
          <p className="results-meta">
            {visible.length === quotes.length && !active
              ? `${quotes.length} quote${quotes.length === 1 ? "" : "s"}`
              : `${visible.length} of ${quotes.length} quotes`}
          </p>
          {selectMode ? (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                onClick={exitSelectMode}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-small"
                disabled={selectedIds.size === 0}
                onClick={bulkMoveToTrash}
              >
                Move to trash ({selectedIds.size})
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-ghost btn-small"
              onClick={() => setSelectMode(true)}
            >
              Select quotes
            </button>
          )}
          {active ? (
            <button
              type="button"
              className="btn btn-ghost btn-small btn-clear-filters"
              onClick={() => setFilters(defaultQuoteFilters())}
            >
              Clear filters
            </button>
          ) : null}
        </div>
        {selectMode && selectedIds.size > 0 ? (
          <div className="browse-bulk-panel card">
            <h2 className="browse-bulk-title">Bulk edit</h2>
            <p className="browse-bulk-hint muted">
              Set category, author, and/or tags below, then apply to all{" "}
              {selectedIds.size} selected quote
              {selectedIds.size === 1 ? "" : "s"}. Unchanged fields stay as they are.
            </p>
            <div className="browse-bulk-grid">
              <label className="field field-compact browse-bulk-field">
                <span className="field-label">Category</span>
                <select
                  className="input input-compact"
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                >
                  <option value="">— keep unchanged —</option>
                  <option value="__BULK_CLEAR__">— none —</option>
                  {mergedCategoryOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <div className="browse-bulk-author-block">
                <label className="field field-compact browse-bulk-field">
                  <span className="field-label">Author</span>
                  <input
                    type="text"
                    className="input input-compact"
                    value={bulkAuthor}
                    onChange={(e) => setBulkAuthor(e.target.value)}
                    disabled={bulkAuthorClear}
                    placeholder="Leave blank to keep"
                    autoComplete="off"
                  />
                </label>
                <label className="browse-bulk-check">
                  <input
                    type="checkbox"
                    checked={bulkAuthorClear}
                    onChange={(e) => setBulkAuthorClear(e.target.checked)}
                  />
                  Clear author
                </label>
              </div>
            </div>
            <div className="browse-bulk-tags-block">
              <label className="field field-compact browse-bulk-field">
                <span className="field-label">Tags</span>
                <input
                  type="text"
                  className="input input-compact"
                  value={bulkTagsInput}
                  onChange={(e) => setBulkTagsInput(e.target.value)}
                  placeholder="Comma-separated (e.g. stoic, work)"
                  autoComplete="off"
                />
              </label>
              <fieldset className="browse-bulk-tags-mode">
                <legend className="field-label">Tag mode</legend>
                <label className="browse-bulk-radio">
                  <input
                    type="radio"
                    name="bulk-tags-mode"
                    checked={bulkTagsMode === "add"}
                    onChange={() => {
                      setBulkTagsMode("add");
                      setBulkTagsClearAll(false);
                    }}
                  />
                  Add to existing
                </label>
                <label className="browse-bulk-radio">
                  <input
                    type="radio"
                    name="bulk-tags-mode"
                    checked={bulkTagsMode === "replace"}
                    onChange={() => setBulkTagsMode("replace")}
                  />
                  Replace all
                </label>
              </fieldset>
              {bulkTagsMode === "replace" ? (
                <label className="browse-bulk-check browse-bulk-clear-tags">
                  <input
                    type="checkbox"
                    checked={bulkTagsClearAll}
                    onChange={(e) => setBulkTagsClearAll(e.target.checked)}
                  />
                  Clear all tags on selected quotes
                </label>
              ) : null}
            </div>
            <button
              type="button"
              className="btn btn-primary btn-small browse-bulk-apply"
              onClick={applyBulkEdit}
            >
              Apply to selected
            </button>
          </div>
        ) : null}
      </div>
      {visible.length === 0 ? (
        <div className="empty">No quotes match these filters.</div>
      ) : (
        <ul
          className={`quote-list ${compact ? "browse-list-compact" : ""}`}
        >
          {visible.map((q) => (
            <li key={q.id}>
              <BrowseQuoteCard
                quote={q}
                onOpen={onOpenQuote}
                onToggleFavorite={onToggleFavorite}
                selectMode={selectMode}
                selected={selectedIds.has(q.id)}
                onToggleSelect={toggleSelect}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
