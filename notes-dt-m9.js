/* notes-dt-m9.js — 아르카디아 선수권: 헤비급 1 + 헤비급(영웅) 1 (뱀프 파탈)
 * 열쇠 arh1 · arhs1 · 페이즈 ar9n0~ar9n4 · ar9s0~ar9s6 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1068 · 1069 · BNpcName 14300 뱀프 파탈 · 14301 · 14499 파탈 톱 · 14302 파탈 철퇴 · 14303 파탈 지팡이 · 14304 파탈 감옥 · 14500 파탈 차크람 · 14501 파탈 박쥐
 *       · Action B333~B3AB · B705~B709 · B883 한글 이름 · 범위 · Status 4727~4746 · 2942)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r9n · r9s) · 공개 모듈(BossmodReborn M09N · M09S 크기 · 순서) · 한국 공략 시트(시각 · 자리 그림 · 처리 순서)
 * 지형: 한 변 40m 네모 무대(10m 칸 4×4) → 1m = 5. 가학적인 웃음 뒤 = 가운데 두 줄만(폭 20m) · 파멸적 최후 뒤 = 반지름 20m 원 안쪽만
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const BB = '뱀프 파탈', BBC = '#c02840', SA = '파탈 톱', SAC = '#8a8496', CH = '파탈 차크람', CHC = '#c22a34', FL = '파탈 철퇴', FLC = '#6c6a78', ND = '파탈 지팡이', NDC = '#8a50d8', CE = '파탈 감옥', CEC = '#9a7a8a', BT = '파탈 박쥐', BTC = '#d0582a';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], ODD = ['T1', 'H1', 'D1', 'D3'], EVE = ['T2', 'H2', 'D2', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a', YEL = '#ffd040';
  const M = 5; // 1m
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CN = (xy, dir, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len: 200, k, clip: 1, sq, gq: gq || sq }, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const AW = (a, b, sq, gq, c = ORA) => ({ z: 'arrow', a, b, w: 6, k: 'buf', c, sq, gq: gq || sq });
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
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
  // 카드 마무리(모든 카드에 한 번): ① 걷는 길이 보스 · 쫄 몸(r 7 이상)을 뚫으면 둘레를 돌아가는 경로점을 넣음 ② 경기장 밖으로 넘치는 장판은 clip:1 로 자름(사람을 따라다니는 원은 그 장면의 사람 자리에서)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) || (v[0] && v[0].at) ? v.map(x => pts(x)[0]) : [v.pol ? P(v[0], v[1]) : v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - (A.w || 64), Math.abs(p[1]) - (A.h || 96)) : Math.hypot(p[0], p[1]) - 100;
      const U = d.filter(o => o && o.b && !/박쥐/.test(o.b) && (o.r || 11) >= 7 && !o.on && end(o)).map(o => ({ n: String(o.b), p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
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
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };

  /* ---- 바닥 · 보스 · 징 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 4 }, NAR = { arena: 'rect', w: 50, h: 100, rail: false, tiles: 0 };
  // 징: 한국 공략 시트 그림 자리(가운데에서 19m · 여덟 방향에서 22.5도 돌린 자리)
  const MA = { A: 336, 2: 24, B: 66, 3: 114, C: 156, 4: 204, D: 246, 1: 294 }, MKS = Object.entries(MA).map(([m, a]) => ({ m, xy: P(a, 95) })), MK4 = MKS.filter(m => Math.abs(m.xy[0]) < 45);
  const D0 = (o = {}) => [SQ, Object.assign({ b: BB, xy: C0, r: 11, c: BBC }, o), ...MKS];
  // 좁은 무대(가운데 두 줄) · 둥근 무대(반지름 20m 밖은 죽음의 테두리)
  const N0 = (o = {}) => [NAR, Object.assign({ b: BB, xy: C0, r: 11, c: BBC }, o), ...MK4];
  // 무대가 돌아오는 장면: 사라졌던 양 끝줄이 그 단계에 다시 놓임
  const BACK = sq => [-75, 75].map(x => ({ plat: 'box', xy: [x, 0], w: 50, d: 200, h: 0, sq, in: 'rise' }));
  const RIM = (sq) => DN(C0, 100, 150, sq, 'bad', sq ? 99 : 0, Object.assign({ c: '#ff4a70' }, sq ? {} : { env: 1 }));
  const C1 = (o = {}) => [...D0(o), RIM()];
  const LINE4 = [-37.5, -12.5, 12.5, 37.5];
  // 톱이 지나온 칸 = 불바다 · n = 이미 덮인 줄 수(북쪽부터)
  const BURN = n => n ? [{ z: 'band', a: [0, -100], b: [0, -100 + 50 * n], w: 100, k: 'bad', c: '#ff5a20', env: 1, clip: 1 }] : [];
  const SAW = (row, f, o = {}) => Object.assign({ b: SA, md: f || undefined, xy: [0, -75 + 50 * row], r: 8, c: SAC, face: 180 }, o); // row = 톱이 서 있는 줄(0 = 북쪽 끝 · -1 = 무대 밖)
  const TEETH = (row, L, sq, k, gq) => L.map(i => BQ([LINE4[i - 1], -50 + 50 * row], [LINE4[i - 1], 100], 25, sq, k, gq));
  const ROW = (row, sq, k, gq) => BQ([0, -100 + 50 * row], [0, -50 + 50 * row], 100, sq, k, gq);

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [-10, -30], T2: [10, -30], D1: [-24, 20], D2: [24, 20], H1: [-32, 46], H2: [32, 46], D3: [-12, 52], D4: [12, 52] };
  const STK = GO(['H1', 'T1', 'T2', 'D1', 'D2', 'H2', 'D3', 'D4'], [[0, 21], [-14, 18], [14, 18], [-20, 29], [20, 29], [9, 32], [-9, 32], [0, 42]]);
  const TBP = S(HOME, { T1: [-30, -30], T2: [30, -30] });
  // 반달차기: 보스 바로 옆 · 서쪽 절반 / 동쪽 절반 / 강화(보스 몸 넓이까지) 자리
  const WH = { T1: [-10, -26], T2: [-20, -20], D1: [-20, 8], D2: [-12, 20], H1: [-34, 22], H2: [-24, 34], D3: [-40, 6], D4: [-34, -8] }, EH = MAP(WH, v => [-v[0], v[1]]);
  const WB = MAP(WH, v => [v[0] - 20, v[1]]), EB = MAP(WB, v => [-v[0], v[1]]);
  // 180도 부채꼴 = 절반(게임 데이터 모양 그대로) · 큰 것은 4m 뒤에서 시작
  const HALF = (side, sq, k, gq, big, y = 0) => CN([(big ? 20 : 0) * (side === 'E' ? -1 : 1), y], side === 'E' ? 90 : 270, 180, sq, k, gq);
  const HALFY = (y, up, sq, k, gq) => CN([y ? 76 : -76, y], up ? 0 : 180, 180, sq, k, gq);

  /* ---- 공진파 박쥐: 안쪽 둘 → 가운데 셋 → 바깥 다섯 · 짓밟기 뒤 90도 돈 자리에서 터짐 ---- */
  const BI = [90, 270], BM = [90, 330, 210], BO = [0, 72, 144, 216, 288], RI = 28, RM = 66, RO = 97;
  const ARC = (a, da, d) => [0.33, 0.67, 1].map(f => P(a + da * f, d));
  const BATS = (sq, g) => [...BI.map((a, i) => ({ b: NM(BT, i), xy: P(a, RI), r: 8, c: BTC, sq, gq: g[0], nl: i ? 1 : 0, out: 'fade', pop: 1, look: C0 })), ...BM.map((a, i) => ({ b: NM(BT, i + 2), xy: P(a, RM), r: 8, c: BTC, sq, gq: g[1], nl: 1, out: 'fade', pop: 1, look: C0 })), ...BO.map((a, i) => ({ b: NM(BT, i + 5), xy: P(a, RO), r: 8, c: BTC, sq, gq: g[2], nl: 1, out: 'fade', pop: 1, look: C0 }))];
  const SPIN = () => S(Object.fromEntries(BI.map((a, i) => [NM(BT, i), ARC(a, -90, RI)])), Object.fromEntries(BM.map((a, i) => [NM(BT, i + 2), ARC(a, 90, RM)])), Object.fromEntries(BO.map((a, i) => [NM(BT, i + 5), ARC(a, -90, RO)])));
  const BI2 = BI.map(a => P(a - 90, RI)), BM2 = BM.map(a => P(a + 90, RM)), BO2 = BO.map(a => P(a - 90, RO));
  const BLT = (L, sq, k = 'bad', gq) => L.map(p => ZC(p, 40, sq, k, gq, { clip: 1 }));
  const WAVE = (d, sq) => DN(C0, d - 4, d, sq, 'shade', sq, { c: YEL });
  // 분쇄 파동: 반지름 5m 원(자리는 무작위 → 시트 그림 예시)
  const PU6 = [[40, -40], [58, 2], [-26, 2], [0, 27], [-88, 0], [-66, 66]], PU8 = [[-60, -52], [60, -58], [-24, 6], [30, 14], [74, 26], [-78, 20], [-34, 70], [40, 74]];
  const PUL = (L, sq, k, gq) => L.map(p => ZC(p, 25, sq, k, gq, { clip: 1 }));
  const PP6 = GO(R8, [[30, 45], [45, 36], [56, 60], [61, 44], [26, 60], [42, 52], [38, 68], [52, 74]]);
  const PP8 = GO(R8, [[-13, -27], [13, -27], [-8, 42], [8, 42], [-4, 27], [6, 31], [-4, 57], [11, 56]]);

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Heavyweight M1 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Heavyweight_M1_(Savage)', '기술 설명 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · AAC Heavyweight M1', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Heavyweight_M1', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r9s' : 'r9n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r9s' : 'r9n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M09SVampFatale' : 'M09NVampFatale'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 박쥐 이동 · 무대 변화'],
    ['한국 공략 시트 · 헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 8178 글)', 'https://www.inven.co.kr/board/ff14/4338/8178', savage ? '한국 파티 자리 그림 · 처리 순서 · 시각' : '박쥐 · 톱 · 탑이 놓이는 자리 그림(영웅과 같은 무대)'],
    ...(savage ? [['인벤 팁과 노하우 8183 글 · 헤비급(영웅) 1층 팁', 'https://www.inven.co.kr/board/ff14/4338/8183', '처리 순서 · 주의점']] : [])
  ];

  /* =========================== 일반 =========================== */
  const NB1 = GO(R8, [[-56, 6], [56, 6], [-66, 36], [66, 36], [-58, -12], [58, -12], [-68, -34], [68, -34]]); // 짓밟기 밖
  const NB2 = GO(R8, [[-58, 0], [58, 0], [-72, 8], [72, 8], [-60, -12], [60, -12], [-70, -22], [70, -22]]); // 안쪽 둘(북 · 남)이 터질 때
  const NB3 = GO(R8, [[-10, -26], [10, -26], [-27, 20], [27, 20], [-21, 5], [21, 5], [-9, 24], [9, 24]]); // 가운데 셋이 터질 때 = 이미 터진 안쪽
  const L13 = GO(R8, [[-44, -34], [18, -34], [-31, -34], [7, -34], [-44, -14], [18, -14], [-31, -14], [7, -14]]), L24 = MAP(L13, v => [-v[0], v[1]]);
  const SLIDE = (m, dy) => MAP(m, v => [v[0], v[1] + dy]);
  const SPR = GO(R8, [[-42, 18], [42, 18], [-42, 62], [42, 62], [-14, 18], [14, 18], [-14, 62], [14, 62]]);
  const STK2 = S(GO(['H1', 'T1', 'D1', 'D3'], [[-25, 72], [-36, 66], [-25, 60], [-25, 85]]), GO(['H2', 'T2', 'D2', 'D4'], [[25, 72], [36, 66], [25, 60], [25, 85]]));
  const AE4 = { T1: P(336, 78), D4: P(66, 78), T2: P(156, 78), D3: P(246, 78) }; // 표식 넷(예시)
  const AEN = S({ T1: P(336, 78), D4: P(66, 78), T2: P(156, 78), D3: P(246, 78) }, { H1: [-28, 14], H2: [28, 14], D1: [-16, 26], D2: [16, 26] });
  const CRX = (p, x, w, sq, k, gq) => (x ? [45, 135] : [0, 90]).map(a => BQ(P(a, 230, p), P(a + 180, 230, p), w, sq, k, gq));
  const CTR = GO(R8, [[0, -11], [0, 0], [-5.5, -5], [5.5, -5], [-10, 0], [10, 0], [-5.5, 6], [5.5, 6]]);
  const T2W = [[25, -82], [-27, 25]], T3W = [[24, -25], [26, 80]], T4W = [[-24, -80], [-24, 27]]; // 탑 자리(영웅 시트 그림과 같은 자리)

  H.add({
    key: 'arh1', raid: '아르카디아 선수권: 헤비급 1', en: ['aac heavyweight m1', 'm9n', 'r9n'], names: ['아르카디아 선수권: 헤비급 1', '헤비급 1층'], lv: 100,
    BC: { [BB]: BBC, [SA]: SAC, [CH]: CHC, [FL]: FLC, [BT]: BTC },
    ov: { title: '한눈에 보는 헤비급 1', one: '뱀프 파탈. 붉은 구체와 밀려오는 톱의 레이드',
      lines: ['**반달차기** = 구체 간 쪽 → 반대쪽', '**공진파** = 박쥐는 90도 돈 자리에서 터짐', '**파탈 톱** = 빛나는 날 앞을 비움', '**에테르 해방** = 퍼져 놓고 금 피하기'],
      wipe: '무대 밖으로 떨어짐 · 톱이 끝까지 밀림 · 철퇴를 못 부숨',
      text: '한 변 40m 네모 무대 · 밖으로 떨어지면 전투불능. 반달차기 · 공진파 · 과격성 → 좁은 무대에서 파탈 톱 파괴 → 둥근 무대에서 분쇄 파동 · 에테르 해방 → 톱과 차크람을 피하며 철퇴 파괴 → 강화된 기술이 겹쳐 반복.',
      flow: [['기본', '반달차기 · 공진파', '구체와 박쥐 보기', BBC], ['톱', '전진 · 톱날 돌출', '빛나지 않는 줄', SAC], ['원형', '에테르 해방 · 잔혹한 비', '퍼지기 · 모이기', PUR], ['철퇴', '낙하 · 유린', '탑 한 명씩', FLC], ['강화', '반달차기 · 과격성', '더 넓어짐', TBC]] },
    PH: LINK(FIX([
      { id: 'ar9n0', name: '준비 · 기본', color: BBC,
        wake: '한 변 40m 네모 무대(10m 칸 4×4) · 밖으로 떨어지면 전투불능.',
        cards: [
          { h: '준비 · 추천 징 · 뇌쇄적인 목소리 = 전체 피해', en: 'Waymarks · Killer Voice', cast: '뇌쇄적인 목소리',
            d: [...D0()],
            cap: '한 변 40m 네모 무대 · 밖은 낭떠러지 · 추천 징(예시): A~D 와 1~4 를 무대 가장자리 여덟 곳에 고르게 · 뇌쇄적인 목소리 = 피할 수 없는 전체 마법 피해',
            start: HOME,
            steps: [
              '[추천 징] 무대 가장자리에 A → 2 → B → 3 → C → 4 → D → 1 순서로 시계 방향(예시): 산개 자리로 씀.',
              '[뇌쇄적인 목소리] 피할 수 없는 전체 피해: 경감을 켜고 맞은 뒤 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(BB), face: 0 },
              { s: '전체', cast: '뇌쇄적인 목소리', by: BB, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['무대 밖 = 낙사'] },

          { h: '반달차기: 구체가 간 쪽 절반 → 바로 반대쪽 절반', en: 'Half Moon', cast: '반달차기',
            d: [...D0(), HALF('E', 1, 'warn'), HALF('E', 2, 'bad'), HALF('W', 3, 'bad')],
            cap: '보스가 다리를 뻗어 구체를 찬 쪽 절반이 터지고 약 3.5초 뒤 반대쪽 절반이 터짐 → 보스 바로 옆에 붙어 있다가 한 걸음에 건너감 · 어느 쪽부터인지는 무작위 · 그림은 동쪽부터',
            start: 0,
            steps: [
              '[반달차기] 보스가 다리를 뻗으며 구체를 동쪽으로 보냄(예시): 반대쪽 서쪽 절반의 보스 바로 옆으로.',
              '[반달차기] 구체가 있던 동쪽 절반이 터짐: 가운데 줄 가까이 서서 기다림.',
              '[반달차기] 이어서 서쪽 절반이 터짐: 방금 터진 동쪽으로 바로 건너감.'
            ],
            seq: [
              { s: '구체 동쪽', cast: '반달차기', by: BB, mv: WH, form: { [BB]: '차기우' }, face: 0, mk: [] },
              { s: '동쪽 절반', cast: '반달차기', by: BB, form: { [BB]: '차기우' }, face: 0 },
              { s: '서쪽 절반', cast: '반달차기', by: BB, mv: EH, form: { [BB]: '차기좌' }, face: 0 }
            ],
            roles: RL(), sw: { 0: '방향은 보스 몸이 아니라 구체와 뻗은 다리로 확인.' },
            kp: ['구체 반대 → 건너가기'] },

          { h: '요염한 짓밟기 → 공진파: 박쥐는 90도 돈 자리에서 폭발', en: 'Vamp Stomp → Blast Beat', cast: '요염한 짓밟기',
            d: [...D0(), ...BATS(1, [3, 4, 5]), ZC(C0, 50, 1, 'warn'), ZC(C0, 50, 2, 'bad'), WAVE(RI, 3), WAVE(RM, 4), WAVE(RO, 5), ...BLT(BI2, 2, 'warn'), ...BLT(BI2, 3), ...BLT(BM2, 3, 'warn'), ...BLT(BM2, 4), ...BLT(BO2, 4, 'warn'), ...BLT(BO2, 5)],
            cap: '보스 둘레 반지름 10m 공격과 함께 박쥐 열 마리가 나타남(안쪽 둘 · 가운데 셋 · 바깥 다섯) → 모두 90도 돈 뒤 멈춤 → 가운데에서 퍼지는 파동에 닿은 박쥐부터 반지름 8m 폭발 · 파동과 박쥐는 닿아도 괜찮음 · 도는 방향은 예시',
            start: 0,
            steps: [
              '[요염한 짓밟기] 가운데 큰 원과 박쥐 열 마리가 나타남: 10m 밖으로 나가며 박쥐가 도는 방향을 봄.',
              '[요염한 짓밟기] 가운데가 터지고 박쥐가 90도 돎: 안쪽 박쥐가 멈춘 자리(예시: 북 · 남)에서 멀어짐.',
              '[공진파] 파동이 안쪽 두 마리에 닿아 폭발: 동쪽과 서쪽에서 무사.',
              '[공진파] 가운데 세 마리가 폭발: 이미 터진 안쪽 자리로 들어가 있음.',
              '[공진파] 바깥 다섯 마리가 폭발: 계속 보스 곁에 있으면 닿지 않음.'
            ],
            seq: [
              { s: '박쥐 확인', cast: '요염한 짓밟기', by: BB, mv: NB1, face: 0, mk: [] },
              { s: '짓밟기 + 회전', cast: '요염한 짓밟기', by: BB, bm: SPIN(), face: 0 },
              { s: '안쪽 둘', cast: '공진파', by: BT, mv: NB2, face: 0 },
              { s: '가운데 셋', cast: '공진파', by: NM(BT, 2), mv: NB3, face: 0 },
              { s: '바깥 다섯', cast: '공진파', by: NM(BT, 5), mv: NB3, face: 0 }
            ],
            roles: RL(), sw: { 3: '바깥에 남아 있으면 바깥 다섯 마리와 겹치기 쉬움 → 안쪽이 터지자마자 보스 곁으로.' },
            kp: ['안쪽 터지면 → 보스 곁'] },

          { h: '과격성 = 두 탱커에게 원형 강공격', en: 'Hardcore', cast: '과격성',
            d: [...D0(), ON('T1', TBP.T1, 30, 1, 'warn', 1, { ok: ['T1'], c: TBC }), ON('T2', TBP.T2, 30, 1, 'warn', 1, { ok: ['T2'], c: TBC }), ON('T1', TBP.T1, 30, 2, 'bad', 2, { ok: ['T1'], c: TBC }), ON('T2', TBP.T2, 30, 2, 'bad', 2, { ok: ['T2'], c: TBC })],
            cap: '과격성 = 두 탱커 저마다 반지름 6m 강한 마법 피해 → 두 탱커가 서로 떨어지고 나머지도 탱커 곁을 비움',
            start: 0,
            steps: [
              '[과격성] 두 탱커에게 붉은 원이 생김: T1은 북서쪽 · T2는 북동쪽으로 갈라지고 나머지는 남쪽.',
              '[과격성] 탱커마다 반지름 6m 폭발: 방어 기술로 버티고 바로 회복.'
            ],
            seq: [
              { s: '표식', cast: '과격성', by: BB, mv: TBP, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '폭발', cast: '과격성', by: BB, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서쪽', '방어 기술'], ['북동쪽', '방어 기술'], ['두 탱커 회복', '보호막'], ['두 탱커 회복', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커끼리 겹치지 않기'] }
        ] },

      { id: 'ar9n1', name: '파탈 톱', color: SAC,
        wake: '무대가 가운데 두 줄로 줄고 북쪽에서 톱이 한 칸씩 밀려옴. 톱과 불붙은 칸에 닿으면 전투불능.',
        cards: [
          { h: '가학적인 웃음 = 양옆이 사라짐 → 톱이 첫 칸을 덮음', en: 'Sadistic Screech → Dead Wake', cast: '가학적인 웃음',
            d: [...D0(), BQ([-75, -100], [-75, 100], 50, 1, 'warn'), BQ([75, -100], [75, 100], 50, 1, 'warn'), BQ([-75, -100], [-75, 100], 50, 2, 'bad', 9), BQ([75, -100], [75, 100], 50, 2, 'bad', 9), SAW(-1, '', { sq: 3, pop: 1 }), ROW(0, 3, 'warn'), ROW(0, 4, 'bad')],
            cap: '전체 피해와 함께 서쪽 · 동쪽 끝줄이 사라져 폭 20m 만 남음 → 보스가 무대 밖으로 나가고 북쪽에 파탈 톱이 나타남 → 전진으로 북쪽 첫 칸(10m)을 덮음',
            start: 0,
            steps: [
              '[가학적인 웃음] 양 끝줄이 붉게 빛남: 가운데 두 줄로 들어옴.',
              '[가학적인 웃음] 전체 피해와 함께 양 끝줄이 사라짐: 밖으로 나가지 않게 가운데에 섬.',
              '[파탈 톱] 보스가 무대 밖으로 날아가고 북쪽에 톱이 나타남: 북쪽 첫 칸을 비움.',
              '[전진] 톱이 한 칸 내려오며 북쪽 첫 칸이 불탐: 남은 세 칸에서 톱을 공격.'
            ],
            seq: [
              { s: '가운데로', cast: '가학적인 웃음', by: BB, mv: HOME, face: 0, mk: [] },
              { s: '전체 + 붕괴', cast: '가학적인 웃음', by: BB, face: 0, tint: FLASH },
              { s: '톱 등장', bm: { [BB]: { to: [-80, 0], leap: 1 } }, mv: SLIDE(L13, 16), uface: { [BB]: 90 } },
              { s: '첫 전진', cast: '전진', by: SA, bm: { [SA]: [0, -75] }, uface: { [BB]: 90 }, tg: TGT(SA) }
            ],
            roles: RL(), kp: ['가운데 두 줄만'] },

          { h: '톱날 돌출: 빛나는 날 앞을 비우고 바로 옆 줄로', en: 'Coffinfiller', cast: '톱날 돌출',
            d: [...N0({ xy: [-80, 0], uf: 90 }), ...BURN(1), SAW(0, '빛24'), ...TEETH(0, [2, 4], 1, 'warn'), ...TEETH(0, [2, 4], 2), ...TEETH(0, [1, 3], 3)],
            cap: '네 묶음의 톱날 중 하얗게 빛나는 두 묶음이 먼저, 나머지 두 묶음이 3초 뒤에 튀어나옴 → 폭 5m 줄이 무대 끝까지 터짐 → 빛나지 않는 줄에 섰다가 방금 터진 줄로 · 어느 묶음인지는 무작위',
            start: 0,
            steps: [
              '[톱날 돌출] 두 묶음의 날이 하얗게 빛남(예시: 서쪽에서 둘째 · 넷째): 빛나지 않는 줄로 들어감.',
              '[톱날 돌출] 빛나던 날이 튀어나옴: 옆 줄에서 무사.',
              '[톱날 돌출] 나머지 날이 튀어나옴: 방금 터진 옆 줄로 한 걸음 옮겨 무사.'
            ],
            seq: [
              { s: '빛 확인', cast: '톱날 돌출', by: SA, mv: SLIDE(L13, 16), uface: { [BB]: 90 }, mk: [] },
              { s: '첫 두 줄', cast: '톱날 돌출', by: SA, uface: { [BB]: 90 }, tg: TGT(SA) },
              { s: '나머지 두 줄', cast: '톱날 돌출', by: SA, mv: SLIDE(L24, 16), form: { [SA]: '빛13' }, uface: { [BB]: 90 } }
            ],
            roles: RL(), kp: ['빛 없는 줄 → 터진 줄'] },

          { h: '쓰라린 저음 = 산개 / 따가운 고음 = 넷씩 모이기 + 전진', en: 'Flaying Fry · Penetrating Pitch + Dead Wake', cast: '쓰라린 저음',
            d: [...N0({ xy: [-80, 0], uf: 90 }), ...BURN(1), SAW(0), ROW(1, 1, 'warn'), ROW(1, 2, 'bad', 9), ...R8.map(r => ON(r, SPR[r], 25, 1, 'warn', 1, { ok: [r], c: ORA })), ...R8.map(r => ON(r, SPR[r], 25, 2, 'bad', 2, { ok: [r], c: ORA })), ROW(2, 3, 'warn'), ROW(2, 4, 'bad'), ON('H1', STK2.H1, 25, 3, 'buf', 3, { c: GRN }), ON('H2', STK2.H2, 25, 3, 'buf', 3, { c: GRN }), ON('H1', STK2.H1, 25, 4, 'buf', 4, { c: GRN }), ON('H2', STK2.H2, 25, 4, 'buf', 4, { c: GRN })],
            cap: '쓰라린 저음 = 저마다 반지름 5m → 겹치지 않게 산개 + 톱이 둘째 칸으로 · 따가운 고음 = 힐러 둘에게 반지름 5m 나눠 맞기(마법 피해 증가가 붙어 두 번 맞으면 위험) → 넷씩 갈라짐 + 톱이 셋째 칸으로 · 사이에 톱날 돌출이 한 번 더 나옴',
            start: 0,
            steps: [
              '[쓰라린 저음] 모두에게 원이 생기고 톱 앞 칸이 빛남: 남쪽 두 칸으로 내려가 서로 떨어짐.',
              '[전진] 톱이 둘째 칸을 덮으며 저마다 원이 터짐: 옆 사람과 5m 넘게 떨어진 채 받음.',
              '[따가운 고음] 두 힐러에게 모이는 표식: 서쪽 넷 · 동쪽 넷으로 남쪽 마지막 칸에 모임.',
              '[전진] 톱이 셋째 칸을 덮고 두 묶음이 나눠 맞음: 반대쪽 원에 겹치지 않게 갈라져 있음.'
            ],
            seq: [
              { s: '산개', cast: '쓰라린 저음', by: BB, mv: SPR, uface: { [BB]: 90 }, mk: R8, mkc: ORA },
              { s: '저음 + 전진', cast: '전진', by: SA, bm: { [SA]: [0, -25] }, uface: { [BB]: 90 }, mk: R8, mkc: ORA },
              { s: '넷씩', cast: '따가운 고음', by: BB, mv: STK2, uface: { [BB]: 90 }, mk: ['H1', 'H2'], mkc: GRN },
              { s: '고음 + 전진', cast: '전진', by: SA, bm: { [SA]: [0, 25] }, uface: { [BB]: 90 }, mk: ['H1', 'H2'], mkc: GRN }
            ],
            roles: [['서쪽 조', ''], ['동쪽 조', ''], ['서쪽 조', '광역 치유'], ['동쪽 조', '광역 치유'], ['서쪽 조', ''], ['동쪽 조', ''], ['서쪽 조', ''], ['동쪽 조', '']],
            sw: { 2: '조 나누기는 예시 → 파티 찾기에서는 가까운 힐러 쪽으로 네 명씩.' },
            kp: ['저음 = 산개', '고음 = 넷씩'] },

          { h: '마지막 칸: 톱날 돌출 + 반달차기를 함께 보고 톱 파괴', en: 'Coffinfiller + Half Moon', cast: '톱날 돌출',
            d: [...N0({ xy: [-80, 0], uf: 90 }), ...BACK(4), ...BURN(3).map(z => S(z, { gq: 4 })), SAW(2, '빛24', { gq: 4, out: 'fade' }), ...TEETH(2, [2, 4], 1, 'warn'), HALF('E', 1, 'warn', 1, 0, 92), ...TEETH(2, [2, 4], 2), HALF('E', 2, 'bad', 2, 0, 92), ...TEETH(2, [1, 3], 3), HALF('W', 3, 'bad', 3, 0, 92)],
            cap: '남은 한 칸에서 톱날 돌출과 반달차기가 함께 두 번 → 구체 반대쪽이면서 빛나지 않는 줄 → 바로 반대쪽의 나머지 줄 · 톱을 부술 때까지 되풀이하고, 끝까지 밀리면 전멸',
            start: 0,
            steps: [
              '[톱날 돌출] 둘째 · 넷째 날이 빛나고 보스의 구체는 동쪽(예시): 서쪽이면서 빛나지 않는 첫째 줄.',
              '[반달차기] 동쪽 절반과 빛나던 두 줄이 터짐: 서쪽 끝줄에서 무사.',
              '[반달차기] 서쪽 절반과 나머지 두 줄이 터짐: 동쪽 끝줄로 달려감.',
              '[파탈 톱] 톱을 부수면 보스가 돌아옴: 가학적인 웃음(전체 피해)과 함께 무대가 원래대로.'
            ],
            seq: [
              { s: '둘 다 확인', cast: '톱날 돌출', by: SA, mv: GO(R8, [[-44, 57], [-32, 57], [-44, 68], [-32, 68], [-44, 79], [-32, 79], [-44, 90], [-32, 90]]), bm: { [BB]: { to: [0, 92], leap: 1 } }, form: { [BB]: '차기우' }, uface: { [BB]: 0 }, mk: [] },
              { s: '동쪽 + 두 줄', cast: '반달차기', by: BB, form: { [BB]: '차기우' }, uface: { [BB]: 0 }, tg: TGT(SA) },
              { s: '서쪽 + 두 줄', cast: '반달차기', by: BB, mv: GO(R8, [[44, 57], [32, 57], [44, 68], [32, 68], [44, 79], [32, 79], [44, 90], [32, 90]]), form: { [SA]: '빛13', [BB]: '차기좌' }, uface: { [BB]: 0 }, tg: TGT(SA) },
              { s: '톱 파괴', cast: '가학적인 웃음', by: BB, bm: { [BB]: { to: C0, leap: 1 } }, mv: SLIDE(HOME, 0), face: 0, tint: FLASH }
            ],
            roles: RL(), sw: { 2: '첫째 줄에서 넷째 줄까지 갈 때도 있음 → 터지자마자 바로 출발.' },
            kp: ['끝까지 밀리면 전멸'] }
        ] },

      { id: 'ar9n2', name: '둥근 무대', color: PUR,
        wake: '파멸적 최후 뒤로 반지름 20m 원 밖은 위험 구역.',
        cards: [
          { h: '생명력 갈취 → 파멸적 최후 → 분쇄 파동', en: 'Crowd Kill → Finale Fatale → Pulping Pulse', cast: '파멸적 최후',
            d: [...D0(), RIM(2), ...PUL(PU6, 3, 'warn'), ...PUL(PU6, 4)],
            cap: '생명력 갈취 = 전체 피해 + 보스가 에테르 증강을 한 겹 얻어 더 세짐 → 파멸적 최후 = 전체 피해 + 반지름 20m 원 밖이 위험 구역 → 분쇄 파동 = 바닥의 붉은 원(반지름 5m)이 네 번 · 자리는 무작위',
            start: 0,
            steps: [
              '[생명력 갈취] 전체 피해: 경감과 광역 치유 · 보스는 이때부터 피해가 늘어남.',
              '[파멸적 최후] 한 번 더 전체 피해와 함께 둘레가 불길로 바뀜: 둥근 안쪽에 머무름.',
              '[분쇄 파동] 바닥에 붉은 원 여섯 개: 원이 없는 빈자리로 옮김.',
              '[분쇄 파동] 원이 터짐: 네 번 이어지니 터진 뒤 다음 원을 바로 확인.'
            ],
            seq: [
              { s: '전체', cast: '생명력 갈취', by: BB, mv: HOME, face: 0, tint: FLASH, mk: [] },
              { s: '둥근 무대', cast: '파멸적 최후', by: BB, face: 0, tint: FLASH },
              { s: '빈자리', cast: '분쇄 파동', by: BB, mv: PP6, face: 0 },
              { s: '폭발', cast: '분쇄 파동', by: BB, face: 0 }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', '보호막'], ['광역 치유', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['둥근 안쪽 유지'] },

          { h: '에테르 해방: 네 명이 퍼져서 놓기 → 금이 간 방향 피하기', en: 'Aetherletting', cast: '에테르 해방',
            d: [...C1(), ...Object.keys(AE4).map(r => ON(r, AE4[r], 30, 1, 'warn', 1, { ok: [r], c: PUR })), ...Object.keys(AE4).map(r => ON(r, AE4[r], 30, 2, 'bad', 2, { ok: [r], c: PUR })), ...Object.values(AE4).flatMap((p, i) => CRX(p, i % 2, 4, 3, 'shade', 3).map(z => S(z, { c: '#ff5a90' }))), ...Object.values(AE4).flatMap((p, i) => CRX(p, i % 2, 30, 4, 'bad', 4))],
            cap: '무작위 네 명에게 반지름 6m 원 → 멀리 퍼져서 놓음 → 놓인 자리에서 십자(+) 또는 엑스(×)로 금이 가고, 그 방향으로 폭 6m 폭발(약 7초 뒤) · 두 번 이어짐 · 분쇄 파동과 겹침',
            start: 0,
            steps: [
              '[에테르 해방] 네 명에게 원이 생김(예시: 탱커와 원딜): 저마다 무대 가장자리 네 곳으로 퍼짐.',
              '[에테르 해방] 원이 터지고 그 자리에 빛나는 자국이 남음: 놓은 사람은 곧장 안쪽으로 돌아옴.',
              '[금 확인] 자국마다 + 나 × 로 금이 감: 금이 지나지 않는 곳으로 옮김.',
              '[에테르 해방] 금을 따라 폭 6m 가 터짐: 가운데에서 무사.'
            ],
            seq: [
              { s: '네 명 표식', cast: '에테르 해방', by: BB, mv: AEN, face: 0, mk: ['T1', 'T2', 'D3', 'D4'], mkc: PUR },
              { s: '놓기', cast: '에테르 해방', by: BB, face: 0, mk: ['T1', 'T2', 'D3', 'D4'], mkc: PUR },
              { s: '금', mv: MAP(CTR, v => [v[0] * 1.32, v[1] * 1.32]), bm: { [BB]: [0, -42] }, face: 180, mk: [] },
              { s: '+ · × 폭발', cast: '에테르 해방', by: BB, face: 180 }
            ],
            roles: RL(), sw: { 0: '표식이 없는 사람은 가운데 근처에서 기다리면 놓을 자리가 넓어짐.' },
            kp: ['가장자리에 놓고 가운데로'] },

          { h: '잔혹한 비 = 네 번 모여 맞기 → 채워지지 않는 갈증', en: 'Brutal Rain → Insatiable Thirst', cast: '잔혹한 비',
            d: [...C1({ xy: [0, -42] }).slice(0, -1), S(RIM(), { gq: 3 }), ON('H1', STK.H1, 30, 1, 'buf', 1, { c: GRN }), ON('H1', STK.H1, 30, 2, 'buf', 2, { c: GRN })],
            cap: '잔혹한 비 = 한 명에게 반지름 6m 모이는 표식 · 네 번 이어짐(증강 겹수에 따라 뒤에는 다섯 번) → 분쇄 파동 뒤 채워지지 않는 갈증 = 전체 피해 + 둘레의 불길이 사라짐',
            start: 0,
            steps: [
              '[잔혹한 비] 한 명에게 모이는 표식(예시: H1): 보스 뒤에 모두 모임.',
              '[잔혹한 비] 네 번 나눠 맞음: 끝날 때까지 흩어지지 않고 광역 치유를 이어 감.',
              '[채워지지 않는 갈증] 전체 피해: 둘레의 불길이 사라지고 네모 무대로 돌아옴.'
            ],
            seq: [
              { s: '모이기', cast: '잔혹한 비', by: BB, bm: { [BB]: C0 }, mv: STK, face: 0, mk: ['H1'], mkc: GRN },
              { s: '네 번', cast: '잔혹한 비', by: BB, face: 0, hits: { n: 4 }, mk: ['H1'], mkc: GRN },
              { s: '전체', cast: '채워지지 않는 갈증', by: BB, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['네 번 끝까지'] }
        ] },

      { id: 'ar9n3', name: '철퇴', color: FLC,
        wake: '다시 가운데 두 줄만 남음. 큰 톱은 동서로, 차크람은 남북으로 쉬지 않고 지나감.',
        cards: [
          { h: '낙하: 탑 둘에 한 명씩 → 떨어진 철퇴를 빨리 파괴', en: 'Plummet → Barbed Burst', cast: '낙하',
            d: [...N0(), { b: SA, md: '작은', xy: [-75, -49], r: 9, c: SAC }, { b: NM(SA, 1), md: '작은', xy: [75, 50], r: 9, c: SAC, nl: 1 }, { b: CH, xy: [39, -88], r: 8, c: CHC }, { b: NM(CH, 1), xy: [-39, 88], r: 8, c: CHC, nl: 1 }, ...T2W.map(p => ZC(p, 15, 1, 'buf', 1, { c: ORA })), ...T2W.map(p => ZC(p, 15, 2, 'buf', 2, { c: ORA })), ...T2W.map((p, i) => ({ b: NM(FL, i), xy: p, r: 8, c: FLC, sq: 2, gq: 4, out: 'fade', pop: 1, nl: i }))],
            cap: '반지름 3m 탑 둘에 한 명씩 → 철퇴가 떨어져 탑을 밟은 사람이 크게 다침(비면 전체 피해) → 철퇴는 16초 뒤 가시 발사(전체에 큰 피해)를 끝내니 그 전에 파괴 · 이런 탑이 두 번 · 자리는 예시',
            start: 0,
            steps: [
              '[낙하] 탑 둘이 나타남: 북쪽은 T1 · 남쪽은 T2가 밟음(예시).',
              '[낙하] 철퇴가 떨어짐: 탱커가 방어 기술로 받고 철퇴가 그 자리에 남음.',
              '[가시 발사] 철퇴 둘이 긴 시전을 시작함: 가까운 철퇴부터 나눠서 공격 · 톱과 차크람이 지나갈 길은 비움.',
              '[뇌쇄적인 목소리] 철퇴를 부순 뒤 전체 피해: 같은 탑이 한 번 더 나옴.'
            ],
            seq: [
              { s: '탑 둘', cast: '낙하', by: BB, mv: S(HOME, { T1: [23, -74], T2: [-25, 35], D1: [-14, -22], D3: [17, -18], H1: [-7, 32], D4: [8, 40], H2: [22, 32], D2: [21, 14] }), bm: { [BB]: C0 }, face: 0, mk: [] },
              { s: '철퇴', cast: '낙하', by: FL, face: 0, hits: { n: 1, on: ['T1', 'T2'] } },
              { s: '철퇴 공격', cast: '가시 발사', by: FL, mv: { T1: [9, -88], D1: [10, -72], D3: [22, -31], H1: [-22, -28], T2: [-15, 33], D2: [-20, 11], D4: [1, 26], H2: [17, 24] }, bm: { [SA]: [-48, -49], [NM(SA, 1)]: [48, 50], [CH]: [39, 20], [NM(CH, 1)]: [-39, -30] }, face: 0, tg: { T1: FL, D1: FL, D3: FL, H1: FL, T2: NM(FL, 1), D2: NM(FL, 1), D4: NM(FL, 1), H2: NM(FL, 1) } },
              { s: '전체', cast: '뇌쇄적인 목소리', by: BB, bm: { [SA]: [75, -49], [NM(SA, 1)]: [-75, 50], [CH]: [39, 88], [NM(CH, 1)]: [-39, -88] }, face: 0, tint: FLASH }
            ],
            roles: [['북쪽 탑', '방어 기술'], ['남쪽 탑', '방어 기술'], ['광역 치유', ''], ['광역 치유', ''], ['북쪽 철퇴', ''], ['남쪽 철퇴', ''], ['북쪽 철퇴', ''], ['남쪽 철퇴', '']],
            sw: { 0: '파티 찾기에서는 가까운 사람이 한 명씩 → 비우지 않는 것이 먼저.' },
            kp: ['16초 안에 파괴'] },

          { h: '유린: 큰 톱은 동서 · 차크람은 남북으로 왕복', en: 'Gravegrazer', cast: '유린',
            d: [...N0(), ...BACK(3), { b: SA, md: '작은', xy: [75, -49], r: 9, c: SAC, gq: 3, out: 'fade' }, { b: NM(SA, 1), md: '작은', xy: [-75, 50], r: 9, c: SAC, gq: 3, out: 'fade', nl: 1 }, { b: CH, xy: [39, 88], r: 8, c: CHC, gq: 3, out: 'fade' }, { b: NM(CH, 1), xy: [-39, -88], r: 8, c: CHC, gq: 3, out: 'fade', nl: 1 }, BQ([-100, -49], [100, -49], 25, 1, 'warn', 2), BQ([-100, 50], [100, 50], 25, 1, 'warn', 2), BQ([39, -100], [39, 100], 25, 2, 'warn', 3), BQ([-39, -100], [-39, 100], 25, 2, 'warn', 3)],
            cap: '큰 톱 둘 = 동서로 왕복(그림: 북쪽 줄 · 남쪽 줄) · 차크람 둘 = 남북으로 돌아다님 → 닿으면 물리 피해 + 절상(15초 지속 피해) · 마지막은 가학적인 웃음으로 무대가 원래대로',
            start: 0,
            steps: [
              '[유린] 큰 톱은 양옆에서 들어와 가로로 지나감: 톱과 톱 사이 줄에 섬.',
              '[유린] 차크람은 위아래로 돌아다님: 양 끝줄을 비우고 가운데 두 줄에서 공격.',
              '[가학적인 웃음] 전체 피해와 함께 톱과 차크람이 사라짐: 네모 무대로 돌아옴.'
            ],
            seq: [
              { s: '큰 톱 길', cast: '유린', by: SA, mv: GO(R8, [[-12, -20], [12, -20], [-13, 24], [13, 24], [-20, 6], [20, 6], [-24, -14], [24, -14]]), bm: { [SA]: [-30, -49], [NM(SA, 1)]: [30, 50] }, face: 0, mk: [] },
              { s: '차크람 길', cast: '유린', by: CH, bm: { [SA]: [-75, -49], [NM(SA, 1)]: [75, 50], [CH]: [39, -60], [NM(CH, 1)]: [-39, 60] }, face: 0 },
              { s: '무대 복구', cast: '가학적인 웃음', by: BB, face: 0, tint: FLASH }
            ],
            roles: RL(), kp: ['닿으면 절상 15초'] }
        ] },

      { id: 'ar9n4', name: '강화 · 반복', color: TBC,
        wake: '두 번째 생명력 갈취 뒤로 반달차기와 과격성이 더 넓어짐. 여기부터 끝날 때까지 되풀이.',
        cards: [
          { h: '강화 반달차기: 보스 몸까지 덮음 → 옆구리 밖으로', en: 'Half Moon (Empowered)', cast: '반달차기',
            d: [...D0({ md: '큰' }), HALF('E', 1, 'warn', 1, 1), HALF('E', 2, 'bad', 2, 1), HALF('W', 3, 'bad', 3, 1)],
            cap: '생명력 갈취 두 번째 뒤 = 절반 + 보스 몸이 있는 가운데 줄까지 터짐 → 보스의 표적 원 옆 바깥까지 완전히 나감 → 바로 반대쪽 옆으로 멀리 이동',
            start: 0,
            steps: [
              '[반달차기] 구체가 동쪽으로 감(예시): 서쪽 옆구리에서 보스 표적 원 밖까지 나감.',
              '[반달차기] 동쪽 절반과 보스 몸이 있는 가운데까지 터짐: 표적 원 밖이라 무사.',
              '[반달차기] 반대쪽도 똑같이 넓게 터짐: 보스를 가로질러 동쪽 표적 원 밖으로.'
            ],
            seq: [
              { s: '구체 동쪽', cast: '반달차기', by: BB, mv: WB, form: { [BB]: '큰차기우' }, face: 0, mk: [] },
              { s: '동쪽 + 가운데', cast: '반달차기', by: BB, form: { [BB]: '큰차기우' }, face: 0 },
              { s: '서쪽 + 가운데', cast: '반달차기', by: BB, mv: EB, form: { [BB]: '큰차기좌' }, face: 0 }
            ],
            roles: RL(), sw: { 2: '옮길 거리가 약 8m 로 늘어남 → 첫 폭발 소리와 함께 바로 달리기.' },
            kp: ['표적 원 밖까지'] },

          { h: '강화 과격성: 반지름 15m → 두 탱커는 모서리로', en: 'Hardcore (Empowered)', cast: '과격성',
            d: [...D0({ md: '큰' }), ON('T1', [-66, -66], 75, 1, 'warn', 1, { ok: ['T1'], c: TBC, clip: 1 }), ON('T2', [66, -66], 75, 1, 'warn', 1, { ok: ['T2'], c: TBC, clip: 1 }), ON('T1', [-66, -66], 75, 2, 'bad', 2, { ok: ['T1'], c: TBC, clip: 1 }), ON('T2', [66, -66], 75, 2, 'bad', 2, { ok: ['T2'], c: TBC, clip: 1 })],
            cap: '과격성의 원이 반지름 15m 로 커짐 → T1은 북서 모서리 · T2는 북동 모서리, 나머지는 보스 남쪽',
            start: 0,
            steps: [
              '[과격성] 아주 큰 원이 두 탱커에게 생김: 저마다 북쪽 두 모서리 가까이로 멀어짐.',
              '[과격성] 반지름 15m 폭발: 나머지는 보스 남쪽에서 무사 · 두 탱커를 바로 회복.'
            ],
            seq: [
              { s: '모서리로', cast: '과격성', by: BB, mv: S(HOME, { T1: [-66, -66], T2: [66, -66], D1: [-16, 24], D2: [16, 24], H1: [-24, 40], H2: [24, 40], D3: [-8, 44], D4: [8, 44] }), form: { [BB]: '큰' }, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '큰 폭발', cast: '과격성', by: BB, form: { [BB]: '큰' }, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서 모서리', '방어 기술'], ['북동 모서리', '방어 기술'], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 = 북쪽 모서리'] },

          { h: '파멸적 최후 → 요염한 짓밟기 + 분쇄 파동 동시에', en: 'Finale Fatale → Vamp Stomp + Pulping Pulse', cast: '요염한 짓밟기',
            d: [...C1({ md: '큰' }), ...BATS(1, [3, 4, 5]), ZC(C0, 50, 1, 'warn'), ZC(C0, 50, 2, 'bad'), ...PUL([[-72, -38], [70, 30], [24, -78], [-30, 82]], 1, 'warn'), ...PUL([[-72, -38], [70, 30], [24, -78], [-30, 82]], 2), WAVE(RI, 3), WAVE(RM, 4), WAVE(RO, 5), ...BLT(BI2, 2, 'warn'), ...BLT(BI2, 3), ...PUL([[82, -36], [-82, 36]], 2, 'warn'), ...PUL([[82, -36], [-82, 36]], 3), ...BLT(BM2, 3, 'warn'), ...BLT(BM2, 4), ...PUL([[-26, 4], [40, 30]], 3, 'warn'), ...PUL([[-26, 4], [40, 30]], 4), ...BLT(BO2, 4, 'warn'), ...BLT(BO2, 5)],
            cap: '둥근 무대에서 박쥐 폭발과 붉은 원이 함께 나옴 → 박쥐 순서(안쪽 → 가운데 → 바깥)를 먼저 지키고 붉은 원은 한 걸음씩 비킴 · 붉은 원 자리는 예시 · 이 뒤로 강화 반달차기 → 잔혹한 비 다섯 번 → 갈증 → 과격성 → 따가운 고음 → 목소리 → 다시 파멸적 최후',
            start: 0,
            steps: [
              '[요염한 짓밟기] 가운데 큰 원 · 박쥐 · 붉은 원이 함께 나타남: 10m 밖의 붉은 원 없는 자리로.',
              '[분쇄 파동] 가운데와 붉은 원이 터지고 박쥐가 90도 돎: 안쪽 박쥐가 멈춘 북 · 남을 피함.',
              '[공진파] 안쪽 두 마리와 다음 붉은 원이 터짐: 동쪽과 서쪽에서 무사.',
              '[공진파] 가운데 세 마리가 터짐: 안쪽으로 들어가되 붉은 원 자리는 비워 둠.',
              '[공진파] 바깥 다섯 마리가 터짐: 보스 곁에 모인 채 무사.'
            ],
            seq: [
              { s: '빈자리', cast: '요염한 짓밟기', by: BB, mv: GO(R8, [[-58, 4], [54, -10], [-71, 8], [68, -14], [-59, -9], [62, -27], [-66, 24], [50, -26]]), form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '첫 원 + 회전', cast: '분쇄 파동', by: BB, bm: SPIN(), form: { [BB]: '큰' }, face: 0 },
              { s: '안쪽 둘', cast: '공진파', by: BT, mv: GO(R8, [[-58, -4], [58, 4], [-70, -4], [70, 4], [-58, -16], [58, 16], [-72, -18], [72, 18]]), form: { [BB]: '큰' }, face: 0 },
              { s: '가운데 셋', cast: '공진파', by: NM(BT, 2), mv: GO(R8, [[-11, -27], [12, -27], [-14, -42], [27, 0], [19, -12], [9, 20], [-3, 23], [15, -42]]), form: { [BB]: '큰' }, face: 0 },
              { s: '바깥 다섯', cast: '공진파', by: NM(BT, 5), form: { [BB]: '큰' }, face: 0 }
            ],
            roles: RL(), sw: { 3: '파동이 지나간 안쪽은 박쥐가 없어 안전 → 붉은 원만 보고 움직임.' },
            kp: ['박쥐 먼저 · 원은 그다음'] }
        ] }
    ])),
    GL: [
      ['반달차기', '어느 쪽이 위험해?', '구체와 다리가 간 쪽 · 바로 뒤에 반대쪽.'],
      ['공진파', '박쥐는 어디서 터져?', '처음 자리에서 90도 돈 곳.'],
      ['톱날 돌출', '어느 줄이 먼저야?', '하얗게 빛나는 날 앞.'],
      ['에테르 해방', '금은 뭐야?', '+ 나 × 방향으로 곧 터진다는 표시.'],
      ['낙하', '탑이 비면?', '전체 피해 · 철퇴도 그대로 남음.']
    ],
    EV: [
      ['ar9n0', 10, '뇌쇄적인 목소리', 'aoe', null, 0, 2], ['ar9n0', 50, '과격성', 'tb', 'T1', 3, 2],
      ['ar9n1', 64, '가학적인 웃음', 'aoe', null, 0, 2], ['ar9n1', 108, '따가운 고음', 'stack', null, 2, 4], ['ar9n1', 300, '가학적인 웃음', 'aoe', null, 3, 4],
      ['ar9n2', 314, '생명력 갈취', 'aoe', null, 0, 1], ['ar9n2', 333, '파멸적 최후', 'aoe', null, 0, 2], ['ar9n2', 379, '잔혹한 비 ×4', 'stack', null, 2, 2], ['ar9n2', 393, '채워지지 않는 갈증', 'aoe', null, 2, 3],
      ['ar9n3', 406, '가학적인 웃음', 'aoe', null, null, 0], ['ar9n3', 419, '낙하', 'tb', 'T1', 0, 2], ['ar9n3', 428, '뇌쇄적인 목소리', 'aoe', null, 0, 4], ['ar9n3', 437, '낙하', 'tb', 'T1', null, 0], ['ar9n3', 448, '뇌쇄적인 목소리', 'aoe', null, null, 0], ['ar9n3', 463, '가학적인 웃음', 'aoe', null, 1, 3],
      ['ar9n4', 477, '생명력 갈취', 'aoe', null, null, 0], ['ar9n4', 502, '과격성(큼)', 'tb', 'T1', 1, 2], ['ar9n4', 516, '파멸적 최후', 'aoe', null, null, 0], ['ar9n4', 553, '잔혹한 비 ×5', 'stack', null, null, 0], ['ar9n4', 568, '채워지지 않는 갈증', 'aoe', null, null, 0], ['ar9n4', 577, '과격성(큼)', 'tb', 'T1', null, 0], ['ar9n4', 586, '따가운 고음', 'stack', null, null, 0], ['ar9n4', 597, '뇌쇄적인 목소리', 'aoe', null, null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '헤비급 1(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1068 아르카디아 선수권: 헤비급 1 · 뱀프 파탈(BNpcName 14300) · 파탈 톱(14301 · 14499) · 파탈 철퇴(14302) · 파탈 차크람(14500) · 파탈 박쥐(14501) · 뇌쇄적인 목소리(B361) · 반달차기(B352~B359 180도) · 요염한 짓밟기(B34B 10m) · 공진파(B34D 8m) · 과격성(B35B 6m · B35C 15m) · 가학적인 웃음(B334) · 전진(B335 10×20m) · 톱날 돌출(B336 · B337 · B338 폭 5m) · 쓰라린 저음(B363 5m) · 따가운 고음(B365 5m) · 생명력 갈취(B33F) · 파멸적 최후(B342 · B343) · 분쇄 파동(B346 5m) · 에테르 해방(B348 6m · B349 폭 6m 십자) · 잔혹한 비(B360 6m) · 채워지지 않는 갈증(B345) · 유린(B339 · B33A) · 낙하(B33B 3m) · 대충격(B33C) · 가시 발사(B33D 16초 시전).'
      + ' 자료: 영문 위키(설명 · 순서) · 공개 타임라인(cactbot r9n) · 공개 모듈(M09N: 무대 크기 · 박쥐가 90도 도는 것 · 비 횟수 = 증강 겹수 + 3).'
      + ' 확인 못 함: 박쥐 · 큰 톱 · 차크람 · 탑의 자리(그림은 영웅의 한국 시트 그림과 같은 자리) · 톱 둘째 구간의 남은 시간(부수는 속도에 따라 달라져 300초 뒤 시각은 타임라인 기준) · 분쇄 파동과 에테르 해방 자리(무작위 → 예시).'
      + ' 그림만 다르게: 에테르 해방 십자가 터질 때 보스는 가운데에 있지만 모인 사람을 가려서 조금 북쪽에 그림.'
  });

  /* =========================== 영웅 =========================== */
  const BP1 = GO(R8, [[-57, 12], [57, 12], [-78, 75], [78, 75], [-41, 45], [41, 45], [-77, -76], [77, -76]]);
  const BPR = S(BP1, { H1: [-64, 66], H2: [64, 66], D3: [-64, -66], D4: [64, -66] }); // 둥근 무대(반지름 20m) 안쪽으로 당긴 자리
  const BP2 = { T1: [-31, 0], T2: [31, 0] }, BP3 = { T1: [-8, -20], T2: [8, -20], D1: [-37, 37], D2: [37, 37] };
  const BP4 = { D1: [-12, 20], D2: [12, 20] }, BP5 = { D3: [-56, -56], D4: [56, -56], H1: [-56, 56], H2: [56, 56] }, BP6 = { D3: [-22, -10], D4: [22, -10], H1: [-24, 10], H2: [24, 10] };
  // 좁은 무대 자리: 가운데 두 줄(둘째 · 셋째) / 바깥 두 줄 / 첫째 · 셋째 / 둘째 · 넷째
  const MIDL = GO(R8, [[-15, 10], [15, 10], [-7, 34], [7, 34], [-6, 18], [6, 18], [-16, 26], [16, 26]]);
  const OUTL = GO(R8, [[-37, -10], [37, -10], [-43, -34], [43, -34], [-37, -22], [37, -22], [-31, -36], [31, -36]]);
  const A13 = GO(R8, [[-43, 10], [7, 10], [-43, 40], [18, 40], [-32, 18], [18, 18], [-32, 32], [7, 32]]), A24 = GO(R8, [[-18, 60], [32, 60], [-18, 90], [43, 90], [-7, 70], [43, 70], [-7, 82], [32, 82]]);
  const LE = GO(R8, [[-44, 57], [-32, 57], [-44, 68], [-32, 68], [-44, 79], [-32, 79], [-44, 90], [-32, 90]]), RE = MAP(LE, v => [-v[0], v[1]]);
  // 에테르 해방: 징 위에 놓기(T1 A · D4 2 · H2 B · D2 3 · T2 C · D1 4 · H1 D · D3 1) · 순서 예시 = T1·D2 → T2·D4 → H1·D1 → H2·D3
  const AEP = { T1: P(MA.A, 93), D4: P(MA[2], 93), H2: P(MA.B, 93), D2: P(MA[3], 93), T2: P(MA.C, 93), D1: P(MA[4], 93), H1: P(MA.D, 93), D3: P(MA[1], 93) };
  const PAIR = [['T1', 'D2'], ['T2', 'D4'], ['H1', 'D1'], ['H2', 'D3']];
  const NS = [[-7, -30], [7, -30], [0, -44], [-7, 30], [7, 30], [0, 44]];
  const CONE4 = (i, sq, k, gq) => [0, 180].map(a => CN(C0, a + 45 * i, 45, sq, k, gq));
  const CRS2 = (i, w, sq, k, gq, o) => PAIR[i].flatMap((r, j) => CRX(AEP[r], (i + j) % 2, w, sq, k, gq).map(z => S(z, o || {})));
  // 헬 인 어 셀
  const HC1 = { T1: P(0, 58), H1: P(90, 59), D1: P(134, 63), D3: P(225, 63) }, HS1 = { T2: P(296, 27), H2: P(48, 26), D2: [-6, 27], D4: [6, 27] };
  const HC2 = { T2: P(45, 64), H2: P(180, 58), D2: P(270, 57), D4: P(315, 64) }, HS2 = { T1: P(112, 28), H1: P(225, 26), D1: [6, -27], D3: [-6, -27] };
  const CAGE = (m, sq, gq) => Object.values(m).map((p, i) => ({ b: NM(CE, i), xy: p, r: 8, c: CEC, sq, gq, out: 'fade', pop: 1, nl: i ? 1 : 0 }));
  const TOW = (L, r, sq, gq, c = ORA) => [...(gq > sq ? L.map(p => ZC(p, r, sq, 'buf', gq - 1, { c })) : []), ...L.map(p => ZC(p, r, gq, 'buf', gq, { c }))];
  const AMP = (a, n) => GO(n, [P(a - 16, 28), P(a + 16, 28), P(a - 10, 41), P(a + 10, 41)]);
  // 박쥐 데스매치
  const DM = { T1: [-8, -52], D1: [8, -52], H1: [-9, -68], D3: [9, -68], T2: [8, 52], D2: [-8, 52], H2: [9, 68], D4: [-9, 68] };
  const RAY = (a, n) => GO(n, [P(a, 20.5), P(a, 30.5), P(a, 40.5), P(a, 50.5)]);
  const EIGHT = (odd, sq, k = 'bad', gq) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => CN(C0, 45 * i + (odd ? 22.5 : 0), 30, sq, k, gq));
  const BAT2 = (f, o = {}) => [{ b: BT, xy: [0, -60], r: 9, c: BTC, ...o }, { b: NM(BT, 1), xy: [0, 60], r: 9, c: BTC, nl: 1, ...o }];
  const FLY = (a, da) => ({ [BT]: [P(a + da * 0.5, 60), P(a + da, 60)], [NM(BT, 1)]: [P(a + 180 + da * 0.5, 60), P(a + 180 + da, 60)] });
  const TIE = (N, S0, sq, gq) => [...N.map(r => TE(r, BT, DM[r], [0, -60], sq, gq, '#ff5a70')), ...S0.map(r => TE(r, NM(BT, 1), DM[r], [0, 60], sq, gq, '#ff5a70'))];
  const NARROW = y => GO(['T', 'D', 'H', 'R'], [[-6, y], [6, y], [-17, y], [17, y]]);
  const TOOL = () => [{ b: SA, md: '작은', xy: [-75, -49], r: 9, c: SAC }, { b: NM(SA, 1), md: '작은', xy: [75, 50], r: 9, c: SAC, nl: 1 }, { b: CH, xy: [39, -90], r: 8, c: CHC }, { b: NM(CH, 1), xy: [-39, 90], r: 8, c: CHC, nl: 1 }];

  H.add({
    key: 'arhs1', raid: '아르카디아 선수권: 헤비급(영웅) 1', en: ['aac heavyweight m1 (savage)', 'm9s', 'r9s'], names: ['아르카디아 선수권: 헤비급(영웅) 1', '헤비급 영웅 1층'], lv: 100,
    BC: { [BB]: BBC, [SA]: SAC, [CH]: CHC, [FL]: FLC, [ND]: NDC, [CE]: CEC, [BT]: BTC },
    ov: { title: '한눈에 보는 헤비급(영웅) 1', one: '뱀프 파탈. 실수할수록 보스가 강해지는 레이드',
      lines: ['**공진파** = 탱커 → 근딜 → 원딜 · 힐러', '**파탈 톱** = 구체 반대쪽 + 빛 없는 줄', '**에테르 해방** = 내 징에 놓고 가운데로', '**헬 인 어 셀** = 홀수조 먼저 · 짝수조는 음파', '**박쥐 데스매치** = 방금 터진 칸으로'],
      wipe: '톱을 못 부숨 · 빈 탑 · 약 10분 5초 격노',
      text: '한 변 40m 네모 무대. 과격성 · 공진파 · 잔혹한 비 → 파탈 톱 파괴 → 둥근 무대의 에테르 해방 → 철퇴 · 지팡이 파괴 → 헬 인 어 셀 두 번 → 박쥐 데스매치 → 강화된 기술 → 격노. 보스가 에테르 증강 여덟 겹이면 반달차기와 과격성이 커짐.',
      flow: [['개전', '과격성 · 공진파', '터지는 순서', BBC], ['톱', '반달차기 + 톱날', '빛과 구체', SAC], ['에테르', '에테르 해방', '징 → 가운데', PUR], ['철퇴', '낙하 · 지팡이', '북 · 남 나누기', FLC], ['감옥', '헬 인 어 셀', '홀수조 → 짝수조', CEC], ['박쥐', '데스매치', '따라 돌기', BTC], ['격노', '강화 기술', '모서리 · 표적 원 밖', TBC]] },
    PH: LINK(FIX([
      { id: 'ar9s0', name: '개전', color: BBC,
        wake: '장판에 맞으면 주는 피해 감소가 붙고 보스의 에테르 증강이 한 겹 쌓임 → 여덟 겹이면 반달차기 · 과격성이 커짐.',
        cards: [
          { h: '준비 · 추천 징 · 뇌쇄적인 목소리 = 전체 피해', en: 'Waymarks · Killer Voice', cast: '뇌쇄적인 목소리',
            d: [...D0()],
            cap: '한 변 40m 네모 무대(10m 칸 4×4) · 밖은 낭떠러지 · 추천 징 = 가운데에서 19m, 북북서 A 부터 시계 방향으로 A · 2 · B · 3 · C · 4 · D · 1(에테르 해방 자리) · 홀수조 = T1 · H1 · D1 · D3 / 짝수조 = T2 · H2 · D2 · D4',
            start: HOME,
            steps: [
              '[추천 징] 무대 가장자리 여덟 곳: T1 A · D4 2 · H2 B · D2 3 · T2 C · D1 4 · H1 D · D3 1.',
              '[뇌쇄적인 목소리] 가운데로 돌아와 전체 피해를 받음: 두 탱커는 처음부터 태세를 켬.'
            ],
            seq: [
              { s: '징 · 자리', mv: AEP, tg: TGT(BB), face: 0 },
              { s: '전체', cast: '뇌쇄적인 목소리', by: BB, mv: HOME, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['A', '경감'], ['C', '경감'], ['D', '광역 치유'], ['B', '광역 치유'], ['4', ''], ['3', ''], ['1', ''], ['2', '']],
            kp: ['실수 = 보스 증강'] },

          { h: '과격성 = 적개심 1 · 2위에게 원형 강공격', en: 'Hardcore', cast: '과격성',
            d: [...D0(), ON('T1', TBP.T1, 30, 1, 'warn', 1, { ok: ['T1'], c: TBC }), ON('T2', TBP.T2, 30, 1, 'warn', 1, { ok: ['T2'], c: TBC }), ON('T1', TBP.T1, 30, 2, 'bad', 2, { ok: ['T1'], c: TBC }), ON('T2', TBP.T2, 30, 2, 'bad', 2, { ok: ['T2'], c: TBC })],
            cap: '적개심 1 · 2위에게 저마다 반지름 6m · 장판 예고가 보이지 않음 → T1 북서(11시) · T2 북동(1시), 나머지는 보스 뒤쪽',
            start: 0,
            steps: [
              '[과격성] 예고 없는 원이 적개심 1 · 2위를 노림: T1은 북서 · T2는 북동 · 나머지는 남쪽.',
              '[과격성] 반지름 6m 가 두 개 터짐: 두 탱커가 겹치지 않은 채 방어 기술로 버팀.'
            ],
            seq: [
              { s: '갈라지기', cast: '과격성', by: BB, mv: TBP, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '폭발', cast: '과격성', by: BB, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서쪽', '방어 기술'], ['북동쪽', '방어 기술'], ['두 탱커 회복', '보호막'], ['두 탱커 회복', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['T1 11시 · T2 1시'] },

          { h: '요염한 짓밟기 → 공진파: 탱커 → 근딜 → 원딜 · 힐러', en: 'Vamp Stomp → Blast Beat (Curse of the Bombpyre)', cast: '요염한 짓밟기',
            d: [...D0(), ...BATS(1, [3, 5, 7]), ZC(C0, 50, 1, 'warn'), ZC(C0, 50, 2, 'bad'), WAVE(31, 3), WAVE(52, 4), WAVE(RM, 5), WAVE(79, 6), WAVE(RO, 7), ...BLT(BI2, 2, 'warn'), ...BLT(BI2, 3), ...BLT(BM2, 4, 'warn'), ...BLT(BM2, 5), ...BLT(BO2, 6, 'warn'), ...BLT(BO2, 7), ...['T1', 'T2'].map(r => ON(r, BP2[r], 40, 3, 'bad', 3, { ok: [r], c: ORA })), ...['D1', 'D2'].map(r => ON(r, BP3[r], 40, 4, 'bad', 4, { ok: [r], c: ORA })), ...['H1', 'H2', 'D3', 'D4'].map(r => ON(r, BP5[r], 40, 6, 'bad', 6, { ok: [r], c: ORA }))],
            cap: '모두에게 폭탄 박쥐 디버프 → 가운데에서 퍼지는 파동에 닿으면 사람도 박쥐도 반지름 8m 폭발(맞으면 2초 동안 마법 피해 증가) → 탱커 → 근딜 → 원딜 · 힐러 순서로 닿고, 닿은 사람은 바로 가운데로 · 박쥐는 짓밟기 뒤 90도 돈 자리에서 터짐 · 도는 방향은 예시',
            start: 0,
            steps: [
              '[요염한 짓밟기] 가운데 큰 원과 박쥐 열 마리: 탱커는 안쪽 박쥐 뒤 · 근딜은 남쪽 대각 · 원딜과 힐러는 네 모서리.',
              '[요염한 짓밟기] 가운데가 터지고 박쥐가 90도 돎: 탱커는 원 끝에서 기다림.',
              '[공진파] 탱커가 안으로 들어가 먼저 파동에 닿음: 안쪽 박쥐와 두 탱커가 폭발.',
              '[공진파] 근딜이 가운데 칸 모서리에서 닿음: 탱커는 터진 뒤 바로 가운데로 옮겨 있음.',
              '[공진파] 가운데 박쥐 셋이 폭발: 근딜은 가운데로 · 원딜과 힐러는 모서리에서 기다림.',
              '[공진파] 원딜과 힐러가 대각에서 닿아 폭발: 네 명이 서로 멀리 떨어진 채.',
              '[공진파] 바깥 박쥐 다섯이 폭발: 여덟 모두 보스 곁에서 무사.'
            ],
            seq: [
              { s: '처음 자리', cast: '요염한 짓밟기', by: BB, mv: BP1, face: 0, mk: [] },
              { s: '짓밟기 + 회전', cast: '요염한 짓밟기', by: BB, bm: SPIN(), face: 0 },
              { s: '탱커', cast: '공진파', by: BT, mv: BP2, face: 0, mk: ['T1', 'T2'], mkc: ORA },
              { s: '근딜', cast: '공진파', by: 'D1', mv: BP3, face: 0, mk: ['D1', 'D2'], mkc: ORA },
              { s: '가운데 박쥐', cast: '공진파', by: NM(BT, 2), mv: BP4, face: 0, mk: [] },
              { s: '원딜 · 힐러', cast: '공진파', by: 'H1', mv: BP5, face: 0, mk: ['H1', 'H2', 'D3', 'D4'], mkc: ORA },
              { s: '바깥 박쥐', cast: '공진파', by: NM(BT, 5), mv: BP6, face: 0, mk: [] }
            ],
            roles: [['서쪽 → 첫 번째', ''], ['동쪽 → 첫 번째', ''], ['남서 모서리', ''], ['남동 모서리', ''], ['남서 → 두 번째', ''], ['남동 → 두 번째', ''], ['북서 모서리', ''], ['북동 모서리', '']],
            sw: { 3: '근딜이 돌진기로 들어가면 폭발이 안쪽에서 터져 탱커를 침 → 걸어서 닿기.' },
            kp: ['탱 → 근 → 원 · 힐'] },

          { h: '잔혹한 비 = 세 번 모여 맞기', en: 'Brutal Rain ×3', cast: '잔혹한 비',
            d: [...D0(), ON('H1', STK.H1, 30, 1, 'buf', 1, { c: GRN }), ON('H1', STK.H1, 30, 2, 'buf', 2, { c: GRN })],
            cap: '힐러 한 명에게 반지름 6m 모이는 표식 · 보스의 증강이 없으면 세 번(뒤로 갈수록 네 번 → 다섯 번) → 공진파가 끝나자마자 보스 아래로 모임',
            start: 0,
            steps: [
              '[잔혹한 비] 힐러 한 명에게 표식(예시: H1): 여덟이 바로 보스 아래로 모임.',
              '[잔혹한 비] 세 번 나눠 맞음: 끝날 때까지 뭉친 채 광역 치유.'
            ],
            seq: [
              { s: '모이기', cast: '잔혹한 비', by: BB, mv: STK, face: 0, mk: ['H1'], mkc: GRN },
              { s: '세 번', cast: '잔혹한 비', by: BB, face: 0, hits: { n: 3 }, mk: ['H1'], mkc: GRN }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', '보호막'], ['', '견제'], ['', '견제'], ['', '경감'], ['', '경감']],
            kp: ['3번 → 4번 → 5번'] }
        ] },

      { id: 'ar9s1', name: '파탈 톱', color: SAC,
        wake: '톱이 네 번째 전진을 끝내기 전(약 2분 10초)까지 부숴야 함. 반달차기는 톱이 부서져도 끝까지 나옴.',
        cards: [
          { h: '가학적인 웃음 = 양옆이 사라짐 → 첫 전진', en: 'Sadistic Screech → Dead Wake', cast: '가학적인 웃음',
            d: [...D0(), BQ([-75, -100], [-75, 100], 50, 1, 'warn'), BQ([75, -100], [75, 100], 50, 1, 'warn'), BQ([-75, -100], [-75, 100], 50, 2, 'bad', 9), BQ([75, -100], [75, 100], 50, 2, 'bad', 9), SAW(-1, '', { sq: 3, pop: 1 }), ROW(0, 3, 'warn'), ROW(0, 4, 'bad')],
            cap: '전체 피해와 함께 서쪽 · 동쪽 끝줄이 사라져 폭 20m 만 남음 → 보스가 무대 옆으로 나가고 북쪽에 파탈 톱이 나타남 → 전진 = 한 칸(10m)씩 덮고 맞으면 즉사',
            start: 0,
            steps: [
              '[가학적인 웃음] 양 끝줄이 붉게 빛남: 가운데 두 줄로 들어옴.',
              '[가학적인 웃음] 전체 피해와 함께 양 끝줄이 사라짐: 바로 회복.',
              '[파탈 톱] 보스가 서쪽 무대 밖으로 날아가고 북쪽에 톱이 나타남: 북쪽 첫 칸을 비움.',
              '[전진] 톱이 첫 칸을 덮음: 남은 세 칸에서 톱을 공격하며 보스를 바라봄.'
            ],
            seq: [
              { s: '가운데로', cast: '가학적인 웃음', by: BB, mv: HOME, face: 0, mk: [] },
              { s: '전체 + 붕괴', cast: '가학적인 웃음', by: BB, face: 0, tint: FLASH },
              { s: '톱 등장', bm: { [BB]: { to: [-76, 0], leap: 1 } }, mv: MIDL, uface: { [BB]: 90 } },
              { s: '첫 전진', cast: '전진', by: SA, bm: { [SA]: [0, -75] }, uface: { [BB]: 90 }, tg: TGT(SA) }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['가운데 두 줄만'] },

          { h: '첫 번째: 서쪽의 보스 + 바깥 두 줄 빛 → 안쪽 · 남쪽으로', en: 'Half Moon + Coffinfiller (1)', cast: '톱날 돌출',
            d: [...N0({ xy: [-76, 0], uf: 90 }), ...BURN(1), SAW(0, '빛14'), ...TEETH(0, [1, 4], 1, 'warn'), HALFY(0, 1, 1, 'warn'), ...TEETH(0, [1, 4], 2), HALFY(0, 1, 2, 'bad'), ...TEETH(0, [2, 3], 3, 'warn'), HALFY(0, 0, 3, 'warn'), ...TEETH(0, [2, 3], 4), HALFY(0, 0, 4, 'bad')],
            cap: '보스가 무대 옆에서 구체를 차 북쪽 · 남쪽 절반을 차례로 공격 + 톱날 네 줄이 둘씩 차례로 → 「구체 반대쪽」과 「빛나지 않는 줄」이 겹치는 곳 → 3초 뒤 정반대 자리 · 그림은 구체 북쪽 · 바깥 두 줄 빛 예시',
            start: 0,
            steps: [
              '[톱날 돌출] 첫째 · 넷째 날이 빛나고 구체는 북쪽(예시): 가운데 두 줄의 남쪽으로.',
              '[반달차기] 북쪽 절반과 바깥 두 줄이 터짐: 가운데 줄 남쪽에서 무사.',
              '[자리 바꾸기] 남은 것은 남쪽 절반과 안쪽 두 줄: 홀수조는 서쪽 끝줄 · 짝수조는 동쪽 끝줄 북쪽으로 달려감.',
              '[반달차기] 남쪽 절반과 안쪽 두 줄이 터짐: 바깥 두 줄 북쪽에서 무사.'
            ],
            seq: [
              { s: '둘 다 확인', cast: '톱날 돌출', by: SA, mv: MIDL, form: { [BB]: '차기좌' }, uface: { [BB]: 90 }, mk: [] },
              { s: '북쪽 + 바깥 줄', cast: '반달차기', by: BB, form: { [BB]: '차기좌' }, uface: { [BB]: 90 }, tg: TGT(SA) },
              { s: '바깥 · 북쪽', mv: OUTL, form: { [SA]: '빛23', [BB]: '차기우' }, uface: { [BB]: 90 } },
              { s: '남쪽 + 안쪽 줄', cast: '반달차기', by: BB, form: { [SA]: '빛23', [BB]: '차기우' }, uface: { [BB]: 90 }, tg: TGT(SA) }
            ],
            roles: [['서쪽 끝줄', ''], ['동쪽 끝줄', ''], ['서쪽 끝줄', ''], ['동쪽 끝줄', ''], ['서쪽 끝줄', ''], ['동쪽 끝줄', ''], ['서쪽 끝줄', ''], ['동쪽 끝줄', '']],
            sw: { 0: '톱이 멀어지는 남쪽 안전지대는 근접 공격이 닿지 않음 → 탱커와 근딜은 원거리 기술 준비.' },
            kp: ['구체 반대 + 빛 없는 줄'] },

          { h: '두 번째: 전진 뒤 동쪽의 보스 · 하나 건너 두 줄씩', en: 'Dead Wake → Half Moon + Coffinfiller (2)', cast: '톱날 돌출',
            d: [...N0({ xy: [-76, 0], uf: 90 }), ...BURN(1), SAW(0), ROW(1, 1, 'warn'), ROW(1, 2, 'bad', 9), ...TEETH(1, [2, 4], 3, 'warn'), HALFY(50, 0, 3, 'warn'), ...TEETH(1, [2, 4], 4), HALFY(50, 0, 4, 'bad'), ...TEETH(1, [1, 3], 5), HALFY(50, 1, 5, 'bad')],
            cap: '톱이 둘째 칸을 덮어 두 칸만 남음 → 보스는 반대쪽(동쪽)에서 남은 두 칸의 가운데를 기준으로 북쪽 · 남쪽 절반 공격 → 읽는 법은 첫 번째와 같음 · 그림은 구체 남쪽 · 둘째 · 넷째 빛 예시',
            start: 0,
            steps: [
              '[전진] 톱 바로 앞 칸이 빛남: 남쪽 두 칸으로 물러남.',
              '[전진] 톱이 둘째 칸을 덮음: 보스는 동쪽 무대 밖으로 옮겨 감.',
              '[톱날 돌출] 둘째 · 넷째 날이 빛나고 구체는 남쪽(예시): 셋째 칸의 첫째 · 셋째 줄로.',
              '[반달차기] 남쪽 칸과 빛나던 두 줄이 터짐: 북쪽 칸에서 무사.',
              '[반달차기] 북쪽 칸과 나머지 두 줄이 터짐: 남쪽 칸의 둘째 · 넷째 줄로 대각선 이동.'
            ],
            seq: [
              { s: '물러나기', cast: '전진', by: SA, mv: SLIDE(MIDL, 4), uface: { [BB]: 90 }, mk: [] },
              { s: '둘째 칸', cast: '전진', by: SA, bm: { [SA]: [0, -25], [BB]: { to: [76, 50], leap: 1 } }, uface: { [BB]: 270 } },
              { s: '둘 다 확인', cast: '톱날 돌출', by: SA, mv: A13, form: { [SA]: '빛24', [BB]: '차기좌' }, uface: { [BB]: 270 } },
              { s: '남쪽 + 두 줄', cast: '반달차기', by: BB, form: { [SA]: '빛24', [BB]: '차기좌' }, uface: { [BB]: 270 }, tg: TGT(SA) },
              { s: '북쪽 + 두 줄', cast: '반달차기', by: BB, mv: A24, form: { [SA]: '빛13', [BB]: '차기우' }, uface: { [BB]: 270 }, tg: TGT(SA) }
            ],
            roles: RL(), sw: { 4: '옆 줄이면서 아래 칸이니 대각선으로 한 번에 움직이면 늦지 않음.' },
            kp: ['대각선 한 걸음'] },

          { h: '세 번째: 마지막 한 칸 · 보스는 남쪽 · 두 세트 뒤 톱 파괴', en: 'Dead Wake → Half Moon + Coffinfiller (3) → Enrage', cast: '톱날 돌출',
            d: [...N0({ xy: [76, 50], uf: 270 }), ...BURN(2), SAW(1), ROW(2, 1, 'bad', 9), ...TEETH(2, [2, 4], 2, 'warn'), HALF('E', 2, 'warn', 2, 0, 92), ...TEETH(2, [2, 4], 3), HALF('E', 3, 'bad', 3, 0, 92), ...TEETH(2, [1, 3], 4), HALF('W', 4, 'bad', 4, 0, 92)],
            cap: '한 칸만 남고 보스가 남쪽 끝에서 서쪽 · 동쪽 절반을 공격 → 네 줄 중 한 줄만 안전 · 이런 세트가 두 번(약 1분 50초 · 2분) → 네 번째 전진이 끝나면 전멸이니 약 2분 10초 전에 톱 파괴',
            start: 0,
            steps: [
              '[전진] 톱이 셋째 칸까지 덮음: 미리 남쪽 마지막 칸으로 내려와 있음.',
              '[톱날 돌출] 보스가 남쪽 끝에 서고 구체는 동쪽 · 둘째 · 넷째 날이 빛남(예시): 첫째 줄로.',
              '[반달차기] 동쪽 절반과 빛나던 두 줄이 터짐: 서쪽 끝줄에서 무사.',
              '[반달차기] 서쪽 절반과 나머지 두 줄이 터짐: 반대쪽 끝줄로 달려감.',
              '[파탈 톱] 한 세트를 더 피하는 동안 모든 공격을 톱에: 부순 뒤에도 남은 반달차기는 그대로 나옴.'
            ],
            seq: [
              { s: '셋째 칸', cast: '전진', by: SA, mv: GO(R8, [[-18, 60], [18, 60], [-30, 72], [30, 72], [-8, 66], [8, 66], [-20, 74], [20, 74]]), bm: { [SA]: [0, 25] }, uface: { [BB]: 270 }, mk: [] },
              { s: '한 줄 찾기', cast: '톱날 돌출', by: SA, mv: LE, bm: { [BB]: { to: [0, 92], leap: 1 } }, form: { [SA]: '빛24', [BB]: '차기우' }, uface: { [BB]: 0 } },
              { s: '동쪽 + 두 줄', cast: '반달차기', by: BB, form: { [SA]: '빛24', [BB]: '차기우' }, uface: { [BB]: 0 }, tg: TGT(SA) },
              { s: '서쪽 + 두 줄', cast: '반달차기', by: BB, mv: RE, form: { [SA]: '빛13', [BB]: '차기좌' }, uface: { [BB]: 0 }, tg: TGT(SA) },
              { s: '톱 파괴', mv: GO(R8, [[-14, 62], [14, 62], [-26, 80], [26, 80], [-28, 64], [28, 64], [-40, 72], [40, 72]]), uface: { [BB]: 0 }, tg: TGT(SA) }
            ],
            roles: RL(), sw: { 3: '끝에서 끝으로 15m 를 갈 때도 있음 → 첫 폭발과 함께 바로 출발.' },
            kp: ['2분 10초 전 파괴'] }
        ] },

      { id: 'ar9s2', name: '에테르 해방', color: PUR,
        wake: '생명력 갈취 = 증강 네 겹. 실수로 쌓인 겹까지 여덟이면 이때부터 기술이 커짐.',
        cards: [
          { h: '갈취 → 파멸적 최후 → 분쇄 파동', en: 'Crowd Kill → Finale Fatale → Pulping Pulse', cast: '파멸적 최후',
            d: [...D0({ xy: [0, 92] }), RIM(2), ...PUL(PU6, 3, 'warn'), ...PUL(PU6, 4)],
            cap: '가학적인 웃음으로 네모 무대가 돌아온 뒤 → 생명력 갈취 = 전체 피해 + 에테르 증강 네 겹 → 파멸적 최후 = 전체 피해 + 반지름 20m 원 밖이 위험 구역 → 분쇄 파동 = 반지름 5m 원 여섯 개 · 자리는 무작위',
            start: 0,
            steps: [
              '[생명력 갈취] 전체 피해: 경감을 켜고 받은 뒤 광역 치유 · 보스가 증강을 네 겹 얻음.',
              '[파멸적 최후] 약 19초 뒤 다시 전체 피해: 둘레가 불길로 바뀌니 둥근 안쪽에 섬.',
              '[분쇄 파동] 바닥에 붉은 원 여섯 개: 원이 없는 빈자리로 옮김.',
              '[분쇄 파동] 원이 한꺼번에 터짐: 끝나면 바로 에테르 해방 자리를 준비.'
            ],
            seq: [
              { s: '갈취', cast: '생명력 갈취', by: BB, bm: { [BB]: { to: C0, leap: 1 } }, mv: HOME, face: 0, tint: FLASH, mk: [] },
              { s: '둥근 무대', cast: '파멸적 최후', by: BB, face: 0, tint: FLASH },
              { s: '빈자리', cast: '분쇄 파동', by: BB, mv: PP6, face: 0 },
              { s: '폭발', cast: '분쇄 파동', by: BB, face: 0 }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', '보호막'], ['', '견제'], ['', '견제'], ['', '경감'], ['', '경감']],
            kp: ['전체 피해 두 번'] },

          { h: '에테르 해방: 부채꼴 네 쌍을 피하며 내 징에 놓기', en: 'Aetherletting (Cones + Puddles)', cast: '에테르 해방',
            d: [...C1(), ...CONE4(0, 1, 'warn'), ...CONE4(0, 2), ...CONE4(1, 2, 'warn'), ...CONE4(1, 3), ...CONE4(2, 3, 'warn'), ...CONE4(2, 4), ...CONE4(3, 4, 'warn'), ...CONE4(3, 5), ...PAIR.flatMap((L, i) => L.map(r => ON(r, AEP[r], 30, i + 3, 'bad', i + 3, { ok: [r], c: PUR, clip: 1 })))],
            cap: '마주 보는 45도 부채꼴 한 쌍씩 네 번 · 시계 또는 반시계 방향으로 돌며 2초마다 터짐 → 방금 터진 곳이 안전 · 동시에 탱커/힐러 한 명 + 딜러 한 명씩 차례로 표식(5초 뒤 반지름 6m) → 자기 징 위에 놓고 가운데로 · 순서는 예시(T1·D2 → T2·D4 → H1·D1 → H2·D3)',
            start: 0,
            steps: [
              '[에테르 해방] 북 · 남 부채꼴부터 시계 방향으로 나타남(예시): 첫 부채꼴 옆 동쪽 · 서쪽에서 대기.',
              '[에테르 해방] 첫 쌍이 터짐: 방금 터진 북 · 남으로 들어가고, 표식을 받은 T1·D2는 자기 징으로.',
              '[에테르 해방] 둘째 쌍과 첫 표식이 함께 터짐: 다음 표식 T2·D4가 징으로 나감.',
              '[에테르 해방] 셋째 쌍과 둘째 표식이 터짐: 놓은 사람은 가운데로 · 다음 H1·D1이 나감.',
              '[에테르 해방] 넷째 쌍과 셋째 표식이 터짐: 마지막 H2·D3이 징으로 나감.',
              '[에테르 해방] 마지막 표식이 터짐: 여덟 자국이 고르게 놓이면 모두 가운데로 모일 준비.'
            ],
            seq: [
              { s: '첫 쌍 확인', cast: '에테르 해방', by: BB, mv: GO(['T1', 'D1', 'H1', 'D3', 'T2', 'D2', 'H2', 'D4'], [[-27, -7], [-27, 7], [-41, -8], [-41, 8], [27, -7], [27, 7], [41, -8], [41, 8]]), face: 0, mk: [] },
              { s: '첫 쌍', cast: '에테르 해방', by: BB, face: 0, mvAfter: 1, mk: ['T1', 'D2'], mkc: PUR },
              { s: '둘째 쌍 + T1·D2', cast: '에테르 해방', by: BB, mv: S({ T1: AEP.T1, D2: AEP.D2 }, GO(['T2', 'D4', 'H1', 'D1', 'H2', 'D3'], [NS[3], NS[1], NS[5], NS[4], NS[2], NS[0]])), face: 0, mk: ['T1', 'D2'], mkc: PUR },
              { s: '셋째 쌍 + T2·D4', cast: '에테르 해방', by: BB, mv: { T2: AEP.T2, D4: AEP.D4, T1: NS[1], D2: NS[3] }, face: 0, mk: ['T2', 'D4'], mkc: PUR },
              { s: '넷째 쌍 + H1·D1', cast: '에테르 해방', by: BB, mv: { H1: AEP.H1, D1: AEP.D1, T2: NS[4], D4: NS[5] }, face: 0, mk: ['H1', 'D1'], mkc: PUR },
              { s: 'H2·D3', cast: '에테르 해방', by: BB, mv: { H2: AEP.H2, D3: AEP.D3, H1: [-28, 14], D1: [-20, 32] }, face: 0, mk: ['H2', 'D3'], mkc: PUR }
            ],
            roles: [['A', ''], ['C', ''], ['D', ''], ['B', ''], ['4', ''], ['3', ''], ['1', ''], ['2', '']],
            sw: { 2: '원끼리 겹치면 + · × 가 바로 터짐 → 징 위에 정확히.', 4: '다음 표식 차례가 아니면 보스 곁에서 계속 공격.' },
            kp: ['내 징에 놓기', '방금 터진 곳이 안전'] },

          { h: '+ · × 폭발: 모두 한가운데', en: 'Aetherletting (Crosses)', cast: '에테르 해방',
            d: [...C1(), ...[0, 1, 2, 3].flatMap(i => CRS2(i, 4, 1, 'shade', i < 2 ? 1 : 2, { c: '#ff5a90' })), ...CRS2(0, 50, 2), ...CRS2(1, 50, 2), ...CRS2(2, 50, 3), ...CRS2(3, 50, 3)],
            cap: '여덟 자국이 놓인 순서대로 폭 10m 의 + 또는 × 로 터짐(약 14초 뒤부터 2초 간격) → 징에 정확히 놓았다면 한가운데 반지름 2m 는 어떤 모양이 와도 안전 · + 와 × 는 무작위',
            start: 0,
            steps: [
              '[금 확인] 자국마다 + 나 × 로 금이 뻗음: 모양을 외우지 말고 모두 한가운데로.',
              '[에테르 해방] 먼저 놓은 네 곳이 터짐: 한가운데에서 움직이지 않음.',
              '[에테르 해방] 나중에 놓은 네 곳이 터짐: 끝까지 그대로 있다가 과격성 자리로.'
            ],
            seq: [
              { s: '한가운데로', cast: '에테르 해방', by: BB, bm: { [BB]: [0, -38] }, mv: CTR, face: 180, mk: [] },
              { s: '첫 네 곳', cast: '에테르 해방', by: BB, face: 180 },
              { s: '다음 네 곳', cast: '에테르 해방', by: BB, face: 180 }
            ],
            roles: RL(), sw: { 0: '징에서 벗어나 놓은 사람이 있으면 가운데도 덮일 수 있음 → 그때만 금을 보고 비킴.' },
            kp: ['가운데 반지름 2m'] },

          { h: '반달차기 두 번 → 잔혹한 비 네 번 → 갈증', en: 'Half Moon → Brutal Rain ×4 → Insatiable Thirst', cast: '반달차기',
            d: [...C1({ xy: [0, -38] }).slice(0, -1), S(RIM(), { gq: 5 }), HALF('E', 1, 'warn'), HALF('E', 2, 'bad'), HALF('W', 3, 'bad'), ON('H1', STK.H1, 30, 4, 'buf', 4, { c: GRN })],
            cap: '에테르 해방 뒤 과격성 → 분쇄 파동 → 요염한 짓밟기 · 공진파가 같은 자리로 한 번 더 → 반달차기 = 구체 간 쪽 절반 → 3초 뒤 반대쪽 → 잔혹한 비 네 번 → 갈증 = 전체 피해 + 네모 무대로',
            start: 0,
            steps: [
              '[반달차기] 앞의 기술들을 똑같이 되풀이한 뒤 구체가 동쪽으로 감(예시): 서쪽 옆에 붙음.',
              '[반달차기] 동쪽 절반이 터짐: 보스 가운데 줄 바로 옆에서 기다림.',
              '[반달차기] 서쪽 절반이 터짐: 방금 터진 동쪽으로 건너감.',
              '[잔혹한 비] 이번에는 네 번: 보스 아래로 모여 공생기를 써서 버팀.',
              '[채워지지 않는 갈증] 바로 전체 피해가 이어짐: 회복을 멈추지 않음 · 둘레의 불길은 사라짐.'
            ],
            seq: [
              { s: '구체 동쪽', cast: '반달차기', by: BB, bm: { [BB]: C0 }, mv: WH, form: { [BB]: '차기우' }, face: 0, mk: [] },
              { s: '동쪽 절반', cast: '반달차기', by: BB, form: { [BB]: '차기우' }, face: 0 },
              { s: '서쪽 절반', cast: '반달차기', by: BB, mv: EH, form: { [BB]: '차기좌' }, face: 0 },
              { s: '네 번', cast: '잔혹한 비', by: BB, mv: STK, face: 0, hits: { n: 4 }, mk: ['H1'], mkc: GRN },
              { s: '갈증', cast: '채워지지 않는 갈증', by: BB, face: 0, tint: FLASH, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', '보호막'], ['', '견제'], ['', '견제'], ['', '경감'], ['', '경감']],
            kp: ['비 네 번 + 전체'] }
        ] },

      { id: 'ar9s3', name: '철퇴', color: FLC,
        wake: '톱 · 차크람에 닿거나 전기 장판을 밟으면 15초 지속 피해. 사이마다 전체 피해가 있어 겹치면 위험.',
        cards: [
          { h: '가학적인 웃음 → 유린: 톱은 동서 · 차크람은 고리로', en: 'Sadistic Screech → Gravegrazer', cast: '유린',
            d: [...D0(), BQ([-75, -100], [-75, 100], 50, 1, 'warn'), BQ([75, -100], [75, 100], 50, 1, 'warn'), BQ([-75, -100], [-75, 100], 50, 2, 'bad', 9), BQ([75, -100], [75, 100], 50, 2, 'bad', 9), ...TOOL().map(o => S(o, { sq: 2, pop: 1 })), AW([-46, -49], [46, -49], 3, 3, YEL), AW([46, 50], [-46, 50], 3, 3, YEL), AW([39, -80], [39, 84], 4, 4, CHC), AW([-39, 80], [-39, -84], 4, 4, CHC)],
            cap: '전체 피해 + 무대가 다시 가운데 두 줄 → 큰 톱 둘 = 북쪽 줄 · 남쪽 줄을 동서로 왕복 · 차크람 둘 = 무대를 반씩 나눠 바깥줄과 안쪽 줄을 도는 긴 고리 · 닿으면 절상(15초 지속 피해) · 홀수조 북쪽 · 짝수조 남쪽 담당',
            start: 0,
            steps: [
              '[가학적인 웃음] 양 끝줄이 빛남: 가운데 두 줄로 들어옴.',
              '[가학적인 웃음] 전체 피해와 함께 끝줄이 사라지고 톱과 차크람이 나타남: 홀수조 북쪽 · 짝수조 남쪽.',
              '[유린] 큰 톱은 옆에서 들어와 가로로 지나감: 톱이 지나는 줄을 비켜섬.',
              '[유린] 차크람은 바깥줄로 가서 안쪽 줄로 돌아옴: 지나간 뒤쪽으로 움직임.'
            ],
            seq: [
              { s: '가운데로', cast: '가학적인 웃음', by: BB, mv: HOME, face: 0, mk: [] },
              { s: '톱 · 차크람', cast: '가학적인 웃음', by: BB, mv: { T1: [-10, -30], D1: [-24, -20], H1: [-20, -76], D3: [14, -76], T2: [10, 30], D2: [24, 20], H2: [20, 76], D4: [-14, 76] }, face: 0, tint: FLASH },
              { s: '큰 톱', cast: '유린', by: SA, bm: { [SA]: [0, -49], [NM(SA, 1)]: [0, 50] }, mv: { T1: [-8, -26], D1: [-24, -14] , T2: [8, 26], D2: [24, 14] }, face: 0 },
              { s: '차크람', cast: '유린', by: CH, bm: { [SA]: [75, -49], [NM(SA, 1)]: [-75, 50], [CH]: [39, 40], [NM(CH, 1)]: [-39, -40] }, face: 0 }
            ],
            roles: [['북쪽', '경감'], ['남쪽', '경감'], ['북쪽', ''], ['남쪽', ''], ['북쪽', ''], ['남쪽', ''], ['북쪽', ''], ['남쪽', '']],
            kp: ['홀수조 북 · 짝수조 남'] },

          { h: '낙하 첫 번째: 탱커 탑 둘 + 검은 원 → 철퇴 · 지팡이', en: 'Plummet (1) → Fatal Flail · Deadly Doornail', cast: '낙하',
            d: [...N0(), ...TOOL().map((o, i) => S(o, { xy: [[75, -49], [-75, 50], [39, 40], [-39, -40]][i] })), ...TOW(T2W, 15, 1, 2), ZC([26, 25], 15, 1, 'warn', 1), ZC([26, 25], 15, 2, 'bad', 2, { c: PUR }), ZC([26, 25], 22, 3, 'bad', 5, { c: PUR }), ...T2W.map((p, i) => ({ b: NM(FL, i), xy: p, r: 8, c: FLC, sq: 2, gq: 5, out: 'fade', pop: 1, nl: i })), { b: ND, xy: [26, 25], r: 8, c: NDC, sq: 2, gq: 5, out: 'fade', pop: 1 }],
            cap: '북쪽 · 남쪽에 탑 하나씩(반지름 3m · 탱커용 큰 피해) → 비면 전체 피해 + 지속 피해 → 탑 자리에 철퇴(16초 뒤 가시 발사) · 검은 원 자리에 지팡이(전기 장판이 점점 커짐, 철퇴에 닿으면 바로 폭발) → 탱커 · 근딜은 철퇴, 힐러 · 원딜은 지팡이',
            start: 0,
            steps: [
              '[낙하] 탑 둘과 검은 원이 나타남: T1이 북쪽 탑 · T2가 남쪽 탑, 나머지는 검은 원 밖으로.',
              '[낙하] 철퇴가 떨어져 탱커가 크게 다침: 생존기로 받음 · 검은 원에는 지팡이가 꽂힘.',
              '[파탈 지팡이] 전기 장판이 점점 넓어짐: 힐러와 원딜은 지팡이 · 탱커와 근딜은 자기 철퇴를 공격.',
              '[뇌쇄적인 목소리] 부수는 도중 전체 피해: 톱에 닿은 사람부터 회복.',
              '[가시 발사] 16초 안에 철퇴 둘과 지팡이를 모두 부숨: 다음 탑 자리로 이동.'
            ],
            seq: [
              { s: '탑 둘', cast: '낙하', by: BB, mv: { T1: [23, -74], D1: [22, -16], D3: [-20, -26], H1: [-25, -6], T2: [-25, 35], D2: [-10, 16], H2: [-5, 33], D4: [8, 38] }, face: 0, mk: [] },
              { s: '철퇴 · 지팡이', cast: '낙하', by: FL, face: 0, hits: { n: 1, on: ['T1', 'T2'] } },
              { s: '나눠 공격', cast: '가시 발사', by: FL, mv: { T1: [9, -88], D1: [10, -72], T2: [-21, 9], D2: [-14, 32], H1: [-14, -26], D3: [18, -20], H2: [-6, 18], D4: [0, 32] }, face: 0, tg: { T1: FL, D1: FL, T2: NM(FL, 1), D2: NM(FL, 1), H1: ND, H2: ND, D3: ND, D4: ND } },
              { s: '전체', cast: '뇌쇄적인 목소리', by: BB, bm: { [SA]: [44, -49], [NM(SA, 1)]: [-58, 50], [CH]: [39, -30], [NM(CH, 1)]: [-39, 88] }, face: 0, tint: FLASH, tg: { T1: FL, D1: FL, T2: NM(FL, 1), D2: NM(FL, 1), H1: ND, H2: ND, D3: ND, D4: ND } },
              { s: '모두 파괴', mv: { T1: [12, -70], D1: [20, -12], T2: [2, 34], D2: [-12, 22], H1: [-22, -20], D3: [14, -28], H2: [-22, 8], D4: [-12, 36] }, bm: { [SA]: [75, -49], [NM(SA, 1)]: [-80, 50], [CH]: [39, 0] }, face: 0, tg: TGT(BB) }
            ],
            roles: [['북쪽 탑', '생존기'], ['남쪽 탑', '생존기'], ['지팡이', ''], ['지팡이', ''], ['북쪽 철퇴', ''], ['남쪽 철퇴', ''], ['지팡이', ''], ['지팡이', '']],
            sw: { 2: '지팡이를 먼저 부수면 장판이 커지지 않아 철퇴가 편해짐.' },
            kp: ['탱·근 철퇴 · 힐·원 지팡이'] },

          { h: '낙하 두 번째 · 세 번째: 자리만 바뀌어 되풀이', en: 'Plummet (2) (3)', cast: '낙하',
            d: [...N0(), ...TOOL().map((o, i) => S(o, { xy: [[75, -49], [-80, 50], [39, 0], [-39, 88]][i], gq: 5, out: 'fade' })), ...BACK(5), ...TOW(T3W, 15, 1, 2), ZC([-25, -23], 15, 1, 'warn', 1), ZC([-25, -23], 15, 2, 'bad', 2, { c: PUR }), ...T3W.map((p, i) => ({ b: NM(FL, i), xy: p, r: 8, c: FLC, sq: 2, gq: 3, out: 'fade', pop: 1, nl: i })), { b: ND, xy: [-25, -23], r: 8, c: NDC, sq: 2, gq: 3, out: 'fade', pop: 1 }, ...TOW(T4W, 15, 3, 4, '#ffc030'), ZC([26, -78], 15, 3, 'warn', 3), ZC([26, -78], 15, 4, 'bad', 4, { c: PUR }), ...T4W.map((p, i) => ({ b: NM(FL, i + 2), xy: p, r: 8, c: FLC, sq: 4, gq: 5, out: 'fade', pop: 1, nl: 1 })), { b: NM(ND, 1), xy: [26, -78], r: 8, c: NDC, sq: 4, gq: 5, out: 'fade', pop: 1, nl: 1 }],
            cap: '약 18초마다 한 번씩 모두 세 번 · 자리는 무작위(그림은 시트 예시) → 북쪽 탑 T1 · 남쪽 탑 T2와 나눠 공격하는 규칙은 그대로 · 마지막에 생명 9단계(원딜 리미트)를 겨누는 파티도 있음 · 가학적인 웃음(약 5분 57초)까지 지팡이가 남으면 큰 피해',
            start: 0,
            steps: [
              '[낙하] 두 번째 탑 둘과 검은 원: T1이 북쪽에 가까운 탑 · T2가 남쪽 탑.',
              '[낙하] 철퇴와 지팡이가 떨어짐: 앞과 같이 나눠 공격 · 사이에 전체 피해가 한 번.',
              '[낙하] 세 번째 탑 둘과 검은 원: 부순 뒤 바로 다음 자리로 옮김.',
              '[낙하] 마지막 철퇴와 지팡이: 탱커는 남은 생존기로 받고 세 개를 한꺼번에 노림.',
              '[가학적인 웃음] 시전이 끝나기 전에 모두 부숨: 전체 피해 뒤 네모 무대로 돌아옴.'
            ],
            seq: [
              { s: '두 번째 탑', cast: '낙하', by: BB, mv: { T1: [24, -36], T2: [24, 70], D1: [19, -7], H1: [-25, 0], D3: [-6, -34], D2: [8, 76], H2: [-19, 15], D4: [-4, 27] }, face: 0, mk: [] },
              { s: '나눠 공격', cast: '낙하', by: FL, bm: { [SA]: [68, -49], [NM(SA, 1)]: [-52, 50], [CH]: [39, 46], [NM(CH, 1)]: [-39, 40] }, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, tg: { T1: FL, D1: FL, T2: NM(FL, 1), D2: NM(FL, 1), H1: ND, H2: ND, D3: ND, D4: ND } },
              { s: '세 번째 탑', cast: '낙하', by: BB, mv: { T1: [-24, -70], T2: [-24, 34], D1: [-7, -74], H1: [-16, -27], D3: [16, -30], D2: [-6, 26], H2: [22, 2], D4: [12, 24] }, bm: { [SA]: [75, -49], [NM(SA, 1)]: [-78, 50], [CH]: [39, 88], [NM(CH, 1)]: [-39, 0] }, face: 0, tg: TGT(BB) },
              { s: '나눠 공격', cast: '낙하', by: NM(FL, 2), mv: { H2: [23, -8], D4: [23, -46] }, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, tg: { T1: NM(FL, 2), D1: NM(FL, 2), T2: NM(FL, 3), D2: NM(FL, 3), H1: NM(ND, 1), H2: NM(ND, 1), D3: NM(ND, 1), D4: NM(ND, 1) } },
              { s: '전체 + 복구', cast: '가학적인 웃음', by: BB, mv: HOME, face: 0, tint: FLASH, tg: TGT(BB) }
            ],
            roles: [['북쪽 탑', '생존기'], ['남쪽 탑', '생존기'], ['지팡이', ''], ['지팡이', ''], ['북쪽 철퇴', ''], ['남쪽 철퇴', ''], ['지팡이', ''], ['지팡이', '']],
            sw: { 3: '한 탱커의 생존기가 비면 무적기를 이때 씀.' },
            kp: ['세 번 · 18초 간격'] }
        ] },

      { id: 'ar9s4', name: '헬 인 어 셀', color: CEC,
        wake: '두 번째 갈취로 증강 여덟 겹 → 이 뒤 반달차기와 과격성은 커진 채 나옴. 감옥은 한 사람이 한 번만 들어갈 수 있음.',
        cards: [
          { h: '갈취 → 파멸적 최후 → 분쇄 파동 여덟 개', en: 'Crowd Kill → Finale Fatale → Pulping Pulse ×8', cast: '파멸적 최후',
            d: [...D0({ md: '큰' }), RIM(2), ...PUL(PU8, 3, 'warn'), ...PUL(PU8, 4)],
            cap: '생명력 갈취 = 증강이 여덟 겹이 되어 보스가 강해짐 → 파멸적 최후 = 전체 피해 + 둥근 무대 → 분쇄 파동 = 붉은 원이 여덟 개로 늘어남 · 바로 감옥 탑이 이어짐',
            start: 0,
            steps: [
              '[생명력 갈취] 전체 피해: 보스의 구체와 날개가 커지고 증강 여덟 겹이 됨.',
              '[파멸적 최후] 다시 전체 피해: 둥근 안쪽으로 들어와 있음.',
              '[분쇄 파동] 붉은 원 여덟 개: 되도록 보스 곁의 빈자리로 옮김.',
              '[분쇄 파동] 원이 터짐: 끝나자마자 북쪽을 보며 탑을 찾음.'
            ],
            seq: [
              { s: '갈취', cast: '생명력 갈취', by: BB, mv: HOME, form: { [BB]: '큰' }, face: 0, tint: FLASH, mk: [] },
              { s: '둥근 무대', cast: '파멸적 최후', by: BB, form: { [BB]: '큰' }, face: 0, tint: FLASH },
              { s: '빈자리', cast: '분쇄 파동', by: BB, mv: PP8, form: { [BB]: '큰' }, face: 0 },
              { s: '폭발', cast: '분쇄 파동', by: BB, form: { [BB]: '큰' }, face: 0 }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', '보호막'], ['', '견제'], ['', '견제'], ['', '경감'], ['', '경감']],
            kp: ['증강 8겹 = 기술 확대'] },

          { h: '헬 인 어 셀: 홀수조 넷이 탑으로 → 감옥에 갇힘', en: 'Hell in a Cell → Bloody Bondage (Odd)', cast: '헬 인 어 셀',
            d: [...C1({ md: '큰' }), ...TOW(Object.values(HC1), 20, 1, 2), ...CAGE(HC1, 2, 9)],
            cap: '여덟 방향 중 네 곳에 1인 탑 → 홀수조가 북쪽부터 시계 방향으로 탱커 → 힐러 → 근딜 → 원딜 → 밟은 사람은 감옥에 갇히고 가운데의 파탈 감옥을 부숴야 나옴(갇힌 사람만 때릴 수 있음) · 비면 전체 피해 + 지속 피해 · 짝수조는 넓은 빈틈에서 시계 방향 탱커 → 힐러 → 딜러',
            start: 0,
            steps: [
              '[헬 인 어 셀] 탑 네 개가 나타남: 홀수조가 북쪽부터 시계 방향으로 T1 → H1 → D1 → D3.',
              '[피의 결박] 탑이 감옥으로 바뀜: 들어간 네 명은 자기 감옥을 공격 · 짝수조는 탑 사이 빈틈에 섬.',
              '[핏빛 채찍질] 갇힌 동안 피해가 계속됨: 약 24초 안에 감옥을 부숴야 살아 나옴.'
            ],
            seq: [
              { s: '홀수조 탑', cast: '헬 인 어 셀', by: BB, mv: S(HC1, HS1), form: { [BB]: '큰' }, face: 0, mk: ODD, mkc: ORA },
              { s: '감옥', cast: '피의 결박', by: BB, form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '감옥 공격', cast: '핏빛 채찍질', by: CE, form: { [BB]: '큰' }, face: 0, hits: { n: 2, on: ODD }, tg: GO(ODD, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) }
            ],
            roles: [['첫 탑(북쪽)', ''], ['빈틈 첫째', ''], ['둘째 탑', ''], ['빈틈 둘째', ''], ['셋째 탑', ''], ['빈틈 셋째', ''], ['넷째 탑', ''], ['빈틈 셋째', '']],
            sw: { 1: '후유증이 24초 붙어 있는 동안 다른 탑을 밟으면 바로 전투불능.' },
            kp: ['북쪽부터 탱 → 힐 → 근 → 원'] },

          { h: '확산 음파 = 갈라지기 · 집중 음파 = 탱커에게 모이기', en: 'Ultrasonic Spread · Ultrasonic Amp', cast: '확산 음파',
            d: [...C1({ md: '큰' }), ...CAGE(HC1, 0, 9).map(o => { const q = S(o); delete q.sq; return q; }), CN(C0, 296, 100, 2, 'bad', 2, { ok: ['T2'], c: TBC }), CN(C0, 48, 45, 2, 'bad', 2, { ok: ['H2'], c: ORA }), CN(C0, 180, 45, 2, 'bad', 2, { ok: ['D2', 'D4'], c: ORA }), CN(C0, 296, 100, 4, 'buf', 4, { c: GRN })],
            cap: '확산 음파 = 가까운 탱커 · 힐러 · 딜러에게 부채꼴 하나씩(탱커는 약 100도의 아주 센 공격) → 세 방향으로 갈라짐 · 집중 음파 = 한 명에게 넓은 부채꼴 → 넷이 탱커 쪽에 모여 나눠 맞음 · 어느 쪽이 먼저인지는 무작위 · 둘 다 한 번씩',
            start: 0,
            steps: [
              '[확산 음파] 시전 이름을 확인함(예시: 확산 먼저): 탱커 북서 · 힐러 북동 · 딜러 둘 남쪽.',
              '[확산 음파] 부채꼴 셋이 터짐: 탱커는 생존기 필수 · 딜러 둘은 하나를 나눠 받음.',
              '[집중 음파] 다음은 모이기: 힐러와 딜러가 탱커 쪽으로 이동.',
              '[집중 음파] 넓은 부채꼴 하나를 넷이 나눠 맞음: 끝나면 북쪽을 보고 다음 탑 준비.'
            ],
            seq: [
              { s: '세 방향', cast: '확산 음파', by: BB, mv: HS1, form: { [BB]: '큰' }, face: 0, mk: [], tg: GO(ODD, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) },
              { s: '확산', cast: '확산 음파', by: BB, form: { [BB]: '큰' }, face: 296, mk: ['T2', 'H2', 'D2'], mkc: ORA, tg: GO(ODD, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) },
              { s: '탱커 쪽으로', cast: '집중 음파', by: BB, mv: AMP(296, ['T2', 'H2', 'D2', 'D4']), form: { [BB]: '큰' }, face: 296, mk: [], tg: GO(ODD, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) },
              { s: '집중', cast: '집중 음파', by: BB, form: { [BB]: '큰' }, face: 296, mk: ['T2'], mkc: GRN, tg: GO(ODD, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) }
            ],
            roles: [['감옥 공격', ''], ['북서쪽', '생존기'], ['감옥 공격', ''], ['북동쪽', '짝수조 회복'], ['감옥 공격', ''], ['남쪽', ''], ['감옥 공격', ''], ['남쪽', '']],
            sw: { 1: '갇힌 사람 쪽으로 부채꼴이 가지 않게 탑과 탑 사이 넓은 빈틈을 씀.' },
            kp: ['확산 = 셋 · 집중 = 넷'] },

          { h: '교대: 짝수조가 탑으로 · 홀수조가 음파를 받기', en: 'Hell in a Cell (Even) → Ultrasonic', cast: '헬 인 어 셀',
            d: [...C1({ md: '큰' }), ...TOW(Object.values(HC2), 20, 1, 2), ...CAGE(HC2, 2, 5), CN(C0, 112, 100, 3, 'buf', 3, { c: GRN }), CN(C0, 112, 100, 4, 'bad', 4, { ok: ['T1'], c: TBC }), CN(C0, 225, 45, 4, 'bad', 4, { ok: ['H1'], c: ORA }), CN(C0, 0, 45, 4, 'bad', 4, { ok: ['D1', 'D3'], c: ORA })],
            cap: '두 번째 탑 네 개 = 짝수조가 북쪽부터 시계 방향으로 T2 → H2 → D2 → D4 → 홀수조는 가장 넓은 빈틈에 T1, 이어 시계 방향으로 H1 → D1 · D3 → 확산 음파와 집중 음파를 한 번씩(순서는 무작위 · 그림은 집중 먼저)',
            start: 0,
            steps: [
              '[헬 인 어 셀] 새 탑 네 개: 짝수조가 북쪽부터 시계 방향으로 T2 → H2 → D2 → D4.',
              '[피의 결박] 짝수조가 갇힘: 홀수조는 넓은 빈틈부터 T1 · H1 · 딜러 둘로 나눠 섬.',
              '[집중 음파] 이번에는 모이기부터(예시): 홀수조 넷이 T1 쪽에서 나눠 맞음.',
              '[확산 음파] 이어서 갈라지기: 세 방향으로 흩어져 T1은 생존기로 버팀.',
              '[파탈 감옥] 네 감옥이 모두 부서지면 풀려남: 모두 보스 곁으로 모임.'
            ],
            seq: [
              { s: '짝수조 탑', cast: '헬 인 어 셀', by: BB, mv: S(HC2, HS2), form: { [BB]: '큰' }, face: 0, mk: EVE, mkc: ORA },
              { s: '감옥', cast: '피의 결박', by: BB, form: { [BB]: '큰' }, face: 0, mk: [], tg: GO(EVE, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) },
              { s: '집중', cast: '집중 음파', by: BB, mv: AMP(112, ['T1', 'H1', 'D1', 'D3']), form: { [BB]: '큰' }, face: 112, mk: ['T1'], mkc: GRN, tg: GO(EVE, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) },
              { s: '확산', cast: '확산 음파', by: BB, mv: HS2, form: { [BB]: '큰' }, face: 112, mk: ['T1', 'H1', 'D1'], mkc: ORA, tg: GO(EVE, [CE, NM(CE, 1), NM(CE, 2), NM(CE, 3)]) },
              { s: '해방', mv: HOME, form: { [BB]: '큰' }, face: 0, mk: [], tg: TGT(BB) }
            ],
            roles: [['넓은 빈틈', '생존기'], ['첫 탑', ''], ['빈틈 둘째', '홀수조 회복'], ['둘째 탑', ''], ['빈틈 셋째', ''], ['셋째 탑', ''], ['빈틈 셋째', ''], ['넷째 탑', '']],
            sw: { 0: '후유증이 남은 홀수조는 탑을 절대 밟지 않음.' },
            kp: ['짝수조 탑 · 홀수조 음파'] }
        ] },

      { id: 'ar9s5', name: '데스매치', color: BTC,
        wake: '박쥐와 이어진 사슬이 길어지면 피해 + 주는 피해 감소. 박쥐는 부채꼴 다섯 번 동안 반 바퀴를 돎.',
        cards: [
          { h: '분쇄 파동 두 번 → 박쥐 데스매치: 네 명씩 탑', en: 'Pulping Pulse ×2 → Undead Deathmatch', cast: '박쥐 데스매치',
            d: [...C1({ md: '큰' }), ...PUL(PU8, 1), ...PUL(PU8.map(([x, y]) => [-y, x]), 2), ...TOW([[0, -60], [0, 60]], 30, 3, 4), { b: BT, xy: [0, -60], r: 9, c: BTC, sq: 4, pop: 1, look: C0 }, { b: NM(BT, 1), xy: [0, 60], r: 9, c: BTC, sq: 4, pop: 1, look: C0, nl: 1 }, ...TIE(ODD, EVE, 4)],
            cap: '붉은 원 여덟 개가 두 번 → 4인 탑 둘(반지름 6m) = 남북이면 홀수조 북쪽 · 짝수조 남쪽 / 동서면 홀수조 서쪽 · 짝수조 동쪽 → 터진 자리에서 박쥐가 나와 밟은 네 명과 사슬로 이어짐',
            start: 0,
            steps: [
              '[분쇄 파동] 붉은 원 여덟 개가 터짐: 보스 곁과 남쪽 빈자리에서 피함.',
              '[분쇄 파동] 곧바로 한 번 더: 보스 동쪽 · 서쪽 빈자리로 옮겨 피함(자리는 예시).',
              '[박쥐 데스매치] 큰 탑 둘이 북 · 남에 나타남(예시): 홀수조 북쪽 · 짝수조 남쪽.',
              '[피의 결박] 탑이 터지며 박쥐가 나타나 네 명씩 사슬로 이어짐: 박쥐 곁을 떠나지 않음.'
            ],
            seq: [
              { s: '첫 원', cast: '분쇄 파동', by: BB, mv: PP8, form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '둘째 원', cast: '분쇄 파동', by: BB, mv: MAP(PP8, v => [-v[1], v[0]]), form: { [BB]: '큰' }, face: 0 },
              { s: '4인 탑', cast: '박쥐 데스매치', by: BB, mv: DM, form: { [BB]: '큰' }, face: 0 },
              { s: '사슬', cast: '피의 결박', by: BB, form: { [BB]: '큰' }, face: 0 }
            ],
            roles: [['북 / 서', ''], ['남 / 동', ''], ['북 / 서', ''], ['남 / 동', ''], ['북 / 서', ''], ['남 / 동', ''], ['북 / 서', ''], ['남 / 동', '']],
            kp: ['홀수조 북·서 · 짝수조 남·동'] },

          { h: '붉은 생채기: 박쥐를 따라 반 바퀴 → 원형 / 도넛', en: 'Sanguine Scratch → Breakdown Drop · Breakwing Beat', cast: '붉은 생채기',
            d: [...C1({ md: '큰' }), ...BAT2(), ...TIE(ODD, EVE, 1, 5), ...EIGHT(0, 1), ...EIGHT(1, 2), ...EIGHT(0, 3), ...EIGHT(1, 4), ...EIGHT(0, 5), ZC([0, -60], 35, 6, 'bad', 6, { c: PUR }), DN([0, 60], 20, 75, 6, 'bad', 6, { c: PUR })],
            cap: '30도 부채꼴 여덟 갈래가 22.5도씩 엇갈리며 다섯 번(약 2.4초 간격 · 첫 번만 예고) → 방금 터진 칸이 다음 안전지대 · 박쥐가 도는 방향으로 따라감 → 반 바퀴 뒤 파괴 선율(박쥐 둘레 7m 원) · 파괴 박자(박쥐 바로 곁 4m 만 안전) · 그림은 시계 방향 예시',
            start: 0,
            steps: [
              '[붉은 생채기] 첫 여덟 갈래: 박쥐 바로 옆 부채꼴 사이에 네 명이 한 줄로 섬.',
              '[붉은 생채기] 박쥐가 시계 방향으로 돎(예시): 방금 터진 칸으로 한 칸 따라감.',
              '[붉은 생채기] 셋째 갈래: 다시 반 칸 옮겨 터진 자리로.',
              '[붉은 생채기] 넷째 갈래: 박쥐가 멀어지면 한 번에 세 칸까지 옮겨 사슬을 짧게 유지.',
              '[붉은 생채기] 다섯째 갈래: 박쥐 머리 위에 공 또는 고리가 떠 있음 → 내 박쥐의 모양을 확인.',
              '[파괴 선율 · 파괴 박자] 모양대로 피하기: 공 = 보스 표적 원 바로 앞까지 떨어짐 · 고리 = 박쥐 발밑으로 붙음.'
            ],
            seq: [
              { s: '첫째', cast: '붉은 생채기', by: BB, mv: S(RAY(22.5, ODD), RAY(202.5, EVE)), form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '둘째', cast: '붉은 생채기', by: BB, mv: S(RAY(45, ODD), RAY(225, EVE)), bm: FLY(0, 40), form: { [BB]: '큰' }, face: 0 },
              { s: '셋째', cast: '붉은 생채기', by: BB, mv: S(RAY(67.5, ODD), RAY(247.5, EVE)), bm: FLY(40, 40), form: { [BB]: '큰' }, face: 0 },
              { s: '넷째', cast: '붉은 생채기', by: BB, mv: S(RAY(135, ODD), RAY(315, EVE)), bm: FLY(80, 46), form: { [BB]: '큰' }, face: 0 },
              { s: '다섯째', cast: '붉은 생채기', by: BB, mv: S(RAY(157.5, ODD), RAY(337.5, EVE)), bm: FLY(126, 34), form: { [BB]: '큰', [BT]: '고리', [NM(BT, 1)]: '원' }, face: 0 },
              { s: '원 · 도넛', cast: '파괴 선율', by: NM(BT, 1), mv: S(GO(ODD, [[-7, 50], [7, 50], [-7, 70], [7, 70]]), GO(EVE, [[-6, -20.5], [6, -20.5], [-18, -21], [18, -21]])), bm: FLY(160, 20), form: { [BB]: '큰', [BT]: '고리', [NM(BT, 1)]: '원' }, face: 0 }
            ],
            roles: [['북쪽 박쥐', ''], ['남쪽 박쥐', ''], ['북쪽 박쥐', '이동하며 치유'], ['남쪽 박쥐', '이동하며 치유'], ['북쪽 박쥐', ''], ['남쪽 박쥐', ''], ['북쪽 박쥐', ''], ['남쪽 박쥐', '']],
            sw: { 5: '공 쪽 안전지대는 두 장판 사이의 아주 얇은 띠 → 보스 표적 원 선에 딱 붙으면 됨.' },
            kp: ['방금 터진 칸으로', '공 = 멀리 · 고리 = 발밑'] },

          { h: '한 번 더: 같은 방향 또는 반대 방향으로 반 바퀴', en: 'Sanguine Scratch (2)', cast: '붉은 생채기',
            d: [...C1({ md: '큰' }), { b: BT, xy: [0, 60], r: 9, c: BTC }, { b: NM(BT, 1), xy: [0, -60], r: 9, c: BTC, nl: 1 }, ...TIE(ODD, EVE, 1, 5).map(o => S(o, { te: o.te.map(p => [p[0], -p[1]]) })), ...EIGHT(0, 1), ...EIGHT(1, 2), ...EIGHT(0, 3), ...EIGHT(1, 4), ...EIGHT(0, 5), ZC([0, -60], 35, 6, 'bad', 6, { c: PUR }), DN([0, 60], 20, 75, 6, 'bad', 6, { c: PUR })],
            cap: '두 번째 다섯 갈래 → 박쥐가 앞과 같은 방향 또는 반대 방향으로 반 바퀴 더 → 다시 원형 / 도넛 한 번씩 → 끝나면 사슬이 풀리고 잔혹한 비 다섯 번 · 그림은 반시계 방향 예시',
            start: 0,
            steps: [
              '[붉은 생채기] 첫 갈래: 모이자마자 다시 부채꼴 사이로 들어가 박쥐가 움직이는 방향을 봄.',
              '[붉은 생채기] 이번에는 반시계 방향(예시): 방금 터진 칸으로 따라감.',
              '[붉은 생채기] 셋째 갈래: 반 칸씩 계속 옮김.',
              '[붉은 생채기] 넷째 갈래: 박쥐가 멀면 세 칸을 한 번에.',
              '[붉은 생채기] 다섯째 갈래: 머리 위 모양을 다시 확인 · 앞과 다를 수 있음.',
              '[파괴 박자] 홀수조는 북쪽의 공 · 짝수조는 남쪽의 고리(예시): 알맞은 자리로.'
            ],
            seq: [
              { s: '첫째', cast: '붉은 생채기', by: BB, mv: S(RAY(157.5, ODD), RAY(337.5, EVE)), form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '둘째', cast: '붉은 생채기', by: BB, mv: S(RAY(135, ODD), RAY(315, EVE)), bm: FLY(180, -40), form: { [BB]: '큰' }, face: 0 },
              { s: '셋째', cast: '붉은 생채기', by: BB, mv: S(RAY(112.5, ODD), RAY(292.5, EVE)), bm: FLY(140, -40), form: { [BB]: '큰' }, face: 0 },
              { s: '넷째', cast: '붉은 생채기', by: BB, mv: S(RAY(45, ODD), RAY(225, EVE)), bm: FLY(100, -46), form: { [BB]: '큰' }, face: 0 },
              { s: '다섯째', cast: '붉은 생채기', by: BB, mv: S(RAY(22.5, ODD), RAY(202.5, EVE)), bm: FLY(54, -34), form: { [BB]: '큰', [BT]: '원', [NM(BT, 1)]: '고리' }, face: 0 },
              { s: '원 · 도넛', cast: '파괴 박자', by: NM(BT, 1), mv: S(GO(EVE, [[7, 50], [-7, 50], [7, 70], [-7, 70]]), GO(ODD, [[-6, -20.5], [6, -20.5], [-18, -21], [18, -21]])), bm: FLY(20, -20), form: { [BB]: '큰', [BT]: '원', [NM(BT, 1)]: '고리' }, face: 0 }
            ],
            roles: [['북쪽 박쥐', ''], ['남쪽 박쥐', ''], ['북쪽 박쥐', '이동하며 치유'], ['남쪽 박쥐', '이동하며 치유'], ['북쪽 박쥐', ''], ['남쪽 박쥐', ''], ['북쪽 박쥐', ''], ['남쪽 박쥐', '']],
            kp: ['방향 다시 확인'] }
        ] },

      { id: 'ar9s6', name: '강화 · 격노', color: TBC,
        wake: '증강 여덟 겹의 기술이 이어짐. 약 10분 5초의 두 번째 파멸적 최후는 전멸.',
        cards: [
          { h: '잔혹한 비 다섯 번 → 요염한 짓밟기 한 번 더', en: 'Brutal Rain ×5 → Vamp Stomp', cast: '잔혹한 비',
            d: [...C1({ md: '큰' }), ON('H1', STK.H1, 30, 1, 'buf', 1, { c: GRN }), ON('H1', STK.H1, 30, 2, 'buf', 2, { c: GRN }), ...BATS(3, [9, 9, 9]).map(o => S(o)), ZC(C0, 50, 3, 'warn'), ZC(C0, 50, 4, 'bad')],
            cap: '잔혹한 비 = 다섯 번 → 약 13초 뒤 요염한 짓밟기 · 공진파: 개전과 같은 순서(탱커 → 근딜 → 원딜 · 힐러) · 둥근 무대라 원딜과 힐러는 모서리 대신 원 안쪽 끝에 섬',
            start: 0,
            steps: [
              '[잔혹한 비] 힐러 한 명에게 표식(예시: H1): 사슬이 풀리는 대로 보스 아래로 모임.',
              '[잔혹한 비] 다섯 번 나눠 맞음: 경감을 나눠 쓰며 끝까지 뭉침.',
              '[요염한 짓밟기] 개전과 같은 처음 자리로: 탱커 안쪽 박쥐 뒤 · 근딜 남쪽 대각 · 나머지는 네 대각의 둥근 선 안쪽.',
              '[요염한 짓밟기] 가운데가 터지고 박쥐가 돎: 이 뒤 공진파는 탱커 → 근딜 → 원딜 · 힐러 순서 그대로.'
            ],
            seq: [
              { s: '모이기', cast: '잔혹한 비', by: BB, mv: STK, form: { [BB]: '큰' }, face: 0, mk: ['H1'], mkc: GRN },
              { s: '다섯 번', cast: '잔혹한 비', by: BB, form: { [BB]: '큰' }, face: 0, hits: { n: 5 }, mk: ['H1'], mkc: GRN },
              { s: '처음 자리', cast: '요염한 짓밟기', by: BB, mv: BPR, form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '짓밟기 + 회전', cast: '요염한 짓밟기', by: BB, bm: SPIN(), form: { [BB]: '큰' }, face: 0 }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', '보호막'], ['', '견제'], ['', '견제'], ['', '경감'], ['', '경감']],
            kp: ['비 다섯 번'] },

          { h: '강화 반달차기: 보스 몸까지 덮음 → 표적 원 밖으로', en: 'Half Moon (8 Stacks)', cast: '반달차기',
            d: [...C1({ md: '큰' }), HALF('E', 1, 'warn', 1, 1), HALF('E', 2, 'bad', 2, 1), HALF('W', 3, 'bad', 3, 1)],
            cap: '증강 여덟 겹 = 절반에 더해 보스의 표적 원 넓이까지 터짐 → 옆구리에서 표적 원 밖으로 완전히 나감 → 3초 안에 반대쪽 표적 원 밖으로',
            start: 0,
            steps: [
              '[반달차기] 구체가 동쪽으로 감(예시): 서쪽 표적 원 밖으로 나감.',
              '[반달차기] 동쪽 절반과 보스 몸이 있는 가운데까지 터짐: 표적 원 밖에서 무사.',
              '[반달차기] 반대쪽도 넓게 터짐: 보스를 가로질러 동쪽 표적 원 밖으로 달려감.'
            ],
            seq: [
              { s: '구체 동쪽', cast: '반달차기', by: BB, mv: WB, form: { [BB]: '큰차기우' }, face: 0, mk: [] },
              { s: '동쪽 + 가운데', cast: '반달차기', by: BB, form: { [BB]: '큰차기우' }, face: 0 },
              { s: '서쪽 + 가운데', cast: '반달차기', by: BB, mv: EB, form: { [BB]: '큰차기좌' }, face: 0 }
            ],
            roles: RL(), sw: { 2: '이동 거리가 8m 를 넘음 → 이동 기술을 하나 남겨 두면 편함.' },
            kp: ['표적 원 밖 → 밖'] },

          { h: '강화 과격성 → 분쇄 파동 → 붉은 생채기', en: 'Hardcore (8 Stacks) → Pulping Pulse → Sanguine Scratch', cast: '과격성',
            d: [...C1({ md: '큰' }), ON('T1', [-62, -70], 75, 1, 'warn', 1, { ok: ['T1'], c: TBC, clip: 1 }), ON('T2', [62, -70], 75, 1, 'warn', 1, { ok: ['T2'], c: TBC, clip: 1 }), ON('T1', [-62, -70], 75, 2, 'bad', 2, { ok: ['T1'], c: TBC, clip: 1 }), ON('T2', [62, -70], 75, 2, 'bad', 2, { ok: ['T2'], c: TBC, clip: 1 }), ...PUL(PU8, 3, 'warn'), ...PUL(PU8, 4), ...EIGHT(0, 5), ...EIGHT(1, 6)],
            cap: '과격성 = 반지름 15m → T1은 북서(11시) 끝 · T2는 북동(1시) 끝, 나머지는 보스 남쪽 → 분쇄 파동 여덟 개 → 붉은 생채기 다섯 번(박쥐 없이) = 방금 터진 칸으로 반 칸씩',
            start: 0,
            steps: [
              '[과격성] 두 탱커에게 아주 큰 원: T1은 11시 끝 · T2는 1시 끝 · 나머지는 보스 남쪽.',
              '[과격성] 반지름 15m 폭발: 생존기로 버티고 바로 안쪽으로 돌아옴.',
              '[분쇄 파동] 붉은 원 여덟 개: 보스 곁의 빈자리로 옮김(예시).',
              '[분쇄 파동] 원이 터짐: 곧바로 보스의 여덟 갈래를 봄.',
              '[붉은 생채기] 첫 여덟 갈래: 부채꼴 사이에 서서 피함.',
              '[붉은 생채기] 반 칸씩 엇갈려 다섯 번: 방금 터진 칸으로 옮기기를 되풀이.'
            ],
            seq: [
              { s: '11시 · 1시', cast: '과격성', by: BB, mv: S(HOME, { T1: [-62, -70], T2: [62, -70], D1: [-16, 24], D2: [16, 24], H1: [-24, 40], H2: [24, 40], D3: [-8, 44], D4: [8, 44] }), form: { [BB]: '큰' }, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '큰 폭발', cast: '과격성', by: BB, form: { [BB]: '큰' }, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '빈자리', cast: '분쇄 파동', by: BB, mv: PP8, form: { [BB]: '큰' }, face: 0, mk: [] },
              { s: '폭발', cast: '분쇄 파동', by: BB, form: { [BB]: '큰' }, face: 0 },
              { s: '첫 갈래', cast: '붉은 생채기', by: BB, mv: S(RAY(202.5, ODD), RAY(157.5, EVE)), form: { [BB]: '큰' }, face: 0 },
              { s: '엇갈리기', cast: '붉은 생채기', by: BB, mv: S(RAY(225, ODD), RAY(135, EVE)), form: { [BB]: '큰' }, face: 0 }
            ],
            roles: [['11시 끝', '생존기'], ['1시 끝', '생존기'], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 = 무대 끝'] },

          { h: '갈증 → 마지막 갈취 → 파멸적 최후 = 전멸', en: 'Insatiable Thirst → Crowd Kill → Finale Fatale (Enrage)', cast: '파멸적 최후',
            d: [...C1({ md: '큰' }).slice(0, -1), S(RIM(), { gq: 2 })],
            cap: '채워지지 않는 갈증(약 9분 31초) → 생명력 갈취(약 9분 46초) = 에테르 초증강 → 파멸적 최후 10초 시전 → 약 10분 5초 전멸',
            start: 0,
            steps: [
              '[채워지지 않는 갈증] 전체 피해: 경감을 켜고 받고 둘레의 불길이 사라짐.',
              '[생명력 갈취] 보스가 에테르 초증강을 얻음: 전체 피해 뒤 남은 힘을 모두 씀.',
              '[파멸적 최후] 10초 시전이 끝나면 전멸: 그 전에 보스를 쓰러뜨림.'
            ],
            seq: [
              { s: '갈증', cast: '채워지지 않는 갈증', by: BB, mv: HOME, form: { [BB]: '큰' }, face: 0, tint: FLASH, mk: [] },
              { s: '초증강', cast: '생명력 갈취', by: BB, mv: STK, form: { [BB]: '큰' }, face: 0, tint: FLASH, tg: TGT(BB) },
              { s: '격노', cast: '파멸적 최후', by: BB, mv: HOME, form: { [BB]: '큰' }, face: 0, tint: { c: '#ff2040', a: 0.3 }, tg: TGT(BB) }
            ],
            roles: RL(), kp: ['약 10분 5초'] }
        ] }
    ])),
    GL: [
      ['에테르 증강', '왜 조심해?', '장판에 맞을 때마다 한 겹 · 여덟 겹이면 기술이 커짐.'],
      ['공진파', '누가 먼저 닿아?', '탱커 → 근딜 → 원딜 · 힐러.'],
      ['에테르 해방', '어디에 놓아?', '정해진 내 징 위 · 놓고 바로 가운데.'],
      ['헬 인 어 셀', '누가 들어가?', '첫 탑 홀수조 · 다음 탑 짝수조.'],
      ['파괴 선율 / 박자', '어떻게 달라?', '공 = 박쥐에서 멀리 · 고리 = 박쥐 발밑.']
    ],
    EV: [
      ['ar9s0', 10, '뇌쇄적인 목소리', 'aoe', null, 0, 2], ['ar9s0', 21, '과격성', 'tb', 'T1', 1, 2], ['ar9s0', 49, '잔혹한 비 ×3', 'stack', null, 3, 2],
      ['ar9s1', 61, '가학적인 웃음', 'aoe', null, 0, 2], ['ar9s1', 139, '가학적인 웃음', 'aoe', null, null, 0],
      ['ar9s2', 153, '생명력 갈취', 'aoe', null, 0, 1], ['ar9s2', 172, '파멸적 최후', 'aoe', null, 0, 2], ['ar9s2', 221, '과격성', 'tb', 'T1', null, 0], ['ar9s2', 261, '잔혹한 비 ×4', 'stack', null, 3, 4], ['ar9s2', 271, '채워지지 않는 갈증', 'aoe', null, 3, 5],
      ['ar9s3', 284, '가학적인 웃음', 'aoe', null, 0, 2], ['ar9s3', 297, '낙하', 'tb', 'T1', 1, 2], ['ar9s3', 306, '뇌쇄적인 목소리', 'aoe', null, 1, 4], ['ar9s3', 315, '낙하', 'tb', 'T1', 2, 2], ['ar9s3', 324, '뇌쇄적인 목소리', 'aoe', null, null, 0], ['ar9s3', 333, '낙하', 'tb', 'T1', 2, 4], ['ar9s3', 357, '가학적인 웃음', 'aoe', null, 2, 5],
      ['ar9s4', 371, '생명력 갈취', 'aoe', null, 0, 1], ['ar9s4', 390, '파멸적 최후', 'aoe', null, 0, 2], ['ar9s4', 409, '음파 첫 번째', 'tb', 'T2', 2, 2], ['ar9s4', 416, '음파 두 번째', 'stack', null, 2, 4], ['ar9s4', 432, '음파 첫 번째', 'stack', null, 3, 3], ['ar9s4', 439, '음파 두 번째', 'tb', 'T1', 3, 4],
      ['ar9s6', 499, '잔혹한 비 ×5', 'stack', null, 0, 2], ['ar9s6', 539, '과격성(큼)', 'tb', 'T1', 2, 2], ['ar9s6', 571, '채워지지 않는 갈증', 'aoe', null, 3, 1], ['ar9s6', 586, '생명력 갈취', 'aoe', null, 3, 2]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '헤비급(영웅) 1 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1069 아르카디아 선수권: 헤비급(영웅) 1 · 뱀프 파탈(BNpcName 14300) · 파탈 톱(14301 · 14499) · 파탈 철퇴(14302) · 파탈 지팡이(14303 · 한국 시트의 「송전탑」) · 파탈 감옥(14304) · 파탈 차크람(14500) · 파탈 박쥐(14501) · 뇌쇄적인 목소리(B384) · 과격성(B37F 6m · B380 15m) · 요염한 짓밟기(B374 10m) · 공진파(B375 박쥐 · B376 사람 8m) · 잔혹한 비(B383 6m) · 가학적인 웃음(B366) · 전진(B367) · 톱날 돌출(B368 · B369 · B36A 폭 5m) · 반달차기(B377~B37E) · 생명력 갈취(B36D) · 파멸적 최후(B36F · B370 · 전멸 B371) · 분쇄 파동(B373 5m) · 에테르 해방(B391 45도 · B392 6m · B393 폭 10m 십자) · 채워지지 않는 갈증(B372) · 유린(B36B · B36C) · 낙하(B38B 3m) · 감전(B709) · 가시 발사(B38D) · 헬 인 어 셀(B395) · 피의 결박(B396 4m · B3A1 6m) · 핏빛 채찍질(B399~B39B) · 확산 음파(B39E · 탱커 B883) · 집중 음파(B39F) · 박쥐 데스매치(B3A0) · 붉은 생채기(B3A5 · B3A7 30도) · 파괴 선율(B3A8 · B3AA 7m) · 파괴 박자(B3A9 · B3AB 4~15m). 디버프: 에테르 증강(4727) · 에테르 초증강(4728) · 폭탄 박쥐(4729) · 헬 인 어 셀 후유증(4730) · 절상(2942).'
      + ' 자료: 한국 공략 시트(시각 · 자리 그림 · 처리 순서) · 영문 위키(설명) · 공개 타임라인(cactbot r9s) · 공개 모듈(M09S: 크기 · 순서 · 박쥐 이동).'
      + ' 확인 못 함: 확산 · 집중 음파의 정확한 각도(게임 데이터에는 모양만 있음 → 시트 그림에서 잰 약 100도 · 45도) · 전기 장판이 커지는 끝 크기 · 분쇄 파동 · 탑 · 검은 원 자리(무작위 → 시트 그림 예시) · 에테르 해방 표식 순서(무작위 → 예시) · 강화된 과격성의 피해량.'
      + ' 그림만 다르게: + · × 가 터질 때 보스는 가운데에 있지만 모인 사람을 가려서 조금 북쪽에 그림 · 좁은 무대에서 무대 밖 보스는 가장자리에서 5m 떨어진 곳에 그림.'
  });
})();
