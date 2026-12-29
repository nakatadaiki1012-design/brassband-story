// ゲームの計算(画面とは切り離してある)
import { SONGS, TUNES, EVENTS, CONTESTS, WHEN, SKILLS, HALLS, TRAITS, PARTS, DIVS, TEAMS, ENS, GEAR, GEARX, CAMPS, YEARS, BUDGETS, LIFE, truck } from './data.js';
const R = Math.random, clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : 0;
const rnd = (a, b) => a + R() * (b - a), pickOne = a => a[R() * a.length | 0];
const NAMES = '青木 石田 上野 大西 風間 北川 久保 小松 坂口 白石 杉本 高瀬 千葉 辻 遠山 中原 西田 野口 浜田 平野 藤井 星野 松永 三浦 村上 森下 矢野 横山 吉岡 和田 秋山 荒木 飯田 池田 泉 今井 岩崎 内田 江口 遠藤 大野 岡本 小川 奥村 片山 金子 川口 菊地 木下 工藤 熊谷 黒田 小池 近藤 佐野 沢田 柴田 島田 須藤 関口 田口 竹内 武田 田村 津田 土屋 手塚 寺田 内藤 中島 永井 成瀬 野村 萩原 橋本 服部 早川 原田 樋口 福島 古川 堀 本田 前田 増田 松本 丸山 水谷 宮崎 武藤 望月 安田 山崎 湯浅 吉村 若林 渡部'.split(' ');
const IDEAL = { f: .11, c: .2, s: .13, h: .1, t: .15, b: .12, u: .09, p: .1 }, TR = Object.keys(TRAITS);
export const weekName = w => `${(Math.floor(w / 4) + 3) % 12 + 1}月${w % 4 + 1}週`;
export const skill = m => mean(m.sk);
export const song = S => SONGS.find(s => s.id === S.song);

function member(S, inst, grade, lo, hi, o = {}) {
  const id = S.next++, free = NAMES.filter(n => !S.members.some(m => m.name === n) && !S.quits.includes(n));
  return { id, name: pickOne(free), inst, grade, trait: pickOne(TR), sk: SKILLS.map(() => rnd(lo, hi)), mood: rnd(48, 66), tired: 15, low: 0, join: rnd(-1, 1), stage: 0, hair: R() * 6 | 0, style: R() * 6 | 0, ...o };
}
export function newGame() {
  const S = { v: 6, y: 1, w: 0, gear: {}, age: {}, books: {}, budget: 'save', culture: 0, alumni: [], history: [], div: 'small', team: null, camp: null, ens: null, lead: 1, trophies: 0, next: 0, members: [], quits: [], song: null, piece: 0, unity: 16, tunes: { school: 38 }, rep: 10, image: 20, trust: 20, invite: 0, ads: 0, money: 150000, fee: 2000, ledger: [], accept: {}, done: {}, lesson: {}, spoke: false, contests: [], concert: null, hot: 't', seen: {} };
  [['c', 3], ['t', 2], ['s', 3], ['u', 3], ['f', 2], ['p', 3]].forEach(([i, g]) => S.members.push(member(S, i, g, 14, 26, i === 't' ? { hero: true, name: '水野 ひなた', trait: 'shy', sk: [32, 24, 26, 25, 30], mood: 58 } : {})));
  S.members.forEach(m => m.start = skill(m)); S.ledger.push([0, '学校の予算', 150000]);
  return S;
}
export function pay(S, name, yen) { yen = Math.round(yen); if (!yen) return; S.money += yen; const k = name.replace(/「.*」/, '').replace(/^(.*)の(謝礼|運搬|楽器|レッスン|参加費と移動|移動)$/, (_, a, b) => ({ 謝礼: '行事の謝礼', 運搬: '行事の運搬', 楽器: '楽器の買いかえ', レッスン: 'レッスン', 参加費と移動: '大会の参加費と移動', 移動: 'アンサンブルの移動' })[b]); (S.books ||= {})[k] = (S.books[k] || 0) + yen; S.ledger.push([S.w, name, yen, S.y]); if (S.ledger.length > 80) S.ledger.shift(); }
export function migrate(S) { // 以前の版の記録も続けられるようにする
  if (S?.v === 5) Object.assign(S, { v: 6, y: 1, gear: {}, culture: 5, alumni: [], history: [], div: S.song ? 'open' : 'small', team: null, camp: null, ens: null, lead: (S.members.find(m => m.hero) || S.members[0])?.id, trophies: 0 });
  return S?.v === 6 && S.members?.length ? (S.books ||= {}, S.age ||= {}, S.budget ||= 'save', S) : null;
}

