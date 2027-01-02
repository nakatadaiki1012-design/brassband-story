// ゲームの計算(画面とは切り離してある)
import { SONGS, TUNES, EVENTS, CONTESTS, WHEN, SKILLS, HALLS, TRAITS, PARTS, DIVS, TEAMS, ENS, GEAR, GEARX, CAMPS, YEARS, BUDGETS, LIFE, EXAMS, EAST, KADAI, MARCH, truck } from './data.js';
let R = Math.random; const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), sum = a => a.reduce((x, y) => x + y, 0), mean = a => a.length ? sum(a) / a.length : 0;
const rnd = (a, b) => a + R() * (b - a), pickOne = a => a[R() * a.length | 0];
const NAMES = '青木 石田 上野 大西 風間 北川 久保 小松 坂口 白石 杉本 高瀬 千葉 辻 遠山 中原 西田 野口 浜田 平野 藤井 星野 松永 三浦 村上 森下 矢野 横山 吉岡 和田 秋山 荒木 飯田 池田 泉 今井 岩崎 内田 江口 遠藤 大野 岡本 小川 奥村 片山 金子 川口 菊地 木下 工藤 熊谷 黒田 小池 近藤 佐野 沢田 柴田 島田 須藤 関口 田口 竹内 武田 田村 津田 土屋 手塚 寺田 内藤 中島 永井 成瀬 野村 萩原 橋本 服部 早川 原田 樋口 福島 古川 堀 本田 前田 増田 松本 丸山 水谷 宮崎 武藤 望月 安田 山崎 湯浅 吉村 若林 渡部'.split(' ');
const GIRLS = 'さくら 美咲 陽菜 結衣 あかり 七海 琴音 真央 彩花 千尋 ほのか 莉子 楓 のぞみ 詩織 美月 桃子 ゆい 奏 凛 まどか 早紀 瑞希 菜々子 柚 和奏 ひかり 千夏 心春 紗良'.split(' '), BOYS = '翔太 大輝 蓮 悠真 颯 陸 健太 奏太 響 拓海 優斗 航 駿 直樹 圭 湊 樹 亮 大和 遼'.split(' ');
const sur = n => n.split(' ')[0], given = (id, style) => { const l = [2, 4].includes(style) ? BOYS : GIRLS; return l[(id * 7 + 3) % l.length]; }; // 髪型2と4は男子
const IDEAL = { f: .1, o: .03, c: .19, g: .03, s: .11, h: .09, t: .14, b: .1, e: .06, u: .06, k: .03, p: .09 }, TR = Object.keys(TRAITS);
// 運は、記録に入れた種と「年・週・場面」から決める。読みこみ直しても、同じ結果になる
const mul = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h; };
const dice = (S, tag) => mul(hash(`${S.seed}/${S.y}/${S.w}/${tag}`));
const key = (S, tag) => { R = dice(S, tag); };
export const roll = (S, tag) => dice(S, tag)();
export const exam = (S, d = 0) => EXAMS.includes(S.w + d);
export const weekName = w => `${(Math.floor(w / 4) + 3) % 12 + 1}月${w % 4 + 1}週`;
export const skill = m => mean(m.sk);
export const song = S => SONGS.find(s => s.id === S.song);
export const kadai = S => KADAI.find(s => s.id === S.kadai);
/* その年の課題曲4曲。毎年入れかわり、3年でひと回りする */
export const kadaiYear = S => KADAI.filter(g => (g.set || 0) === (S.y - 1) % 3);
export const finish = S => kadai(S) ? S.piece * .6 + (S.set || 0) * .4 : S.piece; // 課題曲4割、自由曲6割
export const active = S => S.members.filter(m => !m.away); // 引退した3年生をのぞく
// パートリーダー(学年が上で、腕前の高い人)と学生指揮者(リズム感と音程のよい2年生)
export const partLead = (S, p) => active(S).filter(m => m.inst === p).sort((a, b) => b.grade * 100 + skill(b) - a.grade * 100 - skill(a))[0];
export const conductor = S => { const l = active(S).filter(m => m.id !== S.lead && !m.hero), top = Math.min(2, Math.max(0, ...l.map(m => m.grade))); return l.filter(m => m.grade === top).sort((a, b) => b.sk[1] + b.sk[2] - a.sk[1] - a.sk[2])[0]; };

function member(S, inst, grade, lo, hi, o = {}) {
  const id = S.next++, free = NAMES.filter(n => !S.members.some(m => sur(m.name) === n) && !S.quits.some(q => sur(q) === n)), style = R() * 6 | 0;
  return { id, name: `${pickOne(free)} ${given(id, style)}`, inst, grade, trait: pickOne(TR), sk: SKILLS.map(() => rnd(lo, hi)), mood: rnd(48, 66), tired: 15, low: 0, join: rnd(-1, 1), stage: 0, hair: R() * 6 | 0, style, ...o };
}
export function newGame() {
  const S = { seed: Math.random() * 2 ** 32 >>> 0, v: 6, y: 1, w: 0, gear: {}, age: {}, books: {}, budget: 'save', culture: 0, alumni: [], history: [], div: 'small', team: null, camp: null, ens: null, lead: 1, trophies: 0, next: 0, members: [], quits: [], song: null, piece: 0, unity: 16, tunes: { school: 38 }, rep: 10, image: 20, trust: 20, invite: 0, ads: 0, money: 150000, fee: 2000, ledger: [], accept: {}, done: {}, lesson: {}, spoke: false, contests: [], concert: null, hot: 't', seen: {} }; key(S, 'new');
  [['c', 3], ['t', 2], ['s', 3], ['u', 3], ['f', 2], ['p', 3]].forEach(([i, g]) => S.members.push(member(S, i, g, 14, 26, i === 't' ? { hero: true, name: '水野 ひなた', trait: 'shy', sk: [32, 24, 26, 25, 30], mood: 58 } : {})));
  S.members.forEach(m => { m.start = skill(m); m.first = Math.round(m.start); }); S.ledger.push([0, '学校の予算', 150000]);
  return S;
}
export function pay(S, name, yen) { yen = Math.round(yen); if (!yen) return; S.money += yen; const k = name.replace(/「.*」/, '').replace(/^(.*)の(謝礼|運搬|楽器|レッスン|参加費と移動|移動)$/, (_, a, b) => ({ 謝礼: '行事の謝礼', 運搬: '行事の運搬', 楽器: '楽器の買いかえ', レッスン: 'レッスン', 参加費と移動: '大会の参加費と移動', 移動: 'アンサンブルの移動' })[b]); (S.books ||= {})[k] = (S.books[k] || 0) + yen; S.ledger.push([S.w, name, yen, S.y]); if (S.ledger.length > 80) S.ledger.shift(); }
export function migrate(S) { // 以前の版の記録も続けられるようにする
  if (S?.v === 5) Object.assign(S, { v: 6, y: 1, gear: {}, culture: 5, alumni: [], history: [], div: S.song ? 'open' : 'small', team: null, camp: null, ens: null, lead: (S.members.find(m => m.hero) || S.members[0])?.id, trophies: 0 });
  return S?.v === 6 && S.members?.length ? (S.fee = { 1000: 1500, 3000: 2500 }[S.fee] || S.fee, S.books ||= {}, S.age ||= {}, S.budget ||= 'save', S.seed ??= Math.random() * 2 ** 32 >>> 0, S.members.forEach(m => { if (!m.name.includes(' ')) m.name += ' ' + given(m.id, m.style); }), S) : null;
}

