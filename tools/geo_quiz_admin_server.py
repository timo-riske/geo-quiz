"""Admin server: serves admin.html, where cities are added to data/extra_cities.json and removed again.

Usage:  py tools/geo_quiz_admin_server.py [port]      (default 8001, only reachable from this computer)

A server of its own, separate from the one serving the quiz (tools/geo_quiz_server.py): only this one
accepts changes, and cities.html (the list linked from the quiz) never edits.
After each change the data is rebuilt (tools/build_data.py), so the quiz uses it right away.
"""
import json
import sys
from functools import partial
from http.server import HTTPServer, SimpleHTTPRequestHandler

import build_data
import config
import extra_cities


class EditError(Exception):
    """A change that is not allowed; the message is shown in admin.html."""


def _built(path):
    return json.loads(path.read_text(encoding="utf-8"))


def _check_place(entry):
    """A Natural Earth place {country, name} must exist and not be in the quiz yet."""
    places = _built(config.PLACES_FILE)
    place = next((p for p in places if p["country"] == entry["country"] and p["nameEn"] == entry["name"]), None)
    if not place:
        raise EditError(f"{entry['name']} ({entry['country']}) gibt es in Natural Earth nicht.")
    if place["status"] == "excluded":
        raise EditError(f"{place['name']} steht in CITY_EXCLUDE (tools/config.py).")
    if place["status"] != "none":
        raise EditError(f"{place['name']} ist schon im Quiz.")


def _check_custom(entry):
    """An own city {name, country, lon, lat} needs a quiz country, valid coordinates and a new name."""
    built = _built(config.OUTPUT_FILE)
    if not entry["name"].strip():
        raise EditError("Bitte einen Namen eingeben.")
    if not any(c["id"] == entry["country"] and c["quiz"] for c in built["countries"]):
        raise EditError("Bitte ein Land aus dem Quiz wählen.")
    if not (-180 <= entry["lon"] <= 180 and -90 <= entry["lat"] <= 90):
        raise EditError("Länge muss zwischen -180 und 180, Breite zwischen -90 und 90 liegen.")
    if any(city["name"] == entry["name"] for city in built["cities"]):
        raise EditError(f"Eine Stadt namens {entry['name']} ist schon im Quiz.")
    places = _built(config.PLACES_FILE)
    if any(p["source"] == "naturalEarth" and p["country"] == entry["country"] and p["name"] == entry["name"] for p in places):
        raise EditError(f"{entry['name']} gibt es in Natural Earth – bitte in der Liste mit „Hinzufügen“ aufnehmen.")


def _read_entry(data):
    """{kind: "places", country, name} or {kind: "custom", name, country, lon, lat}."""
    kind = data.get("kind")
    if kind == "places":
        return kind, {"country": data["country"], "name": data["name"]}
    if kind == "custom":
        try:
            lon, lat = float(data["lon"]), float(data["lat"])
        except (TypeError, ValueError):
            raise EditError("Länge und Breite bitte als Dezimalzahlen eingeben, z. B. 6.96.")
        return kind, {"name": str(data["name"]).strip(), "country": data["country"], "lon": lon, "lat": lat}
    raise EditError("Unbekannte Art von Eintrag.")


def add(data):
    kind, entry = _read_entry(data)
    (_check_place if kind == "places" else _check_custom)(entry)
    extra_cities.add(kind, entry)


def remove(data):
    kind = data.get("kind")
    if kind not in ("places", "custom"):
        raise EditError("Unbekannte Art von Eintrag.")
    if not extra_cities.has_entry(extra_cities.load(), kind, data["country"], data["name"]):
        raise EditError(f"{data['name']} ist keine eigene Ergänzung.")
    extra_cities.remove(kind, data["country"], data["name"])


ACTIONS = {
    "/api/extra-cities/add": add,
    "/api/extra-cities/remove": remove,
}


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # data changes while the server runs, so the browser must always ask again
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        if self.path == "/api/status":
            self._send_json(200, {"admin": True})
        elif self.path == "/":
            self.send_response(302)
            self.send_header("Location", "/admin.html")
            self.end_headers()
        else:
            super().do_GET()

    def do_POST(self):
        action = ACTIONS.get(self.path)
        if not action:
            self._send_json(404, {"error": "Unbekannte Adresse."})
            return
        try:
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            action(data)
            build_data.main()
            self._send_json(200, {"ok": True})
        except EditError as error:
            self._send_json(400, {"error": str(error)})
        except (KeyError, ValueError) as error:
            self._send_json(400, {"error": f"Ungültige Anfrage ({error})."})

    def _send_json(self, status, body):
        payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


def main(port):
    handler = partial(Handler, directory=str(config.ROOT))
    server = HTTPServer(("127.0.0.1", port), handler)
    print(f"Geo-Quiz-Admin läuft auf http://localhost:{port}/admin.html")
    print("Beenden mit Strg+C")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 8001)
