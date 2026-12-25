/* notes-ew-p6.js — 마의 전당 판데모니움: 연옥편 2 + 연옥편(영웅) 2 (헤게모네)
 * 열쇠 pdn6 · pdns6 · 페이즈 pd6n0~pd6n2 · pd6s0~pd6s4 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 880 · 881 · BNpcName 11381 헤게모네 · 11462 기생생물
 *       · Action 784D~7893 · 79EB~79EF · 7A0F~7A17 · Status 3313~3323 · 3362 · 3400 한글 이름 · 범위)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p6n · p6s) · 공개 모듈(BossmodReborn P6N · P6S 자리 · 크기) · 한섭 파티 공략표와 매크로(징 · 자리)
 * 지형: 한 변 40m 네모(반 20m) → 1m = 5. 10m 칸 열여섯(4 × 4). 떨어지는 곳 없음.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴은 clip:1 로 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const HG = '헤게모네', HGC = '#c0507a', PL = '십자 표식', CR = '엑스 표식', FU = '꽉 찬 표식';
  const PUR = '#8a5ad8', GRN = '#3fae5a', ORA = '#4ab0f0', TBC = '#e0503a', MAG = '#d85aa0', YEL = '#f0c040', BLU = '#4a90e0';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#9a70ff', a: 0.17 };
  const M = 5; // 1m
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const LN = (a, b, sq, gq, c = YEL) => BQ(a, b, 2, sq, 'buf', gq, { c });
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0], rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1), P = (a, r) => [r1(Math.sin(rad(a)) * r), r1(-Math.cos(rad(a)) * r)];
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const S = (...o) => Object.assign({}, ...o);
  const PUT = (list, pts) => Object.fromEntries(list.map((r, i) => [r, pts[i]]));
  const MAP = (o, f) => Object.fromEntries(Object.entries(o).map(([r, v]) => [r, f(v)]));
  // 시작 자리를 안 적은 카드(start: 0)는 첫 장면 자리로 두고 chain 이 앞 카드 끝 자리에서 이어 줌
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return PH; };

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

  /* ---- 바닥 · 칸 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false };
  const GRID = [-50, 0, 50].flatMap(v => [Object.assign({ z: 'band', a: [v, -100], b: [v, 100], w: 0.8, k: 'shade', c: '#8a86a8', env: 1 }), Object.assign({ z: 'band', a: [-100, v], b: [100, v], w: 0.8, k: 'shade', c: '#8a86a8', env: 1 })]);
  const MKS = [{ m: 'A', xy: [0, -88] }, { m: 'B', xy: [88, 0] }, { m: 'C', xy: [0, 88] }, { m: 'D', xy: [-88, 0] }, { m: '1', xy: [50, -50] }, { m: '2', xy: [50, 50] }, { m: '3', xy: [-50, 50] }, { m: '4', xy: [-50, -50] }];
  const D0 = () => [SQ, ...GRID, { b: HG, xy: C0, r: 16, c: HGC, occ: 0.75 }, ...MKS];
  // 칸 (가로 0~3 · 세로 0~3, 북서 = 0,0)
  const CC = (c, r) => [-75 + 50 * c, -75 + 50 * r];
  const CELLS = (list, sq, k, gq, o) => list.map(([c, r]) => { const [x, y] = CC(c, r); return BQ([x, y - 25], [x, y + 25], 50, sq, k, gq, o); });
  const uniq = l => [...new Map(l.map(v => [v.join(), v])).values()];
  const ALL = [0, 1, 2, 3].flatMap(r => [0, 1, 2, 3].map(c => [c, r]));
  // 영웅: 십자 = 그 줄 · 그 칸 전부 · 엑스 = 대각 전부
  const HIT = (plus, cross) => ALL.filter(([c, r]) => plus.some(([a, b]) => a === c || b === r) || cross.some(([a, b]) => Math.abs(a - c) === Math.abs(b - r)));
  // 일반: 4분의 1 구역(2 × 2 칸)마다 표식 하나
  const HITN = m => uniq(Object.entries(m).flatMap(([q, t]) => { const [a, b] = { NW: [0, 0], NE: [2, 0], SW: [0, 2], SE: [2, 2] }[q]; return ({ '+': [[0, 0], [1, 1]], 'x': [[1, 0], [0, 1]], '#': [[0, 0], [1, 0], [0, 1], [1, 1]] })[t].map(([x, y]) => [a + x, b + y]); }));
  const QC = { NW: [-50, -50], NE: [50, -50], SW: [-50, 50], SE: [50, 50] };
  const MARK = (n, pts, sq, gq, r = 13) => pts.map((p, i) => Object.assign({ b: NM(n, i), xy: p, r, c: PUR, sq, gq, out: 'fade' }, i ? { nl: 1 } : {}));
  const MKN = (m, sq, gq) => [[PL, '+'], [CR, 'x'], [FU, '#']].flatMap(([n, t]) => MARK(n, Object.entries(m).filter(e => e[1] === t).map(e => QC[e[0]]), sq, gq, 20));
  const MKV = (plus, cross, sq, gq) => [...MARK(PL, plus.map(p => CC(...p)), sq, gq), ...MARK(CR, cross.map(p => CC(...p)), sq, gq)];
  // 한 칸에 여럿 (보스 가까운 자리부터)
  const ORD = ['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'];
  const SPOTS = (c, r, n) => { const [x, y] = CC(c, r); return [-18, -6, 6, 18].flatMap(a => [-17, 0, 17].map(b => [x + a, y + b])).filter(p => Math.hypot(...p) >= 21).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).slice(0, n); };
  const INC = (c, r, list = ORD) => PUT(list, SPOTS(c, r, list.length));

  const SRCS = (savage) => [
    savage ? ['영문 위키(consolegameswiki) · Abyssos: The Sixth Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Abyssos:_The_Sixth_Circle_(Savage)', '기술표 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Abyssos: The Sixth Circle', 'https://ffxiv.consolegameswiki.com/wiki/Abyssos:_The_Sixth_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p6s' : 'p6n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p6s' : 'p6n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P6SHegemone' : 'P6NHegemone'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 표식 규칙 · 자리'],
    ['한섭 파티 공략표(연옥편 영웅)', 'https://www.inven.co.kr/board/ff14/4338/6884', '한국 파티가 쓰는 징 · 자리' + (savage ? ' · 기믹 순서' : '(기본 자리만)')],
    ...(savage ? [['한섭 파티 매크로(연옥편 영웅)', 'https://www.inven.co.kr/board/ff14/4338/6897', '산개 · 쉐어 · 악액질 순서']] : [])
  ];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [-30, -26], T2: [32, -24], D1: [-24, 24], D2: [24, 24], H1: [-40, 50], H2: [40, 50], D3: [-14, 62], D4: [14, 62] };
  const CMP = { T1: [-30, -24], T2: [32, -22], D1: [-24, 12], D2: [24, 12], H1: [-20, 32], H2: [20, 32], D3: [-7, 42], D4: [7, 42] };
  const TB2 = { T1: [-40, -52], T2: [40, -52], D1: [-22, 26], D2: [22, 26], H1: [-34, 52], H2: [34, 52], D3: [-12, 62], D4: [12, 62] };
  // 옆(서 · 동) / 앞뒤(북 · 남): 보스 대각선 바로 옆이라 한 걸음에 넘어감
  const SIDE = { T1: [-30, -20], D1: [-30, 20], H1: [-62, 46], D3: [-62, -46], T2: [30, -20], D2: [30, 20], H2: [62, 46], D4: [62, -46] };
  const FB = MAP(SIDE, ([x, y]) => [Math.sign(x) * Math.abs(y), Math.sign(y) * Math.abs(x)]);
  // 산개(어둠의 잿더미 · 반지름 6m)
  const ASH1 = { T1: [-31, -41], D3: [-75, -86], T2: [31, -41], D4: [75, -86], D1: [-31, 41], H1: [-75, 86], D2: [31, 41], H2: [75, 86] };
  const ASH2 = MAP(ASH1, ([x, y]) => [Math.sign(x) * Math.abs(y), Math.sign(y) * Math.abs(x)]);
  const CH = (fb, sq, k, gq, o) => (fb ? [0, 180] : [90, 270]).map(d => CQ(C0, d, 90, 200, sq, k, gq, o));
  // 서쪽 안쪽 두 칸(서쪽 부채꼴 안)에 여덟
  const W8 = PUT(ORD, [[-22, -6], [-22, 8], [-34, -15], [-34, 0], [-34, 15], [-46, 8], [-46, -26], [-46, -9]]);
  const E8 = MAP(W8, ([x, y]) => [-x, y]), N8 = MAP(W8, ([x, y]) => [y, x]);

  /* =========================== 일반 =========================== */
  const ARC = a => PUT(ORD, [[24, -15], [24, 15], [38, -20], [38, 0], [38, 20], [54, -14], [54, 2], [54, 18]].map(([r, d]) => P(a + d, r)));
  const HM = (dirs, sq, k, gq, dl = 0) => dirs.map(d => CQ(C0, d, 45, 200, sq, k, gq, dl ? { dl } : {}));
  const W11 = PUT(ORD, [[-22, -10], [-20, -24], [-35, -7], [-34, -22], [-24, -38], [-46, -15], [-37, -36], [-46, -29]]);
  const m1 = { NW: '+', NE: '+', SW: '#', SE: 'x' }, m2 = { NW: 'x', NE: 'x', SW: '+', SE: '#' };
  const m3 = { NW: '+', NE: 'x', SW: '#', SE: '+' }, m3a = { NW: 'x', NE: '+', SW: '+', SE: '#' };
  const m4 = { NW: '#', NE: 'x', SW: 'x', SE: '+' }, m4a = { NW: 'x', NE: '#', SW: '+', SE: 'x' };
  const m5 = { NW: '+', NE: 'x', SW: 'x', SE: '+' }, m5a = { NW: 'x', NE: '+', SW: '+', SE: 'x' };
  const EIGHT = { T1: [-31, -31], T2: [31, -31], D1: [-31, 31], D2: [31, 31], D3: [-77, -77], D4: [77, -77], H1: [-77, 77], H2: [77, 77] }; // 안쪽 넷 · 구석 넷 (반지름 6m 원이 서로 안 겹치게)
  const OUTA = { T1: 340, T2: 20, D1: 200, D2: 160, D3: 315, D4: 45, H1: 225, H2: 135 };
  const REEK = (list, pos, ang, sq, k, gq, o) => list.map(r => CQ(pos[r], ang[r], 30, 300, sq, k || 'bad', gq, S({ ok: [r] }, o)));
  const G1 = ['T1', 'H1', 'D1', 'D3'], G2 = ['T2', 'H2', 'D2', 'D4'];
  const TIE = (list, pos, sq, gq, c) => list.map(r => LN(C0, pos[r], sq, gq, c || PUR));
  const ASHZ = (pos, list, sq, k = 'bad') => list.map(r => ON(r, pos[r], 6 * M, sq, k, sq, { c: MAG, ok: [r] }));

  H.add({
    key: 'pdn6', raid: '마의 전당 판데모니움: 연옥편 2', en: ['abyssos: the sixth circle', 'p6n'], names: ['마의 전당 판데모니움: 연옥편 2', '연옥편 2층'], lv: 90,
    BC: { [HG]: HGC },
    ov: { title: '한눈에 보는 연옥편 2층', one: '헤게모네. 바닥 열여섯 칸에 뜨는 표식을 읽어 안 터지는 칸을 찾고, 몸에 붙은 뱀과 날개가 가리키는 쪽을 피하는 레이드',
      lines: ['**에테르 폴리오미노** = 십자 · 엑스 · 꽉 찬 표식 → 빛나지 않는 칸으로', '**폴리오미노Σ** = 줄로 이어진 표식끼리 자리가 바뀐 뒤 터짐', '**기생체의 춤** = 손이 가리키는 앞뒤 또는 좌우를 피함', '**기생** = 셈이 끝날 때 바깥을 봄 · **기생체의 회전** = 도는 방향을 따라감'],
      wipe: '표식 자리 바뀜을 못 읽음 · 기생 부채꼴을 안쪽으로 쏨 · 협동 공격에 탱커 아닌 사람이 맞음',
      text: '한 변 40m 네모 바닥(10m 칸 열여섯) · 떨어지는 곳 없음. 에테르 폴리오미노 → 기생체의 춤 세 번 → 헤미테오스 다쟈 → 기생 → 협동 공격 → 폴리오미노 + 춤 → 기생체의 회전 → 기생 + 춤 + 어둠의 잿더미 → 에테르 변환(폴리오미노Σ)을 춤 · 회전 · 잿더미와 섞어 반복.',
      flow: [['앞부분', '에테르 폴리오미노', '기생체의 춤 · 기생', HGC], ['가운데', '기생체의 회전', '기생 + 어둠의 잿더미', PUR], ['뒷부분 반복', '에테르 변환 · 폴리오미노Σ', '춤 · 회전 · 잿더미와 겹침', MAG]] },
    PH: CUT(LINK([
      { id: 'pd6n0', name: '준비 · 폴리오미노 · 춤', color: '#7d8aa0',
        wake: '한 변 40m 네모 바닥 · 10m 칸 열여섯 · 떨어지는 곳은 없음. 보스는 큰 기술 전에 늘 가운데로 돌아옴.',
        cards: [
          { h: '준비 · 추천 징 · 헤미테오스 다쟈 = 전체 · 협동 공격 = 탱커 둘에게 원형 탱버', en: "Waymarks · Hemitheos's Dark IV · Synergy", cast: '협동 공격',
            d: [...D0(), ON('T1', TB2.T1, 5 * M, 4, 'bad', 4, { c: TBC }), ON('T2', TB2.T2, 5 * M, 4, 'bad', 4, { c: TBC })],
            cap: '네모 바닥(한 변 40m · 10m 칸 열여섯) · 추천 징(예시): A~D = 북동남서 · 1~4 = 네 구역의 가운데 · 헤미테오스 다쟈 = 피할 수 없는 전체 · 협동 공격 = 적개심 1 · 2위에게 반지름 5m 원 + 짧은 지속 피해 → 탱커 둘은 서로 떨어지고 나머지는 원 밖',
            start: HOME,
            steps: [
              '[추천 징] 한 변 40m 네모 바닥 · 10m 칸 열여섯 · A~D = 북동남서 · 1~4 = 네 구역의 가운데(예시): 모두 보스 둘레로.',
              '[헤미테오스 다쟈] 피할 수 없는 전체 피해: 광역 치유.',
              '[기술 전조] 협동 공격 시전 · T1 · T2에게 표식: 북쪽 양옆으로 갈라짐 · 나머지는 남쪽.',
              '[협동 공격] T1 · T2 둘레 반지름 5m 폭발 + 지속 피해: 저마다 경감.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HG), face: 'T1' },
              { s: '전체', cast: '헤미테오스 다쟈', by: HG, face: 'T1', tint: FLASH, mk: [] },
              { s: '표식', cast: '협동 공격', by: HG, mv: TB2, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '원형 탱버', cast: '협동 공격', by: HG, face: 'T1', aggro: { [HG]: 'T1' }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서로 · 경감', ''], ['북동으로 · 경감', ''], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['남쪽', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', '']],
            sw: { 3: '탱커가 아닌 사람이 원에 닿으면 버티지 못함.' },
            kp: ['다쟈 = 전체', '협동 공격 = 탱커 둘 벌어짐'] },

          { h: '에테르 폴리오미노 = 구역마다 표식 하나 → 빛나지 않는 칸으로', en: 'Aetheric Polyominoid · Polyominous Dark IV', cast: '에테르 폴리오미노',
            d: [...D0(), ...MKN(m1, 1, 3), ...CELLS(HITN(m1), 2, 'warn'), ...CELLS(HITN(m1), 3)],
            cap: '바닥 네 구역(네 칸씩)에 표식 하나씩 · 십자 = 구역 안의 북서 · 남동 칸 · 엑스 = 북동 · 남서 칸 · 꽉 찬 표식 = 네 칸 모두 · 빛나는 칸이 약 8초 뒤 터짐 · 그림은 예시 배치',
            start: 0,
            steps: [
              '[에테르 폴리오미노] 구역마다 표식 하나: 십자 둘 · 엑스 하나 · 꽉 찬 표식 하나(예시).',
              '[기술 대비] 표식 모양대로 칸이 빛남: 빛나지 않는 안쪽 칸으로 함께 이동.',
              '[다쟈 폴리오미노] 빛난 칸이 모두 터짐: 안쪽 북동 칸은 무사.'
            ],
            seq: [
              { s: '표식 넷', cast: '에테르 폴리오미노', by: HG, mv: CMP, face: 0, mk: [] },
              { s: '빈 칸으로', mv: INC(2, 1), face: 0, mk: [] },
              { s: '칸 폭발', cast: '다쟈 폴리오미노', by: HG, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '안쪽 칸을 고르면 보스를 계속 공격할 수 있고 다음 기술도 피하기 쉬움.' },
            kp: ['빛나는 칸 = 터짐', '안쪽 빈 칸부터 찾기'] },

          { h: '기생체의 춤 = 두 팔이 가리키는 앞뒤 또는 좌우 90° → 나머지 두 방향으로(세 번)', en: 'Choros Ixou', cast: '기생체의 춤',
            d: [...D0(), ...CH(1, 1, 'warn'), ...CH(1, 2), ...CH(0, 3, 'warn'), ...CH(0, 4)],
            cap: '보스가 팔(뱀 · 날개)을 뻗은 쪽 90° 부채꼴 둘 · 앞뒤 아니면 좌우(무작위) · 처음에는 세 번 이어서 나옴 → 대각선 바로 옆에 서면 한 걸음에 넘어감',
            start: 0,
            steps: [
              '[기생체의 춤] 팔이 앞뒤를 가리킴(예시): 보스 옆(서 · 동)으로.',
              '[기생체의 춤] 앞뒤 90°씩 폭발: 옆은 무사.',
              '[기생체의 춤] 이번에는 좌우를 가리킴(예시): 대각선을 넘어 앞뒤로.',
              '[기생체의 춤] 좌우 90°씩 폭발: 앞뒤는 무사 → 한 번 더 같은 방법.'
            ],
            seq: [
              { s: '앞뒤 예고', cast: '기생체의 춤', by: HG, mv: SIDE, face: 0, mk: [] },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '좌우 예고', cast: '기생체의 춤', by: HG, mv: FB, face: 0, mk: [] },
              { s: '좌우', cast: '기생체의 춤', by: HG, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '방향은 보스가 보는 쪽 기준 → 바닥의 앞쪽 표시를 먼저 확인.' },
            kp: ['팔이 가리키는 쪽 = 위험', '대각선 옆에 서기'] }
        ] },

      { id: 'pd6n1', name: '기생 · 회전', color: '#8a5ad8',
        wake: '기생은 몸에 붙은 뱀이 셈이 끝나는 순간 앞으로 뿜는 기술. 바깥을 보기만 하면 됨.',
        cards: [
          { h: '기생 = 넷씩 뱀이 붙음 → 셈이 끝나면 굳은 채 앞 30° → 바깥을 봄', en: 'Transmission · Reek Havoc', cast: '기생',
            d: [...D0(), ...TIE(G1, SIDE, 1, 1), ...TIE(G2, SIDE, 2, 2), ...REEK(G1, SIDE, OUTA, 3), ...REEK(G2, SIDE, OUTA, 4)],
            cap: '탱커 하나 · 힐러 하나 · 딜러 둘에게 먼저 줄이 이어지고, 약 10초 뒤 나머지 넷에게 이어짐 · 머리 위 셈이 끝나면 잠깐 굳은 채 보는 쪽으로 30° 부채꼴(길이 60m) → 끝나기 전에 바깥을 봄 · 둥글게 벌어져 옆 사람을 쏘지 않음',
            start: 0,
            steps: [
              '[기생] T1 · H1 · D1 · D3에게 줄(예시): 뱀이 붙고 셈이 시작됨.',
              '[기생] 이어서 T2 · H2 · D2 · D4에게 줄: 모두 둥글게 벌어짐.',
              '[입김] 먼저 붙은 넷이 굳은 채 앞 30°로 뿜음: 바깥을 보고 있어 아무도 안 맞음.',
              '[입김] 나머지 넷도 바깥으로 뿜음: 끝나면 다시 모임.'
            ],
            seq: [
              { s: '먼저 넷', cast: '기생', by: HG, mv: SIDE, face: 0, mk: G1, mkc: PUR },
              { s: '나머지 넷', cast: '기생', by: HG, face: 0, mk: G2, mkc: PUR },
              { s: '입김 1', cast: '입김', by: HG, pface: S({ '*': null }, OUTA), face: 0, mk: G1, mkc: PUR },
              { s: '입김 2', cast: '입김', by: HG, face: 0, mk: G2, mkc: PUR }
            ],
            roles: [['북서 · 바깥 보기', ''], ['북동 · 바깥 보기', ''], ['남서 · 바깥 보기', '광역 치유'], ['남동 · 바깥 보기', '광역 치유'], ['남서 · 바깥 보기', ''], ['남동 · 바깥 보기', ''], ['북서 · 바깥 보기', ''], ['북동 · 바깥 보기', '']],
            sw: { 2: '굳는 순간 보고 있던 방향으로 나감 → 셈이 1이 되면 공격을 멈추고 돌아서기.' },
            kp: ['셈 끝 = 바깥 보기', '서로 앞에 서지 않기'] },

          { h: '에테르 폴리오미노 + 기생체의 춤 = 안 터지는 안쪽 칸 가운데 팔이 안 가리키는 쪽', en: 'Aetheric Polyominoid · Choros Ixou', cast: '기생체의 춤',
            d: [...D0(), ...MKN(m2, 1, 4), ...CELLS(HITN(m2), 2, 'warn', 3), ...CH(1, 2, 'warn'), ...CH(1, 3), ...CELLS(HITN(m2), 4)],
            cap: '표식이 먼저 뜨고, 터지기 직전(약 1초 먼저)에 춤이 나옴 → 안 터지는 안쪽 칸 두 개 이상을 미리 찾아 두고, 팔 방향을 본 뒤 그 가운데 하나로',
            start: 0,
            steps: [
              '[에테르 폴리오미노] 엑스 둘 · 십자 하나 · 꽉 찬 표식 하나(예시): 안쪽에서 안 터지는 칸은 서쪽 두 칸.',
              '[기생체의 춤] 팔이 앞뒤를 가리킴(예시): 보스 서쪽 바로 옆, 두 칸에 걸쳐 모임.',
              '[기생체의 춤] 앞뒤 90°씩 폭발: 서쪽은 무사.',
              '[다쟈 폴리오미노] 바로 이어 빛난 칸이 모두 터짐: 그대로 서 있음.'
            ],
            seq: [
              { s: '표식 넷', cast: '에테르 폴리오미노', by: HG, mv: CMP, face: 0, mk: [] },
              { s: '서쪽으로', cast: '기생체의 춤', by: HG, mv: W8, face: 0, mk: [] },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '칸 폭발', cast: '다쟈 폴리오미노', by: HG, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '팔이 좌우를 가리키면 같은 안쪽 칸의 북쪽이나 남쪽 끝으로.' },
            kp: ['안쪽 빈 칸 먼저', '춤 보고 옆 · 앞뒤 고르기'] },

          { h: '기생체의 회전 = 앞뒤 45°가 화살표 방향으로 여덟 번 → 방금 지나간 자리를 따라 돎', en: 'Strophe Ixou', cast: '기생체의 회전',
            d: [...D0(), ...HM([0, 180], 1, 'warn'), CQ(C0, 45, 45, 90, 1, 'buf', 1, { c: BLU }), CQ(C0, 225, 45, 90, 1, 'buf', 1, { c: BLU }), ...HM([0, 180], 2), ...HM([45, 225], 3), ...HM([90, 270], 3, 'bad', 3, 0.8), ...HM([135, 315], 4), ...HM([180, 0], 4, 'bad', 4, 0.8), ...HM([225, 45], 5), ...HM([270, 90], 5, 'bad', 5, 0.8), ...HM([315, 135], 6)],
            cap: '보스 둘레 화살표가 도는 방향(그림 = 시계 방향 · 파란 부채꼴이 다음 자리 · 예시) · 앞쪽 연체세포류 + 뒤쪽 갈퀴 찢기가 약 1.6초마다 45°씩 옮겨 감 · 시작할 때 부채꼴 바로 뒤쪽(도는 반대쪽)에 서면 계속 뒤따라가기만 하면 됨',
            start: 0,
            steps: [
              '[기생체의 회전] 앞뒤에 45° 예고 · 화살표는 시계 방향(예시): 앞 부채꼴의 뒤쪽, 북서에 섬.',
              '[연체세포류] 첫 번째(앞뒤): 북서는 무사 → 북쪽으로 출발.',
              '[기생체의 회전] 둘째 · 셋째: 방금 지나간 북쪽에 있음.',
              '[기생체의 회전] 넷째 · 다섯째: 시계 방향으로 계속 따라 돎.',
              '[기생체의 회전] 여섯째 · 일곱째: 남동까지 따라옴.',
              '[기생체의 회전] 여덟째: 한 바퀴를 돌고 끝 → 보스가 가운데로 돌아옴.'
            ],
            seq: [
              { s: '방향 확인', cast: '기생체의 회전', by: HG, mv: ARC(309), face: 0, mk: [] },
              { s: '1', cast: '연체세포류', by: HG, face: 0, mk: [] },
              { s: '2 · 3', cast: '연체세포류', by: HG, mv: ARC(338), face: 90, mk: [] },
              { s: '4 · 5', cast: '연체세포류', by: HG, mv: ARC(67), face: 180, mk: [] },
              { s: '6 · 7', cast: '연체세포류', by: HG, mv: ARC(157), face: 270, mk: [] },
              { s: '8', cast: '연체세포류', by: HG, mv: ARC(202), face: 315, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '도는 쪽 앞에 서면 바로 다음 부채꼴에 맞음.' },
            kp: ['화살표 방향 먼저', '부채꼴 뒤를 따라 돌기'] }
        ] },

      { id: 'pd6n2', name: '에테르 변환 · 뒷부분 반복', color: '#d85aa0',
        wake: '에테르 변환 뒤의 폴리오미노는 폴리오미노Σ: 줄로 이어진 표식 둘이 터지기 직전에 자리를 맞바꿈. 이 뒤로는 앞에서 배운 기술과 섞여 끝날 때까지 반복.',
        cards: [
          { h: '기생 + 기생체의 춤 + 어둠의 잿더미 = 네모난 산개 자리에서 바깥을 봄', en: 'Transmission · Choros Ixou · Dark Ashes', cast: '어둠의 잿더미',
            d: [...D0(), ...CH(0, 2), ...REEK(G1, ASH1, OUTA, 3), ...ASHZ(ASH1, R8, 4), ...REEK(G2, ASH1, OUTA, 4)],
            cap: '이번 기생은 여덟 모두 동시에 붙지만 셈이 두 가지(10초 · 20초) · 그 사이 춤(좌우) 한 번 → 첫 입김 → 어둠의 잿더미(저마다 반지름 6m)와 둘째 입김이 동시에 → 처음부터 산개 자리에 서면 움직임이 적음',
            start: 0,
            steps: [
              '[기생] 여덟 모두에게 뱀 · 셈은 10초와 20초 둘로 나뉨(예시): 북쪽과 남쪽에 네 곳씩 벌어짐.',
              '[기생체의 춤] 좌우 90°씩 폭발: 북쪽 · 남쪽은 무사.',
              '[입김] 10초인 T1 · H1 · D1 · D3(예시)이 바깥으로 뿜음: 나머지도 이미 바깥을 봄.',
              '[어둠의 잿더미] 모두에게 반지름 6m 원 + 20초인 T2 · H2 · D2 · D4의 입김: 겹치지 않게 선 채로 바깥을 봄.'
            ],
            seq: [
              { s: '산개', cast: '기생', by: HG, mv: ASH1, face: 0, mk: R8, mkc: PUR },
              { s: '좌우', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '입김 1', cast: '입김', by: HG, pface: OUTA, face: 0, mk: G1, mkc: PUR },
              { s: '산개 + 입김 2', cast: '어둠의 잿더미', by: HG, face: 0, mk: G2, mkc: PUR }
            ],
            roles: RL(),
            sw: { 3: '원에 맞는 순간에도 몸이 굳어 있음 → 먼저 자리를 잡고 방향만 맞춤.' },
            kp: ['처음부터 산개', '끝까지 바깥 보기'] },

          { h: '에테르 변환 + 폴리오미노Σ = 줄로 이어진 표식끼리 바꿔서 읽음', en: 'Aetherial Exchange · Polyominoid Sigma', cast: '에테르 폴리오미노Σ',
            d: [...D0(), ...MKN(m3, 1, 4), LN(QC.NW, QC.NE, 2, 3), LN(QC.SW, QC.SE, 2, 3), ...CELLS(HITN(m3a), 3, 'warn'), ...CELLS(HITN(m3a), 4)],
            cap: '표식 넷이 둘씩 줄로 이어짐 · 터지기 직전 이어진 둘이 자리를 맞바꿈 → 표식을 서로 바꿔 놓고 읽음 · 구역 자체는 그대로 · 이 층에서 가장 많이 틀리는 곳',
            start: 0,
            steps: [
              '[에테르 폴리오미노Σ] 십자 둘 · 엑스 하나 · 꽉 찬 표식 하나(예시): 아직 움직이지 않음.',
              '[기술 전조] 북쪽 둘 · 남쪽 둘이 줄로 이어짐: 이어진 둘을 바꿔서 생각함.',
              '[기술 대비] 바뀐 뒤 안 터지는 안쪽 북서 칸으로: 지금 표식 모양에 속지 않음.',
              '[다쟈 폴리오미노] 표식이 자리를 맞바꾼 뒤 칸이 터짐: 북서 안쪽 칸은 무사.'
            ],
            seq: [
              { s: '표식 넷', cast: '에테르 폴리오미노Σ', by: HG, mv: CMP, face: 0, mk: [] },
              { s: '줄', cast: '에테르 폴리오미노Σ', by: HG, face: 0, mk: [] },
              { s: '바꿔 읽기', mv: INC(1, 1), face: 0, mk: [] },
              { s: '바뀐 뒤 폭발', cast: '다쟈 폴리오미노', by: HG, bm: { [PL]: QC.NE, [CR]: QC.NW, [FU]: QC.SE, [PL + '#2']: QC.SW }, face: 0, mk: [] }
            ],
            roles: RL(),
            why: { T1: '꽉 찬 표식이 옮겨 가는 구역은 통째로 터짐 → 꽉 찬 표식의 짝부터 찾으면 빠름.' },
            sw: { 2: '바뀌기 전 모양으로 안전해 보이는 칸은 오히려 터질 수 있음.' },
            kp: ['줄로 이어진 둘 = 바꿔 읽기', '꽉 찬 표식의 짝 구역 피하기'] },

          { h: '폴리오미노Σ + 기생체의 회전 = 첫 폭발과 첫 회전이 동시 → 빈 칸에서 바로 따라 돎', en: 'Polyominoid Sigma · Strophe Ixou', cast: '기생체의 회전',
            d: [...D0(), ...MKN(m4, 1, 3), LN(QC.NW, QC.NE, 1, 2), LN(QC.SW, QC.SE, 1, 2), ...CELLS(HITN(m4a), 2, 'warn'), ...HM([0, 180], 2, 'warn'), CQ(C0, 45, 45, 90, 2, 'buf', 2, { c: BLU }), CQ(C0, 225, 45, 90, 2, 'buf', 2, { c: BLU }), ...CELLS(HITN(m4a), 3), ...HM([0, 180], 3), ...HM([45, 225], 4), ...HM([90, 270], 4, 'bad', 4, 0.8), ...HM([135, 315], 5), ...HM([180, 0], 5, 'bad', 5, 0.8)],
            cap: '표식을 바꿔 읽은 뒤, 안 터지는 안쪽 칸 가운데 회전의 첫 부채꼴(앞뒤 45°)이 닿지 않는 곳에 섬 · 폭발이 끝나면 바닥은 비니까 회전만 따라감',
            start: 0,
            steps: [
              '[에테르 폴리오미노Σ] 표식 넷과 줄 둘(북쪽 둘 · 남쪽 둘 · 예시): 바꿔 읽으면 안쪽 서쪽 칸이 비어 있음.',
              '[기생체의 회전] 앞뒤 45° 예고 · 화살표는 시계 방향(예시): 안쪽 북서 칸의 서쪽 부분으로.',
              '[다쟈 폴리오미노] 칸 폭발과 첫 번째 부채꼴이 거의 동시: 북서 칸은 무사.',
              '[기생체의 회전] 둘째 · 셋째: 방금 지나간 북쪽으로 따라감.',
              '[기생체의 회전] 넷째 · 다섯째: 계속 뒤따라 돌며 여덟 번을 마침.'
            ],
            seq: [
              { s: '표식 · 줄', cast: '에테르 폴리오미노Σ', by: HG, mv: CMP, face: 0, mk: [] },
              { s: '북서 칸', cast: '기생체의 회전', by: HG, mv: W11, face: 0, mk: [] },
              { s: '폭발 + 1', cast: '다쟈 폴리오미노', by: HG, bm: { [FU]: QC.NE, [CR]: QC.NW, [CR + '#2']: QC.SE, [PL]: QC.SW }, face: 0, mk: [] },
              { s: '2 · 3', cast: '연체세포류', by: HG, mv: ARC(338), face: 90, mk: [] },
              { s: '4 · 5', cast: '연체세포류', by: HG, mv: ARC(67), face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '빈 칸이 여럿이면 도는 방향의 뒤쪽에 있는 칸을 고름.' },
            kp: ['바꿔 읽기 → 빈 칸', '폭발 뒤 = 회전만 따라감'] },

          { h: '폴리오미노Σ + 어둠의 잿더미 = 안 터지는 칸에 한 명씩 산개 · 뒤로는 반복', en: 'Polyominoid Sigma · Dark Ashes', cast: '어둠의 잿더미',
            d: [...D0(), ...MKN(m5, 1, 3), LN(QC.NW, QC.NE, 1, 2), LN(QC.SW, QC.SE, 1, 2), ...CELLS(HITN(m5a), 2, 'warn'), ...CELLS(HITN(m5a), 3), ...ASHZ(EIGHT, R8, 3)],
            cap: '칸 폭발과 어둠의 잿더미(저마다 반지름 6m)가 거의 동시 → 안 터지는 칸에 한 명씩 · 근접과 탱커는 안쪽 칸 · 나머지는 구석 칸(예시) · 이 뒤로 협동 공격 · 다쟈 · 기생 · 폴리오미노 조합이 끝날 때까지 반복',
            start: 0,
            steps: [
              '[에테르 폴리오미노Σ] 표식 넷과 줄 둘(예시): 바꿔 읽으면 안쪽 네 칸과 구석 네 칸이 비어 있음.',
              '[기술 대비] 저마다 가장 가까운 빈 칸으로: T1 · T2 · D1 · D2 안쪽 / H1 · H2 · D3 · D4 구석.',
              '[어둠의 잿더미] 칸 폭발 + 저마다 반지름 6m 원: 한 칸에 한 명이라 겹치지 않음.',
              '[헤미테오스 다쟈] 전체 피해: 회복 뒤 앞의 조합을 반복.'
            ],
            seq: [
              { s: '표식 · 줄', cast: '에테르 폴리오미노Σ', by: HG, mv: CMP, face: 0, mk: [] },
              { s: '한 칸에 하나', mv: EIGHT, face: 0, mk: [] },
              { s: '폭발 + 산개', cast: '어둠의 잿더미', by: HG, bm: { [PL]: QC.NE, [CR]: QC.NW, [CR + '#2']: QC.SE, [PL + '#2']: QC.SW }, face: 0, mk: [] },
              { s: '전체', cast: '헤미테오스 다쟈', by: HG, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['안쪽 북서', ''], ['안쪽 북동', ''], ['남서 구석', ''], ['남동 구석', ''], ['안쪽 남서', ''], ['안쪽 남동', ''], ['북서 구석', ''], ['북동 구석', '']],
            sw: { 1: '빈 칸이 더 적은 배치도 있음 → 같은 칸이면 양끝으로 벌어짐.' },
            kp: ['한 칸에 한 명', '바꿔 읽기 먼저'] }
        ] }
    ])),
    // 시각 = 공개 타임라인(초) · 544초 뒤는 360초부터 반복 · 카드 번호 null = 그 페이즈 카드에 없는 기술(표에만 나옴)
    EV: [
      ['pd6n0', 63, '헤미테오스 다쟈', 'aoe', null, 0, 2],
      ['pd6n1', 110, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6n1', 171, '헤미테오스 다쟈', 'aoe', null, null, 0],
      ['pd6n2', 221, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6n2', 234, '헤미테오스 다쟈', 'aoe', null, 3, 4],
      ['pd6n2', 298, '헤미테오스 다쟈', 'aoe', null, 3, 4],
      ['pd6n2', 347, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6n2', 360, '헤미테오스 다쟈', 'aoe', null, 3, 4],
      ['pd6n2', 437, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6n2', 450, '헤미테오스 다쟈', 'aoe', null, 3, 4],
      ['pd6n2', 531, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6n2', 544, '헤미테오스 다쟈', 'aoe', null, 3, 4]
    ],
    SRC: SRCS(false),
    audit: '이름 ↔ 번호: 에테르 변환 784D · 헤미테오스 다쟈 784E · 기생 784F · 에테르 폴리오미노 7853 · 다쟈 폴리오미노 7855(한 변 10m 칸) · 에테르 폴리오미노Σ 7856 · 기생체의 춤 7857~785A(90° · 40m) · 협동 공격 785B~785D(5m) · 어둠의 잿더미 785E · 785F(6m) · 입김 79ED(30° · 60m) · 기생체의 회전 7A11~7A13 · 연체세포류 7A14 · 7A16 · 갈퀴 찢기 7A15 · 7A17(45° · 40m · 여덟 번). 상태: 연체 기생 3314 · 제어불능 3316. 「십자 표식 · 엑스 표식 · 꽉 찬 표식」은 게임 데이터에 이름이 없는 바닥 무늬를 설명하려고 붙인 말. 표식 배치 · 춤 방향 · 도는 방향 · 셈 순서는 때마다 달라 그림은 예시. 회전 그림의 파란 부채꼴은 실제로는 보스 둘레의 화살표 표시. 확인 못 함: 협동 공격 지속 피해의 정확한 세기 · 한국 영상 자막은 자동 접근이 막혀 못 읽음.'
  });

  /* =========================== 영웅 =========================== */
  const GA = ['T1', 'D1', 'H1', 'D3'], GB = ['T2', 'D2', 'H2', 'D4'];
  const EX = (o, sq, k, gq) => [0, 60, 120, 180, 240, 300].map(d => CQ(C0, d + o, 30, 200, sq, k, gq));
  const STK = (r, xy, sq, gq, o = {}) => ON(r, xy, 6 * M, sq, 'buf', gq, S({ c: ORA }, o));
  // 폴리오미노 1
  const P1 = [[0, 0], [2, 3]], F1 = S(PUT(GA, [[-17, 29], [-10, 20], [-17, 42], [-31, 41]]), PUT(GB, [[58, 4], [72, -6], [72, 8], [87, 2]]));
  const F2 = S(PUT(GA, [[-31, 25], [-20, 12], [-36, 13], [-44, 24]]), PUT(GB, [[56, 26], [68, 40], [72, 28], [82, 42]]));
  // 연체세포류 번호 (예시)
  const NUM = { T1: 1, T2: 2, D1: 3, D2: 4, D3: 5, D4: 6, H1: 7, H2: 8 };
  const QN = [[0, -26], [-11, -40], [11, -40], [0, -54]], QS = QN.map(([x, y]) => [x, -y]);
  const LINE = PUT(['T2', 'D2', 'H2', 'D4', 'T1', 'D1', 'H1', 'D3'], [...QN, ...QS]);
  const PAIR = (a, b, sq) => [CQ(C0, 270, 90, 200, sq, 'bad', sq, { ok: [a], c: GRN }), CQ(C0, 90, 90, 200, sq, 'bad', sq, { ok: [b], c: GRN, dl: 0.8 })];
  // 변환 폭격 1 · 3
  const X0 = { T1: [-24, -30], D3: [-40, -46], T2: [24, -30], D4: [40, -46], D1: [-24, 30], H1: [-40, 46], D2: [24, 30], H2: [40, 46] };
  const CNR = l => PUT(l, [[-94, -84], [94, -84], [-94, 84], [94, 84]]), CNF = l => PUT(l, [[-84, -94], [84, -94], [-84, 94], [84, 94]]);
  const CTW = l => PUT(l, [[-23, -7], [-23, 7], [-36, -7], [-36, 7]]), CTN = l => PUT(l, [[-7, -23], [7, -23], [-7, -36], [7, -36]]);
  const BLAST = (corner, mid, st, sq) => [...corner[0].map(r => ON(r, corner[1][r], 15 * M, sq, 'bad', sq, { c: YEL, ok: [r] })), ...mid[0].filter(r => r !== st).map(r => DN(mid[1][r], 6 * M, 15 * M, sq, 'bad', sq, { c: MAG })), STK(st, mid[1][st], sq, sq)];
  const TH = ['T1', 'T2', 'H1', 'H2'], DD = ['D3', 'D4', 'D1', 'D2'];
  // 폴리오미노Σ 1 · 2 · 3 · 4 와 반구
  const DOME = (pos, a, b) => R8.flatMap(r => [ZC(pos[r], 5 * M, a, 'warn', b - 1, { c: MAG }), ZC(pos[r], 5 * M, b, 'bad', b, { c: MAG })]);
  const DR1 = PUT(ORD, [[20, -10], [10, -22], [32, -14], [24, -26], [44, -16], [36, -30], [48, -34], [22, -40]]), DR3 = MAP(DR1, ([x, y]) => [-x, -y]);
  // 변환 폭격 2
  const B2 = { T1: [-43, -74], H1: [-32, 56], T2: [-22, 38], H2: [-44, 68], D1: [43, -74], D2: [32, 56], D3: [22, 38], D4: [44, 68] };
  const B2B = { T1: [-72, -42], H1: [-58, 34], T2: [-36, 21], H2: [-76, 42], D1: [72, -42], D2: [58, 34], D3: [36, 21], D4: [76, 42] };
  // 악액질: 서 = 보라 · 동 = 초록 (초 순서: 20 → 8 → 12 → 16)
  const PU = { a: 'T1', b: 'H1', c: 'D1', d: 'D3' }, GR = { a: 'T2', b: 'H2', c: 'D2', d: 'D4' };
  const CX = { T1: [-24, 0], H1: [-50, 52], D1: [-78, 0], D3: [-50, -52], T2: [24, 0], H2: [50, -52], D2: [78, 0], D4: [50, 52] };
  const NEC = (r, xy, sq, dl) => ON(r, xy, 8 * M, sq, 'bad', sq, S({ c: PUR, ok: [r] }, dl ? { dl } : {}));
  const BITE = (w, e, sq) => [ON(w, [-24, 0], 5 * M, sq, 'bad', sq, { c: GRN, ok: [w] }), ON(e, [24, 0], 5 * M, sq, 'bad', sq, { c: PUR, ok: [e] })];
  const PTERA = (sq) => [CQ(C0, 270, 180, 300, sq, 'buf', sq, { c: GRN }), CQ(C0, 90, 180, 300, sq, 'buf', sq, { c: PUR })];
  const PG0 = { T1: [-28, -24], H1: [-26, 16], D1: [-50, 4], D3: [-52, -34], T2: [28, -24], H2: [26, 16], D2: [50, 4], D4: [52, -34] };
  const KT0 = { T1: [-24, -20], H1: [-46, 40], D1: [-42, 20], D3: [-56, 0], T2: [42, 20], H2: [46, 40], D2: [30, -20], D4: [56, 0] };
  const PGC = { T1: PUR, H1: PUR, D1: PUR, D3: PUR, T2: GRN, H2: GRN, D2: GRN, D4: GRN };
  // 폴리오미노 2: 여덟 칸 바둑판
  const CHK = { T1: CC(1, 0), D4: CC(3, 0), D3: CC(0, 1), T2: CC(2, 1), D1: CC(1, 2), H2: CC(3, 2), H1: CC(0, 3), D2: CC(2, 3) };
  const CHK2 = { T1: [-30, -30], D3: [-74, -64], D4: [38, -76], T2: [64, -24], D1: [-64, 24], H2: [38, 36], H1: [-38, 76], D2: [66, 74] };
  // 악액질 2
  const K2 = { T1: [-25, -30], D2: [75, -25], H1: [-26, 60], D1: [-38, 60], D3: [-14, 60], T2: [62, 62], H2: [62, 74], D4: [62, 86] };
  const K2A = { T1: 315, D2: 45, H1: 180, D1: 180, D3: 180, T2: 90, H2: 90, D4: 90 };

  H.add({
    key: 'pdns6', raid: '마의 전당 판데모니움: 연옥편(영웅) 2', en: ['abyssos: the sixth circle (savage)', 'p6s'], names: ['마의 전당 판데모니움: 연옥편(영웅) 2', '연옥편 영웅 2층'], lv: 90,
    BC: { [HG]: HGC },
    ov: { title: '한눈에 보는 연옥편 영웅 2층', one: '헤게모네. 표식을 읽어 안 터지는 칸을 찾는 일에 산개 · 쉐어 · 춤이 겹치고, 악액질에서는 초마다 자리를 바꾸는 레이드',
      lines: ['**에테르 폴리오미노** = 십자는 그 줄 · 그 칸 전부 / 엑스는 대각 전부', '**폴리오미노Σ** = 줄로 이어진 표식끼리 바꿔 읽음', '**변환 폭격** = 큰 원은 구석 · 도넛과 쉐어는 가운데(줄이 있으면 서로 바뀜)', '**악액질** = 보라는 서쪽(날개) · 초록은 동쪽(뱀)에서 20 → 8 → 12 → 16초 순서'],
      wipe: '바뀐 표식을 못 읽음 · 큰 원이 겹침 · 악액질에서 같은 속성을 또 맞음 · 탱커 교대 실패 · 약 10분 40초 격노',
      text: '한 변 40m 네모 바닥(10m 칸 열여섯). 다쟈 · 갈퀴 협동 공격 → 폴리오미노 1 + 외측 살육 → 연체세포류 → 변환 폭격 1 → 기생 → Σ1 + 반구 → 변환 폭격 2 → Σ2 + 쉐어 → 잿더미 + 춤 → 악액질 1 → 폴리오미노 2 + 구체 → 변환 폭격 3 → Σ3 + 춤 → 악액질 2 → 폴리오미노 3 · 4 → 격노. 큰 묶음이 끝날 때마다 협동 공격(둘 가운데 하나) → 다쟈.',
      flow: [['앞부분', '폴리오미노 1 · 연체세포류', '변환 폭격 1', HGC], ['가운데', '기생 · Σ1 · Σ2', '변환 폭격 2 · 악액질 1', PUR], ['뒷부분', '폴리오미노 2 · Σ3 · 악액질 2', '폴리오미노 3 · 4 → 격노', MAG]] },
    PH: CUT(LINK([
      { id: 'pd6s0', name: '준비 · 폴리오미노 1 · 세포류 · 변환 폭격 1', color: '#7d8aa0',
        wake: '한 변 40m 네모 바닥 · 10m 칸 열여섯 · 떨어지는 곳은 없음. 라이트 파티 둘(예시 1조 = T1 · H1 · D1 · D3 서쪽 / 2조 = T2 · H2 · D2 · D4 동쪽)을 정해 둠.',
        cards: [
          { h: '준비 · 추천 징 · 갈퀴 협동 공격 = 탱커 둘 쉐어 / 협동 공격 = 탱커 둘 산개 + 교대', en: "Waymarks · Chelic Synergy · Synergy", cast: '갈퀴 협동 공격',
            d: [...D0(), CQ(C0, 0, 60, 200, 3, 'bad', 3, { c: TBC, ok: ['T1', 'T2'] }), ON('T1', TB2.T1, 5 * M, 4, 'bad', 4, { c: TBC, ok: ['T1'] }), ON('T2', TB2.T2, 5 * M, 4, 'bad', 4, { c: TBC, ok: ['T2'] })],
            cap: '추천 징(예시): A~D = 북동남서 · 1~4 = 네 구역의 가운데 · 다쟈(전체) 앞에 늘 둘 가운데 하나가 나옴 · 갈퀴 협동 공격 = 적개심 1위 쪽 60° 부채꼴 → 탱커 둘이 겹쳐 맞음(또는 한 명 무적) · 협동 공격 = 적개심 1 · 2위에게 반지름 5m 원 + 1위는 받는 마법 피해 증가 → 갈라진 뒤 바로 교대',
            start: HOME,
            steps: [
              '[추천 징] 10m 칸 열여섯 · A~D = 북동남서 · 1~4 = 네 구역의 가운데(예시): 자리와 라이트 파티 둘을 정해 둠.',
              '[헤미테오스 다쟈] 피할 수 없는 큰 전체 피해: 경감 · 광역 치유.',
              '[갈퀴 협동 공격] 표식이 하나(T1): 앞쪽 60° 부채꼴 → T1 · T2가 겹쳐 맞고 나머지는 보스 뒤.',
              '[협동 공격] 다른 때 표식이 둘(T1 · T2): 저마다 반지름 5m → 북쪽 양옆으로 갈라짐.',
              '[기술 대비] 협동 공격 뒤 T1은 마법 피해를 더 받음: T2가 바로 도발.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HG), face: 'T1' },
              { s: '전체', cast: '헤미테오스 다쟈', by: HG, face: 'T1', tint: FLASH, mk: [] },
              { s: '둘이 쉐어', cast: '갈퀴 협동 공격', by: HG, mv: { T1: [-6, -40], T2: [7, -40] }, face: 0, mk: ['T1'], mkc: TBC },
              { s: '둘로 갈라짐', cast: '협동 공격', by: HG, mv: TB2, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '교대', mv: { T1: [-48, -30], T2: [-17, -30] }, face: 'T2', aggro: { [HG]: 'T2' }, mk: ['T2'], mkc: BLU }
            ],
            roles: [['표식 하나 = T2와 겹침', '표식 둘 = 북서'], ['표식 하나 = T1과 겹침', '표식 둘 = 북동 → 도발'], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['보스 뒤', ''], ['보스 뒤', ''], ['보스 뒤', ''], ['보스 뒤', '']],
            sw: { 2: '두 공격 모두 지속 피해가 크게 남음 → 힐러는 끝난 뒤에도 탱커를 봄.' },
            kp: ['표식 하나 = 겹침', '표식 둘 = 갈라짐 + 교대'] },

          { h: '에테르 폴리오미노 1 + 외측 살육 = 빈 칸 · 부채꼴 사이 → 터진 자리로 옮겨 넷씩 쉐어', en: 'Aetheric Polyominoid · Exocleaver · Unholy Darkness', cast: '외측 살육',
            d: [...D0(), ...MKV(P1, [], 1, 3), ...CELLS(HIT(P1, []), 2, 'warn'), ...EX(0, 2, 'warn'), ...CELLS(HIT(P1, []), 3), ...EX(0, 3), STK('H1', F2.H1, 4, 4), STK('H2', F2.H2, 4, 4), ...EX(30, 5)],
            cap: '십자 표식 둘 = 그 줄과 그 칸이 끝까지 터짐 → 안쪽 두 칸과 바깥 두 칸이 남음(그림은 예시) · 외측 살육 = 보스에서 30° 부채꼴 여섯 + 바로 뒤 사이사이로 여섯 더 · 힐러 둘에게 쉐어(반지름 6m) → 첫 부채꼴이 지나간 자리로 옮기며 넷씩 맞음',
            start: 0,
            steps: [
              '[에테르 폴리오미노] 십자 표식 둘: 북서 구석과 남쪽(예시) → 표식마다 그 줄과 그 칸이 모두 터짐.',
              '[외측 살육] 부채꼴 여섯 예고: 1조는 안쪽 남서 칸 · 2조는 바깥 동쪽 칸에서 부채꼴 사이로.',
              '[외측 살육] 첫 여섯 부채꼴과 칸 폭발이 동시: 사이에 있으면 무사.',
              '[다크 홀리] H1 · H2에게 넷씩 쉐어: 방금 지나간 부채꼴 자리로 한 걸음 옮기며 맞음.',
              '[외측 살육] 둘째 여섯 부채꼴이 사이사이를 채움: 옮긴 자리는 무사.'
            ],
            seq: [
              { s: '십자 둘', cast: '에테르 폴리오미노', by: HG, mv: { T1: [-24, -16], D1: [-24, 10], H1: [-38, 26], D3: [-44, 42], T2: [30, -10], D2: [44, 2], H2: [58, 10], D4: [62, 26] }, face: 0, mk: [] },
              { s: '부채꼴 사이', cast: '외측 살육', by: HG, mv: F1, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '폭발 + 1', cast: '외측 살육', by: HG, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '쉐어', cast: '다크 홀리', by: HG, mv: F2, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '2', cast: '외측 살육', by: HG, face: 0, mk: [] }
            ],
            roles: [['1조 · 서쪽', ''], ['2조 · 동쪽', ''], ['1조 쉐어 중심', ''], ['2조 쉐어 중심', ''], ['1조 · 서쪽', ''], ['2조 · 동쪽', ''], ['1조 · 서쪽', ''], ['2조 · 동쪽', '']],
            sw: { 3: '첫 부채꼴 → 쉐어 → 둘째 부채꼴이 약 2.5초 안에 이어짐 → 넷이 같은 방향으로 옮김.' },
            kp: ['십자 = 줄 · 칸 전부', '터진 부채꼴 자리로'] },

          { h: '연체세포류 = 번호 1~8 순서대로 그 사람 쪽 90° → 홀수는 서 · 짝수는 동', en: 'Pathogenic Cells', cast: '연체세포류',
            d: [...D0(), ...PAIR('T1', 'T2', 3), ...PAIR('D1', 'D2', 4), ...PAIR('D3', 'D4', 5), ...PAIR('H1', 'H2', 6)],
            cap: '머리 위 번호 1~8(무작위 · 그림은 예시) → 약 2초마다 그 번호 쪽으로 90° 부채꼴 · 맞으면 세포 침식 한 번(두 번 겹치면 조종당함) → 저마다 한 번씩만 맞음 · 홀수 = 서(D) · 짝수 = 동(B)에 차례로 나가고, 나머지는 보스 앞뒤에서 기다림',
            start: 0,
            steps: [
              '[연체세포류] 모두에게 번호 1~8: 자기 번호가 홀수인지 짝수인지 먼저 확인.',
              '[기술 대비] 1번 T1은 서쪽 · 2번 T2는 동쪽으로 나감: 나머지 홀수는 남쪽 · 짝수는 북쪽에서 기다림.',
              '[연체세포류] 1번 서쪽 → 2번 동쪽: 맞은 사람은 앞뒤로 들어오고 D1 · D2가 나감.',
              '[연체세포류] 3번 서쪽 → 4번 동쪽: 끝나면 D3 · D4와 교대.',
              '[연체세포류] 5번 서쪽 → 6번 동쪽: 끝나면 H1 · H2와 교대.',
              '[연체세포류] 7번 서쪽 → 8번 동쪽: 모두 한 번씩만 맞고 끝.'
            ],
            seq: [
              { s: '번호', cast: '연체세포류', by: HG, mv: HOME, face: 0, mk: NUM, mkc: GRN },
              { s: '1 · 2 자리', mv: S(LINE, { T1: [-30, 0], T2: [30, 0] }), face: 0, mk: { T1: 1, T2: 2 }, mkc: GRN },
              { s: '1 → 2', cast: '연체세포류', by: HG, face: 0, mk: { T1: 1, T2: 2 }, mkc: GRN },
              { s: '3 → 4', cast: '연체세포류', by: HG, mv: { T1: LINE.D1, D1: [-30, 0], T2: LINE.D2, D2: [30, 0] }, face: 0, mk: { D1: 3, D2: 4 }, mkc: GRN },
              { s: '5 → 6', cast: '연체세포류', by: HG, mv: { D1: LINE.D3, D3: [-30, 0], D2: LINE.D4, D4: [30, 0] }, face: 0, mk: { D3: 5, D4: 6 }, mkc: GRN },
              { s: '7 → 8', cast: '연체세포류', by: HG, mv: { D3: LINE.H1, H1: [-30, 0], D4: LINE.H2, H2: [30, 0] }, face: 0, mk: { H1: 7, H2: 8 }, mkc: GRN }
            ],
            roles: RL(),
            sw: { 2: '부채꼴이 45° 대각선까지 닿음 → 기다리는 사람은 보스 바로 앞뒤에.' },
            kp: ['홀수 = 서 · 짝수 = 동', '한 번씩만 맞기'] },

          { h: '변환 폭격 1 = 줄로 이어진 표식끼리 바뀜 → 큰 원은 네 구석 · 도넛과 쉐어는 가운데 + 춤', en: 'Exchange of Agonies · Choros Ixou', cast: '변환 폭격',
            d: [...D0(), LN(X0.D3, X0.H2, 2, 2), LN(X0.D1, X0.T2, 2, 2), ...BLAST([DD, CNR(DD)], [TH, CTW(TH)], 'H2', 5), ...CH(1, 4), ...CH(0, 6)],
            cap: '여덟에게 표식: 큰 원(노랑 · 반지름 15m) 넷 · 도넛(분홍 · 안쪽 6m만 안전) 셋 · 쉐어(하늘색) 하나 · 두 쌍이 줄로 이어져 시전이 끝날 때 표식이 서로 바뀜 → 바뀐 뒤에는 늘 큰 원 넷이 탱커 · 힐러 전부이거나 딜러 전부 · 그림은 딜러가 큰 원인 경우(예시)',
            start: 0,
            steps: [
              '[에테르 변환] 표식이 뜨기 전에 엑스 모양으로 벌어짐: 누구와 줄이 이어지는지 잘 보이게.',
              '[변환 폭격] 표식 여덟 + 줄 두 개(D3와 H2 · D1과 T2 · 예시): 이어진 사람과 표식이 바뀜을 확인.',
              '[기술 대비] 바뀐 뒤의 표식으로 자리를 정함: 큰 원인 딜러 넷은 네 구석 · 도넛과 쉐어인 탱커 · 힐러는 보스 바로 옆.',
              '[기생체의 춤] 앞뒤 먼저(예시): 구석도 가운데도 대각선보다 옆쪽에 서서 피함.',
              '[변환 폭격] 바로 이어 네 구석의 큰 원 · 도넛 셋 · 쉐어 하나가 터짐: 가운데 넷은 도넛 안쪽에서 쉐어.',
              '[기생체의 춤] 이어서 좌우: 모두 대각선을 넘어 앞뒤로.'
            ],
            seq: [
              { s: '벌어지기', cast: '에테르 변환', by: HG, mv: X0, face: 0, mk: [] },
              { s: '표식 · 줄', cast: '변환 폭격', by: HG, face: 0, mk: R8, mkc: { D3: ORA, H2: YEL, D1: MAG, T2: YEL, T1: MAG, H1: MAG, D4: YEL, D2: YEL } },
              { s: '구석 · 가운데', mv: S(CNR(DD), CTW(TH)), face: 0, mk: R8, mkc: { D1: YEL, D2: YEL, D3: YEL, D4: YEL, T1: MAG, T2: MAG, H1: MAG, H2: ORA } },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '폭격', cast: '어둠 분출', by: HG, face: 0, mk: ['H2'], mkc: ORA },
              { s: '좌우', cast: '기생체의 춤', by: HG, mv: S(CNF(DD), CTN(TH)), face: 0, mk: [] }
            ],
            roles: [['바뀐 뒤 큰 원 = 북서 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 북동 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 남서 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 남동 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 남서 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 남동 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 북서 구석', '아니면 가운데'], ['바뀐 뒤 큰 원 = 북동 구석', '아니면 가운데']],
            why: { D3: '줄이 있는 사람만 바뀜 → 줄이 없으면 지금 표식 그대로 움직임.' },
            sw: { 3: '구석 자리는 대각선 위라 앞뒤와 좌우 사이를 한 걸음에 넘을 수 있음.' },
            kp: ['큰 원 = 구석', '도넛 · 쉐어 = 가운데'] }
        ] },

      { id: 'pd6s1', name: '기생 · Σ1 · 변환 폭격 2 · Σ2', color: '#8a5ad8',
        wake: '협동 공격(둘 가운데 하나) → 다쟈로 시작. 이번 층의 기생은 두 가지: 뱀(연체 기생)은 앞으로, 날개(갑각 기생)는 뒤로 뿜음.',
        cards: [
          { h: '기생 + 기생체의 춤 = 뱀은 바깥 보기 · 날개는 안쪽 보기', en: 'Transmission · Choros Ixou', cast: '기생',
            d: [...D0(), ...TIE(['T1', 'H1', 'D2', 'D4'], SIDE, 1, 1), ...TIE(['T2', 'H2', 'D1', 'D3'], SIDE, 1, 1, GRN), ...CH(1, 2), ...REEK(R8, SIDE, OUTA, 3), ...CH(0, 4)],
            cap: '뱀에 이어지면(연체 기생) 몸 앞쪽으로 30° · 날개에 이어지면(갑각 기생) 몸 뒤쪽으로 30° → 뱀은 바깥을 보고 날개는 보스를 봄 → 여덟 줄기가 모두 바깥으로 나감 · 그림: 보라 = 뱀 T1 · H1 · D2 · D4 / 초록 = 날개 T2 · H2 · D1 · D3(예시)',
            start: 0,
            steps: [
              '[기생] 보스의 뱀 또는 날개에서 줄이 이어짐: 자기 것이 어느 쪽인지 확인하고 엑스 모양으로 벌어짐.',
              '[기생체의 춤] 앞뒤 90°씩(예시): 대각선보다 옆쪽에 서서 피함.',
              '[입김] 셈이 끝나 굳은 채 뿜음: 보라(뱀)는 바깥 · 초록(날개)은 보스를 보고 있어 모두 바깥으로 나감.',
              '[기생체의 춤] 이어서 좌우 90°씩: 굳음이 풀리자마자 대각선을 넘어 앞뒤로.'
            ],
            seq: [
              { s: '줄', cast: '기생', by: HG, mv: SIDE, face: 0, mk: R8, mkc: { T1: PUR, H1: PUR, D2: PUR, D4: PUR, T2: GRN, H2: GRN, D1: GRN, D3: GRN } },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, pface: { T1: OUTA.T1, H1: OUTA.H1, D2: OUTA.D2, D4: OUTA.D4, T2: HG, H2: HG, D1: HG, D3: HG }, face: 0, mk: [] },
              { s: '바깥으로', cast: '입김', by: HG, face: 0, mk: R8, mkc: { T1: PUR, H1: PUR, D2: PUR, D4: PUR, T2: GRN, H2: GRN, D1: GRN, D3: GRN } },
              { s: '좌우', cast: '기생체의 춤', by: HG, mv: FB, pface: { '*': null }, face: 0, mk: [] }
            ],
            roles: [['안쪽 북서', ''], ['안쪽 북동', ''], ['바깥 남서', ''], ['바깥 남동', ''], ['안쪽 남서', ''], ['안쪽 남동', ''], ['바깥 북서', ''], ['바깥 북동', '']],
            sw: { 2: '근접이 원거리 쪽으로 뿜지 않게 살짝 옆으로 비껴 봄.' },
            kp: ['뱀 = 바깥 보기', '날개 = 보스 보기'] },

          { h: '폴리오미노Σ 1 + 어둠의 반구 = 맞은편에 원을 버리고 하나뿐인 안쪽 칸으로', en: 'Polyominoid Sigma 1 · Dark Dome', cast: '에테르 폴리오미노Σ',
            d: [...D0(), ...MKV([[0, 0], [3, 2]], [[3, 0], [0, 3]], 1, 4), LN(CC(0, 0), CC(3, 0), 1, 3), LN(CC(0, 3), CC(3, 2), 1, 3), ...DOME(DR1, 3, 4), ...CELLS(HIT([[3, 0], [0, 3]], [[0, 0], [3, 2]]), 3, 'warn'), ...CELLS(HIT([[3, 0], [0, 3]], [[0, 0], [3, 2]]), 4)],
            cap: '표식 넷이 둘씩 줄로 이어짐 → 바꿔 읽으면 안쪽 네 칸 가운데 하나만 남음(그림 = 안쪽 남서 · 예시) · 어둠의 반구 = 시전이 끝나는 순간 발밑에 보이지 않는 반지름 5m 원 → 남는 칸의 대각 맞은편에 버리고 이동',
            start: 0,
            steps: [
              '[에테르 폴리오미노Σ] 십자 둘 · 엑스 둘이 줄로 이어짐: 바꿔 읽으면 남는 칸은 안쪽 남서 하나(예시).',
              '[어둠의 반구] 시전이 끝날 때까지 남는 칸의 맞은편(북동)에 모임: 발밑 원을 거기에 버림.',
              '[기술 대비] 원이 깔리자마자 가운데를 지나 안쪽 남서 칸으로: 원은 눈에 보이지 않음.',
              '[다쟈 폴리오미노] 표식이 바뀐 뒤 칸 폭발 + 반구가 동시에 터짐: 안쪽 남서 칸은 무사.'
            ],
            seq: [
              { s: '표식 · 줄', cast: '에테르 폴리오미노Σ', by: HG, mv: X0, face: 0, mk: [] },
              { s: '반구 버리기', cast: '어둠의 반구', by: HG, mv: DR1, face: 0, mk: [] },
              { s: '남는 칸', mv: INC(1, 2), face: 0, mk: [] },
              { s: '폭발', cast: '다쟈 폴리오미노', by: HG, bm: { [PL]: CC(3, 0), [CR]: CC(0, 0), [CR + '#2']: CC(3, 2), [PL + '#2']: CC(0, 3) }, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '남는 칸 안에 버리면 여덟이 설 자리가 없어짐.' },
            kp: ['Σ = 바꿔 읽기', '원 버리고 이동'] },

          { h: '변환 폭격 2 + 외측 살육 = 서쪽 탱커 · 힐러 / 동쪽 딜러 → 원은 위 · 쉐어는 아래', en: 'Exchange of Agonies 2 · Exocleaver', cast: '변환 폭격',
            d: [...D0(), LN(B2.T1, B2.D2, 2, 2), LN(B2.H1, B2.D1, 2, 2), ...EX(0, 3, 'warn'), ...EX(0, 4), ON('T1', B2.T1, 15 * M, 4, 'bad', 4, { c: YEL, ok: ['T1'] }), ON('D1', B2.D1, 15 * M, 4, 'bad', 4, { c: YEL, ok: ['D1'] }), STK('H1', B2.H1, 4, 4), STK('D2', B2.D2, 4, 4), ...EX(30, 5)],
            cap: '이번 표식은 넷뿐: 탱커 · 힐러 가운데 큰 원(노랑) 하나 · 쉐어(하늘색) 하나 / 딜러 가운데 큰 원 하나 · 쉐어 하나 · 탱커 · 힐러와 딜러가 줄로 이어져 서로 바뀜 → 서쪽 = 탱커 · 힐러 · 동쪽 = 딜러 · 큰 원은 북쪽 · 쉐어와 표식 없는 사람은 남쪽(예시) · 부채꼴 사이에 섬',
            start: 0,
            steps: [
              '[에테르 변환] 표식이 뜨기 전에 좌우로 나뉨: 탱커 · 힐러는 서쪽 · 딜러는 동쪽.',
              '[변환 폭격] T1 쉐어 · H1 큰 원 · D1 쉐어 · D2 큰 원 + 줄 두 개(예시): 바뀌면 T1 · D1이 큰 원, H1 · D2가 쉐어.',
              '[외측 살육] 부채꼴 여섯 예고: 큰 원은 북쪽 · 쉐어 셋씩은 남쪽, 모두 부채꼴 사이로.',
              '[외측 살육] 첫 여섯 부채꼴 + 큰 원 둘 + 쉐어 둘이 동시에 터짐: 저마다 사이에서 맞음.',
              '[외측 살육] 둘째 여섯 부채꼴: 방금 지나간 자리로 30° 옮겨 피함.'
            ],
            seq: [
              { s: '서 · 동', cast: '에테르 변환', by: HG, mv: { T1: [-40, -46], H1: [-54, 36], T2: [-24, 14], H2: [-60, 0], D1: [40, -46], D2: [54, 36], D3: [24, 14], D4: [60, 0] }, face: 0, mk: [] },
              { s: '표식 · 줄', cast: '변환 폭격', by: HG, mv: { T1: B2.T1, H1: B2.H1, D1: B2.D1, D2: B2.D2 }, face: 0, mk: ['T1', 'H1', 'D1', 'D2'], mkc: { T1: ORA, H1: YEL, D1: ORA, D2: YEL } },
              { s: '부채꼴 사이', cast: '외측 살육', by: HG, mv: B2, face: 0, mk: ['T1', 'H1', 'D1', 'D2'], mkc: { T1: YEL, D1: YEL, H1: ORA, D2: ORA } },
              { s: '폭격 + 1', cast: '외측 살육', by: HG, face: 0, mk: ['T1', 'H1', 'D1', 'D2'], mkc: { T1: YEL, D1: YEL, H1: ORA, D2: ORA } },
              { s: '2', cast: '외측 살육', by: HG, mv: B2B, face: 0, mk: [] }
            ],
            roles: [['서쪽', '큰 원 = 북'], ['서쪽', '큰 원 = 북'], ['서쪽', '쉐어 = 남'], ['서쪽', '쉐어 = 남'], ['동쪽', '큰 원 = 북'], ['동쪽', '쉐어 = 남'], ['동쪽', ''], ['동쪽', '']],
            why: { H1: '줄은 늘 탱커 · 힐러와 딜러 사이에 이어지고 서로 다른 표식끼리 바뀜 → 이어진 사람은 지금과 반대 자리로.' },
            sw: { 3: '남쪽 셋이 부채꼴 폭보다 넓게 서면 가장자리 사람이 맞음 → 앞뒤로 줄을 섬.' },
            kp: ['서 = 탱커 · 힐러 / 동 = 딜러', '원 = 위 · 쉐어 = 아래'] },

          { h: '폴리오미노Σ 2 + 다크 홀리 = 안쪽에 남는 두 칸에서 넷씩 쉐어', en: 'Polyominoid Sigma 2 · Unholy Darkness', cast: '다크 홀리',
            d: [...D0(), ...MKV([[2, 0], [3, 3]], [[0, 3], [3, 0]], 1, 3), LN(CC(2, 0), CC(0, 3), 1, 2), LN(CC(3, 0), CC(3, 3), 1, 2), ...CELLS(HIT([[0, 3], [3, 0]], [[2, 0], [3, 3]]), 2, 'warn'), ...CELLS(HIT([[0, 3], [3, 0]], [[2, 0], [3, 3]]), 3), STK('H1', SPOTS(1, 2, 4)[2], 3, 3), STK('H2', SPOTS(2, 1, 4)[2], 3, 3)],
            cap: '바꿔 읽으면 안쪽 두 칸이 대각으로 남음(그림 = 안쪽 남서 · 북동 · 예시) · 1조는 서쪽 칸 · 2조는 동쪽 칸(나란히 남으면 북쪽이 1조) · 힐러 둘 쉐어와 칸 폭발이 거의 동시',
            start: 0,
            steps: [
              '[에테르 폴리오미노Σ] 십자 둘 · 엑스 둘이 줄로 이어짐: 바꿔 읽으면 안쪽 남서 · 북동 두 칸이 남음(예시).',
              '[기술 대비] H1 · H2에게 쉐어 표식: 1조는 남서 칸 · 2조는 북동 칸으로 모임.',
              '[다크 홀리] 칸 폭발과 동시에 넷씩 쉐어: 두 칸은 무사.'
            ],
            seq: [
              { s: '표식 · 줄', cast: '에테르 폴리오미노Σ', by: HG, mv: { T1: [-24, 8], D1: [-10, 24], H1: [-46, 30], D3: [-32, 46], T2: [24, -8], D2: [10, -26], H2: [46, -28], D4: [32, -46] }, face: 0, mk: [] },
              { s: '두 칸', cast: '다크 홀리', by: HG, mv: S(INC(1, 2, GA), INC(2, 1, GB)), face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '폭발 + 쉐어', cast: '다쟈 폴리오미노', by: HG, bm: { [PL]: CC(0, 3), [CR]: CC(2, 0), [PL + '#2']: CC(3, 0), [CR + '#2']: CC(3, 3) }, face: 0, mk: ['H1', 'H2'], mkc: ORA }
            ],
            roles: [['1조', ''], ['2조', ''], ['1조 쉐어 중심', ''], ['2조 쉐어 중심', ''], ['1조', ''], ['2조', ''], ['1조', ''], ['2조', '']],
            sw: { 1: '배치에 따라 바깥 칸이 남기도 함 → 안쪽 두 칸을 먼저 찾기.' },
            kp: ['안쪽 두 칸 = 조마다 하나', '1조 서 · 2조 동'] },

          { h: '어둠의 잿더미 + 기생체의 춤 = 근접 안쪽 · 원거리 바깥 엑스 산개로 두 번 피함', en: 'Dark Ashes · Choros Ixou', cast: '어둠의 잿더미',
            d: [...D0(), ...CH(0, 2), ...ASHZ(ASH1, R8, 3), ...CH(1, 4)],
            cap: '첫 춤 → 약 1초 뒤 어둠의 잿더미(저마다 반지름 6m) → 약 2초 뒤 둘째 춤 · 안쪽 = 탱커 · 근접 / 바깥 = 힐러 · 원거리(예시) · 대각선 바로 옆에 서서 원을 맞은 뒤 한 걸음만 넘어감',
            start: 0,
            steps: [
              '[어둠의 잿더미] 모두에게 산개 표식: 엑스 모양으로, 안쪽 넷 · 바깥 넷.',
              '[기생체의 춤] 좌우 먼저(예시): 모두 대각선보다 앞뒤 쪽에 섬.',
              '[어둠의 잿더미] 저마다 반지름 6m 원: 겹치지 않게 맞음.',
              '[기생체의 춤] 이어서 앞뒤: 모두 대각선을 넘어 좌우로.'
            ],
            seq: [
              { s: '산개', cast: '어둠의 잿더미', by: HG, mv: ASH1, face: 0, mk: R8, mkc: MAG },
              { s: '좌우', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '산개 폭발', cast: '어둠의 잿더미', by: HG, face: 0, mk: R8, mkc: MAG },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, mv: ASH2, face: 0, mk: [] }
            ],
            roles: [['안쪽 북서', ''], ['안쪽 북동', ''], ['바깥 남서', ''], ['바깥 남동', ''], ['안쪽 남서', ''], ['안쪽 남동', ''], ['바깥 북서', ''], ['바깥 북동', '']],
            sw: { 3: '원을 맞기 전에 먼저 넘어가면 옆 사람과 겹침.' },
            kp: ['대각선 옆에 서기', '원 맞고 넘어가기'] }
        ] },

      { id: 'pd6s2', name: '악액질 1', color: '#3fae5a',
        wake: '악액질 = 여덟 모두에게 디버프 두 개: 색(보라 = 연체 공격 저항 감소 · 초록 = 갑각 공격 저항 감소)과 초(8 · 12 · 16 · 20). 같은 초가 보라 하나 · 초록 하나씩. 보스가 북쪽을 볼 때 서쪽 = 날개(갑각) · 동쪽 = 뱀(연체).',
        cards: [
          { h: '악액질 1 (앞) = 보라 서 · 초록 동 → 저마다 터질 자리로 → 20초 짝이 먼저 맞음', en: 'Cachexia · Aetheronecrosis · Dual Predation', cast: '악액질',
            d: [...D0(), NEC('H1', CX.H1, 3), NEC('H2', CX.H2, 3), NEC('D1', CX.D1, 4), NEC('D2', CX.D2, 4), NEC('D3', CX.D3, 5), NEC('D4', CX.D4, 5), ...BITE('T1', 'T2', 6)],
            cap: '마활세포 = 초가 끝나면 그 사람 둘레 반지름 8m 폭발 + 받는 물리 피해 증가 → 폭발에 남이 닿지 않게 · 갑각연체 쌍격 = 서쪽 · 동쪽에서 보스와 가장 가까운 한 명씩 반지름 5m 원 · 맞으면 색이 반대로 바뀜 · 그림 순서(예시): 20초 T1 · T2 / 8초 H1 · H2 / 12초 D1 · D2 / 16초 D3 · D4',
            start: 0,
            steps: [
              '[악액질] 디버프 두 개 확인: 보라는 서쪽 · 초록은 동쪽으로 나뉨.',
              '[기술 대비] 20초 짝은 보스 바로 옆 · 나머지는 바깥 세 자리로 벌어짐: 서쪽 위 16 · 가운데 12 · 아래 8 / 동쪽은 위아래가 반대(예시).',
              '[마활세포] 8초 짝 H1 · H2가 터짐: 옆 사람과 8m 넘게 떨어져 있어 무사.',
              '[마활세포] 12초 짝 D1 · D2가 터짐: 자리는 그대로.',
              '[마활세포] 16초 짝 D3 · D4가 터짐: 20초 짝만 아직 안 터짐.',
              '[갑각연체 쌍격] 가장 가까운 T1 · T2가 맞음: 서쪽은 갑각 공격 · 동쪽은 연체 공격 → 둘의 색이 반대로 바뀜.'
            ],
            seq: [
              { s: '색 확인', cast: '악액질', by: HG, mv: PG0, face: 0, mk: R8, mkc: PGC },
              { s: '자리', mv: CX, face: 0, mk: { T1: 20, T2: 20, H1: 8, H2: 8, D1: 12, D2: 12, D3: 16, D4: 16 }, mkc: PGC },
              { s: '8초', cast: '마활세포', by: HG, face: 0, mk: { H1: 8, H2: 8 }, mkc: PGC },
              { s: '12초', cast: '마활세포', by: HG, face: 0, mk: { D1: 12, D2: 12 }, mkc: PGC },
              { s: '16초', cast: '마활세포', by: HG, face: 0, mk: { D3: 16, D4: 16 }, mkc: PGC },
              { s: '쌍격 1', cast: '갑각연체 쌍격', by: HG, face: 0, mk: ['T1', 'T2'], mkc: PGC }
            ],
            roles: RL(),
            why: { T1: '먼저 터진 사람은 받는 물리 피해가 늘어나 있음 → 아직 안 터진 20초 짝이 첫 쌍격을 맡음.' },
            sw: { 5: '보라가 동쪽(뱀) 공격을 맞거나 초록이 서쪽(날개) 공격을 맞으면 쓰러짐.' },
            kp: ['보라 = 서 · 초록 = 동', '20초가 첫 쌍격'] },

          { h: '악액질 1 (뒤) = 8 → 12 → 16초 짝이 차례로 안쪽 → 모두 반대쪽으로 넘어가 날갯짓', en: 'Dual Predation · Ptera Ixou', cast: '갑각연체 쌍격',
            d: [...D0(), NEC('T1', [-10, -84], 1), NEC('T2', [10, 84], 1), ...BITE('H1', 'H2', 2), ...BITE('D1', 'D2', 3), ...BITE('D3', 'D4', 4), ...PTERA(6)],
            cap: '쌍격은 약 4초마다 네 번 → 20 · 8 · 12 · 16초 짝 순서로 보스 옆에 붙었다가 나감 · 나온 사람은 가장 가까운 사람이 되지 않게 물러남 · 쌍격이 끝나면 여덟 모두 색이 바뀌어 있음 → 처음과 반대쪽으로 넘어가 기생체의 날갯짓을 맞음',
            start: 0,
            steps: [
              '[마활세포] 맞고 나온 20초 짝 T1은 북쪽 · T2는 남쪽 끝에서 터짐: 그사이 H1 · H2가 보스 옆으로 들어감.',
              '[갑각연체 쌍격] 둘째: H1 · H2가 맞고 색이 바뀜 → 바로 바깥으로.',
              '[갑각연체 쌍격] 셋째: 12초 짝 D1 · D2가 들어와 맞음.',
              '[갑각연체 쌍격] 넷째: 16초 짝 D3 · D4가 들어와 맞음 → 이제 여덟 모두 색이 반대.',
              '[기술 대비] 모두 보스를 지나 처음과 반대쪽으로: 이제 보라가 된 사람은 서 · 초록이 된 사람은 동.',
              '[기생체의 날갯짓] 서쪽 절반은 갑각 · 동쪽 절반은 연체 공격: 반대쪽으로 넘어왔으면 버팀 → 광역 치유.'
            ],
            seq: [
              { s: '20초', cast: '마활세포', by: HG, mv: { T1: [-10, -84], T2: [10, 84], H1: [-24, 0], H2: [24, 0] }, face: 0, mk: { T1: 20, T2: 20 }, mkc: { T1: GRN, T2: PUR } },
              { s: '쌍격 2', cast: '갑각연체 쌍격', by: HG, face: 0, mk: ['H1', 'H2'], mkc: { H1: PUR, H2: GRN } },
              { s: '쌍격 3', cast: '갑각연체 쌍격', by: HG, mv: { H1: [-52, 48], H2: [52, -48], D1: [-24, 0], D2: [24, 0] }, face: 0, mk: ['D1', 'D2'], mkc: { D1: PUR, D2: GRN } },
              { s: '쌍격 4', cast: '갑각연체 쌍격', by: HG, mv: { D1: [-74, 10], D2: [74, -10], D3: [-24, 0], D4: [24, 0] }, face: 0, mk: ['D3', 'D4'], mkc: { D3: PUR, D4: GRN } },
              { s: '반대쪽', mv: { T1: [24, -14], D1: [36, 0], H1: [48, 14], D3: [24, 12], T2: [-24, 14], D2: [-36, 0], H2: [-48, -14], D4: [-24, -12] }, face: 0, mk: R8, mkc: { T1: GRN, H1: GRN, D1: GRN, D3: GRN, T2: PUR, H2: PUR, D2: PUR, D4: PUR } },
              { s: '날갯짓', cast: '기생체의 날갯짓', by: HG, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 4: '날갯짓은 보스 몸 가운데에서 갈라지는 좌우 절반 → 확실히 한쪽으로.' },
            kp: ['20 → 8 → 12 → 16', '끝나면 반대쪽'] }
        ] },

      { id: 'pd6s3', name: '폴리오미노 2 · 변환 폭격 3 · Σ3 · 악액질 2', color: '#d85aa0',
        wake: '협동 공격(둘 가운데 하나) → 다쟈로 시작. 변환 폭격 3은 처음과 같고, 마지막 악액질 2는 지금까지의 디버프가 모두 겹침.',
        cards: [
          { h: '에테르 폴리오미노 2 + 어둠의 구체 = 바둑판 여덟 칸에 한 명씩 → 원 버리고 옆 칸으로', en: 'Aetheric Polyominoid 2 · Dark Sphere · Dark Dome', cast: '어둠의 구체',
            d: [...D0(), ...MKV([], [[1, 1], [2, 2]], 1, 3), ...CELLS(HIT([], [[1, 1], [2, 2]]), 2, 'warn'), ...CELLS(HIT([], [[1, 1], [2, 2]]), 3), ...R8.map(r => ON(r, CHK[r], 10 * M, 3, 'bad', 3, { c: MAG, ok: [r] })), ...DOME(CHK, 4, 5)],
            cap: '엑스 표식 둘이 대각으로 나란함 → 남는 칸이 바둑판처럼 여덟 · 어둠의 구체 = 저마다 반지름 10m 큰 원 → 한 칸에 한 명씩 칸 가운데 · 그사이 어둠의 반구(보이지 않는 원)가 발밑에 깔림 → 터지자마자 방금 폭발한 옆 칸으로 · 자리 예시: 두 칸짜리 구역마다 한 명',
            start: 0,
            steps: [
              '[에테르 폴리오미노] 엑스 표식 둘(예시): 대각이 모두 터짐 → 남는 칸은 바둑판 모양 여덟 칸.',
              '[어둠의 구체] 모두에게 큰 원 표식: 저마다 맡은 구역의 남는 칸 가운데로.',
              '[어둠의 구체] 칸 폭발 + 저마다 반지름 10m 원: 칸 가운데면 서로 닿지 않음 · 이때 발밑에 반구가 깔림.',
              '[기술 대비] 방금 터진 옆 칸으로 바로 옮김: 원래 자리에는 보이지 않는 원.',
              '[어둠의 반구] 원래 자리의 원 여덟이 터짐: 옆 칸은 무사.'
            ],
            seq: [
              { s: '엑스 둘', cast: '에테르 폴리오미노', by: HG, mv: S(HOME, { T1: [12, -42], T2: [36, -22], D2: [34, 0] }), face: 0, mk: [] },
              { s: '한 칸에 하나', cast: '어둠의 구체', by: HG, mv: CHK, face: 0, mk: R8, mkc: MAG },
              { s: '폭발 + 큰 원', cast: '어둠의 구체', by: HG, face: 0, mk: R8, mkc: MAG },
              { s: '옆 칸으로', mv: CHK2, face: 0, mk: [] },
              { s: '반구', cast: '어둠의 반구', by: HG, face: 0, mk: [] }
            ],
            roles: [['북쪽 가운데 서편', ''], ['안쪽 북동', ''], ['남서 구석 쪽', ''], ['동쪽 가운데', ''], ['안쪽 남서', ''], ['남쪽 가운데 동편', ''], ['서쪽 가운데', ''], ['북동 구석 쪽', '']],
            sw: { 2: '칸 가장자리에 서면 대각 옆 사람 원과 겹침.' },
            kp: ['한 칸에 한 명 · 가운데', '터지면 옆 칸'] },

          { h: '변환 폭격 3 + 기생체의 춤 = 첫 번째와 같음(그림은 탱커 · 힐러가 큰 원인 경우)', en: 'Exchange of Agonies 3 · Choros Ixou', cast: '변환 폭격',
            d: [...D0(), LN(X0.T1, X0.D2, 1, 1), LN(X0.H1, X0.D4, 1, 1), ...BLAST([TH, CNF(TH)], [DD, CTN(DD)], 'D2', 4), ...CH(0, 3), ...CH(1, 5)],
            cap: '처음과 같은 큰 원 넷 · 도넛 셋 · 쉐어 하나 · 이번 그림은 바뀐 뒤 탱커 · 힐러가 큰 원 → 구석: T1 북서 · T2 북동 · H1 남서 · H2 남동 / 딜러 넷은 보스 바로 옆 · 춤이 폭발보다 약 0.5초 먼저',
            start: 0,
            steps: [
              '[변환 폭격] 표식 여덟 + 줄 두 개(T1과 D2 · H1과 D4 · 예시): 이어진 사람과 표식이 바뀜.',
              '[기술 대비] 바뀐 뒤의 표식으로 자리를 정함: 큰 원인 탱커 · 힐러는 네 구석 · 도넛과 쉐어인 딜러는 보스 앞.',
              '[기생체의 춤] 좌우 먼저(예시): 구석도 가운데도 대각선보다 앞뒤 쪽이라 무사.',
              '[변환 폭격] 큰 원 넷 · 도넛 셋 · 쉐어 하나가 터짐: 딜러 넷은 도넛 안쪽에서 쉐어.',
              '[기생체의 춤] 이어서 앞뒤: 모두 대각선을 넘어 좌우로.'
            ],
            seq: [
              { s: '표식 · 줄', cast: '변환 폭격', by: HG, mv: X0, face: 0, mk: R8, mkc: { T1: ORA, D2: YEL, H1: MAG, D4: YEL, T2: YEL, H2: YEL, D1: MAG, D3: MAG } },
              { s: '구석 · 가운데', mv: S(CNF(TH), CTN(DD)), face: 0, mk: R8, mkc: { T1: YEL, T2: YEL, H1: YEL, H2: YEL, D1: MAG, D3: MAG, D4: MAG, D2: ORA } },
              { s: '좌우', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '폭격', cast: '어둠 분출', by: HG, face: 0, mk: ['D2'], mkc: ORA },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, mv: S(CNR(TH), CTW(DD)), face: 0, mk: [] }
            ],
            roles: [['북서 구석', ''], ['북동 구석', ''], ['남서 구석', ''], ['남동 구석', ''], ['가운데', ''], ['가운데 · 쉐어', ''], ['가운데', ''], ['가운데', '']],
            sw: { 1: '근접이 먼저 구석에 가 있으면 줄이 이어진 짝과 엇갈려 늦어짐 → 표식을 보고 출발.' },
            kp: ['큰 원 = 구석', '춤 → 폭격 → 춤'] },

          { h: '폴리오미노Σ 3 + 기생체의 춤 = 바깥 두 칸 가운데 팔이 안 가리키는 하나', en: 'Polyominoid Sigma 3 · Choros Ixou', cast: '에테르 폴리오미노Σ',
            d: [...D0(), ...MKV([[3, 0], [0, 3]], [[1, 2]], 1, 4), LN(CC(0, 3), CC(1, 2), 1, 3), ...CELLS(HIT([[3, 0], [1, 2]], [[0, 3]]), 2, 'warn', 3), ...CH(1, 2, 'warn'), ...CH(1, 3), ...CELLS(HIT([[3, 0], [1, 2]], [[0, 3]]), 4), ...CH(0, 5)],
            cap: '표식 셋 가운데 둘만 줄로 이어짐 → 바꿔 읽으면 바깥쪽에 두 칸이 대각 맞은편으로 남음(그림 = 서쪽 위 · 남쪽 아래 · 예시) · 첫 춤이 그 가운데 한 칸을 휩쓺 → 팔을 보고 남은 한 칸으로 · 폭발 뒤 둘째 춤이 바로 이어짐',
            start: 0,
            steps: [
              '[에테르 폴리오미노Σ] 십자 하나는 그대로 · 나머지 십자와 엑스가 줄로 이어짐: 남는 칸은 서쪽과 남쪽 두 칸(예시).',
              '[기생체의 춤] 팔이 앞뒤를 가리킴(예시): 남쪽 칸은 휩쓸림 → 여덟 모두 서쪽 칸으로.',
              '[기생체의 춤] 앞뒤 90°씩 폭발: 서쪽 칸은 무사.',
              '[다쟈 폴리오미노] 곧바로 칸 폭발: 서쪽 칸에 그대로.',
              '[기생체의 춤] 이어서 좌우: 대각선을 넘어 북쪽으로 달림.'
            ],
            seq: [
              { s: '표식 셋', cast: '에테르 폴리오미노Σ', by: HG, mv: { T1: [-22, -9], T2: [6, 26], D1: [-36, -2], D2: [20, 38], H1: [-50, -8], H2: [-48, 10], D3: [-62, 6], D4: [6, 48] }, face: 0, mk: [] },
              { s: '서쪽 칸', cast: '기생체의 춤', by: HG, mv: INC(0, 1), face: 0, mk: [] },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '칸 폭발', cast: '다쟈 폴리오미노', by: HG, bm: { [PL + '#2']: CC(1, 2), [CR]: CC(0, 3) }, face: 0, mk: [] },
              { s: '좌우', cast: '기생체의 춤', by: HG, mv: { T1: [-18, -44], T2: [-6, -30], D1: [-22, -58], D2: [-34, -62], H1: [-46, -76], H2: [-32, -80], D3: [-58, -90], D4: [-42, -92] }, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '줄이 없는 십자는 자리가 안 바뀜.' },
            kp: ['바깥 두 칸 먼저 찾기', '춤 보고 하나 고르기'] },

          { h: '악액질 2 = 색으로 좌우 · Σ4로 네 칸 · 구체는 북 / 쉐어는 남 · 기생은 바깥으로', en: 'Cachexia 2 · Transmission · Sigma 4 · Ptera Ixou', cast: '기생체의 날갯짓',
            d: [...D0(), ...TIE(['T1', 'H1', 'D2', 'D4'], KT0, 2, 2, MAG), ...TIE(['T2', 'H2', 'D1', 'D3'], KT0, 2, 2, YEL), ...MKV([[1, 0], [2, 0]], [[2, 2], [1, 2]], 3, 5), LN(CC(1, 0), CC(2, 2), 3, 4), ...CELLS(HIT([[2, 2], [2, 0]], [[1, 0], [1, 2]]), 4, 'warn'), ...CELLS(HIT([[2, 2], [2, 0]], [[1, 0], [1, 2]]), 5), ...PTERA(5), ON('T1', K2.T1, 10 * M, 5, 'bad', 5, { c: MAG, ok: ['T1'] }), ON('D2', K2.D2, 10 * M, 5, 'bad', 5, { c: MAG, ok: ['D2'] }), STK('H1', K2.H1, 5, 5), STK('H2', K2.H2, 5, 5), ...REEK(R8, K2, K2A, 6)],
            cap: '이번에는 쌍격 없이 색만 → 보라 = 서쪽(날개 쪽) · 초록 = 동쪽(뱀 쪽)이 바로 날갯짓 자리 · 색마다 한 명은 어둠의 구체(반지름 10m) · 한 명은 쉐어(반지름 6m) → 구체는 북쪽 칸에 혼자 · 쉐어와 나머지는 남쪽 칸에 셋이 함께 · 맞은 직후 기생이 터짐 → 뱀은 바깥 · 날개는 안쪽을 봄 · 그림: 보라 = T1 · H1 · D1 · D3 / 초록 = T2 · H2 · D2 · D4 · 기생 줄은 분홍 = 뱀 T1 · H1 · D2 · D4 / 노랑 = 날개 T2 · H2 · D1 · D3(예시)',
            start: 0,
            steps: [
              '[악액질] 색 확인: 보라는 서쪽 · 초록은 동쪽 절반으로 → 끝까지 이쪽에만 있음.',
              '[기생] 여덟 모두 뱀 또는 날개: 바깥을 볼지 안쪽을 볼지 기억.',
              '[에테르 폴리오미노Σ] 표식 넷 · 줄 하나(예시): 바꿔 읽으면 서쪽 두 칸 · 동쪽 두 칸이 남음.',
              '[기술 대비] 위아래로 갈라짐: 구체 T1 · D2는 저마다 북쪽 칸에 혼자 · 쉐어 H1 · H2는 남쪽 칸에 셋씩.',
              '[기생체의 날갯짓] 칸 폭발 · 구체 둘 · 쉐어 둘 · 좌우 날갯짓이 한꺼번에: 자기 색 쪽 남는 칸이면 버팀.',
              '[입김] 약 1초 뒤 기생이 터짐: 뱀은 바깥 · 날개는 안쪽을 보고 있어 모두 바깥으로 나감.'
            ],
            seq: [
              { s: '색 확인', cast: '악액질', by: HG, mv: PG0, face: 0, mk: R8, mkc: PGC },
              { s: '기생', cast: '기생', by: HG, mv: KT0, face: 0, mk: R8, mkc: { T1: MAG, H1: MAG, D2: MAG, D4: MAG, T2: YEL, H2: YEL, D1: YEL, D3: YEL } },
              { s: '표식 · 줄', cast: '에테르 폴리오미노Σ', by: HG, face: 0, mk: [] },
              { s: '북 · 남', mv: K2, face: 0, mk: ['T1', 'D2', 'H1', 'H2'], mkc: { T1: MAG, D2: MAG, H1: ORA, H2: ORA } },
              { s: '한꺼번에', cast: '기생체의 날갯짓', by: HG, bm: { [PL]: CC(2, 2), [CR]: CC(1, 0) }, pface: S(K2A, { T2: 270, H2: 270, D1: 0, D3: 0 }), face: 0, mk: ['T1', 'D2', 'H1', 'H2'], mkc: { T1: MAG, D2: MAG, H1: ORA, H2: ORA } },
              { s: '입김', cast: '입김', by: HG, face: 0, mk: [] }
            ],
            roles: [['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸'], ['구체면 북쪽 칸', '아니면 남쪽 칸']],
            why: { T1: '볼 것이 많을 때는 색 → 남는 칸 → 구체인지 쉐어인지 → 보는 방향 순서로 하나씩.' },
            sw: { 4: '셋은 같은 방향으로 뿜도록 옆으로 나란히 섬.' },
            kp: ['색 → 칸 → 북 · 남 → 방향', '뱀 = 바깥 · 날개 = 안쪽'] }
        ] },

      { id: 'pd6s4', name: '폴리오미노 3 · 4 · 격노', color: '#e0506a',
        wake: '악액질 2 뒤에는 협동 공격 없이 바로 이어짐. 마지막 두 폴리오미노는 줄이 없으니 보이는 그대로 읽음.',
        cards: [
          { h: '에테르 폴리오미노 3 + 어둠의 반구 = 하나 남는 안쪽 칸의 맞은편에 버리고 이동', en: 'Aetheric Polyominoid 3 · Dark Dome', cast: '어둠의 반구',
            d: [...D0(), ...MKV([[0, 3], [3, 0]], [[3, 3], [0, 1]], 1, 4), ...DOME(DR3, 3, 4), ...CELLS(HIT([[0, 3], [3, 0]], [[3, 3], [0, 1]]), 3, 'warn'), ...CELLS(HIT([[0, 3], [3, 0]], [[3, 3], [0, 1]]), 4)],
            cap: '십자 둘 · 엑스 둘 · 줄 없음 → 안쪽 한 칸만 남음(그림 = 안쪽 북동 · 예시) · 반구를 맞은편 안쪽에 버린 뒤 가운데를 건너 들어감',
            start: 0,
            steps: [
              '[에테르 폴리오미노] 십자 둘 · 엑스 둘: 줄이 없으니 그대로 읽음 → 남는 칸은 안쪽 북동 하나(예시).',
              '[어둠의 반구] 시전이 끝날 때까지 맞은편 남서에 모임: 발밑 원을 거기에 버림.',
              '[기술 대비] 원이 깔리자마자 출발: 가운데를 건너 안쪽 북동 칸으로.',
              '[다쟈 폴리오미노] 칸 폭발 + 반구가 거의 동시: 안쪽 북동 칸은 무사.'
            ],
            seq: [
              { s: '표식 넷', cast: '에테르 폴리오미노', by: HG, mv: HOME, pface: { '*': null }, face: 0, mk: [] },
              { s: '반구 버리기', cast: '어둠의 반구', by: HG, mv: DR3, face: 0, mk: [] },
              { s: '남는 칸', mv: INC(2, 1), face: 0, mk: [] },
              { s: '폭발', cast: '다쟈 폴리오미노', by: HG, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '바로 앞 기믹이 Σ라 습관처럼 바꿔 읽기 쉬움 → 줄이 있는지 먼저 확인.' },
            kp: ['줄 없음 = 그대로 읽기', '원 버리고 건너기'] },

          { h: '에테르 폴리오미노 4 + 기생체의 춤 = 남는 네 칸 가운데 팔이 안 가리키는 쪽', en: 'Aetheric Polyominoid 4 · Choros Ixou', cast: '기생체의 춤',
            d: [...D0(), ...MKV([[3, 0], [1, 3]], [], 1, 4), ...CELLS(HIT([[3, 0], [1, 3]], []), 2, 'warn', 3), ...CH(1, 2, 'warn'), ...CH(1, 3), ...CELLS(HIT([[3, 0], [1, 3]], []), 4), ...CH(0, 5)],
            cap: '첫 번째와 같은 십자 둘 → 안쪽 두 칸 · 바깥 두 칸이 남음(그림 = 안쪽 동쪽 두 칸 · 예시) · 첫 춤 → 칸 폭발 → 둘째 춤이 약 3초 안에 이어짐 → 안쪽 두 칸 경계에 서면 앞뒤 · 좌우 어느 쪽이든 가까움',
            start: 0,
            steps: [
              '[에테르 폴리오미노] 십자 둘(예시): 안쪽 동쪽 두 칸이 남음 → 두 칸 가까이에 모임.',
              '[기생체의 춤] 팔이 앞뒤를 가리킴(예시): 보스 동쪽 바로 옆, 두 칸에 걸쳐 섬.',
              '[기생체의 춤] 앞뒤 90°씩 폭발: 동쪽은 무사.',
              '[다쟈 폴리오미노] 곧바로 칸 폭발: 그대로 서 있음.',
              '[기생체의 춤] 이어서 좌우: 대각선을 넘어 보스 앞 북쪽으로.'
            ],
            seq: [
              { s: '십자 둘', cast: '에테르 폴리오미노', by: HG, mv: { T1: [22, -14], T2: [14, -26], D1: [22, 14], D2: [14, 28], H1: [36, 26], H2: [38, -24], D3: [30, 42], D4: [28, -40] }, face: 0, mk: [] },
              { s: '동쪽으로', cast: '기생체의 춤', by: HG, mv: E8, face: 0, mk: [] },
              { s: '앞뒤', cast: '기생체의 춤', by: HG, face: 0, mk: [] },
              { s: '칸 폭발', cast: '다쟈 폴리오미노', by: HG, face: 0, mk: [] },
              { s: '좌우', cast: '기생체의 춤', by: HG, mv: N8, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 4: '칸 폭발을 본 뒤 움직임 → 먼저 넘어가면 북쪽 칸 폭발에 걸림.' },
            kp: ['춤 → 폭발 → 춤', '폭발 보고 넘어가기'] },

          { h: '마지막 협동 공격 → 헤미테오스 다쟈 → 다시 다쟈 = 격노(약 10분 40초)', en: "Synergy · Hemitheos's Dark IV (enrage)", cast: '헤미테오스 다쟈',
            d: [...D0(), ON('T1', TB2.T1, 5 * M, 1, 'bad', 1, { c: TBC, ok: ['T1'] }), ON('T2', TB2.T2, 5 * M, 1, 'bad', 1, { c: TBC, ok: ['T2'] })],
            cap: '마지막 탱커 공격(둘 가운데 하나) → 전체 피해 → 바로 이어서 긴 시전의 다쟈 = 전멸(전투 시작 약 10분 40초) · 그 전에 처치',
            start: 0,
            steps: [
              '[협동 공격] 표식 둘(예시): T1 북서 · T2 북동으로 갈라짐 · 표식 하나면 둘이 겹쳐 맞음.',
              '[헤미테오스 다쟈] 큰 전체 피해: 다시 모여 경감 · 광역 치유 · 남은 공격 기술을 모두 씀.',
              '[헤미테오스 다쟈] 긴 시전이 끝나면 전멸: 그 전에 처치.'
            ],
            seq: [
              { s: '탱커 둘', cast: '협동 공격', by: HG, mv: TB2, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '전체', cast: '헤미테오스 다쟈', by: HG, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '격노', cast: '헤미테오스 다쟈', by: HG, face: 'T1', tint: { c: '#5a2a80', a: 0.24 }, mk: [] }
            ],
            roles: [['북서', ''], ['북동 · 교대', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['다쟈 두 번째 = 격노', '그 전에 처치'] }
        ] }
    ])),
    // 시각 = 공개 타임라인(초) · 협동 공격은 때마다 둘 중 하나(갈퀴 협동 공격 = 겹쳐 맞음) · 카드 번호 null = 그 페이즈 카드에 없는 기술(표에만 나옴)
    EV: [
      ['pd6s0', 14, '헤미테오스 다쟈', 'big', null, 0, 2],
      ['pd6s0', 28, '협동 공격', 'tb', 'T1·T2', 0, 4],
      ['pd6s0', 57, '다크 홀리', 'stack', null, 1, 4],
      ['pd6s0', 112, '변환 폭격', 'stack', null, 3, 5],
      ['pd6s1', 129, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6s1', 141, '헤미테오스 다쟈', 'big', null, null, 0],
      ['pd6s1', 224, '변환 폭격', 'stack', null, 2, 4],
      ['pd6s1', 239, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6s1', 252, '헤미테오스 다쟈', 'big', null, null, 0],
      ['pd6s1', 282, '다크 홀리', 'stack', null, 3, 3],
      ['pd6s2', 358, '기생체의 날갯짓', 'aoe', null, 1, 6],
      ['pd6s3', 372, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6s3', 384, '헤미테오스 다쟈', 'big', null, null, 0],
      ['pd6s3', 438, '변환 폭격', 'stack', null, 1, 4],
      ['pd6s3', 485, '협동 공격', 'tb', 'T1·T2', null, 0],
      ['pd6s3', 497, '헤미테오스 다쟈', 'big', null, null, 0],
      ['pd6s3', 546, '기생체의 날갯짓', 'aoe', null, 3, 5],
      ['pd6s4', 609, '협동 공격', 'tb', 'T1·T2', 2, 1],
      ['pd6s4', 622, '헤미테오스 다쟈', 'big', null, 2, 2]
    ],
    SRC: SRCS(true),
    audit: '이름 ↔ 번호: 헤미테오스 다쟈 7860 · 7893(격노) · 에테르 변환 784D · 기생 7861 · 연체세포류 7864 · 7865(90°) · 에테르 폴리오미노 7866 · 다쟈 폴리오미노 7867(한 변 10m 칸) · 에테르 폴리오미노Σ 7868 · 외측 살육 7869~786B(30° 여섯) · 변환 폭격 786C · 다크 홀리 786D~786F · 787F · 7891 · 7892 · 7A0F · 7A10(6m) · 어둠 분출 7870~7872(15m) · 어둠의 둘레 7873~7875(6~15m) · 악액질 7876 · 마활세포 7877(8m) · 갑각연체 쌍격 7878 · 7879 · 연체 공격 787A(5m · 뱀 쪽) · 갑각 공격 787B(5m · 날개 쪽) · 기생체의 날갯짓 787C~787E(180°) · 어둠의 구체 7880 · 788F · 7890(10m) · 기생체의 춤 7881~7886 · 79EB · 79EC(90°) · 협동 공격 7887~7889(5m) · 갈퀴 협동 공격 788A(60°) · 어둠의 반구 788B · 788C(5m) · 어둠의 잿더미 788D · 788E(6m) · 입김 79EE · 갈퀴 79EF(30°). 상태: 연체 기생 3314 · 갑각 기생 3315 · 세포 침식 3317 · 연체 공격 저항 감소 3319 · 갑각 공격 저항 감소 3320 · 마활세포 3321 · 어둠속성 저항 감소[강] 3323. 「십자 표식 · 엑스 표식」은 게임 데이터에 이름이 없는 바닥 무늬를 설명하려고 붙인 말. 표식 배치 · 줄 · 춤 방향 · 번호 · 색 · 초는 때마다 달라 그림은 예시(폴리오미노 배치는 한섭 파티 공략표 그림을 따름). 자료가 갈리는 것: 갈퀴 협동 공격의 폭은 게임 데이터 60° · 한섭 공략표 45° → 게임 데이터를 따름. 확인 못 함: 협동 공격 지속 피해의 정확한 세기 · 한국 영상 자막은 자동 접근이 막혀 못 읽음.'
  });
})();
