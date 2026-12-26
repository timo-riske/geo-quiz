import {
  CONTINENTS, MAPS, MIN_POPULATION_STEPS, WHOLE_MAP, countryCount, loadData, mapFromAddress, mapParam, questionPool,
  questionTarget,
} from "./data.js";
import { touchChecks, usesTouch } from "./device.js";
import { runGame } from "./game.js";
import { capitalize, t } from "./i18n.js";

const screens = document.querySelectorAll("[data-screen]");
const form = document.getElementById("settings");
const quizContainer = document.getElementById("quiz");
const quizTemplate = document.getElementById("quiz-template");
const resultText = document.getElementById("result-text");
const resultSummary = document.getElementById("result-summary");
const poolCount = document.getElementById("pool-count");
const minPopulationText = document.getElementById("min-population-text");

// shows that a touch device was detected (pins then need "Bestätigen"); the tooltip says which check matched
// touch devices get a full-screen map in the map modes (style.css: .touch)
document.documentElement.classList.toggle("touch", usesTouch());

const deviceBadge = document.getElementById("device-badge");
deviceBadge.hidden = !usesTouch();
deviceBadge.title = t.deviceBadge(touchChecks().join(", "));

function showScreen(name) {
  for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
  if (name !== "quiz" && document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

/** On touch devices the map modes also hide the browser bars (where the browser allows it). */
function enterFullscreen(settings) {
  if (!usesTouch() || settings.mode === "outline" || document.fullscreenElement) return;
  document.documentElement.requestFullscreen?.().catch(() => {}); // e.g. not allowed on iPhones
}

function fillSelect(select, entries) {
  for (const [value, label] of entries) select.append(new Option(label, value));
}

function readSettings() {
  const values = new FormData(form);
  const map = MAPS[values.get("map")];
  return {
    map: values.get("map"),
    mode: values.get("mode"),
    target: values.get("target"),
    // continents and small states only exist on the world map
    continent: map.continents ? values.get("continent") : WHOLE_MAP,
    // "all": as many as the pool allows
    rounds: values.get("rounds") === "all" ? Infinity : Number(values.get("rounds")),
    skipSmall: map.continents && values.has("skipSmall"),
    keepFound: values.has("keepFound"),
    hideMap: values.has("hideMap"),
    typeAnswer: values.has("typeAnswer"),
    showSize: values.has("showSize"),
    cityHelp: values.get("cityHelp"),
    hideBorders: values.has("hideBorders"),
    keepCities: values.has("keepCities"),
    minPopulation: MIN_POPULATION_STEPS[Number(values.get("minPopulation"))],
    thinOut: values.has("thinOut"),
    allowSkip: values.has("allowSkip"),
    // "variable": the player picks the grid for each city (city-mode.js)
    gridColumns: values.get("gridColumns") === "variable" ? "variable" : Number(values.get("gridColumns")),
    pinScoring: values.get("pinScoring"),
  };
}

/** Uses the words of the map ("Land" or "Bundesland") in the settings form. */
function applyTerms({ terms, continents, findCities }) {
  for (const element of form.querySelectorAll("[data-term]")) element.textContent = terms[element.dataset.term];
  const targets = form.elements.target.options;
  targets.namedItem("target-country").text = capitalize(terms.one);
  targets.namedItem("target-capital").text = `${capitalize(terms.capital)} → ${terms.one}`;
  targets.namedItem("target-city").text = t.targetCity(terms.one);
  form.classList.toggle("no-continents", !continents);
  form.classList.toggle("no-cities", !findCities);
  // "Städte finden" is not offered on this map
  if (!findCities && form.elements.mode.value === "cities") form.elements.mode.value = "outline";
}

function countText(pool, settings) {
  const { terms } = MAPS[settings.map];
  const target = questionTarget(settings);
  const words = { country: terms.many, capital: terms.capitals, city: t.cities, allCities: t.cities };
  // cities: one per country and game, so the number of countries limits the questions
  const spread = target === "city" ? t.citySpread(countryCount(pool), terms) : "";
  return t.poolCount(pool.length, words[target], spread);
}

/** Most questions a game can have: one per country (see pickQuestions), except when finding cities. */
function maxRounds(pool, settings) {
  return questionTarget(settings) === "allCities" ? pool.length : countryCount(pool);
}

// the number of questions the player chose last; shown again when the pool allows it
let wantedRounds = "10";

/**
 * "Fragen": every multiple of 10 below `max`, then "alle (max)". Shows `wantedRounds` if it is offered,
 * otherwise "alle" (a smaller pool than the number chosen).
 */
function fillRounds(max) {
  const select = form.elements.rounds;
  select.replaceChildren();
  for (let count = 10; count < max; count += 10) select.append(new Option(String(count), String(count)));
  select.append(new Option(t.roundsAll(max), "all"));
  select.value = [...select.options].some((option) => option.value === wantedRounds) ? wantedRounds : "all";
}

async function play(data, settings) {
  enterFullscreen(settings);
  showScreen("quiz");
  const { score, total, headline, summary } = await runGame(
    data, settings, quizContainer, quizTemplate, () => showScreen("start"),
  );
  resultText.textContent = headline ?? t.resultScore(score, total);
  resultSummary.textContent = summary;
  showScreen("result");
}

function start() {
  fillSelect(form.elements.map, Object.entries(MAPS).map(([key, map]) => [key, map.label]));
  fillSelect(form.elements.continent, Object.entries(CONTINENTS));
  // ?map=world|ger|us chooses the map; choosing another one updates the address (to share or bookmark it)
  const requestedMap = mapFromAddress();
  if (requestedMap) form.elements.map.value = requestedMap;
  form.elements.map.addEventListener("change", () => {
    const url = new URL(location.href);
    url.searchParams.set("map", mapParam(form.elements.map.value));
    history.replaceState(null, "", url);
  });
  const loaded = new Map(); // map key -> promise of its data
  let lastSettings = null;

  function dataOf(settings) {
    if (!loaded.has(settings.map)) loaded.set(settings.map, loadData(settings.map));
    return loaded.get(settings.map);
  }

  async function update() {
    applyTerms(MAPS[form.elements.map.value]); // may change the mode, so before reading the settings
    const settings = readSettings();
    minPopulationText.textContent = t.minPopulation(settings.minPopulation);
    try {
      const data = await dataOf(settings);
      if (settings.map !== readSettings().map) return; // another map was chosen meanwhile
      const pool = questionPool(data, settings);
      poolCount.textContent = countText(pool, settings);
      fillRounds(maxRounds(pool, settings));
    } catch (error) {
      loaded.delete(settings.map);
      poolCount.textContent = t.loadError(error.message);
    }
  }

  form.elements.rounds.addEventListener("change", () => { wantedRounds = form.elements.rounds.value; });
  form.addEventListener("change", update);
  form.elements.minPopulation.addEventListener("input", update); // while the slider moves
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    lastSettings = readSettings();
    play(await dataOf(lastSettings), lastSettings);
  });
  document.getElementById("again").addEventListener("click", async () => play(await dataOf(lastSettings), lastSettings));
  document.getElementById("menu").addEventListener("click", () => showScreen("start"));
  showScreen("start");
  update();
}

start();
