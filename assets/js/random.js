/** Returns a shuffled copy of the array (Fisher–Yates). */
export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Picks up to `count` random items that are not `excluded`. */
export function pickOthers(items, excluded, count) {
  return shuffle(items.filter((item) => item !== excluded)).slice(0, count);
}
