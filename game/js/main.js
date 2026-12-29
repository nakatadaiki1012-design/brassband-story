import * as T from '../vendor/three.module.min.js';
import { buildRoom } from './room.js';
import { buildBand } from './band.js';
import { placeholder, cutout, ART, EXPRESSIONS } from './portrait.js';
import { PROMPTS, FACE_PROMPT, FACE_WORDS } from './prompts.js';

const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---- 状態 ----
const INIT = { week: 0, mood: 52, tired: 24, base: 18, piece: 0, rep: 10, image: 20, invite: 0, lazy: 0, members: 6, solved: false, joined: false };
let S = { ...INIT, preset: 0, time: 'day' };
const count = () => S.preset || S.members, CAP = () => Math.min(100, S.base + 30); // ★1の曲:完成度は基礎力+30まで
let mode = 'idle', busy = false, picked = null, band, talkOpen = false;
const WEEKS = [4, 5].flatMap(m => [1, 2, 3, 4].map(w => `${m}月${w}週`));
const CMDS = [
  { id: 'tone', name: '基礎', sub: '音づくり', title: '基礎練習', text: '息と音色を育てる。地味なので、やる気は少し下がる。', base: 4, mood: -3, tired: 6, done: '基礎力が伸びた' },
  { id: 'part', name: 'パート', sub: '両方少し', title: 'パート練習', text: '基礎と曲を、どちらも少しずつ伸ばす。', base: 2, piece: 4, tired: 6, done: '教え合って、少し自信がついた' },
  { id: 'invite', name: '勧誘', sub: '仲間集め', title: '新入生の勧誘', text: '校門や教室で部の楽しさを伝える。4月の前半だけ。', image: 5, mood: 2, tired: 5, done: '足を止めてくれる新入生がいた' },
  { id: 'sing', name: '歌う', sub: '音程', title: '歌う・聴く練習', text: '音程を育てる。楽器を吹かないので疲れにくい。', base: 3, mood: 1, tired: 2, done: '音程がそろってきた' },
  { id: 'ensemble', name: '合奏', sub: '曲づくり', title: '合奏', text: '曲を仕上げる。基礎力が足りないと、途中で頭打ちになる。', piece: 12, mood: 3, tired: 10, done: '曲がまとまってきた' },
  { id: 'rest', name: '休み', sub: '回復', title: '休み', text: '疲れが取れて、やる気が戻る。演奏は伸びない。', mood: 8, tired: -26, done: '気持ちが軽くなった' },
];
const NAMES = { base: '基礎力', piece: '完成度', image: '部のイメージ', mood: 'やる気', tired: '疲れ' };

// ---- 3D ----
const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio || 1, 2);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 200);
const hemi = new T.HemisphereLight('#ffffff', '#e9c9a4', 1.5), sun = new T.DirectionalLight('#fff3d8', 2.1);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 }); sun.shadow.normalBias = .06; sun.shadow.bias = -.0005; sun.shadow.radius = 3;
sun.position.set(6, 18, 11); scene.add(hemi, sun, sun.target);
const view = { yaw: 0, zoom: 1, y: 0 };

