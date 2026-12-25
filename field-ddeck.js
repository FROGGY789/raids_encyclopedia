/* 📖 딥던전 소개 PPT — 특수필드 → 딥던전 「처음이라면 · 소개 보기」를 누를 때만 field.js 가 받아 옴
 *   window.JamDDeck.open('potd' | 'hoh' | 'eo' | 'pt', { base, ver, start, nofs })  — start: 처음 열 장(1부터) · nofs: 전체 화면 안 함
 *   이 파일 = 틀(장 넘김 · 목차 · 지도 · 색종이 그림 · 카드 · 도감 · 보스 자리 그림 · 확인 문제). 던전마다 다른 글과 그림 = field-dd-<키>.js
 *   던전 파일은 JamDDeck.reg('potd', K => ({ name, icon, ch, css, th })) 로 등록하고, K 의 도구로 장을 더함
 *   무대: PC 1920x1080 · 폰 1080x(화면 비율) 을 통째로 줄이거나 키움. X = { p:폰, W, H, ex, ey:무대 밖으로 남는 폭 }
 *   단계: data-b="2"(2단계부터) · "2-3"(그 사이만). 클릭 · → · 스페이스로 단계 → 다음 장, ← 로 되돌아감
 *   반(class) 이름은 전부 d- 로 시작 (사이트 다른 모양과 안 섞이게)
 *   그림: assets/lec/ddeck/ (만들기: tools/dd-deck/build-img.py) · 보스와 적 사진은 assets/ddmob/
 */
