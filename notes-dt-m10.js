/* notes-dt-m10.js — 아르카디아 선수권: 헤비급 2 + 헤비급(영웅) 2 (익스트림즈 = 레드 핫 · 딥 블루)
 * 열쇠 arh2 · arhs2 · 페이즈 ar10n0~ar10n4 · ar10s0~ar10s6 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1070 · 1071 · BNpcName 14369 딥 블루 · 14370 레드 핫 · 14371 익스트림즈 에테르 · 14373 수중 감옥 · 14470 익스트림즈
 *       · Action B57A~B5AB · B88F~B896 · B5B6~B5FD · B891~B89A · B91D~B921 한글 이름 · 범위 · Status 4825~4829 · 4972~4975)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r10n · r10s) · 공개 모듈(BossmodReborn M10N · M10S 크기 · 자리) · 한국 공략 시트(시각 · 자리 그림 · 처리 순서)
 * 지형: 한 변 40m 네모 무대(바깥 = 전투불능) → 1m = 5 · 영웅의 수중 감옥 동안 = 반지름 20m 원 안쪽만
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 · 불바다 = 터진 다음 장면까지 남고 투지에서 사라짐 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const RH = '레드 핫', RHC = '#d8582a', DB = '딥 블루', DBC = '#2f6fe0', BB = RH, ST = '익스트림즈 에테르', STC = '#3a8f96', BU = '수중 감옥', BUC = '#2a9ad8', FB = '불꽃 보드', WB = '물결 보드', BW = '큰 파도', SW = '작은 파도';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], ODD = ['T1', 'H1', 'D1', 'D3'], EVE = ['T2', 'H2', 'D2', 'D4'];
  const MK = o => ({ mk: Object.keys(o), mkc: o }); // 사람마다 다른 색 징
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a', YEL = '#ffd040';
  const M = 5; // 1m
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CN = (xy, dir, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len: 300, k, clip: 1, sq, gq: gq || sq }, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, Array.isArray(xy) && Math.max(Math.abs(xy[0]), Math.abs(xy[1])) + rad > 100 ? { clip: 1 } : {}, o); // xy = 그 장면의 도착 자리 · 무대 밖은 자름
  const AW = (a, b, sq, gq, c = ORA) => ({ z: 'arrow', a, b, w: 6, k: 'buf', c, sq, gq: gq || sq });
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const TGT = r => Object.fromEntries(R8.map(x => [x, r])), TG2 = (rh, db) => S(Object.fromEntries(rh.map(x => [x, RH])), Object.fromEntries(db.map(x => [x, DB])));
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
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { HOLD(c); const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return PH; };
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };

  // 사람이 두 보스 · 감옥 몸을 뚫고 걷지 않게 돌아가는 길을 넣음 (LINK 뒤에 부름)
  const SEG = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y, q = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / L)) : 0; return Math.hypot(p[0] - a[0] - x * q, p[1] - a[1] - y * q); };
  const BYP = (a, b, ob) => {
    const clear = (p, q, o) => SEG(o.p, p, q) >= Math.min(o.r, Math.hypot(p[0] - o.p[0], p[1] - o.p[1]) - 0.5, Math.hypot(q[0] - o.p[0], q[1] - o.p[1]) - 0.5);
    const arc = (p, q, o) => { const A = v => Math.atan2(v[0] - o.p[0], -(v[1] - o.p[1])), a0 = A(p); let da = A(q) - a0; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const mk = d => { const n = Math.max(2, Math.ceil(Math.abs(d) / 0.7)); return Array.from({ length: n - 1 }, (_, i) => { const g = a0 + d * (i + 1) / n; return [o.p[0] + Math.sin(g) * (o.r * 1.1 + 1), o.p[1] - Math.cos(g) * (o.r * 1.1 + 1)]; }); };
      const one = mk(da); return one.every(v => Math.abs(v[0]) < 97 && Math.abs(v[1]) < 97) ? one : mk(da > 0 ? da - Math.PI * 2 : da + Math.PI * 2); };
    let w = [a, b];
    for (let it = 0; it < 6; it++) { let hit = 0; for (let j = 0; j + 1 < w.length && !hit; j++) { const o = ob.find(x => !clear(w[j], w[j + 1], x)); if (o) { w.splice(j + 1, 0, ...arc(w[j], w[j + 1], o)); hit = 1; } } if (!hit) break; }
    for (let j = 1; j < w.length - 1;) { if (ob.every(o => clear(w[j - 1], w[j + 1], o))) w.splice(j, 1); else j++; }
    return w.length > 2 ? w.slice(1).map(v => v.map(r1)) : b; };
  // 보드에서 내린 장면(form 을 안 적은 장면)에서는 원래 모습으로 돌아옴
  const LAND = c => [RH, DB].forEach(b => { const u = c.d.find(o => o && o.b === b); let f = (u && u.md) || ''; c.seq.forEach(s => { const v = s.form && s.form[b]; if (v !== undefined) f = v; else if (f) { s.form = S(s.form, { [b]: '' }); f = ''; } }); });
  const WALK = PH => { PH.forEach(ph => ph.cards.forEach(c => { const U = {}, pos = S(c.start); LAND(c);
    c.d.forEach(o => { if (o && typeof o.b === 'string' && !U[o.b] && Array.isArray(o.xy) && o.r >= 9) U[o.b] = { xy: o.xy, r: o.r, sq: o.sq || 0, gq: o.gq || 99 }; });
    if (c.walkIn === undefined) c.walkIn = 'avoid';
    c.seq.forEach((s, i) => { const n = i + 1, ob = [];
      Object.entries(U).forEach(([k, u]) => { const v = s.bm && s.bm[k], q = v && LAST(v.to || v), leap = v && v.leap, w = u.xy; if (Array.isArray(q)) u.xy = q; if (u.sq <= n && n <= u.gq) { ob.push({ p: u.xy, r: u.r + 4 }); if (!leap && u.xy !== w && !s.mvAfter) ob.push({ p: w, r: u.r + 1 }); } });
      if (s.mv) { const m2 = {}; Object.entries(s.mv).forEach(([r, v]) => { const a = pos[r]; m2[r] = !a || !Array.isArray(v) || Array.isArray(v[0]) ? v : BYP(a, v, ob); pos[r] = LAST(v.to || v); }); s.mv = m2; }
      [].concat(s.kb || []).forEach(k => R8.filter(r => (!k.who || k.who.includes(r)) && !(k.resist || []).includes(r)).forEach(r => { const p = pos[r]; if (!p) return; if (k.dir != null) { pos[r] = P(k.dir, k.d, p); return; } const f = k.from || [0, 0], l = Math.hypot(p[0] - f[0], p[1] - f[1]) || 1; pos[r] = [p[0] + (p[0] - f[0]) / l * k.d, p[1] + (p[1] - f[1]) / l * k.d]; }));
    }); })); return PH; };


  /* ---- 바닥 · 보스 · 징 ---- */
  const FIRE = '#ff5a20', WAT = '#3a9ae8';
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 4 };
  // 징: 한국 공략 시트 그림 자리
  const MKS = [['A', 0, -72], ['C', 0, 72], ['D', -69, 0], ['B', 69, 0], ['1', -29, -22], ['2', 29, -22], ['3', 29, 22], ['4', -29, 22]].map(([m, x, y]) => ({ m, xy: [x, y] }));
  const UR = (xy = C0, o = {}) => Object.assign({ b: RH, xy, r: 11, c: RHC }, o), UB = (xy = C0, o = {}) => Object.assign({ b: DB, xy, r: 11, c: DBC }, o);
  const D0 = (...u) => [SQ, ...u, ...MKS];
  // 불바다: 터진 뒤 바닥에 남음 · FP 원 · FC 부채꼴 · FB2 띠 · (sq 0 = 카드 시작부터)
  const EN = sq => sq ? {} : { env: 1 }, KEEP = 99;
  const FP = (L, r, sq, gq = KEEP) => L.map(p => Object.assign({ z: 'c', xy: p, r, k: 'bad', c: FIRE, clip: 1, gq }, sq ? { sq } : { env: 1 }));
  const FC = (xy, dir, w, sq, gq = KEEP, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len: 300, k: 'bad', c: FIRE, clip: 1, gq }, sq ? { sq } : { env: 1 }, o);
  const FL = (a, b, w, sq, gq = KEEP, o = {}) => Object.assign({ z: 'band', a, b, w, k: 'bad', c: FIRE, clip: 1, gq }, sq ? { sq } : { env: 1 }, o);
  // 파도: 무대 한 변 밖의 물 벽 · dir = 파도가 서 있는 쪽(0 북 · 90 동 · 180 남 · 270 서)
  const WV = (dir, sq, gq, o = {}) => Object.assign({ b: BW, xy: P(dir, 118), r: 8, c: WAT, face: dir + 180, look: dir + 180, sq, gq, nl: 1, out: 'fade', pop: 1 }, o);
  const SV = (dir, sq, gq, o = {}) => Object.assign({ b: SW, xy: P(dir, 112), r: 8, c: WAT, face: dir + 180, look: dir + 180, sq, gq, nl: 1, out: 'fade', pop: 1 }, o);
  const LANE = (x, sq, k, gq) => BQ([x, -100], [x, 100], 75, sq, k, gq), LANEH = (y, sq, k, gq) => BQ([-100, y], [100, y], 75, sq, k, gq);
  // 증기 구슬: 불바다 위에 생김 → 반지름 9m 폭발
  const ORB = (L, sq, gq, n0 = 0) => L.map((p, i) => ({ b: NM(ST, i + n0), xy: p, r: 8, c: STC, sq, gq: gq + 1, nl: i ? 1 : 0, out: 'fade', pop: 1, small: 1 }));
  const STEAM = (L, sq, k = 'bad', gq) => L.map(p => ZC(p, 45, sq, k, gq, { clip: 1, c: '#ff7a4a' }));
  // 부채꼴: 사람마다 · 방향은 시전자에서 그 사람 쪽
  const ang = (p, c) => r1((Math.atan2(p[0] - c[0], c[1] - p[1]) * 180 / Math.PI + 360) % 360);
  const AIM = (c, m, w, sq, k = 'bad', gq, o = {}) => Object.entries(m).map(([r, p]) => CN(c, ang(p, c), w, sq, k, gq, Object.assign({ ok: [r] }, o)));
  const BRD = (n, md, xy, sq, gq, i = 0) => ({ b: NM(n, i), md, xy, r: 8, c: n === FB ? RHC : DBC, sq, gq, out: 'fade', pop: 1, nl: i ? 1 : 0, small: 1 });
  const DL = L => L.map(z => Object.assign(z, { dl: 0.5 })); // 사람이 옮겨 간 뒤에 터짐
  const EIGHT = (odd, w, sq, k = 'bad', gq, c = C0) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => CN(c, 45 * i + (odd ? 22.5 : 0), w, sq, k, gq));

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Heavyweight M2 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Heavyweight_M2_(Savage)', '기술 순서 · 대처']
      : ['영문 위키(consolegameswiki) · AAC Heavyweight M2', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Heavyweight_M2', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r10s' : 'r10n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r10s' : 'r10n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M10STheXtremes' : 'M10NDaringDevils'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 보드 자리 · 넉백 거리'],
    ['한국 공략 시트 · 헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 8178 글)', 'https://www.inven.co.kr/board/ff14/4338/8178', savage ? '한국 파티 자리 그림 · 처리 순서 · 시각' : '징 · 보드 이동 순서 그림(영웅과 같은 무대)']
  ];

  /* =========================== 일반 =========================== */
  const HOME = { T1: [-10, -30], T2: [10, -30], D1: [-22, 14], D2: [22, 14], H1: [-28, 40], H2: [28, 40], D3: [-10, 48], D4: [10, 48] };
  const SP8 = { T1: [-28, -62], T2: [28, -62], D3: [-84, -32], D4: [84, -32], H1: [-80, 40], H2: [80, 40], D1: [-30, 56], D2: [30, 56] }, SPL = Object.values(SP8);
  const IN8 = { T1: [-10, -26], T2: [10, -26], D1: [-20, 2], D2: [20, 2], H1: [-32, 12], H2: [32, 12], D3: [-10, 22], D4: [10, 22] };
  // 되돌기: 표식 둘 = 서쪽 · 동쪽
  const CBK = { T1: [-10, -26], T2: [10, -26], D1: [-12, 21], D2: [12, 21], H1: [0, 34], D4: [0, -42], D3: [-46, 0], H2: [46, 0] };
  const CBK2 = { T1: [-10, -26], T2: [10, -26], D1: [-12, 21], D2: [12, 21], H1: [-46, 0], D4: [46, 0], H2: [0, 34], D3: [0, -42] };
  const WED = { T1: [-52, -42], T2: [52, -42], D3: [-27, -90], D4: [27, -90], H1: [-52, 42], H2: [52, 42], D1: [-27, 90], D2: [27, 90] };
  const INW = { T1: [-10, -26], T2: [10, -26], D3: [-20, -40], D4: [20, -40], D1: [-10, 24], D2: [10, 24], H1: [-20, 38], H2: [20, 38] };
  const WVP = { T1: [-52, -84], D1: [-68, -84], D3: [-54, -68], H1: [-72, -66] }, WVN = S(WVP, { T2: [52, -84], D2: [68, -84], D4: [54, -68], H2: [72, -66] });
  const VCN = { T1: [-44, -90], D1: [-60, -91], D3: [-76, -90], H1: [-90, -80], T2: [44, -90], D2: [60, -91], D4: [76, -90], H2: [90, -80] };
  const VCW = { T1: [-90, -44], D1: [-91, -60], D3: [-90, -76], H1: [-80, -90], T2: [-90, 44], D2: [-91, 60], D4: [-90, 76], H2: [-80, 90] };
  const VCE = MAP(VCW, v => [-v[0], v[1]]);
  const LINE8 = GO(['D3', 'H1', 'D1', 'T1', 'T2', 'D2', 'H2', 'D4'], [-52, -37, -22, -7, 7, 22, 37, 52].map(x => [x, -95]));
  // 공중회전 탑 넷(네 대각선 · 거리는 예시)
  const TW4 = [[-52, -52], [52, -52], [52, 52], [-52, 52]], TWR = ['D3', 'D4', 'H2', 'H1'];
  const KBP = { T1: [-20, -72], T2: [20, -72], D1: [-20, -57], D2: [20, -57], H1: [-20, -42], H2: [20, -42], D3: [-20, -27], D4: [20, -27] };
  const RING = { T1: P(337.5, 19), T2: P(22.5, 19), D1: P(247.5, 19), D2: P(112.5, 19), H1: P(202.5, 19), H2: P(157.5, 19), D3: P(292.5, 19), D4: P(67.5, 19) };
  const STK = GO(['H1', 'T1', 'T2', 'D1', 'D2', 'H2', 'D3', 'D4'], [[0, 66], [-13, 58], [13, 58], [-16, 72], [16, 72], [0, 54], [-8, 82], [8, 82]]);
  const MA1 = { T1: P(337.5, 25), D1: P(337.5, 37), T2: P(22.5, 28), D2: P(22.5, 40), H1: P(292.5, 25), D3: P(292.5, 37), H2: P(67.5, 25), D4: P(67.5, 37) };
  const MA2 = { T1: P(0, 18), D1: P(351, 34), D2: P(9, 34), T2: P(0, 47), H1: P(270, 25), D3: P(270, 37), H2: P(90, 25), D4: P(90, 37) };

  // 선점 줄 자리 · 광란의 공중 기술: w 물 표식 · f 불 표식 · s 표식 없는 사람
  const NSN = { T1: [-30, -24], D1: [-46, -8], H1: [-44, 18], D3: [-26, 30], T2: [30, -24], D2: [46, -8], H2: [44, 18], D4: [26, 30] };
  const A1 = { w: { T1: P(290, 62, [0, -65]), D3: P(70, 62, [0, -65]) }, f: { T2: P(110, 62, [0, 65]), D4: P(205, 30, [0, 65]) }, s: { D1: [-12, -14], H1: [12, -14], D2: [12, 14], H2: [-12, 14] } };
  const A2 = { w: { D1: P(315, 27, [65, -65]), H1: P(100, 25, [65, -65]) }, f: { D2: P(290, 27, [-65, 65]), H2: P(200, 26, [-65, 65]) }, s: { T1: [-14, -18], D3: [2, -26], T2: [14, 10], D4: [-4, 6] } };
  const A3 = { w: { T1: P(50, 32, [65, 0]), D3: P(130, 32, [65, 0]) }, f: { T2: P(310, 32, [-65, 0]), D4: P(255, 30, [-65, 0]) }, s: { D1: [12, -20], H1: [16, 6], D2: [-12, -16], H2: [-8, 8] } };
  const A4 = { w: { D1: P(60, 60), H1: P(104, 60) }, f: { D2: P(340, 25, [-65, -65]), H2: P(285, 27, [-65, -65]) }, s: { T1: [-4, -34], D3: [10, -44], T2: [-20, -26], D4: [-14, 16] } };
  // 반복: 물결 뛰어돌기 북 · 남 틈 / 네 대각선에 둘씩
  const ME1 = { T1: P(337.5, 24), D1: P(337.5, 36), T2: P(22.5, 24), D4: P(22.5, 36), H1: P(202.5, 24), D3: P(202.5, 36), H2: P(157.5, 24), D2: P(157.5, 36) };
  const ME2 = { T1: P(0, 18), D1: P(351, 34), D4: P(9, 34), T2: P(0, 47), H2: P(180, 18), H1: P(189, 34), D2: P(171, 34), D3: P(180, 47) };
  const DG8 = { T1: P(315, 46), D1: P(315, 112), T2: P(45, 46), D4: P(45, 112), H2: P(135, 112), D2: P(135, 46), H1: P(225, 112), D3: P(225, 46) };
  const DG4 = { T1: P(315, 40), D1: P(315, 54), T2: P(45, 46), H2: P(135, 54), D2: P(135, 40), D3: P(225, 46) };

  H.add({
    key: 'arh2', raid: '아르카디아 선수권: 헤비급 2', en: ['aac heavyweight m2', 'm10n', 'r10n'], names: ['아르카디아 선수권: 헤비급 2', '헤비급 2층'], lv: 100,
    BC: { [RH]: RHC, [DB]: DBC, [ST]: STC, [FB]: RHC, [WB]: DBC },
    ov: { title: '한눈에 보는 헤비급 2', one: '레드 핫 · 딥 블루. 불바다와 파도의 레이드',
      lines: ['**레드 핫** = 맞은 자리가 불바다', '**파도** = 물의 벽 쪽 끝에서 넉백', '**보드 꺾기** = 보스가 가는 벽 모서리', '**공중 기술** = 내 색 보스만 따라감'],
      wipe: '무대 밖으로 밀려남 · 빈 탑 · 불바다가 겹침',
      text: '한 변 40m 네모 무대 · 바깥에 닿으면 전투불능. 레드 핫(불바다) → 딥 블루(파도 · 넉백) → 둘이 함께 익스트림 스펙터클 → 탑과 파도 → 색 디버프를 받고 광란의 공중 기술 → 섞여서 반복. 불바다는 끓어오르는 투지가 나올 때 꺼짐.',
      flow: [['불', '뛰어돌기 · 되돌기', '불바다 두는 자리', RHC], ['물', '파도 · 보드 꺾기', '넉백 10m', DBC], ['함께', '스펙터클 · 공중회전', '북쪽 끝 · 탑 넷', PUR], ['공중', '광란의 공중 기술', '내 색 따라가기', ORA], ['반복', '섞인 기술', '증기 구슬', STC]] },
    PH: WALK(LINK(FIX([
      { id: 'ar10n0', name: '레드 핫', color: RHC,
        wake: '한 변 40m 네모 무대 · 바깥에 닿으면 전투불능 · 레드 핫의 공격은 맞은 자리에 불바다를 남김 → 끓어오르는 투지에서 꺼짐.',
        cards: [
          { h: '준비 · 추천 징 · 핫 임팩트 = 두 탱커 나눠 맞기', en: 'Waymarks · Hot Impact', cast: '핫 임팩트',
            d: [...D0(UR()), ON('T1', [-7, -34], 30, 2, 'buf', 2, { c: TBC }), ON('T1', [-7, -34], 30, 3, 'buf', 3, { c: TBC })],
            cap: '추천 징(예시): A · B · C · D = 네 방향, 1 ~ 4 = 안쪽 네 대각선 · 핫 임팩트 = 적개심 1위에게 반지름 6m → 두 탱커가 겹쳐 나눠 맞음',
            start: HOME,
            steps: [
              '[추천 징] A 북 · B 동 · C 남 · D 서, 안쪽 대각선에 1 ~ 4(예시): 바깥 테두리에 닿으면 전투불능.',
              '[핫 임팩트] T1에게 큰 원: T2가 원 안으로 들어가고 나머지는 보스 뒤쪽.',
              '[핫 임팩트] 두 탱커가 나눠 맞음: 방어 기술을 켜고 바로 회복.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(RH), face: 0 },
              { s: '겹치기', cast: '핫 임팩트', by: RH, mv: { T1: [-7, -34], T2: [7, -34] }, face: 0, mk: ['T1'], mkc: TBC },
              { s: '폭발', cast: '핫 임팩트', by: RH, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1'], mkc: TBC }
            ],
            roles: [['북쪽', '방어 기술'], ['T1과 겹치기', '방어 기술'], ['탱커 회복', ''], ['탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['두 탱커 겹치기'] },

          { h: '불꽃 뛰어돌기 = 산개 → 불바다', en: 'Alley-oop Inferno', cast: '불꽃 뛰어돌기',
            d: [...D0(UR()), ...R8.map(r => ON(r, SP8[r], 25, 1, 'warn', 1, { ok: [r], c: ORA })), ...R8.map(r => ON(r, SP8[r], 25, 2, 'bad', 2, { ok: [r], c: ORA })), ...FP(SPL, 25, 3)],
            cap: '모두에게 반지름 5m → 서로 겹치지 않게 산개 · 맞은 자리에 같은 크기의 불바다가 남음(밟고 있으면 지속 피해) → 무대 가장자리에 두고 가운데를 비워 둠',
            start: 0,
            steps: [
              '[불꽃 뛰어돌기] 모두에게 원: 가장자리로 넓게 퍼져 서로 닿지 않음.',
              '[불꽃 뛰어돌기] 여덟 원이 동시에 폭발: 서로 떨어져 한 번씩만 맞음.',
              '[불바다] 맞은 자리에 불이 남음: 바로 빠져나와 보스 곁으로 모임.'
            ],
            seq: [
              { s: '산개', cast: '불꽃 뛰어돌기', by: RH, mv: SP8, face: 'T1', mk: R8, mkc: ORA },
              { s: '폭발', cast: '불꽃 뛰어돌기', by: RH, face: 'T1', hits: { n: 1, on: R8 }, mk: R8, mkc: ORA },
              { s: '빠져나오기', mv: IN8, face: 0, mk: [] }
            ],
            roles: [['북쪽', '안으로'], ['북쪽', '안으로'], ['남서쪽', '안으로'], ['남동쪽', '안으로'], ['남쪽', '안으로'], ['남쪽', '안으로'], ['북서쪽', '안으로'], ['북동쪽', '안으로']],
            kp: ['가운데 비우기'] },

          { h: '불꽃 되돌기 = 표식 둘에게 부채꼴 → 끓어오르는 투지', en: 'Cutback Blaze → Divers\' Dare', cast: '불꽃 되돌기',
            d: [...D0(UR()), ...FP(SPL, 25, 0, 4), ...AIM(C0, { D3: CBK.D3, H2: CBK.H2 }, 60, 1, 'warn', 1, { c: ORA }), ...AIM(C0, { D3: CBK.D3, H2: CBK.H2 }, 60, 2, 'bad', 2), FC(C0, 270, 60, 3, 4), FC(C0, 90, 60, 3, 4)],
            cap: '두 사람에게 보스에서 나가는 60도 부채꼴 → 서로 반대쪽으로 벌려 다른 사람을 피하게 함 · 부채꼴 자리도 불바다가 됨 · 끓어오르는 투지 = 전체 마법 피해 + 모든 불바다가 꺼짐',
            start: 0,
            steps: [
              '[불꽃 되돌기] 두 명에게 부채꼴 표식(예시 D3 · H2): 서쪽과 동쪽으로 갈라지고 나머지는 북 · 남에 섬.',
              '[불꽃 되돌기] 두 부채꼴이 끝까지 터짐: 북쪽과 남쪽은 닿지 않음.',
              '[불바다] 부채꼴 자리가 불타는 바닥으로: 표식 둘은 바로 북 · 남으로 빠져나옴.',
              '[끓어오르는 투지] 전체 피해와 함께 불바다가 모두 꺼짐: 광역 치유.'
            ],
            seq: [
              { s: '갈라지기', cast: '불꽃 되돌기', by: RH, mv: CBK, face: 0, mk: ['D3', 'H2'], mkc: ORA },
              { s: '부채꼴', cast: '불꽃 되돌기', by: RH, face: 'H2', mk: ['D3', 'H2'], mkc: ORA },
              { s: '빠져나오기', mv: { D3: [-21, -31], H2: [21, 29], H1: [0, 38] }, face: 0, mk: [] },
              { s: '전체', cast: '끓어오르는 투지', by: RH, face: 0, tint: FLASH }
            ],
            roles: [['북쪽', ''], ['북쪽', ''], ['남쪽', '광역 치유'], ['동쪽 → 남쪽', '표식(예시)'], ['남쪽', ''], ['남쪽', ''], ['서쪽 → 북쪽', '표식(예시)'], ['북쪽', '']],
            kp: ['표식 둘은 반대쪽'] },

          { h: '되돌기 → 뛰어돌기: 부채꼴 사이에서 산개', en: 'Cutback Blaze → Alley-oop Inferno', cast: '불꽃 되돌기',
            d: [...D0(UR()), ...AIM(C0, { H1: CBK2.H1, D4: CBK2.D4 }, 60, 1, 'warn', 1, { c: ORA }), ...AIM(C0, { H1: CBK2.H1, D4: CBK2.D4 }, 60, 2, 'bad', 2), FC(C0, 270, 60, 3, 6), FC(C0, 90, 60, 3, 6), ...R8.map(r => ON(r, WED[r], 25, 3, 'warn', 3, { ok: [r], c: ORA })), ...R8.map(r => ON(r, WED[r], 25, 4, 'bad', 4, { ok: [r], c: ORA })), ...FP(Object.values(WED), 25, 5, 6)],
            cap: '이번에는 불바다가 꺼지기 전에 산개가 이어짐 → 부채꼴 두 개를 서 · 동으로 빼면 북쪽과 남쪽이 넓게 남음 → 북쪽 네 명 · 남쪽 네 명으로 산개',
            start: 0,
            steps: [
              '[불꽃 되돌기] 다시 두 명에게 표식(예시 H1 · D4): 서쪽 · 동쪽으로 갈라짐.',
              '[불꽃 되돌기] 부채꼴 둘이 터짐: 이번 불바다는 꺼지지 않고 다음 기술까지 남음.',
              '[불꽃 뛰어돌기] 모두에게 원: 탱커와 원딜은 북쪽 · 힐러와 근딜은 남쪽에서 산개.',
              '[불꽃 뛰어돌기] 여덟 원이 폭발: 옆의 불바다를 밟지 않은 채.',
              '[빠져나오기] 보스 앞뒤로 모임: 불을 밟지 않는 북쪽과 남쪽.',
              '[끓어오르는 투지] 전체 피해와 함께 불바다가 모두 꺼짐: 광역 치유.'
            ],
            seq: [
              { s: '갈라지기', cast: '불꽃 되돌기', by: RH, mv: CBK2, face: 0, mk: ['H1', 'D4'], mkc: ORA },
              { s: '부채꼴', cast: '불꽃 되돌기', by: RH, face: 'D4', mk: ['H1', 'D4'], mkc: ORA },
              { s: '북 넷 · 남 넷', cast: '불꽃 뛰어돌기', by: RH, mv: WED, face: 'T1', mk: R8, mkc: ORA },
              { s: '폭발', cast: '불꽃 뛰어돌기', by: RH, face: 'T1', hits: { n: 1, on: R8 }, mk: R8, mkc: ORA },
              { s: '모이기', mv: INW, face: 0, mk: [] },
              { s: '전체', cast: '끓어오르는 투지', by: RH, face: 0, tint: FLASH }
            ],
            roles: [['북쪽', ''], ['북쪽', ''], ['서쪽 → 남쪽', '표식(예시)'], ['남쪽', '광역 치유'], ['남쪽', ''], ['남쪽', ''], ['북쪽', ''], ['동쪽 → 북쪽', '표식(예시)']],
            kp: ['북 넷 · 남 넷'] }
        ] },

      { id: 'ar10n1', name: '딥 블루', color: DBC,
        wake: '레드 핫이 물러나고 딥 블루가 나옴 · 10m 넉백 → 넉백 방지 기술을 쓰거나 파도 바로 앞에서 밀림.',
        cards: [
          { h: '끝내주는 파도 + 파도오름 = 넉백 10m + 직선 돌진', en: 'Sick Swell + Sickest Take-off', cast: '끝내주는 파도',
            d: [...D0(UB()), WV(0, 1, 4), LANE(0, 2, 'warn'), LANE(0, 3, 'bad'), AW([-62, -60], [-62, -16], 2, 2, WAT), AW([62, -60], [62, -16], 2, 2, WAT)],
            cap: '무대 한쪽에 물줄기 → 큰 파도가 서고 딥 블루가 파도 위로 올라탐 → 파도 반대쪽으로 10m 밀리는 전체 피해 + 보스가 폭 15m 로 끝까지 돌진 · 처음에는 가운데 줄, 나중에는 왼쪽 · 오른쪽 줄로도 옴',
            start: 0,
            steps: [
              '[끝내주는 파도] 무대 한쪽에 물의 벽이 섬(예시 북쪽): 그 벽을 확인.',
              '[끝내주는 파도오름] 보스가 파도 위에 올라탐(예시 가운데): 보스 앞줄을 비우고 파도 바로 앞에 섬.',
              '[끝내주는 파도] 파도 반대쪽으로 10m 밀리면서 가운데 줄은 보스가 휩쓺: 벽 앞에서 밀렸으면 무대 안에 멈춤.',
              '[다음 준비] 보스가 다시 가운데로: 보스 곁으로 모임.'
            ],
            seq: [
              { s: '물의 벽', cast: '끝내주는 파도', by: DB, mv: HOME, tg: TGT(DB), face: 0, mk: [] },
              { s: '줄 비우기', cast: '끝내주는 파도오름', by: DB, mv: WVN, bm: { [DB]: { to: [0, -106], leap: 1 } }, form: { [DB]: '탐' }, uface: { [DB]: 180 } },
              { s: '넉백 + 돌진', cast: '끝내주는 파도', by: DB, bm: { [DB]: [[0, -40], [0, 88]] }, form: { [DB]: '탐' }, uface: { [DB]: 180 }, kb: { dir: 180, d: 50, arrow: true, t: 0.1 }, tint: { c: '#6ac0ff', a: 0.14 } },
              { s: '모이기', mv: HOME, bm: { [DB]: { to: C0, leap: 1 } }, uface: { [DB]: null }, face: 0 }
            ],
            roles: [['서쪽 파도 앞', ''], ['동쪽 파도 앞', ''], ['서쪽 파도 앞', '광역 치유'], ['동쪽 파도 앞', '광역 치유'], ['서쪽 파도 앞', ''], ['동쪽 파도 앞', ''], ['서쪽 파도 앞', ''], ['동쪽 파도 앞', '']],
            kp: ['파도 앞에서 밀리기'] },

          { h: '물결 보드 꺾기 ×2 = 보스가 간 벽에서 120도', en: 'Deep Varial', cast: '물결 보드 꺾기',
            d: [...D0(UB()), SV(0, 1, 3), AW([-20, -22], [-20, -72], 1, 1, WAT), AW([20, -22], [20, -72], 1, 1, WAT), CN([0, -100], 180, 120, 1, 'warn'), CN([0, -100], 180, 120, 2), SV(270, 3, 9, { b: NM(SW, 1) }), AW([-22, 0], [-72, 0], 3, 3, WAT), CN([-100, 0], 90, 120, 3, 'warn'), CN([-100, 0], 90, 120, 4)],
            cap: '보스 발밑의 화살표와 작은 파도 = 보스가 뛰어갈 벽 → 그 벽 한가운데에서 무대 안쪽으로 120도 → 안전한 곳은 그 벽의 양쪽 모서리뿐 · 연달아 두 번(다른 벽) · 방향은 예시',
            start: 0,
            steps: [
              '[물결 보드 꺾기] 화살표와 작은 파도가 북쪽을 가리킴(예시): 북쪽 벽의 두 모서리로 이동.',
              '[물결 보드 꺾기] 보스가 북쪽 벽으로 뛰어 120도 부채꼴: 벽에 붙은 두 모서리만 무사.',
              '[물결 보드 꺾기] 가운데로 돌아온 보스가 이번에는 서쪽을 가리킴(예시): 서쪽 벽의 두 모서리로 이동.',
              '[물결 보드 꺾기] 두 번째 부채꼴: 서쪽 모서리에서 무사.'
            ],
            seq: [
              { s: '북쪽 모서리', cast: '물결 보드 꺾기', by: DB, mv: VCN, face: 0, mk: [] },
              { s: '첫 부채꼴', cast: '물결 보드 꺾기', by: DB, bm: { [DB]: { to: [0, -100], leap: 1 } }, form: { [DB]: '탐' }, uface: { [DB]: 180 } },
              { s: '서쪽 모서리', cast: '물결 보드 꺾기', by: DB, mv: VCW, bm: { [DB]: { to: C0, leap: 1 } }, uface: { [DB]: 270 } },
              { s: '둘째 부채꼴', cast: '물결 보드 꺾기', by: DB, bm: { [DB]: { to: [-100, 0], leap: 1 } }, form: { [DB]: '탐' }, uface: { [DB]: 90 } }
            ],
            roles: [['북서 → 서북쪽', ''], ['북동 → 서남쪽', ''], ['북서 → 서북쪽', ''], ['북동 → 서남쪽', ''], ['북서 → 서북쪽', ''], ['북동 → 서남쪽', ''], ['북서 → 서북쪽', ''], ['북동 → 서남쪽', '']],
            kp: ['가는 벽의 모서리'] },

          { h: '딥 임팩트 = 탱커 단독 → 레드 핫 합류', en: 'Deep Impact', cast: '딥 임팩트',
            d: [...D0(UB([-100, 0], { md: '탐', face: 90 }), UR([0, -84], { sq: 3 })), SV(270, 0, 1, { b: NM(SW, 1) }), ON('T1', [0, -52], 30, 1, 'warn', 1, { ok: ['T1'], c: TBC }), ON('T1', [0, -52], 30, 2, 'bad', 2, { ok: ['T1'], c: TBC })],
            cap: '적개심 1위에게 반지름 6m 강공격(혼자 맞음) · 그 뒤 레드 핫이 돌아와 보스가 둘 → 두 보스는 체력을 나눠 맞추니 가까이 붙여 두고 함께 공격',
            start: 0,
            steps: [
              '[딥 임팩트] T1에게 원: T1은 혼자 북쪽으로 · 나머지는 보스 뒤.',
              '[딥 임팩트] 반지름 6m 폭발: 방어 기술로 버티고 회복.',
              '[레드 핫 합류] 레드 핫이 북쪽에서 돌아옴: T2가 태세를 켜고 받아 딥 블루 곁에 붙임.'
            ],
            seq: [
              { s: '혼자 떨어지기', cast: '딥 임팩트', by: DB, mv: S(HOME, { T1: [0, -52], T2: [14, 34] }), bm: { [DB]: { to: C0, leap: 1 } }, uface: { [DB]: null }, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '폭발', cast: '딥 임팩트', by: DB, face: 'T1', hits: { n: 1, on: ['T1'] }, mk: ['T1'], mkc: TBC },
              { s: '두 보스', mv: S(HOME, { T1: [-20, -30], T2: [20, -30], D3: [-10, 50], D4: [10, 50] }), bm: { [DB]: [-17, 0], [RH]: { to: [17, 0], leap: 1 } }, tg: TG2(['T2', 'D2', 'H2', 'D4'], ['T1', 'D1', 'H1', 'D3']), face: 0, mk: [] }
            ],
            roles: [['혼자 북쪽', '방어 기술'], ['남쪽 → 레드 핫', '태세 켜기'], ['탱커 회복', ''], ['탱커 회복', ''], ['', '함께 공격'], ['', '함께 공격'], ['', '함께 공격'], ['', '함께 공격']],
            kp: ['두 보스 붙이기'] }
        ] },

      { id: 'ar10n2', name: '함께', color: PUR,
        wake: '두 보스가 함께 싸움 · 형제애 = 두 보스의 체력을 똑같이 맞춤 → 가까이 붙여 두고 함께 공격.',
        cards: [
          { h: '익스트림 스펙터클 = 벽 끝 2m 로 → 전체 ×7', en: 'Xtreme Spectacular', cast: '익스트림 스펙터클',
            d: [...D0(UR([17, 0]), UB([-17, 0])), BQ([-100, 0], [100, 0], 180, 1, 'warn', 1, { c: PUR }), BQ([-100, 0], [100, 0], 180, 2, 'bad', 2, { c: PUR })],
            cap: '무대 가운데를 지나는 선에서 멀수록 덜 아픔 → 선과 나란한 벽 끝 2m 안(예시 북쪽)으로 모두 모임 → 이어서 전체 피해 일곱 번 · 그동안 두 보스는 공격할 수 없음 → 끝나면 형제애로 체력을 맞춤',
            start: 0,
            steps: [
              '[익스트림 스펙터클] 두 보스가 가운데에서 힘을 모음: 모두 북쪽 벽 끝으로(예시).',
              '[익스트림 스펙터클] 가운데 선에서 크게 폭발: 벽 끝 2m 안이라 무사.',
              '[익스트림 스펙터클] 전체 피해 일곱 번이 빠르게 이어짐: 경감과 광역 치유를 여기에 모음.',
              '[형제애] 두 보스가 다시 나와 체력을 똑같이 맞춤: 가운데로 돌아와 함께 공격.'
            ],
            seq: [
              { s: '북쪽 끝으로', cast: '익스트림 스펙터클', by: RH, mv: LINE8, bm: { [RH]: [13, 0], [DB]: [-13, 0] }, face: 0, mk: [] },
              { s: '가운데 선', cast: '익스트림 스펙터클', by: DB, face: 0, tint: FLASH },
              { s: '전체 ×7', cast: '익스트림 스펙터클', by: RH, mv: GO(['D3', 'H1', 'D1', 'T1', 'T2', 'D2', 'H2', 'D4'], [[-34, -72], [-22, -66], [-12, -58], [-6, -72], [6, -72], [12, -58], [22, -66], [34, -72]]), tint: FLASH },
              { s: '다시 함께', cast: '형제애', by: DB, mv: S(HOME, { T1: [-20, -30], T2: [20, -30], D3: [-10, 50], D4: [10, 50] }), bm: { [RH]: [17, 0], [DB]: [-17, 0] }, tg: TG2(EVE, ODD), face: 0 }
            ],
            roles: [['북쪽 끝', '경감'], ['북쪽 끝', '경감'], ['북쪽 끝', '광역 치유'], ['북쪽 끝', '광역 치유'], ['북쪽 끝', ''], ['북쪽 끝', ''], ['북쪽 끝', ''], ['북쪽 끝', '']],
            kp: ['벽 끝 2m'] },

          { h: '불꽃 공중회전 = 대각선 탑 넷을 차례로', en: 'Hot Aerial', cast: '불꽃 공중회전',
            d: [...D0(UR([17, 0]), UB([-17, 0])), ...TW4.map((p, i) => ZC(p, 30, 1, 'buf', i + 2, { c: ORA })), ...TW4.map((p, i) => ZC(p, 30, i + 2, 'buf', i + 2, { c: '#ffd070' })), ...TW4.flatMap((p, i) => FP([p], 30, i + 3)), WV(0, 6, 9)],
            cap: '네 대각선에 탑 넷이 생기고 레드 핫이 차례로 하나씩 뛰어내림 → 탑마다 한 명 이상(비면 전체에 큰 피해) → 맞은 자리는 불바다 · 순서는 예시 · 그사이 딥 블루가 파도를 부름',
            start: 0,
            steps: [
              '[불꽃 공중회전] 네 대각선에 탑: D3 북서 · D4 북동 · H2 남동 · H1 남서, 나머지는 가운데.',
              '[불꽃 공중회전] 레드 핫이 첫 탑으로 뛰어내림: D3 혼자 맞음.',
              '[불꽃 공중회전] 둘째 탑: 첫 자리는 불바다로 바뀌니 D3은 바로 가운데로.',
              '[불꽃 공중회전] 셋째 탑: D4도 빠져나옴.',
              '[불꽃 공중회전] 넷째 탑: H2도 빠져나옴.',
              '[끝내주는 파도] H1까지 가운데로 나오면 무대 한쪽에 물의 벽(예시 북쪽): 불바다 넷과 벽을 같이 봄.'
            ],
            seq: [
              { s: '탑 넷', cast: '불꽃 공중회전', by: RH, mv: { D3: TW4[0], D4: TW4[1], H2: TW4[2], H1: TW4[3], T1: [-24, -22], T2: [24, -22], D1: [-22, 20], D2: [22, 20] }, face: 0, mk: [] },
              ...['D3', 'D4', 'H2', 'H1'].map((r, i) => ({ s: ['북서', '북동', '남동', '남서'][i], cast: '불꽃 공중회전', by: RH, mv: i ? { [['D3', 'D4', 'H2'][i - 1]]: [[-8, -30], [8, -30], [8, 30]][i - 1] } : {}, bm: { [RH]: { to: TW4[i].map(v => v * 0.72), leap: 1 } }, hits: { n: 1, on: [r] }, mk: [r], mkc: ORA })),
              { s: '물의 벽', cast: '끝내주는 파도', by: DB, mv: { H1: [-8, 30] }, bm: { [RH]: { to: [17, 0], leap: 1 } }, face: 0, mk: [] }
            ],
            roles: [['가운데', ''], ['가운데', ''], ['남서쪽 탑', ''], ['남동쪽 탑', ''], ['가운데', ''], ['가운데', ''], ['북서쪽 탑', ''], ['북동쪽 탑', '']],
            kp: ['탑마다 한 명'] },

          { h: '핫 임팩트 + 파도 넉백 → 물불 폭발', en: 'Hot Impact + Sick Swell → Steam Burst', cast: '핫 임팩트',
            d: [...D0(UR([17, 0]), UB([-17, 0])), ...FP(TW4, 30, 0), WV(0, 0, 4), LANE(-67, 1, 'warn', 2), LANE(-67, 3, 'bad'), ON('T2', [10, -30], 30, 1, 'buf', 1, { c: TBC }), ON('T2', [10, -30], 30, 2, 'buf', 2, { c: TBC }), ...ORB(TW4, 4, 5), ...STEAM(TW4, 4, 'warn'), ...STEAM(TW4, 5)],
            cap: '보스가 올라탄 줄(예시 서쪽)이 돌진 줄 → 불바다 사이로 밀려나게 줄을 맞춤 · 넉백 뒤 불바다마다 증기 구슬이 생겨 반지름 9m 폭발(불바다보다 넓음) → 가운데로 모임',
            start: 0,
            steps: [
              '[핫 임팩트] 레드 핫이 T2에게 큰 원 · 딥 블루는 서쪽 줄의 파도 위로: 두 탱커는 겹치고 나머지는 남쪽.',
              '[핫 임팩트] 두 탱커가 나눠 맞음: 맞자마자 불바다 사이로 이동.',
              '[끝내주는 파도] 남쪽으로 10m 밀리고 서쪽 줄은 돌진: 북쪽 불바다 둘 사이에 두 줄로 서서 밀림.',
              '[물불 폭발] 불바다 네 곳에 증기 구슬: 보스 곁 가운데로 모임.',
              '[물불 폭발] 네 구슬이 크게 터짐: 가운데는 닿지 않음.'
            ],
            seq: [
              { s: '겹치기', cast: '핫 임팩트', by: RH, mv: { T1: [-4, -32], T2: [10, -30], D3: [-10, 25], D4: [10, 25], H1: [-10, 39], H2: [10, 39], D1: [-24, 4], D2: [36, 4] }, bm: { [DB]: { to: [-67, -106], leap: 1 } }, form: { [DB]: '탐' }, uface: { [DB]: 180 }, tg: TGT(RH), face: 0, mk: ['T2'], mkc: TBC },
              { s: '나눠 맞기', cast: '핫 임팩트', by: RH, form: { [DB]: '탐' }, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T2'], mkc: TBC },
              { s: '넉백 + 돌진', cast: '끝내주는 파도', by: DB, mv: KBP, bm: { [RH]: [0, 0], [DB]: { to: [[-67, -40], [-67, 88]], t: 0.5 } }, form: { [DB]: '탐' }, uface: { [DB]: 180 }, kb: { dir: 180, d: 50, arrow: true }, mk: [] },
              { s: '증기 구슬', mv: RING, bm: { [DB]: { to: [-67, 0], leap: 1 } }, uface: { [DB]: 90 }, face: 0 },
              { s: '폭발', cast: '물불 폭발', by: ST, face: 0 }
            ],
            roles: [['T2와 겹치기', '방어 기술'], ['레드 핫 적개심', '방어 기술'], ['불바다 사이', '광역 치유'], ['불바다 사이', '광역 치유'], ['불바다 사이', ''], ['불바다 사이', ''], ['불바다 사이', ''], ['불바다 사이', '']],
            kp: ['불바다 사이로 밀리기'] },

          { h: '불꽃 회전 → 물결 뛰어돌기: 부채꼴 두 번 + 증기 구슬', en: 'Pyrotation → Alley-oop Maelstrom', cast: '불꽃 회전',
            d: [...D0(UR(), UB([-67, 0])), ...FP(TW4, 30, 0, 7), ON('H1', STK.H1, 30, 1, 'buf', 1, { c: GRN }), ON('H1', STK.H1, 30, 2, 'buf', 2, { c: GRN }), ...FP([STK.H1], 30, 3, 7), ...EIGHT(0, 30, 3, 'warn'), ...EIGHT(0, 30, 4), ...DL(EIGHT(1, 15, 5)), ...ORB([...TW4, STK.H1], 5, 6), ...STEAM([...TW4, STK.H1], 6)],
            cap: '한 사람에게 모두 모여 반지름 6m 나눠 맞기 → 그 자리도 불바다 · 딥 블루가 가운데에서 30도 부채꼴 여덟 → 바로 비었던 틈에 15도 부채꼴 여덟 · 물결이 닿은 불바다마다 증기 구슬 → 반지름 9m 폭발 → 불에서 먼 북쪽 · 동쪽 · 서쪽 틈을 씀',
            start: 0,
            steps: [
              '[불꽃 회전] 한 명에게 모이는 표식(예시 H1): 남쪽 두 불바다 사이로 모두 모임.',
              '[불꽃 회전] 여덟이 나눠 맞음: 맞은 자리에 불이 남으니 바로 북쪽으로.',
              '[물결 뛰어돌기] 딥 블루가 가운데에서 부채꼴 여덟: 보스 가까이 부채꼴 사이 틈으로.',
              '[물결 뛰어돌기] 첫 여덟이 터짐: 터지자마자 옆 부채꼴 자리로 옮길 준비.',
              '[물결 뛰어돌기] 비어 있던 틈이 좁은 부채꼴로 터짐: 방금 터진 자리라 무사 · 불바다 위에는 증기 구슬.',
              '[물불 폭발] 구슬 다섯이 크게 터짐: 북 · 동 · 서쪽 보스 곁은 닿지 않음.',
              '[끓어오르는 투지] 두 보스가 함께 전체 피해: 불바다가 모두 꺼짐.'
            ],
            seq: [
              { s: '모이기', cast: '불꽃 회전', by: RH, mv: STK, face: 180, mk: ['H1'], mkc: GRN },
              { s: '나눠 맞기', cast: '불꽃 회전', by: RH, face: 180, hits: { n: 1, on: R8 }, mk: ['H1'], mkc: GRN },
              { s: '틈으로', cast: '물결 뛰어돌기', by: DB, mv: MA1, bm: { [RH]: { to: [0, 84], leap: 1 }, [DB]: { to: C0, leap: 1 } }, uface: { [DB]: 0 }, tg: TGT(DB), mk: [] },
              { s: '첫 여덟', cast: '물결 뛰어돌기', by: DB, uface: { [DB]: 0 } },
              { s: '옆 칸', cast: '물결 뛰어돌기', by: DB, mv: MA2, uface: { [DB]: 0 } },
              { s: '구슬 폭발', cast: '물불 폭발', by: ST, uface: { [DB]: 0 } },
              { s: '전체', cast: '끓어오르는 투지', by: DB, mvAfter: true, mv: S(HOME, { T1: [-20, -30], T2: [20, -30], D3: [-10, 50], D4: [10, 50] }), bm: { [RH]: { to: [17, 0], leap: 1 }, [DB]: [-17, 0] }, uface: { [DB]: null }, tg: TG2(EVE, ODD), face: 0, tint: FLASH }
            ],
            roles: [['보스 북쪽', ''], ['보스 북쪽', ''], ['보스 서쪽', '광역 치유'], ['보스 동쪽', '광역 치유'], ['보스 북쪽', ''], ['보스 북쪽', ''], ['보스 서쪽', ''], ['보스 동쪽', '']],
            kp: ['불에서 먼 틈'] }
        ] },

      { id: 'ar10n3', name: '공중 기술', color: ORA,
        wake: '네 명은 불꽃 선점 · 네 명은 물결 선점 → 불은 레드 핫, 물은 딥 블루의 공격 대상.',
        cards: [
          { h: '불꽃 선점 · 물결 선점 = 네 명씩 색 나누기', en: 'Firesnaking · Watersnaking', cast: '불꽃 선점',
            d: [...D0(UR([17, 0]), UB([-17, 0])), ...EVE.map(r => TE(r, RH, NSN[r], [22, 0], 1, 3, RED)), ...ODD.map(r => TE(r, DB, NSN[r], [-22, 0], 1, 3, SKY))],
            cap: '보스마다 탱커 하나 · 힐러 하나 · 딜러 둘에게 줄이 이어짐 → 전체 피해와 함께 디버프: 불꽃 선점 = 레드 핫이 노림, 물결 선점 = 딥 블루가 노림 · 누가 걸릴지는 무작위(그림 예시: 짝수조 = 불, 홀수조 = 물)',
            start: 0,
            steps: [
              '[불꽃 선점 · 물결 선점] 레드 핫과 딥 블루가 저마다 네 명과 이어짐: 줄 색을 확인.',
              '[불꽃 선점 · 물결 선점] 전체 피해와 함께 색이 정해짐: 광역 치유.',
              '[광란의 공중 기술] 레드 핫은 남동쪽 · 딥 블루는 북서쪽 모서리로 뜀: 내 색 보스 쪽으로 나뉨.'
            ],
            seq: [
              { s: '줄 확인', cast: '불꽃 선점', by: RH, mv: NSN, face: 0, mk: [] },
              { s: '색 정해짐', cast: '물결 선점', by: DB, face: 0, tint: FLASH, ...MK({ ...Object.fromEntries(EVE.map(r => [r, RED])), ...Object.fromEntries(ODD.map(r => [r, SKY])) }) },
              { s: '모서리로', cast: '광란의 공중 기술', by: DB, mv: S({ T1: [-14, -40], H1: [-14, -18], D1: [-36, -18], D3: [-36, -40] }, { T2: [14, 40], H2: [14, 18], D2: [36, 18], D4: [36, 40] }), bm: { [RH]: { to: [65, 65], leap: 1 }, [DB]: { to: [-65, -65], leap: 1 } }, form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 315, [DB]: 135 }, ...MK({ ...Object.fromEntries(EVE.map(r => [r, RED])), ...Object.fromEntries(ODD.map(r => [r, SKY])) }) }
            ],
            roles: [['딥 블루 쪽', '물(예시)'], ['레드 핫 쪽', '불(예시)'], ['딥 블루 쪽', '광역 치유'], ['레드 핫 쪽', '광역 치유'], ['딥 블루 쪽', '물(예시)'], ['레드 핫 쪽', '불(예시)'], ['딥 블루 쪽', '물(예시)'], ['레드 핫 쪽', '불(예시)']],
            kp: ['내 색 확인'] },

          { h: '광란의 공중 기술 ①② = 보드 자리에서 부채꼴', en: 'Insane Air: Blasting Snap · Plunging Snap', cast: '광란의 공중 기술',
            d: [...D0(UR([65, 65], { md: '탐' }), UB([-65, -65], { md: '탐' })), BRD(FB, '아래', [0, 65], 1, 2), BRD(WB, '아래', [0, -65], 1, 2), ...AIM([0, -65], A1.w, 40, 1, 'warn', 1, { c: WAT }), ...AIM([0, 65], A1.f, 40, 1, 'warn', 1, { c: ORA }), ...AIM([0, -65], A1.w, 40, 2, 'bad', 2, { c: WAT }), ...AIM([0, 65], A1.f, 40, 2, 'bad', 2, { c: RED }), ...Object.values(A1.f).map(p => FC([0, 65], ang(p, [0, 65]), 40, 3)),
              BRD(FB, '아래', [-65, 65], 3, 9, 1), BRD(WB, '아래', [65, -65], 3, 9, 1), ...AIM([65, -65], A2.w, 40, 3, 'warn', 3, { c: WAT }), ...AIM([-65, 65], A2.f, 40, 3, 'warn', 3, { c: ORA }), ...AIM([65, -65], A2.w, 40, 4, 'bad', 4, { c: WAT }), ...AIM([-65, 65], A2.f, 40, 4, 'bad', 4, { c: RED })],
            cap: '서핑 보드가 나타난 자리 = 보스가 다음에 뛰어갈 자리 → 보드 색과 같은 색 두 명씩에게 그 자리에서 40도 부채꼴 → 표식은 벽 쪽으로 빼고, 나머지는 보드 안쪽 → 불꽃 급선회만 부채꼴 불바다를 남김 · 네 번 이어짐(자리 · 대상은 예시)',
            start: 0,
            steps: [
              '[광란의 공중 기술] 북쪽에 물 보드 · 남쪽에 불 보드: 표식 둘씩 서로 벌려 벽 쪽으로.',
              '[급선회] 두 보스가 보드로 뛰며 부채꼴 둘씩: 표식 없는 네 명은 가운데라 무사.',
              '[광란의 공중 기술] 불꽃 자리는 불바다 · 다음 보드는 북동쪽과 남서쪽: 새 표식 둘씩이 모서리 쪽으로.',
              '[급선회] 두 번째 부채꼴: 불바다와 부채꼴 사이의 가운데가 안전.'
            ],
            seq: [
              { s: '첫 보드', cast: '광란의 공중 기술', by: DB, mv: S(A1.w, A1.f, A1.s), form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 270, [DB]: 90 }, ...MK({ ...Object.fromEntries(Object.keys(A1.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A1.w).map(r => [r, SKY])) }) },
              { s: '첫 부채꼴', cast: '물결 급선회', by: DB, bm: { [RH]: { to: [0, 65], leap: 1 }, [DB]: { to: [0, -65], leap: 1 } }, form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 180, [DB]: 0 }, ...MK({ ...Object.fromEntries(Object.keys(A1.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A1.w).map(r => [r, SKY])) }) },
              { s: '둘째 보드', cast: '광란의 공중 기술', by: RH, mv: S(A2.w, A2.f, A2.s), form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 270, [DB]: 90 }, ...MK({ ...Object.fromEntries(Object.keys(A2.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A2.w).map(r => [r, SKY])) }) },
              { s: '둘째 부채꼴', cast: '불꽃 급선회', by: RH, bm: { [RH]: { to: [-65, 65], leap: 1 }, [DB]: { to: [65, -65], leap: 1 } }, form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 225, [DB]: 45 }, ...MK({ ...Object.fromEntries(Object.keys(A2.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A2.w).map(r => [r, SKY])) }) }
            ],
            roles: [['물 보드', ''], ['불 보드', ''], ['물 보드', ''], ['불 보드', ''], ['물 보드', ''], ['불 보드', ''], ['물 보드', ''], ['불 보드', '']],
            kp: ['표식은 벽 쪽'] },

          { h: '광란의 공중 기술 ③④ → 끓어오르는 투지', en: 'Insane Air (3rd · 4th) → Divers\' Dare', cast: '광란의 공중 기술',
            d: [...D0(UR([-65, 65], { md: '탐' }), UB([65, -65], { md: '탐' })), ...Object.values(A1.f).map(p => FC([0, 65], ang(p, [0, 65]), 40, 0, 5)), ...Object.values(A2.f).map(p => FC([-65, 65], ang(p, [-65, 65]), 40, 0, 5)), BRD(FB, '아래', [-65, 0], 1, 2), BRD(WB, '아래', [65, 0], 1, 2), ...AIM([65, 0], A3.w, 40, 1, 'warn', 1, { c: WAT }), ...AIM([-65, 0], A3.f, 40, 1, 'warn', 1, { c: ORA }), ...AIM([65, 0], A3.w, 40, 2, 'bad', 2, { c: WAT }), ...AIM([-65, 0], A3.f, 40, 2, 'bad', 2, { c: RED }), ...Object.values(A3.f).map(p => FC([-65, 0], ang(p, [-65, 0]), 40, 3, 5)),
              BRD(FB, '아래', [-65, -65], 3, 4, 1), BRD(WB, '아래', C0, 3, 4, 1), ...AIM(C0, A4.w, 40, 3, 'warn', 3, { c: WAT }), ...AIM([-65, -65], A4.f, 40, 3, 'warn', 3, { c: ORA }), ...AIM(C0, A4.w, 40, 4, 'bad', 4, { c: WAT }), ...AIM([-65, -65], A4.f, 40, 4, 'bad', 4, { c: RED })],
            cap: '셋째 · 넷째도 같은 방법 → 불바다가 늘어나니 불 표식은 늘 벽 · 모서리로 빼서 가운데를 남김 · 네 번이 끝나면 두 보스의 끓어오르는 투지로 불이 모두 꺼짐 · 보드 자리는 예시',
            start: 0,
            steps: [
              '[광란의 공중 기술] 셋째 보드는 동쪽과 서쪽: 표식 둘씩 벽 쪽으로.',
              '[급선회] 셋째 부채꼴: 나머지는 가운데에서 무사.',
              '[광란의 공중 기술] 넷째 보드: 불은 북서쪽 모서리 · 물은 무대 가운데(예시) → 물 표식은 동쪽, 나머지는 북쪽 · 남쪽.',
              '[급선회] 마지막 부채꼴: 가운데 보드는 뒤쪽이 넓게 비어 있음.',
              '[끓어오르는 투지] 두 보스가 함께 전체 피해: 불바다가 꺼지고 다시 가운데로 모임.'
            ],
            seq: [
              { s: '셋째 보드', cast: '광란의 공중 기술', by: DB, mv: S(A3.w, A3.f, A3.s), form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 0, [DB]: 180 }, ...MK({ ...Object.fromEntries(Object.keys(A3.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A3.w).map(r => [r, SKY])) }) },
              { s: '셋째 부채꼴', cast: '물결 급선회', by: DB, bm: { [RH]: { to: [-65, 0], leap: 1 }, [DB]: { to: [65, 0], leap: 1 } }, form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 270, [DB]: 90 }, ...MK({ ...Object.fromEntries(Object.keys(A3.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A3.w).map(r => [r, SKY])) }) },
              { s: '넷째 보드', cast: '광란의 공중 기술', by: RH, mv: S(A4.w, A4.f, A4.s), form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 0, [DB]: 270 }, ...MK({ ...Object.fromEntries(Object.keys(A4.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A4.w).map(r => [r, SKY])) }) },
              { s: '넷째 부채꼴', cast: '불꽃 급선회', by: RH, bm: { [RH]: { to: [-65, -65], leap: 1 }, [DB]: { to: C0, leap: 1 } }, form: { [RH]: '탐', [DB]: '탐' }, uface: { [RH]: 315, [DB]: 90 }, ...MK({ ...Object.fromEntries(Object.keys(A4.f).map(r => [r, RED])), ...Object.fromEntries(Object.keys(A4.w).map(r => [r, SKY])) }) },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(HOME, { T1: [-20, -30], T2: [20, -30], D3: [-10, 50], D4: [10, 50] }), bm: { [RH]: { to: [17, 0], leap: 1 }, [DB]: { to: [-17, 0], leap: 1 } }, uface: { [RH]: null, [DB]: null }, tg: TG2(EVE, ODD), face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['물 보드', ''], ['불 보드', ''], ['물 보드', '광역 치유'], ['불 보드', '광역 치유'], ['물 보드', ''], ['불 보드', ''], ['물 보드', ''], ['불 보드', '']],
            kp: ['불은 모서리로'] }
        ] },

      { id: 'ar10n4', name: '반복', color: STC,
        wake: '지금까지 나온 기술이 섞여 이어짐 → 불바다 위에 물결이 닿으면 언제나 증기 구슬이 생겨 폭발.',
        cards: [
          { h: '보드 꺾기 → 되돌기', en: 'Deep Varial → Cutback Blaze', cast: '물결 보드 꺾기',
            d: [...D0(UR([17, 0]), UB([-17, 0])), SV(90, 1, 3), AW([22, 0], [72, 0], 1, 1, WAT), CN([100, 0], 270, 120, 1, 'warn'), CN([100, 0], 270, 120, 2), ...AIM(C0, { D3: CBK.D3, H2: CBK.H2 }, 60, 3, 'warn', 3, { c: ORA }), ...AIM(C0, { D3: CBK.D3, H2: CBK.H2 }, 60, 4, 'bad', 4), FC(C0, 270, 60, 5), FC(C0, 90, 60, 5)],
            cap: '딥 블루가 벽 하나(예시 동쪽)로 뛰어 120도 → 그 벽의 두 모서리 · 이어서 레드 핫이 가운데에서 두 명에게 60도 부채꼴 → 서 · 동으로 빼면 북 · 남이 남음 · 이 불바다는 다음 기술까지 남음',
            start: 0,
            steps: [
              '[물결 보드 꺾기] 화살표와 작은 파도가 동쪽(예시): 동쪽 벽의 두 모서리로.',
              '[물결 보드 꺾기] 동쪽 벽에서 120도 부채꼴: 모서리에서 무사.',
              '[불꽃 되돌기] 레드 핫이 가운데로 · 두 명에게 표식(예시 D3 · H2): 서쪽과 동쪽으로 갈라짐.',
              '[불꽃 되돌기] 부채꼴 둘이 터짐: 서쪽과 동쪽이 불바다가 됨.',
              '[불바다] 표식 둘도 북쪽 · 남쪽으로 빠져나옴: 이번에는 불이 꺼지지 않음.'
            ],
            seq: [
              { s: '동쪽 모서리', cast: '물결 보드 꺾기', by: DB, mv: VCE, face: 0, tg: TGT(RH), mk: [] },
              { s: '부채꼴', cast: '물결 보드 꺾기', by: DB, bm: { [DB]: { to: [100, 0], leap: 1 } }, form: { [DB]: '탐' }, uface: { [DB]: 270 } },
              { s: '갈라지기', cast: '불꽃 되돌기', by: RH, mv: CBK, bm: { [RH]: { to: C0, leap: 1 }, [DB]: { to: [0, 84], leap: 1 } }, uface: { [DB]: 0 }, face: 0, mk: ['D3', 'H2'], mkc: ORA },
              { s: '두 부채꼴', cast: '불꽃 되돌기', by: RH, uface: { [DB]: 0 }, face: 'H2', mk: ['D3', 'H2'], mkc: ORA },
              { s: '빠져나오기', mv: { D3: [-21, -31], H2: [18, 34], H1: [0, 38] }, uface: { [DB]: 0 }, face: 0, mk: [] }
            ],
            roles: [['북쪽', ''], ['북쪽', ''], ['남쪽', ''], ['동쪽 → 남쪽', '표식(예시)'], ['남쪽', ''], ['남쪽', ''], ['서쪽 → 북쪽', '표식(예시)'], ['북쪽', '']],
            kp: ['북 · 남 비우기'] },

          { h: '물결 뛰어돌기 + 증기 구슬 → 되돌기 → 뛰어돌기', en: 'Alley-oop Maelstrom → Cutback Blaze → Alley-oop Inferno', cast: '물결 뛰어돌기',
            d: [...D0(UR(), UB([0, 84])), FC(C0, 270, 60, 0, 7), FC(C0, 90, 60, 0, 7), ...DL(EIGHT(0, 30, 1)), ...DL(EIGHT(1, 15, 2)), ...ORB([[-62, 0], [62, 0]], 2, 3), ...STEAM([[-62, 0], [62, 0]], 3), ...AIM(C0, { D4: [0, -46], H1: [0, 46] }, 60, 4, 'bad', 4, { dl: 0.5 }), FC(C0, 0, 60, 5, 7), FC(C0, 180, 60, 5, 7), ...R8.map(r => ON(r, DG8[r], 25, 5, 'warn', 5, { ok: [r], c: ORA })), ...R8.map(r => ON(r, DG8[r], 25, 6, 'bad', 6, { ok: [r], c: ORA }))],
            cap: '가운데의 딥 블루가 30도 여덟 → 15도 여덟 · 물결이 닿은 불바다에서 증기 구슬이 반지름 9m 폭발 → 불에서 먼 북 · 남에서 피함 · 다시 되돌기(예시 북 · 남) → 남은 네 대각선에 둘씩 산개 → 투지 · 뒤로는 공중회전 · 파도 · 보드 꺾기가 섞여 반복',
            start: 0,
            steps: [
              '[물결 뛰어돌기] 딥 블루가 가운데에서 부채꼴 여덟: 북쪽 · 남쪽의 부채꼴 사이 틈.',
              '[물결 뛰어돌기] 틈이 좁은 부채꼴로 터짐: 방금 터진 옆 자리로 · 불바다에는 증기 구슬이 생김.',
              '[물불 폭발] 서쪽과 동쪽 구슬이 폭발: 보스 바로 북쪽 · 남쪽은 무사.',
              '[불꽃 되돌기] 다시 두 명에게(예시 D4 북쪽 · H1 남쪽): 나머지는 네 대각선으로 비켜섬.',
              '[불꽃 뛰어돌기] 모두에게 원: 불바다 사이 네 대각선에 안쪽 한 명 · 바깥쪽 한 명.',
              '[불꽃 뛰어돌기] 여덟 원이 폭발: 네 대각선에 둘씩이라 겹치지 않음.',
              '[끓어오르는 투지] 전체 피해와 함께 불이 모두 꺼짐: 이 뒤로 같은 기술이 섞여 반복.'
            ],
            seq: [
              { s: '첫 여덟', cast: '물결 뛰어돌기', by: DB, mv: ME1, bm: { [RH]: { to: [0, 84], leap: 1 }, [DB]: { to: C0, leap: 1 } }, uface: { [DB]: 0, [RH]: 0 }, mk: [] },
              { s: '둘째 여덟', cast: '물결 뛰어돌기', by: DB, mv: ME2, uface: { [DB]: 0, [RH]: 0 } },
              { s: '구슬 폭발', cast: '물불 폭발', by: ST, uface: { [DB]: 0, [RH]: 0 } },
              { s: '북 · 남', cast: '불꽃 되돌기', by: RH, mv: S(DG4, { D4: [0, -46], H1: [0, 46] }), bm: { [DB]: { to: [-86, 0], leap: 1 }, [RH]: { to: C0, leap: 1 } }, uface: { [DB]: 90, [RH]: 0 }, mk: ['D4', 'H1'], mkc: ORA },
              { s: '네 대각선', cast: '불꽃 뛰어돌기', by: RH, mv: DG8, uface: { [DB]: 90, [RH]: 0 }, mk: R8, mkc: ORA },
              { s: '폭발', cast: '불꽃 뛰어돌기', by: RH, uface: { [DB]: 90, [RH]: 0 }, hits: { n: 1, on: R8 }, mk: R8, mkc: ORA },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(HOME, { T1: [-20, -30], T2: [20, -30], D3: [-10, 50], D4: [10, 50] }), bm: { [RH]: [17, 0], [DB]: { to: [-17, 0], leap: 1 } }, uface: { [DB]: null, [RH]: null }, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['북쪽 → 북서쪽', ''], ['북쪽 → 북동쪽', ''], ['남쪽 → 남서쪽', '광역 치유'], ['남쪽 → 남동쪽', '광역 치유'], ['북쪽 → 북서쪽', ''], ['남쪽 → 남동쪽', ''], ['남쪽 → 남서쪽', ''], ['북쪽 → 북동쪽', '']],
            kp: ['네 대각선에 둘씩'] }
        ] }
    ]))),
    GL: [
      ['불바다', '언제 꺼져?', '레드 핫이나 두 보스의 끓어오르는 투지.'],
      ['끝내주는 파도', '어디서 밀려?', '물의 벽 바로 앞 · 보스가 올라탄 줄은 비움.'],
      ['물결 보드 꺾기', '어디가 안전해?', '보스가 뛰어간 벽의 양쪽 모서리.'],
      ['형제애', '뭐가 바뀌어?', '두 보스의 체력이 똑같아짐.'],
      ['증기 구슬', '왜 생겨?', '불바다에 물결이 닿으면 · 반지름 9m 폭발.']
    ],
    EV: [
      ['ar10n0', 15, '핫 임팩트', 'tb', 'T1', 0, 2], ['ar10n0', 47, '끓어오르는 투지', 'aoe', null, 2, 4], ['ar10n0', 74, '끓어오르는 투지', 'aoe', null, 3, 6],
      ['ar10n1', 105, '끝내주는 파도', 'aoe', null, 0, 3], ['ar10n1', 139, '딥 임팩트', 'tb', 'T1', 2, 2],
      ['ar10n2', 165, '익스트림 스펙터클 ×7', 'aoe', null, 0, 3], ['ar10n2', 200, '핫 임팩트', 'tb', 'T2', 2, 2], ['ar10n2', 207, '끝내주는 파도', 'aoe', null, 2, 3], ['ar10n2', 220, '불꽃 회전', 'stack', null, 3, 2], ['ar10n2', 238, '끓어오르는 투지', 'aoe', null, 3, 7],
      ['ar10n3', 256, '불꽃 선점 · 물결 선점', 'aoe', null, 0, 2], ['ar10n3', 300, '끓어오르는 투지', 'aoe', null, 2, 5],
      ['ar10n4', 366, '끓어오르는 투지', 'aoe', null, 1, 7], ['ar10n4', 396, '핫 임팩트', 'tb', 'T2', null, 0], ['ar10n4', 403, '끝내주는 파도', 'aoe', null, null, 0], ['ar10n4', 413, '불꽃 회전', 'stack', null, null, 0], ['ar10n4', 432, '끓어오르는 투지', 'aoe', null, null, 0], ['ar10n4', 495, '핫 임팩트', 'tb', 'T2', null, 0], ['ar10n4', 502, '끓어오르는 투지', 'aoe', null, null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '헤비급 2(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1070 아르카디아 선수권: 헤비급 2 · 레드 핫(BNpcName 14370) · 딥 블루(14369) · 익스트림즈 에테르(14371) · 핫 임팩트(B580 6m) · 불꽃 뛰어돌기(B587 5m) · 불꽃 되돌기(B58F) · 끓어오르는 투지(B582 · B583) · 끝내주는 파도(B590 · B591) · 끝내주는 파도오름(B592 · B593 폭 15m) · 물결 보드 꺾기(B88F · B598 120도) · 딥 임팩트(B581 6m) · 익스트림 스펙터클(B5A1~B5A3 · B5DB · B7C9) · 형제애(B57A · B57B) · 불꽃 공중회전(B58A~B58C 6m) · 물불 폭발(B5AB 9m) · 불꽃 회전(B588 · B589 6m) · 물결 뛰어돌기(B59F 30도 · B5A0 15도) · 불꽃 선점(B57E · 디버프 4974) · 물결 선점(B57F · 디버프 4975) · 광란의 공중 기술(B893~B896) · 불꽃 급선회(B5A9) · 물결 급선회(B5AA).'
      + ' 자료: 영문 위키(설명 · 순서) · 공개 타임라인(cactbot r10n) · 공개 모듈(M10N: 무대 크기 · 넉백 10m · 급선회 40도 · 스펙터클 안전 폭 2m).'
      + ' 확인 못 함: 불꽃 되돌기 부채꼴의 정확한 각도(게임 데이터에는 모양만 있음 → 공개 모듈 값 60도) · 불꽃 공중회전 탑의 거리와 순서(대각선이라는 것만 확인 → 예시) · 광란의 공중 기술 보드 자리와 순서 · 표식 대상(→ 영웅의 한국 시트 순서로 예시) · 부채꼴 불바다 위 증기 구슬의 자리(그림은 부채꼴 가운데) · 파도 · 보드 꺾기 방향(무작위 → 예시).'
  });

  /* =========================== 영웅 =========================== */
  // 올라타기 네 번: 보스가 파도처럼 북쪽 벽을 오감(1번 북서 모서리 · 2번 가운데 · 3번 1번 아래 · 4번 2번 아래)
  const BN = [0, -114], F1 = [-95, -95], F2 = [8, -95], F3 = [-96, -71], F4 = [8, -71];
  const EXT = (a, b, L = 320) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [r1(a[0] + (b[0] - a[0]) / d * L), r1(a[1] + (b[1] - a[1]) / d * L)]; };
  const STP = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [r1(b[0] - (b[0] - a[0]) / d * 20), r1(b[1] - (b[1] - a[1]) / d * 20)]; }; // 보스는 맞는 사람 바로 앞에서 멈춤(그림)
  const FLO = [[BN, F1], [F1, F2], [F2, F3], [F3, F4]], FLOZ = (i, sq, gq) => FL(FLO[i][0], EXT(...FLO[i]), 40, sq, gq);
  const FLOW = (i, sq, k, gq, o) => BQ(FLO[i][0], EXT(...FLO[i]), 40, sq, k, gq, o);
  const SPS = { D3: [-92, -43], H2: [-54, -40], H1: [-19, -40], T2: [28, -44], D2: [57, -28], D1: [54, 8], T1: [24, 42], D4: [-93, -9] };
  const BAIT = { D2: P(46, 24.5), H1: P(350, 18), H2: P(20, 18), D4: P(72, 18), D1: P(102, 18), D3: P(318, 18), T2: P(134, 18), T1: P(226, 16) };
  // 330도 뒤 남은 30도 칸(남서쪽) 안에서 세 번 → 모서리
  const G1 = GO(['H1', 'T1', 'T2', 'D1', 'D2', 'H2', 'D3', 'D4'], [[-12, 12], [-21, 15], [-16, 23], [-26, 23], [-21, 31], [-36, 23], [-31, 31], [-25, 37]]);
  const G2 = GO(['H1', 'T1', 'T2', 'D1', 'D2', 'H2', 'D3', 'D4'], [[-42, 34], [-34, 42], [-51, 31], [-34, 52], [-44, 44], [-53, 41], [-44, 54], [-61, 36]]);
  const G3 = GO(['T1', 'T2', 'H1', 'D1', 'D2', 'H2', 'D3', 'D4'], [[-71, 52], [-52, 71], [-63, 62], [-79, 46], [-62, 72], [-51, 81], [-73, 62], [-81, 56]]);
  const G4 = GO(['T1', 'T2', 'H1', 'D1', 'D2', 'H2', 'D3', 'D4'], [[-89, 82], [-82, 89], [-95, 74], [-75, 95], [-91, 91], [-97, 83], [-84, 97], [-73, 85]]);
  // 딥 블루: 파도 앞 넷씩 / 구슬 여덟 산개(넉백 전 자리 = 끝 자리에서 북쪽으로 10m)
  const WS4 = { H1: [-66, -72], T1: [-54, -78], D1: [-54, -64], D3: [-78, -66], H2: [66, -72], T2: [54, -78], D2: [54, -64], D4: [78, -66] };
  const WS8 = { T1: [-24, -97], T2: [52, -97], D1: [14, -64], D2: [90, -64], H1: [-24, -31], H2: [52, -31], D3: [14, 2], D4: [90, 2] };
  const DIR8 = { T1: 0, D4: 45, H2: 90, D2: 135, T2: 180, D1: 225, H1: 270, D3: 315 }, RND = (off, d, c = C0) => MAP(DIR8, a => P(a + off, d, c));
  const DIMP = { T1: [0, -20], D1: [-14, -17], D2: [14, -17], H1: [-22, -8], H2: [22, -8], D3: [-9, -31], D4: [9, -31], T2: [0, 40] };
  const LEFT = { T1: [-46, -34], D1: [-52, -10], H1: [-30, -34], D3: [-46, 14] }, RIGHT = { T2: [46, -34], D2: [52, -10], H2: [30, -34], D4: [46, 14] };
  // 광란의 공중 기술: 딥 블루 = 북서 → 시계 방향 · 레드 핫 = 남동 → 시계 방향 (13m 간격)
  const B1 = [[0, -65], [65, -65], [65, 0], C0], R1 = [[0, 65], [-65, 65], [-65, 0], [-65, -65]];
  const NW0 = { T1: [-40, -82], D1: [-37, -62], H1: [-14, -84], D3: [-14, -50] }, SE0 = { T2: [40, 82], D2: [37, 62], H2: [14, 84], D4: [14, 50] };
  const TBN = { T1: [0, -84], D1: [-38, -52], H1: [-40, -76], D3: [-22, -28] }, TBS = { T2: [0, 84], D2: [38, 52], H2: [40, 76], D4: [22, 28] };
  const PACK = (b, a, L) => GO(L, [P(a, 16, b), P(a - 12, 27, b), P(a + 12, 27, b), P(a, 36, b)]);
  const FAN = (b, a, L) => GO(L, [P(a - 42, 30, b), P(a - 14, 30, b), P(a + 14, 30, b), P(a + 42, 30, b)]);
  const BMV = (i, o = {}) => ({ [DB]: { to: B1[i], leap: 1 }, [RH]: { to: R1[i], leap: 1 } }), RIDE = { [DB]: '탐', [RH]: '탐' };
  const MKC = (f, w) => S(Object.fromEntries(f.map(r => [r, RED])), Object.fromEntries(w.map(r => [r, SKY])));
  // 선점: 물 넷(홀수조) = 서쪽 벽의 딥 블루 / 불 넷(짝수조) = 동쪽의 레드 핫
  const BWW = [-96, -53], WCN = { D1: P(5, 27, BWW), T1: P(37, 27, BWW), H1: P(143, 27, BWW), D3: P(175, 27, BWW) }, FEA = { D2: [64, -19], D4: [95, -18], T2: [64, 16], H2: [95, 16] };
  const FEP = Object.values(FEA), FNW = { T2: [-21, -95], D2: [-51, -95], H2: [-95, -95], D4: [-95, -62] }, FNP = Object.values(FNW);
  const HAJ = [['T2', [-62, -64]], ['H2', [78, 52]], ['D2', [-29, -64]], ['D4', [77, 87]]];
  // 수중 감옥 · 익스트림 웨이브
  const RIM = (sq, gq = KEEP) => DN(C0, 100, 150, sq, 'bad', gq, { c: '#ff4a70' });
  const XW = (a, b, r, sq, k, gq, c) => BQ(a, EXT(a, b), 40, sq, k, gq, Object.assign({ c }, r ? { ok: c === RED ? [r, 'H1', 'H2'] : [r] } : {}));
  // 분단
  const DV8 = { D3: [-95, -95], T1: [-95, -62], D1: [-95, 60], H1: [-95, 93], D4: [95, -95], T2: [95, -62], D2: [95, 60], H2: [95, 93] }, DVP = Object.values(DV8), BDV = [-66, 0];
  const DVA = { T1: P(303, 25, BDV), D3: P(2, 25, BDV), D1: P(241, 25, BDV), H1: P(174, 25, BDV), T2: [25, -20], D2: [25, 20], D4: [26, -94], H2: [26, 94] };
  const DVB = { T1: P(272, 19, BDV), D1: P(272, 30, BDV), D3: P(332, 25, BDV), H1: P(207, 25, BDV), T2: P(60.6, 118, BDV), D4: P(60.6, 130, BDV), D2: P(119.4, 118, BDV), H2: P(119.4, 130, BDV) };
  const DVC = S(DVA, { T2: [33, 0], D2: [45, 0] });
  const DVS = { T1: [-62, -22], D3: [-50, -8], D1: [-62, 6], H1: [-50, 20], T2: [62, -22], D4: [50, -8], D2: [62, 6], H2: [50, 20] };
  const PR2 = { T1: [-54, -72], D3: [-64, -80], T2: [54, -72], D4: [64, -80], H1: [-54, 72], D1: [-64, 80], H2: [54, 72], D2: [64, 80] }, PRP = [[-54, -72], [54, -72], [-54, 72], [54, 72]];
  const KBH = { T1: [-28, -43], D3: [-38, -43], H1: [-28, 43], D1: [-38, 43], T2: [27, -43], D4: [38, -43], H2: [28, 43], D2: [38, 43] };
  const L4P = S(GO(['H1', 'T1', 'D1', 'D3'], [[-62, 2], [-72, -8], [-52, -8], [-62, 16]]), GO(['H2', 'T2', 'D2', 'D4'], [[60, 2], [70, -8], [50, -8], [60, 16]]));
  // 마지막 산개: 가장자리 여덟 곳 / 시계 방향 반 칸
  const EDG = { D3: [-95, -95], T1: [0, -95], D4: [95, -95], H2: [95, 0], D2: [95, 95], T2: [0, 95], D1: [-95, 95], H1: [-95, 0] }, EDS = { D3: [-39, -95], T1: [39, -95], D4: [95, -39], H2: [95, 39], D2: [39, 95], T2: [-39, 95], D1: [-95, 39], H1: [-95, -39] };
  const SEV = (c, L = ['H1', 'T1', 'D1', 'D2', 'H2', 'D3', 'D4']) => GO(L, [[0, 0], [-10, -6], [10, -6], [-9, 7], [9, 7], [0, -14], [0, 14]].map(p => [p[0] + c[0], p[1] + c[1]]));
  const XB = [[-60, -98], [-52, 98], [-57, -98]], XR = [[66, -98], [0, 104], [0, -104]], XT = [[-47, 80], [0, 88]], XN = [[-57, -72], [0, -88]], XS = [[-57, 72], [0, 88]];
  // 선점 끝: 넉백 전 · 물 쉐어 · 불 유도 · 남서쪽 틈(G1) · 물 탱커만 모서리 쪽
  const KW = { H1: [-62, -2], D1: [-74, -6], D3: [-68, 10] }, KW0 = S(KW, { T1: [-62, 26], T2: [-46, 36], H2: [-46, 50], D2: [-58, 44], D4: [-58, 58] }), KF = { T2: P(46, 26), H2: P(10, 18), D2: P(82, 18), D4: P(118, 18) }, KW1 = G1, KW2 = { T1: [-80, 78] };
  const ECW = ['T1', 'D4', 'H2', 'D2', 'T2', 'D1', 'H1', 'D3'], SC = [[0, -26], [0, -59], [34, -36]], S7 = ['H1', 'T1', 'D1', 'D2', 'H2', 'D3', 'D4'];
  const SC2 = GO(S7, [[0, -59], [-11, -61], [11, -61], [6, -70], [-6, -70], [-17, -70], [17, -70]]), SC3 = GO(S7, [[34, -36], [33, -25], [44, -30], [38, -47], [44, -40], [54, -36], [49, -51]]);

  H.add({
    key: 'arhs2', raid: '아르카디아 선수권: 헤비급(영웅) 2', en: ['aac heavyweight m2 (savage)', 'm10s', 'r10s'], names: ['아르카디아 선수권: 헤비급(영웅) 2', '헤비급 영웅 2층'], lv: 100,
    BC: { [RH]: RHC, [DB]: DBC, [ST]: STC, [BU]: BUC, [FB]: RHC, [WB]: DBC },
    ov: { title: '한눈에 보는 헤비급(영웅) 2', one: '레드 핫 · 딥 블루. 색과 조를 나누는 레이드',
      lines: ['**물 구슬** = 둘은 넷씩 · 여덟은 산개', '**연속 / 반전** = 옆으로 / 그대로', '**보드** = 위 탱커 · 가운데 모이기 · 아래 산개', '**선점** = 불은 레드 핫 · 물은 딥 블루', '**물 감옥** = 불 돌진만 감옥에 맞히기'],
      wipe: '물 감옥을 못 부숨 · 디버프를 못 지움 · 약 10분 격노',
      text: '한 변 40m 네모 무대 · 바깥 = 전투불능. 레드 핫 → 딥 블루 → 스펙터클 → 공중 기술 → 색 디버프(선점) → 물 감옥 → 반으로 갈린 무대 → 색을 바꿔 지우는 공중 기술 → 마지막 산개 → 격노. 홀수조 = T1 · H1 · D1 · D3 / 짝수조 = T2 · H2 · D2 · D4.',
      flow: [['불', '올라타기 · 되돌기', '북쪽에 불 몰기', RHC], ['물', '파도 · 뛰어돌기', '구슬 수 · 시전 이름', DBC], ['공중', '보드 네 번', '위 · 가운데 · 아래', ORA], ['선점', '불 넷 · 물 넷', '내 색만 처리', PUR], ['감옥', '익스트림 웨이브', '불만 감옥에', BUC], ['분단', '반쪽 무대', '연속 / 반전', STC], ['격노', '색 지우기 · 산개', '약 10분', TBC]] },
    PH: WALK(LINK(FIX([
      { id: 'ar10s0', name: '레드 핫', color: RHC,
        wake: '레드 핫의 공격은 모두 불바다를 남김(밟으면 지속 피해) → 북쪽부터 채워 남서쪽을 비워 둠 · 불바다는 끓어오르는 투지에서 꺼짐.',
        cards: [
          { h: '준비 · 추천 징 · 핫 임팩트 = 두 탱커 나눠 맞기', en: 'Waymarks · Hot Impact', cast: '핫 임팩트',
            d: [...D0(UR()), ON('T1', [-7, -34], 30, 2, 'buf', 2, { c: TBC }), ON('T1', [-7, -34], 30, 3, 'buf', 3, { c: TBC })],
            cap: '추천 징 = A · B · C · D 네 방향, 1 ~ 4 안쪽 대각선 · 조: 홀수조 T1 · H1 · D1 · D3 / 짝수조 T2 · H2 · D2 · D4 · 핫 임팩트 = 적개심 1위에게 반지름 6m → 두 탱커가 생존기를 쓰고 겹침',
            start: HOME,
            steps: [
              '[추천 징] A 북 · B 동 · C 남 · D 서: 안쪽 대각선은 1 북서 · 2 북동 · 3 남동 · 4 남서.',
              '[핫 임팩트] T1에게 큰 원: T2가 겹치고 나머지는 보스 남쪽.',
              '[핫 임팩트] 두 탱커가 나눠 맞음: 생존기를 켜고 바로 회복.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(RH), face: 0 },
              { s: '겹치기', cast: '핫 임팩트', by: RH, mv: { T1: [-7, -34], T2: [7, -34] }, face: 0, mk: ['T1'], mkc: TBC },
              { s: '폭발', cast: '핫 임팩트', by: RH, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1'], mkc: TBC }
            ],
            roles: [['북쪽', '생존기'], ['T1과 겹치기', '생존기'], ['탱커 회복', '보호막'], ['탱커 회복', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['두 탱커 겹치기'] },

          { h: '불꽃 올라타기 ×4 = 번호대로 북쪽 벽에 불 깔기', en: 'Flame Floater', cast: '불꽃 올라타기',
            d: [...D0(UR()), ...[0, 1, 2, 3].flatMap(i => [FLOW(i, i + 1, 'warn', i + 1, { ok: ['D' + (i + 1)], c: ORA }), FLOW(i, i + 2, 'bad', i + 2, { ok: ['D' + (i + 1)] }), ...(i < 3 ? [FLOZ(i, i + 3)] : [])]), TE('D1', RH, F1, BN, 1, 2, RED), TE('D2', RH, F2, F1, 2, 3, RED), TE('D3', RH, F3, F2, 3, 4, RED), TE('D4', RH, F4, F3, 4, 5, RED)],
            cap: '보스가 동서남북 한 벽으로 간 뒤(예시 북쪽) 네 명에게 1 ~ 4번 → 번호대로 폭 8m 직선 돌진(가까우면 크게 아픔 · 보스에서 13.5m 넘게) → 돌진한 길이 불바다 · 1번 왼쪽 모서리 → 2번 보스가 있던 자리 → 3번 1번 아래 → 4번 2번 아래 · 번호는 예시 D1 ~ D4',
            start: 0,
            steps: [
              '[불꽃 올라타기] 보스가 북쪽 벽으로 이동: 1번(예시 D1)은 북서쪽 모서리로, 나머지는 무대 가운데 아래로.',
              '[불꽃 올라타기] 1번 쪽으로 돌진: 다음 2번(D2)은 보스가 있던 자리에서 불 끝에 붙어 기다림.',
              '[불꽃 올라타기] 2번 쪽으로 돌진: 1번은 불 밖으로 빠지고 3번(D3)이 1번 자리 바로 아래로.',
              '[불꽃 올라타기] 3번 쪽으로 돌진: 4번(D4)은 2번 자리 바로 아래.',
              '[불꽃 올라타기] 4번 쪽으로 돌진: 불바다가 북쪽 벽에만 두 줄로 쌓임.'
            ],
            seq: [
              { s: '1번 자리', cast: '불꽃 올라타기', by: RH, mv: { D1: F1, D2: [12, -40], D3: [-30, -20], D4: [30, -14], T1: [-14, 10], T2: [14, 10], H1: [-24, 34], H2: [24, 34] }, bm: { [RH]: { to: BN, leap: 1 } }, form: { [RH]: '탐' }, uface: { [RH]: 270 }, mk: ['D1'], mkc: RED },
              { s: '1번 돌진', cast: '불꽃 올라타기', by: RH, mv: { D2: F2 }, bm: { [RH]: STP(BN, F1) }, form: { [RH]: '탐' }, uface: { [RH]: 90 }, mk: ['D1', 'D2'], mkc: RED },
              { s: '2번 돌진', cast: '불꽃 올라타기', by: RH, mv: { D1: [-58, -20], D3: F3 }, bm: { [RH]: STP(F1, F2) }, form: { [RH]: '탐' }, uface: { [RH]: 270 }, mk: ['D2', 'D3'], mkc: RED },
              { s: '3번 돌진', cast: '불꽃 올라타기', by: RH, mv: { D2: [40, -20], D4: F4 }, bm: { [RH]: STP(F2, F3) }, form: { [RH]: '탐' }, uface: { [RH]: 90 }, mk: ['D3', 'D4'], mkc: RED },
              { s: '4번 돌진', cast: '불꽃 올라타기', by: RH, mv: { D3: [-40, -8] }, bm: { [RH]: STP(F3, F4) }, form: { [RH]: '탐' }, uface: { [RH]: 180 }, mk: ['D4'], mkc: RED }
            ],
            roles: [['남쪽', ''], ['남쪽', ''], ['남쪽', '광역 치유'], ['남쪽', '광역 치유'], ['1번(예시)', '북서쪽 모서리'], ['2번(예시)', '보스 있던 자리'], ['3번(예시)', '1번 아래'], ['4번(예시)', '2번 아래']],
            kp: ['북쪽 벽에만 불'] },

          { h: '불꽃 뛰어돌기 = 불 아래쪽 산개', en: 'Alley-oop Inferno', cast: '불꽃 뛰어돌기',
            d: [...D0(UR(STP(F3, F4), { md: '탐' })), ...[0, 1, 2, 3].map(i => FLOZ(i, 0)), ...R8.map(r => ON(r, SPS[r], 25, 1, 'warn', 1, { ok: [r], c: ORA })), ...R8.map(r => ON(r, SPS[r], 25, 2, 'bad', 2, { ok: [r], c: ORA })), ...FP(Object.values(SPS), 25, 3)],
            cap: '모두에게 반지름 5m → 북쪽 불바다 아래로 서쪽부터 D3 · H2 · H1 · T2 · D2, 동쪽에 D1 · T1, 서쪽 끝에 D4 → 불을 북쪽과 동쪽으로 몰아 남서쪽을 비워 둠',
            start: 0,
            steps: [
              '[불꽃 뛰어돌기] T1이 보스를 아래로 당기고 모두 정해진 자리로 산개: 북쪽 불 바로 아래 다섯 · 동쪽 둘 · 서쪽 하나.',
              '[불꽃 뛰어돌기] 여덟 원이 폭발: 서로의 원 밖이라 한 번씩만 맞음.',
              '[불바다] 불을 남기고 빠져나옴: T1은 보스를 가운데 두고 남서쪽을 보게, 나머지 일곱은 보스 북동쪽 등 뒤.'
            ],
            seq: [
              { s: '산개', cast: '불꽃 뛰어돌기', by: RH, mv: SPS, bm: { [RH]: [25, -4] }, face: 'T1', mk: R8, mkc: ORA },
              { s: '폭발', cast: '불꽃 뛰어돌기', by: RH, face: 'T1', hits: { n: 1, on: R8 }, mk: R8, mkc: ORA },
              { s: '등 뒤로', mv: BAIT, bm: { [RH]: C0 }, face: 'T1', mk: [] }
            ],
            roles: [['남동쪽', '보스 가운데로'], ['북쪽', '등 뒤로'], ['북쪽', '등 뒤로'], ['북쪽', '등 뒤로'], ['동쪽', '등 뒤로'], ['북동쪽', '등 뒤로'], ['북서쪽', '등 뒤로'], ['서쪽', '등 뒤로']],
            kp: ['남서쪽 비우기'] },

          { h: '불꽃 되돌기 330도 → 화염 회전 ×3 → 투지', en: 'Cutback Blaze → Pyrotation ×3 → Divers\' Dare', cast: '불꽃 되돌기',
            d: [...D0(UR()), ...[0, 1, 2, 3].map(i => FLOZ(i, 0, 6)), ...FP(Object.values(SPS), 25, 0, 6), CN(C0, 46, 330, 1, 'warn', 1, { c: ORA }), FC(C0, 46, 330, 2, 6, { dl: 0.5 }), ...[[G1.H1, 3], [G2.H1, 4], [G3.H1, 5]].flatMap(([p, n]) => [ON('H1', p, 30, n, 'buf', n, { c: GRN }), ...(n < 5 ? FP([p], 30, n + 1, 6) : [])])],
            cap: '가장 먼 사람 쪽으로 330도 → 반대쪽 30도만 남음 · 모두 북동쪽 등 뒤에 모여 유도하고 남서쪽 틈으로 뜀 · 화염 회전 = 힐러에게 반지름 6m 나눠 맞기 세 번, 맞을 때마다 불이 남으니 틈을 따라 바깥으로 한 걸음씩',
            start: 0,
            steps: [
              '[불꽃 되돌기] 일곱 명이 북동쪽 등 뒤에서 유도: 가장 먼 사람(예시 D2) 쪽으로 방향이 정해짐.',
              '[불꽃 되돌기] 330도 불길: 바로 반대쪽 남서쪽 30도 틈으로 뛰어듦.',
              '[화염 회전] 첫 번째: 보스에 바짝 붙어 나눠 맞음.',
              '[화염 회전] 두 번째: 방금 생긴 불 끝까지 바깥으로 옮겨 나눠 맞음.',
              '[화염 회전] 세 번째: 다시 불 끝으로 옮겨 나눠 맞음.',
              '[끓어오르는 투지] 모서리 끝에서 전체 피해: 불바다가 모두 꺼짐.'
            ],
            seq: [
              { s: '유도', cast: '불꽃 되돌기', by: RH, mv: BAIT, face: 'D2', mk: ['D2'], mkc: ORA },
              { s: '틈으로', cast: '불꽃 되돌기', by: RH, mv: G1, face: 46, mk: [] },
              { s: '첫 번째', cast: '화염 회전', by: RH, face: 46, hits: { n: 1, on: R8 }, mk: ['H1'], mkc: GRN },
              { s: '두 번째', cast: '화염 회전', by: RH, mv: G2, face: 46, hits: { n: 1, on: R8 }, mk: ['H1'], mkc: GRN },
              { s: '세 번째', cast: '화염 회전', by: RH, mv: G3, face: 46, hits: { n: 1, on: R8 }, mk: ['H1'], mkc: GRN },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mv: G4, face: 226, tint: FLASH, mk: [] }
            ],
            roles: [['보스 방향 고정', '틈으로'], ['등 뒤 → 틈', ''], ['등 뒤 → 틈', '쉐어 대상(예시)'], ['등 뒤 → 틈', '광역 치유'], ['등 뒤 → 틈', ''], ['가장 멀리(예시)', '틈으로'], ['등 뒤 → 틈', ''], ['등 뒤 → 틈', '']],
            kp: ['반대쪽 30도'] }
        ] },

      { id: 'ar10s1', name: '딥 블루', color: DBC,
        wake: '딥 블루가 북쪽에 나옴 · 둘레의 물 구슬 수가 다음 공격: 둘 = 힐러에게 넷씩 나눠 맞기 / 여덟 = 모두 산개.',
        cards: [
          { h: '파도 + 물 구슬 둘 = 넉백 뒤 넷씩 나눠 맞기', en: 'Sick Swell + Sickest Take-off → Awesome Slab', cast: '끝내주는 파도',
            d: [...D0(UB([0, -55])), WV(0, 1, 5), LANE(0, 2, 'warn'), LANE(0, 3, 'bad'), ...['H1', 'H2'].map(r => ON(r, S(WS4)[r], 30, 4, 'buf', 4, { c: GRN }))],
            cap: '물의 벽이 선 쪽에서 반대쪽으로 넉백 10m + 보스가 올라탄 줄(폭 15m)로 돌진 → 거리 유지 기술 · 넉백 방지로 버텨도 됨 · 물 구슬 둘 = 돌진이 끝나면 두 힐러에게 반지름 6m → 홀수조 왼쪽 · 짝수조 오른쪽',
            start: 0,
            steps: [
              '[끝내주는 파도] 북쪽에 물의 벽(예시): 북쪽이 밀려나기 시작하는 쪽.',
              '[끝내주는 파도오름] 보스가 가운데 줄의 파도 위로 · 물 구슬 둘: 홀수조는 서쪽, 짝수조는 동쪽 파도 앞.',
              '[끝내주는 파도] 남쪽으로 10m 밀리고 가운데 줄은 돌진: 벽 앞에서 밀려 무대 가운데 높이에 멈춤.',
              '[물결 뒤덮기] 두 힐러에게 큰 원: 넷씩 모여 나눠 맞음.'
            ],
            seq: [
              { s: '물의 벽', cast: '끝내주는 파도', by: DB, mv: S(HOME, { T1: [-10, -82], T2: [10, -30], D1: [-24, -44], D2: [24, -44], H1: [-28, 10], H2: [28, 10], D3: [-10, 20], D4: [10, 20] }), tg: TGT(DB), face: 'T1', mk: [] },
              { s: '넷씩', cast: '끝내주는 파도오름', by: DB, mv: WS4, bm: { [DB]: { to: [0, -106], leap: 1 } }, form: { [DB]: '탐2' }, uface: { [DB]: 180 } },
              { s: '넉백 + 돌진', cast: '끝내주는 파도', by: DB, bm: { [DB]: [[0, -40], [0, 84]] }, form: { [DB]: '탐2' }, uface: { [DB]: 180 }, kb: { dir: 180, d: 50, arrow: true, t: 0.1 } },
              { s: '나눠 맞기', cast: '물결 뒤덮기', by: DB, uface: { [DB]: 0 }, form: { [DB]: '구슬2' }, hits: { n: 1, on: R8 }, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: [['서쪽', ''], ['동쪽', ''], ['서쪽', '쉐어 대상'], ['동쪽', '쉐어 대상'], ['서쪽', ''], ['동쪽', ''], ['서쪽', ''], ['동쪽', '']],
            kp: ['구슬 둘 = 넷씩'] },

          { h: '물 구슬 여덟 = 넉백 뒤 산개', en: 'Sickest Take-off → Awesome Splash', cast: '끝내주는 파도오름',
            d: [...D0(UB([0, 84], { md: '구슬2' })), WV(0, 0, 4), LANE(-67, 1, 'warn'), LANE(-67, 2, 'bad'), ...R8.map(r => ON(r, WS8[r], 25, 3, 'bad', 3, { ok: [r], c: WAT }))],
            cap: '물 구슬 여덟 = 저마다 반지름 5m → 돌진 줄이 서쪽(예시)이면 나머지 두 줄에 파도 쪽부터 탱커 · 근딜 · 힐러 · 원딜, 왼쪽은 홀수조 · 오른쪽은 짝수조 → 밀린 뒤에도 서로 겹치지 않게',
            start: 0,
            steps: [
              '[끝내주는 파도오름] 이번에는 서쪽 줄 · 물 구슬 여덟(예시): 서쪽 줄을 비우고 두 열로 산개.',
              '[끝내주는 파도] 모두 10m 밀림: 같은 거리라 간격은 그대로.',
              '[물결 덮기] 여덟 원이 폭발: 겹치지 않은 채.'
            ],
            seq: [
              { s: '두 열로', cast: '끝내주는 파도오름', by: DB, mv: WS8, bm: { [DB]: { to: [-67, -106], leap: 1 } }, form: { [DB]: '탐8' }, uface: { [DB]: 180 }, mk: [] },
              { s: '넉백 + 돌진', cast: '끝내주는 파도', by: DB, bm: { [DB]: [[-67, -40], [-67, 84]] }, form: { [DB]: '탐8' }, uface: { [DB]: 180 }, kb: { dir: 180, d: 50, arrow: true, t: 0.1 } },
              { s: '산개 폭발', cast: '물결 덮기', by: DB, form: { [DB]: '구슬8' }, uface: { [DB]: 45 }, hits: { n: 1, on: R8 }, mk: R8, mkc: SKY }
            ],
            roles: [['왼쪽 열 1', ''], ['오른쪽 열 1', ''], ['왼쪽 열 3', ''], ['오른쪽 열 3', ''], ['왼쪽 열 2', ''], ['오른쪽 열 2', ''], ['왼쪽 열 4', ''], ['오른쪽 열 4', '']],
            kp: ['구슬 여덟 = 산개'] },

          { h: '연속 / 반전 뛰어돌기 = 옆으로 / 그대로', en: 'Alley-oop Double-Dip · Reverse Alley-oop', cast: '연속 뛰어돌기',
            d: [...D0(UB([-67, 84], { md: '구슬8' })), ...EIGHT(0, 30, 1, 'warn'), ...EIGHT(0, 30, 2, 'bad', 2).map((z, i) => S(z, { ok: [Object.entries(DIR8).find(([, a]) => a === 45 * i)[0]] })), ...DL(EIGHT(0, 30, 3, 'bad', 3)), ...DL(EIGHT(1, 15, 4, 'bad', 4))],
            cap: '모두에게 저마다 30도 부채꼴 → 보스 히트박스 선에서 여덟 방향으로 산개: T1 앞 · T2 뒤 · H1 왼쪽 · H2 오른쪽 · 원딜 앞 대각 · 근딜 뒤 대각 · 두 번째는 시전 이름으로: 연속 = 같은 곳에 또 → 사이로 이동 / 반전 = 사이에 → 그대로',
            start: 0,
            steps: [
              '[시전 이름 확인] T1이 보스를 북쪽 바깥으로 보게 하고 여덟 방향으로 산개: 연속인지 반전인지 읽음.',
              '[첫 번째] 저마다에게 30도 부채꼴: 연속이든 반전이든 똑같이 맞음.',
              '[연속 뛰어돌기] 같은 자리에 한 번 더: 옆 부채꼴과의 사이로 옮김.',
              '[반전 뛰어돌기] 반전이었다면 사이사이에 터짐: 첫 번째를 맞은 자리에 그대로 섬.'
            ],
            seq: [
              { s: '여덟 방향', cast: '연속 뛰어돌기', by: DB, mv: RND(0, 32), bm: { [DB]: { to: C0, leap: 1 } }, uface: { [DB]: null }, face: 'T1', mk: R8, mkc: SKY },
              { s: '첫 번째', cast: '연속 뛰어돌기', by: DB, face: 'T1', hits: { n: 1, on: R8 }, mk: R8, mkc: SKY },
              { s: '연속이면', cast: '연속 뛰어돌기', by: DB, mv: RND(22.5, 32), face: 0, mk: [] },
              { s: '반전이면', cast: '반전 뛰어돌기', by: DB, mv: RND(0, 32), face: 0 }
            ],
            roles: [['앞', ''], ['뒤', ''], ['왼쪽', ''], ['오른쪽', ''], ['왼쪽 뒤', ''], ['오른쪽 뒤', ''], ['왼쪽 앞', ''], ['오른쪽 앞', '']],
            kp: ['연속 이동 · 반전 그대로'] },

          { h: '딥 임팩트 = 가장 먼 탱커 강공격 + 넉백 → 투지', en: 'Deep Impact → Divers\' Dare', cast: '딥 임팩트',
            d: [...D0(UB(), UR([0, -84], { sq: 3 })), TE('T2', DB, DIMP.T2, C0, 1, 2, TBC), ON('T2', DIMP.T2, 30, 1, 'warn', 1, { ok: ['T2'], c: TBC }), ZC(DIMP.T2, 30, 2, 'bad', 2, { ok: ['T2'], c: TBC })],
            cap: '보스에서 가장 먼 사람에게 반지름 6m 강공격 + 넉백 10m → T2가 보스 뒤 멀리, 나머지 일곱은 보스 앞 히트박스 선 · 밀려도 무대 안에 남을 거리를 둠',
            start: 0,
            steps: [
              '[딥 임팩트] 가장 먼 사람을 노림: T2 혼자 보스 뒤쪽 멀리, 나머지 일곱은 보스 앞에 모임.',
              '[딥 임팩트] T2에게 강공격: 생존기로 버티고 남쪽으로 10m 밀려남.',
              '[끓어오르는 투지] 전체 피해: 이어서 레드 핫이 돌아와 두 보스와 싸움.'
            ],
            seq: [
              { s: '가장 멀리', cast: '딥 임팩트', by: DB, mv: DIMP, uface: { [DB]: null }, face: 'T1', mk: ['T2'], mkc: TBC },
              { s: '강공격 + 넉백', cast: '딥 임팩트', by: DB, face: 'T2', hits: { n: 1, on: ['T2'] }, kb: { from: C0, d: 50, who: ['T2'], arrow: true }, mk: ['T2'], mkc: TBC },
              { s: '전체', cast: '끓어오르는 투지', by: DB, mv: S(LEFT, RIGHT), bm: { [DB]: [-27, 0], [RH]: { to: [27, 0], leap: 1 } }, tg: TG2(EVE, ODD), face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['보스 앞', ''], ['보스 뒤 멀리', '생존기'], ['보스 앞', '광역 치유'], ['보스 앞', '광역 치유'], ['보스 앞', ''], ['보스 앞', ''], ['보스 앞', ''], ['보스 앞', '']],
            kp: ['가장 먼 탱커'] },

          { h: '익스트림 스펙터클 = 북쪽 끝 → 전체 ×7', en: 'Xtreme Spectacular', cast: '익스트림 스펙터클',
            d: [...D0(UR([27, 0]), UB([-27, 0])), BQ([-100, 0], [100, 0], 180, 1, 'warn', 1, { c: PUR }), BQ([-100, 0], [100, 0], 180, 2, 'bad', 2, { c: PUR })],
            cap: '무대 가운데 가로선에서 멀수록 덜 아픔 → 모두 북쪽 벽 끝(12시)에 모여 여럿이 받는 경감을 씀 → 이어서 전체 피해가 빠르게 여섯 번, 마지막에 크게 한 번',
            start: 0,
            steps: [
              '[익스트림 스펙터클] 두 보스가 가운데에서 힘을 모음: 모두 북쪽 벽 끝으로.',
              '[익스트림 스펙터클] 가운데 가로선에서 큰 폭발: 벽 끝이라 버팀.',
              '[익스트림 스펙터클] 전체 피해 여섯 번 뒤 마지막 한 번이 가장 큼: 경감과 광역 치유를 이어 씀.'
            ],
            seq: [
              { s: '북쪽 끝으로', cast: '익스트림 스펙터클', by: RH, mv: LINE8, bm: { [RH]: [13, 0], [DB]: [-13, 0] }, face: 0, mk: [] },
              { s: '가운데 선', cast: '익스트림 스펙터클', by: DB, face: 0, tint: FLASH },
              { s: '전체 ×7', cast: '익스트림 스펙터클', by: RH, mv: S(LEFT, RIGHT), bm: { [RH]: [27, 0], [DB]: [-27, 0] }, tint: FLASH }
            ],
            roles: [['북쪽 끝', '공생기'], ['북쪽 끝', '공생기'], ['북쪽 끝', '광역 치유'], ['북쪽 끝', '광역 치유'], ['북쪽 끝', '경감'], ['북쪽 끝', '경감'], ['북쪽 끝', '경감'], ['북쪽 끝', '경감']],
            kp: ['북쪽 벽 끝'] }
        ] },

      { id: 'ar10s2', name: '공중 기술 1', color: ORA,
        wake: '형제애로 두 보스의 체력이 같아짐 · 홀수조 = 딥 블루(북서에서 출발) · 짝수조 = 레드 핫(남동에서 출발) · 보드 모양이 곧 공격.',
        cards: [
          { h: '위쪽 보드 = 가장 가까운 한 명에게 탱커 강공격', en: 'Insane Air: Vertical Blast · Vertical Plunge', cast: '광란의 공중 기술',
            d: [...D0(UR([27, 0]), UB([-27, 0])), AW([-46, -65], [-18, -65], 1, 1, WAT), AW([18, -65], [48, -65], 1, 1, WAT), AW([65, -48], [65, -18], 1, 1, WAT), AW([46, 65], [18, 65], 1, 1, RED), AW([-18, 65], [-48, 65], 1, 1, RED), AW([-65, 48], [-65, 18], 1, 1, RED), BRD(WB, '위', B1[0], 2, 3), BRD(FB, '위', R1[0], 2, 3), ON('T1', TBN.T1, 30, 2, 'warn', 2, { ok: ['T1'], c: TBC }), ON('T2', TBS.T2, 30, 2, 'warn', 2, { ok: ['T2'], c: TBC }), ON('T1', TBN.T1, 30, 3, 'bad', 3, { ok: ['T1'], c: TBC }), ON('T2', TBS.T2, 30, 3, 'bad', 3, { ok: ['T2'], c: TBC })],
            cap: '두 보스가 마주 보는 모서리에서 출발해 시계 방향으로 네 번 옮김(마지막은 한 명만 가운데) · 갈 자리에 보드가 먼저 나타남: 위로 솟음 = 탱커 강공격 6m / 파도에 걸침 = 넷이 나눠 맞기 / 낮게 누움 = 네 명 산개 · 순서는 무작위(위쪽은 한 번)',
            start: 0,
            steps: [
              '[광란의 공중 기술] 딥 블루 북서쪽 · 레드 핫 남동쪽 모서리로: 홀수조와 짝수조가 제 보스를 따라감.',
              '[수직타기] 보드가 위로 솟아 있으면 탱커 혼자 보드 바로 밑: 나머지 셋은 6m 넘게 떨어짐.',
              '[수직타기] 보스가 보드로 뛰어 강공격: 불 쪽 맞은 자리에는 불바다가 남음.'
            ],
            seq: [
              { s: '모서리로', cast: '광란의 공중 기술', by: DB, mv: S(NW0, SE0), bm: { [DB]: { to: [-65, -65], leap: 1 }, [RH]: { to: [65, 65], leap: 1 } }, form: RIDE, uface: { [DB]: 90, [RH]: 270 }, tg: TG2(EVE, ODD), mk: [] },
              { s: '위쪽 보드', cast: '광란의 공중 기술', by: RH, mv: S(TBN, TBS), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '강공격', cast: '물결 수직타기', by: DB, bm: BMV(0), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['물 보드 밑', '생존기'], ['불 보드 밑', '생존기'], ['떨어지기', '탱커 회복'], ['떨어지기', '탱커 회복'], ['떨어지기', ''], ['떨어지기', ''], ['떨어지기', ''], ['떨어지기', '']],
            kp: ['위 = 탱커 혼자'] },

          { h: '가운데 보드 = 넷이 모이기 / 아래쪽 보드 = 넷 산개', en: 'Insane Air: Re-entry Blast · Plunge / Blasting · Plunging Snap', cast: '광란의 공중 기술',
            d: [...D0(UR(R1[0], { md: '탐' }), UB(B1[0], { md: '탐' })), ...FP([TBS.T2], 30, 0), BRD(WB, '가운데', B1[1], 1, 2), BRD(FB, '가운데', R1[1], 1, 2), CN(B1[1], 45, 45, 1, 'buf', 1, { c: SKY }), CN(R1[1], 225, 45, 1, 'buf', 1, { c: ORA }), CN(B1[1], 45, 45, 2, 'buf', 2, { c: SKY }), CN(R1[1], 225, 45, 2, 'buf', 2, { c: ORA }), FC(R1[1], 225, 45, 3),
              BRD(WB, '아래', B1[2], 3, 9, 1), BRD(FB, '아래', R1[2], 3, 9, 1), ...AIM(B1[2], FAN(B1[2], 90, ['D1', 'T1', 'H1', 'D3']), 45, 4, 'bad', 4, { c: WAT }), ...AIM(R1[2], FAN(R1[2], 270, ['D2', 'T2', 'H2', 'D4']), 45, 4, 'bad', 4, { c: RED })],
            cap: '파도에 걸친 보드 = 가장 가까운 한 명 쪽 45도를 넷이 나눠 맞음 → 보드 바깥 모서리 쪽에 한 덩어리 · 낮게 누운 보드 = 가까운 네 명에게 저마다 45도 → 보드 바깥으로 부채처럼, 보스가 온 쪽부터 근딜 · 탱커 · 힐러 · 원딜 · 불바다가 다음 길을 막지 않게 늘 바깥으로',
            start: 0,
            steps: [
              '[오르내리기] 보드가 파도에 걸쳐 있으면 넷이 한 덩어리: 보드 너머 모서리 쪽으로 모임.',
              '[오르내리기] 보스가 뛰어 45도 부채꼴: 넷이 나눠 맞음.',
              '[급선회] 보드가 낮게 누워 있으면 산개: 보드 너머 벽 쪽으로 부채처럼 넷이 벌려 섬.',
              '[급선회] 네 명에게 저마다 45도 부채꼴: 서로의 부채꼴을 밟지 않은 채.'
            ],
            seq: [
              { s: '가운데 보드', cast: '광란의 공중 기술', by: DB, mv: S(PACK(B1[1], 45, ['T1', 'D1', 'H1', 'D3']), PACK(R1[1], 225, ['T2', 'D2', 'H2', 'D4'])), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, mk: [] },
              { s: '나눠 맞기', cast: '물결 오르내리기', by: DB, bm: BMV(1), form: RIDE, uface: { [DB]: 45, [RH]: 225 }, hits: { n: 1, on: R8 } },
              { s: '아래쪽 보드', cast: '광란의 공중 기술', by: RH, mv: S(FAN(B1[2], 90, ['D1', 'T1', 'H1', 'D3']), FAN(R1[2], 270, ['D2', 'T2', 'H2', 'D4'])), form: RIDE, uface: { [DB]: 180, [RH]: 0 } },
              { s: '산개', cast: '불꽃 급선회', by: RH, bm: BMV(2), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, hits: { n: 1, on: R8 } }
            ],
            roles: [['산개 2번째', ''], ['산개 2번째', ''], ['산개 3번째', '광역 치유'], ['산개 3번째', '광역 치유'], ['산개 1번째', ''], ['산개 1번째', ''], ['산개 4번째', ''], ['산개 4번째', '']],
            kp: ['가운데 모이기 · 아래 산개'] },

          { h: '네 번째 보드 = 한 보스만 가운데 → 투지', en: 'Insane Air (4th) → Divers\' Dare', cast: '광란의 공중 기술',
            d: [...D0(UR(R1[2], { md: '탐' }), UB(B1[2], { md: '탐' })), ...FP([TBS.T2], 30, 0, 3), FC(R1[1], 225, 45, 0, 3), ...[228, 256, 284, 312].map(a => FC(R1[2], a, 45, 0, 3)), BRD(WB, '아래', B1[3], 1, 2), BRD(FB, '가운데', R1[3], 1, 2), CN(R1[3], 315, 45, 1, 'buf', 1, { c: ORA }), CN(R1[3], 315, 45, 2, 'buf', 2, { c: ORA }), ...AIM(B1[3], FAN(B1[3], 90, ['D1', 'T1', 'H1', 'D3']), 45, 2, 'bad', 2, { c: WAT })],
            cap: '넷째는 한 보스만 무대 가운데(예시 딥 블루) · 가운데로 오는 조는 불바다가 없는 쪽으로 유도 → 물결이 불바다에 닿으면 증기 구슬이 생겨 반지름 9m 폭발 · 끝나면 끓어오르는 투지로 불이 꺼짐',
            start: 0,
            steps: [
              '[광란의 공중 기술] 딥 블루 보드는 가운데 · 레드 핫 보드는 북서쪽(예시): 홀수조는 동쪽을 보고 산개, 짝수조는 모서리에 모임.',
              '[급선회 · 오르내리기] 두 공격이 동시에 터짐: 물결이 서쪽 불바다에 닿지 않게.',
              '[끓어오르는 투지] 두 보스가 함께 전체 피해: 불이 모두 꺼지고 가운데로 돌아옴.'
            ],
            seq: [
              { s: '넷째 보드', cast: '광란의 공중 기술', by: DB, mv: S(FAN(B1[3], 90, ['D1', 'T1', 'H1', 'D3']), PACK(R1[3], 315, ['T2', 'D2', 'H2', 'D4'])), form: RIDE, uface: { [DB]: 270, [RH]: 0 }, mk: [] },
              { s: '폭발', cast: '물결 급선회', by: DB, bm: BMV(3), form: RIDE, uface: { [DB]: 90, [RH]: 315 }, hits: { n: 1, on: R8 } },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(LEFT, RIGHT), bm: { [DB]: { to: [-27, 0], leap: 1 }, [RH]: { to: [27, 0], leap: 1 } }, uface: { [DB]: null, [RH]: null }, face: 0, tint: FLASH }
            ],
            roles: [['동쪽으로 산개', ''], ['모서리에 모이기', ''], ['동쪽으로 산개', '광역 치유'], ['모서리에 모이기', '광역 치유'], ['동쪽으로 산개', ''], ['모서리에 모이기', ''], ['동쪽으로 산개', ''], ['모서리에 모이기', '']],
            kp: ['불 없는 쪽으로'] }
        ] },

      { id: 'ar10s3', name: '선점', color: PUR,
        wake: '불꽃 선점 = 레드 핫의 대상 · 물결 선점 = 딥 블루의 대상 → 내 색 보스의 기술만 처리(공격은 두 보스 모두 가능) · 그림 예시: 홀수조 = 물, 짝수조 = 불.',
        cards: [
          { h: '선점 + 불꽃 뛰어돌기 · 연속 / 반전 뛰어돌기', en: 'Firesnaking · Watersnaking → Alley-oop Inferno + Double-Dip / Reverse', cast: '불꽃 선점',
            d: [...D0(UR([27, 0]), UB([-27, 0])), ...EVE.map(r => TE(r, RH, RIGHT[r], [27, 0], 1, 2, RED)), ...ODD.map(r => TE(r, DB, LEFT[r], [-27, 0], 1, 2, SKY)), ...EVE.map(r => ON(r, FEA[r], 25, 2, 'warn', 2, { ok: [r], c: ORA })), ...AIM(BWW, WCN, 30, 2, 'warn', 2, { c: WAT }), ...EVE.map(r => ON(r, FEA[r], 25, 3, 'bad', 3, { ok: [r], c: ORA })), ...AIM(BWW, WCN, 30, 3, 'bad', 3, { c: WAT }), ...FP(FEP, 25, 4), ...Object.values(WCN).map(p => CN(BWW, ang(p, BWW), 30, 4, 'bad', 4, { c: WAT, dl: 0.5 }))],
            cap: '보스에게 가까운 네 명씩 같은 색 → 홀수조 서쪽 · 짝수조 동쪽(색은 무작위, 바뀌면 보스를 바꿔 맡음) · 불 넷 = 동쪽에 불바다 넷을 모아 놓기 · 물 넷 = 벽에 붙은 딥 블루에게서 30도 부채꼴, 좁은 쪽 탱커 · 근딜 / 넓은 쪽 힐러 · 원딜 → 첫 타 뒤 무대 안쪽으로 나오면 연속이든 반전이든 무사',
            start: 0,
            steps: [
              '[불꽃 선점 · 물결 선점] 전체 피해와 함께 가까운 네 명씩 같은 색: 홀수조 서쪽 · 짝수조 동쪽.',
              '[자리 잡기] 색대로 갈라짐: 불 넷은 동쪽에 네모꼴로 산개, 물 넷은 북서쪽 벽의 딥 블루에게 붙어 위아래로 갈라섬.',
              '[첫 번째] 불 원 넷과 물 부채꼴 넷이 동시에 터짐: 저마다 제 것만 맞음.',
              '[두 번째] 물 넷은 벽에서 안쪽으로 똑바로 빠져나옴: 같은 자리 · 사이 어느 쪽이 터져도 닿지 않음.'
            ],
            seq: [
              { s: '색 받기', cast: '불꽃 선점', by: RH, mv: S(LEFT, RIGHT), tint: FLASH, face: 0, tg: TG2(EVE, ODD), ...MK(MKC(EVE, ODD)) },
              { s: '자리 잡기', cast: '연속 뛰어돌기', by: DB, mv: S(WCN, FEA), bm: { [DB]: { to: BWW, leap: 1 }, [RH]: { to: [79, -1], leap: 1 } }, uface: { [DB]: 90, [RH]: 270 }, ...MK(MKC(EVE, ODD)) },
              { s: '첫 번째', cast: '불꽃 뛰어돌기', by: RH, uface: { [DB]: 90, [RH]: 270 }, hits: { n: 1, on: R8 }, ...MK(MKC(EVE, ODD)) },
              { s: '두 번째', cast: '연속 뛰어돌기', by: DB, mv: { T1: [-46, -58], D1: [-57, -52], H1: [-46, -45], D3: [-34, -51], T2: [6, -8], D2: [14, -24], H2: [22, -6], D4: [28, -20] }, uface: { [DB]: 90, [RH]: 270 }, ...MK(MKC(EVE, ODD)) }
            ],
            roles: [['물: 좁은 쪽', ''], ['불: 안쪽 남', ''], ['물: 넓은 쪽', ''], ['불: 바깥 남', ''], ['물: 벽에 붙기', ''], ['불: 안쪽 북', ''], ['물: 벽에 붙기', ''], ['불: 바깥 북', '']],
            kp: ['불은 동쪽에 모으기'] },

          { h: '핫 임팩트 무적 → 보드 꺾기 + 산개 · 나눠 맞기', en: 'Hot Impact → Deep Varial + Alley-oop Inferno + Awesome Slab', cast: '핫 임팩트',
            d: [...D0(UR([79, -1]), UB(BWW)), ...FP(FEP, 25, 0), WV(180, 1, 9, { md: '낮음' }), ON('T2', [28, 0], 30, 1, 'bad', 1, { ok: ['T2'], c: TBC }), SV(0, 2, 4), CN([0, -100], 180, 120, 2, 'warn'), CN([0, -100], 180, 120, 3), ...EVE.map(r => ON(r, FNW[r], 25, 3, 'warn', 3, { ok: [r], c: ORA })), ...EVE.map(r => ON(r, FNW[r], 25, 4, 'bad', 4, { ok: [r], c: ORA })), ON('H1', [54, -91], 30, 4, 'buf', 4, { c: GRN }), ...FP(FNP, 25, 5), ...ORB(FEP, 4, 5), ...STEAM(FEP, 5)],
            cap: '핫 임팩트 = 불 탱커가 무적기로 혼자 · 물의 벽(예시 남쪽)을 먼저 봐 두면 보드 꺾기는 늘 그 반대 벽 → 벽 양쪽 모서리: 불바다가 있는 쪽에 물 넷, 반대쪽에 불 넷 산개 · 작은 파도 위 물 구슬 하나 = 물 넷이 나눠 맞기 / 넷 = 물 넷 산개 · 물에 닿은 불바다는 증기 폭발',
            start: 0,
            steps: [
              '[핫 임팩트] 불 탱커(예시 T2)가 무적기로 혼자 맞음: 나머지는 서쪽에서 물의 벽이 남쪽(예시)인 것을 봐 둠.',
              '[물결 보드 꺾기] 딥 블루가 파도 반대쪽 북쪽 벽으로: 물 넷은 불바다가 있는 북동쪽, 불 넷은 북서쪽 모서리.',
              '[물결 보드 꺾기] 120도 부채꼴: 모서리에서 무사 · 불 넷은 바로 서로 벌림.',
              '[뛰어돌기 + 뒤덮기] 불 넷은 산개해 저마다 원: 물 넷은 구슬이 하나라 모여서 나눠 맞음(넷이면 산개).',
              '[물불 폭발] 부채꼴이 닿은 동쪽 불바다에서 증기 구슬이 폭발: 벽에 붙어 있으면 무사.'
            ],
            seq: [
              { s: '무적기', cast: '핫 임팩트', by: RH, mv: { T2: [28, 0], T1: [-20, -12], D1: [-30, -4], H1: [-30, -18], D3: [-40, -10], D2: [-20, 8], H2: [-30, 14], D4: [-40, 6] }, bm: { [RH]: { to: [8, 0], leap: 1 }, [DB]: { to: [-8, -34], leap: 1 } }, uface: { [DB]: 180, [RH]: 90 }, hits: { n: 1, on: ['T2'] }, mk: ['T2'], mkc: TBC },
              { s: '모서리로', cast: '물결 보드 꺾기', by: DB, mv: { H1: [54, -91], T1: [42, -92], D1: [66, -92], D3: [56, -79], T2: [-30, -92], D2: [-51, -92], H2: [-90, -92], D4: [-90, -68] }, form: { [DB]: '구슬1' }, uface: { [DB]: 0, [RH]: null }, ...MK(MKC(EVE, ODD)) },
              { s: '부채꼴', cast: '물결 보드 꺾기', by: DB, mv: FNW, bm: { [DB]: { to: [0, -106], leap: 1 } }, form: { [DB]: '탐1' }, uface: { [DB]: 180 }, ...MK(MKC(EVE, ODD)) },
              { s: '산개 · 쉐어', cast: '불꽃 뛰어돌기', by: RH, form: { [DB]: '탐1' }, uface: { [DB]: 180 }, hits: { n: 1, on: R8 }, ...MK(MKC(EVE, ODD)) },
              { s: '증기 폭발', cast: '물불 폭발', by: ST, mv: { T2: [-25, -65], D2: [-46, -62], H2: [-66, -70], D4: [-60, -48] }, uface: { [DB]: 180 }, ...MK(MKC(EVE, ODD)) }
            ],
            roles: [['물: 북동쪽', ''], ['불: 북서쪽', '무적기'], ['물: 북동쪽', '쉐어 대상(예시)'], ['불: 북서쪽', ''], ['물: 북동쪽', ''], ['불: 북서쪽', ''], ['물: 북동쪽', ''], ['불: 북서쪽', '']],
            kp: ['파도 반대쪽 벽'] },

          { h: '불꽃 공중회전 ×4 = 탱커 → 힐러 → 근딜 → 원딜', en: 'Hot Aerial ×4', cast: '불꽃 공중회전',
            d: [...D0(UR([8, 0]), UB([0, -106])), ...FP(FEP, 25, 0), ...FP(FNP, 25, 0), WV(180, 0, 9, { md: '낮음' }), ...HAJ.flatMap(([r, p], i) => [ON(r, p, 30, i + 2, 'bad', i + 2, { ok: [r], c: ORA }), ...(i < 3 ? FP([p], 30, i + 3) : [])])],
            cap: '레드 핫이 가장 먼 불 디버프에게 뛰어 반지름 6m(맞으면 불속성 저항 감소 → 두 번 맞지 않게) · 탱커 북서쪽 → 힐러 남동쪽 → 근딜 북서쪽 → 원딜 남동쪽: 양 끝을 오가며 한 명씩 가장 멀리 → 맞은 자리는 불바다 · 물 넷은 가운데에서 다음 파도를 준비',
            start: 0,
            steps: [
              '[불꽃 공중회전] 레드 핫이 가운데로: 불 탱커(T2)가 북서쪽 불바다 곁에서 가장 멀리 섬.',
              '[불꽃 공중회전] 첫 점프는 탱커: 불 힐러(H2)는 반대쪽 남동쪽에서 기다림.',
              '[불꽃 공중회전] 둘째는 힐러: 맞은 탱커는 빠지고 근딜(D2)이 첫 자리 옆으로.',
              '[불꽃 공중회전] 셋째는 근딜: 힐러는 빠지고 원딜(D4)이 남동쪽 끝으로.',
              '[불꽃 공중회전] 넷째는 원딜: 불바다가 북서쪽과 동쪽에만 쌓임.'
            ],
            seq: [
              { s: '탱커 자리', cast: '불꽃 공중회전', by: RH, mv: { T2: HAJ[0][1], H2: [40, 58], D2: [-10, -30], D4: [-24, -24], H1: [-14, 22], T1: [14, 20], D1: [0, 30], D3: [-14, 38] }, bm: { [RH]: { to: C0, leap: 1 }, [DB]: { to: [0, 84], leap: 1 } }, form: {}, uface: { [DB]: 0 }, ...MK(MKC(EVE, ODD)) },
              { s: '1 탱커', cast: '불꽃 공중회전', by: RH, mv: { H2: HAJ[1][1] }, bm: { [RH]: { to: [-52, -50], leap: 1 } }, uface: { [DB]: 0 }, hits: { n: 1, on: ['T2'] }, ...MK(MKC(EVE, ODD)) },
              { s: '2 힐러', cast: '불꽃 공중회전', by: RH, mv: { T2: [-22, -14], D2: HAJ[2][1] }, bm: { [RH]: { to: [63, 45], leap: 1 } }, uface: { [DB]: 0 }, hits: { n: 1, on: ['H2'] }, ...MK(MKC(EVE, ODD)) },
              { s: '3 근딜', cast: '불꽃 공중회전', by: RH, mv: { H2: [34, 40], D4: HAJ[3][1] }, bm: { [RH]: { to: [-24, -48], leap: 1 } }, uface: { [DB]: 0 }, hits: { n: 1, on: ['D2'] }, ...MK(MKC(EVE, ODD)) },
              { s: '4 원딜', cast: '불꽃 공중회전', by: RH, mv: { D2: [-8, -14] }, bm: { [RH]: { to: [61, 84], leap: 1 } }, uface: { [DB]: 0 }, hits: { n: 1, on: ['D4'] }, ...MK(MKC(EVE, ODD)) }
            ],
            roles: [['물: 가운데', ''], ['불: 첫째 북서쪽', '방어 기술'], ['물: 가운데', '회복'], ['불: 둘째 남동쪽', ''], ['물: 가운데', ''], ['불: 셋째 북서쪽', ''], ['물: 가운데', ''], ['불: 넷째 남동쪽', '']],
            kp: ['양 끝에서 한 명씩'] },

          { h: '넉백 버티기 → 되돌기 330도 → 딥 임팩트 → 투지', en: 'Sick Swell → Cutback Blaze → Deep Impact → Divers\' Dare', cast: '끝내주는 파도',
            d: [...D0(UR([61, 84]), UB([0, 84])), ...FP(FEP, 25, 0, 6), ...FP(FNP, 25, 0, 6), ...FP(HAJ.map(q => q[1]), 30, 0, 6), WV(180, 0, 3, { md: '낮음' }), LANE(0, 1, 'warn'), LANE(0, 2), ON('H1', KW.H1, 30, 3, 'buf', 3, { c: GRN }), CN(C0, 46, 330, 3, 'warn', 3, { c: ORA }), FC(C0, 46, 330, 4, 6, { dl: 0.5 }), ON('T1', KW2.T1, 30, 5, 'bad', 5, { ok: ['T1'], c: TBC })],
            cap: '물 탱커를 뺀 일곱은 거리 유지 · 넉백 방지로 버팀(물 탱커는 아껴 딥 임팩트에 씀) · 돌진 뒤 물 넷은 구슬 하나면 모이고 넷이면 산개 · 불 넷은 가운데에서 북동쪽에 서서 330도를 유도 → 남서쪽 모서리가 남음 · 딥 임팩트 = 물 탱커가 무적기 + 거리 유지로 가장 멀리',
            start: 0,
            steps: [
              '[끝내주는 파도] 딥 블루가 남쪽 파도의 가운데 줄로: 모두 서쪽으로 비키고 물 탱커(T1)는 조금 남쪽.',
              '[끝내주는 파도] 가운데 줄은 돌진: 일곱은 버티고 T1만 북쪽으로 10m 밀림.',
              '[물결 뒤덮기 + 되돌기] 물 넷은 서쪽에서 모여 나눠 맞음: 불 넷은 가운데 레드 핫의 북동쪽에서 330도를 유도.',
              '[불꽃 되돌기] 330도 불길: 모두 남서쪽 30도 틈으로 들어감.',
              '[딥 임팩트] T1이 틈을 따라 모서리 쪽 가장 멀리: 나머지 일곱은 레드 핫 곁에 남음.',
              '[끓어오르는 투지] 두 보스의 전체 피해: 불이 꺼지고 디버프도 끝남.'
            ],
            seq: [
              { s: '서쪽으로', cast: '끝내주는 파도오름', by: DB, mv: KW0, bm: { [DB]: { to: [0, 106], leap: 1 }, [RH]: { to: C0, leap: 1 } }, form: { [DB]: '탐1' }, uface: { [DB]: 0 }, ...MK(MKC(EVE, ODD)) },
              { s: '버티기', cast: '끝내주는 파도', by: DB, bm: { [DB]: [[0, 40], [0, -84]] }, form: { [DB]: '탐1' }, uface: { [DB]: 0 }, kb: { dir: 0, d: 50, arrow: true, resist: ['H1', 'D1', 'D3', 'T2', 'H2', 'D2', 'D4'] }, ...MK(MKC(EVE, ODD)) },
              { s: '쉐어 + 유도', cast: '물결 뒤덮기', by: DB, mv: S(KW, KF), form: { [DB]: '구슬1' }, uface: { [DB]: 180, [RH]: 45 }, hits: { n: 1, on: ODD }, ...MK(MKC(EVE, ODD)) },
              { s: '남서쪽 틈', cast: '불꽃 되돌기', by: RH, mv: KW1, uface: { [DB]: 180, [RH]: 45 }, ...MK(MKC(EVE, ODD)) },
              { s: '딥 임팩트', cast: '딥 임팩트', by: DB, mv: KW2, uface: { [DB]: 'T1', [RH]: 45 }, hits: { n: 1, on: ['T1'] }, mk: ['T1'], mkc: TBC },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(LEFT, RIGHT), bm: { [DB]: { to: [-27, 0], leap: 1 }, [RH]: [27, 0] }, uface: { [DB]: null, [RH]: null }, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['물: 가장 멀리', '무적기 + 거리 유지'], ['불: 북동쪽 유도', ''], ['물: 서쪽', '광역 치유'], ['불: 북동쪽 유도', '광역 치유'], ['물: 서쪽', ''], ['불: 북동쪽 유도', ''], ['물: 서쪽', ''], ['불: 북동쪽 유도', '']],
            kp: ['남서쪽 모서리'] }
        ] },

      { id: 'ar10s4', name: '물 감옥', color: BUC,
        wake: '수중 감옥 동안 무대가 반지름 20m 원으로 바뀜 · 갇힌 두 힐러가 풀려날 때까지 여섯 번의 돌진을 여섯 명이 나눠 받음.',
        cards: [
          { h: '물결 공중회전 = 두 힐러 탑 → 수중 감옥', en: 'Deep Aerial → Watery Grave', cast: '물결 공중회전',
            d: [...D0(UR([27, 0]), UB([-27, 0])), ZC(C0, 30, 1, 'buf', 1, { c: SKY }), ZC(C0, 30, 2, 'buf', 2, { c: SKY }), RIM(3), { b: BU, xy: C0, r: 9, c: BUC, sq: 3, pop: 1, small: 1 }, XW(XB[0], XT[0], 0, 3, 'warn', 3, WAT), XW(XR[0], XT[1], 0, 3, 'warn', 3, ORA), TE('D1', DB, XT[0], XB[0], 3, 5, SKY), TE('D2', RH, XT[1], XR[0], 3, 5, RED), XW(XB[0], XT[0], 'D1', 4, 'bad', 4, WAT), XW(XR[0], XT[1], 'D2', 4, 'bad', 4, RED)],
            cap: '가운데 탑에 두 명(두 힐러) → 수중 감옥에 갇힘 · 보스 둘이 벽 끝으로 나가 갇히지 않은 여섯 중 두 명에게 줄: 폭 8m 돌진(30m 넘게 늘려야 버팀) → 불 줄은 감옥을 지나야 하고(감옥 체력 15%씩 깎임) 물 줄은 절대 지나면 안 됨(감옥이 단단해져 전멸)',
            start: 0,
            steps: [
              '[물결 공중회전] 가운데에 2인 탑: 두 힐러가 들어가고 나머지는 밖으로.',
              '[물결 공중회전] 딥 블루가 탑으로 뛰어내림: 두 힐러가 물 감옥에 갇힘.',
              '[익스트림 웨이브] 무대가 원으로 바뀌고 줄 둘: 물(예시 D1)은 딥 블루 반대편 직선 · 불(예시 D2)은 감옥 너머 C징.',
              '[익스트림 웨이브] 불 돌진만 감옥을 지나감 → 물불 작렬 전체 피해: 줄 없는 네 명은 동쪽.'
            ],
            seq: [
              { s: '두 힐러 탑', cast: '물결 공중회전', by: DB, mv: { H1: [-9, 0], H2: [9, 0], T1: [-34, -34], T2: [34, -34], D1: [-40, 24], D2: [40, 24], D3: [-18, 48], D4: [18, 48] }, bm: { [DB]: [-52, 0], [RH]: [52, 0] }, face: 0, mk: [] },
              { s: '감옥', cast: '물결 공중회전', by: DB, bm: { [DB]: { to: [0, -20], leap: 1 } }, hits: { n: 1, on: ['H1', 'H2'] } },
              { s: '줄 늘리기', cast: '익스트림 웨이브', by: RH, mv: { D1: XT[0], D2: XT[1], T1: [68, -20], T2: [82, -10], D3: [62, 4], D4: [78, 10] }, bm: { [DB]: { to: XB[0], leap: 1 }, [RH]: { to: XR[0], leap: 1 } }, form: RIDE, uface: { [DB]: 180, [RH]: 200 }, ...MK(MKC(['D2'], ['D1'])) },
              { s: '첫 돌진', cast: '익스트림 웨이브', by: RH, bm: { [DB]: XB[1], [RH]: XR[1] }, form: RIDE, uface: { [DB]: 0, [RH]: 0 }, hits: { n: 1, on: ['D1', 'D2'] }, tint: FLASH, ...MK(MKC(['D2'], ['D1'])) }
            ],
            roles: [['동쪽 대기', ''], ['동쪽 대기', ''], ['탑 → 감옥', ''], ['탑 → 감옥', ''], ['물 줄(예시)', '반대편 직선'], ['불 줄(예시)', 'C징'], ['동쪽 대기', ''], ['동쪽 대기', '']],
            kp: ['불만 감옥을 지나게'] },

          { h: '익스트림 웨이브 2 ~ 6번째 → 감옥 부수기 → 투지', en: 'Xtreme Wave ×5 → Divers\' Dare', cast: '익스트림 웨이브',
            d: [...D0(UR(XR[1], { md: '탐' }), UB(XB[1], { md: '탐' })), Object.assign(RIM(0), { env: 1, gq: 5 }), { b: BU, xy: C0, r: 9, c: BUC, gq: 5, out: 'fade', pop: 1, small: 1 }, TE('T1', DB, XN[0], XB[1], 1, 3, SKY), TE('T2', RH, XN[1], XR[1], 1, 3, RED), XW(XB[1], XN[0], 0, 1, 'warn', 1, WAT), XW(XR[1], XN[1], 0, 1, 'warn', 1, ORA), XW(XB[1], XN[0], 'T1', 2, 'bad', 2, WAT), XW(XR[1], XN[1], 'T2', 2, 'bad', 2, RED), TE('D3', DB, XS[0], XB[2], 3, 5, SKY), TE('D4', RH, XS[1], XR[2], 3, 5, RED), XW(XB[2], XS[0], 0, 3, 'warn', 3, WAT), XW(XR[2], XS[1], 0, 3, 'warn', 3, ORA), XW(XB[2], XS[0], 'D3', 4, 'bad', 4, WAT), XW(XR[2], XS[1], 'D4', 4, 'bad', 4, RED)],
            cap: '둘째부터 두 보스가 북 · 남 끝을 번갈아 오감 → 물 줄은 서쪽 세로 줄, 불 줄은 가운데 세로 줄로 늘 같은 길 · 줄 없는 네 명은 동쪽에 그대로 · 불 돌진 여섯 번이 감옥 체력의 90%, 나머지 10%는 직접 깎음 → 여섯 번째 뒤에도 남아 있으면 대파열로 전멸',
            start: 0,
            steps: [
              '[익스트림 웨이브] 이번에는 남쪽에서 출발: 물 줄(예시 T1)은 서쪽 줄 북쪽 끝 · 불 줄(예시 T2)은 가운데 줄 북쪽 끝.',
              '[익스트림 웨이브] 불 돌진이 감옥을 지나며 전체 피해: 동쪽은 안전.',
              '[익스트림 웨이브] 다음은 북쪽에서 출발: 새 줄 두 명(예시 D3 · D4)이 남쪽 끝으로.',
              '[익스트림 웨이브] 같은 길로 여섯 번째까지 되풀이: 틈틈이 감옥을 공격해 남은 체력을 깎음.',
              '[끓어오르는 투지] 감옥이 깨지고 무대가 네모로 돌아옴: 풀려난 힐러가 전체 피해를 회복.'
            ],
            seq: [
              { s: '북쪽 끝으로', cast: '익스트림 웨이브', by: DB, mv: { T1: XN[0], T2: XN[1], D1: [62, -22], D2: [78, -10] }, form: RIDE, uface: { [DB]: 0, [RH]: 0 }, tg: TGT(BU), ...MK(MKC(['T2'], ['T1'])) },
              { s: '둘째 돌진', cast: '물불 작렬', by: BU, bm: { [DB]: XB[2], [RH]: XR[2] }, form: RIDE, uface: { [DB]: 180, [RH]: 180 }, hits: { n: 1, on: ['T1', 'T2'] }, tint: FLASH, ...MK(MKC(['T2'], ['T1'])) },
              { s: '남쪽 끝으로', cast: '익스트림 웨이브', by: DB, mv: { D3: XS[0], D4: XS[1], T1: [62, 4], T2: [78, 10] }, form: RIDE, uface: { [DB]: 180, [RH]: 180 }, ...MK(MKC(['D4'], ['D3'])) },
              { s: '6번째까지', cast: '물불 작렬', by: BU, bm: { [DB]: XB[1], [RH]: XR[1] }, form: RIDE, uface: { [DB]: 0, [RH]: 0 }, hits: { n: 1, on: ['D3', 'D4'] }, tint: FLASH, ...MK(MKC(['D4'], ['D3'])) },
              { s: '감옥 파괴', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(LEFT, RIGHT), bm: { [DB]: { to: [-27, 0], leap: 1 }, [RH]: { to: [27, 0], leap: 1 } }, uface: { [DB]: null, [RH]: null }, tg: TG2(EVE, ODD), face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['줄 유도 · 감옥 공격', '생존기'], ['줄 유도 · 감옥 공격', '생존기'], ['감옥 안', ''], ['감옥 안', ''], ['줄 유도 · 감옥 공격', ''], ['줄 유도 · 감옥 공격', ''], ['줄 유도 · 감옥 공격', ''], ['줄 유도 · 감옥 공격', '']],
            kp: ['같은 길로 여섯 번'] }
        ] },

      { id: 'ar10s5', name: '분단', color: STC,
        wake: '가운데 세로 불바다가 무대를 반으로 나눔 · 홀수조 서쪽 / 짝수조 동쪽 → 연속 / 반전 두 번째 타나 증기 구슬에 맞으면 버티기 어려움.',
        cards: [
          { h: '불꽃 올라타기(가운데) → 뛰어돌기 = 반쪽 무대 산개', en: 'Flame Floater → Alley-oop Inferno', cast: '불꽃 올라타기',
            d: [...D0(UR([27, 0]), UB([-27, 0])), WV(270, 1, 9), BQ([0, -114], [0, 110], 40, 1, 'warn', 1, { c: ORA }), BQ([0, -114], [0, 110], 40, 2), FL([0, -114], [0, 110], 40, 3), ...R8.map(r => ON(r, DV8[r], 25, 3, 'warn', 3, { ok: [r], c: ORA })), ...R8.map(r => ON(r, DV8[r], 25, 4, 'bad', 4, { ok: [r], c: ORA }))],
            cap: '딥 블루가 동쪽 · 서쪽 한 곳(예시 서쪽)에 물의 벽을 준비 → 레드 핫이 가운데를 세로로 돌진해 폭 8m 불바다 → 저마다 반지름 5m 산개: 탱커 · 원딜 북쪽, 힐러 · 근딜 남쪽 벽에 붙음',
            start: 0,
            steps: [
              '[끝내주는 파도 + 올라타기] 물의 벽은 서쪽(예시) · 레드 핫은 북쪽 벽으로: 홀수조 D징 쪽, 짝수조 B징 쪽.',
              '[불꽃 올라타기] 가운데를 세로로 돌진: 폭 8m 라 양쪽으로 비켜서면 무사.',
              '[불꽃 뛰어돌기] 불바다로 무대가 반으로 갈림: 저마다 자기 쪽 벽에 붙어 산개.',
              '[불꽃 뛰어돌기] 여덟 원이 폭발: 불바다가 양쪽 벽에만 남음.'
            ],
            seq: [
              { s: '반으로', cast: '불꽃 올라타기', by: RH, mv: { T1: [-44, -14], D3: [-58, -18], H1: [-58, 14], D1: [-44, 14], T2: [44, -14], D4: [58, -18], H2: [58, 14], D2: [44, 14] }, bm: { [RH]: { to: [0, -108], leap: 1 }, [DB]: { to: [-86, 0], leap: 1 } }, form: { [RH]: '탐' }, uface: { [RH]: 180, [DB]: 90 }, tg: TG2(EVE, ODD), mk: [] },
              { s: '세로 돌진', cast: '불꽃 올라타기', by: RH, bm: { [RH]: [0, 104] }, form: { [RH]: '탐' }, uface: { [RH]: 0, [DB]: 90 } },
              { s: '벽에 산개', cast: '불꽃 뛰어돌기', by: RH, mv: DV8, uface: { [RH]: 0, [DB]: 90 }, mk: R8, mkc: ORA },
              { s: '폭발', cast: '불꽃 뛰어돌기', by: RH, uface: { [RH]: 0, [DB]: 90 }, hits: { n: 1, on: R8 }, mk: R8, mkc: ORA }
            ],
            roles: [['서쪽 벽 북', ''], ['동쪽 벽 북', ''], ['남서쪽 끝', ''], ['남동쪽 끝', ''], ['서쪽 벽 남', ''], ['동쪽 벽 남', ''], ['북서쪽 끝', ''], ['북동쪽 끝', '']],
            kp: ['벽에만 불 놓기'] },

          { h: '반쪽 무대의 연속 / 반전 뛰어돌기 → 증기 폭발', en: 'Double-Dip · Reverse → Steam Burst', cast: '연속 뛰어돌기',
            d: [...D0(UR([0, 104]), UB([-86, 0])), WV(270, 0, 9), FL([0, -114], [0, 110], 40, 0), ...FP(DVP, 25, 0), ...AIM(BDV, DVA, 30, 1, 'warn', 1, { c: WAT }), ...AIM(BDV, DVA, 30, 2, 'bad', 2, { c: WAT }), ...Object.values(DVA).map(p => CN(BDV, ang(p, BDV), 30, 3, 'bad', 3, { c: WAT, dl: 0.5 })), ...Object.values(DVA).flatMap(p => [-22.5, 22.5].map(q => CN(BDV, ang(p, BDV) + q, 15, 4, 'bad', 4, { c: WAT, dl: 0.5 }))), ...ORB([...DVP, [0, -75], [0, 0], [0, 75]], 5, 6), ...DL(STEAM([...DVP, [0, -75], [0, 0], [0, 75]], 5))],
            cap: '딥 블루가 서쪽(예시) 가운데 → 같은 쪽 넷은 보스 둘레, 건너편 넷은 가운데 불바다에 붙어 네 방향 · 연속 = 같은 쪽은 옆 사이로, 건너편은 탱커 · 원딜 / 근딜 · 힐러가 둘씩 만나는 사이로 · 반전 = 건너편 탱커 · 근딜만 가운데로, 나머지는 그대로 · 딥 블루 쪽 탱커는 자리를 잡자마자 탱커 3단 리미트 브레이크(추천)',
            start: 0,
            steps: [
              '[자리 잡기] 딥 블루가 서쪽 가운데로(예시): 홀수조는 보스 둘레, 짝수조는 불바다에 붙어 섬 · T1은 3단 리미트 브레이크.',
              '[첫 번째] 여덟 명 저마다에게 30도 부채꼴: 정한 방향을 지켜 서로 겹치지 않음.',
              '[연속 뛰어돌기] 같은 자리에 한 번 더: T2 · D4 북동쪽, D2 · H2 남동쪽의 사이로 둘씩 모임.',
              '[반전 뛰어돌기] 반전이었다면 사이가 터짐: T2 · D2만 동쪽 가운데로, 나머지는 첫 자리 그대로.',
              '[물불 폭발] 불바다마다 증기 구슬이 폭발: 가운데 높이, 불바다와 벽 사이로.'
            ],
            seq: [
              { s: '자리 잡기', cast: '연속 뛰어돌기', by: DB, mv: DVA, bm: { [DB]: BDV }, uface: { [DB]: 'T1', [RH]: 0 }, mk: R8, mkc: SKY },
              { s: '첫 번째', cast: '연속 뛰어돌기', by: DB, uface: { [DB]: 'T1', [RH]: 0 }, hits: { n: 1, on: R8 }, mk: R8, mkc: SKY },
              { s: '연속이면', cast: '연속 뛰어돌기', by: DB, mv: DVB, uface: { [DB]: 303, [RH]: 0 }, mk: [] },
              { s: '반전이면', cast: '반전 뛰어돌기', by: DB, mv: DVC, uface: { [DB]: 303, [RH]: 0 } },
              { s: '증기 폭발', cast: '물불 폭발', by: ST, mv: S(DVS, { T1: [-62, -24], D3: [-50, -12], D1: [-62, 24], H1: [-50, 12] }), bm: { [DB]: [-90, 0] }, uface: { [DB]: 90, [RH]: 0 } }
            ],
            roles: [['보스 둘레', '3단 리밋(추천)'], ['불바다 옆', '반전이면 가운데'], ['보스 둘레', '보호막'], ['남동쪽 끝', '보호막'], ['보스 둘레', ''], ['불바다 옆', '반전이면 가운데'], ['보스 둘레', ''], ['북동쪽 끝', '']],
            kp: ['시전 이름 확인'] },

          { h: '기묘한 화염 회전 → 넉백 + 돌진 → 넷씩 나눠 맞기', en: 'Freaky Pyrotation → Sickest Take-off → Awesome Slab', cast: '기묘한 화염 회전',
            d: [...D0(UR([0, 104]), UB([-90, 0])), WV(270, 0, 4), FL([0, -114], [0, 110], 40, 0, 5), ...FP(DVP, 25, 0, 5), ...['T1', 'T2', 'H1', 'H2'].map(r => ON(r, PR2[r], 30, 1, 'buf', 1, { c: ORA })), ...FP(PRP, 30, 2, 5), LANEH(0, 2, 'warn'), LANEH(0, 3), ...ORB([[0, -75], [0, 0], [0, 75]], 4, 4), ...STEAM([[0, -75], [0, 0], [0, 75]], 4), ON('H1', L4P.H1, 30, 4, 'buf', 4, { c: GRN }), ON('H2', L4P.H2, 30, 4, 'buf', 4, { c: GRN })],
            cap: '탱커 · 힐러(또는 딜러 넷)에게 반지름 6m 둘씩 나눠 맞기: 북서 T1 · D3 / 북동 T2 · D4 / 남서 H1 · D1 / 남동 H2 · D2 → 그 자리도 불바다 · 이어서 물의 벽(예시 서쪽)에서 넉백 + 가운데 가로 돌진 → 버티되 T2는 마지막 강공격에 쓰려고 거리 유지를 아낌(추천) · 물 구슬은 늘 둘 = 넷씩',
            start: 0,
            steps: [
              '[기묘한 화염 회전] 네 모서리 가까이 둘씩: 표식 한 명 + 짝 한 명이 나눠 맞음.',
              '[끝내주는 파도오름] 딥 블루가 서쪽 파도의 가운데로: 가로 줄을 비우고 불바다 사이에 섬.',
              '[끝내주는 파도] 가운데 가로 줄은 돌진: 모두 버티고 T2만 동쪽으로 10m 밀림.',
              '[물결 뒤덮기] 서쪽 넷 · 동쪽 넷으로 나눠 맞음: 가운데 불바다에서는 증기 구슬 셋이 함께 터짐.',
              '[끓어오르는 투지] 두 보스의 전체 피해: 불이 모두 꺼짐.'
            ],
            seq: [
              { s: '둘씩', cast: '기묘한 화염 회전', by: RH, mv: PR2, uface: { [DB]: 90, [RH]: 0 }, hits: { n: 1, on: R8 }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '가로 줄 비우기', cast: '끝내주는 파도오름', by: DB, mv: KBH, bm: { [DB]: { to: [-106, 0], leap: 1 } }, form: { [DB]: '탐2' }, uface: { [DB]: 90, [RH]: 0 }, mk: [] },
              { s: '버티기', cast: '끝내주는 파도', by: DB, bm: { [DB]: [[-40, 0], [90, 0]] }, form: { [DB]: '탐2' }, uface: { [DB]: 90, [RH]: 0 }, kb: { dir: 90, d: 50, arrow: true, resist: R8.filter(r => r !== 'T2') } },
              { s: '넷씩', cast: '물결 뒤덮기', by: DB, mv: L4P, form: { [DB]: '구슬2' }, uface: { [DB]: 270, [RH]: 0 }, hits: { n: 1, on: R8 }, mk: ['H1', 'H2'], mkc: GRN },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(LEFT, RIGHT), bm: { [DB]: { to: [-27, 0], leap: 1 }, [RH]: { to: [27, 0], leap: 1 } }, uface: { [DB]: null, [RH]: null }, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['북서쪽', ''], ['북동쪽', '밀려나기'], ['남서쪽', '서쪽 쉐어'], ['남동쪽', '동쪽 쉐어'], ['남서쪽', ''], ['남동쪽', ''], ['북서쪽', ''], ['북동쪽', '']],
            kp: ['둘씩 → 넷씩'] }
        ] },

      { id: 'ar10s6', name: '공중 기술 2', color: ORA,
        wake: '극한의 불꽃 선점 = 딥 블루에게 맞아야 지워짐 · 극한의 물결 선점 = 레드 핫에게 맞아야 지워짐 → 한 번에 한 명씩 보스를 바꿔 맡음 · 시간 안에 못 지우면 전멸.',
        cards: [
          { h: '극한의 선점 + 첫 보드 = 탱커끼리 바꾸기 → 자진 이탈', en: 'Xtreme Firesnaking · Watersnaking → Insane Air → Bailout', cast: '극한의 불꽃 선점',
            d: [...D0(UR([27, 0]), UB([-27, 0])), ...EVE.map(r => TE(r, RH, RIGHT[r], [27, 0], 1, 2, RED)), ...ODD.map(r => TE(r, DB, LEFT[r], [-27, 0], 1, 2, SKY)), BRD(WB, '위', B1[0], 2, 3), BRD(FB, '위', R1[0], 2, 3), ON('T2', TBN.T1, 30, 2, 'warn', 2, { ok: ['T2'], c: TBC }), ON('T1', TBS.T2, 30, 2, 'warn', 2, { ok: ['T1'], c: TBC }), ON('T2', TBN.T1, 30, 3, 'bad', 3, { ok: ['T2'], c: TBC }), ON('T1', TBS.T2, 30, 3, 'bad', 3, { ok: ['T1'], c: TBC }), ZC([0, -92], 75, 4, 'bad', 4, { on: 'T2', ok: ['T2', 'H1', 'D1', 'D3'], c: PUR, clip: 1, dl: 0.5 }), ZC([37, 92], 75, 4, 'bad', 4, { on: 'T1', ok: ['T1', 'H2', 'D2', 'D4'], c: PUR, clip: 1, dl: 0.5 }), ...FP([TBS.T2], 30, 4)],
            cap: '전체 피해 뒤 가까운 네 명씩 같은 색(그림 예시: 홀수조 물 · 짝수조 불) → 지우려면 반대 색 보스에게 맞기 · 첫 보드가 위쪽이면 탱커 둘이 서로 바꿈(아니면 힐러 둘이 먼저) · 맞은 사람은 약 1.5초 뒤 자진 이탈 = 반지름 15m 폭발 → 두 폭발이 겹치지 않게 서로 반대쪽 끝에서',
            start: 0,
            steps: [
              '[극한의 선점] 홀수조 서쪽 · 짝수조 동쪽에서 색을 받음: 전체 피해.',
              '[광란의 공중 기술] 첫 보드가 위쪽(예시): T1은 불 보드, T2는 물 보드로 자리를 바꿈.',
              '[수직타기] 반대 색 보스에게 맞음: 두 탱커의 디버프가 지워짐.',
              '[자진 이탈] 두 탱커에게서 반지름 15m 폭발: 북쪽 끝과 남쪽 끝이라 겹치지 않고, 나머지는 한쪽에만 맞음.'
            ],
            seq: [
              { s: '색 받기', cast: '극한의 불꽃 선점', by: RH, mv: S(LEFT, RIGHT), tint: FLASH, face: 0, ...MK(MKC(EVE, ODD)) },
              { s: '탱커 교대', cast: '광란의 공중 기술', by: DB, mv: S(TBN, TBS, { T1: TBS.T2, T2: TBN.T1 }), bm: { [DB]: { to: [-65, -65], leap: 1 }, [RH]: { to: [65, 65], leap: 1 } }, form: RIDE, uface: { [DB]: 90, [RH]: 270 }, ...MK(MKC(EVE, ODD)) },
              { s: '강공격', cast: '물결 수직타기', by: DB, bm: BMV(0), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, hits: { n: 1, on: ['T1', 'T2'] }, ...MK(MKC(EVE, ODD)) },
              { s: '자진 이탈', cast: '자진 이탈', by: RH, mv: { T1: [37, 92], T2: [0, -92], H2: [60, 74] }, form: RIDE, uface: { [DB]: 90, [RH]: 270 }, ...MK(MKC(['H2', 'D2', 'D4'], ['H1', 'D1', 'D3'])) }
            ],
            roles: [['물 → 불 보드', '생존기'], ['불 → 물 보드', '생존기'], ['둘째에 바꿈', ''], ['둘째에 바꿈', ''], ['셋째에 바꿈', ''], ['셋째에 바꿈', ''], ['넷째에 바꿈', ''], ['넷째에 바꿈', '']],
            kp: ['반대 색 보스에게 맞기'] },

          { h: '둘째 보드 = 힐러 바꾸기 (모이기 · 산개면 힐러 → 근딜 → 원딜)', en: 'Insane Air (2nd): Healers swap → Bailout', cast: '광란의 공중 기술',
            d: [...D0(UR(R1[0], { md: '탐' }), UB(B1[0], { md: '탐' })), ...FP([TBS.T2], 30, 0), BRD(WB, '가운데', B1[1], 1, 2), BRD(FB, '가운데', R1[1], 1, 2), CN(B1[1], 45, 45, 1, 'buf', 1, { c: SKY }), CN(R1[1], 225, 45, 1, 'buf', 1, { c: ORA }), CN(B1[1], 45, 45, 2, 'buf', 2, { c: SKY }), CN(R1[1], 225, 45, 2, 'buf', 2, { c: ORA }), FC(R1[1], 225, 45, 3), ZC([93, -93], 75, 3, 'bad', 3, { on: 'H2', ok: ['H2', 'T2', 'D1', 'D3'], c: PUR, clip: 1, dl: 0.5 }), ZC([-93, 40], 75, 3, 'bad', 3, { on: 'H1', ok: ['H1', 'T1', 'D2', 'D4'], c: PUR, clip: 1, dl: 0.5 })],
            cap: '보드 넷 가운데 위쪽은 한 번, 모이기 · 산개는 세 번 → 세 번은 힐러 → 근딜 → 원딜 순서로 한 명씩 바꿈 · 바꾸지 않은 셋은 제자리 보스 · 불바다가 생기는 쪽은 맞자마자 옆으로 빠져나옴',
            start: 0,
            steps: [
              '[광란의 공중 기술] 둘째 보드는 가운데 모양(예시) = 모이기: H1은 불 쪽, H2는 물 쪽으로 바꿔 넷씩 모임.',
              '[오르내리기] 45도 부채꼴을 넷이 나눠 맞음: 두 힐러의 디버프가 지워짐.',
              '[자진 이탈] 두 힐러에게서 반지름 15m 폭발: 물 쪽은 모서리 끝, 불 쪽은 불바다 밖으로 나온 벽 앞.'
            ],
            seq: [
              { s: '힐러 교대', cast: '광란의 공중 기술', by: DB, mv: S(PACK(B1[1], 45, ['T2', 'D1', 'H2', 'D3']), PACK(R1[1], 225, ['T1', 'D2', 'H1', 'D4'])), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, ...MK(MKC(['H2', 'D2', 'D4'], ['H1', 'D1', 'D3'])) },
              { s: '나눠 맞기', cast: '물결 오르내리기', by: DB, bm: BMV(1), form: RIDE, uface: { [DB]: 45, [RH]: 225 }, hits: { n: 1, on: R8 }, ...MK(MKC(['H2', 'D2', 'D4'], ['H1', 'D1', 'D3'])) },
              { s: '자진 이탈', cast: '자진 이탈', by: RH, mv: { H2: [93, -93], T2: [70, -46], D1: [84, -50], D3: [50, -58], H1: [-93, 40], T1: [-60, 30], D2: [-74, 34], D4: [-46, 38] }, form: RIDE, uface: { [DB]: 180, [RH]: 0 }, ...MK(MKC(['D2', 'D4'], ['D1', 'D3'])) }
            ],
            roles: [['불 쪽 유지', ''], ['물 쪽 유지', ''], ['물 → 불 쪽', '지우기'], ['불 → 물 쪽', '지우기'], ['물 쪽 유지', ''], ['불 쪽 유지', ''], ['물 쪽 유지', ''], ['불 쪽 유지', '']],
            kp: ['힐러 → 근딜 → 원딜'] },

          { h: '셋째 · 넷째 보드 = 근딜 · 원딜 바꾸기 → 투지', en: 'Insane Air (3rd · 4th) → Divers\' Dare', cast: '광란의 공중 기술',
            d: [...D0(UR(R1[1], { md: '탐' }), UB(B1[1], { md: '탐' })), ...FP([TBS.T2], 30, 0, 7), FC(R1[1], 225, 45, 0, 7), BRD(WB, '아래', B1[2], 1, 2), BRD(FB, '아래', R1[2], 1, 2), ...AIM(B1[2], FAN(B1[2], 90, ['D2', 'T2', 'H2', 'D3']), 45, 2, 'bad', 2, { c: WAT }), ...AIM(R1[2], FAN(R1[2], 270, ['D1', 'T1', 'H1', 'D4']), 45, 2, 'bad', 2, { c: RED }), ...[228, 256, 284, 312].map(a => FC(R1[2], a, 45, 3, 7)), ZC([-60, -92], 75, 3, 'bad', 3, { on: 'D1', ok: ['D1', 'T1', 'H1', 'D4'], c: PUR, clip: 1, dl: 0.5 }), ZC([93, 60], 75, 3, 'bad', 3, { on: 'D2', ok: ['D2', 'H2'], c: PUR, clip: 1, dl: 0.5 }), BRD(WB, '아래', B1[3], 4, 5, 1), BRD(FB, '가운데', R1[3], 4, 5, 1), CN(R1[3], 315, 45, 4, 'buf', 4, { c: ORA }), CN(R1[3], 315, 45, 5, 'buf', 5, { c: ORA }), ...AIM(B1[3], FAN(B1[3], 90, ['D2', 'T2', 'H2', 'D4']), 45, 5, 'bad', 5, { c: WAT }), FC(R1[3], 315, 45, 6, 7), ZC([-40, -92], 75, 6, 'bad', 6, { on: 'D3', ok: ['D3', 'T1', 'H1', 'D1'], c: PUR, clip: 1, dl: 0.5 }), ZC([93, 40], 75, 6, 'bad', 6, { on: 'D4', ok: ['D4', 'H2'], c: PUR, clip: 1, dl: 0.5 })],
            cap: '셋째 = 근딜 둘이, 넷째 = 원딜 둘이 바꿈 → 저마다 맞은 뒤 자진 이탈이 이어짐 · 마지막은 한 보스가 가운데라 두 폭발이 가까움 → 원딜은 서로 반대쪽 벽 끝으로 · 지운 사람도 폭발이 끝날 때까지 두 폭발 사이에 서지 않음',
            start: 0,
            steps: [
              '[광란의 공중 기술] 셋째 보드는 아래 모양(예시) = 산개: D1은 불 쪽, D2는 물 쪽으로 바꿔 부채처럼 섬.',
              '[급선회] 저마다 45도 부채꼴: 두 근딜의 디버프가 지워짐.',
              '[자진 이탈] 두 근딜에게서 반지름 15m 폭발: 북쪽 벽과 동쪽 벽이라 서로 겹치지 않음.',
              '[광란의 공중 기술] 넷째: D3은 북서쪽 불 보드로, D4는 가운데 물 보드로 바꿈.',
              '[급선회 · 오르내리기] 두 원딜의 디버프까지 지워짐: 여덟 명 모두 깨끗해짐.',
              '[자진 이탈] 두 원딜에게서 마지막 폭발: D3은 북쪽 벽, D4는 동쪽 벽 끝으로 나가서 터뜨림.',
              '[끓어오르는 투지] 전체 피해: 불이 꺼지고 가운데로 모임.'
            ],
            seq: [
              { s: '근딜 교대', cast: '광란의 공중 기술', by: DB, mv: S(FAN(B1[2], 90, ['D2', 'T2', 'H2', 'D3']), FAN(R1[2], 270, ['D1', 'T1', 'H1', 'D4'])), form: RIDE, uface: { [DB]: 180, [RH]: 0 }, ...MK(MKC(['D2', 'D4'], ['D1', 'D3'])) },
              { s: '산개', cast: '불꽃 급선회', by: RH, bm: BMV(2), form: RIDE, uface: { [DB]: 90, [RH]: 270 }, hits: { n: 1, on: R8 }, ...MK(MKC(['D2', 'D4'], ['D1', 'D3'])) },
              { s: '근딜 폭발', cast: '자진 이탈', by: RH, mv: { D1: [-60, -92], T1: [-44, -44], H1: [-34, -28], D4: [-28, -52], D2: [93, 60], T2: [40, -22], H2: [44, 14], D3: [30, -4] }, form: RIDE, uface: { [DB]: 270, [RH]: 0 }, ...MK(MKC(['D4'], ['D3'])) },
              { s: '원딜 교대', cast: '광란의 공중 기술', by: DB, mv: S(FAN(B1[3], 90, ['D2', 'T2', 'H2', 'D4']), PACK(R1[3], 315, ['T1', 'D1', 'H1', 'D3'])), form: RIDE, uface: { [DB]: 270, [RH]: 0 }, ...MK(MKC(['D4'], ['D3'])) },
              { s: '마지막', cast: '물결 급선회', by: DB, bm: BMV(3), form: RIDE, uface: { [DB]: 90, [RH]: 315 }, hits: { n: 1, on: R8 }, ...MK(MKC(['D4'], ['D3'])) },
              { s: '원딜 폭발', cast: '자진 이탈', by: RH, mv: { D3: [-40, -92], T1: [-42, -42], H1: [-32, -28], D1: [-24, -46], D4: [93, 40] }, form: RIDE, uface: { [DB]: 90, [RH]: 90 }, mk: [] },
              { s: '전체', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(LEFT, RIGHT), bm: { [DB]: { to: [-27, 0], leap: 1 }, [RH]: { to: [27, 0], leap: 1 } }, uface: { [DB]: null, [RH]: null }, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['불 쪽 유지', ''], ['물 쪽 유지', ''], ['불 쪽 유지', '광역 치유'], ['물 쪽 유지', '광역 치유'], ['셋째: 불 쪽', '지우기'], ['셋째: 물 쪽', '지우기'], ['넷째: 불 쪽', '지우기'], ['넷째: 물 쪽', '지우기']],
            kp: ['근딜 → 원딜'] }
        ] },

      { id: 'ar10s7', name: '격노까지', color: TBC,
        wake: '마지막으로 지금까지의 기술이 겹쳐 나온 뒤 약 10분에 격노 → 화력 기술과 물약을 여기에 맞춤.',
        cards: [
          { h: '연속 / 반전 뛰어돌기 + 불꽃 뛰어돌기 = 벽 끝 여덟 곳', en: 'Double-Dip · Reverse + Alley-oop Inferno', cast: '연속 뛰어돌기',
            d: [...D0(UR([27, 0]), UB([-27, 0])), ...EIGHT(0, 30, 1, 'warn'), ...EIGHT(0, 30, 2, 'bad', 2).map((z, i) => S(z, { ok: [ECW[i]] })), ...EIGHT(1, 15, 3, 'bad', 3), ...R8.map(r => ON(r, EDG[r], 25, 3, 'bad', 3, { ok: [r], c: ORA })), ...DL(EIGHT(0, 30, 4, 'bad', 4)), ...R8.map(r => ON(r, EDS[r], 25, 4, 'bad', 4, { ok: [r], c: ORA, dl: 0.5 })), ...FP(Object.values(EDS), 25, 5), ...ORB(Object.values(EDS), 5, 6), ...DL(STEAM(Object.values(EDS), 5))],
            cap: '딥 블루가 가운데 → 여덟 방향으로 벽 끝까지 산개(T1 북 · H2 동 · T2 남 · H1 서 · 원딜 북쪽 모서리 · 근딜 남쪽 모서리) · 첫 부채꼴 뒤 두 번째와 함께 불꽃 원이 터짐 → 반전 = 그 자리 / 연속 = 시계 방향으로 한 칸 · 불바다에는 증기 구슬',
            start: 0,
            steps: [
              '[시전 이름 확인] 딥 블루가 가운데로: 여덟 방향의 벽 끝으로 산개하며 연속 / 반전을 읽음.',
              '[첫 번째] 저마다에게 30도 부채꼴: 맞으면서 다음 이동을 준비.',
              '[반전 뛰어돌기] 반전이면 그대로: 사이가 터지고 제자리에서 불꽃 원이 폭발.',
              '[연속 뛰어돌기] 연속이면 시계 방향으로 한 칸: 같은 자리가 또 터지고 옮긴 자리에서 불꽃 원이 폭발.',
              '[물불 폭발] 벽 쪽 불바다마다 증기 구슬: 가운데로 모이면 무사(T2는 남서쪽으로 따로).'
            ],
            seq: [
              { s: '벽 끝 산개', cast: '연속 뛰어돌기', by: DB, mv: EDG, bm: { [DB]: { to: C0, leap: 1 }, [RH]: [0, 30] }, uface: { [DB]: 0, [RH]: 0 }, tg: TGT(DB), mk: R8, mkc: SKY },
              { s: '첫 번째', cast: '연속 뛰어돌기', by: DB, uface: { [DB]: 0, [RH]: 0 }, hits: { n: 1, on: R8 }, mk: R8, mkc: SKY },
              { s: '반전이면', cast: '반전 뛰어돌기', by: DB, uface: { [DB]: 0, [RH]: 0 }, mk: R8, mkc: ORA },
              { s: '연속이면', cast: '연속 뛰어돌기', by: DB, mv: EDS, uface: { [DB]: 0, [RH]: 0 }, mk: R8, mkc: ORA },
              { s: '증기 폭발', cast: '물불 폭발', by: ST, mv: S(SEV([0, -26]), { T2: [-42, 28] }), bm: { [DB]: [30, 0] }, uface: { [DB]: 0, [RH]: 0 }, mk: [] }
            ],
            roles: [['북', ''], ['남', '남서쪽으로'], ['서', ''], ['동', ''], ['남서쪽 모서리', ''], ['남동쪽 모서리', ''], ['북서쪽 모서리', ''], ['북동쪽 모서리', '']],
            kp: ['반전 그대로 · 연속 한 칸'] },

          { h: '화염 회전 ×3 + 딥 임팩트 → 투지 ×2', en: 'Pyrotation ×3 + Deep Impact → Divers\' Dare ×2', cast: '화염 회전',
            d: [...D0(UR([0, 30]), UB([30, 0])), ...FP(Object.values(EDS), 25, 0, 4), ...[0, 1, 2].flatMap(i => [ON('H1', SC[i], 30, i + 1, 'buf', i + 1, { c: GRN }), ...(i < 2 ? FP([SC[i]], 30, i + 2, 4) : [])]), TE('T2', DB, [-58, 34], [24, -4], 1, 2, TBC), ON('T2', [-58, 34], 30, 1, 'warn', 1, { ok: ['T2'], c: TBC }), ON('T2', [-58, 34], 30, 2, 'bad', 2, { ok: ['T2'], c: TBC })],
            cap: '일곱 명이 가운데에서 반지름 6m 나눠 맞기 세 번 → 맞을 때마다 불이 남으니 북쪽 → 동쪽으로 한 걸음씩 · 그 사이 딥 임팩트 = T2가 딥 블루에서 가장 멀리(딥 블루는 T1을 따라감) → 생존기 + 거리 유지로 밀려 떨어지지 않게',
            start: 0,
            steps: [
              '[화염 회전] 첫 번째: 일곱이 가운데에서 나눠 맞음 · T2는 남서쪽 멀리.',
              '[딥 임팩트 + 화염 회전] T2가 혼자 강공격을 버팀: 일곱은 북쪽으로 옮겨 두 번째를 나눠 맞음.',
              '[화염 회전] 세 번째: 동쪽으로 옮겨 나눠 맞음.',
              '[끓어오르는 투지] 전체 피해가 두 번 이어짐: 불이 꺼지고 두 보스를 마저 공격.'
            ],
            seq: [
              { s: '첫 번째', cast: '화염 회전', by: RH, mv: S(SEV(SC[0]), { T2: [-58, 34] }), bm: { [DB]: [24, 2], [RH]: [0, 34] }, uface: { [DB]: null, [RH]: 0 }, hits: { n: 1, on: R8.filter(r => r !== 'T2') }, mk: ['H1'], mkc: GRN },
              { s: '강공격 + 두 번째', cast: '딥 임팩트', by: DB, mv: SC2, uface: { [DB]: 'T2', [RH]: 0 }, hits: { n: 1, on: ['T2'] }, ...MK({ H1: GRN, T2: TBC }) },
              { s: '세 번째', cast: '화염 회전', by: RH, mv: SC3, uface: { [DB]: null, [RH]: 0 }, hits: { n: 1, on: R8.filter(r => r !== 'T2') }, mk: ['H1'], mkc: GRN },
              { s: '전체 ×2', cast: '끓어오르는 투지', by: RH, mvAfter: true, mv: S(LEFT, RIGHT), bm: { [DB]: [-27, 0], [RH]: [27, 0] }, uface: { [DB]: null, [RH]: null }, tg: TG2(EVE, ODD), face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['가운데', ''], ['남서쪽 멀리', '생존기 + 거리 유지'], ['가운데', '쉐어 대상(예시)'], ['가운데', '광역 치유'], ['가운데', ''], ['가운데', ''], ['가운데', ''], ['가운데', '']],
            kp: ['북 → 동으로 한 걸음'] },

          { h: '집어삼키는 파도 = 약 10분 격노', en: 'Over the Falls', cast: '집어삼키는 파도',
            d: [...D0(UR([27, 0]), UB([-27, 0])), WV(0, 1, 9)],
            cap: '두 번째 투지가 끝나면 마지막 시전(9초) → 끝나기 전에 두 보스를 함께 쓰러뜨리지 못하면 전멸 · 두 보스의 체력은 형제애로 같아지니 가까이 붙여 광역 기술로 함께 깎음',
            start: 0,
            steps: [
              '[집어삼키는 파도] 9초 시전 동안 남은 화력을 모두 씀: 두 보스를 가까이 붙인 채.',
              '[집어삼키는 파도] 시전이 끝나면 전멸: 그 전에 처치.'
            ],
            seq: [
              { s: '9초 시전', cast: '집어삼키는 파도', by: RH, mv: S(LEFT, RIGHT, { T1: [-20, -28], T2: [20, -28], D1: [-32, 14], D2: [32, 14], H1: [-24, 40], H2: [24, 40], D3: [-8, 46], D4: [8, 46] }), bm: { [DB]: [-17, 0], [RH]: [17, 0] }, face: 0, mk: [] },
              { s: '전멸', cast: '집어삼키는 파도', by: DB, face: 0, tint: { c: '#2a6ad8', a: 0.3 } }
            ],
            roles: [['', '화력'], ['', '화력'], ['', '화력'], ['', '화력'], ['', '화력'], ['', '화력'], ['', '화력'], ['', '화력']],
            kp: ['시전 끝나기 전 처치'] }
        ] }
    ]))),
    GL: [
      ['물 구슬', '개수가 뭐야?', '둘(하나) = 모여서 나눠 맞기 · 여덟(넷) = 산개.'],
      ['연속 / 반전', '어떻게 피해?', '연속 = 옆 사이로 이동 · 반전 = 그대로.'],
      ['보드 모양', '어떻게 읽어?', '위 = 탱커 · 가운데 = 넷이 모이기 · 아래 = 산개.'],
      ['수중 감옥', '무엇을 맞혀?', '불 돌진만 · 물이 닿으면 전멸.'],
      ['극한의 선점', '어떻게 지워?', '반대 색 보스에게 맞기 · 한 번에 한 명씩.']
    ],
    EV: [
      ['ar10s0', 15, '핫 임팩트', 'tb', 'T1', 0, 2], ['ar10s0', 68, '화염 회전 ×3', 'stack', null, 3, 3], ['ar10s0', 83, '끓어오르는 투지', 'aoe', null, 3, 6],
      ['ar10s1', 115, '끝내주는 파도', 'aoe', null, 0, 3], ['ar10s1', 137, '딥 임팩트', 'tb', 'T2', 3, 2], ['ar10s1', 144, '끓어오르는 투지', 'aoe', null, 3, 3], ['ar10s1', 169, '익스트림 스펙터클 ×7', 'aoe', null, 4, 3],
      ['ar10s2', 198, '수직타기(순서 무작위)', 'tb', 'T1', 0, 3], ['ar10s2', 229, '끓어오르는 투지', 'aoe', null, 2, 3],
      ['ar10s3', 245, '불꽃 선점 · 물결 선점', 'aoe', null, 0, 1], ['ar10s3', 269, '핫 임팩트', 'tb', 'T2', 1, 1], ['ar10s3', 301, '끝내주는 파도', 'aoe', null, 3, 2], ['ar10s3', 314, '딥 임팩트', 'tb', 'T1', 3, 5], ['ar10s3', 321, '끓어오르는 투지', 'aoe', null, 3, 6],
      ['ar10s4', 348, '물불 작렬 1', 'aoe', null, 0, 4], ['ar10s4', 356, '물불 작렬 2', 'aoe', null, 1, 2], ['ar10s4', 365, '물불 작렬 3', 'aoe', null, 1, 4], ['ar10s4', 373, '물불 작렬 4', 'aoe', null, null, 0], ['ar10s4', 382, '물불 작렬 5', 'aoe', null, null, 0], ['ar10s4', 390, '물불 작렬 6', 'aoe', null, null, 0], ['ar10s4', 399, '끓어오르는 투지', 'aoe', null, 1, 5],
      ['ar10s5', 437, '기묘한 화염 회전', 'stack', null, 2, 1], ['ar10s5', 445, '끝내주는 파도', 'aoe', null, 2, 3], ['ar10s5', 447, '물결 뒤덮기', 'stack', null, 2, 4], ['ar10s5', 452, '끓어오르는 투지', 'aoe', null, 2, 5],
      ['ar10s6', 467, '극한의 선점', 'aoe', null, 0, 1], ['ar10s6', 487, '자진 이탈', 'aoe', null, 0, 4], ['ar10s6', 526, '끓어오르는 투지', 'aoe', null, 2, 7],
      ['ar10s7', 552, '화염 회전 ×3', 'stack', null, 1, 1], ['ar10s7', 553, '딥 임팩트', 'tb', 'T2', 1, 2], ['ar10s7', 567, '끓어오르는 투지', 'aoe', null, 1, 4], ['ar10s7', 576, '끓어오르는 투지', 'aoe', null, null, 0]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '헤비급(영웅) 2 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1071 아르카디아 선수권: 헤비급(영웅) 2 · 레드 핫(BNpcName 14370) · 딥 블루(14369) · 익스트림즈 에테르(14371) · 수중 감옥(14373) · 핫 임팩트(B5B6 · B580 6m) · 불꽃 올라타기(B5BA~B5BF 폭 8m) · 불꽃 뛰어돌기(B5C0 · B5C1 5m) · 불꽃 되돌기(B5C9 · B5CA) · 화염 회전(B5C2 · B5C3 6m) · 끓어오르는 투지(B5B8 · B5B9) · 끝내주는 파도(B5CB · B5CC) · 끝내주는 파도오름(B5CD · B5CE 폭 15m) · 물결 덮기(B5CF · B5D7 5m) · 물결 뒤덮기(B5D0 · B5D8 6m) · 연속 뛰어돌기(B5DD~B5DF) · 반전 뛰어돌기(B5E0~B5E2) · 딥 임팩트(B5B7 · ADC6 6m) · 익스트림 스펙터클(B5D9 · B5DA · B5A4 · B5DC · B7CA) · 광란의 공중 기술(B897~B89A · B5E6~B5E9) · 급선회(B5F1 · B5F2) · 오르내리기(B5F5 · B5F6) · 수직타기(B5F9 · B5FA 6m) · 불꽃 선점(B381) · 물결 선점(B382) · 물결 보드 꺾기(B891 · B5D3 120도) · 불꽃 공중회전(B5C4 · B91D~B921 6m) · 물결 공중회전(B5E3 · B5E4 6m) · 익스트림 웨이브(B5C5~B5C8 · B5D1 · B5D2 폭 8m) · 물불 작렬(ADC7) · 대파열(B5EB · B5EC) · 기묘한 화염 회전(B596 · B597 6m) · 극한의 불꽃 / 물결 선점(B5AE · B5AF · 디버프 4827 · 4828) · 자진 이탈(B5B0 · B5B1 15m) · 물불 폭발(B5FB 9m) · 집어삼키는 파도(B5FC · B5FD).'
      + ' 자료: 한국 공략 시트(시각 · 자리 그림 · 처리 순서 · 감옥 체력 15%) · 영문 위키(순서 · 대처) · 공개 타임라인(cactbot r10s) · 공개 모듈(M10S: 되돌기 330도 · 연속 30도 / 반전 15도 · 보드 45도 · 줄 13.5m · 넉백 10m).'
      + ' 확인 못 함: 부채꼴 각도는 게임 데이터에 모양만 있어 공개 모듈 값을 씀 · 증기 구슬이 부채꼴 · 띠 불바다 위에서 생기는 정확한 자리(그림은 한국 시트의 세 곳) · 보드 순서 · 디버프 · 번호 · 파도 방향(무작위 → 예시) · 익스트림 웨이브 줄 대상(예시) · 물의 벽에서 밀려난 뒤의 끝 자리.'
      + ' 그림만 다르게: 같은 조가 붙는 자리는 겹치지 않게 조금 벌림 · 물결 보드 꺾기의 시작점은 벽 한가운데로 그림.'
  });
})();
