// 教室の外の場所:演奏会のホールと、お祭りなどの屋外
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon } from './parts.js';
import { CENTER, flat } from './room.js';
const Q = Math.PI / 2, W = -7.5, E = 5.8, M = (W + E) / 2, L = E - W, HAIRS = ['#3a2a2a', '#5b3a2b', '#7a4a2e', '#2d2b3d', '#93603a', '#8d8a94', '#c9c4bd'], TOPS = ['#c96a5a', '#5a84a8', '#d9a648', '#7a9a6a', '#8a6a9a', '#e8dcc8'];
const guest = (add, x, y, z, i) => { add(ball(.3, 10), HAIRS[i * 5 % 7], [x, y + .62, z]); add(cyl(.2, .3, .5, 10), TOPS[i * 7 % 6], [x, y + .2, z]); };
const done = (a, g = new T.Group()) => { const m = new T.Mesh(merge(a), toon); m.castShadow = m.receiveShadow = true; g.add(m); return { group: g, dispose() { m.geometry.dispose(); } }; };

export function buildHall() {
  flat(); const a = [], add = (...x) => a.push(x); let k = 0;
  add(box(70, .1, 70), '#4a2c3a', [0, -1.5, 0]); add(box(L, 1.3, L), '#8f5a34', [M, -.68, M]); add(box(L, .06, L), '#e0ab70', [M, 0, M]);
  for (let i = 0; i < 9; i++) add(box(L, .01, .03), '#c8915a', [M, .035, W + (i + .5) * L / 9]);
  // 反響板
  for (let i = 0; i < 5; i++) { const p = W + (i + .5) * L / 5, c = i % 2 ? '#f0d3a4' : '#e6c491'; add(box(.3, 6, L / 5 - .08), c, [W - .2, 3, p], [0, i % 2 ? .06 : -.06, 0]); add(box(L / 5 - .08, 6, .3), c, [p, 3, W - .2], [0, i % 2 ? .06 : -.06, 0]); }
  // 緞帳
  for (let i = 0; i < 7; i++) { add(cyl(.26, .3, 6.4, 9), i % 2 ? '#b8322f' : '#a32a2c', [W - .2, 3.1, E + .3 + i * .42]); add(cyl(.26, .3, 6.4, 9), i % 2 ? '#b8322f' : '#a32a2c', [E + .3 + i * .42, 3.1, W - .2]); }
  for (let i = 0; i < 9; i++) { add(cyl(.06, .1, .12, 8), '#ffe9a8', [E - .15, .08, W + 1 + i * 1.45]); add(cyl(.06, .1, .12, 8), '#ffe9a8', [W + 1 + i * 1.45, .08, E - .15]); }
  add(cyl(.72, .78, .24, 28), '#7d3b3b', [CENTER[0], .12, CENTER[1]]);
  // 客席
  for (let r = 0; r < 5; r++) for (let i = 0; i < 12 + r; i++) for (const s of [0, 1]) { const u = E + 2 + r * 1.35, v = W + 1.2 + i * 1.12; if (s && v > E + 1) continue; const [x, z] = s ? [v, u] : [u, v], y = -1.35 + r * .04; add(box(.8, .7, .8), '#8e2f3c', [x, y + .2, z]); if ((i * 7 + r * 3 + s * 5) % 6) guest(add, x, y + .45, z, k++); }
  return done(a);
}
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
export function buildYard() {
  flat(); const a = [], add = (...x) => a.push(x); let k = 0;
  add(cyl(60, 60, .1, 40), '#a9cf83', [0, -.16, 0]); add(cyl(10.5, 10.5, .06, 44), '#ecd9b0', [M, -.1, M]); add(box(L - 1.5, .12, L - 1.5), '#d9b98a', [M, -.05, M]);
  for (const [x, z, s] of [[-13, -4, 1.7], [-12.5, 4, 1.4], [-4, -13, 1.6], [4, -13.5, 1.8], [-12, -11, 2]]) { add(cyl(.16, .24, 1.6, 8), '#99694a', [x, .4, z]); for (const [dx, dy, r, c] of [[0, 1.9, 1, '#6fae5e'], [.5, 1.4, .7, '#5d9c55'], [-.45, 1.5, .72, '#7fbd68']]) add(ball(r * s * .8, 12), c, [x + dx * s, dy * s * .8 + .5, z]); }
  // テントの店
  for (const [x, z, c, r] of [[-8.6, -6, '#e8503a', 0], [-9, -1.4, '#3d8fc9', 0], [-8.6, 3.2, '#f0b429', 0], [-5.6, -9, '#58a55c', Q], [-1, -9.4, '#e8503a', Q], [3.6, -9, '#3d8fc9', Q]]) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) add(cyl(.05, .05, 2.2, 6), '#ffffff', [x + s, 1, z + t * 1.2]);
    for (let i = 0; i < 6; i++) { const o = -1.25 + i * .5; add(box(r ? .5 : 2.6, .1, r ? 2.8 : .5), i % 2 ? '#fff8ea' : c, [r ? x + o : x, 2.2, r ? z : z + o], r ? [.18, 0, 0] : [0, 0, -.18]); }
    add(box(r ? 2 : .7, .9, r ? .7 : 2.2), '#c98f5c', [r ? x : x + .8, .35, r ? z + .8 : z]);
  }
  // 旗かざり
  for (let i = 0; i < 26; i++) { const t = i / 25, y = 3.5 - Math.sin(Math.PI * ((t * 3) % 1)) * .5; for (const s of [0, 1]) add(new T.ConeGeometry(.16, .36, 3), ['#e8503a', '#f0b429', '#3d8fc9', '#58a55c'][i % 4], s ? [W + t * L, y, W + .2] : [W + .2, y, W + t * L], [Math.PI, 0, 0]); }
  for (const p of [W + .2, W + L / 3, W + L * 2 / 3, E]) { add(cyl(.05, .06, 3.8, 6), '#a8703f', [W + .2, 1.8, p]); add(cyl(.05, .06, 3.8, 6), '#a8703f', [p, 1.8, W + .2]); }
  add(cyl(.72, .78, .24, 28), '#c4544a', [CENTER[0], .12, CENTER[1]]);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) for (const s of [0, 1]) if ((i * 5 + r * 3 + s) % 4) { const u = E + 1.2 + r * 1.2, v = W + 2 + i * 1.2; guest(add, s ? v : u, 0, s ? u : v, k++); }
  return done(a);
}
