// 3Dの表示:場所の切り替え、カメラ、音符、部員を押したときの判定
import * as T from '../vendor/three.module.min.js';
import { buildRoom, stand } from './room.js';
import { buildPark } from './park.js';
import { buildYard, buildCamp, buildRooms, buildArena } from './stage.js';
import { buildHall, isHall } from './hall.js';
import { buildBand, depth } from './band.js';
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = document.getElementById('view');
let renderer, scene, cam, hemi, sun, room, band, place = '', size = 6, ratio = 1, evening = false, mode = 'idle', focus = null, shot = 'front', onTap = () => {}, onFrame = () => {}, onFps = () => {}, onSwipe = () => {};
const YARDS = ['spring', 'summer', 'xmas'];
let push = 0; // ホールに入った直後、引いた位置から近づく
const view = { yaw: 0, zoom: 1 }, notes = [], P = new T.Vector3(), SP = new T.Vector3(), SQ = new T.Vector3(); const mark = new T.Mesh(new T.ConeGeometry(.17, .34, 4), new T.MeshBasicMaterial({ color: 0xffc83d, fog: false })); mark.rotation.x = Math.PI; mark.visible = false; const glow = new T.PointLight(0xfff0b8, 0, 3.4, 1.2), ring = new T.Mesh(new T.RingGeometry(.42, .62, 40), new T.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide })), halo = new T.Mesh(new T.CircleGeometry(.42, 40), new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: .35, blending: T.AdditiveBlending, depthWrite: false, fog: false })); ring.rotation.x = halo.rotation.x = -Math.PI / 2; ring.visible = halo.visible = false; /* 話している人を光らせる */ let spotM = null, sp = 0; /* 会話で話している人に寄る */

