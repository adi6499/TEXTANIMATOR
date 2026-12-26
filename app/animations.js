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
  { id: 'heavy', name: 'Heavy', css: `900 $px 'Arial Black','Segoe UI Black','sans-serif-black',Roboto,${FALLBACK}` },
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

// Colour emoji are slow to draw at ever-changing sizes, so each one is drawn once and then moved as a picture.
const stamps = new Map();
function emoji(c, ch, x, y, size, r = 0, a = 1) {
  if (size < 1 || a <= 0) return;
  const px = size <= 40 ? 44 : size <= 76 ? 88 : 160, key = ch + px; let pic = stamps.get(key);   // ready-made sizes: shrinking a big picture is slow
  if (!pic) {
    const cv = new OffscreenCanvas(px * 1.5, px * 1.5), k = cv.getContext('2d', { willReadFrequently: true });
    k.font = `${px}px 'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif`; k.textAlign = 'center'; k.fillText(ch, px * 0.75, px * 1.1);
    pic = cv.transferToImageBitmap();                    // a plain picture: copying from another canvas every time is slow
    if (stamps.size > 60) stamps.clear(); stamps.set(key, pic);
  }
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(r); c.imageSmoothingQuality = 'low'; const w = size * 1.5; c.drawImage(pic, -w / 2, -w / 2, w, w); c.restore();
}
function burst(c, s, p) {
  if (p <= 0 || p >= 1) return;
  for (let i = 0; i < 44; i++) {
    const g = rnd(i, 3) * TAU, d = out3(p) * (90 + rnd(i, 4) * 210);
    c.save(); c.globalAlpha *= clamp((1 - p) * 2); c.translate(s.W / 2 + Math.cos(g) * d, s.H / 2 + Math.sin(g) * d * 0.7 + 70 * p * p); c.rotate(i + p * 8);
    c.fillStyle = PARTY[i % 6]; c.fillRect(-5, -3, 10, 6); c.restore();
  }
}
const full = (c, s, m = {}) => whole(c, s, m, () => s.units.forEach((u) => piece(c, s, u, {})));