(() => {
  'use strict';
  if (window.JamDDeck) return;
  let BASE = './', O = {}, ov = null, DK = null, uid = 0;
  const REG = {}, F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  // 그림 자리: 'm:4986' 적 사진 · 'p:cair' 상자 · 석탑 사진 · '27901' 아이콘
  const src = n => { n = String(n); return n === 'grain' ? BASE + 'assets/lec/eudeck/grain.webp' : n.startsWith('m:') ? BASE + 'assets/ddmob/' + n.slice(2) + '.webp' : BASE + 'assets/lec/ddeck/' + (n.startsWith('p:') ? 'm-' + n.slice(2) : n) + '.webp'; };
  const pho = n => /^[mp]:/.test(n);
  const ic = (n, cls = '') => `<img class="d-ic ${cls}" src="${src(n)}" alt="" draggable="false">`;
  const job = j => `<img class="d-ejb" src="${BASE}assets/jobs/r/${j}.png" alt="" draggable="false">`;
  const shot = (n, w, h, pos = '50% 40%') => `<span class="d-sh" style="width:${w}px;height:${h}px"><img src="${src(n)}" alt="" draggable="false" style="object-position:${pos}"></span>`;
  const SF = { grid: 200, cry: 200 };
  const upos = (z, v) => (v - 1) * (SF[z] || 100) / 100 / 41; // 게임 좌표 → 지도 그림 위 자리(0~1)

  let sd = 1; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  const rr = (a, b) => a + rnd() * (b - a);
  const pt = s => typeof s === 'string' ? s.trim().split(/\s+/).map(q => q.split(',').map(Number)) : s;
  // 가위로 오린 듯 가장자리를 잘게 흔듦
  function cut(s) { const A = pt(s), out = []; for (let i = 0; i < A.length; i++) { const [x, y] = A[i], [u, v] = A[(i + 1) % A.length], L = Math.hypot(u - x, v - y), n = Math.min(60, Math.max(1, Math.round(L / 34))); for (let k = 0; k < n; k++) { const t = k / n, j = k ? 1.7 : .5; out.push((x + (u - x) * t + rr(-j, j)).toFixed(1) + ',' + (y + (v - y) * t + rr(-j, j)).toFixed(1)); } } return out.join(' '); }
  const dim = f => { const m = /^#(..)(..)(..)$/.exec(f); return m && parseInt(m[1], 16) * .3 + parseInt(m[2], 16) * .6 + parseInt(m[3], 16) * .1 < 72; }; // 어두운 종이는 결을 옅게
  const P = (s, f, sh = 5) => { const c = cut(s); return `${sh ? `<polygon points="${c}" fill="#0b1b2b" opacity=".17" transform="translate(0 ${sh})"/>` : ''}<polygon points="${c}" fill="${f}"/><polygon points="${c}" fill="url(#ddg)"${dim(f) ? ' opacity=".34"' : ''}/>`; };
  const blob = (cx, cy, rx, ry, n = 16, j = .08, flat = 0) => { const A = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n + rr(-.08, .08), k = 1 + rr(-j, j); let y = Math.sin(a) * ry * k; if (flat && y > flat * ry) y = flat * ry + rr(-4, 4); A.push([cx + Math.cos(a) * rx * k, cy + y]); } return A; };
  const disc = (x, y, r, f, n = 18) => P(blob(x, y, r, r, n, .025), f);
  const G = (x, y, s, g, o = {}) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${o.fx ? -s : s} ${s})${o.rot ? ` rotate(${o.rot})` : ''}"${o.b ? ` data-b="${o.b}"` : ''}><g class="${o.c ? 'd-' + o.c : ''}"${o.d ? ` style="animation-delay:${o.d}s"` : ''}>${g}</g></g>`;
  const land = (X, y, f, amp = 16) => { const A = [], x0 = -X.ex - 60, x1 = X.W + X.ex + 60, n = Math.round((x1 - x0) / 330); for (let i = 0; i <= n; i++) A.push([x0 + (x1 - x0) * i / n, y + rr(-amp, amp)]); return P(A.concat([[x1, X.H + X.ey + 60], [x0, X.H + X.ey + 60]]), f); };
  const line = (d, c, w, o = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
  const tree = (c = '#2F6B3C') => P('-7,0 7,0 5,-60 -4,-60', '#5A3A22') + P('-46,-46 44,-50 34,-104 14,-128 -4,-100', c) + P('-34,-92 54,-96 28,-160 18,-164', '#3F8A4C');
  const eye = (x, y, r = 4, c = '#222') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const man = (coat = '#2A5CAA', hat = '#F2C14E', o = {}) => P('-16,0 -4,0 -4,-40 -18,-40', '#2B2B33', 0) + P('4,0 17,0 18,-40 4,-40', '#2B2B33', 0) + P('-36,-30 38,-32 18,-122 -18,-122', coat)
    + (o.arms === 0 ? '' : o.arms === 'up' ? P('-20,-112 -58,-146 -64,-130 -16,-88', coat, 3) + P('18,-112 58,-146 64,-130 18,-88', coat, 3) : P('-20,-112 -60,-74 -50,-62 -14,-88', coat, 3) + P('18,-112 58,-140 64,-126 18,-90', coat, 3))
    + `<circle cx="0" cy="-142" r="27" fill="#F1C39B"/>` + P('-44,-152 46,-156 30,-168 6,-222 -26,-170', hat)
    + (o.face === 'x' ? line('M-13 -146l8 8m0 -8l-8 8M7 -146l8 8m0 -8l-8 8', '#222', 3) + line('M-7 -124q7 -7 14 0', '#222', 3) : eye(-9, -140, 3.6) + eye(11, -140, 3.6) + line(o.face === 'sad' ? 'M-6 -124q7 -7 14 0' : 'M-6 -128q7 7 14 0', '#222', 3));
  const ME = o => man('#2A5CAA', '#F2C14E', o);
  const CO = [['#C44D7B', '#7B3FA0'], ['#2F7F4F', '#E4572E'], ['#8A4B2A', '#5A6470'], ['#D98324', '#2A5CAA'], ['#5B4A8A', '#2AA3BF'], ['#B5382F', '#F2C14E'], ['#2E8F9F', '#C44D7B'], ['#6C8F3A', '#8A4B2A']];
  const pal = (i, o) => man(CO[i % 8][0], CO[i % 8][1], o);
  const ghost = (c = '#4B3A6E', e = '#FFE27A') => P('-52,8 -30,-8 -14,10 4,-8 20,10 36,-8 56,6 50,-74 30,-116 -2,-126 -34,-112 -52,-70', c) + P('-50,-60 -88,-32 -74,-24 -46,-38', c, 3) + P('48,-62 88,-40 76,-26 46,-40', c, 3) + `<ellipse cx="-18" cy="-74" rx="9" ry="12" fill="${e}"/><ellipse cx="20" cy="-74" rx="9" ry="12" fill="${e}"/>`;
  const bird = (b = '#8C2F39', w = '#C8553D', e = '#FFE27A') => `<g class="d-wing d-l">${P('-20,-90 -190,-210 -250,-120 -196,-126 -176,-70 -130,-84 -104,-30 -30,-40', w)}</g><g class="d-wing d-r">${P('20,-90 190,-216 254,-124 200,-130 178,-74 132,-88 106,-32 30,-40', w)}</g>` + P('-54,-20 -30,8 34,8 56,-20 46,-120 20,-160 -22,-160 -48,-118', b) + P('-24,-150 -58,-196 -16,-168', '#F2C14E', 0) + P('22,-150 58,-198 14,-168', '#F2C14E', 0) + P('-14,-112 14,-112 0,-86', '#F2C14E', 0) + P('-34,6 -44,34 -20,26 -14,6', '#F2C14E', 0) + P('34,6 44,34 20,26 14,6', '#F2C14E', 0) + eye(-20, -124, 9, e) + eye(20, -124, 9, e) + eye(-18, -123) + eye(18, -123);
  const moon = () => P([[40, -60], [8, -76], [-28, -70], [-58, -44], [-72, -8], [-66, 30], [-44, 60], [-10, 76], [28, 70], [60, 40], [34, 42], [8, 30], [-8, 8], [-10, -20], [6, -46]], '#FFE27A');
  const sun = () => { let s = ''; for (let i = 0; i < 10; i++) { const a = i * 36 * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); s += P([[c * 56 - q * 12, q * 56 + c * 12], [c * 92, q * 92], [c * 56 + q * 12, q * 56 - c * 12]], '#F2A93B', 0); } return s + disc(0, 0, 50, '#F6C945'); };
  const crystal = (c = '#7BD3E8', d = '#3BA5C4') => P('0,-60 26,-26 16,44 -18,44 -28,-24', c) + P('0,-60 26,-26 16,44 2,40', d, 0);
  const tower = (c = '#3E6FA8', d = '#5B8CC4') => P('-40,0 42,0 30,-150 0,-250 -28,-150', c) + P('-90,0 -44,0 -52,-90 -68,-130 -84,-92', d) + P('46,0 92,0 84,-80 68,-118 54,-82', d);
  const shield = (c = '#2A5CAA') => P('-110,-150 0,-190 110,-150 96,-20 0,80 -96,-20', c) + P('-76,-124 0,-152 76,-124 66,-32 0,40 -66,-32', '#fff', 0);
  const sword = () => P('-9,-10 9,-10 9,-170 0,-200 -9,-170', '#C9D6DF') + P('-34,-12 34,-12 32,4 -32,4', '#D9A520') + P('-7,4 7,4 7,44 -7,44', '#5A3A22', 0);
  const staff = () => P('-6,40 6,40 5,-150 -5,-150', '#8A4B2A') + G(0, -172, .7, crystal('#8FE0B0', '#35A06C'));
  const fairy = (c = '#A7E07A') => `<g class="d-glow">${`<circle r="120" cy="-70" fill="${c}" opacity=".22"/><circle r="80" cy="-70" fill="${c}" opacity=".3"/>`}</g>` + P('-16,-60 -86,-120 -70,-50 -16,-44', '#EAF9DC', 2) + P('16,-60 86,-120 70,-50 16,-44', '#EAF9DC', 2) + P(blob(0, -66, 36, 38, 12, .04), c) + eye(-11, -70, 5) + eye(12, -70, 5) + line('M-6 -56q7 7 14 0', '#222', 3);
  const cloud = (c = '#fff') => P(blob(0, 0, 120, 44, 14, .1, .5), c) + P(blob(-20, -34, 60, 44, 12, .06), c, 0) + P(blob(46, -24, 46, 34, 12, .06), c, 0);
  const cross = (c = '#D9412F', w = 26) => line('M-70 -70L70 70M70 -70L-70 70', c, w);
  const tick = (c = '#2F7F4F', w = 26) => line('M-70 4L-18 56L76 -58', c, w);
  const arrow = (x, y, u, v, c, w, b) => { const a = Math.atan2(v - y, u - x), h = w * 2.6; return `<g${b ? ` data-b="${b}"` : ''}>${line(`M${x} ${y}L${u} ${v}M${(u - Math.cos(a - .6) * h).toFixed(1)} ${(v - Math.sin(a - .6) * h).toFixed(1)}L${u} ${v}L${(u - Math.cos(a + .6) * h).toFixed(1)} ${(v - Math.sin(a + .6) * h).toFixed(1)}`, c, w)}</g>`; };
  /* ---------- 두루 쓰는 그림 ---------- */
  const torch = () => `<g class="d-glow"><circle cx="0" cy="-150" r="120" fill="#F6A23B" opacity=".16"/><circle cx="0" cy="-150" r="70" fill="#F6C945" opacity=".22"/></g>` + P('-9,0 9,0 13,-104 -13,-104', '#6B4226') + P('-26,-104 26,-104 20,-128 -20,-128', '#8A8FA0') + `<g class="d-flk">${P('-24,-126 24,-126 26,-168 6,-214 -4,-180 -22,-196 -28,-160', '#F07F2E', 0) + P('-12,-128 14,-128 12,-158 0,-184 -12,-156', '#FFE27A', 0)}</g>`;
  const clock = (c = '#fff', r = '#D1431C') => disc(0, 0, 150, '#2B2B33', 24) + disc(0, 0, 128, c, 24) + `<path d="M0 0V-112A112 112 0 1 1 -1 -112Z" fill="${r}" opacity=".22"/>` + line('M0 -112V-94M112 0H94M0 112V94M-112 0H-94', '#2B2B33', 9) + `<g class="d-spin">${line('M0 0V-84', '#2B2B33', 12)}</g>` + line('M0 0H52', '#2B2B33', 12) + `<circle r="12" fill="${r}"/>`;
  const book = (c = '#2A5CAA', m = '') => P('-120,-160 120,-160 122,160 -120,160', c) + P('-120,-160 -88,-160 -88,160 -120,160', '#0b1b2b44', 0) + P('-62,-110 96,-110 96,10 -62,10', '#fff', 0) + m;
  const skull = (c = '#E9E2D0') => P(blob(0, -46, 46, 42, 14, .04), c) + P('-26,-18 26,-18 22,8 -22,8', c, 0) + eye(-17, -44, 11, '#2B2440') + eye(17, -44, 11, '#2B2440') + P('-5,-24 5,-24 0,-34', '#2B2440', 0) + line('M-10 -6V6M0 -6V6M10 -6V6', '#2B2440', 3);
  const stone = (x, y, w, h, f) => P([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, 0);
  // 벽돌 벽: 줄마다 어긋나게 드문드문
  const bricks = (X, y0, y1, c, n = 26, w = 150, h = 62) => { let s = ''; const R = Math.max(1, Math.floor((y1 - y0) / h)), C = Math.ceil((X.W + 2 * X.ex + 200) / w); for (let i = 0; i < n; i++) { const r = Math.floor(rnd() * R), q = Math.floor(rnd() * C); s += stone(-X.ex - 60 + q * w + (r % 2 ? w / 2 : 0) + 5, y0 + r * h + 5, w - 10, h - 10, c); } return s; };
  const fill = (X, c) => `<rect x="${-X.ex - 60}" y="${-X.ey - 60}" width="${X.W + 2 * X.ex + 120}" height="${X.H + 2 * X.ey + 120}" fill="${c}"/>`;
  const box = (c = '#8A5A2B', trim = '#F2C14E', open) => P('-84,0 84,0 88,-70 -88,-70', c) + (open ? P('-90,-74 90,-74 80,-146 -80,-146', c) + `<g class="d-glow">${P('-70,-70 70,-70 46,-120 -46,-120', '#FFE27A', 0)}</g>` : P('-92,-70 92,-70 86,-116 46,-136 -46,-136 -86,-116', c)) + P('-92,-78 92,-78 92,-62 -92,-62', trim, 0) + P('-62,0 -44,0 -44,-70 -62,-70', trim, 0) + P('44,0 62,0 62,-70 44,-70', trim, 0) + P('-16,-88 16,-88 13,-46 -13,-46', trim);
  const wingman = () => man('#5A6470', '#D9A520');

  /* ---------- 무대 위 글 ---------- */
  const svg = (X, g) => `<svg class="d-av" viewBox="0 0 ${X.W} ${X.H}" width="${X.W}" height="${X.H}" aria-hidden="true">${g}</svg>`;
  const pic = (g, vb, w, cls = '') => `<svg class="d-pc ${cls}" viewBox="${vb}" width="${w}" aria-hidden="true">${g}</svg>`;
  const hh = (t, sub) => `<h2 class="d-hh">${t}</h2>${sub ? `<p class="d-hs">${sub}</p>` : ''}`;
  const B = b => b ? ` data-b="${b}"` : '';
  const at = (x, y, h, cls = '', b, st = '') => `<div class="d-at ${cls}"${B(b)} style="left:${x}px;top:${y}px;${st}">${h}</div>`;
  const lab = (x, y, t, cls = '', b) => at(x, y, `<b class="d-lb1 d-nw ${cls}">${t}</b>`, '', b);
  const steps = (a, tag, cls) => a.length < 2 ? `<${tag} class="${cls}"><span>${a[0]}</span></${tag}>` : a.map((t, i) => `<${tag} class="${cls}" data-b="${i + 1}${i < a.length - 1 ? '-' + (i + 1) : ''}"><span>${t}</span></${tag}>`).join('');
  const say = (X, a) => `<div class="d-say" style="left:${-X.ex - 2}px;right:${-X.ex - 2}px;padding-bottom:${X.ey}px;bottom:${-X.ey}px">${steps(a, 'p', '')}</div>`;
  // 그림 놓는 칸: PC 200~864 · 폰은 제목 아래 ~ 글 띠 위
  const area = X => X.p ? { y0: 320, y1: X.H - 330 } : { y0: 200, y1: 864 };
  const mid = X => { const a = area(X); return (a.y0 + a.y1) / 2; };

  /* ---------- 지도 장: items [[이름, 설명]] · pins [{ at:[x, y], t, b, d, m }] · cam [[x, y, 보이는 폭]] ---------- */
  function map(X, o) {
    const n = o.items.length, L = X.p ? 0 : 580, top = X.p ? 230 : 170, ih = o.ih || 150;
    const mh = X.p ? X.H - top - n * ih - 36 - (o.foot ? 96 : 0) : X.H - top + X.ey, mw = X.p ? X.W : X.W - L + X.ex;
    const cams = o.cam.map(c => { const S = 2048, k = Math.min(mh, mw) / (c[2] * (SF[o.z] || 100) / 100 / 41 * S), s = Math.max(k, Math.min(mw, mh * 1.6) / S, mh / S);
      const tx = S * s < mw ? (mw - S * s) / 2 : Math.min(0, Math.max(mw - S * s, mw / 2 - upos(o.z, c[0]) * S * s)), ty = Math.min(0, Math.max(mh - S * s, mh / 2 - upos(o.z, c[1]) * S * s)); return [tx, ty, s]; });
    const pins = o.pins.map(q => { const d = (X.p && q.m) || q.d || [0, -70];
      return `<div class="d-pin ${q.c || ''}" data-u="${upos(o.z, q.at[0])}" data-v="${upos(o.z, q.at[1])}"${B(q.b)}>${q.t ? `<svg class="d-pl" width="2" height="2"><path d="M0 0L${d[0]} ${d[1]}"/></svg>` : ''}<i></i>${q.t ? `<span class="d-pt d-nw" style="left:${d[0]}px;top:${d[1]}px">${q.t}</span>` : ''}</div>`; }).join('');
    return `<div class="d-band" style="left:${-X.ex - 2}px;right:${-X.ex - 2}px;top:${-X.ey - 2}px;height:${top + X.ey + 2}px"></div>${hh(o.t)}${o.sub && !X.p ? `<p class="d-bsub d-nw">${o.sub}</p>` : ''}
      <div class="d-mbx" data-cams='${JSON.stringify(cams)}' style="left:${L}px;top:${top}px;width:${mw}px;height:${mh}px"><div class="d-mw"><img src="${src('map-' + o.z)}" width="2048" height="2048" alt="" draggable="false"></div>${pins}</div>
      <ol class="d-its" style="${X.p ? `top:${top + mh + 18}px;height:${n * ih}px` : `left:${40 - X.ex / 2}px;top:${top + 24}px;height:${X.H - top - 48 - (o.foot ? 150 : 0)}px`}">${o.items.map((t, i) => `<li><button type="button" class="d-it" data-st="${i + 1}"><i>${i + 1}</i><span><b class="d-nw">${t[0]}</b><small>${t[1]}</small></span></button></li>`).join('')}</ol>${o.foot ? `<p class="d-mft" style="${X.p ? 'bottom:16px;height:76px' : `left:${40 - X.ex / 2}px;bottom:18px;height:138px`}"><span>${o.foot}</span></p>` : ''}`;
  }
  const maps = (K, t, o) => K.add(t, { c: '#fff', k: 'd-mp d-dk', n: o.items.length, f: X => map(X, { t, ...o }) });

  /* ---------- 장 틀 ---------- */
  const acts = { cut: ['시전 끊기', '#1D5FB0'], back: ['등 돌리기', '#6C3FB0'], far: ['멀리 떨어지기', '#C23A17'], fast: ['빨리 잡기', '#8F5A0E'], hide: ['벽 뒤로 숨기', '#33475B'], stop: ['공격 멈추기', '#A02A5E'], side: ['앞에 서지 않기', '#24704A'], skip: ['피해 가기', '#33475B'], wait: ['끝나고 싸우기', '#24704A'], hp: ['HP 높게 유지', '#24704A'], burst: ['한 번에 몰아치기', '#8F5A0E'] };
  const actp = a => `<b class="d-ac d-nw" style="--c:${acts[a][1]}">${acts[a][0]}</b>`;
  // 카드: items [{ i:그림, t, s, tag, act }] · step 이면 하나씩 나옴 · say 가 있으면 아래 글 띠
  const cards = (K, t, o) => K.add(t, { c: o.c || K.th.pale, k: (o.k || '') + ' ' + (o.dk ? 'd-dk' : ''), n: o.n || (o.step ? o.items.length : o.say ? o.say.length : 1), on: o.on, f: X => (o.bg || K.th.flat)(X) + hh(t) + `<div class="d-cds d-n${o.items.length} ${o.say ? '' : 'd-full'} ${o.cls || ''}">${o.items.map((q, i) => { const im = q.i && pho(q.i);
    return `<div class="d-cd ${im ? 'd-ph' : ''}"${o.step && i ? ` data-b="${i + 1}"` : ''}>${im ? `<span class="d-cim"><img src="${src(q.i)}" alt="" draggable="false" style="object-position:${q.pos || '50% 45%'}">${q.tag ? `<em class="d-tg d-nw">${q.tag}</em>` : ''}</span>` : q.g ? (typeof q.g === 'function' ? q.g(X) : q.g) : q.i ? ic(q.i, 'd-x') : ''}<div class="d-tx"><p class="d-t1">${q.t}</p>${q.act ? actp(q.act) : ''}${q.s ? `<p class="d-t2">${q.s}</p>` : ''}</div></div>`; }).join('')}</div>${o.say ? say(X, o.say) : ''}` });
  // 도감: 왼쪽에서 고르면 오른쪽에 크게 · items [{ i, n:이름, tag, t:쓰는 때, s }]
  const album = (K, t, o) => K.add(t, { c: o.c || K.th.deep, k: 'd-dk', f: X => { const ph = pho(o.items[0].i), n = o.items.length, pc = n > 12 ? 6 : n > 6 || ph ? 5 : 3; return (o.bg || K.th.bg)(X, o.v) + hh(t) + `<div class="d-al d-play ${ph ? 'd-aph' : ''} d-c${o.col || (ph ? (n > 9 ? 4 : 3) : n > 9 ? 4 : 3)} d-m${pc}">${o.items.map((q, i) => `<button type="button" data-k="${i}" aria-label="${q.n}"><img src="${src(q.i)}" alt="" draggable="false" style="object-position:${q.pos || '50% 40%'}">${q.tag ? `<em class="d-tg d-nw">${q.tag}</em>` : ''}</button>`).join('')}</div><div class="d-dt d-play" aria-live="polite"${X.p ? ` style="top:${280 + Math.ceil(n / pc) * 186 + 20}px"` : ''}></div>`; },
    on: g => { const D = g.querySelector('.d-dt'), Q = [...g.querySelectorAll('.d-al button')]; const set = i => { const q = o.items[i]; Q.forEach((b, k) => b.classList.toggle('d-on', k === i)); D.innerHTML = `<div class="d-di ${o.sm ? 'd-sm' : ''}">${pho(q.i) ? `<span class="d-cim"><img src="${src(q.i)}" alt="" style="object-position:${q.pos || '50% 40%'}"></span>` : ic(q.i, 'd-x')}</div><div class="d-dx"><p class="d-t1">${q.n}</p>${q.t ? `<p class="d-dq">${q.t}</p>` : ''}${q.s ? `<p class="d-t2">${q.s}</p>` : ''}</div>`; }; Q.forEach((b, i) => b.addEventListener('click', () => set(i))); set(o.first || 0); } });
  // 차례: 그림 → 그림 → 그림 · items [{ i 또는 g, t, s }]
  const flow = (K, t, o) => K.add(t, { c: o.c || K.th.pale, k: o.dk ? 'd-dk' : '', n: o.items.length, f: X => { const p = X.p, a = area(X), n = o.items.length, W = p ? 0 : (1720 - (n - 1) * 90) / n; let h = '';
      o.items.forEach((q, i) => { const st = p ? `left:60px;top:${a.y0 + i * ((a.y1 - a.y0) / n)}px;width:960px;height:${(a.y1 - a.y0) / n - 74}px` : `left:${100 + i * (W + 90)}px;top:236px;width:${W}px;height:590px`; h += `<div class="d-fl"${i ? ` data-b="${i + 1}"` : ''} style="${st}">${q.g ? (typeof q.g === 'function' ? q.g(X) : q.g) : pho(q.i) ? shot(q.i, p ? 270 : Math.min(W - 40, 380), p ? 200 : 270) : ic(q.i, 'd-x')}<div class="d-tx"><p class="d-t1">${q.t}</p>${q.s ? `<p class="d-t2">${q.s}</p>` : ''}</div></div>`; if (i) h += at(p ? 540 : 100 + i * (W + 90) - 45, p ? a.y0 + i * ((a.y1 - a.y0) / n) - 37 : 530, pic(p ? line('M0 -24V22M-20 4L0 24L20 4', 'currentColor', 12) : line('M-26 0H24M4 -22L26 0L4 22', 'currentColor', 12), '-40 -40 80 80', 80), 'd-aw', i + 1); });
      return (o.bg || K.th.flat)(X) + hh(t) + h + say(X, o.say); } });

  /* ---------- 보스 자리 그림: 위에서 본 방 (단위 -100 ~ 100, 아래가 우리 쪽) ---------- */
  const R5 = 5, rad = d => d * Math.PI / 180;
  function shape(q) { const x = (q.x || 0) * R5, y = (q.y || 0) * R5, r = (q.r || 0) * R5; let d = '';
    if (q.k === 'c') d = `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    else if (q.k === 'd') { const R = q.R * R5; d = `M${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0ZM${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`; }
    else if (q.k === 'f') { const a = rad(q.a - q.w / 2), b = rad(q.a + q.w / 2); d = `M${x} ${y}L${x + r * Math.cos(a)} ${y + r * Math.sin(a)}A${r} ${r} 0 ${q.w > 180 ? 1 : 0} 1 ${x + r * Math.cos(b)} ${y + r * Math.sin(b)}Z`; }
    else if (q.k === 'l') { const a = Math.atan2(q.y2 - q.y1, q.x2 - q.x1), c = Math.cos(a + Math.PI / 2) * q.w * R5 / 2, s = Math.sin(a + Math.PI / 2) * q.w * R5 / 2; d = `M${q.x1 * R5 + c} ${q.y1 * R5 + s}L${q.x2 * R5 + c} ${q.y2 * R5 + s}L${q.x2 * R5 - c} ${q.y2 * R5 - s}L${q.x1 * R5 - c} ${q.y1 * R5 - s}Z`; }
    else if (q.k === 'r') d = `M${x} ${y}h${q.w * R5}v${q.h * R5}h${-q.w * R5}Z`;
    else if (q.k === 'g') return `<g transform="translate(${x} ${y})">${q.g}</g>`;
    else if (q.k === 't') return `<text class="d-tn" x="${x}" y="${y}" ${q.c ? `fill="${q.c}"` : ''}>${q.t}</text>`;
    else if (q.k === 'a') return arrow(q.x1 * R5, q.y1 * R5, q.x2 * R5, q.y2 * R5, q.c || '#fff', 16);
    return `<path class="${q.ok ? 'd-okz' : q.c ? '' : 'd-tl'}" d="${d}" fill-rule="evenodd"${q.c ? ` fill="${q.c}" fill-opacity="${q.o || .8}"` : ''}/>`; }
  const arena = (K, t, o) => K.add(t, { c: o.c || K.th.deep, k: 'd-dk', n: o.steps.length, f: X => { const p = X.p, id = 'ddc' + (++uid), D = p ? Math.min(960, X.H - 330 - 508) : 650, cx = p ? 540 : 1290, cy = p ? 500 + (X.H - 330 - 500) / 2 : 532, nm = p ? 'left:392px;top:392px' : 'left:100px;top:700px';
      const sh = o.steps.map((s, i) => (s.sh || []).map(q => `<g data-b="${q.b || (i + 1) + '-' + (i + 1)}">${shape(q)}</g>`).join('')).join(''), bo = o.boss, rr0 = (o.br || 17) * R5;
      const floor = o.sq ? P([[-500, -500], [500, -500], [500, 500], [-500, 500]], K.th.fl[0]) + P([[-470, -470], [470, -470], [470, 470], [-470, 470]], K.th.fl[1], 0) : disc(0, 0, 520, K.th.fl[0], 40) + disc(0, 0, 490, K.th.fl[1], 40);
      const g = floor + (K.th.fld ? K.th.fld(o.sq) : '') + (o.pre || '') + `<clipPath id="${id}f">${o.sq ? '<rect x="-485" y="-485" width="970" height="970"/>' : '<circle r="492"/>'}</clipPath><g clip-path="url(#${id}f)">${sh}</g>`
        + `<g class="d-mk d-bs"><g class="d-fc"><path d="M${rr0 + 12} -34L${rr0 + 58} 0L${rr0 + 12} 34Z" fill="#fff"/></g><clipPath id="${id}"><circle r="${rr0}"/></clipPath><circle r="${rr0 + 10}" fill="#fff"/><image href="${src(bo.i)}" x="${-rr0 * (bo.z || 1.3)}" y="${-rr0 * (bo.z || 1.3) + (bo.dy || 0)}" width="${rr0 * 2 * (bo.z || 1.3)}" height="${rr0 * 2 * (bo.z || 1.3)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/></g>`
        + `<g class="d-mk d-me"><ellipse cx="0" cy="4" rx="46" ry="16" fill="#000" opacity=".3"/><g transform="scale(.82)">${ME()}</g></g>`;
      return K.th.bg(X, o.v) + hh(t) + at(cx, cy, `<svg class="d-pc" viewBox="-560 -560 1120 1120" width="${D}" height="${D}" aria-hidden="true">${g}</svg>`) + `<div class="d-at d-l" style="transform:none;${p ? 'left:62px;top:284px' : 'left:100px;top:230px'}">${shot(bo.i, p ? 300 : 580, p ? 196 : 440, bo.pos)}</div><div class="d-bn" style="${nm}"><b class="d-t1 d-nw">${bo.n}</b><em class="d-lb1 d-nw">${bo.f}</em></div>` + say(X, o.steps.map(s => s.say)); },
    on: g => { const B0 = g.querySelector('.d-bs'), M0 = g.querySelector('.d-me'), F0 = g.querySelector('.d-fc'); return { step: n => { let b = [0, 0], m = [0, 60], f = 'me'; for (let i = 0; i < n; i++) { const s = o.steps[i]; if (s.boss) b = s.boss; if (s.me) m = s.me; if (s.face !== undefined) f = s.face; } B0.style.transform = `translate(${b[0] * R5}px,${b[1] * R5}px)`; M0.style.transform = `translate(${m[0] * R5}px,${m[1] * R5}px)`; const a = f === 'me' ? Math.atan2(m[1] - b[1], m[0] - b[0]) * 180 / Math.PI : f; F0.style.transform = `rotate(${a}deg)`; } }; } });

  /* ---------- 확인 문제: 고르면 바로 알려 줌 (틀리면 다시 고를 수 있음) ---------- */
  const quiz = (K, t, o) => K.add(t, { c: o.c || K.th.deep, k: 'd-dk', f: X => K.th.bg(X, o.v) + hh(t) + `<div class="d-qz d-play"><div class="d-qq">${o.i ? (pho(o.i) ? shot(o.i, X.p ? 330 : 400, X.p ? 240 : 290) : ic(o.i, 'd-x')) : ''}<p>${o.q}</p></div><div class="d-qa">${o.a.map((s, i) => `<button type="button" data-k="${i}"><span>${s}</span></button>`).join('')}</div><p class="d-qr" aria-live="polite">하나를 골라 보세요</p></div>`,
    on: g => { const R = g.querySelector('.d-qr'), Q = [...g.querySelectorAll('.d-qa button')]; Q.forEach((b, i) => b.addEventListener('click', () => { const ok = i === o.ok; Q.forEach(e => e.classList.remove('d-no0')); if (ok) { Q.forEach((e, k) => { e.classList.toggle('d-yes', k === i); e.classList.toggle('d-dim', k !== i); }); R.innerHTML = `<b>맞아요!</b> ${o.why}`; } else { b.classList.add('d-no0'); R.innerHTML = '<b>아쉬워요.</b> 다시 골라 보세요'; } })); } });
  // 할 일 목록: 누르면 표시
  const todo = (K, t, o) => K.add(t, { c: o.c || K.th.pale, f: X => (o.bg || K.th.flat)(X) + hh(t) + `<div class="d-td d-play">${o.items.map((s, i) => `<button type="button" aria-pressed="false"><i>${pic(P('-46,-46 46,-46 46,46 -46,46', '#2B2B33', 0) + P('-37,-37 37,-37 37,37 -37,37', '#fff', 0) + `<g class="d-ck">${G(0, 0, .5, tick('#24704A', 34))}</g>`, '-60 -60 120 120', X.p ? 92 : 96)}</i><b>${i + 1}. ${s}</b></button>`).join('')}</div>`,
    on: g => g.querySelectorAll('.d-td button').forEach(b => b.addEventListener('click', () => { const v = b.classList.toggle('d-on'); b.setAttribute('aria-pressed', v); })) });
  // 목차 장에서 고르는 단추
  const stn = (K, n, x, y, c, w = 170) => `<button type="button" class="d-stn d-at" data-go="${K.SL.findIndex(s => s.ch === n)}" style="left:${x}px;top:${y}px">${pic(P(blob(0, 0, 66, 64, 11, .06), c), '-80 -80 160 160', w)}<i>${n}</i><b class="d-nw">${K.ch[n][0]}</b></button>`;

  /* ---------- 틀: 위 막대 · 무대 · 목차 · 아래 막대 ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VARS = { hd: '#fff', sb: '#fff', si: '#17324D', sr: '#D1431C', cb: '#fff', ci: '#17324D', cr: '#D1431C' };
  const KIT = { rnd, rr, cut, P, blob, disc, G, land, line, tree, eye, man, ME, pal, ghost, moon, sun, crystal, tower, shield, sword, staff, fairy, cloud, cross, tick, arrow, torch, clock, book, skull, stone, bricks, fill, box, ic, job, shot, src, svg, pic, hh, B, at, lab, say, area, mid, rad, shape };
  function reg(key, fn) {
    const K = { SL: [], cur: 0, ...KIT }; K.add = (t, o) => K.SL.push({ ch: K.cur, t, ...o });
    Object.entries({ cards, album, flow, arena, quiz, todo, maps }).forEach(([n, f]) => { K[n] = (t, o) => f(K, t, o); }); K.stn = (...a) => stn(K, ...a);
    const d = fn(K); d.SL = K.SL; d.vars = { ...VARS, ...d.vars }; REG[key] = d;
  }
  const loading = {};
  const load = (key, o) => REG[key] ? Promise.resolve() : loading[key] || (loading[key] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = (o.base || './') + 'field-dd-' + key + '.js' + (o.ver ? '?v=' + o.ver : ''); s.onload = () => REG[key] ? ok() : no(new Error('소개를 못 열었어요')); s.onerror = () => { s.remove(); no(new Error('소개를 못 받았어요')); }; document.head.appendChild(s); }).catch(e => { delete loading[key]; throw e; }));
  const open = (key, o = {}) => load(key, o).then(() => start(key, o));
  function start(id, o) {
    if (ov) return; O = o; BASE = O.base || './'; DK = REG[id];
    const SL = DK.SL, CH = DK.ch.map(c => ({ n: c[0], a: c[1] })), N = SL.length, back = document.activeElement;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = -1, st = 1, X = null, dead = false; const hooks = {}, T = new Set();
    const fst = CH.map((c, i) => SL.findIndex(s => s.ch === i)), len = CH.map((c, i) => SL.filter(s => s.ch === i).length);
    ov = document.createElement('div'); ov.className = 'jlec jdd jdd-' + id; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', DK.name); ov.tabIndex = -1;
    const nm = i => (i > 0 && i < CH.length - 1 ? i + '. ' : '') + CH[i].n;
    ov.innerHTML = `<style>${CSS()}</style><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="ddg" width="512" height="512" patternUnits="userSpaceOnUse"><image href="${src('grain')}" width="512" height="512"/></pattern></defs></svg>
      <div class="d-lt"><button type="button" class="d-lb d-ltoc" aria-label="목차">☰</button><b class="d-nw">${DK.icon} ${DK.name}</b><span class="d-lch d-nw"></span><span class="d-lpg d-nw"></span><button type="button" class="d-lb d-lf" title="전체 화면 (F)" aria-label="전체 화면">⛶</button><button type="button" class="d-lb d-lx2" title="닫기 (Esc)" aria-label="닫기">✕</button></div>
      <div class="d-lst">${SL.map((s, i) => `<section class="d-ls ${s.k || ''}" data-i="${i}" style="background:${s.c}" aria-hidden="true" aria-label="${i + 1}장 ${esc(s.t)}"><div class="d-sg"></div></section>`).join('')}
        <div class="d-edge" aria-hidden="true"><span>목차</span></div>
        <nav class="d-toc" aria-label="목차">${CH.map((c, i) => `<h3 style="--a:${c.a}">${nm(i)}</h3>` + SL.map((s, k) => s.ch === i ? `<button type="button" data-go="${k}"><i>${k + 1}</i><span>${esc(s.t)}</span></button>` : '').join('')).join('')}</nav></div>
      <div class="d-lnv"><button type="button" class="d-lbn d-lp">‹ 이전</button><div class="d-seg" role="group" aria-label="부 고르기">${CH.map((c, i) => `<button type="button" data-go="${fst[i]}" style="flex-grow:${len[i]};--a:${c.a}" title="${nm(i)}" aria-label="${nm(i)}"><i></i></button>`).join('')}</div><span class="d-sdt" aria-hidden="true"></span><button type="button" class="d-lbn d-ln2 d-p"></button></div>`;
    document.body.appendChild(ov);
    const $ = q => ov.querySelector(q), lst = $('.d-lst'), SE = [...ov.querySelectorAll('.d-ls')], SG = [...ov.querySelectorAll('.d-seg button')], TB = [...ov.querySelectorAll('.d-toc button')], toc = $('.d-toc');

    const measure = () => { const w = lst.clientWidth, h = lst.clientHeight, p = w < h * .95, W = p ? 1080 : 1920, H = p ? Math.max(1660, Math.round(1080 * h / w)) : 1080, k = Math.min(w / W, h / H);
      return { p, W, H, k, ex: Math.max(0, Math.round((w / k - W) / 2)), ey: Math.max(0, Math.round((h / k - H) / 2)), w, h }; };
    const later = (f, ms) => { const t = setTimeout(() => { T.delete(t); if (!dead) f(); }, reduce ? Math.min(ms, 30) : ms); T.add(t); return t; };
    const clearT = () => { T.forEach(clearTimeout); T.clear(); };
    const api = { step: n => setStep(n), later, go: i => go(i), reduce };
    function paint(i) { // 가까운 장만 그림
      if (i < 0 || i >= N || SE[i]._d) return; const s = SL[i], g = SE[i].firstElementChild; sd = 977 + i * 131; SE[i]._d = 1;
      g.className = 'd-sg' + (X.p ? ' d-p' : ''); g.style.cssText = `width:${X.W}px;height:${X.H}px;left:${(X.w - X.W * X.k) / 2}px;top:${(X.h - X.H * X.k) / 2}px;transform:scale(${X.k})`;
      g.innerHTML = s.f(X); hooks[i] = s.on ? s.on(g, api, X) || {} : {}; stepIn(i, 1);
    }
    // 지도와 점을 같은 그림 순간에 함께 옮김 (CSS transition 을 따로 걸면 큰 지도와 점이 다른 때에 출발해 어긋나 보임)
    function cam(m, to) {
      const w = m.querySelector('.d-mw'), P = [...m.querySelectorAll('.d-pin')], from = m._c;
      const put = ([x, y, k]) => { m._c = [x, y, k]; w.style.transform = `translate(${x}px,${y}px) scale(${k})`; P.forEach(p => { p.style.transform = `translate(${x + p.dataset.u * 2048 * k}px,${y + p.dataset.v * 2048 * k}px)`; }); };
      cancelAnimationFrame(m._r);
      if (!from || reduce) return put(to);
      if (from.every((v, q) => Math.abs(v - to[q]) < 1e-4)) return;
      let t0 = 0; const run = t => { if (dead || !m.isConnected) return; t0 = t0 || t; const a = Math.min(1, (t - t0) / 1000), e = a < .5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2; put(a < 1 ? from.map((v, q) => v + (to[q] - v) * e) : to); if (a < 1) m._r = requestAnimationFrame(run); };
      m._r = requestAnimationFrame(run);
    }
    function stepIn(i, n) { const g = SE[i].firstElementChild;
      g.querySelectorAll('[data-b]').forEach(e => { const m = e.dataset.b.split('-'), a = +m[0], z = m.length > 1 ? +m[1] : 99; e.classList.toggle('d-on', n >= a && n <= z); });
      g.querySelectorAll('.d-it').forEach(e => e.classList.toggle('d-now', +e.dataset.st === n));
      g.querySelectorAll('.d-mbx').forEach(m => { const C = JSON.parse(m.dataset.cams); cam(m, C[Math.min(n, C.length) - 1]); });
      const h = hooks[i]; if (h && h.step) h.step(n); }
    function chrome() { const s = SL[cur], c = CH[s.ch], n = s.n || 1; ov.style.setProperty('--a', c.a); $('.d-lch').textContent = nm(s.ch); $('.d-lpg').textContent = `${cur + 1} / ${N}`;
      $('.d-lp').disabled = cur === 0 && st === 1; $('.d-ln2').textContent = cur === N - 1 && st === n ? '마치기 ✓' : '다음 →';
      $('.d-sdt').innerHTML = n > 1 ? Array.from({ length: n }, (x, k) => `<i class="${k < st ? 'd-on' : ''}"></i>`).join('') : '';
      CH.forEach((q, k) => { const f = cur < fst[k] ? 0 : cur >= fst[k] + len[k] ? 1 : (cur - fst[k] + 1) / len[k]; SG[k].firstElementChild.style.width = f * 100 + '%'; });
      TB.forEach((b, k) => { b.classList.toggle('d-on', k === cur); if (k === cur) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); }
    function setStep(n) { const m = SL[cur].n || 1; st = Math.max(1, Math.min(m, n)); clearT(); stepIn(cur, st); chrome(); }
    function go(i, last) { i = Math.max(0, Math.min(N - 1, i)); if (i === cur) return; const old = cur; clearT(); cur = i; paint(i); st = last ? SL[i].n || 1 : 1;
      SE.forEach((e, k) => { e.style.transition = e.style.transform = ''; const c = k === i, near = k === old; e.classList.toggle('d-cur', c); e.classList.toggle('d-past', k < i); e.classList.toggle('d-mv', near || c); e.setAttribute('aria-hidden', c ? 'false' : 'true'); e.inert = !c; });
      stepIn(i, st); chrome(); tocOpen(false); ov.classList.add('d-sl');
      setTimeout(() => { if (!dead && cur === i) ov.classList.remove('d-sl'); if (dead || cur !== i) return; paint(i + 1); paint(i - 1); SE.forEach((e, k) => { if (Math.abs(k - i) > 2 && e._d) { e.firstElementChild.innerHTML = ''; e._d = 0; delete hooks[k]; } }); }, reduce ? 0 : 620); }
    const next = () => { if (st < (SL[cur].n || 1)) setStep(st + 1); else if (cur === N - 1) close(); else go(cur + 1); };
    const prev = () => { if (st > 1) setStep(st - 1); else if (cur > 0) go(cur - 1, true); };
    const tocOpen = v => { if (toc.classList.contains('d-open') === v) return; toc.classList.toggle('d-open', v); if (v) { const b = TB[cur]; toc.scrollTop = b.offsetTop - toc.clientHeight / 2; } };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    function close() { if (dead) return; dead = true; document.documentElement.classList.remove('jdd-on'); clearT(); document.removeEventListener('keydown', key, true); ro.disconnect(); const e = ov; ov = null; if (document.fullscreenElement === e) document.exitFullscreen().catch(() => {}); e.classList.add('d-bye'); setTimeout(() => e.remove(), 260); if (back && back.isConnected && back.focus) try { back.focus({ preventScroll: true }); } catch (er) {} }
    function key(e) { const k = e.key, b = e.target && e.target.closest && e.target.closest('button');
      if (k === 'Escape') { if (toc.classList.contains('d-open')) { e.preventDefault(); e.stopPropagation(); return tocOpen(false); } if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ') { if (k === ' ' && b) return; e.preventDefault(); e.stopPropagation(); next(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); e.stopPropagation(); prev(); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); }
      else if (k === 'Tab') { const A = [...ov.querySelectorAll('button')].filter(q => q.offsetParent && !q.disabled && !q.closest('[inert]') && (!q.closest('.d-toc') || toc.classList.contains('d-open'))); if (!A.length) return; const a = document.activeElement; if (e.shiftKey && (a === A[0] || a === ov)) { e.preventDefault(); A[A.length - 1].focus(); } else if (!e.shiftKey && a === A[A.length - 1]) { e.preventDefault(); A[0].focus(); } } }
    document.addEventListener('keydown', key, true);
    // 손가락으로 밀기: 마지막 단계(첫 단계)면 장이 손을 따라 움직이고, 아니면 단계가 넘어감
    let tch = null, swiped = 0;
    lst.addEventListener('touchstart', e => { if (e.touches.length > 1 || e.target.closest('.d-toc')) { tch = null; return; } const t = e.touches[0]; tch = { x: t.clientX, y: t.clientY, t: Date.now(), dx: 0, on: 0 }; }, { passive: true });
    lst.addEventListener('touchmove', e => { if (!tch) return; const t = e.touches[0], dx = t.clientX - tch.x, dy = t.clientY - tch.y; if (!tch.on) { if (Math.hypot(dx, dy) < 10) return; if (Math.abs(dx) < Math.abs(dy) * 1.2) { tch = null; return; } tch.on = 1; } tch.dx = dx;
      const L = dx < 0, can = L ? st >= (SL[cur].n || 1) && cur < N - 1 : st === 1 && cur > 0, k = L ? cur + 1 : cur - 1; tch.k = can ? k : null; const w = X.w + 20, d = can ? dx : dx * .12;
      [cur - 1, cur, cur + 1].forEach(q => { const s = SE[q]; if (!s) return; if (q !== cur) paint(q); s.classList.toggle('d-mv', q === cur || q === k); s.style.transition = 'none'; s.style.transform = `translateX(${d + (q - cur) * w}px)`; }); }, { passive: true });
    const tend = () => { if (!tch) return; const c = tch; tch = null; if (!c.on) return; swiped = Date.now(); const v = Math.abs(c.dx) / Math.max(1, Date.now() - c.t), ok = Math.abs(c.dx) > X.w * .22 || (Math.abs(c.dx) > 40 && v > .35);
      void lst.offsetWidth; [cur - 1, cur, cur + 1].forEach(q => { if (SE[q]) SE[q].style.transition = SE[q].style.transform = ''; }); if (ok) { if (c.dx < 0) { if (cur < N - 1 || st < (SL[cur].n || 1)) next(); } else prev(); } };
    lst.addEventListener('touchend', tend, { passive: true }); lst.addEventListener('touchcancel', tend, { passive: true });
    // 왼쪽 끝에 마우스를 대면 목차
    if (matchMedia('(hover:hover)').matches) { $('.d-edge').addEventListener('mouseenter', () => tocOpen(true)); toc.addEventListener('mouseleave', () => tocOpen(false)); }
    ov.addEventListener('click', e => { const t = e.target; if (swiped && Date.now() - swiped < 350) return;
      if (t.closest('.d-lx2')) return close(); if (t.closest('.d-lf')) return fs(); if (t.closest('.d-ltoc,.d-edge')) return tocOpen(!toc.classList.contains('d-open'));
      if (t.closest('.d-lp')) return prev(); if (t.closest('.d-ln2')) return next();
      const g = t.closest('[data-go]'); if (g) return go(+g.dataset.go);
      const s = t.closest('[data-st]'); if (s) return setStep(+s.dataset.st);
      if (toc.classList.contains('d-open')) { if (!t.closest('.d-toc')) tocOpen(false); return; }
      if (t.closest('.d-lst') && !t.closest('button,.d-play')) next(); });
    const lay = () => { const m = measure(); if (!m.w || (X && m.w === X.w && m.h === X.h)) return; X = m; SE.forEach((e, k) => { if (e._d) { e.firstElementChild.innerHTML = ''; e._d = 0; delete hooks[k]; } }); if (cur >= 0) { clearT(); paint(cur); stepIn(cur, st); paint(cur + 1); paint(cur - 1); } };
    const ro = new ResizeObserver(lay); lay(); ro.observe(lst);
    go(Math.max(0, (o.start || 1) - 1)); setTimeout(() => { if (!dead) document.documentElement.classList.add('jdd-on'); }, 340); ov.focus({ preventScroll: true }); if (!o.nofs) try { if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); } catch (e) {}
    ov._t = { go, setStep, next, prev, close, get cur() { return cur; }, get st() { return st; }, N, n: i => SL[i].n || 1 };
  }

  /* 글자 맞춤: 알약 · 단추 · 이름표는 높이 = 줄 높이, 글자만 --pt 로 살짝 내림 (글자 크기 비례 → 배율이 바뀌어도 같은 비율) */
  const CSS = () => `/* 뒤 화면은 쉬게 함 (장 넘김이 끊기지 않게) */html.jdd-on body>*:not(.jdd){visibility:hidden!important}
.jdd{--a:#F2A93B;--ink:#17324D;--red:#D1431C;--pt:0em;${Object.entries(DK.vars).map(([k, v]) => '--' + k + ':' + v).join(';')};position:fixed;inset:0;z-index:2147483000;background:#07080e;color:#fff;display:flex;flex-direction:column;padding:8px 12px;gap:8px;font-family:${F};font-size:16px;line-height:1.5;animation:ddIn .32s ease both;overflow:hidden;overscroll-behavior:contain;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none}
.jdd.d-bye{animation:ddOut .26s ease both}@keyframes ddIn{from{opacity:0}to{opacity:1}}@keyframes ddOut{to{opacity:0}}
.jdd *{box-sizing:border-box}.jdd .d-nw{white-space:nowrap;word-break:keep-all}.jdd b{font-weight:800}.jdd i,.jdd em{font-style:normal}
.jdd button{font-family:inherit}.jdd :focus-visible{outline:3px solid var(--a);outline-offset:3px}
.jdd .d-lt{display:flex;align-items:center;gap:10px;min-height:34px;padding:0 4px}.jdd .d-lt>b{font-size:14px;color:#dfe2ef}
.jdd .d-lch{font-size:13px;font-weight:800;color:var(--a);margin-right:auto;overflow:hidden;text-overflow:ellipsis;min-width:0}.jdd .d-lpg{font-size:13px;font-weight:800;color:#c9cde0;font-variant-numeric:tabular-nums}
.jdd .d-lb{all:unset;cursor:pointer;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;color:#c9cde0;font-size:15px;flex:none}.jdd .d-lb:hover{background:#ffffff14}
.jdd .d-lnv{display:flex;align-items:center;gap:12px;min-height:40px}.jdd .d-seg{flex:1;display:flex;gap:4px;min-width:0}
.jdd .d-seg button{all:unset;cursor:pointer;position:relative;height:24px;flex-basis:0;min-width:6px;display:flex;align-items:center}.jdd .d-seg button::before{content:"";position:absolute;left:0;right:0;top:10px;height:4px;border-radius:4px;background:#ffffff1f}.jdd .d-seg button:hover::before{background:#ffffff4d}
.jdd .d-seg i{position:relative;height:4px;border-radius:4px;background:var(--a);width:0;transition:width .35s ease}
.jdd .d-lbn{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:40px;line-height:40px;padding:0 18px;border-radius:999px;color:#c9cde0;font-weight:800;font-size:14.5px;white-space:nowrap;flex:none}.jdd .d-lbn:hover{background:#ffffff10}.jdd .d-lbn.d-p{color:#0b0c14;background:var(--a);min-width:92px}.jdd .d-lbn.d-p:hover{filter:brightness(1.08)}.jdd .d-lbn:disabled{opacity:.3;cursor:default;background:none}
.jdd .d-lb:focus-visible,.jdd .d-lbn:focus-visible,.jdd .d-seg button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.jdd .d-sdt{display:flex;gap:5px;flex:none}.jdd .d-sdt i{width:8px;height:8px;border-radius:50%;background:#ffffff2e;transition:background .25s}.jdd .d-sdt i.d-on{background:var(--a)}
.jdd .d-lst{flex:1;min-height:0;position:relative;overflow:hidden;overflow:clip;border-radius:18px;cursor:pointer;touch-action:pan-y pinch-zoom}
/* 장 넘김: 옆에서 스르륵 밀려 들어옴 */
.jdd .d-ls{position:absolute;inset:0;overflow:hidden;overflow:clip;visibility:hidden;transform:translateX(calc(100% + 20px));transition:transform .6s cubic-bezier(.33,.9,.3,1),visibility 0s .6s;color:var(--ink)}
.jdd .d-ls.d-past{transform:translateX(calc(-100% - 20px))}.jdd .d-ls.d-mv{visibility:visible;transition:transform .6s cubic-bezier(.33,.9,.3,1)}.jdd .d-ls.d-cur{transform:none}.jdd .d-ls.d-mv{will-change:transform}.jdd.d-sl .d-ls *{animation-play-state:paused!important}
.jdd .d-sg{position:absolute;transform-origin:0 0;font-size:44px;line-height:1.4;word-break:keep-all}
@media(max-height:480px) and (orientation:landscape){.jdd{padding:3px 8px;gap:3px}.jdd .d-lt{min-height:26px}.jdd .d-lb{height:26px}.jdd .d-lnv{min-height:28px}.jdd .d-lbn{height:28px;line-height:28px;font-size:13px}}
/* 목차 */
.jdd .d-edge{position:absolute;left:0;top:0;bottom:0;width:26px;z-index:5;display:flex;align-items:center}.jdd .d-edge span{writing-mode:vertical-rl;font-size:12px;line-height:18px;font-weight:800;color:#17324D;background:#fffffff0;padding:10px 0;width:18px;border-radius:0 7px 7px 0;box-shadow:0 2px 8px #0003;letter-spacing:.1em;display:flex;align-items:center;justify-content:center}
.jdd .d-toc{position:absolute;left:0;top:0;bottom:0;width:340px;max-width:86%;z-index:6;background:#0e1120f7;padding:14px 10px 20px;overflow:auto;transform:translateX(-102%);visibility:hidden;transition:transform .32s cubic-bezier(.3,.9,.3,1),visibility 0s .32s;box-shadow:8px 0 30px #0008;cursor:default;scrollbar-width:thin;scrollbar-color:#ffffff33 transparent;overscroll-behavior:contain}
.jdd .d-toc.d-open{transform:none;visibility:visible;transition:transform .32s cubic-bezier(.3,.9,.3,1)}
.jdd .d-toc h3{margin:14px 8px 4px;font-size:13px;line-height:20px;font-weight:800;color:var(--a)}.jdd .d-toc h3:first-child{margin-top:2px}
.jdd .d-toc button{all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:7px 8px;border-radius:9px;font-size:14.5px;line-height:20px;color:#d9ddec;word-break:keep-all}.jdd .d-toc button i{flex:none;width:24px;text-align:right;font-size:12.5px;color:#8b90a8;font-variant-numeric:tabular-nums}.jdd .d-toc button:hover{background:#ffffff14}.jdd .d-toc button.d-on{background:#ffffff22;color:#fff;font-weight:800}.jdd .d-toc button:focus-visible{outline:2px solid #fff;outline-offset:-2px}
/* 공통 글 */
.jdd .d-av{position:absolute;left:0;top:0;overflow:visible}.jdd .d-pc{display:block;overflow:visible}
.jdd .d-hh{position:absolute;left:100px;top:58px;margin:0;font-size:92px;line-height:1.2;font-weight:800;letter-spacing:-.045em;color:var(--ink);z-index:3}.jdd .d-dk .d-hh{color:#fff}.jdd .d-dk .d-sg{color:#fff}
.jdd .d-hs{position:absolute;left:104px;top:176px;margin:0;font-size:42px;line-height:1.4;font-weight:500;color:var(--ink);z-index:3}.jdd .d-dk .d-hs{color:#dfe6ff}
.jdd .d-p .d-hh{left:60px;right:56px;top:52px;font-size:82px;text-wrap:balance}.jdd .d-p .d-hs{left:62px;right:56px;top:258px;font-size:42px}
.jdd .d-say{position:absolute;min-height:216px;background:#fff;color:var(--ink);z-index:4;text-align:center}.jdd .d-say p{position:absolute;left:0;right:0;top:0;height:216px;margin:0;display:flex;align-items:center;justify-content:center;font-size:62px;line-height:1.35;font-weight:500;letter-spacing:-.03em}.jdd .d-say p span{max-width:1760px;text-wrap:balance}.jdd .d-say b{color:var(--red);white-space:nowrap}
.jdd .d-p .d-say{min-height:310px}.jdd .d-p .d-say p{height:310px;font-size:56px;padding:0 50px}
.jdd [data-b]{opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s .35s}.jdd [data-b].d-on{opacity:1;visibility:visible;transition:opacity .35s ease}.jdd .d-say p[data-b]:not(.d-on){transition:none}
.jdd .d-at{position:absolute;transform:translate(-50%,-50%);z-index:2;text-align:center;width:max-content}.jdd .d-at.d-l{transform:translate(0,-50%);text-align:left}.jdd .d-at.d-f{z-index:1}
.jdd .d-lb1{display:inline-flex;align-items:center;justify-content:center;height:62px;line-height:62px;padding:1.2px 22px 0;background:#fff;color:var(--ink);font-size:38px;box-shadow:0 5px 12px #0b1b2b38}
.jdd .d-lb1.d-r{background:#D1431C;color:#fff}.jdd .d-lb1.d-g{background:#24704A;color:#fff}.jdd .d-lb1.d-b{background:#1D5FB0;color:#fff}.jdd .d-lb1.d-y{background:#F6C945}.jdd .d-lb1.d-k{background:var(--ink);color:#fff}.jdd .d-lb1.d-big{height:92px;line-height:92px;font-size:58px;padding:var(--pt) 34px 0}
.jdd .d-p .d-lb1{font-size:40px}.jdd .d-p .d-lb1.d-big{font-size:54px;height:88px;line-height:88px;padding:var(--pt) 26px 0}
.jdd .d-no{display:inline-flex;align-items:center;justify-content:center;width:76px;height:76px;line-height:76px;border-radius:50%;background:var(--ink);color:#fff;font-size:46px;font-weight:800;padding-top:0}
.jdd .d-t1{font-size:58px;font-weight:800;line-height:1.3;letter-spacing:-.03em}.jdd .d-t2{font-size:40px;font-weight:500;line-height:1.45}.jdd .d-t0{font-size:96px;font-weight:800;line-height:1.15;letter-spacing:-.045em}
.jdd .d-ic{display:block;width:96px;height:96px;object-fit:contain;filter:drop-shadow(0 5px 6px #0b1b2b4d)}.jdd .d-ic.d-x{width:150px;height:150px}.jdd .d-ejb{display:block;width:96px;height:96px;object-fit:contain}
.jdd .d-bt{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:92px;line-height:92px;padding:var(--pt) 38px 0;background:#fff;color:var(--ink);font-size:42px;font-weight:800;white-space:nowrap;border-radius:12px;box-shadow:0 7px 0 #0b1b2b33;transition:transform .12s,box-shadow .12s,background .2s}.jdd .d-bt:hover{transform:translateY(-3px);box-shadow:0 10px 0 #0b1b2b33}.jdd .d-bt:active{transform:translateY(5px);box-shadow:0 2px 0 #0b1b2b33}.jdd .d-bt.d-k{background:var(--ink);color:#fff}.jdd .d-bt.d-y{background:#F6C945}.jdd .d-bt.d-r{background:#D1431C;color:#fff}.jdd .d-bt.d-on{background:var(--ink);color:#fff}.jdd .d-bt:focus-visible{outline:5px solid #fff;outline-offset:4px}
.jdd .d-play{cursor:default}.jdd .d-row{display:flex;align-items:center;justify-content:center;gap:28px}.jdd .d-col{display:flex;flex-direction:column;align-items:center;gap:16px}
/* 카드 묶음 (둘 ~ 여섯) */
.jdd .d-cds{position:absolute;left:100px;right:100px;top:210px;bottom:270px;display:flex;gap:36px;z-index:2}.jdd .d-cd{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#fff;color:var(--ink);padding:30px 26px;box-shadow:0 8px 20px #0b1b2b33;text-align:center}
.jdd .d-sg:not(.d-p) .d-cd .d-tx{min-height:176px}.jdd .d-cd .d-t1{font-size:52px}.jdd .d-cd .d-t2{font-size:38px}.jdd .d-p .d-cds{left:60px;right:60px;top:300px;bottom:370px;flex-direction:column;gap:24px}.jdd .d-p .d-cd{flex-direction:row;justify-content:flex-start;gap:34px;padding:20px 36px;text-align:left}.jdd .d-p .d-cd .d-tx{flex:1;min-width:0}.jdd .d-p .d-cd .d-t1{font-size:50px}.jdd .d-p .d-cd .d-t2{font-size:40px}
/* 지도 장 */
.jdd .d-band{position:absolute;background:#111418;z-index:2}.jdd .d-mp .d-hh{top:38px;font-size:78px}.jdd .d-bsub{position:absolute;right:80px;top:62px;margin:0;font-size:38px;line-height:1.4;color:#d8dde6;z-index:3}.jdd .d-p .d-hh{z-index:3}.jdd .d-mp .d-p .d-hh{top:38px;font-size:68px;height:154px;display:flex;align-items:center}
.jdd .d-mbx{position:absolute;overflow:hidden;background:#b9a467;z-index:1}.jdd .d-mw{position:absolute;left:0;top:0;width:2048px;height:2048px;transform-origin:0 0;will-change:transform}.jdd .d-mw img{position:absolute;inset:0;display:block}
.jdd .d-pin{position:absolute;left:0;top:0;width:0;height:0;will-change:transform;transition:opacity .35s ease;z-index:2}.jdd .d-pin[data-b]:not(.d-on){transition:opacity .35s ease,visibility 0s .35s}.jdd .d-pin.d-zt{z-index:3}
.jdd .d-pin>i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:#D8412F;border:6px solid #fff;box-shadow:0 0 0 3px #111418}.jdd .d-pin.d-b>i{background:#1D5FB0}.jdd .d-pin.d-on>i::after,.jdd .d-pin:not([data-b])>i::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:6px solid #D8412F;animation:ddPing 1.8s ease-out infinite}.jdd .d-pin.d-b>i::after{border-color:#1D5FB0!important}@keyframes ddPing{from{transform:scale(1);opacity:.9}to{transform:scale(3);opacity:0}}
.jdd .d-pl{position:absolute;left:0;top:0;overflow:visible}.jdd .d-pl path{stroke:#111418;stroke-width:4;fill:none}
.jdd .d-pt{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:12px;height:62px;line-height:56px;padding:1.4px 20px 0;background:#fff;border:3px solid #111418;font-size:36px;font-weight:800;color:#111418}.jdd .d-pin.d-b .d-pt{background:#1D5FB0;color:#fff;border-color:#1D5FB0}.jdd .d-pt em{display:inline-flex;align-items:center;justify-content:center;min-width:42px;height:42px;line-height:42px;padding:0 11px;border-radius:21px;background:#D8412F;color:#fff;font-size:28px;font-weight:800;margin-left:-6px}
.jdd .d-p .d-pt em{font-size:33px}.jdd .d-pf{position:absolute;transform:translate(-50%,-90%)}
.jdd .d-its{position:absolute;left:40px;width:500px;margin:0;padding:0;list-style:none;display:flex;flex-direction:column;justify-content:center;z-index:3}.jdd .d-its li{flex:1;display:flex;min-height:0;max-height:230px;border-bottom:3px solid #11141826}.jdd .d-its li:last-child{border-bottom:0}
.jdd .d-it{all:unset;cursor:pointer;flex:1;display:flex;align-items:center;gap:22px;padding:0 20px;color:#111418;border-radius:10px;transition:background .25s;box-sizing:border-box;min-width:0}.jdd .d-it>i{flex:none;width:66px;height:66px;line-height:66px;border-radius:50%;background:#111418;color:#fff;font-size:38px;font-weight:800;display:flex;align-items:center;justify-content:center;transition:background .25s}.jdd .d-it.d-now>i{background:#D8412F}.jdd .d-it.d-now{background:#D8412F14}.jdd .d-it span{min-width:0}.jdd .d-it b{display:block;font-size:44px;line-height:1.3;letter-spacing:-.03em}.jdd .d-it small{display:block;font-size:32px;line-height:1.35;font-weight:500;color:#3b4049}.jdd .d-it:hover{background:#1114180f}
.jdd .d-p .d-its{left:36px;width:1008px}.jdd .d-p .d-it b{font-size:44px}.jdd .d-p .d-it small{font-size:38px;line-height:1.25}.jdd .d-mft{position:absolute;left:40px;width:500px;margin:0;font-size:32px;line-height:1.4;color:#3b4049;display:flex;align-items:center;z-index:3;border-top:3px solid #111418}.jdd .d-p .d-mft{left:36px;width:1008px;font-size:36px}
/* 움직임 */
.jdd :is(.d-bob,.d-sway,.d-float,.d-hop,.d-glow,.d-wing,.d-in,.d-inr,.d-drop,.d-pop,.d-shake){transform-box:fill-box}
.jdd .d-cur .d-bob{animation:ddBob 3s ease-in-out infinite;transform-origin:50% 100%}@keyframes ddBob{50%{transform:translateY(-10px) rotate(-1.2deg)}}
.jdd .d-cur .d-sway{animation:ddSway 3.6s ease-in-out infinite;transform-origin:50% 100%}@keyframes ddSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}
.jdd .d-cur .d-float{animation:ddFl 2.8s ease-in-out infinite}@keyframes ddFl{50%{transform:translateY(-14px)}}
.jdd .d-cur .d-hop{animation:ddHop .9s ease-in-out infinite;transform-origin:50% 100%}@keyframes ddHop{0%,100%{transform:none}40%{transform:translateY(-26px)}}
.jdd .d-cur .d-glow{animation:ddGl 2.2s ease-in-out infinite;transform-origin:50% 50%}@keyframes ddGl{50%{transform:scale(1.16);opacity:.65}}
.jdd .d-cur .d-wing{animation:ddWg 1.1s ease-in-out infinite}.jdd .d-wing.d-l{transform-origin:100% 80%}.jdd .d-wing.d-r{transform-origin:0 80%}@keyframes ddWg{50%{transform:scaleY(.72)}}
.jdd .d-cur .d-in{animation:ddInL .9s cubic-bezier(.2,.8,.3,1) both}@keyframes ddInL{from{transform:translateX(-360px)}to{transform:none}}.jdd .d-cur .d-inr{animation:ddInR .9s cubic-bezier(.2,.8,.3,1) both}@keyframes ddInR{from{transform:translateX(360px)}to{transform:none}}
.jdd .d-cur .d-drop{animation:ddDr .7s cubic-bezier(.3,1.4,.5,1) both}@keyframes ddDr{from{transform:translateY(-260px);opacity:0}to{transform:none;opacity:1}}
.jdd .d-cur .d-pop{animation:ddPop .5s cubic-bezier(.3,1.6,.5,1) both;transform-origin:50% 100%}@keyframes ddPop{from{transform:scale(.2);opacity:0}to{transform:none;opacity:1}}
.jdd .d-cur .d-shake{animation:ddSh .5s ease}@keyframes ddSh{25%{transform:translateX(-14px)}50%{transform:translateX(12px)}75%{transform:translateX(-8px)}}
.jdd .d-cur [data-b]:not(.d-on) :is(.d-in,.d-inr,.d-drop,.d-pop){animation:none}
.jdd .d-dk .d-hh{color:var(--hd)}.jdd .d-say{background:var(--sb);color:var(--si)}.jdd .d-say b{color:var(--sr)}
.jdd .d-sh{display:block;overflow:hidden;border:10px solid #fff;box-shadow:0 8px 20px #0006;background:#222}.jdd .d-sh img,.jdd .d-cim img{display:block;width:100%;height:100%;object-fit:cover}
.jdd .d-ic.d-x{width:170px;height:170px}
.jdd .d-cds.d-full{bottom:80px}.jdd .d-p .d-cds.d-full{bottom:60px}.jdd .d-cd{background:var(--cb);color:var(--ci)}.jdd .d-cds.d-n5,.jdd .d-cds.d-n4{gap:28px}.jdd .d-sg:not(.d-p) .d-n4 .d-t1{font-size:46px}.jdd .d-sg:not(.d-p) .d-n5 .d-t1{font-size:42px}.jdd .d-sg:not(.d-p) .d-n5 .d-t2{font-size:34px}
.jdd .d-t2{text-wrap:balance}.jdd .d-cd .d-tx p{margin:0}.jdd .d-cd .d-tx p+p,.jdd .d-ac+p{margin-top:12px}.jdd .d-cim{position:relative;display:block;overflow:hidden;background:#222}.jdd .d-cd.d-ph{padding:0 0 30px;justify-content:flex-start;gap:22px}.jdd .d-cd.d-ph .d-cim{width:100%;flex:1;min-height:0}.jdd .d-cim img{position:absolute;inset:0}.jdd .d-cd.d-ph .d-tx{padding:0 18px;min-height:210px;flex:none}
.jdd .d-full.d-n2 .d-ic.d-x,.jdd .d-full.d-n3 .d-ic.d-x{width:230px;height:230px}.jdd .d-p .d-cd.d-ph{padding:0 26px 0 0;gap:34px}.jdd .d-p .d-cd.d-ph .d-cim{width:350px;flex:none;align-self:stretch;height:auto}.jdd .d-p .d-cd.d-ph .d-tx{padding:0;min-height:0;flex:1}.jdd .d-p :is(.d-n2,.d-n3) .d-cd .d-t1{font-size:56px}.jdd .d-p :is(.d-n2,.d-n3) .d-cd .d-t2{font-size:44px}.jdd .d-p .d-n5 .d-ic.d-x,.jdd .d-p .d-n4 .d-ic.d-x{width:140px;height:140px}
.jdd .d-tg{position:absolute;left:12px;top:12px;display:inline-flex;align-items:center;justify-content:center;height:50px;line-height:50px;padding:0 16px 1.4px;background:#111418e6;color:#fff;font-size:30px;font-weight:800;border-radius:8px}.jdd .d-p .d-tg{font-size:32px;padding-bottom:.6px}
.jdd .d-ac{display:inline-flex;align-items:center;justify-content:center;height:64px;line-height:64px;padding:var(--pt) 24px 0;margin-top:14px;border-radius:32px;background:var(--c);color:#fff;font-size:38px}.jdd .d-p .d-ac{font-size:40px;margin-top:10px}
/* 도감 */
.jdd .d-al{position:absolute;left:100px;top:216px;width:1010px;bottom:80px;display:grid;gap:22px;z-index:2}.jdd .d-al.d-c4{grid-template-columns:repeat(4,1fr)}.jdd .d-al.d-c3{grid-template-columns:repeat(3,1fr)}.jdd .d-al.d-c2{grid-template-columns:repeat(2,1fr)}
.jdd .d-al button{all:unset;cursor:pointer;position:relative;box-sizing:border-box;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;background:#ffffff14;border:6px solid transparent;transition:border-color .2s,background .2s,transform .15s;overflow:hidden}.jdd .d-al button:hover{background:#ffffff26}.jdd .d-al button.d-on{border-color:var(--a);background:#ffffff2e}.jdd .d-al button:focus-visible{outline:5px solid #fff}
.jdd .d-al img{width:132px;height:132px;object-fit:contain}.jdd .d-aph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.jdd .d-dt{position:absolute;left:1160px;right:100px;top:216px;bottom:80px;background:var(--cb);color:var(--ci);z-index:2;display:flex;flex-direction:column;box-shadow:0 8px 20px #0b1b2b33;text-align:center}.jdd .d-di{flex:none;display:flex;align-items:center;justify-content:center;padding-top:60px}.jdd .d-di .d-cim{width:100%;height:400px}.jdd .d-di:has(.d-cim){padding:0}.jdd .d-di.d-sm .d-cim{width:270px;height:270px;margin-top:56px}.jdd .d-di .d-ic.d-x{width:230px;height:230px}.jdd .d-dx{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px 34px 34px}.jdd .d-dx p{margin:0;text-wrap:balance}.jdd .d-dx .d-t1{font-size:56px}.jdd .d-dq{font-size:46px;line-height:1.35;font-weight:800;color:var(--cr)}.jdd .d-dx .d-t2{font-size:38px}
.jdd .d-p .d-al{left:50px;right:50px;width:auto;top:280px;bottom:auto;gap:14px}.jdd .d-p .d-al.d-m6{grid-template-columns:repeat(6,1fr)}.jdd .d-p .d-al.d-m5{grid-template-columns:repeat(5,1fr)}.jdd .d-p .d-al.d-m3{grid-template-columns:repeat(3,1fr)}.jdd .d-p .d-al button{height:172px}.jdd .d-p .d-al .d-tg{left:4px;top:4px;padding:0 10px .6px;height:44px;line-height:44px}
.jdd .d-p .d-dt{left:50px;right:50px;bottom:60px}.jdd .d-p .d-di:not(.d-sm) .d-cim{height:480px}.jdd .d-p .d-di.d-sm .d-cim{width:460px;height:460px}.jdd .d-p .d-di .d-ic.d-x{width:300px;height:300px}.jdd .d-p .d-dx .d-t1{font-size:62px}.jdd .d-p .d-dq{font-size:52px}.jdd .d-p .d-dx .d-t2{font-size:44px}
/* 차례 */
.jdd .d-fl{position:absolute;z-index:2;background:var(--cb);color:var(--ci);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:24px;box-shadow:0 8px 20px #0b1b2b33;text-align:center}.jdd .d-fl p{margin:0}.jdd .d-fl .d-t1{font-size:50px}.jdd .d-fl .d-t2{font-size:38px;margin-top:8px}.jdd .d-p .d-fl{flex-direction:row;justify-content:flex-start;gap:36px;padding:20px 40px;text-align:left}.jdd .d-p .d-fl .d-ic.d-x{width:150px;height:150px}.jdd .d-p .d-fl .d-tx{flex:1}.jdd .d-aw{color:var(--ink)}.jdd .d-dk .d-aw{color:#fff}
/* 보스 자리 */
.jdd .d-mk{transition:transform .85s cubic-bezier(.5,.05,.2,1)}.jdd .d-fc{transition:transform .6s ease}.jdd .d-tl{fill:#FF5A2E;fill-opacity:.62;stroke:#FFD0B8;stroke-width:8;animation:ddTl 1.1s ease-in-out infinite}@keyframes ddTl{50%{fill-opacity:.36}}.jdd .d-okz{fill:#4FD08A;fill-opacity:.5;stroke:#D7FFE8;stroke-width:8;stroke-dasharray:26 18}
.jdd .d-tn{font-size:92px;font-weight:800;text-anchor:middle;dominant-baseline:central;fill:#fff;stroke:#111418;stroke-width:14;paint-order:stroke}
.jdd .d-bn{position:absolute;z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:18px}.jdd .d-p .d-bn{gap:10px;transform:translateY(-50%)}.jdd .d-bn .d-t1{font-size:62px;line-height:1.2}.jdd .d-p .d-bn .d-t1{font-size:54px}
/* 확인 문제 */
.jdd .d-qz{position:absolute;left:100px;right:100px;top:216px;bottom:70px;z-index:2;display:flex;flex-direction:column;gap:40px}.jdd .d-qq{flex:1;display:flex;align-items:center;justify-content:center;gap:56px;background:var(--cb);color:var(--ci);padding:24px 60px;box-shadow:0 8px 20px #0b1b2b33}.jdd .d-qq p{margin:0;font-size:68px;line-height:1.35;font-weight:800;letter-spacing:-.03em;text-wrap:balance}
.jdd .d-qa{flex:none;display:flex;gap:36px}.jdd .d-qa button{all:unset;cursor:pointer;box-sizing:border-box;flex:1 1 0;height:150px;display:flex;align-items:center;justify-content:center;text-align:center;background:#fff;color:#17212C;font-size:50px;line-height:1.25;font-weight:800;letter-spacing:-.03em;border-radius:16px;box-shadow:0 8px 0 #0000003d;transition:transform .12s,background .25s,color .25s,opacity .25s}.jdd .d-qa button:hover{transform:translateY(-3px)}.jdd .d-qa button:focus-visible{outline:6px solid var(--a);outline-offset:4px}.jdd .d-qa .d-yes{background:#24704A;color:#fff}.jdd .d-qa .d-dim{opacity:.45}.jdd .d-qa .d-no0{background:#C23A17;color:#fff;animation:ddSh .5s ease}
.jdd .d-qr{flex:none;margin:0;height:110px;display:flex;align-items:center;justify-content:center;gap:18px;font-size:48px;font-weight:500;line-height:1.3;text-align:center;color:#fff}.jdd .d-qr b{color:var(--a);white-space:nowrap}
.jdd .d-p .d-qz{left:60px;right:60px;top:280px;bottom:50px;gap:34px}.jdd .d-p .d-qq{flex-direction:column;gap:30px;padding:30px 40px;text-align:center}.jdd .d-p .d-qq p{font-size:62px}.jdd .d-p .d-qa{flex-direction:column;gap:26px}.jdd .d-p .d-qa button{flex:none;height:138px;font-size:52px}.jdd .d-p .d-qr{height:150px;flex-wrap:wrap;column-gap:18px;row-gap:0;align-content:center}
/* 할 일 */
.jdd .d-td{position:absolute;left:100px;right:100px;top:226px;bottom:70px;display:flex;flex-direction:column;justify-content:space-evenly;z-index:2}.jdd .d-td button{all:unset;cursor:pointer;display:flex;align-items:center;gap:40px;padding:0 40px;height:136px;box-sizing:border-box;background:var(--cb);color:var(--ci);box-shadow:0 6px 14px #0b1b2b2e}.jdd .d-td button b{font-size:54px;line-height:1.25;letter-spacing:-.03em}.jdd .d-td i{flex:none}.jdd .d-ck{opacity:0;transition:opacity .2s}.jdd .d-td .d-on .d-ck{opacity:1}.jdd .d-td .d-on b{opacity:.55}.jdd .d-td button:focus-visible{outline:5px solid var(--a)}.jdd .d-p .d-td{left:60px;right:60px;top:300px;bottom:60px}.jdd .d-p .d-td button{height:auto;min-height:190px;gap:30px;padding:20px 34px}.jdd .d-p .d-td button b{font-size:52px}
.jdd .d-stn{all:unset;position:absolute;transform:translate(-50%,-50%);cursor:pointer;z-index:2;display:flex;flex-direction:column;align-items:center;transition:transform .15s}.jdd .d-stn:hover{transform:translate(-50%,-50%) scale(1.06)}.jdd .d-stn i{position:absolute;left:0;right:0;top:0;height:170px;line-height:170px;text-align:center;font-size:84px;font-weight:800;color:#fff}.jdd .d-stn b{display:inline-flex;align-items:center;height:62px;line-height:62px;padding:var(--pt) 22px 0;margin-top:4px;background:#fff;color:#17212C;font-size:40px;box-shadow:0 5px 12px #0b1b2b38}.jdd .d-stn:focus-visible{outline:5px solid #fff;outline-offset:6px}
.jdd .d-ctt{position:absolute;left:100px;top:120px;z-index:3}.jdd .d-ctt h2{margin:0;font-size:136px;line-height:1.16;font-weight:800;letter-spacing:-.05em}.jdd .d-ctt p{margin:26px 0 0;font-size:50px;font-weight:500;line-height:1.4}.jdd .d-p .d-ctt{left:64px;right:50px;top:96px}.jdd .d-p .d-ctt h2{font-size:122px}.jdd .d-p .d-ctt p{font-size:46px}
.jdd .d-cur .d-flk{animation:ddFlk .7s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}@keyframes ddFlk{0%,100%{transform:scale(1)}35%{transform:scale(.94,1.1)}70%{transform:scale(1.05,.93)}}
.jdd .d-cur .d-spin{animation:ddSpin 6s linear infinite}@keyframes ddSpin{to{transform:rotate(360deg)}}
.jdd .d-cur .d-mist{animation:ddMist 9s ease-in-out infinite}@keyframes ddMist{50%{transform:translateX(70px)}}
.jdd .d-cur .d-tw{animation:ddTw 2.4s ease-in-out infinite}@keyframes ddTw{50%{opacity:.25}}
${DK.css || ''}
@media(max-width:760px){.jdd{padding:6px 8px;gap:6px}.jdd .d-lt{gap:6px}.jdd .d-lt>b{display:none}.jdd .d-lnv{gap:8px}.jdd .d-lbn{padding:0 13px}.jdd .d-lbn.d-p{min-width:84px}.jdd .d-edge{display:none}.jdd .d-toc button{padding:9px 8px;font-size:15.5px}.jdd .d-lst{border-radius:14px}.jdd .d-sdt i{width:7px;height:7px}}
@media(prefers-reduced-motion:reduce){.jdd,.jdd *,.jdd *::after{animation:none!important;transition:none!important}}`;
  window.JamDDeck = { open, reg, slides: k => (REG[k] || {}).SL };
})();