// ---- 部全体の力 ----
// 各能力は「平均7割+苦手な3分の1の平均3割」。うまい子だけでは良い演奏にならない
export const gear = (S, p) => S.gear[p] || 0;
// 楽器が良いと、音色と音程が本番でも少し良くなる
export function band(S, M = S.members) {
  return SKILLS.map((_, k) => { const a = M.map(m => Math.min(100, m.sk[k] + (k === 0 || k === 2 ? gear(S, m.inst) * 2 : 0))).sort((x, y) => x - y); return mean(a) * .7 + mean(a.slice(0, Math.max(1, Math.ceil(a.length / 3)))) * .3; });
}
export const power = (S, M = S.members) => sum(M.map(skill));      // 総合力=全員の腕前の合計
// 大会に出るメンバー。決める前は、人数の上限まで腕前順
export function team(S) { const l = S.team ? S.members.filter(m => S.team.includes(m.id)) : [], max = DIVS[S.div].max; return l.length ? l : S.members.length > max ? [...S.members].sort((a, b) => skill(b) - skill(a)).slice(0, max) : S.members; }
export function setTeam(S, how) { const max = DIVS[S.div].max, v = m => skill(m) + (how === 'senior' ? m.grade * 40 : how === 'mood' ? m.mood * .5 : 0); S.team = [...S.members].sort((a, b) => v(b) - v(a)).slice(0, max).map(m => m.id); const out = S.members.filter(m => !S.team.includes(m.id)); out.forEach(m => feel(m, m.grade === 3 ? -14 : -6)); return out; }
export const contests = S => CONTESTS.slice(0, DIVS[S.div].last + 1).map((c, i) => ({ ...c, mean: c.mean - DIVS[S.div].easy[i], pass: i === DIVS[S.div].last ? 0 : c.pass }));
export const avgOf = (S, k) => mean(S.members.map(m => m[k]));

// 曲との相性。総合力は「曲が必要とする量」に届けば十分で、多すぎても点は増えない
export function fit(S, g, M = team(S)) {
  const b = band(S, M), W = sum(g.w), n = M.length, full = Math.min(1, power(S, M) / g.power);
  const gaps = b.map((v, i) => v - g.need[i]), each = gaps.map(d => d >= 0 ? Math.min(6, d * .3) : Math.max(-22, d * .75));
  const match = sum(each.map((v, i) => v * g.w[i])) / W, short = sum(gaps.map((d, i) => Math.max(0, -d) * g.w[i])) / W;
  const thin = -(1 - full) * 16, mud = -Math.min(10, Math.max(0, n - g.size[1]) * .7), key = M.some(m => m.inst === g.key) ? 0 : -6;
  const ability = sum(b.map((v, i) => v * g.w[i])) / W, dull = g.lv < 3 && ability > 25 + g.lv * 21 ? -5 : 0;
  const reach = short > 15 ? 3 : short > 7 ? 2 : short > 2.5 ? 1 : 0; // 3=身の丈に合わない
  return { b, gaps, match, short, thin, mud, key, dull, ability, full, reach, bonus: [0, 3, 6, 8, 10][g.lv - 1], cap: clamp(ability + 45 - g.lv * 5 - short * .6),
    label: dull ? 'ものたりない' : reach < 2 && full < .6 ? '響きが足りない' : reach < 2 && mud < -5 ? '人数が多すぎる' : ['ぴったり', '少し挑戦', '背伸びしている', '身の丈に合わない'][reach] };
}
export function contestScore(S, extra = 0) {
  const M = team(S), g = song(S), f = fit(S, g, M), nerve = mean(M.map(m => m.trait === 'stage' ? 3 : m.trait === 'shy' ? -4 + Math.min(4, m.stage) : 0)) * 2;
  const parts = [['出演者の力', f.ability * .45], ['まとまり', S.unity * .2], ['曲の完成度', S.piece * .35], ['曲の難しさ', f.bonus], [f.match >= 0 ? '持ち味が曲に合った' : '曲に力が届かなかった', f.match]];
  if (f.thin < -.5) parts.push(['響きが薄かった', f.thin]); if (f.mud) parts.push(['人数が多く、音が濁った', f.mud]); if (f.key) parts.push([`${PARTS[g.key]}がいなかった`, f.key]); if (f.dull) parts.push(['曲がやさしすぎた', f.dull]);
  if (Math.abs(nerve) > .3) parts.push(['本番の度胸', nerve]); const t = (avgOf(S, 'mood') - 55) * .06 - Math.max(0, avgOf(S, 'tired') - 45) * .15; parts.push(['やる気と疲れ', t]); if (extra) parts.push(['本番の判断', extra]);
  return { score: clamp(sum(parts.map(p => p[1]))), parts, fit: f };
}
export function judge(S, i, score) {
  const L = contests(S), c = L[i], top = i === 3, gauss = () => (R() + R() + R() + R() - 2) * 1.7;
  const names = top ? ['北嶺', '白鳥台', '港南第一', '桜ヶ岡', '青雲', '東雲', '緑が原', '清流'] : ['緑が原', '東雲', '北川台', '港南第一', '桜ヶ岡', '清流', '西山', '白鳥台'];
  const all = names.map((n, k) => ({ name: n + '高校', score: clamp(c.mean + gauss() * c.sd * 1 + (k < 2 ? 2 : 0)) })).concat({ name: 'わたしたち', me: true, score }).sort((a, b) => b.score - a.score);
  const rank = all.findIndex(x => x.me) + 1, gold = top ? 86 : c.mean + 2, medalOf = s => s >= gold ? '金賞' : s >= gold - 9 ? '銀賞' : '銅賞';
  all.forEach((x, k) => { x.medal = medalOf(x.score); x.go = i < L.length - 1 && k < c.pass && x.medal !== '銅賞'; });
  const me = all[rank - 1]; S.contests.push({ i, score, medal: me.medal, go: me.go, rank }); if (me.medal === '金賞') { S.trophies++; } S.culture = clamp(S.culture + 1);
  const d = me.medal === '金賞' ? 9 : me.medal === '銀賞' ? 3 : -2; rise(S, 'rep', (d + (me.go ? 6 : 0)) * (S.div === 'small' ? .6 : 1)); S.members.forEach(m => { m.mood = clamp(m.mood + (me.go ? 8 : me.medal === '金賞' ? -2 : -5)); m.stage++; });
  return { all, rank, me };
}

