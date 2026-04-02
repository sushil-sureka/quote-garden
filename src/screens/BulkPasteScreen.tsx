import { useState } from "react";
import type { Quote } from "../types";
import {
  quotesFromBulkPasteBodies,
  splitBulkPasteParagraphs,
} from "../importExport";

interface Props {
  onImport: (items: Omit<Quote, "id" | "createdAt">[]) => void;
}

export function BulkPasteScreen({ onImport }: Props) {
  const [text, setText] = useState("");
  const [hint, setHint] = useState<string | null>(null);

  function handleAdd() {
    setHint(null);
    const bodies = splitBulkPasteParagraphs(text);
    if (bodies.length === 0) {
      setHint("Paste at least one paragraph.");
      return;
    }
    const items = quotesFromBulkPasteBodies(bodies);
    onImport(items);
    setHint(`Added ${items.length} quote${items.length === 1 ? "" : "s"} (marked needs review).`);
    setText("");
  }

  const preview = splitBulkPasteParagraphs(text).length;

  return (
    <div className="screen screen-edit-full">
      <h1 className="screen-title">Bulk paste</h1>
      <p className="screen-lead">
        One paragraph becomes one quote. Author, category, and tags stay empty
        until you edit them. New quotes are marked <strong>needs review</strong>.
      </p>
      <div className="card">
        <label className="field">
          <span className="field-label">Paste text</span>
          <textarea
            className="input textarea"
            rows={14}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"First quote paragraph.\n\nSecond quote…\n\nThird…"}
          />
        </label>
        <p className="muted">
          {text.trim()
            ? `${preview} quote${preview === 1 ? "" : "s"} detected`
            : "Separate quotes with a blank line."}
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleAdd}
          disabled={!text.trim()}
        >
          Add to library
        </button>
        {hint ? <p className="bulk-success mt-md">{hint}</p> : null}
      </div>
    </div>
  );
}
