// All animations. Pure drawing code: used by the page (live previews) and by the worker (GIF / video).
// makeScene() lays the message out once; render() draws the moment `time` (seconds) of the loop.
export const BASE_W = 480;

export const LOOKS = [
  { id: 'white', name: 'White', bg: '#ffffff', fg: '#1d1d1f' },
  { id: 'black', name: 'Black', bg: '#111113', fg: '#ffffff' },
  { id: 'blue', name: 'Blue', bg: '#dcebff', fg: '#0b3d91' },
  { id: 'green', name: 'Green', bg: '#d9fdd3', fg: '#0b5d3b' },
  { id: 'pink', name: 'Pink', bg: '#ffe1ea', fg: '#b3124a' },
  { id: 'yellow', name: 'Yellow', bg: '#ffe066', fg: '#3b2a00' },
  { id: 'orange', name: 'Orange', bg: '#ff7a3d', fg: '#ffffff' },
  { id: 'navy', name: 'Navy', bg: '#14213d', fg: '#ffd166' },
];

const FALLBACK = `'Nirmala UI','Noto Sans Devanagari','Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif`;
export const FONTS = [
  { id: 'clean', name: 'Clean', css: `700 $px 'Segoe UI','SF Pro Display',Roboto,'Helvetica Neue',${FALLBACK}` },
  { id: 'heavy', name: 'Heavy', css: `900 $px 'Arial Black','Segoe UI Black','Roboto Black',Roboto,${FALLBACK}` },
  { id: 'classic', name: 'Classic', css: `700 $px Georgia,'Noto Serif','Times New Roman',${FALLBACK}` },
  { id: 'hand', name: 'Hand', css: `700 $px 'Segoe Print','Bradley Hand','Comic Sans MS','Dancing Script',cursive,${FALLBACK}` },
];

const PARTY = ['#ff3b5c', '#ffb300', '#2ec27e', '#2f80ed', '#a259ff', '#ff7ab8'];
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const frac = (x) => x - Math.floor(x);
const out3 = (p) => 1 - (1 - p) ** 3;
const inOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const back = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
const bounce = (p) => {
  const n = 7.5625, d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
  return n * (p -= 2.625 / d) * p + 0.984375;
};

/* ---------- shapes ---------- */
function heart(c, x, y, s, color, a = 1, r = 0) {
  c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.globalAlpha *= a; c.fillStyle = color;
  c.beginPath(); c.moveTo(0, 0.35);
  c.bezierCurveTo(-0.9, -0.25, -0.5, -0.85, 0, -0.4);
  c.bezierCurveTo(0.5, -0.85, 0.9, -0.25, 0, 0.35);
  c.fill(); c.restore();
}
function star(c, x, y, s, color, a = 1) {
  if (s <= 0) return;
  c.save(); c.translate(x, y); c.globalAlpha *= a; c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? s * 0.28 : s, g = (i / 8) * TAU;
    c.lineTo(Math.sin(g) * r, -Math.cos(g) * r);
  }
  c.fill(); c.restore();
}
const dot = (c, x, y, r, color, a = 1) => {
  c.save(); c.globalAlpha *= a; c.fillStyle = color; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); c.restore();
};

