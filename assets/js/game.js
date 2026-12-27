import { createCapitalMode } from "./capital-mode.js";
import { createCityMode } from "./city-mode.js";
import { createMapMode } from "./map-mode.js";
import { createOutlineMode } from "./outline-mode.js";
import { WHOLE_MAP, pickQuestions, pickSpreadQuestions, questionPool, questionTarget } from "./data.js";
import { createGrid } from "./grid.js";
import { t } from "./i18n.js";
import { createQuizScreen } from "./quiz-screen.js";
import { runTypeAll } from "./type-all-mode.js";

const MODES = {
  outline: createOutlineMode,
  map: createMapMode,
  capitals: createCapitalMode,
  cities: createCityMode,
};

const SKIPPED = Symbol("skipped");

// "Städte finden" with the grid: at most this many cities per cell (the cell a city lies in), if the
// number of questions allows it; otherwise the smallest number above it that does
const CITIES_PER_CELL = 2;
// the pin mode and the variable grid spread their cities the same way over an invisible grid this many columns wide
const SPREAD_COLUMNS = 9;

/** The questions of one game. */
function pickGameQuestions(data, settings) {
  const pool = questionPool(data, settings);
  if (settings.mode === "cities" && ["grid", "pin"].includes(settings.cityHelp)) {
    // grid: the same grid as the city mode draws (city-mode.js)
    const columns = Number.isInteger(settings.gridColumns) && settings.cityHelp === "grid"
      ? settings.gridColumns
      : SPREAD_COLUMNS;
    const grid = createGrid(data.views[WHOLE_MAP], columns);
    return pickSpreadQuestions(pool, settings.rounds, (city) => grid.name(grid.cellAt(city)), CITIES_PER_CELL);
  }
  return pickQuestions(pool, settings.rounds, questionTarget(settings) !== "allCities");
}

/**
 * Asks a question and resolves with whether it was answered correctly,
 * or with SKIPPED if the player pressed "Überspringen" (offered if `canSkip`).
 */
async function answerOrSkip(mode, screen, question, canSkip) {
  if (!canSkip) return mode.ask(question);
  const offer = screen.offerSkip();
  const result = await Promise.race([mode.ask(question), offer.clicked.then(() => SKIPPED)]);
  offer.withdraw();
  if (result === SKIPPED) mode.skip(); // stop waiting for the answer
  return result;
}

/**
 * Runs one game and resolves with { score, total, headline, summary }.
 * A mode may count something else than right answers (the km of the pin mode): then its
 * `scoreText()` replaces "… richtig" during the game and `headline()` the result; summary: extra text or "".
 * With `settings.allowSkip` a question can be skipped; it goes to the end of the queue.
 */
export async function runGame(data, settings, container, template, onQuit) {
  const screen = createQuizScreen(container, template);
  screen.onQuit(onQuit);
  // "Alle eintippen" has no single questions: all names are typed in any order
  if (settings.mode === "typeAll") return runTypeAll(data, settings, screen);

  const queue = pickGameQuestions(data, settings);
  const total = queue.length;
  const mode = MODES[settings.mode](data, settings, screen);

  let score = 0;
  let answered = 0;
  const scoreText = () => mode.scoreText?.() ?? t.scoreRight(score);
  while (queue.length) {
    const question = queue.shift();
    screen.setProgress(answered + 1, total, scoreText());
    // skipping the only question left would just ask it again
    const result = await answerOrSkip(mode, screen, question, settings.allowSkip && queue.length > 0);
    if (result === SKIPPED) {
      queue.push(question);
      continue;
    }
    answered++;
    if (result) score++;
    screen.setProgress(answered, total, scoreText());
    await mode.afterAnswer(queue.length === 0);
  }
  return { score, total, headline: mode.headline?.(), summary: mode.summary?.() ?? "" };
}
