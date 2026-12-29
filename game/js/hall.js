// 演奏会と大会の会場。1つの組み立て方に、会場ごとの色と飾りを当てはめる
// 向き:x=客席から見て右 y=上 z=客席の奥へ。指揮者が原点
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon } from './parts.js';
import { CENTER, flat, risers } from './room.js';

const Q = Math.PI / 2, BACK = -12.2, FRONT = 2.5, WING = 10.6;
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const HAIR = ['#3a2a2a', '#5b3a2b', '#7a4a2e', '#2d2b3d', '#93603a', '#4a3040'], GREY = ['#d9d6d0', '#b9b5b0', '#8d8a94', '#ece9e2', '#6d6670'];
const TOPS = ['#c96a5a', '#5a84a8', '#d9a648', '#7a9a6a', '#8a6a9a', '#e8dcc8', '#4d5a72', '#d98a9a'], SKIN = ['#fbdcc4', '#f4cdb0', '#fde4d2'];

// depth:客席の列 floor:客席の床の高さ rake:1列ごとの上がり方 half:客席の幅の半分
export const VENUES = {
  gym: { name: '学校の体育館', seats: 400, note: '校歌の響く、いつもの体育館。2階の通路とバスケットゴールがあり、パイプ椅子が並びます。', rows: 12, floor: -1.25, rake: 0, half: 12.4, high: 11, gap: 1.35, step: 1.12, seat: '#8793a8', chair: 'pipe', air: { bg: '#d9e8ee', fog: '#d9e8ee', sun: '#fff3d8', s: 1.9, sky: '#ffffff', land: '#e2c39a', h: 1.45 }, dim: .86, beam: 0 },
  comm: { name: 'ひだまり公民館', seats: 300, note: '天井が低く、お客さんとの距離が近い会場。小さな音もよく届きます。', rows: 11, floor: -.8, rake: 0, half: 11.4, high: 8.6, gap: 1.35, step: 1.1, seat: '#d98a4a', chair: 'stack', air: { bg: '#5e4a48', fog: '#5e4a48', sun: '#fff0d0', s: 1.9, sky: '#fff6e8', land: '#c9a27c', h: 1.35 }, dim: .8, beam: 0 },
  civic: { name: 'ひだまり市民会館', seats: 600, note: '赤い座席と木の反響板。地区大会や市の音楽祭でおなじみの会場です。', rows: 15, floor: -1.5, rake: .13, half: 13, high: 12.5, gap: 1.3, step: 1.04, seat: '#b23a42', chair: 'hall', air: { bg: '#2c1c22', fog: '#2c1c22', sun: '#ffe2b0', s: 2.35, sky: '#ffe9d8', land: '#7a4a4a', h: 1.02 }, dim: .56, beam: .2 },
  art: { name: '県立みどり芸術劇場', seats: 1000, note: '白木の曲線が壁を流れる、新しい劇場。天井に浮かぶ反響板が音を客席へ返します。', rows: 18, floor: -1.5, rake: .17, half: 13.6, high: 15, gap: 1.28, step: 1.02, seat: '#3f8f7c', chair: 'hall', air: { bg: '#1f3330', fog: '#1f3330', sun: '#fff0d6', s: 2.3, sky: '#f4fff8', land: '#7f9484', h: 1.12 }, dim: .6, beam: .18 },
  harbor: { name: 'みなとシンフォニーホール', seats: 1800, note: '海辺の大きなホール。帆の形の壁と、波のような反響板が、音を遠くまで運びます。', rows: 20, floor: -1.6, rake: .19, half: 14.2, high: 16.5, gap: 1.26, step: 1, seat: '#e0a63c', chair: 'hall', air: { bg: '#10243d', fog: '#10243d', sun: '#fff0dc', s: 2.3, sky: '#dcecff', land: '#4a6a8c', h: 1.1 }, dim: .55, beam: .22 },
  grand: { name: '中央音楽堂 大ホール', seats: 2500, note: '全国大会の舞台。パイプオルガン、シャンデリア、金の客席が3階まで続く、あこがれの場所です。', rows: 22, floor: -1.6, rake: .19, half: 14.4, high: 19, gap: 1.24, step: .98, seat: '#8f2036', chair: 'hall', air: { bg: '#2a1118', fog: '#2a1118', sun: '#ffe0a4', s: 2.45, sky: '#fff0d4', land: '#8a5038', h: 1.12 }, dim: .56, beam: .26 },
};
export const isHall = id => !!VENUES[id];

const cloth = t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
function sign(text, [bg, ink, edge]) {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 170; const x = c.getContext('2d');
  x.fillStyle = edge; x.fillRect(0, 0, 1400, 170); x.fillStyle = bg; x.fillRect(9, 9, 1382, 152); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle';
  let s = 98; do x.font = `900 ${s}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","IPAGothic",sans-serif`; while (x.measureText(text).width > 1300 && (s -= 4) > 30);
  x.fillText(text, 700, 90); return cloth(new T.CanvasTexture(c));
}