export function init(o) {
  onTap = o.tap; onFrame = o.frame; onFps = o.fps; onSwipe = o.swipe || onSwipe;
  renderer = new T.WebGLRenderer({ canvas: V, antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  ratio = Math.min(devicePixelRatio || 1, 2); scene = new T.Scene(); cam = new T.PerspectiveCamera(26, 1, 1, 200); hemi = new T.HemisphereLight(); sun = new T.DirectionalLight();
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 }); Object.assign(sun.shadow, { normalBias: .06, bias: -.0005, radius: 3 });
  sun.position.set(6, 18, 11); scene.add(hemi, sun, sun.target);
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(22, 48, 14, 10, -.4, 0, 7); x.fill(); x.fillRect(31, 8, 5, 40); x.beginPath(); x.moveTo(34, 8); x.quadraticCurveTo(56, 18, 48, 34); x.quadraticCurveTo(48, 22, 34, 20); x.fill();
  const map = new T.CanvasTexture(c); for (let i = 0; i < 12; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, color: ['#e8503a', '#f5a623', '#3d8fc9'][i % 3], depthWrite: false })); s.scale.setScalar(.5); s.userData = { p: i / 12 }; scene.add(s); notes.push(s); }
  addEventListener('resize', fit);
}
function light() { light0(); hemiBase = hemi.intensity; auraK = 0; }
function light0() {
  const k = room.air; if (k) { scene.background = new T.Color(k.bg); scene.fog = new T.Fog(k.fog, 62, 120); sun.color.set(k.sun); sun.intensity = k.s; hemi.color.set(k.sky); hemi.groundColor.set(k.land); hemi.intensity = k.h; return; }
  const e = evening;
  scene.background = new T.Color(e ? '#f8b98c' : '#d4eefa'); scene.fog = new T.Fog(scene.background, 62, 120);
  sun.color.set(e ? '#ffb888' : '#ffeecb'); sun.intensity = e ? 1.9 : 2.05; hemi.color.set(e ? '#ffe2dc' : '#fffaf0'); hemi.groundColor.set(e ? '#c8a6b8' : '#f3d2b0'); hemi.intensity = e ? 1.38 : 1.55; /* あたたかい日ざし。かげもやわらかい色になる */
  if (room.glass) { room.glass.color.set(e ? '#ffcf96' : '#e6f6ff'); room.beam.color.set(e ? '#ffab4d' : '#fff1b8'); room.beam.opacity = e ? .5 : .3; }
}
export function setTime(e) { evening = e; light(); fit(); }
export const getTime = () => evening;
// where: room(0〜2の段階) hall yard  roster: 部員の一覧、または見え方を試す人数
export function setScene(where, roster, o = {}) {
  spotM = null; sp = 0; mark.visible = ring.visible = halo.visible = false; glow.intensity = 0;
  if (Array.isArray(roster)) roster = roster.slice(0, 70); shot = 'front'; room?.shot?.(shot); const far = where === 'park' ? depth(roster) : 0; if (far) stand();
  const key = where === 'room' ? 'room' + (Array.isArray(roster) ? (roster.length > 34 ? 2 : roster.length > 20 ? 1 : 0) + '-' + Math.min(12, o.trophies || 0) + '-' + Math.min(9, o.grow || 0) : '2-6-0') : where + (far || '') + (where === 'arena' && o.hall?.big ? 'big' : '') + (isHall(where) ? JSON.stringify(o.hall || 0) + (roster.length > 13) : '');
  if (key !== place) { if (room) { scene.remove(room.group); room.dispose(); } place = key; room = isHall(where) ? buildHall(where, { n: roster.length, ...o.hall }) : where === 'park' ? buildPark(far) : where === 'arena' ? buildArena(o.hall) : YARDS.includes(where) ? buildYard(where) : where === 'camp' ? buildCamp() : where === 'rooms' ? buildRooms() : buildRoom(+key[4], +key.split('-')[1], +key.split('-')[2]); scene.add(room.group); push = room.hall && !still ? 1 : 0; light(); }
  if (band) { scene.remove(band.group); band.dispose(); }
  const how = { park: where === 'park', winter: !!o.winter, aide: where === 'room' && !o.solo, walk: where === 'room', rooms: where === 'rooms', march: where === 'arena' }; band = Array.isArray(roster) ? buildBand(roster.length, roster, how) : buildBand(roster, null, how); size = Array.isArray(roster) ? roster.length : roster; scene.add(band.group); if (o.solo) band.teacher.root.scale.setScalar(0); fit();
}
export const setShot = s => { shot = s; if (room.hall && !still) push = .5; room.shot?.(s); fit(); }; // front:部員を正面から field:部員の後ろからグラウンドを見る
export const park = () => room.park ? room : null;
export function setMode(m, f = null) { mode = m; focus = f; }
export const load = () => ({ ...renderer.info.render, ...renderer.info.memory });
let paused = false; export const pause = b => { paused = !!b; }; /* 3Dが絵にかくれている間は、描くのを休む */
export const hall = () => room.hall ? room : null;
export function fit() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); aim(); }
const LT = new T.Vector3(), OFF = new T.Vector3(), look = (x, y, z) => { LT.set(x, y, z); cam.lookAt(x, y, z); };
/* ホールと野球場でも、話している人に寄る:見る先をその人へ移し、カメラを近づける */
function aim() {
  aim0(); const far = room?.hall || room?.park && shot === 'field'; if (!far || sp <= 0) return;
  const z = sp * sp * (3 - 2 * sp); OFF.copy(cam.position).sub(LT); const d = OFF.length(), near = Math.min(d, room.hall ? 14 : 13), tall = innerHeight > innerWidth * 1.2; LT.lerp(SQ.copy(SP).setY(SP.y - (room.hall ? (tall ? .5 : 0) : tall ? 1.6 : .4)), z); cam.position.copy(LT).addScaledVector(OFF, (d + (near - d) * z) / d); if (room.hall && shot !== 'house') cam.position.y += 4.5 * z; cam.lookAt(LT);
}
function aim0() {
  const w = innerWidth, h = innerHeight; cam.aspect = w / h; const tall = h > w * 1.2, field = room?.park && shot === 'field'; cam.fov = field ? (tall ? 42 : 36) : 26; const t = Math.tan(cam.fov * Math.PI / 360);
  if (room?.hall) return hallView(w, h, tall);
  const wide = room?.arena ? 19 : size < 12 ? 9.6 : size < 22 ? 11 : size < 41 ? 12.6 : 14.5, c = room?.arena ? -.6 : size < 12 ? .9 : size < 22 ? .4 : size < 41 ? -.6 : -1.4, d = Math.max(14 / (2 * t), wide / (2 * t * cam.aspect)) / view.zoom, yaw = Math.PI / 4 + view.yaw, pitch = room?.park ? (tall ? .5 : .44) : tall ? .76 : .68;
  if (field) { const back = tall ? 25 : 19, q = back / Math.SQRT2; cam.position.set(c - q + view.yaw * 14, tall ? 20 : 15.5, c - q - view.yaw * 14); look(c + 15, tall ? 0 : -1, c + 15); scene.fog.near = 90; scene.fog.far = 190; cam.setViewOffset(w, h, 0, 0, w, h); return cam.updateProjectionMatrix(); }
  const z = sp * sp * (3 - 2 * sp), cx = c + (SP.x - c) * z, cz = c + (SP.z - c) * z, D = d / (1 + 1.7 * z);
  cam.position.set(cx + Math.sin(yaw) * Math.cos(pitch) * D, .4 + Math.sin(pitch) * D, cz + Math.cos(yaw) * Math.cos(pitch) * D); scene.fog.near = D + 18; scene.fog.far = D + 70;
  cam.lookAt(cx, (room?.park ? 2.4 : .4) + z * .6, cz); cam.setViewOffset(w, h, 0, (tall ? -h * .03 : Math.min(30, h * .03)) + z * h * (tall ? .2 : .14), w, h); cam.updateProjectionMatrix();
}
// ホールの見方。front:客席から舞台へ house:舞台の奥から客席へ
function hallView(w, h, tall) {
  const e = push * push * (3 - 2 * push), at = (x, y, z) => [3.4 + (x + z) * Math.SQRT1_2, y, 3.4 + (z - x) * Math.SQRT1_2];
  if (shot === 'house') { cam.fov = tall ? 50 : 38; const n = size < 12 ? -12 : size < 22 ? -14 : -17.5; cam.position.set(...at(view.yaw * 16, (tall ? 11.5 : 9) - e * 1.5, (tall ? n - 2 : n) - e * 1.5)); look(...at(-view.yaw * 6, tall ? 1.6 : 2, 15)); scene.fog.near = 90; scene.fog.far = 190; cam.setViewOffset(w, h, 0, 0, w, h); return cam.updateProjectionMatrix(); }
  cam.fov = 26; const t = Math.tan(13 * Math.PI / 180), wide = (size < 12 ? 11.5 : size < 22 ? 13 : size < 41 ? 14.2 : 16) * (1 + e * .4), z = size < 12 ? -3 : size < 22 ? -3.6 : size < 41 ? -4.6 : -5.6, d = Math.max((size < 22 ? 17 : 20) * (1 + e * .35) / (2 * t), wide / (2 * t * cam.aspect)) / view.zoom, yaw = view.yaw * .62, p = tall ? .5 : .42;
  cam.position.set(...at(Math.sin(yaw) * Math.cos(p) * d, 2 + Math.sin(p) * d, z + Math.cos(yaw) * Math.cos(p) * d)); scene.fog.near = d + 40; scene.fog.far = d + 120; cam.far = 320; look(...at(0, 2, z)); cam.setViewOffset(w, h, 0, tall ? h * .06 : -h * .02, w, h); cam.updateProjectionMatrix();
}
export const clap = q => room.clap?.(q);
/* 演奏の出来(0〜1)。良いほど、音符が増えて金色になり、舞台があたたかく光り、客席がゆれる */
let shine = .5, auraK = 0, hemiBase = 1.5;
export function setShine(q) { shine = Math.max(0, Math.min(1, q)); room.feel?.(shine); notes.forEach((n, i) => { n.material.color.set(shine > .72 ? ['#f4b733', '#ffe08a', '#f08a3a'][i % 3] : ['#e8503a', '#f5a623', '#3d8fc9'][i % 3]); n.scale.setScalar(.38 + shine * .3); }); }
/* 1人だけ、しばらく喜ばせる */
export const cheer = (id, sec = 2.6) => { const m = find(id); if (m) m.cheer = performance.now() / 1000 + sec; };
export const zoomBy = k => { view.zoom = Math.max(.7, Math.min(2.6, view.zoom * k)); fit(); };
export function screen(m, y) { m.head.getWorldPosition(P); P.y += y; P.project(cam); return [(P.x + 1) / 2 * innerWidth, (1 - P.y) / 2 * innerHeight]; }
export function spot(c) { const id = c?.id, old = spotM; spotM = !c || !band ? null : id === 'teacher' ? (band.teacher.root.scale.x ? band.teacher : null) : id === 'hinata' ? band.hero : id === 'usami' ? band.members.find(m => m.aide) : /^m\d/.test(id) ? find(+id.slice(1)) : null; spotM ||= null; if (spotM && (!old || still)) spotM.root.getWorldPosition(SP); if (still) { sp = spotM ? 1 : 0; aim(); } }
export const find = id => band.members.find(m => m.data && m.data.id === id);

