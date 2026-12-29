// 音楽室と、そのまわりの校庭
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon } from './parts.js';

export const CENTER = [3.4, 3.4];               // 指揮者の位置
let level = 2;                                  // 部の段階:0=弱小 1=中堅 2=強豪
export const flat = () => { level = 0; }, risers = () => { level = 2; }, mini = () => { level = 'mini'; }; // mini:少人数のための低いひな壇
export const STEP_H = .5, stand = () => { level = 'park'; }; // 野球場は1列ごとに段が上がる
export const RISER = r => level === 'park' ? Math.max(0, Math.floor((r - 1.6) / 1.3)) * STEP_H : level === 'mini' ? (r > 4.6 ? .4 : r > 3.2 ? .2 : 0) : !level ? 0 : r > 7.1 ? .6 : r > 5.8 ? .4 : r > 4.5 ? .2 : 0; // ひな壇の高さ
const W = -7.5, E = 5.8, L = E - W, M = (E + W) / 2, H = 3.7, Q = Math.PI / 2;

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const JP = '"Zen Maru Gothic","Hiragino Maru Gothic ProN","IPAGothic",sans-serif';

function riser(r, h) {
  const s = new T.Shape(), a = Math.PI * 1.25 - 1.03, b = Math.PI * 1.25 + 1.03;
  s.absarc(0, 0, 9.75, a, b, false); s.absarc(0, 0, r, b, a, true);
  return new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 28 });
}

