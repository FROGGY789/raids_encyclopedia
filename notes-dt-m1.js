/* notes-dt-m1.js — 아르카디아 선수권: 라이트헤비급 1 + 라이트헤비급(영웅) 1 (블랙 캣)
 * 열쇠 arl1 · arls1 · 페이즈 ar1n0~ar1n3 · ar1s0~ar1s4 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 985 · 986 · BNpcName 12686 블랙 캣 · 13071 카피 캣 · 13072 그림자 영혼
 *       · Action 9309~9340 · 934A · 9436~949F · 94A5 · 94A6 · 9952~9954 · 9964 · 9966 · 9ABB~9ABD · 9AD2 · 9AD3 · 9B16~9B1D · 9B83 · 9B84 · 9B8E 한글 이름 · 범위 · Status 3931)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r1n · r1s) · 공개 모듈(BossmodReborn M01S 크기 · 순서) · 한국 공략 시트(시각 · 자리) · 일본 공략 글(처리 순서)
 * 지형: 40m 네모 바닥(10m 칸 네 줄 × 네 줄 · 벽 없음) → 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴은 clip:1 로 가장자리에서 자름 · 어두운 칸 = 부서진 칸 · 갈색 칸 = 금 간 칸 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const BK = '블랙 캣', BKC = '#c8508a', CP = '카피 캣', CPC = '#7a6ad8', SH = '그림자 영혼', SHC = '#e07ab0';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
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
  const SHIFT = (m, o) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [r1(v[0] + o[0]), r1(v[1] + o[1])]]));
  // 장판을 쏘는 물체는 그 장판이 터지는 장면까지 남김(장판은 시전자에서)
  const LAST = v => Array.isArray(v && v[0]) ? v[v.length - 1] : v;
  const HOLD = c => { const n = c.steps.length; c.d.forEach(o => { if (!o || !o.b || !o.gq || o.gq === o.sq) return;
    const p = c.seq.slice(0, o.gq).reduce((a, s) => { const v = s.bm && s.bm[o.b]; const q = v && LAST(v.to || v); return Array.isArray(q) ? q : a; }, o.xy); if (!Array.isArray(p)) return;
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; const q = LAST(z.a || z.xy); return !!q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 14; });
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
      d.forEach(o => { if (!o || !o.z || o.clip || o.k === 'shade' || o.rot || o.path || o.aim || o.chase) return;
        const s = o.sq == null ? 1 : +o.sq, who = o.on && AT[s] && AT[s][o.on]; if (o.on && !(who && (o.z === 'c' || o.z === 'donut'))) return;
        if (o.on) for (let k = s; k <= Math.min(AT.length - 1, o.gq == null ? 99 : o.gq); k++) if (dist(AT[k][o.on], who) > 1) return; // 도중에 자리가 바뀌면 자르지 않음
        const p = who || end(o); if (o.z === 'c' && !(p && out(p) + o.r > 3)) return; if (who) { o.xy = who; delete o.at; } o.clip = 1; }); }));
    return PH; };
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { HOLD(c); const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };

  /* ---- 바닥 · 보스 · 징 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 4 };
  const MKS = [{ m: 'A', xy: [0, -88] }, { m: 'B', xy: [88, 0] }, { m: 'C', xy: [0, 88] }, { m: 'D', xy: [-88, 0] }, { m: '1', xy: [-50, -50] }, { m: '2', xy: [50, -50] }, { m: '3', xy: [50, 50] }, { m: '4', xy: [-50, 50] }];
  const D0 = (o = {}) => [SQ, Object.assign({ b: BK, xy: C0, r: 11, c: BKC }, o), ...MKS];
  // 칸: 가운데 좌표 ±25 · ±75
  const TL = ([x, y], sq, k = 'bad', gq, o) => BQ([x, y - 25], [x, y + 25], 50, sq, k, gq, o);
  // 때(sq)가 0 이면 처음부터 있는 바닥(env) · gq 를 주면 그 장면에서 사라짐
  const PRE = (sq, gq) => sq ? {} : gq ? { env: 1, gq } : { env: 1 };
  const HOLE = (L, sq, gq) => L.map(p => BQ([p[0], p[1] - 24.6], [p[0], p[1] + 24.6], 49.2, sq, 'shade', gq || 99, Object.assign({ c: '#10141c', fall: 0 }, PRE(sq, gq))));
  const CRK = (L, sq, gq) => L.map(p => BQ([p[0], p[1] - 22], [p[0], p[1] + 22], 44, sq, 'shade', gq || 99, Object.assign({ c: '#a8602c', fall: 0 }, PRE(sq, gq))));
  // 장면 수를 넘는 gq 는 지움(끝까지 남음) · 첫 장면부터 있는 바닥 상태는 처음부터 보이게
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };
  const GRID = [-75, -25, 25, 75].flatMap(x => [-75, -25, 25, 75].map(y => [x, y]));

  /* ---- 공통 자리 ---- */
  // 여덟 방향: 십자 = 탱커 · 힐러, 대각 = 딜러 / 2인 짝 = T1·D3 · H1·D1 · T2·D2 · H2·D4 / 넷씩 = T1 H1 D1 D3 · T2 H2 D2 D4
  const GA = ['T1', 'H1', 'D1', 'D3'], GB = ['T2', 'H2', 'D2', 'D4'];
  const CRS = d => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d) });
  const DIA = d => ({ D4: P(45, d), D2: P(135, d), D1: P(225, d), D3: P(315, d) });
  const CLK = d => S(CRS(d), DIA(d));
  const QUAD = (at, off = 0) => { // 한 방향에 짝끼리(앞 = 탱·힐 · 뒤 = 딜)
    const a = { N: 0, E: 90, S: 180, W: 270 }, [n, f] = at; return { T1: P(off + a.N, n), D3: P(off + a.N, f), H2: P(off + a.E, n), D4: P(off + a.E, f), T2: P(off + a.S, n), D2: P(off + a.S, f), H1: P(off + a.W, n), D1: P(off + a.W, f) }; };
  const DIAP = (n, f) => ({ T1: P(315, n), D3: P(315, f), H2: P(45, n), D4: P(45, f), T2: P(135, n), D2: P(135, f), H1: P(225, n), D1: P(225, f) });
  const HOME = { T1: [0, -28], T2: [22, -30], D1: [-24, 18], D2: [24, 18], H1: [-34, 46], H2: [34, 46], D3: [-12, 54], D4: [12, 54] };
  const STK = { H1: [0, 20], T1: [-15, 13], T2: [15, 13], D1: [-24, 25], D2: [24, 25], H2: [12, 33], D3: [-12, 33], D4: [0, 42] };
  const STKZ = [0, 26];
  // 가운데 줄 서쪽 · 동쪽에 모이기(ox = 줄 위치)
  const WSP = { T1: [-16, -28], T2: [-32, -26], D1: [-18, -4], D2: [-34, -2], H1: [-28, 20], H2: [-18, 42], D3: [-44, 16], D4: [-40, 40] };
  const WST = (ox = 0, oy = 0) => SHIFT(WSP, [ox, oy]);
  const EST = (ox = 0, oy = 0) => SHIFT(Object.fromEntries(Object.entries(WSP).map(([k, v]) => [k, [-v[0], v[1]]])), [ox, oy]);
  const HALF = (xy, dir, sq, k, gq, o) => CN(xy, dir, 180, sq, k, gq, o);
  const X4 = (xy, off, sq, k, gq, o) => [0, 90, 180, 270].map(a => CN(xy, off + a, 45, sq, k, gq, o));
  // 칸 하나에 모이기
  const IN8 = [[-14, -14], [0, -14], [14, -14], [-14, 1], [14, 1], [-14, 16], [0, 16], [14, 16]];
  const CELL = (c, list = R8) => GO(list, IN8.map(p => [c[0] + p[0], c[1] + p[1]]));
  const ALLSP = { D3: [-72, -72], T1: [0, -72], D4: [72, -72], H1: [-72, 0], H2: [72, 0], D1: [-72, 72], T2: [0, 72], D2: [72, 72] };
  const SPZ = (pos, r, sq, k, c) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  // 고양이 우다다: 발자국 길(폭 6m) + 도착 원(11m) · 첫 원 옆에서 기다렸다가 그 자리로
  const RUN = (pts, sq, k, gq, from = 0, to = 99, step = 0.16) => pts.slice(1).flatMap((p, i) => i < from || i >= to ? [] : [BQ(pts[i], p, 30, sq, k, gq, { dl: Math.min(0.8, (i - from) * step) }), ZC(p, 55, sq, k, gq, { clip: 1, dl: Math.min(0.85, (i - from) * step + 0.06) })]);
  const MXY = v => [-v[0], -v[1]];
  const WAIT = GO(['T1', 'H1', 'D1', 'D3', 'T2', 'H2', 'D2', 'D4'], [[-78, 4], [-92, 4], [-78, 17], [-92, 17], [-78, 30], [-92, 30], [-78, 43], [-92, 43]]);
  const INTO = GO(['T1', 'H1', 'D1', 'D3', 'T2', 'H2', 'D2', 'D4'], [[-92, -92], [-78, -92], [-92, -78], [-78, -78], [-92, -64], [-78, -64], [-92, -50], [-78, -50]]);
  const FLIP = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, MXY(v)]));

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Light-heavyweight M1 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M1_(Savage)', '기술 설명 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · AAC Light-heavyweight M1', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M1', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r1s' : 'r1n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r1s' : 'r1n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · M01SBlackCat', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 칸 번호 · 순서'],
    ...(savage ? [['한국 공략 시트 · 라이트헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 7715 글)', 'https://www.inven.co.kr/board/ff14/4338/7715', '한국 파티 자리 · 처리 순서 · 시각'], ['Game8 · ライトヘビー級零式1層', 'https://game8.jp/ff14/630292', '일본 파티 자리 · 처리 순서 맞춰 봄']]
      : [['Game8 · ライトヘビー級1層ノーマル', 'https://game8.jp/ff14/625675', '기술 화면 · 피하는 법']])
  ];

  /* =========================== 일반 =========================== */
  // 생쥐 몰이(예시): 두 칸씩 아홉 번 · 네 칸은 두 번 맞아 부서짐 → 두 칸은 곧 복구
  const NP = [[[-25, 75], [25, -75]], [[-75, 25], [75, -25]], [[-25, 25], [25, -25]], [[-75, -25], [75, 25]], [[-25, 75], [25, -75]], [[-25, -25], [25, 25]], [[-75, -75], [75, 75]], [[-75, -25], [75, 25]], [[-25, -75], [25, 75]]];
  const NFL = (i, j) => NP.slice(i, j).flat();
  const NSEQ = (i, j, sq, k) => NP.slice(i, j).flatMap((pr, n) => pr.map(p => TL(p, sq, k, sq, { dl: r1(n * (0.8 / (j - i))) })));
  const N10 = [[-75, 25], [75, -25], [-25, 25], [25, -25], [-25, -25], [25, 25], [-75, -75], [75, 75], [-25, -75], [25, 75]];
  const NH4 = [[-25, 75], [25, -75], [-75, -25], [75, 25]], NH2 = [[-25, 75], [25, -75]], NEW4 = [[-75, 75], [75, -75], [-75, -25], [75, 25]];
  const PATHA = [C0, [-60, -60], [60, -60], [60, 60], [-60, 60], [0, 8]];
  const PATHB = [[0, -108], [60, 60], [60, -60], [-60, -60], [-60, 60], [0, 38]];
  const PATHC = [...PATHB.slice(0, 5), [0, 80], [0, -60]];
  const JN = [-50, 0], JK = [0, -50];

  H.add({
    key: 'arl1', raid: '아르카디아 선수권: 라이트헤비급 1', en: ['aac light-heavyweight m1', 'm1n', 'r1n'], names: ['아르카디아 선수권: 라이트헤비급 1', '라이트헤비급 1층'], lv: 100,
    BC: { [BK]: BKC, [CP]: CPC },
    ov: { title: '한눈에 보는 라이트헤비급 1', one: '블랙 캣. 빛나는 손을 보고 피하고, 부서지는 칸을 미리 읽는 레이드',
      lines: ['**2연속 손톱** = 빛나는 손 반대쪽 → 가운데를 지나 맞은편', '**생쥐 몰이** = 같은 칸이 두 번 맞으면 부서짐', '**고양이 주먹** = 화살표를 멀쩡한 칸으로', '**고양이 우다다** = 첫 자리가 터진 뒤 그 자리로'],
      wipe: '부서진 칸 · 가장자리로 떨어짐 · 금 간 칸에 착지',
      text: '40m 네모 바닥(네 칸 × 네 칸) · 벽이 없어 밖으로 떨어지면 전투불능. 손톱 기술(절반 · 부채꼴) → 생쥐 몰이로 칸이 부서지고 고양이 주먹 네 번 → 충격파 뒤 바닥 복구 → 고양이 우다다 → 뛰어서 쓰는 도약 손톱 → 분신 카피 캣이 앞의 기술을 겹쳐 씀 → 반복.',
      flow: [['기본', '2연속 · 교차 손톱', '빛나는 쪽이 먼저', BKC], ['바닥', '생쥐 몰이 · 고양이 주먹', '두 번 맞으면 부서짐', ORA], ['돌진', '우다다 · 도약 손톱', '먼저 터진 자리로', PUR], ['분신', '카피 캣', '앞 기술을 겹쳐 씀', CPC]] },
    PH: LINK(FIX([
      { id: 'ar1n0', name: '준비 · 손톱', color: BKC,
        wake: '40m 네모 바닥 · 둘레에 벽이 없어 밖으로 떨어지면 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 피묻은 손톱자국 = 전체 · 꾹꾹이 = 탱커 강한 공격', en: 'Waymarks · Bloody Scratch · Biscuit Maker', cast: '피묻은 손톱자국',
            d: [...D0(), TE(BK, 'T1', C0, HOME.T1, 3, 99, TBC)],
            cap: '40m 네모 바닥(10m 칸이 네 줄 × 네 줄) · 벽 없음 · 추천 징(예시): A~D = 북동남서 · 1~4 = 대각 · 피묻은 손톱자국 = 피할 수 없는 전체 피해 · 꾹꾹이 = 적개심 1위 탱커 한 명 강한 공격',
            start: HOME,
            steps: [
              '[추천 징] 40m 네모 바닥 · A~D = 북동남서 · 1~4 = 대각(예시): 모두 보스 둘레로 모임.',
              '[피묻은 손톱자국] 피할 수 없는 전체 피해: 경감 · 광역 치유.',
              '[기술 전조] 꾹꾹이 시전 · T1에게 표식: T1은 방어 기술을 켬.',
              '[꾹꾹이] T1 혼자 강한 공격을 받음: 힐러는 T1을 바로 회복.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(BK), face: 'T1' },
              { s: '전체', cast: '피묻은 손톱자국', by: BK, face: 'T1', tint: FLASH, mk: [] },
              { s: '표식', face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '탱버', cast: '꾹꾹이', by: BK, face: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['표식 = 방어 기술', ''], ['', ''], ['T1 회복', ''], ['T1 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '물리 피해라 마법 경감 기술은 듣지 않음.' },
            kp: ['가장자리 밖 = 낙사', '꾹꾹이 = T1 혼자'] },

          { h: '2연속 손톱: 빛나는 손 반대쪽 → 가운데를 지나 맞은편', en: 'One-two Paw', cast: '2연속 손톱',
            d: [...D0(), HALF(C0, 90, 1, 'warn'), HALF(C0, 90, 2, 'bad'), HALF(C0, 270, 3, 'warn'), HALF(C0, 270, 4, 'bad')],
            cap: '2연속 손톱 = 먼저 빛난 손 쪽 절반 → 3초 뒤 반대쪽 절반 → 빛나지 않은 쪽 가운데 가까이에 섰다가 첫 절반이 터지면 바로 맞은편으로 · 그림은 오른손이 먼저인 예시',
            start: 0,
            steps: [
              '[기술 전조] 보스 오른손이 빛남 · 동쪽 절반 예고: 반대쪽인 서쪽에 서되 가운데 가까이.',
              '[2연속 손톱] 동쪽 절반이 터짐: 서쪽에서 무사.',
              '[기술 대비] 이번에는 왼손 차례: 가운데를 지나 방금 터진 동쪽으로.',
              '[2연속 손톱] 서쪽 절반이 터짐: 동쪽에서 무사.'
            ],
            seq: [
              { s: '오른손', cast: '2연속 손톱', by: BK, mv: WST(), face: 0, mk: [] },
              { s: '동쪽', cast: '2연속 손톱', by: BK, face: 0 },
              { s: '건너기', mv: EST(), face: 0 },
              { s: '서쪽', cast: '2연속 손톱', by: BK, face: 0 }
            ],
            roles: RL(), sw: { 0: '가운데에서 멀면 3초 안에 건너가기 어려움.' },
            kp: ['빛나는 손 반대쪽 먼저'] },

          { h: '교차 손톱: 부채꼴 네 개 → 45도 돌린 네 개', en: 'Black Cat Crossing', cast: '교차 손톱',
            d: [...D0(), ...X4(C0, 0, 1, 'warn'), ...X4(C0, 0, 2, 'bad'), ...X4(C0, 45, 3, 'warn'), ...X4(C0, 45, 4, 'bad')],
            cap: '교차 손톱 = 45도 부채꼴 네 개가 십자로 → 3초 뒤 대각으로(순서가 반대일 때도 있음) → 바닥에 빛줄기가 먼저 생긴 쪽을 피했다가 터지면 그 자리로',
            start: 0,
            steps: [
              '[기술 전조] 십자 네 방향에 빛줄기 · 부채꼴 예고: 아직 줄이 없는 대각으로 비켜섬.',
              '[교차 손톱] 십자 부채꼴 네 개가 터짐: 대각에서 무사.',
              '[기술 대비] 다음은 대각 차례: 방금 터진 십자 자리로 한 걸음 옮김.',
              '[교차 손톱] 대각 부채꼴 네 개가 터짐: 십자에서 무사.'
            ],
            seq: [
              { s: '십자 줄', cast: '교차 손톱', by: BK, mv: DIAP(25, 42), face: 0, mk: [] },
              { s: '십자', cast: '교차 손톱', by: BK, face: 0 },
              { s: '한 걸음', mv: QUAD([25, 42]), face: 0 },
              { s: '대각', cast: '교차 손톱', by: BK, face: 0 }
            ],
            roles: RL(), sw: { 0: '예고는 가는 빛줄기로 보이지만 실제 장판은 45도로 퍼짐.' },
            kp: ['줄 없는 곳 → 터진 곳'] },

          { h: '묵직한 할퀴기 = 다 같이 맞는 쉐어', en: 'Clawful', cast: '묵직한 할퀴기',
            d: [...D0(), ON('H1', STK.H1, 25, 2, 'buf', 2, { c: GRN })],
            cap: '묵직한 할퀴기 = 무작위 한 명에게 쉐어 표식 → 반지름 5m 안에서 여덟이 나눠 맞음',
            start: 0,
            steps: [
              '[묵직한 할퀴기] H1에게 쉐어 표식(예시): 모두 보스 남쪽 발밑으로 모임.',
              '[묵직한 할퀴기] 반지름 5m 쉐어: 여덟이 함께 나눠 맞고 광역 치유.'
            ],
            seq: [
              { s: '표식', cast: '묵직한 할퀴기', by: BK, mv: STK, face: 'H1', mk: ['H1'], mkc: GRN },
              { s: '쉐어', cast: '묵직한 할퀴기', by: BK, face: 'H1', mk: ['H1'], mkc: GRN }
            ],
            roles: [['경감', ''], ['경감', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['표식 하나 = 모이기'] }
        ] },

      { id: 'ar1n1', name: '생쥐 몰이 · 주먹', color: ORA,
        wake: '칸이 한 번 맞으면 금이 가고, 두 번 맞으면 부서져 떨어짐. 부서진 칸은 충격파 뒤에 모두 복구됨.',
        cards: [
          { h: '생쥐 몰이: 두 칸씩 아홉 번 → 두 번 맞는 칸은 부서짐', en: 'Mouser', cast: '생쥐 몰이',
            d: [...D0(), ...NSEQ(0, 9, 1, 'warn'), ...NSEQ(0, 3, 3, 'bad'), ...NSEQ(3, 6, 5, 'bad'), ...NSEQ(6, 9, 6, 'bad'),
              ...CRK(NH2, 4, 6), ...CRK([[-75, 25], [75, -25], [-25, 25], [25, -25]], 4), ...CRK([[-25, -25], [25, 25]], 6), ...CRK([[-75, -25], [75, 25]], 6, 7), ...CRK([[-75, -75], [75, 75], [-25, -75], [25, 75]], 7), ...HOLE(NH2, 6), ...[[-75, -25], [75, 25]].map(p => TL(p, 7, 'safe'))],
            cap: '생쥐 몰이 = 10m 칸을 두 칸씩 아홉 번 예고한 뒤 같은 순서로 내려찍음 → 한 번 맞은 칸은 금이 가고 두 번 맞은 칸은 부서짐 → 네 칸이 만나는 자리에서 두 번 빛나지 않는 칸을 찾아 둠 · 그림의 순서와 칸은 예시',
            start: 0,
            steps: [
              '[기술 전조] 칸이 둘씩 아홉 번 차례로 빛남(예시): 두 번 빛나지 않는 칸과 늦게 맞는 칸을 봐 둠.',
              '[생쥐 몰이] 늦게 맞는 북서쪽 안 칸(예시)으로 모임: 옆 칸이 먼저 맞기를 기다림.',
              '[생쥐 몰이] 첫 여섯 칸을 차례로 내려찍음: 옆 칸은 이제 금 간 칸.',
              '[기술 대비] 내 칸이 맞을 차례: 이미 한 번 맞은 남쪽 옆 칸으로 옮김.',
              '[생쥐 몰이] 다음 여섯 칸을 내려찍음: 처음 서 있던 칸도 맞음.',
              '[생쥐 몰이] 마지막 여섯 칸: 두 번 맞은 칸은 부서져 구멍이 됨.',
              '[바닥 복구] 부서진 네 칸 가운데 두 칸이 바로 복구됨(예시): 구멍 두 곳을 확인.'
            ],
            seq: [
              { s: '전조', cast: '생쥐 몰이', by: BK, mv: HOME, face: 'T1', mk: [] },
              { s: '첫 자리', mv: CELL([-27, -27]), face: 'T1' },
              { s: '1~3번째', cast: '생쥐 몰이', by: BK, bm: { [BK]: { to: [25, -25], leap: 1 } } },
              { s: '옆 칸으로', mv: CELL([-27, 27]), face: 'T1' },
              { s: '4~6번째', cast: '생쥐 몰이', by: BK, bm: { [BK]: { to: [25, 25], leap: 1 } } },
              { s: '7~9번째', cast: '생쥐 몰이', by: BK, bm: { [BK]: { to: [25, 75], leap: 1 } } },
              { s: '복구', bm: { [BK]: C0 }, face: 'T1' }
            ],
            roles: RL(), sw: { 0: '순서를 다 외울 필요 없음 → 내가 설 칸과 바로 옆 칸 둘만 보면 됨.', 3: '금 간 칸은 밟아도 부서지지 않고, 한 번 더 맞을 때만 부서짐.' },
            kp: ['두 번 맞는 칸 = 구멍'] },

          { h: '고양이 주먹: 쳐올려져 앞으로 한 칸 → 멀쩡한 칸에 착지', en: 'Elevate and Eviscerate · Impact', cast: '고양이 주먹',
            d: [...D0(), ...HOLE(NH2, 0), ...CRK(N10, 0),
              TE(BK, 'D3', C0, [-25, -25], 1, 2, TBC), AW([-25, -25], [-72, -25], 2, 3), TL([-75, -25], 4, 'bad', 4, { ok: ['D3'], c: ORA }), ...CRK([[-75, -25]], 5),
              TE(BK, 'D4', C0, [25, 25], 5, 5, TBC), AW([25, 25], [72, 25], 5, 5), TL([75, 25], 6, 'bad', 6, { ok: ['D4'], c: ORA }), ...CRK([[75, 25]], 7),
              TE(BK, 'D1', C0, [-75, 25], 7, 7, TBC), AW([-75, 25], [-75, 72], 7, 7), TE(BK, 'D2', C0, [75, -25], 7, 7, TBC), AW([75, -25], [75, -72], 7, 7)],
            cap: '고양이 주먹 = 줄이 이어진 한 명을 쳐올려 바라보는 방향으로 한 칸(10m) 날림 → 떨어진 칸에 금이 감 → 이미 금 간 칸에 떨어지면 부서지며 낙사 · 딜러 넷 또는 탱커 · 힐러 넷이 한 명씩 네 번 · 그림의 대상과 칸은 예시',
            start: 0,
            steps: [
              '[고양이 주먹] 보스와 D3이 줄로 이어짐(예시): D3은 멀쩡한 칸 바로 앞 칸에 섬 · 나머지는 보스 둘레.',
              '[화살표] D3 발밑에 바라보는 방향 화살표: 서쪽 멀쩡한 칸을 똑바로 바라봄.',
              '[고양이 주먹] 보스가 뛰어들어 D3을 쳐올림: 서쪽으로 한 칸 날아감.',
              '[충격] D3이 떨어진 칸이 울림: 멀쩡한 칸이라 금만 가고 무사.',
              '[고양이 주먹] 다음은 D4(예시): 아직 멀쩡한 동쪽 칸을 바라봄.',
              '[충격] D4도 멀쩡한 칸에 떨어짐: 칸 하나는 한 사람만 씀.',
              '[고양이 주먹] D1 · D2도 같은 방법: 남은 멀쩡한 칸 둘을 하나씩 씀.'
            ],
            seq: [
              { s: 'D3 줄', cast: '고양이 주먹', by: BK, mv: S(HOME, { D3: [-25, -25], T1: [6, -30], T2: [26, -26] }), face: 'T1', mk: ['D3'], mkc: TBC },
              { s: '화살표', face: 'T1', pface: { D3: 270 }, mk: ['D3'], mkc: TBC },
              { s: '쳐올림', cast: '고양이 주먹', by: BK, bm: { [BK]: { to: [-4, -20], leap: 1 } }, mk: [], kb: { from: [-5, -25], d: 50, who: ['D3'], arrow: true } },
              { s: '충격', cast: '충격', by: BK, bm: { [BK]: C0 }, face: 'T1' },
              { s: 'D4 줄', cast: '고양이 주먹', by: BK, mv: { D4: [25, 25], D2: [10, 26], D3: [-46, -26] }, face: 'T1', pface: { D4: 90, D3: null }, mk: ['D4'], mkc: TBC },
              { s: '충격', cast: '충격', by: BK, face: 'T1', mk: [], kb: { from: [5, 25], d: 50, who: ['D4'], arrow: true, t: 0.1 } },
              { s: 'D1 · D2', cast: '고양이 주먹', by: BK, mv: { D1: [-75, 25], D2: [75, -25], D4: [44, 30] }, face: 'T1', pface: { D1: 180, D2: 0, D4: null }, mk: ['D1', 'D2'], mkc: TBC }
            ],
            roles: RL(), sw: { 1: '화살표와 칸이 빨갛게 바뀌면 부서지는 칸이라는 뜻 → 방향을 바꿈.' },
            kp: ['화살표 = 멀쩡한 칸으로'] },

          { h: '충격파 = 가운데에서 넉백 → 바닥 복구', en: 'Shockwave', cast: '충격파',
            d: [...D0(), ...HOLE(NH2, 0, 3), ...CRK([...N10, ...NEW4], 0, 3)],
            cap: '충격파 = 가운데에서 바깥으로 크게 밀려남(넉백 방지로 막을 수 있음) → 보스에게 붙어 구멍이 없는 대각을 등지고 섬 → 끝나면 바닥이 모두 복구',
            start: 0,
            steps: [
              '[충격파] 보스가 가운데에서 시전: 보스에게 붙어 구멍이 없는 북서쪽 · 남동쪽을 등지고 섬.',
              '[충격파] 가운데에서 바깥으로 크게 밀려남: 대각 구석이 넓어 떨어지지 않음.',
              '[바닥 복구] 부서지고 금 간 칸이 모두 새 칸으로 돌아옴: 다시 보스 둘레로.',
              '[피묻은 손톱자국] 이어지는 전체 피해: 경감 · 광역 치유.'
            ],
            seq: [
              { s: '붙기', cast: '충격파', by: BK, mv: S(GO(GA, [P(302, 18), P(328, 18), P(308, 31), P(322, 31)]), GO(GB, [P(122, 18), P(148, 18), P(128, 31), P(142, 31)])), face: 0, mk: [], pface: { D1: null, D3: null, D4: null } },
              { s: '넉백', cast: '충격파', by: BK, face: 0, kb: { from: C0, d: 85, arrow: true } },
              { s: '복구', mv: HOME, face: 'T1' },
              { s: '전체', cast: '피묻은 손톱자국', by: BK, face: 'T1', tint: FLASH }
            ],
            roles: RL(), sw: { 0: '정북쪽 · 정남쪽으로 밀리면 가장자리가 가까움 → 대각이 가장 넓음.' },
            kp: ['보스에 붙고 대각으로'] }
        ] },

      { id: 'ar1n2', name: '우다다 · 도약', color: PUR,
        wake: '보스가 움직이면서 쓰는 기술. 어디로 가는지 먼저 보고, 그 자리를 기준으로 피함.',
        cards: [
          { h: '고양이 우다다: 다섯 번 돌진 → 첫 원이 터진 자리로 → 고양이 돌풍 산개', en: 'Predaceous Pounce · Grimalkin Gale', cast: '고양이 우다다',
            d: [...D0(), ...RUN(PATHA, 1, 'warn', 3, 0, 1), ...RUN(PATHA, 1, 'warn', 2, 1), ...RUN(PATHA, 3, 'bad', 3, 0, 1), ...RUN(PATHA, 4, 'warn', 4, 1), ...RUN(PATHA, 5, 'bad', 5, 1, 99, 0.18), ...SPZ(ALLSP, 25, 6)],
            cap: '고양이 우다다 = 발자국 길(폭 6m)과 도착 원(반지름 11m)을 다섯 번 예고한 뒤 같은 순서로 돌진 → 첫 원 바로 옆에서 기다렸다가 터지면 그 자리로 · 고양이 돌풍 = 저마다 반지름 5m 산개 · 그림의 길은 예시',
            start: 0,
            steps: [
              '[기술 전조] 발자국 길과 큰 원이 다섯 번 차례로 보임(예시): 맨 처음 원이 북서쪽인 것을 기억.',
              '[기술 대비] 첫 원 바로 남쪽 옆으로 모임: 아직 안으로 들어가지 않음.',
              '[고양이 우다다] 첫 돌진과 첫 원이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 첫 원은 다시 터지지 않음: 방금 터진 북서쪽 구석으로 들어감.',
              '[고양이 우다다] 남은 네 번이 차례로 터짐: 구석에서 끝까지 기다림.',
              '[고양이 돌풍] 저마다 발밑에 반지름 5m 원: 여덟 방향으로 흩어짐.'
            ],
            seq: [
              { s: '전조', cast: '고양이 우다다', by: BK, mv: HOME, face: 0, mk: [] },
              { s: '첫 원 옆', mv: WAIT, face: 0 },
              { s: '1번째', cast: '고양이 우다다', by: BK, dash: { [BK]: { to: PATHA[1], t: 0.3 } } },
              { s: '안으로', mv: INTO, face: 90 },
              { s: '2~5번째', cast: '고양이 우다다', by: BK, dash: { [BK]: PATHA.slice(2).map((to, i) => ({ to, t: 0.1 + i * 0.18 })) } },
              { s: '산개', cast: '고양이 돌풍', by: BK, mv: ALLSP, face: 0, mk: R8, mkc: ORA, bm: { [BK]: C0 } }
            ],
            roles: RL(), sw: { 2: '첫 원만 기억하면 나머지 길은 몰라도 됨.' },
            kp: ['첫 원 옆 → 첫 원 안'] },

          { h: '도약 2연속 손톱: 줄 끝 자리를 기준으로 반대쪽 → 맞은편', en: 'Leaping One-two Paw', cast: '도약 2연속 손톱',
            d: [...D0(), { te: [C0, JN], c: ORA, sq: 1, gq: 1 }, ZC(JN, 11, 1, 'buf', 1, { c: ORA }), HALF(JN, 90, 1, 'warn'), HALF(JN, 90, 2, 'bad'), HALF(JN, 270, 3, 'warn'), HALF(JN, 270, 4, 'bad')],
            cap: '도약 2연속 손톱 = 보스가 바라보는 방향 그대로 줄이 가리키는 곳으로 10m 옮겨 간 뒤 2연속 손톱 → 왼쪽 · 오른쪽은 도착 자리 기준 · 두 번 사이가 2초로 짧음',
            start: 0,
            steps: [
              '[기술 전조] 서쪽으로 줄 · 오른손이 빛남(예시): 줄 끝 자리보다 더 서쪽에 섬.',
              '[도약 2연속 손톱] 서쪽으로 옮겨 가 동쪽 절반을 침: 서쪽에서 무사.',
              '[기술 대비] 곧바로 왼손 차례: 보스를 지나 동쪽으로 건너감.',
              '[도약 2연속 손톱] 서쪽 절반이 터짐: 동쪽에서 무사.'
            ],
            seq: [
              { s: '서쪽 줄', cast: '도약 2연속 손톱', by: BK, mv: WST(-48), face: 0, mk: [] },
              { s: '동쪽', cast: '도약 2연속 손톱', by: BK, bm: { [BK]: { to: JN, leap: 1 } }, face: 0 },
              { s: '건너기', mv: EST(-50), face: 0 },
              { s: '서쪽', cast: '도약 2연속 손톱', by: BK, face: 0 }
            ],
            roles: RL(), sw: { 0: '지금 보스 자리가 아니라 줄 끝에서 절반이 갈림.' },
            kp: ['줄 끝이 새 가운데'] },

          { h: '도약 교차 손톱: 줄 끝에서 십자 → 대각', en: 'Leaping Black Cat Crossing', cast: '도약 교차 손톱',
            d: [...D0(), { te: [C0, JK], c: ORA, sq: 1, gq: 1 }, ZC(JK, 11, 1, 'buf', 1, { c: ORA }), ...X4(JK, 0, 1, 'warn'), ...X4(JK, 0, 2, 'bad'), ...X4(JK, 45, 3, 'warn'), ...X4(JK, 45, 4, 'bad')],
            cap: '도약 교차 손톱 = 줄이 가리키는 곳으로 옮겨 가 부채꼴 네 개 → 45도 돌려 네 개 → 도착 자리를 기준으로 줄이 없는 쪽부터',
            start: 0,
            steps: [
              '[기술 전조] 북쪽으로 줄 · 십자 빛줄기(예시): 줄 끝 자리를 가운데로 보고 대각에 섬.',
              '[도약 교차 손톱] 북쪽으로 옮겨 가 십자 부채꼴 네 개를 침: 대각에서 무사.',
              '[기술 대비] 다음은 대각 차례: 방금 터진 십자 자리로 한 걸음.',
              '[도약 교차 손톱] 대각 부채꼴 네 개가 터짐: 십자에서 무사.'
            ],
            seq: [
              { s: '북쪽 줄', cast: '도약 교차 손톱', by: BK, mv: SHIFT(DIAP(22, 38), JK), face: 90, bm: { [BK]: C0 } },
              { s: '십자', cast: '도약 교차 손톱', by: BK, bm: { [BK]: { to: JK, leap: 1 } }, face: 90 },
              { s: '한 걸음', mv: SHIFT(QUAD([22, 38]), JK), face: 90 },
              { s: '대각', cast: '도약 교차 손톱', by: BK, face: 90 }
            ],
            roles: RL(), sw: { 0: '멀리 있으면 부채꼴이 넓어짐 → 줄 끝 가까이에 섬.' },
            kp: ['줄 끝 가까이 모이기'] }
        ] },

      { id: 'ar1n3', name: '카피 캣', color: CPC,
        wake: '분신 카피 캣이 앞에서 본 기술을 쓰는 동안 보스가 다른 기술을 겹쳐 씀. 카피 캣은 공격할 수 없음.',
        cards: [
          { h: '카피 캣의 고양이 주먹 + 보스의 그림자 드리우기(직선 쉐어)', en: 'Copycat · Elevate and Eviscerate + Overshadow', cast: '카피 캣',
            d: [...D0(), ...HOLE(NH2, 1), ...CRK(N10, 1), { b: CP, xy: [0, -112], r: 10, c: CPC, sq: 1, look: C0 },
              TE(CP, 'H1', [0, -112], [-25, -25], 2, 2, TBC), AW([-25, -25], [-72, -25], 2, 2), BQ(C0, [0, 100], 25, 2, 'warn', 2, { c: GRN }), BQ(C0, [0, 100], 25, 3, 'buf', 3, { c: GRN }), TL([-75, -25], 4, 'bad', 4, { ok: ['H1'], c: ORA }), ...CRK([[-75, -25]], 5)],
            cap: '다시 생쥐 몰이로 칸이 부서진 뒤 · 카피 캣 = 고양이 주먹(처음과 반대 역할 넷) · 보스 = 그림자 드리우기(무작위 한 명 쪽으로 폭 5m 직선 쉐어) → 주먹 대상은 착지 칸만 보고 나머지는 한 줄로 · 네 번 되풀이',
            start: 0,
            steps: [
              '[카피 캣] 생쥐 몰이로 칸이 부서진 뒤 북쪽 바깥에 분신이 나타남: 보스는 가운데 그대로.',
              '[기술 전조] 분신과 H1이 줄로 이어지고 보스는 D4 쪽 직선 예고(예시): H1은 멀쩡한 칸을 바라보고 나머지는 남쪽에 한 줄.',
              '[그림자 드리우기] 분신이 H1을 쳐올리는 순간 보스가 직선 쉐어: H1을 뺀 모두가 줄 안에서 나눠 맞음.',
              '[충격] H1이 멀쩡한 칸에 떨어짐: 다음 대상이 멀쩡한 다른 칸 앞으로.',
              '[카피 캣] 탱커 · 힐러 넷이 끝날 때까지 세 번 더: 쉐어 줄은 매번 새로 맞춤.'
            ],
            seq: [
              { s: '분신', cast: '카피 캣', by: BK, mv: HOME, face: 'T1', mk: [] },
              { s: 'H1 · D4', cast: '고양이 주먹', by: CP, mv: { H1: [-25, -25], T1: [0, 18], T2: [-7, 31], D1: [7, 31], D2: [-7, 45], H2: [7, 45], D3: [-7, 59], D4: [7, 59] }, face: 'D4', pface: { H1: 270 }, mk: ['H1', 'D4'], mkc: { H1: TBC, D4: GRN } },
              { s: '쳐올림', cast: '그림자 드리우기', by: BK, bm: { [CP]: { to: [-8, -34], leap: 1 } }, face: 'D4', mk: ['D4'], mkc: GRN, kb: { from: [-5, -25], d: 50, who: ['H1'], arrow: true } },
              { s: '충격', cast: '충격', by: CP, bm: { [CP]: [0, -112] }, mk: [], face: 'D4' },
              { s: '세 번 더', mv: S(HOME, { H1: [-46, -20] }), face: 'T1', mk: ['T1', 'T2', 'H2'], mkc: TBC, pface: { H1: null } }
            ],
            roles: RL(), sw: { 2: '주먹 대상은 공중에 떠 있어 쉐어를 맞지 않음 → 직선 위에 있어도 괜찮음.' },
            kp: ['주먹 대상 = 칸만', '나머지 = 한 줄'] },

          { h: '카피 캣의 고양이 우다다 → 보스의 2연속 손톱', en: 'Copycat · Predaceous Pounce → One-two Paw', cast: '카피 캣',
            d: [...D0(), { b: CP, xy: PATHB[0], r: 10, c: CPC, sq: 1, gq: 5, out: 'fade', look: C0 }, ...RUN(PATHB, 1, 'warn', 3, 0, 1), ...RUN(PATHB, 1, 'warn', 2, 1), ...RUN(PATHB, 3, 'bad', 3, 0, 1), ...RUN(PATHB, 4, 'warn', 4, 1), ...RUN(PATHB, 5, 'bad', 5, 1, 99, 0.18),
              HALF(C0, 270, 6, 'warn'), HALF(C0, 270, 7, 'bad'), HALF(C0, 90, 8, 'bad')],
            cap: '충격파 · 꾹꾹이 뒤 · 분신이 다섯 번 돌진하고 곧이어 보스가 가운데에서 2연속 손톱 → 구석에서 다 피한 뒤 바로 가운데로 돌아옴 · 그림의 길과 손은 예시',
            start: 0,
            steps: [
              '[카피 캣] 북쪽 바깥에 분신 · 발자국 길과 원 다섯 번 예고(예시): 맨 처음 원이 남동쪽인 것을 기억.',
              '[기술 대비] 첫 원 바로 북쪽 옆으로 모임: 아직 안으로 들어가지 않음.',
              '[고양이 우다다] 분신의 첫 돌진과 첫 원이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 방금 터진 남동쪽 구석으로 들어감: 남은 네 번은 여기로 오지 않음.',
              '[고양이 우다다] 남은 네 번이 차례로 터짐: 구석에서 기다리며 보스를 봄.',
              '[기술 전조] 보스 왼손이 빛남(예시): 돌진이 끝나자마자 동쪽 가운데 가까이로.',
              '[2연속 손톱] 서쪽 절반이 터짐: 동쪽에서 무사 · 곧 건너갈 준비.',
              '[2연속 손톱] 서쪽으로 건너간 뒤 동쪽 절반이 터짐: 이어서 묵직한 할퀴기 쉐어.'
            ],
            seq: [
              { s: '분신 전조', cast: '카피 캣', by: BK, mv: HOME, face: 0, mk: [] },
              { s: '첫 원 옆', mv: FLIP(WAIT), face: 0 },
              { s: '1번째', cast: '고양이 우다다', by: CP, dash: { [CP]: { to: PATHB[1], t: 0.3 } }, face: 0 },
              { s: '안으로', mv: FLIP(INTO), face: 0 },
              { s: '2~5번째', cast: '고양이 우다다', by: CP, dash: { [CP]: PATHB.slice(2).map((to, i) => ({ to, t: 0.1 + i * 0.18 })) }, face: 0 },
              { s: '왼손', cast: '2연속 손톱', by: BK, mv: EST(), face: 0 },
              { s: '서쪽', cast: '2연속 손톱', by: BK, face: 0 },
              { s: '동쪽', cast: '2연속 손톱', by: BK, mv: WST(), face: 0 }
            ],
            roles: RL(), sw: { 5: '구석에 오래 있으면 첫 절반이 어느 쪽인지 보기 어려움.' },
            kp: ['구석 → 바로 가운데'] },

          { h: '도약 손톱 + 고양이 돌풍: 두 번 피하고 바로 산개', en: 'Leaping One-two Paw + Grimalkin Gale', cast: '도약 2연속 손톱',
            d: [...D0(), { te: [C0, [50, 0]], c: ORA, sq: 1, gq: 1 }, ZC([50, 0], 11, 1, 'buf', 1, { c: ORA }), HALF([50, 0], 90, 1, 'warn'), HALF([50, 0], 90, 2, 'bad'), HALF([50, 0], 270, 3, 'bad'), ...SPZ(ALLSP, 25, 4)],
            cap: '마지막 묶음 = 도약 2연속 손톱이나 도약 교차 손톱 → 끝나자마자 저마다 반지름 5m 원(고양이 돌풍) → 둘째 안전한 자리에서 흩어짐 · 이 뒤로 피묻은 손톱자국부터 되풀이',
            start: 0,
            steps: [
              '[기술 전조] 동쪽으로 줄 · 오른손이 빛남 · 모두에게 산개 표식(예시): 줄 끝보다 서쪽에 섬.',
              '[도약 2연속 손톱] 동쪽으로 옮겨 가 동쪽 절반을 침: 서쪽에서 무사.',
              '[도약 2연속 손톱] 동쪽 끝으로 건너간 뒤 서쪽 절반이 터짐: 발밑 원이 켜져 있으니 멈추지 않음.',
              '[고양이 돌풍] 저마다 반지름 5m 원: 건너간 자리에서 여덟 방향으로 흩어짐.'
            ],
            seq: [
              { s: '동쪽 줄', cast: '도약 2연속 손톱', by: BK, mv: WST(50), face: 0, mk: R8, mkc: ORA },
              { s: '동쪽', cast: '도약 2연속 손톱', by: BK, bm: { [BK]: { to: [50, 0], leap: 1 } }, face: 0, mk: R8, mkc: ORA },
              { s: '서쪽', cast: '도약 2연속 손톱', by: BK, mv: { T1: [66, -28], T2: [80, -28], D1: [70, -8], D2: [84, -8], H1: [70, 26], H2: [84, 26], D3: [70, 9], D4: [84, 9] }, face: 0, mk: R8, mkc: ORA },
              { s: '산개', cast: '고양이 돌풍', by: BK, mv: ALLSP, face: 0, mk: R8, mkc: ORA }
            ],
            roles: RL(), sw: { 3: '겹쳐 맞으면 둘 다 크게 다침 → 바깥 역할부터 멀리 나감.' },
            kp: ['두 번 피하고 산개'] }
        ] }
    ])),
    GL: [
      ['2연속 손톱', '어느 쪽 먼저?', '빛나지 않은 손 쪽 → 맞은편.'],
      ['생쥐 몰이', '어디에 서?', '두 번 빛나지 않는 칸.'],
      ['고양이 주먹', '어디를 봐?', '멀쩡한 칸 쪽 · 한 칸 날아감.'],
      ['고양이 우다다', '어디로?', '첫 원 옆 → 첫 원이 터진 자리.'],
      ['도약 손톱', '기준은?', '줄이 가리키는 끝 자리.']
    ],
    EV: [
      ['ar1n0', 14, '피묻은 손톱자국', 'aoe', null, 0, 2],
      ['ar1n0', 68, '꾹꾹이', 'tb', 'T1', 0, 4],
      ['ar1n0', 75, '묵직한 할퀴기', 'stack', null, 3, 2],
      ['ar1n1', 173, '충격파', 'kb', null, 2, 2],
      ['ar1n1', 180, '피묻은 손톱자국', 'aoe', null, 2, 4],
      ['ar1n2', 218, '고양이 돌풍', 'aoe', null, 0, 6],
      ['ar1n2', 225, '꾹꾹이', 'tb', 'T1', null, 0],
      ['ar1n2', 266, '묵직한 할퀴기', 'stack', null, null, 0],
      ['ar1n3', 273, '피묻은 손톱자국', 'aoe', null, null, 0],
      ['ar1n3', 330, '그림자 드리우기', 'stack', null, 0, 3],
      ['ar1n3', 379, '충격파', 'kb', null, null, 0],
      ['ar1n3', 386, '꾹꾹이', 'tb', 'T1', null, 0],
      ['ar1n3', 436, '묵직한 할퀴기', 'stack', null, null, 0],
      ['ar1n3', 462, '고양이 돌풍', 'aoe', null, 2, 4],
      ['ar1n3', 492, '피묻은 손톱자국', 'aoe', null, null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '라이트헤비급 1(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 985 아르카디아 선수권: 라이트헤비급 1 · 블랙 캣(BNpcName 12686) · 카피 캣(13071) · 피묻은 손톱자국(9340) · 2연속 손톱(9309~930E 180도) · 교차 손톱(930F~9312 부채꼴 네 개) · 꾹꾹이(934A) · 묵직한 할퀴기(933D 5m) · 생쥐 몰이(9313 · 9316 · 전조 9315 · 996B 10m 칸) · 고양이 주먹(9317) · 충격(9952 10m 칸) · 충격파(931D · 931E) · 카피 캣(9318) · 그림자 드리우기(9319 · 931A 폭 5m) · 도약 2연속 손톱(931F~9328) · 도약 교차 손톱(9329 · 9810 · 932A~932D) · 고양이 우다다(9332~933B 전조 · 9AD2 · 9964 폭 6m · 9331 11m) · 고양이 돌풍(933F 5m).'
      + ' 자료: 영문 위키(설명 · 순서) · 공개 타임라인(cactbot r1n: 도약 방향 네 가지 · 교차 순서) · 공개 모듈(영웅 칸 · 부채꼴 각도) · 일본 공략 글(피하는 법 그림).'
      + ' 확인 못 함: 생쥐 몰이에서 부서지는 칸 수와 순서(위키는 「두 칸씩 아홉 번 · 두 칸 바로 복구」만 적혀 있어 그림은 예시) · 충격파가 밀어내는 정확한 거리(위키 「바닥 절반보다 조금 짧게」) · 고양이 우다다의 정확한 길 · 카피 캣이 서는 정확한 자리 · 한국 파티 자리 글(일반은 정해진 자리 없음) · 징 자리는 예시.'
      + ' 엔진 바람: 바닥 칸이 금 가고 부서져 떨어지는 모습(지금은 갈색 · 검은 장판으로 표시) · 보스 손이 빛나는 모습.'
  });

  /* =========================== 영웅 =========================== */
  // 생쥐 몰이(영웅): 세 칸씩 여덟 번 + 두 칸씩 두 번 = 12칸 부서짐 · 4칸 금 → 네 칸 복구로 두 줄 여덟 칸(예시: 남북으로 긴 두 줄)
  const SA = [[25, 25], [-75, -75], [75, -75], [-75, 75], [75, 75], [-25, -25]];
  const SB = [[-25, 25], [-75, -25], [-75, 25], [75, -25], [75, 25], [25, -75], [-25, 75], [-25, -75], [25, -25]];
  const OUT8 = [-75, 75].flatMap(x => [-75, -25, 25, 75].map(y => [x, y]));
  const FRESH = [[25, -75], [-25, -25], [25, 25], [-25, 75]], OLD4 = [[-25, -75], [25, -25], [-25, 25], [25, 75]];
  const SC = [...SA.filter(p => p[0] !== 25 || p[1] !== 25), [25, 25], ...SB.filter(p => !OLD4.some(q => q[0] === p[0] && q[1] === p[1])), [25, 75]];
  const HITS = (L, sq, k, n = 3) => L.map((p, i) => TL(p, sq, k, sq, { dl: r1(Math.floor(i / n) * (0.75 / Math.ceil(L.length / n))) }));
  const STRIP = (sq, gq) => [...HOLE(OUT8, sq, gq), ...CRK(OLD4, sq, gq)];
  const CROSS = ([x, y], sq, k = 'bad', gq, o) => [BQ([x, -100], [x, 100], 50, sq, k, gq, o), BQ([-100, y], [100, y], 50, sq, k, gq, o)];
  const CPN = [0, -114];
  // 4연속 손톱: ① 딜러 대각 안 · 탱힐 십자 밖 ② 탱힐 대각 안(짝끼리 자리 바꿈) · 딜러 십자 밖 ③ 모두 십자
  const Q1 = (o = C0) => SHIFT(S(DIA(19), CRS(44)), o);
  const THD = d => ({ T1: P(315, d), H1: P(225, d), T2: P(135, d), H2: P(45, d) }), DPC = d => ({ D3: P(0, d), D1: P(270, d), D2: P(180, d), D4: P(90, d) });
  const Q2 = (o = C0) => SHIFT(S(THD(19), DPC(44)), o);
  const Q3 = (o = C0, n = 20, f = 36) => SHIFT(QUAD([n, f]), o);
  const PAIRZ = (o, n, f, sq, c = SKY) => [0, 90, 180, 270].map(a => ZC(P(a, (n + f) / 2, o), 20, sq, 'buf', sq, { c }));
  const ENE4 = [[40, -8], [54, -8], [40, 8], [54, 8]], LP = S(GO(GA, ENE4.map(v => [-v[0], v[1]])), GO(GB, ENE4));
  const LPZ = sq => [ZC([-47, 0], 25, sq, 'buf', sq, { c: GRN }), ZC([47, 0], 25, sq, 'buf', sq, { c: GRN })];
  // 분신 둘(북 · 남동): 첫 안전 = 정남과 남동 사이 · 둘째 = 정반대
  const WED = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [P(157.5, 34), P(150, 48), P(165, 48), P(149, 62), P(166, 62), P(145, 77), P(157.5, 77), P(170, 77)]);
  const SHN = [0, -88], SHSE = [78, 78];
  const JE = [50, 0], JW = [-50, 0], NC = [0, -50], SC0 = [0, 50], J1 = [-50, -50], J4 = [-50, 50];
  const NLP = SHIFT(S(CRS(17), DPC(45), { H2: [19, 0], H1: [-21, 0], D4: [46, 0], D1: [-47, 0] }), J4); // 십자 안 = 탱커 · 힐러 / 바깥 = 표식 있는 딜러
  const NWK = GO(GA, [P(302, 18), P(328, 18), P(308, 31), P(322, 31)]), SEK = GO(GB, [P(122, 18), P(148, 18), P(128, 31), P(142, 31)]);
  const NEK = GO(GB, [P(32, 18), P(58, 18), P(38, 31), P(52, 31)]), SWK = GO(GA, [P(212, 18), P(238, 18), P(218, 31), P(232, 31)]);
  const GALE1 = { T1: [-30, -34], H1: [-80, -30], D3: [-32, -80], D1: [-80, -80], T2: [30, 34], H2: [80, 30], D4: [32, 80], D2: [80, 80] };
  const GALE2 = { T2: [30, -34], H2: [80, -30], D4: [32, -80], D2: [80, -80], T1: [-30, 34], H1: [-80, 30], D3: [-32, 80], D1: [-80, 80] };

  H.add({
    key: 'arls1', raid: '아르카디아 선수권: 라이트헤비급(영웅) 1', en: ['aac light-heavyweight m1 (savage)', 'm1s', 'r1s'], names: ['아르카디아 선수권: 라이트헤비급(영웅) 1', '라이트헤비급 영웅 1층'], lv: 100,
    BC: { [BK]: BKC, [CP]: CPC, [SH]: SHC },
    ov: { title: '한눈에 보는 라이트헤비급(영웅) 1', one: '블랙 캣. 보스가 쓴 기술을 분신이 기억했다가 똑같이 쓰는 레이드',
      lines: ['**4연속 손톱** = 가까운 넷이 맞음 → 넷씩 교대', '**아홉 목숨 · 그림자 영혼** = 방금 쓴 기술을 분신이 저장', '**고양이 주먹** = 새 칸 모서리에서 대각 보기', '**손톱 세례** = 줄 두 개 + 가장 가까운 · 먼 사람 쉐어'],
      wipe: '같은 사람이 부채꼴 두 번 · 십자 충격파에 낙사 · 10:02 격노',
      text: '40m 네모 바닥 · 벽 없음. 4연속 손톱 교대 → 분신이 2연속 손톱 · 할퀴기를 따라 함 → 생쥐 몰이와 고양이 주먹 네 번 → 충격파 → 도약 손톱 둘을 북쪽 · 남쪽 분신에 저장했다가 폭풍 가르기 · 손톱 갈기와 겹쳐 처리 → 생쥐 몰이 두 번째(그림자 드리우기 · 손톱 분리) → 손톱 세례 네 번 → 격노.',
      flow: [['교대', '4연속 손톱 · 꾹꾹이', '넷씩 바꿔 맞기', BKC], ['저장', '아홉 목숨 · 분신', '순서와 방향 기억', SHC], ['바닥', '생쥐 몰이 · 고양이 주먹', '새 칸 하나씩', ORA], ['겹침', '도약 분신 · 폭풍 · 손톱 갈기', '분신 자리로 끌기', PUR], ['마지막', '손톱 세례 · 격노', '줄 교대 · 무적', TBC]] },
    PH: LINK(FIX([
      { id: 'ar1s0', name: '준비 · 4연속', color: BKC,
        wake: '십자 = 탱커 · 힐러, 대각 = 딜러. 이 자리가 끝까지 쓰이니 처음에 정해 둠.',
        cards: [
          { h: '준비 · 추천 징 · 여덟 방향 · 2인 짝 · 넷씩 조', en: 'Waymarks · Positions · Bloody Scratch', cast: '피묻은 손톱자국',
            d: [...D0(), ...[0, 90, 180, 270].map(a => ZC(P(a, 28), 20, 3, 'buf', 3, { c: SKY })), ...LPZ(4)],
            cap: '40m 네모 바닥 · 벽 없음 · 추천 징: A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(분신이 뛰어가는 곳) · 십자 = T1 북 · H2 동 · T2 남 · H1 서 · 대각 = D3 북서 · D4 북동 · D2 남동 · D1 남서 · 짝 = T1·D3 · H2·D4 · T2·D2 · H1·D1 · 조 = 서쪽 T1 H1 D1 D3 · 동쪽 T2 H2 D2 D4',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 1~4는 나중에 분신이 뛰어가는 자리.',
              '[여덟 방향] 십자는 탱커 · 힐러, 대각은 딜러: T1 북 · H2 동 · T2 남 · H1 서 · D3 북서 · D4 북동 · D2 남동 · D1 남서.',
              '[2인 짝] T1 · D3 = 북 · H2 · D4 = 동 · T2 · D2 = 남 · H1 · D1 = 서: 둘이 맞는 쉐어 자리.',
              '[넷씩 조] T1 · H1 · D1 · D3 = 서쪽(북쪽) · T2 · H2 · D2 · D4 = 동쪽(남쪽): 넷이 맞는 쉐어 자리.',
              '[피묻은 손톱자국] 피할 수 없는 강한 전체 피해: 경감 · 보호막 · 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(BK), face: 'T1' },
              { s: '여덟 방향', mv: CLK(40), face: 'T1', mk: [] },
              { s: '짝', mv: QUAD([22, 36]), face: 'T1' },
              { s: '조', mv: LP, face: 'T1' },
              { s: '전체', cast: '피묻은 손톱자국', by: BK, mv: HOME, face: 'T1', tint: FLASH }
            ],
            roles: [['북 · 짝 D3', '서쪽 조'], ['남 · 짝 D2', '동쪽 조'], ['서 · 짝 D1', '서쪽 조'], ['동 · 짝 D4', '동쪽 조'], ['남서 · 짝 H1', '서쪽 조'], ['남동 · 짝 T2', '동쪽 조'], ['북서 · 짝 T1', '서쪽 조'], ['북동 · 짝 H2', '동쪽 조']],
            kp: ['십자 = 탱힐', '대각 = 딜러'] },

          { h: '4연속 손톱: 딜러 먼저 → 탱커 · 힐러 → 모두 십자에서 두 번 피하기', en: 'Quadruple Crossing', cast: '4연속 손톱',
            d: [...D0(), ...X4(C0, 45, 2, 'bad', 2, { ok: DP }), ...X4(C0, 45, 4, 'bad', 4, { ok: TH }), ...X4(C0, 45, 6, 'warn'), ...X4(C0, 45, 7, 'bad')],
            cap: '4연속 손톱 = 보스와 가장 가까운 넷에게 45도 부채꼴 → 3초 뒤 다시 가까운 넷 → 같은 자리에 첫째 · 둘째 부채꼴이 한 번씩 더 · 맞으면 참격 저항이 떨어져 한 사람이 두 번 맞으면 쓰러짐 → 넷씩 안팎으로 교대',
            start: 0,
            steps: [
              '[4연속 손톱] 시전 시작: 딜러 넷은 대각에서 보스에 붙고 탱커 · 힐러는 십자에서 바깥으로.',
              '[4연속 손톱] 첫째: 가장 가까운 딜러 넷이 대각 부채꼴을 맞음.',
              '[자리 바꾸기] 짝끼리 교대: 탱커 · 힐러가 대각 안쪽으로 · 딜러는 십자 바깥으로.',
              '[4연속 손톱] 둘째: 이번에는 탱커 · 힐러 넷이 대각 부채꼴을 맞음.',
              '[기술 대비] 두 번 모두 대각에 깔렸으니: 모두 십자 자리로 모임.',
              '[4연속 손톱] 첫째 자리 네 곳에 다시 예고: 십자에서 그대로 기다림.',
              '[4연속 손톱] 셋째 · 넷째가 같은 대각에 두 번 터짐: 끝날 때까지 움직이지 않음.'
            ],
            seq: [
              { s: '딜러 안', cast: '4연속 손톱', by: BK, mv: Q1(), face: 0, mk: [] },
              { s: '첫째', cast: '4연속 손톱', by: BK, face: 0, mk: DP, mkc: TBC },
              { s: '교대', mv: Q2(), face: 0, mk: [] },
              { s: '둘째', cast: '4연속 손톱', by: BK, face: 0, mk: TH, mkc: TBC },
              { s: '십자로', mv: Q3(), face: 0, mk: [] },
              { s: '셋째 예고', cast: '4연속 손톱', by: BK, mv: Q3(C0, 21, 38), face: 0 },
              { s: '셋째 · 넷째', cast: '4연속 손톱', by: BK, face: 0 }
            ],
            roles: [['둘째 = 북서 안', ''], ['둘째 = 남동 안', ''], ['둘째 = 남서 안', ''], ['둘째 = 북동 안', ''], ['첫째 = 남서 안', ''], ['첫째 = 남동 안', ''], ['첫째 = 북서 안', ''], ['첫째 = 북동 안', '']],
            sw: { 0: '「가까운 넷」을 고르는 기술 → 안쪽 넷과 바깥쪽 넷의 거리 차이를 확실하게.', 4: '두 묶음 모두 대각에서 맞았으니 십자만 비어 있음.' },
            kp: ['딜러 먼저 안쪽', '셋째부터 십자'] },

          { h: '꾹꾹이 = 두 번 치는 강한 공격 → 시전 중에 도발', en: 'Biscuit Maker', cast: '꾹꾹이',
            d: [...D0(), TE(BK, 'T1', C0, [-16, -26], 1, 3, TBC), TE(BK, 'T2', C0, [16, -26], 3, 99, TBC)],
            cap: '꾹꾹이 = 적개심 1위에게 두 번 · 첫 타를 맞으면 참격 저항이 떨어짐 → 시전 중에 T2가 도발해 둘째 타를 받거나 무적으로 혼자 받기',
            start: 0,
            steps: [
              '[꾹꾹이] T1에게 표식: 두 탱커 모두 방어 기술을 켬.',
              '[꾹꾹이] T1이 첫 타를 받음: 참격 저항이 떨어짐.',
              '[도발] T2가 바로 도발: 보스가 T2 쪽을 봄.',
              '[꾹꾹이] T2가 둘째 타를 받음: 힐러는 두 탱커를 회복.'
            ],
            seq: [
              { s: '표식', cast: '꾹꾹이', by: BK, mv: S(HOME, { T1: [-16, -26], T2: [16, -26] }), face: 'T1', aggro: { [BK]: 'T1' }, mk: ['T1'], mkc: TBC },
              { s: '첫 타', cast: '꾹꾹이', by: BK, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '도발', face: 'T2', aggro: { [BK]: 'T2' }, mk: ['T2'], mkc: TBC },
              { s: '둘째 타', cast: '꾹꾹이', by: BK, face: 'T2', aggro: { [BK]: 'T2' }, mk: ['T2'], mkc: TBC }
            ],
            roles: [['첫 타', '끝나면 되찾기'], ['시전 중 도발', '둘째 타'], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '두 타 사이가 2초뿐이라 첫 타를 보고 누르면 늦을 수 있음 → 시전 막대 끝에서 미리.' },
            kp: ['시전 중 도발'] }
        ] },

      { id: 'ar1s1', name: '그림자 영혼', color: SHC,
        wake: '아홉 목숨을 쓴 뒤의 첫 기술은 분신이 그대로 저장함. 순서만 기억하면 됨.',
        cards: [
          { h: '아홉 목숨 → 2연속 손톱 저장 → 그림자 영혼 둘 사이 안전한 곳', en: 'Nine Lives · One-two Paw · Soulshade', cast: '아홉 목숨',
            d: [...D0(), HALF(C0, 90, 2, 'warn'), HALF(C0, 90, 3, 'bad'), HALF(C0, 270, 4, 'bad'),
              { b: SH, xy: SHN, r: 9, c: SHC, sq: 5, look: C0 }, { b: SH + '#2', xy: SHSE, r: 9, c: SHC, sq: 5, look: C0, nl: 1 }, TE(BK, SH, C0, SHN, 5, 5, SHC), TE(BK, SH + '#2', C0, SHSE, 5, 5, SHC),
              HALF(SHN, 270, 6, 'warn'), HALF(SHSE, 45, 6, 'warn')],
            cap: '아홉 목숨 = 다음 기술을 저장한다는 신호 → 2연속 손톱에서 어느 손이 먼저였는지 기억 → 그림자 영혼 = 분신 둘(하나는 동서남북 · 하나는 대각 · 서로 135도)이 가운데를 보고 같은 손부터 → 두 분신의 안전한 쪽이 겹치는 좁은 자리로 · 그림은 오른손이 먼저인 예시',
            start: 0,
            steps: [
              '[아홉 목숨] 보스가 다음 기술을 저장할 준비: 어느 손이 먼저인지 볼 준비를 함.',
              '[기술 전조] 2연속 손톱 · 오른손이 먼저 빛남(예시): 서쪽 가운데 가까이에 서고 「오른손 먼저」를 기억.',
              '[2연속 손톱] 동쪽 절반이 터짐: 서쪽에서 무사.',
              '[2연속 손톱] 동쪽으로 건너간 뒤 서쪽 절반이 터짐: 「오른손 → 왼손」 순서를 저장.',
              '[그림자 영혼] 북쪽과 남동쪽(예시)에 분신 둘 · 보스와 줄: 분신도 오른손부터 침.',
              '[기술 대비] 두 분신의 왼손 쪽이 겹치는 곳: 남쪽과 남동쪽 사이로 모임.'
            ],
            seq: [
              { s: '저장 준비', cast: '아홉 목숨', by: BK, mv: HOME, face: 0, mk: [] },
              { s: '오른손', cast: '2연속 손톱', by: BK, mv: WST(), face: 0 },
              { s: '동쪽', cast: '2연속 손톱', by: BK, face: 0 },
              { s: '서쪽', cast: '2연속 손톱', by: BK, mv: EST(), face: 0 },
              { s: '분신 둘', cast: '그림자 영혼', by: BK, face: 0 },
              { s: '겹치는 곳', mv: WED, face: 0 }
            ],
            roles: RL(), sw: { 5: '분신은 가운데를 보고 있어 분신의 오른쪽이 나에게는 반대로 보임 → 분신 뒤에 선 것처럼 생각하면 쉬움.' },
            kp: ['먼저 친 손 기억', '두 분신의 반대 손 쪽'] },

          { h: '분신 2연속 손톱 → 정반대로 → 이중 · 사중 할퀴기', en: 'Soulshade One-two Paw → Double / Quadruple Swipe', cast: '2연속 손톱',
            d: [...D0(), { b: SH, xy: SHN, r: 9, c: SHC, gq: 3, out: 'fade', look: C0 }, { b: SH + '#2', xy: SHSE, r: 9, c: SHC, gq: 3, out: 'fade', look: C0, nl: 1 },
              HALF(SHN, 270, 1, 'bad'), HALF(SHSE, 45, 1, 'bad'), HALF(SHN, 90, 2, 'warn'), HALF(SHSE, 225, 2, 'warn'), HALF(SHN, 90, 3, 'bad'), HALF(SHSE, 225, 3, 'bad'),
              ...PAIRZ(C0, 22, 36, 4), ...LPZ(5), { b: SH + '#3', xy: [0, -88], r: 9, c: SHC, sq: 6, look: C0, nl: 1 }, TE(BK, SH + '#3', C0, [0, -88], 6, 6, SHC)],
            cap: '첫 안전한 자리에서 가운데를 지나 똑바로 맞은편이 둘째 안전한 자리 → 그 사이 보스는 다시 아홉 목숨 → 사중 할퀴기 = 2인 짝 쉐어(반지름 4m) · 이중 할퀴기 = 힐러 둘에게 넷씩 쉐어(반지름 5m) → 북쪽 분신이 이 기술도 저장',
            start: 0,
            steps: [
              '[2연속 손톱] 두 분신이 오른손을 휘두름: 남쪽과 남동쪽 사이에서 무사 · 보스는 다시 아홉 목숨.',
              '[기술 대비] 다음은 정반대 자리: 가운데를 지나 북쪽과 북서쪽 사이로 뜀.',
              '[2연속 손톱] 두 분신이 왼손을 휘두름: 맞은편에서 무사.',
              '[사중 할퀴기] 보스가 네 사람에게 쉐어 표식이면: 2인 짝 자리(반지름 4m)로.',
              '[이중 할퀴기] 힐러 둘에게 쉐어 표식이면: 서쪽 · 동쪽에 넷씩(반지름 5m).',
              '[그림자 영혼] 북쪽에 새 분신 하나 · 보스와 줄: 방금 쓴 것이 「둘씩」인지 「넷씩」인지 저장.'
            ],
            seq: [
              { s: '첫째', cast: '2연속 손톱', by: SH, face: 0, mk: [] },
              { s: '정반대', cast: '아홉 목숨', by: BK, mv: FLIP(WED), face: 0 },
              { s: '둘째', cast: '2연속 손톱', by: SH, face: 0 },
              { s: '둘씩', cast: '사중 할퀴기', by: BK, mv: QUAD([22, 36]), face: 0, mk: DP, mkc: SKY },
              { s: '넷씩', cast: '이중 할퀴기', by: BK, mv: LP, face: 0, mk: ['H1', 'H2'], mkc: GRN },
              { s: '분신 저장', cast: '그림자 영혼', by: BK, face: 0, mk: [] }
            ],
            roles: RL(), sw: { 1: '두 분신이 함께 돌아가며 치므로 안전한 자리는 언제나 가운데 건너편.', 3: '실제로는 사중 · 이중 가운데 하나만 나옴.' },
            kp: ['가운데 지나 맞은편', '둘씩? 넷씩? 기억'] },

          { h: '도약 4연속 손톱 → 마지막 부채꼴과 함께 분신 할퀴기', en: 'Leaping Quadruple Crossing → Shade Swipe', cast: '도약 4연속 손톱',
            d: [...D0(), { b: SH, xy: [0, -88], r: 9, c: SHC, look: C0 }, { te: [C0, JW], c: ORA, sq: 1, gq: 1 }, ZC(JW, 11, 1, 'buf', 1, { c: ORA }),
              ...X4(JW, 45, 2, 'bad', 2, { ok: DP }), ...X4(JW, 45, 4, 'bad', 4, { ok: TH }), ...X4(JW, 45, 5, 'warn'), ...X4(JW, 45, 6, 'bad'), ...PAIRZ(JW, 22, 36, 6)],
            cap: '도약 4연속 손톱 = 보스가 동쪽이나 서쪽 줄 끝으로 뛰어 그 자리에서 4연속 손톱 → 순서는 처음과 똑같음 · 넷째 부채꼴이 끝나자마자 북쪽 분신이 저장한 이중 · 사중 할퀴기 → 십자에 모일 때 미리 쉐어 자리로',
            start: 0,
            steps: [
              '[기술 전조] 서쪽으로 줄(예시): 줄 끝을 가운데로 보고 딜러는 대각 안쪽 · 탱커와 힐러는 십자 바깥.',
              '[도약 4연속 손톱] 보스가 뛰어 첫째를 침: 딜러 넷이 대각에서 맞음.',
              '[자리 바꾸기] 짝끼리 교대: 탱커 · 힐러가 대각 안쪽으로 · 딜러는 십자 바깥으로.',
              '[도약 4연속 손톱] 둘째: 탱커 · 힐러 넷이 대각에서 맞음.',
              '[기술 대비] 셋째 · 넷째는 대각: 십자에 2인 짝으로 모임(넷씩이 저장됐으면 서쪽 · 동쪽에 넷씩).',
              '[사중 할퀴기] 넷째 부채꼴과 거의 함께 분신의 쉐어: 짝끼리 붙어 나눠 맞음.',
              '[피묻은 손톱자국] 이어지는 강한 전체 피해: 경감 · 보호막.'
            ],
            seq: [
              { s: '서쪽 줄', cast: '도약 4연속 손톱', by: BK, mv: S(Q1(JW), { H2: [-6, 14.5] }), face: 0, mk: [] },
              { s: '첫째', cast: '도약 4연속 손톱', by: BK, bm: { [BK]: { to: JW, leap: 1 } }, face: 0, mk: DP, mkc: TBC },
              { s: '교대', mv: Q2(JW), face: 0, mk: [] },
              { s: '둘째', cast: '도약 4연속 손톱', by: BK, face: 0, mk: TH, mkc: TBC },
              { s: '십자 짝', cast: '도약 4연속 손톱', by: BK, mv: Q3(JW, 22, 36), face: 0, mk: [] },
              { s: '분신 쉐어', cast: '사중 할퀴기', by: SH, face: 0, mk: DP, mkc: SKY },
              { s: '전체', cast: '피묻은 손톱자국', by: BK, mv: HOME, bm: { [BK]: C0 }, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: RL(), sw: { 4: '부채꼴을 다 보고 움직이면 쉐어에 늦음 → 십자로 갈 때 이미 짝끼리.' },
            kp: ['줄 끝에서 같은 순서', '십자 = 쉐어 자리'] }
        ] },

      { id: 'ar1s2', name: '생쥐 몰이 1', color: ORA,
        wake: '열두 칸이 부서졌다가 네 칸이 복구돼 여덟 칸(두 줄)만 남음. 새 칸 넷은 고양이 주먹용.',
        cards: [
          { h: '생쥐 몰이: 가운데 네 칸만 보고 → 두 번 맞지 않는 칸으로', en: 'Mouser', cast: '생쥐 몰이',
            d: [...D0(), ...HITS([...SA, ...SB, ...SC], 1, 'warn'), ...HITS(SA, 3, 'bad'), ...HITS(SB, 5, 'bad'), ...HITS(SC, 7, 'bad'),
              ...CRK(SA, 4, 8), ...CRK(SB, 6, 8), ...HOLE([...OUT8, ...FRESH], 8, 8), ...CRK(OLD4, 8)],
            cap: '생쥐 몰이(영웅) = 세 칸씩 여덟 번 + 두 칸씩 두 번 → 열두 칸이 부서지고 네 칸만 금 간 채 남음 → 바로 네 칸이 복구돼 두 줄 여덟 칸 · 가운데 네 칸 중 남쪽 두 칸만 보면 됨: 두 번 빛나는 칸을 피함 · 그림의 순서는 예시',
            start: 0,
            steps: [
              '[기술 전조] 칸이 셋씩 차례로 빛남(예시): 가운데 네 칸 중 남서 · 남동 칸만 보고 두 번 빛나는 쪽을 찾음.',
              '[생쥐 몰이] 모두 남서 안쪽 칸에서 시작: 남동 칸이 먼저 맞기를 기다림.',
              '[생쥐 몰이] 첫 여섯 칸을 내려찍음: 남동 안쪽 칸에 금이 감.',
              '[기술 대비] 남서 칸이 맞을 차례: 방금 맞은 남동 칸으로 옮김.',
              '[생쥐 몰이] 다음 아홉 칸: 처음 칸도 한 번 맞아 금이 감.',
              '[기술 대비] 남동 칸은 한 번 더 맞는 칸(예시): 남서 칸으로 돌아감 · T1은 대각선인 북동 칸으로.',
              '[생쥐 몰이] 남은 칸을 모두 내려찍음: 두 번 맞은 열두 칸이 부서짐.',
              '[바닥] 금 간 네 칸만 남음: 곧 네 칸이 복구되니 잠깐 움직이지 않음.'
            ],
            seq: [
              { s: '전조', cast: '생쥐 몰이', by: BK, mv: HOME, face: 'T1', mk: [] },
              { s: '남서 칸', mv: CELL([-27, 27]), face: 'T1' },
              { s: '첫 묶음', cast: '생쥐 몰이', by: BK, bm: { [BK]: { to: [-25, -25], leap: 1 } } },
              { s: '남동 칸', mv: CELL([27, 27]), face: 'T1' },
              { s: '둘째 묶음', cast: '생쥐 몰이', by: BK, bm: { [BK]: { to: [-25, -72], leap: 1 } } },
              { s: '되돌아가기', mv: S(CELL([-27, 27]), { T1: [27, -27] }), face: 'T1' },
              { s: '셋째 묶음', cast: '생쥐 몰이', by: BK, bm: { [BK]: { to: [25, 72], leap: 1 } } },
              { s: '네 칸', bm: { [BK]: C0 }, face: 'T1' }
            ],
            roles: [['끝에 대각 칸', '보스 잡기'], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '모든 칸을 볼 필요 없음 → 남서 · 남동 가운데 두 번 빛나는 칸이 어디인지만.', 5: '남동 칸이 다시 빛나지 않았다면 그대로 남동 칸에 머무름.' },
            kp: ['남서 → 남동 → 확인'] },

          { h: '고양이 주먹 보는 법: 새 칸 모서리에서 맞은편 모서리 보기', en: 'Copycat · Elevate and Eviscerate', cast: '고양이 주먹',
            d: [...D0(), ...STRIP(0), { b: CP, xy: CPN, r: 10, c: CPC, sq: 1, look: C0 },
              TE(CP, 'D4', CPN, [41, -91], 2, 4, TBC), TL([25, -75], 2, 'safe', 4), AW([41, -91], [12, -62], 3, 3), ...CROSS([25, -75], 4), TL([25, -75], 5, 'bad', 5, { ok: ['D4'], c: ORA }), ...CRK([[25, -75]], 6),
              TE(CP, 'D3', CPN, [-41, 91], 6, 6, TBC), TL([-25, 75], 6, 'safe', 6), ...CROSS([-25, 75], 7)],
            cap: '고양이 주먹 = 발바닥 표식 한 명 뒤에 카피 캣이 나타나 침 · 숙이고 오른팔이 빛남 = 바라보는 쪽으로 10m 날림 · 서서 왼팔이 빛남 = 제자리 → 둘이 두 번씩 무작위 → 새 칸 모서리에서 맞은편 모서리를 보면 어느 쪽이든 같은 칸 안에서 끝남 · 맞은 칸의 가로줄 · 세로줄 전체에 충격파 → 닿으면 낙사',
            start: 0,
            steps: [
              '[카피 캣] 네 칸이 복구돼 여덟 칸 · 남은 바닥 끝(예시: 북쪽)에 분신: 새 칸 넷의 자리를 확인.',
              '[기술 전조] D4에게 발바닥 표식(예시): 바깥쪽 새 칸으로 · 나머지는 그 칸의 가로 · 세로줄 밖 남서 칸으로.',
              '[대각 보기] D4는 새 칸 모서리에서 맞은편 모서리를 바라봄: 날아가도 같은 칸 안에 떨어짐.',
              '[고양이 주먹] 분신이 등 뒤에서 날림 + D4 칸의 가로줄 · 세로줄 충격파: 나머지는 다른 줄에서 무사.',
              '[충격] D4가 떨어진 칸이 울려 금이 감: 새 칸 하나에 한 사람만.',
              '[기술 전조] 다음은 D3(예시): 남은 바깥쪽 새 칸으로 · 나머지는 동쪽 줄로 옮김.',
              '[고양이 주먹] 이번에는 제자리: D3 칸의 가로줄 · 세로줄 충격파 → 모두 다른 줄에서 무사.'
            ],
            seq: [
              { s: '분신', cast: '카피 캣', by: BK, mv: S(CELL([-27, 27]), { T1: [27, -27] }), face: 'T1', mk: [] },
              { s: 'D4 표식', cast: '고양이 주먹', by: CP, mv: { D4: [41, -91], T1: [-13, 13], H1: [-41, 13] }, face: 'T1', mk: ['D4'], mkc: TBC },
              { s: '대각', face: 'T1', pface: { D4: 225 }, mk: ['D4'], mkc: TBC },
              { s: '날림', cast: '고양이 주먹', by: CP, bm: { [CP]: { to: [54, -104], leap: 1 } }, face: 'T1', mk: [], kb: { from: [54, -104], d: 50, who: ['D4'], arrow: true } },
              { s: '충격', cast: '충격', by: CP, bm: { [CP]: CPN }, face: 'T1' },
              { s: 'D3 표식', cast: '고양이 주먹', by: CP, mv: S(CELL([27, 27]), { D3: [-41, 91] }), face: 'T1', pface: { D3: 45, D4: null }, mk: ['D3'], mkc: TBC },
              { s: '제자리', cast: '고양이 주먹', by: CP, bm: { [CP]: { to: [-54, 104], leap: 1 } }, face: 'T1', mk: [] }
            ],
            roles: RL(), why: { D3: '바깥쪽 새 칸 담당.', D4: '바깥쪽 새 칸 담당.' },
            sw: { 2: '한 칸의 대각선은 14m라 10m를 날아가도 칸 안에 떨어짐 → 분신의 팔을 보지 않아도 됨.', 3: '충격파는 금이 가게 하지는 않지만 사람을 바닥 밖으로 날려 버림.' },
            kp: ['모서리에서 맞은편 보기', '같은 가로 · 세로줄 금지'] },

          { h: '고양이 주먹 셋째 · 넷째: 근접은 안쪽 새 칸', en: 'Elevate and Eviscerate ×2', cast: '고양이 주먹',
            d: [...D0(), ...STRIP(0), ...CRK([[25, -75], [-25, 75]], 0), { b: CP, xy: CPN, r: 10, c: CPC, look: C0 },
              TE(CP, 'D1', CPN, [-46, -46], 1, 1, TBC), TL([-25, -25], 1, 'safe', 1), ...CROSS([-25, -25], 2), TL([-25, -25], 3, 'bad', 3, { ok: ['D1'], c: ORA }), ...CRK([[-25, -25]], 4),
              TE(CP, 'D2', CPN, [41, 41], 4, 4, TBC), TL([25, 25], 4, 'safe', 4), ...CROSS([25, 25], 5)],
            cap: '대상은 언제나 같은 역할 넷(그림: 딜러) · 원거리와 힐러는 바깥 새 칸 · 근접과 탱커는 보스 옆 안쪽 새 칸 → 나머지는 매번 대상과 가로 · 세로가 겹치지 않는 대각 칸으로',
            start: 0,
            steps: [
              '[고양이 주먹] D1에게 표식(예시): 안쪽 새 칸(북서) 모서리에서 맞은편을 봄 · 나머지는 남동 칸.',
              '[고양이 주먹] 날림이든 제자리든 같은 칸: 가로줄 · 세로줄 충격파는 남동 칸에 닿지 않음.',
              '[충격] D1의 칸에 금이 감: 새 칸은 이제 하나.',
              '[고양이 주먹] 마지막 D2: 남은 안쪽 새 칸(남동)으로 · 나머지는 북서 칸으로 옮김.',
              '[고양이 주먹] D2 칸의 가로줄 · 세로줄 충격파: 북서 칸에서 무사 → T1 체력을 채움.'
            ],
            seq: [
              { s: 'D1 표식', cast: '고양이 주먹', by: CP, bm: { [CP]: CPN }, mv: S(CELL([27, 27]), { D1: [-46, -46] }), face: 'T1', pface: { D1: 135, D3: null }, mk: ['D1'], mkc: TBC },
              { s: '날림', cast: '고양이 주먹', by: CP, bm: { [CP]: { to: [-59, -59], leap: 1 } }, face: 'T1', mk: [], kb: { from: [-59, -59], d: 50, who: ['D1'], arrow: true, wall: false } },
              { s: '충격', cast: '충격', by: CP, bm: { [CP]: CPN }, face: 'T1' },
              { s: 'D2 표식', cast: '고양이 주먹', by: CP, mv: S(CELL([-27, -27]), { D2: [41, 41] }), face: 'T1', pface: { D2: 315, D1: null }, mk: ['D2'], mkc: TBC },
              { s: '제자리', cast: '고양이 주먹', by: CP, bm: { [CP]: { to: [54, 54], leap: 1 } }, face: 'T1', mk: [] }
            ],
            roles: [['안쪽 새 칸', ''], ['안쪽 새 칸', ''], ['바깥 새 칸', ''], ['바깥 새 칸', ''], ['안쪽 새 칸', ''], ['안쪽 새 칸', ''], ['바깥 새 칸', ''], ['바깥 새 칸', '']],
            sw: { 4: '이 동안 보스의 기본 공격이 아픔 → T1은 방어 기술을 나눠 씀.' },
            kp: ['원거리 바깥 · 근접 안쪽'] },

          { h: '꾹꾹이 → 충격파 21m 넉백 = 먼저 복구되는 대각 구석 → 고양이 돌풍', en: 'Biscuit Maker → Shockwave → Grimalkin Gale', cast: '충격파',
            d: [...D0(), ...HOLE([[-75, -75], [-75, -25], [75, 75], [75, 25]], 0, 2), TE(BK, 'T1', C0, [-16, -26], 1, 1, TBC),
              ...HOLE([[75, -75], [75, -25], [-75, 25], [-75, 75]], 0, 4), ...CRK([...OLD4, ...FRESH], 0, 4), ...[[-75, -75], [-75, -25], [75, 75], [75, 25]].map(p => TL(p, 2, 'safe', 4)), ...SPZ(GALE1, 25, 4)],
            cap: '꾹꾹이 두 번 → 충격파 = 가운데에서 21m 넉백(넉백 방지로 막을 수 없음) · 대각으로 마주 보는 구석 네 칸만 먼저 복구됨(빛줄기가 촘촘한 쪽) → 서쪽 조와 동쪽 조가 나뉘어 밀린 뒤 저마다 반지름 5m 산개(고양이 돌풍)',
            start: 0,
            steps: [
              '[꾹꾹이] 두 번 치는 강한 공격: 첫 번째와 같이 시전 중에 T2가 도발.',
              '[기술 전조] 충격파 시전 · 북서 · 남동 구석이 먼저 복구됨(예시): 서쪽 조는 북서 · 동쪽 조는 남동을 등지고 보스에 붙음.',
              '[충격파] 가운데에서 21m 밀려남: 복구된 구석 칸에 떨어짐.',
              '[고양이 돌풍] 저마다 반지름 5m 원 · 바닥 전체 복구: 구석에서 넷씩 흩어짐.'
            ],
            seq: [
              { s: '탱버', cast: '꾹꾹이', by: BK, mv: S(CELL([-27, 27], ['T2', 'H1', 'D1', 'D2', 'H2', 'D3', 'D4']), { T1: [-16, -26] , T2: [16, -26] }), face: 'T1', aggro: { [BK]: 'T1' }, mk: ['T1', 'T2'], mkc: TBC, pface: { D2: null } },
              { s: '구석 확인', cast: '충격파', by: BK, mv: S(NWK, SEK), face: 0, mk: [] },
              { s: '넉백', cast: '충격파', by: BK, face: 0, kb: { from: C0, d: 105, arrow: true } },
              { s: '산개', cast: '고양이 돌풍', by: BK, mv: GALE1, face: 0, mk: R8, mkc: ORA }
            ],
            roles: RL(), sw: { 1: '복구가 먼저 시작되는 구석은 언제나 서로 마주 보는 대각 → 한쪽만 찾으면 됨.', 2: '각도가 조금만 어긋나도 구석 밖으로 떨어짐 → 보스 바로 옆에서 정대각으로.' },
            kp: ['북서 / 남동 · 북동 / 남서', '밀린 뒤 산개'] }
        ] },

      { id: 'ar1s3', name: '도약 분신', color: PUR,
        wake: '도약 기술 둘을 북쪽 · 남쪽 분신에 하나씩 저장 → 뒤에 무작위 순서로 다시 나옴. 「어느 분신 · 어느 쪽 · 어느 손」을 기억.',
        cards: [
          { h: '도약 2연속 손톱 → 북쪽 분신에 저장', en: 'Nine Lives · Leaping One-two Paw · Soulshade', cast: '도약 2연속 손톱',
            d: [...D0(), { te: [C0, JE], c: ORA, sq: 1, gq: 1 }, ZC(JE, 11, 1, 'buf', 1, { c: ORA }), HALF(JE, 270, 1, 'warn'), HALF(JE, 270, 2, 'bad'), HALF(JE, 90, 3, 'warn'), HALF(JE, 90, 4, 'bad'),
              { b: SH, xy: NC, r: 9, c: SHC, sq: 5, look: C0 }, TE(BK, SH, JE, NC, 5, 5, SHC)],
            cap: '아홉 목숨 뒤 · 도약 2연속 손톱 = 줄 끝(10m)으로 옮겨 가 2연속 손톱 · 두 번 사이가 2초 → 끝나면 북쪽 분신이 「어느 쪽으로 뛰었는지 · 어느 손이 먼저인지」를 저장 · 방향은 모두 보스가 보는 쪽 기준',
            start: 0,
            steps: [
              '[기술 전조] 아홉 목숨 뒤 동쪽으로 줄 · 왼손이 빛남(예시): 줄 끝보다 동쪽에 섬.',
              '[도약 2연속 손톱] 동쪽으로 옮겨 가 서쪽 절반을 침: 동쪽에서 무사.',
              '[기술 대비] 곧바로 오른손 차례: 보스를 지나 서쪽으로.',
              '[도약 2연속 손톱] 동쪽 절반이 터짐: 서쪽에서 무사.',
              '[그림자 영혼] 북쪽에 잠든 분신 · 보스와 줄: 「북쪽 = 오른쪽으로 뜀 · 왼손 먼저」로 기억.'
            ],
            seq: [
              { s: '동쪽 줄', cast: '도약 2연속 손톱', by: BK, mv: { T1: [64, -26], T2: [78, -26], D1: [68, -8], D2: [82, -8], H1: [68, 24], H2: [82, 24], D3: [68, 8], D4: [82, 8] }, face: 0, mk: [] },
              { s: '서쪽', cast: '도약 2연속 손톱', by: BK, bm: { [BK]: { to: JE, leap: 1 } }, face: 0 },
              { s: '건너기', mv: WST(50), face: 0 },
              { s: '동쪽', cast: '도약 2연속 손톱', by: BK, face: 0 },
              { s: '북쪽 저장', cast: '그림자 영혼', by: BK, face: 0 }
            ],
            roles: RL(), sw: { 4: '분신은 남쪽을 보고 서므로 분신의 오른쪽은 서쪽 → 나중에 서쪽으로 뜀.' },
            kp: ['북쪽 = 2연속', '뛴 쪽 · 먼저 친 손'] },

          { h: '도약 4연속 손톱 → 남쪽 분신에 저장', en: 'Nine Lives · Leaping Quadruple Crossing · Soulshade', cast: '도약 4연속 손톱',
            d: [...D0({ xy: C0 }), { b: SH, xy: NC, r: 9, c: SHC, look: C0 }, { te: [C0, JW], c: ORA, sq: 1, gq: 1 }, ZC(JW, 11, 1, 'buf', 1, { c: ORA }),
              ...X4(JW, 45, 2, 'bad', 2, { ok: DP }), ...X4(JW, 45, 4, 'bad', 4, { ok: TH }), ...X4(JW, 45, 5, 'bad'),
              { b: SH + '#2', xy: SC0, r: 9, c: SHC, sq: 6, look: C0, nl: 1 }, TE(BK, SH + '#2', JW, SC0, 6, 6, SHC)],
            cap: '다시 아홉 목숨 → 도약 4연속 손톱은 앞에서 한 그대로(딜러 → 탱커 · 힐러 → 십자) → 끝나면 남쪽 분신이 뛴 방향을 저장 · 이때부터 북쪽 · 남쪽 분신이 하나씩 기술을 갖고 있음',
            start: 0,
            steps: [
              '[기술 전조] 아홉 목숨 뒤 서쪽으로 줄(예시): 줄 끝에서 딜러는 대각 안쪽 · 탱커와 힐러는 십자 바깥.',
              '[도약 4연속 손톱] 첫째: 딜러 넷이 대각에서 맞음.',
              '[자리 바꾸기] 짝끼리 교대: 탱커 · 힐러가 대각 안쪽으로 · 딜러는 십자 바깥으로.',
              '[도약 4연속 손톱] 둘째: 탱커 · 힐러 넷이 대각에서 맞음.',
              '[도약 4연속 손톱] 셋째 · 넷째는 같은 대각: 모두 십자에서 피함.',
              '[그림자 영혼] 남쪽에 잠든 분신 · 보스와 줄: 「남쪽 = 왼쪽으로 뜀 · 4연속」으로 기억.'
            ],
            seq: [
              { s: '서쪽 줄', cast: '도약 4연속 손톱', by: BK, bm: { [BK]: C0 }, mv: S(Q1(JW), { H2: [-6, 14.5] }), face: 0, mk: [] },
              { s: '첫째', cast: '도약 4연속 손톱', by: BK, bm: { [BK]: { to: JW, leap: 1 } }, face: 0, mk: DP, mkc: TBC },
              { s: '교대', mv: Q2(JW), face: 0, mk: [] },
              { s: '둘째', cast: '도약 4연속 손톱', by: BK, face: 0, mk: TH, mkc: TBC },
              { s: '셋째 · 넷째', cast: '도약 4연속 손톱', by: BK, mv: Q3(JW, 21, 36), face: 0, mk: [] },
              { s: '남쪽 저장', cast: '그림자 영혼', by: BK, face: 0 }
            ],
            roles: RL(), sw: { 5: '분신은 북쪽을 보고 서므로 분신의 왼쪽은 서쪽 → 나중에 서쪽으로 뜀.' },
            kp: ['남쪽 = 4연속', '뛴 쪽 기억'] },

          { h: '2연속 분신 + 폭풍 가르기: 분신이 뛸 자리에서 넷씩 직선 쉐어', en: 'Soulshade Leaping One-two Paw + Tempestuous Tear', cast: '폭풍 가르기',
            d: [...D0(), { b: SH, xy: NC, r: 9, c: SHC, look: C0 }, { b: SH + '#2', xy: SC0, r: 9, c: SHC, look: C0, nl: 1 }, TE(BK, SH, C0, NC, 1, 2, SHC), ZC(J1, 11, 1, 'buf', 2, { c: ORA }),
              HALF(J1, 90, 2, 'warn'), BQ(J1, [-68, -100], 30, 2, 'warn', 2, { c: GRN }), BQ(J1, [-70, 60], 30, 2, 'warn', 2, { c: GRN }), HALF(J1, 90, 3, 'bad'), BQ(J1, [-68, -100], 30, 3, 'buf', 3, { c: GRN }), BQ(J1, [-70, 60], 30, 3, 'buf', 3, { c: GRN }),
              HALF(J1, 270, 4, 'warn'), HALF(J1, 270, 5, 'bad')],
            cap: '보스가 두 분신 가운데 하나와 줄로 이어지면 그 분신이 깨어남 → 2연속 손톱을 저장한 분신이면 폭풍 가르기(힐러 둘에게 길이 끝까지 · 폭 6m 직선 쉐어)가 함께 옴 → T1은 분신이 뛸 자리로 보스를 옮기고 첫 안전한 쪽에서 앞뒤로 넷씩',
            start: 0,
            steps: [
              '[그림자 영혼] 북쪽 분신과 줄 = 2연속 손톱(예시): T1은 분신이 뛰어갈 북서쪽 징(1번)으로 보스를 옮김.',
              '[기술 전조] 분신의 왼손이 먼저라 동쪽 절반 · 힐러 둘에게 직선 예고: 서쪽 조는 보스 앞 · 동쪽 조는 보스 뒤 · 모두 조금 서쪽.',
              '[폭풍 가르기] 분신이 뛰어 동쪽 절반을 치고 보스가 힐러 둘에게 직선 쉐어: 앞뒤 넷씩 나눠 맞음.',
              '[기술 대비] 곧바로 오른손 차례: 보스를 지나 동쪽으로 건너감.',
              '[도약 2연속 손톱] 분신이 서쪽 절반을 침: 동쪽에서 무사.'
            ],
            seq: [
              { s: '북쪽 줄', cast: '그림자 영혼', by: BK, bm: { [BK]: J1 }, mv: { T1: [-50, -78], H1: [-72, -72], D1: [-74, -40], D3: [-30, -76], T2: [-28, -30], H2: [-46, -22], D2: [-68, -24], D4: [-30, -8] }, face: 'T1', aggro: { [BK]: 'T1' }, mk: [] },
              { s: '앞뒤 넷', cast: '폭풍 가르기', by: BK, mv: { T1: [-59, -72], D1: [-70, -76], H1: [-60, -85], D3: [-73, -90], T2: [-60, -29], D2: [-71, -22], H2: [-61, -14], D4: [-72, -8] }, face: 0, mk: ['H1', 'H2'], mkc: GRN },
              { s: '동쪽 + 쉐어', cast: '폭풍 가르기', by: BK, bm: { [SH]: { to: [-37, -50], leap: 1 } }, face: 0, mk: ['H1', 'H2'], mkc: GRN },
              { s: '건너기', mv: { T1: [-41, -72], D1: [-30, -76], H1: [-40, -86], D3: [-27, -90], T2: [-40, -29], D2: [-29, -22], H2: [-39, -14], D4: [-28, -8] }, face: 0, mk: [] },
              { s: '서쪽', cast: '도약 2연속 손톱', by: SH, face: 0 }
            ],
            roles: [['보스를 1번 징으로', '앞 네 명'], ['뒤 네 명', ''], ['직선 = 앞', ''], ['직선 = 뒤', ''], ['앞 네 명', ''], ['뒤 네 명', ''], ['앞 네 명', ''], ['뒤 네 명', '']],
            sw: { 0: '보스 자리와 분신이 치는 자리가 같아야 근접이 떨어지지 않고 계속 공격할 수 있음.', 1: '정면 한가운데에 서면 절반 장판에 걸림 → 안전한 쪽으로 반 걸음.' },
            kp: ['앞 = 서쪽 조 · 뒤 = 동쪽 조', '맞자마자 건너기'] },

          { h: '4연속 분신 + 손톱 갈기: 표식 넷은 밖 · 나머지가 안에서 유도', en: 'Soulshade Leaping Quadruple Crossing + Nailchipper', cast: '손톱 갈기',
            d: [...D0({ xy: J1 }), { b: SH, xy: SC0, r: 9, c: SHC, look: C0 }, TE(BK, SH, J1, SC0, 1, 1, SHC), ZC(J4, 11, 1, 'buf', 2, { c: ORA }),
              ...X4(J4, 45, 3, 'bad', 3, { ok: DP }), ...TH.map(r => ON(r, r === 'H2' ? [-6, 64.5] : SHIFT(CRS(44), J4)[r], 25, 3, 'bad', 3, { ok: [r], c: ORA })), ...X4(J4, 45, 5, 'bad', 5, { ok: TH }), ...X4(J4, 45, 6, 'warn'), ...X4(J4, 45, 7, 'bad'), ...DP.map(r => ON(r, NLP[r], 25, 7, 'bad', 7, { ok: [r], c: ORA }))],
            cap: '4연속 손톱을 저장한 분신이면 손톱 갈기가 함께 옴 = 한 역할 넷에게 주황 표식(반지름 5m · 첫째 부채꼴과 함께) → 다른 역할 넷에게 표식(넷째 부채꼴과 함께) → 표식이 없는 넷이 먼저 대각 안쪽에서 부채꼴을 맞고, 표식을 받은 넷은 십자 바깥 끝',
            start: 0,
            steps: [
              '[그림자 영혼] 남쪽 분신과 줄 = 4연속 손톱(예시): T1은 분신이 뛰어갈 남서쪽 징(4번)으로 보스를 옮김.',
              '[손톱 갈기] 탱커 · 힐러에게 주황 표식(예시): 십자 바깥 끝으로 · 표식 없는 딜러는 대각 안쪽으로.',
              '[도약 4연속 손톱] 분신의 첫째와 첫 손톱 갈기가 함께 터짐: 딜러는 부채꼴 · 탱커와 힐러는 자기 원.',
              '[자리 바꾸기] 탱커 · 힐러가 대각 안쪽으로 · 딜러는 십자 바깥 끝으로: 이번에는 딜러에게 주황 표식.',
              '[도약 4연속 손톱] 둘째: 탱커 · 힐러 넷이 대각에서 맞음.',
              '[기술 대비] 셋째 · 넷째는 대각: 탱커 · 힐러는 십자 안쪽 · 표식 있는 딜러는 십자 바깥 끝.',
              '[손톱 갈기] 넷째 부채꼴과 함께 딜러의 원(반지름 5m)이 터짐: 안쪽과 떨어져 있어 무사.'
            ],
            seq: [
              { s: '남쪽 줄', cast: '그림자 영혼', by: BK, bm: { [BK]: J4 }, mv: { T1: [-50, 24], T2: [-30, 30], D1: [-72, 60], D2: [-30, 66], H1: [-76, 40], H2: [-20, 48], D3: [-66, 26], D4: [-50, 80] }, face: 'T1', aggro: { [BK]: 'T1' }, mk: [] },
              { s: '탱힐 표식', cast: '손톱 갈기', by: BK, mv: S(Q1(J4), { H2: [-6, 64.5] }), face: 0, mk: TH, mkc: ORA },
              { s: '첫째', cast: '도약 4연속 손톱', by: SH, bm: { [SH]: { to: [-44, 50], leap: 1 }, [BK]: [-56, 50] }, face: 0, mk: TH, mkc: ORA },
              { s: '교대', mv: Q2(J4), face: 0, mk: DP, mkc: ORA },
              { s: '둘째', cast: '도약 4연속 손톱', by: SH, face: 0, mk: DP, mkc: ORA },
              { s: '십자', cast: '도약 4연속 손톱', by: SH, mv: NLP, face: 0, mk: DP, mkc: ORA },
              { s: '넷째 + 원', cast: '손톱 갈기', by: BK, face: 0, mk: DP, mkc: ORA }
            ],
            roles: [['보스를 4번 징으로', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '딜러에게 먼저 표식이 뜨면 순서가 뒤집힘 → 탱커 · 힐러가 먼저 대각 안쪽.', 6: '원과 원이 겹치면 마법 저항이 떨어진 채 두 번 맞아 쓰러짐.' },
            kp: ['표식 = 십자 끝', '표식 없음 = 먼저 유도'] }
        ] },

      { id: 'ar1s4', name: '생쥐 몰이 2 · 손톱 세례', color: TBC,
        wake: '피묻은 손톱자국 뒤 생쥐 몰이가 한 번 더 · 이번 고양이 주먹 대상은 처음과 반대 역할.',
        cards: [
          { h: '고양이 주먹 + 그림자 드리우기 = 나머지 일곱이 직선 쉐어', en: 'Copycat · Elevate and Eviscerate + Overshadow', cast: '그림자 드리우기',
            d: [...D0(), ...STRIP(1), { b: CP, xy: CPN, r: 10, c: CPC, sq: 1, look: C0 }, TE(CP, 'H1', CPN, [41, -91], 2, 2, TBC), TL([25, -75], 2, 'safe', 2),
              BQ(C0, [-100, 100], 25, 2, 'warn', 2, { c: GRN }), BQ(C0, [-100, 100], 25, 3, 'buf', 3, { c: GRN }), ...CROSS([25, -75], 3), TL([25, -75], 4, 'bad', 4, { ok: ['H1'], c: ORA }), ...CRK([[25, -75]], 5)],
            cap: '생쥐 몰이(두 번째)도 처음과 같은 방법으로 여덟 칸 → 카피 캣의 고양이 주먹 네 번(처음과 반대 역할) · 보스는 매번 그림자 드리우기나 손톱 분리 가운데 하나(둘씩 · 무작위 순서) → 그림자 드리우기 = 폭 5m 직선 쉐어를 주먹 대상을 뺀 일곱이',
            start: 0,
            steps: [
              '[카피 캣] 생쥐 몰이 뒤 다시 두 줄 여덟 칸 · 새 칸 넷: 북쪽 끝(예시)에 분신.',
              '[기술 전조] H1에게 발바닥 표식 · 보스는 D4 쪽 직선 예고(예시): H1은 바깥 새 칸 · 나머지 일곱은 남서 칸에 한 줄.',
              '[그림자 드리우기] 주먹과 거의 함께 직선 쉐어: 일곱이 나눠 맞고 가로줄 · 세로줄 충격파도 피함.',
              '[충격] H1의 칸에 금이 감: 다음 표식을 확인하며 체력을 채움.',
              '[카피 캣] 네 번이 끝날 때까지: 대상은 새 칸 · 나머지는 매번 대각 칸에서 보스 기술을 처리.'
            ],
            seq: [
              { s: '두 줄 바닥', cast: '카피 캣', by: BK, bm: { [BK]: C0 }, mv: S(CELL([-27, 27]), { T1: [-13, 13], H1: [-41, 13] }), face: 'T1', mk: [] },
              { s: 'H1 · 직선', cast: '그림자 드리우기', by: BK, mv: S({ H1: [41, -91] }, GO(['T1', 'T2', 'D1', 'D2', 'H2', 'D3', 'D4'], [P(225, 21), P(214, 34), P(236, 34), P(217, 47), P(233, 47), P(219, 60), P(231, 60)])), face: 225, pface: { H1: 225 }, mk: ['H1', 'D4'], mkc: { H1: TBC, D4: GRN } },
              { s: '쉐어 + 주먹', cast: '그림자 드리우기', by: BK, bm: { [CP]: { to: [54, -104], leap: 1 } }, face: 225, mk: ['D4'], mkc: GRN },
              { s: '충격', cast: '충격', by: CP, bm: { [CP]: CPN }, face: 225, mk: [] },
              { s: '세 번 더', mv: S(CELL([27, 27]), { H1: [36, -64] }), face: 'T1', pface: { H1: null }, mk: ['T1', 'T2', 'H2'], mkc: TBC }
            ],
            roles: RL(), sw: { 1: '주먹 대상은 쉐어에 들어가지 않음 → 일곱 명분 경감이 필요.' },
            kp: ['대상 = 새 칸', '일곱 = 대각 칸 한 줄'] },

          { h: '고양이 주먹 + 손톱 분리 = 역할끼리 부채꼴', en: 'Elevate and Eviscerate + Splintering Nails', cast: '손톱 분리',
            d: [...D0(), ...STRIP(0), ...CRK([[25, -75]], 0), { b: CP, xy: CPN, r: 10, c: CPC, look: C0 }, TE(CP, 'T1', CPN, [-41, -41], 1, 1, TBC), TL([-25, -25], 1, 'safe', 1),
              ...[169, 135, 101].map(a => CN(C0, a, 50, 1, 'warn', 1, { c: SKY })), CN(C0, 169, 50, 2, 'buf', 2, { c: '#4a8ae8' }), CN(C0, 135, 50, 2, 'buf', 2, { c: GRN }), CN(C0, 101, 50, 2, 'buf', 2, { c: TBC }), ...CROSS([-25, -25], 2), TL([-25, -25], 3, 'bad', 3, { ok: ['T1'], c: ORA }), ...CRK([[-25, -25]], 4)],
            cap: '손톱 분리 = 탱커 · 힐러 · 딜러 역할마다 한 명 쪽으로 부채꼴 → 맞으면 참격 저항이 떨어져 두 부채꼴에 걸리면 쓰러짐 → 안전한 칸에서 보스를 보고 왼쪽부터 탱커 · 힐러 · 딜러로 벌려 섬(주먹 대상은 빠짐)',
            start: 0,
            steps: [
              '[기술 전조] T1에게 발바닥 표식 · 보스는 손톱 분리(예시): T1은 안쪽 새 칸 · 나머지는 남동 칸에서 왼쪽부터 탱커 · 힐러 · 딜러.',
              '[손톱 분리] 역할마다 부채꼴 하나씩: 같은 역할끼리만 나눠 맞음 · 충격파 줄도 피함.',
              '[충격] T1의 칸에 금이 감: 새 칸이 다 쓰이면 고양이 주먹 네 번이 끝남.',
              '[꾹꾹이] 네 번이 끝나면 바로 두 번 치는 강한 공격: 시전 중에 T2가 도발.'
            ],
            seq: [
              { s: 'T1 · 부채꼴', cast: '손톱 분리', by: BK, bm: { [CP]: CPN }, mv: { T1: [-41, -41], T2: P(169, 38), H1: P(141, 34), H2: P(129, 34), D1: P(108, 25), D2: P(94, 25), D3: P(106, 40), D4: P(95, 40) }, face: 135, pface: { T1: 135 }, mk: ['T1'], mkc: TBC },
              { s: '역할 부채꼴', cast: '손톱 분리', by: BK, bm: { [CP]: { to: [-54, -54], leap: 1 } }, face: 135, mk: [] },
              { s: '충격', cast: '충격', by: CP, bm: { [CP]: CPN }, face: 135 },
              { s: '탱버', cast: '꾹꾹이', by: BK, mv: S(CELL([27, 27], ['H1', 'H2', 'D1', 'D2', 'D3', 'D4']), { T1: [-16, -26], T2: [16, -26] }), face: 'T1', aggro: { [BK]: 'T1' }, mk: ['T1', 'T2'], mkc: TBC, pface: { T1: null } }
            ],
            roles: [['표식 = 안쪽 새 칸', '아니면 왼쪽'], ['표식 = 안쪽 새 칸', '아니면 왼쪽'], ['표식 = 바깥 새 칸', '아니면 가운데'], ['표식 = 바깥 새 칸', '아니면 가운데'], ['오른쪽', ''], ['오른쪽', ''], ['오른쪽', ''], ['오른쪽', '']],
            sw: { 0: '세 역할이 45도쯤 벌어져야 서로의 부채꼴에 안 걸림 → 탱커는 세로줄 끝 · 딜러는 가로줄 끝.' },
            kp: ['왼쪽부터 탱 · 힐 · 딜'] },

          { h: '충격파 · 고양이 돌풍 두 번째 = 반대쪽 대각일 수도 있음', en: 'Shockwave → Grimalkin Gale', cast: '충격파',
            d: [...D0(), ...HOLE([[75, -75], [75, -25], [-75, 25], [-75, 75]], 0, 1), ...HOLE([[-75, -75], [-75, -25], [75, 25], [75, 75]], 0, 3), ...CRK([...OLD4, ...FRESH], 0, 3), ...[[75, -75], [75, -25], [-75, 25], [-75, 75]].map(p => TL(p, 1, 'safe', 3)), ...SPZ(GALE2, 25, 3)],
            cap: '처음과 같은 21m 넉백 → 이번 그림은 북동 · 남서 구석이 먼저 복구되는 예시 → 서쪽 조는 남서 · 동쪽 조는 북동 → 밀린 뒤 저마다 반지름 5m 산개',
            start: 0,
            steps: [
              '[충격파] 북동 · 남서 구석이 먼저 복구됨(예시): 서쪽 조는 남서 · 동쪽 조는 북동을 등지고 보스에 붙음.',
              '[충격파] 가운데에서 21m 밀려남: 복구된 구석 칸에 떨어짐.',
              '[고양이 돌풍] 저마다 반지름 5m 원 · 바닥 전체 복구: 구석에서 넷씩 흩어짐.'
            ],
            seq: [
              { s: '구석 확인', cast: '충격파', by: BK, mv: S(NEK, SWK), face: 0, mk: [] },
              { s: '넉백', cast: '충격파', by: BK, face: 0, kb: { from: C0, d: 105, arrow: true } },
              { s: '산개', cast: '고양이 돌풍', by: BK, mv: GALE2, face: 0, mk: R8, mkc: ORA }
            ],
            roles: RL(), sw: { 0: '서쪽 조는 언제나 서쪽 구석 · 동쪽 조는 언제나 동쪽 구석 → 북인지 남인지만 고름.' },
            kp: ['서쪽 조 = 서쪽 구석'] },

          { h: '손톱 세례 첫째 · 둘째: 줄 = 근접 → 탱커 · 쉐어 = 안 · 밖', en: 'Raining Cats 1 · 2', cast: '손톱 세례',
            d: [...D0(), TE(BK, 'D1', C0, P(315, 40), 1, 3, TBC), TE(BK, 'D2', C0, P(45, 40), 1, 3, TBC), CN(C0, 315, 70, 1, 'warn'), CN(C0, 45, 70, 1, 'warn'), CN(C0, 315, 70, 2, 'bad', 2, { ok: ['D1'] }), CN(C0, 45, 70, 2, 'bad', 2, { ok: ['D2'] }), ZC([0, 26], 20, 2, 'buf', 2, { c: GRN }), ZC([0, 82], 20, 2, 'buf', 2, { c: SKY }),
              TE(BK, 'T1', C0, P(315, 40), 3, 99, TBC), TE(BK, 'T2', C0, P(45, 40), 3, 99, TBC), CN(C0, 315, 70, 4, 'bad', 4, { ok: ['T1'] }), CN(C0, 45, 70, 4, 'bad', 4, { ok: ['T2'] }), ZC([0, 26], 20, 4, 'buf', 4, { c: GRN }), ZC([0, 82], 20, 4, 'buf', 4, { c: SKY })],
            cap: '손톱 세례 = 네 번 되풀이 · 줄 이어진 둘 쪽으로 큰 부채꼴(맞으면 참격 저항 감소 → 같은 사람이 연달아 받을 수 없음) + 보스와 가장 가까운 사람 · 가장 먼 사람에게 반지름 4m 쉐어(셋씩) → 줄은 북서 · 북동, 쉐어는 남쪽 안 · 바깥',
            start: 0,
            steps: [
              '[손톱 세례] 줄 두 개: D1이 북서쪽 · D2가 북동쪽에서 줄을 받음 · T1 · H1 · D3은 남쪽 발밑 · T2 · H2 · D4는 남쪽 끝.',
              '[손톱 세례] 첫째: 부채꼴은 D1 · D2 혼자씩 · 가까운 쉐어와 먼 쉐어를 셋씩 나눠 맞음.',
              '[줄 교대] T1이 D1의 줄 · T2가 D2의 줄을 가로챔: D1 · D2는 남쪽 발밑으로 · D3은 남쪽 끝으로.',
              '[손톱 세례] 둘째: 부채꼴은 두 탱커 · 가까운 쉐어 H1 · D1 · D2 · 먼 쉐어 H2 · D3 · D4.'
            ],
            seq: [
              { s: '근접 줄', cast: '손톱 세례', by: BK, mv: { D1: P(315, 40), D2: P(45, 40), T1: [-9, 19], H1: [9, 19], D3: [0, 32], T2: [-9, 78], H2: [9, 78], D4: [0, 90] }, face: 0, mk: ['D1', 'D2'], mkc: TBC },
              { s: '첫째', cast: '손톱 세례', by: BK, face: 0, mk: ['D1', 'D2'], mkc: TBC },
              { s: '줄 교대', mv: { T1: P(315, 40), T2: [[46, 40], P(45, 40)], D1: [[-40, 0], [-9, 19]], D2: [[40, 0], [0, 33]], H1: [9, 19], D3: [-9, 78] }, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '둘째', cast: '손톱 세례', by: BK, face: 0, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['첫째 = 안 쉐어', '둘째 = 북서 줄'], ['첫째 = 밖 쉐어', '둘째 = 북동 줄'], ['안 쉐어', ''], ['밖 쉐어', ''], ['첫째 = 북서 줄', '둘째 = 안 쉐어'], ['첫째 = 북동 줄', '둘째 = 안 쉐어'], ['첫째 = 안 쉐어', '둘째 = 밖 쉐어'], ['밖 쉐어', '']],
            sw: { 2: '줄은 보스와 줄 주인 사이로 지나가면 옮겨 받음 → 겹치듯 서로 스쳐 지나감.' },
            kp: ['줄: 근접 → 탱커', '쉐어: 셋씩 안 · 밖'] },

          { h: '손톱 세례 셋째 · 넷째: 두 탱커 무적으로 줄 + 쉐어 모두 받기', en: 'Raining Cats 3 · 4 (invulnerability)', cast: '손톱 세례',
            d: [...D0(), TE(BK, 'T1', C0, P(315, 17), 1, 99, TBC), TE(BK, 'T2', C0, P(45, 122), 1, 99, TBC), CN(C0, 315, 70, 2, 'bad', 2, { ok: ['T1'] }), CN(C0, 45, 70, 2, 'bad', 2, { ok: ['T2'] }), ON('T1', P(315, 17), 20, 2, 'buf', 2, { c: GRN }), ON('T2', P(45, 122), 20, 2, 'buf', 2, { c: SKY }), CN(C0, 315, 70, 3, 'bad', 3, { ok: ['T1'] }), CN(C0, 45, 70, 3, 'bad', 3, { ok: ['T2'] }), ON('T1', P(315, 17), 20, 3, 'buf', 3, { c: GRN }), ON('T2', P(45, 122), 20, 3, 'buf', 3, { c: SKY })],
            cap: '셋째 · 넷째 = 두 탱커가 줄을 그대로 쥔 채 무적 → T1은 보스 발밑(가장 가까움) · T2는 북동 끝(가장 멂) → 줄 부채꼴과 쉐어를 모두 혼자 받음 · 나머지 여섯은 남쪽 보스 둘레 선에서 공격만',
            start: 0,
            steps: [
              '[무적] 두 탱커가 줄을 쥔 채 무적 기술: T1은 보스 발밑 북서 · T2는 북동쪽 끝 · 나머지는 남쪽 보스 둘레.',
              '[손톱 세례] 셋째: 줄 부채꼴 + 가까운 쉐어는 T1 · 줄 부채꼴 + 먼 쉐어는 T2가 무적으로 받음.',
              '[손톱 세례] 넷째: 6초 뒤 같은 자리에서 한 번 더 · 끝나자마자 힐러는 두 탱커를 회복.'
            ],
            seq: [
              { s: '무적 자리', cast: '손톱 세례', by: BK, mv: { T1: P(315, 17), T2: P(45, 122), D1: [-24, 16], D2: [24, 16], H1: [-14, 32], H2: [14, 32], D3: [-30, 32], D4: [30, 32] }, face: 0, mk: ['T1', 'T2'], mkc: '#f0c040' },
              { s: '셋째', cast: '손톱 세례', by: BK, face: 0, mk: ['T1', 'T2'], mkc: '#f0c040' },
              { s: '넷째', cast: '손톱 세례', by: BK, face: 0, mk: ['T1', 'T2'], mkc: '#f0c040', tint: FLASH }
            ],
            roles: [['무적 · 가장 가깝게', ''], ['무적 · 가장 멀게', ''], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['남쪽 보스 둘레', ''], ['남쪽 보스 둘레', ''], ['남쪽 보스 둘레', ''], ['남쪽 보스 둘레', '']],
            sw: { 0: '셋째 직전에 켜면 6초 뒤 넷째까지 이어짐 → 무적 길이가 짧은 직업은 켜는 때를 미리 맞춤.' },
            kp: ['T1 가깝게 · T2 멀게', '나머지는 중간 거리'] },

          { h: '카피 캣의 고양이 우다다 여섯 번 → 곧바로 2연속 손톱', en: 'Copycat · Predaceous Pounce → One-two Paw', cast: '카피 캣',
            d: [...D0(), { b: CP, xy: PATHB[0], r: 10, c: CPC, sq: 1, gq: 5, out: 'fade', look: C0 }, ...RUN(PATHC, 1, 'warn', 3, 0, 1), ...RUN(PATHC, 1, 'warn', 2, 1, 99, 0.13), ...RUN(PATHB, 3, 'bad', 3, 0, 1), ...RUN(PATHC, 4, 'warn', 4, 1, 99, 0.14), ...RUN(PATHC, 5, 'bad', 5, 1, 99, 0.14),
              HALF(C0, 270, 6, 'bad'), HALF(C0, 90, 7, 'bad')],
            cap: '분신이 여섯 번 돌진(길 폭 6m · 원 반지름 11m) · 마지막 돌진과 거의 함께 보스가 가운데에서 2연속 손톱 → 첫 원이 터진 구석에서 피한 뒤 보스 손을 보고 바로 움직임 · 여기까지 오기 전에 처치하는 것이 보통 · 그림의 길은 예시',
            start: 0,
            steps: [
              '[카피 캣] 북쪽 바깥(예시)에 분신 · 발자국 길과 원 여섯 번 예고: 첫 원이 남동쪽인 것을 기억.',
              '[기술 대비] 첫 원 바로 북쪽 옆으로 모임: 아직 안으로 들어가지 않음.',
              '[고양이 우다다] 분신의 첫 돌진과 첫 원이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 방금 터진 남동쪽 구석으로 들어감: 보스는 벌써 2연속 손톱을 시전 중.',
              '[고양이 우다다] 남은 다섯 번이 차례로 터짐: 구석에서 보스의 빛나는 손을 확인.',
              '[2연속 손톱] 왼손이 먼저(예시)라 서쪽 절반이 터짐: 동쪽에서 무사.',
              '[2연속 손톱] 서쪽으로 건너간 뒤 동쪽 절반이 터짐: 바로 남은 체력에 집중.'
            ],
            seq: [
              { s: '분신 전조', cast: '카피 캣', by: BK, mv: HOME, face: 0, mk: [] },
              { s: '첫 원 옆', mv: FLIP(WAIT), face: 0 },
              { s: '1번째', cast: '고양이 우다다', by: CP, dash: { [CP]: { to: PATHB[1], t: 0.3 } }, face: 0 },
              { s: '안으로', cast: '2연속 손톱', by: BK, mv: FLIP(INTO), face: 0 },
              { s: '2~6번째', cast: '고양이 우다다', by: CP, dash: { [CP]: PATHC.slice(2).map((to, i) => ({ to, t: 0.1 + i * 0.14 })) }, face: 0 },
              { s: '서쪽', cast: '2연속 손톱', by: BK, mv: EST(), face: 0 },
              { s: '동쪽', cast: '2연속 손톱', by: BK, mv: WST(), face: 0 }
            ],
            roles: RL(), sw: { 4: '마지막 돌진이 끝나고 1초쯤 뒤에 첫 절반이 터짐 → 손을 미리 봐 두지 않으면 늦음.' },
            kp: ['구석 → 보스 손 확인'] },

          { h: '격노 = 생쥐 몰이로 모든 칸이 부서짐 → 10:02 전에 처치', en: 'Mouser (enrage)', cast: '생쥐 몰이',
            d: [...D0(), ...HITS(GRID.filter(p => p[0] !== 25), 2, 'bad', 4), ...CRK(GRID, 3)],
            cap: '마지막 생쥐 몰이는 네 칸씩 여덟 번 → 열여섯 칸이 모두 두 번 맞아 부서짐 → 시전(8초)과 부서지는 동안이 마지막 기회 · 전멸은 전투 시작 뒤 약 10분 2초',
            start: 0,
            steps: [
              '[생쥐 몰이] 마지막 시전(8초): 남은 광역 강화와 큰 기술을 모두 씀.',
              '[생쥐 몰이] 네 칸씩 끊임없이 내려찍음: 금이 덜 간 칸을 따라 움직이며 계속 공격.',
              '[격노] 모든 칸이 한 번 더 맞으면 바닥이 사라짐: 그 전에 처치.'
            ],
            seq: [
              { s: '마지막 시전', cast: '생쥐 몰이', by: BK, mv: HOME, face: 'T1', tg: TGT(BK), mk: [] },
              { s: '네 칸씩', cast: '생쥐 몰이', by: BK, mv: S(CELL([27, 27]), { T1: [27, -27] }), face: 'T1', tint: { c: '#c02030', a: 0.14 } },
              { s: '격노', cast: '생쥐 몰이', by: BK, face: 'T1', tint: { c: '#c02030', a: 0.26 }, tg: TGT(BK) }
            ],
            roles: RL(), kp: ['10:02 전 처치'] }
        ] }
    ])),
    GL: [
      ['4연속 손톱', '누가 먼저?', '딜러 → 탱커 · 힐러 → 모두 십자.'],
      ['그림자 영혼 둘', '어디로?', '두 분신이 먼저 치는 손의 반대쪽이 겹치는 곳 → 맞은편.'],
      ['이중 · 사중', '몇 명씩?', '이중 = 넷씩 · 사중 = 둘씩.'],
      ['고양이 주먹', '어디서 어디를?', '새 칸 모서리에서 맞은편 모서리.'],
      ['충격파', '어느 구석?', '먼저 복구되는 대각 · 서쪽 조는 서쪽.'],
      ['깨어난 분신', '어디로 끌어?', '분신이 뛸 자리의 숫자 징.'],
      ['손톱 분리', '순서는?', '보스를 보고 왼쪽부터 탱 · 힐 · 딜.'],
      ['손톱 세례', '줄은 누가?', '근접 → 탱커 → 탱커 무적 두 번.']
    ],
    EV: [
      ['ar1s0', 14, '4연속 손톱', 'big', null, 1, 2],
      ['ar1s0', 32, '꾹꾹이', 'tb', 'T1', 2, 2],
      ['ar1s1', 88, '이중 · 사중 할퀴기', 'stack', null, 1, 4],
      ['ar1s1', 102, '도약 4연속 손톱', 'big', null, 2, 2],
      ['ar1s1', 122, '피묻은 손톱자국', 'aoe', null, 2, 7],
      ['ar1s2', 224, '꾹꾹이', 'tb', 'T1', 3, 1],
      ['ar1s2', 236, '충격파', 'kb', null, 3, 3],
      ['ar1s2', 240, '고양이 돌풍', 'aoe', null, 3, 4],
      ['ar1s3', 285, '도약 4연속 손톱', 'big', null, 1, 2],
      ['ar1s3', 324, '폭풍 가르기', 'stack', null, 2, 3],
      ['ar1s3', 350, '손톱 갈기', 'big', null, 3, 3],
      ['ar1s4', 370, '피묻은 손톱자국', 'aoe', null, null, 0],
      ['ar1s4', 429, '그림자 드리우기', 'stack', null, 0, 3],
      ['ar1s4', 476, '꾹꾹이', 'tb', 'T1', 1, 4],
      ['ar1s4', 491, '충격파', 'kb', null, 2, 2],
      ['ar1s4', 494, '고양이 돌풍', 'aoe', null, 2, 3],
      ['ar1s4', 514, '손톱 세례 1', 'big', null, 3, 2],
      ['ar1s4', 520, '손톱 세례 2', 'big', 'T1', 3, 4],
      ['ar1s4', 526, '손톱 세례 3', 'tb', 'T1', 4, 2],
      ['ar1s4', 532, '손톱 세례 4', 'tb', 'T1', 4, 3]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '라이트헤비급(영웅) 1 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 986 아르카디아 선수권: 라이트헤비급(영웅) 1 · 블랙 캣(BNpcName 12686) · 카피 캣(13071) · 그림자 영혼(13072) · 아홉 목숨 디버프(Status 3931) · 피묻은 손톱자국(9494) · 4연속 손톱(943C~9440) · 꾹꾹이(9495 · 9496) · 아홉 목숨(9461) · 2연속 손톱(9436~943B · 분신 9464~9469) · 그림자 영혼(9462) · 사중 할퀴기(945E 4m · 분신 9480) · 이중 할퀴기(9460 5m · 분신 9482) · 도약 4연속 손톱(9457~945C · 982F · 분신 9479~947E · 9853) · 생쥐 몰이(9441 · 9444 · 94A5 · 94A6 10m 칸 · 격노 9B8E) · 카피 캣(9445) · 고양이 주먹(9446 · 9447 날림 · 9448 · 9449 제자리) · 충격(9953 · 9954) · 충격파(944A 십자 폭 10m · 944C 넉백) · 고양이 돌풍(9B84 5m) · 도약 2연속 손톱(944D~9456 · 분신 946F~9478) · 폭풍 가르기(9484 폭 6m) · 손톱 갈기(9486 5m) · 그림자 드리우기(9498 폭 5m) · 손톱 분리(949A) · 손톱 세례(9ABB~9ABD · 949D · 949F 4m) · 고양이 우다다(948A~9493 · 9AD0 · 9AD1 전조 · 9966 폭 6m · 9489 11m).'
      + ' 자료: 영문 위키(영웅 · 처리) · 공개 타임라인(cactbot r1s) · 공개 모듈(BossmodReborn M01S: 부채꼴 45도 · 넉백 21m · 도약 10m · 칸 순서 3×8 + 2×2) · 한국 공략 시트(시각 · 딜러 먼저 대각 유도 · 넷씩 조 서/동 · 남서 · 남동 칸 · 역할 부채꼴 순서 · 손톱 세례 근접 → 탱커 → 무적) · 일본 공략 글(분신이 뛰는 숫자 징 · 2인 짝 · 손톱 갈기 순서).'
      + ' 자료끼리 다른 것: 4연속 손톱은 한국 시트 · 영문 = 딜러 먼저 대각, 일본 = 탱커 · 힐러 먼저 십자 → 한국 쪽을 따름 · 손톱 분리 순서는 한국 시트 · 영문 = 탱 · 힐 · 딜, 일본 = 탱 · 딜 · 힐 → 한국 쪽을 따름 · 손톱 세례 첫째 줄은 한국 · 영문 = 근접, 일본 = 탱커 → 한국 쪽을 따름 · 생쥐 몰이는 위키 「두 칸씩 열 번」, 모듈 「세 칸씩 여덟 번 + 두 칸씩 두 번」 → 부서지는 칸 수(12)가 맞는 모듈 쪽.'
      + ' 확인 못 함: 손톱 세례 · 손톱 분리 부채꼴의 정확한 각도(모듈도 추정값 70도 · 50도라 그림도 같은 값) · 처음 두 분신과 북쪽 · 남쪽 분신이 서는 정확한 거리 · 2인 짝 자리의 한국 글(일본 자리를 씀) · 생쥐 몰이 두 가지 순서의 칸 목록 · 고양이 우다다의 정확한 길 · 외생기 표의 시각은 공개 타임라인과 한국 시트를 맞춘 값(앞뒤 1~2초) · 분신 둘이 깨어나는 순서는 무작위(그림은 북쪽 먼저).'
      + ' 엔진 바람: 바닥 칸이 금 가고 부서져 떨어지는 모습 · 보스와 분신의 빛나는 손 · 머리 위 발바닥 표식 그림 · 무적 상태 표시.'
  });
})();
