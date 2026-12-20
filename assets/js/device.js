/** The touch checks that match on this device (names, for the badge in main.js). Empty: mouse only. */
export function touchChecks() {
  const checks = {
    "pointer: coarse": window.matchMedia("(pointer: coarse)").matches,
    "any-pointer: coarse": window.matchMedia("(any-pointer: coarse)").matches,
    maxTouchPoints: navigator.maxTouchPoints > 0,
    ontouchstart: "ontouchstart" in window,
  };
  return Object.keys(checks).filter((name) => checks[name]);
}

/**
 * True on devices that can be used with a finger (phones, tablets, touchscreens): there a tap is
 * not as precise as a mouse click, so the pin mode lets the pin be moved before it counts.
 * Several checks, because browsers disagree: some tablets report a fine main pointer (stylus,
 * keyboard cover), and Chrome's device emulation only sets some of these.
 */
export function usesTouch() {
  return touchChecks().length > 0;
}
