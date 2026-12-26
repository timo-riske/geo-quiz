import { t } from "./i18n.js";
import {
  createCellMark,
  createCityDots,
  createCityLabel,
  createDraftPin,
  createGridLines,
  createGuess,
  createKeptCity,
  moveDraftPin,
  sizeDraftPin,
} from "./map-overlays.js";
import { enableMapZoom } from "./map-zoom.js";
import { createSvg, toViewBox } from "./svg.js";

// Countries smaller than this (in map units) also get a round marker, so they can be tapped
const MARKER_THRESHOLD = 4;
// Marker radius relative to the width of the visible map section
const MARKER_RADIUS = 1 / 140;

/** How long the answer of the previous question stays visible while fading out. */
export const FADE_MS = 2000;

// answer colour -> class that fades it out
const FADING = { correct: "fading-correct", wrong: "fading-wrong" };

/** Where a click hit the map, in map units. */
function toMapPoint(svg, event) {
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  return { x: point.x, y: point.y };
}

/**
 * World map with all countries.
 * `selectable` countries react to clicks (`onSelect(id)`); `mark` colours countries (CSS classes).
 * `onPoint({ x, y })` gets every click on the map, in map units (for setting a pin),
 * and every move while the draft pin (showDraftPin) is dragged;
 * `onHover({ x, y })` every mouse move over it, and `onHover(null)` when the mouse leaves.
 * `className` is added to the map, e.g. "city-quiz".
 * `zoomable` (touch devices): zoom with two fingers (map-zoom.js); `element` is then a box with
 * the map and a "Ganze Karte" button, shown while zoomed in.
 * Tiny `selectable` countries get a round marker; `markers` adds markers for further countries.
 */
