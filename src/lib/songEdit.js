// A song edited for ONE setlist. The setlist entry keeps `songEdit` — only the fields that differ from the original song — and the
// song as played in that setlist is the original with those fields laid over it. The original is never touched.
const SCALARS = ["title", "artist", "tempo", "timeSignature", "key", "keyQuality", "language", "description"];
const TEXTS = ["lyricsText", "chordsText", "chartText", "drumsText"];

export const withEdit = (song, edit) => (song && edit ? { ...song, ...edit, id: song.id } : song);

// What the editor saved (`data`) → the part that differs from `song` (null when nothing does). The four texts always travel
// together: their section headers must stay in step, so they are never split between the original and the edit.
// `prev` = the edit this setlist already had; `textsChanged` = whether the person actually touched the texts in the editor (the editor
// re-formats them on save, so comparing them to the original would wrongly look like an edit and freeze the original's texts).
export function diffEdit(song, data, prev = null, textsChanged = true) {
  const edit = {};
  SCALARS.forEach((k) => { if (String(data[k] ?? "") !== String(song[k] ?? "")) edit[k] = data[k]; });
  if (textsChanged) {
    if (TEXTS.some((k) => String(data[k] ?? "") !== String(song[k] ?? ""))) TEXTS.forEach((k) => { edit[k] = data[k] ?? ""; });
  } else if (prev && TEXTS.every((k) => k in prev)) TEXTS.forEach((k) => { edit[k] = prev[k]; });
  return Object.keys(edit).length ? edit : null;
}

// Short fingerprint of an edit, sent with the leader's position so followers notice a changed arrangement at once.
export function editRev(edit) {
  if (!edit) return "";
  const s = JSON.stringify(edit);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return `${s.length}:${h}`;
}
