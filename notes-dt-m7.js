/* notes-dt-m7.js — 아르카디아 선수권: 크루저급 3 + 크루저급(영웅) 3 (브루트 어보미네이터)
 * 열쇠 arc3 · arcs3 · 페이즈 ar7n0~ar7n3 · ar7s0~ar7s6 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1023 · 1024 · BNpcName 13755 새싹 어보미네이터 · 13756 브루트 어보미네이터 · Action A518~A558 · A55B~A5B3 · A638 · A639 · A892 · A894 · A90A~A90E · A94B · A94C · A95E 한글 이름 · 범위 · Status 437 · 2941 · 4466~4469)
 *       · 영문 위키(일반 순서 · 처리) · 공개 타임라인(cactbot r7s) · 공개 모듈(BossmodReborn M07N · M07S 크기 · 중심 · 두 번째 바닥) · 한국 공략 시트 둘(자리 그림 · 처리 · 시각)
 * 지형: 1 · 3페이즈 = 한 변 40m 네모 → 1m = 5 · 2페이즈 = 25m × 50m 세로 바닥(보스가 매달리는 벽 셋) → 1m = 4 · 3페이즈는 둘레가 불바다 · 동서남북에 벽.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const AB = '브루트 어보미네이터', ABC = '#5a8a3a', BD = '새싹 어보미네이터', BDC = '#9a5ab0', SAC = '포자 주머니', SAX = '#8a6a3a';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a';
  const M = 5; // 1m
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CN = (xy, dir, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len: 300, k, clip: 1, sq, gq: gq || sq }, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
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
  const HOLD = c => { const n = c.steps.length; c.d.forEach(o => { if (!o || !o.b || o.z || o.pop || !o.gq || o.gq === o.sq) return;
    const p = c.seq.slice(0, o.gq).reduce((a, s) => { const v = s.bm && s.bm[o.b]; const q = v && LAST(v.to || v); return Array.isArray(q) ? q : a; }, o.xy); if (!Array.isArray(p)) return;
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; return [LAST(z.a || z.xy), z.b].some(q => Array.isArray(q) && Math.hypot(q[0] - p[0], q[1] - p[1]) < 14); });
    if (hit) { if (o.gq >= n) { delete o.gq; delete o.out; } else o.gq++; } }); };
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
      (c.seq || []).forEach((f, j0) => { const j = j0 + 1, live = U.filter(u => u.sq <= j && u.gq >= j), obs = live.map(u => ({ c: u.p, r: u.r })).concat(d.filter(o => o && o.z === 'c' && o.k === 'bad' && !o.on && o.r <= 22 && end(o) && (o.sq || 0) < j && (o.gq == null || o.gq >= j)).map(o => ({ c: end(o), r: o.r })));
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
      d.forEach(o => { if (!o || !o.z || o.clip || o.env || o.k === 'shade' || o.rot || o.path || o.aim || o.chase) return;
        const s = o.sq == null ? 1 : +o.sq, who = o.on && AT[s] && AT[s][o.on]; if (o.on && !(who && (o.z === 'c' || o.z === 'donut'))) return;
        if (o.on) for (let k = s; k <= Math.min(AT.length - 1, o.gq == null ? 99 : o.gq); k++) if (dist(AT[k][o.on], who) > 1) return; // 도중에 자리가 바뀌면 자르지 않음
        const p = who || end(o); if (o.z === 'c' && !(p && out(p) + o.r > 3)) return; if (who) { o.xy = who; delete o.at; } o.clip = 1; }); }));
    return PH; };
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { HOLD(c); const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };


  /* ---- 바닥 · 보스 · 징 ---- */
  const MKS = [{ m: 'A', xy: [0, -72] }, { m: 'B', xy: [72, 0] }, { m: 'C', xy: [0, 72] }, { m: 'D', xy: [-72, 0] }, { m: '1', xy: [-44, -44] }, { m: '2', xy: [44, -44] }, { m: '3', xy: [44, 44] }, { m: '4', xy: [-44, 44] }];
  const SQ1 = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 0 }, SQ2 = { arena: 'rect', w: 50, h: 100, rail: false, tiles: 0 };
  const D1 = (o = {}) => [SQ1, Object.assign({ b: AB, xy: C0, r: 11, c: ABC }, o), ...MKS];
  // 2페이즈: 북쪽 짧은 벽 · 동쪽(북쪽 끝에서 12.5m) · 서쪽(남쪽 끝에서 12.5m) 벽 셋
  const K = 4, W2 = { N: [0, -106], E: [56, -50], W: [-56, 50] }, F2 = { N: 180, E: 270, W: 90 }, O2 = { N: [0, -160], E: [110, -50], W: [-110, 50] };
  const PIL = [[0, -113, 44, 8], [63, -50, 8, 44], [-63, 50, 8, 44]].map(([x, y, w, d]) => ({ plat: 'box', xy: [x, y], w, d, h: 14, c: '#8a94a4' }));
  const MK2 = [{ m: 'A', xy: [15, -80] }, { m: 'B', xy: [15, -14] }, { m: 'D', xy: [-14, 14] }, { m: 'C', xy: [-14, 80] }];
  const D2 = (w, o = {}) => [SQ2, ...PIL, Object.assign({ b: AB, xy: w === 0 ? C0 : W2[w], r: 11, c: ABC }, o), ...MK2];
  // 3페이즈: 둘레 불바다 · 동서남북 벽
  const W3 = { N: [0, -106], E: [106, 0], S: [0, 106], W: [-106, 0] }, F3 = { N: 180, E: 270, S: 0, W: 90 }, O3 = { N: [0, -175], E: [175, 0], S: [0, 175], W: [-175, 0] };
  const FIRE = [[[-107, -104], [107, -104]], [[107, 104], [-107, 104]], [[-104, 107], [-104, -107]], [[104, -107], [104, 107]]].map(([a, b]) => ({ z: 'band', a, b, w: 7, k: 'bad', c: '#ff6a1a', env: 1 }));
  const WLS = [[0, -115, 50, 8], [115, 0, 8, 50], [0, 115, 50, 8], [-115, 0, 8, 50]].map(([x, y, w, d]) => ({ plat: 'box', xy: [x, y], w, d, h: 10, c: '#6a5048' }));
  const D3A = (o = {}) => [SQ1, ...FIRE, ...WLS, Object.assign({ b: AB, xy: C0, r: 11, c: ABC }, o), ...MKS];

  // 네오 봄버리안 스페셜: 날아가 내려앉는 북쪽 옥상(거리를 줄여 남쪽 끝만 보임)
  const ROOF = { plat: 'box', xy: [0, -160], w: 125, d: 70, h: 1 };

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [0, -28], T2: [20, -26], D1: [-26, 14], D2: [26, 14], H1: [-34, 38], H2: [34, 38], D3: [-12, 46], D4: [12, 46] };
  const CL8 = [[0, -14], [-14, -8], [14, -8], [-14, 7], [0, 0], [14, 7], [-7, 20], [7, 20]], CLU = c => GO(R8, CL8.map(p => [r1(c[0] + p[0]), r1(c[1] + p[1])]));
  const COL2 = (x0, y0, dx = 11, dy = 11) => GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x0 + (i % 2) * dx, y0 + Math.floor(i / 2) * dy]));
  const CLK = (d, e = d) => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d), D4: P(45, e), D2: P(135, e), D1: P(225, e), D3: P(315, e) });
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  const TW = (p, r, sq, gq, c = ORA) => [...(gq > sq ? [ZC(p, r, sq, 'buf', gq, { c })] : []), ZC(p, r, gq, 'buf', gq, { c })];
  const ROT = (m, k) => MAP(m, v => { let p = v; for (let i = 0; i < k; i++) p = [-p[1], p[0]]; return p; });
  // 벽에서 휘두르기: 벽 바깥 15m 가 중심 · 몽둥이 25m 반원 / 날붙이 22m 안쪽이 안전 · m = 1m 크기
  const CLUB = (o, m, sq, k = 'bad') => ZC(o, 25 * m, sq, k, sq, { clip: 1 });
  const BLADE = (o, m, sq, k = 'bad') => DN(o, 22 * m, 88 * m, sq, k);
  // 비열한 노려보기: 보스 정면 너비 14m
  const GLOW = (w, m, sq, k = 'bad', L = 220) => { const p = (m === 4 ? W2 : W3)[w], f = (m === 4 ? F2 : F3)[w]; return BQ(P(f, 6, p), P(f, L, p), 14 * m, sq, k); };
  // 덩굴 후려갈기기: 벽 w 에서 맞은편으로 · 바닥 40m 가운데 27m · s = 보스의 오른손(1) / 왼손(-1) 쪽
  const LAR = (w, s, sq, k = 'bad') => { const f = F3[w], c = P(f + 90, 32.5 * s, C0); return BQ(P(f, -104, c), P(f, 104, c), 135, sq, k); };
  // 포자 주머니 네 개 → 꽃가루 여덟 개(5.5m 간격 칸) · 안전 = 안쪽 둘 + 모서리 둘
  const SC4 = [[-27, -82], [82, -27], [27, 82], [-82, 27]], PO8 = [[-82, -82], [27, -82], [82, 27], [27, -27], [82, 82], [-27, 82], [-82, -27], [-27, 27]];
  const PVS = [[0, 0], [0, 1], [1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]];
  const SACS = (sq, gq, o = {}) => SC4.map((p, i) => Object.assign({ b: NM(SAC, i), xy: p, r: 5, c: SAX, sq, gq, small: 1, nl: i ? 1 : 0, pop: 1 }, o));
  const SPORE = (sq, k = 'bad') => SC4.map(p => ZC(p, 40, sq, k, sq, { clip: 1 }));
  const POLL = (sq, k = 'bad') => PO8.map(p => ZC(p, 40, sq, k, sq, { clip: 1 }));
  const VINE = (sq, gq) => PVS.map(([a, b]) => TE('싹', '꽃', SC4[a], PO8[b], sq, gq, GRN));
  const IN4 = c => [[c[0] - 5, c[1] - 6], [c[0] + 6, c[1] - 5], [c[0] - 6, c[1] + 5], [c[0] + 5, c[1] + 6]];
  const SAFE1 = S(GO(['T1', 'T2', 'D1', 'D2'], IN4([-28, -28])), GO(['H1', 'D3'], [[-88, 78], [-78, 88]]), GO(['H2', 'D4'], [[88, -78], [78, -88]]));
  // 새싹 네 마리
  const BUD = (pts, sq, gq, o = {}) => pts.map((p, i) => Object.assign({ b: NM(BD, i), xy: p, r: 6.5, c: BDC, sq, gq, nl: i ? 1 : 0, out: 'fade' }, o));
  const CRS = (p, a, sq, k = 'bad') => [BQ(P(a, 260, p), P(a + 180, 260, p), 50, sq, k), BQ(P(a + 90, 260, p), P(a - 90, 260, p), 50, sq, k)];
  // 가시 울타리: 씨앗 자리마다 여덟 갈래 너비 4m
  const FEN = (pts, m, sq, k = 'bad', L = 260) => pts.flatMap(p => [0, 45, 90, 135].map(a => BQ(P(a, L, p), P(a + 180, L, p), 4 * m, sq, k)));
  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    ['영문 위키(consolegameswiki) · AAC Cruiserweight M3' + (savage ? ' (Savage)' : ''), 'https://ffxiv.consolegameswiki.com/wiki/AAC_Cruiserweight_M3' + (savage ? '_(Savage)' : ''), savage ? '보상 · 기본 정보' : '기술 설명 · 순서 · 처리'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M07SBruteAbombinator' : 'M07NBruteAbombinator'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 중심 · 두 번째 바닥 크기'],
    ...(savage ? [['공개 타임라인(cactbot) · r7s', 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/r7s.txt', '기술 번호 · 시간 순서'], ['한국 공략 시트 · 크루저급(영웅) 3 (인벤 팁과 노하우에 올라온 시트 둘)', 'https://www.inven.co.kr/board/ff14/4338', '한국 파티 자리 그림 · 처리 순서 · 시각']] : [])
  ];

  /* =========================== 일반 =========================== */
  const OUTN = { T1: [-7, -71], T2: [7, -71], D1: [-28, 64], D2: [28, 64], H1: [-52, 52], H2: [52, 52], D3: [-12, 78], D4: [12, 78] };
  const INN = { T1: [-7, -20], T2: [7, -20], D1: [-20, 6], D2: [20, 6], H1: [-14, 24], H2: [14, 24], D3: [-5, 35], D4: [5, 35] };
  const BHND = GO(R8, [[-5, 24], [5, 24], [-15, 27], [15, 27], [-10, 37], [10, 37], [-20, 38], [20, 38]]);
  const BP = [[-27, -72], [72, -27], [27, 72], [-72, 27]];
  const RING = c => GO(R8, [0, 45, 90, 135, 180, 225, 270, 315].map(a => P(a, 16.5, c)));
  const HID4 = [[-32, 28], [-12, 42], [13, 42], [33, 28]], HIDP = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-20, 53], [20, 53], [-9, 56], [9, 56], [-28, 64], [28, 64], [-10, 70], [10, 70]]);
  const HIDZ = (sq, k = 'bad') => CN(C0, 0, 266, sq, k, sq, { c: '#9aa0a8' });
  const FEX = (dir, sq, k = 'bad') => ZC(P(dir, 80), 150, sq, k, sq, { falloff: 1, clip: 1 });
  const PACK = (a, d) => GO(R8, [[-6, 0], [6, 0], [-17, 3], [17, 3], [-11, 14], [11, 14], [0, 13], [0, 25]].map(p => { const q = P(a, d), t = rad(a + 180); return [r1(q[0] + p[0] * Math.cos(t) - p[1] * Math.sin(t)), r1(q[1] + p[0] * Math.sin(t) + p[1] * Math.cos(t))]; }));
  // 2페이즈 자리
  const N_CLUB = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-10, -44], [10, -44], [-26, -38], [26, -38], [-10, -20], [10, -20], [-26, -14], [26, -14]]);
  const W_IN = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-44, 86], [-44, 30], [-34, 66], [-34, 36], [-45, 73], [-45, 15], [-34, 78], [-34, 23]]);
  const E_IN = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[34, -34], [45, -34], [23, -28], [34, -23], [45, -23], [23, -17], [34, -12], [45, -12]]);
  // 서쪽 벽에 매달린 보스: 남쪽 셋 · 북쪽 다섯
  const W_SPR = { T1: [-42, 93], D1: [0, 92], D3: [42, 93], T2: [-42, 4], D2: [-10, 4], H2: [-26, -28], H1: [12, -25], D4: [40, 2] };
  const FLW = { T1: [-43, 93], T2: [-14, -6], D1: [2, -4], D2: [-30, -8], H1: [-20, -24], H2: [-4, -22], D3: [12, -20], D4: [24, -8] };
  const SP3 = [[[36, -72], [-32, -84], [-30, -20], [36, 60], [-34, 44], [2, 92]], [[36, 6], [-12, -52], [-34, 10], [12, 34], [-12, 78], [40, 92]], [[-14, -94], [-38, -50], [-6, -4], [38, 30], [-14, 40], [-38, 92]]];
  const E_2 = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[34, -48], [45, -35], [34, -59], [34, -37], [34, -70], [44, -68], [34, -81], [45, -81]]);
  // 3페이즈 자리 (북쪽 벽 기준)
  const L_SAFE = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[58, -60], [72, -60], [58, -40], [72, -40], [58, -20], [72, -20], [58, 0], [72, 0]]);
  const EB_IN = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[80, -30], [80, 30], [78, -15], [78, 15], [92, -42], [92, 42], [92, -26], [92, 26]]);
  const GLN = { T1: [-80, -92], D1: [-45, -70], H1: [-92, -38], D3: [-46, 6], T2: [80, -92], D2: [45, -70], H2: [92, -38], D4: [46, 6] };
  const TWR8 = GO(R8, [[0, -26], [18, -18], [-18, 18], [18, 18], [-18, -18], [26, 0], [-26, 0], [0, 26]]);

  H.add({
    key: 'arc3', raid: '아르카디아 선수권: 크루저급 3', en: ['aac cruiserweight m3', 'm7n', 'r7n'], names: ['아르카디아 선수권: 크루저급 3', '크루저급 3층'], lv: 100,
    BC: { [AB]: ABC, [BD]: BDC, [SAC]: SAX },
    ov: { title: '한눈에 보는 크루저급 3', one: '몽둥이면 멀리, 날붙이면 가까이. 벽을 타고 도는 보스',
      lines: ['**몽둥이** = 멀리 · **날붙이** = 바짝', '**포자 주머니** = 싹이 안 뻗는 칸으로', '**석화의 파동** = 식물 뒤에 숨기', '**덩굴 후려갈기기** = 빛나는 팔 반대쪽'],
      wipe: '옥상으로 못 날아감 · 석화 · 강하 탑을 비움',
      text: '1페이즈 40m 네모: 돌 무기 · 포자 주머니 · 식물 넷 · 석화의 파동 → 북쪽으로 날아감. 2페이즈 25m × 50m 옥상: 벽 셋을 옮겨 다니며 휘두르기 · 노려보기 · 포자구름 → 바닥이 무너짐. 3페이즈 둘레가 불인 40m 네모: 쌍격 · 덩굴 후려갈기기 · 비열한 강하를 되풀이.',
      flow: [['무기', '돌 무기 · 휘두르기', '몽둥이 멀리 · 날붙이 바짝', ABC], ['식물', '포자 주머니 · 석화의 파동', '식물 뒤에 숨기', BDC], ['옥상', '노려보기 · 포자구름', '보스가 매달린 벽 보기', SKY], ['불바다', '쌍격 · 후려갈기기 · 강하', '빛나는 쪽 보기', RED]] },
    PH: LINK(FIX([
      { id: 'ar7n0', name: '준비 · 돌 무기', color: ABC,
        wake: '한 변 40m 네모 바닥 · 밖으로 나가면 떨어져 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 비열한 내리치기 ×3 = 전체 피해', en: 'Waymarks · Brutal Impact', cast: '비열한 내리치기',
            d: [...D1()],
            cap: '한 변 40m 네모 바닥 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 비열한 내리치기 = 잇달아 세 번 오는 전체 피해',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 모두 보스 둘레로 모임.',
              '[비열한 내리치기] 피할 수 없는 전체 피해가 세 번: 경감을 켜고 치유를 이어 감.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(AB), face: 'T1' },
              { s: '세 번', cast: '비열한 내리치기', by: AB, face: 'T1', tint: FLASH, mk: [], hits: { n: 3 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['잇달아 세 번'] },

          { h: '돌 무기: 몽둥이 → 12m 원 밖으로 + 비열한 타격', en: 'Stoneringer: The Bludgeoning + Brutish Swing', cast: '돌 무기: 몽둥이',
            d: [...D1(), ZC(C0, 60, 2, 'warn'), ZC(C0, 60, 3), ON('T2', [7, -71], 30, 4, 'bad', 4, { ok: ['T1', 'T2'], c: TBC })],
            cap: '돌 무기: 몽둥이 = 보스가 몽둥이를 만듦 → 비열한 휘두르기 때 보스 둘레 12m 원 → 바로 이어 부탱커에게 반지름 6m 나눠 맞는 탱커 공격(비열한 타격)',
            start: 0,
            steps: [
              '[돌 무기: 몽둥이] 보스가 몽둥이를 만듦: 다음 휘두르기는 보스 둘레 원 → 몽둥이면 멀리로 기억.',
              '[비열한 휘두르기] 보스 둘레 12m 원 예고: 모두 밖으로 · 두 탱커는 북쪽에 함께 모임.',
              '[비열한 휘두르기] 원이 터짐: 12m 밖에서 무사.',
              '[비열한 타격] 이어서 부탱커에게 반지름 6m: 두 탱커가 나눠 맞고 나머지는 떨어져 있기.'
            ],
            seq: [
              { s: '몽둥이', cast: '돌 무기: 몽둥이', by: AB, form: { [AB]: '몽둥이' }, face: 'T1', mk: [] },
              { s: '밖으로', cast: '비열한 휘두르기', by: AB, mv: OUTN, face: 'T1', mk: ['T2'], mkc: TBC },
              { s: '원', cast: '비열한 휘두르기', by: AB, face: 'T1', mk: ['T2'], mkc: TBC },
              { s: '나눠 맞기', cast: '비열한 타격', by: AB, face: 'T2', mk: ['T2'], mkc: TBC }
            ],
            roles: [['T2 곁으로', '경감'], ['비열한 타격 대상', '경감'], ['', '탱커 회복'], ['', '탱커 회복'], ['남쪽 바깥', ''], ['남쪽 바깥', ''], ['남쪽 바깥', ''], ['남쪽 바깥', '']],
            kp: ['몽둥이 = 멀리'] },

          { h: '돌 무기: 날붙이 → 보스에게 바짝 + 비열한 타격', en: 'Stoneringer: The Stabbing + Brutish Swing', cast: '돌 무기: 날붙이',
            d: [...D1(), DN(C0, 45, 300, 2, 'warn'), DN(C0, 45, 300, 3), ON('T2', [7, -71], 30, 4, 'bad', 4, { ok: ['T1', 'T2'], c: TBC })],
            cap: '돌 무기: 날붙이 = 보스가 칼을 만듦 → 비열한 휘두르기 때 보스 둘레 9m 안쪽만 안전 → 바로 이어 비열한 타격',
            start: 0,
            steps: [
              '[돌 무기: 날붙이] 보스가 칼을 만듦: 다음 휘두르기는 도넛 → 날붙이면 바짝으로 기억.',
              '[비열한 휘두르기] 보스 둘레 9m 안쪽만 비는 도넛 예고: 모두 보스 곁으로 바짝.',
              '[비열한 휘두르기] 바깥이 모두 터짐: 보스 곁에서 무사.',
              '[비열한 타격] 부탱커에게 큰 공격: 두 탱커는 북쪽으로 함께 빠져 나눠 맞고, 나머지는 보스 남쪽에 남음.'
            ],
            seq: [
              { s: '날붙이', cast: '돌 무기: 날붙이', by: AB, form: { [AB]: '날붙이' }, face: 'T1', mk: [] },
              { s: '안으로', cast: '비열한 휘두르기', by: AB, mv: INN, face: 'T1', mk: ['T2'], mkc: TBC },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, face: 'T1', mk: ['T2'], mkc: TBC },
              { s: '나눠 맞기', cast: '비열한 타격', by: AB, mv: { T1: [-7, -62], T2: [7, -62], D1: [-20, 10], D2: [20, 10], H1: [-14, 26], H2: [14, 26] }, face: 'T2', mk: ['T2'], mkc: TBC }
            ],
            roles: [['T2 곁으로', '경감'], ['비열한 타격 대상', '경감'], ['', '탱커 회복'], ['', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '두 무기 중 어느 쪽이 먼저 올지는 무작위 · 손에 든 물건만 보면 됨.' },
            kp: ['날붙이 = 바짝'] }
        ] },

      { id: 'ar7n1', name: '포자 · 식물', color: BDC,
        wake: '포자 주머니가 있던 자리에서 새싹 어보미네이터 넷이 자라남.',
        cards: [
          { h: '포자 주머니 → 꽃가루: 싹이 안 뻗는 칸으로', en: 'Spore Sac → Pollen', cast: '포자 주머니',
            d: [...D1(), ...SPORE(1, 'warn'), ...SPORE(2), ...SACS(2, 4), ...VINE(3, 3), ...POLL(3, 'warn'), ...POLL(4)],
            cap: '동서남북 네 곳에 반지름 8m 원 → 그 자리에 포자 주머니가 생기고 저마다 두 방향으로 싹을 뻗음 → 싹 끝마다 반지름 8m 꽃가루 → 안전한 칸은 보스 앞 대각 둘 + 모서리 둘 · 그림은 북서쪽 안쪽이 비는 예시',
            start: 0,
            steps: [
              '[포자 주머니] 동서남북 네 곳에 반지름 8m 원 예고: 원을 비켜 섬.',
              '[포자 주머니] 터진 자리마다 포자 주머니가 남음: 어느 쪽으로 싹이 뻗는지 봄.',
              '[꽃가루] 주머니마다 두 방향으로 싹이 뻗어 끝에 8m 원 예고: 싹이 없는 안쪽 대각이나 모서리로.',
              '[꽃가루] 여덟 원이 함께 터짐: 빈칸에서 무사.'
            ],
            seq: [
              { s: '네 원', cast: '포자 주머니', by: AB, form: { [AB]: '' }, mv: { T1: [-5, -32], T2: [16, -26], H1: [-44, -8], D3: [-30, 40], H2: [44, 8], D4: [-6, 34], D1: [-30, 14], D2: [24, 24] }, face: 'T1', mk: [] },
              { s: '주머니', cast: '포자 주머니', by: AB, face: 'T1' },
              { s: '빈칸으로', cast: '꽃가루', by: AB, mv: SAFE1, face: 'T1' },
              { s: '꽃가루', cast: '꽃가루', by: AB, face: 'T1' }
            ],
            roles: [['안쪽 빈칸', ''], ['안쪽 빈칸', ''], ['모서리 빈칸', ''], ['모서리 빈칸', ''], ['안쪽 빈칸', ''], ['안쪽 빈칸', ''], ['모서리 빈칸', ''], ['모서리 빈칸', '']],
            sw: { 0: '안쪽에서 한 칸이 비면 그 맞은편 안쪽 대각도 반드시 빔.' },
            kp: ['싹 없는 대각'] },

          { h: '가시 타격 = 모여서 나눠 맞기 → 가시 쇄도 + 가시 파도', en: 'Pulp Smash → It Came from the Dirt + The Unpotted', cast: '가시 타격',
            d: [...D1({ xy: C0 }), ZC([0, 34], 30, 1, 'buf', 2, { c: ORA }), ZC([0, 34], 30, 3, 'warn'), ...[0, 45, 90, 135, 180, 225, 270, 315].map(a => CN([0, 34], a, 30, 3, 'warn')), ZC([0, 34], 30, 4), ...[0, 45, 90, 135, 180, 225, 270, 315].map(a => CN([0, 34], a, 30, 4))],
            cap: '한 명에게 반지름 6m 나눠 맞는 표시 → 보스가 뛰어들어 내리침 → 바로 그 자리에 반지름 6m 붉은 원(가시 쇄도) + 여덟 방향 30도 부채꼴(가시 파도) → 부채꼴 사이 빈틈으로',
            start: 0,
            steps: [
              '[가시 타격] H1 에게 나눠 맞는 표시(예시): 모두 H1 곁으로 모임.',
              '[가시 타격] 보스가 뛰어들어 내리침: 여덟이 나눠 맞고 바로 움직일 준비.',
              '[가시 쇄도 + 가시 파도] 발밑에 6m 원과 여덟 방향 부채꼴 예고: 부채꼴 사이 틈으로 나감.',
              '[가시 쇄도 + 가시 파도] 함께 터짐: 원 밖 틈에서 무사.'
            ],
            seq: [
              { s: '모이기', cast: '가시 타격', by: AB, mv: RING([0, 34]), face: 180, mk: ['H1'], mkc: ORA },
              { s: '내리침', cast: '가시 타격', by: AB, face: 180, bm: { [AB]: { to: [0, 34], leap: 1 } }, mk: ['H1'], mkc: ORA },
              { s: '틈으로', cast: '가시 쇄도', by: AB, mv: { T1: P(22, 62, [0, 34]), T2: P(338, 62, [0, 34]), D1: P(292, 48, [0, 34]), H1: P(248, 52, [0, 34]), D3: P(202, 52, [0, 34]), D4: P(157, 52, [0, 34]), H2: P(112, 52, [0, 34]), D2: P(67, 48, [0, 34]) }, face: 'T1', mk: [] },
              { s: '터짐', cast: '가시 파도', by: AB, face: 'T1' }
            ],
            roles: [['', ''], ['', ''], ['표시 대상(예시)', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['모이기 → 부채꼴 틈'] },

          { h: '새싹 넷: 십자 돌풍 셋 + 고리 돌풍 하나', en: 'Crossing Crosswinds + Winding Wildwinds', cast: '십자 돌풍',
            d: [...D1({ xy: [0, 34] }), ...BUD(BP, 1), ...[0, 1, 2].flatMap(i => CRS(BP[i], 0, 2, 'warn')), DN(BP[3], 25, 300, 2, 'warn'), ...[0, 1, 2].flatMap(i => CRS(BP[i], 0, 3)), DN(BP[3], 25, 300, 3)],
            cap: '포자 주머니 자리에서 새싹 어보미네이터 넷이 자라남 → 셋은 너비 10m 십자 직선(십자 돌풍), 하나는 5m 안쪽만 안전한 도넛(고리 돌풍) → 고리를 쓰는 새싹 발밑이 모두 안전 · 둘 다 끊을 수 있음 · 그림은 서쪽이 고리인 예시',
            start: 0,
            steps: [
              '[새싹 넷] 주머니 자리마다 새싹이 자라남: 광역 공격으로 함께 깎음.',
              '[돌풍 시전] 셋은 십자, 하나는 고리를 시전: 시전 이름을 보고 고리를 쓰는 새싹(예시 서쪽) 발밑으로 모두 붙음.',
              '[십자 돌풍 + 고리 돌풍] 함께 터짐: 고리 새싹 5m 안에서 무사.'
            ],
            seq: [
              { s: '새싹 넷', bm: { [AB]: { to: C0 } }, mv: { T1: [-16, -40], T2: [40, -16], D1: [-34, 14], D2: [16, 36], H1: [-34, 38], H2: [34, 26], D3: [-12, 46], D4: [10, 50] }, tg: { T1: NM(BD, 0), T2: NM(BD, 1), D1: NM(BD, 3), D2: NM(BD, 2), D3: NM(BD, 2), D4: NM(BD, 2), H1: NM(BD, 3), H2: NM(BD, 1) }, face: 'T1' },
              { s: '고리 밑으로', cast: '고리 돌풍', by: NM(BD, 3), mv: RING(BP[3]), face: 'T1' },
              { s: '함께 터짐', cast: '십자 돌풍', by: BD, face: 'T1' }
            ],
            roles: [['북쪽 새싹 맡기', '도발 · 시전 끊기'], ['동쪽 새싹 맡기', '도발 · 시전 끊기'], ['', ''], ['', ''], ['', '시전 끊기'], ['', '시전 끊기'], ['', '시전 끊기'], ['', '']],
            sw: { 1: '한둘을 끊으면 그만큼 자리가 넓어짐(꼭 끊지 않아도 됨).' },
            kp: ['고리 새싹 발밑'] },

          { h: '석화의 파동 = 새싹 뒤에 숨기(쓰러진 새싹도 됨)', en: 'Quarry Swamp', cast: '석화의 파동',
            d: [...D1(), ...BUD(BP), HIDZ(1, 'warn'), HIDZ(2)],
            cap: '석화의 파동 = 보스에게서 보이는 사람이 모두 돌이 됨(석화의 저주 · 이때 맞으면 전투불능) → 새싹이 보스를 가려 주는 뒤쪽이 안전 · 살아 있든 쓰러져 있든 상관없음 · 살아 있던 새싹은 돌이 되어 한 대에 부서짐',
            start: 0,
            steps: [
              '[석화의 파동] 탱커가 새싹을 보스 남쪽으로 모으고 보스가 시전을 시작함: 새싹을 사이에 두고 보스 반대쪽으로 숨음.',
              '[석화의 파동] 보이는 사람은 모두 돌이 됨: 새싹 뒤에서 무사 → 돌이 된 새싹을 쳐서 정리.'
            ],
            seq: [
              { s: '뒤로 숨기', cast: '석화의 파동', by: AB, mv: HIDP, bm: Object.fromEntries([1, 3, 2, 0].map((k, i) => [NM(BD, i), { to: HID4[k] }])), face: 180 },
              { s: '석화', cast: '석화의 파동', by: AB, face: 180, tint: { c: '#b8bcc2', a: 0.2 } }
            ],
            roles: [['새싹을 한곳으로', ''], ['새싹을 한곳으로', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '고개를 돌려서는 못 막음 · 꼭 새싹 뒤로 들어가야 함.' },
            kp: ['보스 → 새싹 → 나'] },

          { h: '폭발 ×3 = 첫 폭발 반대편에서 도는 방향대로', en: 'Explosion', cast: '폭발',
            d: [...D1(), FEX(330, 1, 'warn'), FEX(330, 2), FEX(90, 2, 'warn'), FEX(90, 3), FEX(210, 3, 'warn'), FEX(210, 4)],
            cap: '폭발 = 가까울수록 아픈 원이 세모꼴로 셋, 시계 방향 또는 반시계 방향으로 차례로 → 25m 안팎이면 크게 줄어듦 → 첫 폭발 반대편에서 시작해 터진 쪽으로 돌아감 · 자리는 예시',
            start: 0,
            steps: [
              '[폭발 1] 북서쪽에 첫 폭발 예고(예시): 맞은편 남동쪽 끝으로.',
              '[폭발 1] 첫째가 터지고 둘째는 동쪽: 곧바로 서쪽으로 건너감.',
              '[폭발 2] 둘째가 터지고 셋째는 남서쪽: 북동쪽으로 돌아감.',
              '[폭발 3] 셋째가 터짐: 멀리서 작게 맞고 치유.'
            ],
            seq: [
              { s: '첫째 반대', cast: '폭발', by: AB, mv: PACK(135, 95), face: 'T1' },
              { s: '둘째 반대', cast: '폭발', by: AB, mv: PACK(270, 62), face: 'T1', tint: FLASH },
              { s: '셋째 반대', cast: '폭발', by: AB, mv: PACK(38, 95), face: 'T1', tint: FLASH },
              { s: '셋째', cast: '폭발', by: AB, face: 'T1', tint: FLASH }
            ],
            roles: [['', ''], ['', ''], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['언제나 맞은편'] },

          { h: '네오 봄버리안 스페셜 = 북쪽 끝에서 옥상으로 날아가기', en: 'Neo Bombarian Special', cast: '네오 봄버리안 스페셜',
            d: [...D1({ xy: C0 }), ROOF, ZC([0, -88], 13, 1, 'buf', 1, { c: GRN })],
            cap: '네오 봄버리안 스페셜 = 전체 피해 + 58m 넉백 → 북쪽 끝에 서야 북쪽 옥상에 내려앉음 · 다른 쪽이나 안쪽에서 밀리면 떨어짐 · 넉백 방지 기술은 쓰지 않음',
            start: 0,
            steps: [
              '[네오 봄버리안 스페셜] 긴 시전: 모두 북쪽 끝 한가운데로 모임.',
              '[네오 봄버리안 스페셜] 전체 피해와 함께 북쪽으로 58m 날아감: 건너편 옥상에 내려앉음(그림은 거리를 줄임).'
            ],
            seq: [
              { s: '북쪽 끝으로', cast: '네오 봄버리안 스페셜', by: AB, mv: GO(R8, [[-5, -94], [5, -94], [-15, -94], [15, -94], [-10, -84], [10, -84], [0, -82], [0, -72]]), face: 0 },
              { s: '날아감', cast: '네오 봄버리안 스페셜', by: AB, face: 0, tint: FLASH, kb: { dir: 0, d: 66, wall: false, who: R8, arrow: true } }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            sw: { 0: '넉백 방지 기술을 켜 두면 못 날아가 그대로 떨어짐.' },
            kp: ['북쪽 끝 · 넉백 방지 금지'] }
        ] },

      { id: 'ar7n2', name: '옥상 · 벽 셋', color: SKY,
        wake: '25m × 50m 옥상 · 보스가 매달리는 벽은 북쪽 · 동쪽 · 서쪽 셋.',
        cards: [
          { h: '돌 무기 + 비열한 휘두르기: 보스가 갈 벽부터 보기', en: 'Stoneringer + Brutish Swing (Walls)', cast: '비열한 휘두르기',
            d: [...D2('N'), CLUB(O2.N, K, 1, 'warn'), CLUB(O2.N, K, 2), TE(AB, '벽', W2.N, W2.W, 3, 3, RED), BLADE(O2.W, K, 3, 'warn'), BLADE(O2.W, K, 4)],
            cap: '보스가 벽에 매달려 휘두름 → 몽둥이 = 그 벽에서 10m 남짓 반원이 위험 / 날붙이 = 그 벽에서 7m 안쪽만 안전 → 벽으로 선이 이어지면 보스가 그 벽으로 옮겨 감 · 벽 셋 = 북쪽 짧은 변 · 동쪽(북쪽 가까이) · 서쪽(남쪽 가까이)',
            start: N_CLUB,
            steps: [
              '[몽둥이] 옥상에 내리면 보스는 북쪽 벽: 벽에서 떨어져 섬.',
              '[비열한 휘두르기] 북쪽 벽 둘레 반원이 터짐: 가운데 쪽에서 무사.',
              '[날붙이] 이번엔 칼 + 서쪽 벽으로 선: 선이 이어진 벽으로 달려가 바짝 붙음.',
              '[비열한 휘두르기] 보스가 서쪽 벽으로 옮겨 도넛: 벽 바로 앞에서 무사.'
            ],
            seq: [
              { s: '북쪽 벽', cast: '돌 무기: 몽둥이', by: AB, form: { [AB]: '몽둥이' }, mv: N_CLUB, tg: TGT(AB), face: 180, mk: [] },
              { s: '반원', cast: '비열한 휘두르기', by: AB, face: 180 },
              { s: '서쪽 벽으로', cast: '돌 무기: 날붙이', by: AB, form: { [AB]: '날붙이' }, mv: W_IN, face: 180 },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W2.W, leap: 1 } }, face: 90 }
            ],
            roles: RL(), sw: { 2: '벽 쪽으로 돌진 기술을 쓰면 바닥 밖으로 떨어질 수 있음.' },
            kp: ['선이 이어진 벽 보기'] },

          { h: '비열한 노려보기 + 뇌격 = 정면을 비우고 흩어지기', en: 'Glower Power + Electrogenetic Force', cast: '비열한 노려보기',
            d: [...D2('W'), GLOW('W', K, 1, 'warn'), GLOW('W', K, 2), ...SPZ(W_SPR, 24, 2)],
            cap: '비열한 노려보기 = 보스 정면 너비 14m 직선 + 같은 때 모두에게 반지름 6m 원(뇌격) → 직선 양옆으로 나눠 흩어짐 · 보스를 보고 좁은 쪽 셋 · 넓은 쪽 다섯(예시)',
            start: 0,
            steps: [
              '[비열한 노려보기] 서쪽 벽 보스 앞으로 너비 14m 직선 예고: 좁은 남쪽에 셋, 넓은 북쪽에 다섯(예시).',
              '[비열한 노려보기 + 뇌격] 직선과 여덟 원이 함께 터짐: 서로 6m 넘게 떨어져 무사.'
            ],
            seq: [
              { s: '흩어지기', cast: '비열한 노려보기', by: AB, form: { [AB]: '' }, mv: W_SPR, face: 90, mk: R8, mkc: ORA },
              { s: '직선 + 원', cast: '뇌격', by: AB, face: 90, mk: R8, mkc: ORA }
            ],
            roles: [['좁은 쪽 구석', ''], ['넓은 쪽 벽 곁', ''], ['넓은 쪽', ''], ['넓은 쪽', ''], ['좁은 쪽', ''], ['넓은 쪽', ''], ['좁은 쪽', ''], ['넓은 쪽', '']],
            kp: ['정면 비우기 · 6m 간격'] },

          { h: '비열한 불꽃 = 탱커가 구석으로 → 가시 확산', en: 'Abominable Blink → Revenge of the Vines', cast: '비열한 불꽃',
            d: [...D2('W'), ON('T1', FLW.T1, 96, 1, 'shade', 1, { c: '#ff9a50', clip: 1 }), ON('T1', FLW.T1, 96, 2, 'bad', 2, { ok: ['T1'], c: TBC, clip: 1 })],
            cap: '비열한 불꽃 = 탱커 한 명에게 멀수록 약해지는 큰 폭발 표시 → 보스에게 닿는 구석으로 빼고 나머지는 멀리 → 이어서 전체 피해(가시 확산)',
            start: 0,
            steps: [
              '[비열한 불꽃] 탱커 한 명에게 표시: T1 이 보스 곁 남서쪽 구석으로, 나머지는 북쪽으로 멀리.',
              '[비열한 불꽃] 크게 터짐: 멀리 있던 일곱은 작게 맞음.',
              '[가시 확산] 전체 피해: 경감을 켜고 광역 치유.'
            ],
            seq: [
              { s: '구석으로', cast: '비열한 불꽃', by: AB, mv: FLW, face: 90, mk: ['T1'], mkc: TBC },
              { s: '터짐', cast: '비열한 불꽃', by: AB, face: 90, mk: ['T1'], mkc: TBC },
              { s: '전체 피해', cast: '가시 확산', by: AB, face: 90, tint: FLASH, mk: [] }
            ],
            roles: [['표시 = 보스 곁 구석', '경감'], ['멀리', ''], ['멀리', 'T1 회복'], ['멀리', '광역 치유'], ['멀리', ''], ['멀리', ''], ['멀리', ''], ['멀리', '']],
            kp: ['표시 탱커만 구석'] },

          { h: '포자구름 ×3 피하며 → 날붙이가 갈 벽으로', en: 'Sporesplosion + Brutish Swing', cast: '포자구름',
            d: [...D2('W'), TE(AB, '벽', W2.W, W2.E, 1, 4, RED), ...SP3[0].map(p => ZC(p, 32, 1, 'warn', 1, { clip: 1 })), ...SP3[0].map(p => ZC(p, 32, 2, 'bad', 2, { clip: 1 })), ...SP3[1].map(p => ZC(p, 32, 2, 'warn', 2, { clip: 1 })), ...SP3[1].map(p => ZC(p, 32, 3, 'bad', 3, { clip: 1 })), ...SP3[2].map(p => ZC(p, 32, 3, 'bad', 3, { clip: 1, dl: 0.9 })), BLADE(O2.E, K, 4)],
            cap: '포자구름 = 반지름 8m 원 여섯 개가 세 무리로 차례로 → 터진 무리 자리로 옮겨 피함 · 그동안 보스는 칼을 들고 동쪽 벽으로 선 → 피하면서 동쪽 벽 앞으로 가야 도넛에 안전 · 원 자리는 예시',
            start: 0,
            steps: [
              '[포자구름 1 + 날붙이] 첫 무리 원 예고 + 동쪽 벽으로 선: 원을 피해 동쪽 벽 가까이로.',
              '[포자구름 1] 첫 무리가 터지고 발밑에 둘째 무리 예고: 터진 자리로 건너갈 준비.',
              '[포자구름 2 · 3] 막 터진 첫 무리 자리로 옮김: 둘째 · 셋째 무리가 이어서 터져도 무사.',
              '[비열한 휘두르기] 보스가 동쪽 벽으로 옮겨 도넛: 벽 바로 앞에서 무사.'
            ],
            seq: [
              { s: '첫 무리 피하기', cast: '포자구름', by: AB, form: { [AB]: '날붙이' }, mv: E_IN, face: 90 },
              { s: '첫 무리', cast: '포자구름', by: AB, face: 90 },
              { s: '터진 자리로', cast: '포자구름', by: AB, mv: E_2, face: 90 },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W2.E, leap: 1 } }, face: 270 }
            ],
            roles: RL(),
            kp: ['피하면서 벽 쪽으로'] },

          { h: '비열한 강타 = 전체 피해 + 바닥이 무너짐', en: 'Powerslam', cast: '비열한 강타',
            d: [...D2('E'), BQ([0, -100], [0, 100], 100, 2, 'shade', 2, { c: '#ff9a50', fall: 0 })],
            cap: '비열한 강타 = 강한 전체 피해 → 옥상이 무너져 모두 아래 불바다 링으로 떨어짐(떨어지는 피해는 없음)',
            start: 0,
            steps: [
              '[비열한 강타] 긴 시전: 가운데로 모여 경감을 켬.',
              '[비열한 강타] 전체 피해와 함께 옥상이 무너짐: 아래 링으로 떨어짐.'
            ],
            seq: [
              { s: '모이기', cast: '비열한 강타', by: AB, form: { [AB]: '' }, mv: CLU([-6, -34]), face: 270 },
              { s: '무너짐', cast: '비열한 강타', by: AB, bm: { [AB]: { to: [0, 14], leap: 1 } }, face: 0, tint: FLASH }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '']],
            kp: ['경감 모으기'] }
        ] },

      { id: 'ar7n3', name: '불바다 링', color: RED,
        wake: '다시 한 변 40m 네모 · 둘레는 불바다 · 동서남북에 보스가 매달리는 벽.',
        cards: [
          { h: '돌 무기: 쌍격 + 포자 주머니: 빛나는 무기가 이번 차례', en: 'Stoneringer 2 · Spore Sac · Brutish Swing', cast: '돌 무기: 쌍격',
            d: [...D3A(), ...SPORE(2, 'warn'), ...SACS(3, 3), ...VINE(3, 3), ...POLL(3), TE(AB, '벽', C0, W3.N, 3, 3, RED), CLUB(O3.N, M, 4)],
            cap: '쌍격 = 몽둥이와 칼을 함께 만듦 → 벽으로 옮겨 휘두를 때 빛나는 무기만 씀(몽둥이 = 벽에서 멀리 · 칼 = 벽에 바짝) → 포자 주머니 · 꽃가루가 함께 옴 → 휘두른 바로 뒤 시전 없는 가시 확산(전체 피해) · 그림은 북쪽 벽 · 몽둥이 예시',
            start: HOME,
            steps: [
              '[돌 무기: 쌍격] 보스가 몽둥이와 칼을 함께 만듦: 앞으로 두 번 휘두른다는 뜻.',
              '[포자 주머니] 네 곳에 원 예고: 비켜 서며 싹이 뻗는 쪽을 봄.',
              '[꽃가루] 싹이 뻗음: 싹이 없는 칸으로 피하며 빛나는 무기(예시 몽둥이)와 선이 이어진 벽(예시 북쪽)을 봄.',
              '[비열한 휘두르기 + 가시 확산] 북쪽 벽 둘레 반원이 터지고 곧바로 전체 피해: 벽에서 떨어져 무사.'
            ],
            seq: [
              { s: '두 무기', cast: '돌 무기: 쌍격', by: AB, form: { [AB]: '쌍격' }, mv: HOME, tg: TGT(AB), face: 'T1', mk: [] },
              { s: '네 원', cast: '포자 주머니', by: AB, mv: { D3: [-30, 40], D4: [-8, 34], D2: [24, 14], H2: [44, 6], H1: [-34, -14], D1: [-34, 6] }, face: 'T1' },
              { s: '꽃가루 피하기', cast: '꽃가루', by: AB, form: { [AB]: '쌍격몽' }, mv: SAFE1, face: 'T1' },
              { s: '반원 + 전체 피해', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W3.N, leap: 1 } }, mv: { H2: [88, -58], D4: [78, -46] }, face: 180, tint: FLASH }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '빛나는 무기가 칼이면 꽃가루가 터지자마자 선이 이어진 벽으로 바짝 붙음.' },
            kp: ['빛나는 무기만'] },

          { h: '덩굴 후려갈기기 → 남은 무기로 휘두르기', en: 'Lashing Lariat → Brutish Swing', cast: '덩굴 후려갈기기',
            d: [...D3A({ xy: W3.N, md: '팔오른' }), ...BUD(SC4, 1, 1), LAR('N', 1, 1, 'warn'), LAR('N', 1, 2), TE(AB, '벽', W3.S, W3.E, 3, 3, RED), BLADE(O3.E, M, 3, 'warn'), BLADE(O3.E, M, 4)],
            cap: '방금 쓴 무기는 사라지고 빈손이 빛남 → 그 손 쪽으로 바닥 40m 가운데 27m 를 훑으며 맞은편 벽으로 돌진 → 남은 무기를 든 손 쪽 13m 가 안전 → 옆 벽으로 옮겨 남은 무기로 휘두름 · 그림은 북쪽 벽 · 오른팔(서쪽) → 동쪽 벽 · 칼 예시',
            start: 0,
            steps: [
              '[덩굴 후려갈기기] 주머니 자리에서 새싹 넷이 자라나고 보스의 빈 오른손이 빛남(예시): 남은 칼을 든 손 쪽인 동쪽으로.',
              '[덩굴 후려갈기기] 서쪽 27m 를 훑으며 남쪽 벽까지 돌진: 동쪽 13m 띠에서 무사.',
              '[비열한 휘두르기] 이어서 옆 벽(예시 동쪽)으로 선: 남은 무기가 칼이니 그 벽에 바짝.',
              '[비열한 휘두르기] 도넛이 터짐: 벽에서 7m 안에서 무사.'
            ],
            seq: [
              { s: '빛나는 팔 반대', cast: '덩굴 후려갈기기', by: AB, form: { [AB]: '팔오른' }, mv: L_SAFE, face: 180, uface: {} },
              { s: '돌진', cast: '덩굴 후려갈기기', by: AB, bm: { [AB]: { to: W3.S } }, face: 180 },
              { s: '옆 벽으로', cast: '비열한 휘두르기', by: AB, form: { [AB]: '날붙이' }, mv: EB_IN, face: 0 },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W3.E, leap: 1 } }, face: 270 }
            ],
            roles: [['새싹 모으기', ''], ['새싹 모으기', ''], ['', ''], ['', ''], ['새싹 처치', ''], ['새싹 처치', ''], ['새싹 처치', ''], ['새싹 처치', '']],
            sw: { 2: '남은 무기가 몽둥이면 그 벽에서 10m 넘게 떨어짐.' },
            kp: ['빛나는 팔 반대 → 남은 무기'] },

          { h: '비열한 강하 = 가운데 큰 탑에 모두 함께', en: 'Slaminator', cast: '비열한 강하',
            d: [...D3A({ xy: W3.E }), ...TW(C0, 40, 1, 2)],
            cap: '비열한 강하 = 링 한가운데 반지름 8m 큰 탑 → 모두 들어가 나눠 맞음 · 아무도 없으면 큰 전체 피해',
            start: 0,
            steps: [
              '[비열한 강하] 가운데에 반지름 8m 큰 탑: 모두 탑 안으로.',
              '[비열한 강하] 보스가 탑 위로 내려찍음: 여덟이 나눠 맞고 치유.'
            ],
            seq: [
              { s: '탑으로', cast: '비열한 강하', by: AB, form: { [AB]: '' }, mv: TWR8, face: 270 },
              { s: '내려찍기', cast: '비열한 강하', by: AB, bm: { [AB]: { to: C0, leap: 1 } }, face: 270, tint: FLASH }
            ],
            roles: [['탑 안', '경감'], ['탑 안', '경감'], ['탑 안', '광역 치유'], ['탑 안', '광역 치유'], ['탑 안', ''], ['탑 안', ''], ['탑 안', ''], ['탑 안', '']],
            kp: ['여덟이 함께'] },

          { h: '석화의 파동 → 비열한 내리치기 ×6', en: 'Quarry Swamp → Brutal Impact', cast: '석화의 파동',
            d: [...D3A(), ...BUD(HID4, 1, 3, { md: '쓰러짐' }), HIDZ(1, 'warn'), HIDZ(2)],
            cap: '1페이즈와 같은 석화의 파동 → 앞에서 쓰러뜨린 새싹 뒤에 숨음 → 이번 비열한 내리치기는 여섯 번 · 새싹이 남아 있는 자리는 예시',
            start: 0,
            steps: [
              '[석화의 파동] 보스가 가운데에서 시전: 쓰러진 새싹 뒤로 숨음.',
              '[석화의 파동] 보이는 사람은 모두 돌이 됨: 새싹 뒤에서 무사.',
              '[비열한 내리치기] 전체 피해가 이번엔 여섯 번: 경감과 치유를 나눠 씀.'
            ],
            seq: [
              { s: '뒤로 숨기', cast: '석화의 파동', by: AB, mv: HIDP, face: 180 },
              { s: '석화', cast: '석화의 파동', by: AB, face: 180, tint: { c: '#b8bcc2', a: 0.2 } },
              { s: '여섯 번', cast: '비열한 내리치기', by: AB, mv: HOME, face: 'T1', tint: FLASH, hits: { n: 6 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['쓰러진 새싹 뒤', '여섯 번'] },

          { h: '쌍격 두 번째: 노려보기 → 후려갈기기 → 휘두르기 → 강하', en: 'Stoneringer 2 (Glower Power)', cast: '비열한 노려보기',
            d: [...D3A({ md: '쌍격' }), GLOW('N', M, 1, 'warn'), GLOW('N', M, 2), ...SPZ(GLN, 30, 2), LAR('N', -1, 3, 'warn'), LAR('N', -1, 4), CLUB(O3.W, M, 5), ...TW(C0, 40, 5, 6)],
            cap: '두 번째 쌍격부터는 첫 벽에서 휘두르는 대신 비열한 노려보기 + 뇌격 → 덩굴 후려갈기기 → 옆 벽에서 남은 무기로 휘두르기 + 가시 확산 → 비열한 강하 → 뒤로는 처음 묶음과 번갈아 되풀이 · 방향은 예시',
            start: 0,
            steps: [
              '[비열한 노려보기] 북쪽 벽에서 정면 너비 14m 직선(예시): 왼쪽 넷 · 오른쪽 넷으로 흩어짐.',
              '[비열한 노려보기 + 뇌격] 직선과 여덟 원이 함께 터짐: 서로 6m 넘게 떨어져 무사.',
              '[덩굴 후려갈기기] 이번엔 왼팔이 빛남(예시): 반대쪽인 서쪽으로.',
              '[덩굴 후려갈기기] 동쪽 27m 를 훑고 남쪽 벽까지 돌진: 서쪽 띠에서 무사.',
              '[비열한 휘두르기 + 가시 확산] 옆 벽(예시 서쪽)에서 몽둥이로 휘두르고 바로 전체 피해: 벽에서 멀리.',
              '[비열한 강하] 가운데 큰 탑: 모두 들어가 나눠 맞음.'
            ],
            seq: [
              { s: '직선 비우기', cast: '비열한 노려보기', by: AB, form: { [AB]: '쌍격' }, bm: { [AB]: { to: W3.N, leap: 1 } }, mv: GLN, face: 180, mk: R8, mkc: ORA },
              { s: '직선 + 원', cast: '뇌격', by: AB, face: 180, mk: R8, mkc: ORA },
              { s: '빛나는 팔 반대', cast: '덩굴 후려갈기기', by: AB, form: { [AB]: '팔왼' }, mv: MAP(L_SAFE, v => [-v[0], v[1]]), face: 180, mk: [] },
              { s: '돌진', cast: '덩굴 후려갈기기', by: AB, bm: { [AB]: { to: W3.S } }, face: 180 },
              { s: '반원 + 전체 피해', cast: '비열한 휘두르기', by: AB, form: { [AB]: '몽둥이' }, bm: { [AB]: { to: W3.W, leap: 1 } }, mv: MAP(TWR8, v => [v[0] + 8, v[1]]), face: 90, tint: FLASH },
              { s: '함께 탑', cast: '비열한 강하', by: AB, form: { [AB]: '' }, bm: { [AB]: { to: C0, leap: 1 } }, mv: TWR8, face: 90 }
            ],
            roles: [['왼쪽 앞', '경감'], ['오른쪽 앞', '경감'], ['왼쪽 끝', '광역 치유'], ['오른쪽 끝', '광역 치유'], ['왼쪽 안', ''], ['오른쪽 안', ''], ['왼쪽 뒤', ''], ['오른쪽 뒤', '']],
            kp: ['빛나는 것만 보기'] }
        ] }
    ])),
    GL: [
      ['돌 무기', '몽둥이와 날붙이는?', '몽둥이 = 멀리 · 날붙이 = 바짝.'],
      ['포자 주머니', '어디가 비어?', '싹이 안 뻗은 안쪽 대각 둘과 모서리 둘.'],
      ['석화의 파동', '고개를 돌리면 돼?', '안 됨 · 새싹 뒤에 숨어야 함.'],
      ['네오 봄버리안 스페셜', '어디에 서?', '북쪽 끝 한가운데 · 넉백 방지 금지.'],
      ['쌍격', '무엇부터 봐?', '빛나는 무기 → 빛나는 팔 → 남은 무기.']
    ],
    EV: [
      ['ar7n0', 10, '비열한 내리치기 ×3', 'aoe', null, 0, 2, '첫 기술'],
      ['ar7n0', 30, '비열한 타격', 'tb', 'T2', 1, 4, '첫 휘두르기 뒤'],
      ['ar7n1', 60, '가시 타격', 'stack', null, 1, 2, '포자 주머니와 함께'],
      ['ar7n1', 120, '폭발 ×3', 'aoe', null, 4, 2, '석화의 파동 뒤'],
      ['ar7n1', 150, '네오 봄버리안 스페셜', 'aoe', null, 5, 2, '1페이즈 끝'],
      ['ar7n2', 200, '비열한 노려보기 + 뇌격', 'big', null, 1, 2, '서쪽 벽 휘두르기 뒤'],
      ['ar7n2', 215, '비열한 불꽃', 'tb', 'T1', 2, 2, '노려보기 뒤'],
      ['ar7n2', 225, '가시 확산', 'aoe', null, 2, 3, '비열한 불꽃 뒤'],
      ['ar7n2', 260, '비열한 강타', 'aoe', null, 4, 2, '2페이즈 끝'],
      ['ar7n3', 300, '휘두르기 + 가시 확산', 'aoe', null, 0, 4, '3페이즈 첫 휘두르기'],
      ['ar7n3', 330, '비열한 강하', 'stack', null, 2, 2, '두 번째 휘두르기 뒤'],
      ['ar7n3', 350, '비열한 내리치기 ×6', 'aoe', null, 3, 3, '석화의 파동 뒤'],
      ['ar7n3', 380, '비열한 노려보기 + 뇌격', 'big', null, 4, 2, '두 번째 쌍격'],
      ['ar7n3', 400, '휘두르기 + 가시 확산', 'aoe', null, 4, 5, '두 번째 후려갈기기 뒤']
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '크루저급 3(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1023 아르카디아 선수권: 크루저급 3 · 브루트 어보미네이터(BNpcName 13756) · 새싹 어보미네이터(13755) · 비열한 내리치기(A518 · A519) · 돌 무기: 몽둥이(A51A · A532) · 날붙이(A51B · A533) · 쌍격(A54A · A54B) · 비열한 휘두르기(A51E 12m · A51F 9~60m · A535 · A54D 25m 180도 · A53F · A54F 22~88m 180도) · 비열한 타격(A520 · A521 6m) · 포자 주머니(A52A 8m) · 꽃가루(A52B 8m) · 가시 타격(A526 6m) · 가시 쇄도(A527 6m) · 가시 파도(A528 30도) · 십자 돌풍(A90C 너비 10m) · 고리 돌풍(A90B 5~60m) · 석화의 파동(A52D) · 폭발(A52E) · 네오 봄버리안 스페셜(A52F) · 비열한 노려보기(A94B 65m × 14m) · 뇌격(A547 6m) · 비열한 불꽃(A542 · A892) · 가시 확산(A543 · A638) · 포자구름(A545 8m) · 비열한 강타(A548) · 덩굴 후려갈기기(A552 · A554 70m × 32m) · 비열한 강하(A558 8m) · 석화의 저주(Status 437).'
      + ' 자료: 영문 위키(순서 · 처리) · 공개 모듈(BossmodReborn M07N: 크기 · 넉백 58m · 두 번째 바닥 25m × 50m) · 벽 위치와 벽에서 휘두를 때 닿는 거리는 같은 바닥을 쓰는 영웅 쪽 한국 공략 시트 그림으로 맞춤.'
      + ' 확인 못 함: 일반의 기술 시각(공개 타임라인 r7n 이 비어 있음 → 외생기 표는 시각 대신 앞뒤 기술로 적음) · 포자구름 세 무리의 정확한 자리 · 폭발 셋의 정확한 중심 · 포자 주머니 방향별 배치 가운데 그림에 없는 것 · 3페이즈에서 쓰러진 새싹이 남는 자리 · 쌍격 때 어느 손에 어느 무기인지는 무작위 · 방향은 모두 예시 · 넓은 쪽 다섯 · 좁은 쪽 셋 자리는 영웅 자리에서 가져온 예시.'
      + ' 그림에서 줄인 것: 네오 봄버리안 스페셜 넉백 거리(실제 58m) · 2페이즈 바닥은 1m 를 조금 작게 그림.'
      + ' 엔진 바람: 바닥 두 개를 한 장면에 이어 그리기(옥상으로 날아가는 장면) · 벽에 매달린 자세 높이 · 무너지는 바닥.'
  });

  /* =========================== 영웅 =========================== */
  const CLKA = [['T1', 0], ['D4', 45], ['H2', 90], ['D2', 135], ['T2', 180], ['D1', 225], ['H1', 270], ['D3', 315]];
  const ODD = ['T1', 'D1', 'H1', 'D3'], EVN = ['T2', 'D2', 'H2', 'D4'];
  const B_IN = GO(['T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[8, 23], [-21, 6], [21, 6], [-14, 25], [16, 31], [-3, 35], [6, 42]]);
  const B_OUT = GO(['T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[8, 70], [-28, 66], [28, 66], [-17, 72], [18, 74], [-5, 78], [5, 86]]);
  // 씨앗 뿌리기: 추적 장판이 놓이는 여섯 자리(북서 안쪽 → 북서 → 서쪽 변 둘 · 북쪽 변 둘) · 씨앗 = 대각 작은 원 넷
  const PD = [[-27, -27], [-56, -56], [-87, -32], [-28, -87], [-87, 6], [10, -87]], SD = { H1: [-44, 44], H2: [44, 44], D4: [44, -44], D3: [-44, -44] }, SDL = [[-44, 44], [44, 44], [44, -44], [-44, -44]];
  const PUD = (pts, sq, k = 'bad', o = {}) => pts.map(p => ZC(p, 35, sq, k, sq, Object.assign({ clip: 1 }, o))), ROOT = (pts, sq, k = 'bad') => pts.map(p => ZC(p, 60, sq, k, sq, { clip: 1 }));
  const WE4 = { H1: [-31, 0], T1: [-29, -11], D3: [-29, 11], D1: [-20.5, 0], H2: [31, 0], T2: [29, -11], D4: [29, 11], D2: [20.5, 0] };
  const A2R = GO(R8, [[-5, 61], [-25, 57], [-11, 52], [3, 55], [-31, 49], [-32, 38], [-15, 62], [5, 32]]);
  // 2페이즈: 동쪽 벽 기준 자리(서쪽 벽은 반 바퀴 돌림)
  const FLIP = m => MAP(m, v => [-v[0], -v[1]]);
  const CE = { T1: [13, -92], D1: [2, -88], D3: [-40, -92], D2: [11, -14], T2: [21, 6], H2: [-3, -25], H1: [2, 14], D4: [-42, -10] };
  const BE = { T1: [47, -95], D1: [39, -75], D3: [29, -75], D2: [38, -27], D4: [33, -17], H2: [28, -30], H1: [40, -8], T2: [47, 3] };
  const GE = { T1: [46, -94], D1: [20, -87], D3: [-15, -90], D2: [32, -14], T2: [46, 11], H2: [-3, -12], H1: [-2, 21], D4: [-44, -6] };
  const GN = { T1: [-46, -94], D1: [-34, -69], H1: [-46, -42], D3: [-34, -13], T2: [46, -94], D2: [34, -69], H2: [46, -42], D4: [34, -13] };
  // 씨앗 내뿜기 자리(동쪽 벽 보스 기준) · 울타리 사이 빈칸은 계산으로 고름
  const S1P = { TH: [44, 0], ML: [44, -95], D4: [-45, 0] }, S2P = { TH: [14, -15], ML: [14, -85] };
  const Q1 = { H1: [44, 0], D1: [44, -95], T1: [34, -52], T2: [24, -20], H2: [10, -30], D2: [14, -60], D3: [-20, -88], D4: [-42, 40] };
  const Q2 = { T2: [14, -15], D3: [14, -84], T1: [32, -52], H1: [27, -39], H2: [17, -43], D1: [26, -60], D2: [-4, -64], D4: [-42, 40] };
  const Q3 = { T1: [44, 0], D4: [-45, 0], H1: [26, -43], T2: [43, -28], H2: [2, -43], D1: [26, -57], D2: [2, -57], D3: [-20, -73] };
  const Q4 = { H2: [14, -15], D2: [14, -85], T1: [32, -52], H1: [27, -39], T2: [17, -43], D1: [0, -61], D3: [-20, -88], D4: [-33, 40] };
  const Q5 = { T1: [32, -51], H1: [42, -27], T2: [42, -3], H2: [2, -43], D1: [42, -73], D2: [2, -57], D3: [-20, -73], D4: [-46, 29] };
  const KP = [[42, -92], [42, -2], [-42, -92], [-42, 2]], KS = { T1: [44, -87], D1: [37, -95], T2: [44, 3], D2: [38, -6], H1: [-37, -87], D3: [-44, -95], D4: [-45, 6], H2: [-38, -2] };
  const KF = { T1: [30, -54], D1: [13, -79], D2: [9, -19], T2: [30, -36], D3: [-14, -81], H1: [-6, -71], H2: [-7, -17], D4: [-30, -36] };
  // 3페이즈: 북쪽 벽 기준(몽둥이 / 날붙이)
  const N3C = { T1: [-66, -59], D1: [-46, -48], H1: [-92, -16], D3: [-51, 24], T2: [66, -59], D2: [46, -48], H2: [92, -16], D4: [51, 24] };
  const N3B = { T1: [-67, -93], D1: [-40, -86], H1: [-52, -84], D3: [-30, -78], T2: [67, -93], D2: [40, -86], H2: [52, -84], D4: [30, -78] };
  const LRE = GO(['T1', 'D1', 'H1', 'D3', 'T2', 'D2', 'H2', 'D4'], [[56, -52], [56, -40], [56, -28], [56, -16], [70, -52], [70, -40], [70, -28], [70, -16]]);
  const SOLO = (r, o) => S(MAP(CLK(62), v => v), { [r]: o });
  const DMW = { D3: [0, -106], H1: [-106, 0], H2: [106, 0], D4: [0, 106] }, DMT = (a, b, no = []) => Object.keys(DMW).filter(r => !no.includes(r)).map(r => TE('벽', r, DMW[r], HOME[r], a, b, GRN));
  const WC = [[0, -86], [-86, 0], [86, 0], [0, 86]];
  const WCP = { D3: [5, -88], T1: [-6, -84], H1: [-88, 5], D1: [-84, -6], H2: [88, -5], D2: [84, 6], D4: [-5, 88], T2: [6, 84] };
  const WCF = { T1: [-18, -46], D3: [18, -46], D1: [-46, -18], H1: [-46, 18], D2: [46, -18], H2: [46, 18], T2: [-18, 46], D4: [18, 46] };
  const HD8 = { T1: [-30, -63], D1: [-43, -60], D3: [-44, -76], H1: [-66, -52], T2: [30, 63], D2: [43, 60], D4: [44, 76], H2: [66, 52] };
  // 두 번째 씨앗 뿌리기
  const SM = { T1: [-44, -44], T2: [44, -44], D2: [44, 44], D1: [-44, 44] }, SML = Object.values(SM);
  const W4P = [0, 1, 2, 3].map(i => [[-43 + 29 * i, -93], [93, -43 + 29 * i], [43 - 29 * i, 93], [-93, -49 + 29 * i]]);
  const W4S = i => ({ D3: W4P[i][0], H2: W4P[i][1], D4: W4P[i][2], H1: W4P[i][3] });
  const S4M = [[-34, -37], [0, -45], [37, -22], [28, 23]], CR4 = { H1: [-90, 0], H2: [90, 0], D3: [0, -90], D4: [0, 90] }, CR4L = Object.values(CR4);
  const SWG = { T1: [-52, 60], D1: [-62, 50], T2: [-61, 66], D2: [-70, 58], H1: [-76, 76], H2: [-64, 76], D3: [-76, 48], D4: [-50, 72] };
  const E3F = { H1: [95, -26], H2: [95, 26], D1: [85, -31], D2: [85, 31], T1: [86, -20], T2: [86, 20], D3: [75, -31], D4: [75, 31] };

  H.add({
    key: 'arcs3', raid: '아르카디아 선수권: 크루저급(영웅) 3', en: ['aac cruiserweight m3 (savage)', 'm7s', 'r7s'], names: ['아르카디아 선수권: 크루저급(영웅) 3', '크루저급 영웅 3층'], lv: 100,
    BC: { [AB]: ABC, [BD]: BDC, [SAC]: SAX },
    ov: { title: '한눈에 보는 크루저급(영웅) 3', one: '바닥이 세 번 바뀌고 여덟 갈래 직선이 뻗는 레이드',
      lines: ['**몽둥이** = 멀리 · **날붙이** = 바짝', '**씨앗** = 대각에 놓고 갈래 사이로', '**가시 데스매치** = 이어진 벽 곁에', '**쌍격** = 빛나는 무기 → 빈손 → 남은 무기'],
      wipe: '새싹 못 끊음 · 석화 · 큰 탑을 비움 · 약 11분 격노',
      text: '1페이즈: 돌 무기 + 근거리 / 원거리 타격 → 씨앗 뿌리기 · 새싹 · 석화의 파동 → 폭발 · 가시 타격 → 북쪽으로 날아감. 2페이즈 옥상: 벽 휘두르기 · 노려보기 · 가시 데스매치 → 씨앗 내뿜기 넷 · 무거운 씨앗 → 바닥 무너짐. 3페이즈: 쌍격 · 강하 → 벽면 데스매치 → 두 번째 씨앗 뿌리기 → 쌍격 + 씨앗 → 격노.',
      flow: [['무기', '돌 무기 · 타격', '무기 + 가까이 / 멀리', ABC], ['씨앗', '씨앗 뿌리기 · 울타리', '여덟 갈래 사이', GRN], ['식물', '새싹 · 석화의 파동', '끊기 · 뒤에 숨기', BDC], ['옥상', '노려보기 · 씨앗 내뿜기', '보스 왼쪽 셋 · 오른쪽 다섯', SKY], ['불바다', '쌍격 · 후려갈기기 · 강하', '빛나는 쪽 보기', RED], ['마지막', '내리치기 ×8 · 격노', '경감 끝까지', TBC]] },
    PH: LINK(FIX([
      { id: 'ar7s0', name: '준비 · 돌 무기', color: ABC,
        wake: '한 변 40m 네모 바닥 · 밖으로 나가면 떨어져 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 비열한 내리치기 ×6 = 전체 피해', en: 'Waymarks · Brutal Impact', cast: '비열한 내리치기',
            d: [...D1()],
            cap: '한 변 40m 네모 바닥 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 비열한 내리치기 = 잇달아 여섯 번 오는 전체 피해(뒤로 갈수록 일곱 번 · 여덟 번)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 보스 둘레로 모이고, 여기서 홀수조(T1 · H1 · D1 · D3)와 짝수조를 나눔.',
              '[비열한 내리치기] 피할 수 없는 전체 피해가 여섯 번: 경감을 켜고 치유를 이어 감.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(AB), face: 'T1' },
              { s: '여섯 번', cast: '비열한 내리치기', by: AB, face: 'T1', tint: FLASH, mk: [], hits: { n: 6 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['여섯 → 일곱 → 여덟'] },

          { h: '몽둥이 + 근거리 / 원거리 타격', en: 'Stoneringer: The Bludgeoning + Smash Here / There', cast: '돌 무기',
            d: [...D1(), ZC(C0, 60, 1, 'warn'), ZC(C0, 60, 2), ON('T1', [0, -20], 30, 3, 'bad', 3, { ok: ['T1'], c: TBC }), ON('T1', [0, -70], 30, 4, 'bad', 4, { ok: ['T1'], c: TBC })],
            cap: '몽둥이 = 보스 둘레 12m 원 → 곧바로 반지름 6m 탱커 공격 → 근거리 타격 = 가장 가까운 사람 · 원거리 타격 = 가장 먼 사람을 노림 → T1 혼자 무적이나 경감으로 받음(둘이 나눠도 됨)',
            start: 0,
            steps: [
              '[돌 무기 · 몽둥이] 몽둥이와 함께 근거리인지 원거리인지 시전 이름을 읽음: 모두 12m 밖으로.',
              '[비열한 휘두르기] 원이 터짐: 곧바로 자리를 바꿀 준비.',
              '[근거리 타격] 가장 가까운 사람에게: T1 만 보스 발밑으로, 나머지는 바깥 그대로.',
              '[원거리 타격(다른 경우)] 가장 먼 사람에게: T1 은 북쪽 바깥 그대로, 나머지는 보스 발밑으로.'
            ],
            seq: [
              { s: '밖으로', cast: '돌 무기', by: AB, form: { [AB]: '몽둥이' }, mv: S({ T1: [0, -70] }, B_OUT), face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '원', cast: '비열한 휘두르기', by: AB, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '근거리', cast: '비열한 타격', by: AB, mv: { T1: [0, -20] }, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '원거리', cast: '비열한 타격', by: AB, mv: S({ T1: [0, -70] }, B_IN), face: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['가장 가까이 / 가장 멀리', '무적 · 경감'], ['', 'T1 돕기'], ['', 'T1 회복'], ['', 'T1 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['T1 과 나머지는 언제나 반대'] },

          { h: '날붙이 + 근거리 / 원거리 타격', en: 'Stoneringer: The Stabbing + Smash Here / There', cast: '돌 무기',
            d: [...D1(), DN(C0, 45, 300, 1, 'warn'), DN(C0, 45, 300, 2), ON('T1', [0, -20], 30, 3, 'bad', 3, { ok: ['T1'], c: TBC }), ON('T1', [0, -70], 30, 4, 'bad', 4, { ok: ['T1'], c: TBC })],
            cap: '날붙이 = 보스 둘레 9m 안쪽만 안전 → 곧바로 근거리 / 원거리 타격 → T1 은 앞쪽(북), 나머지는 등 뒤(남)로 갈라짐',
            start: 0,
            steps: [
              '[돌 무기 · 날붙이] 칼이면 모두 보스 발밑으로 바짝: 시전 이름에서 근거리 / 원거리를 미리 읽어 둠.',
              '[비열한 휘두르기] 바깥이 모두 터짐: 보스 곁에서 무사.',
              '[근거리 타격] 가장 가까운 사람에게: T1 은 발밑 그대로, 나머지는 등 뒤로 빠져 T1 이 가장 가깝게.',
              '[원거리 타격(다른 경우)] 가장 먼 사람에게: T1 이 앞으로 빠지고 나머지는 등 뒤 발밑에 남음.'
            ],
            seq: [
              { s: '안으로', cast: '돌 무기', by: AB, form: { [AB]: '날붙이' }, mv: S({ T1: [0, -20] }, B_IN), face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '근거리', cast: '비열한 타격', by: AB, mv: B_OUT, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '원거리', cast: '비열한 타격', by: AB, mv: S({ T1: [0, -70] }, B_IN), face: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['가장 가까이 / 가장 멀리', '무적 · 경감'], ['', 'T1 돕기'], ['', 'T1 회복'], ['', 'T1 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '무기와 가까이 · 멀리는 따로 정해져 네 가지 경우가 있음.' },
            kp: ['앞 = T1 · 뒤 = 나머지'] }
        ] },

      { id: 'ar7s1', name: '씨앗 뿌리기 · 새싹', color: GRN,
        wake: '포자 주머니가 있던 자리에서 새싹 어보미네이터 넷이 자라남.',
        cards: [
          { h: '포자 주머니 → 꽃가루: 조마다 정한 빈칸으로', en: 'Spore Sac → Pollen', cast: '포자 주머니',
            d: [...D1(), ...SPORE(1, 'warn'), ...SPORE(2), ...SACS(2, 4), ...VINE(3, 3), ...POLL(3, 'warn'), ...POLL(4)],
            cap: '동서남북 네 곳에 반지름 8m 원 → 포자 주머니마다 두 방향으로 싹이 뻗어 끝에 8m 꽃가루 → 탱커 · 근접 = 보스 앞 안쪽 빈칸 · H1 · D3 = 서쪽 모서리 · H2 · D4 = 동쪽 모서리 · 그림은 북서 안쪽 · 남서 · 북동 모서리가 비는 예시',
            start: 0,
            steps: [
              '[포자 주머니] 동서남북 네 곳에 반지름 8m 원 예고: 원을 비켜 서며 싹이 뻗는 쪽을 볼 준비.',
              '[포자 주머니] 터진 자리마다 포자 주머니가 남음: 탱커 · 근접은 보스 앞, 힐러 · 원거리는 양옆.',
              '[꽃가루] 주머니마다 두 방향으로 싹이 뻗음: 탱커 · 근접은 안쪽 빈칸, H1 · D3 은 서쪽 모서리, H2 · D4 는 동쪽 모서리.',
              '[꽃가루] 여덟 원이 함께 터짐: 이미 가까운 넷 · 먼 넷으로 나뉜 상태.'
            ],
            seq: [
              { s: '네 원', cast: '포자 주머니', by: AB, form: { [AB]: '' }, mv: { T1: [-5, -32], T2: [16, -26], H1: [-44, -8], D3: [-34, 40], H2: [44, 12], D4: [36, -36], D1: [-30, 14], D2: [22, 20] }, face: 'T1', mk: [] },
              { s: '주머니', cast: '포자 주머니', by: AB, mv: { D1: [-19, -26], D2: [6, -20], T2: [16, -34] }, face: 'T1' },
              { s: '빈칸으로', cast: '꽃가루', by: AB, mv: SAFE1, face: 'T1' },
              { s: '꽃가루', cast: '꽃가루', by: AB, face: 'T1' }
            ],
            roles: [['안쪽 빈칸', ''], ['안쪽 빈칸', ''], ['서쪽 모서리', ''], ['동쪽 모서리', ''], ['안쪽 빈칸', ''], ['안쪽 빈칸', ''], ['서쪽 모서리', ''], ['동쪽 모서리', '']],
            kp: ['가까운 넷 · 먼 넷'] },

          { h: '씨앗 뿌리기: 추적 넷은 외곽으로 · 씨앗 넷은 대각 작은 원', en: 'Sinister Seeds', cast: '씨앗 뿌리기',
            d: [...D1(), ...PUD(PD.slice(0, 1), 1, 'warn'), ...PUD(PD.slice(0, 1), 2), ...PUD(PD.slice(1, 2), 2, 'warn'), ...PUD(PD.slice(1, 2), 3), ...PUD(PD.slice(2, 4), 3, 'warn'), ...PUD(PD.slice(2, 4), 4), ...PUD(PD.slice(4), 4, 'bad', { dl: 0.8 }), ...SPZ(SD, 30, 4)],
            cap: '가까운 넷과 먼 넷 가운데 한쪽 = 발밑에 네 번 생기는 반지름 7m 추적 장판 · 다른 쪽 = 잠시 뒤 반지름 6m 로 터지는 씨앗 → 추적은 외곽을 타고 · 씨앗은 바닥 대각의 작은 원 무늬 위 · 그림은 가까운 넷(탱커 · 근접)이 추적인 예시 · 반대면 힐러 · 원거리가 양옆 변에 추적을 놓고 T1 · T2 는 북쪽, D1 · D2 는 남쪽 대각에 씨앗',
            start: 0,
            steps: [
              '[씨앗 뿌리기] 추적 첫 장판이 탱커 · 근접 발밑에: 북서쪽 모서리로 빠지고, 머리 위에 씨앗이 뜬 넷은 자기 대각으로.',
              '[추적 1] 첫 장판이 터짐: T1 · D1 은 서쪽 변, T2 · D2 는 북쪽 변으로 갈라짐.',
              '[추적 2] 둘째가 터지고 셋째 예고: 변을 따라 넷째까지 놓고, D3 은 북서쪽 장판이 사라지길 기다림.',
              '[추적 3 · 4 + 씨앗] 셋째 장판과 씨앗 넷이 함께, 곧이어 넷째 장판이 터짐: 씨앗은 대각 네 곳에 하나씩, 추적조는 안쪽으로.'
            ],
            seq: [
              { s: '첫 장판', cast: '씨앗 뿌리기', by: AB, mv: { T1: [-62, -50], D1: [-70, -58], T2: [-50, -62], D2: [-58, -70], H1: [-44, 44], H2: [44, 44], D4: [44, -44], D3: [-34, 14] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '갈라지기', cast: '씨앗 뿌리기', by: AB, mv: { T1: [-90, -28], D1: [-82, -36], T2: [-24, -90], D2: [-34, -82] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '변을 따라', cast: '씨앗 뿌리기', by: AB, mv: { T1: [-91, 13], D1: [-80, 9], T2: [16, -91], D2: [12, -80] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '씨앗 설치', cast: '씨앗 뿌리기', by: AB, mv: { T1: [-30, -4], D1: [-30, 7], T2: [-5, -29], D2: [6, -29], D3: [-44, -44] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA }
            ],
            roles: [['추적 = 서쪽 변', ''], ['추적 = 북쪽 변', ''], ['씨앗 = 남서', ''], ['씨앗 = 남동', ''], ['추적 = 서쪽 변', ''], ['추적 = 북쪽 변', ''], ['씨앗 = 북서', ''], ['씨앗 = 북동', '']],
            sw: { 0: '추적 넷은 겹쳐서 움직여야 터질 자리가 줄어듦.' },
            kp: ['추적 = 외곽 · 씨앗 = 대각'] },

          { h: '가시 울타리 + 충격(4 · 4) → 가시 성장 = 남쪽으로', en: 'Tendrils of Terror + Impact → Roots of Evil', cast: '가시 울타리',
            d: [...D1(), ...FEN(SDL, M, 1, 'warn'), ZC([-29, 0], 30, 1, 'buf', 2, { c: ORA }), ZC([29, 0], 30, 1, 'buf', 2, { c: ORA }), ...FEN(SDL, M, 2), ...ROOT(PD, 3, 'warn'), ...BUD(SC4, 3), ...ROOT(PD, 4)],
            cap: '씨앗 자리마다 여덟 방향으로 너비 4m 직선(가시 울타리) + 두 힐러에게 넷씩 나눠 맞는 6m 원(충격) → 보스 서쪽 · 동쪽 작은 빈칸에 홀수조 · 짝수조 → 바로 추적 장판 자리가 반지름 12m 로 다시 터짐(가시 성장) → 모두 남쪽 네모 무늬로',
            start: 0,
            steps: [
              '[가시 울타리] 씨앗마다 여덟 갈래 직선 예고: 홀수조는 보스 서쪽, 짝수조는 동쪽 빈칸에 모임.',
              '[충격] 두 힐러에게 넷씩 나눠 맞기 + 직선이 함께 터짐: 빈칸에서 무사.',
              '[가시 성장] 추적 장판이 놓였던 자리가 12m 로 커짐: 모두 남쪽 네모 무늬까지 이동 · 새싹 넷도 자라남.',
              '[가시 성장] 큰 원이 터짐: T1 은 북 · 서쪽, T2 는 동 · 남쪽 새싹을 끌어 보스 남쪽에 모음.'
            ],
            seq: [
              { s: '조별로', cast: '가시 울타리', by: AB, mv: WE4, face: 'T1', mk: ['H1', 'H2'], mkc: ORA },
              { s: '넷씩 나눠 맞기', cast: '가시 울타리', by: AB, face: 'T1', mk: ['H1', 'H2'], mkc: ORA },
              { s: '남쪽으로', cast: '가시 성장', by: AB, mv: { T1: [-20, 53], T2: [20, 46], D1: [-9, 56], D2: [9, 56], H1: [-26, 66], H2: [-6, 70], D3: [-16, 79], D4: [4, 82] }, face: 180, mk: [] },
              { s: '큰 원', cast: '가시 성장', by: AB, mv: HIDP, bm: Object.fromEntries(HID4.map((p, i) => [NM(BD, [3, 0, 2, 1][i]), { to: p }])), face: 180 }
            ],
            roles: [['홀수조 = 서쪽', '북 · 서 새싹 도발'], ['짝수조 = 동쪽', '동 · 남 새싹 도발'], ['홀수조 = 서쪽', '충격 대상'], ['짝수조 = 동쪽', '충격 대상'], ['홀수조 = 서쪽', ''], ['짝수조 = 동쪽', ''], ['홀수조 = 서쪽', ''], ['짝수조 = 동쪽', '']],
            sw: { 2: '어느 조가 추적이었든 남쪽 네모 무늬는 안전(북쪽에서부터 놓았을 때).' },
            kp: ['서 = 홀수 · 동 = 짝수', '끝나면 남쪽'] },

          { h: '새싹 넷: 돌풍 셋을 끊고 하나만 피하기 → 석화의 파동', en: 'Winding Wildwinds / Crossing Crosswinds → Quarry Swamp', cast: '십자 돌풍',
            d: [...D1(), ...BUD([1, 3, 2, 0].map(k => HID4[k])), DN(HID4[1], 25, 300, 1, 'warn'), DN(HID4[1], 25, 300, 2), HIDZ(3, 'warn'), HIDZ(4)],
            cap: '새싹 둘 = 십자 돌풍(너비 10m 십자), 둘 = 고리 돌풍(5m 안쪽만 안전) → 적 목록 첫째 T1 · 셋째 T2 · 넷째 D3 이 시전을 끊고 남은 하나만 피함(그림은 고리가 남은 예시) → 이어서 석화의 파동 = 새싹 뒤에 숨기 → 늦게 잡으면 대폭풍으로 전멸',
            start: 0,
            steps: [
              '[십자 돌풍 + 고리 돌풍] 네 마리가 함께 시전: 적 목록 순서로 T1 첫째 · T2 셋째 · D3 넷째를 끊음 → 남은 고리 새싹 5m 안으로.',
              '[고리 돌풍] 남은 하나가 터짐: 그 새싹 곁에서 무사 · 넷을 함께 깎음.',
              '[석화의 파동] 보스가 시전을 시작함: 새싹을 사이에 두고 남쪽으로 숨음.',
              '[석화의 파동] 보이는 사람은 모두 돌이 됨: 새싹 뒤에서 무사 → 돌이 된 새싹을 곧바로 정리.'
            ],
            seq: [
              { s: '셋 끊기', cast: '고리 돌풍', by: BD, mv: A2R, face: 180, tg: { T1: NM(BD, 3), T2: NM(BD, 2), D3: NM(BD, 1), D1: BD, D2: BD, D4: BD }, mk: ['T1', 'T2', 'D3'], mkc: SKY },
              { s: '하나 피하기', cast: '고리 돌풍', by: BD, face: 180, mk: [] },
              { s: '뒤로 숨기', cast: '석화의 파동', by: AB, mv: HIDP, face: 180 },
              { s: '석화', cast: '석화의 파동', by: AB, face: 180, tint: { c: '#b8bcc2', a: 0.2 } }
            ],
            roles: [['적 목록 첫째', '시전 끊기'], ['적 목록 셋째', '시전 끊기'], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['적 목록 넷째', '시전 끊기'], ['', '']],
            sw: { 0: '시전이 끝나기 전에 모두 쓰러뜨리면 피할 것이 없음.' },
            kp: ['T1 첫째 · T2 셋째 · D3 넷째'] }
        ] },

      { id: 'ar7s2', name: '폭발 · 가시 타격', color: ORA,
        wake: '폭발 세 번 사이에 돌 무기까지 확인하는 구간.',
        cards: [
          { h: '폭발 ×3 + 돌 무기: 맞은편으로 돌며 무기 보기', en: 'Explosion + Stoneringer', cast: '폭발',
            d: [...D1(), FEX(330, 1, 'warn'), FEX(330, 2), FEX(90, 2, 'warn'), FEX(90, 3), FEX(210, 3, 'warn'), FEX(210, 4)],
            cap: '폭발 = 가까울수록 아픈 원이 차례로 셋 → 첫 폭발 맞은편에서 시작해 터진 쪽으로 돌아감 → 도는 동안 보스가 새 돌 무기를 만듦 → 끝나자마자 휘두르기 + 근거리 / 원거리 타격(앞 카드와 같음) · 자리와 무기는 예시',
            start: 0,
            steps: [
              '[폭발 1] 북서쪽에 첫 폭발 예고(예시): 맞은편 남동쪽 끝으로.',
              '[폭발 1 + 돌 무기] 첫째가 터지고 둘째는 동쪽: 서쪽으로 건너가며 보스가 만드는 무기를 봄.',
              '[폭발 2] 둘째가 터지고 셋째는 남서쪽: 북동쪽으로 돌아감.',
              '[폭발 3] 셋째가 터짐: 곧바로 무기에 맞춰 안 / 밖으로 → 타격은 T1 이 받음.'
            ],
            seq: [
              { s: '첫째 반대', cast: '폭발', by: AB, mv: PACK(135, 95), face: 'T1' },
              { s: '둘째 반대', cast: '돌 무기', by: AB, form: { [AB]: '몽둥이' }, mv: PACK(270, 62), face: 'T1', tint: FLASH },
              { s: '셋째 반대', cast: '폭발', by: AB, mv: PACK(38, 95), face: 'T1', tint: FLASH },
              { s: '셋째', cast: '폭발', by: AB, face: 'T1', tint: FLASH }
            ],
            roles: [['', '타격 = 경감'], ['', ''], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['언제나 맞은편', '무기 먼저 읽기'] },

          { h: '가시 타격 = 모이기 → 여덟 방향으로 흩어지기', en: 'Pulp Smash → It Came from the Dirt + The Unpotted', cast: '가시 타격',
            d: [...D1(), ZC([0, 34], 30, 1, 'buf', 2, { c: ORA }), ZC([0, 34], 30, 3, 'warn'), ...CLKA.map(([r, a]) => CN([0, 34], a, 30, 3, 'warn')), ZC([0, 34], 30, 4), ...CLKA.map(([r, a]) => CN([0, 34], a, 30, 4, 'bad', 4, { ok: [r], c: ORA }))],
            cap: '힐러 한 명에게 여덟이 나눠 맞는 표시 → 보스가 뛰어들어 내리침 → 바로 여덟 명 각자를 향한 30도 부채꼴(가시 폭풍) + 보스 발밑 6m 원(가시 쇄도) → 보스 머리 방향을 북쪽으로 보고 여덟 방향으로, 반드시 발밑 원 밖',
            start: 0,
            steps: [
              '[가시 타격] H1 에게 나눠 맞는 표시(예시): 모두 보스 뒤로 모임.',
              '[가시 타격] 보스가 뛰어들어 내리침: 여덟이 나눠 맞고 바로 흩어짐.',
              '[흩어지기] T1 북 · T2 남 · H1 서 · H2 동 · D1 남서 · D2 남동 · D3 북서 · D4 북동: 보스 발밑에서 벗어남.',
              '[가시 폭풍 + 가시 쇄도] 각자에게 부채꼴, 발밑에 6m 원: 서로 겹치지 않아 무사.'
            ],
            seq: [
              { s: '모이기', cast: '가시 타격', by: AB, form: { [AB]: '' }, mv: RING([0, 34]), face: 0, mk: ['H1'], mkc: ORA },
              { s: '내리침', cast: '가시 타격', by: AB, face: 0, bm: { [AB]: { to: [0, 34], leap: 1 } }, mk: ['H1'], mkc: ORA },
              { s: '여덟 방향', cast: '가시 폭풍', by: AB, mv: MAP(CLK(52), v => [v[0], v[1] + 34]), face: 0, mk: [] },
              { s: '부채꼴', cast: '가시 폭풍', by: AB, face: 0 }
            ],
            roles: [['북', ''], ['남', ''], ['서', '광역 치유'], ['동', '광역 치유'], ['남서', ''], ['남동', ''], ['북서', ''], ['북동', '']],
            sw: { 2: '보스가 뛴 뒤 고개 방향이 바뀌므로 나침반이 아니라 보스 머리 쪽을 북쪽으로 봄.' },
            kp: ['모이기 → 여덟 방향'] },

          { h: '네오 봄버리안 스페셜 = 북쪽 끝에서 옥상으로 날아가기', en: 'Neo Bombarian Special', cast: '네오 봄버리안 스페셜',
            d: [...D1({ xy: [0, 34] }), ROOF, ZC([0, -88], 13, 1, 'buf', 1, { c: GRN })],
            cap: '네오 봄버리안 스페셜 = 강한 전체 피해 + 58m 넉백 → 북쪽 끝(북쪽 줄무늬 바깥)에 서야 옥상에 닿음 · 안쪽에서 밀리면 떨어짐 · 넉백 방지 기술은 쓰지 않음',
            start: 0,
            steps: [
              '[네오 봄버리안 스페셜] 긴 시전: 경감을 켜고 모두 북쪽 끝 한가운데로.',
              '[네오 봄버리안 스페셜] 강한 전체 피해와 함께 북쪽으로 58m 날아감: 건너편 옥상에 내려앉음(그림은 거리를 줄임).'
            ],
            seq: [
              { s: '북쪽 끝으로', cast: '네오 봄버리안 스페셜', by: AB, bm: { [AB]: { to: C0 } }, mv: GO(R8, [[-5, -94], [5, -94], [-15, -94], [15, -94], [-10, -84], [10, -84], [0, -82], [0, -72]]), face: 0 },
              { s: '날아감', cast: '네오 봄버리안 스페셜', by: AB, face: 0, tint: FLASH, kb: { dir: 0, d: 66, wall: false, who: R8, arrow: true } }
            ],
            roles: [['', '경감'], ['', '경감'], ['', '보호막 · 치유'], ['', '보호막 · 치유'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '']],
            kp: ['북쪽 끝 · 넉백 방지 금지'] }
        ] },

      { id: 'ar7s3', name: '옥상 · 벽 셋', color: SKY,
        wake: '25m × 50m 옥상 · 보스가 매달리는 벽은 북쪽 · 동쪽 · 서쪽 셋.',
        cards: [
          { h: '돌 무기 + 비열한 휘두르기: 옮겨 갈 벽으로 미리', en: 'Stoneringer + Brutish Swing (Walls)', cast: '비열한 휘두르기',
            d: [...D2('N'), TE(AB, '벽', W2.N, W2.E, 1, 1, RED), CLUB(O2.E, K, 1, 'warn'), CLUB(O2.E, K, 2), TE(AB, '벽', W2.E, W2.W, 3, 3, RED), BLADE(O2.W, K, 3, 'warn'), BLADE(O2.W, K, 4)],
            cap: '북쪽 벽에 내려선 보스가 동쪽 또는 서쪽 벽으로 선을 잇고 옮겨 가 휘두름 → 몽둥이 = 그 벽에서 10m 남짓 반원 밖 · 날붙이 = 그 벽에 바짝(7m 안) → 바로 노려보기가 오므로 보스를 보고 왼쪽 셋(T1 · D1 · D3) · 오른쪽 다섯으로 미리 나눔',
            start: CE,
            steps: [
              '[몽둥이] 보스가 동쪽 벽으로 선을 이음(예시): 그 벽에서 떨어지되, 보스 왼쪽(북)에 T1 · D1 · D3, 나머지는 오른쪽(남).',
              '[비열한 휘두르기] 동쪽 벽 둘레 반원이 터짐: 반원 바로 밖에서 무사.',
              '[날붙이(다른 경우)] 서쪽 벽으로 선이 이어지고 칼을 들었으면: 그 벽에 바짝 붙되 왼쪽(남) 셋 · 오른쪽(북) 다섯은 그대로.',
              '[비열한 휘두르기] 벽에서 7m 안만 남기고 모두 터짐: 벽 앞에서 무사.'
            ],
            seq: [
              { s: '반원 밖으로', cast: '돌 무기', by: AB, form: { [AB]: '몽둥이' }, mv: CE, tg: TGT(AB), face: 180, mk: [] },
              { s: '반원', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W2.E, leap: 1 } }, face: 270 },
              { s: '벽에 바짝', cast: '돌 무기', by: AB, form: { [AB]: '날붙이' }, mv: FLIP(BE), face: 270 },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W2.W, leap: 1 } }, face: 90 }
            ],
            roles: [['왼쪽 구석', ''], ['오른쪽 벽 곁', ''], ['오른쪽', ''], ['오른쪽', ''], ['왼쪽', ''], ['오른쪽', ''], ['왼쪽', ''], ['오른쪽', '']],
            kp: ['보스를 보고 왼 셋 · 오른 다섯'] },

          { h: '비열한 노려보기 + 뇌격 → 가시 확산', en: 'Glower Power + Electrogenetic Force → Revenge of the Vines', cast: '비열한 노려보기',
            d: [...D2('W'), GLOW('W', K, 1, 'warn'), GLOW('W', K, 2), ...SPZ(FLIP(GE), 24, 2)],
            cap: '보스 정면 너비 14m 직선 + 모두에게 반지름 6m 원(뇌격) → 왼쪽 셋 · 오른쪽 다섯, 보스 쪽부터 탱커 → 근접 → 힐러 → 원거리 순서로 흩어짐 → 6초 뒤 전체 피해(가시 확산)',
            start: 0,
            steps: [
              '[비열한 노려보기] 정면 너비 14m 직선 예고: 왼쪽(남) T1 · D1 · D3, 오른쪽(북) T2 · D2 · H1 · H2 · D4.',
              '[비열한 노려보기 + 뇌격] 직선과 여덟 원이 함께 터짐: 서로 6m 넘게 떨어져 무사.',
              '[가시 확산] 이어지는 전체 피해: 노려보기 때 켠 15초 경감이 여기까지 닿음.'
            ],
            seq: [
              { s: '흩어지기', cast: '비열한 노려보기', by: AB, form: { [AB]: '' }, mv: FLIP(GE), face: 90, mk: R8, mkc: ORA },
              { s: '직선 + 원', cast: '뇌격', by: AB, face: 90, mk: R8, mkc: ORA },
              { s: '전체 피해', cast: '가시 확산', by: AB, face: 90, tint: FLASH, mk: [] }
            ],
            roles: [['왼쪽 구석', '경감'], ['오른쪽 벽 곁', '경감'], ['오른쪽', '광역 치유'], ['오른쪽', '광역 치유'], ['왼쪽', '경감'], ['오른쪽', '경감'], ['왼쪽 끝', ''], ['오른쪽 끝', '']],
            sw: { 0: '탱커가 구석 끝까지 붙어 줄수록 근접이 편함.' },
            kp: ['탱 → 근 → 힐 → 원'] },

          { h: '가시 데스매치 + 비열한 불꽃: 이어진 탱커는 보스 곁', en: 'Thorny Deathmatch + Abominable Blink', cast: '가시 데스매치',
            d: [...D2('W'), TE(AB, 'T1', W2.W, [-30, 40], 1, 3, GRN), ON('T2', [-42, 93], 96, 2, 'warn', 2, { c: '#ff9a50' }), ON('T2', [-42, 93], 96, 3, 'bad', 3, { ok: ['T2'], falloff: 1, clip: 1, c: TBC })],
            cap: '가시 데스매치 = 적개심 첫째와 보스를 가시로 이음 → 멀어질수록 가시 데스매치 단계가 올라 3초마다 큰 피해 → 이어진 T1 은 보스 앞을 지킴 · 비열한 불꽃 = 탱커 한 명에게 멀수록 약한 큰 폭발 → 표시된 탱커는 보스 왼쪽 구석, 나머지는 반대편',
            start: 0,
            steps: [
              '[가시 데스매치] 적개심 첫째인 T1 이 보스와 이어짐: 보스 바로 앞에 머묾.',
              '[비열한 불꽃] T2 에게 표시(예시): 보스 왼쪽(남) 구석으로, 나머지는 북쪽으로.',
              '[비열한 불꽃] 크게 터짐: 표시된 탱커만 크게 맞고 24m 떨어진 나머지는 작게 맞음.'
            ],
            seq: [
              { s: '가시로 이음', cast: '가시 데스매치', by: AB, mv: { T1: [-34, 34], T2: [-20, 56], D1: [-20, 20], D2: [-30, 10], H1: [-6, 0], H2: [6, 10], D3: [6, -8], D4: [-20, -8] }, face: 90 },
              { s: '구석으로', cast: '비열한 불꽃', by: AB, mv: { T1: [-32, 30], T2: [-42, 93], D1: [2, -4], D2: [-30, -8], H1: [-20, -24], H2: [-4, -22], D3: [12, -20], D4: [24, -8] }, face: 90, mk: ['T2'], mkc: TBC },
              { s: '터짐', cast: '비열한 불꽃', by: AB, face: 90, mk: ['T2'], mkc: TBC }
            ],
            roles: [['보스 곁 고정', '경감'], ['표시 = 왼쪽 구석', '경감'], ['반대편', 'T1 회복'], ['반대편', 'T2 회복'], ['', ''], ['', ''], ['반대편', ''], ['반대편', '']],
            kp: ['가시 = 가까이', '불꽃 = 구석'] },

          { h: '포자구름 ×3 → 반대편 벽 휘두르기 + 노려보기', en: 'Sporesplosion → Brutish Swing + Glower Power', cast: '포자구름',
            d: [...D2('W'), ...SP3[0].map(p => ZC(p, 32, 1, 'warn', 1, { clip: 1 })), ...SP3[0].map(p => ZC(p, 32, 2, 'bad', 2, { clip: 1 })), ...SP3[1].map(p => ZC(p, 32, 2, 'warn', 2, { clip: 1 })), ...SP3[1].map(p => ZC(p, 32, 3, 'bad', 3, { clip: 1 })), ...SP3[2].map(p => ZC(p, 32, 3, 'bad', 3, { clip: 1, dl: 0.9 })), TE(AB, '벽', W2.W, W2.E, 3, 3, RED), BLADE(O2.E, K, 4), GLOW('E', K, 5), ...SPZ(GE, 24, 5)],
            cap: '포자구름 = 반지름 8m 원 여섯 개가 2초 간격으로 세 무리 → 첫 무리 빈자리에서 기다렸다가 터진 자리로 → 이어서 보스가 맞은편 긴 벽으로 옮겨 휘두르기(미리 만든 무기) → 노려보기 + 뇌격 → 가시 확산 · 원 자리와 무기는 예시',
            start: 0,
            steps: [
              '[포자구름 1] 첫 무리 원 예고: 빈자리에 서되 다음에 갈 동쪽 벽 가까이로.',
              '[포자구름 1] 첫 무리가 터지고 발밑에 둘째 무리 예고: 터진 자리로 건너갈 준비.',
              '[포자구름 2 · 3] 막 터진 첫 무리 자리로 옮김: 둘째 · 셋째 무리가 이어서 터져도 무사.',
              '[비열한 휘두르기] 보스가 동쪽 벽으로 옮겨 칼을 휘두름(예시): 벽에 바짝, 왼쪽 셋 · 오른쪽 다섯.',
              '[비열한 노려보기 + 뇌격] 정면 직선과 여덟 원: 앞에서처럼 흩어짐 → 곧 가시 확산.'
            ],
            seq: [
              { s: '첫 무리 피하기', cast: '포자구름', by: AB, form: { [AB]: '날붙이' }, mv: E_IN, face: 90, mk: [] },
              { s: '첫 무리', cast: '포자구름', by: AB, face: 90 },
              { s: '터진 자리로', cast: '포자구름', by: AB, mv: E_2, face: 90 },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W2.E, leap: 1 } }, mv: BE, face: 270 },
              { s: '직선 + 원', cast: '뇌격', by: AB, form: { [AB]: '' }, mv: GE, face: 270, mk: R8, mkc: ORA }
            ],
            roles: [['왼쪽 구석', ''], ['오른쪽 벽 곁', ''], ['오른쪽', '광역 치유'], ['오른쪽', '광역 치유'], ['왼쪽', ''], ['오른쪽', ''], ['왼쪽 끝', ''], ['오른쪽 끝', '']],
            sw: { 2: '한 무리에서 다음 무리까지 2초뿐이라 달리기 기술을 써도 좋음.' },
            kp: ['터진 자리로', '맞은편 벽'] }
        ] },

      { id: 'ar7s4', name: '옥상 · 씨앗', color: '#3a8a6a',
        wake: '가시로 이어진 채 씨앗을 네 번 놓는 구간.',
        cards: [
          { h: '가시 데스매치: 건물 + 비열한 불꽃: D3 · D4 가 벽을 맡기', en: 'Demolition Deathmatch + Abominable Blink', cast: '가시 데스매치: 건물',
            d: [...D2('E'), TE(AB, 'T1', W2.E, [34, -50], 1, 3, GRN), TE('벽', 'D3', [0, -106], [-20, -88], 1, 3, GRN), TE('벽', 'D4', [-56, 50], [-42, 40], 1, 3, GRN), ON('T2', [42, -93], 96, 3, 'bad', 3, { ok: ['T2'], falloff: 1, clip: 1, c: TBC })],
            cap: '적개심 첫째는 보스와, 보스가 없는 두 벽은 가장 가까운 사람과 선으로 이어짐 → 가시로 바뀌기 전에는 가로챌 수 있음 → D3 = 보스 곁 짧은 벽(북) · D4 = 맞은편 긴 벽(서) → 가시가 되면 그 벽에서 멀어지지 않기 · 이때도 비열한 불꽃이 옴',
            start: 0,
            steps: [
              '[가시 데스매치: 건물] 보스와 두 벽에서 선이 나옴: T1 은 보스, D3 은 북쪽 벽, D4 는 서쪽 벽에 가장 가까이 서서 받음.',
              '[가시로 바뀜] 선이 가시로 굳음: 셋은 이제 맡은 곳을 떠나지 않고, 나머지는 자유롭게 움직임.',
              '[비열한 불꽃] T2 에게 표시(예시): 보스 왼쪽(북) 구석에서 터뜨림 · 가까운 D3 에게 탱커가 짧은 경감을 줌.'
            ],
            seq: [
              { s: '선 받기', cast: '가시 데스매치: 건물', by: AB, mv: { T1: [34, -52], D3: [-10, -88], D4: [-42, 44], T2: [20, -10], D1: [8, -20], D2: [30, 4], H1: [4, -2], H2: [16, 6] }, face: 270, mk: ['T1', 'D3', 'D4'], mkc: GRN },
              { s: '가시로 굳음', cast: '가시 데스매치: 건물', by: AB, mv: { D3: [-20, -88], T2: [26, -72] }, face: 270, mk: ['T1', 'D3', 'D4'], mkc: GRN },
              { s: '구석에서', cast: '비열한 불꽃', by: AB, mv: { T2: [42, -93], D3: [-34, -90], T1: [32, -30], D1: [2, 6], D2: [30, 12], H1: [-8, 16], H2: [16, 20] }, face: 270, mk: ['T2'], mkc: TBC }
            ],
            roles: [['보스와 이어짐', '경감'], ['표시 = 왼쪽 구석', '경감'], ['', '이어진 셋 회복'], ['', '이어진 셋 회복'], ['', ''], ['', ''], ['짧은 벽', '생존기'], ['맞은편 긴 벽', '생존기']],
            sw: { 0: '정한 사람이 못 받아도 가시로 굳기 전이면 더 가까이 가서 가로챌 수 있음.' },
            kp: ['D3 짧은 벽 · D4 맞은편 벽'] },

          { h: '씨앗 내뿜기 ×4: 번갈아 놓고 여덟 갈래 사이로', en: 'Strange Seeds ×4', cast: '씨앗 내뿜기',
            d: [...D2('E'), TE(AB, 'T1', W2.E, Q1.T1, 1, 5, GRN), TE('벽', 'D3', [0, -106], Q1.D3, 1, 5, GRN), TE('벽', 'D4', [-56, 50], Q1.D4, 1, 5, GRN),
              ...SPZ({ H1: Q1.H1, D1: Q1.D1 }, 24, 1), ...FEN([S1P.TH, S1P.ML], K, 2), ...SPZ({ T2: Q2.T2, D3: Q2.D3 }, 24, 2, ORA), ...FEN([S2P.TH, S2P.ML], K, 3), ...SPZ({ T1: Q3.T1, D4: Q3.D4 }, 24, 3), ...FEN([S1P.TH, S1P.D4], K, 4), ...SPZ({ H2: Q4.H2, D2: Q4.D2 }, 24, 4), ...FEN([S2P.TH, S2P.ML], K, 5)],
            cap: '탱커 · 힐러 한 명 + 딜러 한 명에게 5초마다 네 번 반지름 6m 원 → 터진 자리에 씨앗이 남아 5초 뒤 여덟 방향 너비 4m 직선(가시 울타리) → 1 · 3번째 = 탱힐은 긴 변 가운데 구석, 근접은 보스 왼쪽 구석, D4 는 맞은편 변 / 2 · 4번째 = 탱힐은 징 B 옆, 딜러는 징 A 옆 → 나머지는 직선 사이 빈칸 · 대상 순서는 예시 · 한 번 맞으면 받는 마법 피해량 증가',
            start: 0,
            steps: [
              '[1번째] H1 은 긴 변 가운데, D1 은 보스 왼쪽(북) 구석에 씨앗(예시): 가시로 이어진 T1 · D3 · D4 는 제자리.',
              '[울타리 1 + 2번째] 첫 씨앗의 직선이 뻗음: 그동안 T2 는 징 B 옆, D3 은 징 A 옆에 씨앗.',
              '[울타리 2 + 3번째] T1 이 긴 변 가운데, D4 가 맞은편 변에 씨앗: 나머지는 직선 사이로.',
              '[울타리 3 + 4번째] 마지막 씨앗: H2 는 징 B 옆, D2 는 징 A 옆 → 나머지는 직선 사이로.',
              '[울타리 4] 마지막 직선이 뻗음: 빈칸에서 버티고 바로 무거운 씨앗 자리로.'
            ],
            seq: [
              { s: '첫 씨앗', cast: '씨앗 내뿜기', by: AB, form: { [AB]: '몽둥이' }, mv: Q1, face: 270, mk: ['H1', 'D1'], mkc: ORA },
              { s: '둘째 씨앗', cast: '씨앗 내뿜기', by: AB, mv: Q2, face: 270, mk: ['T2', 'D3'], mkc: ORA },
              { s: '셋째 씨앗', cast: '씨앗 내뿜기', by: AB, mv: Q3, face: 270, mk: ['T1', 'D4'], mkc: ORA },
              { s: '넷째 씨앗', cast: '씨앗 내뿜기', by: AB, mv: Q4, face: 270, mk: ['H2', 'D2'], mkc: ORA },
              { s: '마지막 직선', cast: '가시 울타리', by: AB, mv: Q5, face: 270, mk: [] }
            ],
            roles: [['1 · 3 변 / 2 · 4 징 B 옆', ''], ['1 · 3 변 / 2 · 4 징 B 옆', ''], ['1 · 3 변 / 2 · 4 징 B 옆', ''], ['1 · 3 변 / 2 · 4 징 B 옆', ''], ['1 · 3 구석 / 2 · 4 징 A 옆', ''], ['1 · 3 구석 / 2 · 4 징 A 옆', ''], ['짧은 벽 곁', ''], ['맞은편 벽 곁', '']],
            sw: { 0: '넷이 저마다 한 번씩만 받음 · 이미 맞은 사람은 다음 원에 끼지 않기.', 2: 'D4 가 너무 안쪽에 놓으면 가시 데스매치 단계가 올라감.' },
            kp: ['변 → 징 옆 → 변 → 징 옆'] },

          { h: '무거운 씨앗 = 둘씩 나눠 맞기 → 가시 울타리', en: 'Killer Seeds → Tendrils of Terror', cast: '무거운 씨앗',
            d: [...D2('E', { md: '몽둥이' }), TE(AB, 'T1', W2.E, KS.T1, 1, 3, GRN), TE('벽', 'D3', [0, -106], KS.D3, 1, 3, GRN), TE('벽', 'D4', [-56, 50], KS.D4, 1, 3, GRN), ...KP.map(p => ZC(p, 24, 1, 'buf', 2, { c: ORA })), ...FEN(KP, K, 3)],
            cap: '탱커 · 힐러 넷 또는 딜러 넷에게 둘이 나눠 맞는 반지름 6m 원 → 맞은 자리마다 또 여덟 갈래 직선 → 짝: T1 · D1 보스 왼쪽 구석 / T2 · D2 긴 변 가운데 / H1 · D3 짧은 벽 쪽 맞은편 구석 / H2 · D4 맞은편 변 가운데',
            start: 0,
            steps: [
              '[무거운 씨앗] 넷에게 둘이 나눠 맞는 표시(예시 딜러): 정한 짝끼리 네 곳에 모임.',
              '[무거운 씨앗] 둘씩 나눠 맞음: 맞은 자리에 씨앗 넷이 남음.',
              '[가시 울타리] 씨앗마다 여덟 갈래 직선: 직선 사이 빈칸으로.'
            ],
            seq: [
              { s: '짝끼리', cast: '무거운 씨앗', by: AB, mv: KS, face: 270, mk: DP, mkc: ORA },
              { s: '둘씩', cast: '무거운 씨앗', by: AB, face: 270, mk: DP, mkc: ORA },
              { s: '직선 사이로', cast: '가시 울타리', by: AB, mv: KF, face: 270, mk: [] }
            ],
            roles: [['보스 왼쪽 구석', ''], ['긴 변 가운데', ''], ['짧은 벽 쪽 구석', ''], ['맞은편 변', ''], ['T1 과', ''], ['T2 와', ''], ['H1 과', ''], ['H2 와', '']],
            sw: { 0: 'D3 이 맡은 벽에 따라 H1 이 맞춰 줌.' },
            kp: ['T1D1 · T2D2 · H1D3 · H2D4'] },

          { h: '짧은 벽 휘두르기 → 노려보기 4 : 4 → 비열한 강타', en: 'Brutish Swing (North) → Glower Power → Powerslam', cast: '비열한 휘두르기',
            d: [...D2('E'), TE(AB, '벽', W2.E, W2.N, 1, 1, RED), CLUB(O2.N, K, 1, 'warn'), CLUB(O2.N, K, 2), GLOW('N', K, 3), ...SPZ(GN, 24, 3), BQ([0, -100], [0, 100], 100, 5, 'shade', 5, { c: '#ff9a50', fall: 0 })],
            cap: '마지막 휘두르기는 짧은 북쪽 벽이나 맞은편 긴 벽 → 북쪽이면 보스를 보고 왼쪽 홀수조 · 오른쪽 짝수조, 보스 쪽부터 탱커 → 근접 → 힐러 → 원거리 → 가시 확산 → 비열한 강타(강한 전체 피해 + 바닥이 무너짐) · 그림은 북쪽 · 몽둥이 예시',
            start: 0,
            steps: [
              '[비열한 휘두르기] 보스가 북쪽 짧은 벽으로 선을 이음(예시): 홀수조 서쪽 · 짝수조 동쪽 줄을 만들며 반원 밖으로.',
              '[비열한 휘두르기] 북쪽 벽 둘레 반원이 터짐: 곧바로 앞으로 자리를 잡음.',
              '[비열한 노려보기 + 뇌격] 가운데 직선과 여덟 원: 양옆 네 명씩 세로로 벌려 무사.',
              '[가시 확산] 전체 피해: 다음이 더 크므로 경감을 남겨 둠.',
              '[비열한 강타] 강한 전체 피해와 함께 옥상이 무너짐: 아래 링으로 떨어짐.'
            ],
            seq: [
              { s: '반원 밖으로', cast: '비열한 휘두르기', by: AB, form: { [AB]: '몽둥이' }, mv: { T1: [-44, -56], D1: [-34, -44], H1: [-44, -30], D3: [-34, -10], T2: [40, -64], D2: [32, -48], H2: [44, -28], D4: [34, -10] }, face: 270 },
              { s: '반원', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W2.N, leap: 1 } }, face: 180 },
              { s: '직선 + 원', cast: '뇌격', by: AB, form: { [AB]: '' }, mv: GN, face: 180, mk: R8, mkc: ORA },
              { s: '전체 피해', cast: '가시 확산', by: AB, face: 180, tint: FLASH, mk: [] },
              { s: '무너짐', cast: '비열한 강타', by: AB, bm: { [AB]: { to: [0, -20], leap: 1 } }, mv: CLU([0, 24]), face: 180, tint: FLASH }
            ],
            roles: [['왼쪽 맨 앞', '경감'], ['오른쪽 맨 앞', '경감'], ['왼쪽', '보호막 · 치유'], ['오른쪽', '보호막 · 치유'], ['왼쪽', '경감'], ['오른쪽', '경감'], ['왼쪽 맨 뒤', '경감'], ['오른쪽 맨 뒤', '']],
            sw: { 1: '칼이면 북쪽 벽에 바짝 붙어 도넛을 피한 뒤 재빨리 흩어짐.' },
            kp: ['짧은 벽 = 4 : 4', '강타에 경감'] }
        ] },

      { id: 'ar7s5', name: '불바다 링 · 데스매치', color: RED,
        wake: '다시 한 변 40m 네모 · 둘레는 불바다 · 동서남북에 보스가 매달리는 벽.',
        cards: [
          { h: '비열한 내리치기 ×7 → 쌍격: 빛나는 무기 → 빈손 쪽 돌진', en: 'Brutal Impact → Stoneringer 2 · Brutish Swing · Lashing Lariat', cast: '돌 무기: 쌍격',
            d: [...D3A(), TE(AB, '벽', C0, W3.N, 2, 2, RED), CLUB(O3.N, M, 2, 'warn'), CLUB(O3.N, M, 3), LAR('N', 1, 4, 'warn'), LAR('N', 1, 5)],
            cap: '쌍격 = 몽둥이와 칼을 함께 → 벽으로 옮길 때 빛나는 무기로 첫 휘두르기 + 시전 없는 가시 확산 → 방금 쓴 무기를 들었던 빈손 쪽으로 바닥 40m 가운데 27m 를 훑으며 돌진(덩굴 후려갈기기) → 남은 무기를 든 손 쪽이 안전 · 그림은 북쪽 벽 · 오른손 몽둥이 예시',
            start: HOME,
            steps: [
              '[비열한 내리치기] 링에 내려서자마자 전체 피해 일곱 번: 경감과 치유를 이어 감.',
              '[돌 무기: 쌍격] 북쪽 벽으로 선 + 오른손 몽둥이가 빛남(예시): 벽에서 멀리, 왼쪽 홀수조 · 오른쪽 짝수조.',
              '[비열한 휘두르기 + 가시 확산] 반원이 터지고 곧바로 전체 피해: 반원 밖에서 무사.',
              '[덩굴 후려갈기기] 빈손이 된 오른손 쪽(서쪽)이 위험: 남은 칼 쪽인 동쪽 숫자징 줄로.',
              '[덩굴 후려갈기기] 서쪽 27m 를 훑으며 남쪽 벽까지 돌진: 동쪽 띠에서 무사.'
            ],
            seq: [
              { s: '일곱 번', cast: '비열한 내리치기', by: AB, mv: HOME, tg: TGT(AB), face: 'T1', tint: FLASH, mk: [], hits: { n: 7 } },
              { s: '빛나는 몽둥이', cast: '돌 무기: 쌍격', by: AB, form: { [AB]: '쌍격몽' }, mv: N3C, face: 0 },
              { s: '반원 + 전체 피해', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W3.N, leap: 1 } }, face: 180, tint: FLASH },
              { s: '빈손 반대쪽', cast: '덩굴 후려갈기기', by: AB, form: { [AB]: '팔오른' }, mv: LRE, face: 180 },
              { s: '돌진', cast: '덩굴 후려갈기기', by: AB, bm: { [AB]: { to: W3.S } }, face: 180 }
            ],
            roles: [['왼쪽', '경감'], ['오른쪽', '경감'], ['왼쪽', '광역 치유'], ['오른쪽', '광역 치유'], ['왼쪽', ''], ['오른쪽', ''], ['왼쪽', ''], ['오른쪽', '']],
            sw: { 3: '보스가 벽을 보고 시전할 때 외우면 쉬움: 빛나던 무기 쪽이 그대로 위험.' },
            kp: ['쓴 무기 쪽이 위험', '남은 무기 쪽으로'] },

          { h: '두 번째 휘두르기 → 노려보기 → 비열한 강하(T2 무적)', en: 'Brutish Swing → Glower Power → Slaminator', cast: '비열한 휘두르기',
            d: [...D3A({ xy: W3.S, md: '날붙이' }), TE(AB, '벽', W3.S, W3.E, 1, 1, RED), BLADE(O3.E, M, 1, 'warn'), BLADE(O3.E, M, 2), GLOW('E', M, 3), ...SPZ(ROT(GLN, 1), 30, 3), ZC(C0, 40, 4, 'buf', 5, { c: ORA })],
            cap: '돌진한 벽의 왼쪽이나 오른쪽 벽으로 한 번 더 선 → 남은 무기로 휘두르기 → 정면 직선 + 뇌격 → 링 가운데 반지름 8m 큰 탑(비열한 강하) → 첫 탑은 T2 가 무적으로 혼자 받음 · 그림은 동쪽 벽 · 칼 예시',
            start: 0,
            steps: [
              '[비열한 휘두르기] 동쪽 벽으로 선 + 남은 무기는 칼(예시): 보스를 보고 왼쪽(북) 홀수조 · 오른쪽(남) 짝수조로 벽에 바짝.',
              '[비열한 휘두르기] 벽에서 7m 안만 남기고 모두 터짐: 벽 앞에서 무사.',
              '[비열한 노려보기 + 뇌격] 가운데 직선과 여덟 원: 양옆 네 명씩 흩어짐.',
              '[비열한 강하] 가운데에 큰 탑: T2 만 탑 안, 나머지는 밖으로.',
              '[비열한 강하] 보스가 내려찍음: T2 가 무적으로 혼자 받음 · 아무도 없으면 대폭발로 전멸.'
            ],
            seq: [
              { s: '벽에 바짝', cast: '비열한 휘두르기', by: AB, form: { [AB]: '날붙이' }, mv: ROT(N3B, 1), face: 0 },
              { s: '도넛', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W3.E, leap: 1 } }, face: 270 },
              { s: '직선 + 원', cast: '뇌격', by: AB, form: { [AB]: '' }, mv: ROT(GLN, 1), face: 270, mk: R8, mkc: ORA },
              { s: 'T2 만 탑', cast: '비열한 강하', by: AB, mv: SOLO('T2', [0, 20]), face: 270, mk: ['T2'], mkc: TBC },
              { s: '내려찍기', cast: '비열한 강하', by: AB, bm: { [AB]: { to: C0, leap: 1 } }, face: 270, mk: ['T2'], mkc: TBC }
            ],
            roles: [['왼쪽 앞', ''], ['첫 탑', '무적'], ['왼쪽', '광역 치유'], ['오른쪽', '광역 치유'], ['왼쪽', ''], ['오른쪽', ''], ['왼쪽 뒤', ''], ['오른쪽 뒤', '']],
            sw: { 0: '남은 무기가 몽둥이면 그 벽에서 10m 넘게 떨어졌다가 흩어짐.' },
            kp: ['첫 탑 T2 · 둘째 탑 T1'] },

          { h: '가시 데스매치: 벽면 + 포자 주머니', en: 'Debris Deathmatch + Spore Sac', cast: '가시 데스매치: 벽면',
            d: [...D3A(), ...DMT(1, 4), ...SPORE(2, 'warn'), ...SACS(3, 4), ...VINE(3, 3), ...POLL(3, 'warn'), ...POLL(4)],
            cap: '동서남북 벽이 저마다 가장 가까운 사람과 이어지고 곧 가시로 굳음 → D3 북 · H1 서 · H2 동 · D4 남 → 가시가 굳은 뒤에는 자기 벽 가까이 → 1페이즈와 같은 포자 주머니 · 꽃가루를 그대로 피함 → 바깥 넷은 모서리 빈칸, 탱커 · 근접은 안쪽 빈칸 · 꽃가루 방향은 예시',
            start: HOME,
            steps: [
              '[가시 데스매치: 벽면] 네 벽에서 선이 나옴: D3 북 · H1 서 · H2 동 · D4 남쪽으로 한 걸음 나가 받음.',
              '[포자 주머니] 네 곳에 원 예고 + 선이 가시로 굳음: 보호막을 받고 저마다 벽 쪽으로.',
              '[꽃가루] 싹이 뻗음: 바깥 넷은 가까운 모서리 빈칸(예시 북동 · 남서), 탱커 · 근접은 안쪽 빈칸.',
              '[꽃가루] 여덟 원이 함께 터짐: 벽에서 멀어지지 않고 버팀.'
            ],
            seq: [
              { s: '선 받기', cast: '가시 데스매치: 벽면', by: AB, form: { [AB]: '' }, mv: { D3: [0, -52], H1: [-52, 0], H2: [52, 0], D4: [0, 52], T1: [-6, -26], T2: [6, 26], D1: [-24, 12], D2: [24, 12] }, tg: TGT(AB), face: 'T1', mk: ['D3', 'D4', 'H1', 'H2'], mkc: GRN },
              { s: '벽 쪽으로', cast: '포자 주머니', by: AB, mv: { D3: [22, -80], H2: [78, 24], D4: [-22, 80], H1: [-78, -24] }, face: 'T1', mk: ['D3', 'D4', 'H1', 'H2'], mkc: GRN },
              { s: '빈칸으로', cast: '꽃가루', by: AB, mv: { D3: [78, -88], H2: [88, -78], D4: [-78, 88], H1: [-88, 78], T1: [-33, -27], D1: [-23, -31], T2: [33, 27], D2: [23, 31] }, face: 'T1' },
              { s: '꽃가루', cast: '꽃가루', by: AB, face: 'T1' }
            ],
            roles: [['안쪽 빈칸', ''], ['안쪽 빈칸', ''], ['서쪽 벽', '보호막'], ['동쪽 벽', '보호막'], ['안쪽 빈칸', ''], ['안쪽 빈칸', ''], ['북쪽 벽', '생존기'], ['남쪽 벽', '생존기']],
            sw: { 2: '바깥 넷이 안쪽 빈칸으로 들어가면 가시가 길어져 크게 아픔.' },
            kp: ['D3 북 · H1 서 · H2 동 · D4 남'] },

          { h: '무거운 씨앗 → 가시 울타리 → 석화의 파동', en: 'Killer Seeds → Tendrils of Terror → Quarry Swamp', cast: '무거운 씨앗',
            d: [...D3A(), ...DMT(1, 4), ...BUD(SC4, 1), ...WC.map(p => ZC(p, 30, 1, 'buf', 1, { c: ORA })), ...FEN(WC, M, 2), CN(C0, 48, 116, 3, 'warn', 3, { c: '#9aa0a8' }), CN(C0, 228, 116, 3, 'warn', 3, { c: '#9aa0a8' }), CN(C0, 48, 116, 4, 'bad', 4, { c: '#9aa0a8' }), CN(C0, 228, 116, 4, 'bad', 4, { c: '#9aa0a8' })],
            cap: '둘이 나눠 맞는 원 → 바깥 넷은 제 벽 한가운데 그대로, 짝이 찾아감: T1 · D3 북 / H1 · D1 서 / H2 · D2 동 / T2 · D4 남 → 여덟 갈래 직선을 안쪽에서 피함 → T1 이 북 · 서쪽 새싹을 북서쪽, T2 가 동 · 남쪽 새싹을 남동쪽으로 → 홀수조 북서 · 짝수조 남동에서 살아 있는 새싹 뒤에 숨음',
            start: 0,
            steps: [
              '[무거운 씨앗] 짝끼리 네 벽 한가운데로: T1 · D3 북, H1 · D1 서, H2 · D2 동, T2 · D4 남에서 둘씩 나눠 맞음.',
              '[가시 울타리] 벽 가운데마다 여덟 갈래 직선: 보스 둘레 여덟 빈칸으로 한 명씩.',
              '[석화의 파동] T1 은 새싹 둘을 북서쪽, T2 는 둘을 남동쪽으로 끌고: 홀수조 북서 · 짝수조 남동으로 숨음.',
              '[석화의 파동] 보이는 사람은 모두 돌이 됨: 새싹 뒤에서 무사 → 대폭풍이 오기 전에 새싹을 모두 정리.'
            ],
            seq: [
              { s: '둘씩', cast: '무거운 씨앗', by: AB, mv: WCP, face: 'T1', mk: DP, mkc: ORA },
              { s: '직선 사이로', cast: '가시 울타리', by: AB, mv: WCF, face: 'T1', mk: [] },
              { s: '뒤로 숨기', cast: '석화의 파동', by: AB, mv: HD8, bm: { [BD]: { to: [-28, -48] }, [NM(BD, 3)]: { to: [-46, -39] }, [NM(BD, 1)]: { to: [46, 39] }, [NM(BD, 2)]: { to: [28, 48] } }, face: 0 },
              { s: '석화', cast: '석화의 파동', by: AB, face: 0, tint: { c: '#b8bcc2', a: 0.2 } }
            ],
            roles: [['북 → 북서', '북 · 서 새싹 도발'], ['남 → 남동', '동 · 남 새싹 도발'], ['서 → 북서', ''], ['동 → 남동', ''], ['서 → 북서', ''], ['동 → 남동', ''], ['북 → 북서', ''], ['남 → 남동', '']],
            sw: { 2: '새싹을 일찍 쓰러뜨리면 숨을 곳이 없어지므로 석화가 끝날 때까지 살려 둠.' },
            kp: ['홀수 북서 · 짝수 남동', '석화 뒤에 새싹 처치'] }
        ] },

      { id: 'ar7s6', name: '씨앗 총정리 · 격노', color: TBC,
        wake: '앞에서 배운 씨앗과 쌍격이 한꺼번에 오는 마지막 구간.',
        cards: [
          { h: '씨앗 뿌리기 2 ①: 탱커 · 근접이 씨앗인 경우', en: 'Sinister Seeds 2 (melee seeds)', cast: '씨앗 뿌리기',
            d: [...D3A(), ...DMT(1, 5), ...PUD(W4P[0], 1, 'warn'), ...PUD(W4P[0], 2), ...PUD(W4P[1], 2, 'bad', { dl: 0.8 }), ...PUD(W4P[2], 3), ...PUD(W4P[3], 3, 'bad', { dl: 0.8 }), ...SPZ(SM, 30, 3), ...FEN(SML, M, 4), ...ROOT(W4P.flat(), 4, 'bad'), ZC([-32, 0], 30, 5, 'buf', 5, { c: ORA })],
            cap: '바깥 넷(힐러 · 원거리)이 추적이면 제 벽을 따라 옆으로 네 번(D3 동 · H2 남 · D4 서 · H1 남) → 탱커 · 근접은 숫자징 위에 씨앗: T1 = 1 · T2 = 2 · D2 = 3 · D1 = 4 → 여덟 갈래와 커진 원을 보스 곁 빈칸에서 피함 → 그대로 서쪽에서 가시 타격 나눠 맞기 → 여덟 방향으로',
            start: 0,
            steps: [
              '[씨앗 뿌리기] 바깥 넷 발밑에 추적(예시): 제 벽을 따라 옆으로, 탱커 · 근접은 숫자징으로 갈 준비.',
              '[추적 1 · 2] 둘이 이어서 터짐: 계속 벽을 따라감(D3 동 · H2 남 · D4 서 · H1 남).',
              '[추적 3 · 4 + 씨앗] 숫자징 위 씨앗 넷이 함께 터짐: T1 = 1 · T2 = 2 · D2 = 3 · D1 = 4.',
              '[가시 울타리 + 가시 성장] 직선과 12m 원이 함께: 모두 보스 곁 좁은 빈칸(예시 서쪽 · 동쪽)으로.',
              '[가시 타격] 바로 이어지는 나눠 맞기: 서쪽으로 모였다가 끝나자마자 여덟 방향으로 흩어짐.'
            ],
            seq: [
              { s: '첫 장판', cast: '씨앗 뿌리기', by: AB, mv: { D3: [2, -92], H2: [92, 2], D4: [-2, 92], H1: [-92, -4], T1: [-24, -26], D1: [-32, -10], T2: [-6, -26], D2: [-32, 2] }, face: 'T1', mk: ['T1', 'T2', 'D1', 'D2'], mkc: ORA },
              { s: '벽을 따라', cast: '씨앗 뿌리기', by: AB, mv: { D3: [30, -92], H2: [92, 30], D4: [-30, 92], H1: [-92, 24], T1: [-40, -36], T2: [38, -36], D1: [-38, 36], D2: [38, 36] }, face: 'T1', mk: ['T1', 'T2', 'D1', 'D2'], mkc: ORA },
              { s: '숫자징에 씨앗', cast: '씨앗 뿌리기', by: AB, mv: S({ D3: [84, -90], H2: [90, 84], D4: [-84, 90], H1: [-90, 78] }, SM), face: 'T1', mk: ['T1', 'T2', 'D1', 'D2'], mkc: ORA },
              { s: '빈칸으로', cast: '가시 울타리', by: AB, mv: WE4, face: 'T1', mk: [] },
              { s: '모여서 맞기', cast: '가시 타격', by: AB, mv: RING([-32, 0]), bm: { [AB]: { to: [-32, 0], leap: 1, dl: 0.5 } }, face: 270, mk: ['H1'], mkc: ORA }
            ],
            roles: [['징 1', ''], ['징 2', ''], ['서쪽 벽 추적', '광역 치유'], ['동쪽 벽 추적', '광역 치유'], ['징 4', ''], ['징 3', ''], ['북쪽 벽 추적', ''], ['남쪽 벽 추적', '']],
            sw: { 3: '좁은 칸이라 한국 파티는 여덟 명 모두 서쪽 한 칸에 겹쳐 서기도 함.' },
            kp: ['징 1 · 2 · 4 · 3 = T1 · T2 · D1 · D2'] },

          { h: '씨앗 뿌리기 2 ②: 힐러 · 원거리가 씨앗인 경우', en: 'Sinister Seeds 2 (ranged seeds)', cast: '씨앗 뿌리기',
            d: [...D3A(), ...DMT(1, 3), ...PUD([S4M[0]], 1, 'warn'), ...PUD([S4M[0]], 2), ...PUD([S4M[1]], 2, 'bad', { dl: 0.8 }), ...PUD([S4M[2]], 3), ...PUD([S4M[3]], 3, 'bad', { dl: 0.8 }), ...SPZ(CR4, 30, 3), ...FEN(CR4L, M, 4), ...ROOT(S4M, 4)],
            cap: '탱커 · 근접이 추적이면 북서쪽에서 시계 방향으로 돌며 네 번 → 힐러 · 원거리는 제 벽 한가운데에 씨앗 → 모두 남서쪽 징 4 뒤로 모여 여덟 갈래와 커진 원을 피함 → 나눠 맞을 힐러가 징 4 위로 올라와 가시 타격 → 여덟 방향으로',
            walkIn: false, start: { T1: [-24, -30], D1: [-34, -26], T2: [-26, -41], D2: [-37, -38], H1: [-80, -20], H2: [80, -20], D3: [-20, -80], D4: [20, 80] },
            steps: [
              '[씨앗 뿌리기] 탱커 · 근접 발밑에 추적(예시): 북쪽을 지나 시계 방향으로 돌고, 바깥 넷은 제 벽 한가운데로.',
              '[추적 1 · 2] 둘이 이어서 터짐: 동쪽을 지나 남쪽으로 계속 돎.',
              '[추적 3 · 4 + 씨앗] 네 벽 한가운데의 씨앗이 함께 터짐: 추적조는 남쪽까지 돌아 나옴.',
              '[가시 울타리 + 가시 성장] 모두 남서쪽 징 4 뒤로: 직선 사이 세모 빈칸에서 무사 → 이어지는 가시 타격은 징 4 위에서.'
            ],
            seq: [
              { s: '첫 장판', cast: '씨앗 뿌리기', by: AB, form: { [AB]: '' }, mv: { T1: [4, -30], D1: [6, -42], T2: [16, -34], D2: [15, -46], H1: [-88, 0], H2: [88, 0], D3: [0, -88], D4: [0, 88] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '돌아가기', cast: '씨앗 뿌리기', by: AB, mv: { T1: [44, -5], D1: [36, 8], T2: [54, -10], D2: [50, 6] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '벽 가운데 씨앗', cast: '씨앗 뿌리기', by: AB, mv: S({ T1: [-14, 30], D1: [-25, 27], T2: [-22, 40], D2: [-34, 37] }, CR4), face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '징 4 뒤로', cast: '가시 울타리', by: AB, mv: SWG, face: 'T1', mk: [] }
            ],
            roles: [['시계 방향 추적', ''], ['시계 방향 추적', ''], ['서쪽 벽 씨앗', ''], ['동쪽 벽 씨앗', ''], ['시계 방향 추적', ''], ['시계 방향 추적', ''], ['북쪽 벽 씨앗', ''], ['남쪽 벽 씨앗', '']],
            sw: { 3: 'H2 는 동쪽에서 건너오므로 추적 장판이 놓인 자리를 돌아서 감.' },
            kp: ['징 4 뒤로 모이기'] },

          { h: '쌍격 + 씨앗 내뿜기: 숫자징에 넷 → 후려갈기기', en: 'Stoneringer 2 + Strange Seeds → Lashing Lariat', cast: '돌 무기: 쌍격',
            d: [...D3A(), ...SPZ({ T1: SM.T1, T2: SM.T2, H2: SM.D2, H1: SM.D1 }, 30, 2), TE(AB, '벽', C0, W3.N, 2, 2, RED), ...FEN(SML, M, 3), CLUB(O3.N, M, 3), LAR('N', 1, 4, 'warn'), LAR('N', 1, 5)],
            cap: '쌍격 전에 숫자징마다 둘씩 대기: 1 = T1 · D3 / 2 = T2 · D4 / 3 = H2 · D2 / 4 = H1 · D1 → 탱커 · 힐러 넷 또는 딜러 넷이 먼저 반지름 6m 씨앗(예시 탱커 · 힐러) → 여덟 갈래 + 빛나는 무기 휘두르기를 함께 피함 → 빈손 쪽 돌진',
            start: 0,
            steps: [
              '[자리 잡기] 숫자징마다 둘씩: 1 = T1 · D3, 2 = T2 · D4, 3 = H2 · D2, 4 = H1 · D1.',
              '[씨앗 내뿜기 1] 탱커 · 힐러에게 원(예시): 징 위에 씨앗을 놓고 딜러는 보스 곁으로 · 북쪽 벽으로 선.',
              '[가시 울타리 + 비열한 휘두르기] 여덟 갈래와 몽둥이 반원이 함께(예시): 가운데 빈칸에서 버티고 바로 전체 피해(가시 확산).',
              '[덩굴 후려갈기기] 몽둥이를 들었던 오른손 쪽(서쪽)이 위험: 동쪽 징 2 · 3 줄로.',
              '[덩굴 후려갈기기] 서쪽을 훑고 남쪽 벽까지 돌진: 이번엔 딜러가 씨앗 차례이므로 갈 징을 미리 봄.'
            ],
            seq: [
              { s: '징마다 둘', cast: '돌 무기: 쌍격', by: AB, form: { [AB]: '쌍격' }, mv: { T1: [-40, -48], D3: [-48, -40], T2: [40, -48], D4: [48, -40], H2: [48, 40], D2: [40, 48], H1: [-48, 40], D1: [-40, 48] }, face: 'T1' },
              { s: '첫 씨앗', cast: '씨앗 내뿜기', by: AB, form: { [AB]: '쌍격몽' }, mv: { T1: SM.T1, T2: SM.T2, H2: SM.D2, H1: SM.D1, D3: [0, -28], D4: [28, 0], D2: [0, 28], D1: [-28, 0] }, face: 0, mk: TH, mkc: ORA },
              { s: '직선 + 반원', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W3.N, leap: 1 } }, mv: WE4, face: 180, tint: FLASH, mk: [] },
              { s: '빈손 반대쪽', cast: '덩굴 후려갈기기', by: AB, form: { [AB]: '팔오른' }, mv: LRE, face: 180 },
              { s: '돌진', cast: '덩굴 후려갈기기', by: AB, bm: { [AB]: { to: W3.S } }, face: 180 }
            ],
            roles: [['징 1', ''], ['징 2', ''], ['징 4', '광역 치유'], ['징 3', '광역 치유'], ['징 4', ''], ['징 3', ''], ['징 1', ''], ['징 2', '']],
            sw: { 2: '빛나는 무기가 칼이면 벽 바로 앞, 직선이 비는 칸까지 붙음.' },
            kp: ['징마다 둘 · 빛나는 무기'] },

          { h: '씨앗 내뿜기 2 → 휘두르기 → 비열한 강하(T1 무적)', en: 'Strange Seeds → Brutish Swing → Slaminator', cast: '씨앗 내뿜기',
            d: [...D3A({ xy: W3.S, md: '날붙이' }), ...SPZ({ D1: [44, 44], D2: [-44, 44], D3: [44, -44], D4: [-44, -44] }, 30, 1), TE(AB, '벽', W3.S, W3.E, 1, 1, RED), ...FEN(SML, M, 2), BLADE(O3.E, M, 2), ZC(C0, 40, 3, 'buf', 4, { c: ORA })],
            cap: '보스가 돌진해 간 벽을 12시로 봄 → 앞 왼쪽 T1 / D1 · 앞 오른쪽 T2 / D2 · 뒤 왼쪽 H1 / D3 · 뒤 오른쪽 H2 / D4 징에 씨앗 → 여덟 갈래 + 남은 무기 휘두르기를 함께 피함 → 둘째 큰 탑은 T1 이 무적 · 그림은 남쪽 벽 → 동쪽 벽 · 칼 예시',
            start: 0,
            steps: [
              '[씨앗 내뿜기 2] 돌진한 남쪽 벽을 12시로: D1 앞 왼쪽 · D2 앞 오른쪽 · D3 뒤 왼쪽 · D4 뒤 오른쪽 징에 씨앗(예시).',
              '[가시 울타리 + 비열한 휘두르기] 동쪽 벽에서 칼 + 여덟 갈래: 벽 바로 앞, 직선이 비는 칸에 붙음.',
              '[비열한 강하] 가운데에 둘째 큰 탑: T1 만 탑 안, 나머지는 밖으로.',
              '[비열한 강하] 보스가 내려찍음: T1 이 무적으로 혼자 받음.'
            ],
            seq: [
              { s: '둘째 씨앗', cast: '씨앗 내뿜기', by: AB, form: { [AB]: '날붙이' }, mv: { D1: [44, 44], D2: [-44, 44], D3: [44, -44], D4: [-44, -44], T1: [82, -4], T2: [92, 8], H1: [92, -16], H2: [80, 10] }, face: 0, mk: DP, mkc: ORA },
              { s: '벽 앞 빈칸', cast: '비열한 휘두르기', by: AB, bm: { [AB]: { to: W3.E, leap: 1 } }, mv: E3F, face: 270, mk: [] },
              { s: 'T1 만 탑', cast: '비열한 강하', by: AB, form: { [AB]: '' }, mv: SOLO('T1', [0, -20]), face: 270, mk: ['T1'], mkc: TBC },
              { s: '내려찍기', cast: '비열한 강하', by: AB, bm: { [AB]: { to: C0, leap: 1 } }, face: 270, mk: ['T1'], mkc: TBC }
            ],
            roles: [['앞 왼쪽 → 둘째 탑', '무적'], ['앞 오른쪽', ''], ['뒤 왼쪽', '광역 치유'], ['뒤 오른쪽', '광역 치유'], ['앞 왼쪽', ''], ['앞 오른쪽', ''], ['뒤 왼쪽', ''], ['뒤 오른쪽', '']],
            sw: { 0: '여기서 「왼쪽 · 오른쪽」은 링 가운데에서 보스를 본 방향.' },
            kp: ['돌진한 벽 = 12시', '둘째 탑 T1'] },

          { h: '마지막: 돌 무기 + 타격 → 내리치기 ×8 → 격노', en: 'Brutal Impact → Special Bombarian Special', cast: '궁극의 봄버리안 스페셜',
            d: [...D3A(), ZC(C0, 60, 1), ON('T1', [0, -20], 30, 2, 'bad', 2, { ok: ['T1'], c: TBC })],
            cap: '마지막 돌 무기 + 근거리 / 원거리 타격 → 비열한 내리치기 여덟 번(마지막 한 번이 가장 아픔) → 궁극의 봄버리안 스페셜 = 약 11분 10초에 오는 전멸기 → 시전이 끝나기 전에 쓰러뜨림',
            start: HOME,
            steps: [
              '[비열한 휘두르기] 처음과 같은 돌 무기(예시 몽둥이): 모두 12m 밖에서 피함.',
              '[근거리 타격] T1 이 보스 발밑으로 들어가 받음(예시): 나머지는 바깥 그대로.',
              '[비열한 내리치기] 전체 피해 여덟 번: 남은 경감과 치유를 모두 씀.',
              '[궁극의 봄버리안 스페셜] 긴 시전: 끝나면 보스가 북쪽 벽으로 뛰어올라 내려찍으며 전멸 → 그 전에 쓰러뜨림.'
            ],
            seq: [
              { s: '원', cast: '비열한 휘두르기', by: AB, form: { [AB]: '몽둥이' }, mv: S({ T1: [0, -70] }, B_OUT), tg: TGT(AB), face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '근거리', cast: '비열한 타격', by: AB, mv: { T1: [0, -20] }, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '여덟 번', cast: '비열한 내리치기', by: AB, form: { [AB]: '' }, mv: HOME, face: 'T1', tint: FLASH, hits: { n: 8 }, mk: [] },
              { s: '격노 시전', cast: '궁극의 봄버리안 스페셜', by: AB, face: 'T1' }
            ],
            roles: [['타격 받기', '경감'], ['', '경감'], ['', '광역 치유'], ['', '광역 치유'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '']],
            kp: ['여덟 번 뒤 전멸기'] }
        ] }
    ])),
    GL: [
      ['돌 무기', '무엇을 읽어?', '손의 무기 + 근거리 / 원거리 이름.'],
      ['씨앗 뿌리기', '추적과 씨앗은?', '추적 = 외곽 · 씨앗 = 대각 작은 원.'],
      ['가시 울타리', '빈칸은?', '씨앗이 대각이면 보스 양옆 안쪽.'],
      ['새싹 끊기', '누가 어느 것?', 'T1 첫째 · T2 셋째 · D3 넷째.'],
      ['가시 데스매치: 건물', '누가 받아?', 'T1 보스 · D3 짧은 벽 · D4 맞은편 벽.'],
      ['가시 데스매치: 벽면', '누가 받아?', 'D3 북 · H1 서 · H2 동 · D4 남.'],
      ['쌍격', '돌진은 어느 쪽?', '방금 쓴 무기를 들었던 손 쪽이 위험.'],
      ['비열한 강하', '누가 들어가?', '첫 탑 T2 · 둘째 탑 T1 (무적).']
    ],
    EV: [
      ['ar7s0', 10, '비열한 내리치기 ×6', 'aoe', null, 0, 2],
      ['ar7s0', 34, '비열한 타격', 'tb', 'T1', 1, 3],
      ['ar7s1', 61, '씨앗 뿌리기', 'big', null, 1, 4],
      ['ar7s1', 65, '충격 (4 · 4)', 'stack', null, 2, 2],
      ['ar7s1', 71, '가시 성장', 'big', null, 2, 4],
      ['ar7s2', 105, '폭발 ×3', 'aoe', null, 0, 2],
      ['ar7s2', 120, '비열한 타격', 'tb', 'T1', 0, 4],
      ['ar7s2', 127, '가시 타격', 'stack', null, 1, 2],
      ['ar7s2', 148, '네오 봄버리안 스페셜', 'aoe', null, 2, 2],
      ['ar7s3', 189, '노려보기 + 뇌격', 'big', null, 1, 2],
      ['ar7s3', 195, '가시 확산', 'aoe', null, 1, 3],
      ['ar7s3', 222, '비열한 불꽃', 'tb', 'T2', 2, 3],
      ['ar7s3', 252, '노려보기 + 뇌격', 'big', null, 3, 5],
      ['ar7s3', 258, '가시 확산', 'aoe', null, null, 0],
      ['ar7s4', 281, '비열한 불꽃', 'tb', 'T2', 0, 3],
      ['ar7s4', 294, '씨앗 내뿜기 ×4', 'big', null, 1, 1],
      ['ar7s4', 319, '무거운 씨앗', 'stack', null, 2, 2],
      ['ar7s4', 334, '노려보기 + 뇌격', 'big', null, 3, 3],
      ['ar7s4', 340, '가시 확산', 'aoe', null, 3, 4],
      ['ar7s4', 352, '비열한 강타', 'aoe', null, 3, 5],
      ['ar7s5', 381, '비열한 내리치기 ×7', 'aoe', null, 0, 1],
      ['ar7s5', 409, '가시 확산', 'aoe', null, 0, 3],
      ['ar7s5', 426, '노려보기 + 뇌격', 'big', null, 1, 3],
      ['ar7s5', 432, '비열한 강하', 'tb', 'T2', 1, 5],
      ['ar7s5', 441, '비열한 내리치기 ×8', 'aoe', null, null, 0],
      ['ar7s5', 465, '비열한 타격', 'tb', 'T1', null, 0],
      ['ar7s5', 496, '무거운 씨앗', 'stack', null, 3, 1],
      ['ar7s6', 532, '씨앗 뿌리기 2', 'big', null, 0, 3],
      ['ar7s6', 542, '가시 타격', 'stack', null, 0, 5],
      ['ar7s6', 550, '비열한 내리치기 ×8', 'aoe', null, null, 0],
      ['ar7s6', 586, '씨앗 내뿜기', 'big', null, 2, 2],
      ['ar7s6', 591, '휘두르기 + 가시 확산', 'aoe', null, 2, 3],
      ['ar7s6', 600, '씨앗 내뿜기 2', 'big', null, 3, 1],
      ['ar7s6', 611, '비열한 강하', 'tb', 'T1', 3, 4],
      ['ar7s6', 628, '비열한 타격', 'tb', 'T1', 4, 2],
      ['ar7s6', 637, '비열한 내리치기 ×8', 'aoe', null, 4, 3]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '크루저급(영웅) 3 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1024 아르카디아 선수권: 크루저급(영웅) 3 · 브루트 어보미네이터(BNpcName 13756) · 새싹 어보미네이터(13755) · 비열한 내리치기(A55B · A55C) · 돌 무기(A55D · A57F · A55E · A580) · 쌍격(A5A0 · A5A1) · 근거리 타격(A55F) · 원거리 타격(A560) · 비열한 휘두르기(A561 12m · A562 9~60m · A592 · A5A3 25m 180도 · A593 · A5A5 22~88m 180도) · 비열한 타격(A565~A568 6m) · 포자 주머니(A56A 8m) · 꽃가루(A56B 8m) · 씨앗 뿌리기(A56E 6m · A571 7m) · 충격(A573 6m) · 가시 울타리(A570 · A59A · A59D 60m 십자 × 4m) · 가시 성장(A572 12m) · 십자 돌풍(A90E 너비 10m) · 고리 돌풍(A90D 5~60m) · 대폭풍(A56C) · 석화의 파동(A575) · 폭발(A576) · 가시 타격(A579 6m) · 가시 쇄도(A57A 6m) · 가시 폭풍(A57B 30도) · 네오 봄버리안 스페셜(A57C) · 비열한 노려보기(A94C · A95E 65m × 14m) · 뇌격(A586 6m) · 가시 확산(A587 · A639) · 가시 데스매치(A588 · 건물 A596 · 벽면 A5B0) · 비열한 불꽃(A894) · 포자구름(A58B 8m) · 씨앗 내뿜기(A598 6m) · 무거운 씨앗(A59B 6m) · 비열한 강타(A59E) · 덩굴 후려갈기기(A5A8 · A5AA 70m × 32m) · 비열한 강하(A5AE 8m) · 대폭발(A5AF) · 궁극의 봄버리안 스페셜(A5B1~A5B3) · 가시 데스매치 1~4(Status 4466~4469) · 석화의 저주(437) · 받는 마법 피해량 증가(2941).'
      + ' 자료: 공개 타임라인(cactbot r7s: 순서 · 시각 · 어느 손이 위험한지) · 공개 모듈(BossmodReborn M07S: 크기 · 바닥 · 벽 · 비열한 불꽃이 약해지는 거리 24m) · 한국 공략 시트 둘(자리 그림 · 처리 · 끊는 순서 · 큰 탑 순서) · 영문 위키(기본 정보).'
      + ' 자료끼리 다른 것: 가시 데스매치: 건물에서 짧은 벽을 맡는 사람(시트 하나는 D3, 다른 하나는 힐러) → D3 쪽 · 3페이즈 석화의 파동 때 새싹(시트 하나는 살려 두라고 함, 다른 하나는 특별한 말이 없음) → 살려 두는 쪽 · 근거리 / 원거리 타격(혼자 무적 또는 둘이 나눔) → 혼자 받는 쪽.'
      + ' 확인 못 함: 폭발 셋의 정확한 중심 · 포자구름 세 무리의 정확한 자리 · 가시 데스매치 단계가 오르는 정확한 거리 · 새싹 넷 가운데 어느 것이 십자 / 고리인지는 무작위 · 어느 손에 어느 무기인지 · 벽 방향 · 씨앗 대상 순서는 모두 예시 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 그림에서 줄인 것: 네오 봄버리안 스페셜 넉백 거리(실제 58m) · 2페이즈 바닥은 1m 를 조금 작게 그림 · 여러 명이 한 점에 겹쳐 서는 자리는 이름이 보이게 벌려 세움 · 가시 울타리에 함께 뜨는 반지름 10m 원 표시는 피해가 없어 그리지 않음.'
      + ' 엔진 바람: 바닥 두 개를 한 장면에 이어 그리기 · 벽에 매달린 자세 높이 · 늘어날수록 색이 바뀌는 가시 사슬.'
  });
})();
