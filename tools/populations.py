"""Official populations that replace Natural Earth's numbers in cities.html (data/populations.json).

Natural Earth's POP_MAX counts the whole metro area (Stuttgart: 2.9 million instead of 0.6), so for the
cities listed there the file's number is shown. Only for display: which cities are in the quiz
still follows Natural Earth (cities.py).
"""
import json

import config


def load():
    """{(country code, German name): population}"""
    if not config.POPULATIONS_FILE.exists():
        return {}
    data = json.loads(config.POPULATIONS_FILE.read_text(encoding="utf-8"))
    return {
        (code, name): population
        for code, cities in data.items() if not code.startswith("_")
        for name, population in cities.items()
    }
