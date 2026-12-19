<script lang="ts">
  import { flushSync, onMount, tick, type Snippet } from "svelte";
  import { FACTS, type FactInfo } from "./facts.ts";
  import type { filterPanel } from "./filters.ts";
  import { travel } from "./transfer.ts";

  let { panel, palette, toolbar, children }: {
    panel: ReturnType<typeof filterPanel>;
    palette: string;
    toolbar: Snippet;
    children: Snippet;
  } = $props();

  const groups = new Set(FACTS.map(fact => fact.group));
  const facts = new Map(FACTS.map(fact => [fact.key, fact]));
  const mobile = matchMedia("(max-width: 760px)");
  const chips: Record<string, HTMLButtonElement> = {};
  const fields: Record<string, HTMLFieldSetElement> = {};
  let rows: HTMLDivElement;
  let choose: HTMLElement;
  let expanded = $state(true);
  let announcement = $state("");
  const transfers = new Map<string, NonNullable<ReturnType<typeof travel>>>();

  function retarget() {
    for (const transfer of transfers.values()) transfer.retarget();
  }

  function cancelTransfers() {
    for (const { flight } of transfers.values()) flight.cancel();
  }

  onMount(() => {
    function resize() {
      rows.style.maxHeight = "";
      retarget();
    }
    function expand() {
      expanded = true;
    }
    mobile.addEventListener("change", expand);
    window.addEventListener("resize", resize);
    return () => {
      mobile.removeEventListener("change", expand);
      window.removeEventListener("resize", resize);
      cancelTransfers();
    };
  });

  async function jump(event: MouseEvent) {
    event.preventDefault();
    expanded = true;
    await tick();
    const last = [...panel.selected].at(-1);
    if (!last) return;
    const pending = transfers.get(last);
    if (pending) pending.focusOnArrival = true;
    else fields[last]?.focus();
  }

  function transfer({ key, label }: FactInfo, adding: boolean) {
    const row = fields[key]!;
    if (adding && !mobile.matches) {
      const available = innerHeight - rows.getBoundingClientRect().top - 88;
      rows.style.maxHeight = Math.max(130, available) + "px";
      rows.scrollTop = rows.scrollHeight;
    }
    const trip = travel(chips[key]!, row, label, adding);
    if (!trip) return;
    transfers.set(key, trip);
    if (adding) {
      // Reserve the measured destination without showing a second copy in flight.
      row.style.visibility = "hidden";
      row.inert = true;
    }
    const settle = () => {
      // Cancellation can arrive after a new row has started its own transfer.
      if (transfers.get(key) !== trip) return;
      transfers.delete(key);
      if (!adding || !row.isConnected) return;
      row.style.visibility = "";
      row.inert = false;
      if (trip.focusOnArrival) row.focus();
    };
    trip.flight.addEventListener("finish", settle);
    trip.flight.addEventListener("cancel", settle);
  }

  function toggle(fact: FactInfo) {
    const { key, label } = fact;
    const pending = transfers.get(key);
    if (pending) {
      transfers.delete(key);
      pending.flight.cancel();
    }
    if (panel.selected.has(key)) {
      const row = fields[key]!;
      if (!pending) transfer(fact, false);
      const neighbor = [row.nextElementSibling, row.previousElementSibling]
        .find((el): el is HTMLElement => el instanceof HTMLElement && !el.inert);
      if (row.contains(document.activeElement)) (neighbor ?? choose).focus();
      flushSync(() => panel.remove(key));
      announcement = label + " removed";
    } else {
      flushSync(() => {
        panel.add(key);
        expanded = true;
      });
      announcement = label + " added. Choose Yes or No.";
      transfer(fact, true);
    }
    retarget();
  }

  $effect(() => {
    if (!expanded) cancelTransfers();
    // Reset removes all rows at once, but removing the last row still animates back.
    if (!panel.selected.size) {
      for (const trip of transfers.values()) if (trip.adding) trip.flight.cancel();
    }
  });
</script>

<svelte:window onscroll={retarget}/>

<details id="picker" ontoggle={event => {
  rows.style.maxHeight = "";
  if (!event.currentTarget.open) cancelTransfers();
}}>
  <summary id="choose" bind:this={choose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z"/></svg>Choose your filters</summary>
  <div id="groups">
    {#each groups as group}
      <section>
        <h3>{group}</h3>
        {#each FACTS.filter(item => item.group === group) as fact}
          <button class="chip" bind:this={chips[fact.key]} title={fact.description} aria-describedby={"description-" + fact.key}
            aria-pressed={panel.selected.has(fact.key)} onclick={() => toggle(fact)}>{fact.label}</button>
        {/each}
      </section>
    {/each}
  </div>
  <p>Features count even if they appear only in some situations or with optional settings.</p>
  <p id="palette">{palette}</p>
  <details><summary>Filter descriptions</summary><dl id="definitions">
    {#each FACTS as fact}<dt>{fact.label}</dt><dd id={"description-" + fact.key}>{fact.description}</dd>{/each}
  </dl></details>
  <a id="jump" href="#rows" hidden={!panel.selected.size} onclick={jump}>Jump to selected filters ↓</a>
</details>

{@render toolbar()}
<div class="layout">
  <aside>
    <div class="panel-head">
      <h2>Selected filters <span id="total">{panel.selected.size}</span></h2>
      <button id="panel-toggle" aria-label="Selected filters" aria-controls="panel-body"
        aria-expanded={expanded} onclick={() => expanded = !expanded}></button>
    </div>
    <div id="panel-body" hidden={!expanded}>
      <div id="instructions" hidden={panel.selected.size > 0}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18l-7 9v6l-4 2v-8z"/></svg>
        <strong>No filters selected</strong>
        <p>Use “Choose your filters” above to add filters here.</p>
      </div>
      <div id="rows" bind:this={rows} onscroll={retarget}>
        {#each panel.selected as key (key)}
          {const fact = $derived(facts.get(key)!)}
          {const neutral = $derived(panel.modes[key] === "any")}
          <fieldset bind:this={fields[key]} id={"row-" + key} tabindex="-1" aria-describedby={neutral ? "hint-" + key : undefined}>
            <legend>{fact.label}</legend>
            <button class="remove" aria-label={"Remove " + fact.label} onclick={() => toggle(fact)}>×</button>
            {#each ["show", "hide"] as mode}
              <label><input type="radio" name={key} value={mode} bind:group={panel.modes[key]} onchange={() => tick().then(retarget)}><span>{mode === "show" ? "Yes" : "No"}</span></label>
            {/each}
            <span class="hint" id={"hint-" + key} hidden={!neutral}>Choose Yes or No</span>
          </fieldset>
        {/each}
      </div>
      <p class="note">Shared links include only Yes and No answers.</p>
    </div>
  </aside>
  {@render children()}
</div>
<div id="announcement" class="sr" role="status">{announcement}</div>
