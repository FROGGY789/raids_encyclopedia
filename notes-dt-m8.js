/* notes-dt-m8.js — 아르카디아 선수권: 크루저급 4 + 크루저급(영웅) 4 (하울링 블레이드)
 * 열쇠 arc4 · arcs4 · 페이즈 ar8n0~ar8n3 · ar8s0~ar8s10 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1025 · 1026 · BNpcName 13843~13852 · Action A36B~A9FF · AA00~AA0A 한글 이름 · 범위 · Status 2941 · 4389~4393)
 *       · 영문 위키(일반 순서 · 처리) · 공개 타임라인(cactbot r8n · r8s) · 공개 모듈(BossmodReborn M08N · M08S 크기 · 중심 · 발판 자리) · 한국 공략 시트 둘(자리 그림 · 처리 · 시각)
 * 지형: 일반 처음 = 반지름 17m 원 → 1m = 5.88 · 일반 뒤 / 영웅 전반 = 반지름 12m 원 → 1m = 8.33 · 영웅 후반 = 반지름 8m 발판 다섯(가운데에서 17.5m) → 1m = 5
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const HB = '하울링 블레이드', HBC = '#4a68d8', SH = '하울링 블레이드의 환영', SHC = '#3a4a88', FG = '빛송곳니', FGC = '#8a7ad8', WW = '바람의 늑대머리', WWC = '#3fae6a', WS = '땅의 늑대머리', WSC = '#b8822a', EW = '바람의 에테르 덩어리', ES = '땅의 에테르 덩어리';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a';
  const M = 100 / 17; // 1m (처음 링)
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  // 나중에 솟을 기둥 자리의 바닥 예고 원: 원(c)은 기둥 꼭대기 높이에 떠 버려서 구멍이 거의 없는 도넛을 바닥에 눕힘
  const GND = (xy, r, sq) => ({ z: 'donut', xy, r1: 0.2, r2: r, k: 'warn', sq, gq: sq, clip: 1, flat: 1 });
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CN = (xy, dir, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len: 300, k, clip: 1, sq, gq: gq || sq }, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, clip: 1, sq, gq: gq || sq, fall: 0 }, o);
  const AW = (a, b, sq, gq, c = ORA) => ({ z: 'arrow', a, b, w: 8, k: 'buf', c, sq, gq: gq || sq });
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0];
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const TE = (a, b, pa, pb, sq, gq, c = ORA) => Object.assign({ te: [pa, pb], teP: [a, b], c, sq }, gq ? { gq } : {});
  const S = (...o) => Object.assign({}, ...o);
  const GO = (list, pts) => Object.fromEntries(list.map((r, i) => [r, pts[i]]));
  const MAP = (m, f) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, f(v).map(r1)]));
  // 장판을 쏘는 물체는 그 장판이 터지는 장면까지 남김(장판은 시전자에서)
  const LAST = v => Array.isArray(v && v[0]) ? v[v.length - 1] : v;
  const HOLD = c => { const n = c.steps.length; c.d.forEach(o => { if (!o || !o.b || o.z || o.pop || o.nh || !o.gq || o.gq === o.sq) return;
    const p = c.seq.slice(0, o.gq).reduce((a, s) => { const v = s.bm && s.bm[o.b]; const q = v && LAST(v.to || v); return Array.isArray(q) ? q : a; }, o.xy); if (!Array.isArray(p)) return;
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; const q = LAST(z.a || z.xy); return !!q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 14; });
    if (hit) { if (o.gq >= n) { delete o.gq; delete o.out; } else o.gq++; } }); };
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { HOLD(c); const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return PH; };
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };


  // 사람이 보스 · 분신 몸(그리고 c.av 의 즉사 원)을 뚫고 걷지 않게 돌아가는 길을 넣음. 후반 발판에서는 두 칸 떨어진 발판으로 갈 때 사이 발판을 거침 (LINK 뒤에 부름)
  const SEG = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y, q = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / L)) : 0; return Math.hypot(p[0] - a[0] - x * q, p[1] - a[1] - y * q); };
  const BY = (a, b, ob) => {
    const clear = (p, q, o) => SEG(o.p, p, q) >= Math.min(o.r, Math.hypot(p[0] - o.p[0], p[1] - o.p[1]) - 0.5, Math.hypot(q[0] - o.p[0], q[1] - o.p[1]) - 0.5);
    const arc = (p, q, o) => { const A = v => Math.atan2(v[0] - o.p[0], -(v[1] - o.p[1])), a0 = A(p); let da = A(q) - a0; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const mk = d => { const n = Math.max(2, Math.ceil(Math.abs(d) / 0.7)); return Array.from({ length: n - 1 }, (_, i) => { const g = a0 + d * (i + 1) / n; return [o.p[0] + Math.sin(g) * (o.r * 1.1 + 1), o.p[1] - Math.cos(g) * (o.r * 1.1 + 1)]; }); };
      const one = mk(da); return one.every(v => Math.hypot(v[0], v[1]) < 95) ? one : mk(da > 0 ? da - Math.PI * 2 : da + Math.PI * 2); };
    let w = [a, b];
    for (let it = 0; it < 5; it++) { let hit = 0; for (let j = 0; j + 1 < w.length && !hit; j++) { const o = ob.find(x => !clear(w[j], w[j + 1], x)); if (o) { w.splice(j + 1, 0, ...arc(w[j], w[j + 1], o)); hit = 1; } } if (!hit) break; }
    for (let j = 1; j < w.length - 1;) { if (ob.every(o => clear(w[j - 1], w[j + 1], o))) w.splice(j, 1); else j++; }
    return w.length > 2 ? w.slice(1).map(v => v.map(r1)) : b; };
  const HOP = (a, b, gone) => { const near = p => ALL5.findIndex(k => Math.hypot(PLX[k][0] - p[0], PLX[k][1] - p[1]) < 46), i = near(a), j = near(b); if (i < 0 || j < 0) return b; const d = (j - i + 5) % 5;
    if (d === 2 || d === 3) { const s = d === 2 ? 1 : 4, m = ALL5[(i + s) % 5]; if (!gone.includes(m)) return [PLX[m].map(r1), b]; const l = [1, 2].map(q => PLX[ALL5[(i + (5 - s) * q) % 5]].map(r1)); return [...l, b]; } return b; };
  const RND = PH => { PH.forEach(ph => ph.cards.forEach(c => { const U = {}, pos = S(c.start), flat = c.d.some(o => o && o.arena), late = flat && c.d.some(o => o && o.plat && ALL5.some(k => o.xy === PLX[k])), gone = late ? ALL5.filter(k => !c.d.some(o => o && o.plat && o.xy === PLX[k])) : [];
    c.d.forEach(o => { if (o && typeof o.b === 'string' && !U[o.b] && Array.isArray(o.xy) && o.r >= 7 && !o.small) U[o.b] = { xy: o.xy, r: o.r, sq: o.sq || 0, gq: o.gq || 99 }; });
    if (!flat && c.walkIn === undefined) c.walkIn = 'avoid';
    c.seq.forEach((s, i) => { const n = i + 1, ob = (c.av || []).map(([x, y, r]) => ({ p: [x, y], r }));
      Object.entries(U).forEach(([k, u]) => { const v = s.bm && s.bm[k], q = v && LAST(v.to || v); if (Array.isArray(q)) u.xy = q; if (u.sq <= n && n < u.gq) ob.push({ p: u.xy, r: u.r + 5 }); });
      if (s.mv) { const m2 = {}; Object.entries(s.mv).forEach(([r, v]) => { const a = pos[r]; m2[r] = !a || Array.isArray(v[0]) ? v : late ? HOP(a, v, gone) : i || c.walkIn === false ? BY(a, v, ob) : v; pos[r] = LAST(v); }); s.mv = m2; }
      if (s.kb && !s.kb.resist) R8.forEach(r => { const p = pos[r]; if (!p) return; const f = s.kb.from, l = Math.hypot(p[0] - f[0], p[1] - f[1]) || 1; pos[r] = [p[0] + (p[0] - f[0]) / l * s.kb.d, p[1] + (p[1] - f[1]) / l * s.kb.d]; });
    }); delete c.av; })); return PH; };

  /* ---- 바닥 · 보스 · 징 ---- */
  const MKS = [{ m: 'A', xy: [0, -72] }, { m: 'B', xy: [72, 0] }, { m: 'C', xy: [0, 72] }, { m: 'D', xy: [-72, 0] }, { m: '1', xy: [-51, -51] }, { m: '2', xy: [51, -51] }, { m: '3', xy: [51, 51] }, { m: '4', xy: [-51, 51] }];
  const RIM = { z: 'donut', xy: C0, r1: 97, r2: 102, k: 'bad', env: 1, c: '#58c8e8' };
  const B0 = (o = {}) => [RIM, Object.assign({ b: HB, xy: C0, r: 11, c: HBC }, o), ...MKS];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [0, -28], T2: [20, -26], D1: [-26, 14], D2: [26, 14], H1: [-34, 38], H2: [34, 38], D3: [-12, 46], D4: [12, 46] };
  const RING = (c, d = 16.5) => GO(R8, [0, 45, 90, 135, 180, 225, 270, 315].map(a => P(a, d, c)));
  const STK = (c, d = 17) => S({ H1: c }, GO(['T1', 'T2', 'D2', 'H2', 'D4', 'D3', 'D1'], [0, 51.4, 102.9, 154.3, 205.7, 257.1, 308.6].map(a => P(a, d, c)))); // 나눠 맞기: H1(표시)이 한가운데
  const COL2 = (x0, y0, dx = 11, dy = 11) => GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x0 + (i % 2) * dx, y0 + Math.floor(i / 2) * dy]));
  const SPZ = (pos, r, sq, c, k, gq) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', gq || sq, { ok: [x], c: c || ORA }));
  const RP = (m, a) => MAP(m, v => { const t = rad(a); return [v[0] * Math.cos(t) - v[1] * Math.sin(t), v[0] * Math.sin(t) + v[1] * Math.cos(t)]; });
  // 분신 넷(동서남북): 검 든 쪽 절반 40m × 20m · 네 방향 각도 · 쪽(R 오른손 / L 왼손)
  const HALF = (a, s, sq, k = 'bad', gq, dl) => { const d = a + 180 + (s === 'R' ? 90 : -90), c = P(d, 50); return BQ(P(a, 110, c), P(a + 180, 110, c), 100, sq, k, gq, dl ? { dl } : {}); };
  const MOON = (list, sq, gq) => list.map(([a, s], i) => ({ b: NM(SH, i), md: s === 'R' ? '오른' : '왼', xy: P(a, 90), r: 8, c: SHC, sq, gq, nl: i ? 1 : 0, dl: i * 0.45, out: 'fade' }));
  const MFC = list => Object.fromEntries(list.map(([a], i) => [NM(SH, i), (a + 180) % 360]));
  const NUM = (list, sq, gq) => list.map(([a], i) => ({ t: (i + 1) + '번', xy: P(a, 70).map(v => r1(v)), sq, gq }));
  // 분신 다섯(오각형): 마주 보고 40m × 8m 직선
  const PENT = (a0, r) => [0, 72, 144, 216, 288].map(a => P(a + a0, r));
  const PLN = (a0, r, w, sq, k = 'bad', gq, o) => [0, 72, 144, 216, 288].map(a => BQ(P(a + a0, r), P(a + a0 + 180, 110), w, sq, k, gq, o));
  const BHD = (a0, r, dv = 5.5) => GO(['T1', 'D3', 'H2', 'D4', 'T2', 'D2', 'H1', 'D1'], [P(a0 - dv, r), P(a0 + dv, r), P(a0 + 72 - dv, r), P(a0 + 72 + dv, r), P(a0 + 144, r), P(a0 + 216, r), P(a0 + 288 + dv, r), P(a0 + 288 - dv, r)]);
  const PFC = (n, a0) => Object.fromEntries([0, 72, 144, 216, 288].map((a, i) => [NM(n, i), (a + a0 + 180) % 360]));
  // 대각 직선 넷(지열파): 두 대각마다 너비 6m 둘
  const XLN = (M1, sq, k = 'bad', gq) => [45, 315].flatMap(a => [-1, 1].map(s => { const c = P(a + 90, 3 * M1 * s); return BQ(P(a, 92, c), P(a + 180, 120, c), 6 * M1, sq, k, gq); }));
  const XWF = (M1, sq, gq) => [45, 315].flatMap(a => [-1, 1].map(s => P(a, 88, P(a + 90, 3 * M1 * s)))).map((p, i) => ({ b: NM(WS, i), xy: p.map(r1), r: 6, c: WSC, sq, gq, nl: i ? 1 : 0, small: 1, out: 'fade' }));
  const XFC = { [NM(WS, 0)]: 225, [NM(WS, 1)]: 225, [NM(WS, 2)]: 135, [NM(WS, 3)]: 135 };
  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    ['영문 위키(consolegameswiki) · AAC Cruiserweight M4' + (savage ? ' (Savage)' : ''), 'https://ffxiv.consolegameswiki.com/wiki/AAC_Cruiserweight_M4' + (savage ? '_(Savage)' : ''), savage ? '보상 · 기본 정보' : '기술 설명 · 순서 · 처리'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M08SHowlingBlade' : 'M08NHowlingBlade'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 중심 · 링과 발판 크기'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r8s' : 'r8n'), 'https://github.com/OverlayPlugin/cactbot/tree/main/ui/raidboss/data/07-dt/raid', '기술 번호 · 시간 순서'],
    ...(savage ? [['한국 공략 시트 · 크루저급(영웅) 4 (인벤 팁과 노하우에 올라온 시트 둘)', 'https://www.inven.co.kr/board/ff14/4338', '한국 파티 자리 그림 · 처리 순서 · 시각']] : [])
  ];

  /* =========================== 일반 =========================== */
  const m = M, K = 100 / 12; // 처음 링 1m = 5.88 · 전멸기 뒤 1m = 8.33
  const CIR3 = [60, 180, 300];
  const RGN = (M1, ro, sq, k, gq) => [ZC(C0, 6 * M1, sq, k, gq), ...CIR3.map(a => ZC(P(a, ro), 6 * M1, sq, k, gq, { clip: 1 }))];
  const DASH = (M1, sq, k) => BQ([0, 104], [0, -112], 10 * M1, sq, k);
  const SHD3 = (sq, gq) => CIR3.map((a, i) => ({ b: NM(SH, i), xy: P(a, 24), r: 8, c: SHC, sq, gq, nh: 1, nl: i ? 1 : 0, out: 'fade' }));
  const SRUN = ro => Object.fromEntries(CIR3.map((a, i) => [NM(SH, i), { to: P(a, ro), dl: 0.25 }])); // 분신 셋이 바깥으로 달려 나감
  const SF3 = Object.fromEntries(CIR3.map((a, i) => [NM(SH, i), a]));
  const SD1 = { T1: [-36, -84], D1: [-38, -70], H1: [-50, -78], D3: [-53, -64], T2: [36, -84], D2: [38, -70], H2: [50, -78], D4: [53, -64] };
  const SD2 = { T1: [-47, -65], D1: [-48, -52], H1: [-60, -61], D3: [-61, -48], T2: [47, -65], D2: [48, -52], H2: [60, -61], D4: [61, -48] };
  const TANKN = { T1: [-6, -62], T2: [6, -62], D1: [-32, 14], D2: [32, 14], H1: [-34, 38], H2: [34, 38], D3: [-12, 46], D4: [12, 46] };
  const QUAD = (sx, sy) => GO(R8, [[20, 24], [33, 22], [46, 24], [59, 26], [22, 37], [35, 36], [48, 38], [36, 50]].map(p => [p[0] * sx, p[1] * sy]));
  const MN = [[0, 'R'], [90, 'R'], [180, 'R'], [270, 'R']];
  const FX = [-7.5, 2.5, -2.5, 7.5].map(v => r1(v * m)), FY = [34, -34, 12, -12];
  const FNG = (is, sq, gq) => is.map(i => ({ b: NM(FG, i), xy: [FX[i], FY[i]], r: 9, c: FGC, sq, gq, nl: i ? 1 : 0, small: 1, out: 'fade' }));
  const FCH = (is, sq, k = 'bad', gq) => is.map(i => BQ([FX[i], -118], [FX[i], 118], 6 * m, sq, k, gq));
  const QK3 = [[16, 30], [12, 54], [2, 40]]; // 국지 지진: 서 있던 자리에 차례로
  const GSP = { T1: [-62, -40], T2: [62, -40], D1: [-46, 6], D2: [46, 6], H1: [-80, 16], H2: [80, 16], D3: [-22, 42], D4: [22, 42] };
  const WLN = (sq, k, gq) => [-19, 19].map(x => BQ([x, -14], [x, -118], 6 * m, sq, k, gq));
  const TOW = (as, d, sq, k = 'bad', gq) => as.map(a => { const p = P(a, 96); return BQ(p, P(a + 180 + d, 250, p), 6 * K, sq, k, gq); });
  const ROCK = (as, sq, gq) => as.map((a, i) => ({ plat: 'round', xy: P(a, 90), r: 13, h: 34, c: '#8a7460', sq, gq, in: 'rise', topple: (a + 210) % 360, ...(i ? {} : { lb: '돌기둥' }) }));
  const ARCP = (a, r = 90) => GO(['D1', 'T1', 'H1', 'D3', 'D4', 'H2', 'T2', 'D2'], [-24.5, -17.5, -10.5, -3.5, 3.5, 10.5, 17.5, 24.5].map((d, i) => P(a + d, i % 2 ? r - 6 : r + 4)));

  H.add({
    key: 'arc4', raid: '아르카디아 선수권: 크루저급 4', en: ['aac cruiserweight m4', 'm8n', 'r8n'], names: ['아르카디아 선수권: 크루저급 4', '크루저급 4층'], lv: 100,
    BC: { [HB]: HBC, [SH]: SHC, [FG]: FGC, [WW]: WWC, [WS]: WSC },
    ov: { title: '한눈에 보는 크루저급 4', one: '검을 든 쪽을 비우고, 좁아지는 링에서 피하는 레이드',
      lines: ['**군랑검** = 원 → 직선 → 부채꼴', '**환랑검** = 검 든 쪽 절반이 위험', '**잔영검** = 분신 등 뒤가 안전', '**돌기둥** = 잘린 쪽으로 쓰러짐'],
      wipe: '늑대 둘을 제때 못 잡음 · 좁은 링에서 떨어짐',
      text: '1페이즈 반지름 17m 링: 군랑검 · 환영 늑대 · 잔영검 · 빛송곳니 → 늑대머리 둘을 함께 잡기 → 풍진광랑참 다섯 번으로 링이 12m 로 좁아짐 → 2페이즈: 더 빠른 군랑검 · 돌기둥 · 풍랑호파 · 연속 지진을 되풀이.',
      flow: [['검술', '군랑검 · 대지진 공격', '원 → 직선 → 부채꼴', HBC], ['분신', '환랑검 · 잔영검', '검 끝 보기', SHC], ['늑대', '지열파 · 풍검기', '둘을 함께 잡기', WSC], ['좁은 링', '무너짐 · 풍랑호파', '더 빨라진 같은 기술', RED]] },
    PH: RND(LINK(FIX([
      { id: 'ar8n0', name: '준비 · 군랑검', color: HBC,
        wake: '반지름 17m 둥근 링 · 둘레에 닿으면 출혈 · 더 나가면 떨어져 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 공간 베기 = 전체 피해', en: 'Waymarks · Extraplanar Pursuit', cast: '공간 베기',
            d: [...B0()],
            cap: '반지름 17m 둥근 링 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 공간 베기 = 피할 수 없는 전체 피해',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 모두 보스 둘레로 모임.',
              '[공간 베기] 피할 수 없는 전체 피해: 경감과 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HB), face: 'T1' },
              { s: '전체 피해', cast: '공간 베기', by: HB, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['둘레는 출혈'] },

          { h: '일도양단 = 두 탱커가 함께 맞는 직선', en: 'Great Divide', cast: '일도양단',
            d: [...B0(), BQ(C0, [0, -118], 6 * m, 1, 'warn'), BQ(C0, [0, -118], 6 * m, 2, 'bad', 2, { ok: ['T1', 'T2'], c: TBC })],
            cap: '일도양단 = 주탱커 쪽으로 너비 6m 직선 · 나눠 맞는 탱커 공격 → 두 탱커가 함께 서고 나머지는 직선 밖',
            start: 0,
            steps: [
              '[일도양단] 주탱커 쪽으로 너비 6m 직선: 두 탱커가 북쪽에 함께 서고 나머지는 남쪽에 남음.',
              '[일도양단] 두 탱커가 나눠 맞음: 경감을 켜고 치유를 이어 감.'
            ],
            seq: [
              { s: '둘이 함께', cast: '일도양단', by: HB, mv: TANKN, face: 0, mk: ['T1'], mkc: TBC },
              { s: '직선', cast: '일도양단', by: HB, face: 0, mk: ['T1'], mkc: TBC }
            ],
            roles: [['북쪽에서 T2와 함께', '경감'], ['T1 곁으로', '경감'], ['', '탱커 회복'], ['', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 둘이 함께'] },

          { h: '군랑검 = 네 원 → 가로지르는 직선 → 넓은 부채꼴', en: "Wolves' Reign", cast: '군랑검',
            d: [...B0(), ...SHD3(1, 2), ...RGN(m, 76, 1, 'warn'), ...RGN(m, 76, 2, 'bad'), DASH(m, 3, 'warn'), DASH(m, 4), CN([0, -70], 180, 120, 4, 'warn'), CN([0, -70], 180, 120, 5)],
            cap: '군랑검 = 보스 둘레와 분신 셋이 달려간 바깥에 반지름 6m 원 → 보스가 바깥 한 곳에서 맞은편으로 너비 10m 직선 돌진 → 멈춘 자리에서 안쪽으로 120도 부채꼴(맞으면 밀려남) · 방향은 예시',
            start: 0,
            steps: [
              '[군랑검] 분신 셋이 세 방향으로 나감: 분신이 안 가는 틈(예시 북쪽)으로 모임.',
              '[군랑검] 가운데와 바깥 셋에 6m 원이 터지고 보스는 바깥 한 곳(예시 남쪽)으로 뜀: 틈에서 무사.',
              '[군랑검] 보스가 맞은편으로 달릴 직선 예고: 직선 밖, 보스가 멈출 자리 양옆으로.',
              '[군랑검] 가로질러 돌진한 뒤 안쪽을 봄: 그대로 보스 옆에 붙어 있기.',
              '[군랑검] 안쪽으로 넓은 부채꼴: 보스 옆에서 무사.'
            ],
            seq: [
              { s: '틈으로', cast: '군랑검', by: HB, bm: SRUN(76), mv: RING([0, -68]), face: 180, uface: SF3, mk: [] },
              { s: '네 원', cast: '군랑검', by: HB, bm: { [HB]: { to: [0, 76], leap: 1, dl: 0.5 } }, face: 0 },
              { s: '직선 옆으로', cast: '군랑검', by: HB, mv: SD1, face: 0 },
              { s: '돌진', cast: '군랑검', by: HB, bm: { [HB]: { to: [0, -70] } }, face: 180 },
              { s: '부채꼴', cast: '군랑검', by: HB, face: 180 }
            ],
            roles: RL(), sw: { 0: '분신이 바라보는 세 방향을 먼저 봄.' },
            kp: ['틈 → 직선 옆 → 보스 옆'] },

          { h: '대지진 공격 = 표시 대상 곁에 모두 모이기', en: 'Heavensearth', cast: '대지진 공격',
            d: [...B0({ xy: [0, -70] }), ZC([0, 48], 6 * m, 1, 'buf', 2, { c: ORA })],
            cap: '대지진 공격 = 한 명에게 반지름 6m 나눠 맞는 표시 → 모두 모여 나눠 맞음',
            start: 0,
            steps: [
              '[대지진 공격] H1에게 나눠 맞는 표시(예시): 모두 H1 곁으로 모임.',
              '[대지진 공격] 여덟이 나눠 맞음: 광역 치유.'
            ],
            seq: [
              { s: '모이기', cast: '대지진 공격', by: HB, bm: { [HB]: { to: C0 } }, mv: STK([0, 48]), face: 180, mk: ['H1'], mkc: ORA },
              { s: '나눠 맞기', cast: '대지진 공격', by: HB, face: 180, mk: ['H1'], mkc: ORA }
            ],
            roles: [['', '경감'], ['', '경감'], ['표시 대상(예시)', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['모두 함께'] }
        ] },

      { id: 'ar8n1', name: '분신 · 빛송곳니', color: SHC,
        wake: '분신은 때릴 수 없음 · 검을 든 쪽과 나타난 순서만 봄.',
        cards: [
          { h: '환영 늑대 → 환랑검 ×4: 검 든 쪽 절반 피하기', en: "Beckon Moonlight → Moonbeam's Bite", cast: '환랑검',
            d: [...B0(), ...MOON(MN, 1), ...NUM(MN, 1, 1), HALF(0, 'R', 2, 'warn'), HALF(90, 'R', 2, 'warn'), HALF(0, 'R', 3), HALF(90, 'R', 3, 'bad', 3, 0.5), HALF(180, 'R', 4, 'warn'), HALF(270, 'R', 4, 'warn'), HALF(180, 'R', 5), HALF(270, 'R', 5, 'bad', 5, 0.5)],
            cap: '분신 넷이 동서남북에 시계 방향 또는 반시계 방향으로 나타남 → 저마다 검을 왼쪽이나 오른쪽으로 뻗음 → 나타난 순서대로 검 든 쪽 링 절반을 벰 → 1 · 2번이 비우는 칸에서 기다렸다가 3 · 4번이 비우는 칸으로 · 그림은 모두 오른손인 예시',
            start: 0,
            steps: [
              '[환영 늑대 소환] 분신 넷이 차례로 나타남: 나타난 순서와 검을 뻗은 쪽을 외움.',
              '[환랑검 1 · 2번] 첫째는 서쪽, 둘째는 북쪽 절반(예시): 둘 다 안 닿는 남동쪽 칸으로.',
              '[환랑검 1 · 2번] 차례로 베고 지나감: 남동쪽 칸에서 무사.',
              '[환랑검 3 · 4번] 셋째는 동쪽, 넷째는 남쪽 절반: 맞은편 북서쪽 칸으로 건너감.',
              '[환랑검 3 · 4번] 차례로 베고 지나감: 북서쪽 칸에서 무사.'
            ],
            seq: [
              { s: '순서 보기', cast: '환영 늑대 소환', by: HB, mv: HOME, face: 'T1', uface: MFC(MN), mk: [] },
              { s: '남동쪽 칸', cast: '환랑검', by: SH, mv: QUAD(1, 1), face: 'T1' },
              { s: '1 · 2번', cast: '환랑검', by: SH, face: 'T1' },
              { s: '북서쪽 칸', cast: '환랑검', by: NM(SH, 2), mv: QUAD(-1, -1), face: 'T1' },
              { s: '3 · 4번', cast: '환랑검', by: NM(SH, 2), face: 'T1' }
            ],
            roles: RL(), sw: { 0: '분신은 가운데를 보고 섬 · 분신의 오른손 쪽은 내가 볼 때 반대쪽.', 3: '첫 두 분신과 뒤 두 분신이 같은 칸을 비울 때도 있음.' },
            kp: ['1 · 2번 칸 → 3 · 4번 칸'] },

          { h: '잔영검 = 분신 등 뒤로', en: 'Shadowchase', cast: '잔영검',
            d: [RIM, { b: HB, xy: C0, r: 11, c: HBC, gq: 1, out: 'fade' }, ...MKS, ...PENT(0, 60).map((p, i) => ({ b: NM(SH, i), xy: p, r: 8, c: SHC, sq: 2, gq: 3, nl: i ? 1 : 0, out: 'fade' })), ...PLN(0, 60, 8 * m, 2, 'warn'), ...PLN(0, 60, 8 * m, 3)],
            cap: '잔영검 = 보스가 사라지고 분신 다섯이 오각형으로 나타나 저마다 앞으로 너비 8m 직선 → 분신 등 뒤 바깥쪽이 안전',
            start: 0,
            steps: [
              '[잔영검] 보스가 잠깐 사라짐: 분신이 어디에 나타나는지 봄.',
              '[잔영검] 분신 다섯이 가운데를 겨눔: 가까운 분신의 등 뒤로.',
              '[잔영검] 직선 다섯이 링을 가로지름: 등 뒤에서 무사.'
            ],
            seq: [
              { s: '사라짐', cast: '잔영검', by: HB, mv: { T1: [-14, -34], T2: [14, -34], D1: [-40, 12], D2: [40, 12], H1: [-34, 38], H2: [34, 38], D3: [-12, 46], D4: [12, 46] }, face: 'T1' },
              { s: '등 뒤로', cast: '잔영검', by: SH, mv: BHD(0, 90), uface: PFC(SH, 0) },
              { s: '직선 다섯', cast: '잔영검', by: SH }
            ],
            roles: RL(), kp: ['분신 등 뒤'] },

          { h: '빛송곳니 둘 → 둘 → 국지 지진 → 대지진', en: 'Terrestrial Rage: Fanged Charge + Targeted Quake', cast: '돌진 빛송곳니',
            d: [...B0({ sq: 1 }), ...FNG([0, 1], 1, 2), ...FNG([2, 3], 1, 4), ...FCH([0, 1], 1, 'warn'), ...FCH([0, 1], 2), ...FCH([2, 3], 3, 'warn'), ...FCH([2, 3], 4), ...QK3.map((p, i) => ZC(p, 4 * m, 5, 'warn', 5, { dl: i * 0.25 })), ...QK3.map((p, i) => ZC(p, 4 * m, 6, 'bad', 6, { dl: i * 0.3 })), ZC([-40, 46], 6 * m, 7, 'buf', 7, { c: ORA })],
            cap: '빛송곳니 넷이 늘어섬 → 먼저 빛난 둘이 너비 6m 직선 → 나머지 둘이 직선 → 발밑에 반지름 4m 원(국지 지진)이 세 번 → 대지진 공격으로 모이기 · 줄의 방향과 간격은 예시',
            start: 0,
            steps: [
              '[돌진 빛송곳니 1] 빛송곳니 넷 가운데 둘이 먼저 빛남: 그 둘의 앞뒤 직선을 비켜 섬.',
              '[돌진 빛송곳니 1] 두 직선이 지나감: 빈 줄에서 무사.',
              '[돌진 빛송곳니 2] 나머지 둘이 빛남: 방금 지나간 자리로 들어감.',
              '[돌진 빛송곳니 2] 두 직선이 지나감: 터진 자리에서 무사.',
              '[국지 지진 ×3] 발밑에 4m 원이 이어서 생김: 멈추지 말고 비켜 감.',
              '[국지 지진 ×3] 원이 차례로 터짐: 원 밖에서 무사.',
              '[대지진 공격] 표시 대상 곁으로 모두 모임: 여덟이 나눠 맞음.'
            ],
            seq: [
              { s: '첫 줄 피하기', cast: '대지의 분노', by: HB, mv: COL2(41, 24, 12, 11), face: 180 },
              { s: '첫 둘', cast: '돌진 빛송곳니', by: FG, face: 180 },
              { s: '터진 자리로', cast: '돌진 빛송곳니', by: NM(FG, 2), mv: COL2(9, 24, 11, 11), face: 180 },
              { s: '나머지 둘', cast: '돌진 빛송곳니', by: NM(FG, 2), face: 180 },
              { s: '발밑 비우기', cast: '국지 지진', by: HB, mv: RING([-40, 46]), face: 180 },
              { s: '작은 원', cast: '국지 지진', by: HB, face: 180 },
              { s: '모이기', cast: '대지진 공격', by: HB, mv: STK([-40, 46]), face: 180, mk: ['H1'], mkc: ORA }
            ],
            roles: RL(), sw: { 0: '빛이 도는 빛송곳니 둘이 먼저 나감.' },
            kp: ['터진 줄로', '원은 걸어서'] }
        ] },

      { id: 'ar8n2', name: '늑대 둘', color: WSC,
        wake: '보스가 사라지고 늑대머리 둘이 나옴 · 게이지 100 이 되기 전에 둘 다 처치.',
        cards: [
          { h: '빛 늑대 소환: 둘을 모아 지열파 · 풍검기 피하기', en: 'Tactical Pack', cast: '지열파',
            d: [RIM, { b: HB, xy: C0, r: 11, c: HBC, gq: 1, out: 'fade' }, ...MKS, { b: WW, xy: [-19, -8], r: 8, c: WWC, sq: 2, gq: 7 }, { b: WS, xy: [19, -8], r: 8, c: WSC, sq: 2, gq: 7 }, ...WLN(3, 'warn'), ...WLN(4), ...SPZ(GSP, 5 * m, 4), ...WLN(5, 'warn'), ...WLN(6), ZC([0, 48], 6 * m, 5, 'buf', 6, { c: ORA })],
            cap: '바람의 늑대머리 · 땅의 늑대머리 → 둘을 한곳에 모아 광역으로 함께 깎음 → 저마다 정면으로 너비 6m 직선(풍검기 · 지열파) + 같은 때 모두에게 반지름 5m 원(선풍) 또는 나눠 맞는 표시(대지진 공격) → 게이지가 100 이 되면 전멸',
            start: 0,
            steps: [
              '[빛 늑대 소환] 보스가 사라짐: 두 탱커가 한 마리씩 맡을 준비.',
              '[늑대 둘] 두 탱커가 가운데로 끌어 나란히 세움: 광역 공격으로 함께 깎음.',
              '[지열파 · 풍검기 + 선풍] 늑대 앞으로 직선 + 모두에게 원: 정면을 비우고 6m 넘게 흩어짐.',
              '[지열파 · 풍검기 + 선풍] 함께 터짐: 서로 떨어져 무사.',
              '[지열파 · 풍검기 + 대지진 공격] 이번엔 한 명에게 나눠 맞는 표시: 늑대 뒤로 모두 모임.',
              '[지열파 · 풍검기 + 대지진 공격] 함께 터짐: 늑대 뒤에서 여덟이 나눠 맞음.',
              '[늑대 처치] 게이지가 100 이 되기 전에 둘을 함께 처치: 둘 다 쓰러짐.'
            ],
            seq: [
              { s: '보스 사라짐', cast: '빛 늑대 소환', by: HB, mv: { T1: [-28, -34], T2: [28, -34], D1: [-36, 14], D2: [36, 14], H1: [-34, 38], H2: [34, 38], D3: [-12, 46], D4: [12, 46] }, face: 'T1', tg: null, mk: [] },
              { s: '한곳에', mv: { T1: [-19, -34], T2: [19, -34], D1: [-26, 20], D2: [26, 20] }, tg: { T1: WW, D1: WW, D3: WW, H1: WW, T2: WS, D2: WS, D4: WS, H2: WS }, uface: { [WW]: 0, [WS]: 0 } },
              { s: '흩어지기', cast: '지열파', by: WS, mv: GSP, uface: { [WW]: 0, [WS]: 0 }, mk: R8, mkc: ORA },
              { s: '직선 + 원', cast: '풍검기', by: WW, uface: { [WW]: 0, [WS]: 0 }, mk: R8, mkc: ORA },
              { s: '모이기', cast: '지열파', by: WS, mv: STK([0, 48]), uface: { [WW]: 0, [WS]: 0 }, mk: ['H1'], mkc: ORA },
              { s: '직선 + 나눠 맞기', cast: '풍검기', by: WW, uface: { [WW]: 0, [WS]: 0 }, mk: ['H1'], mkc: ORA },
              { s: '함께 처치', mv: { T1: [-30, 12], D1: [-42, 0], H1: [-30, 44], D3: [-12, 34], T2: [30, 12], D2: [42, 0], H2: [30, 44], D4: [12, 34] }, mk: [] }
            ],
            roles: [['바람의 늑대머리', '경감'], ['땅의 늑대머리', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '선풍이 먼저인지 대지진 공격이 먼저인지는 표시를 보고 정함.' },
            kp: ['둘을 함께 깎기'] },

          { h: '풍진광랑참 ×5 → 링이 12m 로 좁아짐', en: 'Ravenous Saber', cast: '풍진광랑참',
            d: [...B0({ sq: 1 }), DN(C0, 12 * m, 97, 1, 'warn', 2), { z: 'donut', xy: C0, r1: 12 * m, r2: 103, k: 'shade', c: '#14101c', flat: 1, sq: 3 }, { z: 'donut', xy: C0, r1: 12 * m - 3, r2: 12 * m, k: 'buf', c: '#58c8e8', sq: 3 }],
            cap: '풍진광랑참 = 전체 피해가 잇달아 다섯 번 → 끝나면 링 바깥쪽이 무너져 반지름 12m 만 남음',
            start: 0,
            steps: [
              '[풍진광랑참] 보스가 가운데로 돌아옴: 모두 안쪽 12m 안으로 모임.',
              '[풍진광랑참] 전체 피해가 잇달아 다섯 번: 경감과 치유를 나눠 이어 감.',
              '[링 좁아짐] 바깥쪽이 사라짐: 이제 반지름 12m 안에서만 움직임.'
            ],
            seq: [
              { s: '안쪽으로', cast: '풍진광랑참', by: HB, mv: HOME, face: 'T1', tg: TGT(HB), mk: [] },
              { s: '다섯 번', cast: '풍진광랑참', by: HB, face: 'T1', tint: FLASH, hits: { n: 5 } },
              { s: '좁아진 링', cast: '풍진광랑참', by: HB, face: 'T1' }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['잇달아 다섯 번'] }
        ] },

      { id: 'ar8n3', name: '좁아진 링', color: RED,
        wake: '반지름 12m 링 · 같은 기술이 더 빨리 옴 · 마지막 묶음까지 하면 군랑검부터 되풀이.',
        cards: [
          { h: '빠른 군랑검 + 지열파 두 줄: 맞으면 떨어짐', en: "Wolves' Reign + Weal of Stone", cast: '군랑검',
            d: [...B0(), ...SHD3(1, 2), ...RGN(K, 79, 1, 'warn'), ...RGN(K, 79, 2, 'bad'), DASH(K, 3, 'warn'), DASH(K, 4), CN([0, -67], 180, 120, 4, 'warn'), CN([0, -67], 180, 120, 5), ...[-55, 55].map((x, i) => ({ b: NM(WS, i), xy: [x, -80], r: 6, c: WSC, sq: 5, gq: 6, nl: i, small: 1, out: 'fade' })), ...[-55, 55].map(x => BQ([x, -100], [x, 110], 6 * K, 5, 'warn')), ...[-55, 55].map(x => BQ([x, -100], [x, 110], 6 * K, 6))],
            cap: '1페이즈와 같은 순서지만 더 빠름 → 부채꼴에 맞으면 링 밖으로 밀려 떨어짐 → 부채꼴 바로 뒤 땅의 늑대머리 둘이 너비 6m 직선(지열파) → 부채꼴이 지나간 가운데로 · 방향과 줄 자리는 예시',
            start: 0,
            steps: [
              '[군랑검] 분신 셋이 나감: 분신이 안 가는 틈(예시 북쪽)으로.',
              '[군랑검] 네 원이 터지고 보스가 바깥 한 곳으로 뜀: 틈에서 무사.',
              '[군랑검] 맞은편으로 달릴 직선 예고: 보스가 멈출 자리 양옆으로.',
              '[군랑검] 돌진하고 안쪽을 봄: 보스 옆에 붙어 있기.',
              '[군랑검 + 지열파] 부채꼴이 터지고 늑대머리 둘이 직선을 준비: 늑대머리 앞이 아닌 곳을 봄.',
              '[지열파] 두 줄이 터짐: 부채꼴이 지나간 가운데에서 무사.'
            ],
            seq: [
              { s: '틈으로', cast: '군랑검', by: HB, bm: SRUN(79), mv: RING([0, -75]), face: 180, uface: SF3, mk: [] },
              { s: '네 원', cast: '군랑검', by: HB, bm: { [HB]: { to: [0, 79], leap: 1, dl: 0.5 } }, face: 0 },
              { s: '직선 옆으로', cast: '군랑검', by: HB, mv: SD2, face: 0 },
              { s: '돌진', cast: '군랑검', by: HB, bm: { [HB]: { to: [0, -67] } }, face: 180 },
              { s: '부채꼴', cast: '군랑검', by: HB, face: 180, uface: { [WS]: 180, [NM(WS, 1)]: 180 } },
              { s: '가운데로', cast: '지열파', by: WS, mv: COL2(-6, -40, 12, 13), face: 180, uface: { [WS]: 180, [NM(WS, 1)]: 180 } }
            ],
            roles: RL(), sw: { 4: '넉백 방지 기술이 있으면 부채꼴에 맞아도 떨어지지 않음.' },
            kp: ['부채꼴에 맞으면 추락', '가운데로'] },

          { h: '대지의 부름 → 참공검: 기둥이 쓰러질 쪽 비우기', en: 'Terrestrial Titans → Titanic Pursuit → Towerfall', cast: '대지의 부름',
            d: [...B0({ xy: [0, -67] }), ...[0, 120, 240].map(a => GND(P(a, 90), 3 * K, 1)), ...ROCK([0, 120, 240], 2, 4), ...TOW([0, 120, 240], 30, 3, 'warn'), ...TOW([0, 120, 240], 30, 4)],
            cap: '대지의 부름 = 링 가장자리 세 곳에 반지름 3m 원 → 돌기둥 셋 → 참공검이 전체 피해와 함께 기둥을 벰 → 기둥마다 잘린 쪽으로 너비 6m 직선으로 쓰러짐(무너짐) → 세 줄 사이 빈칸으로 · 자리와 방향은 예시 · 모두 세 번',
            start: 0,
            steps: [
              '[대지의 부름] 링 가장자리 세 곳에 3m 원 예고: 원을 비켜 섬.',
              '[대지의 부름] 돌기둥 셋이 솟음: 가운데에서 기둥을 둘러봄.',
              '[참공검] 전체 피해와 함께 기둥이 잘림: 비스듬히 잘린 쪽을 보고 어느 기둥도 안 쓰러지는 칸으로.',
              '[무너짐] 세 기둥이 잘린 쪽으로 쓰러짐: 빈칸에서 무사 → 두 번 더 되풀이.'
            ],
            seq: [
              { s: '세 원', cast: '대지의 부름', by: HB, bm: { [HB]: { to: C0 } }, mv: HOME, face: 'T1' },
              { s: '돌기둥', cast: '대지의 부름', by: HB, face: 'T1' },
              { s: '빈칸으로', cast: '참공검', by: HB, mv: ARCP(300), face: 'T1', tint: FLASH },
              { s: '무너짐', cast: '무너짐', by: HB, face: 'T1' }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '잘린 단면이 내려가는 쪽으로 쓰러짐.' },
            kp: ['잘린 쪽으로 쓰러짐'] },

          { h: '잔영검 → 풍랑호파: 등 뒤에서 한 칸 옆으로', en: 'Shadowchase → Roaring Wind', cast: '풍랑호파',
            d: [RIM, { b: HB, xy: C0, r: 11, c: HBC, gq: 1, out: 'fade' }, ...MKS, ...PENT(0, 66).map((p, i) => ({ b: NM(SH, i), xy: p, r: 8, c: SHC, sq: 1, gq: 2, nl: i ? 1 : 0, out: 'fade' })), ...PLN(0, 66, 8 * K, 1, 'warn'), ...PLN(0, 66, 8 * K, 2), ...PENT(36, 66).map((p, i) => ({ b: NM(WW, i), xy: p, r: 7, c: WWC, sq: 3, gq: 4, nl: i ? 1 : 0, out: 'fade' })), ...PLN(36, 66, 8 * K, 3, 'warn'), ...PLN(36, 66, 8 * K, 4)],
            cap: '분신 다섯의 직선(잔영검) → 분신이 없던 다섯 자리에 바람의 늑대머리가 나타나 같은 너비 8m 직선(풍랑호파) → 언제나 쏘는 쪽 등 뒤로',
            start: 0,
            steps: [
              '[잔영검] 분신 다섯이 가운데를 겨눔: 가까운 분신의 등 뒤로.',
              '[잔영검] 직선 다섯이 링을 가로지름: 등 뒤에서 무사.',
              '[풍랑호파] 분신 사이사이에 바람의 늑대머리 다섯: 바깥을 따라 한 칸 옆 늑대머리 등 뒤로.',
              '[풍랑호파] 다시 직선 다섯: 늑대머리 뒤에서 무사.'
            ],
            seq: [
              { s: '분신 뒤로', cast: '잔영검', by: SH, mv: BHD(0, 91), uface: PFC(SH, 0) },
              { s: '직선 다섯', cast: '잔영검', by: SH, uface: PFC(SH, 0) },
              { s: '한 칸 옆', cast: '풍랑호파', by: WW, mv: BHD(36, 91), uface: PFC(WW, 36) },
              { s: '다시 다섯', cast: '풍랑호파', by: WW, uface: PFC(WW, 36) }
            ],
            roles: RL(), sw: { 0: '이 묶음 사이에 돌진 빛송곳니 두 쌍도 함께 지나감 · 터진 줄로 옮기는 방법은 같음.' },
            kp: ['분신 뒤 → 한 칸 옆'] },

          { h: '공간 베기 → 연속 지진 공격 = 다섯 번 나눠 맞기', en: 'Extraplanar Pursuit → Tracking Tremors', cast: '연속 지진 공격',
            d: [...B0({ sq: 1 }), ZC([0, 42], 6 * K, 2, 'buf', 3, { c: ORA })],
            cap: '연속 지진 공격 = 한 명에게 반지름 6m 나눠 맞는 표시 → 잇달아 다섯 번 → 끝까지 흩어지지 않기',
            start: 0,
            steps: [
              '[공간 베기] 전체 피해: 치유하며 남쪽으로 모일 준비.',
              '[연속 지진 공격] H1에게 나눠 맞는 표시(예시): 모두 H1 곁으로.',
              '[연속 지진 공격] 잇달아 다섯 번 나눠 맞음: 다섯 번이 끝날 때까지 그대로.'
            ],
            seq: [
              { s: '전체 피해', cast: '공간 베기', by: HB, mv: HOME, face: 'T1', tint: FLASH },
              { s: '모이기', cast: '연속 지진 공격', by: HB, mv: STK([0, 42]), face: 180, mk: ['H1'], mkc: ORA },
              { s: '다섯 번', cast: '연속 지진 공격', by: HB, face: 180, mk: ['H1'], mkc: ORA, hits: { n: 5 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['표시 대상(예시)', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['다섯 번 내내 함께'] },

          { h: '환영 늑대 2 → 지열파 대각 넷 → 국지 지진', en: "Moonbeam's Bite 2 + Weal of Stone + Targeted Quake", cast: '환랑검',
            d: [...B0(), ...MOON(MN, 1, 4), HALF(0, 'R', 1, 'warn'), HALF(90, 'R', 1, 'warn'), HALF(0, 'R', 2), HALF(90, 'R', 2, 'bad', 2, 0.35), HALF(180, 'R', 2, 'warn', 2, 0.65), HALF(270, 'R', 2, 'warn', 2, 0.65), HALF(180, 'R', 3, 'bad', 3, 0.4), HALF(270, 'R', 3, 'bad', 3, 0.7), ...XWF(K, 4, 5), ...XLN(K, 4, 'warn'), ...XLN(K, 5), ...[0, 90, 180, 270].map(a => ZC(P(a, 90), 4 * K, 6, 'warn', 6, { clip: 1 })), ...[0, 90, 180, 270].map(a => ZC(P(a, 90), 4 * K, 7, 'bad', 7, { clip: 1 }))],
            cap: '환랑검 넷이 이번엔 훨씬 빠르게 이어짐 → 땅의 늑대머리 넷이 대각으로 너비 6m 직선씩(지열파) → 동서남북 끝만 안전 → 발밑에 국지 지진이 세 번 · 방향은 예시',
            start: 0,
            steps: [
              '[환랑검 1 · 2번] 처음 두 분신의 검 든 쪽을 봄: 안 닿는 칸(예시 남동쪽)으로.',
              '[환랑검 1 · 2번] 절반이 차례로 베임: 곧바로 3 · 4번이 비우는 칸을 봄.',
              '[환랑검 3 · 4번] 맞은편 칸(예시 북서쪽)으로 빠르게 건너감: 칸 안에서 무사.',
              '[지열파] 대각에 땅의 늑대머리 넷: 동서남북 가장자리로 흩어짐.',
              '[지열파] 대각 직선 넷이 함께 터짐: 동서남북 끝에서 무사.',
              '[국지 지진 ×3] 발밑에 4m 원 예고: 안쪽으로 걸어 나옴.',
              '[국지 지진 ×3] 차례로 터짐: 멈추지 말고 비켜 가면 끝.'
            ],
            seq: [
              { s: '1 · 2번 칸', cast: '환랑검', by: SH, mv: QUAD(1, 1), face: 'T1', uface: MFC(MN), mk: [] },
              { s: '1 · 2번', cast: '환랑검', by: SH, face: 'T1' },
              { s: '3 · 4번', cast: '환랑검', by: NM(SH, 2), mv: QUAD(-1, -1), face: 'T1' },
              { s: '동서남북', cast: '지열파', by: WS, mv: { T1: [-7, -92], D3: [7, -92], H2: [92, -7], D4: [92, 7], T2: [7, 92], D2: [-7, 92], H1: [-92, -7], D1: [-92, 7] }, face: 'T1', uface: XFC },
              { s: '대각 직선', cast: '지열파', by: WS, face: 'T1', uface: XFC },
              { s: '안쪽으로', cast: '국지 지진', by: HB, mv: RP(RING(C0, 34), 0), face: 'T1' },
              { s: '작은 원', cast: '국지 지진', by: HB, face: 'T1' }
            ],
            roles: RL(), sw: { 2: '둘째 분신이 베자마자 움직여야 늦지 않음.' },
            kp: ['빠르게 두 칸', '동서남북 끝'] }
        ] }
    ]))),
    GL: [
      ['군랑검', '어디에 서?', '분신이 안 가는 틈 → 직선 옆 → 보스 옆.'],
      ['환랑검', '검 든 쪽은?', '분신이 볼 때의 왼쪽 · 오른쪽 절반이 위험.'],
      ['잔영검 · 풍랑호파', '안전한 곳은?', '쏘는 쪽 등 뒤 · 다음은 한 칸 옆.'],
      ['빛 늑대 소환', '무엇부터 잡아?', '둘을 모아 함께 · 게이지 100 이면 전멸.'],
      ['무너짐', '기둥은 어디로?', '비스듬히 잘린 쪽으로 쓰러짐.']
    ],
    EV: [
      ['ar8n0', 12, '공간 베기', 'aoe', null, 0, 2],
      ['ar8n0', 19, '일도양단', 'tb', 'T1', 1, 2],
      ['ar8n0', 71, '대지진 공격', 'stack', null, 3, 2],
      ['ar8n1', 142, '대지진 공격', 'stack', null, 2, 7],
      ['ar8n2', 173, '선풍 / 대지진 공격', 'big', null, 0, 4],
      ['ar8n2', 189, '선풍 / 대지진 공격', 'stack', null, 0, 6],
      ['ar8n2', 205, '선풍 / 대지진 공격', 'big', null, null, 0],
      ['ar8n2', 257, '풍진광랑참 ×5', 'aoe', null, 1, 2],
      ['ar8n3', 302, '참공검', 'aoe', null, 1, 3],
      ['ar8n3', 333, '공간 베기', 'aoe', null, null, 0],
      ['ar8n3', 340, '일도양단', 'tb', 'T1', null, 0],
      ['ar8n3', 398, '공간 베기', 'aoe', null, 3, 1],
      ['ar8n3', 405, '연속 지진 공격 ×5', 'stack', null, 3, 3],
      ['ar8n3', 451, '공간 베기', 'aoe', null, null, 0],
      ['ar8n3', 457, '연속 지진 공격 ×5', 'stack', null, null, 0],
      ['ar8n3', 469, '일도양단', 'tb', 'T1', null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '크루저급 4(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1025 아르카디아 선수권: 크루저급 4 · 하울링 블레이드(BNpcName 13843) · 하울링 블레이드의 환영(13845) · 바람의 늑대머리(13846) · 땅의 늑대머리(13847) · 빛송곳니(13848~13850) · 공간 베기(A74E) · 일도양단(A38D 60m × 6m) · 군랑검(원 A973~A976 · A926~A92F 6m · 직선 A978 36m × 10m · A968 28m × 10m · 부채꼴 A97A · A7B0 40m) · 대지진 공격(A38A · A383 6m) · 환영 늑대 소환(A97B · A375) · 환랑검(A97C · A97D · A376 · A377 40m × 20m) · 잔영검(A981 · A374 40m × 8m) · 대지의 분노(A386) · 돌진 빛송곳니(A385 46m × 6m) · 국지 지진(A388 4m) · 빛 늑대 소환(A37C) · 선풍(A382 5m) · 지열파(A3A7 · A989 · A98D 40m × 6m) · 풍검기(A3A5 40m × 6m) · 풍진광랑참(A743~A745 · A9FC · A37F) · 대지의 부름(A935 3m) · 참공검(A750) · 무너짐(A933 30m × 6m) · 풍랑호파(A985 40m × 8m) · 연속 지진 공격(A4E3 6m).'
      + ' 자료: 공개 타임라인(cactbot r8n: 순서 · 시각) · 공개 모듈(BossmodReborn M08N: 크기 · 링 17m → 12m · 돌기둥 자리) · 영문 위키(처리 · 순서).'
      + ' 확인 못 함: 일반 군랑검의 바깥 원과 멈추는 자리의 정확한 거리(영웅 쪽 숫자로 맞춘 예시) · 군랑검 뒤 지열파 두 줄의 정확한 자리 · 처음 링에서 빛송곳니 넷의 간격과 잔영검 분신 거리(영웅 간격을 씀) · 돌기둥이 쓰러지는 방향 묶음 전부 · 방향과 표시 대상은 모두 예시.'
      + ' 그림에서 줄인 것: 링이 좁아진 뒤에는 1m 를 크게 그려 같은 크기로 보임 · 국지 지진 세 번을 한 번에 그림.'
      + ' 엔진 바람: 한 카드 안에서 링 크기가 줄어드는 바닥 · 비스듬히 잘려 쓰러지는 기둥.'
  });

  /* =========================== 영웅 · 전반 (반지름 12m 링 · 1m = 8.33) =========================== */
  const OW = o => Object.assign({}, o);
  const CROSS = (a, sq, k = 'bad', gq) => [a, a + 90].map(d => BQ(P(d, 15 * K), P(d + 180, 15 * K), 6 * K, sq, k, gq));
  const FG4 = (a, sq, gq) => [0, 90, 180, 270].map((d, i) => ({ b: NM(FG, i), xy: P(a + d, 30), r: 7, c: FGC, sq, gq, nl: i ? 1 : 0, small: 1, out: 'fade' }));
  const FF4 = a => Object.fromEntries([0, 90, 180, 270].map((d, i) => [NM(FG, i), (a + d) % 360]));
  const EIGHT = [['D4', 30], ['H2', 60], ['D2', 120], ['T2', 150], ['D1', 210], ['H1', 240], ['D3', 300], ['T1', 330]];
  const PAIR = (a, r = 50, dv = 6.6) => ({ T1: P(a - dv, r), D3: P(a + dv, r), H2: P(a + 90 - dv, r), D4: P(a + 90 + dv, r), D2: P(a + 180 - dv, r), T2: P(a + 180 + dv, r), D1: P(a + 270 - dv, r), H1: P(a + 270 + dv, r) });
  const FAN4 = (a, sq, k = 'bad') => [['T1', 0], ['H2', 90], ['T2', 180], ['H1', 270]].map(([r, d]) => CN(C0, a + d, 30, sq, k, sq, k === 'bad' ? { ok: { T1: ['T1', 'D3'], H2: ['H2', 'D4'], T2: ['T2', 'D2'], H1: ['H1', 'D1'] }[r], c: ORA } : {}));
  const L0 = [0, -67], dirTo = p => (Math.atan2(p[0] - L0[0], -(p[1] - L0[1])) * 180 / Math.PI + 360) % 360;
  const BAIT = (pos, sq) => [['T1', 60, ['T1']], ['T2', 60, ['T2']], ['H1', 30, ['H1', 'D1', 'D3']], ['H2', 30, ['H2', 'D2', 'D4']]].map(([r, w, ok]) => CN(L0, r1(dirTo(pos[r])), w, sq, 'bad', sq, { ok, c: w === 60 ? TBC : ORA }));
  const REV = { T1: [-94, 14], H1: [-30, 64], D1: [-19, 77], D3: [-38, 79], T2: [94, 14], H2: [30, 64], D2: [19, 77], D4: [38, 79] };
  const REW = { T1: [-94, 14], H1: [-52, 62], D1: [-48, 77], D3: [-64, 70], T2: [94, 14], H2: [52, 62], D2: [48, 77], D4: [64, 70] };
  const EMI = { T1: [-25, -85], H1: [-58, -54], D1: [-48, -63], D3: [-68, -60], T2: [25, -85], H2: [58, -54], D2: [48, -63], D4: [68, -60] };
  const EMW = Object.assign({}, EMI, { T1: [-47, -82], T2: [47, -82] });
  // 천년의 풍화: 북쪽 끝에서 시계 방향으로 36도씩 다섯 머리
  const DKA = [0, 36, 72, 108, 144];
  const DKW = (sq, gq) => DKA.map((a, i) => ({ b: NM(WW, i), xy: P(a, 97), r: 7, c: WWC, sq, gq: gq[i], nl: i ? 1 : 0, out: 'fade' }));
  const DKF = Object.fromEntries(DKA.map((a, i) => [NM(WW, i), a + 180]));
  const DKL = (i, sq, k = 'bad', gq) => BQ(P(DKA[i], 96), P(DKA[i] + 180, 118), 8 * K, sq, k, gq);
  const MIR = o => { const E1 = { T1: 'T2', H1: 'H2', D1: 'D2', D3: 'D4' }, q = {}; Object.entries(o).forEach(([k, v]) => { q[k] = v; q[E1[k]] = [-v[0], -v[1]].map(r1); }); return q; };
  const DK0 = GO(['H1', 'T1', 'D3', 'D1', 'H2', 'T2', 'D4', 'D2'], [[-48, -12], [-30, -12], [-48, 12], [-30, 12], [48, -12], [30, -12], [48, 12], [30, 12]]);
  const DK1 = MIR({ T1: [-40, 13], H1: [-93, 5], D1: [-39, -37], D3: [-64, -60] });
  const DK2 = MIR({ T1: P(328, 60), D1: P(346, 48), H1: P(313, 90), D3: P(342, 86) });
  const DK3 = MIR({ D1: P(36, 43), D3: P(36, 94), T1: P(354, 80), H1: P(78, 80) });
  const TW = (p, r, sq, gq, c = ORA) => [...(gq > sq ? [ZC(p, r, sq, 'buf', gq - 1, { c })] : []), ZC(p, r, gq, 'buf', gq, { c })];
  // 천년의 태풍: 십자 늑대머리 넷 · 대각 탑 넷
  const CW4 = [0, 90, 180, 270], CWF = Object.fromEntries(CW4.map((a, i) => [NM(WW, i), (a + 180) % 360]));
  const NEAR = { T1: P(9, 27), H2: P(99, 27), T2: P(189, 27), H1: P(279, 27), D3: P(315, 27), D4: P(45, 27), D2: P(135, 27), D1: P(225, 27) };
  const FARR = { T1: P(5, 95), H2: P(95, 95), T2: P(185, 95), H1: P(275, 95), D3: P(315, 80), D4: P(45, 80), D2: P(135, 80), D1: P(225, 80) };
  const LK = [['T1', 2], ['H2', 3], ['T2', 0], ['H1', 1]];
  // 돌기둥 둘(동서) · 북동 / 남서로 쓰러짐 → 북서 · 남동 끝이 빔
  const uv = (u, v) => [r1((-u - v) / Math.SQRT2), r1((-u + v) / Math.SQRT2)];
  const CORN = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [uv(87, -7), uv(87, 3), uv(87, 13), uv(87, 23), uv(87, 33), uv(86.5, 42.5), uv(96.4, -2), uv(96, 8)]);
  const PIL2 = [[-58, 0], [58, 0]];
  const PFL = (sq, k = 'bad', gq) => [BQ([-58, 0], P(45, 30 * K, [-58, 0]), 10 * K, sq, k, gq), BQ([58, 0], P(225, 30 * K, [58, 0]), 10 * K, sq, k, gq)];
  const FCR = (xy, a, sq, k = 'bad', gq) => [a, a + 90].map(d => BQ(P(d, 21 * K, xy), P(d + 180, 21 * K, xy), 7 * K, sq, k, gq));
  // 쫄: 안쪽 8m 가 즉사 장판
  const PIT = (sq, gq, k = 'bad') => ZC(C0, 8 * K, sq, k, gq, k === 'bad' ? { hole: 1, c: '#a02848' } : {});
  const wW = P(270, 84), wE = P(90, 84);
  const PK1 = { T1: P(250, 84), D1: P(284, 75), D3: P(283, 93), H1: P(298, 84), T2: P(70, 84), D2: P(104, 75), D4: P(103, 93), H2: P(118, 84) };
  const PK0 = Object.fromEntries(Object.entries(PK1).map(([k, v]) => [k, [-v[0], v[1]]]));
  // 대지의 분노: 북서 - 남동 방향 빛송곳니 줄 (가운데에서 옆으로 d m)
  const dg = (s, d) => [r1((-s + d) / Math.SQRT2), r1((-s - d) / Math.SQRT2)];
  const RG = [2.5, -7.5, -2.5, 7.5].map(v => v * K), RGS = [6, -24, 62, -6];
  const FDG = (is, sq, gq) => is.map(i => ({ b: NM(FG, i), xy: dg(RGS[i], RG[i]), r: 9, c: FGC, sq, gq, nl: i ? 1 : 0, small: 1, out: 'fade' }));
  const FDC = (is, sq, k = 'bad', gq) => is.map(i => BQ(dg(124, RG[i]), dg(-124, RG[i]), 6 * K, sq, k, gq));
  const TR1 = Object.assign(GO(['H1', 'T1', 'T2', 'H2'], [dg(18, -21), dg(6, -21), dg(-6, -21), dg(-18, -21)]), { D3: [0, -93], D1: dg(90, -22), D4: [94, 8], D2: dg(-90, -22) });
  const TR2 = Object.assign(GO(['H1', 'T1', 'T2', 'H2'], [dg(18, 21), dg(6, 21), dg(-6, 21), dg(-18, 21)]), { D3: dg(80, 22), D1: P(262, 92), D4: dg(-84, 24), D2: P(188, 92) });
  const SHB = a0 => ({ D1: P(a0 - 9.9, 94), D3: P(a0 - 3.3, 94), D4: P(a0 + 3.3, 94), D2: P(a0 + 9.9, 94), H2: P(a0 + 72, 91), T2: P(a0 + 144, 91), H1: P(a0 + 216, 91), T1: P(a0 + 288, 91) });
  // 환영 늑대 2: 동 → 북 → 서 → 남 (반시계)
  const MS = [[90, 'R'], [0, 'R'], [270, 'L'], [180, 'R']];
  const MS1 = { D3: [-14, 92], D1: [-5, 34], D2: [34, -5], D4: [92, -14], T1: [54, 54], H1: [66, 54], T2: [54, 66], H2: [66, 66] };
  const MS2 = { H1: [-94, 13.5], T1: [-42, 4], T2: [-4, 42], H2: [-13.5, 94], D1: [-58, 58], D3: [-67.5, 58], D2: [-58, 67.5], D4: [-67.5, 67.5] };

  /* =========================== 영웅 · 후반 (발판 다섯 · 1m = 5) =========================== */
  const Q = 5, PR = 40, PD = 17.5 * Q, BG = { S: 180, SW: 252, NW: 324, NE: 36, SE: 108 }, PLX = Object.fromEntries(Object.entries(BG).map(([k, a]) => [k, P(a, PD)])), ALL5 = ['S', 'SW', 'NW', 'NE', 'SE'];
  const FLOOR = { arena: 'rect', w: 132, h: 132, rail: false, tiles: 0 }, VOID = { z: 'donut', xy: C0, r1: 0.5, r2: 190, k: 'shade', env: 1, c: '#0a0812', flat: 1, clip: 1 };
  const DSK = (ks = ALL5, gq) => ks.map(k => Object.assign({ plat: 'round', xy: PLX[k], r: PR, h: 0.8, c: '#6a5a50' }, gq ? { gq } : {}));
  const PAD = (ks = ALL5, gq) => ks.flatMap(k => [-120, 120].map(d => Object.assign({ z: 'c', xy: P(BG[k] + d, 6 * Q, PLX[k]).map(r1), r: 4, k: 'buf', c: '#9ad8ff', env: 1 }, gq ? { gq } : {})));
  const MK2 = [];
  // 부서진 발판: 발판은 그림에서 뺄 수 없어 어두운 바닥으로 덮음
  const BRK = (k, sq, gq = 9) => [0, 1, 2].map(() => ({ z: 'c', xy: PLX[k], r: PR + 1.5, k: 'shade', c: '#56545e', flat: 1, ...(sq ? { sq } : {}), gq }));
  const B2 = (o = {}, gone = [], lastS) => [FLOOR, VOID, ...DSK(ALL5.filter(k => !gone.includes(k) && !(lastS && k === 'S'))), ...(lastS ? [...DSK(['S']), ...BRK('S', lastS)] : []), ...PAD(ALL5.filter(k => !gone.includes(k) && !(lastS && k === 'S'))), Object.assign({ b: HB, xy: C0, r: 22, c: HBC }, o), ...MK2];
  const on = (k, pts, list) => GO(list, pts.map(p => [r1(PLX[k][0] + p[0]), r1(PLX[k][1] + p[1])]));
  const SQ4 = [[-9, -9], [9, -9], [-9, 9], [9, 9]];
  const RN8 = (k, d = 16) => GO(R8, [0, 45, 90, 135, 180, 225, 270, 315].map(a => P(a, d, PLX[k]).map(r1)));
  const PZ = (k, sq, kd = 'bad', gq, o) => ZC(PLX[k], PR, sq, kd, gq, o);
  const ODD = ['T1', 'H1', 'D1', 'D3'], EVN = ['T2', 'H2', 'D2', 'D4'];
  const LINE4 = [[0, -27], [0, -9], [0, 9], [0, 27]];
  const RAYL = S(on('SW', LINE4, ['T1', 'D1', 'H1', 'D3']), on('SE', LINE4, ['T2', 'D2', 'H2', 'D4']));
  // 발판 절반 직선(31m × 8m): s = 가운데를 볼 때 오른쪽(1) / 왼쪽(-1)
  const HLF = (k, s, sq, kd = 'bad', gq) => { const o = P(BG[k] - 90, 4 * Q * s); return BQ(P(BG[k], 130, o), P(BG[k], 40, o), 8 * Q, sq, kd, gq, {}); };
  const FGP = (k, s, i, sq, gq) => ({ b: NM(FG, i), xy: P(BG[k], 136, P(BG[k] - 90, 4 * Q * s)).map(r1), r: 9, c: FGC, sq, gq, nl: i ? 1 : 0, small: 1, out: 'fade' });
  const HSD = { SW: 1, NW: -1, NE: 1, SE: -1, S: 1 };
  const SIDE = (k, s, d = 0, q = 17) => P(BG[k], PD + d, P(BG[k] - 90, -q * s)).map(r1);
  const RAY5 = { T1: SIDE('NW', HSD.NW), H1: SIDE('SW', HSD.SW, -8), D1: SIDE('SW', HSD.SW, 10), D3: SIDE('S', HSD.S), T2: SIDE('NE', HSD.NE), H2: SIDE('SE', HSD.SE, -10), D2: SIDE('SE', HSD.SE, 4), D4: SIDE('SE', HSD.SE, 18) };
  const RAYM = S(on('NW', [[0, 0]], ['T1']), on('S', [[0, 0]], ['D3']), on('NE', [[0, 0]], ['T2']), on('SW', [[0, -9], [0, 9]], ['D1', 'H1']), on('SE', [[0, -14], [0, 0], [0, 14]], ['D2', 'H2', 'D4']));
  const HERO = GO(R8, [[4, 51.5], [12.5, 53], [4, 60.5], [13, 61.5], [22.5, 58.5], [22, 67.3], [13, 69.7], [4, 69.5]]);
  const PRS = r => S(GO(['T1', 'H1'], [P(248, r), P(256, r)]), GO(['D1', 'D3'], [P(320, r), P(328, r)]), GO(['D2', 'D4'], [P(32, r), P(40, r)]), GO(['T2', 'H2'], [P(104, r), P(112, r)]));
  const DUO = (k, r, l) => GO(l, [P(BG[k] - 360 * 6 / (2 * Math.PI * r), r).map(r1), P(BG[k] + 360 * 6 / (2 * Math.PI * r), r).map(r1)]);
  const TMP = (st, bt, rest) => S(DUO(st[0], 119, st[1]), DUO(bt[0], 62, bt[1]), ...rest.map(([k, l]) => DUO(k, 60, l)));
  const TPB = (k, sq, kd, gq, o) => BQ(P(BG[k], 24), P(BG[k], 200), 16 * Q, sq, kd, gq, o);
  const TPS = (k, sq, gq) => ZC(P(BG[k], 119).map(r1), 6 * Q, sq, 'buf', gq, { c: ORA });
  const TPV = (k, sq, gq, dl) => ({ z: 'c', xy: P(BG[k], 126).map(r1), r: 9 * Q, k: 'bad', c: '#a02848', clip: 1, sq, ...(gq ? { gq } : {}), ...(dl ? { dl } : {}) });
  // 회천동지: 남쪽 발판만 크게 (1m = 9 · 발판 가운데 [0, 50] · 보스 [0, -107.5])
  const W = 9, WP = [0, 50], WB = [0, -107.5];
  const B3 = () => [FLOOR, VOID, { plat: 'round', xy: WP, r: 8 * W, h: 0.8, c: '#6a5a50' }, ...[-60, 60].map(d => ({ z: 'c', xy: P(d, 6 * W, WP).map(r1), r: 7, k: 'buf', c: '#9ad8ff', env: 1 })), { b: HB, xy: WB, r: 26, c: HBC }];
  const CC = {
    in: (sq, kd) => CN(WB, 180, 60, sq, kd, sq, { r1: 16 * W, len: 28 * W }),
    out: (sq, kd) => CN(WB, 180, 60, sq, kd, sq, { len: 22 * W }),
    ln: (sq, kd) => BQ([0, -70], [0, 140], 12 * W, sq, kd, sq),
    dn: (sq, kd) => DN(WP, 4 * W, 13 * W, sq, kd, sq)
  };
  const FLX = (s, l) => GO(R8, l.map(([x, y]) => [x * s, y]));
  const TI = s => FLX(s, [[5, -13], [19, -11], [33, -4], [5, 1], [19, 3], [33, 10], [5, 15], [19, 17]]);
  const TO = s => FLX(s, [[5, 98], [19, 97], [33, 95], [46, 93], [5, 112], [19, 111], [33, 107], [56, 88]]);
  const TL = s => FLX(s, [[59.5, 17], [63, 26], [65.5, 35.5], [67, 45], [67, 55], [65.5, 64.5], [63, 74], [59.5, 83]]);
  const TC = s => FLX(s, [[5, 20], [15, 28], [5, 38], [15, 46], [24, 56], [5, 57], [15, 66], [5, 76]]);
  const H8 = (s, sq, kd) => BQ([36 * s, 140], [36 * s, -40], 72, sq, kd, sq);
  const FH8 = (s, i, sq, gq) => ({ b: NM(FG, i), xy: [36 * s, 129], r: 8, c: FGC, sq, gq, nl: i ? 1 : 0, small: 1, out: 'fade' });

  H.add({
    key: 'arcs4', raid: '아르카디아 선수권: 크루저급(영웅) 4', en: ['aac cruiserweight m4 savage', 'm8s', 'r8s'], names: ['아르카디아 선수권: 크루저급(영웅) 4', '크루저급 영웅 4층'], lv: 100,
    BC: { [HB]: HBC, [SH]: SHC, [FG]: FGC, [WW]: WWC, [WS]: WSC, [EW]: WWC, [ES]: WSC },
    ov: { title: '한눈에 보는 크루저급(영웅) 4', one: '전반은 둥근 링, 후반은 다섯 발판을 오가는 레이드',
      lines: ['**마기술** = 땅은 밖 · 바람은 안', '**군랑검** = 절단은 옆 · 회전은 끝', '**강인일섬** = 밟던 발판이 부서짐', '**빛 폭탄** = 발판마다 8연속'],
      wipe: '저주흔 못 지움 · 전반 전멸기 · 빛 폭탄 비움',
      text: '전반 반지름 12m 링: 마기술 · 군랑검 · 천년의 풍화 · 돌기둥 → 늑대머리 둘과 저주흔 → 대지의 분노 · 환영 늑대 → 전멸기 전에 처치. 후반 발판 다섯: 마광 · 개수일촉 · 바람지진 각인 · 쌍아폭풍격 · 회천동지 · 고고한 늑대의 저주 → 8연속 빛 폭탄으로 발판이 하나씩 사라짐.',
      flow: [['링', '마기술 · 군랑검 · 풍화', '여덟 방향 자리 외우기', HBC], ['늑대', '저주흔 셋', '짧은 사람부터 지우기', WSC], ['분신', '대지의 분노 · 환랑검', '모이기와 흩어지기 번갈아', SHC], ['발판', '마광 · 쌍아폭풍격', '발판 순서 외우기', SKY], ['마지막', '8연속 빛 폭탄 ×5', '무적 · 경감 순서', RED]] },
    PH: RND(LINK(FIX([
      { id: 'ar8s0', name: '준비 · 마기술', color: HBC,
        wake: '반지름 12m 둥근 링 · 둘레에 닿으면 출혈 · 더 나가면 떨어져 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 공간 베기 = 전체 피해', en: 'Waymarks · Extraplanar Pursuit', cast: '공간 베기',
            d: [...B0()],
            cap: '반지름 12m 둥근 링 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 짝: T1 D3 = A · 1 / H2 D4 = B · 2 / T2 D2 = C · 3 / H1 D1 = D · 4 · 홀수조 T1 H1 D1 D3 · 짝수조 T2 H2 D2 D4',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 네 짝이 맡을 징을 정함.',
              '[공간 베기] 피할 수 없는 전체 피해: 경감과 광역 치유.'
            ],
            seq: [
              { s: '징', mv: PAIR(0), tg: TGT(HB), face: 'T1' },
              { s: '전체 피해', cast: '공간 베기', by: HB, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['A · 1 (D3와)', '경감'], ['C · 3 (D2와)', '경감'], ['D · 4 (D1과)', '광역 치유'], ['B · 2 (D4와)', '광역 치유'], ['H1과 짝', ''], ['T2와 짝', ''], ['T1과 짝', ''], ['H2와 짝', '']],
            kp: ['징 = 네 짝'] },

          { h: '바람의 마기술 = 보스 가까이 둘씩', en: 'Windfang', cast: '바람의 마기술',
            d: [...B0(), DN(C0, 8 * K, 190, 1, 'warn'), DN(C0, 8 * K, 190, 2), ...CROSS(45, 1, 'warn'), ...CROSS(45, 2), ...FG4(45, 1, 2), ...FAN4(0, 1, 'warn'), ...FAN4(0, 2)],
            cap: '바람의 마기술 = 보스 둘레 8m 밖이 모두 위험한 도넛 + 탱커 · 힐러 넷 또는 딜러 넷을 향한 30도 부채꼴(둘이 나눠 맞음) + 빛송곳니의 너비 6m 직선이 십자 또는 X자 → 짝끼리 보스 가까이, 빛송곳니가 안 겨눈 방향으로',
            start: 0,
            steps: [
              '[바람의 마기술] 빛송곳니가 X자로 섬(예시): 짝끼리 동서남북으로, 보스에게서 6m 안팎.',
              '[바람의 마기술] 도넛 · X자 직선 · 부채꼴 넷이 함께: 둘씩 나눠 맞고 무사.'
            ],
            seq: [
              { s: '짝끼리 안으로', cast: '바람의 마기술', by: HB, form: { [HB]: '바람' }, mv: PAIR(0), face: 'T1', uface: FF4(45), mk: ['T1', 'T2', 'H1', 'H2'], mkc: GRN },
              { s: '도넛 + 부채꼴', cast: '바람의 마기술', by: HB, face: 'T1', uface: FF4(45), mk: ['T1', 'T2', 'H1', 'H2'], mkc: GRN }
            ],
            roles: [['A (D3와)', ''], ['C (D2와)', ''], ['D (D1과)', '광역 치유'], ['B (D4와)', '광역 치유'], ['H1과 나눠 맞기', ''], ['T2와 나눠 맞기', ''], ['T1과 나눠 맞기', ''], ['H2와 나눠 맞기', '']],
            sw: { 0: '빛송곳니가 십자면 짝끼리 대각 1 · 2 · 3 · 4 쪽으로 섬.' },
            kp: ['바람 = 안쪽에 둘씩'] },

          { h: '땅의 마기술 = 밖에서 여덟 방향 하나씩', en: 'Stonefang', cast: '땅의 마기술',
            d: [...B0(), ZC(C0, 9 * K, 1, 'warn'), ZC(C0, 9 * K, 2), ...CROSS(0, 1, 'warn'), ...CROSS(0, 2), ...FG4(0, 1, 2), ...EIGHT.map(([r, a]) => CN(C0, a, 30, 1, 'warn')), ...EIGHT.map(([r, a]) => CN(C0, a, 30, 2, 'bad', 2, { ok: [r], c: ORA }))],
            cap: '땅의 마기술 = 보스 둘레 9m 원 + 여덟 명 저마다를 향한 30도 부채꼴 + 빛송곳니의 너비 6m 직선이 십자 또는 X자 → 원 밖에서 서로 떨어져, 빛송곳니 사이마다 둘씩 · 처음과 나중에 바람과 땅이 한 번씩 옴',
            start: 0,
            steps: [
              '[땅의 마기술] 빛송곳니가 십자로 섬(예시): 9m 원 밖으로 나가 칸마다 둘씩 벌려 섬.',
              '[땅의 마기술] 원 · 십자 직선 · 부채꼴 여덟이 함께: 혼자 하나씩 맞고 무사.'
            ],
            seq: [
              { s: '밖으로 하나씩', cast: '땅의 마기술', by: HB, form: { [HB]: '땅' }, mv: Object.fromEntries(EIGHT.map(([r, a]) => [r, P(a, 90)])), face: 'T1', uface: FF4(0), mk: R8, mkc: ORA },
              { s: '원 + 부채꼴', cast: '땅의 마기술', by: HB, face: 'T1', uface: FF4(0), mk: R8, mkc: ORA }
            ],
            roles: [['11시', ''], ['5시', ''], ['8시', '광역 치유'], ['2시', '광역 치유'], ['7시', ''], ['4시', ''], ['10시', ''], ['1시', '']],
            sw: { 0: '빛송곳니가 X자면 모두 같은 칸에서 한 자리씩 돌아 동서남북 쪽 칸에 둘씩 섬.' },
            kp: ['땅 = 바깥에 하나씩'] }
        ] },

      { id: 'ar8s1', name: '군랑검', color: SHC,
        wake: '시전 이름의 「회전」 · 「절단」이 마지막 공격을 알려 줌 · 두 번째는 처음과 다른 쪽.',
        cards: [
          { h: '회전 군랑검 = 마지막에 큰 원 → 맞은편 끝으로', en: 'Revolutionary Reign', cast: '회전 군랑검',
            d: [...B0(), ...SHD3(1, 2), ...RGN(K, 79, 1, 'warn'), ...RGN(K, 79, 2, 'bad'), DASH(K, 3, 'warn'), DASH(K, 4), ZC(L0, 14 * K, 4, 'warn', 5, { clip: 1 }), ZC(L0, 14 * K, 6, 'bad', 6, { clip: 1 }), ...BAIT(REV, 6)],
            cap: '회전 군랑검 = 가운데와 바깥 셋에 6m 원 → 바깥 한 곳에서 맞은편으로 너비 10m 직선 → 멈춘 자리에서 반지름 14m 원 + 두 탱커에게 60도 부채꼴(군랑참파) + 두 힐러에게 30도 부채꼴(겹충격파 · 셋이 나눠 맞음) · 방향은 예시',
            start: 0,
            steps: [
              '[회전 군랑검] 분신 셋이 세 방향으로 나감: 분신이 안 가는 틈(예시 남동쪽)으로 모임.',
              '[회전 군랑검] 네 원이 터지고 보스가 바깥 한 곳(예시 남쪽)으로 뜀: 틈에서 무사.',
              '[군랑검] 북쪽으로 달릴 직선 예고: 직선 밖에서 T1 H1 D1 D3는 서쪽, T2 H2 D2 D4는 동쪽.',
              '[군랑검] 돌진이 지나감: 보스가 북쪽에서 멈추고 큰 원을 준비.',
              '[군랑검] 큰 원 밖으로: 탱커는 옆 끝, 나머지는 직선이 지나간 남쪽 끝 양쪽에 셋씩.',
              '[군랑참파 + 겹충격파] 큰 원과 부채꼴 넷이 함께: 탱커는 혼자, 힐러 곁은 셋이 나눠 맞음.'
            ],
            seq: [
              { s: '틈으로', cast: '회전 군랑검', by: HB, form: { [HB]: '' }, bm: SRUN(79), mv: RING(P(120, 75).map(r1)), face: 180, uface: SF3, mk: [] },
              { s: '네 원', cast: '회전 군랑검', by: HB, bm: { [HB]: { to: [0, 79], leap: 1, dl: 0.5 } }, face: 0 },
              { s: '양옆으로', cast: '군랑검', by: HB, mv: REW, face: 0 },
              { s: '돌진', cast: '군랑검', by: HB, bm: { [HB]: { to: L0 } }, face: 180 },
              { s: '맞은편 끝', cast: '군랑검', by: HB, mv: REV, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '큰 원 + 부채꼴', cast: '군랑참파', by: HB, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA }
            ],
            roles: [['왼쪽 끝 혼자', '경감'], ['오른쪽 끝 혼자', '경감'], ['남쪽 끝 왼쪽', '광역 치유'], ['남쪽 끝 오른쪽', '광역 치유'], ['H1 곁', ''], ['H2 곁', ''], ['H1 곁', ''], ['H2 곁', '']],
            sw: { 4: '왼쪽 · 오른쪽은 가운데에서 보스를 볼 때 기준.' },
            kp: ['회전 = 보스에게서 멀리'] },

          { h: '절단 군랑검 = 마지막에 넓은 부채꼴 → 보스 옆으로', en: 'Eminent Reign', cast: '절단 군랑검',
            d: [...B0({ xy: L0 }), ...SHD3(1, 2), ...RGN(K, 79, 1, 'warn'), ...RGN(K, 79, 2, 'bad'), DASH(K, 3, 'warn'), DASH(K, 4), CN(L0, 180, 120, 4, 'warn'), CN(L0, 180, 120, 5), ...BAIT(EMI, 5)],
            cap: '절단 군랑검 = 네 원 → 직선까지 같음 → 멈춘 자리에서 안쪽으로 120도 부채꼴 + 두 탱커 60도 부채꼴 + 두 힐러 30도 부채꼴 → 탱커는 보스 뒤 양옆, 나머지는 보스 바로 옆에 셋씩 · 방향은 예시',
            start: 0,
            steps: [
              '[절단 군랑검] 분신 셋이 나감: 분신이 안 가는 틈(예시 북쪽)으로 모임.',
              '[절단 군랑검] 네 원이 터지고 보스가 바깥 한 곳(예시 남쪽)으로 뜀: 틈에서 무사.',
              '[군랑검] 북쪽으로 달릴 직선 예고: 보스가 멈출 자리 양옆으로 갈라 섬.',
              '[군랑검] 돌진이 지나감: 탱커는 보스 뒤쪽 양옆으로 돌아 들어감.',
              '[군랑참파 + 겹충격파] 앞쪽 부채꼴과 부채꼴 넷이 함께: 보스 옆 · 뒤에서 무사.'
            ],
            seq: [
              { s: '틈으로', cast: '절단 군랑검', by: HB, bm: S({ [HB]: { to: C0 } }, SRUN(79)), mv: RING([0, -75]), face: 180, uface: SF3, mk: [] },
              { s: '네 원', cast: '절단 군랑검', by: HB, bm: { [HB]: { to: [0, 79], leap: 1, dl: 0.5 } }, face: 0 },
              { s: '양옆으로', cast: '군랑검', by: HB, mv: EMW, face: 0 },
              { s: '돌진', cast: '군랑검', by: HB, bm: { [HB]: { to: L0 } }, mv: { T1: EMI.T1, T2: EMI.T2 }, mvAfter: true, face: 180 },
              { s: '부채꼴', cast: '군랑참파', by: HB, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA }
            ],
            roles: [['보스 뒤 왼쪽', '경감'], ['보스 뒤 오른쪽', '경감'], ['보스 왼쪽 옆', '광역 치유'], ['보스 오른쪽 옆', '광역 치유'], ['H1 곁', ''], ['H2 곁', ''], ['H1 곁', ''], ['H2 곁', '']],
            sw: { 4: '이 자리에서 바로 공간 베기가 이어지므로 체력을 채움.' },
            kp: ['절단 = 보스 옆'] }
        ] },

      { id: 'ar8s2', name: '천년의 풍화', color: WWC,
        wake: '바람의 늑대머리가 링 둘레를 돌며 나타남 · 도는 방향을 먼저 봄.',
        cards: [
          { h: '천년의 풍화: 늑대머리를 따라 도는 산개', en: 'Millennial Decay', cast: '천년의 풍화',
            d: [...B0({ xy: L0 }), ...DKW(2, [4, 5, 5, 7, 7]), DKL(0, 3, 'warn'), DKL(0, 4), DKL(1, 4, 'warn'), DKL(2, 4, 'warn'), DKL(1, 5), DKL(2, 5), DKL(3, 6, 'warn'), DKL(4, 6, 'warn'), DKL(3, 7), DKL(4, 7), ...['T1', 'T2', 'H1', 'H2'].map(r => ON(r, DK1[r], 5 * K, 4, 'bad', 4, { ok: [r], c: ORA })), ...['D1', 'D2', 'D3', 'D4'].map(r => ON(r, DK3[r], 5 * K, 7, 'bad', 7, { ok: [r], c: ORA }))],
            cap: '전체 피해 뒤 바람의 늑대머리 다섯이 북쪽이나 남쪽 끝부터 36도씩 돌며 나타남 → 나타난 순서대로 너비 8m 직선(천년의 바람소리) → 그 사이 보스 중심 8m 넉백(에어로가)과 탱커 · 힐러 넷 / 딜러 넷에게 번갈아 반지름 5m 원(선풍) · 시작과 도는 방향은 예시',
            start: 0,
            steps: [
              '[천년의 풍화] 홀수조는 서쪽, 짝수조는 동쪽에 섬: 전체 피해에 경감.',
              '[늑대머리 다섯] 북쪽에서 시계 방향으로 나타남(예시): 도는 방향을 외움.',
              '[에어로가 + 선풍] 넉백 방지로 버티고, 표시가 붙은 탱커 · 힐러(예시)는 9시 · 3시로 앞뒤로 벌려 섬: 딜러는 도는 쪽 대각에서 기다림.',
              '[천년의 바람소리 1 + 선풍] 첫 직선과 원 넷이 터짐: 다음 두 줄을 봄.',
              '[천년의 바람소리 2 · 3] 늑대머리가 도는 쪽으로 함께 돎: 두 줄을 뒤로 넘김.',
              '[선풍 2] 이번엔 딜러에게 표시: 계속 돌면서 딜러는 앞뒤로, 나머지는 양옆으로 비켜 섬.',
              '[천년의 바람소리 4 · 5 + 선풍] 남은 두 줄과 원 넷이 터짐: 서로 떨어져 무사.'
            ],
            seq: [
              { s: '동서로', cast: '천년의 풍화', by: HB, bm: { [HB]: { to: C0 } }, mv: DK0, face: 0, tint: FLASH, mk: [] },
              { s: '도는 방향', cast: '천년의 풍화', by: HB, face: 0, uface: DKF },
              { s: '버티고 벌리기', cast: '에어로가', by: HB, mv: DK1, face: 0, uface: DKF, kb: { from: C0, d: 66, who: R8, resist: R8 }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: GRN },
              { s: '첫 줄 + 원', cast: '천년의 바람소리', by: WW, face: 0, uface: DKF, mk: ['T1', 'T2', 'H1', 'H2'], mkc: GRN },
              { s: '돌아서 2 · 3번', cast: '천년의 바람소리', by: NM(WW, 1), mv: DK2, face: 0, uface: DKF, mk: [] },
              { s: '교대 표시', cast: '천년의 바람소리', by: NM(WW, 3), mv: DK3, face: 0, uface: DKF, mk: DP, mkc: GRN },
              { s: '4 · 5번 + 원', cast: '천년의 바람소리', by: NM(WW, 3), face: 0, uface: DKF, mk: DP, mkc: GRN }
            ],
            roles: [['서쪽 안', '넉백 방지'], ['동쪽 안', '넉백 방지'], ['서쪽 바깥', '넉백 방지 · 치유'], ['동쪽 바깥', '넉백 방지 · 치유'], ['서쪽 안', '넉백 방지'], ['동쪽 안', '넉백 방지'], ['서쪽 바깥', '넉백 방지'], ['동쪽 바깥', '넉백 방지']],
            sw: { 2: '탱커 · 근접은 보스 바로 앞, 힐러 · 원거리는 링 끝에서 원을 처리.' },
            kp: ['도는 쪽으로 함께', '표시는 번갈아'] },

          { h: '에어로가 2 + 풍랑진 + 천년의 태풍: 맞은편으로 밀려 늑대 뒤', en: 'Aero III + Prowling Gale + Winds of Decay', cast: '풍랑진',
            d: [...B0(), ...CW4.map((a, i) => ({ b: NM(WW, i), xy: P(a, 68), r: 7, c: WWC, sq: 1, gq: 3, nl: i ? 1 : 0, out: 'fade' })), ...[45, 135, 225, 315].flatMap(a => TW(P(a, 80), 2 * K, 1, 3)), ...LK.map(([r, i]) => TE(r, NM(WW, i), NEAR[r], P(i * 90, 68), 1, 3, PUR)), ...LK.map(([r, i]) => CN(P(i * 90, 68), i * 90 + 180, 30, 3, 'bad', 3, { ok: [r], c: ORA })), ZC([0, 40], 6 * K, 4, 'buf', 5, { c: ORA })],
            cap: '바람의 늑대머리 넷이 십자 또는 X자로 서서 탱커 · 힐러 넷 또는 딜러 넷과 선으로 이어짐 + 나머지 네 방향에 반지름 2m 탑(풍랑진) → 넉백 8m → 선 대상에게 30도 부채꼴(천년의 태풍 · 멀수록 덜 아픔) → 선 대상은 이어진 늑대 맞은편 늑대머리 뒤, 나머지는 자기 징 탑',
            start: 0,
            steps: [
              '[풍랑진] 늑대머리 넷이 십자로 서고 탱커 · 힐러에게 선(예시): 선 대상은 이어진 늑대 맞은편, 나머지는 자기 탑 쪽으로 보스 곁에 섬.',
              '[에어로가] 보스에게서 8m 밀려남: 저마다 갈 방향 그대로 날아감.',
              '[풍랑진 + 천년의 태풍] 선 대상은 늑대머리 뒤 끝으로, 나머지는 탑 안에: 부채꼴은 한 번만 맞고 탑 넷을 모두 밟음.',
              '[연속 지진 공격] 모두 남쪽으로 모임: H1에게 나눠 맞는 표시(예시).',
              '[연속 지진 공격] 잇달아 여덟 번 나눠 맞음: 큰 경감과 치유를 이어 감.'
            ],
            seq: [
              { s: '보스 곁에서 방향', cast: '에어로가', by: HB, mv: NEAR, face: 0, uface: CWF, mk: ['T1', 'T2', 'H1', 'H2'], mkc: PUR },
              { s: '넉백', cast: '에어로가', by: HB, face: 0, uface: CWF, kb: { from: C0, d: 66, who: R8, arrow: true }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: PUR },
              { s: '늑대 뒤 · 탑', cast: '천년의 태풍', by: WW, mv: FARR, face: 0, uface: CWF, mk: ['T1', 'T2', 'H1', 'H2'], mkc: PUR },
              { s: '모이기', cast: '연속 지진 공격', by: HB, mv: STK([0, 40]), face: 180, mk: ['H1'], mkc: ORA },
              { s: '여덟 번', cast: '연속 지진 공격', by: HB, face: 180, mk: ['H1'], mkc: ORA, hits: { n: 8 } }
            ],
            roles: [['A · 1 쪽', '경감'], ['C · 3 쪽', '경감'], ['D · 4 쪽', '광역 치유'], ['B · 2 쪽', '광역 치유'], ['D · 4 쪽', '경감'], ['C · 3 쪽', '경감'], ['A · 1 쪽', '경감'], ['B · 2 쪽', '경감']],
            sw: { 0: '탑과 늑대머리는 늘 번갈아 섬 · 십자면 탑은 대각, X자면 탑은 동서남북.', 2: '선이 충분히 길어져 보라색이 되어야 버틸 수 있음.' },
            kp: ['밀릴 방향부터', '선은 길게'] },

          { h: '일도양단 = 주탱커 혼자 무적으로', en: 'Great Divide', cast: '일도양단',
            d: [...B0(), BQ(C0, [0, -118], 6 * K, 1, 'warn'), BQ(C0, [0, -118], 6 * K, 2, 'bad', 2, { ok: ['T1'], c: TBC })],
            cap: '일도양단 = 주탱커 쪽으로 너비 6m 직선 탱커 공격 → 첫 번째는 T1 무적, 두 번째는 T2 무적(예시) · 무적이 없으면 두 탱커가 함께 맞음',
            start: 0,
            steps: [
              '[일도양단] T1만 북쪽에 남음: 나머지는 직선 밖 남쪽으로.',
              '[일도양단] T1이 혼자 받음: 무적 기술 사용(예시).'
            ],
            seq: [
              { s: 'T1 혼자', cast: '일도양단', by: HB, mv: Object.assign({}, HOME, { T1: [0, -56], T2: [44, -22] }), face: 0, mk: ['T1'], mkc: TBC },
              { s: '직선', cast: '일도양단', by: HB, face: 0, mk: ['T1'], mkc: TBC }
            ],
            roles: [['북쪽에서 혼자', '무적'], ['직선 밖', ''], ['', '탱커 회복'], ['', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['T1 무적'] }
        ] },

      { id: 'ar8s3', name: '돌기둥 · 십자 빛송곳니', color: WSC,
        wake: '기둥 사이에서 보고 바깥으로 기운 쪽과 그 맞은편이 안전.',
        cards: [
          { h: '대지의 부름 + 십자 빛송곳니: 숫자 징 한 곳으로', en: 'Terrestrial Titans + Fanged Crossing', cast: '대지의 부름',
            d: [...B0(), ...PIL2.map(p => GND(p, 5 * K, 1)), ...PIL2.map((p, i) => ({ plat: 'round', xy: p, r: 17, h: 40, c: '#8a7460', sq: 2, gq: 4, in: 'rise', topple: i ? 225 : 45, ...(i ? {} : { lb: '돌기둥' }) })), { b: FG, xy: [0, -58], r: 8, c: FGC, sq: 3, gq: 4, small: 1, out: 'fade' }, { b: NM(FG, 1), xy: [0, 58], r: 8, c: FGC, sq: 3, gq: 4, small: 1, nl: 1, out: 'fade' }, ...PFL(3, 'warn'), ...PFL(4), ...FCR([0, -58], 45, 3, 'warn'), ...FCR([0, -58], 45, 4), ...FCR([0, 58], 0, 3, 'warn'), ...FCR([0, 58], 0, 4)],
            cap: '동서 또는 남북에 반지름 5m 원 → 돌기둥 둘 → 참공검이 전체 피해와 함께 기둥을 벰 → 잘린 쪽으로 너비 10m 직선(무너짐) + 기둥이 없는 두 방향에 빛송곳니 하나씩, 하나는 십자 하나는 X자로 너비 7m 직선(십자 빛송곳니) → 안전한 숫자 징 둘 가운데 X자 빛송곳니 옆 징으로 · 방향은 예시',
            start: 0,
            steps: [
              '[대지의 부름] 동서에 5m 원 예고(예시): 기둥이 없는 남북에 섬.',
              '[대지의 부름] 돌기둥 둘이 솟음: 기둥 사이에서 잘리는 모양을 볼 준비.',
              '[참공검 + 십자 빛송곳니] 바깥으로 기울어 잘린 쪽 숫자 징과 그 맞은편이 안전(예시 1 · 3): 그중 X자 빛송곳니 옆인 1로 모두 이동.',
              '[무너짐 + 십자 빛송곳니] 기둥과 빛송곳니 직선이 함께: 숫자 징 끝에서 무사.'
            ],
            seq: [
              { s: '기둥 자리', cast: '대지의 부름', by: HB, mv: GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-6, -26], [6, -26], [-6, 26], [6, 26], [-6, 40], [6, 40], [-6, 54], [6, 54]]), face: 0, mk: [] },
              { s: '돌기둥', cast: '대지의 부름', by: HB, face: 0 },
              { s: '숫자 징으로', cast: '참공검', by: HB, mv: CORN, face: 0, tint: FLASH, uface: { [FG]: 45, [NM(FG, 1)]: 0 } },
              { s: '무너짐', cast: '무너짐', by: HB, face: 0, uface: { [FG]: 45, [NM(FG, 1)]: 0 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '이어서 두 번째 군랑검: 처음과 다른 종류(회전 ↔ 절단)가 옴.' },
            kp: ['바깥으로 기운 쪽', 'X자 빛송곳니 옆'] }
        ] },

      { id: 'ar8s4', name: '늑대 둘 · 저주흔', color: WSC,
        wake: '바람의 늑대머리(서) · 땅의 늑대머리(동) · 가운데 8m 는 즉사 장판 · 저주흔을 세 번에 나눠 지움.',
        cards: [
          { h: '빛 늑대 소환 → 풍진의 포효: 선 색 반대편 늑대로', en: 'Tactical Pack → Howling Havoc', cast: '빛 늑대 소환',
            d: [RIM, { b: HB, xy: C0, r: 11, c: HBC, gq: 1, out: 'fade' }, ...MKS, { b: WW, xy: wW, r: 8, c: WWC, sq: 1 }, { b: WS, xy: wE, r: 8, c: WSC, sq: 1 }, PIT(1, 2, 'warn'), PIT(3, 5), ...ODD.map(r => TE(r, WS, PK0[r], wE, 1, 2, '#d8902a')), ...EVN.map(r => TE(r, WW, PK0[r], wW, 1, 2, GRN)), { b: EW, xy: P(0, 84), r: 6, c: WWC, sq: 3 }, { b: ES, xy: P(180, 84), r: 6, c: WSC, sq: 3 }],
            cap: '서쪽 바람의 늑대머리 · 동쪽 땅의 늑대머리 → 탱커 하나 · 힐러 하나 · 딜러 둘씩 선으로 이어짐 → 선이 바람의 경종 / 땅의 경종으로 바뀌면 같은 속성 늑대는 못 때림 → 반대 속성 늑대로 · 가운데 반지름 8m 는 터진 뒤 즉사 장판 · 선이 이어지는 사람은 무작위',
            start: 0,
            steps: [
              '[빛 늑대 소환] 보스가 사라지고 늑대머리 둘: 홀수조는 땅, 짝수조는 바람과 이어짐(예시).',
              '[선 확인] 선이 이어진 늑대의 반대편 늑대 곁으로: 가운데 큰 원 밖 바깥 고리에 섬.',
              '[풍진의 포효] 가운데가 터지며 전체 피해: 가운데는 즉사 장판이 되고 남북에 에테르 덩어리가 나타남.',
              '[경종 + 저주흔] 힐러와 딜러는 늑대와 같은 속성 덩어리를 등지고, 탱커는 반대쪽: 저주흔 시간이 짧은 순서를 확인.'
            ],
            seq: [
              { s: '선 이어짐', cast: '빛 늑대 소환', by: HB, mv: PK0, uface: { [WW]: 90, [WS]: 270 }, mk: [] },
              { s: '반대편으로', cast: '풍진의 포효', by: WW, mv: PK1, uface: { [WW]: 180, [WS]: 0 } },
              { s: '가운데 폭발', cast: '풍진의 포효', by: WW, uface: { [WW]: 180, [WS]: 0 }, tint: FLASH },
              { s: '저주흔 확인', tg: { T1: WW, H1: WW, D1: WW, D3: WW, T2: WS, H2: WS, D2: WS, D4: WS }, uface: { [WW]: 180, [WS]: 0 }, mk: ['D1', 'D2'], mkc: PUR }
            ],
            roles: [['반대 색 늑대', '경감'], ['반대 색 늑대', '경감'], ['반대 색 늑대', '광역 치유'], ['반대 색 늑대', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '초록 선 = 바람의 늑대머리 · 누런 선 = 땅의 늑대머리.', 3: '저주흔은 21초 · 37초 · 54초짜리가 둘씩 · 두 힐러는 같은 시간.' },
            kp: ['선 색 반대편', '가운데 금지'] },

          { h: '광랑진 → 저주흔 지우기: 바람 먼저, 땅 다음', en: 'Pack Predation → Aether Fonts', cast: '광랑진',
            d: [RIM, ...MKS, { b: WW, xy: wW, r: 8, c: WWC, gq: 7 }, { b: WS, xy: wE, r: 8, c: WSC, gq: 7 }, PIT(0, 8), { b: EW, xy: P(0, 84), r: 6, c: WWC, gq: 5, out: 'fade' }, { b: ES, xy: P(180, 84), r: 6, c: WSC, gq: 5, out: 'fade' },
              ...[[wW, 'T1', ['H1', 'D1', 'D3'], P(290, 84)], [wE, 'T2', ['H2', 'D2', 'D4'], P(110, 84)]].flatMap(([w, t, q, c]) => { const a = (Math.atan2(PK1[t][0] - w[0], -(PK1[t][1] - w[1])) * 180 / Math.PI + 360) % 360, b = Math.atan2(c[0] - w[0], -(c[1] - w[1])) * 180 / Math.PI; return [CN(w, r1(a), 90, 1, 'warn'), CN(w, r1(a), 90, 2, 'bad', 2, { ok: [t], c: TBC }), BQ(w, P(b, 260, w), 6 * K, 1, 'warn'), BQ(w, P(b, 260, w), 6 * K, 2, 'bad', 2, { ok: q, c: ORA })]; })],
            cap: '광랑진 = 늑대마다 탱커에게 90도 부채꼴 + 가까운 힐러 · 딜러 하나에게 너비 6m 직선(셋이 나눠 맞음) → 맞은 뒤 에테르 덩어리가 같은 속성 늑대 쪽으로 돎 → 저주흔이 짧은 사람부터 같은 속성 덩어리에 부딪혀 지우고 반대편 늑대로 → 세 번 되풀이 → 늑대 둘을 북쪽에 모아 처치',
            start: 0,
            steps: [
              '[광랑진] 탱커에게 부채꼴, 나머지 셋에게 직선: 탱커와 셋이 늑대를 사이에 두고 갈라 섬.',
              '[광랑진] 함께 터짐: 셋은 나눠 맞고 탱커는 혼자 받음.',
              '[바람의 저주흔] 덩어리가 늑대 쪽으로 돎: 시간이 짧은 D1이 바람 덩어리에 부딪히고(예시) 동쪽 늑대로 건너감.',
              '[땅의 저주흔] 받는 마법 피해량 증가가 사라지면: D2가 땅 덩어리에 부딪히고(예시) 서쪽 늑대로 건너감.',
              '[두 번 더] 광랑진 → 바람 → 땅 순서를 두 번 더: 저주흔을 모두 지움.',
              '[늑대 모으기] 마지막 저주흔을 지우면 두 늑대를 북쪽으로: 광역 공격이 둘에게 함께 닿게 모음.',
              '[늑대 처치] 두 늑대가 전멸기를 다 쓰기 전에 함께 처치: 둘 다 쓰러짐.'
            ], av: [[0, 0, 70]],
            seq: [
              { s: '갈라 서기', cast: '광랑진', by: WW, mv: PK1, uface: { [WW]: 180, [WS]: 0 }, tg: { T1: WW, H1: WW, D1: WW, D3: WW, T2: WS, H2: WS, D2: WS, D4: WS }, mk: ['H1', 'H2'], mkc: ORA },
              { s: '부채꼴 + 직선', cast: '광랑진', by: WS, uface: { [WW]: 180, [WS]: 0 }, mk: ['H1', 'H2'], mkc: ORA },
              { s: '바람 지우기', cast: '바람 폭발', by: EW, bm: { [EW]: { to: [P(345, 84), P(330, 84)] }, [ES]: { to: [P(165, 84), P(150, 84)] } }, mv: { D1: [P(330, 90), P(0, 84), P(34, 84), P(56, 84)] }, uface: { [WW]: 180, [WS]: 0 }, tint: { c: '#6ad89a', a: 0.2 }, mk: ['D1'], mkc: GRN },
              { s: '땅 지우기', cast: '땅 폭발', by: ES, mv: { D2: [P(150, 90), P(180, 84), P(214, 84), P(236, 84)] }, uface: { [WW]: 180, [WS]: 0 }, tint: { c: '#e8b86a', a: 0.2 }, mk: ['D2'], mkc: WSC, tg: { T1: WW, H1: WW, D2: WW, D3: WW, T2: WS, H2: WS, D1: WS, D4: WS } },
              { s: '두 번 더', cast: '광랑진', by: WW, uface: { [WW]: 180, [WS]: 0 }, mk: ['H1', 'H2'], mkc: PUR },
              { s: '북쪽에서 처치', bm: { [WW]: { to: P(338, 84) }, [WS]: { to: P(22, 84) } }, mv: { T1: P(326, 80), D2: P(316, 90), H1: P(313, 76), D3: P(303, 85), T2: P(34, 80), D1: P(44, 90), H2: P(47, 76), D4: P(57, 85) }, uface: { [WW]: 180, [WS]: 180 }, mk: [] },
              { s: '함께 처치', mk: [] }
            ],
            roles: [['부채꼴 혼자', '경감'], ['부채꼴 혼자', '경감'], ['셋이 직선', '광역 치유'], ['셋이 직선', '광역 치유'], ['셋이 직선', ''], ['셋이 직선', ''], ['셋이 직선', ''], ['셋이 직선', '']],
            sw: { 2: '덩어리에 부딪힐 때마다 전체 피해 · 같은 색 늑대가 덩어리에 닿지 않게 탱커가 떼어 놓음.', 4: '저주흔을 지울 때마다 반대 속성 늑대의 체력이 20% 줄어듦.' },
            kp: ['짧은 사람부터', '바람 → 땅'] },

          { h: '풍진광랑참 ×5 = 넷째 · 다섯째가 더 아픔', en: 'Ravenous Saber', cast: '풍진광랑참',
            d: [...B0({ sq: 1 })],
            cap: '늑대 둘을 처치하면 가운데 장판이 사라지고 보스가 돌아옴 → 시전 없이 전체 피해가 잇달아 다섯 번 → 짧은 경감은 넷째 · 다섯째에 맞춤',
            start: 0,
            steps: [
              '[풍진광랑참] 보스가 가운데로 돌아옴: 모두 모여 긴 경감을 켬.',
              '[풍진광랑참] 전체 피해 다섯 번: 짧은 경감은 넷째 · 다섯째에 들어가게.'
            ],
            seq: [
              { s: '모이기', cast: '풍진광랑참', by: HB, mv: HOME, face: 'T1', tg: TGT(HB) },
              { s: '다섯 번', cast: '풍진광랑참', by: HB, face: 'T1', tint: FLASH, hits: { n: 5 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['짧은 경감은 뒤쪽에'] }
        ] },

      { id: 'ar8s5', name: '대지의 분노', color: FGC,
        wake: '한 직업조는 모이고 다른 직업조는 흩어짐 · 두 번째에는 서로 바꿈.',
        cards: [
          { h: '대지의 분노: 빛송곳니 두 번 + 모이기 · 흩어지기', en: 'Terrestrial Rage + Fanged Charge', cast: '대지의 분노',
            d: [...B0({ gq: 1, out: 'fade' }), ...FDG([0, 1], 1, 2), ...FDG([2, 3], 1, 4), ...FDC([0, 1], 1, 'warn'), ...FDC([0, 1], 2), ...FDC([2, 3], 3, 'warn'), ...FDC([2, 3], 4), ZC(dg(0, -21), 6 * K, 2, 'buf', 2, { c: ORA }), ...DP.map(r => ON(r, TR1[r], 6 * K, 2, 'bad', 2, { ok: [r], c: WSC }))],
            cap: '한 직업조에는 나눠 맞는 표시(대지진 공격), 다른 직업조에는 반지름 6m 원(거대한 암석) → 빛송곳니 넷 가운데 둘이 먼저, 둘이 나중에 너비 6m 직선 → 첫 줄을 피한 자리에서 표시를 처리하고 터진 줄로 옮김 · 줄 방향은 예시',
            start: 0,
            steps: [
              '[대지의 분노] 빛송곳니 넷 가운데 먼저 빛난 둘의 줄을 봄: 탱커 · 힐러는 가운데 빈 줄에 모이고 딜러는 끝으로 흩어짐(예시).',
              '[돌진 빛송곳니 1 + 대지진 · 거대한 암석] 줄 둘이 지나가고 표시가 터짐: 넷은 나눠 맞고 넷은 따로 맞음.',
              '[돌진 빛송곳니 2] 나머지 둘이 빛남: 방금 지나간 줄로 들어감.',
              '[돌진 빛송곳니 2] 줄 둘이 지나감: 터진 자리에서 무사.'
            ],
            seq: [
              { s: '모이기 · 흩어지기', cast: '대지의 분노', by: HB, mv: TR1, face: 0, mk: DP, mkc: WSC },
              { s: '첫 둘 + 표시', cast: '돌진 빛송곳니', by: FG, mk: DP, mkc: WSC },
              { s: '터진 줄로', cast: '돌진 빛송곳니', by: NM(FG, 2), mv: TR2, mk: [] },
              { s: '나머지 둘', cast: '돌진 빛송곳니', by: NM(FG, 2) }
            ],
            roles: [['A · 1 사이', '경감'], ['C · 3 사이', '경감'], ['D · 4 사이', '광역 치유'], ['B · 2 사이', '광역 치유'], ['D · 4 사이', ''], ['C · 3 사이', ''], ['A · 1 사이', ''], ['B · 2 사이', '']],
            sw: { 0: '저마다 자기 문자 징과 숫자 징 사이에서 줄을 보고 움직이면 겹치지 않음.' },
            kp: ['첫 줄 피하고', '터진 줄로'] },

          { h: '잔영검 + 바꿔서 모이기 · 흩어지기 → 풍랑호파', en: 'Shadowchase → Roaring Wind', cast: '잔영검',
            d: [RIM, ...MKS, ...PENT(0, 66).map((p, i) => ({ b: NM(SH, i), xy: p, r: 8, c: SHC, sq: 1, gq: 2, nl: i ? 1 : 0, out: 'fade' })), ...PLN(0, 66, 8 * K, 1, 'warn'), ...PLN(0, 66, 8 * K, 2), ZC(P(0, 94), 6 * K, 2, 'buf', 2, { c: ORA }), ...TH.map(r => ON(r, SHB(0)[r], 6 * K, 2, 'bad', 2, { ok: [r], c: WSC })), ...PENT(36, 66).map((p, i) => ({ b: NM(WW, i), xy: p, r: 7, c: WWC, sq: 3, gq: 4, nl: i ? 1 : 0, out: 'fade' })), ...PLN(36, 66, 8 * K, 3, 'warn'), ...PLN(36, 66, 8 * K, 4)],
            cap: '분신 다섯이 가운데를 겨눠 너비 8m 직선(잔영검) → 같은 때 이번엔 직업조를 바꿔 모이기 · 흩어지기 → 북쪽 분신 뒤에 넷이 모이고 나머지는 분신 하나씩 뒤로 → 분신이 없던 다섯 자리에 바람의 늑대머리 직선(풍랑호파)',
            start: 0,
            steps: [
              '[잔영검] 분신 다섯이 가운데를 겨눔: 이번엔 딜러가 북쪽 분신 뒤에 모이고 탱커 · 힐러는 분신마다 한 명씩 뒤로(예시).',
              '[잔영검 + 대지진 · 거대한 암석] 직선 다섯과 표시가 함께: 등 뒤에서 무사.',
              '[풍랑호파] 사이사이에 바람의 늑대머리 다섯: 바깥을 따라 시계 방향 한 칸 옆 늑대머리 뒤로.',
              '[풍랑호파] 직선 다섯이 다시 지나감: 늑대머리 뒤에서 무사.'
            ],
            seq: [
              { s: '분신 뒤로', cast: '잔영검', by: SH, mv: SHB(0), uface: PFC(SH, 0), mk: TH, mkc: WSC },
              { s: '직선 + 표시', cast: '잔영검', by: SH, uface: PFC(SH, 0), mk: TH, mkc: WSC },
              { s: '한 칸 옆', cast: '풍랑호파', by: WW, mv: SHB(36), uface: PFC(WW, 36), mk: [] },
              { s: '다시 다섯', cast: '풍랑호파', by: WW, uface: PFC(WW, 36) }
            ],
            roles: [['서북쪽 분신', '경감'], ['동남쪽 분신', '경감'], ['서남쪽 분신', '광역 치유'], ['동북쪽 분신', '광역 치유'], ['북쪽 분신 뒤', ''], ['북쪽 분신 뒤', ''], ['북쪽 분신 뒤', ''], ['북쪽 분신 뒤', '']],
            sw: { 0: '북쪽(A)에 분신이 없으면 모두 시계 방향으로 한 칸씩 옮겨 1시 분신 뒤에 모임.' },
            kp: ['분신 뒤 → 한 칸 옆'] },

          { h: '세 번째 군랑검 + 지열파 → 일도양단 = T2 무적', en: 'Reign 3 + Weal of Stone → Great Divide', cast: '군랑검',
            d: [...B0({ sq: 1 }), ...SHD3(1, 2), ...RGN(K, 79, 1, 'warn'), ...RGN(K, 79, 2, 'bad'), DASH(K, 3, 'warn'), DASH(K, 4), CN(L0, 180, 120, 4, 'warn'), CN(L0, 180, 120, 5), ...BAIT(EMI, 5), ...[-55, 55].map((x, i) => ({ b: NM(WS, i), xy: [x, -80], r: 6, c: WSC, sq: 6, gq: 6, nl: i, small: 1, out: 'fade' })), ...[-55, 55].map(x => BQ([x, -100], [x, 110], 6 * K, 5, 'warn')), ...[-55, 55].map(x => BQ([x, -100], [x, 110], 6 * K, 6)), BQ(L0, [0, -140], 6 * K, 7, 'bad', 7, { ok: ['T2'], c: TBC })],
            cap: '세 번째 군랑검은 회전 · 절단 가운데 무작위 → 마지막 공격 때 보스 뒤쪽에 땅의 늑대머리 둘 → 부채꼴을 맞고 바로 너비 6m 직선 둘(지열파)을 피함 → 이어서 일도양단을 T2가 무적으로 · 그림은 절단이 온 예시 · 줄 자리는 예시',
            start: 0,
            steps: [
              '[군랑검] 늑대머리 뒤에서 시전 이름을 확인(예시 절단): 분신이 안 가는 북쪽 틈으로.',
              '[군랑검] 네 원이 터지고 보스가 남쪽으로 뜀: 틈에서 무사.',
              '[군랑검] 북쪽으로 달릴 직선 예고: 보스가 멈출 자리 양옆으로.',
              '[군랑검] 돌진이 지나감: 절단 자리 그대로.',
              '[군랑참파 + 겹충격파] 부채꼴이 함께 터짐: 곧바로 보스 뒤쪽 늑대머리가 보는 줄을 확인.',
              '[지열파] 늑대머리 앞 두 줄이 터짐: 그 사이 가운데에서 무사.',
              '[일도양단] T2가 보스 뒤 끝에서 무적으로 혼자 받음(예시): 나머지는 직선 밖.'
            ],
            seq: [
              { s: '틈으로', cast: '군랑검', by: HB, bm: SRUN(79), mv: RING([0, -75]), face: 180, uface: SF3, mk: [] },
              { s: '네 원', cast: '군랑검', by: HB, bm: { [HB]: { to: [0, 79], leap: 1, dl: 0.5 } }, face: 0 },
              { s: '양옆으로', cast: '군랑검', by: HB, mv: EMW, face: 0 },
              { s: '돌진', cast: '군랑검', by: HB, bm: { [HB]: { to: L0 } }, face: 180 },
              { s: '부채꼴', cast: '군랑참파', by: HB, mv: { T1: EMI.T1, T2: EMI.T2 }, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '두 줄 피하기', cast: '지열파', by: WS, mv: GO(['T2', 'T1', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[0, -90], [0, -40], [-12, -32], [12, -32], [-12, -18], [12, -18], [-12, -4], [12, -4]]), face: 180, uface: { [WS]: 180, [NM(WS, 1)]: 180 }, mk: [] },
              { s: 'T2 무적', cast: '일도양단', by: HB, face: 0, mk: ['T2'], mkc: TBC }
            ],
            roles: [['', '경감'], ['미리 도발', '무적'], ['', '광역 치유'], ['', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 6: 'T2는 대지의 분노 때 미리 도발해 둠.' },
            kp: ['부채꼴 → 두 줄', 'T2 무적'] }
        ] },

      { id: 'ar8s6', name: '환영 늑대', color: SHC,
        wake: '전반 마지막 큰 기술 · 분신 순서와 표시를 함께 처리.',
        cards: [
          { h: '환영 늑대 + 대지의 분노: 칸을 옮기며 모이기 · 흩어지기', en: "Beckon Moonlight + Terrestrial Rage", cast: '환랑검',
            d: [...B0({ xy: L0 }), ...MOON(MS, 1, 6), ...NUM(MS, 1, 1), HALF(90, 'R', 3, 'warn'), HALF(0, 'R', 3, 'warn'), HALF(90, 'R', 4), HALF(0, 'R', 4, 'bad', 4, 0.4), HALF(270, 'L', 4, 'warn', 4, 0.7), HALF(180, 'R', 4, 'warn', 4, 0.7), HALF(270, 'L', 5, 'bad', 5, 0.45), HALF(180, 'R', 5, 'bad', 5, 0.75), ZC([60, 60], 6 * K, 2, 'buf', 3, { c: ORA }), ...DP.map(r => ON(r, MS1[r], 6 * K, 3, 'bad', 3, { ok: [r], c: WSC })), ZC([-62.7, 62.7], 6 * K, 5, 'buf', 6, { c: ORA }), ...TH.map(r => ON(r, MS2[r], 6 * K, 6, 'bad', 6, { ok: [r], c: WSC }))],
            cap: '분신 넷이 시계 또는 반시계 방향으로 나타나 검 든 쪽 절반을 차례로 벰 → 그 사이 모이기 · 흩어지기가 두 번 → 1 · 2번이 비우는 칸에서 첫 표시, 3 · 4번이 비우는 칸에서 둘째 표시 → 흩어지는 순서는 칸에서 가운데를 보고 왼쪽부터 H1 T1 T2 H2 / D3 D1 D2 D4 · 그림은 예시',
            start: 0,
            steps: [
              '[환영 늑대 소환] 동 → 북 → 서 → 남으로 나타남(예시): 순서와 검 든 쪽을 외움.',
              '[대지의 분노] 1 · 2번이 비우는 남동쪽 칸으로: 탱커 · 힐러는 3 에 모이고 딜러는 순서대로 흩어짐.',
              '[대지진 · 거대한 암석] 첫 표시가 터짐: 곧바로 칸 안쪽, 보스 쪽으로 모일 준비.',
              '[환랑검 1 · 2번] 북쪽과 서쪽 절반이 차례로 베임: 남동쪽 칸 안에서 무사.',
              '[환랑검 3 · 4번] 남서쪽 칸으로 옮겨 다시 북쪽 · 동쪽 절반을 피함: 이번엔 딜러가 4 에 모이고 탱커 · 힐러가 흩어짐.',
              '[대지진 · 거대한 암석] 둘째 표시가 터짐: 넷은 나눠 맞고 넷은 따로 맞음.'
            ],
            seq: [
              { s: '순서 보기', cast: '환영 늑대 소환', by: HB, bm: { [HB]: { to: C0 } }, mv: S(HOME, { T1: [[-22, -46], [-22, -30], HOME.T1] }), face: 0, uface: MFC(MS), mk: [] },
              { s: '남동쪽 칸', cast: '대지의 분노', by: HB, mv: MS1, face: 0, uface: MFC(MS), mk: DP, mkc: WSC },
              { s: '첫 표시', cast: '거대한 암석', by: HB, face: 0, uface: MFC(MS), mk: DP, mkc: WSC },
              { s: '1 · 2번', cast: '환랑검', by: SH, mv: QUAD(1, 1), face: 0, uface: MFC(MS), mk: [] },
              { s: '3 · 4번', cast: '환랑검', by: NM(SH, 2), mv: MS2, face: 0, uface: MFC(MS), mk: TH, mkc: WSC },
              { s: '둘째 표시', cast: '거대한 암석', by: HB, face: 0, mk: TH, mkc: WSC }
            ],
            roles: [['왼쪽에서 둘째', '경감'], ['오른쪽에서 둘째', '경감'], ['맨 왼쪽', '광역 치유'], ['맨 오른쪽', '광역 치유'], ['왼쪽에서 둘째', ''], ['오른쪽에서 둘째', ''], ['맨 왼쪽', ''], ['맨 오른쪽', '']],
            sw: { 1: '첫 표시는 베기보다 먼저 터지므로 칸 경계를 조금 넘어도 됨.', 4: '3 · 4번이 같은 칸이면 그대로, 반대편 칸이면 대각으로 건너감.' },
            kp: ['1 · 2번 칸 → 3 · 4번 칸', '왼쪽부터 순서'] },

          { h: '지열파 대각 넷 → 다른 쪽 마기술 → 연속 지진', en: 'Weal of Stone → Windfang/Stonefang 2 → Tracking Tremors', cast: '지열파',
            d: [...B0(), ...XWF(K, 1, 2), ...XLN(K, 1, 'warn'), ...XLN(K, 2), DN(C0, 8 * K, 190, 3, 'warn'), DN(C0, 8 * K, 190, 4), ...CROSS(45, 3, 'warn'), ...CROSS(45, 4), ...FG4(45, 3, 4), ...FAN4(0, 3, 'warn'), ...FAN4(0, 4), ZC([0, 40], 6 * K, 5, 'buf', 6, { c: ORA })],
            cap: '땅의 늑대머리 넷이 대각으로 너비 6m 직선씩 → 동서남북 끝만 안전 → 맨 처음과 다른 쪽 마기술(예시 바람) → 연속 지진 공격 여덟 번',
            start: 0,
            steps: [
              '[지열파] 대각에 땅의 늑대머리 넷: 자기 짝의 문자 징 쪽 끝으로 나감.',
              '[지열파] 대각 직선 넷이 함께 터짐: 동서남북 끝에서 무사.',
              '[바람의 마기술] 맨 처음이 땅이었으면 이번엔 바람(예시): 짝끼리 그대로 보스 가까이.',
              '[바람의 마기술] 도넛 · X자 직선 · 부채꼴 넷이 함께: 둘씩 나눠 맞고 무사.',
              '[연속 지진 공격] 모두 남쪽으로 모임: H1에게 나눠 맞는 표시(예시).',
              '[연속 지진 공격] 잇달아 여덟 번 나눠 맞음: 경감과 치유를 이어 감.'
            ],
            seq: [
              { s: '동서남북', cast: '지열파', by: WS, mv: { T1: [-7, -92], D3: [7, -92], H2: [92, -7], D4: [92, 7], T2: [7, 92], D2: [-7, 92], H1: [-92, -7], D1: [-92, 7] }, face: 0, uface: XFC, mk: [] },
              { s: '대각 직선', cast: '지열파', by: WS, face: 0, uface: XFC },
              { s: '짝끼리 안으로', cast: '바람의 마기술', by: HB, form: { [HB]: '바람' }, mv: PAIR(0), face: 0, uface: FF4(45), mk: TH, mkc: GRN },
              { s: '도넛 + 부채꼴', cast: '바람의 마기술', by: HB, face: 0, uface: FF4(45), mk: TH, mkc: GRN },
              { s: '모이기', cast: '연속 지진 공격', by: HB, form: { [HB]: '' }, mv: STK([0, 40]), face: 180, mk: ['H1'], mkc: ORA },
              { s: '여덟 번', cast: '연속 지진 공격', by: HB, face: 180, mk: ['H1'], mkc: ORA, hits: { n: 8 } }
            ],
            roles: [['A 끝', '경감'], ['C 끝', '경감'], ['D 끝', '광역 치유'], ['B 끝', '광역 치유'], ['D 끝', '경감'], ['C 끝', '경감'], ['A 끝', '경감'], ['B 끝', '경감']],
            kp: ['끝 → 안 → 모이기'] },

          { h: '공간 베기 → 공간 베기: 멸절 = 전반 전멸기', en: 'Extraplanar Pursuit → Extraplanar Feast', cast: '공간 베기: 멸절',
            d: [...B0()],
            cap: '공간 베기 뒤 전반 전멸기(공간 베기: 멸절) → 그 전에 체력을 다 깎으면 컷신과 함께 후반으로 · 늑대 단계를 빨리 끝냈으면 공간 베기가 한 번 더 옴',
            start: 0,
            steps: [
              '[공간 베기] 전체 피해: 치유하며 마지막 화력을 모음.',
              '[공간 베기: 멸절] 시전이 끝나면 전멸: 그 전에 보스 체력을 모두 깎음.'
            ],
            seq: [
              { s: '전체 피해', cast: '공간 베기', by: HB, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '전멸기 전 처치', cast: '공간 베기: 멸절', by: HB, face: 'T1', tint: { c: '#ff5a60', a: 0.28 } }
            ],
            roles: RL(), kp: ['끝나기 전에 처치'] }
        ] },

      { id: 'ar8s7', name: '준비 · 후반 발판', color: SKY,
        wake: '반지름 8m 발판 다섯 · 푸른 이동 장치를 밟아야만 옆 발판으로 건너감 · 이동 뒤 2초는 다시 못 씀.',
        cards: [
          { h: '발판 · 이동 장치 · 퀘이가 = 넷씩 나눠 맞기', en: 'Platforms · Quake III', cast: '퀘이가',
            d: [...B2(), PZ('SW', 2, 'buf', 3, { c: ORA }), PZ('SE', 2, 'buf', 3, { c: ORA })],
            cap: '발판 다섯 = 남 · 남서 · 북서 · 북동 · 남동 → 발판마다 푸른 이동 장치 둘, 밟으면 그 방향 옆 발판으로 → 퀘이가 = 두 힐러가 선 발판 전체가 나눠 맞는 공격 → 홀수조 남서쪽 · 짝수조 남동쪽',
            start: Object.assign({}, RN8('S', 20)),
            steps: [
              '[다섯 발판] 남쪽 발판에서 시작: 두 탱커 모두 적개심을 올려 1 · 2순위를 맡음.',
              '[퀘이가] 이동 장치를 밟아 건너감: T1 H1 D1 D3는 남서쪽, T2 H2 D2 D4는 남동쪽.',
              '[퀘이가] 두 발판에서 넷씩 나눠 맞음: 경감과 치유.'
            ],
            seq: [
              { s: '남쪽 시작', mv: RN8('S', 20), tg: TGT(HB), face: 180, mk: [] },
              { s: '둘로 갈라서', cast: '퀘이가', by: HB, mv: S(on('SW', SQ4, ODD), on('SE', SQ4, EVN)), face: 180, mk: ['H1', 'H2'], mkc: ORA },
              { s: '넷씩', cast: '퀘이가', by: HB, face: 180, mk: ['H1', 'H2'], mkc: ORA }
            ],
            roles: [['남서쪽', '경감'], ['남동쪽', '경감'], ['남서쪽 표시', '광역 치유'], ['남동쪽 표시', '광역 치유'], ['남서쪽', ''], ['남동쪽', ''], ['남서쪽', ''], ['남동쪽', '']],
            kp: ['홀수 남서 · 짝수 남동'] },

          { h: '마광 = 표시 다섯이 발판 하나씩 + 섬광포 반쪽', en: 'Ultraviolent Ray + Gleaming Beam', cast: '마광',
            d: [...B2(), ...[['S', ['D3']], ['SW', ['H1', 'D1']], ['NW', ['T1']], ['NE', ['T2']], ['SE', ['H2', 'D2', 'D4']]].map(([k, ok]) => PZ(k, 4, 'bad', 4, { ok, c: '#3a6ad8' })), ...ALL5.map(k => HLF(k, HSD[k], 3, 'warn')), ...ALL5.map(k => HLF(k, HSD[k], 4)), ...ALL5.map((k, i) => FGP(k, HSD[k], i, 3, 4))],
            cap: '마광 = [탱커 · 힐러 넷 + 딜러 하나] 또는 [딜러 넷 + 탱커 · 힐러 하나]에게 표시 → 표시가 선 발판 전체를 때림 → 표시마다 발판 하나씩 + 발판마다 빛송곳니가 왼쪽이나 오른쪽 절반에 너비 8m 직선(섬광포) · 표시 대상과 방향은 예시',
            start: 0,
            steps: [
              '[줄 서기] 두 발판에서 한 줄로 섬: 북쪽부터 탱커 · 근접 딜러 · 힐러 · 원거리 딜러.',
              '[마광] 표시가 둘 이상이면 맨 북쪽 표시가 북쪽 발판으로: 셋이면 맨 남쪽 표시도 남쪽 발판으로(예시 T1 · T2 북쪽, D3 남쪽).',
              '[섬광포] 발판마다 바깥에 빛송곳니: 빛송곳니가 없는 반쪽으로.',
              '[마광 + 섬광포] 다섯 발판이 함께 맞음: 표시가 겹치지 않아 무사.'
            ],
            seq: [
              { s: '줄 서기', cast: '마광', by: HB, mv: RAYL, face: 180, mk: [] },
              { s: '한 명씩 이동', cast: '마광', by: HB, mv: RAYM, face: 180, mk: ['T1', 'T2', 'H1', 'H2', 'D3'], mkc: SKY },
              { s: '반쪽으로', cast: '섬광포', by: FG, mv: RAY5, face: 180, mk: ['T1', 'T2', 'H1', 'H2', 'D3'], mkc: SKY },
              { s: '다섯 발판', cast: '마광', by: HB, face: 180, mk: ['T1', 'T2', 'H1', 'H2', 'D3'], mkc: SKY }
            ],
            roles: [['맨 북쪽', '경감'], ['맨 북쪽', '경감'], ['셋째', '광역 치유'], ['셋째', '광역 치유'], ['둘째', ''], ['둘째', ''], ['맨 남쪽', ''], ['맨 남쪽', '']],
            sw: { 1: '한 발판에 표시가 둘 있으면 안 됨 · 표시가 없으면 그대로 있음.' },
            kp: ['북쪽 끝 · 남쪽 끝만 이동'] },

          { h: '쌍아격 = 두 탱커 저마다 다른 발판', en: 'Twinbite', cast: '쌍아격',
            d: [...B2(), PZ('SW', 1, 'warn'), PZ('SE', 1, 'warn'), PZ('SW', 2, 'bad', 2, { ok: ['T1'], c: TBC }), PZ('SE', 2, 'bad', 2, { ok: ['T2'], c: TBC })],
            cap: '쌍아격 = 적개심 1 · 2순위가 선 발판 전체에 큰 탱커 공격 → T1 남서쪽 · T2 남동쪽에 혼자, 나머지는 모두 남쪽 발판',
            start: 0,
            steps: [
              '[쌍아격] T1은 남서쪽, T2는 남동쪽에 남음: 나머지 여섯은 남쪽 발판으로.',
              '[쌍아격] 두 발판이 저마다 크게 맞음: 두 탱커 모두 센 경감.'
            ],
            seq: [
              { s: '탱커만 남기기', cast: '쌍아격', by: HB, mv: S(on('SW', [[0, 0]], ['T1']), on('SE', [[0, 0]], ['T2']), on('S', [[-18, -6], [18, -6], [-8, -14], [8, -14], [-8, 8], [8, 8]], ['H1', 'H2', 'D1', 'D2', 'D3', 'D4'])), face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '두 탱커', cast: '쌍아격', by: HB, face: 180, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['남서쪽 혼자', '센 경감'], ['남동쪽 혼자', '센 경감'], ['남쪽', '탱커 회복'], ['남쪽', '탱커 회복'], ['남쪽', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', '']],
            kp: ['발판 하나에 탱커 하나'] },

          { h: '개수일촉 = 검 든 절반 + 안이나 밖', en: "Hero's Blow", cast: '개수일촉',
            d: [...B2(), ...[45, 135, 225, 315].map((a, i) => ({ b: NM(FG, i), xy: P(a, 74), r: 9, c: FGC, sq: 2, gq: 3, nl: i ? 1 : 0, small: 1, out: 'fade' })), CN(C0, 270, 180, 2, 'warn', 2, { len: 200 }), CN(C0, 270, 180, 3, 'bad', 3, { len: 200 }), DN(C0, 15 * Q, 30 * Q, 2, 'warn'), DN(C0, 15 * Q, 30 * Q, 3)],
            cap: '보스가 사람이 있는 발판을 보고 검을 왼쪽이나 오른쪽으로 듦 → 그쪽 절반 전체가 위험 + 빛송곳니가 바깥을 보면 15m 밖 도넛(선회 빛송곳니), 보스를 보면 22m 원(회전 빛송곳니) → 도넛이면 보스 가까이, 원이면 발판 바깥 끝 · 그림은 서쪽 검 + 도넛인 예시',
            start: 0,
            steps: [
              '[개수일촉] 모두 남쪽 발판에 모임: 보스가 남쪽을 보게 유도.',
              '[개수일촉] 검이 서쪽, 빛송곳니는 도넛(예시): 동쪽 절반에서 보스와 가까운 끝으로.',
              '[개수일촉 + 선회 빛송곳니] 서쪽 절반과 도넛이 함께: 안쪽 끝에서 무사.'
            ],
            seq: [
              { s: '남쪽으로 유도', cast: '개수일촉', by: HB, mv: RN8('S', 20), face: 180, mk: [] },
              { s: '안쪽 동쪽으로', cast: '개수일촉', by: HB, form: { [HB]: '오른' }, mv: HERO, face: 180 },
              { s: '절반 + 도넛', cast: '선회 빛송곳니', by: FG, face: 180 }
            ],
            roles: RL(), sw: { 1: '빛송곳니가 원이면 같은 절반에서 발판 바깥 끝에 붙음.', 2: '이어서 마광 → 퀘이가가 같은 방법으로 다시 옴.' },
            kp: ['검 반대쪽', '도넛 안 · 원 밖'] }
        ] },

      { id: 'ar8s8', name: '바람과 땅 · 발판 넷', color: WWC,
        wake: '강인일섬으로 남쪽 발판이 사라짐 · 발판 넷에서 진행.',
        cards: [
          { h: '강인일섬 = 남쪽 발판을 버리고 두 칸 위로', en: 'Mooncleaver', cast: '강인일섬',
            d: [...B2({}, [], 2), PZ('S', 1, 'warn'), PZ('S', 2)],
            cap: '강인일섬 = 사람이 있던 발판 하나를 부숨 → 모두 남쪽에서 유도한 뒤 탱커는 한 칸(남서 · 남동), 힐러와 딜러는 두 칸(북서 · 북동)',
            start: 0,
            steps: [
              '[강인일섬] 모두 남쪽 발판에서 시전을 유도: 표시가 뜨면 바로 떠남.',
              '[강인일섬] 남쪽 발판이 부서짐: T1 남서쪽 · T2 남동쪽, 홀수조는 북서쪽 · 짝수조는 북동쪽.'
            ],
            seq: [
              { s: '남쪽 유도', cast: '강인일섬', by: HB, form: { [HB]: '' }, mv: RN8('S', 20), face: 180 },
              { s: '발판 부서짐', cast: '강인일섬', by: HB, mv: S(on('SW', [[0, 0]], ['T1']), on('SE', [[0, 0]], ['T2']), on('NW', [[-9, -5], [9, -5], [0, 11]], ['D3', 'D1', 'H1']), on('NE', [[9, -5], [-9, -5], [0, 11]], ['D4', 'D2', 'H2'])), face: 180 }
            ],
            roles: [['남서쪽 한 칸', ''], ['남동쪽 한 칸', ''], ['북서쪽 두 칸', ''], ['북동쪽 두 칸', ''], ['북서쪽 두 칸', ''], ['북동쪽 두 칸', ''], ['북서쪽 두 칸', ''], ['북동쪽 두 칸', '']],
            sw: { 1: '이동 장치는 한 번 쓰면 2초 뒤에 다시 쓸 수 있음.' },
            kp: ['탱커 한 칸 · 나머지 두 칸'] },

          { h: '바람지진 각인 → 탐랑검: 표시 탱커 위쪽 발판에 모이기', en: "Elemental Purge → Hunter's Harvest", cast: '바람지진 각인',
            d: [...B2({}, ['S']), CN(C0, 252, 210, 2, 'warn', 2, { len: 200 }), CN(C0, 252, 210, 3, 'bad', 3, { len: 200, ok: ['T1'] }), ZC(P(117, 112).map(r1), 16 * Q, 3, 'bad', 3, { ok: ['T2'], c: TBC }), ZC(PLX.NE, 6 * Q, 2, 'buf', 3, { c: WSC })],
            cap: '탱커 하나에게 바람 표시, 힐러 · 딜러 하나에게 땅 표시 → 바람은 반지름 16m 원(시한 바람 공격), 땅은 6m 나눠 맞기(시한 지진 공격) → 같은 때 적개심 1순위에게 210도 부채꼴(탐랑검) → 표시 없는 탱커가 도발해 반대쪽을 보게 함 · 표시 대상은 예시',
            start: 0,
            steps: [
              '[바람지진 각인] T2에게 바람, D4에게 땅 표시(예시): 힐러와 딜러는 바람 표시 탱커 위쪽 북동쪽 발판으로 모임.',
              '[탐랑검] 표시 없는 T1이 도발: 보스가 남서쪽을 보게 하고 T2는 바깥 끝으로 물러섬.',
              '[탐랑검 + 시한 바람 · 지진 공격] 세 공격이 함께: T1이 부채꼴, T2가 바람, 여섯이 땅을 나눠 받음.',
              '[둘씩 흩어지기] T1 H1 남서 · D1 D3 북서 · D2 D4 북동 · T2 H2 남동: 다음 탑 자리로.'
            ],
            seq: [
              { s: '북동쪽에 모이기', cast: '바람지진 각인', by: HB, mv: on('NE', [[-13, 0], [-6, -11], [6, -11], [13, 0], [6, 11], [-6, 11]], ['H1', 'D1', 'D3', 'H2', 'D4', 'D2']), face: 180, mk: ['T2', 'D4'], mkc: { T2: GRN, D4: WSC } },
              { s: 'T1 도발', cast: '탐랑검', by: HB, aggro: 'T1', mv: { T2: P(117, 112).map(r1) }, face: 252, mk: ['T2', 'D4'], mkc: { T2: GRN, D4: WSC } },
              { s: '세 공격 함께', cast: '탐랑검', by: HB, face: 252, mk: ['T2', 'D4'], mkc: { T2: GRN, D4: WSC } },
              { s: '둘씩', cast: '풍랑진', by: HB, mv: PRS(86), face: 252, mk: [] }
            ],
            roles: [['표시 없으면 도발', '경감'], ['표시 있으면 바깥', '경감'], ['위쪽 발판', '광역 치유'], ['위쪽 발판', '광역 치유'], ['위쪽 발판', ''], ['위쪽 발판', ''], ['위쪽 발판', ''], ['위쪽 발판', '']],
            sw: { 2: 'T1에게 바람 표시가 오면 좌우를 뒤집음(북서쪽에 모임).' },
            kp: ['표시 없는 탱커 도발'] },

          { h: '풍랑진 탑 → 하늘바람 → 쌍아폭풍격 1', en: 'Prowling Gale → Rise of the Howling Wind → Twofold Tempest', cast: '쌍아폭풍격',
            d: [...B2({}, ['S']), ...['SW', 'NW', 'NE', 'SE'].flatMap(k => TW(PLX[k], 2 * Q, 1, 1)), TE('T1', HB, P(248, 100), C0, 3, 5, ORA), TPS('SW', 4, 5), TPB('NE', 4, 'warn'), TPB('NE', 5, 'bad', 5, { ok: ['D2', 'D4'], c: ORA }), TPV('SW', 5, 0, 0.8)],
            cap: '발판마다 둘이 밟는 탑(풍랑진) → 마법 늑대 전법: 하늘바람이 끝나면 이동 장치를 7초에 한 번만 씀 → 쌍아폭풍격 = 선이 이어진 사람에게 6m 나눠 맞기 + 보스와 가장 가까운 사람 쪽 너비 16m 직선이 네 번 · 선은 가로챌 수 있음 · 그림은 남서쪽에서 시작하는 예시',
            start: 0,
            steps: [
              '[풍랑진] 네 발판에 탑 하나씩: 둘씩 함께 밟음.',
              '[하늘바람] 시전이 끝나기 전에 딜러는 탱커 · 힐러 발판으로 내려옴: 끝나면 이동 장치 사용 시간이 길어짐.',
              '[선 확인] 남서쪽에 선(예시): T1이 맨 앞에서 가로채고 딜러는 북쪽 두 발판으로 돌아감.',
              '[쌍아폭풍격 1] T1 H1은 발판 바깥 끝, D2 D4는 북동쪽 발판 맨 앞: 나머지는 보스에게서 떨어짐.',
              '[쌍아폭풍격 1] 나눠 맞기와 직선이 함께: 맞은 자리에 커지는 바람 장판이 남으므로 T1 H1은 안쪽으로 비켜 섬.'
            ],
            seq: [
              { s: '둘씩 탑', cast: '풍랑진', by: HB, mv: S(...[['SW', ['T1', 'H1']], ['NW', ['D1', 'D3']], ['NE', ['D2', 'D4']], ['SE', ['T2', 'H2']]].map(([k, l]) => on(k, [[-5.5, 0], [5.5, 0]], l))), face: 252 },
              { s: '아래로 모이기', cast: '마법 늑대 전법: 하늘바람', by: HB, mv: S(on('SW', SQ4, ['D1', 'T1', 'D3', 'H1']), on('SE', SQ4, ['T2', 'D2', 'H2', 'D4'])), face: 252 },
              { s: '선 가로채기', cast: '쌍아폭풍격', by: HB, mv: S(on('SW', [[20, -4], [0, 8]], ['T1', 'H1']), on('SE', [[-6, 0], [10, 6]], ['T2', 'H2']), DUO('NW', 88, ['D1', 'D3']), DUO('NE', 88, ['D2', 'D4'])), face: 252, mk: ['T1'], mkc: ORA },
              { s: '바깥 끝 · 맨 앞', cast: '쌍아폭풍격', by: HB, mv: TMP(['SW', ['H1', 'T1']], ['NE', ['D2', 'D4']], [['NW', ['D1', 'D3']], ['SE', ['T2', 'H2']]].map(([k, l]) => [k, l])), face: 252, mk: ['T1'], mkc: ORA },
              { s: '첫 번째', cast: '쌍아폭풍격', by: HB, mv: DUO('SW', 60, ['T1', 'H1']), mvAfter: true, face: 252, mk: ['T1'], mkc: ORA }
            ],
            roles: [['첫 선', '경감'], ['남동쪽', ''], ['T1과 나눠 맞기', '광역 치유'], ['남동쪽', '광역 치유'], ['북서쪽', ''], ['첫 직선 유도', ''], ['북서쪽', ''], ['첫 직선 유도', '']],
            sw: { 0: '아무도 안 밟은 탑은 전체 피해와 지속 피해를 남김.' },
            kp: ['딜러는 내려갔다 올라가기'] },

          { h: '쌍아폭풍격 2 → 3 → 4: 선을 옆 발판으로 배달', en: 'Twofold Tempest 2-4', cast: '쌍아폭풍격',
            d: [...B2({}, ['S']), ...DSK(['S']), ...BRK('S', 0, 7).map(o => S(o, { env: 1 })), ...PAD(['S']).map(o => S(o, { sq: 7 })), S(TPV('SW', 0, 7), { env: 1 }), TE('D1', HB, P(324, 119), C0, 1, 2, ORA), TPS('NW', 1, 2), TPB('SE', 1, 'warn'), TPB('SE', 2, 'bad', 2, { ok: ['T2', 'H2'], c: ORA }), TPV('NW', 2, 7, 0.8), TE('D2', HB, P(36, 119), C0, 3, 4, ORA), TPS('NE', 3, 4), TPB('SW', 3, 'warn'), TPB('SW', 4, 'bad', 4, { ok: ['T1', 'H1'], c: ORA }), TPV('NE', 4, 7, 0.8), TE('T2', HB, P(108, 119), C0, 5, 6, ORA), TPS('SE', 5, 6), TPB('NW', 5, 'warn'), TPB('NW', 6, 'bad', 6, { ok: ['D1', 'D3'], c: ORA })],
            cap: '선은 T1 → D1 → D2 → T2 로 옆 발판에 배달(남서쪽 시작) → 직선은 D2 D4 → T2 H2 → T1 H1 → D1 D3가 맨 앞에서 받음 → 맞은 뒤 9초 동안 받는 마법 피해량 증가라 겹치면 안 됨 · 남동쪽에서 시작하면 T2 → D2 → D1 → T1 로 뒤집음',
            start: 0,
            steps: [
              '[쌍아폭풍격 2] T1이 북서쪽 발판에 선을 넘기고 돌아옴: D1 D3가 바깥 끝, T2 H2가 맨 앞.',
              '[쌍아폭풍격 2] 북서쪽에서 나눠 맞고 남동쪽에 직선: 바깥 끝에 바람 장판이 하나 더 생겨 D1 D3은 안쪽으로.',
              '[쌍아폭풍격 3] D1이 북동쪽 발판에 선을 넘김: D2 D4가 바깥 끝, T1 H1이 맨 앞.',
              '[쌍아폭풍격 3] 북동쪽에서 나눠 맞고 남서쪽에 직선: T1 H1은 장판을 피해 안쪽에.',
              '[쌍아폭풍격 4] D2가 남동쪽 발판에 선을 넘김: T2 H2가 바깥 끝, D1 D3이 맨 앞.',
              '[쌍아폭풍격 4] 마지막 나눠 맞기와 직선이 함께 터짐: 장판 밖에서 받음.',
              '[남쪽 발판] 바람 장판이 걷히고 남쪽 발판이 다시 생김: 탱커 · 힐러 발판을 거쳐 모두 남쪽으로 모임.'
            ],
            seq: [
              { s: 'D1에게', cast: '쌍아폭풍격', by: HB, mv: TMP(['NW', ['D3', 'D1']], ['SE', ['T2', 'H2']], [['SW', ['T1', 'H1']], ['NE', ['D2', 'D4']]]), face: 252, mk: ['D1'], mkc: ORA },
              { s: '두 번째', cast: '쌍아폭풍격', by: HB, mv: DUO('NW', 60, ['D1', 'D3']), mvAfter: true, face: 252, mk: ['D1'], mkc: ORA },
              { s: 'D2에게', cast: '쌍아폭풍격', by: HB, mv: TMP(['NE', ['D2', 'D4']], ['SW', ['T1', 'H1']], [['NW', ['D1', 'D3']], ['SE', ['T2', 'H2']]]), face: 252, mk: ['D2'], mkc: ORA },
              { s: '세 번째', cast: '쌍아폭풍격', by: HB, mv: DUO('NE', 60, ['D2', 'D4']), mvAfter: true, face: 252, mk: ['D2'], mkc: ORA },
              { s: 'T2에게', cast: '쌍아폭풍격', by: HB, mv: TMP(['SE', ['T2', 'H2']], ['NW', ['D1', 'D3']], [['SW', ['T1', 'H1']], ['NE', ['D2', 'D4']]]), face: 252, mk: ['T2'], mkc: ORA },
              { s: '네 번째', cast: '쌍아폭풍격', by: HB, face: 252, mk: ['T2'], mkc: ORA },
              { s: '남쪽으로', mv: RN8('S', 20), face: 180, mk: [] }
            ],
            roles: [['3번 직선', '경감'], ['2번 직선 · 4번 선', '경감'], ['3번 직선', '광역 치유'], ['2번 직선 · 4번 선', '광역 치유'], ['2번 선 · 4번 직선', ''], ['3번 선', ''], ['2번 선 · 4번 직선', ''], ['3번 선', '']],
            sw: { 0: '넘겨줄 사람은 이동 장치 바로 앞에서 기다렸다가 선을 가로챔.' },
            kp: ['T1 → D1 → D2 → T2'] }
        ] },

      { id: 'ar8s9', name: '회천동지 · 늑대의 저주', color: PUR,
        wake: '남쪽 발판이 다시 생김 · 다섯 발판의 모양이 한 칸씩 돌아옴.',
        cards: [
          { h: '회천동지: 안 → 밖 → 안 → 옆 → 발판 가운데', en: "Champion's Circuit + Gleaming Barrage", cast: '회천동지',
            d: [...B3(), CC.in(1, 'warn'), H8(-1, 1, 'warn'), CC.in(2), H8(-1, 2), CC.out(2, 'warn'), CC.out(3), H8(1, 3), CC.in(3, 'warn'), CC.in(4), H8(-1, 4), CC.ln(4, 'warn'), CC.ln(5), H8(1, 5), CC.dn(5, 'warn'), CC.dn(6), H8(-1, 6), ...[[-1, 1, 2], [1, 3, 3], [-1, 4, 4], [1, 5, 5], [-1, 6, 6]].map(([s, a, b], i) => FH8(s, i, a, b))],
            cap: '다섯 발판에 저마다 다른 모양 예고 → 시계 또는 반시계 방향으로 한 칸씩 돌며 다섯 번 → 보스에게서 16m 밖 고리(안쪽이 안전) 두 번 · 22m 부채꼴(바깥 끝이 안전) · 너비 12m 직선(양옆이 안전) · 발판 가운데 4m 만 비는 도넛 → 그때마다 빛송곳니가 발판 절반을 함께 쏨(연속 섬광포) · 그림은 남쪽 발판만 크게 그린 예시 순서',
            start: GO(R8, [0, 45, 90, 135, 180, 225, 270, 315].map(a => P(a, 34, WP).map(r1))), walkIn: false,
            steps: [
              '[회천동지] 모두 남쪽 발판: 도는 방향을 보고 우리 발판에 올 순서를 읽음(예시 안 → 밖 → 안 → 옆 → 가운데).',
              '[1번 = 안쪽] 보스 가까이: 빛송곳니가 없는 반쪽에서 무사.',
              '[2번 = 바깥쪽] 발판 바깥 끝으로: 빛송곳니 반대 반쪽.',
              '[3번 = 안쪽] 다시 보스 가까이: 빛송곳니 반대 반쪽.',
              '[4번 = 양옆] 가운데 직선을 피해 발판 옆 끝으로: 빛송곳니를 확인한 뒤 움직임.',
              '[5번 = 발판 가운데] 발판 한가운데 4m 안으로: 빛송곳니 반대 반쪽.'
            ],
            seq: [
              { s: '순서 읽기', cast: '회천동지', by: HB, mv: TI(1), face: 180, mk: [] },
              { s: '안쪽', cast: '회천동지', by: HB, face: 180 },
              { s: '바깥쪽', cast: '회천동지', by: HB, mv: TO(-1), face: 180 },
              { s: '안쪽', cast: '회천동지', by: HB, mv: TI(1), face: 180 },
              { s: '양옆', cast: '회천동지', by: HB, mv: TL(-1), face: 180 },
              { s: '발판 가운데', cast: '회천동지', by: HB, mv: TC(1), face: 180 }
            ],
            roles: RL(), sw: { 0: '보스 가까이 도넛 두 번, 나머지 셋은 한 번씩 · 시작 모양과 도는 방향은 때마다 다름.', 5: '이어서 퀘이가 → 마광 → 쌍아격이 같은 방법으로 다시 옴.' },
            kp: ['다음 모양 먼저 읽기', '빛송곳니 반대쪽'] },

          { h: '고고한 늑대의 저주: 파란 선 멀리 · 초록 선 가까이 → 탑', en: "Lone Wolf's Lament + Prowling Gale", cast: '고고한 늑대의 저주',
            d: [...B2(), ...[['T1', 'D1', SKY], ['H1', 'D3', SKY], ['T2', 'D2', GRN], ['H2', 'D4', GRN]].map(([a, b, c]) => TE(a, b, C0, C0, 2, 4, c)), ...['SW', 'SE', 'S', 'NW', 'NE'].flatMap(k => TW(PLX[k], 2 * Q, 3, 4))],
            cap: '탱커와 딜러, 힐러와 딜러가 두 쌍씩 선으로 이어짐: 파란 선은 멀리, 초록 선은 가까이 → 탑: 남서 · 남동 1명 · 남쪽 3명 고정, 북서 · 북동은 1명 또는 2명 → 초록 탱커 쌍이 2명 탑, 힐러와 파란 선인 딜러가 1명 탑 · 짝은 예시',
            start: Object.assign({}, RN8('S', 20)), walkIn: false,
            steps: [
              '[저주칼날] 이동 장치가 다시 7초로 길어지기 전에 자리를 잡음: 탱커 북서쪽 · 힐러 남쪽 · 딜러 남동쪽.',
              '[고고한 늑대의 저주] 선 넷이 이어짐: T1 D1 · H1 D3 파란 선, T2 D2 · H2 D4 초록 선(예시).',
              '[선 따라 이동] T1 남서쪽 · T2 D2 D3 북동쪽 · D4 남쪽으로: D1과 힐러는 그대로 → 북쪽 두 탑의 인원을 봄.',
              '[풍랑진] 북서쪽이 둘이면(예시) 초록 선 T2 D2가 함께 북서쪽으로: 다섯 탑을 모두 채우면 선이 풀림.'
            ],
            seq: [
              { s: '세 발판', cast: '마법 늑대 전법: 저주칼날', by: HB, mv: S(on('NW', [[-8, 6], [10, -4]], ['T1', 'T2']), on('S', [[-9, 0], [9, 0]], ['H1', 'H2']), on('SE', [[-14, 4], [2, -13], [2, 13], [16, 0]], ['D4', 'D1', 'D2', 'D3'])), face: 180, mk: [] },
              { s: '선 넷', cast: '고고한 늑대의 저주', by: HB, face: 180 },
              { s: '한 번씩 이동', cast: '풍랑진', by: HB, mv: S(on('SW', [[0, 0]], ['T1']), on('SE', [[0, 0]], ['D1']), on('NE', [[-22, -6], [-14, 8], [6, 0]], ['T2', 'D2', 'D3']), on('S', [[0, -6], [-5.5, 4], [5.5, 4]], ['H1', 'H2', 'D4'])), face: 180 },
              { s: '다섯 탑', cast: '풍랑진', by: HB, mv: S(on('NW', [[5.5, 0], [-5.5, 0]], ['T2', 'D2']), on('NE', [[0, 0]], ['D3'])), face: 180 }
            ],
            roles: [['파란 선 = 남서쪽', '짧은 경감'], ['초록 선 = 북동쪽', '짧은 경감'], ['남쪽 고정', '광역 치유'], ['남쪽 고정', '광역 치유'], ['탱커와 파란 선 = 그대로', ''], ['탱커와 초록 선 = 북동쪽', ''], ['힐러와 파란 선 = 북동쪽', ''], ['힐러와 초록 선 = 남쪽', '']],
            sw: { 3: '북동쪽이 둘이면 D3(힐러와 파란 선)이 북서쪽으로 감 · 뒤에 개수일촉과 마지막 마광이 이어짐.' },
            kp: ['파랑 멀리 · 초록 가까이', '남쪽 탑 셋'] }
        ] },

      { id: 'ar8s10', name: '8연속 빛 폭탄', color: RED,
        wake: '빛 폭탄 → 강인일섬을 다섯 번 · 발판이 남쪽부터 시계 방향으로 사라짐.',
        cards: [
          { h: '8연속 빛 폭탄 ×5: 발판마다 맡는 사람 정하기', en: 'Howling Eight + Mooncleaver', cast: '8연속 빛 폭탄',
            d: [FLOOR, VOID, ...DSK(), ...ALL5.slice(0, 4).flatMap((k, i) => BRK(k, i + 2)), ...ALL5.slice(1).flatMap((k, i) => PAD([k], i + 2)), { b: HB, xy: C0, r: 22, c: HBC }, ...MK2, ...[['S', 1, 'buf', ORA], ['SW', 2, 'bad', '#ff8a40', ['T2']], ['NW', 3, 'bad', '#ff8a40', ['T1']], ['NE', 4, 'bad', '#ff8a40', ['T1', 'T2']], ['SE', 5, 'buf', ORA]].map(([k, s, z, c, ok]) => PZ(k, s, z, s, Object.assign({ c }, ok ? { ok } : {})))],
            cap: '사람이 있는 발판에 탑 → 발판 전체에 여덟 번 잇달아 공격, 비우면 전멸 → 곧바로 강인일섬이 그 발판을 부숨 → 시계 방향 다음 발판으로 → ① 여덟이 함께 ② T2 무적 ③ T1 무적 ④ 두 탱커 센 경감 ⑤ 여덟이 함께 · 맡는 순서는 예시',
            start: 0,
            steps: [
              '[8연속 빛 폭탄] ① 모두 남쪽 발판에 모임: 여덟 번을 함께 나눠 맞고 강인일섬이 시작되면 남서쪽으로.',
              '[8연속 빛 폭탄] ② 남서쪽에 탑이 생긴 것을 보고 북서쪽으로: T2만 남아 무적으로 받음.',
              '[8연속 빛 폭탄] ③ 북서쪽에 탑이 생기면 북동쪽으로: T1만 남아 무적으로 받음.',
              '[8연속 빛 폭탄] ④ 북동쪽에 탑이 생기면 남동쪽으로: 두 탱커가 남은 센 경감을 모두 써서 받음.',
              '[8연속 빛 폭탄] ⑤ 마지막 남동쪽 발판: 여덟이 함께 모든 경감으로 버팀.',
              '[강인일섬: 종결] 마지막 발판이 부서지면 끝: 그 전에 보스를 처치.'
            ],
            seq: [
              { s: '① 여덟', cast: '8연속 빛 폭탄', by: HB, mv: RN8('S', 20), face: 180, mk: [], hits: { n: 8 } },
              { s: '② T2', cast: '8연속 빛 폭탄', by: HB, mv: S(on('SW', [[0, 0]], ['T2']), on('NW', [[0, 0], [-14, -6], [14, -6], [-8, 10], [8, 10], [-22, 6], [0, -16]], ['T1', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'])), face: 252, mk: ['T2'], mkc: TBC, hits: { n: 8 } },
              { s: '③ T1', cast: '8연속 빛 폭탄', by: HB, mv: S(on('NW', [[0, 0]], ['T1']), on('NE', [[0, 0], [-14, -6], [14, -6], [-8, 10], [8, 10], [22, 6], [0, -16]], ['T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'])), face: 324, mk: ['T1'], mkc: TBC, hits: { n: 8 } },
              { s: '④ 두 탱커', cast: '8연속 빛 폭탄', by: HB, mv: S(on('NE', [[-8, 0], [8, 0]], ['T1', 'T2']), on('SE', [[-14, -6], [14, -6], [-8, 10], [8, 10], [22, 6], [0, -16]], ['H1', 'H2', 'D1', 'D2', 'D3', 'D4'])), face: 36, mk: ['T1', 'T2'], mkc: TBC, hits: { n: 8 } },
              { s: '⑤ 여덟', cast: '8연속 빛 폭탄', by: HB, mv: RN8('SE', 20), face: 108, mk: [], hits: { n: 8 } },
              { s: '종결', cast: '강인일섬: 종결', by: HB, face: 108, tint: { c: '#ff5a60', a: 0.28 } }
            ],
            roles: [['③ 혼자 · ④ 둘이', '무적 · 센 경감'], ['② 혼자 · ④ 둘이', '무적 · 센 경감'], ['① · ⑤ 함께', '광역 치유'], ['① · ⑤ 함께', '광역 치유'], ['① · ⑤ 함께', '경감'], ['① · ⑤ 함께', '경감'], ['① · ⑤ 함께', '경감'], ['① · ⑤ 함께', '경감']],
            sw: { 1: '탑이 다른 발판에 생기지 않게, 탑이 생긴 것을 본 뒤에 떠남.', 4: '여덟 번 가운데 마지막 한 번이 가장 아픔.' },
            kp: ['탑 보고 떠나기', '② T2 · ③ T1 · ④ 둘'] }
        ] }
    ]))),
    GL: [
      ['바람의 마기술 · 땅의 마기술', '어디에 서?', '바람은 안쪽에 둘씩 · 땅은 바깥에 하나씩.'],
      ['회전 군랑검 · 절단 군랑검', '마지막 공격은?', '회전은 큰 원이라 멀리 · 절단은 부채꼴이라 보스 옆.'],
      ['바람의 경종 · 땅의 경종', '누구를 때려?', '반대 속성 늑대만 · 같은 속성은 못 때림.'],
      ['바람의 저주흔 · 땅의 저주흔', '어떻게 지워?', '같은 속성 에테르 덩어리에 부딪힘 · 짧은 사람부터.'],
      ['마광', '표시가 붙으면?', '발판 하나에 표시 하나 · 북쪽 끝과 남쪽 끝만 움직임.'],
      ['쌍아폭풍격', '선은 누구 차례?', '남서쪽 시작이면 T1 → D1 → D2 → T2.'],
      ['고고한 늑대의 저주', '선 색은?', '파랑은 멀리 · 초록은 가까이.']
    ],
    EV: [
      ['ar8s0', 15, '공간 베기', 'aoe', null, 0, 2],
      ['ar8s0', 30, '바람 / 땅의 마기술', 'big', null, 1, 2],
      ['ar8s1', 46, '군랑참파', 'tb', 'T1', 0, 6],
      ['ar8s1', 53, '공간 베기', 'aoe', null, null, 0],
      ['ar8s2', 66, '천년의 풍화', 'aoe', null, 0, 1],
      ['ar8s2', 95, '천년의 태풍 + 풍랑진', 'big', null, 1, 3],
      ['ar8s2', 101, '연속 지진 공격 ×8', 'stack', null, 1, 5],
      ['ar8s2', 114, '공간 베기', 'aoe', null, null, 0],
      ['ar8s2', 123, '일도양단', 'tb', 'T1', 2, 2],
      ['ar8s3', 145, '참공검', 'aoe', null, 0, 3],
      ['ar8s3', 165, '군랑참파', 'tb', 'T1', null, 0],
      ['ar8s4', 187, '풍진의 포효', 'aoe', null, 0, 3],
      ['ar8s4', 197, '광랑진', 'tb', 'T1', 1, 2],
      ['ar8s4', 211, '광랑진', 'tb', 'T1', null, 0],
      ['ar8s4', 225, '광랑진', 'tb', 'T1', null, 0],
      ['ar8s4', 357, '풍진광랑참 ×5', 'aoe', null, 2, 2],
      ['ar8s5', 386, '대지진 · 거대한 암석', 'big', null, 0, 2],
      ['ar8s5', 393, '대지진 · 거대한 암석', 'big', null, 1, 2],
      ['ar8s5', 410, '군랑참파', 'tb', 'T2', 2, 5],
      ['ar8s5', 423, '일도양단', 'tb', 'T2', 2, 7],
      ['ar8s6', 449, '대지진 · 거대한 암석', 'big', null, 0, 3],
      ['ar8s6', 458, '대지진 · 거대한 암석', 'big', null, 0, 6],
      ['ar8s6', 467, '바람 / 땅의 마기술', 'big', null, 1, 4],
      ['ar8s6', 476, '연속 지진 공격 ×8', 'stack', null, 1, 6],
      ['ar8s6', 490, '공간 베기', 'aoe', null, 2, 1],
      ['ar8s7', 662, '퀘이가', 'stack', null, 0, 3],
      ['ar8s7', 674, '마광', 'big', null, 1, 4],
      ['ar8s7', 685, '쌍아격', 'tb', 'T1', 2, 2],
      ['ar8s7', 707, '마광', 'big', null, null, 0],
      ['ar8s7', 718, '퀘이가', 'stack', null, null, 0],
      ['ar8s8', 744, '탐랑검 · 시한 공격', 'tb', 'T1', 1, 3],
      ['ar8s8', 769, '쌍아폭풍격 1', 'big', null, 2, 5],
      ['ar8s8', 776, '쌍아폭풍격 2', 'big', null, 3, 2],
      ['ar8s8', 783, '쌍아폭풍격 3', 'big', null, 3, 4],
      ['ar8s8', 789, '쌍아폭풍격 4', 'big', null, 3, 6],
      ['ar8s9', 839, '퀘이가', 'stack', null, null, 0],
      ['ar8s9', 853, '마광', 'big', null, null, 0],
      ['ar8s9', 864, '쌍아격', 'tb', 'T1', null, 0],
      ['ar8s9', 925, '마광', 'big', null, null, 0],
      ['ar8s10', 939, '8연속 빛 폭탄 1', 'stack', null, 0, 1],
      ['ar8s10', 959, '8연속 빛 폭탄 2', 'tb', 'T2', 0, 2],
      ['ar8s10', 979, '8연속 빛 폭탄 3', 'tb', 'T1', 0, 3],
      ['ar8s10', 998, '8연속 빛 폭탄 4', 'tb', 'T1', 0, 4],
      ['ar8s10', 1018, '8연속 빛 폭탄 5', 'stack', null, 0, 5]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '크루저급(영웅) 4 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1026 아르카디아 선수권: 크루저급(영웅) 4 · 하울링 블레이드(BNpcName 13843 · 13844) · 하울링 블레이드의 환영(13845) · 바람 / 땅의 늑대머리(13846 · 13847) · 빛송곳니(13848~13850) · 바람 / 땅의 에테르 덩어리(13851 · 13852) · 공간 베기(A74F) · 바람의 마기술(A39F 8~20m · A3A0 부채꼴) · 땅의 마기술(A3B0 9m · A3B1 부채꼴) · 회전 군랑검 / 절단 군랑검(A931 · A930) · 군랑검(원 A92C~A92E 6m · 직선 A969 · A96A 28m × 10m · 원 A7B2 14m · 부채꼴 A7B1) · 군랑참파(A39B 60도) · 겹충격파(A39C 30도) · 천년의 풍화(A3B2) · 에어로가(A3B8) · 천년의 바람소리(A3B4 40m × 8m) · 선풍(A3B3 5m) · 풍랑진(A3B6 2m) · 천년의 태풍(A3B5) · 연속 지진 공격(A3BB 6m) · 일도양단(A3D8) · 대지의 부름(A3C5 5m) · 무너짐(A3C6 30m × 10m) · 참공검(A751) · 십자 빛송곳니(A3D7 21m × 7m) · 풍진의 포효(A3DD) · 광랑진(A3CC) · 바람 / 땅 폭발(A3ED · A3EE) · 풍진광랑참(A749~A74B · A9FE · A3CB) · 돌진 빛송곳니(A3D6 6m) · 거대한 암석(A3BF 6m) · 대지진 공격(A3C0 6m) · 잔영검(A3BD) · 풍랑호파(A78A) · 지열파(A78E · A792) · 환랑검(A3C2 · A3C3 40m × 20m) · 공간 베기: 멸절(A3F1) · 퀘이가(A45B) · 마광(A45D) · 섬광포(A45E 31m × 8m) · 쌍아격(A4CE) · 개수일촉(A460 · A462) · 회전 / 선회 빛송곳니(A463 22m · A464 15~30m) · 강인일섬(A466 · A74D 8m) · 바람지진 각인(A467) · 탐랑검(A46D 210도) · 시한 바람 / 지진 공격(A468 16m · A469 6m) · 쌍아폭풍격(A472 6m · A473 40m × 16m) · 회천동지(A479~A482) · 연속 섬광포(A476) · 고고한 늑대의 저주(A483) · 8연속 빛 폭탄(AA03~AA0A · A495~A49C 8m) · 강인일섬: 종결(A49E). 디버프: 바람의 경종(4389) · 땅의 경종(4390) · 땅의 저주흔(4391) · 바람의 저주흔(4392) · 받는 마법 피해량 증가(2941).'
      + ' 자료: 공개 타임라인(cactbot r8s: 순서 · 시각) · 공개 모듈(BossmodReborn M08S: 크기 · 군랑검 자리 · 발판과 이동 장치 자리) · 한국 공략 시트 둘(자리 그림 · 처리 · 나눠 맡는 순서) · 영문 위키(기본 정보).'
      + ' 자료끼리 다른 것: 마광 줄 서기(시트 하나는 탱커 · 근접 · 힐러 · 원거리, 다른 하나는 탱커 · 힐러 · 원거리 · 근접) → 앞쪽 · 바람지진 각인 뒤 둘씩 서는 짝(T1 H1 · D1 D3 · D2 D4 · T2 H2 / T1 D1 · H1 D3 · H2 D4 · T2 D2) → 앞쪽 · 빛 폭탄 두 번째부터 네 번째까지 맡는 사람(T2 · T1 · 둘 / T1 · 둘 · T2) → 앞쪽. 파티마다 미리 맞출 것.'
      + ' 확인 못 함: 후반 시각은 전반을 끝낸 때에 따라 달라짐(타임라인 숫자를 그대로 적음 · 늑대 단계도 처치 속도에 따라 달라짐) · 세 번째 군랑검 뒤 지열파 두 줄의 정확한 자리 · 돌기둥이 쓰러지는 쪽(그림은 두 기둥이 마주 넘어지는 예시) · 회천동지의 시작 모양과 도는 방향 묶음 전부 · 무작위로 정해지는 선 · 표시 대상은 모두 예시 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 그림에서 줄인 것: 회천동지는 남쪽 발판만 크게 그림(실제로는 다섯 발판에 함께 옴) · 후반 보스 크기는 발판이 보이게 작게 그림 · 후반에 찍는 징은 근거 자료가 없어 그리지 않음 · 돌기둥은 쓰러진 뒤에도 서 있는 채로 보임(쓰러지는 줄은 장판으로 그림) · 늑대 단계의 광랑진 · 저주흔은 세 번 가운데 첫 번째만 그림.'
      + ' 엔진 바람: 넘기는 선을 한 줄로 이어 보이기 · 비스듬히 잘려 쓰러지는 기둥.'
  });
})();
