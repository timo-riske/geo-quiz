# Geo-Quiz

Prototype of a geography quiz on three maps (world, German states, US states) with these modes:

- **Umriss erkennen** – a country outline is shown (every country scaled to the same size), pick the right name out of four, or type it.
  Optionally the outlines hint at the country size (not to scale, flattened for tiny and huge countries)
  and the map stays covered until the answer is given. Names can be typed
  (German or English; unknown input is not counted, so typos are not punished).
- **Auf der Karte finden** – a country, a capital or a well-known city is named, tap the country on the map.
  Goes on by itself; the last answer fades out. Found countries can stay marked.
- **Hauptstädte eintippen** – a country (or state) is named and marked on the map, type its capital. As with
  typed countries only known names count (another city of the map is wrong, unknown text is tried again);
  afterwards the capital is shown. German, English and local names are accepted, small
  spelling mistakes are forgiven (`matchName` in name-matcher.js), shared capitals via `CITY_ALIASES` (config).
- **Alle eintippen** – type every country (or state) of the map, on the world map of the chosen continent, in any order.
  A name counts as soon as it is in the text field (German or English, no Enter needed) and turns green on the map; the
  field empties itself (Niger counts before Nigeria can be typed; then Nigeria is the only one left). Abbreviations
  ("MI", "Ala.", "NRW") would cut off longer names (Minnesota, Alaska), so they count only with Enter, which also
  forgives small spelling mistakes.
  The name of a country found shows under the mouse (on touch devices with a tap). A timer runs; "Auflösen" ends the game and marks the missing ones red (their names are in the result).
- **Städte finden** (Germany) – a city is named, find it: tap its grid cell (the default), set a pin or tap its dot. With a pin
  either a pin up to 25 km away is a hit, or the km are added up and the result is the average per city. Cities asked can stay on the map as green or red dots.
  A slider limits the cities to a minimum population, and NRW can be thinned out (see "Finding cities" below).
  A 📱 next to the title shows that a touch device was detected.
  When found countries / asked cities stay on the map, they can no longer be clicked (no slip onto them).

On touch devices the map modes (all but "Umriss erkennen") fill the screen (browser full screen where allowed):
the question stays at the top, answers and buttons float over the bottom edge only while needed.
The map zooms with two fingers and moves with one once zoomed in ("Ganze Karte" zooms out again; `map-zoom.js`).
Every tap on the map only chooses (the country, grid cell or dot is highlighted, the pin can be moved or dragged); it counts
when "Bestätigen" is pressed, so a slip of the finger is no answer. Only the four choices of "Umriss erkennen" count at once.
"Beenden" needs a second tap ("Wirklich beenden?", within 3 seconds).
In every mode questions can be skipped if the option is on; a skipped question comes again at the end.
Light and dark design: "Auto" follows the system setting, the button at the bottom right switches
(`assets/js/theme.js`; all colours are CSS variables in `style.css`).
German and English: the button next to it switches (reloads the page; not offered during a game). Default is German;
`?map=world` / `?map=ger` / `?map=us` in the address chooses the map (also on `outlines.html`; choosing another map
updates the address). `?lang=en` / `?lang=de` in the address sets the language (and keeps it for later visits, like the button). The pages are written in German, `data-i18n` marks what
`assets/js/i18n.js` replaces; all texts built in JS are there too. Country, state and city names come from the data
(`nameEn`, only where it differs); in English the German name is still accepted when typed.
The messages of `tools/geo_quiz_admin_server.py` (admin.html) are German only.
On the world map the modes can be limited to one continent; small states (< 10,000 km²) can be left out.
`outlines.html` shows all outlines at once, to check which countries are recognisable.
`cities.html` lists all Natural Earth places with coordinates and quiz status (view only).
`admin.html` is the same list for adding cities to the quiz (also own cities with coordinates) and removing them
again. It is not linked from the quiz, only works through its own local server and is never meant to be hosted:

```
py tools/geo_quiz_admin_server.py
```
Then open http://localhost:8001/ (`start_admin.bat` opens PowerShell in the project folder with this command in the clipboard). It is reachable only from this computer and has no login.

## Run locally

```
py tools/geo_quiz_server.py
```
Then open http://localhost:8009/ (`start_server.bat` opens PowerShell with the command in the clipboard; opening the file directly does not work, the data is fetched).
It is reachable from other devices in the network too (phones, tablets). `py -m http.server` works as well.

## GitHub Pages

`.github/workflows/pages.yml` publishes the quiz on every push to `main` (or by hand under Actions):
only `index.html`, `outlines.html`, `cities.html` and `assets/`. Not published: `admin.html`, `tools/`, `data/`.
On the hosted `cities.html` the admin API is missing, so it stays view only.
Pages must be set to "Source: GitHub Actions" in the repository settings.

## Data

`assets/data/countries.json`, `assets/data/germany.json`, `assets/data/usa.json` and `assets/data/places.json` are generated from Natural Earth
(public domain): 1:50m countries, 1:10m populated places, 1:10m states (only Germany and the USA are used)
and 1:10m lakes:

```
py tools/build_data.py
```

The source files are downloaded to `data/raw/` on the first run.

- `tools/config.py` – which areas count as quiz countries, name overrides, continent views,
  and bounds for outlines (e.g. USA without Alaska, Norway without Svalbard)
- `tools/borders.py` – moves areas to another country (`AREA_TRANSFERS` in config): Natural Earth draws borders as they
  are held, the quiz follows the internationally recognised ones (Crimea belongs to Ukraine). The area is joined to the
  country along their shared border, so no line runs through it.
