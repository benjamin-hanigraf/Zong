// Shared Web Audio context, piano / metronome sample loading, silent-switch unlock.
import { isNativePlatform } from "../nativeMetronome";

export const SILENT_VIDEO_SRC = "data:video/mp4;base64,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";

// Shared iOS audio-unlock hack: playing a muted silent video from within a
// user-gesture call stack unlocks WebAudio playback for the whole page
// (including when the ring/silent switch is on, or the app is opened
// standalone from the home screen). Previously only PianoScreen did this
// locally, so the metronome stayed silent until the user visited Piano and
// pressed a key. Calling this once, from any first gesture, unlocks audio
// for every audio-producing feature in the app.
let __sharedSilentVideoEl = null;

let __audioUnlocked = false;

// (Re)starts the silent video. iOS pauses it whenever the page is hidden, another app takes the audio, or the phone locks; if it
// stays paused the page's audio session falls back to a category the mute switch and the system can silence at any time.
function keepSilentVideoPlaying() {
  const v = __sharedSilentVideoEl;
  if (!v) return;
  if (!v.paused && !v.ended) return;
  try { v.play().catch(() => { }); } catch { }
}

function createSilentVideo() {
  const v = document.createElement("video");
  v.src = SILENT_VIDEO_SRC;
  // Deliberately NOT muted: iOS only promotes the page's audio session to the "playback" category (which ignores the hardware silent
  // switch) for an actually-playing, unmuted video element.
  v.muted = false;
  v.volume = 0.01;
  v.loop = true;
  v.playsInline = true;
  v.setAttribute("loop", "");
  v.setAttribute("playsinline", "");
  v.setAttribute("webkit-playsinline", "");
  v.style.position = "fixed";
  v.style.width = "1px";
  v.style.height = "1px";
  v.style.opacity = "0";
  v.style.pointerEvents = "none";
  v.addEventListener("ended", () => { v.currentTime = 0; v.play().catch(() => { }); });
  // Something (an interruption, the OS) paused it: bring it straight back while the app is on screen.
  v.addEventListener("pause", () => { if (document.visibilityState === "visible") setTimeout(keepSilentVideoPlaying, 150); });
  document.body.appendChild(v);
  return v;
}

export function unlockAudioPlayback() {
  // The native app owns the audio session (AVAudioSession .playback); this PWA-only workaround would only fight it.
  if (isNativePlatform()) return;
  installAudioSafetyNets();
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { }
  try {
    if (!__sharedSilentVideoEl) __sharedSilentVideoEl = createSilentVideo();
    __sharedSilentVideoEl.loop = true;
    __audioUnlocked = true;
    keepSilentVideoPlaying();
  } catch {
    __audioUnlocked = false;
  }
}

/* =========================================================================
   Keeping the shared AudioContext running
   iOS suspends or "interrupts" the context for many reasons (a call, a notification, Siri, another app, the screen locking, the silent
   video being paused) and resume() can even hang forever. Nothing in the app suspends it on purpose any more; instead everything below
   brings it back: on every touch / key press, whenever the app returns to the screen, on every state change, and from a watchdog that
   also rebuilds the context if it ever stops advancing.
   ========================================================================= */
let _inflight = null;   // { ctx, p }: the resume attempt currently waiting

// Resolves true when the context is running. Each attempt is time-limited, so a resume() that never answers (iOS does this) can't
// block anything. `force` starts a fresh resume() even while an earlier one hangs: used from real user gestures (touch end, click,
// key press) — the only moments iOS reliably honours a resume, which a pointerdown / timer-initiated attempt may have been refused.
export function ensureAudioRunning(ctx = getSharedAudioContext(), timeoutMs = 1500, force = false) {
  if (!ctx || ctx.state === "closed") return Promise.resolve(false);
  if (ctx.state === "running") return Promise.resolve(true);
  if (_inflight && _inflight.ctx === ctx && !force) return _inflight.p;
  const p = new Promise((resolve) => {
    const done = () => resolve(ctx.state === "running");
    const timer = setTimeout(done, timeoutMs);
    try { ctx.resume().then(() => { clearTimeout(timer); done(); }, () => { clearTimeout(timer); done(); }); }
    catch { clearTimeout(timer); done(); }
  });
  const entry = { ctx, p };
  _inflight = entry;
  p.then(() => { if (_inflight === entry) _inflight = null; });
  return p;
}

const GESTURES = new Set(["touchend", "pointerup", "mouseup", "click", "keydown"]);
let _installed = false;
let _lastTick = 0, _lastTime = 0, _stalledTicks = 0;
const _ctxListeners = new Set();   // called with the new context whenever the shared one is rebuilt
export const onAudioContextReplaced = (fn) => { _ctxListeners.add(fn); return () => _ctxListeners.delete(fn); };

