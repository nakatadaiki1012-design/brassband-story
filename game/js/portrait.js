// 会話の人物イラスト。Geminiの絵は art/ にあり、絵のない人物が出たときだけ仮の絵を描く
export const EXPRESSIONS = { normal: 'ふつう', smile: '笑顔', serious: '真剣', sad: '悲しい', surprise: '驚き' };
const ALL = Object.keys(EXPRESSIONS), DRAWN = {  // 人物ごとの、できている表情
  hinata: ALL, teacher: ALL, m_bob: ALL, m_pony: ALL, m_short: ALL, m_long: ALL, m_spiky: ALL, m_twin: ALL, m_short2: ALL, m_long2: ALL, m_spiky2: ALL, m_twin2: ALL,
  m_bob2: ALL, m_pony2: ALL, usami: ALL,
  principal: ['normal', 'smile', 'sad'], parent: ['normal', 'smile'], shop: ['normal', 'smile', 'sad'], hall: ['normal', 'smile', 'sad'], momoi: ['normal', 'smile', 'sad'], rival: ['normal', 'smile', 'serious', 'sad'], captain: ['normal', 'serious'], pro: ['normal', 'smile'], board: ['normal', 'smile'], label: ['normal', 'smile'], hinata_march: ['normal', 'smile'],
};
export const ART = Object.fromEntries(Object.entries(DRAWN).map(([k, l]) => [k, Object.fromEntries(l.map(e => [e, `art/${k}_${e}.webp`]))]));
export const lacking = k => ALL.filter(e => !ART[k]?.[e]);

// 部員の顔ぶれ。髪型ごとに2人いて、2人目(m_bob2など)は絵が入ると登場する。髪の色は3Dとそろえる
const STYLES = ['bob', 'pony', 'short', 'long', 'spiky', 'twin'], HAIR = { m_bob: '#4b3d38', m_pony: '#6d4d3f', m_short: '#9c7e5c', m_long: '#2f3140', m_spiky: '#b57c38', m_twin: '#8a5661', m_bob2: '#c49a72', m_pony2: '#3d4557', m_short2: '#454449', m_long2: '#c26a50', m_spiky2: '#5c4b45', m_twin2: '#cda06a' };
export const trial = {};
export const faceOf = m => { const k = 'm_' + STYLES[m.style]; return m.id % 2 && (ART[k + 2] || trial[k + 2]) ? k + 2 : k; };
export const hairOf = m => HAIR[faceOf(m)];

const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const INK = '#4a2f33';

const BACK = {
  bob: 'M150 300C130 130 230 90 300 90S470 130 450 300C462 380 456 430 430 462C390 480 210 480 170 462C144 430 138 380 150 300Z',
  short: 'M160 290C140 130 230 92 300 92S460 130 440 290C444 350 436 380 420 400H180C164 380 156 350 160 290Z',
  long: 'M150 300C130 130 230 90 300 90S470 130 450 300C470 440 480 560 470 690C400 720 200 720 130 690C120 560 130 440 150 300Z',
  pony: 'M160 290C140 130 230 92 300 92S460 130 440 290C444 350 430 390 410 410H190C170 390 156 350 160 290Z',
};
BACK.twin = BACK.spiky = BACK.short;
const EXTRA = {
  pony: (h, d) => `<path d="M414 176C520 130 566 230 540 330C526 400 548 452 520 520C500 470 470 440 462 380C454 320 440 260 404 214Z" fill="${h}" stroke="${d}" stroke-width="4"/><path d="M470 210C520 250 510 340 508 440" fill="none" stroke="${d}" stroke-width="4" opacity=".5"/>`,
  twin: (h, d) => [1, -1].map(s => `<g transform="translate(300 0) scale(${s} 1)"><path d="M140 230C240 200 262 330 238 430C230 490 238 520 206 560C170 500 150 440 156 370C160 320 142 280 132 250Z" fill="${h}" stroke="${d}" stroke-width="4"/></g>`).join(''),
};
const FRONT = {
  soft: 'M158 330C140 150 220 96 302 96S462 150 442 330C432 306 426 280 420 250C408 236 396 222 388 196C382 232 368 254 344 274C346 246 342 224 332 200C314 240 284 266 246 280C254 258 256 240 254 222C234 246 206 262 186 270C176 290 168 310 158 330Z',
  side: 'M158 330C136 150 216 92 302 94S464 150 442 330C434 300 430 270 416 240C380 226 340 204 306 164C292 214 240 254 186 268C176 288 168 308 158 330Z',
  spiky: 'M156 320C132 220 150 190 142 168C172 164 180 130 196 104C222 116 240 92 270 72C290 92 330 84 352 70C368 100 400 100 422 106C424 140 448 156 464 172C446 200 464 240 444 320C436 290 430 266 414 244L392 204L366 270L334 206L290 276L262 214L214 272L186 258C174 280 166 300 156 320Z',
};

