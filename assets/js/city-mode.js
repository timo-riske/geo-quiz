import { WHOLE_MAP, questionPool } from "./data.js";
import { usesTouch } from "./device.js";
import { cellNames, createGrid, sameCell } from "./grid.js";
import { formatNumber, t } from "./i18n.js";
import { FADE_MS, createWorldMap } from "./world-map.js";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// "dots": a click further than this from every dot is ignored (a slip next to the map)
const MAX_DOT_DISTANCE_KM = 30;
// "pin": a pin this close to the city counts as a hit
const PIN_HIT_KM = 25;
// "grid": a city this close to a cell border counts in both cells (share of the cell size, at least … km)
const GRID_TOLERANCE_SHARE = 0.05;
const GRID_TOLERANCE_MIN_KM = 3;
// "grid" with gridColumns "variable": the grids to choose from (columns) and the points for a right answer
const GRID_POINTS = { 4: 2, 6: 3, 9: 4, 13: 6 };
const FIRST_VARIABLE_GRID = 6;

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function formatKm(km) {
  if (km === 0) return "0 km"; // nothing counted yet
  return km < 1 ? t.underOneKm : `${formatNumber(Math.round(km))} km`;
}

/**
 * Mode "Städte": a city is given, find it on the map.
 * `settings.cityHelp` "dots": all cities are shown as dots, tap the right one (goes on by itself).
 * `settings.cityHelp` "pin": the map is blank, set a pin; the distance to the city is shown.
 *   `settings.pinScoring` "hits": a pin up to PIN_HIT_KM away is a hit and counts as right answer;
 *   "distance": the km are added up instead, the result is the average per city.
 * `settings.cityHelp` "grid": the map has a grid (`settings.gridColumns` wide), tap the cell of the city.
 *   With `settings.gridColumns` "variable" the player picks the grid for each city (buttons below the question,
 *   the last choice stays); a right answer gives GRID_POINTS for that grid, shown next to the right answers.
 * On touch devices a tap only chooses: the pin can be moved (tap elsewhere or drag it), another dot or cell
 * can be tapped, and it counts when "Bestätigen" is pressed (a finger is less precise than a mouse).
 * `settings.hideBorders`: the borders between the states are not drawn (extra hard).
 * `settings.keepCities`: every city asked stays on the map as a green or red dot,
 *   and its dot can no longer be chosen (no slip onto a city that is done).
 * Distances are measured on the map (`data.kmPerUnit`, see tools/states.py).
 */