function wake(e) {
  if (document.visibilityState !== "visible") return;
  keepSilentVideoPlaying();
  const ctx = _sharedAudioCtx;
  if (ctx && ctx.state !== "running") ensureAudioRunning(ctx, 1500, !!e && GESTURES.has(e.type));
}

function watchdog() {
  const ctx = _sharedAudioCtx;
  if (!ctx || document.visibilityState !== "visible") { _stalledTicks = 0; return; }
  keepSilentVideoPlaying();
  if (ctx.state !== "running") { _stalledTicks = 0; ensureAudioRunning(ctx); return; }
  // "running" but the clock isn't moving: the output device has stalled (seen after Bluetooth / route changes on iOS).
  if (ctx.currentTime === _lastTime && _lastTick) {
    _stalledTicks++;
    if (_stalledTicks === 2) { try { ctx.suspend().then(() => ctx.resume()).catch(() => { }); } catch { } }
    else if (_stalledTicks >= 5) { _stalledTicks = 0; replaceSharedAudioContext(); }
  } else _stalledTicks = 0;
  _lastTime = ctx.currentTime;
  _lastTick = Date.now();
}

function installAudioSafetyNets() {
  if (_installed || typeof document === "undefined") return;
  _installed = true;
  // Any touch or key press is a user gesture, the one moment iOS always lets audio start again.
  ["pointerdown", "pointerup", "touchend", "mouseup", "keydown", "click"].forEach((t) => document.addEventListener(t, wake, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("pageshow", wake);
  window.addEventListener("focus", wake);
  setInterval(watchdog, 1000);
}

function replaceSharedAudioContext() {
  const old = _sharedAudioCtx;
  _sharedAudioCtx = null;
  try { old?.close().catch(() => { }); } catch { }
  const fresh = getSharedAudioContext();
  ensureAudioRunning(fresh);
  _ctxListeners.forEach((fn) => { try { fn(fresh); } catch { } });
}

/* Screen wake lock: auto-lock would otherwise suspend the page (and the sound) mid-song. Several features may hold it at once. */
const _wakeHolders = new Set();
let _wakeSentinel = null;
async function syncWakeLock() {
  if (typeof navigator === "undefined" || !navigator.wakeLock) return;
  if (_wakeHolders.size === 0) {
    const s = _wakeSentinel; _wakeSentinel = null;
    try { await s?.release(); } catch { }
    return;
  }
  if (_wakeSentinel || document.visibilityState !== "visible") return;
  try {
    const s = await navigator.wakeLock.request("screen");
    if (_wakeHolders.size === 0) { try { await s.release(); } catch { } return; }
    _wakeSentinel = s;
    s.addEventListener("release", () => { if (_wakeSentinel === s) _wakeSentinel = null; });
  } catch { }
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") syncWakeLock(); });
export const holdWakeLock = (who) => { _wakeHolders.add(who); syncWakeLock(); };
export const releaseWakeLock = (who) => { _wakeHolders.delete(who); syncWakeLock(); };

/* =========================================================================
   Shared Audio Assets & Loader (Piano samples & Metronome WAVs)
   ========================================================================= */
let _sharedAudioCtx = null;

export function getSharedAudioContext() {
  if (!_sharedAudioCtx || _sharedAudioCtx.state === "closed") {
    const AudioCtxCls = window.AudioContext || window.webkitAudioContext;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch { }
    try {
      _sharedAudioCtx = new AudioCtxCls({ latencyHint: "interactive", sampleRate: 44100 });
    } catch {
      _sharedAudioCtx = new AudioCtxCls({ latencyHint: "interactive" });
    }
    const ctx = _sharedAudioCtx;
    // Whenever the context leaves "running" while the app is on screen, bring it back (also called from the page-level handlers).
    ctx.addEventListener("statechange", () => {
      if (ctx === _sharedAudioCtx && ctx.state !== "running" && ctx.state !== "closed" && document.visibilityState === "visible") ensureAudioRunning(ctx);
    });
    installAudioSafetyNets();
  }
  return _sharedAudioCtx;
}

const PIANO_SAMPLE_DEFS = [
  { name: "C2", midi: 36 }, { name: "Ds2", midi: 39 }, { name: "Fs2", midi: 42 }, { name: "A2", midi: 45 },
  { name: "C3", midi: 48 }, { name: "Ds3", midi: 51 }, { name: "Fs3", midi: 54 }, { name: "A3", midi: 57 },
  { name: "C4", midi: 60 }, { name: "Ds4", midi: 63 }, { name: "Fs4", midi: 66 }, { name: "A4", midi: 69 },
];

let _nativeNoteId = 0;
export const nextNativeNoteId = () => ++_nativeNoteId;

// unique id per native piano voice
export let _pianoBuffers = null;

// { [name]: { buffer: AudioBuffer, midi: number } }
export let _metronomeBuffers = null;

// { hi: AudioBuffer, low: AudioBuffer }
let _audioLoadingPromise = null;

// fetch + decode one file; retried a few times with a growing pause (flaky mobile networks, a service worker mid-update).
async function fetchDecoded(ctx, url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await ctx.decodeAudioData(await res.arrayBuffer());
    } catch {
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 400 * (i + 1) * (i + 1)));
    }
  }
  return null;
}

