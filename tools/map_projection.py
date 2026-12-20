"""Projections from degrees onto an SVG map (x from 0 to WIDTH, y downwards)."""
from geo.geometry import bbox, merge_bboxes
from geo.projection import lambert_azimuthal, natural_earth
from geo.svg_path import format_box, polygons_to_path

WIDTH = 1000.0
WHOLE_MAP = "World"  # key of the view showing the whole map (the app uses the same key)
POINT_SPACING = 0.3  # map units; smaller details are dropped


def grid(bounds, samples=20):
    """Points on a (min_lon, min_lat, max_lon, max_lat) grid; projections bend the edges."""
    min_lon, min_lat, max_lon, max_lat = bounds
    return [
        (min_lon + (max_lon - min_lon) * i / samples, min_lat + (max_lat - min_lat) * j / samples)
        for i in range(samples + 1)
        for j in range(samples + 1)
    ]


class MapProjection:
    """`project(lon, lat) -> (x, y)` (y up), scaled so that `extent` (lon/lat points) is `width` wide.

    `offset` moves the result, e.g. to put Alaska into a small frame of the US map.
    """

    def __init__(self, project, extent, margin=0.0, width=WIDTH, offset=(0.0, 0.0)):
        self.project = project
        xs, ys = zip(*(project(lon, lat) for lon, lat in extent))
        pad = (max(xs) - min(xs)) * margin
        self.min_x = min(xs) - pad
        self.max_y = max(ys) + pad
        self.scale = width / (max(xs) - min(xs) + 2 * pad)
        self.width = width
        self.height = (max(ys) - min(ys) + 2 * pad) * self.scale
        self.offset = offset

    def to_map(self, lon, lat):
        x, y = self.project(lon, lat)
        return (x - self.min_x) * self.scale + self.offset[0], (self.max_y - y) * self.scale + self.offset[1]

    def frame(self):
        """Area [x, y, w, h] the map covers (for insets)."""
        return format_box((self.offset[0], self.offset[1], self.offset[0] + self.width, self.offset[1] + self.height))

    def shape(self, polygons):
        """Path data and bounding box [x, y, w, h] of an area on the map."""
        projected = [[[self.to_map(lon, lat) for lon, lat in ring] for ring in polygon] for polygon in polygons]
        box = merge_bboxes(bbox(polygon[0]) for polygon in projected)
        return {"d": polygons_to_path(projected, POINT_SPACING), "box": format_box(box)}

    def view_box(self, bounds):
        """Map section [x, y, w, h] covering a (min_lon, min_lat, max_lon, max_lat) area."""
        return format_box(bbox([self.to_map(lon, lat) for lon, lat in grid(bounds)]))

    def full_box(self):
        return [0, 0, WIDTH, round(self.height, 1)]


# The world map (Natural Earth projection)
WORLD = MapProjection(natural_earth, grid((-180, -90, 180, 90)))


def local_projection(polygons, margin=0.03, center=None, **placement):
    """Map of one country: Lambert azimuthal equal-area, centred on it, fitted to its polygons.

    `center` is needed for areas across the date line (Alaska); `placement`: width and offset.
    """
    points = [point for polygon in polygons for ring in polygon for point in ring]
    if center is None:
        min_lon, min_lat, max_lon, max_lat = bbox(points)
        center = ((min_lon + max_lon) / 2, (min_lat + max_lat) / 2)
    return MapProjection(lambda lon, lat: lambert_azimuthal(lon, lat, *center), points, margin, **placement)
