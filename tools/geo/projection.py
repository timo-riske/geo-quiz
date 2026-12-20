"""Map projections (input in degrees)."""
import math

EARTH_RADIUS_KM = 6371.0


def natural_earth(lon, lat):
    """Natural Earth projection (Šavrič et al.) for the world map, unitless."""
    l = math.radians(lon)
    p = math.radians(lat)
    p2 = p * p
    p4 = p2 * p2
    x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)))
    y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
    return x, y


def lambert_azimuthal(lon, lat, lon0, lat0):
    """Lambert azimuthal equal-area projection centred on (lon0, lat0), in km.

    Centring each country on itself shows its shape as in an atlas and
    handles countries crossing the 180° meridian (Russia, Fiji) for free.
    """
    l = math.radians(lon - lon0)
    p = math.radians(lat)
    p0 = math.radians(lat0)
    k = math.sqrt(2 / (1 + math.sin(p0) * math.sin(p) + math.cos(p0) * math.cos(p) * math.cos(l)))
    x = EARTH_RADIUS_KM * k * math.cos(p) * math.sin(l)
    y = EARTH_RADIUS_KM * k * (math.cos(p0) * math.sin(p) - math.sin(p0) * math.cos(p) * math.cos(l))
    return x, y
