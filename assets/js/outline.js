import { outlineScale } from "./outline-size.js";
import { createSvg } from "./svg.js";

const PADDING = 4;
const FRAME = 100; // longer side of every outline (see tools/outlines.py)

let nextId = 0; // for the ids of masks, unique on a page with many outlines

/**
 * SVG showing a country outline.
 * By default every outline fills the frame; with `showSize` it is scaled
 * to hint at the size of the country (see outline-size.js).
 */
export function createOutline(country, { showSize = false, sizeCurve } = {}) {
  const [width, height] = country.outline.size;
  const svg = createSvg("svg", { class: "outline", role: "img", "aria-label": "Umriss" });
  const shape = createShape(svg, country.outline);

  if (showSize) {
    const scale = outlineScale(country, sizeCurve);
    const x = (FRAME - width * scale) / 2;
    const y = (FRAME - height * scale) / 2;
    const group = createSvg("g", { transform: `translate(${x} ${y}) scale(${scale})` });
    group.append(...shape);
    svg.append(group);
    svg.setAttribute("viewBox", `${-PADDING} ${-PADDING} ${FRAME + 2 * PADDING} ${FRAME + 2 * PADDING}`);
  } else {
    svg.append(...shape);
    svg.setAttribute("viewBox", `${-PADDING} ${-PADDING} ${width + 2 * PADDING} ${height + 2 * PADDING}`);
  }
  return svg;
}

/**
 * The outline path; with lakes (Michigan) the lakes are cut out and their shores drawn.
 * The definitions of mask and clip path go into `svg`.
 */
function createShape(svg, outline) {
  const path = createSvg("path", { d: outline.d });
  if (!outline.lakes) return [path];

  const id = `outline-${nextId++}`;
  const mask = createSvg("mask", { id: `${id}-water`, maskUnits: "userSpaceOnUse" });
  mask.append(
    createSvg("rect", { x: -FRAME, y: -FRAME, width: 3 * FRAME, height: 3 * FRAME, fill: "#fff" }),
    createSvg("path", { class: "lake-cut", d: outline.lakes }),
  );
  const clip = createSvg("clipPath", { id: `${id}-land` });
  clip.append(createSvg("path", { d: outline.d }));
  const defs = createSvg("defs");
  defs.append(mask, clip);
  svg.append(defs);

  path.setAttribute("mask", `url(#${id}-water)`);
  const shores = createSvg("path", { class: "lake-shore", d: outline.lakes, "clip-path": `url(#${id}-land)` });
  return [path, shores];
}
