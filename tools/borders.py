"""Moves areas between countries of the Natural Earth data (config.AREA_TRANSFERS).

Natural Earth draws borders as they are held (Crimea with Russia); the quiz follows the
internationally recognised ones. An area is a polygon of the giving country, found by a point in it.
If it shares a stretch of border with a polygon of the receiving country, the two are joined
along it (no line through the country), otherwise it is added as a polygon of its own.
"""
import config


def point_in_ring(point, ring):
    x, y = point
    inside = False
    for (x1, y1, *_), (x2, y2, *_) in zip(ring, ring[-1:] + ring[:-1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            inside = not inside
    return inside


def multipolygon(feature):
    geometry = feature["geometry"]
    return geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]


def set_multipolygon(feature, polygons):
    feature["geometry"] = (
        {"type": "Polygon", "coordinates": polygons[0]} if len(polygons) == 1
        else {"type": "MultiPolygon", "coordinates": polygons}
    )


def open_ring(ring):
    """The points of a closed ring without the repeated last one, as tuples."""
    points = [tuple(point) for point in ring]
    return points[:-1] if points[0] == points[-1] else points


def shared_run(ring, others):
    """(start, length) of the one run of consecutive points of `ring` that are in `others`, or None."""
    flags = [point in others for point in ring]
    if all(flags) or not any(flags):
        return None
    start = next(i for i in range(len(ring)) if flags[i] and not flags[i - 1])
    length = 0
    while flags[(start + length) % len(ring)]:
        length += 1
    if sum(flags) != length:
        return None  # several separate stretches: not joined
    return start, length


def rotate(ring, start):
    return ring[start:] + ring[:start]


def join_rings(a, b):
    """
    The outer ring of two areas that share one stretch of border, or None.
    The shared stretch runs one way in `a` and the other way in `b`; its two ends stay.
    """
    a, b = open_ring(a), open_ring(b)
    run_a = shared_run(a, set(b))
    run_b = shared_run(b, set(a))
    if not run_a or not run_b or run_a[1] != run_b[1] or run_a[1] < 2:
        return None
    a = rotate(a, run_a[0])  # a: shared stretch first, s0 ... sk
    shared = a[:run_a[1]]
    b = rotate(b, run_b[0])
    if b[0] != shared[-1]:
        b = list(reversed(b))  # the two rings run the same way round
        b = rotate(b, b.index(shared[-1]))
    # b: sk ... s0, then the rest of b
    rest_b = b[run_b[1]:]
    joined = [shared[0], *rest_b, shared[-1], *a[run_a[1]:]]
    return [list(point) for point in joined + joined[:1]]


def transfer_area(features, source, target, point):
    by_code = {feature["properties"]["ADM0_A3"]: feature for feature in features}
    giving, receiving = multipolygon(by_code[source]), multipolygon(by_code[target])
    area = next((polygon for polygon in giving if point_in_ring(point, polygon[0])), None)
    if area is None:
        raise ValueError(f"AREA_TRANSFERS: no polygon of {source} contains {point}")
    set_multipolygon(by_code[source], [polygon for polygon in giving if polygon is not area])
    for index, polygon in enumerate(receiving):
        joined = join_rings(polygon[0], area[0])
        if joined:
            receiving[index] = [joined, *polygon[1:], *area[1:]]
            break
    else:
        receiving.append(area)
    set_multipolygon(by_code[target], receiving)


def apply_area_transfers(features):
    for source, target, point in config.AREA_TRANSFERS:
        transfer_area(features, source, target, point)
    return features
