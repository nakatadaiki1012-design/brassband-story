// 音づくり:部員一人一人の5つの力から、その部の演奏を合成する
import { arrange, drill } from './score.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), G = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.2, up = v => clamp((v - 12) / 64);
let ctx = null, master = null, vol = .7, now = null, tools = null;
// 倍音の強さ:楽器ごとの音色
const WAVE = { f: [1, .32, .1, .03], c: [1, .06, .62, .05, .36, .04, .16, .03, .08], s: [1, .75, .55, .42, .28, .2, .13, .08], h: [1, .72, .38, .2, .09, .04], t: [.8, 1, .86, .68, .5, .36, .25, .16, .1, .06], b: [.9, 1, .75, .55, .38, .26, .16, .09], u: [1, .62, .3, .13, .05], v: [1, .42, .2, .12, .05] };
const LOUD = { f: .5, c: .62, s: .5, h: .6, t: .5, b: .55, u: 1.05, v: .5 }, ATTACK = { f: .05, c: .035, s: .03, h: .05, t: .022, b: .035, u: .045, v: .12 };
function kit(c) { // 使い回す材料
  const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const wave = {}; for (const k in WAVE) { const re = new Float32Array(WAVE[k].length + 1), im = new Float32Array(WAVE[k].length + 1); WAVE[k].forEach((v, i) => im[i + 1] = v); wave[k] = c.createPeriodicWave(re, im); }
  return { noise: n, wave };
}
function room(c, place, out) { // 場所の響き:ホールは長く、屋外はほとんど響かない
  const inp = c.createGain(), dry = c.createGain(); inp.connect(dry).connect(out); const [len, wet] = { gym: [1.7, .3], comm: [.75, .15], civic: [1.5, .26], art: [2, .31], harbor: [2.3, .33], grand: [2.8, .38], room: [.55, .16], camp: [.5, .07], yard: [.3, .05], park: [.7, .08] }[place] || [.5, .12];
  const b = c.createBuffer(2, c.sampleRate * len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.6; }
  const v = c.createConvolver(), w = c.createGain(); v.buffer = b; w.gain.value = wet; inp.connect(v).connect(w).connect(out); return inp;
}
// 各パートから3人まで(上手な人、真ん中、苦手な人)を代表にする
export function pickPlayers(list) {
  const out = [], sum = m => m.sk.reduce((a, b) => a + b, 0);
  const AS = { o: 'c', g: 'b', e: 'b', k: 'u' }; /* 新しい楽器は、近い音色の仲間として鳴らす */
  for (const k of 'fcshtbup') { const l = list.filter(m => (AS[m.inst] || m.inst) === k).sort((a, b) => sum(b) - sum(a)); if (!l.length) continue; const n = Math.min(3, l.length), use = n < 3 ? l : [l[0], l[l.length >> 1], l.at(-1)]; use.forEach(m => out.push({ k, sk: m.sk.map(up), many: Math.sqrt(l.length / n) })); }
  return out;
}
// 部の力を、ずれ・にごり・雑音・表情に変えて、鳴らす音の一覧にする
export function human(score, players, { finish = 60, unity = 40, tempo = 1, grand = false } = {}) {
  const F = clamp(finish / 90), U = clamp(unity / 75), avg = k => players.reduce((a, p) => a + p.sk[k], 0) / (players.length || 1), beat = 60 / (score.bpm * tempo * (.84 + .16 * clamp(avg(3) * .5 + F * .5))), loose = 1.25 - .75 * U;
  const me = players.map(p => { const [tone, rhy, pitch, tech, expr] = p.sk; return { ...p, tone, rhy, pitch, tech, expr, cents: G() * (3 + 46 * (1 - pitch) ** 1.2), lag: G() * .055 * (1 - rhy) * loose, wob: 5 + Math.random() * 3 }; });
  const ev = []; for (const e of score.ev) {
    const p = me[e.i], fast = e.d <= .5 ? 1.5 : 1, bad = (1 - p.tech) * (1 - F * .65) * fast; if (Math.random() < bad * .13) continue; // 音が抜ける
    const x = e.t / score.beats, arc = 1 + (Math.sin(Math.PI * ((e.t % (score.beats / 2)) / (score.beats / 2))) * .5 - .18 + (x > .5 ? .14 : 0)) * p.expr; // 表現力があると、フレーズに山ができる
    const slow = x > .87 ? (x - .87) * 1.6 * avg(4) : 0, t = Math.max(0, e.t * beat + slow + p.lag + G() * .042 * (1 - p.rhy) * loose), d = e.d * beat;
    const o = { ...p, ...e, t, d: d * (e.drum ? 1 : .72 + .24 * p.expr), v: e.v * arc * (1 + G() * .16 * (1 - p.tone)) };
    if (e.m) { o.cents = p.cents + G() * 22 * (1 - p.pitch); o.scoop = -95 * (1 - p.tone) ** 2 * Math.random(); if (Math.random() < bad * .1) o.m += Math.random() < .5 ? -1 : 2; if (Math.random() < .09 * (1 - p.tone) * (1 - p.tech)) o.crack = 1; }
    ev.push(o);
  }
  /* 仕上がった演奏の本番では、最後の音にシンバルとティンパニのロールが重なる */
  const Q = clamp((avg(0) + avg(2) + avg(4)) / 3 * .6 + F * .4); if (grand && Q > .55 && ev.length) { const last = Math.max(...ev.filter(e => !e.drum).map(e => e.t)), k = (Q - .55) / .45; for (let x = 0; x < 9; x++) ev.push({ drum: 'bass', t: Math.max(0, last - .9 + x * .1), v: (.18 + .07 * x) * (.6 + .4 * k), many: 1 }); ev.push({ drum: 'cymbal', t: last, v: .6 + .4 * k, many: 1.2 }); }
  return { ev: ev.sort((a, b) => a.t - b.t), sec: score.beats * beat + .6 };
}
function drum(c, K, o, t, out) {
  const g = c.createGain(); g.connect(out); const v = Math.max(.02, o.v * .5 * (o.many || 1)), hit = (type, f, q, len, a) => { const n = c.createBufferSource(), b = c.createBiquadFilter(), h = c.createGain(); n.buffer = K.noise; b.type = type; b.frequency.value = f; b.Q.value = q; h.gain.setValueAtTime(a * v, t); h.gain.exponentialRampToValueAtTime(.0008, t + len); n.connect(b).connect(h).connect(g); n.start(t, Math.random()); n.stop(t + len); };
  if (o.drum === 'bass') { const s = c.createOscillator(), h = c.createGain(); s.frequency.setValueAtTime(105, t); s.frequency.exponentialRampToValueAtTime(46, t + .16); h.gain.setValueAtTime(1.3 * v, t); h.gain.exponentialRampToValueAtTime(.001, t + .34); s.connect(h).connect(g); s.start(t); s.stop(t + .36); }
  else if (o.drum === 'snare') { hit('highpass', 1700, .5, .13, .5); hit('bandpass', 230, 1.2, .08, .8); } else if (o.drum === 'hat') hit('highpass', 7500, .7, .05, .32); else if (o.drum === 'ride') hit('highpass', 6200, .9, .22, .26); else if (o.drum === 'shaker') hit('highpass', 5200, .8, .045, .3);
  else if (o.drum === 'agogoH' || o.drum === 'agogoL') { const f = o.drum === 'agogoH' ? 1180 : 880; for (const [m, a] of [[1, .5], [2.76, .22]]) { const s = c.createOscillator(), h = c.createGain(); s.type = 'triangle'; s.frequency.value = f * m; h.gain.setValueAtTime(a * v, t); h.gain.exponentialRampToValueAtTime(.0008, t + .16); s.connect(h).connect(g); s.start(t); s.stop(t + .18); } } else if (o.drum === 'cymbal') hit('highpass', 4300, .4, 1.3, .42); else hit('bandpass', 1500, 1.6, .07, 1.3);
}
function note(c, K, o, t, out) {
  if (o.drum) return drum(c, K, o, t, out);
  const k = o.role === 'voice' ? 'v' : o.k, f = 440 * 2 ** ((o.m - 69) / 12), s = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(), end = t + Math.max(.09, o.d), a = Math.min(ATTACK[k] * (1.7 - .7 * o.tone), o.d * .4), v = Math.max(.004, .15 * LOUD[k] * o.v * o.many);
  s.setPeriodicWave(K.wave[k]); s.frequency.value = f; s.detune.setValueAtTime(o.cents + (o.scoop || 0), t); if (o.scoop) s.detune.linearRampToValueAtTime(o.cents, t + .12); if (o.crack) { s.detune.setValueAtTime(o.cents + 700, t + .03); s.detune.setValueAtTime(o.cents, t + .1); }
  // 未熟な音は細くふるえ、上手な音は芯があって豊か
  lp.type = 'lowpass'; const br = f * (2.2 + 4.6 * o.tone) + 350; lp.frequency.setValueAtTime(br * .5, t); lp.frequency.linearRampToValueAtTime(Math.min(11000, br), t + a * 2); lp.Q.value = .9 + 2.6 * (1 - o.tone);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); if (o.d > .3) { const w = (1 - o.tone) * .3; for (let q = t + a + .1; q < end - .1; q += .11) g.gain.linearRampToValueAtTime(v * (1 + (Math.random() - .5) * w + o.expr * .16 * Math.sin(Math.PI * (q - t) / o.d)), q); } g.gain.setValueAtTime(v, Math.max(t + a, end - .05)); g.gain.linearRampToValueAtTime(0, end + .05);
  if (o.expr > .45 && o.d > .55 && k !== 'c') { const l = c.createOscillator(), h = c.createGain(); l.frequency.value = o.wob; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(15 * o.expr, t + .45); l.connect(h).connect(s.detune); l.start(t); l.stop(end + .06); }
  /* 上手な音は、舞台の左右に広がり、何人もの音が1つにとけ合って厚く鳴る */
  let dst = out; if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = PAN[k] ?? 0; pn.connect(out); dst = pn; }
  s.connect(lp).connect(g).connect(dst); s.start(t); s.stop(end + .06);
  if (o.tone > .5 && o.role !== 'voice' && o.d > .18) { const rich = (o.tone - .5) * 2; for (const dc of [7, -6]) { const s2 = c.createOscillator(), g2 = c.createGain(); s2.setPeriodicWave(K.wave[k]); s2.frequency.value = f; s2.detune.value = o.cents + dc * (1.2 - .5 * rich); g2.gain.value = .3 * rich; s2.connect(g2).connect(lp); s2.start(t); s2.stop(end + .06); } }
  if (o.tone < .6 && o.role !== 'voice') { const n = c.createBufferSource(), b = c.createBiquadFilter(), h = c.createGain(); n.buffer = K.noise; b.type = 'bandpass'; b.frequency.value = Math.min(6000, f * 3); b.Q.value = .8; h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(v * .55 * (.6 - o.tone), t + .02); h.gain.linearRampToValueAtTime(0, end); n.connect(b).connect(h).connect(out); n.start(t, Math.random()); n.stop(end + .02); }
}
const PAN = { f: -.5, c: -.25, s: .15, h: .4, t: .55, b: .3, u: -.1, p: -.6, v: 0 };
const level = players => 1.75 / Math.sqrt(Math.max(3, players.reduce((a, p) => a + p.many ** 2, 0))) * (1 + Math.min(.35, players.length * .012));
function chain(c, to) { const m = c.createGain(), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; k.attack.value = .006; k.release.value = .2; m.connect(k).connect(to); return m; }