// ---- 部全体の力 ----
// 各能力は「平均7割+苦手な3分の1の平均3割」。うまい子だけでは良い演奏にならない
export const gear = (S, p) => S.gear[p] || 0;
// 楽器が良いと、音色と音程が本番でも少し良くなる
export function band(S, M = active(S)) {
  return SKILLS.map((_, k) => { const a = M.map(m => Math.min(100, m.sk[k] + (k === 0 || k === 2 ? gear(S, m.inst) * 5 : 0))).sort((x, y) => x - y); return mean(a) * .7 + mean(a.slice(0, Math.max(1, Math.ceil(a.length / 3)))) * .3; });
}
export const power = (S, M = active(S)) => sum(M.map(skill));      // 総合力=全員の腕前の合計
// 大会に出るメンバー。決める前は、人数の上限まで腕前順
export function team(S) { const A = active(S), l = S.team ? A.filter(m => S.team.includes(m.id)) : [], max = DIVS[S.div].max; return l.length ? l : A.length > max ? [...A].sort((a, b) => skill(b) - skill(a)).slice(0, max) : A; }
export function setTeam(S, how) { const max = DIVS[S.div].max, v = m => skill(m) + (how === 'senior' ? m.grade * 40 : how === 'mood' ? m.mood * .5 : 0); S.team = [...S.members].sort((a, b) => v(b) - v(a)).slice(0, max).map(m => m.id); const out = S.members.filter(m => !S.team.includes(m.id)); out.forEach(m => feel(m, m.grade === 3 ? -14 : -6)); return out; }
export const contests = S => (S.div === 'small' ? [...CONTESTS.slice(0, 3), EAST] : CONTESTS).map((c, i) => ({ ...c, mean: c.mean - DIVS[S.div].easy[i] + (i === 2 && S.div === 'open' && has(S, 'chased') ? 1.5 : 0), pass: i === DIVS[S.div].last ? 0 : c.pass }));
export const avgOf = (S, k) => mean(active(S).map(m => m[k]));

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
/* お金の壁1:上の大会ほど、楽器そのものの響きも聴かれる。出演者の楽器の平均が目安に足りないと減点 */
export const GEARNEED = { open: [0, .4, 1, 1.6], small: [0, 0, .5, .9], mid: [0, .3, .8, 1.3] };
export const gearGap = (S, M = team(S), i = Math.min(3, S.contests.length)) => Math.max(0, (GEARNEED[S.div] || GEARNEED.open)[i] - mean(M.map(m => gear(S, m.inst))));
export function contestScore(S, extra = 0) {
  const M = team(S), g = song(S), f = fit(S, g, M), nerve = mean(M.map(m => m.trait === 'stage' ? 3 : m.trait === 'shy' ? -4 + Math.min(4, m.stage) : 0)) * 2;
  const parts = [['出演者の力', f.ability * .45], ['まとまり', S.unity * .2], [kadai(S) ? '課題曲と自由曲の完成度' : '曲の完成度', finish(S) * .35], ['曲の難しさ', f.bonus], [f.match >= 0 ? '持ち味が曲に合った' : '曲に力が届かなかった', f.match]];
  if (f.thin < -.5) parts.push(['響きが薄かった', f.thin]); { const few = S.div === 'open' ? -Math.min(9, Math.max(0, 40 - M.length) * .5) : 0; if (few <= -.5) parts.push(['大編成の部としては人数が少なく、響きで負けた', few]); } /* 大編成の部は、人数の多い学校と響きをくらべられる */ if (f.mud) parts.push(['人数が多く、音が濁った', f.mud]); if (f.key) parts.push([`${PARTS[g.key]}がいなかった`, f.key]); if (f.dull) parts.push(['曲がやさしすぎた', f.dull]);
  { const sh = gearGap(S, M); if (sh > .15) parts.push(['楽器の響きで、強い学校に差をつけられた', -sh * 2.5]); }
  if (S.div === 'open' && S.contests.length === 3 && S.champY === S.y - 1) parts.push(['去年の金賞校として、きびしく聴かれた', -1.5]);
  if (Math.abs(nerve) > .3) parts.push(['本番の度胸', nerve]); if (has(S, 'hope')) { const green = -M.filter(m => m.stage < 3).length / M.length * 5; if (green <= -.5) parts.push(['舞台に慣れていない部員が、期待の重さにのまれた', green]); } const t = (avgOf(S, 'mood') - 55) * .12 - Math.max(0, avgOf(S, 'tired') - 45) * .15; parts.push(['やる気と疲れ', t]); if (extra) parts.push(['本番の判断', extra]); if (S.hallPrep === S.y * 10 + S.contests.length) parts.push(['ホール練習の成果', 2]);
  return { score: clamp(sum(parts.map(p => p[1]))), parts, fit: f };
}
export const GOLD = 97.5; /* 全国大会の金賞の点 */
export function judge(S, i, score) {
  key(S, 'judge' + i); S.peak = Math.max(S.peak || 0, i + (S.div === 'open' ? 10 : 0)); const L = contests(S), c = L[i], top = i === 3 && S.div === 'open', gauss = () => (R() + R() + R() + R() - 2) * 1.7;
  const names = top ? ['北嶺', '白鳥台', '港南第一', '桜ヶ岡', '青雲', '東雲', '緑が原', '清流'] : ['緑が原', '東雲', '北川台', '港南第一', '桜ヶ岡', '清流', '西山', '白鳥台'];
  /* 全国大会は、強い学校がそろう。金賞の点(GOLD)をこえる学校がかならず2校はいるので、1位なのに銀賞、とはならない */
  const all = names.map((n, k) => ({ name: n + '高校', score: top ? (k < 2 ? clamp(GOLD + .6 + R() * 3) : clamp(GOLD - 4.5 + gauss() * 3.2)) : clamp(c.mean + gauss() * c.sd * 1 + (k < 2 ? 2 : 0)) })).concat({ name: 'ひだまり高校', me: true, score }).sort((a, b) => b.score - a.score);
  const rank = all.findIndex(x => x.me) + 1, gold = top ? GOLD : c.mean + 2, medalOf = s => s >= gold ? '金賞' : s >= gold - 9 ? '銀賞' : '銅賞';
  all.forEach((x, k) => { x.medal = medalOf(x.score); x.go = i < L.length - 1 && k < c.pass && x.medal === '金賞'; }); // 代表になれるのは金賞の中から
  const me = all[rank - 1]; S.contests.push({ i, score, medal: me.medal, go: me.go, rank }); if (me.medal === '金賞') { S.trophies++; if (top) { S.champ = (S.champ || 0) + 1; S.champY = S.y; } } S.culture = clamp(S.culture + (me.go ? 2 : me.medal === '金賞' ? 1.2 : .4));
  const d = me.medal === '金賞' ? 9 : me.medal === '銀賞' ? 3 : -2; rise(S, 'rep', (d + (me.go ? 6 : 0)) * (S.div === 'small' ? .6 : 1)); S.members.forEach(m => { m.mood = clamp(m.mood + (me.go ? 8 : me.medal === '金賞' ? -2 : -5)); m.stage++; });
  return { all, rank, me };
}

// ---- 毎週の練習 ----
export const FAIL = S => { const t = avgOf(S, 'tired'); return t >= 70 ? 30 : t >= 50 ? 10 : 0; };
// 伸びの限界は、部の文化と学年で上がる。長く育てた部ほど、上のほうまで伸びる
/* お金の壁2:力が62をこえると、先生だけの指導では伸びが半分になる。その年にプロのレッスンか合宿をすると、もとの速さで伸びる */
export const WALL = 62; export const walled = S => S.pro !== S.y && S.members.filter(m => Math.max(...m.sk) > WALL).length;
const ceil = (S, m) => 44 + S.culture * .24 + m.grade * 2.5;
// 評判や信頼は、高くなるほど上がりにくい
const rise = (S, key, v) => S[key] = clamp(S[key] + (v > 0 ? v * Math.max(.08, 1.1 - S[key] / 90) * .8 : v));
// やる気が高いほど、たくさん練習し(練習量)、同じ練習でもよく身につく(身につき方)。やる気50で1倍
export const amount = m => (.6 + m.mood / 125) * (m.tired > 70 ? .5 : m.tired > 50 ? .8 : 1);
const quality = m => .7 + m.mood / 167;
export const volume = S => mean(active(S).map(amount));
export const amountWord = v => v < .88 ? '少なめ' : v < 1.05 ? 'ふつう' : v < 1.2 ? '多め' : 'たっぷり';
function grow(S, m, k, v) { v *= 1.04;
  const t = m.trait === 'hard' ? 1.15 : m.trait === 'rival' && S.members.filter(x => x.inst === m.inst).length > 1 ? 1.12 : 1;
  m.sk[k] = clamp(m.sk[k] + v * t * amount(m) * quality(m) * Math.max(.05, 1.37 - m.sk[k] / ceil(S, m)) * (S.spur > S.y * 48 + S.w ? 1.25 : 1) * (m.sk[k] > WALL && S.pro !== S.y ? .5 : 1) * (S.lesson[m.inst] > S.w ? 1.3 : 1) * (S.budget === 'teach' ? 1.06 : 1) * (m.glad > S.y * 48 + S.w ? 1.3 : 1) * (m.grade === 3 && S.w >= STUDY ? .6 : 1) * (S.retired && m.grade < 3 ? 1.1 : 1) * (1 + gear(S, m.inst) * (k === 0 || k === 2 ? .18 : .1))); // 良い楽器は、練習の身につき方も上げる
}
export const STUDY = 28; // 11月から、3年生は受験勉強で練習がゆるやかになる
const feel = (m, v) => m.mood = clamp(m.mood + v * (m.trait === 'calm' ? .5 : 1), m.hero || m.lead ? 25 : 0);
const tire = (m, v) => m.tired = clamp(m.tired + v * (m.trait === 'hard' && v > 0 ? 1.2 : 1));

