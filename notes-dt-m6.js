/* notes-dt-m6.js — 아르카디아 선수권: 크루저급 2 + 크루저급(영웅) 2 (슈거 라이엇)
 * 열쇠 arc2 · arcs2 · 페이즈 ar6n0~ar6n3 · ar6s0~ar6s5 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1021 · 1022 · BNpcName 13822~13835 · Action A654~A675 · A676~A6BD · 9A2C · 9A2D · 9A37 · 9A3D 한글 이름 · 범위 · Status 4451~4457)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r6n · r6s) · 공개 모듈(BossmodReborn M06N · M06S 크기 · 강과 다리 좌표 · 탑 자리 · 유사 자리 · 적란운 자리) · 한국 공략 시트(시각 · 자리 그림)
 * 지형: 한 변 40m 네모 · 바깥 테두리에 닿으면 사망 → 1m = 5. 바닥 그림(낙서 · 사막 · 강 · 흙탕 · 용암)은 '그림 바닥' 유닛의 형태로 바꿈(강과 다리는 실제 좌표).
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain) · 날것 sq/gq 만 씀 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const SR = '슈거 라이엇', SRC1 = '#e8489a', BM = '그래피티 봄', HB = '날개 봄', TG = '과녁', AR = '슈거 화살', CL = '적란운', MB = '슈거 몰볼', SU = '슈거 서큐버스', PU = '슈거 푸딩', SQR = '다람쥐', SH = '양', JB = '재버워크', RY = '둥글날개', CT = '냥아치', CA = '선인장', FL = '그림 바닥', QS = '유사';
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
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; return [LAST(z.a || z.xy), z.b].some(q => Array.isArray(q) && Math.hypot(q[0] - p[0], q[1] - p[1]) < 14); });
    if (hit) { if (o.gq >= n) { delete o.gq; delete o.out; } else o.gq++; } }); };
  // 카드 마무리(모든 카드에 한 번): ① 걷는 길이 보스 · 쫄 몸(r 7 이상)을 뚫으면(바닥 그림 · 유사는 빼고) 둘레를 돌아가는 경로점을 넣음 ② 경기장 밖으로 넘치는 장판은 clip:1 로 자름(사람을 따라다니는 원은 그 장면의 사람 자리에서)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) || (v[0] && v[0].at) ? v.map(x => pts(x)[0]) : [v.pol ? P(v[0], v[1]) : v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - (A.w || 64), Math.abs(p[1]) - (A.h || 96)) : Math.hypot(p[0], p[1]) - 100;
      const U = d.filter(o => o && o.b && (o.r || 11) >= 7 && !o.on && o.b !== FL && !String(o.b).startsWith(QS) && end(o)).map(o => ({ n: String(o.b), p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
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
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { HOLD(c); const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };
  // 여러 장면에 걸친 장판은 장면마다 하나씩(gq 장면 끝에 작아지며 사라지므로)
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d = c.d.flatMap(o => o && o.z && o.k !== 'warn' && !o.env && !o.hole && o.gq > o.sq && o.gq < 90 ? Array.from({ length: Math.min(o.gq, n) - o.sq + 1 }, (_, i) => Object.assign({}, o, { sq: o.sq + i, gq: o.sq + i })) : [o]); c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };



  /* ---- 바닥 · 보스 · 징 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false };
  // 징(한국 파티): A~D = 북동남서 13m · 1~4 = 북서부터 시계 방향 대각
  const K6 = 66, MKS = [{ m: 'A', xy: [0, -K6] }, { m: 'B', xy: [K6, 0] }, { m: 'C', xy: [0, K6] }, { m: 'D', xy: [-K6, 0] }, { m: '1', xy: [-K6, -K6] }, { m: '2', xy: [K6, -K6] }, { m: '3', xy: [K6, K6] }, { m: '4', xy: [-K6, K6] }];
  // fl = 바닥 그림 형태(낙서 · 사막 · 강 · 흙탕 · 용암 · 감전…) · o = 보스에 더할 것
  const D0 = (fl = '낙서', o = {}) => [SQ, Object.assign({ b: SR, xy: C0, r: 11, c: SRC1 }, o), { b: FL, xy: C0, r: 20, c: '#cfc8d8', md: fl, nl: 1 }, ...MKS];
  const FLR = f => ({ [FL]: f });
  const HOME = { T1: [0, -28], T2: [22, -20], D1: [-22, 18], D2: [22, 18], H1: [-36, 38], H2: [36, 38], D3: [-13, 48], D4: [13, 48] };

  /* ---- 그림 도우미 ---- */
  const BC6 = '#3aa88a', HC6 = '#b070e0', AC6 = '#38c878';
  // 봄 · 날개 봄 묶음 (자리 셋) — 원은 반지름 15m · 날개 봄은 보는 쪽으로 16m 날아간 뒤 터짐
  const BMB = (pts, sq, gq, n = BM, i0 = 0, o = {}) => pts.map((p, i) => Object.assign({ b: NM(n, i + i0), xy: p, r: n === BM ? 9 : 9, c: n === BM ? BC6 : HC6, nl: i ? 1 : 0, sq, gq, out: 'fade' }, o));
  const FC = (n, pts, a, i0 = 0) => Object.fromEntries(pts.map((_, i) => [NM(n, i + i0), Array.isArray(a) ? a[i] : a]));
  const TO = (n, pts, i0 = 0) => Object.fromEntries(pts.map((p, i) => [NM(n, i + i0), { to: p, leap: 1 }]));
  const CIR = (pts, r, sq, k = 'bad', gq = sq, o = {}) => pts.map(p => ZC(p, r, sq, k, gq, Object.assign({ clip: 1 }, o)));
  const LK = (n, pts, sq, gq = sq, c = '#ff70c0', i0 = 0, f = C0) => pts.map((p, i) => TE(SR, NM(n, i + i0), f, p, sq, gq, c));
  const COL3 = x => [[x, -100], [x, 0], [x, 100]], ROW3 = y => [[-100, y], [0, y], [100, y]];
  // 화살 격자: 폭 7m 띠 셋씩 · 0 = 서(북)쪽 첫 줄부터 · 1 = 둘째 줄부터
  const LN = p => [0, 1, 2].map(i => r1(-83.3 + 33.3 * p + 66.7 * i));
  const ARN = (p, sq, gq) => LN(p).map((x, i) => ({ b: NM(AR, i), xy: [x, -104], r: 8, c: AC6, nl: i ? 1 : 0, sq, gq, out: 'fade' }));
  const ARE = (p, sq, gq) => LN(p).map((y, i) => ({ b: NM(AR, i + 3), xy: [104, y], r: 8, c: AC6, nl: 1, sq, gq, out: 'fade' }));
  const GRD = (p, sq, k = 'bad', gq = sq, o) => [...LN(p).map(x => BQ([x, -100], [x, 100], 35, sq, k, gq, o)), ...LN(p).map(y => BQ([-100, y], [100, y], 35, sq, k, gq, o))];
  const ARF = Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [NM(AR, i), i < 3 ? 180 : 270])), ARGO = (p, e = 1) => Object.fromEntries([...LN(p).map((x, i) => [NM(AR, i), [x, 104]]), ...(e ? LN(p).map((y, i) => [NM(AR, i + 3), [-104, y]]) : [])]);
  // 선인장: 한 번에 다섯(반지름 10m) — w = 몇째 묶음
  const CW = [[[55, -80], [80, -50], [-50, -5], [-80, 45], [55, 80]], [[80, -80], [-80, -50], [0, -5], [0, 45], [-80, 80]], [[0, -80], [0, -52], [80, -5], [-50, 37], [80, 80]], [[-80, -80], [41, -50], [-80, -5], [41, 43], [-50, 80]]];
  const CAC = (w, sq, gq, i0 = w * 5) => CW[w].map((p, i) => ({ b: NM(CA, i + i0), xy: p, r: 8, c: '#5aa848', nl: i ? 1 : 0, sq, gq, out: 'fade' }));
  const QSU = (f, sq, gq) => { const p = { 가운데: C0, 북: [0, -100], 남: [0, 100], 서: [-100, 0], 동: [100, 0] }[f]; return Object.assign({ b: QS, xy: p, r: 10, c: '#8e7040', md: f, nl: 1, sq }, gq ? { gq, out: 'fade' } : {}); };
  const QSZ = (f, sq, k = 'bad', gq = sq) => ZC({ 가운데: C0, 북: [0, -100], 남: [0, 100], 서: [-100, 0], 동: [100, 0] }[f], 115, sq, k, gq, { clip: 1, c: '#b8863a', fall: 0 });

  /* ---- 공통 자리 ---- */
  const S8 = [[-7, -13], [7, -13], [-19, -5], [19, -5], [-7, 2], [7, 2], [-13, 14], [13, 14]], SC = (c, f = 1, o = R8) => GO(o, S8.map(p => [r1(c[0] + p[0] * f), r1(c[1] + p[1] * f)]));
  const PUP = S(SC([0, 40], 0.9), { H1: [0, 45] }); // 푸딩 파티: 표식이 붙은 H1 이 한가운데
  const SQ4 = [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]], G4 = (list, c, f = 1) => GO(list, SQ4.map(p => [r1(c[0] + p[0] * f), r1(c[1] + p[1] * f)]));
  const G1 = ['T1', 'H1', 'D1', 'D3'], G2 = ['T2', 'H2', 'D2', 'D4'], F1 = ['T1', 'H2', 'D1', 'D2'], F2 = ['T2', 'H1', 'D3', 'D4'];
  const TWO = (a, c) => ({ [a[0]]: [r1(c[0] - 6), c[1]], [a[1]]: [r1(c[0] + 6), c[1]] });
  const CLK = d => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d), D4: P(45, d), D2: P(135, d), D1: P(225, d), D3: P(315, d) });
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  // 날개 낙서: 서 있던 자리에서 방향 v 쪽으로 34m — kb 로 날림
  const JMP = (pos, v) => { const L = Math.hypot(...v), u = [v[0] / L, v[1] / L]; return Object.entries(pos).map(([r, p]) => ({ from: [r1(p[0] - u[0] * 4), r1(p[1] - u[1] * 4)], d: 170, who: [r], arrow: true, t: 0.35 })); };
  const LND = (pos, v) => { const L = Math.hypot(...v); return MAP(pos, p => [p[0] + v[0] / L * 170, p[1] + v[1] / L * 170]); };
  // 강: 땅 위 산개(물 밖) · 다리 위 모임
  const LAND8 = { T1: [-26, -84], D3: [-62, -64], H1: [-68, -22], T2: [38, -46], D4: [64, -74], H2: [78, -10], D1: [-44, 72], D2: [28, 68] };
  const BRN = [6, -46], BRW = [-42, 15], BRE = [35, 30], BR = c => SC(c, 0.62);
  const BRV = [16, 12]; // 강에서 보스 자리(가운데 강 동쪽)
  const CS = [0, 75], CNE = [75, -40], CNW = [-65, -40];
  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Cruiserweight M2 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Cruiserweight_M2_(Savage)', '첫 부분 기술 설명']
      : ['영문 위키(consolegameswiki) · AAC Cruiserweight M2', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Cruiserweight_M2', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r6s' : 'r6n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r6s' : 'r6n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M06SSugarRiot' : 'M06NSugarRiot'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 강과 다리 좌표 · 유사 · 적란운' + (savage ? ' · 탑' : '') + ' 자리'],
    ...(savage ? [['한국 공략 시트 · 크루저급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 8008 글)', 'https://www.inven.co.kr/board/ff14/4338/8008', '한국 파티 징 · 자리 그림 · 처리 순서 · 시각'], ['한국 공략 시트 · 크루저급(영웅) (인벤 팁과 노하우 7981 글)', 'https://www.inven.co.kr/board/ff14/4338/7981', '시각 · 쫄 처리 설명'], ['포스타입 · 크루저급2(영웅) 공부 노트', 'https://www.postype.com/@chwihyang/post/19967397', '처리 순서 견주기']] : [])
  ];

  /* =========================== 일반 =========================== */
  const WCOL = GO(['T1', 'D1', 'T2', 'D2', 'H1', 'D3', 'H2', 'D4'], [[-68, -27], [-68, -9], [-68, 9], [-68, 27], [-84, -27], [-84, -9], [-84, 9], [-84, 27]]);
  // 과녁으로 모이는 화살 넷(예시): 북 · 북동 · 동 · 남동 → 가운데를 지나 반대편까지
  const TGA = [[0, -100], [100, -100], [100, 0], [100, 100]], TGF = [180, 225, 270, 315], TGL = TGA.map(p => [p, [-p[0], -p[1]]]);
  const GAP = GO(R8, [22.5, 112.5, 202.5, 292.5].flatMap(a => [P(a - 2.5, 72), P(a + 2.5, 88)]));
  const TSPR = { T1: [0, 26], T2: [0, 62], H1: [-34, 22], H2: [34, 22], D1: [-66, 14], D2: [66, 14], D3: [-94, -14], D4: [94, -14] };
  const COR4 = { T1: [-88, -92], D3: [-92, -80], H1: [-92, 80], D1: [-88, 92], T2: [88, -92], D4: [92, -80], H2: [92, 80], D2: [88, 92] };

  H.add({
    key: 'arc2', raid: '아르카디아 선수권: 크루저급 2', en: ['aac cruiserweight m2', 'm6n', 'r6n'], names: ['아르카디아 선수권: 크루저급 2', '크루저급 2층'], lv: 100,
    BC: { [SR]: SRC1, [BM]: BC6, [HB]: HC6, [AR]: AC6, [CA]: '#5aa848', [CL]: '#7a7f92' },
    ov: { title: '한눈에 보는 크루저급 2', one: '슈거 라이엇. 그린 그림이 그대로 공격이 되는 레이드',
      lines: ['**한손 그래피티** = 봄은 멀리 · 날개 봄은 붙기', '**유사** = 모서리로 · 빠지면 사망', '**불** = 강 안에 모임 · **번개** = 땅에 흩어짐', '**적란운** = 구름 반대편 다리'],
      wipe: '바깥 테두리 · 유사 · 적란운',
      text: '한 변 40m 네모 무대 · 테두리에 닿으면 사망. 한손 그래피티 → 사막(선인장 · 유사) → 양손 그래피티 → 강(슈거 파이어 · 슈거 선더 · 비 · 적란운) → 양손 그래피티와 사막 · 강을 되풀이. 무스 세례가 바닥을 원래대로 되돌림.',
      flow: [['낙서', '한손 · 양손 그래피티', '봄 반대쪽', SRC1], ['사막', '바늘 날리기 · 유사', '꽃 사이 · 모서리', '#c89a50'], ['강', '슈거 파이어 · 슈거 선더', '물 안 · 땅 위', SKY], ['비', '낙뢰 · 계뢰', '구름 반대편', '#7a7f92']] },
    PH: LINK(FIX([
      { id: 'ar6n0', name: '한손 그래피티', color: SRC1,
        wake: '한 변 40m 네모 무대 · 물감이 묻은 바깥 테두리에 닿으면 사망.',
        cards: [
          { h: '준비 · 추천 징 · 무스 세례 = 전체 피해', en: 'Waymarks · Mousse Mural', cast: '무스 세례',
            d: [...D0()],
            cap: '추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 무스 세례 = 전체 피해(사막과 강을 원래 바닥으로 되돌리는 역할도 함)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 대각(예시): 바깥 테두리는 닿으면 사망.',
              '[무스 세례] 피할 수 없는 전체 피해: 가볍게 회복하고 넘김.'
            ],
            seq: [
              { s: '추천 징', mv: CLK(52), face: 'T1' },
              { s: '전체 피해', cast: '무스 세례', by: SR, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['테두리 = 사망'] },

          { h: '한손 그래피티: 봄 = 그 자리에서 큰 폭발 → 봄 없는 쪽', en: 'Single Style (Paint Bomb)', cast: '한손 그래피티',
            d: [...D0(), ...BMB(COL3(52), 1, 2), ...LK(BM, COL3(52), 1), ...CIR(COL3(52), 75, 1, 'warn'), ...CIR(COL3(52), 75, 2)],
            cap: '한손 그래피티(봄) = 보스가 봄 셋을 그리고 줄로 이음 → 그 자리에서 반지름 15m 폭발 · 바닥 표시는 터지기 직전에만 나옴 · 동쪽은 예시',
            start: 0,
            steps: [
              '[한손 그래피티] 보스가 그린 봄 셋이 동쪽에 나타남(예시): 봄이 없는 서쪽 끝으로 옮김.',
              '[폭발] 봄마다 반지름 15m가 터짐: 서쪽에서 무사.'
            ],
            seq: [
              { s: '봄 셋', cast: '한손 그래피티', by: SR, form: { [SR]: '낙서' }, mv: WCOL, face: 0, mk: [] },
              { s: '큰 폭발', cast: '폭발', by: BM, form: { [SR]: '' }, face: 'T1' }
            ],
            roles: RL(), sw: { 0: '바닥에는 표시가 거의 안 나옴 → 봄의 자리만 보고 미리 떨어짐.' },
            kp: ['봄 = 멀리'] },

          { h: '한손 그래피티: 날개 봄 = 보는 쪽으로 날아가 폭발 → 처음 있던 쪽', en: 'Single Style (Heaven Bomb)', cast: '한손 그래피티',
            d: [...D0(), ...BMB(COL3(-52), 1, 2, HB), ...LK(HB, COL3(-52), 1), ...CIR(COL3(28), 75, 1, 'warn'), ...CIR(COL3(28), 75, 2)],
            cap: '한손 그래피티(날개 봄) = 날개 달린 봄 셋이 보는 쪽으로 16m 날아간 뒤 반지름 15m 폭발 → 봄이 처음 있던 쪽이 안전 · 서쪽은 예시',
            start: 0,
            steps: [
              '[한손 그래피티] 날개 봄 셋이 서쪽에서 동쪽을 봄(예시): 봄 뒤쪽인 서쪽 끝에 붙음.',
              '[폭발] 봄이 동쪽으로 16m 날아가서 터짐: 처음 있던 서쪽에서 무사.'
            ],
            seq: [
              { s: '날개 확인', cast: '한손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: FC(HB, COL3(-52), 90), mv: MAP(WCOL, v => [v[0] - 6, v[1]]), face: 0, mk: [] },
              { s: '날아가 폭발', cast: '폭발', by: HB, form: { [SR]: '' }, bm: TO(HB, COL3(28)), face: 'T1' }
            ],
            roles: RL(), kp: ['날개 봄 = 처음 있던 쪽'] },

          { h: '한손 그래피티: 화살 = 사이 칸 · 과녁 = 화살이 과녁으로 모임', en: 'Single Style (Sweet Shot · Throw-up Target)', cast: '한손 그래피티',
            d: [...D0(), ...ARN(0, 1, 1), ...LN(0).map(x => BQ([x, -100], [x, 100], 35, 1, 'warn')), { b: TG, xy: C0, r: 14, c: '#e83848', sq: 2, gq: 3, out: 'fade' },
              ...TGA.map((p, i) => ({ b: NM(AR, i + 6), xy: [p[0] * 1.04, p[1] * 1.04], r: 8, c: AC6, nl: i ? 1 : 0, sq: 2, gq: 3, out: 'fade' })), ...TGL.map(l => BQ(l[0], l[1], 35, 2, 'warn')), ...TGL.map(l => BQ(l[0], l[1], 35, 3))],
            cap: '한손 그래피티(화살) = 화살이 보는 쪽으로 폭 7m 직선 · 과녁이 먼저 나오면 다음 화살은 모두 과녁을 지나감 → 화살과 화살 사이 · 화살의 수와 자리는 예시',
            start: 0,
            steps: [
              '[한손 그래피티] 무대 끝에 화살이 줄지어 나옴(예시): 화살과 화살 사이 칸으로 들어감.',
              '[한손 그래피티] 가운데에 과녁이 생기면 다음 화살은 모두 과녁을 향함: 화살 사이 바깥쪽으로.',
              '[돌진] 화살이 과녁을 지나 반대편까지 날아감: 사이 칸에서 무사.'
            ],
            seq: [
              { s: '화살 사이', cast: '한손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: ARF, mv: S(G4(G1, [-50, -36]), G4(G2, [17, -36])), face: 0, mk: [] },
              { s: '과녁', cast: '한손 그래피티', by: SR, uface: Object.fromEntries(TGF.map((a, i) => [NM(AR, i + 6), a])), mv: GAP, face: 0 },
              { s: '돌진', cast: '돌진', by: NM(AR, 6), form: { [SR]: '' }, bm: Object.fromEntries(TGL.map((l, i) => [NM(AR, i + 6), l[1]])), face: 0 }
            ],
            roles: RL(), sw: { 1: '과녁이 먼저 그려지고 약 14초 뒤에 화살이 나옴 → 과녁을 본 순간부터 가운데를 비움.' },
            kp: ['화살 = 사이', '과녁 = 바깥쪽'] },

          { h: '푸딩 파티 = 다섯 번 나눠 맞기 · 폭풍 색칠 = 탱커 둘 벌어지기', en: 'Pudding Party · Color Riot', cast: '푸딩 파티',
            d: [...D0(), ON('H1', [0, 45], 30, 1, 'buf', 1, { c: GRN }), ON('H1', [0, 45], 30, 2, 'buf', 2, { c: GRN }), ON('T1', [-30, -26], 20, 3, 'warn'), ON('T2', [30, -26], 20, 3, 'warn'), ON('T1', [-30, -26], 20, 4, 'bad', 4, { ok: ['T1'], c: ORA }), ON('T2', [30, -26], 20, 4, 'bad', 4, { ok: ['T2'], c: SKY })],
            cap: '푸딩 파티 = 반지름 6m 쉐어 다섯 번(나중에는 여섯 번) · 폭풍 색칠 = 두 탱커에게 반지름 4m 물감폭탄(난색 = 불 · 한색 = 얼음)',
            start: 0,
            steps: [
              '[푸딩 파티] 한 명에게 쉐어 표식(예시 H1): 모두 모임.',
              '[푸딩 파티] 다섯 번 이어서 나눠 맞음: 끝날 때까지 흩어지지 않음.',
              '[폭풍 색칠] 두 탱커에게 물감폭탄 예고: 서로 벌어지고 나머지는 남쪽.',
              '[물감폭탄] 난색과 한색이 하나씩 터짐: 저마다 방어 기술로 받음.'
            ],
            seq: [
              { s: '모이기', cast: '푸딩 파티', by: SR, mv: PUP, face: 0, mk: ['H1'], mkc: GRN },
              { s: '다섯 번', cast: '푸딩 파티', by: SR, face: 0, hits: { n: 5 }, mk: ['H1'], mkc: GRN },
              { s: '탱커 벌어짐', cast: '폭풍 색칠', by: SR, mv: S(HOME, { T1: [-30, -26], T2: [30, -26] }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '물감폭탄 둘', cast: '난색 물감폭탄', by: SR, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서쪽', '방어 기술'], ['북동쪽', '방어 기술'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['쉐어 다섯 번', '탱커 = 따로'] }
        ] },

      { id: 'ar6n1', name: '사막', color: '#c89a50',
        wake: '2분 4초쯤 풍경화 · 해가 뜨면 무스 세례가 나올 때까지 지속 피해가 이어짐.',
        cards: [
          { h: '풍경화(사막) → 바늘 날리기: 선인장이 다 자라기 전에 사이로', en: 'Sugarscape · Layer · Spray Pain', cast: '풍경화',
            d: [...D0(), ...CAC(0, 3, 4), ...CIR(CW[0], 50, 3, 'warn'), ...CIR(CW[0], 50, 4), ...CAC(2, 4, 5), ...CIR(CW[2], 50, 4, 'warn'), ...CIR(CW[2], 50, 5)],
            cap: '풍경화 = 무대가 사막으로 바뀜 · 그림 가필(해) = 열사병(지속 피해) · 그림 가필(선인장) = 다 자란 선인장마다 반지름 10m, 약 3초 간격으로 여섯 번 · 자리는 예시',
            start: 0,
            steps: [
              '[풍경화] 보스가 사막을 그림: 무대 전체가 모래로 바뀜.',
              '[그림 가필] 해가 그려지고 열사병이 붙음: 사막이 끝날 때까지 꾸준히 회복.',
              '[그림 가필] 선인장이 곳곳에서 자라남: 선인장에서 10m 넘게 떨어진 틈으로.',
              '[바늘 날리기] 첫 묶음이 터짐: 이미 자라고 있는 다음 묶음의 틈을 봄.',
              '[바늘 날리기] 다음 묶음이 터짐: 조금씩 옮기며 여섯 번을 피함.'
            ],
            seq: [
              { s: '사막', cast: '풍경화', by: SR, form: S({ [SR]: '낙서' }, FLR('사막')), mv: HOME, face: 'T1', mk: [] },
              { s: '해', cast: '그림 가필', by: SR, form: { [SR]: '' }, face: 'T1', tint: FLASH },
              { s: '선인장', cast: '그림 가필', by: SR, mv: SC([-28, -78], 0.8), face: 'T1' },
              { s: '바늘 1', cast: '바늘 날리기', by: CA, face: 'T1', mv: {} },
              { s: '바늘 2', cast: '바늘 날리기', by: NM(CA, 10), mv: SC([-72, -76], 0.8), face: 'T1' }
            ],
            roles: [['', ''], ['', ''], ['지속 치유', ''], ['지속 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 4: '선인장은 자라다가 가장 커진 순간에 터짐 → 크기로 먼저 터질 묶음을 구별.' },
            kp: ['큰 선인장 먼저', '여섯 번'] },

          { h: '유사 = 모서리로 → 다음 유사 반대편에서 산개', en: 'Quicksand · Mousse Touch-up', cast: '그림 가필',
            d: [...D0('사막'), QSU('가운데', 1, 2), QSZ('가운데', 1, 'warn'), QSZ('가운데', 2), Object.assign(QSU('북', 3, 4), { b: QS + '#2' }), QSZ('북', 3, 'warn'), QSZ('북', 4),
              ...[[-55, 80], [55, 80]].map((p, i) => ({ b: NM(CA, i), xy: p, r: 8, c: '#5aa848', nl: i ? 1 : 0, sq: 3, gq: 4, out: 'fade' })), ...CIR([[-55, 80], [55, 80]], 50, 3, 'warn'), ...CIR([[-55, 80], [55, 80]], 50, 4), ...SPZ(TSPR, 30, 4)],
            cap: '유사 = 반지름 23m 모래 구덩이 · 오래 서 있으면 빠져서 사망 → 첫 번째는 가운데라서 모서리만 안전 · 다음은 한 변 가운데(예시 북쪽)에 생기고 반대편에 선인장 · 작은 무스 세례 = 모두에게 반지름 6m',
            start: 0,
            steps: [
              '[그림 가필] 가운데에 유사가 생김: 가까운 모서리로 나감.',
              '[유사] 구덩이 안에 오래 있으면 빠져서 사망: 모서리에서 기다림.',
              '[그림 가필] 유사가 북쪽으로 옮겨 가고 남쪽에 선인장(예시): 그 사이로 들어감.',
              '[작은 무스 세례] 모두에게 원이 하나씩: 유사와 선인장을 피해 흩어짐.'
            ],
            seq: [
              { s: '모서리로', cast: '그림 가필', by: SR, form: { [SR]: '낙서' }, mv: COR4, face: 0, mk: [] },
              { s: '기다리기', form: { [SR]: '' }, face: 0 },
              { s: '북쪽 유사', cast: '그림 가필', by: SR, form: { [SR]: '낙서' }, mv: SC([0, 34], 0.8), face: 0 },
              { s: '산개', cast: '작은 무스 세례', by: SR, form: { [SR]: '' }, mv: TSPR, face: 0, mk: R8, mkc: ORA }
            ],
            roles: RL(), sw: { 3: '마지막 전체 피해(무스 세례)가 사막을 지우면 열사병도 끝남.' },
            kp: ['첫 유사 = 모서리', '산개 6m'] }
        ] },

      { id: 'ar6n2', name: '양손 그래피티', color: PUR,
        wake: '4분 24초쯤 · 두 종류를 한꺼번에 그림. 7분 31초쯤 다시 나오고 끝까지 되풀이.',
        cards: [
          { h: '양손 그래피티: 봄 없는 쪽 + 날개 봄이 처음 있던 쪽', en: 'Double Style', cast: '양손 그래피티',
            d: [...D0(), ...BMB(COL3(52), 1, 2), ...BMB(ROW3(52), 1, 2, HB), ...LK(BM, COL3(52), 1), ...LK(HB, ROW3(52), 1, 1, '#60b0ff'), ...CIR(COL3(52), 75, 1, 'warn'), ...CIR(ROW3(-28), 75, 1, 'warn'), ...CIR(COL3(52), 75, 2), ...CIR(ROW3(-28), 75, 2),
              ...BMB(COL3(-52), 3, 4, BM, 3), ...LK(BM, COL3(-52), 3, 3, '#ff70c0', 3), ...ARN(0, 3, 4), ...ARE(0, 3, 4), ...CIR(COL3(-52), 75, 3, 'warn'), ...GRD(0, 3, 'warn'), ...CIR(COL3(-52), 75, 4), ...GRD(0, 4)],
            cap: '양손 그래피티 = 봄 + 날개 봄 · 화살 + 봄 · 화살 + 날개 봄 · 화살 + 과녁 가운데 하나 → 앞에서 본 규칙 둘을 겹쳐서 봄 · 자리는 예시',
            start: 0,
            steps: [
              '[양손 그래피티] 동쪽에 봄, 남쪽에 북쪽을 보는 날개 봄(예시): 남서쪽 모서리로.',
              '[폭발] 봄은 그 자리에서, 날개 봄은 북쪽으로 날아가서 터짐: 남서쪽에서 무사.',
              '[양손 그래피티] 서쪽에 봄, 북쪽과 동쪽 끝에 화살(예시): 동쪽 끝의 화살 사이 칸으로.',
              '[돌진 · 폭발] 화살과 봄이 함께 터짐: 사이 칸에서 무사.'
            ],
            seq: [
              { s: '봄 + 날개 봄', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: FC(HB, ROW3(52), 0), mv: SC([-66, 72], 0.9), face: 0, mk: [] },
              { s: '남서쪽', cast: '폭발', by: BM, form: { [SR]: '' }, bm: TO(HB, ROW3(-28)), face: 0 },
              { s: '화살 + 봄', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: ARF, mv: S(G4(G1, [83, 17]), G4(G2, [83, 83])), face: 0 },
              { s: '사이 칸', cast: '돌진', by: AR, form: { [SR]: '' }, bm: ARGO(0), face: 0 }
            ],
            roles: RL(), sw: { 0: '봄은 봄이 있는 쪽이 위험, 날개 봄은 봄이 있는 쪽이 안전 → 둘을 겹치면 한 모서리만 남음.' },
            kp: ['봄 = 반대쪽', '날개 봄 = 같은 쪽'] }
        ] },

      { id: 'ar6n3', name: '강', color: SKY,
        wake: '5분 8초쯤 풍경화 · 땅 셋 사이로 강이 흐르고 다리 셋이 놓임.',
        cards: [
          { h: '슈거 파이어 = 강 안에 네 명씩 · 슈거 선더 = 땅 위에 흩어지기', en: 'Taste of Fire · Taste of Thunder', cast: '슈거 파이어',
            d: [...D0(), ON('H2', [-9, -5], 30, 2, 'buf', 2, { c: ORA }), ON('H1', [-88, 46], 30, 2, 'buf', 2, { c: ORA }), ...SPZ(LAND8, 30, 3, '#b080ff', 'warn'), ...SPZ(LAND8, 30, 4, '#b080ff')],
            cap: '슈거 파이어 = 두 힐러에게 반지름 6m 쉐어 → 강 안에서 넷씩(물 밖이면 큰 피해) · 슈거 선더 = 모두에게 반지름 6m → 땅 위에서 흩어짐(물 안이면 큰 피해) · 순서는 무작위',
            start: 0,
            steps: [
              '[풍경화] 무대가 풀밭과 강으로 바뀜: 땅 셋 · 다리 셋의 자리를 확인.',
              '[슈거 파이어] 불을 그리면 힐러 둘에게 쉐어: 강 안으로 들어가 넷씩 나눠 맞음.',
              '[슈거 선더] 번개를 그리면 모두에게 원: 물에서 나와 땅 위로 흩어짐.',
              '[슈거 선더] 저마다 원이 터짐: 서로 6m 넘게 떨어져 무사.'
            ],
            seq: [
              { s: '강과 다리', cast: '풍경화', by: SR, form: S({ [SR]: '낙서' }, FLR('강')), bm: { [SR]: BRV }, mv: { T1: [0, -46], T2: [44, -36], D1: [-46, 68], D2: [28, 66], H1: [-66, -18], H2: [72, -8], D3: [-60, -58], D4: [66, -66] }, face: 'T1', mk: [] },
              { s: '강 안 · 넷씩', cast: '슈거 파이어', by: SR, form: { [SR]: '' }, mv: S(G4(F1, [-9, -5], 0.9), G4(F2, [-88, 46], 0.9)), face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: '땅으로', cast: '슈거 선더', by: SR, mv: LAND8, face: 0, mk: R8, mkc: '#b080ff' },
              { s: '산개', cast: '슈거 선더', by: SR, face: 0, mk: R8, mkc: '#b080ff' }
            ],
            roles: [['', ''], ['', ''], ['강 안 쉐어', '광역 치유'], ['강 안 쉐어', '광역 치유'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '불 = 물로 끈다, 번개 = 물에서 나온다 로 기억.' },
            kp: ['불 = 강 안', '번개 = 땅 위'] },

          { h: '비 = 강이 위험 → 적란운: 구름 반대편 다리로 세 번', en: 'Layer (Rain · Thunderstorm) · Highlightning', cast: '그림 가필',
            d: [...D0('강', { xy: BRV }), ...CIR([[-60, -60], [40, -30], [66, -56], [-30, -72], [50, 78], [-52, 62], [0, 52]], 20, 1, 'warn'), ...CIR([[-60, -60], [40, -30], [66, -56], [-30, -72], [50, 78], [-52, 62], [0, 52]], 20, 2, 'bad', 2, { c: '#b080ff' }), { b: CL, md: '그림', xy: CS, r: 13, c: '#7a7f92', sq: 3 }, ZC(CS, 105, 3, 'warn', 3, { clip: 1 }), ZC(CS, 105, 4, 'bad', 4, { clip: 1 }), ZC(CNE, 105, 5, 'bad', 5, { clip: 1 }), ZC(CS, 105, 6, 'bad', 6, { clip: 1 })],
            cap: '비 = 강물에 닿으면 수종 → 땅이나 다리 위 · 낙뢰 = 반지름 4m 원 여러 개 · 계뢰 = 적란운 둘레 반지름 21m(맞으면 사망) 세 번 · 자리는 남쪽 · 북서쪽 · 북동쪽 가운데 하나 → 늘 맞은편 다리',
            start: 0,
            steps: [
              '[그림 가필] 비가 내리고 강이 흐려짐: 강에서 나와 땅으로.',
              '[낙뢰] 바닥에 작은 원이 여러 개: 원 사이로 피함.',
              '[그림 가필] 남쪽 하늘에 적란운(예시): 맞은편인 북쪽 다리 위로.',
              '[계뢰] 남쪽 넓은 원이 터짐: 구름이 어느 쪽으로 움직이는지 봄.',
              '[계뢰] 구름이 북동쪽으로 옮김(예시): 맞은편인 남서쪽 다리에서 무사.',
              '[계뢰] 구름이 남쪽으로 되돌아옴(예시): 다시 북쪽 다리로.'
            ],
            seq: [
              { s: '비', cast: '그림 가필', by: SR, form: S({ [SR]: '낙서' }, FLR('흙탕')), mv: LAND8, face: 0, mk: [] },
              { s: '낙뢰', cast: '낙뢰', by: SR, form: { [SR]: '' }, mv: { T1: [-30, -95], D3: [-90, -70], T2: [34, -4], D4: [88, -84], D1: [-78, 88] }, face: 0 },
              { s: '적란운', cast: '그림 가필', by: SR, mv: BR(BRN), face: 0 },
              { s: '남쪽', cast: '계뢰', by: CL, face: 0 },
              { s: '북동쪽', cast: '계뢰', by: CL, bm: { [CL]: CNE }, mv: BR(BRW), face: 0 },
              { s: '되돌아옴', cast: '계뢰', by: CL, bm: { [CL]: CS }, mv: BR(BRN), face: 0 }
            ],
            roles: RL(), sw: { 5: '셋째는 처음 자리로 되돌아올 수도 있음 → 다음 자리를 짐작하지 말고 구름을 따라 봄.' },
            kp: ['비 = 강 밖', '구름 맞은편 다리'] },

          { h: '그 뒤 순서: 무스 세례로 바닥 복구 → 양손 그래피티 → 푸딩 파티 여섯 번', en: 'Mousse Mural → Double Style → Pudding Party', cast: '무스 세례',
            d: [...D0('흙탕', { xy: BRV }), { b: TG, xy: C0, r: 14, c: '#e83848', sq: 2, gq: 2, out: 'fade' }, ...TGA.map((p, i) => ({ b: NM(AR, i + 6), xy: [p[0] * 1.04, p[1] * 1.04], r: 8, c: AC6, nl: i ? 1 : 0, sq: 2, gq: 2, out: 'fade' })), ...TGL.map(l => BQ(l[0], l[1], 35, 2, 'bad')), ON('H1', [0, 45], 30, 3, 'buf', 3, { c: GRN })],
            cap: '무스 세례 = 바닥을 원래대로 → 폭풍 색칠 → 양손 그래피티 두 번 → 푸딩 파티 여섯 번 → 사막이나 강부터 되풀이',
            start: 0,
            steps: [
              '[무스 세례] 전체 피해와 함께 강이 사라짐: 회복하고 가운데로.',
              '[양손 그래피티] 과녁과 화살이 한꺼번에(예시): 화살 사이 바깥쪽에 섬.',
              '[푸딩 파티] 쉐어가 여섯 번으로 늘어남: 모여서 끝까지 나눠 맞음.'
            ],
            seq: [
              { s: '바닥 복구', cast: '무스 세례', by: SR, form: FLR('낙서'), bm: { [SR]: C0 }, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '과녁 + 화살', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: Object.fromEntries(TGF.map((a, i) => [NM(AR, i + 6), a])), bm: Object.fromEntries(TGL.map((l, i) => [NM(AR, i + 6), l[1]])), mv: GAP, face: 0 },
              { s: '여섯 번', cast: '푸딩 파티', by: SR, form: { [SR]: '' }, mv: PUP, face: 0, hits: { n: 6 }, mk: ['H1'], mkc: GRN }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['쉐어 여섯 번'] }
        ] }
    ])),
    GL: [
      ['봄', '어디로?', '봄이 없는 쪽 끝으로 · 반지름 15m.'],
      ['날개 봄', '어디로?', '봄이 처음 있던 쪽 · 16m 날아가서 터짐.'],
      ['유사', '왜 죽었어?', '구덩이 안에 오래 서 있었음 · 모서리로.'],
      ['불 · 번개', '물 안? 밖?', '불 = 강 안에 모임 · 번개 = 땅 위에 흩어짐.'],
      ['적란운', '어디가 안전?', '구름이 뜬 땅의 맞은편 다리.']
    ],
    EV: [
      ['ar6n0', 11, '무스 세례', 'aoe', null, 0, 2],
      ['ar6n0', 37, '한손 그래피티', 'big', null, 1, 2],
      ['ar6n0', 54, '한손 그래피티', 'big', null, 2, 2],
      ['ar6n0', 70, '한손 그래피티', 'big', null, 3, 1],
      ['ar6n0', 95, '화살 + 과녁', 'big', null, 3, 3],
      ['ar6n0', 100, '푸딩 파티 ×5', 'stack', null, 4, 2],
      ['ar6n0', 112, '폭풍 색칠', 'tb', 'T1', 4, 4],
      ['ar6n1', 124, '풍경화(사막)', 'big', null, 0, 1],
      ['ar6n1', 176, '바늘 날리기 ×6', 'big', null, 0, 4],
      ['ar6n1', 204, '유사', 'big', null, 1, 2],
      ['ar6n1', 229, '작은 무스 세례', 'big', null, 1, 4],
      ['ar6n1', 238, '무스 세례', 'aoe', null, null, 0],
      ['ar6n1', 247, '폭풍 색칠', 'tb', 'T1', null, 0],
      ['ar6n2', 270, '양손 그래피티', 'big', null, 0, 2],
      ['ar6n2', 285, '양손 그래피티', 'big', null, 0, 4],
      ['ar6n2', 292, '푸딩 파티 ×6', 'stack', null, null, 0],
      ['ar6n3', 308, '풍경화(강)', 'big', null, 0, 1],
      ['ar6n3', 331, '슈거 파이어 / 선더', 'big', null, 0, 2],
      ['ar6n3', 344, '슈거 선더 / 파이어', 'big', null, 0, 4],
      ['ar6n3', 351, '무스 세례', 'aoe', null, null, 0],
      ['ar6n3', 371, '낙뢰', 'big', null, 1, 2],
      ['ar6n3', 398, '계뢰 1', 'big', null, 1, 4],
      ['ar6n3', 408, '계뢰 2', 'big', null, 1, 5],
      ['ar6n3', 418, '계뢰 3', 'big', null, 1, 6],
      ['ar6n3', 425, '무스 세례', 'aoe', null, 2, 1],
      ['ar6n3', 434, '폭풍 색칠', 'tb', 'T1', null, 0],
      ['ar6n3', 456, '양손 그래피티', 'big', null, 2, 2],
      ['ar6n3', 471, '양손 그래피티', 'big', null, 2, 2],
      ['ar6n3', 479, '푸딩 파티 ×6', 'stack', null, 2, 3]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '크루저급 2(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1021 아르카디아 선수권: 크루저급 2 · 슈거 라이엇(BNpcName 13822) · 그래피티 봄(13823) · 날개 봄(13824) · 과녁(13825) · 슈거 화살(13826) · 적란운(13827) · 무스 세례(A66F) · 한손 그래피티(A654 · A656 · A658 · A65A) · 폭발(A655 · A657 15m) · 돌진(A659 폭 7m) · 푸딩 파티(A66D · A66E 6m) · 폭풍 색칠(A670) · 난색 / 한색 물감폭탄(A671 · A672 4m) · 풍경화(A668 · A663) · 그림 가필(A664 · A666 · A669 · A66A · A66C) · 바늘 날리기(A66B 10m) · 작은 무스 세례(A674 · A675 6m) · 양손 그래피티(A65F~A662) · 슈거 파이어(A65B · A65C 6m) · 슈거 선더(A65D · A65E 6m) · 낙뢰(A665 4m) · 계뢰(A667 21m) · 열사병(Status 4449).'
      + ' 자료: 공개 타임라인(cactbot r6n: 시각 · 순서) · 공개 모듈(BossmodReborn M06N: 봄 15m · 날개 봄 16m 이동 · 화살 폭 · 유사 반지름 23m와 다섯 자리 · 적란운 세 자리 · 강과 다리 좌표) · 영문 위키(기술 설명).'
      + ' 확인 못 함: 봄 · 날개 봄 · 화살이 몇 개씩 어느 자리에 나오는지(영웅의 자리 그림을 빌린 예시) · 과녁 때 화살의 수와 자리 · 선인장의 자리(영웅의 첫 무늬를 빌린 예시) · 둘째 유사 때 선인장의 수 · 슈거 파이어와 슈거 선더의 순서 · 일반 난이도의 산개 자리(정해진 한국식 자리를 찾지 못해 예시).'
      + ' 엔진 바람: 여러 각 바닥(강 · 다리)을 장판으로 그리기(지금은 바닥 그림 모형으로 그림).'
  });

  /* =========================== 영웅 =========================== */
  const SPR = { T1: [-5, -13], T2: [6, -11], H1: [-34, 0], H2: [34, 0], D3: [-24, -30], D4: [24, -30], D1: [-22, 28], D2: [22, 28] }; // 끈적끈적 무스 산개: 탱커 보스 발밑
  const RIOT = { D1: [-17, 18], D2: [17, 18], H1: [-7, 27], H2: [7, 27], D3: [-26, 11], D4: [26, 11] };
  const MKW = 'kb';
  const CRN = [[-86, 86], [-74, 94], [-94, 74], [-96, 88], [-84, 97], [-93, 96]];
  const PUD = { H1: [-85, -49], T1: [-30, -28], T2: [31, -28], H2: [85, -53], D3: [-84, 29], D1: [-30, 29], D2: [32, 29], D4: [86, 31] };
  const RVR = { D3: [-58, -60], T1: [9, -49], D4: [74, -60], H1: [-49, 11], H2: [74, 8], D1: [-58, 73], T2: [9, 74], D2: [74, 80] };
  const AD = (n, i, xy, r, c, sq, gq, o = {}) => Object.assign({ b: NM(n, i), xy, r, c, nl: i ? 1 : 0, md: [SQR, SH, JB, RY].includes(n) ? '그림' : undefined }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, o);
  const WT = (xy, sq, gq = 99) => ZC(xy, 44, sq, 'bad', gq, { c: '#5ab8e8', clip: 1, fall: 0 });
  const PL = (xy, sq) => ZC(xy, 25, sq, 'bad', 99, { c: '#d860d0', clip: 1, fall: 0 });
  const TW = (pts, a, b) => [...pts.map(p => ZC(p, 15, a, 'buf', b - 1, { c: '#ffd860', fall: 0 })), ...pts.map(p => ZC(p, 15, b, 'buf', b, { c: '#ffd860' }))];
  const DR1 = [[-88, 12], [-58, -2], [-31, -13], [-16, -37]], DR2 = [[89, -88], [62, -88], [62, -61], [89, -61]];
  const TA = { T1: [-40, 50], T2: [35, 55], D1: [-45, 85], D2: [25, 85], D3: [-85, -45], H1: [-35, -55], H2: [45, -15], D4: [75, 25] };
  const TB = { H1: [0, 40], T1: [-75, 70], D2: [-10, 85], D4: [60, 80], T2: [-40, 50], D1: [-45, 85], H2: [35, 55], D3: [25, 85] };
  const TC = { T2: [85, -75], D2: [50, -45], D1: [55, 0], T1: [85, 30], H2: [-85, -60], D4: [-50, -12.5], H1: [-45, 85], D3: [35, 55] };
  const J0 = (list, c) => GO(list, (list.length === 4 ? SQ4 : [[-6, 0], [6, 0]]).map(p => [r1(c[0] + p[0]), r1(c[1] + p[1])]));
  const TK4 = ['T1', 'D1', 'D2', 'T2'];

  H.add({
    key: 'arcs2', raid: '아르카디아 선수권: 크루저급(영웅) 2', en: ['aac cruiserweight m2 (savage)', 'm6s', 'r6s'], names: ['아르카디아 선수권: 크루저급(영웅) 2', '크루저급 영웅 2층'], lv: 100,
    BC: { [SR]: SRC1, [BM]: BC6, [HB]: HC6, [AR]: AC6, [CA]: '#5aa848', [CL]: '#7a7f92', [MB]: '#28c0a0', [SU]: '#7a40c0', [SQR]: '#b06030', [SH]: '#6a4a40', [JB]: '#7a2a6a', [RY]: '#40c0b0', [CT]: '#2c3458' },
    ov: { title: '한눈에 보는 크루저급(영웅) 2', one: '슈거 라이엇. 쫄 네 묶음을 넘기는 것이 고비인 레이드',
      lines: ['**폭풍 색칠** = 다음에는 반대 색 맞기', '**날개 낙서** = 안전한 징을 보고 34m 점프', '**즉석 그리기** = 양과 다람쥐 떼어 놓기', '**적란운** = 구름 맞은편 다리'],
      wipe: '쫄 남음 · 11분 20초 격노',
      text: '한 변 40m 네모 무대 · 테두리에 닿으면 사망. 폭풍 색칠 → 날개 낙서와 양손 그래피티 → 사막(선인장 · 유사 · 팡팡 푸딩) → 즉석 그리기(쫄 네 묶음) → 강(화살 · 적란운) → 용암(철퍽철퍽 무스 · 탑 · 점프) → 처음 순서 되풀이 → 예술적 난동.',
      flow: [['낙서', '날개 낙서 · 양손 그래피티', '징 하나로 점프', SRC1], ['사막', '선인장 · 유사 · 팡팡 푸딩', '봄은 유사 안', '#c89a50'], ['쫄', '즉석 그리기 넷', '우선순위대로', '#6a4a40'], ['강', '화살 격자 · 적란운', '맞은편 다리', SKY], ['용암', '철퍽철퍽 무스 · 탑', '점프 뒤 탑', '#e8582a']] },
    PH: LINK(FIX([
      { id: 'ar6s0', name: '낙서', color: SRC1,
        wake: '한 변 40m 네모 무대 · 물감이 묻은 바깥 테두리에 닿으면 사망.',
        cards: [
          { h: '준비 · 추천 징 · 무스 세례 = 전체 피해', en: 'Waymarks · Mousse Mural', cast: '무스 세례',
            d: [...D0()],
            cap: '추천 징: A~D = 북동남서 13m · 1~4 = 북서부터 시계 방향 대각 · 1조 = T1 · H1 · D1 · D3 · 2조 = T2 · H2 · D2 · D4 · 무스 세례 = 전체 피해(약 15만)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 대각: 1조는 서쪽, 2조는 동쪽.',
              '[무스 세례] 피할 수 없는 전체 피해: 경감과 광역 치유로 넘김.'
            ],
            seq: [
              { s: '1조 · 2조', mv: S(G4(G1, [-56, 0], 2), G4(G2, [56, 0], 2)), face: 'T1' },
              { s: '전체 피해', cast: '무스 세례', by: SR, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['1조 = 서 · 2조 = 동'] },

          { h: '폭풍 색칠 = 가까운 탱커와 먼 탱커 · 다음에는 반대 색', en: 'Color Riot', cast: '폭풍 색칠',
            d: [...D0(), ON('T2', [14, -14], 20, 1, 'warn', 1, { c: SKY }), ON('T1', [-30, -30], 20, 1, 'warn', 1, { c: ORA }), ON('T2', [14, -14], 20, 2, 'bad', 2, { ok: ['T2'], c: SKY }), ON('T1', [-30, -30], 20, 2, 'bad', 2, { ok: ['T1'], c: ORA }), ON('T1', [-14, -14], 20, 3, 'bad', 3, { ok: ['T1'], c: SKY }), ON('T2', [30, -30], 20, 3, 'bad', 3, { ok: ['T2'], c: ORA })],
            cap: '폭풍 색칠 = 위로 든 총은 가장 가까운 한 명, 아래로 내린 총은 가장 먼 한 명(반지름 4m · 약 45만) · 맞은 색에 약해지는 디버프가 남음(난색 · 한색) → 다음번에는 반대 색을 맞게 자리를 바꿈',
            start: 0,
            steps: [
              '[폭풍 색칠] 든 총이 파랑, 내린 총이 주황(예시): 한 탱커는 바짝, 다른 탱커는 가장 멀리.',
              '[물감폭탄] 파랑은 T2, 주황은 T1이 맞음(예시): 나머지는 두 탱커 사이 거리로 보스 뒤에.',
              '[다음 폭풍 색칠] 이번에도 든 총이 파랑이면: T1이 가까이, T2가 멀리로 바꿔 반대 색을 맞음.'
            ],
            seq: [
              { s: '총 색 보기', cast: '폭풍 색칠', by: SR, form: { [SR]: '파근' }, mv: S(RIOT, { T1: [-30, -30], T2: [14, -14] }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '물감폭탄', cast: '난색 물감폭탄', by: SR, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '자리 바꿈', cast: '폭풍 색칠', by: SR, mv: { T1: [-14, -14], T2: [30, -30] }, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['11시', '큰 방어 기술'], ['1시', '큰 방어 기술'], ['보스 뒤', '탱커 회복'], ['보스 뒤', '탱커 회복'], ['보스 뒤', ''], ['보스 뒤', ''], ['보스 뒤', ''], ['보스 뒤', '']],
            sw: { 1: '탱커가 아닌 사람이 가장 가깝거나 가장 멀면 대신 맞고 쓰러짐 → 보스 뒤 히트박스 선에 모여 섬.' },
            kp: ['위 = 가까이 · 아래 = 멀리', '다음엔 반대 색'] },

          { h: '날개 낙서 + 양손 그래피티: 안전한 징을 보고 점프 → 4인 쉐어', en: 'Wingmark · Color Clash · Double Style', cast: '날개 낙서',
            d: [...D0(), { b: MB, xy: [0, 106], r: 9, c: '#28c0a0', sq: 3, gq: 6 }, ...BMB(COL3(52), 3, 6), ...LK(MB, [[0, 106]], 3, 3, '#4a90ff'), ...LK(BM, COL3(52), 3), CN([0, 102], 0, 100, 4, 'warn', 5), ...CIR(COL3(52), 75, 4, 'warn', 5), CN([0, 102], 0, 100, 6), ...CIR(COL3(52), 75, 6),
              ZC([-90, 42], 30, 6, 'buf', 6, { c: GRN }), ZC([-34, 90], 30, 6, 'buf', 6, { c: GRN })],
            cap: '날개 낙서 = 21초 뒤 보는 쪽으로 34m 날아감 · 색칠탄 = 2발이면 네 명씩, 4발이면 두 명씩 쉐어(나중에 터짐) · 양손 그래피티 = 그림 두 종류 → 안전한 곳은 늘 숫자 징 한 곳 · 몰볼 = 앞쪽 100도 부채꼴',
            start: 0,
            steps: [
              '[날개 낙서] 모두에게 날개가 그려짐: 21초 뒤 보는 쪽으로 34m 날아감.',
              '[색칠탄] 보스가 쏜 물감을 셈: 두 발이면 네 명씩, 네 발이면 두 명씩(예시 두 발).',
              '[양손 그래피티] 남쪽에 몰볼, 동쪽에 봄 셋(예시): 안전한 곳은 몰볼 옆이면서 봄 없는 4번 징.',
              '[자리 잡기] 4번 징의 대각선 맞은편인 2번 징에서: 모두 4번 징을 바라봄.',
              '[점프] 날개가 펴지며 4번 징으로 날아감: 내리자마자 조별 자리로.',
              '[폭발 · 색칠탄] 그림이 터지고 곧바로 쉐어: 1조는 왼쪽 변, 2조는 오른쪽 변.'
            ],
            seq: [
              { s: '날개', cast: '날개 낙서', by: SR, mv: S(HOME, { T1: [-22, -20] }), face: 'T1', mk: R8, mkc: '#ffd0f0' },
              { s: '두 발', cast: '색칠탄', by: SR, form: { [SR]: '두발' }, face: 180, mk: [] },
              { s: '몰볼 + 봄', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: { [MB]: 0 }, face: 0 },
              { s: '2번 징에서', mv: SC([60, -60], 0.8), face: 0 },
              { s: '점프', form: { [SR]: '' }, kb: JMP(SC([60, -60], 0.8), [-1, 1]), face: 0 },
              { s: '넷씩', cast: '역한 입냄새', by: MB, mv: S(G4(G1, [-90, 42], 0.8), G4(G2, [-34, 90], 0.8)), face: 0, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: [['왼쪽 변', ''], ['오른쪽 변', ''], ['왼쪽 변', '광역 치유'], ['오른쪽 변', '광역 치유'], ['왼쪽 변', ''], ['오른쪽 변', ''], ['왼쪽 변', ''], ['오른쪽 변', '']],
            sw: { 3: '점프 거리는 맵 대각선보다 짧음 → 숫자 징 위에서 뛰면 맞은편 숫자 징 근처에 내림.' },
            kp: ['징 하나 찾기', '맞은편에서 점프'] },

          { h: '그림 읽는 법: 서큐버스 · 날개 봄 + 네 발이면 두 명씩', en: 'Double Style patterns · Color Clash (pairs)', cast: '양손 그래피티',
            d: [...D0(), { b: SU, xy: [0, 106], r: 9, c: '#7a40c0', sq: 1, gq: 4 }, ...BMB(COL3(-52), 1, 4, HB), ...LK(SU, [[0, 106]], 1, 1, '#4a90ff'), ...LK(HB, COL3(-52), 1), ZC([0, 102], 150, 2, 'warn', 3, { clip: 1 }), ...CIR(COL3(28), 75, 2, 'warn', 3), ZC([0, 102], 150, 4, 'bad', 4, { clip: 1 }), ...CIR(COL3(28), 75, 4),
              ...[[-56, -95], [-56, -52], [-92, -91], [-92, -46]].map(p => ZC(p, 30, 4, 'buf', 4, { c: GRN }))],
            cap: '몰볼 = 몰볼 바로 옆 두 모서리가 안전 · 서큐버스 = 반지름 30m → 맞은편 두 모서리가 안전 · 봄 = 봄 없는 쪽 · 날개 봄 = 봄이 처음 있던 쪽 → 둘이 겹치는 징 하나 · 자리는 무작위',
            start: 0,
            steps: [
              '[양손 그래피티] 남쪽에 서큐버스, 서쪽에 동쪽을 보는 날개 봄(예시): 서큐버스에서 먼 북쪽 둘 가운데 봄이 있는 1번 징.',
              '[자리 잡기] 맞은편 3번 징에서: 모두 1번 징을 바라봄.',
              '[점프] 1번 징으로 날아감: 가운데를 보고 자기 짝 자리로.',
              '[폭발 · 색칠탄] 네 발이면 두 명씩: 왼쪽 T1 · D1, 가운데 T2 · D2, 꼭짓점 H1 · D3, 오른쪽 H2 · D4.'
            ],
            seq: [
              { s: '서큐 + 날개 봄', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: S({ [SU]: 0 }, FC(HB, COL3(-52), 90)), mv: HOME, face: 0, mk: [] },
              { s: '3번 징에서', mv: SC([60, 60], 0.8), face: 0 },
              { s: '점프', form: { [SR]: '' }, kb: JMP(SC([60, 60], 0.8), [-1, -1]), face: 0 },
              { s: '둘씩', cast: '암흑의 안개', by: SU, bm: TO(HB, COL3(28)), mv: { T1: [-60, -95], D1: [-52, -95], T2: [-60, -52], D2: [-52, -52], H1: [-92, -95], D3: [-92, -87], D4: [-92, -50], H2: [-92, -42] }, face: 0, mk: ['T1', 'T2', 'H1', 'H2'], mkc: GRN }
            ],
            roles: [['왼쪽', ''], ['가운데', ''], ['꼭짓점', ''], ['오른쪽', ''], ['왼쪽', ''], ['가운데', ''], ['꼭짓점', ''], ['오른쪽', '']],
            sw: { 0: '몰볼 둘 = 그 사이 징 · 서큐버스 둘 = 둘 모두에게서 먼 징.' },
            kp: ['몰볼 옆 · 서큐버스 반대', '날개 봄 = 같은 쪽'] },

          { h: '끈적끈적 무스: 산개 → 묶인 사람에게 조별로 모이기', en: 'Sticky Mousse → Burst', cast: '끈적끈적 무스',
            d: [...D0(), ON('D1', SPR.D1, 20, 1, 'warn'), ON('D4', SPR.D4, 20, 1, 'warn'), ON('D1', SPR.D1, 20, 2, 'bad', 2, { ok: ['D1'], c: ORA }), ON('D4', SPR.D4, 20, 2, 'bad', 2, { ok: ['D4'], c: ORA }), ON('D1', SPR.D1, 20, 3, 'buf', 3, { c: GRN }), ON('D4', SPR.D4, 20, 3, 'buf', 3, { c: GRN })],
            cap: '끈적끈적 무스 = 탱커가 아닌 두 명에게 반지름 4m + 속박 → 6초 뒤 폭발 = 네 명이 나눠 맞기 · 1조는 서쪽 사람, 2조는 동쪽 사람에게 · 대상은 예시',
            start: 0,
            steps: [
              '[끈적끈적 무스] 시전을 보면 산개: 탱커는 보스 발밑, 나머지는 보스 둘레 여섯 자리.',
              '[끈적끈적 무스] 무작위 두 명(예시 D1 · D4)에게 원이 떨어지고 묶임: 아직 다가가지 않음.',
              '[폭발] 묶인 사람에게 네 명씩 모여 나눠 맞음: 1조는 서쪽, 2조는 동쪽.'
            ],
            seq: [
              { s: '산개', cast: '끈적끈적 무스', by: SR, mv: SPR, face: 'T1', mk: [] },
              { s: '둘 속박', cast: '끈적끈적 무스', by: SR, face: 'T1', mk: ['D1', 'D4'], mkc: ORA },
              { s: '넷씩', cast: '폭발', by: SR, mv: { T1: [-12, 20], H1: [-33, 26], D3: [-22, 40], T2: [14, -22], H2: [35, -26], D2: [25, -16] }, face: 0, mk: ['D1', 'D4'], mkc: GRN }
            ],
            roles: [['보스 발밑', '경감'], ['보스 발밑', '경감'], ['서쪽', '광역 치유'], ['동쪽', '광역 치유'], ['남서쪽', ''], ['남동쪽', ''], ['북서쪽', ''], ['북동쪽', '']],
            sw: { 2: '같은 조에서 둘이 걸리면 가까운 쪽으로 넷을 맞춤 · 거리가 같으면 시계 방향.' },
            kp: ['산개 → 넷씩'] }
        ] },

      { id: 'ar6s1', name: '사막', color: '#c89a50',
        wake: '1분 31초 풍경화 · 사막 내내 열사병(지속 피해) · 탱커 한 명과 딜러 한 명에게 열 축적 43초, 딜러 한 명에게 고열 축적, 힐러 둘에게 긴 열 축적.',
        cards: [
          { h: '풍경화(사막) → 바늘 날리기 여섯 번: 북쪽 끝에서 조금씩', en: 'Sugarscape · Spray Pain', cast: '풍경화',
            d: [...D0(), ...CAC(0, 2, 3), ...CIR(CW[0], 50, 2, 'warn'), ...CIR(CW[0], 50, 3), ...CAC(1, 3, 4), ...CIR(CW[1], 50, 3, 'warn'), ...CIR(CW[1], 50, 4), ...CAC(2, 4, 5), ...CIR(CW[2], 50, 4, 'warn'), ...CIR(CW[2], 50, 5), ...CAC(3, 5, 6), ...CIR(CW[3], 50, 5, 'warn'), ...CIR(CW[3], 50, 6)],
            cap: '선인장 다섯이 약 3초마다 여섯 묶음 · 다 자라면 반지름 10m · 무늬 네 가지(그림은 그 가운데 하나) → 외우지 않아도 북쪽 끝 11시~1시 사이를 조금씩 오가면 피해짐',
            start: 0,
            steps: [
              '[풍경화] 바닥이 사막으로 바뀌고 보스가 북쪽으로 옮김: 모두 북쪽으로 모임.',
              '[그림 가필] 첫 선인장 다섯이 자라남: 12시 조금 왼쪽의 빈틈.',
              '[바늘 날리기 1] 첫 묶음이 터짐: 둘째 묶음에서도 안전한 자리라 그대로.',
              '[바늘 날리기 2] 둘째 묶음이 터짐: 이미 자란 셋째 묶음을 보고 11시로 옮길 준비.',
              '[바늘 날리기 3] 11시에서 셋째 묶음을 피함: 다음 묶음은 11시 모서리가 위험.',
              '[바늘 날리기 4~6] 다시 12시로: 여섯 번째까지 11시와 12시를 번갈아.'
            ],
            seq: [
              { s: '사막', cast: '풍경화', by: SR, form: S({ [SR]: '낙서' }, FLR('사막')), bm: { [SR]: [22, -54] }, mv: SC([-10, -66], 0.8), face: 'T1', mk: [], tint: FLASH },
              { s: '첫 묶음', cast: '그림 가필', by: SR, mv: SC([-23, -82], 0.6), face: 'T1' },
              { s: '바늘 1', cast: '바늘 날리기', by: CA, form: { [SR]: '' }, face: 'T1' },
              { s: '바늘 2', cast: '바늘 날리기', by: NM(CA, 5), face: 'T1' },
              { s: '바늘 3 · 11시', cast: '바늘 날리기', by: NM(CA, 10), mv: SC([-66, -62], 0.7), face: 'T1' },
              { s: '바늘 4 · 12시', cast: '바늘 날리기', by: NM(CA, 15), mv: SC([-15, -84], 0.7), face: 'T1' }
            ],
            roles: [['선두', '방어 기술'], ['', ''], ['지속 치유', ''], ['지속 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '한국 파티에서는 T1이 한 명 앞에서 길을 잡고 나머지가 그대로 따라감.' },
            kp: ['11시 ↔ 12시 ↔ 1시', '여섯 번'] },

          { h: '열 축적 43초: 탱커 9시 · 딜러 3시, 나머지 여섯은 12시 → 끈적끈적 무스', en: 'Brûlée · Crowd Brûlée → Sticky Mousse', cast: '열 발산',
            d: [...D0('사막', { xy: [22, -54] }), ON('T2', [-92, 0], 75, 1, 'warn', 1, { clip: 1 }), ON('D2', [92, 0], 75, 1, 'warn', 1, { clip: 1 }), ON('T2', [-92, 0], 75, 2, 'bad', 2, { ok: ['T2'], clip: 1 }), ON('D2', [92, 0], 75, 2, 'bad', 2, { ok: ['D2'], clip: 1 }), ON('D1', [0, -88], 30, 2, 'buf', 2, { c: GRN }),
              ON('H2', SPR.H2, 20, 3, 'bad', 3, { ok: ['H2'], c: ORA }), ON('D1', SPR.D1, 20, 3, 'bad', 3, { ok: ['D1'], c: ORA }), ON('H2', SPR.H2, 20, 4, 'buf', 4, { c: GRN }), ON('D1', SPR.D1, 20, 4, 'buf', 4, { c: GRN })],
            cap: '열 축적(43초) = 끝나면 반지름 15m → 탱커 한 명은 9시 끝, 딜러 한 명은 3시 끝 · 고열 축적 = 반지름 6m를 여섯 명이 나눠 맞기 → 12시 보스 앞 · 대상은 예시',
            start: 0,
            steps: [
              '[열 축적] 선인장이 끝나면 갈라짐: 탱커(예시 T2)는 9시 끝, 딜러(예시 D2)는 3시 끝.',
              '[열 발산 · 고열 발산] 양 끝에서 큰 원, 12시에서 여섯 명 쉐어: 서로 닿지 않음.',
              '[끈적끈적 무스] 보스가 가운데로 돌아오면 곧바로 산개: 무작위 두 명이 묶임(예시 D1 · H2).',
              '[폭발] 1조는 서쪽, 2조는 동쪽의 묶인 사람에게: 네 명씩 나눠 맞음.'
            ],
            seq: [
              { s: '9시 · 3시 · 12시', bm: { [SR]: [0, -58] }, mv: S(GO(['T1', 'H1', 'H2', 'D1', 'D3', 'D4'], [[-9, -76], [-15, -88], [15, -88], [0, -86], [-9, -95], [9, -95]]), { T2: [-92, 0], D2: [92, 0] }), face: 'T1', mk: ['T2', 'D2'], mkc: RED },
              { s: '열 발산', cast: '열 발산', by: SR, face: 'T1', mk: ['T2', 'D2', 'D1'], mkc: RED },
              { s: '산개 · 속박', cast: '끈적끈적 무스', by: SR, bm: { [SR]: C0 }, mv: SPR, face: 'T1', mk: ['D1', 'H2'], mkc: ORA },
              { s: '넷씩', cast: '폭발', by: SR, mv: { T1: [-12, 20], H1: [-33, 26], D3: [-22, 40], T2: [26, -10], D2: [30, 13], D4: [44, -8] }, face: 0, mk: ['D1', 'H2'], mkc: GRN }
            ],
            roles: [['12시', '경감'], ['9시(예시)', '경감'], ['12시', '광역 치유'], ['12시', '광역 치유'], ['12시', ''], ['3시(예시)', ''], ['12시', ''], ['12시', '']],
            sw: { 0: 'T1이 열 축적에 걸리면 T2가 잠시 보스를 맡음.' },
            kp: ['탱 9시 · 딜 3시', '여섯 = 12시'] },

          { h: '유사(가운데) + 힐러 둘의 열 발산: 선인장 없는 세 모서리', en: 'Quicksand · Brûlée (healers) · Spray Pain', cast: '그림 가필',
            d: [...D0('사막'), QSU('가운데', 1, 3), QSZ('가운데', 1, 'warn'), QSZ('가운데', 2), QSZ('가운데', 3), { b: CA, xy: [80, -80], r: 8, c: '#5aa848', sq: 2, gq: 3 }, ZC([80, -80], 50, 2, 'warn', 2, { clip: 1 }), ZC([80, -80], 50, 3, 'bad', 3, { clip: 1 }), ON('H1', [-90, -90], 75, 3, 'bad', 3, { ok: ['H1'], clip: 1 }), ON('H2', [90, 90], 75, 3, 'bad', 3, { ok: ['H2'], clip: 1 })],
            cap: '유사 = 가운데 반지름 23m(오래 있으면 사망) → 네 모서리만 남고 그 가운데 하나에 선인장 · 선인장 맞은편 = 탱커와 딜러 여섯, 유사를 등지지 않고 선인장을 기준으로 왼쪽 = H1, 오른쪽 = H2 · 선인장은 예시(북동쪽)',
            start: 0,
            steps: [
              '[그림 가필] 가운데가 통째로 유사로 바뀜: 네 모서리만 안전.',
              '[자리 나누기] 북동쪽 모서리에 선인장(예시): 여섯은 맞은편 남서쪽, H1은 북서쪽, H2는 남동쪽.',
              '[열 발산 · 바늘 날리기] 두 힐러의 큰 원과 선인장이 함께 터짐: 세 모서리에 나뉘어 무사.'
            ],
            seq: [
              { s: '유사', cast: '그림 가필', by: SR, form: { [SR]: '낙서' }, mv: S(GO(['T1', 'T2', 'D1', 'D2', 'D3', 'D4'], CRN), { H1: [-97, 67], H2: [-67, 97] }), face: 0, mk: [] },
              { s: '세 모서리', form: { [SR]: '' }, mv: { H1: [-90, -90], H2: [90, 90] }, face: 0, mk: ['H1', 'H2'], mkc: RED },
              { s: '열 발산', cast: '열 발산', by: SR, face: 0, mk: ['H1', 'H2'], mkc: RED }
            ],
            roles: [['선인장 맞은편', ''], ['선인장 맞은편', ''], ['선인장 왼쪽', '광역 치유'], ['선인장 오른쪽', '광역 치유'], ['선인장 맞은편', ''], ['선인장 맞은편', ''], ['선인장 맞은편', ''], ['선인장 맞은편', '']],
            sw: { 1: '힐러가 가는 두 모서리에도 선인장이 하나씩 걸쳐 있음 → 욕심내지 말고 꼭짓점 끝까지.' },
            kp: ['여섯 = 선인장 맞은편', 'H1 왼쪽 · H2 오른쪽'] },

          { h: '팡팡 푸딩: 봄은 유사 안에 · 날개 봄은 유사를 보고 밖에서', en: 'Pudding Graf · Double Style', cast: '팡팡 푸딩',
            d: [...D0('사막'), Object.assign(QSU('가운데', 0, 1), { b: QS + '#2' }), QSU('북', 1, 4), QSZ('북', 1, 'warn', 2), QSZ('북', 3), QSZ('북', 4), ...TH.map((r, i) => TE(SR, r, C0, PUD[r], 1, 3, '#ff70c0')), ...DP.map((r, i) => TE(SR, r, C0, PUD[r], 1, 3, '#60b0ff')), ...SPZ(PUD, 30, 2), ...TH.map((r, i) => ({ b: NM(BM, i), xy: PUD[r], r: 8, c: BC6, nl: i ? 1 : 0, sq: 3, gq: 5, out: 'fade' })), ...DP.map((r, i) => ({ b: NM(HB, i), xy: PUD[r], r: 8, c: HC6, nl: i ? 1 : 0, sq: 3, gq: 5, out: 'fade' })), ...DP.map(r => AW(PUD[r], [PUD[r][0], PUD[r][1] - 80], 3, 3, '#ffd0ff'))],
            cap: '팡팡 푸딩 = 보스와 이어진 줄로 봄 네 명 · 날개 봄 네 명(탱커와 힐러 / 딜러로 나뉨) → 반지름 6m 산개로 맞고 봄이 놓임 · 유사에 빠진 봄은 터지지 않음 → 여덟 개 모두 유사로 · 유사는 북쪽 또는 남쪽(예시 북쪽)',
            start: 0,
            steps: [
              '[그림 가필] 유사가 북쪽 절반으로 옮겨 감(예시): 자기에게 이어진 그림이 봄인지 날개 봄인지 확인.',
              '[팡팡 푸딩] 봄(예시 탱커와 힐러)은 유사 안, 날개 봄(예시 딜러)은 밖에서 유사를 봄: 네 줄로 산개.',
              '[봄 놓기] 발밑에 봄이 놓임: 봄을 맡은 네 명은 곧바로 유사 밖으로 나옴.',
              '[날개 봄] 보던 쪽으로 16m 날아가 유사에 빠짐: 여덟 개 모두 터지지 않음.',
              '[무스 세례] 전체 피해와 함께 바닥이 원래대로: 사막이 끝남.'
            ],
            seq: [
              { s: '봄 / 날개 봄', cast: '그림 가필', by: SR, form: { [SR]: '낙서' }, mv: SC([0, 38], 1), face: 0, mk: [] },
              { s: '여덟 산개', cast: '팡팡 푸딩', by: SR, form: { [SR]: '' }, mv: PUD, face: 0, mk: R8, mkc: PUR },
              { s: '유사 밖으로', uface: FC(HB, DP, 0), mv: S(Object.fromEntries(TH.map(r => [r, [PUD[r][0] * 0.8, 56]])), Object.fromEntries(DP.map(r => [r, [PUD[r][0], 40]]))), face: 0, mk: [] },
              { s: '유사로', bm: Object.fromEntries(DP.map((r, i) => [NM(HB, i), { to: [PUD[r][0], PUD[r][1] - 80], leap: 1 }])), face: 0 },
              { s: '전체 피해', cast: '무스 세례', by: SR, form: FLR('낙서'), mv: HOME, face: 'T1', tint: FLASH }
            ],
            roles: [['가운데 왼쪽', ''], ['가운데 오른쪽', ''], ['서쪽 끝', '광역 치유'], ['동쪽 끝', '광역 치유'], ['가운데 왼쪽', ''], ['가운데 오른쪽', ''], ['서쪽 끝', ''], ['동쪽 끝', '']],
            sw: { 1: '서쪽부터 원거리(힐러) · 근거리(탱커) · 근거리(탱커) · 원거리(힐러) 순서는 봄이든 날개 봄이든 같음.' },
            kp: ['봄 = 유사 안', '날개 봄 = 유사 보기'] }
        ] },

      { id: 'ar6s2', name: '즉석 그리기', color: '#6a4a40',
        wake: '3분 38초 슈거 소울 → 네 번에 나눠 쫄이 나옴. 양 옆에 다람쥐가 있으면 양이 강해짐. 6분 59초 무스 세례 때 쫄이 남아 있으면 전멸.',
        cards: [
          { h: '1웨이브: 양 9시 · 다람쥐 6시 · 냥아치 → 양 순서', en: 'Live Painting #1', cast: '즉석 그리기',
            d: [...D0(), AD(SH, 0, [-44, -3], 9, '#6a4a40', 1), AD(SQR, 0, [25, 0], 6, '#b06030', 1), AD(SQR, 1, [56, 0], 6, '#b06030', 1), AD(CT, 0, [5, -56], 7, '#2c3458', 1), ZC([-40, 48], 30, 3)],
            cap: '즉석 그리기 1 = 서쪽 양 · 동쪽 다람쥐 둘 · 북쪽 냥아치 · 양의 평타가 몹시 아프고 다람쥐와 붙으면 더 강해짐 · 냥아치 = 뛰어다니며 반지름 6m 장판, 등장 약 43초 뒤 전멸기',
            start: 0,
            steps: [
              '[즉석 그리기] 양 · 다람쥐 둘 · 냥아치가 나옴: T2는 양, T1은 다람쥐를 잡음.',
              '[자리] T1은 보스와 다람쥐를 6시로, T2는 양을 9시에: 둘을 멀리 떼어 놓음.',
              '[내놔라냥] 냥아치가 한 사람에게 뛰어가 제 둘레 반지름 6m를 침: 비켜서며 양 곁에서 함께 때림.',
              '[처치] 냥아치를 먼저, 이어서 양: 다음 묶음이 나오기 전까지 끝냄.'
            ],
            seq: [
              { s: '쫄 넷', cast: '즉석 그리기', by: SR, form: { [SR]: '낙서' }, uface: { [SH]: 90, [SQR]: 270, [NM(SQR, 1)]: 270, [CT]: 180 }, mv: { T2: [-68, 0], T1: [42, 17] }, face: 0, mk: [] },
              { s: '6시 · 9시', form: { [SR]: '' }, bm: { [SR]: [18, 14], [SQR]: [4, 34], [NM(SQR, 1)]: [32, 34], [CT]: [-49, 57] }, uface: { [SH]: 270, [SQR]: 180, [NM(SQR, 1)]: 180, [CT]: 0 }, mv: { T1: [18, 58], T2: [-70, -3], H1: [-24, -20], H2: [-10, -12], D1: [-26, 8], D2: [-40, 18], D3: [-14, 6], D4: [-26, 26] }, face: 'T1' },
              { s: '비켜서기', cast: '내놔라냥', by: CT, bm: { [CT]: [-40, 48] }, mv: { D4: [-10, 0], D2: [-24, -8], D1: [-30, -24], D3: [-8, -22] }, face: 'T1' },
              { s: '냥아치 → 양', mv: { D1: [-34, 26], D2: [-52, 26], D3: [-20, 22], D4: [-14, 10] }, face: 'T1' }
            ],
            roles: [['보스 · 다람쥐', '방어 기술'], ['양', '방어 기술'], ['T1 · T2 회복', ''], ['T1 · T2 회복', ''], ['냥아치 → 양', ''], ['냥아치 → 양', ''], ['냥아치 → 양', ''], ['냥아치 → 양', '']],
            sw: { 2: '냥아치는 나오자마자 리미트를 빼앗음 → 리미트는 쫄이 그려지기 전에 쓰거나 아예 아낌.' },
            kp: ['양 ↔ 다람쥐 떼기'] },

          { h: '2웨이브: 둥글날개 둘의 줄 = D4 11시 · H1 1시 → 1시부터 처치', en: 'Live Painting #2', cast: '즉석 그리기',
            d: [...D0('낙서', { xy: [18, 14] }), AD(SQR, 0, [4, 34], 6, '#b06030'), AD(SQR, 1, [32, 34], 6, '#b06030'), AD(SQR, 2, [-15, 60], 6, '#b06030', 1), AD(SQR, 3, [15, 64], 6, '#b06030', 1), AD(RY, 0, [51, -30], 8, '#40c0b0', 1, 3), AD(RY, 1, [-51, -30], 8, '#40c0b0', 1), TE(NM(RY, 1), 'D4', [-51, -30], [-50, -66], 1, 4, SKY), TE(RY, 'H1', [51, -30], [52, -66], 1, 3, SKY), WT([94, -93], 2), WT([-39, -93], 2), WT([-94, -93], 4)],
            cap: '즉석 그리기 2 = 북서쪽 · 북동쪽 둥글날개 + 남쪽 다람쥐 둘 · 둥글날개는 처음 때린 사람과 줄로 이어지고 약 9초마다 그 사람 자리에 워터가(반지름 8m) → 물 장판이 남음(맞으면 받는 피해 증가)',
            start: 0,
            steps: [
              '[즉석 그리기] 둥글날개 둘과 다람쥐 둘: D4는 11시, H1은 1시 둥글날개를 먼저 때려 줄을 이음.',
              '[워터가] 줄을 맡은 두 명은 북쪽 끝에 장판을 깖: T1은 다람쥐를 끌고 1시로, 본대는 1시 둥글날개부터.',
              '[처치 1] 1시 둥글날개를 정리: H1도 본대로 합류.',
              '[처치 2] 본대가 11시로 옮겨 남은 둥글날개를 처치: D4는 북서쪽 모서리에 두 번째 장판.'
            ],
            seq: [
              { s: '줄 잇기', cast: '즉석 그리기', by: SR, form: { [SR]: '낙서' }, uface: { [SQR]: 180, [NM(SQR, 1)]: 180, [NM(SQR, 2)]: 0, [NM(SQR, 3)]: 0, [RY]: 0, [NM(RY, 1)]: 0 }, mv: { T1: [18, 54], T2: [-6, -6], H1: [52, -66], H2: [0, 6], D1: [-8, 10], D2: [44, 4], D3: [40, -4], D4: [-50, -66] }, face: 'T1', mk: ['D4', 'H1'], mkc: SKY },
              { s: '1시부터', cast: '워터가', by: RY, form: { [SR]: '' }, bm: { [SR]: [40, -14], [SQR]: [28, -28], [NM(SQR, 1)]: [24, -14], [NM(SQR, 2)]: [58, -10], [NM(SQR, 3)]: [66, -24] }, mv: { T1: [40, -48], H1: [94, -93], D4: [-39, -93], T2: [22, 2], H2: [30, 16], D1: [36, 6], D2: [48, 6], D3: [44, 18] }, face: 'T1' },
              { s: '1시 정리', mv: { H1: [58, 16], D4: [-90, -62] }, face: 'T1', mk: ['D4'], mkc: SKY },
              { s: '11시로', cast: '워터가', by: NM(RY, 1), bm: { [SR]: [-38, -14], [SQR]: [-50, 6], [NM(SQR, 1)]: [-30, 8], [NM(SQR, 2)]: [-58, -10], [NM(SQR, 3)]: [-18, -4] }, mv: { D4: [-94, -93], T1: [-46, 26], T2: [-4, -20], H2: [4, -4], D1: [-18, -26], D2: [-10, -32], D3: [8, -20], H1: [14, 8] }, face: 'T1' }
            ],
            roles: [['보스 · 다람쥐', '방어 기술'], ['본대 합류', ''], ['1시 줄', ''], ['T1 회복', ''], ['1시 → 11시', ''], ['1시 → 11시', ''], ['1시 → 11시', ''], ['11시 줄', '']],
            sw: { 1: '맞은 장판은 오래 남음 → 가장자리 구석부터 깔아 안쪽을 비워 둠.' },
            kp: ['D4 11시 · H1 1시', '1시 → 11시'] },

          { h: '3웨이브: 재버워크 = 힐러가 묶이기 전 남동쪽 끝 → 기절 T1 · D1 · D2', en: 'Live Painting #3 · Ready Ore Not', cast: '즉석 그리기',
            d: [...D0('낙서', { xy: [-38, -14] }), AD(SQR, 0, [-50, 6], 6, '#b06030', 0, 4), AD(SQR, 1, [-30, 8], 6, '#b06030', 0, 4), AD(SH, 0, [0, -48], 9, '#6a4a40', 1), AD(JB, 0, [-85, -2], 10, '#7a2a6a', 1, 4), AD(CT, 0, [5, 47], 7, '#2c3458', 1), TE(JB, 'H2', [-85, -2], [78, 82], 2, 3, '#b060ff'), WT([94, -93]), WT([-39, -93]), WT([-94, -93])],
            cap: '즉석 그리기 3 = 서쪽 재버워크 · 북쪽 양 · 남쪽 냥아치 · 재버워크 = 힐러 한 명에게 속박 사념을 걸고 똑바로 걸어감 → 닿으면 살인 바람(즉사) · 원석 줄게(약 5분 6초) = 전체 피해 약 20만, 그 뒤 다람쥐가 남아 있으면 원석 고마워!로 더 큰 피해',
            start: 0,
            steps: [
              '[즉석 그리기] 재버워크 · 양 · 냥아치가 나오고 힐러 한 명에게 징(예시 H2): 바로 남동쪽 끝으로 뜀.',
              '[속박 사념] 힐러가 묶이고 재버워크가 걸어감: T2는 양을 12시에 두고 다람쥐와 떼어 놓음.',
              '[기절] T1 → D1 → D2 순서로 기절을 겹치지 않게: 보스와 다람쥐 옆에서 재버워크부터 처치.',
              '[원석 줄게] 약 5분 6초 전체 피해: 그 전에 다람쥐를 모두 처치.',
              '[처치] 다람쥐 다음은 냥아치: 양은 T2가 계속 붙잡음.'
            ],
            seq: [
              { s: '징 확인', cast: '즉석 그리기', by: SR, form: { [SR]: '낙서' }, uface: { [SQR]: 0, [NM(SQR, 1)]: 0, [SH]: 180, [JB]: 90, [CT]: 0 }, bm: { [SR]: [-28, 24], [SQR]: [-40, 40], [NM(SQR, 1)]: [-18, 40] }, mv: { H2: [78, 82], T2: [-18, -44], T1: [-26, 60], H1: [14, 14], D1: [-52, 14], D2: [-54, 28], D3: [-2, 12], D4: [-14, 2] }, face: 'T1', mk: ['H2'], mkc: '#b060ff' },
              { s: '걸어옴', cast: '속박 사념', by: JB, form: { [SR]: '' }, bm: { [JB]: [-68, 6] }, uface: { [JB]: 115, [SH]: 270 }, mv: { D1: [-56, -10], D2: [-66, 26] }, face: 'T1', mk: ['H2'], mkc: '#b060ff' },
              { s: '기절 셋', bm: { [JB]: [-54, 9] }, mv: { D1: [-60, -9], D2: [-70, 20] }, face: 'T1', mk: ['T1', 'D1', 'D2'], mkc: '#ffd860' },
              { s: '전체 피해', cast: '원석 줄게', by: SR, face: 'T1', tint: FLASH, mk: [] },
              { s: '냥아치', bm: { [CT]: [6, 34] }, mv: { D1: [-14, 30], D2: [-8, 44], D3: [28, 20], D4: [28, 36], H2: [26, 4] }, face: 'T1' }
            ],
            roles: [['기절 첫째', '방어 기술'], ['양 12시', '방어 기술'], ['T1 · T2 회복', ''], ['속박 = 남동쪽', ''], ['기절 둘째', ''], ['기절 셋째', ''], ['재버워크', ''], ['재버워크', '']],
            sw: { 2: '앞사람 기절이 풀리는 것을 보고 넣음 → 겹치면 재버워크가 그만큼 더 걸어감.' },
            kp: ['재버워크 → 다람쥐 → 냥아치', '원석 줄게 전에 다람쥐'] },

          { h: '4웨이브: 재버워크 → 5시 둥글날개 → 냥아치 → 7시 → 다람쥐 → 양', en: 'Live Painting #4', cast: '즉석 그리기',
            d: [...D0('낙서', { xy: [-28, 24] }), AD(SH, 0, [0, -48], 9, '#6a4a40'), AD(SH, 1, [18, -52], 9, '#6a4a40', 1), AD(JB, 0, [0, -92], 10, '#7a2a6a', 1, 4), AD(RY, 0, [52, 26], 8, '#40c0b0', 1, 5), AD(RY, 1, [-53, 26], 8, '#40c0b0', 1, 6), AD(SQR, 0, [-9, 56], 6, '#b06030', 1, 6), AD(SQR, 1, [9, 56], 6, '#b06030', 1, 6), AD(CT, 0, [30, 66], 7, '#2c3458', 1, 5), TE(RY, 'D4', [52, 26], [86, 0], 1, 5, SKY), TE(NM(RY, 1), 'D3', [-53, 26], [-82, 49], 1, 6, SKY), TE(JB, 'H1', [0, -92], [50, 91], 2, 2, '#b060ff'), WT([95, -62], 2), WT([-94, 43], 2), WT([95, -14], 3), WT([-94, -6], 3), ZC([4, 6], 30, 4)],
            cap: '즉석 그리기 4 = 북쪽 재버워크와 양 · 남동쪽 · 남서쪽 둥글날개 · 남쪽 다람쥐 둘과 냥아치 · T2는 양 둘을 7시로, T1은 다람쥐와 보스를 5시로 · 워터가 장판은 동쪽 변(D4)과 서쪽 변(D3)에만',
            start: 0,
            steps: [
              '[즉석 그리기] 쫄이 한꺼번에: D3는 7시, D4는 5시 둥글날개와 줄을 잇고 징이 붙은 힐러(예시 H1)는 남쪽 끝으로.',
              '[자리] T2는 양 둘을 7시로, T1은 다람쥐와 보스를 5시로: D3 · D4는 양쪽 변에 장판을 깖.',
              '[처치 1] 재버워크를 T1 → D1 → D2 기절로 묶고 먼저 처치: 속박된 힐러가 풀려남.',
              '[처치 2] 5시 둥글날개 → 냥아치: 냥아치의 원을 피하며 약 43초 안에.',
              '[처치 3] 7시 둥글날개 → 다람쥐: 6분 30초 원석 줄게 전에 다람쥐를 끝냄.',
              '[처치 4] 남은 양 둘을 본대로 데려와 마무리: 6분 59초 무스 세례 전까지.'
            ],
            seq: [
              { s: '줄 · 징', cast: '즉석 그리기', by: SR, form: { [SR]: '낙서' }, uface: { [SH]: 180, [NM(SH, 1)]: 180, [JB]: 180, [RY]: 0, [NM(RY, 1)]: 0, [SQR]: 0, [NM(SQR, 1)]: 0, [CT]: 0 }, bm: { [SR]: [0, 30] }, mv: { T2: [-10, -26], T1: [0, 10], D3: [-82, 49], D4: [86, 0], H1: [50, 91], H2: [18, 4], D1: [16, 38], D2: [-18, 30] }, face: 'T1', mk: ['H1'], mkc: '#b060ff' },
              { s: '7시 · 5시', cast: '워터가', by: RY, form: { [SR]: '' }, bm: { [SH]: [-66, 32], [NM(SH, 1)]: [-46, 50], [SR]: [33, 23], [SQR]: [46, 8], [NM(SQR, 1)]: [52, 42], [JB]: [18, -28], [CT]: [-18, -4] }, uface: { [JB]: 165, [SH]: 90, [NM(SH, 1)]: 0, [CT]: 180 }, mv: { T2: [-40, 26], T1: [68, 26], D3: [-94, 43], D4: [95, -62], H2: [-4, 28], D1: [4, -28], D2: [32, -30] }, face: 'T1' },
              { s: '기절 셋', bm: { [JB]: [24, -6] }, mv: { D1: [10, -14], D2: [40, -16], D3: [-94, -6], D4: [95, -14] }, face: 'T1', mk: ['T1', 'D1', 'D2'], mkc: '#ffd860' },
              { s: '5시 · 냥아치', cast: '내놔라냥', by: CT, bm: { [CT]: [4, 6] }, mv: { D1: [44, 48], D2: [30, 52], H1: [6, 62], D4: [58, 58], H2: [-18, 44], D3: [-44, -24] }, face: 'T1', mk: [] },
              { s: '7시 · 다람쥐', mv: { D1: [-26, 6], D2: [-34, -4], D4: [10, 20], H1: [6, 48], H2: [-6, 34], D3: [-46, -16] }, face: 'T1' },
              { s: '양 둘', bm: { [SH]: [2, 42], [NM(SH, 1)]: [16, 58] }, mv: { T2: [28, 54], D1: [-16, 42], D2: [-6, 62], D3: [-26, 28], D4: [8, 18], H1: [-8, 74], H2: [-14, 14] }, face: 'T1', uface: { [SH]: 100, [NM(SH, 1)]: 80 } }
            ],
            roles: [['5시 · 다람쥐', '큰 방어 기술'], ['7시 · 양 둘', '큰 방어 기술 · 무적'], ['속박 = 남쪽 끝', ''], ['탱커 회복', ''], ['기절 둘째', ''], ['기절 셋째', ''], ['7시 줄 · 서쪽 변', ''], ['5시 줄 · 동쪽 변', '']],
            sw: { 1: '양과 다람쥐가 다시 붙으면 양이 강해짐 → 다람쥐가 죽기 전에는 T2가 본대로 오지 않음.' },
            kp: ['재버워크 먼저', '양은 맨 마지막'] },

          { h: '한손 그래피티(화살 격자) → 폭풍 색칠 → 무스 세례', en: 'Single Style (arrows) · Color Riot · Mousse Mural', cast: '한손 그래피티',
            d: [...D0('낙서', { xy: [33, 23] }), ...ARN(0, 1, 2), ...ARE(0, 1, 2), ...GRD(0, 1, 'warn'), ...GRD(0, 2), ...[[95, -62], [95, -14], [-94, 43], [-94, -6]].map(p => Object.assign(WT(p), { sq: 1, gq: 2 })), ON('T1', [4, -6], 20, 3, 'bad', 3, { ok: ['T1'], c: SKY }), ON('T2', [43, 13], 20, 3, 'bad', 3, { ok: ['T2'], c: ORA })],
            cap: '화살 = 북쪽과 동쪽 끝에서 세 줄씩, 폭 7m → 두 방향 화살이 모두 비켜 가는 칸 아홉 곳 · 남은 물 장판을 피해 고름 · 폭풍 색칠 → 무스 세례(쫄이 남아 있으면 전멸)',
            start: 0,
            steps: [
              '[한손 그래피티] 북쪽과 동쪽 끝에 화살 세 줄씩: 두 줄 모두 비켜 가는 칸 가운데 장판 없는 곳으로.',
              '[돌진] 화살이 반대편까지 날아감: 빈칸에서 무사.',
              '[폭풍 색칠] 가까운 탱커와 먼 탱커에게 물감폭탄: 지난번과 반대 색을 맞음.',
              '[무스 세례] 전체 피해: 쫄이 하나라도 남아 있으면 전멸.'
            ],
            seq: [
              { s: '빈칸', cast: '한손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: ARF, mv: S(G4(F1, [17, -50]), G4(F2, [17, 83])), face: 0, mk: [] },
              { s: '돌진', cast: '돌진', by: AR, form: { [SR]: '' }, bm: ARGO(0), face: 0 },
              { s: '탱커 둘', cast: '폭풍 색칠', by: SR, form: { [SR]: '난근' }, mv: { T1: [4, -6], T2: [43, 13], H1: [31, 50], H2: [41, 51], D1: [13, 42], D2: [22, 49], D3: [51, 44], D4: [36, 61] }, face: 'T1', hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '전체 피해', cast: '무스 세례', by: SR, form: { [SR]: '' }, bm: { [SR]: C0 }, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', '큰 방어 기술'], ['', '큰 방어 기술'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['화살 사이 칸', '쫄 0 = 통과'] }
        ] },

      { id: 'ar6s3', name: '강', color: SKY,
        wake: '7분 9초 풍경화 · 땅 셋(11시 · 1시 · 6시)과 다리 셋(12시 · 4시 · 7시).',
        cards: [
          { h: '화살 + 번개 = 땅 위 여덟 산개', en: 'Double Style (arrows + thunder)', cast: '양손 그래피티',
            d: [...D0(), ...ARN(0, 2, 3), ...ARE(0, 2, 3), ...GRD(0, 2, 'warn'), ...GRD(0, 3), ...SPZ(RVR, 30, 3, '#b080ff')],
            cap: '양손 그래피티 = 화살 + 번개 또는 화살 + 불 · 번개(슈거 선더) = 모두에게 반지름 6m, 물 안이면 사망 → 땅이나 다리 위 · 화살은 북쪽과 동쪽에서 세 줄씩 두 가지',
            start: 0,
            steps: [
              '[풍경화] 강과 다리가 그려짐: 숫자 징 자리에 여덟 방향으로 미리 흩어짐.',
              '[양손 그래피티] 번개와 화살(예시): 자기 징 옆에서 화살이 비켜 가는 땅 위 칸으로.',
              '[돌진 · 슈거 선더] 화살과 여덟 원이 함께 터짐: 물에 닿지 않은 채 무사.'
            ],
            seq: [
              { s: '강 · 산개', cast: '풍경화', by: SR, form: S({ [SR]: '낙서' }, FLR('강')), bm: { [SR]: BRV }, mv: { T1: [0, -46], D3: [-K6, -K6], D4: [K6, -K6], H1: [-K6, -6], H2: [K6, -2], D1: [-K6, 70], T2: [0, K6], D2: [62, 76] }, face: 'T1', mk: [] },
              { s: '번개 + 화살', cast: '양손 그래피티', by: SR, uface: ARF, mv: RVR, face: 'T1' },
              { s: '여덟 원', cast: '슈거 선더', by: SR, form: { [SR]: '' }, bm: ARGO(0), face: 'T1', mk: R8, mkc: '#b080ff' }
            ],
            roles: [['12시 다리', ''], ['6시', ''], ['9시', '광역 치유'], ['3시', '광역 치유'], ['7시', ''], ['5시', ''], ['11시', ''], ['1시', '']],
            sw: { 1: '화살이 다른 무늬면 안전한 칸이 징의 왼쪽 위로 바뀜 → 한 칸만 옮기면 됨.' },
            kp: ['번개 = 땅 위'] },

          { h: '화살 + 불 = 강 안에서 네 명씩', en: 'Double Style (arrows + fire)', cast: '양손 그래피티',
            d: [...D0('강', { xy: BRV }), ...ARN(1, 1, 2), ...ARE(1, 1, 2), ...GRD(1, 1, 'warn'), ...GRD(1, 2), ON('H2', [-9, -9], 30, 2, 'buf', 2, { c: ORA }), ON('H1', [-88, 47], 30, 2, 'buf', 2, { c: ORA })],
            cap: '불(슈거 파이어) = 두 힐러에게 반지름 6m 네 명 쉐어, 물 밖이면 사망 → 강 안에서 화살이 비켜 가는 칸 · 가운데 = T1 · H2 · D1 · D2 / 남서쪽 강 = T2 · H1 · D3 · D4',
            start: 0,
            steps: [
              '[양손 그래피티] 불과 화살(예시): 가운데 강과 남서쪽 강의 빈칸으로 네 명씩.',
              '[돌진 · 슈거 파이어] 화살과 두 힐러의 쉐어가 함께: 물 안에서 네 명씩 나눠 맞음.'
            ],
            seq: [
              { s: '불 + 화살', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: ARF, mv: S(G4(F1, [-9, -9], 0.85), G4(F2, [-88, 47], 0.85)), face: 0, mk: [] },
              { s: '강 안 쉐어', cast: '슈거 파이어', by: SR, form: { [SR]: '' }, bm: ARGO(1), face: 0, mk: ['H1', 'H2'], mkc: ORA }
            ],
            roles: [['가운데 강', ''], ['남서쪽 강', ''], ['남서쪽 강', '광역 치유'], ['가운데 강', '광역 치유'], ['가운데 강', ''], ['가운데 강', ''], ['남서쪽 강', ''], ['남서쪽 강', '']],
            sw: { 0: '두 조의 원이 겹치면 두 번 맞음 → 가운데와 남서쪽 끝으로 확실히 갈라짐.' },
            kp: ['불 = 강 안', '넷 · 넷'] },

          { h: '적란운 = 맞은편 다리 · 표식 둘은 본대와 다른 땅으로', en: 'Layer (Thunderstorm) · Highlightning · Lightning Storm', cast: '그림 가필',
            d: [...D0('강', { xy: BRV }), { b: CL, md: '그림', xy: CS, r: 13, c: '#7a7f92', sq: 1 }, ZC(BRN, 15, 1, 'warn', 1, { c: '#b080ff' }), ZC(BRN, 15, 2, 'bad', 2, { c: '#b080ff' }), ZC(CS, 105, 2, 'bad', 2, { clip: 1 }), ZC(CNE, 105, 3, 'warn', 3, { clip: 1 }), ON('H2', [-64, -56], 40, 3, 'warn', 3, { clip: 1 }), ON('D3', [-13, 82], 40, 3, 'warn', 3, { clip: 1 }), ZC(CNE, 105, 4, 'bad', 4, { clip: 1 }), ON('H2', [-64, -56], 40, 4, 'bad', 4, { ok: ['H2'], c: PUR, clip: 1 }), ON('D3', [-13, 82], 40, 4, 'bad', 4, { ok: ['D3'], c: PUR, clip: 1 }),
              ZC(CNW, 105, 5, 'bad', 5, { clip: 1 }), ON('T2', [-13, 82], 40, 5, 'bad', 5, { ok: ['T2'], c: PUR, clip: 1 }), ON('D4', [70, -52], 40, 5, 'bad', 5, { ok: ['D4'], c: PUR, clip: 1 })],
            cap: '천둥 = 강에 닿으면 위험 · 계뢰 = 적란운 둘레 반지름 21m, 약 10초마다 다섯 번(맞으면 사망) · 백뢰 = 탱커 · 힐러 한 명 + 딜러 한 명에게 반지름 8m, 네 번 → 맞은 땅 전체에 전기가 흐름 · 본대는 늘 구름 맞은편 다리 위',
            start: 0,
            steps: [
              '[그림 가필] 비가 내리고 남쪽에 적란운(예시): 번개였으면 12시, 불이었으면 7시 다리로 모임.',
              '[계뢰] 화면이 번쩍이면 서 있던 자리에 작은 번개: 바로 옆 땅으로 비키며 첫 계뢰를 피함.',
              '[표식] 구름이 1시로 옮기고 두 명에게 표식(예시 H2 · D3): 본대는 맞은편 7시 다리로.',
              '[계뢰 · 백뢰] 탱커 · 힐러 표식은 옆 땅(11시), 딜러 표식은 구름이 떠난 땅(6시): 맞은 땅에 전기가 흐르니 본대는 다리 위에.',
              '[되풀이] 구름이 11시로(예시): 본대는 4시 다리, 표식은 6시와 1시 땅으로. 모두 네 번.'
            ],
            seq: [
              { s: '적란운', cast: '그림 가필', by: SR, form: S({ [SR]: '낙서' }, FLR('흙탕')), mv: BR(BRN), face: 0, mk: [] },
              { s: '첫 계뢰', cast: '계뢰', by: CL, form: { [SR]: '' }, mv: BR([40, -62]), face: 0 },
              { s: '구름 1시', bm: { [CL]: CNE }, mv: S(BR(BRW), { H2: [-64, -56], D3: [-13, 82] }), face: 0, mk: ['H2', 'D3'], mkc: PUR },
              { s: '백뢰', cast: '백뢰', by: SR, form: FLR('감전1'), face: 0, mk: ['H2', 'D3'], mkc: PUR },
              { s: '구름 11시', cast: '계뢰', by: CL, form: FLR('감전2'), bm: { [CL]: CNW }, mv: S(BR(BRE), { T2: [-13, 82], D4: [70, -52] }), face: 0, mk: ['T2', 'D4'], mkc: PUR }
            ],
            roles: [['본대', '방어 기술'], ['표식 = 옆 땅', ''], ['표식 = 옆 땅', '광역 치유'], ['표식 = 옆 땅', '광역 치유'], ['표식 = 두 칸', ''], ['표식 = 두 칸', ''], ['표식 = 두 칸', ''], ['표식 = 두 칸', '']],
            sw: { 3: '본대가 움직이는 방향으로 탱커 · 힐러는 한 칸, 딜러는 두 칸 → 방향만 맞추면 서로 겹치지 않음.' },
            kp: ['구름 맞은편 다리', '표식 = 1칸 · 2칸'] },

          { h: '푸딩 파티 = 마지막 다리 위에서 다섯 번', en: 'Pudding Party ×5', cast: '푸딩 파티',
            d: [...D0('흙탕', { xy: BRV }), ON('H1', BRE, 30, 1, 'buf', 1, { c: GRN }), ON('H1', BRE, 30, 2, 'buf', 2, { c: GRN })],
            cap: '푸딩 파티 = 반지름 6m 쉐어 다섯 번(한 번에 약 10만) → 마지막 백뢰를 피한 다리 위에 그대로 모임',
            start: 0,
            steps: [
              '[푸딩 파티] 표식이 붙은 사람이 다리로 돌아옴(예시 H1): 여덟 명 모두 다리 위에.',
              '[푸딩 파티] 다섯 번 이어서 나눠 맞음: 경감과 광역 치유를 모두 이때.'
            ],
            seq: [
              { s: '다리 위로', cast: '푸딩 파티', by: SR, form: FLR('흙탕'), mv: BR(BRE), face: 0, mk: ['H1'], mkc: GRN },
              { s: '다섯 번', cast: '푸딩 파티', by: SR, face: 0, hits: { n: 5 }, mk: ['H1'], mkc: GRN }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            kp: ['다리 위 여덟 명'] }
        ] },

      { id: 'ar6s4', name: '용암', color: '#e8582a',
        wake: '8분 52초 강이 용암으로 바뀌고 다리가 없어짐 → 땅 셋 사이는 날개 낙서로만 건너감.',
        cards: [
          { h: '철퍽철퍽 무스 + 무스 대행진 → 번개 유도 → 첫 탑 여덟', en: 'Mousse Drip · Moussacre · Sugar Thunder · Explosion', cast: '철퍽철퍽 무스',
            d: [...D0('흙탕', { xy: BRV }), ...TW(Object.values(TA), 2, 6), ON('D3', DR1[0], 25, 2, 'buf', 2, { c: GRN }), ON('D4', DR2[0], 25, 2, 'buf', 2, { c: GRN }), PL(DR1[0], 3), PL(DR2[0], 3), ON('D3', DR1[2], 25, 3, 'buf', 3, { c: GRN }), ON('D4', DR2[2], 25, 3, 'buf', 3, { c: GRN }), PL(DR1[1], 3), PL(DR2[1], 3),
              CN([0, 50], 270, 45, 3, 'bad', 3, { ok: ['T1'] }), CN([0, 50], 90, 45, 3, 'bad', 3, { ok: ['T2'] }), CN([0, 50], 205, 45, 3, 'bad', 3, { ok: ['D1'] }), CN([0, 50], 155, 45, 3, 'bad', 3, { ok: ['D2'] }),
              PL(DR1[2], 4), PL(DR2[2], 4), ON('D3', DR1[3], 25, 4, 'buf', 4, { c: GRN }), ON('D4', DR2[3], 25, 4, 'buf', 4, { c: GRN }), PL(DR1[3], 5), PL(DR2[3], 5), ...[[-60, -50], [59, 4], [-6, 66]].flatMap(p => [ZC(p, 15, 5, 'warn', 5, { c: '#b080ff' }), ZC(p, 15, 6, 'bad', 6, { c: '#b080ff' })])],
            cap: '철퍽철퍽 무스 = 보스에게서 가장 먼 두 명에게 반지름 5m 쉐어 네 번, 맞은 자리마다 장판이 남음 → 원거리와 힐러 둘씩이 강가를 따라 옮기며 깖 · 무스 대행진 = 가까운 네 명에게 45도 부채꼴 · 슈거 선더 = 서 있던 자리에 반지름 3m · 탑 = 한 명씩 여덟 곳(6시 넷 · 11시 둘 · 1시 둘)',
            start: 0,
            steps: [
              '[그림 가필] 강이 용암으로 바뀜: 탱커와 근거리는 6시, H1 · D3는 11시, H2 · D4는 1시 땅.',
              '[철퍽철퍽 무스 1] 탑 여덟이 떠오르고 먼 두 명에게 쉐어: 탑에서 먼 바깥쪽에서 둘씩 나눠 맞음.',
              '[철퍽철퍽 무스 2~3 · 무스 대행진] 장판을 남기며 옆으로: 6시 네 명은 부채꼴 넷을 부채처럼 벌려 받음.',
              '[철퍽철퍽 무스 4] 마지막 장판까지 탑 밖에 깖: 그 뒤 탑과 탑 사이로 돌아옴.',
              '[슈거 선더] 화면이 번쩍이면 발밑에 번개: 땅마다 모여 유도한 뒤 바로 벗어남.',
              '[폭발] 한 명씩 탑으로 들어감: 탱커와 힐러는 가운데 쪽 탑, 딜러는 먼 쪽 탑.'
            ],
            seq: [
              { s: '땅 셋으로', cast: '그림 가필', by: SR, form: S({ [SR]: '낙서' }, FLR('용암')), bm: { [SR]: [0, 50] }, mv: { T1: [-20, 50], T2: [20, 50], D1: [-9, 70], D2: [9, 70], D3: [-76, -50], H1: [-54, -20], D4: [80, -50], H2: [54, -14] }, face: 'T1', mk: [] },
              { s: '첫 쉐어', cast: '철퍽철퍽 무스', by: SR, form: { [SR]: '' }, mv: S(TWO(['D3', 'H1'], DR1[0]), TWO(['H2', 'D4'], DR2[0])), face: 'T1', mk: ['D3', 'D4'], mkc: GRN },
              { s: '부채꼴 넷', cast: '무스 대행진', by: SR, mv: S({ D3: [-32, -8], H1: [-28, -18], H2: [57, -58], D4: [67, -58] }, { D1: [-10, 70], D2: [10, 70] }), face: 0, mk: ['D3', 'D4'], mkc: GRN },
              { s: '넷째 쉐어', cast: '철퍽철퍽 무스', by: SR, mv: { D3: [-17, -42], H1: [-14, -33], H2: [90, -53], D4: [92, -62] }, face: 'T1', mk: ['D3', 'D4'], mkc: GRN },
              { s: '번개 유도', cast: '슈거 선더', by: SR, bm: { [SR]: [0, 22] }, mv: S(TWO(['D3', 'H1'], [-60, -50]), TWO(['H2', 'D4'], [59, 4]), G4(['T1', 'T2', 'D1', 'D2'], [-6, 66], 0.9)), face: 0, mk: [] },
              { s: '탑 여덟', cast: '폭발', by: SR, mv: TA, face: 0 }
            ],
            roles: [['6시 왼쪽 위', ''], ['6시 오른쪽 위', ''], ['11시 가운데 쪽', '광역 치유'], ['1시 가운데 쪽', '광역 치유'], ['6시 왼쪽 아래', ''], ['6시 오른쪽 아래', ''], ['11시 바깥쪽', ''], ['1시 바깥쪽', '']],
            sw: { 1: '장판이 탑을 덮으면 탑에 들어갈 수 없음 → 네 자리를 모두 탑에서 떨어진 강가 · 바깥쪽에.' },
            kp: ['장판 = 탑 밖', '번개 뒤 탑'] },

          { h: '날개 낙서 점프: 탑이 모두 6시면 북쪽 넷이 내려옴', en: 'Wingmark · Towers (all south)', cast: '날개 낙서',
            d: [...D0('용암', { xy: [0, 22] }), ...TW(Object.values(TB), 1, 5), ...[[-54, 66], [9, 62], [43, 73]].flatMap(p => [ZC(p, 15, 4, 'warn', 4, { c: '#b080ff' }), ZC(p, 15, 5, 'bad', 5, { c: '#b080ff' })])],
            cap: '날개 낙서 = 10초 뒤 보는 쪽으로 34m · 둘째 탑 여덟은 모두 6시이거나 한 땅에 넷 · 나머지 땅에 둘씩 → 6시 여덟이면 H1 · D3와 H2 · D4는 6시로, 탱커와 근거리는 5시 끝에서 7시로 점프',
            start: 0,
            steps: [
              '[날개 낙서] 날개가 그려지고 둘째 탑이 떠오름: 여덟 개가 모두 6시인지 확인.',
              '[자리 잡기] 북쪽 네 명은 바깥 모서리에서 6시를 봄: 탱커와 근거리는 5시 끝에서 7시를.',
              '[점프] 34m씩 날아감: 내린 자리에서 땅 밖으로 벗어나지 않게 멈춤.',
              '[슈거 선더] 화면이 번쩍이면 발밑에 번개: 두세 명씩 모여 유도하고 벗어남.',
              '[폭발] 한 명씩 탑으로: 가운데 쪽은 서쪽부터 T1 · T2 · H1 · H2, 남쪽 변은 D1 · D2 · D3 · D4.'
            ],
            seq: [
              { s: '탑 확인', cast: '날개 낙서', by: SR, mv: { T1: [0, 50], T2: [20, 44], D1: [-20, 54], D2: [10, 66], D3: [-76, -56], H1: [-62, -62], H2: [70, -62], D4: [82, -54] }, face: 'T1', mk: R8, mkc: '#ffd0f0' },
              { s: '방향 맞추기', mv: S(J0(['D3', 'H1'], [-88, -78]), J0(['H2', 'D4'], [90, -90]), J0(TK4, [89, 89])), face: 0, mk: [] },
              { s: '점프', kb: [...JMP(J0(['D3', 'H1'], [-88, -78]), [97, 140]), ...JMP(J0(['H2', 'D4'], [90, -90]), [-47, 163]), ...JMP(J0(TK4, [89, 89]), [-170, -4])], face: 0 },
              { s: '번개 유도', cast: '슈거 선더', by: SR, mv: S(G4(TK4, [-54, 66], 0.9), TWO(['H1', 'D3'], [9, 62]), TWO(['H2', 'D4'], [43, 73])), face: 0 },
              { s: '탑 여덟', cast: '폭발', by: SR, mv: TB, face: 0 }
            ],
            roles: [['위쪽 첫째', ''], ['위쪽 둘째', ''], ['위쪽 셋째', '광역 치유'], ['위쪽 넷째', '광역 치유'], ['아래쪽 첫째', ''], ['아래쪽 둘째', ''], ['아래쪽 셋째', ''], ['아래쪽 넷째', '']],
            sw: { 2: '모서리에 가까이 붙지 않고 뛰면 용암에 빠지거나 테두리를 넘음 → 자기 땅의 바깥 끝까지 물러난 뒤 점프.' },
            kp: ['6시 여덟 = 북쪽 넷이 이동', '번개 → 탑'] },

          { h: '탑이 한 땅에 넷: 탱커와 근거리가 넷 있는 땅으로 한 칸씩 돌기', en: 'Wingmark · Towers (4 / 2 / 2)', cast: '날개 낙서',
            d: [...D0('용암', { xy: [0, 22] }), ...TW(Object.values(TC), 1, 5), ...[[77, -26], [-67, -36], [-3, 72]].flatMap(p => [ZC(p, 15, 4, 'warn', 4, { c: '#b080ff' }), ZC(p, 15, 5, 'bad', 5, { c: '#b080ff' })])],
            cap: '1시에 탑 넷 = 모두 시계 반대 방향으로 한 땅씩 · 11시에 탑 넷 = 모두 시계 방향으로 한 땅씩 → 탱커와 근거리 네 명이 늘 탑 넷인 땅으로 · 그림은 1시 넷',
            start: TA, walkIn: false, // 앞 카드(6시 여덟)와 둘 중 하나로 나오는 무늬 → 첫 탑이 끝난 자리에서 시작
            steps: [
              '[날개 낙서] 1시에 탑 넷, 11시와 6시에 둘씩(예시): 모두 시계 반대 방향으로 옮길 차례.',
              '[자리 잡기] 탱커와 근거리는 남쪽 끝에서 1시를 봄: H2 · D4는 1시 끝에서 11시, H1 · D3는 11시 끝에서 6시를.',
              '[점프] 한 땅씩 건너감: 탱커와 근거리가 1시, H2 · D4가 11시, H1 · D3가 6시.',
              '[슈거 선더] 땅마다 모여 발밑 번개를 유도: 터지기 전에 탑 쪽으로.',
              '[폭발] 넷인 땅은 가운데를 보고 왼쪽부터 T1 · D1 · D2 · T2: 둘인 땅은 힐러와 원거리가 하나씩.'
            ],
            seq: [
              { s: '1시 넷', cast: '날개 낙서', by: SR, mv: { T1: [-20, 54], T2: [20, 54], D1: [-10, 68], D2: [10, 68], D3: [-76, -56], H1: [-62, -62], H2: [70, -62], D4: [82, -54] }, face: 0, mk: R8, mkc: '#ffd0f0' },
              { s: '방향 맞추기', mv: S(J0(TK4, [-12, 90]), J0(['D3', 'H1'], [-74, -84]), J0(['H2', 'D4'], [91, -72])), face: 0, mk: [] },
              { s: '점프', kb: [...JMP(J0(TK4, [-12, 90]), [77, -152]), ...JMP(J0(['D3', 'H1'], [-74, -84]), [80, 150]), ...JMP(J0(['H2', 'D4'], [91, -72]), [-170, 4])], face: 0 },
              { s: '번개 유도', cast: '슈거 선더', by: SR, mv: S(G4(TK4, [77, -26], 0.9), TWO(['H1', 'D3'], [-3, 72]), TWO(['H2', 'D4'], [-67, -36])), face: 0 },
              { s: '탑 여덟', cast: '폭발', by: SR, mv: TC, face: 0 }
            ],
            roles: [['넷인 땅 왼쪽 끝', ''], ['넷인 땅 오른쪽 끝', ''], ['11시 → 6시', '광역 치유'], ['1시 → 11시', '광역 치유'], ['넷인 땅 둘째', ''], ['넷인 땅 셋째', ''], ['11시 → 6시', ''], ['1시 → 11시', '']],
            sw: { 0: '11시에 넷이면 방향만 반대 → 탱커와 근거리가 11시, H1 · D3가 1시, H2 · D4가 6시.' },
            kp: ['1시 넷 = 반시계', '11시 넷 = 시계'] }
        ] },

      { id: 'ar6s5', name: '마지막', color: TBC,
        wake: '9분 56초 무스 세례로 바닥 복구 → 처음 순서(끈적끈적 무스 · 폭풍 색칠 · 날개 낙서)를 한 번 더 → 격노.',
        cards: [
          { h: '무스 세례 → 처음 순서 한 번 더 → 예술적 난동(격노)', en: 'Mousse Mural → Artistic Anarchy', cast: '예술적 난동',
            d: [...D0('용암', { xy: [0, 22] }), ON('H1', SPR.H1, 20, 2, 'bad', 2, { ok: ['H1'], c: ORA }), ON('D2', SPR.D2, 20, 2, 'bad', 2, { ok: ['D2'], c: ORA }), ON('T1', [-14, -14], 20, 3, 'bad', 3, { ok: ['T1'], c: ORA }), ON('T2', [30, -30], 20, 3, 'bad', 3, { ok: ['T2'], c: SKY }),
              { b: MB, xy: [0, 106], r: 9, c: '#28c0a0', sq: 4, gq: 4 }, { b: MB + '#2', xy: [106, 0], r: 9, c: '#28c0a0', nl: 1, sq: 4, gq: 4 }, CN([0, 102], 0, 100, 4, 'warn'), CN([102, 0], 270, 100, 4, 'warn'), ...ROW3(-62).concat(ROW3(70)).map((p, i) => ({ b: NM(i % 2 ? HB : BM, i), xy: [p[0] * 0.8, p[1]], r: 8, c: i % 2 ? HC6 : BC6, nl: 1, sq: 5 }))],
            cap: '무스 세례(9분 56초) → 끈적끈적 무스 → 폭풍 색칠 → 날개 낙서와 양손 그래피티 → 예술적 난동 = 그동안의 그림을 모두 그린 뒤 약 11분 20초에 전멸',
            start: 0,
            steps: [
              '[무스 세례] 전체 피해와 함께 용암이 사라짐: 가운데로 모여 회복.',
              '[끈적끈적 무스] 보스 둘레 여섯 자리로 산개: 묶인 두 명(예시 H1 · D2)에게 네 명씩.',
              '[폭풍 색칠] 총의 색과 자기 디버프를 보고: 반대 색을 맞도록 가까이 · 멀리.',
              '[날개 낙서] 처음과 같은 방법: 몰볼 둘이면 그 사이인 3번 징(예시)으로 점프.',
              '[예술적 난동] 온 무대에 그림을 그림: 약 11분 20초에 전멸하므로 그 전에 처치.'
            ],
            seq: [
              { s: '바닥 복구', cast: '무스 세례', by: SR, form: FLR('낙서'), bm: { [SR]: C0 }, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '산개 · 속박', cast: '끈적끈적 무스', by: SR, mv: SPR, face: 'T1', mk: ['H1', 'D2'], mkc: ORA },
              { s: '탱커 둘', cast: '폭풍 색칠', by: SR, form: { [SR]: '난근' }, mv: S(RIOT, { T1: [-14, -14], T2: [30, -30] }), face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '3번 징 보기', cast: '양손 그래피티', by: SR, form: { [SR]: '낙서' }, uface: { [MB]: 0, [MB + '#2']: 270 }, mv: SC([-60, -60], 0.8), face: 0, mk: [] },
              { s: '격노', cast: '예술적 난동', by: SR, mv: HOME, face: 'T1', tint: { c: '#ff5a60', a: 0.22 } }
            ],
            roles: [['', '방어 기술'], ['', '방어 기술'], ['광역 치유', '경감'], ['광역 치유', '경감'], ['', '경감'], ['', '경감'], ['', ''], ['', '']],
            kp: ['약 11분 20초 격노'] }
        ] }
    ])),
    GL: [
      ['난색 · 한색', '무슨 색 맞아?', '디버프와 반대 색 · 위 총 = 가까이, 아래 총 = 멀리.'],
      ['날개 낙서', '어디서 뛰어?', '안전한 징의 맞은편 징에서 34m.'],
      ['열 축적', '어디로 가?', '탱커 9시 · 딜러 3시 · 힐러는 유사 모서리.'],
      ['양', '왜 이렇게 아파?', '다람쥐 옆에 있어서 강해짐 · 떼어 놓기.'],
      ['재버워크', '힐러가 죽어', '닿으면 즉사 · 먼 곳에서 묶이고 기절 T1 · D1 · D2.'],
      ['백뢰', '표식은 어디로?', '본대가 가는 방향으로 탱힐 한 칸 · 딜러 두 칸.']
    ],
    EV: [
      ['ar6s0', 11, '무스 세례', 'aoe', null, 0, 2],
      ['ar6s0', 25, '폭풍 색칠', 'tb', 'T1', 1, 2],
      ['ar6s0', 57, '날개 낙서(점프)', 'big', null, 2, 5],
      ['ar6s0', 62, '양손 그래피티 · 색칠탄', 'stack', null, 2, 6],
      ['ar6s0', 71, '끈적끈적 무스', 'big', null, 4, 2],
      ['ar6s0', 77, '폭발(4인)', 'stack', null, 4, 3],
      ['ar6s0', 84, '폭풍 색칠', 'tb', 'T1', 1, 3],
      ['ar6s1', 91, '풍경화(사막)', 'big', null, 0, 1],
      ['ar6s1', 122, '바늘 날리기 ×6', 'big', null, 0, 3],
      ['ar6s1', 141, '열 발산 · 고열 발산', 'stack', null, 1, 2],
      ['ar6s1', 150, '끈적끈적 무스', 'big', null, 1, 3],
      ['ar6s1', 156, '폭발(4인)', 'stack', null, 1, 4],
      ['ar6s1', 172, '유사 · 열 발산', 'big', null, 2, 3],
      ['ar6s1', 190, '팡팡 푸딩', 'big', null, 3, 2],
      ['ar6s1', 199, '무스 세례', 'aoe', null, 3, 5],
      ['ar6s1', 209, '폭풍 색칠', 'tb', 'T1', null, 0],
      ['ar6s2', 224, '즉석 그리기 1', 'big', null, 0, 1],
      ['ar6s2', 253, '즉석 그리기 2', 'big', null, 1, 1],
      ['ar6s2', 276, '즉석 그리기 3', 'big', null, 2, 1],
      ['ar6s2', 306, '원석 줄게', 'aoe', null, 2, 4],
      ['ar6s2', 315, '즉석 그리기 4', 'big', null, 3, 1],
      ['ar6s2', 389, '원석 줄게', 'aoe', null, 3, 5],
      ['ar6s2', 402, '화살 격자', 'big', null, 4, 2],
      ['ar6s2', 413, '폭풍 색칠', 'tb', 'T1', 4, 3],
      ['ar6s2', 419, '무스 세례(쫄 남으면 전멸)', 'aoe', null, 4, 4],
      ['ar6s3', 428, '풍경화(강)', 'big', null, 0, 1],
      ['ar6s3', 453, '화살 + 번개 / 불', 'big', null, 0, 3],
      ['ar6s3', 479, '백뢰 1', 'big', null, 2, 4],
      ['ar6s3', 490, '백뢰 2', 'big', null, 2, 5],
      ['ar6s3', 500, '백뢰 3', 'big', null, 2, 5],
      ['ar6s3', 511, '백뢰 4', 'big', null, 2, 5],
      ['ar6s3', 516, '푸딩 파티 ×5', 'stack', null, 3, 2],
      ['ar6s4', 551, '철퍽철퍽 무스 ×4', 'stack', null, 0, 2],
      ['ar6s4', 556, '무스 대행진', 'big', null, 0, 3],
      ['ar6s4', 565, '탑 1', 'big', null, 0, 6],
      ['ar6s4', 582, '날개 낙서(점프)', 'big', null, 1, 3],
      ['ar6s4', 591, '탑 2', 'big', null, 1, 5],
      ['ar6s5', 596, '무스 세례', 'aoe', null, 0, 1],
      ['ar6s5', 607, '끈적끈적 무스', 'big', null, 0, 2],
      ['ar6s5', 621, '폭풍 색칠', 'tb', 'T1', 0, 3],
      ['ar6s5', 658, '양손 그래피티 · 색칠탄', 'stack', null, 0, 4],
      ['ar6s5', 681, '예술적 난동(격노)', 'big', null, 0, 5]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '크루저급(영웅) 2 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1022 아르카디아 선수권: 크루저급(영웅) 2 · 슈거 라이엇(BNpcName 13822) · 그래피티 봄 · 날개 봄 · 슈거 화살 · 적란운 · 슈거 몰볼(13828) · 슈거 서큐버스(13829) · 다람쥐(13831) · 양(13832) · 재버워크(13833) · 둥글날개(13834) · 냥아치(13835) · 무스 세례(A6BC) · 폭풍 색칠(A691 · A692) · 난색 / 한색 물감폭탄(A694 · A693 4m) · 날개 낙서(A676) · 색칠탄(A68B · A68D · A68F · A690 6m) · 양손 그래피티(A67D~A683 · A687 · A689) · 역한 입냄새(A684 50m · 100도) · 암흑의 안개(A685 30m) · 폭발(A679 · A67B 15m · A697 4m · A6A3 3m) · 끈적끈적 무스(A695 · A696 4m) · 풍경화(A668 · A663) · 그림 가필(A66A · A66C · A698 · A699) · 바늘 날리기(A6A1 · 9A2C 10m) · 열 발산(A6A2 15m) · 고열 발산(9A2D 6m) · 팡팡 푸딩(A6B5 · A6B6 6m) · 슈거 소울(A6A5) · 즉석 그리기(A6A6~A6A9) · 원석 줄게(A6AA) · 원석 고마워!(A6AC) · 응원(A6AB) · 속박 사념(A6AD) · 살인 바람(A6AE) · 워터가(A6AF 8m) · 내놔라냥(A6B1 6m) · 짜증난다옹(A6B2) · 한손 그래피티(9A3D) · 돌진(A686 폭 7m) · 슈거 파이어(A688 6m) · 슈거 선더(A68A 6m · A69D 3m) · 낙뢰(A69A 4m) · 계뢰(A69B 21m) · 백뢰(A69E 8m) · 뇌류(A69F) · 강력 뇌류(A6A0) · 푸딩 파티(A66D · A6B9 6m) · 철퍽철퍽 무스(A6B7 · A6B8 5m) · 무스 대행진(A6BA · A6BB 45도) · 예술적 난동(A6BD).'
      + ' 자료: 한국 공략 시트 둘(시각 · 징 · 산개 자리 · 그림 읽는 법 · 쫄 순서와 자리 · 용암 자리) · 공개 타임라인(cactbot r6s) · 공개 모듈(BossmodReborn M06S: 크기 · 강과 다리 좌표 · 탑 자리 스물여덟 곳 · 적란운 세 자리 · 유사). 봄과 날개 봄의 자리, 선인장 무늬는 한국 시트 그림에서 잼.'
      + ' 확인 못 함: 영문 위키의 영웅 문서는 사막 앞까지만 설명이 있음 · 유사 때 힐러 쪽 모서리에 걸친 선인장의 정확한 자리(글로만 알림) · 워터가 장판이 남는 시간 · 전기가 흐르는 땅이 언제 풀리는지 · 슈거 선더의 번쩍임이 몇 번인지 · 적란운이 도는 방향(무작위) · 몰볼과 서큐버스가 서는 정확한 높이(변 가운데 바깥으로 그림) · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 그림에서 자리를 고친 것(예시): 1시 땅의 철퍽철퍽 무스 네 자리는 탑과 겹치지 않게 한국 시트보다 북쪽으로 · 4웨이브 D4의 워터가 자리는 T1과 겹치지 않게 동쪽 변 위쪽으로 · 강에서 보스는 가운데 강 동쪽에 둠.'
      + ' 그림에서 줄인 것: 선인장 여섯 묶음 가운데 넷 · 백뢰 네 번 가운데 두 번 · 양손 그래피티 여덟 조합 가운데 셋 · 낙뢰의 작은 원.'
      + ' 엔진 바람: 여러 각 바닥(강 · 다리 · 용암)을 장판으로 그리기 · 34m 앞으로 날아가는 움직임(지금은 넉백으로 그림) · 디버프 남은 시간 표시.'
  });
})();
