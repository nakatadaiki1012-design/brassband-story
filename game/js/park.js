// 野球場:一塁側のアルプススタンドと、試合中のグラウンド
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon } from './parts.js';
import { CENTER, STEP_H } from './room.js';
import { buildCrowd, guest } from './crowd.js';
const Q = Math.PI / 2, D = Math.SQRT1_2, C = CENTER[0], G = -3.2, HAIRS = ['#3a2a2a', '#5b3a2b', '#2d2b3d', '#7a4a2e'];
const at = (u, v, y = 0) => [C + (u - v) * D, y, C + (u + v) * D]; // u:グラウンドの奥へ v:右へ
const mesh = l => { const m = new T.Mesh(merge(l), toon); m.castShadow = m.receiveShadow = true; return m; };
export function buildPark(outer) { // outer:バンドが使う半径
  const g = new T.Group(), a = [], add = (...x) => a.push(x), folk = [], tex = []; const turn = Math.PI / 4, R0 = 1.6, W = 1.3, ROWS = 11, WIDE = 30, AISLE = 9.6;
  // 階段状のスタンド
  // まっすぐな段が並ぶ、内野の応援席(一塁側)。手前がグラウンド、奥へ行くほど高い
  add(box(WIDE, .1, R0 + .4), '#c9ccd0', at(-R0 / 2 + .2, 0, -.05), [0, turn, 0]); add(box(WIDE, 3.2, 3.6), '#c9ccd0', at(1.5, 0, -1.65), [0, turn, 0]); add(box(WIDE, .7, .16), '#3b7f63', at(3.3, 0, .3), [0, turn, 0]); add(box(WIDE, .06, .2), '#f4f1e6', at(3.3, 0, .67), [0, turn, 0]);
  for (let n = 0; n < ROWS; n++) { const u = -(R0 + n * W), y = n * STEP_H; add(box(WIDE, y + 3.2, W + .01), n % 2 ? '#d5d7da' : '#c6cace', at(u - W / 2, 0, (y - 3.2) / 2), [0, turn, 0]); add(box(WIDE, .34, .34), '#5f9ec4', at(u - .89, 0, y + .17), [0, turn, 0]); add(box(WIDE, .02, .36), '#6fb0d6', at(u - .89, 0, y + .35), [0, turn, 0]);
    for (const v of [-AISLE, AISLE]) { add(box(.9, .36, W * .5), '#e9e4d2', at(u - W * .75, v, y + .18), [0, turn, 0]); add(box(.9, .37, .08), '#f0b429', at(u - W * .5 - .02, v, y + .185), [0, turn, 0]); } } /* 通路の階段 */
  for (const v of [-WIDE / 2, WIDE / 2]) add(box(.25, ROWS * STEP_H + 4.2, ROWS * W + R0 + 4), '#b4b9c0', at(-(ROWS * W + R0) / 2 + 1.6, v, (ROWS * STEP_H - 2.2) / 2 - 1), [0, turn, 0]); add(box(WIDE, 1, .2), '#3b7f63', at(-(R0 + ROWS * W) - .1, 0, ROWS * STEP_H), [0, turn, 0]);
  // 応援の生徒。黄色いメガホンを持つ
  let k = 0; for (let n = 0; n < ROWS; n++) { const rr = R0 + n * W + .9, inBand = rr < outer + .75; for (let v = -WIDE / 2 + .6; v < WIDE / 2 - .5; v += .8) { k++; if (inBand && Math.abs(v) < AISLE - .2 || Math.abs(Math.abs(v) - AISLE) < .62 || k * 7 % 11 === 0) continue; const [x, , z] = at(-rr, v); folk.push({ x, y: n * STEP_H - .1, z, r: -Math.PI * .75, ...guest(k, 'cheer'), g: k % 2 }); } }
  // グラウンド
  add(box(90, .1, 74), '#7cba5b', at(38, 6, G - .06), [0, turn, 0]); for (let i = 0; i < 7; i++) add(box(90, .02, 2.6), '#88c566', at(9 + i * 5.6, 6, G), [0, turn, 0]);
  const HOME = [14, -5.6], N = 9.2; add(box(N + 6.4, .03, N + 6.4), '#d9a873', at(HOME[0] + N / 2, HOME[1] + N / 2, G + .02), [0, turn, 0]); add(box(N - 2.4, .03, N - 2.4), '#7cba5b', at(HOME[0] + N / 2, HOME[1] + N / 2, G + .04), [0, turn, 0]); add(cyl(1.3, 1.5, .2, 20), '#d9a873', at(HOME[0] + N / 2, HOME[1] + N / 2, G + .1));
  for (const [u, v] of [[0, 0], [0, N], [N, N], [N, 0]]) add(box(.62, .1, .62), '#ffffff', at(HOME[0] + u, HOME[1] + v, G + .1), [0, turn, 0]);
  add(box(46, .03, .13), '#ffffff', at(HOME[0], HOME[1] + 23, G + .04), [0, turn, 0]); add(box(.13, .03, 32), '#ffffff', at(HOME[0] + 16, HOME[1], G + .04), [0, turn, 0]);
  // 向かい側のスタンドとスコアボード
  for (let n = 0; n < 5; n++) { add(box(80, 1.2, 2), n % 2 ? '#c6cace' : '#d8dade', at(42 + n * 2, 4, G + .6 + n * 1.1), [0, turn, 0]); for (let i = 0; i < 46; i++) if ((i * 7 + n * 5) % 6) add(ball(.42, 6), ['#f7f3ea', '#d9574a', '#5a84a8', '#ffd23f'][(i * 3 + n) % 4], at(42 + n * 2, -30 + i * 1.5, G + 1.6 + n * 1.1)); }
  add(box(16.4, 8.4, .8), '#24483c', at(53, 0, 6.4), [0, turn, 0]); for (const v of [-6, 6]) add(box(.6, 8, .6), '#5b6470', at(53.4, v, -1), [0, turn, 0]);
  for (const v of [-19, 24]) { add(cyl(.3, .4, 17, 8), '#8b939e', at(54, v, 5)); add(box(5, 2.8, .4), '#f7f7ef', at(54, v, 14), [0, turn, 0]); }
  for (const [u, v, s] of [[62, -28, 5], [64, -12, 6], [63, 14, 5.4], [61, 32, 6]]) add(ball(s, 9), '#6fae5e', at(u, v, 1));
  g.add(mesh(a)); const fans = buildCrowd(folk, toon), crowd = fans.groups; crowd.forEach(e => g.add(e));
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 364; const x = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tex.push(tx);
  const score = (them, us) => { x.fillStyle = '#17352c'; x.fillRect(0, 0, 768, 364); x.fillStyle = '#fff8e6'; x.font = '900 46px "Zen Maru Gothic",sans-serif'; x.textAlign = 'center'; x.fillText('ひだまり市民球場', 384, 62); x.font = '900 60px "Zen Maru Gothic",sans-serif'; [['相手校', them], ['ひだまり', us]].forEach(([n, l], r) => { const y = 180 + r * 112; x.textAlign = 'left'; x.fillStyle = '#fff8e6'; x.fillText(n, 34, y, 200); x.textAlign = 'center'; l.forEach((v, i) => { x.fillStyle = i === l.length - 1 ? '#ffd84a' : '#fff8e6'; x.fillText(v, 300 + i * 82, y); }); }); tx.needsUpdate = true; }; score([0, 1, 0, 1, 0, 2], [0, 0, 1, 0, '', 1]);
  const sg = new T.PlaneGeometry(15.6, 7.6), sm = new T.MeshBasicMaterial({ map: tx, fog: false }), board = new T.Mesh(sg, sm); board.position.set(...at(52.4, 0, 6.4)); board.rotation.y = Math.PI * 1.25; g.add(board);
  // 選手
  const man = (c, cap) => { const m = mesh([[ball(.42, 10), '#fbdcc4', [0, 1.75, 0]], [new T.SphereGeometry(.46, 10, 7, 0, 7, 0, 1.45), cap, [0, 1.8, 0]], [box(.5, .06, .34), cap, [0, 1.84, .42]], [cyl(.27, .33, .85, 9), c, [0, 1, 0]], [cyl(.13, .13, .62, 7), c, [.17, .32, 0]], [cyl(.13, .13, .62, 7), c, [-.17, .32, 0]]]); g.add(m); return m; };
  const put = (m, u, v, tu, tv) => { m.position.set(...at(u, v, G + .1)); if (tu != null) { const p = at(tu, tv), q = m.position; m.rotation.y = Math.atan2(p[0] - q.x, p[2] - q.z); } return m; }, H = HOME, M = [H[0] + N / 2, H[1] + N / 2];
  const batter = put(man('#ffffff', '#d9442f'), H[0] + .9, H[1] - .1, ...M), pitcher = put(man('#e4e9f2', '#2c4a86'), ...M, ...H); put(man('#e4e9f2', '#2c4a86'), H[0] - 1.1, H[1] - 1.1, ...M).scale.y = .72;
  for (const [u, v] of [[H[0] + 1, H[1] + N + 1], [H[0] + 5, H[1] + N + 2], [H[0] + N + 1, H[1] + 5], [H[0] + N, H[1] - 1], [H[0] + 8, H[1] + 24], [H[0] + 20, H[1] + 19], [H[0] + 24, H[1] + 6]]) put(man('#e4e9f2', '#2c4a86'), u, v, ...H);
  const stick = mesh([[cyl(.09, .05, 1.2, 8), '#d8b27a', [0, .6, 0]]]); g.add(stick); const bl = mesh([[ball(.2, 9), '#ffffff']]); g.add(bl);
  // 応援旗
  const fg = new T.PlaneGeometry(4.6, 2.7, 12, 1), fc = document.createElement('canvas'); fc.width = 512; fc.height = 300; { const y = fc.getContext('2d'); y.fillStyle = '#d9442f'; y.fillRect(0, 0, 512, 300); y.fillStyle = '#fff8e6'; y.textAlign = 'center'; y.font = '900 118px "Zen Maru Gothic",sans-serif'; y.fillText('一音入魂', 256, 192); }
  const ft = new T.CanvasTexture(fc); ft.colorSpace = T.SRGBColorSpace; tex.push(ft); const fm = new T.MeshBasicMaterial({ map: ft, side: T.DoubleSide }), flag = new T.Group(), cloth = new T.Mesh(fg, fm), pole = mesh([[cyl(.06, .06, 5, 7), '#c9a26a', [0, 2.5, 0]]]); cloth.position.set(2.35, 3.7, 0); flag.add(cloth, pole); const fr = R0 + W * 9.9; flag.position.set(C - fr * D, STEP_H * 9 + .2, C - fr * D); flag.rotation.y = Math.PI / 4; g.add(flag);
  let hit = -1, start = 0; const pos = new T.Vector3();
  return { group: g, park: true, score, shot(s) { flag.visible = s !== 'field'; }, hit(ok) { hit = ok ? 1 : 0; start = -1; },
    update(t, playing, still) {
      const s = still ? 0 : 1; crowd.forEach((m, i) => m.position.y = playing ? Math.abs(Math.sin(t * 6.8 + i * Q)) * .16 * s : 0); const p = fg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.5 - t * 5 * s) * .2 * ((p.getX(i) + 2.3) / 4.6)); p.needsUpdate = true; flag.rotation.z = Math.sin(t * 1.4) * .07 * s;
      if (start < 0) start = t; const e = hit < 0 ? (t % 4) : t - start, th = 1, ar = 1.75, w = hit < 0 ? 0 : Math.max(0, Math.min(1, (e - ar + .12) / .3));
      pitcher.rotation.x = e > .5 && e < 1.3 ? Math.sin((e - .5) / .8 * Math.PI) * .5 * s : 0; const run = hit === 1 && e > ar + .5 ? Math.min(1, (e - ar - .5) / 2.4) : 0; put(batter, H[0] + .9 - run * .9, H[1] - .1 + run * N, ...(run ? [H[0], H[1] + 60] : M)); if (run && run < 1) batter.position.y += Math.abs(Math.sin(t * 13)) * .18 * s;
      stick.visible = !run; pos.set(...at(H[0] + .5, H[1] + .15, G + 1.2)); stick.position.copy(pos); stick.rotation.set(.5 + w * 1.1, -.9 + w * 3.4, 0, 'YXZ');
      bl.visible = e > th; if (e > ar && hit === 1) { const q = Math.min(1, (e - ar) / 2.6); bl.position.set(...at(H[0] + q * 27, H[1] + q * 21, G + 1.2 + Math.sin(q * Math.PI) * 9 + q * -1)); } else { const q = Math.min(1, (e - th) / (ar - th)); bl.position.set(...at(M[0] + (H[0] - M[0]) * q, M[1] + (H[1] - M[1]) * q, G + 1.7 - q * .5)); if (e > ar + .1) bl.visible = false; }
    },
    dispose() { fans.dispose(); g.traverse(o => o.geometry?.dispose()); tex.forEach(o => o.dispose()); sm.dispose(); fm.dispose(); } };
}
