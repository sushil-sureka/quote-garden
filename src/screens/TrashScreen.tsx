import type { Quote } from "../types";
import { daysLeftInTrash } from "../trashRetention";

interface Props {
  trashQuotes: Quote[];
  onRestore: (id: string) => void | Promise<void>;
  onPermanentDelete: (id: string) => void | Promise<void>;
}

export function TrashScreen({
  trashQuotes,
  onRestore,
  onPermanentDelete,
}: Props) {
  return (
    <div className="screen trash-screen">
      <h1 className="screen-title">Trash</h1>
      <p className="trash-screen-intro muted">
        Deleted quotes stay here for 30 days, then are removed permanently. You can
        restore or delete them sooner.
      </p>
      {trashQuotes.length === 0 ? (
        <div className="empty">Trash is empty.</div>
      ) : (
        <ul className="trash-list">
          {trashQuotes.map((q) => {
            const days = typeof q.deletedAt === "number" ? daysLeftInTrash(q.deletedAt) : 0;
            return (
              <li key={q.id} className="card trash-card">
                <div className="trash-card-body">
                  <blockquote className="quote-text trash-quote-preview">{q.text}</blockquote>
                  {q.author ? (
                    <p className="quote-author">— {q.author}</p>
                  ) : null}
                  <p className="trash-card-meta muted">
                    {typeof q.deletedAt === "number"
                      ? `Deleted ${new Date(q.deletedAt).toLocaleString()} · ${days} day${days === 1 ? "" : "s"} left`
                      : null}
                  </p>
                </div>
                <div className="trash-card-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-small"
                    onClick={() => void onRestore(q.id)}
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-small"
                    onClick={() => {
                      if (
                        !window.confirm(
                          "Permanently delete this quote? This cannot be undone.",
                        )
                      ) {
                        return;
                      }
                      void onPermanentDelete(q.id);
                    }}
                  >
                    Delete forever
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