function eye(s, c, ex) {
  const g = b => `<g transform="translate(300 0) scale(${s} 1)">${b}</g>`, lash = `fill="none" stroke="${INK}" stroke-linecap="round"`;
  if (ex === 'smile') return g(`<path d="M34 346C48 318 92 316 108 344" ${lash} stroke-width="10"/><path d="M106 342L118 336" ${lash} stroke-width="6"/>`);
  const top = c.man ? 324 : 312, h = ({ sad: 27, serious: 26, surprise: 40 }[ex] || 34) * (c.man ? .74 : 1), y = 346, r = ex === 'surprise' ? 19 : 25;
  const T = y - h;
  return `<g>${g(`<path id="" d="M34 ${y - 4}C40 ${T - 2} 96 ${T - 6} 108 ${y - 10}C108 ${y + h * .75} 90 ${y + h} 70 ${y + h}S38 ${y + h * .7} 34 ${y - 4}Z" fill="#fff"/>`)}
  <clipPath id="e${s}${c.id}"><path transform="translate(300 0) scale(${s} 1)" d="M34 ${y - 4}C40 ${T - 2} 96 ${T - 6} 108 ${y - 10}C108 ${y + h * .75} 90 ${y + h} 70 ${y + h}S38 ${y + h * .7} 34 ${y - 4}Z"/></clipPath>
  <g clip-path="url(#e${s}${c.id})"><ellipse cx="${300 + s * 70}" cy="${y + 2}" rx="${r}" ry="${r * 1.36}" fill="${shade(c.eye, .5)}"/><ellipse cx="${300 + s * 70}" cy="${y + 12}" rx="${r * .84}" ry="${r}" fill="${c.eye}"/><ellipse cx="${300 + s * 70}" cy="${y + 22}" rx="${r * .56}" ry="${r * .5}" fill="${shade(c.eye, 1.45)}"/><ellipse cx="${300 + s * 70}" cy="${y + 2}" rx="${r * .4}" ry="${r * .6}" fill="#2c1b24"/><path d="M${300 + s * 28} ${T - 8}H${300 + s * 114}V${T + 9}H${300 + s * 28}Z" fill="#5a3b52" opacity=".28"/><ellipse cx="${300 + s * 70 - 9}" cy="${y - 12}" rx="8.5" ry="10.5" fill="#fff"/><circle cx="${300 + s * 70 + 9}" cy="${y + 18}" r="4.5" fill="#fff"/></g>
  ${g(`<path d="M32 ${y - 3}C42 ${T - 5} 92 ${T - 9} 110 ${y - 12}" ${lash} stroke-width="${c.man ? 7 : 9}"/>${c.man ? '' : `<path d="M108 ${y - 12}L120 ${y - 22}M104 ${y - 20}L112 ${y - 32}" ${lash} stroke-width="5"/>`}<path d="M56 ${y + h}Q72 ${y + h + 3} 90 ${y + h - 6}" ${lash} stroke-width="3"/><path d="M44 ${T - 12}Q72 ${T - 24} 98 ${T - 12}" ${lash} stroke-width="2.5" opacity=".6"/>`)}</g>`;
}

