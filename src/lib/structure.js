// Legacy: songs used to carry a Structure (an ordered list of { s: section label, n: MD note }). The feature is gone; this only reads
// the old value (from this device, the server column or an imported file) so a song that still has one can be expanded once —
// see expandStructure in sections.js and its one-time caller in App.jsx.

/** Accepts an array or the JSON string stored on the server; returns clean [{ s, n }] rows (empty when there is none). */
export function cleanStructure(raw) {
  let v = raw;
  if (typeof v === "string") {
    if (!v.trim()) return [];
    try { v = JSON.parse(v); } catch { return []; }
  }
  if (!Array.isArray(v)) return [];
  return v
    .filter((r) => r && typeof r.s === "string" && r.s.trim())
    .slice(0, 200)
    .map((r) => ({ s: r.s.trim().slice(0, 80), n: typeof r.n === "string" ? r.n.slice(0, 400) : "" }));
}

/** The compact text kept on the server ("" when there is no structure). */
export function structureToJson(rows) {
  const clean = cleanStructure(rows);
  return clean.length ? JSON.stringify(clean.map((r) => (r.n ? r : { s: r.s }))) : "";
}
