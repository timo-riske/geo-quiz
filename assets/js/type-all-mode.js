import { CONTINENTS, MAPS, WHOLE_MAP, countriesOf, questionPool } from "./data.js";
import { usesTouch } from "./device.js";
import { t } from "./i18n.js";
import { matchName, nameKeys } from "./name-matcher.js";
import { createWorldMap } from "./world-map.js";

/**
 * Mode "Alle eintippen": type all countries (or states) of the map or continent, in any order.
 * A name counts as soon as it is in the text field (German or English, see "aliases" in the data);
 * it turns green on the map and the field is emptied ("Niger" counts before "Nigeria" can be typed;
 * then only Nigeria is left). Abbreviations ("MI", "Ala.", "NRW") would cut off longer names
 * ("Minnesota", "Alaska"), so they count only with Enter, which also forgives small spelling mistakes (matchName). "Auflösen" shows the missing ones in red.
 * Resolves like runGame: { score, total, headline, summary }.
 */
export async function runTypeAll(data, settings, screen) {
  const pool = questionPool(data, settings).map(({ country }) => country);
  const total = pool.length;
  const { terms } = MAPS[settings.map];
  const region = settings.continent === WHOLE_MAP ? null : CONTINENTS[settings.continent];
  const inPool = new Set(pool);
  // the other quiz countries of the map: typing one of them gets "gehört nicht dazu", not "unknown"
  const others = countriesOf(data).filter((country) => !inPool.has(country));

  const map = createWorldMap(data, {
    view: settings.continent,
    markers: pool, // tiny countries get a round marker, shown once found or missed (style.css)
    className: "type-all-quiz",
    zoomable: usesTouch(),
  });
  screen.parts.stage.classList.add("stage-map");
  screen.parts.stage.append(map.element);
  screen.setPrompt(t.typeAllPrompt(terms, region));
  screen.clearFeedback();
  const names = showNamesOnHover(map.element, screen.parts.stage); // id -> name of the countries found or missed

  const countries = [...pool, ...others];
  const keysOf = new Map(countries.map((country) => [country, namesOf(country).flatMap(nameKeys)]));
  // recognised while typing: no abbreviations
  const fullKeysOf = new Map(countries.map((country) => [
    country, namesOf(country).filter((name) => !isAbbreviation(name)).flatMap(nameKeys),
  ]));
  const found = new Set();
  const started = Date.now();
  const elapsed = () => formatTime(Date.now() - started);

  const showProgress = () => {
    screen.parts.progress.textContent = t.typeAllProgress(found.size, total, elapsed());
  };
  showProgress();
  const timer = setInterval(() => {
    // stops by itself once the game is quit and the screen replaced
    if (!screen.parts.progress.isConnected) clearInterval(timer);
    else showProgress();
  }, 1000);

  const { form, input, hint } = createField(screen.parts.choices, terms);

  /** Countries one of whose names is exactly `key` (`keys`: keysOf or fullKeysOf). */
  const exactly = (list, key, keys = keysOf) => list.filter((country) => keys.get(country).includes(key));

  /** True if `key` is the start of the full name of a missing country. */
  const startsMissingName = (key) => pool.some((country) => !found.has(country)
    && fullKeysOf.get(country).some((name) => name.startsWith(key)));

  return new Promise((resolve) => {
    function accept(country) {
      found.add(country);
      map.mark(country.id, "found");
      map.mark(country.id, "correct");
      map.fadeMarks(); // flashes dark green, then stays light green
      names.set(country.id, country.name);
      input.value = "";
      hint.textContent = "";
      showProgress();
      screen.showFeedback(t.typeAllFound(country.name), true);
      if (found.size === total) finish(false);
    }

    /** Empties the field with a note (a country found already, or not part of this game). */
    function reject(text) {
      input.value = "";
      hint.textContent = text;
    }

    // while typing: only exact full names
    function check() {
      const key = nameKeys(input.value.trim())[0];
      if (!key) return;
      const [missing] = exactly(pool, key, fullKeysOf).filter((country) => !found.has(country));
      if (missing) {
        accept(missing);
        return;
      }
      hint.textContent = "";
      // "Niger" found already, "Nigeria" still missing: keep typing
      if (startsMissingName(key)) return;
      const [done] = exactly(pool, key, fullKeysOf);
      if (done) {
        reject(t.typeAllAlready(done.name));
        return;
      }
      const [other] = exactly(others, key, fullKeysOf);
      if (other) reject(t.typeAllNotPart(other.name, region));
    }

    // Enter: also abbreviations and names with a small spelling mistake
    function submit() {
      const text = input.value.trim();
      const key = nameKeys(text)[0];
      if (!key) return;
      const exact = exactly(pool, key);
      const close = exact.length ? exact : pool.filter((country) => matchName(text, namesOf(country)));
      const missing = close.filter((country) => !found.has(country));
      if (missing.length === 1) accept(missing[0]);
      else if (missing.length > 1) hint.textContent = t.unknownName(text, terms.one);
      else if (close.length) reject(t.typeAllAlready(close[0].name));
      else if (exactly(others, key).length) reject(t.typeAllNotPart(exactly(others, key)[0].name, region));
      else {
        hint.textContent = t.unknownName(text, terms.one);
        input.select();
      }
    }

    async function finish(gaveUp) {
      clearInterval(timer);
      const time = elapsed();
      showProgress();
      for (const element of form.elements) element.disabled = true;
      hint.textContent = "";
      const missing = pool.filter((country) => !found.has(country));
      for (const country of missing) {
        map.mark(country.id, "wrong");
        names.set(country.id, country.name);
      }
      if (gaveUp) screen.showFeedback(t.typeAllMissing(missing.length, terms), false);
      else screen.showFeedback(t.typeAllComplete(time), true);
      await screen.waitForNext(t.toResult);
      resolve({
        score: found.size,
        total,
        headline: t.typeAllHeadline(found.size, total, terms),
        summary: t.typeAllSummary(time, missing.map((country) => country.name).sort((a, b) => a.localeCompare(b))),
      });
    }

    input.addEventListener("input", check);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submit();
    });
    form.querySelector("[data-action=give-up]").addEventListener("click", () => finish(true));
  });
}

