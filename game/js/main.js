// ゲームの進行と画面
import * as X from './sim.js';
import * as V from './scene.js';
import * as A from './sound.js';
import { talk, talking, person, HINATA, SENSEI, warm } from './talk.js';
import { cutout, EXPRESSIONS, trial, ART, lacking } from './portrait.js';
import { CAST, CLIENTS } from './cast.js';
import { PROMPTS, FACE_PROMPT, FACE_WORDS, FIRST } from './prompts.js';
import { SKILLS, PARTS, TRAITS, SONGS, TUNES, EVENTS, ARCS, WHEN, HALLS, CONTESTS, DIVS, GEARS, CAMPS, ENS, YEARS, BUDGETS, LIFE, truck, STAGES, ENSTAGES, ORDER, KADAI, MEMO, MARCH } from './data.js';
import { VENUES, isHall } from './hall.js';
import { reach, advise } from './auto.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms / speed)), yen = v => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v)).toLocaleString()}円`, sg = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v);
const KEY = 'suisougaku-v5';
let S = X.newGame(), speed = 1, busy = true, preview = 0;
const own = () => Object.keys(PARTS).filter(p => S.members.some(m => m.inst === p));
const L = () => person(X.lead(S)); // その年に部を引っぱる部員
let demo = null, mine = null; // お試し中の場面と、そのあいだ取っておく本当の記録
let slot = 1; /* 記録は3つまで。1つ目は、前からの記録と同じ場所 */
const slotKey = (n = slot) => n === 1 ? KEY : `${KEY}-s${n}`, readSlot = n => { try { return JSON.parse(localStorage.getItem(slotKey(n))); } catch { return null; } };
const save = () => { if (demo) return; try { S.at = Date.now(); localStorage.setItem(slotKey(), JSON.stringify(S)); localStorage.setItem(KEY + '-slot', slot); } catch {} };
const mention = m => m.hero ? 'ひなたさん' : m.name.split(' ')[0] + 'さん';

