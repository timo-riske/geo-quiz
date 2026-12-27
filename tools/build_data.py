"""Builds assets/data/countries.json (and the maps of German and US states) from Natural Earth (public domain).

Usage:  py tools/build_data.py
The source files are downloaded to data/raw/ on the first run.
"""
import json

import config
from borders import apply_area_transfers
from cities import city_records
from geo.geometry import feature_polygons
from names import aliases, display_name, english_name, with_english
from outlines import area_km2, build_outline
from places import place_list
from sources import load_features
from map_projection import WHOLE_MAP, WORLD
from states import build_state_map


def is_quiz_country(props):
    code = props["ADM0_A3"]
    if code in config.QUIZ_EXCLUDE:
        return False
    return props["TYPE"] in config.QUIZ_TYPES or code in config.QUIZ_INCLUDE


def country_record(feature):
    props = feature["properties"]
    code = props["ADM0_A3"]
    polygons = feature_polygons(feature)
    record = {
        "id": code,
        "name": display_name(props),
        "aliases": aliases(props),
        "continent": config.CONTINENT_OVERRIDES.get(code, props["CONTINENT"]),
        "quiz": is_quiz_country(props),
        "map": WORLD.shape(polygons),
    }
    if record["quiz"]:
        record["area"] = round(area_km2(polygons))
        record["outline"] = build_outline(polygons, config.OUTLINE_BOUNDS.get(code))
    return with_english(record, english_name(props))


def write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text, encoding="utf-8")
    return text


def main():
    country_features = apply_area_transfers(load_features(config.COUNTRIES_SOURCE))
    countries = sorted((country_record(f) for f in country_features), key=lambda c: c["name"])
    quiz_ids = {c["id"] for c in countries if c["quiz"]}
    place_features = load_features(config.PLACES_SOURCE)
    cities = city_records(place_features, country_features, quiz_ids)
    views = {WHOLE_MAP: WORLD.full_box()}
    views.update({name: WORLD.view_box(bounds) for name, bounds in config.CONTINENT_VIEWS.items()})
    data = {"views": views, "countries": countries, "cities": cities}

    text = write_json(config.OUTPUT_FILE, data)
    places = place_list(place_features, cities, countries)
    write_json(config.PLACES_FILE, places)
    print(f"{config.PLACES_FILE}  ({len(places)} places)")
    quiz_count = sum(c["quiz"] for c in countries)
    capital_count = sum(c["capital"] for c in cities)
    print(f"{config.OUTPUT_FILE}  ({len(text) // 1024} KB, {len(countries)} areas, {quiz_count} quiz countries, "
          f"{capital_count} capitals, {len(cities) - capital_count} other cities)")

    sources = {
        "states": load_features(config.STATES_SOURCE),
        "countries": country_features,
        "places": place_features,
        "lakes": load_features(config.LAKES_SOURCE),
    }
    for country, map_config in config.STATE_MAPS.items():
        state_map = build_state_map(country, map_config, sources, cities)
        path = map_config["file"]
        text = write_json(path, state_map)
        states = [c for c in state_map["countries"] if c["quiz"]]
        print(f"{path}  ({len(text) // 1024} KB, {len(states)} states, {len(state_map['cities'])} cities)")


if __name__ == "__main__":
    main()