// 個人・パート・合奏は毎週すべて行う。どれに力を入れるかで、時間の割りふりが変わる
export const SHARE = { ind: [.6, .2, .2], part: [.2, .6, .2], ens: [.2, .2, .6], even: [.28, .28, .28], rest: [.1, .1, .1], proPart: [.2, .6, .2], proBand: [.2, .2, .6], hall: [.1, .2, .7], invite: [.2, .2, .2], bazaar: [.2, .2, .2], ads: [.2, .2, .2], sponsor: [.2, .2, .2], marchP: [.15, .25, .3] };
// 効果の大きさ(その練習だけに1週間を使った場合)。sk=[音色,リズム感,音程,技術,表現力]
export const IND = {
  own: { mood: 0, tired: 5 }, tone: { sk: [6, .6, 1.4, .6, .6], mood: -2, tired: 5 }, rhythm: { sk: [.6, 6, .6, 1.4, .6], mood: -1, tired: 5 }, pitch: { sk: [1, .6, 6, 0, 1], mood: 0, tired: 2, unity: 1.5 },
  scale: { sk: [1, 1, .6, 6, 0], mood: -2, tired: 6 }, listen: { sk: [.6, .6, .6, 0, 5], mood: 1, tired: 2 },
};
const EXTRA = { rest: { mood: 6, tired: -25 }, invite: { mood: 1, tired: 2 }, bazaar: { mood: 1, tired: 4 }, ads: { mood: 1, tired: 2 }, sponsor: { mood: 1, tired: 3 }, marchP: { mood: 3, tired: 9 }, proPart: { mood: 3, tired: 0 }, proBand: { mood: 3, tired: 0 }, hall: { mood: 3, tired: 2 }, even: { mood: 1, tired: 0 } };
// 3つの練習の中身。一度決めると、変えるまで続く
/* プログラムの広告集め:定期演奏会を予約したあと、商店街を回る。信頼と評判が高く、会場が大きいほど集まる。年に2回まで(2回目は4割) */
export const sponsorRate = S => S.concert ? [1, .4][S.spo?.y === S.y ? S.spo.n : 0] || 0 : 0;
export const sponsorYen = S => S.concert ? Math.round((8000 + S.trust * 400 + S.rep * 200) * [1, 1.4, 2, .6][S.concert.hall] * sponsorRate(S) / 1000) * 1000 : 0;
export const bazaarRate = S => [1, .5, .15][S.baz?.y === S.y ? S.baz.n : 0] || 0;
export const proOk = S => !(S.proAt >= S.y * 100 + S.w - 1);
export function plan(S) {
  const P = S.plan ||= { ind: 'own', part: 'hot', ens: S.song ? 'song' : 'school' };
  if (!IND[P.ind]) P.ind = 'own'; if (P.ens === 'song' ? !S.song : P.ens === 'kadai' ? !kadai(S) : P.ens !== 'basic' && !TUNES[P.ens]) P.ens = 'school';
  if (P.part === 'ens' ? !ensNext(S) : !['hot', 'section'].includes(P.part) && !S.members.some(m => m.inst === P.part)) P.part = 'hot';
  return P;
}
// 前の週とのつながり。小さい単位から積み上げると効き、同じ重点が続くと慣れて効きにくくなる
const TUNING = { skill: .62, unity: .4, piece: .48 }; // 難しさの調整
const KIND = { ind: 'ind', part: 'part', proPart: 'part', ens: 'ens', proBand: 'ens', hall: 'ens' };
export function flow(S, id) {
  const k = KIND[id], f = S.focus; if (!k || !f) return { k: 1 };
  if (f.k === k) return f.n >= 3 ? { k: .7, bad: 1, text: `${f.n + 1}週続けて同じ重点。慣れて、効き目が3割下がる。` } : f.n === 2 ? { k: .85, bad: 1, text: '3週続けて同じ重点。少し慣れて、効き目が下がる。' } : { k: 1 };
  if (f.k === 'ind' && k === 'part') return { k: 1.3, text: '先週の個人練習が生きて、効き目が3割上がる。' }; if (f.k === 'part' && k === 'ens') return { k: 1.3, text: '先週のパート練習が生きて、効き目が3割上がる。' };
  return { k: 1 };
}
/* 重点の6割のほか、残りの4割をどう分けるか(S.lean:-1 前を多め、0 半分ずつ、1 後ろを多め) */
export const share = (S, id) => { const W = SHARE[id], x = ['ind', 'part', 'ens'].indexOf(id), l = S.lean?.[id] || 0; if (x < 0 || !l) return W; const o = [0, 1, 2].filter(n => n !== x), r = [...W]; r[o[0]] = l < 0 ? .3 : .1; r[o[1]] = l < 0 ? .1 : .3; return r; };
/* 「練習を見てください」k:見てもらう力 q:ミニゲームの出来(0.6 うまくいかない、1 ふつう、1.4 ぴったり) */
export function watch(S, id, k, q = 1) { const m = S.members.find(x => x.id === id), b = m.sk[k]; grow(S, m, k, 5 * q); feel(m, 2 + 5 * q); for (const o of S.members) if (o !== m && o.inst === m.inst) grow(S, o, k, 1.4 * q); S.unity = clamp(S.unity + .4 * q); if (q > 1.2) S.culture = clamp(S.culture + .3); /* 見てもらった部員のコツは、同じパートにも広がる */ return m.sk[k] - b; }
export function load(S, id) { // やる気と疲れの増減、失敗の確率
  const P = plan(S), [i, p, e] = share(S, id), X = EXTRA[id] || { mood: 0, tired: 0 }, I = IND[P.ind];
  return { mood: Math.round((I.mood * i + e + X.mood) * 10) / 10, tired: Math.round(I.tired * i + (P.part === 'section' ? 6 : 5) * p + 8 * e + X.tired), fail: ['rest', 'invite', 'bazaar', 'ads', 'sponsor', 'marchP'].includes(id) ? 0 : FAIL(S) };
}
export const lessonCost = (S, y) => (S.budget === 'teach' ? y / 2 : y) * .75;
export const care = S => S.members.reduce((a, m) => a + 420 + gear(S, m.inst) * 60, 0); // 良い楽器ほど、手入れにお金がかかる
export function setBudget(S, id) { const b = BUDGETS[id], y = b.yen + (b.per || 0) * S.members.length; S.budget = id; if (y) pay(S, `予算方針「${b.name}」`, -y); }
/* 曲から学べること:曲ごとに伸びる力が違う。新しい曲は学びが多く(はじめの3週は1.3倍)、同じ曲を続けると減っていく(6週目から、1週ごとに−8%、下限30%)。年が変わると元にもどる */
export function learn(S, k) {
  if (k === 'basic' || !k) return null; const g = k === 'song' ? song(S) : k === 'kadai' ? kadai(S) : null, t = TUNES[k]; if (!g && !t) return null;
  const up = g ? g.w.map(v => .4 + v / sum(g.w) * 3.6) : [0, 1, 2, 3, 4].map(x => x === t.up[0] ? 2.3 : x === t.up[1] ? 1.6 : .5), id = g ? g.id : k, n = (S.drill || {})[id] || 0;
  return { id, up, n, k: n < 3 ? 1.3 : n < 5 ? 1 : Math.max(.3, 1 - (n - 4) * .08), top: [0, 1, 2, 3, 4].sort((a, b) => up[b] - up[a]).slice(0, 2) };
}
export function practice(S, id, opt) {
  key(S, 'practice'); const P = plan(S), L = load(S, id), test = exam(S), gig = events(S).some(e => e.w === S.w && !e.must && S.accept[e.id]), bad = !test && R() * 100 < L.fail, k = (bad ? .5 : 1) * (test ? .5 : 1) * (gig ? .8 : 1), ALL = active(S), n = ALL.length, hall = id === 'hall', wand = conductor(S), notes = [], main = KIND[id], link = flow(S, id).k;
  const [i, p, e] = share(S, id).map((v, x) => v * k * (main === ['ind', 'part', 'ens'][x] ? link : 1)), pro = id === 'proPart', band_ = id === 'proBand', part = pro ? opt : P.part === 'hot' ? S.hot : P.part;
  /* 部の文化は、練習の質で育つ:積み上げがつながった週、やる気の高い週に伸び、失敗や同じ重点の続けすぎで下がる */
  { const fl = flow(S, id), hi = mean(ALL.map(m => m.mood)); S.culture = clamp(S.culture + (main ? .08 : id === 'even' ? .05 : 0) + (fl.k > 1 ? .4 : fl.bad ? -.15 : 0) + (main || id === 'even' ? (hi >= 68 ? .2 : hi >= 58 ? .08 : hi < 45 ? -.12 : 0) : 0) + (bad ? -.3 : 0) + (band_ ? .35 : pro ? .2 : 0)); }
  const LN = learn(S, P.ens), LU = LN ? LN.up.map(v => v * LN.k) : [.6, .8, .7, .7, 1.1]; if (LN && !band_ && P.ens !== 'basic') (S.drill ||= {})[LN.id] = (S.drill[LN.id] || 0) + e / .6; /* その曲を合奏した量(合奏に重点を置いた週を1と数える) */
  const small = clamp(Math.sqrt(18 / n), .6, 1.4), before = { p: S.piece, u: S.unity }; // 少人数ほど、まとまりやすい
  const zeal = mean(ALL.map(m => amount(m) * quality(m))), eager = ALL.filter(m => m.mood >= 80 && m.tired <= 50).length, idle = ALL.filter(m => m.mood < 35).length, PL = {};
  for (const m of ALL) {
    const pl = PL[m.inst] ||= partLead(S, m.inst), led = pl === m ? 1 : .8 + skill(pl) / 150; /* パートリーダーが上手いほど、先生が見ていないパートも伸びる */
    const g = [0, 0, 0, 0, 0], low = [0, 1, 2, 3, 4].sort((a, b) => m.sk[a] - m.sk[b]), inn = m.inst === part;
    if (P.ind === 'own') low.forEach((x, r) => g[x] += (r ? .7 : 5) * i); else IND[P.ind].sk.forEach((v, x) => g[x] += v * i);
    if (part === 'section' && !pro) [.8, .8, 1.2, .8, .8].forEach((v, x) => g[x] += v * p);
    else if (part === 'ens' && !pro) { const v = S.ens.ids.includes(m.id) ? 3.6 : .9; g.forEach((_, x) => g[x] += v * p); }
    else if (inn) { const v = (pro ? 24 : 7.5) * (S.hot === part ? 1.35 : 1); low.forEach((x, r) => g[x] += v * (r < 2 ? 1 : pro ? .6 : .4) * p); } // 先生が見るパート
    else low.slice(0, 2).forEach((x, r) => g[x] += (pro ? 5 : 2.4 * led) / (r + 1) * p);
    (band_ ? [3, 2.8, 3.5, 2.2, 4.5] : P.ens === 'basic' ? [1.5, 1.2, 1.9, .9, .4] : LU).forEach((v, x) => g[x] += v * e); // basic:基礎合奏。曲の合奏は、曲によって伸びる力が違う
    g.forEach((v, x) => grow(S, m, x, v * TUNING.skill)); feel(m, bad ? -5 : L.mood + (inn && main === 'part' ? 2 : 0)); tire(m, test ? Math.min(L.tired, L.tired * .5 - 6) : L.tired);
  }
  if (P.ens !== 'basic' && id !== 'rest') enjoy(S, P.ens, 3 * e, .8 * e, ALL); /* 合奏で、やりたい曲や好きな種類の曲を練習すると、やる気が上がる */
  if (part === 'ens' && !pro) S.ens.prep = clamp(S.ens.prep + 13 * p * Math.min(1.3, zeal));
  const mm = mean(ALL.map(m => m.mood)), apart = has(S, 'junior') && Math.sqrt(mean(ALL.map(m => (m.mood - mm) ** 2))) > 15; if (apart && (main === 'ens' || main === 'part')) notes.push('やる気の差が大きく、まとまりが育ちにくい');
  const u = (apart ? .75 : 1) * ((IND[P.ind].unity || 0) * i + (part === 'section' ? 7 : 1.5) * p + (band_ ? 12 : P.ens === 'basic' ? 8 * (.85 + (wand ? wand.sk[1] + wand.sk[2] : 60) / 500) : hall ? 7 : 5) * e) * zeal * TUNING.unity; S.unity = clamp(S.unity + u * small * (1.2 - S.unity / 100));
  if (!['song', 'basic', 'kadai'].includes(P.ens)) { const t = P.ens; if (S.tunes[t] == null) { S.tunes[t] = 0; pay(S, `楽譜「${TUNES[t].name}」`, -5000); } S.tunes[t] = clamp(S.tunes[t] + (band_ ? 60 : 38) * e * zeal * (.8 + mean(band(S)) / 200)); S.keep = t; if (S.tunes[t] >= 60 && !(S.known ||= []).includes(t)) { S.known.push(t); ALL.forEach(m => m.sk.forEach((_, x) => grow(S, m, x, x === 4 ? 2 : 1))); S.culture = clamp(S.culture + 1); notes.push(`「${TUNES[t].name}」が仕上がった。新しい曲の経験で、表現の幅が広がった(${S.known.length}曲目)`); } }
  if (kadai(S) && P.ens === 'kadai') { const f = fit(S, kadai(S)), v = (band_ ? 44 : hall ? 30 : 24) * e * zeal * TUNING.piece * [1, .9, .65, .4][f.reach]; S.set = clamp(Math.max(S.set || 0, Math.min(f.cap, (S.set || 0) + v))); }
  if (kadai(S) && part === 'section') S.set = clamp(Math.min(Math.max(S.set || 0, fit(S, kadai(S)).cap), (S.set || 0) + 7 * p * zeal * TUNING.piece));
  if (hall) { pay(S, 'ホール練習', -50000); S.hallPrep = S.y * 10 + S.contests.length; ALL.forEach(m => m.stage++); notes.push('本番と同じ広さで、響きを確かめた'); }
  if (S.song) {
    const f = fit(S, song(S)), onSong = P.ens === 'song', deep = main === 'ens' && onSong || main === 'part' && part === 'section'; let v = ((part === 'section' ? 9 : 4) * p + (onSong ? (band_ ? 25 : hall ? 17 : 13) * e : 0)) * zeal * TUNING.piece * [1, .9, .65, .4][f.reach];
    if (kadai(S) && onSong && main === 'ens') S.set = clamp(Math.max(S.set || 0, Math.min(fit(S, kadai(S)).cap, (S.set || 0) + v * .5))); /* 自由曲の合奏は、課題曲にも半分生きる */
    if (kadai(S) && P.ens === 'kadai' && main === 'ens') v += 7 * e * zeal * TUNING.piece * [1, .9, .65, .4][f.reach];
    if (S.piece + v > f.cap) { v = Math.max(0, f.cap - S.piece); if (deep) notes.push('今の力では、曲はこれ以上仕上がらない。一人一人の力を伸ばそう'); } S.piece = clamp(S.piece + v);
    if (f.reach >= 2 && deep) { ALL.forEach(m => feel(m, f.reach === 3 ? -5 : -2)); notes.push(f.reach === 3 ? '曲が難しすぎて、自信をなくす部員が出ている' : '曲が難しく、くじけそうな部員がいる'); }
  }
  if (test) notes.push('テスト期間で、練習は半分だった'); else if (gig && id !== 'rest') notes.push('行事の準備で、練習の効き目が2割下がった'); if (S.w === STUDY && S.members.some(m => m.grade === 3)) notes.push('3年生は受験勉強が始まり、伸びがゆるやかになる');
  S.slack = main || id === 'even' || id === 'marchP' ? 0 : (S.slack || 0) + 1; /* マーチング練習は、しっかりした練習として数える */ // 練習の少ない週が続くと、部員は物足りなくなる
  if (S.slack >= 3) { ALL.forEach(m => feel(m, -(4 + S.slack))); S.image = clamp(S.image - 3); notes.push('練習の少ない週が続き、物足りない部員がいる。部のイメージも下がった'); }
  if (main) S.focus = { k: main, n: S.focus?.k === main ? S.focus.n + 1 : 1 }; else S.focus = null;
  if (id === 'invite') { S.invite = Math.min(4, S.invite + 2); rise(S, 'image', 5); }
  if (id === 'ads') S.ads = Math.min(100, S.ads + 35);
  if (id === 'marchP' && S.march) { const hi = mean(ALL.map(m => m.mood)), v = 15 * (.6 + hi / 200) * (bad ? .4 : 1); S.march.prep = clamp(S.march.prep + v); /* 歩きながら吹くと、リズム感がよく伸び、息の支え(音色)と見せる力(表現力)もつく */ ALL.forEach(m => { grow(S, m, 1, 2.6); grow(S, m, 0, .8); grow(S, m, 4, .8); }); S.unity = clamp(S.unity + 2.2); notes.push(`歩きながら吹く練習をした。マーチングの仕上がり +${Math.round(v)}。リズム感とまとまりも伸びた`); }
  else if (S.march && marchNext(S) && ['ind', 'part', 'ens', 'even'].includes(id)) S.march.prep = clamp(S.march.prep + 2.5 * (bad ? .4 : 1)); /* ふだんの練習でも、朝の行進で少しずつ仕上がる */
  if (id === 'sponsor') { const v = sponsorYen(S), b = S.spo?.y === S.y ? S.spo : S.spo = { y: S.y, n: 0 }; pay(S, 'プログラムの広告料', v); b.n++; rise(S, 'trust', 1); notes.push(`商店街を回って、プログラムの広告を集めた(${v.toLocaleString()}円)`); }
  if (id === 'bazaar') { const b = S.baz?.y === S.y ? S.baz : S.baz = { y: S.y, n: 0 }; pay(S, 'バザーの売り上げ', (18000 + S.trust * 300) * bazaarRate(S)); b.n++; } // 同じ年にくり返すと、売り上げは減る
  if (pro || band_) { S.proAt = S.y * 100 + S.w; S.pro = S.y; } // 講師を呼べるのは2週に1度
  if (pro) { pay(S, `${PARTS[opt]}のレッスン`, -lessonCost(S, 20000)); S.lesson[opt] = S.w + 5; } if (band_) pay(S, '合奏指導の講師', -lessonCost(S, 40000));
  return { bad, notes, dp: S.piece - before.p, du: S.unity - before.u, eager: id === 'rest' ? 0 : eager, idle: id === 'rest' ? 0 : idle };
}
export function talkTo(S, m, how) {
  S.spoke = true; const g = { hard: 'praise', stage: 'advise', shy: 'listen', mood: 'praise', rival: 'advise', calm: 'listen' }[m.trait] === how, k = g ? 1.8 : .55; if (g) S.culture = clamp(S.culture + .1);
  if (how === 'praise') m.mood = clamp(m.mood + 10 * k); if (how === 'advise') { const i = m.sk.indexOf(Math.min(...m.sk)); grow(S, m, i, 5 * k); m.mood = clamp(m.mood + 3 * k); } if (how === 'listen') { m.mood = clamp(m.mood + 7 * k); m.tired = clamp(m.tired - 14 * k); m.worry = 0; } if (m.mood >= 24) m.low = 0;
  return g;
}

