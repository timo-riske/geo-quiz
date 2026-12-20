import { CONTINENTS, MAPS, WHOLE_MAP, byName, countriesOf, loadData } from "./data.js";
import { formatNumber } from "./i18n.js";
import { createOutline } from "./outline.js";

function createTile(country, options) {
  const tile = document.createElement("figure");
  tile.className = "tile";
  const caption = document.createElement("figcaption");
  caption.textContent = `${country.name} (${formatNumber(country.area)} km²)`;
  tile.append(createOutline(country, options), caption);
  return tile;
}

function createContinentSection(data, continent, label, options) {
  const section = document.createElement("section");
  const heading = document.createElement("h2");
  heading.textContent = label;
  const grid = document.createElement("div");
  grid.className = "tiles";
  grid.append(...countriesOf(data, continent).sort(byName).map((country) => createTile(country, options)));
  section.append(heading, grid);
  return section;
}

// outlines.html?map=germany shows the German states (see MAPS)
const mapKey = new URLSearchParams(location.search).get("map") ?? "world";
const map = MAPS[mapKey];
const data = await loadData(mapKey);
const gallery = document.getElementById("gallery");
const showSize = document.getElementById("show-size");
const sections = map.continents
  ? Object.entries(CONTINENTS).filter(([key]) => key !== WHOLE_MAP)
  : [[WHOLE_MAP, map.label]];

function render() {
  const options = { showSize: showSize.checked, sizeCurve: map.sizeCurve };
  gallery.replaceChildren(...sections.map(([key, label]) => createContinentSection(data, key, label, options)));
}

showSize.addEventListener("change", render);
render();