// o: n演奏する人数 fill席の埋まり方(0〜1) who客の種類 title看板 deco演出(0〜2) rite卒業式の飾り
export function buildHall(id, o = {}) {
  const v = VENUES[id], g = new T.Group(), kill = [], big = !!v.rake; g.position.set(CENTER[0], 0, CENTER[1]); g.rotation.y = Math.PI / 4;
  const steps = big && o.n > 13; steps ? risers() : flat();
  const L = { stage: [], shell: [], house: [], rear: [], lamp: [], shellLamp: [], rearLamp: [], houseLamp: [] }, put = k => (...x) => L[k].push(x);
  const S = put('stage'), B = put('shell'), H = put('house'), R = put('rear'), lamp = put('lamp'), bLamp = put('shellLamp'), rLamp = put('rearLamp'), hLamp = put('houseLamp');
  const F = v.floor, H2 = v.half, END = FRONT + 2.1 + v.rows * v.gap, yAt = z => F + Math.max(0, (z - FRONT - 2.1) / v.gap) * v.rake, TOP = v.high;
  const seats = []; // [x, y, z, 向き, 後ろの組か]

  // ---- 舞台 ----
  const wood = { gym: ['#d9a868', '#c8935a'], comm: ['#c99a66', '#b5854f'], civic: ['#dba56a', '#c68f57'], art: ['#eccfa2', '#dcb986'], harbor: ['#d8b284', '#c49a6a'], grand: ['#e2a860', '#c98c48'] }[id], face = { gym: '#b87f4c', comm: '#94623a', civic: '#8f5a34', art: '#f1e8d6', harbor: '#27466b', grand: '#6d2a2c' }[id];
  S(box(WING * 2, .1, FRONT - BACK), wood[0], [0, -.05, (FRONT + BACK) / 2]); for (let i = 1; i < 16; i++) S(box(WING * 2, .012, .035), wood[1], [0, .004, BACK + i * (FRONT - BACK) / 16]);
  if (big) { S(new T.CylinderGeometry(16, 16, .1, 24, 1, false, -.36, .72), wood[0], [0, -.056, FRONT - 15]); } // 前へふくらむ舞台
  S(box(WING * 2 + .4, -F - .1, .3), face, [0, (F - .1) / 2, FRONT]); S(box(WING * 2 + .4, .1, .36), wood[1], [0, -.03, FRONT + .02]);
  for (let i = 0; i < 14; i++) S(box(.07, -F - .2, .06), id === 'art' ? '#d9c8a8' : id === 'harbor' ? '#3c628f' : id === 'grand' ? '#d9a441' : '#7a4a2c', [-WING + .7 + i * 1.48, (F - .1) / 2, FRONT + .16]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S(box(1.7, (-F) * (4 - i) / 4, .42), wood[1], [s * 9.3, F + (-F) * (4 - i) / 8, FRONT + .35 + i * .42]); // 舞台へ上がる階段
  S(cyl(.72, .78, .24, 28), id === 'grand' ? '#8f2036' : id === 'harbor' ? '#27466b' : id === 'art' ? '#3f8f7c' : '#7d3b3b', [0, .12, 0]); if (big) S(cyl(.8, .8, .05, 28), '#e8b84a', [0, .03, 0]);
  if (steps) for (const [r, h, c] of [[4.5, .2, 0], [5.8, .4, 1], [7.1, .6, 0]]) { const s = new T.Shape(); s.absarc(0, 0, 9.75, Q - 1.03, Q + 1.03, false); s.absarc(0, 0, r, Q + 1.03, Q - 1.03, true); S(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 28 }), wood[c], [0, 0, 0], [-Q, 0, 0]); }
  if (o.deco >= 1 || o.rite) for (const s of [-1, 1]) for (const [dx, k] of [[0, 0], [-1.15, 3]]) { const x = s * (9 + dx * .9), z = 1.1 + (dx ? .5 : 0); S(cyl(.3, .22, .6, 10), '#f4efe4', [x, .3, z]); for (let i = 0; i < 9; i++) S(ball(.19, 7), ['#e8506a', '#ffd34d', '#ffffff', '#f59ab5', '#8ac06a'][(i + k) % 5], [x + Math.cos(i * 2.4) * .3 * (i % 3 ? 1 : .4), .75 + (i % 4) * .16, z + Math.sin(i * 2.4) * .3]); }
  // 舞台の上の照明。奥につるす
  for (const z of big ? [-11, -8.4] : [-11]) { const y = TOP - (big ? 1.6 : .7); B(cyl(.05, .05, 17, 6), '#3a3540', [0, y, z], [0, 0, Q]); for (let i = 0; i < 9; i++) { B(cyl(.2, .27, .42, 10), '#3a3540', [-7.6 + i * 1.9, y - .24, z + .1], [-.35, 0, 0]); bLamp(cyl(.23, .23, .04, 10), o.deco >= 1 ? ['#ffd98a', '#ff9ab0', '#9fd4ff'][i % 3] : '#fff2c4', [-7.6 + i * 1.9, y - .46, z + .18], [-.35, 0, 0]); } }

  // ---- 会場ごとの反響板と飾り ----
  const drape = (add, x0, x1, z, y, h, cols, r = .24) => { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / (r * 1.75))); for (let i = 0; i < n; i++) add(cyl(r * .9, r, h, 8), cols[i % cols.length], [x0 + (x1 - x0) * (i + .5) / n, y + h / 2, z]); };
  const slant = (z0, x0, z1, x1, n, f) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; f(s * x, z, -s * Math.atan2(x1 - x0, z1 - z0) * -1, Math.hypot(x1 - x0, z1 - z0) / n, i, s); } };
  if (id === 'gym') {
    drape(B, -WING, WING, BACK + .3, 0, 8.6, ['#2f5f58', '#2a5650'], .3); for (const s of [-1, 1]) { drape(B, s * WING, s * (WING - 1.6), BACK + 4, 0, 8.6, ['#93303a', '#a53843'], .27); drape(B, s * WING, s * (WING - 1.3), -.4, 0, 8.6, ['#93303a', '#a53843'], .27); }
    B(box(WING * 2 + 4, 1.1, .3), '#efe6d2', [0, 9.1, BACK + .3]); drape(B, -WING, WING, BACK + .75, 7.9, .75, ['#93303a', '#a53843'], .3); B(box(WING * 2, .1, .2), '#e8b84a', [0, 7.88, BACK + .95]);
    B(cyl(.85, .85, .12, 26), '#e8b84a', [0, 10.4, BACK + .5], [Q, 0, 0]); B(cyl(.66, .66, .16, 26), '#fffaf0', [0, 10.4, BACK + .5], [Q, 0, 0]); for (const [x, y, a] of [[-.18, 10.2, 0], [.2, 10.3, 0]]) { B(ball(.14, 8), '#2f5f58', [x, y, BACK + .62]); B(box(.05, .52, .05), '#2f5f58', [x + .12, y + .26, BACK + .62]); } B(box(.42, .08, .05), '#2f5f58', [.13, 10.76, BACK + .62], [0, 0, .24]); // 校章
  } else if (id === 'comm') {
    drape(B, -WING, WING, BACK + .3, 0, 7.4, ['#a84a3c', '#b85545'], .3); drape(B, -WING, WING, BACK + .8, 6.5, .9, ['#8a3530', '#9a3f38'], .3); B(box(WING * 2, .12, .2), '#e8b84a', [0, 6.48, BACK + 1]);
    for (const s of [-1, 1]) drape(B, s * WING, s * (WING - 1.6), -.6, 0, 7.2, ['#8a3530', '#9a3f38'], .27); B(box(WING * 2 + 3, 1, .3), '#e9dcc2', [0, 7.9, BACK + .3]);
    B(box(1.7, 1.3, .8), '#33303d', [-9.2, .65, -8.6], [0, .5, 0]); B(box(1.5, .06, .3), '#fffdf6', [-8.98, .84, -8.1], [0, .5, 0]); // 古いピアノ
  } else if (id === 'civic') {
    const c = ['#c98a52', '#bd7e48', '#d2955c']; for (let i = 0; i < 9; i++) { const x = -8 + i * 2; B(box(1.94, 9.6, .3), c[i % 3], [x, 4.8, BACK + .2 + (i % 2) * .14]); B(box(1.94, .08, .08), '#96602f', [x, 3.2, BACK + .42 + (i % 2) * .14]); B(box(1.94, .08, .08), '#96602f', [x, 6.4, BACK + .42 + (i % 2) * .14]); }
    slant(BACK + .2, 9, .2, WING, 5, (x, z, r, w, i) => { B(box(.3, 9.6, w - .08), c[(i + 1) % 3], [x, 4.8, z], [0, r, 0]); }); for (const s of [-1, 1]) { drape(B, s * (WING + .3), s * (WING + 3), 1.4, F, 13 - F, ['#a32a2c', '#b8322f'], .32); B(box(.5, 13.4 - F, .9), '#8a5a3a', [s * WING, (13.4 + F) / 2, 1.5]); }
    drape(B, -WING, WING, BACK + .1, 9.8, 2.2, ['#a32a2c', '#b8322f'], .32); B(box(WING * 2, .14, .24), '#e8b84a', [0, 9.78, BACK + .42]);
  } else if (id === 'art') {
    for (let i = 0; i < 15; i++) { const y = .35 + i * .78, c = i % 2 ? '#f2dfbd' : '#e8cfa4'; for (let j = 0; j < 12; j++) { const x = -8.8 + j * 1.6, k = Math.sin(j * .62 + i * .42) * .32; B(box(1.66, .62, .5), c, [x, y, BACK + .3 + k], [0, -Math.cos(j * .62 + i * .42) * .12, 0]); } }
    B(box(19.6, 12.4, .2), '#a98558', [0, 6.1, BACK - .3]); slant(BACK + .3, 9.4, .6, WING + .4, 6, (x, z, r, w, i, s) => { for (let k = 0; k < 13; k += 1) B(box(.4, .62, w + .02), (k + i) % 2 ? '#f2dfbd' : '#e8cfa4', [x + s * Math.sin(i * .9 + k * .42) * .2, .35 + k * .78, z], [0, r, 0]); B(box(.1, 10.4, w + .04), '#a98558', [x + s * .4, 5.2, z], [0, r, 0]); });
    for (const [x, z, y, r] of [[-5.6, -10, 13.4, .1], [0, -10.4, 13.9, 0], [5.6, -10, 13.4, -.1], [-3, -7.4, 14.4, .06], [3, -7.4, 14.4, -.06]]) { B(cyl(2.3, 2.3, .16, 30), '#fff9ec', [x, y, z], [.2, 0, r], [1.15, 1, .62]); for (const d of [-1, 1]) B(cyl(.02, .02, 3, 5), '#c9c4bb', [x + d, y + 1.5, z]); bLamp(cyl(2.36, 2.36, .05, 30), '#ffedbb', [x, y - .1, z], [.2, 0, r], [1.15, 1, .62]); }
  } else if (id === 'harbor') {
    for (let i = 0; i < 26; i++) { const x = -9.6 + i * .77, h = 8.6 + Math.sin(i * .48) * 1.7 + (i % 2) * .3; B(box(.6, h, .34), i % 2 ? '#dbe8f2' : '#c2d6e6', [x, h / 2, BACK + .3 + Math.sin(i * .48) * .22]); bLamp(box(.6, .1, .3), '#8fd6ff', [x, h + .06, BACK + .3 + Math.sin(i * .48) * .22]); }
    B(box(21, 15, .2), '#1c3a5e', [0, 7.4, BACK - .4]); for (let r = 0; r < 3; r++) for (let i = 0; i < 40; i++) B(box(.56, .13, .1), ['#3a6a9a', '#4d84b5', '#6aa3cf'][r], [-10 + i * .51, 11.7 + r * .95 + Math.sin(i * .5 + r * 1.3) * .34, BACK - .2], [0, 0, Math.cos(i * .5 + r * 1.3) * .32]);
    // 帆の形の袖
    slant(BACK + .4, 9.7, .8, WING + .5, 3, (x, z, r, w, i, s) => { const p = new T.Shape(); p.moveTo(-w / 2, 0); p.lineTo(w / 2, 0); p.lineTo(w / 2, 6); p.quadraticCurveTo(w / 4, 10.5, -w / 2, 12.6); const m = new T.ExtrudeGeometry(p, { depth: .18, bevelEnabled: false }); B(m, i % 2 ? '#f5f8fa' : '#e3edf4', [x, 0, z], [0, Q + r, 0]); B(cyl(.09, .09, 13, 8), '#c8a064', [x, 6.5, z - w / 2]); });
  } else if (id === 'grand') {
    B(box(20.4, 19, .3), '#ead9b8', [0, 9.4, BACK - .5]); for (let i = 0; i < 11; i++) { B(box(1.62, 4.3, .3), i % 2 ? '#a8623a' : '#b56c40', [-8.6 + i * 1.72, 3.1, BACK + .1]); B(box(1.2, 3.2, .1), '#c47c4a', [-8.6 + i * 1.72, 3.1, BACK + .3]); } B(box(19.6, .34, .7), '#e8b84a', [0, 5.4, BACK + .2]); B(box(19.6, .3, .6), '#8a4a2c', [0, 1, BACK + .16]);
    // パイプオルガン
    B(box(13.6, 1.5, 1), '#7d4326', [0, 6.3, BACK + .1]); for (const s of [-1, 1]) for (const [x, w] of [[6.9, .5], [2.35, .4]]) { B(box(w, 9.6, .9), '#8a4a2c', [s * x, 10.4, BACK + .1]); B(ball(w * .8, 10), '#e8b84a', [s * x, 15.5, BACK + .1]); }
    const pipe = (x, h, r, z) => { B(cyl(r, r, h, 10), '#e9edf2', [x, 7.1 + h / 2, z]); B(cyl(r * .3, r, .5, 10), '#b9c1cc', [x, 6.9, z]); B(box(r * 1.1, .16, .06), '#6d7684', [x, 7.7, z + r]); }; for (let i = -4; i <= 4; i++) pipe(i * .46, 7.6 - Math.abs(i) * .42 + 1.2, .2, BACK + .55); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) pipe(s * (2.85 + i * .45), 4.4 + Math.abs(i - 4) * .55, .18, BACK + .5);
    B(box(5.6, .5, 1), '#e8b84a', [0, 16.6, BACK + .1]); B(cyl(.1, 2.6, 1.4, 4), '#e8b84a', [0, 17.4, BACK + .1], [0, Q / 2, 0], [1, 1, .3]);
    slant(BACK + .2, 9.6, .6, WING + .2, 5, (x, z, r, w, i, s) => { B(box(.3, 10.6, w - .06), i % 2 ? '#a8623a' : '#b56c40', [x, 5.3, z], [0, r, 0]); B(box(.14, 8.6, w - .7), '#c47c4a', [x - s * .16, 5.3, z], [0, r, 0]); B(cyl(.2, .24, 10.4, 10), '#f4e8cc', [x - s * .24, 5.2, z - w / 2]); B(ball(.32, 9), '#e8b84a', [x - s * .24, 10.5, z - w / 2]); B(box(.6, .36, w), '#e8b84a', [x, 10.7, z], [0, r, 0]); });
  }
  // 舞台の上に続く壁と天井
  const sky = { gym: '#e6dcc6', comm: '#cdb794', civic: '#4a2c28', art: '#2f4b45', harbor: '#17324f', grand: '#4a1c26' }[id], up = z => [0, 14, z]; B(box(46, 34, .2), sky, up(BACK - .9));
  if (id === 'gym') { for (let i = 0; i < 4; i++) { const y = 12.4 + i * 2.7; B(box(46, .16, .3), '#b9a98a', [0, y, BACK - .6]); for (let k = 0; k < 16; k++) B(box(.1, 3, .14), '#d0c2a4', [-15 + k * 2, y + 1.35, BACK - .6], [0, 0, k % 2 ? .62 : -.62]); } for (const x of [-6.6, 0, 6.6]) { B(cyl(.03, .03, 5, 5), '#8d93a5', [x, 16.6, BACK + .4]); B(cyl(.34, .62, .5, 12), '#7f8796', [x, 14, BACK + .4]); bLamp(cyl(.56, .56, .08, 12), '#fffbe6', [x, 13.72, BACK + .4]); } }
  else if (id === 'comm') { B(box(46, .4, .5), '#a8865c', [0, 10.4, BACK - .5]); for (let r = 0; r < 4; r++) { B(box(46, .1, .3), '#bda67f', [0, 12 + r * 1.9, BACK - .7]); for (const x of [-7.2, -2.4, 2.4, 7.2]) { B(box(3.3, .34, .5), '#fffaf0', [x, 12.9 + r * 1.9, BACK - .5]); bLamp(box(3, .14, .52), '#ffffff', [x, 12.72 + r * 1.9, BACK - .48]); } } }
  else { const c = { civic: '#5c3a30', art: '#3b5d55', harbor: '#20446a', grand: '#5f2834' }[id]; for (let r = 0; r < 6; r++) { const y = TOP + 1 + r * 2.1; B(box(46, .7, .4), c, [0, y, BACK - .7]); for (let i = 0; i < 11; i++) bLamp(cyl(.13, .13, .1, 10), '#fff0c0', [-13 + i * 2.6 + (r % 2) * 1.3, y + 1, BACK - .74], [Q, 0, 0]); } }
  if (o.rite) for (let i = 0; i < 26; i++) { const c = i % 2 ? '#d9362f' : '#fffaf2'; S(box(.8, -F - .1, .08), c, [-10 + i * .8, (F - .1) / 2, FRONT + .2]); R(box(1, 2.6, .08), c, [-12.5 + i, F + 1.35, END + 2.9]); } // 紅白幕
  // 合唱団(演出が豪華なとき)
  if (o.deco >= 2) { B(box(17, 1, 1.5), wood[1], [0, .5, BACK + 1.2]); for (let i = 0; i < 17; i++) { const x = -8 + i, z = BACK + 1.25 + (i % 2) * .15; B(cyl(.2, .34, 1.1, 10), '#fffaf2', [x, 1.55, z]); B(box(.42, .1, .3), ['#5a84a8', '#c96a5a'][i % 2], [x, 1.92, z]); B(ball(.3, 10), SKIN[i % 3], [x, 2.4, z + .04]); B(new T.SphereGeometry(.33, 10, 7, 0, 7, 0, 1.6), HAIR[i * 5 % 6], [x, 2.44, z - .02], [-.5, 0, 0]); B(box(.34, .24, .04), '#33303d', [x, 1.72, z + .34], [-.5, 0, 0]); } }

  // ---- 客席の部屋 ----
  const walk = { gym: '#d3a266', comm: '#a8967c', civic: '#6d3338', art: '#7f8f86', harbor: '#2c4766', grand: '#5c1f2b' }[id], long = END - FRONT + 4, mid = FRONT + long / 2;
  if (big) for (let i = -1; i < v.rows + 1; i++) { const z = FRONT + 2.1 + i * v.gap; H(box(H2 * 2, .3, v.gap + .01), i % 2 ? walk : '#' + new T.Color(walk).multiplyScalar(.93).getHexString(), [0, yAt(z) - .16, z + v.gap * .1]); } else { H(box(H2 * 2, .2, long + 50), walk, [0, F - .11, mid]); }
  H(box(H2 * 2, .2, 5), walk, [0, F - .12, FRONT + 1]); if (big) { R(box(H2 * 2, .3, 4), walk, [0, yAt(END) - .18, END + 1.6]); H(box(H2 * 2 + 8, .3, 22), walk, [0, yAt(END) - .5, END + 11]); }
  if (id === 'gym') { // 床の線
    const line = (w, d, x, z, c) => H(box(w, .012, d), c, [x, F + .001, z]); for (const s of [-1, 1]) { line(.1, long - 2, s * 11, mid, '#ffffff'); line(.08, long - 5, s * 8.6, mid, '#3d8fc9'); } for (const z of [4.4, mid, END + 1]) line(22, .1, 0, z, '#ffffff'); H(new T.RingGeometry(2.4, 2.52, 36), '#e36a4f', [0, F + .008, mid], [-Q, 0, 0]);
  }
  const wall = { gym: '#f3ead6', comm: '#ece0c8', civic: '#b98a62', art: '#efe4cc', harbor: '#244a74', grand: '#f0e2c4' }[id], TH = TOP + 1.2 - F, tint = c => '#' + new T.Color(c).getHexString();
  for (const s of [-1, 1]) {
    const x = s * (H2 + .15); H(box(.3, TH, long), tint(wall), [x, F + TH / 2, mid]);
    if (id === 'gym') {
      H(box(.1, 2.2, long), '#c99a66', [x - s * .2, F + 1.1, mid]); H(box(1.7, .2, long), '#d8c8a8', [x - s * .95, 5, mid]); for (let i = 0; i < long / 1.1; i++) H(cyl(.035, .035, 1.05, 5), '#5d9c8c', [x - s * 1.75, 5.6, FRONT + .5 + i * 1.1]); H(box(.08, .08, long), '#4f8c7e', [x - s * 1.75, 6.15, mid]);
      for (let i = 0; i < 5; i++) { const z = FRONT + 2.4 + i * 3.7; hLamp(box(.06, 2.9, 2.7), '#cdeefb', [x - s * .18, 8, z]); for (const d of [-1.4, 0, 1.4]) H(box(.1, 3.1, .1), '#ffffff', [x - s * .2, 8, z + d]); for (const y of [6.5, 8, 9.5]) H(box(.1, .1, 2.9), '#ffffff', [x - s * .2, y, z]); if (i % 2) hLamp(box(.06, 1.5, 1.6), '#cdeefb', [x - s * .3, 2, z]); }
      const z = mid + 1; H(box(.1, 1.7, 2.6), '#ffffff', [x - s * 2.6, 6.9, z]); H(box(.12, .08, 1), '#e8503a', [x - s * 2.62, 6.6, z]); H(new T.TorusGeometry(.4, .045, 6, 18), '#e8503a', [x - s * 3.1, 6.2, z], [Q, 0, 0]); H(box(2.5, .12, .12), '#8d93a5', [x - s * 1.3, 7.1, z]);
      if (o.rite) for (let i = 0; i < long / .8; i++) H(box(.08, 2.6, .8), i % 2 ? '#d9362f' : '#fffaf2', [x - s * .32, F + 1.35, FRONT + .5 + i * .8]);
    } else if (id === 'comm') {
      H(box(.1, 1.2, long), '#b88a5c', [x - s * .2, F + .6, mid]); H(box(.12, .09, long), '#8f6238', [x - s * .22, F + 1.24, mid]);
      for (let i = 0; i < 3; i++) { const z = FRONT + 4 + i * 4.8; hLamp(box(.06, 2.8, 2.8), '#fbe3b4', [x - s * .18, 3.3, z]); for (const d of [-1.45, 0, 1.45]) H(box(.12, 3, .1), '#fffaf0', [x - s * .2, 3.3, z + d]); H(box(.12, .1, 3), '#fffaf0', [x - s * .2, 3.3, z]); for (const d of [-1, 1]) for (let k = 0; k < 3; k++) H(cyl(.14, .16, 3.4, 7), k % 2 ? '#8fae7a' : '#9dbb88', [x - s * .34, 3.2, z + d * (1.7 - k * .22)]); H(cyl(.04, .04, 4.2, 6), '#8f6238', [x - s * .34, 4.95, z], [Q, 0, 0]); }
      for (const [z, y, c] of [[FRONT + 1.6, 2.4, '#e8705a'], [FRONT + 6.4, 2.6, '#5a9ac0'], [FRONT + 6.4, 1.1, '#f0c04a'], [FRONT + 11.2, 2.4, '#7ab07a']]) { H(box(.05, 1.3, .95), '#ffffff', [x - s * .18, y, z]); H(box(.06, .7, .75), c, [x - s * .19, y + .18, z]); }
      H(cyl(.32, .24, .6, 10), '#c96f4a', [x - s * .9, F + .3, FRONT + 1.6]); for (let i = 0; i < 7; i++) H(ball(.34, 7), ['#6fae5e', '#5d9c55', '#7fbd68'][i % 3], [x - s * .9 + Math.cos(i * 2.2) * .32, F + .9 + (i % 4) * .28, FRONT + 1.6 + Math.sin(i * 2.2) * .32]);
    } else if (id === 'civic') {
      for (let i = 0; i < long / .72; i++) { const k = i % 9 > 6; if (!k) H(box(.24, TH - 1.4, .4), i % 2 ? '#a8784f' : '#9c6d46', [x - s * .24, F + TH / 2 + .2, FRONT + .5 + i * .72]); } for (let i = 0; i < 4; i++) { const z = FRONT + 6 + i * 5; hLamp(box(.14, 1, .5), '#ffe2a0', [x - s * .5, 4.6 + i * .5, z]); H(box(.18, .14, .7), '#7a4a2c', [x - s * .5, 4 + i * .5, z]); H(box(.18, .14, .7), '#7a4a2c', [x - s * .5, 5.2 + i * .5, z]); }
      hLamp(box(.1, .42, 1.1), '#58d08c', [x - s * .44, F + 3.4, FRONT + 2.6]); H(box(.1, 2.7, 1.8), '#6b3f28', [x - s * .4, F + 1.4, FRONT + 2.6]);
    } else if (id === 'art') {
      for (let k = 0; k < 17; k++) for (let i = 0; i < 12; i++) { const z = FRONT + (i + .5) * long / 12, w = Math.sin(i * .8 + k * .38) * .3; H(box(.5, .5, long / 12 + .02), k % 2 ? '#f7ecd4' : '#e6d4b0', [x - s * (.3 + w), F + .9 + k * .95, z], [0, -s * Math.cos(i * .8 + k * .38) * .1, 0]); }
      for (let i = 0; i < 5; i++) hLamp(ball(.22, 9), '#fff3cc', [x - s * 1, 2.2 + i * .5, FRONT + 4 + i * 4.6]);
    } else if (id === 'harbor') {
      for (let i = 0; i < 6; i++) { const w = 3.7, z = FRONT + 2.4 + i * 4.2, p = new T.Shape(); p.moveTo(-w / 2, 0); p.lineTo(w / 2, 0); p.quadraticCurveTo(w * .42, 7.5, -w / 2, 12.4); H(new T.ExtrudeGeometry(p, { depth: .16, bevelEnabled: false }), i % 2 ? '#e9f1f6' : '#cfdfeb', [x - s * (.5 + (i % 2) * .25), F + 2.4 + i * .6, z], [0, s > 0 ? Q : Q, 0]); H(cyl(.09, .09, 13.2, 7), '#c8a064', [x - s * .6, F + 8.4 + i * .6, z + w / 2]); }
      for (let i = 0; i < 6; i++) { const z = FRONT + 4.5 + i * 4.2; H(new T.TorusGeometry(.42, .1, 7, 20), '#c8a064', [x - s * .3, F + 1.7 + i * .6, z], [0, Q, 0]); hLamp(cyl(.38, .38, .08, 18), '#a8e2ff', [x - s * .24, F + 1.7 + i * .6, z], [0, 0, Q]); }
    } else {
      for (let i = 0; i < 6; i++) { const z = FRONT + .6 + i * 5; H(cyl(.34, .4, TH - 1.5, 12), '#fff6e0', [x - s * .5, F + TH / 2 - .5, z]); H(box(1, .5, 1), '#e8b84a', [x - s * .5, F + TH - 1.1, z]); H(box(1, .7, 1), '#c99a4a', [x - s * .5, F + .35, z]); } H(box(.7, .5, long), '#e8b84a', [x - s * .3, F + TH - .6, mid]);
    }
    // 舞台のすぐ横の壁
    { const w = H2 + .3 - WING - .15; B(box(w, TH + 9, .3), id === 'civic' ? '#8a5a3a' : id === 'harbor' ? '#1c3a5e' : id === 'grand' ? '#c9955a' : tint(wall), [s * (WING + .15 + w / 2), F + (TH + 9) / 2, FRONT - .55]); }
    // 横のバルコニー席
    const tiers = { art: [[5.4, 1]], harbor: [[5.6, 1], [10.2, 0]], grand: [[4.6, 1], [8.8, 1], [13, 1]] }[id] || []; for (const [y, full] of tiers) {
      const z0 = FRONT + 3.5, z1 = END, n = Math.round((z1 - z0) / 1.25), c = { art: '#fbf2de', harbor: '#d6e4ee', grand: '#fff0d0' }[id], trim = { art: '#3f8f7c', harbor: '#c8a064', grand: '#e8b84a' }[id];
      H(box(2.4, .24, z1 - z0), '#7a5a48', [x - s * 1.2, y, (z0 + z1) / 2]); H(box(.22, 1.15, z1 - z0), c, [x - s * 2.4, y + .35, (z0 + z1) / 2]); H(box(.32, .14, z1 - z0), trim, [x - s * 2.4, y + .96, (z0 + z1) / 2]); H(box(.26, .1, z1 - z0), trim, [x - s * 2.42, y - .16, (z0 + z1) / 2]);
      for (let i = 0; i < n; i++) { const z = z0 + (i + .5) * (z1 - z0) / n; seats.push([x - s * 1.5, y + .12, z, s * -.75, 0]); if (id === 'grand') { H(box(.06, .62, .8), '#a32a3c', [x - s * 2.53, y + .34, z]); if (i % 3 === 1) hLamp(ball(.17, 8), '#ffe9a8', [x - s * 2.62, y + .1, z]); } else if (i % 3 === 1) hLamp(box(.06, .1, .8), '#fff0c0', [x - s * 2.53, y + .1, z]); }
    }
  }
  // 客席のいちばん奥(舞台の側から見たときだけ見える)
  const ez = END + 3.3; R(box(H2 * 2 + .6, TH, .3), tint(wall), [0, F + TH / 2, ez]); for (const x of [-7.4, 7.4]) { const y = yAt(END); R(box(2.5, 3, .2), id === 'gym' ? '#7f9a94' : id === 'harbor' ? '#17324f' : '#6b3f28', [x, y + 1.5, ez - .2]); R(box(.06, 3, .24), '#33231c', [x, y + 1.5, ez - .22]); rLamp(box(1.3, .46, .12), '#58d08c', [x, y + 3.45, ez - .25]); }
  R(box(60, 22, .2), sky, [0, F + TH + 11, ez + .05]);
  if (id === 'gym') { R(box(H2 * 2, .2, 1.8), '#d8c8a8', [0, 5, ez - 1]); for (let i = 0; i < 23; i++) R(cyl(.035, .035, 1.05, 5), '#5d9c8c', [-12 + i * 1.09, 5.6, ez - 1.85]); R(box(H2 * 2, .08, .08), '#4f8c7e', [0, 6.15, ez - 1.85]); for (let i = 0; i < 5; i++) { rLamp(box(3.4, 2.7, .06), '#cdeefb', [-9 + i * 4.5, 8.2, ez - .18]); for (const d of [-1.7, 0, 1.7]) R(box(.1, 2.9, .1), '#ffffff', [-9 + i * 4.5 + d, 8.2, ez - .2]); } for (let i = 0; i < 4; i++) for (const x of [-9, 0, 9]) { R(cyl(.5, .7, .4, 12), '#8d93a5', [x, TOP + .3, FRONT + 3 + i * 4.4]); rLamp(cyl(.6, .6, .06, 12), '#fffbe6', [x, TOP + .06, FRONT + 3 + i * 4.4]); } }
  else if (id === 'comm') { R(cyl(.6, .6, .12, 24), '#fffdf6', [0, 5.2, ez - .2], [Q, 0, 0]); R(box(.06, .42, .06), '#33303d', [0, 5.36, ez - .3]); R(box(.3, .06, .06), '#33303d', [.13, 5.2, ez - .3]); R(box(5, 1.8, .1), '#c99a66', [0, 2.6, ez - .18]); for (let i = 0; i < 6; i++) R(box(.62, 1, .06), ['#ffffff', '#fbe3b4', '#dcebf0'][i % 3], [-2 + i * .8, 2.6 + (i % 2) * .16, ez - .26]); R(box(H2 * 2, .2, long), '#efe6d2', [0, TOP + .5, mid]); for (const x of [-6, 0, 6]) for (let i = 0; i < 4; i++) rLamp(box(.5, .1, 2.6), '#ffffff', [x, TOP + .36, FRONT + 2.5 + i * 4]); }
  else {
    const y = yAt(END), tiers = { civic: [6.2], art: [6, 10.2], harbor: [6.2, 10.8], grand: [5.4, 9.6, 13.8] }[id], c = { civic: '#a8784f', art: '#fbf2de', harbor: '#d6e4ee', grand: '#fff0d0' }[id], trim = { civic: '#7a4a2c', art: '#3f8f7c', harbor: '#c8a064', grand: '#e8b84a' }[id];
    for (const t of tiers) { for (let r = 0; r < 3; r++) { const z = ez - 5 + r * 1.35, yy = t + r * .5; R(box(H2 * 2, .5, 1.37), walk, [0, yy - .12, z]); for (let i = 0, n = Math.floor(H2 * 2 / v.step) - 3; i < n; i++) { const x = (i - (n - 1) / 2) * v.step; if (Math.abs(Math.abs(x) - 5) > .5) seats.push([x, yy + .13, z, 0, 1]); } } R(box(H2 * 2, 1.3, .22), c, [0, t + .2, ez - 5.8]); R(box(H2 * 2, .15, .34), trim, [0, t + .9, ez - 5.8]); for (let i = 0; i < 14; i++) { if (id === 'grand') R(box(1.2, .7, .06), '#a32a3c', [-12.3 + i * 1.9, t + .2, ez - 5.94]); rLamp(ball(.15, 7), '#ffe9a8', [-13.2 + i * 1.9 + .02, t - .1, ez - 5.96]); } }
    rLamp(box(5, 1, .1), '#ffe6a6', [0, TOP - .9, ez - .22]); for (const x of [-1.6, 0, 1.6]) R(box(.12, 1.1, .14), '#33231c', [x, TOP - .9, ez - .24]); // 照明室の窓
    for (let i = 0; i < 6; i++) for (const x of [-8, 0, 8]) rLamp(cyl(.24, .24, .1, 10), '#fff0c0', [x, TOP + .4 + (id === 'civic' ? 0 : i * .1), FRONT + 4 + i * 4]);
  }
  if (id === 'grand') for (const [x, z, y, k] of [[0, 9, 14.5, 'rear'], [-7.6, 17, 14, 'rear'], [7.6, 17, 14, 'rear'], [-6.6, -9.6, 16.4, 'shell'], [6.6, -9.6, 16.4, 'shell']]) { const a = put(k), l = put(k + 'Lamp'); a(cyl(.05, .05, 4, 6), '#e8b84a', [x, y + 2.4, z]); for (const [r, h, n] of [[1.7, 0, 14], [1.1, .55, 9], [.5, 1, 5]]) { a(new T.TorusGeometry(r, .06, 6, 26), '#e8b84a', [x, y + h, z], [Q, 0, 0]); for (let i = 0; i < n; i++) { const t = i / n * 7 * .8976, p = [x + Math.cos(t) * r, y + h + .16, z + Math.sin(t) * r]; l(ball(.13, 7), '#fff2c0', p); l(new T.ConeGeometry(.07, .34, 5), '#fff9e4', [p[0], p[1] - .4, p[2]], [Math.PI, 0, 0]); } } }

  // ---- 席とお客さん ----
  for (let r = 0; r < v.rows; r++) { const z0 = FRONT + 2.5 + r * v.gap, w = Math.min(H2 - .9 - (/art|harbor|grand/.test(id) ? .6 : 0), big ? 9.4 + r * .5 : 9.6), n = Math.floor(w * 2 / v.step); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * v.step + (big && r % 2 ? .18 : 0); if (Math.abs(Math.abs(x) - 4.7) < .62) continue; const bend = big ? x * x * .012 : 0; seats.push([x, yAt(z0) + (big ? .02 : 0), z0 - bend, big ? -x * .024 : 0, 0]); } }
  const mat = toon.clone(), back = new T.Group(), shell = new T.Group(); kill.push(mat); back.visible = false; g.add(shell, back);
  const glow = new T.MeshBasicMaterial({ vertexColors: true }); kill.push(glow);
  const mesh = (l, m, parent, cast) => { if (!l.length) return; const e = new T.Mesh(merge(l), m); e.castShadow = cast; e.receiveShadow = m !== glow; kill.push(e.geometry); parent.add(e); };
  mesh(L.stage, toon, g, true); mesh(L.shell, toon, shell, false); mesh(L.house, mat, g, false); mesh(L.rear, mat, back, false); mesh(L.lamp, glow, g); mesh(L.shellLamp, glow, shell); mesh(L.houseLamp, glow, g); mesh(L.rearLamp, glow, back);
  const W = '#ffffff', D = new T.Object3D(), C = new T.Color(), many = (geo, l, col, parent) => { if (!l.length) return geo.dispose(); const m = new T.InstancedMesh(geo, mat, l.length); l.forEach(([x, y, z, r, , i], n) => { D.position.set(x, y, z); D.rotation.y = r; D.updateMatrix(); m.setMatrixAt(n, D.matrix); m.setColorAt(n, C.set(col(i))); }); m.frustumCulled = false; m.receiveShadow = true; kill.push(geo, m); parent.add(m); };
  const chair = () => v.chair === 'hall' ? merge([[box(.84, .22, .7), W, [0, .36, 0]], [box(.84, .95, .16), W, [0, .72, .4], [.12, 0, 0]], [box(.1, .5, .7), '#8a6a58', [-.46, .42, .04]]]) : merge([[box(.6, .07, .55), W, [0, .46, 0]], [box(.6, .4, .06), W, [0, .92, .3]], ...[-.27, .27].flatMap(x => [[box(.04, .95, .04), '#c9ced8', [x, .52, .3]], [box(.04, .46, .04), '#c9ced8', [x, .23, -.24]]])]);
  const hue = new T.Color(v.seat); const lineup = seats.map((s, i) => [...s, i]);
  for (const b of [0, 1]) many(chair(), lineup.filter(s => s[4] === b), i => '#' + hue.clone().multiplyScalar(.92 + rnd(i, 3) * .12).getHexString(), b ? back : g);
  const fill = o.fill ?? .7, guests = lineup.filter(s => rnd(s[5], 7) < fill), who = o.who || 'town', old = i => who === 'senior' ? rnd(i, 1) < .85 : who === 'town' ? rnd(i, 1) < .22 : who === 'home' ? rnd(i, 1) < .1 : false;
  const hair = i => old(i) ? GREY[rnd(i, 2) * 5 | 0] : HAIR[rnd(i, 2) * 6 | 0], top = i => who === 'school' ? (rnd(i, 4) < .06 ? '#5b6470' : rnd(i, 5) < .5 ? '#fffaf2' : '#38436b') : who === 'rival' && rnd(i >> 4, 6) < .55 ? ['#38436b', '#6b3848', '#3f5f50', '#4a4658'][rnd(i >> 4, 8) * 4 | 0] : TOPS[rnd(i, 4) * 8 | 0];
  const crowd = [0, 1].map(() => [new T.Group(), new T.Group()]); crowd.forEach(([a, b]) => { g.add(a); back.add(b); });
  for (const p of [0, 1]) for (const b of [0, 1]) { const l = guests.filter(s => s[4] === b && s[5] % 2 === p), t = crowd[p][b];
    many(merge([[cyl(.19, .3, .62, 7), W, [0, .74, 0]], ...[-1, 1].map(s => [cyl(.07, .08, .5, 4), W, [s * .22, .78, -.2], [-1.05, 0, -s * .45]])]), l, top, t);
    many(merge([[new T.SphereGeometry(.29, 8, 5), W, [0, 1.3, -.03]], [new T.OctahedronGeometry(.1), W, [.03, .9, -.44]], ...[-1, 1].map(s => [new T.OctahedronGeometry(.055), '#33232b', [s * .11, 1.3, -.3]])]), l, i => SKIN[i % 3], t);
    many(merge([[new T.SphereGeometry(.33, 9, 6, 0, 7, 0, 1.75), W, [0, 1.34, .03], [.62, 0, 0]]]), l, hair, t); }

  // 看板
  if (o.title) { const w = 11.4, t = sign(o.title, id === 'gym' || id === 'comm' ? ['#fffaf0', '#2f2a3d', '#d9362f'] : id === 'grand' ? ['#fff8e4', '#5c1f2b', '#e8b84a'] : id === 'harbor' ? ['#f5fafc', '#17324f', '#c8a064'] : id === 'art' ? ['#ffffff', '#27574b', '#3f8f7c'] : ['#fff8ea', '#33231c', '#a32a2c']), m = new T.MeshBasicMaterial({ map: t }), e = new T.Mesh(new T.PlaneGeometry(w, w * .1214), m); e.position.set(0, { gym: 6.6, comm: 5.3 }[id] || 7.9, BACK + 1.35); shell.add(e); kill.push(t, m, e.geometry); }
  // 光の筋
  const beams = []; if (v.beam || o.deco >= 1) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), k = x.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, '#fff'); k.addColorStop(.75, '#2c2c2c'); k.addColorStop(1, '#000'); x.fillStyle = k; x.fillRect(0, 0, 4, 64); const t = cloth(new T.CanvasTexture(c)), geo = new T.CylinderGeometry(.25, 2.5, 13, 20, 1, true); geo.translate(0, -6.5, 0); kill.push(t, geo);
    const cols = o.deco >= 1 ? ['#ffc870', '#ff7fa0', '#7fc4ff', '#ffc870', '#a8e07f'] : id === 'harbor' ? ['#bfe4ff', '#fff0c8', '#fff0c8', '#fff0c8', '#bfe4ff'] : ['#fff0c0'];
    for (let i = 0; i < 5; i++) { const m = new T.MeshBasicMaterial({ map: t, color: cols[i % cols.length], transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: 0, fog: false }), e = new T.Mesh(geo, m); e.position.set(-7.4 + i * 3.7, Math.max(12, TOP - 1), -9); e.userData.x = (i - 2) * -.05; e.rotation.set(-.34, 0, e.userData.x); kill.push(m); shell.add(e); beams.push(e); }
  }
  let low = 1, clap = 0, from = -1;
  return { group: g, hall: id, air: v.air, park: false,
    shot(s) { const h = s === 'house'; back.visible = h; shell.visible = !h; },
    clap(q) { clap = q > 72 ? 2 : 1; from = -1; },
    update(t, playing, still) {
      if (from < 0) from = t; low += ((playing ? v.dim : 1) - low) * (still ? 1 : .04); mat.color.setScalar(low); const f = (1 - low) / (1 - v.dim), k = (v.beam || .12) * (o.deco >= 1 ? 1.5 : 1);
      beams.forEach((b, i) => { b.material.opacity = k * f; if (o.deco >= 1 && !still) b.rotation.z = b.userData.x + Math.sin(t * .5 + i * 1.7) * .16; });
      crowd.forEach((c, i) => { const up = clap === 2 ? Math.min(.42, (t - from) * .5) : 0, y = clap && !playing ? up + (still ? 0 : Math.abs(Math.sin(t * 9 + i * Q)) * .09) : 0; c.forEach(e => e.position.y = y); });
    },
    dispose() { kill.forEach(e => e.dispose()); } };
}