// ---- 行事 ----
export function join(S, how) {
  key(S, 'join');
  const rows = [['もともとの希望者', 2], [`演奏の評判 ${Math.round(S.rep)}`, Math.round(S.rep) * .06], [`部のイメージ ${Math.round(S.image)}`, Math.round(S.image) * .07], ...(S.trust >= 20 ? [[`地域の信頼 ${Math.round(S.trust)}`, Math.round(S.trust) * .04]] : []), ['勧誘のがんばり', S.invite], ...(S.champ ? [['全国金賞にあこがれて', S.champY === S.y - 1 ? 4 : 2]] : []), ...(S.fee === 2000 ? [] : [['部費の負担', S.fee < 2000 ? 1 + S.members.length * .06 : -1.5 - S.members.length * .08]])], raw = Math.floor(sum(rows.map(r => r[1])) + 1e-9), n = Math.max(0, Math.min(raw, 70 - S.members.length)), add = []; if (n < raw) rows.push(['音楽室に入りきれない', n - raw]); // 部員は70人まで
  const goal = S.members.length + n, want = { ...IDEAL }; for (const p of { wood: 'focgs', brass: 'thbe', base: 'ukp' }[how] || '') want[p] *= 1.5;
  for (let i = 0; i < n; i++) {
    const inst = Object.keys(want).map(p => [p, want[p] * goal - S.members.filter(m => m.inst === p).length]).sort((a, b) => b[1] - a[1])[0][0];
    const pro = R() < Math.min(.8, .3 + S.rep * .005), up = S.culture * .06, m = member(S, inst, 1, (pro ? 22 : 8) + up, (pro ? 34 : 18) + up, { pro }); m.start = skill(m); m.first = Math.round(m.start); S.members.push(m); add.push(m);
  }
  S.unity = clamp(S.unity - 4); return { n, rows, pro: add.filter(m => m.pro).length };
}
export function show(S, e, tune, bonus = 0) { // 小さな演奏会。bonus:本番の合図の出来
  const t = TUNES[tune], best = wish(S, e), ok = best === tune || e.like.includes(t.kind), U = S.used ||= {}, again = tune === 'school' ? 0 : Math.max(0, (U[tune] || 0) - 1), fin = S.tunes[tune] || 0, top = 25 + fin * .75, q0 = clamp(mean(band(S)) * .5 + S.unity * .15 + fin * .4 + (ok ? 8 : -12) + (best === tune ? 8 : 0) - again * 7 + bonus), q = Math.min(q0, top), raw = q0 > top + 3, /* 仕上がっていない曲は、部の力が高くても出来に上限がある(仕上がり47で、やっと大成功に届く) */ /* 同じ年に同じ曲を3回以上使うと、「またこの曲」と反応が下がる */ k = clamp((q - 25) / 35, -.5, 1.5), got = [];
  const up = (key, name, v) => { if (!v) return; const old = S[key]; rise(S, key, v * k * (S.budget === 'town' ? 1.6 : 1)); got.push([name, Math.round(S[key] - old)]); };
  up('rep', '演奏の評判', e.rep); up('image', '部のイメージ', e.image); up('trust', '地域の信頼', e.trust);
  S.members.forEach(m => { feel(m, (e.mood || 0) + (q > 45 ? 1 : q > 25 ? 0 : -3)); tire(m, 4 + (e.tired || 0)); m.stage++; if (e.skill) grow(S, m, 4, e.skill); });
  const fee = e.pay ? Math.round(e.pay * (S.budget === 'town' ? 2 : 1) * (q > 60 ? 1.5 : q > 42 ? 1.2 : q > 25 ? 1 : .7) * (1 + S.rep / 250) / 500) * 500 : 0; /* 謝礼は、出来が良いほど、評判が高いほど多い(大成功でご祝儀) */
  if (fee) pay(S, `${e.name}の謝礼`, fee); if (e.car) pay(S, `${e.name}の運搬`, -e.car); S.keep = tune; S.shows = (S.shows || 0) + 1; U[tune] = (U[tune] || 0) + 1; const glad = enjoy(S, tune, 5, 1);
  return { q, ok, got, again, hit: best === tune, glad, raw, fee, base: e.pay ? e.pay * (S.budget === 'town' ? 2 : 1) : 0 };
}
export function decline(S) { S.trust = clamp(S.trust - 3); }
export function crowd(S, c) { const base = S.members.length * 3 + S.trust * 4 + S.rep * 1.5 + c.ad + S.ads + S.alumni.length * (S.y === YEARS ? 3 : 1); return Math.round(base * ({ 0: 1, 500: .8, 1000: .55 }[c.hall === 3 ? 0 : c.price])); }
export const PROGRAM = [4, 5, 6, 3]; /* 会場ごとの、ちょうどよい曲数(公民館、市民会館、芸術劇場、体育館) */
/* 定期演奏会の格:満足して帰ったお客さんの数(来た人数 × 満足度)で決まる。いちばん上は「伝説の演奏会」 */
export const CONCERTS = [['手作りの演奏会', 0], ['評判の演奏会', 220], ['街の名物', 400], ['名演', 620], ['伝説の演奏会', 850]];
export const happy = c => Math.round((c.come || 0) * (c.sat || 0) / 100);
export const concertRank = c => { const h = happy(c); let i = 0; CONCERTS.forEach(([, n], k) => { if (h >= n && (k < 4 || c.sat >= 90)) i = k; }); return i; };
export const bestConcert = S => Math.max(-1, ...S.history.map(concertRank), ...(S.concert?.come ? [concertRank(S.concert)] : []));
export function concert(S, list, bonus = 0) { // list:演奏する曲
  const c = S.concert; if (c.hall === 3) c.price = 0; /* 学校の体育館では入場料を取れない */ const want = crowd(S, c), seats = HALLS[c.hall][0], come = Math.min(want, seats), full = come / seats * 100;
  const fin = mean(list.map(t => t === 'song' ? S.piece : S.tunes[t] || 0)), play = Math.min(clamp(mean(band(S)) * .45 + S.unity * .2 + fin * .45 + bonus), 30 + fin * .75), /* 曲が仕上がっていないと、演奏の出来に上限がある */ kinds = new Set(list.map(t => t === 'song' ? '本格' : TUNES[t].kind));
  const need = PROGRAM[c.hall], old = list.filter(t => (S.lastProg || []).includes(t === 'song' ? S.song : t)).length, prog = clamp(kinds.size * 13 + Math.min(1, list.length / need) * 30 + fin * .3 - old * 6), /* 大きな会場ほど、たくさんの曲が要る。去年と同じ曲は、常連のお客さんが飽きる */ stage = [35, 65, 90][c.deco], sat = play * .5 + prog * .25 + stage * .1 + full * .15 - 4 - c.price / 125 + [0, 2, 5, -8][c.hall]; /* 体育館は響きが悪く、良いホールは音がよく届く */ // 入場料を取ると、お客さんの目はきびしくなる
  if (c.due) { pay(S, '会場代の残りとトラック', -c.due); c.due = 0; } const income = c.price ? come * c.price : come * Math.round(120 + sat * 3.4); /* 寄付は、満足したお客さんほど多い */ pay(S, c.price ? '演奏会の入場料' : '演奏会の寄付', income);
  Object.assign(c, { want, come, seats, sat, play, prog, stage, full, list, need, old }); const out = c.hall === 3 ? .4 : 1; /* 学校の中の演奏会は、街まで話が広がりにくい */ rise(S, 'trust', (sat - 45) * .25 * (.4 + come / 500) * (sat > 45 ? out : 1)); rise(S, 'rep', (play - 35) * .12 * (.6 + come / 800) * (play > 35 ? out : 1)); rise(S, 'image', (sat - 50) * .12 * (.4 + come / 400) * (sat > 50 ? out : 1)); S.members.forEach(m => { feel(m, sat > 55 ? 10 : 4); m.stage++; }); c.glad = sum(list.map(t => enjoy(S, t, 5, .5))); return c;
}