- `tools/cities.py` – capitals and well-known cities (the 3 largest per country, and for every other country
  its largest city if it has 150,000+ people); the country of a city is found by its position in the
  country shapes, so it matches what can be clicked. In the game a country without such a city is asked
  with its capital, and every country comes up at most once per game.
- `data/populations.json` – official populations (German cities, 31.12.2025) shown in `cities.html` instead of
  Natural Earth's POP_MAX, which counts the whole metro area, and stored as `population` with the cities of
  `germany.json` for the size slider (`tools/populations.py`)
- `data/extra_cities.json` – own additions to the well-known cities (edited in `admin.html` or by hand,
  see `tools/extra_cities.py`). Custom cities with `"worldMap": false` are only on the German map, not on
  the world map: the German cities of 50,000–100,000 people (from de.wikipedia "Liste der Groß- und
  Mittelstädte in Deutschland", coordinates from the city articles), so "Bekannte Stadt → Land" on the world map
  does not mostly ask for small German towns
- `tools/geo_quiz_server.py` – serves the quiz (without caching, so rebuilt data shows up on reload)
- `tools/geo_quiz_admin_server.py` – admin server (localhost only): serves `admin.html` and saves its changes, then rebuilds the data
- `tools/find_city.py` – looks up a city on the command line (`py tools/find_city.py Venedig`)
- `tools/places.py` – all places with their quiz status (for `cities.html` and `find_city.py`)
- `tools/sources.py` – downloads and reads the Natural Earth files
- `tools/names.py` – German and English display name and accepted typed names (Natural Earth plus `ALIASES` in config).
  English names are Natural Earth's NAME_EN, changed in `NAME_OVERRIDES_EN`, `STATE_NAME_OVERRIDES_EN` and
  `CITY_NAME_OVERRIDES_EN` (Tripoli in Lebanon becomes "Tripoli (Levant)", as Libya's capital is Tripoli in English)
- `tools/map_projection.py` – shapes on a map: the world map (Natural Earth projection) or the map of one
  country (Lambert azimuthal equal-area, centred on it)
- `tools/states.py` – maps of the German and US states in the same format as `countries.json`: the states take
  the place of the countries, neighbouring countries are drawn around them; state capitals, the quiz cities of
  the country, and for every state without one its largest city (100,000+). Washington D.C. is drawn but not
  asked for. More countries can be added in `STATE_MAPS` (config), the words for the app in `MAPS` (data.js)
- `tools/state_projections.py` – projection per state: Alaska and Hawaii get small maps of their own in frames
- `tools/lakes.py` – large lakes on the maps of states (`lake_min_area` in `STATE_MAPS`): the states reach into
  the lakes up to the border in the water (Michigan covers half of Lake Michigan), so the lakes are drawn on top
  of the map and cut out of the outlines; area and outline size count only the land (`tools/geo/land.py`).
  Bays that Natural Earth has both on their own and as part of their lake (Georgian Bay) are left out.
- `tools/outlines.py` – outlines, each in its own Lambert azimuthal equal-area projection
  centred on the country, so shapes look as in an atlas and the 180° meridian is no problem.
  Far-away parts (French Guiana for France, Galápagos for Ecuador) are left out automatically.
- `tools/geo/` – projections, polygon helpers, SVG path output

## Finding cities (Germany)

The mode "Städte finden" asks for a city of the German map: every city with 50,000+ people, plus a few smaller ones
(198 cities). The slider "Städte ab" leaves out cities below a population (`MIN_POPULATION_STEPS` in `data.js`).
"NRW ausdünnen" then leaves out every NRW city under 100,000 that lies less than 15 km from a larger city that stays
(largest first, always the same choice; `thinOut` in `MAPS.germany`): 49 instead of 77 NRW cities. Either all cities are shown as
dots and the right one has to be tapped, or the map is blank and a pin is set; the distance is measured on the
map (`kmPerUnit` in `germany.json`: the projection is in km and true to length across Germany within 0.1 km).
A pin up to 25 km away counts as a hit, the result shows the average distance.
The borders between the states can be hidden (extra hard).
Third variant: a grid (rows A, B, …, columns 1, 2, …; 4 to 13 columns, `grid.js`), the cell of the city has to be tapped. A city close to a border (5 % of the cell size, at least 3 km)
counts in each cell it touches. The cities of a grid game are spread over the cells: at most 2 per cell (the cell
the city lies in), or, if that gives too few questions for the number chosen, the smallest limit that does
(`CITIES_PER_CELL` in `game.js`, `pickSpreadQuestions` in `data.js`). The pin mode spreads its cities the same
way over an invisible 9-column grid (`SPREAD_COLUMNS`).
Raster "Variabel": the player picks the grid for each city with buttons below the question (the last choice stays,
the first is "Mittel"); a right answer gives 2, 3, 4 or 6 points for the coarse to very fine grid (`GRID_POINTS` in
`city-mode.js`), and the result shows the right answers and the points. Its cities are spread like the pin mode's.
Offered for maps with
`findCities` in `MAPS` (data.js).

## Web app

Plain HTML/CSS and JavaScript modules, no build step (`assets/js/`):

- `main.js` – start and result screen
- `game.js` – runs a game (questions, score)
- `outline-mode.js`, `map-mode.js` – the two quiz modes
- `world-map.js`, `outline.js` – SVG rendering
- `outline-size.js` – relative outline size for the easier mode (sigmoid over log area)
- `quiz-screen.js`, `choices.js`, `typed-answer.js` – UI building blocks
- `i18n.js` – German and English texts
- `name-matcher.js` – recognises typed country names (case, accents, spaces and ä/ae/a don't matter)
- `data.js`, `random.js`, `svg.js` – helpers
