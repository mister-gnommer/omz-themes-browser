<script lang="ts">
  import { tick } from "svelte";
  let { fallback }: { fallback: () => void } = $props();
  let dialog: HTMLDialogElement;
  let opener: HTMLButtonElement;
  let full = $state(false);
  let title = $state("");
  let src = $state<string>();

  export async function open(trigger: HTMLButtonElement, label: string, url: string) {
    opener = trigger;
    full = false;
    title = label;
    src = url;
    // Pointer activation doesn't focus buttons in every browser. Give the dialog a return target.
    trigger.focus({ preventScroll: true });
    await tick();
    dialog.showModal();
  }

  function close() {
    // The browser can deliver a previous close event after another preview opens.
    if (dialog.open) return;
    src = undefined;
    if (opener.closest("[hidden]")) fallback();
  }
</script>

<dialog bind:this={dialog} aria-labelledby="preview-title" onclose={close}>
  <div class="dialog-bar">
    <h2 id="preview-title">{title}</h2>
    <button id="zoom" onclick={() => full = !full}>{full ? "Fit" : "Full size"}</button>
    <!-- svelte-ignore a11y_autofocus (the native dialog starts at its close button) -->
    <button id="close" autofocus onclick={() => dialog.close()}>Close</button>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling at full size) -->
  <div class="viewport" tabindex="0"><img {src} alt={title} class={{ full }}></div>
</dialog>
