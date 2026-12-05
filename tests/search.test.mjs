// Run with: npm test — typo / spelling tolerance of the song search.
import assert from "node:assert/strict";
import { editDistance, normalizeText, rankSongs, soundKey, textSearchScore } from "../src/lib/fuzzySearch.js";

const song = (title, artist = "") => ({ id: title, title, artist });
const hits = (list, q) => rankSongs(list, q).map((s) => s.title);

assert.equal(normalizeText("  Café  Déjà-vu!! "), "cafe deja vu");
assert.equal(editDistance("abcd", "abdc"), 1);          // swapped letters
assert.equal(editDistance("kitten", "sitting", 2), 3);  // gives up past the limit
assert.equal(soundKey("thevan"), soundKey("devan"));
assert.equal(soundKey("paavam"), soundKey("pavam"));

const songs = [song("Way Maker", "Sinach"), song("Oceans (Where Feet May Fail)", "Hillsong"), song("Good Good Father", "Chris Tomlin"),
  song("தேவன் என் பெலன்", "John Jebaraj"), song("Ummai Aarathippen", "Fr. Berchmans"), song("Nandri Nandri", ""), song("Yesuve Yesuve", "")];

assert.deepEqual(hits(songs, "way"), ["Way Maker"]);
assert.deepEqual(hits(songs, "way makr"), ["Way Maker"]);            // missing letter
assert.deepEqual(hits(songs, "wya maker"), ["Way Maker"]);           // swapped letters
assert.deepEqual(hits(songs, "fathr good"), ["Good Good Father"]);   // any order, a typo
assert.deepEqual(hits(songs, "ocens"), ["Oceans (Where Feet May Fail)"]);
assert.ok(hits(songs, "where feet").includes("Oceans (Where Feet May Fail)"));
assert.deepEqual(hits(songs, "hilsong"), ["Oceans (Where Feet May Fail)"]);  // artist, typo
assert.deepEqual(hits(songs, "devan"), ["தேவன் என் பெலன்"]);          // Tanglish finds Tamil script
assert.deepEqual(hits(songs, "thevan"), ["தேவன் என் பெலன்"]);
assert.deepEqual(hits(songs, "தேவன்"), ["தேவன் என் பெலன்"]);          // and Tamil finds itself
assert.deepEqual(hits(songs, "umai arathipen"), ["Ummai Aarathippen"]);   // spelling variants
assert.deepEqual(hits(songs, "nanri"), ["Nandri Nandri"]);
assert.deepEqual(hits(songs, "yesuve"), ["Yesuve Yesuve"]);

// short queries stay strict; unrelated queries find nothing; nothing typed shows everything
assert.deepEqual(hits(songs, "wax"), []);
assert.deepEqual(hits(songs, "zzzz"), []);
assert.equal(hits(songs, "").length, songs.length);
// plain-text matches rank above fuzzy ones
const order = hits([song("Mighty Save"), song("Night Light"), song("Might")], "might");
assert.equal(order[0], "Might");
assert.ok(textSearchScore("Sunday Evening Team", "sundy") > 0);
console.log("search: all checks passed");