/* ---------- decorations (all loop without a jump) ---------- */
const deco = {
  confetti(c, s, q) {
    for (let i = 0; i < 46; i++) {
      const y = frac(rnd(i) + q * (1 + (i % 2))) * (s.H + 40) - 20;
      const x = rnd(i, 1) * s.W + Math.sin(q * TAU + i) * 12;
      c.save(); c.translate(x, y); c.rotate(rnd(i, 2) * TAU + q * TAU * (i % 2 ? 1 : -1));
      c.scale(1, Math.cos(q * TAU * 2 + i)); c.fillStyle = PARTY[i % 6]; c.fillRect(-5, -3, 10, 6); c.restore();
    }
  },
  hearts(c, s, q) {
    for (let i = 0; i < 16; i++) {
      const p = frac(rnd(i) + q);
      const x = rnd(i, 1) * s.W + Math.sin(p * TAU + i) * 14;
      heart(c, x, s.H + 25 - p * (s.H + 50), 13 + rnd(i, 2) * 15, ['#ff3b5c', '#ff7a9c', '#e0245e'][i % 3], 0.85 * Math.sin(p * Math.PI), Math.sin(p * TAU + i) * 0.25);
    }
  },
  petals(c, s, q) {
    for (let i = 0; i < 22; i++) {
      const p = frac(rnd(i) + q);
      c.save(); c.translate(rnd(i, 1) * (s.W + 80) - 60 + p * 60, p * (s.H + 40) - 20);
      c.rotate(q * TAU + i); c.scale(1, 0.55 + 0.35 * Math.sin(q * TAU * 2 + i));
      c.globalAlpha *= 0.9; c.fillStyle = ['#ff9ebb', '#ffb347', '#ff6f91'][i % 3];
      c.beginPath(); c.ellipse(0, 0, 9, 5.5, 0, 0, TAU); c.fill(); c.restore();
    }
  },
  snow(c, s, q) {
    const col = s.look.id === 'white' ? '#8fb8ea' : '#ffffff';
    for (let i = 0; i < 44; i++) {
      const p = frac(rnd(i) + q);
      dot(c, rnd(i, 1) * s.W + Math.sin(p * TAU + i) * 10, p * (s.H + 16) - 8, 2 + rnd(i, 2) * 3.2, col, 0.85);
    }
  },
  balloons(c, s, q) {
    for (let i = 0; i < 9; i++) {
      const p = frac(rnd(i) + q), r = 15 + rnd(i, 2) * 8;
      const x = (i + 0.5) / 9 * s.W + Math.sin(p * TAU + i) * 8, y = s.H + 60 - p * (s.H + 120);
      c.save(); c.globalAlpha *= 0.9; c.strokeStyle = PARTY[i % 6]; c.fillStyle = PARTY[i % 6]; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(x, y + r * 1.2); c.quadraticCurveTo(x + 6 * Math.sin(p * TAU * 2), y + r * 2, x, y + r * 2.8); c.stroke();
      c.beginPath(); c.ellipse(x, y, r, r * 1.2, 0, 0, TAU); c.fill(); c.restore();
      dot(c, x - r * 0.35, y - r * 0.45, r * 0.18, '#ffffff', 0.6);
    }
  },
  sparkle(c, s, q) {
    for (let i = 0; i < 18; i++) {
      const k = Math.sin(frac(rnd(i) + q * 2) * Math.PI);
      star(c, rnd(i, 1) * s.W, rnd(i, 2) * s.H, (6 + rnd(i, 3) * 11) * k, i % 3 ? '#ffb300' : (s.dark ? '#ffffff' : '#ff8a00'), k);
    }
  },
  fireworks(c, s, q) {
    for (let b = 0; b < 5; b++) {
      const p = frac(q + b / 5) * 1.6; if (p > 1) continue;
      const x = (0.12 + 0.76 * rnd(b, 5)) * s.W, y = (0.12 + 0.7 * rnd(b, 6)) * s.H, R = 78 * out3(p);
      for (let i = 0; i < 18; i++) {
        const g = i / 18 * TAU + b;
        dot(c, x + Math.cos(g) * R, y + Math.sin(g) * R + 18 * p * p, 5.4 * (1 - p), PARTY[(b + (i % 2)) % 6]);
        dot(c, x + Math.cos(g) * R * 0.55, y + Math.sin(g) * R * 0.55 + 18 * p * p, 4.2 * (1 - p), PARTY[(b + 2) % 6]);
      }
    }
  },
  lights(c, s, q) {
    for (const top of [true, false]) {
      const n = 12, y0 = top ? 10 : s.H - 26;
      c.save(); c.strokeStyle = s.look.fg; c.globalAlpha *= 0.45; c.lineWidth = 1.6; c.beginPath();
      const yy = (x) => y0 + 9 * Math.abs(Math.sin(x / s.W * Math.PI * 3));
      for (let x = 0; x <= s.W; x += 6) c.lineTo(x, yy(x));
      c.stroke(); c.restore();
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / n * s.W, on = (Math.floor(q * 6) + i) % 3 === 0;
        dot(c, x, yy(x) + 7, on ? 7 : 5, PARTY[i % 6], on ? 1 : 0.4);
      }
    }
  },
  diyas(c, s, q) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * s.W, y = s.H - 16, f = 1 + 0.16 * Math.sin(q * TAU * 4 + i * 2), l = Math.sin(q * TAU * 3 + i * 1.7) * 2.5;
      for (const [w, h, col] of [[6.5, 24, '#ff9d00'], [3.4, 14, '#fff2a8']]) {
        c.fillStyle = col; c.beginPath(); c.moveTo(x + l, y - 6 - h * f);
        c.quadraticCurveTo(x + w * 1.7, y - 10, x, y - 5); c.quadraticCurveTo(x - w * 1.7, y - 10, x + l, y - 6 - h * f); c.fill();
      }
      c.fillStyle = '#b5532a'; c.beginPath(); c.moveTo(x - 17, y - 6); c.quadraticCurveTo(x, y + 18, x + 17, y - 6); c.fill();
    }
  },
};

