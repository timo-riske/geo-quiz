"""Land of an area that reaches into lakes (a US state up to the border in Lake Michigan).

Works on projected polygons; approximations by points, good enough for drawing and size hints.
"""
from .geometry import bbox, bboxes_overlap, point_in_polygon, sample_grid

SAMPLES = 30  # per side of the grid of test points for the land share


def _in_any(point, polygons):
    x, y = point
    return any(
        box[0] <= x <= box[2] and box[1] <= y <= box[3] and point_in_polygon(point, polygon)
        for polygon, box in polygons
    )


def _with_boxes(polygons):
    return [(polygon, bbox(polygon[0])) for polygon in polygons]


def land_points(parts, lakes):
    """Points on the shore of the land: outline points not in a lake, lake points inside the area."""
    lakes = _with_boxes(lakes)
    parts = _with_boxes(parts)
    outline = [point for polygon, _ in parts for point in polygon[0] if not _in_any(point, lakes)]
    shores = [point for lake, _ in lakes for ring in lake for point in ring if _in_any(point, parts)]
    return outline + shores


def land_share(parts, lakes):
    """Share of the area that is land (not lake), from a grid of test points."""
    area = bbox([point for polygon in parts for point in polygon[0]])
    lakes = [(lake, box) for lake, box in _with_boxes(lakes) if bboxes_overlap(box, area)]
    parts = _with_boxes(parts)
    inside = [point for point in sample_grid(area, SAMPLES) if _in_any(point, parts)]
    if not inside:
        return 1.0
    return sum(not _in_any(point, lakes) for point in inside) / len(inside)
