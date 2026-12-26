import { lang, pick } from "./i18n.js";
import { shuffle } from "./random.js";

export const CONTINENTS = pick({
  de: {
    World: "Ganze Welt",
    Europe: "Europa",
    Africa: "Afrika",
    Asia: "Asien",
    "North America": "Nordamerika",
    "South America": "Südamerika",
    Oceania: "Ozeanien",
  },
  en: {
    World: "Whole world",
    Europe: "Europe",
    Africa: "Africa",
    Asia: "Asia",
    "North America": "North America",
    "South America": "South America",
    Oceania: "Oceania",
  },
});

// Key of the view showing the whole map (also in tools/map_projection.py)
export const WHOLE_MAP = "World";

/**
 * The maps that can be played. On the maps of states, the states take
 * the place of the countries; `terms` are the words used for them
 * (whichOne / thisOne / ofThisOne for the grammatical gender: "Welches Land", "Welcher Bundesstaat"),
 * `label` and `terms` in the language of the page (see i18n.js).
 * `findCities`: the mode "Städte finden" is offered (needs kmPerUnit in the data, see tools/states.py).
 * `thinOut`: what the option "ausdünnen" of "Städte finden" does: in `states`, a city under `below` people
 *   is left out if it lies less than `km` from a larger city that stays (see thinOut()).
 * `sizeCurve` adjusts the "show size" option to the areas on the map (see outline-size.js).
 */
export const MAPS = {
  world: {
    label: pick({ de: "Welt", en: "World" }),
    file: "countries.json",
    continents: true,
    terms: pick({
      de: {
        one: "Land",
        whichOne: "Welches Land",
        thisOne: "dieses Land",
        ofThisOne: "dieses Landes",
        many: "Länder",
        manyDative: "Ländern",
        capital: "Hauptstadt",
        capitals: "Hauptstädte",
      },
      en: {
        one: "country",
        whichOne: "Which country",
        thisOne: "this country",
        ofThisOne: "of this country",
        many: "countries",
        capital: "capital",
        capitals: "capitals",
      },
    }),
  },
  germany: {
    label: pick({ de: "Deutschland (Bundesländer)", en: "Germany (states)" }),
    file: "germany.json",
    continents: false,
    terms: pick({
      de: {
        one: "Bundesland",
        whichOne: "Welches Bundesland",
        thisOne: "dieses Bundesland",
        ofThisOne: "dieses Bundeslandes",
        many: "Bundesländer",
        manyDative: "Bundesländern",
        capital: "Landeshauptstadt",
        capitals: "Landeshauptstädte",
      },
      en: {
        one: "state",
        whichOne: "Which state",
        thisOne: "this state",
        ofThisOne: "of this state",
        many: "states",
        capital: "state capital",
        capitals: "state capitals",
      },
    }),
    sizeCurve: { center: 3.9, steepness: 0.35 },
    findCities: true,
    // NRW is full of cities 10 km apart (Ruhr area, around Cologne); the large ones always stay
    thinOut: { states: ["DE-NW"], below: 100000, km: 15 },
  },
  usa: {
    label: pick({ de: "USA (Bundesstaaten)", en: "USA (states)" }),
    file: "usa.json",
    continents: false,
    terms: pick({
      de: {
        one: "Bundesstaat",
        whichOne: "Welcher Bundesstaat",
        thisOne: "dieser Bundesstaat",
        ofThisOne: "dieses Bundesstaats",
        many: "Bundesstaaten",
        manyDative: "Bundesstaaten",
        capital: "Hauptstadt",
        capitals: "Hauptstädte",
      },
      en: {
        one: "state",
        whichOne: "Which state",
        thisOne: "this state",
        ofThisOne: "of this state",
        many: "states",
        capital: "capital",
        capitals: "capitals",
      },
    }),
    sizeCurve: { center: 4.9, steepness: 0.4 },
  },
};

// ?map=… in the address (index.html, outlines.html): short name -> key of MAPS; the keys work too
const MAP_PARAMS = { world: "world", ger: "germany", us: "usa" };

/** The key of MAPS named by `?map=` in the address, or null (none or unknown). */
export function mapFromAddress() {
  const value = new URLSearchParams(location.search).get("map")?.toLowerCase();
  if (!value) return null;
  return MAP_PARAMS[value] ?? (value in MAPS ? value : null);
}

/** The short name for `?map=` of a key of MAPS. */
export function mapParam(key) {
  return Object.keys(MAP_PARAMS).find((param) => MAP_PARAMS[param] === key) ?? key;
}

// Countries below this area (km²) count as small states
const SMALL_STATE_AREA = 10000;

// Steps of the slider "Städte ab" (people) in "Städte finden"; 0 = all cities
export const MIN_POPULATION_STEPS = [0, 50000, 75000, 100000, 150000, 200000, 300000, 500000];

