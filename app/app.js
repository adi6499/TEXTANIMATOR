import { ANIMATIONS, LOOKS, FONTS, makeScene, render } from './animations.js';

const $ = (id) => document.getElementById(id);
const SAMPLE = 'Hello! 👋';
const GROUPS = [['all', 'All'], ['fun', 'Fun'], ['dots', 'Dots'], ['party', 'Celebrate'], ['love', 'Love'], ['calm', 'Calm'], ['bold', 'Bold']];
const kept = (() => { try { return JSON.parse(localStorage.getItem('style')) || {}; } catch { return {}; } })();
const has = (list, id) => list.some((x) => x.id === id);
const state = {
  text: '', group: 'all',
  anim: has(ANIMATIONS, kept.anim) ? kept.anim : 'pop',
  look: has(LOOKS, kept.look) ? kept.look : 'white',
  font: has(FONTS, kept.font) ? kept.font : 'clean',
};
const typed = () => state.text.trim();
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- live previews ---------- */
const big = $('big'), bigC = big.getContext('2d');
let bigScene, bigStart = performance.now();
const tiles = [];

function shortText() {                    // the small tiles show the beginning of a long message
  const t = (typed() || SAMPLE).replace(/\s+/g, ' ');
  if (t.length <= 26) return t;
  const cut = t.slice(0, 26).replace(/\s+\S*$/, '');
  return cut.length > 24 ? t : cut + '…';
}
function layoutBig() {
  bigScene = makeScene(bigC, { ...state, text: typed() || SAMPLE });
  const k = Math.min(2, Math.max(1, devicePixelRatio || 1)) ;
  big.width = bigScene.W * k; big.height = bigScene.H * k; big.k = k;
  bigStart = performance.now();
}
function layoutTiles() {
  const text = shortText();
  // Only tiles on the screen are prepared; the others wait until they are scrolled to.
  for (const t of tiles) { t.scene = null; t.want = { text, anim: t.id, look: state.look, font: state.font, fixedH: 250 }; }
}
let lastTiles = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if ($('all').open) return;                 // nothing behind the open list needs drawing
  bigC.setTransform(big.k, 0, 0, big.k, 0, 0);
  render(bigC, bigScene, (now - bigStart) / 1000);
  if (now - lastTiles < 32) return;
  lastTiles = now;
  const begun = performance.now();           // new tiles get a little time per round, so scrolling never sticks
  for (const t of tiles) {
    if (!t.seen || t.el.hidden) continue;
    if (!t.scene) { if (performance.now() - begun > 12) continue; t.c.setTransform(1, 0, 0, 1, 0, 0); t.scene = makeScene(t.c, t.want); }
    const still = calmMotion.matches && !t.hover;
    if (still && t.drawn === t.scene) continue;
    t.c.setTransform(t.k, 0, 0, t.k, 0, 0); render(t.c, t.scene, still ? 0 : now / 1000); t.drawn = t.scene;
  }
}

/* ---------- making the file in the background ---------- */
const worker = new Worker('worker.js', { type: 'module' });
let job = 0, timer; const ready = { gif: null, mp4: null }, waiting = new Map();
worker.onmessage = ({ data }) => {
  const w = waiting.get(data.id); waiting.delete(data.id);
  if (!w) return;
  if (data.error) w.reject(new Error(data.error));
  else w.resolve(new File([data.bytes], `message.${data.format}`, { type: data.format === 'gif' ? 'image/gif' : 'video/mp4' }));
};
worker.onerror = () => { for (const w of waiting.values()) w.reject(new Error('old')); waiting.clear(); };   // a browser too old for this
function make(format) {                   // the same message is never made twice
  if (!ready[format]) {
    const id = ++job;
    ready[format] = new Promise((resolve, reject) => { waiting.set(id, { resolve, reject }); });
    ready[format].catch(() => {});
    worker.postMessage({ id, format, text: typed(), anim: state.anim, look: state.look, font: state.font });
  }
  return ready[format];
}
const BUTTONS = () => [$('go'), $('whatsapp'), $('second'), $('save')];
function changed() {
  ready.gif = ready.mp4 = null; clearTimeout(timer); note('');
  const on = !!typed();
  for (const b of BUTTONS()) b.disabled = !on;
  label();
  if (on) timer = setTimeout(() => make(best()), 350);
  try { localStorage.setItem('style', JSON.stringify({ anim: state.anim, look: state.look, font: state.font })); } catch { /* private window */ }
}

