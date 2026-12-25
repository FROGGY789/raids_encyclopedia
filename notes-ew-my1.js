/* 찬란한 신역 아글라이아 (효월 연합 1 · 24인) 공략 자료
 * 이름은 한섭 게임 데이터(ffxiv-datamining-ko)의 번호로 맞춤 — 콘텐츠 866 · 비레고 11281 · 랄거의 특사 11274 · 랄거 11273 · 아글라이아 사자들 11294 · 아제마 11277 · 날달 11286
 * 좌표: 가운데 [0,0] · 북쪽이 위(−y) · 반지름 / 반폭 100 · 각도 0°=북, 90°=동(시계 방향)
 * 경기장: 비레고 = 네모(반폭 25m) · 랄거의 특사 = 둥근 판 25m · 랄거 = 손바닥 모양 판(1m = 3.2) · 사자들 = 25m · 아제마 · 날달 = 30m. 보스마다 1m 크기가 다름.
 * 규칙: 줄마다 3D 한 장면(C 도우미가 글 · 장면 · 장판을 한 줄로 묶음) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 사람 자리는 「내 파티 8명」 기준 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1), C0 = [0, 0];
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const TGT = b => Object.fromEntries(R8.map(x => [x, b]));
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  // 장판 · 줄 · 유닛 (sq/gq 는 장면에 넣을 때 자동으로 붙음)
  const cir = (xy, r, k = 'bad', o = {}) => Object.assign({ z: 'c', xy, r, k }, o);
  const band = (a, b, w, k = 'bad', o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, o);
  const cone = (xy, dir, w, len, k = 'bad', o = {}) => Object.assign({ z: 'cone', xy, dir: ((dir % 360) + 360) % 360, w, len, k, clip: 1 }, o);
  const don = (xy, r1, r2, k = 'bad', o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, o);
  const on = (r, rr, k = 'bad', o = {}) => Object.assign({ z: 'c', on: r, r: rr, k, fall: 0 }, o);
  const te = (a, b, pa, pb, c = '#f0e070') => ({ te: [pa, pb], teP: [a, b], c });
  const U = (n, xy, r, c, o = {}) => Object.assign({ b: n, xy, r, c }, o);
  const US = (n, ps, r, c, o = {}) => ps.map((p, i) => U(NM(n, i), p, r, c, Object.assign({}, o, i ? { nl: 1 } : {})));
  const keep = v => Object.assign({}, v, { _e: 1 }); // 앞 카드에서 이어진 바닥: 배치부터 보임
  const hold = (v, n) => Object.assign({}, v, { _h: n }); // n 장면 더 남김 (99 = 끝까지) · gq 장면에서는 사라지므로 하나 더 뒤로 넣음
  const vert = (x, w, k, o) => band([x, -170], [x, 170], w, k, o), hori = (y, w, k, o) => band([-170, y], [170, y], w, k, o);
  // 사람 자리: 가운데 c 에 모임 · 둘레
  const GP = (c, sx = 17, sy = 17) => Object.fromEntries([['T1', -1.5, -0.5], ['D1', -0.5, -0.5], ['D2', 0.5, -0.5], ['T2', 1.5, -0.5], ['H1', -1.5, 0.5], ['D3', -0.5, 0.5], ['D4', 0.5, 0.5], ['H2', 1.5, 0.5]].map(([r, x, y]) => [r, [r1(c[0] + x * sx), r1(c[1] + y * sy)]]));
  const ORD = ['T1', 'D2', 'H2', 'D4', 'T2', 'D3', 'H1', 'D1'];
  const RG = (c, d, off = 0, ord = ORD) => Object.fromEntries(ord.map((r, i) => [r, P(off + i * 360 / ord.length, d, c)]));
  // 쉐어: 받는 사람을 가운데 두고 나머지가 둘러섬
  const SH = (c, who, d = 14, no = ['T1']) => { const o = ORD.filter(r => r !== who && !no.includes(r)); return Object.assign(RG(c, d, 180 / o.length, o), { [who]: c }); };
  const pt = v => !v || v === 'home' ? null : Array.isArray(v) ? (v.length && Array.isArray(v[0]) ? pt(v[v.length - 1]) : v) : v.to !== undefined ? pt(v.to) : v.at ? P(v.at[0], v.at[1]) : v.xy || null;
  // 넘치는 원은 경기장 가장자리에서 자름
  const CUT = PH => { PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena), rect = A && A.arena === 'rect' ? [A.w, A.h] : null;
    d.forEach((o, i) => { if (!o || o.z !== 'c' || o.nc || o.on || o.k === 'shade' || o.k === 'safe' || !o.xy) return;
      const over = rect ? Math.max(Math.abs(o.xy[0]) + o.r - rect[0], Math.abs(o.xy[1]) + o.r - rect[1]) : Math.hypot(o.xy[0], o.xy[1]) + o.r - 100;
      if (over <= 3) return; d[i] = Object.assign({}, o, { clip: 1 }); }); })); return PH; };
  // 걷는 길: 보스 · 쫄 몸을 뚫고 지나가면 옆으로 돌아가는 지점을 넣음
  const ROUTE = PH => { PH.forEach(ph => ph.cards.forEach(c => { const U = {}, hid = new Set(), cur = Object.assign({}, c.start), A = c.d.find(o => o && o.arena);
    const far = p => A ? Math.max(Math.abs(p[0]) - A.w, Math.abs(p[1]) - A.h) > -4 : Math.hypot(p[0], p[1]) > 95;
    c.d.forEach(o => { if (o && typeof o.b === 'string' && o.xy && (o.r || 0) >= 7 && !U[o.b]) U[o.b] = { xy: o.xy, r: o.r, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }; });
    const go = (a, b, ob, dep) => { let hit = null; if (dep < 4) ob.forEach(O => { const da = Math.hypot(a[0] - O.c[0], a[1] - O.c[1]), db = Math.hypot(b[0] - O.c[0], b[1] - O.c[1]), Q = Math.min(O.r + 5, da - 0.5, db - 0.5); if (Q < O.r * 0.8) return;
        const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 1) return; const t = ((O.c[0] - a[0]) * dx + (O.c[1] - a[1]) * dy) / L2; if (t <= 0 || t >= 1) return;
        const q = [a[0] + dx * t - O.c[0], a[1] + dy * t - O.c[1]], m = Math.hypot(q[0], q[1]); if (m < Q && (!hit || t < hit.t)) hit = { O, t, q, m, l: Math.sqrt(L2), dx, dy }; });
      if (!hit) return [b]; const O = hit.O, n = hit.m < 0.5 ? [-hit.dy / hit.l, hit.dx / hit.l] : [hit.q[0] / hit.m, hit.q[1] / hit.m], K0 = (O.r + 6) * 1.12; let w = [r1(O.c[0] + n[0] * K0), r1(O.c[1] + n[1] * K0)]; if (far(w)) w = [r1(O.c[0] - n[0] * K0), r1(O.c[1] - n[1] * K0)];
      return [...go(a, w, ob, dep + 1), ...go(w, b, ob, dep + 1)]; };
    c.seq.forEach((q, i) => { const n = i + 1; [].concat(q.hide || []).forEach(k => hid.add(k)); [].concat(q.show || []).forEach(k => hid.delete(k));
      Object.entries(q.bm || {}).forEach(([k, v]) => { const p = pt(v); if (U[k] && p) U[k].xy = p; });
      const ob = Object.entries(U).filter(([k, u]) => u.sq <= n && u.gq >= n && !hid.has(k)).map(([, u]) => ({ c: u.xy, r: u.r }));
      if (q.mv) { const M = {}; Object.entries(q.mv).forEach(([r, v]) => { const p = pt(v); M[r] = v; if (!p || !cur[r]) return; const O = v.to !== undefined ? v : null, raw = O ? O.to : v;
        if (!Array.isArray(raw[0])) { const w = go(cur[r], p, ob, 0); if (w.length > 1) M[r] = O ? Object.assign({}, O, { to: w }) : w; } cur[r] = p; }); q.mv = M; }
      [].concat(q.kb || []).forEach(KB => (KB.who || Object.keys(cur)).forEach(r => { let u; if (KB.dir !== undefined) u = P(KB.dir, 1); else { const f = Array.isArray(KB.from) ? KB.from : KB.xy || C0, dx = cur[r][0] - f[0], dy = cur[r][1] - f[1], L = Math.hypot(dx, dy) || 1; u = [dx / L, dy / L]; } cur[r] = [r1(cur[r][0] + u[0] * KB.d), r1(cur[r][1] + u[1] * KB.d)]; })); });
  })); return PH; };
  const LATE = (m, dl = 0.5) => Object.fromEntries(Object.entries(m).map(([r, p]) => [r, { to: p, dl }])); // 터진 뒤에 걷기
  let LAST = null, BY = null, FACE = null, BASED = () => [];
  // 카드: S = [[글, 장면, [장판 · 줄 · 유닛]], …] → 글 한 줄 = 장면 하나
  const C = (h, en, cast, cap, S, o = {}) => {
    const start = o.start || LAST, d = [...BASED().map(u => o.B && u.b && o.B[u.b] ? Object.assign({}, u, { xy: o.B[u.b] }) : u), ...(o.D || [])], steps = [], seq = [], sw = {}, cur = Object.assign({}, start);
    S.forEach(([t, q0, z], i) => { const q = Object.assign({ mk: [] }, q0), n = i + 1; steps.push(t);
      if (q.cast && q.by === undefined && BY) q.by = BY; if (q.by === null) delete q.by; if (q.face === undefined && FACE != null) q.face = FACE; if (q.sw) { sw[i] = q.sw; delete q.sw; } if (q.face === null) delete q.face;
      Object.entries(q.mv || {}).forEach(([r, v]) => { const p = pt(v); if (p) cur[r] = p; });
      if (q.mk === 'all') q.mk = R8.slice();
      (z || []).flat(3).forEach(v => { const e = Object.assign({}, v), hh = e._h || 0; delete e._h; const ev = e._e; if (ev) { delete e._e; e.env = 1; } else e.sq = n; if (hh !== 99) e.gq = n + hh + (hh || ev ? 1 : 0); if (e.on && !e.xy) e.xy = cur[e.on]; if (e.wu) { e.a = cur[e.wu]; } d.push(e); });
      [].concat(q.kb || []).forEach(KB => (KB.who || Object.keys(cur)).forEach(r => { let u; if (KB.dir !== undefined) u = P(KB.dir, 1); else { const f = Array.isArray(KB.from) ? KB.from : KB.xy || C0; const dx = cur[r][0] - f[0], dy = cur[r][1] - f[1], L = Math.hypot(dx, dy) || 1; u = [dx / L, dy / L]; } cur[r] = [r1(cur[r][0] + u[0] * KB.d), r1(cur[r][1] + u[1] * KB.d)]; }));
      seq.push(q); });
    LAST = cur;
    return Object.assign({ h, en, cast, d, cap, start, steps, seq, seqMap: S.map((_, i) => i + 1), roles: R8.map(r => [(o.roles && o.roles[r]) || '', '']), kp: o.kp || [] }, Object.keys(sw).length ? { sw } : {}, o.fx ? { fx: o.fx } : {});
  };

  const BR = '비레고', AV = '비레고의 분신', EM = '랄거의 특사', RL = '랄거', FR = '환영 오른주먹', FB = '환영 왼주먹', OB = '번개 구체', CM = '파괴의 혜성', LI = '아글라이아 수사자', LS = '아글라이아 암사자', AZ = '아제마', HT = '아제마의 신기루', SS = '태양 영기', PS = '환영 태양', FAN = '태양신의 불부채', ND = '날달', SV = '혼의 그릇', HM = '망치', PH = '보라 망치', SC = '신의 저울';
  const BRC = '#c8b070', EMC = '#a8a0b8', RLC = '#b8a088', LIC = '#d88a40', LSC = '#e0a860', AZC = '#e06a3a', NDC = '#c89a50', RED = '#e05050', YEL = '#f0c040', ORA = '#f09030', BLU = '#4a90e0', PUR = '#a060e0', FIRE = '#ff7a30', SKY = '#8ad8ff', GRN = '#5ac878';
  const FLASH = { c: '#ffd8a0', a: 0.18 }, HOT = { c: '#ff9a60', a: 0.2 }, TOR = { c: '#f09030', a: 0.16 }, TBL = { c: '#4a90e0', a: 0.18 };
  const MARKS = [{ m: 'A', xy: [0, -80] }, { m: 'B', xy: [80, 0] }, { m: 'C', xy: [0, 80] }, { m: 'D', xy: [-80, 0] }, { m: '1', xy: [-80, -80] }, { m: '2', xy: [80, -80] }, { m: '3', xy: [80, 80] }, { m: '4', xy: [-80, 80] }];
  const RMK = MARKS.map(m => /[1-4]/.test(m.m) ? { m: m.m, xy: m.xy.map(v => r1(v * 0.7)) } : m);

  /* ---------- 1. 비레고 (네모 · 반폭 25m · 바닥 칸 하나 10m) ---------- */
  const K = 4;
  BASED = () => [{ arena: 'rect', w: 100, h: 100, rail: false, tiles: 5 }, U(BR, C0, 13, BRC)]; BY = BR; FACE = 'T1';
  const HB = { T1: [0, -30], T2: [24, -30], D1: [-22, 22], D2: [22, 22], H1: [-32, 46], H2: [32, 46], D3: [-12, 48], D4: [12, 48] };
  // 바닥 칸: 줄(북 → 남) 다섯마다 밀린 칸 수 off → 비어 있는(떨어지는) 칸을 어둡게
  const HOLE = off => off.flatMap((o, i) => { const z = (i - 2) * 40, seg = (a, b) => band([a, z], [b, z], 40, 'shade'); return o === 0 ? [seg(-100, -60), seg(60, 100)] : o > 0 ? [seg(-100, -20)] : [seg(20, 100)]; });
  const HAM = dirs => dirs.map((d, i) => U(NM(HM, i), [d > 0 ? -114 : 114, (i - 2) * 40], 8, '#d0b060', { look: d > 0 ? 90 : 270, nl: i === 2 ? undefined : 1 }));
  const F0 = [0, 0, 0, 0, 0], FA = [1, -1, 1, -1, 1], FN = [-1, 1, -1, 1, -1];
  const COLM = { T1: [0, -34], D1: [-12, -22], T2: [12, -34], D2: [12, 24], H1: [-12, 52], H2: [12, 52], D3: [-12, 36], D4: [0, 66] };
  const LD = [-20, -20], KNK = GP([22, 22], 8, 8);
  // 바닥 테두리의 번개 (바닥이 온전할 때만)
  const ELG = [[[-100, -97.5], [100, -97.5]], [[-100, 97.5], [100, 97.5]], [[-97.5, -95], [-97.5, 95]], [[97.5, -95], [97.5, 95]]].map(([a, b]) => band(a, b, 5, 'warn', { c: SKY }));
  const A1 = { id: 'my1a', name: '준비 · 추천 징 · 비레고', color: BRC,
    wake: '24인 연합 레이드 · 자리는 내 파티 8명 기준. 비레고는 바닥을 망치로 밀어 움직임: 망치가 어느 쪽에 있는지 먼저 보고, 발밑 칸이 사라지지 않는 곳에 섬.',
    cards: [
      C('준비 · 추천 징 · 번개 테두리 · 기본 자리', 'Waymarks · Default spots', '', '넓은 네모 경기장 · 바깥 테두리는 번개가 흘러서 닿으면 감전(이어지는 피해) · 연합 셋(A · B · C)이 함께 싸움 · 그림의 여덟 명은 내 파티 · 징은 예시', [
        ['[경기장] 네모난 바닥 둘레에 번개가 흐름: 테두리에 닿지 않게 안쪽에 섬.', { s: '경기장', mv: RG(C0, 58) }],
        ['[추천 징] A 북 · B 동 · C 남 · D 서 · 1~4 네 구석(예시): 안전한 쪽을 부를 때 씀.', { s: '징 찍기' }],
        ['[기본 자리] T1이 북쪽에서 잡고 나머지는 남쪽: 넉백 자리와 가운데 줄로 바로 움직이려고.', { s: '기본 자리', mv: HB, tg: TGT(BR) }]
      ], { start: RG(C0, 74), D: [...MARKS, ...ELG], kp: ['테두리 = 감전', '망치 반대쪽으로 바닥이 밀림'], roles: { T1: '북쪽에서 잡음', T2: '비호 교대 준비' } }),

      C('번개의 시련(전체) → 비레고의 강타(넉백) → 비레고의 비호(탱커)', "Ordeal of Thunder · Byregot's Strike · Byregot's Ward", '비레고의 강타', '번개의 시련 = 피할 수 없는 전체 피해 · 비레고의 강타 = 정해진 곳으로 뛰어내려 8m 원 + 그곳에서 18m 밀림 → 원 바로 밖, 넓은 바닥이 남는 쪽에 섬 · 비레고의 비호 = 탱커에게 90도 부채꼴(10m) · 떨어지는 곳은 예시', [
        ['[번개의 시련] 피할 수 없는 전체 피해: 광역 치유.', { s: '전체', cast: '번개의 시련', tint: FLASH, mv: HB }],
        ['[비레고의 강타] 바닥에 파란 원(북서쪽 예시)이 보임: 원 바로 밖, 먼 구석을 등지고 모임.', { s: '넉백 자리', cast: '비레고의 강타', face: 135, mv: KNK }, [cir(LD, 8 * K, 'warn')]],
        ['[비레고의 강타] 뛰어내리며 18m 밀림: 남동쪽 구석 쪽으로 밀려 안전.', { s: '넉백', cast: '비레고의 강타', face: 135, bm: { [BR]: { to: LD, leap: 1 } }, kb: { from: LD, d: 18 * K, arrow: true }, sw: '가까운 벽 쪽에 서면 번개 테두리까지 밀림.' }, [cir(LD, 8 * K)]],
        ['[비레고의 비호] 탱커에게 부채꼴 강한 일격: T1만 북쪽에 두고 나머지는 뒤로.', { s: '탱커', cast: '비레고의 비호', bm: { [BR]: C0 }, mk: ['T1'], mkc: RED, mv: Object.assign({}, HB, { T2: [42, 6] }) }, [cone(C0, 0, 90, 10 * K)]]
      ], { D: ELG, kp: ['원 바로 밖 · 먼 구석 등지기', '비호 = 앞에 탱커만'], roles: { T1: '비호 경감', H1: '광역 치유', H2: '탱커 치유' } }),

      C('비레고의 증강 → 비레고의 강타(넉백 + 번개 네 갈래)', "Builder's Build · Byregot's Strike", '비레고의 강타', '비레고의 증강 = 몸에 번개를 두름 → 다음 강타에 번개 부채꼴 넷(45도씩)이 더해짐 · 부채꼴은 보스가 아니라 떨어지는 곳에서 뻗음 → 보스 발밑 번개 무늬의 방향을 기억해 그 사이로 밀려남 · 방향은 예시', [
        ['[비레고의 증강] 몸에 번개를 두르고 발밑에 네 갈래 무늬가 생김: 무늬 방향을 기억.', { s: '번개 두름', cast: '비레고의 증강', mv: HB }, [[0, 90, 180, 270].map(a => cone(C0, a, 45, 40, 'warn', { c: SKY }))]],
        ['[비레고의 강타] 떨어질 원에서 같은 방향으로 번개가 뻗음: 갈래 사이(남동쪽)에 모임.', { s: '사이로', cast: '비레고의 강타', face: 135, mv: KNK, sw: '무늬는 보스 발밑에 있지만 번개는 떨어진 곳에서 나감.' }, [cir(LD, 8 * K, 'warn'), [0, 90, 180, 270].map(a => cone(LD, a, 45, 170, 'warn', { c: SKY }))]],
        ['[비레고의 강타] 번개 네 갈래가 터지고 바로 밀려남: 갈래 사이를 따라 밀려 안전.', { s: '번개 + 넉백', cast: '비레고의 강타', face: 135, bm: { [BR]: { to: LD, leap: 1 } }, kb: { from: LD, d: 18 * K, arrow: true } }, [cir(LD, 8 * K), [0, 90, 180, 270].map(a => cone(LD, a, 45, 170))]],
        ['[번개의 시련] 이어서 전체 피해가 올 수 있음: 제자리로 돌아와 광역 치유.', { s: '전체', cast: '번개의 시련', tint: FLASH, bm: { [BR]: C0 }, mv: HB }]
      ], { D: ELG, kp: ['무늬 방향 기억', '떨어지는 원 기준으로 사이에'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('비레고의 창조(양옆 바닥이 사라짐) → 비레고의 망치(줄마다 한 칸씩 밀림)', "The Builder's Forge · Peal of the Hammer", '비레고의 망치', '비레고의 창조 = 양옆 두 줄이 부서지고 가운데 3칸 폭만 남음 · 비레고의 망치 = 가로 줄마다 왼쪽이나 오른쪽에 망치가 서고, 잠시 뒤 망치 반대쪽으로 한 칸 밀림 · 사람은 함께 움직이지 않으니 발밑 칸이 빠지면 떨어짐 → 가장 가운데 세로 줄은 한 칸 밀려도 바닥이 남음 · 망치 자리는 예시', [
        ['[비레고의 창조] 양옆 세로 두 줄에 폭 10m 예고: 가운데 세 줄로 모임.', { s: '양옆 예고', cast: '비레고의 창조', mv: COLM }, [ELG.map(keep), vert(-80, 10 * K, 'warn'), vert(80, 10 * K, 'warn')]],
        ['[비레고의 창조] 양옆 두 줄이 부서져 사라짐: 가운데 세 줄만 남음.', { s: '부서짐', cast: '비레고의 창조', sw: '떨어지면 바로 쓰러짐.' }, [vert(-80, 10 * K), vert(80, 10 * K)]],
        ['[비레고의 망치] 가로 줄마다 망치가 서쪽이나 동쪽에 나타남: 내 줄의 망치 쪽을 확인.', { s: '망치 확인', cast: '비레고의 망치' }, [HOLE(F0), HAM(FA)]],
        ['[비레고의 망치] 망치를 치면 줄이 반대쪽으로 한 칸 밀림: 가운데 세로 줄에 있으면 바닥이 남음.', { s: '한 칸 밀림', cast: '비레고의 망치', sw: '바닥만 움직이고 사람은 그 자리에 남음.' }, [HOLE(FA).map(v => hold(v, 1))]],
        ['[기본 자리] 어두운 칸을 피해 다시 붙음: 다음 망치는 밀린 바닥을 또 움직임.', { s: '다시 붙음', mv: { T1: [0, -34], T2: [40, -13], D1: [-26, -34], D2: [22, 13], H1: [-14, 36], H2: [4, 62], D3: [-26, 48], D4: [26, 74] }, tg: TGT(BR) }]
      ], { kp: ['망치 반대쪽으로 한 칸', '가운데 세로 줄은 남음'], roles: { T1: '가운데 줄에서 잡음' } }),

      C('비레고의 망치 + 뇌광(보라 망치 세로 줄)', 'Peal of the Hammer · Levinforge', '뇌광', '보라 망치가 바닥 한 칸에 박힘 = 그 칸이 있는 세로 줄 전체(폭 10m)에 번개 · 그 칸도 옆 망치에 밀려 함께 움직임 → 밀린 뒤의 세로 줄을 피함 · 내 줄의 바닥도 함께 움직이니 두 가지를 같이 봄 · 자리는 예시', [
        ['[뇌광] 보라 망치가 동쪽 칸(예시)에 박힘 · 그 줄의 망치는 동쪽: 서쪽으로 한 칸 밀릴 차례.', { s: '보라 망치', cast: '뇌광', mv: { T1: [0, -34], T2: [40, -13], D1: [-6, -20], D2: [22, 13], H1: [-14, 36], H2: [0, 70], D3: [-10, 50], D4: [12, 46] } }, [HOLE(FA).map(keep), HAM(FA.map(v => -v)), hold(U(PH, [40, 80], 9, PUR), 2), vert(40, 10 * K, 'warn', { c: PUR })]],
        ['[비레고의 망치] 바닥이 밀리며 보라 망치도 가운데 줄로 옮겨짐: 옆 세로 줄로 비켜섬.', { s: '함께 밀림', cast: '비레고의 망치', bm: { [PH]: [0, 80] }, mv: { T1: [-40, -34], D1: [-36, -14], H1: [-40, 40], D3: [-36, 56], T2: [40, -20], D2: [36, 14], H2: [40, 44], D4: [36, 66] }, sw: '처음 줄이 아니라 밀린 뒤의 줄이 위험함.' }, [HOLE(F0).map(v => hold(v, 2)), vert(0, 10 * K, 'warn', { c: PUR })]],
        ['[뇌광] 가운데 세로 줄 전체에 번개: 옆 줄이면 안전.', { s: '번개', cast: '뇌광' }, [vert(0, 10 * K)]],
        ['[기본 자리] 번개가 지나가면 보스에게 돌아옴: 곧 옆 망치가 또 나타남.', { s: '복귀', mv: COLM, tg: TGT(BR) }]
      ], { kp: ['밀린 뒤의 세로 줄 = 번개', '내 발밑 칸도 확인'] }),

      C('비레고의 첨탑 = 가운데 세 줄 전부 → 밀려 나온 바깥 칸으로', "Byregot's Spire", '비레고의 첨탑', '보스가 북쪽으로 뛰어 가운데 폭 30m를 길게 공격 = 처음 남아 있던 바닥이 모두 위험 · 치기 직전에 옆 망치가 바닥을 밀어 바깥에 새 칸이 생김 → 그 칸으로 뛰어나감 · 미리 나가면 바닥이 없음 · 망치 자리는 예시', [
        ['[비레고의 첨탑] 북쪽으로 뛰어 가운데 세 줄을 겨눔: 망치 쪽을 보고 밀려날 끝에서 기다림.', { s: '기다림', cast: '비레고의 첨탑', face: 180, bm: { [BR]: { to: [0, -90], leap: 1 } }, mv: GP([-46, 0], 6, 14) }, [HOLE(F0).map(keep), HAM(FN), band([0, -100], [0, 100], 30 * K, 'warn')]],
        ['[비레고의 망치] 바닥이 밀려 서쪽 바깥에 새 칸이 생김: 바로 그 칸으로 달림.', { s: '바닥 밀림', cast: '비레고의 망치', face: 180, mv: GP([-81, 0], 8, 14), sw: '바닥이 밀린 뒤 바로 터지니 미리 끝에 붙어 있어야 함.' }, [HOLE(FN).map(v => hold(v, 1)), band([0, -100], [0, 100], 30 * K, 'warn')]],
        ['[비레고의 첨탑] 가운데 폭 30m가 터짐: 바깥 칸이면 안전.', { s: '첨탑', cast: '비레고의 첨탑', face: 180 }, [band([0, -100], [0, 100], 30 * K)]],
        ['[경기장] 바닥이 처음 모양으로 돌아옴: 가운데로 모여 다음 강타를 준비.', { s: '바닥 복구', bm: { [BR]: C0 }, mv: HB, tg: TGT(BR) }, [ELG]]
      ], { kp: ['밀려날 쪽 끝에서 기다리기', '바닥이 나오면 바깥 칸으로'] }),

      C('분열체 생성 → 습뢰(느린 줄에 섰다가 빠른 줄로)', "Reproduce · Builder's Build · Cloud to Ground", '습뢰', '분신 다섯이 한쪽 벽에 늘어서 저마다 앞으로 7m 원을 이어 터뜨림 · 번개를 두른 분신(비레고의 증강) = 빠른 줄 · 나머지 = 느린 줄 → 느린 줄 끝에서 기다렸다가 빠른 줄이 지나가면 그쪽으로 넘어감 · 벽과 빠른 줄 자리는 예시', [
        ['[분열체 생성] 동쪽 벽(예시)에 분신 다섯: 번개를 두른 셋이 빠른 줄 · 나머지 둘이 느린 줄.', { s: '분신 다섯', cast: '분열체 생성', mv: GP([-72, 40], 10, 14), recolor: { [AV]: SKY, [AV + '#3']: SKY, [AV + '#5']: SKY } }, [US(AV, [-80, -40, 0, 40, 80].map(z => [112, z]), 11, BRC, { look: 270 }).map(u => hold(u, 4))]],
        ['[습뢰] 첫 원이 벽 앞에서 함께 터짐: 느린 줄(남쪽에서 둘째) 서쪽 끝에서 기다림.', { s: '첫 원', cast: '습뢰', by: AV, face: null }, [[-80, -40, 0, 40, 80].map(z => cir([85, z], 7 * K))]],
        ['[습뢰] 빠른 줄 셋이 먼저 서쪽으로 달려옴: 아직 느린 줄에 그대로.', { s: '빠른 줄', cast: '습뢰', by: AV, face: null }, [[-80, 0, 80].map(z => [51, 17, -17, -51].map(x => cir([x, z], 7 * K))), [-40, 40].map(z => cir([51, z], 7 * K))]],
        ['[습뢰] 빠른 줄이 서쪽 끝까지 지나감: 끝나면 바로 옆 빠른 줄로 넘어갈 준비.', { s: '빠른 줄 끝', cast: '습뢰', by: AV, face: null }, [[-80, 0, 80].map(z => cir([-85, z], 7 * K)), [-40, 40].map(z => [17, -17].map(x => cir([x, z], 7 * K)))]],
        ['[습뢰] 느린 줄이 뒤늦게 도착: 빠른 줄이 지나간 가운데 줄이면 안전.', { s: '넘어감', cast: '습뢰', by: AV, face: null, mv: GP([-72, 0], 10, 12), sw: '넘어가지 않으면 느린 줄에 맞음.' }, [[-40, 40].map(z => [-51, -85].map(x => cir([x, z], 7 * K)))]]
      ], { D: ELG, kp: ['번개 두른 분신 = 빠름', '느린 줄 → 빠른 줄로 넘어가기'] }),

      C('되풀이 = 창조 → 뇌광 둘 → 첨탑 → 강타 → 분열체', 'Loop', '비레고의 망치', '분열체 뒤에 비호를 한 번 더 쓰고 창조부터 다시 돎 · 둘째부터는 첫 망치부터 보라 망치가 함께 나오고, 뇌광이 두 번 이어진 뒤 첨탑 · 강타에는 번개가 있을 때도 없을 때도 있음 → 비레고의 증강 시전이 보였는지로 구분', [
        ['[비레고의 비호] 탱커 부채꼴로 다시 시작: T1 경감 · 나머지는 앞을 비움.', { s: '비호', cast: '비레고의 비호', mk: ['T1'], mkc: RED, mv: Object.assign({}, HB, { T2: [42, 6] }) }, [ELG.map(keep), cone(C0, 0, 90, 10 * K)]],
        ['[뇌광] 이번에는 첫 망치부터 보라 망치가 함께: 망치가 서쪽 → 보라 줄도 동쪽으로 한 칸.', { s: '첫 뇌광', cast: '뇌광', mv: { T1: [-36, -30], D1: [-34, -14], H1: [-40, 40], D3: [-28, 56], T2: [-14, -34], D2: [-30, 14], H2: [-16, 40], D4: [-30, 74] } }, [HOLE(F0), HAM(FA), hold(U(PH, [0, 80], 9, PUR), 1), vert(40, 10 * K, 'warn', { c: PUR })]],
        ['[뇌광] 바닥이 밀린 뒤 동쪽 세로 줄에 번개: 가운데 세로 줄이면 바닥도 남고 안전.', { s: '번개', cast: '뇌광', bm: { [PH]: [40, 80] }, mv: { T1: [0, -34], D1: [-12, -20], T2: [12, -26], D2: [12, 24], H1: [-12, 52], H2: [12, 52], D3: [-12, 34], D4: [0, 68] } }, [HOLE(FA), vert(40, 10 * K)]],
        ['[비레고의 첨탑] 뇌광이 한 번 더 온 뒤 첨탑: 망치 쪽을 보고 새로 생기는 바깥 칸으로.', { s: '첨탑', cast: '비레고의 첨탑', face: 180, bm: { [BR]: { to: [0, -90], leap: 1 } }, mv: GP([-81, 0], 8, 14) }, [HOLE(FN), HAM(FN), band([0, -100], [0, 100], 30 * K)]],
        ['[비레고의 증강] 시전이 보이면 다음 강타에 번개가 붙음: 안 보이면 넉백만 있음.', { s: '구분', cast: '비레고의 증강', bm: { [BR]: C0 }, mv: HB }, [[0, 90, 180, 270].map(a => cone(C0, a, 45, 40, 'warn', { c: SKY }))]]
      ], { kp: ['둘째부터 뇌광 두 번', '증강을 봤으면 번개 강타'], roles: { T1: '비호 경감' } })
    ] };

  /* ---------- 2. 랄거의 특사 (둥근 판 반지름 25m) ---------- */
  BASED = () => [U(EM, C0, 13, EMC)]; BY = EM; FACE = 'T1';
  const HE = { T1: [0, -32], T2: [24, -30], D1: [-22, 22], D2: [22, 22], H1: [-30, 46], H2: [30, 46], D3: [-12, 50], D4: [12, 50] };
  const Q2 = (k, o) => [cone(C0, 45, 90, 100, k, o), cone(C0, 225, 90, 100, k, o)];
  const EL = [-80, 0], ER = [80, 0];
  const BLT = (i, k) => [EL, ER].map(p => i === 0 ? cir(p, 40, k) : don(p, 40 * i, 40 * (i + 1), k));
  const A2 = { id: 'my1b', name: '랄거의 특사', color: EMC,
    wake: '비레고 다음 길목을 지키는 중간 보스. 바닥 예고가 거의 끝에만 보이니 시전 이름과 번개 구체가 그리는 선을 보고 먼저 움직임.',
    cards: [
      C('파괴번개 베기(앞쪽 절반) → 천뢰(전체) → 파괴신 베기(탱커)', 'Destructive Static · Bolts from the Blue · Destructive Strike', '파괴번개 베기', '파괴번개 베기 = 보스 앞쪽 180도 전부 → 등 뒤로 · 바닥 예고는 터지기 직전에만 보임 · 천뢰 = 피할 수 없는 전체 피해 · 파괴신 베기 = 탱커에게 넓은 부채꼴(13m)', [
        ['[파괴번개 베기] 긴 시전: 이름을 보면 바로 등 뒤로 모임.', { s: '등 뒤로', cast: '파괴번개 베기', face: 0, mv: { T1: [-16, 24], T2: [16, 24], D1: [-34, 26], D2: [34, 26], H1: [-24, 46], H2: [24, 46] }, tg: TGT(EM) }, [cone(C0, 0, 180, 100, 'warn')]],
        ['[파괴번개 베기] 앞쪽 절반이 모두 터짐: 등 뒤면 안전.', { s: '절반', cast: '파괴번개 베기', face: 0, sw: '예고가 늦게 보여서 보고 움직이면 늦음.' }, [cone(C0, 0, 180, 100)]],
        ['[천뢰] 피할 수 없는 전체 피해: 광역 치유.', { s: '전체', cast: '천뢰', tint: FLASH, mv: HE }],
        ['[파괴신 베기] 탱커에게 넓은 부채꼴: T1만 앞에 서서 경감 · 나머지는 등 뒤.', { s: '탱커', cast: '파괴신 베기', mk: ['T1'], mkc: RED, mv: Object.assign({}, HE, { T2: [44, 8] }) }, [cone(C0, 0, 120, 13 * K)]]
      ], { start: RG(C0, 60), D: RMK, kp: ['베기 이름 → 등 뒤로', '파괴신 베기 = 탱커만 앞'], roles: { T1: '파괴신 베기 경감', H1: '광역 치유', H2: '광역 치유' } }),

      C('파괴번개 구체 = 구체 둘이 그린 선 안쪽이 터짐 → 낙뢰(발밑 원)', 'Destructive Charge · Lightning Bolt', '파괴번개 구체', '구체 둘이 가운데에서 벽까지 갔다가 벽을 따라 한쪽으로 돌고 다시 가운데로 돌아옴 = 선으로 둘러싼 두 칸(마주 보는 90도 둘)이 터짐 → 선이 없는 두 칸으로 · 낙뢰 = 여러 명 발밑 6m 원이 세 번 이어짐 · 도는 방향은 예시', [
        ['[파괴번개 구체] 구체 둘이 북쪽과 남쪽 벽으로 나아감: 바닥에 선이 그려짐.', { s: '벽으로', cast: '파괴번개 구체', mv: Object.assign({}, HE, { T1: [-24, -26] }), bm: { [OB]: [0, -88], [OB + '#2']: [0, 88] } }, [US(OB, [[0, -26], [0, 26]], 6, YEL).map(u => hold(u, 2)), hold(te(EM, OB, C0, [0, -88], YEL), 0), hold(te(EM, OB + '#2', C0, [0, 88], YEL), 0)]],
        ['[파괴번개 구체] 벽을 따라 시계 방향(예시)으로 돎: 지나간 두 칸이 위험 · 나머지 칸으로.', { s: '벽을 따라', cast: '파괴번개 구체', bm: { [OB]: [P(22, 88), P(45, 88), P(68, 88), P(90, 88)], [OB + '#2']: [P(202, 88), P(225, 88), P(248, 88), P(270, 88)] }, mv: { T1: P(315, 32), T2: P(335, 42), D1: P(135, 32), D2: P(115, 34), H1: P(150, 56), H2: P(120, 58), D3: P(140, 48), D4: P(130, 72) } }, [Q2('warn')]],
        ['[파괴번개 구체] 구체가 가운데로 돌아오자마자 두 칸이 터짐: 선이 없는 칸이면 안전.', { s: '두 칸', cast: '파괴번개 구체', bm: { [OB]: [16, 0], [OB + '#2']: [-16, 0] }, sw: '구체가 돌아오는 순간이 신호.' }, [Q2('bad')]],
        ['[낙뢰] 바로 여러 명 발밑에 6m 원: 한 걸음씩 옆으로 옮김.', { s: '발밑 원', cast: '낙뢰', mv: { D1: [-6, 20], D3: [30, 72], H2: [74, 14], D2: [30, -22], H1: [0, 56], D4: [76, 52], T1: [-30, -36] } }, [[[P(135, 32)], [P(140, 48)], [P(120, 58)]].map(([p]) => cir(p, 6 * K))]],
        ['[낙뢰] 원이 두 번 더 이어짐: 겹치지 않게 계속 조금씩 움직임.', { s: '이어지는 원', cast: '낙뢰', mv: { D1: [20, 2], D3: [52, 50], H2: [50, -6], D2: [36, -34], T2: [10, -46] } }, [[[-6, 20], [30, 72], [74, 14]].map(p => cir(p, 6 * K))]]
      ], { kp: ['선으로 둘러싼 칸 = 위험', '낙뢰 세 번은 한 걸음씩'] }),

      C('파괴번개 구체 + 파괴번개 베기(남은 칸 가운데 뒤쪽 하나)', 'Destructive Charge · Destructive Static', '파괴번개 베기', '둘째 구체 때는 바로 이어서 앞쪽 절반을 벰 → 선이 없는 두 칸 가운데 보스 등 뒤 칸을 고르면 둘 다 안전 · 방향은 예시', [
        ['[파괴번개 구체] 구체가 북동 · 남서 두 칸을 둘러쌈(예시): 남은 칸은 북서와 남동.', { s: '구체 확인', cast: '파괴번개 구체', mv: { T1: P(140, 28), T2: P(120, 28), D1: P(150, 36), D2: P(116, 44), H1: P(150, 56), H2: P(120, 58), D3: P(140, 48), D4: P(130, 72) }, face: 0, bm: { [OB]: [P(0, 88), P(22, 88), P(45, 88), P(68, 88), P(90, 88)], [OB + '#2']: [P(180, 88), P(202, 88), P(225, 88), P(248, 88), P(270, 88)] } }, [US(OB, [[0, -26], [0, 26]], 6, YEL).map(u => hold(u, 1)), Q2('warn')]],
        ['[파괴번개 구체] 두 칸이 터짐: 보스 등 뒤쪽인 남동쪽 칸에 그대로.', { s: '두 칸', cast: '파괴번개 구체', face: 0, bm: { [OB]: [16, 0], [OB + '#2']: [-16, 0] } }, [Q2('bad'), cone(C0, 0, 180, 100, 'warn')]],
        ['[파괴번개 베기] 곧바로 앞쪽 절반이 터짐: 등 뒤 칸이라 움직이지 않아도 안전.', { s: '앞쪽 절반', cast: '파괴번개 베기', face: 0, sw: '북서쪽 칸에 있으면 바로 이어진 베기에 맞음.' }, [cone(C0, 0, 180, 100)]]
      ], { kp: ['빈 두 칸 가운데 등 뒤 칸'] }),

      C('고리번개 = 양쪽 원 → 안에서 밖으로 번지는 고리', 'Boltloop', '고리번개', '마주 보는 두 곳에 10m 원 → 10~20m 고리 → 20~30m 고리가 차례로 번짐 → 첫 원 바로 밖에 섰다가 터지면 그 안으로 · 두 곳의 자리는 예시', [
        ['[고리번개] 서쪽과 동쪽(예시)에 10m 원 예고: 가까운 원 바로 밖에 섬.', { s: '원 예고', cast: '고리번개', mv: GP([28, 8], 7.5, 38) }, [BLT(0, 'warn')]],
        ['[고리번개] 두 원이 터짐: 터지자마자 그 안으로 달림.', { s: '첫 원', cast: '고리번개' }, [BLT(0, 'bad')]],
        ['[고리번개] 10~20m 고리: 방금 터진 원 안이면 안전.', { s: '둘째 고리', cast: '고리번개', mv: GP([74, 0], 10, 14), sw: '첫 원이 터진 뒤 그 자리는 다시 터지지 않음.' }, [BLT(1, 'bad')]],
        ['[고리번개] 20~30m 고리: 안에 그대로 있음.', { s: '셋째 고리', cast: '고리번개' }, [BLT(2, 'bad')]],
        ['[되풀이] 파괴신 베기 · 천뢰 뒤 구체와 낙뢰가 다시 이어짐: 제자리로.', { s: '되풀이', mv: HE, tg: TGT(EM) }]
      ], { kp: ['원 밖 → 터지면 안으로'] })
    ] };

  /* ---------- 3. 랄거 (손바닥 모양 판 · 1m = 3.2) ---------- */
  const R = 3.2, WR = [-7, -108], PC = [-7, -30], CE = [44, -80], CW = [-58, -80];
  // 손바닥 = 네모 판, 손가락 = 판 남쪽에 이은 좁은 길. 글 · 그림 좌표는 「손바닥 자리」로 적고 MOVE 가 한꺼번에 옮김(가운데 맞춤 · 0.86배)
  const FG = [[[-7, -95.6], [-7, 41.6], 125.6], [[16.8, 40], [16.8, 100], 21], [[-31.2, 40], [-31.2, 100], 21], [[49, 26], [66, 74], 20], [[-54, 12], [-94, 80], 21]].map(([a, b, w]) => ({ plat: 'path', from: a, to: b, w, h: 0.4 }));
  const ZQ = 0.86, MP = p => [r1((p[0] + 7) * ZQ), r1((p[1] + 27) * ZQ)], isP = v => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number';
  // 넘치는 장판: 손바닥(네모)에서 자르고, 손가락 위에는 덮는 만큼만 띠로 이어 그림 → 낭떠러지에는 안 그림
  const INZ = (z, p) => { if (z.z === 'c') return Math.hypot(p[0] - z.xy[0], p[1] - z.xy[1]) < z.r; if (z.z === 'cone') { const x = p[0] - z.xy[0], y = p[1] - z.xy[1], a = Math.atan2(x, -y) * 180 / Math.PI - z.dir; return Math.hypot(x, y) < z.len && Math.abs(((a % 360) + 540) % 360 - 180) < z.w / 2; }
    const dx = z.b[0] - z.a[0], dy = z.b[1] - z.a[1], L = Math.hypot(dx, dy), t = ((p[0] - z.a[0]) * dx + (p[1] - z.a[1]) * dy) / L, s = Math.abs((p[0] - z.a[0]) * dy - (p[1] - z.a[1]) * dx) / L; return t > 0 && t < L && s < z.w / 2; };
  const PALM = c => { const F = c.d.filter(o => o.plat === 'path').slice(1), M = {}, out = [];
    c.d.forEach(z => { out.push(z); if (!/^(c|cone|band)$/.test(z.z || '') || z.on || !/^(bad|warn)$/.test(z.k) || (z.z === 'c' && (z.r < 30 && Math.abs(z.xy[0]) > 54 || z.r < 30 && Math.abs(z.xy[1]) > 59 || Math.max(Math.abs(z.xy[0]) - 54, Math.abs(z.xy[1]) - 59) + z.r <= 0))) return; z.clip = 1;
      F.forEach((f, i) => { for (let j = 0; j <= 60; j++) { const t = j / 60, p = [f.from[0] + (f.to[0] - f.from[0]) * t, f.from[1] + (f.to[1] - f.from[1]) * t]; if ((Math.abs(p[0]) < 54 && Math.abs(p[1]) < 59) || !INZ(z, p)) continue; const k = [i, z.sq, z.gq, z.k].join('|'), m = M[k] || (M[k] = { p, q: p, w: f.w, k: z.k, sq: z.sq, gq: z.gq, t0: t, t1: t }); if (t < m.t0) { m.t0 = t; m.p = p; } if (t > m.t1) { m.t1 = t; m.q = p; } } }); });
    Object.values(M).forEach(m => { if (Math.hypot(m.p[0] - m.q[0], m.p[1] - m.q[1]) > 3) out.push({ z: 'band', a: m.p.map(r1), b: m.q.map(r1), w: m.w, k: m.k, sq: m.sq, gq: m.gq, nc: 1 }); }); c.d = out; };
  const MOVE = ph => { const deep = v => isP(v) ? MP(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v;
    ph.cards.forEach(c => { c.start = deep(c.start); c.d = c.d.map(o => { if (o.arena) return o; const n = Object.assign({}, o); ['xy', 'a', 'b', 'from', 'to'].forEach(k => { if (isP(n[k])) n[k] = MP(n[k]); }); if (n.te) n.te = n.te.map(MP); if (n.z || n.plat) { ['r', 'r1', 'r2', 'w', 'len'].forEach(k => { if (typeof n[k] === 'number' && !(n.z === 'cone' && k === 'w')) n[k] = r1(n[k] * ZQ); }); if (n.z) { delete n.clip; n.nc = 1; } } return n; }); PALM(c);
      c.seq.forEach(q => { if (q.mv) q.mv = deep(q.mv); if (q.bm) q.bm = deep(q.bm); if (q.kb) q.kb = Object.assign({}, q.kb, { d: r1(q.kb.d * ZQ), wall: false }); }); }); return ph; };
  BASED = () => [{ arena: 'rect', w: 54, h: 59, rail: false }, ...FG, U(RL, WR, 14, RLC)]; BY = RL; FACE = 180;
  const HR = { T1: [-7, -54], T2: [16, -52], D1: [-30, -52], D2: [38, -50], H1: [-36, 4], H2: [26, 4], D3: [-18, 18], D4: [6, 18] };
  const F2 = (c, sx, sy) => Object.fromEntries(R8.map((r, i) => [['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'][i], [r1(c[0] + (i % 2 ? sx : -sx)), r1(c[1] + ((i >> 1) - 1.5) * sy)]]));
  const HE2 = k => band([33.5, -96], [33.5, 104], 81, k), HW2 = k => band([-52, -96], [-52, 104], 90, k);
  const PORT = (rE, o = 2) => [hold(U(FR, [rE ? 28 : -42, -116], 9, RED), o), hold(U(FB, [rE ? -42 : 28, -116], 9, BLU), o)];
  const RINGS = (rE, h = 1) => [hold(cir([rE ? 24 : -38, -10], 20, 'buf', { c: RED, t: '빨강' }), h), hold(cir([rE ? -38 : 24, -10], 20, 'buf', { c: BLU, t: '파랑' }), h)];
  const SHE = [[-30, 266.9], [-46.5, 269.6], [-26.2, 292.9], [-2.8, 283.5], [-37.4, 283.7], [1.6, 271.5], [-18.8, 278.8], [-12.3, 298.3], [-34.1, 250.5]].map(([x, z]) => [r1((x + 15) * R), r1((z - 275) * R)]);
  const BZ = off => [0, 90, 180, 270].map(a => cone(PC, a + off, 45, 170));
  const BW = off => [0, 90, 180, 270].map(a => cone(PC, a + off, 45, 170, 'warn'));
  const PM = [['A', -7, -62], ['B', 42, -30], ['C', -7, 30], ['D', -56, -30], ['1', -58, -84], ['2', 44, -84], ['3', 16.8, 90], ['4', -31.2, 90]].map(([k, x, y]) => ({ m: k, xy: [x, y] }));
  const LN = (c, a, sx, sy) => Object.fromEntries(R8.map((r, i) => { const s = (i % 2 ? sx : -sx), l = ((i >> 1) - 1.5) * sy; return [r, [r1(c[0] + Math.sin(rad(a)) * l + Math.cos(rad(a)) * s), r1(c[1] - Math.cos(rad(a)) * l + Math.sin(rad(a)) * s)]]; }));
  const BC1 = [15.6, -20.8];
  const LINE = (a, b, c = GRN) => ({ z: 'arrow', a, b, c, k: 'buf' });
  const A3 = { id: 'my1c', name: '랄거', color: RLC,
    wake: '손바닥 모양 바닥에서 싸움: 북쪽이 손목, 남쪽이 손가락. 가장자리에는 난간이 없어서 밖으로 나가면 바로 떨어짐. 랄거의 주먹이 어느 색을 치는지 보는 싸움.',
    cards: [
      C('신뢰굉천(전체) · 파괴번개 일격(탱커 셋)', 'Lightning Reign · Destructive Bolt', '신뢰굉천', '손바닥 모양 바닥: 북쪽 = 손목 · 남쪽 = 손가락 · 판 밖은 낭떠러지 · 신뢰굉천 = 전체 피해 · 파괴번개 일격 = 세 연합의 탱커 한 명씩에게 강한 일격(3m 원) → 탱커끼리 떨어짐', [
        ['[경기장] 손가락 사이와 바깥은 낭떠러지: 안쪽 손바닥에 모여 시작.', { s: '손바닥', mv: HR }],
        ['[신뢰굉천] 피할 수 없는 전체 피해: 광역 치유.', { s: '전체', cast: '신뢰굉천', tint: FLASH }],
        ['[파괴번개 일격] 탱커에게 작은 원의 강한 일격: 다른 사람과 떨어져서 받음.', { s: '탱커', cast: '파괴번개 일격', mk: ['T1'], mkc: RED, mv: { T1: [-7, -56], D1: [-38, -44], T2: [24, -48] } }, [on('T1', 10)]]
      ], { start: HR, D: PM, kp: ['판 밖 = 낭떠러지', '일격은 탱커끼리 떨어져서'], roles: { T1: '일격 경감', H1: '광역 치유', H2: '탱커 치유' } }),

      C('혜성륜 → 파괴신 창환격 = 주먹이 친 색 쪽 절반', 'Advent of the Eighth · Hand of the Destroyer', '파괴신 창환격', '혜성륜 = 바닥 동서에 빨강 · 파랑 고리가 하나씩 생기고, 랄거 손앞에도 같은 색 작은 고리가 생김 → 손앞에서 어느 색을 치는지 보고 반대 색 바닥으로 · 색 자리는 예시', [
        ['[혜성륜] 바닥 서쪽에 빨강, 동쪽에 파랑 고리(예시): 손앞 작은 고리도 같은 색.', { s: '고리', cast: '혜성륜', mv: HR }, [RINGS(false), PORT(false, 2)]],
        ['[파괴신 창환격] 주먹을 빨강 쪽으로 당김: 반대 색인 파랑 쪽(동쪽)으로 옮김.', { s: '빨강을 침', cast: '파괴신 창환격', beam: { from: RL, to: FR, c: RED }, mv: { T1: [14, -54], T2: [34, -52], D1: [18, -36], D2: [40, -34], H1: [16, 6], H2: [38, 6], D3: [18, 24], D4: [44, 20] } }, [HW2('warn')]],
        ['[파괴신 창환격] 빨강 고리가 있던 서쪽 절반에 큰 주먹이 내려옴: 동쪽이면 안전.', { s: '서쪽 절반', cast: '파괴신 창환격', sw: '바닥에 예고가 늦게 보여서 주먹이 향한 색으로 먼저 움직임.' }, [HW2('bad')]],
        ['[파괴신 창환격] 파랑을 칠 때는 반대: 빨강 고리가 있는 쪽으로 옮김.', { s: '파랑이면', cast: '파괴신 창환격', mv: { T1: [-24, -54], T2: [-44, -52], D1: [-28, -36], D2: [-52, -34], H1: [-26, 6], H2: [-48, 6], D3: [-28, 24], D4: [-52, 20] } }, [RINGS(false, 0), HE2('bad')]]
      ], { kp: ['친 색 바닥 = 위험', '반대 색으로'] }),

      C('파괴의 혜성 = 손목 쪽에 떨어짐 → 손가락 끝으로', 'Broken World', '파괴의 혜성', '손목 쪽 한 곳에 큰 혜성 · 떨어진 곳에 가까울수록 아픔(약 30m) → 혜성에서 가장 먼 손가락 끝으로 달림 · 자리는 예시', [
        ['[파괴의 혜성] 손목 동쪽에 혜성 표시가 생김(예시): 먼 손가락 끝을 정함.', { s: '혜성 표시', cast: '파괴의 혜성', mv: HR }, [cir(CE, 30 * R, 'warn'), hold(U(CM, CE, 11, '#e08040', { float: 40 }), 0)]],
        ['[파괴의 혜성] 서쪽 손가락 끝까지 달림: 가까울수록 크게 아픔.', { s: '손가락 끝으로', cast: '파괴의 혜성', mv: F2([-31, 64], 5.5, 13) }, [cir(CE, 30 * R, 'warn')]],
        ['[파괴의 혜성] 떨어지며 전체가 피해를 받음: 끝에서 버티고 광역 치유.', { s: '떨어짐', cast: '파괴의 혜성', tint: HOT }, [cir(CE, 30 * R), U(CM, CE, 11, '#e08040')]]
      ], { kp: ['혜성에서 가장 먼 손가락 끝'], roles: { H1: '맞은 뒤 광역 치유' } }),

      C('파군의 유성 = 크게 밀려남 → 손가락과 곧게 이어진 화살표', "Rhalgr's Beacon", '파군의 유성', '손바닥에 떨어진 별에서 50m 밀려남(넉백 방지가 듣지 않음) · 바닥 초록 화살표 가운데 손가락과 곧게 이어진 것 위에 서면 손가락 끝에서 멈춤 · 비스듬히 가로지르는 화살표는 떨어짐 · 별 바로 밑 10m 원도 피함 · 자리는 예시', [
        ['[파군의 유성] 떨어질 자리에 원과 초록 화살표가 보임: 손가락과 곧게 이어진 줄을 찾음.', { s: '화살표 찾기', cast: '파군의 유성', mv: HR }, [cir(BC1, 10 * R, 'warn'), LINE([16, 14], [16, 86]), LINE([32, 8], [62, 62]), LINE([-1, 6], [-32, 56]), LINE([-16, -14], [-78, 0])]],
        ['[파군의 유성] 원 바로 밖에 섬: 남쪽 손가락으로 곧게 뻗은 화살표 위에 두 줄로.', { s: '줄 위에', cast: '파군의 유성', mv: F2([16.8, 26], 5.5, 8), sw: '화살표가 손가락을 비스듬히 지나면 옆으로 떨어짐.' }, [cir(BC1, 10 * R, 'warn'), LINE([16, 14], [16, 86])]],
        ['[파군의 유성] 별이 떨어지며 멀리 밀려남: 손가락 끝에서 멈춤.', { s: '밀려남', cast: '파군의 유성', kb: { dir: 180, d: 58, arrow: true } }, [cir(BC1, 10 * R)]],
        ['[기본 자리] 멈춘 뒤 바로 손바닥 안쪽으로 돌아옴: 다음 혜성륜을 준비.', { s: '복귀', mv: HR, tg: TGT(RL) }]
      ], { kp: ['손가락과 곧은 화살표 위에', '넉백 방지 안 통함'] }),

      C('혜성륜 + 파괴의 혜성 ① 혜성 쪽 색을 칠 때 = 혜성이 깨짐', 'Hand of the Destroyer · Broken Shards', '파괴신 창환격', '손목 쪽에 혜성이 떠 있을 때 그 앞의 색을 치면 혜성이 깨져 조각이 손가락 쪽 전체로 흩어짐(20m 원 아홉) → 먼저 반대쪽에서 주먹을 피하고, 바로 혜성이 있던 손목 쪽 자리로 · 처음 나올 때는 빨강 고리 하나뿐이라 언제나 깨짐 · 동쪽은 예시', [
        ['[파괴의 혜성] 혜성이 손목 동쪽에 떠 있고 같은 쪽 고리가 빨강: 손앞을 봄.', { s: '혜성 + 고리', cast: '파괴의 혜성', mv: HR }, [RINGS(true, 0), PORT(true, 1), hold(U(CM, CE, 11, '#e08040', { float: 40 }), 1)]],
        ['[파괴신 창환격] 빨강을 침: 혜성이 깨질 차례 · 먼저 서쪽 절반으로 비켜섬.', { s: '빨강 = 깨짐', cast: '파괴신 창환격', beam: { from: RL, to: FR, c: RED }, mv: { T1: [-24, -72], T2: [-24, -58], D1: [-40, -66], D2: [-40, -50], H1: [-24, -30], H2: [-42, -32], D3: [-26, -44], D4: [-54, -48] } }, [HE2('warn')]],
        ['[파괴신 창환격] 동쪽 절반이 터지며 혜성이 깨짐: 터지자마자 동쪽 손목으로 달릴 준비.', { s: '동쪽 절반', cast: '파괴신 창환격' }, [HE2('bad')]],
        ['[파괴의 혜성] 조각 아홉이 흩어질 자리: 혜성이 있던 손목 동쪽 구석으로 모임.', { s: '손목 구석으로', cast: '파괴의 혜성', mv: GP([36, -85], 10, 11), sw: '조각은 손가락 쪽 전체에 퍼지고 혜성 밑만 비어 있음.' }, [SHE.map(p => cir(p, 20 * R, 'warn'))]],
        ['[파괴의 혜성] 조각이 한꺼번에 터짐: 손목 구석이면 안전.', { s: '조각', cast: '파괴의 혜성', tint: HOT }, [SHE.map(p => cir(p, 20 * R))]]
      ], { kp: ['혜성 쪽 색을 치면 = 혜성 밑이 안전', '반대쪽 절반 → 혜성 자리'] }),

      C('혜성륜 + 파괴의 혜성 ② 반대쪽 색을 칠 때 → 백뢰(산개)', 'Hand of the Destroyer · Broken World · Lightning Storm', '파괴신 창환격', '혜성 반대쪽 색을 치면 혜성은 그대로 떨어짐 → 주먹을 피할 수 있는 혜성 쪽 절반 가운데 가장 먼 손가락 끝으로 · 거의 동시에 떨어짐 · 이어서 백뢰(5m 원 산개)가 올 수 있음 · 동쪽은 예시', [
        ['[파괴의 혜성] 혜성은 손목 동쪽, 그쪽 고리가 빨강: 손앞을 봄.', { s: '혜성 + 고리', cast: '파괴의 혜성', mv: HR }, [RINGS(true, 0), PORT(true, 1), hold(U(CM, CE, 11, '#e08040', { float: 40 }), 1)]],
        ['[파괴신 창환격] 파랑을 침: 혜성은 안 깨짐 · 동쪽 손가락 끝으로 멀리 달림.', { s: '파랑 = 그대로', cast: '파괴신 창환격', beam: { from: RL, to: FB, c: BLU }, mv: F2([16.8, 68], 5.5, 13) }, [HW2('warn'), cir(CE, 30 * R, 'warn')]],
        ['[파괴의 혜성] 서쪽 절반과 혜성이 거의 함께 터짐: 혜성에서 먼 손가락 끝이면 안전.', { s: '함께 터짐', cast: '파괴의 혜성', tint: HOT }, [HW2('bad'), cir(CE, 30 * R), U(CM, CE, 11, '#e08040')]],
        ['[백뢰] 바로 모두에게 5m 원: 손바닥으로 돌아와 서로 떨어짐.', { s: '산개', cast: '백뢰', mk: 'all', mkc: YEL, mv: { T1: [-7, -56], T2: [30, -50], D1: [-44, -50], D2: [44, -14], H1: [-48, 14], H2: [18, 60], D3: [-31, 64], D4: [0, 8] } }, [R8.map(r => on(r, 5 * R))]]
      ], { kp: ['안 깨지면 = 혜성 쪽 손가락 끝', '백뢰는 서로 떨어지기'], roles: { H1: '맞은 뒤 광역 치유' } }),

      C('굉뢰의 지팡이 = 얇은 부채꼴 넷 → 사이 넷 + 소유성(발밑 원)', 'Bronze Work · Bronze Lightning · Striking Meteor', '굉뢰', '보스가 손바닥 가운데로 뛰어와 45도 부채꼴 넷을 두 번 · 두 번째는 첫 부채꼴의 사이 → 첫 부채꼴 사이에 섰다가 터지면 옆으로 한 걸음 · 두 번째와 함께 소유성(6m 원)이 사람 발밑에 떨어짐 · 방향은 예시', [
        ['[굉뢰의 지팡이] 보스가 손바닥 가운데로 뜀: 부채꼴 예고 사이에 섬.', { s: '사이에', cast: '굉뢰의 지팡이', face: 0, bm: { [RL]: { to: PC, leap: 1 } }, mv: { T1: P(45, 26, PC), D1: P(48, 40, PC), T2: P(135, 26, PC), D2: P(138, 40, PC), H1: P(225, 26, PC), D3: P(222, 40, PC), H2: P(315, 26, PC), D4: P(312, 40, PC) } }, [BW(0)]],
        ['[굉뢰] 첫 부채꼴 넷이 터짐: 터지자마자 옆 칸으로 한 걸음.', { s: '첫 넷', cast: '굉뢰', face: 0 }, [BZ(0)]],
        ['[굉뢰] 처음 서 있던 사이가 터짐: 옆 칸으로 옮겼으면 안전.', { s: '둘째 넷', cast: '굉뢰', face: 0, mv: { T1: P(2, 26, PC), D1: P(4, 42, PC), T2: P(92, 26, PC), D2: P(94, 42, PC), H1: P(182, 26, PC), D3: P(178, 42, PC), H2: P(272, 26, PC), D4: P(268, 42, PC) } }, [BZ(45)]],
        ['[소유성] 옮긴 자리 발밑에 6m 원: 한 번 더 걸어 나옴.', { s: '소유성', cast: '소유성', face: 0, mv: { T1: P(38, 25, PC), T2: P(128, 25, PC), H1: P(218, 25, PC), H2: P(308, 25, PC), D1: P(44, 46, PC), D2: P(134, 48, PC), D3: P(222, 46, PC), D4: P(312, 46, PC) }, sw: '부채꼴만 보고 멈추면 발밑 원에 맞음.' }, [[P(4, 42, PC), P(94, 42, PC), P(178, 42, PC), P(268, 42, PC)].map(p => cir(p, 6 * R))]]
      ], { kp: ['사이 → 터진 자리로', '옮긴 뒤 발밑 원까지'] }),

      C('번개지옥 구체 + 파군의 유성 = 구체 없는 손가락으로', 'Hell of Lightning · Rhalgr\'s Beacon', '번개지옥 구체', '손가락 몇 곳에 보라 번개 구체가 놓이고 잠시 뒤 8m 원으로 터짐 · 이어서 파군의 유성으로 밀려남 → 화살표가 곧게 이어지면서 구체가 없는 손가락을 고름 · 구체 자리는 예시', [
        ['[번개지옥 구체] 손가락 두 곳에 번개 구체: 비어 있는 손가락을 확인.', { s: '구체 확인', cast: '번개지옥 구체', bm: { [RL]: { to: WR, leap: 1 } }, mv: HR }, [US(OB, [[16.8, 78], [-78, 58]], 7, PUR).map(u => hold(u, 3)), [[16.8, 78], [-78, 58]].map(p => hold(cir(p, 8 * R, 'warn'), 2))]],
        ['[파군의 유성] 남쪽 손가락은 구체가 막음: 동쪽 손가락과 곧게 이어진 화살표를 고름.', { s: '줄 고르기', cast: '파군의 유성', mv: LN([41, 25], 151, 5.5, 8) }, [cir(BC1, 10 * R, 'warn'), hold(LINE([37, 17], [64, 66]), 0)]],
        ['[파군의 유성] 크게 밀려나 동쪽 손가락 끝에서 멈춤: 구체 원 밖이라 안전.', { s: '밀려남', cast: '파군의 유성', kb: { dir: 151, d: 40, arrow: true } }, [cir(BC1, 10 * R)]],
        ['[방전] 구체가 8m 원으로 터짐: 터진 뒤 손바닥 안쪽으로 돌아옴.', { s: '방전', cast: '방전', by: OB, face: 180 }, [[[16.8, 78], [-78, 58]].map(p => cir(p, 8 * R))]]
      ], { B: { [RL]: PC }, kp: ['구체 없는 손가락 + 곧은 화살표'] })
    ] };

  /* ---------- 4. 아글라이아 사자들 (둥근 판 반지름 25m · 1m = 4) ---------- */
  const L = 4, PLI = [-30, 0], PLS = [30, 0];
  BASED = () => [U(LI, PLI, 13, LIC, { look: 180 }), U(LS, PLS, 12, LSC, { look: 180 })]; BY = LI; FACE = null;
  const HL = { T1: [-30, 34], T2: [30, 34], D1: [-54, 22], D2: [54, 22], H1: [-14, 56], H2: [14, 56], D3: [-34, 60], D4: [34, 60] };
  const OUT = { T1: [48, 26], T2: [34, 38], D1: [58, 11], D2: [52, 42], H1: [60, -16], H2: [48, -34], D3: [71, 28], D4: [74, -2] };
  const DOT = (a, b) => ({ mk: { [a]: 1, [b]: 2 }, mkc: ORA }); // 머리 위 점: a = 하나(먼저) · b = 둘(나중)
  const IN = RG(PLS, 19.5, 180);
  const A4 = { id: 'my1d', name: '아글라이아 사자들', color: LIC,
    wake: '수사자와 암사자가 함께 나옴. 머리 위 점의 개수가 공격 순서: 점 하나가 먼저, 점 둘이 나중.',
    cards: [
      C('쌍염법(전체) · 생명의 불(체력 맞추기) = 고르게 깎기', 'Double Immolation · Rejuvenating Spark', '쌍염법', '쌍염법 = 둘이 함께 쓰는 전체 피해 · 두 사자의 체력 차이가 벌어지면 생명의 불로 체력을 다시 맞춤 → 함께 깎다가 막판에 수사자부터 · 자리는 예시', [
        ['[쌍염법] 두 사자가 함께 전체 피해: 광역 치유.', { s: '전체', cast: '쌍염법', tint: HOT, mv: HL }],
        ['[생명의 불] 한쪽만 깎으면 체력을 다시 맞춤: 두 마리를 함께 공격.', { s: '함께 깎기', cast: '생명의 불', tg: { T1: LI, D1: LI, D3: LI, H1: LI, T2: LS, D2: LS, D4: LS, H2: LS } }, [te(LI, LS, PLI, PLS, ORA)]],
        ['[기본 자리] 막판에는 수사자부터 처치: 남은 암사자의 고리 공격은 붙은 채로 피할 수 있음.', { s: '수사자부터', tg: TGT(LI) }]
      ], { start: RG(C0, 70), D: RMK, kp: ['둘을 고르게', '막판에 수사자 먼저'], roles: { T1: '수사자', T2: '암사자', H1: '광역 치유' } }),

      C('화염 발톱 = 수사자 원 · 암사자 고리 (점 순서대로)', 'Slash and Burn', '화염 발톱', '수사자 = 둘레 14m 원 · 암사자 = 발밑 6m 만 빼고 넓은 고리 · 두 장판이 겹쳐 보이지만 머리 위 점 하나가 먼저, 점 둘이 3초쯤 뒤 → 순서대로 안전한 곳을 옮김', [
        ['[화염 발톱] 수사자 머리 위에 점 하나(예시): 먼저 터질 수사자 원 밖으로.', Object.assign({ s: '수사자 먼저', cast: '화염 발톱', mv: OUT }, DOT(LI, LS)), [cir(PLI, 14 * L, 'warn'), don(PLS, 6 * L, 30 * L, 'warn')]],
        ['[화염 발톱] 수사자 둘레 14m 원이 터짐: 터지자마자 암사자 발밑으로.', { s: '원', cast: '화염 발톱' }, [cir(PLI, 14 * L)]],
        ['[화염 발톱] 이어서 암사자 고리: 암사자 발밑 6m 안이면 안전.', { s: '고리', cast: '화염 발톱', by: LS, mv: IN, sw: '고리는 바닥 거의 전체를 덮어서 발밑 말고는 피할 곳이 없음.' }, [don(PLS, 6 * L, 30 * L)]],
        ['[화염 발톱] 암사자가 점 하나면 거꾸로: 발밑에서 시작해 고리가 터지면 밖으로.', Object.assign({ s: '거꾸로', cast: '화염 발톱', by: LI, mv: OUT }, DOT(LS, LI)), [cir(PLI, 14 * L)]]
      ], { kp: ['점 하나 = 먼저', '수사자 = 밖 · 암사자 = 발밑'] }),

      C('굉염법 = 바라보는 쪽 절반 두 번 (점 순서대로)', 'Roaring Blaze', '굉염법', '두 사자가 저마다 바라보는 쪽 절반(180도)을 태움 · 점 하나가 먼저, 3초쯤 뒤 점 둘 → 먼저 터지는 사자의 등 뒤에 섰다가, 터진 쪽으로 넘어가 다음을 피함 · 방향은 예시', [
        ['[굉염법] 암사자가 점 하나로 남쪽을, 수사자가 점 둘로 북쪽을 봄: 암사자 등 뒤 북쪽으로.', Object.assign({ s: '암사자 먼저', cast: '굉염법', by: LS, uface: { [LS]: 180, [LI]: 0 }, bm: { [LI]: [-36, 24], [LS]: [36, -24] }, mv: GP([4, -56], 12, 14) }, DOT(LS, LI)), [cone([36, -24], 180, 180, 240, 'warn')]],
        ['[굉염법] 암사자 앞 남쪽이 터짐: 터지자마자 남쪽으로 달림.', { s: '남쪽', cast: '굉염법', by: LS }, [cone([36, -24], 180, 180, 240), cone([-36, 24], 0, 180, 240, 'warn')]],
        ['[굉염법] 이어서 수사자 앞 북쪽이 터짐: 수사자 등 뒤 남쪽이면 안전.', { s: '북쪽', cast: '굉염법', by: LI, mv: GP([0, 56], 12, 14) }, [cone([-36, 24], 0, 180, 240)]],
        ['[기본 자리] 끝나면 다시 두 마리를 함께: 다음 점 순서를 봄.', { s: '복귀', uface: { [LS]: 180, [LI]: 180 }, bm: { [LI]: PLI, [LS]: PLS }, mv: HL }]
      ], { kp: ['점 하나의 등 뒤 → 터진 쪽으로'] }),

      C('한 마리만 남으면 = 화염법(원) 또는 원호 발톱(고리)', 'Trial by Fire · Spinning Slash', '원호 발톱', '하나가 쓰러지면 남은 하나가 원이나 고리, 그리고 굉염법 절반을 번갈아 씀 · 수사자가 남으면 화염법 14m 원이라 멀리, 암사자가 남으면 원호 발톱 고리라 발밑으로 → 수사자를 먼저 잡으면 붙은 채로 공격할 수 있음', [
        ['[원호 발톱] 암사자가 남았을 때 고리: 발밑 6m 안으로 붙음.', { s: '암사자 고리', cast: '원호 발톱', by: LS, hide: [LI], bm: { [LS]: C0 }, mv: RG(C0, 19.5, 180) }, [don(C0, 6 * L, 30 * L)]],
        ['[굉염법] 바라보는 남쪽 절반: 등 뒤로 돌아감.', { s: '절반', cast: '굉염법', by: LS, uface: { [LS]: 180 }, mv: { T1: [0, -20], T2: [20, -20], D1: [-20, -20], D2: [38, -20], H1: [-38, -22], H2: [30, -40], D3: [-22, -40], D4: [4, -40] } }, [cone(C0, 180, 180, 160)]],
        ['[화염법] 수사자가 남았으면 14m 원이라 멀리 물러나야 함: 그래서 수사자부터 잡음.', { s: '수사자 원', cast: '화염법', by: LI, bm: { [LI]: C0 }, hide: [LS], show: [LI], mv: RG(C0, 72) }, [cir(C0, 14 * L)]]
      ], { kp: ['암사자만 남으면 발밑', '수사자만 남으면 멀리'] })
    ] };

  /* ---------- 5. 아제마 (둥근 판 반지름 30m · 1m = 3.33) ---------- */
  const M = 100 / 30, m = v => r1(v * M);
  BASED = () => [U(AZ, C0, 13, AZC)]; BY = AZ; FACE = 'T1';
  const HA = { T1: [0, -32], T2: [24, -28], D1: [-18, 26], D2: [18, 26], H1: [-22, 46], H2: [22, 46], D3: [-8, 52], D4: [8, 52] };
  const COLN = { T1: [0, -32], T2: [9, -48], D1: [-4, 28], D2: [6, 38], H1: [-7, -62], H2: [7, 70], D3: [-6, 52], D4: [6, -80] };
  const SO = [[-65, -50], [-65, 0], [-65, 50], [65, -50], [65, 0], [65, 50]];
  const FXW = (w, k, o) => [band([0, -140], [0, 140], m(w), k, o), band([-140, 0], [140, 0], m(w), k, o)]; // 처음 베기 10m · 남는 불 5m
  const SEC = (i, o) => (i % 2 ? [135, 315] : [225, 45]).map(a => cone(C0, a, 90, 100, 'bad', Object.assign({ r1: m(20) }, o))); // 부채가 지나간 90도 고리 조각 둘
  const QD = (sx, sy, k, o) => band([sx * 58.3, sy < 0 ? -117 : 0], [sx * 58.3, sy < 0 ? 0 : 117], 117, k, o);
  const TRI = k => [0, 120, 240].map(a => { const c = P(a + 180, 72), u = P(a + 90, 1); return band([r1(c[0] - u[0] * 170), r1(c[1] - u[1] * 170)], [r1(c[0] + u[0] * 170), r1(c[1] + u[1] * 170)], 100, k, { c: FIRE }); });
  // 세모 안 무리: a 쪽으로 밀릴 변 가운데에 붙음(앞줄 넷 · 뒷줄 넷)
  const TG = a => Object.fromEntries(R8.map((r, i) => { const v = (i % 4 - 1.5) * (i < 4 ? 4 : 2.8), u = i < 4 ? -18.5 : -13; return [r, [r1(Math.sin(rad(a)) * u + Math.cos(rad(a)) * v), r1(-Math.cos(rad(a)) * u + Math.sin(rad(a)) * v)]]; }));
  const HX = [[-72, -34], [-26, -34], [22, -34], [70, -34], [-50, 8], [-4, 8], [44, 8], [-78, 22], [-28, 50], [20, 50], [66, 46], [0, 86], [-48, 78], [46, 78], [-46, -76], [0, -80], [46, -76], [84, 6], [-4, -8], [-34, -6], [30, -8]];
  const SG = i => HX.filter((_, j) => [0, 2, 1][j % 3] === i);
  const A5 = { id: 'my1e', name: '아제마', color: AZC,
    wake: '태양 불꽃과 신기루의 싸움. 신기루가 불을 어디로 밀어내는지 먼저 보고, 바닥 예고 없이 오는 열화의 돌려차기를 조심.',
    cards: [
      C('신불 태양(전체) · 신의 불꽃(탱커 셋) · 불부채 점화', "Warden's Prominence · Warden's Warmth · Fan Flames", '신불 태양', '신불 태양 = 피할 수 없는 전체 피해 · 신의 불꽃 = 세 연합의 탱커 한 명씩에게 6m 원 → 사람들에게서 떨어짐 · 불부채 점화 = 두 부채에 불을 붙이는 동작이고 피해가 없음 → 다음에 큰 기술이 온다는 신호', [
        ['[신불 태양] 피할 수 없는 전체 피해: 광역 치유.', { s: '전체', cast: '신불 태양', tint: HOT, mv: HA }],
        ['[신의 불꽃] 탱커에게 6m 원의 강한 일격: 북쪽으로 떨어져서 받음.', { s: '탱커', cast: '신의 불꽃', mk: ['T1'], mkc: RED, mv: { T1: [0, -42], T2: [34, 8] } }, [on('T1', m(6))]],
        ['[불부채 점화] 가운데에서 부채에 불을 붙임: 피해 없음 · 다음 기술 이름을 봄.', { s: '신호', cast: '불부채 점화', mv: HA, recolor: { [AZ]: FIRE } }]
      ], { start: RG(C0, 60), D: RMK, kp: ['신의 불꽃 = 탱커만 떨어지기', '불부채 점화 = 다음 큰 기술 신호'], roles: { T1: '신의 불꽃 경감', H1: '광역 치유', H2: '탱커 치유' } }),

      C('양익 홍염풍(양옆) → 홍염 폭발(태양 영기 여섯)', 'Solar Wings · Solar Flair', '양익 홍염풍', '보스 양옆 150도씩 두 부채꼴 → 앞이나 뒤에 섬 · 지나간 자리에 태양 영기 여섯이 남아 잠시 뒤 15m 원으로 터짐 → 가운데 남북 줄이 빔 · 영기 자리는 예시', [
        ['[양익 홍염풍] 양옆 넓은 부채꼴: 앞이나 뒤로 모임.', { s: '앞뒤로', cast: '양익 홍염풍', face: 0, mv: COLN }, [cone(C0, 90, 150, 100, 'warn'), cone(C0, 270, 150, 100, 'warn')]],
        ['[양익 홍염풍] 양옆이 터지고 태양 영기 여섯이 남음: 앞뒤 자리에 그대로.', { s: '양옆', cast: '양익 홍염풍', face: 0 }, [cone(C0, 90, 150, 100), cone(C0, 270, 150, 100), US(SS, SO, 8, FIRE).map(u => hold(u, 1))]],
        ['[홍염 폭발] 태양 영기가 저마다 15m 원으로 터짐: 가운데 남북 줄이면 안전.', { s: '폭발', cast: '홍염 폭발', by: SS, face: 0 }, [SO.map(p => cir(p, m(15)))]]
      ], { kp: ['양옆 = 위험 · 앞뒤로', '영기 여섯이 남음'] }),

      C('양익 홍염풍 + 아지랑이 = 신기루가 태양 영기를 밀어냄', "Solar Wings · Sun's Shine · Haute Air", '부채질', '아지랑이로 나온 신기루가 태양 영기 옆에서 부채질 → 영기가 바라보는 쪽으로 18m 밀려난 뒤 터짐 → 신기루가 서 있던 쪽이 빔 · 사람은 밀려나지 않음 · 나중에는 신기루 방향이 저마다 달라서 하나씩 확인 · 방향은 예시', [
        ['[양익 홍염풍] 먼저 양옆 부채꼴: 앞뒤에서 피함.', { s: '양옆', cast: '양익 홍염풍', face: 0, mv: COLN }, [cone(C0, 90, 150, 100), cone(C0, 270, 150, 100)]],
        ['[아지랑이] 신기루 셋이 서쪽 영기 옆에 나타나 동쪽을 봄: 밀려날 곳을 그려 봄.', { s: '신기루', cast: '아지랑이', face: 0 }, [US(SS, SO, 8, FIRE).map(u => hold(u, 2)), US(HT, [[-87, -48], [-87, 0], [-87, 48]], 8, '#f0a070', { look: 90 }).map(u => hold(u, 2)), [[-55, -50], [-55, 0], [-55, 50]].map(p => LINE(p, [p[0] + 46, p[1]], FIRE))]],
        ['[부채질] 서쪽 영기 셋이 동쪽으로 18m 밀려감: 비워진 서쪽 가장자리로 달림.', { s: '밀려감', cast: '부채질', by: HT, face: 0, bm: { [SS]: [-5, -50], [SS + '#2']: [-5, 0], [SS + '#3']: [-5, 50] }, mv: { T1: [-66, -14], T2: [-72, -38], D1: [-66, 12], D2: [-72, 34], H1: [-80, -26], H2: [-66, 48], D3: [-80, 22], D4: [-66, -58] } }, [[[-5, -50], [-5, 0], [-5, 50]].map(p => cir(p, m(15), 'warn'))]],
        ['[홍염 폭발] 밀려간 자리에서 터짐: 신기루가 서 있던 서쪽이면 안전.', { s: '폭발', cast: '홍염 폭발', by: SS, face: 0, sw: '처음 영기 자리만 보고 가운데 남아 있으면 맞음.' }, [[...SO.slice(3), [-5, -50], [-5, 0], [-5, 50]].map(p => cir(p, m(15)))]]
      ], { kp: ['신기루가 보는 쪽 = 영기가 갈 곳', '신기루가 서 있던 쪽으로'] }),

      C('홍염 부채칼 → 불부채춤 → 불부채춤 마무리', 'Solar Fans · Radiant Rhythm · Radiant Finish', '불부채춤', '불타는 부채 둘이 마주 보는 벽으로 날아가며 폭 10m 줄 → 벽을 따라 90도씩 4번이나 5번(예시는 5번) 돎 → 멈춘 자리에서 25m 원 둘 → 보스 발밑에서 기다렸다가 부채가 없는 두 방향의 벽으로 · 방향은 예시', [
        ['[홍염 부채칼] 부채 둘이 동쪽과 서쪽으로 날아감: 그 줄을 비우고 앞뒤로.', { s: '부채 줄', cast: '홍염 부채칼', face: 0, bm: { [FAN]: [-86, 0], [FAN + '#2']: [86, 0] }, mv: { T1: [0, -30], T2: [20, -30], D1: [-16, 28], D2: [16, 28], H1: [-32, 34], H2: [32, 34], D3: [-20, 46], D4: [20, 46] } }, [US(FAN, [[-22, 0], [22, 0]], 9, FIRE).map(u => hold(u, 4)), band([0, 0], [-100, 0], m(10)), band([0, 0], [100, 0], m(10))]],
        ['[불부채춤] 부채가 벽을 따라 90도씩 돎: 보스 발밑에서 기다림.', { s: '90도씩', cast: '불부채춤', face: 0, bm: { [FAN]: [P(240, 86), P(210, 86), P(180, 86)], [FAN + '#2']: [P(60, 86), P(30, 86), P(0, 86)] } }, [SEC(0)]],
        ['[불부채춤] 네 번 더 돌고 멈춤(예시): 멈춘 부채는 북쪽과 남쪽.', { s: '멈춤', cast: '불부채춤', face: 0, dur: 3.6, bm: { [FAN]: [150, 120, 90, 60, 30, 0, 330, 300, 270, 240, 210, 180].map(a => P(a, 86)), [FAN + '#2']: [330, 300, 270, 240, 210, 180, 150, 120, 90, 60, 30, 0].map(a => P(a, 86)) } }, [[1, 2, 3, 4].map(i => SEC(i, i < 4 ? { dl: (i - 1) * 0.25, til: i * 0.25 } : { dl: 0.75 }))]],
        ['[불부채춤 마무리] 멈춘 북쪽과 남쪽에서 25m 원 예고: 부채가 없는 동쪽이나 서쪽 벽으로.', { s: '빈 벽으로', cast: '불부채춤 마무리', face: 0, mv: { T1: [-78, -12], D1: [-78, 12], H1: [-92, 0], D3: [-90, 24], T2: [78, -12], D2: [78, 12], H2: [92, 0], D4: [90, 24] } }, [cir(P(0, 86), m(25), 'warn'), cir(P(180, 86), m(25), 'warn')]],
        ['[불부채 발화] 두 원이 크게 터짐: 빈 벽 쪽이면 안전.', { s: '큰 원 둘', cast: '불부채 발화', by: FAN, face: 0 }, [cir(P(0, 86), m(25)), cir(P(180, 86), m(25))]]
      ], { kp: ['도는 동안 = 보스 발밑', '멈추면 부채 없는 벽으로'] }),

      C('열화의 돌려차기 = 앞과 양옆 270도 · 예고 없음', 'Fleeting Spark', '열화의 돌려차기', '바닥 예고 없이 보스 앞과 양옆 270도 전부 → 시전 이름이나 화면 알림 「아제마의 발밑에 태양의 불꽃이 모여듭니다」가 보이면 바로 등 뒤로 · 다른 기술 바로 뒤에 붙어 나올 때도 많음', [
        ['[열화의 돌려차기] 보스 발밑에 불꽃이 모임: 보는 방향을 확인하고 바로 등 뒤로.', { s: '등 뒤로', cast: '열화의 돌려차기', face: 0, recolor: { [AZ]: FIRE }, mv: { T1: [-10, 24], T2: [10, 24], D1: [-4, 38], D2: [10, 40], H1: [-12, 56], H2: [12, 56], D3: [-6, 72], D4: [8, 72] } }, [cir(C0, 16, 'warn', { c: FIRE })]],
        ['[열화의 돌려차기] 앞과 양옆이 모두 터짐: 등 뒤 90도 안이면 안전.', { s: '270도', cast: '열화의 돌려차기', face: 0, sw: '바닥에 장판이 보이지 않아 옆구리에 있으면 그대로 맞음.' }, [cone(C0, 0, 270, 100)]]
      ], { kp: ['이름을 보면 바로 등 뒤', '바닥 예고 없음'] }),

      C('홍염 베기(십자 불) → 부채질 → 줄불 = 신기루가 부치는 건너편 칸', 'Solar Fold · Haute Air · Dancing Flame', '줄불', '십자로 베고 그 자리에 불이 남아 네 칸으로 나뉨 · 신기루가 바라보는 건너편 칸으로 불이 번짐 → 처음에는 신기루 둘이라 안전한 칸 둘, 나중에는 셋이라 하나 · 신기루 바람은 사람을 밀지 않음 · 자리는 예시', [
        ['[홍염 베기] 가운데 십자(폭 10m) 예고: 네 칸 안쪽으로 비켜섬.', { s: '십자 예고', cast: '홍염 베기', face: 0, mv: { T1: [22, -26], T2: [40, -24], D2: [28, -44], H2: [58, -36], D4: [46, -52], D1: [-24, 26], H1: [-46, 28], D3: [-32, 46] } }, [FXW(10, 'warn')]],
        ['[십자 신불] 십자가 터지고 가운데에 폭 5m 불이 남음: 밟으면 계속 아픔.', { s: '십자 불', cast: '십자 신불', face: 0 }, [FXW(10, 'bad', { til: 0.6 }), FXW(5, 'bad', { dl: 0.6 }).map(z => hold(z, 2))]],
        ['[아지랑이] 신기루 둘이 남서에서 북쪽을, 북동에서 남쪽을 봄: 바라보는 건너편 칸이 위험.', { s: '신기루 둘', cast: '아지랑이', face: 0 }, [US(HT, [[-58, 74], [58, -74]], 8, '#f0a070').map((u, i) => hold(Object.assign(u, { look: i ? 180 : 0 }), 2)), QD(-1, -1, 'warn'), QD(1, 1, 'warn')]],
        ['[줄불] 북서와 남동 칸이 불바다: 신기루가 서 있는 두 칸이면 안전.', { s: '두 칸', cast: '줄불', by: HT, face: 0 }, [QD(-1, -1, 'bad'), QD(1, 1, 'bad')]],
        ['[줄불] 나중에는 신기루가 셋: 아무도 바라보지 않는 칸은 하나뿐이라 모두 그 칸으로.', { s: '셋이면 한 칸', cast: '줄불', by: HT, face: 0, mv: Object.fromEntries(Object.entries(GP([-46, 42], 12, 16)).map(([r, p]) => [r, { to: p, end: 0.5 }])) }, [U(HT + '#3', [-74, -58], 8, '#f0a070', { look: 90, nl: 1 }), [[-1, -1], [1, 1], [1, -1]].map(([a, b]) => QD(a, b, 'bad', { dl: 0.6 })), FXW(5, 'bad', { dl: 0.6 })]]
      ], { kp: ['신기루가 보는 건너편 칸 = 불', '둘 → 두 칸 · 셋 → 한 칸'] }),

      C('요원의 불길 → 열화일섬 세 번 = 세모 안에서 변 → 꼭짓점', 'Wildfire Ward · Illuminating Glimpse', '열화일섬', '가운데 세모만 남고 모두 불바다 · 화살표 줄 셋이 차례로 나온 뒤 같은 순서로 15m 씩 세 번 밀려남(4초 간격) → 언제나 변 가운데에 서서 마주 보는 꼭짓점으로 밀려남 · 넉백 방지로 두 번을 막을 수 있음 · 순서는 예시', [
        ['[요원의 불길] 가운데 세모만 안전: 바로 안으로 들어옴 · 화살표 순서를 외움.', { s: '세모 안으로', cast: '요원의 불길', face: 180, bm: { [AZ]: { to: [0, -112], leap: 1 } }, mv: GP([0, 8], 7, 8) }, [TRI('warn'), [180, 300, 60].map((a, i) => hold(LINE(P(a, 97), P(a, 58), YEL), i + 1)).map((z, i) => Object.assign(z, { dl: i * 0.3 }))]],
        ['[열화일섬] 첫 줄은 북쪽으로: 남쪽 변 가운데에 붙어 북쪽 꼭짓점으로 밀려남.', { s: '첫째', cast: '열화일섬', by: HT, face: 180, mv: TG(0), kb: { dir: 0, d: m(15), arrow: true } }, [TRI('bad').map(z => hold(z, 2)), hold(U(HT, [0, 108], 9, '#f0a070', { look: 0 }), 0)]],
        ['[열화일섬] 둘째 줄은 남동쪽으로: 북서 변 가운데로 걸어가 남동 꼭짓점으로.', { s: '둘째', cast: '열화일섬', by: HT, face: 180, mv: TG(120), kb: { dir: 120, d: m(15), arrow: true }, sw: '꼭짓점에서 그대로 받으면 불바다로 밀려남.' }, [U(HT, P(300, 108), 9, '#f0a070', { look: 120 })]],
        ['[열화일섬] 셋째 줄은 남서쪽으로: 북동 변 가운데로 걸어가 남서 꼭짓점으로.', { s: '셋째', cast: '열화일섬', by: HT, face: 180, mv: TG(240), kb: { dir: 240, d: m(15), arrow: true } }, [U(HT, P(60, 108), 9, '#f0a070', { look: 240 })]]
      ], { kp: ['변 가운데 → 마주 보는 꼭짓점', '넉백 방지로 두 번'] }),

      C('심판의 태양 → 태양광 세 묶음 = 먼저 터진 자리로', 'Noble Dawn · Sunbeam', '태양광', '가운데에 작은 해가 뜨고 9m 원 자리가 세 묶음(일곱 개씩)으로 차례차례 생김 → 생긴 순서대로 터지므로 셋째 묶음 자리에 섰다가 첫 묶음이 터진 자리로 옮김 · 자리는 예시', [
        ['[심판의 태양] 불꽃 자국이 세 번 나뉘어 생김: 마지막에 생긴 자리 위에 섬.', { s: '순서 외우기', cast: '심판의 태양', face: 0, bm: { [AZ]: [0, -112] }, mv: GP([66, 46], 8, 9) }, [hold(U(PS, C0, 9, '#ffd060', { float: 30 }), 3), [0, 1, 2].map(i => SG(i).map(p => cir(p, m(3), 'warn', { c: FIRE, dl: i * 0.32 })))]],
        ['[태양광] 첫째 묶음 일곱이 터짐: 셋째 묶음 자리에서 기다림.', { s: '첫째 묶음', cast: '태양광', by: PS, face: 0 }, [SG(0).map(p => cir(p, m(9))), SG(1).map(p => cir(p, m(9), 'warn'))]],
        ['[태양광] 둘째 묶음 일곱이 터짐: 첫째가 터진 남쪽 자리로 옮김.', { s: '둘째 묶음', cast: '태양광', by: PS, face: 0, mv: GP([16, 46], 8, 9) }, [SG(1).map(p => cir(p, m(9))), SG(2).map(p => cir(p, m(9), 'warn'))]],
        ['[태양광] 셋째 묶음 일곱이 터짐: 이미 터진 자리면 안전.', { s: '셋째 묶음', cast: '태양광', by: PS, face: 0 }, [SG(2).map(p => cir(p, m(9)))]]
      ], { kp: ['셋째 자리에서 → 첫째 자리로', '묶음 사이 2초'], B: { [AZ]: [0, -112] } }),

      C('신의 기술: 떨어지는 해 = 보스가 걷어찬 쪽의 반대편 끝', 'Sublime Sunset · Sunset', '신의 기술: 떨어지는 해', '보스가 벽에서 해를 걷어차 바라보는 쪽 벽에 떨어뜨림 · 가까울수록 아픔(약 40m) → 떨어질 곳의 반대편 끝, 곧 보스가 서 있는 쪽으로 · 바로 뒤에 열화의 돌려차기가 이어질 때도 있음 · 방향은 예시', [
        ['[신의 기술: 떨어지는 해] 보스가 동쪽 벽에서 서쪽을 봄: 해는 서쪽 벽에 떨어질 차례.', { s: '방향 확인', cast: '신의 기술: 떨어지는 해', face: 270, bm: { [AZ]: { to: [100, 0], leap: 1 } }, mv: HA }, [U(PS, [78, 0], 9, '#ffd060', { float: 30 }), cir([-92, 0], m(40), 'warn')]],
        ['[신의 기술: 떨어지는 해] 보스 쪽 동쪽 끝으로 달림: 가장 먼 곳에 모임.', { s: '동쪽 끝으로', cast: '신의 기술: 떨어지는 해', face: 270, mv: { T1: [72, -20], T2: [72, 20], D1: [66, -34], D2: [66, 34], H1: [82, -34], H2: [82, 34], D3: [74, -50], D4: [74, 50] } }, [U(PS, [78, 0], 9, '#ffd060', { float: 30 }), cir([-92, 0], m(40), 'warn')]],
        ['[떨어지는 해] 서쪽 벽에 크게 떨어짐: 맞은 뒤 광역 치유.', { s: '떨어짐', cast: '떨어지는 해', by: PS, face: 270, tint: HOT }, [U(PS, [-92, 0], 12, '#ffd060'), cir([-92, 0], m(40))]]
      ], { B: { [AZ]: [0, -112] }, kp: ['보스 쪽 끝 = 가장 먼 곳'], roles: { H1: '맞은 뒤 광역 치유' } })
    ] };

  /* ---------- 6. 날달 (둥근 판 반지름 30m · 주황 = 날 · 파랑 = 달) ---------- */
  BASED = () => [U(ND, C0, 13, NDC)]; BY = ND; FACE = 'T1';
  const HN = { T1: [0, -34], T2: [26, -28], D1: [-20, 26], D2: [20, 26], H1: [-26, 50], H2: [26, 50], D3: [-10, 56], D4: [10, 56] };
  const NIN = { T1: [0, -21], T2: [16, -15], D1: [-16, -15], D2: [21, 1], H1: [-21, 1], H2: [15, 16], D3: [-15, 16], D4: [0, 22] };
  const LH = k => cir(C0, m(8), k, { c: ORA }), FD = k => don(C0, m(8), 100, k, { c: BLU });
  const RO = { [ND]: ORA }, RB = { [ND]: BLU };
  // 바깥 테두리 색: tint 가 주황(TOR) · 파랑(TBL)인 장면마다 가장자리를 같은 색으로 태움(이어지면 한 장판)
  const RIM = A => { A.cards.forEach(c => { let i = 0; while (i < c.seq.length) { const t = c.seq[i].tint; if (t !== TOR && t !== TBL) { i++; continue; } let j = i; while (j + 1 < c.seq.length && c.seq[j + 1].tint === t) j++;
    const col = t === TOR ? ORA : BLU; if (i === 0) c.d.push(don(C0, 95.5, 100, 'warn', { c: col, env: 1, gq: j + 2 })); else c.d.push(don(C0, 95.5, 100, 'warn', { c: col, sq: i + 1, gq: j + (j > i ? 2 : 1) })); for (let q = i; q <= j; q++) delete c.seq[q].tint; i = j + 1; } }); return A; };
  const ARM = (a, k, c, sh = 0) => [20, 60, 100].flatMap(d => { const p = P(a, d), u = P(a + 90, sh); return (sh ? [1, -1] : [1]).map(s => cir([r1(p[0] + u[0] * s), r1(p[1] + u[1] * s)], 20, k, { c })); }).filter(z => Math.hypot(z.xy[0], z.xy[1]) < 104);
  const V1 = [60, 0], V2 = [-52, -56], V3 = [-50, 58];
  const MK1 = '첫째 재물', MK2 = '둘째 재물', MK3 = '셋째 재물';
  const A6 = { id: 'my1f', name: '날달', color: NDC,
    wake: '한 몸을 함께 쓰는 쌍둥이 신: 주황 = 날, 파랑 = 달. 장판도 두 색이 함께 보이는데, 경기장 바깥 색과 같은 색만 진짜. 시전 끝에 색이 바뀔 수 있으니 마지막까지 바깥 색을 봄.',
    cards: [
      C('생사택일의 화염(전체) · 두 색의 규칙 · 바깥 테두리', 'As Above, So Below', '생사택일의 화염', '바깥 불꽃과 배경이 주황이면 날, 파랑이면 달이 몸을 움직임 → 같은 색 장판만 진짜이고 다른 색은 가짜 · 생사택일의 화염 = 전체 피해 · 테두리에 닿으면 큰 화상', [
        ['[생사택일의 화염] 피할 수 없는 전체 피해: 광역 치유.', { s: '전체', cast: '생사택일의 화염', tint: TOR, mv: HN }],
        ['[두 색] 바깥이 주황 = 날 차례: 주황 장판만 진짜.', { s: '주황 = 날', tint: TOR, recolor: RO }, [hold(LH('warn'), 0)]],
        ['[두 색] 바깥이 파랑 = 달 차례: 파랑 장판만 진짜 · 시전 끝에 바뀔 수 있음.', { s: '파랑 = 달', tint: TBL, recolor: RB, mv: NIN }, [FD('warn')]]
      ], { start: RG(C0, 60), D: RMK, kp: ['바깥 색과 같은 색만 진짜', '시전 끝까지 색 확인'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('생사택일: 환화 = 주황이면 밖 · 파랑이면 안', 'Heat Above, Flames Below', '생사택일: 환화', '가운데 주황 원(8m)과 그 바깥 파랑 고리가 함께 보임 = 바닥 전체가 덮임 → 바깥 색이 주황이면 원 밖, 파랑이면 원 안 · 처음 보이는 색과 끝 색이 다를 수 있음', [
        ['[생사택일: 환화] 두 장판이 함께 보임: 원 경계에 서서 바깥 색을 봄.', { s: '경계에서 대기', cast: '생사택일: 환화', tint: TOR, recolor: RO, mv: RG(C0, 33) }, [LH('warn'), FD('warn')]],
        ['[삶의 열기] 끝 색이 주황: 가운데 원만 진짜 · 원 밖이면 안전.', { s: '주황 = 밖', cast: '삶의 열기', tint: TOR, recolor: RO, mv: RG(C0, 44) }, [LH('bad')]],
        ['[생사택일: 환화] 다음에는 시전 끝에 색이 파랑으로 바뀜(예시): 바로 원 안으로.', { s: '색이 바뀜', cast: '생사택일: 환화', tint: TBL, recolor: RB, mv: NIN, sw: '처음 색만 보고 자리를 정하면 바뀔 때 늦음.' }, [LH('warn'), FD('warn')]],
        ['[죽음의 불고리] 끝 색이 파랑: 바깥 고리만 진짜 · 원 안이면 안전.', { s: '파랑 = 안', cast: '죽음의 불고리', tint: TBL, recolor: RB }, [FD('bad')]]
      ], { kp: ['주황 = 밖 · 파랑 = 안', '원 경계에서 기다리기'] }),

      C('염천의 신성한 불 → 진동파 · 날 신의 불(탱커 셋 모이기)', "Heavens' Trial · Smelting · Golden Tenet", '염천의 신성한 불', '염천의 신성한 불 = 한 명에게 쉐어(6m) + 다른 세 명에게 30도 부채꼴(진동파) → 부채꼴 대상은 쉐어 자리와 다른 방향으로 · 날 신의 불 = 한 탱커에게 큰 일격 → 탱커 셋이 모여 나눔 · 대상은 예시', [
        ['[염천의 신성한 불] H1에게 쉐어 표식, D3·D4에게 부채꼴 표식: 남쪽에 모이고 부채꼴 둘은 옆으로.', { s: '표식', cast: '염천의 신성한 불', mk: ['H1', 'D3', 'D4'], mkc: { H1: GRN, D3: PUR, D4: PUR }, mv: { T1: [-10, 40], T2: [10, 40], D1: [-17, 53], D2: [17, 53], H1: [0, 54], H2: [10, 68], D3: [-60, -20], D4: [60, -20] } }, [on('H1', m(6), 'safe')]],
        ['[염천의 신성한 불] 남쪽 원에서 나눠 받음: 연합 대부분이 함께 들어감.', { s: '쉐어', cast: '염천의 신성한 불', mv: { T1: [-8, 43], T2: [8, 43], D1: [-14, 56], D2: [14, 56], H2: [0, 67] } }, [on('H1', m(6), 'safe')]],
        ['[진동파] 표식을 받은 사람 쪽으로 30도 부채꼴: 다른 사람이 없는 방향이라 안전.', { s: '부채꼴', cast: '진동파' }, [cone(C0, 288, 30, 100), cone(C0, 72, 30, 100), cone(C0, 0, 30, 100)]],
        ['[날 신의 불] 탱커 한 명에게 큰 일격: 세 연합 탱커가 6m 원에 모여 나눠 받음.', { s: '탱커 쉐어', cast: '날 신의 불', mk: ['T1'], mkc: ORA, mv: { T1: [0, -42], T2: [12, -44], D1: [-20, 26], D2: [20, 26], H1: [-26, 50], H2: [26, 50], D3: [-10, 56], D4: [10, 56] } }, [on('T1', m(6), 'safe')]]
      ], { kp: ['부채꼴은 모인 곳과 다른 방향', '날 신의 불 = 탱커만 모이기'], roles: { T1: '날 신의 불 경감', T2: '함께 나눔' } }),

      C('달 신의 불(탱커 따로) · 염옥의 신성한 불(전체)', "Stygian Tenet · Hells' Trial", '달 신의 불', '달 신의 불 = 세 연합의 탱커 한 명씩에게 작은 원 일격 → 서로 떨어져서 받음(날 신의 불과 반대) · 염옥의 신성한 불 = 생사택일의 화염보다 더 강한 전체 피해', [
        ['[달 신의 불] 파란 표식이 탱커마다 하나씩: 탱커끼리 · 다른 사람과 떨어짐.', { s: '탱커 따로', cast: '달 신의 불', tint: TBL, recolor: RB, mk: ['T1'], mkc: BLU, mv: { T1: [0, -46], T2: [44, -14] } }, [on('T1', 10)]],
        ['[염옥의 신성한 불] 더 강한 전체 피해: 경감을 쓰고 광역 치유.', { s: '강한 전체', cast: '염옥의 신성한 불', tint: HOT, mv: HN }]
      ], { kp: ['주황 = 모이기 · 파랑 = 떨어지기'], roles: { T1: '달 신의 불 경감', H1: '광역 치유', H2: '보호막' } }),

      C('생사택일: 포화 = 주황이면 직선 쉐어 · 파랑이면 따라오는 원', 'Far Above, Deep Below', '생사택일: 포화', '한 명에게 주황 직선 쉐어, 세 명에게 파랑 표식이 함께 뜨지만 바깥 색 하나만 진짜 → 주황 = 직선 위에 모두 모임 · 파랑 = 표식 셋이 바깥으로 나가 다섯 번 따라오는 6m 원을 끌고 감 · 대상은 예시', [
        ['[생사택일: 포화] H1에게 직선, D3·D4에게 파란 표식(예시): 남쪽에 모여 색을 기다림.', { s: '색 기다림', cast: '생사택일: 포화', tint: TOR, mk: ['H1', 'D3', 'D4'], mkc: { H1: ORA, D3: BLU, D4: BLU }, mv: GP([0, 46], 11, 13) }, [band(C0, [0, 100], m(6), 'warn', { c: ORA })]],
        ['[삶의 화포] 끝 색이 주황: 직선 위에 모두 겹쳐 나눠 받음.', { s: '주황 = 모이기', cast: '삶의 화포', tint: TOR, recolor: RO, mv: F2([0, 48], 5, 14) }, [band(C0, [0, 100], m(6), 'safe', { c: ORA })]],
        ['[죽음의 폭격] 끝 색이 파랑: 표식 받은 사람이 바깥으로 나가며 첫 원을 떨어뜨림.', { s: '파랑 = 흩어짐', cast: '죽음의 폭격', tint: TBL, recolor: RB, mk: ['D3', 'D4', 'D1'], mkc: BLU, mv: { D3: [-46, 62], D4: [46, 62], D1: [-66, -22], T1: [0, -34], T2: [24, -28], H1: [-14, 32], H2: [14, 32], D2: [26, 12] } }, [[[-24, 56], [24, 56], [-42, -8]].map(p => cir(p, m(6), 'bad', { c: BLU }))]],
        ['[죽음의 폭격] 원이 다섯 번 따라옴: 벽을 따라 한쪽으로 계속 걸음.', { s: '계속 걷기', cast: '죽음의 폭격', tint: TBL, recolor: RB, mk: ['D3', 'D4', 'D1'], mkc: BLU, mv: { D3: [-82, 20], D4: [82, 20], D1: [-44, -72] }, sw: '모인 곳으로 끌고 오거나 멈추면 뒤따라온 원에 맞음.' }, [[[-60, 50], [60, 50], [-64, -44]].map(p => cir(p, m(6), 'bad', { c: BLU }))]]
      ], { kp: ['주황 = 직선에 모이기', '파랑 = 바깥으로 끌고 가기'] }),

      C('생사택일: 습화 = 바깥 색과 반대 색 사이 칸', 'Once Above, Ever Below', '생사택일: 습화', '가운데에서 네 방향으로 원이 셋씩 놓이고 이웃한 두 방향이 같은 색 · 바깥 색과 같은 색 원만 진짜로 터져 양옆 화살표 쪽으로 6m 씩 번짐 → 다른 색 두 줄 사이 칸이면 끝까지 안전 · 방향은 예시', [
        ['[생사택일: 습화] 북 · 동쪽 줄이 주황, 남 · 서쪽 줄이 파랑(예시): 바깥 색이 주황이면 파랑 사이로.', { s: '색 확인', cast: '생사택일: 습화', tint: TOR, mv: { T1: [-24, 26], T2: [-38, 26], D1: [-26, 40], D2: [-52, 32], H1: [-40, 42], H2: [-32, 56], D3: [-54, 48], D4: [-46, 60] } }, [ARM(0, 'warn', ORA), ARM(90, 'warn', ORA), ARM(180, 'warn', BLU), ARM(270, 'warn', BLU)]],
        ['[엄습하는 삶의 불] 북쪽과 동쪽 줄이 터짐: 파랑은 가짜라 터지지 않음.', { s: '첫 폭발', cast: '엄습하는 삶의 불', tint: TOR, recolor: RO }, [ARM(0, 'bad', ORA), ARM(90, 'bad', ORA)]],
        ['[엄습하는 삶의 불] 원이 양옆으로 번져 감: 남서쪽 칸에는 닿지 않음.', { s: '번짐', cast: '엄습하는 삶의 불', tint: TOR, recolor: RO, sw: '주황 줄 사이 칸은 양쪽에서 번져 와 피할 곳이 없음.' }, [ARM(0, 'bad', ORA, 40).filter(z => z.xy[1] < -10 || z.xy[0] > 0), ARM(90, 'bad', ORA, 40).filter(z => z.xy[0] > 10)]],
        ['[엄습하는 죽음의 불] 끝 색이 파랑이면 거꾸로: 북동쪽 주황 사이 칸으로.', { s: '파랑이면', cast: '엄습하는 죽음의 불', tint: TBL, recolor: RB, mv: { T1: [24, -26], T2: [38, -26], D1: [26, -40], D2: [52, -32], H1: [40, -42], H2: [32, -56], D3: [54, -48], D4: [46, -60] } }, [ARM(180, 'bad', BLU), ARM(270, 'bad', BLU)]]
      ], { kp: ['바깥 색과 다른 색 두 줄 사이'] }),

      C('염옥파 = 절반 · 시전 끝에 앞뒤가 바뀔 수 있음', 'Hell of Fire', '염옥파', '빛이 모이는 쪽 절반(180도)을 태움 · 달이 움직이면 앞쪽, 날로 바뀌면 뒤쪽 → 빛나는 쪽의 반대편에 서되, 끝에 색이 바뀌면 보스를 가로질러 넘어감 → 보스 옆 가까이에서 기다리면 편함', [
        ['[염옥파] 앞쪽이 빛남: 보스 바로 뒤에 붙어서 기다림.', { s: '앞이 빛남', cast: '염옥파', face: 0, tint: TBL, recolor: RB, mv: GP([0, 30], 11, 12) }, [cone(C0, 0, 180, 100, 'warn', { c: BLU })]],
        ['[염옥파] 바뀌지 않으면 그대로 앞쪽 절반: 등 뒤면 안전.', { s: '앞쪽', cast: '염옥파', face: 0, tint: TBL, recolor: RB }, [cone(C0, 0, 180, 100)]],
        ['[염옥파] 바깥 색이 주황으로 바뀌면 뒤쪽 차례: 보스 앞으로 넘어감.', { s: '바뀌면', cast: '염옥파', face: 0, tint: TOR, recolor: RO, mv: GP([0, -30], 11, 12), sw: '멀리 떨어져 있으면 바뀔 때 넘어가지 못함.' }, [cone(C0, 180, 180, 100, 'warn', { c: ORA })]],
        ['[염옥파] 뒤쪽 절반이 터짐: 앞쪽이면 안전.', { s: '뒤쪽', cast: '염옥파', face: 0, tint: TOR, recolor: RO }, [cone(C0, 180, 180, 100)]]
      ], { kp: ['빛나는 쪽 반대', '가까이 붙어서 넘어갈 준비'] }),

      C('사혼 폭발 = 18m 원이 차례로 → 마지막은 나선', 'Wayward Soul', '사혼 폭발', '영혼 덩어리가 하늘에서 떨어지는 자리에 18m 원이 차례로 생기고 같은 순서로 터짐(한 번에 셋까지 보임) → 가장 먼저 터질 곳 옆에 섰다가 터진 자리로 · 나중 것은 보스를 빙 도는 나선 → 뒤를 따라 함께 돎 · 자리는 예시', [
        ['[사혼 폭발] 북 → 동 → 남 차례로 원이 생김: 아직 원이 없는 서쪽에서 기다림.', { s: '차례 보기', cast: '사혼 폭발', mv: GP([-72, -8], 9, 12) }, [cir([0, -62], m(18), 'warn'), hold(cir([62, 0], m(18), 'warn', { dl: 0.25 }), 1), hold(cir([0, 62], m(18), 'warn', { dl: 0.5 }), 2)]],
        ['[사혼 폭발] 북쪽이 먼저 터지고 서쪽에 새 원이 생김: 터진 북쪽으로 옮김.', { s: '터진 자리로', cast: '사혼 폭발', mv: LATE(GP([0, -74], 12, 11), 0.45) }, [cir([0, -62], m(18), 'bad', { til: 0.45 }), hold(cir([-62, 0], m(18), 'warn', { dl: 0.6, til: 0.5 }), 1)]],
        ['[사혼 폭발] 동쪽이 터지고 남쪽이 다음 차례: 시계 방향으로 한 칸씩 따라감.', { s: '따라 돌기', cast: '사혼 폭발', mv: LATE(GP([74, -4], 9, 12), 0.45) }, [cir([62, 0], m(18), 'bad', { til: 0.45 })]],
        ['[사혼 폭발] 나선이 되면 남 → 서로 빠르게 이어짐: 방금 터진 남쪽으로 계속 돎.', { s: '나선', cast: '사혼 폭발', mv: LATE(GP([0, 74], 12, 11), 0.45), sw: '반대로 돌면 곧 터질 원으로 들어감.' }, [cir([0, 62], m(18), 'bad', { til: 0.45 }), cir([-62, 0], m(18), 'bad', { dl: 0.5 })]]
      ], { kp: ['터진 자리로 한 칸씩', '나선은 같은 방향으로 돌기'] }),

      C('연화의 재물 하나 · 둘 → 연화 발양 (밀림 → 원)', "Fired Up I · II · Fortune's Flux", '연화 발양', '표식이 뜬 순서대로 보스가 뛰어 다님 · 퍼지는 화살표 = 30m 밀림(염천 충격) · 점 = 20m 원(염천 고리) → 첫 표식 바로 옆에서, 둘째 원이 없는 쪽으로 밀려나게 섬 · 바깥 테두리에 닿지 않게 · 자리와 순서는 예시', [
        ['[연화의 재물 하나] 북쪽에 화살표 표식(첫째): 밀려날 곳.', { s: '첫째', cast: '연화의 재물 하나', mv: HN }, [hold(U(MK1, [0, -72], 8, YEL, { float: 26 }), 3), hold(cir([0, -72], 14, 'buf', { c: YEL }), 3)]],
        ['[연화의 재물 둘] 남서쪽에 점 표식(둘째): 20m 원이 터질 곳.', { s: '둘째', cast: '연화의 재물 둘' }, [hold(U(MK2, [-56, 48], 8, BLU, { float: 26 }), 3), hold(cir([-56, 48], m(20), 'warn'), 2)]],
        ['[연화 발양] 첫 표식의 남동쪽 옆에 붙어 섬: 원이 없는 남동쪽으로 밀릴 자리.', { s: '자리 잡기', cast: '연화 발양', mv: F2([17, -50], 5.5, 7) }],
        ['[염천 충격] 보스가 첫 표식으로 뛰며 30m 밀림: 남동쪽 안쪽에 멈춤.', { s: '밀림', cast: '염천 충격', bm: { [ND]: { to: [0, -72], leap: 1 } }, kb: { dir: 143, d: 96, arrow: true }, sw: '표식에서 떨어져 서면 테두리까지 밀림.' }],
        ['[염천 고리] 곧바로 둘째 표식에서 20m 원: 남동쪽이면 안전.', { s: '원', cast: '염천 고리', bm: { [ND]: { to: [-56, 48], leap: 1 } } }, [cir([-56, 48], m(20))]]
      ], { kp: ['화살표 = 밀림 · 점 = 원', '첫 표식 바로 옆에서'] }),

      C('연화의 재물 셋까지 → 원 → 밀림 → 밀림', "Fired Up III · Fortune's Flux", '연화 발양', '표식이 셋이면 첫 원을 피한 뒤 밀림이 두 번 · 첫 밀림 자리 가까이에서 둘째 밀림 자리 근처로 밀려난 다음, 다시 건너편으로 밀려나게 함 · 자리와 순서는 예시', [
        ['[연화의 재물 셋] 첫째 = 동쪽 점 · 둘째 = 북쪽 화살표 · 셋째 = 남쪽 화살표(예시): 차례를 외움.', { s: '셋 외우기', cast: '연화의 재물 셋', bm: { [ND]: C0 }, mv: HN }, [hold(U(MK1, [72, 0], 8, BLU, { float: 26 }), 1), hold(cir([72, 0], m(20), 'warn'), 0), hold(U(MK2, [0, -76], 8, YEL, { float: 26 }), 2), hold(U(MK3, [0, 76], 8, YEL, { float: 26 }), 3), hold(cir([0, -76], 14, 'buf', { c: YEL }), 2), hold(cir([0, 76], 14, 'buf', { c: YEL }), 3)]],
        ['[염천 고리] 첫째 원이 동쪽에서 터짐: 북쪽 표식 옆에 미리 붙어 있으면 안전.', { s: '원', cast: '염천 고리', bm: { [ND]: { to: [72, 0], leap: 1 } }, mv: F2([-9, -50], 5.5, 7) }, [cir([72, 0], m(20))]],
        ['[염천 충격] 둘째 표식에서 밀림: 남쪽 표식 앞까지 밀려남.', { s: '첫 밀림', cast: '염천 충격', bm: { [ND]: { to: [0, -76], leap: 1 } }, kb: { dir: 180, d: 96, arrow: true } }],
        ['[염천 충격] 셋째 표식에서 바로 또 밀림: 한 걸음 맞춰 서면 북쪽 안쪽에 멈춤.', { s: '둘째 밀림', cast: '염천 충격', bm: { [ND]: { to: [0, 76], leap: 1 } }, kb: { dir: 0, d: 96, arrow: true }, sw: '둘째 밀림 자리에서 멀면 반대편 테두리에 닿음.' }]
      ], { B: { [ND]: [-56, 48] }, kp: ['둘째 표식 옆 → 셋째 표식 앞 → 건너편'] }),

      C('천칭의 시련 → 혼의 그릇(연합마다 하나) = 열섬 · 마성암', "Soul's Measure · Equal Weight · Twingaze · Magmatic Spell", '천칭의 시련', '보스가 사라지고 혼의 그릇 셋이 나타나 연합마다 몇 명씩과 줄로 이어짐 → 줄이 이어진 사람과 그릇이 어느 쪽에 있는지 꼭 기억 · 우리 연합 그릇부터 처치 · 열섬 = 30도 부채꼴 · 마성암 = 연합별 쉐어 · 자리와 대상은 예시', [
        ['[천칭의 시련] 보스가 물러나고 혼의 그릇 셋이 나타남: 우리 연합 그릇은 동쪽(예시).', { s: '그릇 셋', cast: '천칭의 시련', bm: { [ND]: { to: [0, -118], leap: 1 } }, mv: { T1: [38, 0], D1: [52, 26], D2: [66, 28], T2: [34, 22], H1: [16, 30], H2: [8, -26], D3: [34, 48], D4: [24, -40] } }, [hold(U(SV, V1, 10, '#a0a8c8'), 3), hold(U(SV + '#2', V2, 10, '#a0a8c8', { nl: 1 }), 3), hold(U(SV + '#3', V3, 10, '#a0a8c8', { nl: 1 }), 3)]],
        ['[혼 가산] 그릇이 T1·D1·H1·D3과 줄로 이어짐: 줄을 받았는지 · 그릇이 동쪽인지 기억.', { s: '줄 기억', cast: '혼 가산', by: SV, mk: ['T1', 'D1', 'H1', 'D3'], mkc: RED, sw: '나중에 어느 쪽에 설지를 이 줄로 정함.' }, [te(SV, 'T1', V1, [38, 0], RED), te(SV, 'D1', V1, [52, 26], RED), te(SV, 'H1', V1, [16, 30], RED), te(SV, 'D3', V1, [34, 48], RED)]],
        ['[열섬] 그릇이 한 사람 쪽으로 30도 부채꼴: 옆으로 비켜서며 공격.', { s: '부채꼴', cast: '열섬', by: SV, mv: { D3: [70, 48], D1: [82, 24], H1: [26, -14], T2: [40, -28] }, tg: TGT(SV) }, [cone(V1, 215, 30, 200)]],
        ['[마성암] 연합마다 한 명에게 쉐어: 우리 연합은 H1 원에 모임 · 다른 연합 원과 겹치지 않게.', { s: '연합 쉐어', cast: '마성암', by: SV, mk: ['H1'], mkc: GRN, mv: { H1: [30, -22], T1: [36, -10], T2: [20, -30], D1: [42, -26], D2: [30, -34], H2: [18, -18], D3: [24, -9], D4: [39, -36] } }, [on('H1', m(6), 'safe'), cir([-32, -74], m(6), 'safe'), cir([-26, 74], m(6), 'safe')]]
      ], { B: { [ND]: [0, 76] }, kp: ['줄을 받았는지 기억', '우리 그릇이 동 · 서 어느 쪽인지 기억'], roles: { T1: '그릇을 잡음(움직이지 않음)' } }),

      C('혼 청산 → 산명혼장 = 저울 수평 맞추기', 'Balance · Tipped Scales', '혼 청산', '경기장이 동서 두 접시로 나뉘고 북쪽 큰 저울이 무게를 보여 줌 · 사람 = 1 · 쓰러뜨린 그릇 = 2~3 → 줄을 받았던 사람은 그릇의 반대쪽, 줄이 없던 사람은 그릇과 같은 쪽 → 그래도 기울면 가벼운 쪽으로 몇 명 더 · 끝에 몸이 굳고, 기울어 있으면 전멸', [
        ['[혼 청산] 그릇이 동쪽에 있었음: 줄을 받은 T1·D1·H1·D3은 서쪽으로 · 나머지는 동쪽에 남음.', { s: '좌우로', cast: '혼 청산', mk: ['T1', 'D1', 'H1', 'D3'], mkc: RED, mv: { T1: [-34, -20], D1: [-52, -6], H1: [-34, 14], D3: [-52, 28], T2: [34, -20], D2: [52, -6], H2: [34, 14], D4: [52, 28] } }, [hold(band([-50, -100], [-50, 100], 100, 'buf', { c: ORA }), 2), hold(band([50, -100], [50, 100], 100, 'buf', { c: BLU }), 2), hold(U(SC, [0, -92], 11, '#e0c060', { look: 180 }), 2)]],
        ['[혼 청산] 북쪽 저울을 봄: 동쪽이 무거우면 줄이 없던 한 명이 서쪽으로 건너감.', { s: '저울 확인', cast: '혼 청산', mv: { D4: [-34, 44] }, sw: '한 사람이 1이라 조금씩 건너가야 반대로 기울지 않음.' }],
        ['[산명혼장] 몸이 굳은 채로 심판: 수평이면 살아남고 광역 치유.', { s: '심판', cast: '산명혼장', tint: FLASH }],
        ['[기본 자리] 성공하면 모두 주는 피해가 늘고 연합마다 리미트 브레이크가 가득 참: 몰아서 공격.', { s: '보상', bm: { [ND]: C0 }, mv: HN, tg: TGT(ND) }]
      ], { B: { [ND]: [0, -118] }, kp: ['줄 있음 = 그릇 반대쪽', '줄 없음 = 그릇과 같은 쪽', '기울면 한 명씩'], roles: { H1: '심판 뒤 광역 치유', H2: '심판 뒤 광역 치유' } }),

      C('생사택일: 섬호 = 환화 + 포화를 한꺼번에', 'Hearth Above, Flight Below', '생사택일: 섬호', '저울 뒤에 나오는 결합 기술 · 주황 = 원 밖으로 나가 직선 쉐어에 모임 · 파랑 = 원 안에 있다가 표식 받은 사람만 고리가 터진 뒤 바깥으로 끌고 감 · 이어서 주황이면 날 신의 불, 파랑이면 염옥의 신성한 불', [
        ['[생사택일: 섬호] 원 · 고리 · 직선 · 파란 표식이 모두 보임: 원 경계 남쪽에 모여 색을 봄.', { s: '색 기다림', cast: '생사택일: 섬호', tint: TOR, mk: ['H1', 'D3', 'D4'], mkc: { H1: ORA, D3: BLU, D4: BLU }, mv: GP([0, 36], 9, 10) }, [LH('warn'), FD('warn'), band(C0, [0, 100], m(6), 'warn', { c: ORA })]],
        ['[삶의 화포] 끝 색이 주황: 원 밖 남쪽 직선 위에 모두 모임.', { s: '주황', cast: '삶의 화포', tint: TOR, recolor: RO, mv: F2([0, 56], 5, 13) }, [LH('bad'), band([0, 30], [0, 100], m(6), 'safe', { c: ORA })]],
        ['[죽음의 불고리] 끝 색이 파랑: 모두 원 안으로 들어가 고리를 피함.', { s: '파랑', cast: '죽음의 불고리', tint: TBL, recolor: RB, mv: NIN }, [FD('bad')]],
        ['[죽음의 폭격] 고리가 터지자마자 표식 셋만 바깥으로: 원을 다섯 번 끌고 걸음.', { s: '끌고 나감', cast: '죽음의 폭격', tint: TBL, recolor: RB, mk: ['D3', 'D4', 'D1'], mkc: BLU, mv: { D3: [-56, 50], D4: [56, 50], D1: [-50, -56] } }, [[[-34, 30], [34, 30], [-34, -34]].map(p => cir(p, m(6), 'bad', { c: BLU }))]]
      ], { kp: ['주황 = 밖 + 직선', '파랑 = 안 → 표식만 밖으로'], roles: { T1: '뒤이은 날 신의 불 경감' } }),

      C('되풀이 = 저울 뒤의 순서', 'Loop', '연화 발양', '생사택일의 화염 → 습화 → (달 신의 불 또는 염천의 신성한 불) → 생사택일의 화염 → 섬호 → (날 신의 불 또는 염옥의 신성한 불) → 염옥파 → 연화의 재물 셋 / 사혼 폭발을 번갈아 되풀이', [
        ['[생사택일의 화염] 전체 피해로 묶음이 시작됨: 광역 치유 · 바깥 색을 봄.', { s: '전체', cast: '생사택일의 화염', tint: TOR, mv: HN }],
        ['[염옥파] 색이 바뀌는 절반: 보스 가까이에서 넘어갈 준비.', { s: '절반', cast: '염옥파', face: 0, tint: TBL, recolor: RB, mv: GP([0, 30], 11, 12) }, [cone(C0, 0, 180, 100)]],
        ['[연화 발양] 표식 셋의 순서대로 뛰어다님: 둘째 표식 옆 → 셋째 표식 앞.', { s: '표식 셋', cast: '연화 발양', mv: F2([-9, -50], 5.5, 7) }, [U(MK1, [72, 0], 8, BLU, { float: 26 }), cir([72, 0], m(20), 'warn'), U(MK2, [0, -76], 8, YEL, { float: 26 }), U(MK3, [0, 76], 8, YEL, { float: 26 })]]
      ], { kp: ['저울 뒤로는 새 기술 없음'] })
    ] };

  H.add({
    key: 'ewmy1', raid: '찬란한 신역 아글라이아', en: ['aglaia', 'myths of the realm 1'], names: ['찬란한 신역 아글라이아', '아글라이아', '신들의 신비 1'], lv: 90,
    BC: { [BR]: BRC, [AV]: BRC, [HM]: '#d0b060', [PH]: PUR, [EM]: EMC, [OB]: YEL, [RL]: RLC, [FR]: RED, [FB]: BLU, [CM]: '#e08040', [LI]: LIC, [LS]: LSC, [AZ]: AZC, [HT]: '#f0a070', [SS]: FIRE, [PS]: '#ffd060', [FAN]: FIRE, [ND]: NDC, [SV]: '#a0a8c8', [SC]: '#e0c060', [MK1]: BLU, [MK2]: YEL, [MK3]: YEL },
    ov: { title: '한눈에 보는 찬란한 신역 아글라이아', one: '열두 신 가운데 네 신과 겨루는 연합 레이드. 움직이는 바닥 · 친 색 · 신기루 방향 · 바깥 색을 먼저 보고 자리를 정하는 싸움',
      lines: ['**비레고** = 옆 망치 반대쪽으로 바닥이 한 칸 밀림 · 보라 망치 줄도 함께 밀림 · 첨탑은 새로 나온 바깥 칸으로', '**랄거** = 주먹이 친 색 쪽 절반이 위험 · 혜성을 치면 혜성 밑, 안 치면 혜성 쪽 손가락 끝 · 넉백은 곧은 화살표 위', '**아제마** = 신기루가 보는 쪽으로 불이 감 · 부채가 멈추면 빈 벽으로 · 돌려차기는 등 뒤', '**날달** = 바깥 색과 같은 색만 진짜 · 저울은 줄 있음 = 그릇 반대쪽'],
      wipe: '산명혼장 때 저울이 기울어 있음 · 비레고와 랄거 바닥 밖으로 떨어짐 · 요원의 불길 세모 밖으로 밀려남',
      text: '보스 넷과 길목 싸움 둘. 비레고(강타 넉백 · 바닥을 미는 망치 · 뇌광 · 첨탑 · 분신의 습뢰) → 랄거의 특사(구체가 그리는 선 · 예고 늦은 베기 · 고리번개) → 랄거(혜성륜 · 파괴의 혜성 · 손가락으로 밀려나는 유성 · 굉뢰) → 아글라이아 사자들(점 순서대로 원 · 고리 · 절반) → 아제마(태양 영기와 신기루 · 불부채춤 · 십자 불 · 세모 안 넉백 세 번 · 떨어지는 해) → 날달(두 색 가운데 하나만 진짜 · 연화의 재물 · 혼의 그릇 · 저울).',
      flow: [['비레고', '망치 바닥', '뇌광 · 첨탑', BRC], ['랄거', '친 색 반대', '혜성 · 유성', RLC], ['사자들', '점 순서', '원 · 고리', LIC], ['아제마', '신기루', '부채 · 세모', AZC], ['날달', '바깥 색', '저울', NDC]] },
    PH: ROUTE(CUT(chain([A1, A2, MOVE(A3), A4, A5, RIM(A6)]))),
    GL: [
      ['비레고의 망치', '어디로?', '망치 반대쪽으로 바닥 한 칸. 사람은 그 자리에 남음.'],
      ['혜성륜', '어디?', '주먹이 친 색 바닥이 위험. 반대 색으로.'],
      ['파괴의 혜성', '깨졌나?', '혜성 쪽 색을 치면 깨짐 = 혜성 밑 · 안 깨지면 혜성 쪽 손가락 끝.'],
      ['신기루', '어디로?', '신기루가 바라보는 쪽으로 영기나 불이 밀려감. 사람은 밀리지 않음.'],
      ['생사택일', '어느 색?', '경기장 바깥 색과 같은 색 장판만 진짜.'],
      ['저울', '어느 쪽?', '줄 받은 사람 = 그릇 반대쪽 · 안 받은 사람 = 그릇과 같은 쪽.']
    ],
    EV: [
      ['my1a', 11, '번개의 시련', 'aoe', null, 1, 1], ['my1a', 37, '비레고의 비호', 'tb', 'T1', 1, 0], ['my1a', 188, '번개의 시련', 'aoe', null, 1, 1], ['my1a', 223, '비레고의 비호', 'tb', 'T1', 1, 0],
      ['my1a', 354, '번개의 시련', 'aoe', null, 1, 1], ['my1a', 367, '비레고의 비호', 'tb', 'T1', 1, 0], ['my1b', 53, '천뢰', 'aoe', null, 0, 3], ['my1b', 101, '파괴신 베기', 'tb', 'T1', 0, 4],
      ['my1b', 112, '천뢰', 'aoe', null, 0, 3], ['my1c', 13, '신뢰굉천', 'aoe', null, 0, 1], ['my1c', 67, '파괴의 혜성', 'big', null, 2, 1], ['my1c', 125, '파괴번개 일격', 'tb', 'T1', 0, 3],
      ['my1c', 231, '파괴번개 일격', 'tb', 'T1', 0, 3], ['my1c', 259, '파괴의 혜성', 'big', null, 2, 1], ['my1c', 338, '신뢰굉천', 'aoe', null, 0, 1], ['my1d', 12, '쌍염법', 'aoe', null, 0, 1],
      ['my1e', 12, '신불 태양', 'aoe', null, 0, 1], ['my1e', 51, '신의 불꽃', 'tb', 'T1', 0, 2], ['my1e', 126, '신의 불꽃', 'tb', 'T1', 0, 2], ['my1e', 184, '신불 태양', 'aoe', null, 0, 1],
      ['my1e', 260, '떨어지는 해', 'big', null, 8, 1], ['my1e', 352, '신의 불꽃', 'tb', 'T1', 0, 2], ['my1e', 397, '신불 태양', 'aoe', null, 0, 1], ['my1f', 13, '생사택일의 화염', 'aoe', null, 0, 1],
      ['my1f', 37, '생사택일의 화염', 'aoe', null, 0, 1], ['my1f', 70, '날 신의 불', 'tb', 'T1', 2, 4], ['my1f', 82, '생사택일의 화염', 'aoe', null, 0, 1], ['my1f', 107, '생사택일의 화염', 'aoe', null, 0, 1]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / LogMessage / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '콘텐츠 · 몹 · 기술 이름(번호로 맞춤) · 범위 · 알림 글'],
      ['영문 위키(consolegameswiki) · Aglaia', 'https://ffxiv.consolegameswiki.com/wiki/Aglaia', '기술 설명 · 대처'],
      ['공개 타임라인 · 트리거(cactbot)', 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/alliance/aglaia.txt', '기술 번호 · 시간 순서'],
      ['공개 장판 자료(BossMod)', 'https://github.com/awgil/ffxiv_bossmod', '장판 크기 · 각도 · 경기장 크기 · 랄거 바닥 모양'],
      ['일본어 글 공략(Game8) · 輝ける神域 アグライア', 'https://game8.jp/ff14/447938', '망치 바닥 · 혜성 안전한 곳 · 세모 넉백 · 저울 서는 쪽']
    ],
    VID: [],
    audit: '찬란한 신역 아글라이아 새로 씀(24인 연합). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 866 · 비레고(BNpcName 11281) · 비레고의 분신(11282) · 랄거의 특사(11274) · 랄거(11273) · 환영 오른주먹(11303) · 환영 왼주먹(11304) · 번개 구체(11305) · 아글라이아 수사자(11292) · 암사자(11293) · 아제마(11277) · 아제마의 신기루(11278) · 태양 영기(11279) · 환영 태양(11280) · 태양신의 불부채(11322) · 날달(11286) · 혼의 그릇(11290).'
      + ' 기술: 비레고 7165~7176 · 7167 · 725A · 72F9 · 72FA(강타 8m 원 + 18m 밀림 · 번개 부채꼴 45° 넷 · 비호 90° 10m · 뇌광 폭 10m · 첨탑 폭 30m · 습뢰 7m) · 랄거의 특사 70D9~70E3(베기 180° · 구체 90° 둘 · 고리번개 10 / 20 / 30m · 낙뢰 6m) · 랄거 70A4~70BB · 7314 · 71DD(주먹 40m 폭 직선 · 조각 20m 아홉 · 유성 50m 밀림 + 10m 원 · 굉뢰 45° 넷 · 소유성 6m · 방전 8m · 백뢰 5m) · 사자들 71CE~71D9 · 72BF~72C1(원 14m · 고리 6~30m · 절반 180°) · 아제마 7080~70A1(양익 150° · 폭발 15m · 부채칼 폭 10m · 부채춤 90° 고리 조각 20~30m 을 4번 또는 5번 · 발화 25m · 돌려차기 270° · 남는 십자 불 폭 5m · 줄불 30m 칸 · 일섬 15m 밀림 · 태양광 9m 일곱씩 세 묶음) · 날달 70E8~7125 · 72B7~72B9 · 7388~741D(환화 8m / 8~30m · 포화 폭 6m · 추적 6m · 습화 6m · 염옥파 180° · 사혼 폭발 18m · 염천 고리 20m · 염천 충격 30m 밀림 · 열섬 30°).'
      + ' 자료: 영문 위키 · 공개 타임라인 · 공개 장판 자료 · 일본어 글 공략. 한섭 글 공략은 찾지 못했고 영상은 자막을 못 봐서 안 씀.'
      + ' 확인 못 함(그림은 예시): 비레고 망치가 서는 줄과 순서 · 분신 가운데 빠른 줄의 수(그림 셋) · 파괴신 베기 각도(그림 120°) · 랄거가 뛰는 자리와 주먹이 닿는 절반의 경계 · 파괴의 혜성과 떨어지는 해의 안전 거리(그림 30m · 40m) · 초록 화살표 자리 · 번개 구체 자리 · 태양 영기와 신기루 자리 · 줄불 신기루가 셋일 때 자리 · 태양광 자국 자리 · 연화의 재물 표식 자리 · 혼의 그릇 자리와 저마다의 무게 · 줄이 이어지는 사람 수(그림 네 명) · 표식 대상(모두 예시) · 추천 징(예시).'
      + ' 카드 글의 「망치」 · 「보라 망치」 · 「신의 저울」 · 「첫째 · 둘째 · 셋째 재물」은 몹 이름이 아니라 설명용 이름.'
  });
})();