export function unlock() { // 画面に触れたときに音を使えるようにする
  if (!vol) return; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); tools = kit(ctx); master = chain(ctx, ctx.destination); master.gain.value = vol; } if (ctx.state !== 'running' && !document.hidden) ctx.resume(); } catch { ctx = null; }
}
export const setVolume = v => { vol = v; if (master) master.gain.setTargetAtTime(v, ctx.currentTime, .03); if (!v) stop(); else unlock(); };
export const getVolume = () => vol;
const ready = () => vol > 0 && ctx && ctx.state === 'running';
export function stop(fade = .35) { const n = now; now = null; if (!n) return; clearInterval(n.timer); try { n.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3); } catch {} setTimeout(() => n.g.disconnect(), fade * 1000 + 2600); }
function begin(score, players, o) {
  stop(.15); const h = human(score, players, o); if (!ready() || !players.length) return h.sec; const g = ctx.createGain(); g.gain.value = level(players); g.connect(master); const inp = room(ctx, o.place, g), t0 = ctx.currentTime + .12; let i = 0;
  const feed = () => { while (i < h.ev.length && t0 + h.ev[i].t < ctx.currentTime + .9) { const e = h.ev[i++], t = t0 + e.t; if (t > ctx.currentTime - .02) note(ctx, tools, e, Math.max(t, ctx.currentTime), inp); } if (i >= h.ev.length) clearInterval(me.timer); }, me = now = { g }; feed(); if (i < h.ev.length) me.timer = setInterval(feed, 220); return h.sec;
}
// 曲を演奏する。戻り値は曲の長さ(秒)
export function play(id, members, o = {}) { const l = pickPlayers(members); return begin(arrange(id, l), l, o); }
export function practice(kind, members, o = {}) { const l = pickPlayers(members); return begin(drill(kind, l), l, o); }
function noise(type, f, q, len, v, shape) { if (!ready()) return; const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; n.buffer = tools.noise; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); shape(g.gain, t, len, v); n.connect(b).connect(g).connect(master); n.start(t, Math.random()); n.stop(t + len + .1); }
export function applause(q = 60) { // 出来がよいほど、長く大きな拍手
  if (!ready()) return; const k = clamp(q / 80, .12), len = 1 + k * 2.6, c = Math.round(35 + k * 150), t = ctx.currentTime, g = ctx.createGain(); g.gain.value = .16 + k * .2; g.connect(master);
  for (let i = 0; i < c; i++) { const x = Math.random() ** .9 * len; drum(ctx, tools, { drum: 'clap', v: (.25 + Math.random() * .5) * (1 - x / len * .8) }, t + x, g); }
}
export function cheer(big = true) { noise('bandpass', 950, .7, big ? 2.6 : 1.3, big ? .3 : .1, (g, t, l, v) => { g.linearRampToValueAtTime(v, t + .25); g.linearRampToValueAtTime(v * .6, t + l * .6); g.linearRampToValueAtTime(0, t + l); }); }
/* 力が伸びたときの、小さなチャイム。n:音の数(1〜4) */
export function chime(n = 2) { [76, 79, 84, 88].slice(0, n).forEach((m, i) => setTimeout(() => blip(m, .16), i * 85)); }
/* 結果発表のドラムロール */
export function roll(sec = 1.8) { if (!ready()) return; const t = ctx.currentTime; for (let x = 0; x < sec; x += .055) drum(ctx, tools, { drum: 'snare', v: .25 + .5 * x / sec }, t + x, master); drum(ctx, tools, { drum: 'cymbal', v: 1 }, t + sec, master); drum(ctx, tools, { drum: 'bass', v: 1.2 }, t + sec, master); }
/* 喜びのファンファーレ。big:大きな喜び */
export function fanfare(big = false, at = 0) { if (!ready()) return; const t = ctx.currentTime + at, tone = (m, a, d, v = .2) => { const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(v, t + a + .03); g.gain.setValueAtTime(v, t + a + d - .08); g.gain.linearRampToValueAtTime(0, t + a + d); lp.connect(g).connect(master); for (const dc of [-5, 5]) { const s = ctx.createOscillator(); s.setPeriodicWave(tools.wave.t); s.frequency.value = 440 * 2 ** ((m - 69) / 12); s.detune.value = dc; s.connect(lp); s.start(t + a); s.stop(t + a + d + .05); } };
  const L = big ? [[60, 0, .16], [60, .17, .08], [60, .26, .08], [64, .35, .2], [67, .56, .2], [72, .78, 1.3], [67, .78, 1.3], [64, .78, 1.3], [76, 1.0, 1.1]] : [[60, 0, .12], [64, .13, .12], [67, .26, .12], [72, .4, .7], [67, .4, .7]]; for (const [m, a, d] of L) tone(m, a, d, big ? .13 : .12); if (big) drum(ctx, tools, { drum: 'cymbal', v: 1.1 }, t + .78, master); }