export function createWorldMap(
  data,
  { view, selectable = [], markers = [], onSelect = null, onPoint = null, onHover = null, className = "", zoomable = false },
) {
  const box = data.views[view];
  const svg = createSvg("svg", {
    class: `world-map ${className}`,
    viewBox: toViewBox(box),
    role: "img",
    "aria-label": t.map,
  });
  const selectableIds = new Set(selectable.map((country) => country.id));
  const markerIds = new Set([...selectable, ...markers].map((country) => country.id));
  const shapes = new Map();

  // neighbours first, then the frames of insets (Alaska) on top of them, then the rest
  const ordered = [...data.countries.filter((c) => c.neighbour), ...data.countries.filter((c) => !c.neighbour)];
  const firstOwn = ordered.find((country) => !country.neighbour);
  for (const country of ordered) {
    if (country === firstOwn) svg.append(...(data.insets ?? []).map(createInsetFrame));
    const classes = [
      "country",
      selectableIds.has(country.id) ? "selectable" : "",
      country.neighbour ? "neighbour" : "", // around a map of states, darker
    ].join(" ");
    const path = createSvg("path", { class: classes, d: country.map.d, "data-id": country.id });
    svg.append(path);
    shapes.set(country.id, [path]);
  }

  // the states of a map of states reach into the lakes (the Great Lakes), so the lakes go on top
  if (data.lakes) svg.append(createSvg("path", { class: "lake", d: data.lakes }));

  // markers on top, so they are not hidden by larger neighbours
  const radius = box[2] * MARKER_RADIUS;
  for (const country of ordered) {
    if (!markerIds.has(country.id) || !isTiny(country)) continue;
    const [x, y, w, h] = country.map.box;
    const marker = createSvg("circle", {
      class: selectableIds.has(country.id) ? "marker selectable" : "marker",
      cx: x + w / 2,
      cy: y + h / 2,
      r: radius,
      "data-id": country.id,
    });
    svg.append(marker);
    shapes.get(country.id).push(marker);
  }

  // before the click listeners, so a zoom gesture never counts as a click
  const element = zoomable ? createZoomBox(svg, box, () => resizeDraftPin()) : svg;

  if (onSelect) {
    svg.addEventListener("click", (event) => {
      const target = event.target.closest(".selectable");
      if (target) onSelect(target.dataset.id);
    });
  }
  if (onPoint) {
    svg.addEventListener("click", (event) => onPoint(toMapPoint(svg, event)));
    enableDraftPinDrag(svg, (event) => onPoint(toMapPoint(svg, event)));
  }
  if (onHover) {
    svg.addEventListener("mousemove", (event) => onHover(toMapPoint(svg, event)));
    svg.addEventListener("mouseleave", () => onHover(null));
  }
  const dots = new Map(); // city -> its dot (showCityDots)
  let draftPin = null;
  // map units per screen pixel: the map's scale on the page times the pinch zoom of the phone / tablet
  const unitsPerScreenPx = () => 1 / (svg.getScreenCTM().a * (window.visualViewport?.scale ?? 1));
  const resizeDraftPin = () => draftPin && sizeDraftPin(draftPin, unitsPerScreenPx());
  let hoveredDot = null;
  let selectedDot = null;
  let hoveredCell = null; // rect (hoverCell)
  let selectedCell = null; // rect (selectCell)
  let chosenCountry = null; // id (selectCountry)

  /** Puts a highlight rect over `cell` of `grid` (hidden for null); creates it below the grid lines. */
  function placeCellRect(rect, className, grid, cell) {
    if (!rect) {
      rect = createSvg("rect", { class: className });
      svg.insertBefore(rect, svg.querySelector(".grid"));
    }
    rect.style.display = cell ? "" : "none";
    if (cell) {
      const [x, y, width, height] = grid.rect(cell);
      Object.entries({ x, y, width, height }).forEach(([name, value]) => rect.setAttribute(name, value));
    }
    return rect;
  }

  svg.style.setProperty("--fade-duration", `${FADE_MS}ms`);
  svg.addEventListener("animationend", (event) => {
    if (event.target.classList.contains("fading-city")) event.target.remove();
    else event.target.classList.remove(...Object.values(FADING));
  });

  return {
    element,
    /** The country can no longer be clicked (and is not highlighted under the mouse). */
    lock(id) {
      for (const shape of shapes.get(id) ?? []) shape.classList.remove("selectable");
    },
    mark(id, className) {
      for (const shape of shapes.get(id) ?? []) {
        shape.classList.remove(...Object.values(FADING));
        shape.classList.add(className);
      }
    },
    /**
     * Shows a city as a dot with its name (removed by clearMarks / fadeMarks), see map-overlays.js;
     * the name goes on the side away from `awayFrom` (a pin or another city).
     */
    showCity(city, className, awayFrom) {
      svg.append(createCityLabel(box, city, className, awayFrom));
    },
    /** Shows a pin at `point`, a line to the city and the distance (removed like cities). */
    showGuess(point, city, distanceText) {
      svg.append(createGuess(box, point, city, distanceText));
    },
    /** Shows the movable pin at `point` (or moves it there), on top of everything. */
    showDraftPin(point) {
      if (draftPin) {
        moveDraftPin(draftPin, point);
        return;
      }
      svg.append((draftPin = createDraftPin(point)));
      resizeDraftPin();
      // pinch zoom (visualViewport) and a changed window size change the scale
      window.visualViewport?.addEventListener("resize", resizeDraftPin);
      window.addEventListener("resize", resizeDraftPin);
    },
    clearDraftPin() {
      draftPin?.remove();
      draftPin = null;
      window.visualViewport?.removeEventListener("resize", resizeDraftPin);
      window.removeEventListener("resize", resizeDraftPin);
    },
    /** Small dots for all `cities`, kept for the whole game. */
    showCityDots(cities) {
      const group = createCityDots(box, cities);
      cities.forEach((city, index) => dots.set(city, group.children[index]));
      svg.append(group);
    },
    /** Highlights the dot of `city` (null: none), like a country under the mouse. */
    hoverCity(city) {
      hoveredDot?.classList.remove("hover");
      hoveredDot = dots.get(city) ?? null;
      hoveredDot?.classList.add("hover");
    },
    /** Marks the dot of `city` (null: none) as chosen, waiting to be confirmed (touch devices). */
    selectCity(city) {
      selectedDot?.classList.remove("selected");
      selectedDot = dots.get(city) ?? null;
      selectedDot?.classList.add("selected");
    },
    /** Highlights a grid cell (null: none), below the grid lines. */
    hoverCell(grid, cell) {
      hoveredCell = placeCellRect(hoveredCell, "cell-hover", grid, cell);
    },
    /** Marks a grid cell (null: none) as chosen, waiting to be confirmed (touch devices). */
    selectCell(grid, cell) {
      if (cell || selectedCell) selectedCell = placeCellRect(selectedCell, "cell-selected", grid, cell);
    },
    /** Marks a country (null: none) as chosen, waiting to be confirmed (touch devices). */
    selectCountry(id) {
      for (const shape of shapes.get(chosenCountry) ?? []) shape.classList.remove("chosen");
      chosenCountry = id;
      for (const shape of shapes.get(id) ?? []) shape.classList.add("chosen");
    },
    /**
     * Grid lines with row / column names (see grid.js), kept for the whole game;
     * replaces a grid shown before (the variable grid of the city mode), in the same layer.
     */
    showGrid(grid) {
      const lines = createGridLines(grid);
      const old = svg.querySelector(".grid");
      if (old) old.replaceWith(lines);
      else svg.append(lines);
    },
    /** Keeps a dot for a city that was asked for the whole game (see createKeptCity), below the names. */
    keepCity(city, className) {
      let layer = svg.querySelector(".kept-cities");
      if (!layer) {
        layer = createSvg("g", { class: "kept-cities" });
        svg.insertBefore(layer, svg.querySelector(".city:not(.cell-mark)"));
      }
      layer.append(createKeptCity(box, city, className));
    },
    /** Colours a grid cell (removed like cities); below the city names. */
    showCell(grid, cell, className) {
      svg.insertBefore(createCellMark(grid, cell, className), svg.querySelector(".grid"));
    },
    /** Removes the answer colours (and "asked") and city dots at once. */
    clearMarks() {
      for (const className of [...Object.keys(FADING), "asked"]) {
        for (const shape of svg.querySelectorAll(`.${className}`)) shape.classList.remove(className);
      }
      for (const city of svg.querySelectorAll(".city")) city.remove();
    },
    /** Lets the answer colours and city dots fade out over FADE_MS. */
    fadeMarks() {
      for (const [className, fadingClass] of Object.entries(FADING)) {
        for (const shape of svg.querySelectorAll(`.${className}`)) {
          shape.classList.replace(className, fadingClass);
        }
      }
      for (const city of svg.querySelectorAll(".city:not(.fading-city)")) city.classList.add("fading-city");
    },
  };
}

