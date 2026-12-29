// 部員たち:並び方、見た目、動き
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon, INSTRUMENTS, drum } from './parts.js';
import { CENTER, RISER } from './room.js';

const Q = Math.PI / 2, V = (x, y, z) => new T.Vector3(x, y, z);
const CODE = { f: 'flute', c: 'clarinet', s: 'sax', h: 'horn', t: 'trumpet', b: 'trombone', u: 'tuba' };
export const PART = { flute: 'フルート', clarinet: 'クラリネット', sax: 'サックス', horn: 'ホルン', trumpet: 'トランペット', trombone: 'トロンボーン', tuba: 'チューバ', sticks: '打楽器' };
const SEATS = { 24: ['ffccc', 'cssshhh', 'ttttbbuu', '', '', 4], 40: ['ffffc', 'cccccss', 'sshhhhttuu', 'tttttbbbbuuu', '', 6], 55: ['fffff', 'ccccccc', 'ccsssshhhh', 'hhttttttuuuu', 'ttttbbbbbbuuu', 8] };
// 部員の一覧から席を決める
function seats(list) {
  const pick = q => [...q].flatMap(k => list.filter(m => m.inst === k).map(m => [k, m])), wood = pick('fc'), mid = pick('sh'), low = pick('tbu'), rows = [];
  if (wood.length + mid.length + low.length <= 14) rows.push(wood, [...mid, ...low]); else rows.push(wood.slice(0, 6), [...wood.slice(6), ...mid], low);
  const out = [], cap = [5, 8, 10, 12, 13]; for (const r of rows) { let q = r; while (q.length) { const c = cap[Math.min(4, out.length)]; out.push(q.slice(0, c)); q = q.slice(c); } }
  while (out.length < 5) out.push([]); return [...out.slice(0, 5), pick('p')];
}
const RADIUS = [2.5, 3.8, 5.1, 6.4, 7.7], SPAN = .98;
// 髪の色は、髪型ごとに会話のイラストとそろえる(bob, pony, short, long, spiky, twin)
export const HAIR_OF = ['#4b3d38', '#6d4d3f', '#9c7e5c', '#2f3140', '#b57c38', '#8a5661'];
const SURNAME = '青木 石田 上野 大西 風間 北川 久保 小松 坂口 白石 杉本 高瀬 千葉 辻 遠山 中原 西田 野口 浜田 平野 藤井 星野 松永 三浦 村上 森下 矢野 横山 吉岡 和田'.split(' ');
const STYLE = ['bob', 'pony', 'short', 'long', 'spiky', 'twin'];

