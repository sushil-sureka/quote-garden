import { useMemo } from "react";
import type { Quote } from "../types";
import { isInReviewQueue, reviewReasons } from "../reviewQueue";

interface Props {
  quotes: Quote[];
  onOpenQuote: (id: string) => void;
}

export function ReviewQueueScreen({ quotes, onOpenQuote }: Props) {
  const queued = useMemo(() => {
    const t = Date.now();
    return quotes.filter((q) => isInReviewQueue(q, t));
  }, [quotes]);

  return (
    <div className="screen">
      <h1 className="screen-title">Review queue</h1>
      <p className="screen-lead">
        Quotes that need attention: bulk paste not finished, struggled in
        quiz, or not opened in 30+ days.
      </p>
      {queued.length === 0 ? (
        <div className="empty">Your queue is clear.</div>
      ) : (
        <ul className="review-list">
          {queued.map((q) => (
            <li key={q.id} className="card review-item">
              <button
                type="button"
                className="review-item-open"
                onClick={() => onOpenQuote(q.id)}
              >
                <blockquote className="quote-text review-preview">
                  {q.text.length > 220 ? `${q.text.slice(0, 220)}…` : q.text}
                </blockquote>
                <ul className="review-reasons">
                  {reviewReasons(q, Date.now()).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
