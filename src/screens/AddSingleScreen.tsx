import { useMemo } from "react";
import type { Quote } from "../types";
import { QuoteForm } from "../components/QuoteForm";
import { mergeWithQuoteCategories } from "../categoryRegistry";
import { uniqueCategories, uniqueTags } from "../quoteHelpers";

interface Props {
  quotes: Quote[];
  categories: string[];
  authorHints: string[];
  onAdd: (q: Omit<Quote, "id" | "createdAt">) => void;
}

export function AddSingleScreen({
  quotes,
  categories,
  authorHints,
  onAdd,
}: Props) {
  const categoryOptions = useMemo(
    () => mergeWithQuoteCategories(categories, uniqueCategories(quotes)),
    [categories, quotes],
  );
  const tagSuggestions = uniqueTags(quotes);

  return (
    <div className="screen screen-edit-full">
      <h1 className="screen-title">Add single quote</h1>
      <QuoteForm
        editingQuote={null}
        categoryOptions={categoryOptions}
        authorSuggestions={authorHints}
        tagSuggestions={tagSuggestions}
        onAdd={onAdd}
        onUpdate={() => undefined}
        onCancelEdit={() => undefined}
      />
    </div>
  );
}