// ---- 毎週の練習 ----
export const FAIL = S => { const t = avgOf(S, 'tired'); return t >= 70 ? 30 : t >= 50 ? 10 : 0; };
// 伸びの限界は、部の文化と学年で上がる。長く育てた部ほど、上のほうまで伸びる
const ceil = (S, m) => 44 + S.culture * .21 + m.grade * 2.5;
// 評判や信頼は、高くなるほど上がりにくい
const rise = (S, key, v) => S[key] = clamp(S[key] + (v > 0 ? v * Math.max(.1, 1.15 - S[key] / 95) : v));
function grow(S, m, k, v) {
  const t = m.trait === 'hard' ? 1.15 : m.trait === 'rival' && S.members.filter(x => x.inst === m.inst).length > 1 ? 1.12 : 1;
  m.sk[k] = clamp(m.sk[k] + v * t * (.55 + m.mood / 110) * (m.tired > 70 ? .5 : m.tired > 50 ? .8 : 1) * Math.max(.05, 1.37 - m.sk[k] / ceil(S, m)) * (S.lesson[m.inst] > S.w ? 1.2 : 1) * (k === 0 || k === 2 ? 1 + gear(S, m.inst) * .06 : 1));
}
const feel = (m, v) => m.mood = clamp(m.mood + v * (m.trait === 'calm' ? .5 : 1), m.hero || m.lead ? 25 : 0);
const tire = (m, v) => m.tired = clamp(m.tired + v * (m.trait === 'hard' && v > 0 ? 1.2 : 1));

