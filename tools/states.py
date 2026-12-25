"""Map of the states of one country (German Bundesländer, US states), in the same format as the world map.

The states play the part of the countries, so the app needs no special cases.
Neighbouring countries are drawn around them, but cannot be clicked.
"""
import config
import extra_cities
import populations
from cities import CountryLocator, city_record, largest_per_country
from geo.geometry import bbox, bboxes_overlap, feature_polygons, polygons_bbox
from lakes import lakes_in, large_lakes
from map_projection import WHOLE_MAP
from names import english_name, place_aliases, place_name, place_name_en, unique_names, with_english
from outlines import area_km2, build_outline
from state_projections import StateProjections

# Place classes that mark the capital of a state (Berlin is the capital of the whole country)
CAPITAL_CLASSES = {"Admin-0 capital", "Admin-1 capital"}
# Degrees around the country in which neighbouring countries are drawn
NEIGHBOUR_MARGIN = 3.0


def _state_id(feature):
    return feature["properties"]["iso_3166_2"]


def _state_record(feature, projections, quiz, lakes):
    props = feature["properties"]
    state = _state_id(feature)
    name = config.STATE_NAME_OVERRIDES.get(state, props["name_de"])
    # name_alt holds e.g. "CA|Calif."
    candidates = [props["name"], props["name_de"], props["name_en"], *(props["name_alt"] or "").split("|")]
    record = {
        "id": state,
        "name": name,
        "aliases": unique_names(name, candidates + config.STATE_ALIASES.get(state, [])),
        "quiz": quiz,
        "map": projections.for_state(state).shape(projections.shown_polygons(feature, _state_id)),
    }
    if quiz:
        polygons = feature_polygons(feature)
        bounds = projections.insets.get(state, {}).get("bounds")
        # inset states (Alaska, Hawaii) lie far from the lakes of the main map
        own_lakes = [] if state in projections.insets else lakes_in(lakes, polygons)
        record["area"] = round(area_km2(polygons, own_lakes))
        record["outline"] = build_outline(polygons, bounds, own_lakes)
    return with_english(record, config.STATE_NAME_OVERRIDES_EN.get(state, props["name_en"]))


def _neighbour_records(country_features, country, around, projection):
    """Countries near the map, only with the parts that can be seen."""
    records = []
    for feature in country_features:
        props = feature["properties"]
        polygons = [p for p in feature_polygons(feature) if bboxes_overlap(bbox(p[0]), around)]
        if props["ADM0_A3"] == country or not polygons:
            continue
        record = {"id": props["ADM0_A3"], "name": props["NAME_DE"], "quiz": False, "neighbour": True,
                  "map": projection.shape(polygons)}
        records.append(with_english(record, english_name(props)))
    return records


class _CityMaker:
    """City records for the quiz states, drawn with the projection of their state."""

    def __init__(self, locator, projections, quiz_states):
        self.locator = locator
        self.projections = projections
        self.quiz_states = quiz_states

    def make(self, name, capital, lon, lat, aliases=(), name_en=None):
        """The record, or None if the place lies in no quiz state."""
        state = self.locator.country_at(lon, lat)
        if state not in self.quiz_states:
            return None
        return city_record(name, state, capital, lon, lat, self.projections.for_state(state), aliases, name_en)


def _capitals(places, maker):
    capitals = []
    for props, (lon, lat) in places:
        if props["FEATURECLA"] in CAPITAL_CLASSES:
            record = maker.make(place_name(props), True, lon, lat, place_aliases(props), place_name_en(props))
            if record:
                capitals.append(record)
    return capitals


def _state_only_cities(country):
    """Own cities of the country marked "worldMap": false (data/extra_cities.json), like world map cities."""
    return [{"name": e["name"], "country": country, "capital": False, "lon": e["lon"], "lat": e["lat"]}
            for e in extra_cities.load()["custom"]
            if e["country"] == country and not e.get("worldMap", True)]


