import { readCatalog, type Catalog } from "./catalog.ts";
import { FACTS, FACT_KEYS } from "./facts.ts";
import { emptyFilters, matches, parseFilters, serializeFilters, type Filters, type Mode } from "./filters.ts";
import { countText, entryViews, footerView, paletteNote, type EntryView } from "./view.ts";

const CHOICES: readonly { mode: Mode; label: string }[] = [
  { mode: "show", label: "Show" },
  { mode: "any", label: "Any" },
  { mode: "hide", label: "Hide" },
];

// Radio groups are named <prefix><fact key>, so a radio's name tells which fact it sets.
const RADIO_PREFIX = "f-";

type Row = { item: HTMLLIElement; tags: Record<string, boolean> };

/**
 * Returns the page element with this id; the ids are fixed in index.html.
 */
function byId(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (found === null) {
    throw new Error(`index.html has no #${id}`);
  }
  return found;
}

/**
 * Creates an element with an optional class and text.
 */
function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className !== "") {
    element.className = className;
  }
  if (text !== "") {
    element.textContent = text;
  }
  return element;
}

function link(href: string, text: string): HTMLAnchorElement {
  const anchor = make("a", "", text);
  anchor.href = href;
  return anchor;
}

/**
 * Renders one fieldset per fact, grouped, with the palette note under the background group.
 */
function renderFilters(container: HTMLElement, catalog: Catalog): void {
  const groups = [...new Set(FACTS.map((f) => f.group))];
  for (const group of groups) {
    const section = make("div", "group");
    section.append(make("h3", "", group));
    if (group === "Background") {
      section.append(make("p", "note", paletteNote(catalog)));
    }
    for (const fact of FACTS.filter((f) => f.group === group)) {
      const fieldset = make("fieldset", "filter");
      const descriptionId = `d-${fact.key}`;
      fieldset.setAttribute("aria-describedby", descriptionId);
      const description = make("p", "description", fact.description);
      description.id = descriptionId;
      const choices = make("div", "choices");
      for (const choice of CHOICES) {
        const label = make("label");
        const input = make("input");
        input.type = "radio";
        input.name = `${RADIO_PREFIX}${fact.key}`;
        input.value = choice.mode;
        label.append(input, choice.label);
        choices.append(label);
      }
      fieldset.append(make("legend", "", fact.label), description, choices);
      section.append(fieldset);
    }
    container.append(section);
  }
}

/**
 * Renders one theme entry: name, .zshrc line, true facts and links.
 */
function renderEntry(view: EntryView): HTMLLIElement {
  const item = make("li", "theme");
  const badges = make("ul", "badges");
  badges.setAttribute("aria-label", "Shows");
  for (const fact of view.facts) {
    badges.append(make("li", "", fact));
  }
  const links = make("div", "links");
  links.append(link(view.source, "Source"), link(view.wiki, "Wiki"));
  item.append(make("h3", "", view.name), make("code", "zshrc", view.zshrc), badges, links);
  return item;
}

/**
 * Renders the attribution footer.
 */
function renderFooter(footer: HTMLElement, catalog: Catalog): void {
  const view = footerView(catalog);
  const source = make("p");
  source.append(
    "Theme data is derived from the themes bundled with Oh My Zsh at commit ",
    link(view.commitUrl, view.commitLabel),
    `. Oh My Zsh is ${view.copyright}, released under the ${view.license} license; see `,
    link(view.noticeHref, "NOTICE"),
    ".",
  );
  const site = make("p");
  site.append(
    "This browser is an independent project, not affiliated with Oh My Zsh. Its code is MIT-licensed; see ",
    link(view.licenseHref, "LICENSE"),
    ".",
  );
  footer.append(source, site);
}

/**
 * Reads the mode each fact's radio group is set to.
 */
function readForm(form: HTMLFormElement): Filters {
  const filters = emptyFilters();
  for (const key of FACT_KEYS) {
    const group = form.elements.namedItem(`${RADIO_PREFIX}${key}`);
    if (group instanceof RadioNodeList) {
      const value = CHOICES.find((c) => c.mode === group.value);
      filters[key] = value?.mode ?? "any";
    }
  }
  return filters;
}

/**
 * Sets every radio from the filters, overriding whatever state the browser restored.
 */
function writeForm(form: HTMLFormElement, filters: Filters): void {
  for (const input of form.querySelectorAll("input[type=radio]")) {
    if (input instanceof HTMLInputElement) {
      input.checked = filters[input.name.slice(RADIO_PREFIX.length)] === input.value;
    }
  }
}

/**
 * Loads the catalog and wires the page up, or shows why it can't.
 */
async function start(): Promise<void> {
  const form = byId("filters");
  if (!(form instanceof HTMLFormElement)) {
    throw new Error("#filters is not a form");
  }
  const count = byId("count");
  const error = byId("error");
  const empty = byId("empty");
  const list = byId("themes");
  const heading = byId("results-heading");

  let catalog: Catalog | string;
  try {
    const response = await fetch(new URL("themes.json", import.meta.url));
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    catalog = readCatalog(await response.json());
  } catch (err) {
    catalog = err instanceof Error ? err.message : String(err);
  }
  if (typeof catalog === "string") {
    error.textContent = `Couldn't load the theme catalog (${catalog}).`;
    form.hidden = true;
    return;
  }
  const loaded = catalog;

  renderFilters(byId("groups"), loaded);
  const rows: Row[] = entryViews(loaded).map((view, index) => ({
    item: renderEntry(view),
    tags: loaded.themes[index]?.tags ?? {},
  }));
  list.append(...rows.map((r) => r.item));
  renderFooter(byId("footer"), loaded);

  const update = (): void => {
    const filters = readForm(form);
    let shown = 0;
    for (const row of rows) {
      const visible = matches(row.tags, filters);
      row.item.hidden = !visible;
      if (visible) {
        shown++;
      }
    }
    count.textContent = countText(shown, rows.length);
    empty.hidden = shown > 0;
    const search = serializeFilters(filters, location.search);
    history.replaceState(null, "", `${location.pathname}${search}${location.hash}`);
  };
  const reset = (): void => {
    writeForm(form, emptyFilters());
    update();
    heading.focus();
  };

  form.addEventListener("change", update);
  form.addEventListener("submit", (event) => event.preventDefault());
  byId("reset").addEventListener("click", reset);
  byId("empty-reset").addEventListener("click", reset);

  writeForm(form, parseFilters(location.search));
  update();
}

start().catch((err: unknown) => {
  console.error(err);
});
