import type { Quote } from "../types";
import { FavoriteStar } from "./FavoriteStar";

interface Props {
  quote: Quote;
  onOpen: (quote: Quote) => void;
  onToggleFavorite: (id: string, next: boolean) => void;
  selectMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

function formatLastUsedShort(iso: number | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function BrowseQuoteCard({
  quote,
  onOpen,
  onToggleFavorite,
  selectMode = false,
  selected = false,
  onToggleSelect,
}: Props) {
  const lastUsedLabel = formatLastUsedShort(quote.lastUsedAt);
  const lastUsedTitle = quote.lastUsedAt
    ? new Date(quote.lastUsedAt).toLocaleString()
    : undefined;

  return (
    <article
      className={`card quote-card browse-card-v2 ${selectMode ? "browse-card-v2-select" : ""}`}
    >
      <div className="browse-card-toolbar">
        <div className="browse-card-toolbar-left">
          {selectMode ? (
            <input
              type="checkbox"
              className="browse-card-select-cb"
              checked={selected}
              onChange={() => onToggleSelect?.(quote.id)}
              onClick={(e) => e.stopPropagation()}
              aria-label={selected ? "Deselect quote" : "Select quote"}
            />
          ) : quote.needsReview ? (
            <span
              className="needs-review-icon"
              title="Needs review"
              aria-label="Needs review"
              role="img"
            >
              !
            </span>
          ) : (
            <span className="browse-card-toolbar-spacer" aria-hidden />
          )}
        </div>
        <p
          className="browse-card-toolbar-stats"
          aria-label={`Browse opens ${quote.browseCount}. Last used ${
            quote.lastUsedAt ? lastUsedTitle : "never"
          }`}
          title={
            lastUsedTitle
              ? `Browse opens: ${quote.browseCount}. Last used: ${lastUsedTitle}`
              : `Browse opens: ${quote.browseCount}`
          }
        >
          <span>Browses {quote.browseCount}</span>
          <span className="browse-card-stat-sep" aria-hidden>
            ·
          </span>
          <span title={lastUsedTitle}>Last {lastUsedLabel}</span>
        </p>
        <div
          className="browse-card-star-corner"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
          role="presentation"
        >
          <FavoriteStar
            active={quote.favorite}
            onToggle={() => onToggleFavorite(quote.id, !quote.favorite)}
          />
        </div>
      </div>
      <button
        type="button"
        className="browse-card-main"
        onClick={() =>
          selectMode ? onToggleSelect?.(quote.id) : onOpen(quote)
        }
      >
        <blockquote className="quote-text">{quote.text}</blockquote>
        {quote.author ? (
          <p className="quote-author">— {quote.author}</p>
        ) : null}
        {quote.category ? (
          <p className="browse-meta-line">
            <span className="meta-label">Category</span> {quote.category}
          </p>
        ) : null}
        {quote.tags.length > 0 ? (
          <ul className="tag-list tag-list-chips">
            {quote.tags.map((t) => (
              <li key={t} className="tag tag-chip">
                {t}
              </li>
            ))}
          </ul>
        ) : null}
      </button>
    </article>
  );
}