const ptr = new Map(); let moved = 0, pinch = 0, swipe = 0;
export const spotting = () => !!spotM, order = () => band.members.filter(m => m.data && m.root.scale.x).map(m => m.data.id); /* order:席のならび順(となりの人へ移るため) */
V.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); V.setPointerCapture(e.pointerId); if (ptr.size === 1) moved = swipe = 0; pinch = 0; });
V.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0]; swipe += dx; moved += Math.abs(dx) + Math.abs(e.clientY - o[1]); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(d / pinch); pinch = d; moved = 99; } else if (moved > 6 && !spotM) { view.yaw = Math.max(-.55, Math.min(.55, view.yaw - dx * .005)); fit(); }
});
const up = e => {
  if (ptr.delete(e.pointerId) && e.type === 'pointerup' && moved < 8 && !ptr.size) { let best = null, bd = 34; for (const m of band.members) { const [u, v] = screen(m, -.25), d = Math.hypot(u - e.clientX, v - e.clientY); if (d < bd) { bd = d; best = m; } } onTap(!best ? null : best === band.teacher ? 'teacher' : best.data); }
  else if (e.type === 'pointerup' && !ptr.size && spotM && Math.abs(swipe) > 40) onSwipe(swipe < 0 ? 1 : -1); /* 人に寄っているときの横スワイプは、となりの人へ */
  pinch = 0;
};
V.addEventListener('pointerup', up); V.addEventListener('pointercancel', up);
V.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });

