import type { Route } from "../routes";

interface Props {
  route: Route;
  navigate: (r: Route) => void;
  addExpanded: boolean;
  setAddExpanded: (v: boolean) => void;
  trashCount: number;
  onSignOut: () => void | Promise<void>;
}

export function Sidebar({
  route,
  navigate,
  addExpanded,
  setAddExpanded,
  trashCount,
  onSignOut,
}: Props) {
  const isAdd =
    route.name === "add-single" || route.name === "bulk-paste";

  return (
    <nav className="sidebar-nav" aria-label="Main">
      <div className="sidebar-brand">
        <span className="sidebar-brand-title">Quote Garden</span>
      </div>
      <ul className="sidebar-list">
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "home" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "home" })}
          >
            Home
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "browse" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "browse" })}
          >
            Browse
          </button>
        </li>
        <li className="sidebar-group">
          <button
            type="button"
            className={`sidebar-link sidebar-link-parent ${isAdd ? "sidebar-link-active" : ""}`}
            onClick={() => setAddExpanded(!addExpanded)}
            aria-expanded={addExpanded}
          >
            Add Quotes
            <span className="sidebar-chevron">{addExpanded ? "▾" : "▸"}</span>
          </button>
          {addExpanded ? (
            <ul className="sidebar-sub">
              <li>
                <button
                  type="button"
                  className={`sidebar-link sidebar-link-sub ${route.name === "add-single" ? "sidebar-link-active" : ""}`}
                  onClick={() => navigate({ name: "add-single" })}
                >
                  Add Single
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className={`sidebar-link sidebar-link-sub ${route.name === "bulk-paste" ? "sidebar-link-active" : ""}`}
                  onClick={() => navigate({ name: "bulk-paste" })}
                >
                  Bulk Paste
                </button>
              </li>
            </ul>
          ) : null}
        </li>
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "quiz" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "quiz" })}
          >
            Quiz Me
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "review" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "review" })}
          >
            Review Queue
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "trash" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "trash" })}
          >
            Trash
            {trashCount > 0 ? (
              <span className="sidebar-count" aria-label={`${trashCount} in trash`}>
                {" "}
                ({trashCount})
              </span>
            ) : null}
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "import-export" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "import-export" })}
          >
            Import / Export
          </button>
        </li>
        <li>
          <button
            type="button"
            className={`sidebar-link ${route.name === "manage-categories" ? "sidebar-link-active" : ""}`}
            onClick={() => navigate({ name: "manage-categories" })}
          >
            Manage Categories
          </button>
        </li>
        <li className="sidebar-footer">
          <button
            type="button"
            className="sidebar-link sidebar-link-signout"
            onClick={() => void onSignOut()}
          >
            Sign out
          </button>
        </li>
      </ul>
    </nav>
  );
}
