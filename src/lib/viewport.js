// Device class, phone orientation lock, on-screen keyboard inset.
import { useEffect, useState } from "react";

// "phone" | "ipad" | "desktop".
function detectDevice() {
  if (typeof navigator === "undefined" || typeof window === "undefined") return "desktop";
  const ua = navigator.userAgent;
  const smallestDim = Math.min(window.screen?.width || 0, window.screen?.height || 0);
  const isIPad =
    /iPad/i.test(ua) ||
    ((navigator.platform === "MacIntel" || /Macintosh/i.test(ua)) && navigator.maxTouchPoints > 1);
  if (isIPad) return "ipad";
  if (/iPhone|iPod/i.test(ua) || (/Mobi|Android/i.test(ua) && smallestDim < 600)) return "phone";
  if (/Android/i.test(ua)) return "ipad"; // Android tablets rotate freely like iPad
  return "desktop";
}

export const DEVICE_CLASS = detectDevice();

/* The UI is never counter-rotated: on every device it lays itself out for whatever width and height it has (phones and
   tablets turn freely; the piano additionally turns itself to face the wider edge). These stay as constants for code that
   asks for the page's width / whether it is rotated. */
export const uiFrame = { rotated: false, width: 0, height: 0 };

export const uiWidth = () => window.innerWidth;

export function useIsLandscapeScreen() {
  // The piano faces the wider edge of the screen.
  const getIsLandscape = () => typeof window !== "undefined" && window.innerWidth > window.innerHeight;
  const [isLandscape, setIsLandscape] = useState(getIsLandscape);
  useEffect(() => {
    const update = () => setIsLandscape(getIsLandscape());
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);
  return isLandscape;
}

// Tracks how much of the bottom of the layout viewport is currently covered
// by the on-screen keyboard (0 when the keyboard is closed). Scroll-list
// containers add this as extra bottom padding so there's always room to
// scroll focused fields / bottom-of-list items up above the keyboard,
// since the app's fixed-height layout never natively shrinks for it.
export function useKeyboardInset() {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      // A sideways (counter-rotated) phone page cannot map the keyboard onto its own bottom edge.
      const kb = uiFrame.rotated ? 0 : window.innerHeight - vv.height - vv.offsetTop;
      const next = kb > 60 ? Math.round(kb) : 0;
      setInset((prev) => (Math.abs(prev - next) < 2 ? prev : next));   // ignore sub-pixel jitter while typing/scrolling
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    vv.addEventListener("resize", schedule);
    vv.addEventListener("scroll", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      vv.removeEventListener("resize", schedule);
      vv.removeEventListener("scroll", schedule);
    };
  }, []);
  return inset;
}

// On focus, nudges a field into view above the keyboard once it has finished
// animating open. Needed because the app's own scroll-pinning effect
// neutralises the browser's native "scroll focused input into view" step.
export const scrollFieldIntoView = (e) => {
  const el = e.currentTarget;
  setTimeout(() => { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 320);
};
