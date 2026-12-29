// ゲームの進行と画面
import * as X from './sim.js';
import * as V from './scene.js';
import * as A from './sound.js';
import { talk, talking, person, HINATA, SENSEI, trial } from './talk.js';
import { cutout, EXPRESSIONS } from './portrait.js';
import { PROMPTS, FACE_PROMPT, FACE_WORDS, FIRST } from './prompts.js';
import { SKILLS, PARTS, TRAITS, SONGS, TUNES, EVENTS, WHEN, HALLS, CONTESTS, DIVS, GEARS, CAMPS, ENS, YEARS, BUDGETS, LIFE, truck, STAGES, ENSTAGES } from './data.js';
import { VENUES, isHall } from './hall.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms / speed)), yen = v => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v)).toLocaleString()}円`, sg = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v);
const KEY = 'suisougaku-v5';
let S = X.newGame(), speed = 1, busy = true, sel = null, preview = 0;
const own = () => Object.keys(PARTS).filter(p => S.members.some(m => m.inst === p));
const L = () => person(X.lead(S)); // その年に部を引っぱる部員
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const mention = m => m.hero ? 'ひなたさん' : m.name + 'さん';

// ---- 共通の窓 ----
function sheet(html, buttons, ready) {
  $('sheetBody').innerHTML = html;
  return new Promise(r => {
    const close = v => { $('sheet').close(); r(v); };
    $('sheetBtns').replaceChildren(...buttons.map(b => { const e = document.createElement('button'); e.type = 'button'; e.className = b.go ? 'go' : ''; e.disabled = !!b.off; e.textContent = b.t; if (b.sub) { const s = document.createElement('small'); s.textContent = b.sub; e.append(s); } e.onclick = () => { const v = typeof b.v === 'function' ? b.v() : b.v; if (v !== undefined) close(v); }; return e; }));
    if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0; ready?.(close);
  });
}
$('sheet').addEventListener('cancel', e => e.preventDefault());
const list = rows => `<ul class="list">${rows.map(([a, b, c]) => `<li class="${c || ''}"><span>${a}</span><span>${b}</span></li>`).join('')}</ul>`;
const info = (title, html) => { $('infoTitle').textContent = title; $('infoBody').innerHTML = html; if (!$('info').open) $('info').showModal(); $('info').scrollTop = 0; };
function toast(t, ms = 2600) { $('toast').textContent = t; $('toast').className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').className = '', ms); }

// ---- いつも見える数字 ----
const nextContest = () => S.contests.length && !S.contests.at(-1).go ? null : X.contests(S)[S.contests.length] || null;
const face = v => v < 24 ? 'やめそう' : v < 35 ? '元気がない' : v < 65 ? 'ふつう' : v < 82 ? '前向き' : '絶好調';
function issue() {
  const g = X.song(S), low = S.members.filter(m => m.mood < 28).sort((a, b) => a.mood - b.mood), f = g && X.fit(S, g);
  if (low.length) return `${low.slice(0, 3).map(mention).join('、')}の元気がない。声をかけよう。`;
  if (X.avgOf(S, 'tired') >= 50) return '疲れがたまり、練習が失敗しやすい。休みも練習のうち。';
  if (S.w < WHEN.join) return `部員は${S.members.length}人。新入部員が入るのは、年に一度、4月3週だけ。`;
  const e = EVENTS.find(e => e.w >= S.w && e.w <= S.w + 2 && (e.must || S.accept[e.id])); const best = e && Math.max(0, ...e.like.map(k => Math.max(0, ...Object.keys(TUNES).filter(t => TUNES[t].kind === k).map(t => S.tunes[t] || 0))));
  if (e && best < 30) return `${e.name}が近い。「${e.like[0]}」の曲を合奏で用意したい。`;
  if (g && nextContest()) {
    if (f.reach >= 2) return `「${g.name}」は${f.label}。「曲と力」で見直せる。`;
    if (S.piece >= f.cap - 1) return `今の力では、曲はこれ以上仕上がらない。${SKILLS[f.gaps.indexOf(Math.min(...f.gaps))]}を伸ばそう。`;
    if (S.piece < 30 && nextContest().w - S.w < 8) return '本番が近いのに、曲の仕上がりが遅れている。合奏を増やそう。';
  }
  if (X.ensNext(S) && S.ens.prep < 60) return `アンサンブルの仕上がりは${Math.round(S.ens.prep)}。「パート」の中のアンサンブル練習で伸ばせる。`;
  if (S.concert && !S.concert.list) return `定期演奏会まで${WHEN.concert - S.w}週。いろいろな種類の曲を用意しよう。`;
  return `今週は${PARTS[S.hot]}が好調。パート練習がよく伸びる。`;
}
function status() {
  const g = X.song(S), P = Math.round(X.power(S)), f = g && X.fit(S, g), top = Math.max(500, P * 1.15, g ? g.power * 1.15 : 0), c = nextContest();
  $('year').textContent = `${S.y}年目`; $('week').textContent = X.weekName(Math.min(47, S.w)); $('goalName').textContent = c ? `${S.song && S.div === 'small' ? '小編成 ' : ''}${c.name}まで` : '定期演奏会まで'; const left = (c ? c.w : WHEN.concert) - S.w; $('left').textContent = left > 0 ? `あと${left}週` : left === 0 ? '今週末!' : '終了';
  const set = (k, v, t) => { $(k + 'Bar').style.width = v + '%'; $(k + 'Num').textContent = Math.round(t ?? v); };
  set('power', P / top * 100, P); set('piece', S.piece); set('mood', X.avgOf(S, 'mood')); set('tired', X.avgOf(S, 'tired'));
  $('need').style.left = g ? g.power / top * 100 + '%' : '-9px'; $('cap').style.left = f ? `calc(${f.cap}% - 2px)` : '-9px';
  $('tPeople').textContent = S.members.length + '人'; $('tMoney').textContent = (S.money / 10000).toFixed(1) + '万'; $('issueText').textContent = issue(); marks();
}
function marks() {
  const l = busy || preview ? [] : S.members.filter(m => m.mood < 28).sort((a, b) => a.mood - b.mood).slice(0, 3);
  $('marks').replaceChildren(...l.map(m => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<span>!</span>'; b.setAttribute('aria-label', `元気のない${mention(m)}を見る`); b.dataset.id = m.id; b.onclick = () => member(m); return b; }));
}
const setBusy = b => { busy = b; document.body.classList.toggle('busy', b); marks(); };
const stage = (where = 'room', roster = S.members, solo = false, hall) => { preview = 0; $('tour').hidden = true; V.setScene(where, roster, { trophies: S.trophies, solo, hall }); document.body.classList.toggle('away', where !== 'room'); document.body.classList.toggle('atPark', where === 'park' || isHall(where)); };

// ---- 音 ----
const SONGLIST = () => [...(S.song ? [[S.song, X.song(S).name, S.piece]] : []), ...Object.entries(S.tunes).map(([k, v]) => [k, TUNES[k].name, v])];
const sound = (id, place, finish, who = S.members, tempo = 1) => A.play(id, who, { place, finish, unity: S.unity, tempo });
// 演奏を聴く。「先へ進む」を押すと途中で終わる
function listen(sec) { return new Promise(r => { const b = $('skipPlay'), done = () => { clearTimeout(t); b.hidden = true; r(); }, t = setTimeout(done, sec * 1000 / speed); b.hidden = false; b.onclick = done; }); }
const fitSec = (sec, max) => Math.min(sec, max);
function practiceSound(k, o) {
  const id = S.song || 'school', of = p => S.members.filter(m => m.inst === p);
  if (['tone', 'rhythm', 'pitch', 'scale', 'listen'].includes(k)) A.practice(k, S.members, { place: 'room', unity: S.unity, finish: 60 });
  else if (k === 'ensemble') { const t = o === 'song' ? S.song : o; sound(t, 'room', o === 'song' ? S.piece : S.tunes[o] || 0); } else if (k === 'section' || k === 'proBand') sound(id, 'room', S.piece || S.tunes.school);
  else if (k === 'part' || k === 'proPart') sound(id, 'room', S.piece || S.tunes.school, of(o)); else if (k === 'ens') sound('eight', 'room', S.ens.prep, X.ensMembers(S));
}

// ---- 部員・曲・予定・お金 ----
const bars = (v, need, w) => `<div class="bars">${SKILLS.map((n, i) => `<div><span>${n}</span><s><i class="${need && v[i] < need[i] - 2 ? 'no' : ''}" style="width:${v[i]}%"></i>${need ? `<u style="left:${need[i]}%"></u>` : ''}</s><span>${Math.round(v[i])}</span></div>`).join('')}</div>`;
let order = 'mood';
function people() {
  const by = { mood: (a, b) => a.mood - b.mood, skill: (a, b) => X.skill(b) - X.skill(a), part: (a, b) => 'fcshtbup'.indexOf(a.inst) - 'fcshtbup'.indexOf(b.inst) };
  info(`部員 ${S.members.length}人`, `<div class="seg">${[['mood', '気がかり順'], ['skill', '腕前順'], ['part', '楽器順']].map(([k, n]) => `<button type="button" data-o="${k}" aria-pressed="${k === order}">${n}</button>`).join('')}</div><p>声かけは週に1人。${S.spoke ? '今週はもう声をかけました。' : '名前を押して選べます。'}</p>
  <div class="people">${[...S.members].sort(by[order]).map(m => `<button type="button" data-m="${m.id}" class="${m.mood < 28 ? 'low' : ''}"><b>${m.name}${m.id === S.lead ? ' <i class="tag">部を引っぱる</i>' : ''}</b><span>腕前 ${Math.round(X.skill(m))}</span><span>${face(m.mood)}</span><small>${m.grade}年 ${PARTS[m.inst]} ${TRAITS[m.trait][0]}${m.worry ? ' 悩みあり' : ''}${S.team && nextContest() && !S.team.includes(m.id) ? ' 控え' : ''}</small></button>`).join('')}</div>`);
}
function member(m) {
  info(m.name, `<p><b>${m.grade}年 ${PARTS[m.inst]}</b>${m.pro ? ' 経験者' : ''}<br>${TRAITS[m.trait][0]}:${TRAITS[m.trait][1]}</p>${bars(m.sk)}${list([['腕前(5つの平均)', Math.round(X.skill(m))], ['やる気', `${Math.round(m.mood)} ${face(m.mood)}`], ['疲れ', Math.round(m.tired)], ['出番の数', m.stage]])}
  ${m.worry ? '<p><b class="alert">悩みを抱えているようです。「話を聞く」と軽くなります。</b></p>' : ''}${m.low ? `<p><b class="alert">やめたい気持ちが${m.low}週続いています。3週続くと、退部の相談に来ます。</b></p>` : ''}<h3>声をかける</h3><div class="seg"><button type="button" data-say="praise" data-id="${m.id}" ${S.spoke || busy ? 'disabled' : ''}>ほめる</button><button type="button" data-say="advise" data-id="${m.id}" ${S.spoke || busy ? 'disabled' : ''}>助言する</button><button type="button" data-say="listen" data-id="${m.id}" ${S.spoke || busy ? 'disabled' : ''}>話を聞く</button></div>
  <p>${S.spoke ? '今週の声かけは終わりました。' : 'ほめる:やる気。助言する:苦手な力。話を聞く:やる気と疲れ。性格によって効き方が変わります。'}</p><p><button type="button" data-back="1">一覧へ</button></p>`);
}
const hear = () => `<h3>演奏を聴きくらべる</h3><div class="form"><label for="hearSong">曲<select id="hearSong">${SONGLIST().map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label></div><div class="row hear"><button type="button" data-hear="old">1年目の春の音</button><button type="button" data-hear="now" class="go">今の音</button><button type="button" data-hear="gold">全国金賞の音</button></div><p id="hearNote" role="status">上達すると、音程、リズム、響き、表情がそろっていきます。</p>`;
function hearPlay(how) {
  if (!A.getVolume()) return void ($('hearNote').textContent = '設定で「音の大きさ」を「なし」以外にしてください。'); A.unlock();
  const id = $('hearSong').value, fin = SONGLIST().find(x => x[0] === id)[2], fix = (v, f, u) => A.play(id, S.members.map(m => ({ ...m, sk: Array(5).fill(v) })), { place: 'civic', finish: f, unity: u });
  if (how === 'old') fix(17, 25, 16); else if (how === 'gold') fix(82, 98, 90); else A.play(id, S.members, { place: 'civic', finish: fin, unity: S.unity });
  $('hearNote').textContent = `${{ old: '1年目の春の音', now: '今の音', gold: '全国金賞の音' }[how]}を鳴らしています。`;
}
$('info').addEventListener('close', () => { if (!busy) A.stop(.3); });
function songTab() {
  const g = X.song(S), b = X.band(S); if (!g) return info('曲と力', `<p>大会の曲は5月1週に決めます。下は、部全体の力です。</p>${bars(b)}${list([['まとまり', Math.round(S.unity)], ['総合力', Math.round(X.power(S))], ['部の文化', Math.round(S.culture)]])}<p>総合力は、全員の腕前の合計です。力は、苦手な部員がいるほど下がります。</p>${hear()}`);
  const M = X.team(S), f = X.fit(S, g), t = Object.entries(S.tunes);
  info(`${g.name} ${'★'.repeat(g.lv)}`, `<p>${g.text}</p><p><b>相性:${f.label}</b>。黒い印が、この曲に必要な力です。</p>${bars(f.b, g.need)}${list([['まとまり', Math.round(S.unity)], ['総合力 / 曲に必要な量', `${Math.round(X.power(S, M))} / ${g.power}`], ['人数 / 合う人数', `${M.length}人 / ${g.size[0]}〜${g.size[1]}人`], ['完成度 / 今の限界', `${Math.round(S.piece)} / ${Math.round(f.cap)}`]])}
  <p>${DIVS[S.div].name}に出場。総合力は、必要な量に届けば十分です。多すぎても点は増えません。</p>${S.w < 12 ? '<p><button type="button" data-change="1">別の曲に変える(完成度は0に戻る)</button></p>' : ''}${hear()}<h3>持ち曲</h3>${list(t.map(([k, v]) => [`${TUNES[k].name}(${TUNES[k].kind})`, Math.round(v)]))}`);
}
function planTab() {
  const l = EVENTS.filter(e => e.w >= S.w).map(e => [e.w, `${e.name}${e.must ? '' : S.accept[e.id] ? '(受けた)' : S.accept[e.id] === false ? '(断った)' : '(依頼が来るかも)'}`, e.like.join('、')]).concat(X.contests(S).map((c, i) => [c.w, c.name, i === S.contests.length && nextContest() ? '出場' : '勝ち進めば']).filter((c, i) => c[0] >= S.w && nextContest() && i >= S.contests.length), [[WHEN.song, '部門と曲を決める', ''], [WHEN.team, 'メンバー選び、合宿の計画', ''], ...(S.camp ? [[WHEN.camp, CAMPS[S.camp].name, '']] : []), [WHEN.leader, '新しい部長を決める', ''], [WHEN.ens, 'アンサンブルの参加受付', ''], ...(S.ens ? ENS.slice(S.ens.results.length).map((c, i) => [c.w, c.name, i ? '勝ち進めば' : '出場']) : []), [WHEN.plan, '定期演奏会の計画', ''], [WHEN.concert, '定期演奏会', S.concert ? `${HALLS[S.concert.hall][0]}席` : '']].filter(x => x[0] >= S.w));
  info('これからの予定', `<p>右側は、喜ばれる曲の種類です。</p>${list(l.sort((a, b) => a[0] - b[0]).map(([w, n, t]) => [`${X.weekName(w)} ${n}`, t]))}`);
}
const book = b => { const l = Object.entries(b || {}).sort((x, y) => y[1] - x[1]), t = l.reduce((a, x) => a + x[1], 0); return l.length ? list([...l.map(([n, v]) => [n, yen(v), v < 0 ? 'minus' : '']), ['差し引き', yen(t), t < 0 ? 'minus' : 'me']]) : '<p>まだ出入りはありません。</p>'; };
function moneyTab() {
  const f = X.forecast(S);
  info('部のお金', `<p class="big">${yen(S.money)}</p><p><b>3月の残高の見込みは、約${yen(Math.round(f.total / 1000) * 1000)}です。</b>${f.total < 0 ? '<br><b class="alert">足りなくなりそうです。</b>バザーや行事の謝礼で補うか、支出を減らしましょう。' : ''}</p>${list(f.rows.map(([n, v]) => [n, yen(v), v < 0 ? 'minus' : '']))}<h3>今年の収支</h3><p>予算方針:${BUDGETS[S.budget].name}</p>${book(S.books)}<h3>楽器を買いかえる</h3><p>良い楽器は、音色と音程の伸びと本番の響きを良くします。${LIFE}年使うと古くなり、1段階下がります。良い楽器ほど、毎月の手入れ代も上がります。</p><div class="people">${own().map(p => { const y = X.gearCost(S, p); return `<button type="button" data-buy="${p}" ${busy || y == null || y > S.money ? 'disabled' : ''}><b>${PARTS[p]}</b><span>${y == null ? '最高級' : yen(y)}</span><span></span><small>今:${GEARS[X.gear(S, p)]}${X.gear(S, p) ? `(あと${LIFE - (S.age[p] || 0)}年)` : ''}${y == null ? '' : ` → ${GEARS[X.gear(S, p) + 1]}`}</small></button>`; }).join('')}</div><h3>最近の出入り</h3>${list([...S.ledger].reverse().slice(0, 24).map(([w, n, v, y]) => [`${y && y !== S.y ? y + '年目 ' : ''}${X.weekName(w)} ${n}`, yen(v), v < 0 ? 'minus' : '']))}`);
}
const outcome = h => h.i < 0 ? '出場なし' : `${DIVS[h.div].name} ${CONTESTS[h.i].name} ${h.medal}`;
function past() {
  info('部の歩み', `${S.history.length ? list(S.history.map(h => [`${h.y}年目 ${outcome(h)}<br><small>部員${h.n}人 演奏会${h.come}人 満足度${h.sat}${h.ens ? ` アンサンブル${ENS[h.ens.i].name.slice(6)}${h.ens.medal}` : ''}</small>`, `${h.total}点`])) : '<p>まだ1年目です。1年を終えるごとに、ここに記録が残ります。</p>'}<h3>積み上げてきたもの</h3>${list([['部の文化(新入生の力と、伸びの限界が上がる)', Math.round(S.culture)], ['演奏の評判', Math.round(S.rep)], ['部のイメージ', Math.round(S.image)], ['地域の信頼', Math.round(S.trust)], ['金賞の数', S.trophies], ['卒業生', `${S.alumni.length}人`]])}`);
}
$('tabs').onclick = e => { const t = e.target.closest('button')?.dataset.t; ({ people, song: songTab, plan: planTab, money: moneyTab, past })[t]?.(); };
$('infoBody').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, m = S.members.find(x => x.id === +(d.m ?? d.id));
  if (d.hear) hearPlay(d.hear); else if (d.buy) { if (!busy && X.buy(S, d.buy)) { status(); save(); moneyTab(); toast(`${PARTS[d.buy]}に${GEARS[X.gear(S, d.buy)]}が届いた`); } }
  else if (d.o) { order = d.o; people(); } else if (d.back) people(); else if (d.m) member(m);
  else if (d.change && !busy) { $('info').close(); setBusy(true); await chooseSong(true); setBusy(false); status(); save(); }
  else if (d.say && !S.spoke && !busy) {
    const good = X.talkTo(S, m, d.say); $('info').close(); status(); save();
    const words = { praise: '先生、見ていてくれたんですね。\nもう少しがんばれそうです!', advise: 'なるほど、そこを直せばいいんですね。\n今日から意識してみます。', listen: '話したら、少し楽になりました。\nありがとうございます。' };
    await talk([[person(m), good ? 'smile' : 'normal', words[d.say] + (good ? '' : '')]]); toast(good ? '性格に合った声かけだった' : '気持ちは伝わった'); status();
  }
};

// ---- 今週のコマンド ----
const O = {
  tone: ['ロングトーン', '長く伸ばす音で、響きのある音色を育てる。'], rhythm: ['リズム練習', '拍を感じ、出だしと長さをそろえる。'], pitch: ['歌う・聴く', '声と耳で音の高さをつかむ。疲れにくい。'], scale: ['音階練習', '指や舌の動きを速く正確にする。'], listen: ['名演を聴く', '良い演奏から、歌わせ方を学ぶ。'],
  section: ['分奏', '木管、金管などに分かれて合わせる。まとまりと曲の両方が進む。'], rest: ['休み', '疲れが取れて、やる気が戻る。演奏は伸びない。'],
  ens: ['アンサンブル練習', '選ばれた少人数のチームを鍛える。ほかの部員は個人練習。'], invite: ['新入生の勧誘', '部の楽しさを伝える。部のイメージも上がる。'], bazaar: ['バザー', '地域の協力で部のお金を集める。'], ads: ['演奏会の宣伝', '町でチラシを配る。定期演奏会のお客さんが増える。'], proBand: ['合奏指導の講師', '講師代が必要。準備なしでも、まとまり、表現力、曲が大きく伸びる。'],
};
const MENU = [
  { id: 'base', name: '基礎', sub: '個人の力', opts: () => ['tone', 'rhythm', 'pitch', 'scale', 'listen'].map(k => [k]) },
  { id: 'part', name: 'パート', sub: '準備', opts: () => [...(X.ensNext(S) ? [['ens']] : []), ['section'], ...own().sort((a, b) => (b === S.hot) - (a === S.hot)).map(p => ['part', p])] },
  { id: 'ens', name: '合奏', sub: '曲づくり', opts: () => [...(S.song && nextContest() ? [['ensemble', 'song']] : []), ...Object.keys(TUNES).map(t => ['ensemble', t]), ...(S.song && !nextContest() ? [['ensemble', 'song']] : [])] },
  { id: 'rest', name: '休み', sub: '回復', opts: () => [['rest']] },
  { id: 'etc', name: 'その他', sub: 'お金と人', opts: () => [...(S.w < WHEN.join ? [['invite']] : []), ...(S.concert && S.w <= WHEN.concert ? [['ads']] : []), ['bazaar'], ['proBand'], ...own().map(p => ['proPart', p])] },
];
const label = ([k, o]) => k === 'part' ? `${PARTS[o]}` : k === 'proPart' ? `${PARTS[o]}のレッスン` : k === 'ensemble' ? (o === 'song' ? X.song(S).name : TUNES[o].name) : O[k][0];
const cost = ([k, o]) => k === 'proPart' ? X.lessonCost(S, 20000) : k === 'proBand' ? X.lessonCost(S, 40000) : k === 'ensemble' && o !== 'song' && S.tunes[o] == null ? 5000 : 0;
function describe([k, o]) {
  if (k === 'part') return `${PARTS[o]}の苦手な力が大きく伸びる。ほかの部員は個人練習。${o === S.hot ? '今週は好調で、よく伸びる。' : ''}`;
  if (k === 'proPart') return `${yen(cost([k, o]))}。プロに習い、大きく伸びる。その後4週間、このパートの伸びが2割増える。ほかの部員も刺激を受けて伸び、合奏の準備にもなる。`;
  if (k === 'ensemble') { const r = S.prep != null && S.w - S.prep <= 2 ? '' : '準備不足なので、効果は半分になる。先にパート練習か分奏を。'; return o === 'song' ? `大会の曲を仕上げる。${r}` : `行事や演奏会で使う「${TUNES[o].kind}」の曲。今の仕上がり ${Math.round(S.tunes[o] || 0)}。${S.tunes[o] == null ? '楽譜代5,000円。' : ''}${r}`; }
  return O[k][1];
}
$('cmds').innerHTML = MENU.map(c => `<button type="button" data-c="${c.id}" aria-pressed="false">${c.name}<small>${c.sub}</small></button>`).join('');
function open(id, pick) {
  const c = MENU.find(x => x.id === id); $('plan').hidden = !c; $('issue').hidden = !!c; document.querySelectorAll('#cmds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === id)); sel = null; if (!c) return;
  const l = c.opts(), i = pick ?? 0; sel = l[i]; const old = $('opts').scrollLeft;
  $('opts').hidden = l.length < 2; $('opts').innerHTML = l.map((o, n) => `<button type="button" data-i="${n}" aria-pressed="${n === i}">${label(o)}${o[0] === 'part' && o[1] === S.hot ? '<small>好調</small>' : ''}</button>`).join(''); $('opts').scrollLeft = pick == null ? 0 : old; $('opts').dataset.c = id;
  const E = X.FLAT[sel[0]], up = E.sk ? SKILLS.filter((_, n) => E.sk[n] > 1.5) : [], extra = [...up, ...(E.unity > 1 ? ['まとまり'] : []), ...(sel[0] === 'ensemble' && sel[1] !== 'song' ? ['曲の仕上がり'] : E.piece ? ['完成度'] : [])], fail = E.tired < 0 || ['invite', 'bazaar', 'ads'].includes(sel[0]) ? 0 : X.FAIL(S), y = cost(sel);
  $('planText').textContent = describe(sel); $('risk').innerHTML = `<b>${extra.length ? '伸びる:' + extra.join('、') + '<br>' : ''}やる気 ${sg(E.mood)} 疲れ ${sg(E.tired)} 失敗 ${fail}%</b>`; const poor = y > 0 && y > S.money; $('planGo').disabled = poor; $('planGo').textContent = poor ? 'お金が足りない' : '今週はこれにする';
}
$('cmds').onclick = e => { const b = e.target.closest('button'); if (b && !busy) open(b.dataset.c); };
$('opts').onclick = e => { const b = e.target.closest('button'); if (b) open($('opts').dataset.c, +b.dataset.i); };
$('planNo').onclick = () => open(null);
$('planGo').onclick = async () => {
  if (!sel || busy) return; const [k, o] = sel, name = label(sel), w = S.w; open(null); setBusy(true); if (preview) stage();
  V.setMode({ rest: 'rest', invite: 'rest', bazaar: 'rest', ads: 'rest', listen: 'rest', part: 'part', proPart: 'part', ens: 'part', pitch: 'sing', ensemble: 'ensemble', section: 'ensemble', proBand: 'ensemble' }[k] || 'tone', k === 'ens' ? null : o);
  practiceSound(k, o); toast(`${X.weekName(w)} ${k === 'part' ? name + 'のパート練習' : name}`, 1500 / speed); const b0 = X.band(S), t0 = { ...S.tunes }, r = X.practice(S, k, o); await wait(2600);
  const d = X.band(S).map((v, i) => [SKILLS[i], v - b0[i]]).filter(x => x[1] >= .15).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, v]) => `${n} +${v.toFixed(1)}`); if (r.dp > .5) d.push(`完成度 +${Math.round(r.dp)}`); if (r.du > .8) d.push(`まとまり +${Math.round(r.du)}`); if (k === 'ensemble' && o !== 'song') d.push(`${TUNES[o].name} +${Math.round(S.tunes[o] - (t0[o] || 0))}`);
  toast([r.bad ? '疲れで集中が切れ、効果は半分だった' : '', d.join(' '), ...r.notes].filter(Boolean).join('\n') || 'ひと息ついた', 3200 / speed); status(); await wait(r.notes.length || r.bad ? 2800 : 1700); A.stop(.7); V.setMode('idle');
  await weekend(); await endOfWeek(); await begin();
};

