import { MAPS, countriesOf } from "./data.js";
import { usesTouch } from "./device.js";
import { t } from "./i18n.js";
import { createNameMatcher, matchName } from "./name-matcher.js";
import { askTyped, markTyped } from "./typed-answer.js";
import { createWorldMap } from "./world-map.js";

/**
 * Mode "Hauptstädte": a country is named and marked on the map, type its capital.
 * As with typing countries, only known names count as an answer: the capital (small spelling
 * mistakes are forgiven) or another city of the map (wrong); for anything else the player tries again.
 * Afterwards the capital is shown in the country, a wrong city as well.
 */
export function createCapitalMode(data, settings, screen) {
  const countries = countriesOf(data, settings.continent);
  // tiny countries get a round marker, shown only while asked (see style.css), so they can be seen
  const map = createWorldMap(data, {
    view: settings.continent,
    markers: countries,
    className: "capital-quiz",
    zoomable: usesTouch(),
  });
  screen.parts.stage.classList.add("stage-map");
  screen.parts.stage.append(map.element);
  const { terms } = MAPS[settings.map];
  const findCity = createNameMatcher(data.cities);

  // { chosen, match } for the capital or another known city, null for unknown text (try again)
  function recognise(text, city) {
    const match = matchName(text, [city.name, ...(city.aliases ?? [])]);
    if (match) return { chosen: city, match };
    const [chosen] = findCity(text);
    return chosen ? { chosen, match: null } : null;
  }

  async function ask({ country, city }) {
    screen.setPrompt(t.capitalPrompt(country.name, terms));
    screen.clearFeedback();
    map.clearMarks();
    map.mark(country.id, "asked");

    // null if the player gives up ("Auflösen")
    const answer = await askTyped(screen.parts.choices, terms.capital, (text) => recognise(text, city));
    const correct = Boolean(answer?.match);
    markTyped(screen.parts.choices, correct);
    map.mark(country.id, correct ? "correct" : "wrong");
    const wrongCity = answer && !correct ? answer.chosen : null;
    // both names point away from each other, so they stay readable
    map.showCity(city, "correct-city", wrongCity);
    if (wrongCity) map.showCity(wrongCity, "wrong-city", city);
    screen.showFeedback(feedbackText(city, answer, terms), correct);
    return correct;
  }

  // wait until the player has seen where the capital is
  function afterAnswer(isLast) {
    return screen.waitForNext(isLast ? t.toResult : t.next);
  }

  function skip() {
    screen.parts.choices.replaceChildren();
  }

  return { ask, afterAnswer, skip };
}

function feedbackText(city, answer, terms) {
  if (!answer) return t.capitalGivenUp(city.name, terms);
  if (answer.match === "exact") return t.capitalExact(city.name);
  if (answer.match === "close") return t.capitalClose(city.name);
  return t.capitalWrong(answer.chosen.name, city.name, terms);
}
