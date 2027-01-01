// 3Dの部品づくり:小さな形を1つにまとめ、同じ形をまとめて描いてスマホでも軽くする
import * as T from '../vendor/three.module.min.js';

const ramp = new T.DataTexture(new Uint8Array([174, 224, 255]), 3, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter;
ramp.needsUpdate = true;
export const toon = new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, side: T.DoubleSide });

// [形, 色, 位置, 回転, 大きさ] の一覧を1つの形にまとめる。色を null にすると、その形がもともと持つ色を使う
export function merge(list) {
  const P = [], N = [], U = [], C = [], c = new T.Color();
  for (const [g0, col = '#fff', p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of list) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)));
    const own = col === null && g.attributes.color ? g.attributes.color.array : null; if (!own) c.set(col || '#fff');
    const n = g.attributes.position.count;
    for (const v of g.attributes.position.array) P.push(v);
    for (const v of g.attributes.normal.array) N.push(v);
    for (const v of g.attributes.uv.array) U.push(v);
    if (own) for (const v of own) C.push(v); else for (let i = 0; i < n; i++) C.push(c.r, c.g, c.b);
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  o.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  o.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
  o.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  return o;
}

export const box = (x, y, z) => new T.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n);
export const ball = (r, n = 16) => new T.SphereGeometry(r, n, Math.ceil(n * .7));
const tube = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 20, r, 7);
// 楽器のベル。yの正の向きに開く
const Q = Math.PI / 2, GOLD = '#ffc233', DEEP = '#e69a1c', SHINE = '#fff0b0', SILVER = '#e6edf5', BLACK = '#3a3747';
// ベルは、ふちを明るい色の輪でふちどり、金色のつやに見せる
const bell = (r, h, r0 = .03) => merge([[new T.LatheGeometry([[r0, 0], [r0 * 1.3, h * .45], [r * .42, h * .75], [r * .7, h * .92], [r, h]].map(p => new T.Vector2(...p)), 16), GOLD], [new T.TorusGeometry(r, Math.max(.012, r * .085), 5, 16), SHINE, [0, h, 0], [Q, 0, 0]]]);