function sky() {
  const e = S.time === 'evening';
  scene.background = new T.Color(e ? '#f8b98c' : '#cdebf7'); scene.fog = new T.Fog(scene.background, 62, 120);
  sun.color.set(e ? '#ffb888' : '#fff3d8'); sun.intensity = e ? 1.9 : 2.1; hemi.color.set(e ? '#ffe2dc' : '#ffffff'); hemi.groundColor.set(e ? '#c0a0b8' : '#e9c9a4'); hemi.intensity = e ? 1.35 : 1.5;
  room.glass.color.set(e ? '#ffc27a' : '#bfe6fa'); room.beam.color.set(e ? '#ffab4d' : '#fff1b8'); room.beam.opacity = e ? .5 : .3;
}
function place() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  cam.aspect = w / h; const t = Math.tan(cam.fov * Math.PI / 360), wide = count() < 20 ? 10 : count() > 40 ? 14.5 : count() > 24 ? 12.6 : 10.6, tall = h > w * 1.2;
  const d = Math.max(14 / (2 * t), wide / (2 * t * cam.aspect)) / view.zoom, yaw = Math.PI / 4 + view.yaw, pitch = tall ? .76 : .68;
  const c = count() < 20 ? .9 : count() > 40 ? -1.4 : count() > 24 ? -.6 : .3, tgt = new T.Vector3(c, .4, c);
  cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * d, tgt.y + Math.sin(pitch) * d, tgt.z + Math.cos(yaw) * Math.cos(pitch) * d);
  scene.fog.near = d + 18; scene.fog.far = d + 70;
  cam.lookAt(tgt); cam.setViewOffset(w, h, 0, tall ? -h * .015 : Math.min(40, h * .04), w, h); cam.updateProjectionMatrix();
}
let room, roomLevel = -1;
function rebuild() {
  const lv = S.preset > 24 ? 2 : S.preset ? 1 : 0;
  if (lv !== roomLevel) { if (room) { scene.remove(room.group); room.dispose(); } room = buildRoom(lv); roomLevel = lv; scene.add(room.group); sky(); }
  if (band) { scene.remove(band.group); band.dispose(); } band = buildBand(count()); scene.add(band.group); }

// 音符
const notes = [];
function makeNotes() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(22, 48, 14, 10, -.4, 0, 7); x.fill(); x.fillRect(31, 8, 5, 40); x.beginPath(); x.moveTo(34, 8); x.quadraticCurveTo(56, 18, 48, 34); x.quadraticCurveTo(48, 22, 34, 20); x.fill();
  const map = new T.CanvasTexture(c);
  for (let i = 0; i < 12; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, color: ['#e8503a', '#f5a623', '#3d8fc9'][i % 3], depthWrite: false })); s.scale.setScalar(.5); s.userData = { p: i / 12, m: 0 }; scene.add(s); notes.push(s); }
}
function moveNotes(dt) {
  const on = ['ensemble', 'tone', 'sing', 'part'].includes(mode) && !still;
  for (const n of notes) {
    const u = n.userData; u.p += dt * .42;
    if (u.p > 1) { u.p -= 1; const l = band.members.filter(m => m.inst && (mode !== 'part' || m.inst === 'trumpet')); u.m = l[Math.random() * l.length | 0]; }
    n.visible = !!(on && u.m && band.members.includes(u.m)); if (!n.visible) continue;
    const r = u.m.root.position; n.position.set(r.x + Math.sin(u.p * 6 + u.m.seed * 9) * .22, r.y + 1.7 + u.p * 1.5, r.z); n.material.opacity = Math.min(1, u.p * 6) * (1 - u.p);
  }
}

// ---- 操作 ----
const ptr = new Map(); let moved = 0, pinch = 0;
const zoomTo = z => { view.zoom = Math.max(.75, Math.min(2.6, z)); place(); };
$('zin').onclick = () => zoomTo(view.zoom * 1.25); $('zout').onclick = () => zoomTo(view.zoom / 1.25);
const V = $('view');
V.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); V.setPointerCapture(e.pointerId); if (ptr.size === 1) moved = 0; pinch = 0; });
V.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0]; moved += Math.abs(dx) + Math.abs(e.clientY - o[1]); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomTo(view.zoom * d / pinch); pinch = d; moved = 99; }
  else if (moved > 6) { view.yaw = Math.max(-.55, Math.min(.55, view.yaw - dx * .005)); place(); }
});
const up = e => { if (ptr.delete(e.pointerId) && e.type === 'pointerup' && moved < 8 && !ptr.size) tap(e.clientX, e.clientY); pinch = 0; };
V.addEventListener('pointerup', up); V.addEventListener('pointercancel', up);
V.addEventListener('wheel', e => { e.preventDefault(); zoomTo(view.zoom * Math.exp(-e.deltaY * .0012)); }, { passive: false });
const P = new T.Vector3();
const screen = (m, y) => { m.head.getWorldPosition(P); P.y += y; P.project(cam); return [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight]; };
function tap(x, y) {
  if (busy || talkOpen) return; let best = null, bd = 34;
  for (const m of band.members) { const [u, v] = screen(m, -.25), d = Math.hypot(u - x, v - y); if (d < bd) { bd = d; best = m; } }
  if (!best) return;
  if (best === band.hero) return talk(!S.solved ? STORY : S.joined ? AFTER : BEFORE); if (best === band.teacher) return talk(TEACHER);
  talk([[memberChar(best), S.tired > 60 ? 'sad' : 'smile', S.tired > 60 ? '先生、少しだけ休みませんか。\nみんな、音に元気がなくて……。' : `${best.part}担当です。\n先生、今日もよろしくお願いします!`]]);
}

