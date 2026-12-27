/** Live speech to text. Audio goes from the microphone to AssemblyAI and is not kept here: no file is ever made. */
export interface Listening { finish(): void; cancel(): void }
interface Handlers { pass: () => Promise<string>; onText: (text: string) => void; onLevel: (level: number) => void; onDone: (text: string) => void; onFail: (why: 'blocked' | 'broken') => void }

export const canListen = !!navigator.mediaDevices?.getUserMedia && typeof AudioWorkletNode !== 'undefined';
/** Collects about 50 ms at a time as 16-bit sound. */
const WORKLET = `registerProcessor('mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.size = Math.round(sampleRate / 20); this.buf = new Int16Array(this.size); this.n = 0; this.sum = 0; }
  process([input]) { const ch = input[0]; if (ch) for (const v of ch) { const s = Math.max(-1, Math.min(1, v)); this.sum += s * s; this.buf[this.n++] = s * 32767;
    if (this.n === this.size) { this.port.postMessage({ sound: this.buf.buffer, level: Math.sqrt(this.sum / this.size) }, [this.buf.buffer]); this.buf = new Int16Array(this.size); this.n = 0; this.sum = 0; } } return true; }
});`;
const LONGEST = 45_000;
/** "I really need to…" is somebody gathering courage, not somebody who has finished. */
export const trailsOff = (said: string) => /(\b(to|the|a|an|my|our|their|his|her|and|but|or|so|um+|uh+|er+|like|because|with|for|of|need|want|should|just|really|it’s|it's|i|is)|,|…|-)[\s.…]*$/i.test(said);

/** Call from a click. Listens until you stop talking for a moment, or until finish(). */
export function listen({ pass, onText, onLevel, onDone, onFail }: Handlers): Listening {
  let over = false, ending = false, open = false, text = '', said = '', quiet: ReturnType<typeof setTimeout> | undefined, stream: MediaStream | undefined, ws: WebSocket | undefined; const waiting: ArrayBuffer[] = [], timers: ReturnType<typeof setTimeout>[] = [];
  const audio = new AudioContext(); void audio.resume();
  const close = () => { over = true; timers.forEach(clearTimeout); clearTimeout(quiet); stream?.getTracks().forEach(t => t.stop()); void audio.close(); if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: 'Terminate' })); const w = ws; setTimeout(() => w?.close(), 500); };
  const done = () => { if (over) return; close(); onDone(text.trim()); }, fail = (why: 'blocked' | 'broken') => { if (over) return; close(); onFail(why); };
  const finish = () => { if (over || ending) return; ending = true; stream?.getTracks().forEach(t => t.stop()); if (open) ws!.send(JSON.stringify({ type: 'ForceEndpoint' })); timers.push(setTimeout(done, open ? 2500 : 5000)); };
  void (async () => {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); } catch { return fail('blocked'); }
    if (over) return stream.getTracks().forEach(t => t.stop());
    try {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })), token = pass(); token.catch(() => {}); await audio.audioWorklet.addModule(url); URL.revokeObjectURL(url); if (over) return;
      const node = new AudioWorkletNode(audio, 'mic', { numberOfOutputs: 0 }); audio.createMediaStreamSource(stream).connect(node);
      node.port.onmessage = ({ data }: MessageEvent<{ sound: ArrayBuffer; level: number }>) => { if (over) return; onLevel(ending ? 0 : Math.min(1, data.level * 7)); if (open) ws!.send(data.sound); else waiting.push(data.sound); }; // keeps the first words while the line opens
      const q = new URLSearchParams({ token: await token, speech_model: 'assemblyai-stt-3-7-realtime-agent', sample_rate: String(audio.sampleRate), encoding: 'pcm_s16le', min_turn_silence: '700', max_turn_silence: '2600' }); if (over) return; // people pause when they talk about things they dread
      ws = new WebSocket(`wss://streaming.assemblyai.com/v3/ws?${q}`);
      ws.onmessage = e => {
        const m = JSON.parse(String(e.data)) as { type: string; transcript?: string; end_of_turn?: boolean }; if (over) return;
        if (m.type === 'SpeechStarted') clearTimeout(quiet);
        else if (m.type === 'Begin') { open = true; for (const w of waiting.splice(0)) ws!.send(w); if (ending) ws!.send(JSON.stringify({ type: 'ForceEndpoint' })); }
        else if (m.type === 'Turn') { // a turn is one stretch of speech, and one thought can take several
          const now = m.transcript?.trim() ?? ''; if (now) { clearTimeout(quiet); text = `${said} ${now}`.trim(); onText(text); }
          if (m.end_of_turn) { if (now) said = text; if (ending) done(); else if (said) { clearTimeout(quiet); quiet = setTimeout(done, trailsOff(said) ? 5000 : 1500); } }
        }
        else if (m.type === 'Error') { console.warn('Listening stopped'); if (text) done(); else fail('broken'); }
      };
      ws.onclose = () => (text ? done() : fail('broken')); ws.onerror = () => fail('broken'); timers.push(setTimeout(finish, LONGEST));
    } catch { fail('broken'); }
  })();
  return { finish, cancel: () => { if (!over) close(); } };
}
