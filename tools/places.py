"""All Natural Earth places and what the quiz makes of them (for cities.html and find_city.py)."""
import config
import extra_cities
import populations
from cities import place_key
from names import place_name

# German texts for find_city.py; cities.html has its own (assets/js/city-list.js)
STATUS_TEXT = {
    "capital": "schon im Quiz (Hauptstadt)",
    "known": "schon im Quiz (bekannte Stadt)",
    "extra": "schon im Quiz (eigene Ergänzung)",
    "excluded": "ausgeschlossen (CITY_EXCLUDE)",
    "none": "nicht im Quiz",
}

# Antarctic research stations are places in Natural Earth, but no cities
SKIPPED_CLASSES = {"Scientific station"}


class StatusLookup:
    """Status of a place in the last build: capital, known, extra, excluded or none."""

    def __init__(self, cities):
        self.cities = {(city["name"], city["country"]): city for city in cities}
        self.extra_keys = extra_cities.place_keys(extra_cities.load())

    def status(self, props):
        key = place_key(props)
        if key in config.CITY_EXCLUDE:
            return "excluded"
        city = self.cities.get((place_name(props), key[0]))
        if not city:
            return "none"
        if city["capital"]:
            return "capital"
        return "extra" if key in self.extra_keys else "known"


def place_list(place_features, cities, countries):
    """One entry per place, largest first; places without a population (own cities) at the end.
    The population is the official one from data/populations.json if listed, else Natural Earth's POP_MAX."""
    country_by_id = {country["id"]: country for country in countries}
    lookup = StatusLookup(cities)
    official = populations.load()

    def entry(source, name, name_en, code, population, lon, lat, status):
        country = country_by_id.get(code, {})
        return {
            "source": source,  # "naturalEarth" or "custom" (own city with coordinates)
            "name": name,
            "nameEn": name_en,
            "country": code,
            "countryName": country.get("name", code),
            "countryNameEn": country.get("nameEn", country.get("name", code)),
            "continent": country.get("continent"),
            "population": population,
            "lon": round(lon, 3),
            "lat": round(lat, 3),
            "status": status,
        }

    places = []
    for feature in place_features:
        props = feature["properties"]
        if props["FEATURECLA"] in SKIPPED_CLASSES:
            continue
        lon, lat = feature["geometry"]["coordinates"]
        code = place_key(props)[0]
        name = place_name(props)
        population = official.get((code, name), props["POP_MAX"])
        places.append(entry("naturalEarth", name, props["NAME"], code, population, lon, lat, lookup.status(props)))

    for custom in extra_cities.load()["custom"]:
        population = official.get((custom["country"], custom["name"]))
        places.append(entry("custom", custom["name"], None, custom["country"], population,
                            custom["lon"], custom["lat"], "extra"))
    places.sort(key=lambda place: (place["population"] is None, -(place["population"] or 0)))
    return places