/** The map in a box with a "Ganze Karte" button (shown while zoomed in); `onZoom` after every change. */
function createZoomBox(svg, box, onZoom) {
  const element = document.createElement("div");
  element.className = "map-zoom";
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "small zoom-reset";
  reset.textContent = t.wholeMap;
  reset.hidden = true;
  svg.classList.add("zoomable");
  element.append(svg, reset);
  const zoom = enableMapZoom(svg, box, (zoomed) => {
    reset.hidden = !zoomed;
    onZoom();
  });
  reset.addEventListener("click", () => zoom.reset());
  return element;
}

/** Dragging the draft pin calls `onMove(event)` for every move; the page does not scroll meanwhile. */
function enableDraftPinDrag(svg, onMove) {
  let dragging = null; // pointer id
  svg.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".draft-pin")) return;
    dragging = event.pointerId;
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    if (event.pointerId === dragging) onMove(event);
  });
  const stop = (event) => {
    if (event.pointerId === dragging) dragging = null;
  };
  svg.addEventListener("pointerup", stop);
  svg.addEventListener("pointercancel", stop);
  // older iOS Safari ignores touch-action on SVG elements
  svg.addEventListener("touchmove", (event) => {
    if (dragging !== null) event.preventDefault();
  }, { passive: false });
}

/** Water-coloured box with a border for a state shown apart from the main map. */
function createInsetFrame([x, y, width, height]) {
  return createSvg("rect", { class: "inset", x, y, width, height });
}

function isTiny(country) {
  const [, , w, h] = country.map.box;
  return Math.max(w, h) < MARKER_THRESHOLD;
}
