import * as X from '../game/js/sim.js'; import {SONGS,EVENTS,CONTESTS,WHEN,PARTS} from '../game/js/data.js';
const base=['tone','rhythm','pitch','scale','listen'];
function play(style,songPick){const S=X.newGame();const out={};let bi=0;
 while(S.w<48){const w=S.w;if(w===WHEN.join)out.n=X.join(S).n; if(w===WHEN.song){let g=songPick==='best'?[...SONGS].sort((a,b)=>{const v=g=>{const f=X.fit(S,g);return f.match+f.bonus+f.thin+f.mud-f.short*.5};return v(b)-v(a)})[0]:SONGS.find(s=>s.id===songPick);S.song=g.id;out.song=g.id;X.pay(S,'x',-g.cost)}
 if(w===WHEN.plan){S.concert={hall:0,price:0,deco:1,ad:50};X.pay(S,'hall',-80000-40000-20000-10000)}
 const T=X.avgOf(S,'tired');let c,o='song';const parts=Object.keys(PARTS).filter(p=>S.members.some(m=>m.inst===p));
 const b=X.band(S),weak=()=>{const g=S.song&&X.fit(S,X.song(S)).gaps;const a=g||b;return base[a.indexOf(Math.min(...a))]};
 if(style==='random'){c=[...base,'part','section','ensemble','rest'][Math.random()*9|0];if(c==='part')o=parts[0]}
 else if(style!=='harsh'&&T>48)c='rest';
 else if(w<2)c=style==='good'?'invite':'tone';
 else if(style==='good'){if(w<9)c=w===5?(o='shop','ensemble'):w%3?weak():(o=S.hot,'part');else if(w<20&&S.contests.every(x=>x.go)){const f=X.fit(S,X.song(S));c=S.piece>=f.cap-3?weak():['section','ensemble',weak()][w%3]}else if(w>38)c=w%3?(o=['rocket','shop','forest','sail'][w%4],'ensemble'):'part',o=c==='part'?S.hot:o;else c=w%4?weak():(o=['rocket','shop','forest','sail'][(w/4|0)%4],'ensemble')}
 else if(style==='piece'||style==='harsh')c='ensemble',o=w<4?'sail':'song'; else if(style==='base')c=base[bi++%5];
 X.practice(S,c,o);
 if(style==='good'){const m=[...S.members].sort((a,b)=>a.mood-b.mood)[0];X.talkTo(S,m,'praise')}
 for(const e of EVENTS)if(e.w===w&&(e.must||style==='good'&&w%2)){const t=Object.keys(S.tunes);X.show(S,e,t.sort((a,b)=>S.tunes[b]-S.tunes[a])[0])}
 CONTESTS.forEach((c,i)=>{if(c.w===w&&(i===0||S.contests[i-1]?.go)){X.pay(S,'c',-c.cost-40000-c.ride*S.members.length);const s=X.contestScore(S,style==='good'?1.5:0);if(!i){out.s=s.score;out.ab=s.fit.ability;out.pc=S.piece;out.u=S.unity}X.judge(S,i,s.score)}});
 if(w===WHEN.concert){const l=Object.keys(S.tunes).slice(-3).concat('song');X.concert(S,l)}
 for(const m of X.endWeek(S).leave)if(!X.persuade(m))X.quit(S,m)}
 const r=X.report(S);return{...out,reach:S.contests.length,quit:S.quits.length,money:S.money,total:r.total,come:S.concert.come,sat:S.concert.sat,trust:S.trust,mood:X.avgOf(S,'mood'),endab:X.band(S).reduce((a,b)=>a+b)/5}}
for(const [st,sg] of [['good','best'],['good','path'],['good','clock'],['good','eight'],['good','castle'],['piece','best'],['base','best'],['harsh','best'],['random','best']]){const N=300,a=Array.from({length:N},()=>play(st,sg));const m=k=>(a.reduce((x,y)=>x+y[k],0)/N).toFixed(0);const h={};a.forEach(x=>h[x.reach]=(h[x.reach]||0)+1);const sc={};a.forEach(x=>sc[x.song]=(sc[x.song]||0)+1);
console.log(st,sg,'| 人',m('n'),'地区点',m('s'),'力',m('ab'),'完',m('pc'),'まとまり',m('u'),'| 到達',JSON.stringify(h),'退部',m('quit'),'金',m('money'),'総合',m('total'),'客',m('come'),'満足',m('sat'),'気',m('mood'),'年末力',m('endab'),JSON.stringify(sc))}
