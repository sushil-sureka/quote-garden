import type { Quote, UsageEntry } from "../types";
import { FavoriteStar } from "./FavoriteStar";

function sortUsageNewestFirst(entries: UsageEntry[]): UsageEntry[] {
  return [...entries].sort((a, b) => b.at - a.at);
}

interface Props {
  quote: Quote;
  onEdit: () => void;
  onBack: () => void;
  onToggleFavorite: (id: string, next: boolean) => void;
  /** Move quote to Trash (confirmation shown here). */
  onDelete?: () => void;
}

export function QuoteReadOnlyView({
  quote,
  onEdit,
  onBack,
  onToggleFavorite,
  onDelete,
}: Props) {
  function handleDeleteClick() {
    if (!onDelete) return;
    if (
      !window.confirm(
        "Move this quote to Trash? You can restore it for up to 30 days from the Trash screen.",
      )
    ) {
      return;
    }
    onDelete();
  }
  const chronology = sortUsageNewestFirst(quote.usageChronology);
  const lastUsedLabel = quote.lastUsedAt
    ? new Date(quote.lastUsedAt).toLocaleString()
    : "—";

  return (
    <div className="card quote-readonly">
      <div className="quote-readonly-toolbar">
        <button type="button" className="link-btn quote-readonly-back" onClick={onBack}>
          ← Back to browse
        </button>
        <p
          className="quote-readonly-toolbar-meta"
          title={`Browse opens: ${quote.browseCount}. Last used: ${lastUsedLabel}`}
        >
          <span>Browses {quote.browseCount}</span>
          <span className="quote-readonly-meta-sep" aria-hidden>
            ·
          </span>
          <span>Last {lastUsedLabel}</span>
        </p>
        <div className="quote-readonly-toolbar-actions">
          <FavoriteStar
            active={quote.favorite}
            onToggle={() => onToggleFavorite(quote.id, !quote.favorite)}
          />
          {onDelete ? (
            <button
              type="button"
              className="btn btn-danger btn-small"
              onClick={handleDeleteClick}
            >
              Delete
            </button>
          ) : null}
          <button type="button" className="btn btn-secondary btn-small" onClick={onEdit}>
            Edit
          </button>
        </div>
      </div>

      <blockquote className="quote-readonly-text">{quote.text}</blockquote>

      {quote.personalStory.trim() ? (
        <section className="quote-readonly-block">
          <h3 className="quote-readonly-label">Personal story</h3>
          <p className="quote-readonly-body">{quote.personalStory}</p>
        </section>
      ) : null}

      {chronology.length > 0 ? (
        <section className="quote-readonly-block">
          <h3 className="quote-readonly-label">Usage chronology</h3>
          <ul className="usage-list quote-readonly-usage">
            {chronology.map((u, i) => (
              <li key={`${u.at}-${i}`} className="usage-item quote-readonly-usage-item">
                <time dateTime={new Date(u.at).toISOString()}>
                  {new Date(u.at).toLocaleString()}
                </time>
                <span>{u.text}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {quote.memoryTip.trim() ? (
        <section className="quote-readonly-block">
          <h3 className="quote-readonly-label">Memory tip</h3>
          <p className="quote-readonly-body">{quote.memoryTip}</p>
        </section>
      ) : null}

      {quote.tags.length > 0 ? (
        <section className="quote-readonly-block">
          <h3 className="quote-readonly-label">Tags</h3>
          <ul className="tag-list tag-list-chips quote-readonly-tags">
            {quote.tags.map((t) => (
              <li key={t} className="tag tag-chip">
                {t}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {quote.author.trim() ? (
        <p className="quote-readonly-author">— {quote.author}</p>
      ) : null}

      {quote.category.trim() ? (
        <p className="quote-readonly-category">
          <span className="meta-label">Category</span> {quote.category}
        </p>
      ) : null}
    </div>
  );
}