// ---- 会話 ----
const HINATA = { id: 'hinata', name: '水野 ひなた', hair: '#b5623a', style: 'pony', eye: '#c9822b', top: '#fffaf2', tie: '#d9442f', ribbon: '#ffd34d' };
const SENSEI = { id: 'teacher', name: '桐島先生', hair: '#3f3b4c', style: 'short', front: 'side', eye: '#5e7f99', top: '#5a7c9d', tie: '#e0a52e', man: true };
const memberChar = m => ({ id: 'm' + m.i, name: `${m.part}の${m.name}`, hair: m.look.hair, style: m.look.style, eye: ['#8a5a3c', '#4f7a8c', '#7a5a8c'][m.i % 3], top: '#fffaf2', tie: m.look.tie });
const STORY = [
  [HINATA, 'sad', 'あの……新しい顧問の先生ですか?'],
  [SENSEI, 'normal', '桐島です。今日からよろしく。\n部員は、これで全員?'],
  [HINATA, 'sad', 'はい、6人です。\n去年は、大会にも出られませんでした。'],
  [HINATA, 'serious', 'それでも、わたし……\n全国大会に行ってみたいんです。\nおかしいですか?'],
  [SENSEI, 'serious', '', [
    { t: 'おかしくない。まず一音から育てよう', mood: 6, go: [[SENSEI, 'smile', 'おかしくないよ。\n大きな夢ほど、最初の一音が大切なんだ。'], [HINATA, 'surprise', '一音……。'], [HINATA, 'smile', 'はい! 基礎練習、\nわたしが声をかけてみます!']] },
    { t: 'まず1曲、楽しく吹こう', mood: 9, go: [[SENSEI, 'smile', 'その前に、1曲楽しく吹こう。\n楽しそうな部には、人が集まる。'], [HINATA, 'surprise', '楽しく、ですか?'], [HINATA, 'smile', '……久しぶりです、そういうの。\n新入生にも聴いてほしいな。']] },
  ]],
];
const BEFORE = [[HINATA, 'serious', '新入生が入ってくるのは、4月だけです。\nひとりでも多く、来てほしいな。']];
const AFTER = [[HINATA, 'smile', '先生、後輩ができました!\n来年の4月まで、このメンバーですね。\nひとりも欠けずに、進みたいです。']];
const TEACHER = [[SENSEI, 'normal', '基礎だけでは、曲は仕上がらない。\n曲だけでは、音が育たない。'], [SENSEI, 'smile', '両方のつり合いを見ていこう。\nさあ、今週は何をしようか。']];
const trial = {}; // 設定画面で選んだ絵
let queue = [], cast = {}, typing = null, full = '', log = [], choosing = false;