export const FLAT = { // 効果の大きさ。sk=[音色,リズム感,音程,技術,表現力]
  tone: { sk: [4.6, .4, 1, .4, .4], mood: -2, tired: 5 }, rhythm: { sk: [.4, 4.6, .4, 1, .4], mood: -1, tired: 5 }, pitch: { sk: [.8, .4, 4.6, 0, .8], mood: 0, tired: 2, unity: 1.5 },
  scale: { sk: [.8, .8, .4, 4.6, 0], mood: -2, tired: 6 }, listen: { sk: [.4, .4, .4, 0, 4.4], mood: 2, tired: 1 },
  part: { mood: 0, tired: 5 }, section: { sk: [.5, .5, .8, .5, .5], unity: 5, piece: 7, mood: 0, tired: 6 }, ensemble: { sk: [.4, .5, .4, .5, .7], unity: 3.5, piece: 11, mood: 1, tired: 8 },
  rest: { mood: 6, tired: -24 }, invite: { mood: 1, tired: 4 }, bazaar: { mood: 1, tired: 6 }, ads: { mood: 1, tired: 4 }, proPart: { mood: 3, tired: 4 }, ens: { mood: 1, tired: 5, unity: 1.5 }, proBand: { sk: [2.2, 2, 2.6, 1.6, 3.4], unity: 7, piece: 15, mood: 3, tired: 7 },
};
export const lessonCost = (S, y) => S.budget === 'teach' ? y / 2 : y;
export const care = S => S.members.reduce((a, m) => a + 420 + gear(S, m.inst) * 100, 0); // 良い楽器ほど、手入れにお金がかかる
export function setBudget(S, id) { const b = BUDGETS[id], y = b.yen + (b.per || 0) * S.members.length; S.budget = id; if (y) pay(S, `予算方針「${b.name}」`, -y); }
export function practice(S, id, opt) {
  const E = FLAT[id], bad = R() * 100 < (E.tired < 0 || ['invite', 'bazaar', 'ads'].includes(id) ? 0 : FAIL(S)), k = bad ? .5 : 1, n = S.members.length, notes = [];
  if (E.sk && !E.piece) S.culture = clamp(S.culture + .3); if (['part', 'ens', 'proPart', 'proBand'].includes(id)) S.culture = clamp(S.culture + (id === 'proBand' ? .6 : .3)); // 部の文化
  const small = clamp(Math.sqrt(18 / n), .6, 1.4); // 少人数ほど、まとまりやすい
  const before = { p: S.piece, u: S.unity };
  for (const m of S.members) {
    E.sk?.forEach((v, i) => grow(S, m, i, v * k));
    if (id === 'part' || id === 'proPart') {
      if (m.inst === opt) { const o = [0, 1, 2, 3, 4].sort((a, b) => m.sk[a] - m.sk[b]), v = (id === 'proPart' ? 14 : 5.5) * (S.hot === opt ? 1.35 : 1); grow(S, m, o[0], v * k); grow(S, m, o[1], v * k); o.slice(2).forEach(i => grow(S, m, i, v * (id === 'proPart' ? .6 : .4) * k)); feel(m, 2); }
      else grow(S, m, [...m.sk.keys()].sort((a, b) => m.sk[a] - m.sk[b])[0], (id === 'proPart' ? 4.6 : 1.8) * k); // ほかの部員は個人練習
    }
    if (id === 'ens') { const inn = S.ens.ids.includes(m.id); m.sk.forEach((_, i) => grow(S, m, i, (inn ? 2.4 : .5) * k)); }
    feel(m, bad ? -5 : E.mood); tire(m, E.tired);
  }
  if (id === 'ens') S.ens.prep = clamp(S.ens.prep + 22 * k);
  if (id === 'part' || id === 'proPart') S.prep = S.w; if (id === 'section') S.prep = S.w;
  const ready = S.prep != null && S.w - S.prep <= 2 || id === 'proBand';
  if (E.unity) S.unity = clamp(S.unity + E.unity * small * k * (1.2 - S.unity / 100) * (id === 'ensemble' && !ready ? .6 : 1));
  if (['ensemble', 'proBand', 'section', 'part'].includes(id)) {
    let v = (E.piece || 3) * k; if (id === 'ensemble' && !ready) { v *= .5; notes.push('準備不足の合奏だった。先にパート練習か分奏をすると、効果が2倍になる'); }
    if (id === 'ensemble' && opt && opt !== 'song') { if (S.tunes[opt] == null) { S.tunes[opt] = 0; pay(S, `楽譜「${TUNES[opt].name}」`, -5000); } S.tunes[opt] = clamp(S.tunes[opt] + 30 * k * (.8 + mean(band(S)) / 200)); S.keep = opt; }
    else if (S.song) { const f = fit(S, song(S)); v *= [1, .9, .65, .4][f.reach]; if (S.piece + v > f.cap) { v = Math.max(0, f.cap - S.piece); if (id !== 'part') notes.push('今の力では、曲はこれ以上仕上がらない。一人一人の力を伸ばそう'); } S.piece = clamp(S.piece + v); if (f.reach >= 2 && id !== 'part') { S.members.forEach(m => feel(m, f.reach === 3 ? -5 : -2)); notes.push(f.reach === 3 ? '曲が難しすぎて、自信をなくす部員が出ている' : '曲が難しく、くじけそうな部員がいる'); } }
  }
  if (id === 'invite') { S.invite = Math.min(4, S.invite + 2); rise(S, 'image', 5); }
  if (id === 'ads') S.ads = Math.min(100, S.ads + 35);
  if (id === 'bazaar') pay(S, 'バザーの売り上げ', 18000 + S.trust * 300);
  if (id === 'proPart') { pay(S, `${PARTS[opt]}のレッスン`, -lessonCost(S, 20000)); S.lesson[opt] = S.w + 5; } if (id === 'proBand') pay(S, '合奏指導の講師', -lessonCost(S, 40000));
  return { bad, notes, dp: S.piece - before.p, du: S.unity - before.u };
}
export function talkTo(S, m, how) {
  S.spoke = true; const g = { hard: 'praise', stage: 'advise', shy: 'listen', mood: 'praise', rival: 'advise', calm: 'listen' }[m.trait] === how, k = g ? 1.6 : 1;
  if (how === 'praise') m.mood = clamp(m.mood + 10 * k); if (how === 'advise') { const i = m.sk.indexOf(Math.min(...m.sk)); grow(S, m, i, 5 * k); m.mood = clamp(m.mood + 3 * k); } if (how === 'listen') { m.mood = clamp(m.mood + 7 * k); m.tired = clamp(m.tired - 14 * k); m.worry = 0; } if (m.mood >= 24) m.low = 0;
  return g;
}

