import { FACTS, type FactInfo } from "./facts.ts";
import { filterPanel } from "./filters.ts";
import { button, byId, make } from "./dom.ts";

function transferFrames(chip: HTMLElement, row: HTMLElement): Keyframe[] | undefined {
  const source = chip.getBoundingClientRect();
  const target = row.getBoundingClientRect();
  const clip = byId("rows").getBoundingClientRect();
  if (!source.width || source.bottom <= 0 || source.top >= innerHeight || !target.width ||
      target.bottom <= Math.max(0, clip.top) || target.top >= Math.min(innerHeight, clip.bottom)) return;
  return [source, target].map(rect => ({
    transform: `translate(${rect.left}px, ${rect.top}px)`,
  }));
}

function travel(chip: HTMLElement, row: HTMLElement, text: string, adding: boolean): Animation | undefined {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frames = transferFrames(chip, row);
  if (!frames) return;
  const ghost = make("span", "chip ghost", text);
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  document.body.append(ghost);
  const animation = ghost.animate(adding ? frames : frames.reverse(),
    { duration: 330, easing: "ease-in-out", fill: "forwards" });
  animation.onfinish = animation.oncancel = () => ghost.remove();
  return animation;
}

export function setupPicker(panel: ReturnType<typeof filterPanel>, update: () => void, clearSearch: () => void): void {
  const rows = byId("rows");
  const groups = byId("groups");
  const jump = byId("jump");
  const chips = new Map<string, HTMLButtonElement>();
  const arrivals = new Map<HTMLElement, { flight: Animation; chip: HTMLElement; focusOnArrival: boolean }>();
  const mobile = matchMedia("(max-width: 760px)");

  function retarget(): void {
    for (const [row, { flight, chip }] of arrivals) {
      const frames = transferFrames(chip, row);
      if (!frames) flight.cancel();
      else if (flight.effect instanceof KeyframeEffect) flight.effect.setKeyframes(frames);
    }
  }
  rows.addEventListener("scroll", retarget);
  window.addEventListener("scroll", retarget);
  window.addEventListener("resize", () => {
    rows.style.maxHeight = "";
    retarget();
  });

  function cancelTransfers(): void {
    for (const ghost of document.querySelectorAll(".ghost")) {
      for (const flight of ghost.getAnimations()) flight.cancel();
    }
  }

  function expand(open: boolean): void {
    byId("panel-toggle").setAttribute("aria-expanded", String(open));
    byId("panel-body").hidden = !open;
    if (!open) cancelTransfers();
  }
  byId("panel-toggle").onclick = () => expand(!!byId("panel-body").hidden);
  mobile.onchange = () => {
    rows.style.maxHeight = "";
    expand(true);
  };
  const picker = byId("picker");
  picker.addEventListener("toggle", () => {
    rows.style.maxHeight = "";
    if (!picker.hasAttribute("open")) cancelTransfers();
  });

  function sync(): void {
    byId("instructions").hidden = panel.selected.size > 0;
    jump.hidden = !panel.selected.size;
    byId("total").textContent = String(panel.selected.size);
    for (const [key, chip] of chips) chip.setAttribute("aria-pressed", String(panel.selected.has(key)));
  }

  jump.onclick = event => {
    event.preventDefault();
    expand(true);
    const row = rows.querySelector<HTMLElement>("fieldset:last-child");
    if (!row) return;
    const pending = arrivals.get(row);
    if (pending) pending.focusOnArrival = true;
    else row.focus();
  };

  function toggle(fact: FactInfo, chip: HTMLButtonElement, initial = false): void {
    const { key, label } = fact;
    const existing = document.getElementById("row-" + key);
    if (existing) {
      const pending = arrivals.get(existing);
      if (pending) pending.flight.cancel();
      else travel(chip, existing, label, false);
      const neighbor = [existing.nextElementSibling, existing.previousElementSibling]
        .find((el): el is HTMLElement => el instanceof HTMLElement && !arrivals.has(el));
      const moveFocus = existing.contains(document.activeElement);
      panel.remove(key);
      existing.remove();
      if (moveFocus) (neighbor ?? byId("choose")).focus();
    } else {
      panel.selected.add(key);
      const row = make("fieldset");
      row.id = "row-" + key;
      row.tabIndex = -1;
      const remove = button("×", "remove");
      remove.setAttribute("aria-label", "Remove " + label);
      remove.onclick = () => toggle(fact, chip);
      const hint = make("span", "hint", "Choose Yes or No");
      hint.id = "hint-" + key;
      hint.hidden = panel.modes[key] !== "any";
      if (!hint.hidden) row.setAttribute("aria-describedby", hint.id);
      row.append(make("legend", "", label), remove);
      for (const [mode, title] of [["show", "Yes"], ["hide", "No"]] as const) {
        const input = make("input");
        input.type = "radio";
        input.name = key;
        input.value = mode;
        input.checked = panel.modes[key] === mode;
        input.onchange = () => {
          hint.hidden = true;
          row.removeAttribute("aria-describedby");
          panel.modes[key] = mode;
          retarget();
          update();
        };
        const choice = make("label");
        choice.append(input, make("span", "", title));
        row.append(choice);
      }
      row.append(hint);
      rows.append(row);
      if (!initial) {
        expand(true);
        byId("instructions").hidden = true;
        if (!mobile.matches) {
          const available = innerHeight - rows.getBoundingClientRect().top - 88;
          rows.style.maxHeight = Math.max(130, available) + "px";
          rows.scrollTop = rows.scrollHeight;
        }
        const flight = travel(chip, row, label, true);
        if (flight) {
          // Reserve the measured destination without showing a second copy in flight.
          row.style.visibility = "hidden";
          const arrival = { flight, chip, focusOnArrival: false };
          arrivals.set(row, arrival);
          const reveal = () => {
            arrivals.delete(row);
            row.style.visibility = "";
            if (arrival.focusOnArrival && row.isConnected) row.focus();
          };
          flight.addEventListener("finish", reveal);
          flight.addEventListener("cancel", reveal);
        }
      }
    }
    if (!initial) {
      sync();
      retarget();
      byId("announcement").textContent = label + (existing ? " removed" : " added. Choose Yes or No.");
      if (existing) update();
    }
  }

  for (const group of new Set(FACTS.map(f => f.group))) {
    const section = make("section");
    section.append(make("h3", "", group));
    for (const fact of FACTS.filter(f => f.group === group)) {
      const chip = button(fact.label, "chip");
      chip.title = fact.description;
      chip.setAttribute("aria-description", fact.description);
      chip.onclick = () => toggle(fact, chip);
      chips.set(fact.key, chip);
      section.append(chip);
      byId("definitions").append(make("dt", "", fact.label), make("dd", "", fact.description));
      if (panel.selected.has(fact.key)) toggle(fact, chip, true);
    }
    groups.append(section);
  }
  sync();
  for (const id of ["reset", "empty-reset"]) {
    byId(id).onclick = () => {
      panel.reset();
      for (const { flight } of arrivals.values()) flight.cancel();
      clearSearch();
      rows.replaceChildren();
      sync();
      update();
      byId("results-heading").focus();
    };
  }
}
