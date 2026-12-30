// 自動で10年遊ばせて、難しさを確かめる道具
import * as X from '../game/js/sim.js'; import { week } from '../game/js/auto.js';
export function game(style, years = 10) {
  const S = X.newGame(); let lo = 0; /* 環境変数 LEAN=-1/0/1:残り4割の分け方、WATCH=0:「練習を見てください」なし */ if (process.env.LEAN) S.lean = { ind: +process.env.LEAN, part: +process.env.LEAN, ens: +process.env.LEAN }; if (process.env.WATCH === '0') S.seeAt = Infinity; for (;;) {
    while (S.w < 48) { week(S, style); lo = Math.min(lo, S.money); }
    X.closeYear(S); const h = S.history.at(-1); Object.assign(h, { lo, books: S.books, ab: X.band(S).reduce((a, b) => a + b) / 5, u: S.sc.parts[1][1] * 5, pc: S.sc.parts[2][1] / .35, sc: S.sc.score, lv: X.song(S).lv, money: S.money, cul: S.culture, rep: S.rep, img: S.image, tr: S.trust, mood: X.avgOf(S, 'mood'), lowm: S.members.filter(m => m.mood < 30).length }); if (S.y >= years) return S; X.nextYear(S);
  }
}
const N = +process.argv[2] || 60;
if (process.argv[1].endsWith('balance.mjs')) for (const st of process.argv[3]?.split(',') || ['good', 'casual', 'open']) {
  const a = Array.from({ length: N }, () => game(st)); console.log('==', st);
  for (let y = 0; y < 10; y++) { const h = a.map(s => s.history[y]), m = k => (h.reduce((x, r) => x + (+r[k] || 0), 0) / N).toFixed(0), c = {}; h.forEach(r => { const k = r.div[0] + r.i + (r.medal === '金賞' ? '金' : ''); c[k] = (c[k] || 0) + 1; }); const en = {}; h.forEach(r => { const k = r.ens ? '県支全'[r.ens.i] + r.ens.medal[0] : '-'; en[k] = (en[k] || 0) + 1; }); console.log(`${y + 1}年 人${m('n')} 力${m('ab')} まとまり${m('u')} 完${m('pc')} 点${m('sc')} ★${m('lv')} 総合${m('total')} 客${m('come')} 満${m('sat')} 退${m('quit')} 気${m('mood')}低${m('lowm')} 金${m('money')} 文${m('cul')} 評${m('rep')} 印${m('img')} 信${m('tr')}`, JSON.stringify(c), JSON.stringify(en)); }
  const e = {}; a.forEach(s => { const k = X.ending(s)[0]; e[k] = (e[k] || 0) + 1; }); console.log(JSON.stringify(e));
}