// ---- 行事 ----
export function join(S, how) {
  const rows = [['もともとの希望者', 3], [`演奏の評判 ${Math.round(S.rep)}`, Math.round(S.rep) * .08], [`部のイメージ ${Math.round(S.image)}`, Math.round(S.image) * .1], ['勧誘のがんばり', S.invite], ...(S.fee === 2000 ? [] : [['部費の負担', S.fee < 2000 ? S.members.length * .06 : -S.members.length * .06]])], n = Math.floor(sum(rows.map(r => r[1])) + 1e-9), add = [];
  const goal = S.members.length + n, want = { ...IDEAL }; for (const p of { wood: 'fcs', brass: 'thb', base: 'up' }[how] || '') want[p] *= 1.5;
  for (let i = 0; i < n; i++) {
    const inst = Object.keys(want).map(p => [p, want[p] * goal - S.members.filter(m => m.inst === p).length]).sort((a, b) => b[1] - a[1])[0][0];
    const pro = R() < .15 + S.rep * .006, up = S.culture * .06, m = member(S, inst, 1, (pro ? 22 : 8) + up, (pro ? 34 : 18) + up, { pro }); m.start = skill(m); S.members.push(m); add.push(m);
  }
  S.unity = clamp(S.unity - 4); return { n, rows, pro: add.filter(m => m.pro).length };
}
export function show(S, e, tune) { // 小さな演奏会
  const t = TUNES[tune], ok = e.best === tune || e.like.includes(t.kind), q = clamp(mean(band(S)) * .5 + S.unity * .15 + (S.tunes[tune] || 0) * .4 + (ok ? 12 : -6) + (e.best === tune ? 6 : 0) + 4), k = clamp((q - 12) / 38, -.4, 1.4), got = [];
  const up = (key, name, v) => { if (!v) return; const old = S[key]; rise(S, key, v * k * (key === 'trust' && S.budget === 'town' ? 1.5 : 1)); got.push([name, Math.round(S[key] - old)]); };
  up('rep', '演奏の評判', e.rep); up('image', '部のイメージ', e.image); up('trust', '地域の信頼', e.trust);
  S.members.forEach(m => { feel(m, (e.mood || 0) + (q > 45 ? 3 : q > 25 ? 1 : -3)); tire(m, 4 + (e.tired || 0)); m.stage++; if (e.skill) grow(S, m, 4, e.skill); });
  if (e.pay) pay(S, `${e.name}の謝礼`, e.pay * (S.budget === 'town' ? 1.5 : 1)); if (e.car) pay(S, `${e.name}の運搬`, -e.car); S.keep = tune; S.shows = (S.shows || 0) + 1;
  return { q, ok, got };
}
export function decline(S) { S.trust = clamp(S.trust - 3); }
export function crowd(S, c) { const base = S.members.length * 3 + S.trust * 4 + S.rep * 1.5 + c.ad + S.ads + S.alumni.length * (S.y === YEARS ? 3 : 1); return Math.round(base * ({ 0: 1, 500: .9, 1000: .75 }[c.price])); }
export function concert(S, list) { // list:演奏する曲
  const c = S.concert, want = crowd(S, c), seats = HALLS[c.hall][0], come = Math.min(want, seats), full = come / seats * 100;
  const fin = mean(list.map(t => t === 'song' ? S.piece : S.tunes[t] || 0)), play = clamp(mean(band(S)) * .45 + S.unity * .2 + fin * .45), kinds = new Set(list.map(t => t === 'song' ? '本格' : TUNES[t].kind));
  const prog = clamp(kinds.size * 16 + list.length * 3 + fin * .3), stage = [35, 65, 90][c.deco], sat = play * .4 + prog * .3 + stage * .15 + full * .15;
  const income = c.price ? come * c.price : come * 160; pay(S, c.price ? '演奏会の入場料' : '演奏会の寄付', income);
  Object.assign(c, { want, come, seats, sat, play, prog, stage, full, list }); rise(S, 'trust', (sat - 40) * .2); rise(S, 'rep', (play - 35) * .12); S.members.forEach(m => { feel(m, sat > 55 ? 10 : 4); m.stage++; }); return c;
}

