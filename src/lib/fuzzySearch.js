// Typo- and spelling-tolerant search for song titles, artists and setlist names.
//
// A query is split into words; every word must match something in the item. A word matches, from best to weakest, by:
//   3-4  plain text (the whole word, the start of a word, or inside a word of the item)
//   2  sound-alike (both sides folded to a rough phonetic key: th/dh, aa/a, b/p, g/k, zh/l ... so "devan" finds "Thevan")
//   1  fuzzy (a small number of typos — a wrong, missing, extra or swapped letter — on the phonetic keys, also against the
//      start of a longer word so half-typed words still match). Short words are never fuzzy.
// Tamil-script text is searched through its Tanglish transliteration as well as in its own script.
import { TAMIL_RANGE_RE, transliterateTanglish } from "./tanglish.js";

/** Lowercase, drop accents, turn everything that is not a letter / digit into a space. Tamil letters are kept. */
export function normalizeText(text) {
  return String(text ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9஀-௿]+/g, " ")
    .trim();
}

// Spelling variants of the same sound, folded together. Order matters: digraphs first.
const SOUND_RULES = [
  [/zh/g, "l"], [/ph/g, "p"], [/[td]h/g, "t"], [/kh|gh/g, "k"], [/sh|ch|tch/g, "s"], [/ck|q/g, "k"], [/x/g, "ks"], [/w/g, "v"],
  [/c(?=[eiy])/g, "s"], [/c/g, "k"],
  [/ai|ay|ei/g, "i"], [/ae/g, "e"], [/ou|ow|au/g, "o"],
  [/[aeiou]+/g, (m) => m[0]],             // a vowel run (aa, ee, oo, ...) is one vowel
  [/[bf]/g, "p"], [/d/g, "t"], [/g/g, "k"], [/[jzs]/g, "s"],
  [/h/g, ""], [/(.)\1+/g, "$1"],
];

/** A rough phonetic key of one Latin word. */
export function soundKey(word) {
  let w = String(word || "");
  for (const [re, to] of SOUND_RULES) w = w.replace(re, to);
  return w;
}

/** Edit distance counting a swap of two neighbouring letters as one edit; gives up (returns max + 1) past `max`. */
export function editDistance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2 = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

// True when b is a with two neighbouring letters swapped ("wya" for "way") — the one typo that is safe even on a 3-letter word.
function isSwap(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length - 1; i++) {
    if (a[i] !== b[i]) return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return false;
}

// How many typos a word of this length may carry.
const allowedEdits = (len) => (len < 4 ? 0 : len < 8 ? 1 : 2);

/** The searchable words of a piece of text (plus, for Tamil script, the words of its transliteration). */
export function searchWords(text) {
  const raw = String(text ?? "");
  const words = new Set(normalizeText(raw).split(" ").filter(Boolean));
  if (TAMIL_RANGE_RE.test(raw)) normalizeText(transliterateTanglish(raw)).split(" ").filter(Boolean).forEach((w) => words.add(w));
  return [...words].map((w) => ({ w, k: TAMIL_RANGE_RE.test(w) ? w : soundKey(w) }));
}

/** 0 (no match) .. 4 for one query word against the words of an item. */
function scoreWord(q, words) {
  const qk = TAMIL_RANGE_RE.test(q) ? q : soundKey(q);
  const edits = allowedEdits(qk.length);
  let best = 0;
  for (const { w, k } of words) {
    if (w === q) return 4;
    if (best < 3.5 && w.startsWith(q)) best = 3.5;
    else if (best < 3 && w.includes(q)) best = 3;
    if (best < 2 && qk.length >= 2 && k.includes(qk)) best = 2;
    if (best < 1 && q.length >= 3 && (isSwap(q, w) || isSwap(q, w.slice(0, q.length)))) best = 1;
    if (best < 1 && edits > 0 && qk.length >= 3) {
      if (editDistance(qk, k, edits) <= edits || editDistance(qk, k.slice(0, qk.length), edits) <= edits) best = 1;
    }
  }
  return best;
}

/** Score of a query against prepared words: 0 = no match, otherwise higher is better. */
export function scoreWords(words, query) {
  const qWords = normalizeText(query).slice(0, 60).split(" ").filter(Boolean);
  if (!qWords.length) return 1;
  let total = 0;
  for (const q of qWords) {
    const s = scoreWord(q, words);
    if (!s) return 0;
    total += s;
  }
  return total / qWords.length;
}

/** Same, for a plain string (a setlist name, ...). */
export const textSearchScore = (text, query) => scoreWords(searchWords(text), query);

const songWordsCache = new WeakMap();
const ALT_RE = /\[([^\]]*)\]|\((?!\s*\d+\s*\))([^)]*)\)/g;
function wordsOfSong(song) {
  const key = `${song.title}\u0000${song.artist}`;
  const hit = songWordsCache.get(song);
  if (hit && hit.key === key) return hit.words;
  const alts = [];
  String(song.title || "").replace(ALT_RE, (_, sq, rd) => { const inner = (sq ?? rd ?? "").trim(); if (inner) alts.push(inner); return ""; });
  const title = String(song.title || "").replace(ALT_RE, " ");
  const words = searchWords([title, ...alts, song.artist || ""].join(" "));
  songWordsCache.set(song, { key, words });
  return words;
}

/** 0 = no match; otherwise higher is better (1 = nothing typed). */
export const songSearchScore = (song, query) => scoreWords(wordsOfSong(song), query);

/** Songs that match, best match first (ties keep `tieBreak` order, or the given order). */
export function rankSongs(songs, query, tieBreak) {
  const scored = songs.map((song, i) => ({ song, i, s: songSearchScore(song, query) })).filter((x) => x.s > 0);
  scored.sort((a, b) => b.s - a.s || (tieBreak ? tieBreak(a.song, b.song) : a.i - b.i));
  return scored.map((x) => x.song);
}