export function createCityMode(data, settings, screen) {
  let answer = null;
  const confirmTaps = usesTouch();
  let draft = null; // { point, confirm } while a pin or dot waits to be confirmed (confirmTaps)
  const asked = new Set(); // cities kept on the map (keepCities): their dots no longer count
  const map = createWorldMap(data, {
    view: WHOLE_MAP,
    className: settings.hideBorders ? "city-quiz no-borders" : "city-quiz",
    onPoint: (point) => (draft ? placeDraft(point) : answer?.(point)),
    onHover: (point) => hover(point),
    zoomable: usesTouch(),
  });
  screen.parts.stage.classList.add("stage-map");
  screen.parts.stage.append(map.element);
  const km = (a, b) => distance(a, b) * data.kmPerUnit;
  const withPin = settings.cityHelp === "pin";
  const cities = questionPool(data, settings).map(({ city }) => city);
  const distances = [];
  const countKm = withPin && settings.pinScoring === "distance";
  const totalKm = () => distances.reduce((sum, d) => sum + d, 0);
  const variableGrid = settings.cityHelp === "grid" && settings.gridColumns === "variable";
  let grid = null;
  let gridTolerance = 0;
  let points = 0; // variable grid
  let rightAnswers = 0;
  let answered = 0;

  function useGrid(columns) {
    grid = createGrid(data.views[WHOLE_MAP], columns);
    gridTolerance = Math.max(
      GRID_TOLERANCE_SHARE * Math.min(grid.cellWidth, grid.cellHeight), GRID_TOLERANCE_MIN_KM / data.kmPerUnit,
    );
    map.showGrid(grid);
    map.hoverCell(grid, null);
    // a cell chosen before the grid changed: the same spot, in the new grid
    if (draft?.point) map.selectCell(grid, grid.cellAt(draft.point));
  }

  if (settings.cityHelp === "grid") useGrid(variableGrid ? FIRST_VARIABLE_GRID : settings.gridColumns);
  else if (!withPin) map.showCityDots(cities);
  const gridPicker = variableGrid ? createGridPicker() : null;

  /** One button per grid ("Grob · 2 P."), below the question; usable until the city is answered. */
  function createGridPicker() {
    const element = document.createElement("div");
    element.className = "grid-picker";
    element.setAttribute("role", "group");
    element.setAttribute("aria-label", t.gridPickerLabel);
    const buttons = Object.entries(GRID_POINTS).map(([columns, worth]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "small";
      button.textContent = t.gridChoice(t.gridSizes[columns], worth);
      button.addEventListener("click", () => {
        useGrid(Number(columns));
        showPressed();
      });
      return button;
    });
    const showPressed = () => buttons.forEach((button, index) => {
      button.setAttribute("aria-pressed", String(Object.keys(GRID_POINTS)[index] === String(grid.columns)));
    });
    showPressed();
    element.append(...buttons);
    screen.parts.prompt.after(element);
    return {
      enable(on) {
        for (const button of buttons) button.disabled = !on;
      },
    };
  }

  function nearestCity(point) {
    const open = cities.filter((city) => !asked.has(city));
    if (!open.length) return null;
    const nearest = open.reduce((best, city) => (distance(city, point) < distance(best, point) ? city : best));
    return km(nearest, point) <= MAX_DOT_DISTANCE_KM ? nearest : null;
  }

  function answerWithDot(city, point) {
    const chosen = nearestCity(point);
    if (!chosen) return null;
    const correct = chosen === city;
    // both names point away from each other, so they stay readable
    map.showCity(city, "correct-city", correct ? null : chosen);
    if (!correct) map.showCity(chosen, "wrong-city", city);
    screen.showFeedback(
      correct ? t.dotRight(city.name) : t.dotWrong(chosen.name, city.name, formatKm(km(chosen, city))),
      correct,
    );
    return correct;
  }

  function answerWithPin(city, point) {
    const missed = km(point, city);
    distances.push(missed);
    const correct = missed <= PIN_HIT_KM;
    map.showGuess(point, city, formatKm(missed));
    map.showCity(city, "correct-city", point);
    screen.showFeedback(t.pinResult(city.name, formatKm(missed), correct && !countKm), correct);
    return correct;
  }

  function answerWithCell(city, point) {
    const chosen = grid.cellAt(point);
    const rightCells = grid.cellsNear(city, gridTolerance);
    const correct = rightCells.some((cell) => sameCell(cell, chosen));
    for (const cell of rightCells) map.showCell(grid, cell, "correct-cell");
    if (!correct) map.showCell(grid, chosen, "wrong-cell");
    map.showCity(city, "correct-city");
    const where = rightCells.length > 1
      ? t.onCellBorder(cellNames(grid, rightCells))
      : t.inCell(grid.name(rightCells[0]));
    const gained = variableGrid && correct ? GRID_POINTS[grid.columns] : 0;
    points += gained;
    screen.showFeedback(
      (correct ? t.cellRight(city.name, where) : t.cellWrong(city.name, where, grid.name(chosen)))
        + (gained ? ` ${t.pointsGained(gained)}` : ""),
      correct,
    );
    return correct;
  }

  // what a click would choose is highlighted: the nearest dot or the cell under the mouse (not with a pin)
  function hover(point) {
    if (grid) map.hoverCell(grid, point && grid.cellAt(point));
    else if (!withPin) map.hoverCity(point && nearestCity(point));
  }

  function placeDraft(point) {
    if (withPin) {
      map.showDraftPin(point);
    } else if (grid) {
      map.selectCell(grid, grid.cellAt(point));
    } else {
      const chosen = nearestCity(point);
      if (!chosen) return; // tap far away from every dot: keep the previous choice
      map.selectCity(chosen);
    }
    draft.point = point;
    draft.confirm.enable();
  }

  function endDraft() {
    draft?.confirm.withdraw();
    draft = null;
    map.clearDraftPin();
    map.selectCity(null);
    if (grid) map.selectCell(grid, null);
  }

  function startDraft() {
    const confirm = screen.offerConfirm(t.confirm);
    draft = { point: null, confirm };
    // the previous answer stays readable (dots, grid); the hint on the first question and in the pin mode
    if (!screen.showsResult()) screen.showHint(withPin ? t.pinHint : grid ? t.cellHint : t.dotHint);
    confirm.clicked.then(() => {
      const { point } = draft;
      endDraft();
      answer?.(point);
    });
  }

  const answerWith = { dots: answerWithDot, pin: answerWithPin, grid: answerWithCell }[settings.cityHelp];

  function ask({ city }) {
    screen.setPrompt(t.whereIs(city.name));
    gridPicker?.enable(true);
    if (withPin) {
      screen.clearFeedback();
      map.clearMarks();
    } else {
      map.fadeMarks();
    }
    return new Promise((resolve) => {
      answer = (point) => {
        const correct = answerWith(city, point);
        if (correct === null) return; // click far away from every dot: try again
        answer = null;
        gridPicker?.enable(false);
        answered++;
        if (correct) rightAnswers++;
        if (settings.keepCities) {
          map.keepCity(city, correct ? "correct-city" : "wrong-city");
          asked.add(city);
        }
        resolve(correct);
      };
      if (confirmTaps) startDraft();
    });
  }

  // dots and grid: go on by itself like the map mode; pin: time to look at the distance
  function afterAnswer(isLast) {
    if (withPin) return screen.waitForNext(isLast ? t.toResult : t.next);
    return isLast ? delay(FADE_MS) : Promise.resolve();
  }

  function averageKm() {
    return formatKm(distances.length ? totalKm() / distances.length : 0);
  }

  function summary() {
    if (!withPin || !distances.length) return "";
    if (countKm) return t.kmTotal(formatKm(totalKm()), distances.length);
    return t.kmAverage(averageKm(), PIN_HIT_KM);
  }

  // scoring by distance: km instead of right answers (see game.js)
  const kmScoring = countKm
    ? {
        scoreText: () => t.kmScore(averageKm()),
        headline: () => t.kmHeadline(averageKm()),
      }
    : {};

  function skip() {
    answer = null;
    endDraft();
  }

  // variable grid: points next to the right answers (see game.js)
  const pointScoring = variableGrid
    ? {
        scoreText: () => t.pointsScore(rightAnswers, points),
        headline: () => t.pointsHeadline(rightAnswers, answered, points),
      }
    : {};

  return { ask, afterAnswer, summary, skip, ...kmScoring, ...pointScoring };
}
