// 教室の外の場所:合宿所と、お祭りなどの屋外。ホールは hall.js
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon } from './parts.js';
import { CENTER, flat } from './room.js';
import { buildCrowd, guest, rnd } from './crowd.js';
const Q = Math.PI / 2, W = -7.5, E = 5.8, M = (W + E) / 2, L = E - W, HAIRS = ['#3a2a2a', '#5b3a2b', '#7a4a2e', '#2d2b3d', '#93603a', '#8d8a94', '#c9c4bd'], TOPS = ['#c96a5a', '#5a84a8', '#d9a648', '#7a9a6a', '#8a6a9a', '#e8dcc8'];
const done = (a, g = new T.Group()) => { const m = new T.Mesh(merge(a), toon); m.castShadow = m.receiveShadow = true; g.add(m); return { group: g, dispose() { m.geometry.dispose(); } }; };

export function buildCamp() {
  flat(); const a = [], add = (...x) => a.push(x);
  add(cyl(60, 60, .1, 40), '#9cc97a', [0, -.16, 0]); add(box(L - .5, .16, L - .5), '#c99a66', [M, -.07, M]); for (let i = 0; i < 12; i++) add(box(L - .5, .01, .04), '#a87848', [M, .02, W + .5 + i * 1.08]);
  // 湖と山
  add(cyl(9, 9, .06, 40), '#6fb6d8', [-17, -.08, 1], [0, 0, 0], [1, 1, 1.5]); add(cyl(9.6, 9.6, .04, 40), '#e6d8a8', [-17, -.1, 1], [0, 0, 0], [1, 1, 1.5]);
  for (const [x, z, h, c] of [[-30, -16, 15, '#7ea6a0'], [-22, -26, 18, '#6f9a98'], [-10, -30, 14, '#88aea2'], [-34, 0, 12, '#8fb5ac']]) { add(new T.ConeGeometry(h * .75, h, 7), c, [x, h / 2 - 1, z]); add(new T.ConeGeometry(h * .23, h * .3, 7), '#f6f8f4', [x, h * .86 - 1, z]); }
  // 丸太の宿舎
  for (const [x, z, r] of [[-1, -12, 0], [6, -12.5, 0], [-12, -9, .5]]) { for (let i = 0; i < 6; i++) add(cyl(.22, .22, 4.6, 8), i % 2 ? '#a8703f' : '#b87e4a', [x, .2 + i * .42, z + 1.6], [0, r, Q]); add(box(4.6, 2.6, 3), '#9a6538', [x, 1.2, z], [0, r, 0]); for (const s of [-1, 1]) add(box(5.4, .16, 2.4), '#b8432f', [x, 3.1, z + s * .95], [s * .62, r, 0]); add(box(.9, 1.6, .1), '#5a3a2a', [x, .75, z + 1.86], [0, r, 0]); add(box(.8, .8, .1), '#ffe9a8', [x + 1.4, 1.5, z + 1.86], [0, r, 0]); }
  for (const [x, z, s] of [[-9.5, -4, 1.3], [-9.3, 6, 1.6], [-5, -10, 1.5], [9.5, -8, 1.4], [10, 4, 1.7], [4, 10.5, 1.5], [-6, 10, 1.6], [11, 9, 1.4]]) { add(cyl(.16, .22, 1.2, 7), '#7d5236', [x, .4, z]); for (let i = 0; i < 3; i++) add(new T.ConeGeometry((1.15 - i * .28) * s * .8, 1.2 * s * .8, 9), ['#3f7d58', '#4b8c62', '#5a9c6c'][i], [x, 1.2 + i * .75 * s * .8, z]); }
  add(cyl(.72, .78, .24, 28), '#a8703f', [CENTER[0], .12, CENTER[1]]);
  return done(a);
}
// パート練習と個人練習で使う、4つの小さな教室。中が見えるよう、手前の壁と間じきりは低くしてある
export const ROOMS = { low: [-4.2, -4.2], mid: [-4.2, 2.5], brass: [2.5, -4.2], wood: [2.5, 2.5] };
export function buildRooms() {
  flat(); const a = [], add = (...x) => a.push(x), H = 3.2;
  add(cyl(60, 60, .1, 40), '#a9cf83', [0, -.42, 0]); add(box(L + .5, .4, L + .5), '#c9b49b', [M, -.22, M]);
  add(box(.25, H, L + .25), '#fbf0dc', [W - .12, H / 2, M]); add(box(L + .25, H, .25), '#fdf4e3', [M, H / 2, W - .12]); add(box(.34, .16, L + .4), '#e36a4f', [W - .12, H + .06, M]); add(box(L + .4, .16, .34), '#e36a4f', [M, H + .06, W - .12]);
  add(box(.2, 1.05, L), '#f3e6cc', [M, .52, M]); add(box(L, 1.05, .2), '#f3e6cc', [M, .52, M]); add(box(.26, .08, L), '#d9a26b', [M, 1.08, M]); add(box(L, .08, .26), '#d9a26b', [M, 1.08, M]);
  add(box(.16, .3, L), '#e6d5b5', [E, .15, M]); add(box(L, .3, .16), '#e6d5b5', [M, .15, E]);
  Object.values(ROOMS).forEach(([x, z], n) => {
    add(box(6.2, .03, 6.2), ['#d8b98c', '#dcc094', '#d4b486', '#dfc49a'][n], [x, 0, z]); add(cyl(2.1, 2.1, .03, 36), ['#e8c7a8', '#cfe0c4', '#f1dc9c', '#c9dcec'][n], [x, .02, z]);
    if (x < 0) { add(box(.08, 1.5, 3), '#a8703f', [W + .05, 2, z]); add(box(.1, 1.3, 2.8), '#2f6b57', [W + .08, 2, z]); for (const s of [-1, 1]) add(box(.5, .72, 1), '#c99a66', [W + .6, .36, z + s * 2.3]); }
    if (z < 0) { for (const d of [-1, 1]) { add(box(1.5, 1.5, .1), '#ffffff', [x + d * 1.1, 2.1, W + .04]); add(box(1.3, 1.3, .12), '#bfe6fa', [x + d * 1.1, 2.1, W + .05]); } }
    for (let i = 0; i < 3; i++) { const dx = x > 0 ? 2.5 : -2.4 + i * .0, dz = (z > 0 ? 2.4 : -2.3) ; add(box(.9, .06, .55), '#c99a66', [x + (x > 0 ? 2.45 : 1.4 + i * 0), .7 + i * .12, z + (z > 0 ? 2.45 - i * .0 : 1.9)], [0, i * .12, 0]); }
  });
  return done(a);
}
// 屋外の本番。kind: spring 春の商店街  summer 夜の夏まつり  xmas 冬の夜の商店街
const SHOPS = [['青果', '#7fae6e', '#f6efe0'], ['パン', '#e0a05a', '#fbe9c8'], ['花', '#e596a6', '#fff4f2'], ['本', '#5a8fb8', '#eef1f5'], ['魚', '#4f8fa0', '#f1efe6'], ['お茶', '#6f8f5a', '#efe6d0'], ['文具', '#d9705f', '#f7eedc'], ['洋品', '#9a78b0', '#f3ecf4']];
const sign = (text, bg) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 96); x.fillStyle = bg; x.fillRect(6, 6, 244, 84); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${text.length > 4 ? 30 : 58}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","IPAGothic",sans-serif`; x.fillText(text, 128, 52); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
export function buildYard(kind = 'spring') {
  flat(); const a = [], add = (...x) => a.push(x), lit = [], glow = (...x) => lit.push(x), g = new T.Group(), kill = [], night = kind !== 'spring', snow = kind === 'xmas';
  // 地面:石だたみの広場
  add(cyl(70, 70, .1, 40), snow ? '#e9eff5' : night ? '#6f8a5c' : '#a9cf83', [0, -.2, 0]);
  const c = document.createElement('canvas'); c.width = c.height = 512; { const x = c.getContext('2d'), cols = snow ? ['#dfe6ee', '#e8eef4', '#d5dde8'] : night ? ['#b8a48c', '#c2ae96', '#ad9982'] : ['#e6d6bc', '#eedfc8', '#dccbb0']; for (let r = 0; r < 16; r++) for (let i = -1; i < 8; i++) { x.fillStyle = cols[(r * 3 + i * 5 + 8) % 3]; x.fillRect(i * 64 + (r % 2) * 32 + 1, r * 32 + 1, 62, 30); } }
  const pave = new T.CanvasTexture(c); pave.colorSpace = T.SRGBColorSpace; pave.wrapS = pave.wrapT = T.RepeatWrapping; pave.repeat.set(5, 5); pave.anisotropy = 4;
  const fm = new T.MeshLambertMaterial({ map: pave }), fl = new T.Mesh(new T.PlaneGeometry(30, 30), fm); fl.rotation.x = -Q; fl.position.set(M + 1.5, -.14, M + 1.5); fl.receiveShadow = true; g.add(fl); kill.push(pave, fm, fl.geometry);
  // 演奏する台
  add(box(L - 1.2, .22, L - 1.2), night ? '#b98a58' : '#d9b98a', [M, -.03, M]); add(box(L - .9, .12, L - .9), snow ? '#b8433c' : kind === 'summer' ? '#d9362f' : '#e8a08f', [M, -.1, M]);
  add(cyl(.72, .78, .24, 28), '#c4544a', [CENTER[0], .2, CENTER[1]]);
  // 店。奥の2辺にならぶ
  const shop = (i, x, z, turn) => { const [name, col, wall] = SHOPS[i], h = 3 + (i % 3) * .5, r = turn ? Q : 0, f = (dx, dy, dz) => turn ? [x + dz, dy, z + dx] : [x + dx, dy, z + dz];
    add(box(3.3, h, 2.6), wall, f(0, h / 2 - .15, 0), [0, r, 0]); add(box(3.5, .2, 2.8), snow ? '#fafcff' : '#8a6a58', f(0, h - .05, 0), [0, r, 0]); if (snow) add(ball(.9, 8), '#fafcff', f(0, h - .1, 0), [0, r, 0], [1.9, .3, 1.5]);
    for (let k = 0; k < 6; k++) add(box(.56, .08, 1.1), k % 2 ? '#fffaf0' : col, f(-1.4 + k * .56, 2.05, 1.75), [turn ? 0 : .35, 0, turn ? -.35 : 0]);
    add(box(.9, 1.7, .08), '#7a5a48', f(-.9, .7, 1.32), [0, r, 0]); (night ? glow : add)(box(1.5, 1.1, .06), night ? '#ffe2a0' : '#bfe6fa', f(.6, 1.05, 1.32), [0, r, 0]); add(box(1.7, .1, .16), '#fffaf0', f(.6, .46, 1.36), [0, r, 0]);
    add(box(1.2, .5, .7), '#c98f5c', f(.6, .1, 2), [0, r, 0]); for (let k = 0; k < 4; k++) add(ball(.16, 7), [col, '#f0b429', '#e8503a', '#fffaf0'][k], f(.2 + k * .28, .42, 2), [0, 0, 0], [1, .8, 1]);
    const t = sign(name, col), m = new T.MeshBasicMaterial({ map: t }), e = new T.Mesh(new T.PlaneGeometry(2.2, .82), m); e.position.set(...f(0, h - .75, 1.33)); e.rotation.y = r; g.add(e); kill.push(t, m, e.geometry); };
  for (let i = 0; i < 4; i++) { shop(i, W - 2.6, W + 1.4 + i * 3.9, true); shop(i + 4, W + 1.4 + i * 3.9, W - 2.6, false); }
  // 木。春は桜、夏は緑、冬は雪をかぶる
  const leaf = kind === 'spring' ? ['#f7b8c8', '#f39ab0', '#fbd0da'] : snow ? ['#f4f8fb', '#6f9a80', '#e6edf3'] : ['#4f8a55', '#5d9c62', '#447a4c'];
  for (const [x, z, s] of [[-12.5, 9, 1.5], [9, -12.5, 1.6], [-13, 14.5, 1.3], [14.5, -13, 1.4], [12, 12, 1.5], [-12.5, -12.5, 1.9], [16, 4, 1.3], [4, 16, 1.3]]) { add(cyl(.16, .26, 1.8, 8), '#8a5f44', [x, .5, z]); for (const [dx, dy, dz, r, k] of [[0, 2, 0, 1, 0], [.55, 1.5, .3, .72, 1], [-.5, 1.6, .35, .75, 2], [.1, 1.7, -.5, .7, 1]]) add(ball(r * s * .8, 10), leaf[k], [x + dx * s, dy * s * .8 + .55, z + dz * s]); }
  if (kind === 'spring') for (let i = 0; i < 90; i++) add(cyl(.07, .07, .012, 5), i % 3 ? '#f9c6d2' : '#fde3ea', [W + rnd(i, 1) * 26 - 3, .1 + (rnd(i, 3) < .2 ? 0 : -.2), W + rnd(i, 2) * 26 - 3]);
  // ちょうちん、電球のかざり
  const poles = [[W + .4, W + .4], [E + 1, W + .4], [W + .4, E + 1], [E + 1.6, E + 1.6]], top = kind === 'summer' ? 5.2 : 4.2, hub = kind === 'summer' ? [M, 6.6, M] : null;
  for (const [x, z] of poles) { add(cyl(.06, .08, top + .2, 6), kind === 'summer' ? '#a8703f' : '#5b6470', [x, top / 2 - .1, z]); if (!hub) glow(ball(.2, 8), night ? '#fff0c0' : '#fffaf0', [x, top + .1, z]); }
  const string = (p, q, n, cols) => { for (let i = 1; i < n; i++) { const t = i / n, y = p[1] + (q[1] - p[1]) * t - Math.sin(Math.PI * t) * .7, x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t; if (kind === 'summer') { glow(cyl(.17, .17, .34, 8), cols[i % cols.length], [x, y - .2, z]); add(cyl(.1, .1, .05, 6), '#33303d', [x, y, z]); add(cyl(.1, .1, .05, 6), '#33303d', [x, y - .4, z]); } else if (kind === 'xmas') glow(ball(.1, 6), cols[i % cols.length], [x, y, z]); else { add(ball(.17, 8), cols[i % cols.length], [x, y - .1, z], [0, 0, 0], [1, 1.2, 1]); } } };
  const cols = kind === 'summer' ? ['#ff6a4a', '#ffd070', '#ff8f5a'] : kind === 'xmas' ? ['#ffd070', '#ff6a6a', '#7fd0ff', '#a8f09a'] : ['#f9a8bc', '#fffaf0', '#f9a8bc', '#ffe08a'];
  if (hub) { add(cyl(.09, .11, 6.8, 8), '#a8703f', [W - .3, 3.2, W - .3]); for (const [x, z] of poles.slice(1, 3)) string([W - .3, 6.5, W - .3], [x, top, z], 12, cols); } else for (const [i, j] of [[0, 1], [0, 2], [1, 3], [2, 3]]) string([poles[i][0], top, poles[i][1]], [poles[j][0], top, poles[j][1]], kind === 'xmas' ? 22 : 12, cols);
  if (kind === 'summer') { // やぐらと花火
    const x = W - .3, z = W - .3; for (const s of [-1, 1]) for (const t of [-1, 1]) add(cyl(.12, .14, 3.4, 6), '#a8703f', [x + s * 1.3, 1.6, z + t * 1.3]); add(box(3.3, .25, 3.3), '#b87e4a', [x, 3.3, z]); for (let i = 0; i < 8; i++) for (const r of [0, Q]) add(box(.42, .8, .06), i % 2 ? '#d9362f' : '#fffaf2', r ? [x + 1.66, 2.8, z - 1.47 + i * .42] : [x - 1.47 + i * .42, 2.8, z + 1.66], [0, r, 0]);
    add(cyl(.6, .6, .7, 14), '#b8433c', [x, 4, z], [0, 0, Q]); add(cyl(.56, .56, .74, 14), '#f7f1e4', [x, 4, z], [0, 0, Q]); add(new T.ConeGeometry(2.7, 1, 4), '#8a3a34', [x, 5.9, z], [0, Q / 2, 0]);
    for (const [fx, fy, fz, col, r] of [[-22, 17, -8, '#ffb0c8', 3.4], [-9, 20, -22, '#ffe08a', 4], [-18, 13, -20, '#9fe0ff', 2.6]]) for (let i = 0; i < 26; i++) { const th = i * 2.4, ph = Math.acos(1 - 2 * (i + .5) / 26); for (const k of [.55, 1]) glow(ball(.2 * k + .06, 5), col, [fx + Math.sin(ph) * Math.cos(th) * r * k, fy + Math.cos(ph) * r * k, fz + Math.sin(ph) * Math.sin(th) * r * k]); }
  }
  if (snow) { // 大きなツリーと雪だるま
    const x = W - .2, z = W - .2; add(cyl(.3, .36, 1, 8), '#8a5f44', [x, .4, z]); for (let i = 0; i < 4; i++) { add(new T.ConeGeometry(2.3 - i * .48, 2, 12), ['#3f7d58', '#4b8c62'][i % 2], [x, 1.9 + i * 1.25, z]); for (let k = 0; k < 9 - i * 2; k++) { const th = k * 6.283 / (9 - i * 2) + i, r = (2.3 - i * .48) * .62; glow(ball(.13, 6), cols[(k + i) % 4], [x + Math.cos(th) * r, 1.5 + i * 1.25, z + Math.sin(th) * r]); } }
    glow(new T.OctahedronGeometry(.36), '#ffe27a', [x, 7, z]); for (const [sx, sz] of [[E + 2.4, W + 1.2], [W + 1.2, E + 2.4]]) { add(ball(.5, 10), '#fafcff', [sx, .3, sz]); add(ball(.34, 10), '#fafcff', [sx, .95, sz]); add(new T.ConeGeometry(.06, .22, 5), '#f08a3a', [sx + .2, .95, sz + .2], [Q, 0, Q / 2]); add(cyl(.2, .24, .28, 8), '#d9442f', [sx, 1.34, sz]); }
    for (let i = 0; i < 70; i++) glow(ball(.05, 4), '#ffffff', [W + rnd(i, 1) * 30 - 6, 1 + rnd(i, 4) * 9, W + rnd(i, 2) * 30 - 6]);
  }
  // 屋台
  if (kind !== 'xmas') for (const [x, z, col, r] of kind === 'summer' ? [[E + 5.5, W + 2, '#e8503a', 0], [E + 5.5, W + 6.5, '#3d8fc9', 0], [W + 2, E + 5.5, '#f0b429', Q], [W + 6.5, E + 5.5, '#58a55c', Q]] : [[E + 5.5, W + 3, '#f59ab5', 0], [W + 3, E + 5.5, '#8ac06a', Q]]) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) add(cyl(.05, .05, 2.2, 6), '#ffffff', r ? [x + t * 1.2, 1, z + s] : [x + s, 1, z + t * 1.2]);
    for (let i = 0; i < 6; i++) { const o = -1.25 + i * .5; add(box(r ? .5 : 2.6, .1, r ? 2.8 : .5), i % 2 ? '#fff8ea' : col, [r ? x + o : x, 2.2, r ? z : z + o], r ? [.18, 0, 0] : [0, 0, -.18]); }
    add(box(r ? 2 : .7, .9, r ? .7 : 2.2), '#c98f5c', [r ? x : x - .8, .35, r ? z - .8 : z]); if (night) glow(ball(.16, 6), '#ffe9a8', [x, 1.9, z]);
  }
  // お客さん。台を囲んで立つ
  const folk = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) for (const s of [0, 1]) { const n = r * 40 + i * 2 + s; if (rnd(n, 21) < .26 + r * .12) continue; const u = E + 1.5 + r * 1.15 + rnd(n, 22) * .3, v = W + 1 + i * 1.15 + rnd(n, 23) * .4, x = s ? v : u, z = s ? u : v; folk.push({ x, y: -.14, z, r: Math.atan2(x - CENTER[0], z - CENTER[1]), pose: 'stand', ...guest(n + kind.length * 100, kind === 'spring' ? 'town' : 'fest', { cold: snow, summer: kind === 'summer', flag: kind === 'spring' }) }); }
  folk.shadow = true; const crowd = buildCrowd(folk, toon); crowd.groups.forEach(e => g.add(e)); kill.push(crowd);
  const m = new T.Mesh(merge(a), toon); m.castShadow = m.receiveShadow = true; g.add(m); kill.push(m.geometry);
  const gm = new T.MeshBasicMaterial({ vertexColors: true, fog: false }), gl = new T.Mesh(merge(lit), gm); g.add(gl); kill.push(gm, gl.geometry);
  const air = { summer: { bg: '#1c2450', fog: '#1c2450', sun: '#ffd9a8', s: 1.55, sky: '#b9c4ff', land: '#8a6a5a', h: 1.05 }, xmas: { bg: '#1a2444', fog: '#1a2444', sun: '#ffe6c4', s: 1.5, sky: '#c4d4ff', land: '#8a90a8', h: 1.15 } }[kind];
  return { group: g, air, update(t, playing, still) { crowd.groups.forEach((e, i) => e.position.y = playing && !still ? Math.abs(Math.sin(t * 5 + i * Q)) * .07 : 0); }, dispose() { kill.forEach(e => e.dispose()); } };
}
