import { useRef, useState, type ChangeEvent } from "react";
import type { Quote } from "../types";
import {
  buildExportPayload,
  downloadJson,
  parseJsonQuotes,
} from "../importExport";

interface Props {
  quotes: Quote[];
  onRestore: (quotes: Quote[]) => void | Promise<void>;
}

export function ImportExportScreen({ quotes, onRestore }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [paste, setPaste] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  function handleExport() {
    const payload = buildExportPayload(quotes);
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJson(`quote-garden-backup-${stamp}.json`, payload);
    setHint("Download started.");
  }

  async function applyRestore(list: Quote[]) {
    if (
      !confirm(
        "Replace your entire library with this backup? This cannot be undone.",
      )
    ) {
      return;
    }
    await Promise.resolve(onRestore(list));
    setHint(`Restored ${list.length} quote${list.length === 1 ? "" : "s"}.`);
    setPaste("");
    setError(null);
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setError(null);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseJsonQuotes(raw);
      if ("error" in parsed) {
        setError(parsed.error);
        return;
      }
      applyRestore(parsed.quotes);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handlePasteRestore() {
    setError(null);
    const parsed = parseJsonQuotes(paste);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    applyRestore(parsed.quotes);
  }

  return (
    <div className="screen screen-narrow">
      <h1 className="screen-title">Import / export</h1>

      <section className="card import-export-hero">
        <h2 className="card-title">Export backup</h2>
        <p className="bulk-desc">
          Full library to JSON — all fields including usage chronology, browse
          counts, and favorites.
        </p>
        <button
          type="button"
          className="btn btn-export-cta"
          onClick={handleExport}
          disabled={quotes.length === 0}
        >
          Download full backup (JSON)
        </button>
      </section>

      <section className="card import-restore">
        <h2 className="card-title">Restore from backup</h2>
        <p className="bulk-desc">
          Replaces your current library with a previously exported file. Use
          this to move devices or recover from a backup.
        </p>
        <div className="bulk-row">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fileRef.current?.click()}
          >
            Choose backup file
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleFile}
          />
        </div>
        <label className="field">
          <span className="field-label">Or paste JSON</span>
          <textarea
            className="input textarea bulk-textarea"
            rows={6}
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            placeholder='{ "version": 2, "quotes": [ … ] }'
          />
        </label>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handlePasteRestore}
          disabled={!paste.trim()}
        >
          Restore from pasted JSON
        </button>
        {error ? <p className="bulk-error">{error}</p> : null}
        {hint ? <p className="bulk-success">{hint}</p> : null}
      </section>
    </div>
  );
}
