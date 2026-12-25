"""Own additions to the well-known cities, kept in data/extra_cities.json.

Edited in admin.html (served by  py tools/geo_quiz_admin_server.py) or by hand:
- "places": Natural Earth places, by country code and English name (as listed in cities.html)
- "custom": cities missing in Natural Earth, with German name, country code and
  coordinates in decimal degrees (WGS 84), e.g.
      {"name": "Heidelberg", "country": "DEU", "lon": 8.69, "lat": 49.41}
  With "worldMap": false the city is only on the map of the country's states (germany.json), not on the
  world map: the smaller German cities, so "Bekannte Stadt → Land" does not mostly ask for them.
These cities are always in the quiz (not counted against KNOWN_CITIES_PER_COUNTRY).
"""
import json

import config


def load():
    if not config.EXTRA_CITIES_FILE.exists():
        return {"places": [], "custom": []}
    data = json.loads(config.EXTRA_CITIES_FILE.read_text(encoding="utf-8"))
    return {"places": data.get("places", []), "custom": data.get("custom", [])}


def save(extra):
    """One entry per line, so the file stays easy to edit by hand."""
    def section(kind):
        lines = ",\n".join(f"    {json.dumps(entry, ensure_ascii=False)}" for entry in extra[kind])
        return f'  "{kind}": [\n{lines}\n  ]' if lines else f'  "{kind}": []'
    text = "{\n" + ",\n".join(section(kind) for kind in ("places", "custom")) + "\n}\n"
    config.EXTRA_CITIES_FILE.write_text(text, encoding="utf-8")


def place_keys(extra):
    """(country, English name) of the Natural Earth places."""
    return {(place["country"], place["name"]) for place in extra["places"]}


def has_entry(extra, kind, country, name):
    return any(e["country"] == country and e["name"] == name for e in extra[kind])


def add(kind, entry):
    """Adds a "places" entry {country, name} or a "custom" entry {name, country, lon, lat}."""
    extra = load()
    if not has_entry(extra, kind, entry["country"], entry["name"]):
        extra[kind].append(entry)
        extra[kind].sort(key=lambda e: (e["country"], e["name"]))
        save(extra)


def remove(kind, country, name):
    extra = load()
    extra[kind] = [e for e in extra[kind] if not (e["country"] == country and e["name"] == name)]
    save(extra)
