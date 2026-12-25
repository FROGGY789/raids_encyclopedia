/* 🏰 딥던전 화면 「지금 몇 층이에요?」 — field.js 가 딥던전 탭 · 에우레카 오르토스를 처음 열 때만 받아 부름
 *   window.JamFieldDd.mount(자리, { eo, S, save, BASE, VER, MAPURL }) · go(던전 키, 층)
 *   화면: 던전 고르기 → −/＋ · 층 적기 · 보스 얼굴 눈금 → 입구(0) · 층 · 보스 · 보상(끝 층 + 1) → 글로 자세히 보기
 *   짧은 글 · 그림 종류는 data/field/dd/<키>.json 의 보스 one · 기술 g/s/top · 마물 v/s/x · easy (긴 글은 그대로 「글로 자세히 보기」)
 *   그림 종류 g: 'cone' 하나 · 'a|b' 둘 중 하나 · 'a>b' 차례로 · 없으면 말로만
 *   저장: S.dk = 던전 · S.df = { 던전 키: 층 } (이 브라우저에만)
 */
(() => {
  'use strict';
  if (window.JamFieldDd) return;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KS = ['potd', 'hoh', 'pt'];
  const NM = { potd: ['망자의 궁전', 200, '1~60'], hoh: ['천궁탑', 100, '61~70'], pt: ['노르브란트 순례길', 100, '91~100'], eo: ['에우레카 오르토스', 100, '81~90'] };
  const VERB = { kill: '빨리 잡기', cut: '끊기', turn: '등 돌리기', away: '떨어지기', close: '붙기', avoid: '피해 가기', side: '앞 피하기', hide: '벽 뒤로', stop: '공격 멈추기', hp: 'HP 채우기', burst: '한 번에 잡기', nokb: '밀림 방지', item: '마토기 쓰기', dodge: '장판 피하기' };
  // 마토기 · 마과학기: [그림, 이름, 짧은 말]
  const POM = { 1: [27901, '함정 해제', '이 층 함정이 사라져요'], 2: [27902, '사이트로', '지도와 숨은 함정이 보여요'], 3: [27903, '자기 강화', '피해·회복 +30%'], 4: [27904, '방어 강화', '받는 피해 −40%'], 5: [27905, '보물상자 증가', '다음 층 상자가 늘어요'], 6: [27906, '적 감소', '다음 층 적이 줄어요'], 7: [27907, '적 대체', '다음 층 한 방이 미믹·만드라고라로'], 8: [27908, '저주 해제', '미믹의 저주를 풀어요'], 9: [27909, '운 상승', '이 층에서 상자가 더 잘 나와요'], 10: [27910, '적 변형', '몰려온 적을 개구리·닭으로'], 11: [27911, '마법 효과 해제', '층에 걸린 효과를 없애요'], 12: [27912, '만티코어 변신', '보스 말고는 한 방에'], 13: [27913, '서큐버스 변신', '보스전을 빨리 끝내요'], 14: [27916, '보물 탐지', '묻힌 보물이 보여요'], 15: [27914, '리레이즈', '먼저 쓰러진 한 명이 일어나요'], 16: [27915, '쿠리부 변신', '언데드에게 아주 세요'], 17: [27919, '적 약화', '이 층 적이 약해져요'], 18: [27917, '배니시', '적에게 안 들켜요'], 19: [27918, '적 석화', '이 층 적이 돌이 돼요'], 20: [27920, '슬로우가', '이 층 적이 느려져요'], 21: [27921, '대소용돌이', '이 층 적 HP가 한 자릿수로'], 22: [27922, '드레드노트 변신', '드레드노트로 변해요'], 36: [27923, '헤이스트', '파티가 10% 빨라져요'], 37: [27924, '정화의 부적', '상태 이상을 풀고 한 번 막아요'], 38: [27925, '순례의 인도', '다음 길에 광요 촛대가 나와요'] };
  const U = k => k === 'pt' ? '순례길' : '층', fl = (k, n) => k === 'pt' ? `제${n}순례길` : `${n}층`;
  const band = n => Math.ceil(n / 10) - 1;
  let C = null, N = null, K = 'potd', FL = 0, OPEN = null; // C = field.js 가 준 것 · N = 화면 · K = 던전 · FL = 층 · OPEN = 펼친 기술
  const DC = {}, DP = {};

  /* ---------- 자료 ---------- */
  function rng(s, max) {
    s = String(s == null ? '' : s);
    if (/전\s*구간/.test(s)) return [1, max];
    const m = s.match(/(\d+)\s*~\s*(\d+)?/); if (m) return [+m[1], m[2] ? +m[2] : max];
    const n = s.match(/\d+/); return n ? [+n[0], +n[0]] : [1, max];
  }
  function get(k) {
    if (DC[k]) return Promise.resolve(DC[k]);
    return DP[k] || (DP[k] = fetch(C.BASE + 'data/field/dd/' + k + '.json?v=' + C.VER).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(j => {
      if (k !== 'common') { j.max = +j.floors || 100; (j.dangers || []).forEach(d => { d.r = rng(d.floors, j.max); d.ns = String(d.name).split(/\s*·\s*/); }); }
      return (DC[k] = j);
    }).catch(e => { delete DP[k]; throw e; }));
  }
  const im = (f, alt, c) => `<img src="${C.BASE}assets/dd/${f}.webp?v=${C.VER}" alt="${esc(alt || '')}"${c ? ` class="${c}"` : ''} draggable="false" decoding="async">`;
  const mob = (p, alt) => `<img src="${C.BASE}assets/ddmob/${esc(p)}.webp?v=${C.VER}" alt="${esc(alt || '')}" draggable="false" decoding="async">`;
  const art = (j, n) => 'f-' + (j.easy.f0 + Math.max(0, Math.min(band(j.max), band(n))));
  const EXC = b => K === 'eo' && +b.floor === 99; // 투신 엑스칼리버 = 배경 없는 그림
  const bpic = (j, b) => EXC(b) ? `<span class="exc">${im(art(j, 99))}${im('x-12100', b.name)}</span>` : mob(b.ph[0], b.name);
  const bface = b => im('b-' + (EXC(b) ? 12100 : b.ph[0]));

  /* ---------- 기술 모양 그림: 빨강 = 위험 · 파랑 점 = 나 · 검은 얼굴 = 보스 (아래를 봄) ---------- */
  const R = 'fill="#f2684a" fill-opacity=".78"', R2 = 'fill="#f2684a" fill-opacity=".36"', FT = 'font-family="Pretendard Variable,Pretendard,sans-serif"';
  const B = (x = 50, y = 38, a = 0) => `<g transform="translate(${x} ${y})"><g transform="rotate(${a})"><path d="M-6 6h12L0 14z" fill="#1d1a2b"/></g><circle r="8.5" fill="#1d1a2b"/><path d="M-4-1l3 2M4-1l-3 2" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>`;
  const M = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#2456d6" stroke="#fff" stroke-width="2.4"/>`;
  const W = (a, b, c, d) => `<circle cx="${a}" cy="${b}" r="4.4" fill="#fff" fill-opacity=".7" stroke="#2456d6" stroke-width="1.8"/><path d="M${a} ${b}L${c} ${d}" stroke="#2456d6" stroke-width="3.2" stroke-linecap="round" stroke-dasharray=".1 6.4"/>`;
  const S = (x, y, r, a0, a1) => { const p = a => [(x + r * Math.sin(a * Math.PI / 180)).toFixed(1), (y - r * Math.cos(a * Math.PI / 180)).toFixed(1)], [ax, ay] = p(a0), [bx, by] = p(a1); return `M${x} ${y}L${ax} ${ay}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${bx} ${by}Z`; };
  const num = (x, y, n, o = 1, r = 12) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2684a" fill-opacity="${o}"/><text x="${x}" y="${y + 4.6}" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" ${FT}>${n}</text>`;
  const clip = x => `<g clip-path="url(#jdxA)">${x}</g>`, ar = (x, y, a, c = '#f2684a') => `<path d="M-7 0H6M1-5l6 5-6 5" transform="translate(${x} ${y}) rotate(${a})" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ci = (x, y, r, f = R) => `<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`, bar = (x, y, w, h, f = R) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${f}/>`;
  const add = (x, y, o) => `<circle cx="${x}" cy="${y}" r="7" fill="#1d1a2b"/><path d="M${x - 3} ${y - 1}h.1M${x + 3} ${y - 1}h.1" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>${o ? '' : `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#f2684a" stroke-width="2.4" stroke-dasharray="8 4"/>`}`;
  const ring = (x, y, a, b, f = R) => `<path d="M${x} ${y - a}a${a} ${a} 0 1 0 .1 0zM${x} ${y - b}a${b} ${b} 0 1 1-.1 0z" fill-rule="evenodd" ${f}/>`;
  const safe = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#cfe0ff" stroke="#2456d6" stroke-width="2"/>`;
  const box = (x, y, s, f = 'fill="#fff"') => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="2" ${f}/>`;
  const glow = (x, y) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#ffd84d" stroke="#fff" stroke-width="2.4"/>`;
  const cact = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-3.4" y="-8" width="6.8" height="16" rx="3.4" fill="#1c9a5f"/><path d="M-3-1h-4.4v-4M3 2h4.4v-4" fill="none" stroke="#1c9a5f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const cloud = (x, y, f = '#7c7693') => `<path d="M${x - 14} ${y + 6}a6.5 6.5 0 0 1 1-13 9 9 0 0 1 17-2 7.5 7.5 0 0 1 9 15z" fill="${f}" stroke="#fff" stroke-width="2"/>`;
  const rot = (cx, cy, r, a0, a1, c) => { const p = a => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)], [ax, ay] = p(a0), [bx, by] = p(a1); return `<path d="M${ax.toFixed(1)} ${ay.toFixed(1)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${bx.toFixed(1)} ${by.toFixed(1)}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><path d="M-4-4.6L3 0l-7 4.6" transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${a1 > a0 ? a1 : a1 + 180})" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const BL = '#2456d6';
  const four = (a, b, me) => { let o = ''; for (const [n, x, y] of [['f', 40, 58], ['b', 40, 14], ['l', 14, 36], ['r', 66, 36]]) for (let i = 0; i < 4; i++) { const cx = x + (i % 2) * 11, cy = y + (i > 1) * 11, hit = n === a || n === b, s = n === me[0] && i === me[1]; o += box(cx, cy, 10, hit ? R : s ? 'fill="#cfe0ff" stroke="#2456d6" stroke-width="1.6"' : R2); if (s) o += M(cx + 5, cy + 5); } return o + B(50, 46); };
  const drake = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-10-5l5 4M10-5l-5 4" stroke="#7a3df0" stroke-width="4.4" stroke-linecap="round"/><circle r="6.6" fill="#7a3df0" stroke="#fff" stroke-width="1.6"/><path d="M-3 5h6l-3 6z" fill="#7a3df0"/></g>`;
  const X = {
    cone: () => clip(`<path d="${S(50, 38, 80, 125, 235)}" ${R}/>`) + B() + W(56, 68, 82, 30) + M(82, 30),
    coneb: () => clip(`<path d="${S(50, 46, 80, 125, 235)}" ${R}/>`) + B(50, 46) + W(64, 64, 52, 22) + M(50, 20),
    circ: () => ci(50, 40, 25) + B(50, 38) + W(54, 58, 72, 82) + M(72, 82),
    circ3: () => ci(50, 26, 17) + ci(24, 56, 17) + ci(76, 56, 17) + B(50, 24) + add(24, 56, 1) + add(76, 56, 1) + W(50, 40, 50, 82) + M(50, 82),
    don: () => clip(ring(50, 40, 70, 16)) + B(50, 40) + W(80, 74, 60, 52) + M(59, 51),
    donb: () => clip(ring(50, 40, 70, 17)) + '<circle cx="50" cy="40" r="12.5" fill="#5aa8ff" fill-opacity=".75"/>' + B(50, 38) + M(58, 50),
    ring: () => ring(62, 60, 24, 13) + B(42, 24) + W(62, 82, 28, 66) + M(27, 66),
    ringd: () => clip(ring(50, 50, 70, 27) + ci(50, 50, 14)) + `<circle cx="50" cy="50" r="20.5" fill="none" stroke="#cfe0ff" stroke-width="10"/>` + W(82, 74, 66, 63) + M(65, 63),
    ringz: () => clip(ring(50, 50, 48, 36) + ci(50, 50, 15)) + B(50, 24) + W(50, 56, 72, 62) + M(72, 63),
    rings: () => clip(ring(18, 52, 32, 12) + ring(82, 52, 32, 12)) + W(74, 76, 50, 78) + M(50, 80) + B(50, 24),
    spot: () => ci(63, 66, 16) + B(50, 32) + W(63, 66, 30, 70) + M(29, 70),
    many: () => ci(28, 40, 11) + ci(70, 30, 11) + ci(76, 60, 11) + ci(34, 72, 11) + W(34, 70, 54, 52) + M(55, 51),
    leave: () => `<path d="M34 50c10-10 36-6 38 10s-18 20-32 16-18-14-6-26z" ${R}/>` + B(50, 28) + W(54, 64, 20, 72) + M(19, 72),
    drop: () => `<circle cx="50" cy="50" r="45.2" fill="none" stroke="#2456d6" stroke-width="3" stroke-dasharray="6 6"/>` + ci(78, 68, 13) + ci(62, 84, 9, R2) + B(50, 36) + W(76, 66, 42, 68) + M(41, 68),
    line: () => clip(bar(36, 38, 28, 70)) + B(50, 34) + W(56, 66, 80, 60) + M(81, 60),
    lane: () => clip(bar(38, 0, 24, 100)) + ar(50, 22, 90, '#fff') + ar(50, 78, 90, '#fff') + W(50, 52, 78, 52) + M(80, 52),
    dash: () => clip(bar(34, 14, 32, 90)) + B(50, 18) + ar(50, 46, 90, '#fff') + W(54, 70, 82, 62) + M(83, 62),
    xl: () => clip(`<path d="M10 2l88 88-10 10L0 12zM98 12L10 100 0 90 88 2z" ${R}/>`) + W(38, 56, 26, 50) + M(20, 50),
    cross: () => clip(bar(38, 0, 24, 100) + bar(0, 34, 100, 24)) + B(50, 45) + W(66, 64, 78, 76) + M(77, 75),
    half: () => clip(bar(50, 0, 60, 100)) + B(50, 40) + W(66, 66, 28, 64) + M(27, 64),
    halfl: () => clip(bar(-10, 0, 60, 100)) + B(50, 40) + W(34, 66, 72, 64) + M(73, 64),
    halfv: () => clip(bar(0, 50, 100, 60)) + B(50, 44) + ar(50, 72, 90, '#fff') + W(68, 66, 70, 26) + M(70, 24),
    harm: () => clip(bar(50, 0, 60, 100)) + B(50, 40) + glow(68, 44) + W(64, 68, 28, 64) + M(27, 64),
    arm: () => clip(`<path d="${S(50, 46, 80, 157, 382)}" ${R}/><path d="${S(50, 46, 80, 130, 157)}" ${R}/>`) + B(50, 46) + glow(67, 50) + W(56, 72, 76, 28) + M(76, 26),
    q1: () => clip(`<path d="${S(50, 46, 80, -90, 180)}" ${R}/>`) + B(50, 46) + W(68, 62, 30, 66) + M(29, 66),
    q2: () => clip(`<path d="${S(50, 46, 80, -180, 90)}" ${R}/>`) + B(50, 46) + W(32, 62, 70, 66) + M(71, 66),
    qback: () => clip(`<path d="${S(50, 46, 80, 90, 360)}" ${R}/>`) + B(50, 46) + glow(66, 50) + W(66, 70, 74, 28) + M(74, 26),
    raid: () => '<circle cx="50" cy="50" r="46" fill="#f2684a" fill-opacity=".5"/>' + B(50, 34) + M(38, 68) + '<path d="M62 60v16M54 68h16" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M62 60v16M54 68h16" stroke="#1c9a5f" stroke-width="3.4" stroke-linecap="round"/>',
    kb: () => [[50, 14, -90], [24, 26, -145], [76, 26, -35], [14, 50, 180], [86, 50, 0]].map(a => ar(...a)).join('') + B(50, 42) + W(50, 60, 50, 84) + M(50, 78),
    kbf: () => B(50, 30) + [[18, 62], [82, 62], [28, 84], [72, 84], [14, 36], [86, 36]].map(([x, y]) => ci(x, y, 9)).join('') + W(50, 48, 50, 82) + ar(62, 58, 90) + ar(38, 58, 90) + M(50, 84),
    pushm: () => add(24, 62, 1) + add(76, 62, 1) + B(50, 30) + '<circle cx="50" cy="30" r="13" fill="none" stroke="#3b8cff" stroke-width="3"/>' + ar(34, 50, 135, '#3b8cff') + ar(66, 50, 45, '#3b8cff') + M(50, 52),
    wind: () => [[18, 34, 200], [82, 34, -20], [18, 70, 160], [82, 70, 20]].map(a => ar(...a)).join('') + B(50, 24) + '<ellipse cx="50" cy="66" rx="21" ry="14" fill="#e2c07a" stroke="#fff" stroke-width="2.4"/>' + M(50, 65),
    rock: () => '<ellipse cx="50" cy="60" rx="38" ry="24" fill="#e2c07a"/>' + B(50, 22) + '<path d="M33 72l5-18 12-6 13 5 5 19z" fill="#8f88a5" stroke="#fff" stroke-width="2"/>' + M(50, 60),
    pull: () => [[20, 30, 40], [80, 30, 140], [18, 68, -28], [82, 68, -152]].map(a => ar(...a)).join('') + ci(50, 50, 13) + W(50, 58, 50, 90) + M(50, 84),
    howl: () => clip(`<path d="${S(14, 50, 100, 25, 155)}" ${R}/>`) + B(18, 50, -90) + W(60, 60, 24, 72) + M(20, 72),
    hug: () => cloud(50, 80) + B(50, 32) + W(50, 62, 50, 50) + M(50, 51),
    gaze: () => '<path d="M22 34c14-18 42-18 56 0-14 18-42 18-56 0z" fill="#f2684a"/><circle cx="50" cy="34" r="8" fill="#fff"/><circle cx="50" cy="34" r="4" fill="#1d1a2b"/>' + M(50, 68) + ar(50, 84, 90, BL),
    add: () => B(50, 30) + add(28, 62) + add(72, 62) + W(50, 80, 64, 70) + M(50, 80),
    side: () => clip(`<path d="${S(50, 46, 80, 130, 230)}" ${R}/><path d="${S(50, 46, 80, -50, 50)}" ${R}/>`) + B(50, 46) + M(82, 48),
    mark: () => B(50, 28) + M(50, 72) + '<path d="M50 44l9 9-9 9-9-9z" fill="#8a4fe0" stroke="#fff" stroke-width="2"/>',
    tb: () => B(50, 28) + ar(50, 54, 90) + `<path d="M50 62l12 4v8c0 7-5 11-12 14-7-3-12-7-12-14v-8z" fill="${BL}" stroke="#fff" stroke-width="2.4"/>`,
    cut: () => B(50, 34) + '<rect x="22" y="58" width="56" height="10" rx="5" fill="#fff" stroke="#1d1a2b" stroke-width="2"/><rect x="24" y="60" width="32" height="6" rx="3" fill="#f2684a"/>' + `<path d="M40 78l24-30" stroke="${BL}" stroke-width="5" stroke-linecap="round"/>`,
    bomb: () => B(50, 28) + ci(50, 46, 24, R2) + '<circle cx="50" cy="52" r="9" fill="#3b8cff" stroke="#fff" stroke-width="2"/><path d="M55 45l4-5" stroke="#1d1a2b" stroke-width="2.6" stroke-linecap="round"/>' + M(50, 84) + ar(50, 70, -90, BL),
    bout: () => '<path d="M52 58c12-8 32-2 32 12s-22 16-32 12-12-16 0-24z" fill="#5aa8ff" fill-opacity=".7"/>' + `<g opacity=".3">${B(64, 66)}</g>` + W(56, 58, 36, 36) + B(32, 32) + M(24, 54),
    seq: () => num(28, 40, 1, .45) + num(70, 36, 2) + num(62, 72, 3) + W(50, 66, 34, 46) + M(30, 60),
    root: () => { let o = ''; for (let i = 0; i < 8; i++) o += `<path d="M72 68l${(26 * Math.cos(i * Math.PI / 4)).toFixed(1)} ${(26 * Math.sin(i * Math.PI / 4)).toFixed(1)}" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/>`; return clip(o) + ci(72, 68, 11) + B(44, 28) + W(66, 62, 26, 62) + M(25, 62); },
    chase: () => ci(24, 38, 11, 'fill="#f2684a" fill-opacity=".3"') + ci(37, 52, 11, 'fill="#f2684a" fill-opacity=".55"') + ci(53, 62, 12) + W(58, 64, 82, 62) + M(80, 62),
    walk: () => `<path d="M20 60c5-6 15-6 18 0M22 66c4-4 11-4 14 0M26 72c2-2 5-2 7 0" fill="none" stroke="#f2684a" stroke-width="3.6" stroke-linecap="round"/>` + B(50, 26) + W(34, 60, 74, 62) + M(74, 62) + `<path d="M84 56l7 6-7 6" fill="none" stroke="${BL}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    stop: () => B(50, 28) + '<circle cx="50" cy="64" r="17" fill="none" stroke="#8a4fe0" stroke-width="3" stroke-dasharray="6 4"/>' + `<path d="M45 57v14M55 57v14" stroke="${BL}" stroke-width="5" stroke-linecap="round"/>`,
    pin: () => clip(bar(0, 50, 100, 60, 'fill="#fff3a8"')) + B(50, 42) + '<circle cx="50" cy="74" r="13" fill="none" stroke="#8a4fe0" stroke-width="4"/>' + M(50, 74),
    stopr: () => B(50, 28) + '<circle cx="50" cy="66" r="17" fill="none" stroke="#e23b2a" stroke-width="4"/>' + `<path d="M45 59v14M55 59v14" stroke="${BL}" stroke-width="5" stroke-linecap="round"/>`,
    hide: () => clip(`<path d="M50 30L6 100h30L44 58h12l8 42h30z" ${R}/>`) + B(50, 26) + '<rect x="41" y="50" width="18" height="12" rx="2" fill="#7c7693"/>' + M(50, 76),
    tow: () => '<circle cx="50" cy="50" r="46" fill="#f2684a" fill-opacity=".42"/>' + B(50, 28) + `<circle cx="50" cy="68" r="15" fill="#cfe0ff" stroke="${BL}" stroke-width="3"/>` + M(50, 68),
    edge: () => [[50, 12], [88, 50], [50, 88], [12, 50]].map(([x, y]) => clip(ci(x, y, 17))).join('') + M(50, 50),
    cloud: () => cloud(30, 34) + cloud(68, 46, '#ffd84d') + B(50, 20) + W(40, 82, 66, 70) + M(67, 68) + ar(67, 56, -90, BL),
    orb: () => B(50, 24) + ci(68, 56, 17, R2) + '<circle cx="68" cy="56" r="8" fill="#f2684a" stroke="#fff" stroke-width="2"/>' + W(56, 64, 28, 74) + M(27, 74),
    orbc: () => B(50, 26) + '<circle cx="74" cy="48" r="8" fill="#f2684a" stroke="#fff" stroke-width="2"/>' + ar(60, 58, 145) + W(50, 64, 26, 78) + M(26, 78),
    orbs: () => '<circle cx="50" cy="50" r="46" fill="#f2684a" fill-opacity=".5"/><circle cx="28" cy="62" r="14" fill="#ebe7f5"/>' + [[28, 62, 1], [52, 46, 2], [76, 34, 3]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="9.5" fill="#fff" stroke="#1d1a2b" stroke-width="2"/><text x="${x}" y="${y + 4.4}" text-anchor="middle" font-size="12.5" font-weight="800" fill="#1d1a2b" ${FT}>${n}</text>`).join('') + M(28, 79),
    orbit: () => clip(ci(50, 14, 12) + ci(50, 86, 12) + ci(14, 50, 12) + ci(86, 50, 12)) + rot(50, 50, 33, 20, 68, '#f2684a') + rot(50, 50, 33, 200, 248, '#f2684a') + M(50, 50),
    far: () => ci(26, 32, 12) + clip(ci(26, 32, 26, R2) + ci(26, 32, 42, 'fill="#f2684a" fill-opacity=".18"')) + W(44, 50, 76, 78) + M(77, 79),
    teth: () => B(28, 28, -45) + '<path d="M36 36L76 76" stroke="#8a4fe0" stroke-width="3.4" stroke-dasharray="7 4"/>' + W(50, 66, 76, 80) + M(77, 78),
    pol: () => B(50, 30) + add(24, 62, 1) + add(76, 62, 1) + '<circle cx="50" cy="30" r="13" fill="none" stroke="#f0b400" stroke-width="3.4"/><circle cx="24" cy="62" r="12" fill="none" stroke="#3b8cff" stroke-width="3.4"/><circle cx="76" cy="62" r="12" fill="none" stroke="#f0b400" stroke-width="3.4"/>' + [[50, 58, 1], [24, 84, 2], [76, 84, 3]].map(([x, y, n]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="13" font-weight="800" fill="#1d1a2b" ${FT}>${n}</text>`).join(''),
    // 선인장 (순례길 60): 화살표 방향으로 움직이니, 바깥 큰 선인장에서 화살표 반대로 물러난 칸에 섬
    g1: () => gcact(1), g2: () => gcact(2),
    cell: () => { let o = ''; for (let i = 0; i < 9; i++) { const x = 21 + (i % 3) * 20, y = 21 + (i / 3 | 0) * 20, h = [1, 3, 8].includes(i); o += box(x, y, 18, h ? R : 'fill="#fff"') + (h ? cact(x + 9, y + 9, .8) : ''); } return o + M(50, 50); },
    cell3: () => { let o = ''; for (let i = 0; i < 25; i++) { const x = 18 + (i % 5) * 13, y = 18 + (i / 5 | 0) * 13; o += box(x, y, 12, (i % 5) < 3 && (i / 5 | 0) < 3 ? R : 'fill="#fff"'); } return o + cact(37, 37, 1.25) + W(50, 50, 70, 70) + M(76, 76); },
    spin: () => clip(`<path d="${S(50, 46, 80, 70, 125)}" ${R}/><path d="${S(50, 46, 80, 130, 185)}" ${R2}/>`) + B(50, 46) + rot(50, 46, 36, 95, 150, '#fff') + rot(50, 46, 19, -35, 48, BL) + M(38, 31),
    oct: () => clip([[270, 360, .3], [90, 180, .78], [0, 90, .78], [180, 270, .78]].map(([a, b, o]) => `<path d="${S(50, 50, 80, a + 1.5, b - 1.5)}" fill="#f2684a" fill-opacity="${o}"/>`).join('')) + [[30, 30, 1], [72, 74, 2], [72, 30, 3], [28, 74, 4]].map(([x, y, n]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" ${FT}>${n}</text>`).join('') + B(50, 48) + W(22, 56, 22, 42) + M(22, 40),
    gfb: () => four('f', 'b', ['r', 1]), glr: () => four('l', 'r', ['f', 2]),
    sw1: () => clip(bar(34, 0, 32, 100)) + B(50, 34) + '<path d="M50 52v18M45 56h10" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' + W(56, 80, 82, 62) + M(82, 61),
    sw2: () => clip(bar(0, 0, 33, 100) + bar(67, 0, 33, 100)) + B(50, 34) + '<path d="M18 42v18M13 46h10M82 42v18M77 46h10" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' + W(74, 76, 50, 74) + M(50, 74),
    mid: () => clip(bar(30, 0, 40, 100)) + B(50, 24) + W(54, 64, 82, 62) + M(83, 62),
    wings: () => clip(bar(0, 0, 32, 100) + bar(68, 0, 32, 100)) + B(50, 24) + W(80, 64, 50, 64) + M(50, 64),
    rows: () => { let o = ''; [2, 1, 3].forEach((n, i) => { for (let y = 0; y < 3; y++) o += box(21 + i * 20, 21 + y * 20, 18, n === 1 ? 'fill="#f2684a" fill-opacity=".3"' : R); o += `<text x="${30 + i * 20}" y="35" text-anchor="middle" font-size="14" font-weight="800" fill="#fff" ${FT}>${n}</text>`; }); return o + W(70, 70, 52, 70) + M(50, 70); },
    drag: () => clip(`<path d="${S(38, 20, 90, 135, 225)}" ${R}/>`) + drake(38, 20, 0) + '<path d="M50 62L42 28" stroke="#8a4fe0" stroke-width="2.6" stroke-dasharray="5 3"/>' + B(50, 68) + W(44, 44, 66, 22) + M(66, 21),
    dcone: () => clip(`<path d="${S(50, 24, 90, 130, 230)}" ${R}/>`) + drake(50, 24, 0) + W(56, 56, 80, 26) + M(80, 25),
    solo: () => clip(`<path d="${S(24, 24, 60, 150, 210)}" ${R2}/>`) + drake(24, 22, 0) + drake(76, 22, 0) + `<text x="24" y="52" text-anchor="middle" font-size="14" font-weight="800" fill="#c9402a" ${FT}>1</text><text x="76" y="48" text-anchor="middle" font-size="14" font-weight="800" fill="#c9402a" ${FT}>2</text>` + W(76, 66, 28, 68) + M(26, 68),
    gap: () => [20, 34, 64, 80].map(x => add(x, 34, 1) + ar(x, 52, 90)).join('') + W(66, 80, 50, 72) + M(49, 70),
    shapes: () => clip(`<path d="${S(22, 26, 34, 125, 235)}" ${R}/>` + bar(45, 30, 10, 40) + ring(78, 48, 19, 8)) + '<ellipse cx="22" cy="24" rx="7" ry="9" fill="#1d1a2b"/><rect x="43" y="17" width="14" height="14" rx="2" fill="#1d1a2b"/><circle cx="78" cy="48" r="7" fill="#1d1a2b"/>' + M(50, 82),
    icef: () => clip(bar(0, 0, 50, 100, 'fill="#f2684a" fill-opacity=".62"') + bar(50, 0, 50, 100, 'fill="#5aa8ff" fill-opacity=".62"') + bar(42, 30, 16, 80)) + B(50, 26) + `<path d="M22 34c6 6 8 9 8 13a8 8 0 0 1-16 0c0-3 2-5 4-7 1 2 2 3 3 3 1-3 0-6 1-9z" fill="#fff"/><path d="M78 34v18M70 38.500l16 9M86 38.500l-16 9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` + '<circle cx="76" cy="72" r="10.5" fill="none" stroke="#e2412a" stroke-width="3.4"/>' + M(76, 72),
    cw: () => ci(30, 32, 10) + ci(72, 34, 14) + ci(70, 72, 9) + B(50, 50) + rot(50, 50, 24, 215, 330, BL) + M(38, 72)
  };
  function gcact(n) { // 5칸 한 줄: 선인장이 → 로 (3−n)칸 가면 어디가 터지는지가 아니라, 어디에 설지를 보여 줌
    const c = [12, 28, 44, 60, 76]; let o = '';
    for (let y = 0; y < 3; y++) for (let i = 0; i < 5; i++) { const on = y === 1 && i === 3 - n; o += box(c[i], 28 + y * 16, 14.5, on ? 'fill="#cfe0ff" stroke="#2456d6" stroke-width="2"' : 'fill="#fff"'); }
    for (let i = 1; i < n; i++) o += `<text x="${c[3 - i] + 7.2}" y="56" text-anchor="middle" font-size="12" font-weight="800" fill="${BL}" ${FT}>${i}</text>`;
    return o + cact(67, 51, 1.05) + ar(82, 51, 0) + `<path d="M62 68H${c[3 - n] + 10}" stroke="${BL}" stroke-width="3.2" stroke-linecap="round"/><path d="M${c[3 - n] + 15} 63l-6 5 6 5" fill="none" stroke="${BL}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` + M(c[3 - n] + 7.2, 51) + `<text x="50" y="${90}" text-anchor="middle" font-size="13" font-weight="800" fill="${BL}" ${FT}>${n}칸</text>`;
  }
  const svg1 = t => X[t] ? `<svg class="dg" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#ebe7f5"/><circle cx="50" cy="50" r="45.2" fill="none" stroke="#cfc8e2" stroke-width="1.6"/>${X[t]()}</svg>` : '';
  const dg = t => { if (!t) return ''; const sq = t.includes('>'), p = t.split(/[|>]/); return p.length > 1 ? `<span class="dg2${sq ? ' sq' : ''}">${p.map(svg1).join(sq ? '<i></i>' : '')}</span>` : svg1(t); };

  /* ---------- 조각 ---------- */
  const OK = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="11" fill="#ffcf4a"/><path d="M6.5 11.400l3 3 6-6.6" fill="none" stroke="#1d1a2b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PLAY = '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.600v10.800c0 .5.6.8 1 .5l8-5.400a.6.6 0 0 0 0-1L5 2.100c-.4-.3-1 0-1 .5z" fill="currentColor"/></svg>';
  const intro = k => `<button type="button" class="intro" data-ddlec="${k}">${PLAY}처음이라면 · 소개 보기</button>`;
  const mobs = (j, n) => (j.dangers || []).filter(m => !m.all && m.r[0] <= n && m.r[1] >= n).sort((a, b) => (b.x | 0) - (a.x | 0) || (a.r[1] - a.r[0]) - (b.r[1] - b.r[0]));
  const nxBoss = (j, n) => j.bosses.find(b => +b.floor > n);
  // 보스 층에서 쓸 것 · 보통 층에서 쓸 것 (자료에 적힌 것만)
  function use(j, n) {
    const k = K, o = [], has = i => j.easy.pom.includes(i) && !(i === 15 && n >= (k === 'potd' ? 181 : k === 'hoh' ? 999 : 81));
    if (j.bosses.some(b => +b.floor === n)) { if (k === 'potd' && [10, 20].includes(n)) o.push(13); if (k === 'potd' && [100, 140].includes(n)) o.push(16); if (k === 'hoh') o.push(17); if (k === 'pt' && n === 80) o.push(37); if (k === 'pt') o.push(36); o.push(3, 4, 15); }
    else { if (k === 'potd' && n >= 191) o.push(16); o.push(2); if (k === 'hoh') o.push(18); o.push(1, 10); }
    return o.filter(has).slice(0, 4);
  }
  function tips(j, n) {
    const o = [], k = K;
    j.easy.rule.filter(r => r[0] === n || (r[2] && r[0] <= n)).forEach(r => o.push([null, r[0] === n ? r[1] : r[1].replace(/^여기부터 /, '')]));
    if (k === 'potd' && n < 200) o.push([n <= 30 ? 'c-b' : n <= 40 ? 'c-s' : 'c-g', `미믹은 ${n <= 30 ? '동' : n <= 40 ? '은' : '금'} 상자인 척해요`]);
    if (k === 'potd' && n >= 150) o.push(['t-mine', '벽에 붙은 함정도 있어요']);
    if (k === 'eo') o.push([null, '강적은 싸우지 말고 피해 가기']);
    o.push(['c-s', '은 상자는 HP 채우고 열기']);
    if (k === 'pt') o.push(['t-mine', '시작 방에는 함정이 없어요']);
    return o.slice(-3);
  }
  const pomLi = i => { const p = POM[i]; return `<li>${im('i-' + p[0])}<div><b>${p[1]}</b><span>${p[2]}</span></div></li>`; };
  const icoLi = t => `<li>${im(t.i)}<div><b>${esc(t.n)}</b><span>${esc(t.s)}</span></div></li>`;
  // 지도: 잘라 둔 그림 → 확대하면 큰 지도를 받아 덮음 (mapzoom.js)
  const mapc = (o, id) => `<div class="mpc" data-pz="dd-${K}-${id}" data-hi="${esc(o.m)}"><div data-pz-layer>${im(o.img, o.place + ' 지도')}<img class="hi" alt="" style="left:${(-o.l / 36 * 100).toFixed(2)}%;top:${(-o.t / 22.32 * 100).toFixed(2)}%" draggable="false" hidden><i class="pn" style="left:${o.px}%;top:${o.py}%"></i></div></div>`;
  const xy = o => `<span class="xyp">${o.x.toFixed(1)}, ${o.y.toFixed(1)}</span>`;

  /* ---------- 한 층은 이렇게 생겼어요 ---------- */
  function floorPic(j) {
    const e = j.easy, k = K, src = f => `${C.BASE}assets/dd/${f}.webp?v=${C.VER}`, a = [0, 0, 1, 1, 2, 2].map(i => src('f-' + (e.f0 + i))), ms = j.dangers.filter(m => !m.all), mp = i => `${C.BASE}assets/ddmob/${ms[i].ph[0]}.webp?v=${C.VER}`;
    const F = [['시작 방', k === 'hoh' || k === 'eo' ? '들어오면 여기예요' : '함정이 없어요'], ['마물 잡기', '잡을수록 장치가 켜져요'], ['함정', k === 'potd' ? '안 보여요 · 벽에 붙어 걷기' : '밟기 전엔 안 보여요'], ['상자', '금은 ' + (k === 'eo' ? '마과학기' : '마토기') + ', 은은 강화'], [e.beacon[0], '켜지면 다시 일어나요'], [e.beacon[1], '모두 모이면 다음 ' + (k === 'pt' ? '길' : '층')]];
    const Q = [[30, 250, 230, 150], [330, 250, 250, 150], [330, 30, 250, 150], [660, 250, 250, 150], [660, 30, 250, 150], [990, 140, 250, 150]];
    const rm = (r, i) => `<g clip-path="url(#jdxr${i})"><image href="${a[i]}" x="${r[0] - 40}" y="${r[1] - 6}" width="${r[2] + 240}" height="${r[3] + 12}" preserveAspectRatio="xMidYMid slice"/><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" fill="#0f0a18" fill-opacity=".28"/></g><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="16" fill="none" stroke="#e9b765" stroke-width="4"/>`;
    const co = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3a2d4a" stroke="#e9b765" stroke-width="4"/>`;
    const cir = (u, x, y, r, s = '#fff') => `<clipPath id="jdxc${x}${y}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><image href="${u}" x="${x - r * 1.35}" y="${y - r}" width="${r * 2.7}" height="${r * 2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#jdxc${x}${y})"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${s}" stroke-width="4"/>`;
    const nu = (n, r) => `<circle cx="${r[0] + 4}" cy="${r[1] + 4}" r="19" fill="#ffcf4a"/><text x="${r[0] + 4}" y="${r[1] + 11}" text-anchor="middle" font-size="20" font-weight="800" fill="#1d1a2b" ${FT}>${n + 1}</text>`, me = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="#2456d6" stroke="#fff" stroke-width="4"/>`;
    const body = co(256, 308, 78, 34) + co(438, 176, 34, 78) + co(576, 308, 88, 34) + co(768, 176, 34, 78) + '<path d="M906 308h192v-24h34v58h-226z" fill="#3a2d4a" stroke="#e9b765" stroke-width="4"/>' + Q.map(rm).join('') + Q.map((r, i) => nu(i, r)).join('')
      + [0, 1, 2, 3].map(i => me(118 + (i % 2) * 44, 306 + (i > 1) * 40)).join('') + cir(mp(0), 410, 325, 44) + cir(mp(1), 506, 325, 44)
      + cir(src('t-mine'), 395, 105, 38, '#f2684a') + cir(src('t-lure'), 512, 105, 38, '#f2684a') + cir(src('c-g'), 722, 325, 36, '#ffcf4a') + cir(src('c-s'), 800, 325, 30, '#b9cdf5') + cir(src('c-b'), 868, 325, 24, '#d9a27c')
      + `<image href="${src('k-r')}" x="752" y="60" width="72" height="86"/><image href="${src('k-p')}" x="1078" y="168" width="78" height="94"/>` + [0, 1, 2, 3].map(i => me(1062 + (i > 1) * 110, 198 + (i % 2) * 44)).join('');
    const L = [[145, 408], [455, 408], [455, -28], [785, 408], [785, -28], [1115, 82]];
    return `<h3 class="se flh">한 층은 이렇게 생겼어요</h3><div class="fp"><svg viewBox="0 -44 1270 514" role="img" aria-label="한 층 그림: ${F.map(f => f[0]).join(', ')}"><defs>${Q.map((r, i) => `<clipPath id="jdxr${i}"><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="16"/></clipPath>`).join('')}</defs>${body}</svg>${F.map((f, i) => `<div class="lb" style="left:${(L[i][0] / 12.7).toFixed(2)}%;top:${((L[i][1] + 44) / 5.14).toFixed(2)}%"><b>${f[0]}</b><span>${f[1]}</span></div>`).join('')}</div><ol class="fpl">${F.map((f, i) => `<li><i>${i + 1}</i><div><b>${f[0]}</b><span>${f[1]}</span></div></li>`).join('')}</ol>`;
  }

  /* ---------- 화면 ---------- */
  function view(j) {
    const k = K, n = FL, e = j.easy, END = j.max + 1;
    if (n === 0) {
      const t60 = k === 'potd' || k === 'pt';
      return `<section class="see">${im('h-' + k, '', 'bgi')}<div class="c"><div class="ent"><div>${mapc(e.quest, 'q')}<h3 class="se">${esc(e.quest.n)}</h3><p>${esc(e.quest.place)}${xy(e.quest)}</p><p>${esc(e.quest.npc)}</p></div><div>${mapc(e.entry, 'e')}<h3 class="se">들어가는 곳</h3><p>${esc(e.entry.place)}${xy(e.entry)}</p><p>${esc(e.entry.npc)}</p></div><div><ul>${e.need.concat('1~4명', `10${U(k)}마다 ${t60 ? '60분 · ' : ''}저장`).map(t => `<li>${OK}${esc(t)}</li>`).join('')}</ul><button type="button" class="gob" data-n="1">${fl(k, 1)}부터 볼까요?</button></div></div></div></section>
      ${floorPic(j)}
      <div class="low i${e.start.length ? '' : ' one1'}">${e.start.length ? `<div><h3 class="se">시작할 수 있는 층</h3><div class="gate">${e.start.map(s => `<button type="button" data-n="${s}">${im(art(j, s))}${fl(k, s)}</button>`).join('')}</div></div>` : ''}<div><h3 class="se">함정</h3><ul class="trs">${e.trap.map(icoLi).join('')}</ul></div></div>
      <div class="boxes"><h3 class="se">${k === 'eo' ? '마과학기' : '마토기'} — 금 상자에서 나와요</h3><ul class="po">${e.pom.map(pomLi).join('')}${e.third.map(icoLi).join('')}</ul></div>`;
    }
    if (n === END) return `<section class="see">${im(art(j, j.max), '', 'bgi')}<div class="c"><div class="shd"><h2 class="se">${esc(j.name)}에서 받는 것</h2></div><div class="pzs">${e.reward.map(r => `<div>${im(r.i)}<p><span>${r.f}${U(k)}${r.up ? '부터' : ''}</span><b>${esc(r.n)}</b><span>${esc(r.s)}</span></p></div>`).join('')}</div></div></section>`;
    const b = j.bosses.find(x => +x.floor === n), nb = nxBoss(j, n), mo = mobs(j, n);
    const left = nb ? `${nb.floor - n}${U(k)}` : '';
    const nxt = nb && (b || mo.length) ? `<div><h3 class="se">다음 보스</h3><button type="button" class="nxb" data-n="${nb.floor}">${bpic(j, nb)}<span><b>${esc(nb.name)}</b>${left} 남았어요</span></button></div>` : '<div></div>';
    const low = `<div class="low"><div><h3 class="se">지금 쓰면 좋아요</h3><ul class="us">${use(j, n).map(pomLi).join('')}</ul></div><div><h3 class="se">알아 두기</h3><ul class="kn2">${tips(j, n).map(t => `<li>${t[0] ? im(t[0]) : OK}<span>${esc(t[1])}</span></li>`).join('')}</ul></div>${nxt}</div>`;
    if (b) {
      const top = b.mech.filter(m => m.top).slice(0, 3); for (const m of b.mech) if (top.length < 3 && !top.includes(m)) top.push(m); top.sort((x, y) => b.mech.indexOf(x) - b.mech.indexOf(y)); const ot = b.mech.filter(m => !top.includes(m)), id = m => b.mech.indexOf(m), nm = m => esc(m.name || m.what), nm2 = m => nm(m).replace(/: (.+)$/, (a, t) => ': <span class="nb">' + t + '</span>');
      const o = OPEN != null && b.mech[OPEN];
      return `<section class="see">${im(art(j, n), '', 'bgi')}<div class="c bos"><div class="bp">${bpic(j, b)}</div><div><h2 class="se">${esc(b.name)}</h2><p class="key">${esc(b.one)}</p><div class="st3" style="--c:${top.length}">${top.map(m => `<button type="button" data-m="${id(m)}" aria-expanded="${OPEN === id(m)}">${m.g ? dg(m.g) : `<span class="say se">${esc(m.s)}</span>`}<b${m.g ? '' : ' class="sr"'}>${esc(m.s)}</b><span class="nm">${nm2(m)}</span></button>`).join('')}</div>${ot.length ? `<div class="oth">${ot.map(m => `<button type="button" data-m="${id(m)}" aria-expanded="${OPEN === id(m)}"${m.g ? '' : ' class="nd"'}>${dg(m.g)}<b>${nm(m)}</b><em>${esc(m.s)}</em></button>`).join('')}</div>` : ''}${o ? `<p class="cpt"><b>${nm(o)}</b>${esc(o.desc || '')} ${esc(o.how || '')}</p>` : ''}</div></div></section>` + low;
    }
    const mv = m => k === 'eo' && m.v === 'item' ? '마과학기 쓰기' : VERB[m.v];
    const bm = m => `<div class="bm${m.x ? ' d' : ''}"><button type="button" data-mob aria-expanded="false"><span class="p">${m.ph.map((p, i) => mob(p, m.ns[i] || m.name)).join('')}</span><span class="t"><b class="se">${mv(m)}</b><span>${esc(m.s)}</span><small>${esc(m.ns[0])}${m.ns.length > 1 ? ` 외 ${m.ns.length - 1}` : ''}</small></span></button><p class="cpt bx" hidden>${esc(m.why)} ${esc(m.how)}</p></div>`;
    return `<section class="see">${im(art(j, n), '', 'bgi')}<div class="c">${mo.length ? `<div class="shd"><h2 class="se">이 마물만 조심해요</h2></div><div class="big${mo.length === 1 ? ' one' : ''}" style="--n:${Math.min(4, mo.length)}">${mo.slice(0, 4).map(bm).join('')}</div>${mo.length > 4 ? `<div class="oth">${mo.slice(4).map(m => `<span class="mpl">${esc(m.ns[0])} · ${mv(m)}</span>`).join('')}</div>` : ''}` : `<div class="nom"><div><h3 class="se">따로 조심할<br>마물이 없어요</h3><p>상자를 모으면서 지나가요</p></div>${nb ? `<button type="button" class="nx" data-n="${nb.floor}">${bpic(j, nb)}<span>${left} 뒤 ${esc(nb.name)}</span></button>` : `<div class="nx">${im(art(j, n))}</div>`}</div>`}</div></section>` + low;
  }

  /* ---------- 글로 자세히 보기 (원래 있던 긴 글 전부) ---------- */
  const li = t => { t = (t || []).filter(Boolean); return t.length ? `<ul>${t.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''; };
  const nmOf = x => x && typeof x === 'object' ? x.name : x;
  const mo2 = (t, body) => body ? `<details class="more"><summary>${esc(t)}</summary><div class="lt">${body}</div></details>` : '';
  const item = i => `<div><b>${esc(i.name)}</b>${i.desc ? `<p>${esc(i.desc)}</p>` : ''}${li((i.tips || []).concat(i.warn ? ['주의: ' + i.warn] : []))}</div>`;
  function deep(j, c) {
    const u = j.unlock || {}, en = u.entry || u.entrance || {}, cur = ((c.unlock || {}).list || []).find(d => d.name === j.name) || {}, q = cur.quest || {};
    const need = [].concat(u.need || u.rules || []); const pre = (u.quest && u.quest.pre && u.quest.pre.name) || (q.prev || {}).name; if (pre && !need.some(t => String(t).includes(pre))) need.unshift(`퀘스트 「${pre}」 완료`);
    const more = (u.more || []).map(m => `「${nmOf(m.quest)}」${m.lv ? ` (레벨 ${m.lv})` : ''} — ${m.what}`); if (u.midway) more.push(`「${nmOf(u.midway.quest)}」 — ${u.midway.note}`);
    const at = (z, x, y) => [z, x != null ? `(${x}, ${y})` : ''].filter(Boolean).join(' ');
    const go = `<div><b>해금 퀘스트 「${esc(q.name || nmOf(u.quest))}」</b><p>${esc([q.lv ? `레벨 ${q.lv}` : '', at(q.place, q.x, q.y), q.npc].filter(Boolean).join(' · '))}</p></div><div><b>들어가는 곳</b><p>${esc([at([nmOf(en.zone), nmOf(en.place)].filter(Boolean).join(' '), en.x, en.y), nmOf(en.npc)].filter(Boolean).join(' · '))}</p></div>${need.length ? `<div><b>들어가려면</b>${li(need)}</div>` : ''}${more.length ? `<div><b>이어지는 퀘스트</b>${li(more)}</div>` : ''}${u.note ? `<div><p>${esc(u.note)}</p></div>` : ''}`;
    const bs = j.bosses.map(b => mo2(`${fl(j.key, b.floor)} ${b.name}`, (b.mech || []).map(m => `<div><b>${esc(m.name || m.what)}</b><p>${esc(m.desc || '')} ${esc(m.how || '')}</p></div>`).join('') + ((b.adds || []).length ? `<div><b>같이 나오는 쫄</b>${li(b.adds.map(a => a.name + (a.note ? ' — ' + a.note : '')))}</div>` : '') + ((b.tips || []).length || b.same ? `<div><b>요령</b>${li((b.same ? [`${fl(j.key, b.same)} 보스와 같은 기술을 써요.`] : []).concat(b.tips || []))}</div>` : ''))).join('');
    const dz = j.dangers.map(d => `<div><b>${esc(d.name)}</b> <span class="q">${esc(/층|순례길|구간|\(/.test(d.floors) ? d.floors : d.floors + U(j.key))}</span><p>${esc(d.why || '')} ${esc(d.how || '')}</p>${(d.skills || []).length ? `<p class="q">${d.skills.map(s => esc(s.name)).join(' · ')}</p>` : ''}</div>`).join('');
    const rw = r => `<div><b>${esc(r.name)}</b> <span class="q">${esc(r.kind || '')}</span><p>${esc(r.how)}</p></div>`;
    const sec = s => mo2(s.title, (s.items || []).map(item).join(''));
    const grp = (t, h) => `<details class="more all"><summary>${esc(t)}</summary><div class="in">${h}</div></details>`;
    return mo2('들어가는 법', go) + grp('보스 기술 전부', bs) + mo2('조심할 마물 전부', dz) + mo2('업적 · 칭호까지 받는 것 모두', j.rewards.map(rw).join('')) + (j.sections || []).map(sec).join('') + grp('딥던전 처음이라면', (c.unlock ? mo2('딥던전 네 곳', `<div><p>${esc(c.unlock.desc || '')}</p>${li((c.unlock.list || []).map(d => `${d.name} — 레벨 ${d.lv}, ${d.floors}층, 「${(d.quest || {}).name}」 ${(d.quest || {}).place || ''}`))}</div>`) : '') + (c.sections || []).map(sec).join('') + mo2('어느 던전에서나 받는 것', (c.rewards || []).map(rw).join('')));
  }
  function fillDeep(d) {
    const box = d.querySelector('.in'), k = K; if (d.dataset.k === k) return; d.dataset.k = k; box.innerHTML = '<p class="wait">받는 중…</p>';
    Promise.all([get(k), get('common')]).then(([j, c]) => { if (d.dataset.k === k) box.innerHTML = deep(j, c); }).catch(() => { d.dataset.k = ''; box.innerHTML = '<p class="wait">글을 못 받았어요. <button type="button" class="rt" data-re="deep">다시 받기</button></p>'; });
  }

  /* ---------- 그리기 ---------- */
  const q1 = s => N.querySelector(s);
  function ctl(j) {
    const k = K, n = FL, X = j.max + 1, ed = n === 0 || n === X, nu = q1('.num');
    q1('.ask').firstChild.textContent = k === 'pt' ? '지금 몇 번째 순례길이에요?' : '지금 몇 층이에요?';
    nu.classList.toggle('in', ed); nu.children[0].disabled = n === 0; nu.children[2].disabled = n === X;
    const ip = nu.querySelector('input'); ip.value = ed ? '' : n; ip.style.setProperty('--n', String(n).length); ip.hidden = ed; nu.querySelector('label span').textContent = U(k); nu.querySelector('label span').hidden = ed; const lb = nu.querySelector('label b'); lb.hidden = !ed; lb.textContent = n === 0 ? '입구' : '다 깼어요';
    const ps = v => 6 + v / X * 88, L = j.bosses, r = q1('.rul'), mny = L.length > 10;
    if (r.dataset.k !== k) {
      r.dataset.k = k; r.classList.toggle('mny', mny);
      r.innerHTML = `<button type="button" class="end e0" data-n="0">입구</button><button type="button" class="end e1" data-n="${X}">보상</button>${L.map(b => `<button type="button" class="bf" data-n="${b.floor}" style="left:${ps(b.floor).toFixed(2)}%" aria-label="${fl(k, b.floor)} ${esc(b.name)}">${bface(b)}</button>`).join('')}<div class="ln"><i></i></div>${L.filter((b, i) => !mny || i % 2).map(b => `<span class="tn" style="left:${ps(b.floor).toFixed(2)}%">${b.floor}</span>`).join('')}<input type="range" min="0" max="${X}" aria-label="층 고르기"><span class="kn"></span>`;
    }
    r.querySelector('.ln i').style.width = n / X * 100 + '%'; r.querySelector('.kn').style.left = ps(n) + '%';
    const ri = r.querySelector('input'); if (+ri.value !== n) ri.value = n; ri.setAttribute('aria-valuetext', n === 0 ? '입구' : n === X ? '보상' : fl(k, n));
    r.querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
  }
  function picks() { const i = KS.indexOf(K), g = q1('.dgs'); if (!g) return; const h = N.closest('.jfd'), tb = h && h.querySelector('.top2 [data-ddlec]'); if (tb) tb.dataset.ddlec = K; g.style.setProperty('--i', i); g.querySelectorAll('button').forEach(b => { const on = b.dataset.k === K; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  function draw() {
    const k = K, m = q1('.mn'); picks();
    if (!DC[k]) {
      N.classList.add('ld'); if (!m.firstChild) m.innerHTML = '<p class="wait">받는 중…</p>';
      get(k).then(() => { if (N && K === k) draw(); }).catch(() => { if (N && K === k) { N.classList.remove('ld'); m.innerHTML = '<p class="wait">자료를 못 받았어요. <button type="button" class="rt" data-re="1">다시 받기</button></p>'; } });
      return;
    }
    const j = DC[k]; N.classList.remove('ld'); FL = Math.max(0, Math.min(j.max + 1, FL | 0));
    ctl(j); m.innerHTML = view(j); if (window.JamPZ) window.JamPZ.restore(m); m.querySelectorAll('.mpc.pz-on').forEach(hiMap);
    const d = q1('.deep>details'); if (d.dataset.k && d.dataset.k !== k) { if (d.open) fillDeep(d); else { d.dataset.k = ''; d.querySelector('.in').innerHTML = ''; } }
  }
  function keep() { const s = C.S(); s.df = s.df && typeof s.df === 'object' ? s.df : {}; s.df[K] = FL; if (K !== 'eo') s.dk = K; C.save(); }
  function go(n) { FL = n; OPEN = null; draw(); keep(); }
  function pick(k, n) { const s = C.S(); K = k; FL = n != null ? n | 0 : ((s.df || {})[k] | 0); OPEN = null; draw(); keep(); }
  function hiMap(f) { const h = f.querySelector('.hi'); if (h && h.hidden) { h.onload = () => { h.hidden = false; }; if (!h.src) h.src = C.MAPURL(f.dataset.hi); } }
  function stuck() { if (!N || !N.isConnected) return; const c = q1('.ctl'); c.classList.toggle('stuck', c.offsetTop - c.parentNode.offsetTop > 1); }

  function click(e) {
    const t = e.target.closest('button'); if (!t || !N.contains(t)) return; const d = t.dataset;
    if (d.ddlec) return; // 소개 PPT = field.js 가 엶
    if (d.k) { if (d.k !== K) pick(d.k); }
    else if (d.re) { if (d.re === 'deep') fillDeep(t.closest('details')); else draw(); }
    else if (d.n != null) { go(+d.n); if (t.closest('.mn')) { const y = q1('.ask').getBoundingClientRect().top; if (y < 0) q1('.ask').scrollIntoView({ block: 'start' }); } }
    else if (d.d) go(FL + +d.d);
    else if (d.mob != null) { const c = t.nextElementSibling; c.hidden = !c.hidden; t.setAttribute('aria-expanded', !c.hidden); }
    else if (d.m != null) { OPEN = OPEN === +d.m ? null : +d.m; draw(); const b = q1(`[data-m="${d.m}"]`); if (b) b.focus({ preventScroll: true }); }
    else return;
    e.stopPropagation();
  }
  const typed = v => { const n = parseInt(v, 10); if (isNaN(n)) { draw(); return; } go(Math.max(0, Math.min(DC[K].max, n))); };
  const DGS = () => `<div class="dgs"><i class="rg" aria-hidden="true"></i>${KS.map(k => `<button type="button" data-k="${k}">${im('h-' + k)}<b class="se">${NM[k][0]}</b><span>${NM[k][1]}${U(k)} · 레벨 ${NM[k][2]}</span></button>`).join('')}</div>`;
  const PM = p => `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14${p ? 'M12 5v14' : ''}" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`;
  function build(eo) {
    const el = document.createElement('div'); el.className = 'jdx' + (eo ? ' eo' : ''); el.dataset.eo = eo ? 1 : '';
    el.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><clipPath id="jdxA"><circle cx="50" cy="50" r="46"/></clipPath></svg>${eo ? '' : DGS()}<h2 class="se ask"><span>지금 몇 층이에요?</span>${eo ? intro('eo') : ''}</h2><div class="stg"><div class="ctl"><div class="pick"><div class="num"><button type="button" data-d="-1" aria-label="한 층 앞으로">${PM(0)}</button><label><input inputmode="numeric" maxlength="3" aria-label="지금 몇 층이에요?"><span class="se"></span><b class="se" hidden></b></label><button type="button" data-d="1" aria-label="다음 층">${PM(1)}</button></div><div class="rul"></div></div></div><div class="mn"></div></div><div class="deep"><details class="more all"><summary>글로 자세히 보기</summary><div class="in"></div></details></div>`;
    el.addEventListener('click', click);
    el.addEventListener('input', e => { if (e.target.type === 'range') go(+e.target.value); e.stopPropagation(); });
    el.addEventListener('change', e => { if (e.target.matches('.num input')) typed(e.target.value); });
    el.addEventListener('keydown', e => { const t = e.target; if (!t.matches('.num input')) return; if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); go(FL + (e.key === 'ArrowUp' ? 1 : -1)); if (!t.hidden) t.focus(); else q1('.num button:not(:disabled)').focus(); } if (e.key === 'Enter') t.blur(); });
    el.addEventListener('focusin', e => { if (e.target.matches('.num input')) e.target.select(); });
    el.addEventListener('input', e => { if (e.target.matches('.num input')) e.target.style.setProperty('--n', Math.max(1, e.target.value.length)); });
    el.querySelector('.deep>details').addEventListener('toggle', e => { if (e.target.open) fillDeep(e.target); });
    el.addEventListener('jampz', e => { if (e.detail.k > 1 && e.target.dataset.hi) hiMap(e.target); });
    return el;
  }

  /* ---------- CSS (field.js 의 색 변수를 씀 · 사진 위 흰 칸은 어두운 화면에서도 흰 칸) ---------- */
  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif', SE = `"Gowun Batang",${F}`, INK = '#1d1a2b';
  const CSS = `
.jdx{color:var(--tx);font:500 15px/23px ${F};word-break:keep-all;overflow-wrap:break-word;--ln2:var(--ln);--red2:#d9472b}
.jdx button:where(:not(.pz-ct *,.pz-rs)){font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit;box-sizing:border-box}
.jdx img{display:block}.jdx :is(h1,h2,h3,h4,p,ul,ol){margin:0;padding:0}.jdx li{list-style:none}
.jdx .se{font-family:${SE};font-weight:700;letter-spacing:-.02em}
.jdx .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.jdx [hidden]{display:none!important}
.jdx :focus-visible{outline:3px solid var(--ac);outline-offset:3px;border-radius:8px}
.jdx .dg{display:block;width:100%;height:auto}
.jdx .wait{padding:40px 0;color:var(--sub)}.jdx .rt{height:32px;line-height:32px;padding:1.5px 14px 0;border-radius:99px;background:var(--tx);color:var(--bg);font-weight:700;font-size:13px}
.jfd .intro.intro{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;line-height:38px;padding:1.5px 17px 0;border:0;border-radius:999px;font:700 14.5px/38px ${F};white-space:nowrap;background:var(--tx);color:var(--bg);cursor:pointer;margin-left:auto;box-sizing:border-box}.jfd .intro svg{display:block;margin-top:-1.5px}
.jdx .dgs{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px;--g:10px}
.jdx .dgs .rg{position:absolute;z-index:2;top:-6px;bottom:-6px;left:-6px;width:calc((100% - 2*var(--g))/3 + 12px);border-radius:24px;border:3px solid var(--tx);pointer-events:none;transform:translateX(calc(var(--i,0)*(100% - 12px + var(--g))));transition:transform .28s cubic-bezier(.3,.9,.3,1)}
.jdx .dgs button{position:relative;height:74px;border-radius:18px;overflow:hidden;color:#fff;background:#222;display:block}.jdx .dgs img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .4s}.jdx .dgs button:hover img{transform:scale(1.04)}
.jdx .dgs button::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(20,14,34,.78),rgba(20,14,34,.42) 60%,rgba(20,14,34,.7))}.jdx .dgs .on::after{background:linear-gradient(90deg,rgba(20,14,34,.72),rgba(20,14,34,.1) 55%,rgba(20,14,34,.6))}
.jdx .dgs b{position:absolute;z-index:1;left:18px;top:0;line-height:76px;font-size:21px;white-space:nowrap;text-shadow:0 1px 8px rgba(0,0,0,.7)}.jdx .dgs span{position:absolute;z-index:1;right:16px;top:0;line-height:76px;font-size:13px;font-weight:700;white-space:nowrap;text-shadow:0 1px 6px rgba(0,0,0,.8)}
.jdx .ask{display:flex;align-items:center;font-size:26px;line-height:38px;margin:20px 0 0;scroll-margin-top:66px}.jdx .ask>span{white-space:nowrap}
/* 고르는 줄은 층 화면을 보는 동안만 붙어 있음 (긴 글은 안 가림) */
.jdx .ctl{position:sticky;top:58px;z-index:20;padding:12px 14px 10px;margin:0 -14px;border-radius:24px;transition:background .2s,box-shadow .2s}.jdx .ctl.stuck{background:var(--bg);box-shadow:0 10px 26px rgba(20,12,50,.2)}
.jdx .pick{display:grid;grid-template-columns:auto minmax(0,1fr);gap:30px;align-items:center}
.jdx .num{display:flex;align-items:center;gap:14px}.jdx .num button{width:60px;height:60px;border-radius:50%;background:var(--tx);color:var(--bg);display:grid;place-items:center;flex:none;transition:transform .12s}.jdx .num button:active{transform:scale(.93)}.jdx .num button:disabled{opacity:.25;cursor:default}
.jdx .num label{display:flex;align-items:baseline;justify-content:center;width:218px;height:86px;white-space:nowrap}.jdx .num input{width:calc(var(--n,2)*(1ch - .05em) + .05em);height:86px;border:0;background:none;padding:0;text-align:center;text-indent:0;font:700 78px/86px ${SE};letter-spacing:-.05em;color:var(--tx);font-variant-numeric:tabular-nums;outline-offset:-4px}.jdx .num label span{font-size:24px;margin-left:8px}.jdx .num label b{font-size:46px;line-height:86px}
.jdx .rul{position:relative;height:88px;touch-action:pan-y}
.jdx .rul .ln{position:absolute;left:6%;right:6%;top:52px;height:10px;border-radius:5px;background:#dcd6ea;overflow:hidden}.jdx .rul .ln i{display:block;height:100%;background:var(--ac);border-radius:5px;transition:width .2s}
.jdx .rul .bf{position:absolute;top:0;width:44px;height:44px;margin-left:-22px;border-radius:50%;overflow:hidden;border:2.5px solid #fff;background:#443;box-shadow:0 2px 8px rgba(30,20,60,.25);transition:transform .2s}.jdx .rul.mny .bf{width:36px;height:36px;margin-left:-18px;top:6px}.jdx .rul .bf img{width:100%;height:100%;object-fit:cover}.jdx .rul .bf:hover{transform:scale(1.18);z-index:3}.jdx .rul .bf.on{border-color:var(--red2);transform:scale(1.22);z-index:4}
.jdx .rul .end{position:absolute;top:7px;height:30px;line-height:30px;padding:1px 11px 0;border-radius:15px;font-size:12.5px;font-weight:700;background:#fff;color:${INK};white-space:nowrap}.jdx .rul .end.on{background:${INK};color:#fff;box-shadow:0 0 0 1.5px rgba(255,255,255,.25)}.jdx .rul .e0{left:0}.jdx .rul .e1{right:0}
.jdx .rul .tn{position:absolute;top:66px;transform:translateX(-50%);font-size:12px;line-height:23px;font-weight:700;color:var(--sub);font-variant-numeric:tabular-nums}
.jdx .rul input{position:absolute;left:6%;width:88%;top:44px;height:26px;margin:0;opacity:0;cursor:pointer}.jdx .rul .kn{position:absolute;top:45px;width:24px;height:24px;margin-left:-12px;border-radius:50%;background:#fff;border:6px solid var(--ac);box-shadow:0 2px 8px rgba(50,30,120,.4);pointer-events:none;transition:left .2s;box-sizing:border-box}.jdx .rul input:focus-visible+.kn{outline:3px solid var(--tx);outline-offset:2px}
.jdx .mn{min-height:420px;transition:opacity .15s}.jdx.ld .mn{opacity:.45}
.jdx .see{position:relative;border-radius:28px;overflow:hidden;color:#fff;background:#191322;margin-top:8px}
.jdx .see>.bgi{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.55}.jdx .see::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(90deg,rgba(18,12,28,.35),rgba(18,12,28,.62))}
.jdx .see>.c{position:relative;z-index:2;padding:26px 30px 30px}
.jdx .shd{margin-bottom:18px}.jdx .shd h2{font-size:28px;line-height:36px}
.jdx .big{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:16px;align-items:start}
.jdx .bm{position:relative;border-radius:22px;overflow:hidden;background:#fff;min-width:0;color:${INK}}.jdx .bm button{display:block;width:100%}.jdx .bm .p{display:flex;gap:2px;height:300px;background:#2a2136}.jdx .bm .p img{flex:1 1 0;min-width:0;width:100%;height:100%;object-fit:cover}
.jdx .bm .t{display:block;padding:15px 18px 17px}.jdx .bm.d,.jdx .bm.d .t{background:#c93c1f;color:#fff}.jdx .bm .t b{display:block;font-size:30px;line-height:38px;white-space:nowrap}.jdx .bm .t span{display:block;font-size:16px;line-height:23px;font-weight:600}.jdx .bm .t small{display:block;font-size:13px;line-height:19px;opacity:.78;font-weight:600}
.jdx .one .bm button{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr)}.jdx .one .bm .p{height:340px}.jdx .one .bm .t{display:flex;flex-direction:column;justify-content:center;padding:0 40px}.jdx .one .bm .t b{font-size:48px;line-height:60px}.jdx .one .bm .t span{font-size:20px;line-height:30px}.jdx .one .bm .t small{font-size:15px;line-height:24px}
.jdx .cpt{padding:12px 14px;border-radius:12px;background:#fff;color:${INK};font-size:14.5px;line-height:22px;margin-top:14px}.jdx .cpt b{display:block}.jdx .cpt.bx{margin:0;border-radius:0;padding:12px 18px 16px;border-top:1px solid rgba(40,30,80,.12)}
.jdx .nom{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:26px;align-items:center;min-height:240px}.jdx .nom h3{font-size:34px;line-height:46px}.jdx .nom p{font-size:17px;line-height:27px;margin-top:8px;font-weight:600}.jdx .nx{border-radius:22px;overflow:hidden;position:relative;height:240px;display:block;width:100%;background:#2a2136}.jdx .nx img{width:100%;height:100%;object-fit:cover;object-position:50% 22%}.jdx .nx>span:not(.exc){position:absolute;left:0;right:0;bottom:0;padding:34px 18px 14px;background:linear-gradient(transparent,rgba(10,6,18,.85));font-weight:800;font-size:18px}
.jdx .exc{position:absolute;inset:0;overflow:hidden;display:block}.jdx .exc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.jdx .exc img+img.exc,.jdx .exc img:last-child{object-fit:contain!important;object-position:50% 50%!important;padding:4%}
.jdx .low{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) 300px;gap:20px 40px;margin-top:26px;align-items:start}.jdx .low.i{grid-template-columns:minmax(0,1fr) minmax(0,1.9fr);margin-top:34px}.jdx .low.i.one1{grid-template-columns:minmax(0,1fr)}
.jdx .low h3{font-size:20px;line-height:28px;margin-bottom:10px}
.jdx .us{display:flex;gap:18px 20px;flex-wrap:wrap}.jdx .us li{display:flex;align-items:center;gap:11px;white-space:nowrap}.jdx .us img{width:58px;height:58px}.jdx .us b{display:block;font-size:15.5px;line-height:21px}.jdx .us span{display:block;font-size:13px;line-height:18px;color:var(--sub)}
.jdx .kn2{font-size:16px;line-height:25px;font-weight:600}.jdx .kn2 li{padding:8px 0;border-bottom:1px solid var(--ln);display:flex;align-items:center;gap:12px;min-height:57px;box-sizing:border-box}.jdx .kn2 svg{flex:none;margin:0 9px}.jdx .kn2 img{width:40px;height:40px;border-radius:9px;object-fit:cover;flex:none}
.jdx .nxb{position:relative;display:block;width:100%;height:150px;border-radius:20px;overflow:hidden;color:#fff;background:#2a2136}.jdx .nxb img{width:100%;height:100%;object-fit:cover;object-position:50% 22%;transition:transform .3s}.jdx .nxb:hover>img{transform:scale(1.04)}.jdx .nxb>span:not(.exc){position:absolute;left:0;right:0;bottom:0;padding:30px 16px 12px;background:linear-gradient(transparent,rgba(10,6,18,.88));font-size:13.5px;line-height:19px;font-weight:600}.jdx .nxb b{display:block;font-size:17px;line-height:23px;white-space:nowrap}
.jdx .bos{display:grid;grid-template-columns:38% minmax(0,1fr);gap:30px;align-items:stretch}.jdx .bos .bp{border-radius:22px;overflow:hidden;min-height:400px;max-height:640px;position:relative;background:#2a2136}.jdx .bos .bp>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.jdx .bos h2{font-size:34px;line-height:44px}.jdx .bos .key{font-size:21px;line-height:30px;font-weight:700;color:#ffd873;margin:4px 0 18px}
.jdx .st3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.jdx .st3 button{display:flex;flex-direction:column;background:#fff;color:${INK};border-radius:18px;padding:16px 10px 15px;text-align:center;min-width:0}.jdx .st3 .dg{max-width:158px;margin:0 auto 10px}.jdx .st3 b{display:block;font-size:17.5px;line-height:23px;font-weight:800;text-wrap:balance}.jdx .nb{white-space:nowrap}.jdx .st3 .nm{display:block;font-size:13px;line-height:18px;color:#6b6781;margin-top:auto;padding-top:2px}.jdx [data-m][aria-expanded=true]{box-shadow:0 0 0 4px #ffcf4a}
.jdx .dg2{display:flex;align-items:center;justify-content:center;gap:4px;min-height:158px;margin-bottom:10px;position:relative}.jdx .dg2 .dg.dg{flex:1 1 0;min-width:0;max-width:118px;margin:0}.jdx .dg2 i{flex:none;width:9px;height:9px;border:solid ${INK};border-width:3px 3px 0 0;transform:rotate(45deg);margin:0 3px 0 -2px}
.jdx .say{display:grid;place-items:center;min-height:158px;margin-bottom:10px;padding:0 6px;font-size:26px;line-height:35px}
.jdx .oth{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.jdx .oth button{display:inline-flex;align-items:center;height:42px;line-height:42px;gap:8px;padding:0 15px 0 6px;border-radius:21px;background:rgba(255,255,255,.95);color:${INK};font-size:13.5px;font-weight:700;white-space:nowrap;max-width:100%}.jdx .oth button.nd{padding-left:15px}.jdx .oth .dg{width:31px;flex:none}.jdx .oth b,.jdx .oth em{padding-bottom:.75px;font-weight:700}.jdx .oth em{font-style:normal;color:#6b6781;font-weight:600}.jdx .oth .dg2{min-height:0;margin:0;gap:2px}.jdx .oth .dg2 .dg.dg{width:31px;flex:none}.jdx .oth .dg2 i{width:5px;height:5px;border-width:2px 2px 0 0;margin:0 2px 0 0}
.jdx .mpl{display:inline-flex;align-items:center;height:34px;line-height:34px;border-radius:99px;background:#fff;color:${INK};font-size:13.5px;font-weight:700;padding:1.5px 14px 0;box-sizing:border-box;white-space:nowrap}
.jdx .ent{display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) 312px;gap:22px}
.jdx .mpc{position:relative;overflow:hidden;border-radius:20px;border:4px solid #fff;aspect-ratio:560/347;background:#cfc6b0}.jdx .mpc img{width:100%;height:100%;object-fit:cover}.jdx .mpc .hi{position:absolute;width:277.78%;height:448%;max-width:none;object-fit:fill}
.jdx .mpc .pn{position:absolute;width:26px;height:26px;margin:-31px 0 0 -13px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--red2);border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.4);box-sizing:border-box}
.jdx .ent h3{font-size:23px;line-height:31px;margin-top:12px}.jdx .ent p{font-size:15px;line-height:24px;font-weight:600}
.jdx .xyp{display:inline-flex;align-items:center;justify-content:center;height:24px;line-height:24px;padding:0 9px 1px;border-radius:99px;font-size:12px;font-weight:700;background:#ece9f3;color:#5d5974;margin-left:6px;font-variant-numeric:tabular-nums;white-space:nowrap;vertical-align:top;box-sizing:border-box}
.jdx .ent ul li{display:flex;align-items:center;gap:12px;height:52px;border-bottom:1px solid rgba(255,255,255,.25);font-size:17px;font-weight:700;white-space:nowrap;letter-spacing:-.01em}.jdx .ent ul svg{flex:none}
.jdx .gob{display:flex;align-items:center;justify-content:center;margin-top:20px;width:100%;height:52px;line-height:52px;padding-top:1.5px;border-radius:99px;font-size:16px;font-weight:700;background:#fff;color:${INK};white-space:nowrap}.jdx .gob:hover{background:#f3f0ff}
.jdx .gate{display:flex;gap:10px;flex-wrap:wrap}.jdx .gate button{height:44px;line-height:44px;padding:1.5px 18px 0 6px;border-radius:22px;background:var(--in);display:flex;align-items:center;gap:10px;font-weight:700;white-space:nowrap}.jdx .gate img{margin-top:-1.5px;width:34px;height:34px;border-radius:50%;object-fit:cover}
.jdx .pzs{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px}.jdx .pzs div{display:flex;align-items:center;gap:16px;white-space:nowrap}.jdx .pzs img{width:84px;height:84px;border-radius:18px;flex:none}.jdx .pzs b{display:block;font-size:19px;line-height:26px}.jdx .pzs span{font-size:14px;line-height:20px;display:block;opacity:.85}
.jdx .trs{display:flex;flex-wrap:wrap;gap:12px 24px}.jdx .trs li{display:flex;align-items:center;gap:10px;white-space:nowrap}.jdx .trs img{width:46px;height:46px;border-radius:12px;object-fit:cover}.jdx .trs b{display:block;font-size:14.5px;line-height:20px}.jdx .trs span{display:block;font-size:13px;line-height:18px;color:var(--sub)}
.jdx .boxes{margin-top:38px}.jdx .boxes h3,.jdx .flh{font-size:22px;line-height:30px;margin-bottom:14px}.jdx .flh{margin-top:34px}.jdx .po{display:grid;grid-template-columns:repeat(auto-fill,minmax(206px,1fr));gap:12px 14px}.jdx .po li{display:flex;align-items:center;gap:10px;min-width:0}.jdx .po img{width:44px;height:44px;flex:none}.jdx .po b{display:block;font-size:14px;line-height:19px;white-space:nowrap}.jdx .po span{display:block;font-size:12.5px;line-height:17px;color:var(--sub)}
.jdx .fp{position:relative;border-radius:26px;overflow:hidden;background:#171122}.jdx .fp>svg{display:block;width:100%;height:auto}.jdx .fp .lb{position:absolute;transform:translate(-50%,0);text-align:center;color:#fff;white-space:nowrap;pointer-events:none}.jdx .fp .lb b{display:block;font-size:18px;line-height:24px;font-weight:800}.jdx .fp .lb span{display:block;font-size:14px;line-height:20px;color:#d9cfe8;font-weight:600}.jdx .fpl{display:none}
.jdx .deep{margin-top:44px}.jdx .more{border-top:1px solid var(--ln)}.jdx .more>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;height:52px;font-weight:700;white-space:nowrap}.jdx .more>summary::-webkit-details-marker{display:none}.jdx .more>summary::after{content:"";width:8px;height:8px;border:solid var(--sub);border-width:0 2px 2px 0;transform:rotate(45deg);margin:-4px 4px 0 auto;transition:transform .2s;flex:none}.jdx .more[open]>summary::after{transform:rotate(-135deg);margin-top:4px}
.jdx .all>.in{padding:0 0 0 22px}.jdx .deep>.all{border-bottom:1px solid var(--ln)}
.jdx .lt{columns:3 340px;column-gap:40px;padding:0 0 26px;font-size:14px;line-height:22px;color:var(--sub)}.jdx .lt>div{break-inside:avoid;margin-bottom:16px}.jdx .lt b{color:var(--tx)}.jdx .lt .q{font-size:13px;opacity:.85}.jdx .lt li{padding-left:12px;position:relative}.jdx .lt li::before{content:"";position:absolute;left:2px;top:10px;width:4px;height:4px;border-radius:50%;background:#b8b2cf}
@media(max-width:1180px){.jdx .low{grid-template-columns:1fr 1fr}.jdx .ent{grid-template-columns:1fr 1fr}.jdx .ent>div:last-child{grid-column:1/-1}.jdx .st3 b{font-size:15.5px}.jdx .low.i{grid-template-columns:minmax(0,1fr)}.jdx .fp .lb b{font-size:14.5px;line-height:19px}.jdx .fp .lb span{font-size:11.5px;line-height:15px}}
@media(max-width:760px){
.jfd .intro.intro{height:36px;line-height:36px;font-size:13.5px;padding:.25px 13px 0}
.jdx .dgs{gap:6px;--g:6px;margin-bottom:6px}.jdx .dgs .rg{border-radius:19px;top:-5px;bottom:-5px;left:-5px;width:calc((100% - 2*var(--g))/3 + 10px);transform:translateX(calc(var(--i,0)*(100% - 10px + var(--g))));border-width:2.5px}.jdx .ask{font-size:21px;line-height:36px;margin-top:14px;flex-wrap:wrap}.jdx .ctl{padding-top:4px}.jdx .dgs button{height:56px;border-radius:14px}.jdx .dgs b{left:0;right:0;text-align:center;font-size:14.5px;line-height:58px;letter-spacing:-.04em}.jdx .dgs span{display:none}
.jdx .pick{grid-template-columns:minmax(0,1fr);gap:4px}.jdx .num{justify-content:space-between}.jdx .num button{width:56px;height:56px}.jdx .num input{height:62px;font-size:58px;line-height:62px}.jdx .num label{width:auto;height:62px}.jdx .num label b{font-size:36px;line-height:62px}
.jdx .rul{height:56px}.jdx .rul .bf.bf,.jdx .rul .end{display:none}.jdx .rul .ln{top:12px}.jdx .rul input{top:4px}.jdx .rul .kn{top:5px}.jdx .rul .tn{top:28px}
.jdx .see{border-radius:20px;margin:4px -6px 0}.jdx .see>.c{padding:18px 14px}.jdx .shd{margin-bottom:12px}.jdx .shd h2{font-size:22px;line-height:30px}
.jdx .big{grid-template-columns:minmax(0,1fr);gap:10px}.jdx .bm button{display:grid;grid-template-columns:44% minmax(0,1fr)}.jdx .bm .p{height:124px}.jdx .one .bm button{grid-template-columns:minmax(0,1fr)}.jdx .one .bm .p{height:190px}.jdx .one .bm .t{padding:12px 16px 14px}.jdx .one .bm .t b{font-size:30px;line-height:38px}.jdx .one .bm .t span{font-size:16px;line-height:23px}.jdx .bm .t{padding:14px 12px}.jdx .bm .t b{font-size:22px;line-height:29px}.jdx .bm .t span{font-size:14.5px;line-height:20px}.jdx .bm .t small{font-size:12.5px}
.jdx .low{grid-template-columns:minmax(0,1fr);margin-top:20px}.jdx .nom{grid-template-columns:minmax(0,1fr);gap:14px}.jdx .nom h3{font-size:25px;line-height:35px}.jdx .nx{height:170px}
.jdx .bos{grid-template-columns:minmax(0,1fr);gap:14px}.jdx .bos .bp{min-height:230px}.jdx .bos h2{font-size:26px;line-height:34px}.jdx .bos .key{font-size:17px;line-height:25px;margin-bottom:12px}.jdx .st3{gap:8px}.jdx .st3 button{padding:10px 6px 11px;border-radius:14px}.jdx .st3 b{font-size:14px;line-height:19px}.jdx .st3 .nm{font-size:12px;line-height:16px}.jdx .dg2,.jdx .say{min-height:96px}.jdx .dg2:not(.oth .dg2){flex-direction:column;gap:3px}.jdx .st3 .dg2 .dg.dg{flex:none;width:58px}.jdx .st3 .dg2 i{transform:rotate(135deg);margin:-3px 0 2px}.jdx .say{font-size:17px;line-height:24px;padding:0}
.jdx .mpc .pz-ct{top:auto;bottom:4px;right:4px;gap:3px}.jdx .mpc .pz-ct button{height:22px;padding:1px 7px 0;font-size:11px}.jdx .mpc .pz-rs{top:4px;right:4px}.jdx .mpc .pn{width:22px;height:22px;margin:-27px 0 0 -11px}.jdx .ent{gap:12px}.jdx .ent h3{font-size:14.5px;line-height:23px;white-space:nowrap;letter-spacing:-.05em}.jdx .ent p{font-size:13.5px;line-height:22px}.jdx .xyp{margin-left:5px;height:20px;line-height:20px;font-size:11px;padding:0 7px 1px;vertical-align:middle}.jdx .ent ul li{height:46px;font-size:16px}.jdx .us{display:grid;grid-template-columns:1fr 1fr;gap:12px 8px}.jdx .us li{white-space:normal;gap:8px;min-width:0}.jdx .us img{width:50px;height:50px;flex:none}.jdx .us b{font-size:14.5px;line-height:20px;white-space:nowrap}.jdx .us span{font-size:12.5px;line-height:17px}
.jdx .trs{display:grid;grid-template-columns:1fr 1fr;gap:12px 8px}.jdx .trs li{gap:8px;white-space:normal;min-width:0}.jdx .trs b{white-space:nowrap}.jdx .trs img{flex:none}.jdx .pzs{grid-template-columns:1fr}.jdx .pzs img{width:64px;height:64px}.jdx .po{grid-template-columns:1fr 1fr}.jdx .po b{letter-spacing:-.03em}
.jdx .fp{border-radius:18px}.jdx .fp .lb{display:none}.jdx .fpl{display:grid;grid-template-columns:1fr 1fr;gap:10px 12px;margin-top:14px}.jdx .fpl li{display:flex;gap:9px;align-items:flex-start}.jdx .fpl i{flex:none;width:24px;height:24px;border-radius:50%;background:var(--tx);color:var(--bg);font:800 13px/24px ${F};text-align:center}.jdx .fpl b{display:block;font-size:14.5px;line-height:22px;white-space:nowrap}.jdx .fpl span{display:block;font-size:13px;line-height:18px;color:var(--sub)}
.jdx .all>.in{padding-left:10px}.jdx .more>summary{white-space:normal;height:auto;min-height:50px}}
@media(min-resolution:1.2dppx) and (max-resolution:1.4dppx){.jdx .rul .end.end,.jfd .intro.intro.intro{padding-top:.4px}.jdx .xyp.xyp{padding-bottom:1.7px}}
@media(max-resolution:.85dppx){.jdx .oth b,.jdx .oth em{padding:.5px 0 0}.jfd .intro.intro.intro,.jdx .rul .end.end,.jdx .gob.gob,.jdx .mpl.mpl{padding-top:0}}
@media(prefers-reduced-motion:reduce){.jdx *,.jdx *::before,.jdx *::after{transition:none!important;animation:none!important}}
`;
  let css = null;
  function mount(slot, ctx) {
    C = ctx; const eo = !!ctx.eo;
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); addEventListener('scroll', stuck, { passive: true, capture: true }); }
    if (N && !!N.dataset.eo === eo && !ctx.fresh) { slot.replaceWith(N); return; } // 다시 그려도 펼친 칸 · 그림 그대로
    N = build(eo); slot.replaceWith(N);
    const s = ctx.S(); K = eo ? 'eo' : KS.includes(s.dk) ? s.dk : 'potd'; FL = (s.df || {})[K] | 0; OPEN = null; draw();
  }
  window.JamFieldDd = { mount, go: (k, n) => { if (N && NM[k]) pick(k, n); }, intro, _x: { X, svg1, dg } };
})();