export function buildRoom(lv = 2, trophies = [0, 2, 6][lv], grow = 0) { // grow:年を重ねるごとに、部屋に物が増える
  level = lv; const poor = lv === 0;
  const g = new T.Group(), a = [];
  const add = (...x) => a.push(x);
  // 校庭と木
  add(cyl(60, 60, .1, 40), '#a9cf83', [0, -.42, 0]);
  add(box(4, .06, 60), '#ecd9b0', [E + 4.6, -.36, 0]); add(box(60, .06, 4), '#ecd9b0', [0, -.355, E + 4.6]);
  for (const [x, z, s] of [[-11, -4, 1.5], [-10.5, 2, 1.2], [-12, 7, 1.6], [-4, -11, 1.4], [2, -11.5, 1.7], [7.5, -10.5, 1.2], [-11, -10.5, 1.9], [14, 3, 1.4], [13.5, 10, 1.6], [4, 14, 1.4], [10.5, 14.5, 1.5], [-4, 13.8, 1.5], [13.8, -5, 1.3]]) {
    add(cyl(.16, .24, 1.6, 8), '#99694a', [x, .4, z]);
    for (const [dx, dy, dz, r, c] of [[0, 1.9, 0, 1, '#6fae5e'], [.5, 1.4, .3, .7, '#5d9c55'], [-.45, 1.5, .35, .72, '#7fbd68']]) add(ball(r * s * .8, 12), c, [x + dx * s, dy * s * .8 + .5, z + dz * s]);
  }
  for (let i = 0; i < 9; i++) { add(ball(.42, 10), '#7fbd68', [E + 1, -.15, W + 1 + i * 1.5]); add(ball(.42, 10), '#6fae5e', [W + 1 + i * 1.5, -.15, E + 1]); }
  // 床の土台と壁
  add(box(L + .5, .4, L + .5), '#c9b49b', [M, -.22, M]);
  add(box(.25, H, L + .25), poor ? '#e6dfcf' : '#fbf0dc', [W - .12, H / 2, M]); add(box(L + .25, H, .25), poor ? '#ebe4d4' : '#fdf4e3', [M, H / 2, W - .12]);
  add(box(.34, .16, L + .4), '#e36a4f', [W - .12, H + .06, M]); add(box(L + .4, .16, .34), '#e36a4f', [M, H + .06, W - .12]);
  add(box(.08, .9, L), '#d9a26b', [W + .03, .45, M]); add(box(L, .9, .08), '#d9a26b', [M, .45, W + .03]);
  add(box(.1, .07, L), '#a8703f', [W + .06, .92, M]); add(box(L, .07, .1), '#a8703f', [M, .92, W + .06]);
  // 窓とカーテン(左の壁)
  for (const z of [-4.9, -1.7, 1.5]) {
    add(box(.1, 2, 2.3), '#ffffff', [W + .04, 2.2, z]); 
    add(box(.12, .07, 2.3), '#ffffff', [W + .08, 2.2, z]); add(box(.12, 2, .07), '#ffffff', [W + .08, 2.2, z]);
    for (const s of poor ? (z > 0 ? [1] : z < -4 ? [-1] : []) : [-1, 1]) for (let i = 0; i < 3; i++) add(cyl(.09, .11, 2.3, 8), poor ? (i % 2 ? '#c9bd9c' : '#bfb28f') : i % 2 ? '#f6c667' : '#efb54a', [W + .2, 2.15, z + s * (1.32 - i * .15)]);
    add(cyl(.03, .03, 2.9, 6), '#a8703f', [W + .2, 3.32, z], [Q, 0, 0]);
  }
  // 楽器棚とトロフィー
  add(box(.75, 1.7, 2.3), '#b87a48', [W + .45, .85, 4.3]);
  for (const y of [.45, 1.15]) for (let i = 0; i < 3; i++) { add(box(.1, .6, .66), '#6d4529', [W + .8, y, 3.58 + i * .72]); if (!poor || (i === 1) === (y > 1)) add(box(.16, .42, .5), ['#3d3a50', '#7d3b3b', '#3f5a6b'][(i + (y > 1)) % 3], [W + .84, y - .06, 3.58 + i * .72]); }
  for (let i = 0; i < Math.min(6, trophies); i++) { const z = 3.38 + i * .37, s = .8 + (i % 2) * .35; add(box(.2, .1, .2), '#5a3a2a', [W + .45, 1.75, z]); add(cyl(.03, .06, .18 * s, 8), '#f0b429', [W + .45, 1.88, z]); add(cyl(.13 * s, .05, .24 * s, 12), '#f7c744', [W + .45, 1.96 + .1 * s, z]); }
  // 年とともに増えるもの:写真、鉢植え、賞状、じゅうたん、トロフィーの棚、旗かざり、花だん
  for (let i = 0; i < Math.min(6, grow); i++) { const x = -6.75 + i * .52, y = 1.5 + (i % 2) * .12; add(box(.44, .36, .04), '#8f6238', [x, y, W + .04]); add(box(.36, .28, .05), ['#cfe6f2', '#f6e3b4', '#e3f0d6'][i % 3], [x, y, W + .05]); add(box(.3, .1, .06), '#5b6480', [x, y - .07, W + .055]); }
  if (grow >= 1) { add(cyl(.24, .18, .42, 10), '#c96f4a', [W + .55, .21, 2.85]); for (let i = 0; i < 7; i++) add(ball(.26, 8), ['#6fae5e', '#5d9c55', '#7fbd68'][i % 3], [W + .55 + Math.cos(i * 2.2) * .2, .62 + (i % 4) * .2, 2.85 + Math.sin(i * 2.2) * .2], [0, 0, 0], [1, 1.2, 1]); }
  for (let i = 0; i < Math.min(4, grow >= 2 ? trophies : 0); i++) { add(box(.04, .46, .36), '#e8b84a', [W + .04, 2.55 + (i >> 1) * .56, 3.75 + (i % 2) * .5]); add(box(.05, .36, .27), '#fffaf0', [W + .05, 2.55 + (i >> 1) * .56, 3.75 + (i % 2) * .5]); }
  if (grow >= 3 && !poor) add(cyl(1.9, 1.9, .03, 36), '#e9b3a4', [CENTER[0], .02, CENTER[1]]);
  if (grow >= 4 || trophies > 6) { add(box(.7, 2, 1.4), '#a8703f', [W + .42, 1, -6.55]); add(box(.08, 1.7, 1.2), '#dff1f7', [W + .78, 1.05, -6.55]); for (const y of [.75, 1.4]) add(box(.6, .05, 1.3), '#8f6238', [W + .45, y, -6.55]);
    for (let i = 0; i < Math.min(6, trophies - 6); i++) { const z = -7 + (i % 3) * .45, y = i < 3 ? 1.45 : .8, s = .8 + (i % 2) * .3; add(cyl(.03, .06, .16 * s, 8), '#f0b429', [W + .6, y + .1, z]); add(cyl(.12 * s, .05, .22 * s, 10), '#f7c744', [W + .6, y + .2 + .1 * s, z]); } }
  if (grow >= 5) for (let i = 0; i < 24; i++) add(new T.ConeGeometry(.15, .32, 3), ['#e8503a', '#f0b429', '#3d8fc9', '#58a55c'][i % 4], [W + .6 + i * .52, 3.5 - Math.abs(Math.sin(i * .52)) * .22, W + .2], [Math.PI, 0, 0]);
  if (grow >= 2) for (let i = 0; i < Math.min(18, grow * 3); i++) { const s = i % 2, t = W + 1.75 + (i >> 1) * 1.5; add(ball(.16, 6), ['#f59ab5', '#ffd34d', '#ffffff', '#e8503a', '#b48ad8'][i % 5], s ? [t, .02, E + 1.55] : [E + 1.55, .02, t], [0, 0, 0], [1, .7, 1]); }
  // ピアノ(奥の壁)
  add(box(1.9, 1.25, .5), '#33303d', [4.2, .65, W + .4]); add(box(1.8, .12, .42), '#33303d', [4.2, .74, W + .78]); add(box(1.66, .03, .26), '#fffdf6', [4.2, .815, W + .82]);
  for (let i = 0; i < 11; i++) add(box(.05, .04, .15), '#33303d', [3.46 + i * .15, .84, W + .77]);
  add(box(.8, .42, .4), '#7d3b3b', [4.2, .22, W + 1.35]);
  // 指揮台と譜面台
  if (poor) {
    add(box(.95, .22, .95), '#b98a58', [CENTER[0], .11, CENTER[1]], [0, .75, 0]); for (const d of [-.3, 0, .3]) add(box(.92, .03, .25), '#cfa06b', [CENTER[0] + d * .68, .23, CENTER[1] - d * .73], [0, .75, 0]);
    // 余った椅子の山、段ボール箱、壁の補修あと
    for (const [x, z, n] of [[-5.9, -6.3, 5], [-4.9, -6.5, 4], [-5.2, -5.4, 3]]) for (let i = 0; i < n; i++) { add(box(.46, .05, .44), '#c98d7c', [x, .4 + i * .13, z + i * .02], [0, x, 0]); add(box(.44, .28, .04), '#c98d7c', [x - Math.sin(x) * .23, .72 + i * .13, z - Math.cos(x) * .23], [0, x, 0]); if (!i) for (const a of [-.18, .18]) for (const b of [-.17, .17]) add(cyl(.02, .02, .4, 6), '#8d93a5', [x + a, .2, z + b]); }
    for (const [x, z, y, s, r] of [[-6.6, -3.2, 0, .9, .2], [-6.7, -3.2, .72, .62, .6], [-6.5, -2.1, 0, .75, -.2], [1.4, -6.8, 0, .8, .15], [2.3, -6.7, 0, .6, -.3]]) { add(box(s, s * .8, s), '#cda36d', [x, y + s * .4, z], [0, r, 0]); add(box(s * .2, .02, s * 1.01), '#ead9b0', [x, y + s * .8 + .005, z], [0, r, 0]); }
    add(box(.02, .5, .7), '#d6cdb8', [W + .02, 1.5, 3.1], [.1, 0, 0]); add(box(.6, .45, .02), '#d9d0bb', [-6.2, 2.7, W + .02], [0, 0, .1]);
  } else add(cyl(.72, .78, .22, 28), '#c4544a', [CENTER[0], .11, CENTER[1]]); if (!poor) add(cyl(.66, .66, .24, 28), '#e8a08f', [CENTER[0], .11, CENTER[1]]);
  // ひな壇
  if (!poor) for (const [r, h, c] of [[4.5, .2, '#d8a06a'], [5.8, .4, '#cf9560'], [7.1, .6, '#c58a55']]) add(riser(r, h), c, [CENTER[0], h, CENTER[1]], [Q, 0, 0]);
  const base = new T.Mesh(merge(a), toon); base.receiveShadow = base.castShadow = true; g.add(base);

  // 床板
  const wood = canvas(512, 512, x => { for (let i = 0; i < 16; i++) { x.fillStyle = (poor ? ['#d9bb93', '#d0b089', '#dcc09b', '#c9a880'] : ['#eac08c', '#e6b981', '#efc796', '#e3b47b'])[i * 7 % 4]; x.fillRect(0, i * 32, 512, 32); x.fillStyle = '#c9965e'; x.fillRect(0, i * 32, 512, 1.5); x.fillRect((i * 173) % 512, i * 32, 2, 32); } });
  wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2, 2);
  const plane = (w, h, map, p, r, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), o.lit ? new T.MeshLambertMaterial({ map }) : new T.MeshBasicMaterial({ map, transparent: true, ...o.mat })); m.position.set(...p); m.rotation.set(...r); g.add(m); return m; };
  plane(L, L, wood, [M, .01, M], [-Q, 0, 0], { lit: true }).receiveShadow = true;
  // 黒板
  const boardMap = canvas(1024, 384, x => {
    x.fillStyle = '#a8703f'; x.fillRect(0, 0, 1024, 384); x.fillStyle = '#2f6b57'; x.fillRect(18, 18, 988, 348);
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(60, 210 + i * 24); x.lineTo(620, 210 + i * 24); x.stroke(); }
    x.fillStyle = '#fff'; [[150, 282], [240, 258], [330, 234], [420, 246], [510, 210]].forEach(([u, v]) => { x.beginPath(); x.ellipse(u, v, 16, 11, -.35, 0, 7); x.fill(); x.fillRect(u + 12, v - 70, 4, 70); });
    x.font = `700 64px ${JP}`; x.fillText('今週の目標', 60, 104); x.fillStyle = '#ffe28a'; x.font = `700 54px ${JP}`; const [p, q] = poor ? ['まずは', '仲間を!'] : ['音程を', 'そろえる']; x.fillText(p, 720, 200); x.fillText(q, 700, 276);
  });
  plane(5.2, 1.95, boardMap, [-.9, 2.25, W + .05], [0, 0, 0]);
  plane(1.5, 2, canvas(300, 400, x => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, 300, 400); x.fillStyle = '#d9442f'; x.fillRect(0, 0, 300, 74); x.fillRect(0, 350, 300, 50); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 36px ${JP}`; x.fillText('吹奏楽部', 150, 50); x.fillStyle = '#2f2740'; x.font = `900 78px ${JP}`; x.fillText(poor ? '部員' : '全国へ', 150, 190); x.font = `700 38px ${JP}`; if (poor) { x.font = `900 60px ${JP}`; x.fillText('募集中!', 150, 275); } else x.fillText('一音に心を', 150, 290); }), [3.9, 2.35, W + .05], [0, 0, 0]);
  // 時計
  plane(.8, .8, canvas(128, 128, x => { x.fillStyle = '#2f2740'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.strokeStyle = '#2f2740'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(64, 28); x.lineTo(64, 64); x.lineTo(86, 78); x.stroke(); }), [-5.1, 2.7, W + .05], [0, 0, 0]);
  // 窓の空と、床に落ちる光
  const glass = new T.MeshBasicMaterial({ color: '#bfe6fa' });
  const beam = new T.MeshBasicMaterial({ color: '#fff1b8', transparent: true, opacity: .3, depthWrite: false });
  for (const z of [-4.9, -1.7, 1.5]) for (const y of [1.7, 2.68]) for (const d of [-.55, .55]) {
    const m = new T.Mesh(new T.PlaneGeometry(.98, .86), glass); m.position.set(W + .1, y, z + d); m.rotation.y = Q; g.add(m);
  }
  const q = new T.BufferGeometry(); const V = [];
  for (const z of [1.5]) for (const d of [-.55, .55]) for (const u of [0, 1.15]) { const x0 = W + 1.1 + u, k = (x0 - W) * .35, x1 = x0 + 1, k1 = (x1 - W) * .35, z0 = z + d - .45, z1 = z + d + .45; V.push(x0, .03, z0 + k, x0, .03, z1 + k, x1, .03, z1 + k1, x0, .03, z0 + k, x1, .03, z1 + k1, x1, .03, z0 + k1); }
  q.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.add(new T.Mesh(q, beam));
  return { group: g, glass, beam, dispose() { g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); } };
}
