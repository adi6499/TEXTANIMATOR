// Turns a message into a GIF or an MP4 in the background, so typing never stutters.
import { makeScene, render } from './animations.js';
import { GIFEncoder, quantize } from './vendor/gifenc.js';
import { Muxer, ArrayBufferTarget } from './vendor/mp4-muxer.js';

const newest = {};                       // newest job per format; older ones stop by themselves
const channel = new MessageChannel(); let wake;
channel.port1.onmessage = () => wake();
const breathe = () => new Promise((r) => { wake = r; channel.port2.postMessage(0); });
let queue = Promise.resolve();

onmessage = ({ data }) => {
  newest[data.format] = data.id;
  queue = queue.then(async () => {
    if (newest[data.format] !== data.id) return;
    try {
      const bytes = await (data.format === 'mp4' ? video(data) : gif(data));
      if (bytes) postMessage({ id: data.id, format: data.format, bytes }, [bytes]);
    } catch (e) { postMessage({ id: data.id, format: data.format, error: String(e?.message || e) }); }
  });
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

async function gif(job) {
  const canvas = new OffscreenCanvas(480, 270), c = canvas.getContext('2d', { willReadFrequently: true });
  const s = makeScene(c, job); canvas.width = s.W; canvas.height = s.H;
  const cs = s.T > 5 ? 5 : 4, n = Math.round(s.T * 100 / cs), step = s.T / n;
  const grab = (i) => { render(c, s, i * step); return c.getImageData(0, 0, s.W, s.H).data; };

  // One palette for the whole GIF (no colour flicker). Background and text colours are kept exact.
  const bg = rgb(s.look.bg), fg = rgb(s.look.fg), bg32 = new Uint32Array(new Uint8ClampedArray([...bg, 255]).buffer)[0];
  const pick = []; const LOOKED = 14;
  for (let k = 0; k < LOOKED; k++) {
    const px = new Uint32Array(grab(Math.floor(k * n / LOOKED)).buffer);
    for (let i = k % 3; i < px.length; i += 3) if (px[i] !== bg32) pick.push(px[i]);
    await breathe(); if (newest.gif !== job.id) return null;
  }
  const palette = [bg, fg];
  if (pick.length) palette.push(...quantize(new Uint8Array(new Uint32Array(pick).buffer), 250).map((p) => p.slice(0, 3)));
  const CLEAR = palette.length; palette.push([0, 0, 0]);
  // Every colour is matched to the palette once and remembered for all pictures.
  const known = new Int16Array(65536).fill(-1), key = (v) => ((v & 0xf8) << 8) | ((v >> 5) & 0x7e0) | ((v >> 19) & 0x1f);
  const nearest = (v) => {
    const R = v & 255, G = (v >> 8) & 255, B = (v >> 16) & 255; let best = 0, far = Infinity;
    for (let i = 0; i < CLEAR; i++) { const p = palette[i], d = (p[0] - R) ** 2 + (p[1] - G) ** 2 + (p[2] - B) ** 2; if (d < far) { far = d; best = i; } }
    return best;
  };
  known[key(fg[0] | (fg[1] << 8) | (fg[2] << 16))] = 1; known[key(bg32)] = 0;

  const out = GIFEncoder(); let before = null, held = null, first = true;
  const flush = () => {
    if (!held) return;
    out.writeFrame(held.index, s.W, s.H, { palette: first ? palette : undefined, delay: held.cs * 10, transparent: !first, transparentIndex: CLEAR, dispose: 1, repeat: 0 });
    first = false;
  };
  for (let i = 0; i < n; i++) {
    const data = grab(i), now = new Uint32Array(data.buffer);
    let same = !!before; if (before) for (let k = 0; k < now.length; k++) if (now[k] !== before[k]) { same = false; break; }
    if (same) held.cs += cs;             // nothing moved: just show the last picture longer
    else {
      const index = new Uint8Array(now.length);
      for (let k = 0; k < now.length; k++) {
        const v = now[k]; if (before && v === before[k]) { index[k] = CLEAR; continue; }
        const at = key(v); let n = known[at]; if (n < 0) n = known[at] = nearest(v); index[k] = n;
      }
      flush(); held = { index, cs }; before = now;
    }
    if (i % 4 === 3) { await breathe(); if (newest.gif !== job.id) return null; }
  }
  flush(); out.finish();
  return out.bytes().buffer;
}

async function video(job) {
  if (typeof VideoEncoder === 'undefined') throw new Error('This browser cannot make videos');
  const k = 1.5, canvas = new OffscreenCanvas(720, 406), c = canvas.getContext('2d', { willReadFrequently: true });
  const s = makeScene(c, job); canvas.width = s.W * k; canvas.height = Math.round(s.H * k / 2) * 2; c.scale(k, canvas.height / s.H);
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: canvas.width, height: canvas.height } });
  let failed, alive = performance.now(); const enc = new VideoEncoder({ output: (ch, meta) => { alive = performance.now(); muxer.addVideoChunk(ch, meta); }, error: (e) => { failed = e; } });
  enc.configure({ codec: 'avc1.42001f', width: canvas.width, height: canvas.height, bitrate: 3_000_000, framerate: 30 });
  // A video plays once per tap, so short loops repeat. Under 6 seconds WhatsApp on phones can still turn it into a GIF.
  const one = Math.round(s.T * 30), n = one * Math.max(1, Math.floor(5.8 / s.T));
  for (let i = 0; i < n; i++) {
    if (failed) throw failed;
    render(c, s, (i % one) * s.T / one);
    const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / 30), duration: Math.round(1e6 / 30) });
    enc.encode(f, { keyFrame: i % 60 === 0 }); f.close();
    while (enc.encodeQueueSize > 8 && !failed) { if (performance.now() - alive > 12000) throw new Error('video'); await new Promise((r) => setTimeout(r, 4)); }
  }
  // Some phones have a video maker that never finishes. Better to say so than to wait for ever.
  const flushed = enc.flush().then(() => true), stuck = async () => { while (performance.now() - alive < 12000) await new Promise((r) => setTimeout(r, 300)); return false; };
  if (!await Promise.race([flushed, stuck()])) { try { enc.close(); } catch { /* already gone */ } throw new Error('video'); } if (failed) throw failed; enc.close(); muxer.finalize();
  return muxer.target.buffer;
}