// ---- 行事と大会 ----
const tuneList = () => Object.entries(S.tunes);
async function perform(where, id, finish, max = 8, hall) { stage(where, S.members, false, hall); V.setMode('ensemble'); await show(fitSec(sound(id, where, finish), max)); A.stop(.6); }
// ホールでは、途中で舞台の奥から客席を見せる
async function show(sec) { const t = V.hall() && sec >= 5 ? [['house', .45], ['front', .78]].map(([s, k]) => setTimeout(() => V.setShot(s), sec * k * 1000 / speed)) : []; await listen(sec); t.forEach(clearTimeout); }
async function ovation(q) { A.applause(q); if (!V.hall()) return; V.setMode('rest'); V.setShot('house'); V.clap(q); await wait(2300); }
const guests = { culture: { fill: .94, who: 'school', title: '文化祭 吹奏楽部ステージ' }, senior: { fill: .72, who: 'senior', title: '敬老のつどい' }, city: { fill: .62, who: 'town', title: '市民音楽祭' }, joint: { fill: .66, who: 'rival', title: '吹奏楽 合同演奏会' }, gradu: { fill: .97, who: 'school', title: '卒業証書授与式', rite: 1 } };
const concertHall = (c = S.concert) => [HALLS[c.hall][2], { fill: Math.round(Math.min(1, X.crowd(S, c) / HALLS[c.hall][0]) * 100) / 100, who: 'home', deco: c.deco, title: S.y === YEARS ? '吹奏楽部 10周年記念 定期演奏会' : `吹奏楽部 第${S.y}回 定期演奏会` }];
async function weekend() {
  for (const e of EVENTS) if (e.w === S.w && !S.done[e.id] && (e.must || S.accept[e.id])) {
    const t = await sheet(`<h2>${e.name}</h2><p>${e.text}<br><b>喜ばれる曲:${e.like.join('、')}${e.best ? `<br>この行事の定番:${TUNES[e.best].name}` : ''}</b></p><h3>どの曲を演奏しますか</h3>`, tuneList().map(([k, v]) => ({ t: TUNES[k].name, sub: `${TUNES[k].kind} 仕上がり ${Math.round(v)}${k === e.best ? ' 定番の曲' : ''}`, v: k })));
    const fin = S.tunes[t]; toast(`${e.name}\n${TUNES[t].name}`, 2600 / speed); let r, game = ''; if (e.id === 'baseball') { stage('park'); r = X.show(S, e, t); S.done[e.id] = 1; game = await baseball(t, fin, r.q); } else { await perform(e.place, t, fin, 8, guests[e.id]); r = X.show(S, e, t); S.done[e.id] = 1; await ovation(r.q); } V.setMode('rest'); status();
    await sheet(`<h2>${e.name}の結果</h2><p class="big">${r.q > 60 ? '大成功' : r.q > 42 ? '成功' : r.q > 25 ? 'まずまず' : 'ほろ苦い本番'}</p><p>${r.ok ? '選んだ曲が、お客さんの好みに合いました。' : r.q > 42 ? '好みの曲とは少し違いましたが、演奏の力で楽しんでもらえました。' : '曲がこの場に合わず、反応は今ひとつでした。'}${r.q <= 25 ? 'もっと仕上げてから臨みたいところです。' : ''}</p>${game ? `<p><b>${game}</b></p>` : ''}${list([...r.got.map(([n, v]) => [n, sg(v)]), ...(e.pay ? [['謝礼', yen(e.pay)]] : []), ...(e.car ? [['運搬費', yen(-e.car), 'minus']] : [])])}`, [{ t: '学校へ戻る', v: 1, go: 1 }]); stage(); V.setMode('idle');
  }
  const i = S.contests.length, c = nextContest(); if (c && c.w === S.w) await contest(c, i);
  if (X.ensNext(S)?.w === S.w) await ensContest();
  if (S.w === WHEN.concert && S.concert && !S.concert.list) await bigConcert();
}
// 野球応援:応援の出来で、最後の打席の結果が変わる
async function baseball(t, fin, q) {
  const l = L(), us = [0, 0, 1, 0, '', 1], hit = q > 42; V.setMode('rest'); A.cheer(false);
  await talk([[l, 'serious', '先生、9回の裏、同点です!\nランナーは三塁。'], [SENSEI, 'serious', 'ここで一本出れば、勝ちだ。\nスタンドの音を、打席まで届けよう!']]);
  V.setShot('field'); V.setMode('ensemble'); V.park().score([0, 1, 0, 0, 0, 1], us); toast(`野球応援\n${TUNES[t].name}`, 2200 / speed); sound(t, 'park', fin, S.members, 1.12); await listen(5);
  V.setShot('front'); await listen(5); V.setShot('field'); V.park().hit(hit); await wait(1750); A.bat();
  if (hit) { await wait(500); A.cheer(); us[5] = 2; V.park().score([0, 1, 0, 0, 0, 1], us); toast('打った! サヨナラ!', 2200 / speed); } else { A.cheer(false); toast('惜しい! 捕られた', 2000 / speed); }
  await wait(2600); A.stop(.8); return hit ? '応援に背中を押され、わが校はサヨナラ勝ち!' : '試合は延長の末、惜しくも敗れました。それでも、選手たちはスタンドに深く礼をしました。';
}
async function contest(c, i) {
  const M = X.team(S), n = M.length, big = truck(n), share = big / 2, trip = c.cost + c.ride * n; if (i === 3 && !S.done.support) { S.done.support = 1; const y = Math.round(S.trust) * 12000; X.pay(S, '全国大会の遠征支援', y); await sheet(`<h2>街からの応援</h2><p>全国大会へ向かうわたしたちのために、街の人たちが募金をしてくれました。</p><p class="big">${yen(y)}</p>`, [{ t: 'ありがとうございます', v: 1, go: 1 }]); }
  const cart = await sheet(`<h2>${c.name}</h2><p>いよいよ本番です。参加費と移動に${yen(trip)}かかります。楽器を運ぶトラックを決めてください。</p>${list([['部のお金', yen(S.money)]])}`, [
    { t: n > 36 ? '大型トラック' : '中型トラック', sub: `${yen(big)}。すべての楽器を運べる`, v: 'mid', go: 1, off: S.money < trip + big }, { t: '近くの学校と相乗り', sub: `${yen(share)}。早朝出発で疲れる`, v: 'share', off: S.money < trip + share }, { t: '小型トラック', sub: '1万5千円。大きな打楽器を置いていく(点が下がる)', v: 'small', off: S.money < trip + 15000 },
    ...(S.money < trip + 15000 ? [{ t: '緊急の募金を呼びかける', sub: '必要な分は集まるが、やる気と部のイメージが下がる', v: 'beg' }] : [])]);
  if (cart === 'beg') { X.pay(S, '緊急の募金', trip + 15000 - S.money); S.image = Math.max(0, S.image - 6); S.members.forEach(m => m.mood = Math.max(5, m.mood - 6)); }
  X.pay(S, `${c.name}の参加費と移動`, -trip); X.pay(S, 'トラック', -{ mid: big, share, small: 15000, beg: 15000 }[cart]); if (cart === 'share') S.members.forEach(m => m.tired = Math.min(100, m.tired + 8));
  let extra = cart === 'small' || cart === 'beg' ? -3 : 0; const g = X.song(S), f = X.fit(S, g), solo = M.filter(m => m.inst === g.key).sort((a, b) => X.skill(b) - X.skill(a))[0] || X.lead(S); const place = STAGES[i]; stage(place, M, false, { fill: [.5, .68, .86, 1][i], who: 'rival', title: `吹奏楽コンクール ${c.name}` }); toast(`${c.name}の会場\n${VENUES[place].name}`, 2600 / speed); status(); await wait(2400);
  const roll = p => Math.random() * 100 < p, lim = v => Math.round(Math.max(15, Math.min(92, v))), p1 = lim(30 + X.skill(solo) * .6 + solo.mood * .25 + (solo.trait === 'stage' ? 15 : solo.trait === 'shy' ? -15 + solo.stage * 2 : 0)), p2 = lim(25 + S.unity * .7), p3 = lim(20 + f.b[4] * .8 + S.piece * .2);
  const res = (ok, a, b, say) => { extra += ok ? a : b; return [[SENSEI, ok ? 'smile' : 'sad', ok ? say : '(うまく伝わらなかった……。\n気持ちを切りかえよう)']]; };
  await talk([[person(solo), 'serious', `先生、もうすぐ出番です。\n${solo.trait === 'shy' ? '手が、少し震えます。' : '準備はできています。'}`],
    [SENSEI, 'serious', `(${mention(solo)}の見せ場が来る)`, [{ t: `思い切り吹かせる(成功 ${p1}%)`, do: () => res(roll(p1), 2.5, -2, '(いい音だ! 会場の空気が変わった)') }, { t: '落ち着いて、いつもどおりに', do: () => (extra += .5, [[SENSEI, 'normal', '(安定している。このまま行こう)']]) }]],
    [SENSEI, 'serious', '(静かな場面だ。響きをどう作る?)', [{ t: `ぎりぎりまで音量を落とす(成功 ${p2}%)`, do: () => res(roll(p2), 2, -1.5, '(全員の息がそろった……!)') }, { t: '無理のない音量で歌わせる', do: () => (extra += .5, [[SENSEI, 'normal', '(自然な響きだ)']]) }]],
    [SENSEI, 'serious', '(最後の山場。すべてを出し切ろう)', [{ t: `テンポを揺らして大きく歌う(成功 ${p3}%)`, do: () => res(roll(p3), 3, -2.5, '(みんな、最高だ!)') }, { t: '練習どおりにまとめる', do: () => (extra += .5, [[SENSEI, 'normal', '(よくやった。胸を張ろう)']]) }]]]);
  V.setMode('ensemble'); toast(`演奏中\n${g.name}`, 2600 / speed); await show(sound(S.song, place, S.piece, M)); A.stop(1); V.setMode('rest');
  const sc = X.contestScore(S, extra), J = X.judge(S, i, sc.score); await ovation(sc.score);
  await sheet(`<h2>${c.name} 結果発表</h2><p>わたしたちの演奏は……</p><p class="big">${J.me.medal}</p><p>${sc.score.toFixed(1)}点</p>`, [{ t: i < X.contests(S).length - 1 ? '代表校の発表を聞く' : '全体の結果を見る', v: 1, go: 1 }]);
  const worst = sc.parts.filter(p => p[1] < -1).sort((a, b) => a[1] - b[1])[0], tip = worst ? { '曲に力が届かなかった': `「${g.name}」は${f.label}曲でした。必要な力を伸ばすか、合う曲を選びましょう。`, '響きが薄かった': '曲に対して総合力が足りません。一人一人を伸ばすか、少人数に合う曲を選びましょう。', 'やる気と疲れ': '疲れやすさが響きました。本番前に休みを入れましょう。', '本番の判断': '勝負どころで力が出せませんでした。小さな本番を重ねると強くなります。' }[worst[0]] : S.piece < 45 ? '曲の仕上がりを上げると、まだ伸びます。' : S.unity < 45 ? '分奏と合奏で、まとまりを育てましょう。' : '';
  await sheet(`<h2>${J.me.go ? `${CONTESTS[i + 1].name}へ進出!` : i === X.contests(S).length - 1 ? `${DIVS[S.div].name}の最後の舞台を終えました` : J.me.medal === '金賞' ? '金賞。でも、代表には届かず' : '代表には届きませんでした'}</h2>${list(J.all.map((x, k) => [`${k + 1}位 ${x.name}`, `${x.medal}${x.go ? ' 代表' : ''} ${x.score.toFixed(1)}`, x.me ? 'me' : '']))}<h3>点の内わけ</h3>${list(sc.parts.map(([n, v]) => [n, v.toFixed(1), v < 0 ? 'minus' : '']))}${tip ? `<p><b>次の一手</b> ${tip}</p>` : ''}`, [{ t: '学校へ帰る', v: 1, go: 1 }]);
  stage(); status(); await talk(J.me.go ? [[L(), 'surprise', '呼ばれた……!\n先生、わたしたち、呼ばれました!'], [L(), 'smile', 'まだこのメンバーで吹けるんですね!']] : i === X.contests(S).length - 1 ? [[L(), 'smile', S.div === 'small' ? '小編成の部、いちばん上まで来ました!\n……次は、全国につながる大編成ですね。' : 'これが、全国の舞台……。\nここまで来られたんですね、わたしたち。'], [SENSEI, 'smile', '胸を張って帰ろう。\nみんなの音は、しっかり届いたよ。']] : [[L(), 'sad', '……悔しいです。\nもっと、このメンバーで吹きたかった。'], [SENSEI, 'normal', 'その気持ちが、次の音になる。\nさあ、顔を上げよう。']]);
}
async function ensContest() {
  const c = X.ensNext(S), l = X.ensMembers(S), a = l.sort((p, q) => X.skill(q) - X.skill(p))[0]; let extra = 0; if (S.ens.results.length) X.pay(S, `${c.name}の移動`, -Math.max(0, Math.min(S.money, 3000 * l.length))); const n = S.ens.results.length, place = ENSTAGES[n]; stage(place, l, true, { fill: [.35, .5, .7][n], who: 'rival', title: c.name }); toast(`${c.name}の会場\n${VENUES[place].name}`, 2600 / speed); status(); await wait(2000);
  const p = Math.round(Math.max(20, Math.min(90, 30 + S.ens.prep * .5 + a.stage)));
  await talk([[person(a), 'serious', `先生、${c.name}です。\n指揮者がいないので、\nわたしたちだけで息を合わせます。`], [SENSEI, 'normal', '', [{ t: `互いの音を信じて、攻めておいで(成功 ${p}%)`, do: () => { const ok = Math.random() * 100 < p; extra = ok ? 5 : -4; return [[person(a), ok ? 'smile' : 'surprise', ok ? 'はい! 行ってきます!' : 'は、はい……!']]; } }, { t: 'いつもの音で大丈夫', do: () => (extra = 1, [[person(a), 'normal', 'はい。落ち着いて吹いてきます。']]) }]]]);
  V.setMode('ensemble'); toast('アンサンブル 演奏中', 2400 / speed); await show(fitSec(sound('eight', place, S.ens.prep, l), 10)); A.stop(.8); V.setMode('rest'); const J = X.ensPlay(S, extra); await ovation(J.me.score);
  await sheet(`<h2>${c.name}</h2><p class="big">${J.me.medal}</p><p>${J.me.go ? '次の大会への代表に選ばれました!' : '出場した部員は、大きな経験を積みました。'}</p>${list(J.all.map((x, k) => [`${k + 1}位 ${x.name}`, `${x.medal}${x.go ? ' 代表' : ''} ${x.score.toFixed(1)}`, x.me ? 'me' : '']))}`, [{ t: '学校へ帰る', v: 1, go: 1 }]); stage(); V.setMode('idle'); status();
}
async function campWeek() {
  const c = CAMPS[S.camp], total = c.yen * S.members.length;
  if (total > S.money) { S.camp = null; await sheet('<h2>合宿は中止に</h2><p>部のお金が足りなくなり、合宿は取りやめになりました。</p>', [{ t: '学校で練習する', v: 1, go: 1 }]); return false; }
  stage(S.camp === 2 ? 'camp' : 'room'); const t = await sheet(`<h2>${c.name}</h2><p>${c.text}<br>3泊4日の目標を決めてください。疲れがたまるので、来週の地区大会に響くこともあります。</p>`, [{ t: '曲を仕上げる', sub: '完成度が大きく上がる', v: 'song', go: 1 }, { t: '一人一人を鍛える', sub: '5つの力がすべて伸びる', v: 'skill' }, { t: '仲間のきずなを深める', sub: 'まとまりとやる気が上がる', v: 'friend' }]);
  V.setMode('ensemble'); sound(S.song || 'school', S.camp === 2 ? 'camp' : 'room', S.piece); toast(`${c.name}\n1日目`, 1500 / speed); await wait(1900); V.setMode('part'); toast('2日目 朝から晩まで練習', 1500 / speed); await wait(1900); A.stop(1); V.setMode('rest'); toast('最後の夜', 1400 / speed); await wait(1500);
  const [m] = [...S.members].sort((a, b) => a.mood - b.mood); await talk([[person(m), 'normal', '先生、星がきれいですね。\n……正直、やめようか迷ったこともあったんです。'], [person(m), 'smile', 'でも、今日の合奏は楽しかった。\nもう少し、うまくなりたいです。'], [SENSEI, 'smile', '明日の朝いちばんの音を、\n楽しみにしているよ。']]);
  const [dp, du] = X.camp(S, t); m.worry = 0; await sheet(`<h2>合宿を終えて</h2>${list([['完成度', '+' + Math.round(dp)], ['まとまり', '+' + Math.round(du)], ['疲れ', Math.round(X.avgOf(S, 'tired'))], ['費用', yen(-total), 'minus']])}<p>全員の5つの力も伸びました。</p>`, [{ t: '学校へ帰る', v: 1, go: 1 }]); stage(); V.setMode('idle'); return true;
}
async function chooseLeader() {
  const l = X.leaders(S); if (!l.length) return; const old = X.lead(S);
  if (old.grade === 3) await talk([[person(old), 'smile', '先生、そろそろ次の部長を決める時期ですね。\nいい後輩たちが育っています。']]);
  const id = await sheet('<h2>新しい部長を決める</h2><p>これから1年、部を引っぱる部員です。性格によって、部への影響が変わります。</p><div class="pick">' + l.map(m => `<button type="button" data-s="${m.id}"><em>腕前 ${Math.round(X.skill(m))}</em><b>${m.name}</b><br>${m.grade}年 ${PARTS[m.inst]} ${TRAITS[m.trait][0]}<br>${X.LEAD[m.trait][0]}:${X.LEAD[m.trait][1]}</button>`).join('') + '</div>', [], close => $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(+b.dataset.s)));
  const m = S.members.find(x => x.id === id); X.setLeader(S, m); status(); await talk([[person(m), 'surprise', 'わたしが、部長……ですか?'], [SENSEI, 'smile', '君となら、もっといい部になる。\n頼んだよ。'], [person(m), 'smile', 'はい! 精いっぱい、がんばります!']]);
}
async function chooseTeam() {
  const D = DIVS[S.div], n = S.members.length; if (n <= D.max) return;
  const how = await sheet(`<h2>コンクールメンバーを選ぶ</h2><p>部員${n}人のうち、${D.name}に出られるのは${D.max}人。${n - D.max}人は控えになります。控えの部員は、やる気が下がります。</p>`, [{ t: '実力順', sub: '腕前の高い順。演奏はいちばん強い', v: 'skill', go: 1 }, { t: '3年生を優先', sub: '最後の夏を大切にする。来年の経験者は減る', v: 'senior' }, { t: 'がんばりも見る', sub: '腕前とやる気の両方で選ぶ', v: 'mood' }]);
  const out = X.setTeam(S, how), m = out.sort((a, b) => b.grade - a.grade)[0]; if (m) await talk([[person(m), 'sad', '名前、呼ばれませんでした……。'], [SENSEI, 'normal', '君の音が必要な場所は、ほかにもある。\n秋の演奏会、中心を任せたい。'], [person(m), 'serious', '……はい。次は、必ず。']]);
}
async function planCamp() {
  const n = S.members.length; S.camp = await sheet(`<h2>夏の合宿を計画する</h2><p>7月3週に合宿ができます。大きく伸びますが、疲れもたまります。地区大会はその翌週です。</p>${list([['部のお金', yen(S.money)], ['大会1回の目安', yen(60000 + X.team(S).length * 1000)]])}`, [...CAMPS.map((c, i) => c && { t: c.name, sub: `${c.text} ${yen(c.yen * n)}`, v: i, off: c.yen * n > S.money }).filter(Boolean).reverse(), { t: '合宿はしない', sub: 'いつもどおり学校で練習', v: 0 }]);
}
async function enterEns() {
  const l = X.ensTeams(S); if (!l.length || S.money < 15000) return;
  const id = await sheet(`<h2>アンサンブルコンテスト</h2><p>3〜8人の小さなチームで出る、指揮者のいない大会です。1月から始まり、県、支部、全国と続きます。出た部員は大きく伸びます。参加費と楽譜で15,000円。</p><div class="pick">${l.map(t => { const m = X.ensPick(S, t.id, 'skill'); return `<button type="button" data-s="${t.id}"><em>${m.length}人</em><b>${t.name}</b><br>平均の腕前 ${Math.round(m.reduce((a, x) => a + X.skill(x), 0) / m.length)}:${m.map(x => x.name).join('、')}</button>`; }).join('')}</div>`, [{ t: '今年は出ない', v: 'no' }], close => $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(b.dataset.s)));
  if (id === 'no') return; const how = await sheet('<h2>誰を出しますか</h2>', [{ t: '腕前の高い順', sub: '結果をねらう', v: 'skill', go: 1 }, { t: '下級生を優先', sub: '来年の中心になる部員を育てる', v: 'young' }]); const t = X.ensEnter(S, id, how); toast(`${t.map(mention).join('、')}が出場する`, 3600);
}
async function bigConcert() {
  const c = S.concert, all = [...(S.song ? [['song', X.song(S).name, '本格', S.piece]] : []), ...tuneList().map(([k, v]) => [k, TUNES[k].name, TUNES[k].kind, v])].sort((a, b) => b[3] - a[3]);
  const l = await sheet(`<h2>${S.y === YEARS ? '10周年記念 定期演奏会' : '定期演奏会'}</h2><p>${S.y === YEARS ? `この10年の卒業生${S.alumni.length}人にも、案内状を送りました。` : ''}1年の集大成です。演奏する曲を、4曲まで選んでください。<b>いろいろな種類</b>があると、幅広いお客さんが喜びます。</p><div class="checks">${all.map(([k, n, t, v], i) => `<label><input type="checkbox" id="pg-${k}" value="${k}" ${i < 4 ? 'checked' : ''}><span>${n}</span><span>${t} ${Math.round(v)}</span></label>`).join('')}</div>`, [{ t: '幕を開ける', go: 1, v: () => { const a = [...document.querySelectorAll('.checks input:checked')].map(x => x.value); if (a.length && a.length <= 4) return a; toast('1曲から4曲の間で選んでください'); } }]);
  const house = concertHall(c); stage(house[0], S.members, false, house[1]); V.setMode('rest'); if (S.y === YEARS) await talk([[HINATA, 'smile', '先生、お久しぶりです! 覚えていますか?\n最初の年の、水野ひなたです。'], [SENSEI, 'surprise', 'ひなたさん……! もちろんだ。'], [HINATA, 'smile', '6人だった音楽室が、こんなに……。\n今日は、わたしたち卒業生も\n最後の曲で一緒に吹かせてください!']]); for (const [n, k] of l.entries()) { const id = k === 'song' ? S.song : k; toast(`${n ? `${n + 1}曲目` : '定期演奏会 開演'}\n${k === 'song' ? X.song(S).name : TUNES[k].name}`, 2400 / speed); await perform(...((h) => [h[0], id, k === 'song' ? S.piece : S.tunes[k], n === l.length - 1 ? 14 : 6, h[1]])(house)); await wait(500); } X.concert(S, l); await ovation(c.sat); status(); V.setMode('rest'); const v = S.members[0], say = [];
  const add = (ok, a, b) => say.push(ok ? a : b); add(c.play > 45, '「音がきれいで、涙が出ました」(60代)', '「もっと上手になった姿も、また聴きたいです」(40代)'); add(c.prog > 62, '「知っている曲も難しい曲もあって、飽きませんでした」(30代)', '「似た雰囲気の曲が続いて、子どもが少し退屈していました」(30代)'); add(c.full > 70, '「満席の熱気がすごかった!」(中学生)', '「空席が目立って、もったいないと思いました」(50代)'); if (c.want > c.seats) say.push(`「満席で入れませんでした。来年はもっと大きな会場で」(${c.want - c.seats}人が入れず)`);
  await sheet(`<h2>定期演奏会の結果</h2><p class="big">${c.come}人</p>${list([['満足度', `${Math.round(c.sat)}点`], ['演奏の出来', Math.round(c.play)], ['曲目の良さ', Math.round(c.prog)], ['演出', c.stage], ['席の埋まり具合', Math.round(c.full) + '%']])}<h3>お客さんのアンケート</h3>${say.map(t => `<p>${t}</p>`).join('')}`, [{ t: '客席に礼をする', v: 1, go: 1 }]); stage(); V.setMode('idle');
}
async function endOfWeek() {
  const r = X.endWeek(S);
  for (const m of r.leave) {
    const p = X.keepChance(m); let left = false;
    await talk([[person(m), 'sad', m.tired > 55 ? '先生……もう、体がついていきません。\n部を、やめようと思います。' : '先生、すみません。\n吹いていても、楽しくなくなってしまって……。\n部を、やめようと思います。'], [SENSEI, 'serious', '', [
      { t: `もう一度、一緒にやろう(思いとどまる ${p}%)`, do: () => X.persuade(m) ? [[SENSEI, 'normal', '君の音が必要なんだ。\n少し休んで、また来てくれないか。'], [person(m), 'surprise', '……わたしの音が、ですか。'], [person(m), 'smile', 'もう少しだけ、続けてみます。']] : (left = true, [[SENSEI, 'normal', '君の音が必要なんだ。'], [person(m), 'sad', 'ありがとうございます。\nでも、もう決めたんです。\n……お世話になりました。']]) },
      { t: '気持ちを尊重する', do: () => (left = true, [[SENSEI, 'sad', '……そうか。気づけなくて、すまなかった。\nここまで、ありがとう。'], [person(m), 'sad', 'お世話になりました。']]) }]]]);
    if (left) { X.quit(S, m); stage(); status(); await sheet(`<h2>${m.name}さんが退部しました</h2><p>${PARTS[m.inst]}の席が1つ空きました。${S.w > WHEN.join ? '次に部員が入ってくるのは、来年の4月です。' : ''}</p>${S.members.some(x => x.inst === m.inst) ? '' : `<p><b>${PARTS[m.inst]}の奏者がいなくなりました。</b></p>`}<p>仲間のやる気と、部のイメージが下がりました。</p>`, [{ t: '前を向く', v: 1, go: 1 }]); }
  }
}

