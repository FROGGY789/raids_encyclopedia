/* 쥬노: 첫 번째 반향세계 (황금 연합 1 · 24인) 공략 자료
 * 이름은 한섭 게임 데이터(ffxiv-datamining-ko)의 번호로 맞춤 — 콘텐츠 1015 · 프리슈 13351 · 파프니르 13662 · 아크 엔젤 13640~13645 · 어둠의 왕 13653 · 왕의 어둠 13654
 * 좌표: 가운데 [0,0] · 북쪽이 위(−y) · 반지름 / 반폭 100 · 각도 0°=북, 90°=동(시계 방향)
 * 경기장: 프리슈 = 네모(반폭 35m) · 파프니르 = 둥근 판 30m · 아크 엔젤 = 둥근 판 25m · 어둠의 왕 = 둥근 판 30m(발판 넷: 가운데에서 16.2m · 반지름 8m · 다리 폭 4m). 보스마다 1m 크기가 다름.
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
    const start = o.start || LAST, d = [...BASED(), ...(o.D || []).flat(3).map(v => Object.assign({}, v))], steps = [], seq = [], sw = {}, cur = Object.assign({}, start);
    if (BOLD !== BASED) { BAT = {}; BOLD = BASED; } d.forEach(v => { if (v && v.b && BAT[v.b]) v.xy = BAT[v.b]; });
    const BB = (d.find(v => v && v.b && v.look === undefined) || {}).b; // 보스 방향(face)은 사람 모양 보스에게 안 먹혀서 uface 로도 적음
    S.forEach(([t, q0, z], i) => { const q = Object.assign({ mk: [] }, q0), n = i + 1; steps.push(t);
      if (q.cast && q.by === undefined && BY) q.by = BY; if (q.by === null) delete q.by; if (q.face === undefined && FACE != null) q.face = FACE; if (q.sw) { sw[i] = q.sw; delete q.sw; } if (q.face === null) delete q.face; if (BB && q.face !== undefined) q.uface = Object.assign({ [BB]: q.face }, q.uface);
      Object.entries(q.mv || {}).forEach(([r, v]) => { const p = pt(v); if (p) cur[r] = p; });
      if (q.mk === 'all') q.mk = R8.slice();
      (z || []).flat(3).forEach(v => { const e = Object.assign({}, v), hh = e._h || 0; delete e._h; e.sq = n; if (hh !== 99) e.gq = n + hh + (hh ? 1 : 0); if (e.on && !e.xy) e.xy = cur[e.on]; if (e.wu) { e.a = cur[e.wu]; }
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
  const REP = '고블린 모형', SLM = '선봉 슬라임', PATH = '선봉 길잡이', PR = '아득한 주박의 프리슈', LR = '빛나는 잔해', ROD = '노란 막대', CRB = '강도게', SPI = '나무껍질거미', GOB = '장로 구부', DCP = '죽음 갓버섯', AQ = '아쿠아리우스', FN = '파프니르', DT = '화살잠자리', GW = '휩쓰는 바람', BW = '맹렬한 바람',
    GRK = '땅지킴이', SPR = '물뿌리개', DES = '독재자', HM = '아크 엔젤 HM', GK = '아크 엔젤 GK', TT = '아크 엔젤 TT', MR = '아크 엔젤 MR', EV = '아크 엔젤 EV', SHD = '아크 실드', ORB = '월광 구슬', FLW = '화차 꽃', LOR = '빛 구슬', SLD = '어둠의 왕', SHA = '왕의 어둠', SPK = '주황 가시';
  const TRC = '#5a8a6a', PRC = '#d070b0', FNC = '#c8602c', AAC = '#7a7a94', SLC = '#6a4ad0', MRC = '#e8705a', TTC = '#4a90e0', GKC = '#5ac878', HMC = '#c0a0e0', EVC = '#d8c070';

  /* ---------- 1. 준비 · 쥬노 하층 ---------- */
  BASED = () => []; BY = REP; FACE = null;
  const m0 = v => r1(v * 4);
  const A1 = { id: 'va1a', name: '준비 · 추천 징 · 하층', color: TRC,
    wake: '24인 연합 레이드. 연합 셋(A · B · C)이 보스 넷을 차례로 지나감 · 그림의 여덟 명은 내 연합.',
    cards: [
      C('준비 · 추천 징 · 기본 자리', 'Waymarks · Default spots', '', '연합 셋(A · B · C)이 함께 싸움 · 그림의 여덟 명은 내 연합(A로 봄) · 연합마다 탱커 1 · 힐러 2 · 딜러 5라서 그림의 T2는 이웃 연합 탱커로 봄 · 징은 예시', [
        ['[추천 징] A 북 · B 동 · C 남 · D 서 · 1~4 사이(예시): 안전한 쪽을 부를 때 씀.', { s: '징 찍기', mv: RG(C0, 58) }],
        ['[기본 자리] 남쪽에 연합끼리 모여 출발: 보스마다 탱커 한 명만 어그로를 켬.', { s: '기본 자리', mv: GP([0, 34], 14, 14) }, [ALU('B', [-54, 44]), ALU('C', [54, 44])]]
      ], { start: RG(C0, 74), D: RMK, kp: ['연합마다 한 무리', '보스 어그로는 한 명'], roles: { T1: '보스를 북쪽에서 잡음', T2: '이웃 연합 탱커' } }),

      C('쥬노 하층: 고블린 모형 · 선봉 슬라임 → 선봉 길잡이', 'Goblin Replica · Slimes · Pathfinder', '지진 발구르기', '고블린 모형은 한 명 발밑에 5m 원(지진 발구르기) · 선봉 길잡이는 3m 폭탄(폭탄 던지기)과 한 명 돌진(고블린 돌진) · 슬라임까지 한곳에 모아 광역으로 잡음 · 자리는 예시', [
        ['[지진 발구르기] 고블린 모형과 선봉 슬라임을 모음: 발밑 5m 원은 옆으로 비킴.', { s: '모아 잡기', cast: '지진 발구르기', by: REP, uface: { [REP]: 'T1' }, mv: { T1: [0, -46], T2: [30, -38], D1: [-24, 16], D2: [22, 18], H1: [-52, 50], H2: [40, 54], D3: [-58, 12], D4: [58, 22] }, tg: TGT(REP) }, [U(REP, [0, -18], 11, '#c89050'), US(SLM, [[-20, -30], [20, -28], [24, -6]], 6, '#60c090'), cir([-36, 32], m0(5) - 4)]],
        ['[폭탄 던지기] 선봉 길잡이가 던진 3m 폭탄: 원 밖으로 한 걸음.', { s: '폭탄', cast: '폭탄 던지기', by: PATH, uface: { [PATH]: 'T1' }, mv: { T1: [-8, -40], D2: [16, 26], D4: [62, 34], H2: [44, 66] }, tg: TGT(PATH) }, [U(PATH, [4, -14], 8, '#d0a060'), cir([36, 40], m0(3)), te(PATH, null, [4, -14], [36, 40], ORA)]]
      ], { kp: ['발밑 원에서 비키기'], roles: { T1: '쫄을 모음' } })
    ] };

  /* ---------- 2. 프리슈 (네모 · 반폭 35m) ---------- */
  const m1 = v => r1(v * 100 / 35), q1 = (x, y) => [m1(x), m1(y)];
  BASED = () => [{ arena: 'rect', w: 100, h: 100, rail: false }, U(PR, C0, 11, PRC)]; BY = PR; FACE = 'T1';
  const HP = { T1: [0, -34], T2: [26, -30], D1: [-22, 20], D2: [22, 20], H1: [-32, 46], H2: [32, 46], D3: [-11, 54], D4: [11, 54] };
  const KP = [0, -34], RINGS = (c, h) => [[9, YEL], [18, ORA], [27, PUR]].map(([r, col]) => hold(ringL(c, m1(r), col), h));
  const THN = [[-15, -5, 5, 15], [-5, -15, 15, 5], [-5, 25, 25, 35], [25, 5, 35, 35], [-25, -35, 5, -25], [-35, -35, -25, -5]].map(s => s.map(m1)), THORN = (k, o) => COMP(THN, k, o);
  const RODS = [q1(-15, -15), q1(15, 15)], RD1 = [[0, 1, 13], [0.87, -0.5, 9], [-0.87, -0.5, 5]], RD2 = [[0, -1, 13], [0.87, 0.5, 5], [-0.87, 0.5, 9]];
  const STEP = n => [[RODS[0], RD1], [RODS[1], RD2]].flatMap(([o, ds]) => n ? ds.filter(d => d[2] > n).map(([x, y]) => [r1(o[0] + x * m1(4) * n), r1(o[1] + y * m1(4) * n)]) : [o]).filter(p => Math.abs(p[0]) < 100 && Math.abs(p[1]) < 100).map(p => cir(p, m1(6)));
  const ORBI = [-10, 10].flatMap(x => [-10, 10].map(y => q1(x, y))), ORBO = [-29, -10, 10, 29].flatMap(x => [-29, -10, 10, 29].filter(y => Math.abs(x) > 20 || Math.abs(y) > 20).map(y => q1(x, y)));
  const A2 = { id: 'va1b', name: '프리슈', color: PRC,
    wake: '난간 없는 네모 판(반폭 35m)이라 밀려서 떨어질 수 있음. 팔을 돌리는 횟수(한 번 · 두 번 · 세 번)를 세는 것이 핵심.',
    cards: [
      C('배니시가(전체) → 너클 샌드위치 → 착륙 = 고리 밖 → 안', 'Banishga · Knuckle Sandwich · Brittle Impact', '너클 샌드위치', '바닥에 겹고리 셋(노랑 9m · 주황 18m · 보라 27m) → 프리슈가 팔을 돌린 횟수(1 · 2 · 3)만큼 큰 고리까지 원이 터지고, 바로 이어 그 바깥 전부가 터짐 → 고리 바로 밖에서 기다렸다가 안으로 · 횟수는 예시', [
        ['[배니시가] 전체 피해: 광역 치유.', { s: '전체', cast: '배니시가', tint: HOLY, mv: HP, tg: TGT(PR) }],
        ['[너클 샌드위치] 겹고리 셋이 보이고 팔을 두 번 돌림(예시): 둘째 주황 고리 바로 밖으로.', { s: '횟수 세기', cast: '너클 샌드위치', bm: { [PR]: KP }, face: 180, mv: GP([0, 42], 14, 14) }, [RINGS(KP, 2)]],
        ['[너클 샌드위치] 주황 고리 안이 터짐: 밖이면 안전.', { s: '안쪽 터짐', cast: '너클 샌드위치', face: 180 }, [cir(KP, m1(18))]],
        ['[착륙] 곧바로 주황 고리 바깥 전부: 방금 터진 안쪽으로 뛰어듦.', { s: '안으로', cast: '착륙', face: 180, mv: GP([0, 1], 14, 12) }, [don(KP, m1(18), 200)]]
      ], { kp: ['팔 돌린 횟수 = 고리 크기', '밖에서 기다렸다 안으로'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('개량 곤륜팔상각(탱커 셋 쉐어) → 홀리(산개)', 'Nullifying Dropkick · Holy', '개량 곤륜팔상각', '개량 곤륜팔상각 = 어그로 탱커에게 6m 쉐어 → 세 연합의 탱커가 함께 받음 · 홀리 = 여러 명에게 6m 원, 맞으면 빛에 약해져 겹쳐 맞으면 쓰러짐 · 대상은 예시', [
        ['[개량 곤륜팔상각] 탱커 셋이 한 원에: T1에게 T2와 연합 C 탱커가 붙어 나눠 받음.', { s: '탱커 셋', cast: '개량 곤륜팔상각', bm: { [PR]: C0 }, mk: ['T1'], mkc: RED, mv: Object.assign({}, HP, { T1: [0, -40], T2: [12, -40] }) }, [on('T1', m1(6), 'safe'), ALK('C', [-11, -40])]],
        ['[홀리] H2 · D3 · D4에게 산개 원: 서로 겹치지 않게 벌림.', { s: '산개', cast: '홀리', mk: ['H2', 'D3', 'D4'], mkc: GOL, mv: { T1: [0, -34], T2: [26, -30], H2: [70, 30], D3: [-70, 34], D4: [0, 78], H1: [-28, 34], D1: [-24, 16], D2: [24, 14] }, sw: '두 원에 겹쳐 맞으면 거의 쓰러짐.' }, [['H2', 'D3', 'D4'].map(r => on(r, m1(6)))]]
      ], { start: HP, kp: ['탱커 셋은 모이기', '홀리는 벌리기'], roles: { T1: '쉐어 자리 · 경감', T2: '함께 받기' }, fx: [['d', '빛속성 저항 감소', '홀리에 맞음', '', '겹쳐 맞으면 큰 피해']] }),

      C('배니시 폭풍 = 막대에서 세 방향으로 번지는 원', 'Banish Storm', '배니시 폭풍', '노란 막대가 박히고 막대마다 화살표 셋 → 6m 원이 막대 자리부터 화살표 쪽으로 4m씩 번져 나감 → 막대끼리 멀리 떨어진 사이에서 화살표가 오지 않는 자리를 찾음 · 막대 자리는 예시', [
        ['[배니시 폭풍] 막대 둘에서 화살표가 셋씩: 어느 화살표도 지나지 않는 가운데 세로줄로.', { s: '화살표 읽기', cast: '배니시 폭풍', mv: { T1: [0, -26], T2: [14, -36], D1: [-18, 4], D2: [18, 0], H1: [-8, 38], H2: [10, 38], D3: [-12, 24], D4: [12, 24] } }, [hold(U(ROD, RODS[0], 6, YEL), 2), hold(U(ROD + '#2', RODS[1], 6, YEL, { nl: 1 }), 2), [[RODS[0], RD1], [RODS[1], RD2]].flatMap(([o, ds]) => ds.map(([x, y]) => hold(arr([o[0] + x * 9, o[1] + y * 9], [o[0] + x * 40, o[1] + y * 40], 6), 1)))]],
        ['[배니시] 막대 자리부터 6m 원이 터짐: 한 번에 4m씩 화살표 쪽으로 나아감.', { s: '번지기 시작', cast: '배니시', by: null }, [STEP(0), STEP(2)]],
        ['[배니시] 원들이 끝까지 지나감: 다 끝날 때까지 가운데를 지킴.', { s: '끝까지', cast: '배니시', by: null, mv: { D1: [-16, 10], D2: [16, -6] } }, [STEP(4), STEP(7)]]
      ], { kp: ['화살표가 없는 자리'] }),

      C('금강 가시 → 나찰칠성권 = 구석을 등지고 밀리기', 'Crystalline Thorns · Auroral Uppercut', '나찰칠성권', '가시가 판을 덮고 가운데 겹친 두 네모와 마주 보는 두 구석(ㄱ자)만 비어 있음 → 팔 돌린 횟수만큼 멀리 밀림(1번 12m · 2번 25m · 3번 38m) → 한 번이면 보스 곁에서 네모가 긴 쪽으로 짧게, 두 번 · 세 번이면 ㄱ자 구석으로 · 가시에 떨어지면 기절 + 지속 피해 · 방향은 예시', [
        ['[금강 가시] 가운데 겹친 두 네모와 두 구석만 비어 있음: 먼저 가운데로 들어감.', { s: '가운데로', cast: '금강 가시', mv: { T1: q1(4, -12), T2: q1(12, -4), D1: q1(-12, 4), D2: q1(11, -11), H1: q1(-4, 12), H2: q1(3, -7), D3: q1(-11, 11), D4: q1(-3, 7.5) } }, [THORN('warn')]],
        ['[나찰칠성권] 팔을 두 번 돌림(예시): 빈 구석 쪽으로 보스 곁에 비스듬히 섬.', { s: '구석을 등짐', cast: '나찰칠성권', mv: { T2: q1(10, 4), D2: q1(6.5, 3.9), H2: q1(3.9, 6.5), D4: q1(4, 10), T1: q1(-4, -10), D1: q1(-6.5, -3.9), H1: q1(-10, -4), D3: q1(-3.9, -6.5) } }, [THORN('bad'), arr(q1(6, 6), q1(23, 23), 8, GRN), arr(q1(-6, -6), q1(-23, -23), 8, GRN)]],
        ['[나찰칠성권] 25m 밀려나 구석 ㄱ자 안에 내려섬: 판 밖으로 넘지 않게.', { s: '밀림', cast: '나찰칠성권', tint: FLASH, kb: { from: C0, d: m1(25), arrow: true, wall: false } }, [THORN('bad')]]
      ], { kp: ['한 번 = 가운데에 남기', '두 번 · 세 번 = 구석으로'], fx: [['d', '기절 · 지속 피해', '가시에 닿음', '', '밀릴 방향을 먼저 맞춤']] }),

      C('배니시가 IV → 폭발 = 빛난 구슬부터 차례로', 'Banishga IV · Explosion', '폭발', '배니시가 IV = 전체 피해 + 빛나는 잔해(구슬)가 격자로 깔림 → 안쪽이나 바깥쪽 구슬이 먼저 커지며 빛나고 8m 원으로 터짐, 이어서 나머지 차례 → 먼저 빛난 구슬에서 멀리, 터진 자리로 · 구슬 자리와 차례는 예시', [
        ['[배니시가 IV] 전체 피해와 함께 빛나는 잔해가 깔림: 먼저 커지는 구슬을 찾음.', { s: '구슬 깔림', cast: '배니시가 IV', tint: HOLY, mv: Object.assign({}, HP, { T2: [12, -42], D1: [-10, 20], D2: [10, 20] }) }, [ORBI.map((p, i) => hold(U(NM(LR, i), p, 7.5, GOL, i ? { nl: 1 } : {}), 0)), ORBO.map((p, i) => hold(U(LR + '#' + (i + 5), p, 6, GOL, { nl: 1 }), 1))]],
        ['[폭발] 안쪽 구슬부터 터짐(예시): 바깥쪽 구슬 사이로 빠짐.', { s: '안쪽 먼저', cast: '폭발', by: LR + '#5', mv: GP([0, 68], 12, 12) }, [ORBI.map(p => cir(p, m1(8)))]],
        ['[폭발] 이어서 바깥쪽이 터짐: 이미 터진 안쪽으로.', { s: '터진 자리로', cast: '폭발', by: null, mv: GP([0, 27], 12, 14) }, [ORBO.map(p => cir(p, m1(8)))]]
      ], { kp: ['먼저 빛난 구슬의 반대', '터진 자리로'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('몽상아수라권 = 24인이 한 탑에서 8연타', 'Asuran Fists', '몽상아수라권', '6m 탑 하나에 세 연합 24인이 모두 들어가 여덟 번을 함께 받음 → 광역 경감과 치유를 이어 씀 · 그림은 세 연합이 보이게 탑을 넓게 그림 · 탑 자리는 예시', [
        ['[몽상아수라권] 탑 하나가 나타남: 세 연합이 모두 그쪽으로.', { s: '탑 하나', cast: '몽상아수라권', mv: Object.assign({}, HP, { T1: [0, -22] }) }, [cir([0, 52], 32, 'warn', { c: ORA }), ALU('B', [-62, 34], 12), ALU('C', [62, 34], 12)]],
        ['[몽상아수라권] 24인이 한 탑에 모여 여덟 번을 버팀: 경감과 광역 치유를 이어서.', { s: '8연타', cast: '몽상아수라권', tint: FLASH, mv: RC1([0, 42], 12.4) }, [cir([0, 52], 32, 'safe'), ALU('B', [-17, 67], 9), ALU('C', [17, 67], 9)]]
      ], { kp: ['모두 한 탑으로', '경감은 나눠서'], roles: { T1: '파티 경감', H1: '광역 치유', H2: '보호막', D1: '경감' } }),

      C('되풀이 = 앞의 기술이 둘씩 겹침', 'Later combinations', '배니시 폭풍', '배니시가 IV는 너클 샌드위치와, 배니시 폭풍은 막대 셋으로 늘어 금강 가시와 함께 나옴 → 먼저 끝나는 것부터 하나씩 · 겹치는 차례와 자리는 예시', [
        ['[배니시가 IV] 구슬과 너클 샌드위치가 함께: 바깥 구슬이 터지고 팔은 한 번이면 노란 고리 바로 밖.', { s: '구슬 + 고리', cast: '배니시가 IV', bm: { [PR]: C0 }, tint: HOLY, mv: RG(C0, 40, 22.5) }, [ORBI.map((p, i) => U(NM(LR, i), p, 5, GOL, i ? { nl: 1 } : {})), ORBO.map(p => cir(p, m1(8))), cir(C0, m1(9))]],
        ['[배니시 폭풍] 막대 셋과 가시가 함께: 가운데로 들어가되 막대 화살표에서 비켜 섬.', { s: '막대 셋 + 가시', cast: '배니시 폭풍', mv: { T1: q1(3, -12.5), T2: q1(8, -9), D1: q1(-8, -2.5), D2: q1(8.5, -3), H1: q1(-6, 3), H2: q1(3, -7), D3: q1(-1, 6.3), D4: q1(5.6, 2) } }, [THORN('warn'), [[RODS[0], RD1], [RODS[1], RD2], [q1(0, 15), [[0, 1, 5], [0.87, -0.5, 10], [-0.87, -0.5, 10]]]].map(([o, ds], i) => [U(NM(ROD, i), o, 6, YEL, i ? { nl: 1 } : {}), ds.map(([x, y]) => arr([o[0] + x * 9, o[1] + y * 9], [o[0] + x * 34, o[1] + y * 34], 6))])]],
        ['[나찰칠성권] 원이 모두 지나간 뒤 구석을 등지고 밀림: 급하게 먼저 서지 않음.', { s: '원 뒤에 밀림', cast: '나찰칠성권', mv: { T2: q1(10, 4), D2: q1(6.5, 3.9), H2: q1(3.9, 6.5), D4: q1(4, 10), T1: q1(-4, -10), D1: q1(-6.5, -3.9), H1: q1(-10, -4), D3: q1(-3.9, -6.5) }, kb: { from: C0, d: m1(25), arrow: true, wall: false } }, [THORN('bad')]]
      ], { kp: ['먼저 끝나는 것부터'] })
    ] };

  /* ---------- 3. 보야다 나무 길목 · 파프니르 (둥근 판 30m) ---------- */
  const m2 = v => r1(v * 100 / 30);
  const EDGE = c => Object.assign(don(C0, 97, 104, 'bad', { c, clip: 0 }), { env: 1 });
  BASED = () => []; BY = CRB; FACE = null;
  const FNP = o => U(FN, C0, 16, FNC, o || {});
  const HF = { T1: [0, -40], T2: [32, -32], D1: [-28, 24], D2: [28, 24], H1: [-34, 52], H2: [34, 52], D3: [-12, 58], D4: [12, 58] };
  const AQC = C('보야다 나무: 나무껍질거미 · 강도게 · 장로 구부 → 아쿠아리우스', 'Boyahda Tree', '올려붙이기', '물잠자리의 저주받은 구체 3m · 나무껍질거미의 거미그물 6m · 죽음 갓버섯의 신령버섯 5m는 발밑 원 · 강도게의 거품 세례는 앞 60도 6m · 장로 구부의 올려붙이기는 앞 120도 15m, 두들겨 부수기는 앞 직선 · 아쿠아리우스의 백렬권은 끊기 · 자리는 예시', [
    ['[거미그물] 거미와 강도게 무리: 6m 원 밖으로, 게 앞 부채꼴은 비킴.', { s: '원 + 부채꼴', cast: '거미그물', by: SPI, uface: { [CRB]: 180, [SPI]: 180 }, mv: { T1: [0, -44], T2: [40, -40], D1: [-52, 12], D2: [30, 34], H1: [-34, 56], H2: [34, 60], D3: [-10, 50], D4: [62, 30] } }, [U(SPI, [-24, -12], 8, '#8a6a4a'), U(DCP, [2, -22], 7, '#8a70b0'), U(CRB, [36, -14], 7, '#d07040'), cir([-24, -12], m2(6)), cone([36, -14], 180, 60, m2(6) + 8)]],
    ['[올려붙이기] 장로 구부 앞 120도 넓은 부채꼴: 옆이나 등 뒤로.', { s: '구부 앞', cast: '올려붙이기', by: GOB, uface: { [GOB]: 'T1' }, mv: { T1: [-12, -44], T2: [40, -20], D1: [-22, 14], D2: [22, 14], D3: [-6, 40], H1: [-34, 50] } }, [U(GOB, [0, -14], 13, '#6a8a40'), cone([0, -14], 338, 120, m2(15), 'warn')]],
    ['[백렬권] 아쿠아리우스가 연타를 준비: 바로 끊고, 워터가 7m 원은 비킴.', { s: '끊기', cast: '백렬권', by: AQ, uface: { [AQ]: 'T1' }, mk: ['T1'], mkc: ORA, mv: { T1: [0, -42], T2: [30, -22], D4: [52, 40], H2: [22, 62] } }, [U(AQ, [0, -14], 12, '#4a90b0'), cir([-62, 20], m2(7))]]
  ], { start: HF, kp: ['부채꼴은 옆 · 뒤', '백렬권 끊기'], roles: { T1: '백렬권 끊기(예시)' } });
  let ed1 = { sq: 1, dl: 0.5 }; // 첫 암흑물질 폭발 때 둘레가 위험해짐
  BASED = () => { const e = EDGE('#d07030'); if (ed1) { delete e.env; Object.assign(e, ed1); ed1 = null; } return [e, FNP()]; }; BY = FN; FACE = 'T1';
  const FRONT = { T1: [0, -42], T2: [16, -50], D1: [-18, -56], D2: [0, -58], H1: [-24, -72], H2: [24, -72], D3: [-8, -76], D4: [9, -78] };
  const LAVA = [50, 80, 110, 140, 170, 200, 230, 260, 290, 310].map(a => cir(P(a, 77), 19, 'bad', { c: ORA, nc: 1 }));
  const A3 = { id: 'va1c', name: '파프니르', color: FNC,
    wake: '첫 암흑물질 폭발 뒤 판 둘레는 밟으면 위험. 몸에서 빛나는 곳(꼬리 · 입 · 발톱)을 보고 다음 큰 기술을 읽음.',
    cards: [AQC,
      C('암흑물질 폭발 → 공격 태세: 꼬리 = 앞만 안전', 'Dark Matter Blast · Spike Flail', '가시 매타작', '암흑물질 폭발 = 전체 피해 + 둘레가 위험해짐 · 공격 태세에서 꼬리가 빛나면 가시 매타작(앞을 뺀 270도) → 파프니르 앞으로 · 맞으면 지속 피해', [
        ['[암흑물질 폭발] 전체 피해: 광역 치유 · 이때부터 둘레를 밟지 않음.', { s: '전체', cast: '암흑물질 폭발', tint: DK, mv: HF, tg: TGT(FN) }],
        ['[공격 태세] 꼬리를 들고 빛남: 파프니르 앞쪽으로 모두 이동.', { s: '꼬리 빛', cast: '공격 태세', face: 0, form: { [FN]: '꼬리' }, mv: FRONT }, [cone(C0, 180, 270, 97, 'warn')]],
        ['[가시 매타작] 앞을 뺀 270도를 꼬리로 후려침: 앞에 있으면 안전.', { s: '앞만 안전', cast: '가시 매타작', face: 0, form: { [FN]: '꼬리' } }, [cone(C0, 180, 270, 97)]]
      ], { start: { T1: [0, 50], T2: [18, 56], D1: [-18, 60], D2: [18, 70], H1: [-28, 76], H2: [28, 76], D3: [-8, 80], D4: [8, 82] }, kp: ['꼬리 빛 = 앞으로'], roles: { H1: '광역 치유', H2: '광역 치유' }, fx: [['d', '지속 피해', '가시 매타작에 맞음', '8초', '']] }),

      C('공격 태세: 입 = 안쪽 → 발톱 = 바깥쪽', 'Dragon Breath · Touchdown', '용의 숨결', '입이 빛나면 용의 숨결(16~30m 둘레를 한 바퀴 태움 → 불길이 남음) · 발톱이 빛나면 착지(24m 원) · 둘이 이어지면 불길이 먼저 꺼지는 곳 = 숨결이 시작된 곳으로 나감 · 시작한 곳은 예시', [
        ['[공격 태세] 날아올라 입이 빛남: 안쪽 16m 안으로 · 어디서 불기 시작하는지 봄.', { s: '입 빛', cast: '공격 태세', face: 0, form: { [FN]: '입' }, mv: RG(C0, 34) }, [don(C0, m2(16), 97, 'warn')]],
        ['[용의 숨결] 북쪽부터 시계 방향으로 둘레를 태움: 불길이 남으니 안쪽에 머묾.', { s: '둘레 불길', cast: '용의 숨결', face: 0, form: { [FN]: '입' }, tint: FIRE, mv: RG(C0, 36, 22) }, [don(C0, m2(16), 97)]],
        ['[공격 태세] 이번엔 발톱이 빛남: 불길이 가장 먼저 꺼진 북쪽 둘레로 나감.', { s: '발톱 빛', cast: '공격 태세', face: 0, form: { [FN]: '발톱' }, mv: Object.fromEntries(['H1', 'D3', 'D1', 'T1', 'T2', 'D2', 'D4', 'H2'].map((r, i) => [r, P(-28 + i * 8, 89)])) }, [LAVA, cir(C0, m2(24), 'warn')]],
        ['[착지] 24m 원으로 내려앉음: 그 밖 둘레에 있으면 안전.', { s: '바깥만 안전', cast: '착지', face: 0, form: { [FN]: '발톱' }, tint: FLASH }, [cir(C0, m2(24))]]
      ], { kp: ['입 = 안 · 발톱 = 밖', '숨결이 시작된 곳부터 꺼짐'], fx: [['d', '타박상', '착지에 맞음', '10초', '에스나로 해제']] }),

      C('해로운 숨결(24인 직선 쉐어 4번) → 날카로운 돌말뚝', 'Baleful Breath · Sharp Spike', '해로운 숨결', '해로운 숨결 = 한 명을 향한 폭 6m 직선을 24인이 네 번 나눠 받음 · 날카로운 돌말뚝 = 세 연합 탱커에게 4m 원 → 서로 떨어짐 · 대상은 예시', [
        ['[해로운 숨결] D4에게 직선: 세 연합이 한 줄에 겹쳐 네 번을 함께 받음.', { s: '24인 한 줄', cast: '해로운 숨결', face: 180, mk: ['D4'], mkc: GRN, tint: DK, mv: { T1: [-5.5, 28], T2: [5.5, 28], D1: [-5.5, 40], D2: [5.5, 40], H1: [-5.5, 52], H2: [5.5, 52], D3: [-5.5, 64], D4: [5.5, 64] } }, [band(C0, [0, 97], m2(6), 'safe'), ALU('B', [-22, 78], 11), ALU('C', [22, 78], 11)]],
        ['[날카로운 돌말뚝] 탱커마다 4m 원의 강한 일격: 탱커끼리 떨어지고 T1 경감.', { s: '탱커 셋', cast: '날카로운 돌말뚝', mk: ['T1', 'T2'], mkc: RED, mv: Object.assign({}, HF, { T1: [0, -46], T2: [50, -20] }) }, [on('T1', m2(4)), on('T2', m2(4)), cir([-50, -20], m2(4)), ALK('C', [-50, -20])]]
      ], { kp: ['직선은 모두 겹치기', '돌말뚝은 탱커끼리 벌리기'], roles: { T1: '돌말뚝 경감', T2: '떨어져 받기', H1: '광역 치유 이어 쓰기' } }),

      C('화살잠자리 무리 = 폭풍 날개 전에 모두 잡기', 'Darters · Venom', '독액', '화살잠자리 무리가 동쪽과 서쪽에서 나타남 → 연합 A는 서쪽, 연합 C는 동쪽 무리를 잡고 가운데로 모음 · 더러운 구체 = 한 명 약한 피해 · 오래 두면 앞 120도 30m 독액을 거듭 뿜음(끊을 수 있음) · 수와 자리는 예시', [
        ['[더러운 구체] 화살잠자리가 양쪽에서 나옴: 우리 연합은 서쪽 무리를 끌어옴.', { s: '쫄 모으기', cast: '더러운 구체', by: DT, uface: { [DT]: 'T1', [FN]: 'T2' }, tg: TGT(DT), mv: { T1: [-70, -22], D1: [-36, 12], D2: [-28, 26], H1: [-40, 42], H2: [-18, 44], D3: [-56, 34], D4: [-24, -34], T2: [14, -36] } }, [hold(US(DT, [[-56, -14], [-60, 4], [-44, -6]], 8, '#b070d0'), 1), hold(US(DT + '#4', [[56, -14], [60, 4], [44, -6]], 8, '#b070d0', { nl: 1 }), 1), hold(ALU('C', [62, 34], 13), 1)]],
        ['[독액] 남은 화살잠자리 앞 120도: 끊거나 옆으로 비키고 빨리 처치.', { s: '앞 부채꼴', cast: '독액', by: DT, uface: { [DT]: 270, [FN]: 'T2' }, mk: ['D3'], mkc: ORA, tg: TGT(DT), mv: { T1: [-40, -40], D1: [-16, 30], D2: [-2, 34], H1: [-26, 54], H2: [-6, 56], D3: [-30, 38], D4: [-14, -34] } }, [cone([-44, -6], 270, 120, m2(30))]]
      ], { kp: ['A 서쪽 · C 동쪽', '폭풍 날개 전에 처치'], roles: { T1: '서쪽 무리를 끌어옴', D3: '독액 끊기(예시)' }, fx: [['d', '맹독', '독액에 맞음', '', '']] }),

      C('폭풍 날개(9연타) → 네 겹 고리 + 대선풍 + 포효', 'Hurricane Wing · Great Whirlwind · Horrid Roar', '폭풍 날개', '전체 피해 아홉 번 → 네 겹 고리가 안에서 밖으로(또는 밖에서 안으로) 약 2초마다 · 큰 회오리 9m와 작은 회오리 3m가 판을 돎 · 소름 끼치는 포효 = 웅덩이 4m + 산개 8m · 같은 고리가 여러 번 되풀이 · 방향은 예시', [
        ['[폭풍 날개] 전체 피해 아홉 번: 마지막이 가장 큼 · 파프니르는 북쪽 끝으로 뜀.', { s: '9연타', cast: '폭풍 날개', bm: { [FN]: { to: [0, -78], leap: 1 } }, face: 180, tint: WND, mv: GP([0, 42], 12, 14) }],
        ['[대선풍] 회오리가 돌기 시작하고 안쪽 고리부터 터짐: 가운데 9m 바로 밖에 섬.', { s: '첫째 = 9m', cast: '대선풍', by: GW, face: 180, mv: GP([0, 42], 11, 10) }, [cir(C0, m2(9)), hold(U(GW, [68, 26], 30, '#90c8c0'), 3), hold(U(BW, [-66, 44], 10, '#b0e0d0'), 3)]],
        ['[폭풍 날개] 둘째 고리 9~16m: 방금 터진 가운데로 들어감.', { s: '둘째', cast: '폭풍 날개', face: 180, bm: { [GW]: [68, -12], [BW]: [-44, 62] }, mv: GP([0, 0], 11, 12) }, [don(C0, m2(9), m2(16))]],
        ['[폭풍 날개] 셋째 고리 16~23m: 가운데에 머물며 회오리 길만 살핌.', { s: '셋째', cast: '폭풍 날개', face: 180, bm: { [GW]: [62, -38], [BW]: [-14, 70] }, mv: GP([0, 4], 11, 12) }, [don(C0, m2(16), m2(23))]],
        ['[소름 끼치는 포효] 넷째 고리와 함께 H1 · D3에게 8m 산개: 표식은 가운데에서 떨어짐.', { s: '넷째 + 산개', cast: '소름 끼치는 포효', face: 180, bm: { [GW]: [54, -56], [BW]: [22, 72] }, mk: ['H1', 'D3'], mkc: PUR, mv: { H1: [-46, -6], D3: [-14, 48], T1: [0, -14], T2: [12, -14], D1: [0, -2], D2: [12, -2], D4: [24, 2], H2: [14, 12] } }, [don(C0, m2(23), 97), on('H1', m2(8)), on('D3', m2(8)), cir([44, 36], m2(4))]]
      ], { kp: ['고리 = 터진 자리로', '큰 회오리는 닿으면 거의 쓰러짐'], roles: { H1: '광역 치유', H2: '보호막' }, fx: [['d', '열상', '회오리에 닿음', '', '']] }),

      C('압도적 공포(가운데) ↔ 공포의 날개(양옆)', 'Absolute Terror · Winged Terror', '압도적 공포', '압도적 공포 = 가운데 폭 20m 줄 → 옆으로 · 공포의 날개 = 양옆 폭 25m 줄 둘 → 가운데로 · 어느 쪽이 먼저인지는 전투마다 다르고 화살잠자리가 함께 나옴 · 그 뒤로는 앞의 기술을 되풀이', [
        ['[압도적 공포] 가운데 폭 20m가 터짐: 양옆으로 갈라짐.', { s: '옆으로', cast: '압도적 공포', bm: { [FN]: { to: C0, leap: 1 } }, face: 0, mv: { T1: [-44, -24], D1: [-46, -4], H1: [-46, 16], D3: [-60, 6], T2: [44, -24], D2: [46, -4], H2: [46, 16], D4: [60, 6] } }, [vert(0, m2(20))]],
        ['[공포의 날개] 양옆 폭 25m 줄 둘: 가운데 줄로 모임.', { s: '가운데로', cast: '공포의 날개', face: 0, mv: Object.assign(GP([0, 46], 13, 14), { T1: [0, -40] }) }, [vert(m2(22.5), m2(25)), vert(-m2(22.5), m2(25))]]
      ], { kp: ['공포 = 옆 · 날개 = 가운데'] })
    ] };

  /* ---------- 4. 르아운 정원 길목 · 아크 엔젤 (둥근 판 25m) ---------- */
  const m3 = v => r1(v * 4);
  BASED = () => []; BY = GRK; FACE = null;
  const LOOK = { T1: [-12, -50], T2: [34, -46], D1: [-42, 0], D2: [44, 2], H1: [-30, 44], H2: [30, 44], D3: [-6, 40], D4: [8, 54] };
  const GAR = C('르아운 정원: 땅지킴이 · 물뿌리개 → 독재자', "Ru'Aun Gardens · Despot", '후려갈기기 태풍', '물뿌리개의 신비로운 빛 = 20m 안에서 바라보면 걸리는 시선 · 독재자의 후려갈기기 태풍 = 10m 끌어당긴 뒤 10m 원 → 8m 밖 고리 · 대전차 화기 = 탱커 강한 일격(끊을 수 있음) · 홍학의 칼날 날개 = 앞 120도 · 자리는 예시', [
    ['[신비로운 빛] 물뿌리개의 눈빛: 물뿌리개를 등지고, 땅지킴이의 6m 원은 비킴.', { s: '등지기', cast: '신비로운 빛', by: SPR, eye: 1, mv: LOOK, pface: AWAY([0, -10], LOOK) }, [U(SPR, [0, -10], 11, '#80b0d0'), U(GRK, [58, -34], 9, '#a09070'), cir([-66, 34], 20)]],
    ['[후려갈기기 태풍] 독재자가 10m 끌어당김: 20m 넘게 떨어져 있다가 끌려옴.', { s: '멀리서 끌림', cast: '후려갈기기 태풍', by: DES, uface: { [DES]: 0 }, tint: WND, mv: RG(C0, 78, 10), kb: { from: C0, d: -30, arrow: true, wall: false } }, [U(DES, C0, 16, '#a08050'), cir(C0, 30, 'warn')]],
    ['[후려갈기기] 10m 원이 먼저 터짐: 밖에서 기다림.', { s: '안쪽 원', cast: '후려갈기기', by: DES, uface: { [DES]: 0 } }, [U(DES, C0, 16, '#a08050'), cir(C0, 30)]],
    ['[태풍] 이어서 8m 밖 전부: 독재자에게 바짝 붙음.', { s: '붙기', cast: '태풍', by: DES, uface: { [DES]: 0 }, tint: WND, mv: RG(C0, 21, 0) }, [U(DES, C0, 15, '#a08050'), don(C0, 26, 97)]],
    ['[대전차 화기] 탱커 강한 일격: 끊거나 T1 경감.', { s: '끊기', cast: '대전차 화기', by: DES, uface: { [DES]: 'T1' }, mk: ['T1'], mkc: RED, mv: { T1: [0, -30], T2: [28, -22], D1: [-24, 16], D2: [24, 16], H1: [-30, 42], H2: [30, 42], D3: [-10, 46], D4: [10, 48] } }, [U(DES, C0, 15, '#a08050'), te(DES, 'T1', C0, [0, -30], RED)]]
  ], { kp: ['시선은 등지기', '멀리 → 끌림 → 붙기'], roles: { T1: '대전차 화기 경감', D3: '끊기(예시)' }, fx: [] });
  BASED = () => [EDGE('#a070d0')]; BY = MR; FACE = null;
  const uM = (xy, o) => U(MR, xy, 10, MRC, o), uT = (xy, o) => U(TT, xy, 9, TTC, o), uG = (xy, o) => U(GK, xy, 11, GKC, o), uH = (xy, o) => U(HM, xy, 10, HMC, o), uE = (xy, o) => U(EV, xy, 10, EVC, o);
  const TRIO = h => [hold(uM([-30, -14]), h), hold(uT([30, -14]), h), hold(uG([0, -44]), h)];
  const CELL1 = [[-20, -20], [20, -20], [-20, 20], [20, 20], [-60, 20], [60, 20], [-20, 60], [20, 60]], CELL2 = [[-40, -40], [40, -40], [-40, 0], [40, 0], [-40, 40], [40, 40], [0, 40], [0, 80]];
  const asg = ps => Object.fromEntries(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'].map((r, i) => [r, ps[i]]));
  const GRID = vs => [...vs.map(v => vert(v, 20, 'bad', { c: ICE })), ...vs.map(v => hori(v, 20, 'bad', { c: ICE }))];
  const OBP = [-44, -36], FLP = [44, 36], G8 = g => asg([P(g - 15, 50), P(g + 15, 50), P(g, 50), P(g - 18, 67), P(g + 18, 67), P(g - 6, 67), P(g + 6, 67), P(g, 83)]);
  const SPIN = a => [0, 120, 240].map(d => cone(C0, a + d, 30, 97));
  const RMP = [[68, -60], [-68, -60], [-20, 88], [66, -58], [60, 60]];
  const DUP = [[-20, -14], [20, -14], [-16, -30], [16, -30]], LORS = [[-72, 4], [48, 72], [-44, -72], [56, -14], [-66, 60], [2, 86]];
  const A4 = { id: 'va1d', name: '아크 엔젤', color: AAC,
    wake: '다섯 아크 엔젤과의 싸움. 판 둘레는 위험. 누가 무엇을 쓰는지 이름표를 보고, 메테오와 자폭 은신술은 꼭 끊음. 그림에는 그때 기술을 쓰는 상대만 그림.',
    cards: [GAR,
      C('결전 = 연합마다 한 명만 → 구름 가르기(탱커 셋)', 'The Decisive Battle · Cloudsplitter', '결전', '결전 = MR · TT · GK가 저마다 다른 연합과 줄로 이어짐 → 내 줄이 이어진 아크 엔젤에게만 피해가 들어감 · 구름 가르기 = 세 연합 탱커에게 6m 원 · 이어진 상대는 예시', [
        ['[결전] 우리 연합은 MR과 이어짐(예시): 줄이 이어진 상대만 공격.', { s: '내 상대만', cast: '결전', by: MR, uface: { [MR]: 'T1', [TT]: 90, [GK]: 0 }, tg: Object.assign(TGT(MR), { T2: TT }), mv: { T1: [-52, -36], T2: [-14, 14], D1: [-46, 10], D2: [-30, 14], H1: [-56, 36], H2: [-26, 44], D3: [-42, 34], D4: [-64, 8] } }, [TRIO(1), hold(ALU('B', [62, 20], 13), 0), hold(ALU('C', [40, -68], 13), 0), te(MR, 'D2', [-30, -14], [-30, 14], MRC), te(TT, ALN.B, [30, -14], [62, 20], TTC), te(GK, ALN.C, [0, -44], [40, -68], GKC)]],
        ['[구름 가르기] 탱커마다 6m 원의 강한 일격: 탱커끼리 떨어지고 T1 경감.', { s: '탱커 셋', cast: '구름 가르기', by: MR, uface: { [MR]: 'T1' }, mk: ['T1', 'T2'], mkc: RED, mv: { T1: [-68, -34], T2: [66, 4], D1: [-44, 14], D2: [-26, 14], D4: [-60, 14] } }, [on('T1', m3(6)), on('T2', m3(6)), cir([34, -66], m3(6) - 1), ALK('C', [34, -66])]]
      ], { start: { T1: [0, 50], T2: [18, 56], D1: [-18, 60], D2: [18, 70], H1: [-28, 76], H2: [28, 76], D3: [-8, 80], D4: [8, 82] }, kp: ['줄이 이어진 상대만', '구름 가르기는 탱커끼리 벌리기'], roles: { T1: '구름 가르기 경감' }, fx: [['b', '결전 α · β · γ 대상', '결전', '', '같은 색 표식의 상대만 피해']] }),

      C('명경지수 = 설풍 격자 → 월광 · 화차 → 부채꼴 → 꽃 안', 'Meikyo Shisui', '명경지수', '칠지태도: 설풍 = 폭 5m 격자가 두 번(첫 격자 자리로 옮김) · 팔지태도: 월광 = 구슬을 보면 석화 · 구지태도: 화차 = 꽃에서 20m 원 → 분해 연계 = 구슬에서 40도 부채꼴 → 빛의 연계 = 꽃 4m 안만 안전 · 구슬과 꽃 자리는 예시', [
        ['[칠지태도: 설풍] 폭 5m 얼음 줄이 격자로: 줄 사이 빈칸에 섬.', { s: '첫 격자', cast: '칠지태도: 설풍', by: GK, uface: { [GK]: 180 }, mv: asg(CELL1) }, [hold(uG([0, 0]), 99), GRID([-80, -40, 0, 40, 80])]],
        ['[칠지태도: 설풍] 둘째 격자가 빈칸을 채움: 방금 터진 줄 자리로 비스듬히.', { s: '둘째 격자', cast: '칠지태도: 설풍', by: GK, uface: { [GK]: 180 }, mv: asg(CELL2) }, [GRID([-60, -20, 20, 60])]],
        ['[팔지태도: 월광] 구슬의 눈빛: 등지고, 화차 꽃 20m 원 밖으로 나감.', { s: '구슬 등지기', cast: '팔지태도: 월광', by: GK, eye: 1, bm: { [GK]: [56, -56] }, uface: { [GK]: 225 }, tint: THU, mv: asg([[-26, -68], [-62, -4], [-70, -30], [-44, -66], [-60, -56], [-78, -16], [-10, -56], [-80, -44]]), pface: AWAY(OBP, asg([[-26, -68], [-62, -4], [-70, -30], [-44, -66], [-60, -56], [-78, -16], [-10, -56], [-80, -44]])) }, [hold(U(ORB, OBP, 6, '#d0d8ff'), 2), hold(U(FLW, FLP, 7, PNK), 3), cir(FLP, m3(20), 'warn')]],
        ['[구지태도: 화차] 꽃이 20m 원으로 터짐: 먼 북서쪽이면 안전.', { s: '꽃 원', cast: '구지태도: 화차', by: GK, tint: FIRE }, [cir(FLP, m3(20))]],
        ['[분해 연계] 구슬에서 40도 부채꼴이 뻗음: 꽃을 향한 부채꼴 사이로 옮김.', { s: '부채꼴 사이', cast: '분해 연계', by: GK, mv: asg([P(126, 40, OBP), P(142, 40, OBP), P(134, 54, OBP), P(122, 62, OBP), P(146, 62, OBP), P(134, 68, OBP), P(124, 76, OBP), P(143, 78, OBP)]) }, [[0, 90, 180, 270].map(a => cone(OBP, a, 40, 160))]],
        ['[빛의 연계] 꽃 4m 밖 전부: 꽃 한가운데로 뛰어듦.', { s: '꽃 안으로', cast: '빛의 연계', by: GK, tint: HOLY, mv: RC1(FLP, 12.4) }, [don(FLP, m3(4), 190)]]
      ], { kp: ['격자 = 터진 자리', '꽃: 밖 → 안'], fx: [['d', '석화', '월광 구슬을 봄', '8초', '등지기']] }),

      C('메테오(끊기) → 파괴의 소용돌이 → 소용돌이 종결', 'Meteor · Havoc Spiral · Spiral Finish', '파괴의 소용돌이', '메테오 = TT가 긴 시전 → 끊지 못하면 큰 전체 피해 · 파괴의 소용돌이 = MR에서 30도 부채꼴 셋이 화살표 쪽으로 30도씩 여덟 번 돎 → 지나간 자리로 따라 돎 · 소용돌이 종결 = 16m 밀림, 둘레는 위험 → MR 곁에 붙음 · 방향은 예시', [
        ['[메테오] TT의 긴 시전: 끊는 기술로 바로 멈춤.', { s: '끊기', cast: '메테오', by: TT, uface: { [TT]: 'T1' }, mk: ['D3'], mkc: ORA, tint: FIRE, mv: { T1: [30, -40], T2: [-14, -34], D1: [14, 14], D2: [40, 16], H1: [-24, 44], H2: [30, 48], D3: [60, 8], D4: [2, 40] } }, [uT([30, -14]), hold(uM([-30, -14]), 99), te(TT, 'D3', [30, -14], [60, 8], ORA)]],
        ['[파괴의 소용돌이] 부채꼴 셋이 시계 방향으로 돎(예시): 부채꼴이 막 지나간 쪽에 섬.', { s: '첫 부채꼴', cast: '파괴의 소용돌이', by: MR, bm: { [MR]: C0 }, mv: G8(312) }, [SPIN(0), hold({ arc: { r: 88, a1: 20, a2: 80 }, c: YEL }, 1)]],
        ['[파괴의 소용돌이] 30도씩 이어서: 뒤따라 같은 방향으로 돎.', { s: '따라 돌기', cast: '파괴의 소용돌이', by: MR, mv: G8(342) }, [SPIN(30)]],
        ['[파괴의 소용돌이] 여덟 번이 끝날 때까지 돎: 앞지르지 않음.', { s: '끝까지', cast: '파괴의 소용돌이', by: MR, mv: G8(12) }, [SPIN(60)]],
        ['[소용돌이 종결] MR에게서 16m 밀림: 곁에 붙었다가 밀려야 둘레에 닿지 않음.', { s: '붙었다 밀림', cast: '소용돌이 종결', by: MR, tint: FLASH, mv: RG(C0, 23, 12), kb: { from: C0, d: m3(16), arrow: true, wall: false } }]
      ], { kp: ['메테오는 꼭 끊기', '지나간 쪽으로 따라 돌기'], roles: { D3: '메테오 끊기(예시)', H1: '넉백 뒤 광역 치유' } }),

      C('항용천추락(힐러 셋 쉐어) → 참수형 = TT 등 뒤', 'Dragonfall · Guillotine', '항용천추락', '항용천추락 = 연합마다 힐러 한 명에게 줄 → GK가 셋을 차례로 덮침, 맞으면 찌르기에 약해져 다른 연합 원에 겹치면 쓰러짐 → 연합끼리 떨어짐 · 참수형 = 앞과 옆 270도를 네 번 → TT 등 뒤 · 대상은 예시', [
        ['[항용천추락] 줄이 힐러 셋에게: 우리 연합은 H1 곁에 모이고 다른 연합 원과 떨어짐.', { s: '연합별 쉐어', cast: '항용천추락', by: GK, uface: { [GK]: 'H1' }, mk: ['H1'], mkc: GRN, mv: SH([-46, 44], 'H1', 14, []) }, [uG([0, -44]), hold(uT([30, -14]), 99), on('H1', m3(6), 'safe'), cir([48, 44], m3(6), 'safe'), cir([-58, -44], m3(6), 'safe'), ALU('B', [48, 44], 13), ALU('C', [-58, -44], 13), te(GK, 'H1', [0, -44], [-46, 44], GRN), te(GK, ALN.B, [0, -44], [48, 44], GRN), te(GK, ALN.C, [0, -44], [-58, -44], GRN)]],
        ['[참수형] TT가 큰 낫을 치켜듦: TT의 등 뒤로 모임.', { s: '등 뒤로', cast: '참수형', by: TT, bm: { [TT]: C0 }, uface: { [TT]: 0 }, mv: GP([0, 42], 11, 13) }, [cone(C0, 0, 270, 97, 'warn')]],
        ['[참수형] 네 번 이어서 벰: 네 번째가 끝날 때까지 등 뒤에 머묾.', { s: '네 번', cast: '참수형', by: TT, uface: { [TT]: 0 }, tint: DK }, [cone(C0, 0, 270, 97)]]
      ], { kp: ['연합끼리 원이 겹치지 않게', '참수형은 등 뒤'], roles: { H1: '쉐어 대상(예시)', T1: '파티 경감' }, fx: [['d', '찌르기속성 저항 감소', '항용천추락에 맞음', '', '다른 원에 겹치면 위험']] }),

      C('허물술 = 분신에게서 달아나기 → 지배의 참격(빛 구슬)', 'Utsusemi · Dominion Slash', '허물술', '셋이 사라지고 HM과 EV가 나타남 · 결전 효과가 끝나 누구든 공격할 수 있음 · 허물술 = HM의 분신 넷이 줄 이어진 사람을 쫓음 → 닿으면 거의 쓰러짐 · 지배의 참격 = 전체 피해 + 빛 구슬이 바닥에 가라앉아 6m로 터짐(대지 참격) · 대상은 예시', [
        ['[허물술] 분신 넷이 한 명씩 줄로 이음: D1과 H2는 분신에게서 멀어질 준비.', { s: '줄 넷', cast: '허물술', by: HM, uface: { [HM]: 180, [EV]: 180 }, mk: ['D1', 'H2'], mkc: RED, mv: { T1: [-10, 24], T2: [18, 28], D1: [-54, 30], D2: [6, 42], H1: [-22, 50], H2: [56, 34], D3: [-8, 58], D4: [18, 58] } }, [hold(uH([0, 0]), 99), hold(uE([24, -44]), 99), DUP.map((p, i) => hold(U(HM + '#' + (i + 2), p, 7, HMC, { nl: 1, md: '분신' }), 2)), hold(ALU('B', [-70, -50], 11), 2), hold(ALU('C', [70, -50], 11), 2), te(HM + '#2', 'D1', DUP[0], [-54, 30], RED), te(HM + '#3', 'H2', DUP[1], [56, 34], RED), te(HM + '#4', ALN.B, DUP[2], [-70, -50], RED), te(HM + '#5', ALN.C, DUP[3], [70, -50], RED)]],
        ['[지배의 참격] EV의 전체 피해: 바닥으로 가라앉는 빛 구슬 자리도 봐 둠.', { s: '전체 + 구슬', cast: '지배의 참격', by: EV, uface: { [EV]: 180, [HM]: 180 }, mk: ['D1', 'H2'], mkc: RED, tint: HOLY, mv: { D1: [-60, 34], H2: [62, 38] } }, [LORS.map((p, i) => hold(U(NM(LOR, i), p, 4, GOL, i ? { nl: 1 } : {}), 1))]],
        ['[강력한 타격] 힘을 얻은 분신이 쫓아옴: 줄이 이어진 사람은 둘레를 따라 돌며 닿지 않음.', { s: '달아나기', cast: '강력한 타격', by: HM, bm: { [HM + '#2']: [-50, 58], [HM + '#3']: [72, 34] }, uface: { [HM]: 180, [EV]: 180 }, mk: ['D1', 'H2'], mkc: RED, mv: { D1: [-30, 84], H2: [86, 6] } }, [te(HM + '#2', 'D1', [-50, 58], [-30, 84], RED), te(HM + '#3', 'H2', [72, 34], [86, 6], RED)]],
        ['[대지 참격] 가라앉은 구슬 자리마다 6m 원이 터짐: 자리를 비켜 다시 모임.', { s: '구슬 터짐', cast: '대지 참격', by: null, uface: { [EV]: 180 }, mv: { D1: [-22, 34], H2: [30, 40] } }, [LORS.map(p => cir(p, m3(6) - 1))]]
      ], { kp: ['줄 = 닿지 않게 돌기', '구슬 자리는 비우기'], roles: { D1: '줄(예시)', H2: '줄(예시)' } }),

      C('십자 절단검 → 홀리(전체)', 'Cross Reaver · Holy', '십자 절단검', '가는 십자 줄이 먼저 보이고 잠시 뒤 줄마다 폭 12m로 넓어져 터짐 → 네 귀퉁이 쪽으로 · 홀리 = EV의 전체 피해 · 방향은 예시', [
        ['[십자 절단검] 가는 십자 줄이 그어짐: 줄에서 6m 넘게 떨어진 네 귀퉁이로.', { s: '가는 줄', cast: '십자 절단검', by: HM, uface: { [HM]: 180, [EV]: 180 }, mv: { T1: [-42, -40], D1: [-54, -48], T2: [42, -40], D2: [54, -48], H1: [-42, 42], D3: [-54, 50], H2: [42, 42], D4: [54, 50] } }, [hold(uH(C0), 99), hold(uE([24, -44]), 99), vert(0, 5, 'warn', { c: PNK }), hori(0, 5, 'warn', { c: PNK })]],
        ['[십자 절단검] 줄마다 폭 12m로 터짐: 귀퉁이에 있으면 안전.', { s: '넓게 터짐', cast: '십자 절단검', by: HM, uface: { [HM]: 180 } }, [vert(0, m3(12)), hori(0, m3(12))]],
        ['[홀리] EV의 전체 피해: 모여서 광역 치유.', { s: '전체', cast: '홀리', by: EV, uface: { [EV]: 180, [HM]: 180 }, tint: HOLY, bm: { [EV]: [22, -24], [HM]: [-22, -24] }, mv: GP([0, 42], 14, 14) }]
      ], { kp: ['가는 줄에서 멀리'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('자폭 은신술 = 아크 실드 부수고 끊기', 'Proud Palisade · Mijin Gakure', '자폭 은신술', 'EV가 극한 방어로 HM을 지킴 → 앞에 세운 아크 실드를 모두 함께 부순 뒤, HM의 자폭 은신술을 끊음 · 끊지 못하면 전멸 · 방패 자리는 예시', [
        ['[극한 방어] EV가 날개로 HM을 감쌈: 세 연합이 모두 아크 실드를 공격.', { s: '방패 부수기', cast: '극한 방어', by: EV, form: { [EV]: '방어' }, uface: { [EV]: 180, [HM]: 180 }, tg: TGT(SHD), mv: { T1: [-22, 22], T2: [22, 22], D1: [-8, 32], D2: [8, 32], H1: [-22, 56], H2: [22, 56], D3: [-8, 58], D4: [8, 58] } }, [hold(uH([0, -68]), 99), hold(uE([0, -34]), 99), hold(U(SHD, [0, 2], 9, '#e0d0a0'), 0), ALU('B', [-52, 26], 13), ALU('C', [52, 26], 13)]],
        ['[자폭 은신술] 방패가 깨지면 바로 끊음: 끊지 못하면 전멸.', { s: '끊기', cast: '자폭 은신술', by: HM, bm: { [EV]: [48, -46] }, form: { [EV]: '' }, uface: { [HM]: 180, [EV]: 270 }, mk: ['D3'], mkc: ORA, tg: TGT(HM), tint: DK, mv: { T1: [-24, -54], T2: [24, -54], D1: [-14, -36], D2: [14, -36], D3: [-6, -8], D4: [10, -8], H1: [-22, 14], H2: [22, 14] }, sw: '방패를 부수지 않으면 끊을 수 없음.' }, [te(HM, 'D3', [0, -68], [-6, -8], ORA)]]
      ], { kp: ['방패 → 끊기', '못 끊으면 전멸'], roles: { D3: '끊기(예시)' } }),

      C('광분 → 참수형 → 명경지수 · 십자 절단검 · 메테오', 'Rampage · Guillotine', '광분', '사라졌던 셋이 차례로 돌아옴 · 광분 = MR이 폭 10m 줄 넷을 이어 달리고 마지막에 20m 원 → 줄 사이에서 버티다 마지막 원의 반대로 · 이어 TT의 참수형 → GK의 명경지수에 HM의 십자 절단검과 TT의 메테오가 겹침 · 달리는 길은 예시', [
        ['[광분] 달릴 줄 넷과 마지막 원이 차례로 보임: 줄 사이면서 마지막 원에서 먼 곳으로.', { s: '길 읽기', cast: '광분', by: MR, mv: GP([-9, -18], 12.5, 14) }, [hold(uM(RMP[0]), 99), [0, 1, 2, 3].map(i => band(RMP[i], RMP[i + 1], m3(10), 'warn')), [0, 1, 2, 3].map(i => { const a = RMP[i], b = RMP[i + 1]; return { t: String(i + 1), xy: [r1(a[0] * 0.5 + b[0] * 0.5), r1(a[1] * 0.5 + b[1] * 0.5)] }; })]],
        ['[광분] 줄을 따라 네 번 돌진: 줄 사이 빈 곳에서 움직이지 않음.', { s: '돌진 넷', cast: '광분', by: MR, bm: { [MR]: RMP.slice(1) }, mv: GP([-9, -17], 12, 13) }, [[0, 1, 2, 3].map(i => band(RMP[i], RMP[i + 1], m3(10)))]],
        ['[광분] 멈춘 자리에서 20m 원: 반대쪽 북서쪽으로 더 물러남.', { s: '마지막 원', cast: '광분', by: MR, bm: { [MR]: [60, 60] }, tint: FLASH, mv: GP([-30, -34], 12.5, 14) }, [cir([60, 60], m3(20))]],
        ['[참수형] 바로 TT가 나타나 270도를 벰: TT의 등 뒤로.', { s: '등 뒤로', cast: '참수형', by: TT, uface: { [TT]: 135 }, tint: DK, mv: { T1: P(315, 24), T2: P(330, 34), D1: P(300, 34), D2: P(315, 38), H1: P(298, 50), H2: P(332, 50), D3: P(309, 54), D4: P(321, 54) } }, [uT(C0), cone(C0, 135, 270, 97)]]
      ], { kp: ['줄 사이 + 마지막 원 반대', '셋이 돌아오면 모아서 광역'], roles: { D3: '겹친 메테오 끊기(예시)' } }),

      C('오만의 화신(쉐어 5번) · 뇌둔술 → 치명적인 분할', 'Arrogance Incarnate · Raiton · Critical Reaver', '치명적인 분할', '다섯이 모두 모이면 한곳에 모아 광역으로 · 오만의 화신 = 한 명에게 6m 쉐어 다섯 번, 뒤이어 구름 가르기 → 탱커는 쉐어 뒤 떨어짐 · 뇌둔술 = 전체 피해 · HM의 체력이 적어지면 치명적인 분할 네 번 → 이어진 시전을 끊지 못하면 전멸 · 대상은 예시', [
        ['[오만의 화신] H1에게 쉐어 다섯 번: 모두 한 원에 모여 나눠 받음.', { s: '쉐어 5번', cast: '오만의 화신', by: EV, uface: { [EV]: 180, [HM]: 180 }, mk: ['H1'], mkc: GRN, mv: SH([0, 34], 'H1', 14, []) }, [hold(uE([0, -30]), 99), hold(uH([-26, -22]), 99), hold(uM([26, -22]), 99), hold(uT([-46, 0]), 99), hold(uG([46, 0]), 99), on('H1', m3(6), 'safe')]],
        ['[뇌둔술] HM의 전체 피해: 광역 치유.', { s: '전체', cast: '뇌둔술', by: HM, uface: { [HM]: 180, [EV]: 180 }, tint: THU, mv: GP([0, 44], 14, 14) }],
        ['[치명적인 분할] 가운데로 뛰어온 HM의 강한 전체 피해 네 번: 경감과 치유를 이어서.', { s: '네 번', cast: '치명적인 분할', by: HM, bm: { [HM]: { to: C0, leap: 1 } }, uface: { [HM]: 180 }, tint: FLASH, mv: GP([0, 40], 13, 14) }],
        ['[치명적인 분할] 이어지는 긴 시전: 바로 끊지 못하면 전멸.', { s: '끊기', cast: '치명적인 분할', by: HM, uface: { [HM]: 180 }, mk: ['D3'], mkc: ORA, tint: DK, tg: TGT(HM), mv: { D3: [-6, 26], D1: [-20, 14], D2: [20, 14] } }, [te(HM, 'D3', C0, [-6, 26], ORA)]]
      ], { kp: ['쉐어 뒤 탱커는 떨어지기', '마지막 시전 끊기'], roles: { D3: '끊기(예시)', H1: '광역 치유 이어 쓰기', T1: '파티 경감' } })
    ] };

  /* ---------- 5. 어둠의 왕 (둥근 판 30m) ---------- */
  const kL = v => r1(v * 100 / 30);
  BASED = () => [EDGE('#8050d0'), U(SLD, C0, 15, SLC)]; BY = SLD; FACE = 'T1';
  const HL = { T1: [0, -36], T2: [30, -30], D1: [-26, 22], D2: [26, 22], H1: [-34, 50], H2: [34, 50], D3: [-12, 56], D4: [12, 56] };
  const EG = [[26, -14], [26, 14], [27, 0], [40, -19], [40, 19], [40, -6], [40, 7], [54, 0]], ESD = asg(EG), WSD = asg(EG.map(([x, y]) => [-x, y])), SSD = asg(EG.map(([x, y]) => [y, x])), NSD = asg(EG.map(([x, y]) => [y, -x]));
  const PLT = { E: [54.1, 0], W: [-54.1, 0], S: [0, 54.1], N: [0, -54.1] };
  const ISL = o => [don(C0, 0.5, 97, 'shade', Object.assign({ c: '#5a2a8a', clip: 0 }, o || { env: 1 })), ...[['W', 'S'], ['W', 'N'], ['N', 'E'], ['E', 'S']].map(([a, b]) => ({ plat: 'path', from: PLT[a], to: PLT[b], w: kL(4), h: 0.26, c: '#6a6478' })), ...Object.values(PLT).map(p => ({ plat: 'round', xy: p, r: kL(8), h: 0.27, c: '#6a6478' }))];
  const SPKS = (md, h = 0) => Object.values(PLT).map((p, i) => hold(U(NM(SPK, i), p, kL(8), ORA, Object.assign({ md }, i ? { nl: 1 } : {})), h));
  const BRG = (a, b, t) => { const p = PLT[a], q = PLT[b], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [r1((p[0] + q[0]) / 2 + (q[0] - p[0]) / L * t), r1((p[1] + q[1]) / 2 + (q[1] - p[1]) / L * t)]; };
  const NEB = (p, d) => [band(P(d + 90, 46, PLT[p]), P(d - 90, 46, PLT[p]), 5, 'buf', { c: PUR }), [-16, 16].flatMap(s => [arr(P(d, 8, P(d + 90, s, PLT[p])), P(d, 26, P(d + 90, s, PLT[p])), 5, YEL), arr(P(d + 180, 8, P(d + 90, s, PLT[p])), P(d + 180, 26, P(d + 90, s, PLT[p])), 5, YEL)])];
  const INW = k => band(P(45, 38.3), P(225, 38.3), kL(23), k, { c: ORA });
  const A5 = { id: 'va1e', name: '어둠의 왕 (전반)', color: SLC,
    wake: '판 둘레가 위험한 둥근 판(30m). 큰 칼 그림자의 순서 · 커지는 구슬의 손 · 주황 가시가 가리키는 쪽을 읽는 싸움.',
    cards: [
      C('기가 슬래시 = 첫 칼의 반대 → 바로 첫 칼 자리', 'Giga Slash', '기가 슬래시', '큰 칼 그림자가 둘 차례로 보임 → 첫째는 한쪽 옆 225도, 둘째는 반대쪽 270도(약 2초 뒤) → 어둠의 왕 곁에서 짧게 오감 · 왼쪽 · 오른쪽은 어둠의 왕이 보는 방향 기준 · 순서는 예시', [
        ['[기가 슬래시] 칼 그림자가 왼쪽(서) → 오른쪽(동) 차례(예시): 먼저 동쪽 곁에 섬.', { s: '순서 외우기', cast: '기가 슬래시', face: 0, mv: ESD, tg: TGT(SLD) }, [cone(C0, 270, 225, 50, 'warn')]],
        ['[기가 슬래시] 첫째가 왼쪽을 벰: 동쪽 곁이면 안전.', { s: '첫째', cast: '기가 슬래시', face: 0, tint: DK }, [cone(C0, 270, 225, 97)]],
        ['[기가 슬래시] 둘째가 오른쪽 270도를 벰: 바로 서쪽 곁으로 넘어감.', { s: '둘째', cast: '기가 슬래시', face: 0, tint: DK, mv: WSD }, [cone(C0, 90, 270, 97)]]
      ], { start: { T1: [0, 50], T2: [18, 56], D1: [-18, 60], D2: [18, 70], H1: [-28, 76], H2: [28, 76], D3: [-8, 80], D4: [8, 82] }, kp: ['첫 칼 반대 → 첫 칼 자리', '몸 곁에서 짧게'] }),

      C('그림자 타격 = 줄 넷 → 양옆으로 번지는 물결', 'Umbra Smash · Umbra Wave', '그림자 타격', '폭 10m 줄이 네 방향에서 하나씩(약 2.7초 간격) → 터진 줄마다 5m씩 양옆으로 물결이 번짐(그림자 파동) → 첫 줄 바로 옆에서 기다렸다가 터진 줄 자리로 · 줄 자리와 순서는 예시', [
        ['[그림자 타격] 첫 줄이 북쪽에 보임(예시): 줄 바로 옆, 가운데 쪽에 섬.', { s: '첫 줄 옆', cast: '그림자 타격', face: 0, mv: GP([-52, 0], 10, 10) }, [hori(-33, kL(10), 'warn')]],
        ['[그림자 타격] 첫 줄이 터짐: 터지는 순간까지 옆에서 기다림.', { s: '첫 줄 터짐', cast: '그림자 타격', face: 0, tint: DK }, [hori(-33, kL(10)), vert(33, kL(10), 'warn')]],
        ['[그림자 파동] 물결이 5m씩 양옆으로: 방금 터진 첫 줄 자리로 들어감.', { s: '터진 자리로', cast: '그림자 파동', by: null, face: 0, mv: GP([-52, -33], 10, 10) }, [hori(-58, kL(5)), hori(-8, kL(5)), vert(33, kL(10))]],
        ['[그림자 타격] 셋째 남쪽 · 넷째 서쪽: 마지막 서쪽 줄에서 한 걸음 바깥으로.', { s: '셋째 · 넷째', cast: '그림자 타격', face: 0, mv: GP([-69, -32], 11, 11) }, [hori(33, kL(10)), vert(-33, kL(10))]]
      ], { kp: ['첫 줄 옆 → 첫 줄 자리'] }),

      C('증오의 화염(전체) → 내파 = 큰 구슬의 반대', 'Flames of Hatred · Implosion', '내파', '증오의 화염 = 전체 피해 · 내파 = 두 손에 구슬 → 커진 구슬 쪽 절반 전체 + 작은 구슬 쪽은 12m 반원 → 작은 구슬 쪽에서 12m 밖 · 큰 손은 예시', [
        ['[증오의 화염] 전체 피해: 광역 치유.', { s: '전체', cast: '증오의 화염', tint: FIRE, mv: HL }],
        ['[내파] 오른손(동쪽) 구슬이 커짐(예시): 서쪽으로, 몸에서 12m 떨어짐.', { s: '큰 손 확인', cast: '내파', face: 0, form: { [SLD]: '구슬오' }, mv: GP([-66, 0], 11, 14) }, [cone(C0, 90, 180, 97, 'warn'), cone(C0, 270, 180, kL(12), 'warn')]],
        ['[내파] 동쪽 절반과 서쪽 12m 반원이 함께 터짐: 작은 구슬 쪽 바깥이면 안전.', { s: '터짐', cast: '내파', face: 0, form: { [SLD]: '구슬오' }, tint: DK }, [cone(C0, 90, 180, 97), cone(C0, 270, 180, kL(12))]]
      ], { kp: ['작은 구슬 쪽 + 12m 밖'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('저승의 분노 → 불타는 뜰 = 다리 · 불타는 해자 = 발판 가운데', 'Cthonic Fury · Burning Court / Moat', '저승의 분노', '저승의 분노 = 전체 피해 + 판이 둥근 발판 넷과 다리 넷으로 바뀜, 나머지는 위험 · 주황 가시가 안을 가리키면 뜰(발판 8m 원) → 다리로 · 밖을 가리키면 해자(5m 밖 고리) → 발판 가운데로', [
        ['[저승의 분노] 전체 피해와 함께 발판 넷만 남음: 터지기 전에 발판 위로.', { s: '발판으로', cast: '저승의 분노', face: 180, tint: DK, mv: GP([0, 54], 11, 12) }],
        ['[불타는 뜰] 가시가 안쪽을 가리킴 = 발판이 탐: 다리 위로 나감.', { s: '다리로', cast: '불타는 뜰', face: 180, mv: { H1: BRG('W', 'S', 9.5), D1: BRG('W', 'S', 0), D3: BRG('W', 'S', -9.5), H2: BRG('E', 'S', 9.5), D2: BRG('E', 'S', 0), D4: BRG('E', 'S', -9.5), T1: BRG('N', 'E', -5), T2: BRG('N', 'E', 6) } }, [SPKS('안'), Object.values(PLT).map(p => cir(p, kL(8) - 1, 'bad', { c: ORA, nc: 1 }))]],
        ['[불타는 해자] 가시가 바깥을 가리킴 = 고리가 탐: 발판 한가운데로.', { s: '가운데로', cast: '불타는 해자', face: 180, mv: RC1(PLT.S, 12.4) }, [SPKS('밖'), Object.values(PLT).map(p => don(p, kL(5), kL(15), 'bad', { c: ORA }))]]
      ], { D: ISL({ sq: 1, dl: 0.5 }), kp: ['가시 안 = 다리', '가시 밖 = 발판 가운데'], roles: { H1: '광역 치유', H2: '광역 치유' } }),

      C('신성 폭발 = 보랏빛 선 곁에서 옆 발판으로 → 내파', 'Dark Nebula · Implosion', '신성 폭발', '보랏빛 선이 한 발판 위에 그어지고 양쪽으로 20m 밀어냄 → 선 바로 곁, 다리 쪽에 서면 옆 발판에 내려섬 · 넉백 방지로도 버팀 · 이어서 내파의 큰 구슬 반대쪽 발판 끝으로 · 방향은 예시', [
        ['[신성 폭발] 보랏빛 선이 남쪽 발판에: 선 곁에서 동쪽 다리를 등짐.', { s: '선 곁으로', cast: '신성 폭발', face: 180, mv: RC1([3, 51], 12.4, 20) }, [hold(NEB('S', 45), 1)]],
        ['[신성 폭발] 20m 밀려 동쪽 발판에 내려섬: 비스듬히 서면 발판 밖으로 떨어짐.', { s: '옆 발판으로', cast: '신성 폭발', face: 180, tint: DK, kb: { dir: 45, d: kL(20), arrow: true, wall: false } }],
        ['[내파] 서쪽 구슬이 큼(예시): 동쪽 발판에서 몸과 12m 넘게 떨어진 바깥쪽으로.', { s: '작은 구슬 쪽', cast: '내파', face: 0, form: { [SLD]: '구슬왼' }, mv: { T1: [48, -12], T2: [60, -16], D1: [48, 0], D2: [60, -4], H1: [48, 12], H2: [60, 16], D3: [72, -8], D4: [72, 6] } }, [cone(C0, 270, 180, 97), cone(C0, 90, 180, kL(12))]]
      ], { D: ISL(), kp: ['선 곁 + 다리 쪽'] }),

      C('내벽 · 외벽이 섞인 가시 → 고통의 반향 → 저승의 분노', 'Burning Keep / Battlements · Echoes of Agony', '불타는 내벽', '발판 가시에 큰 네모 가시가 더해짐: 안을 가리키면 내벽(가운데 23m 네모) · 밖을 가리키면 외벽(그 바깥 전부) → 발판의 안쪽 반이나 바깥쪽 반을 더 버림 · 고통의 반향 = 24인 쉐어 다섯 번 · 조합은 예시', [
        ['[불타는 내벽] 해자와 함께: 발판 가운데에서 바깥쪽 반에 섬.', { s: '바깥쪽 반', cast: '불타는 내벽', face: 180, mv: { D1: P(62, 12.6, PLT.S), D2: P(109, 12.6, PLT.S), D3: P(156, 12.6, PLT.S), D4: P(203, 12.6, PLT.S), H1: P(251, 12.6, PLT.S), H2: P(298, 12.6, PLT.S), T1: P(60, 12, PLT.E), T2: P(120, 12, PLT.E) } }, [SPKS('밖'), Object.values(PLT).map(p => don(p, kL(5), kL(15), 'bad', { c: ORA })), INW('bad')]],
        ['[고통의 반향] H1에게 24인 쉐어 다섯 번: 남쪽 발판에 모두 모임.', { s: '쉐어 5번', cast: '고통의 반향', face: 180, mk: ['H1'], mkc: GRN, mv: RC1(PLT.S, 12.4) }, [on('H1', kL(5), 'safe')]],
        ['[저승의 분노] 다시 전체 피해: 판이 처음처럼 돌아옴.', { s: '판 복구', cast: '저승의 분노', face: 180, tint: DK, mv: GP([0, 54], 11, 12) }]
      ], { D: ISL({ env: 1, gq: 3 }), kp: ['네모 가시까지 함께 보기', '반향은 모두 한곳'], roles: { H1: '광역 치유 이어 쓰기', H2: '보호막', T1: '파티 경감' } })
    ] };

  /* ---------- 6. 어둠의 왕 후반 ---------- */
  const LAT = (() => { const s = 34.5, o = [[], [], []]; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = r1(s * (i + j / 2)), y = r1(s * j * Math.sqrt(3) / 2 + 15); if (Math.hypot(x, y) <= 92) o[(((i - j) % 3) + 3) % 3].push([x, y]); } return o; })();
  const SET = (n, k, o) => LAT[n].map(p => cir(p, kL(9), k, Object.assign({ c: PNK }, o)));
  // 속박의 진 자리: 셋째 묶음 가운데 여덟 곳 → 바로 옆 첫째 자국
  const [SGW, SGG] = (() => { const far = a => Math.hypot(...a), W3 = LAT[2].filter(p => far(p) > 19).sort((a, b) => far(a) - far(b)).slice(0, 8), used = new Set();
    return [W3, W3.map(p => { const g = LAT[0].filter(q => !used.has(q) && far(q) > 19).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0]; used.add(g); return g; })]; })();
  const A6 = { id: 'va1f', name: '어둠의 왕 (후반)', color: '#8a50c8',
    wake: '황혼 뒤로 칼이 셋으로 늘고 분신 둘이 같은 기술을 이어 씀. 먼저 보인 것부터 차례대로 풀면 됨.',
    cards: [
      C('황혼 → 테라 슬래시(큰 전체)', 'Nightfall · Tera Slash', '황혼', '어둠의 왕이 북쪽에서 힘을 모음 → 약 34초 뒤 테라 슬래시로 강한 전체 피해 → 경감 한두 개와 보호막을 여기에', [
        ['[황혼] 북쪽에서 힘을 모음: 그동안 체력을 모두 채움.', { s: '힘 모으기', cast: '황혼', bm: { [SLD]: [0, -70] }, face: 180, tint: DK, mv: GP([0, 30], 14, 14) }],
        ['[테라 슬래시] 큰 전체 피해: 파티 경감과 보호막.', { s: '큰 전체', cast: '테라 슬래시', face: 180, tint: { c: '#c080ff', a: 0.32 }, mv: GP([0, 34], 12, 12) }, [ALU('B', [-52, 40]), ALU('C', [52, 40])]]
      ], { start: GP([0, 54], 11, 12), kp: ['경감은 테라 슬래시에'], roles: { T1: '파티 경감', H1: '광역 치유', H2: '보호막', D1: '경감' } }),

      C('기가 슬래시: 황혼 = 옆 → 반대 옆 → 앞이나 뒤', 'Giga Slash: Nightfall', '기가 슬래시: 황혼', '칼 그림자가 셋: 첫째 옆 225도 → 둘째 반대 옆 270도 → 셋째 앞이나 뒤 210도 · 앞 둘은 전과 같고 마지막만 앞뒤를 더 외움 · 순서는 예시', [
        ['[기가 슬래시: 황혼] 칼 셋이 왼쪽 → 오른쪽 → 앞 차례(예시): 먼저 동쪽 곁에 섬.', { s: '셋 외우기', cast: '기가 슬래시: 황혼', bm: { [SLD]: C0 }, face: 0, mv: ESD }, [cone(C0, 270, 225, 50, 'warn')]],
        ['[기가 슬래시: 황혼] 첫째 왼쪽 225도: 동쪽 곁이면 안전.', { s: '첫째', cast: '기가 슬래시: 황혼', face: 0, tint: DK }, [cone(C0, 270, 225, 97)]],
        ['[기가 슬래시: 황혼] 둘째 오른쪽 270도: 서쪽 곁으로.', { s: '둘째', cast: '기가 슬래시: 황혼', face: 0, tint: DK, mv: WSD }, [cone(C0, 90, 270, 97)]],
        ['[기가 슬래시: 황혼] 셋째 앞 210도: 등 뒤 남쪽 곁으로.', { s: '셋째', cast: '기가 슬래시: 황혼', face: 0, tint: DK, mv: SSD }, [cone(C0, 0, 210, 97)]]
      ], { kp: ['옆 · 옆 · 앞뒤 순서'] }),

      C('그림자 소환 = 보스 셋 + 분신 둘 → 내파 둘', 'Shadow Spawn', '그림자 소환', '때릴 수 없는 분신 「왕의 어둠」 둘이 나타남 → 어둠의 왕의 기가 슬래시: 황혼 셋에 이어 분신 하나가 기가 슬래시 둘 → 어둠의 왕 내파 → 분신 내파 · 저마다 선 자리 기준이라 쓰는 쪽을 먼저 찾음 · 자리는 예시', [
        ['[그림자 소환] 왕의 어둠 둘이 나타남: 어둠의 왕의 칼 셋을 먼저 피하며 분신의 칼도 봄.', { s: '분신 둘', cast: '그림자 소환', face: 0, mv: SSD }, [hold(U(SHA, [-42, 0], 13, '#8a70c0'), 99), hold(U(SHA + '#2', [42, 0], 13, '#8a70c0', { nl: 1 }), 99)]],
        ['[기가 슬래시] 서쪽 분신의 첫 칼이 왼쪽 225도: 그 분신의 오른쪽으로.', { s: '분신 첫째', cast: '기가 슬래시', by: SHA, face: 0, uface: { [SHA]: 0 }, mv: GP([4, 40], 11, 14) }, [cone([-42, 0], 270, 225, 190)]],
        ['[기가 슬래시] 둘째는 오른쪽 270도: 분신의 왼쪽 곁으로 넘어감.', { s: '분신 둘째', cast: '기가 슬래시', by: SHA, face: 0, uface: { [SHA]: 0 }, mv: asg([[-59, -6], [-59, 6], [-70, -15], [-70, -5], [-70, 5], [-70, 15], [-82, -9], [-82, 9]]) }, [cone([-42, 0], 90, 270, 190)]],
        ['[내파] 어둠의 왕 구슬 다음에 분신 구슬: 어둠의 왕은 서쪽이 커서 동쪽으로.', { s: '본체 내파', cast: '내파', face: 0, form: { [SLD]: '구슬왼' }, mv: GP([60, 36], 10, 14) }, [cone(C0, 270, 180, 97), cone(C0, 90, 180, kL(12))]],
        ['[내파] 이어서 동쪽 분신도 동쪽 구슬을 키움: 그 분신의 서쪽으로 12m 넘게 떨어짐.', { s: '분신 내파', cast: '내파', by: SHA + '#2', face: 0, uface: { [SHA + '#2']: 0 }, form: { [SHA + '#2']: '구슬오' }, mv: GP([-30, 36], 11, 14) }, [cone([42, 0], 90, 180, 190), cone([42, 0], 270, 180, kL(12))]]
      ], { kp: ['누가 쓰는지 먼저', '보인 차례대로'] }),

      C('불승분노(탱커 셋 직선) → 암흑 신성 → 고통의 반향', 'Unbridled Rage · Dark Nova · Echoes of Agony', '불승분노', '불승분노 = 세 연합 탱커에게 폭 8m 직선 · 바로 이어 암흑 신성 = 여러 명에게 6m 산개 · 고통의 반향은 이제 일곱 번 · 대상은 예시', [
        ['[불승분노] 탱커마다 폭 8m 직선: T1 경감 · 탱커끼리 방향을 벌리고 나머지는 비킴.', { s: '탱커 직선', cast: '불승분노', mk: ['T1', 'T2'], mkc: RED, mv: { T1: [0, -50], T2: [56, 14], D1: [-20, 32], D2: [20, 40], H1: [-36, 54], H2: [36, 60], D3: [-10, 58], D4: [10, 68] } }, [band(C0, [0, -97], kL(8)), band(C0, [94, 24], kL(8)), band(C0, [-94, 24], kL(8)), ALK('C', [-56, 14])]],
        ['[암흑 신성] H2 · D3 · D4에게 6m 산개: 서로 겹치지 않게 벌림.', { s: '산개', cast: '암흑 신성', mk: ['H2', 'D3', 'D4'], mkc: PUR, tint: DK, mv: { T1: [0, -36], T2: [30, -28], H2: [64, 36], D3: [-60, 44], D4: [2, 80], H1: [-28, 32], D1: [-28, 14], D2: [28, 12] } }, [['H2', 'D3', 'D4'].map(r => on(r, kL(6)))]],
        ['[고통의 반향] H1에게 24인 쉐어 일곱 번: 경감과 치유를 끝까지.', { s: '쉐어 7번', cast: '고통의 반향', mk: ['H1'], mkc: GRN, mv: RC1([0, 46], 12.4) }, [on('H1', kL(5), 'safe')]]
      ], { kp: ['직선 → 산개 → 모이기'], roles: { T1: '불승분노 경감', T2: '방향 벌리기', H1: '광역 치유 이어 쓰기' }, fx: [['d', '받는 마법 피해량 증가', '암흑 신성에 맞음', '', '겹쳐 맞지 않기']] }),

      C('속박의 진 = 셋째 자리에서 → 첫째 자국으로', 'Binding Sigil · Soul Binding', '속박의 진', '분홍 9m 원이 세 묶음 차례로 보였다가 사라짐 → 같은 차례로 터짐(영혼 속박: 묶인 뒤 피해) → 한 원의 가운데에는 다른 원이 닿지 않음 → 나중에 터질 자리에서 기다렸다가 첫 묶음이 터진 자리로 · 자리는 예시', [
        ['[속박의 진] 첫째 묶음이 보임: 자리를 기억.', { s: '첫째 묶음', cast: '속박의 진', face: 0, mv: { T1: [0, -34], T2: [30, -26], D1: [-28, 20], D2: [28, 20], H1: [-34, 48], H2: [34, 48], D3: [-10, 52], D4: [10, 54] } }, [SET(0, 'warn')]],
        ['[속박의 진] 둘째 묶음이 보임: 첫째와 엇갈린 자리.', { s: '둘째 묶음', cast: '속박의 진', face: 0 }, [SET(1, 'warn')]],
        ['[속박의 진] 셋째 묶음이 보임: 셋째 원 가운데로 가서 기다림.', { s: '셋째에서 대기', cast: '속박의 진', face: 0, mv: asg(SGW) }, [SET(2, 'warn')]],
        ['[영혼 속박] 첫째 묶음이 터짐: 셋째 자리 가운데면 닿지 않음.', { s: '첫째 터짐', cast: '영혼 속박', face: 0, tint: DK }, [SET(0, 'bad')]],
        ['[영혼 속박] 둘째 묶음이 터질 차례: 그 전에 가장 가까운 첫째 자국으로 들어감.', { s: '첫째 자국으로', cast: '영혼 속박', face: 0, tint: DK, mv: asg(SGG) }, [SET(1, 'bad')]],
        ['[영혼 속박] 셋째 묶음까지 터짐: 그대로 첫째 자국에서 버팀.', { s: '셋째 터짐', cast: '영혼 속박', face: 0, tint: DK }, [SET(2, 'bad')]]
      ], { kp: ['셋째 가운데 → 첫째 자국'], fx: [['d', '증오의 주박', '영혼 속박에 맞음', '', '묶인 뒤 큰 피해']] }),

      C('파멸 강타 = 연합마다 탑 하나', 'Damning Strikes', '파멸 강타', '3m 탑 셋이 서고 약 2.5초 간격으로 하나씩 떨어짐(충격) → 연합 A · B · C가 하나씩 8명으로 받음 · 어둠의 왕이 연합마다 한 명을 잡아 탑으로 던짐 · 비면 전체 피해 + 지속 피해(충격파 · 고통) · 그림은 여덟 명이 보이게 탑을 넓게 그림 · 자리와 차례는 예시', [
        ['[파멸 강타] 탑 셋이 나타남: 연합마다 하나씩 맡아 나눠 들어감.', { s: '탑 셋', cast: '파멸 강타', face: 180, mv: { T1: [-26, 14], T2: [-10, 26], D1: [-34, 24], D2: [-20, 34], H1: [-34, 48], H2: [-12, 50], D3: [-28, 60], D4: [-6, 62] } }, [[[-54, 34], [0, -60], [54, 34]].map(p => cir(p, 17, 'warn', { c: ORA })), ALU('B', [26, -40], 12), ALU('C', [36, 52], 12)]],
        ['[충격] 우리 탑에 여덟 명이 모여 받음: 한 명이라도 빠지면 위험.', { s: '첫 탑', cast: '충격', face: 180, bm: { [SLD]: [-22, 4] }, tint: FLASH, mv: RC1([-54, 34], 12.4) }, [cir([-54, 34], 17, 'safe'), cir([0, -60], 17, 'warn', { c: ORA }), cir([54, 34], 17, 'warn', { c: ORA }), ALU('B', [0, -60], 12), ALU('C', [54, 34], 12)]],
        ['[충격] 이어서 연합 B와 C의 탑: 빈 탑이 없는지 끝까지 확인.', { s: '둘째 · 셋째', cast: '충격', face: 180, bm: { [SLD]: C0 }, tint: FLASH }, [cir([0, -60], 17, 'safe'), cir([54, 34], 17, 'safe'), ALU('B', [0, -60], 12), ALU('C', [54, 34], 12)]]
      ], { kp: ['연합마다 탑 하나 · 8명'], roles: { T1: '파티 경감', H1: '광역 치유' }, fx: [['d', '고통', '탑이 비어 충격파', '', '지속 피해']] }),

      C('저승의 분노 ② = 신성 폭발 네 번으로 한 바퀴', 'Cthonic Fury II · Dark Nebula ×4', '신성 폭발', '발판 넷으로 바뀐 뒤 보랏빛 선 넷이 차례로 → 첫째와 둘째 선이 만나는 발판에서 시작하면 약 3초마다 옆 발판으로 밀려 한 바퀴 돎 → 넷째에 도착한 발판에서 기가 슬래시: 황혼 → 섞인 가시 + 암흑 신성(산개) → 저승의 분노로 판 복구 · 도는 방향은 예시', [
        ['[신성 폭발] 첫 선이 남쪽 발판: 다음 선 쪽인 동쪽 다리를 보고 선 곁에 섬.', { s: '첫 자리', cast: '신성 폭발', face: 180, mv: RC1(PLT.S, 12.4, 20) }, [NEB('S', 45)]],
        ['[신성 폭발] 첫째: 남쪽 → 동쪽 발판으로 밀림.', { s: '남 → 동', cast: '신성 폭발', face: 180, tint: DK, mv: RC1([3, 51], 12.4, 20), kb: { dir: 45, d: kL(20), arrow: true, wall: false } }, [NEB('S', 45)]],
        ['[신성 폭발] 둘째: 동쪽 → 북쪽 발판으로 밀림.', { s: '동 → 북', cast: '신성 폭발', face: 180, tint: DK, mv: RC1([51, -3], 12.4, 20), kb: { dir: 315, d: kL(20), arrow: true, wall: false } }, [NEB('E', 315)]],
        ['[신성 폭발] 셋째: 북쪽 → 서쪽 발판으로 밀림.', { s: '북 → 서', cast: '신성 폭발', face: 180, tint: DK, mv: RC1([-3, -51], 12.4, 20), kb: { dir: 225, d: kL(20), arrow: true, wall: false } }, [NEB('N', 225)]],
        ['[신성 폭발] 넷째: 서쪽 → 남쪽 발판으로 돌아옴.', { s: '서 → 남', cast: '신성 폭발', face: 180, tint: DK, mv: RC1([-51, 3], 12.4, 20), kb: { dir: 135, d: kL(20), arrow: true, wall: false } }, [NEB('W', 135)]],
        ['[기가 슬래시: 황혼] 마지막 발판에서 칼 셋: 첫 칼 반대부터 어둠의 왕 곁을 돎.', { s: '발판 위 칼 셋', cast: '기가 슬래시: 황혼', bm: { [SLD]: { to: [0, 54], leap: 1 } }, face: 0, tint: DK, mv: { T1: P(40, 21, PLT.S), D1: P(70, 21, PLT.S), D2: P(100, 21, PLT.S), T2: P(130, 21, PLT.S), H1: P(45, 34, PLT.S), H2: P(45, 46, PLT.S), D3: P(45, 58, PLT.S), D4: P(45, 70, PLT.S) } }, [cone(PLT.S, 270, 225, 160)]]
      ], { D: ISL({ sq: 1, dl: 0.5 }), kp: ['첫째 · 둘째 선이 만나는 발판', '한 바퀴 돌아옴'] }),

      C('그림자 소환 ② = ×자 줄 → 멸망의 궤도', 'Shadow Spawn II · Doom Arc', '멸망의 궤도', '어둠의 왕의 줄 넷에 이어 분신 둘이 ×자로 줄을 그음 → 터지는 순간 가운데로 · 멸망의 궤도 = 긴 시전 뒤 강한 전체 피해 + 15초 지속 피해(고통), 어둠의 왕의 공격력 상승 → 이 뒤로 후반 처음부터 되풀이 · 분신 자리는 예시', [
        ['[그림자 타격] 분신 둘이 ×자로 줄을 겨눔: 줄 사이 남쪽에 섬.', { s: '×자 줄', cast: '그림자 타격', by: SHA, face: 180, bm: { [SLD]: C0 }, mv: GP([0, 62], 10, 12) }, [hold(U(SHA, P(315, 88), 12, '#8a70c0'), 1), hold(U(SHA + '#2', P(45, 88), 12, '#8a70c0', { nl: 1 }), 1), band(P(315, 97), P(135, 97), kL(10), 'warn'), band(P(45, 97), P(225, 97), kL(10), 'warn')]],
        ['[그림자 타격] ×자가 터짐: 줄 사이에서 가운데 쪽으로 달릴 준비.', { s: '터짐', cast: '그림자 타격', by: SHA, face: 180, tint: DK, mv: GP([0, 58], 10, 12) }, [band(P(315, 97), P(135, 97), kL(10)), band(P(45, 97), P(225, 97), kL(10))]],
        ['[그림자 파동] 물결이 바깥으로 번짐: 이미 지나간 가운데로 들어감.', { s: '가운데로', cast: '그림자 파동', by: null, face: 180, mv: RG(C0, 23) }, [[45, 135].flatMap(a => [-1, 1].map(s => { const c = P(a + 90, 41.5 * s); return band(P(a, 96, c), P(a + 180, 96, c), kL(5)); }))]],
        ['[멸망의 궤도] 강한 전체 피해와 지속 피해: 경감 · 보호막 뒤 치유를 이어서.', { s: '큰 전체 + 지속 피해', cast: '멸망의 궤도', face: 180, tint: { c: '#c04060', a: 0.3 }, mv: GP([0, 40], 13, 14) }]
      ], { kp: ['터지면 가운데로', '멸망의 궤도에 경감'], roles: { T1: '파티 경감', H1: '광역 치유 이어 쓰기', H2: '보호막', D1: '경감' }, fx: [['d', '고통', '멸망의 궤도', '15초', ''], ['b', '공격력 상승', '어둠의 왕', '', '되풀이할수록 아파짐']] })
    ] };

  H.add({
    key: 'dtva1', raid: '쥬노: 첫 번째 반향세계', en: ['jeuno: the first walk', 'jeuno', 'echoes of vanadiel 1'], names: ['쥬노: 첫 번째 반향세계', '쥬노', '바나딜 1'], lv: 100,
    BC: { [REP]: '#c89050', [SLM]: '#60c090', [PATH]: '#d0a060', [PR]: PRC, [LR]: GOL, [ROD]: YEL, [CRB]: '#d07040', [SPI]: '#8a6a4a', [GOB]: '#6a8a40', [DCP]: '#8a70b0', [AQ]: '#4a90b0', [FN]: FNC, [DT]: '#b070d0', [GW]: '#90c8c0', [BW]: '#b0e0d0', [GRK]: '#a09070', [SPR]: '#80b0d0', [DES]: '#a08050', [HM]: HMC, [GK]: GKC, [TT]: TTC, [MR]: MRC, [EV]: EVC, [SHD]: '#e0d0a0', [ORB]: '#d0d8ff', [FLW]: PNK, [LOR]: GOL, [SLD]: SLC, [SHA]: '#8a70c0', [SPK]: ORA, [ALN.B]: ALC.B, [ALN.C]: ALC.C, [ALT.B]: ALC.B, [ALT.C]: ALC.C },
    ov: { title: '한눈에 보는 쥬노: 첫 번째 반향세계', one: '프리슈 · 파프니르 · 아크 엔젤 다섯을 지나 어둠의 왕과 겨루는 24인 연합 레이드. 몸짓과 순서를 먼저 읽는 싸움',
      lines: ['**프리슈** = 팔 돌린 횟수만큼 큰 고리 · 밀릴 때는 구석을 등지기', '**파프니르** = 꼬리 → 앞 · 입 → 안 · 발톱 → 밖', '**아크 엔젤** = 줄이 이어진 상대만 공격 · 메테오와 자폭 은신술 끊기', '**어둠의 왕** = 칼 순서 외우기 · 가시가 가리키는 쪽이 탐'],
      wipe: '자폭 은신술 · 치명적인 분할을 못 끊음',
      text: '보스 넷과 길목 싸움 셋. 쥬노 하층 → 프리슈(고리 · 번지는 원 · 가시와 넉백 · 구슬 · 24인 탑) → 보야다 나무 → 파프니르(꼬리 · 입 · 발톱 · 24인 직선 쉐어 · 화살잠자리 · 네 겹 고리) → 르아운 정원 → 아크 엔젤 다섯(결전 · 명경지수 · 도는 부채꼴 · 참수형 · 분신 줄 · 방패 부수기 · 돌진) → 어둠의 왕(칼 둘 → 셋 · 번지는 줄 · 큰 구슬 · 발판 넷 · 보랏빛 선 · 분신 · 분홍 원 세 묶음 · 연합별 탑).',
      flow: [['프리슈', '팔 횟수', '구석 넉백', PRC], ['파프니르', '빛나는 곳', '네 겹 고리', FNC], ['아크 엔젤', '내 상대만', '끊기 셋', AAC], ['어둠의 왕', '칼 순서', '발판 · 선', SLC]] },
    PH: WALK(CUT(chain([A1, A2, A3, A4, A5, A6]))),
    GL: [
      ['너클 샌드위치', '어느 고리?', '팔을 돌린 횟수만큼 큰 고리 바로 밖. 터지면 바로 안으로.'],
      ['나찰칠성권', '어디에 서?', '한 번은 보스 곁 가운데, 두 번 · 세 번은 빈 구석을 등지고.'],
      ['공격 태세', '무엇을 봐?', '빛나는 곳. 꼬리 = 앞 · 입 = 안쪽 · 발톱 = 바깥.'],
      ['결전', '누구를 쳐?', '줄이 이어진 아크 엔젤. 다른 상대에게는 피해가 안 들어감.'],
      ['내파', '어느 쪽?', '작은 구슬 쪽으로 가서 몸에서 12m 떨어짐.'],
      ['주황 가시', '어디가 타?', '가시가 가리키는 쪽. 안 = 다리로 · 밖 = 발판 가운데로.'],
      ['속박의 진', '어디서 기다려?', '셋째 원 가운데. 첫째가 터지면 그 자국으로.']
    ],
    EV: [
      ['va1b', 11, '배니시가', 'aoe', null, 0, 1], ['va1b', 65, '개량 곤륜팔상각', 'tb', 'T1', 1, 0], ['va1b', 139, '배니시가 IV', 'aoe', null, 4, 0], ['va1b', 199, '몽상아수라권', 'big', null, 5, 1],
      ['va1c', 11, '암흑물질 폭발', 'aoe', null, 1, 0], ['va1c', 99, '해로운 숨결', 'big', null, 3, 0], ['va1c', 113, '날카로운 돌말뚝', 'tb', 'T1', 3, 1], ['va1c', 131, '폭풍 날개', 'aoe', null, 5, 0], ['va1c', 260, '암흑물질 폭발', 'aoe', null, 1, 0],
      ['va1d', 13, '구름 가르기', 'tb', 'T1', 1, 1], ['va1d', 92, '항용천추락', 'big', null, 4, 0], ['va1d', 137, '지배의 참격', 'aoe', null, 5, 1], ['va1d', 168, '홀리', 'aoe', null, 6, 2], ['va1d', 304, '오만의 화신', 'big', null, 9, 0], ['va1d', 314, '구름 가르기', 'tb', 'T1', 1, 1], ['va1d', 369, '치명적인 분할', 'big', null, 9, 2], ['va1d', 482, '구름 가르기', 'tb', 'T1', 1, 1], ['va1d', 496, '뇌둔술', 'aoe', null, 9, 1],
      ['va1e', 67, '증오의 화염', 'aoe', null, 2, 0], ['va1e', 89, '저승의 분노', 'aoe', null, 3, 0], ['va1e', 164, '고통의 반향', 'big', null, 5, 1], ['va1e', 178, '저승의 분노', 'aoe', null, 5, 2],
      ['va1f', 222, '테라 슬래시', 'big', null, 0, 1], ['va1f', 312, '불승분노', 'tb', 'T1', 3, 0], ['va1f', 328, '고통의 반향', 'big', null, 3, 2], ['va1f', 371, '충격', 'big', null, 5, 1], ['va1f', 392, '저승의 분노', 'aoe', null, 6, 0], ['va1f', 466, '저승의 분노', 'aoe', null, 6, 5], ['va1f', 531, '멸망의 궤도', 'aoe', null, 7, 3]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '콘텐츠 · 몹 · 기술 이름(번호로 맞춤) · 범위'],
      ['영문 위키(consolegameswiki) · Jeuno: The First Walk', 'https://ffxiv.consolegameswiki.com/wiki/Jeuno:_The_First_Walk', '기술 설명 · 대처'],
      ['공개 타임라인 · 트리거(cactbot)', 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/alliance/jeuno-first-walk.txt', '기술 번호 · 시간 순서'],
      ['공개 장판 자료(BossMod)', 'https://github.com/awgil/ffxiv_bossmod', '장판 크기 · 각도 · 경기장 모양 · 막대와 가시 자리'],
      ['일본어 글 공략(Game8) · ジュノ：ザ・ファーストウォーク', 'https://game8.jp/ff14/653251', '대기 자리 · 연합 나누기 · 끊기']
    ],
    VID: [],
    audit: '이름은 모두 한섭 게임 데이터의 번호로 맞춤(콘텐츠 1015 · 몹 13351 · 13662 · 13640~13645 · 13653 · 13654). 기술 번호와 시간은 공개 타임라인(cactbot), 장판 크기와 각도는 게임 데이터의 범위 값과 공개 장판 자료(BossMod)를 서로 맞춰 봄. 대처는 영문 위키와 일본어 글 공략(Game8)으로 확인함. 예시로 그린 것: 배니시 폭풍 막대와 가시 무늬 · 구슬과 화차와 월광 구슬 자리 · 광분 길 · 그림자 타격 줄 자리 · 속박의 진 세 묶음 자리 · 신성 폭발이 도는 방향 · 탑을 맡는 연합 · 누가 끊는지. 몽상아수라권과 파멸 강타 탑은 여덟 명과 세 연합이 보이게 실제(6m · 3m)보다 넓게 그림. 자료끼리 다른 것: 참수형 부채꼴은 게임 데이터 270도(공개 장판 자료는 240도로 봄) → 270도로 그림. 내파의 큰 구슬 쪽은 게임 데이터에 12m 반원과 넓은 반원이 함께 있어, 위키 설명대로 큰 쪽 절반 전체로 그림. 대선풍은 시전 10m · 판정 9m라서 10m로 그림. 확인 못 함: 치명적인 분할과 에테르 배분이 시작되는 정확한 조건 · 파멸 강타에서 잡혀 가는 한 명을 고르는 기준 · 고통의 반향 대상 기준 · 연합마다 맡는 자리의 한섭 관행. 한섭 글 공략은 찾지 못함. 전투 기록이 아직 없어 다시보기 채점(일치율)은 첫 기록이 들어온 뒤에 함.'
  });
})();
