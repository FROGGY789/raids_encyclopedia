/* notes-dt-cod.js — 멸 어둠의 구름 격투전 (24인 고난도) 공략 자료
 * 열쇠 dtcod · 페이즈 cod0~cod6 · lv 100. notes-hw.js 의 JamHW 틀로 등록.
 * 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1010 · BNpcName 13624 어둠의 구름 · 13625 어둠에서 나타난 자 · 13626 아토모스 · 13627 영혼 손아귀 · 13628 어둠의 가시덤불 · 13629 어둠의 조각구름 · 13630 어둠 구체 · 13631 바람 구체 · 13632 마안
 *       · 기술 9DFB~9E59 · A12D · A12E · A182 · A183 · A2C9~A2CB · 디버프 2387 파동의 저주 · 4177 / 4178 어둠의 결계 · 4181 어둠의 포옹 · 4386 번개속성 저항 감소
 * 좌표(1m 크기가 판마다 다름): 시작 판 F = 가운데 (100,100) · 1m = 2.5 / 1 · 3페이즈 마름모 판 M = 가운데 (100,84) · 1m = 3.3 / 2페이즈 전체 F · 서쪽 섬 W = 가운데 (80,100) · 1m = 4.5 / 안쪽 I = 가운데 (100,100) · 1m = 3.1 / 동쪽 섬 E = 가운데 (120,100) · 1m = 4.5
 * 사람: 1 · 3페이즈와 안쪽은 B파티 여덟 명, 바깥은 A파티 여덟 명을 그림. 다른 파티는 이름표가 붙은 말(「A파티 T2」 등)로 그림.
 * 규칙: 줄마다 3D 한 장면(C 도우미가 글 · 장면 · 장판을 한 줄로 묶음) · gq = 마지막으로 보이는 장면 · 줄 맨 앞 [키워드] · 「머리: 설명」 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], C0 = [0, 0];
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const map = (cx, cz, s) => (x, z) => [r1((x - cx) * s), r1((z - cz) * s)];
  const F = map(100, 100, 2.5), M = map(100, 84, 3.3), W = map(80, 100, 4.5), E = map(120, 100, 4.5), I = map(100, 100, 3.1);
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const TGT = b => Object.fromEntries(R8.map(x => [x, b]));
  const S = (...o) => Object.assign({}, ...o);
  /* ---- 장판 · 줄 · 유닛 (sq/gq 는 C 가 붙임) ---- */
  const cir = (xy, r, k = 'bad', o = {}) => S({ z: 'c', xy, r, k }, o);
  const band = (a, b, w, k = 'bad', o = {}) => S({ z: 'band', a, b, w, k, clip: 1 }, o);
  const ray = (from, dir, len, w, k = 'bad', o = {}) => band(from, P(dir, len, from), w, k, o);
  const cone = (xy, dir, w, len, k = 'bad', o = {}) => S({ z: 'cone', xy, dir: ((dir % 360) + 360) % 360, w, len, k, clip: 1 }, o);
  const don = (xy, r1, r2, k = 'bad', o = {}) => S({ z: 'donut', xy, r1, r2, k, clip: 1 }, o);
  const on = (r, rr, k = 'bad', o = {}) => S({ z: 'c', on: r, r: rr, k, fall: 0 }, o);
  const te = (a, b, pa, pb, c = '#f0e070', o = {}) => S({ te: [pa || C0, pb || C0], teP: [a, b], c }, o);
  const AW = (a, b, c = '#ffa030') => ({ z: 'arrow', a, b, w: 8, k: 'buf', c });
  const U = (n, xy, r, c, o = {}) => S({ b: n, xy, r, c }, o);
  const hold = (v, n) => Array.isArray(v) ? v.map(w => hold(w, n)) : S(v, { _h: n }); // n 장면 더 남김 (99 = 끝까지)
  const pt = v => !v || v === 'home' ? null : Array.isArray(v) ? (v.length && Array.isArray(v[0]) ? pt(v[v.length - 1]) : v) : v.to !== undefined ? pt(v.to) : v.xy || null;
  // 마무리 ①: 2페이즈에서 허공(타일 · 섬 · 고리 밖)을 가로지르는 걸음은 타일을 따라 돌아가는 길로 바꿈(f = 그 카드의 축척). 자리 바뀜처럼 이어진 바닥이 없으면 그대로
  const FLOOR = (() => { const T = [...new Set([79, 85, 91, 97, 103, 109, 115, 121].flatMap(v => [v + ',85', v + ',115', '85,' + v, '115,' + v]))].map(t => t.split(',').map(Number));
    const on = ([x, z]) => { const d = Math.hypot(x - 100, z - 100); return (d >= 33.8 && d <= 40.2) || T.some(t => Math.abs(x - t[0]) <= 3.1 && Math.abs(z - t[1]) <= 3.1) || (Math.abs(z - 100) <= 7.6 && Math.abs(Math.abs(x - 100) - 26.5) <= 7.6); };
    const clear = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.1) return true; const nx = -dz / L * 0.5, nz = dx / L * 0.5; for (let t = 0; t <= L; t += 0.35) { const x = a[0] + dx * t / L, z = a[1] + dz * t / L; if (!on([x, z])) return false; if (t > 0.9 && t < L - 0.9 && !(on([x + nx, z + nz]) && on([x - nx, z - nz]))) return false; } return true; };
    const N = [...T, [68, 95], [68, 105], [79, 95], [79, 105], [132, 95], [132, 105], [121, 95], [121, 105]]; for (let a = 0; a < 360; a += 8) [36, 38].forEach(r => N.push([100 + Math.sin(a * Math.PI / 180) * r, 100 - Math.cos(a * Math.PI / 180) * r]));
    const E = N.map((p, i) => N.map((q, j) => [j, Math.hypot(p[0] - q[0], p[1] - q[1])]).filter(([j, d]) => j !== i && d < 13 && clear(p, N[j])));
    const route = (a, b) => { if (!on(a) || !on(b) || clear(a, b)) return null; const D = N.map(p => Math.hypot(p[0] - a[0], p[1] - a[1]) < 13 && clear(a, p) ? Math.hypot(p[0] - a[0], p[1] - a[1]) : 1e9), from = N.map(() => -1), done = N.map(() => 0);
      for (;;) { let u = -1; D.forEach((d, i) => { if (!done[i] && d < 1e8 && (u < 0 || d < D[u])) u = i; }); if (u < 0) break; done[u] = 1; E[u].forEach(([j, d]) => { if (D[u] + d < D[j]) { D[j] = D[u] + d; from[j] = u; } }); }
      let e = -1, best = 1e8; N.forEach((p, i) => { const d = Math.hypot(p[0] - b[0], p[1] - b[1]); if (D[i] < 1e8 && d < 13 && D[i] + d < best && clear(p, b)) { best = D[i] + d; e = i; } }); if (e < 0) return null;
      const w = []; for (; e >= 0; e = from[e]) w.unshift(N[e]); return [...w, b]; };
    return { on, route }; })();
  const pts0 = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) ? v : [v]) : v.to !== undefined ? pts0(v.to) : v.xy ? [v.xy] : [], end0 = v => { const q = pts0(v); return q[q.length - 1] || null; };
  const TILEWALK = (c, f) => { const o = f(100, 100), k = f(101, 100)[0] - o[0], inv = p => [100 + (p[0] - o[0]) / k, 100 + (p[1] - o[1]) / k], cur = {}, cu = {};
    Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = end0(v); }); c.d.forEach(u => { if (u && u.b && u.xy && /파티 [THD]|나타난 자/.test(u.b)) cu[u.b] = u.xy; });
    const fix = (src, at) => { const out = {}; Object.entries(src || {}).forEach(([r, v]) => { out[r] = v; const q = pts0(v); if (!q.length || (v && (v.leap || v.tp))) { if (q.length) at[r] = q[q.length - 1]; return; } let a = at[r], way = [], ch = 0; if (!a) return;
      q.forEach(b => { const w = FLOOR.route(inv(a), inv(b)); if (w) { ch = 1; way.push(...w.slice(0, -1).map(p => f(p[0], p[1]))); } way.push(b); a = b; }); at[r] = a; if (ch) out[r] = v.to !== undefined ? S(v, { to: way }) : way; }); return out; };
    c.seq.forEach(q => { if (q.nr) return Object.assign(cur, Object.fromEntries(Object.entries(q.mv || {}).map(([r, v]) => [r, end0(v)]))), Object.keys(q.bm || {}).forEach(r => { if (cu[r]) cu[r] = end0(q.bm[r]) || cu[r]; }); if (q.mv) q.mv = fix(q.mv, cur); if (q.bm) q.bm = fix(q.bm, cu); }); };
  // 마무리 ②: 걷는 길이 보스 · 쫄 몸(r 5 넘음)을 뚫으면 둘레를 도는 경로점을 넣음(장면에 nr:1 이면 그대로)
  const WALK = PH => { const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const cur = {}, Un = c.d.filter(o => o && o.b && o.xy && (o.r || 11) > 5 && !/파티|덤불|손아귀|조각구름/.test(o.b)).map(o => ({ n: o.b, p: o.xy, r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
      const go = (a, b, obs, dep) => { if (dep > 4) return [b]; let hit = null; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 16) return [b];
        obs.forEach(O => { const R = Math.min(O.r + 5, dist(a, O.c) - 0.5, dist(b, O.c) - 0.5); if (R < O.r * 0.75) return;
          const t = Math.max(0, Math.min(1, ((O.c[0] - a[0]) * dx + (O.c[1] - a[1]) * dy) / L2)), q = [a[0] + dx * t, a[1] + dy * t], D = dist(q, O.c); if (t > 0.01 && t < 0.99 && D < R - 0.6 && (!hit || t < hit.t)) hit = { O, R, t, q, D }; });
        if (!hit) return [b];
        const L = Math.sqrt(L2), n = hit.D < 0.5 ? [-dy / L, dx / L] : [(hit.q[0] - hit.O.c[0]) / hit.D, (hit.q[1] - hit.O.c[1]) / hit.D], at = k => [r1(hit.O.c[0] + n[0] * k), r1(hit.O.c[1] + n[1] * k)];
        const w = [1.14, -1.14, 1.7, -1.7].map(k => at(hit.R * k)).find(w => !obs.some(O => O !== hit.O && dist(w, O.c) < O.r)) || at(hit.R * 1.14); return [...go(a, w, obs, dep + 1), ...go(w, b, obs, dep + 1)]; };
      Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = end0(v); });
      c.seq.forEach((f, j0) => { const j = j0 + 1, live = Un.filter(u => u.sq <= j && u.gq >= j), obs = live.map(u => ({ c: u.p, r: u.r }));
        Object.entries(f.bm || {}).forEach(([k, v]) => { const u = live.find(x => x.n === k), q = u && end0(v); if (q) { u.p = q; obs.push({ c: q, r: u.r }); } });
        const mv = {}; let ch = 0;
        Object.entries(f.mv || {}).forEach(([r, v]) => { mv[r] = v; const q = pts0(v); if (!q.length) return; const a = cur[r]; cur[r] = q[q.length - 1]; if (!a || f.nr) return;
          const way = []; let s = a; q.forEach(b => { way.push(...go(s, b, obs, 0)); s = b; }); if (way.length === q.length) return; ch = 1; mv[r] = v.to !== undefined ? S(v, { to: way }) : way; });
        if (ch) f.mv = mv; delete f.nr;
        [].concat(f.kb || []).forEach(K => (K.who || R8).forEach(r => { const q = cur[r], g = K.from || C0, L = dist(q, g) || 1; cur[r] = [r1(q[0] + (q[0] - g[0]) / L * K.d), r1(q[1] + (q[1] - g[1]) / L * K.d)]; })); }); }));
    return PH; };
  let LAST = null, BY = null, FACE = null, BASED = () => [];
  // 카드: S = [[글, 장면, [장판 · 줄 · 유닛], 왜?], …] → 글 한 줄 = 장면 하나
  const C = (h, en, cast, cap, L, o = {}) => {
    const start = o.start || LAST, d = [...BASED(), ...(o.D || [])], steps = [], seq = [], sw = {}, cur = S(start);
    L.forEach(([t, q0, z, why], i) => { const q = S({ mk: [] }, q0), n = i + 1; steps.push(t); if (why) sw[i] = why;
      if (q.cast && q.by === undefined && BY) q.by = BY; if (q.by === null) delete q.by; if (q.face === undefined && FACE != null) q.face = FACE; if (q.face === null) delete q.face;
      Object.entries(q.mv || {}).forEach(([r, v]) => { const p = pt(v); if (p) cur[r] = p; });
      (z || []).flat(3).forEach(v => { const e = S(v), hh = e._h || 0; delete e._h; e.sq = n; if (hh !== 99 && n + hh < L.length) e.gq = n + hh; if (e.on && !e.xy) e.xy = cur[e.on]; d.push(e); });
      [].concat(q.kb || []).forEach(K => (K.who || R8).forEach(r => { const f = K.from || C0, dx = cur[r][0] - f[0], dy = cur[r][1] - f[1], l = Math.hypot(dx, dy) || 1; cur[r] = [r1(cur[r][0] + dx / l * K.d), r1(cur[r][1] + dy / l * K.d)]; }));
      seq.push(q); });
    LAST = cur; Object.entries(o.gone || {}).forEach(([b, n]) => d.forEach(u => { if (u && u.b === b) { u.gq = n; u.out = 'fade'; } })); // 그 장면 뒤로 사라지는 기본 물체
    return S({ h, en, cast, d, cap, start, steps, seq, seqMap: L.map((_, i) => i + 1), roles: R8.map(r => [(o.roles && o.roles[r]) || '', '']), kp: o.kp || [] }, o.fresh ? { _new: 1 } : {}, o.walkIn !== undefined ? { walkIn: o.walkIn } : {}, Object.keys(sw).length ? { sw } : {}, o.fx ? { fx: o.fx } : {});
  };

  const CD = '어둠의 구름', CDC = '#5a8a68', ST = '어둠에서 나타난 자', STC = '#8a6ad0', AT = '아토모스', ATC = '#6a5a8a', HD = '영혼 손아귀', HDC = '#7a4ac0', TH = '어둠의 가시덤불', THC = '#a040c8', CL = '어둠의 조각구름', CLC = '#8a7ad8', DO = '어둠 구체', DOC = '#5a3a9a', WO = '바람 구체', WOC = '#4ac890', EY = '마안', EYC = '#d8485a';
  const AT2 = 'A파티 T2', AH1 = 'A파티 H1', CT2 = 'C파티 T2', CH1 = 'C파티 H1', BD1 = 'B파티 D1', PA = 'A파티', PB = 'B파티', PC = 'C파티';
  const RED = '#e8485a', ORA = '#ffa030', GRN = '#4ac070', SKY = '#4aa8f0', PUR = '#b060e8', YEL = '#f0c840', TBC = '#3a80e8', HBC = '#3aa860', DBC = '#e05a50';
  const DK = { c: '#7050a0', a: 0.18 }, DKX = { c: '#4a2080', a: 0.32 };

  /* ---- 판 ---- */
  const VOID = '#17121f';
  // 마름모(1 · 3페이즈): 네모 갑판에서 바깥 세모를 어둡게 덮음
  const EDG = (p, q, w = 90) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = uy, ny = -ux; return band([r1(p[0] - ux * 60 + nx * w / 2), r1(p[1] - uy * 60 + ny * w / 2)], [r1(q[0] + ux * 60 + nx * w / 2), r1(q[1] + uy * 60 + ny * w / 2)], w, 'shade', { c: VOID, env: 1 }); };
  const mW = M(71.72, 76.28), mE = M(128.28, 76.28), mS = M(100, 104.57), mNW = M(85, 63), mNE = M(115, 63);
  const DIA = () => [{ arena: 'rect', w: 93.4, h: 69, rail: false }, EDG(mW, mNW), EDG(mNE, mE), EDG(mE, mS), EDG(mS, mW)];
  const BLOCK = (f, dirs, w) => { const o = f(100, 100), s = f(101, 100)[0] - o[0]; return dirs.map(d => cone(o, d, w, 40 * s, 'shade', { r1: 34 * s, c: '#8a1a4a' })); }; // 막힌 바깥 고리
  // 井자 타일(6m) + 섬 둘 + 바깥 고리
  const TILES = [...new Set([79, 85, 91, 97, 103, 109, 115, 121].flatMap(v => [v + ',85', v + ',115', '85,' + v, '115,' + v]))].map(t => t.split(',').map(Number));
  // LOW = 어둠(빈 곳) 띠 [시작, 끝] · UP = 안 보이는 발판: 장판이 타일 위(높이 0.6)에 그려지게 함(sq 가 숫자가 아니면 끝까지 안 보임). 어둠 띠의 가운데 줄만 비워 어둠은 바닥에 남음
  const GRID = (f, s, o = {}) => { const LOW = o.low || [[-100, -44], [-44, 100]], cut = [-101, ...LOW.map(([a, b]) => (a + b) / 2), 101];
    const out = [{ arena: 'rect', w: 100, h: 100, rail: false }, ...LOW.map(([a, b]) => band([-100, (a + b) / 2], [100, (a + b) / 2], b - a, 'shade', { c: VOID, env: 1 })), ...cut.slice(1).map((v, i) => ({ plat: 'box', xy: [0, (cut[i] + v) / 2], w: 240, d: v - cut[i] - 1.2, h: 0.6, sq: 'x' }))], box = (x, z, w, d) => { const p = f(x, z); out.push({ plat: 'box', xy: p, w: w * s, d: d * s, h: 0.6 }); };
    TILES.filter(([x, z]) => { const p = f(x, z); return Math.abs(p[0]) <= 100 && Math.abs(p[1]) <= 100; }).forEach(([x, z]) => box(x, z, 5.7, 5.7));
    (o.isl || [73.5, 126.5]).forEach(x => box(x, 100, 15, 15));
    (o.ring || []).forEach(([a, b]) => { for (let q = a; q < b; q += 9) { const u = P(q - 0.6, 37), v = P(q + 9.6, 37); out.push({ plat: 'path', from: f(100 + u[0], 100 + u[1]), to: f(100 + v[0], 100 + v[1]), w: 6 * s, h: 0.6 }); } });
    return out; };
  // 둥근 판에서 마름모 밖(떨어질 바닥): 변마다 띠 + 꼭짓점마다 부채꼴 → 서로 안 겹침
  const EDGF = (() => { const V5 = [[71.72, 76.28], [85, 63], [115, 63], [128.28, 76.28], [100, 104.57]].map(q => F(...q)), out = [], w = 200;
    V5.forEach((p, i) => { const q = V5[(i + 1) % 5], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = dy / l * w / 2, ny = -dx / l * w / 2; out.push(band([r1(p[0] + nx), r1(p[1] + ny)], [r1(q[0] + nx), r1(q[1] + ny)], w, 'shade', { c: VOID })); });
    [[270, 90], [337.5, 45], [22.5, 45], [90, 90], [180, 90]].forEach(([d, a], i) => out.push(cone(V5[i], d, a, 200, 'shade', { c: VOID }))); return out; })();
  const MK2 = f => [['1', 73.3, 92.2], ['A', 73.3, 107.7], ['2', 86.3, 95.5], ['B', 86.3, 104.3], ['3', 113.7, 95.5], ['C', 113.7, 104.3], ['4', 126.7, 92.2], ['D', 126.7, 107.7]].map(([m, x, z]) => ({ m, xy: f(x, z) })).filter(o => Math.abs(o.xy[0]) <= 100);

  /* =========================== 0. 준비 · 시작 (둥근 판 반지름 40m) =========================== */
  BASED = () => [{ arena: 'circle', rail: true }, U(CD, F(100, 60), 20, CDC, { md: '거신' }), ...MK2(F), ...(LAST ? [U(PA, F(80, 92), 9, RED), U(PC, F(120, 92), 9, SKY)] : [])]; BY = CD; FACE = 180;
  const H0 = { T1: [-9, -44], T2: [9, -44], D1: [-22, -34], D2: [22, -34], H1: [-14, -12], H2: [14, -12], D3: [-5, -2], D4: [5, -2] };
  const P0 = { id: 'cod0', name: '준비 · 시작', color: '#6a5a90',
    wake: '세 파티(A · B · C) 24명이 함께 하는 고난도. 역할이 파티마다 다르니 내가 어느 파티의 몇 번인지부터 확인.',
    cards: [
      C('준비 · 추천 징 · 파티 나누기', 'Waymarks · Alliances', '', '징 여덟 개는 모두 2페이즈 씨앗탄 자리 · 1 · 3페이즈에는 징이 판 밖에 있음 · 그림의 여덟 명 = B파티, 붉은 무리 = A파티, 푸른 무리 = C파티', [
        ['[추천 징] 서쪽 섬 1 · A, 서쪽 통로 2 · B, 동쪽 통로 3 · C, 동쪽 섬 4 · D: 숫자가 북쪽, 글자가 남쪽.', { s: '징 확인', mv: { T1: [-12, 20], T2: [12, 20], H1: [-28, 34], H2: [28, 34], D1: [-14, 38], D2: [14, 38], D3: [-6, 52], D4: [6, 52] } }],
        ['[파티 나누기] A파티는 서쪽(왼쪽) · B파티는 가운데 · C파티는 동쪽(오른쪽): 모든 기믹이 이 순서.', { s: '파티 자리', mv: H0 }, [hold([U(PA, F(80, 92), 9, RED), U(PC, F(120, 92), 9, SKY)], 99)]],
        ['[2페이즈 담당] A · C파티 여섯 명씩은 바깥 섬, 나머지 열두 명은 안쪽 타일: 바깥은 T1 · H2 · D1~D4.', { s: '담당 확인', mk: R8, mkc: ORA, bm: { [PA]: F(73.5, 100), [PC]: F(126.5, 100) } }, null, '바깥은 작은 보스를 따로 잡고, 안쪽은 본체를 잡음. 서로 상대편 보스는 때릴 수 없음.']
      ], { start: { T1: [-12, 50], T2: [12, 50], H1: [-28, 60], H2: [28, 60], D1: [-14, 66], D2: [14, 66], D3: [-6, 78], D4: [6, 78] }, kp: ['A 왼쪽 · B 가운데 · C 오른쪽', '바깥 = A · C의 T1 H2 D1~D4'], roles: { T1: '본체 1~3어글은 각 파티 T1이 나눔', T2: '4~5스택에 교대' } }),

      C('어둠의 칼날 = 바닥에 댄 손 옆 / 양손은 멀리', 'Blade of Darkness', '어둠의 칼날', '세 가지: 왼손 · 오른손을 바닥에 대면 그 손을 중심으로 12m 안만 안전 · 양손을 들면 보스 앞 30m 반원이라 멀리 · 시작하고 0:14 · 0:26 두 번 · 나오는 모양은 매번 다름(그림은 예시)', [
        ['[어둠의 칼날 전조] 어느 손이 바닥에 닿았는지 봄: 그림은 화면 왼쪽(서쪽) 손.', { s: '손 확인', cast: '어둠의 칼날', form: { [CD]: '거신서' }, mv: { T1: [-42, -75], T2: [-33, -73], D1: [-45, -85], D2: [-31, -83], H1: [-50, -66], H2: [-33, -63.5], D3: [-42, -65], D4: [-24, -69] }, bm: { [PA]: [-59, -77], [PC]: [-14, -77] } }, [don(F(85, 63), 30, 170, 'warn')]],
        ['[어둠의 칼날] 바닥에 댄 손 12m 안만 안전: 손 바로 앞에 모두 모임.', { s: '손 옆', cast: '어둠의 칼날', form: { [CD]: '거신서' } }, [don(F(85, 63), 30, 170)]],
        ['[어둠의 칼날 전조] 두 손을 다 들면 양손 공격: 남쪽 끝으로 멀리 달림.', { s: '멀리', cast: '어둠의 칼날', form: { [CD]: '거신양' }, mv: { T1: [-16, 28], T2: [16, 28], D1: [-32, 34], D2: [32, 34], H1: [-24, 54], H2: [24, 54], D3: [-8, 46], D4: [8, 46] }, bm: { [PA]: [-62, 30], [PC]: [62, 30] } }, [cone(F(100, 63), 180, 180, 75, 'warn')]],
        ['[어둠의 칼날] 보스 앞 30m 반원이 터짐: 끝난 뒤 다시 보스 앞으로.', { s: '반원', cast: '어둠의 칼날', form: { [CD]: '거신양' } }, [cone(F(100, 63), 180, 180, 75)]]
      ], { kp: ['바닥 손 = 그 손 옆', '양손 = 30m 밖'], roles: { T1: '보스 앞에서 어그로', T2: '교대 준비' } }),

      C('어둠의 대범람 = 전체 피해 뒤 판이 바뀜', 'Deluge of Darkness', '어둠의 대범람', '전체 피해 + 출혈 · 끝나면 둥근 판이 마름모 판으로 바뀜 · 1~3어글 셋이 평타를 맞으니 각 파티 T1이 한 자리씩 · 0:39', [
        ['[어둠의 대범람] 전체 피해와 출혈: 경감과 보호막을 겹치고 보스 앞에 모임.', { s: '전체 피해', cast: '어둠의 대범람', form: { [CD]: '거신' }, tint: DK, mv: H0, bm: { [PA]: [-42, -58], [PC]: [42, -58] } }],
        ['[판 바뀜] 바닥이 마름모만 남음: 북쪽 보스 앞에 있으면 떨어지지 않음.', { s: '마름모', by: null }, [{ te: [F(71.72, 76.28), F(100, 104.57)], c: PUR }, { te: [F(100, 104.57), F(128.28, 76.28)], c: PUR }, { te: [F(71.72, 76.28), F(85, 63)], c: PUR }, { te: [F(128.28, 76.28), F(115, 63)], c: PUR }, EDGF]]
      ], { kp: ['경감 겹치기', '보스 앞에서 맞기'], roles: { T1: '파티 경감', T2: '파티 경감', H1: '광역 치유', H2: '보호막', D1: '경감', D3: '경감' }, fx: [['d', '출혈', '어둠의 대범람', '', '지속 피해']] })
    ] };

  /* =========================== 1 · 3페이즈 공용 (마름모) =========================== */
  const BS1 = M(100, 57), CC = M(100, 76.28), HL = M(85, 63), HR = M(115, 63);
  const DBASE = () => [...DIA(), U(CD, BS1, 20, CDC, { md: '거신' })];
  const H1P = { T1: [-9, -44], T2: [9, -44], D1: [-24, -36], D2: [24, -36], H1: [-15, -14], H2: [15, -14], D3: [-6, -4], D4: [6, -4] };
  // 직선은 45m 이지만 마름모 판 위는 40m 라 판 끝까지만 그림
  // 칸(8m): i = 오른쪽 아래 변에서 센 줄 · j = 왼쪽 아래 변에서 센 줄
  const V = Math.SQRT1_2, S0 = [100, 104.57], CELL = (i, j) => M(S0[0] + V * (8 * i + 4) - V * (8 * j + 4), S0[1] - V * (8 * i + 4) - V * (8 * j + 4));
  const LSE = (i, k = 'bad', o) => { const a = [S0[0] + V * (8 * i + 4), S0[1] - V * (8 * i + 4)]; return band(M(...a), M(a[0] - V * 40, a[1] - V * 40), 26.4, k, o); };
  const LSW = (j, k = 'bad', o) => { const a = [S0[0] - V * (8 * j + 4), S0[1] - V * (8 * j + 4)]; return band(M(...a), M(a[0] + V * 40, a[1] - V * 40), 26.4, k, o); };
  const BUN = c => Object.fromEntries([['T1', 0, -13], ['T2', -7, -6], ['D1', 7, -6], ['D2', 0, 1], ['H1', -13, 1], ['H2', 13, 1], ['D3', -7, 8], ['D4', 7, 8]].map(([r, x, y]) => [r, [r1(c[0] + x), r1(c[1] + y)]]));
  const CLU = [M(118.6, 97), M(81.4, 97)];
  const VOLLEY = (cast) => { const both = U(CL, CLU[0], 9, CLC), b2 = U(NM(CL, 1), CLU[1], 9, CLC); return [
    ['[일제 사격식 파동포 전조] 뒤쪽(남쪽) 바깥에 조각구름 둘: 구름이 빛나는 순서를 봄. 그림은 동쪽 먼저.', { s: '구름 순서', cast: '일제 사격식 파동포', by: CL, mv: BUN(CELL(2, 1)) }, [hold([both, b2], 2), [3, 4].map(i => LSE(i, 'warn'))], '먼저 터질 두 번이 겹치는 칸 바로 옆에서 기다리면 한 칸만 옮기고 끝남.'],
    ['[일제 사격식 파동포] 첫째 · 둘째 직선: 셋째 · 넷째가 지날 칸에서 기다림.', { s: '첫째 · 둘째', cast: '일제 사격식 파동포', by: CL }, [[3, 4].map(i => LSE(i)), [2, 3, 4].map(j => LSW(j, 'bad', { dl: 0.6 }))]],
    ['[일제 사격식 파동포] 방금 터진 칸으로 한 칸 이동: 셋째 · 넷째 직선을 피함.' + (cast || ''), { s: '터진 칸으로', cast: '일제 사격식 파동포', by: CL, mv: BUN(CELL(3, 2)) }, [[0, 1, 2].map(i => LSE(i, 'bad', { dl: 0.7 })), [0, 1].map(j => LSW(j, 'bad', { dl: 0.95 }))]]
  ]; };
  const AEROMV = { D1: [-39, -25], T1: [-29.8, -29], H1: [-30, -20.5], D2: [39, -25], T2: [29.8, -29], H2: [30, -20.5], D3: [-2, 11], D4: [4.4, 5] };
  const DEATHMV = { D1: [-83, -25.5], T1: [-70, -42], H1: [-70, -9], D2: [83, -25.5], T2: [70, -42], H2: [70, -9], D3: [-13, 46], D4: [13, 46] };
  const DEATHIN = { D1: [-11, -30], T1: [-7, -39], H1: [-11, -20], D2: [11, -30], T2: [7, -39], H2: [11, -20], D3: [-5, -12], D4: [5, -12] };
  const HAND = (r, p, d) => { const q = [p[0], r1(p[1] + d * 26.4)]; return band(p, q, 26.4); };
  const HPOS = { D1: [-69, -34], D3: [-40, 2], D4: [40, 2], D2: [69, -34] };

  BASED = DBASE; BY = CD; FACE = 180;
  const PH1 = { id: 'cod1', name: '1페이즈', color: CDC,
    wake: '마름모 판. 전개는 두 갈래(연사식 파동포 갈래 · 다크 홀리 갈래) 가운데 하나, 나머지 하나는 3페이즈에 나옴. 여기는 연사식 갈래를 그림.',
    cards: [
      C('음산한 포옹 = 손 모양과 반대로 한 걸음', 'Grim Embrace', '음산한 포옹', '열두 명씩 두 번 「어둠의 포옹」 디버프 · 시간이 끝나면 발이 묶이다시피 느려지고 등 뒤나 앞에 손이 솟아 8m × 8m 를 내려침 · 맞으면 죽음의 선고 · 0:53 · 1:01', [
        ['[음산한 포옹] 손을 얼굴 앞에 둔 모습: 내 등 뒤에 손이 나온다는 뜻. 예: 딜러 넷.', { s: '얼굴 앞', cast: '음산한 포옹', form: { [CD]: '거신얼굴' }, mk: ['D1', 'D2', 'D3', 'D4'], mkc: PUR, mv: H1P }],
        ['[음산한 포옹] 손을 아래로 늘어뜨린 모습: 내 앞에 손이 나온다는 뜻. 예: 탱커 · 힐러 넷.', { s: '아래로', cast: '음산한 포옹', form: { [CD]: '거신아래' }, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA }],
        ['[영혼 손아귀 대비] 시간이 끝나기 전 D1~D4는 판 가장자리로: 다른 사람과 떨어져 남쪽을 봄.', { s: '가장자리로', form: { [CD]: '거신' }, mk: ['D1', 'D2', 'D3', 'D4'], mkc: PUR, mv: HPOS, pface: { D1: 180, D2: 180, D3: 180, D4: 180 } }],
        ['[영혼 손아귀] 등 뒤에 손이 나옴: 앞으로 걸어 나오면 빗나감.', { s: '앞으로', mv: { D1: [-69, -12], D3: [-40, 24], D4: [40, 24], D2: [69, -12] }, pface: { D1: 180, D2: 180, D3: 180, D4: 180 } }, [Object.entries(HPOS).map(([r, p], i) => [HAND(r, p, -1), U(NM(HD, i), [p[0], p[1] - 20], 8, HDC, { nl: i ? 1 : 0, out: 'fade' })])]],
        ['[영혼 손아귀] 탱커 · 힐러 넷은 반대: 앞에 손이 나오니 뒤로 물러남.', { s: '뒤로', mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA, mv: { T1: [-62, -16], H1: [-46, -2], H2: [46, -2], T2: [62, -16], D1: [-24, -36], D2: [24, -36], D3: [-8, -8], D4: [8, -8] }, pface: { D1: null, D2: null, D3: null, D4: null, T1: 180, T2: 180, H1: 180, H2: 180 } }, [Object.entries({ T1: [-62, -10], H1: [-46, 4], H2: [46, 4], T2: [62, -10] }).map(([r, p], i) => [HAND(r, p, 1), U(NM(HD, i), [p[0], p[1] + 20], 8, HDC, { nl: i ? 1 : 0, out: 'fade' })])]]
      ], { start: H1P, kp: ['얼굴 앞 = 앞으로 걷기', '아래 = 뒤로 걷기'], roles: { H1: '죽음의 선고는 바로 에스나', H2: '죽음의 선고는 바로 에스나' }, fx: [['d', '어둠의 포옹', '음산한 포옹', '', '끝나면 손이 솟음'], ['d', '죽음의 선고', '손에 맞음', '', '에스나로 풀기']] }),

      C('일제 사격식 파동포 = 터진 칸으로 한 칸', 'Razing-volley Particle Beam', '일제 사격식 파동포', '폭 8m 직선이 대각선으로 네 번 · 남쪽 바깥 구름 둘이 번갈아 쏨 · 이 도중에 보스가 에어로쟈 / 데스쟈를 외우면 연사식 갈래, 플레어를 외우면 다크 홀리 갈래 · 맞으면 주는 피해 감소 · 1:13~1:19', VOLLEY(),
        { kp: ['1 · 2번이 겹친 칸 옆에서 대기', '터진 칸으로 한 칸'], roles: { T1: '보스는 움직이지 않으니 자리만 옮김' } }),

      C('에어로쟈 = 밀림 / 데스쟈 = 끌림 뒤 안쪽', 'Aero IV · Death IV', '에어로쟈', '둘 중 하나가 나옴 · 에어로쟈: 가운데 8m 는 즉사, 15m 밀림 · 데스쟈: 15m 끌림 → 6m 원 → 6m 밖 도넛 · 판 위쪽 넓은 줄의 한가운데가 중심 · 1:22', [
        ['[에어로쟈] 가운데에 바람 구체: 8m 원 밖에서 가까운 모서리를 등지고 섬.', { s: '모서리 등지기', cast: '에어로쟈', mv: AEROMV }, [hold(U(WO, CC, 9, WOC), 1), cir(CC, 26.4, 'warn'), ...[[-34, -25], [34, -25], [0, 10]].map(p => { const l = Math.hypot(p[0], p[1] + 25.5), u = [p[0] / l, (p[1] + 25.5) / l]; return AW([p[0] + u[0] * 12, p[1] + u[1] * 12].map(r1), [p[0] + u[0] * 38, p[1] + u[1] * 38].map(r1)); })]],
        ['[에어로쟈] 바깥으로 15m 밀려남: 모서리 앞에서 멈춤. 넉백 방지는 아껴 둠.', { s: '밀림', cast: '에어로쟈', by: WO, kb: { from: CC, d: 49.5, arrow: true, wall: false } }, [cir(CC, 26.4)], '뒤에 나올 저장분은 준비할 틈이 짧아서 거리 유지 · 견고한 마법을 그때 쓰는 편이 안전함.'],
        ['[데스쟈] 가운데에 어둠 구체: 이번에는 반대로 모서리 끝까지 떨어짐.', { s: '모서리 끝', cast: '데스쟈', mv: DEATHMV }, [hold(U(DO, CC, 6, DOC), 2)]],
        ['[흡인] 가운데로 15m 끌려옴: 6m 원 바로 밖에서 멈춤.', { s: '끌림', cast: '흡인', by: DO, kb: { from: CC, d: -49.5, wall: false } }, [cir(CC, 19.8, 'warn')]],
        ['[데스쟈] 6m 원이 터지면 바로 안으로: 이어서 바깥이 전부 터짐.', { s: '원 뒤 안쪽', cast: '데스쟈', by: DO, mv: DEATHIN }, [cir(CC, 19.8, 'bad', { dl: 0 }), don(CC, 19.8, 132, 'bad', { dl: 0.8 })]]
      ], { kp: ['바람 = 모서리 등지기', '어둠 = 끌린 뒤 안으로'], roles: { T1: '왼쪽', T2: '오른쪽', H1: '왼쪽 · 죽음의 선고 에스나', H2: '오른쪽 · 죽음의 선고 에스나', D3: '남쪽', D4: '남쪽' } }),

      C('인에어로쟈 · 인데스쟈 → 연사식 파동포', 'Enaero · Rapid-sequence Particle Beam', '연사식 파동포', '인~쟈 = 지금 터지지 않고 저장, 다음 어둠의 칼날 뒤에 시전 없이 발동 · 연사식 파동포 = 파티마다 폭 6m 직선 쉐어 네 번, 맨 앞 두 명이 크게 아픔 · 1:33 · 1:45', [
        ['[인에어로쟈] 바람을 몸에 담음(인데스쟈면 어둠): 무엇을 담았는지 외워 둠.', { s: '저장', cast: '인에어로쟈', form: { [CD]: '거신바람' }, mv: H1P }],
        ['[연사식 파동포 대비] A파티 왼쪽 · B파티 가운데 · C파티 오른쪽: T1 · T2가 맨 앞, 나머지는 바로 뒤.', { s: '파티별 줄', cast: '연사식 파동포', mv: { T1: M(98.4, 74), T2: M(101.8, 74), D1: M(98.2, 79.5), D2: M(101.8, 79.5), H1: M(98.2, 83), H2: M(101.8, 83), D3: M(98.2, 86.5), D4: M(101.8, 86.5) } }, [hold([U(PA, M(85, 74), 9, RED), U(PC, M(115, 74), 9, SKY)], 3), ray(M(100, 63), 180, 165, 19.8, 'warn')], '한 파티에 직선이 두 개 겹치면 그 파티는 바로 쓰러짐. 다른 파티 줄로 넘어가지 않기.'],
        ['[연사식 파동포] 폭 6m 직선 쉐어: 첫 번째와 두 번째를 T1 · T2 경감으로 받음.', { s: '1 · 2번째', cast: '연사식 파동포', mk: ['T1', 'T2'], mkc: TBC }, [ray(M(100, 63), 180, 165, 19.8, 'safe', { c: GRN }), ray(M(100, 63), 231, 165, 19.8, 'safe', { c: GRN }), ray(M(100, 63), 129, 165, 19.8, 'safe', { c: GRN })]],
        ['[연사식 파동포] 세 번째 · 네 번째도 그대로: 네 번이 끝날 때까지 줄을 풀지 않음.', { s: '3 · 4번째', cast: '연사식 파동포', mk: ['T1', 'T2'], mkc: TBC }, [ray(M(100, 63), 180, 165, 19.8, 'safe', { c: GRN }), ray(M(100, 63), 231, 165, 19.8, 'safe', { c: GRN }), ray(M(100, 63), 129, 165, 19.8, 'safe', { c: GRN })]]
      ], { kp: ['무엇을 저장했는지 외우기', '쉐어 네 번 · 탱커가 앞'], roles: { T1: '맨 앞에서 경감', T2: '맨 앞에서 경감', H1: '쉐어 사이 치유', H2: '보호막' } }),

      C('어둠의 칼날 → 저장한 쟈 발동', 'Blade → stored Aero / Death', '어둠의 칼날', '일제 사격 다음에 바로 이어짐 · 이때는 왼손 · 오른손만 나옴(양손 없음) · 칼날이 끝나면 저장해 둔 에어로쟈 / 데스쟈가 시전 막대 없이 터짐 · 2:11 일제 사격 · 2:21 칼날 · 2:23 발동', [
        ...VOLLEY(),
        ['[어둠의 칼날] 동쪽 손이 바닥: 그 손 12m 안으로. 도중에 거리 유지 · 견고한 마법을 켬.', { s: '손 옆 + 넉백 방지', cast: '어둠의 칼날', form: { [CD]: '거신동바람' }, mv: { T1: [40, -52], T2: [50, -58], D1: [34, -60], D2: [60, -50], H1: [44, -42], H2: [54, -46], D3: [32, -48], D4: [66, -42] } }, [don(HR, 39.6, 200, 'bad', { dl: 0.6 })]],
        ['[에어로쟈] 저장한 바람이 시전 없이 터짐: 넉백 방지로 버팀. 없으면 8m 밖에서 모서리 쪽으로.', { s: '바로 발동', cast: '에어로쟈', by: WO, form: { [CD]: '거신' }, kb: { from: CC, d: 49.5, who: [], resist: R8 } }, [U(WO, CC, 9, WOC), cir(CC, 26.4)], '칼날과 발동 사이가 약 2초라 걸어서 자리를 잡기 어려움. 넉백 방지는 끌림(데스쟈)도 막아 줌.']
      ], { kp: ['칼날 도중 넉백 방지', '가운데로 바로 뛰지 않기'], roles: { T1: '거리 유지', T2: '거리 유지', H1: '견고한 마법', H2: '견고한 마법', D1: '거리 유지', D3: '거리 유지 · 견고한 마법' } }),

      C('플레어 = 세 모서리 / 나머지는 보스 밑', 'Flare', '플레어', '파티마다 한 명씩 셋에게 표식 · 가까울수록 아픈 거리 감쇠 · A파티 서쪽 모서리 · B파티 남쪽 모서리 · C파티 동쪽 모서리 · 2:37 시전 → 2:46 피격 · 대상은 예시', [
        ['[플레어] D3에게 표식(예시): B파티 대상은 남쪽 모서리, 나머지는 보스 바로 밑으로.', { s: '모서리로', cast: '플레어', mk: ['D3'], mkc: ORA, mv: { D3: [0, 60], T1: [-9, -58], T2: [9, -58], D1: [-20, -56], D2: [20, -56], H1: [-14, -46], H2: [14, -46], D4: [0, -46] } }, [hold([U(PA, M(73.5, 76.3), 8, RED), U(PC, M(126.5, 76.3), 8, SKY)], 1)]],
        ['[플레어] 세 곳에서 폭발: 멀수록 덜 아프니 끝까지 붙어 있기.', { s: '폭발', cast: '플레어' }, [[0, 60], M(73.5, 76.3), M(126.5, 76.3)].map(p => cir(p, 82, 'bad', { falloff: 0.2, clip: 1 }))]
      ], { kp: ['A 서쪽 · B 남쪽 · C 동쪽', '나머지는 보스 밑'], roles: { H1: '보스 밑 치유', D3: '표식이면 남쪽 모서리' } }),

      C('어둠의 범람 → 어둠의 대범람 = 2페이즈로', 'Flood · Deluge of Darkness', '어둠의 범람', '전체 피해 → 판이 둥글게 돌아옴 → 전체 피해 + 출혈 → 2페이즈 판으로 바뀜 · 두 번째가 훨씬 아픔 · 3:04 · 3:18', [
        ['[어둠의 범람] 전체 피해: 끝나면 판이 처음처럼 둥글게 돌아옴.', { s: '전체 피해', cast: '어둠의 범람', tint: DK, mv: H1P }],
        ['[어둠의 대범람] 더 큰 전체 피해와 출혈: 파티 경감을 가장 많이 겹치는 곳.', { s: '대범람', cast: '어둠의 대범람', tint: DKX, mk: ['T1', 'H2', 'D1'], mkc: SKY }, [hold([[mW, mNW], [mNE, mE], [mE, mS], [mS, mW]].map(([p, q]) => { const o = S(EDG(p, q), { c: '#ffffff' }); delete o.env; return o; }), 99)]],
        ['[자리 이동] 맞으면서 2페이즈 담당 자리 쪽으로 움직임: 늦으면 발밑이 사라짐.', { s: '흩어짐', mv: { T1: [-14, 0], H1: [-30, -4], D3: [-20, 14], T2: [14, 0], H2: [30, -4], D4: [20, 14], D1: [-30, -34], D2: [30, -34] } }]
      ], { kp: ['경감은 대범람에', '맞으면서 자리로'], roles: { T1: '파티 경감', T2: '파티 경감', H1: '광역 치유', H2: '보호막', D1: '경감', D2: '경감', D3: '경감', D4: '경감' } })
    ] };

  /* =========================== 2페이즈 =========================== */
  // 안쪽 네 조: t = 탱커 · o = 바깥쪽(남북 끝) · i = 안쪽(섬 쪽) — 북서 자리로 적으면 나머지 셋은 거울
  const QUAD = { nw: [0, 0], ne: [1, 0], sw: [0, 1], se: [1, 1] }, QP = (q, p, f) => f(QUAD[q][0] ? 200 - p[0] : p[0], QUAD[q][1] ? 200 - p[1] : p[1]);
  const WHO = { nw: [AT2, AH1, 'D1'], ne: [CT2, CH1, 'D2'], sw: ['T1', 'D3', 'H1'], se: ['T2', 'D4', 'H2'] };
  const INN = (p, f = I, over = {}) => { const mv = {}, bm = {}; Object.keys(QUAD).forEach(q => { const v = over[q] || p; ['t', 'o', 'i'].forEach((k, n) => { const w = WHO[q][n], xy = QP(q, v[k], f); (R8.includes(w) ? mv : bm)[w] = xy; }); }); return { mv, bm }; };
  const IDLE = { t: [91, 85], o: [85, 79], i: [85, 91] }, CRS = { t: [83.4, 83.4], o: [83.4, 79], i: [79, 83.4] }, DNT = { t: [91, 85], o: [86.5, 86.5], i: [85, 91] };
  const ALLY = f => [[AT2, 91, 85, TBC], [AH1, 85, 79, HBC], [CT2, 109, 85, TBC], [CH1, 115, 79, HBC]].map(([n, x, z, c]) => U(n, f(x, z), 5, c));

  BASED = () => [...GRID(F, 2.5, { ring: [[0, 360]] }), U(CD, F(100, 100), 11.5, CDC, { md: '거신' }), U(PA, F(73.5, 100), 10, RED), U(PC, F(126.5, 100), 10, SKY), ...ALLY(F), ...MK2(F)]; BY = CD; FACE = 180;
  const BASE2 = (B => () => B().map(o => o.b === PA ? U(PA, F(76.6, 101.6), 8, RED) : o.b === PC ? U(PC, F(123.4, 101.6), 8, SKY) : o))(BASED);
  const id0 = INN(IDLE, F);
  const PH2 = { id: 'cod2', name: '2페이즈 자리', color: '#7a5ac0',
    wake: '판이 셋으로 갈라짐: 안쪽 井자 타일 열두 명, 서쪽 섬 A파티 여섯 명, 동쪽 섬 C파티 여섯 명. 여기서 전체 자리와 바닥 규칙을 먼저 봄.',
    cards: [
      C('전체 자리 = 바깥 여섯씩 · 안쪽 열두 명', 'Positions', '', '안쪽은 네 모퉁이에 탱커 · 힐러 · 딜러 한 명씩 · 북쪽 두 조는 A · C파티의 T2 · H1 + B파티 D1 · D2, 남쪽 두 조는 모두 B파티 · 한섭에서 널리 쓰는 배치', [
        ['[바깥 두 섬] 서쪽은 A파티, 동쪽은 C파티: 각각 T1 · H2 · D1 · D2 · D3 · D4 여섯 명.', { s: '섬', mk: [], mv: id0.mv }, [cir(F(73.5, 100), 20, 'buf', { c: RED }), cir(F(126.5, 100), 20, 'buf', { c: SKY })]],
        ['[안쪽 북쪽 두 조] 북서 = A파티 T2 · H1 + D1, 북동 = C파티 T2 · H1 + D2: 근딜만 B파티.', { s: '북쪽 조', mk: ['D1', 'D2'], mkc: RED }, [cir(F(85, 85), 24, 'buf', { c: YEL }), cir(F(115, 85), 24, 'buf', { c: YEL })]],
        ['[안쪽 남쪽 두 조] 남서 = T1 · H1 · D3, 남동 = T2 · H2 · D4: 전부 B파티.', { s: '남쪽 조', mk: ['T1', 'T2', 'H1', 'H2', 'D3', 'D4'], mkc: ORA }, [cir(F(85, 115), 24, 'buf', { c: YEL }), cir(F(115, 115), 24, 'buf', { c: YEL })]],
        ['[어그로] 본체는 1~4어글 네 명을 때림: 안쪽 탱커 넷이 한 번씩 도발.', { s: '도발 넷', aggro: 'T1', mk: ['T1', 'T2'], mkc: TBC, tg: { T1: CD, T2: CD } }]
      ], { start: { T1: F(97, 115), H1: F(85, 115), D3: F(91, 115), T2: F(103, 115), H2: F(115, 115), D4: F(109, 115), D1: F(85, 97), D2: F(115, 97) }, kp: ['바깥 T1 H2 D1~D4', '안쪽 = 탱 · 힐 · 딜 × 4조'], roles: { T1: '남서 · 도발', T2: '남동 · 도발', H1: '남서', H2: '남동', D1: '북서', D2: '북동', D3: '남서', D4: '남동' } }),

      C('안쪽 타일 = 한 칸에 한 명 · 오래 서지 않기', 'Tiles', '', '한 칸(6m)에 둘이 올라가면 깨짐 · 한 칸에 40초 남짓 계속 서 있어도 깨짐 · 옆 칸을 밟고 돌아오면 다시 처음부터(갱신) · 힐러와 딜러는 모퉁이 칸을 같이 쓰니 힐러가 먼저', [
        ['[타일] 한 칸에 둘이 서면 바로 깨짐: 그림은 D1이 모퉁이에 들어온 A파티 H1과 겹친 모습.', { s: '겹치면 깨짐', mk: ['D1'], mkc: RED, mv: { D1: F(83.8, 86.4) }, bm: { [AH1]: F(86.2, 83.6) } }, [band(F(82, 85), F(88, 85), 15, 'bad')]],
        ['[타일 갱신] 힐러 먼저 모퉁이 칸을 밟고 돌아감: 그다음 D1 차례.', { s: '힐러 갱신', bm: { [AH1]: [F(85, 85), F(85, 79)] }, mv: { D1: F(85, 91) } }, [cir(F(85, 85), 8, 'buf', { c: GRN })]],
        ['[타일 갱신] D1이 모퉁이 칸을 밟고 돌아감: 네 조가 모두 같은 요령.', { s: '딜러 갱신', mk: ['D1', 'D2', 'H1', 'H2'], mkc: GRN, mv: { D1: [F(85, 85), F(85, 91)], D2: [F(115, 85), F(115, 91)], H1: [F(85, 115), F(85, 109)], H2: [F(115, 115), F(115, 109)] } }],
        ['[타일 갱신] 탱커는 가운데 쪽 옆 칸을 밟고 돌아감: 탱커 칸은 아무와도 겹치지 않음.', { s: '탱커 갱신', mk: ['T1', 'T2'], mkc: GRN, mv: { T1: [F(97, 115), F(91, 115)], T2: [F(103, 115), F(109, 115)] }, bm: { [AT2]: [F(97, 85), F(91, 85)], [CT2]: [F(103, 85), F(109, 85)] } }]
      ], { kp: ['둘이 서면 깨짐', '40초 전에 옆 칸 밟기'], roles: { T1: '가운데 쪽 칸으로 갱신', T2: '가운데 쪽 칸으로 갱신', H1: '모퉁이 칸 먼저', H2: '모퉁이 칸 먼저', D1: '힐러 다음', D2: '힐러 다음', D3: '모퉁이 칸으로 갱신', D4: '모퉁이 칸으로 갱신' } }),

      (BASED = BASE2, C)('어둠의 결계 · 아토모스 · 짙은 어둠의 영역', 'Dark Dominion · Atomos', '짙은 어둠의 영역', '어둠의 결계: 안쪽은 작은 보스를, 바깥은 본체를 때릴 수 없음 · 바깥 섬 양옆에 아토모스가 되풀이해 나옴 · 짙은 어둠의 영역 = 전체 피해, 끝나면 바깥 고리를 잠시 못 밟음 · 3:37', [
        ['[어둠의 결계] 두 섬에 작은 보스 「어둠에서 나타난 자」: 안쪽은 본체만, 바깥은 작은 보스만 공격이 통함.', { s: '작은 보스', tg: TGT(CD) }, [hold([U(ST, F(68.6, 97), 7, STC), U(NM(ST, 1), F(131.4, 97), 7, STC, { nl: 1 })], 99)]],
        ['[짙은 어둠의 영역] 전체 피해: 끝나면 바깥 고리가 막힘. 섬 안에 있어야 함.', { s: '전체 피해', cast: '짙은 어둠의 영역', tint: DK }, [hold(BLOCK(F, [30, 90, 150, 210, 270, 330], 60), 99)]],
        ['[아토모스] 바깥 섬 옆 고리에 나와 한 명과 줄을 이음: 바깥 원거리가 바로 처치.', { s: '바로 처치', bm: {} }, [hold([U(AT, F(72, 76), 7, ATC), U(NM(AT, 1), F(128, 124), 7, ATC, { nl: 1 })], 0), te(AT, PA, F(72, 76), F(73.5, 100), PUR), te(NM(AT, 1), PC, F(128, 124), F(126.5, 100), PUR)]],
        ['[보라 웅덩이] 아토모스가 쓰러진 자리: 섬에서 살아난 안쪽 사람이 밟으면 안쪽으로 순간이동.', { s: '되돌아가는 길', mk: [] }, [cir(F(72, 76), 7, 'buf', { c: PUR }), cir(F(128, 124), 7, 'buf', { c: PUR }), AW(F(74, 79), F(83, 90), PUR), AW(F(126, 121), F(117, 110), PUR)], '안쪽에서 섬으로 가는 길은 없음. 바깥 힐러가 살리면 섬에서 일어나므로 안쪽 사람은 안쪽 힐러가 살림.']
      ], { kp: ['자기 쪽 보스만', '아토모스는 바로'], roles: { H1: '안쪽 부활은 안쪽 힐러', H2: '안쪽 부활은 안쪽 힐러' }, fx: [['d', '어둠의 결계: 내부', '안쪽 타일', '', '작은 보스에게 공격이 안 통함'], ['d', '어둠의 결계: 외부', '바깥 섬', '', '본체에게 공격이 안 통함']] })
    ] };

  /* ---------- 바깥 조: 서쪽 섬 (A파티 여덟 명) ---------- */
  const WB = W(73.5, 100), k = 4.5;
  const NWSW = (p) => ({ mv: { T2: W(...p.t), H1: W(...p.o) }, bm: { [BD1]: W(...p.i), 'B파티 T1': W(p.t[0], 200 - p.t[1]), 'B파티 D3': W(p.o[0], 200 - p.o[1]), 'B파티 H1': W(p.i[0], 200 - p.i[1]) } });
  const mix = (a, b, o = {}) => S(o, { mv: S(a.mv, b.mv || {}, o.mv || {}), bm: S(a.bm, b.bm || {}, o.bm || {}) });
  const WI = { t: [91, 85], o: [85, 79], i: [86.4, 91] };
  const OUT0 = { T1: W(68.2, 100.8), H2: W(68.6, 97.4), D1: W(73, 104.8), D2: W(73, 95.2), D3: W(68.8, 104.6), D4: W(69.4, 93.8) };
  BASED = () => [...GRID(W, 4.5, { isl: [73.5], ring: [[217, 322]], low: [[-100, 28], [28, 64], [64, 100]] }), U(CD, W(100, 100), 18, CDC, { md: '거신' }), U(ST, WB, 12, STC), U(BD1, W(86.4, 91), 6, DBC), U('B파티 T1', W(91, 115), 6, TBC, { nl: 1 }), U('B파티 D3', W(85, 121), 6, DBC, { nl: 1 }), U('B파티 H1', W(86.4, 109), 6, HBC, { nl: 1 }), ...MK2(W)]; BY = ST; FACE = 270;
  const SOU = { T1: W(69.6, 103), H2: W(67.8, 104.6), D1: W(73.4, 105.4), D2: W(76.6, 104.8), D3: W(70.8, 106.4), D4: W(79, 103.4) }, NOR = Object.fromEntries(Object.entries(SOU).map(([r, p]) => [r, [p[0], -p[1]]]));
  const NRING = { T1: W(71, 77.6), D1: W(68.6, 77.8), D2: W(69.6, 80.2), H2: W(67, 80.4), D3: W(68.4, 82.8), D4: W(65.9, 83.2) };
  const PRO = { T1: 252, H2: 288, D3: 222, D4: 318, D1: 180, D2: 0 };
  const CSW = p => Object.fromEntries(['T1', 'D1', 'D2', 'H2', 'D3', 'D4'].map((r, i) => [r, [r1(p[0] + [-9, 2, 13, -3, 8, -14][i]), r1(p[1] + [6, 2, -2, -9, -13, 17][i])]]));
  const TOW = (xy, n = 1, o = {}) => cir(xy, 3 * k, 'buf', S({ c: ORA }, o));
  const LEAVE = n => c => { (c.d || []).forEach(o => { if (o && /^B파티 (T1|D3|H1)$/.test(o.b || '')) { o.gq = n; o.out = 'fade'; } }); return c; };
  const SV = W(69.4, 100); // 덩굴 때 작은 보스 자리(두 덤불 사이를 비움)
  const i0 = NWSW(WI), PH3 = { id: 'cod3', name: '바깥 조 (A · C)', color: STC,
    wake: '그림은 서쪽 섬의 A파티. 동쪽 섬 C파티는 180도 돌린 자리. 바깥쪽을 12시로 보고 왼쪽 · 오른쪽을 부름. 북서 안쪽에 T2 · H1 · B파티 D1이 함께 보임.',
    cards: [
      C('어둠의 전투술: 삼중 = 구슬 셋을 순서대로', 'Third Art of Darkness', '어둠의 전투술: 삼중', '세 번을 미리 보여 주고 차례로 씀: 왼쪽 / 오른쪽 15m 반원 두 번 + 직선 여섯 개 또는 2인 쉐어 셋 가운데 한 번 · 순서는 매번 다름(그림은 예시) · 3:37 짙은 어둠의 영역 · 3:50 전투술', [
        ['[어둠에서 나타난 자] T1이 도발해 머리를 바깥(서쪽)으로 돌림: 섬 한가운데 고정.', { s: '머리는 바깥', aggro: 'T1', mv: S(i0.mv, OUT0), bm: i0.bm, tg: { T1: ST, H2: ST, D1: ST, D2: ST, D3: ST, D4: ST } }, null, '기술의 왼쪽 · 오른쪽이 작은 보스가 보는 쪽 기준이라, 머리가 돌면 여섯 명 모두 헷갈림.'],
        ['[어둠의 전투술: 삼중] 구슬이 한쪽에 하나면 그쪽 반원: 첫째는 오른쪽(북), 모두 왼쪽으로.', { s: '오른쪽 반원', cast: '어둠의 전투술: 삼중', form: { [ST]: '구슬우' }, mv: SOU }, [cone(WB, 0, 180, 15 * k, 'bad', { dl: 0.7 })]],
        ['[저격식 파동포] 가운데로 빛이 모이면 직선 여섯 개: T1 · H2 앞, D3 · D4 앞 대각선, D1 · D2 바로 옆.', { s: '직선 여섯', cast: '저격식 파동포', form: { [ST]: '모임' }, mv: Object.fromEntries(Object.entries(PRO).map(([r, a]) => [r, P(a, 27, WB)])) }, [Object.entries(PRO).map(([r, a]) => ray(WB, a, 22 * k, 5 * k, 'bad', { dl: 0.7 }))], 'D1 · D2가 뒤로 처지면 직선이 안쪽 타일의 사람을 맞힘. 꼭 정확히 옆.'],
        ['[난격식 파동포] 양손에 구슬 하나씩이면 2인 쉐어 셋: 안쪽 T1 · D1 · D2, 바깥에 H2 · D3 · D4가 붙음.', { s: '둘씩 셋', cast: '난격식 파동포', form: { [ST]: '구슬둘' }, mk: ['T1', 'D1', 'D2'], mkc: ORA, mv: { T1: P(270, 17.5, WB), H2: P(270, 28, WB), D1: P(180, 17.5, WB), D3: P(180, 28, WB), D2: P(0, 17.5, WB), D4: P(0, 28, WB) } }, [[270, 180, 0].map(a => cir(P(a, 17.5, WB), 3 * k, 'safe', { c: GRN }))], '가장 가까운 세 명에게 원이 가므로, 받는 셋은 안쪽에 확실히 붙고 나머지 셋은 바깥에 섬.'],
        ['[어둠의 전투술] 마지막은 왼쪽(남) 반원: 모두 오른쪽으로 건너감.', { s: '왼쪽 반원', cast: '어둠의 전투술', form: { [ST]: '구슬좌' }, mv: NOR }, [cone(WB, 180, 180, 15 * k, 'bad', { dl: 0.7 })]]
      ], { start: S(i0.mv, { T1: W(69, 100), H2: W(69, 96), D1: W(72, 105), D2: W(76, 95), D3: W(76, 105), D4: W(79, 99) }), walkIn: false, kp: ['한쪽 구슬 = 반대로', '빛 모임 = 흩어지기', '양손 구슬 = 둘씩'], roles: { T1: '머리를 바깥으로', H2: '앞 오른쪽', D1: '정확히 왼쪽', D2: '정확히 오른쪽', D3: '앞 왼쪽', D4: '앞 오른쪽' } }),

      C('파동구 = 3인 탑 둘', 'Particle Concentration', '파동구', '섬에 3인 탑 둘이 북 · 남 또는 바깥 · 안쪽으로 마주 보고 생김 · 바깥을 12시로 봐서 12시나 왼쪽 탑 = T1 · D1 · D3, 6시나 오른쪽 탑 = H2 · D2 · D4 · 모자라면 판 전체 폭발 · 3:49 시전 → 4:00 폭발', [
        ['[파동구] 전투술 도중에 탑 둘이 솟음: 그림은 왼쪽(남)과 오른쪽(북). 아직 밟지 않음.', { s: '탑 확인', cast: '파동구', by: CD, form: { [ST]: '' }, mv: OUT0 }, [hold([TOW(W(73.5, 104.5)), TOW(W(73.5, 95.5))], 1)]],
        ['[파동 폭발] T1 · D1 · D3 왼쪽 탑, H2 · D2 · D4 오른쪽 탑: 셋씩 들어가 터질 때까지 버팀.', { s: '셋씩', mk: ['T1', 'D1', 'D3'], mkc: ORA, mv: { T1: W(71.8, 104), D1: W(74, 106), D3: W(74.8, 103.6), H2: W(71.8, 96), D2: W(74, 94), D4: W(74.8, 96.4) } }],
        ['[파동 폭발] 탑이 바깥(서) · 안쪽(동)으로 솟았다면: T1 조가 바깥, H2 조가 안쪽.', { s: '바깥 · 안쪽', cast: '파동 폭발', by: CD, mk: ['H2', 'D2', 'D4'], mkc: ORA, mv: { T1: W(67.6, 99), D1: W(70, 98.6), D3: W(69, 101.4), H2: W(77.2, 98.6), D2: W(79.6, 99.6), D4: W(77.6, 101.6) } }, [TOW(W(69, 100)), TOW(W(78, 100))]]
      ], { kp: ['12시 · 왼쪽 = T1 D1 D3', '6시 · 오른쪽 = H2 D2 D4'], roles: { T1: '12시 / 왼쪽 탑', D1: '12시 / 왼쪽 탑', D3: '12시 / 왼쪽 탑', H2: '6시 / 오른쪽 탑', D2: '6시 / 오른쪽 탑', D4: '6시 / 오른쪽 탑', T2: '안쪽 탑(다음 칸)', H1: '안쪽 탑(다음 칸)' } }),

      C('공포의 구름 = 십자 / 도넛 · 저주식 파동포', 'Ghastly Gloom · Dark Energy', '공포의 구름', '본체에서 나오는 큰 공격 · 십자(폭 30m): 섬 옆 바깥 고리로 · 도넛(21m 밖): 섬 안쪽 끝에 붙기 · 두 번 나오고 두 번째는 다른 쪽 · 저주식 파동포 = 내 앞 25m 부채꼴 · 4:21 · 4:29 · 4:58', [
        ['[공포의 구름] 본체에 십자 표시: 바깥 고리로 나가 섬 위쪽(북)에서 피함. T1은 작은 보스를 데려감.', { s: '고리로', cast: '공포의 구름', by: CD, form: { [CD]: '거신십자' }, mv: S(NWSW(CRS).mv, NRING), bm: S(NWSW(CRS).bm, { [ST]: W(73.2, 74.2) }) }, [band(W(60, 100), W(140, 100), 30 * k, 'bad', { dl: 0.7 }), band(W(100, 60), W(100, 140), 30 * k, 'bad', { dl: 0.7 })], '십자는 안쪽 바깥 타일의 절반까지 덮음. 섬은 전부 십자 안이라 고리밖에 없음.'],
        ['[파동의 저주] 전체 피해와 함께 여섯 명에게 6 · 36 · 96초 디버프: 내 시간을 확인.', { s: '시간 확인', cast: '파동의 저주', tint: DK, mk: ['D3', 'D4'], mkc: PUR, bm: S(i0.bm, { [ST]: WB }), mv: S(i0.mv, OUT0) }],
        ['[저주식 파동포] 6초 디버프인 사람(예: D3 · D4): 아무도 없는 바깥을 보고 쏨.', { s: '바깥 보기', cast: '저주식 파동포', by: ST, mk: ['D3', 'D4'], mkc: PUR, pface: { D3: 240, D4: 300 }, mv: { D3: W(68.4, 104.8), D4: W(68.4, 95.2) } }, [cone(W(68.4, 104.8), 240, 15, 25 * k), cone(W(68.4, 95.2), 300, 15, 25 * k)]],
        ['[공포의 구름] 이번에는 도넛: 섬에서 본체 쪽 끝에 바짝 붙음.', { s: '안쪽 끝', cast: '공포의 구름', by: CD, form: { [CD]: '거신원' }, pface: { D3: null, D4: null }, mv: S(NWSW(DNT).mv, { T1: W(80.2, 98.6), H2: W(80.2, 101.4), D1: W(80, 95.8), D2: W(80, 104.2), D3: W(80.4, 100), D4: W(80.2, 102.8) }), bm: S(NWSW(DNT).bm, { [ST]: W(76.5, 100) }) }, [don(W(100, 100), 21 * k, 40 * k, 'bad', { dl: 0.7 })]]
      ], { kp: ['십자 = 바깥 고리', '도넛 = 섬 안쪽 끝', '두 번째는 반대 모양'], roles: { T1: '작은 보스를 같이 옮김', D3: '저주 시간 확인', D4: '저주 시간 확인' }, fx: [['d', '파동의 저주', '파동의 저주', '6 · 36 · 96초', '끝날 때 앞으로 부채꼴']] }),

      C('씨앗탄 → 가시덩굴 = 붙었다가 멀리', 'Evil Seed · Thorny Vine', '가시덩굴', '두 명에게 씨앗 표식 → 섬의 징 두 곳에 심음(5m 원이 남음) → 안쪽 것까지 네 덤불이 가장 가까운 사람과 줄을 이음 → 25m 넘게 벌려 끊음 · 심는 순서 T1 H2 D1 D2 D3 D4 · 4:52 설치 · 5:11 덩굴', [
        ['[씨앗탄] 두 명에게 표식(예: D3 · D4): 한 명은 A 징, 한 명은 1 징 위에 심음.', { s: '징 위에', cast: '씨앗탄', by: ST, form: { [CD]: '거신' }, mk: ['D3', 'D4'], mkc: PUR, mv: S(i0.mv, OUT0, { T1: W(65.6, 100.6), H2: W(66.8, 96.4), D4: W(73.3, 107.4), D3: W(73.3, 92.6), D2: W(77, 95.4), D1: W(77, 104.6) }), bm: S(i0.bm, { [ST]: SV }) }],
        ['[어둠의 가시덤불] 5m 원이 남음: 섬 두 곳 · 안쪽 통로 두 곳. 밟지 않게 비킴.', { s: '덤불 넷', mv: { D3: W(79.6, 102.8), D4: W(67.2, 106.4), T1: W(65.4, 101.2), D1: W(65.4, 98.4), H2: W(67, 95.4), D2: W(80, 98.4), H1: W(85, 79), T2: W(91, 85) }, bm: { [BD1]: W(82.4, 85), 'B파티 H1': W(82.4, 115) } }, [hold([[73.3, 107.7], [73.3, 92.2], [86.3, 95.5], [86.3, 104.3]].map(([x, z], n) => [cir(W(x, z), 5 * k), U(NM(TH, n), W(x, z), 7, THC, { nl: n ? 1 : 0 })]), 99)]],
        ['[가시덩굴] H2 · D2 · D3 · D4가 덤불 하나씩에 바짝 붙어 줄을 받음: T1 · D1은 떨어져 있기.', { s: '줄 받기', cast: '가시덩굴', by: ST, mk: ['H2', 'D2', 'D3', 'D4'], mkc: ORA, mv: { D4: W(67.6, 105.4), H2: W(67.6, 94.6), D3: W(80.2, 102.6), D2: W(80.2, 97.4), T1: W(65.4, 101.2), D1: W(65.4, 98.4) } }, [[[NM(TH, 0), 'D4'], [NM(TH, 1), 'H2'], [NM(TH, 3), 'D3'], [NM(TH, 2), 'D2']].map(([a, b]) => hold(te(a, b, C0, C0, PUR, { break: 112 }), 1))], '줄은 가장 가까운 사람에게 붙음. T1이 받으면 작은 보스를 끊을 사람이 없어짐.'],
        ['[가시덩굴] 바깥 고리를 달려 25m 넘게: D3 · D4는 북쪽, H2 · D2는 남쪽.', { s: '달려 끊기', nr: 1, mv: { D4: [W(65, 104.6), W(62.8, 100), W(64, 91), W(67.6, 80.6)], D3: [W(75.2, 99.8), W(70.6, 96.8), W(67, 93.6), W(65.8, 89.6), W(67, 83), W(70.4, 78.2)], H2: [W(65, 95.4), W(63.4, 100), W(64, 109), W(67.4, 119.4)], D2: [W(75.2, 100.2), W(70.6, 103.2), W(67, 106.4), W(65.8, 110.4), W(67, 117), W(70.4, 121.8)] } }],
        ['[어둠의 범람] 작은 보스가 같은 때 외움: T1이 반드시 끊음.', { s: 'T1이 끊기', cast: '어둠의 범람', by: ST, mk: ['T1'], mkc: TBC, tg: { T1: ST } }]
      ], { kp: ['A · 1 징에 심기', '붙어서 받고 고리로 달리기', '범람은 T1이 끊기'], roles: { T1: '어둠의 범람 끊기', H2: '1 징 덤불 → 남쪽', D2: '2 징 덤불 → 남쪽', D3: 'B 징 덤불 → 북쪽', D4: 'A 징 덤불 → 북쪽', D1: '줄 받지 않기' } }),

      C('분산식 = 흩어지기 / 응축식 = T1 뒤 한 줄', 'Diffusive-force · Chaos-condensed', '분산식 파동포', '본체가 둘 중 하나를 씀 · 분산식: 열두 명씩 두 번, 안쪽 7m 먼저 → 바깥 5m · 응축식: 탱커에게 폭 6m 직선 쉐어, 맨 앞이 크게 아픔 · 혼돈 뒤에는 이번에 안 나온 쪽 · 5:40', [
        ['[분산식 파동포] 여섯 명이 섬과 고리까지 넓게 벌림: T1 · H2는 섬 안쪽, D3 · D4는 고리.', { s: '벌리기', cast: '분산식 파동포', by: CD, form: { [CD]: '거신분산' }, mv: S(NWSW({ t: [93.6, 85], o: [84.7, 78.5], i: [85, 93.6] }).mv, { T1: W(77.6, 95), H2: W(77.6, 105), D1: W(66, 95), D2: W(66, 105.4), D3: W(69.3, 81.6), D4: W(69, 118.4) }), bm: S(NWSW({ t: [93.6, 85], o: [84.7, 78.5], i: [85, 93.6] }).bm, { [ST]: WB }) }],
        ['[분산식 파동포] 안쪽 열두 명에게 7m 원이 먼저: 바깥은 아직 움직이지 않음.', { s: '안쪽 먼저', cast: '분산식 파동포', by: CD }, [[93.6, 85], [84.7, 78.5], [85, 93.6], [93.6, 115], [84.7, 121.5], [85, 106.4]]
          .map(p => cir(W(...p), 7 * k, 'bad', { clip: 1 }))],
        ['[분산식 파동포] 이어서 바깥 열두 명에게 5m 원: 내 원에 다른 사람이 없으면 끝.', { s: '바깥 다음', cast: '분산식 파동포', by: CD }, [['T1', 'H2', 'D1', 'D2', 'D3', 'D4'].map(r => on(r, 5 * k))]],
        ['[응축식 파동포] 구체가 모이면 T1이 섬 안쪽 끝에 서고 다섯 명은 바로 뒤: 본체에서 직선이 옴.', { s: 'T1이 앞', cast: '응축식 파동포', by: CD, form: { [CD]: '거신응축' }, mk: ['T1'], mkc: TBC, mv: S(NWSW({ t: [89.3, 86], o: [85.4, 81], i: [85.6, 85] }).mv, { T1: W(79.4, 100), H2: W(76.6, 98.6), D1: W(76.6, 101.4), D2: W(68.4, 100), D3: W(66.2, 98.6), D4: W(66.2, 101.4) }), bm: S(NWSW({ t: [89.3, 86], o: [85.4, 81], i: [85.6, 85] }).bm, { [ST]: W(72.2, 100) }) }, [ray(W(100, 100), 270, 50 * k, 6 * k, 'safe', { c: GRN, dl: 0.7 })], '맨 앞 한 명이 크게 아프니 T1은 경감을 켬. 사람이 모자라면 무적기로 혼자 받음.']
      ], { kp: ['분산 = 안쪽 7m → 바깥 5m', '응축 = T1이 맨 앞'], roles: { T1: '섬 안쪽 북 / 응축 맨 앞', H2: '섬 안쪽 남', D1: '섬 바깥 북', D2: '섬 바깥 남', D3: '북쪽 고리', D4: '남쪽 고리' }, fx: [['d', '받는 마법 피해 증가', '분산식 파동포', '', '두 번 맞으면 위험']] }),

      LEAVE(3)(C('도약파동포 → 선회식 파동포 = 앞뒤 뒤에 고리로', 'Phasers · Active-pivot', '도약파동포: 측면 정면', '작은 보스가 섬 바깥 끝으로 뛰어 60도 부채꼴 두 번: 이름 그대로 「측면 정면」이면 옆 먼저, 「정면 측면」이면 앞 먼저 · 이어 본체의 폭 18m 직선이 22.5도씩 다섯 번 돎 · 5:52 · 5:59', [
        ['[도약파동포: 측면 정면] 작은 보스가 섬 바깥 끝으로 뜀: 옆이 먼저라 정면 가운데로.', { s: '정면으로', cast: '도약파동포: 측면 정면', by: ST, form: { [CD]: '거신' }, face: 90, mv: S(i0.mv, { T1: W(70.6, 100), D1: W(73, 98.8), D2: W(73, 101.4), H2: W(75.6, 100), D3: W(78, 98.6), D4: W(78, 101.6) }), bm: S(i0.bm, { [ST]: { to: W(64.5, 100), leap: 1 } }) }, [cone(W(64.5, 100), 30, 60, 23 * k, 'bad', { dl: 0.75 }), cone(W(64.5, 100), 150, 60, 23 * k, 'bad', { dl: 0.75 })]],
        ['[도약파동포] 다음은 정면: 오른쪽 옆(북쪽)으로 비킴.', { s: '옆으로', cast: '도약파동포', by: ST, face: 90, mv: { T1: W(66.2, 95.6), D1: W(68.5, 94.2), D2: W(70.8, 93), H2: W(65.4, 92.2), D3: W(66.2, 88.8), D4: W(63.6, 89.8) } }, [cone(W(64.5, 100), 90, 60, 23 * k, 'bad', { dl: 0.6 })]],
        ['[선회식 파동포] 본체에 도는 화살표: 반시계 방향이면 서쪽 섬은 북쪽 고리로 더 올라감.', { s: '북쪽 고리', cast: '선회식 파동포', by: CD, face: null, form: { [CD]: '거신선회' }, mv: { T1: W(66.2, 86), D1: W(68.6, 83.8), D2: W(69.8, 81.2), H2: W(65.6, 83.4), D3: W(67.4, 80.8), D4: W(71, 78.6), T2: W(79, 85), H1: W(85, 89.2) }, bm: { [BD1]: W(86, 82.6), 'B파티 T1': W(103, 115), 'B파티 D3': W(91, 115), 'B파티 H1': W(97, 115) } }, [band(W(60, 100), W(140, 100), 18 * k, 'warn')], '시계 방향이면 남쪽 고리. 도는 방향의 뒤쪽에 서야 직선이 멀어짐.'],
        ['[선회식 파동포] 서쪽 → 남쪽으로 다섯 번 돎: 끝날 때까지 고리에서 기다림.', { s: '90도 회전', cast: '선회식 파동포', by: CD, face: null, dur: 3 }, [band(W(60, 100), W(140, 100), 18 * k, 'bad', { clip: 0, rot: { from: 270, to: 180, mid: 1 } })]],
        ['[책살] 작은 보스를 섬 가운데로 되돌리고 T1 경감: 4m 원이라 나머지는 떨어짐.', { s: '탱커 공격', cast: '책살', by: ST, form: { [CD]: '거신' }, mk: ['T1'], mkc: TBC, aggro: 'T1', bm: { [ST]: WB }, mv: { T1: W(68, 100), H2: W(76, 106), D1: W(73.6, 105.6), D2: W(73.6, 94.4), D3: W(78.6, 104.6), D4: W(78.6, 95.4) } }, [on('T1', 4 * k, 'bad', { c: ORA, ok: ['T1'] })]]
      ], { kp: ['이름 순서 그대로', '반시계 = 서쪽 섬은 북쪽 고리', '책살은 T1 경감'], roles: { T1: '책살 경감', H2: '책살 치유' } })),

      C('다가오는 혼돈 = 바깥 셋은 끝, 셋은 안쪽 끝', 'Looming Chaos', '다가오는 혼돈', '전체 피해와 함께 스물네 명의 자리가 바뀜 · 섬에서 T1 · H2 · D1은 바깥 끝, D2 · D3 · D4는 안쪽 끝에 서면 무리째 바뀜 · 6:26', [
        ['[다가오는 혼돈 전조] T1 · H2 · D1은 바깥 끝, D2 · D3 · D4는 안쪽 끝: 셋씩 붙어 섬.', { s: '셋씩', cast: '다가오는 혼돈', by: ST, mk: ['T1', 'H2', 'D1'], mkc: ORA, mv: S(NWSW({ t: [91, 85], o: [85, 85], i: [85, 91] }).mv, { T1: W(68, 100), H2: W(68, 97), D1: W(68, 103), D2: W(79.4, 97), D3: W(79.4, 100), D4: W(79.4, 103) }), bm: NWSW({ t: [91, 85], o: [85, 85], i: [85, 91] }).bm }, null, '바깥 끝에 선 셋은 안쪽 조와, 안쪽 끝에 선 셋은 반대편 섬과 바뀜.'],
        ['[다가오는 혼돈] T1 · H2 · D1은 안쪽 북동 조로, D2 · D3 · D4는 동쪽 섬으로: 도착하면 바로 자리 확인.', { s: '자리 바뀜', cast: '다가오는 혼돈', by: CD, tint: DKX, mk: ['D2', 'D3', 'D4'], mkc: SKY }, [cir(W(68, 100), 24, 'buf', { c: ORA }), cir(W(79.4, 100), 22, 'buf', { c: SKY }), AW(W(70, 96), W(92, 82), ORA), AW(W(81, 104), W(98, 109), SKY)]]
      ], { kp: ['바깥 끝 T1 H2 D1 → 안쪽', '안쪽 끝 D2 D3 D4 → 반대 섬'], roles: { T1: '안쪽 북동으로 · 본체 도발', H2: '안쪽 북동으로', D1: '안쪽 북동으로', D2: '동쪽 섬으로', D3: '동쪽 섬으로', D4: '동쪽 섬으로', T2: '동쪽 섬으로 · 작은 보스 도발', H1: '동쪽 섬으로' } })
    ] };

  /* ---------- 안쪽 조 (B파티 여덟 명 + A · C파티 T2 · H1) ---------- */
  BASED = () => [...GRID(I, 3.1, { ring: [[50, 124], [230, 304]] }), U(CD, C0, 12.5, CDC, { md: '거신' }), U(ST, I(72, 100), 7, STC), U(NM(ST, 1), I(128, 100), 7, STC, { nl: 1 }), ...ALLY(I), ...MK2(I)]; BY = CD; FACE = 180;
  const m = 3.1, ID = INN(IDLE), stp = (p, o = {}, over = {}) => { const v = INN(p, I, over); return S(o, { mv: S(v.mv, o.mv || {}), bm: S(v.bm, o.bm || {}) }); };
  const allQ = (p, fn) => Object.keys(QUAD).map(q => fn(QP(q, p, I), q));
  const PH4 = { id: 'cod4', name: '안쪽 조 (B + T2 H1)', color: '#4a80c8',
    wake: '바깥 조와 같은 시간의 안쪽. 네 모퉁이가 거울처럼 똑같이 움직이니 내 모퉁이 하나만 외우면 됨. 이름표가 붙은 말은 A · C파티의 T2 · H1.',
    cards: [
      C('파동구 = 1인 탑과 2인 탑', 'Particle Concentration', '파동구', '모퉁이마다 1인 탑 하나 + 두 칸에 걸친 2인 탑 하나 · 자리는 매번 다름(그림은 예시) · 1인 탑을 비우면 거의 전멸 · 바깥 전투술 반원이 통로 타일 절반까지 닿음 · 4:00 폭발', [
        ['[파동구] 모퉁이마다 탑 둘: 한 칸 안이면 1인 탑, 칸 경계에 걸치면 2인 탑.', S({ s: '탑 확인', cast: '파동구' }, stp(IDLE)), [allQ([91, 85], p => hold(cir(p, 3 * m, 'buf', { c: SKY }), 2)), allQ([85, 82], p => hold(cir(p, 3 * m, 'buf', { c: ORA }), 2))]],
        ['[파동 폭발] 1인 탑(탱커 칸)은 탱커 혼자: 내 칸에 가까운 사람이 맡음.', S({ s: '1인 탑', mk: ['T1', 'T2'], mkc: SKY }, stp(IDLE))],
        ['[파동 폭발] 2인 탑은 각자 자기 칸 쪽 절반만 밟음: 한 칸에 둘이 서면 안 됨.', S({ s: '2인 탑', cast: '파동 폭발', mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA, tint: DK }, stp({ t: [91, 85], o: [85, 80.2], i: [85, 83.8] })), null, '2인 탑은 두 칸의 경계에 생김. 서로 자기 칸에서 반씩 밟으면 둘 다 들어가면서 타일도 안 깨짐.']
      ], { start: S(ID.mv), walkIn: false, kp: ['1인 탑은 꼭', '2인 탑은 칸마다 반씩'], roles: { T1: '남서 탱커 칸', T2: '남동 탱커 칸', H1: '남서 2인 탑', H2: '남동 2인 탑', D1: '북서 2인 탑', D2: '북동 2인 탑', D3: '남서 2인 탑', D4: '남동 2인 탑' } }),

      C('공포의 구름 = 바깥 칸 / 안쪽으로', 'Ghastly Gloom', '공포의 구름', '십자(폭 30m): 힐러 · 딜러는 바깥 끝 칸, 탱커는 그 뒤 모퉁이 칸 바깥 귀퉁이 · 도넛(21m 밖): 모퉁이 칸 안쪽으로 · 4:21 · 4:58, 두 번째는 다른 모양', [
        ['[공포의 구름 전조] 십자 표시면 힐러 · 딜러가 먼저 바깥 끝 칸으로: 탱커는 기다림.', S({ s: '힐 · 딜 먼저', cast: '공포의 구름', form: { [CD]: '거신십자' }, mk: ['H1', 'H2', 'D1', 'D2', 'D3', 'D4'], mkc: GRN }, stp({ t: [91, 85], o: [83.4, 79], i: [79, 83.4] })), [band(I(60, 100), I(140, 100), 30 * m, 'warn'), band(I(100, 60), I(100, 140), 30 * m, 'warn')]],
        ['[공포의 구름] 탱커가 모퉁이 칸 바깥 귀퉁이로: 십자가 칸 절반까지 덮음.', S({ s: '탱커 귀퉁이', cast: '공포의 구름', mk: ['T1', 'T2'], mkc: TBC, bm: { [ST]: I(68, 80), [NM(ST, 1)]: I(132, 120) } }, stp(CRS, { bm: { [ST]: I(68, 80), [NM(ST, 1)]: I(132, 120) } })), [band(I(60, 100), I(140, 100), 30 * m, 'bad', { dl: 0.7 }), band(I(100, 60), I(100, 140), 30 * m, 'bad', { dl: 0.7 })], '힐러 · 딜러가 다 지나가기 전에 탱커가 들어가면 모퉁이 칸에 둘이 겹쳐 깨짐.'],
        ['[공포의 구름] 도넛 표시면 안쪽 21m로: 남북 끝에 있던 사람은 모퉁이 칸 안쪽 귀퉁이.', S({ s: '안쪽', cast: '공포의 구름', form: { [CD]: '거신원' }, mk: ['D3', 'D4'], mkc: GRN }, stp(DNT, { bm: { [ST]: I(77, 100), [NM(ST, 1)]: I(123, 100) } })), [don(C0, 21 * m, 40 * m, 'bad', { dl: 0.7 })]],
        ['[파동의 저주] 전체 피해와 함께 저주 디버프: 시간이 되면 판 바깥을 보고 저주식 파동포를 쏨.', S({ s: '바깥 보기', cast: '파동의 저주', by: ST, form: { [CD]: '거신' }, tint: DK, mk: ['D3', 'H2'], mkc: PUR, pface: { D3: 180, H2: 100 } }, stp(IDLE, { bm: { [ST]: I(72, 100), [NM(ST, 1)]: I(128, 100) } })), [cone(I(85, 121), 180, 15, 25 * m), cone(I(115, 109), 100, 15, 25 * m)]]
      ], { kp: ['십자 = 힐 · 딜 먼저, 탱커 나중', '도넛 = 안쪽'], roles: { T1: '맨 나중에 귀퉁이로', T2: '맨 나중에 귀퉁이로', D3: '도넛이면 모퉁이 안쪽', D4: '도넛이면 모퉁이 안쪽' }, fx: [['d', '파동의 저주', '파동의 저주', '6 · 36 · 96초', '끝날 때 앞으로 부채꼴']] }),

      C('씨앗탄 → 가시덩굴 = 짝과 멀어지기', 'Evil Seed · Thorny Vine', '씨앗탄', '서쪽 · 동쪽에서 두 명씩 표식 → 통로의 2 · B · 3 · C 징에 심음 · 덤불도 사람 하나로 세므로 그 칸을 밟으면 깨짐 · 이어 북쪽 조에서 한 쌍, 남쪽 조에서 한 쌍이 줄로 이어짐 · 4:52 · 5:11', [
        ['[씨앗탄] 표식을 받으면 가까운 통로 징으로: 그림은 D1 · H1 · D2 · H2. 한 조에 둘이면 힐러 먼저.', S({ s: '통로 징', cast: '씨앗탄', by: ST, pface: { D3: null, H2: null }, mk: ['D1', 'H1', 'D2', 'H2'], mkc: PUR }, stp(IDLE, { mv: { D1: I(86.3, 95.5), H1: I(86.3, 104.3), D2: I(113.7, 95.5), H2: I(113.7, 104.3) } }))],
        ['[어둠의 가시덤불] 심고 바로 빠져나옴: 덤불 넷이 통로에 남음. 서쪽 · 동쪽 통로는 이제 못 지나감.', S({ s: '덤불 넷', cast: null, by: null }, stp({ t: [91, 85], o: [85, 79], i: [79, 85] })), [hold([[86.3, 95.5], [86.3, 104.3], [113.7, 95.5], [113.7, 104.3]].map(([x, z], n) => [cir(I(x, z), 5 * m), U(NM(TH, n), I(x, z), 6, THC, { nl: n ? 1 : 0 })]), 99)]],
        ['[가시덩굴 전조] 힐러 · 딜러는 바깥 끝 칸, 탱커는 모퉁이 칸: 줄이 누구에게 붙는지 봄.', S({ s: '줄 확인', cast: '가시덩굴', by: ST }, stp({ t: [85, 85], o: [85, 79], i: [79, 85] }))],
        ['[가시덩굴] 남쪽은 T1과 D3, 북쪽은 D2와 C파티 H1(예시): 끊는 사람은 탱커 먼저, 없으면 딜러.', S({ s: '짝 확인', mk: ['T1', 'D3', 'D2'], mkc: ORA }, stp({ t: [85, 85], o: [85, 79], i: [79, 85] })), [hold(te('T1', 'D3', C0, C0, PUR, { break: 76 }), 1), hold(te('D2', CH1, C0, C0, PUR, { break: 76 }), 1)]],
        ['[가시덩굴] T1은 남쪽 통로로 동쪽 끝, D2는 북쪽 통로로 서쪽 끝: 25m 넘으면 끊김.', S({ s: '반대편 끝까지', mk: ['T1', 'D2'], mkc: ORA }, { mv: { T1: I(113.4, 115), D2: [I(115, 85), I(86.8, 85)], T2: I(115.6, 110.2) }, bm: { [AT2]: I(84.4, 89.8), [CT2]: I(115.6, 89.8) } }), null, '줄이 없는 모퉁이의 탱커는 덤불 쪽으로 비켜 줌. 자리를 막고 있으면 뛰어온 사람과 겹쳐 타일이 깨짐.']
      ], { kp: ['심는 순서 힐 > 딜 > 탱', '끊는 순서 탱 > 딜', '줄 없는 탱커는 비키기'], roles: { T1: '줄이면 반대편으로', T2: '줄이면 반대편 / 없으면 비키기', H1: 'B 징', H2: 'C 징', D1: '2 징', D2: '3 징 · 줄이면 반대편으로' } }),

      C('분산식 = 셋이 벌림 / 응축식 = 탱커 뒤 한 줄', 'Diffusive-force · Chaos-condensed', '응축식 파동포', '분산식: 안쪽 열두 명에게 7m 원이 먼저 · 응축식: 네 탱커에게 본체에서 폭 6m 직선, 모퉁이마다 셋이 나눠 받음 · 5:40', [
        ['[분산식 파동포] 탱커는 가운데 쪽, 딜러 · 힐러는 양끝으로: 내 7m 원에 다른 사람이 들지 않게.', S({ s: '벌리기', cast: '분산식 파동포', form: { [CD]: '거신분산' } }, stp({ t: [93.6, 85], o: [84.7, 78.5], i: [85, 93.8] })), [[[93.6, 85], [84.7, 78.5], [85, 93.8]].map(p => allQ(p, q => cir(q, 7 * m, 'bad', { dl: 0.7, clip: 1 })))]],
        ['[응축식 파동포 대비] 탱커가 본체 쪽 귀퉁이 맨 앞: 힐러 · 딜러는 그 뒤로 비스듬히 한 줄.', S({ s: '한 줄', cast: '응축식 파동포', form: { [CD]: '거신응축' }, mk: ['T1', 'T2'], mkc: TBC }, stp({ t: [89.3, 86], o: [85.4, 80.6], i: [86, 84.4] }))],
        ['[응축식 파동포] 네 모퉁이로 직선 쉐어: 탱커는 경감, 사람이 모자라면 무적기로 혼자.', S({ s: '직선 넷', cast: '응축식 파동포', mk: ['T1', 'T2'], mkc: TBC }), [[322.6, 37.4, 142.6, 217.4, 270, 90].map(a => ray(C0, a, 50 * m, 6 * m, 'safe', { c: GRN }))]]
      ], { kp: ['분산 = 넓게', '응축 = 탱커 맨 앞'], roles: { T1: '맨 앞 경감', T2: '맨 앞 경감', H1: '모퉁이 칸으로', H2: '모퉁이 칸으로', D1: '모퉁이 칸으로', D2: '모퉁이 칸으로' } }),

      C('선회식 파동포 = 두 조가 옆 모퉁이로', 'Active-pivot Particle Beam', '선회식 파동포', '폭 18m 직선이 앞뒤로 나가 22.5도씩 다섯 번(90도) 돎 · 시계 방향: 북서 · 남동 조가 시계 방향으로 이동 · 반시계: 북동 · 남서 조가 이동 · 옮겨 오는 쪽 탱커는 바깥 끝 칸으로 · 5:59~6:06', [
        ['[선회식 파동포 전조] 도는 방향을 봄: 시계 방향이면 북서 · 남동 조가 움직이는 조.', S({ s: '방향 확인', cast: '선회식 파동포', form: { [CD]: '거신선회' } }, stp(IDLE)), [band(I(60, 100), I(140, 100), 18 * m, 'warn')]],
        ['[선회식 파동포 전조] 받아 주는 조 탱커(C파티 T2 · T1): 바깥 끝 칸으로 비킴.', { s: '탱커 비킴', cast: '선회식 파동포', mk: ['T1'], mkc: TBC, mv: { T1: I(79, 115), H1: I(85, 110.8), D2: I(115, 89.2), D1: I(85, 89.2), H2: I(115, 110.8) }, bm: { [CT2]: I(121, 85) } }, [hold(band(I(60, 100), I(140, 100), 18 * m, 'warn'), 1)]],
        ['[선회식 파동포] 움직이는 조는 탱커 → 힐러 → 딜러 순서로 한 칸씩: 남동 조 T2 · H2 · D4가 남쪽 통로로.', { s: '줄지어 이동', cast: '선회식 파동포', mk: ['T2', 'H2', 'D4', 'D1'], mkc: ORA, mv: { T2: I(91, 115), H2: [I(115, 115), I(97, 115)], D4: [I(115, 115), I(103, 115)], D1: [I(85, 85), I(97, 85)] }, bm: { [AT2]: I(109, 85), [AH1]: [I(85, 85), I(103, 85)] } }, [band(I(60, 100), I(140, 100), 18 * m, 'bad', { dl: 0.7 })]],
        ['[선회식 파동포] 돌기 시작하면 모두 한 칸씩 더: 마지막은 북쪽 · 남쪽 통로 가운데가 터짐.', { s: '한 칸 더', cast: '선회식 파동포', dur: 3, mv: { H1: I(85, 104.8), T2: I(85, 109), H2: I(85, 115), D4: I(89.4, 115), D2: I(115, 95.2), D1: I(110.6, 85) }, bm: { [AT2]: I(115, 91), [AH1]: I(115, 85) } }, [band(I(60, 100), I(140, 100), 18 * m, 'bad', { clip: 0, rot: { from: 292.5, to: 360, mid: 1 }, dl: 0.35 })], '맨 앞과 맨 뒤 사람은 칸의 반쪽에 서야 함. 마지막 직선이 맨 뒤 사람 칸의 절반까지 닿음.'],
        ['[복귀] 끝나면 온 순서의 반대로 한 칸씩 돌아감: 서두르면 겹쳐 깨짐.', S({ s: '제자리', form: { [CD]: '거신' } }, stp(IDLE))]
      ], { kp: ['시계 = 북서 · 남동이 이동', '반시계 = 북동 · 남서가 이동', '탱 → 힐 → 딜 순서'], roles: { T1: '비켜 주기(반시계면 이동)', T2: '맨 먼저 이동(반시계면 비키기)', H1: '한 칸 더', H2: '둘째로 이동', D1: '북동으로 맨 뒤', D2: '한 칸 더', D3: '제자리', D4: '맨 뒤 · 반 칸' } }),

      C('다가오는 혼돈 = 셋이 모퉁이에 붙기', 'Looming Chaos', '다가오는 혼돈', '모퉁이마다 셋이 붙어 있으면 무리째 자리가 바뀜 · 북서 조 ↔ C파티 T1 H2 D1, 북동 조 ↔ A파티 T1 H2 D1, 남서 조 ↔ 남동 조 · 쓰러진 사람이 있으면 섞일 수 있음 · 6:26', [
        ['[다가오는 혼돈 전조] 셋이 모퉁이 칸 둘레에 붙음: 바깥 끝 칸은 비움.', S({ s: '셋씩', cast: '다가오는 혼돈' }, stp({ t: [91, 85], o: [85, 85], i: [85, 91] }))],
        ['[다가오는 혼돈] 전체 피해와 함께 자리가 바뀜: 남서 T1 · H1 · D3과 남동 T2 · H2 · D4가 서로 바뀜.', { s: '자리 바뀜', cast: '다가오는 혼돈', tint: DKX, mk: ['T1', 'H1', 'D3', 'T2', 'H2', 'D4'], mkc: ORA }, [AW(I(90, 119), I(110, 119), ORA), AW(I(110, 111), I(90, 111), ORA), AW(I(89, 87.5), I(119, 95), RED), AW(I(111, 87.5), I(81, 95), SKY)]],
        ['[도발] 바뀌자마자: 안쪽에 온 탱커 넷은 본체를, 섬으로 나간 탱커는 작은 보스를 도발.', { s: '도발', aggro: 'T1', mk: ['T1', 'T2'], mkc: TBC, nr: 1, mv: Object.fromEntries(Object.entries({ T1: I(109, 115), H1: I(115, 109), D3: I(115, 121), T2: I(91, 115), H2: I(85, 109), D4: I(85, 121), D1: I(125, 104.6), D2: I(75, 104.6) }).map(([r, p]) => [r, { to: p, dl: 0, end: 0.12 }])), tg: { T1: CD, T2: CD }, bm: Object.fromEntries(Object.entries({ [AT2]: I(124, 95.5), [AH1]: I(131, 105.6), [CT2]: I(76, 95.5), [CH1]: I(69, 105.6) }).map(([r, p]) => [r, { to: p, tp: 1, dl: 0.05 }])) }]
      ], { kp: ['모퉁이에 셋이 붙기', '바뀐 뒤 바로 도발'], roles: { T1: '남동으로 · 본체 도발', T2: '남서로 · 본체 도발', H1: '남동으로', H2: '남서로', D1: '동쪽 섬으로', D2: '서쪽 섬으로', D3: '남동으로', D4: '남서로' } })
    ] };

  /* ---------- 혼돈 뒤 ---------- */
  const EB = E(126.5, 100);
  const EBASE = () => [...GRID(E, 4.5, { isl: [126.5], ring: [[38, 143]], low: [[-100, 28], [28, 64], [64, 100]] }), U(CD, E(100, 100), 18, CDC, { md: '거신' }), U(ST, EB, 12, STC), U(BD1, E(126, 105.6), 6, DBC), ...MK2(E)];
  const EIN = { T1: E(115, 85), H2: E(109, 85), D1: E(115, 79) };
  const EO = { T2: E(131.4, 100), H1: E(127, 95), D2: E(130.8, 95), D3: E(132, 103.4), D4: E(130.6, 105.8) };
  const IBASE = () => [...GRID(I, 3.1, { ring: [[50, 124], [230, 304]] }), U(CD, C0, 12.5, CDC, { md: '거신' }), U(ST, I(72, 100), 7, STC), U(NM(ST, 1), I(128, 100), 7, STC, { nl: 1 }), ...[['C파티 T1', 85, 91, TBC], ['C파티 H2', 85, 79, HBC], ['C파티 D1', 79, 85, DBC], ['A파티 T1', 109, 85, TBC], ['A파티 H2', 121, 85, HBC], ['A파티 D1', 115, 79, DBC]].map(([n, x, z, c]) => U(n, I(x, z), 5, c)), ...MK2(I)];
  const IPOS = { T1: I(115, 109), H1: I(121, 115), D3: I(115, 121), T2: I(91, 115), H2: I(79, 115), D4: I(85, 121), D1: I(127, 106.5), D2: I(73, 93.5) };
  BASED = EBASE; BY = ST; FACE = 90;
  const PH5 = { id: 'cod5', name: '혼돈 뒤', color: '#b05a9a',
    wake: '사람이 바뀐 채로 앞의 기믹을 되풀이. 바깥 그림은 동쪽 섬의 A파티(T2 · H1 · D2 · D3 · D4) + B파티 D1, 북동 안쪽에 T1 · H2 · D1.',
    cards: [
      C('파동의 저주 → 도약파동포 → 3인 탑', 'Phasers → Towers', '도약파동포: 정면 측면', '저주 전체 피해 → 도약파동포를 피하면서 탑으로 · 탑 담당이 바뀜: 안에서 온 탱커 · 힐러 · 딜러 = 12시 / 왼쪽, 원래 섬이던 D2 · D3 · D4 = 6시 / 오른쪽 · 6:38~6:59', [
        ['[파동의 저주] 전체 피해와 새 저주 디버프: T2가 작은 보스를 도발해 머리를 바깥(동쪽)으로.', { s: '도발 + 전체 피해', cast: '파동의 저주', aggro: 'T2', tint: DK, mv: S(EIN, EO), bm: { [BD1]: E(126, 105.6) } }],
        ['[도약파동포: 정면 측면] 이번 이름은 정면이 먼저: 옆(북쪽)에서 기다림.', { s: '옆에서', cast: '도약파동포: 정면 측면', face: 270, bm: { [ST]: { to: E(135.5, 100), leap: 1 }, [BD1]: E(131.4, 92.8) }, mv: { T2: E(133.6, 93.6), H1: E(128.8, 93.4), D2: E(126.2, 93.2), D3: E(129.8, 95.8), D4: E(133.6, 96.2) } }, [cone(E(135.5, 100), 270, 60, 23 * k, 'bad', { dl: 0.75 })]],
        ['[도약파동포] 다음은 측면: 방금 터진 정면으로 들어감.', { s: '정면으로', cast: '도약파동포', face: 270, mv: { T2: E(129.4, 100), H1: E(127, 98.6), D2: E(124.4, 98.6), D3: E(122, 100), D4: E(124.4, 101.6) }, bm: { [BD1]: E(127, 101.4) } }, [cone(E(135.5, 100), 210, 60, 23 * k, 'bad', { dl: 0.7 }), cone(E(135.5, 100), 330, 60, 23 * k, 'bad', { dl: 0.7 })]],
        ['[파동구] 탑 둘: T2 · H1 · B파티 D1은 왼쪽(북), D2 · D3 · D4는 오른쪽(남).', { s: '바뀐 담당', cast: '파동구', by: CD, face: null, bm: { [ST]: EB, [BD1]: E(128.2, 96.4) }, mk: ['T2', 'H1'], mkc: ORA, mv: { T2: E(125, 96.6), H1: E(126.6, 93.6), D2: E(125, 103.4), D3: E(128, 103.8), D4: E(126.4, 106.4) } }, [cir(E(126.5, 95.5), 13.5, 'buf', { c: ORA }), cir(E(126.5, 104.5), 13.5, 'buf', { c: ORA })], '사람이 모자라 탑이 터질 것 같으면 탱커 3단 리미트 브레이크로 버팀. 안쪽 1인 탑만은 꼭 밟아야 함.'],
        ['[짙은 어둠의 영역] 탑 폭발 바로 뒤 전체 피해: 바깥 고리도 다시 막힘.', { s: '이어서 전체 피해', cast: '짙은 어둠의 영역', by: CD, tint: DKX, mv: EO, bm: { [BD1]: E(126, 105.6) } }, [BLOCK(E, [64, 116.5], 52.5)]]
      ], { start: S({ T1: E(115, 85), H2: E(109, 85), D1: E(115, 91), T2: E(131, 97), H1: E(131, 94.6), D2: E(121, 97), D3: E(121, 100), D4: E(121, 103) }), walkIn: false, kp: ['안에서 온 셋 = 12시 / 왼쪽', 'D2 D3 D4 = 6시 / 오른쪽'], roles: { T2: '작은 보스 도발 · 왼쪽 탑', H1: '왼쪽 탑', D2: '오른쪽 탑', D3: '오른쪽 탑', D4: '오른쪽 탑', T1: '안쪽 북동 탱커 · 본체 도발', H2: '안쪽 북동', D1: '안쪽 북동' } }),

      C('어둠의 전투술: 삼중 = 직선 없이 2인 쉐어만', 'Third Art of Darkness (pairs)', '어둠의 전투술: 삼중', '이번에는 직선 여섯 개가 나오지 않음 · 반원 두 번 + 2인 쉐어 한 번 · 받는 셋 = 안에서 온 H1(왼쪽) · T2(앞) · B파티 D1(오른쪽), 붙는 셋 = D2(왼쪽) · D3(앞) · D4(오른쪽) · 7:22', [
        ['[어둠의 전투술: 삼중] 첫째 왼쪽(북) 반원: 모두 오른쪽(남)으로.', { s: '왼쪽 반원', cast: '어둠의 전투술: 삼중', form: { [ST]: '구슬좌' }, mv: { T2: E(130.4, 103), H1: E(127.4, 105.2), D2: E(122.4, 104), D3: E(132.4, 104.8), D4: E(129.8, 106.2) }, bm: { [BD1]: E(124.8, 106) } }, [cone(EB, 0, 180, 15 * k, 'bad', { dl: 0.7 })]],
        ['[난격식 파동포] 둘째 2인 쉐어: 안에서 온 셋이 안쪽에 붙고 D2 · D3 · D4가 바깥에 붙음.', { s: '둘씩 셋', cast: '난격식 파동포', form: { [ST]: '구슬둘' }, mk: ['H1', 'T2'], mkc: ORA, mv: { T2: P(90, 17.5, EB), D3: P(90, 28, EB), H1: P(0, 17.5, EB), D2: P(0, 28, EB), D4: P(180, 28, EB) }, bm: { [BD1]: P(180, 17.5, EB) } }, [[90, 0, 180].map(a => cir(P(a, 17.5, EB), 3 * k, 'safe', { c: GRN }))]],
        ['[어둠의 전투술] 셋째 오른쪽(남) 반원: 모두 왼쪽(북)으로.', { s: '오른쪽 반원', cast: '어둠의 전투술', form: { [ST]: '구슬우' }, mv: { T2: E(130.4, 97), H1: E(127.4, 94.8), D2: E(122.4, 96), D3: E(132.4, 95.2), D4: E(129.8, 93.8) }, bm: { [BD1]: E(124.8, 94) } }, [cone(EB, 180, 180, 15 * k, 'bad', { dl: 0.7 })]]
      ], { kp: ['직선은 안 나옴', '안에서 온 셋이 받기'], roles: { T2: '앞에서 받기', H1: '왼쪽에서 받기', D2: '왼쪽 바깥', D3: '앞 바깥', D4: '오른쪽 바깥' } }),

      (BASED = IBASE, BY = CD, FACE = 180, C)('위장형 파동포 = 한 명씩 시계 방향 한 바퀴', 'Feint Particle Beam', '위장형 파동포', '모퉁이마다 한 명씩 네 명에게 3m 원이 계속 따라옴 · 대상은 시계 방향으로 한 바퀴 돌고 제자리로 · 남은 탱커는 대상이 비운 바깥 끝 칸으로 피해 길을 열어 줌 · 7:19~7:25', [
        ['[위장형 파동포 대비] 미리 자리: 탱커는 시계 방향 쪽 칸, 힐러 · 딜러는 바깥 끝 칸 하나씩.', { s: '미리 자리', cast: '위장형 파동포', mv: IPOS }],
        ['[위장형 파동포] 대상은 T1 · T2(예시): 발밑 원이 보이면 시계 방향으로 달리기 시작.', { s: '출발', cast: '위장형 파동포', mk: ['T1', 'T2'], mkc: RED, mv: { T1: [I(115, 115), I(103, 115)], T2: [I(85, 115), I(85, 103)] } }, [cir(IPOS.T1, 3 * m, 'bad'), cir(IPOS.T2, 3 * m, 'bad')], '네 명이 같은 방향 · 같은 속도로 돌아야 앞사람 원을 밟지 않음.'],
        ['[위장형 파동포] 안쪽으로 붙어 계속 달림: 섬 옆 통로에서는 바깥 전투술 반원이 절반까지 닿음.', { s: '반 바퀴', cast: '위장형 파동포', dur: 2.6, mk: ['T1', 'T2'], mkc: RED, mv: { T1: [I(86.6, 114), I(86.6, 97)], T2: [I(86.6, 86), I(103, 86)] } }, [cir(IPOS.T1, 3 * m, 'bad', { chase: 'T1', lag: 0.3, trail: true }), cir(IPOS.T2, 3 * m, 'bad', { chase: 'T2', lag: 0.3, trail: true })]],
        ['[위장형 파동포] 한 바퀴 돌아 제자리: 원이 멈추면 원래 칸으로 들어감.', { s: '한 바퀴', dur: 2.6, mk: ['T1', 'T2'], mkc: GRN, mv: { T1: [I(86.6, 86), I(113.4, 86), I(115, 109)], T2: [I(113.4, 86), I(113.4, 114), I(91, 115)] } }],
        ['[위장형 파동포] 딜러나 힐러가 대상이면(예: D3): T1이 D3이 비운 끝 칸으로 비켜 줌.', { s: '비켜 주기', mk: ['D3'], mkc: RED, mv: { D3: [I(115, 115), I(97, 115)], T1: { to: [I(115, 115), I(115, 121)], dl: 0.45 }, T2: I(91, 115) } }, [cir(IPOS.D3, 3 * m, 'bad', { chase: 'D3', lag: 0.12 })]]
      ], { fresh: 1, walkIn: false, start: S(IPOS), kp: ['시계 방향 한 바퀴', '안 걸린 탱커는 끝 칸으로'], roles: { T1: '대상이 비운 칸으로', T2: '대상이 비운 칸으로', H1: '끝 칸', H2: '끝 칸', D3: '끝 칸', D4: '끝 칸' } }),

      C('공포의 구름 → 분산식 / 응축식 (앞과 반대)', 'Ghastly Gloom · Diffusive / Condensed', '공포의 구름', '공포의 구름은 십자 · 도넛 가운데 하나 · 도약파동포(7:58)와 함께 분산식 또는 응축식(8:08): 혼돈 전에 안 나온 쪽이 나옴 · 그림은 십자 + 응축식 · 7:48', [
        ['[공포의 구름] 십자: 탱커는 모퉁이 칸 귀퉁이, 나머지는 끝 칸에서 바깥으로 붙음.', { s: '십자', cast: '공포의 구름', form: { [CD]: '거신십자' }, mv: { T1: I(116.6, 116.6), H1: I(121, 116.6), D3: I(116.6, 121), T2: I(83.4, 116.6), H2: I(79, 116.6), D4: I(83.4, 121), D1: I(132, 118.6), D2: I(68, 81.4) }, bm: { 'C파티 T1': I(83.4, 83.4), 'C파티 H2': I(83.4, 79), 'C파티 D1': I(79, 83.4), 'A파티 T1': I(116.6, 83.4), 'A파티 H2': I(121, 83.4), 'A파티 D1': I(116.6, 79), [ST]: I(67, 78), [NM(ST, 1)]: I(133, 122) } }, [band(I(60, 100), I(140, 100), 30 * m, 'bad', { dl: 0.7 }), band(I(100, 60), I(100, 140), 30 * m, 'bad', { dl: 0.7 })]],
        ['[응축식 파동포] 탱커가 본체 쪽 맨 앞, 끝 칸 힐러가 모퉁이 칸으로: 비스듬히 한 줄.', { s: '한 줄', cast: '응축식 파동포', form: { [CD]: '거신응축' }, mk: ['T1', 'T2'], mkc: TBC, mv: { T1: I(110.7, 114), H1: I(114, 115.6), D3: I(114.8, 119.6), T2: I(89.3, 114), H2: I(86, 115.6), D4: I(85.2, 119.6), D1: I(127, 100), D2: I(73, 100) }, bm: { 'C파티 T1': I(89.3, 86), 'C파티 H2': I(85.4, 80.6), 'C파티 D1': I(86, 84.4), 'A파티 T1': I(110.7, 86), 'A파티 H2': I(114, 84.4), 'A파티 D1': I(114.6, 80.6), [ST]: I(68, 100), [NM(ST, 1)]: I(132, 100) } }, [[322.6, 37.4, 142.6, 217.4, 270, 90].map(a => ray(C0, a, 50 * m, 6 * m, 'safe', { c: GRN, dl: 0.75 }))]],
        ['[분산식 파동포] 앞에서 응축식이었다면 이쪽: 안쪽 셋은 크게 벌리고 바깥 딜러는 D1 자리로.', { s: '분산식이면', cast: '분산식 파동포', form: { [CD]: '거신분산' }, mv: { T1: I(106.4, 115), H1: I(121.5, 115.3), D3: I(115, 122), T2: I(93.6, 115), H2: I(78.5, 115.3), D4: I(85, 122), D1: I(133.6, 105.6), D2: I(66.4, 94.4) }, bm: { 'C파티 T1': I(93.6, 85), 'C파티 H2': I(85, 78), 'C파티 D1': I(78.5, 84.7), 'A파티 T1': I(106.4, 85), 'A파티 H2': I(121.5, 84.7), 'A파티 D1': I(115, 78) } }, [[[93.6, 85], [85, 78], [78.5, 84.7]].map(p => allQ(p, q => cir(q, 7 * m, 'bad', { dl: 0.7, clip: 1 })))]]
      ], { kp: ['혼돈 전에 안 나온 쪽', '응축 = 끝 칸 힐러가 모퉁이로'], roles: { T1: '응축 맨 앞', T2: '응축 맨 앞', H1: '모퉁이 칸으로', H2: '모퉁이 칸으로' } }),

      C('흩어지는 구름 → 범람 → 대범람 = 3페이즈로', 'Evaporation · Flood · Deluge', '흩어지는 구름', '작은 보스가 본체에 빨려 들어가며 그동안 넣은 피해를 옮김 · 그 전에 작은 보스의 어둠의 범람은 꼭 끊기 · 전체 피해 두 번 뒤 다시 마름모 판 · 8:28 · 8:32 · 8:49', [
        ['[어둠의 범람] 두 섬의 작은 보스가 함께 외움: 섬 탱커(그림은 A파티 T2 · C파티 T2 자리)가 끊음.', { s: '섬에서 끊기', cast: '어둠의 범람', by: ST, form: { [CD]: '거신' }, mv: IPOS, bm: { 'C파티 T1': I(85, 91), 'C파티 H2': I(85, 79), 'C파티 D1': I(79, 85), 'A파티 T1': I(109, 85), 'A파티 H2': I(121, 85), 'A파티 D1': I(115, 79) } }, [hold([U(AT2, I(131.6, 95), 5, TBC), U(CT2, I(68.4, 105), 5, TBC)], 99)]],
        ['[흩어지는 구름] 작은 보스 둘이 본체로 빨려 들어감: 섬에서 넣은 피해가 본체로 옮겨짐.', { s: '흡수', cast: '흩어지는 구름', by: ST, bm: { [ST]: I(97, 100), [NM(ST, 1)]: I(103, 100) } }, null, '양쪽 섬의 피해를 합쳐 본체 체력이 한꺼번에 줄어듦. 섬 여섯 명의 공격이 헛되지 않음.'],
        ['[어둠의 범람] 본체의 전체 피해: 끝나면 판이 다시 하나로 이어짐.', { s: '전체 피해', cast: '어둠의 범람', tint: DK }, [hold([[-100, -44], [-44, 100]].map(([a, b]) => band([-100, (a + b) / 2], [100, (a + b) / 2], b - a, 'shade', { c: '#ffffff', dl: 0.75 })), 99)]],
        ['[어둠의 대범람] 더 큰 전체 피해와 출혈: 북쪽 보스 쪽에 모여 경감을 모두 겹침.', { s: '대범람', cast: '어둠의 대범람', tint: DKX, nr: 1, mv: { T1: [-9, -62], T2: [9, -62], D1: [23, -52], D2: [-23, -52], H1: [15, -40], H2: [-15, -40], D3: [6, -30], D4: [-6, -30] },
          bm: S({ [CD]: I(100, 72) }, Object.fromEntries([[-52, -60], [-42, -48], [-54, -44], [52, -60], [42, -48], [54, -44], [44, -34], [-44, -34]].map((p, i) => [['C파티 T1', 'C파티 H2', 'C파티 D1', 'A파티 T1', 'A파티 H2', 'A파티 D1', AT2, CT2][i], p]))), mk: ['T1', 'T2', 'H1', 'H2'], mkc: SKY }]
      ], { gone: { [ST]: 2, [NM(ST, 1)]: 2 }, kp: ['섬의 범람 끊기', '대범람에 경감'], roles: { T1: '파티 경감', T2: '파티 경감', H1: '광역 치유', H2: '보호막', D1: '경감', D2: '경감', D3: '경감', D4: '경감' } })
    ] };

  /* =========================== 3페이즈 (다크 홀리 갈래) =========================== */
  BASED = DBASE; BY = CD; FACE = 180;
  const LP1 = c => ({ T1: [c[0] - 6, c[1] - 6], H1: [c[0] + 6, c[1] - 6], D1: [c[0] - 6, c[1] + 6], D3: [c[0] + 6, c[1] + 6] }), LP2 = c => ({ T2: [c[0] - 6, c[1] - 6], H2: [c[0] + 6, c[1] - 6], D2: [c[0] - 6, c[1] + 6], D4: [c[0] + 6, c[1] + 6] });
  const PH6 = { id: 'cod6', name: '3페이즈', color: '#c04868',
    wake: '다시 마름모 판. 1페이즈에 나오지 않은 갈래가 나옴. 여기는 다크 홀리 갈래를 그림(1페이즈가 다크 홀리였다면 여기서 연사식 갈래).',
    cards: [
      C('일제 사격 + 플레어 → 다크 홀리 = 네 명씩', 'Flare → Unholy Darkness', '다크 홀리', '음산한 포옹 두 번(9:03 · 9:11) → 일제 사격 도중에 플레어 시전 → 피격 직후 힐러 여섯에게 6m 4인 쉐어 · 파티마다 앞뒤로 두 무리 · 9:23 · 9:34 · 9:42', [
        ...VOLLEY(),
        ['[플레어] 사격이 끝나자마자 세 명이 모서리로: B파티 대상(예: D4)은 남쪽, 나머지는 보스 밑.', { s: '세 모서리', cast: '플레어', mk: ['D4'], mkc: ORA, mv: { D4: [0, 60], T1: [-9, -58], T2: [9, -58], D1: [-20, -56], D2: [20, -56], H1: [-14, -46], H2: [14, -46], D3: [0, -46] } }, [hold([U(PA, M(73.5, 76.3), 8, RED), U(PC, M(126.5, 76.3), 8, SKY)], 99), [[0, 60], M(73.5, 76.3), M(126.5, 76.3)].map(p => cir(p, 82, 'bad', { falloff: 0.2, dl: 0.75, clip: 1 }))]],
        ['[다크 홀리] H1 · H2에게 쉐어: 홀수 번호(T1 · H1 · D1 · D3)는 앞, 짝수 번호(T2 · H2 · D2 · D4)는 뒤.', { s: '앞뒤 네 명씩', cast: '다크 홀리', mk: ['H1', 'H2'], mkc: GRN, mv: S(LP1([0, -40]), LP2([0, 2])), bm: { [PA]: [-43, -40], [PC]: [43, -40] } }, [[[0, -40], [0, 2], [-43, -40], [-43, 2], [43, -40], [43, 2]].map(p => cir(p, 19.8, 'safe', { c: GRN })), U(NM(PA, 1), [-43, 2], 8, RED, { nl: 1 }), U(NM(PC, 1), [43, 2], 8, SKY, { nl: 1 })], 'A파티는 왼쪽 줄, C파티는 오른쪽 줄에서 똑같이 앞뒤로. 힐러가 여섯이라 원도 여섯.']
      ], { start: H1P, kp: ['플레어 = 세 모서리', '홀수 앞 · 짝수 뒤'], roles: { T1: '앞 무리', T2: '뒤 무리', H1: '앞 무리 쉐어', H2: '뒤 무리 쉐어', D1: '앞 무리', D2: '뒤 무리', D3: '앞 무리', D4: '뒤 무리' } }),

      C('어둠의 칼날 → 인~쟈 → 브레크쟈 = 눈 없는 쪽', 'Break IV', '브레크쟈', '이 갈래의 첫 칼날은 양손도 나옴(9:49) → 인에어로쟈 / 인데스쟈 저장(9:55) → 브레크쟈: 보스와 바깥 눈 둘이 함께 노려봄, 마주 보면 석화 · 10:14', [
        ['[어둠의 칼날] 양손이면 30m 밖으로: 남쪽 꼭짓점 쪽 좁은 곳에 모임.', { s: '양손', cast: '어둠의 칼날', form: { [CD]: '거신양' }, mv: { T1: [-14, 38], T2: [14, 38], D1: [0, 38], D2: [-7, 46], H1: [7, 46], H2: [0, 53], D3: [-24, 35], D4: [24, 35] } }, [cone(M(100, 63), 180, 180, 99, 'bad', { dl: 0.7 })]],
        ['[인데스쟈] 이번에는 어둠을 담음(예시): 다음 칼날 뒤가 데스쟈라고 외워 둠.', { s: '저장', cast: '인데스쟈', form: { [CD]: '거신어둠' }, mv: H1P }],
        ['[브레크쟈] 바깥에 눈 둘(예: 동쪽 · 남쪽): 보스와 두 눈을 모두 등질 수 있는 쪽을 찾음.', { s: '눈 확인', cast: '브레크쟈', mv: { T1: [-9, -30], T2: [9, -30], D1: [-20, -22], D2: [20, -22], H1: [-10, -14], H2: [10, -14], D3: [-4, -2], D4: [6, -2] } }, [hold([U(EY, M(131, 76.3), 9, EYC), U(NM(EY, 1), M(100, 108), 9, EYC, { nl: 1 })], 1)]],
        ['[브레크쟈] 눈 없는 서쪽(왼쪽)을 봄: 터지는 순간까지 고개를 돌리지 않음.', { s: '서쪽 보기', cast: '브레크쟈', pface: { '*': 270 } }, null, '석화되면 바로 이어지는 어둠의 칼날과 저장분을 피할 수 없음.']
      ], { kp: ['첫 칼날은 양손도 있음', '보스 · 눈 둘 모두 등지기'], roles: { H1: '석화 · 죽음의 선고 풀기', H2: '석화 · 죽음의 선고 풀기' }, fx: [['d', '석화', '브레크쟈', '', '움직일 수 없음']] }),

      C('어둠의 칼날 → 저장한 데스쟈 → 일제 사격', 'Blade → stored Death', '어둠의 칼날', '칼날(왼손 · 오른손만) → 저장분이 시전 없이 발동 → 끌림이 끝나기 전에 바깥 구름이 다시 나옴 · 10:26 · 10:28 · 10:41', [
        ['[어둠의 칼날] 서쪽 손이 바닥: 그 손 12m 안에서 넉백 방지를 켬.', { s: '손 옆 + 방지', cast: '어둠의 칼날', form: { [CD]: '거신서어둠' }, pface: { '*': null }, mv: { T1: [-40, -52], T2: [-50, -58], D1: [-34, -60], D2: [-60, -50], H1: [-44, -42], H2: [-54, -46], D3: [-32, -48], D4: [-66, -42] } }, [don(HL, 39.6, 200, 'bad', { dl: 0.6 })]],
        ['[흡인] 저장한 어둠이 바로 발동: 넉백 방지로 끌리지 않음. 6m 원이 가운데에 생김.', { s: '버티기', cast: '흡인', by: DO, form: { [CD]: '거신' }, kb: { from: CC, d: -49.5, who: [], resist: R8 } }, [hold(U(DO, CC, 6, DOC), 1), cir(CC, 19.8, 'warn')]],
        ['[데스쟈] 원이 터진 다음 6m 안으로 뛰어듦: 바깥 도넛이 뒤따름.', { s: '원 뒤 안쪽', cast: '데스쟈', by: DO, mv: DEATHIN }, [cir(CC, 19.8, 'bad'), don(CC, 19.8, 200, 'bad', { dl: 0.8 })]],
        ...VOLLEY()
      ], { kp: ['칼날 도중 넉백 방지', '안쪽에 있을 때 구름 순서 보기'], roles: { T1: '거리 유지', T2: '거리 유지', H1: '견고한 마법', H2: '견고한 마법', D3: '거리 유지 · 견고한 마법' } }),

      C('마지막 에어로쟈 / 데스쟈 → 전멸기', 'Final Aero / Death · Enrage', '어둠의 대범람', '마지막 음산한 포옹(10:52)을 처리하고 에어로쟈 / 데스쟈 한 번 더 · 11:19 어둠의 대범람이 끝나면 전멸 · 그 전에 처치', [
        ['[에어로쟈] 마지막 넉백: 넉백 방지가 돌아오지 않았으니 8m 원 밖에서 모서리를 등짐.', { s: '모서리 등지기', cast: '에어로쟈', mv: AEROMV }, [hold(U(WO, CC, 9, WOC), 1), cir(CC, 26.4, 'warn')]],
        ['[에어로쟈] 15m 밀려남: 데스쟈였다면 멀리서 끌려온 뒤 안쪽.', { s: '밀림', cast: '에어로쟈', by: WO, kb: { from: CC, d: 49.5, arrow: true, wall: false } }, [cir(CC, 26.4)]],
        ['[어둠의 대범람] 12초 시전 전멸기: 남은 힘을 모두 쏟아 끝냄.', { s: '전멸기', cast: '어둠의 대범람', tint: DKX, mv: H1P, tg: TGT(CD), mk: ['D1', 'D2', 'D3', 'D4'], mkc: RED }]
      ], { kp: ['11:19 전멸기', '마지막 넉백은 걸어서'], roles: { D1: '남은 화력', D2: '남은 화력', D3: '남은 화력', D4: '리미트 브레이크' } })
    ] };

  /* ---- 이어짐: 판(축척)이 바뀌는 카드에서 끊고, 같은 판끼리만 이음 ---- */
  const LINK = PH => { const runs = []; PH.forEach(ph => ph.cards.forEach((c, i) => { if (!i || c._new || !runs.length) runs.push([]); delete c._new; runs[runs.length - 1].push(c); })); runs.forEach(r => chain([{ cards: r }])); return PH; };

  const TILES2 = PH => { PH.forEach(ph => ph.cards.forEach((c, i) => { const f = { cod2: F, cod3: W, cod4: I, cod5: i < 2 ? E : I }[ph.id]; if (f) TILEWALK(c, f); })); return PH; };
  const SET = H.add({
    key: 'dtcod', raid: '멸 어둠의 구름 격투전', names: ['멸 어둠의 구름 격투전', '어둠의 구름 격투전', '멸 어둠의 구름'], en: ['the cloud of darkness (chaotic)', 'cloud of darkness (chaotic)'], lv: 100,
    BC: { [CD]: CDC, [ST]: STC, [AT]: ATC, [HD]: HDC, [TH]: THC, [CL]: CLC, [DO]: DOC, [WO]: WOC, [EY]: EYC, [PA]: RED, [PB]: ORA, [PC]: SKY },
    ov: { title: '한눈에 보는 멸 어둠의 구름 격투전', one: '24인 고난도 · 내 파티와 내 번호의 자리부터 외우기',
      lines: ['**1페이즈** = 손 모양 · 쟈 저장', '**2페이즈** = 섬 여섯 · 안쪽 열둘', '**혼돈** = 셋씩 자리 교환', '**3페이즈** = 남은 갈래 · 전멸기'],
      wipe: '안쪽 1인 탑 비움 · 11:19 전멸기',
      text: 'A · B · C파티 24명이 안쪽과 바깥으로 나뉘어 싸우는 고난도 연합 레이드입니다. 둥근 판에서 칼날을 두 번 피한 뒤 마름모 판으로 바뀌고, 연사식 파동포 갈래와 다크 홀리 갈래 가운데 하나가 나옵니다. 2페이즈는 A · C파티 여섯 명씩 바깥 섬에서 작은 보스를, 나머지 열두 명이 안쪽 타일에서 본체를 맡습니다. 다가오는 혼돈으로 자리가 바뀐 뒤 한 번 더 되풀이하고, 3페이즈에서 남은 갈래를 처리합니다.',
      flow: [['1페이즈', '손 · 사격', '쟈 저장', CDC], ['바깥 섬', '전투술 · 탑', '덩굴 · 도약', STC], ['안쪽 타일', '탑 · 구름', '선회식', '#4a80c8'], ['혼돈 뒤', '담당 교체', '위장형', '#b05a9a'], ['3페이즈', '남은 갈래', '브레크쟈', '#c04868']] },
    PH: WALK(TILES2(LINK([P0, PH1, PH2, PH3, PH4, PH5, PH6]))),
    GL: [
      ['바닥에 댄 손', '어디가 안전?', '그 손을 중심으로 12m 안. 두 손을 다 들면 30m 밖.'],
      ['얼굴 앞 · 아래 손', '어느 쪽으로?', '얼굴 앞이면 등 뒤에 손이 나와 앞으로 걷고, 아래면 앞에 나와 뒤로 걸음.'],
      ['인에어로쟈 · 인데스쟈', '언제 터져?', '바로 다음 어둠의 칼날이 끝난 뒤, 시전 막대 없이.'],
      ['12시 · 왼쪽', '어디 기준?', '바깥 섬은 판 바깥쪽을 12시로 봄. 서쪽 섬이면 왼쪽이 남쪽, 동쪽 섬이면 왼쪽이 북쪽.'],
      ['갱신', '무슨 뜻?', '옆 칸을 밟고 돌아와 내 칸의 시간을 처음부터 다시 세게 하는 것.'],
      ['시계 · 반시계', '누가 움직여?', '시계 = 북서 · 남동 조, 반시계 = 북동 · 남서 조. 탱커 → 힐러 → 딜러 순서.']
    ],
    EV: [
      ['cod0', 39, '어둠의 대범람', 'aoe', null, 2, 0], ['cod1', 105, '연사식 파동포', 'stack', null, 3, 2], ['cod1', 157, '플레어', 'big', null, 5, 1], ['cod1', 184, '어둠의 범람', 'aoe', null, 6, 0], ['cod1', 198, '어둠의 대범람', 'aoe', null, 6, 1],
      ['cod2', 217, '짙은 어둠의 영역', 'aoe', null, 2, 1], ['cod3', 240, '파동 폭발', 'big', null, 1, 1], ['cod3', 269, '파동의 저주', 'aoe', null, 2, 1], ['cod3', 340, '분산식 · 응축식 파동포', 'big', null, 4, 0], ['cod3', 372, '책살', 'tb', 'T1', 5, 4], ['cod3', 386, '다가오는 혼돈', 'aoe', null, 6, 1],
      ['cod5', 398, '파동의 저주', 'aoe', null, 0, 0], ['cod5', 419, '파동 폭발', 'big', null, 0, 3], ['cod5', 425, '짙은 어둠의 영역', 'aoe', null, 0, 4], ['cod5', 488, '응축식 · 분산식 파동포', 'big', null, 3, 1], ['cod5', 512, '어둠의 범람', 'aoe', null, 4, 2], ['cod5', 529, '어둠의 대범람', 'aoe', null, 4, 3],
      ['cod6', 574, '플레어', 'big', null, 0, 3], ['cod6', 582, '다크 홀리', 'stack', null, 0, 4], ['cod6', 679, '어둠의 대범람', 'aoe', null, 3, 2]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '콘텐츠 · 몹 · 기술 · 디버프 이름(번호로 맞춤) · 범위'],
      ['한국 공략 시트 · 멸 어둠의 구름 (인벤 팁과 노하우에 올라온 시트 셋)', 'https://www.inven.co.kr/board/ff14/4338', '한국 파티 자리 · 징 · 처리 순서 · 시각 · 안과 밖 담당'],
      ['공개 타임라인 · 트리거(cactbot) · cloud_of_darkness_chaotic', 'https://github.com/OverlayPlugin/cactbot/tree/main/ui/raidboss/data/07-dt/alliance', '기술 번호 · 시간 순서 · 두 갈래'],
      ['공개 모듈(BossmodReborn) · Ch01CloudOfDarkness', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 각도 · 판 모양 · 탑 자리'],
      ['영문 위키(consolegameswiki) · The Cloud of Darkness (Chaotic)', 'https://ffxiv.consolegameswiki.com/wiki/The_Cloud_of_Darkness_(Chaotic)', '기술 설명 · 2페이즈 규칙'],
      ['일본어 글 공략(Game8) · 滅 暗闇の雲激闘戦', 'https://game8.jp/ff14/', '일제 사격 순서 그림 · 안쪽 자리 그림']
    ],
    VID: [],
    audit: '멸 어둠의 구름 격투전 새로 씀(24인 고난도). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1010 · 어둠의 구름(BNpcName 13624) · 어둠에서 나타난 자(13625) · 아토모스(13626) · 영혼 손아귀(13627) · 어둠의 가시덤불(13628) · 어둠의 조각구름(13629) · 어둠 구체(13630) · 바람 구체(13631) · 마안(13632).'
      + ' 기술 9DFB~9E59 · A12D · A12E · A182 · A183 · A2C9~A2CB: 어둠의 칼날(손 12m 밖 150° · 양손 30m 180°) · 음산한 포옹 8 × 8m · 일제 사격식 파동포 45 × 8m · 연사식 파동포 50 × 6m · 데스쟈(15m 끌림 · 6m · 6m 밖) · 에어로쟈(8m · 15m 밀림) · 플레어(25m 부터 줄어듦) · 다크 홀리 6m · 어둠의 전투술 15m 180° · 저격식 22 × 5m · 난격식 3m · 파동 폭발 3m · 공포의 구름(십자 폭 30m · 도넛 21m 밖) · 저주식 25m 15° · 씨앗탄 5m · 응축식 50 × 6m · 분산식 7m / 5m · 도약파동포 23m 60° · 선회식 80 × 18m · 22.5° × 5 · 위장형 3m · 책살 4m.'
      + ' 자리는 한국 공략 시트의 배치(안쪽 네 조 · 섬 여섯 명 · 징 여덟)를 따랐고 좌표는 공개 모듈의 같은 배치 값으로 맞춤. 시각은 시트와 공개 타임라인이 같아 그대로 씀. 두 갈래는 1페이즈를 연사식, 3페이즈를 다크 홀리로 그렸고 실제로는 뒤바뀔 수 있음.'
      + ' 확인 못 함: 도약파동포 옆 부채꼴의 방향(정면에서 60°씩 옆으로 그림 · 모듈도 각도 확인 안 됨 표시) · 시작 판에서 보스 손의 정확한 자리(마름모 판의 손 자리를 그대로 씀) · 바깥 고리가 다시 열리는 정확한 시각 · 아토모스가 나오는 정확한 자리와 되풀이 간격 · 저주 6 · 36 · 96초가 몇 명씩 걸리는지 · 타일이 시간으로 깨지는 정확한 초(40초 남짓으로 적음) · 표식 대상과 손 · 탑 · 전투술 순서(모두 예시). 영상은 화면을 보지 않았고 글과 그림 자료만 씀.'
      + ' 그림 보정: 섬 카드와 안쪽 카드는 축척이 다름(1m = 4.5 / 3.1).'
      + ' 엔진 바람: 마름모 판과 깨지는 타일(시간에 따라 색이 변함) · 한 카드에 사람 말 24명 · 자리 바꾸기(순간이동) 연출 · 사람 뒤를 따라 솟는 손.'
  });
  // 징은 앞 카드 것이 뒤 카드로 저절로 이어지므로, 판(축척)이 다른 카드에 넘어온 옛 자리 징을 걷어 냄
  if (SET) SET.PH.forEach(ph => ph.cards.forEach((c, i) => { const f = { cod0: F, cod2: F, cod3: W, cod4: I, cod5: i < 2 ? E : I }[ph.id], ok = f ? MK2(f) : []; c.d = c.d.filter(o => !(o && o.m) || ok.some(q => q.m === o.m && q.xy[0] === o.xy[0] && q.xy[1] === o.xy[1])); }));
})();
