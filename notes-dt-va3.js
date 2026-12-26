/* 윈더스: 세 번째 반향세계 (황금 연합 3 · 24인) 공략 자료
 * 이름은 한섭 게임 데이터(ffxiv-datamining-ko)의 번호로 맞춤 — 콘텐츠 1117 · 악마 샨토토 14778 · 메두사 군단가수 14828 · 부활한 알렉산더 14529 · 오아언 14838 · 프로마시아 14779 · 신룡 14729 · 공허의 왕 14730
 * 좌표: 가운데 [0,0] · 북쪽이 위(−y) · 반지름 / 반폭 100 · 각도 0°=북, 90°=동(시계 방향)
 * 경기장: 샨토토 = 동서 48 × 남북 60m · 알자비 = 50 × 40m · 알렉산더 = 네모 반폭 25m · 오아언 = 60 × 48m · 프로마시아 = 둥근 판 25m(중간에 13 × 13m 발판 셋) · 신룡 / 공허의 왕 = 60 × 40m(전반은 위층 + 아래층). 보스마다 1m 크기가 다름.
 * 규칙: 줄마다 3D 한 장면(C 도우미가 글 · 장면 · 장판을 한 줄로 묶음) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 사람 자리는 「내 연합 8명」 기준 */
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
  const hold = (v, n) => Array.isArray(v) ? v.map(w => hold(w, n)) : Object.assign({}, v, { _h: n }); // n 장면 더 남김 (99 = 끝까지) · gq 장면에서는 사라지므로 하나 더 뒤로 넣음
  const vert = (x, w, k, o) => band([x, -170], [x, 170], w, k, o), hori = (y, w, k, o) => band([-170, y], [170, y], w, k, o);
  // 사람 자리: 가운데 c 에 모임 · 둘레
  const GP = (c, sx = 17, sy = 17) => Object.fromEntries([['T1', -1.5, -0.5], ['D1', -0.5, -0.5], ['D2', 0.5, -0.5], ['T2', 1.5, -0.5], ['H1', -1.5, 0.5], ['D3', -0.5, 0.5], ['D4', 0.5, 0.5], ['H2', 1.5, 0.5]].map(([r, x, y]) => [r, [r1(c[0] + x * sx), r1(c[1] + y * sy)]]));
  const ORD = ['T1', 'D2', 'H2', 'D4', 'T2', 'D3', 'H1', 'D1'];
  const RG = (c, d, off = 0, ord = ORD) => Object.fromEntries(ord.map((r, i) => [r, P(off + i * 360 / ord.length, d, c)]));
  // 쉐어: 받는 사람을 가운데 두고 나머지가 둘러섬
  const SH = (c, who, d = 14, no = ['T1']) => { const o = ORD.filter(r => r !== who && !no.includes(r)); return Object.assign(RG(c, d, 180 / o.length, o), { [who]: c }); };
  const pt = v => !v || v === 'home' ? null : Array.isArray(v) ? (v.length && Array.isArray(v[0]) ? pt(v[v.length - 1]) : v) : v.to !== undefined ? pt(v.to) : v.at ? P(v.at[0], v.at[1]) : v.xy || null;
  // 넘치는 원은 경기장 가장자리에서 자름(안쪽 0.5 도넛)
  const CUT = PH => { PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena), rect = A && A.arena === 'rect' ? [A.w, A.h] : null;
    d.forEach((o, i) => { if (!o || o.z !== 'c' || (o.nc && o.k === 'buf') || o.on || o.k === 'shade' || o.k === 'safe' || !o.xy) return;
      const over = rect ? Math.max(Math.abs(o.xy[0]) + o.r - rect[0], Math.abs(o.xy[1]) + o.r - rect[1]) : Math.hypot(o.xy[0], o.xy[1]) + o.r - 100;
      if (over <= 1) return; const n = Object.assign({}, o, { z: 'donut', r1: 0.5, r2: o.r, clip: 1 }); delete n.r; d[i] = n; }); })); return PH; };
  // 걷는 길이 보스 · 쫄 몸(r 7 이상)을 뚫으면 둘레를 도는 경로점을 넣음(장면에 nr:1 이면 그대로) · 사람을 따라다니는 원이 판 밖으로 넘치면 그 자리에서 자름
  const WALK = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) ? v : [v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - A.w, Math.abs(p[1]) - A.h) : Math.hypot(p[0], p[1]) - 100;
      const Un = d.filter(o => o && o.b && (o.r || 11) >= 7 && !Object.values(ALN).includes(o.b) && end(o)).map(o => ({ n: o.b, p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
      const go = (a, b, obs, dep) => { if (dep > 4) return [b]; let hit = null; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 16) return [b];
        obs.forEach(O => { const R = Math.min(O.r + 5, dist(a, O.c) - 0.5, dist(b, O.c) - 0.5); if (R < O.r * 0.75) return;
          const t = Math.max(0, Math.min(1, ((O.c[0] - a[0]) * dx + (O.c[1] - a[1]) * dy) / L2)), q = [a[0] + dx * t, a[1] + dy * t], D = dist(q, O.c); if (t > 0.01 && t < 0.99 && D < R - 0.6 && (!hit || t < hit.t)) hit = { O, R, t, q, D }; });
        if (!hit) return [b];
        const L = Math.sqrt(L2), n = hit.D < 0.5 ? [-dy / L, dx / L] : [(hit.q[0] - hit.O.c[0]) / hit.D, (hit.q[1] - hit.O.c[1]) / hit.D], at = k => [r1(hit.O.c[0] + n[0] * k), r1(hit.O.c[1] + n[1] * k)];
        const w = [1.14, -1.14, 1.7, -1.7].map(k => at(hit.R * k)).find(w => out(w) <= -5 && !obs.some(O => O !== hit.O && dist(w, O.c) < O.r)) || at(hit.R * 1.14); return [...go(a, w, obs, dep + 1), ...go(w, b, obs, dep + 1)]; };
      Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = end(v); });
      c.seq.forEach((f, j0) => { const j = j0 + 1, live = Un.filter(u => u.sq <= j && u.gq >= j), obs = live.map(u => ({ c: u.p, r: u.r }));
        Object.entries(f.bm || {}).forEach(([k, v]) => { const u = live.find(x => x.n === k), q = u && end(v); if (q) { u.p = q; obs.push({ c: q, r: u.r }); } });
        const mv = {}; let ch = 0;
        Object.entries(f.mv || {}).forEach(([r, v]) => { mv[r] = v; const q = pts(v); if (!q.length) return; const a = cur[r]; cur[r] = q[q.length - 1]; if (!a || f.nr) return;
          const way = []; let s = a; q.forEach(b => { way.push(...go(s, b, obs, 0)); s = b; }); if (way.length === q.length) return; ch = 1; mv[r] = v.to !== undefined ? Object.assign({}, v, { to: way }) : way; });
        if (ch) f.mv = mv; delete f.nr;
        [].concat(f.kb || []).forEach(K => { (K.who || Object.keys(cur)).forEach(r => { const q = cur[r], g = K.from || C0, L = dist(q, g) || 1, u = K.dir !== undefined ? P(K.dir, 1) : [(q[0] - g[0]) / L, (q[1] - g[1]) / L]; cur[r] = [r1(q[0] + u[0] * K.d), r1(q[1] + u[1] * K.d)]; }); });
        AT[j] = Object.assign({}, cur); });
      d.forEach(o => { if (!o || o.z !== 'c' || !o.on || o.clip) return; const s = o.sq || 1, who = AT[s] && AT[s][o.on]; if (!who || out(who) + o.r <= 1) return;
        for (let k = s; k <= Math.min(AT.length - 1, o.gq == null ? 99 : o.gq); k++) if (dist(AT[k][o.on], who) > 1) return; o.xy = who; o.clip = 1; }); }));
    return PH; };
  let LAST = null, BY = null, FACE = null, BASED = () => [];
  // 카드: S = [[글, 장면, [장판 · 줄 · 유닛]], …] → 글 한 줄 = 장면 하나
  const C = (h, en, cast, cap, S, o = {}) => {
    const start = o.start || LAST, d = [...BASED(), ...(o.D || [])], steps = [], seq = [], sw = {}, cur = Object.assign({}, start);
    S.forEach(([t, q0, z], i) => { const q = Object.assign({ mk: [] }, q0), n = i + 1; steps.push(t);
      if (q.cast && q.by === undefined && BY) q.by = BY; if (q.by === null) delete q.by; if (q.face === undefined && FACE != null) q.face = FACE; if (q.sw) { sw[i] = q.sw; delete q.sw; } if (q.face === null) delete q.face;
      Object.entries(q.mv || {}).forEach(([r, v]) => { const p = pt(v); if (p) cur[r] = p; });
      if (q.mk === 'all') q.mk = R8.slice();
      (z || []).flat(3).forEach(v => { const e = Object.assign({}, v), hh = e._h || 0; delete e._h; e.sq = n; if (hh !== 99) e.gq = n + hh + (hh ? 1 : 0); if (e.on && !e.xy) e.xy = cur[e.on]; if (e.wu) { e.a = cur[e.wu]; } d.push(e); });
      [].concat(q.kb || []).forEach(KB => (KB.who || Object.keys(cur)).forEach(r => { let u; if (KB.dir !== undefined) u = P(KB.dir, 1); else { const f = Array.isArray(KB.from) ? KB.from : KB.xy || C0; const dx = cur[r][0] - f[0], dy = cur[r][1] - f[1], L = Math.hypot(dx, dy) || 1; u = [dx / L, dy / L]; } cur[r] = [r1(cur[r][0] + u[0] * KB.d), r1(cur[r][1] + u[1] * KB.d)]; }));
      seq.push(q); });
    LAST = cur;
    return Object.assign({ h, en, cast, d, cap, start, steps, seq, seqMap: S.map((_, i) => i + 1), roles: R8.map(r => [(o.roles && o.roles[r]) || '', '']), kp: o.kp || [] }, Object.keys(sw).length ? { sw } : {}, o.fx ? { fx: o.fx } : {});
  };
  // 24인 표시: 다른 연합은 색 고리 + 이름으로 (그림의 여덟 명 = 내 파티 = 연합 A)
  const ALC = { A: '#e8705a', B: '#4a90e0', C: '#5ac878' };
  const AL = (k, xy, r = 13, h = 0) => [hold(cir(xy, r, 'buf', { c: ALC[k], nc: 1 }), h), hold({ t: '연합 ' + k, xy: [xy[0], xy[1]] }, h)];
  // 네모 경기장에서 안전한 네모들 [x0, y0, x1, y1] 만 빼고 나머지를 띠로 채움
  const COMP = (safe, k = 'bad', o = {}, W = 100, Hh = 100) => { const xs = [...new Set([-W, W, ...safe.flatMap(s => [s[0], s[2]])])].sort((a, b) => a - b), out = []; let open = [];
    for (let i = 0; i + 1 < xs.length; i++) { const x0 = xs[i], x1 = xs[i + 1], m = (x0 + x1) / 2; let free = [[-Hh, Hh]]; safe.filter(s => s[0] < m && s[2] > m).forEach(s => { free = free.flatMap(([a, b]) => [[a, Math.min(b, s[1])], [Math.max(a, s[3]), b]].filter(([p, q]) => q - p > 0.5)); });
      const nx = []; free.forEach(([a, b]) => { const p = open.find(v => v.a === a && v.b === b); if (p) { p.x1 = x1; nx.push(p); } else { const v = { a, b, x0, x1 }; out.push(v); nx.push(v); } }); open = nx; }
    return out.map(v => (v.x1 - v.x0 >= v.b - v.a ? band([v.x0, (v.a + v.b) / 2], [v.x1, (v.a + v.b) / 2], v.b - v.a, k, o) : band([(v.x0 + v.x1) / 2, v.a], [(v.x0 + v.x1) / 2, v.b], v.x1 - v.x0, k, o))); };
  const arr = (a, b, w = 7, c = '#ffd060', o = {}) => Object.assign({ z: 'arrow', a, b, w, k: 'warn', c }, o);
  const ringL = (xy, r, c, w = 1.6) => don(xy, r - w, r + w, 'buf', { c });
  const ALN = { B: '연합 B', C: '연합 C' }, ALT = { B: '연합 B 탱커', C: '연합 C 탱커' };
  // 다른 연합 여덟 명을 한 덩어리 유닛으로 (모형: 작은 사람 여덟) · 탱커 한 명은 ALT
  const ALU = (k, xy, r = 13, o = {}) => U(ALN[k], xy, r, ALC[k], o), ALK = (k, xy, o = {}) => U(ALT[k], xy, 5, ALC[k], o);
  const AWAY = (from, pos) => Object.fromEntries(Object.entries(pos).map(([r, p]) => [r, Math.round((Math.atan2(p[0] - from[0], -(p[1] - from[1])) * 180 / Math.PI + 360) % 360)]));
  const RC1 = (c, d = 12.5, off = 0, ctr = 'H1') => { const o = ORD.filter(r => r !== ctr); return Object.assign(RG(c, d, off, o), { [ctr]: c }); }; // 가운데 한 명 + 둘레 일곱
  const RED = '#e05050', YEL = '#f0c040', ORA = '#f09030', BLU = '#4a90e0', PUR = '#a060e0', SKY = '#8ad8ff', GRN = '#5ac878', PNK = '#f080c0', WAT = '#50b0f0', ICE = '#a8e0ff', DARK = '#4a3a88', GOL = '#ffe090';
  const FLASH = { c: '#ffd8a0', a: 0.18 }, HOLY = { c: '#ffe8a0', a: 0.2 }, DK = { c: '#7050a0', a: 0.2 }, FIRE = { c: '#ff8040', a: 0.18 }, WND = { c: '#80d0a0', a: 0.16 }, WTR = { c: '#60b0f0', a: 0.18 }, THU = { c: '#a0a0ff', a: 0.2 };
  const RMK = [{ m: 'A', xy: [0, -80] }, { m: 'B', xy: [80, 0] }, { m: 'C', xy: [0, 80] }, { m: 'D', xy: [-80, 0] }, { m: '1', xy: [-56, -56] }, { m: '2', xy: [56, -56] }, { m: '3', xy: [56, 56] }, { m: '4', xy: [-56, 56] }];
  const LS = ps => Object.fromEntries(R8.map((r, i) => [r, ps[i]]));
  const SHT = '악마 샨토토', ACR = '금석상', ROV = '라미아 유격병', JAG = '라미아 저격병', QUT = '쿠트루브 약탈자', ABA = '상사병 걸린 아바존', LIO = '네메아 사자', LA2 = '라미아 2호', BHO = '공격적인 브후트', MED = '메두사 군단가수', ALE = '부활한 알렉산더', GOR = '고르디우스 시스템',
    AER = '오아언', ZDE = '오제데이', PRO = '프로마시아', LNK = '프로마시아의 고리', MEM = '기억의 그릇', WAN = '허무의 방랑자', WEE = '허무의 통곡자', THI = '허무의 사색가', SHN = '신룡', KING = '공허의 왕', ORB = '신비로운 구체';
  const SHC = '#9060c0', MDC = '#50a080', ALCO = '#8070c0', AEC = '#80a8d0', PRC = '#a060b0', SNC = '#6070c8', KGC = '#c09040';

  /* ---------- 1. 준비 · 악마 샨토토 (동서 48 × 남북 60m) ---------- */
  const s1 = v => r1(v * 10 / 3);
  const DAIS = { arena: 'rect', w: 80, h: 100, rail: false };
  BASED = () => []; BY = SHT; FACE = null;
  const A1 = { id: 'va3a', name: '준비 · 추천 징 · 악마 샨토토', color: SHC,
    wake: '24인 연합 레이드. 판 끝에서 떨어질 수 있음 · 바닥에서 솟은 돌이 어디까지 나왔는지, 마법진이 어떤 차례로 이어졌는지 외우는 싸움.',
    cards: [
      C('준비 · 추천 징 · 기본 자리', 'Waymarks · Default spots', '', '연합 셋(A · B · C)이 함께 싸움 · 그림의 여덟 명은 내 연합(A로 봄) · 연합마다 탱커 1 · 힐러 2 · 딜러 5라서 그림의 T2는 이웃 연합 탱커로 봄 · 징은 예시', [
        ['[추천 징] A 북 · B 동 · C 남 · D 서 · 1~4 사이(예시): 안전한 쪽을 부를 때 씀.', { s: '징 찍기', mv: RG(C0, 58) }],
        ['[기본 자리] 남쪽에 연합끼리 모여 출발: 탱커 셋이 함께 받는 기술이 많아 셋 모두 경감을 준비.', { s: '기본 자리', mv: GP([0, 34], 14, 14) }, [ALU('B', [-54, 44]), ALU('C', [54, 44])]]
      ], { start: RG(C0, 74), D: RMK, kp: ['연합마다 한 무리', '탱커 셋 모두 경감 준비'], roles: { T1: '보스를 북쪽에서 잡음', T2: '이웃 연합 탱커' } })
    ] };
  BASED = () => [DAIS, U(SHT, C0, 11, SHC)]; FACE = 'T1';
  // 솟은 돌: 네 줄(폭 12m) · 한 칸 7m · n 북쪽 · s 남쪽
  const COLS = [-60, -20, 20, 60], UT = 70 / 3;
  // 돌은 바닥에서 솟고(in:'rise') · 맞닿을 때(meet)는 북쪽 · 남쪽에서 밀려옴
  const WL = (n, s, meet, c = '#b09060') => COLS.flatMap((x, i) => [{ plat: 'box', xy: [x, r1(-100 + n[i] * UT / 2)], w: 40, d: r1(n[i] * UT), h: 9, c, ...(meet ? { in: 'slide', dir: 0, dist: 60 } : { in: 'rise' }) }, { plat: 'box', xy: [x, r1(100 - s[i] * UT / 2)], w: 40, d: r1(s[i] * UT), h: 9, c, ...(meet ? { in: 'slide', dir: 180, dist: 60 } : { in: 'rise' }) }]);
  const ADV = a => a.map(v => v + 16 / 7);
  const HOL = (x, y) => LS([[x - 5, y - 17], [x + 7, y - 17], [x - 3, y + 8], [x + 9, y + 8], [x - 3, y - 4], [x + 9, y - 4], [x - 5, y + 20], [x + 7, y + 20]]);
  // 이동 마법진: 세 줄 × 네 칸
  const LEY = [-53.3, 0, 53.3].flatMap(x => [-70, -23.3, 23.3, 70].map(y => Object.assign(ringL([x, y], 7, '#c080ff', 1.4), { env: 1 })));
  const PATH = ps => ps.slice(1).map((p, i) => band(ps[i], p, 3, 'buf', { c: '#d060ff' }));
  const FDON = c => [don(c, s1(6), 230)];
  const RING = c => RG(c, 15.2, 22.5), RWAY = (...cs) => { const g = cs.map(RING); return Object.fromEntries(R8.map(r => [r, g.map(x => x[r])])); }; // 마법진 줄을 따라 함께 걷는 길
  const PA1 = [[0, -23.3], [53.3, -23.3], [53.3, 23.3], [0, 23.3]], PA2 = [[-53.3, -70], [0, -70], [0, -23.3], [-53.3, -23.3], [-53.3, 23.3], [0, 23.3]];
  A1.cards.push(
      C('열 받아서 플레어(전체) → 비도프니르(탱커 셋 쉐어) → 실증 연구', 'Flare Play · Vidohunir · Empirical Research', '비도프니르', '비도프니르 = 무작위 탱커에게 5m 쉐어 → 세 연합 탱커 셋이 모여 나눠 받음 · 실증 연구 = 무작위 한 명을 보고 폭 12m 직선(장판이 늦게 보임) → 샨토토가 몸을 돌린 쪽에서 비킴 · 방향은 예시', [
        ['[열 받아서 플레어] 전체 피해: 광역 치유.', { s: '전체', cast: '열 받아서 플레어', tint: FLASH, mv: { T1: [0, -34], T2: [28, -28], D1: [-24, 20], D2: [24, 20], H1: [-32, 48], H2: [32, 48], D3: [-11, 52], D4: [11, 52] }, tg: TGT(SHT) }],
        ['[비도프니르] 탱커 셋이 한곳에 모여 나눠 받음: 나머지는 5m 밖.', { s: '탱커 셋 쉐어', cast: '비도프니르', mk: ['T1'], mkc: RED, mv: { T1: [0, -44], T2: [11, -44] } }, [on('T1', s1(5), 'safe'), ALK('C', [-11, -44])]],
        ['[실증 연구] 한 명을 보고 폭 12m 직선: 샨토토가 돌아본 쪽(예시: 남동쪽)에서 비킴.', { s: '돌아본 쪽 직선', cast: '실증 연구', face: 150, tint: FLASH, mv: { D2: [-36, 24], H2: [-46, 40], D4: [-14, 72], T1: [0, -34], T2: [28, -28] } }, [band(C0, P(150, 190), s1(12))]]
      ], { start: GP([0, 50], 14, 14), kp: ['탱커 셋이 모임', '몸을 돌린 쪽에서 비킴'], roles: { T1: '경감', T2: '경감', H1: '광역 치유', H2: '광역 치유' } }),

      C('높이 올라 스톤라 → 뭉개버려 퀘이크 = 틈이 가장 넓은 줄', 'Superior Stone II · Groundbreaking Quake', '뭉개버려 퀘이크', '스톤라 = 전체 피해 + 북쪽과 남쪽에서 돌이 들쭉날쭉 솟음(네 줄, 줄마다 폭 12m) → 퀘이크로 남북 돌이 가운데로 밀려와 맞닿음 → 두 돌 사이가 가장 넓은 줄만 틈이 남으니 그 줄 가운데로 · 맞으면 기절 · 돌 모양은 넷 가운데 하나', [
        ['[높이 올라 스톤라] 전체 피해와 함께 위아래에서 돌이 솟음: 네 줄 가운데 가장 넓은 틈을 찾음.', { s: '돌이 솟음', cast: '높이 올라 스톤라', tint: FLASH, mv: { T1: [0, -26], T2: [24, -20], D1: [-22, 16], D2: [22, 16], H1: [-32, 34], H2: [32, 22], D3: [-12, 32], D4: [12, 34] } }, [WL([3, 2, 1, 1], [1, 2, 1, 3]).map(o => hold(o, 1))]],
        ['[뭉개버려 퀘이크] 이 모양은 셋째 줄(동쪽 가까이)이 가장 넓음: 그 줄 가운데로.', { s: '넓은 줄로', cast: '뭉개버려 퀘이크', mv: HOL(20, 0) }, [band([20, -23], [20, 23], 40, 'safe')]],
        ['[뭉개버려 퀘이크] 위아래 돌이 맞닿음: 틈에 있으면 안전.', { s: '맞닿음', cast: '뭉개버려 퀘이크', by: null, tint: { c: '#c0a060', a: 0.25 } }, [WL(ADV([3, 2, 1, 1]), ADV([1, 2, 1, 3]), 1), COMP([[0, -23, 40, 23]], 'bad', {}, 80, 100)]]
      ], { kp: ['틈이 가장 넓은 줄', '그 줄의 가운데'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('이동 마법진 전개 ① = 이어진 차례대로 샨토토 곁', 'Diagrammatic Doorway I', '멀어지면 파이어', '마법진 열둘(세 줄 × 네 칸) 가운데 샨토토가 선 곳에서 보랏빛 줄이 셋 이어짐 → 멀어지면 파이어(6m 안쪽만 안전)를 선 자리에서 한 번, 옮겨 가며 세 번 → 늘 샨토토 곁 · 마지막 자리에서 다가오면 블리자드(10m) + 콕 찍어 선더(5m 산개) · 길은 예시', [
        ['[이동 마법진 전개] 보랏빛 줄 셋: 줄이 이어진 차례를 외우고 샨토토 곁으로.', { s: '길 외우기', cast: '이동 마법진 전개', face: null, bm: { [SHT]: PA1[0] }, mv: RING(PA1[0]) }, [hold(PATH(PA1), 2)]],
        ['[멀어지면 파이어] 6m 밖 전부: 첫 자리에서 샨토토 곁.', { s: '첫째 고리', cast: '멀어지면 파이어', face: null, tint: FIRE }, [FDON(PA1[0])]],
        ['[멀어지면 파이어] 약 3초마다 다음 마법진으로: 줄을 따라 함께 옮김.', { s: '둘째 · 셋째', cast: '멀어지면 파이어', face: null, tint: FIRE, bm: { [SHT]: [PA1[1], PA1[2]] }, nr: 1, mv: RWAY(PA1[1], PA1[2]) }, [FDON(PA1[2])]],
        ['[멀어지면 파이어] 마지막 마법진: 터지자마자 밖으로 나갈 준비.', { s: '마지막 고리', cast: '멀어지면 파이어', face: null, tint: FIRE, bm: { [SHT]: PA1[3] }, nr: 1, mv: RING(PA1[3]) }, [FDON(PA1[3])]],
        ['[다가오면 블리자드 → 콕 찍어 선더] 곧바로 10m 밖: 표시가 붙은 사람은 서로 5m 넘게 떨어짐.', { s: '밖으로 + 산개', cast: '다가오면 블리자드', face: null, mk: ['H1', 'D3', 'D4'], mkc: YEL, tint: { c: '#a0e0ff', a: 0.2 }, mv: { T1: [-32, -4], T2: [44, -18], D1: [-44, -20], D2: [32, -4], H1: [-58, 8], H2: [-6, 62], D3: [-46, 62], D4: [54, 60] } }, [cir(PA1[3], s1(10)), ['H1', 'D3', 'D4'].map(r => on(r, s1(5)))]]
      ], { start: { T1: [0, -34], T2: [28, -28], D1: [-24, 20], D2: [24, 20], H1: [-32, 48], H2: [32, 48], D3: [-11, 52], D4: [11, 52] }, D: LEY, kp: ['줄 따라 샨토토 곁', '마지막만 밖으로'] }),

      C('열 받아서 메테오 = 작은 원 → 큰 운석에서 멀리 → 쉐어', 'Meteoric Rhyme', '열 받아서 메테오', '소운석 투하 = 6m 원이 열두 번 이어짐 · 대운석 투하 = 떨어진 자리에서 멀수록 덜 아픔 · 운석 투하 = 힐러 한 명에게 6m 쉐어(연합마다 모임) · 자리는 예시', [
        ['[소운석 투하] 6m 원이 계속 떨어짐: 원 사이로 움직임.', { s: '작은 원', cast: '소운석 투하', by: null, mv: { T1: [0, -30], T2: [26, -20], D1: [-20, 22], D2: [20, 24], H1: [-34, 56], H2: [34, 54], D3: [-8, 58], D4: [10, 74] } }, [[[-58, -14], [54, -62], [58, 16], [-30, -64], [-60, 82]].map(p => cir(p, s1(6)))]],
        ['[대운석 투하] 큰 운석 둘: 떨어질 곳에서 되도록 먼 구석으로.', { s: '큰 운석', cast: '대운석 투하', by: null, tint: FIRE, mv: GP([-46, 66], 13, 14) }, [cir([44, -58], s1(13)), cir([-44, -64], s1(13)), cir([-6, 26], s1(6))]],
        ['[운석 투하] H1에게 쉐어: 연합끼리 모여 나눠 받음.', { s: '쉐어', cast: '운석 투하', by: null, mk: ['H1'], mkc: GRN, mv: RC1([-34, 52], 13) }, [on('H1', s1(6), 'safe'), [['B', [44, 52]], ['C', [44, -44]]].map(([k, p]) => [ALU(k, p, 12), cir(p, s1(6), 'safe', { nc: 1 })])]]
      ], { kp: ['원 사이로', '큰 운석은 멀리', '연합끼리 쉐어'], roles: { H1: '쉐어 자리', H2: '광역 치유' } }),

      C('충격파(큰 전체) → 파편 낙하', 'Shockwave · Falling Rubble', '충격파', '샨토토가 동쪽이나 서쪽 끝으로 가서 큰 별을 떨어뜨림(때릴 수 없음) → 충격파 = 큰 전체 피해 → 다시 나타난 뒤 파편 낙하 = 8m · 12m 원과 폭 6m · 10m 직선이 잇달아 떨어짐 · 자리는 예시', [
        ['[충격파] 판 밖으로 나가 큰 별을 떨어뜨림: 큰 전체 피해라 경감과 보호막을 모아 버팀.', { s: '큰 전체', cast: '충격파', by: null, face: 270, bm: { [SHT]: [104, 0] }, tint: { c: '#ff9060', a: 0.3 }, mv: GP([-26, 14], 14, 14) }, [U('혜성', [36, -50], 15, '#8a7a6a', { nl: 1 }), { t: '큰 별', xy: [36, -26] }]],
        ['[파편 낙하] 원과 직선이 섞여 떨어짐: 겹치지 않는 자리로.', { s: '파편 ①', cast: '파편 낙하', by: null, bm: { [SHT]: C0 }, mv: { T1: [-18, -18], T2: [-6, -30], D1: [-20, 14], D2: [-8, 24], H1: [-32, 4], H2: [-20, 40], D3: [-34, 26], D4: [-6, 46] } }, [cir([44, 10], s1(12)), cir([-48, -58], s1(8)), cir([-52, 74], s1(8)), band([10, 74], [80, 74], s1(6)), band([18, -100], [18, -20], s1(10))]],
        ['[파편 낙하] 다음 묶음이 이어짐: 방금 터진 자리로 한 걸음.', { s: '파편 ②', cast: '파편 낙하', by: null, mv: { T1: [22, -20], T2: [34, -30], D1: [22, 14], D2: [34, 24], H1: [46, 6], H2: [20, 40], D3: [48, -14], D4: [36, 44] } }, [cir([-44, 0], s1(12)), cir([-14, 78], s1(8)), cir([4, -72], s1(8)), band([-80, -62], [-20, -62], s1(6)), band([66, 60], [66, 100], s1(6))]]
      ], { kp: ['경감을 모음', '원 · 직선 사이'], roles: { H1: '보호막', H2: '광역 치유' } }),

      C('높이 올라 스톤라 ② + 날려버려 에어로 = 돌에 기대 버티기', 'Superior Stone II · Aero Dynamics', '날려버려 에어로', '돌이 솟은 뒤 모두에게 마법각인(10초) → 서풍 마법각인 = 동쪽으로, 동풍 마법각인 = 서쪽으로 50m 밀림 → 밀릴 쪽에 돌 옆면이 있는 자리에 서면 멈춤(넉백 무시도 됨) → 바로 뭉개버려 퀘이크가 오니 넓은 줄로 · 돌 모양은 예시', [
        ['[높이 올라 스톤라] 전체 피해와 함께 돌이 다시 솟음: 어느 줄에 돌 옆면이 있는지 봐 둠.', { s: '돌이 솟음', cast: '높이 올라 스톤라', tint: FLASH, mv: { T1: [0, -26], T2: [24, -20], D1: [-22, 16], D2: [22, 16], H1: [-34, 34], H2: [54, 34], D3: [-14, 36], D4: [54, 10] } }, [WL([1, 2, 1, 3], [1, 2, 3, 1]).map(o => hold(o, 3))]],
        ['[날려버려 에어로] 각인을 읽음: 서풍은 동쪽에, 동풍은 서쪽에 돌 옆면이 있는 칸으로.', { s: '돌에 기대기', cast: '날려버려 에어로', mk: ['T1', 'D1', 'H1', 'D3'], mkc: GRN, mv: { T1: [10, -66], D1: [25, -57], H1: [10, -46], D3: [25, -37], T2: [71, 37], D2: [56, 46], H2: [71, 56], D4: [56, 67] } }, [arr([-36, -40], [-4, -40], 9, GRN), arr([72, 14], [36, 14], 9, WAT), { t: '서풍 = 동쪽으로', xy: [-34, -28] }, { t: '동풍 = 서쪽으로', xy: [54, 1] }]],
        ['[날려버려 에어로] 한꺼번에 밀림: 돌 옆면에 걸리면 떨어지지 않음.', { s: '돌에 걸림', cast: '날려버려 에어로', by: null, tint: WND, kb: [['T1', 'H1', 90, 24], ['D1', 'D3', 90, 9], ['T2', 'H2', 270, 26], ['D2', 'D4', 270, 11]].map(([a, b, dir, d]) => ({ dir, d, who: [a, b], arrow: true, wall: false })) }],
        ['[뭉개버려 퀘이크] 이 모양은 첫째 줄(서쪽 끝)이 가장 넓음: 밀리자마자 달림.', { s: '넓은 줄로', cast: '뭉개버려 퀘이크', mv: Object.fromEntries(Object.entries(HOL(-61, 0)).map(([r, p]) => [r, [...(['T1', 'D1', 'H1', 'D3'].includes(r) ? [[30, -34], [-14, -30]] : [[46, 20], [4, 21]]), p]])) }, [band([-60, -23], [-60, 23], 40, 'safe')]],
        ['[뭉개버려 퀘이크] 위아래 돌이 맞닿음: 첫째 줄에 남은 틈에 있으면 안전.', { s: '맞닿음', cast: '뭉개버려 퀘이크', by: null, tint: { c: '#c0a060', a: 0.25 } }, [WL(ADV([1, 2, 1, 3]), ADV([1, 2, 3, 1]), 1), COMP([[-80, -23, -40, 23]], 'bad', {}, 80, 100)]]
      ], { kp: ['밀릴 쪽에 돌', '밀린 뒤 넓은 줄'], fx: [['d', '서풍 마법각인', '일부', '10초', '끝나면 동쪽으로 크게 밀림'], ['d', '동풍 마법각인', '일부', '10초', '끝나면 서쪽으로 크게 밀림']] }),

      C('이동 마법진 전개 ② = 다섯 줄을 외워 여섯 번', 'Diagrammatic Doorway II', '이동 마법진 전개', '두 번째부터는 보랏빛 줄이 다섯이고 곧 사라짐 → 첫 자리 + 다섯 번 = 고리 여섯 번 · 약 3초 간격 → 앞사람을 따라가기보다 길을 외움 · 마지막은 같은 블리자드 + 선더 · 길은 예시', [
        ['[이동 마법진 전개] 구석에서 줄 다섯: 차례를 입으로 세며 외움.', { s: '다섯 줄', cast: '이동 마법진 전개', face: null, bm: { [SHT]: PA2[0] }, mv: RING([-53.3, -70]) }, [PATH(PA2)]],
        ['[멀어지면 파이어] 줄이 사라진 채 첫째 → 셋째: 샨토토 곁을 따라감.', { s: '첫째 ~ 셋째', cast: '멀어지면 파이어', face: null, tint: FIRE, bm: { [SHT]: [PA2[1], PA2[2]] }, nr: 1, mv: RWAY(PA2[1], PA2[2]) }, [FDON(PA2[2])]],
        ['[멀어지면 파이어] 넷째 → 여섯째: 외운 차례대로 끝까지.', { s: '넷째 ~ 여섯째', cast: '멀어지면 파이어', face: null, tint: FIRE, bm: { [SHT]: [PA2[3], PA2[4], PA2[5]] }, nr: 1, mv: RWAY(PA2[3], PA2[4], PA2[5]) }, [FDON(PA2[5])]],
        ['[다가오면 블리자드 → 콕 찍어 선더] 마지막 자리: 10m 밖으로 나가 산개.', { s: '밖으로 + 산개', cast: '다가오면 블리자드', face: null, mk: ['H1', 'D3', 'D4'], mkc: YEL, tint: { c: '#a0e0ff', a: 0.2 }, mv: { T1: [-32, -4], T2: [44, -18], D1: [-44, -20], D2: [32, -4], H1: [-58, 8], H2: [-6, 62], D3: [-46, 62], D4: [54, 60] } }, [cir(PA2[5], s1(10)), ['H1', 'D3', 'D4'].map(r => on(r, s1(5)))]]
      ], { D: LEY, kp: ['줄은 사라짐', '여섯 번 따라가기'] }),

      C('최종 심사 = 쉐어 세 번 · 되풀이', 'Final Exam', '최종 심사', '최종 심사 = 무작위 힐러에게 6m 쉐어가 세 번 이어짐 → 끝날 때까지 흩어지지 않음 · 그 뒤 실증 연구 → 비도프니르 → 높이 올라 스톤라 + 날려버려 에어로부터 되풀이', [
        ['[최종 심사] H1에게 쉐어 세 번: 모두 모여 세 번 다 받음.', { s: '쉐어 세 번', cast: '최종 심사', mk: ['H1'], mkc: GRN, tint: DK, mv: RC1([0, 44], 13) }, [on('H1', s1(6), 'safe')]],
        ['[실증 연구] 쉐어가 끝나자마자 직선: 샨토토가 돌아본 쪽에서 비킴.', { s: '직선', cast: '실증 연구', face: 180, tint: FLASH, mv: { T1: [0, -34], T2: [28, -28], D1: [-34, 8], D2: [34, 8], H1: [-34, 40], H2: [34, 40], D3: [-46, 24], D4: [46, 24] } }, [band(C0, [0, 190], s1(12))]]
      ], { kp: ['세 번 다 받기'], roles: { H1: '쉐어 자리', H2: '보호막' } }));

  /* ---------- 2. 알자비 · 메두사 군단가수 (50 × 40m) ---------- */
  const s2 = v => r1(v * 4);
  const RIM2 = COMP([[-96, -76, 96, 76]], 'bad', { env: 1, c: '#d08040' }, 100, 80);
  BASED = () => [{ arena: 'rect', w: 100, h: 80, rail: false }, ...RIM2]; BY = ACR; FACE = null;
  const H2S = { T1: [0, -28], T2: [26, -22], D1: [-20, 18], D2: [20, 18], H1: [-34, 40], H2: [34, 40], D3: [-12, 44], D4: [12, 44] };
  const A2 = { id: 'va3b', name: '알자비 · 메두사 군단가수', color: MDC,
    wake: '네 물결을 버티는 방어전. 떼로 나오면 모아서 광역 · 마지막은 메두사 하나.',
    cards: [
      C('첫째 · 둘째 물결 = 금석상 → 저격병과 약탈자', 'Al Zahbi Wave 1 · 2', '일도양단', '첫째: 금석상 셋 + 라미아 유격병 여섯 · 둘째: 라미아 저격병의 관통 화살(폭 5m) → 상사병 걸린 아바존의 일도양단(가운데에서 22m 밀림) → 쿠트루브 약탈자의 급습(10m 원 둘) · 자리는 예시', [
        ['[대지 파쇄] 금석상 둘레 8m: 원 밖에서 라미아까지 모아 광역.', { s: '모아 잡기', cast: '대지 파쇄', by: ACR, mv: { T1: [0, -9], T2: [38, 0], D1: [-38, 22], D2: [38, 22], H1: [-28, 52], H2: [28, 52], D3: [-9, 50], D4: [9, 50] }, uface: { [ACR]: 'T1' }, tg: TGT(ROV) }, [[[-66, -40], [0, -48], [66, -40]].map((p, i) => [U(NM(ACR, i), p, 11, '#a09060', i ? { nl: 1 } : {}), cir(p, s2(8))]), US(ROV, [[-19, 8], [0, 8], [19, 8], [-19, 28], [0, 28], [19, 28]], 6, '#50a080')]],
        ['[관통 화살] 저격병 넷의 폭 5m 줄: 줄 사이로.', { s: '화살 줄', cast: '관통 화살', by: JAG, mv: { T1: [-8, -14], T2: [8, -14], D1: [-50, 8], D2: [50, 8], H1: [-50, 34], H2: [50, 34], D3: [-8, 26], D4: [8, 26] } }, [US(JAG, [[-75, -73], [-25, -73], [25, -73], [75, -73]], 6, '#c06080'), [-75, -25, 25, 75].map(x => vert(x, s2(5)))]],
        ['[일도양단] 가운데에서 22m 밀림: 가운데에 바짝 붙어 구석 쪽으로 밀리거나 넉백 무시.', { s: '밀림', cast: '일도양단', by: ABA, tint: FLASH, mv: LS([P(-52, 21), P(52, 21), P(-128, 21), P(128, 21), P(-64, 14.5), P(64, 14.5), P(-116, 14.5), P(116, 14.5)]), kb: { from: C0, d: s2(22), arrow: true, wall: false } }, [hold(U(ABA, C0, 9, '#a07050'), 99)]],
        ['[급습] 약탈자 둘의 10m 원: 원 밖에서 무리를 모음.', { s: '원 둘', cast: '급습', by: QUT, mv: { T1: [0, -34], T2: [16, -44], D1: [-12, 36], D2: [12, 36], H1: [-10, 58], H2: [12, 60], D3: [0, 24], D4: [0, 47] } }, [[[-56, 6], [56, 6]].map((p, i) => [U(NM(QUT, i), p, 8, '#8a6a50', i ? { nl: 1 } : {}), cir(p, s2(10))])]]
      ], { start: GP([0, 56], 14, 14), kp: ['모아서 광역', '밀릴 땐 가운데에서 구석 쪽'], roles: { T1: '쫄을 모음', T2: '쫄을 모음', H1: '광역 치유', H2: '광역 치유' } }),

      C('셋째 물결 = 네메아 사자 + 라미아 2호', 'Al Zahbi Wave 3', '용숫바람', '처음엔 사자만 때릴 수 있음 → 영혼 파멸(9m 원 여럿)이 터진 자리마다 공격적인 브후트가 나오니 모아 광역 → 용숫바람(앞 절반) → 하늘깃화살(탱커 13m) → 번개 폭발(전체) · 자리는 예시', [
        ['[영혼 파멸] 9m 원 사이 빈틈으로: 원마다 브후트가 나옴.', { s: '원 사이', cast: '영혼 파멸', by: BHO, uface: { [LIO]: 'T1' }, mv: { T1: [-2, -36], T2: [10, -48], D1: [-18, 26], D2: [18, 26], H1: [-24, 48], H2: [24, 48], D3: [-6, 40], D4: [8, 52] } }, [hold(U(LIO, [0, 0], 14, '#d0a040'), 99), [[-62, -34], [62, -34], [-66, 42], [66, 42]].map((p, i) => [hold(U(NM(BHO, i), p, 6, '#9090c0', i ? { nl: 1 } : {}), 99), cir(p, s2(9))])]],
        ['[용숫바람] 사자 앞 절반(예시: 북쪽): 등 뒤로.', { s: '앞 절반', cast: '용숫바람', by: LIO, uface: { [LIO]: 0 }, tint: WND, bm: Object.fromEntries([[-36, 8], [36, 8], [-38, 24], [38, 24]].map((p, i) => [NM(BHO, i), p])), mv: { T1: [-18, 12], T2: [18, 12] } }, [band([0, 0], [0, -80], 200)]],
        ['[하늘깃화살] 라미아 2호가 탱커 한 명에게 13m 큰 원: 무리에서 멀리 떨어짐.', { s: '탱커 큰 원', cast: '하늘깃화살', by: LA2, mk: ['T1'], mkc: RED, uface: { [LA2]: 'T1', [LIO]: 'T2' }, mv: { T1: [-74, -48], T2: [0, -24] } }, [hold(U(LA2, [40, -40], 8, '#c06090'), 99), on('T1', s2(13))]],
        ['[번개 폭발] 전체 피해: 브후트를 모아 잡으며 광역 치유.', { s: '전체', cast: '번개 폭발', by: LIO, uface: { [LIO]: 'T1', [LA2]: 'T1' }, tint: THU, bm: { [LA2]: [28, -16] }, mv: { T1: [0, -34], T2: [20, -34] }, tg: TGT(BHO) }]
      ], { kp: ['앞 절반은 등 뒤', '큰 원은 혼자 멀리'], roles: { T1: '하늘깃화살 경감', T2: '사자를 잡음', H1: '광역 치유', H2: '광역 치유' } })
    ] };
  BASED = () => [{ arena: 'rect', w: 100, h: 80, rail: false }, ...RIM2, U(MED, C0, 9, MDC)]; BY = MED; FACE = 'T1';
  const EX8 = (ds, k0, k1) => ds.flatMap(a => { const o = []; for (let k = k0; k <= k1; k++) o.push(P(a, s2(8) * k)); return o; });
  A2.cards.push(
      C('파석의 춤 = 네 방향 → 대각선 네 방향 · 그림자 참격', 'Dance to Dust · Shadow Slash', '파석의 춤', '파석의 춤 = 가운데에서 7m 원이 동서남북으로 8m씩 나아가고, 이어서 대각선으로 한 번 더 → 대각선에 섰다가 십자로 옮김 · 우측 / 좌측 그림자 참격 = 이름의 손 쪽 절반(메두사가 보는 쪽 기준, 장판이 늦게 보임)', [
        ['[파석의 춤] 가운데에서 십자로 나아감: 대각선 자리에서 기다림.', { s: '십자 먼저', cast: '파석의 춤', mv: LS([[-46, -46], [46, -46], [-46, 46], [46, 46], [-58, -38], [58, -38], [-58, 38], [58, 38]]) }, [cir(C0, s2(7)), [0, 90, 180, 270].map(a => arr(P(a, 28), P(a, 70), 9, ORA))]],
        ['[파석의 춤] 십자가 바깥으로 지나가고 곧 대각선 차례: 지나간 십자로.', { s: '십자 줄', cast: '파석의 춤', tint: FLASH }, [EX8([0, 90, 180, 270], 1, 1).map(p => cir(p, s2(7))), EX8([90, 270], 2, 2).map(p => cir(p, s2(7), 'bad', { dl: 0.45 }))]],
        ['[파석의 춤] 대각선으로 나아감: 십자 끝에서 버팀.', { s: '대각선 줄', cast: '파석의 춤', tint: FLASH, mv: LS([[-6, -62], [6, -62], [-78, -6], [78, -6], [-78, 6], [78, 6], [-6, 62], [6, 62]]) }, [cir(C0, s2(7)), EX8([45, 135, 225, 315], 1, 1).map(p => cir(p, s2(7), 'bad', { dl: 0.25 })), EX8([45, 135, 225, 315], 2, 2).map(p => cir(p, s2(7), 'bad', { dl: 0.5 }))]],
        ['[우측 그림자 참격] 북쪽을 볼 때 오른쪽 = 동쪽 절반: 서쪽으로.', { s: '오른손 절반', cast: '우측 그림자 참격', face: 0, tint: DK, mv: LS([[-22, -30], [-22, -16], [-40, 24], [-40, 38], [-22, 14], [-22, 28], [-40, 10], [-40, -6]]) }, [band(C0, [100, 0], 160)]]
      ], { start: H2S, kp: ['대각선 → 십자', '이름의 손 반대쪽'] }),

      C('묵살 · 아비규환(전체) → 석화 = 등지기 + 엇갈린 줄', 'Disregard · Bellowing Grunt · Petrifaction', '석화', '묵살 = 전체 피해 + 폭 10m 엇갈린 줄이 두 번 · 아비규환 = 전체 피해 · 석화 = 메두사를 보고 있으면 8초 석화(에스나로 풀림) → 줄 사이로 옮기면서 시전이 끝날 때 등 돌리기 · 줄 자리는 예시', [
        ['[묵살] 전체 피해 + 폭 10m 줄: 첫 줄이 없는 칸으로.', { s: '첫 줄', cast: '묵살', tint: FLASH, mv: LS([[-40, -40], [40, -40], [-40, 40], [40, 40], [-26, -46], [26, -46], [-26, 46], [26, 46]]) }, [[-80, 0, 80].map(x => vert(x, s2(10))), hori(0, s2(10))]],
        ['[석화] 다음 줄이 엇갈려 오고 메두사가 눈을 뜸: 터진 자리로 옮겨 등 돌리기.', { s: '등지기 + 둘째 줄', cast: '석화', eye: 1, tint: { c: '#80c090', a: 0.2 }, mv: LS([[-6, -30], [80, -10], [-80, 10], [6, 32], [-80, -8], [80, 8], [-6, 32], [6, -30]]), pface: AWAY(C0, LS([[-6, -30], [80, -10], [-80, 10], [6, 32], [-80, -8], [80, 8], [-6, 32], [6, -30]])) }, [[-40, 40].map(x => vert(x, s2(10))), [-60, 60].map(y => hori(y, s2(10)))]],
        ['[아비규환] 전체 피해: 석화된 사람은 에스나, 나머지는 광역 치유.', { s: '전체', cast: '아비규환', tint: FLASH, mv: H2S, tg: TGT(MED) }]
      ], { kp: ['줄 사이 + 등지기'], roles: { H1: '광역 치유 · 에스나', H2: '광역 치유 · 에스나' }, fx: [['d', '석화', '메두사를 본 사람', '8초', '움직이지 못함 · 에스나로 풀림']] }));

  /* ---------- 3. 부활한 알렉산더 (네모 반폭 25m) ---------- */
  const s3 = v => r1(v * 4);
  const SQA = { arena: 'rect', w: 100, h: 100, rail: false }, RIM = c => COMP([[-96, -96, 96, 96]], 'bad', { env: 1, c });
  BASED = () => [SQA, U(ALE, C0, 14, ALCO)]; BY = ALE; FACE = 'T1';
  const H3 = { T1: [0, -34], T2: [30, -28], D1: [-24, 22], D2: [24, 22], H1: [-36, 50], H2: [36, 50], D3: [-12, 54], D4: [12, 54] };
  const ARC8 = (a0, a1, d) => LS([0, 1, 2, 3, 4, 5, 6, 7].map(i => P(a0 + (a1 - a0) * i / 7, d)));
  const ACN = a => cone(C0, a, 90, 142);
  const TILE5 = (i, j, k = 'bad', o = {}) => band([-100 + i * 40, -80 + j * 40], [-60 + i * 40, -80 + j * 40], 40, k, o);
  const GR5 = [-60, -20, 20, 60].flatMap(v => [band([v, -100], [v, 100], 1.4, 'buf', { c: '#80c0ff', clip: 0 }), band([-100, v], [100, v], 1.4, 'buf', { c: '#80c0ff', clip: 0 })]).map(z => Object.assign(z, { env: 1 }));
  const CEL = (x, y) => LS([[x - 15, y - 13], [x + 15, y - 13], [x - 15, y + 13], [x + 15, y + 13], [x - 5, y - 13], [x + 5, y - 13], [x - 5, y + 13], [x + 5, y + 13]]);
  const G32 = () => [[-80, 0, 80].map(x => vert(x, 40)), [-40, 40].map(y => hori(y, 40))], G23 = () => [[-40, 40].map(x => vert(x, 40)), [-80, 0, 80].map(y => hori(y, 40))];
  const GO4 = [[-60, -60], [60, -60], [-60, 60], [60, 60]];
  const A3 = { id: 'va3c', name: '부활한 알렉산더', color: ALCO,
    wake: '도는 조준 표적의 방향을 외우고, 늘 부채꼴이 지나간 뒤쪽에 서는 싸움. 가운데에 보조 기관 넷을 부수는 구간이 있음.',
    cards: [
      C('배니시가 IV(전체) → 성스러운 화살 ① = 부채꼴 뒤를 따라가기', 'Banishga IV · Divine Arrow I', '성스러운 화살', '푸른 조준 표적이 돌다가 멈춘 쪽으로 90도 부채꼴이 시작되어 표적이 돌던 방향으로 거의 한 바퀴 돎(12초) → 도는 동안 고리가 안 → 가운데 → 밖 또는 밖 → 가운데 → 안으로 터짐 → 부채꼴 뒤를 따라가며 고리를 비킴 · 끝에 산개 · 방향은 예시(북쪽에서 시계 방향)', [
        ['[배니시가 IV] 전체 피해 + 판 둘레가 위험해짐: 안쪽에서 치유.', { s: '전체', cast: '배니시가 IV', tint: HOLY, mv: H3, tg: TGT(ALE) }],
        ['[성스러운 화살] 표적이 시계 방향으로 돌다 북쪽에 멈춤: 북쪽 반대로 가서 도는 방향을 외움.', { s: '표적 읽기', cast: '성스러운 화살', face: 0, mv: ARC8(130, 230, 60) }, [cir(P(0, 62), 10, 'warn', { c: BLU }), arr(P(20, 62), P(62, 66), 8, BLU), hold(cone(C0, 0, 90, 142, 'warn'), 0)]],
        ['[성스러운 화살] 부채꼴이 남서쪽을 지날 때 가운데 10m 원: 부채꼴 뒤쪽, 10m 밖.', { s: '안쪽 원', cast: '성스러운 화살', by: null, face: 220, tint: HOLY, mv: ARC8(20, 150, 54) }, [ACN(220), cir(C0, s3(10))]],
        ['[성스러운 화살] 다음은 10 ~ 23m 고리: 방금 터진 가운데로.', { s: '가운데 고리', cast: '성스러운 화살', by: null, face: 280, tint: HOLY, mv: ARC8(-20, 212, 30) }, [ACN(280), don(C0, s3(10), s3(23))]],
        ['[성스러운 화살] 마지막은 23 ~ 36m 고리: 가운데에 그대로, 부채꼴만 비킴.', { s: '바깥 고리', cast: '성스러운 화살', by: null, face: 340, tint: HOLY, mv: ARC8(45, 277, 30) }, [ACN(340), don(C0, s3(23), 142)]],
        ['[배니시 IV · 홀리 II] 표시가 붙은 사람은 6m 산개: 나머지는 발밑 원에서 비킴.', { s: '산개', cast: '배니시 IV', by: null, face: 180, mk: ['H1', 'H2', 'D4'], mkc: YEL, mv: { T1: [0, -34], T2: [24, -26], D1: [-20, 20], D2: [20, 20], H1: [-74, 34], H2: [74, 34], D3: [-18, 40], D4: [6, 80] } }, [['H1', 'H2', 'D4'].map(r => on(r, s3(6))), cir([-40, -52], s3(6)), cir([50, -64], s3(6))]]
      ], { start: GP([0, 50], 14, 14), D: RIM('#d0c060'), kp: ['돈 방향 = 부채꼴 방향', '부채꼴 뒤쪽', '고리는 터진 자리로'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('판결의 빛 = 게이지가 먼저 찬 쪽 → 반대쪽', 'Impartial Ruling', '판결의 빛', '보스 양옆에 게이지가 하나씩 → 먼저 가득 찬 쪽 절반이 터지고 3초 뒤 반대쪽 절반 → 바닥 장판이 뜨지 않으니 차오르는 빠르기를 봄 · 가운데 가까이에서 넘나들기 · 쪽은 예시(보스가 남쪽을 봄)', [
        ['[판결의 빛] 서쪽 게이지가 더 빨리 참: 동쪽 가운데 가까이로.', { s: '먼저 찬 쪽', cast: '판결의 빛', face: 180, mv: LS([[22, -24], [22, 24], [34, -38], [34, 38], [20, -8], [20, 8], [34, -16], [34, 16]]) }, [{ t: '92%', xy: [-34, -80] }, { t: '55%', xy: [34, -80] }, band([-100, 0], C0, 200)]],
        ['[판결의 빛] 3초 뒤 동쪽: 방금 터진 서쪽으로 넘어감.', { s: '반대쪽', cast: '판결의 빛', by: null, face: 180, tint: HOLY, mv: LS([[-22, -24], [-22, 24], [-34, -38], [-34, 38], [-20, -8], [-20, 8], [-34, -16], [-34, 16]]) }, [{ t: '100%', xy: [34, -80] }, band(C0, [100, 0], 200)]]
      ], { start: H3, D: RIM('#d0c060'), kp: ['빨리 차는 쪽이 먼저', '3초 뒤 넘어가기'] }),

      C('좌표 측정 → 원형 성례 = 마지막 칸 → 첫 칸', 'Canonize Coordinates · Radiant Sacrament', '원형 성례', '바닥이 10m 칸 스물다섯(다섯 줄)으로 나뉨 → 주황 조준이 칸을 훑는 차례대로 터짐(줄마다 북 → 남, 남 → 북이 번갈아) → 마지막에 터질 칸에 있다가, 첫 칸이 터지면 바로 옆 그 칸으로 · 스물다섯 칸이 3초 안에 다 터짐 · 방향은 예시', [
        ['[원형 성례] 조준이 줄마다 엇갈려 훑고 감: 옆 줄이 시작하는 곳 = 내 줄이 끝나는 칸에 섬.', { s: '차례 외우기', cast: '원형 성례', face: 180, mv: CEL(-40, -80) }, [[-80, 0, 80].map(x => arr([x, -70], [x, 78], 9, ORA)), [-40, 40].map(x => arr([x, 78], [x, -52], 9, ORA))]],
        ['[원형 성례] 첫 칸들이 터짐: 바로 옆 칸이 비자마자 들어갈 준비.', { s: '첫 칸', cast: '원형 성례', by: null, face: 180, tint: HOLY }, [[0, 2, 4].map(i => TILE5(i, 0)), [1, 3].map(i => TILE5(i, 4))]],
        ['[원형 성례] 터진 첫 칸으로 옮김: 내가 있던 칸이 마지막으로 터짐.', { s: '마지막 칸', cast: '원형 성례', by: null, face: 180, tint: HOLY, mv: CEL(-80, -80) }, [[0, 2, 4].map(i => TILE5(i, 4)), [1, 3].map(i => TILE5(i, 0))]]
      ], { D: GR5, kp: ['마지막 칸에서 시작', '첫 칸이 터지면 옆으로'] }),

      C('신성한 불꽃 = 줄 없는 세모 → 메가 홀리(쉐어 세 번)', 'Divine Spear · Mega Holy', '신성한 불꽃', '푸른 불꽃 줄이 바닥에 세모 넷을 그림 → 줄로 둘러싸인 안쪽이 터짐 → 네 구역마다 반쪽씩 비니 가운데 가까운 빈 세모로 · 모양은 바람개비 또는 화살표(예시는 바람개비) · 이어서 힐러에게 6m 쉐어 세 번', [
        ['[신성한 불꽃] 불꽃 줄이 세모 넷을 그림: 줄이 다 이어지기 전에 빈 쪽을 찾음.', { s: '세모 그리기', cast: '신성한 불꽃', face: 180, mv: LS([[32, -14], [24, 28], [44, -22], [44, -10], [58, -20], [58, -34], [72, -14], [72, -44]]) }, [[0, 90, 180, 270].flatMap(a => { const E = P(a, 98), K = P(a + 45, 138); return [band(C0, E, 3, 'buf', { c: BLU }), band(E, K, 3, 'buf', { c: BLU }), band(K, C0, 3, 'buf', { c: BLU })]; })]],
        ['[신성한 불꽃] 줄 안쪽이 터짐: 빈 세모 안에서 버팀.', { s: '터짐', cast: '신성한 불꽃', by: null, face: 180, tint: { c: '#80b0ff', a: 0.22 }, mv: { T1: [32, -14], T2: [32, -3], D1: [44, -22], D2: [44, -8], H1: [58, -20], H2: [58, -34], D3: [72, -14], D4: [72, -44] } }, [[22.5, 112.5, 202.5, 292.5].map(a => cone(C0, a, 45, 142))]],
        ['[메가 홀리] H1에게 쉐어 세 번: 모두 모여 끝까지 받음.', { s: '쉐어 세 번', cast: '메가 홀리', face: 180, mk: ['H1'], mkc: GRN, tint: HOLY, mv: RC1([0, 46], 13) }, [on('H1', s3(6), 'safe')]]
      ], { D: RIM('#d0c060'), kp: ['줄 안쪽이 위험', '쉐어는 세 번'], roles: { H1: '쉐어 자리', H2: '광역 치유' } })
    ] };
  // 보조 기관 구간: 본체는 때릴 수 없음
  BASED = () => [SQA, U(ALE, [0, -118], 16, ALCO), ...RIM('#d0c060')]; BY = GOR; FACE = null;
  const GOS = (o = {}) => GO4.map((p, i) => U(NM(GOR, i), p, 9, '#c0b070', Object.assign({}, i ? { nl: 1 } : {}, o[i] || {})));
  A3.cards.push(
      C('보조 기관 기동 → 절대 방어 = 방벽 없는 기관부터', 'Sacred Assembly · Perfect Defense', '절대 방어', '네 구석 3m 원에서 고르디우스 시스템 넷이 나오고 본체는 때릴 수 없음 → 반사 방벽을 두른 기관은 때리면 크게 되받으니 방벽 없는 쪽부터 → 방전(7m) · 환형 방전(7 ~ 18m) · 성화(발밑 5m) → 에테르 게이지가 100이 되기 전에 넷 모두 부숨 · 못 부수면 전멸 · 방벽 자리는 예시', [
        ['[보조 기관 기동] 네 구석 작은 원에서 기관이 나옴: 원에서 비킴.', { s: '넷 등장', cast: '보조 기관 기동', by: ALE, mv: GP([0, 10], 14, 14) }, [GO4.map(p => cir(p, s3(3)))]],
        ['[절대 방어] 방벽을 두른 기관(북서 · 남동)은 때리지 않음: 방벽 없는 둘부터.', { s: '방벽 없는 쪽', cast: '반사 방벽', mv: { T1: [44, -44], D1: [38, -56], H1: [22, -40], D3: [26, -26], T2: [-44, 44], D2: [-38, 56], H2: [-22, 40], D4: [-26, 26] }, tg: { T1: GOR + '#2', D1: GOR + '#2', H1: GOR + '#2', D3: GOR + '#2', T2: GOR + '#3', D2: GOR + '#3', H2: GOR + '#3', D4: GOR + '#3' } }, [GOS({ 0: { md: '방벽' }, 3: { md: '방벽' } }).map(v => hold(v, 1)), ALU('B', [64, 4], 11), ALU('C', [-64, -4], 11)]],
        ['[방전 · 환형 방전] 원이면 7m 밖, 고리면 기관에 붙기: 성화 원도 같이 비킴.', { s: '원 / 고리', cast: '방전', mv: { T1: [46, -60], D1: [46, -73], H1: [60, -46], D3: [73, -48], T2: [-24, 38], D2: [-18, 56], H2: [-60, 24], D4: [-28, 22] } }, [don([60, -60], s3(7), s3(18)), cir([-60, 60], s3(7)), cir([6, -8], s3(5)), cir([-6, 82], s3(5))]],
        ['[신성한 심판] 넷을 다 부수면 게이지가 100이 되지 않음: 큰 전체 피해를 버팀.', { s: '심판', cast: '신성한 심판', by: ALE, tint: { c: '#ffe0a0', a: 0.35 }, mv: GP([0, 42], 14, 14), tg: TGT(ALE) }]
      ], { kp: ['방벽은 때리지 않기', '게이지 100 전에 넷'], roles: { T1: '한 묶음 담당', T2: '반대 묶음', H1: '광역 치유', H2: '보호막' }, fx: [['d', '절대 방어', '방벽을 두른 기관', '', '때리면 크게 되받음']] }));
  BASED = () => [SQA, U(ALE, C0, 14, ALCO), ...RIM('#d0c060')]; BY = ALE; FACE = 'T1';
  A3.cards.push(
      C('성스러운 화살 ② = 부채꼴 뒤 + 격자 네 번', 'Divine Arrow II', '성스러운 화살', '두 번째는 고리 대신 폭 10m 격자가 네 번(세로 셋 + 가로 둘 ↔ 세로 둘 + 가로 셋) → 부채꼴이 지나간 쪽 빈칸에서 시작해, 격자가 바뀔 때마다 비스듬히 옆 칸으로 · 끝에 산개 · 방향은 예시(북쪽에서 시계 방향)', [
        ['[성스러운 화살] 표적이 북쪽에 멈춤(시계 방향): 부채꼴이 떠나는 북서쪽 뒤 칸을 노림.', { s: '표적 읽기', cast: '성스러운 화살', face: 0, mv: ARC8(222, 300, 66) }, [cir(P(0, 62), 10, 'warn', { c: BLU }), arr(P(20, 62), P(62, 66), 8, BLU), cone(C0, 0, 90, 142, 'warn')]],
        ['[성스러운 화살] 첫 격자: 부채꼴 뒤쪽 빈칸(북서쪽)으로.', { s: '격자 ①', cast: '성스러운 화살', by: null, face: 40, tint: HOLY, mv: CEL(-40, -80) }, [ACN(40), G32()]],
        ['[성스러운 화살] 둘째 격자는 빈칸을 채움: 비스듬히 옆 칸으로.', { s: '격자 ②', cast: '성스러운 화살', by: null, face: 100, tint: HOLY, mv: CEL(0, -40) }, [ACN(100), G23()]],
        ['[성스러운 화살] 셋째 격자: 부채꼴을 따라 동쪽 칸으로.', { s: '격자 ③', cast: '성스러운 화살', by: null, face: 220, tint: HOLY, mv: CEL(41, 0) }, [ACN(220), G32()]],
        ['[성스러운 화살] 넷째 격자: 한 번 더 비스듬히.', { s: '격자 ④', cast: '성스러운 화살', by: null, face: 280, tint: HOLY, mv: CEL(78, 40) }, [ACN(280), G23()]],
        ['[배니시 IV · 홀리 II] 6m 산개와 발밑 원: 서로 떨어짐.', { s: '산개', cast: '배니시 IV', by: null, face: 180, mk: ['H1', 'H2', 'D4'], mkc: YEL, mv: { T1: [0, -34], T2: [24, -26], D1: [-20, 20], D2: [20, 20], H1: [-74, 34], H2: [74, 34], D3: [-18, 40], D4: [6, 80] } }, [['H1', 'H2', 'D4'].map(r => on(r, s3(6))), cir([-40, -52], s3(6)), cir([50, -64], s3(6))]]
      ], { start: H3, kp: ['부채꼴 뒤쪽 칸', '격자마다 비스듬히'] }),

      C('지원 명령 = 먼저 이어진 기관의 반대 → 터진 쪽', 'Reinforcements · Electrify', '지원 명령', '보조 기관 기동으로 기관 넷이 다시 나옴(이번엔 때릴 수 없음) → 지원 명령으로 둘씩 차례로 줄이 이어짐 → 이어진 차례대로 대방전(18m 원) → 나중 둘 곁에 있다가 먼저 둘이 터지면 그 자리로 · 짝은 예시', [
        ['[지원 명령] 서쪽 둘이 먼저, 동쪽 둘이 나중에 이어짐: 나중 쪽인 동쪽으로.', { s: '줄 차례', cast: '지원 명령', face: 180, mv: GP([72, 0], 12, 14) }, [GO4.map((p, i) => hold(U(NM(GOR, i), p, 9, '#c0b070', i ? { nl: 1 } : {}), 2)), te(ALE, GOR, C0, GO4[0], ORA), te(ALE, GOR + '#3', C0, GO4[2], ORA), [1, 3].map(i => Object.assign(te(ALE, NM(GOR, i), C0, GO4[i], SKY), { dl: 0.55 }))]],
        ['[대방전] 먼저 이어진 서쪽 둘이 18m 원: 동쪽 끝이면 안전.', { s: '먼저 둘', cast: '대방전', by: GOR, face: 180, tint: THU }, [[GO4[0], GO4[2]].map(p => cir(p, s3(18)))]],
        ['[대방전] 약 3초 뒤 동쪽 둘: 방금 터진 서쪽으로.', { s: '나중 둘', cast: '대방전', by: GOR + '#2', face: 180, tint: THU, mv: GP([-72, 0], 12, 14) }, [[GO4[1], GO4[3]].map(p => cir(p, s3(18)))]]
      ], { kp: ['나중에 이어진 쪽부터', '3초 뒤 반대로'] }),

      C('성스러운 빛의 창(탱커 직선) + 배니시 IV(산개) · 되풀이', 'Divine Bolt · Loop', '성스러운 빛의 창', '어그로 탱커에게 폭 6m 직선 + 여러 명 6m 산개가 함께 → 그 뒤 원형 성례 → 판결의 빛(둘째 절반과 산개가 함께) → 지원 명령 → 판결의 빛 → 배니시가 IV → 신성한 불꽃 + 메가 홀리 → 성스러운 화살 ②를 되풀이', [
        ['[성스러운 빛의 창] T1에게 폭 6m 직선: 나머지는 직선 밖에서 산개.', { s: '탱커 직선', cast: '성스러운 빛의 창', mk: ['T1', 'H1', 'D3', 'D4'], mkc: { T1: RED, H1: YEL, D3: YEL, D4: YEL }, mv: { T1: [0, -46], T2: [30, -28], D1: [-22, 22], D2: [22, 22], H1: [-74, 20], H2: [48, 44], D3: [-34, 74], D4: [34, 78] } }, [band(C0, [0, -100], s3(6)), ['H1', 'D3', 'D4'].map(r => on(r, s3(6)))]],
        ['[판결의 빛] 되풀이에서는 둘째 절반과 산개가 겹침: 안전한 절반 안에서 벌림.', { s: '절반 + 산개', cast: '판결의 빛', by: null, face: 180, tint: HOLY, mk: ['H1', 'D3', 'D4'], mkc: YEL, mv: { T1: [-20, -26], T2: [-22, -8], D1: [-22, 10], D2: [-22, 26], H1: [-72, -60], H2: [-36, -4], D3: [-72, 0], D4: [-72, 60] } }, [band(C0, [100, 0], 200), ['H1', 'D3', 'D4'].map(r => on(r, s3(6)))]]
      ], { kp: ['탱커는 혼자 북쪽', '절반 안에서 산개'], roles: { T1: '경감 · 직선을 밖으로', T2: '어그로 준비' } }));

  /* ---------- 4. 루메트 정원 · 프로마시아 전반 (둥근 판 25m) ---------- */
  const s4 = v => r1(v * 100 / 30), s5 = v => r1(v * 4);
  BASED = () => [{ arena: 'rect', w: 100, h: 80, rail: false }, U(AER, C0, 11, AEC)]; BY = AER; FACE = null;
  const Z4 = [[-66, -52], [66, -52], [66, 52], [-66, 52]], ZD = (h = 0) => Z4.map((p, i) => hold(U(NM(ZDE, i), p, 8, '#c0a0d0', i ? { nl: 1 } : {}), h));
  const EDGE = c => Object.assign(don(C0, 97, 104, 'bad', { c, clip: 0 }), { env: 1 });
  const PUD = [0, 60, 120, 180, 240, 300].map(a => P(a, 60)), PUDS = () => PUD.map(p => Object.assign(cir(p, 13, 'buf', { c: '#50c070' }), { env: 1 }));
  const EXP = as => as.map(a => cir(P(a, 60), s5(16)));
  const PIN = { c: '#b060e0' }, LINKS = as => as.map(([a, b]) => band(P(a, 60), P(b, 60), 3, 'buf', PIN));
  const HP5 = { T1: [0, -34], T2: [30, -26], D1: [-22, 22], D2: [22, 22], H1: [-34, 44], H2: [34, 44], D3: [-12, 48], D4: [12, 48] };
  const A4 = { id: 'va3d', name: '루메트 정원 · 프로마시아 (전반)', color: PRC,
    wake: '구슬이 어느 웅덩이에서 멈추는지 끝까지 따라가 봄 · 붉은 고리 = 밖, 초록 고리 = 안. 알샤알이 안전한 자리로 움직이니 헷갈리면 따라감.',
    cards: [
      C('오아언 + 오제데이 넷 = 빈틈으로 네 번 → 산개', 'The Garden of Ru\'Hmet', '빙하 쪼개기', '오아언의 빙하 쪼개기(30도 부채꼴 다섯, 등 뒤가 빔)와 오제데이 넷의 광화학 경결(30도)이 함께, 모양을 바꿔 네 번 → 오로라 바람(6m 산개) + 정전기 발광체(8m 원 셋) → 모아서 광역 · 충격 기류 = 전체 피해 · 방향은 예시', [
        ['[빙하 쪼개기] 오아언 등 뒤나 부채꼴 사이로: 오제데이의 부채꼴도 함께 봄.', { s: '빈틈 ①', cast: '빙하 쪼개기', uface: { [AER]: 0 }, mv: GP([0, 52], 12, 13) }, [ZD(99), [0, 60, 120, 240, 300].map(a => cone(C0, a, 30, 142)), Z4.map((p, i) => cone(p, [180, 180, 0, 0][i], 30, 170))]],
        ['[빙하 쪼개기] 모양이 바뀌어 모두 네 번: 그때마다 빈틈을 다시 찾음.', { s: '빈틈 ② ~ ④', cast: '빙하 쪼개기', uface: { [AER]: 180 }, mv: GP([0, -52], 12, 13) }, [[180, 240, 300, 60, 120].map(a => cone(C0, a, 30, 142)), Z4.map((p, i) => cone(p, [180, 180, 0, 0][i], 30, 170))]],
        ['[오로라 바람] 표시가 붙은 사람은 6m 산개: 오제데이의 8m 원도 비킴.', { s: '산개 + 원', cast: '오로라 바람', uface: { [AER]: 'T1' }, mk: ['H1', 'H2', 'D4'], mkc: YEL, tint: SKY ? { c: '#a0d0ff', a: 0.16 } : null, mv: { T1: [0, -28], T2: [24, -22], D1: [-20, 20], D2: [20, 20], H1: [-62, 10], H2: [62, 10], D3: [-14, 38], D4: [0, 57] } }, [['H1', 'H2', 'D4'].map(r => on(r, s4(6))), [[-36, -52], [44, -56], [58, 58]].map(p => cir(p, s4(8)))]],
        ['[충격 기류] 전체 피해: 다섯을 한곳에 모아 광역으로 잡음.', { s: '모아 잡기', cast: '충격 기류', uface: { [AER]: 'T1' }, tint: FLASH, bm: Object.fromEntries([[-28, -14], [32, 0], [46, 16], [-42, 8]].map((p, i) => [NM(ZDE, i), p])), mv: { H1: [-34, 44], H2: [34, 44], D4: [12, 50], D3: [-12, 50] }, tg: TGT(AER) }]
      ], { start: GP([0, 62], 14, 12), kp: ['등 뒤 = 빈틈', '산개 뒤 모아 잡기'], roles: { T1: '오아언', T2: '오제데이를 모음', H1: '광역 치유', H2: '광역 치유' } })
    ] };
  BASED = () => [EDGE('#a060d0'), U(PRO, C0, 13, PRC)]; BY = PRO; FACE = 'T1';
  const Pl = (a, t = '') => P(a, 60);
  const BEH = () => LS([0, 1, 2, 3, 4, 5, 6, 7].map(i => P(-73.5 + i * 21, 29, [0, -30])));
  // 허무한 세계: 13 × 13m 발판 셋(가운데에서 13m · 120도씩)
  const CT3 = [[0, 52], [-45, -26], [45, -26]], SQP = (c, rot, k, o) => { const u = P(rot + 90, 26, c), v = P(rot - 90, 26, c); return band(v, u, 52, k, o); };
  const PLTS = h => [{ plat: 'path', from: P(180, 26), to: P(180, 78), w: 52, h, c: '#8878a0' }, { plat: 'path', from: P(300, 26), to: P(300, 78), w: 52, h, c: '#8878a0' }, { plat: 'path', from: P(60, 26), to: P(60, 78), w: 52, h, c: '#8878a0' }];
  A4.cards.push(
      C('신의 노랫소리 → 덧없는 순간 ① = Z자 둘 → ×자 넷', 'Empty Salvation · Fleeting Eternity I', '덧없는 순간', '신의 노랫소리 = 전체 피해 + 초록 웅덩이 여섯(밟으면 과중력) → 덧없는 순간 = 보랏빛 구슬이 가운데에서 이어진 웅덩이를 따라 감 → 멈춘 웅덩이가 16m로 터짐 · 첫 번째는 둘(Z자), 두 번째는 넷(×자) · 방향은 예시', [
        ['[신의 노랫소리] 전체 피해와 함께 초록 웅덩이 여섯: 밟으면 느려지니 비켜 섬.', { s: '전체 + 웅덩이', cast: '신의 노랫소리', tint: DK, mv: HP5, tg: TGT(PRO) }],
        ['[덧없는 순간] 구슬 둘이 북 → 북동, 남 → 남서로 감: 멈출 곳의 옆(남동쪽)으로.', { s: 'Z자 따라가기', cast: '덧없는 순간', face: 180, mv: GP(P(150, 74), 11, 13) }, [hold([band(C0, P(0, 60), 3, 'buf', PIN), band(C0, P(180, 60), 3, 'buf', PIN), LINKS([[0, 60], [180, 240]])], 0), arr(P(12, 58), P(48, 58), 7, PUR), arr(P(192, 58), P(228, 58), 7, PUR)]],
        ['[폭발] 멈춘 웅덩이 둘이 16m로 터짐: 옆쪽이면 닿지 않음.', { s: '둘 터짐', cast: '폭발', by: null, face: 180, tint: DK }, [EXP([60, 240])]],
        ['[덧없는 순간] 이번엔 구슬 넷이 한꺼번에 ×자로: 북쪽 끝이나 남쪽 끝으로.', { s: '×자 넷', cast: '덧없는 순간', face: 180, mv: { T1: [-6, -80], D1: [6, -80], H1: [-18, -90], D3: [18, -90], T2: [-6, 80], D2: [6, 80], H2: [-18, 90], D4: [18, 90] } }, [[60, 120, 240, 300].map(a => band(C0, P(a, 60), 3, 'buf', PIN)), [60, 120, 240, 300].map(a => arr(P(a, 18), P(a, 46), 7, PUR))]],
        ['[폭발] 구슬이 멈춘 넷이 터짐: 판 끝에 붙어 버팀.', { s: '넷 터짐', cast: '폭발', by: null, face: 180, tint: DK }, [EXP([60, 120, 240, 300])]]
      ], { start: GP([0, 70], 14, 14), D: PUDS(), kp: ['구슬이 멈출 곳', '둘 = 옆 · 넷 = 북남 끝'], roles: { H1: '광역 치유', H2: '광역 치유' }, fx: [['d', '과중력', '웅덩이를 밟은 사람', '', '이동 속도가 느려짐']] }),

      C('환상의 고리(밖) → 황혼의 낙원 + 불귀객(등 뒤 + 안)', 'Wheel of Impregnability · Bastion of Twilight', '황혼의 낙원', '큰 고리가 작은 고리로 좁혀 들어와 맞닿을 때 터짐 → 붉은 고리(안쪽을 가리킴) = 고리 안 13m → 밖으로 · 초록 고리(바깥을 가리킴) = 고리 밖 전부 → 안으로 · 불귀객 = 프로마시아 앞 절반이 함께 터짐 → 등 뒤이면서 고리 안 · 보스가 옮긴 자리는 예시', [
        ['[환상의 고리] 붉은 고리가 좁혀 옴: 맞닿기 전에 13m 밖으로.', { s: '붉은 고리 = 밖', cast: '환상의 고리', face: 180, mv: RG(C0, 72, 22.5) }, [ringL(C0, s5(13), RED, 2.4), ringL(C0, 90, RED, 1.4), [0, 90, 180, 270].map(a => arr(P(a, 86), P(a, 58), 7, RED))]],
        ['[환상의 고리] 고리가 맞닿음: 안쪽이 터지니 밖에서 버팀.', { s: '안쪽 터짐', cast: '환상의 고리', by: null, face: 180, tint: DK }, [cir(C0, s5(13))]],
        ['[황혼의 낙원] 북쪽으로 옮겨 초록 고리: 프로마시아 등 뒤이면서 가까이.', { s: '초록 고리 = 안', cast: '황혼의 낙원', face: 180, bm: { [PRO]: [0, -30] }, mv: BEH() }, [ringL([0, -30], s5(8), GRN, 2.4), arr([0, 6], [0, 44], 8, GRN), band([0, -30], [0, 100], 220, 'warn')]],
        ['[불귀객 + 황혼의 낙원] 앞 절반과 고리 밖이 거의 함께 터짐: 등 뒤에서 버팀.', { s: '앞 절반 + 고리 밖', cast: '불귀객', face: 180, tint: DK }, [band([0, -30], [0, 100], 220), don([0, -30], s5(8), 200)]]
      ], { kp: ['붉은 고리 = 밖', '초록 고리 = 안', '보스 등 뒤'] }),

      C('덧없는 순간 ② = 둘 → 둘 → 둘 · 혜성(탱커 셋)', 'Fleeting Eternity II · Comet', '덧없는 순간', '구슬이 차례로 멈춰 웅덩이가 둘씩 세 번 터짐(약 3초 간격, 서로 마주 보는 둘) → 다음에 터질 둘의 옆으로 조금씩 돌기 → 끝나자마자 혜성 = 세 연합 탱커에게 6m 원 · 차례는 예시', [
        ['[폭발] 첫 둘은 북동 · 남서: 남동쪽 끝에서 시작.', { s: '첫째 둘', cast: '덧없는 순간', face: 180, tint: DK, mv: GP(P(150, 74), 11, 13) }, [EXP([60, 240]), arr(P(158, 92), P(200, 92), 7, GRN)]],
        ['[폭발] 다음 둘은 북서 · 남동: 남쪽을 지나 남서쪽으로.', { s: '둘째 둘', cast: '폭발', by: null, face: 180, tint: DK, mv: GP(P(210, 74), 11, 13) }, [EXP([300, 120]), arr(P(222, 92), P(262, 92), 7, GRN)]],
        ['[폭발] 마지막은 북 · 남: 서쪽 끝으로.', { s: '셋째 둘', cast: '폭발', by: null, face: 180, tint: DK, mv: GP(P(270, 74), 11, 13) }, [EXP([0, 180])]],
        ['[혜성] 탱커 셋에게 6m 원: 서로도, 무리와도 떨어짐.', { s: '탱커 셋', cast: '혜성', mk: ['T1', 'T2'], mkc: RED, mv: { T1: [-30, -54], T2: [66, 0], D1: [-22, 20], D2: [22, 20], H1: [-28, 44], H2: [28, 44], D3: [-9, 40], D4: [9, 40] } }, [['T1', 'T2'].map(r => on(r, s5(6))), ALK('C', [-66, 0]), cir([-66, 0], s5(6), 'bad', { nc: 1 })]]
      ], { D: PUDS(), kp: ['둘씩 세 번', '탱커 셋 따로'], roles: { T1: '혜성 경감', T2: '혜성 경감' } }),

      C('허무한 세계 = 연합마다 발판 하나', 'False Genesis', '허무한 세계', '프로마시아가 사라지고 작은 네모 셋만 남음(13 × 13m) → 연합마다 하나씩 나뉨 → 발판마다 기억의 그릇이 하나 → 오만 게이지가 100이 되기 전에 셋 모두 부숨 · 못 부수면 전멸 · 먼저 끝낸 연합은 전송장치로 옆 발판을 도움 · 나누는 쪽은 예시(보스를 볼 때 왼쪽 A · 가운데 B · 오른쪽 C)', [
        ['[허무한 세계] 네모 셋을 뺀 바닥이 모두 사라짐: 연합끼리 자기 네모로.', { s: '셋으로 나뉨', cast: '허무한 세계', bm: { [PRO]: [0, -112] }, tint: DK, mv: GP(P(300, 52), 10.6, 12) }, [[180, 300, 60].map(a => band(P(a, 26), P(a, 78), 52, 'safe')), ALU('B', P(180, 52), 12), ALU('C', P(60, 52), 12)]],
        ['[기억의 그릇] 발판마다 하나씩: 게이지가 차기 전에 부숨.', { s: '그릇 부수기', cast: '', bm: { [PRO]: [0, -150] }, tint: { c: '#403060', a: 0.12 }, mv: RG(P(300, 52), 19, 0), tg: TGT(MEM + '#2') }, [Object.assign(don(C0, 0.5, 97, 'shade', { c: '#181028', clip: 0 }), {}), PLTS(5), [180, 300, 60].map(a => band(P(a, 26), P(a, 78), 52, 'buf', { c: '#e6dcff', fall: 0, clip: 0 })), [180, 300, 60].map((a, i) => U(NM(MEM, i), P(a, 52), 7, '#6080e0', i ? { nl: 1 } : {})), ALU('B', P(180, 68), 10), ALU('C', P(60, 68), 10)]]
      ], { kp: ['연합마다 네모 하나', '그릇 셋을 모두'], roles: { T1: '그릇 담당', H1: '연합 치유', H2: '연합 치유' } }));
  // 발판 하나(13 × 13m)를 크게: 1m = 15.4
  const s6 = v => r1(v * 100 / 6.5);
  const CORN = [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, y]) => [{ plat: 'box', xy: [x * 80, y * 101], w: 40, d: 4, h: 7, c: '#7060a0' }, { plat: 'box', xy: [x * 101, y * 80], w: 4, d: 40, h: 7, c: '#7060a0' }]);
  BASED = () => [SQA, U(MEM, C0, 9, '#6080e0'), CORN].flat(); BY = MEM; FACE = null;
  A4.cards.push(
      C('발판 쫄 셋 = 바람 · 장막 · 포위 → 공허한 씨앗(넉백)', 'Empty Thinker · Weeper · Wanderer', '공허한 씨앗', '발판 하나를 크게 그림 · 때릴 수 없는 쫄 셋 가운데 한 종류가 나옴 → 사색가 = 폭 6m 직선이 화살표 쪽으로 30도씩 네 번 · 통곡자 = 앞 네모 셋, 한 칸만 빔 · 방랑자 = 6m 원 둘 → 둘 · 모두 끝나면 그릇에서 10m 밀림 → 네 구석의 벽으로 · 방향은 예시', [
        ['[허무한 바람] 사색가의 직선이 화살표 쪽(서쪽)으로 돎: 반대편으로.', { s: '사색가 = 도는 직선', cast: '허무한 바람', by: THI, mv: LS([[58, -44], [74, -44], [58, -20], [74, -20], [58, 4], [74, 4], [58, 28], [74, 28]]) }, [U(THI, [0, -112], 10, '#70a0c0', { look: 180 }), band([0, -100], [0, 146], s6(6)), arr([-52, 46], [-88, 10], 12, ORA)]],
        ['[오로라 장막] 통곡자 셋이 보는 네모 셋이 터짐: 아무도 보지 않는 한 칸으로.', { s: '통곡자 = 빈 칸', cast: '오로라 장막', by: WEE, mv: LS([[24, 28], [80, 28], [24, 52], [80, 52], [42, 34], [61, 34], [42, 66], [61, 66]]) }, [[[-50, -112, 180], [112, -50, 270], [-50, 112, 0]].map(([x, y, l], i) => U(NM(WEE, i), [x, y], 9, '#a080c0', Object.assign({ look: l }, i ? { nl: 1 } : {}))), COMP([[0, 0, 100, 100]])]],
        ['[공허한 포위] 방랑자 넷 가운데 서쪽 둘이 먼저: 동쪽에 있다가 터진 서쪽으로.', { s: '방랑자 = 둘 → 둘', cast: '공허한 포위', by: WAN, mv: LS([[50, -44], [66, -44], [50, -20], [66, -20], [50, 10], [66, 10], [50, 34], [66, 34]]) }, [[[-60, -60], [-60, 60], [88, -72], [88, 72]].map((p, i) => U(NM(WAN, i), p, 7, '#80a080', i ? { nl: 1 } : {})), [[-60, -60], [-60, 60]].map(p => cir(p, s6(6))), arr([26, 0], [-40, 0], 10, GRN)]],
        ['[공허한 씨앗] 그릇에서 10m 밀림: 구석 벽을 등지고 서거나 넉백 무시.', { s: '구석 벽으로', cast: '공허한 씨앗', mv: LS([P(315, 26), P(45, 26), P(225, 26), P(135, 26), P(315, 44), P(45, 44), P(225, 44), P(135, 44)]), tint: DK, kb: { from: C0, d: 62, arrow: true, wall: false } }]
      ], { start: RG(C0, 40), kp: ['도는 쪽의 반대', '빈 칸 하나', '밀릴 땐 구석'], fx: [['d', '전송장치 이용 불가', '발판을 끝낸 연합', '3초', '풀리면 옆 발판으로 갈 수 있음']] }));

  /* ---------- 5. 프로마시아 후반 ---------- */
  BASED = () => [EDGE('#a060d0'), U(PRO, C0, 13, PRC)]; BY = PRO; FACE = 'T1';
  const BLES = off => [0, 45, 90, 135, 180, 225, 270, 315].map(a => cone(C0, a + off, 23, 160));
  const LK = [-90, -70, -50, -30, -10, 10, 30, 50, 70, 90];
  const A5 = { id: 'va3e', name: '프로마시아 (후반)', color: '#80408a',
    wake: '웅덩이 폭발에 고리 · 부채꼴 · 작은 직선이 하나씩 겹침. 먼저 터지는 것부터 하나씩 비킴.',
    cards: [
      C('광포한 신령(전체 + 기절) → 하늘물방울 = 구슬 둘이 떨어진 쪽', 'Deadly Rebirth · Earthbound Heaven', '하늘물방울', '광포한 신령 = 큰 전체 피해 + 남쪽으로 밀리고 8초 넉다운(피할 수 없음) → 다시 웅덩이 여섯이 바깥쪽으로 둘씩 이어짐 → 하늘물방울 = 구슬 셋이 한쪽 끝에 떨어져 반대쪽 끝으로 감 → 멈춘 웅덩이가 16m로 터짐 → 구슬 둘이 가까이 떨어진 쪽이 안전 · 방향은 예시', [
        ['[광포한 신령] 큰 전체 피해 뒤 남쪽으로 밀려 쓰러짐: 경감과 보호막을 모아 버팀.', { s: '전체 + 넉다운', cast: '광포한 신령', face: 180, tint: { c: '#a040c0', a: 0.3 }, mv: GP([0, 34], 14, 13), kb: { dir: 180, d: 30, arrow: true, wall: false } }],
        ['[하늘물방울] 구슬 셋이 북서 · 남서 · 북동에 떨어짐: 둘이 가까운 서쪽으로.', { s: '떨어진 곳', cast: '하늘물방울', face: 180, mv: GP(P(270, 76), 10.5, 13) }, [PUD.map(p => hold(cir(p, 13, 'buf', { c: '#50c070', fall: 0 }), 99)), LINKS([[300, 0], [240, 180], [60, 120]]), [300, 240, 60].map(a => cir(P(a, 60), 7, 'warn', { c: PUR })), arr(P(312, 58), P(348, 58), 7, PUR), arr(P(228, 58), P(192, 58), 7, PUR), arr(P(72, 58), P(108, 58), 7, PUR)]],
        ['[폭발] 구슬이 옮겨 간 북 · 남 · 남동이 터짐: 구슬이 떠난 서쪽은 안전.', { s: '셋 터짐', cast: '폭발', by: null, face: 180, tint: DK }, [EXP([0, 180, 120])]]
      ], { start: HP5, kp: ['경감을 모음', '구슬 둘이 떨어진 쪽'], roles: { H1: '보호막', H2: '광역 치유' } }),

      C('저주의 손길 = 빛나지 않는 손 쪽 + 부채꼴 사이', 'Malevolent Blessing', '저주의 손길', '23도 부채꼴 여덟이 고르게 퍼지고, 동시에 초록으로 빛나는 손 쪽 절반이 터짐 → 빛나지 않는 손 쪽에서 부채꼴 사이로 · 손은 예시(보스가 남쪽을 봄)', [
        ['[저주의 손길] 동쪽 손이 빛남: 서쪽 절반의 부채꼴 사이로.', { s: '손 읽기', cast: '저주의 손길', face: 180, form: { [PRO]: '왼손' }, mv: LS([P(292.5, 34), P(247.5, 34), P(292.5, 58), P(247.5, 58), P(292.5, 46), P(247.5, 46), P(292.5, 72), P(247.5, 72)]) }, [BLES(0).map(z => Object.assign(z, { k: 'warn' })), cir([20, 0], 9, 'warn', { c: GRN })]],
        ['[저주의 손길] 부채꼴 여덟과 동쪽 절반이 함께 터짐: 틈에서 버팀.', { s: '틈에서 버팀', cast: '저주의 손길', by: null, face: 180, tint: DK, form: { [PRO]: '왼손' } }, [BLES(0), band(C0, [100, 0], 200)]]
      ], { kp: ['빛나는 손의 반대', '부채꼴 사이'] }),

      C('하늘물방울 + 황혼의 낙원 + 불귀객 = 등 뒤 → 작은 직선', 'Earthbound Heaven · Bastion · Pestilent Penance', '불귀객', '웅덩이 셋 폭발이 먼저 → 옮겨 간 프로마시아의 초록 고리 안 · 등 뒤 → 곧바로 한 줄로 선 프로마시아의 고리 열 개가 번갈아 앞과 뒤로 폭 5m 직선 → 빛이 나오는 쪽을 보고 내 쪽으로 쏘지 않는 고리 뒤에 섬 · 자리는 예시', [
        ['[폭발] 먼저 웅덩이 셋(남 · 남동 · 남서): 북쪽의 프로마시아 쪽에서 기다림.', { s: '셋 터짐', cast: '폭발', by: null, face: 180, bm: { [PRO]: [0, -30] }, tint: DK, mv: BEH() }, [PUDS(), EXP([180, 120, 240])]],
        ['[불귀객 + 황혼의 낙원] 앞 절반과 고리 밖: 등 뒤에서 버티며 고리 열 개의 빛을 봄.', { s: '등 뒤 + 고리 안', cast: '불귀객', face: 180, tint: DK }, [band([0, -30], [0, 100], 220), don([0, -30], s5(8), 200), LK.map((x, i) => hold(U(NM(LNK, i), [x, -30], 4, '#c080e0', Object.assign({ look: i % 2 ? 0 : 180 }, i ? { nl: 1 } : {})), 1))]],
        ['[불귀객] 고리가 번갈아 앞뒤로 쏨: 남쪽으로 쏘는 고리의 등 뒤 줄로.', { s: '앞 · 뒤 직선', cast: '불귀객', by: LNK, face: 180, tint: DK, mv: LS([[-15, -46], [25, -46], [-5, -56], [35, -56], [-15, -66], [25, -66], [-5, -77], [35, -77]]) }, [LK.map((x, i) => band([x, -30], [x, i % 2 ? -100 : 100], s5(5)))]]
      ], { kp: ['등 뒤 + 고리 안', '내 쪽으로 안 쏘는 고리'] }),

      C('초청 = 탑 셋을 연합끼리 → 웅덩이가 되면 탈출', 'Infernal Deliverance', '초청', '웅덩이 여섯 가운데 하나 걸러 하나(셋)에 4m 탑 → 연합마다 하나씩(여덟 명) 들어감 → 받자마자 그 웅덩이가 커져 8m로 터짐 → 과중력이 걸리니 미리 바깥쪽에 섰다가 나옴 · 탑 짝은 예시(북 A · 남동 B · 남서 C)', [
        ['[초청] 탑 셋이 하나 걸러 하나에: 연합끼리 하나씩 들어감.', { s: '탑 셋', cast: '초청', face: 180, mv: RC1(P(0, 60), 12.4) }, [[0, 120, 240].map(a => cir(P(a, 60), s5(4) + 4, 'safe', { c: ORA })), ALU('B', P(120, 60), 12), ALU('C', P(240, 60), 12)]],
        ['[초청] 탑이 있던 웅덩이가 커짐: 느려지기 전에 8m 밖으로.', { s: '탈출', cast: '초청', by: null, face: 180, tint: DK, mv: LS([[-36, -40], [36, -40], [-44, -50], [44, -50], [-44, -66], [44, -66], [-40, -78], [40, -78]]) }, [[0, 120, 240].map(a => cir(P(a, 60), s5(8))), ALU('B', P(76, 66), 11), ALU('C', P(284, 66), 11)]]
      ], { D: PUDS(), kp: ['연합마다 탑 하나', '받고 바로 탈출'], roles: { H1: '연합 치유', H2: '연합 치유' } }),

      C('덧없는 순간 ③ → 메테오 = 탱커 셋 + 산개', 'Fleeting Eternity III · Meteor', '메테오', '웅덩이가 다시 둘씩 세 번 → 이어서 메테오 = 세 연합 탱커에게 6m 원, 조금 뒤 탱커가 아닌 여러 명에게 6m 산개 → 탱커는 앞쪽, 나머지는 뒤쪽에서 벌림 · 차례는 예시', [
        ['[폭발] 첫 둘은 북 · 남(예시): 서쪽 끝에서 시작해 옆으로 돎.', { s: '둘씩 세 번', cast: '덧없는 순간', face: 180, tint: DK, mv: GP(P(270, 74), 11, 13) }, [PUDS(), EXP([0, 180]), arr(P(262, 92), P(222, 92), 7, GRN)]],
        ['[폭발] 다음은 북서 · 남동: 한 칸 옆 남서쪽으로.', { s: '둘째 둘', cast: '폭발', by: null, face: 180, tint: DK, mv: GP(P(210, 74), 11, 13) }, [PUDS(), EXP([300, 120]), arr(P(202, 92), P(162, 92), 7, GRN)]],
        ['[폭발] 마지막은 북동 · 남서: 남쪽을 지나 남동쪽으로.', { s: '셋째 둘', cast: '폭발', by: null, face: 180, tint: DK, mv: GP(P(150, 74), 11, 13) }, [PUDS(), EXP([60, 240])]],
        ['[메테오] 탱커 셋은 앞쪽에서 따로: 나머지는 뒤쪽에서 6m씩 벌림.', { s: '탱커 + 산개', cast: '메테오', tint: FIRE, mk: ['T1', 'T2', 'H1', 'H2', 'D3', 'D4'], mkc: { T1: RED, T2: RED, H1: YEL, H2: YEL, D3: YEL, D4: YEL }, mv: { T1: [0, -56], T2: [66, -24], D1: [-20, 18], D2: [20, 18], H1: [-80, 24], H2: [80, 24], D3: [-32, 66], D4: [32, 66] } }, [['T1', 'T2', 'H1', 'H2', 'D3', 'D4'].map(r => on(r, s5(6))), ALK('C', [-66, -24]), cir([-66, -24], s5(6), 'bad', { nc: 1 })]]
      ], { kp: ['둘씩 세 번', '탱커 앞 · 나머지 뒤'], roles: { T1: '메테오 경감', T2: '메테오 경감' } }),

      C('되풀이 = 하늘물방울 → 저주의 손길 + 환상의 고리', 'Later combinations', '환상의 고리', '되풀이에서는 고리가 좁혀 오는 동안 웅덩이 셋이 먼저 터지고, 저주의 손길과 고리가 1초 차이로 겹침 → 붉은 고리면 13m 밖, 초록 고리면 안 + 빛나지 않는 손 쪽 + 부채꼴 사이 · 방향은 예시(붉은 고리)', [
        ['[폭발] 웅덩이 셋이 먼저: 구슬 둘이 떨어졌던 서쪽에서 고리 색을 봄.', { s: '웅덩이 먼저', cast: '폭발', by: null, face: 180, tint: DK, mv: LS([P(276, 60), P(264, 60), P(278, 74), P(262, 74), P(270, 72), P(270, 86), P(280, 88), P(260, 88)]) }, [PUDS(), EXP([0, 180, 120]), ringL(C0, s5(13), RED, 2.4)]],
        ['[저주의 손길 + 환상의 고리] 둘이 거의 함께 터짐: 13m 밖, 빛나지 않는 서쪽의 부채꼴 사이로.', { s: '밖 + 틈', cast: '저주의 손길', face: 180, tint: DK, form: { [PRO]: '왼손' }, mv: LS([P(290, 60), P(250, 60), P(292.5, 71), P(247.5, 71), P(286.5, 84), P(253.5, 84), P(297.5, 86), P(242.5, 86)]) }, [BLES(0), band(C0, [100, 0], 200), cir(C0, s5(13))]]
      ], { kp: ['붉은 고리 = 밖', '손 반대쪽 틈'] })
    ] };

  /* ---------- 6. 신룡 (60 × 40m 위층 + 아래층) ---------- */
  const f = 65 / 30; // 1m
  const UC = [0, -50], DC = [0, 56], HOLE = [0, r1(-50 - 6 * f)], TELE = [0, r1(56 - 6 * f)];
  const FLR = [{ arena: 'rect', w: 100, h: 100, rail: false }, Object.assign(band([-100, 0], [100, 0], 200, 'shade', { c: '#141028', clip: 0 }), { env: 1 }), { plat: 'box', xy: UC, w: 130, d: 86, h: 15, c: '#c8b8e0' }, { plat: 'box', xy: DC, w: 130, d: 84, h: 0.27, c: '#5a4a80' },
    Object.assign(cir(HOLE, r1(6 * f), 'buf', { c: '#20183a', nc: 1 }), { env: 1 }), Object.assign(cir(TELE, 6, 'buf', { c: '#60e0ff', nc: 1 }), { env: 1 })], FT = n => [{ t: '위층', xy: [-82, -50], sq: 1, gq: n }, { t: '아래층', xy: [-82, 56], sq: 1, gq: n }];
  const TAILU = o => U(SHN + '#2', [92, 56], 15, SNC, Object.assign({ md: '아래몸', look: 270, nl: 1 }, o));
  BASED = () => [...FLR, U(SHN, [0, -112], 14, SNC), TAILU()]; BY = SHN; FACE = null;
  const TPA = o => Object.fromEntries(Object.entries(o).map(([r, p]) => [r, { to: p, tp: 1, c: '#80e0a0' }])); // 전송장치로 위층에
  const UPG = (c = [0, -24]) => GP(c, 14, 14), DNG = (c = [0, 72]) => GP(c, 14, 14);
  const FBAD = (c, o) => band([c[0] - 65, c[1]], [c[0] + 65, c[1]], 85, 'bad', o);
  const A6 = { id: 'va3f', name: '신룡', color: SNC,
    wake: '판이 두 층. 가운데 구멍으로 떨어지면 아래층, 아래층의 전송장치를 밟으면 위층. 층을 옮기면 대상을 다시 잡음.',
    cards: [
      C('우주의 숨결 = 아래층 · 우주 꼬리 = 위층', 'Cosmic Breath · Cosmic Tail', '우주의 숨결', '그림은 두 층을 앞뒤로 나눠 그림(실제로는 위아래로 겹침) · 우주의 숨결 = 위층 전부 → 구멍으로 내려감 · 우주 꼬리 = 아래층 전부 → 전송장치로 올라감 · 시전 7초 · 체력은 두 층의 신룡이 함께 씀', [
        ['[우주의 숨결] 숨을 들이쉼 = 위층 전부: 가운데 구멍으로 뛰어내림.', { s: '숨결 = 아래로', cast: '우주의 숨결', mv: DNG() }, [FBAD(UC), arr([0, -40], [0, 34], 8, GRN)]],
        ['[우주 꼬리] 꼬리를 세움 = 아래층 전부: 전송장치로 위층에 올라감.', { s: '꼬리 = 위로', cast: '우주 꼬리', mv: TPA(UPG()) }, [FBAD(DC), arr([0, 38], [0, -34], 8, GRN)]]
      ], { start: UPG(), D: FT(2), kp: ['숨결 = 아래층', '꼬리 = 위층'], roles: { T1: '위층 신룡을 잡음', T2: '아래층 신룡을 잡음' } }),

      C('황혼 망토 → 황혼 성운 = 내 색과 같은 층', 'Cloak of Twilight · Twilight Nebula', '황혼 성운', '황혼 망토 = 연합마다 빛 또는 어둠(25초) → 황혼 성운 때 위층은 빛, 아래층은 어둠으로 바뀜 → 내 속성과 같은 층에 있으면 피해 없음 · 연합 색은 예시(A · B 빛, C 어둠)', [
        ['[황혼 망토] 연합마다 같은 색이 걸림: 노란빛인지 보랏빛인지 확인.', { s: '색 확인', cast: '황혼 망토', mk: 'all', mkc: GOL, mv: UPG([0, -22]) }, [ALU('B', [-46, -22], 11), ALU('C', [46, -22], 11)]],
        ['[황혼 성운] 빛은 위층, 어둠은 아래층: 연합째 옮김.', { s: '같은 색 층으로', cast: '황혼 성운', mk: 'all', mkc: GOL }, [Object.assign(band([-65, -50], [65, -50], 85, 'buf', { c: '#ffe080' })), Object.assign(band([-65, 56], [65, 56], 83, 'buf', { c: '#8050d0' })), ALU('B', [-46, -22], 11), ALU('C', [0, 74], 11), arr([38, -12], [16, 50], 8, PUR)]],
        ['[황혼의 빛 · 황혼의 어둠] 두 층이 함께 터짐: 같은 색이면 피해 없음.', { s: '터짐', cast: '황혼 성운', by: null, tint: HOLY, mk: 'all', mkc: GOL }, [ALU('B', [-46, -22], 11), ALU('C', [0, 74], 11)]]
      ], { D: FT(3), kp: ['빛 = 위층', '어둠 = 아래층'], fx: [['d', '황혼 망토[빛]', '연합 전체', '25초', '위층(빛)에서 안전'], ['d', '황혼 망토[어둠]', '연합 전체', '25초', '아래층(어둠)에서 안전']] })
    ] };
  // 한 층만 크게 (60 × 40m)
  const s7 = v => r1(v * 10 / 3), FL1 = { arena: 'rect', w: 100, h: 66.7, rail: false };
  const HOLA = Object.assign(cir([0, -20], 20, 'buf', { c: '#20183a', nc: 1 }), { env: 1 });
  const SFA = () => [[-83.3, -16.7, 50].map(x => vert(x, 33.3)), [-50, 16.7].map(y => hori(y, 33.3))], SFB = () => [[-50, 16.7, 83.3].map(x => vert(x, 33.3)), [-16.7, 50].map(y => hori(y, 33.3))];
  const CE4 = (x, y) => [[x - 6, y - 6], [x + 6, y - 6], [x - 6, y + 6], [x + 6, y + 6]];
  BASED = () => [FL1, HOLA, U(SHN, [0, -88], 14, SNC)]; BY = SHN; FACE = null;
  const VX = (l) => [['T1', '움직임'], ['H1', '멈춤'], ['D3', '보지 않음'], ['D4', '바라봄']].map(([r, t]) => ({ t, xy: [l[r][0], l[r][1] + 15] }));
  const V1 = { T1: [-70, -36], T2: [70, -36], H1: [-70, 38], H2: [70, 38], D1: [-38, 8], D2: [38, 8], D3: [-24, 44], D4: [24, 44] };
  A6.cards.push(
      C('별의 불길 = 격자 둘 → 숨결 / 꼬리', 'Starflare', '별의 불길', '그림은 한 층만 크게 그림 · 폭 10m 줄 다섯(세로 셋 + 가로 둘)이 두 번, 두 층에 똑같이 → 첫 격자의 빈칸에서 비스듬히 옆 칸으로 → 이어서 우주의 숨결이나 우주 꼬리 · 줄 자리는 예시', [
        ['[별의 불길] 첫 격자의 빈칸에 섬: 구멍은 비켜 섬.', { s: '첫 격자', cast: '별의 불길', tint: FLASH, mv: LS([...CE4(-50, -16.7), ...CE4(16.7, 50)]) }, [SFA()]],
        ['[별의 불길] 2초 뒤 빈칸을 채움: 방금 터진 자리로 비스듬히.', { s: '둘째 격자', cast: '별의 불길', by: null, tint: FLASH, mv: LS([...CE4(-83.3, 16.7), ...CE4(-16.7, 16.7)]) }, [SFB()]]
      ], { start: GP([0, 34], 14, 14), kp: ['빈칸 → 터진 자리', '곧바로 층 확인'] }),

      C('파멸의 소용돌이 = 머리 위 그림대로', 'Cataclysmic Vortex', '파멸의 소용돌이', '사람마다 그림이 하나씩 → 재생 = 계속 움직임 · 정지 = 움직이지도 때리지도 않음 · 빗금 친 눈 = 신룡을 보지 않음 · 물음표 눈 = 신룡을 봄 · 틀리면 체력이 1이 됨 · 누구에게 무엇이 붙는지는 예시', [
        ['[파멸의 소용돌이] 7초 동안 머리 위 그림을 읽음: 네 가지 가운데 하나.', { s: '그림 읽기', cast: '파멸의 소용돌이', mk: 'all', mkc: { T1: GRN, T2: GRN, H1: RED, H2: RED, D1: PUR, D3: PUR, D2: BLU, D4: BLU }, mv: V1 }, [VX(V1)]],
        ['[파멸의 소용돌이] 시전이 끝날 때 지킴: 움직임 · 멈춤 · 등지기 · 바라보기.', { s: '지키기', cast: '파멸의 소용돌이', eye: 1, tint: DK, mk: 'all', mkc: { T1: GRN, T2: GRN, H1: RED, H2: RED, D1: PUR, D3: PUR, D2: BLU, D4: BLU }, mv: { T1: [-88, -10], T2: [88, -10] }, pface: Object.assign(AWAY([0, -92], { D1: V1.D1, D3: V1.D3 }), Object.fromEntries(['D2', 'D4'].map(r => [r, (AWAY([0, -92], { a: V1[r] }).a + 180) % 360]))) }, [arr([-72, -34], [-85, -16], 6, GRN), arr([72, -34], [85, -16], 6, GRN)]]
      ], { kp: ['그림대로만', '틀리면 체력 1'], roles: { T1: '움직임(예시)', H1: '멈춤(예시)' } }),

      C('암흑 신성(탱커 셋) → 원자 꼬리 → 회전 돌진', 'Dark Nova · Atomic Tail · Gyre Charge', '원자 꼬리', '암흑 신성 = 세 연합 탱커에게 6m 원 → 원자 꼬리 = 아래층이 통째로 사라짐 → 반드시 위층으로 → 회전 돌진 = 큰 전체 피해 + 넉다운 → 장면이 바뀌고 공허의 왕으로 이어짐(체력은 그대로)', [
        ['[암흑 신성] 탱커 셋에게 6m 원: 서로 떨어지고 무리에서도 멀리.', { s: '탱커 셋', cast: '암흑 신성', mk: ['T1', 'T2'], mkc: RED, tint: DK, mv: { T1: [-46, -38], T2: [46, -38], D1: [-22, 20], D2: [22, 20], H1: [-34, 48], H2: [34, 48], D3: [-11, 44], D4: [11, 44] } }, [['T1', 'T2'].map(r => on(r, s7(6))), ALK('C', [80, 20]), cir([80, 20], s7(6), 'bad', { nc: 1 })]],
        ['[원자 꼬리] 아래층이 사라짐: 아래에 있으면 전송장치로 올라옴.', { s: '위층으로', cast: '원자 꼬리', mv: TPA(GP([0, 34], 14, 14)) }, [arr([-60, 62], [-26, 40], 8, GRN), arr([60, 62], [26, 40], 8, GRN)]],
        ['[회전 돌진] 큰 전체 피해와 넉다운: 경감과 보호막을 모아 버팀.', { s: '큰 전체', cast: '회전 돌진', tint: { c: '#6080ff', a: 0.3 } }]
      ], { kp: ['탱커 셋 따로', '꼬리 = 위층', '경감을 모음'], roles: { T1: '암흑 신성 경감', T2: '암흑 신성 경감', H1: '보호막', H2: '광역 치유' } }));
  BASED = () => [...FLR, U(SHN, [0, -112], 14, SNC), TAILU()];
  A6.cards.push(
      C('두 번째 황혼 망토 = 숨결 · 꼬리를 먼저 피하고 내 층으로', 'Cloak of Twilight II', '황혼 성운', '망토가 걸린 뒤 우주의 숨결이나 우주 꼬리가 한 번 → 먼저 그 층을 피하고, 약 10초 안에 내 색과 같은 층으로 옮김 → 이어서 별의 불길과 파멸의 소용돌이가 함께 · 색은 예시(어둠)', [
        ['[우주 꼬리] 색과 상관없이 먼저 피함: 아래층이 위험하니 모두 위층.', { s: '먼저 피하기', cast: '우주 꼬리', mk: 'all', mkc: PUR, mv: UPG([0, -22]) }, [FBAD(DC), ALU('B', [-46, -22], 11), ALU('C', [46, -22], 11)]],
        ['[황혼 성운] 어둠이 걸린 연합은 곧바로 구멍으로 내려감: 빛은 위층에 남음.', { s: '내 색 층으로', cast: '황혼 성운', mk: 'all', mkc: PUR, tint: DK, mv: DNG([0, 74]) }, [Object.assign(band([-65, -50], [65, -50], 85, 'buf', { c: '#ffe080' })), Object.assign(band([-65, 56], [65, 56], 83, 'buf', { c: '#8050d0' })), ALU('B', [-46, -22], 11), ALU('C', [46, 74], 11), arr([0, -40], [0, 34], 8, PUR)]]
      ], { start: UPG(), D: FT(2), kp: ['피하기가 먼저', '10초 안에 내 층'] }));

  /* ---------- 7. 공허의 왕 (60 × 40m) ---------- */
  BASED = () => [FL1, U(KING, [0, -84], 16, KGC)]; BY = KING; FACE = 180;
  const HK7 = { T1: [-14, -44], T2: [16, -44], D1: [-28, -22], D2: [28, -22], H1: [-34, 26], H2: [34, 26], D3: [-12, 24], D4: [12, 24] };
  const TWR = i => [-87.5 + i * 25, -36];
  const TWS = (h = 0) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => hold(cir(TWR(i), 9, 'safe', { c: ORA }), h));
  const BZ = [0, -66], QCUT = cone(BZ, 225, 90, 200, 'bad', { r1: s7(20) });
  const EXR = [[-53.4, 1], [0, 1], [53.4, 1], [-26.7, -1], [26.7, -1]];
  const EXF = (k0, k1, side) => EXR.filter(([, s]) => !side || s === side).flatMap(([y, s]) => { const o = []; for (let k = k0; k <= k1; k++) o.push([r1(s * (-100 + 26.7 * k)), y]); return o; });
  const A7 = { id: 'va3g', name: '공허의 왕', color: KGC,
    wake: '판은 한 층. 검 두 자루가 어느 쪽을 가리키는지, 두 머리가 어떤 모양을 띄웠는지를 읽음.',
    cards: [
      C('천계의 궤적 = 탑 여덟을 한 명씩, 두 번', 'Celestial Trail', '천계의 궤적', '북쪽에 작은 탑 여덟이 한 줄로 → 탑마다 한 명씩 들어가 칼을 맞대고 버팀 → 큰 피해 + 받는 회복 감소(20초) + 조금 밀림 → 두 번째 탑 여덟은 안 걸린 다른 사람 → 빈 탑이 있으면 전체 피해 · 그림은 연합 A의 네 명과 다른 연합 네 명(예시)', [
        ['[천계의 궤적] 붉은 탑은 빈자리: 여덟 명이 하나씩 들어감(예시: 내 연합은 T1 · D1 · D3 · H1).', { s: '첫째 탑 여덟', cast: '천계의 궤적', mk: ['T1', 'D1', 'D3', 'H1'], mkc: ORA, mv: { T1: TWR(0), D1: TWR(1), D3: TWR(2), H1: TWR(3), T2: [-14, 30], D2: [14, 30], H2: [-14, 46], D4: [14, 46] } }, [TWS(1), [4, 5, 6, 7].map(i => hold(U(i === 4 ? ALT.B : ALT.B + '#' + (i - 3), TWR(i), 5, ALC[i < 6 ? 'B' : 'C'], i > 4 ? { nl: 1 } : {}), 1))]],
        ['[칼 막기] 칼을 맞대고 버틴 뒤 밀려남: 받는 회복이 줄어드니 따로 치유.', { s: '버티고 밀림', cast: '천계의 궤적', by: null, tint: FLASH, kb: { dir: 180, d: 22, who: ['T1', 'D1', 'D3', 'H1'], arrow: true, wall: false } }],
        ['[천계의 궤적] 두 번째 탑 여덟: 받는 회복 감소가 없는 나머지가 들어감.', { s: '둘째 탑 여덟', cast: '천계의 궤적', mk: ['T2', 'D2', 'D4', 'H2'], mkc: ORA, mv: { T2: TWR(0), D2: TWR(1), D4: TWR(2), H2: TWR(3), T1: [-60, 34], D1: [-40, 34], D3: [-20, 34], H1: [0, 34] } }, [TWS(0), [4, 5, 6, 7].map(i => U(i === 4 ? ALT.C : ALT.C + '#' + (i - 3), TWR(i), 5, ALC[i < 6 ? 'B' : 'C'], i > 4 ? { nl: 1 } : {}))]]
      ], { start: GP([0, 34], 14, 14), kp: ['탑마다 한 명', '두 번째는 다른 사람'], roles: { T1: '첫째 탑', T2: '둘째 탑', H1: '첫째 탑', H2: '둘째 탑' }, fx: [['d', '받는 회복 감소', '탑에 들어간 사람', '20초', '두 번째 탑에 들어가지 않음']] }),

      C('공허 선포(전체) → 왼쪽 / 오른쪽 사선검 = 이름 쪽 앞 구석', 'Empty Proclamation · Swordscross', '왼쪽 사선검', '검 두 자루가 폭 30m 세로줄 하나와 폭 36m 비스듬한 줄 하나로 내려침(장판이 늦게 보임) → 북쪽을 볼 때 왼쪽 사선검이면 북서쪽 구석, 오른쪽 사선검이면 북동쪽 구석만 안전 · 비스듬한 줄의 정확한 기울기는 예시', [
        ['[공허 선포] 전체 피해: 광역 치유.', { s: '전체', cast: '공허 선포', tint: { c: '#c09040', a: 0.22 }, mv: HK7, tg: TGT(KING) }],
        ['[왼쪽 사선검] 북쪽을 볼 때 왼쪽: 왼쪽 앞 구석(북서쪽)으로.', { s: '왼쪽 = 북서', cast: '왼쪽 사선검', mv: LS([[-90, -58], [-78, -58], [-66, -58], [-54, -58], [-90, -46], [-78, -46], [-66, -46], [-90, -34]]) }, [band([50, -66.7], [50, 66.7], 100), band([69, -81], [-93, 81], s7(36))]],
        ['[오른쪽 사선검] 북쪽을 볼 때 오른쪽: 오른쪽 앞 구석(북동쪽)으로.', { s: '오른쪽 = 북동', cast: '오른쪽 사선검', mv: LS([[54, -58], [66, -58], [78, -58], [90, -58], [66, -46], [78, -46], [90, -46], [90, -34]]) }, [band([-50, -66.7], [-50, 66.7], 100), band([-69, -81], [93, 81], s7(36))]]
      ], { kp: ['왼쪽 = 북서 구석', '오른쪽 = 북동 구석'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('이중 화염 = 고리를 띄운 머리 쪽으로 바짝', 'Twin Blaze', '이중 화염', '두 머리 가운데 하나는 원, 하나는 고리 그림 → 원 쪽은 가까운 35m까지, 고리 쪽은 20m 밖이 터짐 → 고리를 띄운 머리 쪽으로 가서 왕의 발밑에 바짝 붙음 · 머리는 예시(서쪽이 고리)', [
        ['[이중 화염] 서쪽 머리에 고리, 동쪽 머리에 원: 서쪽 발밑으로.', { s: '그림 읽기', cast: '이중 화염', mv: LS([[-14, -42], [-46, -42], [-10, -29], [-34, -20], [-26, -41], [-36, -33], [-22, -29], [-20, -17]]) }, [ringL([-28, -60], 9, ORA, 2.4), cir([28, -60], 9, 'warn', { c: ORA })]],
        ['[이중 화염] 서쪽은 20m 밖, 동쪽은 35m 안이 터짐: 서쪽 발밑이 안전.', { s: '터짐', cast: '이중 화염', by: null, tint: FIRE }, [QCUT, cone(BZ, 135, 90, s7(35))]]
      ], { kp: ['고리 머리 쪽', '발밑에 바짝'] }),

      C('파멸의 칼날 = 부채꼴 둘 + 머리 위 그림', 'Cataclysmic Blade', '파멸의 칼날', '신룡 때의 그림 넷(움직임 · 멈춤 · 보지 않음 · 바라봄)에 북쪽에서 45도 부채꼴 둘이 겹침 → 먼저 부채꼴 사이로 옮긴 다음 그림을 지킴 · 부채꼴 방향과 그림은 예시', [
        ['[파멸의 칼날] 북쪽에서 부채꼴 둘: 사이 가운데로 먼저 옮기며 그림을 읽음.', { s: '사이로', cast: '파멸의 칼날', mk: 'all', mkc: { T1: GRN, T2: GRN, H1: RED, H2: RED, D1: PUR, D3: PUR, D2: BLU, D4: BLU }, mv: LS([[-16, 12], [16, 12], [-24, 44], [24, 44], [-6, -8], [8, -4], [-10, 32], [10, 32]]) }, [[225, 135].map(a => cone(BZ, a, 45, 200, 'warn'))]],
        ['[파멸의 칼날] 부채꼴이 터질 때 그림도 함께: 멈춤이면 손까지 멈춤.', { s: '그림 지키기', cast: '파멸의 칼날', by: null, eye: 1, tint: DK, mk: 'all', mkc: { T1: GRN, T2: GRN, H1: RED, H2: RED, D1: PUR, D3: PUR, D2: BLU, D4: BLU }, mv: { T1: [-22, 24], T2: [22, 24] }, pface: { D1: 178, D3: 186, D2: 354, D4: 354 } }, [[225, 135].map(a => cone(BZ, a, 45, 200))]]
      ], { kp: ['부채꼴 사이 먼저', '그다음 그림'] }),

      C('버스트 = 퍼지는 고리 둘 → 터진 가운데로', 'Burst', '버스트', '동쪽과 서쪽에 10m 원 → 2초마다 10 ~ 20m, 20 ~ 30m 고리로 퍼짐 → 한쪽 원 바로 밖에 있다가 터지자마자 그 안으로 들어감 → 반대쪽 고리는 거기까지 닿지 않음 · 원 자리는 예시', [
        ['[버스트] 동쪽과 서쪽에 10m 원: 서쪽 원 바로 밖에서 기다림.', { s: '첫 원', cast: '버스트', mv: LS([[-31, -20], [-29, -6], [-29, 8], [-31, 22], [-19, -20], [-17, -6], [-17, 8], [-19, 22]]) }, [[-67, 67].map(x => cir([x, 0], s7(10)))]],
        ['[버스트] 10 ~ 20m 고리: 방금 터진 원 안으로.', { s: '안으로', cast: '버스트', by: null, tint: FLASH, mv: RG([-70, 0], 20) }, [[-67, 67].map(x => don([x, 0], s7(10), s7(20)))]],
        ['[버스트] 20 ~ 30m 고리: 원 안에서 그대로.', { s: '그대로', cast: '버스트', by: null, tint: FLASH }, [[-67, 67].map(x => don([x, 0], s7(20), s7(30)))]]
      ], { kp: ['원 밖 → 원 안'] }),

      C('우주 불꽃 = 지나간 줄로 옮기기', 'Cosmic Flame', '우주 불꽃', '왼쪽과 오른쪽 끝에서 6m 원이 엇갈린 줄로 8m씩 나아감(약 2초 간격) → 다가오는 줄 사이에 있다가, 한쪽 불꽃이 지나가면 그 지나간 줄로 옮겨 반대쪽 불꽃을 흘려보냄 · 줄 수와 자리는 예시', [
        ['[우주 불꽃] 양 끝에서 엇갈려 시작: 서쪽 불꽃 줄 사이에 섬.', { s: '줄 사이', cast: '우주 불꽃', mv: LS([0, 1, 2, 3, 4, 5, 6, 7].map(i => [-72 + i * 10.6, -26.7])) }, [EXF(0, 0).map(p => cir(p, s7(6))), EXR.map(([y, s]) => arr([s * -76, y], [s * -52, y], 7, ORA))]],
        ['[우주 불꽃] 서쪽 불꽃이 위아래로 지나감: 그대로 버팀.', { s: '한쪽 지나감', cast: '우주 불꽃', by: null, tint: FIRE }, [EXF(1, 2).map(p => cir(p, s7(6)))]],
        ['[우주 불꽃] 동쪽 불꽃이 내 줄로 옴: 이미 지나간 북쪽 줄로 옮김.', { s: '지나간 줄로', cast: '우주 불꽃', by: null, tint: FIRE, mv: LS([0, 1, 2, 3, 4, 5, 6, 7].map(i => [-72 + i * 10.6, -57])) }, [EXF(5, 6).map(p => cir(p, s7(6)))]]
      ], { kp: ['줄 사이', '지나간 줄로'] }),

      C('원자 파동 = 0초에 멈출 자리', 'Atomic Ray', '원자 파동', '신비로운 구체 둘이 폭 15m 줄을 달고 하나는 좌우로, 하나는 위아래로 움직임 → 숫자가 0이 될 때 멈춘 자리에서 발사 → 움직이는 방향을 보고 멈출 자리에서 비킴 · 움직이는 폭과 방향은 예시', [
        ['[원자 파동] 구체 둘이 줄을 달고 움직임: 숫자와 방향을 함께 봄.', { s: '움직임 읽기', cast: '원자 파동', mv: GP([-12, 44], 12, 14) }, [hold(U(ORB, [-66.7, -70], 7, '#80c0ff'), 99), hold(U(ORB + '#2', [105, 0], 7, '#ff90c0', { nl: 1 }), 99), vert(-66.7, s7(15), 'warn'), hori(0, s7(15), 'warn'), arr([-34, -44], [10, -44], 9, BLU), arr([80, 14], [80, -30], 9, PNK), { t: '3', xy: [-66.7, -46] }, { t: '3', xy: [92, 0] }]],
        ['[원자 파동] 0초에 멈춰 십자로 발사: 두 줄이 비우고 간 구석으로.', { s: '십자 발사', cast: '원자 파동', by: null, tint: { c: '#a0c0ff', a: 0.2 }, bm: { [ORB]: [75, -70], [ORB + '#2']: [105, -46.7] }, mv: GP([-66, 36], 12, 14) }, [vert(75, s7(15)), hori(-46.7, s7(15))]]
      ], { kp: ['멈출 자리를 미리'] }),

      C('초신성(쉐어 세 번) → 공허 선포 · 암흑 신성(탱커 셋)', 'Super Nova · Dark Nova', '초신성', '초신성 = 무작위 한 명에게 6m 쉐어 세 번 → 바로 공허 선포(전체) · 되풀이에서는 두 번째 초신성 뒤 암흑 신성(탱커 셋 6m)이 바로 이어짐 → 쉐어가 끝나면 탱커 체력부터 채움', [
        ['[초신성] D4에게 쉐어 세 번(예시): 모두 모여 끝까지 받음.', { s: '쉐어 세 번', cast: '초신성', mk: ['D4'], mkc: GRN, tint: DK, mv: RC1([0, 20], 13, 0, 'D4') }, [on('D4', s7(6), 'safe')]],
        ['[암흑 신성] 곧바로 탱커 셋에게 6m 원: 앞쪽 좌우로 벌림.', { s: '탱커 셋', cast: '암흑 신성', mk: ['T1', 'T2'], mkc: RED, mv: { T1: [-52, -36], T2: [52, -36], D1: [-22, 14], D2: [22, 14], H1: [-34, 44], H2: [34, 44], D3: [-11, 34], D4: [11, 34] } }, [['T1', 'T2'].map(r => on(r, s7(6))), ALK('C', [84, 24]), cir([84, 24], s7(6), 'bad', { nc: 1 })]]
      ], { kp: ['세 번 다 받기', '탱커부터 치유'], roles: { T1: '암흑 신성 경감', T2: '암흑 신성 경감', H1: '광역 치유', H2: '탱커 치유' } }),

      C('되풀이 = 별의 불길 → 사선검', 'Starflare · Swordscross loop', '별의 불길', '되풀이: 우주 불꽃 → 사선검 → 별의 불길(격자 둘, 신룡 때와 같음) → 사선검 → 초신성 → 암흑 신성 → 버스트부터 다시 · 이때는 판에 구멍이 없음 · 줄 자리는 예시', [
        ['[별의 불길] 첫 격자의 빈칸: 앞쪽 칸을 고르면 다음 사선검이 가까움.', { s: '첫 격자', cast: '별의 불길', tint: FLASH, mv: LS([...CE4(-50, -16.7), ...CE4(16.7, -16.7)]) }, [SFA()]],
        ['[별의 불길] 빈칸을 채움: 비스듬히 앞 칸으로.', { s: '둘째 격자', cast: '별의 불길', by: null, tint: FLASH, mv: LS([...CE4(-83.3, -50), ...CE4(-16.7, -50)]) }, [SFB()]],
        ['[왼쪽 사선검] 이름에 왼쪽이 있음: 왼쪽 앞 구석으로.', { s: '왼쪽 = 북서', cast: '왼쪽 사선검', mv: LS([[-90, -58], [-78, -58], [-66, -58], [-54, -58], [-90, -46], [-78, -46], [-66, -46], [-90, -34]]) }, [band([50, -66.7], [50, 66.7], 100), band([69, -81], [-93, 81], s7(36))]]
      ], { kp: ['격자는 비스듬히', '사선검은 앞 구석'] })
    ] };

  H.add({
    key: 'dtva3', raid: '윈더스: 세 번째 반향세계', en: ['windurst: the third walk', 'windurst', 'echoes of vanadiel 3'], names: ['윈더스: 세 번째 반향세계', '윈더스', '바나딜 3'], lv: 100,
    BC: { [SHT]: SHC, [ACR]: '#a09060', [ROV]: '#50a080', [JAG]: '#c06080', [QUT]: '#8a6a50', [ABA]: '#a07050', [LIO]: '#d0a040', [LA2]: '#c06090', [BHO]: '#9090c0', [MED]: MDC, [ALE]: ALCO, [GOR]: '#c0b070', [AER]: AEC, [ZDE]: '#c0a0d0', [PRO]: PRC, [LNK]: '#c080e0', [MEM]: '#6080e0', [WAN]: '#80a080', [WEE]: '#a080c0', [THI]: '#70a0c0', [SHN]: SNC, [KING]: KGC, [ORB]: '#80c0ff', [ALN.B]: ALC.B, [ALN.C]: ALC.C, [ALT.B]: ALC.B, [ALT.C]: ALC.C },
    ov: { title: '한눈에 보는 윈더스: 세 번째 반향세계', one: '악마 샨토토 · 부활한 알렉산더 · 프로마시아를 지나 신룡과 공허의 왕을 쓰러뜨리는 24인 연합 레이드. 줄과 구슬이 가는 길을 끝까지 읽는 싸움',
      lines: ['**샨토토** = 솟은 돌의 틈 · 이어진 마법진 차례', '**알렉산더** = 도는 부채꼴 뒤 · 보조 기관 넷', '**프로마시아** = 구슬이 멈출 웅덩이 · 고리 색', '**신룡 · 공허의 왕** = 두 층 · 머리 위 그림 · 앞 구석'],
      wipe: '보조 기관 넷이나 기억의 그릇 셋을 제때 못 부숨',
      text: '보스 넷과 길목 싸움 둘. 악마 샨토토(탱커 셋 쉐어 · 솟은 돌 · 이동 마법진 · 메테오) → 알자비 네 물결과 메두사 군단가수 → 부활한 알렉산더(성스러운 화살 · 판결의 빛 · 원형 성례 · 신성한 불꽃 · 보조 기관) → 루메트 정원의 오아언 → 프로마시아(덧없는 순간 · 고리 둘 · 허무한 세계 · 하늘물방울 · 초청) → 신룡(두 층 · 황혼 망토 · 파멸의 소용돌이) → 공허의 왕(천계의 궤적 · 사선검 · 이중 화염 · 버스트 · 우주 불꽃 · 원자 파동).',
      flow: [['샨토토', '돌의 틈', '마법진 차례', SHC], ['알렉산더', '부채꼴 뒤', '기관 넷', ALCO], ['프로마시아', '구슬의 끝', '고리 색', PRC], ['신룡 → 왕', '두 층', '앞 구석', SNC]] },
    PH: CUT(WALK(chain([A1, A2, A3, A4, A5, A6, A7]))),
    GL: [
      ['뭉개버려 퀘이크', '어느 줄?', '위아래 돌 사이가 가장 넓은 줄의 가운데.'],
      ['멀어지면 파이어', '어디에 서?', '샨토토 곁. 줄이 이어진 차례대로 따라감.'],
      ['성스러운 화살', '어디로 돌아?', '표적이 돌던 방향으로 부채꼴도 돎. 지나간 뒤쪽에 섬.'],
      ['반사 방벽', '때려도 돼?', '안 됨. 방벽 없는 기관부터.'],
      ['덧없는 순간', '어느 웅덩이?', '구슬이 멈춘 웅덩이가 16m로 터짐.'],
      ['환상의 고리 · 황혼의 낙원', '안이야 밖이야?', '붉은 고리 = 밖 · 초록 고리 = 안.'],
      ['황혼 성운', '몇 층?', '빛 = 위층 · 어둠 = 아래층.'],
      ['왼쪽 / 오른쪽 사선검', '어느 구석?', '이름 쪽 앞 구석(왼쪽 = 북서 · 오른쪽 = 북동).']
    ],
    EV: [
      ['va3a', 13, '열 받아서 플레어', 'aoe', null, 1, 0], ['va3a', 23, '비도프니르', 'tb', 'T1', 1, 1], ['va3a', 40, '높이 올라 스톤라', 'aoe', null, 2, 0], ['va3a', 159, '충격파', 'big', null, 5, 0], ['va3a', 183, '높이 올라 스톤라', 'aoe', null, 6, 0], ['va3a', 277, '열 받아서 플레어', 'aoe', null, 1, 0], ['va3a', 287, '최종 심사', 'big', null, 8, 0], ['va3a', 308, '비도프니르', 'tb', 'T1', 1, 1],
      ['va3c', 13, '배니시가 IV', 'aoe', null, 0, 0], ['va3c', 125, '메가 홀리', 'big', null, 3, 2], ['va3c', 200, '신성한 심판', 'big', null, 4, 3], ['va3c', 282, '성스러운 빛의 창', 'tb', 'T1', 7, 0], ['va3c', 362, '배니시가 IV', 'aoe', null, 0, 0], ['va3c', 386, '메가 홀리', 'big', null, 3, 2],
      ['va3d', 14, '신의 노랫소리', 'aoe', null, 1, 0], ['va3d', 85, '신의 노랫소리', 'aoe', null, 1, 0], ['va3d', 107, '혜성', 'tb', 'T1', 3, 3], ['va3d', 124, '허무한 세계', 'aoe', null, 4, 0],
      ['va3f', 137, '암흑 신성', 'tb', 'T1', 4, 0], ['va3f', 156, '회전 돌진', 'big', null, 4, 2],
      ['va3g', 241, '천계의 궤적', 'big', null, 0, 1], ['va3g', 260, '천계의 궤적', 'big', null, 0, 2], ['va3g', 294, '공허 선포', 'aoe', null, 1, 0], ['va3g', 405, '초신성', 'big', null, 7, 0], ['va3g', 412, '공허 선포', 'aoe', null, 1, 0], ['va3g', 475, '초신성', 'big', null, 7, 0], ['va3g', 486, '암흑 신성', 'tb', 'T1', 7, 1]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '콘텐츠 · 몹 · 기술 이름(번호로 맞춤) · 범위'],
      ['영문 위키(consolegameswiki) · Windurst: The Third Walk', 'https://ffxiv.consolegameswiki.com/wiki/Windurst:_The_Third_Walk', '기술 설명 · 대처'],
      ['공개 타임라인(cactbot) · windurst-third-walk', 'https://github.com/OverlayPlugin/cactbot', '시간 · 돌 모양 · 웅덩이 자리 · 폭발 차례'],
      ['공개 장판 자료(BossMod)', 'https://github.com/awgil/ffxiv_bossmod', '장판 크기 · 경기장 모양 · 도는 각도'],
      ['공개 장판 자료(BossMod Reborn)', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '발판 자리 · 두 층 높이'],
      ['일본어 글 공략(Game8) · ウィンダス', 'https://game8.jp/ff14', '대기 자리 · 피하는 순서']
    ],
    VID: [],
    audit: '이름은 모두 한섭 게임 데이터의 번호로 맞춤(콘텐츠 1117). 시간은 공개 타임라인(cactbot), 장판 크기와 각도는 게임 데이터의 범위 값과 공개 모듈(BossMod · BossMod Reborn)을 서로 맞춰 봄. 대처는 영문 위키와 일본어 글 공략(Game8)으로 확인함. 예시로 그린 것: 솟은 돌 모양(넷 가운데 둘) · 마법진이 이어진 길 · 파편과 메테오 자리 · 알자비 쫄 자리와 묵살 줄 자리 · 성스러운 화살이 시작하는 쪽과 도는 방향, 안/밖 차례 · 판결의 빛 쪽 · 신성한 불꽃 모양 · 반사 방벽과 지원 명령의 짝 · 웅덩이 폭발 차례 · 고리 색 · 빛나는 손 · 발판 쫄 방향 · 초청 탑 짝 · 황혼 망토 색 · 머리 위 그림 배정 · 별의 불길 줄 자리 · 이중 화염 머리. 신룡의 두 층은 실제로 위아래로 겹쳐 있으나 함께 보이도록 앞뒤로 나눠 그림. 발판 쫄 카드는 발판 하나를 크게 그림. 쉐어 원과 탑 원은 여러 명이 보이게 실제보다 조금 넓게 그린 곳이 있음. 자료끼리 다른 것: 황혼의 낙원 안쪽 안전 반지름은 공개 모듈의 주석에 13m, 그림에 8m → 좁은 8m로 그림. 확인 못 함: 퀘이크 뒤 틈의 정확한 길이(돌 모양에서 계산) · 마법진 간격 · 고르디우스 시스템이 서는 자리 · 황혼의 낙원 때 프로마시아가 옮기는 자리 · 사선검 비스듬한 줄의 정확한 기울기 · 버스트 두 중심 자리 · 우주 불꽃 줄 자리 · 원자 파동 구체가 멈추는 자리 · 연합마다 맡는 자리의 한섭 관행. 한섭 글 공략은 찾지 못함. 신성한 불꽃의 직각 세모는 다시보기가 그릴 수 없는 모양이라 다시보기에서는 비워 둠. 전투 기록이 아직 없어 다시보기 채점(일치율)은 첫 기록이 들어온 뒤에 함.'
  });
})();

