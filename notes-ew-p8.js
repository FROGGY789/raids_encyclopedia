/* notes-ew-p8.js — 마의 전당 판데모니움: 연옥편 4 + 연옥편(영웅) 4 (헤파이스토스 · 영웅은 전반 · 후반 두 전투)
 * 열쇠 pdn8 · pdns8 · 페이즈 pd8n0~pd8n2 · pd8s0~pd8s7 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 883 · 884 · BNpcName 11399~11402 헤파이스토스 · 11403 염령조 · 11404 염령사 · 11405 · 11406 헤파이스토스의 환영 · 11517 고르곤
 *       · Action 6723 · 6724 · 6FD7 · 7103~710A · 71DE · 72CE · 75EC~75F0 · 78EC~7954 · 79AB~79EA · 7A04 · 7A05 · 7A22 · 7A86~7A8E · 7AA0 한글 이름 · 범위 · Status 3325~3352 · 3406 · 3412)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p8n · p8s) · 공개 모듈(BossmodReborn P8N · P8S1 · P8S2 장판 크기 · 넉백 거리) · 일본 공략(자리 그림)
 * 지형: 한 변 40m 네모(4 × 4칸 · 한 칸 10m · 가장자리 불길) → 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(LINK)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const HP = '헤파이스토스', HPC = '#9a3a40', IL = '헤파이스토스의 환영', ILC = '#a87a60', GO = '고르곤', GOC = '#4a7a48', PX = '염령조', PXC = '#ff8a30', SK = '염령사', SKC = '#ff6a24';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], LP = ['T1', 'H1', 'D1', 'D3'], RP = ['T2', 'H2', 'D2', 'D4'], SUP = ['T1', 'T2', 'H1', 'H2'], DPS = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff9a70', a: 0.18 }, DARK = { c: '#5a3a60', a: 0.2 }, ORA = '#e0a030', PUR = '#8a5ad8', TBC = '#e0503a', GRN = '#3fae5a', BLU = '#4a90e0', GRY = '#c8c4d8', BLF = '#5aa8ff', ICE = '#6ac8f0', YEL = '#d8b020';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BC = (xy, r, sq, k = 'bad', gq, o = {}) => DN(xy, 0.5, r, sq, k, gq, o); // 바닥 밖으로 나가는 큰 원: 가장자리에서 자름
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const hd = (a, b) => (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360;
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0], S = (...o) => Object.assign({}, ...o);
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const MANY = (n, pts, r, c, sq, gq, o = {}, off = 0) => pts.map((p, i) => Object.assign({ b: NM(n, i + off), xy: p, r, c }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, i + off ? { nl: 1 } : {}, typeof o === 'function' ? o(i) : o));
  const TE = (a, b, pa, pb, sq, gq, c = '#ffb040') => Object.assign({ te: [pa, pb], teP: [a, b], c, sq }, gq ? { gq } : {});
  const PUT = (roles, pts, o = C0) => Object.fromEntries(roles.map((r, i) => [r, [r1(o[0] + pts[i][0]), r1(o[1] + pts[i][1])]]));
  // 여덟 방향: D3 T1 D4 / H1 · T2 / D1 H2 D2 (북서부터 시계 방향)
  const CLK = d => ({ D3: P(315, d), T1: P(0, d), D4: P(45, d), T2: P(90, d), D2: P(135, d), H2: P(180, d), D1: P(225, d), H1: P(270, d) });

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
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {}); if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };

  /* ---- 지형 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 4 };
  const RIMS = [[[-100, -98.5], [100, -98.5]], [[-100, 98.5], [100, 98.5]], [[-98.5, -100], [-98.5, 100]], [[98.5, -100], [98.5, 100]]].map(([a, b]) => ({ z: 'band', a, b, w: 3, k: 'bad', c: '#ff7a20', env: 1 }));
  const MKS = [{ m: 'A', xy: [0, -50] }, { m: 'B', xy: [50, 0] }, { m: 'C', xy: [0, 50] }, { m: 'D', xy: [-50, 0] }, { m: '1', xy: [-50, -50] }, { m: '2', xy: [50, -50] }, { m: '3', xy: [50, 50] }, { m: '4', xy: [-50, 50] }];
  const BOSS = (md, xy = C0, o) => Object.assign({ b: HP, xy, r: 11, c: HPC }, md ? { md } : {}, o);
  const D0 = (md, xy, o) => [SQ, ...RIMS, BOSS(md, xy, o), ...MKS];
  // 창조물의 불춤: 염령사 = 가운데 폭 14m · 염령조 = 양옆 폭 14m씩 (h = 가로 방향)
  const FANG = (sq, k = 'bad', gq, h) => [h ? BQ([-100, 0], [100, 0], 70, sq, k, gq) : BQ([0, -100], [0, 100], 70, sq, k, gq)];
  const PIN = (sq, k = 'bad', gq, h) => [-67.5, 67.5].map(v => h ? BQ([-100, v], [100, v], 65, sq, k, gq) : BQ([v, -100], [v, 100], 65, sq, k, gq));
  const PET = (kind, sq, gq, xy = [0, -72]) => ({ b: kind, xy, r: 9, c: kind === PX ? PXC : SKC, md: kind === PX ? '불사조' : undefined, sq, gq, out: 'fade' });
  // 단불: 파란 불이 달리는 선 · 불에 둘러싸인 칸(10m)
  const FL = (a, b, sq, gq) => BQ(a, b, 4, sq, 'buf', gq, { c: BLF });
  const FA = (a, b, sq, gq) => ({ z: 'arrow', a, b, w: 7, k: 'buf', c: BLF, sq, gq: gq || sq });
  const TL = (L, sq, k = 'bad', gq) => L.map(([x, y]) => BQ([x, y - 25], [x, y + 25], 50, sq, k, gq));
  const GRID = [-75, -25, 25, 75].flatMap(x => [-75, -25, 25, 75].map(y => [x, y]));
  // 불뱀 승천: 반지름 23m 원
  const PL = { NW: [-75, -75], NE: [75, -75], SW: [-75, 75], SE: [75, 75] };
  const VENT = (ks, sq, k = 'bad', gq) => ks.map(q => BC(PL[q], 115, sq, k, gq));
  const POOL = (ks, sq, gq, c = '#ff7a30') => ks.map(q => ZC(PL[q], 20, sq, 'warn', gq, { c }));
  const TIE = (ks, sq, gq) => ks.map(q => ({ te: [C0, PL[q]], c: '#ff7a30', sq, gq: gq || sq })); // 불구덩이로 이어진 줄
  const LINEB = (p, dir, sq, w = 25, k = 'bad', gq, o) => BQ(p, P(dir, 300, p), w, sq, k, gq, o);

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · Abyssos: The Eighth Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Abyssos:_The_Eighth_Circle_(Savage)', '기술표 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Abyssos: The Eighth Circle', 'https://ffxiv.consolegameswiki.com/wiki/Abyssos:_The_Eighth_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p8s' : 'p8n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p8s' : 'p8n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P8S1 · P8S2 Hephaistos' : 'P8NHephaistos'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 넉백 거리 · 자리'],
    ...(savage ? [['일본 공략(game8) · 연옥편 영웅 4층 전반', 'https://game8.jp/ff14/480095', '처리 순서 · 자리 그림'], ['일본 공략(game8) · 연옥편 영웅 4층 후반', 'https://game8.jp/ff14/480771', '처리 순서 · 자리 그림']] : [['일본 공략(game8) · 연옥편 4층', 'https://game8.jp/ff14/477777', '기술 화면 · 대처']])
  ];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [0, -30], T2: [25, -24], D1: [-24, 16], D2: [24, 16], H1: [-34, 42], H2: [34, 42], D3: [-11, 50], D4: [11, 50] };
  const TB = { T1: [0, -46], T2: [44, -20], D1: [-24, 20], D2: [24, 20], H1: [-36, 44], H2: [36, 44], D3: [-12, 52], D4: [12, 52] };
  // 양옆(가운데 길 밖) · 가운데 길 안
  const SIDE = S(PUT(LP, [[-46, -32], [-60, 34], [-46, 10], [-68, -8]]), PUT(RP, [[46, -32], [60, 34], [46, 10], [68, -8]]));
  const MIDL = { T1: [-18, -30], T2: [18, -30], D1: [-22, 0], D2: [22, 0], H1: [-18, 52], H2: [18, 52], D3: [-18, 28], D4: [18, 28] };
  const SOUTH = { T1: [-8, 26], T2: [8, 26], D1: [-22, 32], D2: [22, 32], H1: [-8, 50], H2: [8, 50], D3: [-20, 47], D4: [20, 47] };
  const WEST = { T1: [-24, -8], T2: [-24, 8], D1: [-34, -20], D2: [-34, 20], H1: [-52, -8], H2: [-52, 8], D3: [-46, -24], D4: [-46, 24] };
  const CEN = CLK(21);
  const CORN = { NE: [[60, -54], [54, -66], [82, -82], [68, -80]], SW: [[-60, 54], [-54, 66], [-82, 82], [-68, 80]] };
  const DIAG = S(PUT(['T2', 'D2', 'H2', 'D4'], [[88, -52], [73, -65], [88, -84], [54, -87]]), PUT(['T1', 'D1', 'H1', 'D3'], [[-88, 52], [-73, 65], [-88, 84], [-54, 87]]));
  const GP = { N: [0, -50], W: [-50, 0], E: [50, 0], S: [0, 50] };
  const EYE = (ks, sq, gq) => ks.map(k => ZC(GP[k], 9, sq, 'warn', gq, { c: '#d03050' }));
  // 표시 앞에 두 줄로 모인 자리(동쪽 · 남쪽 표시)
  const LN2 = ['T1', 'T2', 'D1', 'D2', 'D3', 'D4', 'H1', 'H2'], ELN = d => PUT(LN2, [0, 1, 2, 3].flatMap(i => [[d - i * 12, -6], [d - i * 12, 6]])), SLN = d => PUT(LN2, [0, 1, 2, 3].flatMap(i => [[-6, d - i * 12], [6, d - i * 12]]));
  const NLN = d => PUT(LN2, [0, 1, 2, 3].flatMap(i => [[-6, -d + i * 12], [6, -d + i * 12]]));
  const PATHV = (sq, k = 'warn', gq) => [BQ([0, -100], [0, 100], 70, sq, k, gq)], PATHH = (sq, k = 'warn', gq) => [BQ([-100, 0], [100, 0], 70, sq, k, gq)];
  const PSHV = (sq, gq) => [-1, 1].flatMap(s => [-60, 0, 60].map(y => ({ z: 'arrow', a: [s * 42, y], b: [s * 74, y], w: 8, k: 'warn', c: '#e070a0', sq, gq: gq || sq }))), PSHH = (sq, gq) => [-1, 1].flatMap(s => [-60, 0, 60].map(x => ({ z: 'arrow', a: [x, s * 42], b: [x, s * 74], w: 8, k: 'warn', c: '#e070a0', sq, gq: gq || sq })));
  const RING4 = (sq, k = 'bad', gq) => [BQ([-75, -100], [-75, 100], 50, sq, k, gq), BQ([75, -100], [75, 100], 50, sq, k, gq), BQ([-50, -75], [50, -75], 50, sq, k, gq), BQ([-50, 75], [50, 75], 50, sq, k, gq)]; // 가장자리 네 줄(고르곤의 침)
  const KSP = (p, sq, gq) => ZC(p, 10, sq, 'warn', gq, { c: '#e070a0' });
  const GRD3 = c => PUT(['D3', 'T1', 'D4', 'H1', 'T2', 'D1', 'H2', 'D2'], [[-37, -37], [0, -37], [37, -37], [-37, 0], [37, 0], [-37, 37], [0, 37], [37, 37]], c);

  /* =========================== 일반 =========================== */
  H.add({
    key: 'pdn8', raid: '마의 전당 판데모니움: 연옥편 4', en: ['abyssos: the eighth circle', 'p8n'], names: ['마의 전당 판데모니움: 연옥편 4', '연옥편 4층', '연옥편 일반 4층'], lv: 90,
    BC: { [HP]: HPC, [IL]: ILC, [GO]: GOC, [PX]: PXC, [SK]: SKC },
    ov: { title: '한눈에 보는 연옥편 4층', one: '헤파이스토스 하나. 염령사 · 염령조 자리 보기, 고르곤 시선 등지기, 넉백 방향 잡기가 돌아가며 나오는 네모 바닥 전투',
      lines: ['**창조물의 불춤** = 염령사는 양옆 · 염령조는 가운데가 안전', '**신체 변이** = 팔이 풀리면 고르곤(시선 등지기) · 다리가 풀리면 넉백 연속', '**4중 화염 폭풍** = 줄이 이어진 불구덩이에서 먼 쪽 · 세 번 옮김', '**단불 창조** = 파란 불이 지나가지 않는 칸'],
      wipe: '불길 가장자리에 닿은 채 버팀 · 석화된 채 직선에 맞음 · 고르곤을 못 처치해 전체 피해 · 단불 칸에 남음',
      text: '창세의 불꽃 → 창조물의 불춤 셋 → 불뱀 진격 → 신체 변이(고르곤 또는 켄타우로스 · 순서는 때마다 다름) → 4중 화염 폭풍 + 불뱀 승천 셋 → 남은 신체 변이 → 단불 창조 둘 + 헤미테오스 플레어 → 뒷부분: 환영 넷 + 고르곤 + 단불 · 4중 화염 폭풍 + 단불 + 플레어 · 넉백 셋이 섞여 처치할 때까지 반복.',
      flow: [['기본', '창조물의 불춤', '불뱀 진격 · 단불', HPC], ['신체 변이', '고르곤 시선', '맹렬한 발걸음', GOC], ['뒷부분', '환영 넷 · 단불 섞임', '넉백 셋', PUR]] },
    PH: LINK([
      { id: 'pd8n0', name: '준비 · 기본 기술', color: '#7d8aa0',
        wake: '한 변 40m 네모 바닥(4 × 4칸) · 가장자리는 불길이라 닿으면 화상이 계속됨. 바닥 줄무늬를 기준으로 칸을 셈.',
        cards: [
          { h: '준비 · 추천 징 · 창세의 불꽃 = 전체 · 불뱀 진격 = 탱커 직선 강한 공격 + 출혈', en: 'Waymarks · Genesis of Flame · Flameviper', cast: '불뱀 진격',
            d: [...D0(), LINEB(C0, 0, 4, 25, 'bad', 4, { ok: ['T1'] })],
            cap: '네모 바닥(한 변 40m) · 가장자리 불길에 닿으면 화상 → 바로 안으로 · 추천 징(예시): A~D = 동서남북 · 1~4 = 대각(모두 칸 모서리) · 창세의 불꽃 = 전체 · 불뱀 진격 = 적개심 1위 쪽으로 폭 5m 직선 강한 공격 + 출혈 → 나머지는 탱커 앞뒤를 비움',
            start: HOME,
            steps: [
              '[추천 징] A~D = 동서남북 · 1~4 = 대각(예시) · 가장자리 불길에 닿으면 화상: 보스 둘레로.',
              '[창세의 불꽃] 피할 수 없는 전체 피해: 광역 치유.',
              '[기술 전조] 불뱀 진격 시전 · T1에게 표식: 나머지는 남쪽으로 물러나 탱커 앞뒤를 비움.',
              '[불뱀 진격] T1 쪽으로 직선(폭 5m) 강한 공격 + 출혈: 탱커 경감 · 이어서 회복.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HP), face: 'T1' },
              { s: '전체', cast: '창세의 불꽃', by: HP, face: 'T1', tint: FLASH, mk: [] },
              { s: '표식', mv: TB, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '직선', cast: '불뱀 진격', by: HP, face: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['북쪽 · 경감', '출혈 대비'], ['직선 밖', ''], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '출혈이 아파서 무적보다 경감을 이어 쓰는 편이 안전함.' },
            kp: ['가장자리 불길 피하기', '탱커 앞뒤 비우기'] },

          { h: '창조물의 불춤: 염령사 = 양옆 · 염령조 = 가운데', en: 'Sunforge · Scorching Fang · Sun\'s Pinion', cast: '창조물의 불춤',
            d: [...D0(), PET(SK, 1, 2), ...FANG(1, 'warn'), ...FANG(2), PET(PX, 3, 4), ...PIN(3, 'warn'), ...PIN(4)],
            cap: '시전 동안 보스 곁에 불로 된 생물이 나타남 → 염령사(뱀) = 타오르는 송곳니: 가운데 직선(폭 14m) → 양옆으로 · 염령조(새) = 타오르는 날개: 양옆 직선(폭 14m씩) → 가운데 길로 · 전투 처음에는 뱀 → 새 → 둘 중 하나, 그 뒤로는 때마다 다름',
            steps: [
              '[창조물의 불춤] 염령사(뱀)가 나타남: 가운데가 위험하니 양옆으로 갈라짐.',
              '[타오르는 송곳니] 가운데 직선(폭 14m)이 끝에서 끝까지 터짐: 양옆이라 무사.',
              '[창조물의 불춤] 염령조(새)가 나타남: 양옆이 위험하니 가운데 길로 모임.',
              '[타오르는 날개] 양옆 직선 둘(폭 14m씩)이 터짐: 가운데 길이라 무사.'
            ],
            seq: [
              { s: '뱀', cast: '창조물의 불춤', by: HP, mv: SIDE, face: 0, mk: [] },
              { s: '가운데', cast: '타오르는 송곳니', by: HP, face: 0, mk: [] },
              { s: '새', cast: '창조물의 불춤', by: HP, mv: MIDL, face: 0, mk: [] },
              { s: '양옆', cast: '타오르는 날개', by: HP, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '이름이 같은 기술이라 시전 막대만으로는 알 수 없음. 생물 모양을 봄.' },
            kp: ['뱀 = 양옆', '새 = 가운데'] },

          { h: '단불 창조 둘: 파란 불이 지나가지 않는 칸 + 헤미테오스 플레어(산개)', en: 'Volcanic Torches · Torch Flame · Hemitheos\'s Flare', cast: '단불 창조',
            d: [...D0(), FL([0, -100], [0, 100], 1, 2), FL([-100, 0], [100, 0], 1, 2), FA([0, -20], [0, -60], 1, 1), FA([-20, 0], [-60, 0], 1, 1), FA([0, 20], [0, 60], 1, 1), ...TL(GRID.filter(([x, y]) => !(x > 0 && y > 0)), 2, 'warn'), ...TL(GRID.filter(([x, y]) => !(x > 0 && y > 0)), 3),
              FL([0, -100], [0, 100], 4, 4), FL([-100, 0], [100, 0], 4, 4), ...TL(GRID.filter(([x, y]) => !(x < 0 && y > 0)), 4, 'warn'), ...TL(GRID.filter(([x, y]) => !(x < 0 && y > 0)), 5), ...R8.map(r => ON(r, GRD3([-50, 50])[r], 30, 5, 'bad', 5, { c: ORA }))],
            cap: '파란 불 셋이 바닥 선을 따라 달리며 테두리를 그림 → 불에 둘러싸인 칸이 약 10초 뒤 터짐 → 불이 꺾이지 않은 쪽의 네 칸만 안전(그림은 남동 예시) · 두 번째는 모두에게 원(헤미테오스 플레어 · 반지름 6m)이 같이 옴 → 안전한 네 칸 안에서 산개(그림은 남서 예시) · 뒤에는 창조물의 불춤 · 전체 · 불뱀 진격',
            steps: [
              '[단불 창조] 파란 불 셋이 가운데에서 출발해 선을 따라 달림: 어느 쪽으로 꺾는지 눈으로 따라감.',
              '[기술 전조] 불이 둘러싼 칸 = 북서 · 북동 · 남서(예시): 불이 가지 않은 남동 네 칸으로.',
              '[단불] 둘러싸인 칸이 모두 터짐(한 칸 10m): 남동이라 무사.',
              '[헤미테오스 플레어] 두 번째 단불 창조 + 모두에게 표식: 이번 안전한 남서 네 칸(예시)으로 가며 산개.',
              '[헤미테오스 플레어] 저마다 원(반지름 6m) + 단불이 같이 터짐: 네 칸 안에서 벌어져 한 번씩만 맞음.'
            ],
            seq: [
              { s: '파란 불', cast: '단불 창조', by: HP, mv: MIDL, face: 180, mk: [] },
              { s: '안전한 칸', mv: PUT(R8, [[30, 32], [48, 30], [34, 62], [56, 62], [28, 48], [66, 42], [42, 46], [52, 78]]), face: 180, mk: [] },
              { s: '폭발', cast: '단불', by: HP, face: 180, mk: [] },
              { s: '두 번째', cast: '헤미테오스 플레어', by: HP, mv: GRD3([-50, 50]), face: 180, mk: R8, mkc: ORA },
              { s: '같이', cast: '헤미테오스 플레어', by: HP, face: 180, mk: R8, mkc: ORA }
            ],
            roles: RL(),
            sw: { 1: '불이 처음 꺾인 순간 안전한 쪽이 정해짐.', 4: '네 칸 안에 여덟이 들어가니 구석까지 넓게 씀.' },
            kp: ['불이 안 간 네 칸', '두 번째는 그 안에서 산개'] }
        ] },

      { id: 'pd8n1', name: '신체 변이 · 4중 화염 폭풍', color: '#4a7a48',
        wake: '보스가 쇠사슬을 풀고 모습을 바꿈. 팔 쪽이 풀리면 고르곤 · 다리 쪽이 풀리면 켄타우로스. 어느 쪽이 먼저 올지는 때마다 다르고, 한 번씩 모두 나옴.',
        cards: [
          { h: '신체 변이(고르곤) → 그림자 속으로 = 시선 등지기 → 고르곤 둘 처치 → 고르곤의 침 → 폭염 파동', en: 'Reforged Reflection · Into the Shadows · Petrifaction · Gorgospit · Ektothermos', cast: '그림자 속으로',
            d: [...D0('뱀'), ...EYE(['S', 'W'], 1, 3), ...MANY(GO, [GP.S, GP.W], 10, GOC, 3, 4), LINEB(C0, 135, 5, 50, 'warn'), LINEB(C0, 135, 6, 50)],
            cap: '눈 표시 둘이 땅속을 돌다가 멈춤 → 고르곤이 솟는 순간 그쪽을 보고 있으면 석화 → 등을 돌림 · 솟은 고르곤 둘은 처치 대상(고르곤의 머리 시전 15초 안에) → 고르곤의 침 = 아무나 한 사람 쪽으로 폭 10m 직선, 두 번 → 폭염 파동 = 전체 · 고르곤 자리는 예시',
            steps: [
              '[그림자 속으로] 눈 표시 둘이 땅속을 돌아다님: 어디서 멈추는지 보며 보스 둘레에 있음.',
              '[기술 전조] 남쪽 · 서쪽에서 멈춤(예시): 두 곳을 모두 등지도록 북동쪽을 봄.',
              '[석화] 고르곤 둘이 솟아오르며 시선: 등지고 있어 무사.',
              '[고르곤의 머리] 시전 15초가 끝나기 전에 두 마리 처치: 탱커가 한 마리씩 맡음.',
              '[기술 전조] 보스가 한 사람을 향해 돌아섬(예시 D2): 그 방향에서 비켜섬.',
              '[고르곤의 침] 보스에게서 직선(폭 10m): 비켜서서 무사 · 한 번 더 이어짐.',
              '[폭염 파동] 피할 수 없는 전체 피해: 보스가 원래 모습으로 돌아옴.'
            ],
            seq: [
              { s: '눈 표시', cast: '그림자 속으로', by: HP, mv: CLK(28), face: 180, mk: [] },
              { s: '멈춤', face: 180, pface: { '*': 45 }, mk: [] },
              { s: '시선', cast: '석화', by: GO, face: 180, pface: { '*': 45 }, tint: { c: '#d03050', a: 0.12 }, mk: [] },
              { s: '처치', mv: { T1: [-12, 34], D1: [-20, 48], H1: [14, 30], D3: [20, 46], T2: [-32, -8], D2: [-48, -20], H2: [-30, -24], D4: [-64, -16] }, face: 180, pface: { '*': null }, tg: Object.assign(Object.fromEntries(LP.map(r => [r, GO])), Object.fromEntries(RP.map(r => [r, GO + '#2']))), mk: [] },
              { s: '돌아섬', cast: '고르곤의 침', by: HP, mv: { T1: [0, -30], T2: [30, -16], D1: [-22, 16], H1: [-30, -26], D3: [-14, 50], D4: [54, -14], H2: [-38, 38], D2: [44, 4] }, tg: TGT(HP), face: 135, mk: ['D2'], mkc: TBC },
              { s: '직선', cast: '고르곤의 침', by: HP, face: 135, mk: [] },
              { s: '전체', cast: '폭염 파동', by: HP, face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['남쪽 고르곤', ''], ['서쪽 고르곤', ''], ['', ''], ['', ''], ['남쪽 고르곤', ''], ['서쪽 고르곤', ''], ['남쪽 고르곤', ''], ['서쪽 고르곤', '']],
            sw: { 1: '둘 사이가 90도면 반대 대각을 보면 됨.', 3: '못 처치하면 고르곤의 머리로 전체에 큰 피해.' },
            kp: ['솟을 때 등지기', '15초 안에 처치'] },

          { h: '신체 변이(켄타우로스) → 맹렬한 발걸음 = 넉백 연속 → 난폭한 앞발질', en: 'Reforged Reflection · Blazing Footfalls · Quadrupedal Impact · Rearing Rampage', cast: '맹렬한 발걸음',
            d: [...D0('켄타우로스', [0, -82]), ...PATHV(1, 'warn', 1), ...PSHV(1, 1), KSP([94, 0], 2, 5), KSP([0, 94], 2, 6), ...PATHV(3), ...PSHV(3, 3), ...PATHV(2, 'warn', 2)],
            cap: '보스가 북쪽 끝으로 뛰고 갈 길을 순서대로 보여 줌: 첫째 = 가운데 길(불꽃 발자국: 길 양옆으로 10m 밀림) · 둘째 = 동쪽 표시 · 셋째 = 남쪽 표시(발구름 충격: 표시에서 22m 밀림) → 넉백 저항이 듣지 않으니 표시에 바짝 붙어 넓은 쪽으로 밀림 → 마지막에 난폭한 앞발질 = 전체 · 표시 방향은 예시',
            steps: [
              '[맹렬한 발걸음] 보스가 북쪽 끝으로 뜀 · 첫 표시 = 남북으로 난 가운데 길: 길 바로 옆에 섬.',
              '[기술 전조] 다음 표시 = 동쪽 → 남쪽 순서(예시): 다음 표시가 있는 동쪽 옆으로 모임.',
              '[불꽃 발자국] 보스가 길을 따라 달림: 동쪽으로 10m 밀림.',
              '[발걸음 충격] 다음은 동쪽 표시: 표시 앞에 바짝 붙어 서쪽으로 밀릴 준비.',
              '[발구름 충격] 동쪽에서 22m 밀림: 바닥 서쪽에 안전하게 떨어짐.',
              '[발구름 충격] 남쪽 표시로 달려가 붙음: 이번에는 북쪽으로 밀릴 준비.',
              '[난폭한 앞발질] 북쪽으로 밀린 뒤 전체 피해: 광역 치유 · 보스가 원래 모습으로 돌아옴.'
            ],
            seq: [
              { s: '길 표시', cast: '맹렬한 발걸음', by: HP, mv: S(PUT(LP, [[-46, -26], [-46, 30], [-46, 2], [-60, 16]]), PUT(RP, [[46, -26], [46, 30], [46, 2], [60, 16]])), face: 180, mk: [] },
              { s: '순서', cast: '맹렬한 발걸음', by: HP, mv: PUT(LN2, [[41, -34], [41, -20], [41, -6], [41, 8], [41, 22], [41, 36], [53, -13], [53, 15]]), face: 180, mk: [] },
              { s: '길 돌진', cast: '불꽃 발자국', by: HP, bm: { [HP]: [0, 82] }, mv: PUT(LN2, [[91, -34], [91, -20], [91, -6], [91, 8], [91, 22], [91, 36], [80, -13], [80, 15]]), slide: 1, face: 180, mk: [] },
              { s: '동쪽에 붙음', cast: '발걸음 충격', by: HP, bm: { [HP]: { to: [90, -62], leap: 1 } }, mv: ELN(84), face: 270, mk: [] },
              { s: '서쪽으로', cast: '발구름 충격', by: HP, bm: { [HP]: { to: [90, 0], leap: 1 } }, kb: { from: [100, 0], d: 110, arrow: true }, face: 270, mk: [] },
              { s: '남쪽에 붙음', cast: '발구름 충격', by: HP, mv: SLN(84), face: 270, mk: [] },
              { s: '북쪽으로', cast: '난폭한 앞발질', by: HP, bm: { [HP]: { to: [0, 88], leap: 1 } }, kb: { from: [0, 100], d: 110, arrow: true }, face: 0, tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '표시가 뜬 순서를 외움. 첫 길에서 다음 표시 쪽으로 밀리면 편함.', 3: '표시에서 멀면 반대쪽 불길까지 밀림.' },
            kp: ['표시 순서 외우기', '표시에 붙어 넓은 쪽으로'] },

          { h: '4중 화염 폭풍 → 불뱀 승천 세 번 = 줄이 이어진 불구덩이에서 먼 쪽으로', en: 'Fourfold Fires · Abyssal Fires · Cthonic Vent', cast: '4중 화염 폭풍',
            d: [...D0(), ...Object.keys(PL).map(q => ZC(PL[q], 24, 1, 'warn', 1, { falloff: 1 })), ...Object.keys(PL).map(q => ZC(PL[q], 60, 2, 'bad', 2, { falloff: 1, clip: 1 })), ...POOL(['SW', 'SE'], 3, 8), ...POOL(['NW', 'NE'], 3, 8, '#ff4a20'), ...TIE(['NW', 'NE'], 3, 4), ...VENT(['NW', 'NE'], 4), ...MANY(SK, [PL.NE, PL.SE], 9, SKC, 5, 6), ...VENT(['NE', 'SE'], 6), ...MANY(SK, [PL.NW, PL.SE], 9, SKC, 7, 8, {}, 2), ...VENT(['NW', 'SE'], 8)],
            cap: '네 구석에 거리 감소 폭발(멀수록 약함) → 가운데로 · 터진 자리에 불구덩이 넷이 남고 그중 둘에 보스가 줄을 이음 → 줄이 이어진 곳에서 큰 원(반지름 23m) → 줄이 없는 두 구덩이 쪽으로 · 그다음에는 불뱀 둘이 다른 구덩이로 뛰어들고 그곳에서 같은 원 · 모두 세 번 · 옆으로 나란하면 반대편 절반, 대각이면 남은 두 구석이 안전',
            steps: [
              '[4중 화염 폭풍] 네 구석에 표시: 가장 먼 가운데로 모임.',
              '[화염 폭풍] 네 구석이 터짐(멀수록 약함): 가운데에서 전체 피해를 회복.',
              '[기술 전조] 불구덩이 넷 가운데 북서 · 북동에 줄이 이어짐(예시): 남쪽으로 이동.',
              '[불뱀 승천] 북쪽 두 곳에서 큰 원(반지름 23m): 남쪽이라 무사.',
              '[기술 전조] 불뱀 둘이 북동 · 남동 구덩이로 뛰어듦(예시): 반대편 서쪽으로.',
              '[불뱀 승천] 동쪽 두 곳에서 큰 원: 서쪽이라 무사.',
              '[기술 전조] 불뱀 둘이 북서 · 남동으로 뛰어듦(예시): 대각이면 남은 북동 · 남서 구석으로.',
              '[불뱀 승천] 대각 두 곳에서 큰 원: 구석 깊숙이 있어 무사 · 곧 창조물의 불춤이 이어짐.'
            ],
            seq: [
              { s: '네 구석', cast: '4중 화염 폭풍', by: HP, mv: CEN, face: 180, mk: [] },
              { s: '폭발', cast: '화염 폭풍', by: HP, face: 180, tint: FLASH, mk: [] },
              { s: '첫 줄', cast: '불뱀 승천', by: HP, mv: SOUTH, face: 180, mk: [] },
              { s: '첫째', cast: '불뱀 승천', by: HP, face: 180, mk: [] },
              { s: '뛰어듦', cast: '불뱀 승천', by: HP, mv: WEST, face: 270, mk: [] },
              { s: '둘째', cast: '불뱀 승천', by: HP, face: 270, mk: [] },
              { s: '대각', cast: '불뱀 승천', by: HP, mv: DIAG, face: 180, mk: [] },
              { s: '셋째', cast: '불뱀 승천', by: HP, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '줄이 이어진 구덩이는 불이 크게 솟음.', 6: '대각일 때는 구석 안쪽까지 들어가야 함.' },
            kp: ['줄 없는 구덩이 쪽', '나란하면 절반 · 대각이면 구석'] }
        ] },

      { id: 'pd8n2', name: '뒷부분 · 섞여서 반복', color: '#8a5ad8',
        wake: '배운 기술이 둘씩 겹쳐 나옴. 고르곤 쪽과 넉백 쪽의 순서는 때마다 다르고, 처치할 때까지 되풀이됨.',
        cards: [
          { h: '고르곤 + 환영 넷의 고르곤의 침(가장자리) + 단불 창조', en: 'Into the Shadows · Illusory Hephaistos · Gorgospit · Volcanic Torches', cast: '그림자 속으로',
            d: [...D0('뱀'), ...MANY(IL, [[-75, -112], [112, -75], [75, 112], [-112, 75]], 8, ILC, 1, 3), ...EYE(['S', 'E'], 1, 3), ...RING4(2, 'warn'), ...MANY(GO, [GP.S, GP.E], 10, GOC, 3, 5), ...RING4(3), FL([0, -100], [0, 100], 3, 4), FL([-100, 0], [100, 0], 3, 4), FA([-20, 0], [-60, 0], 3, 3), FA([0, -20], [0, -60], 3, 3), ...TL(GRID.filter(([x, y]) => x < 0 && y < 0), 4, 'warn'), ...TL(GRID.filter(([x, y]) => x < 0 && y < 0), 5)],
            cap: '바깥 네 모서리에 헤파이스토스의 환영 넷 → 가장자리를 따라 고르곤의 침(폭 10m) 넷 → 가운데 20m 네모만 안전 · 그 안에서 고르곤 시선을 등짐 · 같은 때 파란 불 둘이 달리기 시작 → 가장자리가 끝나면 불에 둘러싸이지 않은 쪽에서 고르곤 둘을 처치 · 단불 자리는 예시(때마다 다름)',
            steps: [
              '[그림자 속으로] 바깥 네 모서리에 환영 넷 + 눈 표시 둘: 가운데 네 칸 안으로 모임.',
              '[기술 전조] 환영이 가장자리를 따라 직선 넷을 준비 · 눈 표시는 남쪽 · 동쪽에서 멈춤(예시): 가운데에서 북서쪽을 봄.',
              '[석화] 고르곤이 솟으며 시선 + 가장자리 직선 넷(고르곤의 침)이 같이 터짐: 가운데에서 등지고 있어 무사.',
              '[단불 창조] 파란 불 둘이 북서 네 칸을 둘러쌈(예시): 그 밖에서 고르곤 둘을 나눠 처치.',
              '[단불] 둘러싸인 칸이 터짐: 불 밖에서 끝까지 처치하면 고르곤의 침 둘 → 폭염 파동.'
            ],
            seq: [
              { s: '환영 넷', cast: '그림자 속으로', by: HP, mv: CLK(28), face: 180, mk: [] },
              { s: '가운데', cast: '고르곤의 침', by: IL, face: 180, pface: { '*': 315 }, mk: [] },
              { s: '시선 · 직선', cast: '석화', by: GO, face: 180, pface: { '*': 315 }, tint: { c: '#d03050', a: 0.12 }, mk: [] },
              { s: '처치', cast: '단불 창조', by: HP, mv: { T1: [12, 33], D1: [20, 46], H1: [27, 30], D3: [17, 62], T2: [31, -11], D2: [46, -20], H2: [22, -26], D4: [63, -15] }, face: 180, pface: { '*': null }, tg: Object.assign(Object.fromEntries(LP.map(r => [r, GO])), Object.fromEntries(RP.map(r => [r, GO + '#2']))), mk: [] },
              { s: '폭발', cast: '단불', by: HP, face: 180, mk: [] }
            ],
            roles: [['남쪽 고르곤', ''], ['동쪽 고르곤', ''], ['', ''], ['', ''], ['남쪽 고르곤', ''], ['동쪽 고르곤', ''], ['남쪽 고르곤', ''], ['동쪽 고르곤', '']],
            sw: { 1: '가운데 네 칸에서도 끝에 서면 직선에 스침.' },
            kp: ['가운데 네 칸 + 등지기', '불 밖에서 처치'] },

          { h: '4중 화염 폭풍 + 단불 창조 + 헤미테오스 플레어', en: 'Fourfold Fires · Cthonic Vent · Volcanic Torches · Hemitheos\'s Flare', cast: '단불 창조',
            d: [...D0(), ...POOL(['NW', 'SW'], 1, 4), ...POOL(['NE', 'SE'], 1, 4, '#ff4a20'), ...TIE(['NE', 'SE'], 1, 2), ...VENT(['NE', 'SE'], 2), FL([0, -100], [0, 100], 2, 4), FL([-100, 0], [100, 0], 2, 4), FA([-20, 0], [-60, 0], 2, 3), FA([0, 20], [0, 60], 2, 3), FA([20, 0], [60, 0], 2, 3), ...MANY(SK, [PL.SW, PL.SE], 9, SKC, 3, 4), ...VENT(['SW', 'SE'], 4), ...TL(GRID.filter(([x, y]) => !(x > 0 && y < 0)), 5, 'warn'), ...R8.map(r => ON(r, GRD3([50, -50])[r], 30, 6, 'bad', 6, { c: ORA })), ...TL(GRID.filter(([x, y]) => !(x > 0 && y < 0)), 6)],
            cap: '앞에서 배운 4중 화염 폭풍 · 불뱀 승천 도중에 파란 불 셋이 달리기 시작 → 큰 원을 피하면서 불이 가지 않은 네 칸을 찾아 두고, 불뱀이 끝나면 그 칸 안에서 산개(헤미테오스 플레어 · 반지름 6m) → 창조물의 불춤이 바로 이어짐 · 줄 · 칸은 예시',
            steps: [
              '[불뱀 승천] 네 구석 폭발 뒤 줄이 북동 · 남동에 이어짐(예시): 서쪽으로.',
              '[단불 창조] 첫 큰 원이 터지는 동안 파란 불 셋이 달리기 시작: 불이 가지 않는 쪽이 북동임을 확인(예시).',
              '[기술 전조] 불뱀 둘이 남서 · 남동으로 뛰어듦(예시): 북쪽으로 이동.',
              '[불뱀 승천] 남쪽 두 곳에서 큰 원(반지름 23m): 북쪽이라 무사.',
              '[헤미테오스 플레어] 모두에게 표식 + 불에 둘러싸인 칸이 위험: 안전한 북동 네 칸 안에서 산개.',
              '[헤미테오스 플레어] 저마다 원(반지름 6m)과 단불이 이어서 터짐: 네 칸 안에서 벌어져 무사.'
            ],
            seq: [
              { s: '첫 줄', cast: '불뱀 승천', by: HP, mv: WEST, face: 270, mk: [] },
              { s: '불 출발', cast: '단불 창조', by: HP, face: 270, mk: [] },
              { s: '뛰어듦', cast: '불뱀 승천', by: HP, mv: Object.fromEntries(Object.entries(SOUTH).map(([r, v]) => [r, [v[0], -v[1]]])), face: 0, mk: [] },
              { s: '남쪽', cast: '불뱀 승천', by: HP, face: 0, mk: [] },
              { s: '산개', cast: '헤미테오스 플레어', by: HP, mv: GRD3([50, -50]), face: 0, mk: R8, mkc: ORA },
              { s: '같이', cast: '헤미테오스 플레어', by: HP, face: 0, mk: R8, mkc: ORA }
            ],
            roles: RL(),
            sw: { 1: '피하면서 불의 방향도 함께 봐야 함. 파티 표식으로 알려 주면 편함.' },
            kp: ['큰 원 피하며 칸 찾기', '안전한 네 칸에서 산개'] },

          { h: '맹렬한 발걸음 세 번째 표시까지 = 길 → 표시 셋 → 난폭한 앞발질', en: 'Blazing Footfalls · Trailblaze · Quadrupedal Impact ×3', cast: '맹렬한 발걸음',
            d: [...D0('켄타우로스', [0, -82]), ...PATHV(1, 'warn', 1), ...PSHV(1, 1), KSP([94, 0], 1, 3), KSP([0, 94], 1, 4), KSP([0, -94], 1, 5), ...PATHV(2), ...PSHV(2, 2)],
            cap: '처음과 같지만 표시가 하나 더 있음: 가운데 길 → 동쪽 → 남쪽 → 북쪽(예시) · 매번 표시 앞에 바짝 붙어 반대편으로 밀리되, 다음 표시가 있는 쪽으로 살짝 비켜 서면 덜 뜀 · 넉백 저항은 듣지 않음',
            steps: [
              '[맹렬한 발걸음] 가운데 길 + 표시 셋(동 → 남 → 북 · 예시): 순서를 외우고 길의 동쪽 옆에 섬.',
              '[불꽃 발자국] 길을 따라 달림: 동쪽으로 10m 밀려 첫 표시에 가까워짐.',
              '[발구름 충격] 동쪽 표시에 붙었다가 22m 밀림: 서쪽에 안전하게 떨어짐.',
              '[발구름 충격] 남쪽 표시로 달려가 붙었다가 밀림: 북쪽 표시 가까이에 떨어짐.',
              '[발구름 충격] 북쪽 표시에 바로 붙음: 남쪽으로 밀릴 준비.',
              '[난폭한 앞발질] 남쪽으로 밀린 뒤 전체 피해: 처치할 때까지 앞의 기술이 되풀이됨.'
            ],
            seq: [
              { s: '순서', cast: '맹렬한 발걸음', by: HP, mv: PUT(LN2, [[41, -34], [41, -20], [41, -6], [41, 8], [41, 22], [41, 36], [53, -13], [53, 15]]), face: 180, mk: [] },
              { s: '길 돌진', cast: '불꽃 발자국', by: HP, bm: { [HP]: [0, 82] }, mv: PUT(LN2, [[91, -34], [91, -20], [91, -6], [91, 8], [91, 22], [91, 36], [80, -13], [80, 15]]), slide: 1, face: 180, mk: [] },
              { s: '동쪽', cast: '발구름 충격', by: HP, bm: { [HP]: { to: [90, 0], leap: 1 } }, mv: ELN(80), kb: { from: [100, 0], d: 110, arrow: true }, face: 270, mk: [] },
              { s: '남쪽', cast: '발구름 충격', by: HP, bm: { [HP]: { to: [0, 88], leap: 1 } }, mv: SLN(80), kb: { from: [0, 100], d: 110, arrow: true }, face: 0, mk: [] },
              { s: '북쪽에 붙음', cast: '발구름 충격', by: HP, mv: NLN(84), face: 0, mk: [] },
              { s: '남쪽으로', cast: '난폭한 앞발질', by: HP, bm: { [HP]: { to: [0, -88], leap: 1 } }, kb: { from: [0, -100], d: 110, arrow: true }, face: 180, tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '밀린 뒤 다음 표시까지 약 3초. 바로 뜀.' },
            kp: ['표시 셋 순서', '붙고 → 밀리고 → 바로 다음'] }
        ] }
    ]),
    GL: [
      ['창조물의 불춤', '어디?', '염령사(뱀) = 양옆 · 염령조(새) = 가운데.'],
      ['고르곤', '어떻게?', '솟는 순간 등지고, 15초 안에 처치.'],
      ['맹렬한 발걸음', '어떻게?', '표시 순서를 외우고 표시에 붙어 넓은 쪽으로 밀림(저항 안 들음).'],
      ['불뱀 승천', '어디?', '줄 · 불뱀이 간 구덩이의 반대편 · 대각이면 남은 구석.'],
      ['단불', '어디?', '파란 불이 둘러싸지 않은 칸.']
    ],
    EV: [
      ['pd8n0', 12, '창세의 불꽃', 'aoe', null, 0, 2],
      ['pd8n0', 56, '불뱀 진격', 'tb', 'T1', 0, 4],
      ['pd8n1', 112, '폭염 파동', 'aoe', null, 0, 7],
      ['pd8n1', 173, '창세의 불꽃', 'aoe', null, null, 0],
      ['pd8n1', 225, '난폭한 앞발질', 'aoe', null, 1, 7],
      ['pd8n2', 291, '창세의 불꽃', 'aoe', null, null, 0],
      ['pd8n2', 299, '불뱀 진격', 'tb', 'T1', null, 0],
      ['pd8n2', 353, '폭염 파동', 'aoe', null, null, 0],
      ['pd8n2', 420, '창세의 불꽃', 'aoe', null, null, 0],
      ['pd8n2', 428, '창세의 불꽃', 'aoe', null, null, 0],
      ['pd8n2', 436, '불뱀 진격', 'tb', 'T1', null, 0],
      ['pd8n2', 495, '난폭한 앞발질', 'aoe', null, 2, 6],
      ['pd8n2', 529, '창세의 불꽃', 'aoe', null, null, 0],
      ['pd8n2', 537, '불뱀 진격', 'tb', 'T1', null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '연옥편 4층 새로 씀(효월 레이드 · 최소 아이템 레벨 585). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 883 마의 전당 판데모니움: 연옥편 4 · 헤파이스토스(BNpcName 11399) · 염령조(11403) · 염령사(11404) · 헤파이스토스의 환영(11405) · 고르곤(11517) · 창조물의 불춤(78EC · 78ED) · 타오르는 송곳니(78EE 직선 42m 폭 14m) · 타오르는 날개(78EF 직선 14m 폭 42m) · 불뱀 승천(78F0 · 78F5 · 78F6 · 794D 원 23m) · 화염 폭풍(78F1) · 4중 화염 폭풍(78F2) · 단불 창조(78F7 · 71DE) · 단불(78F8 네모 10m) · 그림자 속으로(78FB) · 석화(6723 · 78FC) · 고르곤의 머리(78FD) · 폭염 파동(78FE) · 고르곤의 침(78FF · 6FD7 직선 폭 10m) · 맹렬한 발걸음(7900 · 790A) · 불꽃 발자국(7901 · 790D) · 발걸음 충격(7902) · 발구름 충격(7103) · 창세의 불꽃(7905) · 헤미테오스 플레어(7906 · 7907 원 6m) · 불뱀 진격(7908 직선 폭 5m) · 신체 변이(794B · 794C) · 난폭한 앞발질(79AB).'
      + ' 자료: 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p8n) · 공개 모듈(BossmodReborn P8N 장판 크기 · 넉백 10m · 22m) · 일본 공략(화면).'
      + ' 확인 못 함: 징 자리(예시) · 고르곤 · 표시 · 불구덩이 줄 · 단불 칸의 방향(때마다 다름 · 그림은 예시) · 환영 넷과 함께 오는 단불 두 개가 그리는 칸 수(예시로 네 칸) · 불꽃 발자국 가운데 길의 정확한 폭(영웅 값 14m로 그림).'
      + ' 엔진 바람: 파란 불이 선을 따라 달리는 모습 · 보스가 직선으로 달리며 양옆을 미는 넉백.'
  });

  /* =========================== 영웅 =========================== */
  // 둘씩 짝: T1·D3 북서 · T2·D4 북동 · H1·D1 남서 · H2·D2 남동
  const PAIR = (a, b) => PUT(['T1', 'D3', 'T2', 'D4', 'H1', 'D1', 'H2', 'D2'], [[-a[0], -a[1]], [-b[0], -b[1]], [a[0], -a[1]], [b[0], -b[1]], [-b[0], b[1]], [-a[0], a[1]], [b[0], b[1]], [a[0], a[1]]]);
  const PMID = (a, b) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [x * (a[0] + b[0]) / 2, y * (a[1] + b[1]) / 2]);
  const DUO = (a, b, sq, o) => PMID(a, b).map(p => ZC(p, 15, sq, 'buf', sq, Object.assign({ c: YEL }, o)));
  const OCT = (M, sq, rs = R8, o) => rs.map(r => ON(r, M[r], 30, sq, 'bad', sq, Object.assign({ c: ORA }, o)));
  const PB = [[12, 60], [28, 70]], PS = [[44, 48], [60, 58]], PC = [[17, 28], [29, 20]];
  const G10 = GRD3(C0);
  const OPIN = { D3: [-23, -68], D4: [23, -68], T1: [-23, -24], T2: [23, -24], D1: [-23, 28], D2: [23, 28], H1: [-23, 78], H2: [23, 78] };
  const V2 = [-50, 50], EDGE4 = [[0, -112], [112, 0], [0, 112], [-112, 0]];
  const CLN = (sq, gq, o) => MANY(IL, EDGE4, 8, ILC, sq, gq, o);
  const VCUT = (sq, k, gq) => BQ([-100, 0], [100, 0], 50, sq, k, gq), HCUT = (sq, k, gq) => BQ([0, -100], [0, 100], 50, sq, k, gq);

  /* ---- 후반 ---- */
  const MK2 = [{ m: 'A', xy: [0, -92] }, { m: 'B', xy: [90, 0] }, { m: 'C', xy: [0, 92] }, { m: 'D', xy: [-90, 0] }, { m: '1', xy: [0, -70] }, { m: '2', xy: [0, -20] }, { m: '3', xy: [-50, -50] }, { m: '4', xy: [50, -50] }];
  const BN = [0, -122], D2 = () => [SQ, ...RIMS, BOSS('후반', BN), ...MK2];
  const HOME2 = { T1: [-9, -62], T2: [9, -62], D1: [-28, -46], D2: [28, -46], H1: [-26, -8], H2: [26, -8], D3: [-48, -26], D4: [48, -26] };
  const HALF = (w, sq, k, gq) => BQ([w * 47.5, -100], [w * 47.5, 100], 105, sq, k, gq); // 재의 불길(21m): w = -1 서쪽 · 1 동쪽
  const ROWY = [-75, -25, 25, 75], ROWS = (w, L, sq, k, gq) => L.map(i => BQ([w * 100, ROWY[i - 1]], [-w * 100, ROWY[i - 1]], 50, sq, k, gq));
  const RCL = (w, L, sq, gq, off = 0) => MANY(IL, L.map(i => [w * 112, ROWY[i - 1]]), 8, ILC, sq, gq, { md: '후반' }, off);
  const TW = (L, c, sq, gq) => L.map(p => ZC(p, 15, sq, 'buf', gq, { c }));
  const AC = '#e0503a', BEC = '#d8b020', GC = '#8a6a4a', AIR = GRN, WAT = BLU, THU = PUR;
  const SHIFT = (L, sq, k, gq, ok) => L.map(p => BC(p, 100, sq, k, gq, Object.assign({ c: '#a860c8' }, ok ? { ok } : {})));
  const NP = [0, -92], EP = [92, 0], SP = [0, 92];

  // 환영 창조 1 자리(서 · 동 두 칸짜리) · 네 구석 여덟 각도 · 한 칸에 여덟 · 서쪽 절반 산개
  const ILB = { T1: [-42, -20], D3: [-85, -22], H1: [-82, 24], D1: [-44, 22], T2: [42, -20], D4: [85, -22], H2: [82, 24], D2: [44, 22] };
  const SPR = { T1: [-44, -44], D3: [-44, -90], T2: [44, -44], D4: [90, -44], D1: [-44, 44], H1: [-90, 44], D2: [44, 44], H2: [44, 90] };
  const TILE8 = c => PUT(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-15, -15], [0, -15], [-15, 1], [0, 1], [15, 15], [0, 16], [15, -15], [15, 0]], c);
  const WOC = { D3: [-47, -82], D1: [-47, -44], T1: [-26, 0], T2: [-62, 0], H1: [-92, -28], H2: [-92, 28], D2: [-47, 44], D4: [-50, 84] };
  const G4 = [[0, -75], [75, 0], [0, 75], [-75, 0]];
  const XI = { D3: [-42, -42], D4: [42, -42], D1: [-42, 42], D2: [42, 42] }, XI2 = { T1: [-42, -42], T2: [42, -42], H1: [-42, 42], H2: [42, 42] };
  const SOFAR = PUT(LN2, [[-21, 66], [21, 66], [-7, 66], [7, 66], [-14, 80], [14, 80], [-28, 82], [28, 82]]);
  const E150 = PUT(LN2, [[84, -6], [84, 6], [72, -6], [72, 6], [60, -6], [60, 6], [60, -19], [60, 19]]); // 30m 밀려도 벽에 안 닿는 자리
  const LANE = (a, b) => PUT(['T1', 'D3', 'T2', 'D4', 'H1', 'D1', 'H2', 'D2'], [[a, -72], [b, -72], [a, -24], [b, -24], [b, 24], [a, 24], [b, 72], [a, 72]]);
  // 술식 기술 산개 자리 · 만상의 잿더미 줄 · 개념 색
  const NAP = { D1: [-72, -52], T1: [0, -54], H1: [-38, -24], H2: [38, -24], T2: [0, 20], D4: [44, 14], D3: [-50, -91], D2: [-37, -91] };
  const NA1S = ['T1', 'T2', 'H1', 'H2', 'D1', 'D4'];
  const NB = { T1: [-51, -92], T2: [-38, -92], H1: [-54, -57], H2: [0, -57], D4: [48, -57], D2: [92, -57], D3: [52, -92], D1: [92, -92] };
  const LDP = { T1: [-50, -92], T2: [-92, -50], H1: [-92, 0], H2: [-50, 50], D1: [50, -92], D2: [92, -50], D3: [92, 0], D4: [50, 50] };
  const LDTP = [[[-75, -25], [25, -25]], [[-25, 25], [25, 25]], [[-25, -75], [75, -25]], [[-75, 25], [75, 25]]];
  const LDT = (i, sq, gq) => LDTP[i].map(p => ZC(p, 20, sq, 'buf', gq, { c: YEL }));
  const C1K = { D1: AC, H1: BEC, D2: GC, T1: AC, H2: BEC, D3: GC, T2: GRY, D4: GRY };
  const C1L = ['T1', 'T2', 'H2', 'D4', 'D3', 'D2'], C1K2 = { T1: AC, T2: AC, H2: BEC, D4: BEC, D3: GC, D2: GC };
  const C2L = ['D1', 'H1', 'D2', 'T1', 'T2', 'H2'], C2K = { D1: AC, H1: BEC, D2: GC, T1: AC, T2: BEC, H2: GC, D3: AC, D4: AC }, C2K2 = { T1: AC, T2: BEC, H1: BEC, H2: GC };
  // 환영 유도: [맡은 사람, 처음 환영 자리, 옮긴 자리, 이름 번호]
  const BAIT = [['D1', [0, -112], [75, -112], ''], ['D4', [112, 0], [112, 75], '#2'], ['D2', [0, 112], [-75, 112], '#3'], ['D3', [-112, 0], [-112, -75], '#4']];
  const BQ1 = { D1: [0, -82], D4: [82, 0], D2: [0, 82], D3: [-82, 0] }, BQ2 = { D1: [75, -30], D4: [30, 75], D2: [-75, 30], D3: [-30, -75] };
  const DMP = { T1: [-66, -52], H1: [-22, -52], D3: [22, -52], D1: [66, -52], T2: [-66, -8], H2: [-22, -8], D4: [22, -8], D2: [66, -8] };
  const DT1 = [[-72, -22], [-34, 40], [34, 40], [72, -22]], DT2 = [[-52, -64], [-60, 22], [60, 22], [52, -64]];

  H.add({
    key: 'pdns8', raid: '마의 전당 판데모니움: 연옥편(영웅) 4', en: ['abyssos: the eighth circle (savage)', 'p8s'], names: ['마의 전당 판데모니움: 연옥편(영웅) 4', '연옥편 영웅 4층', '연옥편 영식 4층'], lv: 90,
    BC: { [HP]: HPC, [IL]: ILC, [GO]: GOC, [PX]: PXC, [SK]: SKC },
    ov: { title: '한눈에 보는 연옥편 영웅 4층', one: '전반은 구상을 기억하며 신체 변이 넷을 넘기고 체력을 절반 밑으로 낮추는 전투, 후반은 개념 디버프를 합쳐 생물을 만드는 전투. 두 전투가 이어지고, 후반까지 가면 전멸해도 후반부터 다시 시작하는 레이드',
      lines: ['**구상** = 옥타플레어(산개) · 테트라플레어(둘씩)를 기억했다가 나중에 발동', '**고르곤의 저주** = 눈으로 석화 → 뱀독으로 처치', '**술식 기술** = 산개 · 쉐어 · 불 · 얼음 게이지 순서', '**개념 지배** = α + β = 비행 생물 · α + γ = 수생 생물 · β + γ = 번개 짐승'],
      wipe: '구상을 잊어 겹쳐 맞음 · 고르곤을 못 석화 · 단불 칸에 남음 · 전반 체력을 절반 밑으로 못 내림 · 같은 개념끼리 닿음 · 불사조를 못 만듦 · 격노',
      text: '전반: 창세의 불꽃 → 구상 + 단불 + 창조물의 불춤 → 불뱀 진격 둘 → 신체 변이(고르곤 1 · 켄타우로스 1 · 순서는 때마다 다름) → 환영 창조 + 다중 화염 조작 → 단불(한 칸) → 4중 화염 폭풍 + 불뱀 승천 셋 → 신체 변이(고르곤 2 · 켄타우로스 2) → 창세의 불꽃 격노. 후반: 영원한 불꽃 · 폭군의 다크 홀리 → 술식 기술 1 → 개념 지배 1 → 만상의 잿더미 → 술식 기술 2(마법 역행) → 개념 지배 2 → 자기 개념 붕괴 → 영원한 고통 · 지배자의 일격 둘 → 격노.',
      flow: [['전반 1', '구상 + 단불', '고르곤 1 · 켄타우로스 1', HPC], ['전반 2', '환영 창조 · 4중 화염 폭풍', '고르곤 2 · 켄타우로스 2', GOC], ['후반 1', '술식 기술 · 개념 지배 1', '만상의 잿더미', '#8a5ad8'], ['후반 2', '마법 역행 · 개념 지배 2', '지배자의 일격 → 격노', '#c84a78']] },
    PH: LINK([
      { id: 'pd8s0', name: '전반 · 구상 · 단불', color: '#7d8aa0',
        wake: '한 변 40m 네모 바닥(4 × 4칸) · 가장자리는 불길. 「구상」이 붙은 기술은 바로 터지지 않고 나중에 발동하므로 무엇이었는지 기억함.',
        cards: [
          { h: '준비 · 추천 징 · 창세의 불꽃 · 구상 = 옥타플레어(산개) / 테트라플레어(둘씩)', en: 'Waymarks · Genesis of Flame · Conceptual Octaflare · Conceptual Tetraflare', cast: '창세의 불꽃',
            d: [...D0(), ...OCT(G10, 4), ...DUO(...PS, 5)],
            cap: '추천 징(예시): A~D = 동서남북 · 1~4 = 대각(모두 칸 모서리) · 산개 자리: 북서 D3 · 북 T1 · 북동 D4 · 서 H1 · 동 T2 · 남서 D1 · 남 H2 · 남동 D2 · 짝: 북서 T1 · D3 / 북동 T2 · D4 / 남서 H1 · D1 / 남동 H2 · D2 · 옥타플레어 = 모두에게 원(반지름 6m) · 테트라플레어 = 네 명에게 원(반지름 3m · 둘이 나눠 맞음)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 동서남북 · 1~4 = 대각(예시) · 가장자리 불길에 닿으면 화상: 보스 둘레로.',
              '[창세의 불꽃] 피할 수 없는 전체 피해: 광역 치유 · 공대 경감.',
              '[구상] 옥타플레어 구상 또는 테트라플레어 구상을 시전: 지금은 터지지 않으니 어느 쪽인지 파티에 알림.',
              '[옥타플레어] 발동하면 여덟 명 모두에게 원(반지름 6m): 여덟 방향으로 산개해 한 번씩만 맞음.',
              '[테트라플레어] 발동하면 네 명에게 원(반지름 3m): 정해 둔 짝과 둘씩 나눠 맞음.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HP), face: 'T1' },
              { s: '전체', cast: '창세의 불꽃', by: HP, face: 'T1', tint: FLASH, mk: [] },
              { s: '기억', cast: '옥타플레어 구상', by: HP, mv: G10, face: 'T1', mk: [] },
              { s: '산개', cast: '옥타플레어', by: HP, face: 'T1', mk: [] },
              { s: '둘씩', cast: '테트라플레어', by: HP, mv: PAIR(...PS), face: 'T1', mk: [] }
            ],
            roles: [['북 · 북서 짝', ''], ['동 · 북동 짝', ''], ['서 · 남서 짝', '광역 치유'], ['남 · 남동 짝', '광역 치유'], ['남서 · 남서 짝', ''], ['남동 · 남동 짝', ''], ['북서 · 북서 짝', ''], ['북동 · 북동 짝', '']],
            sw: { 2: '「구상」이 없는 옥타플레어 · 테트라플레어는 바로 터짐.' },
            kp: ['구상 = 기억', '산개 8 · 짝 4'] },

          { h: '단불 창조 1 → 안전한 칸 → 창조물의 불춤 + 구상 발동', en: 'Volcanic Torches 1 · Sunforge · Emergent Flare', cast: '단불 창조',
            d: [...D0(), ...V2.flatMap(v => [FL([v, -100], [v, 100], 2, 3), FL([-100, v], [100, v], 2, 3)]), FA([-50, 40], [-50, 85], 2, 2), FA([50, -40], [50, -85], 2, 2), FA([-40, -50], [-85, -50], 2, 2), FA([40, 50], [85, 50], 2, 2),
              ...TL(GRID.filter(([x, y]) => !(Math.abs(x) < 50 && Math.abs(y) > 50)), 3, 'warn'), ...TL(GRID.filter(([x, y]) => !(Math.abs(x) < 50 && Math.abs(y) > 50)), 4), PET(PX, 4, 5), ...PIN(4, 'warn'), ...PIN(5), ...OCT(OPIN, 5), PET(SK, 6, 7), ...FANG(6, 'warn'), ...FANG(7), ...DUO(...PS, 7)],
            cap: '파란 불 넷이 바닥 선을 따라 달리다 가장자리에서 꺾임 → 둘러싸인 칸이 터짐. 네 구역(2 × 2칸)마다 한 칸씩만 안전하고 네 구석 칸은 언제나 터짐(그림은 북 · 남 안쪽 칸이 안전한 예시) → 바로 창조물의 불춤 자리로 가서, 처음에 기억한 구상대로 산개 또는 둘씩',
            steps: [
              '[구상] 옥타플레어 구상(예시): 어느 쪽인지 기억한 채 자기 짝의 방향으로.',
              '[단불 창조] 파란 불 넷이 선을 따라 달림: 가장자리에서 어디로 꺾는지 봄.',
              '[기술 전조] 불에 둘러싸이지 않은 칸은 구역마다 하나: 짝끼리 자기 구역의 안전한 칸으로(예시는 북 · 남 안쪽).',
              '[단불] 둘러싸인 칸이 터지고 염령조가 나타남: 안전한 칸이라 무사 · 다음은 가운데 길.',
              '[옥타플레어 발동] 양옆이 터지며 모두에게 원(반지름 6m): 가운데 길에서 두 줄 네 단으로 산개.',
              '[창조물의 불춤] 염령사가 나온 경우: 가운데가 위험하니 양옆으로.',
              '[테트라플레어 발동] 구상이 테트라플레어였다면: 양옆에서 짝끼리 둘씩 나눠 맞음.'
            ],
            seq: [
              { s: '구상', cast: '옥타플레어 구상', by: HP, mv: PAIR([26, 28], [36, 40]), face: 180, mk: [] },
              { s: '파란 불', cast: '단불 창조', by: HP, face: 180, mk: [] },
              { s: '안전한 칸', mv: PAIR(...PB), face: 180, mk: [] },
              { s: '폭발', cast: '창조물의 불춤', by: HP, face: 180, mk: [] },
              { s: '산개', cast: '옥타플레어 발동', by: HP, mv: OPIN, face: 180, mk: [] },
              { s: '뱀', cast: '창조물의 불춤', by: HP, mv: PAIR(...PS), face: 180, mk: [] },
              { s: '둘씩', cast: '테트라플레어 발동', by: HP, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '바닥 흰 선으로 네 구역을 나눠 보고, 자기 구역의 세 칸(구석 빼고)만 살핌.', 4: '줄 사이를 넉넉히: 앞은 근거리, 바깥은 원거리.' },
            kp: ['구석 칸은 항상 위험', '불춤 → 구상 발동'] },

          { h: '불뱀 진격 두 번 = 도발 교대', en: 'Flameviper ×2', cast: '불뱀 진격',
            d: [...D0(), LINEB(C0, 0, 2, 25, 'bad', 2, { ok: ['T1'] }), LINEB(C0, 60, 4, 25, 'bad', 4, { ok: ['T2'] })],
            cap: '적개심 1위 쪽으로 직선(폭 5m) 강한 공격 + 출혈 + 받는 마법 피해 증가 → 바로 한 번 더 → 첫 공격이 나가면 다른 탱커가 도발해 두 번째를 받고, 끝나면 다시 도발해 돌려놓음',
            steps: [
              '[기술 전조] 불뱀 진격 시전 · T1에게 표식: T1은 북쪽, T2는 동쪽으로 떨어지고 나머지는 남쪽으로.',
              '[불뱀 진격] T1 쪽으로 직선 강한 공격 + 출혈: 곧바로 T2가 도발.',
              '[도발] 보스가 T2를 봄: 나머지는 T2 쪽 직선에서도 비켜 있음.',
              '[불뱀 진격] T2 쪽으로 두 번째 직선: T2도 경감 · 끝나면 T1이 다시 도발.'
            ],
            seq: [
              { s: '표식', cast: '불뱀 진격', by: HP, mv: S(TB, { T2: P(60, 48) }), face: 'T1', aggro: 'T1', mk: ['T1'], mkc: TBC },
              { s: '첫째', cast: '불뱀 진격', by: HP, face: 'T1', aggro: 'T1', mk: ['T1'], mkc: TBC },
              { s: '도발', face: 'T2', aggro: 'T2', mk: ['T2'], mkc: TBC },
              { s: '둘째', cast: '불뱀 진격', by: HP, face: 'T2', aggro: 'T2', mk: ['T2'], mkc: TBC }
            ],
            roles: [['첫째 받기 → 도발', '출혈 대비'], ['도발 → 둘째 받기', '출혈 대비'], ['탱커 회복', ''], ['탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '두 직선 사이가 짧으니 도발은 첫 공격 직전부터 준비.' },
            kp: ['첫 공격 → 바로 도발', '출혈 회복 이어서'] }
        ] },

      { id: 'pd8s1', name: '전반 · 신체 변이 1', color: '#4a7a48',
        wake: '고르곤 모습과 켄타우로스 모습이 한 번씩 나옴. 어느 쪽이 먼저인지는 때마다 다르고, 첫 모습이 고르곤이면 다음은 켄타우로스.',
        cards: [
          { h: '고르곤 1: 뱀꼬리 공격 → 고르곤의 저주(번호 · 눈 · 뱀독) → 그림자 속으로 두 번', en: 'Reforged Reflection · Snaking Kick · Gorgomanteia · Into the Shadows', cast: '고르곤의 저주',
            d: [...D0('뱀'), ZC(C0, 50, 1, 'warn'), ZC(C0, 50, 2), ...EYE(['N', 'W'], 2, 3), ...MANY(GO, [GP.N, GP.W], 10, GOC, 3, 3, { out: 'swap' }), CQ([0, -28], 0, 45, 125, 4, 'bad', 4, { c: '#9a9a98', ok: ['D1'] }), CQ([-28, 0], 270, 45, 125, 4, 'bad', 4, { c: '#9a9a98', ok: ['D2'] }), ...MANY(GO, [GP.N, GP.W], 10, GOC, 4, 5, { md: '돌' }, 2),
              ...EYE(['E', 'S'], 4, 5), ON('D3', [12, -58], 25, 5, 'bad', 5, { c: GRN }), ON('D4', [-58, 12], 25, 5, 'bad', 5, { c: GRN }), ...MANY(GO, [GP.E, GP.S], 10, GOC, 5, 5, { out: 'swap' }, 4), CQ([28, 0], 90, 45, 125, 6, 'bad', 6, { c: '#9a9a98', ok: ['T1'] }), CQ([0, 28], 180, 45, 125, 6, 'bad', 6, { c: '#9a9a98', ok: ['T2'] }), ...MANY(GO, [GP.E, GP.S], 10, GOC, 6, 7, { md: '돌' }, 6), ON('H1', [58, -12], 25, 7, 'bad', 7, { c: GRN }), ON('H2', [12, 58], 25, 7, 'bad', 7, { c: GRN })],
            cap: '변신 직후 발밑 큰 원(반지름 10m · 맞으면 쓰러짐) → 모두에게 번호 1 또는 2와 디버프: 눈 = 시간이 다 되면 앞으로 부채꼴(45° · 석화) / 뱀독 = 발밑 원(반지름 5m) · 고르곤마다 눈으로 석화 → 뱀독으로 처치 · 1번 넷이 첫 두 마리, 2번 넷이 다음 두 마리 · 맡는 순서 = 북에서 시계 방향으로 T1 · D1 > T2 · D2 > H1 · D3 > H2 · D4 · 그림은 딜러 1번 예시(노랑 = 눈 · 초록 = 뱀독)',
            steps: [
              '[신체 변이] 뱀 모습으로 바뀌면 곧바로 발밑 큰 원(뱀꼬리 공격 · 반지름 10m): 밖으로 물러남.',
              '[고르곤의 저주] 뱀꼬리 공격 뒤 번호와 디버프: 1번 = 딜러(예시), 눈 표시 둘이 북쪽 · 서쪽에서 멈춤.',
              '[석화] 고르곤 둘이 솟으며 시선: 가운데에서 두 곳을 모두 등짐.',
              '[고르곤의 눈] 1번 눈(D1 · D2)이 고르곤을 바라봄: 부채꼴이 닿아 고르곤이 석화됨 · 다음 눈 표시는 동쪽 · 남쪽.',
              '[고르곤의 뱀독] 1번 뱀독(D3 · D4) 차례: 돌이 된 고르곤에 붙어 원으로 처치 · 같은 순간 다음 시선이라 모두 북서쪽을 봄.',
              '[고르곤의 눈] 2번 눈(T1 · T2) 차례: 동쪽 · 남쪽 고르곤을 바라봐 석화시킴.',
              '[고르곤의 뱀독] 2번 뱀독(H1 · H2)이 붙어 처치: 나머지는 가운데.',
              '[폭염 파동] 피할 수 없는 전체 피해: 보스가 원래 모습으로 돌아옴.'
            ],
            seq: [
              { s: '물러남', cast: '신체 변이', by: HP, mv: CLK(62), face: 180, mk: [] },
              { s: '번호', cast: '고르곤의 저주', by: HP, mv: S(CLK(62)), face: 180, mk: R8, mkc: { D1: YEL, D2: YEL, D3: GRN, D4: GRN, T1: YEL, T2: YEL, H1: GRN, H2: GRN }, mvAfter: true },
              { s: '시선 1', cast: '석화', by: GO, mv: CLK(28), face: 180, pface: { '*': 135 }, tint: { c: '#d03050', a: 0.12 }, mk: ['D1', 'D2', 'D3', 'D4'], mkc: { D1: YEL, D2: YEL, D3: GRN, D4: GRN } },
              { s: '눈 1', cast: '고르곤의 눈', by: HP, mv: { D1: [0, -28], D2: [-28, 0], T1: [20, -2], T2: [30, 12], H1: [2, 20], H2: [12, 30], D3: [18, 18], D4: [-14, 22] }, face: 180, pface: { D1: 0, D2: 270, '*': 135 }, mk: ['D1', 'D2'], mkc: YEL },
              { s: '뱀독 1', cast: '고르곤의 뱀독', by: HP, mv: { D3: [12, -58], D4: [-58, 12], D1: [-14, -22], D2: [-28, -10] }, face: 180, pface: { '*': 315 }, tint: { c: '#d03050', a: 0.12 }, mk: ['D3', 'D4'], mkc: GRN },
              { s: '눈 2', cast: '고르곤의 눈', by: HP, mv: { T1: [28, 0], T2: [0, 28], H1: [-22, -4], H2: [-22, 14], D3: [6, -24], D4: [-34, 2], D1: [-10, -22], D2: [-24, -22] }, face: 180, pface: { T1: 90, T2: 180, '*': 315 }, mk: ['T1', 'T2'], mkc: YEL },
              { s: '뱀독 2', cast: '고르곤의 뱀독', by: HP, mv: { H1: [58, -12], H2: [12, 58], T1: [20, -20], T2: [-20, 20] }, face: 180, pface: { '*': null }, mk: ['H1', 'H2'], mkc: GRN },
              { s: '전체', cast: '폭염 파동', by: HP, mv: CLK(30), face: 180, tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '번호 1 · 2 = 첫 고르곤 / 다음 고르곤. 눈과 뱀독이 한 마리에 하나씩 짝이 됨.', 4: '맡은 일이 끝나도 두 번째 시선이 바로 오니 방심하지 않음.' },
            kp: ['눈 → 뱀독', '솟는 순간은 등지기'] },

          { h: '켄타우로스 1: 발도장(넉백) → 난폭한 앞발질 4번 = 융기 순서 기억', en: 'Reforged Reflection · Footshock · Rearing Rampage · Uplift', cast: '난폭한 앞발질',
            d: [...D0('켄타우로스'), ZC(C0, 22, 1, 'warn', 1, { c: '#e070a0' }), ...[['D3', 'T2'], ['H1', 'D1'], ['T1', 'D2'], ['D4', 'H2']].flatMap((L, i) => L.map(r => ON(r, G10[r], 30, i + 3, 'bad', i + 3, { c: ORA })))],
            cap: '변신 직후 가운데에서 넉백(20m) → 넉백 방지 기술로 버팀(없으면 보스 발밑에서 구석 쪽으로 밀림) · 난폭한 앞발질 = 전체 피해 4번, 그때마다 두 명에게 원(융기 · 반지름 6m)과 받는 피해 증가 → 여덟 방향에 서서 몇 번째에 맞았는지 기억 · 맞는 사람은 때마다 다름(예시)',
            steps: [
              '[신체 변이] 켄타우로스 모습으로 바뀌며 넉백 예고: 보스 가까이 모여 넉백 방지 준비.',
              '[발도장] 가운데에서 20m 넉백: 넉백 방지로 버틴 뒤 여덟 방향으로 산개.',
              '[난폭한 앞발질] 첫 번째 전체 피해 + 융기 둘(예시 D3 · T2): 맞은 사람은 「1번」을 기억.',
              '[난폭한 앞발질] 두 번째 전체 피해 + 융기 둘(예시 H1 · D1): 「2번」.',
              '[난폭한 앞발질] 세 번째 전체 피해 + 융기 둘(예시 T1 · D2): 「3번」.',
              '[난폭한 앞발질] 네 번째 전체 피해 + 융기 둘(예시 D4 · H2): 「4번」 · 바로 다음 자리로.'
            ],
            seq: [
              { s: '넉백 준비', cast: '신체 변이', by: HP, mv: CLK(17), face: 180, mk: [] },
              { s: '버팀', cast: '발도장', by: HP, kb: { from: [0, 0], d: 100, resist: R8, arrow: true }, mv: G10, mvAfter: true, face: 180, mk: [] },
              { s: '1번', cast: '난폭한 앞발질', by: HP, mv: G10, face: 180, tint: FLASH, mk: { D3: 1, T2: 1 }, mkc: ORA },
              { s: '2번', cast: '난폭한 앞발질', by: HP, face: 180, tint: FLASH, mk: { H1: 2, D1: 2 }, mkc: ORA },
              { s: '3번', cast: '난폭한 앞발질', by: HP, face: 180, tint: FLASH, mk: { T1: 3, D2: 3 }, mkc: ORA },
              { s: '4번', cast: '난폭한 앞발질', by: HP, face: 180, tint: FLASH, mk: { D4: 4, H2: 4 }, mkc: ORA }
            ],
            roles: RL(),
            sw: { 1: '발도장은 넉백 방지가 들음.', 2: '물리 공격이라 물리 경감(견제 등)이 잘 들음.' },
            kp: ['넉백 방지', '몇 번째였는지 기억'] },

          { h: '치명적인 내려찍기 4번 = 먼 두 명이 나눠 맞기 (1 · 3번 북서 / 2 · 4번 가운데)', en: 'Fourfold Stomp · Stomp Dead', cast: '치명적인 내려찍기',
            d: [...D0('켄타우로스'), ...[[-50, -44], [0, 14], [-50, -44], [0, 14]].map((p, i) => ZC(p, 30, i + 2, 'buf', i + 2, { c: YEL }))],
            cap: '보스가 가장 먼 사람에게 뛰어들어 둘이 나눠 맞는 원(반지름 6m) 4번 → 융기를 맞은 순서대로 둘씩: 1번 · 3번 = 북서(표시 1) / 2번 · 4번 = 가운데 / 나머지는 북쪽(표시 A)에서 기다림 → 기다리는 넷이 보스에서 더 가까워서 노려지지 않음',
            steps: [
              '[자리 잡기] 융기를 맞은 순서대로: 1번(D3 · T2)은 북서, 2번(H1 · D1)은 가운데, 3번 · 4번은 북쪽에서 기다림.',
              '[내려찍기 1] 북서의 1번 둘에게 뛰어듦: 둘이 나눠 맞음.',
              '[내려찍기 2] 가운데의 2번 둘에게 뛰어듦: 그사이 1번은 북쪽으로, 3번은 북서로.',
              '[내려찍기 3] 북서의 3번 둘에게 뛰어듦: 2번은 북쪽으로, 4번은 가운데로.',
              '[내려찍기 4] 가운데의 4번 둘에게 뛰어듦: 끝나면 원래 모습으로 돌아옴.'
            ],
            seq: [
              { s: '자리', cast: '치명적인 내려찍기', by: HP, mv: { D3: [-58, -40], T2: [-42, -40], H1: [-9, 22], D1: [9, 22], T1: [-7, -52], D2: [7, -52], D4: [7, -38], H2: [-7, -38] }, face: 0, mk: ['D3', 'T2'], mkc: ORA },
              { s: '1번', cast: '치명적인 내려찍기', by: HP, bm: { [HP]: { to: [-50, -66], leap: 1 } }, face: 180, mk: ['D3', 'T2'], mkc: ORA },
              { s: '2번', cast: '치명적인 내려찍기', by: HP, bm: { [HP]: { to: [0, -10], leap: 1 } }, mv: { D3: [-7, -58], T2: [7, -58], T1: [-58, -40], D2: [-42, -40] }, face: 180, mk: ['H1', 'D1'], mkc: ORA },
              { s: '3번', cast: '치명적인 내려찍기', by: HP, bm: { [HP]: { to: [-50, -66], leap: 1 } }, mv: { H1: [-7, -44], D1: [7, -44], H2: [-9, 22], D4: [9, 22] }, face: 180, mk: ['T1', 'D2'], mkc: ORA },
              { s: '4번', cast: '치명적인 내려찍기', by: HP, bm: { [HP]: { to: [0, -10], leap: 1 } }, mv: { T1: [-20, -46], D2: [20, -46] }, face: 180, mk: ['H2', 'D4'], mkc: ORA }
            ],
            roles: RL(),
            sw: { 1: '자기 번호를 잊었으면 융기 디버프가 막 사라진 사람이 지금 차례.' },
            kp: ['1 · 3 = 북서', '2 · 4 = 가운데', '대기 = 북쪽'] }
        ] },

      { id: 'pd8s2', name: '전반 · 환영 창조 · 4중 화염 폭풍', color: '#e0803a',
        wake: '신체 변이가 끝나면 모두 가운데로. 환영 넷 → 단불(한 칸만 안전) → 4중 화염 폭풍이 이어짐.',
        cards: [
          { h: '환영 창조 1: 뱀 + 새 → 다중 화염 조작(원 넷 → 가까운 넷에게 직선)', en: 'Illusory Creation · Manifold Flames · Nest of Flamevipers', cast: '다중 화염 조작',
            d: [...D0(), ...CLN(1, 4), PET(SK, 2, 3, [24, -84]), PET(PX, 2, 3, [84, 74]), ...FANG(2, 'warn'), ...PIN(2, 'warn', 2, 1), ...FANG(3), ...PIN(3, 'bad', 3, 1), ...['T1', 'H1', 'T2', 'H2'].map(r => ON(r, ILB[r], 30, 3, 'bad', 3, { c: ORA })), ...[315, 45, 135, 225].map(a => LINEB(C0, a, 4, 25, 'bad', 4, { ok: DPS }))],
            cap: '환영 넷이 동서남북 바깥에 나타남 → 그중 둘이 먼저 뱀(가운데 직선)과 새(양옆 직선) → 겹치지 않는 두 칸짜리 자리만 안전: 북 환영이 뱀이면 서 · 동, 가로 환영이 뱀이면 북 · 남 · 같은 때 탱커 · 힐러 넷 또는 딜러 넷에게 원(반지름 6m) → 이어서 보스에게 가까운 넷에게 직선 → 원을 안 맞은 쪽이 가까이 붙어 받음',
            steps: [
              '[환영 창조] 동서남북 바깥에 헤파이스토스의 환영 넷: 보스 둘레에서 어느 환영이 빛나는지 봄.',
              '[기술 전조] 북 환영 = 뱀, 동 환영 = 새(예시): 서쪽 조와 동쪽 조로 갈라져 두 칸짜리 안전한 자리에서 산개.',
              '[헤미테오스 플레어] 직선이 모두 터지며 탱커 · 힐러 넷에게 원(예시): 서로 벌어져 한 번씩만 맞음.',
              '[불뱀 살포] 원을 안 맞은 딜러 넷이 보스에 붙어 X자로 섬: 가까운 넷에게 직선 · 나머지는 뒤로 물러남.'
            ],
            seq: [
              { s: '환영 넷', cast: '환영 창조', by: HP, mv: CLK(30), face: 180, mk: [] },
              { s: '서 · 동', cast: '다중 화염 조작', by: HP, mv: ILB, face: 180, mk: [] },
              { s: '원 넷', cast: '헤미테오스 플레어', by: HP, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '직선 넷', cast: '불뱀 살포', by: HP, mv: { D3: [-19, -19], D4: [19, -19], D1: [-19, 19], D2: [19, 19], T1: [-72, -8], H1: [-86, 6], T2: [72, -8], H2: [86, 6] }, face: 180, mk: DPS, mkc: ORA }
            ],
            roles: RL(),
            sw: { 2: '원을 맞은 사람은 받는 마법 피해가 늘어 직선까지 맞으면 쓰러짐.' },
            kp: ['겹치지 않는 자리', '원 안 맞은 넷이 가까이'] },

          { h: '환영 창조 2: 남은 둘 = 뱀 + 뱀(네 구석) / 새 + 새(가운데) + 불뱀 살포 · 테트라플레어', en: 'Sunforge ×2 · Nest of Flamevipers · Tetraflare', cast: '창조물의 불춤',
            d: [...D0(), ...MANY(IL, [EDGE4[2], EDGE4[3]], 8, ILC, 1, 4), PET(SK, 1, 2, [24, 84]), PET(SK, 1, 2, [-84, 24]), ...FANG(1, 'warn'), ...FANG(1, 'warn', 1, 1), ...FANG(2), ...FANG(2, 'bad', 2, 1), ...R8.map(r => LINEB(C0, hd(C0, SPR[r]), 2, 25, 'bad', 2, { ok: R8, c: ORA })), PET(PX, 3, 4, [24, 84]), PET(PX, 3, 4, [-84, 24]), ...PIN(3, 'warn'), ...PIN(3, 'warn', 3, 1), ...PIN(4), ...PIN(4, 'bad', 4, 1), ...DUO(...PC, 4)],
            cap: '남은 환영 둘은 같은 생물 → 뱀 + 뱀 = 가로세로 가운데가 터지니 네 구석 / 새 + 새 = 가장자리가 모두 터지니 가운데 14m 네모 · 보스 시전도 함께 봄: 불뱀 살포 = 여덟 명 모두에게 직선 → 각도를 벌림 / 테트라플레어 = 짝끼리 둘씩 · 네 가지 조합이 모두 나올 수 있음',
            steps: [
              '[기술 전조] 남은 환영 둘이 모두 뱀(예시) · 보스는 불뱀 살포: 짝끼리 네 구석으로 가며 각도를 벌림.',
              '[불뱀 살포] 가운데 십자가 터지고 여덟 명에게 직선: 앞뒤로 어긋나게 서서 서로 겹치지 않음.',
              '[기술 전조] 남은 환영 둘이 모두 새인 경우 · 보스는 테트라플레어(예시): 가운데 네모 안으로.',
              '[테트라플레어] 가장자리가 모두 터짐: 가운데 네모의 네 귀퉁이에서 둘씩 나눠 맞음.'
            ],
            seq: [
              { s: '뱀 + 뱀', cast: '불뱀 살포', by: HP, mv: SPR, face: 180, mk: [] },
              { s: '직선 여덟', cast: '불뱀 살포', by: HP, face: 180, mk: [] },
              { s: '새 + 새', cast: '테트라플레어', by: HP, mv: PAIR(...PC), face: 180, mk: [] },
              { s: '둘씩', cast: '테트라플레어', by: HP, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '새 + 새에 불뱀 살포가 오면 가운데에서 여덟 방향으로 산개.' },
            kp: ['뱀 둘 = 구석', '새 둘 = 가운데'] },

          { h: '단불 창조 2 = 네 구석 가운데 한 칸만 안전', en: 'Volcanic Torches 2', cast: '단불 창조',
            d: [...D0(), ...[-50, 0, 50].flatMap(v => [FL([v, -100], [v, 100], 1, 2), FL([-100, v], [100, v], 1, 2)]), FA([-50, 40], [-50, 85], 1, 1), FA([0, 40], [0, 85], 1, 1), FA([50, 40], [50, 85], 1, 1), FA([-55, 97], [-92, 97], 2, 2), FA([-97, 45], [-97, 5], 2, 2), ...TL(GRID.filter(([x, y]) => !(x > 50 && y > 50)), 2, 'warn'), ...TL(GRID.filter(([x, y]) => !(x > 50 && y > 50)), 3)],
            cap: '파란 불 여섯이 바닥 전체를 덮음 → 네 구석 칸 가운데 하나만 안전 → 남서 구석 칸 옆 불이 꺾는 방향으로 판단: 아래 변에서 서쪽 · 왼쪽 변에서 북쪽 = 남동 / 동쪽 · 남쪽 = 북서 / 동쪽 · 북쪽 = 남서 / 서쪽 · 남쪽 = 북동(위키 그림 기준) · 끝나면 창세의 불꽃',
            steps: [
              '[단불 창조] 파란 불 여섯이 세로 · 가로로 달림: 가운데에서 남서쪽 구석의 불을 봄.',
              '[기술 전조] 아래 변의 불이 서쪽, 왼쪽 변의 불이 북쪽으로 꺾임(예시): 안전한 남동 구석 칸으로 모두 모임.',
              '[단불] 남동 구석 한 칸만 빼고 모두 터짐: 칸 안이라 무사.',
              '[창세의 불꽃] 피할 수 없는 전체 피해: 가운데로 돌아오며 광역 치유.'
            ],
            seq: [
              { s: '파란 불', cast: '단불 창조', by: HP, mv: CLK(30), face: 180, mk: [] },
              { s: '한 칸', mv: TILE8([75, 75]), face: 180, mk: [] },
              { s: '폭발', cast: '단불', by: HP, face: 180, mk: [] },
              { s: '전체', cast: '창세의 불꽃', by: HP, mv: HOME, mvAfter: true, face: 180, tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '네 갈래를 외우기 어렵다면 한 사람이 보고 파티 표시로 알림.' },
            kp: ['남서 구석의 불 방향', '구석 한 칸'] },

          { h: '4중 화염 폭풍 1: 불구덩이 → 불뱀 승천 → 옥타플레어 / 테트라플레어와 함께', en: 'Fourfold Fires · Cthonic Vent 1 · 2 · Octaflare · Tetraflare', cast: '4중 화염 폭풍',
            d: [...D0(), ...Object.keys(PL).map(q => ZC(PL[q], 24, 1, 'warn', 1, { falloff: 1 })), ...Object.keys(PL).map(q => ZC(PL[q], 60, 2, 'bad', 2, { falloff: 1, clip: 1 })), ...POOL(['SW', 'SE'], 3, 7), ...POOL(['NW', 'NE'], 3, 7, '#ff4a20'), ...TIE(['NW', 'NE'], 3, 4), ...VENT(['NW', 'NE'], 4), ...MANY(SK, [PL.NE, PL.SE], 9, SKC, 5, 7), ...VENT(['NE', 'SE'], 6), ...OCT(WOC, 6), ...VENT(['NE', 'SE'], 7), ...[[-83, -32], [-50, -42], [-83, 34], [-50, 42]].map(p => ZC(p, 15, 7, 'buf', 7, { c: YEL }))],
            cap: '먼저 옥타플레어 구상 또는 테트라플레어 구상(맨 끝에 발동 · 기억) → 네 구석 거리 감소 폭발 → 줄이 이어진 불구덩이 둘에서 큰 원(반지름 23m) → 불뱀이 옮겨 간 두 곳에서 두 번째 큰 원 + 보스가 옥타플레어 또는 테트라플레어를 바로 터뜨림 → 안전한 절반 안에서 산개 / 둘씩 · 그림은 서쪽이 안전한 예시(동쪽이면 좌우를 바꿈)',
            steps: [
              '[4중 화염 폭풍] 네 구석에 표시: 가장 먼 가운데로 모임.',
              '[화염 폭풍] 네 구석이 터짐(멀수록 약함): 가운데에서 전체 피해를 회복.',
              '[기술 전조] 북서 · 북동 불구덩이에 줄이 이어짐(예시): 남쪽으로.',
              '[불뱀 승천] 북쪽 두 곳에서 큰 원(반지름 23m): 남쪽이라 무사 · 불뱀이 어디로 가는지 봄.',
              '[기술 전조] 불뱀 둘이 북동 · 남동으로 옮김(예시): 서쪽 절반의 산개 자리로.',
              '[옥타플레어] 동쪽 두 곳의 큰 원 + 모두에게 원(반지름 6m): 서쪽 절반에서 산개.',
              '[테트라플레어] 보스 시전이 테트라플레어였다면: 서쪽 절반에서 둘씩 나눠 맞음.'
            ],
            seq: [
              { s: '네 구석', cast: '4중 화염 폭풍', by: HP, mv: CEN, face: 180, mk: [] },
              { s: '폭발', cast: '화염 폭풍', by: HP, face: 180, tint: FLASH, mk: [] },
              { s: '첫 줄', cast: '불뱀 승천', by: HP, mv: SOUTH, face: 180, mk: [] },
              { s: '첫째', cast: '불뱀 승천', by: HP, face: 180, mk: [] },
              { s: '서쪽', cast: '옥타플레어', by: HP, mv: WOC, face: 270, mk: [] },
              { s: '둘째', cast: '옥타플레어', by: HP, face: 270, mk: [] },
              { s: '둘씩', cast: '테트라플레어', by: HP, mv: { D3: [-90, -36], H1: [-76, -28], D1: [-56, -46], T1: [-44, -38], H2: [-90, 38], D4: [-76, 30], T2: [-44, 38], D2: [-56, 46] }, face: 270, mk: [] }
            ],
            roles: RL(),
            sw: { 4: '가로로 나란하면 북 · 남, 세로로 나란하면 동 · 서가 안전. 순서대로 앞(T1 · T2)부터 채움.' },
            kp: ['맨 처음 구상 기억', '두 번째 큰 원 = 산개 / 둘씩'] },

          { h: '4중 화염 폭풍 2: 대각 두 구석 → 불뱀 승천 3 → 창조물의 불춤 + 구상 발동', en: 'Cthonic Vent 3 · Sunforge · Emergent Flare', cast: '불뱀 승천',
            d: [...D0(), ...POOL(['NW', 'NE', 'SW', 'SE'], 1, 2), ...MANY(SK, [PL.NW, PL.SE], 9, SKC, 1, 2, { nl: 1 }), ...VENT(['NW', 'SE'], 1, 'warn'), ...VENT(['NW', 'SE'], 2), PET(SK, 3, 4), ...FANG(3, 'warn'), ...FANG(4), ...DUO(...PS, 4), PET(PX, 5, 6), ...PIN(5, 'warn'), ...PIN(6), ...OCT(OPIN, 6)],
            cap: '세 번째 큰 원은 대각 두 곳(예시) → 남은 두 구석으로 4 : 4(북동 = T2 · D2 · H2 · D4 / 남서 = T1 · D1 · H1 · D3) · 두 번째가 대각이었다면 이 자리에서 산개 · 둘씩을 함께 처리 → 곧바로 창조물의 불춤 + 맨 처음 기억한 구상 발동',
            steps: [
              '[기술 전조] 불뱀 둘이 북서 · 남동으로 옮김(예시): 남은 북동 · 남서 구석으로 넷씩 갈라짐.',
              '[불뱀 승천] 대각 두 곳에서 큰 원(반지름 23m): 구석 깊숙이 있어 무사.',
              '[창조물의 불춤] 염령사가 나타남(예시): 가운데를 비우고 양옆의 짝 자리로 달림.',
              '[테트라플레어 발동] 가운데가 터지며 기억해 둔 구상 발동(예시 테트라플레어): 둘씩 나눠 맞음.',
              '[창조물의 불춤] 염령조가 나온 경우: 가운데 길로 들어가 두 줄 네 단으로.',
              '[옥타플레어 발동] 구상이 옥타플레어였다면: 가운데 길에서 산개해 한 번씩만 맞음.'
            ],
            seq: [
              { s: '대각', cast: '불뱀 승천', by: HP, mv: DIAG, face: 180, mk: [] },
              { s: '셋째', cast: '불뱀 승천', by: HP, face: 180, mk: [] },
              { s: '뱀', cast: '창조물의 불춤', by: HP, mv: PAIR(...PS), face: 180, mk: [] },
              { s: '둘씩', cast: '테트라플레어 발동', by: HP, face: 180, mk: [] },
              { s: '새', cast: '창조물의 불춤', by: HP, mv: OPIN, face: 180, mk: [] },
              { s: '산개', cast: '옥타플레어 발동', by: HP, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '구석에서 기본 자리까지 멀어 전력 질주를 남겨 둠.' },
            kp: ['대각이면 넷씩 구석', '불춤 + 처음 구상'] }
        ] },

      { id: 'pd8s3', name: '전반 · 신체 변이 2 · 격노', color: '#b0402c',
        wake: '고르곤 넷과 맹렬한 발걸음 네 번. 역시 순서는 때마다 다름. 끝나면 창세의 불꽃 격노가 오므로 체력을 49% 아래로 낮춰 두어야 함.',
        cards: [
          { h: '고르곤 2 (앞): 고르곤 넷 = 빠른 눈 · 빠른 뱀독 → 느린 눈 · 느린 뱀독으로 자리 바꾸기', en: 'Into the Shadows 2 · Gorgon Gaze · Gorgospit', cast: '고르곤의 저주',
            d: [...D0('뱀'), ...G4.map(p => ZC(p, 9, 1, 'warn', 1, { c: '#d03050' })), ...MANY(GO, G4, 10, GOC, 2, 3, { out: 'swap' }), ...MANY(IL, [[-75, -112], [112, -75], [75, 112], [-112, 75]], 8, ILC, 2, 3), ...RING4(2, 'warn'), ...RING4(3), ...[0, 90, 180, 270].map(a => CQ(P(a, 40), a, 45, 125, 3, 'bad', 3, { c: '#9a9a98', ok: SUP })), ...DPS.map(r => ON(r, XI[r], 25, 3, 'bad', 3, { c: GRN })), ...MANY(GO, G4, 10, GOC, 4, 4, { md: '돌' }, 4), ...[0, 90, 180, 270].map(a => CQ(P(a, 40), a, 45, 125, 4, 'bad', 4, { c: '#9a9a98', ok: DPS })), ...['T1', 'T2', 'H1', 'H2'].map(r => ON(r, XI2[r], 25, 4, 'bad', 4, { c: GRN }))],
            cap: '변신 직후 뱀꼬리 공격(반지름 10m)은 1과 같음 → 모두에게 눈과 뱀독이 하나씩, 빠른 것 · 느린 것이 엇갈려 붙음 → 고르곤 넷이 동서남북(또는 대각)에 솟음: 그 사이 네 방향에 짝끼리 서서 바깥을 봄 → 눈 = 고르곤 앞에서 바라보기 / 뱀독 = 고르곤 사이 칸 모서리에서 혼자 → 두 번째에 서로 자리를 바꿈 · 그림은 빠른 눈 = 탱커 · 힐러 예시',
            steps: [
              '[그림자 속으로] 눈 표시 넷이 동서남북에서 멈춤(예시): 그 사이 대각 네 곳에 짝끼리.',
              '[석화] 고르곤 넷이 솟으며 시선: 모두 자기 쪽 바깥 구석을 봄 · 가장자리 직선 넷 예고.',
              '[고르곤의 눈] 빠른 쪽 차례: 눈(탱커 · 힐러)은 고르곤 앞에서 바라봐 석화, 빠른 뱀독(딜러)은 대각에서 혼자 원 · 가장자리 직선(고르곤의 침)이 함께 터지니 안쪽에서.',
              '[고르곤의 눈] 느린 눈(딜러)이 고르곤 앞으로 가 다시 석화, 느린 뱀독(탱커 · 힐러)은 대각으로: 자리를 서로 바꿈.'
            ],
            seq: [
              { s: '눈 표시 넷', cast: '그림자 속으로', by: HP, mv: PAIR([34, 45], [46, 34]), face: 180, mk: [] },
              { s: '시선', cast: '석화', by: GO, face: 180, pface: { T1: 315, D3: 315, T2: 45, D4: 45, H1: 225, D1: 225, H2: 135, D2: 135 }, tint: { c: '#d03050', a: 0.12 }, mk: [] },
              { s: '빠른 쪽', cast: '고르곤의 눈', by: HP, mv: Object.assign({ T1: [0, -40], T2: [40, 0], H1: [-40, 0], H2: [0, 40] }, XI), face: 180, pface: { T1: 0, T2: 90, H2: 180, H1: 270, '*': null }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: YEL },
              { s: '느린 쪽', cast: '고르곤의 눈', by: HP, mv: Object.assign({ D3: [0, -40], D4: [40, 0], D1: [-40, 0], D2: [0, 40] }, XI2), face: 180, pface: { D3: 0, D4: 90, D2: 180, D1: 270, '*': null }, mk: DPS, mkc: YEL }
            ],
            roles: [['북 · 북서', ''], ['동 · 북동', ''], ['서 · 남서', ''], ['남 · 남동', ''], ['서 · 남서', ''], ['남 · 남동', ''], ['북 · 북서', ''], ['동 · 북동', '']],
            sw: { 0: '고르곤이 대각에 솟으면 짝끼리 동서남북으로.', 2: '가장자리 10m는 직선이 지나감.' },
            kp: ['사이에 서서 바깥 보기', '눈 ↔ 뱀독 자리 바꿈'] },

          { h: '고르곤 2 (뒤): 환영 직선이 둘을 부숨 → 남은 돌 뒤에서 고르곤의 빛 피하기 + 맹독 넷이 나눠 맞기', en: 'Illusory Gorgospit · Crown of the Gorgon · Breath of the Gorgon', cast: '고르곤의 빛',
            d: [...D0('뱀'), ...MANY(GO, [G4[1], G4[3]], 8, GOC, 0, 1, { md: '돌' }), Object.assign(MANY(GO, [G4[0]], 8, GOC, 0, 3, { md: '돌' }, 2)[0]), Object.assign(MANY(GO, [G4[2]], 8, GOC, 0, 3, { md: '돌' }, 3)[0]), { b: IL, xy: [-112, 0], r: 8, c: ILC, sq: 1, gq: 1, out: 'fade' }, VCUT(1, 'warn', 1), { z: 'shadow', from: [0, -93], block: [G4[0]], br: 8, len: 240, clip: 1, k: 'bad', c: '#c0b0c8', sq: 2, gq: 2 }, ZC([0, -46], 30, 3, 'buf', 3, { c: GRN }), ZC([0, 46], 30, 3, 'buf', 3, { c: GRN }), LINEB(C0, 0, 4, 25, 'bad', 4, { ok: ['T1'] })],
            cap: '환영 하나가 서쪽(또는 남쪽)에서 직선(폭 10m)으로 마주 보는 두 고르곤을 부숨 → 남은 두 돌이 방패 · 고르곤의 빛 2명 = 전원 석화 시선 → 돌 바깥에 섬 / 고르곤의 맹독 2명 = 넷이 나눠 맞는 원(반지름 6m) → 돌 안쪽 · 어느 돌로 갈지: 디버프는 북서부터 T1 · D1 > T2 · D2 > H1 · D3 > H2 · D4, 디버프 없는 사람은 탱커 · 힐러 = 북 · 서 돌, 딜러 = 남 · 동 돌 · 그림은 빛 T1 · H2 / 맹독 D1 · D4 예시(빛은 북쪽 것만 그림)',
            steps: [
              '[고르곤의 침] 서쪽 환영이 가운데를 가로지르는 직선(폭 10m) 예고(예시): 북쪽과 남쪽 돌 쪽으로 갈라짐 · 서 · 동 돌은 곧 부서짐.',
              '[고르곤의 빛] 빛을 가진 두 사람(T1 · H2)은 돌 바깥, 나머지는 돌 안쪽: 돌이 시선을 막아 석화되지 않음.',
              '[고르곤의 맹독] 맹독(D1 · D4)에 넷이 붙어 나눠 맞음(반지름 6m): 바깥의 두 사람도 돌을 돌아 안으로 · 남은 돌도 함께 부서짐.',
              '[불뱀 진격] 맹독 뒤 이어지는 탱커 쪽 직선 두 번: 첫 공격 뒤 바로 T2가 도발 · 나머지는 남쪽으로 비킴.'
            ],
            seq: [
              { s: '둘 부서짐', cast: '고르곤의 침', by: IL, mv: { T1: [-14, -50], D1: [0, -40], T2: [14, -50], H1: [0, -56], H2: [14, 50], D4: [0, 40], D2: [-14, 50], D3: [0, 56] }, face: 180, pface: { '*': null }, mk: ['T1', 'H2', 'D1', 'D4'], mkc: { T1: YEL, H2: YEL, D1: GRN, D4: GRN } },
              { s: '빛', cast: '고르곤의 빛', by: HP, mv: { T1: [0, -93], D1: [0, -38], T2: [11, -50], H1: [-11, -50], H2: [0, 93], D4: [0, 38], D2: [-11, 50], D3: [11, 50] }, face: 180, mk: ['T1', 'H2', 'D1', 'D4'], mkc: { T1: YEL, H2: YEL, D1: GRN, D4: GRN } },
              { s: '맹독', cast: '고르곤의 맹독', by: HP, mv: { T1: [[-20, -84], [-22, -52]], H2: [[20, 84], [22, 52]], D1: [0, -36], D4: [0, 36] }, face: 180, mk: ['D1', 'D4'], mkc: GRN },
              { s: '탱커 직선', cast: '불뱀 진격', by: HP, mv: S(TB, { T2: P(60, 48) }), face: 'T1', aggro: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: RL(),
            sw: { 1: '안쪽 넷은 돌 바로 뒤 좁은 폭 안에 모여야 가려짐.' },
            kp: ['빛 = 돌 바깥', '맹독 = 안쪽 넷'] },

          { h: '켄타우로스 2 (앞): 발구름 파괴 / 충격 → 구상 → 맹렬한 발걸음 네 번 예고', en: 'Quadrupedal Crush · Quadrupedal Impact · Conceptual Tetraflare · Blazing Footfalls', cast: '맹렬한 발걸음',
            d: [...D0('켄타우로스'), ZC(C0, 22, 1, 'warn', 1, { c: '#e070a0' }), BC([0, -100], 150, 2, 'warn', 2), BC([0, -100], 150, 3), ...PATHV(4, 'warn', 4), ...PSHV(4, 4), KSP([94, 0], 5, 7), ...PATHH(6, 'warn', 6), ...PSHH(6, 6), BC([0, -100], 150, 7, 'warn', 7)],
            cap: '발도장(넉백)은 1과 같음 → 보스가 한쪽 끝으로 뛰는 시전 둘 중 하나: 발걸음 파괴 → 발구름 파괴 = 큰 원(반지름 30m · 반대편 끝으로) / 발걸음 충격 → 발구름 충격 = 넉백(30m · 바짝 붙어서) → 구상(테트라플레어 = 둘씩 / 디플레어 = 넷씩) → 맹렬한 발걸음: 가운데 길 → 충격 또는 파괴 → 길 → 충격 또는 파괴 순서를 빛으로 보여 줌 → 외움 · 그림은 세로 길 → 동쪽 충격 → 가로 길 → 북쪽 파괴 예시',
            steps: [
              '[발도장] 켄타우로스 모습으로 바뀌며 가운데 넉백(20m): 넉백 방지로 버팀.',
              '[발걸음 파괴] 보스가 북쪽 끝으로 뜀(예시): 반대편 남쪽 끝으로.',
              '[발구름 파괴] 북쪽에서 아주 큰 원(반지름 30m): 남쪽 끝이라 무사.',
              '[테트라플레어 구상] 구상을 기억한 채 남동쪽에서 발걸음 예고를 봄: 첫째 = 남북으로 난 가운데 길(불꽃 발자국).',
              '[맹렬한 발걸음] 둘째 예고: 동쪽 끝 = 발구름 충격(그 표시에 바짝 붙을 차례).',
              '[맹렬한 발걸음] 셋째 예고: 동서로 난 가운데 길.',
              '[맹렬한 발걸음] 넷째 예고: 북쪽 끝 = 발구름 파괴 · 그래서 마지막 도착점은 남쪽.'
            ],
            seq: [
              { s: '넉백', cast: '발도장', by: HP, mv: CLK(17), kb: { from: [0, 0], d: 100, resist: R8, arrow: true }, face: 180, mk: [] },
              { s: '남쪽으로', cast: '발걸음 파괴', by: HP, bm: { [HP]: { to: [0, -86], leap: 1 } }, mv: SOFAR, face: 180, mk: [] },
              { s: '파괴', cast: '발구름 파괴', by: HP, face: 180, mk: [] },
              { s: '예고 1', cast: '테트라플레어 구상', by: HP, mv: PUT(LN2, [[44, 50], [59, 50], [44, 64], [59, 64], [44, 78], [59, 78], [74, 57], [74, 71]]), face: 180, mk: [] },
              { s: '예고 2', cast: '맹렬한 발걸음', by: HP, face: 180, mk: [] },
              { s: '예고 3', cast: '맹렬한 발걸음', by: HP, face: 180, mk: [] },
              { s: '예고 4', cast: '맹렬한 발걸음', by: HP, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 3: '예고 동안에는 맞지 않으니 순서만 외움.' },
            kp: ['파괴 = 반대편 끝', '충격 = 바짝 붙기', '예고 4개 외우기'] },

          { h: '켄타우로스 2 (뒤): 길 → 구상 → 충격 → 길 → 파괴 + 단불 → 격노', en: 'Trailblaze · Emergent Tetraflare · Quadrupedal Impact · Crush · Volcanic Torches', cast: '맹렬한 발걸음',
            d: [...D0('켄타우로스', [0, -86]), ...PATHV(1, 'warn', 1), ...PSHV(1, 1), ...PATHV(2), ...PSHV(2, 2), ...[-72, -24, 24, 72].map(y => ZC([84, y], 15, 2, 'buf', 2, { c: YEL })), KSP([94, 0], 3, 3), ...PATHH(4), ...PSHH(4, 4), ...[-50, 0, 50].map(v => FL([v, -100], [v, 100], 4, 5)), BC([0, -100], 150, 5, 'warn', 5), ...TL(GRID.filter(([x]) => x < 50), 5, 'warn', 5), BC([0, -100], 150, 6), ...TL(GRID.filter(([x]) => x < 50), 6)],
            cap: '첫 길 양옆에서 10m 밀리니 다음 표시(동쪽) 쪽 옆에 짝끼리 서 있다가, 밀린 자리에서 바로 구상(둘씩) 처리 → 동쪽 표시에 붙어 30m 밀림 → 두 번째 길에서 남쪽으로 밀림 → 북쪽 큰 원 + 단불이 겹치니 불이 없는 남동 칸으로 · 끝나면 창세의 불꽃 → 체력이 49%를 넘으면 격노 · 순서 · 방향 · 단불 칸은 예시',
            steps: [
              '[맹렬한 발걸음] 보스가 북쪽 끝에 섬: 다음이 동쪽이므로 길 동쪽 옆에 짝끼리 위아래로 줄지어 섬.',
              '[불꽃 발자국] 길을 따라 달려 동쪽으로 10m 밀림 → 테트라플레어 발동: 움직이지 않고 둘씩 나눠 맞음.',
              '[발구름 충격] 동쪽 표시에 바짝 붙었다가 30m 밀림: 서쪽에 안전하게 떨어짐.',
              '[불꽃 발자국] 가로 길 남쪽 옆에 섰다가 남쪽으로 10m 밀림: 같은 때 파란 불이 달리기 시작.',
              '[기술 전조] 북쪽 큰 원과 단불 칸(예시)이 겹침: 둘 다 닿지 않는 남동 구석 칸으로 모두 모임.',
              '[발구름 파괴] 북쪽 큰 원(반지름 30m)과 단불이 함께 터짐: 남동 구석이라 무사.',
              '[창세의 불꽃] 전체 피해 뒤 곧 격노 시전: 이때까지 보스 체력을 49% 아래로 · 넘기면 후반으로 이어짐.'
            ],
            seq: [
              { s: '길 옆', cast: '맹렬한 발걸음', by: HP, mv: LANE(42, 54), face: 180, mk: [] },
              { s: '밀림 · 둘씩', cast: '테트라플레어 발동', by: HP, bm: { [HP]: [0, 80] }, mv: LANE(78, 91), slide: 1, face: 180, mk: [] },
              { s: '충격', cast: '발구름 충격', by: HP, bm: { [HP]: { to: [90, 0], leap: 1 } }, mv: E150, kb: { from: [100, 0], d: 150, arrow: true }, face: 270, mk: [] },
              { s: '두 번째 길', cast: '불꽃 발자국', by: HP, bm: { [HP]: [-86, 0] }, mv: PUT(LN2, [[-6, 90], [8, 90], [-20, 90], [22, 90], [-34, 90], [36, 90], [-13, 78], [15, 78]]), face: 270, mk: [] },
              { s: '남동 칸', cast: '발구름 파괴', by: HP, bm: { [HP]: { to: [0, -86], leap: 1 } }, mv: TILE8([75, 75]), face: 180, mk: [] },
              { s: '파괴', cast: '발구름 파괴', by: HP, face: 180, mk: [] },
              { s: '격노 대비', cast: '창세의 불꽃', by: HP, bm: { [HP]: { to: [0, 0], leap: 1 } }, mv: HOME, mvAfter: true, face: 180, tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '디플레어였다면 넷씩: T1 · H1 · D1 · D2 / T2 · H2 · D3 · D4.', 2: '4번이 충격이면 반대로 그 표시에 붙을 수 있는 쪽으로 도착.' },
            kp: ['길 → 구상은 제자리', '파괴 + 단불 = 빈 구석', 'HP 49% 아래'] }
        ] },

      { id: 'pd8s4', name: '후반 · 술식 기술 1', color: '#8a5ad8',
        wake: '모습이 바뀐 헤파이스토스가 북쪽 바깥에 붙어 서서 움직이지 않음. 후반까지 오면 전멸해도 후반부터 다시 시작. 보스의 일반 공격은 혼자 맞으면 쓰러질 만큼 아파서 탱커 둘이 늘 함께 맞음.',
        cards: [
          { h: '후반 준비 · 일반 공격 = 탱커 둘 · 영원한 불꽃 = 전체 + 출혈 · 폭군의 다크 홀리 = 탱커 원 둘', en: 'Aioniopyr · Tyrant\'s Unholy Darkness', cast: '폭군의 다크 홀리',
            d: [...D2(), ZC([0, -62], 20, 1, 'buf', 1, { c: YEL }), ON('T1', [-62, -62], 30, 4, 'bad', 4, { c: TBC }), ON('T2', [62, -62], 30, 4, 'bad', 4, { c: TBC }), ZC([0, -62], 20, 5, 'buf', 5, { c: YEL })],
            cap: '추천 징(예시): A~D = 바깥 동서남북 · 1 = 북쪽 안 · 2 = 가운데 북쪽 · 3 · 4 = 북서 · 북동 칸 모서리 · 일반 공격 = 탱커 둘이 북쪽 가운데에 겹쳐 함께 맞음 · 영원한 불꽃 = 전체 + 출혈 · 폭군의 다크 홀리 = 적개심 1 · 2위에게 원(반지름 6m) 강한 공격 → 이때만 떨어짐',
            start: HOME2,
            steps: [
              '[추천 징] A~D = 바깥 · 1~4 = 안쪽(예시) · 일반 공격: 탱커 둘은 북쪽 가운데에 붙어 함께 맞음.',
              '[영원한 불꽃] 피할 수 없는 전체 피해 + 출혈: 공대 경감 · 광역 치유를 이어서.',
              '[기술 전조] 폭군의 다크 홀리 시전 · T1과 T2에게 표식: 탱커 둘은 서쪽 · 동쪽으로 갈라짐.',
              '[폭군의 다크 홀리] 두 탱커에게 원(반지름 6m) 강한 공격: 서로 겹치지 않음.',
              '[일반 공격] 바로 일반 공격이 이어짐: 탱커 둘은 다시 북쪽 가운데에 붙음.'
            ],
            seq: [
              { s: '징', mv: HOME2, tg: TGT(HP), face: 180 },
              { s: '전체', cast: '영원한 불꽃', by: HP, face: 180, tint: FLASH, mk: [] },
              { s: '표식', cast: '폭군의 다크 홀리', by: HP, mv: { T1: [-62, -62], T2: [62, -62] }, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '원 둘', cast: '폭군의 다크 홀리', by: HP, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '다시', mv: { T1: [-9, -62], T2: [9, -62] }, face: 180, mk: [] }
            ],
            roles: [['T2와 함께 맞기', '다크 홀리는 서쪽'], ['T1과 함께 맞기', '다크 홀리는 동쪽'], ['광역 치유', '출혈 회복'], ['광역 치유', '출혈 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '두 탱커 모두 적개심 기술을 켜 1 · 2위를 지킴.' },
            kp: ['일반 공격은 둘이서', '다크 홀리만 떨어지기'] },

          { h: '술식 기술 1 (앞): 폭군의 플레어 버리기 → 강제 파이라(산개) · 강제 파이가(쉐어) + 재의 불길', en: 'Natural Alignment · Tyrant\'s Flare · Forcible Fire III · Forcible Fire II · Ashing Blaze', cast: '술식 기술',
            d: [...D2(), ZC([0, -90], 30, 2, 'warn'), ZC([0, -16], 30, 2, 'warn'), ZC([0, -90], 30, 3), ZC([0, -16], 30, 3), ...NA1S.map(r => ON(r, NAP[r], 30, 4, 'bad', 4, { c: ORA })), HALF(-1, 5, 'warn'), HALF(-1, 6), ZC([32, -14], 30, 6, 'buf', 6, { c: YEL })],
            cap: '두 명(탱커 · 힐러 둘 또는 딜러 둘)에게 술식 기술 → 머리 위에 게이지 둘 → 먼저 차는 쪽부터 발동 · 위 = 강제 파이가(대상 아닌 여섯이 한곳에서 나눠 맞음) / 아래 = 강제 파이라(대상 아닌 여섯에게 원 · 반지름 6m) · 대상 둘은 언제나 북쪽 끝에서 떨어져 있음 · 두 번째 게이지 때 재의 불길 = 한쪽 절반(폭 21m) · 산개 자리: 북서 D1 · 북 T1 · 북동 D2 / 서 H1 · 동 H2 / 남서 D3 · 남 T2 · 남동 D4 · 그림은 대상 D2 · D3, 산개가 먼저인 예시',
            steps: [
              '[술식 기술] 대상 둘(예시 D2 · D3)에게 표식과 게이지: 어느 게이지가 먼저 차는지 봄.',
              '[폭군의 플레어] 모두의 발밑에 원 예고(반지름 6m): 대상 둘은 북쪽 끝, 나머지 여섯은 가운데 표시 2 앞에 모여 원을 겹쳐 버림.',
              '[폭군의 플레어] 원이 터지는 동안 바로 벗어나 산개 자리로: 전력 질주.',
              '[강제 파이라] 대상을 뺀 여섯에게 원(반지름 6m): 북쪽 절반에 넓게 벌어져 한 번씩만 맞음.',
              '[재의 불길] 서쪽 절반이 위험(예시): 모두 동쪽으로 · 여섯은 가운데 가까이에 모임.',
              '[강제 파이가] 서쪽 절반이 터지는 순간 여섯이 한곳에서 나눠 맞음: 대상 둘은 북쪽 끝에 떨어져 있음.'
            ],
            seq: [
              { s: '게이지', cast: '술식 기술', by: HP, mv: HOME2, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '버릴 자리', cast: '폭군의 플레어', by: HP, mv: { D2: [7, -91], D3: [-7, -91], T1: [-7, -24], T2: [7, -24], H1: [-14, -11], H2: [14, -11], D1: [0, -11], D4: [0, 1] }, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '바로 산개', cast: '폭군의 플레어', by: HP, mv: NAP, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '산개', cast: '강제 파이라', by: HP, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '동쪽으로', cast: '재의 불길', by: HP, mv: { D2: [28, -91], D3: [14, -91], T1: [24, -26], T2: [40, -26], H1: [18, -13], H2: [46, -13], D1: [32, -12], D4: [32, 1] }, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '여섯 쉐어', cast: '강제 파이가', by: HP, face: 180, mk: ['D2', 'D3'], mkc: PUR }
            ],
            roles: RL(),
            sw: { 0: '딜러가 대상이면 산개 자리 두 곳이 빔. 그대로 비워 둠.', 3: '순서가 반대면 쉐어를 먼저(서쪽) 하고 산개를 나중에.' },
            kp: ['플레어는 겹쳐 버리기', '산개 6 / 쉐어 6', '재의 불길 반대쪽'] },

          { h: '술식 기술 1 (뒤): 환영 셋의 직선 사이 빈 칸에서 불(둘씩 셋) · 얼음(셋씩 둘)', en: 'End of Days · Forcible Trifire · Forcible Difreeze', cast: '메기도 플레임',
            d: [...D2(), ...RCL(-1, [1, 3, 4], 1, 2), ...ROWS(-1, [1, 3, 4], 1, 'warn'), ...ROWS(-1, [1, 3, 4], 2), ...[[-68, -44], [-68, -6], [68, -25]].map(p => ZC(p, 30, 2, 'buf', 2, { c: ORA })), ...RCL(1, [2, 3, 4], 3, 4, 3), ...ROWS(1, [2, 3, 4], 3, 'warn'), ...ROWS(1, [2, 3, 4], 4), ...[[-40, -74], [40, -74]].map(p => ZC(p, 25, 4, 'buf', 4, { c: ICE }))],
            cap: '서쪽 또는 동쪽 바깥에 환영 셋 → 메기도 플레임(폭 10m 직선 셋) → 빈 가로 칸 하나만 안전 · 불(강제 트리파이어) = 대상에게서 먼 셋에게 둘이 나눠 맞는 원 / 얼음(강제 디프리즈) = 대상에게서 가까운 둘에게 셋이 나눠 맞는 원 · 탱커 · 힐러는 서쪽, 딜러는 동쪽 · 얼음 때 셋씩이 되도록 한 명이 건너감: 탱커 · 힐러가 넷이면 T1이 동쪽 안쪽 / 딜러가 넷이면 D1이 서쪽 안쪽 · 불과 얼음의 순서는 게이지로 확인',
            steps: [
              '[기술 전조] 서쪽 환영 셋이 첫째 · 셋째 · 넷째 가로 칸을 겨눔(예시): 빈 둘째 칸에 들어가 서쪽 · 동쪽으로 갈라짐 · 대상 둘은 가운데.',
              '[강제 트리파이어] 먼 셋에게 원(반지름 6m): 둘씩 나눠 맞음 · 서쪽 두 짝은 위아래로 떨어짐 · 메기도 플레임이 같이 지나감.',
              '[기술 전조] 동쪽 환영 셋이 둘째 · 셋째 · 넷째 가로 칸을 겨눔(예시): 북쪽 첫째 칸에 들어감 · 딜러가 모자라므로 T1이 동쪽 안쪽으로 건너감.',
              '[강제 디프리즈] 가까운 둘(T2 · T1)에게 원(반지름 5m): 셋씩 나눠 맞음 · 직선 셋도 지나감.',
              '[영원한 불꽃] 전체 피해 + 출혈 → 폭군의 다크 홀리: 북쪽 가운데로 돌아와 탱커 둘은 붙음.'
            ],
            seq: [
              { s: '빈 칸', cast: '메기도 플레임', by: IL, mv: { D2: [7, -25], D3: [-7, -25], T1: [-44, -43], T2: [-68, -44], H1: [-44, -7], H2: [-68, -6], D1: [44, -25], D4: [68, -25] }, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '불', cast: '강제 트리파이어', by: HP, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '첫째 칸', cast: '메기도 플레임', by: IL, mv: { D2: [0, -90], D3: [0, -70], T2: [-34, -75], H1: [-50, -86], H2: [-50, -66], T1: [34, -75], D1: [50, -86], D4: [50, -66] }, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '얼음', cast: '강제 디프리즈', by: HP, face: 180, mk: ['D2', 'D3'], mkc: PUR },
              { s: '정리', cast: '영원한 불꽃', by: HP, mv: HOME2, face: 180, tint: FLASH, mk: [] }
            ],
            roles: [['불 = 서 안쪽', '얼음 = 한쪽이 넷이면 건너감'], ['불 = 서 안쪽 · 바깥', ''], ['서쪽', ''], ['서 바깥', ''], ['불 = 동 안쪽', '얼음 = 한쪽이 넷이면 건너감'], ['동쪽', ''], ['동쪽', ''], ['동 바깥', '']],
            sw: { 1: '먼 셋이 확실해지도록 맡은 사람은 바깥에 섬.', 2: '건너가는 사람은 T1과 D1뿐.' },
            kp: ['빈 칸 먼저', '불 = 멀리 둘씩', '얼음 = 가까이 셋씩'] }
        ] },

      { id: 'pd8s5', name: '후반 · 개념 지배 1 · 만상의 잿더미', color: '#3f9e6a',
        wake: '알파 · 베타 · 감마 디버프로 큰 원을 터뜨려 개념을 만들고, 두 개념을 합쳐 탑과 같은 속성의 생물이 되어 밟음. 같은 글자끼리는 절대 닿지 않음.',
        cards: [
          { h: '개념 지배 1 (1차): 빠른 α · β · γ → 개념 완성 → 합성 → 탑 둘 + 재의 불길', en: 'High Concept 1 · Conceptual Shift · Splicer · Arcane Channel', cast: '개념 지배',
            d: [...D2(), ...SHIFT([NP, EP, SP], 2, 'warn'), ...SHIFT([NP, EP, SP], 3, 'bad', 3, ['D1', 'H1', 'D2']), ZC([-90, -35], 30, 3, 'buf', 3, { c: GRY }), ZC([-90, 14], 30, 3, 'buf', 3, { c: GRY }), ...TW([[0, -50], [0, 50]], AIR, 4, 6), HALF(-1, 5, 'warn'), HALF(-1, 6)],
            cap: '디버프 여덟: 빠른 α · β · γ(7초) / 느린 α · β · γ(27초) / 복상식(둘이 나눠 맞음) / 중상식(셋이 나눠 맞음) · 빠른 셋 = α 북쪽 · β 동쪽 · γ 남쪽 끝(원 반지름 20m) · 나머지는 서쪽 끝 두 묶음: 위 = 복상식 + 느린 α / 아래 = 중상식 + 느린 β · γ · 완성된 개념 합치기: α + β = 비행 생물(바람 탑) / α + γ = 수생 생물(물 탑) / β + γ = 번개 짐승(번개 탑) · 그림의 색: 빨강 = α · 노랑 = β · 갈색 = γ · 회색 = 반발 개념 · 맡는 사람과 바람 탑은 예시',
            steps: [
              '[개념 지배] 모두에게 디버프: 글자 · 빠르기 · 반발 개념을 확인(예시 빠른 α = D1 · β = H1 · γ = D2).',
              '[기술 전조] 글자 자리로 이동: 빠른 셋은 북쪽 · 동쪽 · 남쪽 끝, 나머지 다섯은 서쪽 끝에 둘과 셋으로 모임.',
              '[개념 변이] 큰 원 셋(반지름 20m) + 서쪽 두 묶음이 나눠 맞음(반지름 6m): 큰 원 밖이라 무사 · 빠른 셋은 개념 완성.',
              '[마법진 기동] 바람 탑 둘(예시): 바람 = α + β, D1과 H1이 가운데로 달려와 합침 · 나머지는 회복을 받으러 모이되 닿지 않게.',
              '[재의 불길] 서쪽 절반이 위험(예시): 비행 생물이 된 둘은 북쪽 · 남쪽 탑의 동쪽 끝, 나머지는 동쪽으로.',
              '[마법진 파동] 절반이 터지며 탑이 발동: 탑마다 맞는 생물 한 명씩 들어가 있음.'
            ],
            seq: [
              { s: '확인', cast: '개념 지배', by: HP, mv: S(HOME2, { T1: [-14, -56], T2: [14, -56] }), face: 180, mk: R8, mkc: C1K },
              { s: '자리', cast: '개념 변이', by: HP, mv: { D1: NP, H1: EP, D2: SP, T2: [-94, -42], T1: [-88, -29], D4: [-94, 4], H2: [-86, 14], D3: [-94, 25] }, face: 180, mk: R8, mkc: C1K },
              { s: '큰 원', cast: '개념 변이', by: HP, face: 180, mk: R8, mkc: C1K },
              { s: '합성', cast: '마법진 기동', by: HP, mv: { D1: [6, -8], H1: [6, 8], D2: [34, 28], T1: [-34, -22], T2: [-34, -38], H2: [-34, 6], D3: [-34, 24], D4: [-20, 40] }, face: 180, mk: ['D1', 'H1', 'D2'], mkc: C1K },
              { s: '동쪽으로', cast: '재의 불길', by: HP, mv: { D1: [10, -50], H1: [10, 50], D2: [64, 34], T1: [34, -30], T2: [34, -12], H2: [50, 0], D3: [34, 14], D4: [66, -14] }, face: 180, mk: ['D1', 'H1'], mkc: AIR },
              { s: '탑', cast: '마법진 파동', by: HP, face: 180, mk: ['D1', 'H1'], mkc: AIR }
            ],
            roles: RL(),
            sw: { 3: '탑 속성에 들어 있는 두 글자가 합칠 사람. 남은 한 명(여기서는 γ)은 다른 완성 개념과 떨어져 있음.' },
            kp: ['α 북 · β 동 · γ 남', '탑 속성 = 합칠 두 글자', '같은 글자끼리 금지'] },

          { h: '개념 지배 1 (2차): 느린 α · β · γ + 짝 채우기 → 탑 넷 + 재의 불길', en: 'High Concept 1 (second) · Arcane Wave', cast: '개념 변이',
            d: [...D2(), ...SHIFT([NP, EP, SP], 1, 'warn'), ...SHIFT([NP, EP, SP], 2, 'bad', 2, C1L), ...TW([[0, -75], [0, -25], [0, 25], [0, 75]], WAT, 3, 5), HALF(-1, 4, 'warn'), HALF(-1, 5)],
            cap: '느린 α = 북쪽 · 느린 β = 동쪽 · 느린 γ = 남쪽 · 1차에서 남은 완성 개념은 자기 글자 자리에 섬(예시 γ → 남쪽) · 반발 개념이었던 둘이 빈 글자를 채움: 복상식 = 북쪽에 가까운 빈자리, 중상식 = 그다음 → 글자마다 둘씩 · 탑 넷 = 모두 같은 속성: 느린 쪽(큰 원을 낸 사람)은 북쪽에서, 나머지는 남쪽에서 합침 → 위에서 온 사람이 위쪽 탑 · 그림은 물 탑 예시',
            steps: [
              '[기술 전조] 느린 α(T1) 북쪽 · 느린 β(H2) 동쪽 · 느린 γ(D3) 남쪽: T2는 북쪽, D4는 동쪽을 채우고 남은 γ(D2)는 남쪽 · 1차 탑을 밟은 둘은 서쪽 끝.',
              '[개념 변이] 큰 원 셋(반지름 20m): 맡은 여섯만 안에 있고 둘은 밖 · α · β · γ가 둘씩 완성됨.',
              '[마법진 기동] 물 탑 넷(예시): 물 = α + γ · 느린 T1과 D3은 북쪽에서, 나머지 T2와 D2는 남쪽에서 합침.',
              '[재의 불길] 서쪽 절반이 위험(예시): 탑마다 한 명씩 동쪽 끝에 서고 나머지 넷은 동쪽에 흩어짐.',
              '[마법진 파동] 절반이 터지며 탑 넷이 발동: 이어서 영원한 불꽃 · 폭군의 다크 홀리.'
            ],
            seq: [
              { s: '자리', cast: '개념 변이', by: HP, mv: { T1: [-7, -92], T2: [7, -92], H2: [92, -7], D4: [92, 7], D3: [-7, 92], D2: [7, 92], D1: [-92, -26], H1: [-92, 12] }, face: 180, mk: C1L, mkc: C1K2 },
              { s: '큰 원', cast: '개념 변이', by: HP, face: 180, mk: C1L, mkc: C1K2 },
              { s: '합성', cast: '마법진 기동', by: HP, mv: { T1: [-6, -54], D3: [6, -44], T2: [-6, 44], D2: [6, 54], H2: [78, -28], D4: [78, 28], D1: [-34, -14], H1: [-34, 14] }, face: 180, mk: C1L, mkc: C1K2 },
              { s: '동쪽으로', cast: '재의 불길', by: HP, mv: { T1: [10, -75], D3: [10, -25], T2: [10, 25], D2: [10, 75], H2: [80, -36], D4: [80, 36], D1: [50, -10], H1: [50, 10] }, face: 180, mk: ['T1', 'D3', 'T2', 'D2'], mkc: WAT },
              { s: '탑 넷', cast: '마법진 파동', by: HP, face: 180, mk: ['T1', 'D3', 'T2', 'D2'], mkc: WAT }
            ],
            roles: RL(),
            sw: { 2: '남쪽 γ가 북쪽으로 달려갈 때 다른 완성 개념과 닿지 않게.' },
            kp: ['느린 쪽 = 북쪽 합성', '나머지 = 남쪽 합성', '위에서 온 사람이 위'] },

          { h: '만상의 잿더미 = 파이가 → 대기 → 발밑 원 피하며 탑 (네 번 · 3초 간격)', en: 'Limitless Desolation · Tyrant\'s Fire III · Burst · Tyrant\'s Flare II', cast: '만상의 잿더미',
            d: [...D2(), ...[['T1', 'D1'], ['H1', 'D4'], ['T2', 'D3'], ['H2', 'D2']].flatMap((L, i) => L.map(r => ON(r, LDP[r], 30, [2, 3, 4, 6][i], 'bad', [2, 3, 4, 6][i], { c: ORA }))),
              ...LDT(0, 2, 5), ...LDT(1, 3, 7), ...LDT(2, 4, 8), ...LDT(3, 6, 9), ...[[-50, -52], [50, -52]].map(p => ZC(p, 40, 5)), ...[[-50, 0], [50, 0]].map(p => ZC(p, 40, 7)), ...[[-50, -52], [50, -52]].map(p => ZC(p, 40, 8)), ...[[-50, 0], [50, 0]].map(p => ZC(p, 40, 9))],
            cap: '탱커 · 힐러 = 서쪽, 딜러 = 동쪽 · 한 번에 한 명씩(서 1 · 동 1) 원(폭군의 파이가 · 반지름 6m) → 그 순간 나타난 탑(반지름 4m)이 자기 탑 → 밟기 직전 발밑에 큰 원(반지름 8m)이 깔림 → 정해 둔 대기 자리에서 유도하고 탑으로 · 1 · 3번째 탑 = 북쪽 여덟 칸 안 → 북쪽 대기 자리 / 2 · 4번째 탑 = 남쪽 → 가운데 줄 대기 자리 · 맞는 순서와 탑 자리는 때마다 다름(예시)',
            steps: [
              '[만상의 잿더미] 바닥 흰 선을 따라 섬: 서쪽 T1 · T2 · H1 · H2 / 동쪽 D1 · D2 · D3 · D4.',
              '[폭군의 파이가 1] T1 · D1에게 원(예시) + 첫 번째 탑 둘: 이 탑이 두 사람의 탑.',
              '[폭군의 파이가 2] H1 · D4에게 원 + 두 번째 탑: 그사이 T1 · D1은 선을 따라 북쪽 대기 자리로.',
              '[폭군의 파이가 3] T2 · D3에게 원 + 세 번째 탑: H1 · D4는 가운데 줄 대기 자리로.',
              '[폭발 1] 북쪽 대기 자리에 큰 원(반지름 8m)이 터짐: T1 · D1은 자기 탑의 바깥쪽에서 밟음.',
              '[폭군의 파이가 4] H2 · D2에게 원 + 네 번째 탑: T2 · D3은 비워진 북쪽 대기 자리로.',
              '[폭발 2] 가운데 줄에 큰 원: H1 · D4가 자기 탑을 밟고 끝난 둘은 가운데로.',
              '[폭발 3] 북쪽 대기 자리에 큰 원: T2 · D3이 탑을 밟고 H2 · D2는 가운데 줄 대기 자리로.',
              '[폭발 4] 가운데 줄에 큰 원: H2 · D2가 마지막 탑을 밟고 모두 가운데로 모여 회복.'
            ],
            seq: [
              { s: '줄 서기', cast: '만상의 잿더미', by: HP, mv: LDP, face: 180, mk: [] },
              { s: '1번째', cast: '폭군의 파이가', by: HP, face: 180, mk: ['T1', 'D1'], mkc: ORA },
              { s: '2번째', cast: '폭군의 파이가', by: HP, mv: { T1: [-50, -52], D1: [50, -52] }, face: 180, mk: ['H1', 'D4'], mkc: ORA },
              { s: '3번째', cast: '폭군의 파이가', by: HP, mv: { H1: [-50, 0], D4: [50, 0] }, face: 180, mk: ['T2', 'D3'], mkc: ORA },
              { s: '탑 1', cast: '폭발', by: HP, mv: { T1: [-79, -15], D1: [21, -15] }, face: 180, mk: ['T1', 'D1'], mkc: ORA },
              { s: '4번째', cast: '폭군의 파이가', by: HP, mv: { T2: [-50, -52], D3: [50, -52], T1: [-14, -20], D1: [8, -24] }, face: 180, mk: ['H2', 'D2'], mkc: ORA },
              { s: '탑 2', cast: '폭발', by: HP, mv: { H1: [-15, 29], D4: [15, 29], T1: [0, -24], D1: [0, -11] }, face: 180, mk: ['H1', 'D4'], mkc: ORA },
              { s: '탑 3', cast: '폭발', by: HP, mv: { T2: [-15, -82], D3: [79, -14], H2: [-50, 0], D2: [50, 0], H1: [0, 3], D4: [0, 17] }, face: 180, mk: ['T2', 'D3'], mkc: ORA },
              { s: '탑 4', cast: '폭발', by: HP, mv: { H2: [-79, 36], D2: [79, 36], T2: [0, -40], D3: [0, 31] }, face: 180, mk: ['H2', 'D2'], mkc: ORA }
            ],
            roles: RL(),
            sw: { 2: '칸 한가운데를 가로지르지 말고 선을 따라 움직임.', 5: '같은 대기 자리를 두 번 씀. 앞 사람의 큰 원이 터진 뒤 들어감.' },
            kp: ['내 원과 함께 나온 탑이 내 탑', '1 · 3 북쪽 대기 / 2 · 4 가운데 줄 대기'] }
        ] },

      { id: 'pd8s6', name: '후반 · 술식 기술 2 (마법 역행)', color: '#5a7ad8',
        wake: '술식 기술 1과 같지만 효과가 뒤바뀔 수 있고, 네 번 모두 환영 셋의 직선이 함께 옴.',
        cards: [
          { h: '술식 기술 2: 마법 역행 = 게이지의 반대 효과 · 빈 칸 네 번', en: 'Natural Alignment 2 · Inverse Magicks', cast: '술식 기술',
            d: [...D2(), ZC([0, -90], 30, 2, 'warn'), ZC([0, -16], 30, 2, 'warn'), ...RCL(-1, [2, 3, 4], 3, 4), ...ROWS(-1, [2, 3, 4], 3, 'warn'), ZC([0, -90], 30, 3), ZC([0, -16], 30, 3), ...ROWS(-1, [2, 3, 4], 4), ...['H1', 'H2', 'D1', 'D2', 'D3', 'D4'].map(r => ON(r, NB[r], 30, 4, 'bad', 4, { c: ORA })), ...RCL(1, [1, 3, 4], 5, 5, 3), ...ROWS(1, [1, 3, 4], 5), ZC([12, -14], 30, 5, 'buf', 5, { c: YEL }), ...RCL(-1, [2, 3, 4], 6, 6, 6), ...ROWS(-1, [2, 3, 4], 6), ...[[-46, -74], [46, -74]].map(p => ZC(p, 25, 6, 'buf', 6, { c: ICE })), ...RCL(1, [1, 3, 4], 7, 7, 9), ...ROWS(1, [1, 3, 4], 7), ...[[-68, -25], [68, -44], [68, -6]].map(p => ZC(p, 30, 7, 'buf', 7, { c: ORA }))],
            cap: '대상에게 마법 역행이 붙었는지 확인: 붙었으면 게이지와 반대 효과(산개 ↔ 쉐어 · 불 ↔ 얼음), 안 붙었으면 그대로 · 한 명에게만 붙을 수도 있음 · 네 번 모두 서쪽 · 동쪽 환영 셋이 직선을 쏘므로 빈 가로 칸을 먼저 찾음 · 좁은 첫째 칸 산개 자리: H1 · H2 · D4 · D2(남쪽 끝) / D3 · D1(북쪽 끝) · 그림은 대상 T1 · T2, 둘 다 역행, 쉐어 → 산개 → 불 → 얼음 게이지 예시',
            steps: [
              '[술식 기술] 대상 둘(예시 T1 · T2)에게 표식 + 마법 역행: 파티 목록에서 디버프를 확인.',
              '[폭군의 플레어] 발밑 원 예고: 대상은 북쪽 끝, 나머지는 가운데 표시 2 앞에 모여 버림.',
              '[기술 전조] 쉐어 게이지가 먼저 차지만 역행이라 산개: 서쪽 환영이 비운 첫째 가로 칸(예시)에서 여섯이 벌어짐.',
              '[강제 파이라] 여섯에게 원(반지름 6m) + 메기도 플레임: 첫째 칸 안에서 한 번씩만 맞음.',
              '[강제 파이가] 산개 게이지지만 역행이라 쉐어: 동쪽 환영이 비운 둘째 가로 칸에서 여섯이 나눠 맞음 · 대상은 그 칸의 북서쪽에 떨어짐.',
              '[강제 디프리즈] 불 게이지지만 역행이라 얼음: 다시 첫째 칸에서 셋씩 나눠 맞음 · 딜러가 넷이라 D1이 서쪽 안쪽으로.',
              '[강제 트리파이어] 얼음 게이지지만 역행이라 불: 둘째 칸에서 둘씩 세 곳으로 나눠 맞음 → 영원한 불꽃 · 다크 홀리.'
            ],
            seq: [
              { s: '역행', cast: '마법 역행', by: HP, mv: S(HOME2, { T1: [-14, -58], T2: [14, -58] }), face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '버릴 자리', cast: '폭군의 플레어', by: HP, mv: { T1: [-7, -91], T2: [7, -91], D1: [-7, -24], D2: [7, -24], H1: [-14, -11], H2: [14, -11], D3: [0, -11], D4: [0, 1] }, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '첫째 칸', cast: '강제 파이라', by: HP, mv: NB, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '산개', cast: '강제 파이라', by: HP, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '쉐어', cast: '강제 파이가', by: HP, mv: { T1: [-36, -44], T2: [-24, -44], H1: [0, -26], H2: [13, -26], D1: [20, -12], D2: [6, -12], D3: [26, -26], D4: [33, -12] }, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '얼음', cast: '강제 디프리즈', by: HP, mv: { T1: [0, -90], T2: [0, -70], D1: [-36, -75], H1: [-54, -86], H2: [-54, -64], D2: [36, -75], D3: [54, -86], D4: [54, -64] }, face: 180, mk: ['T1', 'T2'], mkc: PUR },
              { s: '불', cast: '강제 트리파이어', by: HP, mv: { T1: [-7, -25], T2: [7, -25], H1: [-44, -25], H2: [-68, -25], D1: [44, -43], D2: [68, -44], D3: [44, -7], D4: [68, -6] }, face: 180, mk: ['T1', 'T2'], mkc: PUR }
            ],
            roles: RL(),
            sw: { 0: '역행이 한 명에게만 붙으면 두 사람의 게이지를 따로 읽음.', 4: '위아래로 충분히 떨어져야 원이 대상에게 닿지 않음.' },
            kp: ['역행 = 반대로', '빈 칸 → 효과 순서로 보기'] }
        ] },

      { id: 'pd8s7', name: '후반 · 개념 지배 2 · 지배자의 일격 · 격노', color: '#c84a78',
        wake: '마지막 관문은 불사조. 불 정령(α + α)과 비행 생물(α + β)을 합쳐 두어야 자기 개념 붕괴에서 되살아남.',
        cards: [
          { h: '개념 지배 2 (1차): 단상식 · 복상식 · 무징 둘 = 불 정령 → 탑 둘 + 재의 불길', en: 'High Concept 2 · Everburn · Arcane Channel', cast: '개념 지배',
            d: [...D2(), ...SHIFT([NP, EP, SP], 2, 'warn'), ...SHIFT([NP, EP, SP], 3, 'bad', 3, ['D1', 'H1', 'D2', 'D3', 'D4']), ZC([-93, -34], 30, 3, 'buf', 3, { c: GRY }), ZC([-90, 14], 30, 3, 'buf', 3, { c: GRY }), ...TW([[0, -50], [0, 50]], WAT, 4, 6), HALF(1, 5, 'warn'), HALF(1, 6)],
            cap: '이번에는 디버프가 없는 둘이 있음 → 빠른 α 곁(북쪽)에서 함께 맞아 α를 얻고, 둘이 합쳐 불 정령이 됨(재의 불길 예고 때 · 합친 뒤 계속 피해를 입으니 치유) · 단상식(혼자 맞음) = 서쪽 위 / 복상식(둘이 나눠 맞음) = 서쪽 아래 + 남은 느린 사람 · 빠른 셋 = α 북쪽 · β 동쪽 · γ 남쪽 · 1차 탑은 물 또는 번개 · 그림은 물 탑 · 디버프 없는 D3 · D4 예시',
            steps: [
              '[개념 지배] 디버프 확인: 예시는 빠른 α = D1 · β = H1 · γ = D2 / 디버프 없음 = D3 · D4.',
              '[기술 전조] 글자 자리로 이동: 빠른 셋은 북쪽 · 동쪽 · 남쪽 끝, D3 · D4는 북쪽 α 가까이 · 단상식(H2)은 서쪽 위에 혼자, 복상식(T1)은 T2와 서쪽 아래.',
              '[개념 변이] 큰 원 셋(반지름 20m) + 반발 개념: D3 · D4도 북쪽 원 하나만 맞아 α를 얻음.',
              '[마법진 기동] 물 탑 둘(예시): α(D1)와 γ(D2)가 가운데로 달려와 합침 · 나머지는 닿지 않게 회복을 받음.',
              '[재의 불길] 동쪽 절반이 위험(예시): 서쪽으로 · 이때 D3과 D4가 붙어 α + α = 불 정령.',
              '[마법진 파동] 절반이 터지며 탑 둘이 발동: 수생 생물 D1 · D2가 북쪽 · 남쪽 탑을 밟음.'
            ],
            seq: [
              { s: '확인', cast: '개념 지배', by: HP, mv: S(HOME2, { T1: [-14, -56], T2: [14, -56] }), face: 180, mk: C2L, mkc: C2K },
              { s: '자리', cast: '개념 변이', by: HP, mv: { D1: NP, D3: [-28, -86], D4: [-20, -72], H1: EP, D2: SP, H2: [-93, -34], T1: [-94, 7], T2: [-88, 20] }, face: 180, mk: C2L, mkc: C2K },
              { s: '큰 원', cast: '개념 변이', by: HP, face: 180, mk: C2L, mkc: C2K },
              { s: '합성', cast: '마법진 기동', by: HP, mv: { D1: [-4, -8], D2: [-4, 8], D3: [-44, -56], D4: [-20, -50], H1: [34, 0], H2: [-54, -20], T1: [-40, 14], T2: [-54, 34] }, face: 180, mk: ['D1', 'D2', 'D3', 'D4', 'H1'], mkc: C2K },
              { s: '서쪽으로', cast: '재의 불길', by: HP, mv: { D1: [-10, -50], D2: [-10, 50], D3: [-54, -62], D4: [-42, -62], H1: [-26, 6], H2: [-60, -24], T1: [-52, 8], T2: [-66, 26] }, face: 180, mk: ['D1', 'D2', 'D3', 'D4'], mkc: { D1: WAT, D2: WAT, D3: ORA, D4: ORA } },
              { s: '탑', cast: '마법진 파동', by: HP, face: 180, mk: ['D1', 'D2', 'D3', 'D4'], mkc: { D1: WAT, D2: WAT, D3: ORA, D4: ORA } }
            ],
            roles: RL(),
            sw: { 1: '디버프 없는 둘은 북쪽 원에만 들어가고 다른 원 · 단상식과는 떨어짐.', 4: '불 정령은 α 둘이 합친 것. 다른 사람은 여전히 같은 글자끼리 금지.' },
            kp: ['무징 둘 = 북쪽에서 α', '단상식 위 · 복상식 아래'] },

          { h: '개념 지배 2 (2차): 탑 넷(두 속성) + 환영 넷 유도 → 불사조 → 자기 개념 붕괴', en: 'High Concept 2 (second) · End of Days · Phoenix · Ego Death', cast: '개념 변이',
            d: [...D2(), ...SHIFT([NP, EP, SP], 1, 'warn'), ...SHIFT([NP, EP, SP], 2, 'bad', 2, ['T1', 'T2', 'H1', 'H2']), ...TW([[-25, -25], [-25, 25]], THU, 3, 5), ...TW([[25, -25], [25, 25]], AIR, 3, 5), ...CLN(3, 5, { md: '후반' }), ...BAIT.flatMap(([r, a, b, c]) => [TE(r, IL + c, BQ1[r], a, 3, 3, '#e05080')]), ...BAIT.map(([r, a, b]) => BQ(b, [-b[0] * (Math.abs(b[0]) > 100 ? 1 : -1), -b[1] * (Math.abs(b[1]) > 100 ? 1 : -1)], 50, 4, 'warn')), ...BAIT.map(([r, a, b]) => BQ(b, [-b[0] * (Math.abs(b[0]) > 100 ? 1 : -1), -b[1] * (Math.abs(b[1]) > 100 ? 1 : -1)], 50, 5, 'bad', 5, { ok: [r] })), ZC([26, -40], 14, 6, 'buf', 6, { c: PXC }), ZC([26, 40], 14, 6, 'buf', 6, { c: PXC })],
            cap: '느린 α 북 · β 동 · γ 남, 1차에서 남은 완성 개념(예시 β)은 자기 자리 · 물 생물 둘과 불 정령 둘은 서쪽 끝 · 탑 넷 = 바람 둘 + 1차에 안 나온 속성 둘 → 느린 α + 느린 β = 북쪽에서 바람 / 느린 γ + 남은 β = 남쪽에서 번개 · 동시에 바깥 환영 넷이 줄을 이음 → 물 둘(북 · 남) · 불 둘(서 · 동)이 하나씩 맡아 시계 방향으로 돌며 직선을 가장자리로 뺌(구석은 직선 둘이 겹쳐 위험) → 불 정령이 비행 생물에게 붙어 불사조 → 자기 개념 붕괴를 버팀',
            steps: [
              '[기술 전조] 느린 α(T1) 북쪽 · β(T2)와 남은 β(H1) 동쪽 · γ(H2) 남쪽: 물 둘(D1 · D2)과 불 정령 둘(D3 · D4)은 서쪽 끝.',
              '[개념 변이] 큰 원 셋(반지름 20m): 서쪽 끝 넷은 원 밖이라 무사.',
              '[마법진 기동] 번개 탑 둘(서) · 바람 탑 둘(동 · 예시) + 환영 넷: T1 + T2 = 북쪽에서 바람, H1 + H2 = 남쪽에서 번개 · 나머지 넷은 가까운 환영의 줄을 받음.',
              '[메기도 플레임] 줄을 받은 넷이 시계 방향으로 돌아 환영을 끌고 감: 직선이 가장자리 줄로 빠지고 구석에는 서지 않음.',
              '[마법진 파동] 직선 넷이 가장자리를 지나가는 동안 탑 넷에 맞는 생물이 한 명씩: 맡은 사람은 자기 직선 하나만 맞음.',
              '[불사조 창조] 불 정령 D3 · D4가 비행 생물 T1 · T2에게 붙어 불사조: 모두에게 힘이 퍼지기 전에 전원 체력을 가득 채움.',
              '[자기 개념 붕괴] 화면이 어두워지며 모두 쓰러졌다가 불사조의 힘으로 되살아남: 불사조가 없으면 전멸.'
            ],
            seq: [
              { s: '자리', cast: '개념 변이', by: HP, mv: { T1: NP, T2: [92, -7], H1: [92, 8], H2: SP, D1: [-92, -34], D3: [-92, 0], D4: [-76, 0], D2: [-92, 34] }, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: C2K2 },
              { s: '큰 원', cast: '개념 변이', by: HP, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: C2K2 },
              { s: '합성 · 줄', cast: '마법진 기동', by: HP, mv: Object.assign({ T1: [-6, -28], T2: [6, -22], H2: [-6, 28], H1: [6, 22] }, BQ1, { D4: [[-40, 0], [0, 0], [82, 0]] }), face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: C2K2 },
              { s: '시계 방향', cast: '메기도 플레임', by: IL, bm: { [IL]: BAIT[0][2], [IL + '#2']: BAIT[1][2], [IL + '#3']: BAIT[2][2], [IL + '#4']: BAIT[3][2] }, mv: Object.assign({ T1: [25, -25], T2: [25, 25], H1: [-25, -25], H2: [-25, 25] }, BQ2), face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: { T1: AIR, T2: AIR, H1: THU, H2: THU } },
              { s: '직선 · 탑', cast: '메기도 플레임', by: IL, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: { T1: AIR, T2: AIR, H1: THU, H2: THU } },
              { s: '불사조', cast: '불사조 창조', by: HP, mv: { T1: [20, -40], D3: [32, -40], T2: [20, 40], D4: [32, 40], H1: [-30, -14], H2: [-30, 14], D1: [-6, -14], D2: [-6, 14] }, face: 180, mk: ['T1', 'T2', 'D3', 'D4'], mkc: PXC },
              { s: '붕괴', cast: '자기 개념 붕괴', by: HP, face: 180, tint: DARK, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '불 정령은 서쪽 · 동쪽, 물 생물은 북쪽 · 남쪽 환영을 맡는 식으로 미리 정함.', 5: '서두르지 말고 전원 체력을 채운 뒤 합침.' },
            kp: ['느린 α β = 바람', '유도는 시계 방향 · 구석 금지', '불 정령 + 비행 생물 = 불사조'] },

          { h: '영원한 고통 셋 · 지배자의 일격 둘 = 산개 → 탑 넷 → 교대 탑 넷 → 격노', en: 'Aionagonia · Dominion · Orogenic Deformation · Orogenic Shift · Ego Death', cast: '지배자의 일격',
            d: [...D2(), ...['T1', 'H2', 'D3', 'D2'].map(r => ON(r, DMP[r], 30, 3, 'bad', 3, { c: ORA })), ...DT1.map(p => ZC(p, 15, 4, 'buf', 4, { c: YEL })), ...DT2.map(p => ZC(p, 15, 5, 'buf', 5, { c: YEL }))],
            cap: '영원한 고통 = 전체 + 출혈(지배자의 일격 앞뒤로 모두 세 번) · 지배자의 일격 = 전체 + 넷에게 원(지반 대융기 · 반지름 6m · 탱커 · 힐러 둘 + 딜러 둘) → 가운데에서 빛 넷이 뻗어 멈춘 자리가 탑(반지름 3m) · 안 맞은 넷이 첫 탑, 맞은 넷이 둘째 탑 · 산개: 앞줄 T1 · H1 · D3 · D1 / 뒷줄 T2 · H2 · D4 · D2 · 탑 순서: 서쪽부터 T1 · T2 · H1 · H2 · D4 · D3 · D2 · D1 · 맞는 사람과 탑 자리는 예시',
            steps: [
              '[영원한 고통] 피할 수 없는 전체 피해 + 출혈: 공대 경감을 나눠 씀.',
              '[기술 전조] 지배자의 일격 시전: 앞줄 넷 · 뒷줄 넷으로 산개.',
              '[지배자의 일격] 전체 피해 + 넷(예시 T1 · H2 · D3 · D2)에게 원(반지름 6m): 맞은 사람은 첫 탑을 밟지 못함.',
              '[지반 융기] 첫 탑: 안 맞은 넷(T2 · H1 · D4 · D1)이 빛을 따라가 서쪽부터 정한 순서로 탑 넷(반지름 3m)을 밟음.',
              '[지반 융기] 둘째 탑: 맞았던 넷(T1 · H2 · D3 · D2)이 서쪽부터 정한 순서로 밟음.',
              '[영원한 고통] 전체 피해 + 출혈: 이어서 지배자의 일격이 한 번 더, 마지막 영원한 고통까지 같은 방법.',
              '[격노] 자기 개념 붕괴 시전(16초): 끝나기 전에 처치.'
            ],
            seq: [
              { s: '전체', cast: '영원한 고통', by: HP, mv: HOME2, face: 180, tint: FLASH, mk: [] },
              { s: '두 줄', cast: '지배자의 일격', by: HP, mv: DMP, face: 180, mk: [] },
              { s: '원 넷', cast: '지배자의 일격', by: HP, face: 180, tint: FLASH, mk: ['T1', 'H2', 'D3', 'D2'], mkc: ORA },
              { s: '첫 탑', cast: '지반 융기', by: HP, mv: { T2: DT1[0], H1: DT1[1], D4: DT1[2], D1: DT1[3], T1: [-52, -50], H2: [-18, 4], D3: [18, 4], D2: [52, -50] }, face: 180, mk: ['T2', 'H1', 'D4', 'D1'], mkc: YEL },
              { s: '둘째 탑', cast: '지반 융기', by: HP, mv: { T1: DT2[0], H2: DT2[1], D3: DT2[2], D2: DT2[3], T2: [-46, -8], H1: [-26, 6], D4: [26, 6], D1: [46, -8] }, face: 180, mk: ['T1', 'H2', 'D3', 'D2'], mkc: YEL },
              { s: '반복', cast: '영원한 고통', by: HP, mv: HOME2, mvAfter: true, face: 180, tint: FLASH, mk: [] },
              { s: '격노', cast: '자기 개념 붕괴', by: HP, mv: HOME2, face: 180, tint: DARK, mk: [] }
            ],
            roles: RL(),
            sw: { 3: '빛이 한쪽으로 셋 · 하나처럼 치우쳐 뻗기도 하니 출발부터 눈으로 따라감.', 4: '탑 한가운데까지 끝까지 들어가야 함.' },
            kp: ['안 맞은 넷 → 맞은 넷', '서쪽부터 정한 순서', '16초 안에 처치'] }
        ] }
    ]),
    GL: [
      ['구상', '무엇?', '바로 터지지 않고 나중에 발동. 옥타 = 산개 · 테트라 = 둘씩 · 디 = 넷씩.'],
      ['고르곤의 저주', '어떻게?', '눈 = 고르곤을 바라봐 석화 · 뱀독 = 붙어서 처치.'],
      ['술식 기술', '어떻게?', '게이지가 먼저 차는 쪽부터. 역행이면 반대로.'],
      ['개념 합성', '무엇과?', 'α + β = 바람 · α + γ = 물 · β + γ = 번개 · α + α = 불 정령.'],
      ['불사조', '왜?', '불 정령 + 비행 생물. 없으면 자기 개념 붕괴에서 전멸.']
    ],
    EV: [
      ['pd8s0', 12, '창세의 불꽃', 'aoe', null, 0, 2],
      ['pd8s0', 48, '불뱀 진격', 'tb', 'T1', 2, 2],
      ['pd8s0', 52, '불뱀 진격', 'tb', 'T2', 2, 4],
      ['pd8s1', 122, '폭염 파동', 'aoe', null, 0, 8],
      ['pd8s2', 184, '창세의 불꽃', 'aoe', null, 2, 4],
      ['pd8s1', 209, '난폭한 앞발질', 'big', null, 1, 3],
      ['pd8s2', 299, '불뱀 진격', 'tb', 'T1', null, 0],
      ['pd8s2', 302, '불뱀 진격', 'tb', 'T2', null, 0],
      ['pd8s3', 381, '불뱀 진격', 'tb', 'T1', 1, 4],
      ['pd8s3', 384, '불뱀 진격', 'tb', 'T2', 1, 4],
      ['pd8s3', 460, '창세의 불꽃', 'aoe', null, 3, 7],
      ['pd8s4', 1016, '영원한 불꽃', 'aoe', null, 0, 2],
      ['pd8s4', 1027, '폭군의 다크 홀리', 'tb', 'T1', 0, 4],
      ['pd8s4', 1089, '영원한 불꽃', 'aoe', null, 2, 5],
      ['pd8s4', 1102, '폭군의 다크 홀리', 'tb', 'T1', null, 0],
      ['pd8s5', 1171, '영원한 불꽃', 'aoe', null, null, 0],
      ['pd8s5', 1213, '영원한 불꽃', 'aoe', null, null, 0],
      ['pd8s5', 1226, '폭군의 다크 홀리', 'tb', 'T1', null, 0],
      ['pd8s6', 1302, '영원한 불꽃', 'aoe', null, null, 0],
      ['pd8s6', 1315, '폭군의 다크 홀리', 'tb', 'T1', null, 0],
      ['pd8s7', 1425, '영원한 고통', 'big', null, 2, 1],
      ['pd8s7', 1435, '지배자의 일격', 'big', null, 2, 3],
      ['pd8s7', 1454, '영원한 고통', 'big', null, 2, 6],
      ['pd8s7', 1464, '지배자의 일격', 'big', null, 2, 3],
      ['pd8s7', 1483, '영원한 고통', 'big', null, 2, 6]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '연옥편 영웅 4층 새로 씀(효월 레이드 · 최소 아이템 레벨 610 · 전반과 후반). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 884 마의 전당 판데모니움: 연옥편(영웅) 4 · 헤파이스토스(BNpcName 11399~11402) · 헤파이스토스의 환영(11405 · 11406) · 고르곤(11517) · 염령조(11403) · 염령사(11404) · 전반: 창세의 불꽃(7944) · 옥타플레어 구상(7914) · 테트라플레어 구상(7915 · 7916) · 디플레어 구상(7917) · 옥타플레어 발동(7918) · 테트라플레어 발동(7919) · 옥타플레어(791D) · 테트라플레어(791E) · 단불(7927) · 불뱀 진격(7945 · 7946) · 뱀꼬리 공격(7929) · 고르곤의 저주(791A) · 고르곤의 눈(792D) · 고르곤의 빛(792E) · 고르곤의 뱀독(792F) · 고르곤의 맹독(7930) · 고르곤의 침(7932) · 발도장(7109) · 난폭한 앞발질(7933 · 7934) · 융기(7935) · 치명적인 내려찍기(7936 · 7937) · 환영 창조(791C) · 불뱀 살포(791F · 7920) · 다중 화염 조작(7921 · 7922) · 불뱀 승천(7923~7926) · 맹렬한 발걸음(7938) · 불꽃 발자국(7939 · 793E) · 발구름 충격(7104 · 7106) · 발구름 파괴(7105 · 7107) · 후반: 영원한 불꽃(79DF) · 폭군의 다크 홀리(79DD · 79DE) · 술식 기술(79BB) · 강제 트리파이어(79BD) · 강제 디프리즈(79BE) · 강제 파이가(79BF) · 강제 파이라(79C0) · 마법 역행(79C2) · 폭군의 플레어(7A89 · 7A8A) · 재의 불길(79D7 · 79D8) · 메기도 플레임(79B9 · 7A8B) · 개념 지배(79AC) · 개념 변이(79AD~79AF) · 마법진 기동(79B6) · 마법진 파동(79B7) · 불사조 창조(79B5) · 자기 개념 붕괴(79BA · 79E4 · 7A86) · 만상의 잿더미(75ED) · 폭군의 파이가(75F0) · 폭발(79D5) · 폭군의 플레어 2(7A88) · 영원한 고통(7A22) · 지배자의 일격(79D9) · 지반 대융기(79DB) · 지반 융기(79DC).'
      + ' 자료: 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p8s) · 공개 모듈(BossmodReborn P8S1 · P8S2 장판 크기 · 넉백 거리) · 일본 공략(처리 순서 · 자리 그림).'
      + ' 확인 못 함: 징 자리(예시) · 신체 변이의 순서와 고르곤 · 불구덩이 · 발걸음 · 단불의 방향(때마다 다름 · 그림은 예시) · 전반 시간표(고르곤이 먼저 오는 갈래 기준 · 켄타우로스가 먼저면 앞부분 시각이 바뀜) · 고르곤의 빛은 한 사람 것만 그림 · 지배자의 일격 탑의 정확한 자리(가운데에서 뻗은 빛이 멈춘 곳 · 예시로 그림) · 단불 창조 2의 꺾임 방향과 안전 칸의 짝은 공략 그림 기준.'
      + ' 엔진 바람: 사람 머리 위 게이지 · 디버프 남은 시간 표시 · 파란 불이 선을 따라 달리는 모습 · 가운데에서 뻗어 나가는 빛.'
  });
})();
