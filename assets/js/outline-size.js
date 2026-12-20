/*
 * Relative size of an outline for the easier "show size" option.
 * Not to scale: a sigmoid over log10(area in km²) is nearly linear in the middle
 * and flattens out for tiny and huge countries (Russia and Brazil look about equal).
 */

// center: log10 of the area in the middle of the curve (≈ 160,000 km²); steepness: smaller = steeper
const WORLD_CURVE = { center: 5.2, steepness: 0.45 };
const MIN_SHARE = 0.03; // the smallest countries still get this share of the largest area
// area (in SVG units²) the largest countries cover in the 100 × 100 frame
const MAX_FILL = 4500;

function areaShare(areaKm2, { center, steepness }) {
  const x = Math.log10(areaKm2);
  return MIN_SHARE + (1 - MIN_SHARE) / (1 + Math.exp(-(x - center) / steepness));
}

/**
 * Scale factor (≤ 1) for an outline whose longer side is 100 units.
 * `curve` fits the sigmoid to the areas of a map (German states are much smaller).
 */
export function outlineScale(country, curve = WORLD_CURVE) {
  const targetFill = areaShare(country.area, curve) * MAX_FILL;
  // long thin countries (Chile) are limited by the frame, not by their area
  return Math.min(1, Math.sqrt(targetFill / country.outline.fill));
}