/* ---------- the animations ----------
   enter: the message arrives, stays, then repeats.  f(p, unit, scene) -> how far each piece is moved.
   loop : the message is always readable and keeps moving. f(q, unit, scene), q = 0..1 over the loop. */
export const ANIMATIONS = [
  { id: 'pop', name: 'Pop', group: 'fun', kind: 'enter', step: 0.06, dur: 0.45, f: (p) => ({ s: Math.max(0, back(p)) }) },
  { id: 'type', name: 'Typewriter', group: 'calm', kind: 'enter', step: 0.075, dur: 0.01, caret: true, f: (p) => ({ a: p >= 1 ? 1 : 0 }) },
  { id: 'wave', name: 'Wave', group: 'fun', kind: 'loop', T: 2.4, f: (q, u, s) => ({ dy: Math.sin(q * TAU * 2 - u.x / 45) * s.size * 0.16 }) },
  { id: 'hearts', name: 'Hearts', group: 'love', kind: 'loop', T: 3.2, under: 'hearts', unit: 'all', f: (q) => ({ s: 1 + 0.03 * Math.sin(q * TAU * 2) }) },
  { id: 'confetti', name: 'Confetti', group: 'party', kind: 'loop', T: 3.2, under: 'confetti', unit: 'word', f: (q, u) => ({ s: 1 + 0.05 * Math.sin(q * TAU * 2 + u.i) }) },
  { id: 'words', name: 'Word by word', group: 'bold', kind: 'words' },
  { id: 'drop', name: 'Drop', group: 'fun', kind: 'enter', step: 0.06, dur: 0.8, f: (p, u, s) => ({ dy: (bounce(p) - 1) * (u.y + s.size), a: p > 0 ? 1 : 0 }) },
  { id: 'rainbow', name: 'Rainbow', group: 'party', kind: 'loop', T: 2.4, f: (q, u, s) => ({ color: `hsl(${Math.round(frac(u.x / 420 - q) * 360)} 85% ${s.dark ? 64 : 45}%)` }) },
  { id: 'fireworks', name: 'Fireworks', group: 'party', kind: 'loop', T: 3, under: 'fireworks', unit: 'all', f: (q) => ({ s: 1 + 0.03 * Math.sin(q * TAU * 2) }) },
  { id: 'beat', name: 'Heartbeat', group: 'love', kind: 'loop', T: 1.8, unit: 'all', f: (q) => {
    const k = frac(q * 2), b = (c, w) => Math.exp(-(((k - c) / w) ** 2)); return { s: 1 + 0.11 * b(0.18, 0.07) + 0.07 * b(0.42, 0.08) }; } },
  { id: 'rise', name: 'Rise', group: 'calm', kind: 'enter', unit: 'word', step: 0.13, dur: 0.6, f: (p, u, s) => ({ dy: (1 - out3(p)) * s.size * 0.7, a: out3(p) }) },
  { id: 'typing', name: 'Typing dots', group: 'fun', kind: 'typing' },
  { id: 'stamp', name: 'Stamp', group: 'bold', kind: 'enter', unit: 'word', step: 0.24, dur: 0.24, f: (p) => ({ s: 1 + (1 - p * p) * 2.6, a: clamp(p * 1.6), r: (1 - p) * -0.12 }) },
  { id: 'shake', name: 'Shake', group: 'bold', kind: 'loop', T: 1.6, f: (q, u, s) => ({ dx: Math.sin(q * TAU * 12 + u.i * 2) * s.size * 0.035, dy: Math.sin(q * TAU * 10 + u.i * 3) * s.size * 0.045, r: Math.sin(q * TAU * 8 + u.i) * 0.05 }) },
  { id: 'dance', name: 'Dance', group: 'party', kind: 'loop', T: 1.6, f: (q, u, s) => ({ r: Math.sin(q * TAU * 2) * (u.i % 2 ? 0.22 : -0.22), dy: -Math.abs(Math.sin(q * TAU * 2 + (u.i % 2) * Math.PI / 2)) * s.size * 0.14 }) },
  { id: 'balloons', name: 'Balloons', group: 'party', kind: 'loop', T: 4, under: 'balloons', unit: 'word', f: (q, u, s) => ({ dy: Math.sin(q * TAU + u.i) * s.size * 0.06 }) },
  { id: 'fade', name: 'Soft fade', group: 'calm', kind: 'enter', step: 0.05, dur: 0.8, f: (p) => ({ a: inOut(p) }) },
  { id: 'scatter', name: 'Fly together', group: 'bold', kind: 'enter', step: 0.018, dur: 1.1, f: (p, u, s) => {
    const k = 1 - inOut(p), g = rnd(u.i, 3) * TAU; return { dx: Math.cos(g) * s.W * 0.7 * k, dy: Math.sin(g) * s.H * 0.9 * k, r: (rnd(u.i, 4) - 0.5) * 7 * k, a: clamp(p * 3) }; } },
  { id: 'sparkle', name: 'Sparkle', group: 'love', kind: 'loop', T: 3, over: 'sparkle', unit: 'all', f: () => ({}) },
  { id: 'jump', name: 'Jump', group: 'fun', kind: 'loop', T: 2, f: (q, u, s) => {
    const k = clamp((frac(q - (u.i / s.units.length) * 0.7) / 0.3)); return { dy: -Math.sin(k * Math.PI) * s.size * 0.4 }; } },
  { id: 'jelly', name: 'Jelly', group: 'fun', kind: 'loop', T: 1.6, f: (q, u) => { const k = Math.sin(q * TAU * 2 - u.i * 0.6) * 0.14; return { sx: 1 + k, sy: 1 - k }; } },
  { id: 'spin', name: 'Spin', group: 'bold', kind: 'enter', step: 0.05, dur: 0.7, f: (p) => ({ r: (1 - out3(p)) * -TAU, s: out3(p) }) },
  { id: 'flip', name: 'Flip', group: 'calm', kind: 'enter', step: 0.05, dur: 0.5, f: (p) => ({ sx: Math.sin(p * Math.PI / 2), a: p > 0 ? 1 : 0 }) },
  { id: 'code', name: 'Secret code', group: 'bold', kind: 'enter', step: 0.05, dur: 0.7, code: true, f: (p) => ({ a: p >= 1 ? 1 : 0.6 }) },
  { id: 'petals', name: 'Petals', group: 'love', kind: 'loop', T: 4, under: 'petals', unit: 'all', f: () => ({}) },
  { id: 'lights', name: 'Festive lights', group: 'party', kind: 'loop', T: 2.4, under: 'lights', unit: 'all', f: (q) => ({ s: 1 + 0.02 * Math.sin(q * TAU) }) },
  { id: 'diyas', name: 'Diyas', group: 'party', kind: 'loop', T: 2.4, under: 'diyas', padBottom: 46, unit: 'all', f: () => ({}) },
  { id: 'snow', name: 'Snow', group: 'calm', kind: 'loop', T: 4, under: 'snow', unit: 'all', f: () => ({}) },
];

