// ゲームの計算(画面とは切り離してある)
import { SONGS, TUNES, EVENTS, CONTESTS, WHEN, SKILLS, HALLS, TRAITS, PARTS } from './data.js';
const R = Math.random, clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : 0;
const rnd = (a, b) => a + R() * (b - a), pickOne = a => a[R() * a.length | 0];
const NAMES = '青木 石田 上野 大西 風間 北川 久保 小松 坂口 白石 杉本 高瀬 千葉 辻 遠山 中原 西田 野口 浜田 平野 藤井 星野 松永 三浦 村上 森下 矢野 横山 吉岡 和田'.split(' ');
const JOINERS = 'cbpshtcfuhbstcpc', TR = Object.keys(TRAITS);
export const weekName = w => `${(Math.floor(w / 4) + 3) % 12 + 1}月${w % 4 + 1}週`;
export const skill = m => mean(m.sk);
export const song = S => SONGS.find(s => s.id === S.song);

function member(S, inst, grade, lo, hi, o = {}) {
  const id = S.next++, free = NAMES.filter(n => !S.members.some(m => m.name === n) && !S.quits.includes(n));
  return { id, name: pickOne(free), inst, grade, trait: pickOne(TR), sk: SKILLS.map(() => rnd(lo, hi)), mood: rnd(48, 66), tired: 15, low: 0, stage: 0, hair: R() * 6 | 0, style: R() * 6 | 0, ...o };
}
export function newGame() {
  const S = { v: 5, w: 0, next: 0, members: [], quits: [], song: null, piece: 0, unity: 16, tunes: { school: 38 }, rep: 10, image: 20, trust: 20, invite: 0, ads: 0, money: 150000, fee: 2000, ledger: [], accept: {}, done: {}, lesson: {}, spoke: false, contests: [], concert: null, hot: 't', seen: {} };
  [['c', 3], ['t', 2], ['s', 3], ['u', 3], ['f', 2], ['p', 3]].forEach(([i, g]) => S.members.push(member(S, i, g, 14, 26, i === 't' ? { hero: true, name: '水野 ひなた', trait: 'shy', sk: [32, 24, 26, 25, 30], mood: 58 } : {})));
  S.members.forEach(m => m.start = skill(m)); S.ledger.push([0, '学校の予算', 150000]);
  return S;
}
export function pay(S, name, yen) { yen = Math.round(yen); if (!yen) return; S.money += yen; S.ledger.push([S.w, name, yen]); }

// ---- 部全体の力 ----
// 各能力は「平均7割+苦手な3分の1の平均3割」。うまい子だけでは良い演奏にならない
export function band(S) {
  return SKILLS.map((_, k) => { const a = S.members.map(m => m.sk[k]).sort((x, y) => x - y); return mean(a) * .7 + mean(a.slice(0, Math.max(1, Math.ceil(a.length / 3)))) * .3; });
}
export const power = S => sum(S.members.map(skill));               // 総合力=全員の腕前の合計
export const avgOf = (S, k) => mean(S.members.map(m => m[k]));