// ---- 週の終わり ----
export function endWeek(S) {
  key(S, 'week');
  const cheer = S.members.filter(m => m.trait === 'mood').length, avg = mean(S.members.map(skill)), T = avgOf(S, 'tired'), warn = [], leave = [], w0 = S.w;
  for (const m of S.members) {
    if (m.away) continue; if (m.grade === 3 && w0 >= STUDY) feel(m, -1); /* 残った3年生は、受験との両立で少しずつ疲れる */
    if (!m.worry && w0 > 4 && R() < (has(S, 'big') ? .021 : .013) && !m.hero) m.worry = 5; // 悩みごと。話を聞くと解決する
    let d = rnd(-4, 3.4) + (36 - m.mood) * .09 + (m.join || 0) * 2 + Math.min(1.2, cheer * .4) + (S.fee > 2000 ? -2.2 : S.fee < 2000 ? 1.6 : 0); if (m.tired > 60) d -= 3; if (m.tired > 80) d -= 3; if (skill(m) < avg - 9) d -= .8; if (m.mood > 80) d -= 1; if (m.worry) { d -= 8; m.worry--; }
    if (S.budget === 'care') d += 1.2; feel(m, d); m.tired = clamp(m.tired - (S.budget === 'care' ? 5.5 : 3)); m.low = m.mood < 24 ? m.low + 1 : 0; if (m.low >= 3 && S.members.length - leave.length > 4) leave.push(m); else if (m.low) warn.push(m);
  }
  let sulk = 0; if (w0 === 24) for (const m of waiting(S)) { feel(m, -4); sulk++; } /* 10月になっても、やりたい曲を吹けていない部員は、がっかりする */
  for (const t in S.tunes) if (t !== S.keep && S.tunes[t] > 25) S.tunes[t] -= 1; S.keep = null;
  if (T > 60) S.image = clamp(S.image - 1);
  if (S.w % 4 === 3) { leadHelp(S); pay(S, '部費', S.members.length * S.fee); pay(S, '楽器の手入れ', -care(S)); }
  S.w++; S.spoke = false; const own = [...new Set(S.members.map(m => m.inst))]; S.hot = pickOne(own);
  return { warn, leave, arc: arcs(S), sulk };
}
export const keepChance = m => Math.round(clamp(35 + m.stage * 3 + (m.trait === 'calm' ? 15 : 0) - m.tired * .2, 10, 75));
export function persuade(m, S) { if (S) key(S, 'stay' + m.id); const ok = R() * 100 < keepChance(m); if (ok) { m.mood = 45; m.worry = 0; m.tired = clamp(m.tired - 20); m.low = 0; } return ok; }
export function quit(S, m, soft) { /* soft:気持ちを尊重して送り出したとき。仲間や評判への影響が小さい */ S.culture = clamp(S.culture - (soft ? .4 : 1.2)); S.members = S.members.filter(x => x !== m); S.quits.push(m.name); S.image = clamp(S.image - (soft ? 1 : 4)); S.unity = clamp(S.unity - 3); S.members.forEach(x => feel(x, (x.inst === m.inst ? -6 : -2) * (soft ? .4 : 1))); }
// ---- 一人一人の、好きな曲とやりたい曲(部員ごとに決まっていて、変わらない) ----
const KINDS = ['ポップ', '本格', '懐かしい', '子ども向け'];
export function taste(m) { const kind = KINDS[(m.id * 7 + m.hair + m.style) % 4], l = Object.keys(TUNES).filter(k => TUNES[k].kind === kind); return { kind, want: l[(m.id * 3 + m.style) % l.length] }; }
export const waiting = S => S.members.filter(m => m.got !== S.y && !m.away); /* 今年まだ、やりたい曲を本番で吹けていない部員 */
export const fans = (S, t) => S.members.filter(m => taste(m).want === t).length;
const kindOf = t => TUNES[t]?.kind; /* 大会の曲は、好みに関係しない */
/* v:やりたい曲のとき k:好きな種類のとき */
function enjoy(S, t, v, k, M = S.members) { let n = 0; for (const m of M) { const a = taste(m); if (a.want === t) { feel(m, v); n++; if (v >= 5) m.got = S.y; /* 本番で吹けた */ } else if (a.kind === kindOf(t)) feel(m, k); } return n; }
// ---- 物語の章:部が育つほど、新しい難しさが増える ----
export const has = (S, k) => !!S.arc?.includes(k);
export const events = S => EVENTS.filter(e => !e.arc || has(S, e.arc));
export function arcs(S) { const p = S.peak || 0, k = !has(S, 'junior') && S.y >= 2 ? 'junior' : !has(S, 'big') && S.members.length >= 28 ? 'big' : !has(S, 'hope') && p % 10 >= 2 ? 'hope' : !has(S, 'chased') && p === 13 ? 'chased' : !has(S, 'crown') && S.champ ? 'crown' : null; if (k) (S.arc ||= []).push(k); return k; }
/* その年の「リクエスト曲」。定番のない行事でも、2年目からは毎年ちがう曲を頼まれる */
export const wish = (S, e) => e.best || (S.y < 2 ? null : (l => l[(S.y * 5 + EVENTS.indexOf(e) * 3) % l.length])(Object.keys(TUNES).filter(k => k !== 'school' && e.like.includes(TUNES[k].kind))));
/* できるようになったことを、すかさずほめる:本人がしばらくよく伸び、同じパートにも広がり、部の文化が育つ */
export function praise(S, id, k = 0) { const m = S.members.find(x => x.id === id); if (!m) return; m.glad = S.y * 48 + S.w + 5; feel(m, 5); grow(S, m, k, 2); for (const o of S.members) if (o !== m && o.inst === m.inst) feel(o, 1.5); S.culture = clamp(S.culture + .2); }
export const support = (S, trip) => Math.round(trip * Math.min(.9, .5 + S.trust * .005) / 1000) * 1000; /* 全国大会の遠征支援:街と卒業生の寄付。遠征費の5〜9割(地域の信頼が高いほど多い) */
export const tripCost = (S, c) => c.cost + c.ride * team(S).length + truck(team(S).length);
export function forecast(S) { // 3月末の残高の見込みと、その内わけ
  const n = S.members.length, rows = [['今のお金', S.money], ['これからの部費', (12 - Math.floor(S.w / 4)) * n * S.fee], ['これからの楽器の手入れ', -(12 - Math.floor(S.w / 4)) * care(S)]], L = contests(S), i = S.contests.length, on = !i || S.contests[i - 1].go;
  if (S.w <= WHEN.camp && S.camp && !S.done.camped) rows.push([CAMPS[S.camp].name, -CAMPS[S.camp].yen * n]); if (on && L[i] && S.w <= L[i].w) rows.push([L[i].name, -tripCost(S, L[i])]); if (!S.concert) rows.push(['定期演奏会(300席の場合)', -120000 - truck(n)]);
  return { rows, total: Math.round(sum(rows.map(r => r[1]))) };
}
/* 自由に使えるお金:大会と定期演奏会の分を取っておいた残り(3月の見込みと、今あるお金の、少ないほう) */
export const free = S => Math.max(0, Math.min(S.money, forecast(S).total));
/* 取っておく分の内わけ */
export const kept = S => forecast(S).rows.filter(r => r[1] < 0 && !r[0].includes('手入れ'));
/* 卒業生の寄付:笑顔で卒業した人だけが寄付をくれる。力をつけて卒業した人ほど多い(1人600〜2,400円) */
export const alumniGift = S => Math.round(sum(S.alumni.filter(a => a[3]).slice(-80).map(a => 400 + (a[4] ?? 40) * 20)) / 1000) * 1000;
/* 合同練習:疲れるが、やる気が上がり、そのあと3週間は練習の効果が1.25倍になる */
export function joint(S) { S.members.forEach(m => { tire(m, 14); feel(m, 7); m.stage += .5; }); S.spur = S.y * 48 + S.w + 3; }
export const spur = S => Math.max(0, (S.spur || 0) - (S.y * 48 + S.w));
export function report(S) {
  const last = S.contests.at(-1), c = S.concert || {}, D = DIVS[S.div], contest = !last ? 0 : last.i === 3 && S.div === 'open' && last.medal === '金賞' ? 35 : D.pts[last.i] + (last.medal === '金賞' ? 2 : 0), ens = S.ens?.results?.at(-1), up = mean(S.members.map(m => skill(m) - m.start));
  const rows = [['コンクール', contest, 35, last ? `${D.name} ${contests(S)[last.i].name} ${last.medal}` : '出場なし'], ['演奏会の集客', clamp((c.come || 0) / 1000 * 15, 0, 15), 15, `${c.come || 0}人`], ['演奏会の満足度', (c.sat || 0) * .15, 15, `${Math.round(c.sat || 0)}点`],
    ['部員の成長と満足', clamp(clamp(up / 35, 0, 1) * 10 + avgOf(S, 'mood') / 100 * 10 - S.quits.length * 2 + (ens ? ens.i + (ens.medal === '金賞' ? 2 : 1) : 0), 0, 20), 20, `腕前 +${Math.round(up)} 退部 ${S.quits.length}人`], ['地域とのつながり', S.trust * .15, 15, `信頼 ${Math.round(S.trust)}`]];
  return { rows, total: Math.round(sum(rows.map(r => Math.round(r[1])))) };
}