function faceTexture(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d');
  x.lineCap = 'round'; x.strokeStyle = x.fillStyle = '#33232b';
  for (const s of [-1, 1]) {
    const u = 128 + s * 52;
    x.fillStyle = 'rgba(244,120,110,.42)'; x.beginPath(); x.ellipse(128 + s * 82, 118, 19, 11, 0, 0, 7); x.fill();
    if (kind === 'blink' || kind === 'happy') { x.lineWidth = 9; x.beginPath(); x.arc(u, kind === 'happy' ? 92 : 66, 20, kind === 'happy' ? Math.PI * 1.1 : .2, kind === 'happy' ? Math.PI * 1.9 : Math.PI - .2); x.stroke(); continue; }
    x.fillStyle = '#33232b'; x.beginPath(); x.ellipse(u, 82, 17, kind === 'tired' ? 15 : 26, 0, 0, 7); x.fill();
    x.fillStyle = '#8a5440'; x.beginPath(); x.ellipse(u, 92, 11, kind === 'tired' ? 6 : 11, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(u - 5, kind === 'tired' ? 80 : 71, 7, 0, 7); x.fill();
    x.lineWidth = 7; x.beginPath(); if (kind === 'tired') { x.moveTo(u - 24, 72); x.lineTo(u + 24, 72); } else { x.moveTo(u - 20, 62); x.quadraticCurveTo(u, 50, u + 20, 62); } x.stroke();
    if (kind === 'tired') { x.lineWidth = 5; x.beginPath(); x.moveTo(u + s * 16, 50); x.lineTo(u - s * 14, 40); x.stroke(); }
  }
  x.lineWidth = 6; x.strokeStyle = '#a8443f'; x.beginPath();
  if (kind === 'tired') x.arc(128, 144, 10, Math.PI * 1.15, Math.PI * 1.85); else x.arc(128, 122, 12, .3, Math.PI - .3);
  x.stroke();
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const FACES = {};
const faceMat = k => FACES[k] ||= new T.MeshBasicMaterial({ map: faceTexture(k), transparent: true, polygonOffset: true, polygonOffsetFactor: -1 });

const R = .36, W = '#ffffff';
const GEO = {
  head: () => merge([[ball(R, 22), W], [ball(.07, 8), W, [R * .97, -.03, 0]], [ball(.07, 8), W, [-R * .97, -.03, 0]]]),
  face: () => new T.SphereGeometry(R * 1.012, 16, 12, Math.PI / 2 - .85, 1.7, 1.02, 1.12),
  cap: () => merge([[new T.SphereGeometry(R * 1.1, 22, 12, 0, Math.PI * 2, 0, 1.95), W, [0, .02, -.02], [-.72, 0, 0]], ...[[-.2, .5], [-.07, .14], [.08, -.16], [.21, -.5]].map(([x, r]) => [ball(.13, 10), W, [x, .235, .25 - Math.abs(x) * .35], [.5, 0, r], [.85, 1.05, .5]])]),
  bob: () => merge([[ball(.2, 12), W, [.25, -.15, -.07], [0, 0, 0], [.75, 1.35, 1.15]], [ball(.2, 12), W, [-.25, -.15, -.07], [0, 0, 0], [.75, 1.35, 1.15]], [ball(.3, 12), W, [0, -.12, -.17], [0, 0, 0], [1.1, 1.05, .8]]]),
  long: () => merge([[ball(.3, 14), W, [0, -.28, -.19], [.08, 0, 0], [1.12, 1.6, .62]], [ball(.1, 10), W, [.32, -.18, .06], [0, 0, 0], [.7, 2, .9]], [ball(.1, 10), W, [-.32, -.18, .06], [0, 0, 0], [.7, 2, .9]]]),
  pony: () => merge([[ball(.17, 12), W, [0, .1, -.46], [.5, 0, 0], [.85, 1, 1]], [ball(.15, 12), W, [0, -.16, -.54], [.12, 0, 0], [.8, 1.9, .8]], [ball(.09, 10), W, [.31, -.1, .1], [0, 0, 0], [.6, 1.7, .8]], [ball(.09, 10), W, [-.31, -.1, .1], [0, 0, 0], [.6, 1.7, .8]]]),
  twin: () => merge([-1, 1].flatMap(s => [[ball(.13, 10), W, [s * .4, .03, -.12]], [ball(.13, 10), W, [s * .47, -.24, -.1], [0, 0, s * .15], [.85, 1.9, .85]]])),
  short: () => merge([[ball(.29, 12), W, [0, -.07, -.14], [0, 0, 0], [1.12, .95, .85]]]),
  spiky: () => merge([[-.2, .32, 0, .5], [0, .39, .02, 0], [.2, .32, 0, -.5], [-.12, .3, -.22, .3], [.13, .3, -.22, -.3], [0, .12, -.4, 0]].map(([x, y, z, r]) => [new T.ConeGeometry(.12, .24, 7), W, [x, y, z], [z * 2.4, 0, r]])),
  ribbon: () => merge([[ball(.1, 8), W, [.09, .17, -.42], [0, 0, .4], [1, .65, .5]], [ball(.1, 8), W, [-.09, .17, -.42], [0, 0, -.4], [1, .65, .5]]]),
  torso: () => merge([[new T.LatheGeometry([[0, 0], [.21, 0], [.225, .12], [.2, .3], [.13, .4], [.07, .43]].map(p => new T.Vector2(...p)), 16), W, [0, 0, 0], [0, 0, 0], [1, 1, .82]], [cyl(.075, .08, .1, 10), '#f7d3b8', [0, .43, 0]]]),
  tie: () => merge([[box(.07, .06, .03), W, [0, .36, .125], [-.35, 0, 0]], [box(.065, .2, .025), W, [0, .24, .175], [-.12, 0, 0]]]),
  arm: () => merge([[cyl(.062, .07, .5, 9), W, [0, .25, 0]], [cyl(.05, .055, .5, 9), '#f7d3b8', [0, .7, 0]], [ball(.068, 9), '#f7d3b8', [0, .97, 0]]]),
  legs: () => merge([-1, 1].flatMap(s => [[cyl(.095, .085, .36, 10), W, [s * .11, .02, .17], [Q, 0, 0]], [cyl(.082, .068, .36, 10), W, [s * .11, -.18, .35]], [box(.12, .09, .22), '#4a3029', [s * .11, -.4, .39]]])),
  skirt: () => merge([[new T.LatheGeometry([[.2, .1], [.27, .02], [.33, -.09]].map(p => new T.Vector2(...p)), 16), W, [0, 0, .1], [0, 0, 0], [1, 1, 1.25]], ...[-1, 1].flatMap(s => [[cyl(.07, .062, .3, 10), '#f7d3b8', [s * .11, -.15, .35]], [cyl(.068, .068, .12, 10), '#ffffff', [s * .11, -.31, .35]], [box(.12, .09, .22), '#4a3029', [s * .11, -.4, .39]]])]),
  stand: () => merge([-1, 1].map(s => [cyl(.09, .075, .46, 10), W, [s * .11, -.2, 0]]).concat([-1, 1].map(s => [box(.12, .09, .22), '#4a3029', [s * .11, -.41, .04]]))),
  chair: () => merge([[box(.46, .05, .44), '#e36a4f', [0, .36, 0]], [box(.44, .3, .04), '#e36a4f', [0, .72, -.23]], ...[[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]].map(([x, z]) => [cyl(.018, .018, .36, 6), '#8d93a5', [x, .18, z]]), [cyl(.018, .018, .4, 6), '#8d93a5', [-.18, .55, -.22]], [cyl(.018, .018, .4, 6), '#8d93a5', [.18, .55, -.22]]]),
  music: () => merge([[box(.46, .3, .02), '#3d3a50', [0, .72, 0], [.6, 0, 0]], [box(.38, .24, .02), '#fffdf4', [0, .729, -.013], [.6, 0, 0]], [cyl(.016, .016, .7, 6), '#3d3a50', [0, .36, 0]], [cyl(.02, .16, .06, 8), '#3d3a50', [0, .03, 0]]]),
  sunhat: () => merge([[new T.SphereGeometry(R * 1.46, 18, 9, 0, Math.PI * 2, 0, 1.3), W, [0, .02, -.05], [-.22, 0, 0]], [cyl(R * 1.76, R * 1.82, .035, 22), W, [0, .15, -.06], [-.22, 0, 0]], [cyl(R * 1.43, R * 1.46, .07, 20), '#3f5fa0', [0, .19, -.07], [-.22, 0, 0]]]),
  baton: () => merge([[cyl(.008, .012, .5, 6), '#fffdf4', [0, .25, 0]], [ball(.03, 8), '#b87a48', [0, 0, 0]]]),
};
Object.keys(INSTRUMENTS).forEach(k => GEO['i_' + k] = INSTRUMENTS[k].geo);
['timpani', 'bass', 'snare', 'marimba'].forEach(k => GEO['d_' + k] = () => drum(k));
const cache = {}, geo = k => cache[k] ||= GEO[k]();

// バンドが使う半径(野球場で、応援の生徒と重ならないようにする)
export const depth = list => { const s = seats(list), n = s.slice(0, 5).filter(r => r.length).length; return s[5].length ? RADIUS[Math.max(1, n - 1)] + 1.4 : RADIUS[Math.max(0, n - 1)]; };
export function buildBand(count, roster, park = false) {
  const group = new T.Group(), pools = {}, members = [], zero = new T.Matrix4().makeScale(0, 0, 0);
  const use = (key, node, color = W, mat = toon, g = key) => { const p = pools[key] ||= { list: [], mat, g }; const it = { node, color, show: true }; p.list.push(it); return it; };
  const node = (parent, p = [0, 0, 0]) => { const n = new T.Object3D(); n.position.set(...p); parent?.add(n); return n; };
  const world = node(null);

  function person({ x, z, y = 0, face, inst, i, look, standing }) {
    const root = node(world, [x, y, z]); root.rotation.y = face; if (look.scale) root.scale.setScalar(look.scale);
    const hip = node(root, [0, .46, 0]), head = node(hip, [0, .74, .02]);
    use('torso', hip, look.top); use('tie', hip, look.tie);
    use(standing ? 'stand' : look.skirt ? 'skirt' : 'legs', standing || !look.skirt ? node(root, [0, .46, 0]) : node(root, [0, .46, 0]), look.bottom);
    use('head', head, '#fde0c8'); use('cap', head, look.hair); use(look.style, head, look.hair);
    if (park) use('sunhat', head); if (look.style === 'pony') use('ribbon', head, look.ribbon || '#e8503a');
    const faces = {}; for (const k of ['open', 'blink', 'tired', 'happy']) faces[k] = use('face_' + k, head, W, faceMat(k), 'face');
    const arms = [1, -1].map(s => { const n = node(hip, [s * .2, .33, .02]); use('arm', n, look.top); return n; });
    const tool = node(hip, [0, .62, .37]); if (inst) use('i_' + inst, tool);
    if (!standing && !park) use('chair', node(root));
    const m = { root, hip, head, arms, tool, faces, inst, look, i, part: PART[inst], seed: (i * 7919 % 97) / 97, play: 1, name: look.name, face };
    members.push(m); return m;
  }

  const toC = (x, z) => Math.atan2(CENTER[0] - x, CENTER[1] - z);
  const few = !!roster, spec = few ? seats(roster) : SEATS[count]; let i = 0, hero = null;
  const lookOf = n => ({ hair: HAIR_OF[(n * 7 + (n >> 2)) % 6], style: STYLE[(n * 7 + (n >> 2)) % 6], skirt: ![2, 4].includes((n * 7 + (n >> 2)) % 6), top: '#fffaf2', bottom: '#38436b', tie: ['#e8503a', '#3d8fc9', '#58a55c'][n % 3], name: SURNAME[n % 30] + 'さん' });
  const lookFor = m => ({ hair: HAIR_OF[m.style], style: STYLE[m.style], skirt: ![2, 4].includes(m.style), top: '#fffaf2', bottom: '#38436b', tie: { 1: '#58a55c', 2: '#e8503a', 3: '#3d8fc9' }[m.grade], name: m.name });
  spec.slice(0, 5).forEach((row, r) => [...row].forEach((seat, k) => {
    const [ch, who] = few ? seat : [seat, null], id = who ? who.id : i;
    const n = row.length, rad = RADIUS[r], sp = Math.min(SPAN, (n - 1) * 1.32 / rad / 2), th = Math.PI * 1.25 + sp - (n > 1 ? k * 2 * sp / (n - 1) : 0);
    const x = CENTER[0] + Math.cos(th) * rad, z = CENTER[1] + Math.sin(th) * rad, inst = CODE[ch]; let look = who ? lookFor(who) : lookOf(id);
    const isHero = who ? who.hero : !hero && inst === 'trumpet'; if (isHero) look = { ...look, hair: '#b5623a', style: 'pony', skirt: true, tie: '#e8503a', ribbon: '#ffd34d', name: '水野 ひなた', id: 'hinata' };
    const m = person({ x, z, y: RISER(rad), face: toC(x, z), inst, i: i++, look }); m.data = who; if (isHero) hero = m;
    const s = node(world, [x + Math.sin(m.face) * .82, RISER(rad - .82), z + Math.cos(m.face) * .82]); s.rotation.y = m.face; if (!park) use('music', s);
  }));
  const pr = few ? RADIUS[Math.max(1, spec.slice(0, 5).filter(r => r.length).length - 1)] + 1.4 : count === 24 ? 6.7 : count === 40 ? 8 : 9.1, pn = few ? spec[5].length : spec[5], kit = few ? ['snare', 'bass', 'timpani', 'marimba', 'snare', 'timpani', 'marimba', 'bass'] : ['timpani', 'timpani', 'snare', 'bass', 'marimba', 'timpani', 'snare', 'bass'];
  for (let k = 0; k < pn; k++) {
    const sp = Math.min(.62, (pn - 1) * 1.45 / pr / 2), th = Math.PI * 1.25 + sp - (pn > 1 ? k * 2 * sp / (pn - 1) : 0), x = CENTER[0] + Math.cos(th) * pr, z = CENTER[1] + Math.sin(th) * pr;
    person({ x, z, y: RISER(pr - .5), face: toC(x, z), inst: 'sticks', i: i++, look: { ...(few ? lookFor(spec[5][k][1]) : lookOf(i)), skirt: false }, standing: true }).data = few ? spec[5][k][1] : null;
    const d = node(world, [x + Math.sin(toC(x, z)) * .74, RISER(pr - .74), z + Math.cos(toC(x, z)) * .74]); d.rotation.y = toC(x, z) + (kit[k] === 'bass' ? .4 : 0); d.scale.setScalar(.85); use('d_' + kit[k % 8], d);
  }
  // 弱小のうちは、使われていない椅子がならぶ
  if (few && !park && roster.length < 13) for (const a of [-.62, -.44, .44, .62]) { const th = Math.PI * 1.25 + a, r = pr, x = CENTER[0] + Math.cos(th) * r, z = CENTER[1] + Math.sin(th) * r, n = node(world, [x, 0, z]); n.rotation.y = toC(x, z) + a; use('chair', n); }
  // 顧問
  const teacher = person({ x: CENTER[0], z: CENTER[1], y: .24, face: -Math.PI * .75, inst: null, i: 99, standing: true, look: { hair: '#33303d', style: 'short', top: '#4b6b8a', bottom: '#4a4050', tie: '#f0b429', scale: 1.22, name: '桐島先生', id: 'teacher' } });
  teacher.part = '顧問'; teacher.baton = node(teacher.hip); use('baton', teacher.baton);
  { const s = node(world, [CENTER[0] - .62, 0, CENTER[1] - .62]); s.rotation.y = -Math.PI * .75; s.scale.setScalar(1.15); if (!park) use('music', s); }

  for (const [k, p] of Object.entries(pools)) {
    const m = p.mesh = new T.InstancedMesh(geo(p.g), p.mat, p.list.length); m.frustumCulled = false;
    m.castShadow = p.mat === toon; m.receiveShadow = false;
    p.list.forEach((it, n) => m.setColorAt(n, new T.Color(it.color))); group.add(m);
  }

  const up = V(0, 1, 0), a = V(), b = V(), rq = new T.Quaternion(), pq = new T.Quaternion(), e = new T.Euler();
  const lerp = (x, y, t) => x + (y - x) * t;
  function reach(arm, target) { a.copy(target).sub(arm.position); const l = a.length(); arm.quaternion.setFromUnitVectors(up, a.multiplyScalar(1 / l)); arm.scale.set(1, l, 1); }

  // mode: ensemble(合奏) tone(基礎) part(パート練習) sing(歌う) rest(休み) idle
  function update(t, dt, { mode, tired, mood, still, focus }) {
    const k = still ? 0 : 1, beat = t * Math.PI * 2 * 1.6;
    for (const m of members) {
      const isT = m === teacher, s = m.seed, tr = m.data ? m.data.tired : tired, md = m.data ? m.data.mood : mood, gloomy = md < 28;
      const on = mode === 'ensemble' || mode === 'tone' || (mode === 'part' && (!focus || m.inst === CODE[focus] || m.inst === 'sticks' && focus === 'p')) || (mode === 'idle' && s < .55);
      m.play = lerp(m.play, on ? 1 : 0, Math.min(1, dt * 5));
      const slump = tr > 60 || gloomy ? .16 + s * .12 : 0, off = s * 1.1;
      let sx = 0, sz = 0, hop = 0, hx = 0, hy = 0;
      if (mode === 'ensemble') { sx = Math.sin(beat / 2 + off) * .06; sz = Math.sin(beat / 4 + off) * .07; }
      else if (mode === 'tone') sx = Math.sin(t * 1.5) * .045;
      else if (mode === 'sing') { sz = Math.sin(t * 2.4 + off * .5) * .1; hx = -.12; }
      else if (mode === 'part') { if (on) sx = Math.sin(beat / 2 + off) * .07; else hy = Math.sin(t * .6 + s * 9) * .35; }
      else if (mode === 'rest') { hy = (m.i % 2 ? .75 : -.75) + Math.sin(t + s * 9) * .15; hop = Math.max(0, Math.sin(t * 3 + s * 30)) * (s > .65 ? .09 : .015); }
      else { sx = Math.sin(t * 1.6 + s * 6) * .02; hy = on ? 0 : Math.sin(t * .5 + s * 12) * .5; }
      m.hip.rotation.set(sx * k + slump, 0, sz * k); m.hip.position.y = .46 + hop * k;
      m.head.rotation.set((hx + slump * 1.5 + (m.play < .5 && !isT ? .05 : 0)), hy * k, sz * .5 * k);
      const blink = ((t * .31 + s * 5) % 1) < .035, f = tr > 60 || gloomy ? 'tired' : mode === 'rest' || (md > 75 && m.play < .5) ? 'happy' : blink ? 'blink' : 'open';
      for (const q in m.faces) m.faces[q].show = q === f;
      if (isT) {
        const go = mode === 'ensemble' || mode === 'tone' || mode === 'sing' ? 1 : .12, w = beat / 2 * (mode === 'tone' ? .5 : 1);
        b.set(-.38 - Math.sin(w) * .2 * go * k, .42 + Math.abs(Math.cos(w)) * .3 * go * k, .42); reach(m.arms[1], b);
        m.baton.position.copy(b); m.baton.rotation.set(1 - Math.cos(w) * .4 * k, 0, .3);
        b.set(.38 + Math.sin(w) * .16 * go * k, lerp(.05, .4 + Math.abs(Math.cos(w)) * .22 * k, go), .3); reach(m.arms[0], b);
        continue;
      }
      const I = INSTRUMENTS[m.inst], [rp, rr] = I.rest, p = m.play;
      m.tool.position.set(rp[0] * (1 - p), .62 + rp[1] * (1 - p), .37 + rp[2] * (1 - p));
      rq.setFromEuler(e.set(...rr)); m.tool.quaternion.copy(pq.identity()).slerp(rq, 1 - p);
      if (m.inst === 'sticks') m.tool.rotation.x += Math.sin(beat + off) * .18 * p * k;
      I.hands.forEach((h, n) => reach(m.arms[n], b.set(...h).applyQuaternion(m.tool.quaternion).add(m.tool.position)));
    }
    world.updateMatrixWorld(true);
    for (const p of Object.values(pools)) { p.list.forEach((it, n) => p.mesh.setMatrixAt(n, it.show ? it.node.matrixWorld : zero)); p.mesh.instanceMatrix.needsUpdate = true; }
  }
  return { group, members, hero, teacher, update, dispose() { Object.values(pools).forEach(p => p.mesh.dispose()); } };
}