// ---- 週のはじめ ----
async function chooseSong(again) {
  if (!again) { const n = S.members.length, p = X.band(S).reduce((a, b) => a + b, 0) / 5, rec = n <= 30 && p < 46 ? 'small' : 'open'; S.div = await sheet(`<h2>どの部門に出ますか</h2><p>今は${n}人の部です。</p>`, Object.entries(DIVS).map(([k, d]) => ({ t: d.name + (k === rec ? '(おすすめ)' : ''), sub: d.text + (n > d.max ? ` ${n - d.max}人が控えになります。` : ''), v: k, go: k === rec }))); }
  const M = X.team(S), best = [...SONGS].sort((a, b) => a.lv - b.lv).map(g => [g, X.fit(S, g)]);
  const id = await sheet(`<h2>大会の曲を選ぶ</h2><p>${DIVS[S.div].name}に${M.length}人で出場。総合力${Math.round(X.power(S, M))}。難しい曲は高い点をねらえますが、力が足りないと逆効果です。大きな曲ほど良いわけではありません。</p><div class="pick">${best.map(([g, f]) => { const i = f.gaps.map((d, k) => d * (g.w[k] ? 1 : 0)).indexOf(Math.min(...f.gaps.map((d, k) => d * (g.w[k] ? 1 : 0)))); return `<button type="button" data-s="${g.id}"><em class="r${f.reach < 2 && f.label !== 'ぴったり' ? 1 : f.reach}">${f.label}</em><b>${'★'.repeat(g.lv)} ${g.name}</b><br>${g.text}<br>${g.size[0]}〜${g.size[1]}人向き 活躍:${PARTS[g.key]} 楽譜${yen(g.cost)}${f.gaps[i] < -2 ? `<br>足りない力:${SKILLS[i]}(あと${Math.round(-f.gaps[i])})` : ''}</button>`; }).join('')}</div>`, again ? [{ t: '今の曲のままにする', v: 'keep' }] : [], close => { $('sheetBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => close(b.dataset.s)); });
  if (id === 'keep' || id === S.song) return; S.song = id; S.piece = 0; const g = X.song(S), f = X.fit(S, g); X.pay(S, `楽譜「${g.name}」`, -g.cost); status();
  await talk(f.reach >= 2 ? [[L(), 'surprise', `「${g.name}」……!\nあこがれの曲ですけど、今のわたしたちに\n吹けるんでしょうか。`], [L(), 'sad', '楽譜を見て、固まっている子もいます……。']] : [[L(), 'smile', `「${g.name}」ですね!\nこの曲、わたしたちに合っている気がします。`]]);
}
async function planConcert() {
  const sels = [['hall', '会場', HALLS.map(([n, y, p], i) => [i, `${VENUES[p].name} ${n}席(${yen(y)})`])], ['price', '入場料', [[0, '無料(寄付を募る)'], [500, '500円(来る人が1割減る)'], [1000, '1,000円(来る人が2割5分減る)']]], ['deco', '演出', [[0, 'プログラムだけ(1万円)'], [1, '司会と照明(3万円)'], [2, '照明と共演の合唱団(6万円)']]], ['ad', '宣伝', [[0, 'しない'], [50, 'ポスター(1万円)'], [100, 'ポスターと招待状(3万円)']]]];
  const read = () => Object.fromEntries(sels.map(([k]) => [k, +$('cp-' + k).value])), car = truck(S.members.length), total = c => HALLS[c.hall][1] + car + [10000, 30000, 60000][c.deco] + { 0: 0, 50: 10000, 100: 30000 }[c.ad];
  const c = await sheet(`<h2>定期演奏会の計画</h2><p>3月3週の演奏会に向けて、会場を予約します。あとから宣伝を重ねると、お客さんは増えます。</p><div class="form">${sels.map(([k, n, o]) => `<label for="cp-${k}">${n}<select id="cp-${k}">${o.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}</div><p id="cpSum"></p>`, [{ t: 'この計画で予約する', go: 1, v: () => { const c = read(); if (total(c) <= S.money || c.hall + c.deco + c.ad === 0) return c; toast('部のお金が足りません'); } }], () => {
    const show = () => { const c = read(); $('cpSum').innerHTML = `<b>費用 ${yen(total(c))}(トラック${yen(car)}をふくむ)</b><br>部のお金 ${yen(S.money)}<br>今の見込み 約${X.crowd(S, c)}人 / ${HALLS[c.hall][0]}席`; }; $('sheetBody').querySelectorAll('select').forEach(s => s.onchange = show); show(); });
  S.concert = c; if (total(c) > S.money) { X.pay(S, '保護者会からの援助', total(c) - S.money); S.trust = Math.max(0, S.trust - 5); toast('足りない分は保護者会が助けてくれた'); } X.pay(S, '定期演奏会の会場、運搬、宣伝', -total(c)); status();
}
const RANDOM = [
  async () => { const m = S.members[Math.random() * S.members.length | 0]; await talk([[person(m), 'surprise', '先生、大変です!\n楽器の調子がおかしくて、音が出ません。'], [SENSEI, 'serious', '', [{ t: 'すぐ修理に出す(12,000円)', do: () => (X.pay(S, '楽器の修理', -12000), m.mood = Math.min(100, m.mood + 6), [[person(m), 'smile', 'ありがとうございます!\n大事に使います。']]) }, { t: 'しばらく工夫して使おう', do: () => { S.members.filter(x => x.inst === m.inst).forEach(x => { x.sk[0] = Math.max(0, x.sk[0] - 3); x.mood = Math.max(5, x.mood - 5); }); return [[person(m), 'sad', '……わかりました。\nなんとか、やってみます。']]; } }]]]); },
  async () => { const l = [...S.members].sort(() => Math.random() - .5), [a, b] = l; if (!b) return; await talk([[person(a), 'serious', `${mention(b)}と、練習のしかたで\nけんかになってしまいました。`], [SENSEI, 'normal', '', [{ t: '2人の話をゆっくり聞く', do: () => { [a, b].forEach(m => { m.mood = Math.min(100, m.mood + 5); m.tired = Math.min(100, m.tired + 3); }); S.unity = Math.min(100, S.unity + 2); return [[person(a), 'smile', '同じことで悩んでいたみたいです。\n話せてよかった。']]; } }, { t: '音で確かめよう、と合奏に誘う', do: () => { const ok = S.unity > 35; [a, b].forEach(m => m.mood = Math.max(5, m.mood + (ok ? 7 : -7))); return [[person(a), ok ? 'smile' : 'sad', ok ? '吹いてみたら、なんだか\nどうでもよくなりました!' : '……やっぱり、合いません。']]; } }]]]); },
  async () => { S.members.forEach(m => { m.mood = Math.min(100, m.mood + 4); m.tired = Math.max(0, m.tired - 5); }); await talk([[L(), 'smile', '商店街の人が、差し入れをくれました!\n「がんばってるね」って。'], [SENSEI, 'smile', 'みんなでいただこう。\nお礼は、いい音で返さないとな。']]); },
  async () => { const m = S.members.filter(m => m.grade === 1 && !m.pro)[0]; if (!m) return; m.sk = m.sk.map(v => v + 3); m.mood = Math.min(100, m.mood + 10); await talk([[person(m), 'smile', '先生、聴いてください!\n昨日まで出なかった音が、出たんです!'], [SENSEI, 'smile', 'おお、きれいな音だ。\n毎日続けた成果だね。']]); },
  async () => { // 卒業生が教えに来る
    const a = S.alumni.filter(a => a[3] && S.members.some(m => m.inst === a[1])), g = a[Math.random() * a.length | 0]; if (!g) return; const l = S.members.filter(m => m.inst === g[1]); l.forEach(m => { m.sk = m.sk.map(v => Math.min(100, v + 1.6)); m.mood = Math.min(100, m.mood + 7); }); S.culture = Math.min(100, S.culture + 1.5);
    await talk([[person(l[0]), 'surprise', `先生、${g[2]}年目に卒業した${g[0]}先輩が\n教えに来てくれました!`], [SENSEI, 'smile', '立派になったなあ。\nさあ、しっかり教わっておいで。'], [person(l[0]), 'smile', `${PARTS[g[1]]}みんなで、コツを教わりました。\nわたしも、あんな先輩になりたいです。`]]); },
];
const once = async (k, f) => { if (S.done[k]) return; await f(); S.done[k] = 1; status(); };
async function chooseFee() { S.fee = await sheet(`<h2>今年の部費を決める</h2><p>1人が毎月払うお金です。高いほど部は助かりますが、部員の負担になり、やる気に響きます。</p>${S.y > 1 ? list([['部のお金', yen(S.money)], ['去年の部費', yen(S.fee)]]) : ''}`, [[1000, '月1,000円', 'やる気が下がりにくく、入部も増える。お金はきびしい'], [2000, '月2,000円', 'ほどほど。はじめての人におすすめ'], [3000, '月3,000円', 'お金に余裕。やる気が下がりやすく、入部も減る']].map(([v, t, sub]) => ({ v, t, sub, go: v === (S.y > 1 ? S.fee : 2000) }))); }
async function budget() {
  const n = S.members.length, id = await sheet(`<h2>今年の予算会議</h2><p>お金の使い道の方針を、1つ決めます。1年間変えられません。</p>${S.closed?.length ? `<h3>去年の決算</h3>${book(S.closed.at(-1))}` : ''}${list([['今のお金', yen(S.money)]])}`, Object.entries(BUDGETS).map(([v, b]) => { const y = b.yen + (b.per || 0) * n; return { v, t: b.name, sub: `${y ? yen(y) : '0円'}。${b.text}`, go: v === 'save', off: y > S.money }; })); X.setBudget(S, id); status();
}
async function newYear() {
  const l = X.lead(S), n = S.members.length; await talk([[person(l), 'normal', `先生、${S.y}年目の春ですね。\n先輩たちがいなくなって、\n今は${n}人です。`], [SENSEI, 'normal', '静かになったな。\nでも、残してくれたものがある。'], [person(l), 'smile', '新入生、たくさん来てくれるといいな。\n今年は、去年より上へ行きましょう!']]);
  await chooseFee(); await budget(); toast(`${S.y}年目が始まった`);
}
async function begin() {
  setBusy(true); status(); const w = S.w;
  if (w >= 48) return finale();
  if (w === 0 && S.y > 1) await once('story', newYear);
  if (w === 0 && S.y === 1) await once('story', async () => {
    await talk([[HINATA, 'sad', 'あの……新しい顧問の先生ですか?'], [SENSEI, 'normal', '桐島です。今日からよろしく。\n部員は、これで全員?'], [HINATA, 'sad', 'はい、6人です。\n去年は、大会にも出られませんでした。'], [HINATA, 'serious', 'それでも、わたし……\n全国大会に行ってみたいんです。\nおかしいですか?'],
      [SENSEI, 'serious', '', [{ t: 'おかしくない。まず一音から育てよう', do: () => { S.members.forEach(m => { m.sk[0] += 2; m.mood += 3; }); return [[SENSEI, 'smile', 'おかしくないよ。\n大きな夢ほど、最初の一音が大切なんだ。'], [HINATA, 'smile', 'はい! 基礎練習、\nわたしが声をかけてみます!']]; } }, { t: 'まず1曲、楽しく吹こう', do: () => { S.members.forEach(m => m.mood += 8); S.image += 3; return [[SENSEI, 'smile', 'その前に、1曲楽しく吹こう。\n楽しそうな部には、人が集まる。'], [HINATA, 'smile', '……久しぶりです、そういうの。\n新入生にも聴いてほしいな。']]; } }]]]);
    await chooseFee();
    await sheet('<h2>1年の進め方</h2><p>1. 毎週、下の5つから練習を1つ選びます。<br>2. <b>個人やパートで準備してから合奏</b>すると、よく仕上がります。<br>3. 元気のない部員には「!」が出ます。押して声をかけてください(週に1人)。<br>4. 新入部員が来るのは4月3週だけ。来週末には歓迎演奏があります。</p>', [{ t: '始める', v: 1, go: 1 }]);
  });
  if (w === WHEN.join) await once('join', async () => { const how = await sheet('<h2>今日は入部の日</h2><p>新入生の楽器を、どの方針で決めますか。</p>', [{ t: 'バランスよく', sub: '足りないパートから順に補う', v: 'even', go: 1 }, { t: '木管を厚く', sub: 'フルート、クラリネット、サックス', v: 'wood' }, { t: '金管を厚く', sub: 'トランペット、ホルン、トロンボーン', v: 'brass' }, { t: '低音と打楽器を厚く', sub: '響きとリズムの土台', v: 'base' }]), r = X.join(S, how); await sheet(`<h2>新入部員がやってきた</h2><p class="big">${r.n}人</p>${list(r.rows.map(([a, b]) => [a, '+' + +b.toFixed(1)]))}<p>経験者は${r.pro}人。次に部員が入ってくるのは、来年の4月です。</p>`, [{ t: '音楽室に迎える', v: 1, go: 1 }]); stage(); toast(`${S.members.length}人の吹奏楽部になった`); });
  if (w === WHEN.song) await once('song', () => chooseSong());
  if (w === WHEN.team) { await once('team', chooseTeam); await once('camp', planCamp); }
  if (w === WHEN.leader) await once('leader', chooseLeader);
  if (w === WHEN.plan) await once('plan', planConcert);
  if (w === WHEN.ens) await once('ens', enterEns);
  for (const e of EVENTS) if (e.w === w + 1 && !e.must && S.accept[e.id] === undefined) S.accept[e.id] = await sheet(`<h2>演奏の依頼が来ました</h2><p><b>${X.weekName(e.w)}(来週末) ${e.name}</b><br>${e.text}</p>${list([['喜ばれる曲', e.like.join('、')], ['謝礼', e.pay ? yen(e.pay) : 'なし'], ['運搬費', yen(-e.car)], ['得られるもの', [e.trust && '地域の信頼', e.image && '部のイメージ', e.rep && '評判', e.skill && '表現力'].filter(Boolean).join('、')]])}`, [{ t: '引き受ける', v: true, go: 1 }, { t: '今回は断る', sub: '地域の信頼が少し下がる', v: false }]) || (X.decline(S), false);
  if (w > 3 && w < 46 && !S.done['r' + w] && Math.random() < .17) await once('r' + w, () => { const l = RANDOM.map((_, i) => i).filter(i => i !== S.lastR), i = l[Math.random() * l.length | 0]; S.lastR = i; return RANDOM[i](); });
  if (w === WHEN.camp && S.camp && !S.done.camped) { save(); if (await campWeek()) { S.done.camped = 1; status(); await weekend(); await endOfWeek(); return begin(); } }
  save(); setBusy(false); status();
}
async function finale() {
  const third = S.members.filter(m => m.grade === 3), l = X.lead(S), next = S.members.find(m => m.lead && m.grade < 3) || S.members.filter(m => m.grade < 3)[0], hero = third.find(m => m.hero), last = hero || third.find(m => m.id === l.id) || third[0];
  if (S.history.at(-1)?.y !== S.y) {
    if (last) await talk(hero ? [[HINATA, 'normal', '先生。最初の日のこと、覚えていますか。\n「おかしいですか」って聞いたわたしに、\n先生は笑わずに答えてくれました。'], [HINATA, 'smile', '6人だった部が、こんなに\nにぎやかになって……。\nわたしの夢は、後輩に預けます。'], ...(next ? [[person(next), 'sad', '先輩……。'], [person(next), 'serious', '必ず、つないでいきます。\n見ていてください!']] : []), [SENSEI, 'smile', '卒業、おめでとう。\nいつでも、音楽室に帰っておいで。']] : [[person(last), 'smile', '先生、3年間ありがとうございました。\n最後の1年が、いちばん楽しかったです。'], ...(next ? [[person(next), 'sad', '先輩……。'], [person(next), 'smile', '来年は、わたしたちが引っぱります。\n必ず、もっと上へ行きます!']] : [])]);
    X.closeYear(S); save();
  }
  const r = X.report(S), t = r.total;
  await sheet(`<h2>${S.y}年目の成績表</h2><p class="big">${t}点</p><p>${t >= 75 ? '県内で知らない人のいない部になりました。' : t >= 60 ? '堂々とした1年でした。' : t >= 45 ? '手ごたえのある1年でした。来年が楽しみです。' : t >= 32 ? '確かな土台ができました。' : '悔しさの残る1年。でも、種はまかれました。'}${S.history.length > 1 ? `去年より${sg(t - S.history.at(-2).total)}点。` : ''}</p>${list(r.rows.map(([n, v, m, x]) => [`${n}(${x})`, `${Math.round(v)} / ${m}`]))}`, [{ t: '卒業式へ', v: 1, go: 1 }]);
  if (S.y >= YEARS) return theEnd();
  const G = X.nextYear(S);
  await sheet(`<h2>${G.out.length}人が卒業しました</h2><p>${G.out.map(m => `${m.name}(${PARTS[m.inst]})`).join('、') || '今年の卒業生はいません。'}</p>${list([['残った部員', `${S.members.length}人`], ['部全体の力', G.drop > .05 ? `−${G.drop.toFixed(1)}` : G.drop < -.05 ? `+${(-G.drop).toFixed(1)}` : '変わらず', G.drop > .05 ? 'minus' : ''], ['まとまり', `${Math.round(S.unity)}からの出発`], ['部の文化', Math.round(S.culture)], ...G.got.map(([n, v]) => [n, yen(v)]), ...(G.worn.length ? [['古くなった楽器', G.worn.join('、')]] : [])])}<p>部の文化が育っているほど、まとまりが残り、新入生も早く力をつけます。</p>`, [{ t: `${S.y}年目へ`, v: 1, go: 1 }]);
  save(); stage(); V.setMode('idle'); open(null); return begin();
}
async function theEnd() {
  const [name, text] = X.ending(S); { const h = S.concert ? concertHall() : ['civic', { fill: .9 }]; stage(h[0], S.members, false, h[1]); } V.setMode('rest');
  await talk([[SENSEI, 'normal', '(10年か。\nあの日、音楽室には6人しかいなかった)'], [HINATA, 'smile', '先生、写真を撮りますよ!\n卒業生も、みんな入って!'], [SENSEI, 'smile', '……いい音の、10年だったな。']]);
  await sheet(`<h2>${name}</h2><p>${text}</p>${list(S.history.map(h => [`${h.y}年目 ${outcome(h)}`, `${h.total}点`]))}${list([['10年の平均', `${Math.round(S.history.reduce((a, h) => a + h.total, 0) / S.history.length)}点`], ['送り出した卒業生', `${S.alumni.length + S.members.filter(m => m.grade === 3).length}人`], ['金賞の数', S.trophies]])}`, [{ t: 'もう一度、1年目から遊ぶ', v: 1, go: 1 }]); restart();
}
function restart() { S = X.newGame(); save(); stage(); V.setMode('idle'); open(null); begin(); }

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
  spot = (i + TOUR.length) % TOUR.length; side = 'front'; const id = TOUR[spot], v = VENUES[id], e = { gym: guests.culture, comm: guests.senior, civic: guests.city, art: { fill: .8, who: 'home', deco: 1, title: '吹奏楽部 定期演奏会' }, harbor: { fill: .86, who: 'rival', title: '吹奏楽コンクール 支部大会' }, grand: { fill: 1, who: 'rival', title: '吹奏楽コンクール 全国大会' } }[id];
  stage(id, S.members, false, e); V.setMode('ensemble'); $('tour').hidden = false; $('tourName').textContent = v.name; $('tourNote').textContent = `${v.seats.toLocaleString()}席 ${v.note}`; $('tourSide').textContent = '客席を見る';
}
$('tourPrev').onclick = () => tour(spot - 1); $('tourNext').onclick = () => tour(spot + 1); $('tourEnd').onclick = () => { stage(); V.setMode('idle'); marks(); };
$('tourSide').onclick = () => { side = side === 'front' ? 'house' : 'front'; V.setShot(side); $('tourSide').textContent = side === 'front' ? '客席を見る' : '舞台を見る'; };
$('tourGo').onclick = () => { if (busy) return void ($('tourGo').textContent = '練習や行事が終わってから押してください'); $('menu').close(); tour(0); };
$('menuBtn').onclick = () => { ['segS', 'segV', 'segT', 'segN'].forEach(k => $(k).show()); $('tourGo').textContent = '6つの会場を見てまわる'; $('reset').textContent = '記録を消して、1年目の4月からやり直す'; $('menu').showModal(); };
$('reset').onclick = () => { const b = $('reset'); if (busy) return void (b.textContent = '練習や行事が終わってから押してください'); if (!b.textContent.startsWith('本当に')) return void (b.textContent = '本当に消しますか? もう一度押すとやり直します'); $('menu').close(); restart(); };
$('zin').onclick = () => V.zoomBy(1.25); $('zout').onclick = () => V.zoomBy(1 / 1.25);
const copy = async t => { try { await navigator.clipboard.writeText(t); $('copied').textContent = '依頼文を写しました。Geminiに貼り付けてください。'; } catch { $('copied').textContent = t; } };
$('art').innerHTML = Object.entries(PROMPTS).map(([k, p]) => `<div><b>${p.name}</b><div class="row"><button type="button" data-k="${k}">最初の絵の依頼文を写す</button></div><div class="row"><label for="ex-${k}">どの表情の絵ですか<select id="ex-${k}">${Object.entries(EXPRESSIONS).map(([e, n]) => `<option value="${e}">${n}</option>`).join('')}</select></label><label for="file-${k}">できた絵を選ぶ<input id="file-${k}" type="file" accept="image/png,image/jpeg,image/webp"></label></div></div>`).join('') + '<div><b>ほかの表情</b><div class="row"><button type="button" data-k="face">表情違いの依頼文を写す</button></div></div>';
$('art').onclick = e => { const k = e.target.dataset?.k; if (k) copy(k === 'face' ? `${FACE_PROMPT}\n\n(【 】の中を、描きたい表情に入れ替える)\n${FACE_WORDS.join('\n')}` : k === 'hinata' ? PROMPTS[k].text : `${FIRST}\n\n${PROMPTS[k].text}`); };
$('art').onchange = async e => { if (e.target.type !== 'file' || !e.target.files[0]) return; const k = e.target.id.slice(5), ex = $('ex-' + k).value; try { (trial[k] ||= {})[ex] = await cutout(e.target.files[0]); $('copied').textContent = `${PROMPTS[k].name}の「${EXPRESSIONS[ex]}」を入れました。`; } catch { $('copied').textContent = 'この絵は読み込めませんでした。PNGかJPEGで試してください。'; } };
$('tryTalk').onclick = () => { $('menu').close(); if (!busy) talk([[HINATA, 'normal', '先生、おはようございます。'], [SENSEI, 'normal', 'おはよう。今日も早いね。'], [HINATA, 'smile', '音楽室、いちばん乗りです!'], [SENSEI, 'smile', 'その調子だ。'], [HINATA, 'surprise', 'あっ、もうこんな時間!'], [HINATA, 'sad', 'まだ音階が終わっていないのに……。'], [HINATA, 'serious', '放課後、もう一度やります。'], [SENSEI, 'serious', '大事なのは、量より集中だよ。']]).then(status); };

// ---- 起動 ----
async function start(hot) {
  let old = hot?.v5; try { old ||= JSON.parse(localStorage.getItem(KEY)); speed = +localStorage.getItem(KEY + '-speed') || 1; const v = localStorage.getItem(KEY + '-volume'); if (v != null) A.setVolume(+v); } catch {}
  S = X.migrate(old) || S;
  try { await Promise.race([Promise.all(['700', '900'].map(w => document.fonts.load(`${w} 40px "Zen Maru Gothic"`, '今週の目標音程をそろえる吹奏楽部全国へ一音に心まずは仲間!部員募集中'))), new Promise(r => setTimeout(r, 2500))]); } catch {}
  V.init({ tap: m => { if (busy || talking()) return; if (m === 'teacher') return void talk([[SENSEI, 'normal', issue()]]).then(status); if (m) member(m); }, frame: () => { for (const b of $('marks').children) { const m = V.find(+b.dataset.id); if (m) { const [x, y] = V.screen(m, .55); b.style.transform = `translate(${x - 24}px,${y - 52}px)`; } else b.style.display = 'none'; } }, fps: f => $('fps').textContent = `1秒に約${Math.round(f)}コマ` });
  stage(); V.run(() => ({ mood: 55, tired: 20 })); $('load').remove(); if (S.w || S.y > 1) toast(`${S.y}年目 ${X.weekName(Math.min(47, S.w))}の続きから`); begin().catch(fail);
}
const fail = e => { console.error(e); const l = $('load'); if (l) l.textContent = 'この端末では3Dを表示できませんでした'; };
let kept = null; const hot = self.claude?.hot; hot?.snapshot?.(() => { try { kept = JSON.parse(localStorage.getItem(KEY)); } catch {} return { v5: kept }; });
if (hot?.ready) hot.ready(d => start(d).catch(fail)); else start().catch(fail);