/* ---------- layout ---------- */
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const letters = (t) => Array.from(seg.segment(t), (x) => x.segment);
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const fontAt = (font, px) => font.css.replace('$px', px + 'px');

function wrap(c, text, maxW, breakLong) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w0 of para.split(/\s+/).filter(Boolean)) {
      let parts = [w0];
      if (c.measureText(w0).width > maxW) {
        if (!breakLong) return null;
        parts = []; let cur = '';
        for (const g of letters(w0)) { if (cur && c.measureText(cur + g).width > maxW) { parts.push(cur); cur = g; } else cur += g; }
        parts.push(cur);
      }
      for (const w of parts) {
        const next = line ? line + ' ' + w : w;
        if (line && c.measureText(next).width > maxW) { lines.push(line); line = w; } else line = next;
      }
    }
    lines.push(line);
  }
  while (lines.length > 1 && !lines[lines.length - 1]) lines.pop();
  while (lines.length > 1 && !lines[0]) lines.shift();
  return lines;
}

function fit(c, text, font, W, heights, padBottom = 0) {
  const maxW = W - 64;
  for (const [H, min] of heights) {
    for (let size = 128; size >= min; size -= 2) {
      c.font = fontAt(font, size);
      const lines = wrap(c, text, maxW, size <= 20);
      if (lines && lines.length * size * 1.28 <= H - 52 - padBottom) return { H, size, lines };
    }
  }
  const [H] = heights[heights.length - 1];
  c.font = fontAt(font, 14);
  return { H, size: 14, lines: wrap(c, text, maxW, true) };
}

