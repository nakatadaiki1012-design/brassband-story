// 部員たち:並び方、見た目、動き
import { hairOf, faceOf } from './portrait.js';
import * as T from '../vendor/three.module.min.js';
import { merge, box, cyl, ball, toon, INSTRUMENTS, drum } from './parts.js';
import { CENTER, RISER } from './room.js';
import { ROOMS } from './stage.js';

const Q = Math.PI / 2, V = (x, y, z) => new T.Vector3(x, y, z);
const CODE = { f: 'flute', c: 'clarinet', s: 'sax', h: 'horn', t: 'trumpet', b: 'trombone', u: 'tuba', o: 'oboe', g: 'bassoon', e: 'euph', k: 'cbass' };
export const PART = { flute: 'フルート', clarinet: 'クラリネット', sax: 'サックス', horn: 'ホルン', trumpet: 'トランペット', trombone: 'トロンボーン', tuba: 'チューバ', oboe: 'オーボエ', bassoon: 'ファゴット', euph: 'ユーフォニアム', cbass: 'コントラバス', sticks: '打楽器' };
const SEATS = { 24: ['ffocc', 'cssshhh', 'ttttbbeu', '', '', 4], 40: ['ffffo', 'ccccgss', 'sshhhhttte', 'tttbbbbeuuuk', '', 6], 55: ['ffffo', 'ccccccc', 'cogsssshhh', 'hhtttttteeuu', 'ttbbbbbbeuukk', 8] };
// 部員の一覧から席を決める
function seats(list) {
  const pick = q => [...q].flatMap(k => list.filter(m => m.inst === k).map(m => [k, m])), wood = pick('foc'), mid = pick('hsg'), low = pick('tbeuk'), rows = [];
  if (wood.length + mid.length + low.length <= 14) rows.push(wood, [...mid, ...low]); else rows.push(wood.slice(0, 6), [...wood.slice(6), ...mid], low);
  const big = wood.length + mid.length + low.length > 48, out = [], cap = big ? [6, 9, 11, 14, 17, 7] : [5, 8, 10, 12, 13]; /* 大所帯は少しつめて座り、あふれた人は打楽器の横(6列目)へ */ for (const r of rows) { let q = r; while (q.length) { const c = cap[Math.min(cap.length - 1, out.length)]; out.push(q.slice(0, c)); q = q.slice(c); } }
  while (out.length < 5) out.push([]); return [...out.slice(0, 5), pick('p'), big ? out.slice(5).flat().slice(0, 7) : []];
}
const RADIUS = [2.5, 3.8, 5.1, 6.4, 7.7], SPAN = .98;
const SURNAME = '青木 石田 上野 大西 風間 北川 久保 小松 坂口 白石 杉本 高瀬 千葉 辻 遠山 中原 西田 野口 浜田 平野 藤井 星野 松永 三浦 村上 森下 矢野 横山 吉岡 和田'.split(' ');
const STYLE = ['bob', 'pony', 'short', 'long', 'spiky', 'twin'];
// 髪型ごとの部品。2人目(bob2など)は形を少し変えて、同じ髪型に見えないようにする
const HAIRSET = { bob: ['bob'], bob2: ['bob', 'ahoge'], pony: ['pony', 'ribbon'], pony2: ['sidetail'], short: ['short'], short2: ['short', 'fluff'], long: ['long'], long2: ['long', 'braid'], spiky: ['spiky'], spiky2: ['mash'], twin: ['twin'], twin2: ['odango'] };
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// 顔。目の形は3種類あり、人によってちがう
function faceTexture(kind, v) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192; const x = c.getContext('2d'), INK = '#33232b';
  x.translate(0, 7); /* 目鼻を少し下げて、おでこを広く見せる(幼い顔つき) */ x.lineCap = 'round'; x.strokeStyle = x.fillStyle = INK; const sad = kind === 'sad'; /* sad:元気がない顔(下がったまゆ、への字の口、なみだ) */
  for (const s of [-1, 1]) {
    const u = 128 + s * 55, y = 86;
    { const bl = x.createRadialGradient(128 + s * 90, 126, 2, 128 + s * 90, 126, 26); bl.addColorStop(0, 'rgba(255,128,138,.62)'); bl.addColorStop(.6, 'rgba(255,140,150,.4)'); bl.addColorStop(1, 'rgba(255,150,160,0)'); x.fillStyle = bl; x.beginPath(); x.ellipse(128 + s * 90, 126, 27, 19, 0, 0, 7); x.fill(); } x.fillStyle = INK;
    if (kind === 'blink' || kind === 'happy') { x.lineWidth = 10; x.beginPath(); x.arc(u, kind === 'happy' ? 100 : 70, 21, kind === 'happy' ? Math.PI * 1.12 : .25, kind === 'happy' ? Math.PI * 1.88 : Math.PI - .25); x.stroke(); continue; }
    const t = kind === 'tired', w = [19, 16, 18][v], h = t ? 14 : [27, 17, 24][v];
    x.beginPath(); x.ellipse(u, y, w, h, 0, 0, 7); x.fill();
    if (v === 2 && !t) { x.fillStyle = '#8a5440'; x.beginPath(); x.ellipse(u, y + 9, 11.5, 11.5, 0, 0, 7); x.fill(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(u - 6, y - (t ? 3 : h * .42), v === 1 ? 6 : 8.5, 0, 7); x.fill(); if (!t) { x.beginPath(); x.arc(u + 7, y + h * .42, v === 1 ? 3 : 4, 0, 7); x.fill(); }
    x.lineWidth = 7; x.beginPath(); if (t) { x.moveTo(u - 24, y - 11); x.lineTo(u + 24, y - 11); } else if (v === 2) { x.moveTo(u - 20, y - 20); x.quadraticCurveTo(u, y - 32, u + 20, y - 20); x.moveTo(u + s * 19, y - 21); x.lineTo(u + s * 29, y - 30); } else if (v === 1) { x.moveTo(u + s * 9, y - 15); x.lineTo(u + s * 19, y - 21); } x.stroke();
    x.lineWidth = 5; x.beginPath(); if (t || sad) { x.moveTo(u + s * 19, sad ? 56 : 50); x.lineTo(u - s * 14, sad ? 36 : 40); } else { x.moveTo(u - 14, 46 - v * 2); x.quadraticCurveTo(u, 40 - v * 2, u + 14, 46 - v * 2); } x.globalAlpha = t || sad ? 1 : .55; x.stroke(); x.globalAlpha = 1;
  }
  if (sad) { x.fillStyle = '#5fb0f0'; x.beginPath(); x.ellipse(196, 126, 9, 15, 0, 0, 7); x.fill(); }
  x.lineWidth = 6; x.strokeStyle = '#a8443f'; x.fillStyle = '#c9505a'; x.beginPath();
  if (kind === 'tired' || sad) { x.arc(128, 150, 10, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); }
  else if (kind === 'happy') { x.moveTo(110, 124); x.quadraticCurveTo(128, 130, 146, 124); x.quadraticCurveTo(142, 152, 128, 152); x.quadraticCurveTo(114, 152, 110, 124); x.fill(); }
  else if (v === 1) { x.moveTo(114, 128); x.quadraticCurveTo(121, 140, 128, 129); x.quadraticCurveTo(135, 140, 142, 128); x.stroke(); }
  else { x.arc(128, 124, 13, .3, Math.PI - .3); x.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const FACES = {};
const faceMat = (k, v) => FACES[k + v] ||= new T.MeshBasicMaterial({ map: faceTexture(k, v), transparent: true, polygonOffset: true, polygonOffsetFactor: -1 });

const R = .36, W = '#ffffff', SKIN = '#fbd5bb', SHOE = '#5c3f35';
const GEO = {
  drop: () => merge([[ball(.075, 10), W, [0, 0, 0], [0, 0, 0], [1, 1.15, 1]], [new T.ConeGeometry(.062, .13, 10), W, [0, .1, 0]]]),
  spark: () => merge([[new T.OctahedronGeometry(.11), W]]),
  head: () => merge([[ball(R, 22), W], [ball(.07, 8), W, [R * .97, -.03, 0]], [ball(.07, 8), W, [-R * .97, -.03, 0]]]),
  face: () => new T.SphereGeometry(R * 1.012, 12, 8, Math.PI / 2 - .85, 1.7, 1.07, 1.12),
  cap: () => merge([[new T.SphereGeometry(R * 1.1, 22, 12, 0, Math.PI * 2, 0, 1.95), W, [0, .02, -.02], [-.72, 0, 0]], ...[[-.2, .5], [-.07, .14], [.08, -.16], [.21, -.5]].map(([x, r]) => [ball(.13, 10), W, [x, .235, .25 - Math.abs(x) * .35], [.5, 0, r], [.85, 1.05, .5]])]),
  bob: () => merge([[ball(.2, 12), W, [.25, -.15, -.07], [0, 0, 0], [.75, 1.35, 1.15]], [ball(.2, 12), W, [-.25, -.15, -.07], [0, 0, 0], [.75, 1.35, 1.15]], [ball(.3, 12), W, [0, -.12, -.17], [0, 0, 0], [1.1, 1.05, .8]]]),
  long: () => merge([[ball(.3, 14), W, [0, -.28, -.19], [.08, 0, 0], [1.12, 1.6, .62]], [ball(.1, 10), W, [.32, -.18, .06], [0, 0, 0], [.7, 2, .9]], [ball(.1, 10), W, [-.32, -.18, .06], [0, 0, 0], [.7, 2, .9]]]),
  pony: () => merge([[ball(.17, 12), W, [0, .1, -.46], [.5, 0, 0], [.85, 1, 1]], [ball(.15, 12), W, [0, -.16, -.54], [.12, 0, 0], [.8, 1.9, .8]], [ball(.09, 10), W, [.31, -.1, .1], [0, 0, 0], [.6, 1.7, .8]], [ball(.09, 10), W, [-.31, -.1, .1], [0, 0, 0], [.6, 1.7, .8]]]),
  twin: () => merge([-1, 1].flatMap(s => [[ball(.13, 10), W, [s * .4, .03, -.12]], [ball(.13, 10), W, [s * .47, -.24, -.1], [0, 0, s * .15], [.85, 1.9, .85]]])),
  short: () => merge([[ball(.29, 12), W, [0, -.07, -.14], [0, 0, 0], [1.12, .95, .85]]]),
  spiky: () => merge([[-.2, .32, 0, .5], [0, .39, .02, 0], [.2, .32, 0, -.5], [-.12, .3, -.22, .3], [.13, .3, -.22, -.3], [0, .12, -.4, 0]].map(([x, y, z, r]) => [new T.ConeGeometry(.12, .24, 7), W, [x, y, z], [z * 2.4, 0, r]])),
  ahoge: () => merge([[new T.ConeGeometry(.05, .22, 6), W, [.03, .43, .04], [.2, 0, -.6]], [box(.11, .04, .03), '#ffd34d', [.22, .19, .3], [0, .55, .5]]]),
  sidetail: () => merge([[ball(.16, 12), W, [.4, .02, -.1], [0, 0, -.3], [.85, 1, .85]], [ball(.14, 12), W, [.5, -.28, -.1], [0, 0, -.22], [.75, 1.9, .75]], [ball(.09, 10), W, [-.31, -.1, .1], [0, 0, 0], [.6, 1.7, .8]], [ball(.07, 8), '#f59ab5', [.36, .1, -.06]]]),
  fluff: () => merge([[-.2, .27, .08], [0, .34, .12], [.2, .27, .08], [-.12, .32, -.14], [.13, .32, -.14]].map(([x, y, z]) => [ball(.15, 9), W, [x, y, z], [0, 0, 0], [1, .8, 1]])),
  braid: () => merge([-1, 1].flatMap(s => [[ball(.09, 9), W, [s * .3, -.4, .14]], [ball(.08, 9), W, [s * .31, -.54, .16]], [ball(.045, 7), '#e8503a', [s * .31, -.63, .17]]])),
  mash: () => merge([[-.2, .26, .1, .17], [.02, .33, .14, .19], [.22, .27, .08, .16], [-.1, .33, -.12, .18], [.14, .33, -.14, .17], [0, .14, -.36, .2]].map(([x, y, z, r]) => [ball(r, 9), W, [x, y, z], [0, 0, 0], [1.1, .75, 1]])),
  odango: () => merge([-1, 1].flatMap(s => [[ball(.16, 12), W, [s * .27, .34, -.08]], [ball(.09, 10), W, [s * .31, -.1, .1], [0, 0, 0], [.6, 1.7, .8]]])),
  collar: () => merge([-1, 1].map(s => [ball(.1, 8), W, [s * .08, .405, .08], [.5, 0, -s * .55], [1.15, .4, .95]])),
  glasses: () => merge([...[-1, 1].map(s => [new T.TorusGeometry(.086, .014, 5, 14), W, [s * .128, -.012, .346], [0, s * .36, 0]]), [box(.08, .014, .014), W, [0, -.005, .372]]]),
  pin: () => merge([[box(.12, .04, .03), W, [-.2, .2, .31], [0, -.55, -.5]], [box(.12, .04, .03), W, [-.25, .13, .29], [0, -.6, -.5]]]),
  hband: () => merge([[new T.TorusGeometry(.392, .03, 6, 20, Math.PI), W, [0, .02, .04], [-.2, 0, 0]]]),
  ribbon: () => merge([[ball(.1, 8), W, [.09, .17, -.42], [0, 0, .4], [1, .65, .5]], [ball(.1, 8), W, [-.09, .17, -.42], [0, 0, -.4], [1, .65, .5]]]),
  torso: () => merge([[new T.LatheGeometry([[0, -.02], [.17, -.02], [.255, .03], [.29, .13], [.262, .27], [.18, .38], [.075, .44]].map(p => new T.Vector2(...p)), 16), W, [0, 0, 0], [0, 0, 0], [1, 1, .86]], [cyl(.075, .08, .1, 10), SKIN, [0, .43, 0]]]),
  tie: () => merge([[ball(.046, 8), W, [0, .352, .178]], ...[-1, 1].map(s => [ball(.06, 8), W, [s * .072, .358, .168], [0, 0, s * .35], [1.05, .72, .5]]), [ball(.05, 8), W, [0, .262, .222], [-.3, 0, 0], [.72, 1.5, .42]]]), /* 小さなリボンと、短いタイ */
  arm: () => merge([[cyl(.076, .096, .56, 9), W, [0, .28, 0]], [ball(.096, 9), W, [0, .02, 0]], [cyl(.062, .07, .4, 9), SKIN, [0, .74, 0]], [ball(.112, 10), SKIN, [0, .95, 0], [0, 0, 0], [1, .88, 1]]]),
  legs: () => merge([-1, 1].flatMap(s => [[cyl(.108, .098, .36, 10), W, [s * .118, .02, .17], [Q, 0, 0]], [ball(.1, 8), W, [s * .118, .02, .35]], [cyl(.092, .08, .34, 10), W, [s * .118, -.17, .35]], [ball(.115, 9), SHOE, [s * .118, -.39, .4], [0, 0, 0], [.86, .7, 1.4]]])),
  skirt: () => merge([[new T.LatheGeometry([[.22, .12], [.3, .03], [.365, -.08], [.35, -.1]].map(p => new T.Vector2(...p)), 16), W, [0, 0, .1], [0, 0, 0], [1, 1, 1.22]], ...[-1, 1].flatMap(s => [[cyl(.078, .07, .3, 10), SKIN, [s * .118, -.15, .35]], [cyl(.076, .076, .12, 10), '#ffffff', [s * .118, -.3, .35]], [ball(.115, 9), SHOE, [s * .118, -.39, .4], [0, 0, 0], [.86, .7, 1.4]]])]),
  skirtUp: () => merge([[new T.LatheGeometry([[.22, .12], [.3, .03], [.365, -.08], [.35, -.1]].map(p => new T.Vector2(...p)), 16), W, [0, 0, 0]], ...[-1, 1].flatMap(s => [[cyl(.078, .07, .3, 10), SKIN, [s * .118, -.2, 0]], [cyl(.076, .076, .12, 10), '#ffffff', [s * .118, -.33, 0]], [ball(.115, 9), SHOE, [s * .118, -.4, .05], [0, 0, 0], [.86, .7, 1.4]]])]), /* 立ったときのスカートと足 */
  stand: () => merge([-1, 1].map(s => [cyl(.104, .088, .46, 10), W, [s * .118, -.2, 0]]).concat([-1, 1].map(s => [ball(.115, 9), SHOE, [s * .118, -.4, .05], [0, 0, 0], [.86, .7, 1.4]]))),
  chair: () => merge([[cyl(.26, .25, .07, 14), '#f08a72', [0, .36, 0], [0, 0, 0], [1, 1, .95]], [ball(.2, 10), '#f08a72', [0, .73, -.23], [0, 0, 0], [1.15, .82, .16]], ...[[-.19, -.18], [.19, -.18], [-.19, .18], [.19, .18]].map(([x, z]) => [cyl(.018, .018, .36, 6), '#8d93a5', [x, .18, z]]), [cyl(.018, .018, .4, 6), '#8d93a5', [-.18, .55, -.22]], [cyl(.018, .018, .4, 6), '#8d93a5', [.18, .55, -.22]]]),
  music: () => merge([[box(.46, .3, .02), '#4d4a66', [0, .72, 0], [.6, 0, 0]], [box(.38, .24, .02), '#fffdf4', [0, .729, -.013], [.6, 0, 0]], [cyl(.016, .016, .7, 6), '#3d3a50', [0, .36, 0]], [cyl(.02, .16, .06, 8), '#3d3a50', [0, .03, 0]]]),
  sunhat: () => merge([[new T.SphereGeometry(R * 1.46, 18, 9, 0, Math.PI * 2, 0, 1.3), W, [0, .02, -.05], [-.22, 0, 0]], [cyl(R * 1.76, R * 1.82, .035, 22), W, [0, .15, -.06], [-.22, 0, 0]], [cyl(R * 1.43, R * 1.46, .07, 20), '#3f5fa0', [0, .19, -.07], [-.22, 0, 0]]]),
  baton: () => merge([[cyl(.008, .012, .5, 6), '#fffdf4', [0, .25, 0]], [ball(.03, 8), '#b87a48', [0, 0, 0]]]),
};
Object.keys(INSTRUMENTS).forEach(k => GEO['i_' + k] = INSTRUMENTS[k].geo);
['timpani', 'bass', 'snare', 'marimba'].forEach(k => GEO['d_' + k] = () => drum(k));
const cache = {}, geo = k => cache[k] ||= GEO[k]();

// バンドが使う半径(野球場で、応援の生徒と重ならないようにする)
export const depth = list => { const s = seats(list), n = s.slice(0, 5).filter(r => r.length).length; return s[5].length ? RADIUS[Math.max(1, n - 1)] + 1.4 : RADIUS[Math.max(0, n - 1)]; };
/* マーチングの動き:四角い隊形 → 円 → 「V」の字 → ハート → 星、と4秒ごとに形を変える。形は線でかき、その上に全員が等しい間隔で並ぶ */
const SHAPES = (() => { const C = [0, -6.2], ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n * Math.PI * 2));
  return [null,
    ring(40, a => [C[0] + Math.sin(a) * 4.6, C[1] + Math.cos(a) * 4.6]),
    [[-5.4, -10.6], [0, -1.8], [5.4, -10.6]],
    ring(48, a => [C[0] + 16 * Math.sin(a) ** 3 * .3, C[1] - .6 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * .3]),
    ring(10, a => { const k = Math.round(a / (Math.PI * 2) * 10), r = k % 2 ? 2.3 : 5.4; return [C[0] + Math.sin(a) * r, C[1] - Math.cos(a) * r]; })]; })();
const along = (line, n) => { const seg = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])), total = seg.reduce((a, c) => a + c, 0), shut = Math.hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < .01; return Array.from({ length: n }, (_, k) => { let d = (shut ? k / n : n > 1 ? k / (n - 1) : .5) * total, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const f = seg[i] ? Math.min(1, d / seg[i]) : 0; return [line[i][0] + (line[i + 1][0] - line[i][0]) * f, line[i][1] + (line[i + 1][1] - line[i][1]) * f]; }); };
const MG = { x: 0, y: 0, z: 0, f: 0, n: 0, t0: 0, last: -9, cache: {}, mess: 0, /* mess:仕上がりが低いほど大きい。列からはみ出し、ふらつく */ set(m, t) { const g = m.g; if (!g) { this.x = m.home.x; this.y = m.home.y; this.z = m.home.z; this.f = m.home.f; return this; }
  if (t - this.last > 1.5) this.t0 = t; this.last = t; const T0 = t - this.t0, k = Math.floor(T0 / 4) % SHAPES.length, line = SHAPES[k]; let u, v;
  if (!line) { u = g.u + (g.row % 2 ? 1 : -1) * Math.sin(T0 * 1.57) * .6; v = g.v + Math.sin(T0 * .785) * 1.2; }
  else { const P = this.cache[k + '-' + this.n] ||= along(line, this.n), p = P[g.n % P.length]; u = p[0]; v = p[1]; }
  if (this.mess > 0) { const s = m.seed, q = (m.i * 37 % 11) / 11, k = this.mess * (s > .55 || this.mess > .6 ? 1 : .35); u += k * ((q - .5) * 1.5 + Math.sin(t * 1.1 + s * 40) * .55); v += k * ((s - .5) * 1.5 + Math.cos(t * .8 + q * 23) * .55); }
  this.x = CENTER[0] + (u + v) * Math.SQRT1_2; this.z = CENTER[1] + (-u + v) * Math.SQRT1_2; this.y = 0; this.f = Math.PI / 4 + (this.mess > 0 ? this.mess * Math.sin(t * 1.3 + m.seed * 30) * .5 : 0); return this; } };
