"""Projections for a map of states: one for the main part, one per inset (Alaska, Hawaii)."""
from geo.geometry import feature_polygons
from map_projection import WIDTH, local_projection
from outlines import inside


class StateProjections:
    """`for_state(id)` gives the projection a state (and its cities) is drawn with.

    Inset states get a small map of their own, placed into a frame on the main map
    (as on every map of the USA); `frames` are these frames [x, y, w, h].
    """

    def __init__(self, states, state_id, insets):
        self.insets = insets
        main = [p for f in states if state_id(f) not in insets for p in feature_polygons(f)]
        self.main = local_projection(main)
        self.main_polygons = main
        self._by_state = {}
        for feature in states:
            inset = insets.get(state_id(feature))
            if inset:
                left, top, width = inset["box"]
                self._by_state[state_id(feature)] = local_projection(
                    self.shown_polygons(feature, state_id),
                    center=inset["center"],
                    width=width * WIDTH,
                    offset=(left * WIDTH, top * self.main.height),
                )
        self.frames = [projection.frame() for projection in self._by_state.values()]

    def for_state(self, state):
        return self._by_state.get(state, self.main)

    def shown_polygons(self, feature, state_id):
        """The parts of a state drawn on the map (Hawaii without its far-off small islands)."""
        polygons = feature_polygons(feature)
        inset = self.insets.get(state_id(feature))
        return [p for p in polygons if inside(p, inset["bounds"])] if inset else polygons
