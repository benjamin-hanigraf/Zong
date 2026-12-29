// Metronome tab (Drums mode).
import { useEffect, useRef, useState } from "react";
import { hasOpenLayer, isShown, isTypingTarget } from "../lib/keys.js";
import { FONT } from "../lib/constants.js";
import { stripAltTitle } from "../lib/songText.js";
import { Tamil } from "../components/Tamil.jsx";
import { BeatAccentControl, Knob, SubdivisionIcon } from "../components/metronome.jsx";
import { TimeSigPicker } from "../components/shared.jsx";

/* =========================================================================
   Metronome tab (Drums mode's first page). Settings/Piano buttons removed
   per Altar spec — Settings now lives only in the bottom-nav Settings tab.
   ========================================================================= */
export function MetronomeScreen({ engine, onUpdateSongAccents, onUpdateSongSubdivision, onLongPressTitle, mouseControl = false, C }) {
  const { bpm, setBpm, timeSig, setTimeSig, accents, setAccents, subdivision, setSubdivision, toggle, tapTempo, loadedSong } = engine;
  const [editingBpm, setEditingBpm] = useState(false);
  const [bpmDraft, setBpmDraft] = useState("");
  const longPressTimerRef = useRef(null);

  const startTitleTouch = () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => { if (onLongPressTitle) onLongPressTitle(); }, 500);
  };
  const clearTitleTouch = () => { if (longPressTimerRef.current) { clearTimeout(longPressTimerRef.current); longPressTimerRef.current = null; } };

  // Keyboard (Mac / PC): Space start / stop, ↑ ↓ tempo (Shift = 10), T tap tempo, M silence / restore every beat.
  // Ignored while a dialog is open, while typing, and for keys that a focused button or the tempo slider already handles.
  const pageRef = useRef(null);
  const latest = useRef({});
  latest.current = { bpm, setBpm, toggle, tapTempo, toggleMuted: engine.toggleMuted };
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || hasOpenLayer()) return;
      if (!pageRef.current || !isShown(pageRef.current)) return;
      const t = e.target;
      if (isTypingTarget(t)) return;
      const onControl = /^(BUTTON|A|SELECT)$/.test(t?.tagName || "") || t?.getAttribute?.("role") === "slider";
      const L = latest.current;
      if (e.key === " " && !onControl) { e.preventDefault(); L.toggle(); }
      else if ((e.key === "t" || e.key === "T") && !e.repeat) { e.preventDefault(); L.tapTempo(e); }
      else if ((e.key === "m" || e.key === "M") && !e.repeat) { e.preventDefault(); L.toggleMuted(); }
      else if ((e.key === "ArrowUp" || e.key === "ArrowDown") && !onControl) { e.preventDefault(); L.setBpm(Math.round(L.bpm) + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1), true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Mouse as a foot controller (Settings → Mouse). On this page the mouse is just three buttons and never a pointer:
  //   left click = tap tempo · right click = start / stop · wheel = a tiny tempo nudge (±1 BPM, at most once per 300 ms).
  // Every other mouse event is swallowed before it reaches the page, so a click can never press an on-screen button, the dial
  // or the bottom bar, wherever the pointer happens to be. Fingers / pens are untouched. A dialog that is open gets a normal mouse.
  // (A mouse's DPI button never reaches the browser.) Registered on `document` in the capture phase, after audio.js's gesture
  // listeners, so audio is still unlocked by these clicks.
  const mouseOn = useRef(mouseControl);
  mouseOn.current = mouseControl;
  useEffect(() => {
    const active = () => mouseOn.current && !hasOpenLayer() && pageRef.current && isShown(pageRef.current);
    let lastType = "";
    let lastNudge = 0;
    const eat = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    const onPointerDown = (e) => {
      lastType = e.pointerType;
      if (e.pointerType !== "mouse" || !active()) return;
      eat(e);
      const L = latest.current;
      if (e.button === 0) L.tapTempo(e);
      else if (e.button === 2) L.toggle();
    };
    // Everything else a mouse press produces (pointerup, the compatibility mouse events, click, double click, menu) is swallowed.
    const swallow = (e) => {
      const fromMouse = e.type.startsWith("pointer") ? e.pointerType === "mouse" : lastType === "mouse";
      if (fromMouse && active()) eat(e);
    };
    const onWheel = (e) => {
      if (!active() || e.ctrlKey) return;
      e.preventDefault();
      const now = performance.now();
      if (!e.deltaY || now - lastNudge < 300) return;
      lastNudge = now;
      const L = latest.current;
      L.setBpm(Math.round(L.bpm) + (e.deltaY < 0 ? 1 : -1), true);
    };
    const types = ["pointerup", "pointercancel", "mousedown", "mouseup", "click", "dblclick", "auxclick", "contextmenu"];
    document.addEventListener("pointerdown", onPointerDown, true);
    types.forEach((t) => document.addEventListener(t, swallow, true));
    document.addEventListener("wheel", onWheel, { capture: true, passive: false });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      types.forEach((t) => document.removeEventListener(t, swallow, true));
      document.removeEventListener("wheel", onWheel, { capture: true });
    };
  }, []);

  const changeAccents = (next) => { const merged = engine.editAccents(next); if (loadedSong) onUpdateSongAccents(loadedSong.id, merged); };
  const cycleSubdivision = () => {
    const next = (subdivision % 3) + 1;
    setSubdivision(next);
  };

  // The page lays itself out for the room it has: stacked when it is taller than wide, two columns (controls | dial) when it is wider
  // than tall; the dial shrinks to what fits so nothing overlaps or runs off the screen at any size.
  const [box, setBox] = useState({ w: 390, h: 700 });
  const boxObserver = useRef(null);
  const setPageEl = (el) => {
    pageRef.current = el;
    boxObserver.current?.disconnect();
    boxObserver.current = null;
    if (!el) return;
    const measure = () => setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    boxObserver.current = ro;
  };
  const sideBySide = box.w > box.h;
  const compact = box.h < 640;
  // The dial takes whatever room is left once the title, tempo and buttons have theirs: it is measured, never guessed, so a long
  // song title or a small screen (iPhone SE / 6s) can never squash it or push the buttons under the bottom bar.
  const [slot, setSlot] = useState({ w: 268, h: 268 });
  const slotObserver = useRef(null);
  const setSlotEl = (el) => {
    slotObserver.current?.disconnect();
    slotObserver.current = null;
    if (!el) return;
    const measure = () => setSlot((v) => (v.w === el.clientWidth && v.h === el.clientHeight ? v : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    slotObserver.current = ro;
  };
  const knobSize = Math.round(Math.max(84, Math.min(268, slot.w - 4, slot.h - 4)));
  const pad = sideBySide ? "12px 20px" : compact ? "20px 20px 14px" : "50px 20px 24px";
  const column = { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", gap: sideBySide ? 14 : 0, minWidth: 0 };

  return (
    <div ref={setPageEl} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, display: "flex", flexDirection: sideBySide ? "row" : "column", alignItems: "center", justifyContent: sideBySide ? "center" : "space-between", gap: sideBySide ? 32 : 0, padding: pad, boxSizing: "border-box", overflow: "hidden" }}>
      {sideBySide ? (
        <>
          <div style={{ ...column, flex: "1 1 0", justifyContent: "center", maxWidth: 340 }}>
      <div onTouchStart={startTitleTouch} onTouchMove={clearTitleTouch} onTouchEnd={clearTitleTouch} onTouchCancel={clearTitleTouch}
        onMouseDown={startTitleTouch} onMouseUp={clearTitleTouch} onMouseLeave={clearTitleTouch}
        style={{ textAlign: "center", minHeight: 44, display: "flex", flexDirection: "column", justifyContent: "center", cursor: "pointer", maxWidth: 260, flexShrink: 0 }}>
        {loadedSong ? (
          <>
            <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.45, whiteSpace: "normal", wordBreak: "break-word", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden" }}><Tamil>{stripAltTitle(loadedSong.title)}</Tamil></div>
            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 10 }}>{loadedSong.artist}</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 22, fontWeight: 700 }}>Metronome</div>
            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 3 }}>BH</div>
          </>
        )}
      </div>

      <div style={{ textAlign: "center" }}>
        <input
          type="tel" inputMode="numeric" value={editingBpm ? bpmDraft : String(Math.round(bpm))}
          onFocus={() => { setEditingBpm(true); setBpmDraft(""); }}
          onChange={(e) => setBpmDraft(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
          onBlur={() => { const n = parseInt(bpmDraft, 10); if (!isNaN(n)) setBpm(n, true); setEditingBpm(false); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const next = Math.min(300, Math.max(30, Math.round(bpm) + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1)));
              setBpm(next, true); setBpmDraft(String(next));
            }
          }}
          className="bpm-number-input"
          style={{ fontSize: 60, fontWeight: 600, fontFamily: FONT, color: C.accent, fontVariantNumeric: "tabular-nums", lineHeight: "42px", background: "transparent", border: "none", textAlign: "center", width: 150, padding: 0, caretColor: "transparent" }}
        />
        <div style={{ fontSize: 11, letterSpacing: 2, color: C.textMuted, marginTop: 6 }}>BPM</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", maxWidth: 320 }}>
        <BeatAccentControl count={(timeSig.beats === 6 && timeSig.unit === 8) ? 4 : timeSig.beats} accents={engine.shownAccents} onChange={changeAccents} onToggleMuted={engine.toggleMuted} C={C} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, width: "100%", maxWidth: 320 }}>
        <TimeSigPicker value={timeSig} onChange={setTimeSig} fullWidth height={58} style={{ width: "100%" }} C={C} />
        <button onClick={cycleSubdivision} aria-label="Subdivision" style={{ width: "100%", height: 58, boxSizing: "border-box", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface2, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <SubdivisionIcon value={subdivision} size={19} color={C.text} />
        </button>
        <button onPointerDown={tapTempo} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); tapTempo(e); } }} style={{ width: "100%", height: 58, boxSizing: "border-box", fontFamily: FONT, fontSize: 14, letterSpacing: 1, fontWeight: 600, borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface2, color: C.text, display: "flex", alignItems: "center", justifyContent: "center" }}>
          TAP
        </button>
      </div>
          </div>
      <div ref={setSlotEl} style={{ flex: "1 1 0", minWidth: 0, minHeight: 0, alignSelf: "stretch", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ flexShrink: 0 }}><Knob value={bpm} onChange={(v) => setBpm(v, true)} size={knobSize} onToggle={toggle} C={C} /></div></div>

        </>
      ) : (
        <>
      <div onTouchStart={startTitleTouch} onTouchMove={clearTitleTouch} onTouchEnd={clearTitleTouch} onTouchCancel={clearTitleTouch}
        onMouseDown={startTitleTouch} onMouseUp={clearTitleTouch} onMouseLeave={clearTitleTouch}
        style={{ textAlign: "center", minHeight: 44, display: "flex", flexDirection: "column", justifyContent: "center", cursor: "pointer", maxWidth: 260, flexShrink: 0 }}>
        {loadedSong ? (
          <>
            <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.45, whiteSpace: "normal", wordBreak: "break-word", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden" }}><Tamil>{stripAltTitle(loadedSong.title)}</Tamil></div>
            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 10 }}>{loadedSong.artist}</div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 22, fontWeight: 700 }}>Metronome</div>
            <div style={{ fontSize: 13, color: C.textMuted, marginTop: 3 }}>BH</div>
          </>
        )}
      </div>

      <div style={{ textAlign: "center" }}>
        <input
          type="tel" inputMode="numeric" value={editingBpm ? bpmDraft : String(Math.round(bpm))}
          onFocus={() => { setEditingBpm(true); setBpmDraft(""); }}
          onChange={(e) => setBpmDraft(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
          onBlur={() => { const n = parseInt(bpmDraft, 10); if (!isNaN(n)) setBpm(n, true); setEditingBpm(false); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              const next = Math.min(300, Math.max(30, Math.round(bpm) + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1)));
              setBpm(next, true); setBpmDraft(String(next));
            }
          }}
          className="bpm-number-input"
          style={{ fontSize: 60, fontWeight: 600, fontFamily: FONT, color: C.accent, fontVariantNumeric: "tabular-nums", lineHeight: "42px", background: "transparent", border: "none", textAlign: "center", width: 150, padding: 0, caretColor: "transparent" }}
        />
        <div style={{ fontSize: 11, letterSpacing: 2, color: C.textMuted, marginTop: 6 }}>BPM</div>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", maxWidth: 320 }}>
        <BeatAccentControl count={(timeSig.beats === 6 && timeSig.unit === 8) ? 4 : timeSig.beats} accents={engine.shownAccents} onChange={changeAccents} onToggleMuted={engine.toggleMuted} C={C} />
      </div>

      <div ref={setSlotEl} style={{ flex: "1 1 0", minWidth: 0, minHeight: 0, alignSelf: "stretch", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ flexShrink: 0 }}><Knob value={bpm} onChange={(v) => setBpm(v, true)} size={knobSize} onToggle={toggle} C={C} /></div></div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, width: "100%", maxWidth: 320 }}>
        <TimeSigPicker value={timeSig} onChange={setTimeSig} fullWidth height={58} style={{ width: "100%" }} C={C} />
        <button onClick={cycleSubdivision} aria-label="Subdivision" style={{ width: "100%", height: 58, boxSizing: "border-box", borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface2, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <SubdivisionIcon value={subdivision} size={19} color={C.text} />
        </button>
        <button onPointerDown={tapTempo} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) { e.preventDefault(); tapTempo(e); } }} style={{ width: "100%", height: 58, boxSizing: "border-box", fontFamily: FONT, fontSize: 14, letterSpacing: 1, fontWeight: 600, borderRadius: 10, border: `1px solid ${C.border}`, background: C.surface2, color: C.text, display: "flex", alignItems: "center", justifyContent: "center" }}>
          TAP
        </button>
      </div>
        </>
      )}
    </div>
  );
}
