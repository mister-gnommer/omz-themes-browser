const legacyKey = "omz-gallery.favorites";
const prefix = legacyKey + ".";

export function affectsFavorites(key: string | null): boolean {
  return key === null || key === legacyKey || key.startsWith(prefix);
}

export function readFavorites(storage: Pick<Storage, "getItem">, names: readonly string[]): Set<string> {
  const raw = storage.getItem(legacyKey);
  let saved: unknown;
  try {
    saved = JSON.parse(raw ?? "[]");
  } catch {
    saved = [];
  }
  const legacy = new Set(Array.isArray(saved) ? saved : []);
  return new Set(names.filter(name => {
    const choice = storage.getItem(prefix + name);
    return choice === "1" || (choice === null && legacy.has(name));
  }));
}

export function saveFavorite(storage: Pick<Storage, "setItem">, name: string, starred: boolean): void {
  // An explicit zero prevents an unstarred theme from reappearing from the legacy list.
  storage.setItem(prefix + name, starred ? "1" : "0");
}
