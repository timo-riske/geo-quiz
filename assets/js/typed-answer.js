import { t } from "./i18n.js";

/**
 * Text field for typing a country name (`kind`: "Land", "Bundesland").
 * `recognise(text)` returns a country or null. Unknown input is not counted
 * as an answer (typos are not punished), the player simply tries again.
 * Resolves with the recognised country, or null if the player gives up.
 */
export function askTyped(container, kind, recognise) {
  const form = document.createElement("form");
  form.className = "typed-answer";
  form.innerHTML = `
    <input type="text" name="answer" autocomplete="off"
           autocapitalize="words" spellcheck="false" aria-label="Name">
    <button type="submit" class="primary"></button>
    <button type="button" data-action="give-up"></button>
    <p class="typed-hint" aria-live="polite"></p>`;
  form.elements.answer.placeholder = t.typePlaceholder(kind);
  form.querySelector("[type=submit]").textContent = t.check;
  form.querySelector("[data-action=give-up]").textContent = t.giveUp;
  const input = form.elements.answer;
  const hint = form.querySelector(".typed-hint");
  container.replaceChildren(form);
  input.focus();

  return new Promise((resolve) => {
    function finish(country) {
      for (const element of form.elements) element.disabled = true;
      hint.textContent = "";
      resolve(country);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const country = recognise(text);
      if (country) {
        finish(country);
      } else {
        hint.textContent = t.unknownName(text, kind);
        input.select();
      }
    });
    form.querySelector("[data-action=give-up]").addEventListener("click", () => finish(null));
  });
}

/** Colours the text field after the answer. */
export function markTyped(container, correct) {
  container.querySelector(".typed-answer input")?.classList.add(correct ? "is-correct" : "is-wrong");
}
