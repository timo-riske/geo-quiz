"""Country outlines, each in its own local projection and scaled to the same size."""
from geo.geometry import bbox, bbox_center, bbox_diagonal, bbox_gap, merge_bboxes, polygon_area
from geo.land import land_points, land_share
from geo.projection import lambert_azimuthal
from geo.svg_path import polygons_to_path

OUTLINE_SIZE = 100.0  # longer side of every outline, in SVG units
POINT_SPACING = 0.25  # SVG units; smaller details are dropped

# Parts further away than this from the main part are left out (e.g. French Guiana).
MIN_GAP_KM = 150
GAP_FACTOR = 0.25  # relative to the diagonal of the main part


def _center(polygons):
    """Centre of the largest polygon, used as projection centre."""
    largest = max(polygons, key=polygon_area)
    return bbox_center(bbox(largest[0]))


def _project(polygons, center):
    return [[[lambert_azimuthal(lon, lat, *center) for lon, lat in ring] for ring in polygon] for polygon in polygons]


def inside(polygon, bounds):
    x, y = bbox_center(bbox(polygon[0]))
    return bounds[0] <= x <= bounds[2] and bounds[1] <= y <= bounds[3]


def area_km2(polygons, lakes=()):
    """Total area of a country (the projection is equal-area), without the `lakes` it reaches into."""
    center = _center(polygons)
    projected = _project(polygons, center)
    share = land_share(projected, _project(lakes, center)) if lakes else 1.0
    return sum(polygon_area(p) for p in projected) * share


def select_main_parts(projected):
    """The largest polygon plus every polygon reachable from it in small hops."""
    main = max(projected, key=polygon_area)
    max_gap = max(MIN_GAP_KM, GAP_FACTOR * bbox_diagonal(bbox(main[0])))
    selected, boxes = [main], [bbox(main[0])]
    remaining = [p for p in projected if p is not main]
    found = True
    while found:
        found = False
        for polygon in list(remaining):
            box = bbox(polygon[0])
            if any(bbox_gap(box, other) <= max_gap for other in boxes):
                selected.append(polygon)
                boxes.append(box)
                remaining.remove(polygon)
                found = True
    return selected


def build_outline(polygons, bounds=None, lakes=()):
    """Outline as {"size": [w, h], "fill": area, "d": path}; the longer side is OUTLINE_SIZE.

    `lakes` (lon/lat polygons) are added as "lakes" path, cut out of the outline by the app;
    size and fill then cover only the land."""
    if bounds:
        polygons = [p for p in polygons if inside(p, bounds)]
    center = _center(polygons)
    parts = select_main_parts(_project(polygons, center))
    lakes = _project(lakes, center)
    min_x, min_y, max_x, max_y = bbox(land_points(parts, lakes)) if lakes else merge_bboxes(bbox(p[0]) for p in parts)
    scale = OUTLINE_SIZE / max(max_x - min_x, max_y - min_y)

    def to_path(projected):
        in_svg = [
            [[((x - min_x) * scale, (max_y - y) * scale) for x, y in ring] for ring in polygon]
            for polygon in projected
        ]
        return polygons_to_path(in_svg, POINT_SPACING)

    size = [round((max_x - min_x) * scale, 1), round((max_y - min_y) * scale, 1)]
    # area covered by the outline in SVG units², used to show countries in relative size
    fill = sum(polygon_area(p) for p in parts) * scale * scale
    outline = {"size": size, "fill": round(fill), "d": to_path(parts)}
    if lakes:
        outline["fill"] = round(fill * land_share(parts, lakes))
        outline["lakes"] = to_path(lakes)
    return outline
