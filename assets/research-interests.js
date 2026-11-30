const carousel = document.querySelector(".research-interests");
const viewport = carousel.querySelector(".research-interest-viewport");
const list = carousel.querySelector(".research-interest-list");
const previous = carousel.querySelector(".interest-arrow-prev");
const next = carousel.querySelector(".interest-arrow-next");
const status = carousel.querySelector(".research-interest-status");
const chips = [...list.children];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const slide = { duration: 500, easing: "cubic-bezier(.22, .68, .28, 1)" };

let first = 0;
let count = 1;
let availableWidth = 0;
let gap = 0;
let widths = [];
let animations = [];
let gesture;
let preview;

function wrap(index) {
  return (index + chips.length) % chips.length;
}

function visibleCount() {
  // Keep the same count throughout a full rotation at this width.
  for (let size = Math.min(3, chips.length); size > 1; size -= 1) {
    const fits = widths.every((width, start) => {
      let total = width + gap * (size - 1);
      for (let i = 1; i < size; i += 1) total += widths[wrap(start + i)];
      return total <= availableWidth;
    });
    if (fits) return size;
  }
  return 1;
}

function render() {
  const ordered = [...chips.slice(first), ...chips.slice(0, first)];
  ordered.forEach((chip, index) => { chip.hidden = index >= count; });
  list.append(...ordered);
  return ordered.slice(0, count);
}

function stopAnimation() {
  animations.forEach(animation => animation.cancel());
  animations = [];
  list.querySelectorAll(".research-interest-ghost").forEach(ghost => ghost.remove());
}

function clearDrag() {
  list.style.transform = "";
  delete viewport.dataset.dragging;
  gesture = undefined;
  preview = undefined;
}

function measure() {
  stopAnimation();
  clearDrag();
  chips.forEach(chip => { chip.hidden = false; });
  list.style.minHeight = "";
  availableWidth = viewport.getBoundingClientRect().width;
  gap = Number.parseFloat(getComputedStyle(list).columnGap);
  widths = chips.map(chip => chip.getBoundingClientRect().width);
  list.style.minHeight = `${list.getBoundingClientRect().height}px`;
  count = visibleCount();
  render();
}

function positions() {
  const left = viewport.getBoundingClientRect().left;
  const visible = [...list.querySelectorAll("li:not([hidden]):not([aria-hidden])")];
  return new Map(visible.map(chip => {
    const rect = chip.getBoundingClientRect();
    return [chip, { x: rect.left - left, width: rect.width, height: rect.height }];
  }));
}

function makeGhost(chip, { x, width, height }) {
  const ghost = chip.cloneNode(true);
  ghost.classList.add("research-interest-ghost");
  ghost.setAttribute("aria-hidden", "true");
  ghost.hidden = false;
  ghost.style.top = getComputedStyle(list).paddingTop;
  ghost.style.left = `${x}px`;
  ghost.style.width = `${width}px`;
  ghost.style.height = `${height}px`;
  list.append(ghost);
  return ghost;
}

function animateOut(ghost, keyframes) {
  const animation = ghost.animate(keyframes, slide);
  animation.onfinish = () => ghost.remove();
  animations.push(animation);
}

function move(step) {
  const from = positions();
  const draggedPreview = preview?.step === step ? {
    chip: preview.chip,
    x: preview.x + gesture.offset,
    opacity: Number(preview.element.style.opacity),
  } : null;
  stopAnimation();
  clearDrag();

  first = wrap(first + step);
  const visible = render();
  status.textContent = visible.map(chip => chip.textContent).join(", ");
  if (reducedMotion.matches) return;

  const to = positions();
  const oldEdge = [...from.values()].at(step === 1 ? -1 : 0);
  const newEdge = [...to.values()].at(step === 1 ? 0 : -1);

  for (const [chip, start] of from) {
    if (to.has(chip)) continue;
    const end = step === 1 ? newEdge.x - gap - start.width : newEdge.x + newEdge.width + gap;
    animateOut(makeGhost(chip, start), [
      { transform: "translateX(0)", opacity: 1 },
      { transform: `translateX(${end - start.x}px)`, opacity: 0 },
    ]);
  }

  for (const [chip, end] of to) {
    const incoming = draggedPreview?.chip === chip ? draggedPreview : null;
    const start = from.get(chip) ?? incoming ?? {
      x: step === 1 ? oldEdge.x + oldEdge.width + gap : oldEdge.x - gap - end.width,
      opacity: 0,
    };
    animations.push(chip.animate([
      { transform: `translateX(${start.x - end.x}px)`, opacity: start.opacity ?? 1 },
      { transform: "translateX(0)", opacity: 1 },
    ], slide));
  }
}

function showNeighbor(step) {
  if (preview?.step === step) return;
  preview?.element.remove();
  list.style.transform = "";
  const index = wrap(first + (step === 1 ? count : -1));
  const chip = chips[index];
  const edge = [...positions().values()].at(step === 1 ? -1 : 0);
  const width = widths[index];
  const x = step === 1 ? edge.x + edge.width + gap : edge.x - gap - width;
  const element = makeGhost(chip, { x, width, height: edge.height });
  preview = { chip, element, step, x };
}

function endDrag(event, commit = false) {
  if (gesture?.id !== event.pointerId) return;
  const { offset } = gesture;
  if (commit && Math.abs(offset) >= 40) {
    move(offset < 0 ? 1 : -1);
    return;
  }

  const neighbor = preview?.element;
  clearDrag();
  if (offset === 0 || reducedMotion.matches) {
    neighbor?.remove();
    return;
  }
  if (neighbor) {
    animateOut(neighbor, [
      { transform: `translateX(${offset}px)`, opacity: Number(neighbor.style.opacity) },
      { transform: "translateX(0)", opacity: 0 },
    ]);
  }
  animations.push(list.animate([
    { transform: `translateX(${offset}px)` },
    { transform: "translateX(0)" },
  ], slide));
}

previous.addEventListener("click", () => move(-1));
next.addEventListener("click", () => move(1));
carousel.addEventListener("keydown", event => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  move(event.key === "ArrowLeft" ? -1 : 1);
});

viewport.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, offset: 0 };
  viewport.setPointerCapture(event.pointerId);
});
viewport.addEventListener("pointermove", event => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!viewport.hasAttribute("data-dragging")) {
    if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return;
    stopAnimation();
    viewport.dataset.dragging = "";
  }

  const limit = Math.min(widths[first] + gap, availableWidth * .7);
  const offset = Math.max(-limit, Math.min(dx, limit));
  if (!reducedMotion.matches) {
    showNeighbor(offset < 0 ? 1 : -1);
    preview.element.style.opacity = Math.min(Math.abs(offset) / 64, 1);
    list.style.transform = `translateX(${offset}px)`;
  }
  gesture.offset = offset;
});
viewport.addEventListener("pointerup", event => endDrag(event, true));
viewport.addEventListener("lostpointercapture", event => endDrag(event));

carousel.dataset.ready = "";
previous.hidden = false;
next.hidden = false;
measure();
new ResizeObserver(() => {
  if (viewport.getBoundingClientRect().width !== availableWidth) measure();
}).observe(viewport);
document.fonts.ready.then(measure);
