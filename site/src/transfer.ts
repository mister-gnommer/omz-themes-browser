function frame(rect: DOMRect): Keyframe {
  return { transform: `translate(${rect.left}px, ${rect.top}px)` };
}

function chipFrame(chip: HTMLElement) {
  const rect = chip.getBoundingClientRect();
  if (rect.width && rect.bottom > 0 && rect.top < innerHeight) return frame(rect);
}

function rowFrame(row: HTMLElement) {
  if (!row.isConnected) return;
  const rect = row.getBoundingClientRect();
  const clip = row.parentElement!.getBoundingClientRect();
  if (rect.width && rect.bottom > Math.max(0, clip.top) && rect.top < Math.min(innerHeight, clip.bottom)) {
    return frame(rect);
  }
}

export function travel(chip: HTMLElement, row: HTMLElement, text: string, adding: boolean) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = chipFrame(chip);
  const end = rowFrame(row);
  if (!start || !end) return;

  const ghost = document.createElement("span");
  ghost.className = "chip ghost";
  ghost.textContent = text;
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  document.body.append(ghost);
  const flight = ghost.animate(adding ? [start, end] : [end, start],
    { duration: 330, easing: "ease-in-out", fill: "forwards" });
  flight.onfinish = flight.oncancel = () => ghost.remove();

  return {
    flight,
    adding,
    focusOnArrival: false,
    retarget() {
      const currentChip = chipFrame(chip);
      // A departing row leaves the DOM immediately, so retain its launch position.
      const currentRow = adding ? rowFrame(row) : end;
      if (!currentChip || !currentRow) flight.cancel();
      else if (flight.effect instanceof KeyframeEffect) {
        flight.effect.setKeyframes(adding ? [currentChip, currentRow] : [currentRow, currentChip]);
      }
    },
  };
}