// ---- 合宿、楽器、アンサンブル ----
export function camp(S, theme) {
  const c = CAMPS[S.camp], k = c.k, n = S.members.length; pay(S, c.name, -c.yen * n); S.pro = S.y; const before = [S.piece, S.unity];
  for (const m of S.members) { m.sk.forEach((_, i) => grow(S, m, i, (theme === 'skill' ? 12 : 7) * k)); feel(m, (theme === 'friend' ? 18 : 5) * k); tire(m, 14); m.low = 0; }
  S.unity = clamp(S.unity + (theme === 'friend' ? 18 : 9) * k); if (theme === 'friend') S.culture = clamp(S.culture + 1.5 * k); if (S.song) { const f = fit(S, song(S)); S.piece = clamp(Math.min(Math.max(S.piece, f.cap), S.piece + (theme === 'song' ? 34 : 8) * k * [1, .9, .65, .4][f.reach])); }
  S.focus = { k: 'part', n: 1 }; S.culture = clamp(S.culture + 2); return [S.piece - before[0], S.unity - before[1]];
}
export const gearCost = (S, p) => { const l = gear(S, p); return l >= 3 ? null : Math.round(GEAR[p] * (GEARX[l + 1] - GEARX[l]) / 2000) * 1000; /* 楽器代は、学校と半分ずつ出し合う */ };
export function buy(S, p) { const y = gearCost(S, p); if (y == null || y > S.money) return false; pay(S, `${PARTS[p]}の楽器`, -y); S.gear[p] = gear(S, p) + 1; (S.age ||= {})[p] = 0; S.members.filter(m => m.inst === p).forEach(m => feel(m, 10)); return true; }
export const ensTeams = S => TEAMS.filter(t => Object.entries(t.need).every(([p, n]) => active(S).filter(m => m.inst === p).length >= n));
export function ensPick(S, id, how) { const t = TEAMS.find(t => t.id === id), v = m => skill(m) - (how === 'young' ? m.grade * 40 : 0); return Object.entries(t.need).flatMap(([p, n]) => active(S).filter(m => m.inst === p).sort((a, b) => v(b) - v(a)).slice(0, n)); }
export function ensEnter(S, id, how) { const l = ensPick(S, id, how); S.ens = { id, ids: l.map(m => m.id), prep: 0, results: [] }; plan(S).part = 'ens'; pay(S, 'アンサンブルの参加費と楽譜', -15000); l.forEach(m => feel(m, 5)); return l; }
export const ensMembers = S => active(S).filter(m => S.ens?.ids.includes(m.id));
// 3年生の引退:秋の大会のあと、受験に専念する。定期演奏会には戻ってくる
export function retire(S) { const l = S.members.filter(m => m.grade === 3); l.forEach(m => { m.away = true; m.mood = clamp(m.mood + 12); m.low = 0; m.worry = 0; }); S.retired = 1; S.unity = clamp(S.unity - 5); if (S.team) S.team = null; return l; }
export function comeBack(S) { const l = S.members.filter(m => m.away); l.forEach(m => { delete m.away; m.tired = 10; }); return l; }
export function ensNext(S) { if (!S.ens || ensMembers(S).length < 3) return null; const r = S.ens.results; return r.length && !r.at(-1).go ? null : ENS[r.length] || null; }
export function ensPlay(S, extra = 0) {
  key(S, 'ens'); const l = ensMembers(S), i = S.ens.results.length, c = ENS[i], b = band(S, l), full = l.length / S.ens.ids.length, score = clamp(mean(b) * .7 + S.ens.prep * .3 + extra - (1 - full) * 20 + mean(l.map(m => m.trait === 'stage' ? 4 : m.trait === 'shy' ? Math.min(0, m.stage - 5) : 0)));
  const all = ['白鳥台', '桜ヶ岡', '清流', '港南第一', '東雲', '西山', '青雲'].map(n => ({ name: n + '高校', score: clamp(c.mean + (R() + R() + R() + R() - 2) * 1.7 * c.sd) })).concat({ name: 'ひだまり高校', me: true, score }).sort((a, b) => b.score - a.score);
  const medal = v => v >= c.mean + 3 ? '金賞' : v >= c.mean - 6 ? '銀賞' : '銅賞'; all.forEach((x, k) => { x.medal = medal(x.score); x.go = k < c.pass && x.medal === '金賞'; }); const rank = all.findIndex(x => x.me) + 1, me = all[rank - 1];
  S.ens.results.push({ i, score, medal: me.medal, go: me.go }); if (me.medal === '金賞') S.trophies++; rise(S, 'rep', (me.medal === '金賞' ? 4 : 1) + (me.go ? 2 : 0)); l.forEach(m => { m.stage += 2; feel(m, me.go ? 10 : me.medal === '金賞' ? 4 : 0); m.sk.forEach((_, k) => grow(S, m, k, 1.5)); }); return { all, rank, me };
}
// ---- 部長と世代交代 ----
export const LEAD = { hard: ['率先して練習する', '基礎練習の雰囲気がよくなる(部の文化が育つ)'], stage: ['大舞台で頼れる', '毎月、全員のやる気が少し上がる'], shy: ['やさしく寄りそう', '元気のない部員を支える'], mood: ['いつも明るい', '毎月、部のイメージが上がる'], rival: ['高い目標をかかげる', 'まとまりが育ちやすい'], calm: ['落ち着いている', '毎月、全員の疲れが少し取れる'] };
export function leaders(S) { const g = S.members.filter(m => m.grade === 2), l = g.length ? g : S.members.filter(m => m.grade === 1), hero = l.find(m => m.hero), o = l.filter(m => !m.hero).sort((a, b) => (b.mood + skill(b) * .4) - (a.mood + skill(a) * .4)); return [...(hero ? [hero] : []), ...o].filter((m, i, a) => a.findIndex(x => x.trait === m.trait) === i).slice(0, 3); }
export function setLeader(S, m) { S.members.forEach(x => delete x.lead); m.lead = true; S.lead = m.id; feel(m, 8); }
export const lead = S => S.members.find(m => m.id === S.lead) || S.members.find(m => m.hero) || [...S.members].sort((a, b) => b.grade - a.grade)[0];
function leadHelp(S) { const m = S.members.find(x => x.lead); if (!m) return; const k = .5 + m.mood / 100; /* 部長自身が元気なほど、効き目が大きい */ if (m.trait === 'hard') S.culture = clamp(S.culture + 1 * k); if (m.trait === 'stage') S.members.forEach(x => { feel(x, 2.5 * k); x.stage += .3; }); if (m.trait === 'shy') S.members.filter(x => x.mood < 45).forEach(x => feel(x, 9 * k)); if (m.trait === 'mood') rise(S, 'image', 5 * k); if (m.trait === 'rival') S.unity = clamp(S.unity + 3 * k); if (m.trait === 'calm') S.members.forEach(x => tire(x, -7 * k)); }
export function closeYear(S) { const r = report(S), last = S.contests.at(-1), c = S.concert || {}; S.history.push({ y: S.y, total: r.total, n: S.members.length, div: S.div, i: last?.i ?? -1, score: Math.round((last?.score || 0) * 10) / 10, medal: last?.medal || '', come: c.come || 0, full: Math.round(c.full || 0), sat: Math.round(c.sat || 0), quit: S.quits.length, ens: S.ens?.results.at(-1) || null, march: S.march?.results.at(-1) || null, fall: S.autumn?.done ? Math.round(S.autumn.sat) : null, song: S.song }); return r; }
export function nextYear(S) {
  key(S, 'year');
  const out = S.members.filter(m => m.grade === 3), stay = S.members.filter(m => m.grade < 3), b0 = mean(band(S));
  out.forEach(m => { S.alumni.push([m.name, m.inst, S.y, m.mood > 50 ? 1 : 0, Math.round(mean(m.sk))]); S.culture = clamp(S.culture + (m.mood > 65 ? .25 : m.mood > 50 ? .1 : -.15)); }); /* 笑顔で卒業した先輩は、部の文化を残す */ stay.forEach(m => { m.grade++; m.tired = 8; m.low = 0; m.mood = clamp(m.mood * .8 + 11 - (m.got === S.y ? 0 : 5)); /* 1年間やりたい曲を吹けなかった部員は、春のやる気が低い */ m.start = skill(m); }); S.members = stay;
  while (S.members.length < 3) { const m = member(S, pickOne(['c', 't', 's']), 2, 12, 22); m.start = skill(m); m.first = Math.round(m.start); S.members.push(m); } // 廃部を防ぐための転部
  const worn = []; S.age ||= {}; for (const p in S.gear) if (S.gear[p] && (S.age[p] = (S.age[p] || 0) + 1) >= LIFE) { S.gear[p]--; S.age[p] = 0; worn.push(PARTS[p]); }
  if (S.money < 0) { pay(S, '保護者会からの援助', -S.money); S.trust = clamp(S.trust - 6); }
  (S.closed ||= []).push(S.books); S.books = {}; S.budget = 'save'; S.lastProg = (S.concert?.list || []).map(t => t === 'song' ? S.song : t); S.used = {};
  if (has(S, 'chased') && S.contests.at(-1)?.i === 3 && S.div === 'open') S.members.forEach(m => m.mood = clamp(m.mood - 6)); /* 全国大会の次の春は、燃えつきやすい */
  S.y++; S.w = 0; S.unity = clamp(S.unity * (.45 + S.culture / 400)); S.rep = clamp(S.rep * .8); S.image = clamp(S.image * .75 + 4); S.trust = clamp(S.trust * .8); S.culture = clamp(S.culture * .96);
  Object.assign(S, { kadai: null, set: 0, retired: 0, hallPrep: 0, song: null, piece: 0, invite: 0, ads: 0, accept: {}, done: {}, lesson: {}, spoke: false, contests: [], concert: null, autumn: null, march: null, drill: {}, quits: [], team: null, camp: null, ens: null, focus: null, keep: null }); plan(S); Object.assign(S.plan, { part: 'hot', ens: 'school' }); for (const t in S.tunes) S.tunes[t] = Math.max(20, S.tunes[t] * .65);
  const got = [['学校の予算', 150000 + Math.round(S.rep) * 1200], ['後援会の寄付', Math.round(S.trust) * 1200], ['卒業生の寄付', alumniGift(S)]]; got.forEach(([n, v]) => pay(S, n, v));
  if (S.debt) { const v = Math.min(S.debt, Math.max(0, S.money - 30000)); if (v) { pay(S, '募金の返済', -v); got.push(['募金の返済', -v]); } S.debt -= v; } // 緊急の募金は、次の年の予算から返す
  return { out, stay, got, worn, drop: b0 - mean(band(S)) };
}
/* ── 秋の演奏会:評判か信頼が35をこえると、10月1週に開ける。3曲ほどの小さな演奏会。入場料と広告でお金が入るが、曲を仕上げる時間と疲れがかかる ── */
export const autumnOk = S => S.y >= 2 && (S.rep >= 35 || S.trust >= 35);
export const AUTUMN = [{ name: '学校の体育館', seats: 250, yen: 0, k: -6 }, { name: 'ひだまり公民館', seats: 300, yen: 50000, k: 2 }];
export const autumnCrowd = (S, a) => Math.min(AUTUMN[a.hall].seats, Math.round((S.members.length * 2 + S.trust * 2.5 + S.rep + 30) * ({ 0: 1, 300: .85, 500: .7 }[a.price] || 1)));
export const autumnAds = S => Math.round((5000 + S.trust * 150 + S.rep * 80) / 1000) * 1000;
export function autumnPlan(S, hall, price) { S.autumn = { hall, price: hall ? price : 0 }; if (hall) pay(S, '秋の演奏会の会場', -AUTUMN[1].yen); pay(S, '秋の演奏会の広告料', autumnAds(S)); return S.autumn; }
export function autumn(S, list, bonus = 0) {
  const a = S.autumn, H = AUTUMN[a.hall], come = autumnCrowd(S, a), full = come / H.seats * 100, fin = mean(list.map(t => S.tunes[t] || 0)), play = Math.min(clamp(mean(band(S)) * .45 + S.unity * .2 + fin * .45 + bonus), 30 + fin * .75), kinds = new Set(list.map(t => TUNES[t].kind)), prog = clamp(kinds.size * 15 + Math.min(1, list.length / 3) * 30 + fin * .3);
  const sat = clamp(play * .55 + prog * .3 + full * .15 - 4 - a.price / 100 + H.k), income = a.price ? come * a.price : come * Math.round(50 + sat * 1.5); pay(S, a.price ? '秋の演奏会の入場料' : '秋の演奏会の寄付', income);
  rise(S, 'trust', (sat - 45) * .08 * (.4 + come / 400)); rise(S, 'rep', sat < 40 ? -3 : (play - 35) * .04); rise(S, 'image', (sat - 50) * .05); const U = S.used ||= {}; list.forEach(t => U[t] = (U[t] || 0) + 1);
  S.members.forEach(m => { feel(m, sat > 55 ? 5 : 1); tire(m, 13); m.stage++; }); const glad = sum(list.map(t => enjoy(S, t, 4, .4)));
  return Object.assign(a, { done: 1, come, sat, play, prog, full, income, list, glad });
}
/* ── マーチングコンテスト:部員30人から。歩きながら吹く練習(その他)で仕上がりを上げる。リズム感とまとまりが決め手 ── */
export const marchOk = S => S.members.length >= 30;
export const marchNext = S => { const r = S.march?.results; return !r ? null : !r.length ? MARCH[0] : r.length === 1 && r[0].go ? MARCH[1] : null; };
export function marchEnter(S) { S.march = { prep: 0, results: [] }; pay(S, 'マーチングの衣装と小道具', -30000); S.members.forEach(m => feel(m, 4)); }
export const marchCost = (S, c) => c.cost + c.ride * S.members.length;
export function marchScore(S, extra = 0) { const b = band(S), t = (avgOf(S, 'mood') - 55) * .06 - Math.max(0, avgOf(S, 'tired') - 45) * .15; const parts = [['リズム感', b[1] * .3], ['まとまり', S.unity * .25], ['マーチングの仕上がり', S.march.prep * .35], ['音色', b[0] * .1], ['やる気と疲れ', t]]; if (extra) parts.push(['本番の判断', extra]); return { score: clamp(sum(parts.map(p => p[1]))), parts }; }
export function marchJudge(S, score) { const i = S.march.results.length, c = MARCH[i], medal = score >= c.line ? '金賞' : score >= c.line - 9 ? '銀賞' : '銅賞', go = i === 0 && medal === '金賞', r = { i, score, medal, go }; S.march.results.push(r); /* 本番を歩ききった経験は、座って吹く演奏にも生きる */ S.members.forEach(m => { grow(S, m, 1, 2.5); grow(S, m, 4, 2); }); S.unity = clamp(S.unity + (medal === '金賞' ? 4 : 2.5)); pay(S, `${c.name}の参加費と移動`, -marchCost(S, c)); if (medal === '金賞') S.trophies++; rise(S, 'rep', (medal === '金賞' ? 5 : medal === '銀賞' ? 2 : 0) + (i ? 4 : 0)); rise(S, 'image', medal === '金賞' ? 4 : 1); S.culture = clamp(S.culture + (medal === '金賞' ? 1 : .3)); S.members.forEach(m => { feel(m, medal === '金賞' ? 7 : medal === '銀賞' ? 1 : -4); tire(m, 10); m.stage++; }); return r; }
/* 三冠:同じ年に、コンクール・アンサンブル・マーチングの3つの全国大会で金賞 */
export const triple = S => S.history.some(x => x.i === 3 && x.div === 'open' && x.medal === '金賞' && x.ens?.i === 2 && x.ens.medal === '金賞' && x.march?.i === 1 && x.march.medal === '金賞');
/* 金賞のその先:全国金賞のあとに目指す、6つの目標。10年の終わりの評価にも入る */
export function beyond(S) {
  const h = S.history, G = x => x.i === 3 && x.div === 'open' && x.medal === '金賞', now = S.contests.some(c => c.i === 3 && c.medal === '金賞') && S.div === 'open';
  return [
    ['連覇', '全国大会の金賞を、2年続けて取る', h.some((x, k) => G(x) && (h[k + 1] ? G(h[k + 1]) : now))],
    ['伝説の演奏会', '定期演奏会で、満足して帰るお客さんを850人以上にする(満足度90以上)', bestConcert(S) >= 4],
    ['街の誇り', '地域の信頼を90以上にする', S.trust >= 90],
    ['だれも置いていかない', '退部を1人も出さない年を、5年続ける', h.some((_, k) => k >= 4 && h.slice(k - 4, k + 1).every(x => !x.quit))],
    ['音をつなぐ', '笑顔で卒業した部員を、80人送り出す', S.alumni.filter(a => a[3]).length >= 80],
    ['三冠', '同じ年に、コンクール・アンサンブル・マーチングの全国大会で、すべて金賞を取る', triple(S)],
  ].map(([name, text, ok]) => ({ name, text, ok: !!ok }));
}
export function ending(S) {
  const h = S.history, gold = h.filter(x => x.i === 3 && x.div === 'open' && x.medal === '金賞').length, nat = h.filter(x => x.i === 3 && x.div === 'open').length, last = h.at(-1), quits = sum(h.map(x => x.quit)), avg = mean(h.map(x => x.total));
  if (triple(S)) return ['三冠の響き', '座って吹いても、歩いて吹いても、少人数でも、日本一。3つの頂点に立った年は、吹奏楽の歴史に残った。それでも部員たちは、次の日も音楽室で、長い音から練習を始めた。'];
  if (gold && beyond(S).filter(g => g.ok).length >= 4) return ['永遠の響き', '金賞は、通過点だった。連覇、満員のホール、街の誇り、笑顔の卒業生たち。この部の音は、勝ち負けをこえて、人から人へ鳴り続けていく。'];
  if (gold && last.sat >= 75 && (last.full ?? 100) >= 90 && quits < 25) return ['伝説の10年', '全国大会の金賞と、満場の拍手。弱小と呼ばれた部の10年は、長く語りつがれていく。']; if (quits >= 40) return nat ? ['勝利の代償', '全国の舞台には立った。けれど、途中で去っていった部員たちの顔が、ふと浮かぶ。'] : ['去っていった音', '結果を急ぐうちに、多くの部員が音楽室を去っていった。残った部員たちと、もう一度、音を楽しむところから。'];
  if (bestConcert(S) >= 4) return ['音楽の街', '全国の金賞には届かなかった。けれど、大ホールの全員が立ち上がって拍手したあの夜を、この街はずっと覚えている。演奏会の日は、街の祭りになった。'];
  if (nat) return ['全国の名門', '全国大会に名をきざみ、あこがれて入部する生徒が後を絶たない。']; if (S.trust >= 70) return ['街の宝物', '全国には届かなかった。それでも、この街の行事には、いつもこの部の音がある。']; if (avg >= 45) return ['受け継がれる音', '卒業生の1人が、先生になって母校へ戻ってくる。音は、次の世代へ。']; return ['まだ、道の途中', '大きな結果は残せなかった。それでも、6人から始まった音は、今も鳴り続けている。'];
}
export const KADAI_ = KADAI;

