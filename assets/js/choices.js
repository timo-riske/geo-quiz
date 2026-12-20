/**
 * Shows one button per option and resolves with the option that was tapped.
 * Afterwards the right answer turns green and a wrong pick red.
 */
export function askChoice(container, options, correct, label) {
  return new Promise((resolve) => {
    const buttons = options.map((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      button.textContent = label(option);
      button.addEventListener("click", () => {
        for (const other of buttons) other.disabled = true;
        buttons[options.indexOf(correct)].classList.add("is-correct");
        if (option !== correct) button.classList.add("is-wrong");
        resolve(option);
      });
      return button;
    });
    container.replaceChildren(...buttons);
  });
}
