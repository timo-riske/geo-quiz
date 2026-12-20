import { MAPS, countriesOf, findCountry } from "./data.js";
import { usesTouch } from "./device.js";
import { t } from "./i18n.js";
import { FADE_MS, createWorldMap } from "./world-map.js";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


/**
 * Mode "Karte": a country, a capital or a city is given, tap the country on the map.
 * Goes on by itself; the previous answer fades out while the next question is shown.
 * With `settings.keepFound`, correctly found countries stay marked and can no longer be clicked
 * (every country is asked at most once, so it is never the answer again).
 */
export function createMapMode(data, settings, screen) {
  let answer = null;
  const map = createWorldMap(data, {
    view: settings.continent,
    selectable: countriesOf(data, settings.continent),
    onSelect: (id) => answer?.(id),
    zoomable: usesTouch(),
  });
  screen.parts.stage.classList.add("stage-map");
  screen.parts.stage.append(map.element);
  // question text per target, with the words of the map (see MAPS in data.js)
  const prompt = t.mapPrompts[settings.target];
  const { terms } = MAPS[settings.map];

  function ask(question) {
    const { country, city } = question;
    screen.setPrompt(prompt((city ?? country).name, terms));
    map.fadeMarks();

    return new Promise((resolve) => {
      answer = (id) => {
        answer = null;
        const correct = id === country.id;
        map.mark(country.id, "correct");
        if (correct && settings.keepFound) {
          map.mark(country.id, "found");
          map.lock(country.id);
        }
        if (!correct) map.mark(id, "wrong");
        if (city) map.showCity(city);
        const wrong = correct ? null : findCountry(data, id).name;
        screen.showFeedback(t.mapFeedback(country.name, city?.name, wrong), correct);
        resolve(correct);
      };
    });
  }

  // no "Weiter" button; after the last question the answer stays visible for a moment
  function afterAnswer(isLast) {
    return isLast ? delay(FADE_MS) : Promise.resolve();
  }

  function skip() {
    answer = null;
  }

  return { ask, afterAnswer, skip };
}
