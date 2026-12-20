"""Looks up a city in the Natural Earth places (German or English name, part of it is enough).

Usage:  py tools/find_city.py Köln

Shows whether the city is already in the quiz and the entry to add it to
data/extra_cities.json. Easier: add it in admin.html (py tools/geo_quiz_admin_server.py).
"""
import json
import sys
import unicodedata

import config
import populations
from cities import place_key
from names import place_name
from places import STATUS_TEXT, StatusLookup
from sources import load_features

NAME_FIELDS = ("NAME", "NAME_DE", "NAME_EN", "NAMEASCII", "NAMEALT")


def simplify(text):
    """Lower case without accents; umlauts also as plain vowels (Köln -> koln)."""
    decomposed = unicodedata.normalize("NFD", text.lower())
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def matches(props, query):
    return any(props.get(field) and query in simplify(props[field]) for field in NAME_FIELDS)


def main(query):
    built = json.loads(config.OUTPUT_FILE.read_text(encoding="utf-8"))
    country_names = {c["id"]: c["name"] for c in built["countries"]}
    lookup = StatusLookup(built["cities"])
    hits = [f["properties"] for f in load_features(config.PLACES_SOURCE) if matches(f["properties"], simplify(query))]

    if not hits:
        print(f"'{query}' gibt es in den Natural-Earth-Orten nicht.")
        print('Eintrag mit eigenen Koordinaten (z. B. aus Wikipedia) für "custom" in data/extra_cities.json:')
        print(f'    {{"name": "{query}", "country": "DEU", "lon": 0.0, "lat": 0.0}}')
        return

    official = populations.load()
    for props in sorted(hits, key=lambda p: -p["POP_MAX"]):
        key = place_key(props)
        name = place_name(props)
        country = country_names.get(key[0], props["ADM0NAME"])
        population = f"{official.get((key[0], name), props['POP_MAX']):,}".replace(",", ".")
        print(f"{name} ({country}), {population} Einwohner – {STATUS_TEXT[lookup.status(props)]}")
        print(f'    {{"country": "{key[0]}", "name": "{key[1]}"}}')


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding="utf-8")
    main(" ".join(sys.argv[1:]))
