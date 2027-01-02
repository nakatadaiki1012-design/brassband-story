// 自動で部を育てる。場面のお試しと、難しさの確認(tools/balance.mjs)で使う
import * as X0 from './sim.js'; import { SONGS, TUNES, WHEN, PARTS, MARCH, truck, BUDGETS, CAMPS, DIVS, HALLS } from './data.js';
let X = X0; /* advise() の間だけ、呼び出しを書きとめる版に入れかえる */
const base = ['tone', 'rhythm', 'pitch', 'scale', 'listen'], tunes = ['rocket', 'shop', 'forest', 'sail'];
const off = k => typeof process !== 'undefined' && (process.env.OFF || '').split(',').includes(k); /* 測定用:OFF=talk,buy のように、上手な進め方から要素を外す */
export function week(S, style = 'good') {
  const aide = style === 'aide', good = !['casual', 'spam', 'even', 'aide'].includes(style); /* aide:副顧問の助言のとおりにだけ進める人 */
  /* 上手な人は、この先の大会の遠征費を取っておく(去年進んだ大会の1つ先まで) */
  const keep = () => { if (!(good || aide) || off('save')) return 0; const L = X.contests(S), top = Math.min(L.length - 1, (S.history.at(-1)?.i ?? 0) + 1); let v = 0; for (let j = S.contests.length; j <= top; j++) { if (j && S.contests[j - 1] && !S.contests[j - 1].go) break; const t = X.tripCost(S, L[j]); v += j === 3 ? t - X.support(S, t) : t; } return v + (S.concert ? 0 : 130000); };
  const w = S.w; for (const e of X.events(S)) if (e.w === w && !e.must && S.accept[e.id] === undefined) { const yes = !off('events') && ((good || aide) && !off('half') ? true : !!(w % 2)); S.accept[e.id] = yes; if (!yes) X.decline(S); } /* 演奏の依頼:上手な人はすべて受ける。ほかの人は半分だけ。断ると信頼が少し下がり、受けた週は練習の効き目が2割下がる(main.js と同じ) */
  if (w === 0 && S.y > 1) { X.setBudget(S, off('town') ? 'town' : !good || off('budget') ? 'save' : S.money > 500000 ? 'teach' : 'save'); if (off('feehi')) S.fee = 2500; if (off('feelo')) S.fee = 1500; } if (w === 0 && S.y === 1) { if (off('feehi')) S.fee = 2500; if (off('feelo')) S.fee = 1500; } if (w === WHEN.join) X.join(S);
  if (w === WHEN.song) { const n = S.members.length, b = X.band(S).reduce((a, c) => a + c) / 5; S.div = off('small') ? 'small' : style === 'open' || off('open') || n > 30 || b > 44 ? 'open' : 'small'; const v = g => { const f = X.fit(S, g), ff = f.gaps.map(d => d + 9), sh = g.w.reduce((a, q, i) => a + Math.max(0, -ff[i]) * q, 0) / g.w.reduce((a, c) => a + c); return f.bonus + f.thin + f.mud + f.dull + f.key - sh * 1.5; }; S.song = [...SONGS].sort((a, b) => v(b) - v(a))[0].id; if (off('song')) S.song = [...SONGS].filter(g => g.lv === Math.min(5, S.y < 3 ? 3 : S.y < 6 ? 4 : 5)).sort((a, b) => v(b) - v(a))[0].id; /* 背伸びした曲を選ぶ人 */ X.plan(S).ens = 'song'; }
  if (w === WHEN.team && S.members.length > (S.div === 'small' ? 30 : 55)) X.setTeam(S, 'skill');
  if (w === WHEN.team) S.camp = off('camp') ? 0 : aide ? (S.money - keep() > 80000 + S.members.length * 6000 ? 2 : S.money > 30000 + S.members.length * 2000 ? 1 : 0) : !good ? (S.money > 150000 + S.members.length * 6000 ? 2 : S.money > 120000 ? 1 : 0) : S.money - keep() > 200000 + S.members.length * 6000 ? 2 : S.money - keep() / 2 > 50000 + S.members.length * 2000 ? 1 : 0; /* 上手な人:若い部のうちは安い合宿で土台を作り、あとは楽器を先に買う */
  if (w === WHEN.fall && good) { /* 上手な人:秋の演奏会は、開けるなら開く。マーチングは、出られるなら出る(off で切れる) */
    if (!off('autumn') && X.autumnOk(S)) X.autumnPlan(S, S.money > 120000 ? 1 : 0, 300);
    if (!off('march') && X.marchOk(S) && S.money - keep() > 30000 + X.marchCost(S, MARCH[0])) X.marchEnter(S); }
  if (w === WHEN.leader) X.setLeader(S, (off('leader2') ? X.leaders(S).at(-1) : X.leaders(S)[0]) || S.members[0]);
  if (w === WHEN.plan) { const h = !good ? 0 : [2, 1].find(k => X.crowd(S, { hall: k, price: 0, ad: 100 }) + 70 >= [300, 600, 1000][k] * .85 && S.money > [80000, 150000, 300000][k] + 250000) || 0, gym = off('gym'); S.concert = { hall: gym ? 3 : h, price: off('price') ? 500 : 0, deco: h ? 2 : 1, ad: off('noad') ? 0 : h ? 100 : 50 }; const cost = (gym ? 0 : [80000, 150000, 300000][h]) + (h ? 90000 : 40000) - (off('noad') ? (h ? 30000 : 10000) : 0) + (gym ? 0 : truck(S.members.length)); /* 上手な人は、お客さんが入りきらなくなったら、大きいホールに移る */ if (cost > S.money) { X.pay(S, '保護者会からの援助', cost - S.money); S.trust = Math.max(0, S.trust - 5); } /* 足りない分は保護者会が出すが、信頼が下がる(main.js と同じ) */ X.pay(S, '定期演奏会の費用', -cost); }
  if (w === WHEN.ens && !off('ens')) { const t = X.ensTeams(S).at(-1); if (t) X.ensEnter(S, t.id, 'skill'); }
  if (good ? w % 24 === 0 && S.y > 1 : w === 0 && S.y > 1) for (const p of Object.keys(PARTS)) /* 上手な人は、年に2回、買える楽器がないか見る */ if (!off('buy') && S.members.some(m => m.inst === p) && X.gearCost(S, p) < S.money - (aide ? Math.max(150000, keep() + 50000) : good ? Math.max(X.gear(S, p) ? 150000 : 90000, keep() + (X.gear(S, p) ? 50000 : 0)) : 300000)) X.buy(S, p);
  const T = X.avgOf(S, 'tired'), L = X.contests(S), i = S.contests.length, on = i < L.length && (!i || S.contests[i - 1].go), b = X.band(S), g = S.song && X.fit(S, X.song(S)).gaps, weak = () => { const a = g || b; return base[a.indexOf(Math.min(...a))]; };
  if (w === WHEN.camp && S.camp) X.camp(S, 'song'); else {
    const P = X.plan(S), sloppy = !good && !aide && Math.random() < .45, own = Object.keys(PARTS).filter(p => S.members.some(m => m.inst === p)); let c, o;
    const nextE = X.events(S).find(e => e.w >= w && (e.must || e.w % 2)), ask = nextE && X.wish(S, nextE); if (on && S.song) P.ens = 'song'; else if (good && !off('tunes') && ask) P.ens = ask; else if (w % 3 === 0) P.ens = tunes[(w / 3 | 0) % 4]; /* 上手な人は、次の行事で頼まれた曲を仕上げておく */ if (good && !off('weak')) P.ind = weak();
    const f = S.song && X.fit(S, X.song(S)); if (good && !off('section') && P.part !== 'ens') P.part = on && S.song && S.piece < f.cap - 5 ? 'section' : 'hot';
    if (T > (off('rest') ? 75 : 48)) c = 'rest'; else if (sloppy) c = ['ind', 'part', 'ens', 'even'][Math.random() * 4 | 0]; else if (w < 2 && !off('invite')) c = 'invite'; else if (on && w > 7 && S.piece < f.cap - 3) c = ['part', 'ens', 'ind'][w % 3]; else if (w > 38) c = ['ens', 'part', 'ens', 'ind'][w % 4]; else c = ['ind', 'part', 'ind', 'part', 'ens'][w % 5];
    if (aide) { const nx = on && L[i], gp = b.indexOf(Math.min(...b)); c = ['ind', 'part', 'ens'][w % 3]; P.ind = base[gp]; P.part = 'hot'; /* 上にある助言ほど急ぎ(main.js の TIPS と同じ順) */
      if (w === 0 && S.y === 1) c = 'ind'; else if (w < WHEN.join) c = w % 2 ? 'invite' : 'ens'; else if (T >= 50 || nx && nx.w - w <= 1 && T > 38) c = 'rest'; else if (nx && S.song && nx.w - w <= 6 && S.piece < f.cap - 3) { c = nx.w - w > 3 && w % 2 ? 'part' : 'ens'; if (c === 'part') P.part = 'section'; P.ens = 'song'; }
      else if (ask && nextE.w - w <= 3 && (S.tunes[ask] || 0) < 47) { c = 'ens'; P.ens = ask; }
      else if (nx && S.song && S.piece >= f.cap - 1) { c = 'ind'; P.ind = base[f.gaps.indexOf(Math.min(...f.gaps))]; } else if (w <= WHEN.join + 3) { c = 'ind'; P.ind = 'tone'; } else if (S.money < 60000 && !S.slack) c = 'bazaar';
      else if (S.unity < 35) { c = 'part'; P.part = 'section'; } else if (X.ensNext(S) && S.ens.prep < 60) { c = 'part'; P.part = 'ens'; } else if (c === 'part' && S.money > 150000 && w % 2) { c = 'proPart'; o = own.sort((a, b) => (S.lesson[a] || 0) - (S.lesson[b] || 0))[0]; } }
    if (off('rotate') && ['ind', 'part', 'ens'].includes(c)) c = 'even';
    if (style === 'spam') c = T > 48 ? 'rest' : 'ens'; if (style === 'even') c = T > 48 ? 'rest' : 'even';
    if (good && !off('pro') && S.money - keep() > 60000 && w > 3 && c === 'part' && w % 2) { c = 'proPart'; o = own.sort((a, b) => (S.lesson[a] || 0) - (S.lesson[b] || 0))[0]; }
    if (!aide && S.money < 60000 && (c === 'ind' || w > 38 && w % 3 === 1)) c = 'bazaar';
    if (good && !off('sponsor') && X.sponsorRate(S) === 1 && c === 'ind' && w < WHEN.concert - 4) c = 'sponsor'; /* 上手な人は、予約のあと1度、広告を集める */
    if (aide && X.walled(S) >= 3 && S.money > 60000 && c === 'part' && X.proOk(S)) { c = 'proPart'; o = own.sort((a, b) => (S.lesson[a] || 0) - (S.lesson[b] || 0))[0]; }
    if (X.marchNext(S) && S.march.prep < 90 && c !== 'rest' && X.marchNext(S).w - w <= 3) c = 'marchP'; /* 大会の前の3週だけ、集中して歩く */
    X.practice(S, c, o);
    { const now = S.y * 48 + w; if (good && S.seeAt !== Infinity && ['ind', 'part', 'ens', 'even'].includes(c) && now - (S.seeAt ?? -9) >= 5 && Math.random() < .3) { S.seeAt = now; const M = X.active(S), m = M[Math.random() * M.length | 0]; if (m) X.watch(S, m.id, [0, 1, 2, 3, 4].sort((a, b) => m.sk[a] - m.sk[b])[Math.random() * 2 | 0], 1.2); } } /* 練習を見てください */
  }
  if (!off('praise') && Math.random() < Math.min(1, S.members.length * .17) * (good ? .85 : aide ? .6 : .4)) { const M = X.active(S), m = M[Math.random() * M.length | 0]; if (m) X.praise(S, m.id, Math.random() * 5 | 0); } /* できた部員を、すかさずほめる */
  if (aide ? S.members.some(m => m.mood < 45) : good || w % 2) if (!off('talk')) X.talkTo(S, [...S.members].sort((a, b) => a.mood - b.mood)[0], good || aide ? 'listen' : 'praise');
  for (const e of X.events(S)) if (e.w === w && (e.must || S.accept[e.id])) { const ks = Object.keys(S.tunes).sort((a, b) => S.tunes[b] - S.tunes[a]), ask = X.wish(S, e), v = k => S.tunes[k] * .4 + (k === ask ? 16 : e.like.includes(TUNES[k].kind) ? 8 : -12) - Math.max(0, (S.used?.[k] || 0) - 1) * 7; X.show(S, e, good ? [...ks].sort((a, b) => v(b) - v(a))[0] : aide && ask && S.tunes[ask] >= 40 ? ask : ks[0]); }
  if (on && L[i].w === w) { const c = L[i], trip = X.tripCost(S, c); if (i === 3) X.pay(S, '全国大会の遠征支援', X.support(S, trip)); if (S.money < trip + 15000) { S.debt = (S.debt || 0) + trip + 15000 - S.money; S.trust = Math.max(0, S.trust - 8); X.pay(S, '緊急の募金', trip + 15000 - S.money); S.image = Math.max(0, S.image - 6); S.members.forEach(m => m.mood = Math.max(5, m.mood - 6)); } /* お金が足りないときは緊急の募金(main.js と同じ) */ X.pay(S, `${c.name}の参加費と移動`, -trip); const s = X.contestScore(S, good ? (off('cue') ? 0 : 1.5) : aide ? .8 : 0); S.sc = s; X.judge(S, i, s.score); }
  if (X.ensNext(S)?.w === w) X.ensPlay(S, 1);
  if (w === WHEN.autumn && S.autumn && !S.autumn.done) X.autumn(S, Object.keys(S.tunes).sort((a, b) => S.tunes[b] - S.tunes[a]).slice(0, 3));
  if (good && !off('cd') && w === WHEN.cd && X.cdOk(S)) X.cd(S);
  if (good && !off('clinic') && w === WHEN.clinic && S.money >= X.clinicCost(S) + 120000) X.clinic(S);
  if (X.marchNext(S)?.w === w) X.marchJudge(S, X.marchScore(S, 1).score);
  if (w === WHEN.concert) X.concert(S, good && !off('tunes') ? Object.keys(S.tunes).sort((a, b) => S.tunes[b] - (S.lastProg || []).includes(b) * 20 - S.tunes[a] + (S.lastProg || []).includes(a) * 20).slice(0, X.PROGRAM[S.concert.hall] - 1).concat('song') : Object.keys(S.tunes).slice(-3).concat('song'));
  for (const m of X.endWeek(S).leave) if (!X.persuade(m)) X.quit(S, m);
}
// y年目のw週まで進めた部を作る
export function reach(y, w, style = 'good') { const S = X.newGame(); for (;;) { while (S.w < (S.y === y ? w : 48)) week(S, style); if (S.y === y) return S; X.closeYear(S); X.nextYear(S); } }

