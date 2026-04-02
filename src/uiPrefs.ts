const K = {
  filtersExpanded: "quote-garden.browse.filtersExpanded",
  compact: "quote-garden.browse.compact",
  importBannerDismissed: "quote-garden.importBannerDismissed",
} as const;

const LEGACY = {
  filtersExpanded: "openclaw.browse.filtersExpanded",
  compact: "openclaw.browse.compact",
  importBannerDismissed: "openclaw.importBannerDismissed",
} as const;

function getBool(
  key: keyof typeof K,
  defaultValue: boolean,
): boolean {
  try {
    const v =
      localStorage.getItem(K[key]) ?? localStorage.getItem(LEGACY[key]);
    if (v === null) return defaultValue;
    return v === "true";
  } catch {
    return defaultValue;
  }
}

function setBool(key: keyof typeof K, value: boolean): void {
  try {
    localStorage.setItem(K[key], value ? "true" : "false");
    localStorage.removeItem(LEGACY[key]);
  } catch {
    /* ignore */
  }
}

export function getBrowseFiltersExpanded(): boolean {
  return getBool("filtersExpanded", false);
}

export function setBrowseFiltersExpanded(value: boolean): void {
  setBool("filtersExpanded", value);
}

export function getBrowseCompact(): boolean {
  return getBool("compact", false);
}

export function setBrowseCompact(value: boolean): void {
  setBool("compact", value);
}

export function getImportBannerDismissed(): boolean {
  return getBool("importBannerDismissed", false);
}

export function setImportBannerDismissed(value: boolean): void {
  setBool("importBannerDismissed", value);
}
