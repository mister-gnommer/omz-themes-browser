<script lang="ts">
  import { tick } from "svelte";
  import type { Catalog } from "./catalog.ts";
  import { filterPanel, matches, serializeFilters } from "./filters.ts";
  import { countText, entryViews, paletteNote } from "./view.ts";
  import Filters from "./Filters.svelte";
  import Star from "./Star.svelte";
  import Tile from "./Tile.svelte";
  import { affectsFavorites, readFavorites, saveFavorite } from "./favorites.ts";
  import PreviewDialog from "./PreviewDialog.svelte";

  let { catalog, manifest }: { catalog: Catalog; manifest: Promise<unknown> } = $props();
  const views = $derived(entryViews(catalog));
  const panel = $state(filterPanel(location.search));
  let search = $state("");
  let only = $state(false);
  let mode = $state("Both");
  let heading: HTMLHeadingElement;
  const names = $derived(views.map(view => view.name));
  let storage: Storage | undefined;
  let unavailable = $state(false);
  let favorites = $state.raw(new Set<string>());
  let dialog: ReturnType<typeof PreviewDialog>;
  let list: HTMLUListElement;

  function enlarge(trigger: HTMLButtonElement, label: string, url: string) {
    dialog.open(trigger, label, url);
  }

  function focusRemainingTheme() {
    (list.querySelector<HTMLElement>("li:not([hidden]) .star") ?? heading).focus();
  }

  async function updateStars(next: Set<string>) {
    const focused = document.activeElement?.closest("li.tile");
    favorites = next;
    await tick();
    if (focused instanceof HTMLElement && focused.hidden) focusRemainingTheme();
  }

  function refresh() {
    try {
      storage = localStorage;
      updateStars(readFavorites(storage, names));
    } catch {
      storage = undefined;
      unavailable = true;
    }
  }

  function sync(event: StorageEvent) {
    if (storage && event.storageArea === storage && affectsFavorites(event.key)) refresh();
  }

  function toggleStar(name: string) {
    const next = new Set(favorites);
    if (!next.delete(name)) next.add(name);
    updateStars(next);
    try {
      if (storage) saveFavorite(storage, name, next.has(name));
    } catch {
      storage = undefined;
      unavailable = true;
    }
  }

  const query = $derived(search.trim().toLowerCase());
  const visible = $derived(new Set(catalog.themes
    .filter(t => t.name.toLowerCase().includes(query) && (!only || favorites.has(t.name)) && matches(t.tags, panel.modes))
    .map(t => t.name)));

  refresh();

  $effect(() => {
    const next = serializeFilters(panel.modes, location.search);
    if (next !== location.search) history.replaceState(null, "", location.pathname + next + location.hash);
  });

  async function reset() {
    panel.reset();
    search = "";
    only = false;
    await tick();
    heading.focus();
  }
</script>

<svelte:window onstorage={sync}/>
<main>
  <Filters {panel} palette={paletteNote(catalog)}>
    {#snippet toolbar()}
      <div class="toolbar">
        <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input id="search" type="search" placeholder="Search themes…" aria-label="Search themes" autocomplete="off" bind:value={search}>
        </label>
        <button id="favorites" aria-pressed={only} onclick={() => only = !only}><Star/>Favorites only</button>
        <div id="modes" role="group" aria-label="Preview background">
          <span>Preview background</span>
          {#each ["Dark", "Both", "Light"] as option}
            <button aria-pressed={option === mode} onclick={() => mode = option}>{option}</button>
          {/each}
        </div>
      </div>
      <div id="warning" role="alert">{unavailable ? "Favorites are available on this page but can’t be saved in this browser." : ""}</div>
    {/snippet}

    <section aria-labelledby="results-heading">
      <div class="results-bar">
        <h2 id="results-heading" tabindex="-1" bind:this={heading}><span id="count" aria-live="polite">{countText(visible.size, views.length)}</span></h2>
        <button id="reset" onclick={reset}>↺ Reset filters</button>
      </div>
      <div id="empty" hidden={visible.size > 0}>No theme matches these filters. <button id="empty-reset" onclick={reset}>Reset filters</button></div>
      <ul bind:this={list} id="themes" data-mode={mode}>
        {#each views as view (view.name)}
          <Tile {view} {manifest} hidden={!visible.has(view.name)} starred={favorites.has(view.name)}
            onstar={() => toggleStar(view.name)} {enlarge}/>
        {/each}
      </ul>
    </section>
  </Filters>
</main>
<PreviewDialog bind:this={dialog} fallback={focusRemainingTheme}/>
