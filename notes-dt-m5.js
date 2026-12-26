/* notes-dt-m5.js — 아르카디아 선수권: 크루저급 1 + 크루저급(영웅) 1 (댄싱 그린)
 * 열쇠 arc1 · arcs1 · 페이즈 ar5n0~ar5n3 · ar5s0~ar5s7 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1019 · 1020 · BNpcName 13778 댄싱 그린 · 13779 개구리 댄서 · 13780 집중 조명
 *       · Action A6C6~A720 · A721~A784 · A370 · A390~A395 · A4D5~A4E1 · 93C2~93C5 · 9BDC · 9BDD · 9BE4 · 9A30 · 9A32~9A36 한글 이름 · 범위 · Status 4459~4464 · 4471 · 4472)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r5n · r5s) · 공개 모듈(BossmodReborn M05N · M05S 크기 · 조명 자리 · 안전 줄) · 한국 공략 시트(시각 · 자리 그림) · 일본 공략 글(처리)
 * 지형: 한 변 40m 네모(5m 칸 8 × 8) · 바깥 테두리에 닿으면 사망 → 1m = 5 · 칸 하나 = 25.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const DG = '댄싱 그린', DGC = '#7a4ac8', FG = '개구리 댄서', FGC = '#6aa83a', LT = '집중 조명', LTC = '#e8c848';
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
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; const q = LAST(z.a || z.xy); return !!q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 14; });
    if (hit) { if (o.gq >= n) { delete o.gq; delete o.out; } else o.gq++; } }); };
  // 카드 마무리(모든 카드에 한 번): ① 걷는 길이 보스 · 쫄 몸(r 7 이상)을 뚫으면(들어가는 집중 조명은 빼고) 둘레를 돌아가는 경로점을 넣음 ② 경기장 밖으로 넘치는 장판은 clip:1 로 자름(사람을 따라다니는 원은 그 장면의 사람 자리에서)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) || (v[0] && v[0].at) ? v.map(x => pts(x)[0]) : [v.pol ? P(v[0], v[1]) : v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - (A.w || 64), Math.abs(p[1]) - (A.h || 96)) : Math.hypot(p[0], p[1]) - 100;
      const U = d.filter(o => o && o.b && (o.r || 11) >= 7 && !o.on && !String(o.b).startsWith(LT) && end(o)).map(o => ({ n: String(o.b), p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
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
  // 여러 장면에 걸친 장판은 장면마다 하나씩(gq 장면 끝에 작아지며 사라지므로)
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d = c.d.flatMap(o => o && o.z && o.k !== 'warn' && !o.env && !o.hole && o.gq > o.sq && o.gq < 90 ? Array.from({ length: Math.min(o.gq, n) - o.sq + 1 }, (_, i) => Object.assign({}, o, { sq: o.sq + i, gq: o.sq + i })) : [o]); c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };



  /* ---- 바닥 · 보스 · 징 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 8 };
  // 징(한국 파티): A~D = 칸 하나 반 안쪽 · 1~4 = 모서리에서 둘째 칸
  const MKS = [{ m: 'A', xy: [0, -37.5] }, { m: 'B', xy: [37.5, 0] }, { m: 'C', xy: [0, 37.5] }, { m: 'D', xy: [-37.5, 0] }, { m: '1', xy: [-62.5, -62.5] }, { m: '2', xy: [62.5, -62.5] }, { m: '3', xy: [62.5, 62.5] }, { m: '4', xy: [-62.5, 62.5] }];
  const D0 = (o = {}) => [SQ, Object.assign({ b: DG, xy: C0, r: 11, c: DGC }, o), ...MKS];
  const HOME = { T1: [0, -26], T2: [20, -24], D1: [-24, 16], D2: [24, 16], H1: [-34, 40], H2: [34, 40], D3: [-12, 50], D4: [12, 50] };

  /* ---- 장판 도우미 ---- */
  // 칸: i = 서쪽부터 0~7 · j = 북쪽부터 0~7 / 바둑판 한 벌 = (i + j) 가 짝수(0) 또는 홀수(1)인 칸 32개
  const TL = (i, j) => [-87.5 + 25 * i, -87.5 + 25 * j];
  const CB = (par, sq, k = 'bad', gq = sq) => { const a = []; for (let j = 0; j < 8; j++) for (let i = (j + par) % 2; i < 8; i += 2) { const [x, y] = TL(i, j); a.push(BQ([x, y - 12.5], [x, y + 12.5], 25, sq, k, gq, { c: ORA, clip: 0 })); } return a; };
  // 맵 절반: E · W · N · S
  const HF = (s, sq, k = 'bad', gq = sq, o) => s === 'E' ? BQ([50, -100], [50, 100], 100, sq, k, gq, o) : s === 'W' ? BQ([-50, -100], [-50, 100], 100, sq, k, gq, o) : s === 'N' ? BQ([-100, -50], [100, -50], 100, sq, k, gq, o) : BQ([-100, 50], [100, 50], 100, sq, k, gq, o);
  // 달볕 걸음: 세로(v) · 가로 / out = 양 바깥 세 줄씩 · in = 가운데 네 줄
  const MB = (v, out, sq, k = 'bad', gq = sq) => out ? [-1, 1].map(s => v ? BQ([62.5 * s, -100], [62.5 * s, 100], 75, sq, k, gq) : BQ([-100, 62.5 * s], [100, 62.5 * s], 75, sq, k, gq)) : [v ? BQ([0, -100], [0, 100], 100, sq, k, gq) : BQ([-100, 0], [100, 0], 100, sq, k, gq)];
  // 집중 조명: 유닛 + 서는 자리
  const LGT = (pts, sq, gq) => pts.map((p, i) => Object.assign({ b: NM(LT, i), xy: p, r: 9, c: LTC, nl: i ? 1 : 0 }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}));
  const LGB = pts => Object.fromEntries(pts.map((p, i) => [NM(LT, i), p]));
  const LGZ = (pts, sq, gq = sq) => pts.map(p => ZC(p, 12.5, sq, 'buf', gq, { c: '#ffe070' }));
  // 북쪽 무대의 개구리 여덟 (서쪽부터) · fm = 손을 든 쪽
  const FRX = [-87.5, -62.5, -37.5, -12.5, 12.5, 37.5, 62.5, 87.5];
  const FRS = (sq = 1, gq) => FRX.map((x, i) => Object.assign({ b: NM(FG, i), xy: [x, -113], r: 9, c: FGC, nl: i ? 1 : 0, sq }, gq ? { gq, out: 'fade' } : {}));
  const FFC = Object.fromEntries(FRX.map((x, i) => [NM(FG, i), 180])), FFM = l => Object.fromEntries(l.map((f, i) => [NM(FG, i), f]));
  const FT = (i, sq, gq = sq) => TE(DG, NM(FG, i), [0, -14], [FRX[i], -113], sq, gq, '#ff70c0');

  /* ---- 공통 자리 ---- */
  const HW = GO(R8, [[-17, -20], [-20, 8], [-46, -8], [-46, 24], [-30, -34], [-32, 20], [-64, -24], [-64, 6]]), HE = MAP(HW, v => [-v[0], v[1]]);
  const HS = MAP(HW, v => [v[1], -v[0]]), HN = MAP(HW, v => [-v[1], v[0]]);
  const CL8 = [[-9, -14], [9, -14], [-26, -4], [26, -4], [-9, 6], [9, 6], [-20, 20], [20, 20]], CLU = c => GO(R8, CL8.map(p => [r1(c[0] + p[0]), r1(c[1] + p[1])]));
  const QTR = s => GO(R8, [[22, -9], [22, 9], [38, -20], [38, 20], [39, 0], [57, -14], [57, 5], [57, 25]].map(p => [p[0] * s, p[1]]));
  const CLK = (d, e = d) => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d), D4: P(45, e), D2: P(135, e), D1: P(225, e), D3: P(315, e) });
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  const PAIR = (pts, r, sq) => pts.map(p => ZC(p, r, sq, 'buf', sq, { c: GRN }));
  const AIM = (p, w, sq, k = 'bad', o) => CN(C0, Math.round(Math.atan2(p[0], -p[1]) * 180 / Math.PI + 360) % 360, w, sq, k, sq, o);
  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Cruiserweight M1 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Cruiserweight_M1_(Savage)', '콘텐츠 정보']
      : ['영문 위키(consolegameswiki) · AAC Cruiserweight M1', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Cruiserweight_M1', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r5s' : 'r5n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r5s' : 'r5n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M05SDancingGreen' : 'M05NDancingGreen'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 조명 자리 · 안전 줄'],
    ...(savage ? [['한국 공략 시트 · 크루저급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 8008 글)', 'https://www.inven.co.kr/board/ff14/4338/8008', '한국 파티 징 · 자리 그림 · 처리 순서 · 시각'], ['한국 공략 시트 · 크루저급(영웅) (인벤 팁과 노하우 7981 글)', 'https://www.inven.co.kr/board/ff14/4338/7981', '시각 · 처리 견주기'], ['Game8 · クルーザー級零式1層', 'https://game8.jp/ff14/680424', '처리 순서 · 안전지대 보는 법']]
      : [['nowff14 · クルーザー級1', 'https://nowff14.blogspot.com/2025/03/ARC2-CR1.html', '기술 순서 · 처리']])
  ];

  /* =========================== 일반 =========================== */
  const N1 = [[-25, -62.5], [25, 62.5], [62.5, -25], [-62.5, 25]], N1a = [[-25, 12.5], [25, -12.5], [-12.5, -25], [12.5, 25]]; // 조명 넷: 멈추는 자리 · 오가는 자리(예시)
  const T3a = [[-62.5, 62.5], [62.5, 0], [0, -62.5]], T3b = [[62.5, -62.5], [-62.5, 0], [0, 62.5]];
  const TWO = (pts, who) => Object.fromEntries(pts.flatMap((p, i) => [[who[i][0], [p[0] - 5.5, p[1]]], [who[i][1], [p[0] + 5.5, p[1]]]]));
  const PR4 = [['T1', 'D3'], ['T2', 'D4'], ['H2', 'D2'], ['H1', 'D1']];
  // 댄싱 필드 자리: 홀수 칸(첫 폭발 때 안전) → 바로 옆 짝수 칸
  const DFO = GO(R8, [TL(3, 2), TL(4, 3), TL(2, 3), TL(5, 4), TL(3, 4), TL(4, 5), TL(2, 5), TL(5, 2)]), DFE = GO(R8, [TL(4, 2), TL(5, 3), TL(1, 3), TL(6, 4), TL(2, 4), TL(3, 5), TL(2, 6), TL(5, 1)]);
  const COLP = (x, rows) => GO(['T1', 'D1', 'T2', 'D2', 'H1', 'D3', 'H2', 'D4'], rows.flatMap(y => [[x + 6 * Math.sign(x) * -1, y], [x + 6 * Math.sign(x), y]]));
  const SP8 = { T1: [0, -34], T2: [0, 34], D1: [-40, 0], D2: [40, 0], H1: [-48, -51], D4: [48, -51], D3: [-48, 51], H2: [48, 51] }; // 8비트: 5m 원이 겹치지 않는 여덟 자리
  const LNX = i => -87.5 + 25 * i;
  // 박자 타기: 안전 줄 s 를 뺀 일곱 줄 · 줄 위에서 a~b 행
  const WAV = (safe, a, b, sq, k = 'bad', gq = sq) => [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !safe.includes(i)).map(i => BQ([LNX(i), -100 + 25 * a], [LNX(i), -100 + 25 * b], 25, sq, k, gq, { fall: 0 }));
  const ARR = (safe, sq, a = 0) => [0, 1, 2, 3, 4, 5, 6, 7].filter(i => !safe.includes(i)).map(i => ({ z: 'arrow', a: [LNX(i), -97 + 25 * a], b: [LNX(i), -79 + 25 * a], w: 7, k: 'warn', c: SKY, sq, gq: sq })); // 물결이 올 줄에 뜨는 화살표
  const LAN = (i, a, b, sq, gq = sq) => BQ([LNX(i), -100 + 25 * a], [LNX(i), -100 + 25 * b], 25, sq, 'safe', gq, { fall: 0 });
  const LINE8 = (x, y0, st) => GO(['D3', 'D4', 'H1', 'H2', 'D1', 'D2', 'T1', 'T2'], [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + (i % 2 ? 6 : -6), r1(y0 + st * Math.floor(i / 2) + (i % 2 ? st / 2 - 1 : 0))]));
  const STRIP = (x, w) => GO(['H1', 'D3', 'T1', 'D1', 'T2', 'D2', 'H2', 'D4'], [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + (i % 2 ? w : -w), [-68, -56, -34, -26, 24, 34, 56, 68][i]]));

  H.add({
    key: 'arc1', raid: '아르카디아 선수권: 크루저급 1', en: ['aac cruiserweight m1', 'm5n', 'r5n'], names: ['아르카디아 선수권: 크루저급 1', '크루저급 1층'], lv: 100,
    BC: { [DG]: DGC, [FG]: FGC, [LT]: LTC },
    ov: { title: '한눈에 보는 크루저급 1', one: '댄싱 그린. 든 손의 반대쪽으로 피하는 레이드',
      lines: ['**흔들고 포즈** = 숫자만큼 같은 쪽 → 반대쪽', '**댄싱 필드** = 방금 터진 옆 칸으로 한 칸씩', '**디스코 지옥** = 디버프가 끝날 때 조명 안', '**레츠 댄스!** = 서쪽 개구리부터 손의 반대로'],
      wipe: '바깥 테두리 · 레츠 포즈!',
      text: '한 변 40m 네모 무대(5m 칸 여덟 줄씩) · 테두리에 닿으면 사망. 신나게 춤추자 · 흔들고 포즈 → 숨은 명곡 → 댄싱 필드 → 디스코 지옥 → 박자 타기 → 댄서 집합 · 레츠 댄스! → 개구리 댄서의 달볕 걸음 → 겹친 형태로 반복.',
      flow: [['기본', '신나게 춤추자 · 흔들고 포즈', '든 손의 반대쪽', DGC], ['무대', '댄싱 필드 · 디스코 지옥', '옆 칸 · 조명 안', ORA], ['물결', '박자 타기', '빈 줄 → 다음 빈 줄', SKY], ['개구리', '레츠 댄스! · 달볕 걸음', '손 반대 · 안 그은 줄', FGC]] },
    PH: LINK(FIX([
      { id: 'ar5n0', name: '첫 춤', color: DGC,
        wake: '한 변 40m 네모 무대 · 바깥 테두리에 닿으면 사망. 바닥 칸은 한 변 5m, 여덟 줄씩.',
        cards: [
          { h: '준비 · 추천 징 · 신나게 춤추자 = 든 손의 반대쪽', en: 'Waymarks · Do the Hustle', cast: '신나게 춤추자',
            d: [...D0(), HF('E', 2, 'warn'), HF('E', 3)],
            cap: '추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 신나게 춤추자 = 보스 옆에 빛이 뜬 쪽 절반(바닥 표시 없음) → 반대쪽 · 동쪽은 예시',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 모서리에서 둘째 칸(예시): 바깥 테두리는 닿으면 사망.',
              '[신나게 춤추자] 보스가 동쪽 손을 들고 그쪽에 빛이 뜸(예시): 서쪽 절반으로 옮김.',
              '[신나게 춤추자] 동쪽 절반이 터짐: 서쪽에서 무사.'
            ],
            seq: [
              { s: '추천 징', mv: CLK(50, 64), face: 'T1' },
              { s: '손 확인', cast: '신나게 춤추자', by: DG, form: { [DG]: '오른' }, mv: HW, face: 0, mk: [] },
              { s: '동쪽 절반', cast: '신나게 춤추자', by: DG, face: 0 }
            ],
            roles: RL(), sw: { 1: '바닥에는 표시가 나오지 않음 → 보스 몸 옆의 빛과 든 손만 봄.' },
            kp: ['든 손의 반대쪽'] },

          { h: '두 번 · 네 번 흔들고 포즈: 같은 쪽 여러 번 → 마지막만 반대쪽', en: '2-snap / 4-snap Twist & Drop the Needle', cast: '두 번 흔들고 포즈',
            d: [...D0({ md: '왼' }), HF('W', 1, 'warn'), HF('W', 2, 'bad', 3), HF('E', 4)],
            cap: '두 번 흔들고 포즈 = 손을 든 쪽 절반을 두 번 → 반대쪽 절반 한 번 · 네 번 흔들고 포즈 = 네 번 → 반대쪽 한 번 · 마지막 반대쪽에는 예고가 없음 · 서쪽은 예시',
            start: 0,
            steps: [
              '[두 번 흔들고 포즈] 이름의 숫자와 든 손을 봄: 서쪽 손(예시) → 동쪽에서 가운데 선 가까이에 섬.',
              '[흔들기 1] 서쪽 절반이 터짐: 아직 움직이지 않음.',
              '[흔들기 2] 서쪽이 한 번 더 터짐: 숫자를 다 세었으니 바로 건너갈 차례.',
              '[포즈] 동쪽 절반이 터짐: 서쪽에서 무사 · 네 번이면 네 번을 세고 건너감.'
            ],
            seq: [
              { s: '손과 숫자', cast: '두 번 흔들고 포즈', by: DG, mv: HE, face: 0, mk: [] },
              { s: '첫 번째', cast: '두 번 흔들고 포즈', by: DG, face: 0 },
              { s: '두 번째', cast: '두 번 흔들고 포즈', by: DG, face: 0 },
              { s: '반대쪽', cast: '두 번 흔들고 포즈', by: DG, form: { [DG]: '오른' }, mv: HW, face: 0 }
            ],
            roles: RL(), sw: { 2: '네 번은 뒤쪽 세 번이 아주 빠르게 이어짐 → 눈으로 세기 어려우면 빛이 멎는 순간에 건너감.' },
            kp: ['숫자만큼 버티기', '마지막 = 반대쪽'] },

          { h: '숨은 명곡 = 탱커 둘에게 부채꼴', en: 'Deep Cut', cast: '숨은 명곡',
            d: [...D0(), AIM([-20, -29], 45, 1, 'warn'), AIM([25, -29], 45, 1, 'warn'), AIM([-20, -29], 45, 2, 'bad', { ok: ['T1'] }), AIM([25, -29], 45, 2, 'bad', { ok: ['T2'] })],
            cap: '숨은 명곡 = 적개심 1 · 2위에게 45도 부채꼴 → 두 탱커가 따로 받고 나머지는 남쪽',
            start: 0,
            steps: [
              '[숨은 명곡] 두 탱커에게 부채꼴 예고: T1은 북서쪽, T2는 북동쪽으로 벌어지고 나머지는 남쪽.',
              '[숨은 명곡] 부채꼴 둘이 터짐: 탱커는 저마다 방어 기술로 받음.'
            ],
            seq: [
              { s: '벌어지기', cast: '숨은 명곡', by: DG, form: { [DG]: '' }, mv: S(CLU([0, 34]), { T1: [-20, -29], T2: [25, -29] }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '부채꼴 둘', cast: '숨은 명곡', by: DG, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서쪽', '방어 기술'], ['북동쪽', '방어 기술'], ['탱커 회복', ''], ['탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 둘 = 따로'] },

          { h: '댄싱 필드 + 1비트: 방금 터진 옆 칸으로 → 모두 모이기', en: 'Funky Floor + Full Beat', cast: '댄싱 필드',
            d: [...D0(), ...CB(0, 1, 'warn'), ...CB(0, 2), ...CB(1, 3), ON('H1', [0, 34], 30, 4, 'buf', 4, { c: GRN })],
            cap: '댄싱 필드 = 5m 칸이 바둑판처럼 번갈아 터짐(4초마다 · 다섯 번) → 방금 터진 바로 옆 칸으로 한 칸씩 · 네 번째 폭발 뒤 1비트 = 반지름 6m 쉐어',
            start: 0,
            steps: [
              '[댄싱 필드] 바둑판 절반에 주황색 예고: 예고가 없는 칸에 섬.',
              '[댄싱 필드] 주황색 칸이 터짐: 터진 바로 옆 칸이 다음 안전한 칸.',
              '[댄싱 필드] 나머지 절반이 터짐: 한 칸 옆으로 옮겨서 무사.',
              '[1비트] H1에게 쉐어 표식(예시): 네 번째 폭발 직후 모두 모여 나눠 맞고, 다시 안전한 칸으로.'
            ],
            seq: [
              { s: '빈 칸', cast: '댄싱 필드', by: DG, mv: DFO, face: 'T1', mk: [] },
              { s: '첫 폭발', cast: '댄싱 필드', by: DG, face: 'T1' },
              { s: '한 칸 옆', cast: '댄싱 필드', by: DG, mv: DFE, face: 'T1' },
              { s: '모이기', cast: '1비트', by: DG, mv: S(CLU([0, 34]), { H1: [0, 34] }), face: 'T1', mk: ['H1'], mkc: GRN }
            ],
            roles: RL(), sw: { 2: '두 칸 이상 움직이지 않음 → 같은 두 칸을 번갈아 밟음.' },
            kp: ['두 칸 번갈아', '1비트 = 모이기'] }
        ] },

      { id: 'ar5n1', name: '조명 · 물결', color: ORA,
        wake: '1분 22초쯤 디스코 지옥 · 2분 18초쯤 박자 타기.',
        cards: [
          { h: '디스코 지옥: 디버프가 끝날 때 조명 안 → 절반 피하기 → 다시 조명', en: 'Disco Infernal → Do the Hustle', cast: '디스코 지옥',
            d: [...D0(), ...LGT(N1a, 1), ...LGZ(N1, 2, 3), HF('W', 4), ...LGZ(N1, 5, 6)],
            cap: '디스코 지옥 = 전체 피해 + 디버프 둘(약 17초 · 35초) → 끝나는 순간 반지름 2.5m 조명 안에 있어야 함 · 조명 밖이면 야유 폭탄으로 크게 다치고 잠깐 기절 · 조명 넷은 가로세로로 오가다 정해진 자리에 멈춤(그림은 두 배치 가운데 하나)',
            start: 0,
            steps: [
              '[디스코 지옥] 전체 피해와 함께 디버프 두 개: 움직이는 조명 네 개가 나타남.',
              '[조명 찾기] 조명이 네 자리에 멈춤: 가까운 조명으로 둘씩 들어감.',
              '[첫 디버프] 머리 위 숫자가 0이 됨: 조명 안에서 잠깐 춤을 추고 피해 없이 넘어감.',
              '[신나게 춤추자] 보스가 서쪽 손을 듦(예시): 동쪽으로 옮겨 절반 공격을 피함.',
              '[조명 찾기] 조명이 다시 같은 자리로 옴: 방금 들어갔던 조명으로 돌아감.',
              '[둘째 디버프] 두 번째 숫자가 0이 됨: 조명 안에서 무사.'
            ],
            seq: [
              { s: '전체 피해', cast: '디스코 지옥', by: DG, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '둘씩 조명', bm: LGB(N1), mv: TWO(N1, PR4), face: 0 },
              { s: '첫 디버프', cast: '야유 폭탄', by: DG, face: 0, mk: R8, mkc: '#ffe070' },
              { s: '서쪽 절반', cast: '신나게 춤추자', by: DG, form: { [DG]: '왼' }, bm: LGB(N1a), mv: HE, face: 0, mk: [] },
              { s: '다시 조명', form: { [DG]: '' }, bm: LGB(N1), mv: TWO(N1, PR4), face: 0 },
              { s: '둘째 디버프', cast: '야유 폭탄', by: DG, face: 0, mk: R8, mkc: '#ffe070' }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '조명을 따라다니지 않아도 됨 → 5초 전 숫자가 뜰 때쯤 멈추는 자리로 들어감.' },
            kp: ['숫자 0 = 조명 안', '두 번'] },

          { h: '이 순간을 즐기자 → 박자 타기: 빈 줄 → 다음 빈 줄', en: 'Celebrate Good Times → Ride the Waves', cast: '박자 타기',
            d: [...D0(), ...WAV([2], 0, 1, 2, 'warn'), ...ARR([2], 2), LAN(2, 0, 4, 2, 3), ...WAV([2], 0, 3, 3), ...WAV([2], 2, 5, 4), ...WAV([4], 0, 1, 4, 'warn'), ...ARR([4], 4), LAN(4, 0, 2, 4), ...WAV([2], 4, 7, 5), ...WAV([4], 0, 3, 5), LAN(4, 0, 3, 5)],
            cap: '박자 타기 = 북쪽에서 일곱 줄의 물결(세 칸 길이)이 한 칸씩 내려옴 · 비어 있는 한 줄만 안전 → 한 칸 띄우고 둘째 물결이 다른 빈 줄로 내려옴 → 그 틈에 줄을 옮김 · 줄은 예시',
            start: 0,
            steps: [
              '[이 순간을 즐기자] 피할 수 없는 전체 피해: 경감과 광역 치유로 넘김.',
              '[박자 타기] 북쪽 첫 줄에 화살표가 깔림: 화살표가 없는 셋째 줄(예시)에 한 줄로 섬.',
              '[첫 물결] 세 칸 길이의 물결이 내려옴: 빈 줄 안에서 그대로 버팀.',
              '[줄 바꾸기] 첫 물결 뒤로 한 칸이 비고 북쪽에 새 화살표가 뜸: 물결이 지나간 북쪽에서 새 빈 줄(다섯째 줄)로 옮김.',
              '[둘째 물결] 둘째 물결이 내려옴: 새 줄에서 버티면 끝 · 이어서 두 번이나 네 번 흔들고 포즈.'
            ],
            seq: [
              { s: '전체 피해', cast: '이 순간을 즐기자', by: DG, mv: HOME, bm: { [DG]: [0, 0] }, face: 'T1', tint: FLASH, mk: [] },
              { s: '빈 줄', cast: '박자 타기', by: DG, mv: LINE8(-37.5, -88, 22), face: 0 },
              { s: '첫 물결', cast: '박자 타기', by: DG, face: 0 },
              { s: '줄 바꾸기', cast: '박자 타기', by: DG, mv: LINE8(12.5, -92, 11), face: 0 },
              { s: '둘째 물결', cast: '박자 타기', by: DG, face: 0 }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '첫 물결을 따라 남쪽으로 내려가면 옮길 틈이 없음 → 북쪽에 남아 있기.' },
            kp: ['화살표 없는 줄', '지나간 자리로'] }
        ] },

      { id: 'ar5n2', name: '댄서 집합', color: FGC,
        wake: '3분 5초쯤 보스가 북쪽으로 옮겨 개구리 여덟을 부름. 이때 보스는 방향 지정이 없음.',
        cards: [
          { h: '댄서 집합 → 레츠 댄스! 여덟 번 → 레츠 포즈!', en: 'Ensemble Assemble · Let\'s Dance! · Let\'s Pose!', cast: '레츠 댄스!',
            d: [...D0(), ...FRS(1), FT(0, 3), HF('W', 3), FT(1, 4), HF('W', 4), FT(2, 5), HF('E', 5), FT(3, 6), HF('W', 6)],
            cap: '댄서 집합 = 북쪽 단상에 개구리 여덟 → 아르카디아의 밤의 열기 동안 서쪽부터 차례로 한 손을 듦 → 레츠 댄스! = 같은 순서로 손을 든 쪽 절반이 여덟 번(약 2초 간격) → 레츠 포즈! = 맞은 횟수만큼 아픔 · 다 피하면 피해 없이 퍼펙트 그루브 · 순서는 예시',
            start: 0,
            steps: [
              '[댄서 집합] 보스가 북쪽으로 옮기고 단상에 개구리 여덟이 나타남: 가운데로 모임.',
              '[밤의 열기] 개구리가 서쪽부터 한 손씩 듦: 처음 넷의 손을 외움(예시: 서 · 서 · 동 · 서).',
              '[레츠 댄스! 1] 첫째 개구리와 이어짐: 서쪽이 터지니 동쪽에서 가운데 선에 붙음.',
              '[레츠 댄스! 2] 둘째도 서쪽 손: 그대로 동쪽.',
              '[레츠 댄스! 3] 셋째는 동쪽 손: 선을 살짝 넘어 서쪽으로.',
              '[레츠 댄스! 4] 넷째는 서쪽 손: 다시 동쪽으로 · 나머지 넷도 같은 방법.',
              '[레츠 포즈!] 전체 피해: 모두 피했다면 피해가 없고 퍼펙트 그루브로 공격력이 오름.'
            ],
            seq: [
              { s: '개구리 여덟', cast: '댄서 집합', by: DG, bm: { [DG]: [0, -62] }, mv: CLU([0, 6]), uface: S({ [DG]: 180 }, FFC), mk: [] },
              { s: '손 외우기', cast: '아르카디아의 밤의 열기', by: DG, form: FFM(['오른', '오른', '왼', '오른', '왼', '왼', '오른', '왼']), uface: S({ [DG]: 180 }, FFC) },
              { s: '서쪽 절반', cast: '레츠 댄스!', by: DG, form: { [DG]: '오른' }, mv: CLU([31, 6]), uface: S({ [DG]: 180 }, FFC) },
              { s: '서쪽 절반', cast: '레츠 댄스!', by: DG, uface: S({ [DG]: 180 }, FFC) },
              { s: '동쪽 절반', cast: '레츠 댄스!', by: DG, form: { [DG]: '왼' }, mv: CLU([-31, 6]), uface: S({ [DG]: 180 }, FFC) },
              { s: '서쪽 절반', cast: '레츠 댄스!', by: DG, form: { [DG]: '오른' }, mv: CLU([31, 6]), uface: S({ [DG]: 180 }, FFC) },
              { s: '포즈', cast: '레츠 포즈!', by: DG, form: { [DG]: '포즈' }, mv: CLU([0, 6]), uface: S({ [DG]: 180 }, FFC), tint: FLASH }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 4: '보스를 보지 않아도 됨 → 보스와 줄로 이어진 개구리의 손만 차례로 봄.' },
            kp: ['서쪽부터 차례', '손의 반대쪽'] },

          { h: '컴 온! 개구리 댄서: 달볕 걸음 → 8비트 산개', en: 'Frogtourage · Moonburn · Eighth Beats', cast: '컴 온! 개구리 댄서',
            d: [...D0({ xy: [0, -62] }), { b: FG, xy: [-25, -96], r: 7, c: FGC, sq: 1, gq: 3, out: 'fade' }, { b: NM(FG, 1), xy: [25, 96], r: 7, c: FGC, nl: 1, sq: 1, gq: 3, out: 'fade' }, ...MB(1, 1, 2, 'warn'), ...MB(1, 1, 3), ...SPZ(SP8, 25, 4)],
            cap: '달볕 걸음 = 개구리 둘이 뒷걸음으로 네모를 그리고 그 안(40m × 15m)이 터짐 · 첫 번째는 가운데 두 줄이 안전 → 약 2초 뒤 8비트 = 저마다 반지름 5m → 방금 터진 자리로 흩어짐',
            start: 0,
            steps: [
              '[컴 온! 개구리 댄서] 개구리 둘이 무대 끝에 나타남: 보스는 가운데로 돌아옴.',
              '[달볕 걸음] 개구리가 바깥쪽 네모를 그림: 줄 안에 들지 않은 가운데 두 줄로 모임.',
              '[달볕 걸음] 바깥 세 줄씩이 터짐: 가운데 두 줄에서 무사.',
              '[8비트] 저마다 반지름 5m 원: 방금 터진 자리까지 넓게 흩어짐.'
            ],
            seq: [
              { s: '개구리 둘', cast: '컴 온! 개구리 댄서', by: DG, form: { [DG]: '' }, bm: { [DG]: [0, 0] }, mv: STRIP(0, 10), face: 'T1', uface: { [FG]: 0, [NM(FG, 1)]: 180 }, mk: [] },
              { s: '네모 긋기', cast: '달볕 걸음', by: FG, bm: { [FG]: [-25, 96], [NM(FG, 1)]: [25, -96] }, face: 'T1', uface: { [FG]: 0, [NM(FG, 1)]: 180 } },
              { s: '바깥 폭발', cast: '달볕 걸음', by: FG, face: 'T1', uface: { [FG]: 0, [NM(FG, 1)]: 180 } },
              { s: '산개', cast: '8비트', by: DG, mv: SP8, face: 'T1', mk: R8, mkc: ORA }
            ],
            roles: RL(), sw: { 3: '달볕 걸음이 먼저 터짐 → 터지는 것을 본 뒤 흩어지기.' },
            kp: ['안 그은 줄', '터진 뒤 산개'] }
        ] },

      { id: 'ar5n3', name: '겹침 · 반복', color: PUR,
        wake: '4분 38초쯤부터 앞의 기술이 둘씩 겹침 · 6분 24초쯤부터 댄서 집합으로 돌아가 쓰러질 때까지 반복.',
        cards: [
          { h: '댄싱 필드 + 네 번 흔들고 포즈: 세로로 피하다 옆으로', en: 'Funky Floor + 4-snap Twist', cast: '네 번 흔들고 포즈',
            d: [...D0({ md: '오른' }), ...CB(0, 1, 'warn'), HF('E', 1, 'warn'), ...CB(0, 2), ...CB(1, 3), HF('E', 3), HF('W', 4)],
            cap: '댄싱 필드 여섯 번 사이에 네 번 흔들고 포즈 → 든 손의 반대쪽 절반 안에서 위아래로 한 칸씩 피하다가, 네 번이 끝나면 옆으로 건너감(그 칸이 다음 폭발에도 안전) · 동쪽은 예시',
            start: 0,
            steps: [
              '[네 번 흔들고 포즈] 동쪽 손(예시)과 주황색 칸을 함께 봄: 서쪽에서 가운데 선에 붙은 빈 칸에 섬.',
              '[댄싱 필드] 주황색 칸이 터짐: 옆이 아니라 위아래로 한 칸 옮길 준비.',
              '[흔들기 ×4] 동쪽 절반이 빠르게 네 번 · 바둑판 나머지도 터짐: 세로로 한 칸 옮긴 자리에서 무사.',
              '[포즈] 서쪽 절반이 터짐: 바로 옆 동쪽 칸으로 건너가면 다음 바둑판 폭발에도 안전.'
            ],
            seq: [
              { s: '서쪽 빈 칸', cast: '네 번 흔들고 포즈', by: DG, mv: COLP(-12.5, [-40, 16, -87.5, 62.5]), face: 0, mk: [] },
              { s: '바둑판', cast: '댄싱 필드', by: DG, face: 0 },
              { s: '동쪽 ×4', cast: '네 번 흔들고 포즈', by: DG, mv: COLP(-12.5, [-17, 37.5, -62.5, 87.5]), face: 0, hits: { n: 4 } },
              { s: '옆으로', cast: '네 번 흔들고 포즈', by: DG, form: { [DG]: '왼' }, mv: COLP(12.5, [-17, 37.5, -62.5, 87.5]), face: 0 }
            ],
            roles: RL(), sw: { 2: '가운데 선에서 멀리 서면 건너갈 시간이 모자람 → 언제나 가운데 두 줄만 씀.' },
            kp: ['위아래 한 칸', '네 번 뒤 옆으로'] },

          { h: '디스코 지옥 2: 조명 셋 + 달볕 걸음 + 흔들고 포즈', en: 'Disco Infernal 2 + Moonburn + Twists', cast: '디스코 지옥',
            d: [...D0(), ...LGT(T3a, 1), ...LGZ(T3a, 1, 2), { b: FG, xy: [-25, -96], r: 7, c: FGC, sq: 1, gq: 3, out: 'fade' }, { b: NM(FG, 1), xy: [25, 96], r: 7, c: FGC, nl: 1, sq: 1, gq: 3, out: 'fade' },
              ...MB(1, 1, 3), HF('E', 3), HF('W', 4), { b: NM(FG, 2), xy: [-50, -96], r: 7, c: FGC, nl: 1, sq: 4, gq: 6, out: 'fade' }, { b: NM(FG, 3), xy: [50, 96], r: 7, c: FGC, nl: 1, sq: 4, gq: 6, out: 'fade' }, HF('E', 5), ...MB(1, 0, 6), ...LGZ([T3b[0], T3b[1]], 6)],
            cap: '조명이 셋 · 디버프는 약 10초와 44초 → 첫 조명 → 달볕 걸음 안전 줄에서 네 번 흔들고 포즈 → 두 번 흔들고 포즈 → 둘째 달볕 걸음에 안 걸리는 조명으로 · 순서와 줄은 예시',
            start: 0,
            steps: [
              '[디스코 지옥] 전체 피해와 함께 조명 셋과 개구리 둘이 나타남: 개구리는 잠시 두고 조명으로 셋 · 셋 · 둘씩.',
              '[첫 디버프] 약 10초 뒤 디버프가 끝남: 조명 안에서 넘김.',
              '[달볕 걸음 + 네 번] 바깥 줄과 동쪽 절반이 터짐(예시): 가운데 두 줄 가운데 서쪽 줄에서 무사.',
              '[포즈] 서쪽 절반이 터짐: 선을 넘어 동쪽으로 · 새 개구리 둘이 나타남.',
              '[두 번 흔들고 포즈] 동쪽 절반이 터짐(예시): 서쪽으로 피한 뒤 마지막에 다시 건너감.',
              '[둘째 디버프] 가운데 네 줄이 터짐: 바깥 줄에 있는 조명 둘에 넷씩 들어가 무사.'
            ],
            seq: [
              { s: '조명 셋', cast: '디스코 지옥', by: DG, mv: { H1: [-62.5, 55], D1: [-68.5, 65], D3: [-56.5, 65], T2: [62.5, -7], D2: [56.5, 4], D4: [68.5, 4], T1: [-5.5, -62.5], H2: [5.5, -62.5] }, face: 'T1', tint: FLASH, uface: { [FG]: 0, [NM(FG, 1)]: 180 }, mk: [] },
              { s: '첫 디버프', cast: '야유 폭탄', by: DG, bm: { [FG]: [-25, 96], [NM(FG, 1)]: [25, -96] }, face: 0, uface: { [FG]: 0, [NM(FG, 1)]: 180 }, mk: R8, mkc: '#ffe070' },
              { s: '바깥 + 동쪽', cast: '네 번 흔들고 포즈', by: DG, form: { [DG]: '오른' }, bm: LGB([[-62.5, 0], [0, 62.5], [62.5, -62.5]]), mv: STRIP(-12.5, 6), face: 0, uface: { [FG]: 0, [NM(FG, 1)]: 180 }, mk: [] },
              { s: '서쪽 절반', cast: '네 번 흔들고 포즈', by: DG, form: { [DG]: '왼' }, mv: STRIP(12.5, 6), face: 0, uface: { [NM(FG, 2)]: 0, [NM(FG, 3)]: 180 } },
              { s: '두 번', cast: '두 번 흔들고 포즈', by: DG, form: { [DG]: '오른' }, bm: { [NM(FG, 2)]: [-50, 96], [NM(FG, 3)]: [50, -96] }, mv: STRIP(-12.5, 6), face: 0, uface: { [NM(FG, 2)]: 0, [NM(FG, 3)]: 180 } },
              { s: '바깥 조명', cast: '달볕 걸음', by: FG, form: { [DG]: '' }, mv: { T1: [57, -68], H2: [68, -68], D2: [57, -57], D4: [68, -57], T2: [-68, -5.5], H1: [-57, -5.5], D1: [-68, 5.5], D3: [-57, 5.5] }, face: 0, uface: { [NM(FG, 2)]: 0, [NM(FG, 3)]: 180 }, mk: R8, mkc: '#ffe070' }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 5: '조명 셋 가운데 하나나 둘만 안전한 줄에 있음 → 개구리가 긋는 줄을 먼저 보고 조명을 고름.' },
            kp: ['개구리 줄 → 조명 고르기'] },

          { h: '반복: 댄서 집합부터 쓰러질 때까지', en: 'Loop', cast: '이 순간을 즐기자',
            d: [...D0(), AIM([-20, -29], 45, 1, 'bad', { ok: ['T1'], dl: 0.5 }), AIM([25, -29], 45, 1, 'bad', { ok: ['T2'], dl: 0.5 })],
            cap: '숨은 명곡 뒤 댄서 집합 → 박자 타기 → 디스코 지옥 2 → 댄싱 필드 순서로 되풀이 · 새 기술은 없음',
            start: 0,
            steps: [
              '[숨은 명곡] 두 탱커가 북서쪽과 북동쪽으로 벌어져 부채꼴을 받음: 이 공격이 되풀이의 신호.',
              '[이 순간을 즐기자] 전체 피해를 넘기고 같은 순서를 다시 풂: 레츠 댄스! → 박자 타기 → 디스코 지옥 → 댄싱 필드.'
            ],
            seq: [
              { s: '탱커 벌어지기', cast: '숨은 명곡', by: DG, mv: S(CLU([0, 34]), { T1: [-20, -29], T2: [25, -29] }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '전체 피해', cast: '이 순간을 즐기자', by: DG, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '방어 기술'], ['', '방어 기술'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['같은 순서 반복'] }
        ] }
    ])),
    GL: [
      ['흔들고 포즈', '몇 번 버텨?', '이름의 숫자만큼 버티고 마지막만 반대쪽.'],
      ['댄싱 필드', '어디로?', '방금 터진 바로 옆 칸.'],
      ['디스코 지옥', '언제 들어가?', '머리 위 숫자가 0이 될 때 조명 안.'],
      ['레츠 댄스!', '무엇을 봐?', '서쪽부터 차례로 개구리가 든 손.'],
      ['달볕 걸음', '안전한 곳은?', '개구리가 네모로 두르지 않은 줄.']
    ],
    EV: [
      ['ar5n0', 50, '숨은 명곡', 'tb', 'T1', 2, 2],
      ['ar5n0', 74, '1비트', 'stack', null, 3, 4],
      ['ar5n1', 83, '디스코 지옥', 'aoe', null, 0, 1],
      ['ar5n1', 128, '이 순간을 즐기자', 'aoe', null, 1, 1],
      ['ar5n1', 174, '이 순간을 즐기자', 'aoe', null, null, 0],
      ['ar5n2', 233, '레츠 포즈!', 'big', null, 0, 7],
      ['ar5n2', 269, '8비트', 'aoe', null, 1, 4],
      ['ar5n3', 304, '이 순간을 즐기자', 'aoe', null, null, 0],
      ['ar5n3', 316, '디스코 지옥', 'aoe', null, 1, 1],
      ['ar5n3', 379, '숨은 명곡', 'tb', 'T1', 2, 1]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '크루저급 1(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1019 아르카디아 선수권: 크루저급 1 · 댄싱 그린(BNpcName 13778) · 개구리 댄서(13779) · 집중 조명(13780) · 신나게 춤추자(A6C9 · A6CA 180도) · 두 번 흔들고 포즈(A4D5 · A4D6 · A6CB~A6D2) · 네 번 흔들고 포즈(A4D9 · A4DA · A6DC~A6E5) · 숨은 명곡(A6C6 · A6C7 45도) · 댄싱 필드(A6F5 · A6F6 5m 칸) · 1비트(A6FE · A6FF 6m) · 디스코 지옥(A6F9) · 야유 폭탄(A6FB) · 이 순간을 즐기자(A6C8) · 박자 타기(A6F7 · A6F8) · 댄서 집합(9A30) · 아르카디아의 밤의 열기(A705) · 레츠 댄스!(A714 · A717 · A718 · 9BDC) · 레츠 포즈!(A719 · A71A) · 컴 온! 개구리 댄서(A704) · 달볕 걸음(A71F · A720 40m × 15m) · 8비트(A702 · A703 5m).'
      + ' 자료: 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r5n) · 공개 모듈(BossmodReborn M05N: 바둑판 · 조명이 멈추는 자리 · 물결의 빈 줄) · 일본 공략 글(흔들고 포즈와 바둑판을 함께 피하는 법).'
      + ' 자료끼리 다른 것: 8비트를 영문 위키는 쉐어로 적었으나 게임 데이터(5m 원 · 대상마다)와 공개 모듈 · 일본 공략 글은 산개 → 산개로 씀.'
      + ' 확인 못 함: 추천 징(일반은 정해진 것이 없어 영웅의 징을 예시로 씀) · 댄서 집합 때 보스와 개구리가 보는 방향(그림은 남쪽 · 손의 동서만 봄) · 조명이 멈추기 전에 오가는 정확한 길 · 개구리가 네모를 긋는 길(그림은 안전한 줄의 경계만 걷는 것으로 줄임) · 둘째 디스코 지옥에서 흔들고 포즈의 방향과 횟수는 무작위.'
      + ' 엔진 바람: 바둑판 바닥을 한 장으로 그리는 장판(지금은 칸마다 따로 그림) · 디버프 남은 시간 표시.'
  });

  /* =========================== 영웅 =========================== */
  // 신청곡 A · B 는 언제나 같은 산개 자리
  const REQ = { H1: [0, -35], H2: [0, 32], T1: [-15, -14], T2: [-15, 14.5], D3: [8, -15], D4: [19, -15], D1: [8, 15], D2: [19, 15] };
  // 디스코 지옥 1: 조명 여덟(안쪽 넷 · 바깥쪽 넷) — 첫 디버프 때 · 둘째 디버프 때 자리(예시: 왼쪽 위 칸이 먼저 주황)
  const LO1 = [[-62.5, -62.5], [62.5, -62.5], [62.5, 62.5], [-62.5, 62.5]], LI1 = [[12.5, -37.5], [-12.5, 37.5], [37.5, 12.5], [-37.5, -12.5]], LI2 = [[12.5, 37.5], [-12.5, -37.5], [-37.5, 12.5], [37.5, -12.5]];
  const LOR = n => LO1.map((_, i) => LO1[(i + n) % 4]);
  // 겟 다운!: 여덟 방향(탱커 · 힐러 북쪽, 딜러 남쪽)
  const G8 = { T1: [-15.5, -37], T2: [15.5, -37], H1: [-37, -15.5], H2: [37, -15.5], D3: [-37, 15.5], D4: [37, 15.5], D1: [-15.5, 37], D2: [15.5, 37] }, G8I = MAP(G8, v => [v[0] * 0.53, v[1] * 0.53]);
  const GC = (r, sq, k, o) => AIM(G8[r], 45, sq, k || 'bad', o);
  // 알파 · 베타: 북쪽부터 8 · 13 · 18 · 23초 / s = -1 서쪽 · 1 동쪽
  const AB4 = [['T1', 'D3'], ['T2', 'D4'], ['H1', 'D1'], ['H2', 'D2']], ABY = [-38, -14, 14, 38];
  const ABP = s => Object.fromEntries(AB4.flatMap(([a, b], i) => [[a, [10 * s, ABY[i]]], [b, [17 * s, ABY[i]]]]));
  const BOOM = (i, s, sq) => [ON(AB4[i][0], [10 * s, ABY[i]], 10, sq, 'buf', sq, { c: '#ff70c0', ok: AB4[i] }), ON(AB4[i][1], [17 * s, ABY[i]], 10, sq, 'buf', sq, { c: '#60c8ff', ok: AB4[i] })];
  const FR4 = (pts, sq, gq, off = 0) => pts.map((p, i) => Object.assign({ b: NM(FG, i + off), xy: p, r: 7, c: FGC, nl: i + off ? 1 : 0, sq }, gq ? { gq, out: 'fade' } : {}));
  const FRC = (from, to, sq, k = 'bad', o) => CN(from, Math.round(Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180 / Math.PI + 360) % 360, 45, sq, k, sq, o);
  const DIA = d => [[-d, -d], [d, -d], [d, d], [-d, d]], CRO = d => [[0, -d], [d, 0], [0, d], [-d, 0]];
  const F18 = (p, dir, sq, k = 'bad') => CN(p, dir, 180, sq, k, sq);

  H.add({
    key: 'arcs1', raid: '아르카디아 선수권: 크루저급(영웅) 1', en: ['aac cruiserweight m1 (savage)', 'm5s', 'r5s'], names: ['아르카디아 선수권: 크루저급(영웅) 1', '크루저급 영웅 1층'], lv: 100,
    BC: { [DG]: DGC, [FG]: FGC, [LT]: LTC },
    ov: { title: '한눈에 보는 크루저급(영웅) 1', one: '댄싱 그린. 정해진 자리와 담당을 외우는 레이드',
      lines: ['**신청곡 A · B** = 늘 같은 산개 자리', '**디스코 지옥** = 조명 하나에 한 명만', '**겟 다운!** = 맞으면 같은 역할 쪽으로', '**백업 댄스** = 번갈아 유도 · 두 번 = 사망'],
      wipe: '조명에 둘 · 10분 3초 격노',
      text: '한 변 40m 네모 무대(5m 칸 여덟 줄씩) · 테두리에 닿으면 사망. 신청곡 A · B → 디스코 지옥 + 댄싱 필드 → 댄서 집합(겟 다운! · 레츠 댄스! · 알파와 베타) → 박자 타기 → 개구리 댄서 · 디스코 지옥 2 → 앙코르 → 신나게 춤추자 · 백업 댄스 → 댄싱 필드 2 → 격노.',
      flow: [['기본', '신청곡 A · B', '고정 산개', DGC], ['조명', '디스코 지옥 · 백업 댄스', '하나에 한 명', ORA], ['무대', '겟 다운! · 레츠 댄스!', '비켰다 돌아오기', FGC], ['물결', '박자 타기 · 비트', '빈 줄에서 처리', SKY], ['마지막', '댄싱 필드 2 · 격노', '한 칸씩', TBC]] },
    PH: LINK(FIX([
      { id: 'ar5s0', name: '신청곡', color: DGC,
        wake: '한 변 40m 네모 무대 · 바깥 테두리에 닿으면 사망. 10초 만에 탱커 공격이 옴.',
        cards: [
          { h: '준비 · 추천 징 · 이 순간을 즐기자 = 전체 피해', en: 'Waymarks · Celebrate Good Times', cast: '이 순간을 즐기자',
            d: [...D0()],
            cap: '추천 징: A~D = 북동남서 7.5m · 1~4 = 북서부터 시계 방향 대각 12.5m(모서리에서 둘째 칸) · 1조 = T1 · H1 · D1 · D3(서쪽 / 북쪽) · 2조 = T2 · H2 · D2 · D4(동쪽 / 남쪽) · 이 순간을 즐기자 = 전체 피해',
            start: HOME,
            steps: [
              '[추천 징] A~D는 보스 둘레 · 1~4는 모서리에서 둘째 칸: 1조는 서쪽, 2조는 동쪽.',
              '[이 순간을 즐기자] 피할 수 없는 전체 피해: 경감과 광역 치유로 넘김.'
            ],
            seq: [
              { s: '1조 · 2조', mv: { T1: [-24, -18], H1: [-50, -8], D1: [-26, 14], D3: [-50, 22], T2: [24, -18], H2: [50, -8], D2: [26, 14], D4: [50, 22] }, face: 0 },
              { s: '전체 피해', cast: '이 순간을 즐기자', by: DG, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['1조 = 서 · 2조 = 동'] },

          { h: '숨은 명곡 = 탱커 11시 · 1시, 나머지 남쪽', en: 'Deep Cut', cast: '숨은 명곡',
            d: [...D0(), AIM([-20, -29], 45, 1, 'warn'), AIM([25, -28.5], 45, 1, 'warn'), AIM([-20, -29], 45, 2, 'bad', { ok: ['T1'] }), AIM([25, -28.5], 45, 2, 'bad', { ok: ['T2'] })],
            cap: '숨은 명곡 = 적개심 1 · 2위에게 45도 부채꼴(약 40만) · 받는 마법 피해 증가와 지속 피해가 붙음 → T1은 11시, T2는 1시 · 무적만 쓰면 지속 피해는 줄지 않음',
            start: 0,
            steps: [
              '[숨은 명곡] 시작 10초 만에 시전: T1은 11시, T2는 1시로 벌어지고 나머지는 남쪽.',
              '[숨은 명곡] 부채꼴 둘이 터짐: 방어 기술로 받고 뒤이은 지속 피해까지 회복.'
            ],
            seq: [
              { s: '11시 · 1시', cast: '숨은 명곡', by: DG, mv: S(CLU([0, 34]), { T1: [-20, -29], T2: [25, -28.5] }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '부채꼴 둘', cast: '숨은 명곡', by: DG, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['11시', '큰 방어 기술'], ['1시', '큰 방어 기술'], ['탱커 회복', '보호막'], ['탱커 회복', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '두 탱커 모두 시작부터 적개심 1 · 2위여야 함 → 전투 전에 방어 태세를 함께 켜 둠.' },
            kp: ['T1 11시 · T2 1시'] },

          { h: '신청곡 예약 → 두 번 흔들고 포즈 → 신청곡 A(부채꼴)', en: 'Flip to A-side · 2-snap Twist & Drop the Needle · Play A-side', cast: '두 번 흔들고 포즈 후 신청곡',
            d: [...D0(), HF('E', 2, 'warn'), HF('E', 3), HF('W', 4), AIM(REQ.T1, 45, 5, 'bad', { ok: ['T1'] }), AIM(REQ.H1, 45, 5, 'bad', { ok: ['H1'] }), AIM(REQ.D2, 45, 5, 'bad', { ok: ['D2'] })],
            cap: '신청곡 A 예약 → 포즈 바로 뒤 탱커 · 힐러 · 딜러 한 명씩에게 45도 부채꼴(받는 마법 피해 증가) · 예약이 A든 B든 늘 같은 산개 자리 → 외우면 예약을 안 봐도 됨 · 동쪽과 대상은 예시',
            start: 0,
            steps: [
              '[신청곡 A 예약] 보스가 신청곡을 저장함: 지금은 아무 일도 없음.',
              '[두 번 흔들고 포즈] 보스가 동쪽 손을 듦(예시): 서쪽에서 가운데 선 가까이에 섬.',
              '[흔들기 ×2] 동쪽 절반이 숫자만큼 터짐: 끝까지 서쪽에서 버팀.',
              '[포즈] 서쪽 절반이 터짐: 동쪽으로 건너가 자기 산개 자리로 갈 준비.',
              '[신청곡 A] 정해진 자리로 흩어지자마자 부채꼴 셋: 옆 사람과 겹치지 않고 무사.'
            ],
            seq: [
              { s: '예약', cast: '신청곡 A 예약', by: DG, mv: HOME, face: 'T1', mk: [] },
              { s: '손과 숫자', cast: '두 번 흔들고 포즈 후 신청곡', by: DG, form: { [DG]: '오른' }, mv: HW, face: 0 },
              { s: '동쪽 ×2', cast: '두 번 흔들고 포즈 후 신청곡', by: DG, face: 0, hits: { n: 2 } },
              { s: '서쪽 절반', cast: '두 번 흔들고 포즈 후 신청곡', by: DG, form: { [DG]: '왼' }, mv: HE, face: 0 },
              { s: '부채꼴 셋', cast: '신청곡 A', by: DG, form: { [DG]: '' }, mv: REQ, face: 0, mk: ['T1', 'H1', 'D2'], mkc: ORA }
            ],
            roles: [['서쪽 위', ''], ['서쪽 아래', ''], ['북쪽', ''], ['남쪽', ''], ['동쪽 아래 안', ''], ['동쪽 아래 밖', ''], ['동쪽 위 안', ''], ['동쪽 위 밖', '']],
            sw: { 4: '포즈와 신청곡 사이가 약 2초 → 건너가면서 바로 자기 방향으로.' },
            kp: ['숫자만큼 버티기', '늘 같은 산개'] },

          { h: '네 번 흔들고 포즈 → 신청곡 B(힐러 직선 쉐어)', en: 'Flip to B-side · 4-snap Twist & Drop the Needle · Play B-side', cast: '네 번 흔들고 포즈 후 신청곡',
            d: [...D0(), HF('W', 2, 'warn'), HF('W', 3), HF('E', 4), BQ([0, 0], [0, -110], 40, 5, 'buf', 5, { c: GRN }), BQ([0, 0], [0, 110], 40, 5, 'buf', 5, { c: GRN })],
            cap: '신청곡 B 예약 → 두 힐러에게 폭 8m 직선 쉐어 → 산개 자리가 그대로 넷씩 나뉨 · 숫자가 클수록 흔들기가 빨라짐 · 신청곡은 A와 B가 한 번씩 번갈아 · 처음이 A면 다음은 B',
            start: 0,
            steps: [
              '[신청곡 B 예약] 보스가 다른 신청곡을 저장함: 산개 자리는 똑같음.',
              '[네 번 흔들고 포즈] 보스가 서쪽 손을 듦(예시): 동쪽에서 가운데 선 가까이에 섬.',
              '[흔들기 ×4] 서쪽 절반이 빠르게 네 번: 끝날 때까지 동쪽에서 버팀.',
              '[포즈] 동쪽 절반이 터짐: 서쪽으로 건너가 자기 산개 자리로 갈 준비.',
              '[신청곡 B] 북쪽 넷과 남쪽 넷이 힐러의 직선을 나눠 맞음: 방금과 같은 자리.'
            ],
            seq: [
              { s: '예약', cast: '신청곡 B 예약', by: DG, mv: HOME, face: 'T1', mk: [] },
              { s: '손과 숫자', cast: '네 번 흔들고 포즈 후 신청곡', by: DG, form: { [DG]: '왼' }, mv: HE, face: 0 },
              { s: '서쪽 ×4', cast: '네 번 흔들고 포즈 후 신청곡', by: DG, face: 0, hits: { n: 4 } },
              { s: '동쪽 절반', cast: '네 번 흔들고 포즈 후 신청곡', by: DG, form: { [DG]: '오른' }, mv: HW, face: 0 },
              { s: '직선 둘', cast: '신청곡 B', by: DG, form: { [DG]: '' }, mv: REQ, face: 0, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: [['북쪽 조', ''], ['남쪽 조', ''], ['북쪽 직선', '보호막'], ['남쪽 직선', '보호막'], ['남쪽 조', ''], ['남쪽 조', ''], ['북쪽 조', ''], ['북쪽 조', '']],
            sw: { 4: '두 원거리 · 근거리 딜러의 바깥 자리(D4 · D2)는 직선 끝에 걸침 → 조금 안쪽으로.' },
            kp: ['북쪽 넷 · 남쪽 넷'] }
        ] },

      { id: 'ar5s1', name: '디스코 지옥 1', color: ORA,
        wake: '1분 17초 · 탱커와 힐러 넷, 딜러 넷이 23초 / 31초로 나뉨(어느 쪽이 먼저인지는 무작위).',
        cards: [
          { h: '디스코 지옥 + 댄싱 필드: 조명 하나에 한 명, 방금 터진 칸에서', en: 'Disco Infernal + Funky Floor + Inside Out', cast: '디스코 지옥',
            d: [...D0(), ...LGT([...LOR(3), ...LI2], 1), ...CB(0, 2, 'warn'), ...CB(0, 3), ZC(C0, 35, 3), DN(C0, 25, 200, 4), ...LGZ([LO1[0], LO1[2], LI1[0], LI1[1]], 5), ...CB(1, 5, 'bad', 6), ...LGZ([LO1[0], LO1[2], LI2[2], LI2[3]], 6)],
            cap: '디스코 지옥 = 전체 피해 + 조명 여덟(안쪽 넷은 네 칸씩 오가고 바깥 넷은 숫자 징을 따라 돎) · 디버프가 끝날 때 조명 하나에 한 명 · 4초마다 바둑판 폭발 · 담당: H1 · D3 = 1번, H2 · D4 = 3번, T1 · D1 = 서쪽 안, T2 · D2 = 동쪽 안(왼쪽 위 칸이 먼저 주황일 때 · 반대면 H2 · D4 = 2번, H1 · D3 = 4번) · 탱커와 힐러가 먼저인 예시',
            start: 0,
            steps: [
              '[디스코 지옥] 전체 피해와 조명 여덟: 1조는 서쪽, 2조는 동쪽에서 조명을 지켜봄.',
              '[댄싱 필드] 주황색 칸을 봄: 숫자 징 1 · 3번 위가 주황(예시) → 그 두 징과 안쪽 두 칸이 우리 자리.',
              '[안에서 밖으로 1] 바둑판과 보스 둘레 7m 원이 함께 터짐: 원 밖의 빈 칸에서 무사(밖에서 안으로면 순서 반대).',
              '[안에서 밖으로 2] 5m 밖이 모두 터짐: 보스 발밑으로 들어감.',
              '[첫 디버프 · 23초] 탱커와 힐러가 자기 조명에 한 명씩: 방금 터진 칸이라 다음 폭발에도 안전 · 딜러는 다른 안전 칸.',
              '[둘째 디버프 · 31초] 조명이 자리를 바꿈: 딜러 넷이 같은 담당 자리의 조명에 한 명씩.'
            ],
            seq: [
              { s: '조명 여덟', cast: '디스코 지옥', by: DG, mv: { H1: [-58, -18], D3: [-58, 0], T1: [-20, -14], D1: [-20, 20], H2: [58, 18], D4: [58, 0], T2: [20, -20], D2: [20, 14] }, face: 0, tint: FLASH, mk: [] },
              { s: '첫 주황', cast: '댄싱 필드', by: DG, bm: LGB([...LOR(0), ...LI1]), mv: { T1: TL(2, 3), T2: TL(4, 5), H1: TL(1, 2), H2: TL(6, 5), D1: TL(2, 5), D2: TL(5, 2), D3: TL(1, 4), D4: TL(6, 3) }, face: 0 },
              { s: '원', cast: '안에서 밖으로', by: DG, bm: LGB([...LOR(1), ...LI2]), face: 0 },
              { s: '도넛', cast: '안에서 밖으로', by: DG, bm: LGB([...LOR(3), ...LI2]), mv: MAP(CLK(18, 19), v => v), face: 0 },
              { s: '탱커 · 힐러 조명', cast: '댄싱 필드', by: DG, bm: LGB([...LOR(0), ...LI1]), mv: { H1: LO1[0], H2: LO1[2], T1: LI1[1], T2: LI1[0], D1: TL(2, 4), D2: TL(5, 3), D3: TL(0, 0), D4: TL(7, 7) }, face: 0, mk: TH, mkc: '#ffe070' },
              { s: '딜러 조명', cast: '댄싱 필드', by: DG, bm: LGB([...LOR(2), ...LI2]), mv: { H1: TL(0, 0), H2: TL(7, 7), D3: LO1[0], D4: LO1[2], D1: LI2[2], D2: LI2[3] }, face: 0, mk: DP, mkc: '#ffe070' }
            ],
            roles: [['서쪽 안 조명', '경감'], ['동쪽 안 조명', '경감'], ['1번(또는 4번)', '광역 치유'], ['3번(또는 2번)', '광역 치유'], ['서쪽 안 조명', ''], ['동쪽 안 조명', ''], ['1번(또는 4번)', ''], ['3번(또는 2번)', '']],
            sw: { 4: '같은 조명에 디버프가 끝나는 두 사람이 들어가면 둘 다 사망 · 주황색 칸의 조명도 안 됨.' },
            kp: ['조명 하나 = 한 명', '방금 터진 칸', '끝나면 흔들고 포즈'] }
        ] },

      { id: 'ar5s2', name: '댄서 집합 1', color: FGC,
        wake: '2분 27초 · 보스가 가운데로 옮기고 방향 지정이 없어짐. 실수가 없으면 레츠 포즈! 에서 공격력이 오름.',
        cards: [
          { h: '겟 다운!: 원 → 도넛 여덟 번 + 부채꼴 한 명씩', en: 'Arcady Night Fever · Get Down!', cast: '겟 다운!',
            d: [...D0(), ...FRS(1), ZC(C0, 35, 2), GC('T1', 2, 'bad', { ok: ['T1'] }), DN(C0, 25, 200, 3), GC('D2', 3, 'bad', { ok: ['D2'] }), GC('T1', 3, 'shade', { c: '#ffb0a0' }), ZC(C0, 35, 4), GC('H2', 4, 'bad', { ok: ['H2'] }), GC('D2', 4, 'shade', { c: '#ffb0a0' }), DN(C0, 25, 200, 5), GC('D3', 5, 'bad', { ok: ['D3'] }), GC('H2', 5, 'shade', { c: '#ffb0a0' })],
            cap: '겟 다운! = 원(7m)과 도넛(5m 밖)이 번갈아 여덟 번 · 그때마다 한 명에게 45도 부채꼴(탱커 · 힐러 → 딜러 차례로) · 2.5초 뒤 같은 자리에 한 번 더 → 맞은 사람은 같은 역할 쪽으로 비켰다가 돌아옴 · 맞으면 알파 / 베타 디버프 · 대상 순서는 예시',
            start: 0,
            steps: [
              '[댄서 집합] 단상에 개구리 여덟: 탱커와 힐러는 북쪽 네 방향, 딜러는 남쪽 네 방향으로 흩어짐.',
              '[겟 다운! 1] 원이 터지고 T1에게 부채꼴(예시): 모두 원 밖 자기 방향에서 받음.',
              '[겟 다운! 2] 도넛과 D2의 부채꼴: 모두 안으로 · T1은 방금 자리가 다시 터지니 T2 쪽으로 비킴.',
              '[겟 다운! 3] 다시 원과 H2의 부채꼴: 모두 밖으로 · T1은 제자리로, D2는 D1 쪽으로 비킴.',
              '[겟 다운! 4] 도넛과 D3의 부채꼴: 모두 안으로 · H2가 비킴 · 같은 방법으로 여덟 번까지.'
            ],
            seq: [
              { s: '여덟 방향', cast: '댄서 집합', by: DG, mv: G8, bm: { [DG]: [0, 0] }, face: 0, uface: FFC, mk: [] },
              { s: '원 + 부채꼴', cast: '겟 다운!', by: DG, form: { [NM(FG, 0)]: '오른' }, face: 0, uface: FFC, mk: ['T1'], mkc: ORA },
              { s: '도넛 + 부채꼴', cast: '겟 다운!', by: DG, form: { [NM(FG, 1)]: '왼' }, mv: S(G8I, { T1: [2, -21], T2: [14, -17], H2: [21, -6] }), face: 0, uface: FFC, mk: ['D2'], mkc: ORA },
              { s: '원 + 부채꼴', cast: '겟 다운!', by: DG, form: { [NM(FG, 2)]: '왼' }, mv: S(G8, { D2: [-3, 42], D1: [-16, 37] }), face: 0, uface: FFC, mk: ['H2'], mkc: ORA },
              { s: '도넛 + 부채꼴', cast: '겟 다운!', by: DG, form: { [NM(FG, 3)]: '오른' }, mv: S(G8I, { H2: [16, -13.5], T2: [6, -20.5] }), face: 0, uface: FFC, mk: ['D3'], mkc: ORA }
            ],
            roles: [['북쪽 왼쪽', ''], ['북쪽 오른쪽', ''], ['서쪽 위', '광역 치유'], ['동쪽 위', '광역 치유'], ['남쪽 왼쪽', ''], ['남쪽 오른쪽', ''], ['서쪽 아래', ''], ['동쪽 아래', '']],
            sw: { 2: '맞은 자리에 그대로 있으면 두 번째 부채꼴까지 맞아 크게 다침 · 반대 역할 쪽으로 비키면 다음 부채꼴에 걸림.' },
            kp: ['밖 → 안 반복', '맞으면 같은 역할 쪽'] },

          { h: '레츠 댄스! + 알파 · 베타: 짝끼리 붙어 선 넘나들기', en: 'Let\'s Dance! · Wavelength α / β · Let\'s Pose!', cast: '레츠 댄스!',
            d: [...D0(), ...FRS(), FT(0, 2), HF('W', 2), FT(1, 3), HF('E', 3), ...BOOM(0, -1, 3), FT(3, 4), HF('W', 4), ...BOOM(1, 1, 4), FT(5, 5), HF('E', 5), ...BOOM(2, -1, 5), FT(7, 6), HF('W', 6), ...BOOM(3, 1, 6)],
            cap: '탱커와 힐러는 알파, 딜러는 베타(반대일 수도 있음) · 남은 시간 8 · 13 · 18 · 23초 순서로 북쪽부터 한 칸씩 짝끼리 섬 → 시간이 끝나면 반지름 2m 폭발을 짝과 겹쳐 맞아야 무음 폭발(성공) · 혼자 맞거나 다른 짝과 겹치면 실패 → 레츠 댄스! 는 서쪽 개구리부터 2.5초 간격 여덟 번 · 짝과 방향은 예시',
            start: 0,
            steps: [
              '[정렬] 디버프 남은 시간을 봄: 짧은 짝부터 북쪽에서 남쪽으로 알파와 베타가 둘씩 붙어 섬.',
              '[레츠 댄스! 1] 첫 개구리의 손이 서쪽(예시): 모두 동쪽으로 가운데 선만 살짝 넘음.',
              '[레츠 댄스! 2 · 8초] 동쪽 절반이 터짐: 서쪽으로 피하며 T1과 D3의 폭발을 겹침(무음 폭발).',
              '[레츠 댄스! 4 · 13초] 서쪽 절반이 터짐: 동쪽으로 피하며 T2와 D4의 폭발을 겹침.',
              '[레츠 댄스! 6 · 18초] 동쪽 절반이 터짐: 서쪽으로 피하며 H1과 D1의 폭발을 겹침.',
              '[레츠 댄스! 8 · 23초] 서쪽 절반이 터짐: 동쪽으로 피하며 H2와 D2의 폭발을 겹치면 끝.',
              '[레츠 포즈!] 전체 피해: 원 · 도넛 · 절반을 다 피하고 폭발에 성공한 사람은 피해 없이 퍼펙트 그루브.'
            ],
            seq: [
              { s: '짝 정렬', cast: '레츠 댄스!', by: DG, form: FFM(['오른', '왼', '왼', '오른', '오른', '왼', '왼', '오른']), mv: ABP(-1), face: 180, uface: FFC, mk: [] },
              { s: '서쪽 절반', cast: '레츠 댄스!', by: DG, form: { [DG]: '오른' }, mv: ABP(1), face: 180, uface: FFC },
              { s: '동쪽 · 8초', cast: '레츠 댄스!', by: DG, form: { [DG]: '왼' }, mv: ABP(-1), face: 180, uface: FFC, mk: AB4[0], mkc: '#ff70c0' },
              { s: '서쪽 · 13초', cast: '레츠 댄스!', by: DG, form: { [DG]: '오른' }, mv: ABP(1), face: 180, uface: FFC, mk: AB4[1], mkc: '#ff70c0' },
              { s: '동쪽 · 18초', cast: '레츠 댄스!', by: DG, form: { [DG]: '왼' }, mv: ABP(-1), face: 180, uface: FFC, mk: AB4[2], mkc: '#ff70c0' },
              { s: '서쪽 · 23초', cast: '레츠 댄스!', by: DG, form: { [DG]: '오른' }, mv: ABP(1), face: 180, uface: FFC, mk: AB4[3], mkc: '#ff70c0' },
              { s: '포즈', cast: '레츠 포즈!', by: DG, form: { [DG]: '포즈' }, face: 180, uface: FFC, tint: FLASH, mk: [] }
            ],
            roles: [['알파(예시)', ''], ['알파(예시)', ''], ['알파(예시)', '광역 치유'], ['알파(예시)', '광역 치유'], ['베타(예시)', ''], ['베타(예시)', ''], ['베타(예시)', ''], ['베타(예시)', '']],
            sw: { 2: '성공하면 받는 마법 피해 증가가 붙음 → 그 뒤 다른 짝의 폭발이나 절반 공격에 맞으면 위험.' },
            kp: ['짧은 짝 = 북쪽', '선만 살짝'] }
        ] },

      { id: 'ar5s3', name: '박자 타기', color: SKY,
        wake: '3분 53초 · 신청곡 예약이 먼저 걸리고, 박자 타기가 끝난 뒤 흔들고 포즈에서 나옴.',
        cards: [
          { h: '박자 타기 + 4비트 · 8비트: 빈 줄 둘에 네 명씩', en: 'Ride the Waves + Quarter / Eighth Beats', cast: '박자 타기',
            d: [...D0(), ...WAV([1, 4], 0, 1, 1, 'warn'), ...ARR([1, 4], 1), LAN(1, 0, 8, 1), LAN(4, 0, 8, 1), ...WAV([1, 4], 0, 4, 2), ...PAIR([[-62.5, 22], [-62.5, -50], [12.5, 22], [12.5, -50]], 20, 2), ...WAV([1, 2, 4, 5], 0, 7, 3), ...WAV([0, 1, 3, 4, 6, 7], 3, 7, 3), LAN(2, 0, 3, 3), LAN(5, 0, 3, 3), ...WAV([0, 2, 3, 5, 6, 7], 0, 1, 3, 'warn'), ...ARR([0, 2, 3, 5, 6, 7], 3), /* 바깥 줄(0 · 3 · 6 · 7)은 두 물결이 이어져 내내 위험 */ ...WAV([1, 2, 4, 5], 0, 8, 4), BQ([-62.5, -100], [-62.5, -25], 25, 4, 'bad', 4, { fall: 0 }), BQ([12.5, -100], [12.5, -25], 25, 4, 'bad', 4, { fall: 0 }), BQ([-37.5, 0], [-37.5, 100], 25, 4, 'bad', 4, { fall: 0 }), BQ([37.5, 0], [37.5, 100], 25, 4, 'bad', 4, { fall: 0 }), ...SPZ({ T1: [-62.5, 48], D1: [-62.5, 12], H1: [-37.5, -32], D3: [-37.5, -68], T2: [12.5, 48], D2: [12.5, 12], H2: [37.5, -32], D4: [37.5, -68] }, 25, 4)],
            cap: '박자 타기 = 북쪽에서 물결이 한 칸씩 내려옴 · 빈 줄은 둘(1조 서쪽 줄 · 2조 동쪽 줄) → 둘째 물결부터 북쪽 절반의 빈 줄이 한 칸 옆으로 바뀜 · 그 사이 4비트(둘씩 4m 쉐어)와 8비트(저마다 5m)가 한 번씩, 순서는 시전 이름으로 · 줄과 순서는 예시 · 북쪽부터 원거리 딜러 → 힐러 → 근거리 딜러 → 탱커',
            start: 0,
            steps: [
              '[박자 타기] 북쪽 화살표가 없는 두 줄을 찾음: 1조는 서쪽 줄, 2조는 동쪽 줄에 북쪽부터 한 줄로 섬 · T1은 보스를 두 줄 사이로.',
              '[4비트] 첫 물결이 북쪽을 지나는 동안 둘씩 쉐어: 탱커와 근거리 딜러 · 힐러와 원거리 딜러.',
              '[줄 바꾸기] 첫 물결이 남쪽으로 내려가고 북쪽에 새 화살표: 힐러와 원거리 딜러는 한 칸 옆 새 줄로, 탱커와 근거리 딜러는 그대로.',
              '[8비트] 둘째 물결이 북쪽을 덮는 동안 저마다 반지름 5m: 줄 안에서 위아래로 벌어져 무사.'
            ],
            seq: [
              { s: '빈 줄 둘', cast: '박자 타기', by: DG, form: { [DG]: '' }, bm: { [DG]: [-24, 18] }, mv: { D3: [-62.5, -68], H1: [-62.5, -34], D1: [-62.5, 6], T1: [-62.5, 34], D4: [12.5, -68], H2: [12.5, -34], D2: [12.5, 6], T2: [12.5, 34] }, face: 'T1', mk: [] },
              { s: '둘씩 쉐어', cast: '4비트', by: DG, mv: { D3: [-62.5, -57], H1: [-62.5, -43], D1: [-62.5, 15], T1: [-62.5, 29], D4: [12.5, -57], H2: [12.5, -43], D2: [12.5, 15], T2: [12.5, 29] }, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: GRN },
              { s: '한 칸 옆', cast: '박자 타기', by: DG, mv: { H1: [-37.5, -32], D3: [-37.5, -56], H2: [37.5, -32], D4: [37.5, -56] }, face: 'T1', mk: [] },
              { s: '산개', cast: '8비트', by: DG, mv: { T1: [-62.5, 48], D1: [-62.5, 12], H1: [-37.5, -32], D3: [-37.5, -68], T2: [12.5, 48], D2: [12.5, 12], H2: [37.5, -32], D4: [37.5, -68] }, face: 'T1', mk: R8, mkc: ORA }
            ],
            roles: [['서쪽 줄 넷째', '보스 두 줄 사이'], ['동쪽 줄 넷째', ''], ['서쪽 줄 둘째', '보호막'], ['동쪽 줄 둘째', '보호막'], ['서쪽 줄 셋째', ''], ['동쪽 줄 셋째', ''], ['서쪽 줄 첫째', ''], ['동쪽 줄 첫째', '']],
            sw: { 2: '원거리 딜러는 맨 윗칸이 줄이 바뀔 때 위험 → 둘째 칸에서 처리.' },
            kp: ['1조 서 · 2조 동', '북쪽 넷만 한 칸 옆'] },

          { h: '안에서 밖으로 · 밖에서 안으로 → 세 번 흔들고 포즈 → 신청곡', en: 'Inside Out / Outside In → 3-snap Twist & Drop the Needle', cast: '안에서 밖으로',
            d: [...D0({ xy: [-24, 18] }), ...WAV([2, 5], 5, 8, 1), ZC(C0, 35, 1), DN(C0, 25, 200, 2), HF('E', 3), HF('W', 4), BQ([0, 0], [0, -110], 40, 5, 'buf', 5, { c: GRN }), BQ([0, 0], [0, 110], 40, 5, 'buf', 5, { c: GRN })],
            cap: '물결이 남쪽 절반을 지나는 동안 시전 → 모두 북쪽 절반에서: 안에서 밖으로 = 7m 원 → 5m 밖 도넛 · 밖에서 안으로 = 도넛 → 원 → 흔들고 포즈와 예약해 둔 신청곡 → 숨은 명곡 · 이 순간을 즐기자 · 이름과 방향은 예시',
            start: 0,
            steps: [
              '[안에서 밖으로 1] 남쪽에는 아직 물결: 북쪽 절반으로 모여 7m 원 밖에 섬.',
              '[안에서 밖으로 2] 5m 밖이 터짐: 보스 발밑으로 들어감.',
              '[세 번 흔들고 포즈] 동쪽 손(예시): 서쪽에서 세 번을 버팀.',
              '[포즈] 서쪽 절반이 터짐: 동쪽으로 건너가며 산개 자리로.',
              '[신청곡 B] 예약해 둔 신청곡(예시)이 나옴: 늘 같은 산개 자리에서 처리.'
            ],
            seq: [
              { s: '원', cast: '안에서 밖으로', by: DG, bm: { [DG]: [0, 0] }, mv: { T1: [-12, -40], T2: [12, -40], D1: [-30, -30], D2: [30, -30], H1: [-24, -52], H2: [24, -52], D3: [-46, -44], D4: [46, -44] }, face: 0, mk: [] },
              { s: '도넛', cast: '안에서 밖으로', by: DG, mv: CLK(18, 19), face: 0 },
              { s: '동쪽 ×3', cast: '세 번 흔들고 포즈 후 신청곡', by: DG, form: { [DG]: '오른' }, mv: HW, face: 0, hits: { n: 3 } },
              { s: '서쪽 절반', cast: '세 번 흔들고 포즈 후 신청곡', by: DG, form: { [DG]: '왼' }, mv: HE, face: 0 },
              { s: '예약한 신청곡', cast: '신청곡 B', by: DG, form: { [DG]: '' }, mv: REQ, face: 0, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: RL(), sw: { 0: '밖에서 안으로면 물결에 상관없이 처음부터 보스 발밑 → 그 뒤 북쪽으로 나감.' },
            kp: ['북쪽 절반', '이름 순서대로'] }
        ] },

      { id: 'ar5s4', name: '개구리 댄서 1', color: '#4a9a6a',
        wake: '5분 1초 · 달볕 걸음 → 5분 24초 디스코 지옥 2.',
        cards: [
          { h: '달볕 걸음 넷 + 4비트 · 8비트: 개구리가 멀어지는 쪽', en: 'Frogtourage · Moonburn + Quarter / Eighth Beats', cast: '달볕 걸음',
            d: [...D0(), ...FR4([[-25, -96], [25, -96], [-96, -50], [-96, 50]], 1, 3), ...MB(1, 1, 3, 'warn'), ...MB(0, 0, 3, 'warn'), ...MB(1, 1, 4), ...MB(0, 0, 4), ...SPZ({ D3: [-19.5, -94], H1: [19.5, -94], D1: [-19.5, -57], T1: [19.5, -57], T2: [-19.5, 57], D2: [19.5, 57], H2: [-19.5, 94], D4: [19.5, 94] }, 25, 4)],
            cap: '개구리 넷 = 남북 한 쌍과 동서 한 쌍 · 한 쌍은 안쪽 네 줄, 다른 쌍은 바깥 세 줄씩을 네모로 두름 → 남는 곳은 북쪽과 남쪽(또는 서쪽과 동쪽) 두 줄 × 두 칸 → 1조 북쪽 / 서쪽, 2조 남쪽 / 동쪽 → 4비트면 둘씩(4m), 8비트면 저마다(5m) · 그림은 북 · 남과 8비트 예시',
            start: 0,
            steps: [
              '[컴 온! 개구리 댄서] 개구리 넷이 무대 끝에 나타남: 걸어가다 꺾는 쪽을 지켜봄.',
              '[달볕 걸음] 세로로 걷는 두 마리가 서로 멀어지는 쪽으로 꺾음(예시): 두 마리 사이의 북쪽과 남쪽이 안전.',
              '[자리 잡기] 1조는 북쪽, 2조는 남쪽: 보스를 보고 탱커와 힐러는 왼쪽, 딜러는 오른쪽.',
              '[8비트] 달볕 걸음과 저마다 5m 원이 함께 터짐: 네 꼭짓점에서 무사 · 4비트면 둘씩 가운데로 모임.'
            ],
            seq: [
              { s: '개구리 넷', cast: '컴 온! 개구리 댄서', by: DG, mv: { T1: [0, -26], T2: [0, 26], D1: [-40, -12], D2: [40, 12], H1: [40, -16], H2: [-40, 16], D3: [-46, -32], D4: [46, 32] }, face: 0, uface: { [FG]: 0, [NM(FG, 1)]: 0, [NM(FG, 2)]: 270, [NM(FG, 3)]: 270 }, mk: [] },
              { s: '꺾는 쪽', cast: '달볕 걸음', by: FG, bm: { [FG]: [[-25, 96], [-96, 96]], [NM(FG, 1)]: [[25, 96], [96, 96]], [NM(FG, 2)]: [[96, -50], [96, -4]], [NM(FG, 3)]: [[96, 50], [96, 14]] }, face: 0 },
              { s: '북 · 남', cast: '달볕 걸음', by: FG, mv: { D3: [-19.5, -94], H1: [19.5, -94], D1: [-19.5, -57], T1: [19.5, -57], T2: [-19.5, 57], D2: [19.5, 57], H2: [-19.5, 94], D4: [19.5, 94] }, face: 0 },
              { s: '산개', cast: '8비트', by: DG, face: 0, mk: R8, mkc: ORA }
            ],
            roles: [['북쪽(서쪽) 안', ''], ['남쪽(동쪽) 안', ''], ['북쪽(서쪽) 끝', '보호막'], ['남쪽(동쪽) 끝', '보호막'], ['북쪽(서쪽) 안', ''], ['남쪽(동쪽) 안', ''], ['북쪽(서쪽) 끝', ''], ['남쪽(동쪽) 끝', '']],
            sw: { 2: '바깥 테두리에 닿으면 사망 → 끝자리는 테두리에서 1m쯤 띄움.' },
            kp: ['멀어지는 쪽 = 안전', '4 = 둘씩 · 8 = 산개'] },

          { h: '디스코 지옥 2 + 백업 댄스: 조명 넷 ↔ 개구리 넷 유도', en: 'Disco Infernal 2 + Back-up Dance', cast: '백업 댄스',
            d: [...D0(), ...LGT(CRO(75).map((_, i) => DIA(75)[i]), 1), ...FR4(DIA(25), 2, 3), ...LGZ(CRO(75), 2, 3), ...DIA(25).map((p, i) => FRC(p, DIA(38)[i], 2, 'warn')), ...DIA(25).map((p, i) => FRC(p, DIA(38)[i], 3, 'bad', { ok: [['D3'], ['D4'], ['D2'], ['D1']][i] })),
              ...FR4(CRO(37.5), 4, 5, 4), ...LGZ(DIA(75), 4, 5), ...CRO(37.5).map((p, i) => FRC(p, CRO(52)[i], 4, 'warn')), ...CRO(37.5).map((p, i) => FRC(p, CRO(52)[i], 5, 'bad', { ok: [['T1'], ['H2'], ['T2'], ['H1']][i] }))],
            cap: '디스코 지옥 2 = 바깥을 도는 조명 넷 · 디버프 9초 / 19초(역할별) → 9초 조가 조명에 드는 동안 19초 조가 개구리 넷의 45도 부채꼴을 유도, 그다음 교대 · 부채꼴을 두 번 맞으면 사망 · 담당: 빨강(A · 1번) T1 · D3 / 노랑(B · 2번) H2 · D4 / 파랑(C · 3번) T2 · D2 / 보라(D · 4번) H1 · D1 · 조명과 개구리 배치는 예시',
            start: 0,
            steps: [
              '[디스코 지옥] 전체 피해 뒤 조명 넷이 바깥을 돎: 자기 디버프가 9초인지 19초인지 확인.',
              '[자리 잡기] 개구리 넷이 대각선에 나타남(예시): 9초인 탱커와 힐러는 십자의 조명, 딜러는 개구리 바깥쪽에 바짝.',
              '[백업 댄스 1] 개구리가 가장 가까운 사람에게 부채꼴: 바깥 대각으로 나가서 조명에 있는 사람은 무사.',
              '[자리 바꾸기] 개구리 넷이 이번에는 십자에 나타나고 조명은 대각으로: 딜러가 조명, 탱커와 힐러가 유도.',
              '[백업 댄스 2] 부채꼴이 십자 바깥으로 나감: 대각의 조명에서 딜러의 디버프가 끝남.'
            ],
            seq: [
              { s: '조명 넷', cast: '디스코 지옥', by: DG, mv: { T1: [0, -26], T2: [0, 26], H1: [-26, 0], H2: [26, 0], D3: [-32, -32], D4: [32, -32], D2: [32, 32], D1: [-32, 32] }, face: 0, tint: FLASH, mk: [] },
              { s: '조명 / 유도', cast: '백업 댄스', by: FG, bm: LGB(CRO(75)), mv: { T1: [0, -75], H2: [75, 0], T2: [0, 75], H1: [-75, 0], D3: [-38, -38], D4: [38, -38], D2: [38, 38], D1: [-38, 38] }, face: 0, uface: Object.fromEntries([315, 45, 135, 225].map((a, i) => [NM(FG, i), a])) },
              { s: '부채꼴 1', cast: '백업 댄스', by: FG, face: 0, uface: Object.fromEntries([315, 45, 135, 225].map((a, i) => [NM(FG, i), a])), mk: TH, mkc: '#ffe070' },
              { s: '교대', cast: '백업 댄스', by: FG, bm: LGB(DIA(75)), mv: { T1: [0, -52], H2: [52, 0], T2: [0, 52], H1: [-52, 0], D3: [-75, -75], D4: [75, -75], D2: [75, 75], D1: [-75, 75] }, face: 0, uface: Object.fromEntries([0, 90, 180, 270].map((a, i) => [NM(FG, i + 4), a])), mk: [] },
              { s: '부채꼴 2', cast: '백업 댄스', by: FG, face: 0, uface: Object.fromEntries([0, 90, 180, 270].map((a, i) => [NM(FG, i + 4), a])), mk: DP, mkc: '#ffe070' }
            ],
            roles: [['빨강 A · 1', ''], ['파랑 C · 3', ''], ['보라 D · 4', '광역 치유'], ['노랑 B · 2', '광역 치유'], ['보라 D · 4', ''], ['파랑 C · 3', ''], ['빨강 A · 1', ''], ['노랑 B · 2', '']],
            sw: { 2: '조명과 개구리가 같은 방향이면 부채꼴이 조명을 덮음 → 개구리 옆으로 비껴 서서 각도를 틀어 줌.' },
            kp: ['짧은 조 = 조명 먼저', '두 번 맞으면 사망'] }
        ] },

      { id: 'ar5s5', name: '앙코르', color: PUR,
        wake: '6분 14초 · 두 번째 댄서 집합. 알파 · 베타 디버프는 없음.',
        cards: [
          { h: '밤의 열기 앙코르 → 레츠 댄스, 댄스, 댄스!: 앞뒤까지 네 방향', en: 'Arcady Night Encore · Let\'s Dance! Remix · Let\'s Pose!', cast: '레츠 댄스, 댄스, 댄스!',
            d: [...D0(), ...FRS(), ZC(C0, 35, 1, 'bad', 1, { dl: 0.5 }), FT(0, 2), HF('N', 2), FT(1, 3), HF('E', 3), FT(2, 4), HF('S', 4), FT(3, 5), HF('W', 5)],
            cap: '아르카디아의 밤의 열기 앙코르 = 겟 다운! 여덟 번(첫 번째와 같은 자리) → 레츠 댄스, 댄스, 댄스! = 동서남북 가운데 한 방향 절반이 1.5초마다 여덟 번 · 개구리 넷씩 네 방향이 한 번씩 두 묶음 → 레츠 포즈! · 순서는 예시',
            start: 0,
            steps: [
              '[밤의 열기 앙코르] 겟 다운! 여덟 번은 첫 번째와 똑같이 처리: 그동안 개구리 손의 순서를 외움.',
              '[레츠 댄스 1] 첫 개구리가 북쪽(예시): 보스 남쪽에 바짝 붙음.',
              '[레츠 댄스 2] 둘째가 동쪽: 서쪽으로 짧게.',
              '[레츠 댄스 3] 셋째가 남쪽: 북쪽으로 짧게.',
              '[레츠 댄스 4] 넷째가 서쪽: 동쪽으로 · 뒤의 넷도 네 방향이 한 번씩.',
              '[레츠 포즈!] 전체 피해: 모두 피했다면 피해 없이 퍼펙트 그루브.'
            ],
            seq: [
              { s: '손 외우기', cast: '아르카디아의 밤의 열기 앙코르', by: DG, form: FFM(['뒤', '왼', '앞', '오른', '왼', '뒤', '오른', '앞']), mv: G8, bm: { [DG]: [0, 0] }, face: 180, uface: FFC, mk: [] },
              { s: '북쪽 절반', cast: '레츠 댄스, 댄스, 댄스!', by: DG, form: { [DG]: '뒤' }, mv: CLU([0, 34]), face: 180, uface: FFC },
              { s: '동쪽 절반', cast: '레츠 댄스, 댄스, 댄스!', by: DG, form: { [DG]: '왼' }, mv: CLU([-42, 0]), face: 180, uface: FFC },
              { s: '남쪽 절반', cast: '레츠 댄스, 댄스, 댄스!', by: DG, form: { [DG]: '앞' }, mv: CLU([0, -38]), face: 180, uface: FFC },
              { s: '서쪽 절반', cast: '레츠 댄스, 댄스, 댄스!', by: DG, form: { [DG]: '오른' }, mv: CLU([42, 0]), face: 180, uface: FFC },
              { s: '포즈', cast: '레츠 포즈!', by: DG, form: { [DG]: '포즈' }, mv: CLU([0, 34]), face: 180, uface: FFC, tint: FLASH }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '멀리 갈수록 다음이 늦음 → 보스에 붙어서 네 방향을 짧게 돎.' },
            kp: ['네 방향 한 번씩 ×2'] }
        ] },

      { id: 'ar5s6', name: '개구리 댄서 2', color: '#c05a9a',
        wake: '7분 27초 · 이웃한 두 모서리의 개구리 → 다른 두 모서리의 개구리 → 보스.',
        cards: [
          { h: '신나게 춤추자: 개구리 둘 → 개구리 둘 → 보스', en: 'Do the Hustle ×3', cast: '신나게 춤추자',
            d: [...D0(), ...FR4([[-50, -50], [-50, 50]], 1, 2), F18([-50, -50], 225, 1, 'warn'), F18([-50, 50], 315, 1, 'warn'), F18([-50, -50], 225, 2), F18([-50, 50], 315, 2), ...FR4([[50, -50], [50, 50]], 2, 3, 2), F18([50, -50], 135, 3), F18([50, 50], 45, 3), HF('W', 4)],
            cap: '개구리 둘이 이웃한 두 모서리에서 가운데를 보고 한 손을 듦 → 손을 든 쪽 절반(180도) 두 개가 겹쳐 동서남북 가운데 한 곳만 안전 → 나머지 두 모서리에서 한 번 더 → 마지막은 보스의 왼쪽 또는 오른쪽 · 방향은 예시',
            start: 0,
            steps: [
              '[신나게 춤추자 1] 북서와 남서에 개구리 둘(예시): 든 손의 반대쪽이 겹치는 동쪽으로 감.',
              '[신나게 춤추자 1] 두 절반이 터짐: 동쪽 한 칸에서 무사 · 그사이 북동과 남동에 새 개구리의 손을 봄.',
              '[신나게 춤추자 2] 이번에는 서쪽만 안전(예시): 가운데를 지나 곧바로 서쪽으로.',
              '[신나게 춤추자 3] 보스가 서쪽 손을 듦(예시): 동쪽으로 옮겨 마무리.'
            ],
            seq: [
              { s: '손 둘 보기', cast: '컴 온! 개구리 댄서', by: DG, form: { [DG]: '', [FG]: '오른', [NM(FG, 1)]: '왼' }, mv: QTR(1), face: 0, uface: { [FG]: 135, [NM(FG, 1)]: 45 }, mk: [] },
              { s: '동쪽만', cast: '신나게 춤추자', by: FG, form: { [NM(FG, 2)]: '왼', [NM(FG, 3)]: '오른' }, face: 0, uface: { [FG]: 135, [NM(FG, 1)]: 45, [NM(FG, 2)]: 225, [NM(FG, 3)]: 315 } },
              { s: '서쪽만', cast: '신나게 춤추자', by: FG, mv: QTR(-1), face: 0, uface: { [NM(FG, 2)]: 225, [NM(FG, 3)]: 315 } },
              { s: '보스', cast: '신나게 춤추자', by: DG, form: { [DG]: '왼' }, mv: HE, face: 0 }
            ],
            roles: RL(), sw: { 1: '첫 안전지대에 도착하면 바로 다음 두 마리의 손을 봐 둠.' },
            kp: ['손 반대쪽 둘이 겹치는 곳'] },

          { h: '달볕 걸음 + 백업 댄스 두 번: 탱커 · 힐러 유도 → 딜러 유도', en: 'Moonburn + Back-up Dance ×2', cast: '백업 댄스',
            d: [...D0(), ...FR4([[-25, -96], [25, 96]], 1, 2), ...MB(1, 1, 1, 'warn'), ...FR4(DIA(25), 1, 4, 2), ...MB(1, 1, 2), ...[[-19, -39], [19, -39], [19, 39], [-19, 39]].map((p, i) => FRC(DIA(25)[i], p, 2, 'bad', { ok: [['T1'], ['H2'], ['T2'], ['H1']][i] })),
              ...FR4([[-50, -96], [50, 96]], 3, 4, 6), ...MB(1, 0, 3, 'warn'), ...MB(1, 0, 4), ...[[-64, -36], [64, -36], [64, 36], [-64, 36]].map((p, i) => FRC(DIA(25)[i], p, 4, 'bad', { ok: [['D3'], ['D4'], ['D2'], ['D1']][i] }))],
            cap: '개구리 둘의 달볕 걸음(안쪽 또는 바깥쪽 안전)과 대각선 개구리 넷의 백업 댄스가 함께 → 첫 번째는 탱커와 힐러가 유도하고 딜러는 가운데, 두 번째는 반대 · 1번 T1 · D3 / 2번 H2 · D4 / 3번 T2 · D2 / 4번 H1 · D1 · 첫 번째가 안쪽이면 두 번째는 바깥쪽 · 배치는 예시',
            start: 0,
            steps: [
              '[달볕 걸음 1] 바깥 세 줄씩을 두르는 개구리 둘과 대각의 개구리 넷(예시): 안전한 가운데 두 줄에서 탱커와 힐러가 자기 번호 쪽 개구리에 붙음.',
              '[백업 댄스 1] 부채꼴 넷이 탱커와 힐러에게: 딜러는 보스 발밑에 모여 있어 무사.',
              '[달볕 걸음 2] 이번에는 가운데 네 줄을 두름: 바깥 두 줄로 나가고 딜러가 자기 번호 쪽 개구리에 붙음.',
              '[백업 댄스 2] 부채꼴 넷이 딜러에게: 탱커와 힐러는 서쪽 끝과 동쪽 끝 가운데 높이에서 무사.'
            ],
            seq: [
              { s: '안쪽 안전', cast: '달볕 걸음', by: FG, form: { [DG]: '' }, bm: { [FG]: [[-96, -96], [-96, 40]], [NM(FG, 1)]: [[96, 96], [96, -40]] }, mv: { T1: [-19, -39], H2: [19, -39], T2: [19, 39], H1: [-19, 39], D3: [-8, -15], D4: [8, -15], D1: [-8, 15], D2: [8, 15] }, face: 0, uface: { [FG]: 0, [NM(FG, 1)]: 180, [NM(FG, 2)]: 315, [NM(FG, 3)]: 45, [NM(FG, 4)]: 135, [NM(FG, 5)]: 225 }, mk: TH, mkc: ORA },
              { s: '부채꼴 1', cast: '백업 댄스', by: FG, bm: { [FG]: [[-96, 96], [-25, 96]], [NM(FG, 1)]: [[96, -96], [25, -96]] }, face: 0, uface: { [FG]: 90, [NM(FG, 1)]: 270, [NM(FG, 2)]: 24, [NM(FG, 3)]: 336, [NM(FG, 4)]: 204, [NM(FG, 5)]: 156 } },
              { s: '바깥쪽 안전', cast: '달볕 걸음', by: FG, bm: { [NM(FG, 6)]: [-50, 40], [NM(FG, 7)]: [50, -40] }, mv: { D3: [-64, -36], D4: [64, -36], D2: [64, 36], D1: [-64, 36], T1: [-82, -7], H1: [-70, 7], H2: [82, -7], T2: [70, 7] }, face: 0, uface: { [NM(FG, 6)]: 0, [NM(FG, 7)]: 180, [NM(FG, 2)]: 286, [NM(FG, 3)]: 74, [NM(FG, 4)]: 106, [NM(FG, 5)]: 254 }, mk: DP, mkc: ORA },
              { s: '부채꼴 2', cast: '백업 댄스', by: FG, bm: { [NM(FG, 6)]: [-50, 96], [NM(FG, 7)]: [50, -96] }, face: 0, uface: { [NM(FG, 6)]: 0, [NM(FG, 7)]: 180, [NM(FG, 2)]: 286, [NM(FG, 3)]: 74, [NM(FG, 4)]: 106, [NM(FG, 5)]: 254 } }
            ],
            roles: [['1번 · 첫 유도', ''], ['3번 · 첫 유도', ''], ['4번 · 첫 유도', '광역 치유'], ['2번 · 첫 유도', '광역 치유'], ['4번 · 둘째 유도', ''], ['3번 · 둘째 유도', ''], ['1번 · 둘째 유도', ''], ['2번 · 둘째 유도', '']],
            sw: { 1: '유도하지 않는 네 명은 개구리에서 더 멀어야 함 → 먼저 맞은 사람이 또 맞으면 사망.' },
            kp: ['탱커 · 힐러 → 딜러', '안쪽 ↔ 바깥쪽'] },

          { h: '개구리 둘 + 보스 동시: 1/8 칸만 안전 → 숨은 명곡', en: 'Do the Hustle (all) → Deep Cut', cast: '신나게 춤추자',
            d: [...D0(), ...FR4([[50, -50], [50, 50]], 1, 2), HF('W', 1, 'warn'), HF('W', 2), F18([50, -50], 315, 2), F18([50, 50], 45, 2), AIM([-20, -29], 45, 3, 'bad', { ok: ['T1'] }), AIM([25, -28.5], 45, 3, 'bad', { ok: ['T2'] })],
            cap: '개구리 둘과 보스가 한꺼번에 절반씩 → 무대의 1/8만 안전 · 보스는 북쪽을 보고 왼쪽 또는 오른쪽 → 보스의 반대쪽 절반으로 먼저 간 뒤 개구리 손을 보고 위아래를 정함 → 곧바로 숨은 명곡 · 방향은 예시',
            start: 0,
            steps: [
              '[신나게 춤추자] 보스가 서쪽 손을 듦(예시): 먼저 동쪽 절반으로 간 뒤 북동과 남동 개구리의 손을 봄.',
              '[신나게 춤추자] 세 절반이 함께 터짐: 남쪽에서 가운데 선 바로 동쪽 1/8 칸만 안전.',
              '[숨은 명곡] 두 탱커에게 부채꼴: T1은 11시, T2는 1시 · 나머지는 남쪽 · 큰 방어 기술로 받음.'
            ],
            seq: [
              { s: '보스 먼저', cast: '신나게 춤추자', by: DG, form: { [DG]: '왼', [FG]: '오른', [NM(FG, 1)]: '오른' }, mv: HE, face: 0, uface: { [FG]: 225, [NM(FG, 1)]: 315 }, mk: [] },
              { s: '1/8 칸', cast: '신나게 춤추자', by: DG, mv: { T1: [7, 34], T2: [19, 34], D1: [7, 47], D2: [21, 47], H1: [8, 60], H2: [24, 60], D3: [9, 73], D4: [27, 73] }, face: 0, uface: { [FG]: 225, [NM(FG, 1)]: 315 } },
              { s: '11시 · 1시', cast: '숨은 명곡', by: DG, form: { [DG]: '' }, mv: S(CLU([0, 34]), { T1: [-20, -29], T2: [25, -28.5] }), face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['11시', '큰 방어 기술'], ['1시', '큰 방어 기술'], ['탱커 회복', '보호막'], ['탱커 회복', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '개구리부터 보면 늦음 → 보스 절반을 먼저 피하고 그 안에서 위아래만 고르기.' },
            kp: ['보스 → 개구리 순서로 보기'] }
        ] },

      { id: 'ar5s7', name: '마지막', color: '#b03030',
        wake: '8분 43초 · 댄싱 필드가 여덟 번 도는 동안 비트 → 안팎 → 비트.',
        cards: [
          { h: '댄싱 필드 2: 8비트 → 안에서 밖으로 → 4비트', en: 'Funky Floor 2 + Eighth / Quarter Beats + Inside Out', cast: '댄싱 필드',
            d: [...D0(), ...CB(0, 1, 'warn'), ...CB(0, 2, 'bad', 3), ...SPZ({ T1: TL(3, 2), D1: TL(2, 3), D2: TL(5, 4), T2: TL(4, 5), D3: TL(0, 1), D4: TL(6, 1), H1: TL(0, 3), H2: TL(7, 4) }, 25, 2), ZC(C0, 35, 3), DN(C0, 25, 200, 4), ...CB(1, 5), ...PAIR([TL(4, 2), TL(3, 5), TL(1, 3), TL(6, 4)], 20, 5)],
            cap: '바둑판이 4초마다 터지는 동안 비트 → 안에서 밖으로(또는 밖에서 안으로) → 다른 비트 · 8비트: 탱커와 근거리 딜러는 보스 둘레, 힐러와 원거리 딜러는 바깥 · 4비트: T1 · D1 앞, T2 · D2 뒤, H1 · D3 서쪽, H2 · D4 동쪽 · 순서는 예시',
            start: 0,
            steps: [
              '[댄싱 필드] 주황색 칸을 보고 미리 산개 자리의 빈 칸으로: 탱커와 근거리 딜러는 안쪽, 힐러와 원거리 딜러는 바깥쪽.',
              '[8비트] 바둑판과 저마다 5m 원이 겹침: 빈 칸에서 서로 떨어져 무사.',
              '[안에서 밖으로 1] 7m 원과 바둑판: 원 밖 빈 칸에 그대로.',
              '[안에서 밖으로 2] 5m 밖이 터짐: 발밑으로 들어갔다가 다음 빈 칸으로.',
              '[4비트] 바둑판과 4m 쉐어: 앞 · 뒤 · 서 · 동의 빈 칸에서 둘씩 나눠 맞음.'
            ],
            seq: [
              { s: '빈 칸 산개', cast: '댄싱 필드', by: DG, mv: { T1: TL(3, 2), D1: TL(2, 3), D2: TL(5, 4), T2: TL(4, 5), D3: TL(0, 1), D4: TL(6, 1), H1: TL(0, 3), H2: TL(7, 4) }, face: 0, mk: [] },
              { s: '저마다 원', cast: '8비트', by: DG, face: 0, mk: R8, mkc: ORA },
              { s: '원', cast: '안에서 밖으로', by: DG, face: 0, mk: [] },
              { s: '도넛', cast: '안에서 밖으로', by: DG, mv: CLK(18, 19), face: 0 },
              { s: '둘씩', cast: '4비트', by: DG, mv: { T1: [7, -37.5], D1: [18, -37.5], T2: [-18, 37.5], D2: [-7, 37.5], H1: [-57, -12.5], D3: [-68, -12.5], H2: [57, 12.5], D4: [68, 12.5] }, face: 0, mk: DP, mkc: GRN }
            ],
            roles: [['보스 앞', ''], ['보스 뒤', ''], ['서쪽 바깥', '보호막'], ['동쪽 바깥', '보호막'], ['앞 · 서쪽', ''], ['뒤 · 동쪽', ''], ['서쪽 바깥', ''], ['동쪽 바깥', '']],
            sw: { 4: '4비트에서는 딜러가 짝인 탱커 · 힐러의 칸으로 감.' },
            kp: ['빈 칸 먼저', '비트 → 안팎 → 비트'] },

          { h: '이 순간을 즐기자 ×2 → 최종 집합 → 격노', en: 'Celebrate Good Times ×2 → Frogtourage Finale → Hi-NRG Fever', cast: '광적인 밤의 열기',
            d: [...D0(), ...FRS(2)],
            cap: '9분 18초와 9분 28초에 전체 피해 두 번 → 9분 48초 최종 집합 → 광적인 밤의 열기(약 10분 3초에 끝나면 전멸)',
            start: 0,
            steps: [
              '[이 순간을 즐기자] 전체 피해가 10초 간격으로 두 번: 남은 경감과 광역 치유를 나눠 씀.',
              '[최종 집합] 북쪽 단상에 개구리 여덟: 격노가 시작되니 남은 공격 기술을 모두 씀.',
              '[광적인 밤의 열기] 시전이 끝나면 전멸: 그 전에 쓰러뜨림.'
            ],
            seq: [
              { s: '전체 피해 ×2', cast: '이 순간을 즐기자', by: DG, mv: HOME, face: 'T1', tint: FLASH, hits: { n: 2 }, mk: [] },
              { s: '개구리 여덟', cast: '최종 집합', by: DG, face: 180, uface: FFC },
              { s: '격노', cast: '광적인 밤의 열기', by: DG, form: S({ [DG]: '포즈' }, FFM(['왼', '오른', '왼', '오른', '왼', '오른', '왼', '오른'])), face: 180, uface: FFC }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['약 10분 3초 격노'] }
        ] }
    ])),
    GL: [
      ['신청곡 A · B', '산개가 달라?', '늘 같은 자리 · A = 부채꼴 셋, B = 힐러 직선 둘.'],
      ['디스코 지옥', '몇 명씩?', '조명 하나에 한 명 · 방금 터진 칸.'],
      ['겟 다운!', '맞은 뒤에는?', '같은 역할 쪽으로 비켰다가 제자리로.'],
      ['알파 · 베타', '어떻게 풀어?', '시간이 같은 짝과 폭발을 겹치기.'],
      ['백업 댄스', '누가 맞아?', '개구리에 가장 가까운 사람 · 두 번이면 사망.'],
      ['4비트 · 8비트', '차이는?', '4 = 둘씩 쉐어 · 8 = 저마다 산개.']
    ],
    EV: [
      ['ar5s0', 15, '숨은 명곡', 'tb', 'T1', 1, 2],
      ['ar5s0', 40, '신청곡 A / B', 'big', null, 2, 5],
      ['ar5s0', 59, '신청곡 B / A', 'big', null, 3, 5],
      ['ar5s0', 65, '이 순간을 즐기자', 'aoe', null, 0, 2],
      ['ar5s1', 77, '디스코 지옥', 'aoe', null, 0, 1],
      ['ar5s1', 122, '신청곡 A / B', 'big', null, null, 0],
      ['ar5s1', 128, '이 순간을 즐기자', 'aoe', null, null, 0],
      ['ar5s1', 136, '숨은 명곡', 'tb', 'T1', null, 0],
      ['ar5s2', 155, '겟 다운! ×8', 'big', null, 0, 2],
      ['ar5s2', 209, '레츠 포즈!', 'aoe', null, 1, 7],
      ['ar5s3', 243, '4비트 / 8비트', 'big', null, 0, 2],
      ['ar5s3', 251, '8비트 / 4비트', 'big', null, 0, 4],
      ['ar5s3', 276, '신청곡 A / B', 'big', null, 1, 5],
      ['ar5s3', 284, '숨은 명곡', 'tb', 'T1', null, 0],
      ['ar5s3', 290, '이 순간을 즐기자', 'aoe', null, null, 0],
      ['ar5s4', 316, '4비트 / 8비트', 'big', null, 0, 4],
      ['ar5s4', 324, '디스코 지옥', 'aoe', null, 1, 1],
      ['ar5s4', 335, '백업 댄스 1', 'big', null, 1, 3],
      ['ar5s4', 345, '백업 댄스 2', 'big', null, 1, 5],
      ['ar5s4', 357, '신청곡 A / B', 'big', null, null, 0],
      ['ar5s4', 363, '이 순간을 즐기자', 'aoe', null, null, 0],
      ['ar5s5', 383, '겟 다운! ×8', 'big', null, 0, 1],
      ['ar5s5', 428, '레츠 포즈!', 'aoe', null, 0, 6],
      ['ar5s6', 479, '백업 댄스 1', 'big', null, 1, 2],
      ['ar5s6', 495, '백업 댄스 2', 'big', null, 1, 4],
      ['ar5s6', 512, '숨은 명곡', 'tb', 'T1', 2, 3],
      ['ar5s7', 531, '4비트 / 8비트', 'big', null, 0, 2],
      ['ar5s7', 551, '8비트 / 4비트', 'big', null, 0, 5],
      ['ar5s7', 558, '이 순간을 즐기자', 'aoe', null, 1, 1],
      ['ar5s7', 568, '이 순간을 즐기자', 'aoe', null, 1, 1],
      ['ar5s7', 603, '광적인 밤의 열기(격노)', 'big', null, 1, 3]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '크루저급(영웅) 1 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1020 아르카디아 선수권: 크루저급(영웅) 1 · 댄싱 그린(BNpcName 13778) · 개구리 댄서(13779) · 집중 조명(13780) · 숨은 명곡(A721 · A722 45도) · 신청곡 A / B 예약(A780 · A781) · 두 번 / 세 번 / 네 번 흔들고 포즈 후 신청곡(A728~A742 · A4DB~A4E0) · 신청곡 A(A783 45도) · 신청곡 B(A784 50m × 8m) · 이 순간을 즐기자(A723) · 디스코 지옥(A756) · 야유 폭탄(A758) · 댄싱 필드(A752 · A753 5m 칸) · 안에서 밖으로 / 밖에서 안으로(A77C~A77F · 93C2~93C5 7m · 5~40m) · 댄서 집합(9A32) · 아르카디아의 밤의 열기(A760) · 겟 다운!(9BE4 · A762~A765) · 레츠 댄스!(A76A · A76D · A76E · 9BDD) · 음향 폭발 · 무음 폭발 · 음향 대폭발(A766~A769 · 9A33~9A36 2m) · 레츠 포즈!(A76F · A770) · 박자 타기(A754 · A755) · 4비트(A75B · A75C 4m) · 8비트(A75D · A75E 5m) · 컴 온! 개구리 댄서(A75F) · 달볕 걸음(A773 · A774 40m × 15m) · 백업 댄스(A777 · A778 45도) · 아르카디아의 밤의 열기 앙코르(A370) · 레츠 댄스, 댄스, 댄스!(A390~A395) · 신나게 춤추자(A724 · A725 · A775 · A776 180도) · 최종 집합(A4E1) · 광적인 밤의 열기(A779).'
      + ' 자료: 한국 공략 시트 둘(시각 · 징 · 산개 자리 · 조명 담당 · 유도 순서) · 공개 타임라인(cactbot r5s) · 공개 모듈(BossmodReborn M05S: 조명 여덟의 자리 · 물결의 빈 줄 · 원과 도넛 크기 · 겟 다운! 순서) · 일본 공략 글(안전지대 보는 법). 시트의 자리는 한국 파티 찾기에서 널리 쓰는 방식으로 다른 한국 글에도 같은 이름으로 나옴.'
      + ' 확인 못 함: 영문 위키의 영웅 문서에는 기술 설명이 없음 · 박자 타기 물결이 비트가 터지는 순간 정확히 몇째 칸에 있는지(그림은 앞 절반 · 뒤 절반으로 나눔) · 개구리가 네모를 긋는 정확한 길 · 댄서 집합 때 보스와 개구리가 보는 방향(그림은 남쪽 · 손의 동서남북만 봄) · 대상 · 방향 · 배치는 모두 무작위라 그림은 예시 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 신청곡 A 는 영문 자료들이 역할별로 모여 받는 부채꼴로 적음 → 여기서는 한국 공략 시트의 고정 산개(한 명씩 따로 받음)를 따름. 그림에서 줄인 것: 백업 댄스는 조명과 개구리 배치 네 가지 가운데 하나만 그림 · 디스코 지옥 1의 바둑판 여덟 번 가운데 네 번만 그림.'
      + ' 엔진 바람: 바둑판 바닥을 한 장으로 그리는 장판(지금은 칸마다 따로 그림) · 디버프 남은 시간 표시 · 개구리의 뒷걸음(지금은 앞으로 걸음).'
  });
})();