async function fetchJson(url) {
  // "no-cache": the local server rebuilds the data while the app is open
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * In English, countries and cities are shown with their English name ("nameEn" in the data, only where
 * it differs); the German one is still accepted when a name is typed.
 */
function localize(places) {
  if (lang !== "en") return places;
  // the order stays (the map draws the countries in it): lists sort with byName
  return places.map((place) => (place.nameEn
    ? { ...place, name: place.nameEn, aliases: [place.name, ...(place.aliases ?? [])] }
    : place));
}

/** Sort order for lists of countries or cities (the data is sorted by the German name). */
export function byName(a, b) {
  return a.name.localeCompare(b.name, lang);
}

/** Countries, cities and views of a map (a key of MAPS), names in the language of the page. */
export async function loadData(map = "world") {
  const data = await fetchJson(`assets/data/${MAPS[map].file}`);
  return { ...data, countries: localize(data.countries), cities: localize(data.cities) };
}

/** All Natural Earth places with their quiz status (for cities.html). */
export function loadPlaces() {
  return fetchJson("assets/data/places.json");
}

/** All quiz countries of a continent (WHOLE_MAP = all; states have no continent). */
export function countriesOf(data, continent = WHOLE_MAP) {
  return data.countries.filter(
    (country) => country.quiz && (continent === WHOLE_MAP || country.continent === continent),
  );
}

export function findCountry(data, id) {
  return data.countries.find((country) => country.id === id);
}

/**
 * What a game asks for: the map mode for a country, capital or city (each answered with a country),
 * the mode "Hauptstädte" for capitals, the mode "Städte finden" for all cities.
 */
export function questionTarget(settings) {
  if (settings.mode === "cities") return "allCities";
  if (settings.mode === "capitals") return "capital";
  return settings.mode === "map" ? settings.target : "country";
}

/**
 * All possible questions of a game, each { country } or { country, city }:
 * a country, its capital, or another well-known city in it.
 */
export function questionPool(data, settings) {
  const countries = countriesOf(data, settings.continent).filter(
    (country) => !settings.skipSmall || country.area >= SMALL_STATE_AREA,
  );
  const target = questionTarget(settings);
  if (target === "country") return countries.map((country) => ({ country }));

  const byId = new Map(countries.map((country) => [country.id, country]));
  const cities = data.cities.filter((city) => byId.has(city.country));
  const asked = {
    capital: () => cities.filter((city) => city.capital),
    city: () => citiesOrCapitals(cities),
    allCities: () => thinOut(data, settings, cities.filter((city) => (city.population ?? Infinity) >= settings.minPopulation)),
  }[target]();
  return asked.map((city) => ({ country: byId.get(city.country), city }));
}

/**
 * With the option "ausdünnen": the cities of a crowded map region (MAPS[…].thinOut), largest first;
 * a smaller city is left out if a city already kept lies closer than `km`. Always the same choice.
 * Runs after the size filter, so a city left out by the slider does not push others out.
 */
function thinOut(data, settings, cities) {
  const rule = MAPS[settings.map].thinOut;
  if (!settings.thinOut || !rule) return cities;
  const kept = [];
  const bySize = [...cities].sort((a, b) => (b.population ?? Infinity) - (a.population ?? Infinity));
  for (const city of bySize) {
    const crowded = rule.states.includes(city.country) && city.population < rule.below
      && kept.some((other) => Math.hypot(other.x - city.x, other.y - city.y) * data.kmPerUnit < rule.km);
    if (!crowded) kept.push(city);
  }
  const keep = new Set(kept);
  return cities.filter((city) => keep.has(city));
}

/**
 * The well-known cities; a country without one is asked with its capital instead,
 * so every country can come up in "Bekannte Stadt → Land".
 */
function citiesOrCapitals(cities) {
  const withCity = new Set(cities.filter((city) => !city.capital).map((city) => city.country));
  return cities.filter((city) => !city.capital || !withCity.has(city.country));
}

/**
 * The questions of one game: random, at most one per country
 * (otherwise "Bekannte Stadt" in Europe would mostly ask for German cities).
 * With `onePerCountry` false (finding cities) every question may come up.
 */
export function pickQuestions(pool, count, onePerCountry = true) {
  const seen = new Set();
  return shuffle(pool)
    .filter(({ country }) => {
      if (!onePerCountry) return true;
      if (seen.has(country.id)) return false;
      seen.add(country.id);
      return true;
    })
    .slice(0, count);
}

/**
 * Like pickQuestions for "Städte finden" (every city may come up), but with few cities per group
 * (`groupOf(city)`, e.g. the grid cell): at most `startLimit` per group, or the smallest limit above it
 * that still gives `count` questions. Random within these limits.
 */
export function pickSpreadQuestions(pool, count, groupOf, startLimit) {
  const wanted = Math.min(count, pool.length);
  const sizes = new Map();
  for (const { city } of pool) sizes.set(groupOf(city), (sizes.get(groupOf(city)) ?? 0) + 1);
  // terminates: with the size of the largest group as limit, every city fits
  let limit = startLimit;
  const fits = () => [...sizes.values()].reduce((sum, size) => sum + Math.min(size, limit), 0) >= wanted;
  while (!fits()) limit++;

  const taken = new Map();
  const picked = [];
  for (const question of shuffle(pool)) {
    const group = groupOf(question.city);
    if ((taken.get(group) ?? 0) >= limit) continue;
    taken.set(group, (taken.get(group) ?? 0) + 1);
    picked.push(question);
    if (picked.length === wanted) break;
  }
  return picked;
}

/** Number of countries the questions are spread over (= most questions per game). */
export function countryCount(pool) {
  return new Set(pool.map(({ country }) => country.id)).size;
}