/* ミニゲームで鳴らす1つの音。止めるための関数を返す */
export function blip(midi, len = .3, kind = 'tone') {
  if (!ready()) return () => {}; const t = ctx.currentTime; if (kind !== 'tone') { drum(ctx, tools, { drum: kind, v: midi || .8 }, t, master); return () => {}; }
  const s = ctx.createOscillator(), g = ctx.createGain(); s.type = 'triangle'; s.frequency.value = 440 * 2 ** ((midi - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .03); if (len) g.gain.setTargetAtTime(0, t + len, .05); s.connect(g).connect(master); s.start(t); if (len) s.stop(t + len + .4);
  return () => { const e = ctx.currentTime; g.gain.setTargetAtTime(0, e, .04); try { s.stop(e + .3); } catch {} };
}
export function bat() { if (!ready()) return; const t = ctx.currentTime; for (const [f, v] of [[2350, .3], [3480, .2], [5210, .1]]) { const s = ctx.createOscillator(), g = ctx.createGain(); s.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); s.connect(g).connect(master); s.start(t); s.stop(t + .42); } drum(ctx, tools, { drum: 'clap', v: 1 }, t, master); }
// 確認用:実際に鳴らさずに音のデータを作る
export async function render(id, members, o = {}) { const l = pickPlayers(members), h = human(arrange(id, l), l, o), c = new OfflineAudioContext(2, Math.ceil((h.sec + 1) * 32000), 32000), g = c.createGain(), K = kit(c); g.gain.value = level(l); g.connect(chain(c, c.destination)); const inp = room(c, o.place, g); h.ev.forEach(e => note(c, K, e, e.t + .05, inp)); return { buf: await c.startRendering(), h }; }
if (typeof document !== 'undefined') { for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, unlock, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { stop(.05); ctx.suspend(); } else ctx.resume(); }); }