// 口もとが原点、前がz。handsは手の位置、restは休むときの置き方 [位置, 回転]
export const INSTRUMENTS = {
  flute: { hands: [[-.26, -.02, .06], [-.5, -.02, .04]], rest: [[.2, -.42, .02], [0, 0, 0]],
    geo: () => merge([[cyl(.031, .031, .86, 8), SILVER, [-.34, 0, .04], [0, 0, Q]], [cyl(.04, .04, .05, 8), '#b7c2d2', [-.62, 0, .04], [0, 0, Q]], [cyl(.04, .04, .04, 8), '#b7c2d2', [-.12, 0, .04], [0, 0, Q]], [box(.3, .02, .05), '#b7c2d2', [-.42, .03, .04]]]) },
  clarinet: { hands: [[.03, -.24, .19], [-.03, -.4, .31]], rest: [[0, -.32, -.02], [.3, 0, 0]],
    geo: () => merge([[cyl(.034, .038, .68, 10), BLACK, [0, -.26, .2], [-.65, 0, 0]], [cyl(.038, .085, .12, 12), BLACK, [0, -.57, .435], [-.65, 0, 0]], [cyl(.041, .041, .03, 10), SILVER, [0, -.13, .1], [-.65, 0, 0]], [cyl(.043, .043, .03, 10), SILVER, [0, -.34, .26], [-.65, 0, 0]], [cyl(.088, .088, .02, 12), SILVER, [0, -.606, .462], [-.65, 0, 0]]]) },
  sax: { hands: [[.02, -.2, .2], [-.02, -.4, .2]], rest: [[-.05, -.16, -.08], [.25, 0, .25]],
    geo: () => merge([[tube([[0, 0, 0], [0, .05, .11], [0, -.05, .19], [0, -.45, .16], [0, -.6, .25], [0, -.52, .37]], .042), GOLD], [bell(.15, .3, .045), null, [0, -.54, .37], [.22, 0, 0]], [box(.05, .3, .03), DEEP, [.045, -.28, .19]], ...[0, 1, 2].map(i => [ball(.022, 6), SHINE, [.05, -.2 - i * .08, .215]])]) },
  trumpet: { hands: [[.05, -.05, .26], [-.05, -.02, .28]], rest: [[0, -.38, -.05], [-.5, .5, 0]],
    geo: () => merge([[cyl(.024, .024, .5, 7), GOLD, [0, 0, .25], [Q, 0, 0]], [cyl(.024, .024, .34, 7), GOLD, [0, -.1, .28], [Q, 0, 0]], ...[-1, 0, 1].map(i => [cyl(.02, .02, .08, 6), SHINE, [0, .05, .27 + i * .045]]), [bell(.13, .3, .02), null, [0, 0, .42], [Q, 0, 0]], [box(.06, .17, .14), DEEP, [0, -.05, .27]], [cyl(.03, .02, .04, 8), SILVER, [0, 0, .01], [Q, 0, 0]]]) },
  trombone: { hands: [[.08, -.03, .12], [-.05, -.06, .52]], rest: [[0, -.36, -.1], [-.9, 0, 0]],
    geo: () => merge([[cyl(.019, .019, 1.05, 7), SILVER, [0, 0, .52], [Q, 0, 0]], [cyl(.019, .019, .95, 7), SILVER, [0, -.1, .57], [Q, 0, 0]], [cyl(.022, .022, .13, 7), GOLD, [0, -.05, 1.04]], [cyl(.026, .026, .6, 7), GOLD, [.14, .05, .1], [Q, 0, 0]], [bell(.17, .36, .025), null, [.14, .05, .34], [Q, 0, 0]], [cyl(.02, .02, .15, 7), GOLD, [.07, .02, .12], [0, 0, Q]]]) },
  horn: { hands: [[.12, -.22, .16], [-.28, -.33, .1]], rest: [[.02, -.2, -.06], [.2, 0, 0]],
    geo: () => merge([[new T.TorusGeometry(.17, .032, 7, 20), GOLD, [-.06, -.24, .15], [0, .35, 0]], [new T.TorusGeometry(.1, .025, 7, 16), DEEP, [-.06, -.24, .16], [0, .35, 0]], [tube([[0, 0, 0], [.05, -.06, .1], [.1, -.18, .14]], .018), GOLD], [bell(.19, .32, .03), null, [-.12, -.28, .14], [-.35, 0, 1.9]]]) },
  tuba: { hands: [[.12, -.32, .3], [-.12, -.4, .2]], rest: [[0, -.02, 0], [0, 0, 0]],
    geo: () => merge([[new T.TorusGeometry(.21, .075, 9, 22), GOLD, [.12, -.3, .16], [0, .2, 0], [1, 1.35, 1]], [cyl(.06, .06, .42, 10), DEEP, [.1, -.3, .2]], [bell(.33, .74, .075), null, [.31, -.22, .12], [0, 0, -.1]], [tube([[0, 0, 0], [.05, -.02, .08], [.12, -.1, .12]], .02), GOLD]]) },
  oboe: { hands: [[.03, -.24, .19], [-.03, -.4, .31]], rest: [[0, -.32, -.02], [.3, 0, 0]],
    geo: () => merge([[cyl(.02, .024, .62, 8), '#3b2a2e', [0, -.26, .2], [-.65, 0, 0]], [cyl(.024, .048, .08, 10), '#3b2a2e', [0, -.53, .405], [-.65, 0, 0]], [cyl(.027, .027, .025, 8), SILVER, [0, -.16, .125], [-.65, 0, 0]], [cyl(.027, .027, .025, 8), SILVER, [0, -.36, .275], [-.65, 0, 0]], [cyl(.006, .008, .09, 5), '#e8d8a0', [0, .02, -.01], [-.65, 0, 0]]]) },
  bassoon: { hands: [[.14, -.18, .2], [-.02, -.46, .16]], rest: [[0, -.1, -.04], [.1, 0, 0]],
    geo: () => merge([[cyl(.034, .042, 1.25, 9), '#8a3f2c', [.13, -.3, .14], [-.2, 0, -.18]], [cyl(.045, .045, .06, 9), '#f3ead8', [.24, .3, .02], [-.2, 0, -.18]], [cyl(.05, .05, .08, 9), SILVER, [.02, -.9, .26], [-.2, 0, -.18]], [tube([[0, 0, 0], [.05, .06, .06], [.14, .04, .1], [.16, -.06, .12]], .01), SILVER]]) },
  euph: { hands: [[.1, -.3, .26], [-.1, -.36, .18]], rest: [[0, -.02, 0], [0, 0, 0]],
    geo: () => merge([[new T.TorusGeometry(.15, .055, 8, 20), GOLD, [.09, -.3, .15], [0, .2, 0], [1, 1.3, 1]], [cyl(.045, .045, .3, 9), DEEP, [.08, -.3, .18]], [bell(.23, .52, .055), null, [.23, -.24, .11], [0, 0, -.1]], [tube([[0, 0, 0], [.04, -.02, .07], [.09, -.1, .1]], .016), GOLD]]) },
  cbass: { hands: [[.2, -.42, .3], [-.06, .1, .2]], rest: [[0, 0, 0], [0, 0, 0]],
    geo: () => merge([[ball(.3, 14), '#a2602f', [-.06, -.66, .2], [0, 0, 0], [1, 1.4, .5]], [ball(.21, 12), '#a2602f', [-.06, -.26, .2], [0, 0, 0], [1, 1.1, .5]], [cyl(.026, .032, .62, 7), '#3a2a22', [-.06, .22, .2]], [ball(.055, 8), '#3a2a22', [-.06, .55, .2]], [cyl(.01, .01, .14, 5), SILVER, [-.06, -1.02, .2]], [box(.08, .02, .1), '#3a2a22', [-.06, -.78, .31]], [cyl(.008, .008, .62, 5), '#e2b98a', [.1, -.44, .36], [0, 0, Q]]]) },
  sticks: { hands: [[.2, -.4, .2], [-.2, -.4, .2]], rest: [[0, -.08, -.1], [.3, 0, 0]],
    geo: () => merge([-1, 1].flatMap(x => [[cyl(.012, .016, .42, 6), '#e2b98a', [x * .17, -.38, .36], [Q, 0, x * .15]], [ball(.035, 8), '#fff3df', [x * .14, -.38, .57]]])) },
};

