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
 * On touch devices a tap only chooses a country (another one can be tapped); it counts when
 * "Bestätigen" is pressed, so a slip of the finger does not count as an answer.
 */
export function createMapMode(data, settings, screen) {
  let answer = null;
  const confirmTaps = usesTouch();
  let draft = null; // { id, confirm } while a chosen country waits to be confirmed
  const map = createWorldMap(data, {
    view: settings.continent,
    selectable: countriesOf(data, settings.continent),
    onSelect: (id) => (draft ? chooseDraft(id) : answer?.(id)),
    zoomable: usesTouch(),
  });
  screen.parts.stage.classList.add("stage-map");
  screen.parts.stage.append(map.element);
  // question text per target, with the words of the map (see MAPS in data.js)
  const prompt = t.mapPrompts[settings.target];
  const { terms } = MAPS[settings.map];

  function chooseDraft(id) {
    map.selectCountry(id);
    draft.id = id;
    draft.confirm.enable();
  }

  function endDraft() {
    draft?.confirm.withdraw();
    draft = null;
    map.selectCountry(null);
  }

  function startDraft() {
    const confirm = screen.offerConfirm(t.confirm);
    draft = { id: null, confirm };
    // the previous answer stays readable; the hint only on the first question
    if (!screen.showsResult()) screen.showHint(t.countryHint);
    confirm.clicked.then(() => {
      const { id } = draft;
      endDraft();
      answer?.(id);
    });
  }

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
      if (confirmTaps) startDraft();
    });
  }

  // no "Weiter" button; after the last question the answer stays visible for a moment
  function afterAnswer(isLast) {
    return isLast ? delay(FADE_MS) : Promise.resolve();
  }

  function skip() {
    answer = null;
    endDraft();
  }

  return { ask, afterAnswer, skip };
}
