import assert from "node:assert/strict";
import { diffEdit, withEdit, editRev } from "../src/lib/songEdit.js";

const song = { id: "a", title: "Way Maker", artist: "Sinach", tempo: 68, timeSignature: "4/4", key: "E", keyQuality: "Major", language: "English", description: "", lyricsText: "-Verse\nx\n-Chorus\ny", chordsText: "-Verse\n1\n-Chorus\n4", chartText: "-Verse\n\n-Chorus\n", drumsText: "-Verse\n\n-Chorus\n" };

// nothing changed -> no edit
assert.equal(diffEdit(song, { ...song }), null);
// a tempo-only change stores only the tempo
assert.deepEqual(diffEdit(song, { ...song, tempo: 72 }), { tempo: 72 });
// string vs number tempo from the form is not a change
assert.equal(diffEdit(song, { ...song, tempo: "68" }), null);
// any text change stores all four texts together (their sections must stay in step)
const e = diffEdit(song, { ...song, lyricsText: "-Verse\nx\n-Chorus\ny\n-Chorus\ny" });
assert.deepEqual(Object.keys(e).sort(), ["chartText", "chordsText", "drumsText", "lyricsText"]);
// the edit is laid over the original; the id never changes; the original object is untouched
const eff = withEdit(song, { title: "Way Maker (short)", id: "zzz" });
assert.equal(eff.title, "Way Maker (short)"); assert.equal(eff.id, "a"); assert.equal(eff.artist, "Sinach"); assert.equal(song.title, "Way Maker");
assert.equal(withEdit(song, null), song);
// fingerprints: equal edits equal, different differ, none is ""
assert.equal(editRev(null), "");
assert.equal(editRev({ tempo: 72 }), editRev({ tempo: 72 }));
assert.notEqual(editRev({ tempo: 72 }), editRev({ tempo: 73 }));
console.log("songEdit: all checks passed");
// texts untouched in the editor: a tempo-only edit stays tempo-only, and an existing text edit is kept
assert.deepEqual(diffEdit(song, { ...song, tempo: 90, lyricsText: "reformatted" }, null, false), { tempo: 90 });
const prev = { lyricsText: "L", chordsText: "C", chartText: "H", drumsText: "D" };
assert.deepEqual(diffEdit(song, { ...song, tempo: 90, lyricsText: "reformatted" }, prev, false), { tempo: 90, ...prev });
console.log("songEdit (texts): ok");
