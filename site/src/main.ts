import { readCatalog, type Catalog } from "./catalog.ts";
import { filterPanel, matches, serializeFilters } from "./filters.ts";
import { countText, entryViews, footerParagraphs, paletteNote } from "./view.ts";
import { byId, icon, link, make, starPath } from "./dom.ts";
import { setupPicker } from "./picker.ts";
import { focusRemainingTheme, renderTile, setupPreviews } from "./gallery.ts";
import { affectsFavorites, readFavorites, saveFavorite } from "./favorites.ts";

async function load(path: string): Promise<unknown> {
  const response = await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Renders the attribution footer. */
function renderFooter(footer: HTMLElement, catalog: Catalog): void {
  for (const paragraph of footerParagraphs(catalog)) {
    const text = make("p");
    text.append(...paragraph.map((part) => (typeof part === "string" ? part : link(part.href, part.text))));
    footer.append(text);
  }
}

function storageWarning(): void {
  byId("warning").textContent = "Favorites are available on this page but can’t be saved in this browser.";
}

async function start(): Promise<void> {
  const manifest = load("previews/manifest.json").catch(() => null);
  const catalog = readCatalog(await load("themes.json"));
  if (typeof catalog === "string") throw new Error(catalog);
  const panel = filterPanel(location.search);
  const names = catalog.themes.map(theme => theme.name);
  let favorites = new Set<string>();
  let storage: Storage | undefined;
  const search = document.querySelector<HTMLInputElement>("#search")!;
  const only = byId("favorites");
  only.prepend(icon(starPath));
  search.value = "";
  let favoritesOnly = false;
  const list = byId("themes");
  const rows = entryViews(catalog).map((view, index) => {
    const { name } = view;
    const { item, star } = renderTile(view, manifest);
    star.onclick = () => {
      if (!favorites.delete(name)) favorites.add(name);
      try {
        if (storage) saveFavorite(storage, name, favorites.has(name));
      } catch {
        storage = undefined;
        storageWarning();
      }
      star.setAttribute("aria-pressed", String(favorites.has(name)));
      updateAfterStarChange(item);
    };
    list.append(item);
    return { item, star, theme: catalog.themes[index]! };
  });

  function refreshFavorites(): void {
    try {
      storage = localStorage;
      favorites = readFavorites(storage, names);
    } catch {
      storage = undefined;
      storageWarning();
    }
    for (const { star, theme } of rows) {
      star.setAttribute("aria-pressed", String(favorites.has(theme.name)));
    }
  }
  refreshFavorites();
  window.addEventListener("storage", event => {
    if (!storage || event.storageArea !== storage || !affectsFavorites(event.key)) return;
    refreshFavorites();
    updateAfterStarChange(document.activeElement?.closest(".tile"));
  });

  function updateAfterStarChange(focused: Element | null | undefined): void {
    update();
    if (focused instanceof HTMLElement && focused.hidden) {
      focusRemainingTheme();
    }
  }

  function update(): void {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    for (const { item, theme } of rows) {
      item.hidden = !theme.name.toLowerCase().includes(query) ||
        (favoritesOnly && !favorites.has(theme.name)) || !matches(theme.tags, panel.modes);
      if (!item.hidden) shown++;
    }
    const count = countText(shown, rows.length);
    if (byId("count").textContent !== count) byId("count").textContent = count;
    byId("empty").hidden = shown > 0;
    only.setAttribute("aria-pressed", String(favoritesOnly));
  }

  search.oninput = update;
  only.onclick = () => {
    favoritesOnly = !favoritesOnly;
    update();
  };
  function syncFilters(): void {
    const query = serializeFilters(panel.modes, location.search);
    if (query !== location.search) history.replaceState(null, "", location.pathname + query + location.hash);
    update();
  }

  byId("palette").textContent = paletteNote(catalog);
  setupPicker(panel, syncFilters, () => {
    search.value = "";
    favoritesOnly = false;
  });
  setupPreviews();
  renderFooter(byId("footer"), catalog);
  syncFilters();
  document.querySelector("main")!.hidden = false;
}

const appearance = byId("appearance");
function setAppearance(dark: boolean): void {
  document.documentElement.classList.toggle("dark", dark);
  appearance.setAttribute("aria-pressed", String(dark));
  appearance.replaceChildren(icon(dark
    ? "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"
    : "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"));
}
setAppearance(matchMedia("(prefers-color-scheme: dark)").matches);
appearance.onclick = () => setAppearance(!document.documentElement.classList.contains("dark"));

start().catch(error => {
  byId("error").textContent = `Couldn't load the theme catalog (${error.message}).`;
});
