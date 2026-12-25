/* notes-ew-p9.js — 마의 전당 판데모니움: 천옥편 1 + 천옥편(영웅) 1 (코퀴토스)
 * 열쇠 pdn9 · pdns9 · 페이즈 pd9n0~pd9n3 · pd9s0~pd9s5 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 936 · 937 · BNpcName 12369 코퀴토스 · 12370 코퀴토스의 환영 · 12371 번개 구체 · 12372 혜성 · 12449 불 구체 · 12450 얼음 구체
 *       · Action 8115~8192 · 81BB · 820B~8239 · 86E1~86E5 · 878E~8796 한글 이름 · 범위) · 영문 위키(기술 설명 · 순서)
 *       · 공개 타임라인(cactbot p9n · p9s) · 공개 모듈(BossmodReborn P9N · P9S 자리 · 크기) · 한국어 공략표 · 글(징 · 자리)
 * 지형: 반지름 20m 둥근 바닥 → 반지름 100(1m = 5).
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const KK = '코퀴토스', KKC = '#7f96b8', CM = '혜성', CMC = '#8a7a6a', FS = '불 구체', IS = '얼음 구체', BL = '번개 구체', WL = '융기', VT = '대소용돌이';
  const MG = '마법사', FG = '격투가', BT = '야수', MX = '혼합';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff9a50', a: 0.17 }, DARK = { c: '#5a3a80', a: 0.2 }, TBC = '#e0503a', ORA = '#e0902a', BLU = '#3a9ad8', PUR = '#8a5ad8', GRN = '#4aa870', YEL = '#d8a020';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0];
  const S = (...o) => Object.assign({}, ...o);
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  // 시작 자리를 안 적은 카드(start: 0)는 첫 장면 자리로 두고 chain 이 앞 카드 끝 자리에서 이어 줌
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return PH; };
  const MANY = (n, pts, r, c, sq, gq, o = {}, off = 0) => pts.map((p, i) => Object.assign({ b: NM(n, i + off), xy: p, r, c }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, i + off ? { nl: 1 } : {}, typeof o === 'function' ? o(i) : o));
  const BOSS = (md, xy = C0, o = {}) => Object.assign({ b: KK, xy, r: 10, c: KKC }, md ? { md } : {}, o);
  const FORM = m => ({ [KK]: m });
  const FLOOR = [{ z: 'donut', xy: C0, r1: 98, r2: 100.4, k: 'bad', c: '#7aa8e8', env: 1 }, DN(C0, 69.4, 70.6, 0, 'shade'), DN(C0, 39.4, 40.6, 0, 'shade')];
  const MARKS = [{ m: 'A', xy: P(0, 56) }, { m: 'B', xy: P(90, 56) }, { m: 'C', xy: P(180, 56) }, { m: 'D', xy: P(270, 56) }, { m: '1', xy: P(45, 56) }, { m: '2', xy: P(135, 56) }, { m: '3', xy: P(225, 56) }, { m: '4', xy: P(315, 56) }];
  const D0 = (md, xy, o) => [...FLOOR, BOSS(md, xy, o), ...MARKS];
  const TE = (a, b, pa, pb, sq, gq, c = '#ffb040') => ({ te: [pa, pb], teP: [a, b], c, sq, gq });
  // 카드 마무리(모든 카드에 한 번): ① 걷는 길이 보스 · 쫄 몸(r 7 이상)을 뚫으면 둘레를 돌아가는 경로점을 넣음 ② 경기장 밖으로 넘치는 장판은 clip:1 로 자름(사람을 따라다니는 원은 그 장면의 사람 자리에서)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) || (v[0] && v[0].at) ? v.map(x => pts(x)[0]) : [v.pol ? P(v[0], v[1]) : v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - (A.w || 64), Math.abs(p[1]) - (A.h || 96)) : Math.hypot(p[0], p[1]) - 100;
      const U = d.filter(o => o && o.b && (o.r || 11) >= 7 && !o.on && end(o)).map(o => ({ n: String(o.b), p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
      const unit = k => U.find(u => u.n === k);
      const go = (a, b, obs, dep) => { if (dep > 4) return [b]; let hit = null; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 16) return [b];
        obs.forEach(O => { const R = Math.min(O.r + 5, dist(a, O.c) - 0.5, dist(b, O.c) - 0.5); if (R < O.r * 0.75) return;
          const t = Math.max(0, Math.min(1, ((O.c[0] - a[0]) * dx + (O.c[1] - a[1]) * dy) / L2)), q = [a[0] + dx * t, a[1] + dy * t], D = dist(q, O.c); if (t > 0.01 && t < 0.99 && D < R - 0.6 && (!hit || t < hit.t)) hit = { O, R, t, q, D }; });
        if (!hit) return [b];
        const L = Math.sqrt(L2), n = hit.D < 0.5 ? [-dy / L, dx / L] : [(hit.q[0] - hit.O.c[0]) / hit.D, (hit.q[1] - hit.O.c[1]) / hit.D], at = s => [+(hit.O.c[0] + n[0] * s).toFixed(1), +(hit.O.c[1] + n[1] * s).toFixed(1)];
        const w = [1.14, -1.14, 1.7, -1.7].map(k => at(hit.R * k)).find(w => out(w) <= -5 && !obs.some(O => O !== hit.O && dist(w, O.c) < O.r)) || at(hit.R * 1.14); return [...go(a, w, obs, dep + 1), ...go(w, b, obs, dep + 1)]; };
      Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = end(v); });
      (c.seq || []).forEach((f, j0) => { const j = j0 + 1, live = U.filter(u => u.sq <= j && u.gq >= j), obs = live.map(u => ({ c: u.p, r: u.r }));
        Object.entries(f.bm || {}).forEach(([k, v]) => { const u = unit(k), q = u && end(v); if (q) { u.p = q; if (live.includes(u)) obs.push({ c: q, r: u.r }); } });
        const mv = {}; let ch = 0;
        Object.entries(f.mv || {}).forEach(([r, v]) => { mv[r] = v; const q = pts(v); if (!q.length) return; const a = cur[r]; cur[r] = q[q.length - 1]; if (!a || f.hop || f.slide || (v.to !== undefined && (v.hop || v.slide || v.split))) return;
          const way = []; let s = a; q.forEach(b => { way.push(...go(s, b, obs, 0)); s = b; }); if (way.length === q.length) return; ch = 1; mv[r] = v.to !== undefined ? Object.assign({}, v, { to: way }) : way; });
        if (ch) f.mv = mv;
        [].concat(f.kb || []).forEach(K => { if (!K) return; const fr = K.from !== undefined ? K.from : f.by, s = typeof fr === 'string' ? cur[fr] || (unit(fr) || {}).p || [0, 0] : end(fr) || [0, 0], no = [].concat(K.resist || []);
          (K.who && K.who !== '*' ? [].concat(K.who) : Object.keys(cur)).forEach(r => { const q = cur[r]; if (!q || no.includes(r) || r === fr) return; const L = dist(q, s) || 1; if (K.r != null && L > K.r) return;
            const u = K.dir != null ? [Math.sin(K.dir * Math.PI / 180), -Math.cos(K.dir * Math.PI / 180)] : [(q[0] - s[0]) / L, (q[1] - s[1]) / L]; let n = K.d != null ? +K.d : 20; if (n < 0) n = -Math.min(-n, Math.max(0, L - 4));
            const to = n => [q[0] + u[0] * n, q[1] + u[1] * n]; if (K.wall !== false) while (n > 0 && out(to(n)) > -5) n -= 1; cur[r] = to(n).map(x => +x.toFixed(1)); }); });
        AT[j] = Object.assign({}, cur); });
      d.forEach(o => { if (!o || !o.z || o.clip || o.k === 'shade' || o.k === 'lit' || o.rot || o.path || o.aim || o.chase) return;
        const s = o.sq == null ? 1 : +o.sq, who = o.on && AT[s] && AT[s][o.on]; if (o.on && !(who && (o.z === 'c' || o.z === 'donut'))) return;
        if (o.on) for (let k = s; k <= Math.min(AT.length - 1, o.gq == null ? 99 : o.gq); k++) if (dist(AT[k][o.on], who) > 1) return; // 도중에 자리가 바뀌면 자르지 않음
        const p = who || end(o); if (o.z === 'c' && !(p && out(p) + o.r > 3)) return; if (who) { o.xy = who; delete o.at; } o.clip = 1; }); }));
    return PH; };
  // 바닥 밖으로 넘치는 큰 원은 가장자리에서 자름
  const BIG = (xy, r, sq, k = 'bad', gq, o = {}) => ZC(xy, r, sq, k, gq, Object.assign({ clip: 1 }, o));

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · Anabaseios: The Ninth Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Anabaseios:_The_Ninth_Circle_(Savage)', '기술 설명 · 페이즈별 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Anabaseios: The Ninth Circle', 'https://ffxiv.consolegameswiki.com/wiki/Anabaseios:_The_Ninth_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p9s' : 'p9n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p9s' : 'p9n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P9SKokytos' : 'P9NKokytos'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 자리 · 순서'],
    ...(savage ? [['한국어 공략표(천옥편)', 'https://docs.google.com/spreadsheets/d/1KOZshw1dRTlGvqxPqYrfIgQuDiOc_vcbdanWjFmGNa0', '기믹별 자리 그림 · 처리 순서'], ['한국어 공략 글(천옥편 영웅 1층)', 'https://www.inven.co.kr/board/ff14/4338/7020', '한국 파티가 쓰는 산개 · 짝 · 우선순위']] : [])
  ];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [0, -30], T2: [20, -28], D1: [-26, 16], D2: [26, 16], H1: [-40, 38], H2: [40, 38], D3: [-14, 44], D4: [14, 44] };
  const MID = { T1: [0, -20], T2: [15, -15], D1: [-20, -4], D2: [21, 2], H1: [-15, 15], H2: [17, 16], D3: [-1, 23], D4: [-17, -17] };
  // 8방향: T1 북 · T2 남 · H1 서 · H2 동 · D3 북서 · D4 북동 · D1 남서 · D2 남동
  const CLK = d => ({ T1: P(0, d), D4: P(45, d), H2: P(90, d), D2: P(135, d), T2: P(180, d), D1: P(225, d), H1: P(270, d), D3: P(315, d) });
  // 고대 지열참 금: 긴 금 여덟(가운데에서 17m) 중 여섯 → 둘 · 짧은 금(8m) 둘 → 둘
  const LK1 = [...[0, 90, 180, 270, 135, 315].map(a => P(a, 85)), P(22.5, 40), P(202.5, 40)], LK2 = [P(45, 85), P(225, 85), P(112.5, 40), P(292.5, 40)];
  const CRACK = (sq, gq) => [...[0, 90, 180, 270, 135, 315].map(a => BQ(C0, P(a, 85), 2.4, sq, 'buf', gq, { c: '#ffc030' })), ...[22.5, 202.5].map(a => BQ(C0, P(a, 40), 2.4, sq, 'buf', gq, { c: '#ffc030' })), ...[45, 225].map(a => BQ(C0, P(a, 85), 2, sq, 'shade', gq, { c: '#6a6a78' })), ...[112.5, 292.5].map(a => BQ(C0, P(a, 40), 2, sq, 'shade', gq, { c: '#6a6a78' }))];
  const CRACK2 = (sq, gq) => [...[45, 225].map(a => BQ(C0, P(a, 85), 2.4, sq, 'buf', gq, { c: '#ffc030' })), ...[112.5, 292.5].map(a => BQ(C0, P(a, 40), 2.4, sq, 'buf', gq, { c: '#ffc030' }))];
  const L1 = (sq, k) => LK1.map(p => ZC(p, 40, sq, k)), L2 = (sq, k) => LK2.map(p => ZC(p, 40, sq, k));
  // 8명을 한 방향(각도 a) 가장자리에 부채꼴 두 줄로
  const FAN = (a, d0, d1, st = 9, L = R8) => Object.fromEntries(L.map((r, i) => [r, i < Math.ceil(L.length / 2) ? P(a + (i - (Math.ceil(L.length / 2) - 1) / 2) * st * d1 / d0, d0) : P(a + (i - Math.ceil(L.length / 2) - (Math.floor(L.length / 2) - 1) / 2) * st, d1)]));

  const DOT = (a, d0, d1, w0, w1, L) => ({ [L[0]]: P(a - w0, d0), [L[1]]: P(a + w0, d0), [L[2]]: P(a - w1, d1), [L[3]]: P(a + w1, d1) });
  const NES = S(DOT(47.5, 80, 92, 4.6, 4.4, ['T1', 'D4', 'D2', 'H2']), DOT(227.5, 80, 92, 4.6, 4.4, ['T2', 'D1', 'D3', 'H1'])), NSS = S(DOT(0, 74, 88, 6, 5, ['T1', 'D4', 'D3', 'H1']), DOT(180, 74, 88, 6, 5, ['T2', 'D1', 'D2', 'H2']));

  /* =========================== 일반 =========================== */
  const FIR = ['H1', 'D1', 'D2', 'H2'], FA = [-87, -29, 29, 87], NOF = ['T1', 'T2', 'D3', 'D4'];
  const FIRE = (d, base) => S(Object.fromEntries(FIR.map((r, i) => [r, P(FA[i], d)])), base);
  const SGRP = { T1: [-9, 34], T2: [9, 34], D3: [-7, 48], D4: [7, 48] }, SIN = { T1: [-8, 19], T2: [8, 19], D3: [-8, 32], D4: [8, 32] }, SRIM = { T1: [-10, 70], T2: [10, 70], D3: [-8, 84], D4: [8, 84] };
  const IN8 = CLK(26);
  const KB0 = CLK(36), KB1 = CLK(86);
  const LP = { T1: [-52, -8], D1: [-66, -8], H1: [-52, 8], D3: [-66, 8], T2: [52, -8], D2: [66, -8], H2: [52, 8], D4: [66, 8] };
  const NW4 = [P(315, 71), P(45, 71), P(135, 71), P(225, 71)];
  const CH4 = { D1: P(225, 80), D2: P(135, 80), D3: P(315, 80), D4: P(45, 80), T1: [0, -26], T2: [24, -8], H1: [-24, 10], H2: [6, 28] };
  const ROAR = { T1: P(0, 28), D4: P(30, 34), H2: P(90, 28), D2: P(150, 34), T2: P(180, 28), D1: P(210, 34), H1: P(270, 28), D3: P(330, 34) };
  const ROAR8 = { T1: P(0, 78), H2: P(90, 78), T2: P(180, 78), H1: P(270, 78), D4: P(45, 32), D2: P(135, 32), D1: P(225, 32), D3: P(315, 32) };
  const PILE = { T1: [0, 34], T2: [13, 38], H1: [-13, 38], H2: [0, 48], D1: [-13, 52], D2: [13, 52], D3: [-7, 63], D4: [7, 63] };
  const RAMP = { T1: P(315, 88), T2: P(45, 88), H1: P(190, 84), H2: P(170, 84), D1: P(199, 92), D2: P(161, 92), D3: P(180, 93), D4: P(180, 80) };
  const ROT = (o, a) => Object.fromEntries(Object.entries(o).map(([r, v]) => { const c = Math.cos(rad(a)), n = Math.sin(rad(a)); return [r, [r1(v[0] * c - v[1] * n), r1(v[0] * n + v[1] * c)]]; }));
  const HID = ROT({ T1: [-6.5, -79], T2: [6.5, -79], D1: [-18.5, -81], D2: [18.5, -81], H1: [-7, -92], H2: [7, -92], D3: [-19.5, -93], D4: [19.5, -93] }, 120);
  const CN = [P(120, 64), P(0, 80), P(240, 80)]; // 혜성 셋 (예시 자리)
  const SPHF = [P(315, 70), P(225, 70)], SPHI = [P(45, 70), P(135, 70)];
  const BLS = ROT({ T1: P(75, 34), T2: P(285, 34), D1: P(62, 78), D2: P(298, 78), H1: P(250, 72), H2: P(110, 72), D3: P(205, 62), D4: P(155, 62) }, 120);
  const PILW = Object.fromEntries(Object.entries(PILE).map(([r, v]) => [r, [v[0] - 48, v[1] - 48]]));
  const EMID = { T1: [72, -7], T2: [72, 7], D1: [84, -12], D2: [84, 12], H1: [60, 0], H2: [85, 0], D3: [96, -7], D4: [96, 7] }, WMID = Object.fromEntries(Object.entries(EMID).map(([r, v]) => [r, [-v[0], v[1]]]));

  H.add({
    key: 'pdn9', raid: '마의 전당 판데모니움: 천옥편 1', en: ['anabaseios: the ninth circle', 'p9n'], names: ['마의 전당 판데모니움: 천옥편 1', '천옥편 1층'], lv: 90,
    BC: { [KK]: KKC, [CM]: CMC, [FS]: '#ff7a2a', [IS]: '#5ac8f0', [VT]: '#4a9a8a' },
    ov: { title: '한눈에 보는 천옥편 1층', one: '코퀴토스. 영혼 포식으로 마법사 → 격투가 → 야수로 모습을 바꾸고, 모습마다 다른 기술을 쓰는 레이드',
      lines: ['**이중 시전** = 화면에 크게 번쩍인 쪽이 강해짐 · 불 = 원이 커짐 · 얼음 = 안전한 원이 작아짐', '**고대 지열참** = 넉백 뒤 빛이 달리는 금 끝이 터짐 → 빛이 없는 금 쪽', '**연속 돌려차기** = 원 또는 도넛 → 이름대로 앞 · 뒤 반쪽', '**황도 메테오** = 금 안 간 혜성 뒤에 숨었다가 바로 물러남', '**얼음불 소환** = 번쩍인 색의 구체가 크게 터짐 → 반대쪽'],
      wipe: '황도 메테오를 가려 줄 혜성 없이 맞음 · 산개 원 겹침',
      text: '코퀴토스 하나. 폭식의 전조 = 전체 · 영혼 포식 = 모습 바꾸기. 마법사: 파이가(커지는 산개) · 블리자가(작아지는 안전 원) · 이중 시전 · 전방위 마법. 격투가: 고대 지열참 · 고대 파쇄권(넷씩) · 천승권 · 연속 돌려차기. 야수: 대소용돌이 · 야수의 포효 · 마수 담즙 · 육중한 덮치기 · 게걸스러운 돌격 · 혜성 → 황도 메테오. 두 번째 바퀴는 얼음불 소환이 더해지고 그대로 반복.',
      flow: [['마법사', '파이가 · 블리자가', '이중 시전 · 전방위 마법', '#5a8ae0'], ['격투가', '지열참 · 파쇄권', '천승권 · 연속 돌려차기', '#d8553a'], ['야수', '소용돌이 · 포효 · 돌격', '혜성 → 황도 메테오', '#4aa870'], ['두 번째 바퀴', '얼음불 소환', '같은 순서로 반복', '#8a5ad8']] },
    PH: CUT(LINK([
      { id: 'pd9n0', name: '준비 · 추천 징 · 마법사', color: '#5a8ae0',
        wake: '반지름 20m 둥근 바닥. 보스는 거의 가운데에서 싸움. 영혼 포식 뒤 보스 몸의 색(파랑 = 마법사 · 빨강 = 격투가 · 초록 = 야수)으로 다음 기술을 알 수 있음.',
        cards: [
          { h: '준비 · 추천 징 · 폭식의 전조 = 전체 · 영혼 포식 = 모습 바꾸기', en: "Waymarks · Gluttony's Augur · Ravening", cast: '폭식의 전조',
            d: [...D0()],
            cap: '둥근 바닥(반지름 20m) · 추천 징(예시): A~D = 북동남서 · 1~4 = 대각(북동부터 시계 방향) · 보스 표적 원이 커서(반지름 9.5m) 근접은 원 안쪽까지 들어가도 됨 · 폭식의 전조 = 피할 수 없는 전체 · 영혼 포식 = 모습이 바뀜(파랑 마법사 · 빨강 격투가 · 초록 야수)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 대각(예시): T1은 북쪽 · 나머지는 보스 옆과 뒤로.',
              '[폭식의 전조] 피할 수 없는 전체 피해: 광역 치유.',
              '[영혼 포식] 보스가 영혼을 삼켜 파란 마법사 모습으로 바뀜: 여덟 모두 보스 가까이로 모여 다음 기술 준비.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(KK), face: 'T1', mk: [] },
              { s: '전체', cast: '폭식의 전조', by: KK, face: 'T1', tint: FLASH, mk: [] },
              { s: '마법사로', cast: '영혼 포식', by: KK, form: FORM(MG), mv: IN8, face: 'T1', tint: { c: '#4a8aff', a: 0.18 }, mk: [] }
            ],
            roles: [['북쪽에서 유지', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['전조 = 전체', '몸 색 = 다음 기술'] },

          { h: '파이가 = 표식 넷이 커지며 산개 · 블리자가 = 보스 둘레 작은 원만 안전', en: 'Fire III · Blizzard III', cast: '파이가',
            d: [...D0(MG), ...FIR.map((r, i) => ON(r, P(FA[i], 88), 30, 1, 'warn', 1)), ...FIR.map((r, i) => ON(r, P(FA[i], 88), 60, 2, 'bad', 2)), DN(C0, 70, 150, 3, 'warn', 3), DN(C0, 40, 150, 4)],
            cap: '파이가 = 무작위 넷에게 원 표식(6m) → 터지기 전에 12m로 커짐 → 표식 넷은 가장자리로 서로 멀리 · 나머지는 빈 쪽에 모임(그림은 표식 북쪽 · 나머지 남쪽 예시) · 블리자가 = 보스 둘레만 안전한 고리 → 안전한 원이 14m에서 8m로 작아짐 → 처음부터 보스에게 붙기',
            start: 0,
            steps: [
              '[파이가] 넷에게 원 표식(예시 H1 · D1 · D2 · H2): 북쪽 가장자리로 넓게 벌어지고 나머지는 남쪽으로.',
              '[파이가] 터지기 직전 반지름 12m로 커짐: 넉넉히 벌어져 있어 서로의 원에 닿지 않음.',
              '[블리자가] 바깥이 모두 위험한 고리: 처음 보이는 안전 원(14m)보다 더 안쪽, 보스 바로 옆까지 모임.',
              '[블리자가] 안전 원이 반지름 8m로 작아진 뒤 터짐: 보스에게 붙어 있어 무사.'
            ],
            seq: [
              { s: '원 표식', cast: '파이가', by: KK, mv: FIRE(88, SRIM), face: 'T1', mk: FIR, mkc: ORA },
              { s: '커진 원', cast: '파이가', by: KK, face: 'T1', mk: FIR, mkc: ORA },
              { s: '고리', cast: '블리자가', by: KK, mv: IN8, face: 'T1', mk: [] },
              { s: '작은 안전 원', cast: '블리자가', by: KK, face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: [] }
            ],
            roles: [['남쪽에 모임', '보스 옆'], ['남쪽에 모임', '보스 옆'], ['표식(예시)', '보스 옆'], ['표식(예시)', '보스 옆'], ['표식(예시)', '보스 옆'], ['표식(예시)', '보스 옆'], ['남쪽에 모임', '보스 옆'], ['남쪽에 모임', '보스 옆']],
            sw: { 1: '처음 보이는 작은 원만 믿고 가까이 서면, 커진 원이 겹쳐 함께 쓰러짐.', 3: '안전 원이 작아지니 바깥 선 근처에서 멈추면 맞음.' },
            kp: ['파이가 = 가장자리로 넓게', '블리자가 = 보스에게 붙기'] },

          { h: '이중 시전 = 파이가 + 블리자가를 함께 · 번쩍인 쪽만 강해짐', en: 'Dualspell', cast: '이중 시전',
            d: [...D0(MG), ...FIR.map((r, i) => ON(r, P(FA[i], 36), 30, 1, 'warn', 1)), DN(C0, 70, 150, 1, 'warn', 1), ...FIR.map((r, i) => ON(r, P(FA[i], 66), 60, 2, 'bad', 2)), DN(C0, 70, 150, 2), ...FIR.map((r, i) => ON(r, P(FA[i], 36), 30, 3, 'bad', 3)), DN(C0, 40, 150, 3)],
            cap: '넷에게 원 표식 + 보스 둘레만 안전한 고리가 동시에 · 시전이 끝나면 화면 가운데에 불 또는 얼음 그림이 크게 번쩍임 = 그쪽이 강해짐 · 불 강화 = 원 12m · 안전 원 14m → 안전 원 가장자리까지 벌어짐 · 얼음 강화 = 원 6m · 안전 원 8m → 보스 곁에서 좁게 벌어짐',
            start: 0,
            steps: [
              '[이중 시전] 넷에게 원 표식 + 바깥 고리: 표식은 북쪽 반 · 나머지는 남쪽 반으로 갈라져 보스 가까이.',
              '[파이가] 불 그림이 번쩍이면 원이 12m로 커짐: 안전 원(14m) 선 바로 안까지 벌어짐.',
              '[블리자가] 얼음 그림이 번쩍이면 안전 원이 8m로 작아짐(예시): 보스 곁에서 6m 원만 안 겹치게.'
            ],
            seq: [
              { s: '둘 다 준비', cast: '이중 시전', by: KK, mv: FIRE(36, SIN), face: 'T1', mk: FIR, mkc: ORA },
              { s: '불 강화', cast: '파이가', by: KK, mv: FIRE(66, { T1: [-9, 40], T2: [9, 40], D3: [-8, 54], D4: [8, 54] }), face: 'T1', tint: FLASH, mk: FIR, mkc: ORA },
              { s: '얼음 강화', cast: '블리자가', by: KK, mv: FIRE(36, SIN), face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: FIR, mkc: ORA }
            ],
            roles: [['남쪽 반', ''], ['남쪽 반', ''], ['표식(예시)', ''], ['표식(예시)', ''], ['표식(예시)', ''], ['표식(예시)', ''], ['남쪽 반', ''], ['남쪽 반', '']],
            sw: { 2: '불일 때처럼 멀리 벌어지면 작아진 안전 원 밖이라 맞음.' },
            kp: ['불 번쩍 = 넓게', '얼음 번쩍 = 좁게'] },

          { h: '전방위 마법 = 전체 + 지속 피해 → 영혼 토출', en: 'Global Spell · Disgorge', cast: '전방위 마법',
            d: [...D0(MG)],
            cap: '전방위 마법 = 피할 수 없는 전체 피해 + 이어지는 지속 피해 → 맞은 뒤에도 치유를 이어 감 · 영혼 토출 = 삼킨 영혼을 뱉고 원래 모습으로 돌아옴 → 바로 다음 영혼 포식',
            start: 0,
            steps: [
              '[전방위 마법] 전체 피해 뒤 지속 피해가 남음: 가운데로 모여 광역 치유를 이어 감.',
              '[영혼 토출] 삼킨 영혼을 뱉고 원래 모습으로: 제자리로 돌아가 격투가를 준비.'
            ],
            seq: [
              { s: '전체 + 지속', cast: '전방위 마법', by: KK, mv: MID, face: 'T1', tint: DARK, mk: [] },
              { s: '원래 모습', cast: '영혼 토출', by: KK, form: FORM(''), mv: HOME, face: 'T1', mk: [] }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', '지속 치유'], ['광역 치유', '지속 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['맞은 뒤에도 치유'] }
        ] },

      { id: 'pd9n1', name: '격투가', color: '#d8553a',
        wake: '영혼 포식 뒤 보스 몸이 붉어지면 격투가. 넉백 · 반쪽 발차기처럼 움직여서 피하는 기술이 많음.',
        cards: [
          { h: '고대 지열참 = 가운데 원 + 넉백 10m → 빛이 달린 금 끝이 두 번 터짐', en: 'Archaic Rockbreaker · Shockwave', cast: '고대 지열참',
            d: [...D0(FG), ZC(C0, 30, 1), ...CRACK(2, 3), ...L1(3, 'bad'), ...CRACK2(4, 4), ...L2(4, 'bad')],
            cap: '가운데 원(6m)을 피해 바로 바깥에 섬 → 충격파 = 가운데에서 10m 넉백 · 바닥에 금이 생기고 그중 몇 개에 빛이 달림 → 빛이 멈춘 끝(8m 원)이 먼저 터지고, 5초쯤 뒤 나머지 금의 끝이 터짐 → 처음에는 빛 없는 금 옆 · 다음에는 이미 터진 쪽 · 금의 방향은 때마다 다름(그림은 예시)',
            start: 0,
            steps: [
              '[고대 지열참] 격투가로 바뀐 보스 발밑에 원(6m): 원 바로 바깥에 동그랗게 둘러섬.',
              '[충격파] 가운데에서 10m 밀려남: 원 가까이에서 밀려 바닥 안에 멈춤 · 금 몇 개에 빛이 달림.',
              '[고대 지열참] 빛이 닿은 금 끝이 먼저 터짐(8m): 빛이 없던 북동 · 남서 가장자리로(예시).',
              '[고대 지열참] 남은 금 끝이 터짐: 이미 터진 북 · 남 가장자리로 옮김.'
            ],
            seq: [
              { s: '가운데 원', cast: '고대 지열참', by: KK, form: FORM(FG), mv: KB0, face: 'T1', mk: [] },
              { s: '넉백', cast: '충격파', by: KK, kb: { from: C0, d: 50, arrow: true }, face: 'T1', mk: [] },
              { s: '첫 금 끝', cast: '고대 지열참', by: KK, mv: NES, face: 0, mk: [] },
              { s: '둘째 금 끝', cast: '고대 지열참', by: KK, mv: NSS, face: 'T1', mk: [] }
            ],
            roles: RL(),
            sw: { 1: '너무 바깥에서 밀리면 바닥 끝까지 감.', 2: '빛이 달린 금 옆에 서 있으면 첫 폭발에 맞음.' },
            kp: ['원 바로 바깥 → 넉백', '빛 없는 금 옆 → 터진 자리'] },

          { h: '고대 파쇄권 = 힐러 둘에게 넷씩 쉐어 · 천승권 = 탱커 강한 공격', en: 'Archaic Demolish · Ascendant Fist', cast: '고대 파쇄권',
            d: [...D0(FG), ON('H1', LP.H1, 30, 1, 'buf', 1, { c: ORA }), ON('H2', LP.H2, 30, 1, 'buf', 1, { c: ORA }), ZC([0, -34], 9, 3, 'bad', 3, { c: TBC, ok: ['T1'] })],
            cap: '고대 파쇄권 = 힐러 둘에게 쉐어 원(6m) → 왼쪽 · 오른쪽으로 넷씩 나눠 맞음 · 폭식의 전조 = 전체 · 천승권 = 적개심 1위에게 아주 강한 공격(한 사람만 맞음) → 경감',
            start: 0,
            steps: [
              '[고대 파쇄권] 힐러 둘에게 쉐어 원(6m): H1과 서쪽에 넷 · H2와 동쪽에 넷.',
              '[폭식의 전조] 피할 수 없는 전체 피해: 광역 치유.',
              '[천승권] 적개심 1위 T1에게 아주 강한 공격: 경감 · 나머지는 보스 옆과 뒤로.'
            ],
            seq: [
              { s: '넷씩 쉐어', cast: '고대 파쇄권', by: KK, mv: LP, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '전체', cast: '폭식의 전조', by: KK, face: 0, tint: FLASH, mk: [] },
              { s: '탱버', cast: '천승권', by: KK, mv: S(HOME, { T1: [0, -34] }), face: 'T1', aggro: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['서쪽 쉐어', '탱버 경감'], ['동쪽 쉐어', ''], ['서쪽 · 표식', 'T1 회복'], ['동쪽 · 표식', 'T1 회복'], ['서쪽 쉐어', ''], ['동쪽 쉐어', ''], ['서쪽 쉐어', ''], ['동쪽 쉐어', '']],
            sw: { 0: '한쪽이 셋 이하면 피해가 아주 큼.' },
            kp: ['힐러마다 넷씩', '천승권 = 탱커 경감'] },

          { h: '전방 / 후방 연속 돌려차기 = 도넛 또는 원 → 이름대로 앞 · 뒤 반쪽', en: 'Front / Rear Combination · Swinging Kick', cast: '전방 연속 돌려차기',
            d: [...D0(FG), DN(C0, 40, 100, 1), CQ(C0, 0, 180, 200, 2), ZC(C0, 60, 3), CQ(C0, 180, 180, 200, 4)],
            cap: '첫 공격은 바닥에 보임: 바깥쪽 돌려차기 = 보스 둘레 8m 안만 안전 / 안쪽 돌려차기 = 보스 둘레 12m 원 → 이어서 후려차기 = 이름대로 보스 앞 또는 뒤 반쪽 전체(바닥 표시 짧음) → 전방이면 뒤로 · 후방이면 앞으로 · 그림은 보스가 북쪽을 봄',
            start: 0,
            steps: [
              '[전방 연속 돌려차기] 도넛(바깥쪽 돌려차기) 표시: 보스 뒤쪽 바로 옆 8m 안으로.',
              '[후려차기] 「전방」이라 보스 앞(북) 반쪽 전체: 뒤에 있어 무사.',
              '[후방 연속 돌려차기] 다른 때 원(안쪽 돌려차기 12m) 표시: 보스 앞쪽으로 12m 밖까지.',
              '[후려차기] 「후방」이라 보스 뒤(남) 반쪽 전체: 앞에 있어 무사.'
            ],
            seq: [
              { s: '도넛', cast: '전방 연속 돌려차기', by: KK, mv: { T1: [-26, 8], T2: [26, 8], D1: [-20, 20], D2: [20, 20], H1: [-7, 23], H2: [7, 23], D3: [-6.5, 35], D4: [6.5, 35] }, face: 0, mk: [] },
              { s: '앞 반쪽', cast: '후려차기', by: KK, face: 0, mk: [] },
              { s: '원', cast: '후방 연속 돌려차기', by: KK, mv: { T1: P(0, 68), T2: P(24, 68), D1: P(-24, 68), D2: P(46, 68), H1: P(-34, 82), H2: P(34, 82), D3: P(-13, 82), D4: P(13, 82) }, face: 0, mk: [] },
              { s: '뒤 반쪽', cast: '후려차기', by: KK, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '도넛이라고 앞쪽에 붙으면 곧바로 앞 반쪽에 맞음 → 처음부터 뒤쪽.', 2: '「후방」이면 처음부터 앞쪽으로 나가야 다음 발차기도 피함.' },
            kp: ['도넛 = 안 · 원 = 밖', '전방 = 뒤로 · 후방 = 앞으로'] }
        ] },

      { id: 'pd9n2', name: '야수', color: '#4aa870',
        wake: '보스 몸이 초록빛으로 바뀌면 야수. 장판을 바닥에 남기는 기술과 크게 밀어내는 기술, 혜성 뒤에 숨는 기술이 나옴.',
        cards: [
          { h: '대소용돌이 = 넷이 장판을 놓음 → 야수의 포효(넉백 10m) + 마수 담즙 = 산개', en: 'Charybdis · Beastly Roar · Beastly Bile', cast: '야수의 포효',
            d: [...D0(BT), ...['D3', 'D4', 'D2', 'D1'].map((r, i) => ON(r, NW4[i], 30, 1, 'warn', 1)), ...MANY(VT, NW4, 4, '#4a9a8a', 2, 5), ...NW4.map(p => ZC(p, 30, 2, 'bad', 5)), ...['T1', 'H2', 'T2', 'H1'].map(r => ON(r, ROAR8[r], 30, 5, 'bad', 5)), ...['D4', 'D2', 'D1', 'D3'].map(r => ON(r, ROAR8[r], 30, 5, 'bad', 5))],
            cap: '대소용돌이 = 표식 넷이 서 있던 자리에 소용돌이 장판(6m · 약 20초 동안 남음 · 밟으면 지속 피해) → 가장자리 쪽에 서로 멀리 놓고 가운데로 · 야수의 포효 = 가운데에서 10m 넉백(넉백 방지 가능) → 장판 사이로 밀려남 · 마수 담즙 = 여덟 모두에게 원(6m) → 산개',
            start: 0,
            steps: [
              '[대소용돌이] 야수로 바뀐 뒤 넷에게 표식(예시 딜러): 대각 가장자리에 하나씩 놓을 준비.',
              '[대소용돌이] 서 있던 자리에 소용돌이(6m)가 남음: 놓은 넷은 바로 가운데로.',
              '[기술 대비] 보스가 포효를 시전: 소용돌이가 없는 동서남북 쪽 보스 곁에 둘러섬.',
              '[야수의 포효] 가운데에서 10m 넉백: 소용돌이 사이로 밀려남 · 넉백 방지를 써도 됨.',
              '[마수 담즙] 여덟 모두에게 원(6m): 넷은 밖에 남고 넷은 보스 쪽으로 돌아와 산개.'
            ],
            seq: [
              { s: '표식 넷', cast: '대소용돌이', by: KK, form: FORM(BT), mv: S(CH4, { D3: NW4[0], D4: NW4[1], D2: NW4[2], D1: NW4[3] }), face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: GRN },
              { s: '장판이 남음', cast: '대소용돌이', by: KK, mv: { D3: [-18, -16], D4: [16, -22], D2: [22, 12], D1: [-12, 26] }, face: 'T1', mk: [] },
              { s: '넉백 준비', cast: '야수의 포효', by: KK, mv: { T1: P(-8, 26), D3: P(8, 34), H2: P(82, 26), D4: P(98, 34), T2: P(172, 26), D2: P(188, 34), H1: P(262, 26), D1: P(278, 34) }, face: 0, mk: [] },
              { s: '넉백', cast: '야수의 포효', by: KK, kb: { from: C0, d: 50, arrow: true }, face: 0, mk: [] },
              { s: '산개', cast: '마수 담즙', by: KK, mv: ROAR8, face: 'T1', mk: R8, mkc: GRN }
            ],
            roles: [['북 · 산개 밖', ''], ['남 · 산개 밖', ''], ['서 · 산개 밖', ''], ['동 · 산개 밖', ''], ['장판(예시)', '산개 안'], ['장판(예시)', '산개 안'], ['장판(예시)', '산개 안'], ['장판(예시)', '산개 안']],
            sw: { 0: '장판을 가운데 가까이 놓으면 밀려난 뒤 설 곳이 없어짐.' },
            kp: ['장판은 가장자리에', '장판 사이로 밀려나기'] },

          { h: '육중한 덮치기 = 한곳에 모여 쉐어 · 게걸스러운 돌격 = 탱커 둘이 줄을 늘임 + 착지(가운데 거리 감쇠)', en: 'Pulverizing Pounce · Gluttonous Rampage · Touchdown', cast: '게걸스러운 돌격',
            d: [...D0(BT), ON('H2', PILE.H2, 30, 1, 'buf', 1, { c: ORA }), TE(KK, 'T1', C0, RAMP.T1, 2, 3, '#e05a3a'), TE(KK, 'T2', C0, RAMP.T2, 2, 3, '#e05a3a'), ZC(RAMP.T1, 15, 3, 'bad', 3, { c: TBC, ok: ['T1'] }), ZC(RAMP.T2, 15, 3, 'bad', 3, { c: TBC, ok: ['T2'] }), ZC(C0, 75, 2, 'warn', 3, { falloff: 0.2 }), ZC(C0, 75, 4, 'bad', 4, { falloff: 0.2 })],
            cap: '육중한 덮치기 = 한 사람에게 쉐어 원(6m) → 모두 모임 · 게걸스러운 돌격 = 탱커 둘에게 줄 → 보스에게서 15m쯤 멀어져 줄 색이 붉은색에서 보라색으로 바뀌면 충분히 늘어난 것 → 보스가 둘을 차례로 물고(탐욕스러운 입질) 가운데로 뛰어내림(착지 = 가운데에서 가까울수록 아픔) → 나머지는 남쪽 끝',
            start: 0,
            steps: [
              '[육중한 덮치기] 한 사람에게 쉐어 원(6m · 예시 H2): 보스 남쪽에 여덟 모두 모임.',
              '[게걸스러운 돌격] 탱커 둘에게 줄: T1은 북서 · T2는 북동 끝까지 늘이고 나머지는 남쪽 끝으로.',
              '[탐욕스러운 입질] 보스가 T1 → T2 차례로 달려들어 강한 공격: 줄이 충분히 길어 버팀 · 경감.',
              '[착지] 가운데로 뛰어내림: 가까울수록 아프니 모두 가장자리에 그대로.'
            ],
            seq: [
              { s: '모두 쉐어', cast: '육중한 덮치기', by: KK, mv: PILE, face: 180, mk: ['H2'], mkc: ORA },
              { s: '줄 늘이기', cast: '게걸스러운 돌격', by: KK, mv: RAMP, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '차례로 물기', cast: '탐욕스러운 입질', by: KK, bm: { [KK]: { to: [-46, -46], leap: true } }, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '착지', cast: '착지', by: KK, bm: { [KK]: { to: [0, 0], leap: true } }, face: 'T1', mk: [] }
            ],
            roles: [['쉐어', '북서 끝 · 경감'], ['쉐어', '북동 끝 · 경감'], ['쉐어', '탱커 회복'], ['쉐어', '탱커 회복'], ['쉐어', '남쪽 끝'], ['쉐어', '남쪽 끝'], ['쉐어', '남쪽 끝'], ['쉐어', '남쪽 끝']],
            sw: { 1: '줄이 짧은 채로 물리면 피해가 훨씬 커짐.' },
            kp: ['덮치기 = 모두 모이기', '탱커 = 멀리 · 나머지 = 남쪽 끝'] },

          { h: '혜성 셋 → 금 안 간 혜성 뒤에서 황도 메테오 → 산산조각을 피해 물러남', en: 'Comet · Ecliptic Meteor · Burst', cast: '황도 메테오',
            d: [...D0(BT), ...CN.map(p => ZC(p, 60, 1, 'bad', 1, { falloff: 0.15 })), Object.assign({ b: CM, xy: CN[0], r: 9, c: CMC, sq: 2, gq: 4, out: 'fade' }), { b: CM + '#2', xy: CN[1], r: 9, c: '#6a5a50', sq: 2, gq: 3, out: 'fade', nl: 1, md: '금' }, { b: CM + '#3', xy: CN[2], r: 9, c: '#6a5a50', sq: 2, gq: 3, out: 'fade', nl: 1, md: '금' }, { z: 'shadow', from: C0, block: [CN[0]], br: 17, len: 150, clip: 1, k: 'bad', sq: 3, gq: 3 }, ZC(CN[0], 50, 4), ON('H2', PILW.H2, 30, 4, 'buf', 4, { c: ORA })],
            cap: '혜성 = 거리 감쇠 원 셋 → 셋에서 모두 먼 가장자리로 · 남은 바위 셋 가운데 하나만 멀쩡하고 둘은 금이 가 있음 · 황도 메테오 = 가운데에 떨어지는 아주 큰 전체 피해 → 멀쩡한 혜성 뒤에 숨음 · 곧바로 그 혜성이 터짐(산산조각 10m) → 반대쪽으로 물러나 육중한 덮치기 쉐어 · 떨어지는 자리는 때마다 다름(그림은 북 · 동 · 서 예시)',
            start: 0,
            steps: [
              '[혜성] 가까울수록 아픈 원 셋(북 · 남동 · 남서 예시): 가장 넓게 빈 북서쪽 끝으로.',
              '[혜성] 바위 셋이 남음: 금이 안 간 하나(남동 · 예시)를 찾아 그쪽으로.',
              '[황도 메테오] 가운데에 메테오: 금 안 간 혜성 바로 뒤 그늘에 모두 숨음.',
              '[산산조각] 숨었던 혜성이 터짐(10m): 서쪽으로 물러나 육중한 덮치기 쉐어(예시 H2).'
            ],
            seq: [
              { s: '혜성 셋', cast: '혜성', by: KK, mv: ROT({ T1: [-7, 88], T2: [7, 88], D1: [-20, 85], D2: [20, 85], H1: [-13, 74], H2: [13, 74], D3: [0, 76], D4: [0, 64] }, 120), face: 'T1', mk: [] },
              { s: '멀쩡한 혜성', cast: '혜성', by: KK, mv: ROT({ T1: [-9, -46], T2: [9, -46], D1: [-22, -46], D2: [22, -46], H1: [-16, -34], H2: [16, -34], D3: [-32, -34], D4: [32, -34] }, 120), face: 0, mk: [] },
              { s: '혜성 뒤', cast: '황도 메테오', by: KK, mv: HID, face: 0, tint: { c: '#ff5a30', a: 0.25 }, mk: [] },
              { s: '물러나 쉐어', cast: '산산조각', by: CM, mv: PILW, face: 180, mk: ['H2'], mkc: ORA }
            ],
            roles: RL(),
            sw: { 1: '금 간 혜성은 메테오를 막아 주지 못함.', 3: '그늘에 남아 있으면 숨었던 혜성이 터질 때 맞음.' },
            kp: ['금 없는 혜성 = 숨을 곳', '메테오 뒤 = 바로 물러남'] }
        ] },

      { id: 'pd9n3', name: '두 번째 바퀴 · 반복', color: '#8a5ad8',
        wake: '마법사로 돌아와 얼음불 소환을 두 번 쓰고, 그 뒤는 앞과 거의 같은 순서로 끝까지 되풀이됨.',
        cards: [
          { h: '얼음불 소환 = 불 구체 둘 · 얼음 구체 둘 → 번쩍인 색이 크게 터짐', en: 'Iceflame Summoning · Explosion · Sphere Shatter', cast: '얼음불 소환',
            d: [...D0(MG), ...MANY(FS, SPHF, 7, '#ff7a2a', 1, 3), ...MANY(IS, SPHI, 7, '#5ac8f0', 1, 3), ...SPHF.map(p => ZC(p, 80, 2, 'warn')), ...SPHI.map(p => ZC(p, 40, 2, 'warn')), ...SPHF.map(p => ZC(p, 80, 3)), ...SPHI.map(p => ZC(p, 40, 3)), ...MANY(FS, SPHF, 7, '#ff7a2a', 4, 4, {}, 2), ...MANY(IS, SPHI, 7, '#5ac8f0', 4, 4, {}, 2), ...SPHI.map(p => ZC(p, 80, 4)), ...SPHF.map(p => ZC(p, 40, 4))],
            cap: '불 구체 둘 · 얼음 구체 둘이 떨어짐 → 화면에 불 또는 얼음 그림이 번쩍임 → 번쩍인 색의 구체 둘은 반지름 16m · 나머지 색 둘은 8m로 동시에 터짐 → 번쩍인 색의 반대쪽, 작은 원 둘 사이로 · 두 번 이어서 나옴 · 구체 자리는 때마다 다름(그림은 예시)',
            start: 0,
            steps: [
              '[얼음불 소환] 마법사 모습으로 불 구체 둘(서) · 얼음 구체 둘(동)을 떨어뜨림(예시): 보스 곁에서 화면을 봄.',
              '[기술 전조] 불 그림이 번쩍임: 불 구체가 크게 터질 차례 → 반대쪽인 얼음 구체 사이(동쪽 끝)로.',
              '[폭발] 불 구체 16m · 얼음 구체 8m가 함께 터짐: 작은 원 둘 사이라 무사.',
              '[파열] 두 번째는 얼음이 번쩍임(예시): 얼음 구체 16m → 불 구체 사이(서쪽 끝)로.'
            ],
            seq: [
              { s: '구체 넷', cast: '얼음불 소환', by: KK, form: FORM(MG), mv: IN8, face: 'T1', mk: [] },
              { s: '불 번쩍', cast: '얼음불 소환', by: KK, mv: EMID, face: 'T1', tint: FLASH, mk: [] },
              { s: '불이 크게', cast: '폭발', by: FS, face: 'T1', mk: [] },
              { s: '얼음이 크게', cast: '파열', by: IS, mv: WMID, face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '그림이 번쩍이기 전에는 어느 쪽이 커질지 모름 → 미리 끝까지 가지 않기.' },
            kp: ['번쩍인 색의 반대쪽', '작은 원 둘 사이'] },

          { h: '이중 시전 · 전방위 마법 → 격투가: 지열참 → 바로 연속 돌려차기', en: 'Dualspell · Global Spell · Archaic Rockbreaker · Combination', cast: '고대 지열참',
            d: [...D0(MG), ...FIR.map((r, i) => ON(r, P(FA[i], 36), 30, 1, 'bad', 1)), DN(C0, 40, 150, 1), ZC(C0, 30, 3), ...CRACK(4, 4), ...L1(4), ...CRACK2(5, 5), ...L2(5), DN(C0, 40, 100, 6), CQ(C0, 180, 180, 200, 7)],
            cap: '첫 바퀴와 같은 기술이 더 빠르게 이어짐 · 이중 시전 → 전방위 마법 → 격투가로 바뀜 → 고대 지열참(넉백 · 금 끝 두 번)이 끝나자마자 전방 / 후방 연속 돌려차기 → 폭식의 전조 → 천승권 · 그림은 얼음 강화 · 도넛 · 후방 예시',
            start: 0,
            steps: [
              '[이중 시전] 번쩍인 그림 확인(예시 얼음): 보스 곁에서 6m 원만 안 겹치게.',
              '[전방위 마법] 전체 피해 + 지속 피해: 가운데로 모여 치유를 이어 감.',
              '[고대 지열참] 격투가로 바뀐 뒤 가운데 원(6m): 바로 바깥에 둘러서 있다가 10m 넉백.',
              '[고대 지열참] 빛이 달린 금 끝이 먼저 터짐: 빛 없는 금 옆으로(예시 북동 · 남서).',
              '[고대 지열참] 남은 금 끝이 터짐: 이미 터진 북쪽으로 모두 모임.',
              '[후방 연속 돌려차기] 바로 도넛(예시): 「후방」이라 보스 앞쪽 바로 옆 8m 안으로.',
              '[후려차기] 보스 뒤 반쪽 전체: 앞이라 무사 · 이어서 폭식의 전조 · 천승권.'
            ],
            seq: [
              { s: '얼음 강화', cast: '이중 시전', by: KK, mv: FIRE(36, SIN), face: 'T1', mk: FIR, mkc: ORA },
              { s: '전체 + 지속', cast: '전방위 마법', by: KK, mv: MID, face: 'T1', tint: DARK, mk: [] },
              { s: '가운데 원', cast: '고대 지열참', by: KK, form: FORM(FG), mv: KB0, kb: { from: C0, d: 50, arrow: true }, face: 'T1', mk: [] },
              { s: '첫 금 끝', cast: '고대 지열참', by: KK, mv: NES, face: 0, mk: [] },
              { s: '둘째 금 끝', cast: '고대 지열참', by: KK, mv: { T1: [-7, -66], T2: [7, -66], D1: [-13, -77], D2: [13, -77], H1: [0, -78], H2: [0, -91], D3: [-13, -91], D4: [13, -91] }, face: 0, mk: [] },
              { s: '도넛', cast: '후방 연속 돌려차기', by: KK, mv: { T1: [-7, -34], T2: [7, -34], D1: [-20, -28], D2: [20, -28], H1: [-9, -21], H2: [9, -21], D3: [-31, -14], D4: [31, -14] }, face: 0, mk: [] },
              { s: '뒤 반쪽', cast: '후려차기', by: KK, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 4: '다음 발차기가 곧바로 오니 앞 · 뒤로 나뉘지 말고 한쪽에 모이면 편함.' },
            kp: ['지열참 → 곧바로 발차기', '이름(전방 · 후방)을 먼저 읽기'] },

          { h: '야수: 혜성 → 황도 메테오 → 마수 담즙 + 산산조각 → 덮치기 → 돌격 · 착지 (끝까지 반복)', en: 'Comet · Ecliptic Meteor · Beastly Bile · Gluttonous Rampage', cast: '마수 담즙',
            d: [...D0(FG), ...MANY(CM, [CN[0]], 9, CMC, 1, 2), { b: CM + '#2', xy: CN[1], r: 9, c: '#6a5a50', sq: 1, gq: 1, out: 'fade', nl: 1, md: '금' }, { b: CM + '#3', xy: CN[2], r: 9, c: '#6a5a50', sq: 1, gq: 1, out: 'fade', nl: 1, md: '금' }, { z: 'shadow', from: C0, block: [CN[0]], br: 17, len: 150, clip: 1, k: 'bad', sq: 1, gq: 1 }, ZC(CN[0], 50, 2), ...R8.map(r => ON(r, BLS[r], 30, 2, 'bad', 2)), ON('H2', PILE.H2, 30, 3, 'buf', 3, { c: ORA }), TE(KK, 'T1', C0, RAMP.T1, 4, 4, '#e05a3a'), TE(KK, 'T2', C0, RAMP.T2, 4, 4, '#e05a3a'), ZC(C0, 75, 4, 'bad', 4, { falloff: 0.2 })],
            cap: '두 번째 야수는 대소용돌이 없이 혜성부터 시작 · 황도 메테오 바로 뒤에 산산조각(10m)과 마수 담즙(모두에게 6m 원)이 겹침 → 혜성에서 물러나며 산개 → 육중한 덮치기 쉐어 → 게걸스러운 돌격 · 착지 → 다시 마법사(얼음불 소환)부터 되풀이',
            start: 0,
            steps: [
              '[황도 메테오] 야수로 바뀐 뒤 혜성 셋: 금 안 간 혜성(남동 · 예시) 뒤 그늘에 숨음.',
              '[마수 담즙] 여덟 모두에게 원(6m) + 숨었던 혜성이 터짐(10m): 혜성에서 물러나며 산개.',
              '[육중한 덮치기] 한 사람에게 쉐어(예시 H2): 보스 남쪽으로 모두 모임.',
              '[게걸스러운 돌격] 탱커 둘은 줄을 북서 · 북동 끝까지: 나머지는 남쪽 끝에서 착지를 버팀.',
              '[영혼 포식] 마법사로 돌아가 얼음불 소환부터 되풀이: 제자리로.'
            ],
            seq: [
              { s: '혜성 뒤', cast: '황도 메테오', by: KK, form: FORM(BT), mv: HID, face: 0, tint: { c: '#ff5a30', a: 0.25 }, mk: [] },
              { s: '물러나 산개', cast: '마수 담즙', by: KK, mv: BLS, face: 180, mk: R8, mkc: GRN },
              { s: '모두 쉐어', cast: '육중한 덮치기', by: KK, mv: PILE, face: 180, mk: ['H2'], mkc: ORA },
              { s: '줄 + 착지', cast: '게걸스러운 돌격', by: KK, mv: RAMP, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '다시 마법사', cast: '영혼 포식', by: KK, form: FORM(MG), mv: HOME, face: 'T1', mk: [] }
            ],
            roles: [['산개 · 쉐어', '북서 끝 · 경감'], ['산개 · 쉐어', '북동 끝 · 경감'], ['산개 · 쉐어', '남쪽 끝'], ['산개 · 쉐어', '남쪽 끝'], ['산개 · 쉐어', '남쪽 끝'], ['산개 · 쉐어', '남쪽 끝'], ['산개 · 쉐어', '남쪽 끝'], ['산개 · 쉐어', '남쪽 끝']],
            sw: { 1: '모두 같은 쪽으로 물러나면 담즙 원이 겹침 → 저마다 다른 방향.' },
            kp: ['메테오 뒤 = 물러나며 산개', '이후 같은 순서로 반복'] }
        ] }
    ])),
    GL: [
      ['이중 시전', '무엇이 강해지나?', '화면에 크게 번쩍인 그림 쪽 · 불 = 원 커짐 · 얼음 = 안전 원 작아짐.'],
      ['고대 지열참', '어디로?', '빛이 없는 금 옆 → 첫 폭발 뒤 터진 자리.'],
      ['연속 돌려차기', '어디로?', '전방 = 보스 뒤 · 후방 = 보스 앞.'],
      ['게걸스러운 돌격', '누가?', '탱커 둘 · 줄이 보라색이 될 때까지 멀리.'],
      ['황도 메테오', '어디로?', '금 안 간 혜성 뒤 → 맞고 바로 물러남.'],
      ['얼음불 소환', '어디로?', '번쩍인 색의 반대쪽 · 작은 원 둘 사이.']
    ],
    EV: [
      ['pd9n0', 18, '폭식의 전조', 'aoe', null, 0, 2],
      ['pd9n0', 100, '전방위 마법', 'aoe', null, 3, 1],
      ['pd9n1', 157, '고대 파쇄권', 'stack', null, 1, 1],
      ['pd9n1', 164, '폭식의 전조', 'aoe', null, 1, 2],
      ['pd9n1', 171, '천승권', 'tb', 'T1', 1, 3],
      ['pd9n2', 238, '육중한 덮치기', 'stack', null, 1, 1],
      ['pd9n2', 253, '게걸스러운 돌격', 'tb', 'T1·T2', 1, 2],
      ['pd9n2', 286, '육중한 덮치기', 'stack', null, 2, 4],
      ['pd9n3', 371, '전방위 마법', 'aoe', null, 1, 2],
      ['pd9n3', 433, '폭식의 전조', 'aoe', null, null, null],
      ['pd9n3', 445, '천승권', 'tb', 'T1', null, null],
      ['pd9n3', 510, '육중한 덮치기', 'stack', null, 2, 3],
      ['pd9n3', 524, '게걸스러운 돌격', 'tb', 'T1·T2', 2, 4]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '천옥편 1층 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 936 마의 전당 판데모니움: 천옥편 1 · 코퀴토스(BNpcName 12369) · 혜성(12372) · 불 구체(12449) · 얼음 구체(12450) · 폭식의 전조(8116 · 8117 전체) · 영혼 포식(8118~811A) · 이중 시전(811D) · 파이가(811E 원 6m · 8120 원 12m · 814E) · 블리자가(811F · 8121 도넛 · 814F) · 영혼 토출(8124~8126) · 고대 지열참(8128 원 6m · 812A 원 8m) · 충격파(8129) · 안쪽 돌려차기(812B 원 12m) · 바깥쪽 돌려차기(812C 도넛 20m) · 후려차기(812D · 812E 부채꼴 180° 40m) · 고대 파쇄권(812F · 8130 원 6m) · 천승권(8131) · 대소용돌이(8132 · 8133 원 6m) · 혜성(8134) · 혜성 낙하(8135) · 산산조각(8136 원 10m) · 착지(8137) · 야수의 포효(8138) · 게걸스러운 돌격(8139) · 탐욕스러운 입질(813A) · 황도 메테오(813B · 8188) · 마수 담즙(813D · 813E 원 6m) · 육중한 덮치기(813F 원 6m) · 전방위 마법(8141) · 전방 · 후방 연속 돌려차기(8147~814A) · 얼음불 소환(86E1) · 폭발(86E2 8m · 86E3 16m) · 파열(86E4 8m · 86E5 16m).'
      + ' 자료: 영문 위키(일반 기술 설명 · 순서) · 공개 타임라인(cactbot p9n) · 공개 모듈(BossmodReborn P9NKokytos: 블리자가 안전 원 14m / 8m · 충격파 · 포효 넉백 10m · 착지 · 혜성 거리 감쇠 약 15m · 줄 약 15m).'
      + ' 확인 못 함: 바닥 가장자리에 닿으면 어떻게 되는지(자료에 없음 · 글은 닿지 않게만 적음) · 지열참 금의 방향(그림은 영웅 그림과 같은 모양 예시) · 불 구체 · 얼음 구체 · 혜성이 떨어지는 자리(예시) · 파이가 · 대소용돌이 대상(예시) · 일반 전멸 시간 · 영상 내용(자막을 못 봐서 안 씀) · 징 자리는 예시.'
      + ' 엔진 바람: 줄이 늘어나면 색이 바뀌는 표현 · 화면 가운데에 크게 번쩍이는 원소 그림.'
  });

  /* =========================== 영웅 =========================== */
  // 짝: 북 T1·D3 / 서 H1·D1 / 남 T2·D2 / 동 H2·D4 (대각 벽이면 한 칸씩 시계 반대 방향으로)
  const PRS = [['T1', 'D3', 0], ['H2', 'D4', 90], ['T2', 'D2', 180], ['H1', 'D1', 270]];
  const PR = (d, off = 0, w = 6.6) => Object.fromEntries(PRS.flatMap(([a, b, ang]) => { const c = P(ang + off, d), t = P(ang + off + 90, w); return [[a, [r1(c[0] + t[0]), r1(c[1] + t[1])]], [b, [r1(c[0] - t[0]), r1(c[1] - t[1])]]]; }));
  const PC = (d, off = 0) => PRS.map(([a, , ang]) => [a, P(ang + off, d)]);
  const PILES = (d, R, sq, k = 'buf', off = 0) => PC(d, off).map(([r, p]) => d + R > 103 ? BIG(p, R, sq, k, sq, { c: ORA, ok: R8 }) : ZC(p, R, sq, k, sq, { c: ORA, ok: R8 }));
  const THU = (w, sq, k = 'bad') => [0, 45, 90, 135, 180, 225, 270, 315].map(a => BQ(C0, P(a, 140), w, sq, k, sq, { c: '#8a5ae0', ok: R8 }));
  const WALLA = off => [0, 90, 180, 270].map(a => a + off);
  const WALL = (off, sq, gq) => WALLA(off).map((a, i) => Object.assign({ b: NM(WL, i), xy: P(a, 95), r: 9, c: '#9aa8b8', look: a + 180, nl: 1 }, sq ? { sq } : { env: 1 }, gq ? { gq, out: 'fade' } : {}));
  const WALZ = (off, sq, k = 'warn') => WALLA(off).map(a => BQ(P(a, 87.5), P(a, 108), 80, sq, k));
  const SHAKE = { T1: P(330, 60), T2: P(30, 60) };
  const PSH = d => ({ T1: P(0, d), T2: P(180, d) });
  // 도넛 먼저: 8m 안쪽 빈 틈(동 · 서) / 원 먼저 다음: 빈 틈(북 · 남)
  const GAPE = { T2: [21, 8], D2: [33, 4], H2: [34, 15.4], D4: [24, 19], T1: [-21, -8], D1: [-33, -4], H1: [-34, -15.4], D3: [-24, -19] };
  const GAPN = { T1: [7, -21], D4: [20, -24], H2: [4, -33], D3: [16, -33], T2: [-7, 21], D1: [-20, 24], H1: [-4, 33], D2: [-16, 33] };
  const SOUT = { T1: [-12, 66], T2: [0, 66], D1: [12, 66], D2: [24, 66], H1: [-12, 78], H2: [0, 78], D3: [12, 78], D4: [24, 78] };
  const NHALF = { T1: P(12, 34), D4: P(34, 36), H2: P(0, 48), D3: P(24, 50), T2: P(340, 34), D1: P(318, 40), H1: P(342, 60), D2: P(322, 56) };
  const FOUR = (a, L) => Object.fromEntries(L.map((r, i) => [r, P(a - 12.75 + i * 8.5, 82)])), NESW = S(FOUR(45.75, ['T1', 'D3', 'H2', 'D4']), FOUR(225.75, ['T2', 'D2', 'H1', 'D1']));
  const MIDT = { T1: P(0, 21), D4: P(45, 15), H2: P(90, 21), D2: P(135, 15), T2: P(180, 21), D1: P(225, 15), H1: P(270, 21), D3: P(315, 15) };
  // 뒤죽박죽 연격
  const ORB4 = [[0, -60], [60, 0], [0, 60], [-60, 0]], ICS = P(45, 91), ICW = P(225, 91), FRS = P(225, 88), FRN = P(45, 88);
  const CORE = { T1: [-11, 11], H1: [-24, 10], T2: [-11, 24], H2: [-24, 23], D3: [-37, 16], D4: [-36, 30], D2: [-18, 36], D1: [-30, 42] }, COREN = Object.fromEntries(Object.entries(CORE).map(([r, v]) => [r, [-v[0], -v[1]]]));
  const O_ = i => NM(BL, i);
  const NUMS = Object.fromEntries([1, 3, 5, 7].map((v, i) => [O_(i), { lb: v + '번' }]));
  const DICE = { D1: 2, D3: 4, D2: 6, D4: 8 };
  const BALLS = (sq, gqs) => ORB4.map((p, i) => Object.assign({ b: O_(i), xy: p, r: 7, c: '#9a6af0' }, sq ? { sq } : { env: 1 }, gqs[i] ? { gq: gqs[i], out: 'fade' } : {}));
  // 야수
  const PUD = [P(0, 71), P(90, 71), P(180, 71), P(270, 71)], CQ4 = [P(315, 71), P(45, 71), P(135, 71), P(225, 71)]; // 혜성: 북서 · 북동(멀쩡) · 남동 · 남서(금)
  const CARD4 = (L, d) => Object.fromEntries(L.map((r, i) => [r, P(i * 90, d)]));
  const BST = (sx, L) => Object.fromEntries([[27, 27], [40, 28], [28, 40], [40, 40]].map((p, i) => [L[i], [sx * p[0], p[1]]]));
  const TH = ['T1', 'H2', 'T2', 'H1'], DP = ['D3', 'D4', 'D2', 'D1'];
  const CONES = (sq, k = 'bad') => [0, 90, 180, 270].map(a => CQ(C0, a, 45, 200, sq, k, sq, { ok: R8 }));
  const HIDW = { T1: [-63, -50], T2: [-64, -61], D1: [-65, -39], D2: [-75, -55], H1: [-75, -44], H2: [-74, -33], D3: [-84.5, -45.5], D4: [-84, -36] };
  const NTOP = { T1: [0, -30], T2: [18, -26], D1: [-18, -26], D2: [30, -10], H1: [-30, -10], H2: [12, -42], D3: [-12, -42], D4: [28, 8] };
  const SAFEE = { T1: [28, 6], T2: [22, 20], D1: [8, 26], D2: [40, 14], H1: [-6, 28], H2: [34, 28], D3: [6, 40], D4: [21, 36] };
  // 합성 연격
  const FAR4 = { T1: [-8, 20], T2: [8, 20], D1: [-8, 34], D2: [8, 34], H1: [-7, -62], H2: [7, -62], D3: [-7, -76], D4: [7, -76] };
  const S4 = { T1: [-7, 73], T2: [7, 73], D1: [-7, 87], D2: [7, 87] }, WR = [-90, 0], ER = [90, 0];

  H.add({
    key: 'pdns9', raid: '마의 전당 판데모니움: 천옥편(영웅) 1', en: ['anabaseios: the ninth circle (savage)', 'p9s'], names: ['마의 전당 판데모니움: 천옥편(영웅) 1', '천옥편 영웅 1층'], lv: 90,
    BC: { [KK]: KKC, [CM]: CMC, [BL]: '#9a6af0', [WL]: '#9aa8b8', [VT]: '#4a9a8a' },
    ov: { title: '한눈에 보는 천옥편 영웅 1층', one: '코퀴토스. 마법사 · 격투가 · 야수 · 혼합 모습마다 정해진 짝 자리와 산개 자리를 지키며, 번호 순서대로 탑과 표식을 처리하는 레이드',
      lines: ['**이중 시전** = 불이면 짝 쉐어 · 번개면 8방향 산개 · 얼음이 강하면 보스 곁, 아니면 바깥 고리 안쪽', '**고대 지열참** = 짝끼리 벽 앞에 서서 21m 넉백 → 벽에서 쉐어', '**뒤죽박죽 연격** = 탑은 6 → 8 → 2 → 4번 · 표식은 2 → 4 → 6 → 8번 · 번호 없는 넷은 큰 원을 반대쪽 끝에', '**혜성** = 금 간 둘만 담즙으로 터뜨리고 멀쩡한 둘을 지킴 → 황도 메테오', '**합성 연격** = 가장 먼 넷이 1~4번 → 서 · 동 끝에 번갈아'],
      wipe: '탑 비움 · 큰 원 겹침 · 멀쩡한 혜성이 없음 · 격노(영혼 분열)',
      text: '페이즈마다 영혼 포식(+ 영혼 격동 전체)으로 모습이 바뀜. 마법사: 거듭되는 죽음(탱커 둘) · 이중 시전 셋. 격투가: 천승권 · 융기 · 고대 지열참 + 연속 돌려차기 · 고대 파쇄권. 혼합: 번개 소환 → 뒤죽박죽 연격 → 빙의 쌍격. 야수: 대소용돌이 · 혜성 · 마수 담즙 + 벼락 두 번 · 황도 메테오. 혼합 2: 지열참 + 이중 시전 · 합성 연격. 마법사 2: 이중 시전 반복 → 영혼 분열 = 격노(약 9분 57초).',
      flow: [['마법사', '거듭되는 죽음', '이중 시전 셋', '#5a8ae0'], ['격투가', '지열참 + 발차기', '파쇄권 · 천승권', '#d8553a'], ['혼합', '뒤죽박죽 연격', '빙의 쌍격', '#a060d8'], ['야수', '혜성 · 벼락 · 담즙', '황도 메테오', '#4aa870'], ['혼합 2', '지열참 + 이중 시전', '합성 연격', '#8a5ad8'], ['마법사 2', '이중 시전 반복', '영혼 분열 격노', '#a03a3a']] },
    PH: CUT(LINK([
      { id: 'pd9s0', name: '준비 · 추천 징 · 마법사', color: '#5a8ae0',
        wake: '반지름 20m 둥근 바닥. 짝과 8방향 산개 자리를 먼저 정하고 시작함. 자리는 한국 파티가 자주 쓰는 배치 예시.',
        cards: [
          { h: '준비 · 추천 징 · 8방향 산개 · 짝 자리 · 폭식의 전조 = 전체 · 영혼 포식 = 모습 + 전체', en: "Waymarks · Clock spots · Gluttony's Augur · Ravening · Soul Surge", cast: '폭식의 전조',
            d: [...D0()],
            cap: '추천 징(예시): A~D = 북동남서 · 1~4 = 대각(북동부터 시계 방향) · 8방향 산개(예시): T1 북 · T2 남 · H1 서 · H2 동 · D3 북서 · D4 북동 · D1 남서 · D2 남동 · 짝(예시): T1과 D3 북 · H1과 D1 서 · T2와 D2 남 · H2와 D4 동 → 딜러가 시계 방향으로 한 칸 돌아 붙음 · 영웅의 영혼 포식은 바뀐 직후 영혼 격동(전체)이 따라옴',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 대각(예시): 8방향 산개 자리를 확인.',
              '[기본 자리] 짝 자리(예시): 딜러가 시계 방향으로 한 칸 돌아 동서남북에 둘씩.',
              '[폭식의 전조] 피할 수 없는 전체 피해: 경감 · 광역 치유.',
              '[영혼 격동] 영혼 포식으로 파란 마법사로 바뀌며 전체 피해: 가운데로 모여 광역 치유.'
            ],
            seq: [
              { s: '8방향', mv: CLK(56), tg: TGT(KK), face: 'T1', mk: [] },
              { s: '짝 자리', mv: PR(50), face: 'T1', mk: [] },
              { s: '전체', cast: '폭식의 전조', by: KK, face: 'T1', tint: FLASH, mk: [] },
              { s: '마법사로', cast: '영혼 격동', by: KK, form: FORM(MG), mv: MID, face: 'T1', tint: { c: '#4a8aff', a: 0.2 }, mk: [] }
            ],
            roles: [['북', '짝 D3'], ['남', '짝 D2'], ['서', '짝 D1'], ['동', '짝 D4'], ['남서', '짝 H1'], ['남동', '짝 T2'], ['북서', '짝 T1'], ['북동', '짝 H2']],
            kp: ['T1 북 · T2 남 · H1 서 · H2 동', '짝 = 딜러가 시계 한 칸'] },

          { h: '거듭되는 죽음 = 탱커 둘에게 원 두 번 → 한 번 맞고 교대', en: 'Duality of Death · Fire IV · Aero IV', cast: '거듭되는 죽음',
            d: [...D0(MG), ON('T1', SHAKE.T1, 30, 2, 'bad', 2, { c: '#e8702a' }), ON('T2', SHAKE.T2, 30, 2, 'bad', 2, { c: '#5ab870' }), ON('T1', SHAKE.T1, 30, 3, 'bad', 3, { c: '#5ab870' }), ON('T2', SHAKE.T2, 30, 3, 'bad', 3, { c: '#e8702a' })],
            cap: '적개심 1위에게 파이쟈(불 6m) · 2위에게 에어로쟈(바람 6m)가 동시에, 이어서 한 번 더 · 맞은 속성의 저항이 크게 떨어지므로 첫 번째를 맞자마자 도발로 적개심을 바꾸거나 무적기로 버팀 · 두 원이 겹치거나 다른 사람이 들어가면 안 됨',
            start: 0,
            steps: [
              '[기술 전조] 거듭되는 죽음 시전: T1은 북서 · T2는 북동으로 떨어지고 나머지는 남쪽으로.',
              '[파이쟈] T1에게 불 원 · T2에게 바람 원(에어로쟈)이 동시에: 서로 겹치지 않게.',
              '[에어로쟈] 바로 교대해 T2가 불 · T1이 바람을 맞음: 같은 속성을 두 번 맞지 않기.'
            ],
            seq: [
              { s: '탱커 갈라짐', cast: '거듭되는 죽음', by: KK, mv: S(SHAKE, { D1: [-22, 16], D2: [22, 16], H1: [-30, 36], H2: [30, 36], D3: [-8, 40], D4: [8, 40] }), face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '첫 번째', cast: '파이쟈', by: KK, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '교대 후 둘째', cast: '에어로쟈', by: KK, face: 'T2', aggro: 'T2', mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서 · 불', '바람'], ['북동 · 바람', '도발 → 불'], ['탱커 회복', ''], ['탱커 회복', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', '']],
            sw: { 1: '교대가 늦으면 같은 속성을 두 번 맞아 쓰러짐.' },
            kp: ['두 원 떨어뜨리기', '한 번 맞고 바로 교대'] },

          { h: '이중 시전 셋 = 불 + 얼음(짝) → 번개 + 얼음(산개) → 불 + 얼음(첫 번째와 반대 강화)', en: 'Dualspell ×3 · Pile Pyre · Thunder III · Blizzard III', cast: '이중 시전',
            d: [...D0(MG), DN(C0, 70, 150, 1, 'warn', 1), DN(C0, 70, 150, 2), ...PILES(62, 60, 2), DN(C0, 70, 150, 3), ...THU(80, 3), DN(C0, 40, 150, 4), ...THU(40, 4), DN(C0, 40, 150, 5), ...PILES(34, 30, 5)],
            cap: '손의 빛으로 불인지 번개인지 보고 자리(짝 / 8방향)를 잡은 뒤, 화면에 번쩍인 그림으로 거리를 정함 · 불 · 번개 강화 = 바깥 고리 안쪽(14m 안) · 얼음 강화 = 보스 곁(8m 안) · 불더미 = 2인 쉐어(6m → 12m) · 선더가 = 여덟 모두에게 직선(폭 8m → 16m) · 세 번째는 첫 번째에서 강해지지 않은 쪽이 강해짐',
            start: 0,
            steps: [
              '[이중 시전] 보스 손이 불 · 얼음: 짝끼리 동서남북에 서서 번쩍일 그림을 기다림.',
              '[불더미] 불이 번쩍임(예시): 원이 12m로 커지니 안전 원(14m) 바로 안쪽에서 짝끼리 쉐어.',
              '[선더가] 두 번째는 번개 · 얼음: 번개가 번쩍이면(예시) 직선 폭 16m → 8방향으로 안전 원 끝까지.',
              '[선더가] 얼음이 번쩍였다면 직선 폭 8m · 안전 원 8m: 같은 8방향으로 보스 곁까지.',
              '[블리자가] 세 번째는 첫 번째와 반대인 얼음 강화(예시): 짝끼리 보스 곁 8m 안에서 쉐어.'
            ],
            seq: [
              { s: '불 + 얼음', cast: '이중 시전', by: KK, mv: PR(48), face: 'T1', mk: [] },
              { s: '불 강화', cast: '불더미', by: KK, mv: PR(63), face: 'T1', tint: FLASH, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '번개 강화', cast: '선더가', by: KK, mv: CLK(65), face: 'T1', tint: { c: '#9a6aff', a: 0.16 }, mk: [] },
              { s: '얼음 강화 산개', cast: '선더가', by: KK, mv: CLK(35), face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: [] },
              { s: '얼음 강화 짝', cast: '블리자가', by: KK, mv: PR(34), face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA }
            ],
            roles: [['북 · D3', '북'], ['남 · D2', '남'], ['서 · D1', '서'], ['동 · D4', '동'], ['서 · H1', '남서'], ['남 · T2', '남동'], ['북 · T1', '북서'], ['동 · H2', '북동']],
            sw: { 1: '불더미 원끼리 겹치면 받는 마법 피해가 늘어 쓰러짐.', 3: '보스 표적 원보다 안전 원이 작아 헷갈리기 쉬움.' },
            why: { D1: '서쪽 짝은 H1과 D1.', D3: '북쪽 짝은 T1과 D3.' },
            kp: ['불 = 짝 · 번개 = 8방향', '얼음 강화 = 보스 곁'] }
        ] },

      { id: 'pd9s1', name: '격투가', color: '#d8553a',
        wake: '붉은 격투가로 바뀌면 바닥 가장자리 네 곳에 돌벽이 솟음. 넉백 → 짝 쉐어 → 금 끝 폭발과 발차기가 쉬지 않고 이어짐.',
        cards: [
          { h: '천승권 = 탱버 후 교대 · 융기 = 벽 넷 → 고대 지열참 = 짝끼리 벽으로 21m 넉백 · 쉐어', en: 'Ascendant Fist · Uplift · Archaic Rockbreaker · Shockwave', cast: '고대 지열참',
            d: [...D0(FG), ZC([0, -34], 9, 1, 'bad', 1, { c: TBC, ok: ['T1'] }), ...WALZ(0, 2), ...WALL(0, 3), ZC(C0, 30, 3), ...PRS.map(([a, b, ang]) => ZC(P(ang, 82), 30, 5, 'buf', 5, { c: ORA, ok: R8 }))],
            cap: '천승권 = 적개심 1위에게 아주 강한 공격 + 절상 · 받는 물리 피해 증가 → 시전 중 교대 · 융기 = 십자 또는 대각 네 곳에 돌벽(폭 16m) · 고대 지열참 = 가운데 원(6m)을 피해 벽 앞에 짝끼리 → 충격파 21m 넉백(넉백 방지가 듣지 않음) → 벽에 막혀 멈춘 자리에서 바로 2인 쉐어(탱커 · 힐러 넷 또는 딜러 넷)',
            start: 0,
            steps: [
              '[천승권] 적개심 1위 T1에게 아주 강한 공격: 경감 · T2가 도발로 바로 교대.',
              '[융기] 가장자리 네 곳(동서남북 · 예시)에 네모 표시: 표시를 피해 안쪽에.',
              '[고대 지열참] 돌벽이 솟고 가운데에 원(6m): 원 바로 바깥, 벽을 등지고 짝끼리.',
              '[충격파] 가운데에서 21m 넉백: 짝끼리 벽으로 곧게 밀려가 벽에서 멈춤.',
              '[고대 지열참] 넷에게 2인 쉐어(6m · 예시 탱커와 힐러): 벽에서 멈춘 자리에서 짝과 그대로.'
            ],
            seq: [
              { s: '탱버 · 교대', cast: '천승권', by: KK, form: FORM(FG), mv: S(HOME, { T1: [0, -34], T2: [22, -26] }), face: 'T1', aggro: 'T2', mk: ['T1'], mkc: TBC },
              { s: '벽 자리', cast: '융기', by: KK, mv: CLK(46), face: 'T2', mk: [] },
              { s: '벽 앞에 짝', cast: '고대 지열참', by: KK, mv: PR(37), face: 'T2', mk: [] },
              { s: '넉백', cast: '충격파', by: KK, kb: { from: C0, d: 45, arrow: true }, face: 'T2', mk: [] },
              { s: '짝 쉐어', cast: '고대 지열참', by: KK, face: 'T2', mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA }
            ],
            roles: [['북 · D3', '탱버 후 교대'], ['남 · D2', '도발'], ['서 · D1', ''], ['동 · D4', ''], ['서 · H1', ''], ['남 · T2', ''], ['북 · T1', ''], ['동 · H2', '']],
            sw: { 2: '벽을 벗어난 방향으로 서면 벽에 안 막혀 바닥 끝까지 밀려남.' },
            kp: ['짝끼리 벽 정면', '밀려난 자리에서 쉐어'] },

          { h: '지열참 금 끝 + 전방 / 후방 연속 돌려차기 1 = 도넛 먼저: 보스 곁 빈 틈 → 반쪽 → 바깥', en: 'Archaic Rockbreaker · Front Combination (in first)', cast: '전방 연속 돌려차기',
            d: [...D0(FG), ...WALL(0, 0), ...CRACK(1, 1), DN(C0, 40, 100, 1), ...L1(1, 'warn'), CQ(C0, 0, 180, 200, 2), ...CRACK2(2, 2), ...L2(3), ZC(C0, 60, 3)],
            cap: '바닥의 금 열두 개 가운데 긴 금 여섯 · 짧은 금 둘에 먼저 빛이 달리고 끝에서 8m 원이 터짐 → 6초 뒤 남은 긴 금 둘 · 짧은 금 둘 · 그 사이 발차기 세 번: 도넛 → 이름대로 반쪽 → 원 · 도넛 먼저면 빛이 안 달린 짧은 금 쪽 보스 곁에 틈 둘이 남음 · 금의 방향은 때마다 다름(그림은 예시)',
            start: 0,
            steps: [
              '[전방 연속 돌려차기] 도넛 + 먼저 빛난 금 끝 여덟: 빛 없는 짧은 금 쪽, 보스 곁 틈 둘로 넷씩.',
              '[후려차기] 「전방」이라 보스 앞(북) 반쪽: 첫 폭발이 끝났으니 모두 남쪽으로.',
              '[안쪽 돌려차기] 원(12m) + 남은 금 끝 넷: 이미 터진 남쪽 가장자리에서 둘 다 피함.'
            ],
            seq: [
              { s: '도넛 + 첫 금', cast: '전방 연속 돌려차기', by: KK, mv: GAPE, face: 0, mk: [] },
              { s: '앞 반쪽', cast: '후려차기', by: KK, mv: SOUT, face: 0, mk: [] },
              { s: '원 + 둘째 금', cast: '안쪽 돌려차기', by: KK, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '빛 없는 짧은 금 쪽이 틈. 빛난 짧은 금 옆은 폭발에 맞음.', 1: '반쪽에 맞으면 지속 피해가 남아 다음 전체에 쓰러지기 쉬움.' },
            kp: ['도넛 = 빛 없는 짧은 금 옆', '그다음 = 터진 자리 바깥'] },

          { h: '연속 돌려차기 2 = 원 먼저: 빛 없는 긴 금 옆 가장자리 → 반쪽 → 보스 곁', en: 'Archaic Rockbreaker · Rear Combination (out first)', cast: '후방 연속 돌려차기',
            d: [...D0(FG), ...WALL(0, 0), ...CRACK(1, 1), ZC(C0, 60, 1), ...L1(1, 'warn'), CQ(C0, 180, 180, 200, 2), ...CRACK2(2, 2), ...L2(3), DN(C0, 40, 100, 3)],
            cap: '첫 표시가 원(12m)이면 순서가 반대: 원 → 이름대로 반쪽 → 도넛 · 처음에는 빛이 안 달린 긴 금 쪽 가장자리 두 곳이 비어 있음 · 마지막에는 도넛 안쪽, 둘째 금 끝 사이 틈 둘로 · 그림은 「후방」 예시',
            start: 0,
            steps: [
              '[후방 연속 돌려차기] 원(12m) + 먼저 빛난 금 끝 여덟: 빛 없는 긴 금 쪽 가장자리(북동 · 남서)로 넷씩.',
              '[후려차기] 「후방」이라 보스 뒤(남) 반쪽: 첫 폭발이 끝나면 모두 앞쪽(북)으로.',
              '[바깥쪽 돌려차기] 도넛 + 남은 금 끝 넷: 보스 곁 8m 안, 북 · 남 틈 둘로 넷씩.'
            ],
            seq: [
              { s: '원 + 첫 금', cast: '후방 연속 돌려차기', by: KK, mv: NES, face: 0, mk: [] },
              { s: '뒤 반쪽', cast: '후려차기', by: KK, mv: NHALF, face: 0, mk: [] },
              { s: '도넛 + 둘째 금', cast: '바깥쪽 돌려차기', by: KK, mv: GAPN, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '금 끝 원이 커서(8m) 원 먼저일 때 자리가 더 좁음 → 빛이 달리기 시작하면 바로 확인.' },
            kp: ['원 = 빛 없는 긴 금 끝', '마지막 = 보스 곁'] },

          { h: '고대 파쇄권 = 넷씩 쉐어 → 폭식의 전조(벽 사라짐) → 천승권 = 교대', en: "Archaic Demolish · Gluttony's Augur · Ascendant Fist", cast: '고대 파쇄권',
            d: [...D0(FG), ...WALL(0, 0, 2), ON('H1', LP.H1, 30, 1, 'buf', 1, { c: ORA }), ON('H2', LP.H2, 30, 1, 'buf', 1, { c: ORA }), ZC([0, -34], 9, 3, 'bad', 3, { c: TBC, ok: ['T2'] })],
            cap: '고대 파쇄권 = 힐러 둘에게 쉐어 원(6m) → 서쪽 T1 · H1 · D1 · D3 / 동쪽 T2 · H2 · D2 · D4(예시) · 폭식의 전조 = 전체 + 벽이 사라짐 · 천승권 = 다시 한 번 탱버 → 교대',
            start: 0,
            steps: [
              '[고대 파쇄권] 힐러 둘에게 쉐어 원(6m): 서쪽 넷 · 동쪽 넷으로 갈라짐.',
              '[폭식의 전조] 전체 피해와 함께 벽이 사라짐: 가운데로 모여 광역 치유.',
              '[천승권] 적개심 1위 T2에게 아주 강한 공격: 경감 · T1이 도발로 다시 교대.'
            ],
            seq: [
              { s: '넷씩 쉐어', cast: '고대 파쇄권', by: KK, mv: LP, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '전체', cast: '폭식의 전조', by: KK, mv: MID, face: 0, tint: FLASH, mk: [] },
              { s: '탱버 · 교대', cast: '천승권', by: KK, mv: S(HOME, { T2: [0, -34], T1: [-22, -26] }), face: 'T2', aggro: 'T1', mk: ['T2'], mkc: TBC }
            ],
            roles: [['서쪽 쉐어', '도발'], ['동쪽 쉐어', '탱버 경감'], ['서쪽 · 표식', ''], ['동쪽 · 표식', ''], ['서쪽 쉐어', ''], ['동쪽 쉐어', ''], ['서쪽 쉐어', ''], ['동쪽 쉐어', '']],
            kp: ['T1 조 서 · T2 조 동', '천승권마다 교대'] }
        ] },

      { id: 'pd9s2', name: '혼합 · 뒤죽박죽 연격', color: '#a060d8',
        wake: '마법사와 격투가를 함께 삼킨 보랏빛 모습. 번호가 붙은 구체 넷과 번호가 붙은 네 사람을 순서대로 처리함.',
        cards: [
          { h: '번개 소환 = 구체 1 · 3 · 5 · 7번 + 네 사람 2 · 4 · 6 · 8번 → 본진은 5번과 7번 사이', en: 'Levinstrike Summoning · Scrambled Succession', cast: '번개 소환',
            d: [...D0(MX), ...WALL(0, 1), ...BALLS(2, [])],
            cap: '벽 넷 앞에 번개 구체 넷 · 1번에서 시계 또는 반시계 방향으로 3 · 5 · 7번 · 무작위 네 사람에게 2 · 4 · 6 · 8번 · 번호 없는 넷에게는 파란 표식(빙결 충격 20m)이 하나씩 차례로 옴 · 본진은 5번과 7번 구체 사이 → 네 번 처리한 뒤가 아니라 두 번 처리한 뒤 반대편(1번과 3번 사이)으로 옮김 · 탑 순서 6 → 8 → 2 → 4번 · 화염 충격 순서 2 → 4 → 6 → 8번',
            start: 0,
            steps: [
              '[영혼 격동] 보랏빛 모습으로 바뀌며 전체 피해: 다시 벽 넷이 솟음(동서남북 예시).',
              '[번개 소환] 벽 앞에 구체 넷(시계 방향 1 · 3 · 5 · 7번 예시): 네 사람 머리에 2 · 4 · 6 · 8번.',
              '[뒤죽박죽 연격] 본진은 5번과 7번 사이(남서): 모두 가운데 조금 남서쪽에 모여 준비.'
            ],
            seq: [
              { s: '전체 + 벽', cast: '영혼 격동', by: KK, form: FORM(MX), mv: MID, face: 'T1', tint: { c: '#a060ff', a: 0.2 }, mk: [] },
              { s: '번호', cast: '번개 소환', by: KK, form: NUMS, face: 'T1', mk: DICE, mkc: PUR },
              { s: '본진', cast: '뒤죽박죽 연격', by: KK, mv: CORE, face: 'T1', mk: DICE, mkc: PUR }
            ],
            roles: [['번호 없음(예시)', ''], ['번호 없음(예시)', ''], ['번호 없음(예시)', ''], ['번호 없음(예시)', ''], ['2번(예시)', '셋째 탑'], ['6번(예시)', '첫 탑'], ['4번(예시)', '넷째 탑'], ['8번(예시)', '둘째 탑']],
            sw: { 2: '번호를 받은 사람이 불을 맞을 때마다 본진에서 떨어져야 하니, 본진을 가운데에 너무 붙이지 않기.' },
            kp: ['본진 = 5번과 7번 사이', '탑 = 6 → 8 → 2 → 4번'] },

          { h: '뒤죽박죽 연격 1~4번 = 구체가 반대편에서 터짐 → 탑 · 불 원 · 얼음 큰 원을 동시에', en: 'Scrambled Succession 1–4 · Shock · Firemeld · Icemeld', cast: '방전',
            d: [...D0(MX), ...WALL(0, 0), ...BALLS(0, [1, 3]), ZC([0, 80], 30, 1), ZC([0, 80], 15, 2, 'safe', 2, { c: '#5a8aff' }), BIG(ICS, 100, 2, 'bad', 2, { ok: ['T1'] }), ON('D1', FRS, 30, 2, 'bad', 2), ZC([-80, 0], 30, 3), ZC([-80, 0], 15, 4, 'safe', 4, { c: '#5a8aff' }), BIG(ICS, 100, 4, 'bad', 4, { ok: ['H1'] }), ON('D3', FRS, 30, 4, 'bad', 4)],
            cap: '한 묶음 = ① 보스가 홀수 구체를 반대편 벽으로 참 → 벽 앞에서 6m 폭발 → 탑(3m · 한 명) ② 파란 표식 = 빙결 충격 20m · 짝수 번호 = 화염 충격 6m가 동시에 · 얼음은 본진 맞은편 끝(북동) · 불은 본진 바깥(남서 끝) · 탑은 폭발을 보고 나서 들어감 · 탑이 비면 전체 피해 + 마비',
            start: 0,
            steps: [
              '[방전] 1번 구체가 남쪽 벽에서 터짐: 첫 파란 표식 T1은 북동 끝 · 2번 D1은 남서 끝으로.',
              '[빙결 충격] T1에게 20m 큰 원 · D1에게 불 원(화염 충격): 그동안 6번 D2가 남쪽 탑을 밟음.',
              '[방전] 3번 구체가 서쪽 벽에서 터짐: 다음 표식 H1이 북동 끝 · 4번 D3이 남서 끝 · T1과 D1은 본진으로.',
              '[빙결 충격] H1에게 큰 원 · D3에게 불 원: 그동안 8번 D4가 서쪽 탑을 밟음.'
            ],
            seq: [
              { s: '1번 구체', cast: '방전', by: BL, form: NUMS, bm: { [KK]: { to: [0, -72], leap: true }, [O_(0)]: { to: [0, 76] } }, mv: { T1: ICS, D1: FRS }, face: 180, mk: S(DICE, { T1: '얼음' }), mkc: PUR },
              { s: '얼음 · 불 · 탑', cast: '빙결 충격', by: KK, bm: { [KK]: { to: [-44, 44], leap: true } }, mv: { D2: [0, 80] }, face: 'D1', mk: S(DICE, { T1: '얼음' }), mkc: PUR },
              { s: '3번 구체', cast: '방전', by: BL, bm: { [KK]: { to: [72, 0], leap: true }, [O_(1)]: { to: [-76, 0] } }, mv: { H1: ICS, D3: FRS, T1: CORE.T1, D1: CORE.D1, D2: CORE.D2 }, face: 270, mk: S(DICE, { H1: '얼음' }), mkc: PUR },
              { s: '얼음 · 불 · 탑', cast: '빙결 충격', by: KK, bm: { [KK]: { to: [-44, 44], leap: true } }, mv: { D4: [-80, 0] }, face: 'D3', mk: S(DICE, { H1: '얼음' }), mkc: PUR }
            ],
            roles: [['첫 얼음(예시)', '북동 끝'], ['본진', ''], ['둘째 얼음(예시)', '북동 끝'], ['본진', ''], ['2번 · 첫 불', '남서 끝'], ['6번 · 첫 탑', '남'], ['4번 · 둘째 불', '남서 끝'], ['8번 · 둘째 탑', '서']],
            sw: { 0: '탑 자리에 미리 가 있으면 구체 폭발에 맞음.', 1: '얼음 · 불 · 탑 모두 받는 마법 피해를 늘려, 둘을 겹쳐 맞으면 쓰러짐.' },
            kp: ['얼음 = 본진 맞은편 끝', '불 = 본진 바깥 · 탑 = 터진 뒤'] },

          { h: '뒤죽박죽 연격 5~8번 = 본진을 반대편(1번과 3번 사이)으로 옮겨 똑같이', en: 'Scrambled Succession 5–8', cast: '방전',
            d: [...D0(MX, [-44, 44]), ...WALL(0, 0), ...[2, 3].map(i => ({ b: O_(i), xy: ORB4[i], r: 7, c: '#9a6af0', env: 1, gq: i === 2 ? 1 : 3, out: 'fade' })), ZC([0, -80], 30, 1), ZC([0, -80], 15, 2, 'safe', 2, { c: '#5a8aff' }), BIG(ICW, 100, 2, 'bad', 2, { ok: ['T2'] }), ON('D2', FRN, 30, 2, 'bad', 2), ZC([80, 0], 30, 3), ZC([80, 0], 15, 4, 'safe', 4, { c: '#5a8aff' }), BIG(ICW, 100, 4, 'bad', 4, { ok: ['H2'] }), ON('D4', FRN, 30, 4, 'bad', 4)],
            cap: '두 번째 얼음까지 끝나면 본진을 얼음이 터진 쪽(북동)으로 옮김 · 이번에는 얼음 표식이 남서 끝 · 불(6번 · 8번)은 북동 끝 · 탑은 2번이 북 · 4번이 동 · 움직이는 거리가 긴 2번과 6번은 전력 질주를 써도 좋음 · 끝나면 보스가 다시 나타남',
            start: 0,
            steps: [
              '[방전] 5번 구체가 북쪽 벽에서 터짐: 본진은 북동으로 · 셋째 표식 T2는 남서 끝 · 6번 D2는 북동 끝.',
              '[빙결 충격] T2에게 20m 큰 원 · D2에게 불 원(화염 충격): 그동안 2번 D1이 북쪽 탑을 밟음.',
              '[방전] 7번 구체가 동쪽 벽에서 터짐: 넷째 표식 H2가 남서 끝 · 8번 D4가 북동 끝 · T2와 D2는 본진으로.',
              '[빙결 충격] H2에게 큰 원 · D4에게 불 원: 그동안 4번 D3이 동쪽 탑을 밟음.'
            ],
            seq: [
              { s: '5번 구체', cast: '방전', by: BL, form: { [O_(2)]: { lb: '5번' }, [O_(3)]: { lb: '7번' } }, bm: { [KK]: { to: [0, 72], leap: true }, [O_(2)]: { to: [0, -76] } }, mv: S(COREN, { T2: ICW, D2: FRN }), face: 0, mk: S(DICE, { T2: '얼음' }), mkc: PUR },
              { s: '얼음 · 불 · 탑', cast: '빙결 충격', by: KK, bm: { [KK]: { to: [44, -44], leap: true } }, mv: { D1: [0, -80] }, face: 'D2', mk: S(DICE, { T2: '얼음' }), mkc: PUR },
              { s: '7번 구체', cast: '방전', by: BL, bm: { [KK]: { to: [-72, 0], leap: true }, [O_(3)]: { to: [76, 0] } }, mv: { H2: ICW, D4: FRN, T2: COREN.T2, D2: COREN.D2, D1: COREN.D1 }, face: 90, mk: S(DICE, { H2: '얼음' }), mkc: PUR },
              { s: '얼음 · 불 · 탑', cast: '빙결 충격', by: KK, bm: { [KK]: { to: [44, -44], leap: true } }, mv: { D3: [80, 0] }, face: 'D4', mk: S(DICE, { H2: '얼음' }), mkc: PUR }
            ],
            roles: [['본진', ''], ['셋째 얼음(예시)', '남서 끝'], ['본진', ''], ['넷째 얼음(예시)', '남서 끝'], ['2번 · 셋째 탑', '북'], ['6번 · 셋째 불', '북동 끝'], ['4번 · 넷째 탑', '동'], ['8번 · 넷째 불', '북동 끝']],
            sw: { 0: '둘째 얼음이 터지기 전에 먼저 건너가면 큰 원에 맞음.' },
            kp: ['둘째 얼음 뒤 본진 이동', '탑 = 2번 북 · 4번 동'] },

          { h: '빙의 쌍격 = 보스가 돌아오자마자 이중 시전과 같은 기술 → 폭식의 전조', en: "Two Minds · Gluttony's Augur", cast: '빙의 쌍격',
            d: [...D0(MX, [44, -44]), ...WALL(0, 0, 3), DN(C0, 70, 150, 1), ...THU(80, 1), DN(C0, 40, 150, 2), ...PILES(34, 30, 2)],
            cap: '이중 시전과 같은 규칙: 불이면 짝 쉐어 · 번개면 8방향 산개 · 번쩍인 쪽이 강해짐 → 보스가 가운데로 돌아오는 순간 손의 색부터 확인 · 이어서 폭식의 전조 = 전체 + 벽이 사라짐',
            start: 0,
            steps: [
              '[빙의 쌍격] 보스가 가운데로 돌아와 번개 · 얼음, 번개가 번쩍임(예시): 8방향으로 안전 원 끝까지.',
              '[빙의 쌍격] 불 · 얼음에 얼음이 번쩍였다면: 짝끼리 보스 곁 8m 안에서 쉐어.',
              '[폭식의 전조] 전체 피해와 함께 벽이 사라짐: 가운데로 모여 광역 치유.'
            ],
            seq: [
              { s: '번개 강화', cast: '빙의 쌍격', by: KK, bm: { [KK]: { to: [0, 0], leap: true } }, mv: CLK(65), face: 'T1', tint: { c: '#9a6aff', a: 0.16 }, mk: [] },
              { s: '얼음 강화 짝', cast: '빙의 쌍격', by: KK, mv: PR(34), face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '전체', cast: '폭식의 전조', by: KK, mv: MID, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['북 · D3', '북'], ['남 · D2', '남'], ['서 · D1', '서'], ['동 · D4', '동'], ['서 · H1', '남서'], ['남 · T2', '남동'], ['북 · T1', '북서'], ['동 · H2', '북동']],
            kp: ['이중 시전과 같은 자리', '벽은 전조 때 사라짐'] }
        ] },

      { id: 'pd9s3', name: '야수', color: '#4aa870',
        wake: '초록빛 야수. 혜성 넷 가운데 금이 간 둘만 터뜨리고 멀쩡한 둘을 끝까지 지키는 것이 전부임.',
        cards: [
          { h: '대소용돌이 넷 + 혜성 넷 → 가운데에서 버티고 금 간 혜성 둘 찾기', en: 'Charybdis · Comet · Comet Impact', cast: '혜성',
            d: [...D0(BT), ...PUD.map(p => ZC(p, 30, 1, 'warn', 1)), ...MANY(VT, PUD, 4, '#4a9a8a', 2, 3), ...PUD.map(p => ZC(p, 30, 2, 'bad', 3)), ...CQ4.map(p => ZC(p, 50, 2, 'bad', 2, { falloff: 0.2 })), ...CQ4.map((p, i) => ({ b: NM(CM, i), xy: p, r: 9, c: i > 1 ? '#6a5a50' : CMC, sq: 3, gq: 3, md: i > 1 ? '금' : '', nl: i ? 1 : 0 }))],
            cap: '대소용돌이 = 십자 또는 대각 네 곳에 장판(6m · 황도 메테오까지 남음 · 밟으면 지속 피해) · 혜성 = 나머지 네 곳에 거리 감쇠 → 가운데가 가장 덜 아픔 · 떨어진 바위 둘은 멀쩡하고 둘은 금이 가 있음 · 바위는 공격에 닿으면 한 단계 부서짐(멀쩡함 → 금 → 산산조각) · 그림은 십자 장판 · 남쪽 둘이 금 간 예시',
            start: 0,
            steps: [
              '[대소용돌이] 야수로 바뀐 뒤 네 곳(동서남북 · 예시)에 원: 가운데 보스 곁으로 모임.',
              '[혜성 낙하] 대각 네 곳에 혜성: 가까울수록 아프니 가운데에서 광역 치유 · 소용돌이는 계속 남음.',
              '[혜성] 바위 넷 가운데 금 간 둘(남동 · 남서 예시)을 확인: 북쪽부터 시계 방향으로 첫째는 딜러 · 둘째는 탱커와 힐러.'
            ],
            seq: [
              { s: '장판 넷', cast: '대소용돌이', by: KK, form: FORM(BT), mv: MIDT, face: 'T1', mk: [] },
              { s: '혜성 넷', cast: '혜성 낙하', by: KK, face: 'T1', tint: FLASH, mk: [] },
              { s: '금 간 둘', cast: '혜성', by: KK, mv: S(CARD4(TH, 26), { D3: [14, 34], D4: [30, 14], D2: [30, 30], D1: [-22, 24] }), face: 'T1', mk: [] }
            ],
            roles: [['', '첫 벼락 북'], ['', '첫 벼락 남'], ['광역 치유', '첫 벼락 서'], ['광역 치유', '첫 벼락 동'], ['', '첫째 금 혜성'], ['', '첫째 금 혜성'], ['', '첫째 금 혜성'], ['', '첫째 금 혜성']],
            kp: ['혜성 낙하 = 가운데', '금 간 둘 = 터뜨릴 것'] },

          { h: '벼락(가까운 넷) + 마수 담즙(가장 먼 한 명 · 4인 쉐어) 두 번 → 금 간 혜성만 터뜨리기', en: 'Thunderbolt · Beastly Bile · Burst', cast: '마수 담즙',
            d: [...D0(BT), ...MANY(VT, PUD, 4, '#4a9a8a'), ...PUD.map(p => ZC(p, 30)), ...CQ4.map((p, i) => Object.assign({ b: NM(CM, i), xy: p, r: 9, c: i > 1 ? '#6a5a50' : CMC, md: i > 1 ? '금' : '', nl: i ? 1 : 0 }, i > 1 ? { gq: i + 1, out: 'fade' } : {})), ...CONES(1), ZC([40, 40], 30, 1, 'buf', 1, { c: ORA }), ...CONES(2), ZC([-40, 40], 30, 2, 'buf', 2, { c: ORA }), ZC(CQ4[2], 50, 3), ZC(CQ4[3], 50, 4)],
            cap: '마수 담즙과 벼락이 동시에 · 벼락 = 보스에게 가장 가까운 넷에게 45° 부채꼴 → 소용돌이가 있는 십자 방향으로 정확히(조금만 틀어져도 멀쩡한 혜성이 맞음) · 마수 담즙 = 가장 먼 사람에게 6m 쉐어 → 넷이 금 간 혜성 앞에 모임 · 맞은 쪽은 번개 / 어둠 저항이 떨어져 두 번째는 역할을 바꿈 · 담즙에 맞은 금 간 혜성은 6초 뒤 산산조각(10m)',
            start: 0,
            steps: [
              '[벼락] 탱커와 힐러가 보스 곁 십자에서 부채꼴 넷 유도: 딜러 넷은 첫째 금 혜성(남동) 앞에서 담즙 쉐어.',
              '[마수 담즙] 두 번째는 교대: 딜러가 보스 곁 십자 · 탱커와 힐러가 둘째 금 혜성(남서) 앞에서 쉐어.',
              '[산산조각] 첫째 금 혜성(남동)이 터짐(10m): 탱커와 힐러는 바로 남서 혜성에서도 벗어나 북쪽으로.',
              '[산산조각] 둘째 금 혜성(남서)이 터짐: 멀쩡한 북서 · 북동 혜성만 남음.'
            ],
            seq: [
              { s: '첫 번째', cast: '벼락', by: KK, mv: S(CARD4(TH, 20), BST(1, DP)), face: 'T1', mk: ['D1'], mkc: ORA },
              { s: '두 번째', cast: '마수 담즙', by: KK, mv: S(CARD4(DP, 20), BST(-1, TH)), face: 0, mk: ['T1'], mkc: ORA },
              { s: '남동 폭발', cast: '산산조각', by: CM, mv: { T1: [0, -34], T2: [-14, -28], H1: [-32, -12], H2: [14, -30], D3: [0, -20], D4: [22, -6], D2: [-6, 24], D1: [-20, 4] }, face: 0, mk: [] },
              { s: '남서 폭발', cast: '산산조각', by: CM, mv: { D2: [12, 22] }, face: 0, mk: [] }
            ],
            roles: [['북 · 벼락', '남서 쉐어'], ['남 · 벼락', '남서 쉐어'], ['서 · 벼락', '남서 쉐어'], ['동 · 벼락', '남서 쉐어'], ['남동 쉐어', '서 · 벼락'], ['남동 쉐어', '남 · 벼락'], ['남동 쉐어', '북 · 벼락'], ['남동 쉐어', '동 · 벼락']],
            sw: { 0: '부채꼴이 멀쩡한 혜성에 닿으면 금이 가서 메테오를 막지 못함.', 1: '같은 기술을 두 번 맞으면 저항 감소로 쓰러짐.' },
            why: { T1: '첫 벼락은 북쪽 · 두 번째는 남서에서 쉐어.', D3: '첫 번째는 남동 쉐어 · 두 번째 벼락은 북쪽.' },
            kp: ['벼락 = 소용돌이 쪽 십자', '담즙 = 금 간 혜성 앞'] },

          { h: '황도 메테오 = 표식 없는 혜성 뒤에 숨기 → 산산조각 → 짐승의 격분 = 전체', en: 'Ecliptic Meteor · Burst · Beastly Fury', cast: '황도 메테오',
            d: [...D0(BT), ...MANY(VT, PUD, 4, '#4a9a8a', 0, 2), ...PUD.map(p => ZC(p, 30, 0, 'bad', 0, { env: 1, gq: 2 })), { b: CM, xy: CQ4[0], r: 9, c: CMC, gq: 3, out: 'fade' }, { b: CM + '#2', xy: CQ4[1], r: 9, c: CMC, gq: 2, out: 'fade', nl: 1 }, ZC(CQ4[1], 22, 1, 'warn', 1, { c: '#ff3a2a' }), { z: 'shadow', from: CQ4[1], block: [CQ4[0]], br: 20, len: 210, clip: 1, k: 'bad', sq: 2, gq: 2 }, ZC(CQ4[0], 50, 3)],
            cap: '남은 멀쩡한 혜성 둘 가운데 하나에 붉은 표식 → 거기로 메테오가 떨어짐 → 표식 → 다른 혜성 → 나 순서로 한 줄이 되게 숨음 · 곧이어 숨었던 혜성도 터지므로(10m) 바로 물러남 · 짐승의 격분 = 전체 · 그림은 북동 혜성에 표식 예시',
            start: 0,
            steps: [
              '[황도 메테오] 북동 혜성에 붉은 표식(예시): 표식 없는 북서 혜성의 서쪽 뒤로 모임.',
              '[황도 메테오] 북동에 메테오가 떨어짐: 북서 혜성이 가려 준 그늘 안이라 무사.',
              '[산산조각] 숨었던 북서 혜성이 터짐(10m): 바로 남동쪽으로 물러남.',
              '[짐승의 격분] 피할 수 없는 전체 피해: 가운데로 모여 광역 치유.'
            ],
            seq: [
              { s: '붉은 표식', cast: '황도 메테오', by: KK, mv: HIDW, face: 0, mk: [] },
              { s: '메테오', cast: '황도 메테오', by: KK, face: 0, tint: { c: '#ff5a30', a: 0.25 }, mk: [] },
              { s: '북서 폭발', cast: '산산조각', by: CM, mv: SAFEE, face: 'T1', mk: [] },
              { s: '전체', cast: '짐승의 격분', by: KK, mv: MID, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '표식 붙은 혜성 뒤에 숨으면 메테오를 바로 맞음.' },
            kp: ['표식 → 혜성 → 나', '맞은 뒤 바로 물러남'] }
        ] },

      { id: 'pd9s4', name: '혼합 2 · 합성 연격', color: '#8a5ad8',
        wake: '다시 보랏빛 혼합 모습. 앞에서 배운 지열참과 이중 시전이 겹치고, 두 번째 번호 기술이 나옴.',
        cards: [
          { h: '거듭되는 죽음 → 고대 지열참(짝 넉백) + 이중 시전 = 금 끝을 피하며 내 자리로', en: 'Duality of Death · Archaic Rockbreaker + Dualspell', cast: '이중 시전',
            d: [...D0(MX), ON('T1', SHAKE.T1, 30, 1, 'bad', 1, { c: '#e8702a' }), ON('T2', SHAKE.T2, 30, 1, 'bad', 1, { c: '#5ab870' }), ...WALL(45, 2), ZC(C0, 30, 2), ...PRS.map(([a, b, ang]) => ZC(P(ang - 45, 82), 30, 3, 'buf', 3, { c: ORA, ok: R8 })), ...CRACK(4, 4), ...L1(4), ...CRACK2(5, 5), ...L2(5), DN(C0, 70, 150, 6), ...PILES(62, 60, 6)],
            cap: '거듭되는 죽음 = 탱커 둘 원 두 번(교대) → 벽이 대각이면(예시) 짝은 시계 반대 방향 벽으로: 북 짝 → 북서 · 서 짝 → 남서 · 남 짝 → 남동 · 동 짝 → 북동 · 이번에는 발차기가 없고 이중 시전(항상 불 + 얼음)이 겹침 → 둘째 금 끝을 피하자마자 번쩍인 그림대로 짝 쉐어라 처음부터 자기 자리 근처에서 피하기',
            start: 0,
            steps: [
              '[거듭되는 죽음] 탱커 둘에게 불 · 바람 원이 두 번: 앞에서처럼 갈라져 한 번 맞고 교대.',
              '[고대 지열참] 대각에 벽(예시) + 가운데 원(6m): 짝끼리 시계 반대 방향 벽 앞에 섬.',
              '[충격파] 가운데에서 21m 넉백: 벽에서 멈춘 자리 그대로 2인 쉐어.',
              '[고대 지열참] 이중 시전이 시작되는 동안 첫 금 끝 여덟: 빛 없는 긴 금 쪽(북동 · 남서)으로.',
              '[고대 지열참] 둘째 금 끝 넷: 이미 터진 자기 짝 자리(동서남북)로 가서 번쩍임을 확인.',
              '[불더미] 불이 번쩍임(예시): 안전 원(14m) 바로 안쪽에서 짝 쉐어 · 얼음이면 보스 곁.'
            ],
            seq: [
              { s: '탱커 둘', cast: '거듭되는 죽음', by: KK, form: FORM(MX), mv: S(SHAKE, { D1: [-22, 16], D2: [22, 16], H1: [-30, 36], H2: [30, 36], D3: [-8, 40], D4: [8, 40] }), face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '대각 벽', cast: '고대 지열참', by: KK, mv: PR(37, -45), face: 'T1', mk: [] },
              { s: '넉백 · 쉐어', cast: '충격파', by: KK, kb: { from: C0, d: 45, arrow: true }, face: 'T1', mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '첫 금 끝', cast: '고대 지열참', by: KK, mv: NESW, face: 0, mk: [] },
              { s: '둘째 금 끝', cast: '고대 지열참', by: KK, mv: S(PR(66), { H2: [88, 7], D4: [88, -7], H1: [-88, -7], D1: [-88, 7] }), face: 'T1', mk: [] },
              { s: '불 강화', cast: '불더미', by: KK, mv: PR(63), face: 'T1', tint: FLASH, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA }
            ],
            roles: [['북서 벽', '북 · D3'], ['남동 벽', '남 · D2'], ['남서 벽', '서 · D1'], ['북동 벽', '동 · D4'], ['남서 벽', '서 · H1'], ['남동 벽', '남 · T2'], ['북서 벽', '북 · T1'], ['북동 벽', '동 · H2']],
            sw: { 4: '둘째 폭발에서 이중 시전까지 짧음 → 멀리 피하면 짝에게 못 돌아옴.' },
            kp: ['대각 벽 = 시계 반대 칸', '금 끝은 내 자리 근처에서 피하기'] },

          { h: '합성 연격 = 가장 먼 넷이 1~4번 → 서 · 동 끝 번갈아 · 나머지 넷은 남쪽에서 화염격 쉐어', en: 'Chimeric Succession · Icemeld · Front/Rear Firestrikes · Swinging Kick', cast: '합성 연격',
            d: [...D0(MX), BIG(WR, 100, 2, 'bad', 2, { ok: ['H1'] }), BIG(ER, 100, 3, 'bad', 3, { ok: ['H2'] }), ZC([0, 80], 30, 4, 'buf', 4, { c: ORA }), BIG(WR, 100, 5, 'bad', 5, { ok: ['D3'] }), BIG(ER, 100, 5, 'bad', 5, { ok: ['D4'] }), CQ([0, 50], 180, 180, 220, 6)],
            cap: '시전이 끝날 때 보스에게서 가장 먼 넷 = 1~4번(그림은 힐러와 원거리 딜러) · 빙결 충격 20m가 약 3초 간격으로 1 → 2 → 3 → 4번 → 1 · 3번은 서쪽 끝 · 2 · 4번은 동쪽 끝(예시) · 겹불꽃 충격 = 번호 없는 사람 가운데 가장 먼 쪽으로 뛰어들어 넷이 쉐어 → 처음 자리에서 멀수록 덜 아픔 · 이어서 후려차기 = 전방 · 후방 이름대로 반쪽',
            start: 0,
            steps: [
              '[합성 연격] 먼 넷에게 1~4번: 힐러와 원거리는 북쪽 멀리 · 탱커와 근접은 보스 곁 남쪽.',
              '[빙결 충격] 1번 H1이 서쪽 끝에서 큰 원: 3 · 4번은 북쪽 가운데 · 번호 없는 넷은 남쪽 끝.',
              '[빙결 충격] 2번 H2가 동쪽 끝에서 큰 원: 끝난 H1은 북쪽으로 비키고 3번 D3이 서쪽 끝으로.',
              '[전방 연속 화염격] 보스가 남쪽 넷에게 뛰어들어 쉐어(6m): 넷이 가장자리에 모여 나눠 맞음.',
              '[빙결 충격] 3번 D3 서쪽 · 4번 D4 동쪽에서 차례로 큰 원: 나머지는 북 · 남 끝에 그대로.',
              '[후려차기] 「전방」이라 보스가 바라보는 남쪽 반: 남쪽 넷은 보스를 지나 북쪽으로.'
            ],
            seq: [
              { s: '1~4번', cast: '합성 연격', by: KK, mv: FAR4, face: 180, mk: { H1: 1, H2: 2, D3: 3, D4: 4 }, mkc: BLU },
              { s: '1번 서쪽', cast: '빙결 충격', by: KK, mv: S(S4, { H1: WR, H2: ER, D3: [0, -66], D4: [8, -80] }), face: 'H1', mk: { H1: 1, H2: 2, D3: 3, D4: 4 }, mkc: BLU },
              { s: '2번 동쪽', cast: '빙결 충격', by: KK, mv: { H1: [-30, -72], D3: WR, D4: [-14, -84] }, face: 'H2', mk: { H2: 2, D3: 3, D4: 4 }, mkc: BLU },
              { s: '화염격 쉐어', cast: '전방 연속 화염격', by: KK, bm: { [KK]: { to: [0, 50], leap: true } }, mv: { D4: ER, H2: [30, -72] }, face: 180, mk: { T2: '쉐어', D3: 3, D4: 4 }, mkc: ORA },
              { s: '3 · 4번', cast: '빙결 충격', by: KK, mv: { H1: [-7, -80], H2: [7, -80] }, face: 180, mk: { D3: 3, D4: 4 }, mkc: BLU },
              { s: '앞 반쪽', cast: '후려차기', by: KK, mv: { T1: [-24, 30], T2: [24, 30], D1: [-9, 24], D2: [9, 24], D3: [-50, 0], D4: [50, 0], H1: [-20, -20], H2: [20, -20] }, face: 180, mk: [] }
            ],
            roles: [['보스 곁 남', '남쪽 쉐어'], ['보스 곁 남', '남쪽 쉐어'], ['1번(예시) · 서', '북으로 비킴'], ['2번(예시) · 동', '북으로 비킴'], ['보스 곁 남', '남쪽 쉐어'], ['보스 곁 남', '남쪽 쉐어'], ['3번(예시) · 서', ''], ['4번(예시) · 동', '']],
            sw: { 1: '큰 원에 함께 맞으면 받는 마법 피해가 늘어 다음에 쓰러짐.', 3: '쉐어 넷이 가운데 가까이 있으면 피해가 아주 큼.' },
            kp: ['홀수 = 서 · 짝수 = 동(예시)', '전방 = 보스 뒤로 · 후방 = 앞에 남기'] }
        ] },

      { id: 'pd9s5', name: '마법사 2 · 격노', color: '#a03a3a',
        wake: '새 기술 없이 배운 기술만 되풀이됨. 이중 시전은 불 · 번개 어느 쪽이든 나올 수 있으니 손 색부터 확인.',
        cards: [
          { h: '빙의 쌍격 → 이중 시전 셋 · 폭식의 전조 · 거듭되는 죽음 → 영혼 분열 = 격노', en: 'Two Minds · Dualspell ×3 · Duality of Death · Disintegration', cast: '영혼 분열',
            d: [...D0(MX, [0, 50]), DN(C0, 40, 150, 1), ...THU(40, 1), DN(C0, 70, 150, 3), ...PILES(62, 60, 3), DN(C0, 40, 150, 4), ...PILES(34, 30, 4), ON('T1', SHAKE.T1, 30, 5, 'bad', 5, { c: '#e8702a' }), ON('T2', SHAKE.T2, 30, 5, 'bad', 5, { c: '#5ab870' }), DN(C0, 70, 150, 6), ...THU(80, 6)],
            cap: '빙의 쌍격 → 마법사로 바뀜(영혼 격동 전체) → 이중 시전 → 폭식의 전조 → 이중 시전 → 거듭되는 죽음 → 이중 시전 → 폭식의 전조 → 마지막 영혼 포식 → 영혼 분열(10초 시전) = 격노 · 전투 시작 뒤 약 9분 57초 · 속성과 강화는 매번 무작위(그림은 예시)',
            start: 0,
            steps: [
              '[빙의 쌍격] 보스가 가운데로 · 번개 · 얼음에 얼음이 번쩍임(예시): 8방향으로 보스 곁.',
              '[영혼 격동] 파란 마법사로 바뀌며 전체 피해: 가운데로 모여 광역 치유.',
              '[이중 시전] 불이 번쩍임(예시): 안전 원 14m 안쪽에서 짝 쉐어 → 폭식의 전조.',
              '[이중 시전] 얼음이 번쩍임(예시): 보스 곁 8m 안에서 짝 쉐어.',
              '[거듭되는 죽음] 탱커 둘에게 원 두 번: 한 번 맞고 교대.',
              '[이중 시전] 번개가 번쩍임(예시): 8방향으로 안전 원 끝까지 → 폭식의 전조.',
              '[영혼 분열] 마지막 영혼 포식 뒤 10초 시전이 끝나면 전멸: 그 전에 처치.'
            ],
            seq: [
              { s: '빙의 쌍격', cast: '빙의 쌍격', by: KK, bm: { [KK]: { to: [0, 0], leap: true } }, mv: CLK(35), face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: [] },
              { s: '마법사 2', cast: '영혼 격동', by: KK, form: FORM(MG), mv: MID, face: 'T1', tint: { c: '#4a8aff', a: 0.2 }, mk: [] },
              { s: '불 강화', cast: '이중 시전', by: KK, mv: PR(63), face: 'T1', tint: FLASH, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '얼음 강화', cast: '이중 시전', by: KK, mv: PR(34), face: 'T1', tint: { c: '#6ac8ff', a: 0.16 }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '탱커 둘', cast: '거듭되는 죽음', by: KK, mv: S(SHAKE, { D1: [-22, 16], D2: [22, 16], H1: [-30, 36], H2: [30, 36], D3: [-8, 40], D4: [8, 40] }), face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '번개 강화', cast: '이중 시전', by: KK, mv: CLK(65), face: 'T1', tint: { c: '#9a6aff', a: 0.16 }, mk: [] },
              { s: '격노', cast: '영혼 분열', by: KK, form: FORM(MX), mv: HOME, face: 'T1', tint: { c: '#c02a4a', a: 0.3 }, mk: [] }
            ],
            roles: [['북 · D3', '북서 원'], ['남 · D2', '북동 원'], ['서 · D1', '광역 치유'], ['동 · D4', '광역 치유'], ['서 · H1', ''], ['남 · T2', ''], ['북 · T1', ''], ['동 · H2', '']],
            sw: { 6: '10초 시전이 끝나면 체력과 상관없이 전멸.' },
            kp: ['손 색 → 자리 · 번쩍임 → 거리', '10초 시전 = 격노'] }
        ] }
    ])),
    GL: [
      ['이중 시전', '어디로?', '불 = 짝 동서남북 · 번개 = 8방향 · 얼음 강화면 보스 곁.'],
      ['고대 지열참', '누구와?', '짝끼리 벽 정면 · 대각 벽이면 시계 반대 방향 한 칸.'],
      ['뒤죽박죽 연격', '순서는?', '탑 6 → 8 → 2 → 4번 · 불 2 → 4 → 6 → 8번.'],
      ['파란 표식', '어디로?', '본진 맞은편 끝 · 터지면 본진으로.'],
      ['금 간 혜성', '누가?', '북쪽부터 시계 방향 첫째 = 딜러 · 둘째 = 탱커와 힐러.'],
      ['황도 메테오', '어디로?', '붉은 표식이 없는 혜성 뒤.'],
      ['합성 연격', '누가?', '가장 먼 넷이 번호 · 홀수 서 · 짝수 동(예시).']
    ],
    EV: [
      ['pd9s0', 12, '폭식의 전조', 'aoe', null, 0, 3],
      ['pd9s0', 32, '영혼 격동', 'aoe', null, 0, 4],
      ['pd9s0', 47, '거듭되는 죽음', 'tb', 'T1·T2', 1, 1],
      ['pd9s1', 121, '영혼 격동', 'aoe', null, null, null],
      ['pd9s1', 134, '천승권', 'tb', 'T1', 0, 1],
      ['pd9s1', 149, '고대 지열참', 'stack', null, 0, 5],
      ['pd9s1', 169, '고대 파쇄권', 'stack', null, 3, 1],
      ['pd9s1', 176, '폭식의 전조', 'aoe', null, 3, 2],
      ['pd9s1', 187, '천승권', 'tb', 'T2', 3, 3],
      ['pd9s2', 215, '영혼 격동', 'aoe', null, 0, 1],
      ['pd9s2', 272, '폭식의 전조', 'aoe', null, 3, 3],
      ['pd9s3', 297, '영혼 격동', 'aoe', null, null, null],
      ['pd9s3', 355, '짐승의 격분', 'aoe', null, 2, 4],
      ['pd9s4', 381, '영혼 격동', 'aoe', null, null, null],
      ['pd9s4', 394, '거듭되는 죽음', 'tb', 'T1·T2', 0, 1],
      ['pd9s4', 406, '고대 지열참', 'stack', null, 0, 3],
      ['pd9s4', 426, '폭식의 전조', 'aoe', null, null, null],
      ['pd9s4', 454, '전방 연속 화염격', 'stack', null, 1, 4],
      ['pd9s5', 493, '영혼 격동', 'aoe', null, 0, 2],
      ['pd9s5', 514, '폭식의 전조', 'aoe', null, null, null],
      ['pd9s5', 535, '거듭되는 죽음', 'tb', 'T1·T2', 0, 5],
      ['pd9s5', 557, '폭식의 전조', 'aoe', null, null, null],
      ['pd9s5', 585, '영혼 격동', 'aoe', null, null, null]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '천옥편 영웅 1층 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 937 마의 전당 판데모니움: 천옥편(영웅) 1 · 코퀴토스(BNpcName 12369) · 번개 구체(12371) · 혜성(12372) · 폭식의 전조(814C · 814D) · 영혼 포식(8118~811A · 817B) · 영혼 격동(811B) · 거듭되는 죽음(8151) · 파이쟈(8152 원 6m) · 에어로쟈(8153 원 6m) · 이중 시전(8154 · 8155) · 불더미(8156 원 6m · 8158 원 12m) · 블리자가(8157 안전 14m · 8159 안전 8m) · 선더가(815A 폭 16m · 815B 폭 8m) · 융기(815E 폭 16m × 4m) · 고대 지열참(815F 원 6m · 8161 원 8m · 8162 쉐어 6m) · 충격파(8160) · 전방 · 후방 연속 돌려차기(8167~816A) · 안쪽 · 바깥쪽 돌려차기(8238 원 12m · 8239 도넛) · 후려차기(8222 · 8223 · 8795 · 8796 부채꼴 180°) · 고대 파쇄권(816D · 816E 원 6m) · 천승권(816F) · 번개 소환(817C) · 뒤죽박죽 연격(817D) · 방전(817F 원 6m · 8181 탑 3m · 8182) · 화염 충격(8180 원 6m) · 빙결 충격(8183 · 8190~8192 원 20m) · 빙의 쌍격(8184 · 8185) · 대소용돌이(8170 · 8171 원 6m) · 혜성(8172) · 혜성 낙하(8173) · 산산조각(8174 원 10m) · 황도 메테오(8175 · 8188) · 마수 담즙(8177 · 8178 원 6m) · 벼락(8179 · 817A 부채꼴) · 짐승의 격분(8186 · 8187) · 합성 연격(81BB) · 전방 · 후방 연속 화염격(878E · 878F) · 겹불꽃 충격(8793 · 8794 원 6m) · 영혼 분열(818A · 818B).'
      + ' 자료: 영문 위키(영웅 기술 설명 · 순서) · 공개 타임라인(cactbot p9s) · 공개 모듈(BossmodReborn P9SKokytos: 벽 자리 19.5m · 넉백 21m · 구체 반대편 16m · 탑 순서 6 → 8 → 2 → 4 · 벼락 45°) · 한국어 공략표(기믹별 자리 그림 · 금의 모양) · 한국어 공략 글(산개 · 짝 · 우선순위).'
      + ' 확인 못 함: 바닥 가장자리에 닿으면 어떻게 되는지(자료에 없음 · 글은 닿지 않게만 적음) · 뒤죽박죽 연격 · 합성 연격 대상(무작위 · 그림은 예시) · 겹불꽃 충격의 거리 감쇠 세기(자료마다 설명이 다름) · 소용돌이가 정확히 언제 사라지는지 · 영상 내용(자막을 못 봐서 안 씀) · 짝 · 산개 · 번호 자리는 파티마다 다를 수 있는 예시.'
      + ' 엔진 바람: 바닥의 금을 따라 빛이 달리는 표현 · 화면 가운데에 크게 번쩍이는 원소 그림 · 사람 머리 위 번호 주사위.'
  });
})();
