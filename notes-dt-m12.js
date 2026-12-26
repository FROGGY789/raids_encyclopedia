/* notes-dt-m12.js — 아르카디아 선수권: 헤비급 4 + 헤비급(영웅) 4 (린드블룸 · 전반 + 후반)
 * 열쇠 arh4 · arhs4 · 페이즈 ar12n0~ · ar12s0~ · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1074 · 1075 · BNpcName 14378~14384 · Action B465~B494 · B495~B53E · BBDA~BBE3 한글 이름 · 범위)
 *       · 영문 위키(일반 기술 설명 · 순서) · 공개 타임라인(cactbot r12n · r12s) · 공개 모듈(BossmodReborn M12N · M12S 전반 · 후반 크기 · 무너지는 바닥 자리) · 한국 공략 시트(시각 · 자리 그림)
 * 지형: 전반과 일반 = 40 × 30m 네모 무대(보스는 북쪽 가장자리) · 후반 = 반지름 20m 둥근 무대 → 이면 = 반지름 10m 섬 둘. 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain) · 날것 sq/gq 만 씀 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const LB = '린드블룸', LBC = '#b03038', FL = '극장 바닥', FR = '원형 바닥', HE = '머리', HA = '손', FS = '살점', OR = '구슬', CL = '인간형 분열체', MO = '모방세포', MS = '마나 구체', BH = '블랙홀', TR = '공간의 균열';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a', WHT = '#ffffff';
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
  // 카드 마무리(모든 카드에 한 번): ① 걷는 길이 보스 · 쫄 몸(r 7 이상)을 뚫으면 둘레를 돌아가는 경로점을 넣음 ② 경기장 밖으로 넘치는 장판은 clip:1 로 자름(사람을 따라다니는 원은 그 장면의 사람 자리에서)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) || (v[0] && v[0].at) ? v.map(x => pts(x)[0]) : [v.pol ? P(v[0], v[1]) : v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - (A.w || 64), Math.abs(p[1]) - (A.h || 96)) : Math.hypot(p[0], p[1]) - 100;
      const U = d.filter(o => o && o.b && !/바닥/.test(o.b) && (o.r || 11) >= 7 && !o.on && end(o)).map(o => ({ n: String(o.b), p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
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
  const SQ = { arena: 'rect', w: 100, h: 75, rail: false }, RD = { arena: 'circle', r: 100, rail: false };
  const BN = [0, -92]; // 보스는 무대 북쪽 가장자리 밖에서 솟음
  // 징(한국 파티): 전반 A~D = 한가운데 둘레 동서남북 · 4 · 1 · 3 · 2 = 북서 · 북동 · 남서 · 남동
  const MKS = [{ m: 'A', xy: [0, -26] }, { m: 'B', xy: [26, 0] }, { m: 'C', xy: [0, 26] }, { m: 'D', xy: [-26, 0] }, { m: '4', xy: [-76, -48] }, { m: '1', xy: [76, -48] }, { m: '3', xy: [-76, 48] }, { m: '2', xy: [76, 48] }];
  const FLU = (md = '전체') => ({ b: FL, xy: C0, r: 20, c: '#a89c86', md, nl: 1 });
  const D0 = (o = {}, fl) => [SQ, Object.assign({ b: LB, xy: BN, r: 14, c: LBC }, o), FLU(fl), ...MKS];
  // 후반 징: A~D 바깥(14m) · 1~4 안쪽(8m) 북 · 동 · 남 · 서
  const MKR = [{ m: 'A', xy: [0, -69] }, { m: 'B', xy: [69, 0] }, { m: 'C', xy: [0, 69] }, { m: 'D', xy: [-69, 0] }, { m: '1', xy: [0, -41] }, { m: '2', xy: [41, 0] }, { m: '3', xy: [0, 41] }, { m: '4', xy: [-41, 0] }];
  const DR = (o = {}, fl) => [RD, Object.assign({ b: LB, xy: C0, r: 12, c: LBC, md: '사람' }, o), { b: FR, xy: C0, r: 20, c: '#8a6844', md: fl || undefined, nl: 1 }, ...MKR];
  const FM = f => ({ [LB]: f }), FLR = f => ({ [FL]: f });

  /* ---- 그림 도우미 ---- */
  const UN = (n, i, p, r, c, md, sq, gq, o = {}) => Object.assign({ b: NM(n, i), xy: p, r, c, nl: i ? 1 : 0 }, md ? { md } : {}, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, o);
  const CIR = (pts, r, sq, k = 'bad', gq = sq, o = {}) => pts.map(p => ZC(p, r, sq, k, gq, o));
  const FLESH = (pts, sq, gq, i0 = 0) => pts.map((p, i) => UN(FS, i + i0, p, 10, '#a83830', '덩이', sq, gq));
  const BURST = (pts, w, b) => [...CIR(pts, 60, w, 'warn', b - 1), ...CIR(pts, 60, b)];
  const RAY = (a, to, w, sq, k = 'bad', gq = sq, o = {}) => { const L = Math.hypot(to[0] - a[0], to[1] - a[1]) || 1; return BQ(a, [r1(a[0] + (to[0] - a[0]) / L * 300), r1(a[1] + (to[1] - a[1]) / L * 300)], w, sq, k, gq, o); };
  const TWR = (pts, a, b, c = '#ffd860', r = 15) => [...(b > 1 ? pts.map(p => ZC(p, r, a, 'buf', b - 1, { c, fall: 0 })) : []), ...pts.map(p => ZC(p, r, b, 'buf', b, { c }))];
  const HD = (a, b) => (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360;
  const VAL = o => Object.values(o);
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  const FACE = (pos, dir, w, sq, k = 'bad') => Object.keys(pos).map(r => CN(pos[r], dir[r], w, sq, k, sq, { ok: [r], c: ORA })); // 저마다 정해진 쪽으로 나가는 부채꼴

  /* ---- 공통 자리 ---- */
  const S8 = [[-7, -13], [7, -13], [-19, -5], [19, -5], [-7, 2], [7, 2], [-13, 14], [13, 14]], SC = (c, f = 1, o = R8) => GO(o, S8.map(p => [r1(c[0] + p[0] * f), r1(c[1] + p[1] * f)]));
  const G4 = (list, c, f = 1) => GO(list, [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].map(p => [r1(c[0] + p[0] * f), r1(c[1] + p[1] * f)]));
  const TWO = (a, c) => ({ [a[0]]: [r1(c[0] - 6), c[1]], [a[1]]: [r1(c[0] + 6), c[1]] }), TWOV = (a, c) => ({ [a[0]]: [c[0], r1(c[1] - 6)], [a[1]]: [c[0], r1(c[1] + 6)] });
  const A8 = { T1: 0, H2: 90, T2: 180, H1: 270, D4: 45, D2: 135, D1: 225, D3: 315 }, CLK = (d, rot = 0, c = C0) => Object.fromEntries(Object.entries(A8).map(([k, a]) => [k, P(a + rot, d, c)]));
  const HOME = { T1: [-14, -46], T2: [14, -46], D1: [-32, -34], D2: [32, -34], H1: [-36, 30], H2: [36, 30], D3: [-13, 44], D4: [13, 44] };
  // 탐욕스러운 손길: 머리가 서쪽(-1) 또는 동쪽(1) · 꼭짓점에서 120도
  const RRP = s => [s * 44, -10], RR = (s, sq, k = 'bad', gq = sq) => Object.assign(CN(RRP(s), s < 0 ? 90 : 270, 120, sq, k, gq), { len: 175 });
  const HEAD = (s, sq, gq, i = 0) => UN(HE, i, [s * 52, -10], 9, '#a02a28', '팔', sq, gq);
  const HALF = (s, sq, k = 'bad', gq = sq) => BQ([s * 50, -75], [s * 50, 75], 100, sq, k, gq);
  // 살점 두 무늬(한국 시트 그림) · 안전한 곳: 갑 = 북서 모서리와 동쪽 끝 · 을 = 북동 모서리와 서쪽 끝
  const FA = [[-17, -42], [62, -59], [-47, 2], [-33, 45], [44, 48], [-89, 74]], FB = [[-54, -50], [-17, -42], [29, -36], [-34, 44], [56, 38], [-89, 72]];
  const COIL = (o = {}) => Object.assign({ b: LB, xy: C0, r: 14, c: LBC, md: '똬리' }, o);

  const SRCS = savage => [
    ['한섭 게임 데이터 · Action / BNpcName / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 콘텐츠 이름'],
    ['영문 위키(consolegameswiki) · AAC Heavyweight M4' + (savage ? ' (Savage)' : ''), 'https://ffxiv.consolegameswiki.com/wiki/AAC_Heavyweight_M4' + (savage ? '_(Savage)' : ''), savage ? '콘텐츠 정보' : '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r12s' : 'r12n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r12s' : 'r12n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M12SP1Lindwurm · M12SP2Lindwurm' : 'M12NLindwurm'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 무너지는 바닥 자리' + (savage ? ' · 섬 자리' : '')],
    ...(savage ? [['한국 공략 시트 · 헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 8178 글)', 'https://www.inven.co.kr/board/ff14/4338/8178', '한국 파티 징 · 자리 그림 · 처리 순서 · 시각'], ['인벤 팁과 노하우 8183 글 · 헤비급(영웅) 요령', 'https://www.inven.co.kr/board/ff14/4338/8183', '마나 구체 안전지대 · 바람 탑 자리']] : [])
  ];

  /* =========================== 일반 =========================== */
  const W8 = SC([-60, 14], 1.1), E8 = SC([60, 14], 1.1);
  const NWS = SC([-80, -52], 0.8), STW = SC([-76, 10], 0.9), IN8 = CLK(23), NEP = [[83, -72], [90, -72], [97, -72], [90, -62], [97, -62], [90, -52], [97, -52], [97, -42]], NE8 = GO(R8, NEP), NW8 = GO(R8, NEP.map(p => [-p[0], p[1]]));
  // 세포 폭발: 반지름 6m 여덟 (서로 12m 넘게)
  const SP8 = { D1: [-78, -42], T1: [-32, -50], T2: [32, -50], D2: [78, -42], H1: [-72, 32], D3: [-24, 48], D4: [24, 48], H2: [72, 32] };
  // 무너진 뒤: 서쪽부터 남 · 북 · 남 · 북 판이 남음
  const TL4 = S(G4(['T1', 'H1', 'D1', 'D3'], [-25, -44], 0.95), G4(['T2', 'H2', 'D2', 'D4'], [25, 44], 0.95));
  const TLB = S(G4(['T1', 'H1', 'D1', 'D3'], [-25, -44], 0.95), G4(['T2', 'H2', 'D2', 'D4'], [75, -44], 0.95));
  const VSP = { T1: [-76, 16], H1: [-76, 56], D1: [-25, -18], D3: [-25, -58], D2: [25, 18], H2: [25, 58], T2: [76, -16], D4: [76, -58] };
  const HOL = [[-82, -52], [-66, -20], [-34, 22], [-18, 54], [18, -54], [34, -20], [66, 20], [82, 54]], TLX = [[-75, -37.5], [-25, 37.5], [25, -37.5], [75, 37.5]];
  const TBQ = (sq, k = 'bad') => TLX.map(p => BQ([p[0], p[1] - 37.5], [p[0], p[1] + 37.5], 50, sq, k));
  const COLB = (x, sq, k = 'bad') => BQ([x, 75], [x, -75], 50, sq, k);
  // 방향성 충격파: 여덟이 둥글게 서서 바깥으로
  const FW8 = { T1: [-22, -46], T2: [22, -46], D1: [-62, -30], D2: [62, -30], H1: [-62, 20], H2: [62, 20], D3: [-22, 44], D4: [22, 44] }, FWD = { T1: 0, T2: 0, D1: 270, D2: 90, H1: 270, H2: 90, D3: 180, D4: 180 };
  const LANE5 = [-80, -40, 0, 40, 80], LNO = [2, 0, 4, 1, 3];
  const LN = (i, sq, k = 'bad') => BQ([LANE5[LNO[i]], -75], [LANE5[LNO[i]], 75], 40, sq, k);
  const EDG = GO(R8, [[91, -58], [91, -46], [91, -34], [91, -22], [91, -10], [91, 2], [91, 14], [91, 26]]);
  const LSP = { T1: [-22, -52], D1: [-46, -14], H1: [-24, 24], D3: [-50, 54], T2: [-86, -52], D2: [-88, 20], H2: [14, 56], D4: [16, -12] };

  H.add({
    key: 'arh4', raid: '아르카디아 선수권: 헤비급 4', en: ['aac heavyweight m4', 'm12n', 'r12n'], names: ['아르카디아 선수권: 헤비급 4', '헤비급 4층'], lv: 100,
    BC: { [LB]: LBC, [HE]: '#a02a28', [FS]: '#a83830' },
    ov: { title: '한눈에 보는 헤비급 4', one: '자란 팔과 움직이는 머리를 보고 피하는 레이드',
      lines: ['**자란 팔** 쪽 절반이 위험', '**머리**가 가면 그 머리 뒤로', '**똬리** = 세 번 돌면 밖으로', '**되살아난 뒤** = 터진 줄로'],
      wipe: '똬리 안 · 무대 밖',
      text: '40 × 30m 네모 무대 · 밖으로 떨어지면 사망. 피의 허물(절반) → 탐욕스러운 손길(부채꼴) → 대폭발(살점) → 잔혹한 똬리 → 세포 부착(산개) → 무대가 무너지고 분열된 재앙 → 앞뒤로 밀리는 충격파와 쉐어 → 앞의 기술을 섞어 되풀이. 체력을 0으로 만들면 되살아나 세포 폭주를 되풀이함.',
      flow: [['팔', '피의 허물 · 재앙의 숨결', '자란 팔 반대쪽', LBC], ['머리', '탐욕스러운 손길', '머리 뒤로', '#a02a28'], ['똬리', '뱀껍질 균열 · 옥죄기', '트인 곳으로 나감', '#6e6a70'], ['되살아남', '세포 폭주', '방금 터진 줄로', PUR]] },
    PH: LINK(FIX([
      { id: 'ar12n0', name: '피의 허물', color: LBC,
        wake: '40 × 30m 네모 무대 · 밖으로 떨어지면 사망.',
        cards: [
          { h: '준비 · 추천 징 · 아르카디아의 배후자 = 전체 피해', en: 'Waymarks · The Fixer', cast: '아르카디아의 배후자',
            d: [...D0()],
            cap: '추천 징(예시): A~D = 한가운데 둘레 동서남북 · 4 · 1 · 3 · 2 = 북서 · 북동 · 남서 · 남동 · 아르카디아의 배후자 = 전체 피해 · 보통 공격은 탱커 둘에게 함께 들어옴',
            start: HOME,
            steps: [
              '[추천 징] A~D = 한가운데 둘레 · 1~4 = 모서리 쪽(예시): 보스는 북쪽 가장자리에서 움직이지 않음.',
              '[아르카디아의 배후자] 피할 수 없는 전체 피해: 가볍게 회복하고 넘김.'
            ],
            seq: [
              { s: '추천 징', mv: CLK(44), face: 180 },
              { s: '전체 피해', cast: '아르카디아의 배후자', by: LB, mv: HOME, face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['무대 밖 = 사망'] },

          { h: '피의 허물 → 재앙의 숨결 = 자란 팔 쪽 절반', en: 'Bloodshed · Serpentine Scourge', cast: '피의 허물',
            d: [...D0(), HALF(-1, 2, 'warn'), HALF(-1, 3)],
            cap: '피의 허물 = 한쪽 팔이 용의 머리로 자라남 → 재앙의 숨결 = 자란 팔 쪽 무대 절반(폭 20m) · 장판은 터지기 직전에만 보임 · 어느 팔인지는 예시(서쪽)',
            start: 0,
            steps: [
              '[피의 허물] 보스의 한쪽 팔이 용의 머리로 크게 자라남: 어느 쪽인지 봄(예시 서쪽).',
              '[재앙의 숨결] 자란 팔의 반대쪽 절반으로: 장판이 늦게 나오니 미리 건너감.',
              '[재앙의 숨결] 자란 팔 쪽 절반이 터짐: 반대쪽에서 무사.'
            ],
            seq: [
              { s: '팔을 봄', cast: '피의 허물', by: LB, form: FM('서머리'), mv: HOME, face: 180, mk: [] },
              { s: '반대쪽으로', cast: '재앙의 숨결', by: LB, mv: E8, face: 180 },
              { s: '절반', cast: '재앙의 숨결', by: LB, face: 180 }
            ],
            roles: RL(), sw: { 1: '팔이 자라고 약 8초 뒤에 터짐 → 장판을 기다리지 말고 팔만 보고 움직임.' },
            kp: ['자란 팔 반대쪽'] },

          { h: '탐욕스러운 손길 = 머리 뒤로 → 대폭발: 살점을 피함', en: 'Ravenous Reach · Burst', cast: '탐욕스러운 손길',
            d: [...D0(), HEAD(-1, 1, 3), RR(-1, 2, 'warn'), RR(-1, 3), ...FLESH(FA, 4, 5), ...BURST(FA, 4, 5)],
            cap: '탐욕스러운 손길 = 늘어난 팔의 머리가 무대 서쪽이나 동쪽 위로 옮겨가 앞으로 120도 부채꼴(35m) → 대폭발 = 살점마다 반지름 12m · 머리 방향과 살점 자리는 예시',
            start: 0,
            steps: [
              '[탐욕스러운 손길] 늘어난 팔의 머리가 무대 위로 옮겨감: 어느 쪽으로 가는지 봄(예시 서쪽).',
              '[탐욕스러운 손길] 머리는 무대 안쪽을 향함: 머리의 등 뒤, 무대 끝으로.',
              '[탐욕스러운 손길] 부채꼴이 무대 대부분을 덮음: 머리 뒤에서 무사.',
              '[대폭발] 살점 여섯이 떨어지고 크게 부풀음: 원이 닿지 않는 북서쪽 모서리로.',
              '[대폭발] 살점이 한꺼번에 터짐: 모서리에서 무사.'
            ],
            seq: [
              { s: '머리가 옮겨감', cast: '탐욕스러운 손길', by: LB, form: FM(''), uface: { [HE]: 90 }, face: 180, mk: [] },
              { s: '머리 뒤로', cast: '탐욕스러운 손길', by: LB, mv: STW, face: 180 },
              { s: '부채꼴', cast: '탐욕스러운 손길', by: LB, face: 180 },
              { s: '빈 모서리', cast: '대폭발', by: LB, mv: NW8, face: 180 },
              { s: '터짐', cast: '대폭발', by: LB, face: 180 }
            ],
            roles: RL(), kp: ['머리 뒤', '살점 = 12m'] },

          { h: '잔혹한 똬리 → 뱀껍질 균열 세 번 → 옥죄기 전에 밖으로', en: 'Cruel Coil · Skinsplitter · Constrictor', cast: '잔혹한 똬리',
            d: [...D0(), DN(C0, 45, 67, 2), DN(C0, 45, 67, 3), DN(C0, 45, 67, 4), ZC(C0, 65, 5)],
            cap: '잔혹한 똬리 = 모두 한가운데로 끌려가 5초 속박 · 보스가 9~13m를 둥글게 감쌈 · 뱀껍질 균열 = 반시계로 90도씩 돌며 닿으면 피해 · 옥죄기 = 안쪽 13m 즉사 · 트인 곳은 모서리 쪽(예시 남동에서 시작)',
            start: 0,
            steps: [
              '[잔혹한 똬리] 모두 한가운데로 끌려가 묶이고 보스가 둥글게 감쌈: 트인 곳을 찾음(예시 남동쪽).',
              '[뱀껍질 균열] 보스가 반시계로 90도 돎(1번): 몸에 닿지 않게 안쪽에 머묾.',
              '[뱀껍질 균열] 또 90도 돎(2번): 다음에 트일 쪽으로 조금씩 다가감.',
              '[뱀껍질 균열] 세 번째로 돌고 멈춤: 트인 곳(예시 남서쪽)으로 모두 나감.',
              '[옥죄기] 보스가 안쪽을 조여 버림: 밖에 있으면 무사, 안에 있으면 바로 사망.'
            ],
            seq: [
              { s: '끌려가 묶임', cast: '잔혹한 똬리', by: LB, form: FM('똬리'), bm: { [LB]: C0 }, mv: IN8, slide: 1, face: 135, mk: [] },
              { s: '한 번', cast: '뱀껍질 균열', by: LB, face: 45 },
              { s: '두 번', cast: '뱀껍질 균열', by: LB, mv: CLK(23, 20), face: 315 },
              { s: '세 번 → 밖으로', cast: '뱀껍질 균열', by: LB, mv: SC([-76, 54], 0.8), mvAfter: true, face: 225 },
              { s: '조임', cast: '옥죄기', by: LB, mv: SC([-76, 54], 0.8), face: 225 }
            ],
            roles: RL(), sw: { 3: '트인 곳이 아닌 데로 나가면 보스의 몸에 막힘 → 멈춘 자리를 보고 나감.' },
            kp: ['세 번 돌면 나감', '옥죄기 = 즉사'] },

          { h: '내장 파열 = 탱커 둘에게 하나씩', en: 'Visceral Burst', cast: '내장 파열',
            d: [...D0({ xy: C0, md: '똬리' }), ON('T1', [-60, -40], 30, 1, 'warn', 1), ON('T2', [60, -40], 30, 1, 'warn', 1), ON('T1', [-60, -40], 30, 2, 'bad', 2, { ok: ['T1'], c: TBC }), ON('T2', [60, -40], 30, 2, 'bad', 2, { ok: ['T2'], c: TBC })],
            cap: '내장 파열 = 탱커 둘에게 저마다 반지름 6m 탱커 버스터',
            start: 0,
            steps: [
              '[내장 파열] 탱커 둘에게 표시가 뜸: 서로 다른 쪽으로 벌리고 나머지는 남쪽.',
              '[내장 파열] 둘에게 하나씩 터짐: 방어 기술로 버팀.'
            ],
            seq: [
              { s: '좌우로', cast: '내장 파열', by: LB, form: FM(''), bm: { [LB]: { to: BN, tp: 1 } }, mv: S(HOME, { T1: [-60, -40], T2: [60, -40], D1: [-14, 6], D2: [14, 6], H1: [-22, 30], H2: [22, 30] }), face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '하나씩', cast: '내장 파열', by: LB, face: 180, hits: { n: 1 }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['서쪽', '방어 기술'], ['동쪽', '방어 기술'], ['남쪽', '탱커 치유'], ['남쪽', '탱커 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 둘 벌리기'] }
        ] },

      { id: 'ar12n1', name: '세포 부착', color: '#a83830',
        wake: '1분 50초쯤부터 · 디버프 시간이 다 되면 터짐.',
        cards: [
          { h: '세포 부착(기폭세포) → 손길 · 대폭발을 피한 뒤 산개', en: 'Grotesquerie · Ravenous Reach · Burst · Dramatic Lysis', cast: '세포 부착',
            d: [...D0(), HEAD(1, 1, 3), RR(1, 2, 'warn'), RR(1, 3), ...FLESH(FB, 4, 5), ...BURST(FB, 4, 5), ...SPZ(SP8, 30, 6)],
            cap: '세포 부착 = 모두에게 28초짜리 기폭세포 → 그 사이 탐욕스러운 손길과 대폭발 → 시간이 다 되면 세포 폭발 = 저마다 반지름 6m · 머리 방향과 살점 자리는 예시',
            start: 0,
            steps: [
              '[세포 부착] 모두에게 기폭세포가 붙음: 28초 뒤에 저마다 터짐.',
              '[탐욕스러운 손길] 머리가 동쪽으로 감(예시): 머리의 등 뒤, 동쪽 끝으로.',
              '[탐욕스러운 손길] 부채꼴이 서쪽까지 덮음: 머리 뒤에서 무사.',
              '[대폭발] 살점이 떨어져 부풀음: 원이 닿지 않는 북동쪽 모서리로.',
              '[대폭발] 살점이 터짐: 곧바로 흩어질 준비.',
              '[세포 폭발] 저마다 반지름 6m로 터짐: 여덟 명이 온 무대에 흩어짐.'
            ],
            seq: [
              { s: '기폭세포', cast: '세포 부착', by: LB, mv: HOME, uface: { [HE]: 270 }, face: 180, mk: R8, mkc: ORA },
              { s: '머리 뒤로', cast: '탐욕스러운 손길', by: LB, mv: SC([76, 10], 0.9), face: 180, mk: [] },
              { s: '부채꼴', cast: '탐욕스러운 손길', by: LB, face: 180 },
              { s: '빈 모서리', cast: '대폭발', by: LB, mv: NE8, face: 180 },
              { s: '터짐', cast: '대폭발', by: LB, face: 180 },
              { s: '산개', cast: '세포 폭발', by: LB, mv: SP8, face: 180, mk: R8, mkc: ORA }
            ],
            roles: [['북서쪽', ''], ['북동쪽', ''], ['서쪽', '광역 치유'], ['동쪽', '광역 치유'], ['북서쪽 끝', ''], ['북동쪽 끝', ''], ['남쪽 왼편', ''], ['남쪽 오른편', '']],
            sw: { 5: '대폭발이 끝나고 약 5초 뒤에 터짐 → 살점이 터지자마자 바로 흩어짐.' },
            kp: ['대폭발 → 산개'] },

          { h: '유혈의 허물 → 야성적인 분열: 원이 뜬 칸이 무너짐', en: 'Splattershed · Feral Fission · Bring Down the House', cast: '야성적인 분열',
            d: [...D0(), ...CIR(HOL, 10, 2, 'warn'), ...CIR(HOL, 10, 3), ...TBQ(3, 'warn'), ...TBQ(4)],
            cap: '유혈의 허물 = 전체 피해, 두 팔이 모두 자라남 · 화려한 등장 = 뱀이 드나드는 반지름 2m 원 · 장내를 흔드는 갈채 = 원이 뜬 칸(10 × 15m)이 무너짐 → 네 칸만 남고 뛰어오를 수 없게 됨 · 어느 네 칸인지는 두 가지(예시)',
            start: 0,
            steps: [
              '[유혈의 허물] 전체 피해와 함께 두 팔이 모두 자라남: 경감과 광역 회복.',
              '[야성적인 분열] 바닥에 작은 원이 여럿 생김: 원이 없는 칸을 찾음.',
              '[화려한 등장] 뱀이 원 자리를 뚫고 나옴: 원이 없는 두 칸에 네 명씩.',
              '[장내를 흔드는 갈채] 뱀이 지나간 칸이 모두 무너짐: 엇갈린 네 칸만 남음.'
            ],
            seq: [
              { s: '전체 피해', cast: '유혈의 허물', by: LB, form: FM('양머리'), mv: HOME, face: 180, tint: FLASH, mk: [] },
              { s: '작은 원', cast: '야성적인 분열', by: LB, face: 180 },
              { s: '빈 칸으로', cast: '화려한 등장', by: LB, mv: TL4, face: 180 },
              { s: '무너짐', cast: '장내를 흔드는 갈채', by: LB, form: FLR('갑'), face: 180 }
            ],
            roles: RL(), sw: { 3: '무너진 자리로 떨어지면 사망하고 뛰어서 건널 수도 없음 → 가운데 길이 이어질 때까지 기다림.' },
            kp: ['원이 없는 칸'] },

          { h: '분열된 재앙 = 두 줄 → 재앙 투하: 저마다 산개', en: 'Split Scourge · Venomous Scourge', cast: '분열된 재앙',
            d: [...D0({ md: '양머리' }, '갑'), UN(HE, 0, [-75, 86], 9, '#a02a28', '팔', 2, 3), UN(HE, 1, [25, 86], 9, '#a02a28', '팔', 2, 3), COLB(-75, 2, 'warn'), COLB(25, 2, 'warn'), COLB(-75, 3), COLB(25, 3), ...SPZ(VSP, 25, 4, ORA)],
            cap: '무대 가운데 가로 길(폭 10m)이 되살아남 → 분열된 재앙 = 머리 둘이 저마다 앞으로 폭 10m 직선 · 재앙 투하 = 저마다 반지름 5m · 머리가 나오는 줄은 예시',
            start: 0,
            steps: [
              '[장내를 흔드는 갈채] 가운데 가로 길이 되살아남: 이제 네 칸을 오갈 수 있음.',
              '[분열된 재앙] 용의 머리 둘이 두 줄 앞에 나타남(예시 남쪽): 머리가 없는 줄로 건너감.',
              '[분열된 재앙] 머리가 있는 두 줄이 터짐: 나머지 두 줄에서 무사.',
              '[재앙 투하] 저마다 반지름 5m로 터짐: 네 칸과 가운데 길에 고루 흩어짐.'
            ],
            seq: [
              { s: '길이 이어짐', cast: '장내를 흔드는 갈채', by: LB, form: FLR('갑복구'), face: 180, uface: { [HE]: 0, [HE + '#2']: 0 }, mk: [] },
              { s: '머리 없는 줄', cast: '분열된 재앙', by: HE, form: FM(''), mv: TLB, face: 180 },
              { s: '두 줄', cast: '분열된 재앙', by: HE, face: 180 },
              { s: '산개', cast: '재앙 투하', by: LB, form: FM('양머리'), mv: VSP, face: 180, mk: R8, mkc: ORA }
            ],
            roles: [['서쪽 칸 위', ''], ['동쪽 칸 아래', ''], ['서쪽 칸 끝', '광역 치유'], ['남쪽 칸 끝', '광역 치유'], ['북쪽 칸 아래', ''], ['남쪽 칸 위', ''], ['북쪽 칸 끝', ''], ['동쪽 칸 끝', '']],
            kp: ['머리 없는 줄', '산개 5m'] },

          { h: '세포 부착 → 앞뒤로 15m 밀리는 충격파 → 머리 뒤 쉐어', en: 'Grotesquerie · Shockwave · Fourth-Wall Fusion', cast: '세포 부착',
            d: [...D0({ md: '양머리' }, '갑복구'), AW([4, -18], [-66, -18], 2), AW([4, 20], [-66, 20], 2), HEAD(-1, 3, 4), RR(-1, 3, 'warn'), RR(-1, 4), ON('D1', [-83, 12.7], 30, 3, 'warn', 3, { c: GRN }), ON('D1', [-83, 12.7], 30, 4, 'buf', 4, { c: GRN })],
            cap: '세포 부착 = 저마다 앞 또는 뒤로 밀리는 살점(7초) · 한 명에게 기폭세포: 중폭(쉐어) · 모두에게 기폭세포: 지향 · 충격파 = 보는 방향 기준 앞이나 뒤로 15m · 견고한 마법 같은 넉백 방지로 막을 수 있음 · 머리 방향은 예시',
            start: 0,
            steps: [
              '[세포 부착] 발밑 화살표로 앞인지 뒤인지 확인: 가운데 가로 길에 모임.',
              '[충격파] 화살표가 서쪽 바닥을 향하게 몸을 돌림: 밖을 향하면 떨어짐.',
              '[충격파] 모두 15m 밀려남: 가로 길 위에 멈추고 머리의 등 뒤로.',
              '[세포 겹폭발] 부채꼴과 함께 쉐어가 터짐: 여덟 명이 머리 뒤에서 나눠 맞음.'
            ],
            seq: [
              { s: '화살표 확인', cast: '세포 부착', by: LB, form: FLR('갑복구'), mv: SC([-2, 11], 0.85), uface: { [HE]: 90 }, face: 180, mk: [] },
              { s: '몸을 돌림', cast: '충격파', by: LB, face: 180 },
              { s: '밀려남 → 머리 뒤', cast: '충격파', by: LB, face: 180, kb: { dir: 270, d: 75, arrow: true } },
              { s: '쉐어', cast: '세포 겹폭발', by: LB, face: 180, hits: { n: 1 }, mk: ['D1'], mkc: GRN }
            ],
            roles: RL(), sw: { 1: '앞으로 밀리면 갈 쪽을 보고, 뒤로 밀리면 갈 쪽을 등짐 → 화살표만 맞추면 같음.' },
            kp: ['화살표 = 바닥 쪽', '머리 뒤 쉐어'] },

          { h: '대폭발 → 방향성 충격파 = 저마다 바깥으로', en: 'Burst · Hemorrhagic Projection', cast: '방향성 충격파',
            d: [...D0({ md: '양머리' }, '갑복구'), ...FLESH(FA, 1, 2), ...BURST(FA, 1, 2), ...FACE(FW8, FWD, 30, 3, 'warn'), ...FACE(FW8, FWD, 30, 4)],
            cap: '무대가 원래대로 돌아옴 → 대폭발 → 방향성 충격파 = 저마다 앞 · 뒤 · 왼쪽 · 오른쪽 가운데 정해진 쪽으로 30도 부채꼴(60m) · 살점 자리는 예시',
            start: 0,
            steps: [
              '[대폭발] 무대가 되살아나고 살점이 떨어짐: 원이 닿지 않는 북서쪽 모서리로.',
              '[대폭발] 살점이 터짐: 머리 위 표시로 부채꼴이 나갈 쪽을 확인.',
              '[방향성 충격파] 둥글게 흩어져 부채꼴이 무대 밖을 향하게 섬: 필요하면 몸을 돌림.',
              '[방향성 충격파] 저마다 부채꼴이 나감: 아무도 겹치지 않음.'
            ],
            seq: [
              { s: '빈 모서리', cast: '대폭발', by: LB, form: S(FLR('전체'), FM('')), mv: NW8, face: 180, mk: [] },
              { s: '터짐', cast: '대폭발', by: LB, face: 180 },
              { s: '밖을 향해', cast: '방향성 충격파', by: LB, mv: FW8, face: 180 },
              { s: '부채꼴', cast: '방향성 충격파', by: LB, face: 180 }
            ],
            roles: [['북쪽을 향함', ''], ['북쪽을 향함', ''], ['서쪽을 향함', ''], ['동쪽을 향함', ''], ['서쪽을 향함', ''], ['동쪽을 향함', ''], ['남쪽을 향함', ''], ['남쪽을 향함', '']],
            kp: ['부채꼴 = 밖으로'] }
        ] },

      { id: 'ar12n2', name: '섞인 기술', color: ORA,
        wake: '4분 58초쯤부터 · 앞의 기술 둘이 겹침.',
        cards: [
          { h: '세포 부착 → 살점 반대쪽으로 밀려남 → 대폭발 · 산개', en: 'Grotesquerie · Shockwave · Burst · Dramatic Lysis', cast: '세포 부착',
            d: [...D0(), ...FLESH(FB, 1, 3), AW([-34, -4], [-96, -4], 1), ...CIR(FB, 60, 2, 'warn', 2), ...CIR(FB, 60, 3), ...SPZ(SP8, 30, 4)],
            cap: '둘째 잔혹한 똬리와 옥죄기 뒤 → 세포 부착(앞뒤로 밀림 + 기폭세포)과 함께 살점이 떨어짐 → 충격파 1초쯤 뒤 대폭발 → 세포 폭발 · 살점 자리는 예시',
            start: 0,
            steps: [
              '[세포 부착] 살점이 떨어진 자리를 먼저 봄: 화살표가 빈 끝(예시 서쪽)을 향하게 몸을 돌림.',
              '[충격파] 15m 밀려나 살점의 원 밖으로 나감: 넉백 방지를 썼다면 걸어서 나감.',
              '[대폭발] 살점이 터짐: 서쪽 끝에서 무사.',
              '[세포 폭발] 저마다 반지름 6m로 터짐: 온 무대에 흩어짐.'
            ],
            seq: [
              { s: '몸을 돌림', cast: '세포 부착', by: LB, mv: GO(R8, [[-22, 0], [-22, 4.5], [-17.5, 1.5], [-17.5, 6], [-22, 9], [-13, 3], [-17.5, 10], [-13, 7.5]]), face: 180, mk: [] },
              { s: '밀려남', cast: '충격파', by: LB, face: 180, kb: { dir: 270, d: 75, arrow: true } },
              { s: '터짐', cast: '대폭발', by: LB, face: 180 },
              { s: '산개', cast: '세포 폭발', by: LB, mv: SP8, face: 180, mk: R8, mkc: ORA }
            ],
            roles: [['북서쪽', ''], ['북동쪽', ''], ['서쪽', '광역 치유'], ['동쪽', '광역 치유'], ['북서쪽 끝', ''], ['북동쪽 끝', ''], ['남쪽 왼편', ''], ['남쪽 오른편', '']],
            kp: ['빈 끝으로 밀리기'] },

          { h: '피의 허물 + 대폭발 = 절반을 피한 쪽의 빈 자리로', en: 'Bloodshed · Serpentine Scourge · Burst', cast: '피의 허물',
            d: [...D0(), ...FLESH(FA, 2, 4), HALF(-1, 2, 'warn'), HALF(-1, 3), ...CIR(FA, 60, 3, 'warn', 3), ...CIR(FA, 60, 4)],
            cap: '피의 허물과 재앙의 숨결이 두 번 이어지고 둘째에는 살점이 함께 떨어짐 → 재앙의 숨결 약 1초 뒤 대폭발 → 이어서 배후자, 처음부터 되풀이 · 팔과 살점 자리는 예시',
            start: 0,
            steps: [
              '[피의 허물] 한쪽 팔이 자라남(예시 서쪽): 반대쪽 절반으로 갈 준비.',
              '[재앙의 숨결] 살점도 함께 떨어짐: 반대쪽 절반에서 원이 닿지 않는 동쪽 끝으로.',
              '[재앙의 숨결] 서쪽 절반이 터짐: 그대로 자리를 지킴.',
              '[대폭발] 곧바로 살점이 터짐: 동쪽 끝에서 무사.'
            ],
            seq: [
              { s: '팔을 봄', cast: '피의 허물', by: LB, form: FM('서머리'), mv: HOME, face: 180, mk: [] },
              { s: '둘 다 피할 곳', cast: '재앙의 숨결', by: LB, mv: GO(R8, [[92.5, -2.5], [97, -4], [92.5, 2], [97, 0.5], [88, -1], [97, 5], [88, 3.5], [92.5, 6]]), face: 180 },
              { s: '절반', cast: '재앙의 숨결', by: LB, form: FM(''), face: 180 },
              { s: '살점', cast: '대폭발', by: LB, face: 180 }
            ],
            roles: RL(), kp: ['팔 반대쪽 + 살점 밖'] }
        ] },

      { id: 'ar12n3', name: '되살아남', color: PUR,
        wake: '체력을 0으로 만들면 가득 찬 체력으로 되살아남(전체 체력은 훨씬 적음).',
        cards: [
          { h: '세포 폭주 = 다섯 줄이 하나씩 → 방금 터진 줄로', en: 'Mindless Flesh · Dramatic Lysis', cast: '세포 폭주',
            d: [...D0(), LN(0, 1, 'warn'), LN(1, 1, 'warn'), LN(0, 2), LN(1, 2, 'warn'), LN(2, 2, 'warn'), LN(1, 3), LN(2, 3, 'warn'), LN(3, 3, 'warn'), LN(2, 4), LN(3, 4), LN(4, 4, 'warn'), LN(4, 5), ...SPZ(LSP, 30, 5)],
            cap: '세포 폭주 = 폭 8m 세로줄 다섯이 차례로(4초 → 5.5 → 7.5 → 8.5 → 10초) 터짐 + 세포 폭발 = 저마다 반지름 6m · 줄의 순서는 예시',
            start: 0,
            steps: [
              '[세포 폭주] 세로줄 다섯이 차례로 예고됨: 첫 줄(예시 가운데)의 바로 옆에 섬.',
              '[세포 폭주] 첫 줄이 터짐: 바로 옆에서 무사, 터진 줄로 들어갈 준비.',
              '[세포 폭주] 방금 터진 줄로 옮김: 둘째 줄이 터져도 가운데는 무사.',
              '[세포 폭주] 셋째와 넷째 줄이 이어서 터짐: 흩어질 자리를 봐 둠.',
              '[세포 폭발] 마지막 줄과 함께 저마다 반지름 6m로 터짐: 그 줄만 비우고 흩어짐.'
            ],
            seq: [
              { s: '첫 줄 옆', cast: '세포 폭주', by: LB, mv: SC([40, -4], 0.75), face: 180, mk: [] },
              { s: '첫 줄', cast: '세포 폭주', by: LB, face: 180 },
              { s: '터진 줄로', cast: '세포 폭주', by: LB, mv: SC([0, -4], 0.75), face: 180 },
              { s: '셋째 · 넷째', cast: '세포 폭주', by: LB, face: 180 },
              { s: '마지막 줄 + 산개', cast: '세포 폭발', by: LB, mv: LSP, face: 180, mk: R8, mkc: ORA }
            ],
            roles: [['가운데 북쪽', ''], ['서쪽 끝 북쪽', ''], ['가운데 남쪽', '광역 치유'], ['가운데 남쪽 끝', '광역 치유'], ['서쪽 안', ''], ['서쪽 끝 남쪽', ''], ['서쪽 안 남쪽', ''], ['가운데 오른편', '']],
            kp: ['터진 줄로', '끝에 산개'] },

          { h: '큰 세포 폭주 = 무대 끝 5m만 안전 → 유혈의 허물', en: 'Mindless Flesh (wide) · Splattershed', cast: '세포 폭주',
            d: [...D0(), BQ([-12.5, -75], [-12.5, 75], 175, 1, 'warn'), BQ([-12.5, -75], [-12.5, 75], 175, 2)],
            cap: '큰 세포 폭주 = 독이 감도는 팔 쪽에서 폭 35m 직선 → 반대쪽 끝 5m만 안전 · 유혈의 허물 = 전체 피해 · 쓰러질 때까지 되풀이 · 어느 팔인지는 예시(서쪽)',
            start: 0,
            steps: [
              '[세포 폭주] 한쪽 팔에 초록 독이 감돎(예시 서쪽): 반대쪽 끝에 바짝 붙음.',
              '[세포 폭주] 폭 35m가 터짐: 끝 5m 안에서 무사.',
              '[유혈의 허물] 피할 수 없는 전체 피해: 회복하고 세포 폭주부터 다시.'
            ],
            seq: [
              { s: '반대쪽 끝', cast: '세포 폭주', by: LB, form: FM('서초록'), mv: MAP(EDG, p => [p[0], p[1]]), face: 180, mk: [] },
              { s: '폭 35m', cast: '세포 폭주', by: LB, face: 180 },
              { s: '전체 피해', cast: '유혈의 허물', by: LB, form: FM(''), mv: HOME, face: 180, tint: FLASH }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['초록 팔 반대쪽 끝'] }
        ] }
    ])),
    GL: [
      ['피의 허물', '한쪽 팔이 용의 머리로 자라남 → 재앙의 숨결 = 그쪽 무대 절반'],
      ['탐욕스러운 손길', '늘어난 팔의 머리가 옮겨가 앞으로 120도 부채꼴 → 머리의 등 뒤가 안전'],
      ['살점 · 대폭발', '바닥에 떨어진 살점이 반지름 12m로 터짐'],
      ['똬리', '보스가 무대 한가운데를 감쌈 → 세 번 돈 뒤 트인 곳으로 나감'],
      ['기폭세포 · 중폭 · 지향', '시간이 다 되면 산개 6m · 쉐어 6m · 정해진 쪽 부채꼴 30도'],
      ['충격파', '발밑 화살표 쪽(보는 방향 기준 앞이나 뒤)으로 15m 밀림'],
      ['세포 폭주', '되살아난 뒤의 세로줄 장판 · 다섯 줄이 차례로, 그다음 폭 35m 하나']
    ],
    EV: [
      ['ar12n0', 11, '아르카디아의 배후자', 'aoe', null, 0, 2],
      ['ar12n0', 27, '재앙의 숨결', 'big', null, 1, 3],
      ['ar12n0', 41, '탐욕스러운 손길', 'big', null, 2, 3],
      ['ar12n0', 50, '대폭발', 'big', null, 2, 5],
      ['ar12n0', 80, '옥죄기', 'big', null, 3, 5],
      ['ar12n0', 92, '내장 파열', 'tb', 'T1', 4, 2],
      ['ar12n1', 105, '재앙의 숨결', 'big', null, 1, 3],
      ['ar12n1', 124, '탐욕스러운 손길', 'big', null, 0, 3],
      ['ar12n1', 133, '대폭발', 'big', null, 0, 5],
      ['ar12n1', 139, '세포 폭발(산개)', 'big', null, 0, 6],
      ['ar12n1', 146, '유혈의 허물', 'aoe', null, 1, 1],
      ['ar12n1', 170, '장내를 흔드는 갈채', 'big', null, 1, 4],
      ['ar12n1', 183, '분열된 재앙', 'big', null, 2, 3],
      ['ar12n1', 191, '재앙 투하(산개)', 'big', null, 2, 4],
      ['ar12n1', 202, '충격파(밀림)', 'kb', null, 3, 3],
      ['ar12n1', 211, '탐욕스러운 손길 · 세포 겹폭발', 'stack', null, 3, 4],
      ['ar12n1', 220, '대폭발', 'big', null, 4, 2],
      ['ar12n1', 227, '방향성 충격파', 'big', null, 4, 4],
      ['ar12n1', 235, '재앙의 숨결', 'big', null, null, 0],
      ['ar12n1', 242, '유혈의 허물', 'aoe', null, 1, 1],
      ['ar12n1', 259, '내장 파열', 'tb', 'T1', null, 0],
      ['ar12n1', 284, '옥죄기', 'big', null, null, 0],
      ['ar12n2', 305, '충격파 · 대폭발', 'kb', null, 0, 2],
      ['ar12n2', 312, '세포 폭발(산개)', 'big', null, 0, 4],
      ['ar12n2', 322, '재앙의 숨결', 'big', null, 1, 3],
      ['ar12n2', 333, '재앙의 숨결 · 대폭발', 'big', null, 1, 4],
      ['ar12n2', 340, '아르카디아의 배후자', 'aoe', null, null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '헤비급 4 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1074 아르카디아 선수권: 헤비급 4 · 린드블룸(BNpcName 14378) · 아르카디아의 배후자(B494) · 피의 허물(B465 · B466) · 재앙의 숨결(B9BB 30 × 20m) · 탐욕스러운 손길(B46D 35m 120도) · 대폭발(B46F 12m) · 잔혹한 똬리(B11B · B11C) · 뱀껍질 균열(B473 · B53C) · 옥죄기(B477 13m) · 내장 파열(B493 6m) · 세포 부착(B481) · 세포 폭발(B483 · BCF3 6m) · 세포 겹폭발(B484 6m) · 방향성 충격파(B485) · 충격파(B482) · 유혈의 허물(B9C5 · BBE1) · 야성적인 분열(B478) · 화려한 등장(B47A · B47B 2m) · 장내를 흔드는 갈채(B47D 15 × 10m) · 분열된 재앙(B47F 30 × 10m) · 재앙 투하(B480 5m) · 세포 폭주(BBDA~BBDE 30 × 8m · BBDF 30 × 35m) · 상태 기폭세포(4749) · 기폭세포: 중폭(4750) · 기폭세포: 지향(4751).'
      + ' 자료: 영문 위키(기술마다 설명) · 공개 타임라인(cactbot r12n) · 공개 모듈(BossmodReborn M12N: 무너지는 칸 두 무늬 · 되살아나는 가로 길 · 밀리는 거리 · 똬리 안팎 크기 · 줄 시전 시간). 머리의 자리 · 살점 자리 · 추천 징은 영웅의 한국 시트 그림을 예시로 씀.'
      + ' 확인 못 함: 일반에서 머리와 살점의 정확한 좌표 · 화려한 등장 원의 정확한 자리 · 분열된 재앙 머리가 나오는 줄의 짝 · 세포 폭주 다섯 줄의 순서 · 큰 세포 폭주가 어느 팔에서 나올 때 어느 쪽 끝이 남는지의 정확한 자리(설명대로 반대쪽 끝으로 그림) · 되살아난 뒤의 시각(진행 상황에 따라 달라 타임라인에 넣지 않음).'
      + ' 이름표: 「머리」 「살점」은 게임 데이터에 따로 이름이 없어 한국 시트에서 부르는 말로 적음.'
      + ' 그림에서 줄인 것: 단독 재앙의 숨결 반복 · 둘째 잔혹한 똬리 · 둘째 내장 파열.'
      + ' 엔진 바람: 카드 중간에 무대 모양을 바꾸기 · 디버프 남은 시간과 발밑 화살표 표시.'
  });

  /* =========================== 영웅 · 전반 =========================== */
  // 죽음의 재앙: 보라 구슬이 동쪽일 때 자리(예시)
  const MSP = [34, -43], MS0 = { T1: [56, -20], T2: [68, -28], D1: [66, -10], D2: [80, -16], H1: [-4, -2], D3: [-4, 33], H2: [-4, 67], D4: [-46, 66] };
  const ORBS = [[78, '보라', 2], [64, '보라', 3], [50, '초록', 4], [36, '초록', 5], [-78, '초록', 2], [-64, '초록', 3], [-50, '초록', 4], [-36, '초록', 5]].map(([x, c, g], i) => UN(OR, i, [x, -84], 5, c === '보라' ? '#a030e0' : '#60c820', c, 1, g, { dl: 0.08 * i }));
  const PRB = (r, p, sq) => ON(r, p, 30, sq, 'bad', sq, { ok: [r], c: PUR }), GRB = (r, p, sq) => ON(r, p, 30, sq, 'bad', sq, { ok: [r], c: GRN });
  // 초기: 세포 낙하 자리와 산개(머리가 서쪽 · 탱커 힐러가 쉐어일 때)
  const PD = [[-70, -58], [-36, -58], [-2, -56], [-2, -32]], AC1 = { T1: [-70, -56], T2: [-82, -59], H1: [-86, -50], H2: [-84, -41], D1: [-27, -68], D2: [-54, -23], D3: [-95, 4], D4: [-60, 50] }, AC1D = { T1: 0, T2: 0, H1: 270, H2: 270, D1: 90, D2: 90, D3: 270, D4: 90 };
  const HP2 = [-46, 3];
  const NWC = GO(['H1', 'H2', 'D1', 'D2', 'D3', 'D4'], [[-94, -70], [-86, -70], [-78, -70], [-94, -62], [-86, -62], [-94, -54]]);
  // 중기: 살점 탑 1~4 · 똬리의 트인 곳
  const FT = [[-19, -19], [19, 19], [73, -48], [-74, 48]], CN8 = GO(R8, [[-6, -11], [6, -11], [-14, -3], [14, -3], [-5, 0], [5, 0], [-6, 12], [6, 12]]);
  const BK = 36, OUTG = 70, LCR = (pts, sq) => pts.map(([r, p]) => ON(r, p, 20, sq, 'bad', sq, { ok: [r], c: PUR })), LT = (a, b, pa, pb, sq, gq) => TE(a, b, pa, pb, sq, gq, PUR);
  const COI = { md: '똬리', xy: C0, r: 5 }, T1W = p => TWR([p[0]], p[1], p[2], '#ffd860');
  const FLU4 = g => FT.map((p, i) => UN(FS, i, p, 6, '#a83830', '덩이', 0, g[i]));
  // 후기: 엑스 · 십자 자리 (탱커 힐러 = 왼쪽 위, 딜러 = 오른쪽 아래 / 십자의 동서는 왼쪽 아래 · 오른쪽 위)
  const HX = [[-37, -62], [38, -38], [-88, -10], [-38, -12], [62, -13], [-61, 14], [38, 9], [88, 11], [-36, 39], [38, 64]], HC = [[-88, -64], [35, -64], [-36, -35], [87, -36], [35, -13], [-36, 13], [-88, 36], [35, 35], [-36, 64], [87, 64]];
  const P4 = { N: ['T1', 'D1'], E: ['T2', 'D2'], S: ['H2', 'D4'], W: ['H1', 'D3'] }, CR0 = S(TWO(P4.N, [0, -34]), TWOV(P4.E, [36, 0]), TWO(P4.S, [0, 34]), TWOV(P4.W, [-36, 0]));
  const AX3 = { T1: [56, -69], D1: [94, -31], T2: [56, 31], D2: [94, 69], H2: [-94, 31], D4: [-56, 69], H1: [-94, -69], D3: [-56, -31] }, AXN = S(TWO(P4.N, [75, -48]), TWO(P4.E, [75, 48]), TWO(P4.S, [-75, 48]), TWO(P4.W, [-75, -48]));
  const AC3 = { T1: [-19, -69], D1: [19, -31], T2: [56, 19], D2: [94, -19], H2: [-19, 31], D4: [19, 69], H1: [-94, 19], D3: [-56, -19] };
  const CELL = (pos, sq) => [...Object.keys(pos).map(r => ON(r, pos[r], 45, sq, 'bad', sq, { ok: [r], c: ORA })), ...CIR(VAL(pos), 15, sq, 'buf', sq, { c: '#ffd860' })];
  const VX = (list, f, c) => [...f.filter(r => r[2] === undefined || r[2]).map(r => BQ([r[0] + 25, r[1]], [r[0] + 25, r[1] + 50], 50, c[0], c[1]))];
  // 무너지는 칸(엑스 안전 · 십자 안전)
  const BKX = (sq, k = 'bad') => [BQ([0, -75], [0, 75], 100, sq, k), BQ([-75, -25], [-75, 25], 50, sq, k), BQ([75, -25], [75, 25], 50, sq, k)], BKC = (sq, k = 'bad') => [BQ([0, -25], [0, 25], 50, sq, k), ...[[-75, -75], [75, -75], [-75, 25], [75, 25]].map(p => BQ(p, [p[0], p[1] + 50], 50, sq, k)), ...[[-37.5, -75], [37.5, -75], [-37.5, 25], [37.5, 25]].map(p => BQ(p, [p[0], p[1] + 50], 25, sq, k))];
  // 분열된 재앙 · 말기
  const SPT = { T1: [-57, -32], T2: [57, -32], D1: [-30, -4], D2: [30, -4], H1: [-6, 6], H2: [6, 6], D3: [-70, 44], D4: [70, 44] }, VEN = { T1: [-70, -34], T2: [70, -34], D1: [-38, -8], D2: [38, -8], H1: [-6, 6], H2: [6, 6], D3: [-56, 37], D4: [56, 37] };
  const CD = [[-37, -60], [-72, -58], [-72, -32], [-37, -32], [0, -18]], CT = { T1: [31, -66], T2: [57, -31], H1: [57, 32], H2: [32, 66], D1: [-37, -66], D2: [-4, -21], D3: [-33, 0], D4: [-3, 23] };
  const W8L = { T1: [-76, -66], T2: [-93, -25], H1: [-93, 29], H2: [-74, 68], D1: [76, -66], D2: [93, -25], D3: [93, 29], D4: [74, 68] }, W8P = [['T1', 'D4'], ['T2', 'D3'], ['H1', 'D2'], ['H2', 'D1']];
  const FC = [[-45, -64], [-79, 0], [0, 0], [78, 0], [45, 64]];
  // 살육의 허물: 살점 무늬 · 산개는 북동, 쉐어는 북서
  const FK = [[0, -40], [-45, -19], [-50, 41], [11, 46], [90, 36]], KSP = { D1: [63, -72], D2: [97, -72], D3: [63, -37], D4: [97, -37] }, KSH = GO(['H1', 'T1', 'T2', 'H2'], [[-92, -66], [-97, -72], [-88, -72], [-97, -61]]);
  const FST = s => [s * 90, -55], KBP = s => GO(R8, [[14, 112], [22, 108], [22, 126], [30, 116], [31, 104], [31, 129], [39, 111], [39, 122]].map(([d, a]) => P(s < 0 ? a : -a, d, FST(s))));
  const DEATH = () => ({ d: [...D0(), ...ORBS] });

  /* =========================== 영웅 · 후반 =========================== */
  const HR = { T1: [-9, -30], T2: [9, -30], D1: [-30, -8], D2: [30, -8], H1: [-26, 30], H2: [26, 30], D3: [-9, 44], D4: [9, 44] };
  const MK2 = [['B', 0, -69], ['C', 69, 0], ['D', 0, 69], ['A', -69, 0], ['2', 0, -41], ['3', 41, 0], ['4', 0, 41], ['1', -41, 0]].map(([m, x, y]) => ({ m, xy: [x, y] })); // B 징을 12시로 놓고 본 그림
  const DRB = (o = {}) => [...DR(o).filter(x => !x.m), ...MK2];
  const FRR = f => ({ [FR]: f }), OD = ['T1', 'H1', 'D1', 'D3'], EV2 = ['T2', 'H2', 'D2', 'D4'];
  const CLN = (i, p, r, sq, gq, o) => UN(CL, i, p, r, '#5a4448', '분신', sq, gq, o), MOO = (i, p, sq, gq, o) => UN(MO, i, p, 6, '#6a5a88', '그림자', sq, gq, o);
  const RNG = (p, c, sq, gq, r = 12) => ZC(p, r, sq, 'shade', gq, { c, fall: 0 });
  const ISL = (...a) => a.map(o => Object.assign(o, { clip: 122 })); // 이면의 섬은 둥근 무대(20m) 밖까지 나가므로 24m 까지 그림
  const FB2 = (p, dir, sq, k = 'bad', w = 30) => [CN(p, dir, w, sq, k), CN(p, (dir + 180) % 360, w, sq, k)]; // 앞뒤(0) · 양옆(90)
  const SHR = (r, p, sq, rr = 25) => ON(r, p, rr, sq, 'buf', sq, { c: GRN });
  const A8R = Object.keys(A8), BT = [0, -64];
  // 자가 복제 1
  const RP1 = { T1: [-36, -37], D1: [-46, -24], D4: [36, -37], H2: [46, -24], H1: [-46, 24], D3: [-36, 37], D2: [46, 24], T2: [36, 37] };
  const RP2 = { T1: [6, -16], D1: [-7, -17], T2: [-38, -9], D2: [7, 34], H1: [2, 62], D3: [13, 68], H2: [-4, -69], D4: [78, 0] };
  const C4 = [[0, -70], [70, 0], [0, 70], [-70, 0]], C8 = [[-28, -26], [28, -26], [28, 26], [-28, 26], [-55, -53], [-55, 56], [55, 55], [55, -55]];
  // 모방세포(12시 T1 · 시계 방향 D4 H2 D2 · 6시 T2 D1 H1 D3)
  const MP = (d, rot = 0) => CLK(d, rot), CP6 = [[26, -45], [52, 0], [26, 45], [-26, 45], [-52, 0], [-26, -45]], SW2 = { T1: [0, -48], T2: [0, 56], D2: [92, 0], D1: [-92, 0], H2: P(9, 96), H1: P(351, 96), D4: P(22, 94), D3: P(338, 94) };
  const GR = GO(['H2', 'D4', 'T1', 'D2'], [[15, -46], [28, -42], [18, -31], [31, -28]]), GL2 = GO(['H1', 'D3', 'T2', 'D1'], [[-15, -46], [-28, -42], [-18, -31], [-31, -28]]);
  const BK8 = GO(R8, [[19, -88], [6, -89], [-7, -87], [-19, -82], [-31, -78], [-29, -64], [-43, -70], [-55, -62]]);
  const NW2 = { H1: [-17, -73], H2: [17, -73], D3: [-32, -86], D4: [32, -86] }, OUT4 = { H2: SW2.H2, H1: SW2.H1, D4: SW2.D4, D3: SW2.D3 }, BD = ['T1', 'T2', 'D1', 'D2'];
  const WAV = (p, sq) => ['H1', 'H2', 'D3', 'D4'].map(r => CN(p, HD(p, SW2[r]), 10, sq, 'bad', sq, { ok: [r], c: ORA }));
  // 마나 구체
  const HW2 = [-50, 0], HE2 = [50, 0], SPH = [['보라', -75, -55], ['빨강', -28, -53], ['초록', -72, 55], ['파랑', -27, 54], ['보라', 26, -55], ['초록', 69, -25], ['빨강', 34, 34], ['파랑', 71, 57]], SPC = { 보라: PUR, 빨강: RED, 초록: GRN, 파랑: SKY };
  const AL0 = { T1: [18, -10], H1: [25, 2], D1: [9, 24], D3: [23, 18] }, UPH = (list, h, s) => GO(list, [[0, 10], [-8.5, 20], [8.5, 20], [0, 21]].map(q => [r1(h[0] + q[0]), h[1] + s * q[1]]));
  const RGB = (h, sq, k) => [DN(h, 25, 300, sq, k, sq, { c: GRN }), CN(h, 90, 120, sq, k, sq, { c: RED }), CN(h, 270, 120, sq, k, sq, { c: RED })], BPB = (h, sq, k) => [ZC(h, 40, sq, k, sq, { c: SKY }), CN(h, 0, 120, sq, k, sq, { c: PUR }), CN(h, 180, 120, sq, k, sq, { c: PUR })];
  // 아르카디아의 꿈: 홀수 표시 T1(1) D4(3) T2(금지 1) D1(속박 1) · 짝수 표시 H2(2) D2(4) H1(금지 2) D3(속박 2)
  const MD8 = [[0, -70], [50, -50], [70, 0], [50, 50], [0, 70], [-50, 50], [-70, 0], [-50, -50]], ODM = ['T1', 'D4', 'T2', 'D1'], EVM = ['H2', 'D2', 'H1', 'D3'];
  const PAIR = { T1: [17, -44], T2: [29, -33], D4: [46, 13], D1: [35, 25], H2: [-15, 41], H1: [-28, 32], D2: [-44, -16], D3: [-35, -28] };
  const GN = [0, -64], GM = [0, 24], GS = [0, 63], ISW = [-70, 0], ISE = [70, 0];
  const TWP = { W: { 땅: [-91, -23], 바람: [-49, -23], 어둠: [-91, 23], 화염: [-49, 23] }, E: { 땅: [49, -23], 바람: [91, -23], 어둠: [49, 23], 화염: [91, 23] } }, TWC = { 땅: ORA, 바람: GRN, 어둠: PUR, 화염: RED };
  const TW8 = (sq, gq, k = 'buf', t = 1) => ['W', 'E'].flatMap(s => Object.entries(TWP[s]).map(([n, p]) => Object.assign(ZC(p, 15, sq, k, gq, { c: TWC[n], fall: 0 }), t && s === 'W' ? { t: n } : {})));
  const T0 = { D3: [-91, -23], T1: [-49, -23], H1: [-91, 23], D1: [-49, 23], D2: [49, -23], H2: [91, -23], T2: [49, 23], D4: [91, 23] };
  const TS = { H1: [-91, -23], D1: [-41, -21], D3: [-98, 29], T1: [-49, 23], T2: [49, -23], D4: [83, -21], D2: [49, 32], H2: [91, 23] };
  const NF = { D4: [-25, 0], D3: [-50, 0], T1: [-64, 0], H1: [-70, 44], D1: [25, 0], D2: [50, 0], T2: [64, 0], H2: [70, 44] };
  const W8S = GO(R8, [[-53, 0], [-24, -13], [-43, 11], [-24, 13], [-43, -11], [-35, 0], [-34, -21], [-34, 21]]);

  H.add({
    key: 'arhs4', raid: '아르카디아 선수권: 헤비급(영웅) 4', en: ['aac heavyweight m4 savage', 'm12s', 'r12s'], names: ['아르카디아 선수권: 헤비급(영웅) 4', '헤비급 영웅 4층', '헤비급 영식 4층'], lv: 100,
    BC: { [LB]: LBC, [HE]: '#a02a28', [FS]: '#a83830', [CL]: '#5a4448', [MO]: '#6a5a88', [OR]: '#a030e0' },
    ov: { title: '한눈에 보는 헤비급(영웅) 4', one: '린드블룸. 전반은 몸, 후반은 기억이 핵심인 레이드',
      lines: ['**보라 구슬** 쪽에 탱커', '**똬리** = 선 → 탑 → 탈출', '**11시 원** 있으면 십자', '**분신이 한 일** = 다시 함'],
      wipe: '선 · 탑 실수 · 전멸기',
      text: '전반 = 40 × 30m 네모 무대: 죽음의 재앙 → 세포 부착 초기 · 중기(똬리 속 선 끊기) · 후기(무너지는 바닥) · 말기 → 살육의 허물 세 번 → 과잉치료, 과잉치사 전에 0.1% 밑으로. 후반 = 반지름 20m 둥근 무대: 자가 복제 → 모방세포와 재현 → 마나 구체 → 아르카디아의 꿈(3분 기억) → 아르카디아의 지옥.',
      flow: [['전반 1', '죽음의 재앙 · 초기', '보라 = 탱커 쪽', PUR], ['전반 2', '똬리 · 무너지는 바닥', '숫자 순서', '#6e6a70'], ['후반 1', '복제 · 재현 · 구체', '분신을 기억', LBC], ['후반 2', '아르카디아의 꿈', '홀수 서 · 짝수 동', SKY]] },
    PH: LINK(FIX([
      { id: 'ar12s0', name: '전반: 죽음의 재앙', color: PUR,
        wake: '40 × 30m 네모 무대 · 밖으로 떨어지면 사망. 전반을 넘기면 후반부터 다시 시작할 수 있음.',
        cards: [
          { h: '준비 · 추천 징 · 아르카디아의 배후자 = 전체 피해', en: 'Waymarks · The Fixer', cast: '아르카디아의 배후자',
            d: [...D0()],
            cap: '추천 징: A~D = 한가운데 둘레 동서남북 · 4 · 1 · 3 · 2 = 북서 · 북동 · 남서 · 남동 · 보통 공격은 적개심 1 · 2위에게 함께 들어오므로 탱커 둘 모두 자세를 켜고 시작',
            start: HOME,
            steps: [
              '[추천 징] A~D = 한가운데 둘레 · 1~4 = 모서리 쪽: 북서가 4번, 북동이 1번.',
              '[아르카디아의 배후자] 피할 수 없는 큰 전체 피해: 경감 하나와 광역 회복.'
            ],
            seq: [
              { s: '추천 징', mv: CLK(44), face: 180 },
              { s: '전체 피해', cast: '아르카디아의 배후자', by: LB, mv: HOME, face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['자세 켜기', '경감'], ['자세 켜기', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 둘 모두 자세'] },

          { h: '죽음의 재앙 = 보라 구슬 쪽에 탱커 · 근접, 반대쪽에 나머지', en: 'Mortal Slayer', cast: '죽음의 재앙',
            d: [...D0(), ...ORBS, PRB('T1', MSP, 2), GRB('H1', [-4, -2], 2), PRB('T2', MSP, 3), GRB('D3', [-4, 33], 3), GRB('D1', MSP, 4), GRB('H2', [-4, 67], 4), GRB('D2', MSP, 5), GRB('D4', [-46, 66], 5)],
            cap: '보스 좌우에 구슬 넷씩(보라 둘은 한쪽에 함께) · 나온 순서대로 그쪽 절반에서 보스와 가장 가까운 사람에게 반지름 6m · 보라 = 탱커 버스터 · 초록 = 힐러와 딜러 · 순서와 방향은 예시(보라가 동쪽)',
            start: 0,
            steps: [
              '[죽음의 재앙] 보라 구슬이 뜬 쪽(예시 동쪽)에 T1 · T2 · D1 · D2: 나머지는 반대쪽 절반에 한 줄로.',
              '[죽음의 재앙] 첫 구슬(보라 + 초록): T1이 보스 앞으로 다가가고 서쪽은 H1.',
              '[죽음의 재앙] 둘째 구슬(보라 + 초록): T2가 자리를 바꿔 들어가고 H1은 보라 쪽으로 넘어감.',
              '[죽음의 재앙] 셋째 구슬(초록 둘): D1이 들어가고 서쪽은 H2.',
              '[죽음의 재앙] 넷째 구슬(초록 둘): D2와 마지막까지 남은 D4가 받음.'
            ],
            seq: [
              { s: '절반씩 나뉨', cast: '죽음의 재앙', by: LB, mv: MS0, face: 180, mk: [] },
              { s: 'T1 · H1', cast: '죽음의 재앙', by: LB, mv: S(MS0, { T1: MSP }), face: 180, mk: ['T1'], mkc: TBC },
              { s: 'T2 · D3', cast: '죽음의 재앙', by: LB, mv: S(MS0, { T1: [84, -36], T2: MSP, H1: [10, -2] }), face: 180, mk: ['T2'], mkc: TBC },
              { s: 'D1 · H2', cast: '죽음의 재앙', by: LB, mv: S(MS0, { T1: [84, -36], T2: [70, -44], H1: [10, -2], D1: MSP, D3: [9, 33] }), face: 180, mk: ['D1', 'H2'], mkc: GRN },
              { s: 'D2 · D4', cast: '죽음의 재앙', by: LB, mv: S(MS0, { T1: [84, -36], T2: [70, -44], H1: [10, -2], D1: [68, -8], D2: MSP, D3: [9, 33], H2: [9, 66] }), face: 180, mk: ['D2', 'D4'], mkc: GRN }
            ],
            roles: [['첫 보라', '방어 기술'], ['둘째 보라', '방어 기술'], ['서쪽 첫째', '탱커 치유'], ['서쪽 셋째', '탱커 치유'], ['보라 쪽 첫째 초록', ''], ['보라 쪽 둘째 초록', ''], ['서쪽 둘째', ''], ['서쪽 넷째(고정)', '']],
            sw: { 2: '구슬은 무대 가운데 세로선을 기준으로 그쪽 사람만 노림 → 맞은 사람이 선을 넘어가면 다시 맞지 않음.', 0: '보라 둘이 한꺼번에 오면 T1이 바깥 · T2가 가운데, 보라와 초록이 같은 쪽에 함께 오면 탱커가 안쪽 · 근접이 바깥쪽.' },
            kp: ['보라 = 탱커 가까이', '맞으면 넘어감'] },

          { h: '세포 부착: 초기 = 원 네 개를 깔고 머리 뒤에서 쉐어 · 산개', en: 'Grotesquerie: Act 1 · Ravenous Reach', cast: '세포 부착: 초기',
            d: [...D0(), ZC(PD[0], 25, 2, 'warn'), ZC(PD[0], 25, 3), ZC(PD[1], 25, 3, 'warn'), ZC(PD[1], 25, 4), ZC(PD[2], 25, 4, 'warn', 4), ZC(PD[3], 25, 4, 'warn', 4), ZC(PD[2], 25, 5), ZC(PD[3], 25, 5), Object.assign(HEAD(-1, 4, 6), { xy: HP2 }), RR(-1, 5, 'warn'), RR(-1, 6),
              ...FACE(AC1, AC1D, 30, 6), ON('T1', AC1.T1, 30, 6, 'buf', 6, { c: GRN }), ...['D1', 'D2', 'D3', 'D4'].map(r => ON(r, AC1[r], 30, 6, 'bad', 6, { ok: [r], c: PUR }))],
            cap: '저마다 정해진 쪽으로 부채꼴(기폭세포: 지향) + 한 직업군 넷은 산개(기폭세포), 다른 직업군은 쉐어(기폭세포: 중폭) · 세포 낙하 = 발밑 반지름 5m가 네 번 · 머리 방향과 누가 쉐어인지는 예시(서쪽 · 탱커 힐러)',
            start: 0,
            steps: [
              '[세포 부착: 초기] 보스 왼쪽 원 앞에 모임: 부채꼴 방향과 쉐어 · 산개를 저마다 확인.',
              '[세포 낙하] 발밑에 첫 원: 북쪽 가장자리를 따라 동쪽으로 한 걸음.',
              '[세포 낙하] 둘째 원까지 같은 방향으로 이어 깔고: 무대 한가운데 위까지 옮김.',
              '[세포 낙하] 남쪽으로 꺾어 넷째까지 깔면서: 용의 머리가 어느 쪽으로 가는지 봄(예시 서쪽).',
              '[탐욕스러운 손길] 머리의 등 뒤로: 쉐어 넷은 4번 징, 산개 넷은 머리 둘레에 흩어짐.',
              '[탐욕스러운 손길] 큰 부채꼴 · 쉐어 · 산개가 한꺼번에: 저마다의 부채꼴은 사람이 없는 쪽으로.'
            ],
            seq: [
              { s: '방향 확인', cast: '세포 부착: 초기', by: LB, mv: SC(PD[0], 0.6), uface: { [HE]: 90 }, face: 180, mk: DP, mkc: PUR },
              { s: '첫 원', cast: '세포 낙하', by: LB, mv: SC(PD[1], 0.45), face: 180, mk: [] },
              { s: '둘째 원', cast: '세포 낙하', by: LB, mv: SC([PD[2][0], -54], 0.45), face: 180 },
              { s: '넷째까지', cast: '세포 낙하', by: LB, mv: SC([-36, -23], 0.38), face: 180 },
              { s: '머리 뒤로', cast: '탐욕스러운 손길', by: LB, mv: AC1, face: 180, mk: ['T1', ...DP], mkc: PUR },
              { s: '한꺼번에', cast: '탐욕스러운 손길', by: LB, face: 180, mk: ['T1'], mkc: GRN }
            ],
            roles: [['4번 징 · 북쪽 향함', '경감'], ['4번 징 · 북쪽 향함', '경감'], ['4번 징 · 서쪽 향함', '광역 치유'], ['4번 징 · 서쪽 향함', '광역 치유'], ['12시 쪽 빈 곳', ''], ['머리 북쪽', ''], ['머리 뒤 바깥', ''], ['머리 남쪽', '']],
            sw: { 4: '딜러가 쉐어라면 자리를 통째로 바꿈: 딜러 넷이 숫자 징, T1 = 12시 쪽 · T2 = 머리 북쪽 · H1 = 머리 뒤 · H2 = 머리 남쪽.' },
            kp: ['머리 뒤 = 안전', '부채꼴 = 바깥'] },

          { h: '대폭발 → 내장 파열 = 탱커 둘은 반대편, 여섯은 쉐어', en: 'Burst · Visceral Burst · Fourth-Wall Fusion', cast: '대폭발',
            d: [...D0(), ...FLESH(FA, 1, 2), ...BURST(FA, 1, 2), ON('T1', [93, -3], 30, 3, 'bad', 3, { ok: ['T1', 'T2'], c: TBC }), ON('T2', [93, 7], 30, 3, 'bad', 3, { ok: ['T1', 'T2'], c: TBC }), ON('H1', NWC.H1, 30, 3, 'buf', 3, { c: GRN })],
            cap: '살점 여섯이 반지름 12m로 터짐 · 무늬는 둘(예시: 북서 모서리와 동쪽 끝이 안전 / 다른 무늬는 북동 모서리와 서쪽 끝) · 1초 뒤 내장 파열 = 적개심 1 · 2위에게 반지름 6m, 세포 겹폭발 = 힐러에게 여섯 명 쉐어',
            start: 0,
            steps: [
              '[대폭발] 살점 자리로 안전한 두 곳을 찾음: 탱커 둘은 부채꼴을 피한 쪽의 반대편으로 건너감.',
              '[대폭발] 살점이 모두 터짐: 여섯은 북서 모서리, 탱커 둘은 동쪽 끝에서 무사.',
              '[내장 파열] 탱커 둘이 겹쳐 받고 여섯은 쉐어: 탱커는 큰 방어 기술 필수.',
              '[아르카디아의 배후자] 이어서 큰 전체 피해: 가운데로 돌아오며 회복.'
            ],
            seq: [
              { s: '안전한 곳', cast: '대폭발', by: LB, mv: S(NWC, { T1: [93, -3], T2: [93, 7] }), face: 180, mk: [] },
              { s: '터짐', cast: '대폭발', by: LB, face: 180 },
              { s: '버스터 · 쉐어', cast: '내장 파열', by: LB, face: 180, hits: { n: 1 }, mk: ['T1', 'T2', 'H1'], mkc: TBC },
              { s: '전체 피해', cast: '아르카디아의 배후자', by: LB, mv: HOME, face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['반대편', '큰 방어 기술'], ['반대편', '큰 방어 기술'], ['쉐어', '광역 치유'], ['쉐어', '탱커 치유'], ['쉐어', ''], ['쉐어', ''], ['쉐어', ''], ['쉐어', '']],
            kp: ['탱커 = 반대편', '여섯 = 쉐어'] }
        ] },

      { id: 'ar12s1', name: '전반: 세포 부착: 중기', color: '#6e6a70',
        wake: '2분쯤 · 탱커 힐러와 딜러가 α와 β로 나뉘고 1~4번이 붙음 · 예시 = α 탱커 힐러(T1 T2 H1 H2), β 딜러(D1 D2 D3 D4).',
        cards: [
          { h: '세포 부착: 중기 = α는 살점 탑 자리를 외움 → 잔혹한 똬리', en: 'Grotesquerie: Act 2 · Phagocyte Spotlight · Cruel Coil', cast: '세포 부착: 중기',
            d: [...D0(), ...CIR(FT.slice(0, 2), 25, 2, 'warn'), ...CIR(FT.slice(0, 2), 25, 3), ...CIR(FT.slice(2), 25, 3, 'warn'), ...CIR(FT.slice(2), 25, 4), ...FT.map((p, i) => UN(FS, i, p, 6, '#a83830', '덩이', i < 2 ? 3 : 4))],
            cap: '세포 낙하 = 안쪽 둘 → 바깥 둘(반지름 5m) → 그 자리가 살점 탑 1~4번 · α 3번 = 탑 1 · α 4번 = 탑 2 · α 1번 = 탑 3 · α 2번 = 탑 4 · 탑 자리는 네 무늬(예시)',
            start: 0,
            steps: [
              '[세포 부착: 중기] 저마다 α · β와 번호를 확인: 같은 번호끼리 나중에 선으로 이어짐.',
              '[세포 낙하] 무대 안쪽에 원 둘(예시 북서 · 남동): 떨어진 순서가 탑 1 · 2번.',
              '[세포 낙하] 이어서 바깥쪽에 원 둘(예시 북동 · 남서): 탑 3 · 4번.',
              '[세포 낙하] 네 자리에 살점이 남음: α는 자기 탑이 어디인지 외움.',
              '[잔혹한 똬리] 모두 한가운데로 끌려가 묶이고 보스가 감쌈: 트인 곳을 봄(예시 남쪽).'
            ],
            seq: [
              { s: 'α · β · 번호', cast: '세포 부착: 중기', by: LB, mv: HOME, face: 180, mk: TH, mkc: RED },
              { s: '탑 1 · 2', cast: '세포 낙하', by: LB, mv: S(HOME, { H1: [-40, 30], D3: [-18, 48], D4: [14, 54], H2: [52, 14], T1: [6, -52], T2: [22, -46], D1: [-52, -30], D2: [36, -30] }), face: 180, mk: [] },
              { s: '탑 3 · 4', cast: '세포 낙하', by: LB, face: 180 },
              { s: '자리 외우기', cast: '세포 낙하', by: LB, face: 180, mk: TH, mkc: RED },
              { s: '똬리', cast: '잔혹한 똬리', by: LB, form: FM('똬리'), bm: { [LB]: C0 }, mv: S(CLK(21), { D2: [9, 9], D3: [-9, -9] }), slide: 1, face: 180, mk: [] }
            ],
            roles: [['α 1번 = 탑 3', ''], ['α 2번 = 탑 4', ''], ['α 3번 = 탑 1', ''], ['α 4번 = 탑 2', ''], ['β 1번', ''], ['β 2번', ''], ['β 3번', ''], ['β 4번', '']],
            kp: ['선 1 → 2 → 3 → 4', '탑 3 → 4 → 1 → 2'] },

          { h: '선 1 · 2번 끊기 = α는 트인 곳, β는 그 맞은편', en: 'Skinsplitter · Dramatic Lysis · Roiling Mass', cast: '뱀껍질 균열',
            d: [...D0(COI), ...FLU4([4, 5, 0, 0]), ...[1, 2, 4].map(i => DN(C0, 45, 67, i)), LT('T1', 'D1', [0, -OUTG], [0, BK], 2, 3), ...LCR([['T1', [0, -OUTG]], ['D1', [0, BK]]], 3), ...TWR([FT[0], [0, BK]], 4, 5), LT('T2', 'D2', [-OUTG, 0], [BK, 0], 4, 5), ...LCR([['T2', [-OUTG, 0]], ['D2', [BK, 0]]], 5)],
            cap: '뱀껍질 균열 = 반시계로 90도씩 일곱 번(닿으면 밀려남) · 번호가 [피해]로 바뀌면 같은 번호와 선이 이어지고, 멀어지면 끊어지며 저마다 반지름 4m 폭발 · β가 끊은 자리에 1인 탑이 생김 · 탑은 앞 번호와 겹치지 않는 사람이 밟음',
            start: 0,
            steps: [
              '[뱀껍질 균열] 첫 번째 회전(예시 동쪽이 트임): α 3번은 탑 1 옆, α 4번은 탑 2 옆에 미리 섬.',
              '[뱀껍질 균열] 두 번째 회전(북쪽이 트임): α 1번은 트인 북쪽, β 1번은 맞은편 남쪽.',
              '[세포 폭발] 선이 끊기며 둘이 저마다 터짐: 나머지는 두 자리에서 4m 넘게 떨어짐.',
              '[뱀껍질 균열] 세 번째 회전(서쪽이 트임): α 1번은 밖으로 나가 탑 3으로, α 2번과 β 2번이 선을 이음.',
              '[세포 폭발] 선 2번이 끊기고 탑 둘이 터짐: 탑 1은 α 3번, β 1번이 남긴 탑은 β 3번.'
            ],
            seq: [
              { s: '미리 서기', cast: '뱀껍질 균열', by: LB, mv: S(CN8, { H1: [-17, -13], H2: [17, 13], T1: [2, -13], D1: [-2, 13], D2: [12, 2], T2: [-12, 2], D3: [-7, 6], D4: [8, -7] }), face: 90, mk: [] },
              { s: '선 1번', cast: '뱀껍질 균열', by: LB, mv: S(CN8, { H1: [-17, -14], H2: [17, 14], T1: [0, -OUTG], D1: [0, BK], D2: [10, -3], T2: [-10, 0], D3: [-3, 9], D4: [2, -9] }), face: 0, mk: ['T1', 'D1'], mkc: PUR },
              { s: '끊김', cast: '세포 폭발', by: LB, face: 0 },
              { s: '선 2번', cast: '뱀껍질 균열', by: LB, mv: S(CN8, { T1: [60, -54], D1: [8, -6], H1: [-19, -19], H2: [17, 14], T2: [-OUTG, 0], D2: [BK, 0], D3: [0, BK], D4: [-3, -10] }), face: 270, mk: ['T2', 'D2'], mkc: PUR },
              { s: '탑 1 · 끊김', cast: '세포 폭발', by: LB, face: 270, mk: ['H1', 'D3'], mkc: ORA }
            ],
            roles: [['북쪽으로 나감 → 탑 3', ''], ['서쪽으로 나감 → 탑 4', ''], ['탑 1', ''], ['탑 2 옆 대기', ''], ['맞은편 남쪽', ''], ['맞은편 동쪽', ''], ['β 1번이 남긴 탑', ''], ['한가운데 대기', '']],
            sw: { 1: '선이 이어지기 전에 멀어지면 끊긴 것으로 치지 않음 → 회전이 멈춘 걸 보고 둘이 함께 벌어짐.' },
            kp: ['α = 트인 곳', 'β = 맞은편'] },

          { h: '선 3 · 4번 → 남은 탑 → 마지막 트인 곳으로 탈출', en: 'Skinsplitter · Constrictor · Splattershed', cast: '뱀껍질 균열',
            d: [...D0(COI), ...FLU4([0, 1, 2, 3]).filter((_, i) => i), ...[1, 2, 3, 4].map(i => DN(C0, 45, 67, i)), ...TWR([FT[1], [BK, 0]], 0, 1), LT('H1', 'D3', [0, OUTG], [0, -BK], 1, 1), ...LCR([['H1', [0, OUTG]], ['D3', [0, -BK]]], 1), ...TWR([FT[2], [0, -BK]], 1, 2), LT('H2', 'D4', [OUTG, 0], [-BK, 0], 2, 2), ...LCR([['H2', [OUTG, 0]], ['D4', [-BK, 0]]], 2), ...TWR([FT[3], [-BK, 0]], 2, 3), ZC(C0, 65, 4, 'warn'), ZC(C0, 65, 5)],
            cap: '선 3번이 끊길 때 탑 2 · β 2번의 탑, 선 4번이 끊길 때 탑 3 · β 3번의 탑, 그다음 탑 4 · β 4번의 탑 · 마지막 회전 뒤 옥죄기 = 안쪽 13m 즉사 → 유혈의 허물(전체 피해)',
            start: 0,
            steps: [
              '[뱀껍질 균열] 네 번째 회전(남쪽이 트임): α 3번 남쪽 · β 3번 북쪽으로 선 3번을 끊고, 탑 2는 α 4번 · 동쪽 탑은 β 4번.',
              '[뱀껍질 균열] 다섯 번째 회전(동쪽이 트임): α 4번 동쪽 · β 4번 서쪽으로 선 4번을 끊고, 탑 3은 α 1번 · 북쪽 탑은 β 1번.',
              '[뱀껍질 균열] 여섯 번째 회전(북쪽이 트임): 탑 4는 α 2번 · 서쪽 탑은 β 2번이 밟음.',
              '[뱀껍질 균열] 마지막 회전(서쪽이 트임): 마지막 탑이 있던 쪽이므로 β 넷이 모두 서쪽으로 나감.',
              '[옥죄기] 보스가 안쪽을 조여 버림: 모두 밖에 있으면 성공.',
              '[유혈의 허물] 이어서 전체 피해: 모이면서 회복.'
            ],
            seq: [
              { s: '선 3번 · 탑 2', cast: '뱀껍질 균열', by: LB, mv: { T1: [62, -56], T2: [-84, 40], H1: [0, OUTG], D3: [0, -BK], H2: FT[1], D4: [BK, 0], D1: [-6, -6], D2: [-5, 7] }, face: 180, mk: ['H1', 'D3'], mkc: PUR },
              { s: '선 4번 · 탑 3', cast: '뱀껍질 균열', by: LB, mv: { T1: FT[2], T2: [-84, 40], H1: [48, 68], D3: [6, 7], H2: [OUTG, 0], D4: [-BK, 0], D1: [0, -BK], D2: [-3, 9] }, face: 90, mk: ['H2', 'D4'], mkc: PUR },
              { s: '탑 4', cast: '뱀껍질 균열', by: LB, mv: { T1: [80, -40], T2: FT[3], H1: [60, 66], D3: [7, 6], H2: [86, 4], D4: [7, -7], D1: [-3, -11], D2: [-BK, 0] }, face: 0, mk: ['T2', 'D2'], mkc: ORA },
              { s: '서쪽으로 탈출', cast: '뱀껍질 균열', by: LB, mv: { D1: [-86, -20], D2: [-90, -7], D3: [-86, 7], D4: [-90, 20], T2: [-82, 44] }, face: 270, mk: [] },
              { s: '조임', cast: '옥죄기', by: LB, face: 270 },
              { s: '전체 피해', cast: '유혈의 허물', by: LB, form: FM('양머리'), bm: { [LB]: { to: BN, tp: 1 } }, mv: HOME, face: 180, tint: FLASH }
            ],
            roles: [['탑 3', ''], ['탑 4', ''], ['남쪽으로 나감', '광역 치유'], ['탑 2 → 동쪽', '광역 치유'], ['북쪽 탑', ''], ['서쪽 탑', ''], ['맞은편 북쪽', ''], ['동쪽 탑 → 서쪽', '']],
            sw: { 3: '늦게 끊거나 탑을 비우면 전체 피해와 함께 약해짐 → 번호 순서를 끝까지 지킴.' },
            kp: ['마지막 탑 쪽으로 탈출', '옥죄기 = 즉사'] }
        ] },

      { id: 'ar12s2', name: '전반: 후기 · 말기', color: ORA,
        wake: '3분 26초쯤부터 · 바닥이 무너져 십자 또는 엑스 모양 다섯 칸 가운데 네 칸만 남음.',
        cards: [
          { h: '세포 부착: 후기 → 11시 모서리에 원이 없으면 엑스자', en: 'Grotesquerie: Act 3 · Feral Fission · Metamitosis', cast: '세포 부착: 후기',
            d: [...D0({ md: '양머리' }), ...CIR(HX, 10, 2, 'warn'), ...CIR(HX, 10, 3), ...BKX(3, 'warn'), ...BKX(4), AW(AX3.H1, [AX3.T1[0] - 6, AX3.T1[1]], 4), AW(AX3.T1, [AX3.T2[0], AX3.T2[1] - 6], 4), ...CELL(AX3, 5)],
            cap: '저마다 정해진 쪽(동서남북)에 세포가 붙음 → 야성적인 분열의 작은 원으로 무너질 칸이 정해짐 → 세포 쪽으로 일정한 거리에 반지름 9m 폭발(세포 폭발)과 1인 탑(세포 살포) · 동서는 30m, 남북은 20m 떨어진 맞은편 칸의 같은 자리',
            start: 0,
            steps: [
              '[세포 부착: 후기] 세포가 한가운데를 향하게 십자로 섬: 동서남북에 탱커 힐러 하나 · 딜러 하나씩.',
              '[야성적인 분열] 작은 원이 여럿 생김: 북서쪽 모서리에 원이 없으면 엑스자가 안전.',
              '[화려한 등장] 같은 색 숫자 징으로: A → 1 · B → 2 · C → 3 · D → 4로 시계 방향.',
              '[장내를 흔드는 갈채] 십자 모양이 무너짐: 탱커 힐러는 칸의 왼쪽 위, 딜러는 오른쪽 아래 모서리.',
              '[세포 폭발] 맞은편 칸의 같은 자리에 폭발과 탑이 함께 생김: 저마다 하나씩만 받게 됨.'
            ],
            seq: [
              { s: '십자로', cast: '세포 부착: 후기', by: LB, mv: CR0, face: 180, mk: [] },
              { s: '11시 확인', cast: '야성적인 분열', by: LB, face: 180 },
              { s: '숫자 징으로', cast: '화려한 등장', by: LB, mv: AXN, face: 180 },
              { s: '무너짐', cast: '장내를 흔드는 갈채', by: LB, form: FLR('엑스'), mv: AX3, face: 180 },
              { s: '폭발 · 탑', cast: '세포 폭발', by: LB, face: 180, mk: R8, mkc: ORA }
            ],
            roles: [['북동 칸 왼쪽 위', ''], ['남동 칸 왼쪽 위', ''], ['북서 칸 왼쪽 위', '광역 치유'], ['남서 칸 왼쪽 위', '광역 치유'], ['북동 칸 오른쪽 아래', ''], ['남동 칸 오른쪽 아래', ''], ['북서 칸 오른쪽 아래', ''], ['남서 칸 오른쪽 아래', '']],
            sw: { 3: '곧 묶여서 못 움직임 → 바닥이 무너진 뒤 남은 짧은 시간에 모서리로 바짝 붙음.' },
            kp: ['11시 원 없음 = 엑스', '모서리 둘'] },

          { h: '11시 모서리에 원이 있으면 십자 = 그대로 바깥으로', en: 'Grotesquerie: Act 3 (cardinals safe)', cast: '세포 부착: 후기',
            d: [...D0({ md: '양머리' }), ...CIR(HC, 10, 1, 'warn'), ...CIR(HC, 10, 2), ...BKC(2, 'warn'), ...BKC(3), ...CELL(AC3, 4)],
            cap: '다른 무늬(둘 가운데 하나만 나옴) · 북쪽과 남쪽 칸 = 탱커 힐러 왼쪽 위 · 딜러 오른쪽 아래 / 동쪽과 서쪽 칸 = 탱커 힐러 왼쪽 아래 · 딜러 오른쪽 위',
            start: CR0,
            steps: [
              '[야성적인 분열] 북서쪽 모서리에 작은 원이 있으면: 이번에는 십자가 안전.',
              '[화려한 등장] 섰던 방향 그대로 바깥으로: 다른 징으로 돌지 않음.',
              '[장내를 흔드는 갈채] 모서리와 한가운데가 무너짐: 동쪽과 서쪽 칸은 모서리 자리가 달라짐.',
              '[세포 폭발] 폭발과 탑이 함께 생김: 저마다 하나씩만 받음.'
            ],
            seq: [
              { s: '11시에 원', cast: '야성적인 분열', by: LB, face: 180, mk: [] },
              { s: '그대로 바깥', cast: '화려한 등장', by: LB, mv: S(TWO(P4.N, [0, -48]), TWOV(P4.E, [75, 0]), TWO(P4.S, [0, 48]), TWOV(P4.W, [-75, 0])), face: 180 },
              { s: '무너짐', cast: '장내를 흔드는 갈채', by: LB, form: FLR('십자'), mv: AC3, face: 180 },
              { s: '폭발 · 탑', cast: '세포 폭발', by: LB, face: 180, mk: R8, mkc: ORA }
            ],
            roles: [['북쪽 칸 왼쪽 위', ''], ['동쪽 칸 왼쪽 아래', ''], ['서쪽 칸 왼쪽 아래', '광역 치유'], ['남쪽 칸 왼쪽 위', '광역 치유'], ['북쪽 칸 오른쪽 아래', ''], ['동쪽 칸 오른쪽 위', ''], ['서쪽 칸 오른쪽 위', ''], ['남쪽 칸 오른쪽 아래', '']],
            kp: ['11시 원 = 십자', '동서 칸은 뒤집힘'] },

          { h: '분열된 재앙 = 탱커 직선 → 재앙 투하 = 여섯 명 산개', en: 'Split Scourge · Venomous Scourge', cast: '분열된 재앙',
            d: [...D0({}, '엑스복구'), UN(HE, 0, [-72, 2], 9, '#a02a28', '팔', 1, 2), UN(HE, 1, [72, 2], 9, '#a02a28', '팔', 1, 2), RAY([-72, 2], SPT.T1, 50, 1, 'warn', 1), RAY([72, 2], SPT.T2, 50, 1, 'warn', 1), RAY([-72, 2], SPT.T1, 50, 2, 'bad', 2, { ok: ['T1'], c: TBC }), RAY([72, 2], SPT.T2, 50, 2, 'bad', 2, { ok: ['T2'], c: TBC }), ...['T1', 'T2', 'D1', 'D2', 'D3', 'D4'].map(r => ON(r, VEN[r], 25, 3, 'bad', 3, { ok: [r], c: ORA }))],
            cap: '가운데가 조금 되살아남 → 분열된 재앙 = 양옆 머리가 가장 가까운 사람에게 폭 10m 직선(탱커 버스터) · 2초 뒤 재앙 투하 = 머리마다 먼 세 명에게 반지름 5m · 그림은 엑스자 무대(십자 무대도 같은 방법)',
            start: 0,
            steps: [
              '[분열된 재앙] 무대 양옆에 머리가 하나씩: T1은 서쪽, T2는 동쪽 머리 앞에서 북쪽을 봄.',
              '[분열된 재앙] 두 직선이 북쪽으로 나감: 탱커는 무적이나 큰 방어 기술로 혼자 받음.',
              '[재앙 투하] 탱커와 딜러 여섯에게 원: 힐러 둘은 한가운데, 여섯은 좌우로 흩어짐.',
              '[아르카디아의 배후자] 왼쪽 위 칸 옆에 모임: 큰 전체 피해에 경감과 회복.'
            ],
            seq: [
              { s: '북쪽으로 유도', cast: '분열된 재앙', by: HE, form: FLR('엑스복구'), mv: SPT, uface: { [HE]: 21, [HE + '#2']: 339 }, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '두 직선', cast: '분열된 재앙', by: HE, face: 180, hits: { n: 1 } },
              { s: '여섯 산개', cast: '재앙 투하', by: LB, mv: VEN, face: 180, mk: ['T1', 'T2', ...DP], mkc: ORA },
              { s: '전체 피해', cast: '아르카디아의 배후자', by: LB, mv: SC([-37, -58], 0.5), face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['서쪽 머리', '무적 · 방어 기술'], ['동쪽 머리', '무적 · 방어 기술'], ['한가운데', '탱커 치유'], ['한가운데', '탱커 치유'], ['서쪽 안', ''], ['동쪽 안', ''], ['서쪽 아래', ''], ['동쪽 아래', '']],
            kp: ['탱커 = 북쪽 유도', '힐러 = 한가운데'] },

          { h: '세포 부착: 말기 = 원 다섯 → 보라는 부채꼴에 맞음', en: 'Grotesquerie: Curtain Call · Cell Shedding', cast: '세포 부착: 말기',
            d: [...D0({}, '엑스복구'), ZC(CD[0], 25, 2, 'warn'), ZC(CD[0], 25, 3), ZC(CD[1], 25, 3, 'warn'), ZC(CD[2], 25, 3, 'warn'), ZC(CD[1], 25, 4), ZC(CD[2], 25, 4), ZC(CD[3], 25, 4, 'warn'), ZC(CD[4], 25, 4, 'warn'), ZC(CD[3], 25, 5), ZC(CD[4], 25, 5), Object.assign(HEAD(1, 4, 6), { xy: [46, 3] }), RR(1, 5, 'warn'), Object.assign(RR(1, 6), { ok: DP }), ...TH.map(r => ON(r, CT[r], 30, 6, 'bad', 6, { ok: [r], c: ORA })), ...DP.map(r => ON(r, CT[r], 30, 6, 'bad', 6, { ok: [r], c: PUR }))],
            cap: '한 직업군 넷 = 기폭세포(머리 뒤 산개 6m) · 다른 직업군 넷 = 치사세포(보라 · 부채꼴에 맞아야 풀리며 6m로 터짐) · 모두에게 연환세포 α · 세포 낙하 = 반지름 5m가 다섯 번 · 머리 방향과 직업군은 예시(동쪽 · 탱커 힐러가 기폭)',
            start: 0,
            steps: [
              '[세포 부착: 말기] 기폭세포인지 치사세포(보라)인지 확인: 북서쪽에 모여 원을 받을 준비.',
              '[세포 낙하] 첫 원: 북서 칸으로 넘어가며 둘째를 놓음.',
              '[세포 낙하] 셋째까지 남쪽으로 놓고: 다시 동쪽으로 돌아옴.',
              '[세포 낙하] 다섯째는 A 징 위: 한가운데로 내려오며 머리가 가는 쪽을 봄(예시 동쪽).',
              '[탐욕스러운 손길] 기폭세포 넷은 머리 뒤로, 치사세포 넷은 머리 앞으로: 남북으로 순서대로 벌림.',
              '[탐욕스러운 손길] 부채꼴에 치사세포가 풀리고 여덟 개의 원이 터짐: 서로의 원에 닿지 않게 벌려 섬.'
            ],
            seq: [
              { s: '디버프 확인', cast: '세포 부착: 말기', by: LB, mv: SC(CD[0], 0.5), uface: { [HE]: 270 }, face: 180, mk: DP, mkc: PUR },
              { s: '첫 원', cast: '세포 낙하', by: LB, mv: SC([CD[1][0], -56], 0.5), face: 180 },
              { s: '셋째까지', cast: '세포 낙하', by: LB, mv: SC([CD[3][0], -27], 0.3), face: 180 },
              { s: '다섯째', cast: '세포 낙하', by: LB, mv: SC([0, 16], 0.5), face: 180, mk: [] },
              { s: '앞 · 뒤로', cast: '탐욕스러운 손길', by: LB, mv: S(CT, { D2: [4, 9], T1: [[24, -22], CT.T1], D1: [[-26, -22], CT.D1], H2: [[27, 23], CT.H2] }), face: 180, mk: DP, mkc: PUR },
              { s: '한꺼번에', cast: '탐욕스러운 손길', by: LB, mv: { D2: CT.D2 }, face: 180 }
            ],
            roles: [['머리 뒤 북쪽 끝', ''], ['머리 뒤 북쪽', ''], ['머리 뒤 남쪽', '광역 치유'], ['머리 뒤 남쪽 끝', '광역 치유'], ['머리 앞 북쪽 끝', ''], ['A 징 위', ''], ['D 징 위', ''], ['C 징 위', '']],
            sw: { 5: '치사세포는 부채꼴에 맞지 않으면 풀리지 않음 → 보라 넷은 일부러 부채꼴 안에 섬.' },
            kp: ['보라 = 부채꼴 안', '기폭 = 머리 뒤'] },

          { h: '여덟 방향으로 선 끊기 → 대폭발 → 유혈의 허물', en: 'Dramatic Lysis · Burst · Splattershed', cast: '세포 폭발',
            d: [...D0(), ...W8P.map(([a, b]) => LT(a, b, W8L[a], W8L[b], 1, 2)), ...LCR(Object.entries(W8L), 3), ...FLESH(FC, 3, 4), ...CIR(FC, 60, 4, 'warn', 4), ...CIR(FC, 60, 5)],
            cap: '무대가 모두 되살아남 · 연환세포 α가 [피해]로 바뀐 뒤에 벌려야 선이 끊김 · 끊기면 저마다 반지름 4m 폭발 · 대폭발 무늬는 둘(예시: 남서와 북동이 안전 / 다른 무늬는 북서와 남동) → 유혈의 허물 → 죽음의 재앙이 한 번 더',
            start: 0,
            steps: [
              '[세포 폭발] 한가운데에 모임: 디버프가 [피해]로 바뀔 때까지 2초쯤 기다림.',
              '[세포 폭발] 탱커 힐러는 서쪽 넷, 딜러는 동쪽 넷: 여덟 방향으로 곧게 달려 선을 끊음.',
              '[세포 폭발] 선이 끊기며 저마다 반지름 4m로 터짐: 살점이 떨어진 자리도 함께 봄.',
              '[대폭발] 살점 다섯이 부풀음: 안전한 두 모서리(예시 남서 · 북동)로 나뉨.',
              '[대폭발] 모두 터짐: 이어지는 유혈의 허물은 회복으로 넘김.'
            ],
            seq: [
              { s: '가운데 모임', cast: '세포 폭발', by: LB, form: FLR('전체'), mv: SC([0, 6], 0.7), face: 180, mk: [] },
              { s: '여덟 방향', cast: '세포 폭발', by: LB, mv: W8L, face: 180 },
              { s: '끊김', cast: '세포 폭발', by: LB, face: 180 },
              { s: '두 모서리', cast: '대폭발', by: LB, mv: S(G4(TH, [-92, 67], 0.75), G4(DP, [92, -67], 0.75)), face: 180 },
              { s: '터짐', cast: '대폭발', by: LB, face: 180 }
            ],
            roles: [['북서쪽', ''], ['서쪽 위', ''], ['서쪽 아래', '광역 치유'], ['남서쪽', '광역 치유'], ['북동쪽', ''], ['동쪽 위', ''], ['동쪽 아래', ''], ['남동쪽', '']],
            kp: ['[피해] 뒤에 출발', '대각 모서리'] }
        ] },

      { id: 'ar12s3', name: '전반: 살육의 허물', color: LBC,
        wake: '5분 40초쯤부터 29초 간격으로 세 번 · 7분 18초에 전멸기.',
        cards: [
          { h: '살육의 허물 = 살점 없는 쪽 산개 · 있는 쪽 쉐어', en: 'Slaughtershed · Dramatic Lysis · Fourth-Wall Fusion', cast: '살육의 허물',
            d: [...D0({ md: '양머리' }), ...FLESH(FK, 1, 4), ...CIR(FK, 60, 2, 'warn', 3), ...CIR(FK, 60, 4), ...DP.map(r => ON(r, KSP[r], 30, 3, 'bad', 3, { ok: [r], c: ORA })), ON('H1', KSH.H1, 30, 3, 'buf', 3, { c: GRN })],
            cap: '전체 피해와 함께 두 팔이 터지고 살점 다섯이 떨어짐 → 한 직업군 넷 = 산개 6m, 다른 직업군 = 쉐어 6m → 1초 뒤 대폭발 · 살점 무늬는 좌우 둘(예시: 북동쪽이 빔) · 두 팔은 머리나 손으로 다시 자라남',
            start: 0,
            steps: [
              '[살육의 허물] 전체 피해: 탱커 힐러는 앞줄, 딜러는 뒷줄에 서서 누구에게 산개 표시가 뜨는지 봄.',
              '[살육의 허물] 살점이 없는 북쪽 모서리(예시 북동)가 산개, 반대쪽 모서리가 쉐어: 두 팔이 자라는 순서도 봄.',
              '[세포 폭발] 산개 넷은 원거리가 바깥쪽: 쉐어 넷은 모서리에 바짝 붙음.',
              '[대폭발] 곧바로 살점이 터짐: 자리를 지키면 무사.'
            ],
            seq: [
              { s: '앞줄 · 뒷줄', cast: '살육의 허물', by: LB, form: FM(''), mv: GO([...TH, ...DP], [[-20, -62], [20, -62], [-7, -62], [7, -62], [-20, -20], [20, -20], [-7, -20], [7, -20]]), face: 180, tint: FLASH, mk: [] },
              { s: '두 모서리', cast: '살육의 허물', by: LB, mv: S(KSP, KSH), face: 180, mk: DP, mkc: ORA },
              { s: '산개 · 쉐어', cast: '세포 폭발', by: LB, face: 180, mk: ['H1'], mkc: GRN },
              { s: '터짐', cast: '대폭발', by: LB, face: 180, mk: [] }
            ],
            roles: [['쉐어 또는 산개 안쪽', '경감'], ['쉐어 또는 산개 안쪽', '경감'], ['쉐어 또는 산개 바깥', '광역 치유'], ['쉐어 또는 산개 바깥', '광역 치유'], ['산개 또는 쉐어', ''], ['산개 또는 쉐어', ''], ['산개 또는 쉐어', ''], ['산개 또는 쉐어', '']],
            kp: ['빈 모서리 = 산개', '반대 = 쉐어'] },

          { h: '팔이 머리로 자라면 → 재앙의 숨결 = 자란 순서대로 절반', en: 'Serpentine Scourge', cast: '재앙의 숨결',
            d: [...D0(), HALF(-1, 1, 'warn'), HALF(-1, 2), HALF(1, 2, 'warn'), HALF(1, 3)],
            cap: '큰 팔 = 머리 = 재앙의 숨결(무대 절반, 폭 20m) · 두 팔이 자란 순서대로 약 4초 간격 · 순서는 예시(서 → 동) · 머리 하나와 손 하나가 섞일 수도 있음',
            start: 0,
            steps: [
              '[살육의 허물] 먼저 자란 팔이 큰 머리(예시 서쪽): 첫 공격은 그쪽 절반이니 동쪽으로.',
              '[재앙의 숨결] 서쪽 절반이 터짐: 동쪽에서 무사, 곧바로 건너갈 준비.',
              '[재앙의 숨결] 서쪽으로 건너간 뒤 동쪽 절반이 터짐: 약 4초 뒤라 서두름.'
            ],
            seq: [
              { s: '첫 팔 반대쪽', cast: '살육의 허물', by: LB, form: FM('양머리'), mv: SC([24, -8], 0.8), face: 180, mk: [] },
              { s: '첫째', cast: '재앙의 숨결', by: LB, form: FM('동머리'), face: 180 },
              { s: '둘째', cast: '재앙의 숨결', by: LB, form: FM(''), mv: SC([-24, -8], 0.8), face: 180 }
            ],
            roles: RL(), kp: ['큰 팔 = 절반', '자란 순서'] },

          { h: '팔이 손으로 자라면 → 맹수의 주먹 = 30m 넉백 두 번', en: 'Raptor Knuckles', cast: '맹수의 주먹',
            d: [...D0(), UN(HA, 0, FST(-1), 9, '#6e6a70', '팔', 1, 2), UN(HA, 1, FST(1), 9, '#6e6a70', '팔', 1, 4), AW([-70, -46], [6, -4], 1), AW([70, -46], [-6, -4], 3)],
            cap: '작은 팔 = 손 = 맹수의 주먹(손이 내려친 자리에서 30m 넉백) · 자란 순서대로 약 4초 간격 · 거리 유지나 견고한 마법으로 막을 수 있음 · 세 번의 살육의 허물에서 모두 나올 수도 있음',
            start: 0,
            steps: [
              '[살육의 허물] 먼저 자란 팔이 작은 손(예시 서쪽): 4번 징 한가운데에 섬.',
              '[맹수의 주먹] 북서쪽에서 남동쪽으로 30m 밀려남: 무대 안에 떨어짐.',
              '[맹수의 주먹] 둘째 손 쪽의 1번 징으로 달려감: 약 4초 안에 도착.',
              '[맹수의 주먹] 북동쪽에서 남서쪽으로 밀려남: 다시 무대 안.'
            ],
            seq: [
              { s: '4번 징', cast: '살육의 허물', by: LB, form: FM(''), mv: KBP(-1), uface: { [HA]: 118, [HA + '#2']: 242 }, face: 180, mk: [] },
              { s: '첫 넉백', cast: '맹수의 주먹', by: HA, face: 180, kb: { from: FST(-1), d: 150, arrow: true } },
              { s: '1번 징', cast: '맹수의 주먹', by: HA, mv: KBP(1), face: 180 },
              { s: '둘째 넉백', cast: '맹수의 주먹', by: HA, face: 180, kb: { from: FST(1), d: 150, arrow: true } }
            ],
            roles: RL(), sw: { 0: '징 한가운데에 서면 손을 등지고 무대의 긴 대각선으로 날아감 → 옆으로 치우치면 떨어짐.' },
            kp: ['작은 팔 = 넉백', '4번 · 1번 징'] },

          { h: '과잉치료, 과잉치사 = 체력 0.1% 밑이면 후반으로', en: 'Refreshing Overkill', cast: '과잉치료, 과잉치사',
            d: [...D0()],
            cap: '7분 8초쯤 시전 시작 · 시전 10초 · 끝날 때 보스 체력이 0.1% 밑이면 큰 전체 피해로 바뀌고 후반으로 넘어감 · 아니면 전멸',
            start: 0,
            steps: [
              '[과잉치료, 과잉치사] 시전 10초 동안 남은 힘을 모두 쏟음: 보스 체력을 0.1% 밑으로.',
              '[과잉치료, 과잉치사] 성공하면 큰 전체 피해로 끝나고 후반 시작: 체력이 남으면 전멸.'
            ],
            seq: [
              { s: '마지막 공격', cast: '과잉치료, 과잉치사', by: LB, form: FM('양머리'), mv: HOME, face: 180, mk: [] },
              { s: '후반으로', cast: '과잉치료, 과잉치사', by: LB, face: 180, tint: { c: '#ff6a70', a: 0.2 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['0.1% 밑', '7분 18초'] }
        ] },

      { id: 'ar12s4', name: '후반: 자가 복제', color: LBC,
        wake: '후반 = 반지름 20m 둥근 무대 · 밖은 낙사 · 시각은 후반이 시작된 때부터 셈.',
        cards: [
          { h: '후반 준비 · 추천 징 → 아르카디아의 화염', en: 'Arcadia Aflame · Replication', cast: '아르카디아의 화염',
            d: [...DR(), ...C4.map((p, i) => CLN(i, p, 9, 3))],
            cap: '추천 징: A~D = 바깥 14m 동서남북 · 1~4 = 안쪽 8m 북 · 동 · 남 · 서 · 날아다니는 보스의 보통 공격이 아픔 → 탱커 방어 기술과 회복을 끊기지 않게',
            start: HR,
            steps: [
              '[추천 징] A~D와 1~4를 모두 동서남북에: 바닥 네모 무늬의 꼭짓점이 뒤에 자리가 됨.',
              '[아르카디아의 화염] 피할 수 없는 전체 피해: 경감과 광역 회복.',
              '[자가 복제] 동서남북 끝에 분신이 하나씩 생김: 둘씩 대각선 네 자리로.'
            ],
            seq: [
              { s: '추천 징', mv: HR, face: 'T1' },
              { s: '전체 피해', cast: '아르카디아의 화염', by: LB, face: 'T1', tint: FLASH, mk: [] },
              { s: '둘씩 대각선', cast: '자가 복제', by: LB, mv: RP1, face: 0 }
            ],
            roles: [['북서쪽', '경감'], ['남동쪽', '경감'], ['남서쪽', '광역 치유'], ['북동쪽', '광역 치유'], ['북서쪽', ''], ['남동쪽', ''], ['남서쪽', ''], ['북동쪽', '']],
            kp: ['안쪽 징 = 8m', '바깥 징 = 14m'] },

          { h: '자가 복제 = 불은 둘이 함께 · 보라는 저마다 → 뱀발 후려차기', en: 'Winged Scourge · Top-Tier Slam · Mighty Magic · Snaking Kick', cast: '정상급 내려찍기',
            d: [...DR(), ...C4.map((p, i) => CLN(i, p, 9, 0, 4)), RNG(C4[1], RED, 1, 2), RNG(C4[3], PUR, 1, 2), ...FB2(C4[0], 0, 2, 'warn'), ...FB2(C4[2], 0, 2, 'warn'), ...FB2(C4[0], 0, 3), ...FB2(C4[2], 0, 3), ON('D1', RP1.D1, 25, 3, 'bad', 3, { ok: ['D1', 'T1'], c: PUR }), ON('H1', RP1.H1, 25, 3, 'bad', 3, { ok: ['H1', 'D3'], c: PUR }), ON('D2', RP1.D2, 25, 3, 'buf', 3, { c: GRN }), CN(C0, 315, 180, 4, 'warn'), CN(C0, 315, 180, 5)],
            cap: '분신 둘 = 날개 돋친 재앙(30도 부채꼴, 앞뒤나 양옆) · 하나 = 정상급 내려찍기(불, 가장 가까운 한 명에게 5m) · 하나 = 만능 마법(어둠, 가장 가까운 두 명에게 저마다 5m) · 빨간 테 = 불, 보라 테 = 어둠 · 자리는 예시',
            start: 0,
            steps: [
              '[자가 복제] 북서 T1 · D1, 북동 H2 · D4, 남서 H1 · D3, 남동 T2 · D2: 보스를 볼 때 왼쪽이 탱커 힐러.',
              '[날개 돋친 재앙] 분신 둘은 앞뒤나 양옆으로 부채꼴(예시 북 · 남의 앞뒤): 닿으면 옆으로 한 걸음.',
              '[정상급 내려찍기] 불 분신(예시 동쪽)은 둘이 나눠 맞고 어둠 분신(예시 서쪽)은 넷이 맞음: 저마다 붙은 디버프를 기억.',
              '[뱀발 후려차기] 보스가 아무에게나 고개를 돌림(예시 북서쪽): 등 뒤로.',
              '[뱀발 후려차기] 고개를 돌린 쪽 절반이 터짐: 등 뒤에서 무사.'
            ],
            seq: [
              { s: '대각선 네 자리', cast: '자가 복제', by: LB, mv: RP1, face: 0, mk: [] },
              { s: '부채꼴 자리', cast: '날개 돋친 재앙', by: CL, face: 0 },
              { s: '불 · 어둠', cast: '정상급 내려찍기', by: CL, face: 0, mk: ['T1', 'D1', 'H1', 'D3'], mkc: PUR },
              { s: '등 뒤로', cast: '뱀발 후려차기', by: LB, mv: SC([32, 32], 0.95), face: 315, mk: [] },
              { s: '절반', cast: '뱀발 후려차기', by: LB, face: 315 }
            ],
            roles: [['북서쪽 오른편', ''], ['남동쪽 왼편', ''], ['남서쪽 왼편', '광역 치유'], ['북동쪽 왼편', '광역 치유'], ['북서쪽', ''], ['남동쪽', ''], ['남서쪽', ''], ['북동쪽', '']],
            sw: { 2: '맞은 속성에 약해짐 → 다음에는 반대 속성을 맞아야 함.' },
            kp: ['디버프 기억', '고개 반대쪽'] },

          { h: '분신 여덟 → 어둠 맞은 넷은 불, 나머지 넷은 어둠', en: 'Replication 1 (second set)', cast: '날개 돋친 재앙',
            d: [...DR({ r: 7 }), ...[C4[0], C4[1], C4[2], C4[3], C4[0], C4[1], C4[2], C4[3]].map((p, i) => CLN(i, p, 8, 0)), RNG(C8[1], RED, 2, 3), RNG(C8[3], PUR, 2, 3), RNG(C8[5], RED, 2, 3), RNG(C8[7], PUR, 2, 3), ...[0, 2, 4, 6].flatMap(i => FB2(C8[i], 0, 2, 'warn')), ...[0, 2, 4, 6].flatMap(i => FB2(C8[i], 0, 3)), SHR('T1', RP2.T1, 3), SHR('H1', RP2.H1, 3), ...['T2', 'D2', 'H2', 'D4'].map(r => ON(r, RP2[r], 25, 3, 'bad', 3, { ok: [r], c: PUR }))],
            cap: '분신이 둘씩 갈라져 대각선으로: 안쪽 넷 · 바깥쪽 넷 · 어둠 맞은 넷 = 불 분신에서 둘이 함께 · 불을 맞았거나 아무것도 안 맞은 넷 = 어둠 분신에서 저마다 · 탱커와 근접 = 가운데 네모 변 · 숫자 징 바깥, 힐러와 원거리 = 영어 징',
            start: 0,
            steps: [
              '[자가 복제] 네 분신이 둘씩 갈라짐: 어느 것이 불이고 어둠인지 눈으로 따라감.',
              '[자가 복제] 대각선에 안쪽 넷 · 바깥쪽 넷: 탱커와 근접은 안쪽 불 · 어둠, 힐러와 원거리는 바깥쪽 불 · 어둠으로.',
              '[날개 돋친 재앙] 부채꼴과 원이 한꺼번에 터짐: 어둠 맞은 넷은 불에서 둘씩, 나머지 넷은 어둠 분신 양옆에서 저마다.'
            ],
            seq: [
              { s: '갈라짐', cast: '자가 복제', by: LB, bm: Object.fromEntries([...C4, ...C4].map((p, i) => [NM(CL, i), [r1(p[0] * 0.92 + (p[0] ? 0 : i < 4 ? -13 : 13)), r1(p[1] * 0.92 + (p[1] ? 0 : i < 4 ? -13 : 13))]])), mv: S(HR, { T1: [-9, -28], T2: [9, -28] }), face: 0, mk: [] },
              { s: '자리 잡기', cast: '자가 복제', by: LB, bm: Object.fromEntries(C8.map((p, i) => [NM(CL, [0, 1, 2, 3, 4, 5, 6, 7][i]), p])), mv: RP2, face: 0, mk: ['T1', 'D1', 'H1', 'D3'], mkc: RED },
              { s: '한꺼번에', cast: '날개 돋친 재앙', by: CL, face: 0 }
            ],
            roles: [['안쪽 불 쉐어', ''], ['안쪽 어둠 왼편', ''], ['바깥 불의 왼쪽 징', '광역 치유'], ['바깥 어둠의 왼쪽 징', '광역 치유'], ['안쪽 불 쉐어', ''], ['안쪽 어둠 오른편', ''], ['바깥 불의 왼쪽 징', ''], ['바깥 어둠의 오른쪽 징', '']],
            sw: { 2: '부채꼴이 징까지 닿으면 부채꼴 밖으로만 살짝 비켜섬 → 멀리 가면 다른 사람이 가장 가까워짐.' },
            kp: ['어둠 맞음 → 불', '불 · 없음 → 어둠'] },

          { h: '연속 후려차기 = 탱커 쉐어 → 고개 돌린 절반 → 마나 연격', en: 'Double Sobat · Esoteric Finisher', cast: '연속 후려차기',
            d: [...DR(), CN(C0, 0, 180, 1, 'warn', 1, { c: TBC }), CN(C0, 0, 180, 2, 'bad', 2, { ok: ['T1', 'T2'], c: TBC }), CN(C0, 270, 180, 3, 'warn'), CN(C0, 270, 180, 4), ON('T1', [-36, 40], 50, 5, 'bad', 5, { ok: ['T1'], c: TBC }), ON('T2', [-36, -40], 50, 5, 'bad', 5, { ok: ['T2'], c: TBC })],
            cap: '1 = 적개심 1위 쪽 180도(탱커 쉐어) → 2 = 고개를 0 · 90 · 180 · 270도 돌려 또 180도 → 3 = 적개심 1 · 2위에게 반지름 10m · 후반에 세 번 나옴: 1 · 3번째는 나이트가 아닌 탱커, 2번째는 나이트가 무적기로 받는 순서',
            start: 0,
            steps: [
              '[연속 후려차기] 앞과 뒤로 나뉨: 탱커 둘은 보스 앞, 나머지는 모두 보스 뒤.',
              '[연속 후려차기] 앞쪽 절반이 터짐: 탱커 둘이 큰 방어 기술로 나눠 맞거나 하나가 무적기.',
              '[연속 후려차기] 곧바로 고개를 돌림(예시 서쪽): 모두 새로운 등 뒤로.',
              '[연속 후려차기] 돌아본 쪽 절반이 터짐: 끝나자마자 탱커 둘이 앞으로 나감.',
              '[마나 연격] 보스가 보는 쪽의 왼쪽 앞에 T1, 오른쪽 앞에 T2: 서로도 닿지 않게 벌림.'
            ],
            seq: [
              { s: '탱커 앞', cast: '연속 후려차기', by: LB, mv: { T1: [-8, -27], T2: [8, -27], H1: [-22, 30], H2: [22, 30], D1: [-8, 20], D2: [8, 20], D3: [-8, 36], D4: [8, 36] }, face: 0, mk: [] },
              { s: '첫 절반', cast: '연속 후려차기', by: LB, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '새 등 뒤로', cast: '연속 후려차기', by: LB, mv: { T1: [20, 26], T2: [20, -26], D1: [20, -8], D2: [20, 8], H1: [34, -16], H2: [34, 16], D3: [36, 0], D4: [50, 0] }, face: 270, mk: [] },
              { s: '둘째 절반', cast: '연속 후려차기', by: LB, face: 270 },
              { s: '큰 원 둘', cast: '마나 연격', by: LB, mv: { T1: [-36, 40], T2: [-36, -40] }, face: 270, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['왼쪽 앞', '무적 · 큰 방어 기술'], ['오른쪽 앞', '큰 방어 기술'], ['보스 뒤', '탱커 치유'], ['보스 뒤', '탱커 치유'], ['보스 뒤', ''], ['보스 뒤', ''], ['보스 뒤', ''], ['보스 뒤', '']],
            kp: ['무적기 하나면 1과 3을 함께', '뒤 → 새 뒤'] }
        ] },

      { id: 'ar12s5', name: '후반: 모방세포 · 재현', color: '#6a5a88',
        wake: '1분 32초쯤 · 그림은 B 징을 12시로 놓고 본 것 · 12시부터 시계 방향 네 명 = 오른쪽 조, 6시부터 네 명 = 왼쪽 조.',
        cards: [
          { h: '모방세포 → 분신 여섯의 선을 정해진 사람이 가로챔', en: 'Staging · Replication 2', cast: '모방세포',
            d: [...DRB(), ...A8R.map((r, i) => MOO(i, P(A8[r], 70), 1, 0)), ...A8R.map((r, i) => TE(NM(MO, i), r, P(A8[r], 70), P(A8[r], 50), 1, 2, PUR)), ...CP6.map((p, i) => CLN(i, p, 8, 2)), ...CP6.map((p, i) => RNG(p, [ORA, PUR, ORA, GRN, GRN, PUR][i], 2, 4)),
              ...[['H2', 0], ['D2', 1], ['H1', 2], ['D4', 3], ['D3', 4], ['D1', 5]].map(([r, i]) => TE(NM(CL, i), r, CP6[i], P(A8[r], 28), 3, 0, [ORA, PUR, ORA, GRN, GRN, PUR][i])), TE(LB, 'T1', C0, P(0, 28), 3, 0, RED)],
            cap: '주황 테 = 부채꼴(방향성 충격파) · 초록 테 = 넷 쉐어(묵직한 내려찍기) · 보라 테 = 혼자 맞는 큰 원(마나 폭발) · 종류마다 둘씩 → 12시부터 시계 방향으로 첫째는 오른쪽 조, 둘째는 왼쪽 조 · 예시 = 12시 T1, 시계 방향 D4 H2 D2, 6시 T2 D1 H1 D3',
            start: 0,
            steps: [
              '[모방세포] 12시와 6시부터 시계 방향으로 그림자가 여덟 생김: 선이 이어진 자기 그림자 앞에 서서 자리를 외움.',
              '[자가 복제] 보스의 분신 여섯이 생기고 기술 표시가 뜸: 부채꼴 둘 · 쉐어 둘 · 큰 원 둘.',
              '[자가 복제] 8초 안에 정해진 선을 가로챔: 12시 그림자의 사람은 보스의 선, 6시 그림자의 사람은 아무 선도 받지 않음.',
              '[자가 복제] 시계로 4시 반과 7시 반은 큰 원, 3시와 9시는 부채꼴, 1시 반과 10시 반은 쉐어: 선이 굳으면 확정.'
            ],
            seq: [
              { s: '자기 그림자', cast: '모방세포', by: LB, mv: MP(50), face: 0, mk: [] },
              { s: '분신 여섯', cast: '자가 복제', by: LB, mv: MP(28), face: 0 },
              { s: '선 가로채기', cast: '자가 복제', by: LB, face: 0, mk: ['T1'], mkc: RED },
              { s: '굳음', cast: '자가 복제', by: LB, face: 0, mk: ['T1', 'D4', 'H2', 'D2'], mkc: SKY }
            ],
            roles: [['12시: 보스의 선', ''], ['6시: 선 없음', ''], ['9시: 부채꼴', ''], ['3시: 부채꼴', ''], ['7시 반: 큰 원', ''], ['4시 반: 큰 원', ''], ['10시 반: 쉐어', ''], ['1시 반: 쉐어', '']],
            sw: { 2: '맞은 기술이 그대로 자기 그림자에 저장됨 → 뒤의 재현이 언제나 같은 모양으로 나옴.' },
            kp: ['12시 = 보스 선', '6시 = 선 없음'] },

          { h: '불꽃 하강 · 마나 폭발 → 넷 쉐어 → 부채꼴 → 뱀발 후려차기', en: 'Firefall Splash · Mana Burst · Heavy Slam · Hemorrhagic Projection', cast: '불꽃 하강',
            d: [...DRB(), ...A8R.map((r, i) => MOO(i, P(A8[r], 70), 0, 0)), ON('T1', SW2.T1, 25, 2, 'bad', 2, { ok: ['T1'], c: RED }), ...WAV(BT, 2), ...['D2', 'D1', 'T2'].map(r => ON(r, SW2[r], 100, 3, 'bad', 3, { ok: [r], c: PUR })), SHR('D4', GR.D4, 4), SHR('D3', GL2.D3, 4), CN(GR.H2, HD(GR.H2, BT), 50, 5, 'bad', 5, { ok: ['H2'], c: ORA }), CN(GL2.H1, HD(GL2.H1, BT), 50, 5, 'bad', 5, { ok: ['H1'], c: ORA }), CN(BT, 150, 180, 6)],
            cap: '불꽃 하강 = 보스 선 대상에게 5m → 화염 파도 = 가까운 네 명에게 10도 부채꼴 → 마나 폭발 = 큰 원 둘과 선 없는 한 명에게 20m(남이 맞으면 밀려나 떨어짐) → 묵직한 내려찍기 = 넷 쉐어 5m 둘 → 방향성 충격파 = 바라보는 쪽 50도',
            start: 0,
            steps: [
              '[불꽃 하강] 선이 굳으면 자리로: T1은 B 징 아래, 부채꼴 · 쉐어 넷은 12시 끝, 큰 원 둘은 3시 · 9시 끝, 6시 사람은 D 징.',
              '[불꽃 하강] 보스가 T1에게 뛰어내림: 이어서 12시 끝 네 명에게 좁은 부채꼴이 하나씩.',
              '[마나 폭발] 큰 원 셋이 조금 늦게 터짐: 맞은 걸 확인하고 움직임.',
              '[묵직한 내려찍기] 보스의 5시에 오른쪽 조, 7시에 왼쪽 조: 부채꼴 대상이 맨 앞.',
              '[방향성 충격파] 부채꼴 대상 둘이 보스를 바라봄: 부채꼴이 보스 너머로 빠져나감.',
              '[뱀발 후려차기] 고개는 5시나 7시로 돌아감(예시 5시): 보스의 12시 쪽은 언제나 안전.'
            ],
            seq: [
              { s: '자리로', cast: '불꽃 하강', by: LB, mv: SW2, face: 0, mk: ['T1'], mkc: RED },
              { s: '뛰어내림', cast: '불꽃 하강', by: LB, bm: { [LB]: { to: BT, leap: 1 } }, face: 180, mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '큰 원 셋', cast: '마나 폭발', by: LB, face: 180, mk: ['D1', 'D2', 'T2'], mkc: PUR },
              { s: '넷씩', cast: '묵직한 내려찍기', by: LB, mv: S(GR, GL2), face: 180, mk: ['D3', 'D4'], mkc: GRN },
              { s: '부채꼴 둘', cast: '방향성 충격파', by: LB, face: 180, mk: ['H1', 'H2'], mkc: ORA },
              { s: '12시 쪽', cast: '뱀발 후려차기', by: LB, mv: BK8, face: 150, mk: [] }
            ],
            roles: [['B 징 아래', '방어 기술'], ['D 징', ''], ['12시 끝 왼쪽', '광역 치유'], ['12시 끝 오른쪽', '광역 치유'], ['9시 끝', ''], ['3시 끝', ''], ['12시 끝 왼쪽 바깥', ''], ['12시 끝 오른쪽 바깥', '']],
            kp: ['맞고 움직이기', '12시 = 안전'] },

          { h: '재현 = 그림자가 나온 순서대로 다시 함', en: 'Reenactment · Netherwrath Near/Far', cast: '재현',
            d: [...DRB({ xy: BT }), ...A8R.map((r, i) => MOO(i, P(A8[r], 70), 0, 0)), CN([-70, 0], 90, 45, 2), CN([70, 0], 270, 45, 2), SHR('D3', NW2.D3, 2, 30), SHR('D4', NW2.D4, 2, 30), ZC(P(315, 70), 25, 3, 'buf', 3, { c: GRN }), ZC(P(135, 70), 100, 3), ZC([0, -70], 25, 4), ...WAV([0, -70], 4), ZC([0, 70], 100, 4), ZC(P(45, 70), 25, 5, 'buf', 5, { c: GRN }), ZC(P(225, 70), 100, 5)],
            cap: '3시 · 9시 부채꼴 → 10시 반 쉐어와 4시 반 큰 원 → 12시 불꽃 하강과 6시 큰 원 → 1시 반 쉐어와 7시 반 큰 원(4초 간격) · 지하의 분노 = 시전 이름이 근거리면 가장 가까운 둘, 원거리면 가장 먼 둘에게 6m 쉐어 · 부채꼴 · 쉐어 네 명이 아닌 넷 = 본대',
            start: 0,
            steps: [
              '[재현] 세 겹으로 섬: 부채꼴 둘은 보스 원 안, 쉐어 둘은 그 바깥, 본대 넷은 2번 징 아래 선.',
              '[지하의 분노: 원거리] 쉐어 둘이 받음(근거리면 부채꼴 둘): 3시와 9시 그림자의 부채꼴은 본대 아래로 지나감.',
              '[재현] 본대는 10시 반 그림자로 가서 넷이 쉐어를 맞음: 나머지 넷은 다시 12시 끝으로.',
              '[재현] 12시 그림자가 불꽃 하강을 함: 본대는 2번 징 선을 따라 1시 반으로 달림.',
              '[재현] 본대가 1시 반에서 마지막 쉐어를 맞음: 끝날 때까지 12시 끝 넷은 자리를 지킴.'
            ],
            seq: [
              { s: '세 겹으로', cast: '재현', by: LB, mv: S(NW2, GO(BD, [[-20, -44], [20, -44], [-7, -43], [7, -43]])), face: 180, mk: [] },
              { s: '원거리', cast: '지하의 분노: 원거리', by: LB, face: 180, mk: ['D3', 'D4'], mkc: GRN },
              { s: '10시 반', cast: '묵직한 내려찍기', by: MO, mv: S(OUT4, G4(BD, [-35, -53])), face: 180, mk: BD, mkc: GRN },
              { s: '12시', cast: '불꽃 하강', by: MO, mv: G4(BD, [35, -53]), face: 180, mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '1시 반', cast: '묵직한 내려찍기', by: MO, face: 180, mk: BD, mkc: GRN }
            ],
            roles: [['본대', ''], ['본대', ''], ['근거리', '광역 치유'], ['근거리', '광역 치유'], ['본대', ''], ['본대', ''], ['원거리', ''], ['원거리', '']],
            kp: ['본대 = 왼쪽 → 오른쪽', '네 명은 12시 끝'] }
        ] },

      { id: 'ar12s6', name: '후반: 마나 구체', color: SKY,
        wake: '3분 4초쯤 · 예시 = α는 T1 H1 D1 D3, β는 T2 H2 D2 D4 · 추천 징은 다시 A = 북쪽.',
        cards: [
          { h: '변이세포 α · β → β가 반대쪽의 같은 색에 부딪힘', en: 'Mutating Cells · Blood Mana · Bloody Burst', cast: '변이세포',
            d: [...DR({ xy: BT }), UN(BH, 0, HW2, 8, '#201830', '구멍', 2, 0), UN(BH, 1, HE2, 8, '#201830', '구멍', 2, 0), ...SPH.map(([c, x, y], i) => UN(MS, i, [x, y], 6, SPC[c], c, 2, 0)), RNG([69, -25], ORA, 2, 3, 13), RNG([34, 34], ORA, 2, 3, 13), ON('T2', [-28, -42], 25, 4, 'bad', 4, { ok: ['T2'], c: SKY }), SHR('H2', [-60, 47], 4)],
            cap: 'α = 디버프가 끝날 때까지 맞으면 안 됨 · β = 한 번은 맞아야 함 · 구체 = 빨강(양옆) · 보라(위아래) · 초록(가까이만 안전) · 파랑(둥근 원) · 구멍 가까이에 생긴 두 색을 반대쪽에서 늦춰야 양쪽 순서가 엇갈림 · 자리와 색은 예시',
            start: 0,
            steps: [
              '[변이세포] 탱커 하나 · 힐러 하나 · 딜러 둘씩 α와 β: β 탱커가 도발로 보스의 공격을 받음.',
              '[마나 구체] 동서 구멍 둘레에 구체가 넷씩: 구멍에 더 가까운 두 색을 봄(예시 동쪽의 초록 · 빨강).',
              '[마나 구체] β 넷이 반대쪽(예시 서쪽)의 같은 두 색으로: 북쪽 것은 β 탱커 혼자, 남쪽 것은 β 셋.',
              '[마력 발산] 몸으로 부딪히면 반지름 5m가 터짐: α는 보스 곁에서 떨어져 있음.',
              '[변이세포] 디버프가 끝나며 α와 β가 바뀜: 탱커도 바꿔서 새 β 탱커가 보스를 맡음.'
            ],
            seq: [
              { s: 'α · β', cast: '변이세포', by: LB, bm: { [LB]: C0 }, mv: S(AL0, { T2: [-8, -27], H2: [-24, 14], D2: [-10, 26], D4: [-26, -2] }), face: 'T2', aggro: 'T2', mk: EV2, mkc: SKY },
              { s: '가까운 두 색', cast: '마나 구체', by: LB, face: 'T2', mk: [] },
              { s: 'β가 출발', cast: '마나 구체', by: LB, mv: { T2: [-30, -30], H2: [-52, 40], D2: [-42, 32], D4: [-48, 22] }, face: 'T2', mk: EV2, mkc: SKY },
              { s: '부딪힘', cast: '마력 발산', by: LB, mv: { T2: [-28, -42], H2: [-60, 47], D2: [-59, 61], D4: [-74, 42] }, face: 'T2', mk: EV2, mkc: SKY },
              { s: '바뀜', cast: '변이세포', by: LB, mv: { T2: [-28, -22], H2: [-20, 24], D2: [-6, 34], D4: [-34, 14], T1: [10, -27] }, face: 'T1', mk: OD, mkc: SKY }
            ],
            roles: [['α: 보스 곁', '도발 준비'], ['β: 북쪽 혼자', '도발'], ['α: 보스 곁', '광역 치유'], ['β: 남쪽 셋', '광역 치유'], ['α: 보스 곁', ''], ['β: 남쪽 셋', ''], ['α: 보스 곁', ''], ['β: 남쪽 셋', '']],
            kp: ['가까운 두 색 = 반대쪽에서', '탱커 혼자 · 셋'] },

          { h: '마나 구체 각성 → 빨강 · 초록이 먼저 들어간 쪽부터', en: 'Blood Wakening', cast: '마나 구체 각성',
            d: [...DR(), UN(BH, 0, HW2, 8, '#201830', '구멍', 0, 0), UN(BH, 1, HE2, 8, '#201830', '구멍', 0, 0), ...SPH.map(([c, x, y], i) => UN(MS, i, [x, y], 6, SPC[c], c, 0, [2, 4, 4, 2, 4, 2, 2, 4][i])), ...BPB(HW2, 2), ...RGB(HE2, 2), ...RGB(HW2, 4), ...BPB(HE2, 4)],
            cap: '린드블룸 에어로가(초록) = 구멍 둘레 5m만 안전 · 가로 파이라(빨강) = 양옆 120도 · 세로 선더라(보라) = 위아래 120도 · 린드블룸 워터가(파랑) = 반지름 8m · 가까운 두 색이 빨강 · 초록이면 그쪽부터, 파랑 · 보라면 반대쪽부터',
            start: 0,
            steps: [
              '[마나 구체 각성] 빨강 · 초록이 먼저 들어가는 구멍(예시 동쪽)으로: α는 구멍 북쪽, β는 남쪽에 바짝.',
              '[린드블룸 에어로가] 초록 · 빨강이 터지는 구멍에 붙어 위아래로 서면 무사: 반대쪽의 파랑 · 보라도 닿지 않음.',
              '[마나 구체 각성] 곧바로 반대쪽 구멍으로 달려감: 6초 안에 도착.',
              '[가로 파이라] 이번에는 서쪽에 늦춘 초록 · 빨강이 터짐: 똑같이 구멍 위아래에 붙음.'
            ],
            seq: [
              { s: '동쪽 구멍', cast: '마나 구체 각성', by: LB, bm: { [NM(MS, 5)]: [58, 0], [NM(MS, 6)]: [42, 0], [NM(MS, 0)]: [-58, 0], [NM(MS, 3)]: [-42, 0] }, mv: S(UPH(EV2, HE2, -1), UPH(OD, HE2, 1)), face: 90, mk: OD, mkc: SKY },
              { s: '첫 각성', cast: '린드블룸 에어로가', by: LB, face: 90, mk: [] },
              { s: '서쪽 구멍', cast: '마나 구체 각성', by: LB, bm: { [NM(MS, 4)]: [58, 0], [NM(MS, 7)]: [42, 0], [NM(MS, 1)]: [-42, 0], [NM(MS, 2)]: [-58, 0] }, mv: S(UPH(EV2, HW2, -1), UPH(OD, HW2, 1)), face: 270 },
              { s: '둘째 각성', cast: '가로 파이라', by: LB, face: 270 }
            ],
            roles: [['β: 구멍 남쪽', ''], ['α: 구멍 북쪽', ''], ['β: 구멍 남쪽', '광역 치유'], ['α: 구멍 북쪽', '광역 치유'], ['β: 구멍 남쪽', ''], ['α: 구멍 북쪽', ''], ['β: 구멍 남쪽', ''], ['α: 구멍 북쪽', '']],
            kp: ['한쪽만 보기', '초록 = 구멍에 붙음'] },

          { h: '지하세계 = β 넷이 쉐어 → 아르카디아의 화염', en: 'Netherworld Near/Far · Dramatic Lysis', cast: '지하세계: 근거리',
            d: [...DR(), SHR('T1', [-6.5, 19], 1, 30), SHR('T1', [-6.5, 50], 2, 30)],
            cap: '시전 이름이 근거리면 보스와 가장 가까운 한 명, 원거리면 가장 먼 한 명에게 반지름 6m 쉐어(지하세계: 파동) · β 넷만 맞고 α 넷은 피함 → 3초쯤 뒤 디버프가 끝나고 전체 피해 · 4분 6초에 연속 후려차기 둘째',
            start: 0,
            steps: [
              '[지하세계: 근거리] β 넷이 보스 남쪽 원 안쪽에 붙어 나눠 맞음: α 넷은 북서쪽 멀리.',
              '[지하세계: 원거리] 이름이 원거리일 때: β 넷이 남쪽 멀리, α 넷은 보스 북쪽 가까이.',
              '[아르카디아의 화염] 이어서 전체 피해: 경감과 회복, 곧 두 번째 연속 후려차기 준비.'
            ],
            seq: [
              { s: '근거리', cast: '지하세계: 근거리', by: LB, mv: S(G4(OD, [0, 25.5]), G4(EV2, [-46, -32])), face: 'T1', mk: OD, mkc: SKY },
              { s: '원거리라면', cast: '지하세계: 원거리', by: LB, mv: S(G4(OD, [0, 56.5]), G4(EV2, [-8, -27])), face: 180, mk: OD, mkc: SKY },
              { s: '전체 피해', cast: '아르카디아의 화염', by: LB, mv: HR, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['β: 쉐어', '방어 기술'], ['α: 피함', ''], ['β: 쉐어', '광역 치유'], ['α: 피함', '광역 치유'], ['β: 쉐어', ''], ['α: 피함', ''], ['β: 쉐어', ''], ['α: 피함', '']],
            kp: ['β = 남쪽', '이름 = 거리'] }
        ] },

      { id: 'ar12s7', name: '후반: 아르카디아의 꿈', color: PUR,
        wake: '4분 30초쯤부터 3분 넘게 이어지는 기억 구간 · 홀수 직업 = T1 H1 D1 D3, 짝수 직업 = T2 H2 D2 D4 · 예시 = 십자 먼저 · 쉐어 먼저 · 스왑.',
        cards: [
          { h: '아르카디아의 꿈 → 모방세포: 먼저 나온 네 방향을 기억', en: 'Idyllic Dream · Staging', cast: '아르카디아의 꿈',
            d: [...DR(), ...MD8.map((p, i) => MOO(i, p, i % 2 ? 3 : 2, 0)), ...A8R.map((r, i) => TE(NM(MO, i), r, MD8[i], P(A8[r], 52), 3, 4, PUR))],
            cap: '기억 1 = 먼저 나온 그림자 넷이 십자인지 엑스자인지 · 12시부터 시계 방향 네 명 = 숫자 표시 1 · 3 · 2 · 4, 6시부터 네 명 = 금지 1 · 속박 1 · 금지 2 · 속박 2 · 홀수 표시 넷과 짝수 표시 넷이 한 조',
            start: 0,
            steps: [
              '[아르카디아의 꿈] 아주 큰 전체 피해: 경감을 겹쳐 버팀.',
              '[모방세포] 그림자 넷이 먼저 생김(예시 십자): 십자인지 엑스자인지 기억.',
              '[모방세포] 나머지 넷이 이어서 생김: 저마다 선이 이어진 그림자 앞으로 가서 자기 머리에 표시를 붙임.',
              '[모방세포] 숫자 하나와 금지 · 속박 하나가 짝: 1번 징부터 시계 방향으로 두 명씩, 앞으로 두 칸씩 함께 맡음.'
            ],
            seq: [
              { s: '전체 피해', cast: '아르카디아의 꿈', by: LB, mv: HR, face: 'T1', tint: { c: '#ff6a70', a: 0.2 }, mk: [] },
              { s: '먼저 나온 넷', cast: '모방세포', by: LB, face: 0 },
              { s: '표시 붙이기', cast: '모방세포', by: LB, mv: MP(52), face: 0, mk: ['T1', 'D4', 'H2', 'D2'], mkc: ORA },
              { s: '짝지어 섬', cast: '모방세포', by: LB, mv: PAIR, face: 0 }
            ],
            roles: [['12시: 숫자 1', '경감'], ['6시: 금지 1', '경감'], ['9시: 금지 2', '광역 치유'], ['3시: 숫자 2', '광역 치유'], ['7시 반: 속박 1', '경감'], ['4시 반: 숫자 4', '경감'], ['10시 반: 속박 2', '경감'], ['1시 반: 숫자 3', '경감']],
            sw: { 1: '표시를 붙이는 매크로에 자기 할 일을 함께 적어 두면 뒤에서 헷갈리지 않음.' },
            kp: ['기억 1 = 십자 · 엑스', '숫자 = 쉐어'] },

          { h: '심상 투영(이면) → 분신 셋의 부채꼴 방향을 기억', en: 'Twisted Vision · Replication · Power Gusher', cast: '심상 투영',
            d: [...DR(), ...MD8.map((p, i) => MOO(i, p, 0, 0)), CLN(0, GN, 9, 2, 0), CLN(1, GM, 9, 2, 0), CLN(2, GS, 9, 2, 0), ...FB2(GN, 90, 3, 'warn', 90), ...FB2(GS, 0, 3, 'warn', 90), ZC(GM, 50, 3, 'warn', 4), ...FB2(GN, 0, 4, 'warn', 90), ...FB2(GS, 90, 4, 'warn', 90)],
            cap: '기억 2 = 12시 분신과 6시 분신이 앞뒤인지 양옆인지(둘은 언제나 서로 다름) · 가운데 남쪽 분신 = 반지름 10m 원 · 지금은 보여 주기만 하고 뒤에서 터짐 · 12시 양옆 → 남서 · 남동 안전 / 12시 앞뒤 → 북서 · 북동 안전',
            start: 0,
            steps: [
              '[심상 투영] 무대가 이면 세계로 바뀜: 여기서 보는 기술은 다음에 이 세계로 돌아왔을 때 터짐.',
              '[자가 복제] 분신 셋이 생김: 12시 끝 · 6시 끝 · 가운데 남쪽.',
              '[강력 분출] 12시가 양옆 · 6시가 앞뒤면(예시) 남서와 남동이 안전: 외워 둠.',
              '[강력 분출] 12시가 앞뒤 · 6시가 양옆이면 북서와 북동이 안전: 12시 분신의 방향은 끝까지 기억.'
            ],
            seq: [
              { s: '이면 세계', cast: '심상 투영', by: LB, form: FRR('꿈'), face: 0, mk: [] },
              { s: '분신 셋', cast: '자가 복제', by: LB, face: 0 },
              { s: '12시 양옆', cast: '강력 분출', by: CL, face: 0 },
              { s: '12시 앞뒤라면', cast: '강력 분출', by: CL, face: 0 }
            ],
            roles: RL(), kp: ['기억 2 = 12시의 방향', '남쪽 또는 북쪽'] },

          { h: '심상 투영(현실) → 분신 여덟의 선을 나눠 가짐', en: 'Twisted Vision · Replication (tethers)', cast: '자가 복제',
            d: [...DR(), ...MD8.map((p, i) => MOO(i, p, 0, 0)), ...A8R.map((_, i) => CLN(i, P(i * 45, 44), 7, 1, 0)), ...A8R.map((_, i) => RNG(P(i * 45, 44), i % 2 ? PUR : GRN, 2, 3, 10)), ...[['T1', 0], ['T2', 1], ['D4', 2], ['D1', 3], ['H2', 4], ['H1', 5], ['D2', 6], ['D3', 7]].map(([r, i]) => TE(NM(CL, i), r, P(i * 45, 44), P(i * 45, 24), 3, 0, i % 2 ? PUR : GRN))],
            cap: '기억 3 = 12시 분신이 쉐어(초록 테)인지 큰 원(보라 테)인지 → 이것이 다음 현실에서 쉐어와 산개가 번갈아 오는 순서 · 숫자 표시 = 쉐어의 선, 금지 · 속박 표시 = 큰 원의 선 · 선은 잠시 뒤 굳음',
            start: 0,
            steps: [
              '[자가 복제] 현실 세계로 돌아와 분신 여덟이 생김: 12시와 6시부터 시계 방향으로 둘씩.',
              '[자가 복제] 12시 분신이 쉐어인지 큰 원인지 기억: 나머지는 번갈아 이어짐(예시 쉐어 먼저).',
              '[자가 복제] 맡은 두 칸에서 선을 나눠 가짐: 숫자 표시는 쉐어, 금지 · 속박 표시는 큰 원.'
            ],
            seq: [
              { s: '분신 여덟', cast: '자가 복제', by: LB, form: FRR(''), mv: { T1: P(6, 24), T2: P(39, 26), D4: P(96, 24), D1: P(129, 26), H2: P(186, 24), H1: P(219, 26), D2: P(276, 24), D3: P(309, 26) }, face: 0, mk: [] },
              { s: '12시 확인', cast: '자가 복제', by: LB, face: 0 },
              { s: '선 가로채기', cast: '자가 복제', by: LB, mv: { T1: P(0, 24), T2: P(45, 24), D4: P(90, 24), D1: P(135, 24), H2: P(180, 24), H1: P(225, 24), D2: P(270, 24), D3: P(315, 24) }, face: 0, mk: ['T1', 'D4', 'H2', 'D2'], mkc: GRN }
            ],
            roles: [['숫자 1: 쉐어', ''], ['금지 1: 큰 원', ''], ['금지 2: 큰 원', ''], ['숫자 2: 쉐어', ''], ['속박 1: 큰 원', ''], ['숫자 4: 쉐어', ''], ['속박 2: 큰 원', ''], ['숫자 3: 쉐어', '']],
            kp: ['기억 3 = 12시 분신', '숫자 = 쉐어'] },

          { h: '기억한 부채꼴 → 린드블룸 메테오 = 동서 섬으로', en: 'Power Gusher · Snaking Kick · Lindwurm\'s Meteor', cast: '강력 분출',
            d: [...DR(), CLN(0, GN, 9, 1, 2), CLN(1, GM, 9, 1, 2), CLN(2, GS, 9, 1, 2), ...FB2(GN, 90, 2, 'bad', 90), ...FB2(GS, 0, 2, 'bad', 90), ZC(GM, 50, 2), ZC(ISW, 50, 3, 'buf', 3, { c: SKY, fall: 0, clip: 122 }), ZC(ISE, 50, 3, 'buf', 3, { c: SKY, fall: 0, clip: 122 })],
            cap: '이면으로 바뀌고 10초쯤 뒤 기억 2가 그대로 터짐 → 린드블룸 메테오 = 아주 큰 전체 피해와 함께 동서의 반지름 10m 섬 둘만 남음 · 홀수 직업 = 서쪽 섬, 짝수 직업 = 동쪽 섬',
            start: 0,
            steps: [
              '[심상 투영] 이면 세계로 바뀜: 기억한 안전한 곳으로(예시 홀수 남서 · 짝수 남동).',
              '[강력 분출] 부채꼴 넷과 가운데 원이 한꺼번에 터짐: 남쪽이 안전할 때는 가운데 원에서도 떨어짐.',
              '[린드블룸 메테오] 동서에 섬 모양이 뜸: 홀수 직업은 서쪽, 짝수 직업은 동쪽으로.',
              '[린드블룸 메테오] 섬 밖이 모두 사라짐: 아주 큰 전체 피해라 경감을 가장 많이 씀.'
            ],
            seq: [
              { s: '기억한 자리', cast: '심상 투영', by: LB, form: FRR('꿈'), mv: S(G4(OD, [-61, 51]), G4(EV2, [61, 51])), face: 0, mk: [] },
              { s: '한꺼번에', cast: '강력 분출', by: CL, face: 0 },
              { s: '섬으로', cast: '린드블룸 메테오', by: LB, mv: S(G4(OD, [-66, 0]), G4(EV2, [66, 0])), face: 0 },
              { s: '섬만 남음', cast: '린드블룸 메테오', by: LB, form: FRR('이면'), face: 0, tint: { c: '#ff6a70', a: 0.22 } }
            ],
            roles: [['서쪽 섬', '경감'], ['동쪽 섬', '경감'], ['서쪽 섬', '광역 치유'], ['동쪽 섬', '광역 치유'], ['서쪽 섬', '경감'], ['동쪽 섬', '경감'], ['서쪽 섬', '경감'], ['동쪽 섬', '경감']],
            kp: ['홀수 = 서쪽', '짝수 = 동쪽'] },

          { h: '아르카디아의 신비 = 탑 자리를 바꿀지 그대로인지 기억', en: 'Downfall · Arcadian Arcanum', cast: '아르카디아의 신비',
            d: [...DR({}, '이면'), ...ISL(...TW8(1, 4)), ...TH.map(r => ON(r, T0[r], 30, 3, 'bad', 3, { ok: [r], c: WHT, clip: 122 }))],
            cap: '섬마다 북쪽 = 바람 · 땅, 남쪽 = 어둠 · 화염(좌우는 예시) · 신비 = 한 직업군 넷에게 반지름 6m, 빛에 약해져 바람 · 어둠 탑을 밟을 수 없음 · 기억 4 = 탱커는 근접과, 힐러는 원거리와 자리를 스왑할지 그대로일지',
            start: 0,
            steps: [
              '[운석 추락] 섬마다 탑이 넷 생김: 북쪽에 바람과 땅, 남쪽에 어둠과 화염.',
              '[운석 추락] 정해진 탑 위에 한 명씩: 탱커와 근접은 보스 쪽, 힐러와 원거리는 바깥쪽.',
              '[아르카디아의 신비] 한 직업군 넷(예시 탱커 힐러)에게 원: 맞은 사람은 땅과 화염만 밟을 수 있음.',
              '[아르카디아의 신비] 맞은 사람의 자리가 바람 · 어둠이면 스왑, 땅 · 화염이면 그대로(예시 스왑): 터지는 건 나중이니 기억만.'
            ],
            seq: [
              { s: '탑 여덟', cast: '운석 추락', by: LB, form: FRR('이면'), face: 0, mk: [] },
              { s: '탑 위로', cast: '운석 추락', by: LB, mv: T0, face: 0 },
              { s: '빛에 약해짐', cast: '아르카디아의 신비', by: LB, face: 0, mk: TH, mkc: WHT },
              { s: '스왑 기억', cast: '아르카디아의 신비', by: LB, face: 0, mk: TH, mkc: WHT }
            ],
            roles: [['서쪽 섬 북동', ''], ['동쪽 섬 남서', ''], ['서쪽 섬 남서', '광역 치유'], ['동쪽 섬 북동', '광역 치유'], ['서쪽 섬 남동', ''], ['동쪽 섬 북서', ''], ['서쪽 섬 북서', ''], ['동쪽 섬 남동', '']],
            kp: ['기억 4 = 스왑 · 그대로', '맞음 = 땅 · 화염'] },

          { h: '심상 투영(현실) → 쉐어와 산개가 번갈아 네 번', en: 'Heavy Slam · Mana Burst', cast: '묵직한 내려찍기',
            d: [...DR({}, '이면'), SHR('T1', [-6.5, -47.5], 2), SHR('H2', [34.5, -6.5], 2), ON('T2', [-92, 0], 100, 3, 'bad', 3, { ok: ['T2'], c: PUR }), ON('H1', [0, 92], 100, 3, 'bad', 3, { ok: ['H1'], c: PUR }), SHR('D4', [6.5, -47.5], 4), SHR('D2', [47.5, -6.5], 4), ON('D1', [-92, 0], 100, 5, 'bad', 5, { ok: ['D1'], c: PUR }), ON('D3', [0, 92], 100, 5, 'bad', 5, { ok: ['D3'], c: PUR })],
            cap: '기억 3의 순서대로(예시 쉐어 → 산개 → 쉐어 → 산개, 5초 간격) · 쉐어 = 홀수 표시 넷은 1번 징, 짝수 표시 넷은 2번 징 · 큰 원 = 금지가 먼저, 속박이 나중 · 홀수 표시는 9시 끝, 짝수 표시는 6시 끝 · 남이 맞으면 밀려나 떨어짐',
            start: 0,
            steps: [
              '[심상 투영] 무대가 되돌아옴: 한가운데로 모여 체력을 채우며 순서를 떠올림.',
              '[묵직한 내려찍기] 홀수 표시 넷은 1번 징, 짝수 표시 넷은 2번 징: 숫자 1 · 2에게 온 원을 나눠 맞음.',
              '[마나 폭발] 금지 1은 9시 끝, 금지 2는 6시 끝: 나머지 여섯은 1번과 2번 징 사이.',
              '[묵직한 내려찍기] 다시 넷씩: 이번에는 숫자 3 · 4에게 옴.',
              '[마나 폭발] 속박 1은 9시 끝, 속박 2는 6시 끝: 이것으로 끝.'
            ],
            seq: [
              { s: '가운데 모임', cast: '심상 투영', by: LB, form: FRR(''), mv: S(G4(ODM, [-10, -30]), G4(EVM, [30, 0])), face: 0, mk: [] },
              { s: '쉐어', cast: '묵직한 내려찍기', by: LB, mv: S(G4(ODM, [0, -41]), G4(EVM, [41, 0])), face: 0, mk: ['T1', 'H2'], mkc: GRN },
              { s: '금지 둘', cast: '마나 폭발', by: LB, mv: GO(['T2', 'H1', 'T1', 'D4', 'D1', 'H2', 'D2', 'D3'], [[-92, 0], [0, 92], [12, -30], [26, -37], [24, -22], [38, -28], [37, -13], [50, -20]]), face: 0, mk: ['T2', 'H1'], mkc: PUR },
              { s: '쉐어', cast: '묵직한 내려찍기', by: LB, mv: S(G4(ODM, [0, -41]), G4(EVM, [41, 0])), face: 0, mk: ['D4', 'D2'], mkc: GRN },
              { s: '속박 둘', cast: '마나 폭발', by: LB, mv: GO(['D1', 'D3', 'T1', 'D4', 'T2', 'H2', 'D2', 'H1'], [[-92, 0], [0, 92], [12, -30], [26, -37], [24, -22], [38, -28], [37, -13], [50, -20]]), face: 0, mk: ['D1', 'D3'], mkc: PUR }
            ],
            roles: [['숫자 1', ''], ['금지 1: 9시 끝', ''], ['금지 2: 6시 끝', '광역 치유'], ['숫자 2', '광역 치유'], ['속박 1: 9시 끝', ''], ['숫자 4', ''], ['속박 2: 6시 끝', ''], ['숫자 3', '']],
            sw: { 2: '두 자리에서 모두 20m 밖인 곳이 1번과 2번 징 사이뿐임.' },
            kp: ['금지 → 속박', '9시 · 6시 끝'] },

          { h: '탑 = 바람은 건너편 섬, 어둠은 곧은 줄, 땅은 한 번 더', en: 'Cosmic Kiss · Lindwurm\'s Dark II · Stone III', cast: '착탄',
            d: [...DR(), ...ISL(...TW8(1, 1), ...TW8(2, 2, 'buf', 0), RAY(TWP.W.어둠, TS.D3, 50, 3, 'bad', 3, { ok: ['D3'], c: PUR }), RAY(TWP.E.어둠, TS.D2, 50, 3, 'bad', 3, { ok: ['D2'], c: PUR }), ZC(TWP.W.땅, 20, 3, 'warn'), ZC(TWP.E.땅, 20, 3, 'warn'), ZC(TWP.W.땅, 20, 4), ZC(TWP.E.땅, 20, 4))],
            cap: '이면으로 바뀌고 5초 뒤 탑(반지름 3m, 한 명씩)이 터짐 · 바람 = 탑 가운데에서 23.5m 밀려남 · 어둠 = 밟은 사람 쪽으로 폭 10m 줄 + 죽음의 선고(에스나로 풂) · 화염 = 잠시 움직이면 피해 · 땅 = 5초 뒤 그 자리에 4m가 한 번 더 · 그림은 스왑한 자리',
            start: 0,
            steps: [
              '[심상 투영] 이면 세계로 바뀌자마자 기억대로 탑 위로(예시 스왑): 바람은 탑 가운데보다 건너편 섬 쪽에 섬.',
              '[착탄] 여덟 탑이 함께 터짐: 바람을 밟은 둘은 건너편 섬으로 날아감.',
              '[린드블룸 다라] 어둠을 밟은 둘에게 곧은 줄: 탱커 · 근접은 남쪽, 힐러 · 원거리는 바깥쪽으로 빼고 힐러가 에스나.',
              '[린드블룸 스톤가] 땅 탑 자리에 한 번 더: 남쪽으로 비켜서고 화염을 밟은 둘은 제자리에 멈춤.'
            ],
            seq: [
              { s: '기억한 탑', cast: '심상 투영', by: LB, form: FRR('이면'), mv: TS, face: 0, mk: ['D1', 'D4'], mkc: GRN },
              { s: '터짐 · 밀림', cast: '착탄', by: LB, face: 0, kb: [{ from: TWP.W.바람, d: 117, who: ['D1'], arrow: true }, { from: TWP.E.바람, d: 117, who: ['D4'], arrow: true }], mk: [] },
              { s: '곧은 줄', cast: '린드블룸 다라', by: LB, face: 0, mk: ['D3', 'D2'], mkc: PUR },
              { s: '한 번 더', cast: '린드블룸 스톤가', by: LB, mv: { H1: [-76, 14], T2: [38, 8], D3: [-98, 26], D2: [52, 32] }, face: 0, mk: ['T1', 'H2'], mkc: RED }
            ],
            roles: [['화염: 멈춤', '방어 기술'], ['땅: 비켜섬', '방어 기술'], ['땅: 비켜섬', '에스나'], ['화염: 멈춤', '에스나'], ['바람: 건너편으로', ''], ['어둠: 줄을 남쪽으로', ''], ['어둠: 줄을 바깥으로', ''], ['바람: 건너편으로', '']],
            sw: { 0: '밀리는 방향은 탑 가운데에서 선 자리 쪽 → 화면을 위에서 내려다보며 맞은편 섬 한가운데를 겨눔.' },
            kp: ['바람 = 건너편 겨눔', '땅 = 두 번'] },

          { h: '근거리 · 원거리 부채꼴 → 공간 절단: 삼켜진 분신을 기억', en: 'Lindwurm\'s Thunder II · Temporal Curtain', cast: '린드블룸 선더라',
            d: [...DR({}, '이면'), ...ISL(CN(NF.D3, HD(NF.D3, NF.T1), 30, 2, 'bad', 2, { ok: ['T1'], c: ORA }), CN(NF.D2, HD(NF.D2, NF.T2), 30, 2, 'bad', 2, { ok: ['T2'], c: ORA }), CN(NF.D1, HD(NF.D1, NF.H1), 30, 2, 'bad', 2, { ok: ['H1'], c: ORA }), CN(NF.D4, HD(NF.D4, NF.H2), 30, 2, 'bad', 2, { ok: ['H2'], c: ORA })), CLN(0, GN, 9, 3, 4), CLN(1, GM, 9, 3, 0), CLN(2, GS, 9, 3, 0), ...ISL(...FB2(GN, 90, 3, 'warn', 90), ...FB2(GS, 0, 3, 'warn', 90)), UN(BH, 0, [70, -34], 8, '#201830', '구멍', 3, 4), AW([8, -62], [58, -38], 4), AW([-10, 56], [-46, 14], 4)],
            cap: '어둠을 밟은 사람 = 근거리(가장 가까운 사람에게 30도) · 바람을 밟은 사람 = 원거리(가장 먼 사람에게 30도) · 공간 절단 = 분신 셋이 다시 나오고 12시나 6시 가운데 하나를 구멍이 삼킴 → 기억 5 = 남은 부채꼴 분신이 간 섬과 방향, 기억 6 = 삼켜진 분신의 방향',
            start: 0,
            steps: [
              '[린드블룸 선더라] 바람 둘은 보스 쪽 끝, 어둠 둘은 안쪽 징 뒤: 표시 없는 탱커 · 근접은 그 바로 뒤, 힐러 · 원거리는 섬의 6시.',
              '[린드블룸 선더라] 가까운 사람과 먼 사람에게 부채꼴: 먼 부채꼴은 맞은편 섬의 6시로 엇갈려 감.',
              '[공간 절단] 분신 셋이 다시 생김: 12시와 6시의 방향을 또 확인(예시 12시 양옆 · 6시 앞뒤).',
              '[공간 절단] 구멍이 12시 분신을 삼키고(예시) 남은 둘은 섬으로 감: 부채꼴 분신이 간 섬(예시 서쪽)을 기억.'
            ],
            seq: [
              { s: '한 줄로', cast: '린드블룸 선더라', by: LB, form: FRR('이면'), mv: NF, face: 0, mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '부채꼴 넷', cast: '린드블룸 선더라', by: LB, face: 0, mk: [] },
              { s: '분신 셋', cast: '공간 절단', by: LB, face: 0 },
              { s: '섬으로 이동', cast: '공간 절단', by: LB, bm: { [CL]: [66, -34], [NM(CL, 1)]: [84, 18], [NM(CL, 2)]: [-84, 18] }, face: 0 }
            ],
            roles: [['근거리 받기', '방어 기술'], ['근거리 받기', '방어 기술'], ['섬 6시: 원거리 받기', '광역 치유'], ['섬 6시: 원거리 받기', '광역 치유'], ['원거리: 보스 쪽 끝', ''], ['근거리: 징 뒤', ''], ['근거리: 징 뒤', ''], ['원거리: 보스 쪽 끝', '']],
            sw: { 0: '섬의 6시로 덜 가면 먼 부채꼴이 탱커나 근접에게 감 → 끝까지 내려감.' },
            kp: ['기억 5 = 섬 · 방향', '기억 6 = 삼켜진 방향'] },

          { h: '재현 = 먼저 나온 네 자리에서 쉐어 → 기억한 섬', en: 'Reenactment · Power Gusher', cast: '재현',
            d: [...DR({}, '이면'), ...MD8.map((p, i) => MOO(i, p, 0, 3)), ZC(MD8[0], 25, 2, 'buf', 2, { c: GRN }), ZC(MD8[2], 25, 2, 'buf', 2, { c: GRN }), ZC(MD8[4], 100, 2), ZC(MD8[6], 100, 2), CLN(0, ISW, 9, 3, 0), CLN(1, ISE, 9, 3, 0), ...ISL(...FB2(ISW, 0, 4, 'bad', 90), ZC(ISE, 50, 4))],
            cap: '현실로 돌아오면 기억 1의 순서대로 네 그림자가 기술을 다시 함 · 십자 먼저 = 홀수 직업 A 징 · 짝수 직업 B 징 / 엑스 먼저 = 홀수 직업 1시 반 · 짝수 직업 4시 반 → 이면으로 바뀌고 5초 뒤 기억 5',
            start: 0,
            steps: [
              '[재현] 현실 세계: 먼저 나온 네 그림자(예시 십자)가 시작하니 홀수 직업은 A 징, 짝수 직업은 B 징 그림자 뒤로.',
              '[재현] 두 자리에서 넷씩 쉐어를 맞음: C · D 징 쪽의 큰 원은 여기까지 닿지 않음.',
              '[심상 투영] 이면으로 바뀌기 전에 부채꼴 분신이 갔던 섬 쪽으로: 원이 갔던 섬(예시 동쪽)은 통째로 터짐.',
              '[강력 분출] 예시는 앞뒤 부채꼴이라 분신의 안쪽 옆에 모임: 양옆이면 분신의 앞뒤로.'
            ],
            seq: [
              { s: 'A · B 징', cast: '재현', by: LB, form: FRR(''), mv: S(G4(OD, [5, -84], 0.8), G4(EV2, [84, -5], 0.8)), face: 0, mk: [] },
              { s: '첫 쉐어', cast: '재현', by: MO, face: 0, mk: OD, mkc: GRN },
              { s: '섬으로', cast: '심상 투영', by: LB, form: FRR('이면'), mv: W8S, face: 0, mk: [] },
              { s: '기억한 방향', cast: '강력 분출', by: CL, face: 0 }
            ],
            roles: [['A 징', ''], ['B 징', ''], ['A 징', '광역 치유'], ['B 징', '광역 치유'], ['A 징', ''], ['B 징', ''], ['A 징', ''], ['B 징', '']],
            sw: { 2: '무대가 사라지기 전에 건너가야 하므로 쉐어를 맞자마자 달림.' },
            kp: ['기억 1 → 쉐어 자리', '기억 5 → 섬'] },

          { h: '재현 → 1번 징 위 마지막 부채꼴 → 아르카디아의 꿈', en: 'Reenactment · Power Gusher · Idyllic Dream', cast: '재현',
            d: [...DR({}, '이면'), ...[1, 3, 5, 7].map((q, i) => MOO(i, MD8[q], 1, 3)), ZC(MD8[1], 25, 2, 'buf', 2, { c: GRN }), ZC(MD8[3], 25, 2, 'buf', 2, { c: GRN }), ZC(MD8[5], 100, 2), ZC(MD8[7], 100, 2), UN(BH, 0, [0, -72], 8, '#201830', '구멍', 2, 3), CLN(0, [0, -41], 9, 2, 0), ...FB2([0, -41], 90, 3, 'warn', 90), ...FB2([0, -41], 90, 4, 'bad', 90)],
            cap: '남은 네 그림자 → 삼켜졌던 분신이 1번 징 위로 나와 기억 6의 방향으로 부채꼴 · 섬에서 안쪽으로 피했다면 이번에도 보스 쪽, 섬에서 앞뒤로 피했다면 1번 징의 양옆 → 아주 큰 전체 피해로 끝',
            start: 0,
            steps: [
              '[재현] 현실로 돌아와 나머지 네 그림자(예시 엑스자): 홀수 직업은 1시 반, 짝수 직업은 4시 반 그림자 뒤로.',
              '[재현] 넷씩 쉐어를 맞음: 1번 징 위 구멍에서 삼켜졌던 분신이 나옴.',
              '[강력 분출] 양옆 부채꼴이면(예시) 보스 쪽으로: 앞뒤 부채꼴이면 1번 징의 양옆.',
              '[강력 분출] 마지막 부채꼴이 터짐: 보스 쪽에서 무사.',
              '[아르카디아의 꿈] 아주 큰 전체 피해: 남은 경감을 모두 씀.'
            ],
            seq: [
              { s: '1시 반 · 4시 반', cast: '재현', by: LB, form: FRR(''), mv: S(G4(OD, [62, -60], 0.8), G4(EV2, [62, 60], 0.8)), face: 0, mk: [] },
              { s: '둘째 쉐어', cast: '재현', by: MO, face: 0, mk: [...OD, ...EV2], mkc: GRN },
              { s: '보스 쪽', cast: '강력 분출', by: CL, mv: SC([0, 36], 1), face: 0, mk: [] },
              { s: '마지막 부채꼴', cast: '강력 분출', by: CL, face: 0 },
              { s: '전체 피해', cast: '아르카디아의 꿈', by: LB, mv: HR, face: 'T1', tint: { c: '#ff6a70', a: 0.2 } }
            ],
            roles: [['1시 반', '경감'], ['4시 반', '경감'], ['1시 반', '광역 치유'], ['4시 반', '광역 치유'], ['1시 반', '경감'], ['4시 반', '경감'], ['1시 반', '경감'], ['4시 반', '경감']],
            kp: ['섬과 같은 쪽으로', '끝 = 큰 전체 피해'] }
        ] },

      { id: 'ar12s8', name: '후반: 아르카디아의 지옥', color: RED,
        wake: '8분 1초에 마지막 연속 후려차기 · 마나 연격(처음과 같음) → 8분 21초부터 전멸기까지.',
        cards: [
          { h: '아르카디아의 지옥 = 분신 넷 · 여덟의 전체 피해 → 전멸', en: 'Arcadian Hell', cast: '아르카디아의 지옥',
            d: [...DR(), ...[0, 1, 2, 3].map(i => CLN(i, P(45 + i * 90, 62), 9, 1, 0)), ...[4, 5, 6, 7].map(i => CLN(i, P((i - 4) * 90, 62), 9, 3, 0))],
            cap: '8분 35초 = 보스와 분신 넷, 8분 51초 = 보스와 분신 여덟의 전체 피해가 겹침 · 분신이 나오고 갈라지는 시간이 길므로 시전 이름을 보고 경감 · 9분 14초 = 전멸 · 분신 자리는 예시',
            start: 0,
            steps: [
              '[자가 복제] 분신 넷이 생김: 미리 경감을 쓰지 말고 시전 이름을 기다림.',
              '[아르카디아의 지옥] 보스와 분신 넷이 함께 터뜨림: 파티 경감과 보호막.',
              '[아르카디아의 지옥] 분신이 여덟로 늘어 다시 터뜨림: 가장 아프므로 남은 경감을 모두.',
              '[아르카디아의 지옥] 시전 10초의 전멸기: 9분 14초 전에 쓰러뜨리면 성공.'
            ],
            seq: [
              { s: '분신 넷', cast: '자가 복제', by: LB, mv: HR, face: 'T1', mk: [] },
              { s: '첫 번째', cast: '아르카디아의 지옥', by: LB, face: 'T1', hits: { n: 5 }, tint: FLASH },
              { s: '두 번째', cast: '아르카디아의 지옥', by: LB, face: 'T1', hits: { n: 9 }, tint: { c: '#ff6a70', a: 0.22 } },
              { s: '전멸', cast: '아르카디아의 지옥', by: LB, face: 'T1', tint: { c: '#ff3030', a: 0.26 } }
            ],
            roles: [['무적 · 방어 기술', '경감'], ['', '경감'], ['광역 치유', '보호막'], ['광역 치유', '보호막'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['시전 이름 보고 경감', '9분 14초'] }
        ] }
    ])),
    GL: [
      ['세포 부착', '디버프로 자리가 정해지는 기술 · 기폭세포(산개) · 중폭(쉐어) · 지향(정해진 쪽 부채꼴)'],
      ['치사세포', '보라 디버프 · 부채꼴에 맞아야 풀리고 반지름 6m로 터짐'],
      ['연환세포', '같은 번호나 정해진 짝과 선이 이어짐 → 멀어지면 끊어지며 저마다 반지름 4m 폭발'],
      ['똬리 · 옥죄기', '보스가 감싸고 돎 → 마지막에 안쪽 13m 즉사'],
      ['모방세포(그림자)', '저마다의 그림자가 그 사람이 한 기술을 저장 → 재현 때 나온 순서대로 다시 함'],
      ['현실 · 이면', '심상 투영으로 오가는 두 세계 · 본 기술은 그 세계로 돌아왔을 때 터짐'],
      ['스왑 · 그대로', '신비에 맞은 사람이 땅 · 화염 탑을 밟도록 자리를 바꾸는지 여부'],
      ['무적기', '빛의 심판이나 불사 같은 탱커의 가장 큰 방어 기술']
    ],
    EV: [
      ['ar12s0', 15, '아르카디아의 배후자', 'aoe', null, 0, 2],
      ['ar12s0', 41, '죽음의 재앙(보라)', 'tb', 'T1', 1, 2],
      ['ar12s0', 88, '탐욕스러운 손길 · 산개 · 쉐어', 'stack', null, 2, 6],
      ['ar12s0', 97, '대폭발 · 내장 파열', 'tb', 'T1', 3, 3],
      ['ar12s0', 108, '아르카디아의 배후자', 'aoe', null, 3, 4],
      ['ar12s1', 129, '세포 낙하 ×4', 'big', null, 0, 2],
      ['ar12s1', 150, '선 1번 끊기', 'big', null, 1, 3],
      ['ar12s1', 159, '선 3번 · 탑', 'big', null, 2, 1],
      ['ar12s1', 177, '옥죄기', 'big', null, 2, 5],
      ['ar12s1', 188, '유혈의 허물', 'aoe', null, 2, 6],
      ['ar12s2', 216, '장내를 흔드는 갈채', 'big', null, 0, 4],
      ['ar12s2', 219, '세포 폭발(9m)', 'big', null, 0, 5],
      ['ar12s2', 229, '분열된 재앙', 'tb', 'T1', 2, 2],
      ['ar12s2', 231, '재앙 투하(산개)', 'big', null, 2, 3],
      ['ar12s2', 241, '아르카디아의 배후자', 'aoe', null, 2, 4],
      ['ar12s2', 268, '탐욕스러운 손길 · 산개', 'big', null, 3, 6],
      ['ar12s2', 277, '선 끊기', 'big', null, 4, 3],
      ['ar12s2', 281, '대폭발', 'big', null, 4, 5],
      ['ar12s2', 290, '유혈의 허물', 'aoe', null, null, 0],
      ['ar12s2', 316, '죽음의 재앙(둘째)', 'tb', 'T1', null, 0],
      ['ar12s3', 340, '살육의 허물 1', 'aoe', null, 0, 1],
      ['ar12s3', 351, '산개 · 쉐어', 'stack', null, 0, 3],
      ['ar12s3', 369, '살육의 허물 2', 'aoe', null, 0, 1],
      ['ar12s3', 398, '살육의 허물 3', 'aoe', null, 0, 1],
      ['ar12s3', 438, '과잉치료, 과잉치사', 'big', null, 3, 2],
      ['ar12s4', 16, '아르카디아의 화염', 'aoe', null, 0, 2],
      ['ar12s4', 40, '정상급 내려찍기 · 만능 마법', 'stack', null, 1, 3],
      ['ar12s4', 45, '뱀발 후려차기', 'big', null, 1, 5],
      ['ar12s4', 62, '어둠 · 불(둘째)', 'stack', null, 2, 3],
      ['ar12s4', 70, '연속 후려차기 1', 'tb', 'T1', 3, 2],
      ['ar12s4', 77, '마나 연격 1', 'tb', 'T1', 3, 5],
      ['ar12s5', 128, '불꽃 하강', 'tb', 'T1', 1, 2],
      ['ar12s5', 135, '묵직한 내려찍기(쉐어)', 'stack', null, 1, 4],
      ['ar12s5', 141, '뱀발 후려차기', 'big', null, 1, 6],
      ['ar12s5', 160, '지하의 분노 · 재현 1~4', 'stack', null, 2, 2],
      ['ar12s6', 201, '마력 발산', 'stack', null, 0, 4],
      ['ar12s6', 218, '마나 구체 각성 1', 'big', null, 1, 2],
      ['ar12s6', 224, '마나 구체 각성 2', 'big', null, 1, 4],
      ['ar12s6', 230, '지하세계', 'stack', null, 2, 1],
      ['ar12s6', 237, '아르카디아의 화염', 'aoe', null, 2, 3],
      ['ar12s6', 246, '연속 후려차기 2', 'tb', 'T2', null, 0],
      ['ar12s6', 253, '마나 연격 2', 'tb', 'T2', null, 0],
      ['ar12s7', 270, '아르카디아의 꿈', 'aoe', null, 0, 1],
      ['ar12s7', 340, '강력 분출', 'big', null, 3, 2],
      ['ar12s7', 344, '린드블룸 메테오', 'aoe', null, 3, 4],
      ['ar12s7', 357, '아르카디아의 신비', 'big', null, 4, 3],
      ['ar12s7', 371, '쉐어 · 산개 교대 ×4', 'stack', null, 5, 2],
      ['ar12s7', 399, '착탄(탑)', 'big', null, 6, 2],
      ['ar12s7', 410, '린드블룸 선더라', 'big', null, 7, 2],
      ['ar12s7', 437, '재현 1(쉐어)', 'stack', null, 8, 2],
      ['ar12s7', 451, '강력 분출(섬)', 'big', null, 8, 4],
      ['ar12s7', 462, '재현 2(쉐어)', 'stack', null, 9, 2],
      ['ar12s7', 466, '강력 분출(1번 징)', 'big', null, 9, 4],
      ['ar12s7', 472, '아르카디아의 꿈', 'aoe', null, 9, 5],
      ['ar12s8', 481, '연속 후려차기 3', 'tb', 'T1', null, 0],
      ['ar12s8', 488, '마나 연격 3', 'tb', 'T1', null, 0],
      ['ar12s8', 515, '아르카디아의 지옥 1', 'aoe', null, 0, 2],
      ['ar12s8', 531, '아르카디아의 지옥 2', 'aoe', null, 0, 3],
      ['ar12s8', 554, '전멸기', 'big', null, 0, 4]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '헤비급(영웅) 4 새로 씀(황금 레이드 · 전반과 후반을 한 공략에). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1075 아르카디아 선수권: 헤비급(영웅) 4 · 린드블룸(BNpcName 14378) · 인간형 분열체 · 마나 구체 · 아르카디아의 배후자(B4D7) · 죽음의 재앙(B495~B498 6m) · 세포 부착: 초기 · 중기 · 후기 · 말기 · 탐욕스러운 손길(B49A~B49D 35m 120도) · 대폭발(12m) · 내장 파열(6m) · 잔혹한 똬리 · 뱀껍질 균열 · 옥죄기(13m) · 유혈의 허물 · 야성적인 분열 · 화려한 등장 · 장내를 흔드는 갈채 · 세포 폭발(4m · 6m · 9m) · 분열된 재앙(폭 10m) · 재앙 투하(5m) · 살육의 허물 · 재앙의 숨결(30 × 20m) · 맹수의 주먹 · 과잉치료, 과잉치사.'
      + ' 후반: 자가 복제(B4D8) · 날개 돋친 재앙(B4DC 30도) · 정상급 내려찍기(B4DE 5m) · 만능 마법(B4E0 5m) · 뱀발 후려차기(B527 180도 · BE95 10m) · 연속 후려차기(B520~B525 180도) · 마나 연격(B526 10m) · 모방세포(B4E1) · 불꽃 하강(B4E4 5m) · 화염 파도(B4E5 10도) · 마나 폭발(B4E7 20m) · 묵직한 내려찍기(B4E8 5m) · 방향성 충격파(B4EB 50도 · B922 45도) · 재현(B4EC) · 지하의 분노(B530 6m) · 변이세포(B505) · 마나 구체(B4FB) · 마력 발산(B4FE 5m) · 마나 구체 각성(B500) · 린드블룸 워터가(B501 8m) · 에어로가(B502 5m 밖) · 세로 선더라(B503) · 가로 파이라(B504 120도) · 지하세계(B52D 6m) · 아르카디아의 꿈(B509) · 심상 투영(BBE2) · 강력 분출(B516 90도) · 린드블룸 메테오(B4F2) · 운석 추락(B4F3) · 아르카디아의 신비(B9D9 6m) · 착탄(B4F4 3m) · 다라(B4F6 폭 10m) · 스톤가(B4F7 4m) · 선더라(B4FA 30도) · 공간 절단(B51C) · 아르카디아의 지옥(B533~B537).'
      + ' 자료: 한국 공략 시트(시각 · 징 · 모든 자리 그림 · 처리 순서) · 공개 타임라인(cactbot r12s) · 공개 모듈(BossmodReborn M12S 전반 · 후반: 크기 · 무너지는 칸 · 섬과 구멍의 자리 · 바람 탑 23.5m). 시트는 「연속 뒤돌려차기」로 적었지만 게임 데이터 이름은 「연속 후려차기」라 그 이름으로 씀. 시각은 전반 · 후반 저마다 시작한 때부터 셈.'
      + ' 확인 못 함: 똬리 안쪽 탑의 정확한 자리(공개 모듈의 7.25m를 따름, 시트 그림은 더 바깥) · 후기에서 세포가 떨어지는 거리(시트 그림과 무너지는 칸 좌표로 헤아려 동서 30m · 남북 20m) · 후기의 십자와 엑스가 나올 때 작은 원의 정확한 자리 · 맹수의 주먹 넉백의 판정점(시트의 손 자리) · 자가 복제에서 분신이 갈라져 어느 대각선으로 가는지의 규칙 · 마나 구체가 나오는 자리의 모든 경우 · 바람 탑 뒤 떨어지는 자리의 여유 · 공간 절단의 구멍과 분신의 정확한 자리 · 지옥 때 분신의 자리 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 이름표: 「머리」 「손」 「살점」 「구슬」 「블랙홀」은 게임 데이터에 따로 이름이 없어 한국 시트에서 부르는 말로 적음.'
      + ' 그림에서 줄인 것: 둘째 죽음의 재앙 · 둘째와 셋째 연속 후려차기(처음과 같음) · 살육의 허물의 거울상 무늬.'
      + ' 엔진 바람: 카드 중간에 무대 모양 바꾸기(섬 둘) · 한 장면 안에서 짧게 이어지는 판정 나누기 · 머리 위 표시(숫자 · 금지 · 속박) 그림.'
  });
})();
