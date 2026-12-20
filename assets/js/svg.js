const SVG_NS = "http://www.w3.org/2000/svg";

/** Creates an SVG element with the given attributes. */
export function createSvg(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

/** Turns [x, y, w, h] into a viewBox string. */
export function toViewBox(box) {
  return box.join(" ");
}
