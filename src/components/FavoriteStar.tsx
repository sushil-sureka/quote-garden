interface Props {
  active: boolean;
  onToggle: () => void;
  label?: string;
}

export function FavoriteStar({ active, onToggle, label = "Favorite" }: Props) {
  return (
    <button
      type="button"
      className={`star-btn ${active ? "star-on" : ""}`}
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
    >
      {active ? "★" : "☆"}
    </button>
  );
}
