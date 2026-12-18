/**
 * Returns the page element with this id; the ids are fixed in index.html.
 */
export function byId(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (found === null) {
    throw new Error(`index.html has no #${id}`);
  }
  return found;
}

/**
 * Creates an element with an optional class and text.
 */
export function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className !== "") {
    element.className = className;
  }
  if (text !== "") {
    element.textContent = text;
  }
  return element;
}

/**
 * Creates a link with the given text.
 */
export function link(href: string, text: string): HTMLAnchorElement {
  const anchor = make("a", "", text);
  anchor.href = href;
  return anchor;
}

export function button(text: string, className = ""): HTMLButtonElement {
  const control = make("button", className, text);
  control.type = "button";
  return control;
}

export function icon(path: string): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(ns, "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}

export const starPath = "M12 2.5 15 9l7 .8-5.2 4.9 1.4 7L12 18l-6.2 3.7 1.4-7L2 9.8 9 9Z";