// ---- 週の終わり ----
export function endWeek(S) {
  const cheer = S.members.filter(m => m.trait === 'mood').length, avg = mean(S.members.map(skill)), T = avgOf(S, 'tired'), warn = [], leave = [], w0 = S.w;
  for (const m of S.members) {
    if (!m.worry && w0 > 4 && R() < .013 && !m.hero) m.worry = 5; // 悩みごと。話を聞くと解決する
    let d = rnd(-4, 3.4) + (36 - m.mood) * .09 + (m.join || 0) * 2 + Math.min(1.2, cheer * .4) + (S.fee >= 3000 ? -.6 : S.fee <= 1000 ? .3 : 0); if (m.tired > 60) d -= 3; if (m.tired > 80) d -= 3; if (skill(m) < avg - 9) d -= .8; if (m.mood > 80) d -= 1; if (m.worry) { d -= 8; m.worry--; }
    if (S.budget === 'care') d += .5; feel(m, d); m.tired = clamp(m.tired - (S.budget === 'care' ? 4.5 : 3)); m.low = m.mood < 24 ? m.low + 1 : 0; if (m.low >= 3 && S.members.length - leave.length > 4) leave.push(m); else if (m.low) warn.push(m);
  }
  for (const t in S.tunes) if (t !== S.keep && S.tunes[t] > 25) S.tunes[t] -= 1; S.keep = null;
  if (T > 60) S.image = clamp(S.image - 1);
  if (S.w % 4 === 3) { leadHelp(S); pay(S, '部費', S.members.length * S.fee); pay(S, '楽器の手入れ', -care(S)); }
  S.w++; S.spoke = false; const own = [...new Set(S.members.map(m => m.inst))]; S.hot = pickOne(own);
  return { warn, leave };
}
export const keepChance = m => Math.round(clamp(35 + m.stage * 3 + (m.trait === 'calm' ? 15 : 0) - m.tired * .2, 10, 75));
export function persuade(m) { const ok = R() * 100 < keepChance(m); if (ok) { m.mood = 45; m.worry = 0; m.tired = clamp(m.tired - 20); m.low = 0; } return ok; }
export function quit(S, m) { S.members = S.members.filter(x => x !== m); S.quits.push(m.name); S.image = clamp(S.image - 4); S.unity = clamp(S.unity - 3); S.members.forEach(x => feel(x, x.inst === m.inst ? -6 : -2)); }
export const tripCost = (S, c) => c.cost + c.ride * team(S).length + truck(team(S).length);
export function forecast(S) { // 3月末の残高の見込みと、その内わけ
  const n = S.members.length, rows = [['今のお金', S.money], ['これからの部費', (12 - Math.floor(S.w / 4)) * n * S.fee], ['これからの楽器の手入れ', -(12 - Math.floor(S.w / 4)) * care(S)]], L = contests(S), i = S.contests.length, on = !i || S.contests[i - 1].go;
  if (S.w <= WHEN.camp && S.camp && !S.done.camped) rows.push([CAMPS[S.camp].name, -CAMPS[S.camp].yen * n]); if (on && L[i] && S.w <= L[i].w) rows.push([L[i].name, -tripCost(S, L[i])]); if (!S.concert) rows.push(['定期演奏会(300席の場合)', -120000 - truck(n)]);
  return { rows, total: Math.round(sum(rows.map(r => r[1]))) };
}
export function report(S) {
  const last = S.contests.at(-1), c = S.concert || {}, D = DIVS[S.div], contest = !last ? 0 : last.i === 3 && last.medal === '金賞' ? 35 : D.pts[last.i] + (last.medal === '金賞' ? 2 : 0), ens = S.ens?.results?.at(-1), up = mean(S.members.map(m => skill(m) - m.start));
  const rows = [['コンクール', contest, 35, last ? `${D.name} ${CONTESTS[last.i].name} ${last.medal}` : '出場なし'], ['演奏会の集客', clamp((c.come || 0) / 1000 * 15, 0, 15), 15, `${c.come || 0}人`], ['演奏会の満足度', (c.sat || 0) * .15, 15, `${Math.round(c.sat || 0)}点`],
    ['部員の成長と満足', clamp(clamp(up / 35, 0, 1) * 10 + avgOf(S, 'mood') / 100 * 10 - S.quits.length * 2 + (ens ? ens.i + (ens.medal === '金賞' ? 2 : 1) : 0), 0, 20), 20, `腕前 +${Math.round(up)} 退部 ${S.quits.length}人`], ['地域とのつながり', S.trust * .15, 15, `信頼 ${Math.round(S.trust)}`]];
  return { rows, total: Math.round(sum(rows.map(r => Math.round(r[1])))) };
}

