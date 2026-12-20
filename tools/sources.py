"""Natural Earth source files, downloaded to data/raw/ on first use."""
import json
import urllib.request

import config


def load_features(file_name):
    path = config.RAW_DIR / file_name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        url = config.NATURAL_EARTH_URL + file_name
        print(f"Downloading {url}")
        urllib.request.urlretrieve(url, path)
    return json.loads(path.read_text(encoding="utf-8"))["features"]
