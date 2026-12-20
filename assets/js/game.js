import { createCapitalMode } from "./capital-mode.js";
import { createCityMode } from "./city-mode.js";
import { createMapMode } from "./map-mode.js";
import { createOutlineMode } from "./outline-mode.js";
import { pickQuestions, questionPool, questionTarget } from "./data.js";
import { t } from "./i18n.js";
import { createQuizScreen } from "./quiz-screen.js";

const MODES = {
  outline: createOutlineMode,
  map: createMapMode,
  capitals: createCapitalMode,
  cities: createCityMode,
};

const SKIPPED = Symbol("skipped");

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
  const onePerCountry = questionTarget(settings) !== "allCities";
  const queue = pickQuestions(questionPool(data, settings), settings.rounds, onePerCountry);
  const total = queue.length;
  const screen = createQuizScreen(container, template);
  screen.onQuit(onQuit);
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
