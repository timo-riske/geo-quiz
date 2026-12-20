"""Country and city names: the German and English display names and all names accepted as typed answers."""
import config

# Natural Earth fields with German and English names
NAME_FIELDS = ("NAME_DE", "NAME_EN", "NAME", "NAME_LONG", "NAME_ALT")
# The same for populated places: local name, former name (Rangoon), alternative and plain ASCII spelling
PLACE_NAME_FIELDS = ("NAME_EN", "NAME", "NAMEPAR", "NAMEALT", "NAMEASCII")


def display_name(props):
    return config.NAME_OVERRIDES.get(props["ADM0_A3"], props["NAME_DE"])


def english_name(props):
    return config.NAME_OVERRIDES_EN.get(props["ADM0_A3"], props["NAME_EN"])


def aliases(props):
    """Other accepted names (English, official long names, common short forms)."""
    candidates = [props.get(field) for field in NAME_FIELDS] + config.ALIASES.get(props["ADM0_A3"], [])
    return unique_names(display_name(props), candidates)


def place_name(props):
    """German name of a populated place."""
    return props["NAME_DE"] or props["NAME"]


def place_name_en(props):
    """English name of a populated place."""
    return config.CITY_NAME_OVERRIDES_EN.get(place_name(props)) or props["NAME_EN"] or props["NAME"]


def with_english(record, name_en):
    """Adds "nameEn" (the name in the English app) if it differs from the German "name"."""
    name_en = " ".join(name_en.split()) if name_en else None  # Natural Earth has "St.  Paul"
    if name_en and name_en != record["name"]:
        record["nameEn"] = name_en
    return record


def place_aliases(props):
    """Other accepted names of a place (Kyiv for Kiew, Beijing for Peking)."""
    name = place_name(props)
    candidates = [props.get(field) for field in PLACE_NAME_FIELDS] + config.CITY_ALIASES.get(name, [])
    return unique_names(name, candidates)


def unique_names(shown, candidates):
    """The candidates without empty ones, repeats and the shown name itself."""
    unique = []
    for name in candidates:
        if name and name != shown and name not in unique:
            unique.append(name)
    return unique
