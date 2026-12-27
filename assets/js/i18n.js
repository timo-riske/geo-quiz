/*
 * German and English texts. The language is chosen in theme.js (it runs in <head> and sets <html lang>),
 * switching it reloads the page. The pages are written in German; in English the elements marked
 * with data-i18n get the text from PAGE_EN below (data-i18n-placeholder: the placeholder).
 * Country and city names come from the data ("nameEn", see localize in data.js).
 */
export const lang = document.documentElement.lang === "en" ? "en" : "de";

/** The value for the current language from { de, en }. */
export const pick = (byLanguage) => byLanguage[lang];

const locale = pick({ de: "de-DE", en: "en-US" });
export const formatNumber = (number) => number.toLocaleString(locale);

/** "country" -> "Country" (German terms are capitalised already). */
export const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const STRINGS = {
  de: {
    and: "und",
    next: "Weiter",
    toResult: "Zum Ergebnis",
    confirm: "Bestätigen",
    deviceBadge: (checks) => `Touch-Gerät erkannt – Pin oder Punkt zählt erst mit „Bestätigen“ (${checks})`,
    targetCity: (one) => `Bekannte Stadt → ${one} (schwerer)`,
    cities: "Städte",
    citySpread: (count, terms) => ` aus ${count} ${terms.manyDative} (1 Stadt pro ${terms.one} und Spiel)`,
    poolCount: (count, words, spread) => `${count} ${words}${spread} in der Auswahl`,
    minPopulation: (people) => (people ? `${formatNumber(people)} Einw.` : "alle Größen"),
    roundsAll: (count) => `alle (${count})`,
    loadError: (message) => `Daten konnten nicht geladen werden (${message}).`,
    resultScore: (score, total) => `${score} von ${total} richtig`,
    scoreRight: (score) => `${score} richtig`,
    progress: (number, total, score) => `Frage ${number} von ${total} · ${score}`,
    map: "Karte",
    wholeMap: "Ganze Karte",
    // typed answers
    typePlaceholder: (kind) => `${kind} eintippen …`,
    check: "Prüfen",
    giveUp: "Auflösen",
    unknownName: (text, kind) => `„${text}“ kenne ich nicht als ${kind} – versuch es nochmal.`,
    // outline mode
    mapCover: "Die Karte erscheint nach deiner Antwort",
    whichIsIt: (terms) => `${terms.whichOne} ist das?`,
    outlineFeedback: (right, chosen) => {
      if (chosen === right) return `Richtig! Das ist ${right}.`;
      if (!chosen) return `Das ist ${right}.`;
      return `Leider falsch – das ist nicht ${chosen}, sondern ${right}.`;
    },
    // map mode
    mapPrompts: {
      country: (country) => `Wo liegt ${country}?`,
      capital: (city, terms) => `${city} ist die ${terms.capital} von …?`,
      city: (city, terms) => `In welchem ${terms.one} liegt ${city}?`,
    },
    // `city` may be undefined; `wrong`: the country tapped instead, if wrong.
    // "Paris – Frankreich" avoids German grammar trouble with "in der Schweiz", "in den Niederlanden" …
    mapFeedback: (country, city, wrong) => {
      const solution = city ? ` ${city} – ${country}.` : "";
      if (!wrong) return city ? `Richtig!${solution}` : `Richtig, das war ${country}!`;
      return city ? `Leider falsch, das war ${wrong}.${solution}` : `Leider falsch: Das war ${wrong}, nicht ${country}.`;
    },
    // capital mode
    capitalPrompt: (country, terms) => `${country}: Wie heißt die ${terms.capital}?`,
    capitalGivenUp: (city, terms) => `Die ${terms.capital} ist ${city}.`,
    capitalExact: (city) => `Richtig, ${city}!`,
    capitalClose: (city) => `Richtig! Geschrieben wird es „${city}“.`,
    capitalWrong: (chosen, city, terms) => `Leider falsch – nicht ${chosen}, die ${terms.capital} ist ${city}.`,
    // type-all mode
    typeAllPrompt: (terms, region) => `Nenne alle ${terms.many}${region ? ` in ${region}` : ""}!`,
    typeAllProgress: (found, total, time) => `${found} von ${total} · ${time}`,
    typeAllFound: (name) => `✓ ${name}`,
    typeAllAlready: (name) => `${name} hast du schon.`,
    typeAllNotPart: (name, region) => `${name} gehört nicht dazu${region ? ` (nicht in ${region})` : ""}.`,
    typeAllMissing: (count, terms) => `Es fehlen ${count} ${count === 1 ? terms.one : terms.many} (rot markiert).`,
    typeAllComplete: (time) => `Alle gefunden – in ${time}!`,
    typeAllHeadline: (found, total, terms) => (found === total
      ? `Alle ${total} ${terms.many}!`
      : `${found} von ${total} ${terms.manyDative}`),
    typeAllSummary: (time, missing) => `Zeit: ${time}.${missing.length ? ` Gefehlt: ${missing.join(", ")}.` : ""}`,
    // city mode
    whereIs: (city) => `Wo liegt ${city}?`,
    underOneKm: "unter 1 km",
    dotRight: (city) => `Richtig, das ist ${city}!`,
    dotWrong: (chosen, city, km) => `Leider falsch, das war ${chosen} – ${city} liegt ${km} entfernt.`,
    pinResult: (city, km, hit) => `${city}: ${km} daneben${hit ? " – Treffer!" : "."}`,
    onCellBorder: (cells) => `auf der Grenze von ${cells}`,
    inCell: (cell) => `in ${cell}`,
    cellRight: (city, where) => `Richtig! ${city} liegt ${where}.`,
    cellWrong: (city, where, chosen) => `Leider falsch: ${city} liegt ${where}, nicht in ${chosen}.`,
    pinHint: "Tippe auf die Karte, verschiebe den Pin bei Bedarf und bestätige.",
    dotHint: "Tippe auf einen Punkt, wähle bei Bedarf einen anderen und bestätige.",
    cellHint: "Tippe auf ein Feld, wähle bei Bedarf ein anderes und bestätige.",
    countryHint: "Tippe auf die Karte, wähle bei Bedarf neu und bestätige.",
    quitConfirm: "Wirklich beenden?",
    kmTotal: (km, count) => `Zusammen ${km} daneben bei ${count === 1 ? "1 Stadt" : `${count} Städten`}.`,
    kmAverage: (km, hitKm) => `Im Schnitt ${km} daneben (Treffer: bis ${hitKm} km).`,
    kmScore: (km) => `im Schnitt ${km} daneben`,
    kmHeadline: (km) => `Im Schnitt ${km} daneben pro Stadt`,
    gridPickerLabel: "Raster für diese Stadt",
    gridSizes: { 4: "Grob", 6: "Mittel", 9: "Fein", 13: "Sehr fein" },
    gridChoice: (size, points) => `${size} · ${points} P.`,
    pointsGained: (points) => `+${points} Punkte`,
    pointsScore: (right, points) => `${right} richtig · ${points} ${points === 1 ? "Punkt" : "Punkte"}`,
    pointsHeadline: (right, total, points) => `${right} von ${total} richtig · ${points} ${points === 1 ? "Punkt" : "Punkte"}`,
    // cities.html, admin.html
    statusFilters: {
      all: "Alle", quiz: "Im Quiz", none: "Nicht im Quiz", capital: "Hauptstädte",
      known: "Bekannte Städte", extra: "Eigene Ergänzungen", excluded: "Ausgeschlossen",
    },
    statusLabels: {
      capital: "Hauptstadt", known: "Bekannte Stadt", extra: "Eigene Ergänzung",
      excluded: "Ausgeschlossen", none: "Nicht im Quiz",
    },
    add: "Hinzufügen",
    remove: "Entfernen",
    nowInQuiz: (name) => `${name} ist jetzt im Quiz.`,
    noLongerInQuiz: (name) => `${name} ist nicht mehr im Quiz.`,
    inCityExclude: "steht in CITY_EXCLUDE",
    notInNaturalEarth: (query) => `„${query}“ gibt es in Natural Earth nicht. `,
    addWithCoordinates: "Mit eigenen Koordinaten hinzufügen",
    placeCount: (count, max) => `${count} Orte${max ? ` (die ersten ${max} angezeigt, Suche eingrenzen)` : ""}`,
  },

  en: {
    and: "and",
    next: "Next",
    toResult: "See result",
    confirm: "Confirm",
    deviceBadge: (checks) => `Touch device detected – a pin or dot only counts after "Confirm" (${checks})`,
    targetCity: (one) => `Well-known city → ${one} (harder)`,
    cities: "cities",
    citySpread: (count, terms) => ` from ${count} ${terms.many} (1 city per ${terms.one} and game)`,
    poolCount: (count, words, spread) => `${count} ${words}${spread} selected`,
    minPopulation: (people) => (people ? `${formatNumber(people)} people` : "any size"),
    roundsAll: (count) => `all (${count})`,
    loadError: (message) => `Could not load the data (${message}).`,
    resultScore: (score, total) => `${score} of ${total} right`,
    scoreRight: (score) => `${score} right`,
    progress: (number, total, score) => `Question ${number} of ${total} · ${score}`,
    map: "Map",
    wholeMap: "Whole map",
    typePlaceholder: (kind) => `Type the ${kind} …`,
    check: "Check",
    giveUp: "Show answer",
    unknownName: (text, kind) => `I don't know "${text}" as a ${kind} – try again.`,
    mapCover: "The map appears after your answer",
    whichIsIt: (terms) => `${terms.whichOne} is this?`,
    outlineFeedback: (right, chosen) => {
      if (chosen === right) return `Right! This is ${right}.`;
      if (!chosen) return `This is ${right}.`;
      return `Wrong – this is not ${chosen}, it is ${right}.`;
    },
    mapPrompts: {
      country: (country) => `Where is ${country}?`,
      capital: (city, terms) => `${city} is the ${terms.capital} of …?`,
      city: (city, terms) => `Which ${terms.one} is ${city} in?`,
    },
    mapFeedback: (country, city, wrong) => {
      const solution = city ? ` ${city} – ${country}.` : "";
      if (!wrong) return city ? `Right!${solution}` : `Right, that was ${country}!`;
      return city ? `Wrong, that was ${wrong}.${solution}` : `Wrong: that was ${wrong}, not ${country}.`;
    },
    capitalPrompt: (country, terms) => `${country}: what is the ${terms.capital}?`,
    capitalGivenUp: (city, terms) => `The ${terms.capital} is ${city}.`,
    capitalExact: (city) => `Right, ${city}!`,
    capitalClose: (city) => `Right! It is spelled "${city}".`,
    capitalWrong: (chosen, city, terms) => `Wrong – not ${chosen}, the ${terms.capital} is ${city}.`,
    typeAllPrompt: (terms, region) => `Name all ${terms.many}${region ? ` in ${region}` : ""}!`,
    typeAllProgress: (found, total, time) => `${found} of ${total} · ${time}`,
    typeAllFound: (name) => `✓ ${name}`,
    typeAllAlready: (name) => `You already have ${name}.`,
    typeAllNotPart: (name, region) => `${name} is not part of this${region ? ` (not in ${region})` : ""}.`,
    typeAllMissing: (count, terms) => `${count} ${count === 1 ? terms.one : terms.many} missing (marked red).`,
    typeAllComplete: (time) => `All found – in ${time}!`,
    typeAllHeadline: (found, total, terms) => (found === total
      ? `All ${total} ${terms.many}!`
      : `${found} of ${total} ${terms.many}`),
    typeAllSummary: (time, missing) => `Time: ${time}.${missing.length ? ` Missing: ${missing.join(", ")}.` : ""}`,
    whereIs: (city) => `Where is ${city}?`,
    underOneKm: "under 1 km",
    dotRight: (city) => `Right, that is ${city}!`,
    dotWrong: (chosen, city, km) => `Wrong, that was ${chosen} – ${city} is ${km} away.`,
    pinResult: (city, km, hit) => `${city}: ${km} off${hit ? " – a hit!" : "."}`,
    onCellBorder: (cells) => `on the border of ${cells}`,
    inCell: (cell) => `in ${cell}`,
    cellRight: (city, where) => `Right! ${city} is ${where}.`,
    cellWrong: (city, where, chosen) => `Wrong: ${city} is ${where}, not in ${chosen}.`,
    pinHint: "Tap the map, move the pin if needed and confirm.",
    dotHint: "Tap a dot, choose another one if needed and confirm.",
    cellHint: "Tap a cell, choose another one if needed and confirm.",
    countryHint: "Tap the map, choose again if needed and confirm.",
    quitConfirm: "Really quit?",
    kmTotal: (km, count) => `${km} off in total for ${count === 1 ? "1 city" : `${count} cities`}.`,
    kmAverage: (km, hitKm) => `On average ${km} off (hit: up to ${hitKm} km).`,
    kmScore: (km) => `${km} off on average`,
    kmHeadline: (km) => `On average ${km} off per city`,
    gridPickerLabel: "Grid for this city",
    gridSizes: { 4: "Coarse", 6: "Medium", 9: "Fine", 13: "Very fine" },
    gridChoice: (size, points) => `${size} · ${points} pts`,
    pointsGained: (points) => `+${points} points`,
    pointsScore: (right, points) => `${right} right · ${points} ${points === 1 ? "point" : "points"}`,
    pointsHeadline: (right, total, points) => `${right} of ${total} right · ${points} ${points === 1 ? "point" : "points"}`,
    statusFilters: {
      all: "All", quiz: "In the quiz", none: "Not in the quiz", capital: "Capitals",
      known: "Well-known cities", extra: "Own additions", excluded: "Excluded",
    },
    statusLabels: {
      capital: "Capital", known: "Well-known city", extra: "Own addition",
      excluded: "Excluded", none: "Not in the quiz",
    },
    add: "Add",
    remove: "Remove",
    nowInQuiz: (name) => `${name} is now in the quiz.`,
    noLongerInQuiz: (name) => `${name} is no longer in the quiz.`,
    inCityExclude: "listed in CITY_EXCLUDE",
    notInNaturalEarth: (query) => `"${query}" is not in Natural Earth. `,
    addWithCoordinates: "Add with own coordinates",
    placeCount: (count, max) => `${count} places${max ? ` (the first ${max} shown, narrow the search)` : ""}`,
  },
};