// ---- 合宿、楽器、アンサンブル ----
export function camp(S, theme) {
  const c = CAMPS[S.camp], k = c.k, n = S.members.length; pay(S, c.name, -c.yen * n); const before = [S.piece, S.unity];
  for (const m of S.members) { m.sk.forEach((_, i) => grow(S, m, i, (theme === 'skill' ? 4.2 : 1.8) * k)); feel(m, (theme === 'friend' ? 14 : 5) * k); tire(m, 14); m.low = 0; }
  S.unity = clamp(S.unity + (theme === 'friend' ? 12 : 6) * k); if (S.song) { const f = fit(S, song(S)); S.piece = clamp(Math.min(Math.max(S.piece, f.cap), S.piece + (theme === 'song' ? 24 : 8) * k * [1, .9, .65, .4][f.reach])); }
  S.prep = S.w; S.culture = clamp(S.culture + 2); return [S.piece - before[0], S.unity - before[1]];
}
export const gearCost = (S, p) => { const l = gear(S, p); return l >= 3 ? null : Math.round(GEAR[p] * (GEARX[l + 1] - GEARX[l]) / 1000) * 1000; };
export function buy(S, p) { const y = gearCost(S, p); if (y == null || y > S.money) return false; pay(S, `${PARTS[p]}の楽器`, -y); S.gear[p] = gear(S, p) + 1; (S.age ||= {})[p] = 0; S.members.filter(m => m.inst === p).forEach(m => feel(m, 10)); return true; }
export const ensTeams = S => TEAMS.filter(t => Object.entries(t.need).every(([p, n]) => S.members.filter(m => m.inst === p && m.grade < 3).length >= n || S.members.filter(m => m.inst === p).length >= n));
export function ensPick(S, id, how) { const t = TEAMS.find(t => t.id === id), v = m => skill(m) - (how === 'young' ? m.grade * 40 : 0); return Object.entries(t.need).flatMap(([p, n]) => S.members.filter(m => m.inst === p).sort((a, b) => v(b) - v(a)).slice(0, n)); }
export function ensEnter(S, id, how) { const l = ensPick(S, id, how); S.ens = { id, ids: l.map(m => m.id), prep: 0, results: [] }; pay(S, 'アンサンブルの参加費と楽譜', -15000); l.forEach(m => feel(m, 5)); return l; }
export const ensMembers = S => S.members.filter(m => S.ens?.ids.includes(m.id));
export function ensNext(S) { if (!S.ens || ensMembers(S).length < 3) return null; const r = S.ens.results; return r.length && !r.at(-1).go ? null : ENS[r.length] || null; }
export function ensPlay(S, extra = 0) {
  const l = ensMembers(S), i = S.ens.results.length, c = ENS[i], b = band(S, l), full = l.length / S.ens.ids.length, score = clamp(mean(b) * .7 + S.ens.prep * .3 + extra - (1 - full) * 20 + mean(l.map(m => m.trait === 'stage' ? 4 : m.trait === 'shy' ? Math.min(0, m.stage - 5) : 0)));
  const all = ['白鳥台', '桜ヶ岡', '清流', '港南第一', '東雲', '西山', '青雲'].map(n => ({ name: n + '高校', score: clamp(c.mean + (R() + R() + R() + R() - 2) * 1.7 * c.sd) })).concat({ name: 'わたしたち', me: true, score }).sort((a, b) => b.score - a.score);
  const medal = v => v >= c.mean + 3 ? '金賞' : v >= c.mean - 6 ? '銀賞' : '銅賞'; all.forEach((x, k) => { x.medal = medal(x.score); x.go = k < c.pass && x.medal !== '銅賞'; }); const rank = all.findIndex(x => x.me) + 1, me = all[rank - 1];
  S.ens.results.push({ i, score, medal: me.medal, go: me.go }); if (me.medal === '金賞') S.trophies++; rise(S, 'rep', (me.medal === '金賞' ? 4 : 1) + (me.go ? 2 : 0)); l.forEach(m => { m.stage += 2; feel(m, me.go ? 10 : me.medal === '金賞' ? 4 : 0); m.sk.forEach((_, k) => grow(S, m, k, 1.5)); }); return { all, rank, me };
}
// ---- 部長と世代交代 ----
export const LEAD = { hard: ['率先して練習する', '基礎練習の雰囲気がよくなる(部の文化が育つ)'], stage: ['大舞台で頼れる', '毎月、全員のやる気が少し上がる'], shy: ['やさしく寄りそう', '元気のない部員を支える'], mood: ['いつも明るい', '毎月、部のイメージが上がる'], rival: ['高い目標をかかげる', 'まとまりが育ちやすい'], calm: ['落ち着いている', '毎月、全員の疲れが少し取れる'] };
export function leaders(S) { const g = S.members.filter(m => m.grade === 2), l = g.length ? g : S.members.filter(m => m.grade === 1), hero = l.find(m => m.hero), o = l.filter(m => !m.hero).sort((a, b) => (b.mood + skill(b) * .4) - (a.mood + skill(a) * .4)); return [...(hero ? [hero] : []), ...o].filter((m, i, a) => a.findIndex(x => x.trait === m.trait) === i).slice(0, 3); }
export function setLeader(S, m) { S.members.forEach(x => delete x.lead); m.lead = true; S.lead = m.id; feel(m, 8); }
export const lead = S => S.members.find(m => m.id === S.lead) || S.members.find(m => m.hero) || [...S.members].sort((a, b) => b.grade - a.grade)[0];
function leadHelp(S) { const m = S.members.find(x => x.lead); if (!m) return; if (m.trait === 'hard') S.culture = clamp(S.culture + .8); if (m.trait === 'stage') S.members.forEach(x => feel(x, 2)); if (m.trait === 'shy') S.members.filter(x => x.mood < 40).forEach(x => feel(x, 7)); if (m.trait === 'mood') rise(S, 'image', 2); if (m.trait === 'rival') S.unity = clamp(S.unity + 2); if (m.trait === 'calm') S.members.forEach(x => tire(x, -4)); }
export function closeYear(S) { const r = report(S), last = S.contests.at(-1), c = S.concert || {}; S.history.push({ y: S.y, total: r.total, n: S.members.length, div: S.div, i: last?.i ?? -1, medal: last?.medal || '', come: c.come || 0, sat: Math.round(c.sat || 0), quit: S.quits.length, ens: S.ens?.results.at(-1) || null, song: S.song }); return r; }
export function nextYear(S) {
  const out = S.members.filter(m => m.grade === 3), stay = S.members.filter(m => m.grade < 3), b0 = mean(band(S));
  out.forEach(m => S.alumni.push([m.name, m.inst, S.y, m.mood > 50 ? 1 : 0])); stay.forEach(m => { m.grade++; m.tired = 8; m.low = 0; m.mood = clamp(m.mood * .8 + 11); m.start = skill(m); }); S.members = stay;
  while (S.members.length < 3) { const m = member(S, pickOne(['c', 't', 's']), 2, 12, 22); m.start = skill(m); S.members.push(m); } // 廃部を防ぐための転部
  const worn = []; S.age ||= {}; for (const p in S.gear) if (S.gear[p] && (S.age[p] = (S.age[p] || 0) + 1) >= LIFE) { S.gear[p]--; S.age[p] = 0; worn.push(PARTS[p]); }
  if (S.money < 0) { pay(S, '保護者会からの援助', -S.money); S.trust = clamp(S.trust - 6); }
  (S.closed ||= []).push(S.books); S.books = {}; S.budget = 'save';
  S.y++; S.w = 0; S.unity = clamp(S.unity * (.45 + S.culture / 400)); S.rep = clamp(S.rep * .88); S.image = clamp(S.image * .85 + 4); S.trust = clamp(S.trust * .94); S.culture = clamp(S.culture * .96);
  Object.assign(S, { song: null, piece: 0, invite: 0, ads: 0, accept: {}, done: {}, lesson: {}, spoke: false, contests: [], concert: null, quits: [], team: null, camp: null, ens: null, prep: null, keep: null }); for (const t in S.tunes) S.tunes[t] = Math.max(20, S.tunes[t] * .65);
  const got = [['学校の予算', 150000 + Math.round(S.rep) * 1200], ['後援会と卒業生の寄付', Math.round(S.trust) * 1200 + Math.min(80, S.alumni.filter(a => a[3]).length) * 1000]]; got.forEach(([n, v]) => pay(S, n, v));
  return { out, stay, got, worn, drop: b0 - mean(band(S)) };
}
export function ending(S) {
  const h = S.history, gold = h.filter(x => x.i === 3 && x.medal === '金賞').length, nat = h.filter(x => x.i === 3).length, last = h.at(-1), quits = sum(h.map(x => x.quit)), avg = mean(h.map(x => x.total));
  if (gold && last.sat >= 75) return ['伝説の10年', '全国大会の金賞と、満場の拍手。弱小と呼ばれた部の10年は、長く語りつがれていく。']; if (nat && quits >= 25) return ['勝利の代償', '全国の舞台には立った。けれど、途中で去っていった部員たちの顔が、ふと浮かぶ。'];
  if (nat) return ['全国の名門', '全国大会に名をきざみ、あこがれて入部する生徒が後を絶たない。']; if (S.trust >= 70) return ['街の宝物', '全国には届かなかった。それでも、この街の行事には、いつもこの部の音がある。']; if (avg >= 45) return ['受け継がれる音', '卒業生の1人が、先生になって母校へ戻ってくる。音は、次の世代へ。']; return ['まだ、道の途中', '大きな結果は残せなかった。それでも、6人から始まった音は、今も鳴り続けている。'];
}