// 曲との相性。総合力は「曲が必要とする量」に届けば十分で、多すぎても点は増えない
export function fit(S, g) {
  const b = band(S), W = sum(g.w), n = S.members.length, full = Math.min(1, power(S) / g.power);
  const gaps = b.map((v, i) => v - g.need[i]), each = gaps.map(d => d >= 0 ? Math.min(6, d * .3) : Math.max(-22, d * .75));
  const match = sum(each.map((v, i) => v * g.w[i])) / W, short = sum(gaps.map((d, i) => Math.max(0, -d) * g.w[i])) / W;
  const thin = -(1 - full) * 16, mud = -Math.min(10, Math.max(0, n - g.size[1]) * .7), key = S.members.some(m => m.inst === g.key) ? 0 : -6;
  const ability = sum(b.map((v, i) => v * g.w[i])) / W, dull = g.lv === 1 && ability > 45 ? -4 : 0;
  const reach = short > 15 ? 3 : short > 7 ? 2 : short > 2.5 ? 1 : 0; // 3=身の丈に合わない
  return { b, gaps, match, short, thin, mud, key, dull, ability, full, reach, bonus: [0, 3, 6, 8, 10][g.lv - 1], cap: clamp(ability + 45 - g.lv * 5 - short * .6),
    label: dull ? 'ものたりない' : reach < 2 && full < .6 ? '響きが足りない' : reach < 2 && mud < -5 ? '人数が多すぎる' : ['ぴったり', '少し挑戦', '背伸びしている', '身の丈に合わない'][reach] };
}
export function contestScore(S, extra = 0) {
  const g = song(S), f = fit(S, g), nerve = mean(S.members.map(m => m.trait === 'stage' ? 3 : m.trait === 'shy' ? -4 + Math.min(4, m.stage) : 0)) * 2;
  const parts = [['出演者の力', f.ability * .45], ['まとまり', S.unity * .2], ['曲の完成度', S.piece * .35], ['曲の難しさ', f.bonus], [f.match >= 0 ? '持ち味が曲に合った' : '曲に力が届かなかった', f.match]];
  if (f.thin < -.5) parts.push(['響きが薄かった', f.thin]); if (f.mud) parts.push(['人数が多く、音が濁った', f.mud]); if (f.key) parts.push([`${PARTS[g.key]}がいなかった`, f.key]); if (f.dull) parts.push(['曲がやさしすぎた', f.dull]);
  if (Math.abs(nerve) > .3) parts.push(['本番の度胸', nerve]); const t = (avgOf(S, 'mood') - 55) * .06 - Math.max(0, avgOf(S, 'tired') - 45) * .15; parts.push(['やる気と疲れ', t]); if (extra) parts.push(['本番の判断', extra]);
  return { score: clamp(sum(parts.map(p => p[1]))), parts, fit: f };
}
export function judge(S, i, score) {
  const c = CONTESTS[i], gauss = () => (R() + R() + R() + R() - 2) * 1.7;
  const names = i === 3 ? ['北嶺', '白鳥台', '港南第一', '桜ヶ岡', '青雲', '東雲', '緑が原', '清流'] : ['緑が原', '東雲', '北川台', '港南第一', '桜ヶ岡', '清流', '西山', '白鳥台'];
  const all = names.map((n, k) => ({ name: n + '高校', score: clamp(c.mean + gauss() * c.sd * 1 + (k < 2 ? 2 : 0)) })).concat({ name: 'わたしたち', me: true, score }).sort((a, b) => b.score - a.score);
  const rank = all.findIndex(x => x.me) + 1, gold = i === 3 ? 88 : c.mean + 2, medalOf = s => s >= gold ? '金賞' : s >= gold - 9 ? '銀賞' : '銅賞';
  all.forEach((x, k) => { x.medal = medalOf(x.score); x.go = i < 3 && k < c.pass && x.medal !== '銅賞'; });
  const me = all[rank - 1]; S.contests.push({ i, score, medal: me.medal, go: me.go, rank });
  const d = me.medal === '金賞' ? 9 : me.medal === '銀賞' ? 3 : -2; S.rep = clamp(S.rep + d + (me.go ? 6 : 0)); S.members.forEach(m => { m.mood = clamp(m.mood + (me.go ? 8 : me.medal === '金賞' ? -2 : -5)); m.stage++; });
  return { all, rank, me };
}

// ---- 毎週の練習 ----
export const FAIL = S => { const t = avgOf(S, 'tired'); return t >= 70 ? 30 : t >= 50 ? 10 : 0; };
function grow(S, m, k, v) {
  const t = m.trait === 'hard' ? 1.15 : m.trait === 'rival' && S.members.filter(x => x.inst === m.inst).length > 1 ? 1.12 : 1;
  m.sk[k] = clamp(m.sk[k] + v * t * (.55 + m.mood / 110) * (m.tired > 70 ? .5 : m.tired > 50 ? .8 : 1) * Math.max(.15, 1.4 - m.sk[k] / 62) * (S.lesson[m.inst] > S.w ? 1.2 : 1));
}
const feel = (m, v) => m.mood = clamp(m.mood + v * (m.trait === 'calm' ? .5 : 1), m.hero ? 25 : 0);
const tire = (m, v) => m.tired = clamp(m.tired + v * (m.trait === 'hard' && v > 0 ? 1.2 : 1));