export function buildBand(count, roster, { park = false, winter = false, aide = false, walk = false, rooms = false, march = false } = {}) { // march:マーチング。全員が立ち、四角い隊形に並ぶ。椅子も譜面台もない // rooms:4つの小さな教室に、パートごとに分かれて入る // walk:練習に合わせて、部屋の中を歩いて並びを変える(音楽室だけ)
  const group = new T.Group(), pools = {}, members = [], zero = new T.Matrix4().makeScale(0, 0, 0);
  const use = (key, node, color = W, mat = toon, g = key) => { const p = pools[key] ||= { list: [], mat, g }; const it = { node, color, show: true }; p.list.push(it); return it; };
  const node = (parent, p = [0, 0, 0]) => { const n = new T.Object3D(); n.position.set(...p); parent?.add(n); return n; };
  const world = node(null);

  function person({ x, z, y = 0, face, inst, i, look, standing }) {
    const root = node(world, [x, y, z]); root.rotation.y = face; if (look.scale) root.scale.setScalar(look.scale);
    const hip = node(root, [0, .46, 0]), head = node(hip, [0, .76, .02]); head.scale.set(1.2, 1.08, 1.13); /* 頭は大きく、少し横に広い */
    use('torso', hip, look.top); use('tie', hip, look.tie); use('collar', hip, look.collar || '#ffffff');
    const sit = use(standing ? 'stand' : look.skirt ? 'skirt' : 'legs', node(root, [0, .46, 0]), look.bottom), canUp = !standing && !park, upLegs = canUp ? use(look.skirt ? 'skirtUp' : 'stand', node(root, [0, .46, 0]), look.bottom) : null; if (upLegs) upLegs.show = false; /* 席を立つときは、立った足に切りかえる */
    use('head', head, '#ffe3cf'); use('cap', head, look.hair); for (const k of HAIRSET[look.style]) use(k, head, k === 'ribbon' ? look.ribbon || '#e8503a' : look.hair);
    if (park) use('sunhat', head); else if (look.wear) use(look.wear[0], head, look.wear[1]);
    const faces = {}; const fv = look.eyes ?? 0; for (const k of ['open', 'blink', 'tired', 'happy', 'sad']) faces[k] = use('face_' + k + fv, head, W, faceMat(k, fv), 'face');
    const arms = [1, -1].map(s => { const n = node(hip, [s * .2, .33, .02]); use('arm', n, look.top); return n; });
    const tool = node(hip, [0, .62, .39]); if (inst) use('i_' + inst, tool);
    const drop = use('drop', node(head, [.36, .34, .18]), '#5fb0f0'), spark = use('spark', node(head, [0, .66, 0]), '#ffd34d'); drop.node.scale.setScalar(1.6); spark.node.scale.setScalar(1.3); drop.show = spark.show = false; /* 調子の印:不調は汗、絶好調はきらめき */
    const chairIt = canUp ? use('chair', node(root)) : null;
    const m = { sit, upLegs, chairIt, root, hip, head, arms, tool, faces, drop, spark, inst, look, i, part: PART[inst], seed: (i * 7919 % 97) / 97, play: 1, name: look.name, face };
    members.push(m); return m;
  }

  const toC = (x, z) => Math.atan2(CENTER[0] - x, CENTER[1] - z), toC0 = toC, W_ROOM = -7.5;
  const few = !!roster, spec = few ? seats(roster) : SEATS[count]; let i = 0, hero = null;
  const MN = few ? roster.length : count, MC = Math.max(4, Math.ceil(Math.sqrt(MN) * 1.3)), grid = n => { const row = n / MC | 0, inRow = Math.min(MC, MN - row * MC), u = (n % MC - (inRow - 1) / 2) * 1.2, v = -2.6 - row * 1.25; MG.n = MN; return { u, v, row, n, x: CENTER[0] + (u + v) * Math.SQRT1_2, z: CENTER[1] + (-u + v) * Math.SQRT1_2 }; };
  // 一人ずつのちがい:背の高さ、目の形、めがねや髪かざり、上着
  const extra = (id, girl, grade) => { const h = rnd(id, 1), c = rnd(id, 2), w = rnd(id, 3);
    return { eyes: girl ? [2, 0, 1][id % 3] : [0, 1, 1][id % 3], scale: .93 + (grade || 1 + id % 3) * .028 + rnd(id, 4) * .07, wear: h < .13 ? ['glasses', ['#3a3340', '#8a3d3d', '#3d5a80'][id % 3]] : girl && h < .3 ? ['pin', ['#ffd34d', '#f59ab5', '#7fc4e8'][id % 3]] : girl && h < .38 ? ['hband', ['#e8503a', '#fffaf2', '#3d8fc9'][id % 3]] : null,
      top: winter ? (c < .2 ? '#f0dcb4' : c < .3 ? '#c3c8d8' : '#3f4d86') : c < .16 ? '#f8e6b8' : c < .24 ? '#d3e6f6' : '#fffaf2', bottom: winter ? '#66709a' : '#44528c', w }; };
  const boy = k => [2, 4].includes(k), lookOf = n => { const k = (n * 7 + (n >> 2)) % 6; return { hair: hairOf({ id: n, style: k }), style: STYLE[k] + (n % 2 ? '2' : ''), skirt: !boy(k), tie: ['#f0604e', '#4f9fdc', '#62b869'][n % 3], name: SURNAME[n % 30] + 'さん', ...extra(n + 3, !boy(k)) }; };
  const lookFor = m => ({ hair: hairOf(m), style: STYLE[m.style] + (faceOf(m).endsWith('2') ? '2' : ''), skirt: !boy(m.style), tie: { 1: '#62b869', 2: '#f0604e', 3: '#4f9fdc' }[m.grade], name: m.name, ...extra(m.id, !boy(m.style), m.grade) });
  [...spec.slice(0, 5), ...(few && spec[6].length ? [spec[6]] : [])].forEach((row, r) => [...row].forEach((seat, k) => {
    const [ch, who] = few ? seat : [seat, null], id = who ? who.id : i;
    const n = row.length, rad = RADIUS[r] || 8.85, sp = Math.min(SPAN, (n - 1) * 1.32 / rad / 2), th = r > 4 ? Math.PI * 1.25 + .99 - k * .093 : Math.PI * 1.25 - sp + (n > 1 ? k * 2 * sp / (n - 1) : 0); // 客席から見て左(下手)から右(上手)へ並ぶ。チューバは右の端
    const pv = -(k - (n - 1) / 2) * Math.min(1.15, 16 / Math.max(1, n - 1)), x = park ? CENTER[0] + (-rad - pv) * Math.SQRT1_2 : CENTER[0] + Math.cos(th) * rad, z = park ? CENTER[1] + (-rad + pv) * Math.SQRT1_2 : CENTER[1] + Math.sin(th) * rad, inst = CODE[ch]; /* 野球場は、まっすぐな段に横一列で並ぶ */ let look = who ? lookFor(who) : lookOf(id);
    const isHero = who ? who.hero : !hero && inst === 'trumpet'; if (isHero) look = { ...look, hair: '#b5623a', style: 'pony', skirt: true, tie: '#f0604e', ribbon: '#ffd34d', name: '水野 ひなた', id: 'hinata', eyes: 2, wear: null };
    const G = march ? grid(i) : null, m = person(G ? { x: G.x, z: G.z, y: 0, face: Math.PI / 4, inst, i: i++, look, standing: true } : { x, z, y: RISER(rad), face: park ? Math.PI / 4 : toC(x, z), inst, i: i++, look, standing: inst === 'cbass' }); m.data = who; m.g = G; if (isHero) hero = m;
    const s = node(world, [x + Math.sin(m.face) * .82, RISER(rad - .82), z + Math.cos(m.face) * .82]); s.rotation.y = m.face; if (!park && !rooms && !march && r < 5) use('music', s);
  }));
  const pr = few ? RADIUS[Math.max(1, spec.slice(0, 5).filter(r => r.length).length - 1)] + 1.4 : count === 24 ? 6.7 : count === 40 ? 8 : 9.1, pn = few ? spec[5].length : spec[5], kit = few ? ['snare', 'bass', 'timpani', 'marimba', 'snare', 'timpani', 'marimba', 'bass'] : ['timpani', 'timpani', 'snare', 'bass', 'marimba', 'timpani', 'snare', 'bass'];
  for (let k = 0; k < pn; k++) {
    const sp = Math.min(.62, (pn - 1) * 1.45 / pr / 2), th = Math.PI * 1.25 - (pn < 7 ? .36 : .2) - sp + (pn > 1 ? k * 2 * sp / (pn - 1) : 0), x = rooms ? ROOMS.low[0] + (k - (pn - 1) / 2) * Math.min(1.15, 5.4 / pn) : park ? CENTER[0] + (-pr - (2.5 - (k - (pn - 1) / 2) * 1.4)) * Math.SQRT1_2 : CENTER[0] + Math.cos(th) * pr, z = rooms ? W_ROOM + 1.15 : park ? CENTER[1] + (-pr + (2.5 - (k - (pn - 1) / 2) * 1.4)) * Math.SQRT1_2 : CENTER[1] + Math.sin(th) * pr, toC = rooms ? () => 0 : park ? () => Math.PI / 4 : toC0;
    if (march) { const G = grid(i), m = person({ x: G.x, z: G.z, y: 0, face: Math.PI / 4, inst: 'sticks', i: i++, look: { ...(few ? lookFor(spec[5][k][1]) : lookOf(i)), skirt: false }, standing: true }); m.data = few ? spec[5][k][1] : null; m.g = G; continue; }
    person({ x, z, y: RISER(pr - .5), face: toC(x, z), inst: 'sticks', i: i++, look: { ...(few ? lookFor(spec[5][k][1]) : lookOf(i)), skirt: false }, standing: true }).data = few ? spec[5][k][1] : null;
    const d = node(world, [x + Math.sin(toC(x, z)) * .74, RISER(pr - .74), z + Math.cos(toC(x, z)) * .74]); d.rotation.y = toC(x, z) + (kit[k] === 'bass' ? .4 : 0); d.scale.setScalar(.85); use('d_' + kit[k % 8], d);
  }
  // 弱小のうちは、使われていない椅子がならぶ
  if (few && !park && !rooms && !march && roster.length < 13) for (const a of [.42, .6, .78, .96]) { const th = Math.PI * 1.25 + a, r = pr, x = CENTER[0] + Math.cos(th) * r, z = CENTER[1] + Math.sin(th) * r, n = node(world, [x, 0, z]); n.rotation.y = toC(x, z) + a; use('chair', n); }
  // 顧問
  const teacher = person({ x: CENTER[0], z: CENTER[1], y: march ? 0 : .24, face: -Math.PI * .75, inst: null, i: 99, standing: true, look: { hair: '#a8764f', style: 'bob', top: '#e98585', bottom: '#4a4050', tie: '#fffaf2', scale: 1.2, eyes: 2, name: '宇佐美先生', id: 'teacher' } });
  teacher.part = '顧問'; teacher.baton = node(teacher.hip); use('baton', teacher.baton);
  { const s = node(world, [CENTER[0] - .62, 0, CENTER[1] - .62]); s.rotation.y = -Math.PI * .75; s.scale.setScalar(1.15); if (!park && !rooms && !march) use('music', s); }

  // 副顧問は、ピアノのそばで見守る
  if (aide) { const m = person({ x: 2.3, z: -6.2, y: park || march ? 0 : RISER(9.6), face: toC(2.3, -6.2), inst: null, i: 98, standing: true, look: { hair: '#2b2a33', style: 'short', top: '#8e9aab', bottom: '#6b7686', tie: '#e0a52e', scale: 1.2, eyes: 1, wear: ['glasses', '#3a3340'], name: '桐島先生', id: 'usami' } }); m.aide = true; m.part = '副顧問'; }

  // 並び方:home(いつもの席) solo(壁に向かって個人練習) split(パートごとに部屋のすみに分かれて輪になる)。打楽器は楽器を動かせないので、その場に残る
  const floorY = (x, z) => { const dx = x - CENTER[0], dz = z - CENTER[1], r = Math.hypot(dx, dz); let a = Math.atan2(dz, dx) - Math.PI * 1.25; a = Math.atan2(Math.sin(a), Math.cos(a)); return r < 9.75 && Math.abs(a) < 1.03 ? RISER(r) : 0; };
  const spot = (x, z, f) => ({ x, y: floorY(x, z), z, f }), ZONES = [[['flute', 'oboe', 'clarinet'], CENTER[0], CENTER[1]], [['sax', 'bassoon', 'horn'], -5.3, 3.7], [['trumpet', 'trombone'], 3.7, -5.3], [['euph', 'tuba', 'cbass'], -5.8, -5.8]];
  for (const m of members) m.home = { x: m.root.position.x, y: m.root.position.y, z: m.root.position.z, f: m.face };
  if (rooms) { // 教室ごとに輪になる(home)。個人練習では、その教室の壁に向かう(solo)
    const movers = members.filter(m => m.inst && m.inst !== 'sticks'), drums = members.some(m => m.inst === 'sticks');
    for (const [key, kinds] of [['wood', ['flute', 'oboe', 'clarinet']], ['mid', ['sax', 'bassoon', 'horn']], ['brass', ['trumpet', 'trombone']], ['low', ['euph', 'tuba', 'cbass']]]) {
      const [cx, cz0] = ROOMS[key], cz = key === 'low' && drums ? cz0 + .7 : cz0, all = movers.filter(m => kinds.includes(m.inst)), l = all.slice(0, 8), slots = []; /* 輪は一重で8人まで。入りきらない人は、この場面には出さない */
      for (const v of [-1.8, .6, -.6, 1.8]) { slots.push([cx - 2.55, cz0 + v, -Q], [cx + 2.55, cz0 + v, Q], [cx + v, cz0 + 2.55, 0]); if (key !== 'low' || !drums) slots.push([cx + v, cz0 - 2.55, Math.PI]); }
      all.slice(8).forEach(m => { m.root.scale.setScalar(0); m.root.position.set(cx, 0, cz); m.home = { x: cx, y: 0, z: cz, f: 0 }; m.zone = [cx, cz]; });
      l.forEach((m, n) => { const r = Math.max(1, Math.min(1.75, l.length * 1.05 / (2 * Math.PI))), th = n / l.length * Math.PI * 2;
        m.home = { x: cx + Math.cos(th) * r, y: 0, z: cz + Math.sin(th) * r, f: Math.atan2(-Math.cos(th), -Math.sin(th)) }; m.zone = [cx, cz]; if (slots[n]) m.solo = { x: slots[n][0], y: 0, z: slots[n][1], f: slots[n][2] }; m.root.position.set(m.home.x, 0, m.home.z); m.root.rotation.y = m.home.f; });
    }
    members.filter(m => m.inst === 'sticks').forEach(m => { m.zone = [ROOMS.low[0], ROOMS.low[1] - .9]; });
    teacher.home = { x: ROOMS.wood[0], y: 0, z: ROOMS.wood[1], f: -Math.PI * .75 }; teacher.root.position.set(teacher.home.x, 0, teacher.home.z);
  }
  if (walk) {
    const movers = members.filter(m => m.inst && m.inst !== 'sticks'), slots = [];
    for (let v = -4.3; v <= 4.7; v += 1.2) slots.push([-5.5, v, -Q], [v, -5.5, Math.PI]); for (let v = -3.4; v <= 4.9; v += 1.2) slots.push([5.05, v, Q], [v, 5.05, 0]);
    movers.forEach((m, n) => { if (slots[n]) m.solo = spot(...slots[n]); });
    for (const [kinds, cx, cz] of ZONES) { const wide = cx === CENTER[0], l = movers.filter(m => kinds.includes(m.inst)).slice(0, 8); /* 輪は一重で8人まで。ほかの人は席に残る */
      l.forEach((m, n) => { const r = Math.max(wide ? 1.7 : 1, Math.min(wide ? 2.2 : 1.75, l.length * 1.05 / (2 * Math.PI))), th = n / l.length * Math.PI * 2; m.split = spot(cx + Math.cos(th) * r, cz + Math.sin(th) * r, Math.atan2(-Math.cos(th), -Math.sin(th))); m.zone = [cx, cz]; }); }
  }
  for (const [k, p] of Object.entries(pools)) {
    const m = p.mesh = new T.InstancedMesh(geo(p.g), p.mat, p.list.length); m.frustumCulled = false;
    m.castShadow = p.mat === toon; m.receiveShadow = false;
    p.list.forEach((it, n) => m.setColorAt(n, new T.Color(it.color))); group.add(m);
  }

  const up = V(0, 1, 0), a = V(), b = V(), rq = new T.Quaternion(), pq = new T.Quaternion(), e = new T.Euler();
  const lerp = (x, y, t) => x + (y - x) * t;
  for (const m of members) if (m.upLegs) { const n = node(world, [m.home.x, m.home.y, m.home.z]); n.rotation.y = m.home.f; m.seat = use('chair', n); m.seat.show = false; } /* 立って歩くあいだ、席に残るいす */
  // コマンド画面では、何人かが席を立ってうろうろし、近くの人とおしゃべりして、席に戻る
  const ROAM = []; if (walk) { let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 500 && ROAM.length < 14; k++) { const x = -6 + rn() * 11, z = -6 + rn() * 11; if (!floorY(x, z) && Math.hypot(x - CENTER[0], z - CENTER[1]) > 1.4 && members.every(m => Math.hypot(m.home.x - x, m.home.z - z) > 1) && ROAM.every(p => Math.hypot(p.x - x, p.z - z) > .85)) ROAM.push({ x, y: 0, z, f: 0, who: null }); } }
  const leave = m => { if (m.roam) { m.roam.who = null; m.roam = null; } };
  function reach(arm, target) { a.copy(target).sub(arm.position); const l = a.length(); arm.quaternion.setFromUnitVectors(up, a.multiplyScalar(1 / l)); arm.scale.set(1, l, 1); }

  // mode: ensemble(合奏) tone(基礎) part(パート練習) sing(歌う) rest(休み) idle
  function update(t, dt, { mode, tired, mood, still, focus, hold }) {
    if (mode === 'march') { MG.mess = typeof focus === 'number' ? Math.max(0, Math.min(1, (85 - focus) / 70)) : 0; focus = null; }
    const k = still ? 0 : 1, beat = t * Math.PI * 2 * 1.6, lay = rooms ? (mode === 'solo' ? 'solo' : 'home') : !walk ? 'home' : mode === 'solo' ? 'solo' : mode === 'part' ? 'split' : 'home', fz = (lay === 'split' || rooms && mode === 'part') && focus && members.find(x => (x.inst === CODE[focus] || focus === 'p' && x.inst === 'sticks') && x.zone)?.zone;
    const roamOK = walk && mode === 'idle' && !still && ROAM.length, cap = Math.min(5, Math.max(2, members.length / 6 | 0));
    for (const m of members) {
      const isT = m === teacher, s = m.seed;
      if (!roamOK) { leave(m); m.back = false; m.rt = 0; m.chk = 0; } else if (m.data && m.inst && m.inst !== 'sticks' && m !== hold) {
        m.rt ||= t + 2 + s * 22; const p = m.roam;
        if (!p) { if (t > m.rt && ROAM.filter(q => q.who).length < cap) { const free = ROAM.filter(q => !q.who), mates = free.filter(q => ROAM.some(o => o.who && Math.hypot(o.x - q.x, o.z - q.z) < 1.5)), pool = mates.length && Math.random() < .7 ? mates : free, q = pool[Math.random() * pool.length | 0]; if (q) { q.who = m; m.roam = q; m.stay = 0; } else m.rt = t + 4; } }
        else { const there = Math.hypot(p.x - m.root.position.x, p.z - m.root.position.z) < .1, o = ROAM.filter(q => q.who && q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 1.8)[0]; p.f = o ? Math.atan2(o.x - p.x, o.z - p.z) : Math.atan2(CENTER[0] - p.x, CENTER[1] - p.z); m.chat = there && !!o;
          if (there && !m.stay) m.stay = t + 4 + s * 5; if (m.stay && t > m.stay) { leave(m); m.back = true; m.chat = false; m.rt = t + 10 + Math.random() * 20; } }
      }
      const tr = m.data ? m.data.tired : tired, md = m.data ? m.data.mood : mood, gloomy = md < 28;
      const on = !m.aide && (mode === 'ensemble' || mode === 'march' || mode === 'tone' || mode === 'solo' || (mode === 'part' && (walk || rooms || !focus || m.inst === CODE[focus] || m.inst === 'sticks' && focus === 'p')) || (mode === 'idle' && s < .55 && !m.roam && !m.back));
      const joy = !m.aide && (mode === 'joy' || m.cheer > t), marching = mode === 'march' && !m.aide && !isT; /* マーチング:立って、列ごとに左右へ動きながら吹く */ /* 喜んで、立ち上がってとびはねる */
      if (m.upLegs) { const up = !!(m.roam || m.back || lay === 'solo' && m.solo || joy || marching); m.sit.show = m.chairIt.show = !up; m.upLegs.show = m.seat.show = up; }
      m.play = lerp(m.play, on ? 1 : 0, Math.min(1, dt * 5));
      const slump = tr > 60 || gloomy ? .16 + s * .12 : 0, off = s * 1.1;
      let sx = 0, sz = 0, hop = 0, hx = 0, hy = 0, wob = 0; /* wob:歩くときの、よちよちした横ゆれ */
      { const g = m === teacher ? (fz && (rooms ? fz[0] !== ROOMS.wood[0] || fz[1] !== ROOMS.wood[1] : fz[0] !== CENTER[0]) ? { x: fz[0], y: floorY(fz[0], fz[1]), z: fz[1], f: m.home.f } : m.home) : marching && !still ? MG.set(m, t) : m.roam || m[lay] || m.home, p = m.root.position, dx = g.x - p.x, dz = g.z - p.z, far = Math.hypot(dx, dz), w = still || far < .02 ? 1 : m.roam || m.back ? Math.min(1, dt * 1.5 / far) : Math.min(1, dt * 3.4 + dt * 1.2 / far); if (m.back && far < .05) m.back = false; /* 歩いて移動する */
        let vx = dx, vz = dz; /* うろうろ中は、ほかの人をよけて回りこむ。しばらく進めないときだけ、すり抜ける */
        if ((m.roam || m.back) && far > .3 && !still) { const ux = dx / far, uz = dz / far; let ax = 0, az = 0; if (!m.chk || t > m.chk) { if (m.chk && m.was - far < .25) m.ghost = t + 1.6; m.chk = t + 1.2; m.was = far; }
          if (!(t < m.ghost)) for (const o of members) { if (o === m || !o.root.scale.x) continue; const q = o.root.position, ox = q.x - p.x, oz = q.z - p.z, d = Math.hypot(ox, oz); if (d > .95 || d < .001 || d > far || ox * ux + oz * uz < -.15) continue; const k = (.95 - d) / .95, c = ux * oz - uz * ox, sd = c > .02 ? 1 : c < -.02 ? -1 : s > .5 ? 1 : -1; ax += -ox / d * k * 1.3 + uz * sd * k * 1.5; az += -oz / d * k * 1.3 - ux * sd * k * 1.5; }
          const nx = ux + ax, nz = uz + az, n = Math.hypot(nx, nz) || 1, step = Math.min(far, dt * 1.5); vx = nx / n; vz = nz / n; p.x += vx * step; p.z += vz * step; p.y += (floorY(p.x, p.z) - p.y) * Math.min(1, dt * 8); }
        else if (far > .0005 || Math.abs(g.y - p.y) > .0005) { p.x += dx * w; p.z += dz * w; p.y += (g.y - p.y) * w; } const want = far > .25 && !marching ? Math.atan2(vx, vz) : g.f; let da = want - m.root.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); m.root.rotation.y += da * (still ? 1 : Math.min(1, dt * 7)); if (far > .25) { hop = Math.abs(Math.sin(t * 9 + s * 20)) * .07; wob = Math.sin(t * 9 + s * 20) * .11; } else if (m.chat) hop = Math.max(0, Math.sin(t * 5 + s * 30)) * .04; /* おしゃべり中は小さくはずむ */ }
      if (mode === 'ensemble') { sx = Math.sin(beat / 2 + off) * .06; sz = Math.sin(beat / 4 + off) * .08; hop = Math.max(0, Math.sin(beat / 2 + off)) * .018; }
      else if (mode === 'tone') sx = Math.sin(t * 1.5) * .045; else if (mode === 'solo') sx = Math.sin(t * 1.4 + off * 5) * .05;
      else if (mode === 'sing') { sz = Math.sin(t * 2.4 + off * .5) * .1; hx = -.12; }
      else if (mode === 'part') { if (on) sx = Math.sin(beat / 2 + off) * .07; else hy = Math.sin(t * .6 + s * 9) * .35; }
      else if (mode === 'rest') { hy = (m.i % 2 ? .75 : -.75) + Math.sin(t + s * 9) * .15; hop = Math.max(0, Math.sin(t * 3 + s * 30)) * (s > .65 ? .09 : .015); }
      else { sx = Math.sin(t * 1.6 + s * 6) * .02; hy = on ? 0 : Math.sin(t * .5 + s * 12) * .5; }
      if (marching) { sx = 0; sz = 0; hop = Math.abs(Math.sin(beat / 2 + Math.PI / 2)) * .06; wob = Math.sin(beat / 2) * .05; }
      if (joy) { sx = -.1; sz = Math.sin(t * 5 + s * 9) * .08; hx = -.2; hy = Math.sin(t * 2.5 + s * 12) * .35; hop = Math.abs(Math.sin(t * (5.2 + s * 1.6) + s * 20)) * (.2 + s * .12); }
      m.hip.rotation.set(sx * k + slump, 0, (sz + wob) * k); m.hip.position.y = .46 + hop * k; { const q = Math.min(.1, hop * .4) * k; m.hip.scale.set(1 - q * .5, 1 + q, 1 - q * .5); } /* はねるとき、体が少しのびる */
      m.head.rotation.set((hx - .2 + slump * 1.5 + (m.play < .5 && !isT ? .05 : 0)), hy * k, (sz * .5 - wob * .6 + Math.sin(t * .9 + s * 17) * .05) * k); /* 顔を少し上に向けて見せ、首をゆっくりかしげる */
      const blink = ((t * .31 + s * 5) % 1) < .035, f = joy ? 'happy' : gloomy ? 'sad' : tr > 60 ? 'tired' : mode === 'rest' || md >= 72 ? 'happy' : blink ? 'blink' : 'open';
      m.drop.show = !!m.data && (gloomy || tr > 60); m.spark.show = !!m.data && !m.drop.show && md >= 80; if (m.drop.show) m.drop.node.position.y = .34 - ((t * .7 + s) % 1) * .16 * k; if (m.spark.show) { m.spark.node.rotation.y = t * 3 * k; m.spark.node.position.y = .66 + Math.sin(t * 4 + s * 9) * .04 * k; }
      for (const q in m.faces) m.faces[q].show = q === f;
      if (isT) {
        const go = mode === 'ensemble' || mode === 'tone' || mode === 'sing' ? 1 : .12, w = beat / 2 * (mode === 'tone' ? .5 : 1);
        b.set(-.38 - Math.sin(w) * .2 * go * k, .42 + Math.abs(Math.cos(w)) * .3 * go * k, .42); reach(m.arms[1], b);
        m.baton.position.copy(b); m.baton.rotation.set(1 - Math.cos(w) * .4 * k, 0, .3);
        b.set(.38 + Math.sin(w) * .16 * go * k, lerp(.05, .4 + Math.abs(Math.cos(w)) * .22 * k, go), .3); reach(m.arms[0], b);
        continue;
      }
      if (m.aide) { m.arms.forEach((n, j) => reach(n, b.set(j ? -.27 : .27, -.02, .1 + Math.sin(t * 1.2) * .01 * k))); continue; }
      const I = INSTRUMENTS[m.inst], [rp, rr] = I.rest, p = m.play;
      m.tool.position.set(rp[0] * (1 - p), .62 + rp[1] * (1 - p), .39 + rp[2] * (1 - p));
      rq.setFromEuler(e.set(...rr)); m.tool.quaternion.copy(pq.identity()).slerp(rq, 1 - p);
      if (m.inst === 'sticks') m.tool.rotation.x += Math.sin(beat + off) * .18 * p * k;
      I.hands.forEach((h, n) => reach(m.arms[n], b.set(...h).applyQuaternion(m.tool.quaternion).add(m.tool.position)));
      if (joy && !still) reach(m.arms[s > .5 ? 0 : 1], b.set(s > .5 ? .34 : -.34, 1.02 + Math.sin(t * 9 + s * 30) * .06, .12)); /* 片手を高く上げる */
    }
    world.updateMatrixWorld(true);
    for (const p of Object.values(pools)) { p.list.forEach((it, n) => p.mesh.setMatrixAt(n, it.show ? it.node.matrixWorld : zero)); p.mesh.instanceMatrix.needsUpdate = true; }
  }
  return { group, members, hero, teacher, update, dispose() { Object.values(pools).forEach(p => p.mesh.dispose()); } };
}