function draw(c, ex) {
  const el = $(c.id === 'teacher' ? 'castL' : 'castR'), src = trial[c.id]?.[ex] || ART[c.id]?.[ex] || trial[c.id]?.normal || ART[c.id]?.normal;
  if (src) { const i = new Image(); i.src = src; i.alt = `${c.name}(${EXPRESSIONS[ex]})`; el.replaceChildren(i); } else el.innerHTML = placeholder(c, ex);
}
function talk(script) {
  if (talkOpen) return; talkOpen = true; queue = [...script]; log = []; cast = {}; $('castL').innerHTML = $('castR').innerHTML = ''; $('talk').hidden = false; status();
  document.querySelector('footer').hidden = $('zoom').hidden = document.querySelector('header').hidden = true; next(); $('line').focus({ preventScroll: true });
}
function say(text) {
  full = text; clearInterval(typing); typing = null; if (still) return void ($('words').textContent = text);
  let n = 0; $('words').textContent = ''; typing = setInterval(() => { $('words').textContent = text.slice(0, ++n); if (n >= text.length) { clearInterval(typing); typing = null; } }, 32);
}
function next() {
  if (choosing) return; if (typing) { clearInterval(typing); typing = null; $('words').textContent = full; return; }
  const l = queue.shift(); if (!l) return endTalk(); const [c, ex, text, opts] = l;
  draw(c, ex); $('castL').className = c.id === 'teacher' ? 'on' : 'off'; $('castR').className = c.id === 'teacher' ? 'off' : 'on'; $('who').textContent = c.name;
  if (opts) {
    choosing = true; $('talk').classList.add('choose'); say('(どう答えようか)');
    $('choices').replaceChildren(...opts.map(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.t; b.onclick = () => { choosing = false; $('talk').classList.remove('choose'); clearInterval(typing); typing = null; $('choices').replaceChildren(); S.mood = Math.min(100, S.mood + o.mood); S.solved = true; queue = [...o.go]; status(); next(); }; return b; }));
  } else { say(text); log.push([c.name, text]); }
}
function endTalk() { clearInterval(typing); typing = null; talkOpen = false; $('talk').hidden = true; document.querySelector('footer').hidden = $('zoom').hidden = document.querySelector('header').hidden = false; status(); }
$('line').onclick = next;
$('skipBtn').onclick = () => { if (choosing) return; clearInterval(typing); typing = null; const i = queue.findIndex(l => l[3]); if (i < 0) { queue = []; endTalk(); } else { queue.slice(0, i).forEach(l => log.push([l[0].name, l[2]])); queue = queue.slice(i); next(); } };
$('logBtn').onclick = () => { $('logList').replaceChildren(...log.map(([n, t]) => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = n; p.append(b, t); return p; })); $('log').showModal(); };