// ---- 共通の窓 ----
function sheet(html, buttons, ready) {
  $('sheetBody').innerHTML = html + bestHtml();
  return new Promise(r => {
    const close = v => { $('sheet').close(); r(v); };
    $('sheetBtns').replaceChildren(...buttons.map(b => { const e = document.createElement('button'); e.type = 'button'; e.className = b.go ? 'go' : ''; e.disabled = !!b.off; e.textContent = b.t; if (b.sub) { const s = document.createElement('small'); s.textContent = b.sub; e.append(s); } e.onclick = () => { const v = typeof b.v === 'function' ? b.v() : b.v; if (v !== undefined) close(v); }; return e; }));
    if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0; ready?.(close);
  });
}
$('sheet').addEventListener('cancel', e => e.preventDefault());
const list = rows => `<ul class="list">${rows.map(([a, b, c]) => `<li class="${c || ''}"><span>${a}</span><span>${b}</span></li>`).join('')}</ul>`;
const info = (title, html) => { $('infoTitle').textContent = title; $('infoBody').innerHTML = html; if (!$('info').open) $('info').showModal(); $('info').scrollTop = 0; };
function toast(t, ms = 2600) { (document.querySelector('dialog[open]') || $('game')).append($('toast')); $('toast').textContent = t; $('toast').className = t ? 'on' : ''; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').className = '', ms); }

// ---- いつも見える数字 ----
const nextContest = () => S.contests.length && !S.contests.at(-1).go ? null : X.contests(S)[S.contests.length] || null;
/* 調子の顔マーク(5段階)。色と口の形で、ひと目で分かるように */
const cond = v => { const n = v < 24 ? 0 : v < 35 ? 1 : v < 65 ? 2 : v < 82 ? 3 : 4, c = ['#8a5bc4', '#4a8fd9', '#e3bb1c', '#f08a2e', '#f0559a'][n], m = ['M7 17 Q12 11 17 17', 'M8 16 Q12 13 16 16', 'M8 15 L16 15', 'M8 14 Q12 18 16 14', 'M7 13 Q12 20 17 13'][n]; return `<svg class="cond" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${c}"/><circle cx="8.5" cy="9.5" r="1.7" fill="#fff"/><circle cx="15.5" cy="9.5" r="1.7" fill="#fff"/><path d="${m}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`; };
const face = v => v < 24 ? 'やめそう' : v < 35 ? '元気がない' : v < 65 ? 'ふつう' : v < 82 ? '前向き' : '絶好調';
function issue() {
  const g = X.song(S), low = S.members.filter(m => m.mood < 28).sort((a, b) => a.mood - b.mood), f = g && X.fit(S, g);
  if (low.length) return `${low.slice(0, 3).map(mention).join('、')}の元気がない。声をかけよう。`;
  if (X.avgOf(S, 'tired') >= 50) return '疲れがたまり、練習が失敗しやすい。休みも練習のうち。';
  if (X.exam(S)) return 'テスト期間。今週の練習は半分になる。休ませるのもよい。'; if (X.exam(S, 1)) return '来週はテスト期間で、練習が半分になる。今週のうちに進めておこう。';
  if (S.w < WHEN.join) return `部員は${S.members.length}人。新入部員が入るのは、年に一度、4月3週だけ。`;
  const e = X.events(S).find(e => e.w >= S.w && e.w <= S.w + 2 && (e.must || S.accept[e.id])); const best = e && Math.max(0, ...e.like.map(k => Math.max(0, ...Object.keys(TUNES).filter(t => TUNES[t].kind === k).map(t => S.tunes[t] || 0))));
  if (e && best < 30) return `${e.name}が近い。合奏の曲を「${e.like[0]}」に変えて準備しよう。`;
  if (g && nextContest()) {
    if (f.reach >= 2) return `「${g.name}」は${f.label}。「曲と力」で見直せる。`;
    if (S.piece >= f.cap - 1) return `今の力では、曲はこれ以上仕上がらない。${SKILLS[f.gaps.indexOf(Math.min(...f.gaps))]}を伸ばそう。`;
    if (S.piece < 30 && nextContest().w - S.w < 8) return '本番が近いのに、曲の仕上がりが遅れている。合奏に力を入れよう。';
  }
  if (X.marchNext(S)) return `${X.marchNext(S).name}まで${X.marchNext(S).w - S.w}週。マーチングの仕上がりは${Math.round(S.march.prep)}。「その他」のマーチング練習で伸びる。`;
  if (S.autumn && !S.autumn.done) return `秋の演奏会まで${WHEN.autumn - S.w}週。仕上がり47以上の曲は${Object.values(S.tunes).filter(v => v >= 47).length}曲。「合奏」で3曲そろえよう。`;
  if (X.ensNext(S) && S.ens.prep < 60) return `アンサンブルの仕上がりは${Math.round(S.ens.prep)}。パート練習の中身を「アンサンブル」にすると伸びる。`;
  if (S.concert && !S.concert.list) return `定期演奏会まで${WHEN.concert - S.w}週。いろいろな種類の曲を用意しよう。`;
  const v = X.volume(S); if (v < .95) return 'やる気が低く、練習量が少なめ。声かけや行事で、気持ちを上げよう。'; if (v > 1.2) return 'やる気が高く、みんなたくさん練習している。伸ばしどき!';
  return `今週は${PARTS[S.hot]}が好調。先生が見ると、よく伸びる。`;
}
// ---- 副顧問の助言。上にあるものほど急ぎ。[合言葉, 当てはまる条件, せりふ] ----
const TIPS = [
  ['first', () => S.y === 1 && S.w === 0, () => ['副顧問の桐島 誠だよ。\n下の「個人」「パート」\n「合奏」が今週の重点。', '1つ選ぶと、1週間が進むよ。\n最初は「個人」がおすすめ。\n音をのばす練習が土台なんだ。', '迷ったら、いつでも\n「副顧問に相談」を\n押してね。']],
  ['invite', () => S.w < WHEN.join && S.w > 0, () => ['今週末は歓迎演奏だよ。\n出来がよいほど、\n新入部員が増えるんだ。', '「合奏」で曲を仕上げるか、\n「その他」の勧誘が効くよ。\n入部は年に一度きりだからね。']],
  ['slack', () => S.slack >= 1, () => ['練習の少ない週が続くと、\n物足りない部員が出て、\nやる気が下がるんだ。', '今週は「個人」「パート」\n「合奏」のどれかを選ぼう。']],
  ['low', () => S.members.some(m => m.mood < 28), () => ['元気のない部員がいるね。\n頭の上の「!」を押して、\n声をかけてあげて。', '元気のない週が3週続くと、\n退部の相談に\n来てしまうんだ。']],
  ['tired', () => X.avgOf(S, 'tired') >= 50, () => ['みんな、疲れているね。\n疲れたままだと、\n練習の失敗が増えるんだ。', '今週は「休み」にしよう。\n休むのも練習のうちだよ。']],
  ['rest', () => { const c = nextContest(); return c && c.w - S.w <= 1 && X.avgOf(S, 'tired') > 38; }, () => ['本番はもうすぐだね。\n疲れは本番の点に響くよ。\n今週は「休み」で整えよう。']],
  ['trip', () => { const c = nextContest(); return c && c.w - S.w <= 10 && S.money < X.tripCost(S, c) + 30000; }, () => { const c = nextContest(); return [`${c.name}には、参加費と移動で\n約${Math.round(X.tripCost(S, c) / 10000)}万円かかるよ。\n今のお金だと、足りなくなりそうだ。`, 'お金が足りないと、\n街に募金をお願いすることになって、\n信頼もやる気も下がるんだ。', '楽器や高原の合宿は、\n大会のお金を残してからにしよう。\n「その他」のバザーも手だよ。']; }],
  ['near', () => { const c = nextContest(), g = X.song(S); return c && g && c.w - S.w <= 6 && S.piece < X.fit(S, g).cap - 3; }, () => nextContest().w - S.w <= 3 ? ['大会が近いね。\n新しいことは増やさずに、\n「合奏」で曲を通そう。'] : [`${nextContest().name}まで、あと${nextContest().w - S.w}週。\n曲の仕上げに入ろう。`, '「パート」の分奏と「合奏」を\n1週ずつ交互にすると、\n曲が早く仕上がるよ。']],
  ['wish', () => { const c = nextContest(), e = askedEvent(); return e && !(c && c.w - S.w <= 3); }, () => { const e = askedEvent(); return [`${e.name}が近いね。\n「${TUNES[X.wish(S, e)].name}」を\nたのまれているよ。`, '「合奏」の中身でその曲を選んで、\n仕上げておこう。\n喜ばれると、街の信頼が上がるんだ。']; }],
  ['reach', () => { const g = X.song(S); return g && nextContest() && X.fit(S, g).reach >= 2; }, () => ['いまの曲は、背伸びかな。\n仕上がらないと、\n自信もなくしてしまうよ。', '上の「曲」を押すと、\n曲を見直せるんだ。']],
  ['cap', () => { const g = X.song(S); return g && nextContest() && S.piece >= X.fit(S, g).cap - 1; }, () => { const f = X.fit(S, X.song(S)); return ['曲がこれ以上進まないのは、\n基礎の力が足りないからだよ。', `「個人」の中身を選んで、\n${SKILLS[f.gaps.indexOf(Math.min(...f.gaps))]}を伸ばそう。\n「基礎合奏」も効くよ。`]; }],
  ['basics', () => S.w >= WHEN.join && S.w <= WHEN.join + 3, () => ['新入生が入ったね。\nまずは「個人」で、\n音をのばす練習から。', '個人 → パート → 合奏と\n週ごとに重点を回すと、\n前の週の練習が生きるよ。']],
  ['save', () => !S.concert && S.w >= WHEN.plan - 8 && S.w < WHEN.plan && S.money < 100000 + truck(S.members.length), () => [`11月に、定期演奏会の予約があるよ。\n公民館なら、予約と当日で\n合わせて約${Math.round((100000 + truck(S.members.length)) / 10000)}万円かかるんだ。`, '今のお金だと、少し足りない。\n上の「お金」で、自由に使える分を\n確かめておこう。']],
  ['care', () => S.members.some(m => m.mood < 45), () => ['元気が下がってきた\n部員がいるね。', '声かけは、週に1人できるよ。\nいちばん元気のない部員に、\n毎週つづけてみよう。', '部のやる気は、\n大会の点にもひびくんだ。']],
  ['gearwall', () => S.song && nextContest() && nextContest().w - S.w <= 8 && X.gearGap(S) > .3, () => [`${nextContest().name}では、\n楽器そのものの響きも聴かれるよ。\n今の楽器だと、少し差がつきそうだ。`, '上の「お金」で、\n人数の多いパートから\n楽器を買いかえていこう。', '大会の参加費と移動のお金は、\n先に残しておいてね。']],
  ['prowall', () => X.walled(S) >= 3 && S.w > WHEN.join + 2, () => ['力のある部員が増えてきたね。\nここから先は、先生だけの指導だと\n伸びが半分になってしまうんだ。', '「その他」でプロの講師を呼ぶか、\n夏の合宿をすると、\nその年はまた伸びるようになるよ。']],
  ['camp', () => !S.camp && S.w >= WHEN.team - 3 && S.w < WHEN.team && S.money >= 2000 * S.members.length, () => [`もうすぐ、夏の合宿の計画だよ。\n学校に泊まる合宿なら、\n${Math.round(2000 * S.members.length / 1000) / 10}万円でできるんだ。`, '安い合宿でも、曲の仕上がりは\n大きく上がるよ。\n毎年つづけたいね。', '高原の合宿は、\n大会のお金を残せる年だけに\nしよう。']],
  ['money', () => S.money < 60000 && !S.slack, () => ['部のお金が心細いね。\n「その他」のバザーを1週だけ。\n続けると練習不足になるよ。', '大会のトラック代は\n大きな出費なんだ。\n上の「お金」で確かめてね。']],
  ['unity', () => S.unity < 35 && S.w > WHEN.join + 3, () => ['音のまとまりが、\nもう一歩だね。', '「パート」の中の分奏か、\n「合奏」の基礎合奏で\n音をそろえよう。']],
  ['ens', () => X.ensNext(S) && S.ens.prep < 60, () => ['アンサンブルは、\n指揮者のいない少人数だよ。', '「パート」の中身を\n「アンサンブル」にすると、\n仕上がりが伸びるんだ。']],
  ['concert', () => S.concert && !S.concert.list && WHEN.concert - S.w <= 8, () => ['定期演奏会が近いね。\nいろいろな種類の曲を\n「合奏」で仕上げよう。', '「その他」の宣伝で、\nお客さんが増えるよ。']],
  ['weak', () => S.w > WHEN.join + 3, () => { const b = X.band(S), i = b.indexOf(Math.min(...b)); return [`いま部でいちばん弱いのは\n「${SKILLS[i]}」だね。\n「個人」で伸ばそう。`, ...(S.money > 150000 ? ['お金に余裕があるから、\nプロのレッスンを\n弱いパートに使う手もあるよ。'] : [])]; }],
  ['exam', () => X.exam(S) || X.exam(S, 1), () => ['定期テストの週は、\n部活が短くなって、\n練習は半分になるんだ。', '年に3回あるよ。\n思い切って「休み」にして、\n疲れを取るのも手だね。']],
  ['flow', () => true, () => ['いまは順調だよ。\n個人 → パート → 合奏と\n重点を回していこう。']],
];
/* 3週以内の行事で、頼まれた曲がまだ仕上がっていないとき */ const askedEvent = () => X.events(S).filter(e => e.w >= S.w && e.w - S.w <= 3).sort((a, b) => a.w - b.w).find(e => { const k = X.wish(S, e); return k && (S.tunes[k] || 0) < 47; });
const usami = l => talk(l.map(t => [CAST.usami, 'normal', t]));
// 最初の2年は、初めての場面で副顧問が声をかける(同じ助言は一度だけ)
async function coach() { if (demo || S.y > 2) return; const t = TIPS.find(([k, ok]) => k !== 'flow' && k !== 'weak' && !S.done['tip_' + k] && ok()); if (!t) return; S.done['tip_' + t[0]] = 1; await usami(t[2]()); }
$('ask').onclick = async () => { if (busy || talking()) return; const l = TIPS.filter(([, ok]) => ok()).slice(0, 2); await usami(l.flatMap(t => t[2]()).slice(0, 3)); status(); };
function status() {
  const g = X.song(S), P = Math.round(X.power(S)), f = g && X.fit(S, g), top = Math.max(500, P * 1.15, g ? g.power * 1.15 : 0), c = nextContest();
  $('year').textContent = `${S.y}年目`; $('week').textContent = X.weekName(Math.min(47, S.w)); $('goalName').textContent = c ? `${S.song && S.div === 'small' ? '小編成 ' : ''}${c.name}まで` : '定期演奏会まで'; const left = (c ? c.w : WHEN.concert) - S.w; $('left').textContent = left > 0 ? `あと${left}週` : left === 0 ? '今週末!' : '終了';
  const set = (k, v, t) => { $(k + 'Bar').style.width = v + '%'; $(k + 'Num').textContent = Math.round(t ?? v); };
  set('power', P / top * 100, P); set('piece', X.finish(S)); set('mood', X.avgOf(S, 'mood')); set('tired', X.avgOf(S, 'tired'));
  $('need').style.left = g ? g.power / top * 100 + '%' : '-9px'; $('cap').style.left = f ? `calc(${f.cap}% - 2px)` : '-9px';
  { const b = [...X.band(S), S.unity], lo = Math.min(...b); $('skills').innerHTML = ['音色', 'リズム', '音程', '技術', '表現', 'まとまり'].map((n, i) => `<span class="${b[i] === lo ? 'low' : ''}"><b>${n}</b><em>${Math.round(b[i])}</em><i style="--v:${Math.min(100, b[i])}%"></i></span>`).join(''); }
  $('cmdHint').hidden = false; if (!cur) drawCmds();
  { const f = [['fRep', S.rep], ['fImg', S.image], ['fTrust', S.trust]]; for (const [id, v] of f) { const e = $(id), n = Math.round(v), o = +e.dataset.v; e.textContent = n; if (e.dataset.v != null && e.dataset.v !== '' && n !== o) { e.className = n > o ? 'up' : 'down'; clearTimeout(e._t); e._t = setTimeout(() => e.className = '', 2600); } e.dataset.v = n; } }
  $('tPeople').textContent = S.members.length + '人'; $('tMoney').textContent = (S.money / 10000).toFixed(1) + '万'; $('issueText').textContent = issue(); marks();
}
function marks() {
  const l = busy || preview ? [] : S.members.filter(m => m.mood < 28).sort((a, b) => a.mood - b.mood).slice(0, 3);
  $('marks').replaceChildren(...l.map(m => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span>!</span>'; b.setAttribute('aria-label', `元気のない${mention(m)}を見る`); b.dataset.id = m.id; b.onclick = () => member(m); return b; }));
}
/* 3Dの部員をタップすると、その人に寄って、名前と調子を出す。横スワイプか◀▶で、となりの人へ */
let zoomId = null;
function peek(id, keep) {
  const m = id == null ? null : S.members.find(x => x.id === id); zoomId = m ? m.id : null; $('peek').hidden = !m; document.body.classList.toggle('peeking', !!m); if (!m) { if (!keep) V.spot(null); return; }
  V.spot({ id: 'm' + m.id }); $('peekBody').innerHTML = `<b>${m.name}</b><small>${m.grade}年 ${PARTS[m.inst]} 腕前${Math.round(X.skill(m))} ${cond(m.mood)}${face(m.mood)}${m.tired > 60 ? ' 疲れている' : ''}</small>`;
}
$('peekPrev').onclick = () => { const l = V.order(), i = l.indexOf(zoomId); peek(l[(i - 1 + l.length) % l.length]); }; $('peekNext').onclick = () => { const l = V.order(), i = l.indexOf(zoomId); peek(l[(i + 1) % l.length]); };
$('peekX').onclick = () => peek(null); $('peekMore').onclick = () => { const m = S.members.find(x => x.id === zoomId); peek(null); if (m) member(m); };
const setBusy = b => { busy = b; document.body.classList.toggle('busy', b); marks(); };
const stage = (where = 'room', roster = X.active(S), solo = false, hall) => { preview = 0; $('tour').hidden = true; V.setScene(where, roster, { trophies: S.trophies, grow: S.y - 1 + (S.culture > 40 ? 1 : 0), solo, hall, winter: Math.floor(S.w / 4) < 2 || Math.floor(S.w / 4) > 5 }); document.body.classList.toggle('away', where !== 'room'); document.body.classList.toggle('atPark', where === 'park' || isHall(where)); };

// ---- 音 ----
const SONGLIST = () => [...(S.song ? [[S.song, X.song(S).name, S.piece]] : []), ...Object.entries(S.tunes).map(([k, v]) => [k, TUNES[k].name, v])];
let shineNow = .5; const sound = (id, place, finish, who = S.members, tempo = 1, grand = false) => (V.setShine(shineNow = Math.max(0, Math.min(1, ((finish ?? 50) * .5 + X.band(S, who).reduce((a, b) => a + b, 0) / 5 * .5 + S.unity * .2 - 18) / 62))), 0) || A.play(id, who, { place, finish, unity: S.unity, tempo, grand });
// 演奏を聴く。「先へ進む」を押すと途中で終わる
function listen(sec) { return new Promise(r => { const b = $('skipPlay'), done = () => { clearTimeout(t); b.hidden = true; r(); }, t = setTimeout(done, sec * 1000 / speed); b.hidden = false; b.onclick = done; }); }
const fitSec = (sec, max) => Math.min(sec, max);
function practiceSound(k, o) { // k:個人、パート、合奏 o:中身
  const id = S.song || 'school', fin = S.piece || S.tunes.school;
  if (k === 'ind') A.practice(o === 'own' ? 'scale' : o, S.members, { place: 'room', unity: S.unity, finish: 60 });
  else if (k === 'ens' && o === 'kadai') sound(X.kadai(S).id, 'room', S.set || 0); else if (k === 'ens' && o === 'basic') A.practice('tone', S.members, { place: 'room', unity: S.unity, finish: 60 }); else if (k === 'ens') sound(o === 'song' ? S.song : o, 'room', o === 'song' ? S.piece : S.tunes[o] || 0);
  else if (o === 'section') sound(id, 'room', fin); else if (o === 'ens') sound('eight', 'room', S.ens.prep, X.ensMembers(S)); else sound(id, 'room', fin, S.members.filter(m => m.inst === (o === 'hot' ? S.hot : o)));
}

// ---- 部員・曲・予定・お金 ----
const bars = (v, need, w) => `<div class="bars">${SKILLS.map((n, i) => `<div><span>${n}</span><s><i class="${need && v[i] < need[i] - 2 ? 'no' : ''}" style="width:${v[i]}%"></i>${need ? `<u style="left:${need[i]}%"></u>` : ''}</s><span>${Math.round(v[i])}</span></div>`).join('')}</div>`;
let order = 'mood';
function people() {
  const by = { mood: (a, b) => a.mood - b.mood, skill: (a, b) => X.skill(b) - X.skill(a), part: (a, b) => ORDER.indexOf(a.inst) - ORDER.indexOf(b.inst) };
  info(`部員 ${S.members.length}人`, `<div class="seg">${[['mood', '気がかり順'], ['skill', '腕前順'], ['part', '楽器順']].map(([k, n]) => `<button type="button" data-o="${k}" aria-pressed="${k === order}">${n}</button>`).join('')}</div><p>声かけは週に1人。${S.spoke ? '今週はもう声をかけました。' : '名前を押して選べます。'}</p>
  <div class="people">${[...S.members].sort(by[order]).map(m => `<button type="button" data-m="${m.id}" class="${m.mood < 28 ? 'low' : ''}"><b>${m.name}${m.id === S.lead ? ' <i class="tag">部を引っぱる</i>' : ''}${m.away ? ' <i class="tag">引退</i>' : X.conductor(S) === m ? ' <i class="tag">学生指揮</i>' : X.partLead(S, m.inst) === m ? ' <i class="tag">リーダー</i>' : ''}</b><span>腕前 ${Math.round(X.skill(m))}</span><span>${cond(m.mood)}${face(m.mood)}</span><small>${m.grade}年 ${PARTS[m.inst]} ${TRAITS[m.trait][0]}${m.worry ? ' 悩みあり' : ''}${S.team && nextContest() && !S.team.includes(m.id) ? ' 控え' : ''}</small></button>`).join('')}</div>`);
}
function member(m) {
  const off = S.spoke || busy ? 'disabled' : '', say = (k, n) => `<button type="button" data-say="${k}" data-id="${m.id}" ${off}>${n}</button>`;
  info(m.name, `<div class="who"><p><b>${m.grade}年 ${PARTS[m.inst]}</b>${m.pro ? ' 経験者' : ''}<br>${TRAITS[m.trait][0]}:${TRAITS[m.trait][1]}<br>好きな曲:${X.taste(m).kind} やりたい曲:${TUNES[X.taste(m).want].name}${m.got === S.y ? '(今年、本番で吹けた)' : '(今年はまだ)'}</p>${bars(m.sk)}
  <div class="chips">${[['腕前', Math.round(X.skill(m))], ['やる気', `${cond(m.mood)}${Math.round(m.mood)} ${face(m.mood)}`], ['疲れ', Math.round(m.tired)], ['練習量', X.amountWord(X.amount(m))], ['出番', `${Math.floor(m.stage)}回`]].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>
  ${m.worry ? '<p><b class="alert">悩みがあるようです。「話を聞く」と軽くなります。</b></p>' : ''}${m.low ? `<p><b class="alert">やめたい気持ちが${m.low}週続いています。3週続くと、退部の相談に来ます。</b></p>` : ''}
  <div class="seg">${say('praise', 'ほめる')}${say('advise', '助言する')}${say('listen', '話を聞く')}</div>
  <p><small>${S.spoke ? '今週の声かけは終わりました。' : 'ほめる:やる気。助言:苦手な力。話を聞く:やる気と疲れ。'}</small></p><p><button type="button" data-back="1">一覧へ</button></p></div>
  ${m.feats?.length ? `<h3>できるようになったこと(${m.feats.length})</h3>${list(m.feats.slice(-6).reverse().map(f => [f[2], `${f[0]}年目 ${X.weekName(f[1]).replace(/.週$/, '')}`]))}` : '<p><small>力が伸びると、ここに「できるようになったこと」が書きたされます。</small></p>'}`);
}
const hear = () => `<h3>演奏を聴きくらべる</h3><div class="form"><label for="hearSong">曲<select id="hearSong">${HEARLIST().map(([g, l]) => `<optgroup label="${g}">${l.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</optgroup>`).join('')}</select></label></div><div class="row hear"><button type="button" data-hear="old">1年目の春の音</button><button type="button" data-hear="now" class="go">今の音</button><button type="button" data-hear="gold">全国金賞の音</button></div><div class="row hear"><button type="button" data-hear="full">全部の楽器がそろったお手本</button></div><p id="hearNote" role="status">上達すると、音程、リズム、響き、表情がそろっていきます。まだ持っていない曲も、ここで聴けます。</p>`;
const HEARLIST = () => { const have = SONGLIST(), has = new Set(have.map(x => x[0])), rest = l => l.filter(x => !has.has(x[0])); return [['今の曲、持ち曲', have], ['大会の自由曲', rest(SONGS.map(g => [g.id, `${'★'.repeat(g.lv)} ${g.name}`, 60]))], ['課題曲', rest(KADAI.map(g => [g.id, g.name, 60]))], ['行事の曲', rest(Object.entries(TUNES).map(([k, t]) => [k, t.name, 60]))]].filter(x => x[1].length); };
const MODEL = [...'ffcccssshhtttbbuuppp'].map((inst, id) => ({ id, inst, sk: Array(5).fill(82) }));
function hearPlay(how) {
  if (!A.getVolume()) return void ($('hearNote').textContent = '設定で「音の大きさ」を「なし」以外にしてください。'); A.unlock();
  const id = $('hearSong').value, fin = HEARLIST().flatMap(x => x[1]).find(x => x[0] === id)[2], fix = (v, f, u) => A.play(id, S.members.map(m => ({ ...m, sk: Array(5).fill(v) })), { place: 'civic', finish: f, unity: u });
  if (how === 'full') A.play(id, MODEL, { place: 'civic', finish: 98, unity: 90 }); else if (how === 'old') fix(17, 25, 16); else if (how === 'gold') fix(82, 98, 90); else A.play(id, S.members, { place: 'civic', finish: fin, unity: S.unity });
  $('hearNote').textContent = `${{ old: '1年目の春の音', now: '今の音', gold: '全国金賞の音', full: '全部の楽器がそろったお手本' }[how]}を鳴らしています。`;
}
$('info').addEventListener('close', () => { if (!busy) A.stop(.3); });
function songTab() {
  const g = X.song(S), b = X.band(S); if (!g) return info('曲と力', `<p>大会の曲は5月1週に決めます。下は、部全体の力です。</p>${bars(b)}${list([['まとまり', Math.round(S.unity)], ['総合力', Math.round(X.power(S))], ['部の文化', Math.round(S.culture)]])}<p>総合力は、全員の腕前の合計です。力は、苦手な部員がいるほど下がります。</p>${hear()}`);
  const M = X.team(S), f = X.fit(S, g), t = Object.entries(S.tunes);
  info(`${g.name} ${'★'.repeat(g.lv)}`, `<p>${g.text}</p><p><b>相性:${f.label}</b>。黒い印が、この曲に必要な力です。</p>${bars(f.b, g.need)}${list([['まとまり', Math.round(S.unity)], ['総合力 / 曲に必要な量', `${Math.round(X.power(S, M))} / ${g.power}`], ['人数 / 合う人数', `${M.length}人 / ${g.size[0]}〜${g.size[1]}人`], ['完成度 / 今の限界', `${Math.round(S.piece)} / ${Math.round(f.cap)}`]])}
  <p>${DIVS[S.div].name}に出場。総合力は、必要な量に届けば十分です。多すぎても点は増えません。</p>${S.w < 12 ? '<p><button type="button" data-change="1">別の曲に変える(完成度は0に戻る)</button></p>' : ''}${hear()}<h3>持ち曲</h3>${list(t.map(([k, v]) => [`${TUNES[k].name}(${TUNES[k].kind})`, Math.round(v)]))}`);
}
function planTab() {
  const l = X.events(S).filter(e => e.w >= S.w).map(e => [e.w, `${e.name}${e.must ? '' : S.accept[e.id] ? '(受けた)' : S.accept[e.id] === false ? '(断った)' : '(依頼が来るかも)'}`, e.like.join('、')]).concat(X.contests(S).map((c, i) => [c.w, c.name, i === S.contests.length && nextContest() ? '出場' : '勝ち進めば']).filter((c, i) => c[0] >= S.w && nextContest() && i >= S.contests.length), [[WHEN.song, '部門と曲を決める', ''], [WHEN.clinic, 'プロ楽団の合同レッスン会', '参加は自由'], [WHEN.team, 'メンバー選び、合宿の計画', ''], ...(S.camp ? [[WHEN.camp, CAMPS[S.camp].name, '']] : []), [WHEN.leader, '新しい部長を決める', ''], [WHEN.ens, 'アンサンブルの参加受付', ''], ...(S.ens ? ENS.slice(S.ens.results.length).map((c, i) => [c.w, c.name, i ? '勝ち進めば' : '出場']) : []), [WHEN.plan, '定期演奏会の計画', ''], [WHEN.concert, '定期演奏会', S.concert ? `${HALLS[S.concert.hall][0]}席` : '']].filter(x => x[0] >= S.w));
  info('これからの予定', `<p>右側は、喜ばれる曲の種類です。</p>${list(l.sort((a, b) => a[0] - b[0]).map(([w, n, t]) => [`${X.weekName(w)} ${n}`, t]))}`);
}
const book = b => { const l = Object.entries(b || {}).sort((x, y) => y[1] - x[1]), t = l.reduce((a, x) => a + x[1], 0); return l.length ? list([...l.map(([n, v]) => [n, yen(v), v < 0 ? 'minus' : '']), ['差し引き', yen(t), t < 0 ? 'minus' : 'me']]) : '<p>まだ出入りはありません。</p>'; };
function moneyTab() {
  const f = X.forecast(S);
  info('部のお金', `<p class="big">${yen(S.money)}</p><div class="freebox"><b>自由に使えるお金 約${yen(Math.round(X.free(S) / 1000) * 1000)}</b><br><small>${X.kept(S).length ? `${X.kept(S).map(([n, v]) => `${n} ${yen(-v)}`).join('、')}を取っておいた残りです。` : '大きな支払いは、もう残っていません。'}楽器、レッスン、合宿は、この中から出すと安心です。</small></div><p><b>3月の残高の見込みは、約${yen(Math.round(f.total / 1000) * 1000)}です。</b>${f.total < 0 ? '<br><b class="alert">足りなくなりそうです。</b>バザーや行事の謝礼で補うか、支出を減らしましょう。' : ''}</p>${list(f.rows.map(([n, v]) => [n, yen(v), v < 0 ? 'minus' : '']))}<h3>今年の収支</h3><p>予算方針:${BUDGETS[S.budget].name}</p>${book(S.books)}<h3>楽器を買いかえる</h3><p>良い楽器は、音色と音程の伸びと本番の響きを良くします。${LIFE}年使うと古くなり、1段階下がります。良い楽器ほど、毎月の手入れ代も上がります。</p><div class="people">${own().map(p => { const y = X.gearCost(S, p); return `<button type="button" data-buy="${p}" ${busy || y == null || y > S.money ? 'disabled' : ''}><b>${PARTS[p]}</b><span>${y == null ? '最高級' : yen(y)}</span><span>${y != null && y <= S.money && y > X.free(S) ? '<i class="tag warn">演奏会や大会の分に食いこむ</i>' : ''}</span><small>今:${GEARS[X.gear(S, p)]}${X.gear(S, p) ? `(あと${LIFE - (S.age[p] || 0)}年)` : ''}${y == null ? '' : ` → ${GEARS[X.gear(S, p) + 1]}`}<br>練習の伸び ${X.gear(S, p) ? `+${X.gear(S, p) * 10}〜${X.gear(S, p) * 18}%` : '±0'}${y == null ? '' : ` → +${(X.gear(S, p) + 1) * 10}〜${(X.gear(S, p) + 1) * 18}%`}</small></button>`; }).join('')}</div><h3>最近の出入り</h3>${list([...S.ledger].reverse().slice(0, 24).map(([w, n, v, y]) => [`${y && y !== S.y ? y + '年目 ' : ''}${X.weekName(w)} ${n}`, yen(v), v < 0 ? 'minus' : '']))}`);
}
const outcome = h => h.i < 0 ? '出場なし' : `${DIVS[h.div].name} ${h.div === 'small' && h.i === 3 ? '東日本大会' : CONTESTS[h.i].name} ${h.medal}`;
function past() {
  info('部の歩み', `${S.over ? '<p><button type="button" id="certBtn" class="go">10年目の賞状を見る</button> <button type="button" id="rollBtn">エンディングをもう一度見る</button></p>' : ''}${S.history.length ? list(S.history.map(h => [`${h.y}年目 ${outcome(h)}<br><small>部員${h.n}人 演奏会${h.come}人 満足度${h.sat}${h.ens ? ` アンサンブル${ENS[h.ens.i].name.slice(6)}${h.ens.medal}` : ''}${(S.cds || []).filter(c => c.y === h.y).map(c => ` CD ${c.n.toLocaleString()}枚`).join('')}</small>`, `${h.total}点`])) : '<p>まだ1年目です。1年を終えるごとに、ここに記録が残ります。</p>'}<h3>10年後の結末(${seenEnds().length}/5)</h3>${list(Object.entries(X.ROUTES).map(([k, v]) => seenEnds().includes(k) ? [`<b>${v.name}</b>`, '見た'] : [`???<br><small>${v.hint}</small>`, 'まだ']))}${(S.arc || []).length ? `<h3>物語</h3>${list(S.arc.map((k, i) => [`第${i + 2}章「${ARCS[k].name}」`, '']))}<p><small>今の難しさ:${ARCS[S.arc.at(-1)].hard}</small></p>` : ''}${S.champ ? `<h3>金賞のその先(${X.beyond(S).filter(g => g.ok).length}/${X.beyond(S).length})</h3>${goals()}` : ''}<h3>定期演奏会の夢</h3><p>満足して帰るお客さんが多いほど、演奏会の格が上がります。いちばん上は「伝説の演奏会」です。</p>${list(X.CONCERTS.map(([n, v], k) => [`${X.bestConcert(S) >= k ? '★' : '☆'} ${n}`, v ? `${v}人から${k === 4 ? '(満足度90以上)' : ''}` : '']))}<h3>積み上げてきたもの</h3>${list([['部の文化', Math.round(S.culture)], ['演奏の評判', Math.round(S.rep)], ['部のイメージ', Math.round(S.image)], ['地域の信頼', Math.round(S.trust)], ['金賞の数', S.trophies], ['卒業生', `${S.alumni.length}人`]])}`);
}
$('skills').onclick = () => { if (!busy) songTab(); };
$('fame').onclick = () => { if (busy) return; info('部の評判', `<p>行事、大会、定期演奏会の出来で上がります。年が変わると、2割ほど下がります。</p>${list([[`演奏の評判 ${Math.round(S.rep)}<br><small>大会の賞と、良い演奏で上がる。学校の予算、新入部員の数と経験者の割合、演奏会のお客さん、広告料、行事の謝礼が増える。</small>`, ''], [`部のイメージ ${Math.round(S.image)}<br><small>楽しそうな行事や勧誘で上がる。疲れすぎ、練習不足、緊急の募金で下がる。新入部員の数が増える。</small>`, ''], [`地域の信頼 ${Math.round(S.trust)}<br><small>街の行事に出て、定期演奏会でお客さんを満足させると上がる。依頼を断ると下がる。演奏会のお客さん、後援会の寄付、バザー、広告料、全国大会の遠征支援が増える。</small>`, ''], [`部の文化 ${Math.round(S.culture)}<br><small>年をこえて残る、部の伝統。新入生の力と、伸びの限界が上がる。笑顔の卒業、ほめること、大会の結果で育つ。</small>`, '']])}`); };
{ const c = $('powerCell'), flip = () => { const on = $('skills').hidden; $('skills').hidden = !on; c.setAttribute('aria-expanded', on); document.body.classList.toggle('skillsOpen', on); }; c.onclick = flip; c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }; } /* 総合力を押すと、音色などの内わけが開く */
$('tabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; ({ people, song: songTab, plan: planTab, money: moneyTab, past, memo: memoBook })[t]?.(); };
$('infoBody').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, m = S.members.find(x => x.id === +(d.m ?? d.id));
  if (d.hear) hearPlay(d.hear); else if (d.buy) { if (!busy && X.buy(S, d.buy)) { status(); save(); moneyTab(); toast(`${PARTS[d.buy]}に${GEARS[X.gear(S, d.buy)]}が届いた\n練習の伸びが +${X.gear(S, d.buy) * 10}〜${X.gear(S, d.buy) * 18}% に`); } }
  else if (d.o) { order = d.o; people(); } else if (d.back) people(); else if (d.m) member(m);
  else if (d.change && !busy) { $('info').close(); setBusy(true); await chooseSong(true); setBusy(false); status(); save(); }
  else if (d.say && !S.spoke && !busy) {
    const good = X.talkTo(S, m, d.say); $('info').close(); status(); save();
    const hit = { praise: ['先生、見ていてくれたんですね。\nもう少しがんばれそうです!', 'そう言ってもらえると、\n続けてきてよかったって思えます。', 'えへへ……。\n明日の練習が、楽しみになりました!'], advise: ['なるほど、そこを直せばいいんですね。\n今日から意識してみます。', 'そこだったんですね!\nずっと、もやもやしていたんです。', '言われてみれば……。\nさっそく、試してきます!'], listen: ['話したら、少し楽になりました。\nありがとうございます。', '聞いてもらえるだけで、\nこんなにちがうんですね。', '……先生に話せて、よかったです。\nまた、がんばれます。'] };
    const miss = { praise: ['ありがとうございます。\n……でも、自分ではまだ納得できていなくて。', 'はい。\n(本当は、別のことで悩んでいるんだけどな……)'], advise: ['はい……。\nやってみますけど、できるかな。', 'わかりました。\n(今は、聞いてほしかっただけなんだけどな……)'], listen: ['聞いてくれて、ありがとうございます。\n……で、どう直せばいいんでしょう?', 'はい。\n(話すより、早く吹きたいな)'] };
    const ws = (good ? hit : miss)[d.say]; await talk([[person(m), good ? 'smile' : 'normal', ws[(S.y * 48 + S.w + m.id) % ws.length]]]); toast(good ? '性格に合った声かけだった' : '気持ちは伝わった'); status();
  }
};

// ---- 今週のコマンド ----
const IND = {
  own: ['苦手な力', '一人一人が、自分のいちばん苦手な力を伸ばす。'], tone: ['ロングトーン', '長く伸ばす音で、全員の音色を育てる。'], rhythm: ['リズム', '出だしと長さをそろえ、リズム感を育てる。'], pitch: ['歌う・聴く', '声と耳で音程をつかむ。疲れにくい。'], scale: ['音階', '指や舌を鍛え、技術を伸ばす。'], listen: ['名演を聴く', '良い演奏から、表現力を学ぶ。やる気も上がる。'],
};
const ETC = {
  marchP: ['マーチング練習', '歩きながら吹く練習。マーチングの仕上がりが上がり、リズム感とまとまりも育つ。疲れやすく、大会の曲は進まない。'],
  invite: ['新入生の勧誘', '部の楽しさを伝える。部のイメージも上がる。'], bazaar: ['バザー', '地域の協力で部のお金を集める。同じ年にくり返すと、売り上げは減っていく。'], sponsor: ['プログラムの広告集め', '商店街を回って、演奏会のプログラムにのせる広告を集める。地域の信頼と評判が高く、会場が大きいほど多く集まる。年に2回まで(2回目は4割)。'], ads: ['演奏会の宣伝', '町でチラシを配る。定期演奏会のお客さんが増える。'], hall: ['ホール練習', '本番と同じ広さのホールを借りて合奏する。曲が進み、次の大会の点が少し上がる。大会や演奏会の前に1度だけ。'], proBand: ['合奏指導の講師', 'プロが合奏を見る。まとまり、表現力、曲が大きく伸びる。講師を呼べるのは2週に1度。'],
};
const MENU = [
  { id: 'ind', name: '個人に重点', sub: '個人に6割' }, { id: 'part', name: 'パートに重点', sub: 'パートに6割' }, { id: 'ens', name: '合奏に重点', sub: '合奏に6割' }, { id: 'even', name: 'まんべんなく', sub: '3つを同じだけ' }, { id: 'rest', name: '休み', sub: '疲れを取る' }, { id: 'etc', name: 'その他', sub: 'お金と人' },
];
const HEAD = { ind: '個人練習に6割', part: 'パート練習に6割', ens: '合奏に6割', even: '3つを同じだけ', rest: '休みを多めに取る', etc: '練習のほかに、すること' }, TRIO = [['ind', '個人'], ['part', 'パート'], ['ens', '合奏']];
let cur = null, tab = 'ind', act = 0, step = 'ok', edit = false, si = 0; // 重点、今たずねている練習、「その他」の何番目か、今の手順(pick:えらぶ / ok:確認)、確認から直しに来たか、何問目か
const seq = () => cur === 'etc' ? ['etc'] : cur === 'rest' || !cur ? [] : ['ind', 'part', 'ens']; /* 重点のあとにたずねる順番 */
const acts = () => [...(S.w < WHEN.join ? [['invite']] : []), ...(S.concert && S.w <= WHEN.concert ? [['ads']] : []), ...(X.sponsorRate(S) && S.w <= WHEN.concert ? [['sponsor']] : []), ...(X.marchNext(S) ? [['marchP']] : []), ...(X.bazaarRate(S) ? [['bazaar']] : []), ...(S.song && nextContest() && nextContest().w - S.w <= 3 && S.hallPrep !== S.y * 10 + S.contests.length ? [['hall']] : []), ...(X.proOk(S) ? [['proBand'], ...own().map(p => ['proPart', p])] : [])];
const inside = { ind: () => Object.keys(IND), part: () => ['hot', ...(X.ensNext(S) ? ['ens'] : []), 'section', ...own()], ens: () => [...(S.song ? ['song'] : []), ...(X.kadai(S) ? ['kadai'] : []), 'basic', ...Object.keys(TUNES)] };
const nameOf = (k, v) => k === 'ind' ? IND[v][0] : k === 'ens' ? (v === 'song' ? X.song(S).name : v === 'kadai' ? '課題曲' : v === 'basic' ? '基礎合奏' : TUNES[v].name) : v === 'hot' ? `${PARTS[S.hot]}(好調)` : v === 'section' ? '分奏' : v === 'ens' ? 'アンサンブル' : PARTS[v];
const learnText = v => { const l = X.learn(S, v); return l ? ` とくに伸びる力:${l.top.map(x => SKILLS[x]).join('、')}。${l.n < 3 ? '新しい曲なので、学びが多い(1.3倍)。' : l.k < 1 ? `今年${Math.round(l.n)}週ぶん合奏した。この曲から学べることが減ってきた(${Math.round(l.k * 100)}%)。ほかの曲や基礎合奏もまぜよう。` : ''}` : ''; };
const textOf = (k, v) => k === 'ind' ? IND[v][1] : k === 'ens' ? (v === 'song' ? `大会の自由曲を仕上げる。まとまりも育つ。今の仕上がり ${Math.round(S.piece)}。` : v === 'kadai' ? `${X.kadai(S).name}を仕上げる。大会の点の4割は課題曲。今の仕上がり ${Math.round(S.set || 0)}。` : v === 'basic' ? '全員で長い音やハーモニーを合わせる。音色・音程・まとまりが伸びる。曲は仕上がらない。' : `行事や演奏会で使う「${TUNES[v].kind}」の曲。今の仕上がり ${Math.round(S.tunes[v] || 0)}。${S.tunes[v] == null ? '楽譜代5,000円。' : ''}${X.fans(S, v) ? `この曲をやりたい部員が${X.fans(S, v)}人いる。` : ''}`) + learnText(v)
  : v === 'hot' ? '先生は、その週に好調なパートを見て回る。見たパートはとくによく伸びる。' : v === 'section' ? '木管、金管などに分かれて合わせる。まとまりと曲が進む。' : v === 'ens' ? '大会に出る少人数のチームを、先生が見る。' : `先生が${PARTS[v]}を見る。苦手な力が大きく伸びる。`;
const label = ([k, o]) => k === 'proPart' ? `${PARTS[o]}のレッスン` : ETC[k][0];
/* 手順1のカード:今の部の様子を、ひとことそえる */
function drawCmds() {
  if (!S) return; $('best').innerHTML = bestHtml(); $('best').hidden = !$('best').innerHTML; const tired = Math.round(S.members.reduce((a, m) => a + m.tired, 0) / (S.members.length || 1)), b = X.band(S), low = b.indexOf(Math.min(...b)), n = acts().length;
  const sub = { ind: '一人一人を伸ばす', part: 'パートをそろえる', ens: '曲を仕上げる', even: '3つを同じだけ', rest: `今の疲れ ${tired}`, etc: n ? 'お金と人' : '今はできない' };
  /* 最初は3つ:練習・休み・その他。重点は、練習を押したあとにえらぶ(見えないボタンは、自動テスト用) */
  $('cmds').innerHTML = [['prac', '練習', '重点をえらぶ'], ['rest', '休み', sub.rest], ['etc', 'その他', sub.etc]].map(([id, name, t]) => `<button type="button" data-c="${id}" aria-pressed="${id === cur}" ${id === 'etc' && !n ? 'disabled' : ''}>${name}<small>${t}</small></button>`).join('') + ['ind', 'part', 'ens', 'even'].map(id => `<button type="button" data-c="${id}" hidden></button>`).join('');
}
function open(id, quick) { cur = id; act = 0; edit = false; si = quick ? seq().length : 0; step = id === 'prac' ? 'focus' : si < seq().length ? 'pick' : 'ok'; if (step === 'pick' && cur !== 'etc') tab = seq()[si]; $('plan').hidden = !id; $('issue').hidden = !!id; document.body.classList.toggle('planning', !!id); document.querySelectorAll('#cmds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === id)); if (id) drawPlan(); }
const job = () => cur === 'etc' ? acts()[act] : [cur];
const afford = t => t === 'song' || t === 'basic' || t === 'kadai' || S.tunes[t] != null || S.money >= 5000;
const costOf = ([k]) => k === 'proPart' ? X.lessonCost(S, 20000) : k === 'proBand' ? X.lessonCost(S, 40000) : k === 'hall' ? 50000 : 0;
/* 選ぶカード1枚ぶんの中身:名前、今の出来(メーター)、ひとこと、目じるし */
function cardOf(t, v) {
  const b = X.band(S), low = b.indexOf(Math.min(...b)), r = Math.round, tags = []; let name, note = '', val = null, stat = '';
  if (t === 'etc') { const y = costOf(v); name = label(v); note = v[0] === 'proPart' ? `プロに習い、${PARTS[v[1]]}が大きく伸びる。` : ETC[v[0]][1]; if (y) { stat = yen(y); if (y > S.money) tags.push(['お金が足りない', 'warn']); } return { name: v[0] === 'proPart' ? PARTS[v[1]] : v[0] === 'proBand' ? '合奏の講師' : v[0] === 'sponsor' ? '広告集め' : name, note, val, stat, tags, num: '', sub: v[0] === 'proPart' ? `レッスン ${yen(y)}` : y ? yen(y) : ETCSUB[v[0]] || '' }; }
  if (t === 'ind') { name = IND[v][0]; note = IND[v][1]; const x = { tone: 0, rhythm: 1, pitch: 2, scale: 3, listen: 4 }[v]; if (x == null) stat = `今の苦手:${SKILLS[low]} ${r(b[low])}`; else { val = b[x]; stat = `${SKILLS[x]} ${r(b[x])}`; if (x === low) tags.push(['部の苦手', 'warn']); } }
  else if (t === 'part') {
    const avg = p => { const M = S.members.filter(m => m.inst === p); return M.length ? M.reduce((a, m) => a + X.skill(m), 0) / M.length : 0; }, ps = own(), weak = [...ps].sort((a, c) => avg(a) - avg(c))[0];
    name = nameOf(t, v); note = textOf(t, v);
    if (v === 'section') { val = S.unity; stat = `まとまり ${r(S.unity)}`; } else if (v === 'ens') { val = S.ens.prep; stat = `仕上がり ${r(S.ens.prep)}`; }
    else { const p = v === 'hot' ? S.hot : v, n = S.members.filter(m => m.inst === p).length; val = avg(p); stat = `${n}人 腕前 ${r(val)}`; if (v === 'hot') note = '今週、調子のいいパート。見るととくによく伸びる。'; else { note = ''; if (p === S.hot) tags.push(['好調', 'good']); if (p === weak) tags.push(['低い', 'warn']); } }
  } else {
    name = v === 'kadai' ? X.kadai(S).name : nameOf(t, v); const l = X.learn(S, v), T = TUNES[v];
    if (v === 'basic') { note = '長い音やハーモニーを合わせる。音色・音程・まとまりが伸びる。曲は仕上がらない。'; stat = `まとまり ${r(S.unity)}`; val = S.unity; }
    else { val = v === 'song' ? S.piece : v === 'kadai' ? S.set || 0 : S.tunes[v] || 0; stat = T && S.tunes[v] == null ? '楽譜なし(5,000円)' : `仕上がり ${r(val)}`; note = `${v === 'song' ? '大会の自由曲' : v === 'kadai' ? '大会の課題曲(点の4割)' : T.kind}。伸びる力:${l.top.map(x => SKILLS[x]).join('、')}`;
      if (v === 'song' || v === 'kadai') tags.push(['大会の曲', 'good']); if (l.k < 1) tags.push([`学びが減った(${r(l.k * 100)}%)`, 'warn']); else if (l.n < 3) tags.push(['新しい学び', 'good']);
      if (T) { const e = X.events(S).filter(e => e.w >= S.w && e.w - S.w <= 8).sort((a, c) => a.w - c.w)[0]; if (e && X.wish(S, e) === v) tags.push([`${e.name}のリクエスト`, 'good']); else if (e && e.like.includes(T.kind)) tags.push([`${e.name}向き`, 'good']); if (X.fans(S, v)) tags.push([`やりたい ${X.fans(S, v)}人`, '']); if (!afford(v)) tags.push(['お金が足りない', 'warn']); } }
  }
  if (t === 'part' && v === 'hot') name = '好調'; if (TUNES[v] && S.tunes[v] == null) { const i = tags.findIndex(x => x[0] === '新しい学び'); if (i >= 0) tags.splice(i, 1); } tags.sort((a, c) => (a[0] === '新しい学び' || a[0] === '大会の曲') - (c[0] === '新しい学び' || c[0] === '大会の曲'));
  const num = val == null || TUNES[v] && t === 'ens' && S.tunes[v] == null ? '' : r(val), sub = t === 'ind' ? (val == null ? `今は ${SKILLS[low]}` : stat.split(' ')[0]) : t === 'part' ? (v === 'hot' ? PARTS[S.hot] : stat.split(' ')[0]) : v === 'basic' ? 'まとまり' : TUNES[v] && S.tunes[v] == null ? '楽譜 5,000円' : X.learn(S, v).top.map(x => SKILLS[x].slice(0, 2)).join('・') + '↑';
  return { name, note, val, stat, tags, num, sub };
}
const ETCSUB = { marchP: 'マーチングが仕上がる', invite: '新入生が増える', bazaar: 'お金が入る', sponsor: '広告料が入る', ads: 'お客さんが増える', hall: '大会の点が上がる' };
/* 小さなタイル:名前、今の出来(数字とメーター)、ひとこと、目じるし1つ */
const tile = (c, attr, on, off) => `<button type="button" ${attr} aria-pressed="${!!on}" ${off ? 'disabled' : ''}><b>${c.name}</b><em>${c.num ?? ''}</em>${c.val == null ? '' : `<s><i style="width:${Math.max(2, Math.min(100, c.val))}%"></i></s>`}${c.sub || c.tags.length ? `<small>${c.sub || ''}${c.tags.slice(0, 1).map(([x, k]) => `<u class="${k}">${x}</u>`).join('')}</small>` : ''}</button>`;
const QUESTION = { ind: '個人練習は、どれに重点をおきますか', part: 'パート練習は、どれに重点をおきますか', ens: '合奏は、どれに重点をおきますか', etc: '何をしますか' };
const FOCUS = [['ind', '個人を重点的に', '一人一人の力を伸ばす'], ['part', 'パート練習を<wbr>重点的に', 'パートの音をそろえる'], ['ens', '合奏を重点的に', '曲を仕上げる'], ['even', 'まんべんなく', '3つを同じだけ']];
const fxOf = id => { const f = X.flow(S, id); return !f.text ? [] : f.bad ? [[f.k > .8 ? '効果 少しダウン' : `効果${Math.round((1 - f.k) * 10)}割ダウン`, 'warn']] : [[`効果${Math.round((f.k - 1) * 10)}割アップ`, 'good']]; };
function drawPlan() {
  if (step === 'focus') { /* どれを重点的に練習するか */
    $('steps').innerHTML = ['重点', '個人', 'パート', '合奏', '確認'].map((n, i) => `<li class="${i ? '' : 'now'}">${i + 1} ${n}</li>`).join(''); $('planHead').textContent = 'どれを重点的に練習しますか'; $('planLead').hidden = false; $('planLead').innerHTML = '個人・パート・合奏は、毎週3つとも行います。<b>個人→パート→合奏の順</b>に重点を移すと、効果が上がります。';
    $('opts').hidden = false; $('opts').className = 'focus'; $('opts').innerHTML = FOCUS.map(([id, name, sub]) => tile({ name, sub, val: null, tags: fxOf(id) }, `data-f="${id}"`, id === S.lastCmd)).join('');
    for (const k of ['sum', 'split', 'planText', 'risk', 'planGo']) $(k).hidden = true; $('planNo').textContent = '‹ もどる'; return; }
  const [k, o] = job(), P = X.plan(S); if (!afford(P.ens)) P.ens = S.song ? 'song' : 'school'; const D = X.load(S, k), Q = seq(), trio = Q.length === 3, ask = ['ind', 'part', 'ens'].includes(cur), pick = step === 'pick', T = cur === 'etc' ? 'etc' : tab, l = cur === 'etc' ? acts() : trio ? inside[tab]() : [], W = trio ? X.share(S, cur) : [];
  const names = ['重点', ...Q.map(t => ({ ind: '個人', part: 'パート', ens: '合奏', etc: 'すること' }[t])), '確認'], at = pick ? 1 + (cur === 'etc' ? 0 : Q.indexOf(tab)) : names.length - 1;
  $('steps').innerHTML = names.map((n, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${i + 1} ${n}</li>`).join('');
  $('planHead').textContent = pick ? QUESTION[T] : `今週は「${MENU.find(c => c.id === cur).name}」`;
  $('planLead').hidden = !pick || T === 'etc'; $('planLead').innerHTML = pick && T !== 'etc' ? `今週の練習時間の<b>${cur === 'even' ? '3分の1' : Math.round(W[TRIO.findIndex(x => x[0] === tab)] * 10) + '割'}</b>を使います。色つきは、先週と同じもの。` : '';
  $('opts').hidden = !pick; $('opts').className = T; $('opts').innerHTML = pick ? l.map((v, n) => tile(cardOf(T, v), `data-i="${n}"`, cur === 'etc' ? false : v === P[tab], T === 'ens' && !afford(v) || T === 'etc' && costOf(v) > S.money)).join('') : '';
  $('sum').hidden = pick || cur === 'rest'; $('sum').innerHTML = pick || cur === 'rest' ? '' : cur === 'etc' ? (c => `<button type="button" data-t="etc"><i>する<br>こと</i><b>${c.name}</b><em>${c.num ?? ''}</em><q>変える ›</q></button>`)(cardOf('etc', [k, o])) : TRIO.map(([t, n], i) => { const c = cardOf(t, P[t]); return `<button type="button" data-t="${t}" class="${t === cur ? 'main' : ''}"><i>${n}<br>${cur === 'even' ? '同じ' : Math.round(W[i] * 10) + '割'}</i><b>${c.name}</b><em>${c.stat}</em>${c.val == null ? '' : `<s><i style="width:${Math.max(2, Math.min(100, c.val))}%"></i></s>`}<q>変える ›</q></button>`; }).join('');
  $('split').hidden = pick || !ask;
  if (ask && !pick) { const oo = TRIO.filter(x => x[0] !== cur), now = S.lean?.[cur] || 0; $('split').innerHTML = '<b>残りの4割の分け方</b>' + [[-1, `${oo[0][1]}多め`, '3割と1割'], [0, '半分ずつ', '2割と2割'], [1, `${oo[1][1]}多め`, '1割と3割']].map(([v, n, t]) => `<button type="button" data-l="${v}" aria-pressed="${now === v}">${n}<small>${t}</small></button>`).join(''); }
  const y = costOf([k]) + (!['song', 'basic', 'kadai'].includes(P.ens) && S.tunes[P.ens] == null ? 5000 : 0), link = X.flow(S, k), poor = y > 0 && y > S.money, tight = y > 0 && !poor && y > X.free(S);
  $('planText').hidden = pick; $('planText').textContent = pick ? '' : cur === 'rest' ? '練習は短めにして、体と心を休める。疲れが取れて、やる気が戻る。' : cur === 'etc' ? (k === 'proPart' ? `プロに習い、${PARTS[o]}が大きく伸びる。その後4週間、このパートの伸びが2割増える。` : ETC[k][1] + (k === 'proBand' || k === 'hall' ? '' : 'いつもの練習は、少しだけ続ける。')) + (y ? `費用${yen(y)}。` : '') : y ? `新しい楽譜代 ${yen(y)}。` : '';
  $('risk').hidden = pick; $('risk').innerHTML = pick ? '' : `${X.spur(S) ? `<span class="good">合同練習のしげきで、練習の効果が上がっています(あと${X.spur(S)}週)</span><br>` : ''}${tight ? '<span class="alert">定期演奏会や大会のために取っておく分に、食いこみます。</span><br>' : ''}${link.text ? `<span class="${link.bad ? 'alert' : 'good'}">${link.text}</span><br>` : ''}練習量 ${X.amountWord(X.volume(S))} やる気 ${sg(Math.round(D.mood))} 疲れ ${sg(D.tired)} 失敗 ${D.fail}%`;
  $('planGo').hidden = pick; $('planGo').disabled = poor; $('planGo').textContent = poor ? 'お金が足りない' : '今週はこれでいく'; $('planNo').textContent = '‹ もどる';
}
const goto = n => { const Q = seq(); si = n; edit = false; if (n >= Q.length) step = 'ok'; else if (n < 0) return Q.length === 3 ? open('prac') : open(null); else { step = 'pick'; if (cur !== 'etc') tab = Q[n]; } drawPlan(); };
$('cmds').onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; if (b.dataset.c === 'again') open(S.lastCmd, true); else open(b.dataset.c); };
$('opts').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.f) { cur = b.dataset.f; return goto(0); } const i = +b.dataset.i; if (cur === 'etc') act = i; else X.plan(S)[tab] = inside[tab]()[i]; goto(edit ? seq().length : si + 1); };
$('sum').onclick = e => { const b = e.target.closest('button'); if (!b) return; goto(cur === 'etc' ? 0 : seq().indexOf(b.dataset.t)); edit = true; };
$('split').onclick = e => { const b = e.target.closest('button'); if (!b) return; (S.lean ||= {})[cur] = +b.dataset.l; drawPlan(); $('split').querySelector(`[data-l="${b.dataset.l}"]`).focus(); };
/* もどる:1つ前の質問へ。直している途中なら確認へ。最初の質問なら、重点えらびへ */
$('planNo').onclick = () => { if (step === 'focus') return open(null); if (step === 'pick' && edit) goto(seq().length); else goto((step === 'ok' ? seq().length : si) - 1); };
const MODE = (k, o) => k === 'ind' ? [{ pitch: 'sing', listen: 'rest' }[o] || 'solo'] : k === 'ens' || o === 'section' ? ['ensemble'] : ['part', o === 'ens' ? null : o === 'hot' ? S.hot : o];
$('planGo').onclick = async () => {
  if (!cur || busy) return; if (cur !== 'etc') S.lastCmd = cur; const [k, o] = job(), w = S.w, P = { ...X.plan(S) }, W = X.share(S, k), full = W[0] + W[1] + W[2] > .7; open(null); setBusy(true); if (preview) stage();
  if (k.startsWith('pro') && !S.done.pro) { S.done.pro = 1; const b = X.band(S), low = b.indexOf(Math.min(...b)); await talk([[CAST.pro, 'normal', '神崎です。今日はよろしく。\nさっそく、音を聴かせてください。'], [CAST.pro, 'smile', `素直な、いい音ですね。\n次に伸ばすなら、${SKILLS[low]}かな。\nそこがそろうと、ぐっと変わりますよ。`]]); }
  const b0 = X.band(S), t0 = S.tunes[P.ens] || 0;
  let at = 'room'; if (full) for (const [i, [t, n]] of TRIO.entries()) { // 1週間を、個人 → パート → 合奏の順に見せる
    const pro = k === 'proPart' && t === 'part', c = pro ? o : P[t], inHall = k === 'hall', md = inHall ? MODE('ens', P.ens) : MODE(t, c), place = k === 'hall' ? 'civic' : md[0] === 'solo' || md[0] === 'part' ? 'rooms' : 'room'; if (place !== at) { at = place; stage(place, undefined, false, k === 'hall' ? { fill: 0 } : undefined); document.body.classList.remove('away', 'atPark'); } /* ホール練習は、客席が空の市民会館で行う */ V.setMode(...md); /* 個人練習とパート練習は、小さな教室に分かれて行う */ inHall ? practiceSound('ens', P.ens) : practiceSound(t, c); toast(inHall ? `${X.weekName(w)} ${ETC[k][0]}\n${['音出しと響きの確かめ', '舞台の並びとバランス', '本番どおりに通す'][i]}` : `${X.weekName(w)} ${n === '合奏' ? n : n + '練習'}\n${pro ? label([k, o]) : (k === 'proBand' || k === 'hall') && t === 'ens' ? ETC[k][0] : nameOf(t, c)}`, 3000); await wait(1300 + W[i] * 2800);
  } else { V.setMode('rest'); if (k !== 'rest') practiceSound('ind', 'listen'); toast(`${X.weekName(w)} ${k === 'rest' ? '休み' : label([k, o])}`, 1500 / speed); await wait(2200); }
  if (at !== 'room') { stage(); V.setMode('idle'); }
  const pw0 = X.power(S); for (let x = 0; x < 5; x++) (S.mile ||= [])[x] = Math.max(S.mile[x] ?? 0, Math.floor(b0[x] / 10));
  const u0 = S.unity, p0 = S.piece, s0 = S.set || 0, m0 = S.march?.prep || 0, r = X.practice(S, k, o), b1 = X.band(S);
  /* 伸びた力のメーター:練習の前(こい色)と、今回伸びたぶん(明るい色)を並べて見せる */
  const rows = SKILLS.map((n, i) => [n, b0[i], b1[i]]).concat([['まとまり', u0, S.unity], ['自由曲', p0, S.piece], ...(X.kadai(S) ? [['課題曲', s0, S.set || 0]] : []), ...(TUNES[P.ens] ? [[TUNES[P.ens].name, t0 || 0, S.tunes[P.ens] || 0]] : []), ...(S.march ? [['マーチング', m0, S.march.prep]] : [])]).filter((x, i) => i < 5 || x[2] - x[1] >= .15); growMeter(rows);
  const air = r.idle >= Math.max(2, S.members.length / 6) ? `${r.idle}人は、練習に身が入っていないようだ` : r.eager >= Math.max(2, S.members.length / 5) ? `やる気の高い${r.eager}人は、残って自主練もした` : '';
  toast([r.bad ? '疲れで集中が切れ、効果は半分だった' : '', ...r.notes, air].filter(Boolean).join('\n') || (rows.some(x => x[2] - x[1] >= .15) ? '' : 'ひと息ついた'), 3200 / speed); status(); { const up = X.power(S) - pw0; if (up >= .5 && !r.bad) { gainPop(up); A.chime(up > S.members.length * 1.2 ? 4 : up > S.members.length * .6 ? 3 : 2); } } { /* メーターは、速さの設定に関係なく、最後の1本が伸びきるまで見せる。タップすると、すぐ全部が伸びきってから進む */
    const n = rows.filter(x => x[2] - x[1] >= .15).length, g = $('grown'), real = ms => new Promise(r => setTimeout(r, ms)); let tapped = false;
    const tap = new Promise(r => { const f = () => { tapped = true; removeEventListener('pointerdown', f, true); r(); }; addEventListener('pointerdown', f, true); setTimeout(() => removeEventListener('pointerdown', f, true), 9000); });
    await Promise.race([real((n ? (n - 1) * 220 + 1450 : 0) + Math.max(r.notes.length || r.bad || air ? 2200 : 1300, 900) / speed), tap]);
    if (tapped && n) { g.classList.add('all'); g.querySelectorAll('u').forEach(u => { u.style.transition = 'none'; void u.offsetWidth; }); g.querySelectorAll('.up em').forEach(m => m.textContent = Math.round(+m.dataset.b)); await real(900); } g.classList.remove('on', 'all'); } A.stop(.7); V.setMode('idle');
  { const b1 = X.band(S), x = [0, 1, 2, 3, 4].find(x => Math.floor(b1[x] / 10) > S.mile[x] && b1[x] >= 30); if (x != null) { const lv = Math.floor(b1[x] / 10); S.mile[x] = lv; V.setMode('joy'); celebrate(1); toast(`部の${SKILLS[x]}が ${lv * 10} をこえた!\n${['音が、まとまってきた', '聴いていて、心地よい音になった', '地区では、目立つ音だ', '県でも通用する音だ', '支部大会の響きだ', '全国の舞台の音だ', '語りつがれる響きだ'][lv - 3]}`, 3200); await wait(2600); V.setMode('idle'); } }
  await feats(); await memo(k); await seeMe(k);
  await weekend(); await endOfWeek(); await begin();
};
// できるようになったこと:5つの力が節目をこえるたび、その部員の記録に残る
const STEP = [25, 40, 55, 70, 85], FEAT = [
  ['まっすぐな音を8拍のばせるようになった', '音の出だしがきれいになった', '小さい音でも芯のある音が出せるようになった', 'ホールの後ろまで届く音になった', '聴いた人がふり向く音色になった'],
  ['メトロノームに合わせて吹けるようになった', '裏拍を感じて吹けるようになった', '速い曲でも走らなくなった', 'まわりのテンポを引っぱれるようになった', 'どんなリズムも体で感じられるようになった'],
  ['自分の音が高いか低いか分かるようになった', 'となりの人と音を合わせられるようになった', '和音の中で自分の音を直せるようになった', 'どの音域でも音程が安定した', 'パートの音程の柱になった'],
  ['基本の音階を1つ通せるようになった', '苦手だった指回しを通せるようになった', '全部の調の音階を吹けるようになった', '速い所でも転ばなくなった', '難しいソロを任せられるようになった'],
  ['強弱をつけて吹けるようになった', 'フレーズを歌うように吹けるようになった', '曲の気持ちを音に乗せられるようになった', '聴く人の心を動かす演奏ができるようになった', '自分だけの歌い方を見つけた']];
const stepOf = v => STEP.filter(x => v >= x).length;
function grown() { for (const m of S.members) { m.first ??= Math.round(X.skill(m)); m.lv ??= m.sk.map(stepOf); m.feats ||= []; } }
async function feats() {
  grown(); const got = [];
  for (const m of S.members) m.sk.forEach((v, k) => { const l = stepOf(v); if (l > m.lv[k]) { m.lv[k] = l; const t = 'pk'.includes(m.inst) ? FEAT[k][l - 1].replace(/吹け/g, '演奏でき').replace('まっすぐな音を8拍のばせる', '粒のそろった音を出せる') : FEAT[k][l - 1]; m.feats.push([S.y, S.w, t]); got.push([m, t, k]); } });
  if (!got.length) return; const [m, t, k] = got[(S.y * 48 + S.w) % got.length], me = person(m);
  V.spot(me); const ok = await praiseCard(`${mention(m)}が\n${t}${got.length > 1 ? `\n(ほかに${got.length - 1}つの「できた」)` : ''}`); V.spot(null);
  if (ok) { V.cheer(m.id); A.chime(3); X.praise(S, m.id, k); const l = PRAISED[m.trait] || PRAISED.calm; toast(`${m.name}「${l[(S.y * 48 + S.w + m.id) % l.length]}」\nすかさずほめた。しばらく、よく伸びる`, 2600); status(); await wait(1700); }
}
/* できた瞬間を見のがさずにほめると、効き目がある。少しの間だけ押せる */
const PRAISED = { hard: ['まだまだです。もっと練習します!', '次は、もう一つ上をめざします!', '先生に言われると、力がわきます!'], stage: ['本番でも、今の音を出してみせます!', '早く舞台で吹きたいです!', 'お客さんにも聴かせたいです!'], shy: ['……ありがとうございます。うれしいです。', '見ていてくれたんですね……!', 'わたしでも、できるんですね。'], mood: ['やったー! もう一回聴いてください!', '今日は、いい日です!', 'えへへ、ほめられちゃった!'], rival: ['当然です。……でも、うれしいです。', '次は、だれよりも先にできるようになります。', 'まだ、上がいますから。'], calm: ['こつこつ続けて、よかったです。', '明日も、同じようにやってみます。', 'ありがとうございます。落ち着いてできました。'] };
function praiseCard(text) { return new Promise(res => { const c = $('praise'), ms = 3400 / Math.min(speed, 1.5); $('praiseText').textContent = text; c.hidden = false; c.style.setProperty('--ms', ms + 'ms'); c.classList.remove('run'); void c.offsetWidth; c.classList.add('run'); const end = v => { clearTimeout(t); c.hidden = true; $('praiseGo').onclick = null; res(v); }, t = setTimeout(() => end(false), ms); $('praiseGo').onclick = () => { A.tap?.(); end(true); }; }); }
const MENU_N = { tone: 'ロングトーン', own: '苦手の克服', rhythm: 'リズム', scale: '音階と指', pitch: '音程', listen: '聴く', part: '友だちと合わせる', ens: '曲の練習', basic: 'みんなで基礎', rest: 'おわりに', pro: 'レッスンの準備' };
function todayMenu(have) {
  const now = S.y * 48 + S.w, pick = cs => { const l = MEMOS.filter(n => cs.includes(n.c) && have.includes(n.id)); return l.length ? l[now % l.length] : null; };
  const l = [pick(['tone', 'own']), pick(['rhythm', 'scale']), pick(['pitch', 'listen']), pick(['part', 'ens', 'basic']), pick(['rest', 'pro'])].filter(Boolean).slice(0, 4); if (l.length < 3) return `<h3>今日の練習メニュー</h3><p>コツが3つ以上、いろいろな種類で集まると、ここに30分の練習メニューができます。</p>`;
  const min = l.length === 4 ? [8, 8, 7, 7] : [10, 10, 10];
  return `<h3>今日の練習メニュー(30分)</h3><p>集めたコツから、今週のおすすめを組みました。週が変わると入れかわります。自分の楽器でためしてみてください。</p>${list(l.map((n, i) => [`<b>${MENU_N[n.c]}</b> ${n.t}<br><small>${n.text}</small>`, `${min[i]}分`]))}`;
}
// 練習ノート:練習のあと、部員の気づきが少しずつ集まる
const MEMOS = Object.entries(MEMO).flatMap(([c, l]) => l.map((n, i) => ({ id: c + i, c, t: n[0], text: n[1], say: n[2] })));
/* 「練習を見てください」:部員が見てほしい練習を持ってくる。コツが分かるミニゲームで、出来がよいほど伸びる */
const row = (beat, step, keys, labels, midi) => keys.map((k, i) => [beat + step * i, k, labels[i], midi[i]]);
const DRILLS = {
  long: { name: 'ロングトーン', say: '吸うのは1拍前。\n出だしと終わりをそろえて、\nまっすぐのばすの。', tip: '<b>コツ</b> 吸うのは1拍前。出だしと終わりをそろえ、まっすぐのばす。', how: '線が「はじめ」に来たら押し、押したまま「おわり」でぴったり離す', hold: 1, keys: ['息を入れる(押したまま)'], bpm: 76, seq: [[4, 0, 'はじめ', 65], [12, 0, 'おわり', 65]] },
  scale: { name: '音階', say: '速さより、粒をそろえること。\nメトロノームと\n友だちになろう。', tip: '<b>コツ</b> 速さより、粒をそろえる。メトロノームをよく聴く。', how: '印に合わせて、同じ間かくで押す', keys: ['音を出す'], bpm: 96, seq: row(4, 1, [0, 0, 0, 0, 0, 0, 0, 0], ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ', 'ド'], [60, 62, 64, 65, 67, 69, 71, 72]) },
  arp: { name: 'アルペジオ', say: '音がとぶ前に、\n次の音を頭の中で歌うの。\n鳴らしてから探さない。', tip: '<b>コツ</b> 音がとぶ前に、次の音を頭の中で歌っておく。', how: '印に書いてある音のボタンを、線が来たときに押す', keys: ['ド', 'ミ', 'ソ'], bpm: 72, seq: row(4, 1, [0, 1, 2, 0, 2, 1, 0], ['ド', 'ミ', 'ソ', 'ド', 'ソ', 'ミ', 'ド'], [60, 64, 67, 72, 67, 64, 60]) },
  slur: { name: 'リップスラー', say: 'くちびるで押さえつけない。\n息のスピードで、\n音を変えるの。', tip: '<b>コツ</b> くちびるで押さえつけない。息のスピードで音を変える。', how: '上がる音は「息を速く」、下がる音は「息をゆるめる」を押す', keys: ['↓ 息をゆるめる', '↑ 息を速く'], bpm: 72, seq: row(4, 1, [0, 1, 1, 0, 0, 1, 1, 0, 0], ['・', '↑', '↑', '↓', '↓', '↑', '↑', '↓', '↓'], [58, 65, 70, 65, 58, 65, 70, 65, 58]) },
  etude: { name: 'エチュード', say: 'できない所だけを取り出して、\nできる速さから、\n少しずつ上げていくの。', tip: '<b>コツ</b> できない所だけを取り出し、できる速さから少しずつ上げる。', how: '印に合わせて押す。細かい所に気をつける', keys: ['音を出す'], bpm: 132, pre: ['むずかしい2小節があるね。\nどう練習する?', [['通して、いつもの速さで何度も', { bpm: 132 }], ['できない所だけ、半分の速さで', { bpm: 66 }]]], seq: [4, 4.5, 5, 5.5, 6, 7, 7.5, 8, 8.5, 9].map((t, i) => [t, 0, '', [62, 65, 69, 65, 67, 70, 69, 67, 64, 62][i]]) },
  piece: { name: '曲のフレーズ', say: 'フレーズの山を決めて、\nそこへ向かって\n息を使うの。', tip: '<b>コツ</b> フレーズの山を決めて、そこへ向かって息を使う。', how: '印に合わせて押す。いちばん高い音が山', keys: ['音を出す'], bpm: 84, pre: ['このフレーズの山は、\nどこに置く?', [['出だしをいちばん大きく', { down: 1 }], ['いちばん高い音に向かってふくらませる', {}], ['最後の音をいちばん大きく', { down: 1 }]]], seq: row(4, 1, [0, 0, 0, 0, 0, 0, 0], ['', '', '', '', '山', '', ''], [60, 62, 64, 67, 72, 69, 67]) },
  stroke: { name: '基礎打ち(一つ打ち)', drum: 1, say: '左右のスティックを、\n同じ高さから。\n音の大きさと音色をそろえるの。', tip: '<b>コツ</b> 左右のスティックを同じ高さから。音の大きさと音色をそろえる。', how: '右、左、右、左……と、印に合わせて交互にたたく', keys: ['左', '右'], bpm: 100, seq: row(4, 1, [1, 0, 1, 0, 1, 0, 1, 0], [...'右左右左右左右左'], []) },
  para: { name: 'パラディドル', drum: 1, say: '手順を声に出して覚えるの。\n「右左右右、左右左左」。\nゆっくり、同じ音でね。', tip: '<b>コツ</b> 手順を声に出して覚える。「右左右右、左右左左」。ゆっくり、同じ音で。', how: '印に書いてある手で、線が来たときにたたく', keys: ['左', '右'], bpm: 84, seq: row(4, 1, [1, 0, 1, 1, 0, 1, 0, 0], [...'右左右右左右左左'], []) },
};
const drillFor = (m, k) => m.inst === 'p' ? ['stroke', 'stroke', 'para', 'para', 'piece'][k] : ['long', 'scale', 'arp', 'thbeu'.includes(m.inst) ? 'slur' : 'etude', 'piece'][k];
/* 線が左から右へ動く。印の所でボタンを押す(ロングトーンは押し続ける)。戻り値は当たった割合。おまかせは null */
function drill(D, bpm) {
  if (V.still) return Promise.resolve(null);
  return new Promise(done => {
    const el = $('drill'), B = 60000 / bpm, n = D.seq.length, total = D.seq.at(-1)[0] + 1, pos = t => Math.max(0, (t - 2.5) / (total - 2.5) * 100) + '%', tol = 150, st = Array(n).fill(0), at = i => t0 + D.seq[i][0] * B, t0 = performance.now() + 500; let raf, over = false, stray = 0, lastBeat = -1, off = null;
    $('drillName').textContent = D.name; $('drillTip').innerHTML = `${D.tip}<br>${D.how}`; $('drillSay').textContent = '4つ数えてから始まります';
    $('drillTrack').querySelectorAll('b,u').forEach(x => x.remove()); for (let b = 3; b <= total; b++) { const u = document.createElement('u'); u.style.left = pos(b); $('drillTrack').append(u); }
    const lo = Math.min(...D.seq.map(x => x[3] || 0)), hi = Math.max(...D.seq.map(x => x[3] || 0)), marks = D.seq.map(([t, , l, m]) => { const b = document.createElement('b'); b.textContent = l; b.style.left = pos(t); if (hi > lo && !D.hold) b.style.top = 20 - (m - lo) / (hi - lo) * 18 + 'px'; $('drillTrack').append(b); return b; });
    Object.assign($('drillBar').style, D.hold ? { left: pos(D.seq[0][0]), width: (D.seq[1][0] - D.seq[0][0]) / (total - 2.5) * 100 + '%', display: '' } : { display: 'none' });
    $('drillKeys').innerHTML = D.keys.map((k, i) => `<button type="button" data-k="${i}">${k}</button>`).join(''); el.hidden = false;
    const mark = (i, ok) => { st[i] = ok ? 1 : -1; marks[i].className = ok ? 'ok' : 'ng'; }, near = now => { let best = -1; st.forEach((v, i) => { if (!v && (best < 0 || Math.abs(now - at(i)) < Math.abs(now - at(best)))) best = i; }); return best; };
    const end = v => { if (over) return; over = true; cancelAnimationFrame(raf); off?.(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); const r = v === null ? null : Math.max(0, st.filter(x => x > 0).length / n - stray * .06); $('drillSay').textContent = r === null ? 'おまかせ' : r >= .85 ? 'ぴったり!' : r >= .5 ? 'いい感じ!' : 'もう一歩……'; if (r >= .85) A.chime?.(); setTimeout(() => { el.hidden = true; done(r); }, 900); };
    const down = k => { if (over) return; const now = performance.now(), i = D.hold ? 0 : near(now); $('drillKeys').children[k]?.classList.add('on'); if (D.hold) { if (st[0]) return; off = A.blip(D.seq[0][3], 0); return mark(0, Math.abs(now - at(0)) <= tol); }
      if (D.drum) A.blip(k ? .9 : .75, 0, 'snare'); else A.blip(i >= 0 ? D.seq[i][3] : 60, .28); if (i < 0 || Math.abs(now - at(i)) > tol) { stray++; return; } mark(i, D.seq[i][1] === k); };
    const up = k => { $('drillKeys').children[k]?.classList.remove('on'); if (over || !D.hold || !st[0] || st[1]) return; off?.(); off = null; mark(1, Math.abs(performance.now() - at(1)) <= tol * 1.4); };
    const key = e => e.repeat ? -1 : D.keys.length === 1 ? [' ', 'Enter', 'f', 'j'].includes(e.key) ? 0 : -1 : ({ f: 0, ArrowLeft: 0, 1: 0, j: D.keys.length - 1, ArrowRight: D.keys.length - 1, 2: 1, 3: 2, ArrowUp: 1, ArrowDown: 0 }[e.key] ?? -1);
    const kd = e => { const k = key(e); if (k >= 0 && k < D.keys.length) { e.preventDefault(); down(k); } }, ku = e => { const k = key({ ...e, key: e.key, repeat: false }); if (k >= 0) up(k); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
    $('drillKeys').onpointerdown = e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); b.setPointerCapture?.(e.pointerId); down(+b.dataset.k); } }; $('drillKeys').onpointerup = $('drillKeys').onpointercancel = e => { const b = e.target.closest('button'); if (b) up(+b.dataset.k); };
    $('drillAuto').onclick = () => end(null);
    const tick = now => { const x = (now - t0) / B, beat = Math.floor(x); $('drillDot').style.left = pos(x);
      if (beat !== lastBeat && beat >= 0) { lastBeat = beat; A.blip(beat % 4 ? .35 : .6, 0, 'hat'); if (beat < 4) $('drillSay').textContent = String(beat + 1); else if (beat === 4) $('drillSay').textContent = ''; $('drillDot').classList.toggle('beat', true); setTimeout(() => $('drillDot').classList.remove('beat'), 120); }
      st.forEach((v, i) => { if (!v && now > at(i) + tol * 1.5 && !(D.hold && i === 1 && st[0] > 0 && off)) mark(i, false); }); if (D.hold && off && now > at(1) + tol * 2) { off(); off = null; mark(1, false); }
      if (x > total || st.every(v => v) && now > at(n - 1) + 350) return end(1); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  });
}
async function seeMe(k, force) {
  const now = S.y * 48 + S.w; if (!force && (demo || !['ind', 'part', 'ens', 'even'].includes(k) || now - (S.seeAt ?? -9) < 5 || Math.random() > .3)) return;
  const fits = m => typeof force !== 'string' || (DRILLS[force].drum ? m.inst === 'p' : force === 'slur' ? 'thbeu'.includes(m.inst) : force === 'piece' || m.inst !== 'p'), M = X.active(S).filter(m => (force || m.mood >= 35) && fits(m)), m = M[Math.random() * M.length | 0]; if (!m) return; S.seeAt = now;
  const sk = [0, 1, 2, 3, 4].sort((a, b) => m.sk[a] - m.sk[b])[Math.random() * 2 | 0], id = typeof force === 'string' ? force : drillFor(m, sk), D = DRILLS[id], me = person(m); let opt = {};
  V.setMode('part', m.inst);
  await talk([[me, 'serious', [`先生、お時間ありますか?\n${D.name}を、見てください!\n${SKILLS[sk]}が、うまくいかなくて……。`, `先生、ちょっといいですか。\n${D.name}で、行きづまっていて……。\n${SKILLS[sk]}を、見てほしいんです。`, `先生! ${D.name}、\n昨日からずっとやっているんですが、\n${SKILLS[sk]}がうまくいきません。`, `あの、先生……。\n${D.name}を、聴いてもらえますか?\n${SKILLS[sk]}に、自信がなくて。`][now % 4]], [SENSEI, 'smile', `もちろん。コツはね……\n${D.say}`],
    ...(D.pre ? [[SENSEI, 'normal', D.pre[0], D.pre[1].map(([t, o]) => ({ t, do: async () => { opt = o; } }))]] : []), [SENSEI, 'normal', 'じゃあ、一緒にやってみよう。\nわたしの合図に合わせてね。']]);
  V.spot(me); const r = await drill(D, opt.bpm || D.bpm); V.spot(null); let g = r === null ? 1 : r >= .85 ? 2 : r >= .5 ? 1 : 0; if (opt.down && g) g--;
  const d = X.watch(S, m.id, sk, [.6, 1, 1.4][g]); A.stop(.5); V.setMode('idle');
  const note = id === 'etude' ? (opt.bpm < 100 ? 'ゆっくりなら、ちゃんと指が回りました。\n' : g < 2 ? '速いままだと、同じ所でつまずきますね……。\n次は、ゆっくりからやってみます。\n' : '') : opt.down ? '山が高い音とずれると、\n歌いにくいですね……。\n' : '';
  await talk([[me, g ? 'smile' : 'normal', `${note}${g === 2 ? 'あっ、今の感じですね!\n先生、ありがとうございました!' : g ? '少し、分かってきた気がします。\n明日もやってみます!' : 'むずかしい……。\nでも、コツは覚えました。'}`]]);
  toast(`${m.name}の${SKILLS[sk]} +${d.toFixed(1)}${g === 2 ? '\n自分で練習できる部員が育っていく(部の文化が上がった)' : ''}`, 2600); status(); await wait(1400);
}
async function memo(k) {
  if (demo) return; const P = X.plan(S), now = S.y * 48 + S.w, have = S.memo ||= []; if (now - (S.memoAt ?? -9) < (have.length < 6 ? 2 : 4)) return;
  const cs = k === 'rest' ? ['rest'] : k.startsWith('pro') ? ['pro', 'ens'] : k === 'ind' ? [P.ind] : k === 'part' ? ['part'] : k === 'ens' || k === 'hall' ? [P.ens === 'basic' ? 'basic' : 'ens'] : k === 'even' ? [[P.ind, 'part', 'ens'][now % 3]] : [];
  const n = MEMOS.find(x => cs.includes(x.c) && !have.includes(x.id)); if (!n) return;
  const M = X.active(S), m = M[(now * 7 + have.length * 3) % M.length]; if (!m || m.mood < 35) return;
  have.push(n.id); S.memoAt = now; await talk([[person(m), 'smile', `先生、聞いてください!\n${n.say}`]]); toast(`練習ノートに書いた(${have.length}/${MEMOS.length})\n「${n.t}」`, 2600); await wait(1500);
}
function memoBook() { const have = S.memo || []; info('練習ノート', `<p>部員たちの気づきを書きとめたノートです。<b>本当の練習でも使えるコツ</b>なので、自分の楽器でもためしてみてください。</p><p class="big">${have.length} / ${MEMOS.length}</p>${todayMenu(have)}<h3>集めたコツ</h3>${have.length ? MEMOS.filter(n => have.includes(n.id)).map(n => `<p><b>${n.t}</b><br>${n.text}</p>`).join('') : '<p>まだ何も書かれていません。練習を重ねると、少しずつ増えていきます。</p>'}${have.length < MEMOS.length ? '<p><small>いろいろな練習をすると、新しい気づきが見つかります。</small></p>' : '<p><b>ノートが全部うまりました。</b></p>'}`); }

// ---- 行事と大会 ----
const tuneList = () => Object.entries(S.tunes);
// 本番の合図:丸が帯に入った時に押す。p(0〜100)が高いほど帯が広く、ゆっくり動く。返り値は hit near miss
function cue(name, p) {
  const n = cueN++, roll = () => X.roll(S, 'cue' + n) * 100 < p ? 'hit' : 'miss'; if (V.still) return Promise.resolve(roll());
  if (!demo) { const id = `${S.seed}/${S.y}/${S.w}/${n}`; let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY + '-cue')) || []; } catch {} if (seen.includes(id)) { toast('やり直した週なので、\n合図は「おまかせ」になる', 2000 / speed); return wait(1200).then(roll); } try { localStorage.setItem(KEY + '-cue', JSON.stringify([...seen.filter(x => x.startsWith(`${S.seed}/${S.y}/${S.w}/`)), id])); } catch {} } // 読みこみ直しての取り直しを防ぐ
  return new Promise(r => {
    /* 合図のミニゲーム:玉が左から右へ1度だけ流れる。黄色い拍のところで、順にタップする。最後の拍が「合図」。
       場面で形が変わる:ソロは2拍で速い / 静かな入りは3拍で、だんだんせまくなる / 山場は4拍で、玉がだんだん遅くなる(リタルダンド)。
       部の状態(成功率 p)が良いほど、拍が広く、玉がゆっくりになる。全部ぴったりなら「かんぺき」で、点が少し多い */
    const el = $('cue'), track = $('cueTrack'), kind = /ソロ/.test(name) ? 'solo' : /静か/.test(name) ? 'soft' : /山場|テンポ/.test(name) ? 'rit' : 'plain';
    const pos = { solo: [38, 82], soft: [24, 54, 84], rit: [16, 40, 63, 86], plain: [26, 56, 86] }[kind], w0 = 6 + p * .13, ws = pos.map((_, k) => kind === 'soft' ? w0 * (1.25 - k * .3) : k === pos.length - 1 ? w0 * .9 : w0);
    const T = (kind === 'solo' ? 1500 : kind === 'rit' ? 3400 : 2600) * (.8 + p / 250) / Math.min(1.6, speed), ease = u => kind === 'rit' ? 1 - (1 - u) ** 1.7 : u, lead = 900 / Math.min(1.6, speed);
    track.querySelectorAll('.cz').forEach(e => e.remove()); $('cueZone').hidden = true; const zs = pos.map((x, k) => { const z = document.createElement('i'); z.className = 'cz' + (k === pos.length - 1 ? ' last' : ''); z.style.cssText = `left:${x - ws[k] / 2}%;width:${ws[k]}%`; track.insertBefore(z, $('cueDot')); return z; });
    $('cueName').textContent = name; $('cueSay').textContent = { solo: '息を合わせて、2回', soft: 'だんだん、そっと。3回', rit: 'だんだん、ゆっくり。4回', plain: '拍に合わせて、3回' }[kind]; $('cueDot').style.left = '0%'; el.hidden = false; $('cueTap').textContent = 'タップ!';
    let raf, x = 0, k = 0, over = false, good = 0, just = 0; const t0 = performance.now() + lead;
    const done = v => { if (over) return; over = true; cancelAnimationFrame(raf); cue.great = v === 'great'; $('cueSay').textContent = { great: 'かんぺき!', hit: 'ぴったり!', near: 'おしい!', miss: 'ずれた……' }[v]; if (v === 'great') A.chime?.(4); else if (v === 'hit') A.chime?.(2); setTimeout(() => { el.hidden = true; $('cueTap').textContent = 'ここで合図!'; r(v === 'great' ? 'hit' : v); }, 850 / speed); };
    const end = () => done(good === pos.length ? (just === pos.length ? 'great' : 'hit') : good >= pos.length - 1 ? 'near' : 'miss');
    const mark = ok => { zs[k].classList.add(ok ? 'ok' : 'ng'); if (ok) A.chime?.(1); k++; if (k >= pos.length) setTimeout(end, 120); };
    const tick = now => { const u = (now - t0) / T; x = u < 0 ? 0 : ease(Math.min(1, u)) * 100; $('cueDot').style.left = x + '%'; while (k < pos.length && x > pos[k] + ws[k] / 2 + 1.5) mark(false); if (over) return; if (u >= 1) return end(); raf = requestAnimationFrame(tick); };
    $('cueTap').onclick = () => { if (over || k >= pos.length || performance.now() < t0) return; const d = Math.abs(x - pos[k]); if (d <= ws[k] / 2) { good++; if (d <= ws[k] / 4) just++; mark(true); } else if (d < ws[k] / 2 + 9) mark(false); /* 遠すぎるタップは数えない */ };
    $('cueAuto').onclick = () => done(roll()); raf = requestAnimationFrame(tick); $('cueTap').focus({ preventScroll: true });
  });
}
let cueN = 0; const lim = v => Math.round(Math.max(15, Math.min(92, v))), cueGain = { hit: 3, near: 1, miss: -2 };
async function perform(where, id, finish, max = 8, hall, ask) { const grand = max >= 14; stage(where, X.active(S), false, hall); let got = 0; if (ask) { V.setMode('rest'); got = cueGain[await cue(ask, lim(30 + finish * .45 + S.unity * .25))]; } V.setMode('ensemble'); await show(fitSec(sound(id, where, finish, undefined, 1, grand), max)); A.stop(grand ? 1.4 : .6); return got; }
// ホールでは、途中で舞台の奥から客席を見せる
async function show(sec) { const t = V.hall() && sec >= 5 ? [['house', .45], ['front', .78]].map(([s, k]) => setTimeout(() => V.setShot(s), sec * k * 1000 / speed)) : []; if (V.hall() && sec >= 6 && (shineNow > .74 || shineNow < .3)) t.push(setTimeout(() => toast(shineNow > .74 ? ['客席が、息をのんでいる', '会場じゅうが、音に引きこまれている', '音が、ホールいっぱいに広がっていく'][S.w % 3] : '音が、少しばらついている', 2200), sec * 300 / speed)); await listen(sec); t.forEach(clearTimeout); }
/* 総合力が伸びた分を、数字でぽんと出す */
function growMeter(rows) {
  const e = $('grown'), any = rows.some(x => x[2] - x[1] >= .15); if (!any) return e.classList.remove('on');
  /* 1本ずつ順に、黄色いぶんが伸びて、数字が上がっていく */
  let n = 0; e.innerHTML = `<h4>今週、伸びた力</h4>` + rows.map(([name, a, b]) => { const d = b - a, up = d >= .15, at = up ? n++ * .22 : 0; return `<div class="gr ${up ? 'up' : 'flat'}" style="--d:${at}s"><span>${name}</span><i><b style="width:${Math.min(a, b)}%"></b><u style="left:${Math.min(a, b)}%" data-w="${Math.max(0, d)}"></u></i><em data-a="${a}" data-b="${b}" data-at="${at}">${up ? Math.round(a) : d <= -.15 ? d.toFixed(1) : '―'}</em><strong>${up ? '+' + (d < 10 ? d.toFixed(1) : Math.round(d)) : ''}</strong></div>`; }).join('');
  e.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => e.querySelectorAll('u').forEach(u => u.style.width = Math.max(+u.dataset.w, +u.dataset.w >= .15 ? 3 : 0) + '%')));
  const t0 = performance.now(), ems = [...e.querySelectorAll('.up em')], tick = t => { let busy = false; for (const m of ems) { const k = Math.min(1, Math.max(0, (t - t0) / 1000 - +m.dataset.at - .15) / .9), a = +m.dataset.a, b = +m.dataset.b; m.textContent = Math.round(a + (b - a) * k); if (k < 1) busy = true; } if (busy && e.classList.contains('on') && !e.classList.contains('all')) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
function gainPop(v) { const e = document.createElement('b'); e.className = 'gain'; e.textContent = `+${v < 10 ? v.toFixed(1) : Math.round(v)}`; $('powerCell').append(e); setTimeout(() => e.remove(), 1700); }
/* 結果発表の式:演奏順に1校ずつ賞が読み上げられ、わたしたちの番でドラムロール。続けて代表校が1校ずつ呼ばれる。ボタンを押せば、いつでも先へ進める */
/* 発表の演出:全部が出そろうまで、ボタンは次へ進まない。とちゅうで押すと、残りをすぐ全部出す。出そろってから押すと次へ */
function reveal(steps) {
  const btn = $('sheetBtns').querySelector('button'), label = btn.innerHTML, ids = []; let left = steps.length, over = false;
  const end = () => { if (over) return; over = true; btn.innerHTML = label; btn.classList.remove('waiting'); $('sheetBtns').removeEventListener('click', guard, true); };
  const guard = e => { if (over) return; e.stopPropagation(); e.preventDefault(); ids.forEach(clearTimeout); steps.forEach(x => { if (!x.ran) { x.ran = true; x.f(true); } }); end(); };
  btn.textContent = '発表中…(押すと、すぐ全部見る)'; btn.classList.add('waiting'); $('sheetBtns').addEventListener('click', guard, true);
  for (const x of steps) ids.push(setTimeout(() => { if (x.ran || !btn.isConnected) return; x.ran = true; x.f(false); if (!--left) end(); }, x.t));
}
async function ceremony(c, i, J, sc, lastStage) {
  const h = n => [...n].reduce((a, ch) => (a * 31 + ch.charCodeAt(0) + S.y * 7 + i) % 9973, 7), order = [...J.all].sort((a, b) => h(a.name) - h(b.name)), word = m => m === '金賞' ? 'ゴールド金賞' : m, T = 1050 / Math.max(1, speed), gold = J.me.medal === '金賞'; let done = false;
  const cheer1 = () => { if (done) return; done = true; celebrate(!gold ? 0 : i === 3 ? 3 : 1); if (gold) V.setMode('joy'); };
  V.setMode('rest'); if (V.hall()) V.setShot('front');
  await sheet(`<h2>${c.name} 表彰式</h2><img class="wide" src="art/ev_announce.webp" alt=""><p>すべての学校の演奏が終わりました。客席で、発表を待ちます。</p>`, [{ t: '発表を聞く', v: 1, go: 1 }]);
  await talk([[L(), 'serious', ['先生……。\n心臓の音が、聞こえそうです。', '手を、にぎっていてもいいですか。\nみんなで、聞きたいんです。', 'どんな結果でも、\n今日の演奏は、わたしたちの音でした。'][(S.y + i) % 3]], [SENSEI, 'serious', '(「ただいまより、審査結果を発表いたします」\n会場が、しんと静まった)'], [SENSEI, 'serious', '(金賞は「ゴールド金賞」と呼ばれる。\n最初の一文字で、すべてが決まるわ)']]);
  await sheet(`<h2>${c.name} 審査結果</h2><p>演奏順に、発表されます。</p><ul class="ann">${order.map((x, k) => `<li class="${x.me ? 'me' : ''}" style="visibility:hidden"><span>${k + 1}番 ${x.name}</span><b class="${medalClass(x.medal)}">${x.me ? '……' : word(x.medal)}</b></li>`).join('')}</ul><p id="annEnd" style="visibility:hidden">${sc.score.toFixed(1)}点。${gold ? '客席から、悲鳴のような歓声が上がりました。' : J.me.medal === '銀賞' ? '静かな拍手が、わたしたちを包みました。' : 'くちびるをかんで、前を向きました。'}</p>`, [{ t: lastStage ? '全体の結果を見る' : '代表校の発表を聞く', v: 1, go: 1 }], () => {
    const box = $('sheetBody').querySelector('.ann'), rows = [...box.children]; let t = 500 / Math.max(1, speed);
    const st = []; rows.forEach((li, k) => { const x = order[k]; if (x.me) { st.push({ t, f: q => { li.style.visibility = 'visible'; if (!q) { li.scrollIntoView({ block: 'nearest' }); A.roll(1.7); } } }); t += 1900; st.push({ t, f: () => { const b = li.querySelector('b'); b.textContent = word(x.medal); b.classList.add('pop'); li.classList.add('hit'); li.scrollIntoView({ block: 'nearest' }); $('annEnd').style.visibility = 'visible'; cheer1(); } }); t += T * 1.6; } else { st.push({ t, f: q => { li.style.visibility = 'visible'; if (!q) { li.scrollIntoView({ block: 'nearest' }); if (x.medal === '金賞') A.chime(1); } } }); t += T; } });
    reveal(st);
  });
  cheer1();
  if (!lastStage) { const go = order.filter(x => x.go && !x.me), mine = J.me.go, n = go.length + (mine ? 1 : 0), top = i === 2 && S.div === 'open'; let fired = false; const cheer2 = () => { if (fired) return; fired = true; if (mine) { celebrate(top ? 3 : 2); V.setMode('joy'); } else V.setMode('idle'); };
    V.setMode('rest'); await talk([[SENSEI, 'serious', `(「続きまして、${X.contests(S)[i + 1].name}への\n代表校を発表いたします」\n代表は、${n}校……)`], ...(gold ? [[L(), 'serious', '金賞の中から、選ばれるんですよね……。\nお願い……!']] : [[L(), 'sad', '……代表は、金賞の学校からです。\nでも、最後まで聞きましょう。']])]);
    await sheet(`<h2>代表校の発表</h2><p>${X.contests(S)[i + 1].name}へ進む、${n}校です。</p><ul class="ann">${[...go, ...(mine ? [J.me] : [])].map((x, k) => `<li class="${x.me ? 'me' : ''}" style="visibility:hidden"><span>${k + 1}校目</span><b>${x.me ? 'ひだまり高校!' : x.name}</b></li>`).join('')}</ul><p id="annEnd" style="visibility:hidden">${mine ? (top ? '全国大会への切符を、つかみました!' : '名前が、呼ばれました!') : 'わたしたちの名前は、呼ばれませんでした。'}</p>`, [{ t: '全体の結果を見る', v: 1, go: 1 }], () => {
      const box = $('sheetBody').querySelector('.ann'), rows = [...box.children]; let t = 700 / Math.max(1, speed);
      const st = []; rows.forEach((li, k) => { const end = k === rows.length - 1; if (end) { st.push({ t, f: q => { if (!q) A.roll(2.1); } }); t += 2300; } st.push({ t, f: () => { li.style.visibility = 'visible'; if (li.classList.contains('me')) li.classList.add('hit'); if (end) { $('annEnd').style.visibility = 'visible'; cheer2(); } } }); t += T * 1.5; });
      reveal(st);
      if (!rows.length) { $('annEnd').style.visibility = 'visible'; }
    });
    cheer2(); }
}
/* 喜びの演出:紙ふぶきとファンファーレ。lv 1:小さな喜び 2:大きな喜び 3:最高の瞬間 */
function celebrate(lv = 1) { const box = document.createElement('div'), n = [0, 34, 70, 120][lv], cols = lv > 1 ? ['#f4b733', '#ffe08a', '#fff6d6', '#e8552d', '#f4b733'] : ['#f4b733', '#7fc4e8', '#f08a7a', '#9ad27a', '#fff6d6']; box.className = 'confetti'; for (let k = 0; k < n; k++) { const i = document.createElement('i'), q = Math.random; i.style.cssText = `left:${q() * 100}%;background:${cols[k % cols.length]};animation-delay:${q() * (lv > 2 ? 1.6 : .7)}s;animation-duration:${2.2 + q() * 1.8}s;--x:${(q() - .5) * 140}px;--r:${(q() - .5) * 1100}deg;width:${6 + q() * 6}px;height:${9 + q() * 8}px`; box.append(i); } (document.querySelector('dialog[open]') || $('game')).append(box); setTimeout(() => box.remove(), 6200); A.fanfare(lv > 1); if (lv > 1) setTimeout(() => A.cheer(), 500); }
const medalClass = m => m === '金賞' ? 'gold' : m === '銀賞' ? 'silver' : 'bronze';
const young = () => person(S.members.filter(m => m.grade === 1 && !m.away)[0] || S.members.at(-1));
/* 勝ち進んだときの会話。初めてのときは特別、2度目からは落ち着いた喜び */
function joyTalk(i, top) { const W = S.won ||= {}, k = S.div + i, first = !W[k]; W[k] = 1; const l = L(), y = young();
  if (top) return [[l, 'surprise', '……え?\nいま、うちの学校の名前……'], [l, 'smile', '先生……! 全国です!\nわたしたち、全国大会に行けるんです!'], ...(first ? [[y, 'surprise', '足がふるえて、立てません……!'], [CAST.rival, 'serious', '……おめでとうございます。\n全国で、また会いましょう。\n今度は、負けません。'], [CAST.shop, 'smile', '先生! 商店街じゅうに、垂れ幕を出すからな!\nこの街の誇りだよ!'], [SENSEI, 'smile', '6人の音楽室から、ここまで来たのね。\n……ありがとう、みんな。']] : [[SENSEI, 'smile', '今年も、あの舞台に立てるわね。\n今度こそ、いちばんいい色の賞を持って帰りましょう。']])];
  if (i === 2) return [[l, 'surprise', '東日本大会です!\n小編成の、いちばん上の舞台ですよ!'], [y, 'smile', 'こんな少ない人数でも、\nここまで来られるんですね……!'], [SENSEI, 'smile', '人数じゃないわ。\n一人一人の音が、選ばれたのよ。']];
  if (i === 1) return first ? [[l, 'surprise', '支部大会……!\n先生、県の代表ですよ、わたしたち!'], [y, 'smile', '帰りのバスで、もう一回\n結果発表を聞きたいです!'], [CAST.principal, 'smile', '宇佐美先生、やったね!\n職員室で、みんなで万歳をしたよ。'], [SENSEI, 'smile', 'みんな、本当によく吹いたわ。\n今日の音を、忘れないでね。']] : [[[l, 'smile', '県の代表、今年も守りました!\n次こそ、支部の壁をこえます。'], [SENSEI, 'smile', 'ええ。でも今日は、思いきり喜びましょう。']], [[y, 'surprise', '先輩たち、だき合って泣いています……。'], [l, 'smile', 'あなたも来なさい!\n今日は、泣いていい日なの!']]][S.y % 2];
  return first ? [[l, 'surprise', '呼ばれた……!\n先生、わたしたち、呼ばれました!'], [y, 'smile', '県大会って、本当にあるんですね!\n夢みたいです……!'], [SENSEI, 'smile', '夢じゃないわ。\nみんなの音が、選ばれたのよ。'], [CAST.usami, 'smile', '客席で、思わず立ち上がってしまったよ。\nおめでとう!']] : [[[l, 'smile', 'よし、今年も県大会です!\nでも、ここは通過点ですよね、先生。'], [SENSEI, 'smile', 'そうね。でも、いい演奏だったわ。\n胸を張りなさい。']], [[y, 'surprise', '先輩、泣いているんですか?'], [l, 'smile', 'な、泣いてない!\n……うれしいだけ。']], [[l, 'smile', 'まだ、このメンバーで吹けるんですね!\nそれが、いちばんうれしいです。'], [CAST.usami, 'smile', 'いい顔だ。\n次の会場でも、その顔で吹いておいで。']]][S.y % 3];
}
async function ovation(q) { A.applause(q); if (q >= 72) { setTimeout(() => A.cheer(q >= 85), 700); toast(q >= 85 ? '「ブラボー!」\n客席が、総立ちになった' : '「ブラボー!」\n客席から、声が飛んだ', 2200); } if (!V.hall()) return; V.setMode('rest'); V.setShot('house'); V.clap(q); await wait(2300); }
const guests = { pref: { fill: .8, who: 'town', title: '県政記念式典', rite: 1 }, junior: { fill: .9, who: 'school', floor: 1, tone: 'jr', title: '中学校 訪問演奏会' }, element: { fill: .92, who: 'kids', floor: 1, tone: 'kids', title: 'ようこそ 吹奏楽部のみなさん' }, culture: { fill: .94, who: 'school', title: '文化祭 吹奏楽部ステージ' }, senior: { fill: .72, who: 'senior', title: '敬老のつどい' }, city: { fill: .62, who: 'town', title: '市民音楽祭' }, joint: { fill: .66, who: 'rival', title: '吹奏楽 合同演奏会' }, gradu: { fill: .97, who: 'school', title: '卒業証書授与式', rite: 1 } };
const concertHall = (c = S.concert) => [HALLS[c.hall][2], { fill: Math.round(Math.min(1, X.crowd(S, c) / HALLS[c.hall][0]) * 100) / 100, who: 'home', deco: c.deco, title: S.y === YEARS ? 'ひだまり高校吹奏楽部 10周年記念 定期演奏会' : `ひだまり高校吹奏楽部 第${S.y}回 定期演奏会` }];
async function weekend() {
  for (const e of X.events(S)) if (e.w === S.w && !S.done[e.id] && (e.must || S.accept[e.id])) {
    const ask = X.wish(S, e); let t; for (;;) { t = await sheet(`<h2>${e.name}</h2>${EVART.includes(e.id) ? `<img class="wide" src="art/ev_${e.id}.webp" alt="">` : ''}<p>${e.text}<br><b>喜ばれる曲:${e.like.join('、')}${ask ? `<br>${e.best ? 'この行事の定番' : '今年のリクエスト'}:${TUNES[ask].name}${S.tunes[ask] == null ? '(まだ練習していない)' : ''}` : ''}</b></p><p>仕上がりが低い曲は、部の力が高くても良い出来になりません(大成功には、仕上がり47以上が要ります)。同じ年に同じ曲を3回以上使うと、反応が下がります。</p><h3>どの曲を演奏しますか</h3>`, tuneList().map(([k, v]) => ({ t: TUNES[k].name, sub: `${TUNES[k].kind} 仕上がり ${Math.round(v)}${k === ask ? (e.best ? ' 定番の曲' : ' リクエストの曲') : ''}${S.used?.[k] >= 2 && k !== 'school' ? ` 今年${S.used[k]}回使った` : ''}${X.fans(S, k) ? ` やりたい部員${X.fans(S, k)}人` : ''}`, v: k }))); if (await sheet(`<h2>この曲で演奏しますか</h2><p class="big name">${TUNES[t].name}</p><p>${TUNES[t].kind} 仕上がり ${Math.round(S.tunes[t] || 0)}${(S.tunes[t] || 0) < 47 ? '<br><span class="alert">仕上がりが47より低いので、大成功にはなりません。</span>' : ''}</p>`, [{ t: 'この曲で演奏する', v: 1, go: 1 }, { t: '選び直す', v: 0 }])) break; } /* 押しまちがいを防ぐために、1度確かめる */
    const fin = S.tunes[t]; toast(`${e.name}\n${TUNES[t].name}`, 2600 / speed); let r, game = ''; if (e.id === 'baseball') { stage('park'); V.setMode('rest'); r = X.show(S, e, t, cueGain[await cue('応援の出だしの合図', lim(30 + fin * .45 + S.unity * .25))]); S.done[e.id] = 1; game = await baseball(t, fin, r.q); } else { const b = await perform(e.place, t, fin, 8, guests[e.id], '出だしの合図'); r = X.show(S, e, t, b); S.done[e.id] = 1; await ovation(r.q); } V.setMode('rest'); status(); if (r.q > 60) { setTimeout(() => celebrate(1), 300); V.setMode('joy'); }
    await sheet(`<h2>${e.name}の結果</h2><p class="big ${r.q > 42 ? 'pop' : ''} ${r.q > 60 ? 'gold' : ''}">${r.q > 60 ? '大成功' : r.q > 42 ? '成功' : r.q > 25 ? 'まずまず' : 'ほろ苦い本番'}</p><p>${r.ok ? '選んだ曲が、お客さんの好みに合いました。' : r.q > 42 ? '好みの曲とは少し違いましたが、演奏の力で楽しんでもらえました。' : '曲がこの場に合わず、反応は今ひとつでした。'}${r.raw ? '曲がまだ仕上がっていなくて、部の力を出しきれませんでした。' : r.q <= 25 ? 'もっと仕上げてから臨みたいところです。' : ''}${r.fee > r.base ? `良い演奏へのお礼に、謝礼を多めにいただきました(${yen(r.fee)})。` : r.fee && r.fee < r.base ? `謝礼は、少なめでした(${yen(r.fee)})。` : ''}${r.hit && !e.best ? 'リクエストの曲に、大きな拍手が起きました。' : ''}${r.glad ? `やりたかった曲を吹けて、${r.glad}人がとくに喜びました。` : ''}${r.again ? '今年はこの曲が続いていて、「またこの曲か」という顔も見えました。' : ''}</p>${game ? `<p><b>${game}</b></p>` : ''}${list([...r.got.map(([n, v]) => [n, sg(v)]), ...(e.pay ? [['謝礼', yen(e.pay)]] : []), ...(e.car ? [['運搬費', yen(-e.car), 'minus']] : [])])}`, [{ t: '学校へ戻る', v: 1, go: 1 }]); const c = CLIENTS[e.id]; if (c) await talk([[CAST[c[0]], r.q > 42 ? 'smile' : 'normal', c[r.q > 42 ? 4 : 5]]]); stage(); V.setMode('idle');
  }
  const i = S.contests.length, c = nextContest(); if (c && c.w === S.w) await contest(c, i);
  if (X.ensNext(S)?.w === S.w) await ensContest();
  if (S.w === WHEN.autumn && S.autumn && !S.autumn.done) await autumnConcert();
  if (X.marchNext(S)?.w === S.w) await marchContest();
  if (S.w === WHEN.concert && S.concert && !S.concert.list) await bigConcert();
}
// 野球応援:応援の出来で、最後の打席の結果が変わる
async function baseball(t, fin, q) {
  const l = L(), us = [0, 0, 1, 0, '', 1], hit = q > 42; V.setMode('rest'); A.cheer(false);
  await talk([[CAST.captain, 'serious', '吹奏楽部のみんな、来てくれたのか!\nあの音が聞こえると、力がわくんだ。\n頼んだぞ!'], [l, 'serious', '先生、9回の裏、同点です!\nランナーは三塁。'], [SENSEI, 'serious', 'ここで一本出れば、勝ちです。\nスタンドの音を、打席まで届けましょう!']]);
  V.setShot('field'); V.setMode('ensemble'); V.park().score([0, 1, 0, 0, 0, 1], us); toast(`野球応援\n${TUNES[t].name}`, 2200 / speed); sound(t, 'park', fin, S.members, 1.12); await listen(5);
  V.setShot('front'); await listen(5); V.setShot('field'); V.park().hit(hit); await wait(1750); A.bat();
  if (hit) { await wait(500); A.cheer(); us[5] = 2; V.park().score([0, 1, 0, 0, 0, 1], us); toast('打った! サヨナラ!', 2200 / speed); } else { A.cheer(false); toast('惜しい! 捕られた', 2000 / speed); }
  await wait(2600); A.stop(.8); return hit ? '応援に背中を押され、ひだまり高校はサヨナラ勝ち!' : '試合は延長の末、惜しくも敗れました。それでも、選手たちはスタンドに深く礼をしました。';
}
async function contest(c, i) {
  const M = X.team(S), n = M.length, big = truck(n), share = big / 2, trip = c.cost + c.ride * n; if (i === 3 && S.div === 'open' && !S.done.support) { S.done.support = 1; const y = X.support(S, trip); X.pay(S, '全国大会の遠征支援', y); await sheet(`<h2>街からの応援</h2><img class="wide" src="art/ev_town.webp" alt=""><p>全国大会へ向かうわたしたちのために、街の人たちが募金をしてくれました。</p><p class="big">${yen(y)}</p>`, [{ t: 'ありがとうございます', v: 1, go: 1 }]); await talk([[CAST.shop, 'smile', '街のみんなからだ。\n遠慮なく使ってくれよ!'], [CAST.parent, 'smile', '応援の横断幕も作りました。\n思いきり、楽しんできてくださいね。']]); }
  const cart = await sheet(`<h2>${c.name}</h2>${['area', 'pref', 'block', S.div === 'small' ? '' : 'final'][i] ? `<img class="wide" src="art/hall_${['area', 'pref', 'block', S.div === 'small' ? '' : 'final'][i]}.webp" alt="">` : ''}<p>いよいよ本番です。参加費と移動に${yen(trip)}かかります。楽器を運ぶトラックを決めてください。</p>${list([['部のお金', yen(S.money)]])}`, [
    { t: n > 36 ? '大型トラック' : '中型トラック', sub: `${yen(big)}。すべての楽器を運べる`, v: 'mid', go: 1, off: S.money < trip + big }, { t: '近くの学校と相乗り', sub: `${yen(share)}。早朝出発で疲れる`, v: 'share', off: S.money < trip + share }, { t: '小型トラック', sub: '1万5千円。大きな打楽器を置いていく(点が下がる)', v: 'small', off: S.money < trip + 15000 },
    ...(S.money < trip + 15000 ? [{ t: '緊急の募金を呼びかける', sub: '必要な分は集まるが、来年の予算から返す。やる気、部のイメージ、地域の信頼が下がる', v: 'beg' }] : [])]);
  if (cart === 'beg') { S.debt = (S.debt || 0) + trip + 15000 - S.money; S.trust = Math.max(0, S.trust - 8); X.pay(S, '緊急の募金', trip + 15000 - S.money); S.image = Math.max(0, S.image - 6); S.members.forEach(m => m.mood = Math.max(5, m.mood - 6)); }
  X.pay(S, `${c.name}の参加費と移動`, -trip); X.pay(S, 'トラック', -{ mid: big, share, small: 15000, beg: 15000 }[cart]); if (cart === 'share') S.members.forEach(m => m.tired = Math.min(100, m.tired + 8));
  let extra = cart === 'small' || cart === 'beg' ? -3 : 0; const g = X.song(S), f = X.fit(S, g), solo = M.filter(m => m.inst === g.key).sort((a, b) => X.skill(b) - X.skill(a))[0] || X.lead(S); const place = i === 3 && S.div === 'small' ? 'harbor' : STAGES[i]; stage(place, M, false, { fill: [.5, .68, .86, 1][i], who: 'rival', title: `吹奏楽コンクール ${c.name}` }); toast(`${c.name}の会場\n${VENUES[place].name}`, 2600 / speed); status(); await wait(2400); if (i && S.div === 'open' && !S.done.rival) { S.done.rival = 1; await talk([[CAST.rival, 'serious', `北嶺の氷室です。\n${S.y === 1 ? '見ない学校ですね。\n……でも、いい目をしている。' : '今年も、ここで会えましたね。\n負けるつもりはありません。'}`], [L(), 'serious', 'わたしたちも、\n自分たちの音を届けるだけです。']]); }
  const p1 = lim(30 + X.skill(solo) * .6 + solo.mood * .25 + (solo.trait === 'stage' ? 15 : solo.trait === 'shy' ? -15 + solo.stage * 2 : 0)), p2 = lim(25 + S.unity * .7), p3 = lim(20 + f.b[4] * .8 + S.piece * .2);
  const res = (v, a, b, say) => { extra += v === 'hit' ? a + (cue.great ? .7 : 0) : v === 'near' ? .5 : b; return [[SENSEI, v === 'hit' ? 'smile' : v === 'near' ? 'normal' : 'sad', v === 'hit' ? say : v === 'near' ? '(少しずれたけれど、\nなんとかまとまったわ)' : '(うまく伝わらなかった……。\n気持ちを切りかえよう)']]; };
  await sheet('<h2>舞台そで</h2><img class="wide" src="art/ev_wings.webp" alt=""><p>前の学校の演奏が終わりました。まもなく、ひだまり高校の出番です。</p>', [{ t: '舞台へ', v: 1, go: 1 }]);
  await talk([[person(solo), 'serious', `先生、もうすぐ出番です。\n${solo.trait === 'shy' ? '手が、少し震えます。' : '準備はできています。'}`],
    [SENSEI, 'serious', `(${mention(solo)}の見せ場が来る)`, [{ best: p1 >= 67, t: `思い切り吹かせる(成功 ${p1}%)`, do: async () => res(await cue('ソロへの合図', p1), 1.5, -1.5, '(いい音! 会場の空気が変わった)') }, { best: p1 < 67, t: '落ち着いて、いつもどおりに', do: () => (extra += .5, [[SENSEI, 'normal', '(安定しているわね。このまま行きましょう)']]) }]],
    [SENSEI, 'serious', '(静かな場面ね。響きをどう作ろうかしら)', [{ best: p2 >= 67, t: `ぎりぎりまで音量を落とす(成功 ${p2}%)`, do: async () => res(await cue('静かな入りの合図', p2), 1.5, -1.5, '(全員の息がそろった……!)') }, { best: p2 < 67, t: '無理のない音量で歌わせる', do: () => (extra += .5, [[SENSEI, 'normal', '(自然な響きね)']]) }]],
    [SENSEI, 'serious', '(最後の山場。すべてを出し切りましょう)', [{ best: p3 >= 57, t: `テンポを揺らして大きく歌う(成功 ${p3}%)`, do: async () => res(await cue('最後の山場の合図', p3), 2, -1.5, '(みんな、最高だ!)') }, { best: p3 < 57, t: '練習どおりにまとめる', do: () => (extra += .5, [[SENSEI, 'normal', '(みんな、よくがんばったわ)']]) }]]]);
  V.setMode('ensemble'); toast(`演奏中\n${g.name}`, 2600 / speed); await show(sound(S.song, place, S.piece, M, 1, true)); A.stop(1.6); V.setMode('rest');
  const sc = X.contestScore(S, extra), line = i === 3 && S.div === 'open' ? X.GOLD : X.contests(S)[i].mean + 2, J = X.judge(S, i, sc.score); await ovation(sc.score >= line ? 76 + (sc.score - line) * 3 : sc.score);
  if (sc.score >= line) await talk([[SENSEI, 'smile', ['(……鳥肌が立った。\n今までで、いちばんの音だわ)', '(最後の和音が、ホールの天井まで\nのぼっていった……)', '(みんなの音が、1つの楽器みたいに鳴った。\nこれが、この部の音よ)'][(S.y + i) % 3]]]);
  const lastStage = i === X.contests(S).length - 1, full = !(S.seen ||= {})[S.div + i] || i === 3 && S.div === 'open'; S.seen[S.div + i] = 1; /* 初めて立つ大会と全国大会は、結果発表をていねいに見せる。2度目からは短く */
  if (full) await ceremony(c, i, J, sc, lastStage); else {
  A.roll(1.9); toast(`${c.name} 結果発表\nわたしたちの演奏は……`, 2100); await wait(2100 * Math.min(1, speed)); setTimeout(() => celebrate(J.me.medal !== '金賞' ? 0 : i === 3 ? 3 : J.me.go ? 2 : 1), 250); if (J.me.medal === '金賞') V.setMode('joy');
  await sheet(`<h2>${c.name} 結果発表</h2><img class="wide" src="art/ev_announce.webp" alt=""><p>わたしたちの演奏は……</p><p class="big pop ${medalClass(J.me.medal)}">${J.me.medal}</p><p>${sc.score.toFixed(1)}点</p>`, [{ t: i < X.contests(S).length - 1 ? '代表校の発表を聞く' : '全体の結果を見る', v: 1, go: 1 }]);
  }
  const worst = sc.parts.filter(p => p[1] < -1).sort((a, b) => a[1] - b[1])[0], tip = worst ? { '曲に力が届かなかった': `「${g.name}」は${f.label}曲でした。必要な力を伸ばすか、合う曲を選びましょう。`, '響きが薄かった': '曲に対して総合力が足りません。一人一人を伸ばすか、少人数に合う曲を選びましょう。', 'やる気と疲れ': '疲れやすさが響きました。本番前に休みを入れましょう。', '本番の判断': '勝負どころで力が出せませんでした。小さな本番を重ねると強くなります。' }[worst[0]] : S.piece < 45 ? '曲の仕上がりを上げると、まだ伸びます。' : S.unity < 45 ? '分奏と合奏で、まとまりを育てましょう。' : '';
  await sheet(`<h2>${J.me.go ? `${X.contests(S)[i + 1].name}へ進出!` : i === X.contests(S).length - 1 ? `${DIVS[S.div].name}の最後の舞台を終えました` : J.me.medal === '金賞' ? '金賞。でも、代表には届かず' : '代表には届きませんでした'}</h2>${J.me.go || (i === X.contests(S).length - 1 && J.me.medal === '金賞') ? '<img class="wide" src="art/ev_joy.webp" alt="">' : i < X.contests(S).length - 1 ? '<img class="wide" src="art/ev_lose.webp" alt="">' : ''}${list(J.all.map((x, k) => [`${k + 1}位 ${x.name}`, `${x.medal}${x.go ? ' 代表' : ''} ${x.score.toFixed(1)}`, x.me ? 'me' : '']))}<h3>点の内わけ</h3>${list(sc.parts.map(([n, v]) => [n, v.toFixed(1), v < 0 ? 'minus' : '']))}${tip ? `<p><b>次の一手</b> ${tip}</p>` : ''}`, [{ t: '学校へ帰る', v: 1, go: 1 }]);
  if (J.me.go && !full) celebrate(i === 2 && S.div === 'open' ? 3 : 2); const champ = i === 3 && J.me.medal === '金賞';
  stage(); status(); V.setMode(J.me.go || champ ? 'joy' : 'idle'); await talk(J.me.go ? joyTalk(i, i === 2 && S.div === 'open') : champ && S.div === 'open' ? [[L(), 'surprise', '金賞……。\nゴールド、金賞……!'], [L(), 'smile', '先生! 日本一の音です!\nわたしたちの音が!'], [young(), 'smile', 'この部に入って、\n本当によかった……!'], [CAST.rival, 'sad', '完敗です。\n……いい音でした。\n心から、そう思います。'], [CAST.principal, 'smile', '宇佐美先生、学校じゅうが大さわぎだ。\n本当に、本当におめでとう!'], [SENSEI, 'smile', '最初の日に聞いた夢が、\n今日、本当になったわね。\nみんな、最高の音だったわ。']] : champ ? [[L(), 'smile', '東日本大会、金賞です!\n小編成で、いちばんいい賞ですよ!'], [young(), 'smile', '少ない人数でも、\nこんなに大きな拍手をもらえるんですね。'], [SENSEI, 'smile', '一人一人の音が光っていたわ。\n胸を張って帰りましょう。']] : i === X.contests(S).length - 1 ? [[L(), 'smile', S.div === 'small' ? '小編成の部、いちばん上まで来ました!\n……次は、全国につながる大編成ですね。' : 'これが、全国の舞台……。\nここまで来られたんですね、わたしたち。'], [SENSEI, 'smile', '胸を張って帰りましょう。\nみんなの音は、しっかり届きましたよ。']] : [[L(), 'sad', '……悔しいです。\nもっと、このメンバーで吹きたかった。'], [SENSEI, 'normal', 'その気持ちが、次の音になります。\nさあ、顔を上げましょう。']]); V.setMode('idle');
}
async function ensContest() {
  const c = X.ensNext(S), l = X.ensMembers(S), a = l.sort((p, q) => X.skill(q) - X.skill(p))[0]; let extra = 0; if (S.ens.results.length) X.pay(S, `${c.name}の移動`, -Math.max(0, Math.min(S.money, 3000 * l.length))); const n = S.ens.results.length, place = ENSTAGES[n]; stage(place, l, true, { fill: [.35, .5, .7][n], who: 'rival', title: c.name }); toast(`${c.name}の会場\n${VENUES[place].name}`, 2600 / speed); status(); await wait(2000);
  const p = Math.round(Math.max(20, Math.min(90, 30 + S.ens.prep * .5 + a.stage)));
  await talk([[person(a), 'serious', `先生、${c.name}です。\n指揮者がいないので、\nわたしたちだけで息を合わせます。`], [SENSEI, 'normal', '', [{ best: p >= 60, t: `互いの音を信じて、攻めておいで(成功 ${p}%)`, do: async () => { const v = await cue('送り出すひと声', p), ok = v !== 'miss'; extra = v === 'hit' ? 3 : v === 'near' ? 1 : -2; return [[person(a), ok ? 'smile' : 'surprise', ok ? 'はい! 行ってきます!' : 'は、はい……!']]; } }, { best: p < 60, t: 'いつもの音で大丈夫', do: () => (extra = 1, [[person(a), 'normal', 'はい。落ち着いて吹いてきます。']]) }]]]);
  V.setMode('ensemble'); toast('アンサンブル 演奏中', 2400 / speed); await show(fitSec(sound('eight', place, S.ens.prep, l), 10)); A.stop(.8); V.setMode('rest'); const J = X.ensPlay(S, extra); await ovation(J.me.score);
  await sheet(`<h2>${c.name}</h2><p class="big">${J.me.medal}</p><p>${J.me.go ? '次の大会への代表に選ばれました!' : '出場した部員は、大きな経験を積みました。'}</p>${list(J.all.map((x, k) => [`${k + 1}位 ${x.name}`, `${x.medal}${x.go ? ' 代表' : ''} ${x.score.toFixed(1)}`, x.me ? 'me' : '']))}`, [{ t: '学校へ帰る', v: 1, go: 1 }]); stage(); V.setMode('idle'); status();
}
async function campWeek() {
  const c = CAMPS[S.camp], total = c.yen * S.members.length;
  if (total > S.money) { S.camp = null; await sheet('<h2>合宿は中止に</h2><p>部のお金が足りなくなり、合宿は取りやめになりました。</p>', [{ t: '学校で練習する', v: 1, go: 1 }]); return false; }
  stage(S.camp === 2 ? 'camp' : 'room'); const t = await sheet(`<h2>${c.name}</h2>${S.camp === 2 ? '<img class="wide" src="art/ev_camp.webp" alt="">' : ''}<p>${c.text}<br>3泊4日の目標を決めてください。疲れがたまるので、来週の地区大会に響くこともあります。</p>`, [{ t: '曲を仕上げる', sub: '完成度が大きく上がる', v: 'song', go: 1 }, { t: '一人一人を鍛える', sub: '5つの力がすべて伸びる', v: 'skill' }, { t: '仲間のきずなを深める', sub: 'まとまりとやる気が上がる', v: 'friend' }]);
  V.setMode('ensemble'); sound(S.song || 'school', S.camp === 2 ? 'camp' : 'room', S.piece); toast(`${c.name}\n1日目`, 1500 / speed); await wait(1900); V.setMode('part'); toast('2日目 朝から晩まで練習', 1500 / speed); await wait(1900); A.stop(1); V.setMode('rest'); toast('最後の夜', 1400 / speed); await wait(1500);
  const [m] = [...S.members].sort((a, b) => a.mood - b.mood); await talk([[person(m), 'normal', '先生、星がきれいですね。\n……正直、やめようか迷ったこともあったんです。'], [person(m), 'smile', 'でも、今日の合奏は楽しかった。\nもう少し、うまくなりたいです。'], [SENSEI, 'smile', '明日の朝いちばんの音を、\n楽しみにしていますね。']]);
  const [dp, du] = X.camp(S, t); m.worry = 0; await sheet(`<h2>合宿を終えて</h2>${list([['完成度', '+' + Math.round(dp)], ['まとまり', '+' + Math.round(du)], ['疲れ', Math.round(X.avgOf(S, 'tired'))], ['費用', yen(-total), 'minus']])}<p>全員の5つの力も伸びました。</p>`, [{ t: '学校へ帰る', v: 1, go: 1 }]); stage(); V.setMode('idle'); return true;
}
async function chooseLeader() {
  const l = X.leaders(S); if (!l.length) return; const old = X.lead(S);
  if (old.grade === 3) await talk([[person(old), 'smile', '先生、そろそろ次の部長を決める時期ですね。\nいい後輩たちが育っています。']]);
  const id = await sheet('<h2>新しい部長を決める</h2><img class="wide" src="art/ev_captain.webp" alt=""><p>これから1年、部を引っぱる部員です。性格によって、部への影響が変わります。</p><div class="pick">' + l.map(m => `<button type="button" data-s="${m.id}"><em>腕前 ${Math.round(X.skill(m))}</em><b>${m.name}</b><br>${m.grade}年 ${PARTS[m.inst]} ${TRAITS[m.trait][0]}<br>${X.LEAD[m.trait][0]}:${X.LEAD[m.trait][1]}</button>`).join('') + '</div>', [], close => $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(+b.dataset.s)));
  const m = S.members.find(x => x.id === id); X.setLeader(S, m); status(); await talk([[person(m), 'surprise', 'わたしが、部長……ですか?'], [SENSEI, 'smile', 'あなたとなら、もっといい部になる。\nお願いしますね。'], [person(m), 'smile', 'はい! 精いっぱい、がんばります!']]);
}
async function chooseTeam() {
  const D = DIVS[S.div], n = S.members.length; if (n <= D.max) return;
  const how = await sheet(`<h2>コンクールメンバーを選ぶ</h2><p>部員${n}人のうち、${D.name}に出られるのは${D.max}人。${n - D.max}人は控えになります。控えの部員は、やる気が下がります。</p>`, [{ t: '実力順', sub: '腕前の高い順。演奏はいちばん強い', v: 'skill', go: 1 }, { t: '3年生を優先', sub: '最後の夏を大切にする。来年の経験者は減る', v: 'senior' }, { t: 'がんばりも見る', sub: '腕前とやる気の両方で選ぶ', v: 'mood' }]);
  const out = X.setTeam(S, how), m = out.sort((a, b) => b.grade - a.grade)[0]; if (m) await talk([[person(m), 'sad', '名前、呼ばれませんでした……。'], [SENSEI, 'normal', 'あなたの音が必要な場所は、ほかにもあります。\n秋の演奏会、中心をお願いできるかしら。'], [person(m), 'serious', '……はい。次は、必ず。']]);
}
async function planCamp() {
  const n = S.members.length; S.camp = await sheet(`<h2>夏の合宿を計画する</h2><p>7月3週に合宿ができます。大きく伸びますが、疲れもたまります。地区大会はその翌週です。</p><p><b>学校に泊まる合宿でも、曲の仕上がりは大きく上がります。</b>毎年つづけると、大会で差がつきます。</p>${list([['部のお金', yen(S.money)], ['自由に使えるお金(大会と定期演奏会の分をのぞく)', yen(Math.round(X.free(S) / 1000) * 1000)]])}`, [...CAMPS.map((c, i) => c && { t: c.name, sub: `${c.text} ${yen(c.yen * n)}${c.yen * n > X.free(S) && c.yen * n <= S.money ? '。定期演奏会や大会の分に食いこむ' : ''}`, v: i, off: c.yen * n > S.money }).filter(Boolean).reverse(), { t: '合宿はしない', sub: 'いつもどおり学校で練習', v: 0 }]);
}
async function enterEns() {
  const l = X.ensTeams(S); if (!l.length || S.money < 15000) return;
  const id = await sheet(`<h2>アンサンブルコンテスト</h2><img class="wide" src="art/ev_ens.webp" alt=""><p>3〜8人の小さなチームで出る、指揮者のいない大会です。1月から始まり、県、支部、全国と続きます。出た部員は大きく伸びます。参加費と楽譜で15,000円。</p><div class="pick">${l.map(t => { const m = X.ensPick(S, t.id, 'skill'); return `<button type="button" data-s="${t.id}"><em>${m.length}人</em><b>${t.name}</b><br>平均の腕前 ${Math.round(m.reduce((a, x) => a + X.skill(x), 0) / m.length)}:${m.map(x => x.name).join('、')}</button>`; }).join('')}</div>`, [{ t: '今年は出ない', v: 'no' }], close => $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(b.dataset.s)));
  if (id === 'no') return; const how = await sheet('<h2>誰を出しますか</h2>', [{ t: '下級生を優先', go: 1, v: 'young', sub: '3年生は受験が近い。来年の中心になる部員を育てる' }, { t: '腕前の高い順', sub: '結果をねらう', v: 'skill' }]); const t = X.ensEnter(S, id, how); toast(`${t.map(mention).join('、')}が出場する`, 3600);
}
/* ── 秋の演奏会 ── */
async function planAutumn() {
  if (!X.autumnOk(S)) return; const first = !S.seenFall; S.seenFall = 1;
  if (first) await talk([[CAST.shop, 'smile', '先生、街のみんなが言ってるんだ。\n「3月まで待てない。秋にも聴きたい」ってね。'], [CAST.parent, 'smile', '保護者会でも、お手伝いします。\nプログラムに、お店の広告も入れましょう。'], [SENSEI, 'normal', '(うれしい話ね。でも、曲を仕上げる時間が要るわ。\n大会が残っている年は、よく考えないと)']]);
  const ads = X.autumnAds(S), est = (h, p) => { const a = { hall: h, price: p }, n = X.autumnCrowd(S, a); return `見込み ${n}人。${p ? `入場料 約${yen(n * p)}` : '寄付を募る'}`; }, nat = nextContest();
  const v = await sheet(`<h2>${first ? '新しくできること:' : ''}秋の演奏会</h2><p>10月1週に、3曲ほどの小さな演奏会を開けます。<b>入場料や寄付、プログラムの広告料(${yen(ads)})</b>が入り、地域の信頼も上がります。</p><p>かわりに、<b>行事の曲を3曲仕上げる時間</b>が要り、本番で疲れもたまります。仕上がりが低いと、評判が下がります。${nat ? `<br><span class="alert">今年は、まだ${nat.name}が残っています。</span>` : ''}</p>${list([['部のお金', yen(S.money)], ['今、仕上がり47以上の曲', `${tuneList().filter(x => x[1] >= 47).length}曲`]])}`, [
    { t: '学校の体育館で、無料で開く', sub: `${est(0, 0)}。会場代なし。響きは良くない`, v: [0, 0], go: 1 }, { t: '公民館で、入場料300円', sub: `${est(1, 300)}。会場代5万円`, v: [1, 300], off: S.money < 50000 }, { t: '公民館で、入場料500円', sub: `${est(1, 500)}。会場代5万円。見る目はきびしくなる`, v: [1, 500], off: S.money < 50000 }, { t: '今年は開かない', sub: '練習に集中する', v: null }]);
  if (v) { X.autumnPlan(S, v[0], v[1]); toast(`秋の演奏会は、10月1週\n広告料 ${yen(ads)} が入った`, 3000); }
}
async function autumnConcert() {
  const a = S.autumn, all = tuneList().map(([k, v]) => [k, TUNES[k].name, TUNES[k].kind, v]).sort((x, y) => y[3] - x[3]);
  const l = await sheet(`<h2>秋の演奏会</h2><img class="wide" src="art/ev_autumn.webp" alt=""><p>${X.AUTUMN[a.hall].name}で開きます。<b>3曲</b>がちょうどよい長さです(4曲まで)。いろいろな種類があると喜ばれます。</p><div class="checks">${all.map(([k, n, t, v], i) => `<label><input type="checkbox" value="${k}" ${i < 3 ? 'checked' : ''}><span>${n}</span><span>${t} ${Math.round(v)}${X.fans(S, k) ? ` やりたい${X.fans(S, k)}人` : ''}</span></label>`).join('')}</div>`, [{ t: '幕を開ける', go: 1, v: () => { const x = [...document.querySelectorAll('.checks input:checked')].map(e => e.value); if (x.length && x.length <= 4) return x; toast('1曲から4曲の間で選んでください'); } }]);
  const place = a.hall ? 'comm' : 'gym', house = { fill: Math.min(1, X.autumnCrowd(S, a) / X.AUTUMN[a.hall].seats), who: 'home', deco: 0, title: `ひだまり高校吹奏楽部 秋の演奏会` }; let gain = 0;
  for (const [n, k] of l.entries()) { toast(`${n ? `${n + 1}曲目` : '秋の演奏会 開演'}\n${TUNES[k].name}`, 2400 / speed); gain += await perform(place, k, S.tunes[k], n === l.length - 1 ? 10 : 6, house, !n ? '1曲目の出だしの合図' : null); await wait(400); }
  X.autumn(S, l, gain * .6); await ovation(a.sat); status(); if (a.sat >= 60) { setTimeout(() => celebrate(a.sat >= 78 ? 2 : 1), 300); V.setMode('joy'); } else V.setMode('rest');
  await sheet(`<h2>秋の演奏会の結果</h2><p class="big pop ${a.sat >= 78 ? 'gold' : ''}">${a.come}人</p>${list([['満足度', `${Math.round(a.sat)}点`], ['演奏の出来', Math.round(a.play)], ['曲目の良さ', Math.round(a.prog)], ['席の埋まり具合', Math.round(a.full) + '%'], [a.price ? '入場料' : '寄付', yen(a.income)], ...(a.glad ? [['やりたかった曲を吹けた部員', a.glad + '人']] : [])])}${a.sat < 40 ? '<p class="alert">準備が足りず、がっかりさせてしまいました。演奏の評判が下がりました。</p>' : ''}`, [{ t: '客席に礼をする', v: 1, go: 1 }]);
  stage(); V.setMode('idle'); await talk(a.sat >= 78 ? [[CAST.shop, 'smile', 'いやあ、良かった!\n秋の楽しみが、1つ増えたよ。'], [L(), 'smile', 'お客さんの顔が、すごく近かったです。\n3月は、もっと大きな拍手をもらいます!']] : a.sat >= 55 ? [[L(), 'smile', '楽しんでもらえましたね。\n3月に向けて、いい練習になりました。'], [SENSEI, 'smile', 'ええ。曲を増やして、\n定期演奏会につなげましょう。']] : [[L(), 'sad', '……準備が、足りませんでした。'], [SENSEI, 'normal', 'お客さんの前に立つ重さが、わかったわね。\n次は、仕上げてから臨みましょう。']]);
}
/* ── マーチングコンテスト ── */
/* CD:評判がとても高くなると、地元のレーベルから録音の話が来る */
async function offerCd() {
  const ks = X.cdTunes(S), first = !(S.cds || []).length;
  await talk([[CAST.usami, 'surprise', '先生、電話です!\n地元のレコード会社から……\nうちの部の演奏を、CDにしたいそうです!'], [L(), 'surprise', 'CD!? わたしたちの音が、\nお店に並ぶんですか!'], [CAST.label, 'normal', 'はじめまして。ひだまりレコードの早瀬です。\n先日の演奏を聴いて、\nこの音を残したいと思いました。'], [CAST.label, 'smile', '街の人が、家でも聴ける1枚を、\nいっしょに作りませんか。'], [SENSEI, 'normal', first ? '(街の人が、何度も聴いてくれる音になる。\n録音は、ごまかしがきかないわよ)' : '(2枚目ね。前より良い音を残しましょう)']]);
  const go = await sheet(`<h2>CDを出しませんか</h2><img class="wide" src="art/studio.webp" alt="録音スタジオ"><p>評判が高まり、録音の話が来ました。<b>仕上がりの高い3曲</b>を、今週、スタジオで録音します。</p>${list(ks.map(k => [TUNES[k].name, `仕上がり ${Math.round(S.tunes[k])}`]))}<p>売れる枚数は、評判・イメージ・地域の信頼と、曲の仕上がり、音色と表現力で決まります。録音の費用はレコード会社が持ちます。<b>録音した週は、疲れが少し増えます。</b>次の話が来るのは2年後です。</p>`, [{ t: '録音する', sub: '売り上げが部のお金になり、評判も上がる', v: 1, go: 1 }, { t: '今回は見送る', sub: '練習に集中する。来年また話が来るかもしれない', v: 0 }]);
  if (!go) return void await talk([[SENSEI, 'normal', 'ありがたいお話だけれど、\n今は、目の前の練習を大切にします。']]);
  const r = X.cd(S); A.chime(r.hit ? 4 : 3); celebrate(r.hit ? 2 : 1); V.setMode('joy'); status();
  await sheet(`<h2>CDが発売されました</h2><img class="wide" src="art/ev_cd.webp" alt=""><p class="big ${r.hit ? 'gold' : ''}">${r.n.toLocaleString()}枚</p><p>${r.hit ? '商店街のお店で、売り切れが出ました。ラジオでも流れています。' : r.n >= 1200 ? '街のお店に並び、卒業生や家族が買ってくれました。' : '知っている人が、少しずつ買ってくれました。'}</p>${list([['売り上げ(部の取り分)', yen(r.yen)], ['評判・イメージ・地域の信頼', '上がった'], ['録音の経験', '全員の音色と音程が伸びた']])}`, [{ t: 'よかった', v: 1, go: 1 }]);
  V.setMode('idle'); await talk([[CAST.label, 'smile', r.hit ? '先生、追加で作ることになりましたよ!\nお店から、問い合わせが止まりません。' : 'いい1枚になりました。\n長く聴いてもらえる音です。'], [L(), 'smile', '自分たちの音を、くり返し聴けるなんて。\n……直したいところ、たくさん見つかりました!']]);
}
async function offerClinic() {
  const first = !S.seenClinic, cost = X.clinicCost(S), n = S.members.length; S.seenClinic = 1;
  await talk(first ? [[CAST.usami, 'normal', '先生、案内が届いています。\nプロの楽団が、近くの学校を集めて\nレッスン会を開くそうです。'], [CAST.pro, 'normal', '楽団の神崎です。\n団員が全パートに分かれて、\n一日かけて教えます。'], [CAST.pro, 'smile', 'ほかの学校の音を聴くのも、\nいい勉強になりますよ。'], [L(), 'surprise', '全部のパートに、プロの先生が!?\n行きたいです、先生!'], [SENSEI, 'normal', '(全員が教われる機会は、めったにない。\nただ、参加費は安くないわね)']] : [[CAST.usami, 'normal', '今年も、プロ楽団の\n合同レッスン会の案内が来ました。'], [CAST.pro, 'smile', '今年もお待ちしています。\n去年より、むずかしい話もできそうですね。']]);
  const go = await sheet(`<h2>プロ楽団の合同レッスン会</h2><img class="wide" src="art/clinic_hall.webp" alt="レッスン会の会場"><p>楽団員が<b>全パート</b>を一日教えます。</p>${list([[`参加費(${n}人ぶん)`, yen(-cost)], ['部のお金', yen(S.money)], ['全員の5つの力・やる気', '上がる'], ['このあと4週間', '練習の伸び +30%']])}<p>今年は伸び悩みが起きません。疲れは少し増えます。</p>`, [{ t: '参加する', sub: `${yen(-cost)}。全員がプロに教わる`, v: 1, go: 1, off: S.money < cost }, { t: '今年は見送る', sub: 'お金を、楽器や演奏会に回す', v: 0 }]);
  if (!go) return void await talk([[SENSEI, 'normal', '今年は、ほかに使いたいことがあるの。\nまた来年、考えましょう。']]);
  const r = X.clinic(S); A.chime(3); celebrate(1); status();
  await sheet(`<h2>合同レッスン会に参加しました</h2><img class="wide" src="art/clinic_lesson.webp" alt="楽団員に教わる部員"><p>パートごとに分かれて、楽団員から教わりました。ほかの学校の音にも、たくさんの発見がありました。</p>${list(SKILLS.map((k, i) => [k, '+' + r.up[i].toFixed(1)]))}<p><b>このあと4週間、全パートの練習が身につきやすくなります。</b></p>`, [{ t: '学んだことを練習に生かす', v: 1, go: 1 }]);
  await talk([[L(), 'smile', '息の使い方から、ぜんぜんちがいました。\n忘れないうちに、みんなで復習します!'], [CAST.pro, 'smile', 'いい顔になりましたね。\n夏の大会、楽しみにしています。']]);
}
async function planMarch() {
  if (!X.marchOk(S)) return; const first = !S.seenMarch; S.seenMarch = 1; const c = MARCH[0];
  if (first) await talk([[CAST.usami, 'normal', '部員が30人をこえたね。\nこの人数なら、マーチングコンテストに出られるよ。'], [L(), 'surprise', '歩きながら吹く、あれですか!\nテレビで見て、あこがれていました。'], [SENSEI, 'normal', '(リズムとまとまりは育つわ。\nでも、座奏の練習時間はけずられる。\n体力も、お金も要るわね)']]);
  const go = await sheet(`<h2>${first ? '新しくできること:' : ''}マーチングコンテスト</h2><img class="pic" src="art/hinata_march_normal.webp" alt="マーチングの衣装"><p>歩きながら演奏し、隊形の美しさと音を競います。<b>${X.weekName(c.w)}に県大会</b>、金賞なら<b>${X.weekName(MARCH[1].w)}に全国大会</b>です。</p><p>「その他」の<b>マーチング練習</b>で仕上がりを上げます。<b>リズム感とまとまりが大きく伸び、音色と表現力も育ちます。</b>本番を歩ききると、さらに全員が伸びます。ふだんの練習でも、仕上がりは少しずつ上がります。かわりに、疲れやすく、座って吹く大会の曲は進みません。</p>${list([['衣装と小道具', yen(-30000)], ['県大会の参加費と移動', yen(-X.marchCost(S, c))], ['全国大会の参加費と移動', yen(-X.marchCost(S, MARCH[1]))], ['金賞の目安', `県 ${c.line}点 / 全国 ${MARCH[1].line}点`], ['部のお金', yen(S.money)]])}`, [{ t: '出場する', sub: '県大会まで、あと3週', v: 1, go: 1, off: S.money < 30000 + X.marchCost(S, c) }, { t: '今年は出ない', sub: '座奏に集中する', v: 0 }]);
  if (go) { X.marchEnter(S); toast('マーチングコンテストに出場する\n「その他」にマーチング練習が出た', 3200); }
}
async function marchContest() {
  const c = X.marchNext(S), i = S.march.results.length, place = 'arena', p = lim(25 + S.march.prep * .45 + S.unity * .3); let extra = 0;
  await sheet(`<h2>${c.name}</h2><img class="wide" src="art/ev_march.webp" alt=""><p>${i ? '全国の強豪が集まるアリーナです。' : '県の体育館に着きました。'}足なみと音を、そろえて見せましょう。</p>`, [{ t: '会場へ入る', v: 1, go: 1 }]);
  stage(place, X.active(S), false, { fill: i ? .92 : .6, big: !!i }); toast(`${c.name}の会場\n${i ? '全国の強豪が集まるアリーナ' : '県の体育館'}`, 2600 / speed); V.setMode('rest'); await wait(2200);
  const Lm = () => { const q = L(); return q.id === 'hinata' ? { ...q, art: 'hinata_march' } : q; }; /* ひなたが部長の年は、衣装の絵で話す */
  await talk([[Lm(), 'normal', `先生、いよいよです。\n${S.march.prep < 50 ? '隊形、まだ不安なところがあります……。' : '足も音も、そろえてきます。'}`], [SENSEI, 'serious', '(見せ場は、隊形が大きく変わるところ)', [{ best: p >= 67, t: `大きく動いて、見せ場を作る(成功 ${p}%)`, do: async () => { const v = await cue('隊形変換の合図', p); extra = v === 'hit' ? 3 + (cue.great ? 1 : 0) : v === 'near' ? 1 : -3; return [[SENSEI, v === 'miss' ? 'sad' : 'smile', v === 'hit' ? '(列が、1本の線みたいにそろった!)' : v === 'near' ? '(少し乱れたけれど、立て直したわ)' : '(列がくずれた……。音で取り返して)']]; } }, { best: p < 67, t: '安全な動きで、音を大切に', do: () => (extra = 1, [[SENSEI, 'normal', '(落ち着いているわ。音がよく出ている)']]) }]]]);
  V.setMode('march', S.march.prep); toast(`演技中\n${c.name}`, 2400 / speed); await show(fitSec(sound('k1', place, S.march.prep, undefined, 1, true), 21)); A.stop(1.2); V.setMode('rest');
  const sc = X.marchScore(S, extra); await ovation(sc.score >= c.line ? 80 : sc.score); A.roll(1.9); toast(`${c.name} 結果発表\nわたしたちの演技は……`, 2100); await wait(2100 * Math.min(1, speed));
  const r = X.marchJudge(S, sc.score), gold = r.medal === '金賞'; setTimeout(() => celebrate(!gold ? 0 : i ? 3 : 2), 250); if (gold) V.setMode('joy'); status();
  await sheet(`<h2>${c.name} 結果発表</h2>${gold ? '<img class="pic" src="art/hinata_march_smile.webp" alt="">' : ''}<p class="big pop ${medalClass(r.medal)}">${gold ? 'ゴールド金賞' : r.medal}</p><p>${sc.score.toFixed(1)}点(金賞は${c.line}点から)${r.go ? `<br><b>${MARCH[1].name}へ進出!</b>` : ''}</p><h3>点の内わけ</h3>${list(sc.parts.map(([n, v]) => [n, v.toFixed(1), v < 0 ? 'minus' : '']))}`, [{ t: '学校へ帰る', v: 1, go: 1 }]);
  stage(); V.setMode(gold ? 'joy' : 'idle'); await talk(gold && i ? [[L(), 'surprise', 'マーチングでも、全国の金賞……!'], [young(), 'smile', '足がぱんぱんです。\nでも、最高の気分です!'], [SENSEI, 'smile', '歩いても、座っても、いい音。\nそれが、本当に強い部よ。']] : r.go ? [[L(), 'smile', '全国大会です!\nあと2か月、もっとそろえましょう!'], [CAST.usami, 'smile', '足なみがそろうと、音もそろう。\n座奏にも、きっと生きるよ。']] : gold ? [[L(), 'smile', '金賞です!\n全国の舞台、広かったですね。']] : [[L(), 'sad', '……くやしいです。\n列が、最後までそろいませんでした。'], [SENSEI, 'normal', '歩きながら吹くのは、ごまかしがきかないの。\nでも、リズムは確かに育ったわ。']]); V.setMode('idle');
}
async function bigConcert() {
  const c = S.concert, all = [...(S.song ? [['song', X.song(S).name, '本格', S.piece]] : []), ...tuneList().map(([k, v]) => [k, TUNES[k].name, TUNES[k].kind, v])].sort((a, b) => b[3] - a[3]);
  const l = await sheet(`<h2>${S.y === YEARS ? '10周年記念 定期演奏会' : '定期演奏会'}</h2><img class="wide" src="art/con_${HALLS[S.concert.hall][2]}.webp" alt=""><p>${S.y === YEARS ? `この10年の卒業生${S.alumni.length}人にも、案内状を送りました。` : ''}1年の集大成です。この会場では、<b>${X.PROGRAM[c.hall]}曲</b>がちょうどよい長さです(${X.PROGRAM[c.hall] + 1}曲まで)。少ないと、お客さんは物足りません。<b>いろいろな種類</b>があると喜ばれ、<b>去年と同じ曲</b>は飽きられます。</p><div class="checks">${all.map(([k, n, t, v], i) => `<label><input type="checkbox" id="pg-${k}" value="${k}" ${i < X.PROGRAM[c.hall] ? 'checked' : ''}><span>${n}</span><span>${t} ${Math.round(v)}${(S.lastProg || []).includes(k === 'song' ? S.song : k) ? ' 去年も演奏' : ''}${X.fans(S, k) ? ` やりたい${X.fans(S, k)}人` : ''}</span></label>`).join('')}</div>`, [{ t: '幕を開ける', go: 1, v: () => { const a = [...document.querySelectorAll('.checks input:checked')].map(x => x.value); if (a.length && a.length <= X.PROGRAM[c.hall] + 1) return a; toast(`1曲から${X.PROGRAM[c.hall] + 1}曲の間で選んでください`); } }]);
  const house = concertHall(c); let gain = 0; stage(house[0], X.active(S), false, house[1]); V.setMode('rest'); if (S.y === YEARS) await talk([[HINATA, 'smile', '先生、お久しぶりです! 覚えていますか?\n最初の年の、水野ひなたです。'], [SENSEI, 'surprise', 'ひなたさん……! もちろんです。'], [HINATA, 'smile', '6人だった音楽室が、こんなに……。\n今日は、わたしたち卒業生も\n最後の曲で一緒に吹かせてください!']]); for (const [n, k] of l.entries()) { const id = k === 'song' ? S.song : k; toast(`${n ? `${n + 1}曲目` : '定期演奏会 開演'}\n${k === 'song' ? X.song(S).name : TUNES[k].name}`, 2400 / speed); gain += await perform(...((h) => [h[0], id, k === 'song' ? S.piece : S.tunes[k], n === l.length - 1 ? 14 : 6, h[1], !n ? '1曲目の出だしの合図' : n === l.length - 1 ? '最後の曲の合図' : null])(house)); await wait(500); } X.concert(S, l, gain * .6); await ovation(c.sat); status(); V.setMode('rest'); const v = S.members[0], say = [];
  const add = (ok, a, b) => say.push(ok ? a : b); add(c.play > 45, '「音がきれいで、涙が出ました」(60代)', '「もっと上手になった姿も、また聴きたいです」(40代)'); add(c.prog > 62, '「知っている曲も難しい曲もあって、飽きませんでした」(30代)', '「似た雰囲気の曲が続いて、子どもが少し退屈していました」(30代)'); add(c.full > 70, '「満席の熱気がすごかった!」(中学生)', '「空席が目立って、もったいないと思いました」(50代)'); if (c.old >= 2) say.push('「去年も聴いた曲が多かったかな。新しい曲も聴きたい」(毎年来ている50代)'); if (c.list.length < c.need) say.push('「あっという間でした。もう少し聴きたかった」(40代)'); if (c.want > c.seats) say.push(`「満席で入れませんでした。来年はもっと大きな会場で」(${c.want - c.seats}人が入れず)`);
  const rk = X.concertRank(c), was = Math.max(-1, ...S.history.map(X.concertRank)), nextR = X.CONCERTS[rk + 1];
  if (rk >= 4) await talk([[SENSEI, 'surprise', '(拍手が、鳴りやまない……。\n客席の全員が、立ち上がっている)'], [L(), 'surprise', '先生、アンコールです!\nお客さんが、帰ってくれません!'], [CAST.shop, 'smile', 'ブラボー! ブラボー!\nこの街に、この部があってよかった!'], [SENSEI, 'smile', 'もう1曲、いきましょう。\n今日の音を、この街の思い出にするのよ。']]);
  if (c.sat >= 60) { setTimeout(() => celebrate(rk >= 4 ? 3 : c.sat >= 75 ? 2 : 1), 300); V.setMode('joy'); }
  await sheet(`<h2>定期演奏会の結果</h2><p class="big pop ${rk >= 3 ? 'gold' : ''}">${X.CONCERTS[rk][0]}</p><p><b>満足して帰ったお客さん ${X.happy(c)}人</b>(来た人 ${c.come}人 × 満足度)${rk > was ? '<br><span class="good">これまでで、いちばんの演奏会です!</span>' : ''}${nextR ? `<br><small>次の「${nextR[0]}」まで、あと${Math.max(0, nextR[1] - X.happy(c))}人${rk === 3 ? '(満足度90以上も必要)' : ''}</small>` : ''}</p>${list([['満足度', `${Math.round(c.sat)}点`], ['演奏の出来', Math.round(c.play)], ['曲目の良さ', Math.round(c.prog)], ['演出', c.stage], ['席の埋まり具合', Math.round(c.full) + '%'], ...(c.glad ? [['やりたかった曲を吹けた部員', c.glad + '人']] : [])])}<h3>お客さんのアンケート</h3>${say.map(t => `<p>${t}</p>`).join('')}`, [{ t: '客席に礼をする', v: 1, go: 1 }]);
  await talk(c.sat >= 75 ? [...(c.full >= 95 ? [[CAST.hall, 'smile', '満席のお客さまなんて、何年ぶりかしら。\n立ち見まで出たのよ。']] : []), [[CAST.parent, 'smile', '先生、涙が止まりませんでした。\nうちの子が、あんな顔で吹くなんて。'], [CAST.shop, 'smile', 'アンコールの手拍子、聞こえたかい?\n来年も、いちばん前で聴くからな!'], [CAST.principal, 'smile', 'すばらしい演奏会だった。\nこの学校の校長で、よかったよ。']][S.y % 3], [L(), 'smile', ['拍手が、まだ耳の中で鳴っています。\n……この部で、よかったです。', '最後の音を吹いたとき、\n終わってほしくないって思いました。', 'お客さんの顔、見えましたか?\nみんな、笑っていました!'][(S.y + 1) % 3]], [SENSEI, 'smile', '1年間の音が、全部つまっていたわ。\nみんな、ありがとう。']] : c.sat >= 55 ? [[L(), 'smile', '楽しかったです!\n来年は、もっとたくさんのお客さんに\n聴いてほしいな。'], [SENSEI, 'smile', 'ええ。いい演奏会だったわ。\n来年は、もっといい会にしましょう。']] : [[L(), 'normal', '反省する所は、たくさんあります。\nでも、最後まで吹ききりました。'], [SENSEI, 'normal', 'それが、いちばん大切なことよ。\nこのくやしさを、来年につなげましょう。']]);
  stage(); V.setMode('idle');
}
async function endOfWeek() {
  const r = X.endWeek(S); if (r.sulk) { toast(`やりたい曲をまだ本番で吹けていない部員が${r.sulk}人。\n少し、がっかりしている`, 3000); await wait(2200); }
  for (const m of r.leave) {
    const p = X.keepChance(m); let left = false, soft = false;
    await talk([[person(m), 'sad', m.tired > 55 ? '先生……もう、体がついていきません。\n部を、やめようと思います。' : '先生、すみません。\n吹いていても、楽しくなくなってしまって……。\n部を、やめようと思います。'], [SENSEI, 'serious', '', [
      { best: p >= 50, t: `もう一度、一緒にやろう(思いとどまる ${p}%。だめなら、気まずい別れになる)`, do: () => X.persuade(m, S) ? [[SENSEI, 'normal', 'あなたの音が必要なの。\n少し休んで、\nまた来てくれないかしら。'], [person(m), 'surprise', '……わたしの音が、ですか。'], [person(m), 'smile', 'もう少しだけ、続けてみます。']] : (left = true, [[SENSEI, 'normal', 'あなたの音が必要なの。'], [person(m), 'sad', 'ありがとうございます。\nでも、もう決めたんです。\n……お世話になりました。']]) },
      { best: p < 50, t: '気持ちを尊重して、送り出す(仲間への影響が小さい)', do: () => (left = soft = true, [[SENSEI, 'sad', '……そう。気づけなくて、ごめんなさい。\nここまで、本当にありがとう。'], [person(m), 'sad', 'お世話になりました。']]) }]]]);
    if (left) { X.quit(S, m, soft); stage(); status(); await sheet(`<h2>${m.name}さんが退部しました</h2><p>${PARTS[m.inst]}の席が1つ空きました。${S.w > WHEN.join ? '次に部員が入ってくるのは、来年の4月です。' : ''}</p>${S.members.some(x => x.inst === m.inst) ? '' : `<p><b>${PARTS[m.inst]}の奏者がいなくなりました。</b></p>`}<p>${soft ? '笑顔で送り出したので、仲間の動揺は小さくてすみました。' : '仲間のやる気と、部のイメージが下がりました。'}</p>`, [{ t: '前を向く', v: 1, go: 1 }]); }
  }
}

// ---- 週のはじめ ----
async function chooseKadai() {
  const id = await sheet(`<h2>課題曲を選ぶ</h2><p>課題曲は、<b>毎年4曲とも入れかわります。</b>曲名もメロディも、このゲームのオリジナルです。<br>大編成の部は、その年の課題曲4曲から1つを選び、自由曲と一緒に演奏します。<b>大会の点の4割は課題曲</b>です。「合奏」の中身で、課題曲と自由曲を分けて練習します。</p><div class="pick">${X.kadaiYear(S).map(g => { const f = X.fit(S, g); return `<button type="button" data-s="${g.id}"><em class="r${f.reach}">${f.label}</em><b>${'★'.repeat(g.lv)} ${g.name}</b><br>${g.text}</button>`; }).join('')}</div>`, [], close => { $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(b.dataset.s)); });
  S.kadai = id; S.set = 0; status(); toast(`${X.kadai(S).name}\nに決まった`);
}
async function askRetire() {
  const n = S.members.filter(m => m.grade === 3).length, l = L();
  await talk([[l, 'serious', `先生、3年生${n}人のことで\n相談があります。\n受験が近づいてきました。`]]);
  const v = await sheet(`<h2>3年生の進路</h2><p>コンクールの季節が終わりました。3年生${n}人は、ここで引退しますか。それとも、3月の定期演奏会まで残りますか。</p>`, [{ t: 'ここで引退する', sub: '3年生は受験に専念し、定期演奏会の2週前に戻ってくる。1・2年生が中心になり、伸びが1割増える。冬の行事は人数が減る', v: 1, go: 1 }, { t: '定期演奏会まで残る', sub: '人数はそのまま。3年生は受験との両立で伸びがゆるやかになり、やる気が少しずつ下がる', v: 0 }]);
  if (v) { X.retire(S); stage(); status(); await talk([[l, 'sad', '先輩たちがいないと、\n音楽室が広く感じますね……。'], [SENSEI, 'normal', 'ここからは、あなたたちの番よ。\n3月には、先輩に成長した音を\n聴かせましょう。']]); toast(`3年生${n}人が引退した`); }
  else await talk([[SENSEI, 'normal', '最後まで一緒にやりましょう。\nただし、勉強も大切にね。']]);
}
async function chooseSong(again) { for (;;) { /* 部門 → 曲 → 確認。とちゅうで選び直せる */
  if (!again) { const n = S.members.length, p = X.band(S).reduce((a, b) => a + b, 0) / 5, rec = n <= 30 && p < 46 ? 'small' : 'open'; S.div = await sheet(`<h2>どの部門に出ますか</h2><p>今は${n}人の部です。</p>`, Object.entries(DIVS).map(([k, d]) => ({ t: d.name + (k === rec ? '(おすすめ)' : ''), sub: d.text + (n > d.max ? ` ${n - d.max}人が控えになります。` : ''), v: k, go: k === rec }))); }
  const M = X.team(S), best = [...SONGS].sort((a, b) => a.lv - b.lv).map(g => [g, X.fit(S, g)]);
  const id = await sheet(`<h2>大会の曲を選ぶ</h2><p>${DIVS[S.div].name}に${M.length}人で出場。総合力${Math.round(X.power(S, M))}。難しい曲は高い点をねらえますが、力が足りないと逆効果です。大きな曲ほど良いわけではありません。${S.div === 'open' ? '大編成の部では、このあと選ぶ課題曲と、ここで選ぶ自由曲を、合わせて12分以内で演奏します。' : '小編成の部は、自由曲だけを7分以内で演奏します。'}</p><div class="pick">${best.map(([g, f]) => { const i = f.gaps.map((d, k) => d * (g.w[k] ? 1 : 0)).indexOf(Math.min(...f.gaps.map((d, k) => d * (g.w[k] ? 1 : 0)))); return `<button type="button" data-s="${g.id}"><em class="r${f.reach < 2 && f.label !== 'ぴったり' ? 1 : f.reach}">${f.label}</em><b>${'★'.repeat(g.lv)} ${g.name}</b><br>${g.text}<br>${g.size[0]}〜${g.size[1]}人向き 活躍:${PARTS[g.key]} 楽譜${yen(g.cost)}${f.gaps[i] < -2 ? `<br>足りない力:${SKILLS[i]}(あと${Math.round(-f.gaps[i])})` : ''}</button>`; }).join('')}</div>`, again ? [{ t: '今の曲のままにする', v: 'keep' }] : [{ t: '‹ 部門を選び直す', v: 'back' }], close => { $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(b.dataset.s)); });
  if (id === 'back') continue; if (id === 'keep' || id === S.song) return;
  { const g = SONGS.find(x => x.id === id); if (!await sheet(`<h2>これで決めますか</h2>${list([['部門', DIVS[S.div].name], ['大会の曲', g.name], ['楽譜代', yen(g.cost)]])}<p>${again ? '曲を変えると、完成度は0に戻ります。' : '部門は、今年はもう変えられません。'}</p>`, [{ t: 'これで決める', v: 1, go: 1 }, { t: '‹ 選び直す', v: 0 }])) continue; }
  S.song = id; S.piece = 0; X.plan(S).ens = 'song'; const g = X.song(S), f = X.fit(S, g); X.pay(S, `楽譜「${g.name}」`, -g.cost); status();
  await talk(f.reach >= 2 ? [[L(), 'surprise', `「${g.name}」……!\nあこがれの曲ですけど、今のわたしたちに\n吹けるんでしょうか。`], [L(), 'sad', '楽譜を見て、固まっている子もいます……。']] : [[L(), 'smile', `「${g.name}」ですね!\nこの曲、わたしたちに合っている気がします。`]]);
  return; } }
async function planConcert() {
  const sels = [['hall', '会場', [3, 0, 1, 2].map(i => { const [n, y, p] = HALLS[i]; return [i, `${VENUES[p].name} ${n}席(${y ? yen(y) : '無料'})・${X.PROGRAM[i]}曲`]; })], ['price', '入場料', [[0, '無料(寄付を募る)'], [500, '500円(来る人が2割減り、見る目も少しきびしくなる)'], [1000, '1,000円(来る人が半分近く減り、見る目もきびしくなる)']]], ['deco', '演出', [[0, 'プログラムだけ(1万円)'], [1, '司会と照明(3万円)'], [2, '照明と共演の合唱団(6万円)']]], ['ad', '宣伝', [[0, 'しない'], [50, 'ポスター(1万円)'], [100, 'ポスターと招待状(3万円)']]]];
  const read = () => { const c = Object.fromEntries(sels.map(([k]) => [k, +$('cp-' + k).value])); if (c.hall === 3) c.price = 0; return c; }, car = c => c.hall === 3 ? 0 : truck(S.members.length), due = c => HALLS[c.hall][1] / 2 + car(c), total = c => HALLS[c.hall][1] / 2 + [10000, 30000, 60000][c.deco] + { 0: 0, 50: 10000, 100: 30000 }[c.ad]; /* 予約のときは会場代の半分。残りとトラックは当日 */
  const c = await sheet(`<h2>定期演奏会の計画</h2><p>3月3週の演奏会に向けて、会場を予約します。あとから宣伝を重ねると、お客さんは増えます。</p><div class="form">${sels.map(([k, n, o]) => `<label for="cp-${k}">${n}<select id="cp-${k}">${o.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}</div><p id="cpSum"></p>`, [{ t: 'この計画で予約する', go: 1, v: read }, { t: '体育館で質素に開く', sub: '1万円。足りなければ保護者会が助けてくれる', v: () => ({ hall: 3, price: 0, deco: 0, ad: 0 }) }], () => {
    const show = () => { const c = read(); $('cpSum').innerHTML = `<b>今払う予約金 ${yen(total(c))}</b>${due(c) ? `<br>当日に払う分 ${yen(due(c))}(会場代の残りとトラック。入場料や寄付で取り返せます)` : ''}<br>部のお金 ${yen(S.money)}${total(c) > S.money ? `<br><b class="alert">あと${yen(total(c) - S.money)}足りません。会場や演出を見直すか、下の「体育館」を選びましょう。</b>` : ''}${c.hall === 3 && +$('cp-price').value ? '<br>学校の体育館では入場料を取れないので、無料になります。' : ''}<br>今の見込み 約${X.crowd(S, c)}人 / ${HALLS[c.hall][0]}席`; const ok = total(c) <= S.money, go = $('sheetBtns').firstChild; go.disabled = !ok; go.textContent = ok ? 'この計画で予約する' : `あと${yen(total(c) - S.money)}足りません`; }; $('cp-hall').value = S.money < 80000 + truck(S.members.length) + 10000 ? 3 : 0; $('sheetBody').querySelectorAll('select').forEach(s => s.onchange = show); show(); });
  S.concert = c; if (total(c) > S.money) { X.pay(S, '保護者会からの援助', total(c) - S.money); S.trust = Math.max(0, S.trust - 5); await talk([[CAST.parent, 'normal', '足りない分は、保護者会で出しましょう。\nでも先生、来年は早めに\n相談してくださいね。']]); } X.pay(S, '定期演奏会の予約金、演出、宣伝', -total(c)); c.due = due(c); status();
}
const soon = () => { const c = nextContest(); return !!(c && S.song && c.w - S.w <= 4); }; /* 大会が近い(最善手の印で使う) */
const RANDOM = [
  async () => { const m = S.members[X.roll(S, 'r1') * S.members.length | 0], poor = S.money < 12000; await talk([[person(m), 'surprise', '先生、大変です!\n楽器の調子がおかしくて、音が出ません。'], [SENSEI, 'serious', '', [{ best: !poor, t: poor ? '保護者会に修理代をお願いする' : 'すぐ修理に出す(12,000円)', do: () => (poor ? S.trust = Math.max(0, S.trust - 3) : X.pay(S, '楽器の修理', -12000), m.mood = Math.min(100, m.mood + 6), [[person(m), 'smile', 'ありがとうございます!\n大事に使います。']]) }, { best: poor, t: '先生が自分で直してみる(お金はかからないが、失敗もある)', do: () => { const ok = X.roll(S, 'fix') < .55; if (ok) m.mood = Math.min(100, m.mood + 3); else { m.sk[0] = Math.max(0, m.sk[0] - 2); m.mood = Math.max(5, m.mood - 4); } return ok ? [[person(m), 'smile', '音が出ました!\n先生、器用なんですね。']] : [[person(m), 'sad', '……まだ、少し変です。\nなんとか、やってみます。']]; } }]]]); },
  async () => { const l = S.members, a = l[X.roll(S, 'r2') * l.length | 0], b = l.filter(m => m !== a)[X.roll(S, 'r3') * (l.length - 1) | 0]; if (!b) return; await talk([[person(a), 'serious', `${mention(b)}と、練習のしかたで\nけんかになってしまいました。`], [SENSEI, 'normal', '', [{ best: S.unity < 66, t: '2人の話をゆっくり聞く(確実だが、練習の時間がけずれる)', do: () => { [a, b].forEach(m => { m.mood = Math.min(100, m.mood + 5); }); S.piece = Math.max(0, S.piece - 1); return [[person(a), 'smile', '同じことで悩んでいたみたいです。\n話せてよかった。']]; } }, { best: S.unity >= 66, t: '音で確かめよう、と合奏に誘う(うまくいけば、部がまとまる)', do: () => { const ok = X.roll(S, 'duo') < .25 + S.unity / 120; [a, b].forEach(m => m.mood = Math.min(100, Math.max(5, m.mood + (ok ? 7 : -6)))); if (ok) S.unity = Math.min(100, S.unity + 4); return [[person(a), ok ? 'smile' : 'sad', ok ? '吹いてみたら、なんだか\nどうでもよくなりました!' : '……やっぱり、合いません。']]; } }]]]); },
  async () => { S.members.forEach(m => { m.mood = Math.min(100, m.mood + 4); m.tired = Math.max(0, m.tired - 5); }); await talk([[CAST.shop, 'smile', 'がんばってるねえ!\nこれ、商店街からの差し入れだよ。'], [L(), 'smile', 'わあ、ありがとうございます!'], [SENSEI, 'smile', 'みんなでいただきましょう。\nお礼は、いい音で返さないとね。']]); },
  async () => { const m = S.members.filter(m => m.grade === 1 && !m.pro)[0]; if (!m) return; m.sk = m.sk.map(v => Math.min(100, v + 3)); m.mood = Math.min(100, m.mood + 10); await talk([[person(m), 'smile', '先生、聴いてください!\n昨日まで出なかった音が、出たんです!'], [SENSEI, 'smile', 'まあ、きれいな音。\n毎日続けた成果ですね。']]); },
  async () => { // 卒業生が教えに来る
    const a = S.alumni.filter(a => a[3] && S.members.some(m => m.inst === a[1])), g = a[X.roll(S, 'r5') * a.length | 0]; if (!g) return; const l = S.members.filter(m => m.inst === g[1]); l.forEach(m => { m.sk = m.sk.map(v => Math.min(100, v + 1.6)); m.mood = Math.min(100, m.mood + 7); }); S.culture = Math.min(100, S.culture + 1.5);
    await talk([[person(l[0]), 'surprise', `先生、${g[2]}年目に卒業した${g[0]}先輩が\n教えに来てくれました!`], [SENSEI, 'smile', '立派になりましたね。\nさあ、しっかり教わっていらっしゃい。'], [person(l[0]), 'smile', `${PARTS[g[1]]}みんなで、コツを教わりました。\nわたしも、あんな先輩になりたいです。`]]); },
  async () => { await talk([[CAST.principal, 'normal', '宇佐美先生。近所の方から、\n「夕方の音が大きい」と電話があってね。'], [SENSEI, 'normal', '', [{ best: !soon(), t: 'あいさつに回り、練習時間を伝える(練習を1日けずる)', do: () => { S.trust = Math.min(100, S.trust + 4); S.piece = Math.max(0, S.piece - 2); S.unity = Math.max(0, S.unity - 1); return [[CAST.principal, 'smile', '「がんばってね」と\n言ってくれたそうだよ。\n先生、ありがとう。']]; } }, { best: soon(), t: 'しばらく、窓を閉めて練習する(暑くて、疲れる)', do: () => { S.members.forEach(m => { m.mood = Math.max(5, m.mood - 2); m.tired = Math.min(100, m.tired + 5); }); S.trust = Math.min(100, S.trust + 1); return [[CAST.principal, 'normal', 'うむ。暑い時期は、\n体調にも気をつけてあげなさい。']]; } }]]]); },
  async () => { await talk([[CAST.usami, 'normal', X.avgOf(S, 'tired') > 35 ? '宇佐美先生、部員のみんなが、\n授業中に眠そうだったよ。' : '宇佐美先生、もうすぐテストだね。\n部員たち、勉強は大丈夫だろうか。'], [SENSEI, 'normal', '', [{ best: X.avgOf(S, 'tired') >= 35, t: '勉強会を開いてもらう(疲れが取れる。練習は少し減る)', do: () => { S.members.forEach(m => { m.tired = Math.max(0, m.tired - 9); m.mood = Math.min(100, m.mood + 3); }); S.unity = Math.max(0, S.unity - 1); return [[CAST.usami, 'smile', 'まかせてくれ。\n教え合う姿が、とてもよかったよ。']]; } }, { best: X.avgOf(S, 'tired') < 35, t: '練習も勉強も、両方がんばらせる(力は伸びるが、疲れる)', do: () => { S.members.forEach(m => { m.sk = m.sk.map(v => Math.min(100, v + .5)); m.tired = Math.min(100, m.tired + 6); }); return [[CAST.usami, 'sad', 'わかった……。\n無理をしている子がいないか、\nぼくも見ておくよ。']]; } }]]]); },
  async () => { await talk([[CAST.parent, 'normal', '先生、このごろ帰りが遅くて、\n心配している家もあるんです。'], [SENSEI, 'normal', '', [{ best: X.avgOf(S, 'mood') > 55, t: '練習の様子を見に来てもらう(元気のない部だと、逆効果)', do: () => { const ok = X.avgOf(S, 'mood') > 55; S.trust = Math.max(0, Math.min(100, S.trust + (ok ? 5 : -3))); return [[CAST.parent, ok ? 'smile' : 'normal', ok ? 'あの子の、あんな真剣な顔……\n初めて見ました。\nこれからも、応援します!' : '少し、元気がないように見えました。\n正直、心配になりました……。']]; } }, { best: X.avgOf(S, 'mood') <= 55, t: '帰る時間を早める(疲れが取れる。曲の仕上がりは少し下がる)', do: () => { S.members.forEach(m => { m.tired = Math.max(0, m.tired - 8); m.mood = Math.min(100, m.mood + 2); }); S.piece = Math.max(0, S.piece - 2); return [[CAST.parent, 'smile', 'ありがとうございます。\n家でも、よく練習の話をしてくれるんですよ。']]; } }]]]); },
  ...[
  [() => X.has(S, 'big'), async () => { const ps = Object.keys(PARTS).filter(p => S.members.filter(m => m.inst === p).length >= 3), p = ps[X.roll(S, 'r8') * ps.length | 0]; if (!p) return; const l = S.members.filter(m => m.inst === p), a = l[0], pl = [...l].sort((x, y) => X.skill(y) - X.skill(x))[0]; await talk([[person(a), 'sad', `先生、${PARTS[p]}パートの中で、\n練習に来る人と来ない人がいて、\n空気が悪くなっています。`], [SENSEI, 'normal', '', [{ best: pl.mood >= 55, t: 'パートリーダーに任せる(リーダーが元気なら、自分たちで解決する)', do: () => { const ok = pl.mood >= 55; l.forEach(m => m.mood = Math.min(100, Math.max(5, m.mood + (ok ? 5 : -5)))); if (ok) S.culture = Math.min(100, S.culture + 1); return [[person(pl), ok ? 'smile' : 'sad', ok ? 'みんなで、練習の約束を決めました。\n自分たちで決めると、守れそうです。' : 'すみません……。\nわたしも、余裕がなくて。\nうまく、まとめられませんでした。']]; } }, { best: pl.mood < 55, t: '先生がパート全員と話す(今週の声かけを使う)', do: () => { S.spoke = true; l.forEach(m => m.mood = Math.min(100, m.mood + 4)); return [[person(a), 'smile', '先生が聞いてくれて、\nみんな、言いたいことを言えました。']]; } }]]]); }],
  [() => X.has(S, 'big'), async () => { const l = S.members.filter(m => m.grade === 1); if (l.length < 4) return; const poor = S.money < 30000; await talk([[person(l[0]), 'normal', '先生、楽器が足りなくて、\n1年生は順番待ちなんです。\n吹ける時間が、少なくて……。'], [SENSEI, 'normal', '', [{ best: poor || S.money >= 150000, t: poor ? '卒業生に、使っていない楽器を借りる' : '中古の楽器を買う(30,000円)', do: () => { if (poor) S.trust = Math.max(0, S.trust - 2); else X.pay(S, '中古の楽器', -30000); l.forEach(m => m.mood = Math.min(100, m.mood + 6)); return [[person(l[0]), 'smile', '自分の楽器だ……!\n毎日、みがきます!']]; } }, { best: !poor && S.money < 150000, t: '先輩と交代で使わせる(お金はかからない。先輩との仲が深まる)', do: () => { l.forEach(m => m.mood = Math.max(5, m.mood - 3)); S.unity = Math.min(100, S.unity + 3); return [[person(l[0]), 'normal', '先輩が、吹き方を見せてくれました。\nでも、もっと吹きたいです。']]; } }]]]); }],
  [() => X.has(S, 'hope'), async () => { const m = S.members.filter(x => x.trait === 'shy' || x.trait === 'mood')[0] || S.members[0]; await talk([[person(m), 'sad', '先生、最近、楽しく吹けていない気がします。\n金賞のためだけに、\n吹いているみたいで……。'], [SENSEI, 'serious', '', [{ best: !soon(), t: '何のために吹くのか、みんなで話す(やる気が戻る。練習は1日つぶれる)', do: () => { S.members.forEach(x => x.mood = Math.min(100, x.mood + 5)); S.culture = Math.min(100, S.culture + 1); S.piece = Math.max(0, S.piece - 2); return [[person(m), 'smile', '「聴いた人に、元気を届けたい」\nみんな、同じことを考えていました。']]; } }, { best: soon(), t: '今は結果を出す時だ、と伝える(曲は進む。傷つく部員もいる)', do: () => { S.piece = Math.min(100, S.piece + 2); S.members.forEach(x => { if (x.trait === 'shy' || x.trait === 'mood') x.mood = Math.max(5, x.mood - 6); }); return [[person(m), 'normal', '……はい。\nやるだけ、やってみます。']]; } }]]]); }],
  [() => X.has(S, 'chased'), async () => { const m = [...S.members].sort((a, b) => X.skill(b) - X.skill(a))[0]; await talk([[person(m), 'sad', '先生、急に音が出なくなりました。\n吹き方が、わからなくなって……。\nみんなの期待が、こわいです。'], [SENSEI, 'normal', '', [{ best: true, t: '基礎に戻ろう。一緒にロングトーンをする(今週の声かけを使う)', do: () => { S.spoke = true; m.mood = Math.min(100, m.mood + 8); m.sk[0] = Math.min(100, m.sk[0] + 1.5); return [[person(m), 'smile', '一音だけなら、吹けました。\nここから、やり直します。']]; } }, { t: '何日か、楽器からはなれて休ませる(疲れが取れる。指は少しなまる)', do: () => { m.tired = Math.max(0, m.tired - 30); m.mood = Math.min(100, m.mood + 4); m.sk[3] = Math.max(0, m.sk[3] - 1); return [[person(m), 'normal', '休んだら、また吹きたくなりました。\n少し、指が重いですけど。']]; } }]]]); }],
  [() => S.y >= 2, async () => { const m = S.members.filter(x => x.grade === 1)[X.roll(S, 'r9') * 3 | 0]; if (!m) return; await talk([[person(m), 'normal', '先生、どうしたら\n先輩みたいな音になりますか?'], [SENSEI, 'smile', '', [{ best: m.mood >= 45, t: '毎日のロングトーンよ(よく伸びるが、地味でつらい)', do: () => { m.sk[0] = Math.min(100, m.sk[0] + 3.5); m.mood = Math.max(5, m.mood - 4); return [[person(m), 'smile', '地味だけど、やってみます。\n先輩も、毎朝やっていました。']]; } }, { best: m.mood < 45, t: '好きな演奏を、たくさん聴くこと(楽しいが、伸びはゆっくり)', do: () => { m.sk[4] = Math.min(100, m.sk[4] + 1.2); m.mood = Math.min(100, m.mood + 4); return [[person(m), 'smile', '帰ったら、さっそく聴きます!\nおすすめ、教えてください。']]; } }]]]); }],
  [() => S.y >= 3, async () => { await talk([[CAST.usami, 'normal', '宇佐美先生、今週は研修で\n学校にいない日があるそうだね。\n練習は、どうしようか。'], [SENSEI, 'normal', '', [{ best: S.culture >= 35, t: '部長に任せる(部の文化が育っていれば、うまくいく)', do: () => { const ok = S.culture >= 35; if (ok) S.culture = Math.min(100, S.culture + 1.5); else S.unity = Math.max(0, S.unity - 3); S.members.forEach(m => m.mood = Math.min(100, Math.max(5, m.mood + (ok ? 3 : -2)))); return [[L(), ok ? 'smile' : 'sad', ok ? '先生がいなくても、\nいつもどおり練習できました!' : 'すみません……。\nおしゃべりが多くなってしまって。']]; } }, { best: S.culture < 35, t: '桐島先生に見てもらう(確実。練習は軽めになる)', do: () => { S.members.forEach(m => m.tired = Math.max(0, m.tired - 6)); return [[CAST.usami, 'smile', '音楽はくわしくないけれど、\nみんな、いい顔で吹いていたよ。\n早めに帰らせておいた。']]; } }]]]); }],
  [() => true, async () => { const l = S.members.filter(m => m.mood >= 30 && S.plan?.ens !== X.taste(m).want), m = l[X.roll(S, 'r10') * l.length | 0]; if (!m) return; const t = X.taste(m).want, n = X.fans(S, t), poor = S.tunes[t] == null && S.money < 5000; await talk([[person(m), 'normal', `先生、お願いがあります。\n「${TUNES[t].name}」を、\nいつか吹いてみたいんです。`], [SENSEI, 'normal', '', [{ best: !poor && !soon(), t: `今週の合奏で、少し取り上げる(${S.tunes[t] == null ? '楽譜代5,000円。' : ''}大会の曲は少し遅れる)`, do: () => { if (poor) return [[SENSEI, 'sad', 'ごめんなさい。\n今は、楽譜を買うお金がないの。'], [person(m), 'normal', 'そうですか……。\nいつか、お願いします。']]; if (S.tunes[t] == null) { S.tunes[t] = 0; X.pay(S, `楽譜「${TUNES[t].name}」`, -5000); } S.tunes[t] = Math.min(100, S.tunes[t] + 12); S.piece = Math.max(0, S.piece - 2); S.members.forEach(x => { const a = X.taste(x); x.mood = Math.min(100, x.mood + (a.want === t ? 8 : a.kind === TUNES[t].kind ? 2 : 0)); }); return [[person(m), 'smile', `やった! ありがとうございます!\n${n > 1 ? `同じ曲をやりたい人が、ほかに${n - 1}人いたんです。` : '家で、ずっと聴いていた曲なんです。'}`]]; } }, { best: poor || soon(), t: '今は、目の前の曲に集中しよう(本人は少しがっかりする)', do: () => { m.mood = Math.max(5, m.mood - 4); return [[person(m), 'normal', '……はい。\n大会が終わったら、またお願いします。']]; } }]]]); }],
  [() => S.y >= 2 && !X.spur(S), async () => { const T = Math.round(S.members.reduce((a, m) => a + m.tired, 0) / S.members.length); await talk([[CAST.rival, 'normal', '北嶺高校の氷室です。\n今度の休みに、合同練習をしませんか。\nおたがい、良いしげきになると思います。'], [SENSEI, 'normal', '', [{ best: T <= 34, t: `受ける(疲れ+14、やる気+7、3週間は練習の効果アップ。今の疲れ${T})`, do: () => { X.joint(S); return [[L(), 'surprise', '北嶺の音、すごかったです……。\nとなりで吹いて、鳥肌が立ちました。'], [L(), 'serious', 'くやしいけど、目標が見えました。\n先生、練習しましょう!'], [SENSEI, 'smile', 'みんな、くたくたね。\nでも、目の色が変わったわ。']]; } }, { best: T > 34, t: '今回は見送る(変化なし。疲れているときは、こちらが安全)', do: () => [[CAST.rival, 'normal', 'そうですか。\nでは、また声をかけます。'], [SENSEI, 'normal', '今は、自分たちの足もとを\n固めるときね。']] }]]]); status(); }],
  [() => S.alumni.length >= 3, async () => { S.members.forEach(m => m.mood = Math.min(100, m.mood + 3)); await talk([[L(), 'smile', '先生、卒業した先輩から\n手紙が届きました!\n「定期演奏会、必ず行きます」って。'], [SENSEI, 'smile', 'うれしいわね。\n聴かせたい音が、また1つ増えたわ。']]); }],
  ].map(([ok, f]) => Object.assign(f, { ok })),
];
const once = async (k, f) => { if (S.done[k]) return; await f(); S.done[k] = 1; status(); };
async function chooseFee() { S.fee = await sheet(`<h2>今年の部費を決める</h2><p>1人が毎月払うお金です。高いほど部は助かりますが、部員の負担になり、やる気に響きます。</p>${S.y > 1 ? list([['部のお金', yen(S.money)], ['去年の部費', yen(S.fee)]]) : ''}`, [[1500, '月1,500円', 'やる気が下がりにくく、入部も増える。お金はきびしい'], [2000, '月2,000円', 'ほどほど。はじめての人におすすめ'], [2500, '月2,500円', 'お金に余裕。やる気が下がりやすく、入部も減る']].map(([v, t, sub]) => ({ v, t, sub, go: v === (S.y > 1 ? S.fee : 2000) }))); }
async function budget() {
  const n = S.members.length, id = await sheet(`<h2>今年の予算会議</h2><img class="wide" src="art/ev_budget.webp" alt=""><p>お金の使い道の方針を、1つ決めます。1年間変えられません。</p>${S.closed?.length ? `<h3>去年の決算</h3>${book(S.closed.at(-1))}` : ''}${list([['今のお金', yen(S.money)]])}`, Object.entries(BUDGETS).map(([v, b]) => { const y = b.yen + (b.per || 0) * n; return { v, t: b.name, sub: `${y ? yen(y) : '0円'}。${b.text}`, go: v === 'save', off: y > 0 && y > S.money }; })); X.setBudget(S, id); status();
}
async function newYear() {
  const l = X.lead(S), n = S.members.length; const h = S.history.at(-1) || {}, top = h.div === 'open' && h.i === 3, hope = top && h.medal === '金賞' ? '去年の金賞は、先輩たちの音です。\n今年は、わたしたちの音で\n取りに行きます。' : top ? '全国の舞台、忘れられません。\n今年こそ、金賞を取りたいです。' : h.i >= 2 ? '支部大会まで行けたんです。\n今年は、その先へ行きましょう!' : h.quit >= 3 ? '去年は、やめてしまった仲間もいました。\n今年は、だれも置いていきたくないです。' : h.sat >= 70 ? '定期演奏会の拍手、まだ耳に残っています。\n今年は、大会でもあの拍手をもらいたいです。' : '新入生、たくさん来てくれるといいな。\n今年は、去年より上へ行きましょう!';
  await talk([[person(l), 'normal', [`先生、${S.y}年目の春ですね。\n先輩たちがいなくなって、\n今は${n}人です。`, `先生、おはようございます。\n卒業式のあとの音楽室は、広いですね。\n今は${n}人です。`, `先生、${S.y}年目が始まりますね。\n先輩の席が空いて、今は${n}人。\nまだ、少し慣れません。`][S.y % 3]], [SENSEI, 'normal', ['静かになりましたね。\nでも、残してくれたものがあります。', '席は空いても、音は残っているわ。\nあなたたちの中にね。', 'さびしいのは、いい1年だった証拠よ。\nさあ、次の1年を始めましょう。'][(S.y + 1) % 3]], [person(l), 'smile', hope]]);
  await talk([[CAST.principal, 'normal', top ? '宇佐美先生、全国大会とは、学校の誇りだよ。\n予算も、できるだけのことはした。\nただ、生徒の体には気をつけてあげなさい。' : S.history.at(-1)?.total >= 60 ? '宇佐美先生、去年は見事だった。\n街でも、よく声をかけられるよ。\n今年の予算だ。大切に使ってほしい。' : '宇佐美先生、今年の予算が決まったよ。\n多くはないが、期待しているからね。']]);
  await chooseFee(); await budget(); toast(`${S.y}年目が始まった`);
}
const ARCTALK = {
  junior: () => [[L(), 'normal', '先生、新入生に教えるのって、\n自分が吹くより難しいですね。'], [SENSEI, 'smile', '教えると、自分の音も見えてくるものよ。\nただ、気持ちの差には気をつけてね。'], [CAST.usami, 'normal', '上級生と1年生で、\nやる気に差が出やすい時期だ。\nぼくも、よく見ておくよ。']],
  big: () => [[L(), 'surprise', '先生、音楽室がせまいです!\nいすが足りません。'], [SENSEI, 'smile', 'うれしい悩みね。\nでも、わたし1人では\n全員を見きれなくなってきたわ。'], [CAST.usami, 'normal', '人が増えると、小さなもめごとも増える。\nパートリーダーたちの力を借りよう。']],
  hope: () => [[CAST.principal, 'smile', '宇佐美先生、すごいじゃないか。\n街じゅうが、うちの吹奏楽部の\n話をしているよ。'], [CAST.principal, 'normal', '取材や式典の話も来ている。\nただ、生徒たちの負担に\nならないようにね。'], [L(), 'serious', '期待されるのは、うれしいです。\nでも、舞台で足がふるえる\n1年生もいます……。']],
  crown: () => [[L(), 'normal', '先生。金賞を取ったら、\nぜんぶ終わりだと思っていました。\nでも、まだ吹きたいんです。'], [SENSEI, 'smile', 'わたしもよ。\n金賞は、いちばん高い山の頂上。\nでも、頂上からは、次の山が見えるの。'], [CAST.principal, 'smile', '入学希望の中学生から、\n問い合わせが止まらないんだ。\n「あの部で吹きたい」とね。'], [CAST.shop, 'smile', '先生、今度は街のみんなを、\nいちばん大きいホールに連れていってくれよ!'], [SENSEI, 'serious', '勝つための音から、\n残していく音へ。\nここからが、本当の10年ね。']],
  chased: () => [[CAST.rival, 'serious', '全国出場、おめでとうございます。\n次は、わたしたちが追う番です。\nあなたたちの演奏は、すべて研究します。'], [SENSEI, 'serious', '追われる立場になったのね。\n去年と同じことをしていては、勝てないわ。'], [L(), 'normal', '全国のあと、気がぬけている部員もいます。\nもう一度、火をつけないと。']],
};
const goals = () => list(X.beyond(S).map(g => [`${g.ok ? '★' : '☆'} ${g.name}<br><small>${g.text}</small>`, g.ok ? 'かなえた' : '']));
async function arcIntro(k, n) { await talk(ARCTALK[k]()); await sheet(`<h2>物語 第${n}章「${ARCS[k].name}」</h2><p>部が育って、<b>新しい難しさ</b>が出てきました。</p><p>${ARCS[k].hard}</p>${k === 'hope' ? '<p>新しい依頼:テレビの取材、県の記念式典、中学生の見学会</p>' : ''}${k === 'crown' ? `<h3>金賞のその先 6つの目標</h3>${goals()}<p><small>上の「歩み」で、いつでも見られます。4つ以上かなえると、10年の終わりに特別な結末になります。</small></p>` : ''}`, [{ t: '受けて立つ', v: 1, go: 1 }]); }
const EVART = ['welcome', 'spring', 'junior', 'baseball', 'summer', 'culture', 'senior', 'city', 'element', 'xmas', 'joint', 'gradu']; /* 行事の絵がある行事 */
async function offer(e) { const c = CLIENTS[e.id], who = CAST[c[0]]; await talk([[who, 'normal', c[1]]]); S.accept[e.id] = await sheet(`<h2>演奏の依頼が来ました</h2><img class="wide" src="art/ev_offer.webp" alt=""><p><b>${X.weekName(e.w)}(来週末) ${e.name}</b><br>${e.text}</p>${list([['喜ばれる曲', e.like.join('、')], ...(X.wish(S, e) ? [[e.best ? '定番の曲' : '今年のリクエスト', TUNES[X.wish(S, e)].name]] : []), ['謝礼', e.pay ? yen(e.pay) : 'なし'], ['運搬費', yen(-e.car)], ['得られるもの', [e.trust && '地域の信頼', e.image && '部のイメージ', e.rep && '評判', e.skill && '表現力'].filter(Boolean).join('、')]])}`, [{ t: '引き受ける', v: true, go: 1 }, { t: '今回は断る', sub: '地域の信頼が少し下がる。行事の週は、準備で練習の効き目が2割下がる', v: false }]) || (X.decline(S), false); await talk([S.accept[e.id] ? [who, 'smile', c[2]] : [who, 'sad', c[3]]]); }
async function begin() { if (!demo) grown();
  setBusy(true); status(); const w = S.w; cueN = 0;
  if (w >= 48) return finale();
  if (w === 0 && S.y > 1) await once('story', newYear);
  if (w === 0 && S.y === 1) await once('story', async () => {
    await talk([[HINATA, 'sad', 'あの……新しい顧問の先生ですか?'], [SENSEI, 'normal', '宇佐美 かおりです。今日から、\nひだまり高校の吹奏楽部を受け持ちます。\n部員は、これで全員かしら?'], [HINATA, 'sad', 'はい、6人です。\n去年は、大会にも出られませんでした。'], [HINATA, 'serious', 'それでも、わたし……\n全国大会に行ってみたいんです。\nおかしいですか?'],
      [SENSEI, 'serious', '', [{ best: true, t: 'おかしくない。まず一音から育てよう', do: () => { S.members.forEach(m => { m.sk[0] += 2; m.mood += 3; }); return [[SENSEI, 'smile', 'おかしくないですよ。\n大きな夢ほど、\n最初の一音が大切なの。'], [HINATA, 'smile', 'はい! 基礎練習、\nわたしが声をかけてみます!']]; } }, { t: 'まず1曲、楽しく吹こう', do: () => { S.members.forEach(m => m.mood += 8); S.image += 3; return [[SENSEI, 'smile', 'その前に、1曲楽しく吹きましょう。\n楽しそうな部には、人が集まるものよ。'], [HINATA, 'smile', '……久しぶりです、そういうの。\n新入生にも聴いてほしいな。']]; } }]]]);
    await chooseFee();
    await sheet('<h2>1年の進め方</h2><p>1. 個人練習、パート練習、合奏は、毎週すべて行います。先生は、<b>どれに力を入れるか</b>を決めます。<br>2. <b>個人 → パート → 合奏</b>と、週ごとに重点を進めると効果が上がります。同じ重点が続くと、慣れて伸びにくくなります。<br>3. <b>やる気が高いほど練習量が増え</b>、よく身につきます。 元気のない部員には「!」が出ます。押して声をかけてください(週に1人)。<br>4. 新入部員が来るのは4月3週だけ。来週末には歓迎演奏があります。</p>', [{ t: '始める', v: 1, go: 1 }]);
  });
  while ((S.arcSeen || 0) < (S.arc || []).length) { await arcIntro(S.arc[S.arcSeen || 0], (S.arcSeen || 0) + 2); S.arcSeen = (S.arcSeen || 0) + 1; save(); }
  if (w === WHEN.join) await once('join', async () => { const how = await sheet('<h2>今日は入部の日</h2><img class="wide" src="art/ev_join.webp" alt=""><p>新入生の楽器を、どの方針で決めますか。</p>', [{ t: 'バランスよく', sub: '足りないパートから順に補う', v: 'even', go: 1 }, { t: '木管を厚く', sub: 'フルート、オーボエ、クラリネット、ファゴット、サックス', v: 'wood' }, { t: '金管を厚く', sub: 'トランペット、ホルン、トロンボーン、ユーフォニアム', v: 'brass' }, { t: '低音と打楽器を厚く', sub: 'チューバ、コントラバス、打楽器。響きとリズムの土台', v: 'base' }]), r = X.join(S, how); await sheet(`<h2>新入部員がやってきた</h2><p class="big">${r.n}人</p>${list(r.rows.map(([a, b]) => [a, (b < 0 ? '' : '+') + +b.toFixed(1)]))}<p>経験者は${r.pro}人。次に部員が入ってくるのは、来年の4月です。</p>`, [{ t: '音楽室に迎える', v: 1, go: 1 }]); stage(); toast(`${S.members.length}人の吹奏楽部になった`); });
  if (w === WHEN.song) { await once('song', () => chooseSong()); if (S.div === 'open') await once('kadai', chooseKadai); }
  if (w === WHEN.team) { await once('team', chooseTeam); await once('camp', planCamp); }
  if (w === X.STUDY && S.members.some(m => m.grade === 3)) await once('retire', askRetire);
  if (w === WHEN.concert - 2 && S.members.some(m => m.away)) await once('back', async () => { const l = X.comeBack(S); stage(); await talk([[person(l[0]), 'smile', '先生、ただいま戻りました!\n定期演奏会、3年生も一緒に\n吹かせてください。'], [SENSEI, 'smile', 'おかえりなさい。\n最後の舞台、みんなで作りましょう。']]); toast(`3年生${l.length}人が戻ってきた`); });
  if (w === WHEN.fall) { await once('fallPlan', planAutumn); await once('marchPlan', planMarch); }
  if (w === WHEN.cd && X.cdOk(S)) await once('cd', offerCd);
  if (w === WHEN.clinic) await once('clinic', offerClinic);
  if (S.y === 7 && w === WHEN.clinic + 2) await once('outlook', outlook7);
  if (w === WHEN.leader) await once('leader', chooseLeader);
  if (w === WHEN.plan) await once('plan', planConcert);
  if (w === WHEN.ens) await once('ens', enterEns);
  for (const e of X.events(S)) if (e.w === w + 1 && !e.must && S.accept[e.id] === undefined) await offer(e);
  if (w > 3 && w < 46 && !S.done['r' + w] && X.roll(S, 'rand') < .2) await once('r' + w, () => { const l = RANDOM.map((_, i) => i).filter(i => i !== S.lastR && (!RANDOM[i].ok || RANDOM[i].ok())), i = l[X.roll(S, 'which') * l.length | 0]; S.lastR = i; return RANDOM[i](); });
  if (w === WHEN.camp && S.camp && !S.done.camped) { save(); if (await campWeek()) { S.done.camped = 1; status(); await weekend(); await endOfWeek(); return begin(); } }
  await coach(); save(); setBusy(false); status();
}
// 卒業の前に、3年生の3年間をふり返る
async function lookBack(third) {
  if (!third.length) return; grown(); const up = m => Math.round(X.skill(m)) - m.first, best = [...third].sort((a, b) => up(b) - up(a))[0], f = best.feats || [];
  await talk([[person(best), 'normal', `先生。入部した日の音、\n覚えていますか。\n腕前は${best.first}しかなかったんです。`], [person(best), 'smile', f.length ? `「${f.at(-1)[2].replace(/(ようになった|になった|を見つけた)$/, '')}」……\n昔のわたしが聞いたら、\nきっと信じません。` : '少しずつでも、\n昨日よりいい音になる。\nそれが楽しかったんです。'], [person(best), 'smile', '毎日の練習は地味だったけど、\n全部、今の音につながっていました。\n続けてよかったです。']]);
  await sheet(`<h2>3年生の3年間</h2><img class="wide" src="art/ev_board.webp" alt=""><p>卒業していく${third.length}人が、入部してから積み上げたものです。</p>${list(third.map(m => [`<b>${m.name}</b>(${PARTS[m.inst]})<br><small>できるようになったこと ${(m.feats || []).length}個${(m.feats || []).length ? ` 最後は「${m.feats.at(-1)[2]}」` : ''}</small>`, `腕前 ${m.first} → ${Math.round(X.skill(m))}`]))}<p>いちばん伸びたのは${mention(best)}(+${up(best)})。<b>上手な人ほど、地味な練習を続けた人でした。</b></p>`, [{ t: '送り出す', go: 1, v: 1 }]);
}
async function finale() {
  const third = S.members.filter(m => m.grade === 3), l = X.lead(S), next = S.members.find(m => m.lead && m.grade < 3) || S.members.filter(m => m.grade < 3)[0], hero = third.find(m => m.hero), last = hero || third.find(m => m.id === l.id) || third[0];
  if (S.history.at(-1)?.y !== S.y) {
    if (last) await talk(hero ? [[HINATA, 'normal', '先生。最初の日のこと、覚えていますか。\n「おかしいですか」って聞いたわたしに、\n先生は笑わずに答えてくれました。'], [HINATA, 'smile', '6人だった部が、こんなに\nにぎやかになって……。\nわたしの夢は、後輩に預けます。'], ...(next ? [[person(next), 'sad', '先輩……。'], [person(next), 'serious', '必ず、つないでいきます。\n見ていてください!']] : []), [SENSEI, 'smile', '卒業、おめでとう。\nいつでも、音楽室に帰っていらっしゃい。']] : [[person(last), 'smile', '先生、3年間ありがとうございました。\n最後の1年が、いちばん楽しかったです。'], ...(next ? [[person(next), 'sad', '先輩……。'], [person(next), 'smile', '来年は、わたしたちが引っぱります。\n必ず、もっと上へ行きます!']] : [])]);
    X.closeYear(S); save();
  }
  const r = X.report(S), t = r.total;
  await sheet(`<h2>${S.y}年目の成績表</h2><p class="big">${t}点</p><p>${t >= 75 ? '県内で知らない人のいない部になりました。' : t >= 60 ? '堂々とした1年でした。' : t >= 45 ? '手ごたえのある1年でした。来年が楽しみです。' : t >= 32 ? '確かな土台ができました。' : '悔しさの残る1年。でも、種はまかれました。'}${S.history.length > 1 ? `去年より${sg(t - S.history.at(-2).total)}点。` : ''}</p>${list(r.rows.map(([n, v, m, x]) => [`${n}(${x})`, `${Math.round(v)} / ${m}`]))}`, [{ t: '卒業式へ', v: 1, go: 1 }]);
  await lookBack(third);
  if (S.y === YEARS && !S.over) { const v = await theEnd(); if (v === 'new') return restart(); S.over = 1; S.certAt = avgOf10(); save(); stage(); V.setMode('idle'); }
  const G = X.nextYear(S);
  await sheet(`<h2>${G.out.length}人が卒業しました</h2><p>${G.out.map(m => `${m.name}(${PARTS[m.inst]})`).join('、') || '今年の卒業生はいません。'}</p>${list([['残った部員', `${S.members.length}人`], ['部全体の力', G.drop > .05 ? `−${G.drop.toFixed(1)}` : G.drop < -.05 ? `+${(-G.drop).toFixed(1)}` : '変わらず', G.drop > .05 ? 'minus' : ''], ['まとまり', `${Math.round(S.unity)}からの出発`], ['部の文化', Math.round(S.culture)], ...G.got.map(([n, v]) => [n, yen(v)]), ...(G.worn.length ? [['古くなった楽器', G.worn.join('、')]] : [])])}<p>部の文化が育っているほど、まとまりが残り、新入生も早く力をつけます。</p>`, [{ t: `${S.y}年目へ`, v: 1, go: 1 }]);
  save(); stage(); V.setMode('idle'); open(null); return begin();
}
async function theEnd() {
  const [name, text] = X.ending(S); { const h = S.concert ? concertHall() : ['civic', { fill: .9 }]; stage(h[0], X.active(S), false, h[1]); } V.setMode('rest');
  await talk([[SENSEI, 'normal', '(10年か。\nあの日、音楽室には6人しかいなかった)'], [HINATA, 'smile', '先生、写真を撮りますよ!\n卒業生も、みんな入って!'], [SENSEI, 'smile', '……いい音の、10年だったわ。']]);
  await sheet(`<h2>${name}</h2><p>${text}</p><p class="note">結末「${X.ROUTES[X.route(S)].name}」</p>${S.champ ? `<h3>金賞のその先(${X.beyond(S).filter(g => g.ok).length}/${X.beyond(S).length})</h3>${goals()}` : ''}${list(S.history.map(h => [`${h.y}年目 ${outcome(h)}`, `${h.total}点`]))}`, [{ t: '先生への賞状を受け取る', v: 1, go: 1 }]);
  A.fanfare?.(true); setTimeout(() => celebrate(2), 300);
  { const g = avgOf10(); await talk([[CAST.board, 'normal', '宇佐美先生。\nひだまり市の教育委員会から、\nお伝えしたいことがあって来ました。'], [CAST.board, g >= 58 ? 'smile' : 'normal', g >= 58 ? '10年間、本当にすばらしい歩みでした。\n街の人が、吹奏楽部の話をするとき、\nみんな笑顔になるんですよ。' : '10年間、部を守り、育ててこられました。\n生徒たちの音は、この街の宝です。'], [SENSEI, 'smile', '……ありがとうございます。\n生徒たちが、がんばってくれました。']]); }
  S.cert = cert(); S.route = X.route(S); { const l = seenEnds(); if (!l.includes(S.route)) try { localStorage.setItem(ENDKEY, JSON.stringify([...l, S.route])); } catch {} } save(); await gather(S.route); await credits(S.route); await after(S.route);
  return sheet(S.cert, [{ t: '11年目も、この部を続ける', sub: '賞状はそのまま。部の歩みは続きます', v: 'on', go: 1 }, { t: 'はじめから遊ぶ', sub: '新しい6人の部で、1年目の4月から', v: 'new' }]);
}
/* 7年目:このまま進むと、どんな10年後になりそうか。副顧問が見通しを話す */
async function outlook7() {
  const r = X.outlook(S), tip = { A: '金賞をねらいながら、\n部員の顔も見ていきましょう。\n両方そろえば、最高の10年です。', B: '強くなりました。ただ、\nやめた部員や、元気のない部員が\n気になります。休みと声かけを。', C: '街の人が、この部を好きでいてくれます。\n行事を続ければ、街の宝物に。\n大会も、まだあきらめずに。', D: '卒業生が、笑って巣立っています。\nさらに上をめざすなら、\n大会か、街の行事か、どちらかに力を。', E: '部員が少ないままです。\n勧誘と、部のイメージづくりで、\n仲間を増やしませんか。' }[r];
  await talk([[CAST.usami, 'normal', '先生、7年目ですね。\nあと3年で、10年の区切りです。'], [CAST.usami, 'smile', `このまま進むと、10年後は\n「${X.ROUTES[r].name}」\nと呼ばれる部になりそうです。`], [CAST.usami, 'normal', tip], [SENSEI, 'normal', '(あと3年。\nどんな部にしたいか、決めるのは、わたしだ)']]);
}
/* エンディングの前:お世話になった人たちと卒業生が、音楽室に集まってくる */
async function gather(r = S.route || X.route(S)) {
  const al = S.alumni, old = (a, k) => ({ ...person({ id: 900 + k, inst: a[1], name: a[0], style: (a[0].charCodeAt(0) + k) % 6, grade: 3 }), name: `${a[2]}年目の卒業生 ${a[0]}` }), fam = n => n.split(' ')[0];
  const glad = al.filter(a => a[3] && a[0] !== HINATA.name), a1 = glad[0], a2 = glad[Math.floor(glad.length / 2)], a3 = al.find(a => !a[3]), n = al.length;
  if (r !== 'A') { const sad = al.find(a => !a[3]) || a1, o1 = a1 && old(a1, 1), o2 = a2 && old(a2, 2), o3 = sad && old(sad, 3), opt = (c, l) => c ? l : [];
    if (r === 'C') { stage('summer'); V.setMode('ensemble'); A.stop(.6); toast('夏まつりの夜\nひだまり商店街', 2400 / speed); await wait(2200); A.applause(85);
      await talk([[CAST.shop, 'smile', '先生! 今年も、まつりのトリは\n吹奏楽部だ。\n街じゅうが、待っていたよ。'], [CAST.hall, 'smile', 'この10年、公民館の演奏会は、\n毎回、席が足りなくなりました。\nうれしい悲鳴ですよ。'], [CAST.momoi, 'smile', '子どもたちが、まねをして\n指揮をふるんです。\nあの音が、街の子守歌になりました。'], [CAST.parent, 'smile', '金賞の賞状は、ありません。\nでも、子どもたちは、\n街じゅうから拍手をもらいました。'],
        [CAST.principal, 'smile', '宇佐美先生。この街ぜんぶが、\nこの部の応援団だ。\nこれ以上の賞が、あるかね。'], ...opt(o1, [[o1, 'smile', '卒業しても、まつりの日は\nかならず帰ってきます。\nここが、わたしの街の音だから。']]), [HINATA, 'smile', '先生。全国には、届きませんでした。\nでも、見てください。\nこんなにたくさんの人が、待っていてくれます。'], [SENSEI, 'sad', '(……ちょうちんの明かりが、にじんで見える)']]);
      A.cheer(true); celebrate(2); toast('「アンコール! アンコール!」', 3200 / speed); await wait(3000);
      return talk([[L(), 'smile', '先生、もう1曲!\n街のみなさんが、呼んでいます。'], [SENSEI, 'smile', 'ええ。\n……この街のために、もう1曲。']]); }
    stage('room', r === 'E' ? X.active(S).slice(0, 12) : X.active(S)); V.setMode('rest'); A.stop(.6); toast('定期演奏会のあと\n夕方の音楽室', 2400 / speed); await wait(2200);
    if (r === 'B') return talk([[L(), 'normal', '先生。トロフィー、\n棚に入りきらなくなりましたね。'], [SENSEI, 'normal', '(金色のトロフィーが、夕日に光っている。\nそれなのに、音楽室は、しずかだ)'], [CAST.principal, 'smile', '全国大会の金賞。\n学校の誇りだよ、宇佐美先生。'], [CAST.rival, 'serious', '強かった。完敗です。\n……でも、あなたたちの音は、\n少し、苦しそうにも聞こえました。'], [CAST.usami, 'sad', '卒業生にも、声をかけたんです。\nでも……来てくれたのは、少しだけでした。'],
      ...opt(o3, [[o3, 'sad', '勝つための、3年間でした。\n金賞は、うれしかった。\nでも、楽しかったかと聞かれると……'], [o3, 'normal', 'それでも、先生に会いに来ました。\nあの音だけは、本物だったから。']]), [HINATA, 'sad', '先生。\n勝ったのに、少しさびしいですね。'], [SENSEI, 'sad', '(去っていった顔が、浮かぶ。\nわたしは、急ぎすぎたのかもしれない)'], [HINATA, 'smile', 'だから、次の10年は、\nみんなで笑って吹きましょう。\n金賞も、笑顔も、両方です。'], [SENSEI, 'smile', '……ええ。\nもう一度、長い音から始めましょう。']]);
    if (r === 'D') { await talk([[CAST.usami, 'smile', '先生、今日はお客さんです。\nどうしても、自分の口から\n伝えたいそうで。'], ...opt(o1, [[o1, 'smile', '先生。わたし、先生になりました。\n春から、となり町の中学校で、\n吹奏楽部の顧問です。'], [SENSEI, 'surprise', '……まあ!'], [o1, 'smile', '部員は、6人だそうです。\n……あの日の先生と、同じですね。']]), ...opt(o2 && o2 !== o1, [[o2, 'smile', 'わたしは、街の楽団で吹いています。\n後輩たちを、いつでも\n教えに来ますよ。']]), [CAST.shop, 'smile', '卒業した子が、店の前を通るたびに\nあいさつしてくれるんだ。\nいい子たちを、育てたねえ。'], [CAST.principal, 'smile', '金賞より、むずかしいことを\nやりとげたのかもしれないね。\n人を、育てたのだから。'],
        [HINATA, 'smile', '先生が教えてくれたのは、\n楽器だけじゃありませんでした。\n音は、人から人へ渡せるんですね。'], [SENSEI, 'sad', '(……だめね。\n今日は泣かないと、決めていたのに)']]); A.applause(70); celebrate(1); toast('「先生、ありがとうございました!」', 3000 / speed); await wait(2800);
      return talk([[SENSEI, 'smile', 'ええ。……さあ、\n次の人へ、渡しに行きましょう。']]); }
    return talk([[L(), 'normal', '先生。今年も、部員は\n少ないままでしたね。'], [SENSEI, 'normal', '(10年たっても、\n音楽室は、広いままだ)'], [HINATA, 'smile', '先生、来ましたよ。\n……変わってないですね、この部屋。'], [CAST.hall, 'smile', '公民館の小さな演奏会を、\n毎年楽しみにしている人が\nいるんですよ。わたしもです。'], ...opt(o1, [[o1, 'smile', '人数が少なくて、\n全員がソロみたいでした。\nだから、だれも、すみっこにいなかった。']]),
      [HINATA, 'smile', '大きな部には、なれませんでした。\nでも、先生がいたから、だれも\n音楽をきらいにならなかった。'], [SENSEI, 'sad', '(……そう。それなら)'], [SENSEI, 'smile', 'この10年は、\nまちがっていなかったわね。'], [L(), 'smile', '先生、1曲だけ。\nここにいる全員で。']]); }
  stage('room'); V.setMode('rest'); A.stop(.6); toast('定期演奏会のあと\n夕方の音楽室', 2400 / speed); await wait(2200);
  await talk([[L(), 'smile', '先生、ちょっと音楽室まで\n来てもらえますか。\nみんな、待っているんです。'], [SENSEI, 'normal', '(片づけは、もう終わったはずだけれど……)'], [SENSEI, 'surprise', '(とびらを開けると、\n音楽室は、人でいっぱいだった)']]);
  A.applause(80); V.setMode('joy');
  await talk([[CAST.shop, 'smile', '先生! 商店街のみんなで来たよ。\nこの10年、街がにぎやかになったのは、\nあんたたちの音のおかげだ。'], [CAST.hall, 'smile', '公民館の舞台は、これからも\nいつでも空けておきますからね。\nまた、聴かせてくださいな。'], [CAST.momoi, 'smile', 'うちの子どもたち、みんな言うんです。\n「ひだまり高校で、吹奏楽をやりたい」って。'],
    [CAST.parent, 'smile', '子どもたちは毎日、\nいい顔をして帰ってきました。\n保護者を代表して、お礼を言わせてください。'], [CAST.captain, 'serious', 'あの夏のスタンドの音、\nおれたち、一生忘れません。\nありがとうございました!'], ...(S.cds?.length ? [[CAST.label, 'smile', 'みなさんのCD、\nいまも、街のお店で売れていますよ。\nいい音は、ちゃんと残ります。']] : []),
    [CAST.pro, 'smile', 'いい音になりましたね。\n教えに来るたびに、\nわたしのほうが、学んでいました。'], [CAST.rival, 'smile', '……くやしいけれど、認めます。\nあなたたちがいたから、\nぼくらも、ここまで来られた。'], [CAST.principal, 'smile', '宇佐美先生。6人だった部を、ここまで。\n校長として、こんなに\n誇らしいことはないよ。']]);
  await talk([[CAST.usami, 'smile', `先生、卒業生にも声をかけたんです。\nそうしたら……${n ? `${n}人のうち、こんなに` : 'こんなに'}。`], ...(a1 ? [[old(a1, 1), 'smile', `先生、おぼえていますか。\n${PARTS[a1[1]]}を吹いていた、${fam(a1[0])}です。\nいまも、楽器を続けています。`]] : []), ...(a2 && a2 !== a1 ? [[old(a2, 2), 'smile', 'つらいとき、いまでも\n合宿の朝の音を思い出します。\nあの3年間が、わたしの土台です。']] : []), ...(a3 ? [[old(a3, 3), 'sad', 'あのころは、うまくいかなくて、\n笑って卒業できませんでした。'], [old(a3, 3), 'smile', 'でも……ここで吹けて、よかった。\nそれを、言いに来ました。']] : []),
    [HINATA, 'smile', '先生。6人しかいなかったあの日、\n「全国に行きたい」と言ったわたしを、\n先生は、笑いませんでした。'], [HINATA, 'smile', 'あれが、ぜんぶの始まりでした。'], [SENSEI, 'sad', '(……だめね。\n今日は泣かないと、決めていたのに)']]);
  A.cheer(true); celebrate(2); toast('「先生、10年間、\nありがとうございました!」', 3200 / speed); await wait(3000);
  await talk([[SENSEI, 'smile', '……こちらこそ。\nみんなの音が、わたしを\nここまで連れてきてくれたの。'], [L(), 'smile', '先生、最後に1曲、いいですか。\n卒業生も、街のみなさんも、\n全員で!'], [SENSEI, 'smile', 'ええ。\n……さあ、楽器を持って。']]);
}
/* クレジットのあと、その結末だけの出来事を1枚の絵で見せる */
async function after(r = S.route || X.route(S)) {
  const a = { B: ['とびらをたたく音', '片づけをしていると、とびらをたたく音がした。\n立っていたのは、途中で部をやめた、あの子だった。\n「先生。……もう一度、吹いてもいいですか」\nケースの中の楽器は、きれいにみがかれていた。', 'おかえりなさい'], C: ['街からの贈りもの', '次の日、商店街のみんなが学校へやってきた。\n「10年分のお礼だよ。みんなで少しずつ出しあったんだ」\nリボンのかかったケースの中には、新しい楽器が入っていた。', 'ありがとうございます'], E: ['春のとびら', '4月。音楽室のとびらが、少しだけ開いた。\n「あの……入部、できますか」\n部員たちは顔を見合わせて、それから、いっせいに笑った。\n11年目の音楽室は、また1人、にぎやかになる。', 'ようこそ、吹奏楽部へ'] }[r];
  if (!a) return; A.chime?.(3); await sheet(`<h2>${a[0]}</h2><img class="wide" src="art/after_${r.toLowerCase()}.webp" alt=""><p>${a[1].replace(/\n/g, '<br>')}</p>`, [{ t: a[2], v: 1, go: 1 }]);
}
/* 結末ごとのエンディング曲(audio/の中のファイル名)。曲ができたら、ここを書きかえる */
const ENDNAME = { ending: 'The Weight of Summer', ending_a: 'The March of Years', ending_b: 'After the Last Bow', ending_c: 'Lanterns Drifting Away', ending_d: 'Morning in the High Meadow', ending_e: 'Sunlight on the Floor' }, ENDBGM = { A: 'ending_a', B: 'ending_b', C: 'ending_c', D: 'ending_d', E: 'ending_e' }, ENDKEY = 'suisougaku-v5-ends', seenEnds = () => { try { return JSON.parse(localStorage.getItem(ENDKEY)) || []; } catch { return []; } };
/* エンディングクレジット:曲の長さにぴったり合わせて流す。上の小窓には、3Dの部の様子と、思い出の絵を順に映す */
async function credits(r = S.route || X.route(S)) {
  const el = document.createElement('div'); el.id = 'credits'; el.className = 'r' + r; const RT = X.ROUTES[r]; const esc = t => String(t).replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;');
  const names = l => `<ul class="names">${l.map(([n, p]) => `<li>${esc(n)}<small>${p}</small></li>`).join('')}</ul>`, H = S.history, al = S.alumni, glad = al.filter(a => a[3]).length;
  const gradYears = [...new Set(al.map(a => a[2]))].sort((a, b) => a - b), best = H.length ? Math.max(...H.map(h => h.come || 0)) : 0, cds = (S.cds || []).reduce((a, c) => a + c.n, 0);
  const rec = [['コンクールの金賞', `${S.trophies}回`], ...(S.champ ? [['全国大会 金賞', `${S.champ}回`]] : []), ['送り出した卒業生', `${al.length}人`], ['笑顔で卒業した部員', `${glad}人`], ['定期演奏会 いちばん多かったお客さん', `${best}人`], ...(S.cds?.length ? [['出したCD', `${S.cds.length}枚(${cds.toLocaleString()}枚売れた)`]] : []), ...(S.clinics ? [['プロ楽団の合同レッスン会', `${S.clinics}回`]] : []), ['いまの部員', `${S.members.length}人`]];
  const people = ['顧問 宇佐美 かおり', ...Object.values(CAST).map(c => c.name)];
  /* 結末ごとに、見せ方そのものを変える。A:小窓と流れる名前 B:小窓なし、夕日の音楽室に名前だけ C:街の景色を大きく、街の人から D:明るい卒業アルバム、卒業生が主役 E:1ページずつめくる写真帳 */
  const NOW = ['街の楽団で吹いている', '音楽の先生になった', '保育士。毎日歌っている', '楽器店ではたらく', '大学でも吹奏楽', '休日は市民バンド', '今も楽器を続けている', '商店街の店をついだ', 'まつりの係をしている', '音響の仕事についた', '演奏会に通っている', '後輩を教えに来る'], nowOf = a => a[3] ? NOW[[...a[0]].reduce((v, c) => v + c.charCodeAt(0), a[2]) % NOW.length] : '元気にしている';
  const chunk = (l, n) => l.length ? Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n)) : [], sec = (h, body, c = '') => `<section${c ? ` class="${c}"` : ''}>${h ? `<h3>${h}</h3>` : ''}${body}</section>`, per = r === 'E' ? 6 : 999;
  const yr = h => `<p class="yr"><b>${h.y}年目</b>${outcome(h)}<small>部員${h.n}人・定期演奏会 ${h.come}人${h.march ? `・マーチング ${h.march.medal}` : ''}${h.ens ? `・アンサンブル ${ENS[h.ens.i].name.replace('アンサンブル', '')} ${h.ens.medal}` : ''}</small></p>`;
  const who = n => { const i = n.lastIndexOf(' ', n.lastIndexOf(' ') - 1); return [n.slice(i + 1), n.slice(0, i)]; }, alRow = a => [a[0], r === 'D' ? `${PARTS[a[1]]}<small class="now">${nowOf(a)}</small>` : PARTS[a[1]]];
  const P = { top: [`<section class="top"><small>がんばれ!</small><h2>ひだまり高校吹奏楽部</h2><p>${RT.name}</p></section>`],
    hist: chunk(H, r === 'E' ? 4 : 99).map(l => sec('10年の歩み', l.map(yr).join(''))), rec: chunk(rec, r === 'E' ? 6 : 99).map(l => sec('部の記録', list(l))),
    al: gradYears.flatMap(y => chunk(al.filter(a => a[2] === y), per).map(l => sec(`${y}年目の卒業生`, names(l.map(alRow))))),
    quit: r === 'B' && S.quits?.length ? [sec('去っていった仲間', names(S.quits.map(n => [n, 'いっしょに吹いた日々を、忘れない'])), 'gone')] : [],
    mem: [3, 2, 1].flatMap(g => chunk(S.members.filter(m => m.grade === g), per).map(l => sec(`いまの部員 ${g}年生`, names(l.map(m => [m.name, PARTS[m.inst]]))))),
    ppl: r === 'E' ? chunk([...people.map(who), ['街のみなさん', 'そして']], 8).map(l => sec('部を支えてくれた人たち', names(l))) : [sec(r === 'C' ? 'この街の人たち' : '部を支えてくれた人たち', `${(r === 'C' ? [...people.slice(1), people[0]] : people).map(n => `<p class="who"><small>${who(n)[1]}</small>${who(n)[0]}</p>`).join('')}<p class="who"><small>そして</small>街のみなさん</p>`)],
    mus: [sec('音楽', `<p class="who"><small>オープニング</small>Prelude to the First Bell</p><p class="who"><small>エンディング</small>${ENDNAME[ENDBGM[r] || 'ending']}</p><p class="who"><small>楽器の音</small>FluidR3 GM(Frank Wen)CC BY 3.0<br>VSCO-2 CE(Versilian Studios)CC0</p>`)], fin: [`<section class="fin"><p>${RT.last.join('<br>')}</p><h2>ひだまり高校吹奏楽部</h2></section>`] };
  const order = { A: 'top hist rec al mem ppl mus fin', B: 'top hist rec al quit mem ppl mus fin', C: 'top ppl hist rec al mem mus fin', D: 'top al mem hist rec ppl mus fin', E: 'top mem al hist rec ppl mus fin' }[r].split(' ');
  el.innerHTML = `<div class="wipe"><img alt=""><i></i></div><p class="cap"></p><div class="full"></div><div class="roll"><div class="in">${order.flatMap(k => P[k]).join('\n')}</div></div><button type="button" class="skip">とばす</button>`;
  if (r !== 'A') el.style.setProperty('--fin', `url(${new URL(`art/end_${r.toLowerCase()}.webp`, location.href).href})`);
  document.body.append(el); document.body.classList.add('credits', 'cr' + r); A.stop(.5);
  const q = s => el.querySelector(s), roll = q('.roll'), inn = q('.in'), img = q('.wipe img'), veil = q('.wipe i'), cap = q('.cap'), act = X.active(S);
  /* 小窓に映す場面。10年の歩みを、3Dと絵でたどる */
  const nOf = y => Math.max(6, Math.min(act.length, H[Math.min(H.length, y) - 1]?.n || act.length)), of = y => act.slice(0, nOf(y)), tag = (y, t) => `${y}年目 ${t}(部員${nOf(y)}人)`, hallAt = (y, id, title, fill) => () => { stage(id, of(y), false, { fill, who: 'home', title }); V.setMode('ensemble'); };
  /* 年を追って、部員がだんだん増えていく */
  const pic = (id, t) => [`art/${id}.webp`, t]; /* 行事の絵 */
  const shots = [[() => { stage('room', act.slice(0, 6)); V.setMode('idle'); }, '1年目の春 6人の音楽室'], pic('ev_welcome', '新しい仲間をむかえた春'), [() => { stage('room', of(1)); V.setMode('ensemble'); }, tag(1, 'はじめての合奏')],
    pic('ev_culture', '文化祭の客席から'), [hallAt(2, 'gym', 'ひだまり高校 文化祭', .7), tag(2, '文化祭のステージ')], ['art/clinic_lesson.webp', S.clinics ? 'プロ楽団の合同レッスン会' : '教わった日々'], pic('ev_camp', '高原の朝、合宿の音出し'), [() => { stage('camp', of(3)); V.setMode('ensemble'); }, tag(3, '夏の合宿')],
    pic('ev_wings', '舞台そで、出番の前'), [hallAt(4, 'civic', '吹奏楽コンクール', .85), tag(4, 'コンクール')], pic('ev_senior', '敬老会で、いっしょに歌った日'), [hallAt(5, 'comm', 'ひだまり高校吹奏楽部 秋の演奏会', .8), tag(5, '街の人と、秋の演奏会')], ...(H.some(h => h.march) ? [[() => { stage('arena', of(6), false, { fill: .9, big: true }); V.setMode('march', 90); }, tag(6, 'マーチングコンテスト')]] : []), ...(S.cds?.length ? [['art/studio.webp', `CDの録音 ${S.cds.length}枚`]] : []),
    ...(S.champ ? [pic('hall_final', 'あこがれの、全国大会のホール')] : []), [hallAt(8, 'art', '吹奏楽コンクール 全国大会', .95), tag(8, `金賞は、あわせて${S.trophies}回`)], ...(S.trophies ? [pic('ev_joy', '金賞の日の、うれし涙')] : []), pic(`con_${S.concert ? HALLS[S.concert.hall][2] : 'civic'}`, '開演前、お客さんがやってくる'), [() => { const h = S.concert ? concertHall() : ['civic', { fill: .9 }]; stage(h[0], act, false, h[1]); V.setMode('ensemble'); }, `10年目 定期演奏会(部員${act.length}人)`], pic('ev_gradu', `送り出した卒業生 ${al.length}人`), [() => { stage('room'); V.setMode('joy'); }, `いま、部員は${S.members.length}人`]];
  /* 結末ごとに、小窓の場面を入れかえる */
  { const room = (l, m, t) => [() => { stage('room', l); V.setMode(m); }, t], first = shots[0], part = shots[2], yard = (id, y, t) => [() => { stage(id, of(y)); V.setMode('ensemble'); }, t], pick = f => shots.filter(x => f(x[1]));
    const alt = { B: () => [first, part, ...pick(t => /コンクール|金賞|合同レッスン|合宿|マーチング/.test(t)), room(act, 'rest', `トロフィーは${S.trophies}個`), room(act.slice(0, Math.max(6, Math.round(act.length * .5))), 'rest', '去っていった仲間の席'), room(act, 'idle', 'もう一度、長い音から')],
      C: () => [first, part, pic('ev_spring', '春まつりの商店街'), yard('spring', 2, '春の商店街で'), ...pick(t => /文化祭|秋の演奏会|敬老会/.test(t)), pic('ev_element', '小学校の音楽教室'), pic('ev_summer', '夏まつりの夜'), yard('summer', 5, 'ちょうちんの下で'), pic('ev_xmas', '雪のクリスマス演奏'), yard('xmas', 7, '冬の商店街'), pic('ev_town', '街じゅうの、応援のはり紙'), ...pick(t => /定期演奏会|開演前/.test(t)), yard('summer', 10, '街じゅうが、応援団')],
      D: () => [...shots.slice(0, -2), pic('ev_junior', '中学生に、音を届けた日'), pic('ev_join', '音楽室をのぞいた、あの日'), pic('ev_board', '黒板に残った、ありがとう'), pic('ev_gradu', `送り出した卒業生 ${al.length}人`), room(act.filter(m => m.grade === 1).length > 3 ? act.filter(m => m.grade === 1) : act.slice(0, 6), 'ensemble', '次の音を、受け継ぐ1年生'), room(act, 'joy', `いま、部員は${S.members.length}人`)],
      E: () => [first, pic('ev_welcome', '新しい仲間をむかえた春'), part, ...pick(t => /文化祭|合宿|秋の演奏会|敬老会/.test(t)), pic('ev_element', '小学校の音楽教室'), yard('spring', 6, '春の商店街で'), room(act, 'idle', '広いままの音楽室'), room(act, 'joy', `いま、部員は${S.members.length}人。だれも、すみっこにいない`)] }[r];
    if (alt) shots.splice(0, shots.length, ...alt()); if (r === 'B') shots.length = 0; /* Bは小窓を出さない */ }
  if (!shots.length) V.pause(true);
  const vol = A.getVolume() * .85, bgm = new Audio(`audio/${ENDBGM[r] || 'ending'}.mp3`); bgm.volume = vol; let D = 179.2, t0 = performance.now(), cur = -1, page = -2, done, raf, over = false; bgm.onloadedmetadata = () => { if (isFinite(bgm.duration)) D = bgm.duration; };
  const playing = vol > 0 && await bgm.play().then(() => true, () => false); t0 = performance.now();
  const end = new Promise(r => done = r), show = i => { const [what, text, pos] = shots[i]; veil.style.opacity = 1; setTimeout(() => { if (over) return; if (typeof what === 'string') { img.classList.remove('pan'); img.src = what; void img.offsetWidth; img.style.animationDuration = `${Math.max(6, (D - 14) / shots.length + 1.5)}s`; img.classList.add('pan'); img.style.opacity = 1; V.pause(true); } else { V.pause(false); img.style.opacity = 0; const t1 = performance.now(); try { what(); } catch (e) { console.error(e); } if (window.__V) (window.__st ||= []).push(Math.round(performance.now() - t1)); } cap.textContent = text; veil.style.opacity = 0; }, cur < 0 ? 0 : 600); };
  const tick = () => { if (over) return; const t = playing ? bgm.currentTime : (performance.now() - t0) / 1000, hold = 9, p = Math.min(1, t / (D - hold)), vh = roll.clientHeight, fin = q('.fin'), tall = innerHeight > innerWidth, from = vh, to = -(fin.offsetTop + fin.offsetHeight / 2 - vh * (tall ? .2 : .5));
    if (r === 'E') { /* 写真帳:1ページずつ */ const pg = [...inn.children].filter(x => x !== fin), n = t >= D - hold ? -1 : Math.min(pg.length - 1, Math.floor(t / (D - hold) * pg.length)); if (n !== page) { page = n; pg.forEach((x, i) => x.classList.toggle('on', i === n)); if (n < 0) { el.classList.add('fin'); setTimeout(() => over || V.pause(true), 1800); } } } else inn.style.transform = `translateY(${from + (to - from) * p}px)`;
    const k = Math.min(shots.length - 1, Math.floor(Math.min(.999, t / (D - hold - 5)) * shots.length)); if (k >= 0 && k !== cur) { show(k); cur = k; }
    /* お礼のブロックが近づいたら、オープニングの絵を全面に出して、文字を重ねる */ if (r !== 'E' && !el.classList.contains('fin') && fin.getBoundingClientRect().top < innerHeight * .78) { el.classList.add('fin'); setTimeout(() => over || V.pause(true), 1800); }
    if (t > D - 2.5) el.style.opacity = Math.max(0, (D - t) / 2.5); if (t >= D - .05 || (playing && bgm.ended)) return done(); raf = requestAnimationFrame(tick); };
  bgm.onended = () => done(); q('.skip').onclick = () => done(); tick(); await end; over = true; cancelAnimationFrame(raf);
  if (!bgm.ended) { let k = 1; const f = setInterval(() => { k -= .1; if (k <= 0) { clearInterval(f); bgm.pause(); } else bgm.volume = vol * k; }, 60); }
  V.pause(false); el.remove(); document.body.classList.remove('credits', 'cr' + r); { const h = S.concert ? concertHall() : ['civic', { fill: .9 }]; stage(h[0], act, false, h[1]); } V.setMode('rest');
}
/* 先生への賞状:10年目までの成績で決まる */
document.addEventListener('click', e => { if (e.target.closest('#certBtn')) info('先生への賞状', S.cert || cert()); if (e.target.closest('#rollBtn') && !busy) { e.target.closest('dialog')?.close(); credits(S.route || X.route(S)).then(() => { stage(); V.setMode('idle'); }).catch(fail); } });
function cert() {
  const H = S.history.slice(0, YEARS), avg = Math.round(H.reduce((a, h) => a + h.total, 0) / (H.length || 1)), [name] = X.ending(S), rank = h => h.i < 0 ? -1 : h.i * 10 + (h.div === 'open' ? 3 : 0) + ({ 金賞: 2, 銀賞: 1 }[h.medal] || 0), best = [...H].sort((a, b) => rank(b) - rank(a))[0];
  const grade = avg >= 70 ? ['特別優秀', 'たいへんすばらしい成績'] : avg >= 58 ? ['優秀', 'すばらしい成績'] : avg >= 46 ? ['良好', '確かな成績'] : ['努力', 'ねばり強い歩み'], happy = S.alumni.filter(a => a[3]).length, bc = X.bestConcert(S);
  return `<div class="cert"><i></i><h2>賞 状</h2><p class="to">ひだまり高校 吹奏楽部 顧問<br><b>宇佐美 かおり 殿</b></p><p class="rank">${grade[0]}<small>称号「${name}」</small></p><p class="say">あなたは10年にわたり吹奏楽部を導き、${grade[1]}をおさめ、部員と街に音楽の喜びを届けました。よってここに、これを賞します。</p>${list([['10年の平均', `${avg}点`], ['いちばんの成績', best ? `${best.y}年目 ${outcome(best)}` : 'なし'], ['金賞の数', `${S.trophies}回`], ['送り出した卒業生', `${S.alumni.length + S.members.filter(m => m.grade === 3).length}人(笑顔で卒業 ${happy}人)`], ['定期演奏会', X.CONCERTS[bc]?.[0] || '手作りの演奏会'], ...(S.champ ? [['金賞のその先', `${X.beyond(S).filter(g => g.ok).length} / ${X.beyond(S).length}`]] : [])])}<p class="sign">10年目 3月<br>ひだまり市 教育委員会</p>${S.cheat ? '<p class="note">※ 開発者の実験機能を使った記録です</p>' : ''}</div>`;
}
const avgOf10 = () => Math.round(S.history.slice(0, YEARS).reduce((a, h) => a + h.total, 0) / Math.min(YEARS, S.history.length || 1));
function restart() { if (demo) return void pickScene(); S = X.newGame(); save(); stage(); V.setMode('idle'); open(null); begin(); }

// ---- 設定 ----
const seg = (id, l, get, set) => { const el = $(id), show = () => { el.innerHTML = l.map(([v, t], i) => `<button type="button" data-i="${i}" aria-pressed="${v === get()}">${t}</button>`).join(''); }; el.onclick = e => { const b = e.target.closest('button'); if (b) { set(l[b.dataset.i][0]); show(); } }; el.show = show; };
seg('segS', [[1, 'ふつう'], [2.5, 'はやい']], () => speed, v => { speed = v; try { localStorage.setItem(KEY + '-speed', v); } catch {} });
seg('segV', [[0, 'なし'], [.35, '小'], [.7, '中'], [1, '大']], A.getVolume, v => { A.setVolume(v); if (v && !busy) A.play('school', S.members, { place: 'room', finish: S.tunes.school, unity: S.unity }); try { localStorage.setItem(KEY + '-volume', v); } catch {} });
$('menu').addEventListener('close', () => { if (!busy) A.stop(.3); });
seg('segT', [[false, '昼'], [true, '夕方']], V.getTime, V.setTime);
seg('segN', [[0, '今の部'], [24, '24人'], [40, '40人'], [55, '55人']], () => preview, v => { if (busy) return; stage(); V.setMode('idle'); if (v) { V.setScene('room', v); preview = v; } marks(); });
// 会場めぐり
const TOUR = Object.keys(VENUES); let spot = 0, side = 'front';
function tour(i) {
  spot = (i + TOUR.length) % TOUR.length; side = 'front'; const id = TOUR[spot], v = VENUES[id], e = { gym: guests.culture, comm: guests.senior, civic: guests.city, art: { fill: .8, who: 'home', deco: 1, title: 'ひだまり高校吹奏楽部 定期演奏会' }, harbor: { fill: .86, who: 'rival', title: '吹奏楽コンクール 支部大会' }, grand: { fill: 1, who: 'rival', title: '吹奏楽コンクール 全国大会' } }[id];
  stage(id, X.active(S), false, e); V.setMode('ensemble'); $('tour').hidden = false; $('tourName').textContent = v.name; $('tourNote').textContent = `${v.seats.toLocaleString()}席 ${v.note}`; $('tourSide').textContent = '客席を見る';
}
$('tourPrev').onclick = () => tour(spot - 1); $('tourNext').onclick = () => tour(spot + 1); $('tourEnd').onclick = () => { stage(); V.setMode('idle'); marks(); };
$('tourSide').onclick = () => { side = side === 'front' ? 'house' : 'front'; V.setShot(side); $('tourSide').textContent = side === 'front' ? '客席を見る' : '舞台を見る'; };
// ---- 場面のお試し ----
// 本当の記録には触れず、選んだ場面の部を作って、すぐに遊べるようにする
const at = (y, w, o = {}, style) => { const s = reach(y, w, style); s.money = Math.max(s.money, 150000); s.done = { ...s.done, story: 1, fee: 1, pro: 1, rival: 0, ['r' + w]: 1 }; for (const e of EVENTS) if (e.w === w + 1 && !e.must) s.accept[e.id] = true; s.arcSeen = (s.arc || []).length; return Object.assign(s, o); };
const passed = n => Array.from({ length: n }, (_, i) => ({ i, score: 60 + i * 8, medal: '金賞', go: true, rank: 1 }));
const tuned = (s, v = 55) => { for (const t of ['rocket', 'shop', 'forest', 'sail', 'saints', 'furusato', 'jingle', 'hotaru', 'kirakira']) s.tunes[t] = Math.max(s.tunes[t] || 0, v - 8 + Math.random() * 16); return s; };
const big = (y, i) => () => { const s = at(y, CONTESTS[i].w, { div: 'open', contests: passed(i), team: null }); s.piece = Math.max(s.piece, 45 + i * 12); return s; };
const live = (name, make, note) => ({ name, note, make, play: 1 }), scene = (name, make, run, note) => ({ name, note, make, run });
const party = (y = 2) => () => { const s = at(y, 20); return s; };
const HAPPEN = ['楽器がこわれた', '部員どうしのけんか', '商店街の差し入れ', '1年生の成長', '卒業生が教えに来る', '校長先生からの相談', '副顧問の心配ごと', '保護者会長の相談', 'パートの中の、もめごと', '楽器が足りない', '楽しく吹けていない', 'エースのスランプ', '1年生の質問', '先生がいない日', 'やりたい曲のお願い', '合同練習の誘い', '卒業生からの手紙'];
const SCENES = [
  ['ふだんの練習', [live('1年目5月 小さな部', () => at(1, 5)), live('3年目6月 大会前の仕上げ', () => at(3, 9)), live('8年目10月 大所帯の部', () => tuned(at(8, 24))), live('元気のない部員がいる週', () => { const s = at(2, 21); s.members.slice(0, 5).forEach((m, i) => { m.mood = 14 + i * 5; m.worry = i % 2 ? 4 : 0; }); return s; }, '「!」を押して声をかける'), live('みんなやる気いっぱいの週', () => { const s = at(3, 21); s.members.forEach(m => { m.mood = 82 + Math.random() * 15; m.tired = 8; }); return s; }, '練習量の違いを見る'), live('疲れがたまった週', () => { const s = at(3, 21); s.members.forEach(m => m.tired = 72 + Math.random() * 12); return s; }, '練習の失敗を見る')]],
  ['大会', [scene('地区大会(1年目)', () => at(1, CONTESTS[0].w, { div: 'small' }), weekend), scene('県大会', big(4, 1), weekend), scene('支部大会', big(6, 2), weekend), scene('全国大会', big(9, 3), weekend), scene('秋の演奏会を開くか決める', () => { const s = tuned(at(4, WHEN.fall - 1), 55); s.rep = Math.max(s.rep, 45); s.done.fallPlan = 0; return s; }, planAutumn), scene('秋の演奏会', () => { const s = tuned(at(4, WHEN.autumn), 58); X.autumnPlan(s, 1, 300); return s; }, weekend), scene('マーチングに出るか決める', () => at(5, WHEN.fall - 1), planMarch), scene('マーチング県大会', () => { const s = at(5, MARCH[0].w); s.march = { prep: 70, results: [] }; return s; }, weekend), scene('マーチング県大会(仕上がりが低い)', () => { const s = at(5, MARCH[0].w); s.march = { prep: 22, results: [] }; return s; }, weekend), scene('マーチング全国大会', () => { const s = at(8, MARCH[1].w); s.march = { prep: 92, results: [{ i: 0, score: 70, medal: '金賞', go: true }] }; return s; }, weekend), scene('アンサンブルコンテスト', () => { const s = at(4, ENS[0].w); if (!X.ensNext(s)) { const t = X.ensTeams(s)[0]; X.ensEnter(s, t.id, 'skill'); s.ens.prep = 60; } return s; }, () => ensContest()), live('夏の合宿', () => { const s = at(4, WHEN.camp, { camp: 2 }); s.money = Math.max(s.money, 900000); return s; })]],
  ['演奏会と行事', [scene('定期演奏会(2年目)', () => tuned(at(2, WHEN.concert)), weekend), scene('10周年の定期演奏会', () => tuned(at(10, WHEN.concert), 75), weekend), ...EVENTS.map(e => scene(e.name, () => { const s = tuned(at(e.id === 'welcome' ? 2 : e.arc ? 7 : 3, e.w), 50); if (e.arc && !s.arc?.includes(e.arc)) { (s.arc ||= []).push(e.arc); s.arcSeen = s.arc.length; } return s; }, async () => { if (!e.must) { S.w--; delete S.accept[e.id]; status(); await offer(e); S.w++; status(); if (!S.accept[e.id]) return; } await weekend(); }, e.must ? '' : '依頼を受けるところから'))]],
  ['決めること', [scene('プロ楽団の合同レッスン会', () => { const s = at(3, WHEN.clinic); s.money = Math.max(s.money, 400000); return s; }, offerClinic), scene('CDを出す話が来る', () => { const s = at(6, WHEN.cd); s.rep = 82; s.image = 75; s.trust = 70; for (const k of Object.keys(TUNES).slice(0, 4)) s.tunes[k] = 78; return s; }, offerCd), live('オープニング', () => X.newGame()), live('入部の日', () => at(1, WHEN.join)), live('大会の曲選び', () => { const s = at(3, WHEN.song); return s; }), scene('メンバー選び(人数が多い年)', () => at(7, WHEN.team, { div: 'open', team: null }), chooseTeam), scene('合宿の計画', () => at(3, WHEN.team), planCamp), scene('新しい部長を決める', () => at(3, WHEN.leader), chooseLeader), scene('定期演奏会の計画', () => at(3, WHEN.plan, { concert: null }), planConcert), scene('お金がない年の定期演奏会の計画', () => at(2, WHEN.plan, { concert: null, money: 3000 }), planConcert), live('2年目の春と予算会議', () => { const s = at(2, 0); s.done = {}; return s; })]],
  ['人のできごと', [scene('全員の顔を見る', () => at(5, 20), showAll, '部員、先生、街の人たち'), scene('部をやめたいという相談', () => { const s = at(2, 21), m = s.members.find(m => !m.hero); m.mood = 4; m.low = 2; m.tired = 30; m.worry = 0; return s; }, endOfWeek), ...Object.entries(DRILLS).map(([id, D]) => scene(`練習を見てください(${D.name})`, () => at(2, 21), () => seeMe('ind', id), 'コツが分かるミニゲーム')), ...HAPPEN.map((n, i) => scene(n, party(i === 4 || i > 7 ? 5 : 2), async () => { if (i > 7) S.arc = ['junior', 'big', 'hope', 'chased']; if (i === 4 && !S.alumni.some(a => a[3] && S.members.some(m => m.inst === a[1]))) S.alumni.push(['佐藤', S.members[0].inst, 3, 1]); await RANDOM[i](); }))]],
  ['物語の章と、ほめること', [...Object.keys(ARCS).map((k, i) => scene(`第${i + 2}章「${ARCS[k].name}」`, () => at([2, 5, 6, 9, 8][i], 6), () => arcIntro(k, i + 2), '新しい難しさの説明')), scene('できた部員を、すかさずほめる', () => { const s = at(3, 12); s.members[1].sk[0] = 39.9; return s; }, async () => { grown(); S.members[1].sk[0] = 41; await feats(); }, '線が消える前に押す')]],
  ['1年と10年の終わり', [live('成績表と卒業', () => at(3, 48)), live('10年後の結末', () => at(10, 48)), scene('7年目の見通し', () => at(7, 20), outlook7), ...Object.entries(X.ROUTES).flatMap(([k, v]) => [scene(`結末${k} ${v.name}:集まる場面`, () => at(10, 47), () => gather(k)), scene(`結末${k} ${v.name}:エンディングクレジット`, () => at(10, 47), () => credits(k), '曲に合わせて、3分'), ...('BCE'.includes(k) ? [scene(`結末${k} ${v.name}:そのあとの出来事`, () => at(10, 47), () => after(k))] : [])])]],
];
async function showAll() {
  const w = 'ふだんの顔、笑った顔、真剣な顔、\n悲しい顔、驚いた顔です。', ex = ['smile', 'serious', 'sad', 'surprise'], kinds = [...new Map([...S.members].map(m => [person(m).art || 'x', m])).values()].map(person);
  await talk([HINATA, ...kinds, ...Object.values(CAST)].flatMap(c => [[c, 'normal', w], ...ex.map(e => [c, e, `${c.name}\n(${EXPRESSIONS[e]})`])]));
}
async function pickScene(first) {
  if (busy && !demo && !first) return void toast('練習や行事が終わってから押してください'); setBusy(true);
  const id = await sheet(`<h2>場面を選んで試す</h2><p>選ぶと、その時期の部がすぐに始まります。<b>あなたの記録は変わりません。</b></p><div class="scenes">${SCENES.map(([g, l], a) => `<details ${a ? '' : 'open'}><summary>${g}<small>${l.length}場面</small></summary><div class="pick">${l.map((x, b) => `<button type="button" data-s="${a}-${b}"><b>${x.name}</b>${x.note ? `<br>${x.note}` : ''}</button>`).join('')}</div></details>`).join('')}</div>`, [{ t: demo || !first ? '自分の記録に戻る' : 'はじめから遊ぶ', v: 'no' }], close => $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(b.dataset.s)));
  if (id === 'no') return leaveDemo(); const [a, b] = id.split('-'); await tryScene(SCENES[a][1][b]);
}
async function tryScene(x) {
  if (!demo) mine = S; demo = x; toast('場面を準備しています', 4000); await new Promise(r => setTimeout(r, 80)); S = x.make(); $('toast').className = ''; A.stop(.3); open(null); $('demo').hidden = false; $('demoName').textContent = x.name; document.body.classList.add('demo'); setBusy(true); stage(); V.setMode('idle'); status();
  if (x.play) return begin(); await wait(500); await x.run(); setBusy(true); status();
  const n = await sheet(`<h2>「${x.name}」はここまで</h2>`, [{ t: 'ほかの場面を選ぶ', v: 'pick', go: 1 }, { t: 'もう一度', v: 'again' }, { t: 'このまま続きを遊ぶ', sub: 'お試しのまま、次の週へ進む', v: 'on' }, { t: '自分の記録に戻る', v: 'back' }]);
  if (n === 'pick') return pickScene(); if (n === 'again') return tryScene(x); if (n === 'back') return leaveDemo(); if (x.run !== endOfWeek) await endOfWeek(); stage(); V.setMode('idle'); return begin();
}
function leaveDemo() {
  const was = demo; if (demo) S = mine; demo = mine = null; $('demo').hidden = true; document.body.classList.remove('demo'); A.stop(.3); if (was) { stage(); V.setMode('idle'); open(null); }
  if (!S.w && !S.done.story) return begin(); setBusy(false); status(); if (was) toast('自分の記録に戻りました');
}
$('sceneBtn').onclick = () => pickScene(); $('demoPick').onclick = () => busy ? toast('この場面が終わってから押してください') : pickScene(); $('demoEnd').onclick = () => busy ? toast('この場面が終わってから押してください') : leaveDemo();

$('tourGo').onclick = () => { if (busy) return void ($('tourGo').textContent = '練習や行事が終わってから押してください'); $('menu').close(); tour(0); };
$('menuBtn').onclick = () => { ['segS', 'segV', 'segT', 'segN'].forEach(k => $(k).show()); $('tourGo').textContent = '6つの会場を見てまわる'; $('reset').textContent = '記録を消して、1年目の4月からやり直す'; $('menu').showModal(); };
$('reset').onclick = () => { const b = $('reset'); if (demo) return void (b.textContent = 'お試し中は消せません。先に「自分の記録に戻る」を押してください'); if (busy) return void (b.textContent = '練習や行事が終わってから押してください'); if (!b.textContent.startsWith('本当に')) return void (b.textContent = '本当に消しますか? もう一度押すとやり直します'); $('menu').close(); restart(); };
$('zin').onclick = () => V.zoomBy(1.25); $('zout').onclick = () => V.zoomBy(1 / 1.25);
const copy = async t => { try { await navigator.clipboard.writeText(t); $('copied').textContent = '依頼文を写しました。Geminiに貼り付けてください。'; } catch { $('copied').textContent = t; } };
const artRow = ([k, p]) => `<div><b>${p.name}</b>${ART[k] && lacking(k).length ? `<p>まだない表情:${lacking(k).map(e => EXPRESSIONS[e]).join('、')}</p>` : ''}<div class="row"><button type="button" data-k="${k}">最初の絵の依頼文を写す</button></div><div class="row"><label for="ex-${k}">どの表情の絵ですか<select id="ex-${k}">${Object.entries(EXPRESSIONS).map(([e, n]) => `<option value="${e}">${n}</option>`).join('')}</select></label><label for="file-${k}">できた絵を選ぶ<input id="file-${k}" type="file" accept="image/png,image/jpeg,image/webp"></label></div></div>`, artList = n => Object.entries(PROMPTS).filter(([k]) => (!ART[k] ? 0 : lacking(k).length ? 1 : 2) === n);
$('art').innerHTML = `<div><b>ほかの表情</b><div class="row"><button type="button" data-k="face">表情違いの依頼文を写す</button></div></div>${[['表情が足りない人物', 1], ['これから描く人物', 0], ['絵がそろった人物', 2]].map(([t, d]) => [t, artList(d)]).filter(x => x[1].length).map(([t, l]) => `<details><summary>${t}(${l.length}人)</summary>${l.map(artRow).join('')}</details>`).join('')}`;
$('art').onclick = e => { const k = e.target.dataset?.k; if (k) copy(k === 'face' ? `${FACE_PROMPT}\n\n(【 】の中を、描きたい表情に入れ替える)\n${FACE_WORDS.join('\n')}` : k === 'hinata' ? PROMPTS[k].text : `${FIRST}\n\n${PROMPTS[k].text}`); };
$('art').onchange = async e => { if (e.target.type !== 'file' || !e.target.files[0]) return; const k = e.target.id.slice(5), ex = $('ex-' + k).value; try { (trial[k] ||= {})[ex] = await cutout(e.target.files[0]); $('copied').textContent = `${PROMPTS[k].name}の「${EXPRESSIONS[ex]}」を入れました。`; } catch { $('copied').textContent = 'この絵は読み込めませんでした。PNGかJPEGで試してください。'; } };
$('tryTalk').onclick = () => { $('menu').close(); if (!busy) talk([[HINATA, 'normal', '先生、おはようございます。'], [SENSEI, 'normal', 'おはよう。今日も早いのね。'], [HINATA, 'smile', '音楽室、いちばん乗りです!'], [SENSEI, 'smile', 'その調子ですよ。'], [HINATA, 'surprise', 'あっ、もうこんな時間!'], [HINATA, 'sad', 'まだ音階が終わっていないのに……。'], [HINATA, 'serious', '放課後、もう一度やります。'], [SENSEI, 'serious', '大事なのは、量より集中ですよ。']]).then(status); };

// ---- 起動 ----
async function start(hot) {
  try { slot = Math.min(3, Math.max(1, +localStorage.getItem(KEY + '-slot') || 1)); } catch {} let old = hot?.v5; try { old ||= JSON.parse(localStorage.getItem(slotKey())); speed = +localStorage.getItem(KEY + '-speed') || 1; const v = localStorage.getItem(KEY + '-volume'); if (v != null) A.setVolume(+v); } catch {}
  S = X.migrate(old) || S;
  try { await Promise.race([Promise.all(['700', '900'].map(w => document.fonts.load(`${w} 40px "Zen Maru Gothic"`, '今週の目標音程をそろえる吹奏楽部全国へ一音に心まずは仲間!部員募集中'))), new Promise(r => setTimeout(r, 2500))]); } catch {}
  setTimeout(warm, 1200);
  if (location.search.includes('test')) window.__V = V; /* 計測用 */
  V.init({ tap: m => { if (busy || talking()) return; if (m === 'teacher') { peek(null); return void talk([[SENSEI, 'normal', issue()]]).then(status); } peek(m ? m.id : null); }, swipe: d => { if (zoomId == null || busy || talking()) return; const l = V.order(), i = l.indexOf(zoomId); if (l.length) peek(l[(i + d + l.length) % l.length]); }, frame: () => { if (zoomId != null && (busy || talking() || !V.spotting())) peek(null, true); for (const b of $('marks').children) { const m = V.find(+b.dataset.id); if (m) { const [x, y] = V.screen(m, .55); b.style.transform = `translate(${x - 24}px,${y - 52}px)`; } else b.style.display = 'none'; } }, fps: f => $('fps').textContent = `1秒に約${Math.round(f)}コマ` });
  stage(); V.run(() => ({ mood: 55, tired: 20 })); $('load').remove();
  setDev(devOk());
  if (dev && location.search.includes('test')) { /* 自動テスト用:タイトルをとばす */ if (!S.w && S.y === 1 && !S.done.story && await sheet('<h2>がんばれ!ひだまり高校吹奏楽部</h2><p>あなたは新しい顧問です。10年かけて、6人の吹奏楽部を、街に愛され、全国に届く部へ育てます。</p>', [{ t: '1年目の4月から始める', v: 1, go: 1 }, { t: '場面を選んで試す', v: 2 }]) === 2) return void pickScene(true).catch(fail); return void begin().catch(fail); }
  title().catch(fail);
}
/* ── タイトル画面と、開発者モード ── */
/* 開発者用:上手な人なら今週なにをするかを、コマンドの上と、選ぶ画面の下に出す。週の初めに1度だけ計算する */
let bestOn = false, bestKey = '', bestList = []; try { bestOn = localStorage.getItem(KEY + '-best') === '1'; } catch {}
function bestHtml() { if (!dev || !bestOn || !S?.members) return ''; const k = `${S.y}-${S.w}-${S.members.length}`; if (k !== bestKey) { bestKey = k; try { bestList = advise(S); } catch { bestList = ['(この週は計算できませんでした)']; } } return `<div class="best"><b>今週の最善手(${S.y}年目 ${S.w + 1}週)</b><ul>${bestList.map(x => `<li>${String(x).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</li>`).join('')}</ul></div>`; }
const DEVHASH = '33116ac701595c0637475dd0569374a06cde40e18139e10df1ea386a0252205f'; let dev = false;
const devOk = () => { try { return localStorage.getItem(KEY + '-dev') === DEVHASH; } catch { return false; } };
const setDev = v => { dev = v; document.body.classList.toggle('dev', v); try { v ? localStorage.setItem(KEY + '-dev', DEVHASH) : localStorage.removeItem(KEY + '-dev'); } catch {} };
const sha = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function askPass() {
  const v = await sheet('<h2>開発者メニュー</h2><p>パスワードを入れてください。</p><p><input id="pw" type="password" autocomplete="off" aria-label="パスワード"></p>', [{ t: '開く', go: 1, v: () => $('pw').value || ' ' }, { t: 'やめる', v: null }]); if (!v) return;
  let ok = false; try { ok = await sha(v.trim()) === DEVHASH; } catch {} if (ok) { setDev(true); toast('開発者メニューが開きました\n設定と、タイトルから使えます', 3200); } else toast('パスワードが違います');
}
const playedIn = d => !!d && (d.w > 0 || d.y > 1 || !!d.done?.story), played = () => playedIn(S);
const slotLine = d => `${d.y}年目 ${X.weekName(Math.min(47, d.w))}`, slotSub = d => `部員${d.members.length}人 お金${yen(d.money)}${d.over ? ' 賞状あり' : ''}${d.cheat ? ' 実験' : ''}`;
function title() {
  const el = $('title'), all = () => [1, 2, 3].map(n => [n, n === slot && played() ? S : readSlot(n)]), used = () => all().filter(x => playedIn(x[1])); el.hidden = false; document.body.classList.add('titled'); let taps = 0;
  /* オープニングの曲。ブラウザは、画面に触れる前の音を止めることがあるので、そのときは最初のタップで鳴らす */
  const bgm = new Audio('audio/opening.mp3'), tap = () => bgm.play().catch(() => {}), v0 = A.getVolume() * .8; bgm.loop = true; bgm.volume = v0; let bgmOff = false;
  if (v0) { bgm.play().catch(() => {}); addEventListener('pointerdown', tap); }
  const endBgm = () => { if (bgmOff) return; bgmOff = true; removeEventListener('pointerdown', tap); let k = 1; const t = setInterval(() => { k -= .08; if (k <= 0) { clearInterval(t); bgm.pause(); bgm.src = ''; } else bgm.volume = v0 * k; }, 80); };
  const draw = () => { const u = used(), last = u.find(x => x[0] === slot) || u[0]; $('titleGo').hidden = !u.length; $('titleAt').textContent = !u.length ? '' : u.length > 1 ? `記録が${u.length}つあります` : `記録${last[0]} ${slotLine(last[1])}`; $('titleNew').className = u.length ? '' : 'go'; }; draw();
  return new Promise(res => {
    const close = () => { endBgm(); el.hidden = true; document.body.classList.remove('titled'); res(); }, fresh = rich => { S = X.newGame(); if (rich) { S.cheat = 1; X.pay(S, '実験:はじめの資金', 10000000); } save(); stage(); V.setMode('idle'); open(null); begin().catch(fail); };
    const load = (n, d) => { slot = n; S = X.migrate(d) || S; try { localStorage.setItem(KEY + '-slot', n); } catch {} close(); stage(); V.setMode('idle'); open(null); toast(`記録${n} ${slotLine(S)}の続きから`); begin().catch(fail); };
    /* はじめから:どの記録に入れるかを選ぶ。使っている記録は、消してよいか確かめる */
    const pickNew = async rich => { const a = all(); let n = a.find(x => !playedIn(x[1]))?.[0];
      if (used().length) { n = await sheet('<h2>どの記録に入れますか</h2><p>記録は3つまで残せます。使っている記録を選ぶと、その記録は消えます。</p>', [...a.map(([k, d]) => playedIn(d) ? { t: `記録${k} ${slotLine(d)}`, sub: `${slotSub(d)} → 消して、はじめから`, v: k } : { t: `記録${k} 空き`, sub: 'ここに新しく作る', v: k, go: k === n }), { t: 'やめる', v: 0 }]); if (!n) return false;
        const d = a[n - 1][1]; if (playedIn(d) && !await sheet(`<h2>記録${n}を消しますか</h2><p><b>${slotLine(d)}</b>(${slotSub(d)})の記録が消えます。元には戻せません。</p>`, [{ t: 'やめる', v: 0, go: 1 }, { t: '消して、はじめから', v: 1 }])) return false; }
      slot = n || 1; close(); fresh(rich); return true; };
    $('titleGo').onclick = async () => { const u = used(); if (u.length === 1) return load(...u[0]); const n = await sheet('<h2>どの記録を続けますか</h2>', [...u.map(([k, d]) => ({ t: `記録${k} ${slotLine(d)}`, sub: slotSub(d), v: k, go: k === slot })), { t: 'やめる', v: 0 }]); if (n) load(n, u.find(x => x[0] === n)[1]); };
    $('titleNew').onclick = () => pickNew(false);
    $('titleDev').onclick = async () => { const v = await sheet('<h2>開発者メニュー</h2><p>実験用の始め方です。</p>', [{ t: '場面を選んで試す', sub: '大会や演奏会、10年後の結末も、すぐに見られる', v: 'scene', go: 1 }, { t: 'お金1000万円で、はじめから', sub: '入れる記録を選びます', v: 'rich' }, { t: 'もどる', v: null }]); if (!v) return; if (v === 'rich') return void pickNew(true); close(); pickScene(true).catch(fail); };
    $('titleVer').onclick = () => { if (dev) return; if (++taps >= 5) { taps = 0; askPass(); } };
  });
}
$('toTitle').onclick = () => { if (busy) return void ($('toTitle').textContent = '練習や行事が終わってから押してください'); save(); location.reload(); };
$('devOff').onclick = () => { setDev(false); $('menu').close(); toast('開発者モードを終わりました'); };
const drawBest = () => { document.body.classList.toggle('bestOn', bestOn); $('bestBtn').textContent = bestOn ? '表示中(押すと消す)' : '表示する'; $('bestBtn').setAttribute('aria-pressed', bestOn); }; drawBest();
$('bestBtn').onclick = () => { bestOn = !bestOn; try { localStorage.setItem(KEY + '-best', bestOn ? '1' : '0'); } catch {} drawBest(); drawCmds(); };
$('sceneGo').onclick = () => { $('menu').close(); pickScene(); };
/* 実験(チート):今の記録をすぐに書きかえる */
$('cheats').onclick = e => { const b = e.target.closest('button'); if (!b || !dev) return; if (busy) return void toast('練習や行事が終わってから押してください'); const k = b.dataset.k, cl = v => Math.max(0, Math.min(100, v)); S.cheat = 1;
  if (k === 'money') X.pay(S, '実験:資金', 10000000); else if (k === 'skill') S.members.forEach(m => m.sk = m.sk.map(v => cl(v + 20))); else if (k === 'fame') S.rep = S.image = S.trust = 90; else if (k === 'tunes') { S.piece = Math.max(S.piece, 85); if (S.kadai) S.set = Math.max(S.set || 0, 85); for (const t in TUNES) S.tunes[t] = Math.max(S.tunes[t] || 0, 85); } else if (k === 'mood') S.members.forEach(m => { m.mood = 90; m.tired = 0; });
  save(); status(); toast(`実験:${b.textContent}`); };
const fail = e => { console.error(e); const l = $('load'); if (l) l.textContent = 'この端末では3Dを表示できませんでした'; };
let kept = null; const hot = self.claude?.hot; hot?.snapshot?.(() => { try { kept = JSON.parse(localStorage.getItem(slotKey())); } catch {} return { v5: kept }; });
if (hot?.ready) hot.ready(d => start(d).catch(fail)); else start().catch(fail);
