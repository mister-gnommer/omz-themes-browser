import { button, byId, icon, link, make, starPath } from "./dom.ts";
import { settingLabel, type EntryView } from "./view.ts";

const dialog = document.querySelector("dialog")!;
const enlarged = dialog.querySelector("img")!;

export function focusRemainingTheme(): void {
  const firstStar = byId("themes").querySelector<HTMLElement>(".tile:not([hidden]) .star");
  (firstStar ?? byId("results-heading")).focus();
}

export function setupPreviews(): void {
  const modes = byId("modes").querySelectorAll("button");
  for (const mode of modes) {
    mode.onclick = () => {
      byId("themes").dataset.mode = mode.textContent;
      for (const other of modes) other.setAttribute("aria-pressed", String(mode === other));
    };
  }
  byId("close").onclick = () => dialog.close();
  byId("zoom").onclick = () => {
    const full = enlarged.classList.toggle("full");
    byId("zoom").textContent = full ? "Fit" : "Full size";
  };
  dialog.onclose = () => {
    enlarged.classList.remove("full");
    byId("zoom").textContent = "Full size";
    enlarged.removeAttribute("src");
  };
}

function preview(view: EntryView, background: "dark" | "light", manifest: Promise<unknown>): HTMLElement {
  const slot = make("div", background + "-slot");
  const trigger = button("", "preview");
  const image = make("img");
  image.loading = "lazy";
  image.decoding = "async";
  const error = make("p", "image-error");
  error.setAttribute("role", "alert");
  const setting = make("code");
  trigger.append(image);
  slot.append(trigger, error);

  function show(configured: boolean): void {
    const mode = configured ? "configured light" : background;
    image.alt = `${view.name} · ${mode} terminal preview`;
    trigger.setAttribute("aria-label", "Enlarge " + image.alt);
    setting.hidden = !configured;
    error.textContent = "";
    trigger.hidden = false;
    image.onerror = () => {
      trigger.hidden = true;
      error.textContent = `${image.alt} unavailable`;
    };
    image.src = new URL(view.preview + (configured ? "light-variant" : background) + ".png", import.meta.url).href;
  }

  trigger.onclick = () => {
    byId("preview-title").textContent = enlarged.alt = image.alt;
    enlarged.src = image.src;
    // Pointer activation doesn't focus buttons in every browser. Give the dialog a return target.
    trigger.focus({ preventScroll: true });
    dialog.showModal();
    dialog.addEventListener("close", () => {
      if (trigger.closest(".tile[hidden]")) focusRemainingTheme();
    }, { once: true });
  };
  if (background === "light" && view.variant) {
    setting.textContent = settingLabel(null, view.name);
    manifest.then(data => {
      setting.textContent = settingLabel(data, view.name);
    });
    const toggle = button("Configured light");
    toggle.setAttribute("aria-pressed", "false");
    toggle.onclick = () => {
      const configured = toggle.getAttribute("aria-pressed") !== "true";
      toggle.setAttribute("aria-pressed", String(configured));
      show(configured);
    };
    const options = make("div", "variant");
    options.append(toggle, setting);
    slot.append(options);
  }
  show(false);
  return slot;
}

/** Renders one theme entry with previews, links, facts and setup. */
export function renderTile(view: EntryView, manifest: Promise<unknown>) {
  const item = make("li", "tile");
  const head = make("div", "tile-head");
  const star = button("", "star");
  star.setAttribute("aria-label", "Favorite " + view.name);
  star.append(icon(starPath));
  head.append(make("h3", "", view.name), star);

  const details = make("details");
  const badges = make("ul", "badges");
  badges.setAttribute("aria-label", "Shows");
  for (const fact of view.facts) badges.append(make("li", "", fact));
  const line = make("code", "zshrc", view.zshrc);
  details.append(make("summary", "", "Details"), line, badges);

  const actions = make("div", "actions");
  const source = link(view.source, "Source");
  const wiki = link(view.wiki, "Wiki");
  for (const anchor of [source, wiki]) anchor.append(icon("M6 18 18 6M6 6h12v12"));
  const copy = button("Copy", "copy");
  copy.title = "Copy " + view.zshrc;
  copy.prepend(icon("M9 9h11v12H9zM5 15H3V3h11v2"));
  const feedback = make("span", "feedback");
  feedback.setAttribute("role", "status");
  let latestAttempt = 0;
  let feedbackTimer: number | undefined;
  copy.onclick = async () => {
    const attempt = ++latestAttempt;
    clearTimeout(feedbackTimer);
    copy.lastChild!.textContent = "Copy";
    feedback.textContent = "";
    try {
      await navigator.clipboard.writeText(view.zshrc);
      if (attempt !== latestAttempt) return;
      feedback.textContent = "Copied";
      feedback.className = "feedback sr";
      copy.lastChild!.textContent = "Copied";
      feedbackTimer = window.setTimeout(() => {
        copy.lastChild!.textContent = "Copy";
        feedback.textContent = "";
      }, 2000);
    } catch {
      if (attempt !== latestAttempt) return;
      feedback.className = "feedback";
      feedback.textContent = "Clipboard unavailable. Copy the line manually.";
      details.open = true;
      window.getSelection()?.selectAllChildren(line);
    }
  };
  actions.append(source, wiki, copy);
  item.append(head, preview(view, "dark", manifest), preview(view, "light", manifest), actions, details, feedback);
  return { item, star };
}
