"""Settings for building the quiz data from Natural Earth."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

NATURAL_EARTH_URL = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
RAW_DIR = ROOT / "data" / "raw"
COUNTRIES_SOURCE = "ne_50m_admin_0_countries.geojson"
# 1:10m places: the 1:50m ones lack e.g. Cologne, Rotterdam, Porto and most state capitals
PLACES_SOURCE = "ne_10m_populated_places.geojson"
OUTPUT_FILE = ROOT / "assets" / "data" / "countries.json"
PLACES_FILE = ROOT / "assets" / "data" / "places.json"  # all places, for cities.html
# States are only in the 1:10m data (40 MB; only the selected countries are used)
STATES_SOURCE = "ne_10m_admin_1_states_provinces.geojson"
# Lakes drawn on the maps of states (the states reach into them, see tools/lakes.py)
LAKES_SOURCE = "ne_10m_lakes.geojson"
# Maps of the states of a country, by ADM0_A3 code:
#   file      output file
#   lake_min_area  lakes of at least this many km² are drawn
#   exclude   states drawn but not asked for (Washington D.C.)
#   insets    states shown in a small frame of their own instead of at their real place:
#             center (lon, lat) of their projection, bounds (min_lon, min_lat, max_lon, max_lat) of the
#             parts shown, box (left, top, width) of the frame as share of the map width / height / width
STATE_MAPS = {
    "DEU": {"file": ROOT / "assets" / "data" / "germany.json", "lake_min_area": 50},
    "USA": {
        "file": ROOT / "assets" / "data" / "usa.json",
        "lake_min_area": 1000,
        "exclude": {"US-DC"},
        "insets": {
            "US-AK": {"center": (-152, 62), "bounds": (-180, 50, -129, 72), "box": (0.0, 0.70, 0.25)},
            "US-HI": {"center": (-157, 20.5), "bounds": (-161, 18, -154, 23), "box": (0.26, 0.82, 0.13)},
        },
    },
}
# German and English names where Natural Earth uses the official long form
STATE_NAME_OVERRIDES = {"DE-HB": "Bremen"}
STATE_NAME_OVERRIDES_EN = {"DE-HB": "Bremen"}
# States without a quiz city get their largest city (except the capital) if it has this many people
STATE_CITY_MIN_POPULATION = 100_000
# English city names by German name, where the English one is taken twice (Tripolis in Libya, Tripoli in Lebanon)
CITY_NAME_OVERRIDES_EN = {"Tripoli": "Tripoli (Levant)"}
# Further accepted answers for capitals, by German name (Natural Earth names come with the data):
# countries whose capital functions are shared by several cities
CITY_ALIASES = {
    "Pretoria": ["Kapstadt", "Cape Town", "Bloemfontein"],
    "Sucre": ["La Paz"],
    "Colombo": ["Sri Jayawardenepura Kotte", "Kotte"],
}
# Further accepted spellings of state names (German and English names come from Natural Earth)
STATE_ALIASES = {
    "DE-BW": ["BaWü"],
    "DE-MV": ["Meck-Pomm", "Mecklenburg"],
    "DE-NW": ["NRW"],
    "DE-RP": ["RLP"],
}

# Areas moved to another country (tools/borders.py): (from ADM0_A3, to ADM0_A3, (lon, lat) inside the area).
# Natural Earth draws borders as they are held; the quiz follows the internationally recognised ones.
AREA_TRANSFERS = [
    ("RUS", "UKR", (34.1, 45.0)),  # Crimea (Simferopol)
]

# Natural Earth TYPE values that count as a country for the quiz
QUIZ_TYPES = {"Sovereign country", "Sovereignty", "Country"}

# ADM0_A3 codes added to / removed from the quiz regardless of TYPE
QUIZ_INCLUDE = {"ISR", "PSX", "KOS"}
QUIZ_EXCLUDE = {
    "SOL", "CYN", "KAS",                # not internationally recognised / disputed areas
    "JEY", "GGY", "IMN", "ALD",         # crown dependencies, Åland
    "HKG", "MAC",                       # special administrative regions
    "ABW", "CUW", "SXM",                # parts of the Kingdom of the Netherlands
}

# Shorter or more common German names
NAME_OVERRIDES = {
    "CHN": "China",
    "TWN": "Taiwan",
    "CYP": "Zypern",
    "USA": "USA",
    "PSX": "Palästina",
}

# Shorter or more common English names (default: Natural Earth NAME_EN)
NAME_OVERRIDES_EN = {
    "CHN": "China",
    "USA": "USA",
    "FSM": "Micronesia",
    "BHS": "Bahamas",
    "GMB": "Gambia",
}

# Further accepted spellings for typed answers (German and English names come from Natural Earth)
ALIASES = {
    "USA": ["Vereinigte Staaten von Amerika", "Amerika", "US"],
    "GBR": ["Großbritannien", "England", "UK", "Great Britain", "Britain"],
    "NLD": ["Holland"],
    "CZE": ["Tschechische Republik"],
    "MKD": ["Mazedonien", "Macedonia"],
    "SWZ": ["Swasiland"],
    "MMR": ["Birma", "Burma"],
    "COD": ["DR Kongo", "Kongo-Kinshasa", "DR Congo"],
    "COG": ["Kongo", "Kongo-Brazzaville"],
    "VAT": ["Vatikan"],
    "BLR": ["Weißrussland"],
    "ARE": ["VAE", "Emirate", "UAE"],
    "BIH": ["Bosnien", "Bosnien-Herzegowina"],
    "FSM": ["Mikronesien"],
    "MDA": ["Moldau", "Moldawien"],
    "KGZ": ["Kirgistan"],
    "TUR": ["Türkiye"],
    "CPV": ["Kapverden"],
    "TLS": ["Timor-Leste"],
}

# Natural Earth puts some island states in "Seven seas (open ocean)"
CONTINENT_OVERRIDES = {
    "MDV": "Asia",
    "MUS": "Africa",
    "SYC": "Africa",
}

# Polygons used for the outline, as (min_lon, min_lat, max_lon, max_lat).
# Keeps e.g. Alaska and Hawaii out of the USA outline.
OUTLINE_BOUNDS = {
    "USA": (-130, 20, -60, 50),
    "NOR": (0, 55, 35, 72),   # without Svalbard and Jan Mayen
}

# Map sections for the continents, as (min_lon, min_lat, max_lon, max_lat)
CONTINENT_VIEWS = {
    "Africa": (-20, -36, 55, 38),
    "Asia": (25, -12, 150, 56),
    "Europe": (-25, 34, 45, 71),
    "North America": (-170, 6, -50, 84),
    "Oceania": (110, -48, 180, 5),
    "South America": (-90, -56, -32, 14),
}

# ---------- Cities ----------

# Capital asked for (English NAME) where Natural Earth has several or marks none
CAPITAL_CHOICE = {
    "ZAF": "Pretoria",
    "CIV": "Yamoussoukro",
    "BOL": "Sucre",
    "GRL": "Nuuk",
    "MMR": "Naypyidaw",
}

# Country codes in the place data that differ from the country data
PLACE_COUNTRY_CODES = {"SSD": "SDS"}

# Countries whose capital is disputed: left out of the capital question, and the city is not asked either
CAPITAL_EXCLUDE = {"ISR", "PSX"}

# Places never asked for, as (ADM0_A3, English NAME): in disputed areas,
# or the less known one of two cities with the same name
CITY_EXCLUDE = {
    ("RUS", "Sevastopol"),
    ("VEN", "Valencia"),
}

# "Well-known" cities: Natural Earth SCALERANK up to KNOWN_CITY_RANK,
# or one rank more if the city is big enough
KNOWN_CITY_RANK = 2
KNOWN_CITY_MIN_POPULATION = 750_000
# only the largest ones per country (otherwise Asia gets dozens of unknown big cities)
KNOWN_CITIES_PER_COUNTRY = 3
# Countries without a well-known city get their largest city (except the capital) if it has this many
# people. Counted without the surrounding area (POP_MIN), otherwise Katowice beats Kraków, Linz beats Graz.
LARGEST_CITY_MIN_POPULATION = 150_000

# Own additions to the well-known cities (see tools/extra_cities.py)
EXTRA_CITIES_FILE = ROOT / "data" / "extra_cities.json"
# official populations shown in cities.html instead of Natural Earth's metro numbers (see tools/populations.py)
POPULATIONS_FILE = ROOT / "data" / "populations.json"
