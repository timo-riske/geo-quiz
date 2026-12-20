"""Helpers for polygons given as lists of rings, a ring being a list of (x, y)."""
import math


def feature_polygons(feature):
    """All polygons of a GeoJSON feature; each polygon is [outer ring, *holes]."""
    geometry = feature["geometry"]
    if geometry["type"] == "Polygon":
        return [geometry["coordinates"]]
    return geometry["coordinates"]


def bbox(points):
    xs = [x for x, _ in points]
    ys = [y for _, y in points]
    return min(xs), min(ys), max(xs), max(ys)


def polygons_bbox(polygons):
    """Box around the outer rings of polygons."""
    return bbox([point for polygon in polygons for point in polygon[0]])


def sample_grid(box, samples):
    """samples x samples points evenly spread over a (min_x, min_y, max_x, max_y) box."""
    min_x, min_y, max_x, max_y = box
    steps = [(i + 0.5) / samples for i in range(samples)]
    return [(min_x + sx * (max_x - min_x), min_y + sy * (max_y - min_y)) for sx in steps for sy in steps]


def bboxes_overlap(a, b):
    return a[0] <= b[2] and b[0] <= a[2] and a[1] <= b[3] and b[1] <= a[3]


def merge_bboxes(boxes):
    boxes = list(boxes)
    return (
        min(b[0] for b in boxes), min(b[1] for b in boxes),
        max(b[2] for b in boxes), max(b[3] for b in boxes),
    )


def bbox_center(box):
    return (box[0] + box[2]) / 2, (box[1] + box[3]) / 2


def bbox_diagonal(box):
    return math.hypot(box[2] - box[0], box[3] - box[1])


def bbox_gap(a, b):
    """Shortest distance between two boxes (0 if they overlap)."""
    dx = max(0, b[0] - a[2], a[0] - b[2])
    dy = max(0, b[1] - a[3], a[1] - b[3])
    return math.hypot(dx, dy)


def ring_area(ring):
    """Area enclosed by a ring (shoelace formula)."""
    total = 0.0
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        total += x1 * y2 - x2 * y1
    return abs(total) / 2


def polygon_area(polygon):
    outer, *holes = polygon
    return ring_area(outer) - sum(ring_area(h) for h in holes)


def _point_in_ring(point, ring):
    """Ray casting: is the point inside the ring?"""
    x, y = point
    inside = False
    for (x1, y1), (x2, y2) in zip(ring, ring[1:] + ring[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            inside = not inside
    return inside


def point_in_polygon(point, polygon):
    outer, *holes = polygon
    return _point_in_ring(point, outer) and not any(_point_in_ring(point, h) for h in holes)


def thin_ring(ring, min_distance):
    """Drops points closer than min_distance to the previously kept one.

    Returns None if fewer than three points remain (the ring is too small to draw).
    """
    kept = [ring[0]]
    for point in ring[1:]:
        if math.dist(point, kept[-1]) >= min_distance:
            kept.append(point)
    return kept if len(kept) >= 3 else None
