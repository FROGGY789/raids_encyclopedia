/* notes-dt-m4.js — 아르카디아 선수권: 라이트헤비급 4 + 라이트헤비급(영웅) 4 (위키드 선더)
 * 열쇠 arl4 · arls4 · 페이즈 ar4n0~ar4n3 · ar4s0~ar4s6 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 991 · 992 · BNpcName 13057 · 13058 위키드 선더 · 13059 총포 전지 · 13060 전기 지뢰 · 13061 뱀의 검 · 13562 위키드 선더의 환영
 *       · Action 92A7~92C9 · 9B4F · 9B55~9B57 · 9BAC · 9BBE · 9BBF · 95C5~9632 · 98CC~98D3 · 9959 · 995A · 995B · 9AB9 · 9ABA 한글 이름 · 범위 · Status 3999~4008)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r4n · r4s) · 공개 모듈(BossmodReborn M04N · M04S 크기 · 중심) · 한국 공략 시트(시각 · 자리 그림) · 일본 공략 글(그림 · 처리)
 * 지형: 전반 = 한 변 40m 네모(10m 칸 네 줄) · 후반 = 40m × 30m(세 줄) · 벽이 없음 → 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 · 무너진 바닥 = LEFT · DUO(전장이 장면 중간에 바뀜) */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const WT = '위키드 선더', WTC = '#6a5ad0', RP = '위키드 선더의 환영', RPC = '#8a9ae0', GB = '총포 전지', GBC = '#4a5566', MN = '전기 지뢰', MNC = '#8a6ad0', SN = '뱀의 검', SNC = '#a04050';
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
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 4 };
  // 무너지기 바로 앞: 대포 집중 연사가 휩쓰는 세 줄
  const FALL = (cx, w, sq) => BQ([cx, -100], [cx, 100], w, sq, 'shade', sq, { c: '#ff9a50', fall: 0 });
  // 무너진 뒤 남는 바닥: LEFT(남는 줄 가운데 x, 너비, 장면) = 그 장면에 나머지가 떨어져 나감(장면이 없으면 처음부터 그 줄만)
  const LEFT = (cx, w, sq) => Object.assign({ arena: 'poly', pts: [[cx - w / 2, -100], [cx + w / 2, -100], [cx + w / 2, 100], [cx - w / 2, 100]], rail: false, lay: 'rect:100x100' }, sq ? { sq, dl: 0.35 } : {});
  // 두 번째 바닥: 가운데 20m 가 무너져 동서 두 줄(너비 10m)로 갈림
  const DUO = sq => [Object.assign({ arena: 'none', w: 100, h: 75, lay: 'rect:100x75' }, sq ? { sq, dl: 0.35 } : {}), ...[-75, 75].map(x => ({ plat: 'box', xy: [x, 0], w: 50, d: 150, h: 0.4 }))];
  // 징: A~D = 북동남서 10m(칸이 만나는 자리) · 1~4 = 네 모서리 칸 가운데
  const MKS = [{ m: 'A', xy: [0, -50] }, { m: 'B', xy: [50, 0] }, { m: 'C', xy: [0, 50] }, { m: 'D', xy: [-50, 0] }, { m: '1', xy: [75, -75] }, { m: '2', xy: [75, 75] }, { m: '3', xy: [-75, 75] }, { m: '4', xy: [-75, -75] }];
  const D0 = (o = {}) => [SQ, Object.assign({ b: WT, xy: C0, r: 11, c: WTC }, o), ...MKS];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [0, -28], T2: [20, -26], D1: [-26, 14], D2: [26, 14], H1: [-34, 38], H2: [34, 38], D3: [-12, 46], D4: [12, 46] };
  const HW = GO(R8, [[-17, -20], [-20, 4], [-46, -8], [-46, 22], [-28, -34], [-31, 16], [-62, -24], [-62, 6]]), HE = MAP(HW, v => [-v[0], v[1]]), HS = MAP(HW, v => [v[1], -v[0]]), HN = MAP(HW, v => [-v[1], v[0]]);
  const QD = (sx, sy) => GO(R8, [[13, 13], [30, 12], [44, 28], [28, 44], [12, 30], [28, 28], [47, 13], [13, 47]].map(p => [p[0] * sx, p[1] * sy]));
  const CL8 = [[0, -14], [-14, -8], [14, -8], [-14, 7], [0, 0], [14, 7], [-7, 20], [7, 20]], CLU = c => GO(R8, CL8.map(p => [r1(c[0] + p[0]), r1(c[1] + p[1])]));
  // 남은 한 줄(너비 10m) 안에서 두 줄로 섬 · s = 1 남쪽으로 · -1 북쪽으로
  const COL = (cx, z0, s = 1, st = 15) => GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [0, 1, 2, 3, 4, 5, 6, 7].map(i => [cx + (i % 2 ? 9 : -9), z0 + s * st * Math.floor(i / 2)]));
  const CLK = (d, e = d) => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d), D4: P(45, e), D2: P(135, e), D1: P(225, e), D3: P(315, e) });
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  const TW = (p, r, sq, gq, c = ORA) => [...(gq > sq ? [ZC(p, r, sq, 'buf', gq, { c })] : []), ZC(p, r, gq, 'buf', gq, { c })];
  // 측면 번갯불: 쏘는 쪽 180도
  const SIDE = (p, dir, sq, k = 'bad', o) => CN(p, dir, 180, sq, k, sq, o);
  // 분신이 태우는 절반: 분신 자리에서 쏘는 쪽으로 바닥 끝까지
  const HALF = (p, dir, sq, k = 'bad', o) => BQ(p, P(dir, 200, p), 400, sq, k, sq, o);
  // 위키드 대포: 줄 한가운데에서 북 · 남 절반(40m × 10m)
  const CNN = (cx, s, sq, k = 'bad') => BQ([cx, 0], [cx, 112 * s], 50, sq, k);
  // 마녀의 비행 선(너비 5m) → 남는 보라 선 → 폭발(너비 16m) · v = 세로 줄 / 가로 줄
  const LN = (v, x, w, sq, k, gq, o) => v ? BQ([x, -112], [x, 112], w, sq, k, gq, o) : BQ([-112, x], [112, x], w, sq, k, gq, o);
  const FIVE = [-80, -40, 0, 40, 80], RESC = { c: '#a060ff', fall: 0 };
  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Light-heavyweight M4 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M4_(Savage)', '기술 설명 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · AAC Light-heavyweight M4', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M4', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r4s' : 'r4n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r4s' : 'r4n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M04SWickedThunder' : 'M04NWickedThunder'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 중심 · 순서'],
    ...(savage ? [['한국 공략 시트 · 라이트헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 7715 글)', 'https://www.inven.co.kr/board/ff14/4338/7715', '한국 파티 자리 그림 · 처리 순서 · 시각'], ['Game8 · ライトヘビー級零式4層(前半)', 'https://game8.jp/ff14/630871', '자리 · 처리 순서'], ['Game8 · ライトヘビー級零式4層(後半)', 'https://game8.jp/ff14/631340', '자리 · 처리 순서']] : [])
  ];

  /* =========================== 일반 =========================== */
  const CLN = [[0, -75], [75, 0], [0, 75], [-75, 0]], CLF = [180, 270, 0, 90], ALLF = Object.fromEntries(CLF.map((f, i) => [NM(RP, i), f]));
  const HUNT = (n, d, sq, k = 'bad', a0 = 0) => Array.from({ length: n }, (_, i) => ZC(P(a0 + 360 / n * i, d), 30, sq, k, sq, { clip: 1, dl: k === 'bad' ? r1(i * 0.07) : 0 }));
  const GAP = { T1: [-20, -42], T2: [20, -42], D1: [-20, -8], D2: [20, -8], H1: [-60, -8], H2: [60, -8], D3: [-60, 34], D4: [60, 34] };
  const GRID = { T1: [-20, -20], T2: [20, -20], D1: [-20, 20], D2: [20, 20], H1: [-60, 20], H2: [60, 20], D3: [-60, 60], D4: [60, 60] };
  const STORM = GO(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-96, -94], [-54, -67], [-96, -40], [-54, -13], [-96, 14], [-54, 41], [-96, 68], [-54, 95]]);

  H.add({
    key: 'arl4', raid: '아르카디아 선수권: 라이트헤비급 4', en: ['aac light-heavyweight m4', 'm4n', 'r4n'], names: ['아르카디아 선수권: 라이트헤비급 4', '라이트헤비급 4층'], lv: 100,
    BC: { [WT]: WTC, [RP]: RPC },
    ov: { title: '한눈에 보는 라이트헤비급 4', one: '위키드 선더. 번개가 모이는 쪽과 대포의 표식 순서를 읽는 레이드',
      lines: ['**측면 번갯불** = 번개 조각이 도는 쪽의 반대로', '**대포 집중 연사** = 대포가 겨누지 않은 한 줄로', '**위키드 대포** = 표식 순서를 외워 앞뒤로', '**마녀의 비행** = 먼저 터진 선 자리로'],
      wipe: '무너진 바닥 · 가장자리로 떨어짐 · 번개 폭풍 겹침 · 거포에 회복이 밀림',
      text: '한 변 40m 네모 바닥(10m 칸이 네 줄) · 벽이 없어 밖으로 떨어지면 전투불능. 측면 번갯불 · 분신 → 대포로 세 줄이 무너지고 남은 한 줄에서 3연속 · 4연속 대포 → 바닥 복구 · 날개 → 마녀의 비행 → 분신 넷 → 5연속 대포 → 십자 마녀의 비행 → 되풀이 · 체력 20% 아래면 남은 한 줄에서 위키드 거포.',
      flow: [['번개', '측면 번갯불 · 분신', '번개 도는 쪽 반대', WTC], ['대포', '연사 · 3 · 4 · 5연속', '표식 순서 외우기', ORA], ['날개', '마녀의 비행 · 폭발', '터진 선 자리로', PUR], ['마지막', '위키드 거포', '모두 나눠 맞기', RED]] },
    PH: LINK(FIX([
      { id: 'ar4n0', name: '준비 · 기본', color: WTC,
        wake: '한 변 40m 네모 바닥 · 둘레에 벽이 없어 떨어지면 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 제우스의 분노 = 전체 피해', en: 'Waymarks · Wrath of Zeus', cast: '제우스의 분노',
            d: [...D0()],
            cap: '한 변 40m 네모 바닥 = 10m 칸이 네 줄씩 · 벽이 없음 · 추천 징(예시): A~D = 칸이 만나는 북동남서 10m · 1~4 = 북동부터 시계 방향 모서리 칸 · 제우스의 분노 = 피할 수 없는 전체 피해',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 10m · 1~4 = 북동부터 시계 방향 모서리 칸(예시): 모두 보스 둘레로 모임.',
              '[제우스의 분노] 피할 수 없는 전체 피해: 경감을 켜고 맞은 뒤 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(WT), face: 'T1' },
              { s: '전체 피해', cast: '제우스의 분노', by: WT, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['벽이 없음'] },

          { h: '측면 번갯불 = 번개 조각이 도는 쪽 반대로', en: 'Sidewise Spark', cast: '측면 번갯불',
            d: [...D0(), SIDE(C0, 90, 1, 'warn'), SIDE(C0, 90, 2)],
            cap: '측면 번갯불 = 검은 조각과 번개가 모인 쪽 절반(180도)을 모두 태움 → 반대쪽 절반으로 · 방향은 예시',
            start: 0,
            steps: [
              '[측면 번갯불] 보스의 오른손에 검은 조각과 번개가 모임(예시): 반대쪽인 서쪽으로 감.',
              '[측면 번갯불] 동쪽 절반이 터짐: 서쪽에서 무사.'
            ],
            seq: [
              { s: '번개 모으기', cast: '측면 번갯불', by: WT, form: { [WT]: '번개오른' }, mv: HW, face: 0, mk: [] },
              { s: '동쪽 절반', cast: '측면 번갯불', by: WT, face: 0 }
            ],
            roles: RL(), sw: { 0: '빛보다 빙글빙글 도는 검은 조각을 보는 편이 뚜렷함.' },
            kp: ['조각이 도는 쪽 반대'] },

          { h: '검은 안식일 + 분신의 측면 번갯불: 하나씩 두 번', en: "Shadows' Sabbath + Sidewise Spark", cast: '검은 안식일',
            d: [...D0(), { b: RP, xy: CLN[1], r: 10, c: RPC, sq: 1, gq: 2, out: 'fade', nl: 0, look: C0 }, { b: NM(RP, 1), xy: CLN[3], r: 10, c: RPC, sq: 3, nl: 0, look: C0 }, HALF(CLN[1], 0, 1, 'warn'), HALF(CLN[1], 0, 2), HALF(CLN[3], 180, 3, 'warn'), HALF(CLN[3], 180, 4)],
            cap: '검은 안식일 = 하늘에서 고리가 떨어진 자리에 분신이 나타나 측면 번갯불을 쏨 → 분신은 옆 벽에서 가운데를 보므로 북쪽 절반 또는 남쪽 절반을 태움 → 하나가 끝나면 맞은편에 하나 더 · 방향은 예시',
            start: 0,
            steps: [
              '[검은 안식일] 동쪽에 분신이 나타나 북쪽 손에 번개를 모음(예시): 남쪽으로 감.',
              '[측면 번갯불] 북쪽 절반이 터짐: 남쪽에서 무사.',
              '[검은 안식일] 이번에는 서쪽에 분신이 나타나 남쪽 손에 번개를 모음(예시): 북쪽으로 건너감.',
              '[측면 번갯불] 남쪽 절반이 터짐: 북쪽에서 무사.'
            ],
            seq: [
              { s: '첫 분신', cast: '검은 안식일', by: WT, form: { [WT]: '', [RP]: '번개오른' }, mv: HS, face: 'T1', uface: { [RP]: 270 }, mk: [] },
              { s: '북쪽 절반', cast: '측면 번갯불', by: RP, face: 'T1', uface: { [RP]: 270 } },
              { s: '둘째 분신', cast: '검은 안식일', by: WT, form: { [NM(RP, 1)]: '번개오른' }, mv: HN, face: 'T1', uface: { [NM(RP, 1)]: 90 } },
              { s: '남쪽 절반', cast: '측면 번갯불', by: NM(RP, 1), face: 'T1', uface: { [NM(RP, 1)]: 90 } }
            ],
            roles: RL(), sw: { 0: '분신의 꼬리가 안전한 쪽을 가리킴.' },
            kp: ['분신도 번개 반대쪽'] },

          { h: '위키드 졸트 = 탱커 한 명에게 직선', en: 'Wicked Jolt', cast: '위키드 졸트',
            d: [...D0(), BQ(C0, [0, -112], 25, 1, 'warn'), BQ(C0, [0, -112], 25, 2, 'bad', 2, { c: TBC, ok: ['T1'] })],
            cap: '위키드 졸트 = 보스가 보는 탱커 쪽으로 너비 5m 직선 강한 공격 → 탱커가 북쪽으로 끌고 나머지는 직선 밖',
            start: 0,
            steps: [
              '[위키드 졸트] 보스가 T1을 겨눔(예시): T1은 북쪽에 서고 나머지는 직선에서 비킴.',
              '[위키드 졸트] 너비 5m 직선이 T1을 때림: 방어 기술로 버티고 힐러가 바로 회복.'
            ],
            seq: [
              { s: '겨누기', cast: '위키드 졸트', by: WT, mv: HOME, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '직선', cast: '위키드 졸트', by: WT, face: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['북쪽 자리', '방어 기술'], ['직선 밖', ''], ['T1 회복', ''], ['T1 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['T1 앞을 비우기'] }
        ] },

      { id: 'ar4n1', name: '대포', color: ORA,
        wake: '세 줄이 무너지고 너비 10m 한 줄만 남음 · 줄 밖은 허공이라 떨어짐.',
        cards: [
          { h: '대포 집중 연사 → 대포가 겨누지 않은 한 줄로', en: 'Stampeding Thunder', cast: '대포 집중 연사',
            d: [...D0(), BQ([-25, -112], [-25, 112], 150, 1, 'warn'), BQ([-25, -112], [-25, 112], 150, 2), BQ([-25, -112], [-25, 112], 150, 3), LEFT(75, 50, 4)],
            cap: '보스가 북쪽 끝에서 큰 대포를 들고 몸을 살짝 틀음 → 겨눈 쪽 세 줄에 연달아 타격 → 마지막 한 발이 그 세 줄의 바닥을 부숨 → 남는 한 줄(너비 10m)로 · 겨눈 쪽은 예시',
            start: 0,
            steps: [
              '[대포 집중 연사] 북쪽 끝의 보스가 서쪽으로 몸을 틂(예시): 겨누지 않은 맨 동쪽 한 줄, 너비 10m 안으로 감.',
              '[대포 집중 연사] 서쪽 세 줄에 일곱 번 이어 터짐: 동쪽 줄에서 무사.',
              '[바닥 파괴] 마지막 한 발이 같은 세 줄에 또 떨어짐: 끝난 줄 알고 돌아가지 말고 그대로 기다림.',
              '[남은 바닥] 서쪽 세 줄은 무너짐: 보스가 남은 한 줄 가운데로 뛰어드니 앞뒤로 비켜섬.'
            ],
            seq: [
              { s: '대포 방향', cast: '대포 집중 연사', by: WT, mv: COL(75, -40), bm: { [WT]: { to: [0, -84], leap: 1 } }, form: { [WT]: '대포' }, face: 200, mk: [] },
              { s: '일곱 번', cast: '대포 집중 연사', by: WT, face: 200, hits: { n: 7 } },
              { s: '바닥 파괴', cast: '대포 집중 연사', by: WT, face: 200 },
              { s: '남은 한 줄', mv: COL(75, 22), bm: { [WT]: { to: [75, 0], leap: 1 } }, face: 180 }
            ],
            roles: RL(), sw: { 2: '마지막 한 발을 맞으면 바닥과 함께 떨어져 전투불능.' },
            kp: ['겨누지 않은 한 줄', '마지막 한 발까지'] },

          { h: '3연속 대포: 표식 셋을 외워 앞뒤로 오가기', en: 'Threefold Blast · Wicked Cannon', cast: '3연속 대포',
            d: [LEFT(75, 50), ...D0({ md: '대포', xy: [75, 0] }).slice(1), CNN(75, 1, 3), CNN(75, -1, 4), CNN(75, 1, 5)],
            cap: '3연속 대포 = 대포에 표식이 하나씩 세 번 뜸 · 주황 세모 = 대포 앞쪽 · 파란 동그라미 = 뒤쪽 → 뜬 순서대로 그쪽 절반을 쏨 → 첫 표식의 반대쪽에서 시작 · 순서는 예시',
            start: 0,
            steps: [
              '[첫 표식] 주황 세모 = 대포 앞쪽인 남쪽이 먼저(예시): 북쪽 절반으로 감.',
              '[나머지 표식] 파란 동그라미 → 다시 주황 세모(예시): 북쪽 → 남쪽 순서라고 외움.',
              '[위키드 대포] 첫 발이 남쪽 절반을 쏨: 북쪽에서 무사.',
              '[위키드 대포] 둘째 발이 북쪽 절반을 쏨: 남쪽으로 건너가 무사.',
              '[위키드 대포] 셋째 발이 다시 남쪽: 북쪽으로 돌아감.'
            ],
            seq: [
              { s: '세모', cast: '3연속 대포', by: WT, form: { [WT]: '대포앞' }, mv: COL(75, -22, -1), face: 180, mk: [] },
              { s: '동그라미 · 세모', cast: '3연속 대포', by: WT, form: { [WT]: '대포뒤' }, face: 180 },
              { s: '남쪽', cast: '위키드 대포', by: WT, form: { [WT]: '대포' }, face: 180 },
              { s: '북쪽', cast: '위키드 대포', by: WT, mv: COL(75, 22), face: 180 },
              { s: '남쪽', cast: '위키드 대포', by: WT, mv: COL(75, -22, -1), face: 180 }
            ],
            roles: RL(), sw: { 3: '발사 사이는 약 2초 → 보스 곁에 붙어 있어야 건너가기 쉬움.' },
            kp: ['세모 = 앞 · 동그라미 = 뒤', '첫 표식 반대쪽에서 시작'] },

          { h: '4연속 대포 → 번개 공격 → 위키드 볼트', en: 'Fourfold Blast → Thunderslam → Wicked Bolt', cast: '4연속 대포',
            d: [LEFT(75, 50), ...D0({ md: '대포', xy: [75, 0] }).slice(1), CNN(75, 1, 2), CNN(75, -1, 3), CNN(75, -1, 4), CNN(75, 1, 5), ...[[75, -24], [75, -49], [75, -74]].flatMap(p => [ZC(p, 25, 6, 'warn', 6, { clip: 1 }), ZC(p, 25, 7, 'bad', 7, { clip: 1 })]), ON('H1', [75, 40], 25, 8, 'buf', 8, { c: GRN })],
            cap: '4연속 대포 = 표식 넷 · 같은 쪽이 두 번 이어질 수 있음 → 이어서 발밑에 번개 공격(반지름 5m 원) → 한 명에게 쉐어 다섯 번(반지름 5m) · 순서는 예시',
            start: 0,
            steps: [
              '[4연속 대포] 세모 · 동그라미 · 동그라미 · 세모(예시): 남 → 북 → 북 → 남이라고 외우고 북쪽에서 시작.',
              '[위키드 대포] 첫 발이 남쪽: 북쪽에서 무사.',
              '[위키드 대포] 둘째 발이 북쪽: 남쪽으로 건너감.',
              '[위키드 대포] 셋째 발도 북쪽: 움직이지 않고 그대로.',
              '[위키드 대포] 넷째 발이 남쪽: 북쪽으로 돌아감.',
              '[번개 공격] 모두의 발밑에 원이 깔림: 남쪽 빈 곳으로 비킴.',
              '[번개 공격] 반지름 5m 원들이 터짐: 원 밖에서 무사.',
              '[위키드 볼트] H1에게 쉐어 표식(예시): 모두 모여 다섯 번을 나눠 맞고 계속 회복.'
            ],
            seq: [
              { s: '표식 넷', cast: '4연속 대포', by: WT, form: { [WT]: '대포앞' }, mv: COL(75, -22, -1), face: 180, mk: [] },
              { s: '남쪽', cast: '위키드 대포', by: WT, form: { [WT]: '대포' }, face: 180 },
              { s: '북쪽', cast: '위키드 대포', by: WT, mv: COL(75, 22), face: 180 },
              { s: '북쪽 그대로', cast: '위키드 대포', by: WT, face: 180 },
              { s: '남쪽', cast: '위키드 대포', by: WT, mv: COL(75, -22, -1), face: 180 },
              { s: '발밑 원', cast: '번개 공격', by: WT, form: { [WT]: '' }, mv: COL(75, 24), face: 180 },
              { s: '원 폭발', cast: '번개 공격', by: WT, face: 180 },
              { s: '쉐어 다섯 번', cast: '위키드 볼트', by: WT, mv: S(COL(75, 22, 1, 11), { H1: [75, 40], D1: [66, 30], D2: [84, 30], H2: [90, 42], D3: [66, 52], D4: [84, 54] }), face: 180, hits: { n: 5 }, mk: ['H1'], mkc: GRN }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']], sw: { 3: '같은 쪽이 이어질 때 버릇처럼 건너가면 맞음.' },
            kp: ['표식 넷 외우기', '원 피하기 → 모이기'] }
        ] },

      { id: 'ar4n2', name: '날개 · 분신 넷', color: PUR,
        wake: '바닥이 모두 복구되고 보스가 일렉트로프 날개를 만듦.',
        cards: [
          { h: '마녀의 비행 → 폭발: 먼저 터진 선 자리로', en: 'Bewitching Flight → Burst', cast: '마녀의 비행',
            d: [...D0({ xy: [75, 0] }), ...FIVE.map(x => LN(1, x, 25, 1, 'warn', 1, { c: PUR })), ...FIVE.map(x => LN(1, x, 25, 2)), LN(1, -40, 4, 3, 'shade', 4, RESC), LN(1, 40, 4, 3, 'shade', 6, RESC), LN(1, -80, 4, 3, 'shade', 7, RESC), LN(1, 80, 4, 3, 'shade', 7, RESC), LN(1, 0, 4, 3, 'shade', 8, RESC),
              LN(1, -40, 80, 3, 'warn'), LN(1, -40, 80, 4), LN(1, 40, 80, 5, 'warn'), ZC([22, -8], 25, 5, 'warn', 5, { clip: 1 }), LN(1, 40, 80, 6), ZC([22, -8], 25, 6, 'bad', 6, { clip: 1 }), LN(1, 80, 80, 7), LN(1, -80, 80, 7, 'bad', 7, { dl: 0.7 }), LN(1, 0, 80, 8)],
            cap: '마녀의 비행 = 북쪽 끝에서 너비 5m 직선 다섯 줄 → 줄 사이로 피함 → 자리에 남은 보라 선이 하나씩 굵어지며 너비 16m로 폭발 → 첫 폭발을 피하고 방금 터진 자리로 옮기면 나머지도 피하기 쉬움 · 사이사이에 번개 공격 · 터지는 순서는 예시',
            start: 0,
            steps: [
              '[마녀의 비행] 북쪽 끝의 날개에서 보랏빛 줄기 다섯이 뻗음: 줄기 사이 빈틈으로 들어감.',
              '[마녀의 비행] 너비 5m 직선 다섯이 터짐: 빈틈에서 무사.',
              '[폭발] 남은 보라 선 가운데 하나가 빛남(예시: 왼쪽에서 둘째): 그 선에서 8m 넘게 떨어짐.',
              '[폭발] 첫 선이 너비 16m로 터짐: 이제 저 자리는 안전하다고 기억.',
              '[번개 공격] 오른쪽 선이 빛나고 발밑에 원이 깔림: 방금 터진 자리로 건너감.',
              '[폭발] 오른쪽 선과 원이 함께 터짐: 터진 자리에서 무사.',
              '[폭발] 양 끝의 선이 하나씩 이어 터짐(예시): 가운데로 붙어 피함.',
              '[폭발] 마지막 가운데 선: 이미 터진 바깥으로 비킴.'
            ],
            seq: [
              { s: '줄기 다섯', cast: '마녀의 비행', by: WT, form: { [WT]: '날개' }, mv: GAP, bm: { [WT]: { to: [0, -84], leap: 1 } }, face: 180, mk: [] },
              { s: '직선 다섯', cast: '마녀의 비행', by: WT, face: 180 },
              { s: '첫 선 예고', mv: CLU([22, -8]), face: 180 },
              { s: '첫 폭발', cast: '폭발', by: WT, face: 180 },
              { s: '건너가기', cast: '번개 공격', by: WT, mv: CLU([-22, -8]), face: 180 },
              { s: '둘째 폭발', cast: '폭발', by: WT, face: 180 },
              { s: '양 끝', cast: '폭발', by: WT, mv: CLU([0, -8]), face: 180 },
              { s: '마지막', cast: '폭발', by: WT, mv: CLU([64, -8]), face: 180 }
            ],
            roles: RL(), sw: { 7: '마지막 폭발 약 2초 뒤에 측면 번갯불 → 보스의 손을 바로 확인.' },
            kp: ['줄 사이 → 터진 자리', '끝나면 측면 번갯불'] },

          { h: '분신 넷 + 본체의 측면 번갯불: 다섯 번을 차례로', en: "Shadows' Sabbath ×4 + Sidewise Spark", cast: '검은 안식일',
            d: [...D0({ xy: [0, -84] }), ...CLN.map((p, i) => ({ b: NM(RP, i), md: i === 3 ? '번개왼' : '번개오른', xy: p, r: 10, c: RPC, sq: 1, gq: i + 2, out: 'fade', nl: i ? 1 : 0, look: C0, pop: 1 })), HALF(CLN[0], 270, 1, 'warn'), HALF(CLN[0], 270, 2), HALF(CLN[1], 0, 3), HALF(CLN[2], 90, 4), HALF(CLN[3], 0, 5), SIDE(C0, 270, 6)],
            cap: '동서남북에 분신이 잇달아 나타나 나온 순서대로 2초마다 절반씩 태움 → 본체도 곧바로 같은 기술 → 안전한 칸을 네모 네 등분에서 하나씩 옮겨 감 · 순서와 방향은 예시',
            start: 0,
            steps: [
              '[검은 안식일] 분신 넷이 북 → 동 → 남 → 서로 나타남(예시): 앞의 둘이 모두 비켜 가는 남동쪽으로 감.',
              '[측면 번갯불] 첫 분신이 서쪽 절반을 태움: 남동쪽에서 무사.',
              '[측면 번갯불] 둘째 분신이 북쪽 절반을 태움: 그대로 남동쪽.',
              '[측면 번갯불] 셋째 분신이 동쪽 절반을 태움: 남서쪽으로 건너감.',
              '[측면 번갯불] 넷째 분신이 북쪽 절반을 태움: 그대로 남서쪽.',
              '[측면 번갯불] 본체가 서쪽 절반을 태움: 남동쪽으로 돌아감.'
            ],
            seq: [
              { s: '분신 넷', cast: '검은 안식일', by: WT, form: { [WT]: '' }, mv: QD(1, 1), bm: { [WT]: { to: C0, leap: 1 } }, face: 0, uface: ALLF, mk: [] },
              { s: '첫째', cast: '측면 번갯불', by: RP, face: 0, uface: ALLF },
              { s: '둘째', cast: '측면 번갯불', by: NM(RP, 1), face: 0, uface: ALLF },
              { s: '셋째', cast: '측면 번갯불', by: NM(RP, 2), form: { [WT]: '번개왼' }, mv: QD(-1, 1), face: 0, uface: ALLF },
              { s: '넷째', cast: '측면 번갯불', by: NM(RP, 3), face: 0, uface: ALLF },
              { s: '본체', cast: '측면 번갯불', by: WT, mv: QD(1, 1), face: 0 }
            ],
            roles: RL(), sw: { 0: '두 분신씩 묶어 안전한 네모 칸을 미리 정하면 두 번만 움직이면 됨.' },
            kp: ['둘씩 묶어 보기', '본체까지 다섯 번'] }
        ] },

      { id: 'ar4n3', name: '겹침 · 위키드 거포', color: RED,
        wake: '두 번째 대포부터는 5연속 · 체력이 20% 아래면 바닥이 한 줄 남은 채 위키드 거포로 넘어감.',
        cards: [
          { h: '5연속 대포 → 번개 폭풍: 한 줄 안에서 저마다 산개', en: 'Fivefold Blast → Thunderstorm', cast: '5연속 대포',
            d: [...D0({ md: '대포' }), FALL(25, 150, 1), LEFT(-75, 50, 2), CNN(-75, 1, 2), CNN(-75, -1, 3), CNN(-75, 1, 4, 'bad'), CNN(-75, 1, 5), CNN(-75, -1, 6), ...SPZ(STORM, 25, 8, '#b080ff')],
            cap: '두 번째 대포 집중 연사 뒤에는 표식이 다섯 → 방향이 세 번 바뀜 → 이어서 저마다 반지름 5m 번개 폭풍 · 맞으면 번개 저항이 크게 떨어져 두 개가 겹치면 전투불능 · 남은 줄과 순서는 예시',
            start: 0,
            steps: [
              '[5연속 대포] 동쪽 세 줄이 무너지니 서쪽 끝으로 가며 표식을 외움: 세모 · 동그라미 · 세모 · 세모 · 동그라미(예시): 남 → 북 → 남 → 남 → 북.',
              '[위키드 대포] 첫 발 남쪽: 북쪽에서 무사.',
              '[위키드 대포] 둘째 발 북쪽: 남쪽으로.',
              '[위키드 대포] 셋째 발 남쪽: 북쪽으로.',
              '[위키드 대포] 넷째 발도 남쪽: 그대로 북쪽.',
              '[위키드 대포] 다섯째 발 북쪽: 남쪽으로.',
              '[번개 폭풍] 여덟 명 모두에게 원이 붙음: 한 줄의 양쪽 끝을 번갈아 쓰며 5m 넘게 벌림.',
              '[번개 폭풍] 저마다 한 방씩: 겹치지 않고 무사.'
            ],
            seq: [
              { s: '표식 다섯', cast: '5연속 대포', by: WT, form: { [WT]: '대포앞' }, mv: COL(-75, -22, -1), bm: { [WT]: { to: [-75, 0], leap: 1 } }, face: 180, mk: [] },
              { s: '남쪽', cast: '위키드 대포', by: WT, form: { [WT]: '대포' }, face: 180 },
              { s: '북쪽', cast: '위키드 대포', by: WT, mv: COL(-75, 22), face: 180 },
              { s: '남쪽', cast: '위키드 대포', by: WT, mv: COL(-75, -22, -1), face: 180 },
              { s: '남쪽 그대로', cast: '위키드 대포', by: WT, face: 180 },
              { s: '북쪽', cast: '위키드 대포', by: WT, mv: COL(-75, 22), face: 180 },
              { s: '산개', cast: '번개 폭풍', by: WT, form: { [WT]: '' }, mv: STORM, face: 180, mk: R8, mkc: '#b080ff' },
              { s: '저마다', cast: '번개 폭풍', by: WT, face: 180, mk: R8, mkc: '#b080ff' }
            ],
            roles: RL(), sw: { 6: '이어서 위키드 볼트(쉐어 다섯 번) → 산개가 끝나면 바로 모임.' },
            kp: ['표식 다섯', '산개 → 모이기'] },

          { h: '십자 마녀의 비행 → 폭발: 두 방향이 함께 빛남', en: "Shadows' Sabbath + Bewitching Flight → Burst", cast: '마녀의 비행',
            d: [...D0({ xy: [-75, 0] }), { b: RP, md: '날개', xy: [86, 0], r: 10, c: RPC, sq: 1, out: 'fade', nl: 0, look: C0 }, ...FIVE.flatMap(x => [LN(1, x, 25, 1, 'warn', 1, { c: PUR }), LN(0, x, 25, 1, 'warn', 1, { c: PUR }), LN(1, x, 25, 2), LN(0, x, 25, 2)]),
              ...[-40, 40, 0].flatMap((x, i) => [LN(1, x, 4, 3, 'shade', 4 + i * 2 - (i === 2 ? 1 : 0), RESC), LN(0, x, 4, 3, 'shade', 4 + i * 2 - (i === 2 ? 1 : 0), RESC)]), ...[-80, 80].flatMap(x => [LN(1, x, 4, 3, 'shade', 99, RESC), LN(0, x, 4, 3, 'shade', 99, RESC)]), LN(1, -40, 80, 3, 'warn'), LN(0, -40, 80, 3, 'warn'), LN(1, -40, 80, 4), LN(0, -40, 80, 4), LN(1, 40, 80, 5, 'warn'), LN(0, 40, 80, 5, 'warn'), LN(1, 40, 80, 6), LN(0, 40, 80, 6), LN(1, 0, 80, 7), LN(0, 0, 80, 7)],
            cap: '날개를 단 채 분신을 하나 부르면 본체와 분신이 이웃한 두 벽에서 함께 마녀의 비행 → 바둑판처럼 뻗은 줄기 사이 네모 틈으로 → 폭발도 세로 하나 · 가로 하나가 짝지어 터짐 → 둘 다 터진 모서리로 옮겨 감 · 순서는 예시',
            start: 0,
            steps: [
              '[마녀의 비행] 북쪽 본체와 동쪽 분신이 함께 줄기를 뻗음(예시): 한 사람씩 네모 틈으로 들어감.',
              '[마녀의 비행] 가로세로 직선이 함께 터짐: 네모 틈에서 무사.',
              '[폭발] 서쪽 세로 선과 북쪽 가로 선이 함께 빛남(예시): 둘 다 비켜 가는 남동쪽으로.',
              '[폭발] 첫 쌍이 터짐: 이제 북서쪽 모서리가 안전해짐.',
              '[폭발] 동쪽 세로 선과 남쪽 가로 선이 빛남: 방금 둘 다 터진 북서쪽으로 건너감.',
              '[폭발] 둘째 쌍이 터짐: 북서쪽에서 무사.',
              '[폭발] 가운데 쌍이 터짐(예시): 더 바깥 모서리로 물러남 · 남은 쌍도 같은 방법으로 넘김.'
            ],
            seq: [
              { s: '두 벽', cast: '마녀의 비행', by: WT, form: { [WT]: '날개' }, mv: GRID, bm: { [WT]: { to: [0, -84], leap: 1 } }, face: 180, uface: { [RP]: 270 }, mk: [] },
              { s: '바둑판', cast: '마녀의 비행', by: WT, face: 180, uface: { [RP]: 270 } },
              { s: '첫 쌍 예고', mv: CLU([24, 24]), face: 180, uface: { [RP]: 270 } },
              { s: '첫 쌍', cast: '폭발', by: WT, face: 180, uface: { [RP]: 270 } },
              { s: '건너가기', mv: CLU([-24, -28]), face: 180, uface: { [RP]: 270 } },
              { s: '둘째 쌍', cast: '폭발', by: WT, face: 180, uface: { [RP]: 270 } },
              { s: '셋째 쌍', cast: '폭발', by: WT, mv: CLU([-66, -68]), face: 180, uface: { [RP]: 270 } }
            ],
            roles: RL(), sw: { 4: '세로와 가로가 모두 터진 모서리만 안전 → 한쪽만 보고 움직이지 말 것.' },
            kp: ['세로 + 가로 둘 다 확인', '둘 다 터진 모서리로'] },

          { h: '마녀사냥: 돌아 들어오는 원 → 도약 영혼 내리찍기', en: 'Witch Hunt → Soaring Soulpress', cast: '마녀사냥',
            d: [...D0({ xy: [0, -84] }), ...HUNT(12, 86, 1, 'warn'), ...HUNT(12, 86, 2), ...HUNT(8, 50, 3), ...HUNT(4, 16, 4, 'bad', 45), ON('H1', [0, 42], 30, 6, 'buf', 6, { c: GRN })],
            cap: '마녀사냥 = 반지름 6m 붉은 원이 소용돌이처럼 잇달아 깔림 · 바깥에서 안으로 오거나 안에서 바깥으로 나감 → 두 번째로 터질 곳에 섰다가, 먼저 터진 곳으로 한 걸음 → 도약 영혼 내리찍기 = 반지름 6m 쉐어 · 그림은 바깥에서 안으로 오는 예시',
            start: 0,
            steps: [
              '[마녀사냥] 붉은 원이 가장자리부터 돌아가며 깔림(예시): 가운데와 가장자리 사이에 섬.',
              '[마녀사냥] 바깥 고리가 차례로 터짐: 안쪽에서 무사.',
              '[마녀사냥] 소용돌이가 한 칸 안으로: 방금 터진 바깥으로 나감.',
              '[마녀사냥] 마지막으로 가운데가 터짐: 그대로 바깥에서 무사.',
              '[도약 영혼 내리찍기] 보스가 뛰어오르고 H1에게 쉐어 표식(예시): 모두 한곳으로 모임.',
              '[도약 영혼 내리찍기] 반지름 6m 착지: 여덟이 나눠 맞음.'
            ],
            seq: [
              { s: '바깥부터', cast: '마녀사냥', by: WT, mv: CLK(34), bm: { [WT]: { to: C0, leap: 1 } }, face: 0, mk: [] },
              { s: '바깥 고리', cast: '마녀사냥', by: WT, face: 0 },
              { s: '중간 고리', cast: '마녀사냥', by: WT, mv: CLK(93, 118), face: 0 },
              { s: '가운데', cast: '마녀사냥', by: WT, face: 0 },
              { s: '쉐어 표식', cast: '도약 영혼 내리찍기', by: WT, mv: S(CLU([0, 42]), { H1: [0, 42], D1: [14, 34] }), face: 180, mk: ['H1'], mkc: GRN },
              { s: '착지', cast: '도약 영혼 내리찍기', by: WT, bm: { [WT]: { to: [0, 12], leap: 1 } }, face: 180, mk: ['H1'], mkc: GRN }
            ],
            roles: RL(), sw: { 0: '안에서 바깥으로 나가는 경우: 가장자리에 섰다가 중간 고리가 터지면 가운데로.' },
            kp: ['둘째로 터질 곳 → 먼저 터진 곳', '모이기'] },

          { h: '위키드 거포: 남은 한 줄에서 모두 나눠 맞기', en: 'Wicked Hypercannon', cast: '위키드 거포',
            d: [...D0({ md: '대포', xy: [0, 12] }), FALL(-25, 150, 1), LEFT(75, 50, 2), BQ([75, -84], [75, 112], 50, 2, 'buf', 2, { c: '#ffb040' }), ...[[75, -36], [75, -8]].flatMap(p => [ZC(p, 25, 3, 'warn', 3, { clip: 1 }), ZC(p, 25, 4, 'bad', 4, { clip: 1 })]), BQ([75, -84], [75, 112], 50, 5, 'buf', 5, { c: '#ffb040' })],
            cap: '체력 20% 아래에서 바닥이 무너지면 보스가 남은 줄 끝에 서서 줄 전체를 열 번 쏨 → 피할 곳이 없으니 모두 살아서 나눠 맞음 → 사이에 번개 공격 두 번 → 쓰러뜨릴 때까지 되풀이 · 남은 줄은 예시',
            start: 0,
            steps: [
              '[남은 바닥] 보스가 북쪽 끝에 서고 서쪽 30m가 무너짐(예시): 남은 동쪽 10m로 옮김 · 이때부터 보스에게 방향이 없으니 앞에서 때려도 됨.',
              '[위키드 거포] 줄 전체에 열 번 이어지는 공격: 여덟이 나눠 맞으며 경감과 광역 치유를 몰아 씀.',
              '[번개 공격] 발밑에 원이 깔림: 남쪽 빈 곳으로 비킴.',
              '[번개 공격] 원이 터짐: 한 번 더 깔리니 이번엔 북쪽으로 되돌아올 준비.',
              '[위키드 거포] 다시 열 번: 쓰러뜨릴 때까지 되풀이되니 남은 공격 기술을 모두 씀.'
            ],
            seq: [
              { s: '마지막 한 줄', cast: '대포 집중 연사', by: WT, mv: COL(75, -46), bm: { [WT]: { to: [75, -84], leap: 1 } }, face: 180, mk: [] },
              { s: '열 번', cast: '위키드 거포', by: WT, face: 180, hits: { n: 10 } },
              { s: '발밑 원', cast: '번개 공격', by: WT, mv: COL(75, 32), face: 180 },
              { s: '원 폭발', cast: '번개 공격', by: WT, face: 180 },
              { s: '다시 열 번', cast: '위키드 거포', by: WT, mv: COL(75, -46), face: 180, hits: { n: 10 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['나눠 맞기 ×10', '끝까지 살아서'] }
        ] }
    ])),
    GL: [
      ['측면 번갯불', '어느 쪽이 안전해?', '검은 조각이 도는 쪽의 반대 절반.'],
      ['대포 집중 연사', '어디로?', '대포가 겨누지 않은 맨 끝 한 줄.'],
      ['위키드 대포', '표식 뜻은?', '세모 = 대포 앞쪽 · 동그라미 = 뒤쪽.'],
      ['마녀의 비행', '폭발은 어떻게 피해?', '먼저 터진 선 자리로 옮기기.'],
      ['위키드 거포', '피할 수 있어?', '피할 수 없음 · 모두 나눠 맞기.']
    ],
    EV: [
      ['ar4n0', 12, '제우스의 분노', 'aoe', null, 0, 2],
      ['ar4n0', 63, '위키드 졸트', 'tb', 'T1', 3, 2],
      ['ar4n1', 140, '위키드 볼트 ×5', 'stack', null, 2, 8],
      ['ar4n2', 207, '제우스의 분노', 'aoe', null, null, 0],
      ['ar4n2', 245, '제우스의 분노', 'aoe', null, null, 0],
      ['ar4n2', 253, '위키드 졸트', 'tb', 'T1', null, 0],
      ['ar4n3', 314, '번개 폭풍', 'big', null, 0, 8],
      ['ar4n3', 320, '위키드 볼트 ×5', 'stack', null, null, 0],
      ['ar4n3', 399, '도약 영혼 내리찍기', 'stack', null, 2, 6],
      ['ar4n3', 412, '제우스의 분노', 'aoe', null, null, 0],
      ['ar4n3', 421, '위키드 졸트', 'tb', 'T1', null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '라이트헤비급 4(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 991 아르카디아 선수권: 라이트헤비급 4 · 위키드 선더(BNpcName 13057) · 위키드 선더의 환영(13562) · 제우스의 분노(92C7) · 측면 번갯불(92BC~92BF · 분신 9A05 · 9A0F 180도) · 검은 안식일(9BBF · 949C) · 위키드 졸트(92C8 60m × 5m) · 대포 집중 연사(8A06 · 8D36 · 8D37 40m × 30m) · 3연속 대포(92AD · 92B0) · 4연속 대포(9B4F · 9B55) · 5연속 대포(9B56 · 9B57) · 위키드 대포(4E40 · 92AE · 92AF · 9BAC · 9BBE 40m × 10m) · 번개 공격(92C6 5m) · 번개 폭풍(92C4 · 92C5 5m) · 위키드 볼트(92C2 · 92C3 5m) · 마녀의 비행(8DE4 · 8DE6 · 92B8 40m × 5m) · 폭발(92B9 40m × 16m) · 마녀사냥(92B4~92B6 6m) · 도약 영혼 내리찍기(92C0 · 92C1 6m) · 위키드 거포(92B1~92B3 40m × 10m).'
      + ' 자료: 영문 위키(기술 설명 · 순서 · 바닥 복구 · 20% 아래 전환) · 공개 타임라인(cactbot r4n) · 공개 모듈(BossmodReborn M04N: 크기 · 무너지는 줄 · 남는 줄 가운데).'
      + ' 자료끼리 다른 것: 번개 폭풍 반지름이 게임 데이터 = 5m, 공개 모듈 = 6m(여유값) → 게임 데이터를 따름.'
      + ' 확인 못 함: 마녀사냥 원의 정확한 자리와 개수(그림은 바깥 12 · 중간 8 · 가운데 4 예시) · 위키드 거포 때 보스가 서는 정확한 자리(남은 줄의 한쪽 끝 · 그림은 북쪽) · 검은 안식일 분신이 내려오는 정확한 거리(그림은 15m) · 방향 · 순서 · 남는 줄은 무작위라 그림은 예시 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 엔진 바람: 대포에 표식이 차례로 뜨는 표시.'
  });

  /* =========================== 영웅 · 전반 =========================== */
  // 총포 전지: 옆 벽 밖에 떠서 가로 직선(40m × 5m) · 넷(예시: 북쪽부터 네 줄)
  const GZ = [-80, -40, 0, 40];
  const GUN = (x, sq, gq, i0) => GZ.map((z, i) => ({ b: NM(GB, i + i0), xy: [x, z], r: 5, c: GBC, sq, gq, nl: i ? 1 : 0, out: 'fade', pop: 1, look: C0 }));
  const RAY = (sq, k, o) => GZ.map(z => LN(0, z, 25, sq, k, sq, o));
  // 네 줄로 서기: 북 → 남 = 원거리 · 탱커 · 근접 · 힐러 (왼쪽 = 1조 · 오른쪽 = 2조)
  const ROWS = (x, o) => { const r = {}; o.forEach(([l, z]) => { r[l + '1'] = [-x, z]; r[l + '2'] = [x, z]; }); return { T1: r.T1, T2: r.T2, H1: r.H1, H2: r.H2, D1: r.M1, D2: r.M2, D3: r.R1, D4: r.R2 }; };
  const LU = x => ROWS(x, [['R', -60], ['T', -20], ['M', 20], ['H', 60]]);
  const NEAR = ROWS(31, [['T', -88], ['R', -31], ['M', 31], ['H', 88]]), FAR = ROWS(31, [['R', -88], ['T', -31], ['H', 31], ['M', 88]]);
  // 내외측 · 외내측: 안쪽(도넛 안전) / 바깥(원 안전) 자리 — 유도 순서 탱커 → 힐러 → 근접 → 원거리
  const W1 = { T1: [0, -17], T2: [0, 17], D1: [-42, 0], D2: [42, 0], D3: [-32, -31], D4: [32, -31], H1: [-32, 31], H2: [32, 31] };
  const W2 = { T1: [0, -60], T2: [0, 60], D1: [-60, 0], D2: [60, 0], D3: [-44, -42], D4: [44, -42], H1: [-76, 72], H2: [76, 72] };
  const W3 = { T1: [0, -42], T2: [0, 42], D1: [-17, 0], D2: [17, 0], D3: [-30, -33], D4: [30, -33], H1: [-30, 33], H2: [30, 33] };
  const W4 = { T1: [0, -60], T2: [0, 60], D1: [-60, 0], D2: [60, 0], D3: [-76, -72], D4: [76, -72], H1: [-44, 42], H2: [44, 42] };
  const BAIT = (rs, pos, sq) => rs.map(r => ON(r, pos[r], 30, sq, 'bad', sq, { ok: [r], c: ORA }));
  // 일렉트로프 전개: 네 모서리 칸의 지뢰 · 북쪽 둘 두 번 · 남쪽 둘 한 번 (예시)
  const MP = [[-75, -75], [75, -75], [75, 75], [-75, 75]];
  const SQR = (p, w, sq, k = 'bad', gq, o) => BQ([p[0], p[1] - w / 2], [p[0], p[1] + w / 2], w, sq, k, gq, o);
  const LSP = { T1: [-13, 13], D1: [-50, 7], D3: [-94, 7], T2: [-50, 44], H1: [-94, 42], D2: [-7, 50], H2: [-42, 92], D4: [-8, 90] };
  const LPR = { T1: [-11, 14], D1: [-23, 14], H1: [-92, 14], D3: [-92, 27], T2: [-46, 42], D2: [-58, 42], H2: [-13, 92], D4: [-26, 92] };
  const PAIR = (pos, prs, r, sq, k = 'buf', c = GRN) => prs.map(([a, b]) => ZC([(pos[a][0] + pos[b][0]) / 2, (pos[a][1] + pos[b][1]) / 2], r, sq, k, sq, { c }));
  // 번개 감옥: 8m 칸 다섯 × 다섯 · 안전한 칸 셋이 있는 변이 북쪽
  const CELL = (r, c) => [-80 + 40 * c, -80 + 40 * r], CAGE = [[0, 0], [0, 1], [0, 3], [0, 4], [1, 2], [2, 2], [3, 0], [3, 2], [3, 4], [4, 1], [4, 2], [4, 3]], ROT = p => [-p[1], p[0]];
  const CG = (sq, k, rot, o) => CAGE.map(([r, c]) => SQR(rot ? ROT(CELL(r, c)) : CELL(r, c), 40, sq, k, sq, o));
  const CG1 = { T2: [-10, -90], H2: [10, -90], D3: [-10, -72], D4: [10, -72], H1: [-80, -40], D2: [80, -40], T1: [-80, 80], D1: [80, 80] };
  const CG2 = { T1: [72, -9], H1: [88, -9], D1: [72, 9], D2: [88, 9], H2: [40, -80], D4: [40, 80], T2: [-80, -80], D3: [-80, 80] };
  const STR = { T1: [13, -40], T2: [25, -40], D2: [20, -7], D4: [20, 6], H1: [13, 40], H2: [25, 40], D1: [62, -7], D3: [62, 6] };
  const YEL = '#f0c020', BLU = '#3a8af0';
  // 이온 클러스터: 예시 = 양전자 T1 · H2 · D1 · D4 / 음전자 T2 · H1 · D2 · D3
  const POS4 = ['T1', 'H2', 'D1', 'D4'], NEG4 = ['T2', 'H1', 'D2', 'D3'], IONC = { T1: YEL, H2: YEL, D1: YEL, D4: YEL, T2: BLU, H1: BLU, D2: BLU, D3: BLU };
  const LINE4 = (L, s) => GO(L, [[75, 18 * s], [63, 30 * s], [87, 30 * s], [75, 41 * s]]);
  // 전자류 디버프 자리(보스 쪽을 북으로 봄): 왼쪽 앞 = 탱커 · 힐러 대뢰 · 오른쪽 앞 = 딜러 대뢰 · 가운데 뒤 = 도뢰 · 도뢰 바로 앞 = 과잉 축뢰
  const DEB = { H1: [57, -11], D2: [93, -11], T2: [75, -18], D3: [75, -31], H2: [93, 11], D4: [57, 11], T1: [75, 18], D1: [75, 31] };
  // 번개 필드: 30도 부채꼴 여덟 · 22.5도씩 엇갈림
  const FF = (a0, sq, k = 'bad') => [0, 1, 2, 3, 4, 5, 6, 7].map(i => CN(C0, a0 + 45 * i, 30, sq, k, sq));
  const TP = d => ({ T1: P(135 + d, 45), D3: P(135 + d, 87), T2: P(225 - d, 45), D4: P(225 - d, 87), D1: P(45 - d, 45), H1: P(45 - d, 87), D2: P(315 + d, 45), H2: P(315 + d, 87) });
  const TPB = S(TP(0), { H1: P(45, 45), D1: P(45, 87), H2: P(315, 45), D2: P(315, 87) });
  const TPC = d => S(TP(d), { H1: P(45 - d, 45), D1: P(45 - d, 87), H2: P(315 + d, 45), D2: P(315 + d, 87) });

  /* =========================== 영웅 · 후반 =========================== */
  const GRC = { c: '#9a90a8', env: 1, fall: 0 };
  const SQ2 = [{ arena: 'rect', w: 100, h: 75, rail: false, tiles: 0 }, ...[-50, 0, 50].map(x => BQ([x, -75], [x, 75], 1.2, 0, 'shade', 0, GRC)), ...[-25, 25].map(z => BQ([-100, z], [100, z], 1.2, 0, 'shade', 0, GRC)), ...[-50, 50].map(x => ZC([x, 0], 4, 0, 'shade', 0, { c: '#e03040', env: 1, fall: 0 }))];
  const D2 = (md = '', ex = []) => [...SQ2, ...ex, { b: WT, md: '2페이즈' + md, xy: [0, -100], r: 11, c: WTC }];
  const F2 = s => ({ [WT]: '2페이즈' + s });
  const HM2 = { T1: [-9, -64], T2: [9, -64], D1: [-27, -57], D2: [27, -57], H1: [-18, -30], H2: [18, -30], D3: [-40, -38], D4: [40, -38] };
  // 둥근 바닥(반지름 15m) 바깥은 들어가면 전투불능
  const RIM = sq => DN(C0, 75, 175, sq || 0, 'shade', sq ? 99 : 0, Object.assign({ c: '#3a1f70', hole: 1, fall: 0 }, sq ? {} : { env: 1 }));
  // 꼬리검: 네 × 네 · 6.5m 씩 나아감 (방향은 예시 그림)
  const XDIR = [[1, 0], [0, 1], [0, 1], [-1, 0], [-1, 0], [0, -1], [0, -1], [-1, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 0], [0, -1], [0, -1], [-1, 0]], XPT = XDIR.map((_, i) => [[-75, -25, 25, 75][i % 4], [-75, -25, 25, 75][Math.floor(i / 4)]]);
  const EXA = (n, sq, k = 'bad') => XPT.map((p, i) => [p[0] + XDIR[i][0] * 32.5 * n, p[1] + XDIR[i][1] * 32.5 * n]).filter(q => Math.abs(q[0]) < 125 && Math.abs(q[1]) < 100).map(q => ZC(q, 30, sq, k, sq, { clip: 1 }));
  const XAR = sq => XPT.map(([x, y], i) => [XDIR[i], [x, Math.max(-57, Math.min(57, y))], [x, Math.max(-68, Math.min(68, y))]]).map(([d, v, h]) => { const p = d[1] ? v : h; return AW([p[0] - d[0] * 14, p[1] - d[1] * 14], [p[0] + d[0] * 16, p[1] + d[1] * 16], sq, sq, '#ff8a20'); });
  const XW = { T1: [-98, 3.5], H1: [-98, -44.5], D1: [-98, -5.4], D3: [-98, -55], T2: [98, -5.4], H2: [98, -44.5], D2: [98, 3.5], D4: [98, -55] };
  const XS = { T1: [-78, 14], D1: [-92, 14], H1: [-78, 28], D3: [-92, 28], T2: [78, -28], D2: [92, -28], H2: [78, -14], D4: [92, -14] };
  const SID = GO(R8, [[-62, -30], [62, -30], [-86, 10], [86, 10], [-84, -26], [84, -26], [-64, 14], [64, 14]]), MIDS = GO(R8, [[-8, -52], [8, -52], [-8, -8], [8, -8], [-8, -30], [8, -30], [-8, 14], [8, 14]]);
  const SPF = (sq, k) => BQ([0, -112], [0, 112], 100, sq, k), SPS = (sq, k) => [-62.5, 62.5].map(x => BQ([x, -112], [x, 112], 75, sq, k));
  const MU1 = { D1: [-75, -50], T1: [-25, -50], T2: [25, -50], D2: [75, -50], D3: [-75, 0], H1: [-25, 0], H2: [25, 0], D4: [75, 0] };
  const MU2 = S(MU1, { T1: [16, -11], T2: [65, -46] }), MU3 = { H2: [-26, -56], D2: [26, -56], T1: [-10, 12], T2: [30, 12], D1: [-48, 12], D3: [-60, 26], H1: [-24, 24], D4: [50, 20] };
  const FTE = GO(R8, [[22, -66], [36, -66], [50, -66], [64, -66], [36, -53], [50, -53], [64, -53], [64, -40]]), FTW = MAP(FTE, v => [-v[0], v[1]]);
  const WTX = [[-43, 0], [-35, 0], [-38, -6], [-38, 6], [-32, -6], [-32, 6], [-26, -6], [-26, 6]], WTW = GO(R8, WTX);
  const WKB = (s, x0) => R8.map((r, i) => ({ from: [x0, 0], d: 125, who: [r], arrow: true }));
  const TWI = GO(R8, [190, 200, 210, 220, 230, 240, 250, 260].map(a => P(a, 64))), TWS = GO(R8, [[7, 18], [19, 18], [7, 32], [19, 32], [7, 46], [19, 46], [7, 60], [19, 60]]);
  // 심야: 십자 넷 = 날개 · 대각 넷 = 대포 (예시)
  const MC = [0, 90, 180, 270].map(a => P(a, 75)), MDG = [45, 135, 225, 315].map(a => P(a, 75));
  const MW = { T1: P(309, 58), D1: P(321, 58), D2: P(39, 58), T2: P(51, 58), H1: P(219, 58), D3: P(231, 58), H2: P(129, 58), D4: P(141, 58) };
  const MS = { D2: [-14.5, -63], T2: [14.5, -63], T1: [-63, -14.5], D1: [-63, 14.5], H1: [-14.5, 63], D3: [14.5, 63], H2: [63, 14.5], D4: [63, -14.5] };
  const MP2 = { D2: [-6, -60], T2: [6, -60], T1: [-60, -6], D1: [-60, 6], H1: [-6, 60], D3: [6, 60], H2: [60, 6], D4: [60, -6] };
  const MPR = [['T1', 'D1'], ['T2', 'D2'], ['H1', 'D3'], ['H2', 'D4']];
  const MSP = { T1: [-61, -33], D1: [-61, -11], H1: [-61, 11], D3: [-61, 33], T2: [61, -33], D2: [61, -11], H2: [61, 11], D4: [61, 33] };
  // 검의 비: 양쪽 네 곳 · 번개 사슬 자리(안쪽 끝 둘 · 바깥 끝 둘)
  const RZ = [-56, -19, 19, 56], RSW = [...RZ.map(z => [-75, z]), ...RZ.map(z => [75, z])];
  const RSP = { T1: RSW[0], D1: RSW[1], H1: RSW[2], D3: RSW[3], T2: RSW[4], D2: RSW[5], H2: RSW[6], D4: RSW[7] };
  const RSN = (sq, gq) => RSW.map((p, i) => ({ b: NM(SN, i), xy: p, r: 5, c: SNC, sq, gq, nl: i ? 1 : 0, pop: 1, look: C0 }));
  const CHP = (w, e) => ({ T1: [-56, RZ[w - 1] - 4.8], D1: [-56, RZ[w - 1] + 4.8], H1: [-94, RZ[w - 1] - 4.8], D3: [-94, RZ[w - 1] + 4.8], T2: [56, RZ[e - 1] - 4.8], D2: [56, RZ[e - 1] + 4.8], H2: [94, RZ[e - 1] - 4.8], D4: [94, RZ[e - 1] + 4.8] });
  const CHB = (w, e, sq) => [1, 2, 3, 4].flatMap(i => [...(i !== w ? [ZC(RSW[i - 1], 35, sq, 'bad', sq, { clip: 'plats', c: '#a060ff' })] : []), ...(i !== e ? [ZC(RSW[i + 3], 35, sq, 'bad', sq, { clip: 'plats', c: '#a060ff', dl: 0.5 })] : [])]);
  // 일출: 대각 넷 = 대포 · 짧은 디버프가 유도 · 긴 디버프가 탑
  const SC = [[-53, -53], [53, -53], [53, 53], [-53, 53]];
  const BEAM = (p, q, sq, c, k = 'bad', ok) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return BQ(p, [p[0] + (q[0] - p[0]) / l * 200, p[1] + (q[1] - p[1]) / l * 200], 60, sq, k, sq, { c, ok }); };
  const SR1 = { H1: [-60, -40], D3: [-60, 40], D1: [60, -40], T1: [60, 40], T2: [-6, 63], H2: [6, 63], D2: [-6, -63], D4: [6, -63] };
  const SR2 = { T2: [-40, -60], D2: [40, -60], H2: [-40, 60], D4: [40, 60], T1: [-63, -6], H1: [-63, 6], D1: [63, -6], D3: [63, 6] };
  const SMID = GO(R8, CL8.map(p => [p[0], p[1] - 4]));
  // 춤추는 검: 세로 · 두 대각(62도) · 가로 하나
  const SQL = (sq, k, z) => [BQ([0, -112], [0, 112], 60, sq, k), BQ(P(62, 240), P(242, 240), 60, sq, k), BQ(P(298, 240), P(118, 240), 60, sq, k), BQ([-112, z], [112, z], 60, sq, k)];
  const QP = { T1: [-93, -6], D1: [-93, 6], T2: [93, -6], D2: [93, 6], H1: [-51, 66], D3: [-39, 66], H2: [51, 66], D4: [39, 66] };
  const QCN = sq => [270, 90, 214, 146].map((a, i) => CN(C0, a, 40, sq, 'buf', sq, { c: ORA, clip: 1 }));

  H.add({
    key: 'arls4', raid: '아르카디아 선수권: 라이트헤비급(영웅) 4', en: ['aac light-heavyweight m4 (savage)', 'm4s', 'r4s'], names: ['아르카디아 선수권: 라이트헤비급(영웅) 4', '라이트헤비급 영웅 4층'], lv: 100,
    BC: { [WT]: WTC, [RP]: RPC, [GB]: GBC, [MN]: MNC, [SN]: SNC },
    ov: { title: '한눈에 보는 라이트헤비급(영웅) 4', one: '위키드 선더. 번개를 맞은 횟수와 디버프 색 · 길이로 자리를 정하는 전반 · 후반 레이드',
      lines: ['**마녀사냥** = 디버프 없는 사람이 유도', '**축뢰 장치** = 맞은 횟수로 칸 고르기', '**전자류** = 내 디버프와 반대 색 맞기', '**검은 안식일: 일출** = 짧은 디버프 대포 · 긴 디버프 탑'],
      wipe: '치사량 방전 · 대방전 · 빈 탑 · 겨자 폭탄 넘기기 실패 · 약 13분 11초 격노',
      text: '전반 = 한 변 40m 네모: 마녀의 비행 · 마녀사냥 → 일렉트로프 전개 두 번 → 이온 클러스터 · 전자류 → 일렉트로프 이식 → 남쪽 새 바닥으로 날아감. 후반 = 40m × 30m: 꼬리검 · 겨자 폭탄 · 속성 변환 → 검은 안식일(일몰 · 심야) → 검의 비 · 번개 사슬 → 이온 클러스터 + 일출 → 춤추는 검 세 번 → 격노.',
      flow: [['유도', '마녀사냥 · 내외측', '디버프 없는 넷', ORA], ['횟수', '일렉트로프 전개', '2번 · 3번 칸', PUR], ['색', '이온 클러스터 · 전자류', '반대 색 맞기', BLU], ['꼬리', '속성 변환 · 꼬리 찌르기', '색과 순서 외우기', RED], ['분신', '일몰 · 심야 · 일출', '분신 모양 보기', RPC], ['마지막', '춤추는 검 · 격노', '틈마다 둘씩', TBC]] },
    PH: LINK(FIX([
      { id: 'ar4s0', name: '준비 · 마녀사냥', color: WTC,
        wake: '한 변 40m 네모 바닥 · 벽이 없어 떨어지면 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 제우스의 분노 = 전체 피해', en: 'Waymarks · Wrath of Zeus', cast: '제우스의 분노',
            d: [...D0()],
            cap: '한 변 40m 네모 바닥 = 10m 칸이 네 줄씩 · 추천 징(예시): A~D = 칸이 만나는 북동남서 10m · 1~4 = 북동부터 시계 방향 모서리 칸 · 제우스의 분노 = 강한 전체 피해',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 10m · 1~4 = 북동부터 시계 방향 모서리 칸(예시): 보스 둘레로 모이고, 여기서 줄 설 자리와 짝을 미리 정함.',
              '[제우스의 분노] 강한 전체 피해: 경감을 켜고 맞은 뒤 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(WT), face: 'T1' },
              { s: '전체 피해', cast: '제우스의 분노', by: WT, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['벽이 없음'] },

          { h: '마녀의 비행 + 일렉트로레이 → 폭발 + 마녀사냥: 뇌격', en: 'Bewitching Flight · Electray → Burst + Electrifying Witch Hunt', cast: '마녀의 비행',
            d: [...D0(), ...GUN(-108, 1, 2, 0), ...GUN(108, 3, 4, 4), ...FIVE.map(x => LN(1, x, 25, 1, 'warn', 1, { c: PUR })), ...RAY(1, 'warn', { c: '#50c8d8' }), ...FIVE.map(x => LN(1, x, 25, 2)), ...RAY(2), ...FIVE.map(x => LN(1, x, 4, 3, 'shade', 4, RESC)), ...[-40, 0, 40].map(x => LN(1, x, 80, 3, 'warn')), ...RAY(3, 'warn', { c: '#50c8d8' }), ...[-40, 0, 40].map(x => LN(1, x, 80, 4)), ...RAY(4), ...['T1', 'T2', 'H1', 'H2'].map(r => ON(r, LU(90)[r], 30, 4, 'bad', 4, { ok: [r], c: ORA }))],
            cap: '세로 직선 다섯과 총포 전지의 가로 직선이 겹침 → 줄기 사이 네모 틈 → 남은 세로 선은 안쪽 셋이 먼저 부풀거나 바깥 둘이 먼저 부풂 → 같은 때 총포 전지가 한 번 더 · 탱커 힐러 넷 또는 딜러 넷에게 반지름 6m 뇌격 · 그림은 안쪽 셋 + 탱커 힐러 예시',
            start: 0,
            steps: [
              '[마녀의 비행] 북쪽에서 세로 줄기 다섯, 서쪽 총포 전지 넷에서 가로 줄기: 네모 틈에 북쪽부터 원거리 · 탱커 · 근접 · 힐러로 섬.',
              '[마녀의 비행 + 일렉트로레이] 가로세로 직선이 함께 터짐: 네모 틈에서 무사.',
              '[폭발] 안쪽 세로 선 셋이 빛나고 총포 전지는 동쪽에 다시 나타남(예시): 양옆 끝으로 벌리고 가로 줄기 사이는 그대로 지킴.',
              '[마녀사냥: 뇌격] 폭발 · 일렉트로레이와 함께 탱커 힐러 넷에게 반지름 6m 원(예시): 북에서 남으로 벌려 겹치지 않음 → 맞은 넷에게 갈래 번개 디버프.'
            ],
            seq: [
              { s: '가로세로 줄기', cast: '마녀의 비행', by: WT, form: { [WT]: '날개' }, mv: LU(60), bm: { [WT]: { to: [0, -88], leap: 1 } }, face: 180, uface: Object.fromEntries([0, 1, 2, 3].map(i => [NM(GB, i), 90])), mk: [] },
              { s: '함께 터짐', cast: '일렉트로레이', by: GB, face: 180, uface: Object.fromEntries([0, 1, 2, 3].map(i => [NM(GB, i), 90])) },
              { s: '굵어지는 선', cast: '폭발', by: WT, mv: LU(90), bm: { [WT]: { to: C0, leap: 1 } }, face: 180, uface: Object.fromEntries([4, 5, 6, 7].map(i => [NM(GB, i), 270])) },
              { s: '폭발 + 뇌격', cast: '마녀사냥: 뇌격', by: WT, face: 180, uface: Object.fromEntries([4, 5, 6, 7].map(i => [NM(GB, i), 270])), mk: TH, mkc: ORA }
            ],
            roles: [['북쪽에서 둘째 줄', ''], ['북쪽에서 둘째 줄', ''], ['맨 남쪽 줄', '맞은 넷 회복'], ['맨 남쪽 줄', '맞은 넷 회복'], ['남쪽에서 둘째 줄', ''], ['남쪽에서 둘째 줄', ''], ['맨 북쪽 줄', ''], ['맨 북쪽 줄', '']],
            sw: { 2: '바깥 두 선이 먼저 빛나면 양옆이 아니라 가운데 쪽(가운데에서 4m 남짓)으로 모임.' },
            kp: ['안쪽 셋 = 바깥으로', '바깥 둘 = 가운데로'] },

          { h: '마녀사냥 + 갈래 번개: 디버프 없는 넷이 유도', en: 'Witch Hunt + Forked Lightning', cast: '마녀사냥',
            d: [...D0({ md: '날개' }), ZC(C0, 48, 1, 'shade', 1, { c: '#ff8ad0', fall: 0 }), ...BAIT(DP, NEAR, 2), ...TH.map(r => ON(r, NEAR[r], 25, 2, 'bad', 2, { ok: [r], c: '#b080ff' })), DN(C0, 58, 104, 3, 'shade', 3, { c: '#6a8aff', fall: 0 }), ...BAIT(DP, FAR, 4), ...TH.map(r => ON(r, FAR[r], 25, 4, 'bad', 4, { ok: [r], c: '#b080ff' }))],
            cap: '발밑의 마름모가 서로 붙은 분홍 = 가운데에서 가까운 넷 / 떨어진 파랑 = 먼 넷에게 반지름 6m 원 → 이때 갈래 번개를 가진 넷도 반지름 5m 로 터짐 → 디버프 없는 넷이 표식 쪽으로, 가진 넷은 반대쪽 · 실전에서는 둘 중 하나만 나옴 · 그림은 탱커 힐러가 디버프인 예시',
            start: 0,
            steps: [
              '[가까운 경우] 마름모가 붙은 분홍 표시 = 가까운 넷을 노림: 디버프 없는 딜러 넷이 가운데로, 갈래 번개를 가진 탱커 힐러는 남북 끝으로.',
              '[마녀사냥] 가까운 딜러 넷에게 6m 원, 탱커 힐러에게 갈래 번개 5m: 서로 겹치지 않음.',
              '[먼 경우] 마름모가 벌어진 파란 표시 = 먼 넷을 노림: 이번엔 딜러 넷이 남북 끝으로, 갈래 번개를 가진 넷이 가운데로.',
              '[마녀사냥] 먼 딜러 넷에게 6m 원: 두 경우 모두 디버프 없는 넷이 맞는 것이 같음.'
            ],
            seq: [
              { s: '분홍 = 가까이', cast: '마녀사냥', by: WT, mv: NEAR, face: 180, mk: TH, mkc: '#b080ff' },
              { s: '가까운 넷', cast: '마녀사냥', by: WT, face: 180, mk: TH, mkc: '#b080ff' },
              { s: '파랑 = 멀리', cast: '마녀사냥', by: WT, mv: FAR, face: 180, mk: TH, mkc: '#b080ff' },
              { s: '먼 넷', cast: '마녀사냥', by: WT, face: 180, mk: TH, mkc: '#b080ff' }
            ],
            roles: RL(), sw: { 0: '디버프를 가진 사람이 유도까지 맞으면 두 번 맞아 전투불능.' },
            kp: ['디버프 없음 = 유도', '분홍 = 가까이 · 파랑 = 멀리'] },

          { h: '마녀사냥: 외내측 · 내외측 = 네 번 안팎으로 + 둘씩 유도', en: 'Narrowing / Widening Witch Hunt', cast: '마녀사냥: 외내측',
            d: [...D0(), DN(C0, 50, 300, 1, 'warn'), DN(C0, 50, 300, 2), ...BAIT(['T1', 'T2'], W1, 2), ZC(C0, 50, 3), ...BAIT(['H1', 'H2'], W2, 3), DN(C0, 50, 300, 4), ...BAIT(['D1', 'D2'], W3, 4), ZC(C0, 50, 5), ...BAIT(['D3', 'D4'], W4, 5)],
            cap: '외내측 = 도넛(안쪽 10m 안전)부터 · 내외측 = 원(바깥 안전)부터 → 네 번 번갈아 터짐 → 매번 가장 가까운 둘 또는 가장 먼 둘에게 반지름 6m 원 · 가까이 / 멀리도 번갈아 바뀜 → 한 사람이 두 번 맞지 않게 탱커 → 힐러 → 근접 → 원거리 순서로 유도 · 그림은 외내측 · 가까이부터인 예시',
            start: 0,
            steps: [
              '[외내측] 도넛부터 온다는 뜻(예시): 모두 10m 안으로 들어가고, 처음 유도할 탱커 둘은 보스 발밑까지.',
              '[고리형 번개] 10m 바깥이 모두 터지고 가장 가까운 탱커 둘에게 원: 나머지는 원에서 떨어져 안쪽 가장자리.',
              '[원형 번개] 이번엔 10m 원: 모두 밖으로 · 가장 먼 둘을 노리니 힐러 둘이 남쪽 모서리로.',
              '[고리형 번개] 다시 도넛: 안으로 들어가고 가까운 둘 = 근접 둘이 보스 곁에서 받음.',
              '[원형 번개] 마지막 원: 밖으로 나가고 먼 둘 = 원거리 둘이 북쪽 모서리에서 받음.'
            ],
            seq: [
              { s: '안쪽부터', cast: '마녀사냥: 외내측', by: WT, form: { [WT]: '' }, mv: W1, face: 0, mk: [] },
              { s: '안 · 탱커', cast: '고리형 번개', by: WT, face: 0, mk: ['T1', 'T2'], mkc: ORA },
              { s: '밖 · 힐러', cast: '원형 번개', by: WT, mv: W2, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '안 · 근접', cast: '고리형 번개', by: WT, mv: W3, face: 0, mk: ['D1', 'D2'], mkc: ORA },
              { s: '밖 · 원거리', cast: '원형 번개', by: WT, mv: W4, face: 0, mk: ['D3', 'D4'], mkc: ORA }
            ],
            roles: [['첫 번째 유도', ''], ['첫 번째 유도', ''], ['두 번째 유도', ''], ['두 번째 유도', ''], ['세 번째 유도', ''], ['세 번째 유도', ''], ['네 번째 유도', ''], ['네 번째 유도', '']],
            sw: { 0: '시전 이름과 첫 마름모(붙음 / 벌어짐)만 읽으면 나머지 세 번은 모두 번갈아 바뀜.' },
            kp: ['탱 → 힐 → 근 → 원', '안팎 · 원근 모두 번갈아'] }
        ] },

      { id: 'ar4s1', name: '일렉트로프 전개', color: PUR,
        wake: '번갯불 광선에 맞은 횟수 = 뒤에 터지는 번갯불의 크기.',
        cards: [
          { h: '일렉트로프 전개: 지뢰가 맞은 횟수 → 측면 번갯불 + 별', en: 'Electrope Edge 1 · Sidewise Spark · Four / Eight Star', cast: '일렉트로프 전개',
            d: [...D0(), ...MP.map((p, i) => ({ b: NM(MN, i), xy: p, r: 7, c: MNC, sq: 1, out: 'fade', nl: i ? 1 : 0, look: C0 })), ...[[0, 0], [1, 0.15], [0, 0.7], [2, 0.85], [1, 1.4], [3, 1.55]].map(([i, dl]) => BQ(C0, MP[i], 25, 2, 'bad', 2, { dl, c: '#c0a0ff' })), SIDE(C0, 90, 3, 'warn'), SQR([-50, -50], 100, 3, 'warn'), SQR([50, -50], 100, 3, 'warn'), SQR(MP[2], 50, 3, 'warn'), SQR(MP[3], 50, 3, 'warn'),
              SIDE(C0, 90, 4), SQR([-50, -50], 100, 4), SQR([50, -50], 100, 4), SQR(MP[2], 50, 4), SQR(MP[3], 50, 4), ...PAIR(LPR, MPR, 30, 4)],
            cap: '네 모서리 칸에 전기 지뢰 → 보스가 광선을 두 줄기씩 세 번 쏨 → 두 번 맞은 지뢰 = 네 등분 한 칸 전체(20m) · 한 번 맞은 지뢰 = 그 모서리 칸(10m)만 → 측면 번갯불의 안전한 쪽과 겹치는 곳에서 네 개의 별 = 둘씩 / 여덟 개의 별 = 저마다 · 배치는 예시',
            start: 0,
            steps: [
              '[전기 지뢰] 네 모서리 칸에 지뢰가 생김: 광선을 피해 보스와 모서리를 잇는 대각에서 비켜서 셈할 준비.',
              '[번갯불 광선] 두 줄기씩 세 번: 북쪽 둘은 두 번, 남쪽 둘은 한 번 맞음(예시) → 두 번 맞은 쪽 절반은 못 쓴다고 기억.',
              '[측면 번갯불] 보스 오른손에 번개(예시): 북쪽과 동쪽이 모두 위험 → 남서쪽에서 모서리 칸을 뺀 ㄴ자 안으로 · 시전 중에 네 개의 별이면 둘씩.',
              '[번갯불 + 별] 지뢰 · 측면 번갯불 · 별이 함께 터짐: 네 짝이 6m 넘게 벌려 무사.'
            ],
            seq: [
              { s: '지뢰 넷', cast: '일렉트로프 전개', by: WT, mv: CLK(34), face: 0, mk: [] },
              { s: '광선 세 번', cast: '번갯불 광선', by: WT, mv: { T1: P(15, 40), H2: P(90, 40), T2: P(180, 40), H1: P(270, 40), D4: P(70, 60), D2: P(160, 60), D1: P(200, 60), D3: P(290, 60) }, face: 0, form: { [MN]: { lb: '두 번' }, [NM(MN, 1)]: { lb: '두 번' }, [NM(MN, 2)]: { lb: '한 번' }, [NM(MN, 3)]: { lb: '한 번' } } },
              { s: 'ㄴ자 안으로', cast: '측면 번갯불', by: WT, form: { [WT]: '번개오른' }, mv: LPR, face: 0 },
              { s: '한꺼번에', cast: '측면 번갯불', by: WT, face: 0 }
            ],
            roles: [['D1과 짝', ''], ['D2와 짝', ''], ['D3과 짝', ''], ['D4와 짝', ''], ['T1과 짝', ''], ['T2와 짝', ''], ['H1과 짝', ''], ['H2와 짝', '']],
            sw: { 2: '여덟 개의 별이면 같은 ㄴ자 안에서 저마다 6m 넘게 산개: 보스 곁 T1 · D1 · D2, 가운데 T2, 벽 쪽 D3 · H1 · H2 · D4(예시).' },
            kp: ['두 번 맞은 쪽 버리기', '넷 = 둘씩 · 여덟 = 산개'] },

          { h: '위키드 졸트 = 탱커 직선 두 번', en: 'Wicked Jolt ×2', cast: '위키드 졸트',
            d: [...D0(), BQ(C0, [0, -112], 25, 1, 'warn'), BQ(C0, [0, -112], 25, 2, 'bad', 2, { c: TBC, ok: ['T1'] }), BQ(C0, [0, -112], 25, 3, 'bad', 3, { c: TBC, ok: ['T2'] })],
            cap: '너비 5m 직선 강한 공격이 3초 사이로 두 번 → 첫 발 뒤 다른 탱커가 도발해 둘째 발을 받거나, 한 탱커가 무적으로 둘 다 받음 · 나머지는 직선 밖 · 그림은 교대 예시',
            start: 0,
            steps: [
              '[위키드 졸트] 보스가 T1을 겨눔: 북쪽 직선을 비우고 T1은 방어 기술.',
              '[위키드 졸트] 첫 발을 T1이 받음: 맞자마자 T2가 도발.',
              '[위키드 졸트] 둘째 발을 T2가 받음: 힐러가 두 탱커를 바로 회복.'
            ],
            seq: [
              { s: '겨누기', cast: '위키드 졸트', by: WT, form: { [WT]: '' }, mv: HOME, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '첫 발', cast: '위키드 졸트', by: WT, face: 'T1', aggro: { [WT]: 'T2' }, mk: ['T1'], mkc: TBC },
              { s: '둘째 발', cast: '위키드 졸트', by: WT, mv: { T1: [22, -28], T2: [0, -28] }, face: 'T2', mk: ['T2'], mkc: TBC }
            ],
            roles: [['첫 발', '방어 기술 / 무적'], ['도발 → 둘째 발', '방어 기술 / 무적'], ['탱커 회복', ''], ['탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['직선 두 번'] },

          { h: '축뢰 장치 + 번개 감옥 1: 짧은 넷이 횟수대로', en: 'Electrope Edge 2 · Lightning Cage 1', cast: '번개 감옥',
            d: [...D0(), ...[['T1', 0], ['H1', 0.1], ['T1', 0.8], ['D1', 0.9], ['D2', 1.6], ['T1', 1.7], ['H1', 2.4], ['D1', 2.5]].map(([r, dl]) => BQ(C0, P({ T1: 0, H1: 270, D1: 225, D2: 135 }[r], 112), 25, 2, 'buf', 2, { dl, c: '#c0a0ff' })), ...CG(3, 'warn'), ...CG(4, 'bad'), SQR(CG1.H1, 120, 4, 'bad', 4, { ok: ['H1'], c: PUR }), SQR(CG1.D2, 120, 4, 'bad', 4, { ok: ['D2'], c: PUR }), SQR(CG1.T1, 200, 4, 'bad', 4, { ok: ['T1'], c: PUR }), SQR(CG1.D1, 200, 4, 'bad', 4, { ok: ['D1'], c: PUR })],
            cap: '축뢰 장치 = 탱커 힐러 둘 · 딜러 둘은 22초, 나머지 넷은 42초 → 번갯불 광선에 맞은 횟수만큼 번갯불이 커짐: 두 번 = 24m 네모 · 세 번 = 40m 네모 → 번개 감옥의 8m 칸 가운데 안전한 칸에서 터뜨림 → 안전한 칸 셋이 이어진 변을 북쪽으로 삼음 · 배정은 예시',
            start: 0,
            steps: [
              '[축뢰 장치] 짧은 디버프 넷(T1 · H1 · D1 · D2 예시)과 긴 디버프 넷: 저마다 떨어져 서서 내 횟수를 셀 준비.',
              '[번갯불 광선] 네 번에 걸쳐 쏨: 짧은 넷은 두 번 또는 세 번 맞음(예시: T1 · D1 세 번, H1 · D2 두 번) · 긴 넷은 한 번 또는 두 번.',
              '[번개 감옥] 8m 칸들이 물듦: 안전한 칸이 가운데 하나뿐인 변이 북쪽 → 긴 넷은 그 칸, 두 번은 위쪽 양옆, 세 번은 아래쪽 모서리 · 탱커 힐러 왼쪽 · 딜러 오른쪽.',
              '[번갯불] 감옥과 짧은 넷의 번갯불이 함께 터짐: 네모들이 북쪽 칸만 비켜 감.'
            ],
            seq: [
              { s: '축뢰 장치', cast: '일렉트로프 전개', by: WT, mv: CLK(40), face: 0, mk: R8, mkc: { T1: PUR, H1: PUR, D1: PUR, D2: PUR, T2: SKY, H2: SKY, D3: SKY, D4: SKY } },
              { s: '횟수 세기', cast: '번갯불 광선', by: WT, face: 0, mk: ['T1', 'H1', 'D1', 'D2'], mkc: PUR },
              { s: '칸 고르기', cast: '번개 감옥', by: WT, mv: CG1, face: 0, mk: ['T1', 'H1', 'D1', 'D2'], mkc: PUR },
              { s: '번갯불', cast: '번개 감옥', by: WT, face: 0, mk: ['T1', 'H1', 'D1', 'D2'], mkc: PUR }
            ],
            roles: [['왼쪽', '횟수 세기'], ['왼쪽', '횟수 세기'], ['왼쪽', '횟수 세기'], ['왼쪽', '횟수 세기'], ['오른쪽', '횟수 세기'], ['오른쪽', '횟수 세기'], ['오른쪽', '횟수 세기'], ['오른쪽', '횟수 세기']],
            sw: { 2: '북쪽은 매번 바뀜 → 징이 아니라 안전한 칸이 하나만 남은 변을 찾음.' },
            kp: ['두 번 = 위쪽 양옆', '세 번 = 아래 모서리'] },

          { h: '측면 번갯불 + 별 → 번개 감옥 2: 긴 넷 차례', en: 'Sidewise Spark + Star → Lightning Cage 2', cast: '번개 감옥',
            d: [...D0(), SIDE(C0, 270, 1, 'warn'), SIDE(C0, 270, 2), ...PAIR(STR, [['T1', 'T2'], ['D2', 'D4'], ['H1', 'H2'], ['D1', 'D3']], 30, 2), ...CG(3, 'warn', 1), ...CG(4, 'bad', 1), SQR(CG2.H2, 120, 4, 'bad', 4, { ok: ['H2'], c: PUR }), SQR(CG2.D4, 120, 4, 'bad', 4, { ok: ['D4'], c: PUR }), SQR(CG2.T2, 200, 4, 'bad', 4, { ok: ['T2'], c: PUR }), SQR(CG2.D3, 200, 4, 'bad', 4, { ok: ['D3'], c: PUR })],
            cap: '사이에 측면 번갯불 + 네 개의 별 / 여덟 개의 별 → 별을 맞으면 긴 넷의 횟수가 하나 늘어남 → 둘씩이면 같은 횟수끼리 짝: 탱커 힐러 세 번 = 북, 두 번 = 남 · 딜러 두 번 = 보스 발밑, 세 번 = 바깥 → 두 번째 감옥은 긴 넷이 첫 번째와 같은 방법 · 그림은 동쪽이 새 북쪽인 예시',
            start: 0,
            steps: [
              '[측면 번갯불] 보스 왼손에 번개(예시): 안전한 동쪽 절반에서 같은 횟수끼리 짝을 지음.',
              '[네 개의 별] 측면 번갯불과 함께 반지름 6m 쉐어 넷: 짝끼리 나눠 맞고, 긴 디버프 넷은 횟수가 하나 늘어남.',
              '[번개 감옥] 칸이 다시 물듦: 이번 북쪽은 동쪽 변(예시) → 끝난 짧은 넷이 안전한 칸, 긴 넷이 횟수대로 자리.',
              '[번갯불] 감옥과 긴 넷의 번갯불이 함께 터짐: 동쪽 칸에서 무사.'
            ],
            seq: [
              { s: '짝짓기', cast: '측면 번갯불', by: WT, form: { [WT]: '번개왼' }, mv: STR, face: 0, mk: ['T2', 'H2', 'D3', 'D4'], mkc: SKY },
              { s: '별 + 절반', cast: '네 개의 별', by: WT, face: 0, mk: ['T2', 'H2', 'D3', 'D4'], mkc: SKY },
              { s: '칸 고르기', cast: '번개 감옥', by: WT, form: { [WT]: '' }, mv: CG2, face: 0, mk: ['T2', 'H2', 'D3', 'D4'], mkc: SKY },
              { s: '번갯불', cast: '번개 감옥', by: WT, face: 0, mk: ['T2', 'H2', 'D3', 'D4'], mkc: SKY }
            ],
            roles: [['세 번끼리', '북쪽'], ['세 번끼리', '북쪽'], ['두 번끼리', '남쪽'], ['두 번끼리', '남쪽'], ['세 번끼리', '바깥'], ['두 번끼리', '발밑'], ['세 번끼리', '바깥'], ['두 번끼리', '발밑']],
            sw: { 1: '여덟 개의 별이면 짝 없이 안전한 절반에 저마다 산개.' },
            kp: ['별을 맞으면 +1', '두 번째 감옥 = 긴 넷'] },

          { h: '위키드 볼트 = 쉐어 다섯 번', en: 'Wicked Bolt ×5', cast: '위키드 볼트',
            d: [...D0(), ON('H1', [0, 34], 25, 2, 'buf', 2, { c: GRN })],
            cap: '한 명에게 반지름 5m 쉐어 표식 → 다섯 번 이어서 나눠 맞음 → 경감을 켜고 끝까지 모여 있음 · 대상은 예시',
            start: 0,
            steps: [
              '[위키드 볼트] H1에게 쉐어 표식(예시): 보스 남쪽 발밑으로 모두 모임.',
              '[위키드 볼트] 다섯 번 이어지는 쉐어: 흩어지지 말고 광역 치유를 이어 감.'
            ],
            seq: [
              { s: '쉐어 표식', cast: '위키드 볼트', by: WT, mv: S(CLU([0, 34]), { H1: [0, 34], D1: [14, 26] }), face: 180, mk: ['H1'], mkc: GRN },
              { s: '다섯 번', cast: '위키드 볼트', by: WT, face: 180, hits: { n: 5 }, mk: ['H1'], mkc: GRN }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['끝까지 모이기'] }
        ] },

      { id: 'ar4s2', name: '전자류 · 이식', color: BLU,
        wake: '치사량 방전을 피하려면 이온 클러스터 디버프 세 겹을 전자류 세 번으로 모두 지워야 함.',
        cards: [
          { h: '이온 클러스터 → 대포 집중 연사: 세 줄이 무너짐', en: 'Ion Cluster → Stampeding Thunder', cast: '이온 클러스터',
            d: [...D0(), BQ([-25, -112], [-25, 112], 150, 2, 'warn'), BQ([-25, -112], [-25, 112], 150, 3), BQ([-25, -112], [-25, 112], 150, 4), LEFT(75, 50, 5)],
            cap: '이온 클러스터 = 넷은 양전자(노랑) · 넷은 음전자(파랑) 세 겹 → 큰 대포가 겨눈 세 줄에 다섯 번 강한 피해 → 마지막 한 발에 바닥이 무너짐 → 남는 한 줄(너비 10m)로 · 겨눈 쪽과 색 배정은 예시',
            start: 0,
            steps: [
              '[이온 클러스터] 네 명씩 양전자(노랑)와 음전자(파랑) 디버프 세 겹: 내 색을 확인.',
              '[대포 집중 연사] 북쪽 끝의 보스가 서쪽으로 몸을 틂(예시): 겨누지 않은 맨 동쪽 한 줄 안으로.',
              '[대포 집중 연사] 서쪽 세 줄에 다섯 번 강한 피해: 동쪽에서 무사.',
              '[바닥 파괴] 예고 없는 마지막 한 발이 같은 곳에: 돌아가지 않고 기다림.',
              '[남은 바닥] 서쪽은 무너지고 보스가 남은 한 줄 가운데로: 남북으로 넷씩 갈라섬.'
            ],
            seq: [
              { s: '내 색', cast: '이온 클러스터', by: WT, mv: HOME, face: 'T1', mk: R8, mkc: IONC },
              { s: '대포 방향', cast: '대포 집중 연사', by: WT, mv: COL(75, -42), bm: { [WT]: { to: [0, -84], leap: 1 } }, form: { [WT]: '대포' }, face: 200, mk: R8, mkc: IONC },
              { s: '다섯 번', cast: '대포 집중 연사', by: WT, face: 200, hits: { n: 5 }, mk: R8, mkc: IONC },
              { s: '바닥 파괴', cast: '대포 집중 연사', by: WT, face: 200, mk: R8, mkc: IONC },
              { s: '남북으로', mv: S(LINE4(['T2', 'H1', 'D2', 'D3'], -1), LINE4(['T1', 'H2', 'D1', 'D4'], 1)), bm: { [WT]: { to: [75, 0], leap: 1 } }, face: 0, mk: R8, mkc: IONC }
            ],
            roles: RL(), sw: { 3: '일반과 달리 마지막 한 발에 바닥 표시가 없음.' },
            kp: ['내 색 확인', '마지막 한 발까지'] },

          { h: '전자류: 내 색과 반대인 빛을 맞고 → 디버프 자리', en: 'Electron Stream', cast: '전자류',
            d: [LEFT(75, 50), ...D0({ md: '대포', xy: [75, 0] }).slice(1), BQ([75, 0], [75, -112], 50, 1, 'warn', 1, { c: YEL }), BQ([75, 0], [75, 112], 50, 1, 'warn', 1, { c: BLU }), BQ([75, 0], [75, -112], 50, 2, 'buf', 2, { c: YEL }), BQ([75, 0], [75, 112], 50, 2, 'buf', 2, { c: BLU }), ...['H1', 'D2', 'H2', 'D4'].flatMap(r => [ON(r, DEB[r], 10, 4, 'bad', 4, { ok: [r], c: BLU })]), CN(DEB.D3, 180, 25, 4, 'buf', 4, { c: PUR }), CN(DEB.D1, 0, 25, 4, 'buf', 4, { c: PUR }), BQ([75, 0], [75, -112], 50, 5, 'buf', 5, { c: BLU }), BQ([75, 0], [75, 112], 50, 5, 'buf', 5, { c: YEL })],
            cap: '보스 앞뒤로 노란 양전자류와 파란 음전자류 → 내 디버프와 반대 색을 맞아야 한 겹이 지워짐 · 가장 앞사람이 더 아프니 탱커가 앞 → 맞고 나면 새 디버프: 대뢰(파랑) = 원 2m 또는 고리 10m 바깥 · 도뢰(보라) = 가장 가까운 / 먼 사람에게 부채꼴 · 과잉 축뢰(초록) = 도뢰를 맞아야 지워짐 → 세 번 되풀이 · 배정은 예시',
            start: 0,
            steps: [
              '[전자류] 북쪽이 노랑, 남쪽이 파랑(예시): 음전자(파랑)는 북쪽, 양전자(노랑)는 남쪽 · 탱커가 보스에 가장 가깝게.',
              '[양전자류 + 음전자류] 40m × 10m 두 빛을 넷씩 나눠 맞음: 디버프 한 겹이 지워지고 새 디버프가 하나씩 붙음.',
              '[디버프 자리] 보스를 북쪽으로 봄: 대뢰는 왼쪽 앞 = 탱커 힐러 · 오른쪽 앞 = 딜러, 도뢰는 칸 한가운데, 과잉 축뢰는 도뢰 바로 앞.',
              '[원형 뇌류 + 도뢰류] 대뢰 넷이 터지고 도뢰의 부채꼴이 과잉 축뢰를 지움: 한 명이라도 못 지우면 대방전으로 모두 크게 다침.',
              '[전자류] 둘째 · 셋째에는 색이 새로 정해짐: 북쪽이 파랑으로 바뀌면 남북을 맞바꿈(예시).'
            ],
            seq: [
              { s: '반대 색으로', cast: '전자류', by: WT, mv: S(LINE4(['T2', 'H1', 'D2', 'D3'], -1), LINE4(['T1', 'H2', 'D1', 'D4'], 1)), face: 0, mk: R8, mkc: IONC },
              { s: '빛 맞기', cast: '전자류', by: WT, face: 0, mk: R8, mkc: IONC },
              { s: '디버프 자리', mv: DEB, face: 0, mk: R8, mkc: { H1: BLU, D2: BLU, H2: BLU, D4: BLU, D3: PUR, D1: PUR, T1: '#40c060', T2: '#40c060' } },
              { s: '터짐', cast: '도뢰류', face: 0, mk: R8, mkc: { H1: BLU, D2: BLU, H2: BLU, D4: BLU, D3: PUR, D1: PUR, T1: '#40c060', T2: '#40c060' } },
              { s: '색이 바뀌면', cast: '전자류', by: WT, mv: S(LINE4(['T2', 'H1', 'D2', 'D3'], 1), LINE4(['T1', 'H2', 'D1', 'D4'], -1)), face: 0, mk: R8, mkc: IONC }
            ],
            roles: [['맨 앞', '방어 기술'], ['맨 앞', '방어 기술'], ['넷 회복', ''], ['넷 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '고리형 뇌류(10m 바깥이 터짐)여도 자리는 같음 → 여덟 명이 모두 서로 10m 안에 있으면 됨.' },
            kp: ['반대 색 맞기', '도뢰 앞 = 과잉 축뢰'] },

          { h: '일렉트로프 이식: 번개 필드 일곱 번 + 짝이 직선 막아 주기', en: 'Electrope Transplant · Fulminous Field', cast: '일렉트로프 이식',
            d: [...D0({ xy: [75, 0] }), ...FF(0, 1, 'warn'), ...FF(0, 2), ...FF(22.5, 3), ...FF(0, 4), ...FF(22.5, 5), ...FF(0, 6), ...DP.map(r => ON(r, TP(22.5)[r], 30, 6, 'bad', 6, { ok: [r], c: ORA })), ...FF(22.5, 7), ...[45, 135, 225, 315].map(a => BQ(C0, P(a, 160), 50, 7, 'buf', 7, { c: '#ffb040' })), ...FF(0, 8)],
            cap: '30도 부채꼴 여덟이 3초마다 22.5도씩 엇갈려 일곱 번 → 방금 안전했던 틈과 방금 터진 자리를 번갈아 밟음 → 다섯 번째에 탱커 힐러 또는 딜러 넷에게 반지름 6m 원 → 여섯 번째에 그 넷을 겨눈 너비 10m 직선이라 맞지 않은 짝이 앞을 막음 → 한 번 더 되풀이(남은 조) · 그림은 딜러부터 맞는 예시',
            start: 0,
            steps: [
              '[번개 필드] 바닥이 복구되고 보스가 남쪽을 봄: 대각마다 둘씩(남동 T1 · D3, 남서 T2 · D4, 북동 D1 · H1, 북서 D2 · H2) 부채꼴 사이 틈에 앞뒤로 벌려 섬.',
              '[번개 필드] 첫 부채꼴 여덟: 틈에서 무사.',
              '[번개 필드] 둘째는 방금 비었던 틈으로: 방금 터진 대각 자리로 한 걸음.',
              '[번개 필드] 셋째: 다시 틈으로 한 걸음.',
              '[번개 필드] 넷째: 또 대각 자리로 한 걸음.',
              '[국지 번개] 다섯째 부채꼴과 함께 딜러 넷에게 6m 원(예시): 틈에서 앞뒤로 벌려 남의 원에 들지 않음.',
              '[번개 전류] 여섯째와 함께 방금 맞은 넷을 겨눈 직선: 대각 자리에서 맞지 않은 짝이 보스 쪽 앞에 서서 막음.',
              '[번개 필드] 일곱째: 마지막으로 틈으로 비킴 · 5초 뒤 같은 순서가 남은 조로 한 번 더.'
            ],
            seq: [
              { s: '대각에 둘씩', cast: '일렉트로프 이식', by: WT, form: { [WT]: '' }, mv: TP(22.5), bm: { [WT]: { to: C0, leap: 1 } }, face: 180, mk: [] },
              { s: '첫째', cast: '번개 필드', by: WT, face: 180 },
              { s: '둘째', cast: '번개 필드', by: WT, mv: TP(0), face: 180 },
              { s: '셋째', cast: '번개 필드', by: WT, mv: TP(22.5), face: 180 },
              { s: '넷째', cast: '번개 필드', by: WT, mv: TP(0), face: 180 },
              { s: '다섯째 + 원', cast: '국지 번개', by: WT, mv: TP(22.5), face: 180, mk: DP, mkc: ORA },
              { s: '여섯째 + 직선', cast: '번개 전류', by: WT, mv: TPB, face: 180, mk: DP, mkc: ORA },
              { s: '일곱째', cast: '번개 필드', by: WT, mv: TPC(22.5), face: 180, mk: [] }
            ],
            roles: [['남동쪽 앞', '짝 막아 주기'], ['남서쪽 앞', '짝 막아 주기'], ['북동쪽 뒤', '짝 막아 주기'], ['북서쪽 뒤', '짝 막아 주기'], ['북동쪽 앞', '짝 막아 주기'], ['북서쪽 앞', '짝 막아 주기'], ['남동쪽 뒤', '짝 막아 주기'], ['남서쪽 뒤', '짝 막아 주기']],
            sw: { 6: '국지 번개를 맞은 사람은 직선까지 맞으면 전투불능 → 안 맞은 짝이 반드시 보스에 더 가깝게.' },
            kp: ['틈 ↔ 터진 자리', '안 맞은 사람이 앞'] },

          { h: '영혼 충격 → 충격 → 낙뢰 대포: 남쪽 새 바닥으로', en: 'Soulshock → Impact ×2 → Cannonbolt', cast: '영혼 충격',
            d: [...D0()],
            cap: '전체 피해가 네 번 잇달아 → 마지막 낙뢰 대포는 50m 넉백 → 보스 남쪽(C 징 앞)에 모여 있어야 남쪽의 새 바닥에 내려앉음 · 그림은 이 바닥의 남쪽 끝까지만 보임',
            start: 0,
            steps: [
              '[영혼 충격] 보스 남쪽 발밑에 모두 모임: 조금만 옆으로 서도 새 바닥을 벗어남.',
              '[영혼 충격 + 충격 두 번] 전체 피해 세 번: 경감을 몰아 쓰고 광역 치유를 이어 감.',
              '[낙뢰 대포] 넷째 전체 피해와 함께 남쪽으로 50m 날아감: 남쪽을 향해 똑바로 밀려나 후반 바닥에 내려앉음.'
            ],
            seq: [
              { s: '남쪽에 모이기', by: WT, mv: S(CLU([0, 34]), { D1: [14, 26], H1: [0, 34] }), face: 180, mk: [] },
              { s: '세 번', cast: '영혼 충격', by: WT, face: 180, tint: FLASH, hits: { n: 3 } },
              { s: '날아감', cast: '낙뢰 대포', by: WT, face: 180, tint: FLASH, kb: { dir: 180, d: 38, who: R8, arrow: true } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            sw: { 0: '징 C 와 보스 사이 한가운데에 서면 똑바로 날아감.' },
            kp: ['남쪽 가운데 모이기', '전체 피해 네 번'] }
        ] },

      { id: 'ar4s3', name: '준비 · 꼬리와 칼', color: RED,
        wake: '후반 바닥 = 가로 40m × 세로 30m(10m 칸 열둘) · 보스는 북쪽 끝에 붙어 상반신만 내밂 · 붉은 점 둘 = 꼬리가 내려찍는 자리 · 전반의 징이 없으니 칸과 붉은 점으로 자리를 잡음.',
        cards: [
          { h: '교차 꼬리 난격 = 전체 피해 아홉 번 → 탱커 리미트 브레이크 3', en: 'Cross Tail Switch', cast: '교차 꼬리 난격',
            d: [...D2()],
            cap: '후반이 열리자마자 아주 강한 전체 피해가 아홉 번 → 탱커 리미트 브레이크 3단계로 받음 · 시전 막대가 거의 다 찼을 때 써야 여러 번을 막음 → 그 위에 경감과 광역 치유',
            start: HM2,
            steps: [
              '[교차 꼬리 난격] 시전이 시작됨: 모두 보스 앞에 모이고 T1이 시전 막대 끝무렵에 리미트 브레이크 3단계를 씀(예시).',
              '[교차 꼬리 난격] 아홉 번 이어지는 전체 피해: 경감을 겹치고 끝까지 광역 치유.'
            ],
            seq: [
              { s: '리미트 브레이크 준비', cast: '교차 꼬리 난격', by: WT, mv: HM2, tg: TGT(WT), face: 180, mk: ['T1'], mkc: '#ffd040' },
              { s: '아홉 번', cast: '교차 꼬리 난격', by: WT, face: 180, tint: FLASH, hits: { n: 9 }, mk: ['T1'], mkc: '#ffd040' }
            ],
            roles: [['', '리미트 브레이크 3'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['탱커 리미트 브레이크 3', '아홉 번'] },

          { h: '위키드 불꽃 + 꼬리검: 벽 틈 → 비는 줄에서 쉐어 네 번', en: 'Wicked Blaze + Sabertail', cast: '위키드 불꽃',
            d: [...D2(), ...EXA(0, 1, 'warn'), ...XAR(1), ...EXA(0, 2), ...EXA(1, 3), ...EXA(2, 4), ...[2, 3, 4].flatMap(n => ['H1', 'H2'].map(r => ON(r, n === 2 ? XW[r] : XS[r], 50, n, 'buf', n, { c: GRN })))],
            cap: '꼬리검 = 반지름 6m 원이 네 × 네 로 깔리고 화살표 방향으로 6.5m 씩 나아가며 터짐 → 첫 폭발은 옆 벽의 원과 원 사이 틈에서 → 맞은편 끝 화살표가 바깥을 향한 가로 칸은 나에게 날아오는 불이 없음 → 그 칸으로 → 그동안 두 힐러에게 반지름 10m 쉐어가 네 번 · 화살표는 예시',
            start: 0,
            steps: [
              '[꼬리검] 원 열여섯과 화살표: 1조(T1 · H1 · D1 · D3)는 서쪽 벽, 2조(T2 · H2 · D2 · D4)는 동쪽 벽의 원 사이 틈에 붙고 맞은편 끝 화살표를 읽음.',
              '[위키드 불꽃 + 꼬리검] 첫 폭발과 두 힐러 쉐어가 함께: 벽 틈에서 무사.',
              '[칸 이동] 맞은편 화살표대로 옮김: 동쪽 끝에서 바깥을 향한 화살표는 셋째 칸 → 1조는 서쪽 셋째 칸 · 서쪽 끝은 둘째 칸 → 2조는 동쪽 둘째 칸(예시).',
              '[위키드 불꽃] 불길이 지나가는 동안 힐러 곁에서 네 번까지 나눠 맞음: 광역 치유를 이어 감.'
            ],
            seq: [
              { s: '화살표 읽기', cast: '위키드 불꽃', by: WT, mv: XW, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '첫 폭발', cast: '위키드 불꽃', by: WT, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '비는 칸으로', cast: '꼬리검', by: WT, mv: XS, face: 180, mk: ['H1', 'H2'], mkc: GRN },
              { s: '네 번까지', cast: '위키드 불꽃', by: WT, face: 180, hits: { n: 2 }, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: [['서쪽 벽', ''], ['동쪽 벽', ''], ['1조 쉐어 대상', '광역 치유'], ['2조 쉐어 대상', '광역 치유'], ['서쪽 벽', ''], ['동쪽 벽', ''], ['서쪽 벽', ''], ['동쪽 벽', '']],
            sw: { 0: '맨 남쪽 칸과 가운데 두 세로 칸은 언제나 불길이 지나감 → 위쪽 세 칸 가운데서만 고름.' },
            kp: ['맞은편 화살표가 바깥 = 안전', '쉐어 네 번'] },

          { h: '위키드 스페셜: 불타는 칼 = 바깥 · 보라 발톱 = 가운데', en: 'Wicked Special', cast: '위키드 스페셜',
            d: [...D2(), SPF(1, 'warn'), SPF(2), ...SPS(3, 'warn'), ...SPS(4)],
            cap: '바닥 표시 없이 보스 모습만 보고 피함: 칼이 주황으로 타오름 = 가운데 너비 20m · 양옆 발톱이 보라로 번쩍임 = 양옆 너비 15m 씩 · 실전에서는 한 번에 하나만 나옴',
            start: 0,
            steps: [
              '[위키드 스페셜] 칼이 주황 불길로 타오름: 가운데 두 칸을 비우고 양옆 바깥 칸으로.',
              '[위키드 스페셜] 가운데 20m가 터짐: 바깥 칸에서 무사.',
              '[위키드 스페셜] 양옆에 보라 발톱이 번쩍임: 가운데 10m 안으로.',
              '[위키드 스페셜] 양옆 15m 씩이 터짐: 가운데에서 무사.'
            ],
            seq: [
              { s: '불타는 칼', cast: '위키드 스페셜', by: WT, form: F2('검'), mv: SID, face: 180, mk: [] },
              { s: '가운데', cast: '위키드 스페셜', by: WT, face: 180 },
              { s: '보라 발톱', cast: '위키드 스페셜', by: WT, form: F2('발톱'), mv: MIDS, face: 180 },
              { s: '양옆', cast: '위키드 스페셜', by: WT, face: 180 }
            ],
            roles: RL(), sw: { 2: '가운데 두 칸을 다 쓰면 안 됨 → 가운데 금에서 좌우 5m 안.' },
            kp: ['주황 = 바깥', '보라 = 가운데'] },

          { h: '겨자 폭탄: 줄은 탱커 → 안 맞은 둘에게 넘기기', en: 'Mustard Bomb · Kindling Cauldron', cast: '겨자 폭탄',
            d: [...D2(), TE('T1', WT, MU1.T1, [-14, -84], 1, 1, ORA), TE('T2', WT, MU1.T2, [14, -84], 1, 1, ORA), ...['T1', 'T2'].map(r => ON(r, MU1[r], 30, 2, 'bad', 2, { ok: [r], c: TBC })), ...['D1', 'D3', 'H1', 'D4'].map(r => ON(r, MU1[r], 30, 2, 'bad', 2, { ok: [r], c: ORA })), ...['H2', 'D2'].map(r => ON(r, MU3[r], 30, 5, 'bad', 5, { ok: [r], c: ORA }))],
            cap: '두 줄이 무작위 둘에게 이어짐 → 탱커 둘이 가로챔 → 탱커에게 강한 반지름 6m 원 + 겨자 폭탄 디버프, 같은 때 나머지 여섯 가운데 넷에게 불꽃 점화 6m → 맞지 않은 둘에게 닿아 디버프를 넘김 → 넘겨받은 둘만 앞으로 나가 터뜨림 · 맞는 사람은 예시',
            start: 0,
            steps: [
              '[겨자 폭탄] 보스에게서 줄 둘: 탱커가 가로채고 앞줄 D1 · T1 · T2 · D2, 뒷줄 D3 · H1 · H2 · D4로 한 칸에 한 명씩.',
              '[겨자 폭탄] 탱커 둘은 겨자 폭탄, 나머지 넷(예시: D1 · D3 · H1 · D4)은 불꽃 점화 6m 원: H2와 D2만 맞지 않음.',
              '[넘기기] 맞지 않은 사람을 서쪽부터 찾음: T1은 H2에게, T2는 D2에게 닿아 디버프를 넘김.',
              '[자리 나누기] 둘은 앞, 여섯은 뒤: 넘겨받은 H2와 D2는 앞쪽 좌우로 벌리고, 나머지 여섯은 뒤로 물러남.',
              '[겨자 폭탄] 디버프가 끝나며 둘이 6m 로 터짐: 다른 사람에게 닿지 않아 무사.'
            ],
            seq: [
              { s: '줄 가로채기', cast: '겨자 폭탄', by: WT, form: F2(''), mv: MU1, face: 180, mk: ['T1', 'T2'], mkc: ORA },
              { s: '여섯 개의 원', cast: '겨자 폭탄', by: WT, face: 180, mk: ['T1', 'T2'], mkc: ORA },
              { s: '넘기기', mv: MU2, face: 180, mk: ['T1', 'T2'], mkc: ORA },
              { s: '앞뒤로', mv: MU3, face: 180, mk: ['H2', 'D2'], mkc: ORA },
              { s: '폭발', cast: '겨자 폭탄', by: WT, face: 180, mk: ['H2', 'D2'], mkc: ORA }
            ],
            roles: [['줄 → 넘기기', '방어 기술'], ['줄 → 넘기기', '방어 기술'], ['뒷줄', ''], ['뒷줄', ''], ['앞줄 끝', ''], ['앞줄 끝', ''], ['뒷줄 끝', ''], ['뒷줄 끝', '']],
            sw: { 2: '넘길 순서(예시) D1 → D3 → H1 → H2 → D4 → D2: 맞지 않은 둘 가운데 앞사람은 T1, 뒷사람은 T2.' },
            kp: ['줄 = 탱커', '안 맞은 둘에게 넘기기'] },

          { h: '속성 변환 → 꼬리 찌르기: 불이면 피하고 물이면 밀리기', en: 'Aetherial Conversion → Tail Thrust', cast: '속성 변환',
            d: [...D2(), ZC([-50, 0], 90, 2, 'bad', 2, { clip: 1 }), ZC([50, 0], 90, 3, 'bad', 3, { clip: 1 })],
            cap: '두 꼬리에 같은 속성을 담음 → 먼저 빛난 꼬리부터 붉은 점을 내려찍음 → 화염 꼬리(주황) = 반지름 18m 원 · 물보라 꼬리(파랑) = 붉은 점에서 25m 넉백, 넉백 방지로 막을 수 없음 → 한 기술 뒤에 쓰는 저장 기술이라 순서를 기억 · 서쪽부터인 예시',
            start: 0,
            steps: [
              '[속성 변환] 두 꼬리가 주황으로 물들고 서쪽이 먼저 빛남(예시): 반대쪽인 동쪽 안쪽 칸 북쪽 끝에 섬.',
              '[화염 꼬리] 서쪽 붉은 점에서 반지름 18m: 동쪽에서 무사.',
              '[화염 꼬리] 이어서 동쪽 붉은 점: 서쪽 안쪽 칸 북쪽 끝으로 건너감.',
              '[물보라 꼬리] 파랑이면(예시: 서쪽부터) 서쪽 붉은 점 바로 안쪽에 섬: 점과 나를 이은 선이 옆으로 곧게 가도록.',
              '[물보라 꼬리] 서쪽 점에서 동쪽으로 25m 밀림: 바로 동쪽 점 안쪽으로 달려감.',
              '[물보라 꼬리] 이번엔 동쪽 점에서 서쪽으로 25m 밀림: 바닥 안에서 멈춤.'
            ],
            seq: [
              { s: '주황 · 서쪽 먼저', cast: '속성 변환', by: WT, form: F2('불서'), mv: FTE, face: 180, mk: [] },
              { s: '서쪽 불', cast: '화염 꼬리', by: WT, form: F2('불동'), face: 180 },
              { s: '동쪽 불', cast: '화염 꼬리', by: WT, mv: FTW, face: 180 },
              { s: '파랑이면', cast: '속성 변환', by: WT, form: F2('물서'), mv: WTW, face: 180 },
              { s: '동쪽으로', cast: '물보라 꼬리', by: WT, form: F2('물동'), face: 180, kb: WKB(1, -50) },
              { s: '서쪽으로', cast: '물보라 꼬리', by: WT, form: F2(''), mv: MAP(WTW, v => [-v[0], v[1]]), face: 180, kb: WKB(-1, 50) }
            ],
            roles: RL(), sw: { 3: '위아래로 조금만 비껴 서도 바닥 밖으로 밀림 → 붉은 점과 같은 높이.' },
            kp: ['주황 = 반대편 북쪽 끝', '파랑 = 점 바로 안쪽'] }
        ] },

      { id: 'ar4s4', name: '검은 안식일', color: '#5a4ab0',
        wake: '청색 번개 뒤에는 반지름 15m 둥근 바닥만 남음 · 바깥 보랏빛에 닿으면 전투불능.',
        cards: [
          { h: '청색 번개 → 일몰: 한가운데 장판 → 네 등분 두 번', en: 'Azure Thunder → Twilight Sabbath', cast: '검은 안식일: 일몰',
            d: [...D2('', [RIM(2)]), { b: RP, md: '번개왼', xy: [0, -75], r: 9, c: RPC, sq: 2, gq: 3, out: 'fade', nl: 1, look: C0 }, { b: NM(RP, 1), md: '번개왼', xy: [-75, 0], r: 9, c: RPC, sq: 2, gq: 3, out: 'fade', nl: 0, look: C0 }, { b: NM(RP, 2), md: '번개왼', xy: [0, 75], r: 9, c: RPC, sq: 4, out: 'fade', nl: 1, look: C0 }, { b: NM(RP, 3), md: '번개오른', xy: [75, 0], r: 9, c: RPC, sq: 4, out: 'fade', nl: 0, look: C0 },
              ZC(C0, 50, 2, 'warn'), HALF([0, -75], 90, 2, 'warn'), HALF([-75, 0], 0, 2, 'warn'), ZC(C0, 50, 3), HALF([0, -75], 90, 3), HALF([-75, 0], 0, 3), HALF([0, 75], 270, 4, 'warn'), HALF([75, 0], 0, 4, 'warn'), ...SPS(4, 'warn'), HALF([0, 75], 270, 5), HALF([75, 0], 0, 5), ...SPS(5)],
            cap: '청색 번개 = 아주 강한 전체 피해 → 둥근 바닥 → 검은 안식일: 일몰 = 분신 넷 가운데 이웃한 둘이 먼저 측면 번갯불 + 발밑에 반지름 10m 위키드 파이어 → 남은 둘 + 위키드 스페셜 · 방향과 스페셜 종류는 예시',
            start: 0,
            steps: [
              '[청색 번개] 아주 강한 전체 피해: 경감을 쓰고 맞은 뒤 둥근 바닥만 남으니 가운데로 모임.',
              '[검은 안식일: 일몰] 북쪽과 서쪽 분신이 먼저 나타남(예시): 가운데에 함께 서서 위키드 파이어 장판을 한곳에 떨어뜨림.',
              '[측면 번갯불 + 위키드 파이어] 동쪽 절반 · 북쪽 절반 · 가운데 10m가 함께 터짐: 남서쪽 바깥 끝으로 나와 무사.',
              '[둘째 짝 + 위키드 스페셜] 남쪽과 동쪽 분신 차례, 보스 양옆에 보라 발톱(예시): 남동쪽이면서 가운데 금에 붙은 자리로.',
              '[위키드 스페셜 + 측면 번갯불] 서쪽 절반 · 북쪽 절반 · 양옆 15m가 함께 터짐: 남동쪽 안쪽에서 무사.'
            ],
            seq: [
              { s: '전체 피해', cast: '청색 번개', by: WT, form: F2(''), mv: CLU([0, 0]), face: 180, tint: FLASH, mk: [] },
              { s: '첫째 짝', cast: '검은 안식일: 일몰', by: WT, face: 180, uface: { [RP]: 180, [NM(RP, 1)]: 90 } },
              { s: '남서쪽', cast: '측면 번갯불', by: RP, mv: TWI, face: 180, uface: { [RP]: 180, [NM(RP, 1)]: 90 } },
              { s: '둘째 짝', cast: '위키드 스페셜', by: WT, form: F2('발톱'), mv: TWS, face: 180, uface: { [NM(RP, 2)]: 0, [NM(RP, 3)]: 270 } },
              { s: '남동쪽 안쪽', cast: '위키드 스페셜', by: WT, face: 180, uface: { [NM(RP, 2)]: 0, [NM(RP, 3)]: 270 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '불타는 칼이면 같은 네 등분 안에서 바깥쪽 끝(가운데에서 10m 넘게)으로.' },
            kp: ['가운데에 장판 버리기', '네 등분 → 스페셜까지'] },

          { h: '심야: 분신 모양과 산재 · 집중 블래스터', en: 'Midnight Sabbath · Concentrated / Scattered Burst', cast: '검은 안식일: 심야',
            d: [...D2('', [Object.assign(RIM(), { gq: 6 })]), ...MC.map((p, i) => ({ b: NM(RP, i), md: '날개', xy: p, r: 9, c: RPC, sq: 1, gq: 3, out: 'fade', nl: i === 1 ? 0 : 1, look: C0, pop: 1 })), ...MDG.map((p, i) => ({ b: NM(RP, i + 4), md: '대포', xy: p, r: 9, c: RPC, sq: 2, gq: 4, out: 'fade', nl: 1, look: C0, pop: 1 })),
              ...MC.map(p => DN(p, 25, 75, 2, 'warn')), ...MC.map(p => DN(p, 25, 75, 3)), ...SPZ(MS, 25, 3), ...MDG.map((p, i) => BQ(p, P(45 + 90 * i, 125).map(v => -v), 50, 4)), ...PAIR(MP2, MPR, 25, 4), SPF(5), ],
            cap: '분신 넷이 십자 또는 대각에 나타나고 이어서 나머지 넷 → 모양을 봄: 날개 = 분신 곁 5m 만 안전한 도넛 · 대포 = 분신에서 뻗는 너비 10m 직선 → 보스는 산재 블래스터(산개 → 둘씩) 또는 집중 블래스터(둘씩 → 산개) → 첫 번째 안전한 방위로 짝끼리 가서 두 번 처리 · 모양과 순서는 예시',
            start: 0,
            steps: [
              '[검은 안식일: 심야] 십자에 날개 단 분신 넷(예시): 짝끼리 대각에서 기다림(북서 T1 · D1, 북동 D2 · T2, 남서 D3 · H1, 남동 H2 · D4).',
              '[산재 블래스터] 대각에는 대포 든 분신 넷 · 보스는 산개부터: 날개 분신 바로 앞으로 반시계 방향 이동.',
              '[고리형 번개 + 위키드 번갯불] 날개 곁만 안전 · 저마다 반지름 5m 원: 분신 앞에서 탱커 힐러는 왼쪽, 딜러는 오른쪽으로 벌림(예시).',
              '[위키드 대포 + 위키드 플레어] 대각 직선 넷이 터지고 이번엔 둘씩 쉐어: 십자 자리에서 짝끼리 붙음.',
              '[위키드 스페셜] 불타는 칼(예시): 곧바로 동서 바깥 끝으로 갈라짐.',
              '[위키드 선더] 강한 전체 피해: 경감을 켜고 맞으면 네모 바닥이 돌아옴.'
            ],
            seq: [
              { s: '첫 넷 = 날개', cast: '검은 안식일: 심야', by: WT, form: F2(''), mv: MW, face: 180, uface: Object.fromEntries([180, 270, 0, 90, 225, 315, 45, 135].map((a, i) => [NM(RP, i), a])), mk: [] },
              { s: '둘째 넷 = 대포', cast: '산재 블래스터', by: WT, mv: MS, face: 180, uface: Object.fromEntries([180, 270, 0, 90, 225, 315, 45, 135].map((a, i) => [NM(RP, i), a])) },
              { s: '산개', cast: '고리형 번개', by: RP, face: 180, uface: Object.fromEntries([180, 270, 0, 90, 225, 315, 45, 135].map((a, i) => [NM(RP, i), a])), mk: R8, mkc: ORA },
              { s: '둘씩', cast: '위키드 대포', by: NM(RP, 4), mv: MP2, face: 180, uface: Object.fromEntries([180, 270, 0, 90, 225, 315, 45, 135].map((a, i) => [NM(RP, i), a])), mk: [] },
              { s: '바깥으로', cast: '위키드 스페셜', by: WT, form: F2('검'), mv: MSP, face: 180 },
              { s: '전체 피해', cast: '위키드 선더', by: WT, form: F2(''), face: 180, tint: FLASH }
            ],
            roles: [['D1과 짝', ''], ['D2와 짝', ''], ['D3과 짝', '광역 치유'], ['D4와 짝', '광역 치유'], ['T1과 짝', ''], ['T2와 짝', ''], ['H1과 짝', ''], ['H2와 짝', '']],
            sw: { 0: '첫 넷이 대포면 그 넷 사이 방위가 안전 → 언제나 첫 번째 안전한 방위 하나만 정하면 됨.' },
            kp: ['날개 = 분신 곁 · 대포 = 사이', '산재 = 산개 먼저'] }
        ] },

      { id: 'ar4s5', name: '검의 비 · 되풀이', color: SNC,
        wake: '앞서 담아 둔 속성은 번개 사슬 뒤에 꼬리 찌르기로 나옴 → 화염 베기 전에 본 순서를 기억.',
        cards: [
          { h: '화염 베기 → 검의 비: 양쪽 네 탑에 한 명씩', en: 'Flame Slash → Raining Swords', cast: '화염 베기',
            d: [...D2().map((o, i) => o.z && i < SQ2.length ? Object.assign({}, o, { gq: 2 }) : o), BQ([0, -112], [0, 112], 100, 1, 'warn'), BQ([0, -112], [0, 112], 100, 2), ...DUO(3), ...RSW.flatMap(p => TW(p, 15, 3, 4, SNC)), ...RSN(5)],
            cap: '화염 베기 = 가운데 너비 20m → 가운데 바닥이 무너져 동서 두 줄(너비 10m)로 갈림 → 줄마다 반지름 3m 탑 넷 → 1조 서쪽 · 2조 동쪽, 북쪽부터 탱커 · 근접 · 힐러 · 원거리(예시) → 밟은 자리에 뱀의 검이 꽂힘',
            start: 0,
            steps: [
              '[화염 베기] 가운데 두 칸에 예고: 1조는 서쪽, 2조는 동쪽 바깥 칸으로.',
              '[화염 베기] 가운데 20m가 터짐: 바깥 칸에서 무사.',
              '[검의 비] 가운데 바닥이 무너지고 양쪽에 탑이 넷씩: 북쪽부터 탱커 · 근접 · 힐러 · 원거리.',
              '[검의 비] 여덟 탑을 한 명씩 밟음: 비면 대폭발로 모두 크게 다침.',
              '[뱀의 검] 탑 자리마다 검이 꽂힘: 건너갈 수 없으니 자기 쪽 네 자루만 봄.'
            ],
            seq: [
              { s: '가운데 예고', cast: '화염 베기', by: WT, form: F2('검'), mv: RSP, face: 180, mk: [] },
              { s: '가운데 20m', cast: '화염 베기', by: WT, face: 180 },
              { s: '탑 여덟', cast: '검의 비', by: WT, form: F2(''), face: 180 },
              { s: '한 명씩', cast: '검의 비', by: WT, face: 180 },
              { s: '꽂힌 검', mv: MAP(RSP, v => [v[0] + (v[0] < 0 ? 17 : -17), v[1]]), face: 180 }
            ],
            roles: [['서쪽 첫째', ''], ['동쪽 첫째', ''], ['서쪽 셋째', ''], ['동쪽 셋째', ''], ['서쪽 둘째', ''], ['동쪽 둘째', ''], ['서쪽 넷째', ''], ['동쪽 넷째', '']],
            kp: ['바깥 칸', '탑 하나 = 한 명'] },

          { h: '번개 사슬: 이어지지 않은 검 곁으로 네 번', en: 'Chain Lightning', cast: '번개 사슬',
            d: [...DUO(), ...D2().slice(SQ2.length), ...RSN(), ...[2, 3, 4].map(i => TE(NM(SN, i - 1), WT, RSW[i - 1], [0, -90], 1, 1, '#a060ff')), ...[[2, 1], [3, 2], [4, 4]].map(([a, b]) => TE(NM(SN, a - 1), NM(SN, b + 3), RSW[a - 1], RSW[b + 3], 1, 1, '#60b0ff')), ...CHB(1, 3, 2), ...CHB(3, 1, 3), ...CHB(2, 4, 4), ...CHB(4, 2, 5)],
            cap: '보스에게서 한쪽 검 셋으로 사슬이 이어지고, 그 검에서 맞은편 검 셋으로 → 이어진 검마다 반지름 7m 로 터짐 → 양쪽이 번갈아 네 번씩 → 매번 이어지지 않은 검 하나 곁이 안전 → 순서를 숫자로 외움 · 한 번 안전했던 검은 다시 안전해지지 않음 · 예시: 서쪽 1-3-2-4 · 동쪽 3-1-4-2',
            start: 0,
            steps: [
              '[번개 사슬] 사슬이 서쪽 둘째 · 셋째 · 넷째 검으로(예시) → 첫째가 안전 · 이어서 동쪽은 셋째만 비어 있음: 저마다 그 검 곁으로.',
              '[첫 번째] 서쪽 셋, 바로 뒤에 동쪽 셋이 터짐: 서쪽 첫째 · 동쪽 셋째 검 곁에서 무사.',
              '[두 번째] 서쪽은 셋째로, 동쪽은 첫째로: 자기 쪽이 터지자마자 다음 검으로 달림.',
              '[세 번째] 다시 한 자루씩 옮김: 서쪽은 둘째로, 동쪽은 넷째로.',
              '[네 번째] 마지막 남은 검으로: 서쪽 넷째 · 동쪽 둘째.'
            ],
            seq: [
              { s: '사슬 순서', cast: '번개 사슬', by: WT, mv: CHP(1, 3), face: 180, mk: [] },
              { s: '첫 번째', cast: '번개 사슬', by: WT, face: 180 },
              { s: '두 번째', cast: '번개 사슬', by: WT, mv: CHP(3, 1), face: 180 },
              { s: '세 번째', cast: '번개 사슬', by: WT, mv: CHP(2, 4), face: 180 },
              { s: '네 번째', cast: '번개 사슬', by: WT, mv: CHP(4, 2), face: 180 }
            ],
            roles: RL(), sw: { 4: '이 뒤로 꼬리 찌르기(담아 둔 속성) → 겨자 폭탄 → 속성 변환 → 청색 번개가 앞과 같은 방법으로 이어짐.' },
            kp: ['내 쪽 숫자 넷 외우기', '검 곁 안쪽 끝'] }
        ] },

      { id: 'ar4s6', name: '일출 · 춤추는 검', color: YEL,
        wake: '다시 둥근 바닥 · 디버프 색 하나와 길이 둘(23초 · 38초)로 대포와 탑을 나눔.',
        cards: [
          { h: '이온 클러스터 + 일출: 짧은 넷 = 대포 · 긴 넷 = 탑', en: 'Ion Cluster + Sunrise Sabbath', cast: '검은 안식일: 일출',
            d: [...D2('', [RIM(2)]), ...SC.map((p, i) => ({ b: NM(RP, i), md: '대포', xy: p, r: 9, c: RPC, sq: 2, nl: i === 1 ? 0 : 1, look: C0, pop: 1 })), { b: NM(RP, 4), md: '날개', xy: [75, 0], r: 9, c: RPC, sq: 2, nl: 1, look: C0, pop: 1 }, { b: NM(RP, 5), md: '날개', xy: [-75, 0], r: 9, c: RPC, sq: 2, nl: 1, look: C0, pop: 1 },
              ...SC.map((p, i) => ZC(p, 14, 2, 'shade', 3, { c: i === 0 || i === 3 ? YEL : BLU, fall: 0 })), ...[[0, -63], [0, 63]].flatMap(p => TW(p, 15, 2, 3, GRN)), BEAM(SC[0], SR1.H1, 3, YEL, 'bad', ['H1']), BEAM(SC[3], SR1.D3, 3, YEL, 'bad', ['D3']), BEAM(SC[1], SR1.D1, 3, BLU, 'bad', ['D1']), BEAM(SC[2], SR1.T1, 3, BLU, 'bad', ['T1']), ...SPS(4),
              ...SC.map((p, i) => ZC(p, 14, 5, 'shade', 6, { c: i < 2 ? YEL : BLU, fall: 0 })), ...[[-63, 0], [63, 0]].flatMap(p => TW(p, 15, 5, 6, GRN)), BEAM(SC[0], SR2.T2, 6, YEL, 'bad', ['T2']), BEAM(SC[1], SR2.D2, 6, YEL, 'bad', ['D2']), BEAM(SC[3], SR2.H2, 6, BLU, 'bad', ['H2']), BEAM(SC[2], SR2.D4, 6, BLU, 'bad', ['D4'])],
            cap: '색 하나 × 길이 둘 → 대각에 대포 분신 넷(노랑 둘 · 파랑 둘) + 날개 분신 둘 → 짧은 넷은 내 디버프와 반대 색 대포 앞에서 너비 12m 빛을 끌어 지우고, 긴 넷은 날개 분신이 뛰어내리는 탑에 둘씩 → 위키드 스페셜 → 이번엔 긴 넷이 대포, 짧은 넷이 탑 · 배정과 방향은 예시',
            start: 0,
            steps: [
              '[이온 클러스터] 노랑 / 파랑과 짧음 / 긺이 하나씩 짝지어짐: 짧은 넷 = 파랑 H1 · D3, 노랑 T1 · D1(예시) → 가운데에 모여 분신을 기다림.',
              '[검은 안식일: 일출] 대포 넷의 색을 봄: 탱커 힐러는 북서부터 반시계, 딜러는 북동부터 시계 방향으로 찾은 첫 반대 색 앞에 · 긴 넷은 남북 탑으로.',
              '[도약 영혼 내리찍기] 빛 넷과 탑 둘이 함께: 대포 앞 넷은 빛을 벽 쪽으로 빼고, 탑은 남 = 탱커 힐러, 북 = 딜러 둘씩 밟음.',
              '[위키드 스페셜] 보라 발톱(예시): 가운데 10m 안으로 모임.',
              '[검은 안식일: 일출] 대포 색이 새로 정해지고 이번 탑은 동서: 긴 넷이 대포, 짧은 넷이 탑(서 = 탱커 힐러 · 동 = 딜러).',
              '[도약 영혼 내리찍기] 둘째 빛 넷과 탑 둘: 남은 디버프가 모두 지워짐.'
            ],
            seq: [
              { s: '색과 길이', cast: '이온 클러스터', by: WT, form: F2(''), mv: S(SMID, {}), face: 180, mk: R8, mkc: IONC },
              { s: '첫 자리', cast: '검은 안식일: 일출', by: WT, mv: SR1, face: 180, uface: { [RP]: 243, [NM(RP, 1)]: 117, [NM(RP, 2)]: 63, [NM(RP, 3)]: 297, [NM(RP, 4)]: 315, [NM(RP, 5)]: 135 }, mk: R8, mkc: IONC },
              { s: '빛 넷 + 탑 둘', cast: '도약 영혼 내리찍기', by: NM(RP, 4), bm: { [NM(RP, 4)]: { to: [0, -79], leap: 1 }, [NM(RP, 5)]: { to: [0, 79], leap: 1 } }, face: 180, uface: { [RP]: 199, [NM(RP, 1)]: 161, [NM(RP, 2)]: 19, [NM(RP, 3)]: 341, [NM(RP, 4)]: 180, [NM(RP, 5)]: 0 }, mk: R8, mkc: IONC },
              { s: '가운데로', cast: '위키드 스페셜', by: WT, form: F2('발톱'), mv: SMID, face: 180, mk: ['T2', 'H2', 'D2', 'D4'], mkc: IONC },
              { s: '둘째 자리', cast: '검은 안식일: 일출', by: WT, form: F2(''), mv: SR2, face: 180, uface: { [RP]: 100, [NM(RP, 1)]: 260, [NM(RP, 2)]: 280, [NM(RP, 3)]: 80, [NM(RP, 4)]: 135, [NM(RP, 5)]: 315 }, mk: ['T2', 'H2', 'D2', 'D4'], mkc: IONC },
              { s: '빛 넷 + 탑 둘', cast: '도약 영혼 내리찍기', by: NM(RP, 4), bm: { [NM(RP, 4)]: { to: [79, 0], leap: 1 }, [NM(RP, 5)]: { to: [-79, 0], leap: 1 } }, face: 180, uface: { [RP]: 118, [NM(RP, 1)]: 242, [NM(RP, 2)]: 298, [NM(RP, 3)]: 62, [NM(RP, 4)]: 270, [NM(RP, 5)]: 90 }, mk: ['T2', 'H2', 'D2', 'D4'], mkc: IONC }
            ],
            roles: [['북서부터 반시계', '탑 = 남 · 서'], ['북서부터 반시계', '탑 = 남 · 서'], ['북서부터 반시계', '탑 = 남 · 서'], ['북서부터 반시계', '탑 = 남 · 서'], ['북동부터 시계', '탑 = 북 · 동'], ['북동부터 시계', '탑 = 북 · 동'], ['북동부터 시계', '탑 = 북 · 동'], ['북동부터 시계', '탑 = 북 · 동']],
            sw: { 1: '날개 분신이 정면을 보면 동서 탑, 비스듬히 보면 남북 탑 · 유도하는 사람은 탑 반대쪽 벽 끝까지 붙어 빛이 바깥으로 나가게.' },
            kp: ['짧음 = 대포 · 긺 = 탑', '반대 색 대포'] },

          { h: '춤추는 검: 네 줄의 금 → 빈틈 넷에 둘씩', en: 'Sword Quiver → Burst + Laceration', cast: '춤추는 검',
            d: [...D2(), ...SQL(1, 'shade', -50).map((z, i) => Object.assign(z, { w: 4, gq: 2, dl: i * 0.2, fall: 0, c: '#ffd070' })), ...SQL(2, 'warn', -50), ...SQL(3, 'bad', -50), ...QCN(4)],
            cap: '전체 피해 네 번과 함께 바닥에 빛나는 금 넷: 세로 하나 · 대각 둘은 늘 같고 가로 하나만 북 / 가운데 / 남으로 바뀜 → 금마다 너비 12m 로 폭발 → 비는 틈 넷에 둘씩 서서 탱커 힐러 넷 또는 딜러 넷을 겨눈 참격을 나눠 맞음 → 이 묶음이 세 번 · 그림은 가로 금이 북쪽인 예시',
            start: 0,
            steps: [
              '[춤추는 검] 전체 피해가 네 번 이어지며 금이 하나씩 그어짐: 경감과 광역 치유를 쓰며 가로 금이 어디인지 봄.',
              '[빈틈 찾기] 가로 금이 북쪽(예시): 빈틈은 서 · 동 · 남서 · 남동 → T1 · D1 서, T2 · D2 동, H1 · D3 남서, H2 · D4 남동 벽으로.',
              '[폭발] 금 넷이 너비 12m로 한꺼번에 터짐: 벽 쪽 빈틈에서 무사.',
              '[참격] 거의 같은 때 한가운데에서 짝마다 부채꼴이 하나씩: 둘이 붙어 나눠 맞음 · 물리 취약이 붙음.'
            ],
            seq: [
              { s: '금 넷 + 전체 넷', cast: '춤추는 검', by: WT, form: F2('검'), mv: HM2, face: 180, tint: FLASH, hits: { n: 4 }, mk: [] },
              { s: '빈틈으로', cast: '춤추는 검', by: WT, form: F2(''), mv: QP, face: 180 },
              { s: '폭발', cast: '폭발', by: WT, face: 180 },
              { s: '참격', cast: '참격', face: 180 }
            ],
            roles: [['D1과 짝', '경감'], ['D2와 짝', '경감'], ['D3과 짝', '광역 치유'], ['D4와 짝', '광역 치유'], ['T1과 짝', ''], ['T2와 짝', ''], ['H1과 짝', ''], ['H2와 짝', '']],
            sw: { 1: '가로 금이 남쪽이면 북쪽 틈 둘 + 동서, 가운데면 북쪽 틈 둘 + 남쪽 틈 둘 → T1 · D1과 T2 · D2가 늘 위쪽 틈.' },
            kp: ['가로 금만 보기', '틈마다 둘씩 · 세 번'] },

          { h: '격노: 세 번째 춤추는 검 뒤의 위키드 선더', en: 'Wicked Thunder (Enrage)', cast: '위키드 선더',
            d: [...D2()],
            cap: '세 번째 춤추는 검이 끝나면 위키드 선더를 길게 시전 → 전투 시작부터 약 13분 11초에 시전이 끝나면 전멸 → 그 전에 쓰러뜨림',
            start: 0,
            steps: [
              '[격노] 세 번째 묶음을 넘기고 보스 앞으로 모임: 남은 공격 기술과 리미트 브레이크를 모두 씀.',
              '[위키드 선더] 긴 시전이 끝나면 전멸: 그 전에 체력을 모두 깎음.'
            ],
            seq: [
              { s: '마지막 공격', by: WT, mv: HM2, tg: TGT(WT), face: 180, mk: [] },
              { s: '격노', cast: '위키드 선더', by: WT, face: 180, tint: { c: '#ff3040', a: 0.3 } }
            ],
            roles: RL(), kp: ['약 13분 11초 = 전멸'] }
        ] }
    ])),
    GL: [
      ['마녀사냥', '누가 유도해?', '갈래 번개 디버프가 없는 넷.'],
      ['일렉트로프 전개', '횟수마다 어디로?', '두 번 = 위쪽 양옆 · 세 번 = 아래 모서리.'],
      ['전자류', '어느 색을 맞아?', '내 디버프와 반대 색.'],
      ['도뢰', '누구 뒤에 서?', '과잉 축뢰 바로 뒤, 칸 한가운데.'],
      ['위키드 스페셜', '어느 쪽이 안전해?', '불타는 칼 = 바깥 · 보라 발톱 = 가운데.'],
      ['겨자 폭탄', '디버프는?', '맞지 않은 둘에게 넘기기.'],
      ['검은 안식일: 일출', '짧은 디버프는?', '첫 번째 대포 → 둘째 탑.'],
      ['춤추는 검', '무엇을 봐?', '가로 금 하나의 위치.']
    ],
    EV: [
      ['ar4s0', 16, '제우스의 분노', 'aoe', null, 0, 2],
      ['ar4s0', 50, '마녀사냥: 뇌격', 'big', null, 1, 4],
      ['ar4s0', 58, '마녀사냥', 'big', null, 2, 2],
      ['ar4s0', 75, '외내측 · 내외측 시작', 'big', null, 3, 2],
      ['ar4s0', 99, '제우스의 분노', 'aoe', null, null, 0],
      ['ar4s1', 136, '별 + 측면 번갯불', 'big', null, 0, 4],
      ['ar4s1', 144, '위키드 졸트 ×2', 'tb', 'T1', 1, 2],
      ['ar4s1', 182, '번갯불(짧은 넷)', 'big', null, 2, 4],
      ['ar4s1', 191, '별 + 측면 번갯불', 'stack', null, 3, 2],
      ['ar4s1', 202, '번갯불(긴 넷)', 'big', null, 3, 4],
      ['ar4s1', 210, '위키드 볼트 ×5', 'stack', null, 4, 2],
      ['ar4s2', 235, '대포 집중 연사', 'big', null, 0, 3],
      ['ar4s2', 252, '전자류 1', 'stack', null, 1, 2],
      ['ar4s2', 265, '전자류 2', 'stack', null, 1, 5],
      ['ar4s2', 278, '전자류 3', 'stack', null, null, 0],
      ['ar4s2', 292, '위키드 졸트 ×2', 'tb', 'T1', null, 0],
      ['ar4s2', 336, '국지 번개 · 번개 전류', 'big', null, 2, 6],
      ['ar4s2', 362, '국지 번개 · 번개 전류 2', 'big', null, null, 0],
      ['ar4s2', 379, '영혼 충격 · 충격 ×2 · 낙뢰 대포', 'aoe', null, 3, 2],
      ['ar4s3', 413, '교차 꼬리 난격 ×9', 'aoe', null, 0, 2],
      ['ar4s3', 430, '위키드 불꽃 ×4', 'stack', null, 1, 2],
      ['ar4s3', 457, '겨자 폭탄', 'tb', 'T1', 3, 2],
      ['ar4s3', 484, '꼬리 찌르기', 'kb', null, 4, 5],
      ['ar4s4', 505, '청색 번개', 'aoe', null, 0, 1],
      ['ar4s4', 551, '블래스터 1', 'big', null, 1, 3],
      ['ar4s4', 555, '블래스터 2', 'stack', null, 1, 4],
      ['ar4s4', 568, '위키드 선더', 'aoe', null, 1, 6],
      ['ar4s5', 594, '검의 비', 'big', null, 0, 4],
      ['ar4s5', 615, '번개 사슬', 'big', null, 1, 2],
      ['ar4s5', 642, '꼬리 찌르기', 'kb', null, null, 0],
      ['ar4s5', 658, '겨자 폭탄 2', 'tb', 'T1', null, 0],
      ['ar4s5', 683, '청색 번개', 'aoe', null, null, 0],
      ['ar4s6', 708, '일출 첫째', 'big', null, 0, 3],
      ['ar4s6', 726, '일출 둘째', 'big', null, 0, 6],
      ['ar4s6', 733, '꼬리 찌르기', 'kb', null, null, 0],
      ['ar4s6', 749, '춤추는 검 1', 'aoe', null, 1, 1],
      ['ar4s6', 766, '춤추는 검 2', 'aoe', null, null, 0],
      ['ar4s6', 784, '춤추는 검 3', 'aoe', null, null, 0]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '라이트헤비급(영웅) 4 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 992 아르카디아 선수권: 라이트헤비급(영웅) 4 · 위키드 선더(BNpcName 13057 · 13058) · 총포 전지(13059) · 전기 지뢰(13060) · 뱀의 검(13061) · 위키드 선더의 환영(13562) · 제우스의 분노(95EF) · 마녀의 비행(95E8 · 95E9 40m × 5m) · 폭발(95EA 40m × 16m) · 일렉트로레이(95EB 40m × 5m) · 마녀사냥: 뇌격(95E5 · 95E6 6m) · 갈래 번개(95E7 5m) · 마녀사냥(95DE · 95DF · 95E4 6m) · 마녀사냥: 내외측(95E0) · 외내측(95E1) · 원형 번개(4D11 10m) · 고리형 번개(4D12 10~60m) · 일렉트로프 전개(95C5) · 번갯불 광선(95C6 · 95C7 · 9786) · 환상 교향곡(95C8) · 번갯불(95C9 10m) · 번갯불 2(95CA 30m · 95CB 24m) · 번갯불 3(95CC 40m) · 측면 번갯불(95EC · 95ED · 9629 · 962A 180도) · 네 / 여덟 개의 별(95D0 · 95D1 6m) · 번개 감옥(95CE · 95CF 8m) · 위키드 졸트(95F0 · 95F1) · 위키드 볼트(95EE 5m) · 이온 클러스터(95D4 · 9622) · 대포 집중 연사(8A06 · 8E2F) · 전자류(95D6 · 95D7) · 양전자류 / 음전자류(95D8 · 95D9 40m × 10m · 9625 · 9626 · 9959 · 995A 40m × 12m) · 원형 뇌류(95DB 2m) · 고리형 뇌류(95DC 10~25m) · 도뢰류(95DA 25도) · 대방전(95DD) · 치사량 방전(95D5) · 디버프 3999~4008 · 일렉트로프 이식(98D3) · 번개 필드(98CD · 90FE 30도) · 국지 번개(98CE 6m) · 번개 전류(98CF 40m × 10m) · 영혼 충격(4E41) · 충격(4E42) · 낙뢰 대포(98D0).'
      + ' 후반: 교차 꼬리 난격(95F2~95F4) · 위키드 불꽃(95F7 · 95F8 10m) · 꼬리검(95F5 · 95F6 6m) · 위키드 스페셜(9610~9613 20m / 15m) · 겨자 폭탄(961E · 961F · 9621 6m) · 불꽃 점화(9620 6m) · 속성 변환(9602~9605) · 꼬리 찌르기(9606~960D) · 화염 꼬리(960E 18m) · 물보라 꼬리(960F) · 청색 번개(962F) · 검은 안식일: 일몰(9623) · 심야(9AB9) · 일출(9ABA) · 위키드 파이어(9630 · 9631 10m) · 위키드 대포(9624) · 고리형 번개(9627 5~15m) · 집중 / 산재 블래스터(962B · 962C) · 위키드 번갯불(962D 5m) · 위키드 플레어(962E 5m) · 위키드 선더(949B · 9632) · 화염 베기(9614 · 9615 20m) · 검의 비(9616 · 9617 3m) · 번개 사슬(9619~961D 7m) · 도약 영혼 내리찍기(9628 · 995B 3m) · 춤추는 검(95F9~95FF) · 폭발(9600 60m × 12m) · 참격(9601).'
      + ' 자료: 영문 위키(영웅 · 처리) · 공개 타임라인(cactbot r4s) · 공개 모듈(BossmodReborn M04S: 번개 감옥 칸 배열 · 무너지는 줄 · 후반 바닥 · 둥근 바닥 반지름 · 꼬리검 6.5m · 춤추는 검 각도) · 한국 공략 시트(시각 · 네 줄 서기 · 외내측 유도 순서 · 감옥 자리 · 전자류 자리 · 겨자 폭탄 넘기는 순서 · 심야 · 일출 · 춤추는 검 자리) · 일본 공략 글(후반 그림 · 처리).'
      + ' 자료끼리 다른 것: 외내측 유도 순서(한국 시트 = 탱커 → 힐러 → 근접 → 원거리, 다른 조합도 있음) → 한국 쪽 · 꼬리검을 기다리는 벽 틈(한국 = 첫째와 둘째 칸 사이, 일본 = 둘째와 셋째 칸 사이) → 그림은 두 틈에 나눠 세움 · 심야에서 도는 방향(한국 = 반시계).'
      + ' 확인 못 함: 참격 부채꼴의 정확한 각도(공개 모듈도 60도 추정) · 전기 지뢰가 놓이는 정확한 점(그림은 모서리 칸 가운데) · 총포 전지가 넷인지와 비는 칸(그림은 예시) · 마녀사냥 표식이 뜨는 높이 · 후반 징 자리(그림에는 바닥 무늬와 붉은 점만) · 국지 번개에서 어느 조가 먼저인지는 무작위 · 색 · 방향 · 순서는 모두 예시 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 그림에서 줄인 것: 낙뢰 대포 50m 는 전반 바닥 끝까지만 · 물보라 꼬리 때 여덟 명은 실제로 한 점에 모임(이름이 겹치지 않게 벌려 세우고 밀리는 거리를 바닥 안에 맞춤).'
      + ' 엔진 바람: 디버프 남은 시간 표시 · 발밑 마름모 표식 · 전반에서 후반으로 날아가는 긴 넉백과 두 번째 바닥.'
  });
})();
