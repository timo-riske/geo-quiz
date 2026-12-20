/*
 * The list of all places, for cities.html (view only) and admin.html (adding and removing cities,
 * only when served by tools/geo_quiz_admin_server.py).
 */
import { setupCustomCityForm } from "./custom-city-form.js";
import { CONTINENTS, loadData, loadPlaces } from "./data.js";
import { addCity, entryOf, isAdminServer, removeCity } from "./extra-cities-api.js";
import { formatNumber, lang, t } from "./i18n.js";
import { nameKeys } from "./name-matcher.js";

// Status filter: which place statuses it shows (labels: t.statusFilters)
const STATUS_FILTERS = {
  all: null,
  quiz: ["capital", "known", "extra"],
  none: ["none"],
  capital: ["capital"],
  known: ["known"],
  extra: ["extra"],
  excluded: ["excluded"],
};

// More rows make typing in the search field slow; the search narrows it down
const MAX_ROWS = 500;

const filters = document.getElementById("filters");
const rows = document.getElementById("rows");
const count = document.getElementById("count");
const message = document.getElementById("message");

let places = [];
let editable = false;
let customForm = null;

function fillSelect(select, options) {
  for (const [value, label] of options) select.append(new Option(label, value));
}

function showMessage(text, ok) {
  message.textContent = text;
  message.className = `feedback ${ok ? "is-correct" : "is-wrong"}`;
}

function createCell(text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
}

function createButton(label, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "small";
  button.textContent = label;
  button.addEventListener("click", async () => {
    button.disabled = true;
    await onClick();
    button.disabled = false;
  });
  return button;
}

/** Adds or removes an own city, then reloads the rebuilt list. */
async function change(action, place, doneText) {
  try {
    await action(entryOf(place));
    await reload();
    showMessage(doneText, true);
  } catch (error) {
    showMessage(error.message, false);
  }
}

function createActionCell(place) {
  const cell = document.createElement("td");
  if (place.status === "none") {
    cell.append(createButton(t.add, () => change(addCity, place, t.nowInQuiz(place.shownName))));
  } else if (place.status === "extra") {
    cell.append(createButton(t.remove, () => change(removeCity, place, t.noLongerInQuiz(place.shownName))));
  } else if (place.status === "excluded") {
    cell.textContent = t.inCityExclude;
  }
  return cell;
}

function createRow(place) {
  const row = document.createElement("tr");
  const other = lang === "en" ? place.name : place.nameEn;
  const name = other && other !== place.shownName ? `${place.shownName} (${other})` : place.shownName;
  row.append(
    createCell(name),
    createCell(lang === "en" ? place.countryNameEn : place.countryName),
    createCell(place.population != null ? formatNumber(place.population) : "–", "number"),
    createCell(place.lat.toFixed(2), "number"),
    createCell(place.lon.toFixed(2), "number"),
    createCell(t.statusLabels[place.status], `status status-${place.status}`),
  );
  if (editable) row.append(createActionCell(place));
  return row;
}

/** Hint for a city that is not in Natural Earth: add it with own coordinates. */
function createMissingRow(query) {
  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = editable ? 7 : 6;
  cell.append(t.notInNaturalEarth(query));
  if (editable) {
    cell.append(createButton(t.addWithCoordinates, () => customForm.prefill(query)));
  }
  row.append(cell);
  return row;
}

/** Search keys of a place: German and English name and the country. */
function searchKeys(place) {
  return [place.name, place.nameEn, place.countryName, place.countryNameEn].filter(Boolean).flatMap(nameKeys);
}

/** Part of a name is enough; "Koln", "Koeln" and "Köln" all find Köln. */
function matchesQuery(place, queryKeys) {
  return queryKeys.length === 0 || queryKeys.some((query) => place.keys.some((key) => key.includes(query)));
}

function render() {
  const values = new FormData(filters);
  const statuses = STATUS_FILTERS[values.get("status")];
  const continent = values.get("continent");
  const query = values.get("query").trim();
  const queryKeys = query ? nameKeys(query) : [];

  const shown = places.filter((place) =>
    (!statuses || statuses.includes(place.status))
    && (continent === "World" || place.continent === continent)
    && matchesQuery(place, queryKeys),
  );
  count.textContent = t.placeCount(formatNumber(shown.length), shown.length > MAX_ROWS ? MAX_ROWS : 0);
  rows.replaceChildren(...(shown.length || !query ? shown.slice(0, MAX_ROWS).map(createRow) : [createMissingRow(query)]));
}

async function reload() {
  // shownName: the name in the language of the page (own cities have only one); name stays the key for the server
  places = (await loadPlaces()).map((place) => ({
    ...place,
    shownName: (lang === "en" && place.nameEn) || place.name,
    keys: searchKeys(place),
  }));
  render();
}

/** `admin`: the page is admin.html; it can edit if tools/geo_quiz_admin_server.py serves it. */
export async function startCityList({ admin }) {
  fillSelect(filters.elements.status, Object.entries(t.statusFilters));
  fillSelect(filters.elements.continent, Object.entries(CONTINENTS));
  filters.addEventListener("input", render);
  filters.addEventListener("submit", (event) => event.preventDefault());

  editable = admin && (await isAdminServer());
  document.body.classList.toggle("editable", editable);
  if (editable) {
    const { countries } = await loadData();
    customForm = setupCustomCityForm(document.getElementById("custom-city"), countries, {
      onAdded: async (name) => {
        await reload();
        showMessage(t.nowInQuiz(name), true);
      },
      onError: (text) => showMessage(text, false),
    });
  }
  await reload();
}
