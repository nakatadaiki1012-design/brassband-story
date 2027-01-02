// 手前にイラストが出る会話
import { placeholder, ART, EXPRESSIONS, trial, faceOf, hairOf } from './portrait.js';
import { PARTS } from './data.js';
import { still, spot } from './scene.js';
const $ = id => document.getElementById(id);
export const HINATA = { id: 'hinata', name: '水野 ひなた', hair: '#b5623a', style: 'pony', eye: '#c9822b', top: '#fffaf2', tie: '#d9442f', ribbon: '#ffd34d' };
export const SENSEI = { id: 'teacher', name: '顧問 宇佐美 かおり', hair: '#a8764f', style: 'bob', eye: '#a5703c', top: '#e98585', tie: '#fffaf2' };
// 楽器を持つ手の絵(art/hold_楽器.webp)。数字は、顔にかからないよう下げる割合(%)
// m:絵の中の吹き口の位置(%)。それを to(人物の口のすぐ下)に合わせ、r 度回し、s 倍にする
const HOLD = {
  t: { m: [89, 52], to: [51, 56], s: .85 }, c: { m: [90, 41], to: [51, 56], r: -15, s: .78 }, o: { m: [87, 40], to: [51, 56], r: -14, s: .78 },
  u: { m: [49, 57], to: [53, 57], r: -12, s: 1.45 }, e: { m: [45, 54], to: [53, 58], r: -8, s: 1.3 }, h: { m: [46, 36], to: [50, 55], s: 1.15 }, b: { m: [65, 56], to: [52, 59], r: -6, s: 1.25 },
  p: { m: [52, 82], to: [30, 90], s: 1.3 }, k: { m: [68, 75], to: [82, 92], s: 1.7 },
  s: { m: [62, 31], to: [51, 56], s: 1.2 }, g: { m: [51, 50], to: [52, 55], s: 1.25 }, f: { m: [84, 46], to: [80, 50], s: .92 },
};
export const person = m => m.hero ? { ...HINATA, hold: m.inst } : { id: 'm' + m.id, hold: m.inst, art: faceOf(m), name: `${PARTS[m.inst]} ${m.name}`, hair: hairOf(m), style: ['bob', 'pony', 'short', 'long', 'spiky', 'twin'][m.style], eye: ['#8a5a3c', '#4f7a8c', '#7a5a8c'][m.id % 3], top: '#fffaf2', tie: { 1: '#58a55c', 2: '#d9442f', 3: '#3d8fc9' }[m.grade], ribbon: '#e8503a' };
let queue = [], typing = null, full = '', log = [], choosing = false, finish = null;
export const talking = () => !!finish;
/* 絵を、会話で出る前に読みこんでおく(ふつうの表情を先に)。3枚ずつ順に読むので、ゲームの動きはじゃましない */
export function warm() { const all = Object.values(ART).flatMap(o => Object.entries(o)), l = [...all.filter(e => e[0] === 'normal'), ...all.filter(e => e[0] !== 'normal')].map(e => e[1]).concat(Object.keys(HOLD).map(k => `art/hold_${k}.webp`)); let n = 0; const next = () => { const src = l[n++]; if (!src) return; const i = pic(src), go = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(next); if (i.complete) go(); else { i.addEventListener('load', go, { once: true }); i.addEventListener('error', next, { once: true }); } }; for (let k = 0; k < 3; k++) next(); }
const pics = new Map(), pic = src => { if (!pics.has(src)) { const i = new Image(); i.src = src; pics.set(src, i); } return pics.get(src); };
const source = (c, ex) => { const k = c.art || c.id; return trial[k]?.[ex] || ART[k]?.[ex] || trial[k]?.normal || ART[k]?.normal || ART[k]?.smile; };
// 左の先生は右向き、右の部員は左向きにして、向かい合わせる(もとの絵が逆を向いている人だけ反転)
const FLIP = ['teacher', 'm_spiky'];
function draw(c, ex) {
  const el = $(c.id === 'teacher' ? 'castL' : 'castR'), src = source(c, ex);
  if (src) { const i = pic(src); i.className = FLIP.includes(c.art || c.id) ? 'flip' : ''; i.alt = `${c.name}(${EXPRESSIONS[ex]})`; el.replaceChildren(i); el.classList.toggle('held', c.hold in HOLD); if (c.hold in HOLD) { const h = pic(`art/hold_${c.hold}.webp`).cloneNode(); h.className = 'hold'; h.alt = ''; const { m, to, r = 0, s = 1 } = HOLD[c.hold]; h.style.transformOrigin = `${m[0]}% ${m[1]}%`; h.style.transform = `translate(${to[0] - m[0]}%,${to[1] - m[1]}%) rotate(${r}deg) scale(${s})`; el.append(h); } } else { el.classList.remove('held'); el.innerHTML = placeholder(c, ex); }
}
const stop = () => { clearInterval(typing); typing = null; };
// script: [人物, 表情, せりふ, 選択肢?] の一覧。選択肢は { t, go(続き), do(結果) }
export function talk(script) {
  if (finish) return Promise.resolve(); queue = [...script]; log = []; script.forEach(([c, ex]) => { const src = source(c, ex); if (src) pic(src); }); $('castL').innerHTML = $('castR').innerHTML = ''; $('talk').hidden = false; $('hud').hidden = true;
  return new Promise(r => { finish = r; next(); $('line').focus({ preventScroll: true }); });
}
function say(text) { full = text; stop(); if (still) return void ($('words').textContent = text); let n = 0; $('words').textContent = ''; typing = setInterval(() => { $('words').textContent = text.slice(0, ++n); if (n >= text.length) stop(); }, 30); }
function next() {
  if (choosing || !finish) return; if (typing) { stop(); $('words').textContent = full; return; }
  const l = queue.shift(); if (!l) return end(); const [c, ex, text, opts] = l, t = c.id === 'teacher';
  draw(c, ex); spot(c); $('castL').className = t ? 'on' : 'off'; $('castR').classList.toggle('on', !t); $('castR').classList.toggle('off', t); $('who').textContent = c.name;
  if (!opts) { say(text); log.push([c.name, text]); return; }
  choosing = true; $('talk').classList.add('choose'); say(text || '(どうしようか)');
  $('choices').replaceChildren(...opts.map(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.t; if (o.best && document.body.matches('.dev.bestOn')) { b.textContent = '★最善 ' + o.t; b.classList.add('bestPick'); } b.onclick = async () => { choosing = false; $('talk').classList.remove('choose'); stop(); $('choices').replaceChildren(); const more = await o.do?.(); queue = [...(more || o.go || []), ...queue]; next(); }; return b; }));
}
function end() { stop(); spot(null); $('talk').hidden = true; $('hud').hidden = false; const f = finish; finish = null; f?.(); }
$('line').onclick = next;
$('skipBtn').onclick = () => { if (choosing) return; stop(); const i = queue.findIndex(l => l[3]); if (i < 0) { queue = []; end(); } else { queue.slice(0, i).forEach(l => log.push([l[0].name, l[2]])); queue = queue.slice(i); next(); } };
$('logBtn').onclick = () => { $('logList').replaceChildren(...log.map(([n, t]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = n; p.append(b, t); return p; })); $('log').showModal(); };
