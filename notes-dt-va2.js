/* 산도리아: 두 번째 반향세계 (황금 연합 2 · 24인) 공략 자료
 * 이름은 한섭 게임 데이터(ffxiv-datamining-ko)의 번호로 맞춤 — 콘텐츠 1058 · 신의의 기린 14053 · 경외의 오메가 14230 · 공포의 알테마 14231 · 캄라나트 14043 · 엘드나슈 14086
 * 좌표: 가운데 [0,0] · 북쪽이 위(−y) · 반지름 / 반폭 100 · 각도 0°=북, 90°=동(시계 방향)
 * 경기장: 기린 = 둥근 판 29.5m(모래먼지 폭풍 때 25×30m 네모) · 비공정 = 동서 40m × 남북 47m · 캄라나트 = 둥근 판 29.5m → 둥근 판 20m + 다리 셋(폭 10m, 가운데에서 40m까지) · 엘드나슈 = 네모 반폭 24m(16m 칸 아홉). 보스마다 1m 크기가 다름.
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
    d.forEach((o, i) => { if (!o || o.z !== 'c' || o.nc || o.on || o.k === 'shade' || o.k === 'safe' || !o.xy) return;
      const over = rect ? Math.max(Math.abs(o.xy[0]) + o.r - rect[0], Math.abs(o.xy[1]) + o.r - rect[1]) : Math.hypot(o.xy[0], o.xy[1]) + o.r - 100;
      if (over <= 3) return; const n = Object.assign({}, o, { z: 'donut', r1: 0.5, r2: o.r, clip: 1 }); delete n.r; d[i] = n; }); })); return PH; };
  // 보스 몸을 뚫지 않고 돌아가는 길 · 발판 판에서는 다리를 밟는 길을 넣음 (CUT 뒤에 부름)
  const SEG = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], L = x * x + y * y, q = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / L)) : 0; return Math.hypot(p[0] - a[0] - x * q, p[1] - a[1] - y * q); };
  const BYP = (a, b, ob, ok) => {
    const clear = (p, q, o) => SEG(o.p, p, q) >= Math.min(o.r, Math.hypot(p[0] - o.p[0], p[1] - o.p[1]) - 0.5, Math.hypot(q[0] - o.p[0], q[1] - o.p[1]) - 0.5);
    const arc = (p, q, o) => { const A = v => Math.atan2(v[0] - o.p[0], -(v[1] - o.p[1])), a0 = A(p); let da = A(q) - a0; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const mk = d => { const n = Math.max(2, Math.ceil(Math.abs(d) / 0.7)); return Array.from({ length: n - 1 }, (_, i) => { const g = a0 + d * (i + 1) / n; return [o.p[0] + Math.sin(g) * (o.r * 1.1 + 1), o.p[1] - Math.cos(g) * (o.r * 1.1 + 1)]; }); };
      const one = mk(da); return one.every(ok) ? one : mk(da > 0 ? da - Math.PI * 2 : da + Math.PI * 2); };
    let w = [a, b];
    for (let it = 0; it < 6; it++) { let hit = 0; for (let j = 0; j + 1 < w.length && !hit; j++) { const o = ob.find(x => !clear(w[j], w[j + 1], x)); if (o) { w.splice(j + 1, 0, ...arc(w[j], w[j + 1], o)); hit = 1; } } if (!hit) break; }
    for (let j = 1; j < w.length - 1;) { if (ob.every(o => clear(w[j - 1], w[j + 1], o))) w.splice(j, 1); else j++; }
    return w.length > 2 && w.every(ok) ? w.slice(1).map(v => v.map(r1)) : b; };
  // 발판(둥근 판 · 다리) 위로만 걷는 길: 다리 양 끝을 이어 가장 짧은 길
  const ONP = pl => { const R = pl.filter(o => o.plat === 'round'), B = pl.filter(o => o.plat === 'path'); return p => R.some(o => Math.hypot(p[0] - o.xy[0], p[1] - o.xy[1]) <= o.r + 1) || B.some(o => SEG(p, o.from, o.to) <= o.w / 2 + 0.8); };
  const ISW = (a, b, pl) => { const R = pl.filter(o => o.plat === 'round'), B = pl.filter(o => o.plat === 'path'), on = ONP(pl);
    const see = (p, q) => { const n = Math.max(2, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); for (let i = 1; i < n; i++) if (!on([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n])) return false; return true; };
    if (!on(a) || !on(b) || see(a, b)) return b;
    const N = [a, b]; B.forEach(o => { const L = Math.hypot(o.to[0] - o.from[0], o.to[1] - o.from[1]), at = d => [o.from[0] + (o.to[0] - o.from[0]) * d / L, o.from[1] + (o.to[1] - o.from[1]) * d / L]; const rf = R.find(c => Math.hypot(c.xy[0] - o.from[0], c.xy[1] - o.from[1]) < 1), rt = R.find(c => Math.hypot(c.xy[0] - o.to[0], c.xy[1] - o.to[1]) < 1); N.push(at(rf ? rf.r - 2 : 0), at(rt ? L - rt.r + 2 : L)); });
    const D = N.map(() => 1e9), F = N.map(() => -1), done = N.map(() => 0); D[0] = 0;
    for (let k = 0; k < N.length; k++) { let u = -1; N.forEach((_, i) => { if (!done[i] && (u < 0 || D[i] < D[u])) u = i; }); if (u < 0 || D[u] > 1e8) break; done[u] = 1; N.forEach((p, i) => { if (!done[i] && see(N[u], p)) { const d = D[u] + Math.hypot(p[0] - N[u][0], p[1] - N[u][1]); if (d < D[i]) { D[i] = d; F[i] = u; } } }); }
    if (D[1] > 1e8) return b; const w = []; for (let i = 1; i > 0; i = F[i]) w.unshift(N[i].map(r1)); return w.length > 1 ? w : b; };
  const ILE = (a, b, pl, ob) => { const w = ISW(a, b, pl), W = Array.isArray(w[0]) ? w : [w], on = ONP(pl), out = []; let p = a; W.forEach(q => { const z = BYP(p, q, ob, on); out.push(...(Array.isArray(z[0]) ? z : [z])); p = q; }); return out.length > 1 ? out : b; };
  // 사람이 비키기 전에 서 있던(지나가던) 장판은 옮긴 뒤에 터지게 함
  const INZ = (z, p) => { if (z.z === 'c') return Math.hypot(p[0] - z.xy[0], p[1] - z.xy[1]) < z.r; if (z.z === 'donut') { const d = Math.hypot(p[0] - z.xy[0], p[1] - z.xy[1]); return d > z.r1 && d < z.r2; }
    if (z.z === 'cone') { const x = p[0] - z.xy[0], y = p[1] - z.xy[1], a = ((Math.atan2(x, -y) * 180 / Math.PI - z.dir) % 360 + 540) % 360 - 180; return Math.hypot(x, y) < z.len && Math.abs(a) < z.w / 2; }
    if (z.z === 'band' && Array.isArray(z.a) && Array.isArray(z.b)) return SEG(p, z.a, z.b) < z.w / 2; return false; };
  const WALK = PH => { PH.forEach(ph => ph.cards.forEach(c => { const us = {}, pos = Object.assign({}, c.start), A = c.d.find(o => o && o.arena), rect = A && A.arena === 'rect' ? [A.w, A.h] : null, pl = c.d.filter(o => o && o.plat);
    const ok = v => (rect ? Math.abs(v[0]) < rect[0] - 3 && Math.abs(v[1]) < rect[1] - 3 : Math.hypot(v[0], v[1]) < 95);
    c.d.forEach(o => { if (o && typeof o.b === 'string' && !us[o.b] && Array.isArray(o.xy) && o.r >= 7 && o.r < 25 && !/^연합/.test(o.b)) us[o.b] = { xy: o.xy, r: o.r, sq: o.sq || 0, gq: o.gq || 99 }; });
    if (c.walkIn === undefined) c.walkIn = 'avoid';
    c.seq.forEach((s, i) => { const n = i + 1, ob = [], plat = pl.length && pl.some(o => (o.sq || 0) <= n && n <= (o.gq || 99));
      Object.entries(us).forEach(([k, u]) => { const v = s.bm && s.bm[k], q = v && pt(v), leap = v && v.leap, w = u.xy; if (q) u.xy = q; if (u.sq <= n && n <= u.gq && !(plat && leap)) { ob.push({ p: u.xy, r: u.r + 4 }); if (!leap && u.xy !== w && !s.mvAfter) ob.push({ p: w, r: u.r + 1 }); } });
      const way = {};
      if (s.mv) { const m2 = {}; Object.entries(s.mv).forEach(([r, v]) => { const a = pos[r], b = pt(v); m2[r] = !a || !b || !Array.isArray(v) || Array.isArray(v[0]) ? v : plat ? ILE(a, v, pl, ob) : BYP(a, v, ob, ok); if (b) { pos[r] = b; if (a) { const w = [a].concat(Array.isArray(m2[r]) && Array.isArray(m2[r][0]) ? m2[r] : [b]); way[r] = w.slice(1).flatMap((q, j) => [0.05, 0.3, 0.6].map(k => [w[j][0] + (q[0] - w[j][0]) * k, w[j][1] + (q[1] - w[j][1]) * k])); } } }); s.mv = m2; }
      if (!s.kb) c.d.forEach(z => { if (z && z.sq === n && z.k === 'bad' && !z.env && !z.on && z.dl === undefined && Object.keys(way).some(r => !INZ(z, pos[r]) && way[r].some(p => INZ(z, p)))) z.dl = 0.5; });
      [].concat(s.kb || []).forEach(k => R8.filter(r => !k.who || k.who.includes(r)).forEach(r => { const p = pos[r]; if (!p) return; if (k.dir !== undefined) { pos[r] = P(k.dir, k.d, p); return; } const f = Array.isArray(k.from) ? k.from : k.xy || C0, l = Math.hypot(p[0] - f[0], p[1] - f[1]) || 1; pos[r] = [r1(p[0] + (p[0] - f[0]) / l * k.d), r1(p[1] + (p[1] - f[1]) / l * k.d)]; }));
    }); })); return PH; };
  let LAST = null, BY = null, FACE = null, BASED = () => [], BAT = {}, BOLD = null; // BAT = 앞 카드가 끝날 때 보스 · 몹이 서 있던 자리
  // 카드: S = [[글, 장면, [장판 · 줄 · 유닛]], …] → 글 한 줄 = 장면 하나
  const C = (h, en, cast, cap, S, o = {}) => {
    const start = o.start || LAST; if (o.top) S[S.length - 1][2] = [S[S.length - 1][2] || [], hold(o.top, 99)]; // top = 발판 위 바닥 표시(env): 맨 나중에 넣어야 발판과 겹쳐 깜박이지 않음
    const d = [...BASED(), ...(o.D || []).flat(3).map(v => Object.assign({}, v))], steps = [], seq = [], sw = {}, cur = Object.assign({}, start);
    if (BOLD !== BASED) { BAT = {}; BOLD = BASED; } d.forEach(v => { if (v && v.b && BAT[v.b]) v.xy = BAT[v.b]; });
    const BB = (d.find(v => v && v.b && v.look === undefined) || {}).b; // 보스 방향(face)은 사람 모양 보스에게 안 먹혀서 uface 로도 적음
    S.forEach(([t, q0, z], i) => { const q = Object.assign({ mk: [] }, q0), n = i + 1; steps.push(t);
      if (q.cast && q.by === undefined && BY) q.by = BY; if (q.by === null) delete q.by; if (q.face === undefined && FACE != null) q.face = FACE; if (q.sw) { sw[i] = q.sw; delete q.sw; } if (q.face === null) delete q.face; if (BB && q.face !== undefined) q.uface = Object.assign({ [BB]: q.face }, q.uface);
      Object.entries(q.mv || {}).forEach(([r, v]) => { const p = pt(v); if (p) cur[r] = p; });
      if (q.mk === 'all') q.mk = R8.slice();
      (z || []).flat(3).forEach(v => { const e = Object.assign({}, v), hh = e._h || 0; delete e._h; e.sq = n; if (hh !== 99) e.gq = n + hh + (hh ? 1 : 0); if (e.on && !e.xy) e.xy = cur[e.on]; if (e.wu) { e.a = cur[e.wu]; }
        if (n === 1 && e.k === 'shade') { delete e.sq; e.env = 1; } // 앞 카드에서 이어지는 구멍
        if (n === 1 && e.b && BAT[e.b]) { delete e.sq; const w = BAT[e.b]; if (Math.hypot(w[0] - e.xy[0], w[1] - e.xy[1]) > 2) { if (!(q.bm && q.bm[e.b])) q.bm = Object.assign({}, q.bm, { [e.b]: e.xy }); e.xy = w; } } // 앞 카드 끝에 있던 몹은 그 자리에서 이어 움직임
        d.push(e); });
      [].concat(q.kb || []).forEach(KB => (KB.who || Object.keys(cur)).forEach(r => { let u; if (KB.dir !== undefined) u = P(KB.dir, 1); else { const f = Array.isArray(KB.from) ? KB.from : KB.xy || C0; const dx = cur[r][0] - f[0], dy = cur[r][1] - f[1], L = Math.hypot(dx, dy) || 1; u = [dx / L, dy / L]; } cur[r] = [r1(cur[r][0] + u[0] * KB.d), r1(cur[r][1] + u[1] * KB.d)]; }));
      seq.push(q); });
    BAT = {}; d.forEach(v => { if (!v || !v.b || v.gq <= S.length) return; delete v.gq; let p = v.xy; seq.forEach(q => { const w = q.bm && q.bm[v.b] && pt(q.bm[v.b]); if (w) p = w; }); if (v.look === undefined || v.sq) BAT[v.b] = p; });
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
  const JK = '삐죽귀 잭', OG = '오크 격투가', GN = '맹독손 그나드가드', KR = '신의의 기린', ARM = '창조된 거대 팔', ARC = '조각된 거대 팔', SEI = '여명의 청룡', GEN = '달의 현무', SUZ = '태양의 주작', BYA = '황혼의 백호', FB = '주작 불덩이', ALX = '알샤알',
    DET = '탐지기', UL = '공포의 알테마', OM = '경외의 오메가', EO = '에너지 구체', MS = '마나 반사판', SHIP = '적 비공정', KKN = '크라켄', ALK2 = '알키오네우스', ASC = '거인 수도승', BAN = '밴시', KM = '캄라나트', EST = '서블라임 에스톡', CRY = '속성 크리스탈', EL = '엘드나슈', FLM = '맴도는 불꽃', LEV = '맴도는 번개', WIN = '맴도는 바람', PRI = '크리스탈 감옥';
  const TRC = '#7a8a5a', KRC = '#d07030', ULC = '#5a6a8a', OMC = '#8a90a0', KMC = '#d8b050', ELC = '#40a0a0';

  /* ---------- 1. 준비 · 산도리아 · 론폴 ---------- */
  BASED = () => []; BY = JK; FACE = null;
  const m0 = v => r1(v * 4);
  const A1 = { id: 'va2a', name: '준비 · 추천 징 · 론폴', color: TRC,
    wake: '24인 연합 레이드. 연합 셋(A · B · C)이 보스 넷을 차례로 지나감 · 그림의 여덟 명은 내 연합.',
    cards: [
      C('준비 · 추천 징 · 기본 자리', 'Waymarks · Default spots', '', '연합 셋(A · B · C)이 함께 싸움 · 그림의 여덟 명은 내 연합(A로 봄) · 연합마다 탱커 1 · 힐러 2 · 딜러 5라서 그림의 T2는 이웃 연합 탱커로 봄 · 징은 예시', [
        ['[추천 징] A 북 · B 동 · C 남 · D 서 · 1~4 사이(예시): 안전한 쪽을 부를 때 씀.', { s: '징 찍기', mv: RG(C0, 58) }],
        ['[기본 자리] 남쪽에 연합끼리 모여 출발: 강한 한 방을 받는 보스가 많아 탱커 셋이 모두 경감을 준비.', { s: '기본 자리', mv: GP([0, 34], 14, 14) }, [ALU('B', [-54, 44]), ALU('C', [54, 44])]]
      ], { start: RG(C0, 74), D: RMK, kp: ['연합마다 한 무리', '탱커 셋 모두 경감 준비'], roles: { T1: '보스를 북쪽에서 잡음', T2: '이웃 연합 탱커' } }),

      C('산도리아 · 론폴: 오크 격투가 → 삐죽귀 잭', 'San d\'Oria · Ronfaure', '흙구름', '오크 격투가의 전투의 춤은 둘레 30m 전체라 치유로 버팀 · 삐죽귀 잭의 흙구름은 앞 120도 10m · 작은 짐승까지 한곳에 모아 광역으로 잡음 · 자리는 예시', [
        ['[전투의 춤] 오크 격투가 무리를 모음: 넓은 둘레 피해라 피하지 말고 치유.', { s: '모아 잡기', cast: '전투의 춤', by: OG, tint: FLASH, uface: { [OG]: 'T1', [GN]: 'T1' }, mv: { T1: [0, -46], T2: [34, -38], D1: [-26, 16], D2: [26, 18], H1: [-40, 50], H2: [40, 52], D3: [-12, 40], D4: [14, 42] }, tg: TGT(OG) }, [U(OG, [-14, -16], 10, '#6a8a40'), U(GN, [16, -14], 10, '#8a6a40')]],
        ['[흙구름] 삐죽귀 잭 앞 120도 부채꼴: 옆이나 등 뒤로.', { s: '앞 부채꼴', cast: '흙구름', by: JK, uface: { [JK]: 'T1' }, mv: { T1: [-8, -54], T2: [36, -20] }, tg: TGT(JK) }, [U(JK, [0, -12], 9, '#a08060'), cone([0, -12], 350, 120, m0(10), 'warn')]]
      ], { kp: ['부채꼴은 옆 · 뒤'], roles: { T1: '쫄을 모음', H1: '광역 치유', H2: '광역 치유' } })
    ] };

  /* ---------- 2. 신의의 기린 (둥근 판 29.5m) ---------- */
  const m1 = v => r1(v * 100 / 29.5);
  const EDGE = c => Object.assign(don(C0, 97, 104, 'bad', { c, clip: 0 }), { env: 1 });
  BASED = () => [EDGE('#d0a060'), U(KR, C0, 15, KRC)]; BY = KR; FACE = 'T1';
  const HK = { T1: [0, -40], T2: [32, -32], D1: [-28, 24], D2: [28, 24], H1: [-34, 52], H2: [34, 52], D3: [-12, 58], D4: [12, 58] };
  const ARMS = h => [hold(U(ARM, [-74, 0], 12, '#d0b080', { look: 180 }), h), hold(U(ARM + '#2', [74, 0], 12, '#d0b080', { nl: 1, look: 180 }), h)];
  const MID = LS([[-8, -24], [8, -24], [-8, 38], [8, 38], [-8, 24], [8, 24], [-8, 52], [8, 52]]), SIDE = LS([[-43, -24], [43, -24], [-43, 26], [43, 26], [-43, 0], [43, 0], [-43, 50], [43, 50]]);
  const SMITE = () => [vert(m1(-22), m1(32)), vert(m1(22), m1(32))];
  const NK = [0, -66];
  const WALLS = [0, 45, 90, 135, 180, 225, 270, 315].map(a => Object.assign(band(P(a - 10, 93), P(a + 10, 93), 6, 'buf', { c: '#c8b890', clip: 0 }), { env: 1 }));
  const TH = v => r1(v);
  const A2 = { id: 'va2b', name: '신의의 기린', color: KRC,
    wake: '몸짓이 먼저, 이어지는 큰 팔이 그다음. 보스의 첫 장판이 끝나면 곧바로 팔 차례가 오니 늘 두 수 앞을 봄.',
    cards: [
      C('스톤가 IV(전체) → 거대 팔 창조 → 양손 강타(남북)', 'Stonega IV · Wrought Arms · Synchronized Strike', '양손 강타', '거대 팔 창조 = 동쪽과 서쪽에 때릴 수 없는 큰 팔 → 기린이 양손 강타로 가운데 줄 둘(폭 10m씩)을 치면, 줄로 이어진 두 팔이 양옆 32m씩을 침(양손 치명타) → 옆에서 피하고 바로 가운데로', [
        ['[스톤가 IV] 전체 피해: 광역 치유.', { s: '전체', cast: '스톤가 IV', tint: FLASH, mv: HK, tg: TGT(KR) }],
        ['[징계] 어그로 탱커에게 강한 한 방: T1 경감.', { s: '탱커 강타', cast: '징계', mk: ['T1'], mkc: RED }],
        ['[양손 강타] 양옆에 큰 팔이 나타나고 가운데 세로로 줄 둘: 가운데를 비우고 옆으로.', { s: '옆으로', cast: '양손 강타', face: 180, mv: SIDE }, [ARMS(1), vert(m1(-5), m1(10)), vert(m1(5), m1(10))]],
        ['[양손 치명타] 바로 이어 두 팔이 양옆을 침: 방금 터진 가운데로.', { s: '가운데로', cast: '양손 치명타', by: ARM, face: 180, tint: FLASH, mv: MID }, [SMITE()]]
      ], { start: { T1: [0, 44], T2: [18, 50], D1: [-18, 54], D2: [18, 66], H1: [-28, 72], H2: [30, 78], D3: [-8, 76], D4: [8, 78] }, kp: ['옆 → 가운데'], roles: { T1: '징계 경감', H1: '광역 치유', H2: '광역 치유' } }),

      C('동쪽을 본 양손 강타 → 진홍 수수께끼(앞 · 뒤)', 'Synchronized Strike (east) · Crimson Riddle', '진홍 수수께끼', '두 번째 양손 강타는 동쪽을 보고 가로로 침 → 팔은 그대로 남북으로 치니, 남쪽이나 북쪽 끝의 가운데에 서면 둘 다 안 맞음 · 진홍 수수께끼 = 입에 불이면 앞 절반, 꼬리가 빛나면 뒤 절반(장판이 늦게 보임) · 순서는 예시', [
        ['[양손 강타] 동쪽을 보고 가로 줄 둘: 남쪽 끝 가운데 세로줄에 섬.', { s: '남쪽 가운데', cast: '양손 강타', face: 90, mv: LS([[-7, 42], [7, 42], [-7, 66], [7, 66], [-7, 54], [7, 54], [-7, 78], [7, 78]]) }, [ARMS(1), hori(m1(-5), m1(10)), hori(m1(5), m1(10))]],
        ['[양손 치명타] 팔은 여전히 남북으로: 가운데 세로줄이면 움직이지 않아도 됨.', { s: '그대로', cast: '양손 치명타', by: ARM, face: 90, tint: FLASH }, [SMITE()]],
        ['[진홍 수수께끼] 입에 불을 머금음 = 앞 절반: 등 뒤로.', { s: '입 = 앞', cast: '진홍 수수께끼', face: 0, tint: FIRE, form: { [KR]: '입' }, mv: GP([0, 32], 14, 14) }, [cone(C0, 0, 180, 97)]],
        ['[진홍 수수께끼] 이어서 꼬리가 빛남 = 뒤 절반: 몸을 지나 앞으로.', { s: '꼬리 = 뒤', cast: '진홍 수수께끼', face: 0, tint: FIRE, form: { [KR]: '꼬리' }, mv: GP([0, -32], 14, 14) }, [cone(C0, 180, 180, 97)]]
      ], { kp: ['끝의 가운데는 둘 다 안전', '입 = 앞 · 꼬리 = 뒤'] }),

      C('사신 소환 ① 청룡 = 도는 쪽의 반대편', 'Summon Shijin · Dawnbound Seiryu', '청룡 회전', '사신 소환은 넷 가운데 하나가 나옴 → 청룡이면 판 끝에서 폭 18m 직선, 곧바로 화살표가 도는 쪽으로 90도를 휩쓺 → 화살표가 가지 않는 쪽으로 · 두 번째는 이중 마술(퀘이크 발밑 원 + 스톤가 III 산개)이 겹침 · 자리는 예시', [
        ['[청룡 회전] 청룡이 북동쪽 끝에 자리 잡음: 도는 화살표의 반대쪽인 남동쪽으로.', { s: '화살표 읽기', cast: '청룡 회전', by: SEI, face: 180, bm: { [KR]: NK }, mv: GP([42, 40], 13, 13) }, [hold(U(SEI, P(45, 90), 14, '#40a0c0'), 1), band(P(45, 90), P(225, 97), m1(18), 'warn'), arr(P(255, 30), P(290, 66), 8, SKY)]],
        ['[청룡 회전] 직선에 이어 도는 쪽 90도를 휩쓺: 반대쪽이면 안전.', { s: '휩쓸기', cast: '청룡 회전', by: SEI, face: 180, tint: WTR }, [band(P(45, 90), P(225, 97), m1(18)), cone(P(45, 90), 270, 90, 190)]],
        ['[이중 마술] 두 번째는 북서쪽(예시): 발밑 퀘이크를 두고 남서쪽으로 벌려 서기.', { s: '두고 옮기기', cast: '이중 마술', face: 180, mv: { T1: [-36, 14], T2: [-22, 26], D1: [-48, 22], H1: [-36, 28], D2: [-24, 39], D3: [-78, 10], D4: [0, 80], H2: [-46, 62] } }, [hold(U(SEI + '#2', P(315, 90), 14, '#40a0c0'), 1), arr(P(105, 30), P(70, 66), 8, SKY), [[54, 28], [32, 62]].map(p => cir(p, m1(6)))]],
        ['[청룡 회전] 반대쪽에서 휩쓸기가 지나감: 스톤가 III 산개까지 벌린 채 버팀.', { s: '휩쓸기 + 산개', cast: '청룡 회전', by: SEI + '#2', face: 180, mk: ['H2', 'D3', 'D4'], mkc: YEL, tint: WTR }, [band(P(315, 90), P(135, 97), m1(18)), cone(P(315, 90), 90, 90, 190), ['H2', 'D3', 'D4'].map(r => on(r, m1(6)))]]
      ], { start: GP([0, -32], 14, 14), kp: ['도는 쪽의 반대편', '산개는 서로 6m 밖'] }),

      C('사신 소환 ② 현무 = 물줄기 두 묶음 → 붙었다 안으로', 'Moonbound Genbu', '치솟는 물줄기', '대지 가르기 = 전체 피해 + 바닥에 꺾인 푸른 금 두 줄 → 한 금에서 9m 물줄기 여럿이 먼저 솟고 약 5초 뒤 다른 금에서 솟음 → 먼저 솟은 금 쪽으로 옮김 · 이어서 현무 진격(12m 원) 바로 밖에서 기다렸다가 안으로(맴도는 물줄기 = 바깥 전부) · 금 자리는 예시', [
        ['[대지 가르기] 전체 피해와 함께 푸른 금 두 줄: 물이 끓는 금을 찾아 반대쪽 금으로.', { s: '금 둘', cast: '대지 가르기', by: GEN, face: 180, bm: { [KR]: NK }, tint: WTR, mv: GP([32, 14], 11, 13) }, [hold(U(GEN, [0, 70], 14, '#5080a0'), 99), [[[-72, -36], [-36, -4]], [[-36, -4], [-46, 48]], [[68, -36], [38, 6]], [[38, 6], [46, 54]]].map(([a, b]) => hold(band(a, b, 4, 'buf', { c: WAT }), 2))]],
        ['[치솟는 물줄기] 서쪽 금에서 9m 물줄기: 동쪽 금 위면 안전.', { s: '첫 금', cast: '치솟는 물줄기', by: null, face: 180, tint: WTR }, [[[-72, -36], [-38, -4], [-46, 48]].map(p => cir(p, m1(9)))]],
        ['[치솟는 물줄기] 곧 동쪽 금 차례: 방금 솟은 서쪽 금으로 옮김.', { s: '둘째 금', cast: '치솟는 물줄기', by: null, face: 180, tint: WTR, mv: GP([-36, 6], 12, 13) }, [[[68, -36], [38, 6], [46, 54]].map(p => cir(p, m1(9)))]],
        ['[현무 진격] 12m 원으로 뛰어듦: 원 바로 밖에서 기다림.', { s: '바로 밖', cast: '현무 진격', by: GEN, face: 180, bm: { [GEN]: { to: C0, leap: 1 } }, mv: LS([[-46, -12], [46, -12], [-34, 34], [34, 34], [-47, 9], [47, 9], [-13, 46], [13, 46]]) }, [cir(C0, m1(12)), arr([0, 66], [0, 16], 7, SKY)]],
        ['[맴도는 물줄기] 바깥 전부가 물에 잠김: 곧바로 현무 곁으로.', { s: '안으로', cast: '맴도는 물줄기', by: GEN, face: 180, tint: WTR, mv: RG(C0, 27) }, [don(C0, m1(12), 97)]]
      ], { start: GP([0, -32], 14, 14), kp: ['먼저 솟은 금으로', '원 밖 → 안'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('사신 소환 ③ 주작 = 불덩이가 적은 쪽', 'Sunbound Suzaku', '주작 비상', '판이 반폭 20m 네모로 좁아짐 → 불티가 깔린 자리의 번짐불은 커져서 15m 원으로 터지고, 같은 때 주작이 폭 20m 직선으로 날아 지나감 → 첫 번째는 불덩이 둘의 반대쪽 구석, 두 번째는 불덩이 다섯이 비운 한 칸 → 이어서 스톤가 III 산개 · 자리는 예시', [
        ['[번짐불] 동쪽에 불덩이 둘과 주작: 불덩이 반대쪽이면서 주작 앞을 비킨 구석으로.', { s: '빈 구석', cast: '번짐불', by: FB, face: 180, bm: { [KR]: [0, -84] }, mv: GP([-38, 51], 11, 11) }, [[[58, -44], [58, 44]].map((p, i) => hold(U(NM(FB, i), p, 8, '#ff8040', i ? { nl: 1 } : {}), 0)), [[58, -44], [58, 44]].map(p => cir(p, m1(3) + 8, 'warn')), hold(U(SUZ, [92, 0], 13, '#e05040', { out: 'fade' }), 1), arr([76, 0], [-20, 0], 9, ORA)]],
        ['[주작 비상] 불덩이가 15m로 커져 터지고 가운데를 날아 지나감: 구석이면 안전.', { s: '터짐 + 직선', cast: '주작 비상', by: null, face: 180, bm: { [SUZ]: [-92, 0] }, tint: FIRE }, [[[58, -44], [58, 44]].map(p => cir(p, m1(15))), hori(0, m1(20))]],
        ['[주작 비상] 두 번째는 불덩이 다섯: 두 변과 구석이 막히니 비어 있는 남서쪽으로.', { s: '다섯 + 직선', cast: '주작 비상', by: null, face: 180, tint: FIRE, mv: LS([[-42, 2], [-54, 8], [-42, 28], [-54, 34], [-42, 15], [-54, 21], [-42, 41], [-54, 47]]) }, [[[-58, -58], [0, -58], [58, -58], [58, 0], [58, 58]].map(p => cir(p, m1(15))), vert(0, m1(20))]],
        ['[스톤가 III] 몇 초 뒤 여러 명에게 6m 산개: 넓어진 판에서 벌림.', { s: '산개', cast: '스톤가 III', face: 180, mk: ['H2', 'D3', 'D4'], mkc: YEL, mv: { T1: [0, -18], T2: [18, -6], D1: [-18, -4], D2: [12, 14], H1: [-10, 14], D3: [-54, 6], D4: [54, 6], H2: [2, 56] } }, [['H2', 'D3', 'D4'].map(r => on(r, m1(6)))]]
      ], { start: GP([0, -32], 14, 14), D: [COMP([[-68, -68, 68, 68]], 'bad', { sq: 1, gq: 3, c: '#ff7030' })], kp: ['불덩이가 적은 쪽', '직선 뒤 산개'] }),

      C('사신 소환 ④ 백호 = 붙은 벽 곁으로', 'Duskbound Byakko', '백호 약동', '둘레가 위험해지고 벽 여덟이 섬 → 백호가 벽에 붙으면 맞은편 벽까지 폭 12m로 뛰고(백호 약동), 내려앉은 벽에서 20m 원(예리한 송곳니) → 백호가 붙은 벽 곁에서 직선만 비킴 · 네 번 · 뒤로 갈수록 발밑 퀘이크 10m가 겹침 · 벽 순서는 예시', [
        ['[백호 약동] 백호가 북서쪽 벽에 붙음: 그 벽 가까이에서 직선이 지나갈 길을 비킴.', { s: '벽 곁으로', cast: '백호 약동', by: BYA, face: 180, bm: { [KR]: C0 }, mv: GP([-61, 4], 11, 12) }, [hold(U(BYA, P(315, 86), 13, '#e0e0f0'), 99), arr(P(315, 70), P(135, 60), 9, ORA)]],
        ['[백호 약동] 판을 가로질러 맞은편 벽으로: 옆에 있으면 안전.', { s: '가로지르기', cast: '백호 약동', by: null, face: 180, bm: { [BYA]: { to: P(135, 86), leap: 1 } }, tint: FLASH }, [band(P(315, 91), P(135, 91), m1(12))]],
        ['[예리한 송곳니] 내려앉은 벽 앞 20m 원: 처음 벽 쪽이면 닿지 않음.', { s: '착지 원', cast: '예리한 송곳니', by: BYA, face: 180, tint: FLASH }, [cir(P(135, 86), m1(20))]],
        ['[퀘이크] 다음 벽은 동쪽(예시) + 발밑 10m 원: 원을 두고 백호가 붙은 벽 곁으로 옮김.', { s: '발밑 원 + 다음 벽', cast: '퀘이크', face: 180, bm: { [BYA]: { to: [86, 0], leap: 1 } }, mv: LS([[34, 38], [46, 38], [34, 50], [46, 50], [58, 38], [70, 38], [58, 50], [22, 46]]) }, [[[-62, 4], [6, -58]].map(p => cir(p, m1(10))), arr([70, 0], [-50, 0], 9, ORA)]],
        ['[백호 약동] 다시 가로지르고 서쪽에 20m 원: 원을 피하느라 직선에 들어가지 않게.', { s: '직선 + 원', cast: '백호 약동', by: null, face: 180, bm: { [BYA]: { to: [-86, 0], leap: 1 } }, tint: FLASH }, [band([91, 0], [-91, 0], m1(12)), cir([-86, 0], m1(20))]]
      ], { start: GP([0, 32], 14, 14), D: [WALLS, don(C0, m1(27), 98, 'bad', { c: '#e09040', sq: 1, dl: 0.5 })], kp: ['백호가 붙은 벽 곁', '직선 폭 12m 밖'] }),

      C('회전 주먹(밖 → 안) · 오른손 / 왼손 강타(반대편)', 'Wringer · Striking Right/Left', '회전 주먹', '사신이 물러난 뒤 다시 거대 팔 창조 · 회전 주먹 = 기린 둘레 14m → 팔이 그 바깥 전부(치명적 회전) · 오른손 / 왼손 강타 = 기린 옆 10m 원 → 줄로 이어진 그쪽 팔이 30m 원(치명타) → 줄이 이어진 팔의 반대편 멀리로 · 손은 예시', [
        ['[회전 주먹] 기린 둘레 14m 원: 원 바로 밖으로.', { s: '밖으로', cast: '회전 주먹', face: 180, mv: RG(C0, 57, 22.5) }, [ARMS(3), cir(C0, m1(14))]],
        ['[치명적 회전] 두 팔이 바깥을 쓸어버림: 바로 기린 곁으로.', { s: '안으로', cast: '치명적 회전', by: ARM, face: 180, tint: FLASH, mv: RG(C0, 30, 22.5) }, [don(C0, m1(14), 97)]],
        ['[왼손 강타] 기린 왼쪽(동쪽)에 10m 원, 동쪽 팔에 줄: 서쪽 멀리로.', { s: '반대편으로', cast: '왼손 강타', face: 180, mv: LS([[-36, -52], [-36, 52], [-50, 42], [-62, 42], [-50, -42], [-62, -42], [-50, 54], [-50, -54]]) }, [cir([27, 0], m1(10)), te(KR, ARM + '#2', C0, [74, 0], ORA)]],
        ['[왼손 치명타] 동쪽 팔이 30m 원으로 내려침: 서쪽 끝이면 닿지 않음.', { s: '큰 원', cast: '왼손 치명타', by: ARM + '#2', face: 180, tint: FLASH }, [cir([74, 0], m1(30))]]
      ], { start: LS([[-43, -24], [43, -24], [-43, 26], [43, 26], [-43, 0], [43, 0], [-43, 50], [43, 50]]), kp: ['밖 → 안', '줄이 이어진 팔의 반대편'] }),

      C('연계 공격 = 보스 둘 + 팔 둘을 한 박자씩 겹쳐서', 'Sequence combinations', '회전 연계 공격', '연계 공격(양손 · 회전 · 오른손 · 왼손)은 기린이 장판 둘을 차례로 보여 줌 → 보스 첫째 → 보스 둘째 + 팔 첫째 → 팔 둘째 순서로 터짐 → 첫 장판을 피한 뒤 「첫 팔 + 둘째 장판」이 함께 비는 자리를 찾음 · 짝은 예시(회전 + 양손)', [
        ['[회전 연계 공격] 먼저 14m 원, 다음 가운데 줄 둘을 보여 줌: 첫 원 밖으로.', { s: '첫째: 원', cast: '회전 연계 공격', face: 180, mv: LS([[-54, -24], [54, -24], [-54, 24], [54, 24], [-56, -8], [56, -8], [-56, 8], [56, 8]]) }, [ARMS(2), cir(C0, m1(14)), vert(m1(-5), m1(10), 'warn'), vert(m1(5), m1(10), 'warn')]],
        ['[치명적 회전 + 양손 강타] 바깥 전부와 가운데 줄이 함께: 14m 안쪽의 동서 끝에만 자리가 있음.', { s: '둘이 함께', cast: '치명적 회전', by: ARM, face: 180, tint: FLASH, mv: LS([[-38.5, -20], [38.5, -20], [-38.5, 20], [38.5, 20], [-41, -6.6], [41, -6.6], [-41, 6.6], [41, 6.6]]) }, [don(C0, m1(14), 97), vert(m1(-5), m1(10)), vert(m1(5), m1(10))]],
        ['[양손 치명타] 마지막은 팔의 양옆: 방금 줄이 지나간 가운데로.', { s: '셋째: 양옆', cast: '양손 치명타', by: ARM, face: 180, tint: FLASH, mv: MID }, [SMITE()]]
      ], { kp: ['보스가 보여 준 차례를 외움', '팔은 한 박자 늦게'] })
    ] };
  // 모래먼지 폭풍: 25 × 30m 네모 (가운데는 원래보다 5m 남쪽)
  const mg = v => r1(v * 100 / 15);
  BASED = () => [{ arena: 'rect', w: 83.3, h: 100, rail: false }]; BY = KR; FACE = null;
  A2.cards.push(
      C('모래먼지 폭풍 → 치명적 구속(탱커 탑 넷) → 획린', 'Mighty Grip · Deadly Hold · Kirin Captivator', '치명적 구속', '판이 25 × 30m 네모로 좁아지고 기린은 때릴 수 없음 → 탑 넷: 알샤알이 하나, 세 연합 탱커가 하나씩 들어가 버팀(다른 사람은 들어가지 않음) → 거대 팔 둘이 때릴 수 있게 됨 → 30초 시전 획린이 끝나기 전에 둘 다 부숨 · 못 부수면 전멸 · 팔 자리는 예시', [
        ['[모래먼지 폭풍] 둘레가 모두 위험해짐: 좁아진 판 안쪽으로 모임.', { s: '안쪽으로', cast: '모래먼지 폭풍', tint: { c: '#d0b070', a: 0.25 }, mv: GP([0, 20], 14, 14) }, [U(KR, [0, -122], 15, KRC)]],
        ['[치명적 구속] 탑 넷: 탱커 셋이 하나씩, 나머지 하나는 알샤알 · 다른 사람은 가운데.', { s: '탱커 탑 넷', cast: '치명적 구속', by: ARC, mk: ['T1', 'T2'], mkc: RED, mv: { T1: [mg(-8), mg(-4)], T2: [mg(8), mg(-4)], D1: [-10, -6], D2: [10, -6], D3: [-10, 8], D4: [10, 8], H1: [-10, 22], H2: [10, 22] } }, [hold(U(ARC, [-34, -74], 14, '#e0b070'), 2), hold(U(ARC + '#2', [34, -74], 14, '#e0b070', { nl: 1 }), 2), [[-8, -4], [8, -4], [-8, 4], [8, 4]].map(([x, y]) => cir([mg(x), mg(y)], mg(3), 'safe', { c: ORA })), ALK('C', [mg(-8), mg(4)]), U(ALX, [mg(8), mg(4)], 6, '#c0a0e0')]],
        ['[충격파] 전체 피해가 되풀이됨: 연합을 둘로 나눠 팔 둘을 고르게 때림.', { s: '팔 둘 딜', cast: '충격파', by: null, tint: FLASH, mv: { T1: [-54, -52], T2: [54, -52], D1: [-34, -50], D2: [34, -50], D3: [-30, -20], D4: [30, -20], H1: [-14, 10], H2: [14, 10] }, tg: { T1: ARC, D1: ARC, D3: ARC, H1: ARC, T2: ARC + '#2', D2: ARC + '#2', D4: ARC + '#2', H2: ARC + '#2' } }, [ALU('B', [-46, 34], 12), ALU('C', [46, 34], 12)]],
        ['[획린] 30초 시전이 끝나기 전에 팔 둘을 모두 부숨: 하나라도 남으면 전멸.', { s: '30초 안에', cast: '획린', by: ARC, tint: { c: '#c04060', a: 0.25 }, tg: TGT(ARC + '#2') }]
      ], { start: LS([[-8, -24], [8, -24], [-8, 38], [8, 38], [-8, 24], [8, 24], [-8, 52], [8, 52]]), kp: ['탑은 탱커만', '팔 둘을 30초 안에'], roles: { T1: '탑 · 경감', T2: '탑 · 경감', H1: '광역 치유 이어 쓰기', H2: '보호막' }, fx: [['b', '버티기', '탑에 들어간 탱커', '', '큰 일격을 막아 냄']] }));

  /* ---------- 3. 비공정 · 공포의 알테마와 경외의 오메가 (동서 40 × 남북 47m) ---------- */
  const m2 = v => r1(v * 100 / 23.5), W2 = 85;
  const DECK = { arena: 'rect', w: W2, h: 100, rail: false }, ULU = o => U(UL, [116, 0], 20, ULC, Object.assign({ look: 270 }, o)), OMU = o => U(OM, C0, 13, OMC, o || {});
  BASED = () => [DECK]; BY = DET; FACE = null;
  const HU = { T1: [0, -30], T2: [24, -24], D1: [-22, 18], D2: [22, 18], H1: [-28, 46], H2: [28, 46], D3: [-9, 50], D4: [9, 50] };
  const ray = (y, k = 'bad', o = {}) => band([W2, y], [-W2, y], m2(16), k, o), row = ray, colm = (x, k = 'bad', o = {}) => band([x, -100], [x, 100], W2, k, o);
  const tile = (i, j, k = 'bad') => band([i ? 0 : -W2, m2(-18 + j * 12)], [i ? W2 : 0, m2(-18 + j * 12)], m2(12), k), INT = (i, j) => GP([i ? 42 : -42, m2(-18 + j * 12)], 13, 15);
  const EOB = (ys, h = 0) => ys.map((y, i) => hold(U(NM(EO, i), [W2 + 4, y], 8, '#80d0ff', i ? { nl: 1 } : {}), h));
  const SPR3 = { T1: [0, -26], T2: [20, -20], D1: [-18, 14], D2: [18, 14], H1: [0, 30], D3: [-52, 48], D4: [54, 62], H2: [62, 2] };
  const A3 = { id: 'va2c', name: '알테마 · 오메가', color: ULC,
    wake: '비공정 갑판 위. 동쪽과 서쪽 끝은 떨어짐 · 알테마는 동쪽 밖에 떠 있고 오메가만 움직임 · 둘의 체력은 가끔 같게 맞춰지니 고르게 때림.',
    cards: [
      C('비공정: 탐지기', 'Armada Airship · Detector', '전기 광선', '탐지기는 두 가지: 전기 광선 = 앞으로 폭 5m 직선(40m) · 전기 강타 = 앞 120도(50m, 갑판 끝까지) → 탐지기 옆이나 등 뒤에서 때림 · 자리는 예시', [
        ['[전기 광선] 앞으로 뻗는 가는 직선: 옆으로 비킴.', { s: '직선', cast: '전기 광선', by: DET, uface: { [DET]: 180 }, mv: { T1: [-14, -58], T2: [22, -52], D1: [-22, -26], D2: [22, -26], H1: [-32, 34], H2: [32, 34], D3: [-20, 8], D4: [20, 8] }, tg: TGT(DET) }, [hold(U(DET, [0, -40], 11, '#8090a0'), 1), band([0, -40], [0, 100], m2(5))]],
        ['[전기 강타] 앞 120도 넓은 부채꼴: 등 뒤로 돌아감.', { s: '등 뒤로', cast: '전기 강타', by: DET, uface: { [DET]: 180 }, tint: THU, mv: LS([[-16, -64], [16, -64], [-22, -88], [22, -88], [-30, -56], [30, -56], [-8, -84], [8, -84]]) }, [cone([0, -40], 180, 120, 190)]]
      ], { start: HU, kp: ['탐지기는 옆 · 뒤에서'], roles: { T1: '탐지기를 바깥으로 돌림' } })
    ] };
  BASED = () => [DECK, ULU(), OMU()]; BY = OM; FACE = 'T1';
  A3.cards.push(
      C('이온 유출(전체) → 반물질(탱커 셋) → 전방후방 사격 + 에너지 구체', 'Ion Efflux · Antimatter · Fore-to-aft Fire', '전방후방 사격', '이온 유출 = 전체 피해 · 반물질 = 세 연합 탱커에게 강한 한 방 · 에너지 구체는 판 끝에서 폭 16m 직선(에너지 광선, 장판이 늦음) · 사격 이름이 곧 순서: 전방후방 = 앞 절반 → 뒤 절반, 후방전방 = 뒤 → 앞 · 구체 자리는 예시', [
        ['[이온 유출] 전체 피해: 광역 치유 · 두 보스를 고르게 때림.', { s: '전체', cast: '이온 유출', tint: THU, mv: HU, tg: TGT(OM) }],
        ['[반물질] 알테마가 탱커 셋을 동시에: T1 · T2 · 연합 C 탱커 모두 경감.', { s: '탱커 셋', cast: '반물질', by: UL, mk: ['T1', 'T2'], mkc: RED }, [ALK('C', [-28, -26]), te(UL, 'T1', [116, 0], [0, -30], RED), te(UL, 'T2', [116, 0], [24, -24], RED)]],
        ['[에너지 구체] 구체 앞줄은 비움: 오메가 앞이 서쪽이니 동쪽(뒤)에서 기다림.', { s: '줄 비우기', cast: '전방후방 사격', face: 270, mv: GP([42, 0], 14, 15) }, [EOB([-68, 68], 1), ray(-68, 'warn'), ray(68, 'warn'), cone(C0, 270, 180, 170, 'warn')]],
        ['[전방 블래스터 + 에너지 광선] 앞 절반과 위아래 줄이 터짐: 가운데 줄 동쪽이면 안전.', { s: '앞 + 직선', cast: '전방 블래스터', face: 270, tint: THU }, [ray(-68), ray(68), cone(C0, 270, 180, 170)]],
        ['[후방 블래스터] 약 2초 뒤 뒤 절반: 오메가를 지나 서쪽으로.', { s: '뒤', cast: '후방 블래스터', face: 270, tint: THU, mv: GP([-42, 0], 14, 15) }, [cone(C0, 90, 180, 170)]]
      ], { start: { T1: [0, 40], T2: [18, 46], D1: [-18, 50], D2: [18, 62], H1: [-28, 68], H2: [30, 74], D3: [-8, 72], D4: [8, 74] }, kp: ['기술 이름 = 순서', '구체 앞줄은 비움'], roles: { T1: '반물질 경감', T2: '반물질 경감', H1: '광역 치유', H2: '광역 치유' } }),

      C('견인 광선 = 서쪽 끝에서 끌려가기 + 충돌 → 대인 미사일', 'Tractor Beam · Crash · Anti-personnel Missile', '견인 광선', '견인 광선 = 모두 동쪽으로 25m 끌려감 → 서쪽 끝에 붙어 있으면 판 안에 남음(넉백 무시도 됨) · 같은 때 비공정이 북쪽이나 남쪽 절반을 덮침(충돌) → 비공정이 없는 쪽으로 · 곧바로 여러 명에게 6m 산개 · 비공정 쪽은 예시', [
        ['[견인 광선] 화살표가 동쪽을 가리키고 북쪽에 비공정: 남서쪽 끝으로.', { s: '남서쪽으로', cast: '견인 광선', by: UL, face: 180, mv: GP([-60, 46], 13, 15) }, [hold(U(SHIP, [-118, -50], 20, '#706860', { look: 90 }), 1), [[-30, 28], [-30, 64], [10, 28], [10, 64]].map(([x, y]) => arr([x, y], [x + 34, y], 7, SKY)), band([-W2, -50], [W2, -50], 100, 'warn')]],
        ['[충돌] 25m 끌려가는 순간 비공정이 북쪽 절반을 덮침: 남쪽이면 안전.', { s: '끌려감', cast: '충돌', by: null, face: 180, tint: FLASH, kb: { dir: 90, d: m2(25), arrow: true, wall: false } }, [band([-W2, -50], [W2, -50], 100)]],
        ['[대인 미사일] H2 · D3 · D4에게 6m 산개: 바로 서로 벌림.', { s: '산개', cast: '대인 미사일', mk: ['H2', 'D3', 'D4'], mkc: ORA, mv: SPR3 }, [['H2', 'D3', 'D4'].map(r => on(r, m2(6)))]]
      ], { kp: ['서쪽 끝에 붙기', '비공정 없는 쪽'], roles: { H1: '산개 뒤 치유' } }),

      C('대지 미사일 = 세 번 번쩍인 칸 외우기', 'Surface Missile', '대지 미사일', '판을 동서 둘 × 남북 넷(20 × 12m)으로 나눈 칸이 세 묶음 차례로 번쩍임 → 같은 차례로 약 2초 간격으로 터짐 → 첫 묶음에 안 걸린 칸에서 시작해 방금 터진 칸으로 · 이어서 에너지 구체와 대인 미사일이 함께 · 무늬는 예시', [
        ['[대지 미사일] 첫 묶음 네 칸이 번쩍임: 걸리지 않은 북동쪽 칸을 기억.', { s: '첫 묶음', cast: '대지 미사일', mv: INT(1, 0) }, [tile(0, 0, 'warn'), tile(1, 1, 'warn'), tile(0, 2, 'warn'), tile(1, 3, 'warn')]],
        ['[대지 미사일] 첫 묶음이 터짐: 다음에 옮길 북서쪽 칸을 봄.', { s: '첫째 터짐', cast: '대지 미사일', tint: FIRE }, [tile(0, 0), tile(1, 1), tile(0, 2), tile(1, 3)]],
        ['[대지 미사일] 둘째 묶음: 방금 터진 북서쪽 칸으로.', { s: '둘째 터짐', cast: '대지 미사일', tint: FIRE, mv: INT(0, 0) }, [tile(1, 0), tile(0, 1), tile(1, 2), tile(0, 3)]],
        ['[대지 미사일] 셋째 묶음: 안 걸린 바로 아래 칸으로.', { s: '셋째 터짐', cast: '대지 미사일', tint: FIRE, mv: INT(0, 1) }, [tile(0, 0), tile(1, 1), tile(1, 2), tile(0, 3)]],
        ['[대인 미사일 + 에너지 구체] 구체 앞줄(예시: 북쪽)을 비우고 6m 산개.', { s: '줄 + 산개', cast: '대인 미사일', mk: ['H2', 'D3', 'D4'], mkc: ORA, mv: SPR3 }, [EOB([-68]), ray(-68), ['H2', 'D3', 'D4'].map(r => on(r, m2(6)))]]
      ], { kp: ['안 걸린 칸 → 터진 칸'] }),

      C('마나 반사판 = 광선이 꺾이는 쪽 → 예측 사격', 'Mana Screen · Trajectory Projection', '마나 반사판', '마나 반사판 = 비스듬한 거울 → 에너지 광선이 거울에 닿으면 90도로 꺾여 폭 20m로 한 번 더 나감 → 구체 앞줄과 꺾인 세로 절반을 모두 피함 · 예측 사격 = 9초 뒤 몸에서 살짝 비켜난 곳에 6m 원 → 표시가 있는 쪽의 반대로 이동 · 거울과 대상은 예시', [
        ['[마나 반사판] 북동쪽 구체 앞에 거울: 꺾인 광선이 동쪽 절반을 지나니 서쪽 아래로.', { s: '거울 읽기', cast: '마나 반사판', by: UL, face: 180, mv: GP([-46, 30], 14, 15) }, [EOB([-68], 1), hold(U(MS, [42, -68], 11, '#a0e8ff', { look: 45 }), 1), te(EO, null, [W2, -68], [42, -68], SKY), te(MS, null, [42, -68], [42, 90], SKY)]],
        ['[에너지 광선] 앞줄에 이어 동쪽 절반까지: 서쪽 아래면 안전.', { s: '꺾인 광선', cast: '에너지 광선', by: EO, face: 180, tint: THU }, [ray(-68), colm(42)]],
        ['[예측 사격] H2 · D3 · D4 곁에 비켜난 붉은 원: 다른 사람과 떨어짐.', { s: '표시 확인', cast: '예측 사격', mk: ['H2', 'D3', 'D4'], mkc: RED, mv: { T1: [0, -26], T2: [20, -20], D1: [-18, 14], D2: [18, 14], H1: [0, 30], H2: [58, -30], D3: [-52, 34], D4: [42, 66] } }, [cir([79, -30], m2(6), 'warn'), cir([-52, 55], m2(6), 'warn'), cir([42, 45], m2(6), 'warn')]],
        ['[유도 미사일] 표시가 있던 자리에 떨어짐: 표시 반대쪽으로 크게 옮김.', { s: '반대로', cast: '유도 미사일', by: null, tint: FIRE, mv: { H2: [38, -44], D3: [-54, 14], D4: [46, 86], D2: [12, 16] } }, [cir([79, -30], m2(6)), cir([-52, 55], m2(6)), cir([42, 45], m2(6))]]
      ], { kp: ['거울에서 90도', '표시의 반대로'], fx: [['d', '예측 사격 대상', '예측 사격', '9초', '끝날 때 비켜난 자리에 6m 원']] }));
  BASED = () => [DECK, ULU()]; BY = OM; FACE = null;
  A3.cards.push(
      C('견인 구역 = 불타는 갑판에서 초록 선까지 달리기', 'Tractor Field · Multi-missile · Citadel Siege', '견인 구역', '모두 동쪽 끝으로 끌려가 잠깐 기절 → 두 보스가 사라짐 → 서쪽 끝 초록 선으로 뛰어내려야 삶 · 다중 미사일 원(6m · 10m)이 떨어지고 동쪽부터 폭 10m씩 갑판이 불탐(공성) → 첫 불줄을 피한 뒤 원이 터진 자리로 이어 달림 · 원 자리는 예시', [
        ['[견인 구역] 동쪽 끝으로 끌려가 기절: 풀리면 서쪽을 봄.', { s: '끌려감', cast: '견인 구역', by: UL, tint: THU, mv: GP([-20, 44], 13, 14), kb: { dir: 90, d: 78, arrow: true, wall: false } }, [hold(band([-79, -98], [-79, 98], 12, 'safe'), 3)]],
        ['[다중 미사일 + 공성] 동쪽 10m가 불타고 큰 원이 쏟아짐: 원 사이로 빠져나옴.', { s: '첫 불줄', cast: '공성', by: UL, tint: FIRE, mv: GP([14, 4], 12, 13) }, [hold(band([64, -100], [64, 100], 42, 'bad', { c: '#ff6030' }), 2), cir([-22, -54], m2(10)), cir([-20, 62], m2(10)), cir([-59, 8], m2(6))]],
        ['[다중 미사일 + 공성] 둘째 불줄: 터진 원 자리를 따라 서쪽으로.', { s: '둘째 불줄', cast: '공성', by: UL, tint: FIRE, mv: GP([-28, 4], 12, 13) }, [hold(band([21, -100], [21, 100], 43, 'bad', { c: '#ff6030' }), 1), cir([-62, -64], m2(10)), cir([-60, 74], m2(10))]],
        ['[초록 선] 끝까지 달려 아래 배로 뛰어내림: 남아 있으면 불에 휩싸여 쓰러짐.', { s: '뛰어내림', cast: '공성', by: UL, tint: FIRE, mv: LS([[-72, -26], [-72, 0], [-72, -13], [-72, 13], [-72, -39], [-72, 26], [-72, -52], [-72, 39]]) }, [band([-22, -100], [-22, 100], 43, 'bad', { c: '#ff6030' }), arr([-58, 70], [-84, 70], 9, GRN), arr([-58, -74], [-84, -74], 9, GRN)]]
      ], { D: [Object.assign(OMU({ out: 'fade' }), { gq: 1 })], kp: ['서쪽 초록 선으로', '원이 터진 뒤 그 자리로'], fx: [['d', '기절', '견인 구역', '몇 초', '']] }));
  BASED = () => [DECK, ULU(), OMU()]; BY = OM; FACE = 'T1';
  A3.cards.push(
      C('공성포(큰 전체) → 초파동 광선(가운데에서 멀리)', 'Citadel Buster · Hyper Pulse', '공성포', '아래 배에서 다시 시작 · 공성포 = 가장 아픈 전체 피해, 경감과 보호막을 여기에 · 초파동 광선 = 가운데에 내려앉는 오메가에게서 멀수록 덜 아픔 → 연합마다 다른 구석으로', [
        ['[공성포] 가장 아픈 전체 피해: 경감 · 보호막을 겹치고 바로 치유.', { s: '큰 전체', cast: '공성포', by: UL, tint: { c: '#6080ff', a: 0.3 }, bm: { [OM]: { to: [0, -150], leap: 1 } }, face: 180, mv: GP([0, 30], 14, 15) }],
        ['[초파동 광선] 오메가가 가운데로 내려앉을 자리: 연합끼리 구석으로 나뉨.', { s: '구석으로', cast: '초파동 광선', by: null, face: 180, mv: GP([-60, 78], 12, 14) }, [cir(C0, 68, 'warn'), ALU('B', [62, 80], 12), ALU('C', [-62, -80], 12)]],
        ['[초파동 광선] 가운데일수록 아픔: 구석에서 치유로 버팀.', { s: '멀리', cast: '초파동 광선', bm: { [OM]: { to: C0, leap: 1 } }, face: 180, tint: THU }, [cir(C0, 68), ALU('B', [62, 80], 12), ALU('C', [-62, -80], 12)]]
      ], { start: GP([0, 30], 14, 15), kp: ['경감은 공성포에', '가운데에서 멀리'], roles: { T1: '파티 경감', H1: '광역 치유', H2: '보호막', D1: '경감' } }),

      C('반사판 셋 = 광선이 두 번 꺾임 → 대인 미사일', 'Mana Screen ×3 · Anti-personnel Missile', '마나 반사판', '아래 배에서는 거울이 셋 → 구체 광선이 거울 둘에 차례로 꺾여 줄이 세 개가 됨 · 거울 하나는 광선이 닿지 않으니, 구체에서부터 닿는 거울만 따라감 → 끝난 뒤 바로 대인 미사일 산개 · 견인 광선과 예측 사격도 다시 나옴 · 거울 자리는 예시', [
        ['[마나 반사판] 남동쪽 구체 → 남서쪽 거울 → 북서쪽 거울: 줄이 지나지 않는 동쪽 가운데로.', { s: '따라가기', cast: '마나 반사판', by: UL, face: 270, mv: LS([[18, -22], [66, -22], [22, 24], [46, 24], [18, -8], [66, -8], [34, 24], [60, 20]]) }, [EOB([68], 1), hold(U(MS, [-42, 68], 11, '#a0e8ff', { look: 135 }), 1), hold(U(MS + '#2', [-42, -68], 11, '#a0e8ff', { nl: 1, look: 45 }), 1), hold(U(MS + '#3', [42, 0], 11, '#a0e8ff', { nl: 1, look: 45 }), 1), te(EO, MS, [W2, 68], [-42, 68], SKY), te(MS, MS + '#2', [-42, 68], [-42, -68], SKY), te(MS + '#2', null, [-42, -68], [80, -68], SKY)]],
        ['[에너지 광선] 셋이 거의 함께 터짐: 남쪽 줄 → 서쪽 절반 → 북쪽 줄.', { s: '세 줄', cast: '에너지 광선', by: EO, face: 270, tint: THU }, [ray(68), colm(-42), ray(-68)]],
        ['[대인 미사일] 곧바로 6m 산개: 서로 벌림.', { s: '산개', cast: '대인 미사일', mk: ['H2', 'D3', 'D4'], mkc: ORA, mv: SPR3 }, [['H2', 'D3', 'D4'].map(r => on(r, m2(6)))]]
      ], { kp: ['구체부터 거울을 따라감'] }),

      C('화학 폭탄 네 번 = 떨어지는 차례의 대각선으로', 'Chemical Bomb', '화학 폭탄', '네 구석 가까이에 폭탄 넷이 시계 방향이나 반대로 차례대로 떨어짐(약 3초 간격) → 멀수록 덜 아프니 이번 폭탄의 대각선 구석으로 함께 돎 · 이 뒤로 구체와 사격 등 앞의 기술이 되풀이됨 · 도는 방향은 예시', [
        ['[화학 폭탄] 북동쪽부터 시계 방향(예시): 대각선인 남서쪽으로.', { s: '첫째: 북동', cast: '화학 폭탄', by: UL, face: 180, tint: FIRE, mv: GP([-56, 74], 12, 14) }, [cir([52, -62], 74)]],
        ['[화학 폭탄] 둘째는 남동쪽: 북서쪽으로 올라감.', { s: '둘째: 남동', cast: '화학 폭탄', by: UL, face: 180, tint: FIRE, mv: GP([-56, -74], 12, 14) }, [cir([52, 62], 74)]],
        ['[화학 폭탄] 셋째는 남서쪽: 북동쪽으로 돎.', { s: '셋째: 남서', cast: '화학 폭탄', by: UL, face: 180, tint: FIRE, mv: GP([56, -74], 12, 14) }, [cir([-52, 62], 74)]],
        ['[화학 폭탄] 넷째는 북서쪽: 남동쪽에서 마무리 · 곧바로 치유.', { s: '넷째: 북서', cast: '화학 폭탄', by: UL, face: 180, tint: FIRE, mv: GP([56, 74], 12, 14) }, [cir([-52, -62], 74)]]
      ], { kp: ['이번 폭탄의 대각선'], roles: { H1: '광역 치유 이어 쓰기', H2: '보호막' } }));

  /* ---------- 4. 쿠핌 · 캄라나트 (둥근 판 29.5m → 20m + 다리 셋) ---------- */
  const m3 = m1, HM3 = HK;
  BASED = () => []; BY = KKN; FACE = null;
  const EL6 = [['불', '#f06040'], ['바람', '#60c880'], ['번개', '#b080f0'], ['얼음', '#90d8ff'], ['땅', '#c8a050'], ['물', '#4090f0']];
  const A4 = { id: 'va2d', name: '쿠핌 · 캄라나트', color: KMC,
    wake: '어떤 속성을 검에 담는지 외우는 싸움. 크리스탈 소환 뒤에는 난간이 없어 밀리면 떨어짐.',
    cards: [
      C('쿠핌: 크라켄 · 알키오네우스', 'Qufim · Kraken · Alkyoneus', '빨아들이기', '크라켄의 빨아들이기 = 15m 끌어당긴 뒤 바로 둘레 8m(플러드) → 멀리 떨어짐 · 알키오네우스의 충격의 포효는 전체, 암석 투척은 발밑 6m · 밴시의 파라이가와 빛 원소의 배니시가도 6m 원 · 거인 순찰대원의 강력 공격은 앞 120도 · 자리는 예시', [
        ['[빨아들이기] 크라켄이 15m 끌어당김: 미리 멀리 떨어져 있음.', { s: '멀리', cast: '빨아들이기', by: KKN, uface: { [KKN]: 180 }, tint: WTR, mv: LS([[-82, 26], [82, 26], [-54, 48], [54, 48], [-30, 60], [30, 60], [-34, 84], [34, 84]]), kb: { from: [0, -46], d: -60, arrow: true, wall: false } }],
        ['[플러드] 이어서 크라켄 둘레 8m: 원 밖이면 안전.', { s: '둘레 8m', cast: '플러드', by: KKN, uface: { [KKN]: 180 }, tint: WTR, tg: TGT(KKN) }, [cir([0, -46], m0(8))]],
        ['[암석 투척] 알키오네우스가 고른 발밑 6m 원: 비키고, 충격의 포효는 치유.', { s: '발밑 원', cast: '암석 투척', by: ALK2, uface: { [ALK2]: 'T1', [ASC]: 'T1', [BAN]: 'T1' }, mv: { T1: [0, -56], T2: [44, -44], D1: [-28, 14], D2: [26, 16], H1: [-34, 60], H2: [34, 56], D3: [-10, 38], D4: [10, 44] }, tg: TGT(ALK2) }, [U(ALK2, [0, -18], 15, '#a07a50'), U(ASC, [-40, -26], 11, '#b08a60'), U(BAN, [38, -14], 8, '#b0b0e0'), cir([-64, 30], m0(6)), cir([64, 26], m0(6))]]
      ], { start: { T1: [0, 40], T2: [18, 46], D1: [-18, 50], D2: [18, 62], H1: [-28, 68], H2: [30, 74], D3: [-8, 72], D4: [8, 74] }, D: [U(KKN, [0, -46], 14, '#8060a0', { gq: 2, out: 'fade' })], kp: ['끌려도 8m 밖'], roles: { T1: '쫄을 모음', H1: '광역 치유' } })
    ] };
  BASED = () => [EDGE('#d8b050'), U(KM, C0, 12, KMC)]; BY = KM; FACE = 'T1';
  const PUD = Object.assign(cir(C0, m3(5), 'bad', { c: '#7040a0' }), { env: 1 });
  const FAN = (wide, off, k, len = 97) => EL6.map(([n, c], i) => cone(C0, off + i * 60, wide.includes(i) ? 100 : 20, len, k, { c: k === 'bad' ? RED : c }));
  const GRID = (wv, wh, k) => [...[-15, 0, 15].map((x, i) => vert(m3(x), m3(wv.includes(i) ? 20 : 5), k, k === 'bad' ? {} : { c: EL6[i][1] })), ...[-15, 0, 15].map((y, i) => hori(m3(y), m3(wh.includes(i) ? 20 : 5), k, k === 'bad' ? {} : { c: EL6[i + 3][1] }))];
  const SWY = [-76, -59, -42, -25, -8, 8, 25, 42, 59, 76];
  A4.cards.push(
      C('약동하는 검(전체) → 결전장 → 마법검 둘 + 부채꼴', 'Enspirited Swordplay · Proving Ground · Sublime Elements', '마법검격', '결전장 = 보스 발밑 5m가 밟으면 지속 피해인 웅덩이로 남음 · 마법검 = 여섯 속성(불 · 바람 · 번개 · 얼음 · 땅 · 물) 가운데 둘을 차례로 검에 담음 → 마법검격에서 그 속성만 크게 퍼짐(20도 → 100도) → 담은 색을 외우고 먼 조각으로 · 속성과 방향은 예시', [
        ['[약동하는 검] 전체 피해: 광역 치유.', { s: '전체', cast: '약동하는 검', tint: HOLY, mv: HM3, tg: TGT(KM) }],
        ['[결전장] 발밑 5m가 웅덩이로 바뀜: 이제 가운데를 가로지르지 않음.', { s: '웅덩이', cast: '결전장' }, [hold(cir(C0, m3(5), 'bad', { c: '#7040a0' }), 99)]],
        ['[마법검] 불과 바람을 차례로 담음(예시): 두 색을 외움.', { s: '색 외우기', cast: '마법검', form: { [KM]: '마검' } }, [cone(C0, 0, 26, 60, 'buf', { c: EL6[0][1] }), cone(C0, 60, 26, 60, 'buf', { c: EL6[1][1] })]],
        ['[마법검격] 부채꼴 여섯이 보임: 담은 두 색에서 가장 먼 조각으로.', { s: '먼 조각으로', cast: '마법검격', form: { [KM]: '마검' }, mv: LS([P(202, 42), P(218, 42), P(202, 70), P(218, 70), P(202, 56), P(218, 56), P(204, 84), P(216, 84)]) }, [FAN([], 0, 'warn')]],
        ['[마법검격] 불과 바람만 100도로 커짐: 작은 조각 사이에서 버팀.', { s: '커진 둘', cast: '마법검격', tint: HOLY }, [FAN([0, 1], 0, 'bad')]]
      ], { kp: ['담은 색 = 커지는 색', '작은 색 사이로'], roles: { H1: '광역 치유', H2: '광역 치유' }, fx: [['d', '고통', '결전장 웅덩이', '', '밟는 동안 지속 피해']] }),

      C('마법검격 ② 줄 여섯 → 강력 베기(탱커 셋)', 'Sublime Elements (lines) · Princely Blow', '강력 베기', '두 번째 무늬는 가로 셋 · 세로 셋 줄 → 담은 속성 줄이 폭 5m에서 20m로 커짐 → 작은 줄 사이 네모로 · 강력 베기 = 세 연합 탱커에게 폭 10m 직선 + 30m 밀림 → 벽을 등지고 서로 다른 방향으로 · 줄 자리와 속성은 예시', [
        ['[마법검격] 번개 세로줄과 얼음 가로줄을 담음(예시): 두 줄에서 먼 네모로.', { s: '줄 여섯', cast: '마법검격', form: { [KM]: '마검' }, mv: LS([[-38, 12], [-26, 12], [-38, 38], [-26, 38], [-38, 25], [-26, 25], [-13, 26], [-13, 38]]) }, [PUD, GRID([], [], 'warn')]],
        ['[마법검격] 두 줄만 20m로 커짐: 작은 줄 사이면 안전.', { s: '커진 둘', cast: '마법검격', tint: HOLY }, [PUD, GRID([2], [0], 'bad')]],
        ['[강력 베기] 탱커마다 폭 10m 직선: 벽을 등지고 세 방향으로, 나머지는 사이로.', { s: '탱커 셋', cast: '강력 베기', mk: ['T1', 'T2'], mkc: RED, tint: FLASH, mv: { T1: [0, -86], T2: P(120, 86), D1: [-8, 34], D2: [8, 34], H1: [-8, 62], H2: [8, 62], D3: [-8, 48], D4: [8, 48] } }, [[0, 120, 240].map(a => band(C0, P(a, 97), m3(10))), ALK('C', P(240, 86))]]
      ], { kp: ['작은 줄 사이 네모', '탱커는 벽을 등지기'], roles: { T1: '경감 · 북쪽', T2: '경감 · 동쪽 아래' } }),

      C('광륜검 = 칼등 쪽으로 → 대풍차 = 밖 → 등 뒤', 'Light Blade · Sublime Estoc · Great Wheel', '대풍차', '광륜검 = 보스를 지나는 폭 13m 직선 → 그 길에 검이 줄지어 박힘 → 검끝이 가리키는 쪽으로 40m 직선(장판이 늦음) → 칼등 쪽에 섬 · 대풍차 = 둘레 10m 뒤 몸을 돌려 앞 180도 → 밖으로 피했다가 등 뒤로 · 검 방향은 예시', [
        ['[광륜검] 보스를 지나는 세로 직선: 옆으로 비킴.', { s: '직선', cast: '광륜검', face: 0, mv: GP([50, 44], 13, 13) }, [vert(0, m3(13))]],
        ['[서블라임 에스톡] 북쪽 검은 동쪽, 남쪽 검은 서쪽을 가리킴(예시): 칼등 쪽인 남동쪽에.', { s: '칼등 쪽', cast: '광륜검', by: null, face: 0 }, [SWY.map((y, i) => hold(U(NM(EST, i), [0, y], 5, '#ffe8a0', { look: y < 0 ? 90 : 270, ...(i ? { nl: 1 } : {}) }), 1)), arr([12, -50], [48, -50], 8, ORA), arr([-12, 50], [-48, 50], 8, ORA)]],
        ['[서블라임 에스톡] 검끝 쪽으로 일제히 직선: 칼등 쪽이면 안전.', { s: '일제 발사', cast: '서블라임 에스톡', by: EST, face: 0, tint: HOLY }, [band([0, -50], [97, -50], 96), band([0, 50], [-97, 50], 96)]],
        ['[대풍차] 둘레 10m 원: 원 바로 밖에서 어디를 보는지 기다림.', { s: '밖으로', cast: '대풍차', face: 0, mv: RG(C0, 46) }, [cir(C0, m3(10))]],
        ['[대풍차] 동쪽으로 몸을 돌려 앞 180도: 등 뒤인 서쪽으로.', { s: '등 뒤로', cast: '대풍차', face: 90, tint: FLASH, mv: GP([-40, 0], 14, 14) }, [cone(C0, 90, 180, 97)]]
      ], { D: [Object.assign({}, PUD)], kp: ['검끝의 반대쪽', '밖 → 등 뒤'] }));
  // 후반: 반지름 20m 판 + 다리 셋 (전체 반지름 100 = 40m)
  const m4 = v => r1(v * 2.5), BR = [0, 120, 240];
  let sh1 = { sq: 1, dl: 0.5 }; // 첫 카드에서는 충격파와 함께 판이 바뀜
  const PLT4 = () => [(() => { const o = Object.assign(don(C0, 0.5, 97, 'shade', { c: '#201838', clip: 0 }), sh1 || { env: 1 }); sh1 = null; return o; })(), ...BR.map(a => ({ plat: 'path', from: P(a, 48), to: P(a, 99), w: m4(10), h: 0.26, c: '#8a8068' })), { plat: 'round', xy: C0, r: 50, h: 0.27, c: '#9a9078' }];
  BASED = () => [...PLT4(), U(KM, C0, 9, KMC)]; BY = KM; FACE = null;
  const PAL = BR.map(a => Object.assign(band(P(a, 51), P(a, 98), m4(10), 'bad', { c: '#a050e0' }), { env: 1 }));
  const TIPS = BR.map(a => Object.assign(band(P(a, 93), P(a, 99), m4(10), 'bad', { c: '#a050e0' }), { env: 1 }));
  const CR = (i, a, d, h) => hold(U(NM(CRY, i), P(a, d), 6, EL6[i][1], i ? { nl: 1 } : {}), h);
  const P20 = RG(C0, 30), SLICE = LS([[0, -20], [6, -30], [-6, -30], [6, -41], [-6, -41], [6, -52], [-6, -52], [0, -63]]);
  A4.cards.push(
      C('크리스탈 소환 → 충격파 → 천계황림검(전체 일곱 번)', 'Esoteric Scrivening · Transcendent Union', '천계황림검', '크리스탈 소환 = 모두 묶인 사이 판이 반지름 20m 둥근 판 + 세 갈래 다리로 바뀜 → 이때부터 떨어질 수 있음 · 풀리자마자 충격파(전체) → 천계황림검 = 여섯 번 이어진 뒤 마지막이 가장 아픔 → 마지막에 경감을 겹침', [
        ['[충격파] 판이 바뀌고 풀리자마자 전체 피해: 바로 치유.', { s: '전체', cast: '충격파', face: 180, tint: HOLY, mv: P20 }, [EL6.map((_, i) => hold(CR(i, 30 + i * 60, 45), 0))]],
        ['[검섬] 전체 피해가 여섯 번 이어짐: 광역 치유를 나눠서 이어 씀.', { s: '여섯 번', cast: '천계황림검', face: 180, tint: HOLY }],
        ['[천계황림검] 마지막 한 번이 가장 아픔: 경감과 보호막은 여기에.', { s: '마지막 큰 전체', cast: '천계황림검', face: 180, tint: { c: '#ffe060', a: 0.35 } }, [ALU('B', P(120, 74), 10), ALU('C', P(240, 74), 10)]]
      ], { start: RG(C0, 32, 22.5), kp: ['마지막에 경감 겹치기'], roles: { T1: '파티 경감', H1: '광역 치유 이어 쓰기', H2: '보호막', D1: '경감' }, fx: [['d', '구속', '크리스탈 소환', '약 10초', '판이 바뀌는 동안']] }),

      C('크리스탈 연동 = 고리와 같은 색 크리스탈만 터짐', 'Esoteric Palisade · Crystalline Resonance · Banish III', '크리스탈 연동', '비전 영역 = 세 갈래 다리가 위험해지고 크리스탈 셋이 섬 → 크리스탈 연동 = 보스에게서 속성 고리가 차례로 퍼져, 색이 같은 크리스탈에 닿으면 18m 원(속성 반응) → 고리 색과 같은 크리스탈의 반대편으로 세 번 · 마지막에는 배니시가 III 산개(5m)가 겹침 · 색과 차례는 예시', [
        ['[속성 반응] 첫 고리는 불색(예시): 불 크리스탈의 반대편으로.', { s: '첫 고리', cast: '크리스탈 연동', face: 180, mv: GP(P(240, 29), 10, 10) }, [CR(0, 60, 40, 2), CR(1, 180, 40, 2), CR(2, 300, 40, 2), ringL(C0, 26, EL6[0][1]), cir(P(60, 40), m4(18))]],
        ['[속성 반응] 둘째 고리는 바람색: 남쪽 크리스탈에서 멀리 북쪽으로.', { s: '둘째 고리', cast: '크리스탈 연동', face: 180, mv: GP([0, -27], 10, 10) }, [ringL(C0, 26, EL6[1][1]), cir(P(180, 40), m4(18))]],
        ['[속성 반응 + 배니시가 III] 셋째는 번개색: 동쪽에서 6m 밖으로 벌려 산개도 함께.', { s: '셋째 + 산개', cast: '배니시가 III', face: 180, mk: ['H2', 'D3', 'D4'], mkc: GOL, tint: HOLY, mv: { T1: [15, -3], T2: [25, 1], D1: [17, 10], D2: [8, 30], H1: [16, 22], D3: [22, -38], D4: [44, 6], H2: [20, 41] } }, [ringL(C0, 26, EL6[2][1]), cir(P(300, 40), m4(18)), ['H2', 'D3', 'D4'].map(r => on(r, m4(5)))]]
      ], { start: P20, top: PAL, kp: ['같은 색 크리스탈의 반대편', '마지막에 산개'] }),

      C('환광체(분신 셋) → 방패 가격 = 다리 쪽으로 밀리기 → 배니시 IV', 'Illumed Facet · Shield Bash · Banish IV', '방패 가격', '환광체 = 분신 셋이 판을 가로지르는 폭 13m 직선(환광검, 장판이 늦음) → 직선 사이 세모난 가장자리로 · 방패 가격 = 가운데서 30m 밀림 → 보스 곁에서 다리 쪽을 등지거나 넉백 무시 · 다리 끝 자락은 위험 · 배니시 IV = 한 명에게 쉐어 · 분신 방향은 예시', [
        ['[환광검] 분신 셋이 저마다 앞을 가로질러 벰: 다리가 시작되는 가장자리로 나뉨.', { s: '직선 셋', cast: '환광체', face: 180, mv: LS([[0, -40], P(120, 40), [6, -52], P(114, 52), [-6, -52], P(126, 52), P(240, 40), P(240, 53)]) }, [[30, 270, 150].map((a, i) => U(KM + '#' + (i + 2), P(a, 46), 9, '#f0e0a0', { nl: 1, md: '분신' })), [30, 90, 150].map(a => band(P(a, 52), P(a + 180, 52), m4(13)))]],
        ['[방패 가격] 가운데서 30m 밀림: 보스 곁에서 다리 쪽으로 · 넉백 무시를 쓰면 제자리.', { s: '다리로 밀림', cast: '방패 가격', face: 180, tint: FLASH, mv: { T1: [0, -14], T2: P(120, 14), D3: P(240, 14), D1: [-24, -10], D2: [24, -10], H1: [-15, 28], H2: [15, 28], D4: [0, 34] }, kb: { from: C0, d: m4(30), who: ['T1', 'T2', 'D3'], arrow: true, wall: false } }, [BR.map(a => arr(P(a, 24), P(a, 70), 9, GRN))]],
        ['[배니시 IV] H1에게 쉐어: 모두 모여 나눠 받음.', { s: '쉐어', cast: '배니시 IV', face: 180, mk: ['H1'], mkc: GRN, tint: HOLY, mv: RC1([0, 27], 12.3) }, [on('H1', 15, 'safe')]]
      ], { top: TIPS, kp: ['직선 사이 세모', '밀릴 곳은 다리'], roles: { H1: '쉐어 자리', T1: '북쪽 다리', T2: '동쪽 다리' } }),

      C('강력 베기 ② = 탱커마다 다리 하나 → 마법검 셋', 'Princely Blow II · Elemental Blade ×3', '마법검', '강력 베기는 이제 30m 밀리면 떨어지니 탱커 셋이 다리를 하나씩 맡음(넉백 무시도 됨) · 다시 결전장 웅덩이 → 마법검이 셋을 담음 → 부채꼴이면 한 조각만, 줄이면 작은 구석 둘만 남음 → 커질 셋을 외우고 남는 자리로 · 속성과 방향은 예시', [
        ['[강력 베기] 탱커 셋이 다리를 하나씩 등지고 밀림: 나머지는 다리 사이로.', { s: '다리 하나씩', cast: '강력 베기', face: 180, mk: ['T1', 'T2'], mkc: RED, tint: FLASH, mv: { T1: [0, -13], T2: P(120, 13), D1: [-10, 24], D2: [10, 24], H1: [-5, 35], H2: [5, 45], D3: [-14, 41], D4: [15, 36] }, kb: { from: C0, d: m4(30), who: ['T1', 'T2'], arrow: true, wall: false } }, [BR.map(a => band(C0, P(a, 97), m4(10))), ALK('C', P(240, 88))]],
        ['[마법검] 셋을 차례로 담음(예시: 불 · 번개 · 얼음): 색 셋을 외움.', { s: '색 셋', cast: '마법검', face: 180, form: { [KM]: '마검' }, mv: { T1: [0, -26], T2: P(120, 28), H2: [18, 41], D1: [-22, 14], D2: [22, 30], D4: [28, 38] } }, [cone(C0, 150, 26, 40, 'buf', { c: EL6[0][1] }), cone(C0, 270, 26, 40, 'buf', { c: EL6[3][1] }), cone(C0, 210, 26, 40, 'buf', { c: EL6[2][1] })]],
        ['[마법검격] 부채꼴 셋이 100도로 커짐: 남는 한 조각(예시: 북쪽)에 모두.', { s: '한 조각', cast: '마법검격', face: 180, tint: HOLY, mv: SLICE }, [cir(C0, m4(5), 'bad', { c: '#7040a0' }), [150, 210, 270].map(a => cone(C0, a, 100, 97)), [30, 90, 330].map(a => cone(C0, a, 20, 97))]]
      ], { top: TIPS, kp: ['탱커마다 다리 하나', '셋을 외우면 자리는 하나'], roles: { T1: '경감 · 북쪽 다리', T2: '경감 · 동쪽 다리' } }),

      C('되풀이 = 크리스탈 여섯 · 분신 둘 + 방패 가격', 'Later combinations', '크리스탈 연동', '되풀이에서는 크리스탈이 여섯, 고리도 한 번에 두 색 → 두 원이 닿지 않는 쪽으로 세 번 · 환광체는 분신 둘이 다리 둘을 막음 → 직선 뒤 남은 다리 쪽으로 방패 가격 · 광륜검에는 배니시가 III, 대풍차에는 배니시 IV가 겹침 · 색과 차례는 예시', [
        ['[속성 반응] 고리가 두 색: 두 크리스탈에서 모두 먼 북서쪽으로.', { s: '두 색 ①', cast: '크리스탈 연동', face: 180, mv: GP(P(300, 30), 10, 10) }, [EL6.map((_, i) => CR(i, 30 + i * 60, 45, 1)), ringL(C0, 24, EL6[1][1]), ringL(C0, 30, EL6[2][1]), cir(P(90, 45), m4(18)), cir(P(150, 45), m4(18))]],
        ['[속성 반응] 다음 두 색: 이번에는 동쪽으로 돌아감.', { s: '두 색 ②', cast: '크리스탈 연동', face: 180, mv: LS([[16, -5], [16, 5], [26, -11], [26, 0], [26, 11], [35, -19], [35, 19], [36, -9]]) }, [ringL(C0, 24, EL6[3][1]), ringL(C0, 30, EL6[5][1]), cir(P(210, 45), m4(18)), cir(P(330, 45), m4(18))]],
        ['[환광검] 분신 둘이 다리 둘을 막음: 남은 북쪽 다리 앞으로.', { s: '분신 둘', cast: '환광체', face: 180, tint: HOLY, mv: LS([[0, -28], [6, -38], [-6, -38], [6, -49], [-6, -49], [6, -60], [-6, -60], [0, -71]]) }, [[120, 240].map((a, i) => U(KM + '#' + (i + 2), P(a, 46), 9, '#f0e0a0', { nl: 1, md: '분신' })), [120, 240].map(a => band(P(a, 98), P(a + 180, 52), m4(13)))]],
        ['[방패 가격] 남은 다리 쪽으로 밀림: 보스 바로 앞에 서야 다리 끝에서 멈춤.', { s: '남은 다리로', cast: '방패 가격', face: 180, tint: FLASH, mv: { T1: [0, -14], T2: [24, -14], D1: [-24, -14], D2: [30, 4], H1: [-15, 26], H2: [15, 26], D3: [-30, 4], D4: [0, 34] }, kb: { from: C0, d: m4(30), who: ['T1'], arrow: true, wall: false } }, [arr([0, -24], [0, -70], 9, GRN)]]
      ], { top: TIPS, kp: ['두 원에서 모두 멀리', '남은 다리 확인'] }));

  /* ---------- 5. 엘드나슈 (네모 반폭 24m · 16m 칸 아홉) ---------- */
  const m5 = v => r1(v * 100 / 24), SQ = 66.7;
  const cell = (i, j) => [r1((i - 1) * SQ), r1((j - 1) * SQ)], TILE = (i, j, k = 'bad', o = {}) => { const c = cell(i, j); return band([c[0] - SQ / 2, c[1]], [c[0] + SQ / 2, c[1]], SQ, k, o); };
  const PLUS = (i, j, k = 'bad', o = {}) => [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [i + a, j + b]).filter(([a, b]) => a >= 0 && a < 3 && b >= 0 && b < 3).map(([a, b]) => TILE(a, b, k, o)), INC = (i, j, s = 13) => GP(cell(i, j), s, s);
  const HOLE = (i, j, h = 0) => hold(TILE(i, j, 'shade', { c: '#101828' }), h);
  const HE = { T1: [0, -44], T2: [40, -34], D1: [-26, 20], D2: [26, 20], H1: [-34, 48], H2: [34, 48], D3: [-12, 56], D4: [12, 56] };
  const STRM = (n, ne) => { const a = n * 16.67, b = a + 8.33; return [band([0, -b], [100, -b], 16.7), band([b, 0], [b, 100], 16.7), band([0, b], [-100, b], 16.7), band([-b, 0], [-b, -100], 16.7)]; };
  const LANE = y => LS([24, 34, 44, 54, 64, 74, 84, 94].map(x => [x, y]));
  const GRIDL = () => [-33.3, 33.3].flatMap(v => [band([v, -100], [v, 100], 1.6, 'buf', { c: '#c0f0f0', clip: 0 }), band([-100, v], [100, v], 1.6, 'buf', { c: '#c0f0f0', clip: 0 })]).map(z => Object.assign(z, { env: 1 }));
  BASED = () => [{ arena: 'rect', w: 100, h: 100, rail: false }, GRIDL(), U(EL, C0, 14, ELC)].flat(); BY = EL; FACE = 'T1';
  const A5 = { id: 'va2e', name: '엘드나슈', color: ELC,
    wake: '난간 없는 네모 판. 몸 둘레를 도는 카드의 모양과 칸 아홉을 읽는 싸움 · 능가 뒤에는 한 칸이 늘 비어 있음.',
    cards: [
      C('우라노스 직하(탱커 셋) → 크로노스 선회 = 카드 모양 → 카드 쪽 절반', 'Uranos Cascade · Cronos Sling', '크로노스 선회', '우라노스 직하 = 탱커 셋에게 6m 원 · 크로노스 선회 = 카드가 달걀처럼 뒤엉켜 돌면 발밑 9m → 밖, 가지런한 원기둥이면 6m 바깥 전부 → 안 · 이어서 카드가 모이는 쪽 절반이 터짐 → 반대쪽으로 · 순서와 방향은 예시', [
        ['[우라노스 직하] 탱커마다 6m 원의 강한 일격: 탱커끼리 떨어지고 경감.', { s: '탱커 셋', cast: '우라노스 직하', mk: ['T1', 'T2'], mkc: RED, mv: Object.assign({}, HE, { T2: [64, -20] }) }, [on('T1', m5(6)), on('T2', m5(6)), cir([-64, -20], m5(6)), ALK('C', [-64, -20])]],
        ['[크로노스 선회] 카드가 달걀처럼 뒤엉켜 돎 = 발밑 9m: 원 밖으로.', { s: '달걀 = 밖', cast: '크로노스 선회', face: 180, form: { [EL]: '달걀' }, mv: LS([[-28, -40], [28, -40], [-28, 40], [28, 40], [-49, -13], [49, -13], [-49, 13], [49, 13]]) }, [cir(C0, m5(9))]],
        ['[크로노스 선회] 카드가 동쪽에 모임 = 동쪽 절반: 서쪽으로.', { s: '카드 반대쪽', cast: '크로노스 선회', face: 180, form: { [EL]: '왼쪽' }, tint: WTR, mv: GP([-46, 0], 14, 14) }, [band([50, -100], [50, 100], 100)]],
        ['[크로노스 선회] 다음에 가지런한 원기둥으로 돌면 = 바깥 전부: 엘드나슈에게 붙음.', { s: '원기둥 = 안', cast: '크로노스 선회', face: 180, form: { [EL]: '원기둥' }, tint: WTR, mv: RG(C0, 20) }, [don(C0, m5(6), 150)]]
      ], { start: { T1: [0, 44], T2: [18, 50], D1: [-18, 54], D2: [18, 66], H1: [-28, 72], H2: [30, 78], D3: [-8, 76], D4: [8, 78] }, kp: ['달걀 = 밖 · 원기둥 = 안', '카드가 모인 쪽의 반대'], roles: { T1: '경감', T2: '경감' } }),

      C('와류 = 전체 다섯 번 + 발밑 원 + 산개', 'Empyreal Vortex', '와류', '전체 피해가 다섯 번 이어진 뒤 바닥 여러 곳에 6m 원, 여러 명에게 5m 산개가 함께 → 원이 없는 틈에서 서로 벌림 · 원 자리와 대상은 예시', [
        ['[와류] 전체 피해 다섯 번: 광역 치유를 이어 씀.', { s: '전체 5번', cast: '와류', tint: WTR, mv: HE }],
        ['[와류] 바닥 6m 원과 5m 산개가 함께: 원 사이로 벌림.', { s: '원 + 산개', cast: '와류', mk: ['H2', 'D3', 'D4'], mkc: SKY, mv: { T1: [0, -40], T2: [18, -34], D1: [-24, 12], D2: [24, 6], H1: [-6, 28], H2: [74, 22], D3: [-74, 16], D4: [18, 66] } }, [[[-46, -52], [56, -58], [58, 74], [-40, 62], [-86, -30]].map(p => cir(p, m5(6))), ['H2', 'D3', 'D4'].map(r => on(r, m5(5)))]]
      ], { kp: ['원 사이로 산개'], roles: { H1: '광역 치유 이어 쓰기', H2: '보호막' } }),

      C('워프 → 슬리플가 = 옮겨 간 구석의 등 뒤로', 'Warp · Sleepga', '슬리플가', '워프 = 붉은 원 둘(지금 자리와 옮겨 갈 구석) → 구석으로 옮긴 뒤 판 쪽을 보고 슬리플가(앞 절반, 장판이 늦음) → 구석 원으로 먼저 달려가 등 뒤에 섬 · 맞으면 수면, 에스나로 해제 · 구석은 예시', [
        ['[워프] 발밑과 북동쪽 구석에 붉은 원: 구석 쪽으로 달림.', { s: '구석 원', cast: '워프', face: 0, mv: LS([[38, -26], [50, -38], [28, -38], [52, -22], [40, -50], [62, -30], [30, -60], [66, -14]]) }, [cir(C0, m5(6), 'warn', { c: RED }), cir([64, -64], m5(6), 'warn', { c: RED })]],
        ['[슬리플가] 구석에서 판 쪽을 봄: 엘드나슈 등 뒤 구석에 모두 모임.', { s: '등 뒤로', cast: '슬리플가', bm: { [EL]: { to: [64, -64], tp: 1 } }, face: 225, mv: LS([[94, -48], [94, -60], [94, -72], [94, -84], [82, -94], [70, -94], [58, -94], [46, -94]]) }, [cone([64, -64], 225, 180, 230, 'warn')]],
        ['[슬리플가] 앞 전부가 잠듦: 뒤에 있으면 안전 · 잠든 사람은 에스나.', { s: '앞 전부', cast: '슬리플가', face: 225, tint: DK }, [cone([64, -64], 225, 180, 230)]]
      ], { kp: ['구석 원 = 옮겨 갈 자리', '등 뒤로'], roles: { H1: '수면 해제(에스나)', H2: '수면 해제(에스나)' }, fx: [['d', '수면', '슬리플가에 맞음', '15초', '에스나로 해제']] }),

      C('가이아 격류 = 첫 줄이 지나간 자리로 → 오메가 투창', 'Gaea Stream · Omega Javelin', '가이아 격류', '가이아 격류 = 바람개비처럼 4 × 24m 줄 넷이 가운데에서 바깥으로 약 2초마다 한 칸씩 나아감 → 줄 바로 앞에서 기다렸다가 첫 줄이 터진 자리로 들어감 · 오메가 투창 = 6m 산개 뒤 같은 자리에서 한 번 더 터짐 → 두고 비킴 · 대상은 예시', [
        ['[가이아 격류] 첫 줄 넷이 터짐: 나아갈 쪽에서 한 걸음 떨어져 기다림.', { s: '첫 줄', cast: '가이아 격류', face: 180, bm: { [EL]: C0 }, mv: LANE(-27) }, [STRM(0)]],
        ['[가이아 격류] 줄이 한 칸 나아감: 첫 줄이 터진 자리로 바로 들어감.', { s: '터진 자리로', cast: '가이아 격류', face: 180, mv: LANE(-8.3) }, [STRM(1)]],
        ['[가이아 격류] 줄은 끝까지 바깥으로: 가운데 가까이에 머묾.', { s: '지나감', cast: '가이아 격류', by: null, face: 180 }, [STRM(3)]],
        ['[오메가 투창] H2 · D3 · D4에게 6m 산개: 바깥쪽에 버리듯 벌림.', { s: '산개', cast: '오메가 투창', mk: ['H2', 'D3', 'D4'], mkc: PUR, mv: { T1: [0, -34], T2: [24, -28], D1: [-22, 12], D2: [22, 12], H1: [0, 28], H2: [72, 34], D3: [-72, 34], D4: [6, 74] } }, [['H2', 'D3', 'D4'].map(r => on(r, m5(6)))]],
        ['[오메가 투창] 떨어진 자리에서 한 번 더: 산개한 사람이 안쪽으로 비킴.', { s: '한 번 더', cast: '오메가 투창', by: null, mv: { H2: [42, 6], D3: [-42, 6], D4: [26, 38] } }, [[[72, 34], [-72, 34], [6, 74]].map(p => cir(p, m5(6)))]]
      ], { kp: ['첫 줄 자국으로', '투창은 두고 비키기'] }),

      C('복제 = 빛나는 칸과 위아래 양옆 → 능가', 'Duplicate · Excelsior', '복제', '복제 = 16m 칸 하나가 빛나면 그 칸과 위아래 양옆 한 칸씩(십자)이 터짐 → 두 번째는 두 칸이 함께 → 십자 둘을 겹쳐 보고 남는 칸으로 · 능가 = 북쪽 가운데 칸이 사라지고 모두 기절, 판이 칸 아홉으로 바뀜 · 빛나는 칸은 예시', [
        ['[복제] 남동쪽 칸이 빛남: 십자가 닿지 않는 북서쪽으로.', { s: '한 칸', cast: '복제', mv: INC(0, 0, 14) }, [TILE(2, 2, 'warn', { c: GOL })]],
        ['[복제] 빛난 칸과 양옆이 터짐: 대각선 칸이면 안전.', { s: '십자', cast: '복제', tint: HOLY }, [PLUS(2, 2)]],
        ['[복제] 이번엔 북서쪽과 동쪽 두 칸: 십자 둘이 모두 비우는 남서쪽으로.', { s: '두 칸', cast: '복제', mv: INC(0, 2, 14) }, [TILE(0, 0, 'warn', { c: GOL }), TILE(2, 1, 'warn', { c: GOL })]],
        ['[복제] 십자 둘이 함께 터짐: 남은 칸에서 버팀.', { s: '십자 둘', cast: '복제', tint: HOLY }, [PLUS(0, 0), PLUS(2, 1)]],
        ['[능가] 북쪽 가운데 칸이 무너짐: 그 칸을 비우고 기다림 · 잠시 기절.', { s: '북쪽 칸', cast: '능가', face: 180, tint: { c: '#40c0c0', a: 0.3 }, mv: GP([0, 44], 14, 14) }, [TILE(1, 0)]]
      ], { start: { T1: [0, -34], T2: [24, -28], D1: [-22, 12], D2: [22, 12], H1: [0, 28], H2: [42, 6], D3: [-42, 6], D4: [26, 38] }, kp: ['십자 = 다섯 칸', '남는 칸 찾기'] }),

      C('낙원의 환영 = 칸과 구멍이 자리를 바꾼 뒤 터짐', 'Duplicate · Visions of Paradise', '낙원의 환영', '두 번째 판은 북쪽 가운데가 구멍 → 복제 두 칸 가운데 하나가 구멍과 이어지고, 낙원의 환영으로 그 칸과 구멍이 자리를 바꿈 → 바뀐 자리에서 십자로 터짐 → 바뀔 칸에 서 있으면 떨어지고, 십자는 바뀐 뒤 자리로 셈 · 칸은 예시', [
        ['[복제] 남동쪽과 서쪽 칸이 빛나고 서쪽 칸이 구멍과 이어짐: 서쪽 칸에서 나옴.', { s: '이어진 칸', cast: '복제', face: 180, mv: INC(0, 2) }, [HOLE(1, 0, 0), TILE(2, 2, 'warn', { c: GOL }), TILE(0, 1, 'warn', { c: GOL }), te(null, null, cell(0, 1), cell(1, 0), SKY)]],
        ['[낙원의 환영] 서쪽 칸과 구멍이 자리를 바꿈: 이제 서쪽이 구멍, 빛은 북쪽.', { s: '자리 바꿈', cast: '낙원의 환영', face: 180, tint: HOLY }, [HOLE(0, 1, 1), TILE(2, 2, 'warn', { c: GOL }), TILE(1, 0, 'warn', { c: GOL }), arr(cell(0, 1), cell(1, 0), 9, SKY)]],
        ['[복제] 바뀐 자리에서 십자 둘: 남서쪽 칸만 비어 있음.', { s: '십자 둘', cast: '복제', by: null, face: 180, tint: HOLY }, [PLUS(2, 2), PLUS(1, 0)]]
      ], { kp: ['이어진 칸에서 내려오기', '십자는 바뀐 자리로'] }),

      C('별빛 폭발 = 갇힌 한 명에게 24인 쉐어', 'Stellar Burst', '별빛 폭발', '한 명이 엘드나슈 곁으로 끌려가 크리스탈에 갇힘 → 그 사람에게 쉐어 표시 → 세 연합이 모두 모여 나눠 받음 · 전체 피해가 겹친 만큼 경감도 함께 · 대상은 예시', [
        ['[별빛 폭발] D4가 엘드나슈 앞으로 끌려가 갇힘: 모두 그쪽으로 모일 준비.', { s: '끌려가 갇힘', cast: '별빛 폭발', face: 180, mk: ['D4'], mkc: GRN, mv: { D4: [0, 74], T1: [-50, 44], T2: [50, 44], D1: [-34, 48], D2: [34, 48], H1: [-46, 60], H2: [46, 60], D3: [-26, 64] }, kb: { from: C0, who: ['D4'], d: -30, arrow: true, wall: false } }, [HOLE(0, 1, 1), U(PRI, [0, 44], 8, '#a0f0f0'), ALU('B', [-60, 82], 11), ALU('C', [60, 82], 11)]],
        ['[별빛 폭발] 세 연합이 D4 둘레에 모여 나눠 받음: 경감도 함께.', { s: '24인 쉐어', cast: '별빛 폭발', face: 180, mk: ['D4'], mkc: GRN, tint: HOLY, mv: SH([0, 44], 'D4', 14, []) }, [U(PRI, [0, 44], 8, '#a0f0f0'), cir([0, 50], 40, 'safe'), ALU('B', [-29, 61], 9), ALU('C', [29, 61], 9)]]
      ], { kp: ['갇힌 사람에게 모이기'], roles: { T1: '파티 경감', H1: '광역 치유', H2: '보호막' } }),

      C('삼연속 고대마법 ① 플러드 = 멀리 → 안으로 → 번지는 고리', 'Ancient Triad · Flood / Quake / Flare', '삼연속 고대마법', '세 가지가 한꺼번에: ① 한 줄 세 칸(퀘이크 = 모래늪, 오래 밟으면 전멸 / 프리즈 = 미끄러지는 얼음) ② 5m 원들(플레어 = 불구슬이 앞으로 폭 6m 직선 / 버스트 = 번개 구슬) ③ 가운데(플러드 = 멀수록 덜 아픔 → 8m → 바깥으로 번지는 고리 / 토네이도) → ③부터 피함 · 자리는 예시', [
        ['[플러드 + 퀘이크 + 플레어] 동쪽 줄은 모래늪, 5m 원 셋, 가운데는 멀리: 남서쪽 구석으로.', { s: '멀리', cast: '삼연속 고대마법', face: 180, tint: WTR, mv: GP([-74, 84], 12, 13) }, [HOLE(0, 1, 3), hold(band([67, -100], [67, 100], SQ, 'bad', { c: '#c09850' }), 3), cir(C0, 62), [[-68, 46], [8, 78], [-70, -62]].map(p => cir(p, m5(5)))]],
        ['[플러드] 이어서 가운데 8m: 원 바로 밖에서 기다리며 불구슬 방향을 봄.', { s: '바로 밖', cast: '플러드', by: null, face: 180, tint: WTR, mv: LS([[-28, 43], [26, 38], [-14, 40], [12, 40], [-20, 56], [18, 54], [-6, 55], [6, 53]]) }, [cir(C0, m5(8)), [[-68, 46], [8, 78], [-70, -62]].map((p, i) => hold(U(NM(FLM, i), p, 7, '#ff7030', i ? { nl: 1 } : {}), 1)), band([-68, -100], [-68, 100], m5(6), 'warn'), band([-100, 78], [33, 78], m5(6), 'warn'), band([-100, -62], [-33, -62], m5(6), 'warn')]],
        ['[플러드 + 플레어] 8~16m 고리와 불 직선: 방금 터진 가운데로.', { s: '안으로', cast: '플레어', by: FLM, face: 180, tint: FIRE, mv: RG(C0, 23, 22.5) }, [don(C0, m5(8), m5(16)), band([-68, -100], [-68, 100], m5(6)), band([-100, 78], [33, 78], m5(6)), band([-100, -62], [-33, -62], m5(6))]],
        ['[플러드] 고리가 16~24m, 그 바깥으로 번짐: 가운데에 머묾.', { s: '번져 나감', cast: '플러드', by: null, face: 180, tint: WTR }, [don(C0, m5(16), m5(24))]]
      ], { kp: ['가운데 기술부터', '원 밖 → 안'], roles: { H1: '광역 치유' }, fx: [['d', '침하', '모래늪을 밟음', '짧음', '끝나기 전에 나오지 않으면 전멸']] }),

      C('삼연속 고대마법 ② 토네이도 = 끌려올 만큼 멀리', 'Ancient Triad · Tornado / Freeze / Burst', '토네이도', '토네이도 = 가운데로 16m 끌려간 뒤 발밑 5m → 끝 가까이에 있다가 끌려와도 원 밖에 섬 → 작은 바람이 돌아다니니 닿지 않게 · 버스트 뒤의 번개 구슬은 줄이 이어진 사람을 쫓아옴 → 따라잡히지 않게 달림 · 얼음 칸에서는 미끄러짐 · 자리는 예시', [
        ['[토네이도 + 프리즈 + 버스트] 남쪽 줄은 얼음, 5m 원 둘: 구멍 위를 지나지 않을 북쪽과 동쪽 끝으로.', { s: '끝으로', cast: '토네이도', face: 180, tint: WND, mv: LS([[-78, -94], [94, -78], [-42, -94], [94, -2], [-60, -94], [94, -38], [60, -94], [94, 30]]) }, [HOLE(0, 1, 3), hold(band([-100, 67], [100, 67], SQ, 'buf', { c: ICE }), 3), cir(C0, m5(5), 'warn'), [[-52, -46], [50, 14]].map(p => cir(p, m5(5), 'warn'))]],
        ['[토네이도] 16m 끌려감: 멀리 있었으면 가운데 원에 닿지 않음.', { s: '끌려감', cast: '토네이도', by: null, face: 180, tint: WND, kb: { from: C0, d: -66.7, arrow: true, wall: false } }, [cir(C0, m5(5))]],
        ['[토네이도 + 버스트] 작은 바람 셋이 돌아다니고 번개 구슬이 줄로 이어짐: D1 · D4가 달아남.', { s: '달아나기', cast: '토네이도', by: null, face: 180, mk: ['D1', 'D4'], mkc: PUR, mv: { T1: [-30, -66], T2: [48, 6], H1: [-10, -62], H2: [46, 22], D2: [28, 24], D3: [10, -62], D1: [-88, -72], D4: [88, -66] } }, [[[-24, -28], [30, -24], [4, 44]].map((p, i) => cir(p, m5(3))), [[-24, -28], [30, -24], [4, 44]].map((p, i) => U(NM(WIN, i), p, 8, '#90d8b0', i ? { nl: 1 } : {})), U(LEV, [-52, -46], 7, '#b0a0ff'), U(LEV + '#2', [58, 30], 7, '#b0a0ff', { nl: 1 }), te(LEV, 'D1', [-52, -46], [-88, -72], PUR), te(LEV + '#2', 'D4', [58, 30], [88, -66], PUR)]]
      ], { kp: ['끝에서 끌려오기', '번개 줄은 달아나기'], fx: [['d', '마비', '번개 구슬에 닿음', '', '에스나로 해제']] }),

      C('가이아 격류 두 번 → 크로노스 선회 / 우라노스 직하', 'Gaea Stream ×2', '가이아 격류', '후반의 가이아 격류는 첫 줄이 나아가는 사이 같은 자리에서 둘째 줄이 또 시작 → 첫 줄 자국으로 들어갔다가 둘째 줄이 오기 전에 한 칸 바깥 자국으로 → 끝나면 크로노스 선회나 우라노스 직하 · 이 뒤로 앞의 기술이 되풀이됨 · 뒤에 오는 기술은 예시', [
        ['[가이아 격류] 첫 줄: 줄 바로 앞에서 기다림.', { s: '첫 줄', cast: '가이아 격류', face: 180, mv: LANE(-26) }, [HOLE(0, 1, 4), STRM(0)]],
        ['[가이아 격류] 한 칸 나아감: 첫 줄 자국으로.', { s: '자국으로', cast: '가이아 격류', face: 180, mv: LANE(-8.3) }, [STRM(1)]],
        ['[가이아 격류] 둘째 줄이 같은 자리에서 시작: 한 칸 바깥 자국으로.', { s: '둘째 줄 시작', cast: '가이아 격류', face: 180, mv: LANE(-25) }, [STRM(2), STRM(0)]],
        ['[가이아 격류] 둘째 줄도 나아감: 다시 안쪽 자국으로.', { s: '다시 안으로', cast: '가이아 격류', face: 180, mv: LANE(-8.3) }, [STRM(3), STRM(1)]],
        ['[크로노스 선회] 카드 모양을 바로 확인: 원기둥이면 엘드나슈에게 붙음.', { s: '카드 확인', cast: '크로노스 선회', face: 180, form: { [EL]: '원기둥' }, tint: WTR, mv: RG(C0, 20) }, [don(C0, m5(6), 150)]]
      ], { kp: ['줄 자국 사이를 오감', '끝나면 카드 모양'] })
    ] };

  H.add({
    key: 'dtva2', raid: '산도리아: 두 번째 반향세계', en: ["san d'oria: the second walk", "san d'oria", 'echoes of vanadiel 2'], names: ['산도리아: 두 번째 반향세계', '산도리아', '바나딜 2'], lv: 100,
    BC: { [JK]: '#a08060', [OG]: '#6a8a40', [GN]: '#8a6a40', [KR]: KRC, [ARM]: '#d0b080', [ARC]: '#e0b070', [SEI]: '#40a0c0', [GEN]: '#5080a0', [SUZ]: '#e05040', [BYA]: '#e0e0f0', [FB]: '#ff8040', [ALX]: '#c0a0e0', [DET]: '#8090a0', [UL]: ULC, [OM]: OMC, [EO]: '#80d0ff', [MS]: '#a0e8ff', [SHIP]: '#706860', [KKN]: '#8060a0', [ALK2]: '#a07a50', [ASC]: '#b08a60', [BAN]: '#b0b0e0', [KM]: KMC, [EST]: '#ffe8a0', [CRY]: '#f06040', [EL]: ELC, [FLM]: '#ff7030', [LEV]: '#b0a0ff', [WIN]: '#90d8b0', [PRI]: '#a0f0f0', [ALN.B]: ALC.B, [ALN.C]: ALC.C, [ALT.B]: ALC.B, [ALT.C]: ALC.C },
    ov: { title: '한눈에 보는 산도리아: 두 번째 반향세계', one: '신의의 기린 · 알테마와 오메가 · 캄라나트를 지나 엘드나슈와 겨루는 24인 연합 레이드. 먼저 보여 준 것을 외워 뒤집는 싸움',
      lines: ['**신의의 기린** = 몸이 친 다음 팔이 침 · 사신 넷 가운데 하나', '**알테마 · 오메가** = 거울에 꺾이는 광선 · 불타는 배에서 탈출', '**캄라나트** = 담은 속성만 크게 · 밀릴 곳은 다리', '**엘드나슈** = 카드 모양 · 십자 칸 · 구멍과 자리 바꿈'],
      wipe: '획린 전에 거대 팔 둘을 못 부숨',
      text: '보스 넷과 길목 싸움. 론폴 → 신의의 기린(양손 강타 · 앞뒤 불 · 사신 소환 · 연계 공격 · 탱커 탑과 거대 팔) → 비공정 → 공포의 알테마 · 경외의 오메가(구체와 사격 · 견인 광선 · 대지 미사일 · 거울 · 탈출 · 화학 폭탄) → 쿠핌 → 캄라나트(마법검 · 광륜검 · 대풍차 · 크리스탈 · 분신과 방패) → 엘드나슈(카드 · 워프 · 가이아 격류 · 복제 · 낙원의 환영 · 24인 쉐어 · 삼연속 고대마법).',
      flow: [['신의의 기린', '몸 → 팔', '사신 소환', KRC], ['알테마 · 오메가', '꺾이는 광선', '배 탈출', ULC], ['캄라나트', '담은 속성', '다리로 밀림', KMC], ['엘드나슈', '카드 모양', '칸 아홉', ELC]] },
    PH: WALK(CUT(chain([A1, A2, A3, A4, A5]))),
    GL: [
      ['양손 강타', '어디로 피해?', '기린이 친 자리로 다시 들어감. 끝의 가운데 줄은 두 번 다 안전할 때도 있음.'],
      ['진홍 수수께끼', '앞이야 뒤야?', '입에 불 = 앞 절반 · 꼬리 빛 = 뒤 절반.'],
      ['치명적 구속', '누가 들어가?', '탱커 셋이 탑 하나씩. 나머지 하나는 알샤알이 맡음.'],
      ['마나 반사판', '어디로 꺾여?', '구체에서부터 따라가 거울에 닿으면 90도.'],
      ['마법검', '무엇을 외워?', '검에 담은 속성. 그 속성만 크게 퍼짐.'],
      ['방패 가격', '어디로 밀려?', '세 갈래 다리 쪽. 넉백 무시를 써도 됨.'],
      ['크로노스 선회', '밖이야 안이야?', '카드가 달걀 모양 = 밖 · 원기둥 = 안. 그다음 카드가 모인 쪽의 반대.'],
      ['낙원의 환영', '어느 칸?', '구멍과 이어진 칸에서 내려오고, 십자는 바뀐 자리로 셈.']
    ],
    EV: [
      ['va2b', 12, '스톤가 IV', 'aoe', null, 0, 0],
      ['va2c', 12, '이온 유출', 'aoe', null, 1, 0], ['va2c', 17, '반물질', 'tb', 'T1', 1, 1], ['va2c', 154, '공성포', 'big', null, 6, 0], ['va2c', 160, '초파동 광선', 'aoe', null, 6, 2], ['va2c', 217, '화학 폭탄', 'big', null, 8, 0],
      ['va2d', 11, '약동하는 검', 'aoe', null, 1, 0], ['va2d', 78, '강력 베기', 'tb', 'T1', 2, 2], ['va2d', 106, '약동하는 검', 'aoe', null, 1, 0], ['va2d', 150, '충격파', 'aoe', null, 4, 0], ['va2d', 165, '천계황림검', 'big', null, 4, 2], ['va2d', 249, '배니시 IV', 'big', null, 6, 2], ['va2d', 259, '강력 베기', 'tb', 'T1', 7, 0], ['va2d', 328, '약동하는 검', 'aoe', null, 1, 0],
      ['va2e', 11, '우라노스 직하', 'tb', 'T1', 0, 0], ['va2e', 41, '와류', 'big', null, 1, 0], ['va2e', 221, '별빛 폭발', 'big', null, 6, 1], ['va2e', 274, '우라노스 직하', 'tb', 'T1', 0, 0], ['va2e', 392, '별빛 폭발', 'big', null, 6, 1]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '콘텐츠 · 몹 · 기술 이름(번호로 맞춤) · 범위'],
      ['영문 위키(consolegameswiki) · San d\'Oria: The Second Walk', "https://ffxiv.consolegameswiki.com/wiki/San_d'Oria:_The_Second_Walk", '기술 설명 · 대처'],
      ['공개 장판 자료(BossMod)', 'https://github.com/awgil/ffxiv_bossmod', '장판 크기 · 경기장 모양 · 시간 순서'],
      ['공개 장판 자료(BossMod Reborn)', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '탑 · 거울 · 대지 미사일 · 고리 순서'],
      ['일본어 글 공략(Game8) · サンドリア：ザ・セカンドウォーク', 'https://game8.jp/ff14/700025', '대기 자리 · 피하는 순서']
    ],
    VID: [],
    audit: '이름은 모두 한섭 게임 데이터의 번호로 맞춤(콘텐츠 1058). 시간은 공개 모듈(BossMod)의 순서표를 더한 값, 장판 크기와 각도는 게임 데이터의 범위 값과 같은 모듈을 서로 맞춰 봄. 대처는 영문 위키와 일본어 글 공략(Game8)으로 확인함. 예시로 그린 것: 사신이 나오는 차례 · 청룡이 서는 구석 · 물줄기 금 · 불덩이 · 백호 벽 순서 · 에너지 구체와 거울과 대지 미사일 무늬 · 비공정이 덮치는 쪽 · 예측 사격 원 · 화학 폭탄이 도는 방향 · 마법검의 속성과 부채꼴/줄 자리 · 크리스탈 자리와 색 차례 · 분신 방향 · 빛나는 칸 · 고대마법 자리. 쉐어 원은 여러 명이 보이게 실제보다 넓게 그림. 자료끼리 다른 것: 버스트는 게임 데이터 5m(공개 모듈 7m) → 5m로 그림. 플러드 넷째 고리는 24~36m. 에너지 구체는 위키에 셋으로 적혀 있으나 줄 폭 16m 셋이면 판이 다 막혀 둘로 그림. 확인 못 함: 조각된 거대 팔과 알샤알이 맡는 탑의 정확한 자리 · 오른손/왼손 강타 원의 어긋난 거리 · 견인 구역 뒤 원 자리 · 별빛 폭발 쉐어 반경(게임 데이터는 24m) · 버스트와 마비가 나오는 조건 · 징계 시각 · 되풀이 구간의 정확한 순서 · 연합마다 맡는 자리의 한섭 관행. 한섭 글 공략은 찾지 못함(산도리아 영상 글 하나만 있음). 공개 타임라인(cactbot)에 산도리아가 없음. 전투 기록이 아직 없어 다시보기 채점(일치율)은 첫 기록이 들어온 뒤에 함.'
  });
})();