export function placeholder(c, ex = 'normal') {
  const h = c.hair, hd = shade(h, .62), hl = shade(h, 1.32), skin = '#fde3d0', sk2 = '#f3bfa5', top = c.top, style = c.style;
  const front = c.front || (style === 'spiky' ? 'spiky' : style === 'short' ? 'side' : 'soft');
  const brow = { normal: [0, 0], smile: [-6, -4], serious: [9, -2], sad: [-12, 12], surprise: [-18, -18] }[ex];
  const by = c.man ? 290 : 280;
  const mouth = {
    normal: `<path d="M278 432Q300 444 322 432" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    smile: `<path d="M264 422Q300 434 336 422Q330 464 300 464T264 422Z" fill="#a63c3f" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M280 456Q300 442 320 456Q300 468 280 456Z" fill="#f08a80"/>`,
    serious: `<path d="M280 438H320" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    sad: `<path d="M280 444Q300 430 320 444" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    surprise: `<ellipse cx="300" cy="442" rx="13" ry="18" fill="#a63c3f" stroke="${INK}" stroke-width="4"/>`,
  }[ex];
  const chin = c.man ? 'M176 300C172 390 196 430 232 470C262 502 284 510 300 510S338 502 368 470C404 430 428 390 424 300C420 190 180 190 176 300Z' : 'M172 300C168 390 190 430 228 466C262 496 286 508 300 508S338 496 372 466C410 430 432 390 428 300C424 190 176 190 172 300Z';
  const line = `stroke="${INK}" stroke-width="4" stroke-linejoin="round"`;
  return `<svg viewBox="0 0 600 800" role="img" aria-label="${c.name}(${EXPRESSIONS[ex]})">
<path d="${BACK[style]}" fill="${shade(h, .78)}" stroke="${hd}" stroke-width="4"/>${EXTRA[style]?.(h, hd) || ''}
<path d="M254 470V566C254 604 346 604 346 566V470Z" fill="${skin}" ${line}/><path d="M256 500C280 530 320 530 344 500V540C320 562 280 556 256 530Z" fill="${sk2}"/>
<path d="M66 800C70 664 110 628 236 588C262 634 338 634 364 588C490 628 530 664 534 800Z" fill="${top}" ${line}/>
<path d="M66 800C70 700 92 656 140 628C134 690 138 740 146 800ZM534 800C530 700 508 656 460 628C466 690 462 740 454 800Z" fill="${shade(top, .86)}"/>
${c.man ? `<path d="M240 586L300 690L360 586L336 800H264Z" fill="#fff" ${line}/><path d="M284 640H316L310 672L326 800H274L290 672Z" fill="${c.tie}" ${line}/><path d="M238 584L300 662L266 706L214 604ZM362 584L300 662L334 706L386 604Z" fill="#fff" ${line}/><path d="M212 604L262 800H200L150 624ZM388 604L338 800H400L450 624Z" fill="${shade(top, 1.14)}" ${line}/>`
    : `<path d="M300 660V800" stroke="${shade(top, .8)}" stroke-width="4"/><path d="M238 584L300 650L262 712L204 604ZM362 584L300 650L338 712L396 604Z" fill="#fffdf8" ${line}/><path d="M300 662C262 632 222 654 224 688S264 720 300 678C336 720 376 720 376 688S338 632 300 662ZM290 678L262 760L296 742L300 690L304 742L338 760L310 678Z" fill="${c.tie}" ${line}/><circle cx="300" cy="672" r="13" fill="${shade(c.tie, .82)}" ${line}/>`}
<path d="M176 330C150 312 146 372 178 392ZM424 330C450 312 454 372 422 392Z" fill="${skin}" ${line}/>
<path d="${chin}" fill="${skin}" ${line}/>
<path d="M176 300C180 200 420 200 424 300C400 268 380 262 350 288C310 262 250 300 212 288C196 290 184 300 176 300Z" fill="${sk2}" opacity=".7"/>
<g fill="#f58f83" opacity="${ex === 'smile' ? .55 : .3}"><ellipse cx="212" cy="406" rx="27" ry="13"/><ellipse cx="388" cy="406" rx="27" ry="13"/></g>
${eye(-1, c, ex)}${eye(1, c, ex)}
${[-1, 1].map(s => `<path transform="translate(300 0) scale(${s} 1)" d="M42 ${by + brow[0]}Q74 ${by - 14 + (brow[0] + brow[1]) / 2} 108 ${by + 2 + brow[1]}" fill="none" stroke="${hd}" stroke-width="${c.man ? 10 : 6}" stroke-linecap="round"/>`).join('')}
<path d="M300 390L305 402L298 404" fill="none" stroke="${sk2}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>${mouth}
<path d="${FRONT[front]}" fill="${h}" stroke="${hd}" stroke-width="4" stroke-linejoin="round"/>
<path d="M190 204C214 160 258 142 300 140S386 160 410 204C382 178 346 168 300 168S218 178 190 204Z" fill="${hl}" opacity=".6"/>
${style === 'pony' && !c.man ? `<path d="M396 168C410 130 446 130 440 164C474 168 472 206 436 204C420 232 388 214 402 190C392 186 390 174 396 168Z" fill="${c.ribbon || '#ffd34d'}" ${line}/>` : ''}
${c.man ? `<g fill="none" stroke="#3b3947" stroke-width="6"><rect x="184" y="312" width="94" height="70" rx="26"/><rect x="322" y="312" width="94" height="70" rx="26"/><path d="M278 336Q300 326 322 336"/></g>` : ''}
</svg>`;
}

// 一色の背景(緑など)で描かれた絵から、背景だけを透明にする
export async function cutout(file) {
  const bmp = await createImageBitmap(file), k = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'), w = c.width = Math.round(bmp.width * k), h = c.height = Math.round(bmp.height * k), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(bmp, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data, at = (u, v) => { const i = (v * w + u) * 4; return [d[i], d[i + 1], d[i + 2], d[i + 3]]; };
  const cs = [at(3, 3), at(w - 4, 3), at(3, h >> 2), at(w - 4, h >> 2)], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  if (cs[0][3] > 250 && cs.every(p => far(p, cs[0]) < 60)) {
    const bg = cs[0], seen = new Uint8Array(w * h), st = [];
    for (let u = 0; u < w; u++) st.push(u); for (let v = 0; v < h; v++) st.push(v * w, v * w + w - 1);
    while (st.length) { const p = st.pop(); if (seen[p]) continue; const i = p * 4, q = far([d[i], d[i + 1], d[i + 2]], bg); if (q > 105) continue; seen[p] = 1; d[i + 3] = q < 65 ? 0 : Math.round((q - 65) / 40 * 255); const u = p % w; if (u) st.push(p - 1); if (u < w - 1) st.push(p + 1); if (p >= w) st.push(p - w); if (p < w * (h - 1)) st.push(p + w); }
    if (bg[1] > bg[0] + 60 && bg[1] > bg[2] + 60) for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i + 1] > Math.max(d[i], d[i + 2]) + 25 && d[i + 3] < 255) d[i + 1] = Math.max(d[i], d[i + 2]);
  }
  x.putImageData(im, 0, 0);
  return new Promise(r => c.toBlob(b => r(URL.createObjectURL(b)), 'image/png'));
}