// how long the name stays after a tap (touch devices have no hover)
const TAP_NAME_MS = 2000;

/**
 * A label with the country name next to the mouse, over the countries in the returned Map (id -> name);
 * on touch devices a tap shows it for TAP_NAME_MS. The label goes into `container`.
 */
function showNamesOnHover(mapElement, container) {
  const names = new Map();
  const label = document.createElement("div");
  label.className = "map-name";
  label.hidden = true;
  container.append(label);
  let hideTimer = null;

  function show(event) {
    const name = names.get(event.target.closest?.("[data-id]")?.dataset.id);
    label.hidden = !name;
    if (!name) return false;
    label.textContent = name;
    label.style.left = `${event.clientX}px`;
    label.style.top = `${event.clientY}px`;
    return true;
  }

  mapElement.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") show(event);
  });
  mapElement.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") label.hidden = true;
  });
  // a tap (a zoom gesture is no click, see map-zoom.js)
  mapElement.addEventListener("click", (event) => {
    if (event.pointerType === "mouse") return;
    clearTimeout(hideTimer);
    if (show(event)) hideTimer = setTimeout(() => { label.hidden = true; }, TAP_NAME_MS);
  });
  return names;
}

/** The text field with "Auflösen" and a line for notes. */
function createField(container, terms) {
  const form = document.createElement("form");
  form.className = "typed-answer";
  form.innerHTML = `
    <input type="text" name="answer" autocomplete="off"
           autocapitalize="words" spellcheck="false" aria-label="Name" enterkeyhint="done">
    <button type="button" data-action="give-up"></button>
    <p class="typed-hint" aria-live="polite"></p>`;
  form.elements.answer.placeholder = t.typePlaceholder(terms.one);
  form.querySelector("[data-action=give-up]").textContent = t.giveUp;
  container.replaceChildren(form);
  const input = form.elements.answer;
  input.focus();
  return { form, input, hint: form.querySelector(".typed-hint") };
}

const namesOf = (country) => [country.name, ...(country.aliases ?? [])];

/** "MI", "NRW", "Ala.", "Marshall Is.": only counted with Enter. */
const isAbbreviation = (name) => name.endsWith(".") || nameKeys(name)[0].length <= 3;

/** 125000 -> "2:05" */
function formatTime(ms) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