// 上手な人(good)なら今週なにをするかを、言葉の一覧で返す(開発者メニューの「最善手を表示」用)。部の記録は書きかえない
const IN = { tone: 'ロングトーン', rhythm: 'リズム', pitch: '歌う・聴く', scale: '音階', listen: '名演を聴く', own: '苦手な力' }, CM = { ind: '個人に重点', part: 'パートに重点', ens: '合奏に重点', even: 'まんべんなく', rest: '休み', invite: 'その他 → 新入生の勧誘', bazaar: 'その他 → バザー', sponsor: 'その他 → プログラムの広告集め', marchP: 'その他 → マーチング練習' };
export function advise(S) {
  const C = structuredClone(S), log = [], out = [], tune = k => k === 'song' ? '自由曲' : TUNES[k]?.name || k;
  X = new Proxy(X0, { get: (t, k) => typeof t[k] === 'function' && ['setBudget', 'setTeam', 'autumnPlan', 'marchEnter', 'setLeader', 'ensEnter', 'buy', 'camp', 'practice', 'talkTo', 'show', 'cd', 'clinic', 'concert', 'autumn'].includes(k) ? (...a) => { log.push([k, ...a.slice(1)]); return t[k](...a); } : t[k] });
  try { week(C, 'good'); } catch (e) { out.push('(この週は計算できませんでした)'); } finally { X = X0; }
  for (const e of X0.events(S)) if (e.w === S.w + 1 && !e.must && S.accept?.[e.id] === undefined) out.push(`演奏の依頼(来週の${e.name}):引き受ける`);
  const P = X0.plan(C), w = S.w;
  for (const [k, a, b] of log) {
    if (k === 'setBudget') out.push(`予算会議:${BUDGETS[a].name}`);
    else if (k === 'setTeam') out.push('大会メンバー:実力で選ぶ');
    else if (k === 'autumnPlan') out.push(`秋の演奏会:開く(${a ? '飾りつけあり' : '飾りつけなし'})`);
    else if (k === 'marchEnter') out.push('マーチング:出る');
    else if (k === 'setLeader') out.push(`新しい部長:${a.name}`);
    else if (k === 'ensEnter') out.push('アンサンブルコンテスト:出る(いちばん大きいチーム、実力で選ぶ)');
    else if (k === 'buy') out.push(`楽器を買う:${PARTS[a]}`);
    else if (k === 'camp') out.push('合宿のテーマ:曲の仕上げ');
    else if (k === 'practice') out.push(`今週のコマンド:${a === 'proPart' ? `その他 → ${PARTS[b]}のレッスン` : CM[a] || a}` + (['ind', 'part', 'ens', 'even'].includes(a) ? `(個人=${IN[P.ind] || P.ind}/パート=${P.part === 'hot' ? '好調なパート' : P.part === 'section' ? '分奏' : P.part === 'ens' ? 'アンサンブル' : PARTS[P.part] || P.part}/合奏=${P.ens === 'song' && C.song ? '自由曲' : tune(P.ens)})` : ''));
    else if (k === 'talkTo') out.push(`声をかける:${a.name}(話を聞く)`);
    else if (k === 'show') out.push(`${a.name}:受けて「${tune(b)}」を演奏`);
    else if (k === 'cd') out.push('CDを作る');
    else if (k === 'clinic') out.push('講習会(クリニック)を受ける');
    else if (k === 'concert') out.push(`定期演奏会の曲:${a.map(tune).join('、')}`);
    else if (k === 'autumn') out.push(`秋の演奏会の曲:${a.map(tune).join('、')}`);
  }
  if (C.div !== S.div || w === WHEN.song) out.unshift(`大会の部門:${DIVS[C.div]?.name}`, `自由曲:${SONGS.find(g => g.id === C.song)?.name}`);
  if (w === WHEN.team) out.push(`夏合宿:${C.camp ? CAMPS[C.camp].name : '行かない'}`);
  if (w === WHEN.plan && C.concert) out.push(`定期演奏会の予約:${HALLS[C.concert.hall][0]}席の会場、入場料${C.concert.price ? C.concert.price + '円' : '無料'}、宣伝${C.concert.ad ? 'する' : 'しない'}`);
  if (C.contests.length > S.contests.length) out.push('大会:出場する(指揮はていねいに合図を出す)');
  return out;
}
