// 手前にイラストが出る会話
import { placeholder, ART, EXPRESSIONS, trial, faceOf, hairOf } from './portrait.js';
import { PARTS } from './data.js';
import { still } from './scene.js';
const $ = id => document.getElementById(id);
export const HINATA = { id: 'hinata', name: '水野 ひなた', hair: '#b5623a', style: 'pony', eye: '#c9822b', top: '#fffaf2', tie: '#d9442f', ribbon: '#ffd34d' };
export const SENSEI = { id: 'teacher', name: '顧問 宇佐美 かおり', hair: '#a8764f', style: 'bob', eye: '#a5703c', top: '#e98585', tie: '#fffaf2' };
// 楽器を持つ手の絵(art/hold_楽器.webp)。数字は、顔にかからないよう下げる割合(%)
const HOLD = { f: 4, o: 4, c: 4, g: 8, s: 10, t: 1 }; /* 手だけの絵(手首はぼかしてある)。前の腕つきの絵は hold_?.webp に残っているが使わない */
export const person = m => m.hero ? { ...HINATA, hold: m.inst } : { id: 'm' + m.id, hold: m.inst, art: faceOf(m), name: `${PARTS[m.inst]} ${m.name}`, hair: hairOf(m), style: ['bob', 'pony', 'short', 'long', 'spiky', 'twin'][m.style], eye: ['#8a5a3c', '#4f7a8c', '#7a5a8c'][m.id % 3], top: '#fffaf2', tie: { 1: '#58a55c', 2: '#d9442f', 3: '#3d8fc9' }[m.grade], ribbon: '#e8503a' };
let queue = [], typing = null, full = '', log = [], choosing = false, finish = null;
export const talking = () => !!finish;
const pics = new Map(), pic = src => { if (!pics.has(src)) { const i = new Image(); i.src = src; pics.set(src, i); } return pics.get(src); };
const source = (c, ex) => { const k = c.art || c.id; return trial[k]?.[ex] || ART[k]?.[ex] || trial[k]?.normal || ART[k]?.normal || ART[k]?.smile; };
// 左の先生は右向き、右の部員は左向きにして、向かい合わせる(もとの絵が逆を向いている人だけ反転)
const FLIP = ['teacher', 'm_spiky'];
function draw(c, ex) {
  const el = $(c.id === 'teacher' ? 'castL' : 'castR'), src = source(c, ex);
  if (src) { const i = pic(src); i.className = FLIP.includes(c.art || c.id) ? 'flip' : ''; i.alt = `${c.name}(${EXPRESSIONS[ex]})`; el.replaceChildren(i); el.classList.toggle('held', c.hold in HOLD); if (c.hold in HOLD) { const h = pic(`art/hold_${c.hold}.webp`).cloneNode(); h.className = 'hold'; h.alt = ''; const [dy, dx = 0] = [HOLD[c.hold]].flat(); h.style.transform = `translate(${dx}%,${dy}%)`; el.append(h); } } else { el.classList.remove('held'); el.innerHTML = placeholder(c, ex); }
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
  draw(c, ex); $('castL').className = t ? 'on' : 'off'; $('castR').classList.toggle('on', !t); $('castR').classList.toggle('off', t); $('who').textContent = c.name;
  if (!opts) { say(text); log.push([c.name, text]); return; }
  choosing = true; $('talk').classList.add('choose'); say(text || '(どうしようか)');
  $('choices').replaceChildren(...opts.map(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.t; b.onclick = async () => { choosing = false; $('talk').classList.remove('choose'); stop(); $('choices').replaceChildren(); const more = await o.do?.(); queue = [...(more || o.go || []), ...queue]; next(); }; return b; }));
}
function end() { stop(); $('talk').hidden = true; $('hud').hidden = false; const f = finish; finish = null; f?.(); }
$('line').onclick = next;
$('skipBtn').onclick = () => { if (choosing) return; stop(); const i = queue.findIndex(l => l[3]); if (i < 0) { queue = []; end(); } else { queue.slice(0, i).forEach(l => log.push([l[0].name, l[2]])); queue = queue.slice(i); next(); } };
$('logBtn').onclick = () => { $('logList').replaceChildren(...log.map(([n, t]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = n; p.append(b, t); return p; })); $('log').showModal(); };
