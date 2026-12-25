/* 📖 보즈야 입문 강의 PPT — 특수필드 → 보즈야 「강의 시작」을 누를 때만 field-bz.js 가 받아 옴
 *   window.JamBzDeck.open({ base, ver, start, go }) — start: 처음 열 장(1부터) · go: 유물 무기(퀘스트)로 이어지는 단추
 *   모양: 에우레카 강의(field-eudeck.js)와 같은 그림책. 틀은 그쪽 것을 그대로 옮겨 이름만 .jbd 로 바꿈 (서로 안 건드리게 따로 둠)
 *   무대: PC 1920x1080 · 폰 1080x(화면 비율) 을 통째로 줄이거나 키움. X = { p:폰, W, H, ex, ey:무대 밖으로 남는 폭 }
 *   단계: data-b="2"(2단계부터) · "2-3"(그 사이만). 클릭 · → · 스페이스로 단계 → 다음 장, ← 로 되돌아감
 *   지도와 점은 cam() 이 같은 그림 순간에 함께 옮김
 *   좌표 · 숫자는 data/field/bozja.json 과 같은 값 (맞는지 검사: node tools/bozja-deck/check.js)
 *   그림: assets/lec/bzdeck/ (만들기: tools/bozja-deck/build-img.py) · 쿠가네 지도와 종이 결은 assets/lec/eudeck/
 */