/* ---------- dots: the finished message is read once and turned into dots ---------- */
function toDots(s) {
  const g = clamp(s.size / 13, 3, 6.5), cv = new OffscreenCanvas(s.W, s.H), c = cv.getContext('2d', { willReadFrequently: true });
  c.font = fontAt(s.font, s.size); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; full(c, s);
  const px = c.getImageData(0, 0, s.W, s.H).data, fg = [1, 3, 5].map((i) => parseInt(s.look.fg.slice(i, i + 2), 16));
  s.dots = []; s.board = []; s.dotR = g * 0.47;
  for (let y = g / 2; y < s.H; y += g) for (let x = g / 2; x < s.W; x += g) {
    const i = (Math.floor(y) * s.W + Math.floor(x)) * 4;
    if (px[i + 3] < 110) { s.board.push({ x, y }); continue; }
    const own = Math.abs(px[i] - fg[0]) + Math.abs(px[i + 1] - fg[1]) + Math.abs(px[i + 2] - fg[2]) > 60;   // emoji keep their colours
    s.dots.push({ x, y, c: own ? `rgb(${px[i] & 240} ${px[i + 1] & 240} ${px[i + 2] & 240})` : null });
  }
}
function paint(c, s, at, color = (d) => d.c || s.look.fg) {
  const by = new Map();
  s.dots.forEach((d, i) => { const m = at(d, i); if (!m || m[2] <= 0) return; const k = color(d); if (!by.has(k)) by.set(k, []); by.get(k).push(m); });
  for (const [k, list] of by) { c.fillStyle = k; c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
}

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
  emojirain(c, s, q) {
    for (let i = 0; i < 20; i++) {
      const p = frac(rnd(i) + q);
      emoji(c, s.emojis[i % s.emojis.length], (i + 0.5) / 20 * s.W + (rnd(i, 1) - 0.5) * 20, p * (s.H + 60) - 30, 20 + rnd(i, 2) * 14, Math.sin(q * TAU + i) * 0.4, 0.8);
    }
  },
  music(c, s, q) {
    for (let i = 0; i < 14; i++) {
      const p = frac(rnd(i) + q);
      c.save(); c.translate(rnd(i, 1) * s.W + Math.sin(p * TAU * 2 + i) * 16, s.H + 20 - p * (s.H + 40)); c.rotate(Math.sin(p * TAU + i) * 0.35);
      c.globalAlpha *= Math.sin(p * Math.PI); c.fillStyle = PARTY[i % 6]; c.strokeStyle = PARTY[i % 6]; c.lineWidth = 2.6;
      c.beginPath(); c.ellipse(0, 0, 6.5, 4.8, -0.35, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(5.4, -1); c.lineTo(5.4, -23); c.quadraticCurveTo(8, -15, 14, -13); c.stroke(); c.restore();
    }
  },
  bubbles(c, s, q) {
    for (let i = 0; i < 20; i++) {
      const p = frac(rnd(i) + q), r = 7 + rnd(i, 2) * 17, x = rnd(i, 1) * s.W + Math.sin(p * TAU + i) * 12, y = s.H + 30 - p * (s.H + 60);
      c.save(); c.strokeStyle = ['#3aa0ff', '#8a7bff', '#25c2a0'][i % 3]; c.lineWidth = 2; c.globalAlpha *= 0.75; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      c.beginPath(); c.arc(x, y, r * 0.65, Math.PI * 1.05, Math.PI * 1.45); c.stroke(); c.restore();
    }
  },
  rain(c, s, q) {
    c.save(); c.strokeStyle = s.look.id === 'white' || s.look.id === 'blue' ? '#5b9dff' : '#b9d8ff'; c.lineWidth = 2.2; c.lineCap = 'round'; c.globalAlpha *= 0.75; c.beginPath();
    for (let i = 0; i < 60; i++) {
      const p = frac(rnd(i) + q * (2 + (i % 2))), x = rnd(i, 1) * (s.W + 60) - p * 40, y = p * (s.H + 40) - 20;
      c.moveTo(x, y); c.lineTo(x - 3, y + 14);
    }
    c.stroke(); c.restore();
  },
  fire(c, s, q) {
    for (let i = 0; i < 17; i++) {
      const x = i / 16 * s.W, f = 1 + 0.28 * Math.sin(q * TAU * (4 + (i % 3)) + i * 2.1), l = Math.sin(q * TAU * 3 + i * 1.7) * 7;
      for (const [w, h, col] of [[23, 62, '#ff4d1c'], [16, 42, '#ff9500'], [9, 23, '#ffe45c']]) {
        c.fillStyle = col; c.beginPath(); c.moveTo(x + l, s.H - h * f);
        c.quadraticCurveTo(x + w * 1.3, s.H - h * 0.35, x + w * 0.7, s.H + 2); c.lineTo(x - w * 0.7, s.H + 2);
        c.quadraticCurveTo(x - w * 1.3, s.H - h * 0.35, x + l, s.H - h * f); c.fill();
      }
    }
  },
  kites(c, s, q) {
    for (let i = 0; i < 5; i++) {
      const x = (i + 0.5) / 5 * s.W + Math.sin(q * TAU + i * 2) * 20, y = (i % 2 ? s.H * 0.8 : 34) + Math.cos(q * TAU + i) * 12, col = PARTY[i % 6];
      c.save(); c.translate(x, y); c.rotate(Math.sin(q * TAU + i) * 0.3);
      c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 22);
      for (let k = 1; k <= 8; k++) c.lineTo(Math.sin(k * 0.9 - q * TAU * 3 + i) * 5, 22 + k * 5); c.stroke();
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -22); c.lineTo(17, 0); c.lineTo(0, 22); c.lineTo(-17, 0); c.fill();
      c.fillStyle = PARTY[(i + 2) % 6]; c.beginPath(); c.moveTo(0, -22); c.lineTo(17, 0); c.lineTo(-17, 0); c.fill(); c.restore();
    }
  },
  disco(c, s, q) {
    for (let i = 0; i < 7; i++) dot(c, s.W * (0.5 + 0.48 * Math.sin(q * TAU + i * 0.9)), s.H * (0.5 + 0.45 * Math.cos(q * TAU * 2 + i * 1.7)), 40 + 14 * Math.sin(q * TAU * 2 + i), PARTY[i % 6], 0.38);
    for (const [k, ch] of ['🕺', '💃', '🕺', '💃'].entries()) emoji(c, ch, s.W * (k + 0.5) / 4, s.H - 27 - Math.abs(Math.sin(q * TAU * 2 + k)) * 9, 38, Math.sin(q * TAU * 2 + k * 2) * 0.22);
  },
  monkeys(c, s, q) {
    for (const [k, ch] of ['🙈', '🙉', '🙊'].entries()) {
      const p = clamp(frac(q * 2 - k * 0.2) / 0.45); emoji(c, ch, s.W / 2 + (k - 1) * 76, s.H - 29 - Math.sin(p * Math.PI) * 13, 44, Math.sin(q * TAU * 2 + k) * 0.12);
    }
  },
  cat(c, s, q) {
    const up = 1 - 0.55 * clamp(Math.abs(frac(q) - 0.92) < 0.07 ? 1 - Math.abs(frac(q) - 0.92) / 0.07 : 0), x = s.W / 2, y = s.H + 26 - 46 * up;
    const look = Math.sin(q * TAU) * 6, shut = Math.abs(frac(q * 2) - 0.45) < 0.035, fur = '#f59b3a', dark = '#7a3f0a';
    c.save(); c.fillStyle = fur;
    for (const d of [-1, 1]) {
      c.fillStyle = fur; c.beginPath(); c.moveTo(x + d * 42, y - 14); c.lineTo(x + d * 36, y - 56); c.lineTo(x + d * 8, y - 36); c.fill();
      c.fillStyle = '#ffc9c9'; c.beginPath(); c.moveTo(x + d * 35, y - 22); c.lineTo(x + d * 32, y - 46); c.lineTo(x + d * 16, y - 34); c.fill();
    }
    c.fillStyle = fur; c.beginPath(); c.ellipse(x, y, 47, 40, 0, 0, TAU); c.fill();
    for (const d of [-1, 1]) {
      if (shut) { c.strokeStyle = dark; c.lineWidth = 3; c.beginPath(); c.moveTo(x + d * 18 - 8, y - 10); c.lineTo(x + d * 18 + 8, y - 10); c.stroke(); }
      else { dot(c, x + d * 18, y - 10, 10, '#ffffff'); dot(c, x + d * 18 + look * 0.7, y - 10, 5.4, '#1d1d1f'); }
      c.strokeStyle = dark; c.lineWidth = 1.6; c.beginPath(); for (const k of [-3, 3]) { c.moveTo(x + d * 26, y + 5 + k * 0.6); c.lineTo(x + d * 56, y + 4 + k * 2); } c.stroke();
    }
    c.fillStyle = '#e0576b'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.lineTo(x, y + 6); c.fill();
    for (const d of [-1, 1]) {                       // paws; the right one waves
      const w = d > 0 ? Math.max(0, Math.sin(q * TAU * 4)) * 20 * up : 0;
      c.fillStyle = '#ffd9a8'; c.beginPath(); c.ellipse(x + d * 66, s.H - 7 - w, 14, 13, 0, 0, TAU); c.fill();
    }
    c.restore();
  },
};

