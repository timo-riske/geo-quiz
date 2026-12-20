import { t } from "./i18n.js";

/**
 * The quiz screen, built fresh from the <template> for every game,
 * so listeners of an abandoned game can never fire again.
 */
export function createQuizScreen(container, template) {
  container.replaceChildren(template.content.cloneNode(true));
  const find = (name) => container.querySelector(`[data-part="${name}"]`);
  const parts = {
    progress: find("progress"),
    prompt: find("prompt"),
    stage: find("stage"),
    choices: find("choices"),
    feedback: find("feedback"),
    next: find("next"),
    confirm: find("confirm"),
    skip: find("skip"),
    quit: find("quit"),
  };

  return {
    parts,

    /** `scoreText`: "3 richtig", or what the mode counts instead (e.g. km). */
    setProgress(number, total, scoreText) {
      parts.progress.textContent = t.progress(number, total, scoreText);
    },

    setPrompt(text) {
      parts.prompt.textContent = text;
    },

    showFeedback(text, correct) {
      parts.feedback.textContent = text;
      parts.feedback.className = `feedback ${correct ? "is-correct" : "is-wrong"}`;
    },

    /** A neutral note in the feedback line (no right / wrong colour). */
    showHint(text) {
      parts.feedback.textContent = text;
      parts.feedback.className = "feedback hint";
    },

    clearFeedback() {
      parts.feedback.textContent = "";
      parts.feedback.className = "feedback";
    },

    waitForNext(label) {
      parts.next.textContent = label;
      parts.next.hidden = false;
      // after the current key press, so Enter in the answer field does not also press "Weiter"
      setTimeout(() => parts.next.focus());
      return new Promise((resolve) => {
        parts.next.addEventListener("click", () => {
          parts.next.hidden = true;
          resolve();
        }, { once: true });
      });
    },

    /**
     * Shows a disabled confirm button until `withdraw()`; `enable()` makes it pressable,
     * `clicked` resolves when it is pressed.
     */
    offerConfirm(label) {
      const controller = new AbortController();
      parts.confirm.textContent = label;
      parts.confirm.disabled = true;
      parts.confirm.hidden = false;
      const clicked = new Promise((resolve) => {
        parts.confirm.addEventListener("click", () => resolve(), { once: true, signal: controller.signal });
      });
      return {
        clicked,
        enable() {
          parts.confirm.disabled = false;
        },
        withdraw() {
          controller.abort();
          parts.confirm.hidden = true;
        },
      };
    },

    /** Shows "Überspringen" until `withdraw()`; `clicked` resolves when it is pressed. */
    offerSkip() {
      const controller = new AbortController();
      parts.skip.hidden = false;
      const clicked = new Promise((resolve) => {
        parts.skip.addEventListener("click", () => resolve(), { once: true, signal: controller.signal });
      });
      return {
        clicked,
        withdraw() {
          controller.abort();
          parts.skip.hidden = true;
        },
      };
    },

    onQuit(handler) {
      parts.quit.addEventListener("click", handler, { once: true });
    },
  };
}
