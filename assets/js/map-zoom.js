// How far the map can be zoomed in (times the whole map)
const MAX_ZOOM = 15;
// A finger moving less than this (screen pixels) is still a tap
const TAP_SLOP_PX = 8;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** The map point (map units) under a screen point. */
function toMapPoint(svg, x, y) {
  const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse());
  return { x: point.x, y: point.y };
}

/**
 * Zooming the map with the fingers (touch devices), by changing the viewBox of `svg`:
 * two fingers pinch and move it, one finger moves it once it is zoomed in. A tap still clicks;
 * a click at the end of a zoom or move gesture is swallowed, so it never counts as an answer.
 * `box` is the whole map [x, y, w, h]; `onChange(zoomed)` after every change.
 * Must be set up before the map's own click listeners.
 */
export function enableMapZoom(svg, box, onChange) {
  const [boxX, boxY, boxWidth, boxHeight] = box;
  const pointers = new Map(); // pointer id -> { x, y } on the screen
  let start = null; // the gesture so far: { view, mid, dist, point } when it (re)started
  let moved = false; // this gesture zoomed or moved the map: no click

  const currentView = () => {
    const { x, y, width, height } = svg.viewBox.baseVal;
    return { x, y, width, height };
  };
  const setView = ({ x, y, width, height }) => svg.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
  const isZoomed = () => currentView().width < boxWidth - 1e-6;

  // midpoint of the fingers, and their distance (0 with one finger)
  function fingers() {
    const [a, b] = pointers.values();
    if (!b) return { mid: a, dist: 0 };
    return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) };
  }

  // the gesture starts again whenever a finger is added or lifted, so the map does not jump
  function restart() {
    if (!pointers.size) {
      start = null;
      return;
    }
    const { mid, dist } = fingers();
    start = { view: currentView(), mid, dist, point: toMapPoint(svg, mid.x, mid.y) };
  }

  svg.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || event.target.closest(".draft-pin") || pointers.size >= 2) return;
    if (!pointers.size) {
      moved = false;
      // a finger may be lifted outside the map (e.g. over the question)
      window.addEventListener("pointerup", lift);
      window.addEventListener("pointercancel", lift);
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) moved = true; // two fingers are never a tap
    restart();
  });

  svg.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const { mid, dist } = fingers();
    const pinching = pointers.size === 2;
    if (!pinching && !isZoomed()) return; // the whole map does not move: one finger only taps
    if (!moved && Math.hypot(mid.x - start.mid.x, mid.y - start.mid.y) < TAP_SLOP_PX) return;
    moved = true;

    const factor = pinching && start.dist ? dist / start.dist : 1;
    const width = clamp(start.view.width / factor, boxWidth / MAX_ZOOM, boxWidth);
    const height = width * (boxHeight / boxWidth);
    // keep the map point that was under the fingers under them
    setView({ x: start.view.x, y: start.view.y, width, height });
    const now = toMapPoint(svg, mid.x, mid.y);
    const x = start.view.x + start.point.x - now.x;
    const y = start.view.y + start.point.y - now.y;
    // the centre stays on the map, so it cannot be moved out of sight
    setView({
      x: clamp(x + width / 2, boxX, boxX + boxWidth) - width / 2,
      y: clamp(y + height / 2, boxY, boxY + boxHeight) - height / 2,
      width,
      height,
    });
    onChange(isZoomed());
  });

  function lift(event) {
    if (!pointers.delete(event.pointerId)) return;
    restart();
    if (pointers.size) return;
    window.removeEventListener("pointerup", lift);
    window.removeEventListener("pointercancel", lift);
  }

  svg.addEventListener("click", (event) => {
    if (!moved) return;
    moved = false;
    event.stopImmediatePropagation();
  }, true);

  return {
    reset() {
      setView({ x: boxX, y: boxY, width: boxWidth, height: boxHeight });
      onChange(false);
    },
  };
}
