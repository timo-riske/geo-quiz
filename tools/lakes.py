"""Large lakes drawn on top of a map of states.

The Natural Earth states reach into the lakes up to the border in the water (Michigan covers half of
Lake Michigan), so without the lakes the Great Lakes states look like big blobs.
"""
from geo.geometry import (bbox, bboxes_overlap, feature_polygons, point_in_polygon, polygon_area, polygons_bbox,
                          sample_grid)
from outlines import area_km2


SAMPLES = 12  # per side of the grid of test points in a bay


def _is_part_of(polygon, lake):
    """Whether most of `polygon` lies in `lake` (Georgian Bay in Lake Huron; they share the shore)."""
    points = [point for point in sample_grid(bbox(polygon[0]), SAMPLES) if point_in_polygon(point, polygon)]
    outer = [lake[0]]
    return bool(points) and sum(point_in_polygon(point, outer) for point in points) > len(points) / 2


def large_lakes(lake_features, around, min_area_km2):
    """Polygons (lon/lat) of the lakes in the `around` box with at least `min_area_km2`.

    Natural Earth has some bays both as lakes of their own and as part of their lake; drawn twice,
    they would cancel out (fill-rule evenodd, needed for the islands), so they are left out."""
    lakes = []
    for feature in lake_features:
        polygons = feature_polygons(feature)
        if bboxes_overlap(polygons_bbox(polygons), around) and area_km2(polygons) >= min_area_km2:
            lakes.extend(polygons)
    lakes.sort(key=polygon_area, reverse=True)
    kept = []
    for polygon in lakes:
        if not any(bboxes_overlap(bbox(polygon[0]), bbox(lake[0])) and _is_part_of(polygon, lake) for lake in kept):
            kept.append(polygon)
    return kept


def lakes_in(lakes, polygons):
    """The lakes that may touch an area (by bounding box)."""
    box = polygons_bbox(polygons)
    return [lake for lake in lakes if bboxes_overlap(bbox(lake[0]), box)]
