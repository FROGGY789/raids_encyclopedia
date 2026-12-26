/* notes-dt-m11.js — 아르카디아 선수권: 헤비급 3 + 헤비급(영웅) 3 (더 타이런트)
 * 열쇠 arh3 · arhs3 · 페이즈 ar11n0~ar11n4 · ar11s0~ar11s5 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1072 · 1073 · BNpcName 14305~14307 · Action B3B6~B402 · B405~B463 · B7BA~B7ED 한글 이름 · 범위)
 *       · 영문 위키(일반 기술 설명 · 순서) · 공개 타임라인(cactbot r11n · r11s) · 공개 모듈(BossmodReborn M11N · M11S 크기 · 포탈 줄 자리 · 갈라진 무대 크기) · 한국 공략 시트(시각 · 자리 그림)
 * 지형: 한 변 40m 네모 → 절명격 뒤에는 20 × 40m 무대 둘(사이 10m 허공). 1m = 5. 바닥 그림은 '경기장 바닥' 유닛의 형태(넓게 · 갈라짐 · 서붕괴 · 동붕괴)로 바꿈.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain) · 날것 sq/gq 만 씀 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const TY = '더 타이런트', TYC = '#c0304a', SW = '검', AX = '도끼', SC1 = '낫', CO = '혜성', PT = '포탈', WH = '대소용돌이', FL = '경기장 바닥';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a', WHT = '#ffffff';
  const M = 5; // 1m
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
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
  // 여러 장면에 걸친 장판은 장면마다 하나씩(gq 장면 끝에 작아지며 사라지므로)
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d = c.d.flatMap(o => o && o.z && o.k !== 'warn' && !o.env && !o.hole && o.gq > o.sq && o.gq < 90 ? Array.from({ length: Math.min(o.gq, n) - o.sq + 1 }, (_, i) => Object.assign({}, o, { sq: o.sq + i, gq: o.sq + i })) : [o]); c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };

  // 사람이 보스 · 무기 · 돌 · 대소용돌이 몸을 뚫고 걷지 않게 돌아가는 길을 넣음 (LINK 뒤에 부름)
  const SEG = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y, q = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / L)) : 0; return Math.hypot(p[0] - a[0] - x * q, p[1] - a[1] - y * q); };
  const BY = (a, b, ob, W) => {
    const clear = (p, q, o) => SEG(o.p, p, q) >= Math.min(o.r, Math.hypot(p[0] - o.p[0], p[1] - o.p[1]) - 0.5, Math.hypot(q[0] - o.p[0], q[1] - o.p[1]) - 0.5);
    const arc = (p, q, o) => { const A = v => Math.atan2(v[0] - o.p[0], -(v[1] - o.p[1])), a0 = A(p); let da = A(q) - a0; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const mk = d => { const n = Math.max(2, Math.ceil(Math.abs(d) / 0.7)); return Array.from({ length: n - 1 }, (_, i) => { const g = a0 + d * (i + 1) / n; return [o.p[0] + Math.sin(g) * (o.r * 1.1 + 1), o.p[1] - Math.cos(g) * (o.r * 1.1 + 1)]; }); };
      const one = mk(da); return one.every(v => Math.abs(v[0]) < W - 3 && Math.abs(v[1]) < 97) ? one : mk(da > 0 ? da - Math.PI * 2 : da + Math.PI * 2); };
    let w = [a, b];
    for (let it = 0; it < 6; it++) { let hit = 0; for (let j = 0; j + 1 < w.length && !hit; j++) { const o = ob.find(x => !clear(w[j], w[j + 1], x)); if (o) { w.splice(j + 1, 0, ...arc(w[j], w[j + 1], o)); hit = 1; } } if (!hit) break; }
    for (let j = 1; j < w.length - 1;) { if (ob.every(o => clear(w[j - 1], w[j + 1], o))) w.splice(j, 1); else j++; }
    return w.length > 2 ? w.slice(1).map(v => v.map(r1)) : b; };
  const RND = PH => { PH.forEach(ph => ph.cards.forEach(c => { if (c.d.includes(NOF) && !c.d.some(o => o && o.arena && o.sq)) c.d.forEach(o => { if (o && (o.z === 'band' || o.z === 'cone' || o.z === 'c' || o.z === 'donut')) o.clip = 'plats'; }); /* 갈라진 무대: 장판도 무대 위에만 */ const U = {}, pos = S(c.start), W = (c.d.find(o => o && o.arena) || { w: 100 }).w;
    c.d.forEach(o => { if (o && typeof o.b === 'string' && !U[o.b] && Array.isArray(o.xy) && o.r >= 7 && o.b !== FL && !o.b.startsWith(PT)) U[o.b] = { xy: o.xy, r: o.r, sq: o.sq || 0, gq: o.gq || 99 }; });
    if (c.walkIn === undefined) c.walkIn = 'avoid';
    c.seq.forEach((s, i) => { const n = i + 1, ob = [];
      Object.entries(U).forEach(([k, u]) => { const v = s.bm && s.bm[k], q = v && LAST(v.to || v); if (Array.isArray(q)) u.xy = q; if (u.sq <= n && n < u.gq) ob.push({ p: u.xy, r: u.r + 5 }); });
      if (s.mv) { const m2 = {}; Object.entries(s.mv).forEach(([r, v]) => { const a = pos[r]; m2[r] = !a || Array.isArray(v[0]) ? v : BY(a, v, ob, W); pos[r] = LAST(v); }); s.mv = m2; }
      [].concat(s.kb || []).forEach(k => (k.who || R8).forEach(r => { const p = pos[r]; if (!p) return; const f = k.from, l = Math.hypot(p[0] - f[0], p[1] - f[1]) || 1; pos[r] = [p[0] + (p[0] - f[0]) / l * k.d, p[1] + (p[1] - f[1]) / l * k.d]; }));
    }); })); return PH; };

  /* ---- 바닥 · 보스 · 징 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false }, SP = { arena: 'rect', w: 125, h: 100, rail: false };
  // 징(한국 파티): A~D = 북동남서 10m · 1~4 = 북서부터 시계 방향 대각
  const MKS = [{ m: 'A', xy: [0, -50] }, { m: 'B', xy: [50, 0] }, { m: 'C', xy: [0, 50] }, { m: 'D', xy: [-50, 0] }, { m: '1', xy: [-80, -62] }, { m: '2', xy: [80, -62] }, { m: '3', xy: [80, 62] }, { m: '4', xy: [-80, 62] }];
  const D0 = (o = {}) => [SQ, Object.assign({ b: TY, xy: C0, r: 11, c: TYC }, o), { b: FL, xy: C0, r: 20, c: '#c9ab7c', md: '네모', nl: 1 }, ...MKS];
  // 갈라진 무대(가운데 폭 50은 허공)
  //   넓게 = 처음에는 네모 무대, 둘째 장면에 반쪽씩 5m 밖으로 밀려나며 갈라짐 · 서붕괴 = 동쪽만 남은 채 시작해 첫 장면에 무대가 돌아옴 · 들기 = 둘 다 있다가 lf 장면에 서쪽 무대가 뽑혀 올라감
  const ISL = (x, o = {}) => Object.assign({ plat: 'box', xy: [x * 75, 0], w: 100, d: 200, h: 0.4, c: '#c9ab7c' }, o), NOF = { arena: 'none', w: 125, h: 100 };
  const DW = (fl = '갈라짐', o = {}, lf) => [...(fl === '넓게' ? [SQ, Object.assign({}, NOF, { sq: 2, old: 'gone', dl: 0 }), ...[-1, 1].map(x => ISL(x, { sq: 2, in: 'slide', dir: x < 0 ? 90 : 270, dist: 25 }))]
    : fl === '서붕괴' ? [NOF, Object.assign({}, SQ, { sq: 1, c: '#c9ab7c' }), ISL(1, { gq: 1, out: 'fade' })] : [NOF, ISL(-1, lf ? { gq: lf, out: 'lift' } : {}), ISL(1)]),
    Object.assign({ b: TY, xy: C0, r: 11, c: TYC, md: '야수' }, o), ...(fl === '넓게' ? [{ b: FL, xy: C0, r: 20, c: '#c9ab7c', md: '네모', nl: 1, gq: 2, til: 0, out: 'fade' }] : fl === '서붕괴' ? [{ b: FL, xy: C0, r: 20, c: '#c9ab7c', md: '네모', nl: 1, sq: 1, dl: 0.85 }] : []), ...MKS];
  const YA = { md: '야수' }, FM = f => ({ [TY]: f });
  const HOME = { T1: [0, -28], T2: [22, -20], D1: [-22, 18], D2: [22, 18], H1: [-36, 38], H2: [36, 38], D3: [-13, 48], D4: [13, 48] };

  /* ---- 그림 도우미 ---- */
  const WCOLR = { [SW]: '#c8b070', [AX]: '#d0a040', [SC1]: '#a8b0c0' };
  const WPN = (n, p, sq, gq, o = {}) => Object.assign({ b: n, xy: p, r: 10, c: WCOLR[n.split('#')[0]], md: '무기' }, sq ? { sq } : {}, gq ? { gq, out: 'fade', nh: 1 } : {}, o);
  const PORT = (i, p, sq, gq, md = '불', o = {}) => Object.assign({ b: NM(PT, i), xy: p, r: 8, c: md === '불' ? '#ff7a2a' : '#c8d8ff', md, nl: i ? 1 : 0 }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, o);
  const ROCK = (i, p, sq, gq, o = {}) => Object.assign({ b: NM(CO, i), xy: p, r: 9, c: '#8a5a48', md: '돌', nl: i ? 1 : 0 }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, o);
  const WHL = (i, p, sq, gq) => Object.assign({ b: NM(WH, i), xy: p, r: 9, c: '#7ad0c0', md: '바람', nl: i ? 1 : 0, sq }, gq ? { gq, out: 'fade' } : {});
  const WHZ = (p, sq, gq, r = 20) => ZC(p, r, sq, 'bad', gq, { c: '#b8326a', fall: 0 }); // 닿으면 안 되는 바람(영웅 4m · 일반 5m)
  const HD = (a, b) => (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI + 360) % 360; // a 에서 b 를 보는 방향
  // 십자(검): 한가운데 p · 보는 방향 h · 폭 10m
  const XR = (p, h, sq, k = 'bad', gq = sq) => [0, 90].map(q => BQ(P(h + q, 280, p), P(h + q + 180, 280, p), 50, sq, k, gq));
  const DNT = (p, sq, k = 'bad', gq = sq) => DN(p, 25, 300, sq, k, gq);
  const CIR = (pts, r, sq, k = 'bad', gq = sq, o = {}) => pts.map(p => ZC(p, r, sq, k, gq, o));
  const TWR = (pts, a, b, c = '#ffd860') => [...pts.map(p => ZC(p, 20, a, 'buf', b - 1, { c, fall: 0 })), ...pts.map(p => ZC(p, 20, b, 'buf', b, { c }))];
  const RAY = (a, to, w, sq, k = 'bad', gq = sq, o = {}) => { const L = Math.hypot(to[0] - a[0], to[1] - a[1]) || 1; return BQ(a, [r1(a[0] + (to[0] - a[0]) / L * 300), r1(a[1] + (to[1] - a[1]) / L * 300)], w, sq, k, gq, o); };
  const WLN = (a, b, sq, gq) => BQ(a, b, 4, sq, 'buf', gq, { c: WHT, fall: 0 }); // 흰 선(곧 터질 자리)

  /* ---- 공통 자리 ---- */
  const S8 = [[-7, -13], [7, -13], [-19, -5], [19, -5], [-7, 2], [7, 2], [-13, 14], [13, 14]], SC = (c, f = 1, o = R8) => GO(o, S8.map(p => [r1(c[0] + p[0] * f), r1(c[1] + p[1] * f)]));
  const SQ4 = [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]], G4 = (list, c, f = 1) => GO(list, SQ4.map(p => [r1(c[0] + p[0] * f), r1(c[1] + p[1] * f)]));
  const G1 = ['T1', 'H1', 'D1', 'D3'], G2 = ['T2', 'H2', 'D2', 'D4'];
  const TWO = (a, c) => ({ [a[0]]: [r1(c[0] - 6), c[1]], [a[1]]: [r1(c[0] + 6), c[1]] }), TWOV = (a, c) => ({ [a[0]]: [c[0], r1(c[1] - 6)], [a[1]]: [c[0], r1(c[1] + 6)] });
  const A8 = { T1: 0, H2: 90, T2: 180, H1: 270, D4: 45, D2: 135, D1: 225, D3: 315 }, CLK = (d, rot = 0, c = C0) => Object.fromEntries(Object.entries(A8).map(([k, a]) => [k, P(a + rot, d, c)]));
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  const LEAP = p => ({ [TY]: { to: p, leap: 1 } });
  // 네 명씩 두 줄(검): 도착한 머리에서 7시 · 5시
  const HLF = (p, h, d0 = 47) => { const f = (list, q) => { const u = [Math.sin(rad(q)), -Math.cos(rad(q))], n = [-u[1], u[0]]; return GO(list, [[d0, -6], [d0, 6], [d0 + 12, -6], [d0 + 12, 6]].map(([a, b]) => [r1(p[0] + u[0] * a + n[0] * b), r1(p[1] + u[1] * a + n[1] * b)])); }; return S(f(G1, h + 225), f(G2, h + 135)); };
  const KBG = (from, d, who) => ({ from, d, who, arrow: true });
  // 지배의 검: 폭 10m 직선 여섯 (선이 없는 쪽 = 남쪽일 때)
  const EXL = [[[-75, -100], [-75, 100]], [[0, -100], [0, 100]], [[75, -100], [75, 100]], [[-100, -75], [100, -75]], [[-140, -140], [140, 140]], [[140, -140], [-140, 140]]];
  const EXP = (sq, k = 'bad', gq = sq) => EXL.map(l => BQ(l[0], l[1], 50, sq, k, gq)), EXW = (sq, gq) => EXL.map(l => BQ(l[0], l[1], 4, sq, 'buf', gq, { c: WHT, fall: 0 }));
  const EXS = S(TWOV(['T1', 'D1'], [-46, 0]), TWOV(['T2', 'D2'], [46, 0]), TWO(['H1', 'D3'], [-38, 91]), TWO(['H2', 'D4'], [38, 91]));
  // 무기 셋 자리(예시) · 여섯 자리(예시: 3번째부터 동 → 남 → 서 → 북)
  const W3 = { [SW]: [-38, -45], [AX]: [50, -22], [SC1]: [-28, 43] };
  const W6 = [[SW, [-24, 50]], [SC1, [-56, -32]], [AX, [60, 0]], [SW + '#2', [0, 60]], [AX + '#2', [-60, 0]], [SC1 + '#2', [0, -60]]];
  // 아르카디아 파괴: 폭 40m 판이 비스듬히 내려침 → 한 모서리만 남음(서쪽 무대를 던질 때 남동쪽)
  const AVL = [[-61, 38], [199, -112]], SAFE8 = { T1: [59, 94], D1: [73, 94], H1: [87, 94], D3: [101, 94], T2: [80, 82], D2: [94, 82], H2: [107, 82], D4: [101, 70] };
  const SRCS = savage => [
    ['한섭 게임 데이터 · Action / BNpcName / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 콘텐츠 이름'],
    ['영문 위키(consolegameswiki) · AAC Heavyweight M3' + (savage ? ' (Savage)' : ''), 'https://ffxiv.consolegameswiki.com/wiki/AAC_Heavyweight_M3' + (savage ? '_(Savage)' : ''), savage ? '콘텐츠 정보' : '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r11s' : 'r11n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r11s' : 'r11n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M11STheTyrant' : 'M11NTheTyrant'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 포탈 줄 자리 · 갈라진 무대 크기'],
    ...(savage ? [['한국 공략 시트 · 헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 8178 글)', 'https://www.inven.co.kr/board/ff14/4338/8178', '한국 파티 징 · 자리 그림 · 처리 순서 · 시각'], ['인벤 팁과 노하우 8183 글 · 헤비급(영웅) 요령', 'https://www.inven.co.kr/board/ff14/4338/8183', '무기 여섯 도는 방향 · 회전화염 인원']] : [])
  ];

  /* =========================== 일반 =========================== */
  const V60 = k => CLK(60, 22.5 * k), VAL = o => Object.values(o);
  const N4 = [[34, -34], [-34, 34], [-66, -66], [66, 66]], N4B = [[-34, -34], [34, 34], [66, -66], [-66, 66]];
  const COR = S({ T1: [-76, -76], D3: [-86, -86] }, { T2: [76, 76], D2: [86, 86] }, { H1: [-76, 76], D1: [-86, 86] }, { H2: [76, -76], D4: [86, -86] });
  const KBS = S({ D3: P(256, 36), H1: P(284, 36), T1: P(310, 48), D1: P(230, 48) }, { D4: P(104, 36), H2: P(76, 36), T2: P(50, 48), D2: P(130, 48) });
  const TW4 = [[-78, -53], [78, -53], [78, 53], [-78, 53]];

  const NR = { T1: [-11, -33], T2: [1, -32], D1: [-44, 14], D2: [44, 14], D3: [-90, 58], D4: [90, 58], H1: [-31, 76], H2: [31, 76] }, NR6 = Object.fromEntries(Object.entries(NR).filter(([k]) => k[0] !== 'T'));
  // 강풍(일반): 대소용돌이 둘에서 45도 부채꼴 넷씩 · t = 0 먼저, 1 나중
  const GUST = (t, sq, k = 'bad') => [0, 1, 2, 3].flatMap(i => [CN(W6[5][1], (t ? 67.5 : 22.5) + 90 * i, 45, sq, k), CN(W6[3][1], (t ? 22.5 : 67.5) + 90 * i, 45, sq, k)]);
  const GEAST = GO(['T1', 'D1', 'T2', 'D2', 'H1', 'D3', 'H2', 'D4'], [[18, -6], [16, -18], [18, 6], [16, 18], [30, -6], [28, -19], [30, 6], [28, 19]]);
  // 챔피언 메테오: 발밑 원과 포탈 줄(예시: 서쪽 바깥 줄 · 동쪽 안쪽 줄)
  const CMA = [[-90, -40], [-60, 40], [60, -40], [95, 40]], CMB = [[-100, 10], [-48, -30], [112, -30], [46, 20]], MLN = (sq, k = 'bad') => [-105, 55].map(x => BQ([x, -100], [x, 100], 50, sq, k));
  const CM1 = { T1: [-60, -20], H1: [-60, 40], D1: [-90, -40], D3: [-90, 10], T2: [60, 10], H2: [95, 40], D2: [60, -40], D4: [95, -20] };
  const CM2 = { T1: [-36, -10], H1: [-84, -3], D1: [-48, -30], D3: [-100, 10], T2: [62, 2], H2: [100, -2], D2: [46, 20], D4: [112, -30] };
  const CM3 = { T1: [-40, 12], H1: [-64, 46], D1: [-60, 20], D3: [-42, 40], T2: [92, 14], H2: [116, 24], D2: [93, 42], D4: [112, 50] };
  const FF8 = { T1: [-70, -30], H1: [-96, -20], D1: [-88, -46], D3: [-113, -36], T2: [70, 30], H2: [96, 20], D2: [88, 46], D4: [113, 36] };
  const AV1 = { T1: [-64, -62], D1: [-64, -44], H1: [-84, -53], T2: [60, 2], D2: [100, 2], D3: [60, -32], D4: [102, -30], H2: [78, 28] };
  const AV2 = { T1: P(75, 19, TW4[0]), D1: P(105, 19, TW4[0]), H1: [-70, -53], H2: [78, 43] };

  H.add({
    key: 'arh3', raid: '아르카디아 선수권: 헤비급 3', en: ['aac heavyweight m3', 'm11n', 'r11n'], names: ['아르카디아 선수권: 헤비급 3', '헤비급 3층'], lv: 100,
    BC: { [TY]: TYC, [CO]: '#8a5a48', [WH]: '#7ad0c0', [SW]: WCOLR[SW], [AX]: WCOLR[AX], [SC1]: WCOLR[SC1], [PT]: '#ff7a2a' },
    ov: { title: '한눈에 보는 헤비급 3', one: '더 타이런트. 손에 든 무기를 보고 피하는 레이드',
      lines: ['**낫** = 붙기 · **도끼** = 멀리', '**검** = 십자 사이 대각선', '**쌍둥이별** = 돌 뒤의 돌', '**갈라진 무대** = 포탈 없는 줄'],
      wipe: '무대 밖 · 부서지는 무대',
      text: '한 변 40m 네모 무대 · 밖으로 떨어지면 사망. 무기 강격 → 혜성우 → 무기 공습 → 지배의 검무 → 맹공습과 강풍 → 메테오 레인(탑 · 돌) → 절명격으로 무대가 둘로 갈라짐 → 넉백 탑과 아르카디아 파괴 → 무대 복구 뒤 심장파열격과 앞의 기술을 섞어 되풀이.',
      flow: [['무기', '강격 · 공습 · 맹공습', '낫 붙기 · 도끼 멀리', '#c8b070'], ['돌', '메테오 레인 · 쌍둥이별', '돌 뒤의 돌', '#8a5a48'], ['두 무대', '챔피언 메테오 · 넉백 탑', '포탈 없는 줄', TYC], ['마무리', '심장파열격 · 화염 기류', '모두 탑 안', ORA]] },
    PH: RND(LINK(FIX([
      { id: 'ar11n0', name: '무기 생성', color: '#c8b070',
        wake: '한 변 40m 네모 무대 · 밖으로 떨어지면 사망.',
        cards: [
          { h: '준비 · 추천 징 · 아르카디아의 제왕 = 전체 피해', en: 'Waymarks · Crown of Arcadia', cast: '아르카디아의 제왕',
            d: [...D0()],
            cap: '추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 아르카디아의 제왕 = 전체 피해(갈라진 무대를 원래대로 되돌리는 역할도 함)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 대각(예시): 무대 끝은 떨어지면 사망.',
              '[아르카디아의 제왕] 피할 수 없는 전체 피해: 가볍게 회복하고 넘김.'
            ],
            seq: [
              { s: '추천 징', mv: CLK(52), face: 'T1' },
              { s: '전체 피해', cast: '아르카디아의 제왕', by: TY, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['무대 밖 = 사망'] },

          { h: '무기 생성: 강격 = 낫이면 붙기 · 도끼면 멀리', en: 'Draw Steel · Smashdown (Scythe / Axe)', cast: '무기 생성: 강격',
            d: [...D0(), DNT(C0, 1, 'warn'), DNT(C0, 2), ZC(C0, 40, 3, 'warn'), ZC(C0, 40, 4)],
            cap: '무기 강격(낫) = 보스 둘레 5m만 안전 · 무기 강격(도끼) = 보스 둘레 8m가 위험 · 장판은 터지기 약 3초 전에만 보임 · 나오는 순서는 예시',
            start: 0,
            steps: [
              '[무기 생성: 강격] 낫을 만들면(예시): 보스 발밑으로 바짝 붙음.',
              '[무기 강격] 보스 둘레 5m 밖이 모두 터짐: 안쪽에서 무사.',
              '[무기 생성: 강격] 도끼를 만들면: 보스에게서 8m 넘게 물러남.',
              '[무기 강격] 보스 둘레가 터짐: 바깥에서 무사.'
            ],
            seq: [
              { s: '낫 = 붙기', cast: '무기 생성: 강격', by: TY, form: FM(SC1), mv: CLK(18.5), face: 'T1', mk: [] },
              { s: '낫 공격', cast: '무기 강격', by: TY, face: 'T1' },
              { s: '도끼 = 멀리', cast: '무기 생성: 강격', by: TY, form: FM(AX), mv: CLK(56), face: 'T1' },
              { s: '도끼 공격', cast: '무기 강격', by: TY, face: 'T1' }
            ],
            roles: RL(), sw: { 0: '무기를 만드는 데 6초쯤 걸리고 장판은 늦게 나옴 → 손에 든 무기를 보고 먼저 움직임.' },
            kp: ['낫 = 붙기', '도끼 = 멀리'] },

          { h: '혜성우 = 세 번 따라오는 원 → 검은 십자 사이로', en: 'Void Stardust · Smashdown (Sword)', cast: '혜성우',
            d: [...D0(), ...SPZ(V60(0), 20, 1, PUR, 'warn'), ...SPZ(V60(0), 20, 2, PUR), ...CIR(VAL(V60(0)), 20, 2, 'warn'), ...SPZ(V60(1), 20, 3, PUR), ...CIR(VAL(V60(0)), 20, 3), ...CIR(VAL(V60(1)), 20, 3, 'warn'), ...SPZ(V60(2), 20, 4, PUR), ...CIR(VAL(V60(1)), 20, 4), ...XR(C0, 0, 5, 'warn'), ...XR(C0, 0, 6)],
            cap: '혜성우 = 모두에게 반지름 4m 원이 세 번 · 맞은 자리에 같은 크기의 원이 한 번 더(소혜성) · 무기 강격(검) = 보스가 보는 쪽 기준 폭 10m 십자',
            start: 0,
            steps: [
              '[혜성우] 모두에게 원이 하나씩: 서로 닿지 않게 둥글게 흩어짐.',
              '[혜성] 첫 원이 터지고 발밑에 새 원이 남음: 모두 같은 방향으로 한 걸음.',
              '[소혜성] 남은 원이 터지는 사이 둘째 원: 또 한 걸음.',
              '[혜성] 셋째 원까지 받음: 다시 한 걸음 옮기고 보스를 봄.',
              '[무기 생성: 강격] 검을 만들면: 보스가 보는 쪽의 대각선 칸으로.',
              '[무기 강격] 앞뒤 양옆 십자가 터짐: 대각선에서 무사.'
            ],
            seq: [
              { s: '흩어짐', cast: '혜성우', by: TY, form: FM(''), mv: V60(0), face: 0, mk: R8, mkc: PUR },
              { s: '첫 원', cast: '혜성', by: TY, face: 0 },
              { s: '둘째 원', cast: '소혜성', by: TY, mv: V60(1), face: 0 },
              { s: '셋째 원', cast: '혜성', by: TY, mv: V60(2), face: 0 },
              { s: '검 = 대각선', cast: '무기 생성: 강격', by: TY, form: FM(SW), mv: S(TWO(['T1', 'D3'], [-46, -46]), TWO(['T2', 'D4'], [46, -46]), TWO(['H1', 'D1'], [-46, 46]), TWO(['H2', 'D2'], [46, 46])), face: 0, mk: [] },
              { s: '십자', cast: '무기 강격', by: TY, face: 0 }
            ],
            roles: RL(), sw: { 1: '제자리에 서 있으면 남은 원에 한 번 더 맞음 → 4m 넘게 옮김.' },
            kp: ['같은 방향으로 한 걸음', '검 = 대각선'] },

          { h: '무기 트로피 → 무기 공습: 줄로 이어진 순서대로 세 무기', en: 'Trophy Weapons · Assault Evolved', cast: '무기 공습',
            d: [...D0(), WPN(SC1, W3[SC1], 1, 3), WPN(SW, W3[SW], 1, 4), WPN(AX, W3[AX], 1, 5), TE(TY, SC1, C0, W3[SC1], 2, 2), TE(SC1, SW, W3[SC1], W3[SW], 2, 2), TE(SW, AX, W3[SW], W3[AX], 2, 3),
              DNT(W3[SC1], 2, 'warn'), DNT(W3[SC1], 3), ...XR(W3[SW], HD(W3[SC1], W3[SW]), 3, 'warn'), ...XR(W3[SW], HD(W3[SC1], W3[SW]), 4), ZC(W3[AX], 40, 4, 'warn'), ZC(W3[AX], 40, 5)],
            cap: '무기 공습 = 보스와 줄로 이어진 무기부터 차례로 뛰어가 그 무기의 공격(약 4초 간격) · 검의 십자는 도착해서 보는 쪽이 기준 · 무기의 자리와 순서는 예시 · 두 번 이어짐',
            start: 0,
            steps: [
              '[무기 트로피] 검 · 도끼 · 낫이 하나씩 바닥에 꽂힘: 세 자리를 눈에 익힘.',
              '[무기 공습] 보스와 줄로 이어진 무기가 첫째(예시 낫): 그 무기 곁으로.',
              '[무기 공습] 낫으로 뛰어가 둘레 5m 밖이 터짐: 낫 곁에서 무사.',
              '[무기 공습] 다음은 검(예시): 도착한 방향의 대각선 칸에서 무사.',
              '[무기 공습] 마지막은 도끼(예시): 도끼에서 8m 넘게 떨어짐.'
            ],
            seq: [
              { s: '무기 셋', cast: '무기 트로피', by: TY, form: FM(''), mv: SC([4, 34], 1), face: 0, mk: [], bm: { [TY]: C0 } },
              { s: '낫 곁으로', cast: '무기 공습', by: TY, mv: CLK(18.5, 0, W3[SC1]), face: HD(C0, W3[SC1]) },
              { s: '낫', cast: '무기 공습', by: TY, form: FM(SC1), bm: LEAP(W3[SC1]), face: HD(C0, W3[SC1]) },
              { s: '검', cast: '무기 공습', by: TY, form: FM(SW), bm: LEAP(W3[SW]), mv: SC(P(HD(W3[SC1], W3[SW]) + 135, 70, W3[SW]), 0.8), face: HD(W3[SC1], W3[SW]) },
              { s: '도끼', cast: '무기 공습', by: TY, form: FM(AX), bm: LEAP(W3[AX]), mv: SC([-14, 14], 0.9), face: HD(W3[SW], W3[AX]) }
            ],
            roles: RL(), kp: ['줄 순서', '검 = 도착한 방향'] }
        ] },

      { id: 'ar11n1', name: '지배의 검', color: '#d0a040',
        wake: '2분 13초쯤부터 · 전체 피해 여덟 번이 이어짐.',
        cards: [
          { h: '지배의 검무 = 여덟 번 전체 피해 → 흰 선 사이 큰 세모', en: 'Dance of Domination · Explosion', cast: '지배의 검무',
            d: [...D0({ xy: W3[AX] }), ...EXW(2, 3), ...EXP(3, 'warn'), ...EXP(4)],
            cap: '무기 생성: 지배의 검 → 지배의 검무 = 전체 피해 여덟 번 · 바닥에 흰 선 여섯이 남고 폭 10m로 터짐(폭발) → 선이 비어 있는 큰 세모 가운데 · 선의 방향은 예시(빈 쪽이 남쪽)',
            start: 0,
            steps: [
              '[무기 생성: 지배의 검] 가장 큰 검을 만듦: 회복과 경감을 준비.',
              '[지배의 검무] 전체 피해가 여덟 번 이어지고 바닥에 흰 선이 남음: 선이 없는 쪽을 찾음.',
              '[폭발] 선마다 폭 10m로 터질 준비: 큰 세모의 가운데로.',
              '[폭발] 선이 모두 터짐: 세모 안에서 무사.'
            ],
            seq: [
              { s: '큰 검', cast: '무기 생성: 지배의 검', by: TY, form: FM(SW), bm: { [TY]: C0 }, mv: HOME, face: 'T1', mk: [] },
              { s: '여덟 번', cast: '지배의 검무', by: TY, face: 'T1', hits: { n: 8 }, tint: FLASH },
              { s: '세모 안으로', cast: '폭발', by: TY, mv: EXS, face: 0 },
              { s: '폭발', cast: '폭발', by: TY, face: 0 }
            ],
            roles: [['서쪽 세모', '경감'], ['동쪽 세모', '경감'], ['남쪽 왼편', '광역 치유'], ['남쪽 오른편', '광역 치유'], ['서쪽 세모', ''], ['동쪽 세모', ''], ['남쪽 왼편', ''], ['남쪽 오른편', '']],
            sw: { 2: '가로선이 하나뿐이라 그 맞은편 끝이 가장 넓음 → 붐비면 그쪽으로.' },
            kp: ['여덟 번 회복', '선 없는 쪽'] },

          { h: '무기 생성: 맹격 = 탱커 둘 나눠 맞기 · 나머지 산개', en: 'Raw Steel Trophy · Raw Steel · Impact', cast: '무기 맹격',
            d: [...D0(), ON('T2', NR.T2, 30, 1, 'warn', 1), ON('T2', NR.T2, 30, 2, 'buf', 2, { c: GRN }), ...SPZ(NR6, 30, 1, ORA, 'warn'), ...SPZ(NR6, 30, 2)],
            cap: '무기 맹격 = 적개심 2위 탱커에게 반지름 6m · 탱커 둘이 나눠 맞음 · 동시에 충격 = 나머지 여섯 명에게 반지름 6m',
            start: 0,
            steps: [
              '[무기 생성: 맹격] 도끼를 만들면: 탱커 둘은 북쪽에 모이고 나머지 여섯 명은 흩어짐.',
              '[무기 맹격] 탱커 둘이 나눠 맞고 나머지는 저마다 하나씩: 원끼리 닿지 않게.'
            ],
            seq: [
              { s: '탱커 모임 · 산개', cast: '무기 생성: 맹격', by: TY, form: FM(AX), mv: NR, face: 0, mk: ['T2'], mkc: TBC },
              { s: '한꺼번에', cast: '무기 맹격', by: TY, face: 0, hits: { n: 1 }, mk: ['T2'], mkc: GRN }
            ],
            roles: [['T2와 모임', '방어 기술'], ['T1과 모임', '방어 기술'], ['남쪽', '광역 치유'], ['남쪽', '광역 치유'], ['서쪽', ''], ['동쪽', ''], ['남서쪽', ''], ['남동쪽', '']],
            kp: ['탱커 = 같이', '나머지 = 따로'] },

          { h: '대소용돌이 = 체력 1 → 무기 여섯이 나온 순서대로', en: 'Charybdistopia · Ultimate Trophy Weapons · Assault Apex', cast: '무기 맹공습',
            d: [...D0(), WPN(SW, W6[0][1], 2, 3, { dl: 0.05 }), WPN(SC1, W6[1][1], 2, 4, { dl: 0.2 }), WPN(AX, W6[2][1], 2, 5, { dl: 0.35 }), ...[3, 4, 5].map(i => WPN(W6[i][0], W6[i][1], 2, 0, { dl: 0.05 + i * 0.15 })),
              ...XR(W6[0][1], HD(C0, W6[0][1]), 2, 'warn'), ...XR(W6[0][1], HD(C0, W6[0][1]), 3), DNT(W6[1][1], 3, 'warn'), DNT(W6[1][1], 4), ZC(W6[2][1], 40, 4, 'warn'), ZC(W6[2][1], 40, 5)],
            cap: '폭군의 대소용돌이 = 모두 체력 1 · 궁극의 무기 트로피 = 무기 여섯이 하나씩 나타남(줄 없음) → 무기 맹공습 = 나온 순서대로 뛰어감 · 자리와 순서는 예시',
            start: 0,
            steps: [
              '[폭군의 대소용돌이] 모두 체력이 1이 됨: 얼른 광역 회복.',
              '[궁극의 무기 트로피] 무기가 하나씩 여섯 개까지 나타남: 처음 셋의 순서를 기억(예시 검 → 낫 → 도끼).',
              '[무기 맹공습] 첫째 검: 도착한 방향의 대각선 칸.',
              '[무기 맹공습] 둘째 낫: 낫 곁으로 바짝.',
              '[무기 맹공습] 셋째 도끼: 8m 넘게 떨어짐.'
            ],
            seq: [
              { s: '체력 1', cast: '폭군의 대소용돌이', by: TY, form: FM(''), mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '순서 기억', cast: '궁극의 무기 트로피', by: TY, mv: SC([-37, -12], 0.62), face: HD(C0, W6[0][1]) },
              { s: '검', cast: '무기 맹공습', by: TY, form: FM(SW), bm: LEAP(W6[0][1]), face: HD(C0, W6[0][1]) },
              { s: '낫', cast: '무기 맹공습', by: TY, form: FM(SC1), bm: LEAP(W6[1][1]), mv: CLK(18.5, 0, W6[1][1]), face: HD(W6[0][1], W6[1][1]) },
              { s: '도끼', cast: '무기 맹공습', by: TY, form: FM(AX), bm: LEAP(W6[2][1]), mv: SC([-10, -12], 0.8), face: HD(W6[1][1], W6[2][1]) }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '이번에는 줄이 없음 → 셋만 외우고 나머지는 움직이면서 봄.' },
            kp: ['나온 순서대로', '체력 1 → 회복'] },

          { h: '맹공습 뒤 셋 → 대소용돌이 둘의 강풍: 터진 칸으로', en: 'Assault Apex · Powerful Gust', cast: '무기 맹공습',
            d: [...D0({ xy: W6[2][1] }), ...[3, 4, 5].map(i => WPN(W6[i][0], W6[i][1], 0, i - 1)), ...XR(W6[3][1], HD(W6[2][1], W6[3][1]), 1, 'warn'), ...XR(W6[3][1], HD(W6[2][1], W6[3][1]), 2), ZC(W6[4][1], 40, 2, 'warn'), ZC(W6[4][1], 40, 3), DNT(W6[5][1], 3, 'warn'), DNT(W6[5][1], 4),
              WHL(0, W6[3][1], 3, 7), WHL(1, W6[5][1], 5, 7), WHZ(W6[3][1], 3, 7, 25), WHZ(W6[5][1], 5, 7, 25),
              ...GUST(0, 5, 'warn'), ...GUST(0, 6), ...GUST(1, 6, 'warn'), ...GUST(1, 7)],
            cap: '바람이 감도는 무기 둘은 공격한 자리에 대소용돌이를 남김(닿으면 피해) → 강풍 = 대소용돌이마다 45도 부채꼴 넷씩, 두 번에 걸쳐 온 무대를 덮음 · 어느 무기에 바람이 도는지는 예시',
            start: 0,
            steps: [
              '[무기 맹공습] 넷째 검이 남쪽(예시): 대각선 칸인 가운데로 모임.',
              '[무기 맹공습] 검의 십자가 터짐: 다음 도끼의 반대쪽으로 조금 비켜섬.',
              '[무기 맹공습] 검이 있던 자리에 대소용돌이가 남고 도끼가 터짐: 둘 다 멀리.',
              '[무기 맹공습] 마지막 낫은 북쪽(예시): 낫 곁으로 바짝.',
              '[강풍] 대소용돌이 둘이 부채꼴을 예고: 비어 있는 동쪽 칸으로.',
              '[강풍] 첫 부채꼴이 터짐: 다음에 덮일 자리가 바로 보임.',
              '[강풍] 방금 터진 서쪽 칸으로 옮김: 둘째 부채꼴을 피함.'
            ],
            seq: [
              { s: '검 예고', cast: '무기 맹공습', by: TY, mv: SC([0, -6], 0.8), face: HD(W6[2][1], W6[3][1]), mk: [] },
              { s: '검', cast: '무기 맹공습', by: TY, form: FM(SW), bm: LEAP(W6[3][1]), face: HD(W6[2][1], W6[3][1]) },
              { s: '도끼', cast: '무기 맹공습', by: TY, form: FM(AX), bm: LEAP(W6[4][1]), mv: SC([10, -18], 0.9), face: HD(W6[3][1], W6[4][1]) },
              { s: '낫', cast: '무기 맹공습', by: TY, form: FM(SC1), bm: LEAP(W6[5][1]), mv: CLK(18.5, 0, W6[5][1]), face: HD(W6[4][1], W6[5][1]) },
              { s: '빈 칸으로', cast: '강풍', by: WH, form: FM(''), bm: LEAP(C0), mv: GEAST, face: 0 },
              { s: '첫 부채꼴', cast: '강풍', by: WH, face: 0 },
              { s: '옆 칸으로', cast: '강풍', by: WH, mv: MAP(GEAST, p => [-p[0], p[1]]), face: 0 }
            ],
            roles: RL(), kp: ['대소용돌이 = 닿지 않기', '터진 칸으로'] },

          { h: '불멸의 지배자 → 유일무이 = 아주 큰 전체 피해', en: 'Immortal Reign · One and Only', cast: '유일무이',
            d: [...D0()],
            cap: '불멸의 지배자 = 보스의 모습이 바뀜(피해 없음) · 유일무이 = 시전이 긴 큰 전체 피해',
            start: 0,
            steps: [
              '[불멸의 지배자] 갈기와 꼬리가 돋고 기운이 타오름: 피해는 없음.',
              '[유일무이] 시전 8초짜리 큰 전체 피해: 경감을 겹치고 바로 회복.'
            ],
            seq: [
              { s: '모습이 바뀜', cast: '불멸의 지배자', by: TY, form: FM('야수'), mv: HOME, face: 'T1', mk: [] },
              { s: '큰 전체 피해', cast: '유일무이', by: TY, face: 'T1', tint: { c: '#ff6a70', a: 0.2 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['경감 겹치기'] }
        ] },

      { id: 'ar11n2', name: '메테오', color: '#8a5a48',
        wake: '4분 21초쯤 메테오 레인 · 탑에 떨어진 혜성이 돌로 남음.',
        cards: [
          { h: '메테오 레인 = 탑 넷에 한 명씩 → 필멸선은 탱커가', en: 'Meteorain · Cosmic Kiss · Foregone Fatality · Massive Meteor', cast: '메테오 레인',
            d: [...D0(YA), ...TWR(N4, 1, 2), ...N4.map((p, i) => ROCK(i, p, 3)), PORT(0, [0, -104], 3), PORT(1, [0, 104], 3), TE(PT, CO, [0, -104], N4[0], 3, 3, TBC), TE(PT + '#2', CO + '#2', [0, 104], N4[1], 3, 3, TBC), TE(PT, 'T1', [0, -104], [18, -66], 4, 4, TBC), TE(PT + '#2', 'T2', [0, 104], [-18, 66], 4, 4, TBC), ON('H1', [36, 32], 30, 4, 'buf', 4, { c: GRN })],
            cap: '착탄 = 반지름 4m 탑 넷(가까운 둘 · 먼 둘), 한 명 이상 → 혜성이 돌로 남음 · 필멸선 = 포탈이 돌에 잇는 탱커 줄, 가로채지 않으면 돌이 터져 전체 피해 · 거대 메테오 = 반지름 6m 쉐어 · 탑 자리는 예시',
            start: 0,
            steps: [
              '[메테오 레인] 대각선에 탑 넷: 가까운 둘과 먼 둘을 한 명씩 맡음(예시 H1 · H2 · D3 · D4).',
              '[착탄] 혜성이 떨어짐: 네 명이 저마다 하나씩 받음.',
              '[필멸선] 탑이 있던 자리에 돌이 남고 북쪽과 남쪽 포탈이 돌에 줄을 이음: 탱커 둘이 하나씩 다가감.',
              '[거대 메테오] 탱커가 줄을 가로챔: 나머지 여섯 명은 모여서 나눠 맞음.'
            ],
            seq: [
              { s: '탑 넷', cast: '메테오 레인', by: TY, mv: { H2: [50, -62], H1: [-50, 62], D3: [-48, -52], D4: [48, 52], T1: [0, -28], T2: [22, -14], D1: [-22, 12], D2: [22, 16] }, face: 'T1', mk: [] },
              { s: '한 명씩', cast: '착탄', by: TY, mv: { H2: N4[0], H1: N4[1], D3: N4[2], D4: N4[3] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '필멸선', cast: '필멸선', by: PT, mv: S({ T1: [18, -66], T2: [-18, 66] }, GO(['H1', 'H2', 'D1', 'D2', 'D3', 'D4'], [[36, 32], [42, 20], [24, 31], [48, 31], [30, 20], [36, 44]])), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '줄 받기 · 쉐어', cast: '거대 메테오', by: TY, face: 0, hits: { n: 1 }, mk: ['H1'], mkc: GRN }
            ],
            roles: [['북쪽 줄', '방어 기술'], ['남쪽 줄', '방어 기술'], ['탑 · 쉐어', '광역 치유'], ['탑 · 쉐어', '광역 치유'], ['쉐어', ''], ['쉐어', ''], ['탑 · 쉐어', ''], ['탑 · 쉐어', '']],
            sw: { 2: '줄은 돌과 탱커 사이로 들어간 사람에게 옮겨 붙고 다시 돌로 돌아가지 않음 → 한 번만 막으면 됨.' },
            kp: ['탑 = 한 명씩', '줄 = 탱커'] },

          { h: '둘째 탑 → 폭군 강하: 쌍둥이별 = 돌 뒤의 돌', en: 'Cosmic Kiss 2 · Double Tyrannhilation', cast: '폭군 강하: 쌍둥이별',
            d: [...D0(YA), ...N4.map((p, i) => ROCK(i, p, 0, i < 2 ? 4 : 5)), ...TWR(N4B, 1, 2), ...N4B.map((p, i) => ROCK(i + 4, p, 3, i < 2 ? 4 : 5)),
              { z: 'shadow', xy: C0, block: [...N4.slice(0, 2), ...N4B.slice(0, 2)], br: 9, len: 150, k: 'warn', sq: 3, gq: 3 }, { z: 'shadow', xy: C0, block: [...N4.slice(0, 2), ...N4B.slice(0, 2)], br: 9, len: 150, k: 'bad', sq: 4, gq: 4 }, { z: 'shadow', xy: C0, block: [...N4.slice(2), ...N4B.slice(2)], br: 14, len: 150, k: 'bad', sq: 5, gq: 5 }],
            cap: '탑과 필멸선 · 거대 메테오가 한 번 더 → 돌 여덟 · 폭군 강하: 쌍둥이별 = 온 무대 충격파 두 번, 한 번마다 보스와 가까운 돌이 부서짐 → 돌 뒤에 또 돌이 있는 자리 · 돌 뒤 그림자는 넓게 그림',
            start: 0,
            steps: [
              '[메테오 레인] 남은 대각선에 다시 탑 넷: 같은 네 명이 하나씩.',
              '[착탄] 혜성이 떨어짐: 이어지는 필멸선과 거대 메테오도 앞과 똑같이.',
              '[폭군 강하: 쌍둥이별] 돌이 두 겹으로 섬: 먼 돌의 바로 뒤로 숨음.',
              '[충격파] 첫 충격파에 가까운 돌 넷이 부서짐: 뒤쪽 돌이 아직 막아 줌.',
              '[충격파] 둘째 충격파까지 먼 돌 뒤에서 무사: 끝날 때까지 움직이지 않음.'
            ],
            seq: [
              { s: '탑 넷', cast: '메테오 레인', by: TY, mv: { H1: [-50, -54], H2: [50, 54], D3: [-50, 54], D4: [50, -54], T1: [0, -28], T2: [22, -14], D1: [-22, 12], D2: [22, 12] }, face: 'T1', mk: [] },
              { s: '한 명씩', cast: '착탄', by: TY, mv: { H1: N4B[0], H2: N4B[1], D4: N4B[2], D3: N4B[3] }, face: 'T1', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '돌 뒤의 돌', cast: '폭군 강하: 쌍둥이별', by: TY, mv: COR, face: 0, mk: [] },
              { s: '첫 충격파', cast: '충격파', by: TY, face: 0 },
              { s: '둘째 충격파', cast: '충격파', by: TY, face: 0 }
            ],
            roles: [['북서쪽 돌 뒤', ''], ['남동쪽 돌 뒤', ''], ['남서쪽 돌 뒤', '광역 치유'], ['북동쪽 돌 뒤', '광역 치유'], ['남서쪽 돌 뒤', ''], ['남동쪽 돌 뒤', ''], ['북서쪽 돌 뒤', ''], ['북동쪽 돌 뒤', '']],
            sw: { 2: '돌이 하나뿐인 뒤에 숨으면 둘째 충격파를 그대로 맞음 → 보스 · 돌 · 돌이 한 줄이 되는 자리.' },
            kp: ['돌 두 겹'] },

          { h: '절명격 = 동서로 15m 넉백 · 무대가 둘로 갈라짐', en: 'Flatliner', cast: '절명격',
            d: [...DW('넓게'), BQ([0, -100], [0, 100], 60, 1, 'warn'), BQ([0, -100], [0, 100], 60, 2, 'bad', 2, { ok: R8 }), AW([-40, 0], [-90, 0], 1), AW([40, 0], [90, 0], 1)],
            cap: '절명격 = 가운데 세로 띠 + 한가운데에서 15m 넉백(넉백 방지 안 통함) → 무대가 20m씩 둘로 갈라지고 사이가 허공 · 네 명씩 나뉘어야 다음 기믹이 됨',
            start: COR,
            steps: [
              '[절명격] 네 명씩 서쪽과 동쪽으로 나뉘어 섬: 북쪽이나 남쪽으로 날아가면 떨어짐.',
              '[절명격] 15m 밀려나고 가운데가 무너짐: 양쪽 무대에 네 명씩.'
            ],
            seq: [
              { s: '넷씩 나뉨', cast: '절명격', by: TY, mv: KBS, face: 0, mk: [] },
              { s: '갈라짐', cast: '절명격', by: TY, face: 0, kb: { from: C0, d: 75, arrow: true } }
            ],
            roles: [['서쪽', ''], ['동쪽', ''], ['서쪽', '광역 치유'], ['동쪽', '광역 치유'], ['서쪽', ''], ['동쪽', ''], ['서쪽', ''], ['동쪽', '']],
            kp: ['넷씩 동서로'] }
        ] },

      { id: 'ar11n3', name: '갈라진 무대', color: TYC,
        wake: '5분 40초쯤부터 · 보스의 원이 커져 어느 무대에서든 때릴 수 있음.',
        cards: [
          { h: '챔피언 메테오 = 원 세 번 → 포탈이 없는 줄로', en: 'Majestic Meteor · Majestic Meteorain', cast: '챔피언 메테오',
            d: [...DW(), ...CIR(CMA, 30, 1, 'warn'), ...CIR(CMA, 30, 2), ...CIR(CMB, 30, 2, 'warn'), ...CIR(CMB, 30, 3), PORT(0, [-105, -106], 2, 4, '틈'), PORT(1, [55, 106], 2, 4, '틈'), WLN([-105, -100], [-105, 100], 2, 2), WLN([55, -100], [55, 100], 2, 2), ...MLN(3, 'warn'), ...MLN(4)],
            cap: '챔피언 메테오 = 무작위 사람 발밑에 반지름 6m 원이 세 번 · 챔피언 메테오선 = 무대 끝 포탈에서 뻗은 흰 선이 폭 10m로 터짐 · 자리는 예시',
            start: 0,
            steps: [
              '[챔피언 메테오] 몇 명의 발밑에 원이 생김: 원 밖으로 벗어남.',
              '[챔피언 메테오] 곧바로 다음 원: 북쪽이나 남쪽 끝 포탈에서 나온 흰 선도 같이 봄.',
              '[챔피언 메테오선] 흰 선은 폭 10m로 터짐: 자기 무대에서 선이 없는 쪽 줄로.',
              '[챔피언 메테오선] 두 줄이 터짐: 빈 줄에서 무사.'
            ],
            seq: [
              { s: '발밑 원', cast: '챔피언 메테오', by: TY, mv: CM1, face: 0, mk: [] },
              { s: '다음 원', cast: '챔피언 메테오', by: TY, mv: CM2, face: 0 },
              { s: '빈 줄로', cast: '챔피언 메테오선', by: PT, mv: CM3, face: 0 },
              { s: '줄 폭발', cast: '챔피언 메테오선', by: PT, face: 0 }
            ],
            roles: RL(), kp: ['포탈 없는 줄'] },

          { h: '화염과 꼬리 + 초거대 메테오: 앞뒤 부채꼴과 두 모서리', en: 'Fire and Fury · Mammoth Meteor', cast: '화염과 꼬리',
            d: [...DW(), CN(C0, 0, 90, 1, 'warn'), CN(C0, 180, 90, 1, 'warn'), CN(C0, 0, 90, 2), CN(C0, 180, 90, 2), ...[[120, -95], [-120, 95]].flatMap(p => [ZC(p, 110, 1, 'warn', 1, { falloff: 0.3 }), ZC(p, 24, 1, 'warn'), ZC(p, 110, 2, 'bad', 2, { falloff: 0.3 })])],
            cap: '화염과 꼬리 = 보스 앞뒤로 90도 부채꼴 · 초거대 메테오 = 마주 보는 두 모서리에서 멀수록 약함(약 22m) · 방향과 모서리는 예시',
            start: 0,
            steps: [
              '[초거대 메테오] 두 모서리에 큰 표시(예시 북동 · 남서): 자기 무대에서 표시가 먼 쪽으로.',
              '[화염과 꼬리] 앞뒤 부채꼴과 메테오가 거의 같이 터짐: 보스 옆쪽에서 무사.'
            ],
            seq: [
              { s: '먼 쪽으로', cast: '화염과 꼬리', by: TY, mv: FF8, face: 0, mk: [] },
              { s: '한꺼번에', cast: '초거대 메테오', by: TY, face: 0 }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['메테오 반대쪽', '보스 옆'] },

          { h: '넉백 탑 넷 = 25m 날아감 → 떨어지지 않을 방향으로', en: 'Explosion (knockback towers)', cast: '폭발',
            d: [...DW(), ...TWR(TW4, 1, 3), AW([-78, -34], [-78, 30], 1), AW([78, -34], [78, 30], 1), AW([-56, 53], [34, 53], 1)],
            cap: '폭발(탑) = 반지름 4m · 한 명 이상 · 밟은 사람은 탑 가운데에서 25m 넉백(넉백 방지 안 통함) → 같은 무대의 반대쪽 끝이나 건너편 무대로 · 비면 전체 피해',
            start: 0,
            steps: [
              '[폭발] 네 모서리에 탑: 둘씩 나눠 맡음.',
              '[폭발] 탑 안에서 날아갈 쪽에 섬: 같은 무대 반대쪽 끝이나 곧장 건너편(예시 D3).',
              '[폭발] 25m 날아감: 모두 무대 위에 내림.'
            ],
            seq: [
              { s: '탑 넷', cast: '폭발', by: TY, mv: { T1: [-84, -53], D1: [-72, -53], H1: [-84, 53], D3: [-70, 53], T2: [72, -53], D2: [84, -53], H2: [72, 53], D4: [84, 53] }, face: 0, mk: [] },
              { s: '방향 맞추기', cast: '폭발', by: TY, mv: { T1: [-78, -49], D1: [-78, -37], H1: [-78, 45], D3: [-62, 53], T2: [78, -49], D2: [78, -37], H2: [78, 49], D4: [78, 37] }, face: 0 },
              { s: '넉백', cast: '폭발', by: TY, face: 0, kb: [KBG(TW4[0], 125, ['T1', 'D1']), KBG(TW4[1], 125, ['T2', 'D2']), KBG(TW4[2], 125, ['H2', 'D4']), KBG(TW4[3], 125, ['H1', 'D3'])] }
            ],
            roles: [['북서 탑', ''], ['북동 탑', ''], ['남서 탑', '광역 치유'], ['남동 탑', '광역 치유'], ['북서 탑', ''], ['북동 탑', ''], ['남서 탑', ''], ['남동 탑', '']],
            sw: { 1: '비스듬히 서면 무대 옆으로 날아가 떨어짐 → 탑 가운데와 갈 곳을 한 줄로.' },
            kp: ['탑 = 25m 넉백'] },

          { h: '아르카디아 파괴 = 보스가 보는 무대가 사라짐', en: 'Arcadion Avalanche', cast: '아르카디아 파괴',
            d: [...DW('갈라짐', {}, 4), ...TWR([TW4[0], TW4[2]], 1, 3), BQ([-125, 0], [-25, 0], 200, 1, 'warn', 3, { c: '#ff9050' }), BQ([-125, 0], [-25, 0], 200, 4), AW([-54, -53], [40, -53], 1, 2), BQ(AVL[0], AVL[1], 200, 4, 'warn'), BQ(AVL[0], AVL[1], 200, 5)],
            cap: '챔피언 메테오와 화염과 꼬리를 한 번 더 넘긴 뒤 · 아르카디아 파괴 = 보스가 보는 무대를 뽑아 반대 무대에 내려침 → 탑은 둘뿐 · 부서질 무대 사람은 탑으로 건너감 · 방향과 안전한 모서리는 예시',
            start: 0,
            steps: [
              '[아르카디아 파괴] 보스가 서쪽 무대를 봄(예시): 서쪽 사람은 모두 서쪽 탑으로.',
              '[폭발] 서쪽은 건너편을 향해 섬: 동쪽 탑은 한 명(예시 H2)이 같은 무대 안으로 날아가게.',
              '[폭발] 탑이 터지며 건너옴: 서쪽 무대에 아무도 남지 않음.',
              '[아르카디아 파괴] 보스가 서쪽 무대를 들어 올림: 판이 덮지 않는 모서리(예시 남동)로.',
              '[아르카디아 파괴] 판이 내려침: 모서리에서 무사.'
            ],
            seq: [
              { s: '서쪽을 봄', cast: '아르카디아 파괴', by: TY, mv: AV1, face: 270, mk: [] },
              { s: '방향 맞추기', cast: '폭발', by: TY, mv: AV2, face: 270 },
              { s: '건너감', cast: '폭발', by: TY, face: 270, kb: [KBG(TW4[0], 125, ['T1', 'D1', 'H1']), KBG(TW4[2], 125, ['H2'])] },
              { s: '모서리로', cast: '아르카디아 파괴', by: TY, form: FM('들기'), mv: SAFE8, face: 120 },
              { s: '내려침', cast: '아르카디아 파괴', by: TY, form: FM('야수'), face: 120 }
            ],
            roles: RL(), sw: { 0: '보스가 보는 무대에 남아 있으면 그대로 사망 → 탑의 넉백이 건너갈 유일한 길.' },
            kp: ['보는 무대 = 위험', '판이 안 덮는 모서리'] }
        ] },

      { id: 'ar11n4', name: '마무리', color: ORA,
        wake: '7분 4초쯤 무대 복구 · 여기부터 앞의 기술을 섞어 되풀이.',
        cards: [
          { h: '무대 복구 → 심장파열격 = 모두 탑 안에서 다섯 번', en: 'Crown of Arcadia · Heartbreak Kick', cast: '심장파열격',
            d: [...DW('서붕괴'), ...TWR([C0], 2, 3)],
            cap: '아르카디아의 제왕 = 전체 피해와 함께 무대 복구 · 심장파열격 = 반지름 4m 탑, 다섯 번 이어서 나눠 맞음 · 두 번 나옴 · 비면 큰 피해 · 보스는 탑 안이 보이게 북쪽으로 비켜 그림',
            start: 0,
            steps: [
              '[아르카디아의 제왕] 전체 피해와 함께 무대가 원래대로 돌아옴: 가운데로.',
              '[심장파열격] 가운데에 탑이 하나: 모두 안으로.',
              '[심장파열격] 다섯 번 이어서 나눠 맞음: 끝날 때까지 나가지 않음.'
            ],
            seq: [
              { s: '무대 복구', cast: '아르카디아의 제왕', by: TY, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '탑 안으로', cast: '심장파열격', by: TY, bm: { [TY]: [0, -40] }, mv: SC([0, 1], 0.88), face: 180 },
              { s: '다섯 번', cast: '심장파열격', by: TY, form: FM('차기'), face: 180, hits: { n: 5 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['모두 탑 안'] },

          { h: '화염 기류 = 탱커 직선 → 같은 자리 폭발 · 되풀이', en: 'Great Wall of Fire · Explosion', cast: '화염 기류',
            d: [...D0({ md: '야수', xy: [0, -40] }), RAY(C0, [0, -34], 30, 1, 'warn'), RAY(C0, [0, -34], 30, 2, 'bad', 2, { ok: ['T1', 'T2'] }), RAY(C0, [0, -34], 30, 3, 'warn'), RAY(C0, [0, -34], 30, 4)],
            cap: '화염 기류 = 적개심 2위 탱커에게 폭 6m 직선 · 탱커 둘이 나눠 맞음 → 같은 자리가 한 번 더 터짐(폭발) · 이후 챔피언 메테오 · 화염과 꼬리 · 혜성우 · 심장파열격이 섞여 나옴',
            start: SC([0, 1], 0.88),
            steps: [
              '[화염 기류] 직선 예고: 탱커 둘이 북쪽에 앞뒤로 서고 나머지는 남쪽.',
              '[화염 기류] 폭 6m 직선을 둘이 나눠 받음: 다른 사람은 들어가지 않음.',
              '[폭발] 직선이 지나간 자리가 다시 빛남: 탱커 둘은 옆으로 비켜섬.',
              '[폭발] 같은 자리가 터짐: 이후는 앞에서 배운 기술이 섞여 나옴.'
            ],
            seq: [
              { s: '탱커 앞뒤로', cast: '화염 기류', by: TY, bm: { [TY]: C0 }, mv: S(HOME, { T2: [0, -30], T1: [0, -43] }), face: 0, mk: ['T2'], mkc: TBC },
              { s: '직선', cast: '화염 기류', by: TY, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T2'], mkc: TBC },
              { s: '옆으로', cast: '폭발', by: TY, mv: { T2: [28, -22], T1: [-28, -22] }, face: 0, mk: [] },
              { s: '폭발', cast: '폭발', by: TY, face: 0 }
            ],
            roles: [['북쪽 뒤', '방어 기술'], ['북쪽 앞', '방어 기술'], ['', '단일 치유'], ['', '단일 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['맞고 옆으로'] }
        ] }
    ]))),
    GL: [
      ['낫 · 도끼 · 검', '어디로 가?', '낫 = 붙기 · 도끼 = 8m 밖 · 검 = 대각선.'],
      ['무기 공습', '무슨 순서야?', '보스와 줄로 이어진 무기부터 줄을 따라.'],
      ['쌍둥이별', '왜 죽었어?', '돌이 하나뿐이었음 · 돌 뒤에 또 돌이 있는 자리.'],
      ['넉백 탑', '어디로 날아?', '같은 무대 반대쪽 끝이나 곧장 건너편.'],
      ['아르카디아 파괴', '어느 무대가 안전?', '보스가 등진 무대 · 판이 안 덮는 모서리.']
    ],
    EV: [
      ['ar11n0', 10, '아르카디아의 제왕', 'aoe', null, 0, 2],
      ['ar11n0', 29, '무기 강격', 'big', null, 1, 2],
      ['ar11n0', 43, '무기 강격', 'big', null, 1, 4],
      ['ar11n0', 60, '혜성 · 소혜성', 'big', null, 2, 2],
      ['ar11n0', 75, '무기 강격(검)', 'big', null, 2, 6],
      ['ar11n0', 97, '무기 공습 1', 'big', null, 3, 3],
      ['ar11n0', 123, '무기 공습 2', 'big', null, 3, 3],
      ['ar11n1', 153, '지배의 검무 ×8', 'aoe', null, 0, 2],
      ['ar11n1', 164, '폭발', 'big', null, 0, 4],
      ['ar11n1', 178, '무기 맹격 · 충격', 'tb', 'T2', 1, 2],
      ['ar11n1', 193, '폭군의 대소용돌이', 'aoe', null, 2, 1],
      ['ar11n1', 208, '무기 맹공습 ×6', 'big', null, 2, 3],
      ['ar11n1', 231, '강풍', 'big', null, 3, 6],
      ['ar11n1', 250, '유일무이', 'aoe', null, 4, 2],
      ['ar11n2', 270, '착탄(탑 넷)', 'big', null, 0, 2],
      ['ar11n2', 281, '필멸선 · 거대 메테오', 'tb', 'T1', 0, 4],
      ['ar11n2', 291, '착탄(탑 넷)', 'big', null, 1, 2],
      ['ar11n2', 302, '필멸선 · 거대 메테오', 'tb', 'T1', 0, 4],
      ['ar11n2', 316, '쌍둥이별(충격파 ×2)', 'big', null, 1, 4],
      ['ar11n2', 330, '절명격(넉백)', 'kb', null, 2, 2],
      ['ar11n3', 343, '챔피언 메테오 ×3', 'big', null, 0, 2],
      ['ar11n3', 351, '챔피언 메테오선', 'big', null, 0, 4],
      ['ar11n3', 357, '화염과 꼬리 · 초거대 메테오', 'big', null, 1, 2],
      ['ar11n3', 370, '넉백 탑 넷', 'kb', null, 2, 3],
      ['ar11n3', 401, '넉백 탑 둘', 'kb', null, 3, 3],
      ['ar11n3', 413, '아르카디아 파괴', 'big', null, 3, 5],
      ['ar11n4', 424, '아르카디아의 제왕(복구)', 'aoe', null, 0, 1],
      ['ar11n4', 436, '심장파열격 ×5', 'stack', null, 0, 3],
      ['ar11n4', 455, '심장파열격 ×5', 'stack', null, 0, 3],
      ['ar11n4', 553, '화염 기류', 'tb', 'T2', 1, 2]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '헤비급 3 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1072 아르카디아 선수권: 헤비급 3 · 더 타이런트(BNpcName 14305) · 혜성(14306) · 대소용돌이(14307) · 아르카디아의 제왕(B3B6) · 무기 생성: 강격(B3B7~B3B9) · 무기 강격(B3BB 8m · B3BD 5m 밖 · B3BF 십자 폭 10m) · 혜성우(B3C8) · 혜성(B3C9 · B3CB 4m) · 소혜성(B3CA 4m) · 무기 트로피(B3CC) · 무기 공습(B3CD · B3CE 8m · B3CF 5m 밖 · B3D0 십자) · 무기 생성: 지배의 검(B7BA) · 지배의 검무(B3D1~B3D4 · B7E9) · 폭발(B3D3 · B7B9 폭 10m · B3ED 4m 탑 · B3FD 폭 6m) · 무기 생성: 맹격(B3D5) · 무기 맹격(B3C1 6m) · 충격(B3C2 6m) · 폭군의 대소용돌이(B3D7) · 궁극의 무기 트로피(B7EB) · 무기 맹공습(B7EC) · 강풍(B3D9 45도) · 불멸의 지배자(B3DA) · 유일무이(B3DC) · 메테오 레인(B3DD) · 착탄(B3DE 4m) · 필멸선(B3E0) · 거대 메테오(B3E3 6m) · 폭군 강하: 쌍둥이별(B3E5) · 충격파(B3E6) · 절명격(B3E8 · BA8F) · 챔피언 메테오(B3E9 · B3EA 6m) · 챔피언 메테오선(B3EB 폭 10m) · 화염과 꼬리(B3F7~B3F9 90도) · 초거대 메테오(B3EC) · 아르카디아 파괴(B3F1~B3F6 40m × 40m) · 심장파열격(B3FF · B400 4m) · 화염 기류(B3FB 폭 6m).'
      + ' 자료: 영문 위키(기술마다 설명) · 공개 타임라인(cactbot r11n) · 공개 모듈(BossmodReborn M11N: 크기 · 갈라진 무대 크기 · 넉백 거리). 추천 징과 갈라진 무대의 탑 · 포탈 줄 자리는 영웅 자료를 예시로 씀.'
      + ' 확인 못 함: 무기가 꽂히는 정확한 자리 · 맹공습에서 어느 무기에 바람이 도는지 · 강풍 첫 부채꼴의 방향 · 메테오 레인 탑의 정확한 좌표 · 갈라진 무대에서 화염과 꼬리의 방향 · 아르카디아 파괴 판이 내려치는 정확한 각도(영웅 자료의 각도를 예시로 씀) · 심장파열격 때 보스가 서는 자리 · 포탈의 공식 이름.'
      + ' 그림에서 줄인 것: 챔피언 메테오 세 번 가운데 두 번 · 둘째 필멸선과 거대 메테오 · 심장파열격 두 번 가운데 한 번 · 되풀이 구간.'
      + ''
  });

  /* =========================== 영웅 =========================== */
  // 낫 · 도끼 맹격 자리
  const RSC = S({ T1: [-19, -25], T2: [22, -25] }, GO(['D1', 'D2', 'H1', 'H2', 'D3', 'D4'], [[-5, 27], [5, 27], [-6, 39], [6, 39], [-6, 51], [6, 51]]));
  const RAX = NR, RAX6 = Object.fromEntries(Object.entries(RAX).filter(([k]) => k[0] !== 'T'));
  // 낫 둘레 8방향(도착한 머리 기준) + 부채꼴 여덟
  const FAN = (p, h, sq) => { const q = CLK(18.5, h, p); return Object.keys(q).map(r => CN(p, HD(p, q[r]), 30, sq, 'bad', sq, { ok: [r], c: ORA })); };
  const HAY = (p, pos, sq, k = 'buf') => ['H1', 'H2'].map((h, i) => { const g = (i ? G2 : G1).map(r => pos[r]), m = [0, 1].map(j => g.reduce((a, q) => a + q[j] / 4, 0)); return RAY(p, m, 30, sq, k, sq, { c: GRN }); });
  // 혜성우: 원거리와 힐러는 꼭지점에서 시계 방향, 탱커와 근거리는 보스 둘레
  const RG = (k, o) => S({ D3: [[-88, -88], [-54, -88], [-19, -84]][k], D4: [[88, -88], [88, -54], [84, -19]][k], H2: [[88, 88], [54, 88], [19, 84]][k], H1: [[-88, 88], [-88, 54], [-84, 19]][k] }, G4(['T1', 'T2', 'D1', 'D2'], [[0, -34], [40, 4], [-4, 44]][k], 0.95));
  const SPR8 = { D3: [0, -85], T1: [-31, -31], T2: [31, -31], H1: [-88, -4], D4: [88, 0], D1: [-34, 28], D2: [31, 31], H2: [0, 85] };
  const RGO = S({ D3: [16, -78], D4: [78, 16], H2: [-24, 86], H1: [-78, -17] }, G4(['T1', 'T2', 'D1', 'D2'], [-38, -6], 0.95));
  const STK = c => SC(c, 0.8, ['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4']);
  const W6H = W6.map((w, i) => HD(i ? W6[i - 1][1] : C0, w[1]));
  const GST = { D3: [-20, -88], T1: [20, -88], H1: [-88, -20], D1: [-88, 20], D4: [88, -20], H2: [88, 20], T2: [-20, 88], D2: [20, 88] }, GSW = { D3: 5, T1: 5, H1: 4, D1: 4, D4: 2, H2: 2, T2: 3, D2: 3 };
  // 궤도선: 세로 · 가로 하나씩 네 묶음(예시)
  const ORB = [[-25, -25], [25, 25], [75, 75], [-75, -75]], ORL = (i, sq, k = 'bad', gq = sq) => [BQ([ORB[i][0], -100], [ORB[i][0], 100], 50, sq, k, gq), BQ([-100, ORB[i][1]], [100, ORB[i][1]], 50, sq, k, gq)], ORW = (i, sq, gq) => [WLN([ORB[i][0], -100], [ORB[i][0], 100], sq, gq), WLN([-100, ORB[i][1]], [100, ORB[i][1]], sq, gq)];
  const ORP = (i, sq, gq) => [PORT(i * 2, [ORB[i][0], -106], sq, gq, '틈', { nl: i ? 1 : 0 }), PORT(i * 2 + 1, [-106, ORB[i][1]], sq, gq, '틈')];
  const OR8 = GO(['T1', 'D1', 'T2', 'D2', 'H1', 'D3', 'H2', 'D4'], [[18, 5], [30, 5], [25, 14], [37, 15], [42, 5], [34, 25], [45, 25], [45, 36]]), ORN = MAP(OR8, p => [-p[0], -p[1]]);
  // 메테오 레인: 돌 여섯(1차 힐러 · 2차 홀수 딜러 · 3차 짝수 딜러)
  const RK = { H1: [-27, -26], H2: [22, -22], D1: [22, 22], D3: [-52, -51], D2: [-22, 22], D4: [-76, -74] };
  const BHD = (list, q, d0 = 50) => { const u = [Math.sin(rad(q)), -Math.cos(rad(q))], n = [-u[1], u[0]]; return GO(list, [[0, -6], [0, 6], [12, -6], [12, 6]].map(([a, b]) => [r1(u[0] * (d0 + a) + n[0] * b), r1(u[1] * (d0 + a) + n[1] * b)])); };
  const COR8 = GO(R8, [[-70, -95], [-79, -89], [-97, -96], [-97, -78], [-89, -77], [-88, -96], [-97, -87], [-88, -87]]);
  const SHB = (bl, sq, k = 'bad', gq = sq) => ({ z: 'shadow', xy: C0, block: bl, br: 20, len: 150, k, sq, gq });
  // 갈라진 무대: 포탈 넷(서 · 동) · 흰 선 줄 x
  const PW = [[-125, -24], [-125, 24], [125, -64], [125, 64]], LAN = [-55, 105];
  // 숨결 자리: 안쪽 넷(숫자징) · 바깥 넷(남북 끝)
  const BRT = (i, o) => GO([...i, ...o], [[-86, -61], [-86, 61], [74, -61], [74, 61], [-86, -97], [-86, 97], [74, -97], [74, 97]]);
  const WRT = (L, sq, k = 'bad') => L.map(([p, r, q]) => RAY(p, q, 50, sq, k, sq, { ok: [r], c: RED }));
  const BRL = (L, pos, sq, k = 'bad') => L.map(r => RAY(C0, pos[r], 30, sq, k, sq, { ok: [r], c: ORA }));
  const LANZ = (L, sq, k = 'bad', gq = sq) => L.map(x => BQ([x, -100], [x, 100], 50, sq, k, gq));
  const B1 = BRT(['H1', 'T1', 'D4', 'H2'], ['D3', 'T2', 'D2', 'D1']);
  const W1L = [[PW[3], 'D3', B1.D3], [PW[2], 'T2', B1.T2], [PW[1], 'D2', B1.D2], [PW[0], 'D1', B1.D1]];
  const B2P = { T2: [-74, -61], D3: [-74, 61], D1: [83, -65.5], D2: [83, 65.5], H2: [-74, -97], D4: [-74, 97], T1: [83, -97], H1: [83, 97] };
  const W2P = [[PW[3], 'H2', B2P.H2], [PW[2], 'D4', B2P.D4], [PW[1], 'T1', B2P.T1], [PW[0], 'H1', B2P.H1]];
  const BR0 = { H1: [-38, -14], T1: [-38, 14], D3: [-72, -16], T2: [-72, 16], D4: [38, -14], H2: [38, 14], D2: [72, -16], D1: [72, 16] };
  const BRA = { H1: [-38, -7], T1: [-38, 7], D3: [-57, -9], T2: [-57, 9], D4: [38, -7], H2: [38, 7], D2: [57, -9], D1: [57, 9] };
  const BRB = { H1: [-38, -45], T1: [-38, 45], D3: [-57, -44], T2: [-57, 44], D4: [32, -44], H2: [32, 44], D2: [45, -44], D1: [45, 44] };
  const CPD = [VAL(BRA), VAL(BRB)];
  const MW = ['T2', 'D3', 'H2', 'D4'], ME = ['T1', 'D1', 'H1', 'D2'];
  const AVS = { H2: P(80, 10, TW4[0]), D3: P(95, 22, TW4[0]), T2: P(100, 10, TW4[3]), D4: P(85, 22, TW4[3]), H1: [78, -43], D1: [78, -31], T1: [78, 43], D2: [78, 31] };
  // 메테오 쇄도: 융해 착탄 자국(서쪽 H1 · 동쪽 D4) · 탑 넷
  const AIW = [[-97, -50], [-97, -20], [-97, 10], [-97, 40], [-68, 36], [-66, 2]], AIE = AIW.map(p => [-p[0], -p[1]]);
  const PUD = [...AIW, ...AIE].map(q => ZC(q, 25, 0, 'bad', 0, { fall: 0 })); // 융해 착탄 자국: 회전화염이 끝날 때까지 남음
  const SIX = c => GO(['T1', 'T2', 'D3', 'D1', 'D2', 'H2'], [[-11, -5.5], [0, -5.5], [11, -5.5], [-11, 5.5], [0, 5.5], [11, 5.5]].map(q => [c[0] + q[0], c[1] + q[1]]));
  const PQ = [[0, -24], [40, 20], [-20, 50]];
  const TWA = [[38, -47], [-38, -47], [38, 47], [-38, 47]];
  const CNR = { T1: [94, 94], D3: [94, -94], H2: [-94, -94], T2: [-94, 94] };

  const CNP = { T1: [[32, -20], [38, 40], [62, 72], CNR.T1], T2: [[-36, -10], [-38, 40], [-60, 72], CNR.T2], H2: [[-36, 10], [-40, -40], [-62, -72], CNR.H2], D3: [[34, 10], [36, -38], [60, -74], CNR.D3] }; // 자국 사이로 가는 길
  const PC4 = [[0, -106], [106, 0], [0, 106], [-106, 0]], C4L = [[PC4[0], 'T1', CNR.T1], [PC4[3], 'D3', CNR.D3], [PC4[2], 'H2', CNR.H2], [PC4[1], 'T2', CNR.T2]];
  const INN = { H1: P(315, 16.5), D1: P(45, 16.5), D4: P(135, 16.5), D2: P(225, 16.5) };
  // 둘째 혜성우(보스가 낫 자리에 있을 때)
  const CV2 = [SC([6, -10], 0.9), ...[[48, 51], [85, 88]].map(d => S(TWO(['T1', 'T2'], [6, -10 - d[0]]), TWO(['D1', 'D2'], [6, -10 + d[0]]), TWOV(['D3', 'H1'], [6 - d[1], -10]), TWOV(['D4', 'H2'], [6 + d[1], -10])))];
  // 화염 기류
  const GW2 = [-30, 22], GX2 = [28, -20], GX3 = [98, -70], GWN = { T2: [6, 34], T1: [0, -30], D1: [-22, -24], D2: [22, -24], H1: [-36, -36], H2: [36, -36], D3: [-14, -46], D4: [14, -46] };
  const MR0 = { H1: [-13, -13], H2: [13, -13], T1: [-6, 32], T2: [6, 32], D1: [-6, 44], D2: [6, 44], D3: [-6, 56], D4: [6, 56] };
  const PTS = { D1: [-26, -38], D2: [26, -38], D3: [-46, -22], D4: [46, -22], H1: [-38, 0], H2: [38, 0] };

  H.add({
    key: 'arhs3', raid: '아르카디아 선수권: 헤비급(영웅) 3', en: ['aac heavyweight m3 savage', 'm11s', 'r11s'], names: ['아르카디아 선수권: 헤비급(영웅) 3', '헤비급 영웅 3층', '헤비급 영식 3층'], lv: 100,
    BC: { [TY]: TYC, [CO]: '#8a5a48', [WH]: '#7ad0c0', [SW]: WCOLR[SW], [AX]: WCOLR[AX], [SC1]: WCOLR[SC1], [PT]: '#ff7a2a' },
    ov: { title: '한눈에 보는 헤비급(영웅) 3', one: '더 타이런트. 무기마다 피하고 맞는 레이드',
      lines: ['**검** = 넷씩 · **도끼** = 여덟 · **낫** = 따로', '**궤도선** = 둘째 선 쪽 먼저', '**돌** = 힐러 → 홀수 → 짝수', '**메테오 쇄도** = 포탈 반대 왼쪽 끝'],
      wipe: '삼형제별 · 넉백 탑 · 11분 2초',
      text: '무기 공습 두 번(혜성우와 함께) → 지배의 검 → 맹공습 여섯과 강풍 → 화염 기류와 궤도선 → 메테오 레인(돌 여섯) → 절명격으로 갈라진 무대(넉백 탑 · 챔피언 메테오) → 아르카디아 파괴 → 메테오 쇄도와 회전화염 → 심장파열격 세 번 → 심장파괴자(전멸).',
      flow: [['무기', '공습 · 혜성우 · 맹공습', '피하고 맞기', '#c8b070'], ['돌', '메테오 레인 · 삼형제별', '11시 돌 셋 뒤', '#8a5a48'], ['두 무대', '넉백 탑 · 숨결', '흰 선 없는 줄', TYC], ['쇄도', '탑 · 회전화염', '모서리 유도', ORA]] },
    PH: RND(LINK(FIX([
      { id: 'ar11s0', name: '무기 공습', color: '#c8b070',
        wake: '한 변 40m 네모 무대 · 홀수조 = T1 · H1 · D1 · D3(서쪽), 짝수조 = T2 · H2 · D2 · D4(동쪽).',
        cards: [
          { h: '준비 · 추천 징 · 조 나누기 · 아르카디아의 제왕', en: 'Waymarks · Crown of Arcadia', cast: '아르카디아의 제왕',
            d: [...D0()],
            cap: '추천 징(한국 파티): A~D = 북동남서 10m · 1~4 = 북서부터 시계 방향 대각 · 홀수조 서쪽, 짝수조 동쪽 · 아르카디아의 제왕 = 큰 전체 피해(약 22만)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 대각: 홀수조는 서쪽, 짝수조는 동쪽.',
              '[아르카디아의 제왕] 약 22만 전체 피해: 경감을 나눠 쓰고 회복.'
            ],
            seq: [
              { s: '조 나누기', mv: S(SC([-52, 14], 0.9, ['T1', 'D1', 'H1', 'D3']), GO(G2, [[45, 2], [59, 2], [33, 10], [71, 10]]), GO(G1, [[-45, 2], [-59, 2], [-33, 10], [-71, 10]])), face: 'T1' },
              { s: '전체 피해', cast: '아르카디아의 제왕', by: TY, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['홀수조', '경감'], ['짝수조', '경감'], ['홀수조', '광역 치유'], ['짝수조', '광역 치유'], ['홀수조', ''], ['짝수조', ''], ['홀수조', ''], ['짝수조', '']],
            kp: ['홀수 서 · 짝수 동'] },

          { h: '무기 생성: 맹격 = 낫은 탱커 산개 · 도끼는 탱커 모임', en: 'Raw Steel Trophy (Scythe / Axe)', cast: '무기 생성: 맹격',
            d: [...D0(), CN(C0, HD(C0, RSC.T1), 90, 1, 'warn'), CN(C0, HD(C0, RSC.T2), 90, 1, 'warn'), CN(C0, HD(C0, RSC.T1), 90, 2, 'bad', 2, { ok: ['T1'], c: RED }), CN(C0, HD(C0, RSC.T2), 90, 2, 'bad', 2, { ok: ['T2'], c: RED }), CN(C0, 180, 30, 1, 'warn'), CN(C0, 180, 30, 2, 'buf', 2, { c: GRN }),
              ON('T2', RAX.T2, 30, 3, 'warn'), ON('T2', RAX.T2, 30, 4, 'buf', 4, { c: GRN }), ...SPZ(RAX6, 30, 3, ORA, 'warn'), ...SPZ(RAX6, 30, 4)],
            cap: '낫 = 탱커 둘에게 90도 부채꼴 하나씩 + 나머지 여섯 명은 쉐어 부채꼴 · 도끼 = 탱커 둘이 반지름 6m 쉐어 + 나머지 여섯 명에게 반지름 6m · 둘 중 하나가 먼저, 2분 44초에 남은 하나',
            start: 0,
            steps: [
              '[무기 생성: 맹격] 낫이면(예시): 탱커 둘은 북서와 북동으로 벌어지고 여섯 명은 남쪽에 모임.',
              '[무기 맹격] 탱커마다 90도 부채꼴, 남쪽은 여섯이 나눠 맞음: 탱커는 방어 기술.',
              '[무기 생성: 맹격] 도끼면 반대: 탱커 둘이 모이고 여섯 명이 흩어짐.',
              '[무기 맹격] 탱커 둘이 나눠 맞고 나머지는 저마다 하나씩: 원끼리 닿지 않게.'
            ],
            seq: [
              { s: '낫: 탱커 산개', cast: '무기 생성: 맹격', by: TY, form: FM(SC1), mv: RSC, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '부채꼴', cast: '무기 맹격', by: TY, face: 0, hits: { n: 1 }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '도끼: 탱커 모임', cast: '무기 생성: 맹격', by: TY, form: FM(AX), mv: RAX, face: 0, mk: ['T2'], mkc: TBC },
              { s: '한꺼번에', cast: '무기 맹격', by: TY, face: 0, hits: { n: 1 }, mk: ['T2'], mkc: GRN }
            ],
            roles: [['낫 = 북서', '방어 기술'], ['낫 = 북동', '방어 기술'], ['도끼 = 남쪽 끝', '광역 치유'], ['도끼 = 남쪽 끝', '광역 치유'], ['도끼 = 서쪽', ''], ['도끼 = 동쪽', ''], ['도끼 = 남서', ''], ['도끼 = 남동', '']],
            sw: { 2: '첫 맹격이 낫이었으면 둘째는 반드시 도끼 → 처음 것만 기억하면 미리 자리를 잡을 수 있음.' },
            kp: ['낫 = 탱커 따로', '도끼 = 탱커 같이'] },

          { h: '무기 공습: 검 = 넷씩 · 도끼 = 가운데 여덟 · 낫 = 둘레 8방향', en: 'Trophy Weapons · Assault Evolved', cast: '무기 공습',
            d: [...D0(), WPN(SW, W3[SW], 1, 3), WPN(AX, W3[AX], 1, 4), WPN(SC1, W3[SC1], 1, 5),
              ...XR(W3[SW], HD(C0, W3[SW]), 2, 'warn'), ...XR(W3[SW], HD(C0, W3[SW]), 3), ...HAY(W3[SW], HLF(W3[SW], HD(C0, W3[SW])), 3),
              ZC(W3[AX], 40, 3, 'warn'), ZC(W3[AX], 40, 4), ON('H1', [-8, 10], 30, 4, 'buf', 4, { c: GRN }), DNT(W3[SC1], 4, 'warn'), DNT(W3[SC1], 5), ...FAN(W3[SC1], HD(W3[AX], W3[SC1]), 5)],
            cap: '무기 공습 = 보스가 보는 무기부터 시계 방향 · 검 = 십자 + 힐러에게 폭 6m 쉐어 둘(집중 참격파) · 도끼 = 8m 원 + 쉐어(집중 타격) · 낫 = 5m 밖 + 여덟 명에게 부채꼴(참격파) · 순서와 자리는 예시',
            start: 0,
            steps: [
              '[무기 트로피] 검 · 도끼 · 낫이 하나씩 꽂힘: 보스가 고개를 돌릴 때까지 가운데에서 기다림.',
              '[무기 공습] 보스가 보는 무기가 첫째(예시 검): 거기서부터 시계 방향.',
              '[무기 공습] 검: 도착한 머리에서 홀수조는 7시, 짝수조는 5시에서 넷씩 나눠 맞음.',
              '[무기 공습] 도끼: 도끼에서 8m 넘게 떨어진 무대 가운데에서 여덟이 나눠 맞음.',
              '[무기 공습] 낫: 낫 곁에 붙어 머리 기준 8방향으로 부채꼴을 하나씩.'
            ],
            seq: [
              { s: '무기 셋', cast: '무기 트로피', by: TY, form: FM(''), mv: SC([4, 34], 1), face: 180, mk: [] },
              { s: '검을 봄', cast: '무기 공습', by: TY, mv: HLF(W3[SW], HD(C0, W3[SW])), face: HD(C0, W3[SW]) },
              { s: '검', cast: '무기 공습', by: TY, form: FM(SW), bm: LEAP(W3[SW]), face: HD(C0, W3[SW]), mk: ['H1', 'H2'], mkc: GRN },
              { s: '도끼', cast: '무기 공습', by: TY, form: FM(AX), bm: LEAP(W3[AX]), mv: STK([-8, 10]), face: HD(W3[SW], W3[AX]), mk: ['H1'], mkc: GRN },
              { s: '낫', cast: '무기 공습', by: TY, form: FM(SC1), bm: LEAP(W3[SC1]), mv: CLK(18.5, HD(W3[AX], W3[SC1]), W3[SC1]), face: HD(W3[AX], W3[SC1]), mk: R8, mkc: ORA }
            ],
            roles: [['검 7시 · 낫 머리 앞', ''], ['검 5시 · 낫 머리 뒤', ''], ['검 7시 · 낫 왼쪽', '광역 치유'], ['검 5시 · 낫 오른쪽', '광역 치유'], ['검 7시', ''], ['검 5시', ''], ['검 7시', ''], ['검 5시', '']],
            sw: { 2: '무기에 도착한 순간의 머리 방향이 그대로 굳음 → 보스가 뛰어온 쪽의 반대가 머리.' },
            kp: ['검 넷 · 도끼 여덟 · 낫 따로'] },

          { h: '혜성우 1: 꼭지점에서 시계 방향 세 번 → 산개나 쉐어', en: 'Void Stardust · Comet · Crushing Comet', cast: '혜성우',
            d: [...D0({ xy: W3[SC1] }), WPN(SW, W3[SW], 1), WPN(AX, W3[AX], 1), WPN(SC1, W3[SC1], 1), ...CIR(VAL(RG(0)), 30, 1, 'warn'), ...CIR(VAL(RG(0)), 30, 2), ...CIR(VAL(RG(1)), 30, 2, 'warn'), ...CIR(VAL(RG(1)), 30, 3), ...CIR(VAL(RG(2)), 30, 3, 'warn'), ...CIR(VAL(RG(2)), 30, 4), ...SPZ(SPR8, 30, 5), ON('H1', [0, 0], 30, 6, 'buf', 6, { c: GRN })],
            cap: '혜성우 = 발밑에 반지름 6m 원이 세 번(소혜성) → 혜성 = 모두에게 반지름 6m 산개, 또는 대혜성 = 반지름 6m 쉐어 · 무기 셋이 꽂힌 채 진행 · 둘째 혜성우에서는 남은 하나가 나옴',
            start: 0,
            steps: [
              '[혜성우] 원거리와 힐러는 네 꼭지점, 탱커와 근거리는 보스 북쪽: 발밑에 첫 원.',
              '[소혜성] 첫 원이 터짐: 모두 시계 방향으로 6m 넘게 옮기며 둘째 원.',
              '[소혜성] 둘째 원이 터짐: 같은 방향으로 한 번 더, 보스가 보는 무기도 확인.',
              '[소혜성] 셋째 원도 벗어남: 옆 사람과 원이 겹치지 않게 한 걸음 더.',
              '[혜성] 산개가 나오면: 보스 둘레 넷과 바깥 넷으로 벌어짐.',
              '[대혜성] 쉐어가 나오면: 모두 무대 가운데로 모임.'
            ],
            seq: [
              { s: '꼭지점', cast: '혜성우', by: TY, form: FM(''), bm: { [TY]: C0 }, mv: RG(0), face: 0, mk: [] },
              { s: '둘째 원', cast: '소혜성', by: TY, mv: RG(1), face: 0 },
              { s: '셋째 원', cast: '소혜성', by: TY, mv: RG(2), face: 0 },
              { s: '벗어남', cast: '소혜성', by: TY, mv: RGO, face: 0 },
              { s: '산개라면', cast: '혜성', by: TY, mv: SPR8, face: 0, mk: R8, mkc: ORA },
              { s: '쉐어라면', cast: '대혜성', by: TY, bm: { [TY]: [0, -40] }, mv: STK([0, 2]), face: 180, mk: ['H1'], mkc: GRN }
            ],
            roles: [['산개 북서 안쪽', ''], ['산개 북동 안쪽', ''], ['산개 서쪽 바깥', '광역 치유'], ['산개 남쪽 바깥', '광역 치유'], ['산개 남서 안쪽', ''], ['산개 남동 안쪽', ''], ['산개 북쪽 바깥', ''], ['산개 동쪽 바깥', '']],
            kp: ['시계 방향 세 번', '산개 · 쉐어 확인'] },

          { h: '무기 공습 2 → 혜성우 2: 남은 하나가 나옴', en: 'Assault Evolved 2 · Void Stardust 2', cast: '무기 공습',
            d: [...D0({ xy: [0, -40] }), WPN(SW, W3[SW], 0, 1), WPN(AX, W3[AX], 0, 1), WPN(SC1, W3[SC1], 0, 2), DNT(W3[SC1], 1, 'warn'), DNT(W3[SC1], 2), ...FAN(W3[SC1], HD(W3[AX], W3[SC1]), 2), ...CIR(VAL(CV2[0]), 30, 3, 'warn'), ...CIR(VAL(CV2[0]), 30, 4), ...CIR(VAL(CV2[1]), 30, 4, 'warn'), ...CIR(VAL(CV2[1]), 30, 5), ...CIR(VAL(CV2[2]), 30, 5, 'warn'), ...CIR(VAL(CV2[2]), 30, 6), ON('H1', [0, 0], 30, 6, 'buf', 6, { c: GRN })],
            cap: '무기 셋을 앞 카드와 똑같이 처리(1분 35초부터 약 5초 간격) → 셋째 무기 바로 뒤에 소혜성 세 번 → 첫 혜성우가 산개였으면 이번에는 쉐어, 쉐어였으면 산개',
            start: 0,
            steps: [
              '[무기 공습] 마지막 무기(예시 낫) 차례: 무기 곁에 머리 기준 8방향.',
              '[무기 공습] 부채꼴을 하나씩 받고: 끝나면 곧바로 무대 가운데로 모임.',
              '[소혜성] 첫 원은 모두 모여서 유도: 겹쳐 두면 피할 자리가 넓음.',
              '[소혜성] 네 갈래로 흩어지며 둘째 원: 남은 원에서 6m 넘게.',
              '[소혜성] 같은 방향으로 더 벌어지며 셋째 원: 가운데는 비워 둠.',
              '[대혜성] 앞에서 산개였으면 이번에는 쉐어(예시): 빈 가운데로 모임.'
            ],
            seq: [
              { s: '낫 차례', cast: '무기 공습', by: TY, form: FM(AX), bm: LEAP(W3[AX]), mv: CLK(18.5, HD(W3[AX], W3[SC1]), W3[SC1]), face: HD(W3[AX], W3[SC1]), mk: [] },
              { s: '낫', cast: '무기 공습', by: TY, form: FM(SC1), bm: LEAP(W3[SC1]), face: HD(W3[AX], W3[SC1]), mk: R8, mkc: ORA },
              { s: '모여서 첫 원', cast: '소혜성', by: TY, form: FM(''), mv: CV2[0], face: 0, mk: [] },
              { s: '둘째 원', cast: '소혜성', by: TY, mv: CV2[1], face: 0 },
              { s: '셋째 원', cast: '소혜성', by: TY, bm: LEAP([0, -40]), mv: CV2[2], face: 180 },
              { s: '쉐어', cast: '대혜성', by: TY, mv: STK([0, 2]), face: 180, mk: ['H1'], mkc: GRN }
            ],
            roles: [['북쪽', ''], ['북쪽', ''], ['서쪽', '광역 치유'], ['동쪽', '광역 치유'], ['남쪽', ''], ['남쪽', ''], ['서쪽', ''], ['동쪽', '']],
            kp: ['첫째와 반대'] }
        ] },

      { id: 'ar11s1', name: '지배의 검', color: '#d0a040',
        wake: '2분 21초쯤부터 · 전체 피해가 길게 이어짐.',
        cards: [
          { h: '지배의 검무 → 폭발 + 폭군의 허리케인: 선 사이에서 둘씩', en: 'Dance of Domination · Eye of the Hurricane', cast: '지배의 검무',
            d: [...D0({ xy: [0, -40] }), ...EXW(2, 3), ...EXP(3, 'warn'), ...EXP(4), ...['T1', 'T2', 'H1', 'H2'].map(r => ON(r, EXS[r], 30, 4, 'buf', 4, { c: GRN }))],
            cap: '지배의 검무 = 전체 피해가 이어지고 흰 선 여섯이 남음 → 폭발(폭 10m)과 동시에 폭군의 허리케인 = 탱커와 힐러 또는 딜러 네 명에게 반지름 6m, 둘씩 나눠 맞음 · 선이 없는 쪽을 남쪽으로 놓고 셈',
            start: 0,
            steps: [
              '[무기 생성: 지배의 검] 가장 큰 검을 만듦: 경감과 광역 치유를 켬.',
              '[지배의 검무] 전체 피해가 이어지고 흰 선이 남음: 가로선이 없는 쪽을 찾음(예시 남쪽).',
              '[폭발] 홀수조는 왼쪽, 짝수조는 오른쪽: 탱커 · 근거리는 옆 세모, 힐러 · 원거리는 빈 쪽 끝.',
              '[폭군의 허리케인] 선이 터지는 동시에 둘씩 나눠 맞음: 짝과 붙어 있음.'
            ],
            seq: [
              { s: '큰 검', cast: '무기 생성: 지배의 검', by: TY, form: FM(SW), bm: { [TY]: C0 }, mv: HOME, face: 'T1', mk: [] },
              { s: '이어지는 피해', cast: '지배의 검무', by: TY, face: 'T1', hits: { n: 8 }, tint: FLASH },
              { s: '짝끼리', cast: '폭발', by: TY, mv: EXS, face: 0 },
              { s: '폭발 · 쉐어', cast: '폭군의 허리케인', by: TY, face: 0, mk: TH, mkc: GRN }
            ],
            roles: [['왼쪽 세모', '경감'], ['오른쪽 세모', '경감'], ['빈 쪽 왼편', '광역 치유'], ['빈 쪽 오른편', '광역 치유'], ['T1과 짝', ''], ['T2와 짝', ''], ['H1과 짝', ''], ['H2와 짝', '']],
            sw: { 2: '옆 세모는 폭이 좁음 → 보스 원의 선에서 조금 물러난 자리.' },
            kp: ['선 없는 쪽 = 남쪽', '둘씩'] },

          { h: '남은 맹격 → 대소용돌이 → 무기 여섯 가운데 셋', en: 'Charybdistopia · Ultimate Trophy Weapons · Assault Apex', cast: '무기 맹공습',
            d: [...D0(), WPN(SW, W6[0][1], 2, 3, { dl: 0.05 }), WPN(SC1, W6[1][1], 2, 4, { dl: 0.2 }), WPN(AX, W6[2][1], 2, 5, { dl: 0.35 }), ...[3, 4, 5].map(i => WPN(W6[i][0], W6[i][1], 2, 0, { dl: 0.05 + i * 0.15 })),
              ...XR(W6[0][1], W6H[0], 2, 'warn'), ...XR(W6[0][1], W6H[0], 3), ...HAY(W6[0][1], HLF(W6[0][1], W6H[0]), 3), DNT(W6[1][1], 3, 'warn'), DNT(W6[1][1], 4), ...FAN(W6[1][1], W6H[1], 4), ZC(W6[2][1], 40, 4, 'warn'), ZC(W6[2][1], 40, 5), ON('H1', [-10, -4], 30, 5, 'buf', 5, { c: GRN })],
            cap: '2분 44초 남은 맹격(낫이나 도끼) → 폭군의 대소용돌이 = 모두 체력 1 → 무기 여섯이 하나씩 나타남 · 둘째가 나온 방향(시계나 반시계)으로 끝까지 돎 · 공격 방식은 무기 공습과 같음 · 자리는 예시',
            start: 0,
            steps: [
              '[폭군의 대소용돌이] 모두 체력이 1이 됨: 남은 맹격 뒤에는 회복하지 말고 여기서 광역 회복.',
              '[궁극의 무기 트로피] 첫째가 7시에 나옴(예시): 5시면 시계 반대 방향, 7시면 시계 방향으로 돎.',
              '[무기 맹공습] 첫째 검: 머리에서 홀수조 7시, 짝수조 5시로 넷씩.',
              '[무기 맹공습] 둘째 낫: 곧바로 낫 곁 8방향, 멀리 있던 조는 서두름.',
              '[무기 맹공습] 셋째 도끼: 가운데에서 여덟이 나눠 맞음.'
            ],
            seq: [
              { s: '체력 1', cast: '폭군의 대소용돌이', by: TY, form: FM(''), mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '첫째 7시', cast: '궁극의 무기 트로피', by: TY, mv: HLF(W6[0][1], W6H[0]), face: W6H[0] },
              { s: '검', cast: '무기 맹공습', by: TY, form: FM(SW), bm: LEAP(W6[0][1]), face: W6H[0], mk: ['H1', 'H2'], mkc: GRN },
              { s: '낫', cast: '무기 맹공습', by: TY, form: FM(SC1), bm: LEAP(W6[1][1]), mv: CLK(18.5, W6H[1], W6[1][1]), face: W6H[1], mk: R8, mkc: ORA },
              { s: '도끼', cast: '무기 맹공습', by: TY, form: FM(AX), bm: LEAP(W6[2][1]), mv: STK([-10, -4]), face: W6H[2], mk: ['H1'], mkc: GRN }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '검 다음이 낫이면 한 조가 멀리 떨어져 있음 → 쉐어를 맞자마자 달림.' },
            kp: ['첫째 7시 = 시계', '첫째 5시 = 반시계'] },

          { h: '맹공습 뒤 셋 → 대소용돌이 넷의 강풍: 둘씩 바깥으로', en: 'Assault Apex · Powerful Gust', cast: '무기 맹공습',
            d: [...D0({ xy: W6[2][1] }), ...[3, 4, 5].map(i => WPN(W6[i][0], W6[i][1], 0, i - 1)), WHL(0, W6[2][1], 1, 6), WHL(1, W6[3][1], 3, 6), WHL(2, W6[4][1], 4, 6), WHL(3, W6[5][1], 5, 6),
              ...[[2, 1], [3, 3], [4, 4], [5, 5]].map(([i, a]) => WHZ(W6[i][1], a, 6)), ...XR(W6[3][1], W6H[3], 1, 'warn'), ...XR(W6[3][1], W6H[3], 2), ...HAY(W6[3][1], HLF(W6[3][1], W6H[3]), 2), ZC(W6[4][1], 40, 2, 'warn'), ZC(W6[4][1], 40, 3), ON('H1', [8, -6], 30, 3, 'buf', 3, { c: GRN }), DNT(W6[5][1], 3, 'warn'), DNT(W6[5][1], 4), ...FAN(W6[5][1], W6H[5], 4),
              ...Object.keys(GST).map(r => CN(W6[GSW[r]][1], HD(W6[GSW[r]][1], GST[r]), 45, 6, 'bad', 6, { ok: [r], c: ORA }))],
            cap: '셋째부터 여섯째 무기 자리에 대소용돌이가 남음(닿으면 넉백과 디버프) · 여섯째는 늘 12시 → 강풍 = 대소용돌이마다 가장 가까운 두 명에게 부채꼴 → 둘씩 붙어 바깥으로',
            start: 0,
            steps: [
              '[무기 맹공습] 넷째 검(예시 남쪽): 머리에서 홀수조 7시, 짝수조 5시 자리로.',
              '[무기 맹공습] 넷씩 나눠 맞음: 동쪽에는 벌써 대소용돌이가 있음.',
              '[무기 맹공습] 다섯째 도끼: 대소용돌이와 도끼를 피해 가운데에서 여덟이 모임.',
              '[무기 맹공습] 여섯째 낫은 늘 12시: 낫 곁에 머리 기준 8방향.',
              '[강풍] 보스가 가운데로 돌아감: 대소용돌이마다 두 명씩 바깥쪽으로 붙음.',
              '[강풍] 가까운 두 명에게 부채꼴이 하나씩: 무대 밖을 보게 벌려 둠.'
            ],
            seq: [
              { s: '검 자리', cast: '무기 맹공습', by: TY, mv: HLF(W6[3][1], W6H[3]), face: W6H[3], mk: [] },
              { s: '검', cast: '무기 맹공습', by: TY, form: FM(SW), bm: LEAP(W6[3][1]), face: W6H[3], mk: ['H1', 'H2'], mkc: GRN },
              { s: '도끼', cast: '무기 맹공습', by: TY, form: FM(AX), bm: LEAP(W6[4][1]), mv: STK([8, -6]), face: W6H[4], mk: ['H1'], mkc: GRN },
              { s: '낫 12시', cast: '무기 맹공습', by: TY, form: FM(SC1), bm: LEAP(W6[5][1]), mv: CLK(18.5, W6H[5], W6[5][1]), face: W6H[5], mk: R8, mkc: ORA },
              { s: '둘씩 바깥', cast: '강풍', by: WH, form: FM(''), bm: LEAP(C0), mv: GST, face: 0, mk: [] },
              { s: '부채꼴', cast: '강풍', by: WH, face: 0 }
            ],
            roles: [['북쪽 오른편', ''], ['남쪽 왼편', ''], ['서쪽 위편', '광역 치유'], ['동쪽 아래편', '광역 치유'], ['서쪽 아래편', ''], ['남쪽 오른편', ''], ['북쪽 왼편', ''], ['동쪽 위편', '']],
            sw: { 4: '부채꼴은 가까운 두 명을 따라감 → 안쪽에 남아 있으면 다른 조까지 맞음.' },
            kp: ['여섯째 = 12시', '강풍 = 바깥'] },

          { h: '불멸의 지배자 → 유일무이 = 아주 큰 전체 피해', en: 'Immortal Reign · One and Only', cast: '유일무이',
            d: [...D0()],
            cap: '불멸의 지배자 = 보스의 모습이 바뀜 · 유일무이 = 4분 2초쯤 시전이 긴 큰 전체 피해 · 끝나면 보스가 남쪽을 보고 바로 화염 기류',
            start: 0,
            steps: [
              '[불멸의 지배자] 갈기와 꼬리가 돋음: 피해는 없으니 경감을 준비.',
              '[유일무이] 큰 전체 피해: 경감을 겹치고 T2는 남쪽에 설 준비.'
            ],
            seq: [
              { s: '모습이 바뀜', cast: '불멸의 지배자', by: TY, form: FM('야수'), mv: HOME, face: 180, mk: [] },
              { s: '큰 전체 피해', cast: '유일무이', by: TY, face: 180, tint: { c: '#ff6a70', a: 0.2 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['경감 겹치기'] }
        ] },

      { id: 'ar11s2', name: '궤도선', color: ORA,
        wake: '4분 14초쯤부터 · 8분 14초에 한 번 더.',
        cards: [
          { h: '화염 기류 = 두 번 이어지는 직선: T2가 혼자 무적', en: 'Great Wall of Fire', cast: '화염 기류',
            d: [...D0(YA), RAY(C0, [0, 32], 30, 1, 'warn'), RAY(C0, [0, 32], 30, 2, 'bad', 2, { ok: ['T2'] }), RAY(C0, [0, 32], 30, 3, 'warn'), RAY(C0, [0, 32], 30, 4), RAY(C0, GW2, 30, 3, 'warn'), RAY(C0, GW2, 30, 4, 'bad', 4, { ok: ['T2'] }), RAY(C0, GW2, 30, 5, 'warn'), RAY(C0, GW2, 30, 6)],
            cap: '화염 기류 = 적개심 1위에게 폭 6m 직선 두 번(한 번에 약 40만) · 지나간 자리가 잠시 뒤 한 번 더 터짐(폭발) · 맨 앞 사람은 화염 저항이 낮아짐 → T2가 무적으로 둘 다(T2가 나이트면 T1)',
            start: 0,
            steps: [
              '[화염 기류] 보스가 남쪽을 봄: T2가 혼자 남쪽 앞에 서고 나머지는 북쪽.',
              '[화염 기류] 첫 직선을 무적으로 받음: 다른 사람은 들어가지 않음.',
              '[화염 기류] 첫 직선 자리가 다시 빛남: T2는 옆으로 비켜 둘째 직선을 부름.',
              '[폭발] 첫 자리가 터지는 사이 둘째 직선을 받음: 아직 무적 안.',
              '[화염 기류] 둘째 자리도 다시 빛남: T2는 처음 자리로 되돌아옴.',
              '[폭발] 둘째 자리가 터지고 끝: T1이 도발해 보스 머리를 북쪽으로.'
            ],
            seq: [
              { s: 'T2 혼자', cast: '화염 기류', by: TY, aggro: 'T2', mv: GWN, face: 180, mk: ['T2'], mkc: TBC },
              { s: '첫 직선', cast: '화염 기류', by: TY, face: 180, hits: { n: 1, on: ['T2'] }, mk: ['T2'], mkc: TBC },
              { s: '옆으로', cast: '화염 기류', by: TY, mv: { T2: GW2 }, face: HD(C0, GW2), mk: ['T2'], mkc: TBC },
              { s: '둘째 직선', cast: '폭발', by: TY, face: HD(C0, GW2), hits: { n: 1, on: ['T2'] }, mk: ['T2'], mkc: TBC },
              { s: '되돌아옴', cast: '화염 기류', by: TY, mv: { T2: [6, 34] }, face: 180, mk: [] },
              { s: '폭발', cast: '폭발', by: TY, aggro: 'T1', face: 0 }
            ],
            roles: [['북쪽 · 뒤에 도발', ''], ['남쪽 앞', '무적'], ['북쪽', '단일 치유'], ['북쪽', '단일 치유'], ['북쪽', ''], ['북쪽', ''], ['북쪽', ''], ['북쪽', '']],
            kp: ['T2 무적', '옆으로 → 되돌아옴'] },

          { h: '궤도선 + 화염과 꼬리: 둘째 선 쪽 → 반대 → 다시', en: 'Orbital Omen · Fire and Fury', cast: '궤도선',
            d: [...D0(YA), ...ORP(0, 1, 2), ...ORW(0, 1, 2), ...ORP(1, 2, 3), ...ORW(1, 2, 3), ...ORP(2, 3, 4), ...ORW(2, 3, 4), ...ORP(3, 4, 4), ...ORW(3, 4, 4),
              CN(C0, 0, 90, 2, 'warn'), CN(C0, 180, 90, 2, 'warn'), CN(C0, 0, 90, 3), CN(C0, 180, 90, 3), ...ORL(0, 3), ...ORL(1, 4), ...ORL(2, 5), ...ORL(3, 5)],
            cap: '궤도선 = 세로 하나 · 가로 하나씩 네 번 나타나는 흰 선이 나온 순서대로 폭 10m로 터짐 · 둘째 묶음은 늘 보스 원 안쪽 · 화염과 꼬리 = 보스 앞뒤 90도 → 보스 머리는 북쪽이나 남쪽 고정 · 자리는 예시',
            start: 0,
            steps: [
              '[궤도선] 첫 세로선과 가로선: 신경 쓰지 말고 보스 곁에서 둘째를 기다림.',
              '[궤도선] 둘째 선이 보스 안쪽에 나옴(예시 남동): 보스 옆이면서 둘째 선 쪽인 남동으로.',
              '[화염과 꼬리] 앞뒤 부채꼴과 첫 선이 터짐: 시전이 끝나자마자 움직일 준비.',
              '[궤도선] 둘째 선이 터짐: 반대편인 북서 안쪽으로.',
              '[궤도선] 셋째와 넷째 선은 바깥쪽(예시): 처음 자리로 돌아와 마침.'
            ],
            seq: [
              { s: '첫 선', cast: '궤도선', by: TY, mv: MAP(OR8, p => [p[0] + 2, p[1] - 14]), face: 0, mk: [] },
              { s: '둘째 선 확인', cast: '궤도선', by: TY, mv: OR8, face: 0 },
              { s: '부채꼴 + 첫 선', cast: '화염과 꼬리', by: TY, face: 0 },
              { s: '반대편', cast: '궤도선', by: PT, mv: ORN, face: 0 },
              { s: '되돌아옴', cast: '궤도선', by: PT, mv: OR8, face: 0 }
            ],
            roles: [['보스 머리 고정', ''], ['', ''], ['', '광역 치유'], ['', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '터지는 모습을 보고 움직이면 늦음 → 화염과 꼬리 시전이 끝나는 순간 바로 반대편.' },
            kp: ['둘째 선 쪽 → 반대 → 다시'] }
        ] },

      { id: 'ar11s3', name: '메테오 레인', color: '#8a5a48',
        wake: '4분 53초쯤 · 돌 셋이 한 줄로 남아야 삼형제별을 넘김.',
        cards: [
          { h: '돌 1차 = 힐러 둘: 11시 · 1시에 돌 놓기', en: 'Meteorain · Fearsome Fireball · Cosmic Kiss', cast: '메테오 레인',
            d: [...D0(YA), ON('H1', RK.H1, 20, 2, 'warn'), ON('H2', RK.H2, 20, 2, 'warn'), ON('H1', RK.H1, 20, 3, 'bad', 3, { ok: ['H1'], c: ORA }), ON('H2', RK.H2, 20, 3, 'bad', 3, { ok: ['H2'], c: ORA }), RAY(C0, [0, 40], 30, 2, 'warn'), RAY(C0, [0, 40], 30, 3, 'buf', 3, { c: GRN })],
            cap: '메테오 레인 = 보스와 가장 가까운 두 명에게 표식, 세 번 → 착탄(반지름 4m) 자리에 돌 · 거대한 화염 = 표식이 없는 딜러나 힐러에게 폭 6m 직선 쉐어, 맨 앞 사람이 가장 아픔',
            start: 0,
            steps: [
              '[메테오 레인] 힐러 둘만 보스에게 바짝: 탱커와 딜러는 6시에서 기다림.',
              '[착탄] 표식이 붙은 H1은 11시, H2는 1시 보스 원 가장자리로: 돌이 될 자리.',
              '[거대한 화염] 돌이 떨어지는 동시에 직선 쉐어: 탱커가 앞에 서서 남쪽 여섯이 나눠 맞음.'
            ],
            seq: [
              { s: '힐러가 가까이', cast: '메테오 레인', by: TY, mv: MR0, face: 180, mk: [] },
              { s: '11시 · 1시', cast: '거대한 화염', by: TY, mv: { H1: RK.H1, H2: RK.H2 }, face: 180, mk: ['H1', 'H2'], mkc: ORA },
              { s: '착탄 · 직선', cast: '거대한 화염', by: TY, face: 180, hits: { n: 1 }, mk: ['H1', 'H2'], mkc: ORA }
            ],
            roles: [['남쪽 맨 앞', '방어 기술'], ['남쪽 맨 앞', '방어 기술'], ['11시 돌', '광역 치유'], ['1시 돌', '광역 치유'], ['남쪽', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', '']],
            sw: { 0: '보스와 가장 가까운 둘이 표식을 받음 → 나머지는 보스 원 밖으로 확실히.' },
            kp: ['힐러 → 홀수 → 짝수'] },

          { h: '돌 2차 = D1 · D3: 1시 돌 뒤에서 직선 쉐어', en: 'Foregone Fatality · Fearsome Fireball', cast: '거대한 화염',
            d: [...D0(YA), ROCK(0, RK.H1, 1), ROCK(1, RK.H2, 1, 4, { nh: 1 }), PORT(0, [-106, -30], 1, 3), PORT(1, [106, -10], 1, 3), TE(PT, 'T1', [-106, -30], [-58, -28], 1, 3, TBC), TE(PT + '#2', 'T2', [106, -10], [50, -8], 1, 3, TBC),
              ON('D1', RK.D1, 20, 2, 'bad', 2, { ok: ['D1'], c: ORA }), ON('D3', RK.D3, 20, 2, 'bad', 2, { ok: ['D3'], c: ORA }), RAY(C0, RK.H2, 30, 1, 'warn'), RAY(C0, RK.H2, 30, 2, 'buf', 2, { c: GRN }), ROCK(2, RK.D1, 3), ROCK(3, RK.D3, 3), ZC(RK.H2, 40, 3, 'warn'), ZC(RK.H2, 40, 4)],
            cap: '필멸선 = 포탈 둘이 돌에 잇는 탱커 줄(약 45만) · 끊지 못하면 돌이 부서짐 · T1은 11시 돌들, T2는 1시부터 7시까지의 돌 · 직선 쉐어를 맞은 돌은 반지름 8m로 터짐',
            start: 0,
            steps: [
              '[필멸선] 돌에 이어진 줄을 탱커가 하나씩 가로챔: D1은 5시, D3은 11시 돌 뒤, 나머지 넷은 1시 돌 뒤.',
              '[거대한 화염] 1시 돌이 직선을 먼저 막아 줌: 돌 뒤 넷이 나눠 맞고 새 돌 둘이 떨어짐.',
              '[폭발] 맞은 1시 돌이 터지려 함: 모두 돌에서 8m 넘게 물러나고 D2 · D4는 보스에게 바짝.',
              '[폭발] 1시 돌이 터짐: 본대는 5시 돌 뒤로 넘어감.'
            ],
            seq: [
              { s: '줄 · 1시 돌 뒤', cast: '거대한 화염', by: TY, mv: S({ T1: [-58, -28], T2: [50, -8], D1: RK.D1, D3: RK.D3 }, BHD(['H1', 'H2', 'D2', 'D4'], 45)), face: 45, mk: ['T1', 'T2'], mkc: TBC },
              { s: '직선 · 착탄', cast: '거대한 화염', by: TY, face: 45, hits: { n: 1 }, mk: ['D1', 'D3'], mkc: ORA },
              { s: '돌에서 멀리', cast: '메테오 레인', by: TY, mv: S({ T1: [-60, 0], T2: [70, 24], D1: [40, 52], H1: [28, 62], H2: [52, 62], D3: [-66, -24] }, { D2: [-8, 20], D4: [-20, 8] }), face: 135, mk: [] },
              { s: '1시 돌 폭발', cast: '폭발', by: CO + '#2', mv: { D2: RK.D2, D4: RK.D4 }, face: 135, mk: ['D2', 'D4'], mkc: ORA }
            ],
            roles: [['11시 돌 줄', '방어 기술'], ['1시~7시 돌 줄', '방어 기술'], ['1시 돌 뒤', '광역 치유'], ['1시 돌 뒤', '광역 치유'], ['5시 돌', ''], ['1시 돌 뒤', ''], ['11시 둘째 돌', ''], ['1시 돌 뒤', '']],
            kp: ['돌이 앞 · 사람이 뒤', '맞은 돌 = 폭발'] },

          { h: '돌 3차 = D2 · D4: 5시 돌 뒤 → 7시 돌 뒤', en: 'Fearsome Fireball 3 · 4', cast: '거대한 화염',
            d: [...D0(YA), ROCK(0, RK.H1), ROCK(3, RK.D3), ROCK(2, RK.D1, 0, 4, { nh: 1 }), PORT(0, [-106, -56], 1, 5), PORT(1, [60, 106], 1, 5), TE(PT, 'T1', [-106, -56], [-78, -44], 1, 5, TBC), TE(PT + '#2', 'T2', [60, 106], [60, 40], 1, 5, TBC),
              ON('D2', RK.D2, 20, 2, 'bad', 2, { ok: ['D2'], c: ORA }), ON('D4', RK.D4, 20, 2, 'bad', 2, { ok: ['D4'], c: ORA }), RAY(C0, RK.D1, 30, 1, 'warn'), RAY(C0, RK.D1, 30, 2, 'buf', 2, { c: GRN }), ROCK(4, RK.D2, 3, 6, { nh: 1 }), ROCK(5, RK.D4, 3), ZC(RK.D1, 40, 3, 'warn'), ZC(RK.D1, 40, 4), RAY(C0, RK.D2, 30, 4, 'warn'), RAY(C0, RK.D2, 30, 5, 'buf', 5, { c: GRN }), ZC(RK.D2, 40, 6, 'bad', 6)],
            cap: '같은 순서를 두 번 더: 5시 돌 뒤에서 셋째 직선, 7시 돌 뒤에서 넷째 직선 · 맞은 돌은 차례로 터지고 11시의 돌 셋만 남음',
            start: 0,
            steps: [
              '[필멸선] 줄은 이번에도 탱커가 받음: D2는 7시, D4는 11시 셋째 돌 자리, 나머지는 5시 돌 뒤.',
              '[거대한 화염] 5시 돌이 막아 주는 직선을 나눠 맞음: 새 돌 둘이 떨어짐.',
              '[폭발] 맞은 5시 돌이 터지려 함: 본대는 7시 쪽으로 물러남.',
              '[거대한 화염] 5시 돌이 터지고 다음 직선: D4만 빼고 7시 돌 뒤로.',
              '[거대한 화염] 7시 돌이 막아 주는 마지막 직선을 나눠 맞음: 끝나면 바로 11시로.',
              '[폭발] 7시 돌이 터짐: 11시에 한 줄로 남은 돌 셋 쪽으로 달림.'
            ],
            seq: [
              { s: '5시 돌 뒤', cast: '거대한 화염', by: TY, mv: S({ T1: [-78, -44], T2: [60, 40], D2: RK.D2, D4: RK.D4 }, BHD(['H1', 'H2', 'D1', 'D3'], 135)), face: 135, mk: ['D2', 'D4'], mkc: ORA },
              { s: '셋째 직선', cast: '거대한 화염', by: TY, face: 135, hits: { n: 1 }, mk: ['D2', 'D4'], mkc: ORA },
              { s: '물러남', cast: '거대한 화염', by: TY, mv: { H1: [-36, 60], H2: [-24, 70], D1: [-48, 48], D3: [-36, 78], D2: [-60, 58], T2: [72, 60], D4: [-60, -80] }, face: 225, mk: [] },
              { s: '7시 돌 뒤', cast: '거대한 화염', by: TY, mv: S(BHD(['D2', 'D1', 'H1', 'H2'], 225), { D3: [-52, 52] }), face: 225, mk: ['T1', 'T2'], mkc: TBC },
              { s: '넷째 직선', cast: '거대한 화염', by: TY, face: 225, hits: { n: 1 }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '11시로', cast: '폭발', by: CO + '#5', mv: GO(['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], [[-78, -44], [-40, -76], [-84, -16], [-72, -8], [-88, -32], [-66, -20], [-96, -20], [-60, -80]]), face: 315, mk: [] }
            ],
            roles: [['11시 돌 줄', '방어 기술'], ['1시~7시 돌 줄', '방어 기술'], ['5시 → 7시', '광역 치유'], ['5시 → 7시', '광역 치유'], ['5시 → 7시', ''], ['7시 돌', ''], ['5시 → 7시', ''], ['11시 셋째 돌', '']],
            kp: ['11시에 돌 셋 남기기'] },

          { h: '폭군 강하: 삼형제별 = 돌 셋이 한 줄인 11시 끝', en: 'Triple Tyrannhilation', cast: '폭군 강하: 삼형제별',
            d: [...D0(YA), ROCK(0, RK.H1, 0, 2), ROCK(3, RK.D3, 0, 3), ROCK(5, RK.D4, 0, 4), SHB([RK.H1, RK.D3, RK.D4], 1, 'warn'), SHB([RK.H1, RK.D3, RK.D4], 2), SHB([RK.D3, RK.D4], 3), SHB([RK.D4], 4)],
            cap: '폭군 강하: 삼형제별 = 온 무대 즉사 충격파 세 번 · 한 번마다 보스와 가까운 돌이 하나씩 부서짐 → 돌 셋 뒤인 11시 꼭지점 · 돌 뒤 그림자는 여덟 명이 보이게 넓게 그림',
            start: 0,
            steps: [
              '[폭군 강하: 삼형제별] 시전이 반쯤 지나면: 모두 11시 꼭지점, 셋째 돌 뒤로.',
              '[충격파] 첫 충격파: 첫째 돌이 부서짐.',
              '[충격파] 둘째 충격파: 둘째 돌이 부서짐.',
              '[충격파] 셋째 충격파: 마지막 돌까지 부서지고 끝.'
            ],
            seq: [
              { s: '11시 끝', cast: '폭군 강하: 삼형제별', by: TY, mv: COR8, face: 315, mk: [] },
              { s: '하나', cast: '충격파', by: TY, face: 315 },
              { s: '둘', cast: '충격파', by: TY, face: 315 },
              { s: '셋', cast: '충격파', by: TY, face: 315 }
            ],
            roles: RL(), sw: { 0: '7시 돌이 아직 터지기 전에 들어가면 폭발에 맞음 → 폭발을 보고 들어가도 늦지 않음.' },
            kp: ['돌 셋 뒤'] },

          { h: '절명격 = 홀수조 서쪽 · 짝수조 동쪽으로 15m 넉백', en: 'Flatliner', cast: '절명격',
            d: [...DW('넓게'), BQ([0, -100], [0, 100], 50, 1, 'warn'), BQ([0, -100], [0, 100], 50, 2, 'bad', 2, { ok: R8 }), AW([-40, 0], [-90, 0], 1), AW([40, 0], [90, 0], 1)],
            cap: '절명격 = 가운데 폭 10m 세로 띠 + 한가운데에서 15m 넉백(넉백 방지 안 통함) → 무대가 둘로 갈라짐 · 날아간 뒤 가볍게 흩어져 선 대상을 바로 확인',
            start: COR8,
            steps: [
              '[절명격] 홀수조는 서쪽, 짝수조는 동쪽: 보스 바로 옆에 섬.',
              '[절명격] 15m 밀려나고 가운데가 무너짐: 무대마다 네 명.'
            ],
            seq: [
              { s: '조대로', cast: '절명격', by: TY, mv: KBS, face: 0, mk: [] },
              { s: '갈라짐', cast: '절명격', by: TY, face: 0, kb: { from: C0, d: 75, arrow: true } }
            ],
            roles: [['서쪽', ''], ['동쪽', ''], ['서쪽', '광역 치유'], ['동쪽', '광역 치유'], ['서쪽', ''], ['동쪽', ''], ['서쪽', ''], ['동쪽', '']],
            kp: ['홀수 서 · 짝수 동'] }
        ] },

      { id: 'ar11s4', name: '갈라진 무대', color: TYC,
        wake: '6분 18초쯤 챔피언 메테오 · 넉백 탑 → 원 셋 → 숨결 · 분노가 두 번.',
        cards: [
          { h: '넉백 탑 1: 가까운 선 = 건너편 · 먼 선 = 같은 무대', en: 'Majestic Meteor · Explosion (towers)', cast: '챔피언 메테오',
            d: [...DW(), ...PW.map((p, i) => PORT(i, p, 1)), ...TWR(TW4, 1, 3), TE(PT, 'D1', PW[0], C0, 1, 3, PUR), TE(PT + '#4', 'D3', PW[3], C0, 1, 3, PUR), TE(PT + '#3', 'T2', PW[2], C0, 1, 3, PUR), TE(PT + '#2', 'D2', PW[1], C0, 1, 3, PUR), PORT(4, [LAN[0], -106], 1, 0, '틈'), PORT(5, [LAN[1], 106], 1, 0, '틈'), ...LAN.map(x => WLN([x, -100], [x, 100], 1, 3))],
            cap: '챔피언 메테오 = 넉백 탑 넷(두 명씩) + 네 명에게 포탈 선 + 무대마다 세로 흰 선 · 폭발(탑) = 탑 가운데에서 25m 넉백(방지 안 통함) → 탑마다 선 하나 · 선 없는 사람 하나 · 선 대상은 예시',
            start: 0,
            steps: [
              '[챔피언 메테오] 네 명에게 포탈 선(예시 T2 · D1 · D2 · D3): 자기 선이 가까운 포탈인지 먼 포탈인지 확인.',
              '[폭발] 탑마다 선 하나와 선 없는 사람 하나: 선 없는 사람과 먼 선은 같은 무대 반대쪽, 가까운 선은 건너편을 향해 섬.',
              '[폭발] 25m 날아감: 무대마다 선 없는 둘과 선 둘이 됨.'
            ],
            seq: [
              { s: '선 확인', cast: '챔피언 메테오', by: TY, mv: { D1: [-64, -34], H1: [-76, -24], D3: [-64, 34], T1: [-76, 24], T2: [64, -34], H2: [76, -24], D2: [64, 34], D4: [76, 24] }, face: 0, mk: ['T2', 'D1', 'D2', 'D3'], mkc: PUR },
              { s: '탑 안 방향', cast: '폭발', by: TY, mv: { D1: [-64, -53], H1: [-78, -41], D3: [-78, 48], T1: [-78, 37], T2: [64, -53], H2: [78, -41], D2: [78, 48], D4: [78, 37] }, face: 0 },
              { s: '넉백', cast: '폭발', by: TY, face: 0, kb: [KBG(TW4[0], 125, ['D1', 'H1']), KBG(TW4[1], 125, ['T2', 'H2']), KBG(TW4[2], 125, ['D4', 'D2']), KBG(TW4[3], 125, ['T1', 'D3'])] }
            ],
            roles: RL(), sw: { 1: '선은 멀수록 피해가 줄어듦 → 가까운 포탈과 이어진 사람만 건너편으로 넘어가 거리를 벌림.' },
            kp: ['가까운 선 = 건너편', '먼 선 · 선 없음 = 같은 무대'] },

          { h: '화염 숨결 + 원 셋 → 흰 선 없는 줄에서 한 줄씩', en: 'Fire Breath · Majestic Meteowrath · Majestic Meteorain', cast: '화염 숨결',
            d: [...DW(), ...PW.map((p, i) => PORT(i, p)), PORT(4, [LAN[0], -106], 0, 0, '틈'), PORT(5, [LAN[1], 106], 0, 0, '틈'), ...LAN.map(x => WLN([x, -100], [x, 100], 0, 4)), ...W1L.map(([p, r]) => TE(NM(PT, PW.indexOf(p)), r, p, C0, 1, 5, PUR)),
              ...CIR(CPD[0], 30, 2, 'warn'), ...CIR(CPD[0], 30, 3), ...CIR(CPD[1], 30, 3, 'warn'), ...CIR(CPD[1], 30, 4), ...LANZ(LAN, 5), ...WRT(W1L, 5), ...BRL(['H1', 'T1', 'D4', 'H2'], B1, 5)],
            cap: '화염 숨결 = 보스와 가까운 네 명에게 폭 6m 직선 · 그사이 모두의 발밑에 반지름 6m 원이 세 번 · 분노의 챔피언 메테오 = 포탈에서 선 대상에게 폭 10m, 멀수록 약함 · 챔피언 메테오선 = 흰 선이 폭 10m',
            start: 0,
            steps: [
              '[화염 숨결] 선 없는 넷이 보스에게 가까이: 선이 있는 넷은 조금 물러나 원 밖으로 나가지 않음.',
              '[화염 숨결] 안쪽 넷에게 표식(예시 T1 · H1 · H2 · D4): 발밑에 첫 원, 넷이 모여 유도.',
              '[챔피언 메테오] 보스 쪽 변을 따라 조금씩: 둘째 원까지 한곳에 겹치지 않게.',
              '[챔피언 메테오선] 셋째 원 뒤 흰 선이 없는 줄로: 표식은 숫자 징 안쪽, 선은 같은 줄의 남북 끝.',
              '[분노의 챔피언 메테오] 숨결 · 선 · 흰 선이 한꺼번에: 저마다 자기 것 하나만 맞음.'
            ],
            seq: [
              { s: '넷이 안쪽', cast: '화염 숨결', by: TY, mv: BR0, face: 0, mk: [] },
              { s: '첫 원', cast: '화염 숨결', by: TY, mv: BRA, face: 0, mk: ['T1', 'H1', 'H2', 'D4'], mkc: ORA },
              { s: '둘째 원', cast: '챔피언 메테오', by: TY, mv: BRB, face: 0, mk: ['T1', 'H1', 'H2', 'D4'], mkc: ORA },
              { s: '빈 줄로', cast: '화염 숨결', by: TY, mv: B1, face: 0, mk: ['T1', 'H1', 'H2', 'D4'], mkc: ORA },
              { s: '한꺼번에', cast: '분노의 챔피언 메테오', by: PT, face: 0, hits: { n: 1 }, mk: ['T2', 'D1', 'D2', 'D3'], mkc: PUR }
            ],
            roles: RL(), sw: { 4: '둘이 겹치면 사망 → 선 대상이 끝에 바짝 붙을수록 안쪽 표식이 안전해짐.' },
            kp: ['표식 = 숫자 징 안쪽', '선 = 남북 끝'] },

          { h: '넉백 탑 2: 선이 없던 네 명이 선을 받음', en: 'Majestic Meteor 2', cast: '챔피언 메테오',
            d: [...DW(), ...PW.map((p, i) => PORT(i, p)), PORT(4, [-105, -106], 1, 0, '틈'), PORT(5, [55, 106], 1, 0, '틈'), ...[-105, 55].map(x => WLN([x, -100], [x, 100], 1, 4)), ...TWR(TW4, 1, 3), TE(PT, 'H1', PW[0], C0, 1, 3, PUR), TE(PT + '#2', 'T1', PW[1], C0, 1, 3, PUR), TE(PT + '#3', 'D4', PW[2], C0, 1, 3, PUR), TE(PT + '#4', 'H2', PW[3], C0, 1, 3, PUR),
              ...W2P.map(([p, r]) => TE(NM(PT, PW.indexOf(p)), r, p, C0, 4, 5, PUR)), ...LANZ([-105, 55], 5), ...WRT(W2P, 5), ...BRL(['D1', 'D3', 'D2', 'T2'], B2P, 5)],
            cap: '첫 번째와 똑같은 순서를 역할만 바꿔 한 번 더 · 이번 예시는 네 선이 모두 가까운 포탈 → 선 넷이 모두 건너편으로 · 흰 선의 줄도 새로 정해짐',
            start: 0,
            steps: [
              '[챔피언 메테오] 앞에서 표식이던 네 명에게 선(예시 H1 · T1 · D4 · H2): 넷 모두 가까운 포탈.',
              '[폭발] 선 넷은 건너편을 향해 섬: 선 없는 넷은 같은 무대 반대쪽.',
              '[폭발] 25m 날아감: 이번에도 무대마다 선 둘, 선 없는 둘.',
              '[화염 숨결] 선 없는 넷이 안쪽에서 표식을 받고 원 셋을 넘긴 뒤: 흰 선 없는 줄로.',
              '[분노의 챔피언 메테오] 한꺼번에 터짐: 저마다 자기 것 하나만 맞음.'
            ],
            seq: [
              { s: '역할 바뀜', cast: '챔피언 메테오', by: TY, mv: { H1: [-64, -34], D3: [-76, -24], T1: [-64, 34], T2: [-76, 24], D4: [64, -34], D2: [76, -24], H2: [64, 34], D1: [76, 24] }, face: 0, mk: ['H1', 'T1', 'D4', 'H2'], mkc: PUR },
              { s: '탑 안 방향', cast: '폭발', by: TY, mv: { H1: [-64, -53], D3: [-78, -41], T1: [-64, 53], T2: [-78, 41], D4: [64, -53], D2: [78, -41], H2: [64, 53], D1: [78, 41] }, face: 0 },
              { s: '넉백', cast: '폭발', by: TY, face: 0, kb: [KBG(TW4[0], 125, ['H1', 'D3']), KBG(TW4[1], 125, ['D4', 'D2']), KBG(TW4[2], 125, ['H2', 'D1']), KBG(TW4[3], 125, ['T1', 'T2'])] },
              { s: '빈 줄로', cast: '화염 숨결', by: TY, mv: B2P, face: 0, mk: ['D1', 'D2', 'D3', 'T2'], mkc: ORA },
              { s: '한꺼번에', cast: '분노의 챔피언 메테오', by: PT, face: 0, hits: { n: 1 }, mk: ['H1', 'T1', 'D4', 'H2'], mkc: PUR }
            ],
            roles: RL(), kp: ['역할만 바뀜'] },

          { h: '거대 메테오 ×5 → 둘씩 탑 → 아르카디아 파괴', en: 'Massive Meteor · Explosion · Arcadion Avalanche', cast: '거대 메테오',
            d: [...DW('갈라짐', {}, 5), ON('T2', [-56, 0], 30, 1, 'buf', 1, { c: GRN }), ON('T1', [56, 0], 30, 1, 'buf', 1, { c: GRN }), ...TWR(TW4, 2, 4), BQ([-125, 0], [-25, 0], 200, 2, 'warn', 4, { c: '#ff9050' }), BQ([-125, 0], [-25, 0], 200, 5), AW([-56, -53], [34, -53], 3), AW([-56, 53], [34, 53], 3), BQ(AVL[0], AVL[1], 200, 5, 'warn'), BQ(AVL[0], AVL[1], 200, 6)],
            cap: '거대 메테오 = 무대마다 넷이 반지름 6m를 다섯 번 → 넉백 탑 넷에 둘씩 · 아르카디아 파괴 = 보스가 보는 무대가 사라짐, 뒤쪽 무대로 건너감 · 보스가 판을 들어 올린 팔 쪽 모서리가 안전 · 방향은 예시',
            start: 0,
            steps: [
              '[거대 메테오] 무대마다 넷이 보스 쪽에 모여 다섯 번 나눠 맞음: 경감을 몰아 씀.',
              '[아르카디아 파괴] 보스가 서쪽 무대를 봄(예시): 둘씩 탑으로 나뉨.',
              '[폭발] 서쪽 넷은 건너편을 향해 섬: 동쪽 넷은 같은 무대 반대쪽.',
              '[폭발] 25m 날아감: 서쪽 무대에 아무도 남지 않음.',
              '[아르카디아 파괴] 보스가 서쪽 무대를 들어 올림: 전력 질주로 판이 안 덮는 모서리(예시 남동)로.',
              '[아르카디아 파괴] 판이 내려침: 모서리에서 무사.'
            ],
            seq: [
              { s: '다섯 번', cast: '거대 메테오', by: TY, mv: S(G4(MW, [-56, 0]), G4(ME, [56, 0])), face: 0, hits: { n: 5 }, mk: ['T1', 'T2'], mkc: GRN },
              { s: '서쪽을 봄', cast: '아르카디아 파괴', by: TY, mv: { H2: [-84, -53], D3: [-72, -53], T2: [-84, 53], D4: [-72, 53], H1: [72, -53], D1: [84, -53], T1: [72, 53], D2: [84, 53] }, face: 270, mk: [] },
              { s: '방향 맞추기', cast: '폭발', by: TY, mv: AVS, face: 270 },
              { s: '건너감', cast: '폭발', by: TY, face: 270, kb: [KBG(TW4[0], 125, ['H2', 'D3']), KBG(TW4[3], 125, ['T2', 'D4']), KBG(TW4[1], 125, ['H1', 'D1']), KBG(TW4[2], 125, ['T1', 'D2'])] },
              { s: '모서리로', cast: '아르카디아 파괴', by: TY, form: FM('들기'), mv: SAFE8, face: 60 },
              { s: '내려침', cast: '아르카디아 파괴', by: TY, form: FM('야수'), face: 60 }
            ],
            roles: [['쉐어', '경감'], ['쉐어', '경감'], ['쉐어', '광역 치유'], ['쉐어', '광역 치유'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['보스 뒤쪽 무대', '든 팔 쪽 모서리'] }
        ] },

      { id: 'ar11s5', name: '메테오 쇄도', color: RED,
        wake: '8분 2초쯤 무대 복구 → 화염 기류와 궤도선 한 번 더 → 8분 57초 메테오 쇄도.',
        cards: [
          { h: '무대 복구 · 화염 기류 2 = T2 → T1 나눠 받기 · 궤도선 2', en: 'Crown of Arcadia · Great Wall of Fire 2', cast: '화염 기류',
            d: [...DW('서붕괴'), RAY(C0, [0, -34], 30, 2, 'buf', 2, { c: RED }), RAY(C0, [0, -34], 30, 3, 'warn'), RAY(C0, [0, -34], 30, 4), BQ(C0, GX3, 30, 3, 'warn'), BQ(C0, GX3, 30, 4, 'buf', 4, { c: RED }), BQ(C0, GX3, 30, 5, 'warn')],
            cap: '아르카디아의 제왕으로 무대가 돌아온 뒤 화염 기류 2: 첫 직선은 T2가 앞, 둘째는 T1이 앞에서 둘이 나눠 맞음 · 이어서 궤도선 2는 처음과 같은 방법 · 끝나면 다시 아르카디아의 제왕',
            start: 0,
            steps: [
              '[아르카디아의 제왕] 전체 피해와 함께 무대가 돌아옴: 탱커 둘은 12시로.',
              '[화염 기류] 첫 직선: T2가 앞, T1이 뒤에서 나눠 맞음.',
              '[화염 기류] 첫 자리가 다시 빛남: 탱커 둘이 옆으로 옮기며 앞뒤를 바꿈.',
              '[화염 기류] 둘째 직선: T1이 앞, T2가 뒤.',
              '[궤도선] 둘째 자리까지 피한 뒤 보스 머리를 12시로 고정: 이어지는 궤도선은 처음과 같은 방법.'
            ],
            seq: [
              { s: '무대 복구', cast: '아르카디아의 제왕', by: TY, mv: HOME, face: 0, tint: FLASH, mk: [] },
              { s: '첫 직선', cast: '화염 기류', by: TY, mv: { T2: [0, -29], T1: [0, -42] }, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T2'], mkc: TBC },
              { s: '앞뒤 바꿈', cast: '화염 기류', by: TY, mv: { T1: GX2, T2: [GX2[0] * 1.42, GX2[1] * 1.42].map(r1) }, face: HD(C0, GX2), mk: ['T1'], mkc: TBC },
              { s: '둘째 직선', cast: '화염 기류', by: TY, face: HD(C0, GX2), hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1'], mkc: TBC },
              { s: '12시 고정', cast: '궤도선', by: TY, mv: S(HOME, { T2: [-22, -20] }), face: 0, mk: [] }
            ],
            roles: [['둘째 직선 앞', '방어 기술'], ['첫 직선 앞', '방어 기술'], ['', '단일 치유'], ['', '단일 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['T2 먼저 · T1 나중'] },

          { h: '메테오 쇄도: 표식 둘은 동서 변 · 여섯은 시계 방향', en: 'Ecliptic Stampede · Mammoth Meteor · Atomic Impact', cast: '메테오 쇄도',
            d: [...D0(YA), ...[[78, -78], [-78, 78]].flatMap(p => [ZC(p, 110, 2, 'warn', 2, { falloff: 0.3 }), ZC(p, 110, 3, 'bad', 3, { falloff: 0.3 })]), ON('H1', AIW[0], 25, 3, 'bad', 3, { ok: ['H1'] }), ON('D4', AIE[0], 25, 3, 'bad', 3, { ok: ['D4'] }), ...[0, 1, 2, 3, 4, 5].flatMap(i => [AIW[i], AIE[i]].map(q => ({ z: 'c', xy: q, r: 25, k: 'bad', clip: 1, fall: 0, sq: i ? i < 3 ? 4 : 5 : 4, gq: 90, ...(i ? { dl: [0, 0.3, 0.6, 0.1, 0.4, 0.75][i] } : {}) }))), ...CIR(VAL(SIX(PQ[0])), 30, 3, 'warn'), ...CIR(VAL(SIX(PQ[0])), 30, 4), ...CIR(VAL(SIX(PQ[1])), 30, 4, 'warn'), ...CIR(VAL(SIX(PQ[1])), 30, 5)],
            cap: '메테오 쇄도 = 보스와 먼 네 명 가운데 둘에게 표식 · 초거대 메테오 = 마주 보는 두 모서리(멀수록 약함) · 융해 착탄 = 표식 자리에 반지름 5m가 여섯 번, 바닥에 남음 · 나머지 여섯 발밑에는 반지름 6m 원이 여섯 번',
            start: S(HOME, { T2: [-22, -20] }),
            steps: [
              '[메테오 쇄도] 탱커와 근거리는 보스에게 바짝, 힐러와 원거리는 6시에 옆으로 늘어섬: H1 · D3 · D4 · H2 순서.',
              '[초거대 메테오] 두 명에게 표식(예시 H1 · D4): 왼쪽 사람은 서쪽 변, 오른쪽 사람은 동쪽 변에서 메테오 반대편으로.',
              '[융해 착탄] 메테오가 떨어지고 표식 자리에 첫 자국: 나머지 여섯은 가운데에 모여 원을 유도.',
              '[융해 착탄] 표식은 변을 따라 네 번 놓음: 여섯은 12시부터 시계 방향으로 조금씩.',
              '[융해 착탄] 마지막 두 번은 안쪽으로 돌아 들어오며: 여섯은 남쪽을 지나 서쪽까지 한 바퀴.'
            ],
            seq: [
              { s: '6시에 한 줄', cast: '메테오 쇄도', by: TY, mv: S({ T1: [-7, -17], T2: [7, -17], D1: [-18, 4], D2: [18, 4] }, { H1: [-36, 34], D3: [-12, 34], D4: [12, 34], H2: [36, 34] }), face: 0, mk: [] },
              { s: '표식 = 반대편', cast: '초거대 메테오', by: TY, mv: { H1: [-93, -50], D4: [93, 50], D3: [-9, 20], H2: [9, 20] }, face: 0, mk: ['H1', 'D4'], mkc: RED },
              { s: '첫 자국', cast: '초거대 메테오', by: TY, mv: SIX(PQ[0]), face: 0, mk: ['H1', 'D4'], mkc: RED },
              { s: '변을 따라', cast: '융해 착탄', by: TY, mv: S({ H1: [-93, 40], D4: [93, -40] }, SIX(PQ[1])), face: 0, mk: ['H1', 'D4'], mkc: RED },
              { s: '안으로', cast: '융해 착탄', by: TY, mv: S({ H1: [[-68, 36], [-64, 4], [-36, 0]], D4: [[68, -36], [64, -4], [42, -24]] }, SIX(PQ[2])), face: 0, mk: ['H1', 'D4'], mkc: RED }
            ],
            roles: [['보스 곁', ''], ['보스 곁', ''], ['남쪽 줄 첫째', '광역 치유'], ['남쪽 줄 넷째', '광역 치유'], ['보스 곁', ''], ['보스 곁', ''], ['남쪽 줄 둘째', ''], ['남쪽 줄 셋째', '']],
            sw: { 3: '자국이 남아서 가운데에 놓으면 탑과 모서리로 갈 길이 막힘 → 끝까지 동서 변에 붙여 놓음.' },
            kp: ['표식 = 동서 변', '여섯 = 시계 방향'] },

          { h: '탑 넷 → 분노: 포탈 반대편 왼쪽 꼭지점', en: 'Cosmic Kiss · Weighty Impact · Majestic Meteowrath', cast: '착탄',
            d: [...D0(YA), ...PUD, ...TWR(TWA.slice(0, 2), 1, 2, '#ff9a60'), ...TWR(TWA.slice(2), 1, 2), ...PC4.map((p, i) => PORT(i, p, 3, 4)), ...C4L.map(([p, r]) => TE(NM(PT, PC4.indexOf(p)), r, p, C0, 3, 4, PUR)), ...C4L.map(([p, r, q]) => RAY(p, q, 50, 4, 'bad', 4, { ok: [r], c: RED }))],
            cap: '착탄 = 1인 탑 둘(탱커, 약 51만) · 겹착탄 = 2인 탑 둘 · 12시부터 시계 방향으로 T1 → T2, D1 → D2, 표식 없던 힐러와 원거리는 H1 → D3 → D4 → H2 → 탑 가운데와 가까웠던 네 명에게 포탈 선',
            start: 0,
            steps: [
              '[착탄] 대각선에 1인 탑과 2인 탑이 둘씩(예시): 1인 탑은 탱커, 2인 탑은 근거리와 원거리 · 힐러 짝.',
              '[겹착탄] 근거리는 탑의 보스 쪽 끝, 짝은 탑 한가운데: 가운데 사람이 다음 선을 받음.',
              '[분노의 챔피언 메테오] 동서남북 포탈이 넷에게 선: 포탈 반대편을 보고 왼쪽 꼭지점으로.',
              '[분노의 챔피언 메테오] 폭 10m 직선 넷이 지나감: 근거리와 표식 둘은 보스 둘레 마름모 안에서 무사.'
            ],
            seq: [
              { s: '탑 나누기', cast: '착탄', by: TY, mv: { T1: [30, -36], T2: [-30, -36], D1: [24, 32], D3: [36, 42], D2: [-24, 32], H2: [-36, 42], H1: [-28, 0], D4: [28, 0] }, face: 0, mk: [] },
              { s: '탑 밟기', cast: '겹착탄', by: TY, mv: { T1: TWA[0], T2: TWA[1], D3: TWA[2], H2: TWA[3], D1: [27, 37], D2: [-27, 37] }, face: 0 },
              { s: '선 → 꼭지점', cast: '분노의 챔피언 메테오', by: PT, mv: S(CNP, INN), face: 0, mk: ['T1', 'T2', 'H2', 'D3'], mkc: PUR },
              { s: '직선 넷', cast: '분노의 챔피언 메테오', by: PT, face: 0, hits: { n: 1 }, mk: ['T1', 'T2', 'H2', 'D3'], mkc: PUR }
            ],
            roles: [['1인 탑 첫째', '방어 기술'], ['1인 탑 둘째', '방어 기술'], ['2인 탑 · 표식', '광역 치유'], ['2인 탑 · 표식', '광역 치유'], ['2인 탑 첫째', ''], ['2인 탑 둘째', ''], ['2인 탑 · 표식', ''], ['2인 탑 · 표식', '']],
            sw: { 2: '북쪽 포탈 → 남동, 동쪽 → 남서, 남쪽 → 북서, 서쪽 → 북동: 넷이 모두 맞으면 가운데에 마름모가 비어 있음.' },
            kp: ['1인 = 탱커', '포탈 반대 왼쪽'] },

          { h: '회전화염: 네 갈래 = 둘씩 · 두 갈래 = 넷씩', en: 'Four-way / Two-way Fireball', cast: '네 갈래 회전화염',
            d: [...D0(YA), ...PUD, ...[45, 135, 225, 315].flatMap(a => [RAY(C0, P(a, 40), 30, 1, 'warn'), RAY(C0, P(a, 40), 30, 2, 'buf', 2, { c: GRN })]), ...[0, 180].flatMap(a => [RAY(C0, P(a, 40), 30, 3, 'warn'), RAY(C0, P(a, 40), 30, 4, 'buf', 4, { c: GRN })])],
            cap: '네 갈래 회전화염 = 보스와 가까운 네 명에게 폭 6m 직선, 둘씩 나눠 맞음 · 두 갈래 회전화염 = 가까운 두 명에게, 넷씩 · 앞사람이 가장 아픔 · 선을 맞은 네 명은 화염 저항이 낮아져 있어 늘 뒤쪽',
            start: 0,
            steps: [
              '[네 갈래 회전화염] 앞자리: 서쪽 표식(예시 H1)은 11시, D1은 1시, 동쪽 표식(D4)은 5시, D2는 7시.',
              '[네 갈래 회전화염] 꼭지점에 있던 넷이 대각선 그대로 들어와 뒤에 섬: 둘씩 나눠 맞음.',
              '[두 갈래 회전화염] 두 갈래라면: D1은 북쪽, D2는 남쪽 맨 앞에서 넷씩.',
              '[두 갈래 회전화염] 북쪽은 11시와 1시, 남쪽은 5시와 7시 꼭지점 사람이 맨 뒤: 넷씩 나눠 맞음.'
            ],
            seq: [
              { s: '앞자리 넷', cast: '네 갈래 회전화염', by: TY, mv: S(CNR, INN), face: 0, mk: [] },
              { s: '둘씩', cast: '네 갈래 회전화염', by: TY, mv: S(INN, { H2: P(315, 34), D3: [[62, -74], P(45, 34)], T1: P(135, 34), T2: [[-62, 74], P(225, 34)] }), face: 0, hits: { n: 1 } },
              { s: '두 갈래라면', cast: '두 갈래 회전화염', by: TY, mv: S({ D1: [0, -16], H1: [0, -28], D2: [0, 16], D4: [0, 28] }, { H2: [-30, -40], D3: [30, -40], T2: [-30, 40], T1: [30, 40] }), face: 0 },
              { s: '넷씩', cast: '두 갈래 회전화염', by: TY, mv: { H2: [-6, -40], D3: [6, -40], T2: [-6, 40], T1: [6, 40] }, face: 0, hits: { n: 1 } }
            ],
            roles: [['5시 뒤 · 남쪽 뒤', ''], ['7시 뒤 · 남쪽 뒤', ''], ['11시 앞 · 북쪽 둘째', '광역 치유'], ['11시 뒤 · 북쪽 뒤', '광역 치유'], ['1시 앞 · 북쪽 맨 앞', ''], ['7시 앞 · 남쪽 맨 앞', ''], ['1시 뒤 · 북쪽 뒤', ''], ['5시 앞 · 남쪽 둘째', '']],
            sw: { 1: '선을 맞은 넷이 앞에 서면 사망 → 늦게 들어오더라도 뒤쪽.' },
            kp: ['네 갈래 = 둘씩', '두 갈래 = 넷씩'] },

          { h: '심장파열격 = 5 · 6 · 7번 탑: 탱커가 전부 → 11분 2초 전멸', en: 'Heartbreak Kick · Heartbreaker', cast: '심장파열격',
            d: [...D0(YA), ...[2, 4, 6].flatMap(n => [ZC(C0, 20, n - 1, 'buf', n - 1, { c: '#ffd860', fall: 0 }), ZC(C0, 20, n, 'buf', n, { c: '#ffd860' })])],
            cap: '심장파열격 = 가운데 반지름 4m 탑에 5번(9분 56초) · 6번(10분 15초) · 7번(10분 36초) · 비면 큰 전체 피해(대충격) · 무적이 없으면 여덟이 경감을 몰아 나눠 맞기 · 심장파괴자 = 11분 2초 전멸 · 보스는 탑이 보이게 북쪽으로 비켜 그림',
            start: 0,
            steps: [
              '[아르카디아의 제왕] 전체 피해 뒤 가운데에 탑: T2만 들어감.',
              '[심장파열격] 1회차 다섯 번: T2가 무적으로 혼자.',
              '[심장파열격] 2회차: 첫 번은 탱커 둘이 같이 들어감.',
              '[심장파열격] 여섯 번 가운데 나머지 다섯 번: T1이 무적으로 혼자.',
              '[심장파열격] 3회차: 탱커 둘이 생존기를 모두 켜고 들어감.',
              '[심장파열격] 일곱 번을 둘이 나눠 맞음: 본대는 공격에만 집중.',
              '[심장파괴자] 11분 2초: 그 전에 처치하지 못하면 전멸.'
            ],
            seq: [
              { s: 'T2 혼자', cast: '심장파열격', by: TY, bm: { [TY]: [0, -40] }, mv: S(PTS, { T2: [0, 0], T1: [-34, 18] }), face: 180, mk: ['T2'], mkc: TBC },
              { s: '다섯 번', cast: '심장파열격', by: TY, form: FM('차기'), face: 180, hits: { n: 5, on: ['T2'] }, mk: ['T2'], mkc: TBC },
              { s: '둘이 한 번', cast: '심장파열격', by: TY, form: FM('야수'), mv: { T1: [-7, 0], T2: [7, 0] }, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: 'T1 혼자', cast: '심장파열격', by: TY, form: FM('차기'), mv: { T2: [34, 18], T1: [0, 0] }, face: 180, hits: { n: 5, on: ['T1'] }, mk: ['T1'], mkc: TBC },
              { s: '다시 둘', cast: '심장파열격', by: TY, form: FM('야수'), mv: { T1: [-7, 0], T2: [7, 0] }, face: 180, mk: ['T1', 'T2'], mkc: TBC },
              { s: '일곱 번', cast: '심장파열격', by: TY, form: FM('차기'), face: 180, hits: { n: 7, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '격노', cast: '심장파괴자', by: TY, form: FM('야수'), bm: { [TY]: C0 }, mv: HOME, face: 'T1', tint: { c: '#ff5a60', a: 0.22 }, mk: [] }
            ],
            roles: [['2회차 무적', '3회차 생존기'], ['1회차 무적', '3회차 생존기'], ['탱커 집중 치유', ''], ['탱커 집중 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['T2 → T1 → 둘이', '11분 2초 전멸'] }
        ] }
    ]))),
    GL: [
      ['검 · 도끼 · 낫', '모여? 흩어져?', '검 = 넷씩 · 도끼 = 가운데 여덟 · 낫 = 8방향.'],
      ['맹공습', '어느 쪽으로 돌아?', '첫째가 7시면 시계, 5시면 시계 반대.'],
      ['궤도선', '어디 서?', '둘째 선 쪽 → 화염과 꼬리 뒤 반대 → 다시.'],
      ['필멸선', '누가 끊어?', 'T1 = 11시 돌들 · T2 = 1시~7시 돌.'],
      ['넉백 탑', '건너가? 남아?', '가까운 포탈 선만 건너편 · 나머지는 같은 무대.'],
      ['메테오 쇄도 선', '어느 꼭지점?', '포탈 반대편의 왼쪽 꼭지점.']
    ],
    EV: [
      ['ar11s0', 11, '아르카디아의 제왕', 'aoe', null, 0, 2],
      ['ar11s0', 25, '무기 맹격', 'tb', 'T1', 1, 2],
      ['ar11s0', 50, '무기 공습 1', 'big', null, 2, 3],
      ['ar11s0', 55, '무기 공습 2', 'big', null, 2, 4],
      ['ar11s0', 61, '무기 공습 3', 'big', null, 2, 5],
      ['ar11s0', 81, '소혜성 ×3', 'big', null, 3, 2],
      ['ar11s0', 90, '혜성 / 대혜성', 'big', null, 3, 5],
      ['ar11s0', 95, '무기 공습 ×3', 'big', null, 4, 2],
      ['ar11s0', 117, '대혜성 / 혜성', 'stack', null, 4, 6],
      ['ar11s0', 123, '아르카디아의 제왕', 'aoe', null, 0, 2],
      ['ar11s1', 146, '지배의 검무', 'aoe', null, 0, 2],
      ['ar11s1', 151, '폭발 · 폭군의 허리케인', 'stack', null, 0, 4],
      ['ar11s1', 164, '무기 맹격(남은 무기)', 'tb', 'T1', null, 0],
      ['ar11s1', 180, '폭군의 대소용돌이', 'aoe', null, 1, 1],
      ['ar11s1', 195, '무기 맹공습 ×6', 'big', null, 1, 3],
      ['ar11s1', 228, '강풍', 'big', null, 2, 6],
      ['ar11s1', 242, '유일무이', 'aoe', null, 3, 2],
      ['ar11s2', 254, '화염 기류 ×2', 'tb', 'T2', 0, 2],
      ['ar11s2', 277, '화염과 꼬리 · 궤도선', 'big', null, 1, 3],
      ['ar11s3', 303, '착탄 1 · 거대한 화염', 'stack', null, 0, 3],
      ['ar11s3', 313, '착탄 2 · 필멸선', 'tb', 'T1', 1, 2],
      ['ar11s3', 323, '착탄 3 · 필멸선', 'tb', 'T1', 2, 2],
      ['ar11s3', 331, '거대한 화염 4', 'stack', null, 2, 5],
      ['ar11s3', 345, '삼형제별(충격파 ×3)', 'big', null, 3, 2],
      ['ar11s3', 364, '절명격(넉백)', 'kb', null, 4, 2],
      ['ar11s4', 391, '넉백 탑 1', 'kb', null, 0, 3],
      ['ar11s4', 406, '숨결 · 분노 1', 'big', null, 1, 5],
      ['ar11s4', 422, '넉백 탑 2', 'kb', null, 2, 3],
      ['ar11s4', 437, '숨결 · 분노 2', 'big', null, 2, 5],
      ['ar11s4', 442, '거대 메테오 ×5', 'stack', null, 3, 1],
      ['ar11s4', 461, '넉백 탑 3', 'kb', null, 3, 4],
      ['ar11s4', 472, '아르카디아 파괴', 'big', null, 3, 6],
      ['ar11s5', 482, '아르카디아의 제왕(복구)', 'aoe', null, 0, 1],
      ['ar11s5', 494, '화염 기류 ×2', 'tb', 'T2', 0, 2],
      ['ar11s5', 516, '궤도선 2', 'big', null, null, 0],
      ['ar11s5', 525, '아르카디아의 제왕', 'aoe', null, 0, 1],
      ['ar11s5', 544, '초거대 메테오 · 융해 착탄', 'big', null, 1, 3],
      ['ar11s5', 560, '착탄 · 겹착탄(탑)', 'tb', 'T1', 2, 2],
      ['ar11s5', 570, '분노의 챔피언 메테오', 'big', null, 2, 4],
      ['ar11s5', 574, '회전화염', 'stack', null, 3, 2],
      ['ar11s5', 583, '아르카디아의 제왕', 'aoe', null, 0, 1],
      ['ar11s5', 596, '심장파열격 ×5', 'tb', 'T2', 4, 2],
      ['ar11s5', 615, '심장파열격 ×6', 'tb', 'T1', 4, 4],
      ['ar11s5', 636, '심장파열격 ×7', 'tb', 'T1', 4, 6],
      ['ar11s5', 662, '심장파괴자(전멸)', 'big', null, 4, 7]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '헤비급(영웅) 3 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1073 아르카디아 선수권: 헤비급(영웅) 3 · 더 타이런트(BNpcName 14305) · 혜성(14306) · 대소용돌이(14307) · 아르카디아의 제왕(B406) · 무기 생성: 맹격(B422 · B423) · 무기 맹격(B40B 6m · B40F 90도) · 충격(B40C 6m) · 집중 참격(B410) · 무기 트로피(B416) · 무기 공습(B417 · B418 8m · B419 5m 밖 · B41A 십자) · 집중 참격파(B41D 폭 6m) · 집중 타격(B41B 6m) · 참격파(B41C) · 혜성우(B412) · 소혜성(B413 6m) · 혜성(B414 6m) · 대혜성(B415 6m) · 무기 생성: 지배의 검(B7BB) · 지배의 검무(B41E~B421 · B7EA) · 폭발(B420 · B7BC 폭 10m · B42E 폭 6m · B438 8m · B444 4m 탑) · 폭군의 허리케인(B424 6m) · 폭군의 대소용돌이(B425) · 궁극의 무기 트로피(B7ED) · 무기 맹공습(B7EE) · 강풍(B427) · 불멸의 지배자(B428) · 유일무이(B42A) · 화염 기류(B42C 폭 6m) · 궤도선(B432 · B433 폭 10m) · 화염과 꼬리(B42F~B431 90도) · 메테오 레인(B434) · 거대한 화염(B43A 폭 6m) · 착탄(B435 4m · B456 1인 탑) · 필멸선(B436) · 폭군 강하: 삼형제별(B43C) · 충격파(B43D) · 절명격(B43F · BA90) · 챔피언 메테오(B440 · B441 6m · B455 6m) · 화염 숨결(B447 폭 6m) · 챔피언 메테오선(B442 폭 10m) · 분노의 챔피언 메테오(B443 · B459 폭 10m) · 거대 메테오(B449 6m) · 아르카디아 파괴(B44A~B451 40m × 40m) · 메테오 쇄도(B452) · 초거대 메테오(B453) · 융해 착탄(B454 5m) · 겹착탄(B457 2인 탑) · 네 갈래 회전화염(B45A · B45B) · 두 갈래 회전화염(B7BD · B7BE) · 심장파열격(B45D · B45E 4m) · 대충격(B461) · 심장파괴자(B462 · B463).'
      + ' 자료: 한국 공략 시트(시각 · 징 · 모든 자리 그림 · 처리 순서) · 공개 타임라인(cactbot r11s) · 공개 모듈(BossmodReborn M11S: 크기 · 포탈 세로줄 네 자리 · 갈라진 무대 크기). 숨결 · 선 자리는 공개 모듈 좌표(서 83~85 · 동 115~117)와 시트 그림을 함께 맞춤.'
      + ' 확인 못 함: 무기가 꽂히는 정확한 자리(시트 그림의 자리를 예시로) · 집중 참격과 참격파 · 강풍 부채꼴의 정확한 각도(약 30도 · 30도 · 45도로 그림) · 궤도선 셋째 · 넷째 묶음의 자리 · 필멸선 포탈이 나오는 변 · 심장파열격 때 보스가 서는 자리 · 포탈의 공식 이름 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 그림에서 자리를 고친 것(예시): 보스 원 안에 서는 사람은 모형과 겹치지 않게 조금 밖으로 · 동서 포탈의 높이는 안쪽 표식이 선에 걸리지 않게 시트보다 조금 가운데로 · 삼형제별의 돌 그림자는 여덟 명이 보이게 넓힘.'
      + ' 그림에서 줄인 것: 둘째 무기 공습의 앞 두 무기 · 소혜성 셋째 원(숨결 때) · 융해 착탄과 여섯 명 발밑 원의 일부 · 궤도선 2 · 아르카디아의 제왕 반복.'
      + ' 엔진 바람: 디버프 남은 시간 표시 · 거리에 따라 약해지는 직선 표시.'
  });
})();
