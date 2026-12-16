// App chrome: toast and bottom navigation.
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Drum, Guitar, Layers, ListMusic, Mic, Settings as SettingsIcon } from "lucide-react";
import { FONT, MODES, MODE_META } from "../lib/constants.js";
import { MetronomeIcon, PianoIcon } from "./shared.jsx";

export function Toast({ message, C }) {
  if (!message) return null;
  return (
    <div style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: "calc(var(--nav-h) + 16px)", background: C.surface3, border: `1px solid ${C.borderStrong}`, padding: "10px 18px", borderRadius: 999, fontSize: 13.5, fontWeight: 600, zIndex: 300, whiteSpace: "nowrap", boxShadow: "0 8px 24px rgba(0,0,0,0.5)" }}>
      {message}
    </div>
  );
}

const MODE_ICON = { vocals: Mic, chords: Guitar, drums: Drum };
const HOLD_MS = 420;       // how long the Settings button is held before the two other modes pop up
const PICK_RADIUS = 36;    // a mode button is "under the finger" within this distance of its centre

/* Long-press the Settings button: the two OTHER modes pop up next to the finger as round icon buttons. Keep holding, slide onto one
   and let go to switch to that mode; letting go anywhere else cancels. A quick tap still just opens Settings. */
function useModeHold(mode, onPickMode, C) {
  const [pop, setPop] = useState(null);          // { x, y, items:[{id,cx,cy}], hover }
  const timer = useRef(null);
  const start = useRef(null);
  const shown = useRef(false);
  const suppressClick = useRef(false);
  const popRef = useRef(null);

  const hoverAt = (x, y) => {
    const p = popRef.current;
    if (!p) return null;
    let best = null, bestD = PICK_RADIUS;
    p.items.forEach((it) => { const d = Math.hypot(x - it.cx, y - it.cy); if (d <= bestD) { bestD = d; best = it.id; } });
    return best;
  };
  const clear = () => { clearTimeout(timer.current); timer.current = null; };
  const close = () => { popRef.current = null; setPop(null); shown.current = false; };

  const open = () => {
    if (!start.current) return;
    const { x, y } = start.current;
    const vw = window.innerWidth;
    const others = MODES.filter((m) => m !== mode);
    const mid = Math.min(Math.max(x, 84), vw - 84);
    const cy = Math.max(y - 96, 52);
    const items = others.map((id, i) => ({ id, cx: mid + (i === 0 ? -46 : 46), cy }));
    const next = { items, hover: null };
    popRef.current = next;
    shown.current = true;
    suppressClick.current = true;
    setPop(next);
    try { navigator.vibrate?.(12); } catch { }
  };

  const bind = {
    onPointerDown: (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      start.current = { x: e.clientX, y: e.clientY };
      suppressClick.current = false;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { }
      clear();
      timer.current = setTimeout(open, HOLD_MS);
    },
    onPointerMove: (e) => {
      if (!start.current) return;
      if (!shown.current) {
        // Moved away before the hold finished: this is a drag, not a long press.
        if (Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 14) clear();
        return;
      }
      const hover = hoverAt(e.clientX, e.clientY);
      if (popRef.current && popRef.current.hover !== hover) { popRef.current = { ...popRef.current, hover }; setPop(popRef.current); }
    },
    onPointerUp: (e) => {
      clear();
      if (shown.current) {
        const pick = hoverAt(e.clientX, e.clientY);
        close();
        if (pick) onPickMode?.(pick);
        setTimeout(() => { suppressClick.current = false; }, 400);   // the click that follows a long press must not open Settings
      }
      start.current = null;
    },
    onPointerCancel: () => { clear(); close(); start.current = null; suppressClick.current = false; },
    onContextMenu: (e) => e.preventDefault(),
  };

  const overlay = pop ? createPortal(
    <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 500, pointerEvents: "none", background: "rgba(0,0,0,0.35)" }}>
      {pop.items.map((it) => {
        const Icon = MODE_ICON[it.id];
        const meta = MODE_META[it.id];
        const hot = pop.hover === it.id;
        return (
          <div key={it.id} style={{ position: "absolute", left: it.cx - 30, top: it.cy - 30, width: 60, height: 60, borderRadius: "50%", boxSizing: "border-box", background: hot ? meta.accent : C.surface3, border: `2px solid ${hot ? meta.accent : C.borderStrong}`, display: "flex", alignItems: "center", justifyContent: "center", transform: hot ? "scale(1.22)" : "scale(1)", transition: "transform 110ms ease, background 110ms ease", boxShadow: "0 8px 24px rgba(0,0,0,0.55)" }}>
            <Icon size={26} color={hot ? "#000" : meta.accent} strokeWidth={2.1} />
          </div>
        );
      })}
    </div>, document.body) : null;

  return { bind, overlay, wasLongPress: () => suppressClick.current };
}

