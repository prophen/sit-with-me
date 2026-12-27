import { useEffect, useState } from 'react';

/** Browsers slow page timers down in background tabs, which is where this tab spends most of a session. Worker timers keep going. */
export function useNow(ms = 500): number {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms})`], { type: 'text/javascript' })), w = new Worker(url);
    w.onmessage = () => set(Date.now()); return () => { w.terminate(); URL.revokeObjectURL(url); };
  }, [ms]);
  return now;
}

let audio: AudioContext | undefined, ringing: OscillatorNode[] = [];
export function cancelChime() { for (const o of ringing) try { o.stop(); o.disconnect(); } catch { /* it already rang */ } ringing = []; }
/** Books the chime ahead of time on the audio clock, so it rings on time even in a background tab. Call from a click. */
export function bookChime(at: number) {
  cancelChime(); if (typeof AudioContext === 'undefined') return;
  audio ??= new AudioContext(); void audio.resume();
  const t0 = audio.currentTime + Math.max(0, (at - Date.now()) / 1000);
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const o = audio!.createOscillator(), g = audio!.createGain(), t = t0 + i * 0.16; o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g).connect(audio!.destination); o.start(t); o.stop(t + 1.6); ringing.push(o);
  });
}
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
