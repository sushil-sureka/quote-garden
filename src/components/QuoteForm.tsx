import { FormEvent, useEffect, useMemo, useState } from "react";
import type { Quote, UsageEntry } from "../types";
import { FavoriteStar } from "./FavoriteStar";

interface Props {
  editingQuote: Quote | null;
  categoryOptions: string[];
  /** Saved & existing authors — browser autocomplete hints */
  authorSuggestions?: string[];
  tagSuggestions: string[];
  onAdd: (q: Omit<Quote, "id" | "createdAt">) => void;
  onUpdate: (id: string, q: Omit<Quote, "id" | "createdAt">) => void;
  onCancelEdit: () => void;
  /** Shown only when editing */
  editMeta?: { browseCount: number; lastUsedAt: number | null } | null;
}

function sortUsageNewestFirst(entries: UsageEntry[]): UsageEntry[] {
  return [...entries].sort((a, b) => b.at - a.at);
}

export function QuoteForm({
  editingQuote,
  categoryOptions,
  authorSuggestions = [],
  tagSuggestions,
  onAdd,
  onUpdate,
  onCancelEdit,
  editMeta,
}: Props) {
  const [text, setText] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [personalStory, setPersonalStory] = useState("");
  const [usageChronology, setUsageChronology] = useState<UsageEntry[]>([]);
  const [usageNote, setUsageNote] = useState("");
  const [memoryTip, setMemoryTip] = useState("");

  const allCategoryChoices = useMemo(() => {
    const set = new Set(categoryOptions.filter(Boolean));
    if (category.trim()) set.add(category.trim());
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [categoryOptions, category]);

  useEffect(() => {
    if (!editingQuote) {
      setText("");
      setAuthor("");
      setCategory("");
      setTags([]);
      setTagInput("");
      setFavorite(false);
      setPersonalStory("");
      setUsageChronology([]);
      setUsageNote("");
      setMemoryTip("");
      return;
    }
    setText(editingQuote.text);
    setAuthor(editingQuote.author);
    setCategory(editingQuote.category);
    setTags([...editingQuote.tags]);
    setTagInput("");
    setFavorite(editingQuote.favorite);
    setPersonalStory(editingQuote.personalStory);
    setUsageChronology(sortUsageNewestFirst(editingQuote.usageChronology));
    setUsageNote("");
    setMemoryTip(editingQuote.memoryTip);
  }, [editingQuote?.id]);

  function addTag(raw: string) {
    const t = raw.trim().toLowerCase();
    if (!t || tags.includes(t)) return;
    setTags((prev) => [...prev, t]);
    setTagInput("");
  }

  function removeTag(t: string) {
    setTags((prev) => prev.filter((x) => x !== t));
  }

  function addUsageEntry() {
    const note = usageNote.trim();
    if (!note) return;
    const entry: UsageEntry = { at: Date.now(), text: note };
    setUsageChronology((prev) => sortUsageNewestFirst([entry, ...prev]));
    setUsageNote("");
  }

  function buildPayload(): Omit<Quote, "id" | "createdAt"> {
    return {
      text: text.trim(),
      author: author.trim(),
      category: category.trim(),
      tags: [...tags],
      favorite,
      personalStory: personalStory.trim(),
      usageChronology: [...usageChronology],
      memoryTip: memoryTip.trim(),
      browseCount: editingQuote?.browseCount ?? 0,
      lastUsedAt: editingQuote?.lastUsedAt ?? null,
      needsReview: editingQuote?.needsReview ?? false,
      quizStruggled: editingQuote?.quizStruggled ?? false,
    };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    const payload = buildPayload();
    if (editingQuote) {
      onUpdate(editingQuote.id, {
        ...payload,
        needsReview: false,
        quizStruggled: false,
      });
      onCancelEdit();
    } else {
      onAdd(payload);
      setText("");
      setAuthor("");
      setCategory("");
      setTags([]);
      setFavorite(false);
      setPersonalStory("");
      setUsageChronology([]);
      setMemoryTip("");
    }
  }

  const isEdit = Boolean(editingQuote);

  return (
    <form className="card form-card" onSubmit={handleSubmit}>
      <h2 className="card-title">{isEdit ? "Edit quote" : "Add a quote"}</h2>
      {isEdit && editMeta ? (
        <div className="edit-meta-bar">
          <span>
            Browse opens: <strong>{editMeta.browseCount}</strong>
          </span>
          <span>
            Last used:{" "}
            <strong>
              {editMeta.lastUsedAt
                ? new Date(editMeta.lastUsedAt).toLocaleString()
                : "—"}
            </strong>
          </span>
        </div>
      ) : null}
      {isEdit ? (
        <p className="form-hint">
          <button type="button" className="link-btn" onClick={onCancelEdit}>
            Cancel edit
          </button>
        </p>
      ) : null}

      <div className="field-row quote-text-favorite-row">
        <label className="field flex-grow">
          <span className="field-label">Quote text *</span>
          <textarea
            className="input textarea"
            rows={4}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="The words you want to keep."
          />
        </label>
        <div className="field favorite-field">
          <span className="field-label">Favorite</span>
          <FavoriteStar
            active={favorite}
            onToggle={() => setFavorite((f) => !f)}
          />
        </div>
      </div>

      <label className="field">
        <span className="field-label">Personal story</span>
        <textarea
          className="input textarea"
          rows={3}
          value={personalStory}
          onChange={(e) => setPersonalStory(e.target.value)}
          placeholder="Your personal connection to this quote."
        />
      </label>

      <div className="field">
        <span className="field-label">Usage chronology</span>
        <p className="field-help">
          Timestamped log — newest first. Add when you used or recalled this
          quote.
        </p>
        <ul className="usage-list">
          {usageChronology.map((u, i) => (
            <li key={`${u.at}-${i}`} className="usage-item">
              <time dateTime={new Date(u.at).toISOString()}>
                {new Date(u.at).toLocaleString()}
              </time>
              <span>{u.text}</span>
            </li>
          ))}
        </ul>
        <textarea
          className="input textarea"
          rows={2}
          value={usageNote}
          onChange={(e) => setUsageNote(e.target.value)}
          placeholder="New entry…"
        />
        <button
          type="button"
          className="btn btn-secondary mt-sm"
          onClick={addUsageEntry}
        >
          Add entry with current time
        </button>
      </div>

      <label className="field">
        <span className="field-label">Memory tip</span>
        <textarea
          className="input textarea"
          rows={2}
          value={memoryTip}
          onChange={(e) => setMemoryTip(e.target.value)}
          placeholder="How you remember or anchor this quote."
        />
      </label>

      <div className="form-author-category-row">
        <label className="field">
          <span className="field-label">Author</span>
          <input
            className="input"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="Who said it — pick a hint or type"
            list="author-datalist"
            autoComplete="off"
          />
          <datalist id="author-datalist">
            {authorSuggestions.map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </label>

        <label className="field">
          <span className="field-label">Category</span>
          <input
            className="input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Choose or type a category"
            list="category-datalist"
          />
          <datalist id="category-datalist">
            {allCategoryChoices.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
      </div>

      <div className="field">
        <span className="field-label">Tags</span>
        <p className="field-help">
          Situational context (e.g. leadership, opening a talk). Press Enter to
          add.
        </p>
        <div className="chip-row">
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              className="chip chip-on"
              onClick={() => removeTag(t)}
            >
              {t} ×
            </button>
          ))}
        </div>
        <input
          className="input"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag(tagInput);
            }
          }}
          placeholder="Add a tag"
          list="tag-suggestions"
        />
        <datalist id="tag-suggestions">
          {tagSuggestions.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </div>

      <button type="submit" className="btn btn-primary">
        {isEdit ? "Save changes" : "Save quote"}
      </button>
    </form>
  );
}