const DRUM = {
  timpani: () => merge([[new T.SphereGeometry(.44, 20, 10, 0, Math.PI * 2, Q, Q), '#e08a52', [0, .78, 0]], [cyl(.45, .45, .06, 24), '#f7f1e4', [0, .8, 0]], [new T.TorusGeometry(.45, .022, 6, 24), SILVER, [0, .82, 0], [Q, 0, 0]], [cyl(.05, .28, .36, 8), '#565064', [0, .18, 0]]]),
  bass: () => merge([[cyl(.5, .5, .36, 26), '#e0605a', [0, .66, 0], [0, 0, Q]], [cyl(.48, .48, .38, 26), '#f7f1e4', [0, .66, 0], [0, 0, Q]], [box(.5, .08, .6), '#565064', [0, .1, 0]]]),
  snare: () => merge([[cyl(.25, .25, .16, 20), SILVER, [0, .76, 0]], [cyl(.24, .24, .18, 20), '#f7f1e4', [0, .76, 0]], [cyl(.02, .2, .68, 6), '#565064', [0, .34, 0]]]),
  marimba: () => merge([...Array(13)].map((_, i) => [box(.075, .03, .56 - i * .022), '#a8553a', [-.54 + i * .09, .8, 0]]).concat([[box(1.2, .05, .05), '#565064', [0, .74, .16]], [box(1.2, .05, .05), '#565064', [0, .74, -.16]], [box(.05, .74, .4), '#565064', [-.55, .37, 0]], [box(.05, .74, .3), '#565064', [.55, .37, 0]]])),
};
export const drum = k => DRUM[k]();