export const FLAT = { // 効果の大きさ。sk=[音色,リズム感,音程,技術,表現力]
  tone: { sk: [4.6, .4, 1, .4, .4], mood: -2, tired: 5 }, rhythm: { sk: [.4, 4.6, .4, 1, .4], mood: -1, tired: 5 }, pitch: { sk: [.8, .4, 4.6, 0, .8], mood: 0, tired: 2, unity: 1.5 },
  scale: { sk: [.8, .8, .4, 4.6, 0], mood: -2, tired: 6 }, listen: { sk: [.4, .4, .4, 0, 4.4], mood: 2, tired: 1 },
  part: { mood: 0, tired: 5 }, section: { sk: [.5, .5, .8, .5, .5], unity: 5, piece: 7, mood: 0, tired: 6 }, ensemble: { sk: [.4, .5, .4, .5, .7], unity: 3.5, piece: 11, mood: 1, tired: 8 },
  rest: { mood: 6, tired: -24 }, invite: { mood: 1, tired: 4 }, bazaar: { mood: 1, tired: 6 }, ads: { mood: 1, tired: 4 }, proPart: { mood: 3, tired: 4 }, proBand: { sk: [1, 1, 1.6, .6, 2.4], unity: 6, piece: 10, mood: 3, tired: 7 },
};
export function practice(S, id, opt) {
  const E = FLAT[id], bad = R() * 100 < (E.tired < 0 || ['invite', 'bazaar', 'ads'].includes(id) ? 0 : FAIL(S)), k = bad ? .5 : 1, n = S.members.length, notes = [];
  const small = clamp(Math.sqrt(18 / n), .6, 1.4); // 少人数ほど、まとまりやすい
  const before = { p: S.piece, u: S.unity };
  for (const m of S.members) {
    E.sk?.forEach((v, i) => grow(S, m, i, v * k));
    if (id === 'part' || id === 'proPart') {
      if (m.inst === opt) { const o = [0, 1, 2, 3, 4].sort((a, b) => m.sk[a] - m.sk[b]), v = (id === 'proPart' ? 8 : 5.5) * (S.hot === opt ? 1.35 : 1); grow(S, m, o[0], v * k); grow(S, m, o[1], v * k); o.slice(2).forEach(i => grow(S, m, i, v * .4 * k)); feel(m, 2); }
      else grow(S, m, [...m.sk.keys()].sort((a, b) => m.sk[a] - m.sk[b])[0], 1.8 * k); // ほかの部員は個人練習
    }
    feel(m, bad ? -5 : E.mood); tire(m, E.tired);
  }
  if (id === 'part') S.prep = S.w; if (id === 'section') S.prep = S.w;
  const ready = S.prep != null && S.w - S.prep <= 2 || id === 'proBand';
  if (E.unity) S.unity = clamp(S.unity + E.unity * small * k * (1.2 - S.unity / 100) * (id === 'ensemble' && !ready ? .6 : 1));
  if (['ensemble', 'proBand', 'section', 'part'].includes(id)) {
    let v = (E.piece || 3) * k; if (id === 'ensemble' && !ready) { v *= .5; notes.push('準備不足の合奏だった。先にパート練習か分奏をすると、効果が2倍になる'); }
    if (id === 'ensemble' && opt && opt !== 'song') { if (S.tunes[opt] == null) { S.tunes[opt] = 0; pay(S, `楽譜「${TUNES[opt].name}」`, -5000); } S.tunes[opt] = clamp(S.tunes[opt] + 30 * k * (.8 + mean(band(S)) / 200)); S.keep = opt; }
    else if (S.song) { const f = fit(S, song(S)); v *= [1, .9, .65, .4][f.reach]; if (S.piece + v > f.cap) { v = Math.max(0, f.cap - S.piece); if (id !== 'part') notes.push('今の力では、曲はこれ以上仕上がらない。一人一人の力を伸ばそう'); } S.piece = clamp(S.piece + v); if (f.reach >= 2 && id !== 'part') { S.members.forEach(m => feel(m, f.reach === 3 ? -5 : -2)); notes.push(f.reach === 3 ? '曲が難しすぎて、自信をなくす部員が出ている' : '曲が難しく、くじけそうな部員がいる'); } }
  }
  if (id === 'invite') { S.invite = Math.min(4, S.invite + 2); S.image = clamp(S.image + 5); }
  if (id === 'ads') S.ads = Math.min(100, S.ads + 35);
  if (id === 'bazaar') pay(S, 'バザーの売り上げ', 18000 + S.trust * 300);
  if (id === 'proPart') { pay(S, `${PARTS[opt]}のレッスン`, -20000); S.lesson[opt] = S.w + 5; } if (id === 'proBand') pay(S, '合奏指導の講師', -40000);
  return { bad, notes, dp: S.piece - before.p, du: S.unity - before.u };
}
export function talkTo(S, m, how) {
  S.spoke = true; const g = { hard: 'praise', stage: 'advise', shy: 'listen', mood: 'praise', rival: 'advise', calm: 'listen' }[m.trait] === how, k = g ? 1.6 : 1;
  if (how === 'praise') m.mood = clamp(m.mood + 10 * k); if (how === 'advise') { const i = m.sk.indexOf(Math.min(...m.sk)); grow(S, m, i, 5 * k); m.mood = clamp(m.mood + 3 * k); } if (how === 'listen') { m.mood = clamp(m.mood + 7 * k); m.tired = clamp(m.tired - 14 * k); } if (m.mood >= 20) m.low = 0;
  return g;
}

