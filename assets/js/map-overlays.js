import { createSvg } from "./svg.js";

// Sizes relative to the width of the visible map section
const CITY_RADIUS = 1 / 180;
const DOT_RADIUS = 1 / 260;
const KEPT_RADIUS = 1 / 130;
const PIN_RADIUS = 1 / 120;
const FONT_SIZE = 1 / 40;

/**
 * Direction (unit vector) in which the label of `point` goes: away from `other`
 * (the pin, or the other city), so two labels and the line between them never overlap.
 * Without `other`: to the right, or to the left near the right edge of the map section.
 */
function labelDirection(box, point, other) {
  const length = other ? Math.hypot(point.x - other.x, point.y - other.y) : 0;
  if (length > 0) return { dx: (point.x - other.x) / length, dy: (point.y - other.y) / length };
  return { dx: point.x > box[0] + box[2] * 0.75 ? -1 : 1, dy: 0 };
}

/** A label next to `point` (text is centred vertically, see style.css), `gap` away from it. */
function createLabel(box, point, text, gap, other) {
  const fontSize = box[2] * FONT_SIZE;
  const { dx, dy } = labelDirection(box, point, other);
  // mostly up or down: centred above / below the point, otherwise left / right of it
  const vertical = Math.abs(dy) > Math.abs(dx);
  const label = createSvg("text", {
    x: vertical ? point.x : point.x + Math.sign(dx) * gap,
    y: vertical ? point.y + Math.sign(dy) * (gap + fontSize * 0.6) : point.y,
    "font-size": fontSize,
    "text-anchor": vertical ? "middle" : dx > 0 ? "start" : "end",
  });
  label.textContent = text;
  return label;
}

/**
 * A city as a dot with its name; class "city" (removed by clearMarks / fadeMarks).
 * `className` colours it, e.g. "correct-city" or "wrong-city";
 * the name is put on the side away from `awayFrom` (a pin or another city), if given.
 */
export function createCityLabel(box, city, className = "", awayFrom = null) {
  const radius = box[2] * CITY_RADIUS;
  const group = createSvg("g", { class: `city ${className}` });
  group.append(
    createSvg("circle", { cx: city.x, cy: city.y, r: radius }),
    createLabel(box, city, city.name, 1.6 * radius, awayFrom),
  );
  return group;
}

/** Small dots for all cities that can be asked (they stay for the whole game). */
export function createCityDots(box, cities) {
  const group = createSvg("g", { class: "city-dots" });
  const radius = box[2] * DOT_RADIUS;
  group.append(...cities.map((city) => createSvg("circle", { cx: city.x, cy: city.y, r: radius })));
  return group;
}

/** The player's pin, a red line from the right place to it and the distance beyond the pin. */
export function createGuess(box, point, city, distanceText) {
  const group = createSvg("g", { class: "city guess" });
  const radius = box[2] * PIN_RADIUS;
  group.append(
    createSvg("line", { x1: city.x, y1: city.y, x2: point.x, y2: point.y }),
    createSvg("circle", { class: "pin", cx: point.x, cy: point.y, r: radius }),
    createLabel(box, point, distanceText, 1.6 * radius, city),
  );
  return group;
}

// Draft pin size in screen pixels (the same at every zoom, see sizeDraftPin)
const DRAFT_PIN_PX = 6;
const DRAFT_GRIP_PX = 24; // about a fingertip
const DRAFT_STROKE_PX = 2;

/**
 * The pin before it is confirmed (touch devices): a visible pin and a larger invisible circle
 * around it, so a finger can grab it and drag it. Moved with `moveDraftPin`, sized with `sizeDraftPin`.
 */
export function createDraftPin(point) {
  const group = createSvg("g", { class: "draft-pin" });
  group.append(createSvg("circle", { class: "grip" }), createSvg("circle", { class: "pin" }));
  moveDraftPin(group, point);
  return group;
}

export function moveDraftPin(group, point) {
  for (const circle of group.children) {
    circle.setAttribute("cx", point.x);
    circle.setAttribute("cy", point.y);
  }
}

/**
 * Gives the draft pin the same size on screen whatever the zoom: `unitsPerPx` is how many
 * map units one screen pixel covers, so when zooming in the pin gets smaller on the map
 * and can be placed more precisely.
 */
export function sizeDraftPin(group, unitsPerPx) {
  const [grip, pin] = group.children;
  grip.setAttribute("r", DRAFT_GRIP_PX * unitsPerPx);
  pin.setAttribute("r", DRAFT_PIN_PX * unitsPerPx);
  pin.setAttribute("stroke-width", DRAFT_STROKE_PX * unitsPerPx);
}

/** Grid lines with the row letters along the left and the column numbers along the top edge. */
export function createGridLines(grid) {
  const [left, top, width, height] = grid.box;
  const bottom = top + height;
  const group = createSvg("g", { class: "grid" });
  const fontSize = Math.min(Math.min(grid.cellWidth, grid.cellHeight) * 0.28, width * FONT_SIZE);
  const inset = fontSize * 0.25; // labels just inside the corner of the cell
  group.append(createSvg("rect", { x: left, y: top, width, height }));

  for (let column = 1; column < grid.columns; column++) {
    const x = left + column * grid.cellWidth;
    group.append(createSvg("line", { x1: x, y1: top, x2: x, y2: bottom }));
  }
  for (let row = 1; row < grid.rows; row++) {
    const y = top + row * grid.cellHeight;
    group.append(createSvg("line", { x1: left, y1: y, x2: left + width, y2: y }));
  }
  for (let column = 0; column < grid.columns; column++) {
    const label = createSvg("text", {
      x: left + (column + 0.5) * grid.cellWidth, y: top + inset + fontSize / 2,
      "font-size": fontSize, "text-anchor": "middle",
    });
    label.textContent = column + 1;
    group.append(label);
  }
  for (let row = 0; row < grid.rows; row++) {
    const label = createSvg("text", {
      x: left + inset, y: top + (row + 0.5) * grid.cellHeight,
      "font-size": fontSize, "text-anchor": "start",
    });
    label.textContent = grid.rowName(row);
    group.append(label);
  }
  return group;
}

/** Dot of a city that was asked, coloured by `className` ("correct-city" / "wrong-city"); name as tooltip. */
export function createKeptCity(box, city, className) {
  const dot = createSvg("circle", { class: className, cx: city.x, cy: city.y, r: box[2] * KEPT_RADIUS });
  const title = createSvg("title");
  title.textContent = city.name;
  dot.append(title);
  return dot;
}

/** A coloured cell with its name ("correct-cell" / "wrong-cell"); class "city", so it fades like cities. */
export function createCellMark(grid, cell, className) {
  const [x, y, width, height] = grid.rect(cell);
  return createSvg("rect", { class: `city cell-mark ${className}`, x, y, width, height });
}