export function BottomNav({ active, onChange, mode, onPickMode, side = false, C }) {
  const hold = useModeHold(mode, onPickMode, C);
  const press = (id) => (id === "settings" ? hold.bind : {});
  const click = (id) => () => { if (id === "settings" && hold.wasLongPress()) return; onChange(id); };
  const firstTab = mode === "drums" ? { id: "practice", label: "Metronome", icon: MetronomeIcon } : { id: "practice", label: "Piano", icon: PianoIcon };
  const items = [firstTab, { id: "songs", label: "Songs", icon: ListMusic }, { id: "setlists", label: "Setlists", icon: Layers }, { id: "settings", label: "Settings", icon: SettingsIcon }];
  if (side) {
    // A phone / tablet on its side: the bar stands on the right edge (the short edge, where it was when the device was upright).
    return (
      <div style={{ position: "fixed", top: 0, bottom: 0, right: 0, width: "calc(var(--nav-w) + var(--safe-right))", zIndex: 30, background: C.bg, borderLeft: `1px solid ${C.border}`, boxSizing: "border-box", display: "flex", flexDirection: "column", paddingRight: "var(--safe-right)", paddingTop: "var(--safe-top)", paddingBottom: "var(--safe-bottom)" }}>
        {items.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          const isPiano = Icon === PianoIcon;
          return (
            <button key={id} {...press(id)} onClick={click(id)} aria-current={isActive ? "page" : undefined} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, padding: 0, background: "none", border: "none", fontFamily: FONT, cursor: "pointer" }}>
              <div style={{ height: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={isPiano ? 16 : 18} height={isPiano ? 16 : undefined} color={isActive ? C.accent : C.textMuted} strokeWidth={isActive ? 2.3 : 1.8} />
              </div>
              <span style={{ fontSize: 8, color: isActive ? C.accent : C.textMuted, fontWeight: isActive ? 600 : 400 }}>{label}</span>
            </button>
          );
        })}
        {hold.overlay}
      </div>
    );
  }
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 30, background: C.bg }}>
      <div style={{ display: "flex", background: C.bg, paddingTop: "var(--nav-pt)", paddingBottom: "var(--nav-pb)", paddingLeft: "var(--safe-left)", paddingRight: "var(--safe-right)" }}>
        {items.map(({ id, label, icon: Icon }, index) => {
          const isActive = active === id;
          const isPiano = Icon === PianoIcon;
          return (
            <button key={id} {...press(id)} onClick={click(id)} aria-current={isActive ? "page" : undefined} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start", gap: 3, padding: "0 0 6px", background: "none", border: "none", fontFamily: FONT, cursor: "pointer" }}>
              {/* Allow the piano icon to be naturally balanced; constrain height */}
              <div style={{ height: 18, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={isPiano ? 16 : 18} height={isPiano ? 16 : undefined} color={isActive ? C.accent : C.textMuted} strokeWidth={isActive ? 2.3 : 1.8} />
              </div>
              <span style={{ fontSize: 8, color: isActive ? C.accent : C.textMuted, fontWeight: isActive ? 600 : 400 }}>{label}</span>
            </button>
          );
        })}
      </div>
      {hold.overlay}
    </div>
  );
}