// ---- 行事 ----
export function join(S) {
  const rows = [['もともとの希望者', 3], [`演奏の評判 ${Math.round(S.rep)}`, Math.round(S.rep) * .08], [`部のイメージ ${Math.round(S.image)}`, Math.round(S.image) * .1], ['勧誘のがんばり', S.invite]], n = Math.floor(sum(rows.map(r => r[1])) + 1e-9), add = [];
  for (let i = 0; i < n; i++) { const pro = R() < .15 + S.rep * .006, m = member(S, JOINERS[i % JOINERS.length], 1, pro ? 22 : 8, pro ? 34 : 18, { pro }); m.start = skill(m); S.members.push(m); add.push(m); }
  S.unity = clamp(S.unity - 4); return { n, rows, pro: add.filter(m => m.pro).length };
}
export function show(S, e, tune) { // 小さな演奏会
  const t = TUNES[tune], ok = e.like.includes(t.kind), q = clamp(mean(band(S)) * .5 + S.unity * .15 + (S.tunes[tune] || 0) * .4 + (ok ? 12 : -6) + 4), k = clamp((q - 12) / 38, -.4, 1.4), got = [];
  const up = (key, name, v) => { if (!v) return; v = Math.round(v * k); S[key] = clamp(S[key] + v); got.push([name, v]); };
  up('rep', '演奏の評判', e.rep); up('image', '部のイメージ', e.image); up('trust', '地域の信頼', e.trust);
  S.members.forEach(m => { feel(m, (e.mood || 0) + (q > 45 ? 3 : q > 25 ? 1 : -3)); tire(m, 4 + (e.tired || 0)); m.stage++; if (e.skill) grow(S, m, 4, e.skill); });
  if (e.pay) pay(S, `${e.name}の謝礼`, e.pay); if (e.car) pay(S, `${e.name}の運搬`, -e.car); S.keep = tune; S.shows = (S.shows || 0) + 1;
  return { q, ok, got };
}
export function decline(S) { S.trust = clamp(S.trust - 3); }
export function crowd(S, c) { const base = S.members.length * 3 + S.trust * 4 + S.rep * 1.5 + c.ad + S.ads; return Math.round(base * ({ 0: 1, 500: .9, 1000: .75 }[c.price])); }
export function concert(S, list) { // list:演奏する曲
  const c = S.concert, want = crowd(S, c), seats = HALLS[c.hall][0], come = Math.min(want, seats), full = come / seats * 100;
  const fin = mean(list.map(t => t === 'song' ? S.piece : S.tunes[t] || 0)), play = clamp(mean(band(S)) * .45 + S.unity * .2 + fin * .45), kinds = new Set(list.map(t => t === 'song' ? '本格' : TUNES[t].kind));
  const prog = clamp(kinds.size * 16 + list.length * 3 + fin * .3), stage = [35, 65, 90][c.deco], sat = play * .4 + prog * .3 + stage * .15 + full * .15;
  const income = c.price ? come * c.price : come * 160; pay(S, c.price ? '演奏会の入場料' : '演奏会の寄付', income);
  Object.assign(c, { want, come, seats, sat, play, prog, stage, full, list }); S.trust = clamp(S.trust + (sat - 40) * .2); S.members.forEach(m => { feel(m, sat > 55 ? 10 : 4); m.stage++; }); return c;
}

