"""Turns projected polygons into SVG path data."""
from .geometry import thin_ring


def polygons_to_path(polygons, min_distance):
    """SVG path data for polygons whose points are already in SVG coordinates."""
    parts = []
    for polygon in polygons:
        for ring in polygon:
            thinned = thin_ring(ring, min_distance)
            if thinned:
                parts.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in thinned) + "Z")
    return "".join(parts)


def format_box(box):
    """(min_x, min_y, max_x, max_y) -> [x, y, width, height] rounded for JSON."""
    return [round(box[0], 1), round(box[1], 1), round(box[2] - box[0], 1), round(box[3] - box[1], 1)]