let last = 0, slow = 0, acc = 0, frames = 0;
export function run(getMood) {
  const loop = ms => {
    requestAnimationFrame(loop); if (paused) { last = ms; return; } const raw = (ms - last) / 1000, dt = Math.max(0, Math.min(.05, raw)), playing = ['ensemble', 'march', 'tone', 'sing', 'part', 'solo'].includes(mode) && !still; last = ms;
    band.update(ms / 1000, dt, { mode, focus, ...getMood(), still, hold: spotM });
    for (const n of notes) { const u = n.userData; u.p += dt * .42; if (u.p > 1) { u.p -= 1; const l = band.members.filter(m => m.inst && m.play > .5); u.m = l[Math.random() * l.length | 0]; } n.visible = !!(playing && u.m && band.members.includes(u.m)) && notes.indexOf(n) < 3 + shine * 9.5; if (n.visible) { const r = u.m.root.position; n.position.set(r.x + Math.sin(u.p * 6 + u.m.seed * 9) * .22, r.y + 1.7 + u.p * 1.5, r.z); n.material.opacity = Math.min(1, u.p * 6) * (1 - u.p); } }
    { if (!mark.parent) scene.add(mark, glow, ring, halo); mark.visible = ring.visible = halo.visible = !!spotM; glow.intensity = spotM ? 1.8 + (still ? 0 : Math.sin(ms / 300) * .4) : 0; if (spotM) { spotM.root.getWorldPosition(ring.position); ring.position.y += .04; halo.position.copy(ring.position); const k = still ? 1 : 1 + Math.sin(ms / 300) * .08; ring.scale.setScalar(k); spotM.head.getWorldPosition(glow.position); glow.position.y += .5; glow.position.x += .5; glow.position.z += .5; } if (spotM) { spotM.head.getWorldPosition(mark.position); mark.position.y += .78 + (still ? 0 : Math.abs(Math.sin(ms / 260)) * .12); mark.rotation.y = still ? 0 : ms / 500; }
      const goal = spotM ? 1 : 0; if (spotM) { spotM.root.getWorldPosition(SQ); if (SQ.distanceTo(SP) > .01) { SP.lerp(SQ, Math.min(1, dt * 5)); aim(); } } if (sp !== goal) { sp += Math.sign(goal - sp) * Math.min(Math.abs(goal - sp), dt * 1.8); aim(); } }
    if (push > 0 && room.hall) { push = Math.max(0, push - dt / 4.5); aim(); }
    { const on = playing && mode === 'ensemble' && shine > .55, to = on ? (shine - .5) * .7 * (1 + Math.sin(ms / 420) * .1) : 0; if (auraK || to) { auraK += (to - auraK) * Math.min(1, dt * 2); if (Math.abs(auraK) < .002 && !to) auraK = 0; hemi.intensity = hemiBase * (1 + auraK); } } /* 良い演奏では、舞台が明るくなる(今ある光を強めるだけなので、重くならない) */
    room.update?.(ms / 1000, playing, still); renderer.render(scene, cam); onFrame();
    if (raw > 0 && raw < 1) { acc += raw; frames++; }
    if (acc > 1.5) { const f = frames / acc; onFps(f); acc = frames = 0; slow = f < 28 ? slow + 1 : 0; if (slow > 1) { slow = 0; if (ratio > 1) { ratio = 1; fit(); } else sun.castShadow = false; } }
  };
  requestAnimationFrame(t => { last = t; loop(t); });
}
