import type { QuoteFilters } from "../hooks/useQuotes";
import type { BrowseSortKey } from "../browseSort";

interface Props {
  filters: QuoteFilters;
  onChange: (next: QuoteFilters) => void;
  categoryOptions: string[];
  tagOptions: string[];
  sort: BrowseSortKey;
  onSortChange: (s: BrowseSortKey) => void;
  filtersExpanded: boolean;
  onToggleFilters: () => void;
}

export function SearchBar({
  filters,
  onChange,
  categoryOptions,
  tagOptions,
  sort,
  onSortChange,
  filtersExpanded,
  onToggleFilters,
}: Props) {
  return (
    <div className="search-bar-wrap filter-panel">
      <div className="filter-bar-sticky">
        <label className="field field-inline field-compact flex-grow">
          <span className="field-label">Search</span>
          <input
            type="search"
            className="input input-compact"
            placeholder="Quote, story, tags, author…"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            autoComplete="off"
          />
        </label>
        <label className="field field-inline field-compact filter-sort-field">
          <span className="field-label">Sort</span>
          <select
            className="input input-compact"
            value={sort}
            onChange={(e) =>
              onSortChange(e.target.value as BrowseSortKey)
            }
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="mostBrowsed">Most browsed</option>
            <option value="lastUsed">Last used</option>
            <option value="authorAz">A–Z by author</option>
          </select>
        </label>
        <button
          type="button"
          className="btn btn-secondary btn-compact filter-toggle-btn"
          onClick={onToggleFilters}
          aria-expanded={filtersExpanded}
        >
          {filtersExpanded ? "Hide filters" : "More filters"}
        </button>
      </div>

      {filtersExpanded ? (
        <div className="search-bar search-bar-extended filter-grid-compact">
          <label className="field field-compact">
            <span className="field-label">Category</span>
            <select
              className="input input-compact"
              value={filters.category}
              onChange={(e) =>
                onChange({ ...filters, category: e.target.value })
              }
            >
              <option value="">Any</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="field field-compact">
            <span className="field-label">Tag (exact)</span>
            <select
              className="input input-compact"
              value={filters.tag}
              onChange={(e) => onChange({ ...filters, tag: e.target.value })}
            >
              <option value="">Any</option>
              {tagOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="field field-compact">
            <span className="field-label">Tag search</span>
            <input
              type="search"
              className="input input-compact"
              placeholder="Contains…"
              value={filters.tagSearch ?? ""}
              onChange={(e) =>
                onChange({ ...filters, tagSearch: e.target.value })
              }
              list="browse-tag-datalist"
              autoComplete="off"
            />
            <datalist id="browse-tag-datalist">
              {tagOptions.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </label>
          <label className="field field-compact">
            <span className="field-label">Author</span>
            <input
              type="search"
              className="input input-compact"
              placeholder="Author…"
              value={filters.author}
              onChange={(e) =>
                onChange({ ...filters, author: e.target.value })
              }
              autoComplete="off"
            />
          </label>
          <label className="field field-compact field-checkbox">
            <span className="field-label">Favorites</span>
            <label className="check-row check-row-compact">
              <input
                type="checkbox"
                checked={filters.favoritesOnly}
                onChange={(e) =>
                  onChange({ ...filters, favoritesOnly: e.target.checked })
                }
              />
              <span>Favorites only</span>
            </label>
          </label>
        </div>
      ) : null}
    </div>
  );
}
