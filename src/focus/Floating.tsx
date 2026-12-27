import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { RootState } from '@react-three/fiber';

export const canFloat = 'documentPictureInPicture' in window;

export async function openFloating(): Promise<Window> {
  const w = await window.documentPictureInPicture.requestWindow({ width: 300, height: 340 }), d = w.document;
  for (const s of document.styleSheets) try { const el = d.createElement('style'); el.textContent = [...s.cssRules].map(r => r.cssText).join('\n'); d.head.append(el); } catch { /* another origin's styles */ }
  d.documentElement.lang = 'en'; d.title = 'Your companion'; d.body.className = 'floating'; return w;
}

/** A small always-on-top window, so your companion stays beside whatever you are working in. */
export function Floating({ win, three, onClose, children }: { win: Window; three: RootState; onClose: () => void; children: ReactNode }) {
  const view = useRef<HTMLCanvasElement>(null), [host] = useState(() => win.document.body);
  useEffect(() => { win.addEventListener('pagehide', onClose); return () => { win.removeEventListener('pagehide', onClose); }; }, [win, onClose]);
  useEffect(() => {
    // A hidden tab stops drawing, so this window drives the island and copies each frame.
    let id = 0, last = performance.now(); const { gl, setFrameloop, clock } = three; setFrameloop('never');
    const draw = () => {
      const t = performance.now(); // not the frame's own time, which counts from when that window opened
      id = win.requestAnimationFrame(draw); if (t - last < 30) return; const dt = Math.min(0.1, (t - last) / 1000); last = t; three.advance(clock.elapsedTime + dt);
      const c = view.current, from = gl.domElement; if (!c) return; const w = Math.round(c.clientWidth * win.devicePixelRatio), h = Math.round(c.clientHeight * win.devicePixelRatio); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const k = Math.min(from.width / w, from.height / h) * 0.62, sw = w * k, sh = h * k; c.getContext('2d')!.drawImage(from, (from.width - sw) / 2, (from.height - sh) * 0.3, sw, sh, 0, 0, w, h);
    };
    id = win.requestAnimationFrame(draw); return () => { win.cancelAnimationFrame(id); setFrameloop('always'); };
  }, [win, three]);
  return createPortal(<><canvas ref={view} aria-hidden="true" />{children}</>, host);
}
