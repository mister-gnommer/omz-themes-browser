<script lang="ts">
  import { readCatalog } from "./catalog.ts";
  import { footerParagraphs } from "./view.ts";
  import Gallery from "./Gallery.svelte";

  let dark = $state(matchMedia("(prefers-color-scheme: dark)").matches);
  $effect(() => {
    document.documentElement.classList.toggle("dark", dark);
  });

  async function load(path: string): Promise<unknown> {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }

  const manifest = load("previews/manifest.json").catch(() => null);
  const catalog = load("themes.json").then(data => {
    const result = readCatalog(data);
    if (typeof result === "string") throw new Error(result);
    return result;
  });
</script>

<header>
  <h1><span aria-hidden="true">❯_</span> OMZ themes gallery</h1>
  <button id="appearance" aria-label="Dark site appearance" title="Dark site appearance"
    aria-pressed={dark} onclick={() => dark = !dark}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={dark
        ? "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"
        : "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"}/>
    </svg>
  </button>
</header>

{#await catalog then data}
  <Gallery catalog={data} {manifest}/>
  <footer id="footer">
    {#each footerParagraphs(data) as paragraph}
      <p>{#each paragraph as part}{#if typeof part === "string"}{part}{:else}<a href={part.href}>{part.text}</a>{/if}{/each}</p>
    {/each}
  </footer>
{:catch error}
  <div id="error" role="alert">Couldn't load the theme catalog ({error instanceof Error ? error.message : String(error)}).</div>
{/await}