def _other_cities(world_cities, places, country, taken_names, maker, state_names):
    """The quiz cities of the country (incl. own additions), and for every state that has
    none of them its largest city. Cities named like their state (New York) are left out."""
    records, names = [], set(taken_names)
    for city in world_cities + _state_only_cities(country):
        if city["country"] == country and not city["capital"] and city["name"] not in names:
            record = maker.make(city["name"], False, city["lon"], city["lat"], name_en=city.get("nameEn"))
            if record and record["name"] != state_names[record["country"]]:
                records.append(record)
                names.add(record["name"])

    covered = {r["country"] for r in records}
    largest = []
    for props, (lon, lat) in places:
        if props["FEATURECLA"] in CAPITAL_CLASSES or props["POP_MIN"] < config.STATE_CITY_MIN_POPULATION:
            continue
        record = maker.make(place_name(props), False, lon, lat, name_en=place_name_en(props))
        if record and record["country"] not in covered and record["name"] != state_names[record["country"]]:
            largest.append((props["POP_MIN"], record))
    return records + largest_per_country(largest, names, 1)


def build_state_map(country, map_config, sources, world_cities):
    """{"views", "insets", "kmPerUnit", "lakes", "countries", "cities"} like countries.json, with the states as
    "countries". `sources`: the Natural Earth features by kind (states, countries, places, lakes).

    kmPerUnit: distances on the main map in km (the projection is in km and, across a country, true to
    length within a fraction of a percent); not valid between insets and the main map."""
    states = [f for f in sources["states"] if f["properties"]["adm0_a3"] == country]
    excluded = map_config.get("exclude", set())
    projections = StateProjections(states, _state_id, map_config.get("insets", {}))
    min_lon, min_lat, max_lon, max_lat = polygons_bbox(projections.main_polygons)
    around = (min_lon - NEIGHBOUR_MARGIN, min_lat - NEIGHBOUR_MARGIN,
              max_lon + NEIGHBOUR_MARGIN, max_lat + NEIGHBOUR_MARGIN)
    lakes = large_lakes(sources["lakes"], around, map_config["lake_min_area"])

    state_records = sorted((_state_record(f, projections, _state_id(f) not in excluded, lakes) for f in states),
                           key=lambda c: c["name"])
    quiz_names = {s["id"]: s["name"] for s in state_records if s["quiz"]}
    maker = _CityMaker(CountryLocator(states, id_of=_state_id), projections, set(quiz_names))
    places = [(f["properties"], f["geometry"]["coordinates"])
              for f in sources["places"] if f["properties"]["ADM0_A3"] == country]

    capitals = _capitals(places, maker)
    capital_states = [c["country"] for c in capitals]
    if sorted(capital_states) != sorted(quiz_names):
        print(f"WARNING: {country}: states without exactly one capital: "
              f"{sorted(set(quiz_names) ^ set(capital_states))}")
    others = _other_cities(world_cities, places, country, {c["name"] for c in capitals}, maker, quiz_names)

    # neighbours first, so the states are drawn on top of their slightly different borders
    neighbours = sorted(_neighbour_records(sources["countries"], country, around, projections.main),
                        key=lambda c: c["name"])
    return {
        "views": {WHOLE_MAP: projections.main.full_box()},
        "insets": projections.frames,
        "kmPerUnit": round(1 / projections.main.scale, 6),
        # drawn on top of the states, which reach into the lakes
        "lakes": projections.main.shape(lakes)["d"],
        "countries": neighbours + state_records,
        "cities": sorted(_with_populations(capitals + others, country), key=lambda c: c["name"]),
    }


def _with_populations(cities, country):
    """Adds "population" from data/populations.json where listed (for the size filter of "Städte finden")."""
    official = populations.load()
    for city in cities:
        population = official.get((country, city["name"]))
        if population:
            city["population"] = population
    return cities
