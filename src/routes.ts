export type Route =
  | { name: "home" }
  | { name: "browse" }
  | { name: "add-single" }
  | { name: "bulk-paste" }
  | { name: "quiz" }
  | { name: "review" }
  | { name: "trash" }
  | { name: "import-export" }
  | { name: "manage-categories" }
  | { name: "edit"; id: string };
