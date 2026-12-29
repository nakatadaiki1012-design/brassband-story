// 自動で10年遊ばせて、難しさを確かめる道具
import * as X from '../game/js/sim.js'; import { SONGS, EVENTS, WHEN, PARTS, truck } from '../game/js/data.js';
const base = ['tone', 'rhythm', 'pitch', 'scale', 'listen'], tunes = ['rocket', 'shop', 'forest', 'sail'];
export function game(style, years = 10) {
  const S = X.newGame(), good = style !== 'casual';
  let lo = 0; for (;;) {
    while (S.w < 48) {
      const w = S.w; if (w === 0 && S.y > 1) X.setBudget(S, !good ? 'save' : S.money > 500000 ? 'teach' : 'save'); if (w === WHEN.join) X.join(S);
      if (w === WHEN.song) { const n = S.members.length, b = X.band(S).reduce((a, c) => a + c) / 5; S.div = style === 'open' || n > 30 || b > 44 ? 'open' : 'small'; const v = g => { const f = X.fit(S, g), ff = f.gaps.map(d => d + 9), sh = g.w.reduce((a, q, i) => a + Math.max(0, -ff[i]) * q, 0) / g.w.reduce((a, c) => a + c); return f.bonus + f.thin + f.mud + f.dull + f.key - sh * 1.5; }; S.song = [...SONGS].sort((a, b) => v(b) - v(a))[0].id; }
      if (w === WHEN.team && S.members.length > (S.div === 'small' ? 30 : 55)) X.setTeam(S, 'skill');
      if (w === WHEN.team) S.camp = S.money > 150000 + S.members.length * 6000 ? 2 : S.money > 120000 ? 1 : 0;
      if (w === WHEN.leader) X.setLeader(S, X.leaders(S)[0] || S.members[0]);
      if (w === WHEN.plan) { const h = S.members.length > 35 && S.money > 500000 ? 1 : 0; S.concert = { hall: h, price: 0, deco: 1, ad: 50 }; X.pay(S, '定期演奏会の費用', -(h ? 150000 : 80000) - 40000 - truck(S.members.length)); }
      if (w === WHEN.ens) { const t = X.ensTeams(S).at(-1); if (t) X.ensEnter(S, t.id, 'skill'); }
      if (w === 0 && S.y > 1) for (const p of Object.keys(PARTS)) if (S.members.some(m => m.inst === p) && X.gearCost(S, p) < S.money - 300000) X.buy(S, p);
      const T = X.avgOf(S, 'tired'), L = X.contests(S), i = S.contests.length, on = i < L.length && (!i || S.contests[i - 1].go), b = X.band(S), g = S.song && X.fit(S, X.song(S)).gaps, weak = () => { const a = g || b; return base[a.indexOf(Math.min(...a))]; };
      if (w === WHEN.camp && S.camp) X.camp(S, 'song'); else {
        let c, o = 'song'; const sloppy = !good && Math.random() < .45;
        if (T > 48) c = 'rest'; else if (sloppy) c = [...base, 'section', 'ensemble', 'ensemble'][Math.random() * 8 | 0]; else if (w < 2) c = 'invite'; else if (on && w > 7) { const f = X.fit(S, X.song(S)); c = S.piece >= f.cap - 3 ? weak() : ['section', 'ensemble', weak()][w % 3]; } else if (w > 38) { c = w % 3 ? 'ensemble' : 'part'; o = c === 'part' ? S.hot : tunes[w % 4]; } else if (X.ensNext(S) && w % 2) c = 'ens'; else if (w % 5 === 0) { c = 'ensemble'; o = tunes[(w / 5 | 0) % 4]; } else if (w % 4 === 1) { c = 'part'; o = S.hot; } else c = weak();
        const own = Object.keys(PARTS).filter(p => S.members.some(m => m.inst === p)); if (good && S.money > (S.y < 3 ? 200000 : 450000) && w > 3 && base.includes(c) && w % 2) { c = 'proPart'; o = own.sort((a, b) => (S.lesson[a] || 0) - (S.lesson[b] || 0))[0]; }
        if (S.money < 60000 && (base.includes(c) || w > 38 && w % 3 === 1)) c = 'bazaar';
        X.practice(S, c, o); lo = Math.min(lo, S.money);
      }
      if (good || w % 2) X.talkTo(S, [...S.members].sort((a, b) => a.mood - b.mood)[0], good ? 'listen' : 'praise');
      for (const e of EVENTS) if (e.w === w && (e.must || w % 2)) X.show(S, e, Object.keys(S.tunes).sort((a, b) => S.tunes[b] - S.tunes[a])[0]);
      if (on && L[i].w === w) { const c = L[i]; X.pay(S, `${c.name}の参加費と移動`, -X.tripCost(S, c)); if (i === 3) X.pay(S, '全国大会の遠征支援', S.trust * 12000); const s = X.contestScore(S, good ? 1.5 : 0); S.sc = s; X.judge(S, i, s.score); }
      if (X.ensNext(S)?.w === w) X.ensPlay(S, 1);
      if (w === WHEN.concert) X.concert(S, Object.keys(S.tunes).slice(-3).concat('song'));
      for (const m of X.endWeek(S).leave) if (!X.persuade(m)) X.quit(S, m);
    }
    X.closeYear(S); const h = S.history.at(-1); Object.assign(h, { lo, books: S.books, ab: X.band(S).reduce((a, b) => a + b) / 5, u: S.sc.parts[1][1] * 5, pc: S.sc.parts[2][1] / .35, sc: S.sc.score, lv: X.song(S).lv, money: S.money, cul: S.culture, rep: S.rep, img: S.image, tr: S.trust, mood: X.avgOf(S, 'mood'), lowm: S.members.filter(m => m.mood < 30).length }); if (S.y >= years) return S; X.nextYear(S);
  }
}
const N = +process.argv[2] || 60;
if (process.argv[1].endsWith('balance.mjs')) for (const st of ['good', 'casual', 'open']) {
  const a = Array.from({ length: N }, () => game(st)); console.log('==', st);
  for (let y = 0; y < 10; y++) { const h = a.map(s => s.history[y]), m = k => (h.reduce((x, r) => x + (+r[k] || 0), 0) / N).toFixed(0), c = {}; h.forEach(r => { const k = r.div[0] + r.i + (r.medal === '金賞' ? '金' : ''); c[k] = (c[k] || 0) + 1; }); const en = {}; h.forEach(r => { const k = r.ens ? '県支全'[r.ens.i] + r.ens.medal[0] : '-'; en[k] = (en[k] || 0) + 1; }); console.log(`${y + 1}年 人${m('n')} 力${m('ab')} まとまり${m('u')} 完${m('pc')} 点${m('sc')} ★${m('lv')} 総合${m('total')} 客${m('come')} 満${m('sat')} 退${m('quit')} 気${m('mood')}低${m('lowm')} 金${m('money')} 文${m('cul')} 評${m('rep')} 印${m('img')} 信${m('tr')}`, JSON.stringify(c), JSON.stringify(en)); }
  const e = {}; a.forEach(s => { const k = X.ending(s)[0]; e[k] = (e[k] || 0) + 1; }); console.log(JSON.stringify(e));
}