export const t = STRINGS[lang];

// English text of the elements marked with data-i18n / data-i18n-placeholder in the HTML pages (may contain markup)
const PAGE_EN = {
  // index.html
  mapLabel: "Map",
  modesLegend: "What would you like to play?",
  modeOutline: '<strong>Recognise the outline</strong> <span data-term="whichOne">Which country</span> has this shape?',
  modeMap: '<strong>Find on the map</strong> Where is <span data-term="thisOne">this country</span>?',
  modeCapitals: '<strong>Type the <span data-term="capitals">capitals</span></strong> '
    + 'What is the <span data-term="capital">capital</span> <span data-term="ofThisOne">of this country</span>?',
  modeTypeAll: '<strong>Type them all</strong> How many <span data-term="many">countries</span> do you know?',
  modeCities: "<strong>Find cities</strong> Where is this city?",
  target: "Asked for",
  region: "Region",
  cityHelp: "Help",
  helpDots: "All cities as dots",
  helpPin: "Blank map: set a pin, the distance counts",
  helpGrid: "Grid: tap the right cell",
  pinScoring: "Scoring",
  scoreHits: "Count hits (up to 25 km)",
  scoreDistance: "Add up the distances (average per city)",
  grid: "Grid",
  grid4: "Coarse (4 columns)",
  grid6: "Medium (6 columns)",
  grid9: "Fine (9 columns)",
  grid13: "Very fine (13 columns)",
  gridVariable: "Variable: choose for each city (2–6 points)",
  minPopulation: "Cities from",
  thinOut: "Thin out North Rhine-Westphalia (leave out smaller cities close to larger ones)",
  keepCities: "Cities asked stay on the map as dots",
  hideBorders: 'Hide the borders between <span data-term="many">countries</span> (extra hard)',
  rounds: "Questions",
  allowSkip: "Skipping allowed (the question comes again at the end)",
  skipSmall: "Leave out small states",
  showSize: 'Hint at the size of the <span data-term="many">countries</span> (easier)',
  typeAnswer: "Type the names instead of choosing",
  hideMap: "Show the map only after the answer (harder)",
  keepFound: 'Found <span data-term="many">countries</span> stay marked',
  loadingMap: "Loading map …",
  play: "Let's go",
  pageLinks: '<a href="outlines.html">See all outlines</a> · <a href="outlines.html?map=ger">of the German states</a>'
    + ' · <a href="outlines.html?map=us">of the US states</a> · <a href="cities.html">See all cities</a>',
  done: "Done!",
  again: "Play again",
  menu: "Back to menu",
  skip: "Skip",
  quit: "Quit",
  confirm: "Confirm",
  next: "Next",
  // outlines.html
  outlinesTitle: "All outlines – Geo-Quiz",
  allOutlines: "All outlines",
  outlinesHint: '<a href="./">Back to the quiz</a> · To check which areas are easy to recognise.',
  showSizeShort: "Hint at size",
  // cities.html
  citiesTitle: "All cities – Geo-Quiz",
  allCities: "All cities",
  citiesHint: '<a href="./">Back to the quiz</a> · All places in Natural Earth with coordinates (decimal degrees, WGS 84).'
    + " Population: for German cities the official number of the city itself (31.12.2025, <code>data/populations.json</code>),"
    + " otherwise Natural Earth (mostly the whole metro area).",
  // admin.html
  adminTitle: "Edit cities – Geo-Quiz",
  editCities: "Edit cities",
  adminHint: '"Add" puts a city into the quiz as a well-known city, "Remove" takes own additions out again.'
    + " Saved in <code>data/extra_cities.json</code>, the data is rebuilt right away.",
  adminNeedsServer: "Editing only works through the admin server: start <code>py tools/geo_quiz_admin_server.py</code>"
    + ' and open <a href="http://localhost:8001/">http://localhost:8001/</a>.',
  customCity: "City with own coordinates:",
  name: "Name",
  country: "Country",
  latitude: "Latitude (lat)",
  longitude: "Longitude (lon)",
  add: "Add",
  examplePlaceholder: "e.g. Cologne",
  search: "Search",
  searchPlaceholder: "e.g. Venice",
  status: "Status",
  city: "City",
  population: "Population",
};

function translatePage(root) {
  for (const element of root.querySelectorAll("[data-i18n]")) {
    const text = PAGE_EN[element.dataset.i18n];
    if (text === undefined) console.warn(`i18n: no English text for "${element.dataset.i18n}"`);
    else element.innerHTML = text;
  }
  for (const element of root.querySelectorAll("[data-i18n-placeholder]")) {
    element.placeholder = PAGE_EN[element.dataset.i18nPlaceholder] ?? element.placeholder;
  }
}

if (lang === "en") {
  translatePage(document);
  // the quiz screen is built from a <template> later
  for (const template of document.querySelectorAll("template")) translatePage(template.content);
}
// theme.js hides an English page until it is translated, so no German flashes up
document.documentElement.classList.remove("translating");