// ---- 週の終わり ----
export function endWeek(S) {
  const cheer = S.members.filter(m => m.trait === 'mood').length, avg = mean(S.members.map(skill)), T = avgOf(S, 'tired'), warn = [], leave = [];
  for (const m of S.members) {
    let d = rnd(-4.2, 3.4) + (46 - m.mood) * .09 + Math.min(1.2, cheer * .4) + (S.fee >= 3000 ? -.6 : S.fee <= 1000 ? .3 : 0); if (m.tired > 60) d -= 3; if (m.tired > 80) d -= 3; if (skill(m) < avg - 9) d -= .8; if (m.mood > 80) d -= 1;
    feel(m, d); m.tired = clamp(m.tired - 3); m.low = m.mood < 20 ? m.low + 1 : 0; if (m.low >= 3) leave.push(m); else if (m.low) warn.push(m);
  }
  for (const t in S.tunes) if (t !== S.keep && S.tunes[t] > 25) S.tunes[t] -= 1; S.keep = null;
  if (T > 60) S.image = clamp(S.image - 1);
  if (S.w % 4 === 3) { pay(S, '部費', S.members.length * S.fee); pay(S, '楽器の手入れ', -S.members.length * 420); }
  S.w++; S.spoke = false; const own = [...new Set(S.members.map(m => m.inst))]; S.hot = pickOne(own);
  return { warn, leave };
}
export const keepChance = m => Math.round(clamp(35 + m.stage * 3 + (m.trait === 'calm' ? 15 : 0) - m.tired * .2, 10, 75));
export function persuade(m) { const ok = R() * 100 < keepChance(m); if (ok) { m.mood = 42; m.tired = clamp(m.tired - 20); m.low = 0; } return ok; }
export function quit(S, m) { S.members = S.members.filter(x => x !== m); S.quits.push(m.name); S.image = clamp(S.image - 4); S.unity = clamp(S.unity - 3); S.members.forEach(x => feel(x, x.inst === m.inst ? -6 : -2)); }
export function forecast(S) { // 3月末の残高の見込み
  let v = S.money + Math.max(0, 12 - Math.floor(S.w / 4)) * S.members.length * (S.fee - 420); if (S.w <= CONTESTS[0].w) v -= 60000 + S.members.length * 1000; if (!S.concert) v -= 150000; return Math.round(v);
}
export function report(S) {
  const last = S.contests.at(-1), c = S.concert || {}, contest = !last ? 0 : last.i === 3 ? last.medal === '金賞' ? 35 : 28 : [5, 10, 20][last.i] + (last.medal === '金賞' ? 2 : 0), up = mean(S.members.map(m => skill(m) - m.start));
  const rows = [['コンクール', contest, 35, last ? `${CONTESTS[last.i].name} ${last.medal}` : '出場なし'], ['演奏会の集客', clamp((c.come || 0) / 1000 * 15, 0, 15), 15, `${c.come || 0}人`], ['演奏会の満足度', (c.sat || 0) * .15, 15, `${Math.round(c.sat || 0)}点`],
    ['部員の成長と満足', clamp(clamp(up / 35, 0, 1) * 10 + avgOf(S, 'mood') / 100 * 10 - S.quits.length * 2, 0, 20), 20, `腕前 +${Math.round(up)} 退部 ${S.quits.length}人`], ['地域とのつながり', S.trust * .15, 15, `信頼 ${Math.round(S.trust)}`]];
  return { rows, total: Math.round(sum(rows.map(r => Math.round(r[1])))) };
}