/* ---------- the animations ----------
   enter: the message arrives, stays, then repeats.  f(p, unit, scene) -> how far each piece is moved.
   loop : the message is always readable and keeps moving. f(q, unit, scene), q = 0..1 over the loop. */
export const ANIMATIONS = [
  { id: 'pop', name: 'Pop', group: 'fun', kind: 'enter', step: 0.06, dur: 0.45, f: (p) => ({ s: Math.max(0, back(p)) }) },
  { id: 'type', name: 'Typewriter', group: 'calm', kind: 'enter', step: 0.075, dur: 0.01, caret: true, f: (p) => ({ a: p >= 1 ? 1 : 0 }) },
  { id: 'wave', name: 'Wave', group: 'fun', kind: 'loop', T: 2.4, f: (q, u, s) => ({ dy: Math.sin(q * TAU * 2 - u.x / 45) * s.size * 0.16 }) },
  { id: 'dots', name: 'Dots', group: 'dots', kind: 'scene', unit: 'line', dots: true, len: 2, draw(c, s, e) {
    paint(c, s, (d, i) => { const p = clamp((e - d.x / s.W * 0.8 - rnd(i, 7) * 0.25) / 0.95); if (p <= 0) return null;
      const k = 1 - out3(p), g = rnd(i, 8) * TAU, r = 60 + rnd(i, 9) * 210; return [d.x + Math.cos(g + k * 2) * r * k, d.y + Math.sin(g + k * 2) * r * k, s.dotR * (0.5 + 0.5 * p)]; }); } },
  { id: 'dotboard', name: 'Dot board', group: 'dots', kind: 'loop', T: 2.4, unit: 'line', dots: true, bg: '#101014', fg: '#ffffff', draw(c, s, q) {
    c.fillStyle = '#26262d'; c.beginPath();
    for (const d of s.board) { c.moveTo(d.x + s.dotR * 0.6, d.y); c.arc(d.x, d.y, s.dotR * 0.6, 0, TAU); } c.fill();
    paint(c, s, (d) => [d.x, d.y, s.dotR], (d) => d.c || `hsl(${Math.floor(frac(d.x / s.W - q) * 24) * 15} 95% 62%)`); } },
  { id: 'dotwave', name: 'Dot wave', group: 'dots', kind: 'loop', T: 2, unit: 'line', dots: true, draw(c, s, q) {
    paint(c, s, (d) => { const w = Math.sin(q * TAU - d.x / 55); return [d.x, d.y + w * s.dotR * 1.3, s.dotR * (0.86 + 0.3 * w)]; }); } },
  { id: 'emojirain', name: 'Emoji rain', group: 'fun', kind: 'loop', T: 3.4, under: 'emojirain', unit: 'all', f: (q) => ({ s: 1 + 0.03 * Math.sin(q * TAU * 2) }) },
  { id: 'cat', name: 'Peeking cat', group: 'fun', kind: 'loop', T: 3.6, under: 'cat', padBottom: 78, unit: 'all', f: () => ({}) },
  { id: 'train', name: 'Train', group: 'fun', kind: 'scene', unit: 'line', len: 2.6, draw(c, s, e) {
    const p = clamp(e / 1.8), left = Math.min(...s.units.map((u) => u.x - u.w / 2)), dx = (1 - out3(p)) * (s.W + 90), go = Math.max(0, e - 1.5);
    const x = left + dx - 44 - go * go * 420, y = s.H / 2 + Math.sin(e * 22) * 1.5;
    c.save(); c.translate(dx, 0); full(c, s); c.restore();
    if (x < -300) return;
    for (let i = 0; i < 5; i++) { const k = frac(e * 1.6 + i / 5); dot(c, x + 8 + k * 60, y - 38 - k * 34, 5 + k * 9, s.dark ? '#d5d9e2' : '#9aa3b2', 0.75 * (1 - k)); }
    emoji(c, '🚂', x, y, 64); } },
  { id: 'cricket', name: 'Cricket shot', group: 'fun', kind: 'scene', unit: 'letter', len: 1.9, draw(c, s, e) {
    const hit = 0.62, bx = 88, by = s.H - 50, k = clamp((e - hit + 0.14) / 0.2), out = clamp((e - 1.5) / 0.35);
    if (e < hit) dot(c, s.W + 20 - (s.W - bx - 10) * (e / hit), by - 10 - Math.abs(Math.sin(e / hit * Math.PI * 1.5)) * 46, 10, '#d3222a');
    else { const p = clamp((e - hit) / 0.8), x = bx + 20 + p * (s.W - 40), y = by - 20 - p * (s.H + 60); dot(c, x, y, 10 + p * 9, '#d3222a'); }
    s.units.forEach((u) => { const p = clamp((e - hit - u.i * Math.min(0.03, 0.5 / s.units.length)) / 0.6); if (p > 0) { const b = back(p); piece(c, s, u, { dx: (bx + 20 - u.x) * (1 - b), dy: (by - 20 - u.y) * (1 - b), s: Math.max(0.05, b), r: (1 - p) * 5 }); } });
    if (out < 1) {
      c.save(); c.globalAlpha *= 1 - out; c.translate(bx - 26, by - 44); c.rotate(0.75 - inOut(k) * 2.1);
      c.fillStyle = '#2b5fd9'; c.fillRect(-4, -4, 8, 30); c.fillStyle = '#e2b06a'; c.beginPath(); c.roundRect(-11, 24, 22, 62, 7); c.fill(); c.restore(); } } },
  { id: 'gift', name: 'Gift box', group: 'party', kind: 'scene', unit: 'line', len: 2, draw(c, s, e) {
    const p = clamp((e - 1.2) / 0.45), y = s.H / 2;
    if (p < 1) emoji(c, '🎁', s.W / 2 + Math.sin(e * 42) * 7 * clamp(e / 1.2), y, 104 * out3(clamp(e / 0.25)) * (1 + p * 0.8), Math.sin(e * 34) * 0.13 * clamp(e / 1.2), 1 - p);
    if (p > 0) { burst(c, s, clamp((e - 1.2) / 1.2)); full(c, s, { s: Math.max(0.01, back(p)), a: p }); } } },
  { id: 'countdown', name: '3 2 1', group: 'party', kind: 'scene', unit: 'line', len: 2.9, draw(c, s, e) {
    const n = Math.floor(e / 0.6), p = frac(e / 0.6);
    if (n < 3) { c.save(); c.globalAlpha *= clamp((1 - p) * 4); c.translate(s.W / 2, s.H / 2); const k = 1.5 - 0.5 * out3(clamp(p * 3)); c.scale(k, k); c.font = fontAt(s.font, 150); c.fillStyle = PARTY[[0, 1, 2][n]]; c.fillText(String(3 - n), 0, 52); c.restore(); }
    else { burst(c, s, clamp((e - 1.8) / 1.1)); full(c, s, { s: Math.max(0.01, back(clamp((e - 1.8) / 0.4))) }); } } },
  { id: 'rocket', name: 'Rocket', group: 'fun', kind: 'scene', unit: 'line', len: 1.9, draw(c, s, e) {
    const p = clamp(e / 1.2), y = s.H + 50 - e * e * 0.62 * (s.H + 150), dy = (1 - out3(p)) * (s.H * 0.9);
    c.save(); c.translate(0, dy); full(c, s, { a: clamp(p * 2.5) }); c.restore();
    if (y < -160) return;
    for (let i = 0; i < 9; i++) { const k = frac(e * 3 + i / 9); dot(c, s.W / 2 + (rnd(i, 4) - 0.5) * 34 * k, y + 34 + k * 74, 11 * (1 - k), k < 0.4 ? '#ffd24a' : '#ff7a2f', 0.9); }
    emoji(c, '🚀', s.W / 2, y, 72, -Math.PI / 4); } },
  { id: 'monkeys', name: 'Monkeys', group: 'fun', kind: 'loop', T: 2.4, under: 'monkeys', padBottom: 66, unit: 'all', f: () => ({}) },
  { id: 'neon', name: 'Neon sign', group: 'bold', kind: 'loop', T: 3, unit: 'line', bg: '#0d0d14', neon: true, draw(c, s, q) {
    const off = [0.31, 0.35, 0.62].some((k) => Math.abs(q - k) < 0.013), a = off ? 0.25 : 1;
    c.save(); c.shadowColor = s.look.fg; c.shadowBlur = off ? 0 : (16 + 5 * Math.sin(q * TAU * 2)) * s.zoom(c); c.strokeStyle = s.look.fg; c.lineWidth = 3; c.globalAlpha *= a;
    c.beginPath(); c.roundRect(12, 12, s.W - 24, s.H - 24, 22); c.stroke(); full(c, s); c.restore(); } },
  { id: 'disco', name: 'Disco', group: 'party', kind: 'loop', T: 2.4, under: 'disco', padBottom: 60, f: (q, u, s) => ({ dy: -Math.abs(Math.sin(q * TAU * 2 + u.i)) * s.size * 0.12 }) },
  { id: 'fire', name: 'On fire', group: 'bold', kind: 'loop', T: 1.6, under: 'fire', padBottom: 62, unit: 'all', f: () => ({}) },
  { id: 'kites', name: 'Kites', group: 'party', kind: 'loop', T: 4, under: 'kites', unit: 'all', f: () => ({}) },
  { id: 'music', name: 'Music', group: 'love', kind: 'loop', T: 3.2, under: 'music', f: (q, u, s) => ({ dy: Math.sin(q * TAU * 2 + u.i * 0.5) * s.size * 0.06 }) },
  { id: 'rain', name: 'Rain', group: 'calm', kind: 'loop', T: 2, under: 'rain', unit: 'all', f: () => ({}) },
  { id: 'bubbles', name: 'Bubbles', group: 'calm', kind: 'loop', T: 4, under: 'bubbles', unit: 'word', f: (q, u, s) => ({ dy: Math.sin(q * TAU + u.i) * s.size * 0.05 }) },
  { id: 'domino', name: 'Domino', group: 'fun', kind: 'enter', step: 0.07, dur: 0.6, f: (p, u, s) => { const k = 1 - bounce(p); return { r: k * -1.5, dx: k * -s.size * 0.3, dy: k * s.size * 0.3, a: clamp(p * 5) }; } },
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
  const L0 = LOOKS.find((l) => l.id === look) || LOOKS[0], F = FONTS.find((f) => f.id === font) || FONTS[0];
  const glow = ['#ff4fd8', '#39e6ff', '#4d9bff', '#3dff9a', '#ff5c8a', '#ffe34d', '#ff9040', '#b48cff'][LOOKS.indexOf(L0)];
  const L = A.bg ? { ...L0, bg: A.bg, fg: A.neon ? glow : A.fg } : L0;     // boards and neon signs are always dark
  const W = BASE_W, pad = A.padBottom || 0, clean = text.trim() || ' ';
  const box = fit(c, clean, F, W, fixedH ? [[fixedH, 16]] : TALL, pad);
  const unit = A.unit === 'all' ? 'line' : A.unit || 'letter';
  const s = { A, look: L, font: F, W, H: box.H, size: box.size, units: place(c, box, F, W, unit, pad), pad,
    dark: parseInt(L.bg.slice(1, 3), 16) * 0.3 + parseInt(L.bg.slice(3, 5), 16) * 0.59 + parseInt(L.bg.slice(5, 7), 16) * 0.11 < 110 };
  s.zoom = (ctx) => ctx.getTransform().a;            // shadows ignore canvas scaling
  const found = letters(clean).filter((g) => /\p{Extended_Pictographic}/u.test(g)); s.emojis = found.length ? [...new Set(found)] : ['😂', '❤️', '🎉', '😍'];
  const words = clean.split(/\s+/), hold = clamp(0.9 + 0.2 * words.length, 1.4, 4);
  s.out = 0.28;
  if (A.kind === 'loop') s.T = A.T;
  if (A.kind === 'scene') s.T = s.out + A.len + hold;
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
  if (A.dots) toDots(s);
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
    if (A.draw) A.draw(c, s, q);
    else if (A.unit === 'all') whole(c, s, A.f(q, null, s), () => s.units.forEach((u) => piece(c, s, u, {})));
    else for (const u of s.units) piece(c, s, u, A.f(q, u, s));
  } else if (t < s.out) {
    // The very first picture is the finished message, so still thumbnails are never blank.
    if (A.dots) paint(c, s, (d) => [d.x, d.y, s.dotR]); else full(c, s);
    c.save(); c.globalAlpha = t / s.out; c.fillStyle = s.look.bg; c.fillRect(0, 0, s.W, s.H); c.restore();   // fades evenly, also where Hindi letters touch
  } else {
    const e = t - s.out;
    if (A.kind === 'scene') A.draw(c, s, e);
    else if (A.kind === 'enter') {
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
