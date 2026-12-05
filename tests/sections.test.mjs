// Run with: npm test — the one-time conversion of a song's old Structure into plainly repeated sections.
import assert from "node:assert/strict";
import { expandStructure, sectionList, tidySections } from "../src/sections.js";

const texts = {
  lyrics: "-Verse 1\nline one\n-Chorus\nsing it\n-Bridge\nhold on",
  chords: "-Verse 1\n[C]1\n-Chorus\n[G]4\n-Bridge\n[Am]6",
  chart: "-Verse 1\n-Chorus\n-Bridge\n",
  drums: "-Verse 1\nKick\n-Chorus\nSnare\n-Bridge\n",
};
const rows = [{ s: "Verse 1" }, { s: "Chorus" }, { s: "verse 1" }, { s: "Chorus" }, { s: "Bridge" }, { s: "Chorus" }];
const res = expandStructure(texts, rows);
assert.equal(res.changed, true);
for (const k of Object.keys(texts)) {
  assert.deepEqual(sectionList(res.texts[k]).map((e) => e.label), ["Verse 1", "Chorus", "Verse 1", "Chorus", "Bridge", "Chorus"], k);
}
assert.equal(res.texts.lyrics, "-Verse 1\nline one\n-Chorus\nsing it\n-Verse 1\nline one\n-Chorus\nsing it\n-Bridge\nhold on\n-Chorus\nsing it");
assert.equal(tidySections(res.texts).changed, false);   // all four texts already agree

// a section the Structure never used is kept after the played ones; no structure means no change
const extra = expandStructure({ ...texts, lyrics: texts.lyrics + "\n-Outro\nfade", chords: texts.chords + "\n-Outro\n", chart: texts.chart + "-Outro\n", drums: texts.drums + "-Outro\n" }, [{ s: "Chorus" }]);
assert.deepEqual(sectionList(extra.texts.lyrics).map((e) => e.label), ["Chorus", "Verse 1", "Bridge", "Outro"]);
assert.equal(expandStructure(texts, []).changed, false);
console.log("sections: all checks passed");
