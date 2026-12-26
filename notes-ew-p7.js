/* notes-ew-p7.js — 마의 전당 판데모니움: 연옥편 3 + 연옥편(영웅) 3 (아그디스티스)
 * 열쇠 pdn7 · pdns7 · 페이즈 pd7n0~pd7n2 · pd7s0~pd7s4 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 876 · 877 · BNpcName 11374 아그디스티스 · 11375~11377 생명의 열매 · 11378 덜 자란 이오 · 11379 덜 자란 스팀팔로스 괴조 · 11380 덜 자란 미노타우로스
 *       · Action 77F5~783F · 78E2 · 79F5 · 79FA · 7A0B · 7A4F~7A51 한글 이름 · 범위 · Status 3308~3311 · 3391~3398)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p7n · p7s) · 공개 모듈(BossmodReborn P7N · P7S 발판 · 다리 · 장판 크기) · 일본 공략(자리 그림)
 * 지형: 1m = 3.75. 처음 = 반지름 20m 둥근 바닥(75) · 부서진 뒤 = 반지름 10m 발판 셋(북서 · 북동 · 남쪽, 가운데에서 16.5m) + 폭 8m 다리. 테두리가 없어 떨어지면 쓰러짐.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(LINK) */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const AG = '아그디스티스', AGC = '#7a5a8a', FR = '생명의 열매', FRC = '#e0a630', IO = '덜 자란 이오', IOC = '#8a7ab0', BD = '덜 자란 스팀팔로스 괴조', BDC = '#3e7a7a', MN = '덜 자란 미노타우로스', MNC = '#8a4a3a';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], LP = ['T1', 'H1', 'D1', 'D3'], RP = ['T2', 'H2', 'D2', 'D4'], SUP = ['T1', 'T2', 'H1', 'H2'], DPS = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ffd070', a: 0.18 }, DARK = { c: '#5a3a80', a: 0.2 }, ORA = '#e0a030', PUR = '#8a5ad8', TBC = '#e0503a', GRN = '#3fae5a', BLU = '#4a80e0', WND = '#4ab88a';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BC = (xy, r, sq, k = 'bad', gq, o = {}) => ZC(xy, r, sq, k, gq, Object.assign({ clip: 1 }, o)); // 바닥 밖으로 나가는 큰 원: 가장자리에서 자름
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0], S = (...o) => Object.assign({}, ...o);
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const MANY = (n, pts, r, c, sq, gq, o = {}, off = 0) => pts.map((p, i) => Object.assign({ b: NM(n, i + off), xy: p, r, c }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, i + off ? { nl: 1 } : {}, typeof o === 'function' ? o(i) : o));
  const TE = (a, b, pa, pb, sq, gq, c = '#ffb040') => Object.assign({ te: [pa, pb], teP: [a, b], c, sq }, gq ? { gq } : {});
  const PUT = (roles, pts, o = C0) => Object.fromEntries(roles.map((r, i) => [r, [r1(o[0] + pts[i][0]), r1(o[1] + pts[i][1])]]));
  const CLK = (d, off = 0, o = C0) => ({ T1: P(0 + off, d, o), D2: P(45 + off, d, o), T2: P(90 + off, d, o), D4: P(135 + off, d, o), H2: P(180 + off, d, o), D3: P(225 + off, d, o), H1: P(270 + off, d, o), D1: P(315 + off, d, o) });

  /* ---- 지형 ---- */
  const NW = P(300, 62), NE = P(60, 62), SO = P(180, 62), PR = 37.5, PL3 = [NW, NE, SO];
  const VOID = [{ z: 'donut', xy: C0, r1: 0.5, r2: 100, k: 'shade', env: 1, c: '#0a0812', flat: 1 }]; // 발판이 한가운데를 지나도 빈 곳은 바닥 높이
  const BIG = [DN(C0, 75.5, 100, 0, 'shade', 0, { env: 1, c: '#0a0812' }), { plat: 'round', xy: C0, r: 75, h: 0.6, c: '#5a4488' }];
  const BRG = { N: [NW, NE], W: [NW, SO], E: [NE, SO], cw: [C0, NW], ce: [C0, NE], cs: [C0, SO] };
  const BR = (ks, sq) => ks.map(k => Object.assign({ plat: 'path', from: BRG[k][0], to: BRG[k][1], w: 30, h: 0.36, c: '#8a5a9a' }, sq ? { sq, in: 'grow' } : {}));
  // 엔진은 장판을 그린 차례대로 0.03씩 높이고, 한가운데가 빈 곳이면 바닥 높이에 둠 → 앞쪽 장판이 발판 밑에 깔리지 않게 빈 곳 끝에 안 보이는 점 여덟 개를 먼저 둠
  const PAD = Array.from({ length: 8 }, () => ({ z: 'band', a: [86, 47], b: [86.1, 47], w: 0.1, k: 'shade', env: 1, c: '#0a0812' }));
  const DSK = (sq) => [...PL3.map(xy => Object.assign({ plat: 'round', xy, r: PR, h: 0.42, c: '#5a4488' }, sq ? { sq } : {})), ...PAD];
  const TRI = ['N', 'W', 'E'], YB = ['cw', 'ce', 'cs'];
  const T3 = (ks = TRI, sq) => [...VOID, ...BR(ks, sq), ...DSK()];
  const BOSS = { b: AG, xy: [0, -92], r: 11, c: AGC };
  const MKS = [{ m: 'A', xy: P(300, 62) }, { m: 'B', xy: P(60, 62) }, { m: 'C', xy: P(180, 62) }];
  const D0 = () => [...BIG, BOSS, ...MKS], DT = (ks, sq) => [...T3(ks, sq), BOSS, ...MKS];

  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {}); if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return PH; };

  // 카드 마무리(모든 카드에 한 번): ① 발판 사이는 다리로만 건너고, 생물 몸(r 7 이상)은 돌아가도록 경로점을 넣음 ② 바닥 밖으로 넘치는 장판은 바닥 모양대로 자름(넓은 바닥 = 반지름 20m · 발판 셋 = 바깥 둘레)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) ? v : [v]) : v.to !== undefined ? pts(v.to) : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
    // a → b 걷는 길: 다리 양 끝 · 발판 안쪽 · 몸 둘레 점을 이어 가장 짧은 길(곧게 갈 수 있으면 그대로)
    const go = (a, b, brs, whole, obs) => { if (D(a, b) < 4) return [b];
      const ins = p => whole ? Math.hypot(p[0], p[1]) <= 73 : PL3.some(c => D(p, c) <= 36.5) || brs.some(k => seg(p, k[0], k[1]) <= 13.5);
      const cost = (p, q) => { const L = D(p, q), n = Math.max(1, Math.ceil(L / 3)); let w = L; for (let i = 1; i < n; i++) { const t = i / n, m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; if (!ins(m) && D(m, a) > 5 && D(m, b) > 5) return 1e9;
          obs.forEach(O => { const R = Math.min(O.r + 4, D(a, O.c) - 0.5, D(b, O.c) - 0.5), d = D(m, O.c); if (R >= O.r * 0.7 && d < R) w += (R - d + 2) * 4; }); } return w; };
      const d0 = cost(a, b); if (d0 <= D(a, b) + 0.01) return [b];
      const N = [a, b]; if (!whole) brs.forEach(k => { const L = D(k[0], k[1]), u = [(k[1][0] - k[0][0]) / L, (k[1][1] - k[0][1]) / L]; [[k[0], 1], [k[1], -1]].forEach(([c, s]) => { const e = Math.hypot(c[0], c[1]) < 1 ? 4 : 32; [-8, 0, 8].forEach(v => N.push([r1(c[0] + u[0] * s * e - u[1] * v), r1(c[1] + u[1] * s * e + u[0] * v)])); }); });
      obs.forEach(O => [0, 45, 90, 135, 180, 225, 270, 315].forEach(g => N.push(P(g, O.r + 6, O.c)))); if (!whole) PL3.forEach(c => { if (!obs.some(O => D(O.c, c) < O.r + 4)) N.push(c); });
      const M = N.filter((p, i) => i < 2 || (ins(p) && !obs.some(O => D(p, O.c) < O.r + 3))), g = M.map(() => 1e8), from = [], done = []; g[0] = 0;
      for (;;) { let i = -1; g.forEach((v, j) => { if (!done[j] && v < 1e8 && (i < 0 || v < g[i])) i = j; }); if (i < 0 || i === 1) break; done[i] = 1; M.forEach((q, j) => { if (done[j] || g[i] + D(M[i], q) >= g[j]) return; const w = g[i] + cost(M[i], q); if (w < g[j]) { g[j] = w; from[j] = i; } }); }
      if (g[1] >= d0 || g[1] >= 1e8) return [b]; const way = []; for (let j = 1; j; j = from[j]) way.unshift(M[j]); return way; };
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], cur = {}, AT = [], big = d.some(o => o && o.plat === 'round' && o.r === 75), lit = d.find(o => o && o.k === 'lit');
      const wide = j => big || !!(lit && (lit.sq || 0) <= j && (lit.gq == null || lit.gq >= j)), brs = j => d.filter(o => o && o.plat === 'path' && (o.sq || 0) <= j).map(o => [o.from, o.to]);
      const U = d.filter(o => o && o.b && o.b !== AG && (o.r || 11) >= 7 && o.xy).map(o => ({ c: o.xy, r: o.r, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
      Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = end(v); });
      (c.seq || []).forEach((f, j0) => { const j = j0 + 1, obs = U.filter(u => u.sq <= j && u.gq >= j), mv = {}; let ch = 0;
        Object.entries(f.mv || {}).forEach(([r, v]) => { mv[r] = v; const q = pts(v); if (!q.length) return; const a = cur[r]; cur[r] = q[q.length - 1]; if (!a || f.hop || f.slide || v.to !== undefined) return;
          const way = []; let s = a; q.forEach(b => { way.push(...go(s, b, brs(j), wide(j), obs)); s = b; }); if (way.length !== q.length) { ch = 1; mv[r] = way; } });
        if (ch) f.mv = mv;
        [].concat(f.kb || []).forEach(K => { if (!K) return; const s = K.from || C0; Object.keys(cur).forEach(r => { if ((K.resist || []).includes(r)) return; const q = cur[r], L = D(q, s) || 1; cur[r] = [r1(q[0] + (q[0] - s[0]) / L * K.d), r1(q[1] + (q[1] - s[1]) / L * K.d)]; }); });
        AT[j] = Object.assign({}, cur); });
      d.forEach(o => { if (!o || !o.z || o.k === 'shade' || o.k === 'lit' || o.z === 'arrow' || o.clip === 0 || o.clip > 1) return; const s = o.sq || 1, R = wide(s) ? 75.5 : 100, who = o.on && AT[s] && AT[s][o.on];
        if (o.on) { if (!who) return; for (let k = s; k <= Math.min(AT.length - 1, o.gq || s); k++) if (D(AT[k][o.on], who) > 1) return; }
        const p = who || o.xy; if (o.z === 'c' && !(p && Math.hypot(p[0], p[1]) + o.r > R + 1)) return; if (who) o.xy = who; o.clip = R === 100 ? 1 : R; }); }));
    return PH; };

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · Abyssos: The Seventh Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Abyssos:_The_Seventh_Circle_(Savage)', '기술표 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Abyssos: The Seventh Circle', 'https://ffxiv.consolegameswiki.com/wiki/Abyssos:_The_Seventh_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p7s' : 'p7n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p7s' : 'p7n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P7SAgdistis' : 'P7NAgdistis'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '발판 · 다리 자리 · 장판 크기'],
    savage ? ['일본 공략(game8) · 연옥편 영웅 3층', 'https://game8.jp/ff14/479465', '처리 순서 · 자리 그림'] : ['일본 공략(game8) · 연옥편 3층', 'https://game8.jp/ff14/477778', '기술 화면 · 대처']
  ];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [-14, -56], T2: [14, -56], D1: [-32, -42], D2: [32, -42], H1: [-18, -12], H2: [18, -12], D3: [-46, -14], D4: [46, -14] };
  const TB = { T1: [-54, -34], T2: [54, -34], D1: [-12, 2], D2: [12, 2], H1: [-16, 32], H2: [16, 32], D3: [-36, 22], D4: [36, 22] };
  const SOUTH = { T1: [-14, 34], T2: [14, 34], D1: [-28, 46], D2: [28, 46], H1: [-9, 60], H2: [9, 60], D3: [-38, 58], D4: [38, 58] };
  const NORTH = { T1: [-8, -58], T2: [8, -58], D1: [-24, -50], D2: [24, -50], H1: [-40, -46], H2: [40, -46], D3: [-56, -38], D4: [56, -38] };
  const EAST = { T1: [24, -50], T2: [44, -52], D1: [34, -33], D2: [56, -36], H1: [44, -14], H2: [66, -18], D3: [54, 3], D4: [66, 14] };
  const MID = Object.assign(Object.fromEntries(['T1', 'D2', 'T2', 'D4', 'H2', 'D3', 'H1'].map((r, i) => [r, P(i * 360 / 7, 14.5)])), { D1: [0, 0] });
  // 발판 하나에 여덟 / 넷
  const ALL8 = (c, off = 0) => S(PUT(['T1', 'T2', 'D2', 'H2', 'D4', 'D3', 'H1', 'D1'], [337.5, 22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5].map(a => P(a + off, 26)), c));
  // 큰가지 앞: 두 원(19m) · 뒤: 원(25m) · 옆: 네모 50m × 25m
  const FRT = (sq, k = 'bad', gq) => [NW, NE].map(p => BC(p, 71.25, sq, k, gq));
  const BCK = (sq, k = 'bad', gq) => [BC(SO, 93.75, sq, k, gq)];
  const ARM = (sx, sq, k = 'bad', gq) => [BQ([-78.4 * sx, -62.3], [38.6 * sx, 84], 93.75, sq, k, gq)];
  const ARW = (sx, sq, gq) => [[-40, -40], [-52, 2], [-14, 6], [-26, 44]].map(([x, y]) => ({ z: 'arrow', a: [x * sx, y], b: [(x + 15) * sx, y + 18.6], w: 7, k: 'warn', c: '#ffd24a', sq, gq: gq || sq }));
  // 다리 위 자리(u = 다리 따라 · v = 옆)
  const OB = (k, uv) => { const [a, b] = BRG[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return uv.map(([u, v]) => [r1(m[0] + d[0] * u - d[1] * v), r1(m[1] + d[1] * u + d[0] * v)]); };
  // 새 돌진: 몸 자리에서 방향으로 폭 8m
  const LINEF = (p, dir, sq, k = 'bad', gq, o) => BQ(p, P(dir, 225, p), 30, sq, k, gq, o);
  const hd = (a, b) => (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360;
  // 칼날잎 줄: 시작 자리에서 7m씩 · [번째 from, to] 를 한 장면에
  const EXA = (p, dir, from, to, sq, k = 'bad', gq) => Array.from({ length: to - from + 1 }, (_, i) => P(dir, 26.25 * (from + i), p)).filter(q => Math.hypot(q[0], q[1]) < 98).map(q => BC(q, 26.25, sq, k, gq));
  const EXW = (p, dir, sq, gq) => [ZC(p, 26.25, sq, 'warn', gq), { z: 'arrow', a: p, b: P(dir, 24, p), w: 9, k: 'warn', c: '#ffd24a', sq, gq: gq || sq }];

  /* =========================== 일반 =========================== */
  const BR8 = S(PUT(['T1', 'D1', 'H1'], OB('N', [[-9, 0], [9, 0], [0, -11]].map(v => v))), PUT(['D3', 'H2'], OB('W', [[-8, 0], [8, 0]])), PUT(['T2', 'D2', 'D4'], OB('E', [[-9, 4], [9, 4], [0, -8]])));
  const WBR = PUT(['D1', 'T1', 'H1', 'D3', 'D2', 'T2', 'H2', 'D4'], OB('W', [[-17, -2.5], [-17, 9.5], [-5.5, -2.5], [-5.5, 9.5], [6, -2.5], [6, 9.5], [17.5, -2.5], [17.5, 9.5]]));
  const N3 = { T1: P(221, 33, NW), H1: P(199, 33, NW), D1: P(19, 33, NW), D3: P(41, 33, NW), T2: P(139, 33, NE), H2: P(161, 33, NE), D2: P(341, 33, NE), D4: P(319, 33, NE) };
  const NWE = { T1: N3.T1, D1: N3.H1, T2: N3.D1, D2: N3.D3 };
  // 초록 원 바깥 끝 = 아직 있는 넓은 바닥(반지름 20m)의 끝 줄 (발판이 바닥 밖으로 나온 부분은 부서진 뒤에야 생김)
  const RIM8 = (a0, rs) => PUT(rs, [-29, -20.7, -12.4, -4.1, 4.1, 12.4, 20.7, 29].map(a => P(a0 + a, 68)));
  const SARC = RIM8(180, ['D4', 'T2', 'H2', 'D2', 'D1', 'H1', 'T1', 'D3']);
  const BP = [P(270, 27, NW), P(30, 27, NE), P(150, 27, SO)], BDIR = [90, 210, 330];
  const EXS = [270, 30, 150], EXP = EXS.map(a => P(a, 56)), EXD = EXS.map(a => (a + 180) % 360);
  const EXSIDE = { T1: [-4, -61], D1: [-18, -57], T2: [57.5, -43], D2: [63, -25], H1: P(110, 58), H2: P(100, 38), D3: P(240, 62), D4: P(300, 62) };
  const EXIN = { T1: [30, -56], T2: [44, -46], D1: [18, -46], D2: [32, -36], H1: [36, 48], H2: [22, 56], D3: [-60, 6], D4: [-60, -8] };
  const IOSP = { T1: [-1, -64], T2: [0, -36], D1: [-15, 6], D2: [15, 6], H1: [-38, 20], H2: [38, 20], D3: [-61, 36], D4: [61, 36] };
  const TOWN = [NW, NE, [-18, 64], [18, 64]];
  const TOWR = S(PUT(['T1', 'D1'], [[-7, 0], [7, 0]], TOWN[0]), PUT(['T2', 'D2'], [[-7, 0], [7, 0]], TOWN[1]), PUT(['H1', 'D3'], [[-9, -6], [3, 8]], TOWN[2]), PUT(['H2', 'D4'], [[9, -6], [-3, 8]], TOWN[3]));
  const KB0 = S(PUT(['H1', 'D3', 'H2', 'D4'], [[8, 0], [20, 0], [32, 0], [44, 0]], NW), NWE);
  const KB2 = PUT(['H1', 'D3', 'H2', 'D4'], [P(319, 33), P(341, 33), P(139, 33), P(161, 33)], NE);
  const HX = S(PUT(['T1', 'D1', 'H1', 'D3'], [P(300, 27), P(30, 27), P(120, 27), P(210, 27)], NW), PUT(['T2', 'D2', 'H2', 'D4'], [P(30, 27), P(120, 27), P(210, 27), P(300, 27)], SO));

  H.add({
    key: 'pdn7', raid: '마의 전당 판데모니움: 연옥편 3', en: ['abyssos: the seventh circle', 'p7n'], names: ['마의 전당 판데모니움: 연옥편 3', '연옥편 3층'], lv: 90,
    BC: { [AG]: AGC, [FR]: FRC, [IO]: IOC, [BD]: BDC },
    ov: { title: '한눈에 보는 연옥편 3층', one: '아그디스티스. 둥근 바닥이 부서져 다리로 이어진 발판 셋이 되고, 열매에서 나온 생물의 모습을 보고 다리와 발판 가장자리를 오가며 피하는 레이드',
      lines: ['**아티스의 큰가지** = 팔을 뒤로 당기면 남쪽으로 → 화살표 반대쪽으로 · 팔을 앞으로 뻗으면 북쪽으로', '**생멸의 가지** = 초록 원 셋 가운데 한 곳의 바깥 끝', '**생명의 열매** = 이오면 다리 위로 · 괴조면 돌진 길 밖 가장자리로', '**글레어가** = 바닥이 넓어진 뒤에 가운데로'],
      wipe: '테두리 없는 바닥에서 떨어짐 · 큰가지 옆 쓸기에 밀려남 · 생멸의 가지 때 초록 원 밖에 있음 · 폭발 자리를 비움',
      text: '아그디스티스 하나(열매에서 나온 생물은 공격할 수 없음). 큰가지 앞 → 좌우 · 뒤 · 홀리(산개) → 글레어가(가운데) · 생명의 광망 = 전체 + 출혈 · 에어로라 = 탱커 둘. 생멸의 가지로 바닥이 부서지면 발판 셋 + 다리: 열매(이오 · 괴조) · 칼날잎 · 다시 넓은 바닥. 뒷부분은 이오 + 홀리 · 괴조 + 큰가지 뒤 · 폭발 넷 · 에어로쟈 넉백이 섞여 반복.',
      flow: [['넓은 바닥', '큰가지 · 홀리 · 글레어가', '생멸의 가지로 부서짐', AGC], ['발판 셋', '열매: 이오 · 괴조', '칼날잎 · 글레어가', FRC], ['반복', '폭발 넷 · 넉백', '앞 기술이 섞임', PUR]] },
    PH: CUT(LINK([
      { id: 'pd7n0', name: '준비 · 추천 징 · 기본 기술', color: '#7d8aa0',
        wake: '반지름 20m 둥근 바닥 · 테두리가 없어 밖으로 나가면 떨어져 쓰러짐. 보스는 북쪽 바깥에 떠 있고 움직이지 않음 · 평타는 탱커 둘을 함께 때림.',
        cards: [
          { h: '준비 · 추천 징 · 생명의 광망 = 전체 + 출혈 · 헤미테오스 에어로라 = 탱커 둘 원형 탱버', en: 'Waymarks · Spark of Life · Hemitheos\'s Aero II', cast: '헤미테오스 에어로라',
            d: [...D0(), ON('T1', TB.T1, 30, 4, 'bad', 4, { c: TBC }), ON('T2', TB.T2, 30, 4, 'bad', 4, { c: TBC })],
            cap: '둥근 바닥(반지름 20m) · 테두리가 없어 떨어지면 쓰러짐 · 추천 징(예시): A = 북서 · B = 북동 · C = 남쪽 = 나중에 발판 셋이 남는 자리 · 생명의 광망 = 피할 수 없는 전체 + 출혈 · 헤미테오스 에어로라 = 탱커 둘에게 동시에 원형 강한 공격(반지름 8m) → 탱커끼리 떨어지고 나머지는 남쪽',
            start: HOME,
            steps: [
              '[추천 징] 반지름 20m 둥근 바닥 · 테두리 없음 · A 북서 · B 북동 · C 남쪽 = 발판이 남는 자리(예시): 모두 보스 앞쪽으로.',
              '[생명의 광망] 피할 수 없는 전체 피해 + 출혈: 경감을 넣고 지속 치유.',
              '[기술 전조] 헤미테오스 에어로라 시전 · 탱커 둘에게 표식: T1은 북서 · T2는 북동으로 떨어지고 나머지는 남쪽으로.',
              '[헤미테오스 에어로라] 탱커 둘에게 원형 강한 공격(반지름 8m): 서로 떨어져 있어 한 번씩만 맞음.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(AG), face: 180 },
              { s: '전체', cast: '생명의 광망', by: AG, face: 180, tint: FLASH, mk: [] },
              { s: '탱커 표식', mv: TB, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '헤미테오스 에어로라', by: AG, face: 180, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서 · 경감', ''], ['북동 · 경감', ''], ['광역 치유', '출혈 지속 치유'], ['광역 치유', '출혈 지속 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '출혈이 이어지니 한 번 치유하고 끝내지 않기.', 3: '탱커가 아닌 사람이 원 안에 있으면 쓰러짐.' },
            kp: ['테두리 없음 = 떨어지면 쓰러짐', '에어로라 = 탱커 둘 떨어지기'] },

          { h: '아티스의 큰가지 → 팔을 뒤로 = 앞쪽 원 둘 → 화살표 반대쪽 / 팔을 앞으로 = 뒤쪽 큰 원', en: 'Bough of Attis', cast: '아티스의 큰가지',
            d: [...D0(), ...FRT(1, 'warn'), ...FRT(2), ...ARM(1, 3, 'warn'), ...ARW(1, 3, 4), ...ARM(1, 4), ...BCK(5, 'warn'), ...BCK(6)],
            cap: '보스 팔을 보고 구분 · 팔을 보스 쪽으로 당김 = 북서 · 북동에 반지름 19m 원 둘 → 남쪽 끝 → 이어서 한쪽 팔이 화살표 방향으로 바닥을 쓺(50m × 25m · 60m 넉백) → 화살표가 없는 쪽 · 팔을 바닥 위로 뻗음 = 남쪽에 반지름 25m 원 → 북쪽 끝 · 그림은 서쪽에서 쓸어 오는 예시(동쪽이면 거꾸로)',
            start: TB,
            steps: [
              '[기술 전조] 두 팔을 보스 쪽으로 당김 · 앞쪽(북서 · 북동)이 위험: 모두 남쪽 끝으로.',
              '[아티스의 큰가지] 앞쪽 원 둘(반지름 19m): 남쪽이라 무사.',
              '[기술 전조] 서쪽 팔 앞에 화살표(예시) · 남동쪽으로 쓸고 지나감: 화살표가 없는 북동쪽으로.',
              '[아티스의 큰가지] 화살표 자리를 팔이 쓸고 지나감 · 맞으면 바닥 밖으로 밀려남: 북동쪽이라 무사.',
              '[기술 전조] 다른 때 두 팔을 바닥 위로 뻗음 · 뒤쪽(남)이 위험: 모두 북쪽 끝으로.',
              '[아티스의 큰가지] 남쪽 큰 원(반지름 25m): 북쪽 끝이라 무사.'
            ],
            seq: [
              { s: '팔 당김', cast: '아티스의 큰가지', by: AG, mv: SOUTH, face: 180, mk: [] },
              { s: '앞쪽', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] },
              { s: '화살표', mv: EAST, face: 180, mk: [] },
              { s: '쓸기', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] },
              { s: '팔 뻗음', cast: '아티스의 큰가지', by: AG, mv: NORTH, face: 180, mk: [] },
              { s: '뒤쪽', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '앞쪽 원이 터진 뒤에 움직이기. 먼저 가면 원에 맞음.', 3: '넉백이 60m라 넉백 저항 없이 맞으면 떨어짐.' },
            kp: ['팔 당김 = 남쪽 → 화살표 반대', '팔 뻗음 = 북쪽'] },

          { h: '헤미테오스 홀리(산개) → 헤미테오스 글레어가(가운데 도넛)', en: 'Hemitheos\'s Holy · Hemitheos\'s Glare III', cast: '헤미테오스 글레어가',
            d: [...D0(), ...R8.map(r => ON(r, CLK(56)[r], 22.5, 2, 'bad', 2, { c: PUR })), DN(C0, 18.75, 100, 3, 'warn', 3, { clip: 76 }), DN(C0, 18.75, 100, 4, 'bad', 4, { clip: 76 })],
            cap: '헤미테오스 홀리 = 모두에게 원(반지름 6m) → 서로 떨어져 맞음 → 곧바로 헤미테오스 글레어가 = 가운데 반지름 5m만 남기고 바닥 전체 → 홀리가 터지면 바로 가운데로',
            start: NORTH,
            steps: [
              '[헤미테오스 홀리] 모두에게 표식: 여덟 방향으로 떨어짐(겹치지 않게).',
              '[헤미테오스 홀리] 저마다 원(반지름 6m)이 터짐: 겹치지 않아 한 번씩만 맞음.',
              '[기술 전조] 헤미테오스 글레어가 시전 · 가운데만 안전: 모두 가운데로 모임.',
              '[헤미테오스 글레어가] 가운데 반지름 5m를 뺀 바닥 전체: 가운데라 무사.'
            ],
            seq: [
              { s: '표식', cast: '헤미테오스 홀리', by: AG, mv: CLK(56), face: 180, mk: R8, mkc: PUR },
              { s: '산개', cast: '헤미테오스 홀리', by: AG, face: 180, mk: R8, mkc: PUR },
              { s: '가운데로', cast: '헤미테오스 글레어가', by: AG, mv: MID, face: 180, mk: [] },
              { s: '도넛', cast: '헤미테오스 글레어가', by: AG, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '너무 멀리 물러나면 바닥에서 떨어짐.', 2: '홀리가 터지기 전에 가운데로 모이면 겹쳐 맞음.' },
            kp: ['산개 → 가운데'] },

          { h: '생멸의 가지 = 초록 원 바깥 끝 → 바닥이 부서지고 발판 셋 + 다리 → 큰가지 앞 → 좌우', en: 'Immortal\'s Obol · Bough of Attis', cast: '생멸의 가지',
            d: [...VOID, { z: 'c', xy: C0, r: 75, k: 'lit', env: 1, gq: 2 }, ...BR(TRI, 3), ...DSK(), BOSS, ...MKS, ...PL3.map(p => ZC(p, 36, 1, 'safe', 2)), ZC(C0, 58, 1, 'warn', 1, { falloff: 1 }), ZC(C0, 58, 2, 'bad', 2, { falloff: 1 }), ...FRT(4, 'warn'), ...FRT(5), ...ARM(1, 6, 'warn'), ...ARW(1, 6, 7), ...ARM(1, 7)],
            cap: '생멸의 가지 = 가운데에서 멀수록 피해가 줄어드는 폭발 + 바닥이 부서짐 → 북서 · 북동 · 남쪽 초록 원(반지름 10m) 안에서 바깥 끝에 섬(밖에 있으면 쓰러짐) → 발판 셋이 남고 잠시 뒤 다리(폭 8m)로 이어짐 → 바로 큰가지 앞(북서 · 북동 발판 전체) → 화살표 반대쪽 발판으로 다리를 건넘 · 그림은 남쪽 발판 예시',
            start: MID,
            steps: [
              '[기술 전조] 생멸의 가지 시전 · 초록 원 셋(북서 · 북동 · 남쪽)만 남음: 한 곳(예시 남쪽)의 바깥 끝으로.',
              '[생멸의 가지] 가운데 폭발(멀수록 약함) + 바닥이 부서짐: 초록 원 안 바깥 끝이라 무사.',
              '[기술 대비] 발판 셋 사이에 다리 셋이 생김: 떨어지지 않게 발판 안에 머무름.',
              '[기술 전조] 두 팔을 보스 쪽으로 당김 · 북서 · 북동 발판이 위험: 모두 남쪽 발판에 그대로.',
              '[아티스의 큰가지] 앞쪽 원 둘이 북서 · 북동 발판을 덮음: 남쪽 발판이라 무사.',
              '[기술 전조] 서쪽 팔 앞에 화살표(예시): 화살표가 없는 북동 발판으로 다리를 건넘.',
              '[아티스의 큰가지] 북서 · 남쪽 발판을 쓸고 지나감: 북동 발판이라 무사.'
            ],
            seq: [
              { s: '초록 원', cast: '생멸의 가지', by: AG, mv: SARC, face: 180, mk: [] },
              { s: '부서짐', cast: '생멸의 가지', by: AG, face: 180, mk: [] },
              { s: '다리', mv: ALL8(SO), face: 180, mk: [] },
              { s: '팔 당김', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] },
              { s: '앞쪽', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] },
              { s: '화살표', mv: ALL8(NE), face: 180, mk: [] },
              { s: '쓸기', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '셋 가운데 어디든 괜찮지만 원 밖이면 바로 쓰러짐.', 5: '다리는 폭이 8m뿐. 옆으로 벗어나면 떨어짐.' },
            kp: ['초록 원 바깥 끝', '앞쪽 → 화살표 반대 발판'] }
        ] },

      { id: 'pd7n1', name: '발판 셋 · 생명의 열매', color: '#c89a2a',
        wake: '발판 셋(반지름 10m)이 폭 8m 다리로 이어진 바닥. 열매에서 나온 생물은 공격할 수 없음 → 어떤 생물인지 보고 자리만 옮김.',
        cards: [
          { h: '생명의 열매 ① 덜 자란 이오 셋 → 발판 전체(정전기 달) → 다리 위로', en: 'Forbidden Fruit · Static Moon', cast: '생명의 열매',
            d: [...DT(), ...MANY(FR, PL3, 6, FRC, 1, 1, { md: '눈' }), ...MANY(IO, PL3, 10, IOC, 2, 3), ...PL3.map(p => ZC(p, PR, 2, 'warn')), ...PL3.map(p => ZC(p, PR, 3))],
            cap: '발판마다 열매 하나 → 덜 자란 이오(소)가 나옴 → 정전기 달 = 이오 둘레 반지름 10m(발판 하나 전체) → 발판이 아니라 다리 위로 · 앞서 헤미테오스 에어로라가 오면 탱커 둘은 서로 다른 발판에서 맞음',
            start: ALL8(NE),
            steps: [
              '[생명의 열매] 발판마다 눈 달린 열매가 하나: 다리와 가까운 쪽에서 기다림.',
              '[덜 자란 이오] 발판마다 이오가 나옴 · 발판 전체가 위험: 다리 위로 나뉘어 올라감.',
              '[정전기 달] 이오 둘레 반지름 10m = 발판 전체: 다리 위라 무사.'
            ],
            seq: [
              { s: '열매', cast: '생명의 열매', by: AG, mv: S(PUT(['T1', 'D1', 'H1'], [P(20, 26), P(60, 26), P(100, 26)], NW), PUT(['D3', 'H2'], [P(340, 26), P(20, 26)], SO), PUT(['T2', 'D2', 'D4'], [P(180, 28), P(215, 28), P(250, 28)], NE)), face: 180, mk: [] },
              { s: '다리로', cast: '정전기 달', by: IO, mv: BR8, face: 180, mk: [] },
              { s: '발판 전체', cast: '정전기 달', by: IO, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '다리 한가운데 쪽에 있어야 양쪽 원에 안 닿음.' },
            kp: ['이오 = 다리 위'] },

          { h: '아티스의 칼날잎 → 두 갈래가 발판을 건너며 이어서 터짐 → 칼날이 지나지 않는 자리로', en: 'Blades of Attis', cast: '아티스의 칼날잎',
            d: [...DT(), ...EXW(P(270, 20, NW), 90, 1), ...EXW(P(210, 20, SO), 30, 1), ...EXA(P(270, 20, NW), 90, 0, 1, 2), ...EXA(P(210, 20, SO), 30, 0, 1, 2), ...EXA(P(270, 20, NW), 90, 2, 4, 3), ...EXA(P(210, 20, SO), 30, 2, 4, 3), ...EXA(P(270, 20, NW), 90, 5, 7, 4), ...EXA(P(210, 20, SO), 30, 5, 7, 4)],
            cap: '발판 두 곳에 화살표가 달린 원(반지름 7m)이 생김 → 화살표 방향으로 7m씩 이어서 여덟 번 터지며 맞은편 발판 끝까지 감 → 칼날이 지나지 않는 자리로 비켜섬 · 이미 터진 자리는 다시 안 터짐 · 시작 발판과 방향은 때마다 다름(그림은 북서 → 북동 · 남 → 북동 예시, 서쪽 다리가 안전)',
            start: BR8,
            steps: [
              '[아티스의 칼날잎] 북서 · 남쪽 발판에 화살표 달린 원(예시): 두 갈래가 지나지 않는 서쪽 다리로.',
              '[아티스의 칼날잎] 첫 원(반지름 7m)이 터지고 화살표 쪽으로 이어짐: 다리에 머무름.',
              '[아티스의 칼날잎] 칼날이 다리를 건너 북동 발판으로: 이미 지나간 자리는 안전.',
              '[아티스의 칼날잎] 맞은편 끝에서 끝남: 다음 열매를 보러 발판으로 나뉨.'
            ],
            seq: [
              { s: '화살표', cast: '아티스의 칼날잎', by: AG, mv: WBR, face: 180, mk: [] },
              { s: '첫 폭발', cast: '아티스의 칼날잎', by: AG, face: 180, mk: [] },
              { s: '건너감', cast: '아티스의 칼날잎', by: AG, face: 180, mk: [] },
              { s: '끝', cast: '아티스의 칼날잎', by: AG, mv: S(PUT(LP, [P(110, 26), P(200, 26), P(290, 26), P(20, 26)], NW), PUT(RP, [P(20, 26), P(110, 26), P(200, 26), P(290, 26)], SO)), face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '여러 번 맞으면 받는 피해가 쌓여 쓰러짐.' },
            kp: ['칼날 길 밖 자리', '터진 자리는 안전'] },

          { h: '생명의 열매 ② 덜 자란 스팀팔로스 괴조 셋 → 다리를 따라 돌진 → 발판 가장자리로', en: 'Forbidden Fruit · Stymphalian Strike', cast: '괴조 충돌',
            d: [...DT(), ...MANY(FR, BP, 6, FRC, 1, 1, { md: '비늘' }), ...MANY(BD, BP, 10, BDC, 2, 3), ...BP.map((p, i) => LINEF(p, BDIR[i], 2, 'warn')), ...BP.map((p, i) => LINEF(p, BDIR[i], 3))],
            cap: '비늘 달린 열매 셋 → 덜 자란 스팀팔로스 괴조(새)가 나와 부리가 보는 쪽으로 돌진(폭 8m = 다리 폭) → 다리와 발판 가운데 길이 모두 위험 → 발판의 옆 가장자리(두 돌진 길 사이)로 · 가장자리가 좁으니 떨어지지 않게',
            start: ALL8(NE),
            steps: [
              '[생명의 열매] 발판마다 비늘 달린 열매가 하나: 다리 위를 비우고 발판으로.',
              '[덜 자란 스팀팔로스 괴조] 부리가 다리 쪽을 봄: 돌진 길을 벗어나 발판 옆 가장자리로.',
              '[괴조 충돌] 다리와 발판 가운데를 지나가는 돌진(폭 8m): 옆 가장자리라 무사.'
            ],
            seq: [
              { s: '열매', cast: '생명의 열매', by: AG, mv: S(PUT(LP, [P(100, 22), P(205, 25), P(155, 25), P(20, 26)], NW), PUT(RP, [P(250, 22), P(335, 25), P(180, 26), P(125, 26)], NE)), face: 180, mk: [] },
              { s: '새 방향', cast: '괴조 충돌', by: BD, mv: N3, face: 180, mk: [] },
              { s: '돌진', cast: '괴조 충돌', by: BD, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '발판마다 안전한 가장자리가 두 군데. 너무 바깥으로 나가면 떨어짐.' },
            kp: ['괴조 = 발판 옆 가장자리'] },

          { h: '헤미테오스 글레어가 → 바닥이 넓어진 뒤 가운데로 → 칼날잎 셋 → 두 번 터진 뒤 시작 자리로', en: 'Hemitheos\'s Glare III · Blades of Attis', cast: '헤미테오스 글레어가',
            d: [...T3(), { z: 'c', xy: C0, r: 75, k: 'lit', sq: 2 }, BOSS, ...MKS, DN(C0, 18.75, 100, 1, 'warn', 2, { clip: 76 }), DN(C0, 18.75, 100, 3, 'bad', 3, { clip: 76 }), ...EXP.flatMap((p, i) => EXW(p, EXD[i], 4)), ...EXP.flatMap((p, i) => EXA(p, EXD[i], 0, 1, 5)), ...EXP.flatMap((p, i) => EXA(p, EXD[i], 2, 3, 6)), ...EXP.flatMap((p, i) => EXA(p, EXD[i], 4, 7, 7))],
            cap: '발판이 셋인 채로 글레어가(가운데만 안전)가 시작됨 → 화면 알림과 함께 넓은 바닥이 돌아온 뒤에 가운데로(먼저 가면 떨어짐) → 바로 칼날잎 셋이 세 방향에서 안쪽으로 → 시작 원 옆에서 기다렸다가 두 번 터지면 처음 터진 자리로 · 시작 방향은 예시',
            start: N3,
            steps: [
              '[기술 전조] 헤미테오스 글레어가 시전 · 아직 가운데에 바닥이 없음: 발판에서 가운데 가까운 쪽으로.',
              '[기술 대비] 넓은 바닥이 돌아옴: 이제 가운데로 모임.',
              '[헤미테오스 글레어가] 가운데 반지름 5m를 뺀 전체: 가운데라 무사.',
              '[아티스의 칼날잎] 서 · 북동 · 남동 끝에 화살표 달린 원 셋(예시): 원 바로 옆으로 나뉨.',
              '[아티스의 칼날잎] 첫째 · 둘째가 터짐: 옆에서 기다림.',
              '[아티스의 칼날잎] 셋째부터 안쪽으로 멀어짐: 처음 터진 자리로 들어감.',
              '[아티스의 칼날잎] 칼날이 바닥을 가로질러 끝남: 처음 자리라 무사.'
            ],
            seq: [
              { s: '아직', cast: '헤미테오스 글레어가', by: AG, mv: S(PUT(LP, [P(110, 26), P(150, 26), P(70, 26), P(120, 10)], NW), PUT(RP, [P(250, 26), P(210, 26), P(290, 26), P(240, 10)], NE)), face: 180, mk: [] },
              { s: '바닥 복귀', cast: '헤미테오스 글레어가', by: AG, mv: MID, face: 180, mk: [] },
              { s: '도넛', cast: '헤미테오스 글레어가', by: AG, face: 180, mk: [] },
              { s: '칼날 셋', cast: '아티스의 칼날잎', by: AG, mv: EXSIDE, face: 180, mk: [] },
              { s: '두 번', cast: '아티스의 칼날잎', by: AG, face: 180, mk: [] },
              { s: '들어감', cast: '아티스의 칼날잎', by: AG, mv: EXIN, face: 180, mk: [] },
              { s: '끝', cast: '아티스의 칼날잎', by: AG, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '바닥이 돌아오기 전에 가운데로 뛰면 떨어져 쓰러짐.', 5: '가운데에 남아 있으면 세 갈래가 한꺼번에 모여듦.' },
            kp: ['바닥이 돌아온 뒤 가운데', '칼날잎 = 처음 자리로'] }
        ] },

      { id: 'pd7n2', name: '반복 · 겹치기', color: '#8a5ad8',
        wake: '앞에서 본 기술이 둘씩 겹쳐서 옴. 한 바퀴가 끝나면 처음부터 다시 반복.',
        cards: [
          { h: '덜 자란 이오 셋 + 헤미테오스 홀리 → 이오 원 사이에서 산개', en: 'Forbidden Fruit · Static Moon · Hemitheos\'s Holy', cast: '헤미테오스 홀리',
            d: [...D0(), ...MANY(FR, PL3, 6, FRC, 1, 1, { md: '눈' }), ...MANY(IO, PL3, 10, IOC, 2, 3), ...PL3.map(p => ZC(p, PR, 2, 'warn')), ...PL3.map(p => ZC(p, PR, 3)), ...R8.map(r => ON(r, IOSP[r], 22.5, 3, 'bad', 3, { c: PUR }))],
            cap: '넓은 바닥에 이오 셋(북서 · 북동 · 남) + 모두에게 헤미테오스 홀리(반지름 6m)가 거의 같이 터짐 → 이오 원(반지름 10m) 사이의 세 갈래 길에 나뉘어 서로 떨어짐 · 바로 뒤 생멸의 가지로 바닥이 다시 부서짐',
            start: EXIN,
            steps: [
              '[생명의 열매] 북서 · 북동 · 남쪽에 눈 달린 열매: 이오가 나올 자리를 확인.',
              '[덜 자란 이오] 이오 셋 + 모두에게 홀리 표식: 이오 원 사이 북 · 남서 · 남동 길로 산개.',
              '[정전기 달] 이오 원(반지름 10m)과 홀리 원(반지름 6m)이 거의 같이 터짐: 겹치지 않아 한 번씩만 맞음.'
            ],
            seq: [
              { s: '열매', cast: '생명의 열매', by: AG, mv: CLK(24), face: 180, mk: [] },
              { s: '사이로', cast: '헤미테오스 홀리', by: AG, mv: IOSP, face: 180, mk: R8, mkc: PUR },
              { s: '같이', cast: '정전기 달', by: IO, face: 180, mk: R8, mkc: PUR }
            ],
            roles: [['북 끝', ''], ['북 안쪽', ''], ['남서 가운데', ''], ['남동 가운데', ''], ['남서 안쪽', ''], ['남동 안쪽', ''], ['남서 끝', ''], ['남동 끝', '']],
            sw: { 1: '자리는 예시. 이오 원 밖에서 옆 사람과 6m 넘게 떨어지면 됨.' },
            kp: ['이오 원 사이에서 산개'] },

          { h: '발판 셋: 덜 자란 스팀팔로스 괴조 둘 + 큰가지 뒤 → 북쪽 발판의 북쪽 끝', en: 'Forbidden Fruit · Bough of Attis', cast: '아티스의 큰가지',
            d: [...DT(), ...MANY(FR, [P(270, 27, NW), P(90, 27, NE)], 6, FRC, 1, 1, { md: '비늘' }), ...MANY(BD, [P(270, 27, NW), P(90, 27, NE)], 10, BDC, 2, 3), LINEF(P(270, 27, NW), 90, 2, 'warn'), LINEF(P(90, 27, NE), 270, 2, 'warn'), ...BCK(2, 'warn'), LINEF(P(270, 27, NW), 90, 3), LINEF(P(90, 27, NE), 270, 3), ...BCK(3)],
            cap: '생멸의 가지로 다시 발판 셋이 된 뒤 · 북서 · 북동 발판의 괴조 둘이 마주 보고 북쪽 다리로 돌진 + 팔을 앞으로 뻗은 큰가지(남쪽 반지름 25m · 북쪽 발판 아래쪽까지 닿음) → 북서 · 북동 발판의 북쪽 끝으로 나뉨',
            start: SARC, walkIn: false, // 넓은 바닥 → 생멸의 가지로 부서진 뒤(남쪽 초록 원)에서 시작
            steps: [
              '[생명의 열매] 북서 · 북동 발판에 비늘 달린 열매: 남쪽을 버리고 북쪽 두 발판으로.',
              '[덜 자란 스팀팔로스 괴조] 둘이 북쪽 다리를 마주 봄 + 보스가 팔을 앞으로 뻗음: 북쪽 발판의 북쪽 끝으로.',
              '[아티스의 큰가지] 남쪽 큰 원(반지름 25m)과 괴조 충돌이 같이 옴: 북쪽 끝이라 무사.'
            ],
            seq: [
              { s: '북쪽으로', cast: '생명의 열매', by: AG, mv: S(PUT(LP, [P(100, 22), P(205, 25), P(155, 25), P(330, 26)], NW), PUT(RP, [P(260, 22), P(155, 25), P(205, 25), P(30, 26)], NE)), face: 180, mk: [] },
              { s: '북쪽 끝', cast: '괴조 충돌', by: BD, mv: S(PUT(LP, [[8, -30], [-7, -30], [22, -23], [-21, -23]], NW), PUT(RP, [[-8, -30], [7, -30], [-22, -23], [21, -23]], NE)), face: 180, mk: [] },
              { s: '같이', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '남쪽 원이 커서 북쪽 발판의 가운데 아래까지 닿음.' },
            kp: ['북쪽 발판의 북쪽 끝'] },

          { h: '생명의 열매 + 아티스의 빛방울 → 정전기 달을 피하고 바로 폭발 자리 넷 밟기', en: 'Shadow of Attis · Burst · Big Burst', cast: '폭발',
            d: [...DT(), ...MANY(FR, PL3, 6, FRC, 1, 1, { md: '눈' }), ...TOWN.map(p => ZC(p, 18.75, 1, 'safe', 4)), ...MANY(IO, PL3, 10, IOC, 2, 3), ...PL3.map(p => ZC(p, PR, 2, 'warn')), ...PL3.map(p => ZC(p, PR, 3)), ...TOWN.map(p => ZC(p, 18.75, 5, 'buf', 5, { c: ORA }))],
            cap: '아티스의 빛방울 = 폭발 자리 넷(반지름 5m): 북서 하나 · 북동 하나 · 남쪽 둘 → 자리마다 한 사람 이상 밟으면 약한 피해 · 비우면 대폭발 = 전체에 아주 큰 피해 → 먼저 이오의 발판 전체 공격을 다리에서 피하고 바로 자리로 · 괴조가 나오면 옆 가장자리에서 피하고 밟음',
            start: S(PUT(LP, [[8, -30], [-7, -30], [22, -23], [-21, -23]], NW), PUT(RP, [[-8, -30], [7, -30], [-22, -23], [21, -23]], NE)),
            steps: [
              '[아티스의 빛방울] 폭발 자리 넷(북서 · 북동 · 남쪽 둘)이 생김 · 열매도 셋: 자기가 밟을 자리를 정함.',
              '[덜 자란 이오] 발판 전체가 위험: 밟을 자리와 가까운 다리 위로.',
              '[정전기 달] 발판 전체가 터짐: 다리 위에서 기다림.',
              '[기술 대비] 터지자마자 폭발 자리로: 자리마다 둘씩(한 사람 이상).',
              '[폭발] 자리 넷을 모두 밟음: 약한 피해로 끝남.'
            ],
            seq: [
              { s: '자리 넷', cast: '아티스의 빛방울', by: AG, face: 180, mv: S(PUT(['T1', 'D1'], [P(100, 24), P(140, 24)], NW), PUT(['T2', 'D2'], [P(260, 24), P(220, 24)], NE), PUT(['H1', 'D3'], [P(330, 24), P(290, 24)], SO), PUT(['H2', 'D4'], [P(30, 24), P(70, 24)], SO)), mk: [] },
              { s: '다리로', cast: '정전기 달', by: IO, mv: S(PUT(['T1', 'D1'], OB('N', [[-8, 0], [6, 0]])), PUT(['H1', 'D3'], OB('W', [[8, 0], [-6, 0]])), PUT(['T2', 'D2'], OB('E', [[-10, 6], [-6, -7]])), PUT(['H2', 'D4'], OB('E', [[8, 6], [8, -8]]))), face: 180, mk: [] },
              { s: '발판 전체', cast: '정전기 달', by: IO, face: 180, mk: [] },
              { s: '자리로', mv: TOWR, face: 180, mk: [] },
              { s: '밟음', cast: '폭발', by: AG, face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['북서 자리', ''], ['북동 자리', ''], ['남서쪽 자리', ''], ['남동쪽 자리', ''], ['북서 자리', ''], ['북동 자리', ''], ['남서쪽 자리', ''], ['남동쪽 자리', '']],
            sw: { 4: '빈 자리 하나에 전체가 크게 아프고, 둘이 비면 거의 전멸.' },
            kp: ['피하고 → 바로 밟기', '빈 자리 없게'] },

          { h: '생명의 광망 셋 → 이오 하나 + 괴조 둘 + 헤미테오스 에어로쟈 넉백', en: 'Hemitheos\'s Aero IV · Forbidden Fruit', cast: '헤미테오스 에어로쟈',
            d: [...DT(), { b: FR, xy: SO, r: 6, c: FRC, md: '눈', sq: 1, gq: 1, out: 'fade' }, ...MANY(FR, [P(180, 27, NW), P(0, 27, NE)], 6, FRC, 1, 1, { md: '비늘' }, 1), { b: IO, xy: SO, r: 10, c: IOC, sq: 2, gq: 4, out: 'fade' }, ...MANY(BD, [P(270, 27, NW), P(30, 27, NE)], 10, BDC, 2, 4), ZC(NW, 8, 2, 'warn', 2), ZC(SO, PR, 3, 'warn'), LINEF(P(270, 27, NW), 90, 3, 'warn'), LINEF(P(30, 27, NE), 210, 3, 'warn'), ZC(SO, PR, 4), LINEF(P(270, 27, NW), 90, 4), LINEF(P(30, 27, NE), 210, 4)],
            cap: '생명의 광망이 세 번 이어진 뒤 · 이오가 없는 발판 하나(그림은 북서)에서 넉백(약 25m) → 넉백 저항을 쓰고 그 자리에 남거나, 가운데 바로 옆에서 다리 쪽으로 밀려 다른 괴조 발판으로 → 바로 괴조 돌진 길을 피해 옆 가장자리로 · 생물 자리는 예시',
            start: TOWR,
            steps: [
              '[생명의 열매] 남쪽 = 눈 열매 · 북서 · 북동 = 비늘 열매(예시): 남쪽을 버리고 넉백이 생길 북서 발판으로.',
              '[기술 전조] 북서 발판 가운데에서 헤미테오스 에어로쟈: 넷(예시 T1 T2 D1 D2)은 넉백 저항 · 넷은 다리 쪽에 나란히.',
              '[헤미테오스 에어로쟈] 넉백(약 25m): 다리를 따라 북동 발판으로 밀림 · 저항을 쓴 사람은 그대로.',
              '[괴조 충돌] 괴조 돌진과 남쪽 정전기 달이 같이 옴: 돌진 길을 비켜 발판 옆 가장자리로.'
            ],
            seq: [
              { s: '열매', cast: '생명의 열매', by: AG, mv: ALL8(NW), face: 180, tint: FLASH, mk: [] },
              { s: '넉백 준비', cast: '헤미테오스 에어로쟈', by: AG, mv: KB0, face: 180, mk: [] },
              { s: '밀림', cast: '헤미테오스 에어로쟈', by: AG, kb: { from: NW, d: 88, arrow: true, resist: ['T1', 'T2', 'D1', 'D2'] }, face: 180, mk: [] },
              { s: '돌진', cast: '괴조 충돌', by: BD, mv: S(NWE, KB2), face: 180, mk: [] }
            ],
            roles: [['넉백 저항', '발판 옆 가장자리'], ['넉백 저항', '발판 옆 가장자리'], ['다리 쪽으로 밀림', '북동 가장자리'], ['다리 쪽으로 밀림', '북동 가장자리'], ['넉백 저항', '발판 옆 가장자리'], ['넉백 저항', '발판 옆 가장자리'], ['다리 쪽으로 밀림', '북동 가장자리'], ['다리 쪽으로 밀림', '북동 가장자리']],
            sw: { 1: '다리와 어긋난 쪽으로 밀리면 바닥 밖으로 떨어짐.', 3: '밀린 뒤에 바로 한 걸음 더 옮겨야 함.' },
            kp: ['넉백 저항이 가장 쉬움', '다리 방향으로 밀리기'] },

          { h: '아티스의 칼날잎 두 갈래 + 헤미테오스 홀리 → 칼날이 지나간 발판에서 산개', en: 'Blades of Attis · Hemitheos\'s Holy', cast: '헤미테오스 홀리',
            d: [...DT(), ...EXW(P(270, 20, NW), 90, 1), ...EXW(P(210, 20, SO), 30, 1), ...EXA(P(270, 20, NW), 90, 0, 2, 2), ...EXA(P(210, 20, SO), 30, 0, 2, 2), ...EXA(P(270, 20, NW), 90, 4, 7, 3), ...EXA(P(210, 20, SO), 30, 4, 7, 3), ...R8.map(r => ON(r, HX[r], 22.5, 4, 'bad', 4, { c: PUR }))],
            cap: '앞에서 본 칼날잎 두 갈래에 산개(헤미테오스 홀리, 반지름 6m)가 이어짐 → 칼날이 지나지 않는 다리에서 기다렸다가, 칼날이 지나간 발판으로 넷씩 나뉘어 서로 떨어짐 · 뒤에는 생명의 광망 → 에어로라 → 글레어가(바닥 복귀)로 이어지고 처음부터 반복',
            start: S(NWE, KB2),
            steps: [
              '[아티스의 칼날잎] 북서 · 남쪽 발판에서 두 갈래가 시작(예시): 칼날이 지나지 않는 서쪽 다리로.',
              '[아티스의 칼날잎] 시작한 발판이 먼저 터짐: 다리에 머무름.',
              '[헤미테오스 홀리] 칼날이 북동쪽으로 멀어짐 + 모두에게 표식: 이미 지나간 북서 · 남쪽 발판으로 넷씩 산개.',
              '[헤미테오스 홀리] 저마다 원(반지름 6m)이 터짐: 겹치지 않아 한 번씩만 맞음.'
            ],
            seq: [
              { s: '화살표', cast: '아티스의 칼날잎', by: AG, mv: WBR, face: 180, mk: [] },
              { s: '첫 폭발', cast: '아티스의 칼날잎', by: AG, face: 180, mk: [] },
              { s: '산개', cast: '헤미테오스 홀리', by: AG, mv: HX, face: 180, mk: R8, mkc: PUR },
              { s: '터짐', cast: '헤미테오스 홀리', by: AG, face: 180, mk: R8, mkc: PUR }
            ],
            roles: [['북서 발판', ''], ['남쪽 발판', ''], ['북서 발판', ''], ['남쪽 발판', ''], ['북서 발판', ''], ['남쪽 발판', ''], ['북서 발판', ''], ['남쪽 발판', '']],
            sw: { 2: '한 발판에 넷까지. 가장자리에 넓게 서면 겹치지 않음.' },
            kp: ['지나간 발판에서 산개'] }
        ] }
    ])),
    GL: [
      ['아티스의 큰가지', '어디로?', '팔 당김 = 남쪽 → 화살표 반대쪽 · 팔 뻗음 = 북쪽.'],
      ['생멸의 가지', '어디로?', '초록 원 셋 가운데 하나의 바깥 끝.'],
      ['덜 자란 이오', '어디로?', '다리 위(발판 전체가 터짐).'],
      ['덜 자란 스팀팔로스 괴조', '어디로?', '부리가 보는 길을 벗어난 발판 옆 가장자리.'],
      ['헤미테오스 글레어가', '언제?', '넓은 바닥이 돌아온 뒤에 가운데로.'],
      ['폭발 자리 넷', '몇 명?', '자리마다 한 사람 이상(그림은 둘씩).']
    ],
    EV: [
      ['pd7n0', 120, '헤미테오스 에어로라', 'tb', 'T1', 0, 4],
      ['pd7n0', 129, '생명의 광망', 'aoe', null, 0, 2],
      ['pd7n2', 476, '헤미테오스 에어로라', 'tb', 'T1', null, 0],
      ['pd7n2', 530, '생명의 광망', 'aoe', null, null, 0],
      ['pd7n2', 540, '생명의 광망', 'aoe', null, null, 0],
      ['pd7n2', 549, '생명의 광망', 'aoe', null, null, 0],
      ['pd7n2', 608, '생명의 광망', 'aoe', null, null, 0],
      ['pd7n2', 617, '헤미테오스 에어로라', 'tb', 'T1', null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '연옥편 3층 새로 씀(효월 레이드 · 최소 아이템 레벨 585). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 876 마의 전당 판데모니움: 연옥편 3 · 아그디스티스(BNpcName 11374) · 생명의 열매(11375~11377) · 덜 자란 이오(11378) · 덜 자란 스팀팔로스 괴조(11379) · 생멸의 가지(77F5 · 77F6 원 20m) · 헤미테오스 글레어가(77F7 · 77F8 · 79FA 도넛 5~30m) · 아티스의 큰가지(77F9~77FF 원 19m · 네모 50m × 25m · 원 25m) · 생명의 열매(7800 · 7801) · 정전기 달(7802 원 10m) · 괴조 충돌(7803 직선 폭 8m) · 아티스의 칼날잎(7804~7806 원 7m) · 헤미테오스 홀리(7807 · 7808 원 6m) · 헤미테오스 에어로라(7809 · 780A 원 8m) · 생명의 광망(780B) · 아티스의 빛방울(783C) · 폭발(783D 원 5m) · 대폭발(783E) · 헤미테오스 에어로쟈(7840 · 7841 넉백).'
      + ' 자료: 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p7n) · 공개 모듈(BossmodReborn P7NAgdistis 발판 · 다리 · 장판 크기 · 넉백 24~26m) · 일본 공략(기술 화면).'
      + ' 확인 못 함: 칼날잎이 시작하는 발판과 방향(때마다 다름 · 그림은 예시) · 넓은 바닥 칼날잎 셋의 정확한 각도(그림은 서 · 북동 · 남동에서 가운데로) · 큰가지 뒤와 함께 나오는 열매(글로는 괴조 둘 · 공개 타임라인에는 이오도 적혀 있음) · 에어로쟈 때 괴조가 보는 방향과 넉백 발판(예시) · 추천 징 자리(예시) · 바닥이 바뀔 때 화면 알림의 정확한 한글 문구.'
      + ' 엔진 바람: 발판(plat)이 사라지는 장면(gq) · 보스 팔을 당기고 뻗는 모습.'
  });

  /* =========================== 영웅 =========================== */
  // 넷씩 모임 · 산개 자리(발판 중심 기준)
  const G4 = (roles, pts, o) => PUT(roles, pts, o);
  const EGG = (kind, pts, sq, gq, off = 0) => MANY(FR, pts, 6, FRC, sq, gq || sq, { md: kind }, off);
  const RIM3 = { A: P(15, 58), B: P(110, 60), C: P(205, 60) }, RIMD = { A: 180, B: 225, C: 80 };
  const EX3 = (from, to, sq, k, gq) => ['A', 'B', 'C'].flatMap(x => EXA(RIM3[x], RIMD[x], from, to, sq, k, gq));
  const GRNC = sq => PL3.map(p => ZC(p, 36, sq, 'safe', sq + 1));
  // 열매 1: 북동 발판의 안쪽(북) · 바깥쪽(남동)
  const F1L = [P(331, 24), P(314, 34), P(330, 35), P(347, 34)], F1R = [P(133, 26.5), P(122, 34), P(134, 34), P(145, 34.5)];
  const SHR = (r, xy, sq, gq, c = GRN) => ON(r, xy, 22.5, sq, 'buf', gq || sq, { c });
  // 마법각인
  const W1 = S(PUT(['T1', 'T2', 'H1', 'H2'], [[-34, -7.5], [34, -7.5], [-23, 26], [23, 26]], SO), PUT(['D1', 'D2', 'D3', 'D4'], [[-6, -29], [6, -29], [-6, -17], [6, -17]], SO));
  const W2 = S(PUT(['D1', 'D2', 'D3', 'D4'], [[-19, -28], [20, -27], [-55, 0], [33, 9]], NE), PUT(['T1', 'T2', 'H1', 'H2'], [[-19, 12], [-7, 15], [-16, 26], [-4, 28]], NE));
  const WON = (rs, pos, sq, gq) => rs.map(r => ON(r, pos[r], 26.25, sq, 'bad', gq || sq, { c: WND }));
  // 열매 2
  const F2K = S(PUT(['T1', 'D1', 'D3'], [P(330, 13), P(330, 25), P(330, 37)], SO), PUT(['T2', 'D2', 'D4'], [P(30, 13), P(30, 25), P(30, 37)], SO), PUT(['H1', 'H2'], [[-33, 0], [33, 0]], SO));
  const F2S = S(PUT(['T1', 'D1', 'D3'], [[30.3, 17.6], [11, -30], [-18, 29]], NW), PUT(['T2', 'D2', 'D4'], [[-30.3, 17.6], [-11, -30], [18, 29]], NE), PUT(['H1', 'H2'], [[-33, 0], [33, 0]], SO));
  const F2B = [P(330, 36, NW), P(90, 36, NE), P(210, 36, SO)], F2D = [150, 270, 30];
  const F3A = S(PUT(LP, [P(140, 26), P(110, 28), P(170, 28), P(140, 15)], NW), PUT(RP, [P(220, 26), P(250, 28), P(190, 28), P(220, 15)], NE));
  const F3B = S(PUT(LP, OB('W', [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]])), PUT(RP, OB('E', [[-6.5, 6.5], [6.5, 6.5], [-6.5, -6.5], [6.5, -6.5]])));

  const ARC4 = (rs, a0, d) => Object.fromEntries(rs.map((r, i) => [r, P(a0 + i * 26, d)]));
  // 열매 4: 이오(남) 줄 넷 · 미노 줄 둘(맞은편 끝) · 줄 없는 둘
  const F4T0 = { T1: P(120, 26, NW), H2: P(240, 26, NE), H1: [-7, 19], T2: [7, 19], D3: [-10, 36], D4: [10, 36], D1: [-23, 46], D2: [23, 46] };
  const F4T = S(PUT(['T1'], [[27, -18]], NE), PUT(['H2'], [[-27, -18]], NW), { H1: [-3.5, -17], T2: [3.5, -17] }, PUT(['D3', 'D1', 'D2', 'D4'], [[-31, -3], [-15, 28], [15, 28], [31, -3]], SO));
  // 넓은 바닥 칼날잎(북 · 남동 · 남서) + 가운데 넉백
  const RV = [0, 140, 220], RVK = S(ARC4(LP, 250, 12), ARC4(RP, 32, 12));
  const RVS = S(PUT(LP, [P(278, 66), P(288, 57), P(298, 66), P(289, 71)]), PUT(RP, [P(82, 66), P(72, 57), P(62, 66), P(71, 71)]));
  const RVE = S(PUT(LP, [P(228, 66), P(218, 56), P(214, 69), P(234, 53)]), PUT(RP, [P(132, 66), P(142, 56), P(146, 69), P(126, 53)]));
  // 열매 5: 괴조 넷(바깥) · 줄 = 시계 방향 바깥 벽 · 폭발 자리 = 안쪽
  const F5A = [30, 120, 210, 300], F5B = F5A.map(a => P(a, 86)), F5T = [45, 135, 225, 315].map(a => P(a, 56));
  const F5P = S(PUT(DPS, F5A.map(a => P(a + 25, 72.5))), PUT(['T2', 'H2', 'H1', 'T1'], [45, 135, 225, 315].map(a => P(a, 42))));
  // 연옥의 마법각인: 바깥 위 쉐어 + 산개 넷(북 · 가운데 · 바깥 아래 · 남)
  const PGP = (sp, st, c, sx) => S(PUT(sp, [[1.8 * sx, -34], [3 * sx, 1], [-29.4 * sx, 17], [2 * sx, 34]], c), PUT(st, [[-31.6 * sx, -13.8], [-26.8 * sx, -21.7], [-22.8 * sx, -10.2], [-19.2 * sx, -16.1]], c));
  const PGA = PGP(['D1', 'D2', 'D3', 'D4'], SUP, NW, 1), PGB = PGP(SUP, DPS, NE, -1), PGC = PGP(SUP, DPS, NW, 1), PGD = PGP(['D1', 'D2', 'D3', 'D4'], SUP, NE, -1);
  const G7 = [P(292, 22, NW), P(180, 4, NW), OB('W', [[-30, 4]])[0], OB('W', [[-14, 0]])[0]];
  // 맹렬한 생명의 번성: 북서 = 줄 없는 미노 둘 · 북동 · 남 = 줄 미노 둘씩 · 괴조 둘(북동 바깥 → 서 · 남 바깥 → 북서)
  const at = (o, p) => [r1(o[0] + p[0]), r1(o[1] + p[1])];
  const FMN = [at(NW, [10, -10]), at(NW, [-10, 10]), at(NE, [-10, -12]), at(NE, [13, 8]), at(SO, [-13, 2]), at(SO, [14, -3])], FMB = [P(90, 45, NE), P(150, 45, SO)];
  const FM1 = S(PUT(DPS, [[-17, -27], [-28, -19], [-33, -7], [-21, -8]], NW), PUT(['T1', 'T2'], [[-25, -24], [29, 19]], NE), PUT(['H1', 'H2'], [[-34, 4], [34, 3]], SO));
  const FM2 = PUT(['D1', 'D2', 'D3', 'D4'], [[10.7, -31], [21.6, -25], [-8.5, 32], [-17, 26]], NW);
  const FMT = [['H2', 2, FM1.H2], ['H1', 3, FM1.H1], ['T2', 4, FM1.T2], ['T1', 5, FM1.T1]];
  // 흉포한 생명의 번성: 이오 = 남(줄 없음) · 동쪽 다리 · 북쪽 다리(줄 넷씩) · 괴조 = 북서 · 북동
  const DEI = [SO, OB('E', [[0, 0]])[0], OB('N', [[0, 0]])[0]], DEP = S(PUT(['H1', 'D3', 'D1'], [[18, 27], [26, -23], [-17, -30]], NE), PUT(['H2', 'D2', 'D4'], [[-24, 20], [18, -29], [-26, -22]], NW), { T1: [-23, 21], T2: [-31, 12] });
  const DEE = ['H1', 'H2', 'T1', 'T2'];
  // 난폭한 생명의 번성: 이오 = 북동 · 미노 = 북쪽 다리 · 서쪽 다리 · 괴조 = 북서 · 남 (모두 줄)
  const WRM = [OB('N', [[0, 0]])[0], OB('W', [[0, 0]])[0]], WRP = S({ T1: at(NW, [-34, 0]), H1: at(NW, [14, -30]), H2: at(SO, [-34, -1]), T2: at(SO, [13, 31]) }, PUT(['D2', 'D4', 'D3', 'D1'], [[-10, -30], [23, -22], [30, 16], [10, 32]], NE));
  const HOL = S(PUT(['T1', 'D1', 'H1', 'D3'], [[-14, -1], [-14, 12], [-26, 5], [-26, 18]], SO), PUT(['T2', 'D2', 'H2', 'D4'], [[14, -1], [14, 12], [26, 5], [26, 18]], SO));

  H.add({
    key: 'pdns7', raid: '마의 전당 판데모니움: 연옥편(영웅) 3', en: ['abyssos: the seventh circle (savage)', 'p7s'], names: ['마의 전당 판데모니움: 연옥편(영웅) 3', '연옥편 영웅 3층', '영웅 연옥편 3층'], lv: 90,
    BC: { [AG]: AGC, [FR]: FRC, [IO]: IOC, [BD]: BDC, [MN]: MNC },
    ov: { title: '한눈에 보는 연옥편 영웅 3층', one: '아그디스티스 하나. 열매 무늬로 이오 · 괴조 · 미노타우로스를 미리 알아보고, 줄이 붙었는지에 따라 정한 자리로 나뉘는 레이드',
      lines: ['**생명의 열매** = 눈 이오 · 비늘 괴조 · 이빨 미노타우로스 → 줄이 있으면 그 사람을 노림', '**마법각인** = 바람은 산개(7m) · 성스러운은 넷이 쉐어(6m) · Ⅰ 먼저 Ⅱ 나중', '**연옥의 마법각인** = 북서 ↔ 북동 발판을 번갈아 오가며 네 번 · 2번 · 4번 뒤 전체', '**번성 셋** = 맹렬(미노 여섯) → 흉포(이오 셋) → 난폭(모두 줄)'],
      wipe: '발판 · 다리에서 떨어짐 · 받는 피해 증가가 붙은 채 두 번 맞음 · 미노 줄을 덜 늘임 · 빛방울 자리를 비움 · 생명의 극광 시전 끝(격노)',
      text: '아그디스티스 하나(열매에서 나온 생물은 공격할 수 없음). 생명의 광망 · 산개 / 집합 에어로라 · 칼날잎 + 생멸의 가지 → 열매 1(괴조 둘 + 이오 + 쉐어) → 마법각인 + 큰가지 → 열매 2(괴조 셋 + 넉백 + 산개) → 열매 3(이오 셋 + 쉐어) → 열매 4(이오 줄 + 미노 셋) → 넓은 바닥: 넉백 + 칼날잎 + 쉐어 → 열매 5(괴조 줄 + 폭발 넷) → 연옥의 마법각인 → 열매 7(추적 원) → 맹렬 · 흉포 · 난폭한 생명의 번성 → 광망 · 큰가지 → 생명의 극광(격노).',
      flow: [['기본', '에어로라 · 칼날잎', '생멸의 가지', '#7d8aa0'], ['열매 1~3', '마법각인 · 뿌리', '괴조 셋 넉백', FRC], ['열매 4 · 5', '이오 줄 · 미노', '괴조 줄 + 폭발 넷', MNC], ['연옥의 마법각인', '두 발판 왕복 네 번', '추적 원', PUR], ['번성 셋', '맹렬 · 흉포 · 난폭', '격노', '#c8402a']] },
    PH: CUT(LINK([
      { id: 'pd7s0', name: '준비 · 기본 기술 · 생멸의 가지', color: '#7d8aa0',
        wake: '일반과 같은 바닥. 여덟 방향 산개 자리와 넷씩 두 조(T1 H1 D1 D3 / T2 H2 D2 D4)를 미리 정함. 평타는 탱커 둘을 함께 때림.',
        cards: [
          { h: '준비 · 추천 징 · 생명의 광망 = 전체 + 출혈 · 산개 에어로라 / 집합 에어로라 = 탱커 둘', en: 'Waymarks · Spark of Life · Dispersed Aero II · Condensed Aero II', cast: '산개 에어로라',
            d: [...D0(), ON('T1', TB.T1, 30, 4, 'bad', 4, { c: TBC }), ON('T2', TB.T2, 30, 4, 'bad', 4, { c: TBC }), ON('T1', [-7, -44], 22.5, 5, 'buf', 5, { c: TBC })],
            cap: '추천 징(예시): A 북서 · B 북동 · C 남쪽 = 발판 셋이 남는 자리 · 조(예시): 1조 T1 H1 D1 D3 = 서쪽 · 2조 T2 H2 D2 D4 = 동쪽 · 생명의 광망 = 전체 + 출혈 · 산개 에어로라 = 탱커 둘 저마다 원(반지름 8m) → 멀리 떨어짐 · 집합 에어로라 = 탱커 둘이 쉐어(반지름 6m) · 어느 쪽이 올지는 때마다 다르니 시전 이름을 봄 · 둘 다 바람 지속 피해가 남음',
            start: HOME,
            steps: [
              '[추천 징] A 북서 · B 북동 · C 남쪽 = 발판이 남는 자리(예시) · 1조는 서쪽 · 2조는 동쪽: 모두 보스 앞쪽으로.',
              '[생명의 광망] 피할 수 없는 전체 피해 + 출혈: 경감을 겹치고 지속 치유.',
              '[기술 전조] 산개 에어로라 / 집합 에어로라 가운데 하나: 시전 이름을 보고 탱커가 벌어질지 모일지 정함.',
              '[산개 에어로라] 탱커 둘에게 원(반지름 8m): 북서 · 북동으로 떨어져 저마다 맞음.',
              '[집합 에어로라] 다른 때는 쉐어(반지름 6m): 탱커 둘이 모여 나눠 맞고 나머지는 남쪽.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(AG), face: 180 },
              { s: '전체', cast: '생명의 광망', by: AG, face: 180, tint: FLASH, mk: [] },
              { s: '이름 확인', mv: TB, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '산개', cast: '산개 에어로라', by: AG, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '집합', cast: '집합 에어로라', by: AG, mv: { T1: [-7, -44], T2: [7, -44] }, face: 180, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['산개 = 북서 · 집합 = 가운데', ''], ['산개 = 북동 · 집합 = 가운데', ''], ['광역 치유', '탱커 지속 치유'], ['광역 치유', '탱커 지속 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '산개인데 모이면 두 번 맞고, 집합인데 벌어지면 혼자 맞음.' },
            kp: ['산개 = 떨어지기', '집합 = 둘이 쉐어'] },

          { h: '아티스의 칼날잎(세 방향) + 생멸의 가지 → 칼날 사이가 가장 넓은 쪽 발판의 바깥 끝', en: 'Blades of Attis · Immortal\'s Obol', cast: '생멸의 가지',
            d: [...VOID, { z: 'c', xy: C0, r: 75, k: 'lit', env: 1, gq: 3 }, ...BR(TRI, 5), ...DSK(), BOSS, ...MKS, ...['A', 'B', 'C'].flatMap(x => EXW(RIM3[x], RIMD[x], 1, 3)), ...GRNC(2), ZC(C0, 58, 2, 'warn', 2, { falloff: 1 }), ZC(C0, 58, 3, 'bad', 3, { falloff: 1 }), ...EX3(0, 2, 4), ...EX3(3, 7, 5)],
            cap: '세 방향에서 화살표 달린 원(반지름 7m)이 생기고 약 7초 뒤부터 2초마다 7m씩 여덟 번 나아감 · 그 사이 생멸의 가지로 바닥이 부서짐 → 칼날과 칼날 사이가 가장 넓은 쪽의 발판(그림은 북서 예시)으로 가서 초록 원 바깥 끝에서 폭발을 받고, 그대로 있으면 칼날이 지나감 · 칼날이 발판에 걸치면 처음 터진 자리로 비켜섬',
            start: S(HOME, {}),
            steps: [
              '[아티스의 칼날잎] 세 방향에 화살표 달린 원(예시 북 · 동 · 남): 사이가 가장 넓은 북서쪽으로.',
              '[생멸의 가지] 초록 원 셋만 남음: 북서 발판의 바깥 끝으로.',
              '[생멸의 가지] 가운데 폭발(멀수록 약함) + 바닥이 부서짐: 바깥 끝이라 무사.',
              '[아티스의 칼날잎] 세 칼날이 화살표 쪽으로 이어서 터짐: 북서 발판은 지나가지 않음.',
              '[아티스의 칼날잎] 끝까지 나아가고 다리 셋이 생김: 다음 열매를 보러 북쪽 다리 앞으로.'
            ],
            seq: [
              { s: '화살표', cast: '아티스의 칼날잎', by: AG, mv: PUT(['T1', 'T2', 'D2', 'H2', 'D4', 'D3', 'H1', 'D1'], [[-8, -14], [8, -14], [16, -3], [13, 11], [4, 21], [-7, 19], [-13, 10], [-16, -3]], P(300, 48)), face: 180, mk: [] },
              { s: '초록 원', cast: '생멸의 가지', by: AG, mv: RIM8(300, ['D3', 'H1', 'T1', 'D1', 'D2', 'T2', 'H2', 'D4']), face: 180, mk: [] },
              { s: '부서짐', cast: '생멸의 가지', by: AG, face: 180, mk: [] },
              { s: '칼날', cast: '아티스의 칼날잎', by: AG, face: 180, mk: [] },
              { s: '다리', cast: '아티스의 칼날잎', by: AG, mv: PUT(['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], [[2, -9], [16, -9], [2, 9], [16, 9], [30, -9], [44, -9], [30, 9], [44, 9]], NW), face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '칼날이 시작하는 자리와 발판을 함께 봐야 함. 급하면 파티장이 부르는 발판으로.' },
            kp: ['칼날 사이가 넓은 발판', '초록 원 바깥 끝'] }
        ] },

      { id: 'pd7s1', name: '생명의 열매 1 ~ 3 · 마법각인', color: '#c89a2a',
        wake: '열매 무늬: 눈 = 덜 자란 이오 · 비늘 = 덜 자란 스팀팔로스 괴조 · 이빨 = 덜 자란 미노타우로스. 거의 모든 기술이 잠깐 받는 피해를 늘리니 한 번에 한 가지만 맞아야 함.',
        cards: [
          { h: '생명의 열매 ① 괴조 둘 + 이오 하나 + 큰가지 뒤 + 헤미테오스 홀리가(넷씩 쉐어)', en: 'Forbidden Fruit · Hemitheos\'s Holy III · Bough of Attis', cast: '헤미테오스 홀리가',
            d: [...DT(), ...EGG('눈', [NW], 1), ...EGG('비늘', [P(270, 45, NW), P(30, 45, NE)], 1, 1, 1), { b: IO, xy: NW, r: 10, c: IOC, sq: 2, gq: 4, out: 'fade' }, ...MANY(BD, [P(270, 45, NW), P(30, 45, NE)], 9, BDC, 2, 4), ZC(NW, PR, 3, 'warn'), LINEF(P(270, 45, NW), 90, 3, 'warn'), LINEF(P(30, 45, NE), 210, 3, 'warn'), ...BCK(3, 'warn'), SHR('H1', P(330, 35, NE), 4), SHR('H2', P(132, 35.5, NE), 4), ZC(NW, PR, 4), LINEF(P(270, 45, NW), 90, 4), LINEF(P(30, 45, NE), 210, 4), ...BCK(4)],
            cap: '이오가 나오는 발판(그림은 북서)은 못 씀 · 괴조 둘은 바깥에서 다리 방향으로 돌진 · 남쪽은 큰가지 뒤(반지름 25m) → 남은 북쪽 발판(그림은 북동)에서 돌진 길 사이로 갈라섬: 1조 = 안쪽(북) · 2조 = 바깥쪽(남동, 큰가지에 안 닿게) → 힐러 둘에게 오는 쉐어를 넷씩 나눠 맞음 · 거의 같은 순간에 터짐',
            steps: [
              '[생명의 열매] 눈 = 북서 · 비늘 = 서쪽 바깥과 북동 바깥(예시): 이오가 없는 북동 발판 쪽으로.',
              '[덜 자란 스팀팔로스 괴조] 둘의 부리 방향을 확인 · 북동 발판으로 지나가는 길 두 갈래: 조별로 갈라설 준비.',
              '[헤미테오스 홀리가] 힐러 둘에게 쉐어 표식: 1조는 북동 발판 안쪽(북) · 2조는 바깥쪽(남동)으로.',
              '[헤미테오스 홀리가] 넷씩 쉐어(반지름 6m) + 괴조 충돌 · 정전기 달 · 큰가지 뒤: 갈라선 자리라 쉐어만 맞음.'
            ],
            seq: [
              { s: '열매', cast: '생명의 열매', by: AG, mv: S(PUT(LP, OB('N', [[-18, -7], [-6, -7], [6, -7], [18, -7]])), PUT(RP, OB('N', [[-18, 7], [-6, 7], [6, 7], [18, 7]]))), face: 180, mk: [] },
              { s: '새 방향', mv: ALL8(NE), face: 180, mk: [] },
              { s: '갈라섬', cast: '헤미테오스 홀리가', by: AG, mv: S(PUT(['T1', 'D1', 'H1', 'D3'], F1L, NE), PUT(['T2', 'D2', 'H2', 'D4'], F1R, NE)), face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '같이', cast: '헤미테오스 홀리가', by: AG, face: 180, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: [['북동 안쪽(북)', ''], ['북동 바깥쪽(남동)', ''], ['1조 쉐어', ''], ['2조 쉐어', ''], ['북동 안쪽(북)', ''], ['북동 바깥쪽(남동)', ''], ['북동 안쪽(북)', ''], ['북동 바깥쪽(남동)', '']],
            fx: [['d', '받는 피해 증가', '맞은 사람', '잠깐', '쉐어 말고 다른 것에 맞지 않기']],
            sw: { 2: '바깥쪽 조는 너무 남쪽으로 내려가면 큰가지에 닿음.' },
            kp: ['이오 없는 북쪽 발판', '안쪽 넷 · 바깥쪽 넷'] },

          { h: '마법각인 생성 → Ⅰ 처리(남쪽 발판): 바람 Ⅰ 넷 산개 · 나머지 넷 쉐어 + 큰가지 앞', en: 'Inviolate Bonds · Bough of Attis', cast: '마법각인 생성',
            d: [...DT(), ...FRT(2, 'warn', 3), ...WON(SUP, W1, 3), SHR('D3', W1.D3, 3, 3, ORA), ...FRT(4)],
            cap: '두 가지 각인: 바람의 마법각인 = 그 사람 둘레 원(반지름 7m) → 산개 · 성스러운 마법각인 = 쉐어(반지름 6m) → 넷이 모임 · Ⅰ이 먼저 · Ⅱ가 나중 · 바람 Ⅰ은 탱커 · 힐러 넷이거나 딜러 넷(그림은 탱커 · 힐러가 Ⅰ) · 남쪽 발판: 산개 넷 = 양옆 앞 · 양옆 뒤 · 쉐어 넷 = 앞 가운데 → 바로 큰가지 앞이 북쪽 발판 둘을 덮음 · 앞서 에어로라와 광망이 한 번씩 옴',
            steps: [
              '[마법각인 생성] 바람 Ⅰ · Ⅱ와 성스러운 Ⅰ · Ⅱ가 붙음: 바람 숫자만 보면 됨(예시 탱커 · 힐러 = Ⅰ) → 남쪽 발판으로.',
              '[기술 전조] 팔을 당김 = 앞쪽 위험: 바람 Ⅰ 넷은 발판 양옆 앞뒤로 산개 · 나머지 넷은 앞 가운데 모임.',
              '[헤미테오스 에어로가] 바람 Ⅰ 원(반지름 7m) + 성스러운 Ⅰ 쉐어(헤미테오스 홀리가): 산개 넷 · 쉐어 넷으로 처리.',
              '[아티스의 큰가지] 앞쪽 원 둘이 북쪽 발판을 덮음: 남쪽 발판이라 무사 · 곧 화살표가 나옴.'
            ],
            seq: [
              { s: '각인', cast: '마법각인 생성', by: AG, mv: ALL8(SO), face: 180, tint: DARK, mk: ['T1', 'T2', 'H1', 'H2'], mkc: WND },
              { s: 'Ⅰ 자리', cast: '아티스의 큰가지', by: AG, mv: W1, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: WND },
              { s: 'Ⅰ', cast: '헤미테오스 에어로가', by: AG, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: WND },
              { s: '앞쪽', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] }
            ],
            roles: [['바람 Ⅰ(예시) · 왼쪽 앞', ''], ['바람 Ⅰ(예시) · 오른쪽 앞', ''], ['바람 Ⅰ(예시) · 왼쪽 뒤', ''], ['바람 Ⅰ(예시) · 오른쪽 뒤', ''], ['바람 Ⅱ(예시) · 앞 가운데 쉐어', ''], ['바람 Ⅱ(예시) · 앞 가운데 쉐어', ''], ['바람 Ⅱ(예시) · 앞 가운데 쉐어', ''], ['바람 Ⅱ(예시) · 앞 가운데 쉐어', '']],
            fx: [['d', '바람의 마법각인', 'Ⅰ 넷 · Ⅱ 넷', '숫자 순서', '산개'], ['d', '성스러운 마법각인', 'Ⅰ 하나 · Ⅱ 하나', '숫자 순서', '바람이 안 터지는 넷이 쉐어']],
            sw: { 1: '쉐어 넷은 너무 앞으로 나가면 큰가지 원에 닿음.' },
            kp: ['바람 Ⅰ = 산개 먼저', '나머지 = 앞 가운데'] },

          { h: '큰가지 옆 → 안전한 발판에서 Ⅱ 처리: 바람 Ⅱ 넷 산개 · 나머지 넷 쉐어 → 아티스의 뿌리(북쪽 다리)', en: 'Bough of Attis · Inviolate Bonds · Roots of Attis', cast: '헤미테오스 에어로가',
            d: [...DT(), ...ARM(1, 1, 'warn'), ...ARW(1, 1, 2), ...ARM(1, 2), ...WON(DPS, W2, 4), SHR('H1', W2.H1, 4, 4, ORA), BQ([-20, -31], [20, -31], 30, 5, 'warn'), BQ([-18, -31], [18, -31], 30, 6, 'shade', 6, { c: '#0a0812', clip: 0 })],
            cap: '큰가지 앞이 끝나면 화살표를 보고 안전한 북쪽 발판(그림은 북동)으로 다리를 건넘 → 도착하면 바로 바람 Ⅱ 넷은 발판 위쪽 양 끝 · 바깥 끝 · 북쪽 다리로 산개 · 나머지 넷은 건너온 다리 앞에서 쉐어 → 이어서 아티스의 뿌리로 북쪽 다리가 사라짐(다리에 있으면 쓰러짐) → 산개 에어로라 / 집합 에어로라',
            steps: [
              '[기술 전조] 서쪽 팔 앞에 화살표(예시): 화살표가 없는 북동 발판으로 다리를 건넘.',
              '[아티스의 큰가지] 북서 · 남쪽 발판을 쓸고 지나감: 북동 발판이라 무사.',
              '[기술 대비] 바람 Ⅱ 넷(예시 딜러): 북동 발판 위쪽 양 끝 · 바깥 끝 · 북쪽 다리로 산개 · 나머지 넷은 다리 앞에 모임.',
              '[헤미테오스 에어로가] 바람 Ⅱ 원(반지름 7m) + 성스러운 Ⅱ 쉐어(헤미테오스 홀리가): 산개 넷 · 쉐어 넷으로 처리.',
              '[아티스의 뿌리] 북쪽 다리가 위험: 다리에 있던 사람은 발판 안으로.',
              '[아티스의 뿌리] 북쪽 다리가 사라짐: 탱커 둘은 에어로라를 받을 준비.'
            ],
            seq: [
              { s: '화살표', cast: '아티스의 큰가지', by: AG, mv: ALL8(NE), face: 180, mk: [] },
              { s: '쓸기', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] },
              { s: 'Ⅱ 자리', mv: W2, face: 180, mk: DPS, mkc: WND },
              { s: 'Ⅱ', cast: '헤미테오스 에어로가', by: AG, face: 180, mk: DPS, mkc: WND },
              { s: '다리 위험', cast: '아티스의 뿌리', by: AG, mv: { D3: P(285, 26, NE), D1: P(330, 28, NE), D2: P(20, 28, NE), D4: P(75, 28, NE) }, face: 180, mk: [] },
              { s: '다리 사라짐', cast: '아티스의 뿌리', by: AG, face: 180, mk: [] }
            ],
            roles: [['다리 앞 쉐어', ''], ['다리 앞 쉐어', ''], ['다리 앞 쉐어', ''], ['다리 앞 쉐어', ''], ['위쪽 안쪽 끝', ''], ['위쪽 바깥 끝', ''], ['북쪽 다리', '뿌리 전에 돌아오기'], ['바깥 끝', '']],
            sw: { 0: '큰가지 앞 원이 터진 것을 보고 출발. 늦으면 쓸려 나감.', 4: '북쪽 다리로 나갔던 사람은 터지자마자 발판으로.' },
            kp: ['Ⅱ = 산개와 쉐어 바꿈', '북쪽 다리 비우기'] },

          { h: '생명의 열매 ② 괴조 셋 + 다중 시전(에어로쟈 넉백 → 홀리 산개) → 아티스의 뿌리(모든 다리)', en: 'Forbidden Fruit · Multicast · Hemitheos\'s Aero IV · Hemitheos\'s Holy · Roots of Attis', cast: '다중 시전',
            d: [...DT(['W', 'E']), ...EGG('비늘', F2B, 1), ...MANY(BD, F2B, 9, BDC, 2, 5), ...F2B.map((p, i) => LINEF(p, F2D[i], 4, 'warn')), ZC(SO, 8, 2, 'warn', 2), ...R8.map(r => ON(r, F2S[r], 22.5, 5, 'bad', 5, { c: PUR })), ...F2B.map((p, i) => LINEF(p, F2D[i], 5)), ...['W', 'E'].map(k => BQ(...OB(k, [[-20, 0], [20, 0]]), 30, 6, 'warn')), ...['W', 'E'].map(k => BQ(...OB(k, [[-18, 0], [18, 0]]), 30, 7, 'shade', 7, { c: '#0a0812', clip: 0 }))],
            cap: '발판마다 괴조 하나가 다리 쪽을 봄 + 다중 시전: 남쪽 발판 가운데에서 넉백(16m) → 약 4초 뒤 모두에게 원(반지름 6m) → 약 1초 뒤 괴조 돌진 · 1조는 북서 · 2조는 북동으로 밀리고 힐러 둘은 넉백 저항으로 남쪽에 남음 → 북쪽 발판마다 위쪽 · 바깥 아래 · 안쪽 아래(좁은 자리)로 산개 → 바로 아티스의 뿌리로 모든 다리가 사라짐',
            steps: [
              '[생명의 열매] 비늘 달린 열매가 발판마다 하나: 남쪽 발판 가운데로 모임.',
              '[다중 시전] 괴조 셋이 나옴 · 발밑에서 넉백 준비: 1조는 북서 · 2조는 북동 다리 쪽에 서고 힐러 둘은 양옆에서 넉백 저항.',
              '[헤미테오스 에어로쟈] 넉백(16m): 다리를 따라 북쪽 발판으로 밀림 · 힐러는 그대로.',
              '[기술 대비] 돌진 길을 비켜 산개: 근접은 위쪽 · 원거리는 바깥 아래 · 탱커는 안쪽 아래 좁은 자리로.',
              '[헤미테오스 홀리] 저마다 원(반지름 6m) → 약 1초 뒤 괴조 충돌: 자리를 지켜 한 번씩만 맞음.',
              '[아티스의 뿌리] 남은 다리 둘이 위험: 힐러는 다리를 건너 H1 북서 · H2 북동 발판으로.',
              '[아티스의 뿌리] 모든 다리가 사라짐: 넷씩 북쪽 발판 둘에 남음.'
            ],
            seq: [
              { s: '남쪽으로', cast: '생명의 열매', by: AG, mv: S(PUT(LP, [[-7, -7], [-20, 7], [-20, -7], [-7, 7]], SO), PUT(RP, [[7, -7], [20, 7], [20, -7], [7, 7]], SO)), face: 180, mk: [] },
              { s: '넉백 준비', cast: '다중 시전', by: AG, mv: F2K, face: 180, mk: [] },
              { s: '밀림', cast: '헤미테오스 에어로쟈', by: AG, kb: { from: SO, d: 60, arrow: true, resist: ['H1', 'H2'] }, face: 180, mk: [] },
              { s: '산개 자리', mv: F2S, face: 180, mk: R8, mkc: PUR },
              { s: '홀리 · 돌진', cast: '헤미테오스 홀리', by: AG, face: 180, mk: R8, mkc: PUR },
              { s: '다리 위험', cast: '아티스의 뿌리', by: AG, mv: S(PUT(LP, [P(140, 26), P(200, 24), P(20, 26), P(260, 26)], NW), PUT(RP, [P(220, 26), P(160, 24), P(340, 26), P(100, 26)], NE)), face: 180, mk: [] },
              { s: '다리 사라짐', cast: '아티스의 뿌리', by: AG, face: 180, mk: [] }
            ],
            roles: [['북서 안쪽 아래', ''], ['북동 안쪽 아래', ''], ['넉백 저항 · 남쪽 왼쪽', '북서 발판으로'], ['넉백 저항 · 남쪽 오른쪽', '북동 발판으로'], ['북서 위쪽', ''], ['북동 위쪽', ''], ['북서 바깥 아래', ''], ['북동 바깥 아래', '']],
            sw: { 1: '다리와 비스듬하게 서면 바닥 밖으로 떨어짐.', 3: '안쪽 아래 자리는 두 돌진 길 사이라 아주 좁음.', 5: '늦으면 다리와 함께 떨어짐.' },
            kp: ['조별로 다리 쪽 넉백', '힐러 둘 = 저항'] },

          { h: '생명의 열매 ③ 이오 셋 + 헤미테오스 홀리가 → 다리가 생기면 조금만 나가서 넷씩 쉐어', en: 'Forbidden Fruit · Hemitheos\'s Holy III · Static Moon', cast: '헤미테오스 홀리가',
            d: [...DT(['W', 'E', 'N'], 3), ...EGG('눈', PL3, 1), ...MANY(IO, PL3, 10, IOC, 2, 5), ...PL3.map(p => ZC(p, PR, 2, 'warn', 4)), SHR('H1', F3B.H1, 4), SHR('H2', F3B.H2, 4), ...PL3.map(p => ZC(p, PR, 5))],
            cap: '다리가 없는 채로 발판마다 이오 하나 → 발판 전체가 위험 · 다리 셋이 다시 생기는 순간 올라가야 함 · 힐러 둘에게 쉐어(반지름 6m) → 1조는 서쪽 다리 · 2조는 동쪽 다리에서 넷씩 → 약 1초 뒤 정전기 달 · 너무 멀리 나가면 두 쉐어가 겹침 · 뒤에는 큰가지 앞 → 옆 → 에어로라가 이어짐',
            steps: [
              '[생명의 열매] 발판마다 눈 달린 열매 · 다리가 없음: 조별로 다리가 생길 남쪽 가장자리로.',
              '[덜 자란 이오] 발판 전체가 위험 + 힐러 둘에게 쉐어 표식: 다리가 생기기를 기다림.',
              '[기술 대비] 다리 셋이 다시 생김: 1조는 서쪽 다리 · 2조는 동쪽 다리로 조금만 나감.',
              '[헤미테오스 홀리가] 넷씩 쉐어(반지름 6m): 두 다리에서 따로 나눠 맞음.',
              '[정전기 달] 바로 뒤 발판 전체(반지름 10m): 다리 위라 무사.'
            ],
            seq: [
              { s: '가장자리', cast: '생명의 열매', by: AG, mv: F3A, face: 180, mk: [] },
              { s: '표식', cast: '헤미테오스 홀리가', by: AG, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '다리', mv: F3B, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '쉐어', cast: '헤미테오스 홀리가', by: AG, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '발판 전체', cast: '정전기 달', by: IO, face: 180, mk: [] }
            ],
            roles: [['서쪽 다리', ''], ['동쪽 다리', ''], ['서쪽 다리 쉐어', ''], ['동쪽 다리 쉐어', ''], ['서쪽 다리', ''], ['동쪽 다리', ''], ['서쪽 다리', ''], ['동쪽 다리', '']],
            sw: { 2: '다리가 다 생기기 전에 발을 내밀면 떨어짐.' },
            kp: ['다리가 생기면 조금만', '조별 쉐어'] }
        ] },

      { id: 'pd7s2', name: '생명의 열매 4 · 5 · 넓은 바닥', color: '#8a4a3a',
        wake: '이제부터 생물이 사람에게 줄을 붙임. 줄이 붙은 사람 쪽으로 공격이 나가니, 줄 색과 대상을 먼저 확인.',
        cards: [
          { h: '생명의 열매 ④ 이오(줄 넷) + 미노타우로스 셋(줄 둘 · 줄 없음 하나)', en: 'Forbidden Fruit · Static Path · Bullish Slash · Bullish Swipe', cast: '황소 매질',
            d: [...DT(YB), ...EGG('눈', [SO], 1), ...EGG('이빨', [NW, NE, C0], 1, 1, 1), { b: IO, xy: SO, r: 9, c: IOC, sq: 2, gq: 5, out: 'fade' }, ...MANY(MN, [NW, NE, C0], 9, MNC, 2, 5),
              ...DPS.map(r => TE(IO, r, SO, F4T[r], 2, 5, '#5aa0ff')), TE(MN, 'T1', NW, F4T.T1, 2, 2, ORA), TE(MN + '#2', 'H2', NE, F4T.H2, 2, 2, ORA), TE(MN, 'T1', NW, F4T.T1, 3, 5, PUR), TE(MN + '#2', 'H2', NE, F4T.H2, 3, 5, PUR), // 가까우면 주황 → 맞은편 끝까지 늘이면 보라
              CQ(C0, hd(C0, [-3.5, -17]), 90, 225, 4), CQ(C0, hd(C0, [3.5, -17]), 90, 225, 4), CQ(NW, hd(NW, F4T.T1), 45, 225, 5, 'bad', 5, { ok: ['T1'] }), CQ(NE, hd(NE, F4T.H2), 45, 225, 5, 'bad', 5, { ok: ['H2'] }), ...DPS.map(r => LINEF(SO, hd(SO, F4T[r]), 5, 'bad', 5, { ok: [r] }))],
            cap: '다리가 가운데로 모이는 Y자 모양 · 남쪽 이오 = 딜러 넷 또는 탱커 · 힐러 넷에게 줄(정전기 길: 그 사람 방향으로 폭 8m 직선) → 이오 발판 바깥쪽에 반원으로 산개 · 북서 · 북동 미노타우로스 = 줄 하나씩(황소 매질: 부채꼴 45°, 멀수록 약함) → 반대편 발판 끝까지 늘여 줄이 보라색이 되게 · 가운데 미노타우로스 = 줄 없음 → 줄 없는 둘이 북쪽에 붙어 황소 후려치기(가까운 둘 방향 부채꼴 90°)를 북쪽으로 유도 후 남쪽 다리로 · 누가 줄을 받는지는 예시',
            steps: [
              '[생명의 열매] 눈 = 남쪽 · 이빨 = 북서 · 북동 · 가운데(예시): 이오 쪽 다리에 모임.',
              '[기술 전조] 줄이 붙음: 이오 → 딜러 넷 · 미노타우로스 → T1 · H2 · 줄 없음 = T2 · H1(예시).',
              '[기술 대비] 줄마다 갈 곳이 다름: 미노 줄 둘은 맞은편 발판 끝까지 늘여 보라색 · 이오 줄 넷은 이오 바깥쪽 반원 · 줄 없는 둘은 가운데 미노 북쪽.',
              '[황소 후려치기] 가운데 미노가 가까운 둘을 향해 부채꼴(90°)을 냄: 방향이 정해지면 남쪽 다리로 빠짐.',
              '[황소 매질] 미노 줄 둘의 부채꼴(45°) + 이오 줄 넷의 정전기 길(폭 8m): 저마다 자기 것만 맞음.'
            ],
            seq: [
              { s: '모임', cast: '생명의 열매', by: AG, mv: S(PUT(LP, OB('cs', [[-16, 6.5], [-4, 6.5], [8, 6.5], [20, 6.5]])), PUT(RP, OB('cs', [[-16, -6.5], [-4, -6.5], [8, -6.5], [20, -6.5]]))), face: 180, mk: [] },
              { s: '줄', cast: '황소 매질', by: MN, mv: F4T0, face: 180, mk: ['T1', 'H2'], mkc: PUR },
              { s: '자리', mv: F4T, face: 180, mk: ['T1', 'H2'], mkc: PUR },
              { s: '유도', cast: '황소 후려치기', by: MN + '#3', mv: { H1: [-6.5, 21], T2: [6.5, 21] }, face: 180, mk: [] },
              { s: '같이', cast: '황소 매질', by: MN, face: 180, mk: [] }
            ],
            roles: [['미노 줄(예시) · 북동 끝', '경감'], ['줄 없음(예시) · 가운데 북쪽 유도', '남쪽 다리로'], ['줄 없음(예시) · 가운데 북쪽 유도', '남쪽 다리로'], ['미노 줄(예시) · 북서 끝', '경감'], ['이오 줄(예시) · 왼쪽 뒤', ''], ['이오 줄(예시) · 오른쪽 뒤', ''], ['이오 줄(예시) · 왼쪽', ''], ['이오 줄(예시) · 오른쪽', '']],
            fx: [['d', '받는 피해 증가', '맞은 사람', '잠깐', '다른 사람 것까지 맞으면 쓰러짐']],
            sw: { 2: '줄이 주황색이면 아직 가까움. 보라색이 될 때까지 늘이기.', 3: '너무 일찍 빠지면 부채꼴이 옆 발판으로 나감.' },
            kp: ['미노 줄 = 맞은편 끝', '줄 없음 = 가운데 북쪽 유도'] },

          { h: '넓은 바닥 복귀: 칼날잎 셋 + 다중 시전(가운데 넉백 → 넷씩 쉐어)', en: 'Blades of Attis · Multicast · Hemitheos\'s Aero IV · Hemitheos\'s Holy III', cast: '다중 시전',
            d: [...D0(), ...RV.flatMap(a => EXW(P(a, 60), a + 180, 1, 2)), ZC(C0, 9, 2, 'warn', 2), ...RV.flatMap(a => EXA(P(a, 60), a + 180, 0, 1, 3)), SHR('H1', RVS.H1, 4), SHR('H2', RVS.H2, 4), ...RV.flatMap(a => EXA(P(a, 60), a + 180, 2, 3, 4)), ...RV.flatMap(a => EXA(P(a, 60), a + 180, 4, 7, 5))],
            start: { T1: [58, -40], H2: [-58, -40], H1: [-6.5, 21], T2: [6.5, 21], D3: [-31, 56], D4: [31, 56], D1: [-13, 69], D2: [13, 69] }, walkIn: false, // 바닥이 다시 넓어진 뒤 안쪽에서 시작
            cap: '바닥이 다시 넓어지면서 바깥 세 곳에 칼날잎 화살표 + 다중 시전: 가운데에서 넉백(16m) → 1조는 서쪽 · 2조는 동쪽으로 밀리되, 칼날 시작 원 바로 앞은 비켜서 밀림 → 도착하면 바로 넷씩 쉐어(반지름 6m) → 이미 터진 칼날 시작 자리로 들어감 → 산개 에어로라 / 집합 에어로라 · 칼날 자리는 예시',
            steps: [
              '[아티스의 칼날잎] 바닥이 넓어지고 바깥 세 곳에 화살표 달린 원(예시 북 · 남동 · 남서): 가운데로 모이며 빈 쪽을 확인.',
              '[다중 시전] 가운데에서 넉백 준비: 1조는 서쪽 · 2조는 동쪽 가운데 바로 옆에 붙음.',
              '[헤미테오스 에어로쟈] 넉백(16m): 칼날 원 사이의 서쪽 · 동쪽 가장자리로 밀림.',
              '[헤미테오스 홀리가] 힐러 둘에게 쉐어(반지름 6m): 조별로 넷씩 모여 나눠 맞음.',
              '[아티스의 칼날잎] 칼날이 안쪽으로 멀어짐: 처음 터진 남서 · 남동 자리로 들어감.'
            ],
            seq: [
              { s: '화살표', cast: '아티스의 칼날잎', by: AG, mv: CLK(24), face: 180, mk: [] },
              { s: '넉백 준비', cast: '다중 시전', by: AG, mv: RVK, face: 180, mk: [] },
              { s: '밀림', cast: '헤미테오스 에어로쟈', by: AG, kb: { from: C0, d: 60, arrow: true }, face: 180, mk: [] },
              { s: '쉐어', cast: '헤미테오스 홀리가', by: AG, mv: RVS, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '시작 자리', cast: '아티스의 칼날잎', by: AG, mv: RVE, face: 180, mk: [] }
            ],
            roles: [['서쪽 넉백 · 쉐어', ''], ['동쪽 넉백 · 쉐어', ''], ['서쪽 쉐어 대상', ''], ['동쪽 쉐어 대상', ''], ['서쪽 넉백 · 쉐어', ''], ['동쪽 넉백 · 쉐어', ''], ['서쪽 넉백 · 쉐어', ''], ['동쪽 넉백 · 쉐어', '']],
            sw: { 1: '화살표 원과 정확히 같은 방향으로 밀리면 칼날에 맞음.', 3: '밀리자마자 조끼리 붙어야 함(약 3초).' },
            kp: ['칼날 사이로 밀리기', '쉐어 → 시작 자리'] },

          { h: '생명의 열매 ⑤ 괴조 넷(줄) + 아티스의 빛방울(폭발 자리 넷)', en: 'Forbidden Fruit · Shadow of Attis · Bronze Bellows · Burst', cast: '돌풍 충돌',
            d: [...D0(), ...EGG('비늘', F5B, 1), ...MANY(BD, F5B, 9, BDC, 2, 4), ...F5T.map(p => ZC(p, 18.75, 2, 'safe', 3)), ...DPS.map((r, i) => TE(NM(BD, i), r, F5B[i], F5P[r], 2, 4, '#ff9a40')), ...F5T.map(p => ZC(p, 18.75, 4, 'buf', 4, { c: ORA })), ...DPS.map((r, i) => LINEF(F5B[i], hd(F5B[i], F5P[r]), 4, 'bad', 4, { ok: [r] }))],
            cap: '바닥 바깥에 괴조 넷 → 딜러 넷 또는 탱커 · 힐러 넷에게 줄(돌풍 충돌: 그 사람 쪽으로 폭 8m 돌진 + 넉백) · 폭발 자리 넷(반지름 5m) → 줄이 붙은 넷은 자기 괴조에서 시계 방향 바깥 벽을 따라 서서 돌진을 바깥으로 뺌 + 넉백 저항 · 줄이 없는 넷은 산개 방향의 폭발 자리에서 안쪽으로 붙어 밟음 · 뒤에는 생명의 광망 → 생멸의 가지 · 괴조 자리는 예시',
            steps: [
              '[생명의 열매] 바닥 바깥에 비늘 달린 열매 넷: 가운데로 모여 괴조 자리를 확인.',
              '[아티스의 빛방울] 폭발 자리 넷 + 괴조가 넷에게 줄을 붙임(예시 딜러): 자기 줄이 어느 괴조인지 확인.',
              '[기술 대비] 줄은 바깥 · 폭발 자리는 안쪽: 줄 넷은 괴조의 시계 방향 바깥 벽으로 · 줄 없는 넷은 자기 방향 폭발 자리의 안쪽으로.',
              '[돌풍 충돌] 줄 따라 돌진(폭 8m) + 넉백 · 폭발 자리도 같이 터짐: 줄은 넉백 저항 · 자리 넷은 밟고 버팀.'
            ],
            seq: [
              { s: '모임', cast: '생명의 열매', by: AG, mv: CLK(24), face: 180, mk: [] },
              { s: '줄 · 자리', cast: '아티스의 빛방울', by: AG, face: 180, mk: DPS, mkc: ORA },
              { s: '바깥 · 안쪽', mv: F5P, face: 180, mk: DPS, mkc: ORA },
              { s: '같이', cast: '돌풍 충돌', by: BD, kb: { from: C0, d: 1, resist: R8 }, face: 180, mk: DPS, mkc: ORA }
            ],
            roles: [['폭발 자리(북서)', ''], ['폭발 자리(북동)', ''], ['폭발 자리(남서)', ''], ['폭발 자리(남동)', ''], ['줄(예시) · 바깥 벽', '넉백 저항'], ['줄(예시) · 바깥 벽', '넉백 저항'], ['줄(예시) · 바깥 벽', '넉백 저항'], ['줄(예시) · 바깥 벽', '넉백 저항']],
            sw: { 2: '돌진이 폭발 자리를 스치면 밟은 사람도 함께 맞음. 도는 방향을 하나로 정하기.', 3: '넉백 저항이 없으면 바로 바닥 밖으로 떨어짐.' },
            kp: ['줄 = 시계 방향 바깥 벽 + 저항', '폭발 자리 = 안쪽으로 밟기'] }
        ] },

      { id: 'pd7s3', name: '연옥의 마법각인 · 추적 원', color: '#8a5ad8',
        wake: '생멸의 가지로 다시 발판 셋 + Y자 다리. 북서 · 북동 발판 둘만 써서 여덟이 함께 오가는 방식(이오가 북서에 있으면 북동부터).',
        cards: [
          { h: '생명의 열매 ⑥ + 연옥의 마법각인 생성 → Ⅰ 처리(북서 발판)', en: 'Forbidden Fruit · Inviolate Purgation', cast: '연옥의 마법각인 생성',
            d: [...DT(YB), ...EGG('눈', [SO], 1), ...EGG('비늘', [P(120, 17, NW), P(240, 17, NE)], 1, 1, 1), { b: IO, xy: SO, r: 10, c: IOC, sq: 2, gq: 4, out: 'fade' }, ...MANY(BD, [P(240, 17, NE), P(120, 17, NW)], 9, BDC, 2, 4), ...WON(DPS, PGA, 4), SHR('H1', PGA.H1, 4, 4, ORA), ZC(SO, PR, 4), LINEF(P(120, 17, NW), 120, 4), LINEF(P(240, 17, NE), 240, 4)],
            start: SARC, walkIn: false, // 넓은 바닥 → 생멸의 가지로 부서진 뒤(남쪽 초록 원)에서 시작
            cap: '생멸의 가지로 발판 셋이 된 뒤 열매 셋(이오 하나 · 괴조 둘) → 이오가 없는 북쪽 발판을 씀(북서 먼저) · 연옥의 마법각인: 저마다 바람의 이중각인 둘(Ⅰ~Ⅳ 가운데) · 넷은 성스러운 이중각인 하나씩 → 자기 숫자 순서에만 산개, 나머지 순서에는 쉐어 자리 · 산개 넷 = 북 · 가운데 · 바깥 아래 · 남, 쉐어 = 바깥 위(북서 끝) · 그림은 Ⅰ = 딜러 예시 · 괴조 돌진은 가운데 산개한 사람 앞을 지나감',
            steps: [
              '[생명의 열매] 눈 = 남쪽 · 비늘 = 북서 · 북동(예시): 이오가 없는 북서 발판으로.',
              '[연옥의 마법각인 생성] 저마다 바람 둘(Ⅰ~Ⅳ) · 넷은 성스러운 하나: 자기 바람 숫자 둘을 외움.',
              '[기술 대비] Ⅰ 자리 잡기: 바람 Ⅰ 넷(예시 딜러)은 북 · 가운데 · 바깥 아래 · 남으로 산개 · 나머지 넷은 바깥 위(북서 끝)에 모임.',
              '[헤미테오스 에어로가] Ⅰ 처리: 산개 원(반지름 7m) + 쉐어(반지름 6m) + 괴조 충돌 · 정전기 달이 같이 옴.'
            ],
            seq: [
              { s: '열매', cast: '생명의 열매', by: AG, mv: PUT(['T1', 'D1', 'H1', 'D3', 'T2', 'D2', 'H2', 'D4'], [[-10, -25], [-24, -16], [-24, 6], [-18, 22], [4, -33], [-34, -5], [0, 31], [-6, 4]], NW), face: 180, mk: [] },
              { s: '각인', cast: '연옥의 마법각인 생성', by: AG, face: 180, tint: DARK, mk: DPS, mkc: WND },
              { s: 'Ⅰ 자리', mv: PGA, face: 180, mk: DPS, mkc: WND },
              { s: 'Ⅰ', cast: '헤미테오스 에어로가', by: AG, face: 180, mk: DPS, mkc: WND }
            ],
            roles: [['Ⅱ · Ⅲ(예시) · 쉐어 자리', ''], ['Ⅱ · Ⅲ(예시) · 쉐어 자리', ''], ['Ⅱ · Ⅲ(예시) · 쉐어 자리', ''], ['Ⅱ · Ⅲ(예시) · 쉐어 자리', ''], ['Ⅰ · Ⅳ(예시) · 북', ''], ['Ⅰ · Ⅳ(예시) · 가운데', ''], ['Ⅰ · Ⅳ(예시) · 바깥 아래', ''], ['Ⅰ · Ⅳ(예시) · 남', '']],
            fx: [['d', '바람의 이중각인', '모두(두 개씩)', 'Ⅰ~Ⅳ 순서', '자기 숫자에 산개'], ['d', '성스러운 이중각인', '넷(하나씩)', 'Ⅰ~Ⅳ 순서', '산개하지 않는 넷이 쉐어']],
            sw: { 2: '가운데 자리는 괴조 등 뒤. 괴조 앞으로 나가면 돌진에 맞음.' },
            kp: ['자기 숫자 = 산개', '나머지 숫자 = 바깥 위 쉐어'] },

          { h: 'Ⅰ 자리에 큰 고리(헤미테오스 토네이도 · 글레어가) → 북동 발판에서 Ⅱ 처리 → 생명의 극광', en: 'Hemitheos\'s Tornado · Hemitheos\'s Glare III · Light of Life', cast: '생명의 극광',
            d: [...DT(YB), ...DPS.map(r => ZC(PGA[r], 9, 1, 'warn', 2, { c: WND })), ZC(PGA.H1, 9, 1, 'warn', 2, { c: ORA }), ...WON(SUP, PGB, 3), SHR('D3', PGB.D3, 3, 3, ORA), ...DPS.map(r => BC(PGA[r], 93.75, 3)), DN(PGA.H1, 18.75, 112.5, 3)],
            cap: '각인이 터진 자리마다 고리가 남아 약 15초 뒤 크게 터짐: 바람 자리 = 헤미테오스 토네이도(원 반지름 25m) · 성스러운 자리 = 헤미테오스 글레어가(도넛 5~30m) → 발판 하나를 통째로 덮으니 반대편 발판으로 옮겨 다음 숫자를 처리 · Ⅱ 뒤에는 생명의 극광 = 전체에 아주 큰 피해 → 보호막 · 경감',
            steps: [
              '[기술 전조] 북서 발판에 고리 다섯이 남음 · 약 15초 뒤 크게 터짐: Y자 다리를 건너 북동 발판으로.',
              '[기술 대비] Ⅱ 자리 잡기: 바람 Ⅱ 넷(예시 탱커 · 힐러)은 북 · 가운데 · 바깥 아래 · 남으로 산개 · 나머지 넷은 바깥 위(북동 끝)에 모임.',
              '[헤미테오스 토네이도] Ⅱ 처리와 동시에 북서 고리가 터짐(반지름 25m · 도넛): 북동 발판이라 무사.',
              '[생명의 극광] 전체에 아주 큰 피해: 북동 발판에서 보호막 · 경감으로 버팀.'
            ],
            seq: [
              { s: '고리', cast: '헤미테오스 토네이도', by: AG, mv: ALL8(NE), face: 180, mk: [] },
              { s: 'Ⅱ 자리', mv: PGB, face: 180, mk: SUP, mkc: WND },
              { s: 'Ⅱ', cast: '헤미테오스 토네이도', by: AG, face: 180, mk: SUP, mkc: WND },
              { s: '전체', cast: '생명의 극광', by: AG, face: 180, tint: { c: '#ffe08a', a: 0.26 }, mk: [] }
            ],
            roles: [['Ⅱ(예시) · 북', ''], ['Ⅱ(예시) · 가운데', ''], ['Ⅱ(예시) · 바깥 아래', '보호막'], ['Ⅱ(예시) · 남', '보호막'], ['쉐어 자리', ''], ['쉐어 자리', ''], ['쉐어 자리', ''], ['쉐어 자리', '']],
            sw: { 0: '터지자마자 출발. 다리 한가운데도 고리가 닿음.', 3: 'Ⅱ가 터지고 약 7초 뒤에 옴.' },
            kp: ['터지면 반대편 발판', 'Ⅱ 뒤 전체'] },

          { h: 'Ⅲ 처리(북서) → Ⅳ 처리(북동) → 북서로 돌아와 생명의 극광', en: 'Inviolate Purgation III · IV · Light of Life', cast: '헤미테오스 에어로가',
            d: [...DT(YB), ...SUP.map(r => ZC(PGB[r], 9, 1, 'warn', 1, { c: WND })), ...WON(SUP, PGC, 2), SHR('D3', PGC.D3, 2, 2, ORA), ...SUP.map(r => BC(PGB[r], 93.75, 2)), DN(PGB.D3, 18.75, 112.5, 2), ...SUP.map(r => ZC(PGC[r], 9, 3, 'warn', 3, { c: WND })), ...WON(DPS, PGD, 4), SHR('H1', PGD.H1, 4, 4, ORA), ...SUP.map(r => BC(PGC[r], 93.75, 4)), DN(PGC.D3, 18.75, 112.5, 4), ...DPS.map(r => ZC(PGD[r], 9, 5, 'warn', 5, { c: WND })), ...DPS.map(r => BC(PGD[r], 93.75, 6)), DN(PGD.H1, 18.75, 112.5, 6)],
            cap: '같은 방법으로 두 번 더: Ⅲ = 북서 발판 · Ⅳ = 북동 발판 · 숫자가 이어진 사람은 연달아 산개할 수도 있음(예: Ⅱ 다음 Ⅲ) → 매번 자기 숫자를 다시 확인 · Ⅳ가 터지면 북서 발판으로 돌아가 두 번째 생명의 극광을 받음 → 마지막 고리는 북동에서 터짐',
            steps: [
              '[기술 전조] 북동 발판에 고리가 남음: 다시 북서 발판으로 건너가 Ⅲ 자리를 잡음.',
              '[헤미테오스 에어로가] Ⅲ 처리(예시 탱커 · 힐러 산개 · 딜러 쉐어) + 북동 고리가 터짐: 북서 발판이라 무사.',
              '[기술 전조] 북서 발판에 고리가 남음: 북동 발판으로 건너가 Ⅳ 자리를 잡음.',
              '[헤미테오스 에어로가] Ⅳ 처리(예시 딜러 산개 · 탱커 · 힐러 쉐어) + 북서 고리가 터짐: 북동 발판이라 무사.',
              '[생명의 극광] 북서 발판으로 돌아가며 받는 전체 피해: 남은 보호막 · 경감을 모두 넣음.',
              '[헤미테오스 토네이도] 마지막 고리가 북동에서 터짐: 북서 발판이라 무사.'
            ],
            seq: [
              { s: 'Ⅲ 자리', mv: PGC, face: 180, mk: SUP, mkc: WND },
              { s: 'Ⅲ', cast: '헤미테오스 에어로가', by: AG, face: 180, mk: SUP, mkc: WND },
              { s: 'Ⅳ 자리', mv: PGD, face: 180, mk: DPS, mkc: WND },
              { s: 'Ⅳ', cast: '헤미테오스 에어로가', by: AG, face: 180, mk: DPS, mkc: WND },
              { s: '전체', cast: '생명의 극광', by: AG, mv: PUT(['H2', 'D3', 'D1', 'H1', 'T1', 'T2', 'D2', 'D4'], [186, 208, 230, 252, 274, 296, 318, 340].map(a => P(a, 33)), NW), face: 180, tint: { c: '#ffe08a', a: 0.26 }, mk: [] },
              { s: '마지막 고리', cast: '헤미테오스 토네이도', by: AG, face: 180, mk: [] }
            ],
            roles: [['Ⅲ 산개 · Ⅳ 쉐어(예시)', ''], ['Ⅲ 산개 · Ⅳ 쉐어(예시)', ''], ['Ⅲ 산개 · Ⅳ 쉐어(예시)', '보호막'], ['Ⅲ 산개 · Ⅳ 쉐어(예시)', '보호막'], ['Ⅲ 쉐어 · Ⅳ 산개(예시)', ''], ['Ⅲ 쉐어 · Ⅳ 산개(예시)', ''], ['Ⅲ 쉐어 · Ⅳ 산개(예시)', ''], ['Ⅲ 쉐어 · Ⅳ 산개(예시)', '']],
            sw: { 3: '마지막 이동을 잊고 남으면 고리에 맞아 쓰러짐.' },
            kp: ['북서 Ⅲ → 북동 Ⅳ → 북서', '두 번째 극광'] },

          { h: '생명의 열매 ⑦ 괴조 둘 + 아티스의 뿌리 + 헤미테오스 글레어(따라오는 원)', en: 'Forbidden Fruit · Roots of Attis · Hemitheos\'s Glare', cast: '헤미테오스 글레어',
            d: [...VOID, ...BR(['N', 'W', 'E'], 4), ...DSK(), BOSS, ...MKS, ...EGG('비늘', [NE, SO], 1), ...MANY(BD, [NE, SO], 10, BDC, 2, 5), ...G7.slice(0, 1).map(p => ZC(p, 22.5, 2, 'warn')), ZC(G7[0], 22.5, 3), ...G7.slice(1, 3).map(p => ZC(p, 22.5, 4)), ...G7.slice(3).map(p => ZC(p, 22.5, 5)), LINEF(NE, 270, 5), LINEF(SO, 30, 5)],
            cap: '괴조 둘이 발판 둘에 나옴(그림은 북동 · 남) → 빈 발판(북서)의 바깥 끝에 뭉침 · 아티스의 뿌리로 다리가 모두 사라지고, 모두에게 따라오는 원(반지름 6m)이 생김 → 바깥 끝에 첫 원을 버린 뒤, 다리가 다시 생기면 괴조가 보지 않는 쪽 다리로 빠져나가 옆 발판까지 계속 걸음 · 괴조 방향은 예시',
            steps: [
              '[생명의 열매] 비늘 달린 열매 = 북동 · 남쪽(예시): 비어 있는 북서 발판으로 · 다리는 곧 사라짐.',
              '[헤미테오스 글레어] 모두에게 따라오는 원이 준비됨 · 괴조 방향 확인(북동 → 서 · 남 → 북동): 북서 발판 바깥 끝에 뭉침.',
              '[헤미테오스 글레어] 첫 원(반지름 6m)이 발밑에 생김: 발판 안쪽 남쪽 끝으로 뛰어 나옴.',
              '[기술 대비] 다리 셋이 다시 생김 · 원이 계속 따라옴: 괴조가 보지 않는 서쪽 다리로 건너기 시작.',
              '[괴조 충돌] 두 괴조가 북쪽 · 동쪽 다리로 돌진: 남쪽 발판의 돌진 길 밖에 도착해 무사.'
            ],
            seq: [
              { s: '빈 발판', cast: '생명의 열매', by: AG, face: 180, mv: ALL8(NW, 10), mk: [] },
              { s: '바깥 끝', cast: '헤미테오스 글레어', by: AG, mv: PUT(['D1', 'T1', 'D2', 'T2', 'H1', 'D3', 'H2', 'D4'], [P(322, 33), P(300, 33), P(278, 33), P(256, 33), P(326, 20), P(290, 20), P(254, 20), P(300, 8)], NW), face: 180, mk: R8, mkc: PUR },
              { s: '첫 원', cast: '헤미테오스 글레어', by: AG, mv: PUT(['D1', 'T1', 'D2', 'T2', 'H1', 'D3', 'H2', 'D4'], [[31, 4], [28, 17], [19, 28], [6, 33], [17, 10], [8, 20], [-7, 32], [29, -9]], NW), face: 180, mk: R8, mkc: PUR },
              { s: '다리', cast: '헤미테오스 글레어', by: AG, mv: PUT(['T1', 'D1', 'D2', 'T2', 'H1', 'D3', 'H2', 'D4'], OB('W', [[27, -7], [27, 7], [15, -7], [15, 7], [3, -7], [3, 7], [39, -7], [39, 7]])), face: 180, mk: [] },
              { s: '도착', cast: '괴조 충돌', by: BD, mv: PUT(['D1', 'T1', 'H1', 'T2', 'D2', 'H2', 'D4', 'D3'], [P(138, 33), P(284, 33), P(256, 33), P(228, 33), P(196, 33), P(167, 33), P(262, 17), P(180, 18)], SO), face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '발판 안쪽에 첫 원을 버리면 나갈 길이 막힘.', 3: '괴조가 보는 다리로 가면 돌진에 맞음.' },
            kp: ['빈 발판 바깥 끝에 버리기', '괴조가 안 보는 다리'] }
        ] },

      { id: 'pd7s4', name: '생명의 번성 셋 · 격노', color: '#c8402a',
        wake: '열매가 한꺼번에 다섯~여덟. 한 사람에 하나씩만 맞게 자리를 미리 정하고, 경감 · 질주 · 넉백 저항을 남겨 둠.',
        cards: [
          { h: '맹렬한 생명의 번성 = 미노타우로스 여섯 + 괴조 둘', en: 'Famine\'s Harvest', cast: '맹렬한 생명의 번성',
            d: [...DT(), ...EGG('이빨', FMN, 1), ...EGG('비늘', FMB, 1, 1, 6), ...MANY(MN, FMN, 7, MNC, 2, 4), ...MANY(BD, FMB, 9, BDC, 2, 4), ...FMT.map(([r, i, p]) => TE(NM(MN, i), r, FMN[i], p, 2, 4, PUR)),
              CQ(FMN[0], 278, 90, 225, 3, 'warn'), CQ(FMN[1], 327, 90, 225, 3, 'warn'), CQ(FMN[0], 270, 90, 225, 4), CQ(FMN[0], 286, 90, 225, 4), CQ(FMN[1], 319, 90, 225, 4), CQ(FMN[1], 335, 90, 225, 4), ...FMT.map(([r, i, p]) => CQ(FMN[i], hd(FMN[i], p), 45, 225, 4, 'bad', 4, { ok: [r] })), LINEF(FMB[0], 270, 4), LINEF(FMB[1], 330, 4)],
            cap: '발판마다 이빨 열매 둘 + 바깥에 비늘 열매 둘 → 바깥에 괴조가 없는 발판(그림은 북서)의 미노 둘 = 줄 없음 · 나머지 넷 = 줄 → 줄 없는 넷은 그 발판 바깥에 뭉쳐 황소 후려치기(가까운 둘 방향 90°)를 바깥으로 유도 → 괴조 돌진 길 사이 안전한 가장자리로 · 줄 붙은 넷은 서로 엇갈려 맞은편 발판 미노의 등 뒤까지 늘임(보라색) · 줄 대상은 예시',
            steps: [
              '[맹렬한 생명의 번성] 이빨 여섯 + 비늘 둘: 바깥에 비늘이 없는 발판(예시 북서)을 확인하고 질주 준비.',
              '[기술 전조] 줄이 붙었는지 확인: 줄 넷(예시 탱커 · 힐러)은 맞은편 발판 끝으로 엇갈려 늘임 · 줄 없는 넷(예시 딜러)은 북서 발판 바깥에 뭉침.',
              '[황소 후려치기] 북서 미노 둘이 바깥을 향해 부채꼴(90°)을 냄: 방향이 정해지면 돌진 길 사이 가장자리로 둘씩 빠짐.',
              '[황소 매질] 줄 넷의 부채꼴(45°) + 괴조 둘의 돌진이 같이 터짐: 저마다 자기 것만 맞음.'
            ],
            seq: [
              { s: '열매', cast: '맹렬한 생명의 번성', by: AG, mv: S(PUT(['D1', 'D2', 'D3', 'D4'], [[-17, -27], [-28, -19], [-33, -7], [-21, -8]], NW), { T1: OB('E', [[-10, 5]])[0], T2: OB('E', [[-10, -7]])[0], H1: OB('E', [[8, 5]])[0], H2: OB('E', [[8, -7]])[0] }), face: 180, mk: [] },
              { s: '줄 · 유도', cast: '황소 후려치기', by: MN, mv: FM1, face: 180, mk: SUP, mkc: PUR },
              { s: '빠짐', cast: '황소 후려치기', by: MN, mv: FM2, face: 180, mk: SUP, mkc: PUR },
              { s: '같이', cast: '황소 매질', by: MN, face: 180, mk: SUP, mkc: PUR }
            ],
            roles: [['줄(예시) · 북동 안쪽 끝', '경감'], ['줄(예시) · 북동 바깥 끝', '경감'], ['줄(예시) · 남쪽 왼쪽 끝', ''], ['줄(예시) · 남쪽 오른쪽 끝', ''], ['유도 → 북쪽 가장자리', ''], ['유도 → 북쪽 가장자리', ''], ['유도 → 남쪽 가장자리', ''], ['유도 → 남쪽 가장자리', '']],
            sw: { 1: '줄이 어디서 왔는지 먼저 보고, 맞은편 발판으로 질주.', 2: '유도한 뒤 약 3초. 부채꼴과 돌진 길 둘 다 피하는 자리는 좁음.' },
            kp: ['줄 = 맞은편 미노 등 뒤', '줄 없음 = 바깥 유도 → 가장자리'] },

          { h: '흉포한 생명의 번성 = 이오 셋(줄 여덟) + 괴조 둘 → 정한 자리에 고정 + 탱커 둘 무적', en: 'Death\'s Harvest', cast: '흉포한 생명의 번성',
            d: [...DT(), ...EGG('눈', DEI, 1), ...EGG('비늘', [NW, NE], 1, 1, 3), ...MANY(IO, DEI, 7, IOC, 2, 4), ...MANY(BD, [NW, NE], 8, BDC, 2, 4), ...DEE.map(r => TE(IO + '#2', r, DEI[1], DEP[r], 2, 4, '#5aa0ff')), ...DPS.map(r => TE(IO + '#3', r, DEI[2], DEP[r], 2, 4, '#5aa0ff')), ZC(SO, PR, 3, 'warn'), LINEF(NW, 90, 3, 'warn'), LINEF(NE, 210, 3, 'warn'),
              ...DEE.map(r => LINEF(DEI[1], hd(DEI[1], DEP[r]), 4, 'bad', 4, { ok: [r, 'T1', 'T2'] })), ...DPS.map(r => LINEF(DEI[2], hd(DEI[2], DEP[r]), 4, 'bad', 4, { ok: [r] })), ZC(SO, PR, 4), LINEF(NW, 90, 4), LINEF(NE, 210, 4)],
            cap: '이오 하나는 줄 없이 발판 전체(정전기 달) · 다리 위 이오 둘은 줄 넷씩(정전기 길: 폭 8m 직선) · 괴조 둘은 다리 방향 돌진 → 이오가 있는 발판(그림은 남쪽)을 기준으로 모두 같은 자리에 고정하면 어느 줄이 붙어도 겹치지 않음: 북동 발판 = H1 D1 D3 · 북서 발판 = H2 D2 D4 · 탱커 둘 = 이오가 없는 다리(그림은 서쪽)에서 이오 발판 쪽에 붙어 무적 · 줄 대상과 방향은 예시',
            steps: [
              '[흉포한 생명의 번성] 눈 셋 + 비늘 둘: 눈이 발판 위에 있는 곳(예시 남쪽)을 기준으로 삼아 나머지 두 발판으로.',
              '[기술 전조] 다리 위 이오 둘이 모두에게 줄을 붙임: H1 D1 D3 = 북동 · H2 D2 D4 = 북서 · 탱커 둘 = 이오가 없는 서쪽 다리로 고정.',
              '[기술 대비] 발판 전체와 돌진 길을 확인하고 자리에서 멈춤: 탱커 둘은 무적기를 씀.',
              '[정전기 길] 줄 여덟의 직선(폭 8m) + 정전기 달 + 괴조 충돌: 정한 자리라 자기 것만 맞음 · 탱커는 무적으로 버팀.'
            ],
            seq: [
              { s: '열매', cast: '흉포한 생명의 번성', by: AG, mv: S(PUT(['H1', 'D3', 'D1'], [[20, 14], [20, -16], [-20, -16]], NE), PUT(['H2', 'D2', 'D4'], [[-20, 14], [20, -16], [-20, -16]], NW), { T1: [-20, 6], T2: [-32, 2] }), face: 180, mk: [] },
              { s: '줄 · 고정', cast: '정전기 길', by: IO, mv: DEP, face: 180, mk: [] },
              { s: '무적', face: 180, mk: ['T1', 'T2'], mkc: BLU },
              { s: '같이', cast: '정전기 길', by: IO, face: 180, mk: ['T1', 'T2'], mkc: BLU }
            ],
            roles: [['서쪽 다리(예시)', '무적'], ['서쪽 다리(예시)', '무적'], ['북동 아래 바깥', ''], ['북서 아래 바깥', ''], ['북동 위 안쪽', ''], ['북서 위 안쪽', ''], ['북동 위 바깥', ''], ['북서 위 바깥', '']],
            sw: { 1: '줄이 어디서 왔든 자리를 바꾸지 않기.', 2: '무적이 늦으면 직선 여럿에 겹쳐 맞아 쓰러짐.' },
            kp: ['이오 발판 기준 고정 자리', '탱커 둘 = 무적'] },

          { h: '난폭한 생명의 번성 = 이오 하나(줄 넷) + 미노 둘 + 괴조 둘(모두 줄)', en: 'War\'s Harvest', cast: '난폭한 생명의 번성',
            d: [...DT(), ...EGG('눈', [NE], 1), ...EGG('이빨', WRM, 1, 1, 1), ...EGG('비늘', [NW, SO], 1, 1, 3), { b: IO, xy: NE, r: 8, c: IOC, sq: 2, gq: 4, out: 'fade' }, ...MANY(MN, WRM, 8, MNC, 2, 4), ...MANY(BD, [NW, SO], 8, BDC, 2, 4),
              ...DPS.map(r => TE(IO, r, NE, WRP[r], 2, 4, '#5aa0ff')), TE(MN, 'T1', WRM[0], WRP.T1, 2, 4, PUR), TE(MN + '#2', 'T2', WRM[1], WRP.T2, 2, 4, PUR), TE(BD, 'H1', NW, WRP.H1, 2, 4, '#ff9a40'), TE(BD + '#2', 'H2', SO, WRP.H2, 2, 4, '#ff9a40'),
              ...DPS.map(r => LINEF(NE, hd(NE, WRP[r]), 4, 'bad', 4, { ok: [r] })), CQ(WRM[0], hd(WRM[0], WRP.T1), 45, 225, 4, 'bad', 4, { ok: ['T1'] }), CQ(WRM[1], hd(WRM[1], WRP.T2), 45, 225, 4, 'bad', 4, { ok: ['T2'] }), LINEF(NW, hd(NW, WRP.H1), 4, 'bad', 4, { ok: ['H1'] }), LINEF(SO, hd(SO, WRP.H2), 4, 'bad', 4, { ok: ['H2'] })],
            cap: '여덟 모두 줄 → 이오 줄 넷 = 이오 발판(그림은 북동)에서 바깥쪽 반원 산개 · 미노 줄 둘 = 미노에서 곧게 뻗은 방향의 발판 바깥 끝까지(줄이 보라색이 안 돼도 경감을 겹치면 버팀) · 괴조 줄 둘 = 자기 괴조 발판의 옆쪽에서 미노 부채꼴 밖으로 + 넉백 저항 · 미노 줄에는 무적 · 경감을 넣고 불안하면 탱커 리미트 브레이크 · 줄 대상은 예시',
            steps: [
              '[난폭한 생명의 번성] 눈 하나 · 이빨 둘(다리) · 비늘 둘: 눈이 있는 발판(예시 북동)과 다리를 확인.',
              '[기술 전조] 모두에게 줄이 붙음: 이오 = 딜러 넷 · 미노 = 탱커 둘 · 괴조 = 힐러 둘(예시).',
              '[기술 대비] 줄마다 정한 자리로: 이오 줄은 북동 발판 바깥쪽 산개 · 미노 줄은 북서 · 남쪽 발판 바깥 끝까지 곧게 · 괴조 줄은 자기 괴조 옆쪽으로.',
              '[황소 매질] 부채꼴 둘 · 정전기 길 넷 · 돌풍 충돌 둘이 같이 터짐: 미노 줄은 경감 · 괴조 줄은 넉백 저항으로 자기 것만 맞음.'
            ],
            seq: [
              { s: '열매', cast: '난폭한 생명의 번성', by: AG, mv: S(PUT(['D1', 'D2', 'D3', 'D4'], [[14, 14], [-14, -16], [18, 0], [4, -20]], NE), { T1: at(NW, [-16, 0]), H1: at(NW, [6, -22]), T2: at(SO, [6, 18]), H2: at(SO, [-20, -1]) }), face: 180, mk: [] },
              { s: '줄', cast: '황소 매질', by: MN, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '자리', mv: WRP, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '같이', cast: '황소 매질', by: MN, kb: { from: C0, d: 1, resist: R8 }, face: 180, mk: ['T1', 'T2'], mkc: PUR }
            ],
            roles: [['미노 줄(예시) · 북서 바깥 끝', '무적 · 경감'], ['미노 줄(예시) · 남쪽 바깥 끝', '무적 · 경감'], ['괴조 줄(예시) · 북서 위', '넉백 저항'], ['괴조 줄(예시) · 남쪽 왼쪽', '넉백 저항'], ['이오 줄(예시) · 남쪽 끝', ''], ['이오 줄(예시) · 북쪽 끝', ''], ['이오 줄(예시) · 동쪽 끝', ''], ['이오 줄(예시) · 북동 끝', '']],
            sw: { 2: '미노 줄이 조금이라도 짧아지면 버티지 못함.', 3: '괴조 줄은 저항이 없으면 떨어짐.' },
            kp: ['미노 = 곧게 끝까지 + 경감', '괴조 = 옆쪽 + 저항'] },

          { h: '생명의 광망 → 헤미테오스 홀리가 + 큰가지 앞 → 옆 → 생명의 광망 둘 → 생명의 극광 = 격노', en: 'Spark of Life · Hemitheos\'s Holy III · Bough of Attis · Light of Life', cast: '생명의 극광',
            d: [...DT(), ...FRT(2, 'warn'), SHR('H1', HOL.H1, 3), SHR('H2', HOL.H2, 3), ...FRT(3), ...ARM(-1, 4, 'warn'), ...ARW(-1, 4, 5), ...ARM(-1, 5)],
            cap: '마무리 순서: 생명의 광망(전체 + 출혈) → 힐러 둘 쉐어(헤미테오스 홀리가) + 큰가지 앞 = 남쪽 발판에서 좌우로 넷씩 → 화살표 반대쪽 북쪽 발판(그림은 동쪽 팔이라 북서) → 생명의 광망 둘 → 생명의 극광(시전 10초)이 끝나면 전멸 → 그 전에 처치',
            steps: [
              '[생명의 광망] 전체 피해 + 출혈: 남쪽 발판에 모여 치유.',
              '[기술 전조] 팔을 당김 = 앞쪽 위험 + 힐러 둘에게 쉐어 표식: 남쪽 발판에서 1조 왼쪽 · 2조 오른쪽으로.',
              '[헤미테오스 홀리가] 넷씩 쉐어(반지름 6m) + 아티스의 큰가지 앞쪽 원 둘: 남쪽 발판이라 쉐어만 맞음.',
              '[기술 전조] 이번에는 동쪽 팔 앞에 화살표(예시): 화살표가 없는 북서 발판으로 다리를 건넘.',
              '[아티스의 큰가지] 북동 · 남쪽 발판을 쓸고 지나감: 북서 발판이라 무사.',
              '[생명의 광망] 전체 피해가 두 번 이어짐: 남은 경감 · 치유를 모두 씀.',
              '[생명의 극광] 시전이 끝나면 전멸: 그 전에 처치.'
            ],
            seq: [
              { s: '전체', cast: '생명의 광망', by: AG, mv: ALL8(SO), face: 180, tint: FLASH, mk: [] },
              { s: '쉐어 준비', cast: '헤미테오스 홀리가', by: AG, mv: HOL, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '쉐어 · 앞', cast: '헤미테오스 홀리가', by: AG, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '화살표', cast: '아티스의 큰가지', by: AG, mv: ALL8(NW), face: 180, mk: [] },
              { s: '쓸기', cast: '아티스의 큰가지', by: AG, face: 180, mk: [] },
              { s: '두 번', cast: '생명의 광망', by: AG, face: 180, tint: FLASH, mk: [] },
              { s: '격노', cast: '생명의 극광', by: AG, face: 180, tint: { c: '#fff0a0', a: 0.34 }, mk: [] }
            ],
            roles: [['왼쪽 쉐어', ''], ['오른쪽 쉐어', ''], ['왼쪽 쉐어 대상', ''], ['오른쪽 쉐어 대상', ''], ['왼쪽 쉐어', ''], ['오른쪽 쉐어', ''], ['왼쪽 쉐어', ''], ['오른쪽 쉐어', '']],
            sw: { 5: '두 번째 광망을 버티면 남은 것은 처치뿐.' },
            kp: ['남쪽 좌우 쉐어', '격노 전 처치'] }
        ] }
    ])),
    GL: [
      ['생명의 열매 무늬', '무엇?', '눈 = 이오 · 비늘 = 괴조 · 이빨 = 미노타우로스.'],
      ['마법각인', '어떻게?', '바람 숫자 순서에 산개 · 나머지 순서에는 쉐어.'],
      ['열매 ② 넉백', '어디?', '1조 북서 · 2조 북동으로 밀리고 힐러 둘은 저항으로 남쪽.'],
      ['연옥의 마법각인', '어디?', 'Ⅰ 북서 → Ⅱ 북동(+전체) → Ⅲ 북서 → Ⅳ 북동 → 북서에서 전체.'],
      ['맹렬', '어떻게?', '줄 = 맞은편 미노 등 뒤 · 줄 없음 = 괴조 없는 발판 바깥 유도.'],
      ['흉포', '어떻게?', '이오 발판 기준 고정 자리 · 탱커 둘 무적.'],
      ['난폭', '어떻게?', '이오 줄 산개 · 미노 줄 곧게 끝까지 · 괴조 줄 옆쪽 + 저항.']
    ],
    EV: [
      ['pd7s0', 13, '생명의 광망', 'aoe', null, 0, 2],
      ['pd7s0', 26, '산개 에어로라', 'tb', 'T1', 0, 4],
      ['pd7s1', 92, '산개 에어로라', 'tb', 'T1', null, 0],
      ['pd7s1', 103, '생명의 광망', 'aoe', null, null, 0],
      ['pd7s1', 157, '산개 에어로라', 'tb', 'T1', null, 0],
      ['pd7s2', 258, '산개 에어로라', 'tb', 'T1', null, 0],
      ['pd7s2', 324, '산개 에어로라', 'tb', 'T1', null, 0],
      ['pd7s2', 363, '생명의 광망', 'aoe', null, null, 0],
      ['pd7s3', 430, '생명의 극광', 'big', null, 1, 4],
      ['pd7s3', 461, '생명의 극광', 'big', null, 2, 5],
      ['pd7s4', 594, '황소 매질', 'tb', 'T1·T2', 2, 4],
      ['pd7s4', 607, '생명의 광망', 'aoe', null, 3, 1],
      ['pd7s4', 643, '생명의 광망', 'aoe', null, 3, 6],
      ['pd7s4', 656, '생명의 광망', 'aoe', null, 3, 6]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '연옥편 영웅 3층 새로 씀(효월 레이드 · 최소 아이템 레벨 610). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 877 마의 전당 판데모니움: 연옥편(영웅) 3 · 아그디스티스(BNpcName 11374) · 생명의 열매(11375~11377) · 덜 자란 이오(11378) · 덜 자란 스팀팔로스 괴조(11379) · 덜 자란 미노타우로스(11380) · 생멸의 가지(780C · 780D 원 20m) · 아티스의 뿌리(780E · 780F) · 생명의 열매(7810 · 7811) · 정전기 달(7812 원 10m) · 정전기 길(7813 · 7814 직선 폭 8m) · 괴조 충돌(7815 직선 폭 8m) · 돌풍 충돌(7816 직선 폭 8m) · 황소 매질(7817 부채꼴 45°) · 황소 후려치기(7818 · 7819 부채꼴 90°) · 마법각인 생성(781A) · 헤미테오스 에어로가(781B 원 7m) · 헤미테오스 홀리가(781C · 783A · 783B 원 6m) · 연옥의 마법각인 생성(781E) · 헤미테오스 토네이도(781F 원 25m) · 헤미테오스 글레어가(7820 도넛 5~30m) · 아티스의 큰가지(7821~7827) · 헤미테오스 글레어(7828~782A 원 6m) · 아티스의 빛방울(782B) · 폭발(782C 원 5m) · 대폭발(782D) · 아티스의 칼날잎(782E~7830 원 7m) · 헤미테오스 홀리(7831 · 7832 원 6m) · 헤미테오스 에어로쟈(7833 · 7834 · 7A0B 넉백 16m) · 산개 에어로라(7835 · 7837 원 8m) · 집합 에어로라(7836 · 7838 원 6m) · 생명의 광망(7839) · 생명의 극광(783F · 78E2) · 다중 시전(79F5) · 맹렬한 생명의 번성(7A4F) · 흉포한 생명의 번성(7A50) · 난폭한 생명의 번성(7A51) · 바람의 마법각인(Status 3308 · 3397) · 성스러운 마법각인(3309 · 3398) · 바람의 이중각인(3310 · 3391~3393) · 성스러운 이중각인(3311 · 3394~3396).'
      + ' 자료: 영문 위키(영웅 기술 설명 · 대처) · 공개 타임라인(cactbot p7s) · 공개 모듈(BossmodReborn P7SAgdistis 발판 · 다리 · 장판 크기 · 순서) · 일본 공략(자리 그림: 열매 1~7 · 각인 · 번성 셋).'
      + ' 확인 못 함: 한섭 파티가 쓰는 징 · 자리(그림 자리는 일본 공략 그림을 따른 예시) · 칼날잎 세 방향의 정확한 각도(때마다 다름) · 각인을 누가 먼저 받는지(예시) · 괴조와 이오 자리(때마다 다름) · 미노 줄이 보라색이 되는 정확한 거리 · 열매 7에서 다리가 다시 생기는 정확한 시각 · 넓은 바닥 넉백에 넉백 저항이 듣는지.'
      + ' 엔진 바람: 발판 · 다리가 사라지는 장면(gq) · 보스 팔을 당기고 뻗는 모습 · 각인 숫자(Ⅰ~Ⅳ) 보이기.'
  });
})();
