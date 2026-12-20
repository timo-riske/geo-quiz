import { askChoice } from "./choices.js";
import { MAPS, countriesOf } from "./data.js";
import { t } from "./i18n.js";
import { createNameMatcher } from "./name-matcher.js";
import { createOutline } from "./outline.js";
import { pickOthers, shuffle } from "./random.js";
import { askTyped, markTyped } from "./typed-answer.js";
import { createWorldMap } from "./world-map.js";

const WRONG_OPTIONS = 3;

/**
 * Mode "Umriss": show an outline, pick the right name; the map reveals where it is.
 * With `settings.hideMap`, the map is covered until the answer is given,
 * so the outline cannot be compared with the map.
 * With `settings.showSize`, outlines hint at the size of the country (easier).
 * With `settings.typeAnswer`, the name is typed instead of picked from four.
 */
export function createOutlineMode(data, settings, screen) {
  const outlineBox = document.createElement("div");
  outlineBox.className = "outline-box";
  const map = createWorldMap(data, { view: settings.continent });
  const mapBox = document.createElement("div");
  mapBox.className = "map-box";
  mapBox.dataset.coverText = t.mapCover;
  mapBox.append(map.element);
  screen.parts.stage.classList.add("stage-outline");
  screen.parts.stage.append(outlineBox, mapBox);
  // only quiz countries: typing a neighbour of a German state is not an answer
  const findByName = createNameMatcher(countriesOf(data));
  const { terms, sizeCurve } = MAPS[settings.map];

  // four buttons: the right one and three wrong ones from the same continent
  function chooseName(country) {
    const others = pickOthers(countriesOf(data, country.continent), country, WRONG_OPTIONS);
    return askChoice(screen.parts.choices, shuffle([country, ...others]), country, (c) => c.name);
  }

  // text field; a name matching several countries counts only if one of them is right
  function typeName(country) {
    return askTyped(screen.parts.choices, terms.one, (text) => {
      const matches = findByName(text);
      if (matches.includes(country)) return country;
      return matches.length === 1 ? matches[0] : null;
    });
  }

  async function ask({ country }) {
    screen.setPrompt(t.whichIsIt(terms));
    screen.clearFeedback();
    map.clearMarks();
    mapBox.classList.toggle("is-covered", settings.hideMap);
    outlineBox.replaceChildren(createOutline(country, { showSize: settings.showSize, sizeCurve }));

    const chosen = settings.typeAnswer ? await typeName(country) : await chooseName(country);

    const correct = chosen === country;
    if (settings.typeAnswer) markTyped(screen.parts.choices, correct);
    mapBox.classList.remove("is-covered");
    map.mark(country.id, "correct");
    if (chosen && !correct) map.mark(chosen.id, "wrong");
    screen.showFeedback(t.outlineFeedback(country.name, chosen?.name), correct);
    return correct;
  }

  // wait until the player has looked at the map
  function afterAnswer(isLast) {
    return screen.waitForNext(isLast ? t.toResult : t.next);
  }

  // the buttons or text field of the skipped question go away; ask() of the next question starts afresh
  function skip() {
    screen.parts.choices.replaceChildren();
  }

  return { ask, afterAnswer, skip };
}
