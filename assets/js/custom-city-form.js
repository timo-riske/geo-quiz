import { byName } from "./data.js";
import { addCity } from "./extra-cities-api.js";

/** Accepts "50,94" as well as "50.94"; empty input is not a number (not 0). */
function parseNumber(text) {
  const trimmed = String(text).trim();
  return trimmed === "" ? NaN : Number(trimmed.replace(",", "."));
}

/**
 * Form for an own city with coordinates (for cities missing in Natural Earth).
 * `onAdded(name)` is called after the city was saved and the data rebuilt.
 */
export function setupCustomCityForm(form, countries, { onAdded, onError }) {
  const select = form.elements.country;
  for (const country of countries.filter((c) => c.quiz).sort(byName)) {
    select.append(new Option(country.name, country.id));
  }
  select.value = "DEU";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const name = values.get("name").trim();
    try {
      await addCity({
        kind: "custom",
        name,
        country: values.get("country"),
        lat: parseNumber(values.get("lat")),
        lon: parseNumber(values.get("lon")),
      });
      form.reset();
      select.value = "DEU";
      onAdded(name);
    } catch (error) {
      onError(error.message);
    }
  });

  return {
    /** Puts a name into the form, e.g. after a search without result. */
    prefill(name) {
      form.elements.name.value = name;
      form.scrollIntoView({ behavior: "smooth", block: "center" });
      form.elements.lat.focus();
    },
  };
}
