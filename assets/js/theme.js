// Light or dark design, and the language (German or English). "Auto" follows the system setting;
// both choices are kept in localStorage. A classic script loaded in <head> (not a module like the rest),
// so the colours are right before the page is drawn and nothing flashes white.
// It also sets <html lang>, which i18n.js reads; switching the language reloads the page.
// The language: ?lang=en / ?lang=de in the address (kept for the next visits), else the last choice, else German.
(function () {
  const STORAGE_KEY = "geo-quiz-theme";
  const LANG_KEY = "geo-quiz-lang";
  const LANGUAGES = ["de", "en"];
  const requested = new URLSearchParams(location.search).get("lang");
  if (LANGUAGES.includes(requested)) localStorage.setItem(LANG_KEY, requested);
  const stored = localStorage.getItem(LANG_KEY);
  const lang = LANGUAGES.includes(stored) ? stored : "de";
  document.documentElement.lang = lang;
  // the pages are written in German: hidden until i18n.js has translated them (style.css)
  if (lang === "en") document.documentElement.classList.add("translating");
  // in case the modules fail to load: better German than a blank page
  window.addEventListener("load", () => document.documentElement.classList.remove("translating"));

  const TEXT = {
    de: {
      labels: { auto: "Design: Auto", light: "Design: Hell", dark: "Design: Dunkel" },
      title: "Hell, dunkel oder wie im System eingestellt",
      switchLanguage: "English",
    },
    en: {
      labels: { auto: "Theme: auto", light: "Theme: light", dark: "Theme: dark" },
      title: "Light, dark or as set in the system",
      switchLanguage: "Deutsch",
    },
  }[lang];
  const ORDER = Object.keys(TEXT.labels);
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  let choice = ORDER.includes(localStorage.getItem(STORAGE_KEY)) ? localStorage.getItem(STORAGE_KEY) : "auto";
  let button = null;

  function apply() {
    const dark = choice === "dark" || (choice === "auto" && systemDark.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (button) button.textContent = TEXT.labels[choice];
  }

  function next() {
    choice = ORDER[(ORDER.indexOf(choice) + 1) % ORDER.length];
    localStorage.setItem(STORAGE_KEY, choice);
    apply();
  }

  function switchLanguage() {
    const other = lang === "de" ? "en" : "de";
    localStorage.setItem(LANG_KEY, other);
    // a ?lang= in the address would win over the choice, so it changes too
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) url.searchParams.set("lang", other);
    location.href = url.href;
  }

  function createButton(className, text, onClick) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = `small ${className}`;
    element.textContent = text;
    element.addEventListener("click", onClick);
    return element;
  }

  systemDark.addEventListener("change", apply);
  apply();

  document.addEventListener("DOMContentLoaded", () => {
    const toggles = document.createElement("div");
    toggles.className = "page-toggles";
    const language = createButton("lang-toggle", TEXT.switchLanguage, switchLanguage);
    language.lang = lang === "de" ? "en" : "de";
    button = createButton("theme-toggle", "", next);
    button.title = TEXT.title;
    toggles.append(language, button);
    document.body.append(toggles);
    apply();
  });
})();
