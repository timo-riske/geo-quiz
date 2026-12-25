"""Capitals and well-known cities for the map quiz."""
import config
import extra_cities
from geo.geometry import bbox, feature_polygons, point_in_polygon
from map_projection import WORLD
from names import place_aliases, place_name, place_name_en, with_english


class CountryLocator:
    """Finds the country (by default ADM0_A3) a point lies in, using the same shapes as the map.

    So the answer always matches what the player can click on the map.
    `id_of(feature)` gives the id to return, e.g. the ISO code of a German state.
    """

    def __init__(self, features, id_of=lambda feature: feature["properties"]["ADM0_A3"]):
        self.shapes = []
        for feature in features:
            polygons = feature_polygons(feature)
            boxes = [bbox(p[0]) for p in polygons]
            self.shapes.append((id_of(feature), list(zip(boxes, polygons))))
        # small countries first, in case a larger one's shape has no hole for them (Vatican in Italy)
        self.shapes.sort(key=lambda shape: sum((b[2] - b[0]) * (b[3] - b[1]) for b, _ in shape[1]))

    def country_at(self, lon, lat):
        for code, parts in self.shapes:
            for (min_x, min_y, max_x, max_y), polygon in parts:
                if min_x <= lon <= max_x and min_y <= lat <= max_y and point_in_polygon((lon, lat), polygon):
                    return code
        return None


def _place_country(props):
    return config.PLACE_COUNTRY_CODES.get(props["ADM0_A3"], props["ADM0_A3"])


def _is_capital(props):
    choice = config.CAPITAL_CHOICE.get(_place_country(props))
    if choice:
        return props["NAME"] == choice
    return props["ADM0CAP"] == 1 or props["FEATURECLA"] == "Admin-0 capital"


def _is_known(props):
    rank = props["SCALERANK"]
    if rank <= config.KNOWN_CITY_RANK:
        return True
    return rank == config.KNOWN_CITY_RANK + 1 and props["POP_MAX"] >= config.KNOWN_CITY_MIN_POPULATION


def place_key(props):
    """How a Natural Earth place is named in CITY_EXCLUDE and data/extra_cities.json."""
    return _place_country(props), props["NAME"]


def city_record(name, country, capital, lon, lat, projection=WORLD, aliases=(), name_en=None):
    """A city as the app needs it; lon/lat are kept for the maps of single countries.

    `aliases`: other names accepted when the capital is typed (only kept for capitals).
    `name_en`: the English name, kept if it differs (Munich for München)."""
    x, y = projection.to_map(lon, lat)
    record = {
        "name": " ".join(name.split()),  # Natural Earth has "St.  Paul"
        "country": country, "capital": capital,
        "x": round(x, 1), "y": round(y, 1), "lon": round(lon, 3), "lat": round(lat, 3),
    }
    if capital and aliases:
        record["aliases"] = list(aliases)
    return with_english(record, name_en)


def city_records(place_features, country_features, quiz_ids):
    """Cities with their country, position on the world map and whether it is the capital.

    Capitals belong to the country given in the place data (Nicosia lies on the
    border to Northern Cyprus). Other cities belong to the country whose shape
    contains them; coastal cities just outside the simplified coastline fall
    back to the place data. Own additions (data/extra_cities.json) are always included,
    except custom cities marked "worldMap": false (only on the map of their country's states).
    """
    locator = CountryLocator(country_features)
    extra = extra_cities.load()
    extra_keys = extra_cities.place_keys(extra)
    capitals, extras, others = [], [], []
    for feature in place_features:
        props = feature["properties"]
        key = place_key(props)
        capital = _is_capital(props)
        is_extra = key in extra_keys and not capital
        is_known = _is_known(props)
        big = props["POP_MIN"] >= config.LARGEST_CITY_MIN_POPULATION
        if key in config.CITY_EXCLUDE or not (capital or is_extra or is_known or big):
            continue
        if capital and key[0] in config.CAPITAL_EXCLUDE:
            continue
        lon, lat = feature["geometry"]["coordinates"]
        country = key[0] if capital else locator.country_at(lon, lat) or key[0]
        if country not in quiz_ids:
            continue
        record = city_record(place_name(props), country, capital, lon, lat, aliases=place_aliases(props),
                             name_en=place_name_en(props))
        if capital:
            capitals.append(record)
        elif is_extra:
            extras.append(record)
            extra_keys.discard(key)
        else:
            others.append((props, record, is_known))

    for key in sorted(extra_keys):
        print(f"WARNING: extra city {key} not found (or is a capital / not in a quiz country); "
              f"look it up with  py tools/find_city.py <name>")
    extras += [city_record(e["name"], e["country"], False, e["lon"], e["lat"]) for e in extra["custom"]
               if e.get("worldMap", True)]
    records = capitals + extras
    _warn_duplicate_names(records)

    known = [(props["POP_MAX"], record) for props, record, is_known in others if is_known]
    records += largest_per_country(known, {r["name"] for r in records}, config.KNOWN_CITIES_PER_COUNTRY)

    # every country without a city yet gets its largest one (Rotterdam, Graz, Porto …)
    covered = {r["country"] for r in records if not r["capital"]}
    largest = [
        (props["POP_MIN"], record) for props, record, _ in others
        if record["country"] not in covered and props["POP_MIN"] >= config.LARGEST_CITY_MIN_POPULATION
    ]
    records += largest_per_country(largest, {r["name"] for r in records}, 1)
    return sorted(records, key=lambda c: c["name"])


def _warn_duplicate_names(records):
    """Checks the German and the English names (each language shows only its own)."""
    for key in ("name", "nameEn"):
        seen = set()
        for record in records:
            name = record.get(key, record["name"])
            if name in seen:
                print(f"WARNING: city name {name!r} is used twice, the question will be ambiguous "
                      f"(an English one can be changed in CITY_NAME_OVERRIDES_EN)")
            seen.add(name)


def largest_per_country(cities, taken_names, per_country):
    """Keeps the `per_country` most populous of (population, record) pairs per country.

    A name that is already taken (Valencia in Spain and Venezuela) is skipped,
    so "In welchem Land liegt …?" always has exactly one answer.
    """
    kept, count, names = [], {}, set(taken_names)
    for _, record in sorted(cities, key=lambda pair: -pair[0]):
        if count.get(record["country"], 0) < per_country and record["name"] not in names:
            count[record["country"]] = count.get(record["country"], 0) + 1
            names.add(record["name"])
            kept.append(record)
    return kept