export function loadAudioSamples(ctx) {
  if (_audioLoadingPromise) return _audioLoadingPromise;
  _audioLoadingPromise = (async () => {
    const [pianoResults, mHi, mLow] = await Promise.all([
      Promise.all(PIANO_SAMPLE_DEFS.map(async ({ name, midi }) => ({ name, midi, buf: await fetchDecoded(ctx, `/tones/${name}.mp3`) }))),
      fetchDecoded(ctx, "/tones/m_hi.wav"),
      fetchDecoded(ctx, "/tones/m_low.wav"),
    ]);
    const pMap = {};
    pianoResults.forEach(({ name, midi, buf }) => { if (buf) pMap[name] = { buffer: buf, midi }; });
    const complete = pianoResults.every((r) => r.buf) && mHi && mLow;
    // Anything missing: forget this attempt so the next use retries (instead of staying without those sounds until a reload).
    if (!complete) setTimeout(() => { _audioLoadingPromise = null; }, 0);
    // Keep whatever did load, and never replace a better earlier result with a worse one.
    if (!_pianoBuffers || Object.keys(pMap).length >= Object.keys(_pianoBuffers).length) _pianoBuffers = pMap;
    _metronomeBuffers = { hi: mHi || _metronomeBuffers?.hi || null, low: mLow || _metronomeBuffers?.low || null };
    return { piano: _pianoBuffers, metronome: _metronomeBuffers };
  })();
  return _audioLoadingPromise;
}

export function findNearestPianoSample(midi) {
  if (!_pianoBuffers) return null;
  let best = null;
  let minDist = Infinity;
  for (const def of PIANO_SAMPLE_DEFS) {
    const entry = _pianoBuffers[def.name];
    if (!entry) continue;
    const dist = Math.abs(midi - def.midi);
    if (dist < minDist) {
      minDist = dist;
      best = entry;
    }
  }
  return best;
}

/* =========================================================================
   Warm pad samples (public/tones/pad_<note>.mp3): one long sustained note every three semitones, looped while a
   chord is held. If the files are missing the built-in synthesised pad plays instead.
   ========================================================================= */
const PAD_LOOP_START = 3;    // seconds: the slow attack plays once, then 3 s – 11 s repeats
const PAD_LOOP_END = 11;
const PAD_CROSSFADE = 1;     // seconds blended at the loop seam so it never clicks

export const PAD_LOOP = { start: PAD_LOOP_START, end: PAD_LOOP_END };
let _padBuffers = null;      // { [name]: { buffer, midi } }
let _padLoading = null;

// Blends the end of the loop region into the material just before its start, so jumping back is seamless.
function makeLoopable(ctx, src) {
  const sr = src.sampleRate;
  const a = Math.round(PAD_LOOP_START * sr), b = Math.min(Math.round(PAD_LOOP_END * sr), src.length - 1), xf = Math.round(PAD_CROSSFADE * sr);
  if (b - a < 2 * xf || a < xf) return src;
  const out = ctx.createBuffer(src.numberOfChannels, src.length, sr);
  for (let c = 0; c < src.numberOfChannels; c++) {
    const d = out.getChannelData(c);
    d.set(src.getChannelData(c));
    for (let i = 0; i < xf; i++) {
      const t = i / xf;
      d[b - xf + i] = d[b - xf + i] * Math.cos(t * Math.PI / 2) + d[a - xf + i] * Math.sin(t * Math.PI / 2);
    }
  }
  return out;
}

export function loadPadSamples(ctx) {
  if (_padLoading) return _padLoading;
  _padLoading = (async () => {
    const results = await Promise.all(PIANO_SAMPLE_DEFS.map(async ({ name, midi }) => {
      try {
        const res = await fetch(`/tones/pad_${name}.mp3`);
        if (!res.ok) return null;
        const buf = await ctx.decodeAudioData(await res.arrayBuffer());
        return { name, midi, buffer: makeLoopable(ctx, buf) };
      } catch { return null; }
    }));
    const map = {};
    results.forEach((r) => { if (r) map[r.name] = { buffer: r.buffer, midi: r.midi }; });
    _padBuffers = Object.keys(map).length ? map : null;
    return _padBuffers;
  })();
  return _padLoading;
}

export const padSamplesReady = () => !!_padBuffers;

export function findNearestPadSample(midi) {
  if (!_padBuffers) return null;
  let best = null, minDist = Infinity;
  for (const def of PIANO_SAMPLE_DEFS) {
    const entry = _padBuffers[def.name];
    if (!entry) continue;
    const dist = Math.abs(midi - def.midi);
    if (dist < minDist) { minDist = dist; best = entry; }
  }
  return best;
}
