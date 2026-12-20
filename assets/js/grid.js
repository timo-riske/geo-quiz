import { t } from "./i18n.js";

// Rows are named with letters (A, B, …), columns with numbers (1, 2, …), as in a road atlas
const ROW_NAMES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * A grid over the map section `box` [x, y, w, h], `columns` cells wide.
 * The number of rows makes the cells as square as possible; all cells have the same size.
 */
export function createGrid(box, columns) {
  const [left, top, width, height] = box;
  const cellWidth = width / columns;
  const rows = Math.max(1, Math.round(height / cellWidth));
  const cellHeight = height / rows;
  const clamp = (value, max) => Math.min(Math.max(value, 0), max - 1);

  return {
    box,
    rows,
    columns,
    cellWidth,
    cellHeight,
    /** The cell { row, column } containing a point in map units. */
    cellAt({ x, y }) {
      return {
        row: clamp(Math.floor((y - top) / cellHeight), rows),
        column: clamp(Math.floor((x - left) / cellWidth), columns),
      };
    },
    /**
     * All cells within `tolerance` (map units) of a point: one cell, or two / four for a point
     * right on a border / corner, so a city on the line counts in each of its cells.
     */
    cellsNear(point, tolerance) {
      const { row, column } = this.cellAt(point);
      const cells = [];
      for (let r = Math.max(row - 1, 0); r <= Math.min(row + 1, rows - 1); r++) {
        for (let c = Math.max(column - 1, 0); c <= Math.min(column + 1, columns - 1); c++) {
          if (distanceToRect(point, this.rect({ row: r, column: c })) <= tolerance) cells.push({ row: r, column: c });
        }
      }
      return cells;
    },
    /** "C4" */
    name({ row, column }) {
      return `${ROW_NAMES[row]}${column + 1}`;
    },
    /** [x, y, w, h] of a cell. */
    rect({ row, column }) {
      return [left + column * cellWidth, top + row * cellHeight, cellWidth, cellHeight];
    },
    rowName(row) {
      return ROW_NAMES[row];
    },
  };
}

function distanceToRect({ x, y }, [left, top, width, height]) {
  const dx = Math.max(left - x, 0, x - (left + width));
  const dy = Math.max(top - y, 0, y - (top + height));
  return Math.hypot(dx, dy);
}

/** "L4", "L4 und M4", "L4, L5, M4 und M5" */
export function cellNames(grid, cells) {
  const names = cells.map((cell) => grid.name(cell));
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} ${t.and} ${names.at(-1)}` : names[0];
}

export function sameCell(a, b) {
  return a.row === b.row && a.column === b.column;
}