// ---- CD:評判がとても高くなると、地元のレーベルから録音の話が来る。2年に1度まで ----
export const cdOk = S => S.rep >= 72 && S.image >= 55 && S.y * 48 + S.w >= (S.cdNext || 0) && Object.values(S.tunes).filter(v => v >= 65).length >= 3;
export const cdTunes = S => Object.keys(S.tunes).sort((a, b) => S.tunes[b] - S.tunes[a]).slice(0, 3);
export function cd(S) { const ks = cdTunes(S), q = mean(ks.map(k => S.tunes[k])), b = band(S), p = (b[0] + b[4]) / 2, n = Math.round((S.rep * 14 + S.image * 9 + S.trust * 6) * (q / 85) * (.6 + p / 150) * (.85 + R() * .3) / 10) * 10, yen = Math.round(n * 160 / 1000) * 1000;
  pay(S, 'CDの売り上げ', yen); rise(S, 'rep', 4); rise(S, 'image', 6); rise(S, 'trust', 3); S.members.forEach(m => { feel(m, 6); m.tired = clamp(m.tired + 8); grow(S, m, 0, 1.5); grow(S, m, 2, 1.5); }); S.cdNext = S.y * 48 + S.w + 96; const r = { y: S.y, n, yen, q: Math.round(q), tunes: ks, hit: n >= 2200 }; (S.cds ||= []).push(r); return r; }
