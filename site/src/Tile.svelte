<script lang="ts">
  import { onDestroy, tick } from "svelte";
  import { settingLabel, type EntryView } from "./view.ts";
  import Star from "./Star.svelte";

  let { view, manifest, hidden, starred, onstar, enlarge }: {
    view: EntryView;
    manifest: Promise<unknown>;
    hidden: boolean;
    starred: boolean;
    onstar: () => void;
    enlarge: (trigger: HTMLButtonElement, label: string, url: string) => void;
  } = $props();

  let configured = $state(false);
  let details = $state(false);
  let line: HTMLElement;
  let feedback = $state<"idle" | "copied" | "manual">("idle");
  let latestAttempt = 0;
  let timer: number | undefined;
  onDestroy(() => clearTimeout(timer));

  async function copy() {
    const attempt = ++latestAttempt;
    clearTimeout(timer);
    feedback = "idle";
    try {
      await navigator.clipboard.writeText(view.zshrc);
      if (attempt !== latestAttempt) return;
      feedback = "copied";
      timer = window.setTimeout(() => feedback = "idle", 2000);
    } catch {
      if (attempt !== latestAttempt) return;
      feedback = "manual";
      details = true;
      await tick();
      if (attempt === latestAttempt) window.getSelection()?.selectAllChildren(line);
    }
  }
</script>

<li class="tile" {hidden}>
  <div class="tile-head">
    <h3>{view.name}</h3>
    <button class="star" aria-label={"Favorite " + view.name} aria-pressed={starred} onclick={onstar}><Star/></button>
  </div>
  {#each ["dark", "light"] as background}
    {const variant = $derived(background === "light" && configured)}
    {const src = $derived(view.preview + (variant ? "light-variant" : background) + ".png")}
    {const label = $derived(view.name + " · " + (variant ? "configured light" : background) + " terminal preview")}
    <div class={background + "-slot"}>
      {#key src}
        {let failed = $state(false)}
        <button class="preview" hidden={failed} aria-label={"Enlarge " + label}
          onclick={event => enlarge(event.currentTarget, label, src)}>
          <img loading="lazy" decoding="async" {src} alt={label} onerror={() => failed = true}>
        </button>
        <p class="image-error" role="alert">{failed ? label + " unavailable" : ""}</p>
      {/key}
      {#if background === "light" && view.variant}
        <div class="variant">
          <button aria-pressed={configured} onclick={() => configured = !configured}>Configured light</button>
          <code hidden={!configured}>{#await manifest}Setting unavailable{:then data}{settingLabel(data, view.name)}{/await}</code>
        </div>
      {/if}
    </div>
  {/each}
  <div class="actions">
    {#each [["Source", view.source], ["Wiki", view.wiki]] as [text, href]}
      <a {href}>{text}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg></a>
    {/each}
    <button class="copy" title={"Copy " + view.zshrc} onclick={copy}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h11v12H9zM5 15H3V3h11v2"/></svg>{feedback === "copied" ? "Copied" : "Copy"}
    </button>
  </div>
  <details bind:open={details}>
    <summary>Details</summary>
    <code class="zshrc" bind:this={line}>{view.zshrc}</code>
    <ul class="badges" aria-label="Shows">{#each view.facts as fact}<li>{fact}</li>{/each}</ul>
  </details>
  <span class={["feedback", { sr: feedback === "copied" }]} role="status">{feedback === "manual" ? "Clipboard unavailable. Copy the line manually." : feedback === "copied" ? "Copied" : ""}</span>
</li>
