import { useEffect, useState } from "react";
import type { Quote } from "../types";
import { randomQuote } from "../quoteHelpers";
import { FavoriteStar } from "../components/FavoriteStar";

interface Props {
  quotes: Quote[];
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onOpenQuote: (id: string) => void;
}

export function HomeScreen({
  quotes,
  onToggleFavorite,
  onOpenQuote,
}: Props) {
  const [current, setCurrent] = useState<Quote | null>(null);

  function refresh() {
    setCurrent(randomQuote(quotes));
  }

  useEffect(() => {
    if (quotes.length === 0) {
      setCurrent(null);
      return;
    }
    setCurrent((prev) => {
      if (prev && quotes.some((q) => q.id === prev.id)) return prev;
      return randomQuote(quotes);
    });
  }, [quotes]);

  if (quotes.length === 0) {
    return (
      <div className="screen">
        <h1 className="screen-title">Home</h1>
        <div className="empty">Add quotes to see one here.</div>
      </div>
    );
  }

  if (!current) {
    return null;
  }

  return (
    <div className="screen">
      <h1 className="screen-title">Home</h1>
      <article className="card home-spotlight">
        <div className="home-spotlight-top">
          <FavoriteStar
            active={current.favorite}
            onToggle={() => onToggleFavorite(current.id, !current.favorite)}
          />
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={refresh}
          >
            Another quote
          </button>
        </div>
        <blockquote className="quote-text home-quote">{current.text}</blockquote>
        {current.author ? (
          <p className="quote-author">— {current.author}</p>
        ) : null}
        {current.category ? (
          <p className="browse-meta-line">
            <span className="meta-label">Category</span> {current.category}
          </p>
        ) : null}
        {current.tags.length > 0 ? (
          <ul className="tag-list">
            {current.tags.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
        ) : null}
        <button
          type="button"
          className="btn btn-secondary mt-md"
          onClick={() => onOpenQuote(current.id)}
        >
          Open quote
        </button>
      </article>
    </div>
  );
}