// プロ楽団の合同レッスン会。近くの学校が集まり、楽団員が全パートを一日教える。お金はかかるが、全員が伸び、その後の練習も身につきやすくなる
export const clinicCost = S => Math.round(lessonCost(S, 52000 + 4000 * S.members.length) / 1000) * 1000;
export function clinic(S) { const b0 = band(S); pay(S, 'プロ楽団の合同レッスン会', -clinicCost(S)); S.pro = S.y; for (const m of S.members) S.lesson[m.inst] = S.w + 3;
  S.members.forEach(m => { for (let k = 0; k < 5; k++) grow(S, m, k, 3); feel(m, 6); m.tired = clamp(m.tired + 7); }); S.unity = clamp(S.unity + 1.5); S.clinics = (S.clinics || 0) + 1; const b1 = band(S); return { up: b1.map((v, i) => v - b0[i]) }; }

/* 10年の結末の分かれ道。強さだけでなく、何を大切にしてきたかで5つに分かれる */
export const ROUTES = {
  A: { name: '頂点の音', hint: '全国の金賞と、部員の笑顔。その両方を。', last: ['10年間、', 'ありがとうございました。'] },
  B: { name: '金色の孤独', hint: '金賞は取った。けれど、去っていった顔が多い。', last: ['次の10年は、', 'みんなで笑って吹こう。'] },
  C: { name: '街の宝物', hint: '金賞には届かなくても、街と歩めば……', last: ['この街に、', '音楽があってよかった。'] },
  D: { name: '受け継がれる音', hint: '笑って卒業した部員たちが、次の音をつなぐ。', last: ['音は、', '人から人へ。'] },
  E: { name: '6人の音楽室', hint: '小さな部のまま、10年を守りぬく。', last: ['小さくても、', 'ここには音楽があった。'] },
};
export function route(S) {
  const h = S.history, gold = h.some(x => x.i === 3 && x.div === 'open' && x.medal === '金賞'), al = S.alumni || [], glad = al.length ? al.filter(a => a[3]).length / al.length : 1, quits = sum(h.map(x => x.quit || 0)), n = S.members.length;
  if (gold) return glad >= .7 && quits < 15 ? 'A' : 'B'; if (S.trust >= 60) return 'C'; if (n <= 25 && mean(h.map(x => x.total)) < 55) return 'E'; return 'D';
}
/* 7年目の見通し。金賞はまだでも、全国に出ていれば「取れそう」とみなす */
export function outlook(S) { const h = S.history, top = h.some(x => x.i === 3 && x.div === 'open'), al = S.alumni || [], glad = al.length ? al.filter(a => a[3]).length / al.length : 1, quits = sum(h.map(x => x.quit || 0)); if (top) return glad >= .7 && quits < 11 ? 'A' : 'B'; if (S.trust >= 45) return 'C'; if (S.members.length <= 25) return 'E'; return 'D'; }
