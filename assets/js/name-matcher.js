// Umlauts may be typed as "ä", "ae" or "a"; all three are accepted.
const UMLAUTS = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };

/** Lower case, without accents, spaces, hyphens or dots. */
function simplify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Keys a name is found under, e.g. "Türkei" -> ["tuerkei", "turkei"].
 * The first key is the one to look up typed text with.
 */
export function nameKeys(name) {
  const lower = name.toLowerCase();
  const spelledOut = lower.replace(/[äöüß]/g, (letter) => UMLAUTS[letter]);
  return [...new Set([simplify(spelledOut), simplify(lower)])];
}

// Spelling mistakes forgiven when a name is typed: one from 5 letters on, two from 10 on
const TYPO_FROM_LENGTH = [5, 10];

/** Levenshtein distance: letters to add, remove or change to get from `a` to `b`. */
function editDistance(a, b) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      current.push(Math.min(change, previous[j] + 1, current[j - 1] + 1));
    }
    previous = current;
  }
  return previous[b.length];
}

/**
 * Whether a typed text is one of `names` (a city and its other names):
 * "exact" (up to case, accents, umlauts and punctuation), "close" (a small spelling mistake) or null.
 */
export function matchName(text, names) {
  const typed = nameKeys(text)[0];
  const keys = names.flatMap(nameKeys);
  if (keys.includes(typed)) return "exact";
  const close = keys.some((key) => {
    const allowed = TYPO_FROM_LENGTH.filter((length) => key.length >= length).length;
    return allowed > 0 && editDistance(typed, key) <= allowed;
  });
  return close ? "close" : null;
}

/**
 * Finds countries (or cities) by a typed name (German or English, see "aliases" in the data).
 * Returns all countries whose name matches, usually exactly one or none.
 */
export function createNameMatcher(countries) {
  const index = new Map();
  for (const country of countries) {
    for (const name of [country.name, ...(country.aliases ?? [])]) {
      for (const key of nameKeys(name)) {
        if (!index.has(key)) index.set(key, new Set());
        index.get(key).add(country);
      }
    }
  }
  return (text) => [...(index.get(nameKeys(text)[0]) ?? [])];
}