(() => {
  'use strict';
  if (window.JamBzDeck) return;
  let BASE = './', O = {}, ov = null;
  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const src = n => BASE + 'assets/lec/' + (n === 'grain' || n === 'map-kugane' ? 'eudeck/' : 'bzdeck/') + n + '.webp';
  const ic = (n, cls = '', alt = '') => `<img class="ic ${cls}" src="${src(n)}" alt="${alt}" draggable="false">`;

  /* ---------- 확인된 숫자 · 좌표 (tools/bozja-deck/check.js 가 bozja.json · relic.json 과 대조) ---------- */
  const FACT = {
    zones: [['bsf', '남부 보즈야 전선', 1], ['zad', '자트노르 고원', 15]],
    rank: [0, 300, 1100, 2200, 3800, 9400, 18000, 32000, 51300, 78000, 106000, 157400, 252000, 416000, 703200, 1124000, 1930000, 2790000, 4435000, 6163000, 8663000, 11471000, 15602000, 20516000, 25870000],
    open: { 5: '보즈야 구시가지 터', 8: '알러무츠 성밖', 10: '카스트룸 라쿠스리토레 공성전', 15: '자트노르 고원', 18: '고원 서쪽 대지', 22: '고원 북쪽 대지', 25: '기함 달리아다 공략전' },
    slot: [['로스트 케알가', '064684', '나와 주위 파티원의 HP를 회복해요.'], ['저항군용 포션', '064696', '40초 동안 내 HP가 천천히 차올라요.'], ['로스트 힘의 원천', '064673', '30초 동안 주는 피해량 30%, 극대화 발동률 40% 증가'], ['로스트 연속 시전', '064746', '30초 동안 시전 시간 없이 마법을 써요.'], ['로스트 암살', '064747', '가까이서 때려요. 뒤에서 치면 쓰러뜨릴 때도 있어요.'], ['로스트 마법 연성', '064662', '300초 동안 모든 공격이 마법 공격이 돼요.']],
    rec: [['근거리 물리 공격', [['로스트 힘의 원천', '064673'], ['늑대인간의 비약', '064710']]], ['원거리 물리 공격', [['로스트 암살', '064747'], ['늑대인간의 비약', '064710']]], ['원거리 마법 공격', [['로스트 연속 시전', '064746'], ['사제의 비약', '064703']]], ['마도 병기 잡을 때', [['로스트 마법 연성', '064662']]]],
    raids: [['카스트룸 <br>라쿠스리토레 공성전', '랭크 10부터', '최대 48명'], ['군힐드 사원', '이야기를 이어 가면', '최대 24명'], ['군힐드 사원(영웅)', '랭크 15부터', '최대 48명'], ['기함 달리아다 <br>공략전', '랭크 25부터', '최대 48명']],
    stage: [['오너바운드', 485], ['보강된', 500], ['기억', 500], ['법령', 510], ['보강된 법령', 515], ['군힐드의 검의', 535]],
    P: { // [지도, x, y]
      케이텐: ['kugane', 12.2, 12.4], 마르샤크: ['gangos', 6.5, 5.8], 게롤트: ['gangos', 6.3, 5.1], 셰로슈: ['gangos', 5.5, 5.4],
      정보장교: ['bsf', 15.1, 29.2], 드미타르: ['bsf', 15.3, 29.3], 사령부장교: ['bsf', 15.04, 30.53], 감정원: ['bsf', 15.31, 30.21], 보급병: ['bsf', 14.27, 29.72], 지원병: ['bsf', 14.67, 30.65], 바이샤엔: ['bsf', 14.6, 29.6],
      우트야: ['bsf', 14.9, 29.9], 올란타: ['bsf', 28.7, 23.6], 룬야: ['bsf', 13.8, 23.7], 스테바: ['bsf', 22.3, 16.8], 참호: ['bsf', 24.0, 27.8], 구시가지: ['bsf', 22.7, 21.8], 성밖: ['bsf', 23.2, 14.5], 요새: ['bsf', 17.0, 9.4],
      네펜데스: ['bsf', 17.4, 28.1], 아귀: ['bsf', 18.3, 29.7], 유인: ['bsf', 27.8, 29.3], 비질: ['bsf', 27.9, 30], 가브리엘: ['bsf', 31.6, 26.8], 화염백인대: ['bsf', 20.6, 24.3], 패트리어트: ['bsf', 14.2, 21.3],
      남쪽대지: ['zad', 25.0, 33.5], 서쪽대지: ['zad', 10.6, 26.7], 북쪽대지: ['zad', 15.5, 12.9], 바르데니스: ['zad', 35.4, 34.6], 스피타크: ['zad', 14.2, 36.9], 이제반: ['zad', 7.4, 15.5], 아르마비르: ['zad', 23.8, 18.8], 바이샤엔2: ['zad', 35.1, 34.2], 달리아다: ['zad', 26.6, 5.0] },
  };
  const SF = { kugane: 200, gangos: 400 }, CR = { gangos: 1 };
  const upos = (z, v) => { const u = (v - 1) * (SF[z] || 100) / 100 / 41; return CR[z] ? (u - .25) * 2 : u; }; // 게임 좌표 → 지도 그림 위 자리(0~1)

  /* ---------- 색종이 그림 도구 ---------- */
  let sd = 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a);
  const pt = s => typeof s === 'string' ? s.trim().split(/\s+/).map(q => q.split(',').map(Number)) : s;
  // 가위로 오린 듯 가장자리를 잘게 흔듦
  function cut(s) { const A = pt(s), out = []; for (let i = 0; i < A.length; i++) { const [x, y] = A[i], [u, v] = A[(i + 1) % A.length], L = Math.hypot(u - x, v - y), n = Math.min(60, Math.max(1, Math.round(L / 34))); for (let k = 0; k < n; k++) { const t = k / n, j = k ? 1.7 : .5; out.push((x + (u - x) * t + rr(-j, j)).toFixed(1) + ',' + (y + (v - y) * t + rr(-j, j)).toFixed(1)); } } return out.join(' '); }
  const P = (s, f, sh = 5) => { const c = cut(s); return `${sh ? `<polygon points="${c}" fill="#0b1b2b" opacity=".17" transform="translate(0 ${sh})"/>` : ''}<polygon points="${c}" fill="${f}"/><polygon points="${c}" fill="url(#bdg)"/>`; };
  const blob = (cx, cy, rx, ry, n = 16, j = .08, flat = 0) => { const A = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n + rr(-.08, .08), k = 1 + rr(-j, j); let y = Math.sin(a) * ry * k; if (flat && y > flat * ry) y = flat * ry + rr(-4, 4); A.push([cx + Math.cos(a) * rx * k, cy + y]); } return A; };
  const disc = (x, y, r, f, n = 18) => P(blob(x, y, r, r, n, .025), f);
  const G = (x, y, s, g, o = {}) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${o.fx ? -s : s} ${s})${o.rot ? ` rotate(${o.rot})` : ''}"${o.b ? ` data-b="${o.b}"` : ''}><g class="${o.c || ''}"${o.d ? ` style="animation-delay:${o.d}s"` : ''}>${g}</g></g>`;
  const land = (X, y, f, amp = 16) => { const A = [], x0 = -X.ex - 60, x1 = X.W + X.ex + 60, n = Math.round((x1 - x0) / 330); for (let i = 0; i <= n; i++) A.push([x0 + (x1 - x0) * i / n, y + rr(-amp, amp)]); return P(A.concat([[x1, X.H + X.ey + 60], [x0, X.H + X.ey + 60]]), f); };
  const line = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const tent = (c = '#E4572E', d = '#8E2F17') => P('-120,0 0,-150 122,0', c) + P('-30,0 0,-92 34,0', d, 0) + P('-6,-146 4,-196 10,-196 8,-146', '#5A3A22', 0) + P('8,-196 62,-180 8,-164', '#F6B73C');
  const eye = (x, y, r = 4, c = '#222') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const man = (coat = '#2A5CAA', hat = '#F2C14E', o = {}) => P('-16,0 -4,0 -4,-40 -18,-40', '#2B2B33', 0) + P('4,0 17,0 18,-40 4,-40', '#2B2B33', 0) + P('-36,-30 38,-32 18,-122 -18,-122', coat)
    + (o.arms === 0 ? '' : o.arms === 'up' ? P('-20,-112 -58,-146 -64,-130 -16,-88', coat, 3) + P('18,-112 58,-146 64,-130 18,-88', coat, 3) : P('-20,-112 -60,-74 -50,-62 -14,-88', coat, 3) + P('18,-112 58,-140 64,-126 18,-90', coat, 3))
    + `<circle cx="0" cy="-142" r="27" fill="#F1C39B"/>` + P('-44,-152 46,-156 30,-168 6,-222 -26,-170', hat)
    + (o.face === 'x' ? line('M-13 -146l8 8m0 -8l-8 8M7 -146l8 8m0 -8l-8 8', '#222', 3) + line('M-7 -124q7 -7 14 0', '#222', 3) : eye(-9, -140, 3.6) + eye(11, -140, 3.6) + line(o.face === 'sad' ? 'M-6 -124q7 -7 14 0' : 'M-6 -128q7 7 14 0', '#222', 3));
  const ME = o => man('#2A5CAA', '#F2C14E', o);
  const CO = [['#C44D7B', '#7B3FA0'], ['#2F7F4F', '#E4572E'], ['#8A4B2A', '#5A6470'], ['#D98324', '#2A5CAA'], ['#5B4A8A', '#2AA3BF'], ['#B5382F', '#F2C14E'], ['#2E8F9F', '#C44D7B'], ['#6C8F3A', '#8A4B2A']];
  const pal = (i, o) => man(CO[i % 8][0], CO[i % 8][1], o);
  const bird = (b = '#8C2F39', w = '#C8553D', e = '#FFE27A') => `<g class="wing l">${P('-20,-90 -190,-210 -250,-120 -196,-126 -176,-70 -130,-84 -104,-30 -30,-40', w)}</g><g class="wing r">${P('20,-90 190,-216 254,-124 200,-130 178,-74 132,-88 106,-32 30,-40', w)}</g>` + P('-54,-20 -30,8 34,8 56,-20 46,-120 20,-160 -22,-160 -48,-118', b) + P('-24,-150 -58,-196 -16,-168', '#F2C14E', 0) + P('22,-150 58,-198 14,-168', '#F2C14E', 0) + P('-14,-112 14,-112 0,-86', '#F2C14E', 0) + P('-34,6 -44,34 -20,26 -14,6', '#F2C14E', 0) + P('34,6 44,34 20,26 14,6', '#F2C14E', 0) + eye(-20, -124, 9, e) + eye(20, -124, 9, e) + eye(-18, -123) + eye(18, -123);
  const sun = () => { let s = ''; for (let i = 0; i < 10; i++) { const a = i * 36 * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); s += P([[c * 56 - q * 12, q * 56 + c * 12], [c * 92, q * 92], [c * 56 + q * 12, q * 56 - c * 12]], '#F2A93B', 0); } return s + disc(0, 0, 50, '#F6C945'); };
  const crystal = (c = '#7BD3E8', d = '#3BA5C4') => P('0,-60 26,-26 16,44 -18,44 -28,-24', c) + P('0,-60 26,-26 16,44 2,40', d, 0);
  const bag = () => line('M-90 -250q90 -110 180 0', '#5A3A22', 20) + P('-190,0 190,0 170,-250 -170,-250', '#B5673A') + P('-172,-248 172,-248 150,-160 0,-130 -150,-160', '#8A4B2A') + P('-20,-150 20,-150 18,-104 -18,-104', '#F2C14E');
  const door = (c, d) => P(blob(0, -90, 62, 96, 16, .03), c) + line('M0 -150c44 0 48 60 20 84c-26 20-52-6-34-32c12-16 34-6 26 10', d, 13);
  const sword = () => P('-9,-10 9,-10 9,-170 0,-200 -9,-170', '#C9D6DF') + P('-34,-12 34,-12 32,4 -32,4', '#D9A520') + P('-7,4 7,4 7,44 -7,44', '#5A3A22', 0);
  const sign = (c = '#B5673A') => P('-10,0 10,0 8,-190 -8,-190', '#5A3A22') + P('-130,-180 132,-186 126,-360 -124,-352', c) + P('-112,-194 114,-200 108,-346 -106,-338', '#FBF3E2', 0);
  const cloud = (c = '#fff') => P(blob(0, 0, 120, 44, 14, .1, .5), c) + P(blob(-20, -34, 60, 44, 12, .06), c, 0) + P(blob(46, -24, 46, 34, 12, .06), c, 0);
  const cross = (c = '#D9412F', w = 26) => line('M-70 -70L70 70M70 -70L-70 70', c, w);
  const arrow = (x, y, u, v, c, w, b) => { const a = Math.atan2(v - y, u - x), h = w * 2.6; return `<g${b ? ` data-b="${b}"` : ''}>${line(`M${x} ${y}L${u} ${v}M${(u - Math.cos(a - .6) * h).toFixed(1)} ${(v - Math.sin(a - .6) * h).toFixed(1)}L${u} ${v}L${(u - Math.cos(a + .6) * h).toFixed(1)} ${(v - Math.sin(a + .6) * h).toFixed(1)}`, c, w)}</g>`; };

  /* ---------- 무대 위 글 ---------- */
  const svg = (X, g) => `<svg class="av" viewBox="0 0 ${X.W} ${X.H}" width="${X.W}" height="${X.H}" aria-hidden="true">${g}</svg>`;
  const pic = (g, vb, w, cls = '') => `<svg class="pc ${cls}" viewBox="${vb}" width="${w}" aria-hidden="true">${g}</svg>`;
  const hh = (t, sub) => `<h2 class="hh">${t}</h2>${sub ? `<p class="hs">${sub}</p>` : ''}`;
  const B = b => b ? ` data-b="${b}"` : '';
  const at = (x, y, h, cls = '', b, st = '') => `<div class="at ${cls}"${B(b)} style="left:${x}px;top:${y}px;${st}">${h}</div>`;
  const lab = (x, y, t, cls = '', b) => at(x, y, `<b class="lb1 nw ${cls}">${t}</b>`, '', b);
  const steps = (a, tag, cls) => a.length < 2 ? `<${tag} class="${cls}"><span>${a[0]}</span></${tag}>` : a.map((t, i) => `<${tag} class="${cls}" data-b="${i + 1}${i < a.length - 1 ? '-' + (i + 1) : ''}"><span>${t}</span></${tag}>`).join('');
  const say = (X, a) => `<div class="say" style="left:${-X.ex - 2}px;right:${-X.ex - 2}px;padding-bottom:${X.ey}px;bottom:${-X.ey}px">${steps(a, 'p', '')}</div>`;
  // 그림 놓는 칸: PC 190~864 · 폰은 제목 아래 ~ 글 띠 위
  const area = X => X.p ? { y0: 320, y1: X.H - 330 } : { y0: 200, y1: 864 };

  /* ---------- 지도 장 ---------- */
  function map(X, o) {
    const n = o.items.length, L = X.p ? 0 : 580, top = X.p ? 230 : 170, ih = o.ih || 138;
    const mh = X.p ? X.H - top - n * ih - 36 - (o.foot ? 96 : 0) : X.H - top + X.ey, mw = X.p ? X.W : X.W - L + X.ex;
    const cams = o.cam.map(c => { const S = 2048, k = Math.min(mh, mw) / (c[2] * (SF[o.z] || 100) / 100 / 41 * (CR[o.z] ? 2 : 1) * S), s = Math.max(k, Math.min(mw, mh * 1.6) / S, mh / S);
      const tx = S * s < mw ? (mw - S * s) / 2 : Math.min(0, Math.max(mw - S * s, mw / 2 - upos(o.z, c[0]) * S * s)), ty = Math.min(0, Math.max(mh - S * s, mh / 2 - upos(o.z, c[1]) * S * s)); return [tx, ty, s]; });
    const pins = o.pins.map(q => { const d = (X.p && q.m) || q.d || [0, -70], [z, x, y] = FACT.P[q.k];
      return `<div class="pin ${q.c || ''}" data-u="${upos(z, x)}" data-v="${upos(z, y)}"${B(q.b)}>${q.fig ? `<div class="pf">${q.fig}</div>` : ''}${q.t ? `<svg class="pl" width="2" height="2"><path d="M0 0L${d[0]} ${d[1]}"/></svg>` : ''}${q.fig ? '' : '<i></i>'}${q.t ? `<span class="pt nw" style="left:${d[0]}px;top:${d[1]}px">${q.n ? `<em>${q.n}</em>` : ''}${q.t}</span>` : ''}</div>`; }).join('');
    return `<div class="band" style="left:${-X.ex - 2}px;right:${-X.ex - 2}px;top:${-X.ey - 2}px;height:${top + X.ey + 2}px"></div>${hh(o.t)}${o.sub && !X.p ? `<p class="bsub nw">${o.sub}</p>` : ''}
      <div class="mbx" data-cams='${JSON.stringify(cams)}' style="left:${L}px;top:${top}px;width:${mw}px;height:${mh}px"><div class="mw"><img src="${src('map-' + o.z)}" width="2048" height="2048" alt="" draggable="false">${o.over || ''}</div>${pins}${o.top || ''}</div>
      <ol class="its n${n}" style="${X.p ? `top:${top + mh + 18}px;height:${n * ih}px` : `left:${40 - X.ex / 2}px;top:${top + 24}px;height:${X.H - top - 48 + (o.foot ? -130 : X.ey)}px`}">${o.items.map((t, i) => `<li><button type="button" class="it" data-st="${i + 1}"><i>${i + 1}</i><span><b class="nw">${t[0]}</b><small>${t[1]}</small></span></button></li>`).join('')}</ol>${o.foot ? `<p class="mft" style="${X.p ? 'bottom:16px;height:76px' : `left:${40 - X.ex / 2}px;bottom:18px;height:118px`}"><span>${o.foot}</span></p>` : ''}`;
  }
  const M = o => ({ c: '#fff', k: 'mp dk', n: o.items ? o.items.length : 1, f: X => map(X, typeof o === 'function' ? o(X) : o) });
  /* ---------- 보즈야에서 새로 쓰는 그림 ---------- */
  const flag = (c = '#B5382F', h = 230) => P(`-6,0 6,0 5,-${h} -5,-${h}`, '#4A3324') + `<g class="sway">${P(`4,-${h} 96,-${h - 8} 78,-${h - 40} 96,-${h - 74} 4,-${h - 66}`, c, 3)}${P(`26,-${h - 20} 44,-${h - 34} 62,-${h - 20} 44,-${h - 50}`, '#F7E6C9', 0)}</g>`;
  const mech = (c = '#5B6672', d = '#3C4550', e = '#FFB347') => P('-66,-92 -84,-44 -66,-6 -98,0 -34,0 -44,-14 -58,-46 -38,-84', d) + P('66,-92 84,-44 66,-6 98,0 34,0 44,-14 58,-46 38,-84', d) + P('-150,-160 -72,-164 -72,-134 -150,-138', d) + P('150,-160 72,-164 72,-134 150,-138', d) + P('-84,-84 -92,-150 -54,-206 54,-206 92,-150 84,-84 40,-66 -40,-66', c) + P('-46,-196 46,-196 34,-226 -34,-226', d, 0) + P('-52,-150 52,-150 44,-118 -44,-118', '#20262E', 0) + `<g class="glow"><circle cx="0" cy="-134" r="13" fill="${e}"/></g>`;
  const fort = (c = '#6B7280', d = '#4B5563') => { let s = P('-250,0 250,0 246,-120 -246,-120', c); for (let i = -4; i <= 4; i++) s += P([[i * 56 - 18, -112], [i * 56 + 18, -112], [i * 56 + 16, -146], [i * 56 - 16, -146]], c, 0); return P('-150,-40 -110,-40 -114,-270 -130,-300 -146,-270', d) + P('110,-40 150,-40 146,-270 130,-300 114,-270', d) + P('-50,-40 50,-40 40,-330 0,-392 -40,-330', d) + s + P('-44,0 44,0 44,-70 0,-96 -44,-70', '#2B3038', 0); };
  const ship = (c = '#5B6672', d = '#3C4550') => P('-330,-60 -200,-120 160,-134 330,-84 210,-20 -170,-6', c) + P('-90,-116 -60,-190 90,-196 130,-122', d) + P('-190,-20 -90,60 10,40 40,-14', d) + P('200,-96 330,-190 350,-180 290,-80', d) + [-150, -90, -30, 30, 90].map(x => P([[x, -78], [x + 30, -79], [x + 30, -60], [x, -59]], '#FFC46B', 0)).join('');
  const book = (c = '#7A3B2E') => P('-120,0 0,14 120,0 116,-150 0,-134 -116,-150', c) + P('-106,-14 -4,0 -4,-128 -102,-142', '#FBF3E2', 0) + P('106,-14 4,0 4,-128 102,-142', '#F3E4C6', 0) + [-116, -92, -68, -44].map(y => line(`M-88 ${y}L-20 ${y + 9}M20 ${y + 9}L88 ${y}`, '#B79A6B', 5)).join('');
  const medal = (c = '#F2C14E', r = '#B5382F') => P('-34,-150 -8,-150 10,-84 -14,-76', r) + P('34,-150 8,-150 -10,-84 14,-76', r) + disc(0, -40, 50, c) + P([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? 14 : 34; return [Math.cos(a) * q, -40 + Math.sin(a) * q]; }), '#fff', 0);
  const flask = (c = '#C44D7B') => P('-16,-120 16,-120 14,-84 48,-20 38,0 -38,0 -48,-20 -14,-84', '#EAF3F7') + P('-30,-50 30,-50 46,-20 36,-4 -36,-4 -46,-20', c, 0) + P('-20,-138 20,-138 18,-118 -18,-118', '#8A5A2B', 0);
  const shard = (c = '#F6C945', d = '#C98F1E') => P('0,-70 16,-26 58,-34 28,0 54,40 12,28 -6,70 -20,28 -58,34 -32,-2 -52,-38 -14,-26', c) + P('0,-70 16,-26 58,-34 28,0', d, 0);
  const wolf = (c = '#6B5B95') => P('-110,0 -96,0 -84,-50 -20,-46 40,-50 60,0 76,0 74,-70 96,-92 130,-96 136,-116 104,-140 96,-168 76,-140 36,-108 -80,-104 -140,-150 -112,-84 -112,-40', c) + eye(98, -122, 6, '#FFE27A');
  const tk = c => P('-104,-126 104,-130 100,-40 -100,-34', c) + P('-88,-114 88,-118 86,-52 -86,-48', '#fff', 0) + P([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? 12 : 28; return [Math.cos(a) * q, -83 + Math.sin(a) * q]; }), c, 0); // 우선권 표
  const cap4 = o => man('#4B5563', '#2B3038', o); // 제IV군단 병사

  /* ---------- 장 ---------- */
  const CH = [['표지', '#F2C14E'], ['이런 곳이에요', '#F07F2E'], ['들어가는 길', '#F2A93B'], ['첫날 할 일', '#7DC35C'], ['전과와 랭크', '#6C9BEF'], ['로스트 기술', '#C48BEA'], ['교전에 끼기', '#F08A6B'], ['전과기록장', '#D9B26F'], ['자트노르 고원', '#7CC6E8'], ['큰 전투', '#A48BE0'], ['무기 만들기', '#5FD0B4'], ['마무리', '#F2C14E']].map(c => ({ n: c[0], a: c[1] }));
  const SKY = '#D5E6EC', DUSK = '#F3C08A', SAND = '#E8C46A', NIGHT = '#232848', YEL = '#F6D365', CRM = '#F7E6C9', GRN = '#8FAF62', FLD = '#C79A54', MINT = '#CFE6DA', LAV = '#D9D0EE';
  const SL = []; let ch = 0; const add = (t, o) => SL.push({ ch, t, ...o });
  // 카드 묶음: [그림, 큰 글, 작은 글]
  const cards = (X, L, o = {}) => `<div class="cds ${o.c || ''}" style="${o.st || ''}">${L.map((r, i) => `<div class="cd"${B(o.b === 0 ? '' : i ? i + 1 : 0)}>${r[0]}<div class="tx"><p class="t1 nw">${r[1]}</p><p class="t2">${r[2]}</p></div></div>`).join('')}</div>`;
  const cp = (X, g, vb = '-120 -240 240 260', w = 300) => `<div class="fg">${pic(g, vb, X.p ? w * .72 : w)}</div>`;

  add('보즈야, 처음 가 볼까요?', { c: DUSK, f: X => { const p = X.p, H = X.H, W = X.W, y0 = p ? H * .5 : 600; let g = G(p ? 800 : 1480, p ? H * .33 : 250, p ? 1.5 : 1.7, disc(0, 0, 90, '#F6E3B4'));
    g += land(X, y0 - 40, '#D99A62', 40) + G(p ? 720 : 1420, y0 - 20, p ? 1.15 : 1.35, fort('#8A6A62', '#6E514D')) + `<g opacity=".8">${G(p ? 560 : 1210, y0 - (p ? 430 : 430), .9, cloud('#B98A72'), { c: 'float' })}</g>` + land(X, y0 + 40, '#B9793F', 26);
    g += G(p ? 230 : 1000, y0 + (p ? 190 : 150), p ? .95 : 1, mech('#6B6470', '#48434E'), { c: 'bob' }) + G(p ? 860 : 1720, y0 + (p ? 220 : 180), p ? 1.05 : 1.1, mech('#6B6470', '#48434E'), { c: 'bob', d: .7 }) + land(X, y0 + (p ? 330 : 260), '#8C6A3A', 20);
    const gy = p ? H - 160 : 990; g += G(p ? 250 : 420, gy - 30, p ? 1.35 : 1.4, tent('#2F7F6F', '#1C5248')) + G(p ? 62 : 660, gy - 20, p ? 1.3 : 1.1, flag('#2F7F6F')) + G(p ? 560 : 860, gy + 20, p ? 1.35 : 1.35, ME({ arms: 'up' }), { c: 'hop' }) + G(p ? 760 : 1060, gy + 30, p ? 1.15 : 1.2, pal(0)) + G(p ? 930 : 1240, gy + 20, p ? 1.15 : 1.2, pal(3));
    return svg(X, g) + `<div class="ctt"><h2>보즈야,<br>처음 가 볼까요?</h2><p>저항군과 함께 전장을 누비는 이야기</p></div>`; } });

  add('첫날엔 여섯 가지만 알면 돼요', { c: SAND, f: X => { const p = X.p, C = ['#E4572E', '#C8553D', '#2F7F4F', '#2A5CAA', '#7B3FA0', '#B5382F']; const yb = p ? X.H * .62 : 690;
    let g = land(X, p ? 300 : 226, FLD) + land(X, yb, '#5E4B7A') + (p ? '' : G(1770, 330, .5, fort('#8A6A62', '#6E514D')) + G(1560, 1016, .8, mech()) + G(1790, 1010, .5, fort()));
    const st = (n, x, y) => { const w = n > 6; return `<button type="button" class="stn at${w ? ' w' : ''}" data-go="${SL.findIndex(s => s.ch === n)}" style="left:${x}px;top:${y}px">${pic(P(blob(0, 0, 66, 64, 11, .06), w ? '#fff' : C[n - 1]), '-80 -80 160 160', w ? 130 : 170)}<i style="${w ? 'color:#4B3A6E;' : ''}">${n}</i><b class="nw">${CH[n].n}</b></button>`; };
    let h = ''; for (let n = 1; n <= 6; n++) h += p ? st(n, 210 + (n - 1) % 3 * 330, 300 + (yb - 300) * (n > 3 ? .74 : .3)) : st(n, 215 + (n - 1) * 266, 420);
    for (let n = 7; n <= 10; n++) h += p ? st(n, n % 2 ? 300 : 780, yb + (X.H - yb) * (n > 8 ? .8 : .44)) : st(n, 235 + (n - 7) * 330, 900);
    return svg(X, g) + hh('첫날엔 여섯 가지만 알면 돼요') + `<p class="t2 sea" style="top:${yb + (p ? 34 : 22)}px">나머지는 랭크가 오르면 · 눌러서 골라 봐요</p>` + h; } });

  ch = 1;
  add('다 같이 싸우는 커다란 전장', { c: DUSK, n: 2, f: X => { const p = X.p, a = area(X), cx = X.W / 2, gy = p ? a.y1 - 60 : 850; let g = land(X, p ? a.y0 + 510 : 560, '#D99A62', 30) + G(p ? 800 : 1700, p ? a.y0 + 540 : 580, p ? .8 : .7, fort('#8A6A62', '#6E514D')) + land(X, p ? a.y0 + 620 : 640, FLD, 22);
    const n = p ? 11 : 14; for (let i = 0; i < n; i++) { const r = i % 2, x = p ? 90 + (i % 6) * 175 + (i > 5 ? 90 : 0) : 130 + i * 128, y = p ? gy - (i > 5 ? 20 : 260) : gy - r * 90; g += G(x, y, p ? 1 : .95, i === 8 ? ME({ arms: 'up' }) : pal(i, i % 3 ? {} : { arms: 'up' }), { c: i % 3 ? 'pop' : 'hop', d: i % 3 ? i * .06 : i * .1 }); }
    const bw = p ? 860 : 1100, by = p ? a.y0 + 90 : 262;
    return svg(X, g) + hh('다 같이 싸우는 커다란 전장') + `<div class="hb" data-b="2" style="left:${cx - bw / 2}px;top:${by - 46}px;width:${bw}px"><i></i><i></i><i></i><b>1시간</b><b>2시간</b><b>3시간</b></div>` + at(cx, by, '<b class="lb1 big nw">전장 하나에 72명까지</b>', '', '1-1') + say(X, ['다른 모험가들과 <b>한 전장</b>에서 제국군과 싸워요.', '한 번 들어가면 <b>3시간</b>까지 머물 수 있어요.']); } });

  add('하는 일은 네 가지가 돌고 돌아요', { c: CRM, n: 4, f: X => { const p = X.p, a = area(X), T = ['마물 잡기', '교전에 끼기', '전과 쌓기', '랭크 올리기'];
    const Q = p ? [[290, 0], [790, 0], [790, 1], [290, 1]].map(q => [q[0], q[1] ? Math.min(a.y0 + (a.y1 - a.y0) * .78, a.y1 - 285) : a.y1 - a.y0 < 1250 ? a.y0 + 190 : a.y0 + (a.y1 - a.y0) * .3]) : [[270, 560], [730, 560], [1190, 560], [1650, 560]], r = p ? 185 : 165;
    const F4 = [G(0, 60, .95, wolf('#7A5B3A'), { c: 'bob' }), G(0, 90, .82, mech(), { c: 'bob' }), G(-40, 40, .8, medal()) + G(56, 80, .8, medal('#C9D3DC', '#2A5CAA')), G(-34, 90, .85, ME({ arms: 'up' }), { c: 'hop' }) + G(78, 40, .8, P('-24,50 24,50 24,-10 54,-10 0,-80 -54,-10 -24,-10', '#E4572E'))];
    const bgc = ['#F6D365', '#F3B9A2', '#BFE3EA', '#C9C0E8']; let g = '';
    const lines = p ? [[Q[0][0] + r + 12, Q[0][1], Q[1][0] - r - 12, Q[1][1]], [Q[1][0], Q[1][1] + r + 90, Q[2][0], Q[2][1] - r - 14], [Q[2][0] - r - 12, Q[2][1], Q[3][0] + r + 12, Q[3][1]]] : [0, 1, 2].map(i => [Q[i][0] + r + 20, 560, Q[i + 1][0] - r - 20, 560]);
    Q.forEach((q, i) => { g += G(q[0], q[1], 1, disc(0, 0, r, bgc[i], 22) + F4[i], { b: i ? i + 1 : 0, c: 'pop' }); if (i < 3) g += arrow(...lines[i], '#17324D', 11, i + 2); });
    g += p ? arrow(Q[3][0], Q[3][1] - r - 14, Q[0][0], Q[0][1] + r + 90, '#D1431C', 11, 4) : `<g data-b="4">${line('M1650 772C1650 852 1500 846 960 846S270 852 270 778', '#D1431C', 11, 'stroke-dasharray="26 22"')}${line('M240 812L270 772L302 810', '#D1431C', 11)}</g>`;
    return svg(X, g) + hh('하는 일은 네 가지가 돌고 돌아요') + Q.map((q, i) => at(q[0], q[1] + r + (p ? 44 : -4), `<b class="lb1 nw">${i + 1}. ${T[i]}</b>`, '', i ? i + 1 : 0)).join('') + say(X, ['전장에서는 먼저 <b>마물</b>을 잡아요.', '그러다 <b>교전</b>이 열리면 다 같이 달려가요.', '싸울 때마다 <b>전과</b>가 쌓여요. 이곳만의 경험치예요.', '전과가 모이면 <b>랭크</b>가 오르고, 갈 수 있는 땅이 넓어져요.']); } });

  add('전장은 두 곳이에요', { c: '#E9D9B4', k: 'mp dk', n: 2, f: X => { const p = X.p, top = p ? 230 : 170, w = p ? X.W : (X.W + 2 * X.ex) / 2, h = p ? (X.H - top) / 2 : X.H - top + X.ey, C = ['#8C5A2B', '#2F6F8F'], D = ['처음 가는 전장', '이야기를 이어 가면 열려요'];
    return `<div class="band" style="left:${-X.ex - 2}px;right:${-X.ex - 2}px;top:${-X.ey - 2}px;height:${top + X.ey + 2}px"></div>${hh('전장은 두 곳이에요')}` + FACT.zones.map((z, i) => `<div class="z4 z2" data-b="${i + 1}" style="${p ? `left:0;top:${top + i * h}px;width:${w}px;height:${h}px` : `left:${-X.ex + i * w}px;top:${top}px;width:${w}px;height:${h}px`};--c:${C[i]}"><img src="${src('s-' + z[0])}" alt="" draggable="false"><div><b class="nw">${i + 1}. ${z[1]}</b><span class="nw">${D[i]}</span><em class="nw">랭크 ${z[2]}부터</em></div></div>`).join('') + (p ? '' : '<p class="bsub nw">누구나 첫 번째 전장부터 시작해요</p>'); } });

  add('힘은 모두 똑같이 맞춰져요', { c: MINT, n: 3, f: X => { const p = X.p, a = area(X), gy = p ? a.y1 - 70 : 820, u = p ? (gy - a.y0) / 560 : 1, hs = [150, 330, 440], cs = ['#E8C46A', '#6FA0D8', '#C77A9E'], xs = p ? [200, 540, 880] : [460, 960, 1460], L = gy - 235 * u;
    let g = land(X, gy, '#7FB48F'); xs.forEach((x, i) => { const w = p ? 130 : 150, bar = (h, f) => P([[x - w, gy], [x - w + 4, gy - h * u], [x + w - 4, gy - h * u - 6], [x + w, gy]], f); g += `<g data-b="1-1">${bar(hs[i], cs[i])}${G(x, gy - hs[i] * u, p ? .95 : .85, i === 2 ? ME({ arms: 'up' }) : pal(i), { c: 'bob' })}</g><g data-b="2">${bar(235, cs[i])}${G(x, L, p ? .95 : .85, i === 2 ? ME() : pal(i))}</g>`; });
    g += `<g data-b="2">${line(`M${p ? 40 : 250} ${L}H${p ? 1040 : 1670}`, '#D1431C', 9, 'stroke-dasharray="30 20"')}</g><g data-b="3">${G(p ? 200 : 1690, p ? a.y0 + 120 : 290, .9, crystal('#C48BEA', '#8B55D9') + cross('#D1431C', 18))}</g>`;
    return svg(X, g) + hh('힘은 모두 똑같이 맞춰져요') + `<div data-b="2">${lab(X.W / 2, L + 70, '레벨 80 · 아이템 레벨 430', 'r')}</div>` + say(X, ['레벨 <b>71</b>부터 들어갈 수 있어요.', '안에서는 모두 <b>레벨 80</b>, <b>아이템 레벨 430</b>이 돼요.', '그래서 <b>마테리아</b>와 비싼 장비는 신경 쓰지 않아도 돼요.']); } });

  ch = 2;
  add('이야기는 쿠가네에서 시작해요', M({ t: '이야기는 쿠가네에서 시작해요', sub: '쿠가네', z: 'kugane', cam: [[11.5, 11.8, 9], [12, 12.2, 7], [12.2, 12.4, 5]], items: [['「칠흑의 반역자」', '이 메인 퀘스트를 끝내요'], ['「오본느 수도원」', '이 연합 레이드도 끝내요'], ['케이텐', '「잃어버린 성유물」 받기']], pins: [{ k: '케이텐', t: '케이텐', n: 3, d: [150, -110], m: [-120, -110] }] }));

  add('퀘스트 다섯 개로 문이 열려요', { c: YEL, n: 5, f: X => { const p = X.p, a = area(X), Q = [['잃어버린 성유물', '쿠가네 · 케이텐'], ['군힐드의 검과 ‘선견자’', '얀샤 · 마르샤크'], ['보즈야 사건', '랄거의 손길 · 갈론드 사무원'], ['군힐드의 검 복각', '강고스 · 게롤트'], ['독수리 둥지 작전', '강고스 · 마르샤크']];
    const g = land(X, p ? X.H - 190 : 880, '#E0A93A') + G(p ? 900 : 1690, p ? X.H - 40 : 1010, p ? 1.2 : 1.75, ME({ arms: 'up' }), { c: 'hop' }) + (p ? '' : G(1500, 960, 1.3, flag('#2F7F6F', 300)));
    return svg(X, g) + hh('퀘스트 다섯 개로 문이 열려요') + `<div class="qst" style="${p ? `left:60px;right:60px;top:${a.y0 - 20}px;bottom:260px` : 'left:100px;width:1200px;top:210px;bottom:50px'}">${Q.map((q, i) => `<div data-b="${i ? i + 1 : ''}"${i ? '' : ' class="on"'}><i>${i + 1}</i><b class="nw">${q[0]}</b><span class="nw">${q[1]}</span></div>`).join('')}</div>`; } });

  add('강고스가 우리 본부예요', M({ t: '강고스가 우리 본부예요', sub: '강고스', z: 'gangos', cam: [[6.0, 5.6, 4.4], [6.4, 5.6, 3], [6.3, 5.2, 3], [5.6, 5.3, 3]], items: [['보즈야 사건', '끝내면 강고스가 열려요'], ['마르샤크', '이야기를 이어 주는 사람'], ['게롤트', '무기 만드는 대장장이'], ['셰로슈', '전장으로 보내 주는 사람']],
    pins: [{ k: '마르샤크', t: '마르샤크', n: 2, d: [150, 90], m: [30, 110], b: 2 }, { k: '게롤트', t: '게롤트', n: 3, d: [170, -100], m: [120, -110], b: 3 }, { k: '셰로슈', t: '셰로슈', n: 4, d: [-160, -100], m: [-90, -110], b: 4 }] }));

  add('전장으로 가는 문은 셰로슈', M({ t: '전장으로 가는 문은 셰로슈', sub: '강고스', z: 'gangos', cam: [[5.6, 5.3, 2.4], [5.6, 5.3, 2.1], [5.6, 5.3, 1.9]], items: [['「독수리 둥지 작전」', '여기까지 끝내면 문이 열려요'], ['셰로슈', '전장에 갈 땐 언제나 여기로'], ['여덟 명까지 파티로', '혼자서도 들어갈 수 있어요']], foot: '「독수리 둥지 작전」은 메인 퀘스트 「하얀 서약, 검은 밀약」 뒤에 받아요.', pins: [{ k: '셰로슈', t: '셰로슈', n: 2, d: [170, -120], m: [150, -110] }] }));

  ch = 3;
  add('내리면, 이 순서로 말을 걸어요', M({ t: '내리면, 이 순서로 말을 걸어요', sub: '우트야 전초지', z: 'bsf', cam: [[15.2, 29.6, 4.6], [15.1, 29.3, 3], [15.2, 29.3, 3], [15.2, 29.3, 3]], items: [['우트야 전초지', '남쪽의 첫 거점이에요'], ['저항군 정보장교', '「전과기록장」을 받아요'], ['드미타르', '비상 교전을 배워요'], ['다시 드미타르', '로스트 기술을 배워요']],
    pins: [{ k: '정보장교', t: '저항군 정보장교', n: 2, d: [-230, -100], m: [-170, -130], b: 2 }, { k: '드미타르', t: '드미타르', n: '3 · 4', d: [210, 90], m: [160, 130], b: 3 }] }));

  add('거점에는 도와주는 사람들이', M({ t: '거점에는 도와주는 사람들이', sub: '우트야 전초지', z: 'bsf', cam: [[14.9, 30.1, 3.4], [14.9, 30.1, 3.4], [14.9, 30.1, 3.4], [14.9, 30.1, 3.4]], items: [['저항군 사령부 장교', '랭크를 올려 줘요'], ['저항군 감정원', '로스트 샤드를 감정해요'], ['저항군 보급병', '보즈야 클러스터를 바꿔요'], ['저항군 지원병', '물건을 사고 장비를 고쳐요']],
    pins: [{ k: '사령부장교', t: '사령부 장교', n: 1, d: [190, 130], m: [190, 60], b: 1 }, { k: '감정원', t: '감정원', n: 2, d: [200, -60], m: [150, -110], b: 2 }, { k: '보급병', t: '보급병', n: 3, d: [-160, -110], m: [-60, -150], b: 3 }, { k: '지원병', t: '지원병', n: 4, d: [-200, 100], m: [-110, 150], b: 4 }] }));

  add('첫 사냥은 거점 바로 옆에서', M({ t: '첫 사냥은 거점 바로 옆에서', sub: '남부 보즈야 전선 · 남부 참호 지대', z: 'bsf', cam: [[16.4, 28.8, 7], [16.6, 28.4, 5.6], [17.6, 28.8, 6]], items: [['거점 밖으로', '약한 마물부터 잡아요'], ['보즈야 네펜데스', '등급 Ⅰ · 여기서 시작해요'], ['보즈야 아귀', '등급 Ⅰ · 동쪽에 있어요']], foot: '둘 다 샤드 「강화」를 가끔 떨어뜨려요.',
    pins: [{ k: '우트야', t: '우트야 전초지', c: 'b', d: [-30, 100], m: [60, 100] }, { k: '네펜데스', t: '보즈야 네펜데스', n: 2, d: [40, -120], m: [60, -130], b: 2 }, { k: '아귀', t: '보즈야 아귀', n: 3, d: [170, 100], m: [-40, 120], b: 3 }] }));

  add('마물 이름 옆에는 등급이 있어요', { c: SAND, n: 3, f: X => { const p = X.p, a = area(X), C = ['#4C9A62', '#2F86C9', '#7B5BD0', '#D2601F', '#B5283A', '#C08A12'], N = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', '★'], gy = p ? a.y1 - 60 : 800; let g = p ? '' : land(X, gy, FLD), h = '';
    N.forEach((t, i) => { const x = p ? 200 + i % 3 * 340 : 200 + i * 304, s = p ? .82 + i % 3 * .1 + (i > 2 ? .16 : 0) : .72 + i * .085, y = p && i < 3 ? gy - (gy - a.y0) * .4 : gy; g += (p && !i ? land(X, y - 10, '#D9B25E') + land(X, gy, FLD) : '') + G(x + 6, y + 20, s, wolf(C[i]), { b: i > 4 ? 2 : 0, c: 'bob', d: i * .2 }); h += at(x, y - 170 * s - 80, `<span class="rkb nw" style="--c:${C[i]}${i > 4 ? ';padding-top:5px' : ''}">${t}</span>`, '', i > 4 ? 2 : 0); });
    return svg(X, g) + hh('마물 이름 옆에는 등급이 있어요') + h + `<div class="at" data-b="3" style="left:${X.W / 2}px;top:${p ? a.y0 + 90 : 262}px"><div class="tip"><p><b>정령</b>은 정해진 날씨에, <b>망자</b>는 밤에만 나와요</p></div></div>` + say(X, ['숫자가 클수록 세요. <b>Ⅰ</b>부터 천천히 올라가요.', '<b>★</b> 표시는 더 강한 마물이에요. 처음엔 멀리 돌아가요.', '날씨와 밤낮은 특수필드의 <b>보즈야</b> 화면에서 미리 볼 수 있어요.']); } });

  add('전장에서는 이게 달라요', { c: SKY, n: 3, f: X => { const p = X.p, a = area(X), T = [['날 수 없어요', '탈것으로 땅은 달려요'], ['직업은 안에서 바꿔요', '비상 교전 중에는 안 돼요'], ['마테리아는 쉬어요', '일부 기술도 안 통해요']];
    const I = [P('-90,10 -30,-50 10,-20 60,-60 96,-30 30,40 -20,20', '#8FB9D6') + G(0, 0, .8, cross()), G(-50, 62, .52, pal(1)) + G(50, 62, .52, pal(0)) + line('M-16 -44q16 -22 34 0M20 34q-16 20 -36 0', '#17324D', 7), G(0, 0, 1.1, crystal('#C48BEA', '#8B55D9')) + G(0, 0, .7, cross())];
    let g, h = ''; if (p) { const s = (a.y1 - a.y0) / 3; g = land(X, a.y1 - 90, GRN); I.forEach((q, i) => { const y = a.y0 + s * (i + .5) + 150; g += G(260, y, 1.15, sign() + G(0, -272, 1, q), { b: i ? i + 1 : 0, c: 'pop' }); h += at(480, y - 260, `<p class="t1">${T[i][0]}</p><p class="t2">${T[i][1]}</p>`, 'l', i ? i + 1 : 0, 'width:560px'); }); }
    else { g = land(X, 770, GRN); I.forEach((q, i) => { g += G(380 + i * 580, 830, 1.6, sign() + G(0, -272, 1, q), { b: i ? i + 1 : 0, c: 'pop' }); }); }
    return svg(X, g) + hh('전장에서는 이게 달라요') + h + (p ? '' : T.map((t, i) => lab(380 + i * 580, 790, t[0], i === 0 ? 'r' : 'k', i ? i + 1 : 0)).join('')) + say(X, ['탈것은 되지만 <b>날 수는 없어요</b>.', '직업은 안에서 바꿀 수 있어요. <b>비상 교전</b> 중에만 못 바꿔요.', '<b>마테리아</b>와 일부 기술은 통하지 않아요.']); } });

  ch = 4;
  add('싸우면 전과가 쌓여요', { c: '#BFD6EE', n: 3, f: X => { const p = X.p, a = area(X), gy = p ? a.y1 - 60 : 830; let g = land(X, gy - 30, '#7FA05A');
    if (p) { const y1 = a.y0 + (gy - a.y0) * .4; g += land(X, y1 + 20, '#93B46C') + `<g data-b="1">${G(240, y1 + 60, 1.1, ME(), {})}${G(560, y1 + 60, 1, cap4({ face: 'x' }))}${[0, 1, 2].map(i => G(760 + i * 110, y1 - 40 - i * 50, .75, medal(), { c: 'float', d: i * .3 })).join('')}</g><g data-b="2">${G(300, gy, 1.5, tent('#2F7F6F', '#1C5248'))}${G(640, gy + 20, 1.3, pal(5))}</g><g data-b="3">${G(880, gy + 20, 1.35, ME({ arms: 'up' }), { c: 'hop' })}</g>`; }
    else g += G(230, 850, 1.45, ME()) + G(520, 850, 1.3, cap4({ face: 'x' })) + [0, 1, 2].map(i => G(690 + i * 90, 640 - i * 110, 1, medal(), { c: 'float', d: i * .3 })).join('') + `<g data-b="2">${arrow(900, 700, 1050, 700, '#17324D', 12)}${G(1270, 850, 1.7, tent('#2F7F6F', '#1C5248'))}${G(1500, 860, 1.4, pal(5))}</g><g data-b="3">${G(1740, 860, 1.5, ME({ arms: 'up' }), { c: 'hop' })}</g>`;
    return svg(X, g) + hh('싸우면 전과가 쌓여요') + `<div data-b="3">${lab(p ? 800 : 1740, p ? gy - 380 : 420, '랭크 2!', 'y big')}</div><div data-b="2">${lab(p ? 640 : 1500, p ? gy - 290 : 515, '사령부 장교', 'g')}</div>` + say(X, ['마물을 잡고 교전에 끼면 <b>전과</b>가 쌓여요.', '전과가 다 모이면 거점의 <b>저항군 사령부 장교</b>를 찾아가요.', '말을 걸어야 비로소 <b>레지스탕스 랭크</b>가 올라요.']); } });

  add('랭크가 오르면 땅이 넓어져요', M({ t: '랭크가 오르면 땅이 넓어져요', sub: '남부 보즈야 전선', z: 'bsf', cam: [[23, 27.5, 17], [22.5, 23, 21], [22, 20, 25]], items: [['남부 참호 지대', '랭크 1 · 처음 싸우는 곳'], ['보즈야 구시가지 터', '랭크 5 · 가운데 폐허'], ['알러무츠 성밖', '랭크 8 · 요새 바로 앞']],
    pins: [{ k: '참호', t: '남부 참호 지대', n: 1, d: [0, 70], b: 1, c: 'nd' }, { k: '구시가지', t: '보즈야 구시가지 터', n: 2, d: [0, 0], b: 2, c: 'nd' }, { k: '성밖', t: '알러무츠 성밖', n: 3, d: [0, 0], b: 3, c: 'nd' }] }));

  add('쉬어 가는 거점은 네 곳', M({ t: '쉬어 가는 거점은 네 곳', sub: '남부 보즈야 전선', z: 'bsf', cam: [[18, 28, 14], [22, 25, 18], [21, 24, 20], [21, 23.4, 24]], items: [['우트야 전초지', '남쪽 · 처음 내리는 곳'], ['올란타 진지', '동쪽 · 구시가지 터'], ['룬야 진지', '서쪽 · 구시가지 터'], ['스테바 야영지', '북쪽 · 알러무츠 성밖']], foot: '네 곳 모두 감정원이 있어요.',
    pins: [{ k: '우트야', t: '우트야', n: 1, d: [70, 90], m: [110, 70], b: 1 }, { k: '올란타', t: '올란타', n: 2, d: [60, 90], m: [20, 90], b: 2 }, { k: '룬야', t: '룬야', n: 3, d: [-70, -80], m: [0, -90], b: 3 }, { k: '스테바', t: '스테바', n: 4, d: [60, -90], m: [40, -90], b: 4 }] }));

  add('랭크마다 필요한 전과를 봐요', { c: '#2B4C7E', k: 'dk', f: X => { const p = X.p, a = area(X);
    return hh('랭크마다 필요한 전과를 봐요') + `<div class="rk25 play" style="${p ? `left:60px;right:60px;top:${a.y0}px;height:${(X.H - a.y0) * .56}px` : `left:100px;width:860px;top:230px;height:760px`}">${FACT.rank.map((v, i) => `<button type="button" data-r="${i + 1}" class="${FACT.open[i + 1] ? 'op' : ''}">${i + 1}</button>`).join('')}</div>
      <div class="rkp" style="${p ? `left:60px;right:60px;top:${a.y0 + (X.H - a.y0) * .56 + 30}px;bottom:40px` : 'left:1030px;right:100px;top:230px;height:760px'}"><p class="t2 rk1 nw"></p><p class="t0 rk2 nw"></p><p class="t2 rk3 nw"></p><p class="t1 rk4"></p></div>`; },
    on: g => { const $ = q => g.querySelector(q), set = r => { g.querySelectorAll('[data-r]').forEach(b => { b.classList.toggle('on', +b.dataset.r === r); b.classList.toggle('dn', +b.dataset.r < r); }); $('.rk1').textContent = `랭크 ${r}`; $('.rk2').textContent = FACT.rank[r - 1].toLocaleString('ko-KR'); $('.rk3').textContent = r > 1 ? '처음부터 모은 전과' : '여기서 시작해요'; $('.rk4').innerHTML = FACT.open[r] ? '🔓 ' + FACT.open[r] : ''; }; set(1); g.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) set(+b.dataset.r); }); return { step: () => set(5) }; } });

  add('랭크 5부터는 조심해요', { c: '#F3B9A2', n: 3, f: X => { const p = X.p, a = area(X), gy = p ? a.y1 - 80 : 830, x1 = p ? 300 : 560, x2 = p ? 800 : 1330; let g = land(X, gy - 40, '#C8744E');
    g += `<g data-b="1-2">${G(x1, gy, p ? 1.5 : 1.7, G(0, 0, 1, ME({ face: 'x' }), { rot: 78 }))}${[0, 1, 2].map(i => G(x1 + (p ? 60 : 130) + i * (p ? 90 : 110), gy - 330 - (i % 2) * 70, .85, medal(), { c: 'float', d: i * .3 })).join('')}</g>`
      + `<g data-b="2-2">${G(x2, gy, p ? 1.35 : 1.5, pal(1, { arms: 'up' }), { c: 'hop' })}</g><g data-b="3">${G(X.W / 2 - (p ? 180 : 330), gy, p ? 1.4 : 1.6, ME({ arms: 'up' }), { c: 'hop' })}${G(X.W / 2 + (p ? 190 : 260), gy, p ? 1.3 : 1.6, flag('#2A5CAA', 280))}</g>`;
    return svg(X, g) + hh('랭크 5부터는 조심해요') + `<div data-b="2-2">${lab(x2, gy - (p ? 330 : 380), '부활을 기다려요', 'g')}</div><div data-b="3">${lab(X.W / 2, p ? a.y0 + 120 : 300, '오른 랭크는 그대로!', 'y big')}</div>` + say(X, ['이때부터 쓰러지면 <b>전과</b>를 잃어요.', '그냥 돌아가면 더 많이 잃으니, <b>부활</b>을 기다려 봐요.', '하지만 이미 오른 <b>랭크</b>는 내려가지 않아요. 다 모이면 바로 올려요!']); } });

  ch = 5;
  add('로스트 기술은 이 전장의 보물', { c: LAV, n: 4, f: X => hh('로스트 기술은 이 전장의 보물') + cards(X, [[cp(X, G(0, -90, 1.5, shard()), '-110 -200 220 220'), '샤드 줍기', '마물과 교전에서 나와요'], [cp(X, G(0, 0, 1.15, pal(7))), '감정하기', '거점의 감정원에게'], [cp(X, G(0, 0, .62, bag()), '-130 -200 260 220'), '휴대함에 담기', '기술마다 무게가 달라요'], [cp(X, G(-60, -50, .8, P('-60,-60 60,-60 60,60 -60,60', '#7B3FA0') + shard()) + G(60, -50, .8, P('-60,-60 60,-60 60,60 -60,60', '#2A5CAA') + shard('#8FE0B0', '#35A06C')), '-125 -120 250 140'), '두 칸에 넣기', '이제 쓸 수 있어요']], { c: 'c4' }) + say(X, ['마물이 떨어뜨린 <b>로스트 샤드</b>를 모아요.', '<b>저항군 감정원</b>이 샤드를 기술로 바꿔 줘요.', '나가기 전에 <b>로스트 휴대함</b>에 가져갈 만큼 담아요.', '그중 <b>두 개</b>를 임무용 기술 칸에 넣으면 끝!']) });

  add('샤드는 세 가지 길로 모아요', { c: SAND, n: 3, f: X => hh('샤드는 세 가지 길로 모아요') + cards(X, [[cp(X, G(-6, 0, .95, wolf('#7A5B3A')), '-130 -170 260 190', 340), '마물', '지역마다 다른 샤드'], [cp(X, G(0, 0, 1, mech()), '-160 -240 320 260', 330), '교전', '끝나면 샤드를 줄 때가 있어요'], [`<div class="fg">${ic('065082', 'xl')}</div>`, '보즈야 클러스터', '보급병에게 바꿔요']]) + say(X, ['<b>마물</b>이 가끔 떨어뜨려요. 어떤 샤드인지는 지역마다 달라요.', '<b>돌발 교전</b>과 <b>비상 교전</b>에서도 나와요.', '이름에 「IV군단」이 붙은 적은 <b>보즈야 클러스터</b>를 떨어뜨려요.']) });

  add('두 칸에 직접 넣어 볼까요?', { c: '#5B3F8C', k: 'dk', f: X => { const p = X.p, a = area(X);
    return hh('두 칸에 직접 넣어 볼까요?') + `<div class="sl2" style="${p ? `left:60px;right:60px;top:${a.y0 - 10}px` : 'left:100px;width:760px;top:250px'}"><h4>임무용 기술 1 · 2</h4><div><span></span><span></span></div><p class="t2 nw">넣은 기술을 누르면 빠져요</p></div>
      <div class="pk8 play" style="${p ? `left:60px;right:60px;top:${a.y0 + 470}px;--bh:${Math.min(230, Math.round((X.H - a.y0 - 890) / 3))}px` : 'left:930px;right:100px;top:250px'}">${FACT.slot.map((q, i) => `<button type="button" data-k="${i}">${ic(q[1])}<b class="nw">${q[0]}</b></button>`).join('')}</div><div class="slt" style="${p ? 'left:60px;right:60px;bottom:40px;height:300px' : 'left:100px;right:100px;bottom:60px;height:230px'}"><b class="nw"></b><span></span></div>`; },
    on: g => { let s = []; const $ = q => g.querySelector(q); const draw = k => { g.querySelectorAll('.sl2>div span').forEach((e, i) => { e.innerHTML = s[i] == null ? '' : ic(FACT.slot[s[i]][1], 'xl'); e.dataset.x = i; e.classList.toggle('f', s[i] != null); }); g.querySelectorAll('.pk8 button').forEach((b, i) => b.classList.toggle('on', s.includes(i))); const q = FACT.slot[k == null ? s[s.length - 1] : k]; $('.slt b').textContent = q ? q[0] : '기술을 눌러 보세요'; $('.slt span').textContent = q ? q[2] : '두 개를 고르면 준비 끝이에요.'; };
      g.addEventListener('click', e => { const b = e.target.closest('.pk8 button'), x = e.target.closest('.sl2 [data-x]'); if (b) { const k = +b.dataset.k; if (s.includes(k)) s = s.filter(v => v !== k); else { if (s.length > 1) s.shift(); s.push(k); } draw(s.includes(k) ? k : null); } else if (x) { s.splice(+x.dataset.x, 1); draw(); e.stopPropagation(); } }); $('.sl2').classList.add('play'); draw(); return { step: () => { s = [0, 1]; draw(); } }; } });

  add('비약을 마시면 영웅이 돼요', { c: '#F0D3DF', n: 3, f: X => { const E = [['064697', '술사의 비약', '주는 피해량 +80%', '#7B3FA0'], ['064710', '늑대인간의 비약', '방어력 +50% · 최대 HP +45%', '#8A4B2A'], ['064703', '사제의 비약', '회복 +25% · 피해량 +20%', '#2A5CAA']];
    return hh('비약을 마시면 영웅이 돼요') + cards(X, E.map(e => [`<div class="fg">${ic(e[0], 'xl')}</div>`, e[1], e[2]]), { b: 0, c: 'c3' }) + say(X, ['<b>비약</b>은 옛 영웅의 기억을 이어받는 약이에요.', '한 번 마시면 풀릴 때까지 <b>계속</b> 이어져요.', '비약은 한 번에 <b>하나</b>만! 다른 비약과 같이 못 써요.']); } });

  add('처음엔 이 네 가지가 든든해요', { c: MINT, n: 4, f: X => hh('처음엔 이 네 가지가 든든해요') + cards(X, [['064684', '로스트 케알가', '나와 주위 파티원 회복'], ['064696', '저항군용 포션', '40초 동안 천천히 회복'], ['064692', '저항군용 리레이저', '70% 확률로 자동 부활'], ['064691', '저항군용 피닉스 깃털', '쓰러진 사람을 일으켜요']].map(q => [`<div class="fg">${ic(q[0], 'xl')}</div>`, q[1], q[2]]), { c: 'c4 sm' }) + say(X, ['회복 직업이 아니어도 <b>스스로</b> 회복할 수 있어요.', '혼자 다닐 때 특히 고마운 <b>포션</b>이에요.', '비상 교전 전에 <b>리레이저</b>를 미리 써 두면 마음이 놓여요.', '깃털 하나면 누구나 <b>부활</b>을 도울 수 있어요.']) });

  add('내 직업엔 어떤 게 좋을까요?', { c: '#2F5D73', k: 'dk', f: X => { const p = X.p, a = area(X); return hh('내 직업엔 어떤 게 좋을까요?') + `<div class="rcm" style="${p ? `left:50px;right:50px;top:${a.y0}px;bottom:40px` : 'left:100px;right:100px;top:230px;bottom:70px'}">${FACT.rec.map(r => `<div><h4 class="nw">${r[0]}</h4><ul>${r[1].map(q => `<li>${ic(q[1])}<b class="nw">${q[0]}</b></li>`).join('')}</ul></div>`).join('')}</div>`; } });

  ch = 6;
  add('교전은 두 종류예요', { c: DUSK, n: 2, f: X => { const p = X.p, a = area(X), one = (x, y, w, c, t, s, g, b) => `<div class="vs" data-b="${b}" style="left:${x}px;top:${y}px;width:${w}px;--c:${c}">${g}<b class="nw">${t}</b><span>${s}</span></div>`; const w = p ? 960 : 830, y2 = p ? a.y0 + (a.y1 - a.y0) / 2 + 10 : 210, hgt = p ? (a.y1 - a.y0) / 2 - 20 : 620;
    return hh('교전은 두 종류예요') + `<div style="--vh:${hgt}px">` + one(p ? 60 : 100, p ? a.y0 : 210, w, '#C46A14', '돌발 교전', '지도에 동그라미가 뜨면 바로 가서 싸워요', cp(X, G(-70, 0, .8, cap4()) + G(70, 0, .8, cap4()) + G(0, 14, .9, cap4({ arms: 'up' })), '-150 -230 300 260', 340), 1) + one(p ? 60 : 990, y2, w, '#B5382F', '비상 교전', '창에서 신청하고 자리를 얻어야 들어가요', cp(X, G(0, 0, 1, bird()), '-260 -230 520 270', 420), 2) + '</div>' + say(X, ['<b>돌발 교전</b>은 누구나 그냥 뛰어들면 돼요.', '<b>비상 교전</b>은 신청이 필요한 큰 싸움이에요.']); } });

  add('비상 교전은 신청이 먼저예요', { c: '#2A3350', k: 'dk', n: 3, f: X => { const p = X.p, a = area(X), w = p ? 960 : 1500, x = (X.W - w) / 2, y = p ? a.y0 + (a.y1 - a.y0) * .3 : 380; const gy = p ? a.y1 - 40 : 860;
    const g = land(X, gy - 30, '#3E4A70') + G(p ? 220 : 460, gy, 1.3, ME({ arms: 'up' }), { c: 'hop' }) + `<g data-b="2">${G(p ? 480 : 760, gy, 1.2, pal(1))}${p ? '' : G(950, gy, 1.2, pal(4))}</g><g data-b="3">${G(p ? 830 : 1440, gy, p ? .9 : 1.3, bird())}</g>`;
    return svg(X, g) + hh('비상 교전은 신청이 먼저예요') + `<div class="tl3" style="left:${x}px;top:${y}px;width:${w}px"><div style="flex:1;--c:#F2A93B" data-b="1"><b class="nw">모집 1분</b></div><div style="flex:2;--c:#6C9BEF" data-b="2"><b class="nw">준비 2분</b></div><div style="flex:${p ? 1.2 : 1.6};--c:#D1431C" data-b="3"><b class="nw">시작!</b></div></div>` + say(X, ['모집은 <b>1분</b>! 화면에 뜬 창에서 <b>참가 신청</b>을 눌러요.', '뽑히면 <b>2분</b> 안에 준비해요. 파티는 파티장이 신청해요.', '안에서는 <b>쓰러지지 않는 것</b>이 가장 중요해요.']); } });

  add('자리가 모자라면 추첨이에요', { c: YEL, n: 3, f: X => hh('자리가 모자라면 추첨이에요') + cards(X, [[cp(X, G(-70, 0, .9, ME({ arms: 'up' })) + G(60, 0, .9, pal(2, { arms: 'up' })), '-150 -220 300 240', 320), '추첨', '사람이 넘치면 뽑아요'], [cp(X, tk('#B5382F'), '-120 -160 240 180', 320), '전용 우선권', '그 비상 교전에만 써요'], [cp(X, tk('#2A5CAA'), '-120 -160 240 180', 320), '범용 우선권', '어느 비상 교전이든 써요']]) + say(X, ['신청한 사람이 정원보다 많으면 <b>추첨</b>으로 정해요.', '<b>전용 우선권</b>이 있으면 그 교전에 먼저 들어가요.', '<b>범용 우선권</b>은 어디에나 써요. 전용 우선권이 먼저예요.']) });

  add('비상 교전은 부르는 법이 있어요', M({ t: '비상 교전은 부르는 법이 있어요', sub: '남부 참호 지대 · 동쪽', z: 'bsf', cam: [[27.8, 28.6, 10], [28, 29, 8], [28.4, 29, 8], [30, 28, 9]], items: [['IV군단 슬래셔', '여러 마리 잡으면'], ['유인 마도 병기 요격', '이 돌발 교전이 열려요'], ['비질', '끝나면 이 비상 교전이 와요'], ['가브리엘', '잘 싸우면 결투까지!']], foot: '모든 순서는 보즈야 지도에 있어요.',
    pins: [{ k: '유인', t: '유인 마도 병기 요격', n: 2, d: [-60, -120], m: [-60, -130], b: 2, c: 'o' }, { k: '비질', t: '비질', n: 3, d: [70, 110], m: [40, 120], b: 3 }, { k: '가브리엘', t: '가브리엘', n: 4, d: [60, -110], m: [-40, -110], b: 4, c: 'v' }] }));

  add('이어달리기처럼 이어지기도 해요', M({ t: '이어달리기처럼 이어지기도 해요', sub: '남부 보즈야 전선 · 서쪽', z: 'bsf', cam: [[18, 23, 12], [19, 23, 10], [16.6, 22.6, 11]], items: [['IV군단 건십', '여러 마리 잡으면'], ['화염백인대', '이 비상 교전이 열리고'], ['패트리어트', '끝나면 다음 비상 교전이 와요']], foot: 'IV군단 건십은 보즈야 구시가지 터에 있어요.',
    pins: [{ k: '화염백인대', t: '화염백인대', n: 2, d: [90, 110], m: [-50, 110], b: 2 }, { k: '패트리어트', t: '패트리어트', n: 3, d: [-40, -110], m: [40, -110], b: 3 }] }));

  add('결투는 혼자 나가는 무대예요', { c: '#4A2F5E', k: 'dk', n: 3, f: X => { const p = X.p, a = area(X), gy = p ? a.y1 - 60 : 850, cx = X.W / 2; const g = P(blob(cx, gy + 10, p ? 480 : 760, p ? 130 : 120, 24, .03), '#7A5291') + G(cx - (p ? 260 : 380), gy, p ? 1.55 : 1.7, ME() + G(62, -110, .7, sword(), { rot: 28 })) + G(cx + (p ? 230 : 380), gy, p ? 1.35 : 1.6, mech('#6B4A80', '#46305A', '#FF6B5A'), { c: 'bob' }) + (p ? '' : [0, 1, 2, 3, 4, 5].map(i => G(130 + (i < 3 ? i * 110 : 1100 + i * 120), 560 + (i % 2) * 30, .55, pal(i, { arms: 'up' }), { c: 'hop', d: i * .1 })).join(''));
    return svg(X, g) + hh('결투는 혼자 나가는 무대예요') + `<div data-b="2">${lab(cx, p ? a.y0 + 110 : 280, '앞 교전에서 안 쓰러지기', 'y big')}</div>` + say(X, ['<b>결투</b>는 단 한 사람만 싸우는 비상 교전이에요.', '바로 앞 비상 교전에서 <b>쓰러지지 않고</b> 공격을 잘 피하면 제안이 와요.', '이기면 그 상대의 <b>전과기록</b>을 꼭 받아요.']); } });

  ch = 7;
  add('만난 사람들이 책으로 남아요', { c: CRM, k: '', n: 3, f: X => { const p = X.p, a = area(X), I = [['072501', '바이샤엔 울가쉬'], ['072517', '라이언 렘 헬소스'], ['072549', '시드 갈론드'], ['072530', '세이브 더 퀸']], w = p ? 400 : 360, h = Math.round(w * 590 / 420);
    const Q = p ? (() => { const s = Math.min(1, ((a.y1 - a.y0) / 2 - 90) / (h + 60)); return [0, 1, 2, 3].map(i => [i % 2 ? 790 : 290, a.y0 + (a.y1 - a.y0) * (i > 1 ? .75 : .25), s]); })() : [0, 1, 2, 3].map(i => [270 + i * 460, 520, 1]);
    return hh('만난 사람들이 책으로 남아요') + Q.map((q, i) => `<figure class="ptr2 at" style="left:${q[0]}px;top:${q[1]}px;width:${Math.round(w * q[2])}px;transform:translate(-50%,-50%) rotate(${[-2, 1.4, -1, 2][i]}deg)"><img src="${src(I[i][0])}" alt="" draggable="false" style="height:${Math.round(h * q[2])}px"><figcaption class="nw">${I[i][1]}</figcaption></figure>`).join('') + say(X, ['<b>전과기록장</b>에는 이곳에서 만난 사람들의 이야기가 모여요.', '모두 <b>50장</b>이에요. 남부 20장, 군힐드 사원 10장, 자트노르 20장!', '같은 기록이 겹치면 <b>정보장교</b>가 다른 것으로 바꿔 줘요.']); } });

  add('기록은 세 가지 길로 모아요', { c: '#E9D9B4', n: 3, f: X => hh('기록은 세 가지 길로 모아요') + cards(X, [[`<div class="fg">${ic('072588', 'xl')}</div>`, '교전', '마치면 가끔 나와요'], [`<div class="fg">${ic('072569', 'xl')}</div>`, '결투', '이기면 꼭 나와요'], [`<div class="fg">${ic('072579', 'xl')}</div>`, '이야기 · 큰 전투', '퀘스트 보상 · 전투 속 상자']]) + say(X, ['사람마다 정해진 <b>돌발 · 비상 교전</b>이 있어요.', '<b>결투</b> 상대의 기록은 이기기만 하면 돼요.', '누가 어디서 나오는지는 <b>보즈야 화면</b>에 모두 적어 두었어요.']) });

  ch = 8;
  add('두 번째 전장, 자트노르 고원', M({ t: '두 번째 전장, 자트노르 고원', sub: '강고스', z: 'gangos', cam: [[6.0, 5.6, 3.6], [6.4, 5.7, 2.4], [5.7, 5.4, 2.4]], items: [['랭크 15', '「또 하나의 미래」도 끝내요'], ['마르샤크', '「새로운 전장」 받기'], ['셰로슈', '이제 자트노르로 가요']], foot: '군힐드 사원 이야기 「갓 세이브 더 퀸」까지 끝내 두어야 해요.',
    pins: [{ k: '마르샤크', t: '마르샤크', n: 2, d: [150, 90], m: [-30, 110], b: 2 }, { k: '셰로슈', t: '셰로슈', n: 3, d: [-150, -100], m: [-60, -110], b: 3 }] }));

  add('고원은 세 층으로 올라가요', M({ t: '고원은 세 층으로 올라가요', sub: '자트노르 고원', z: 'zad', cam: [[25, 34, 21], [16, 30, 26], [17, 23.2, 34]], items: [['고원 남쪽 대지', '랭크 15 · 처음 내리는 곳'], ['고원 서쪽 대지', '랭크 18 · 퀘스트로 열려요'], ['고원 북쪽 대지', '랭크 22 · 퀘스트로 열려요']], foot: '랭크가 되면 드미타르에게 말을 걸어요.',
    pins: [{ k: '남쪽대지', t: '고원 남쪽 대지', n: 1, d: [0, 0], b: 1, c: 'nd' }, { k: '서쪽대지', t: '고원 서쪽 대지', n: 2, d: [20, 0], m: [70, 0], b: 2, c: 'nd' }, { k: '북쪽대지', t: '고원 북쪽 대지', n: 3, d: [0, 0], b: 3, c: 'nd' }] }));

  add('고원에도 거점이 네 곳', M({ t: '고원에도 거점이 네 곳', sub: '자트노르 고원', z: 'zad', cam: [[30, 34, 15], [20, 34, 22], [14, 26, 28], [20.5, 25, 39]], items: [['바르데니스 전초지', '동남쪽 · 처음 내리는 곳'], ['스피타크 진지', '서쪽 대지 입구'], ['이제반 진지', '북쪽 대지 서쪽'], ['아르마비르 진지', '북쪽 대지 동쪽']],
    pins: [{ k: '바르데니스', t: '바르데니스', n: 1, d: [-60, -100], m: [-100, -90], b: 1 }, { k: '스피타크', t: '스피타크', n: 2, d: [60, -90], m: [60, -90], b: 2 }, { k: '이제반', t: '이제반', n: 3, d: [70, 80], m: [110, 80], b: 3 }, { k: '아르마비르', t: '아르마비르', n: 4, d: [80, 90], m: [40, 90], b: 4 }] }));

  add('다 키운 뒤엔 훈장을 달아요', { c: '#C9D9EE', n: 4, f: X => hh('다 키운 뒤엔 훈장을 달아요') + cards(X, [[cp(X, medal('#6FA0D8', '#2A5CAA'), '-70 -170 140 190', 230), '수비 혜성 훈장', '한 단계마다 최대 HP +5%'], [cp(X, medal('#E8735A', '#B5382F'), '-70 -170 140 190', 230), '용맹 혜성 훈장', '한 단계마다 피해량 +3%'], [cp(X, medal('#7FC79A', '#2F7F4F'), '-70 -170 140 190', 230), '구명 혜성 훈장', '한 단계마다 회복 효과 +10%']], { b: 0 }) + say(X, ['마지막 이야기까지 끝내면 <b>저항군 의정관</b>이 훈장을 줘요.', '전과 <b>2,000만</b>을 내면 <b>전과 인증서</b> 세 장을 받아요.', '인증서로 훈장을 올려요. 훈장마다 <b>10단계</b>까지예요.', '훈장은 <b>보즈야 안</b>과 <b>군힐드 사원</b>에서만 힘을 내요.']) });

  ch = 9;
  add('큰 전투는 네 곳이에요', { c: '#3A3560', k: 'dk', n: 4, f: X => { const p = X.p, F = [fort('#8A8FA8', '#666B85'), G(0, 0, 1, door('#7A6BB0', '#E8DFFF')), G(0, 0, 1, door('#B5382F', '#FFE27A')), G(0, 0, .72, ship('#8A8FA8', '#666B85'))], V = ['-260 -400 520 420', '-90 -210 180 220', '-90 -210 180 220', '-260 -160 520 220'];
    return hh('큰 전투는 네 곳이에요') + `<div class="cds c4 rd4">${FACT.raids.map((r, i) => `<div class="cd"${B(i ? i + 1 : 0)}><div class="fg">${pic(F[i], V[i], p ? [200, 130, 130, 220][i] : [310, 200, 200, 340][i])}</div><div class="tx"><p class="t1">${r[0]}</p><p class="t2 nw">${r[1]}</p><p class="t2 nw"><b>${r[2]}</b></p></div></div>`).join('')}</div>` + say(X, ['남부의 마지막 목표, <b>공성전</b>이에요.', '공성전 다음 이야기에서 <b>군힐드 사원</b>이 열려요.', '사원에는 더 어려운 <b>영웅</b>도 있어요. 사람을 먼저 모아야 해요.', '마지막은 하늘을 나는 <b>기함 달리아다</b>예요!']); } });

  add('공성전은 이렇게 들어가요', M({ t: '공성전은 이렇게 들어가요', sub: '카스트룸 라쿠스리토레 공성전', z: 'bsf', cam: [[15.5, 26, 14], [17, 16, 16], [17, 13, 15], [17, 11.5, 13]], items: [['바이샤엔', '랭크 10에 퀘스트를 받아요'], ['교전 끝내기', '끝낼수록 모집이 빨리 와요'], ['신청하기', '보즈야 임무 찾기 · 최대 48명'], ['준비하기', '로스트 기술 두 개와 휴대함']], foot: '정원보다 많으면 추첨이에요.',
    pins: [{ k: '바이샤엔', t: '바이샤엔', n: 1, d: [130, -90], m: [110, -100], b: '1-1' }, { k: '요새', t: '카스트룸 라쿠스리토레', d: [60, 90], m: [20, 100], b: 2, c: 'v' }] }));

  add('군힐드 사원은 강고스에서 가요', { c: '#5B4A8A', k: 'dk', n: 4, f: X => { const p = X.p, a = area(X), gy = p ? a.y1 - 60 : 830, cx = X.W / 2; let g = land(X, gy - 40, '#46386E'); for (let i = 0; i < 4; i++) { const x = p ? 150 + i * 260 : 330 + i * 420; g += P([[x - 40, gy - 30], [x + 40, gy - 30], [x + 32, gy - (p ? 620 : 420)], [x - 32, gy - (p ? 620 : 420)]], '#8C7CC0') + P([[x - 58, gy - (p ? 610 : 410)], [x + 58, gy - (p ? 610 : 410)], [x + 50, gy - (p ? 660 : 460)], [x - 50, gy - (p ? 660 : 460)]], '#A99BD6', 0); }
    g += G(cx - (p ? 260 : 400), gy + 10, 1.3, ME()) + G(cx - (p ? 80 : 220), gy + 10, 1.2, pal(0)) + G(cx + (p ? 90 : -30), gy + 10, 1.2, pal(3)) + `<g data-b="3">${G(cx + (p ? 330 : 380), gy + 10, 1.2, `<g class="glow"><ellipse cx="0" cy="-8" rx="90" ry="26" fill="#FF6B5A" opacity=".75"/></g>` + line('M-30 -60L30 -4M30 -60L-30 -4', '#FFD6CC', 12))}</g>`;
    return svg(X, g) + hh('군힐드 사원은 강고스에서 가요') + `<div data-b="2">${lab(cx, p ? a.y0 + 40 : 262, '최대 24명 · 아이템 레벨 430', 'y')}</div><div data-b="3">${lab(cx + (p ? 350 : 380), gy - (p ? 290 : 170), '안 보이는 함정', 'r')}</div>` + say(X, ['강고스의 <b>셰로슈</b>에게 말을 걸면 돼요.', '<b>24명</b>까지 함께 들어가고, 장비는 똑같이 맞춰져요.', '바닥에 <b>안 보이는 함정</b>이 있어요. 로스트 기술로 찾아낼 수 있어요.', '들어간 뒤에는 <b>직업을 못 바꿔요</b>. 미리 정해요!']); } });

  add('마지막 싸움, 기함 달리아다', M({ t: '마지막 싸움, 기함 달리아다', sub: '자트노르 고원', z: 'zad', cam: [[31, 30, 17], [27, 14, 24], [26.6, 9, 16]], items: [['바이샤엔', '랭크 25에 퀘스트를 받아요'], ['기함 달리아다', '신청은 공성전과 같아요'], ['보상', '샤드 「영웅 · 천계 · 전략」']], foot: '랭크 25는 레지스탕스 랭크의 끝이에요.',
    pins: [{ k: '바이샤엔2', t: '바이샤엔', n: 1, d: [-130, -90], m: [-130, -90], b: '1-1' }, { k: '달리아다', t: '기함 달리아다', n: 2, d: [0, 90], b: 2, c: 'v' }] }));

  ch = 10;
  add('무기는 여섯 단계로 자라요', { c: '#1F6E62', k: 'dk', n: 6, f: X => { const p = X.p, a = area(X), I = ['031593', '031593', '031593', '031204', '031204', '031208'];
    return hh('무기는 여섯 단계로 자라요') + `<div class="st6" style="${p ? `left:50px;right:50px;top:${a.y0}px;bottom:360px` : 'left:100px;right:100px;top:250px;bottom:270px'}">${FACT.stage.map((s, i) => `<div data-b="${i ? i + 1 : ''}"${i ? '' : ' class="on"'}><i>${i + 1}</i>${ic(I[i], 'xl')}<b class="nw">${s[0]}</b><small class="nw">아이템 레벨 ${s[1]}</small></div>`).join('')}</div>` + say(X, ['보즈야 이야기를 하면 <b>첫 무기</b>를 공짜로 받아요.', '<b>기억 덩어리</b> 세 종류를 20개씩 모아요.', '<b>용맹한 기억 덩어리</b> 6개를 모아요.', '<b>씁쓸한 기억 덩어리</b> 15개로 모습이 바뀌어요.', '<b>버려진 유물</b> 15개로 능력치를 골라요. 처음 한 번은 준비 퀘스트가 있어요.', '<b>빛나는 격정 덩어리</b> 15개로 완성이에요!']); } });

  add('재료는 보즈야 안에서도 모여요', { c: MINT, n: 3, f: X => hh('재료는 보즈야 안에서도 모여요') + cards(X, [[`<div class="fg">${ic('020020', 'xl')}</div>`, '공성전', '씁쓸한 기억 덩어리 5개'], [`<div class="fg">${ic('026597', 'xl')}</div>`, '군힐드 사원', '버려진 유물 3개'], [`<div class="fg">${ic('020027', 'xl')}</div>`, '기함 달리아다', '빛나는 격정 덩어리 3개']]) + say(X, ['<b>공성전</b> 세 번이면 4단계 재료가 모여요.', '<b>군힐드 사원</b> 다섯 번이면 5단계 재료가 모여요.', '<b>기함 달리아다</b> 다섯 번이면 마지막 무기가 완성돼요!']) });

  add('전부 여기서만 모으지 않아도 돼요', { c: SKY, f: X => { const p = X.p, a = area(X), L = [['기억 덩어리 세 종류', '창천 지역 돌발 임무를 금메달로 끝내기'], ['용맹한 기억 덩어리', '60레벨 던전 · 무작위 임무(레벨링)'], ['씁쓸한 기억 덩어리', '크리스탈 타워 연합 레이드'], ['버려진 유물', '망자의 궁전'], ['빛나는 격정 덩어리', '천궁탑 · 군힐드 사원']], I = ['020038', '020041', '020020', '026597', '020027'];
    return svg(X, land(X, p ? X.H - 150 : 960, GRN)) + hh('전부 여기서만 모으지 않아도 돼요') + `<div class="alt5" style="${p ? `left:60px;right:60px;top:${a.y0}px;bottom:230px` : 'left:100px;right:100px;top:210px;bottom:190px'}">${L.map((q, i) => `<div>${ic(I[i])}<b class="nw">${q[0]}</b><span class="nw">${q[1]}</span></div>`).join('')}</div><div class="at" style="left:${X.W / 2}px;bottom:${p ? 60 : 44}px;transform:translate(-50%,0)"><button type="button" class="bt k" data-quest>유물 무기 단계 모두 보기</button></div>`; } });

  ch = 11;
  add('첫날 할 일, 하나씩 눌러 봐요', { c: SAND, f: X => { const p = X.p, a = area(X), L = ['강고스 셰로슈에게 말 걸기', '정보장교에게 전과기록장 받기', '드미타르 퀘스트 두 개 끝내기', '등급 Ⅰ 마물 잡아 보기', '돌발 교전에 뛰어들기', '비상 교전 신청해 보기', '감정원에게 샤드 맡기기', '사령부 장교에게 랭크 올리기'];
    return hh('첫날 할 일, 하나씩 눌러 봐요') + `<div class="nb play nb8" style="${p ? `left:60px;right:60px;top:${a.y0 - 30}px;bottom:50px` : 'left:100px;right:100px;top:210px;bottom:60px'}">${L.map((t, i) => `<div><b class="nw">${i + 1}. ${t}</b><button type="button" class="nw">할래요</button></div>`).join('')}</div>`; },
    on: g => { g.addEventListener('click', e => { const b = e.target.closest('.nb button'); if (b) { b.classList.toggle('on'); b.textContent = b.classList.contains('on') ? '했어요!' : '할래요'; } }); } });

  add('이제 저항군의 한 사람이에요', { c: DUSK, f: X => { const p = X.p, H = X.H, y0 = p ? H * .46 : 560; let g = G(p ? 820 : 1560, p ? H * .36 : 330, 1.4, sun()) + land(X, y0, '#D99A62', 30) + G(p ? 760 : 1380, y0 + 30, p ? .85 : 1, fort('#8A6A62', '#6E514D')) + land(X, y0 + (p ? 160 : 130), FLD, 20); const gy = p ? H - 180 : 930;
    g += G(p ? 250 : 260, gy - (p ? 330 : 60), 1.5, tent('#2F7F6F', '#1C5248')) + G(p ? 800 : 1680, gy - (p ? 320 : 40), 1.3, flag('#2F7F6F', 280)); const n = p ? 5 : 8; for (let i = 0; i < n; i++) g += G(p ? 170 + i * 185 : 480 + i * 150, gy + (i % 2) * 40, p ? 1.2 : 1.25, i === (p ? 2 : 3) ? ME({ arms: 'up' }) : pal(i, i % 2 ? { arms: 'up' } : {}), { c: 'hop', d: i * .1 });
    return svg(X, g) + `<div class="ctt"><h2>이제 저항군의<br>한 사람이에요!</h2><p>천천히, 다 같이 가면 돼요</p></div>`; } });

  /* ---------- 장마다 쓰는 모양 ---------- */
  const SCSS = `
.jbd .ctt{position:absolute;left:100px;top:96px;z-index:3}.jbd .ctt h2{margin:0;font-size:138px;line-height:1.2;font-weight:800;letter-spacing:-.055em}.jbd .ctt p{margin:26px 0 0;font-size:46px;font-weight:500}.jbd .p .ctt{left:64px;top:120px;right:40px}.jbd .p .ctt h2{font-size:132px}.jbd .p .ctt p{font-size:52px}
.jbd .stn{all:unset;cursor:pointer;position:absolute;display:flex;flex-direction:column;align-items:center;gap:6px;box-sizing:border-box;transform:translate(-50%,-50%);z-index:2;transition:transform .2s}.jbd .stn:hover{transform:translate(-50%,-50%) translateY(-8px)}.jbd .stn i{position:absolute;left:0;right:0;top:0;height:170px;display:flex;align-items:center;justify-content:center;font-size:76px;font-weight:800;color:#fff;line-height:1}.jbd .stn.w i{height:130px;font-size:58px}.jbd .stn b{font-size:36px;line-height:1.4}.jbd .stn.w b{color:#fff}.jbd .p .stn b{font-size:40px}.jbd .sea{position:absolute;left:100px;margin:0;color:#fff;z-index:2;font-weight:800}.jbd .p .sea{left:60px}
.jbd .hb{position:absolute;display:flex;gap:10px;height:92px;z-index:3;flex-wrap:nowrap}.jbd .hb i{flex:1;background:#fff;box-shadow:0 5px 12px #0b1b2b38;position:relative;overflow:hidden}.jbd .hb i::after{content:"";position:absolute;inset:0;background:#F6C945;transform-origin:0 50%}.jbd .cur .hb.on i::after{animation:bdFill .7s linear both}.jbd .cur .hb.on i:nth-child(2)::after{animation-delay:.7s}.jbd .cur .hb.on i:nth-child(3)::after{animation-delay:1.4s}@keyframes bdFill{from{transform:scaleX(0)}to{transform:none}}.jbd .hb b{position:absolute;top:0;height:92px;line-height:92px;width:33.33%;text-align:center;font-size:46px;padding-top:var(--pt)}.jbd .hb b:nth-of-type(2){left:33.33%}.jbd .hb b:nth-of-type(3){left:66.66%}
.jbd .z4{position:absolute;overflow:hidden;border-right:6px solid #111418;z-index:1}.jbd .z4 img{position:absolute;left:0;top:0;width:100%;height:calc(100% - 270px);object-fit:cover}.jbd .z4>div{position:absolute;left:0;right:0;bottom:0;height:270px;background:var(--c);color:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 36px;gap:4px}.jbd .z4 b{font-size:64px;line-height:1.25;letter-spacing:-.04em}.jbd .z4 span{font-size:38px;line-height:1.35}.jbd .z4 em{font-size:38px;line-height:1.35;font-weight:800}
.jbd .p .z4{border-right:0;border-bottom:6px solid #111418}.jbd .p .z4 img{width:46%;height:100%}.jbd .p .z4>div{left:46%;height:100%}
.jbd .b2{font-size:72px}.jbd .at p{margin:0}
.jbd .nb{position:absolute;background:#FBF3E2;box-shadow:0 12px 30px #0b1b2b40;padding:26px 56px;display:flex;flex-direction:column;gap:14px;z-index:2;border-left:26px solid #8A4B2A}.jbd .nb h4{margin:0;font-size:46px;line-height:1.3;color:#8A4B2A}.jbd .nb>div{flex:1;display:flex;align-items:center;gap:26px;min-height:0;border-bottom:3px dashed #8A4B2A40}.jbd .nb>div b{flex:1;font-size:46px;line-height:1.3}.jbd .nb button{all:unset;cursor:pointer;position:relative;box-sizing:border-box;width:236px;height:74px;line-height:74px;border:4px solid #8A4B2A;border-radius:10px;text-align:center;font-size:40px;font-weight:800;padding-top:calc(var(--pt) - 3px);line-height:66px}.jbd .nb button:hover{background:#F6E3C5}.jbd .nb button.on{background:#2F7F4F;border-color:#2F7F4F;color:#fff}.jbd .nbn{margin:0;font-size:36px!important}.jbd .p .nb{padding:30px 34px}.jbd .p .nb>div{gap:16px}.jbd .p .nb>div b{font-size:42px}.jbd .p .nb button{width:210px;height:92px;line-height:84px}.jbd .p .nbn{font-size:38px!important}
.jbd .hq{font-size:84px}.jbd .hq.rd{color:#5A1206}.jbd .hq.gn{color:#0F4A2C}.jbd .tip{background:#fff;display:flex;align-items:center;gap:24px;padding:18px 40px 18px 22px;box-shadow:0 8px 20px #0b1b2b44;z-index:4;width:max-content}.jbd .tip p{margin:0;font-size:44px;font-weight:500}.jbd .tip .ic{width:100px;height:100px;flex:none}.jbd .p .tip{width:980px;text-align:left}.jbd .p .tip p{font-size:42px;line-height:1.35}
.jbd .z2 b{font-size:72px}.jbd .at p{margin:0}.jbd .ic.xl{width:210px;height:210px}.jbd .p .ic.xl{width:170px;height:170px}.jbd .cds p{margin:0}.jbd .p .cd{min-height:0}
.jbd .c4{gap:26px}.jbd .sg:not(.p) .c4 .cd{padding:24px 14px}.jbd .sg:not(.p) .c4 .t1{font-size:46px}.jbd .sg:not(.p) .c4 .t2{font-size:35px}.jbd .sg:not(.p) .c4.sm .t1{font-size:40px;letter-spacing:-.045em}.jbd .p .sm .t1{font-size:46px}.jbd .sg:not(.p) .c3 .t2{white-space:nowrap}.jbd .sg:not(.p) .cds.rd4 .cd .tx{min-height:240px;display:flex;flex-direction:column;justify-content:center}.jbd .rd4 b{color:#5B3F8C}.jbd .p .rd4 .t1 br{display:none}.jbd .p .rd4 .t1{font-size:44px}.jbd .p .rd4 .pc{flex:none}
.jbd .fg{flex:none;display:flex;align-items:center;justify-content:center;height:290px}.jbd .fg .pc{max-height:100%}.jbd .p .fg{width:230px;height:200px}.jbd .sg:not(.p) .cds .cd .tx{min-height:0}.jbd .z4:last-of-type img{object-position:50% 100%}
.jbd .qst{position:absolute;display:flex;flex-direction:column;gap:20px;z-index:2}.jbd .qst>div{flex:1;min-height:0;display:flex;align-items:center;gap:30px;background:#fff;box-shadow:0 6px 14px #0b1b2b2b;padding:0 40px 0 30px}.jbd .qst i{flex:none;width:76px;height:76px;line-height:76px;border-radius:50%;background:#D1431C;color:#fff;font-size:44px;font-weight:800;display:flex;align-items:center;justify-content:center}.jbd .qst b{font-size:50px;line-height:1.3;letter-spacing:-.03em}.jbd .qst span{margin-left:auto;font-size:36px;line-height:1.3;color:#5a4a20}.jbd .p .qst>div{flex-wrap:wrap;align-content:center;gap:2px 26px;padding:0 30px;max-height:230px}.jbd .p .qst b{font-size:52px}.jbd .p .qst span{margin-left:102px;width:100%;font-size:40px}
.jbd .rkb{display:inline-flex;align-items:center;justify-content:center;min-width:92px;height:92px;line-height:92px;box-sizing:border-box;border-radius:20px;background:var(--c);color:#fff;font-size:54px;font-weight:800;box-shadow:0 6px 14px #0b1b2b33}
.jbd .tip{background:#fff;display:flex;align-items:center;gap:24px;padding:18px 40px;box-shadow:0 8px 20px #0b1b2b44;z-index:4;width:max-content}.jbd .tip p{margin:0;font-size:44px;line-height:1.4;font-weight:500}.jbd .p .tip{width:960px;text-align:center;justify-content:center}.jbd .p .tip p{font-size:42px;line-height:1.35}
.jbd .pin.nd>i,.jbd .pin.nd .pl{display:none}.jbd .pin.nd .pt{background:#111418e6;color:#fff;border-color:#fff;height:70px;line-height:64px;font-size:40px}.jbd .pin.v>i,.jbd .pin.v .pt em{background:#6D3FC4}.jbd .pin.v.on>i::after{border-color:#6D3FC4}.jbd .pin.o>i,.jbd .pin.o .pt em{background:#D9822B}.jbd .pin.o.on>i::after{border-color:#D9822B}
.jbd .rk25{position:absolute;display:grid;grid-template-columns:repeat(5,1fr);grid-auto-rows:1fr;gap:16px;z-index:2}.jbd .rk25 button{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;justify-content:center;border-radius:16px;background:#ffffff1f;color:#dbe7ff;font-size:54px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;border:6px solid transparent;transition:background .15s}.jbd .rk25 .dn{background:#ffffff3d}.jbd .rk25 .op{border-color:#FFE27A}.jbd .rk25 button:hover{background:#ffffff52}.jbd .rk25 .on{background:#FFE27A;color:#17324D}
.jbd .rkp{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#ffffff17;border-radius:24px;text-align:center;padding:0 30px}.jbd .rkp p{margin:0}.jbd .rk1{font-size:64px!important;font-weight:800!important}.jbd .rk2{font-size:132px!important;color:#FFE27A;font-variant-numeric:tabular-nums}.jbd .rk4{min-height:150px;display:flex;align-items:center;font-size:50px!important}.jbd .p .rk2{font-size:110px!important}
.jbd .sl2{position:absolute;z-index:2;text-align:center}.jbd .sl2 h4{margin:0 0 26px;font-size:50px;line-height:1.3}.jbd .sl2>div{display:flex;justify-content:center;gap:44px}.jbd .sl2>div span{width:280px;height:280px;border:9px dashed #ffffff99;border-radius:36px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;transition:background .2s}.jbd .sl2 .f{border-style:solid;border-color:#FFE27A;background:#ffffff24;cursor:pointer}.jbd .sl2 p{margin:24px 0 0}.jbd .p .sl2>div span{width:240px;height:240px}
.jbd .pk8{position:absolute;z-index:2;display:grid;grid-template-columns:1fr 1fr;gap:24px}.jbd .pk8 button{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;gap:22px;height:142px;padding:0 24px;border-radius:20px;background:#ffffff1f;border:6px solid transparent;transition:background .15s}.jbd .pk8 button:hover{background:#ffffff38}.jbd .pk8 .on{border-color:#FFE27A;background:#ffffff38}.jbd .pk8 b{font-size:40px;letter-spacing:-.04em;line-height:1.3}.jbd .p .pk8{gap:20px}.jbd .p .pk8 button{height:var(--bh);padding:0 16px;gap:16px}.jbd .p .pk8 b{font-size:42px}
.jbd .slt{position:absolute;z-index:2;background:#fff;color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:0 40px}.jbd .slt b{font-size:58px;line-height:1.3}.jbd .slt span{font-size:44px;line-height:1.35}
.jbd .rcm{position:absolute;z-index:2;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-auto-rows:1fr;gap:28px}.jbd .rcm>div{background:#ffffff1a;border-radius:22px;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:0 50px}.jbd .rcm h4{margin:0;font-size:54px;line-height:1.3;color:#FFE27A}.jbd .rcm ul{margin:0;padding:0;list-style:none;display:flex;gap:44px}.jbd .rcm li{display:flex;align-items:center;gap:20px}.jbd .rcm li b{font-size:42px;letter-spacing:-.03em}.jbd .p .rcm{grid-template-columns:1fr;gap:20px}.jbd .p .rcm ul{gap:26px}.jbd .p .rcm li{gap:14px}.jbd .p .rcm>div{padding:0 36px;gap:14px}.jbd .p .rcm li b{font-size:41px;letter-spacing:-.045em}
.jbd .vs{position:absolute;z-index:2;height:var(--vh);background:#fff;box-shadow:0 8px 20px #0b1b2b33;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;border-top:18px solid var(--c);padding:0 30px;text-align:center}.jbd .vs b{font-size:72px;line-height:1.25;color:var(--c)}.jbd .vs span{font-size:42px;line-height:1.4}.jbd .p .vs{gap:8px}
.jbd .tl3{position:absolute;display:flex;gap:12px;height:150px;z-index:2}.jbd .tl3 div{background:var(--c);display:flex;align-items:center;justify-content:center;color:#111a33;border-radius:16px;min-width:0}.jbd .tl3 b{font-size:58px;line-height:150px;padding-top:2px}.jbd .tl3 div:last-child{color:#fff}.jbd .p .tl3 b{font-size:50px}
.jbd .ptr2{margin:0;background:#fff;padding:18px 18px 0;box-sizing:content-box;box-shadow:0 12px 26px #0b1b2b40}.jbd .ptr2 img{display:block;width:100%;object-fit:cover}.jbd .ptr2 figcaption{height:84px;line-height:84px;font-size:40px;font-weight:800;letter-spacing:-.04em;text-align:center;padding-top:var(--pt)}
.jbd .st6{position:absolute;z-index:2;display:grid;grid-template-columns:repeat(6,1fr);gap:22px}.jbd .st6>div{position:relative;background:#ffffff1c;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}.jbd .st6 i{width:70px;height:70px;line-height:70px;border-radius:50%;background:#FFE27A;color:#17324D;font-size:40px;font-weight:800;display:flex;align-items:center;justify-content:center}.jbd .st6 .ic.xl{width:180px;height:180px}.jbd .st6 b{font-size:44px;letter-spacing:-.04em;line-height:1.3}.jbd .st6 small{font-size:34px;line-height:1.3;opacity:.9}.jbd .p .st6{grid-template-columns:1fr 1fr;grid-auto-rows:1fr}.jbd .p .st6 .ic.xl{width:130px;height:130px}.jbd .p .st6>div{gap:6px}.jbd .p .st6 i{position:absolute;left:18px;top:18px;width:62px;height:62px;line-height:62px;font-size:36px}.jbd .p .st6 small{font-size:38px}
.jbd .alt5{position:absolute;z-index:2;display:flex;flex-direction:column;gap:18px}.jbd .alt5>div{flex:1;min-height:0;display:flex;align-items:center;gap:30px;background:#fff;box-shadow:0 6px 14px #0b1b2b26;padding:0 44px 0 30px}.jbd .alt5 b{font-size:48px;letter-spacing:-.03em}.jbd .alt5 span{margin-left:auto;font-size:42px;color:#24704A;font-weight:800;letter-spacing:-.03em}.jbd .p .alt5>div{flex-wrap:wrap;align-content:center;gap:0 24px;padding:0 24px}.jbd .p .alt5 span{width:100%;margin-left:120px;font-size:40px}.jbd .p .alt5 b{font-size:50px}
.jbd .nb8{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:0 60px}.jbd .p .nb8{grid-template-columns:1fr}.jbd .p .nb8 b{font-size:40px;letter-spacing:-.04em}.jbd .sg:not(.p) .nb8>div b{font-size:42px;letter-spacing:-.035em}.jbd .nb8>div:last-child{border-bottom:0}.jbd .sg:not(.p) .nb8>div:nth-last-child(2){border-bottom:0}
`;

  /* ---------- 틀: 위 막대 · 무대 · 목차 · 아래 막대 ---------- */
  function open(o) {
    if (ov) return; O = o || {}; BASE = O.base || './';
    const N = SL.length, back = document.activeElement;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = -1, st = 1, X = null, dead = false; const hooks = {}, T = new Set();
    const fst = CH.map((c, i) => SL.findIndex(s => s.ch === i)), len = CH.map((c, i) => SL.filter(s => s.ch === i).length);
    ov = document.createElement('div'); ov.className = 'jlec jbd'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '보즈야 입문 강의'); ov.tabIndex = -1;
    const nm = i => (i > 0 && i < 11 ? i + '. ' : '') + CH[i].n;
    ov.innerHTML = `<style>${CSS()}</style><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="bdg" width="512" height="512" patternUnits="userSpaceOnUse"><image href="${src('grain')}" width="512" height="512"/></pattern></defs></svg>
      <div class="lt"><button type="button" class="lb ltoc" aria-label="목차">☰</button><b class="nw">⚔️ 보즈야 첫 걸음</b><span class="lch nw"></span><span class="lpg nw"></span><button type="button" class="lb lf" title="전체 화면 (F)" aria-label="전체 화면">⛶</button><button type="button" class="lb lx2" title="닫기 (Esc)" aria-label="닫기">✕</button></div>
      <div class="lst">${SL.map((s, i) => `<section class="ls ${s.k || ''}" data-i="${i}" style="background:${s.c}" aria-hidden="true" aria-label="${i + 1}장 ${esc(s.t)}"><div class="sg"></div></section>`).join('')}
        <div class="edge" aria-hidden="true"><span>목차</span></div>
        <nav class="toc" aria-label="목차">${CH.map((c, i) => `<h3 style="--a:${c.a}">${nm(i)}</h3>` + SL.map((s, k) => s.ch === i ? `<button type="button" data-go="${k}"><i>${k + 1}</i><span>${esc(s.t)}</span></button>` : '').join('')).join('')}</nav></div>
      <div class="lnv"><button type="button" class="lbn lp">‹ 이전</button><div class="seg" role="group" aria-label="부 고르기">${CH.map((c, i) => `<button type="button" data-go="${fst[i]}" style="flex-grow:${len[i]};--a:${c.a}" title="${nm(i)}" aria-label="${nm(i)}"><i></i></button>`).join('')}</div><span class="sdt" aria-hidden="true"></span><button type="button" class="lbn ln2 p"></button></div>`;
    document.body.appendChild(ov);
    const $ = q => ov.querySelector(q), lst = $('.lst'), SE = [...ov.querySelectorAll('.ls')], SG = [...ov.querySelectorAll('.seg button')], TB = [...ov.querySelectorAll('.toc button')], toc = $('.toc');

    const measure = () => { const w = lst.clientWidth, h = lst.clientHeight, p = w < h * .95, W = p ? 1080 : 1920, H = p ? Math.max(1660, Math.round(1080 * h / w)) : 1080, k = Math.min(w / W, h / H);
      return { p, W, H, k, ex: Math.max(0, Math.round((w / k - W) / 2)), ey: Math.max(0, Math.round((h / k - H) / 2)), w, h }; };
    const later = (f, ms) => { const t = setTimeout(() => { T.delete(t); if (!dead) f(); }, reduce ? Math.min(ms, 30) : ms); T.add(t); return t; };
    const clearT = () => { T.forEach(clearTimeout); T.clear(); };
    const api = { step: n => setStep(n), later, go: i => go(i), reduce };
    function paint(i) { // 가까운 장만 그림
      if (i < 0 || i >= N || SE[i]._d) return; const s = SL[i], g = SE[i].firstElementChild; sd = 977 + i * 131; SE[i]._d = 1;
      g.className = 'sg' + (X.p ? ' p' : ''); g.style.cssText = `width:${X.W}px;height:${X.H}px;left:${(X.w - X.W * X.k) / 2}px;top:${(X.h - X.H * X.k) / 2}px;transform:scale(${X.k})`;
      g.innerHTML = s.f(X); hooks[i] = s.on ? s.on(g, api, X) || {} : {}; stepIn(i, 1);
    }
    // 지도와 점을 같은 그림 순간에 함께 옮김 (CSS transition 을 따로 걸면 큰 지도와 점이 다른 때에 출발해 어긋나 보임)
    function cam(m, to) {
      const w = m.querySelector('.mw'), P = [...m.querySelectorAll('.pin')], from = m._c;
      const put = ([x, y, k]) => { m._c = [x, y, k]; w.style.transform = `translate(${x}px,${y}px) scale(${k})`; P.forEach(p => { p.style.transform = `translate(${x + p.dataset.u * 2048 * k}px,${y + p.dataset.v * 2048 * k}px)`; }); };
      cancelAnimationFrame(m._r);
      if (!from || reduce) return put(to);
      if (from.every((v, q) => Math.abs(v - to[q]) < 1e-4)) return;
      let t0 = 0; const run = t => { if (dead || !m.isConnected) return; t0 = t0 || t; const a = Math.min(1, (t - t0) / 1000), e = a < .5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2; put(a < 1 ? from.map((v, q) => v + (to[q] - v) * e) : to); if (a < 1) m._r = requestAnimationFrame(run); };
      m._r = requestAnimationFrame(run);
    }
    function stepIn(i, n) { const g = SE[i].firstElementChild;
      g.querySelectorAll('[data-b]').forEach(e => { const m = e.dataset.b.split('-'), a = +m[0], z = m.length > 1 ? +m[1] : 99; e.classList.toggle('on', n >= a && n <= z); });
      g.querySelectorAll('.it').forEach(e => e.classList.toggle('now', +e.dataset.st === n));
      g.querySelectorAll('.mbx').forEach(m => { const C = JSON.parse(m.dataset.cams); cam(m, C[Math.min(n, C.length) - 1]); });
      const h = hooks[i]; if (h && h.step) h.step(n); }
    function chrome() { const s = SL[cur], c = CH[s.ch], n = s.n || 1; ov.style.setProperty('--a', c.a); $('.lch').textContent = nm(s.ch); $('.lpg').textContent = `${cur + 1} / ${N}`;
      $('.lp').disabled = cur === 0 && st === 1; $('.ln2').textContent = cur === N - 1 && st === n ? '마치기 ✓' : '다음 →';
      $('.sdt').innerHTML = n > 1 ? Array.from({ length: n }, (x, k) => `<i class="${k < st ? 'on' : ''}"></i>`).join('') : '';
      CH.forEach((q, k) => { const f = cur < fst[k] ? 0 : cur >= fst[k] + len[k] ? 1 : (cur - fst[k] + 1) / len[k]; SG[k].firstElementChild.style.width = f * 100 + '%'; });
      TB.forEach((b, k) => { b.classList.toggle('on', k === cur); if (k === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
    function setStep(n) { const m = SL[cur].n || 1; st = Math.max(1, Math.min(m, n)); clearT(); stepIn(cur, st); chrome(); }
    function go(i, last) { i = Math.max(0, Math.min(N - 1, i)); if (i === cur) return; const old = cur; clearT(); cur = i; paint(i); st = last ? SL[i].n || 1 : 1;
      SE.forEach((e, k) => { e.style.transition = e.style.transform = ''; const c = k === i, near = k === old; e.classList.toggle('cur', c); e.classList.toggle('past', k < i); e.classList.toggle('mv', near || c); e.setAttribute('aria-hidden', c ? 'false' : 'true'); e.inert = !c; });
      stepIn(i, st); chrome(); tocOpen(false); ov.classList.add('sl');
      setTimeout(() => { if (!dead && cur === i) ov.classList.remove('sl'); if (dead || cur !== i) return; paint(i + 1); paint(i - 1); SE.forEach((e, k) => { if (Math.abs(k - i) > 2 && e._d) { e.firstElementChild.innerHTML = ''; e._d = 0; delete hooks[k]; } }); }, reduce ? 0 : 620); }
    const next = () => { if (st < (SL[cur].n || 1)) setStep(st + 1); else if (cur === N - 1) close(); else go(cur + 1); };
    const prev = () => { if (st > 1) setStep(st - 1); else if (cur > 0) go(cur - 1, true); };
    const tocOpen = v => { if (toc.classList.contains('open') === v) return; toc.classList.toggle('open', v); if (v) { const b = TB[cur]; toc.scrollTop = b.offsetTop - toc.clientHeight / 2; } };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    function close() { if (dead) return; dead = true; document.documentElement.classList.remove('jbd-on'); clearT(); document.removeEventListener('keydown', key, true); ro.disconnect(); const e = ov; ov = null; if (document.fullscreenElement === e) document.exitFullscreen().catch(() => {}); e.classList.add('bye'); setTimeout(() => e.remove(), 260); if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch (er) {} }
    function key(e) { const k = e.key, b = e.target && e.target.closest && e.target.closest('button');
      if (k === 'Escape') { if (toc.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); return tocOpen(false); } if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { if (k === ' ' && b) return; e.preventDefault(); e.stopPropagation(); next(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); e.stopPropagation(); prev(); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); }
      else if (k === 'Tab') { const A = [...ov.querySelectorAll('button')].filter(q => q.offsetParent && !q.disabled && !q.closest('[inert]') && (!q.closest('.toc') || toc.classList.contains('open'))); if (!A.length) return; const a = document.activeElement; if (e.shiftKey && (a === A[0] || a === ov)) { e.preventDefault(); A[A.length - 1].focus(); } else if (!e.shiftKey && a === A[A.length - 1]) { e.preventDefault(); A[0].focus(); } } }
    document.addEventListener('keydown', key, true);
    // 손가락으로 밀기: 마지막 단계(첫 단계)면 장이 손을 따라 움직이고, 아니면 단계가 넘어감
    let tch = null, swiped = 0;
    lst.addEventListener('touchstart', e => { if (e.touches.length > 1 || e.target.closest('.toc')) { tch = null; return; } const t = e.touches[0]; tch = { x: t.clientX, y: t.clientY, t: Date.now(), dx: 0, on: 0 }; }, { passive: true });
    lst.addEventListener('touchmove', e => { if (!tch) return; const t = e.touches[0], dx = t.clientX - tch.x, dy = t.clientY - tch.y; if (!tch.on) { if (Math.hypot(dx, dy) < 10) return; if (Math.abs(dx) < Math.abs(dy) * 1.2) { tch = null; return; } tch.on = 1; } tch.dx = dx;
      const L = dx < 0, can = L ? st >= (SL[cur].n || 1) && cur < N - 1 : st === 1 && cur > 0, k = L ? cur + 1 : cur - 1; tch.k = can ? k : null; const w = X.w + 20, d = can ? dx : dx * .12;
      [cur - 1, cur, cur + 1].forEach(q => { const s = SE[q]; if (!s) return; if (q !== cur) paint(q); s.classList.toggle('mv', q === cur || q === k); s.style.transition = 'none'; s.style.transform = `translateX(${d + (q - cur) * w}px)`; }); }, { passive: true });
    const tend = () => { if (!tch) return; const c = tch; tch = null; if (!c.on) return; swiped = Date.now(); const v = Math.abs(c.dx) / Math.max(1, Date.now() - c.t), ok = Math.abs(c.dx) > X.w * .22 || (Math.abs(c.dx) > 40 && v > .35);
      void lst.offsetWidth; [cur - 1, cur, cur + 1].forEach(q => { if (SE[q]) SE[q].style.transition = SE[q].style.transform = ''; }); if (ok) { if (c.dx < 0) { if (cur < N - 1 || st < (SL[cur].n || 1)) next(); } else prev(); } };
    lst.addEventListener('touchend', tend, { passive: true }); lst.addEventListener('touchcancel', tend, { passive: true });
    // 왼쪽 끝에 마우스를 대면 목차
    if (matchMedia('(hover:hover)').matches) { $('.edge').addEventListener('mouseenter', () => tocOpen(true)); toc.addEventListener('mouseleave', () => tocOpen(false)); }
    ov.addEventListener('click', e => { const t = e.target; if (swiped && Date.now() - swiped < 350) return;
      if (t.closest('.lx2')) return close(); if (t.closest('.lf')) return fs(); if (t.closest('.ltoc,.edge')) return tocOpen(!toc.classList.contains('open'));
      if (t.closest('.lp')) return prev(); if (t.closest('.ln2')) return next();
      const g = t.closest('[data-go]'); if (g) return go(+g.dataset.go);
      const s = t.closest('[data-st]'); if (s) return setStep(+s.dataset.st);
      if (t.closest('[data-quest]')) { close(); if (O.go) O.go(); return; }
      if (toc.classList.contains('open')) { if (!t.closest('.toc')) tocOpen(false); return; }
      if (t.closest('.lst') && !t.closest('button,.play')) next(); });
    const lay = () => { const m = measure(); if (!m.w || (X && m.w === X.w && m.h === X.h)) return; X = m; SE.forEach((e, k) => { if (e._d) { e.firstElementChild.innerHTML = ''; e._d = 0; delete hooks[k]; } }); if (cur >= 0) { clearT(); paint(cur); stepIn(cur, st); paint(cur + 1); paint(cur - 1); } };
    const ro = new ResizeObserver(lay); lay(); ro.observe(lst);
    go(Math.max(0, (o.start || 1) - 1)); setTimeout(() => { if (!dead) document.documentElement.classList.add('jbd-on'); }, 340); ov.focus({ preventScroll: true }); if (!o.nofs) try { if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); } catch (e) {}
    ov._t = { go, setStep, next, prev, close, get cur() { return cur; }, get st() { return st; }, N, n: i => SL[i].n || 1 };
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* 글자 맞춤: 알약 · 단추 · 이름표는 높이 = 줄 높이, 글자만 --pt 로 살짝 내림 (글자 크기 비례 → 배율이 바뀌어도 같은 비율) */
  const CSS = () => `/* 뒤 화면은 쉬게 함 (장 넘김이 끊기지 않게) */html.jbd-on body>*:not(.jbd){visibility:hidden!important}
.jbd{--a:#F2A93B;--ink:#17324D;--red:#D1431C;--pt:0em;position:fixed;inset:0;z-index:2147483000;background:#07080e;color:#fff;display:flex;flex-direction:column;padding:8px 12px;gap:8px;font-family:${F};font-size:16px;line-height:1.5;animation:bdIn .32s ease both;overflow:hidden;overscroll-behavior:contain;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}
.jbd.bye{animation:bdOut .26s ease both}@keyframes bdIn{from{opacity:0}to{opacity:1}}@keyframes bdOut{to{opacity:0}}
.jbd *{box-sizing:border-box}.jbd .nw{white-space:nowrap;word-break:keep-all}.jbd b{font-weight:800}.jbd i,.jbd em{font-style:normal}
.jbd button{font-family:inherit}.jbd :focus-visible{outline:3px solid var(--a);outline-offset:3px}
.jbd .lt{display:flex;align-items:center;gap:10px;min-height:34px;padding:0 4px}.jbd .lt>b{font-size:14px;color:#dfe2ef}
.jbd .lch{font-size:13px;font-weight:800;color:var(--a);margin-right:auto;overflow:hidden;text-overflow:ellipsis;min-width:0}.jbd .lpg{font-size:13px;font-weight:800;color:#c9cde0;font-variant-numeric:tabular-nums}
.jbd .lb{all:unset;cursor:pointer;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;color:#c9cde0;font-size:15px;flex:none}.jbd .lb:hover{background:#ffffff14}
.jbd .lnv{display:flex;align-items:center;gap:12px;min-height:40px}.jbd .seg{flex:1;display:flex;gap:4px;min-width:0}
.jbd .seg button{all:unset;cursor:pointer;position:relative;height:24px;flex-basis:0;min-width:6px;display:flex;align-items:center}.jbd .seg button::before{content:"";position:absolute;left:0;right:0;top:10px;height:4px;border-radius:4px;background:#ffffff1f}.jbd .seg button:hover::before{background:#ffffff4d}
.jbd .seg i{position:relative;height:4px;border-radius:4px;background:var(--a);width:0;transition:width .35s ease}
.jbd .lbn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;line-height:40px;padding:0 18px;border-radius:999px;color:#c9cde0;font-weight:800;font-size:14.5px;white-space:nowrap;flex:none}.jbd .lbn:hover{background:#ffffff10}.jbd .lbn.p{color:#0b0c14;background:var(--a);min-width:92px}.jbd .lbn.p:hover{filter:brightness(1.08)}.jbd .lbn:disabled{opacity:.3;cursor:default;background:none}
.jbd .lb:focus-visible,.jbd .lbn:focus-visible,.jbd .seg button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.jbd .sdt{display:flex;gap:5px;flex:none}.jbd .sdt i{width:8px;height:8px;border-radius:50%;background:#ffffff2e;transition:background .25s}.jbd .sdt i.on{background:var(--a)}
.jbd .lst{flex:1;min-height:0;position:relative;overflow:hidden;overflow:clip;border-radius:18px;cursor:pointer;touch-action:pan-y pinch-zoom}
/* 장 넘김: 옆에서 스르륵 밀려 들어옴 */
.jbd .ls{position:absolute;inset:0;overflow:hidden;overflow:clip;visibility:hidden;transform:translateX(calc(100% + 20px));transition:transform .6s cubic-bezier(.33,.9,.3,1),visibility 0s .6s;color:var(--ink)}
.jbd .ls.past{transform:translateX(calc(-100% - 20px))}.jbd .ls.mv{visibility:visible;transition:transform .6s cubic-bezier(.33,.9,.3,1)}.jbd .ls.cur{transform:none}.jbd .ls.mv{will-change:transform}.jbd.sl .ls *{animation-play-state:paused!important}
.jbd .sg{position:absolute;transform-origin:0 0;font-size:44px;line-height:1.4;word-break:keep-all}
@media(max-height:480px) and (orientation:landscape){.jbd{padding:3px 8px;gap:3px}.jbd .lt{min-height:26px}.jbd .lb{height:26px}.jbd .lnv{min-height:28px}.jbd .lbn{height:28px;line-height:28px;font-size:13px}}
/* 목차 */
.jbd .edge{position:absolute;left:0;top:0;bottom:0;width:26px;z-index:5;display:flex;align-items:center}.jbd .edge span{writing-mode:vertical-rl;font-size:12px;line-height:18px;font-weight:800;color:#17324D;background:#fffffff0;padding:10px 0;width:18px;border-radius:0 7px 7px 0;box-shadow:0 2px 8px #0003;letter-spacing:.1em;display:flex;align-items:center;justify-content:center}
.jbd .toc{position:absolute;left:0;top:0;bottom:0;width:340px;max-width:86%;z-index:6;background:#0e1120f7;padding:14px 10px 20px;overflow:auto;transform:translateX(-102%);visibility:hidden;transition:transform .32s cubic-bezier(.3,.9,.3,1),visibility 0s .32s;box-shadow:8px 0 30px #0008;cursor:default;scrollbar-width:thin;scrollbar-color:#ffffff33 transparent;overscroll-behavior:contain}
.jbd .toc.open{transform:none;visibility:visible;transition:transform .32s cubic-bezier(.3,.9,.3,1)}
.jbd .toc h3{margin:14px 8px 4px;font-size:13px;line-height:20px;font-weight:800;color:var(--a)}.jbd .toc h3:first-child{margin-top:2px}
.jbd .toc button{all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:7px 8px;border-radius:9px;font-size:14.5px;line-height:20px;color:#d9ddec;word-break:keep-all}.jbd .toc button i{flex:none;width:24px;text-align:right;font-size:12.5px;color:#8b90a8;font-variant-numeric:tabular-nums}.jbd .toc button:hover{background:#ffffff14}.jbd .toc button.on{background:#ffffff22;color:#fff;font-weight:800}.jbd .toc button:focus-visible{outline:2px solid #fff;outline-offset:-2px}
/* 공통 글 */
.jbd .av{position:absolute;left:0;top:0;overflow:visible}.jbd .pc{display:block;overflow:visible}
.jbd .hh{position:absolute;left:100px;top:58px;margin:0;font-size:92px;line-height:1.2;font-weight:800;letter-spacing:-.045em;color:var(--ink);z-index:3}.jbd .dk .hh{color:#fff}.jbd .dk .sg{color:#fff}
.jbd .hs{position:absolute;left:104px;top:176px;margin:0;font-size:42px;line-height:1.4;font-weight:500;color:var(--ink);z-index:3}.jbd .dk .hs{color:#dfe6ff}
.jbd .p .hh{left:60px;right:56px;top:52px;font-size:82px;text-wrap:balance}.jbd .p .hs{left:62px;right:56px;top:258px;font-size:42px}
.jbd .say{position:absolute;min-height:216px;background:#fff;color:var(--ink);z-index:4;text-align:center}.jbd .say p{position:absolute;left:0;right:0;top:0;height:216px;margin:0;display:flex;align-items:center;justify-content:center;font-size:62px;line-height:1.35;font-weight:500;letter-spacing:-.03em}.jbd .say p span{max-width:1760px;text-wrap:balance}.jbd .say b{color:var(--red);white-space:nowrap}
.jbd .p .say{min-height:310px}.jbd .p .say p{height:310px;font-size:56px;padding:0 50px}
.jbd [data-b]{opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s .35s}.jbd [data-b].on{opacity:1;visibility:visible;transition:opacity .35s ease}.jbd .say p[data-b]:not(.on){transition:none}
.jbd .at{position:absolute;transform:translate(-50%,-50%);z-index:2;text-align:center;width:max-content}.jbd .at.l{transform:translate(0,-50%);text-align:left}.jbd .at.f{z-index:1}
.jbd .lb1{display:inline-flex;align-items:center;justify-content:center;height:62px;line-height:62px;padding:var(--pt) 22px 0;background:#fff;color:var(--ink);font-size:38px;box-shadow:0 5px 12px #0b1b2b38}
.jbd .lb1.r{background:#D1431C;color:#fff}.jbd .lb1.g{background:#24704A;color:#fff}.jbd .lb1.b{background:#1D5FB0;color:#fff}.jbd .lb1.y{background:#F6C945}.jbd .lb1.k{background:var(--ink);color:#fff}.jbd .lb1.big{height:92px;line-height:92px;font-size:58px;padding:var(--pt) 34px 0}
.jbd .p .lb1{font-size:40px}.jbd .p .lb1.big{font-size:54px;height:88px;line-height:88px;padding:var(--pt) 26px 0}
.jbd .no{display:inline-flex;align-items:center;justify-content:center;width:76px;height:76px;line-height:76px;border-radius:50%;background:var(--ink);color:#fff;font-size:46px;font-weight:800;padding-top:0}
.jbd .t1{font-size:58px;font-weight:800;line-height:1.3;letter-spacing:-.03em}.jbd .t2{font-size:40px;font-weight:500;line-height:1.45}.jbd .t0{font-size:96px;font-weight:800;line-height:1.15;letter-spacing:-.045em}
.jbd .ic{display:block;width:96px;height:96px;object-fit:contain;filter:drop-shadow(0 5px 6px #0b1b2b4d)}.jbd .ic.x{width:150px;height:150px}.jbd .ejb{display:block;width:96px;height:96px;object-fit:contain}
.jbd .bt{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:92px;line-height:92px;padding:var(--pt) 38px 0;background:#fff;color:var(--ink);font-size:42px;font-weight:800;white-space:nowrap;border-radius:12px;box-shadow:0 7px 0 #0b1b2b33;transition:transform .12s,box-shadow .12s,background .2s}.jbd .bt:hover{transform:translateY(-3px);box-shadow:0 10px 0 #0b1b2b33}.jbd .bt:active{transform:translateY(5px);box-shadow:0 2px 0 #0b1b2b33}.jbd .bt.k{background:var(--ink);color:#fff}.jbd .bt.y{background:#F6C945}.jbd .bt.r{background:#D1431C;color:#fff}.jbd .bt.on{background:var(--ink);color:#fff}.jbd .bt:focus-visible{outline:5px solid #fff;outline-offset:4px}
.jbd .play{cursor:default}.jbd .row{display:flex;align-items:center;justify-content:center;gap:28px}.jbd .col{display:flex;flex-direction:column;align-items:center;gap:16px}
/* 카드 묶음 (둘 ~ 여섯) */
.jbd .cds{position:absolute;left:100px;right:100px;top:210px;bottom:270px;display:flex;gap:36px;z-index:2}.jbd .cd{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#fff;color:var(--ink);padding:30px 26px;box-shadow:0 8px 20px #0b1b2b33;text-align:center}
.jbd .sg:not(.p) .cd .tx{min-height:176px}.jbd .cd .t1{font-size:52px}.jbd .cd .t2{font-size:38px}.jbd .p .cds{left:60px;right:60px;top:300px;bottom:370px;flex-direction:column;gap:24px}.jbd .p .cd{flex-direction:row;justify-content:flex-start;gap:34px;padding:20px 36px;text-align:left}.jbd .p .cd .tx{flex:1;min-width:0}.jbd .p .cd .t1{font-size:50px}.jbd .p .cd .t2{font-size:40px}
/* 지도 장 */
.jbd .band{position:absolute;background:#111418;z-index:2}.jbd .mp .hh{top:38px;font-size:78px}.jbd .bsub{position:absolute;right:80px;top:62px;margin:0;font-size:38px;line-height:1.4;color:#d8dde6;z-index:3}.jbd .p .hh{z-index:3}.jbd .mp .p .hh{top:38px;font-size:68px;height:154px;display:flex;align-items:center}
.jbd .mbx{position:absolute;overflow:hidden;background:#b9a467;z-index:1}.jbd .mw{position:absolute;left:0;top:0;width:2048px;height:2048px;transform-origin:0 0;will-change:transform}.jbd .mw img{position:absolute;inset:0;display:block}
.jbd .pin{position:absolute;left:0;top:0;width:0;height:0;will-change:transform;transition:opacity .35s ease;z-index:2}.jbd .pin[data-b]:not(.on){transition:opacity .35s ease,visibility 0s .35s}.jbd .pin.zt{z-index:3}
.jbd .pin>i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:#D8412F;border:6px solid #fff;box-shadow:0 0 0 3px #111418}.jbd .pin.b>i{background:#1D5FB0}.jbd .pin.on>i::after,.jbd .pin:not([data-b])>i::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:6px solid #D8412F;animation:bdPing 1.8s ease-out infinite}.jbd .pin.b>i::after{border-color:#1D5FB0!important}@keyframes bdPing{from{transform:scale(1);opacity:.9}to{transform:scale(3);opacity:0}}
.jbd .pl{position:absolute;left:0;top:0;overflow:visible}.jbd .pl path{stroke:#111418;stroke-width:4;fill:none}
.jbd .pt{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:12px;height:62px;line-height:58px;padding:0 20px;background:#fff;border:3px solid #111418;font-size:36px;font-weight:800;color:#111418}.jbd .pin.b .pt{background:#1D5FB0;color:#fff;border-color:#1D5FB0}.jbd .pt em{display:inline-flex;align-items:center;justify-content:center;min-width:42px;height:42px;line-height:42px;padding:0 11px;border-radius:21px;background:#D8412F;color:#fff;font-size:28px;font-weight:800;margin-left:-6px}
.jbd .p .pt em{font-size:33px}.jbd .pf{position:absolute;transform:translate(-50%,-90%)}
.jbd .its{position:absolute;left:40px;width:500px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;justify-content:center;z-index:3}.jbd .its li{flex:1;display:flex;min-height:0;max-height:230px;border-bottom:3px solid #11141826}.jbd .its li:last-child{border-bottom:0}
.jbd .it{all:unset;cursor:pointer;flex:1;display:flex;align-items:center;gap:22px;padding:0 20px;color:#111418;border-radius:10px;transition:background .25s;box-sizing:border-box;min-width:0}.jbd .it>i{flex:none;width:66px;height:66px;line-height:66px;border-radius:50%;background:#111418;color:#fff;font-size:38px;font-weight:800;display:flex;align-items:center;justify-content:center;transition:background .25s}.jbd .it.now>i{background:#D8412F}.jbd .it.now{background:#D8412F14}.jbd .it span{min-width:0}.jbd .it b{display:block;font-size:44px;line-height:1.3;letter-spacing:-.03em}.jbd .it small{display:block;font-size:32px;line-height:1.35;font-weight:500;color:#3b4049}.jbd .it:hover{background:#1114180f}
.jbd .p .its{left:36px;width:1008px}.jbd .p .it b{font-size:44px}.jbd .p .it small{font-size:38px;line-height:1.25}.jbd .mft{position:absolute;left:40px;width:500px;margin:0;font-size:32px;line-height:1.4;color:#3b4049;display:flex;align-items:center;z-index:3;border-top:3px solid #111418}.jbd .p .mft{left:36px;width:1008px;font-size:36px}
/* 움직임 */
.jbd :is(.bob,.sway,.float,.hop,.glow,.wing,.in,.inr,.drop,.pop,.shake){transform-box:fill-box}
.jbd .cur .bob{animation:bdBob 3s ease-in-out infinite;transform-origin:50% 100%}@keyframes bdBob{50%{transform:translateY(-10px) rotate(-1.2deg)}}
.jbd .cur .sway{animation:bdSway 3.6s ease-in-out infinite;transform-origin:50% 100%}@keyframes bdSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
.jbd .cur .float{animation:bdFl 2.8s ease-in-out infinite}@keyframes bdFl{50%{transform:translateY(-14px)}}
.jbd .cur .hop{animation:bdHop .9s ease-in-out infinite;transform-origin:50% 100%}@keyframes bdHop{0%,100%{transform:none}40%{transform:translateY(-26px)}}
.jbd .cur .glow{animation:bdGl 2.2s ease-in-out infinite;transform-origin:50% 50%}@keyframes bdGl{50%{transform:scale(1.16);opacity:.65}}
.jbd .cur .wing{animation:bdWg 1.1s ease-in-out infinite}.jbd .wing.l{transform-origin:100% 80%}.jbd .wing.r{transform-origin:0 80%}@keyframes bdWg{50%{transform:scaleY(.72)}}
.jbd .cur .in{animation:bdInL .9s cubic-bezier(.2,.8,.3,1) both}@keyframes bdInL{from{transform:translateX(-360px)}to{transform:none}}.jbd .cur .inr{animation:bdInR .9s cubic-bezier(.2,.8,.3,1) both}@keyframes bdInR{from{transform:translateX(360px)}to{transform:none}}
.jbd .cur .drop{animation:bdDr .7s cubic-bezier(.3,1.4,.5,1) both}@keyframes bdDr{from{transform:translateY(-260px);opacity:0}to{transform:none;opacity:1}}
.jbd .cur .pop{animation:bdPop .5s cubic-bezier(.3,1.6,.5,1) both;transform-origin:50% 100%}@keyframes bdPop{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}
.jbd .cur .shake{animation:bdSh .5s ease}@keyframes bdSh{25%{transform:translateX(-14px)}50%{transform:translateX(12px)}75%{transform:translateX(-8px)}}
.jbd .cur [data-b]:not(.on) :is(.in,.inr,.drop,.pop){animation:none}
${SCSS}
@media(max-width:760px){.jbd{padding:6px 8px;gap:6px}.jbd .lt{gap:6px}.jbd .lt>b{display:none}.jbd .lnv{gap:8px}.jbd .lbn{padding:0 13px}.jbd .lbn.p{min-width:84px}.jbd .edge{display:none}.jbd .toc button{padding:9px 8px;font-size:15.5px}.jbd .lst{border-radius:14px}.jbd .sdt i{width:7px;height:7px}}
@media(prefers-reduced-motion:reduce){.jbd,.jbd *,.jbd *::after{animation:none!important;transition:none!important}}`;
  window.JamBzDeck = { open, facts: FACT, slides: () => SL };
})();
