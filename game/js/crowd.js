// お客さん:丸い頭と小さな体の人たち。年齢、髪型、服、持ち物を一人ずつ変えて、同じ形をまとめて描く
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball } from './parts.js';

const W = '#ffffff', INK = '#3a2830', Q = Math.PI / 2;
export const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const HAIR = ['#3a2a2a', '#5b3a2b', '#7a4a2e', '#2d2b3d', '#93603a', '#4a3040', '#6b4a3a'], GREY = ['#d9d6d0', '#b9b5b0', '#9d9aa4', '#ece9e2', '#77717c'];
const TOPS = ['#d9705f', '#5a8fb8', '#e0b04c', '#7fae6e', '#9a78b0', '#efe3cc', '#57688a', '#e596a6', '#6fb8b0', '#f0a05a'], CALM = ['#a88a8a', '#8a9aa8', '#b8a888', '#8f9f88', '#a898b0', '#d9cdb8', '#7a8296'], SKIN = ['#fbdcc4', '#f4cdb0', '#fde4d2', '#eec2a2'];
const cap = (r = 0, a = 1.75) => [new T.SphereGeometry(.335, 9, 5, 0, 7, 0, a), W, [0, 1.35, .03], [.62 + r, 0, 0]];
const lathe = p => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 7), oct = (r, d = 1) => new T.OctahedronGeometry(r, d);
const BODY = [[0, 0], [.22, 0], [.265, .1], [.17, .43], [.07, .5]];
const GEO = {
  // 体。前(-z)へ手を出している
  sit: () => merge([[lathe(BODY), W, [0, .5, 0]], ...[-1, 1].flatMap(s => [[new T.CylinderGeometry(.07, .085, .44, 5, 1, true), W, [s * .2, .8, -.19], [-1.05, 0, -s * .5]], [new T.CylinderGeometry(.085, .075, .34, 4, 1, true), '#59607a', [s * .1, .5, -.2], [Q, 0, 0]], [new T.CylinderGeometry(.07, .06, .34, 4, 1, true), '#59607a', [s * .1, .33, -.36]], [oct(.085, 0), '#4a3029', [s * .1, .14, -.4], [0, 0, 0], [.8, .6, 1.4]]])]),
  floor: () => merge([[lathe(BODY), W, [0, .5, 0]], ...[-1, 1].flatMap(s => [[new T.CylinderGeometry(.07, .085, .44, 5, 1, true), W, [s * .2, .76, -.2], [-.8, 0, -s * .3]], [new T.CylinderGeometry(.085, .075, .36, 4, 1, true), '#59607a', [s * .11, .68, -.26], [-.9, 0, 0]], [oct(.085, 0), '#4a3029', [s * .11, .56, -.44], [0, 0, 0], [.8, .6, 1.4]]])]),
  stand: () => merge([[lathe(BODY), W, [0, .5, 0]], ...[-1, 1].flatMap(s => [[new T.CylinderGeometry(.07, .085, .44, 5, 1, true), W, [s * .25, .72, -.05], [-.25, 0, -s * .2]], [new T.CylinderGeometry(.09, .075, .46, 4, 1, true), '#59607a', [s * .1, .27, 0]], [oct(.09, 0), '#4a3029', [s * .1, .06, -.05], [0, 0, 0], [.8, .6, 1.4]]])]),
  // 頭:目、ほお、口、耳、手
  head: () => merge([[new T.SphereGeometry(.3, 9, 6), W, [0, 1.3, -.03], [0, 0, 0], [1.1, .97, 1.02]], ...[-1, 1].flatMap(s => [[oct(.056), INK, [s * .115, 1.315, -.3], [0, 0, 0], [1, 1.3, .45]], [oct(.07, 0), '#f29a94', [s * .2, 1.225, -.262], [0, -s * .6, 0], [1, .6, .25]], [oct(.065, 0), W, [s * .325, 1.28, -.03]]]), [oct(.045, 0), '#b9545a', [0, 1.2, -.325], [0, 0, 0], [1.25, .6, .4]]]),
  hands: () => merge([-1, 1].map(s => [oct(.09, 0), W, [s * .09, .93, -.4]])),
  handsS: () => merge([-1, 1].map(s => [oct(.09, 0), W, [s * .3, .52, -.1]])),
  short: () => merge([cap()]),
  bob: () => merge([cap(), [new T.SphereGeometry(.3, 7, 5), W, [0, 1.2, .1], [0, 0, 0], [1.16, .95, .8]]]),
  bun: () => merge([cap(), [ball(.15, 8), W, [0, 1.6, .16]]]),
  thin: () => merge([cap(.75, 1.25), ...[-1, 1].map(s => [ball(.1, 6), W, [s * .27, 1.33, .02], [0, 0, 0], [.6, 1, 1.2]])]),
  tail: () => merge([cap(), [ball(.13, 8), W, [0, 1.42, .34]], [ball(.11, 8), W, [0, 1.2, .4], [0, 0, 0], [.8, 1.8, .8]]]),
  twin: () => merge([cap(), ...[-1, 1].flatMap(s => [[ball(.12, 8), W, [s * .34, 1.3, .08]], [ball(.1, 8), W, [s * .38, 1.1, .08], [0, 0, 0], [.8, 1.7, .8]]])]),
  // かぶるもの
  knit: () => merge([[new T.SphereGeometry(.345, 10, 6, 0, 7, 0, 1.5), W, [0, 1.36, 0], [.25, 0, 0]], [ball(.08, 6), '#fffaf2', [0, 1.72, .08]], [new T.TorusGeometry(.33, .05, 5, 12), '#fffaf2', [0, 1.4, 0], [Q + .25, 0, 0]]]),
  kcap: () => merge([[new T.SphereGeometry(.34, 10, 6, 0, 7, 0, 1.45), W, [0, 1.36, 0], [.2, 0, 0]], [cyl(.2, .2, .03, 10, 1, false), W, [0, 1.43, -.3], [.2, 0, 0], [1, 1, .8]]]),
  straw: () => merge([[new T.SphereGeometry(.34, 10, 6, 0, 7, 0, 1.4), W, [0, 1.38, 0], [.2, 0, 0]], [cyl(.52, .54, .03, 14), W, [0, 1.45, -.02], [.2, 0, 0]], [cyl(.345, .35, .07, 12), '#c96a5a', [0, 1.5, -.01], [.2, 0, 0]]]),
  towel: () => merge([[new T.SphereGeometry(.345, 10, 6, 0, 7, 0, 1.3), W, [0, 1.37, 0], [.15, 0, 0]]]),
  // 持ち物と小物
  mega: () => merge([[cyl(.19, .05, .36, 8), W, [0, 1.22, -.5], [-Q, 0, 0]]]),
  fan: () => merge([[cyl(.2, .2, .02, 12), W, [.3, 1.06, -.42], [Q - .3, 0, .2]], [cyl(.015, .015, .26, 4), '#e2c9a0', [.26, .86, -.4], [-.3, 0, .2]]]),
  flag: () => merge([[cyl(.012, .012, .5, 4), '#fffaf2', [.28, 1.1, -.38]], [box(.26, .17, .012), W, [.41, 1.25, -.38]]]),
  scarf: () => merge([[new T.TorusGeometry(.17, .07, 5, 10), W, [0, 1.03, -.02], [Q, 0, 0]], [box(.11, .26, .05), W, [.1, .88, -.2], [.1, 0, .1]]]),
  specs: () => merge([...[-1, 1].map(s => [new T.TorusGeometry(.075, .011, 3, 8), '#6b5a5a', [s * .115, 1.315, -.325]]), [box(.07, .012, .012), '#6b5a5a', [0, 1.32, -.335]]]),
};
// who:お客さんの集まり方 i:席の番号。一人ぶんの見た目を決める
export function guest(i, who = 'town', o = {}) {
  const a = rnd(i, 1), mix = { town: [.2, .15, .1], senior: [.84, .04, 0], school: [0, 0, .94], rival: [.06, .05, .6], home: [.13, .16, .18], kids: [0, .9, 0], fest: [.14, .22, .16], cheer: [.04, .06, .78] }[who] || [.2, .15, .1];
  const kind = a < mix[0] ? 'old' : a < mix[0] + mix[1] ? 'kid' : a < mix[0] + mix[1] + mix[2] ? 'student' : 'adult', girl = rnd(i, 9) < .55, p = (l, k) => l[rnd(i, k) * l.length | 0];
  const g = { kind, s: kind === 'kid' ? .7 + rnd(i, 3) * .1 : kind === 'old' ? .92 : kind === 'student' ? .93 + rnd(i, 3) * .06 : .98 + rnd(i, 3) * .08, skin: p(SKIN, 5), hair: kind === 'old' ? p(GREY, 2) : p(HAIR, 2),
    style: kind === 'old' ? (girl ? p(['bun', 'bob', 'short'], 6) : p(['thin', 'thin', 'short'], 6)) : girl ? p(kind === 'kid' ? ['twin', 'tail', 'bob', 'bun'] : ['bob', 'tail', 'bob', 'bun', 'short'], 6) : 'short',
    top: kind === 'old' ? p(CALM, 4) : kind === 'student' ? (who === 'rival' ? ['#38436b', '#6b3848', '#3f5f50', '#4a4658'][rnd(i >> 4, 8) * 4 | 0] : who === 'cheer' ? '#fffaf2' : rnd(i, 4) < .5 ? '#fffaf2' : '#38436b') : p(TOPS, 4) };
  if (kind === 'old' && rnd(i, 7) < .3) g.specs = 1; else if (kind === 'adult' && rnd(i, 7) < .1) g.specs = 1;
  if (who === 'kids' && kind === 'kid') g.hat = ['kcap', i % 2 ? '#e8503a' : '#fffaf2'];
  if (o.cold) { if (rnd(i, 11) < .45) g.hat = ['knit', p(TOPS, 12)]; if (rnd(i, 13) < .6) g.prop = ['scarf', p(TOPS, 14)]; if (kind !== 'student') g.top = p(['#8a5a4a', '#57688a', '#6b7a5a', '#a04a4a', '#c9b89a', '#4a4658', '#b87a8a'], 4); }
  if (o.summer) { if (rnd(i, 11) < .3) g.prop = ['fan', p(['#e8503a', '#3d8fc9', '#fffaf2', '#f0b429'], 12)]; if (kind !== 'student' && rnd(i, 13) < .5) g.top = p(['#3f5fa0', '#7d4a8a', '#c9505a', '#2f6b6b', '#e8dcc8', '#d98a3a'], 4); if (kind === 'kid' && rnd(i, 15) < .3) g.hat = ['straw', '#f1dfae']; }
  if (who === 'cheer') { if (rnd(i, 11) < .62) g.prop = ['mega', '#ffd23f']; g.hat = rnd(i, 13) < .3 ? ['towel', '#f2f4f7'] : rnd(i, 13) < .55 ? ['kcap', '#2c4a86'] : rnd(i, 13) < .68 ? ['straw', '#f1dfae'] : null; }
  if (o.flag && kind === 'kid' && rnd(i, 17) < .5) g.prop = ['flag', p(['#e8503a', '#3d8fc9', '#f0b429'], 12)];
  return g;
}
// list: { x, y, z, r(向き), pose('sit' 'floor' 'stand'), ...guest() } の一覧。G個の組に分け、組ごとに動かせる
export function buildCrowd(list, mat, G = 2) {
  const groups = [...Array(G)].map(() => new T.Group()), kill = [], D = new T.Object3D(), C = new T.Color();
  list.forEach((p, n) => p.g = p.g ?? n % G);
  for (let g = 0; g < G; g++) {
    const mine = list.filter(p => p.g === g), parts = {}; const put = (k, p, col) => (parts[k] ||= []).push([p, col]);
    for (const p of mine) { const pose = p.pose || 'sit'; put(pose, p, p.top); put('head', p, p.skin); put(pose === 'stand' && !p.prop ? 'handsS' : 'hands', p, p.skin); if (!p.hat || p.hat[0] === 'straw') put(p.style, p, p.hair); else if (p.style !== 'short' && p.style !== 'thin') put('bob', p, p.hair); if (p.hat) put(p.hat[0], p, p.hat[1]); if (p.prop) put(p.prop[0], p, p.prop[1]); if (p.specs) put('specs', p, W); }
    for (const [k, l] of Object.entries(parts)) {
      const geo = GEO[k](), m = new T.InstancedMesh(geo, mat, l.length);
      l.forEach(([p, col], n) => { const s = p.s || 1; D.position.set(p.x, p.y + ((p.pose || 'sit') === 'sit' ? .46 * (1 - s) : 0), p.z); D.rotation.set(0, p.r || 0, 0); D.scale.setScalar(s); D.updateMatrix(); m.setMatrixAt(n, D.matrix); m.setColorAt(n, C.set(col)); });
      m.frustumCulled = false; m.castShadow = !!list.shadow; m.receiveShadow = true; kill.push(geo, m); groups[g].add(m);
    }
  }
  return { groups, dispose() { kill.forEach(e => e.dispose()); } };
}
