/*
 * Editing data/extra_cities.json from admin.html through the admin server (tools/geo_quiz_admin_server.py).
 */

/** True if the page is served by tools/geo_quiz_admin_server.py. */
export async function isAdminServer() {
  try {
    const response = await fetch("api/status", { cache: "no-store" });
    return response.ok && (await response.json()).admin === true;
  } catch {
    return false;
  }
}

async function post(path, entry) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(entry),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error);
}

/** Entry: { kind: "places", country, name } or { kind: "custom", name, country, lon, lat }. */
export function addCity(entry) {
  return post("api/extra-cities/add", entry);
}

/** Entry: { kind, country, name } as for addCity. */
export function removeCity(entry) {
  return post("api/extra-cities/remove", entry);
}

/** The entry of data/extra_cities.json a place from places.json belongs to. */
export function entryOf(place) {
  return place.source === "custom"
    ? { kind: "custom", country: place.country, name: place.name }
    : { kind: "places", country: place.country, name: place.nameEn };
}
