import { useEffect, useMemo, useState } from "react";
import type { Quote } from "../types";
import { QuoteForm } from "../components/QuoteForm";
import { QuoteReadOnlyView } from "../components/QuoteReadOnlyView";
import { mergeWithQuoteCategories } from "../categoryRegistry";
import { uniqueCategories, uniqueTags } from "../quoteHelpers";

interface Props {
  quote: Quote;
  quotes: Quote[];
  categories: string[];
  authorHints: string[];
  onUpdate: (id: string, q: Omit<Quote, "id" | "createdAt">) => void;
  onCancel: () => void;
  onToggleFavorite: (id: string, next: boolean) => void;
  onDeleteQuote?: (id: string) => void;
}

export function EditQuoteScreen({
  quote,
  quotes,
  categories,
  authorHints,
  onUpdate,
  onCancel,
  onToggleFavorite,
  onDeleteQuote,
}: Props) {
  const [mode, setMode] = useState<"read" | "edit">("read");

  useEffect(() => {
    setMode("read");
  }, [quote.id]);

  const categoryOptions = useMemo(
    () => mergeWithQuoteCategories(categories, uniqueCategories(quotes)),
    [categories, quotes],
  );
  const tagSuggestions = uniqueTags(quotes);

  if (mode === "read") {
    return (
      <div className="screen screen-edit-full">
        <h1 className="screen-title">View quote</h1>
        <QuoteReadOnlyView
          quote={quote}
          onEdit={() => setMode("edit")}
          onBack={onCancel}
          onToggleFavorite={onToggleFavorite}
          onDelete={
            onDeleteQuote ? () => onDeleteQuote(quote.id) : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="screen screen-edit-full">
      <h1 className="screen-title">Edit quote</h1>
      <QuoteForm
        editingQuote={quote}
        categoryOptions={categoryOptions}
        authorSuggestions={authorHints}
        tagSuggestions={tagSuggestions}
        onAdd={() => undefined}
        onUpdate={onUpdate}
        onCancelEdit={() => setMode("read")}
        editMeta={{
          browseCount: quote.browseCount,
          lastUsedAt: quote.lastUsedAt,
        }}
      />
    </div>
  );
}