// ---- 毎週のコマンド ----
function issue() {
  if (S.preset) return `${S.preset}人に育ったときの見え方です。「見本の設定」で弱小に戻せます。`;
  if (!S.joined) return `部員はまだ${S.members}人。新入部員が入るのは、年に一度、4月3週だけ。`;
  if (S.piece >= CAP()) return '基礎力が足りず、曲はこれ以上仕上がらない。基礎に戻ろう。';
  if (S.lazy >= 4) return '基礎から離れすぎて、音が荒れてきた。';
  if (S.tired >= 50) return '疲れがたまり、失敗しやすい。休みも練習のうち。';
  return S.piece < S.base ? '基礎は曲より先に進んでいる。そろそろ合奏で曲を進めよう。' : '曲は進んでいる。黒い印が、今の基礎力で仕上げられる限界。';
}
const join = () => { // 新入部員:年に1回だけ
  const rep = Math.min(100, S.rep + Math.round(S.piece / 2)), rows = [['もともとの希望者', 3], [`演奏の評判 ${rep}`, rep * .08], [`部のイメージ ${S.image}`, S.image * .1], ['勧誘のがんばり', S.invite]];
  const n = Math.floor(rows.reduce((a, x) => a + x[1], 0) + 1e-9);
  $('joinNum').textContent = `${n}人`; $('joinWhy').replaceChildren(...rows.map(([t, v]) => { const l = document.createElement('li'); for (const x of [t, '+' + (+v.toFixed(1))]) { const e = document.createElement('span'); e.textContent = x; l.append(e); } return l; }));
  S.rep = rep; S.members += n; S.joined = true;
  return new Promise(r => { $('join').showModal(); $('joinGo').onclick = () => $('join').close(); $('join').onclose = () => { rebuild(); place(); r(n); }; });
};
const risk = c => c.tired < 0 ? 0 : S.tired >= 70 ? 30 : S.tired >= 50 ? 10 : 0;
function status() {
  $('week').textContent = WEEKS[S.week]; $('left').textContent = `あと${15 - S.week}週`;
  for (const k of ['base', 'piece', 'mood', 'tired']) { $(k + 'Bar').style.width = S[k] + '%'; $(k + 'Num').textContent = S[k]; }
  $('cap').style.left = `calc(${CAP()}% - 1px)`; $('issueText').textContent = issue();
  document.querySelectorAll('#cmds button').forEach(b => b.hidden = b.dataset.c === (S.joined ? 'invite' : 'part'));
  $('marks').hidden = talkOpen || busy || S.solved;
}
$('cmds').innerHTML = CMDS.map(c => `<button type="button" data-c="${c.id}" aria-pressed="false">${c.name}<small>${c.sub}</small></button>`).join('');
const gain = (c, k) => k === 'piece' ? Math.max(0, Math.min(CAP() - S.piece, c.piece || 0)) : c[k] || 0; // 完成度は基礎力で頭打ち
function pick(c) {
  picked = c; $('plan').hidden = !c; $('issue').hidden = !!c; document.querySelectorAll('#cmds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c?.id));
  if (c) { const s = n => (n > 0 ? '+' : '') + n; $('planName').textContent = c.title; $('planText').textContent = c.text; $('risk').textContent = Object.keys(NAMES).filter(k => gain(c, k)).map(k => `${NAMES[k]} ${s(gain(c, k))}`).join(' ') + ` 失敗の確率 ${risk(c)}%`; }
}
$('cmds').onclick = e => { const b = e.target.closest('button'); if (b && !busy) pick(CMDS.find(c => c.id === b.dataset.c)); };
$('planNo').onclick = () => pick(null);
function toast(t, ms = 2400) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').className = '', ms); }
$('planGo').onclick = async () => {
  const c = picked; if (!c || busy) return; busy = true; document.body.classList.add('busy'); const bad = Math.random() * 100 < risk(c);
  pick(null); mode = c.id; status(); toast(`${WEEKS[S.week]} ${c.title}`, 1800); await wait(4200);
  const add = (k, v) => S[k] = Math.max(0, Math.min(100, S[k] + v));
  const g = Object.fromEntries(Object.keys(NAMES).map(k => [k, gain(c, k)]));
  for (const k of ['base', 'piece', 'image']) add(k, bad ? Math.floor(g[k] / 2) : g[k]);
  add('mood', bad ? -6 : g.mood); add('tired', g.tired); if (c.id === 'invite') S.invite += bad ? 1 : 2;
  S.lazy = c.base ? 0 : S.lazy + 1; if (S.lazy > 4) add('base', -1);
  toast(bad ? '疲れで集中が切れてしまった\n効果は半分、やる気が下がった' : c.piece > 4 && g.piece < c.piece ? '曲が頭打ちになった\n基礎力を上げると、まだ伸びる' : c.done, 2600); S.week++;
  if (S.week === 2) { status(); await wait(1800); const n = await join(); status(); toast(`${n}人の新しい仲間が加わり、${S.members}人になった`, 3000); }
  if (S.week >= WEEKS.length) { S.week = WEEKS.length - 1; status(); await wait(2600); toast(`見本はここまでです\n基礎力 ${S.base} 完成度 ${S.piece} 部員 ${S.members}人\n4月1週へ戻ります`, 5200); await wait(5200); S = { ...S, ...INIT }; rebuild(); place(); }
  mode = 'idle'; busy = false; document.body.classList.remove('busy'); status(); marks();
};

// ---- 見本の設定 ----
$('menuBtn').onclick = () => { marks(); $('menu').showModal(); };
const seg = (id, list, get, set) => { const el = $(id), show = () => { el.innerHTML = list.map(([v, t], i) => `<button type="button" data-i="${i}" aria-pressed="${v === get()}">${t}</button>`).join(''); }; el.onclick = e => { const b = e.target.closest('button'); if (b) { set(list[b.dataset.i][0]); show(); } }; el.show = show; };
seg('segN', [[0, '弱小'], [24, '24人'], [40, '40人'], [55, '55人']], () => S.preset, v => { S.preset = v; status(); rebuild(); place(); slow = 0; });
seg('segT', [['day', '昼'], ['evening', '夕方']], () => S.time, v => { S.time = v; sky(); place(); });
seg('segF', [[20, '元気'], [46, 'ふつう'], [78, 'へとへと']], () => S.tired < 35 ? 20 : S.tired > 60 ? 78 : 46, v => { S.tired = v; status(); });
function marks() { ['segN', 'segT', 'segF'].forEach(k => $(k).show()); }
const copy = async t => { try { await navigator.clipboard.writeText(t); $('copied').textContent = '依頼文を写しました。Geminiに貼り付けてください。'; } catch { $('copied').textContent = t; } };
$('art').innerHTML = Object.entries(PROMPTS).map(([k, p]) => `<div><b>${p.name}</b><div class="row"><button type="button" data-k="${k}">最初の絵の依頼文を写す</button></div>
<div class="row"><label for="ex-${k}">どの表情の絵ですか<select id="ex-${k}">${Object.entries(EXPRESSIONS).map(([e, n]) => `<option value="${e}">${n}</option>`).join('')}</select></label><label for="file-${k}">できた絵を選ぶ<input id="file-${k}" type="file" accept="image/png,image/jpeg,image/webp"></label></div></div>`).join('') + '<div><b>ほかの表情</b><div class="row"><button type="button" data-k="face">表情違いの依頼文を写す</button></div></div>';
$('art').onclick = e => { const k = e.target.dataset?.k; if (k) copy(k === 'face' ? `${FACE_PROMPT}\n\n(【 】の中を、描きたい表情に入れ替える)\n${FACE_WORDS.join('\n')}` : PROMPTS[k].text); };
$('art').onchange = async e => {
  if (e.target.type !== 'file' || !e.target.files[0]) return; const k = e.target.id.slice(5), ex = $('ex-' + k).value;
  try { (trial[k] ||= {})[ex] = await cutout(e.target.files[0]); $('copied').textContent = `${PROMPTS[k].name}の「${EXPRESSIONS[ex]}」を入れました。`; } catch { $('copied').textContent = 'この絵は読み込めませんでした。PNGかJPEGで試してください。'; }
};
$('tryTalk').onclick = () => { $('menu').close(); if (!busy) talk(STORY); };

// ---- 毎コマ ----
let last = 0, slow = 0, acc = 0, frames = 0;
function frame(ms) {
  requestAnimationFrame(frame); const raw = (ms - last) / 1000, dt = Math.min(.05, raw); last = ms;
  band.update(ms / 1000, dt, { mode, tired: S.tired, mood: S.mood, still }); moveNotes(dt); renderer.render(scene, cam);
  if (!$('marks').hidden) { const [x, y] = screen(band.hero, .55); $('marks').firstChild.style.transform = `translate(${x - 24}px,${y - 52}px)`; }
  if (raw < 1) { acc += raw; frames++; }
  if (acc > 1.5) { const f = frames / acc; $('fps').textContent = `1秒に約${Math.round(f)}コマ`; acc = frames = 0; slow = f < 28 ? slow + 1 : 0; if (slow > 1) { slow = 0; if (ratio > 1) { ratio = 1; place(); } else if (sun.castShadow) sun.castShadow = false; } }
}
const mark = document.createElement('button'); mark.type = 'button'; mark.setAttribute('aria-label', '悩みのある部員と話す'); mark.innerHTML = '<span>!</span>'; mark.onclick = () => talk(STORY); $('marks').append(mark);

async function start(saved) {
  if (saved?.v4) S = { ...S, ...saved.v4 };
  try { await Promise.race([Promise.all(['700', '900'].map(w => document.fonts.load(`${w} 40px "Zen Maru Gothic"`, '今週の目標音程をそろえる吹奏楽部全国へ一音に心まずは仲間!部員募集中'))), wait(2500)]); } catch {}
  makeNotes(); rebuild(); place(); status(); marks(); addEventListener('resize', place); requestAnimationFrame(t => { last = t; frame(t); $('load').remove(); });
}
const hot = self.claude?.hot; hot?.snapshot?.(() => ({ v4: S }));
const fail = e => { console.error(e); const l = $('load'); if (l) l.textContent = 'この端末では3Dを表示できませんでした'; };
if (hot?.ready) hot.ready(d => start(d).catch(fail)); else start().catch(fail);