function place(c, box, font, W, unit, padBottom = 0) {
  const { H, size, lines } = box, lh = size * 1.28, units = [];
  c.font = fontAt(font, size);
  const top = (H - padBottom - lines.length * lh) / 2;
  lines.forEach((line, li) => {
    const lw = c.measureText(line).width, x0 = (W - lw) / 2, y = top + li * lh + lh / 2;
    const add = (t, start) => {
      const w = c.measureText(t).width;
      units.push({ t, i: units.length, line: li, w, y, x: x0 + c.measureText(line.slice(0, start)).width + w / 2 });
    };
    if (!line) return;
    if (unit === 'line' || RTL.test(line)) { add(line, 0); return; }   // joined scripts are never cut into letters
    let at = 0;
    for (const word of line.split(' ')) {
      if (unit === 'word') add(word, at);
      else { let k = at; for (const g of letters(word)) { add(g, k); k += g.length; } }
      at += word.length + 1;
    }
  });
  return units;
}

const TALL = [[270, 44], [340, 38], [440, 32], [560, 26], [680, 16]];

/** One message + one animation, laid out and ready to draw. `fixedH` is used by the small tiles. */
export function makeScene(c, { text, anim, look, font, fixedH }) {
  const A = ANIMATIONS.find((a) => a.id === anim) || ANIMATIONS[0];
  const L = LOOKS.find((l) => l.id === look) || LOOKS[0], F = FONTS.find((f) => f.id === font) || FONTS[0];
  const W = BASE_W, pad = A.padBottom || 0, clean = text.trim() || ' ';
  const box = fit(c, clean, F, W, fixedH ? [[fixedH, 16]] : TALL, pad);
  const unit = A.unit === 'all' ? 'line' : A.unit || 'letter';
  const s = { A, look: L, font: F, W, H: box.H, size: box.size, units: place(c, box, F, W, unit, pad), pad,
    dark: parseInt(L.bg.slice(1, 3), 16) * 0.3 + parseInt(L.bg.slice(3, 5), 16) * 0.59 + parseInt(L.bg.slice(5, 7), 16) * 0.11 < 110 };
  const words = clean.split(/\s+/), hold = clamp(0.9 + 0.2 * words.length, 1.4, 4);
  s.out = 0.28;
  if (A.kind === 'loop') s.T = A.T;
  if (A.kind === 'enter') {
    s.step = Math.min(A.step, 2.6 / s.units.length);
    s.T = s.out + s.step * s.units.length + A.dur + hold;
  }
  if (A.kind === 'words') {
    const per = Math.ceil(words.length / 12); s.chunks = [];
    for (let i = 0; i < words.length; i += per) {
      const b = fit(c, words.slice(i, i + per).join(' '), F, W, [[box.H, 16]]);
      s.chunks.push({ size: b.size, units: place(c, b, F, W, 'line') });
    }
    s.beat = per > 1 ? 0.55 : 0.42; s.T = s.out + s.beat * s.chunks.length + 0.4 + hold;
  }
  if (A.kind === 'typing') s.T = s.out + 1.5 + 0.4 + hold;
  return s;
}