/* ---------- sending ---------- */
const phone = window.AnimatedPhone;       // the Android app lends us its Share, WhatsApp and Save
let way = phone ? 'share' : 'save';       // 'copy' with the local server, 'share' on phones, 'save' for the website on a PC
let video = 'VideoEncoder' in window; const touch = matchMedia('(pointer: coarse)').matches;
// WhatsApp turns a GIF from a website, or one pasted on a PC, into a still picture, so those send a short video.
// Our Android app hands its GIF over directly, and that one moves.
const best = () => (!phone && video ? 'mp4' : 'gif'), other = () => (best() === 'mp4' ? 'gif' : 'mp4');
const base64 = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(file); });
const note = (t) => { $('note').textContent = t; };
function label() {
  $('go').textContent = !typed() ? 'Type a message first' : { copy: 'Copy', share: 'Share', save: video ? 'Save video' : 'Save GIF' }[way];
  $('second').textContent = `${{ copy: 'Copy', share: 'Share', save: 'Save' }[way]} as ${other() === 'gif' ? 'GIF' : 'video'}`;
  $('second').hidden = !video;
}

function download(file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function send(format, how) {
  const buttons = BUTTONS(), main = $('go');
  buttons.forEach((b) => { b.disabled = true; });
  const slow = setTimeout(() => { main.textContent = 'Getting it ready…'; }, 150);
  let done = '';
  try {
    const file = await make(format).catch((e) => { if (format === 'mp4' && e.message !== 'old') throw new Error('video'); throw e; }), kb = Math.round(file.size / 1024);
    if (phone) {
      const r = phone.send(await base64(file), format, how);
      if (r !== 'ok') throw new Error(r);
      if (how === 'save') note('Saved in your Gallery');
    } else if (how === 'copy') {
      const r = await fetch('/api/copy', { method: 'POST', body: file });
      if (!r.ok) throw new Error('copy');
      done = 'Copied ✓'; note(format === 'mp4' ? 'Now open the chat and press Ctrl + V' : 'GIF copied. Good for email and Telegram; WhatsApp shows it still.');
    } else if (how === 'share') {
      await navigator.share({ files: [file] });
      note(format === 'mp4' ? 'If WhatsApp shows a GIF switch, turn it on and it plays by itself.' : '');
    } else { download(file); note(way === 'save' ? `Saved in Downloads. Now ${touch ? 'add it to' : 'drag it into'} your chat.` : `Saved in Downloads (${kb} KB)`); }
  } catch (e) {
    if (e.name === 'NotAllowedError') note('Ready now. Press Share once more.');
    else if (e.message === 'video') {
      ready.mp4 = null;
      if (phone) note('This phone could not make the video. Please use the GIF.');
      else { video = false; make('gif'); note('No video on this phone or browser, so it is a GIF now. Press the button once more.'); }
    }
    else if (e.message === 'old') note('Please update your browser, then try again.');
    else if (e.name !== 'AbortError') note(how === 'copy' ? 'Could not copy. Use Save GIF instead.' : 'That did not work. Please try again.');
  }
  clearTimeout(slow);
  buttons.forEach((b) => { b.disabled = !typed(); }); label();
  if (done) { main.textContent = done; setTimeout(label, 1800); }
}

/* ---------- controls ---------- */
function group(box, list, key, build) {
  for (const x of list) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = x.id; build(b, x);
    b.onclick = () => { state[key] = x.id; mark(); layoutBig(); if (key !== 'anim') layoutTiles(); changed(); };
    box.append(b);
  }
}
function mark() {
  for (const [box, key] of [['looks', 'look'], ['fonts', 'font'], ['grid', 'anim'], ['chips', 'group']]) {
    for (const b of $(box).children) b.setAttribute('aria-pressed', String(b.dataset.id === state[key]));
  }
}
group($('looks'), LOOKS, 'look', (b, x) => { b.style.background = x.bg; b.style.color = x.fg; b.textContent = 'A'; b.title = x.name; b.setAttribute('aria-label', x.name); });
group($('fonts'), FONTS, 'font', (b, x) => { b.textContent = x.name; b.style.font = x.css.replace('$px', '14px'); });
group($('grid'), ANIMATIONS, 'anim', (b, x) => {
  b.className = 'tile';
  const cv = document.createElement('canvas'); cv.width = 480; cv.height = 250; cv.setAttribute('aria-hidden', 'true');
  b.append(cv, x.name);
  const t = { id: x.id, el: b, c: cv.getContext('2d'), k: 1, seen: false };
  b.onpointerenter = () => { t.hover = true; }; b.onpointerleave = () => { t.hover = false; };
  tiles.push(t);
});
for (const [id, name] of GROUPS) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.textContent = name;
  b.onclick = () => { state.group = id; for (const t of tiles) t.el.hidden = id !== 'all' && ANIMATIONS.find((a) => a.id === t.id).group !== id; mark(); };
  $('chips').append(b);
}
const eye = new IntersectionObserver((es) => { for (const e of es) tiles.find((t) => t.el === e.target).seen = e.isIntersecting; }, { rootMargin: '80px' });
tiles.forEach((t) => eye.observe(t.el));

let settle;
$('text').oninput = () => {
  state.text = $('text').value; layoutBig(); changed();
  clearTimeout(settle); settle = setTimeout(layoutTiles, 120);
};
$('text').onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && typed()) { e.preventDefault(); $('go').click(); } };
$('go').onclick = () => send(best(), way);
$('second').onclick = () => send(other(), way);
$('whatsapp').onclick = () => send('gif', 'whatsapp');
$('save').onclick = () => send('gif', 'save');

/* ---------- fun extras ---------- */
// [message, animation, colour]
const READY = {
  'Every day': [['Good morning ☀️', 'sun', 'yellow'], ['Good afternoon 🌤️', 'rise', 'blue'], ['Good evening 🌆', 'fade', 'orange'], ['Good night 🌙', 'moon', 'navy'], ['Hello! 👋', 'wave', 'white'], ['How are you? 😊', 'typing', 'white'],
    ['Thank you 🙏', 'petals', 'white'], ['Welcome! 🤗', 'pop', 'green'], ['Sorry 🥺', 'rain', 'blue'], ['OK 👍', 'stamp', 'green'], ['Yes! ✅', 'jump', 'green'], ['No ❌', 'shake', 'white'], ['Take care 💚', 'butterflies', 'green'], ['Have a great day! 🌈', 'rainbow', 'white']],
  'Wishes': [['Happy birthday! 🎂', 'gift', 'pink'], ['Happy anniversary! 💞', 'bigheart', 'pink'], ['Congratulations! 🎉', 'countdown', 'white'], ['Best of luck! 🍀', 'magic', 'green'], ['Get well soon 💐', 'petals', 'pink'], ['Well done! 👏', 'clap', 'yellow'],
    ['You are a champion! 🏆', 'winner', 'navy'], ['Happy journey! ✈️', 'rocket', 'blue'], ['Welcome baby! 👶', 'balloons', 'blue'], ['Happy new home! 🏠', 'lights', 'yellow'], ['Happy married life! 💍', 'hearts', 'pink'], ['So proud of you! 🌟', 'sparkle', 'navy']],
  'Festivals': [['Happy New Year! 🎆', 'fireworks', 'navy'], ['Welcome 2027! ✨', 'countdown', 'black'], ['Merry Christmas! 🎄', 'christmas', 'navy'], ['Happy Makar Sankranti! 🪁', 'kites', 'blue'], ['Happy Republic Day! 🧡🤍💚', 'tiranga', 'white'], ['Happy Maha Shivratri 🔱', 'moon', 'navy'],
    ['Happy Holi! 🎨', 'holi', 'white'], ['Happy Gudi Padwa! 🚩', 'petals', 'orange'], ['Eid Mubarak! 🌙', 'moon', 'navy'], ['Happy Ram Navami 🏹', 'diyas', 'orange'], ['Happy Independence Day! 🧡🤍💚', 'tiranga', 'white'], ['Happy Raksha Bandhan! 🎀', 'hearts', 'yellow'],
    ['Happy Janmashtami! 🦚', 'music', 'blue'], ['Happy Ganesh Chaturthi! 🌺', 'diyas', 'orange'], ['Happy Navratri! 💃', 'dance', 'pink'], ['Happy Dussehra! 🏹', 'fire', 'orange'], ['Happy Diwali! 🪔', 'sparkler', 'navy'], ['Happy Bhai Dooj! 💛', 'lights', 'yellow']],
  'Love': [['I love you ❤️', 'hearts', 'pink'], ['Miss you 🥹', 'cat', 'blue'], ['You are special 💖', 'bigheart', 'white'], ['Thinking of you 💭', 'typing', 'pink'], ['You made my day 😊', 'sun', 'yellow'], ['Best friends forever 👯', 'dance', 'yellow'], ['Love you Maa ❤️', 'butterflies', 'pink'], ['Love you Papa ❤️', 'beat', 'blue'], ['Hugs! 🤗', 'jelly', 'orange']],
  'Funny': [['LOL 😂', 'emojirain', 'yellow'], ['Party time! 🕺', 'disco', 'black'], ['Let’s go! 🚀', 'rocket', 'black'], ['Boo! 👻', 'ghosts', 'black'], ['What a shot! 🏏', 'cricket', 'green'], ['Goal! ⚽', 'football', 'green'], ['I am hungry 🍕', 'shake', 'orange'], ['Chai time ☕', 'swing', 'yellow'],
    ['Salary day! 💰', 'coins', 'green'], ['Weekend! 🎉', 'confetti', 'white'], ['Not again 🙈', 'monkeys', 'white'], ['I am on fire! 🔥', 'fire', 'black'], ['Monday again 😴', 'domino', 'blue'], ['Coming in 5 minutes 😅', 'train', 'white']],
  'Work': [['Meeting in 10 minutes ⏰', 'stamp', 'yellow'], ['On my way 🚗', 'slide', 'white'], ['Call me when free 📞', 'shake', 'green'], ['Order received. Thank you! 📦', 'rise', 'white'], ['Payment received. Thank you! ✅', 'pop', 'green'], ['Order dispatched 🚚', 'slide', 'blue'], ['Please check your email 📧', 'type', 'white'],
    ['Great work, team! 👏', 'clap', 'blue'], ['Offer ends today! ⏳', 'neon', 'black'], ['Target achieved! 🎯', 'winner', 'navy'], ['Office closed tomorrow 🏖️', 'dotboard', 'black'], ['Thank you for your business 🤝', 'fade', 'navy']],
  'हिंदी': [['शुभ प्रभात 🌸', 'petals', 'yellow'], ['शुभ रात्रि 🌙', 'moon', 'navy'], ['धन्यवाद 🙏', 'dots', 'green'], ['नमस्ते 🙏', 'wave', 'orange'], ['जन्मदिन मुबारक हो! 🎂', 'gift', 'pink'], ['बहुत बहुत बधाई! 🎉', 'confetti', 'white'], ['नव वर्ष की शुभकामनाएँ! 🎆', 'fireworks', 'navy'],
    ['शुभ दीपावली! 🪔', 'sparkler', 'navy'], ['होली मुबारक! 🎨', 'holi', 'white'], ['गणतंत्र दिवस की शुभकामनाएँ 🧡🤍💚', 'tiranga', 'white'], ['जय श्री राम 🚩', 'diyas', 'orange'], ['जय माता दी 🌺', 'petals', 'pink'], ['क्या बात है! 👏', 'clap', 'yellow'], ['चाय पीने चलें? ☕', 'swing', 'yellow']],
  'मराठी': [['शुभ सकाळ ☀️', 'sun', 'yellow'], ['शुभ रात्री 🌙', 'moon', 'navy'], ['गणपती बाप्पा मोरया! 🙏', 'diyas', 'orange'], ['वाढदिवसाच्या हार्दिक शुभेच्छा! 🎂', 'gift', 'pink'], ['हार्दिक अभिनंदन! 🎉', 'confetti', 'white'], ['नवीन वर्षाच्या शुभेच्छा! 🎆', 'fireworks', 'navy'],
    ['तिळगुळ घ्या, गोड गोड बोला! 🪁', 'kites', 'yellow'], ['गुढीपाडव्याच्या शुभेच्छा! 🚩', 'petals', 'orange'], ['जय महाराष्ट्र! 🚩', 'stamp', 'orange'], ['मनःपूर्वक आभार 🙏', 'dots', 'green'], ['जय जय राम कृष्ण हरी 🙏', 'music', 'orange'], ['लय भारी! 👌', 'jump', 'yellow'], ['काळजी घ्या 💚', 'butterflies', 'green']],
};
const EVERY = Object.values(READY).flat();
const FIRST = ['Happy New Year! 🎆', 'Good morning ☀️', 'Happy birthday! 🎂', 'Thank you 🙏', 'Congratulations! 🎉', 'I love you ❤️', 'LOL 😂', 'शुभ प्रभात 🌸', 'गणपती बाप्पा मोरया! 🙏', 'Good night 🌙', 'OK 👍'];
function show() { mark(); layoutBig(); layoutTiles(); changed(); if (innerWidth > 860) $('grid').querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); }
function readyButton([text, anim, look]) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
  b.onclick = () => { $('text').value = state.text = text; Object.assign(state, { anim, look }); $('ready').hidden = false; $('all').close(); show(); if (innerWidth <= 860) scrollTo({ top: 0 }); };
  return b;
}
const more = document.createElement('button'); more.type = 'button'; more.className = 'more-ready'; more.textContent = 'All messages'; more.onclick = () => $('all').showModal();
$('ready').append(more, ...FIRST.map((t) => readyButton(EVERY.find((r) => r[0] === t))));
for (const [name, list] of Object.entries(READY)) {
  const h = document.createElement('h2'), box = document.createElement('div'); h.textContent = name; box.className = 'set'; box.append(...list.map(readyButton)); $('lists').append(h, box);
}
$('all').onclick = (e) => { if (e.target === $('all')) $('all').close(); };
$('close').onclick = () => $('all').close();
window.goBack = () => { const was = $('all').open; $('all').close(); return was; };      // the phone's Back button closes the list first
// Ready messages step aside once you write your own.
$('text').addEventListener('input', () => { $('ready').hidden = !!typed() && !EVERY.some((r) => r[0] === typed()); });
$('dice').onclick = () => {
  const other = (list, now) => { const l = list.filter((x) => x.id !== now); return l[Math.floor(Math.random() * l.length)].id; };
  state.group = 'all'; for (const t of tiles) t.el.hidden = false;
  Object.assign(state, { anim: other(ANIMATIONS, state.anim), look: other(LOOKS, state.look), font: other(FONTS, state.font) }); show();
};
window.takeText = (t) => { $('text').value = state.text = String(t).slice(0, 240); $('ready').hidden = true; show(); };   // text sent to the phone app from another app

state.text = $('text').value;
mark(); layoutBig(); layoutTiles(); changed(); requestAnimationFrame(frame);

(async () => {
  if (!phone && ['localhost', '127.0.0.1'].includes(location.hostname)) try { const r = await fetch('/api/copy'); if (r.ok && (await r.json()).copy) way = 'copy'; } catch { /* not on this PC */ }
  if (way === 'save' && touch) {
    try { if (navigator.canShare?.({ files: [new File([new Uint8Array(1)], 'a.gif', { type: 'image/gif' })] })) way = 'share'; } catch { /* no sharing */ }
  }
  $('save').hidden = way === 'save'; if (phone) { $('save').textContent = 'Save'; $('whatsapp').hidden = !phone.hasWhatsApp(); }
  changed();
})();