/* ---------- drawing ---------- */
function piece(c, s, u, m, size = s.size, t = u.t) {
  const a = m.a ?? 1; if (a <= 0) return;
  const k = m.s ?? 1, sx = (m.sx ?? 1) * k, sy = (m.sy ?? 1) * k; if (!sx || !sy) return;
  c.save();
  c.globalAlpha *= clamp(a); c.translate(u.x + (m.dx || 0), u.y + (m.dy || 0));
  if (m.r) c.rotate(m.r);
  if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  c.fillStyle = m.color || s.look.fg; c.fillText(t, 0, size * 0.35);
  c.restore();
}
// Scale the whole message about its own centre, not line by line.
function whole(c, s, m, draw) {
  c.save(); const k = m.s ?? 1, cy = (s.H - s.pad) / 2;
  c.globalAlpha *= clamp(m.a ?? 1); c.translate(s.W / 2, cy); c.scale(k, k); c.translate(-s.W / 2, -cy); draw(); c.restore();
}

export function render(c, s, time) {
  const { A } = s, t = ((time % s.T) + s.T) % s.T, q = t / s.T;
  c.save(); c.globalAlpha = 1; c.fillStyle = s.look.bg; c.fillRect(0, 0, s.W, s.H);
  c.font = fontAt(s.font, s.size); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = 'ltr';
  if (A.under) deco[A.under](c, s, q);

  if (A.kind === 'loop') {
    if (A.unit === 'all') whole(c, s, A.f(q, null, s), () => s.units.forEach((u) => piece(c, s, u, {})));
    else for (const u of s.units) piece(c, s, u, A.f(q, u, s));
  } else if (t < s.out) {
    // The very first picture is the finished message, so still thumbnails are never blank.
    whole(c, s, { a: 1 - t / s.out }, () => s.units.forEach((u) => piece(c, s, u, {})));
  } else {
    const e = t - s.out;
    if (A.kind === 'enter') {
      let last = -1;
      for (const u of s.units) {
        const p = clamp((e - u.i * s.step) / A.dur), m = A.f(p, u, s);
        if (p >= 1) last = u.i;
        if (A.code && p < 1) {
          const other = s.units[Math.floor(rnd(u.i + Math.floor(e * 14) * 31, 9) * s.units.length)];
          if (e > u.i * s.step * 0.4) piece(c, s, u, m, s.size, other.t);
        } else if (p > 0) piece(c, s, u, m);
      }
      if (A.caret && (last < s.units.length - 1 || Math.floor(e * 2.4) % 2 === 0)) {
        const u = s.units[Math.max(0, last)];
        c.fillStyle = s.look.fg;
        c.fillRect(last < 0 ? u.x - u.w / 2 : u.x + u.w / 2 + s.size * 0.06, u.y - s.size * 0.45, Math.max(2, s.size * 0.06), s.size * 0.95);
      }
    } else if (A.kind === 'words') {
      const n = Math.floor(e / s.beat);
      if (n < s.chunks.length) {
        const k = s.chunks[n], p = clamp((e - n * s.beat) / 0.2);
        c.font = fontAt(s.font, k.size);
        whole(c, s, { s: 0.6 + 0.4 * back(p), a: p }, () => k.units.forEach((u) => piece(c, s, u, {}, k.size)));
      } else {
        const p = clamp((e - s.beat * s.chunks.length) / 0.35);
        whole(c, s, { s: 0.85 + 0.15 * out3(p), a: p }, () => s.units.forEach((u) => piece(c, s, u, {})));
      }
    } else if (A.kind === 'typing') {
      if (e < 1.5) {
        for (let i = 0; i < 3; i++) dot(c, s.W / 2 + (i - 1) * 34, s.H / 2 - Math.max(0, Math.sin(e * TAU * 1.33 - i * 0.9)) * 14, 10, s.look.fg, 0.8 * clamp(e * 6) * clamp((1.5 - e) * 8));
      } else {
        const p = clamp((e - 1.5) / 0.4);
        whole(c, s, { s: Math.max(0.01, 0.5 + 0.5 * back(p)), a: clamp(p * 2) }, () => s.units.forEach((u) => piece(c, s, u, {})));
      }
    }
  }
  if (A.over) deco[A.over](c, s, q);
  c.restore();
}
