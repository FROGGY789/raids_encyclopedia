/* notes-ew-p11.js — 마의 전당 판데모니움: 천옥편 3 + 천옥편(영웅) 3 (테미스)
 * 열쇠 pdn11 · pdns11 · 페이즈 pd11n0~pd11n3 · pd11s0~pd11s5 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 940 · 941 · BNpcName 12388 테미스 · 12389 테미스의 환영 · 12390 입체마법진 · 12391 방향마법진
 *       · Action 81B3~8235 · 86F3~86F4 · 8725~8726 · 8784~8785 · 87B3~87B4 · 87CE~87D4 한글 이름 · 범위 · Status 3553~3556 · 3559)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p11n · p11s) · 공개 모듈(BossmodReborn P11N · P11S 자리 · 크기) · 한국 · 일본 파티 공략 글(자리 · 처리 순서)
 * 지형: 반지름 20m 둥근 바닥(가장자리 빛 벽) → 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 가장자리에서 자름 · 빛 = 노란색 · 어둠 = 보라색 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const TM = '테미스', TMC = '#d8b860', IL = '테미스의 환영', ILC = '#a8a0c0', SP = '입체마법진', CY = '방향마법진';
  const LT = '#f0a030', DK = '#8a4ad8';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffb040';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0];
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const TE = (a, b, pa, pb, sq, gq, c = ORA) => Object.assign({ te: [pa, pb], teP: [a, b], c, sq }, gq ? { gq } : {});
  const S = (...o) => Object.assign({}, ...o);
  const CLK = d => ({ T1: P(0, d), D4: P(45, d), H2: P(90, d), D2: P(135, d), T2: P(180, d), D1: P(225, d), H1: P(270, d), D3: P(315, d) });
  // 장판을 쏘는 물체는 그 장판이 터지는 장면까지 남김(장판은 시전자에서)
  const LAST = v => Array.isArray(v && v[0]) ? v[v.length - 1] : v;
  const HOLD = c => { const n = c.steps.length; c.d.forEach(o => { if (!o || !o.b || !o.gq || o.gq === o.sq || /^사슬 물체/.test(o.b)) return;
    const p = c.seq.slice(0, o.gq).reduce((a, s) => { const v = s.bm && s.bm[o.b]; const q = v && LAST(v.to || v); return Array.isArray(q) ? q : a; }, o.xy); if (!Array.isArray(p)) return;
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; const q = LAST(z.a || z.xy); return !!q && (Math.hypot(q[0] - p[0], q[1] - p[1]) < 14 || (z.z === 'band' && (Math.abs(q[0] - p[0]) < 3 || Math.abs(q[1] - p[1]) < 3))); });
    if (hit) { if (o.gq >= n) { delete o.gq; delete o.out; } else o.gq++; } }); };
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
  const GO = (list, pts) => Object.fromEntries(list.map((r, i) => [r, pts[i]]));

  /* ---- 바닥 · 보스 · 징 ---- */
  const FLOOR = [{ z: 'donut', xy: C0, r1: 97.4, r2: 100.6, k: 'bad', c: '#3a9ae8', env: 1 }, DN(C0, 71.4, 72.6, 0, 'shade', 0, { c: '#c4bcd0' }), DN(C0, 39.4, 40.6, 0, 'shade', 0, { c: '#c4bcd0' })];
  const MKS = [{ m: 'A', xy: P(0, 72) }, { m: '1', xy: P(45, 72) }, { m: 'B', xy: P(90, 72) }, { m: '2', xy: P(135, 72) }, { m: 'C', xy: P(180, 72) }, { m: '3', xy: P(225, 72) }, { m: 'D', xy: P(270, 72) }, { m: '4', xy: P(315, 72) }];
  const D0 = (o = {}) => [...FLOOR, Object.assign({ b: TM, xy: C0, r: 9, c: TMC }, o), ...MKS];
  const RG = (el, sq, gq) => DN(C0, 11.5, 15.5, sq, 'shade', gq, { c: el }); // 보스 둘레 고리: 빛 = 노랑 · 어둠 = 보라
  // 분할: 가운데 줄(폭 16m) → 빛은 26m 로 넓어짐 · 어둠은 양옆 16m 둘 · a = 줄 방향(도)
  const LINE = (a, w, sq, k, gq, o, off = 0) => { const n = [Math.cos(rad(a)) * off, Math.sin(rad(a)) * off]; return BQ(P(a, 112, n), P(a + 180, 112, n), w, sq, k, gq, o); };
  const SIDES = (a, sq, k, gq, o) => [LINE(a, 80, sq, k, gq, o, 80), LINE(a, 80, sq, k, gq, o, -80)];

  /* ---- 공통 자리 ---- */
  const GA = ['T1', 'H1', 'D1', 'D3'], GB = ['T2', 'H2', 'D2', 'D4'];
  const HOME = { T1: [0, -28], T2: [22, -28], D1: [-24, 16], D2: [24, 16], H1: [-34, 44], H2: [34, 44], D3: [-12, 54], D4: [12, 54] };
  const W4 = [[-74, -7], [-87, -7], [-74, 7], [-87, 7]], E4 = [[74, -7], [87, -7], [74, 7], [87, 7]], N4 = [[-7, -74], [-7, -87], [7, -74], [7, -87]], S4 = [[-7, 74], [-7, 87], [7, 74], [7, 87]];
  const WE = S(GO(GA, W4), GO(GB, E4)), NS = S(GO(GA, N4), GO(GB, S4));
  const MID4 = { W: [[-52, -7], [-65, -7], [-52, 7], [-65, 7]], E: [[52, -7], [65, -7], [52, 7], [65, 7]] };
  const WEM = S(GO(GA, MID4.W), GO(GB, MID4.E));
  // 2인 쉐어(대각): 북동 T1+D4 · 남동 H2+D2 · 남서 T2+D1 · 북서 H1+D3
  const PX = (d, s) => ({ T1: P(45 - s, d), D4: P(45 + s, d), H2: P(135 - s, d), D2: P(135 + s, d), T2: P(225 - s, d), D1: P(225 + s, d), H1: P(315 - s, d), D3: P(315 + s, d) });
  const PIN = PX(27, 13.5);
  // 가운데 8인 쉐어(보스 남쪽 발밑)
  const STK = { H1: [0, 20], T1: [-14, 12], T2: [14, 12], D1: [-24, 22], D2: [24, 22], H2: [12, 31], D3: [-12, 31], D4: [0, 40] };
  const STKZ = [0, 24];
  const DPS = ['D1', 'D2', 'D3', 'D4'];
  const LAW = (h1, h2, sq) => [ON('H1', h1, 30, sq, 'buf', sq, { c: LT }), ON('H2', h2, 30, sq, 'buf', sq, { c: LT })];
  const SEN = (pos, sq) => DPS.map(r => ON(r, pos[r], 15, sq, 'buf', sq, { c: DK }));

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · Anabaseios: The Eleventh Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Anabaseios:_The_Eleventh_Circle_(Savage)', '기술 설명 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Anabaseios: The Eleventh Circle', 'https://ffxiv.consolegameswiki.com/wiki/Anabaseios:_The_Eleventh_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p11s' : 'p11n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p11s' : 'p11n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P11SThemis' : 'P11NThemis'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 자리 · 순서'],
    ...(savage ? [['게임톡 · 천옥편 영웅 3층 공략', 'https://www.gametoc.co.kr', '한국 파티 자리(MT조 서 · ST조 동) · 줄 · 급류 · 이법 처리 순서'], ['Game8 · パンデモニウム零式天獄編3層', 'https://game8.jp/ff14/532825', '일본 파티 자리 · 처리 순서 맞춰 봄']] : [])
  ];

  /* =========================== 일반 =========================== */
  // 부조화의 인장: 서쪽 어둠 원 = 빛 인장 넷 · 동쪽 빛 원 = 어둠 인장 넷
  const SIG = (sq, gq) => [ZC([-60, 0], 40, sq, 'buf', gq, { c: DK }), ZC([60, 0], 40, sq, 'buf', gq, { c: LT })];
  const SGC = { T1: LT, H1: LT, D1: LT, D3: LT, T2: DK, H2: DK, D2: DK, D4: DK };
  const MX = v => [-v[0], v[1]];
  const TWO = pts => S(GO(GA, pts), GO(GB, pts.map(MX)));
  const SG0 = TWO([[-46, -14], [-60, -20], [-46, 14], [-60, 20]]);
  const BAIT = [[-34, -7], [-46, -7], [-34, 7], [-46, 7]], BAIT2 = [[-76, -19], [-76, -6], [-76, 7], [-76, 20]];
  const NEAR = [[-22, -7], [-34, -7], [-22, 7], [-34, 7]];
  const DIN = (pts, sq, k, gq) => [...pts, ...pts.map(MX)].map(p => ZC(p, 20, sq, k, gq));
  const KBR = CLK(25), INR = CLK(26);
  const FARS = S({ T1: [0, 18] }, GO(['D4', 'H2', 'D2', 'T2', 'D1', 'H1', 'D3'], [46, 91, 136, 180, 224, 269, 314].map(a => P(a, 88))));
  const CROSS0 = { T1: [48, -60], D4: [60, -48], H2: [60, 48], D2: [48, 60], T2: [-48, 60], D1: [-60, 48], H1: [-60, -48], D3: [-48, -60] };
  const NSN = { H1: [-24, -74], D3: [-8, -74], T1: [8, -74], D4: [24, -74], D1: [-24, 74], T2: [-8, 74], D2: [8, 74], H2: [24, 74] };
  const FOUR = [[0, -106], [106, 0], [0, 106], [-106, 0]];
  const CL4 = (sq, gq) => FOUR.map((p, i) => Object.assign({ b: NM(IL, i), xy: p, r: 9, c: i % 2 ? LT : DK, sq, gq, look: C0, out: 'fade' }, i ? { nl: 1 } : {}));

  H.add({
    key: 'pdn11', raid: '마의 전당 판데모니움: 천옥편 3', en: ['anabaseios: the eleventh circle', 'p11n'], names: ['마의 전당 판데모니움: 천옥편 3', '천옥편 3층'], lv: 90,
    BC: { [TM]: TMC, [IL]: ILC },
    ov: { title: '한눈에 보는 천옥편 3층', one: '테미스. 보스 둘레 고리가 노란색(빛)이면 바깥, 보라색(어둠)이면 안쪽으로 피하는 레이드',
      lines: ['**노란 고리(빛)** = 첫 공격 뒤 바깥으로', '**보라 고리(어둠)** = 첫 공격 뒤 방금 터진 안쪽으로', '**부조화의 인장** = 내 인장과 반대색 원 안에 서기', '**계율의 환영** = 십자를 대각에서 피하고 보라 분신 앞으로'],
      wipe: '가장자리 빛 벽에 닿음 · 넉백에 밀려 떨어짐 · 어둠 탱버에 함께 맞음 · 스틱스 쉐어 실패',
      text: '반지름 20m 둥근 바닥 · 가장자리 빛 벽에 닿으면 쓰러짐. 에우노미아 = 전체 + 출혈 · 디케 = 두 탱커 강한 공격. 분할 집행(줄) → 부조화의 인장 · 디네 → 퇴거 집행(넉백) → 확정 집행(탱버 또는 쉐어) → 스틱스 → 인장과 합쳐서 한 번 더 → 계율의 환영 · 빛 폭탄 → 반복.',
      flow: [['기본', '분할 집행', '노랑 = 바깥 · 보라 = 안쪽', TMC], ['인장', '부조화 · 퇴거 집행', '반대색 원 · 넉백', DK], ['집행', '확정 집행 · 스틱스', '탱버 · 쉐어', TBC], ['환영', '계율의 환영', '십자 → 보라 분신 앞', LT]] },
    PH: LINK([
      { id: 'pd11n0', name: '준비 · 추천 징 · 분할 집행', color: '#7d8aa0',
        wake: '반지름 20m 둥근 바닥 · 가장자리 빛 벽에 닿으면 바로 쓰러짐. 보스 둘레 고리 색(노랑 · 보라)이 모든 기술의 뒷부분을 정함.',
        cards: [
          { h: '준비 · 추천 징 · 에우노미아 = 전체 + 출혈 · 디케 = 두 탱커 강한 공격', en: 'Waymarks · Eunomia · Dike', cast: '디케',
            d: [...D0(), TE(TM, 'T1', C0, [-26, -30], 4, 4, TBC), TE(TM, 'T2', C0, [26, -30], 4, 4, TBC)],
            cap: '둥근 바닥(반지름 20m) · 가장자리 빛 벽에 닿으면 쓰러짐 · 추천 징(예시): A · B · C · D = 동서남북 · 1~4 = 대각 · 에우노미아 = 피할 수 없는 전체 + 출혈 · 디케 = 적개심 1 · 2위 탱커에게 저마다 단일 강한 공격',
            start: HOME,
            steps: [
              '[추천 징] 반지름 20m 둥근 바닥 · 가장자리 빛 벽 · A~D = 동서남북 · 1~4 = 대각(예시): 모두 보스 둘레로.',
              '[에우노미아] 피할 수 없는 전체 피해 + 출혈: 경감 · 광역 치유.',
              '[기술 전조] 디케 시전 · T1 · T2에게 표식: 두 탱커가 저마다 방어 기술을 켬.',
              '[디케] T1 · T2가 하나씩 강한 공격을 받음: 다른 사람은 맞지 않으니 힐러는 두 탱커를 바로 회복.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(TM), face: 'T1' },
              { s: '전체', cast: '에우노미아', by: TM, face: 'T1', tint: FLASH, mk: [] },
              { s: '표식', mv: { T1: [-26, -30], T2: [26, -30] }, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '디케', by: TM, face: 'T1', mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['표식 = 방어 기술', ''], ['표식 = 방어 기술', ''], ['출혈 치유', '두 탱커 회복'], ['출혈 치유', '두 탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '맞은 뒤에도 출혈이 이어지니 지속 치유를 걸어 둠.' },
            kp: ['가장자리 벽 = 쓰러짐', '디케 = 두 탱커'] },

          { h: '분할 집행: 보라 고리(어둠) = 가운데 줄 → 양옆 → 터진 가운데로', en: 'Divisive Ruling · Ripples of Gloom', cast: '분할 집행',
            d: [...D0(), RG(DK, 1, 4), LINE(0, 80, 1, 'warn'), LINE(0, 80, 2, 'bad'), ...SIDES(0, 3, 'warn'), ...SIDES(0, 4, 'bad')],
            cap: '분할 집행 = 보스를 지나는 폭 16m 긴 줄 · 보라 고리(어둠)면 곧바로 줄 양옆도 터짐(어둠의 충격 · 줄마다 폭 16m) → 줄이 터지자마자 방금 터진 가운데로',
            start: 0,
            steps: [
              '[분할 집행] 보스 둘레 보라 고리 · 남북으로 폭 16m 줄 예고: 줄 밖 서쪽 · 동쪽에 섬.',
              '[분할 집행] 가운데 줄이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 보라 고리라 이번에는 양옆이 터질 차례: 방금 터진 가운데로 들어감.',
              '[어둠의 충격] 서쪽 · 동쪽 줄이 함께 터짐: 가운데에서 무사.'
            ],
            seq: [
              { s: '보라 고리', cast: '분할 집행', by: TM, mv: WEM, face: 0, mk: [] },
              { s: '가운데', cast: '분할 집행', by: TM, face: 0 },
              { s: '안으로', mv: PIN, face: 0 },
              { s: '양옆', cast: '어둠의 충격', by: TM, face: 0 }
            ],
            roles: RL(), sw: { 2: '줄이 터지는 것을 보고 들어감 → 먼저 들어가면 줄에 맞음.' },
            kp: ['보라 = 안으로'] },

          { h: '분할 집행: 노란 고리(빛) = 가운데 줄 → 폭 26m로 넓어짐 → 더 바깥으로', en: 'Divisive Ruling · Divine Ruination', cast: '분할 집행',
            d: [...D0(), RG(LT, 1, 4), LINE(0, 80, 1, 'warn'), LINE(0, 80, 2, 'bad'), LINE(0, 130, 3, 'warn'), LINE(0, 130, 4, 'bad')],
            cap: '노란 고리(빛)면 같은 줄이 폭 26m로 넓어져 한 번 더 터짐(빛의 폭발) → 처음부터 바깥쪽에 서고 안으로 들어가지 않음 · 셋째 분할 집행부터는 노랑 · 보라 중 하나가 무작위',
            start: 0,
            steps: [
              '[분할 집행] 보스 둘레 노란 고리 · 같은 폭 16m 줄 예고: 줄 밖 서쪽 · 동쪽에 섬.',
              '[분할 집행] 가운데 줄이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 노란 고리라 줄이 폭 26m로 넓어짐: 서쪽 · 동쪽 끝까지 더 나감.',
              '[빛의 폭발] 넓어진 줄이 터짐: 끝에서 무사 · 빛 벽에는 닿지 않게.'
            ],
            seq: [
              { s: '노란 고리', cast: '분할 집행', by: TM, mv: WEM, face: 0, mk: [] },
              { s: '가운데', cast: '분할 집행', by: TM, face: 0 },
              { s: '바깥으로', mv: WE, face: 0 },
              { s: '넓은 줄', cast: '빛의 폭발', by: TM, face: 0 }
            ],
            roles: RL(), sw: { 2: '바깥 띠는 7m쯤 → 빛 벽 앞에서 멈춤.' },
            kp: ['노랑 = 바깥으로'] }
        ] },

      { id: 'pd11n1', name: '부조화의 인장 · 퇴거 집행', color: DK,
        wake: '바닥에 두 색 원이 깔리면 인장과 반대색 원 안에 머물러야 함. 조정이 끝날 때까지 원 밖으로 나가지 않음.',
        cards: [
          { h: '빛과 어둠의 조정 → 부조화의 인장 = 반대색 원 안 → 디네 두 번 → 조정', en: 'Dark and Light · Sigils of Discord · Dineis · Emissary’s Will', cast: '부조화의 인장',
            d: [...D0(), ...SIG(1, 7), ...DIN(BAIT, 4, 'warn'), ...DIN(BAIT, 5, 'bad'), ...DIN(BAIT2, 5, 'warn'), ...DIN(BAIT2, 6, 'bad')],
            cap: '빛과 어둠의 조정 = 바닥 두 곳에 보라 원 · 노란 원(반지름 8m) · 부조화의 인장 = 넷은 빛 · 넷은 어둠 인장 → 반대색 원 안에 서야 큰 지속 피해를 안 받음 · 디네 = 저마다 발밑 4m 원이 두 번 → 원 안에서 모였다가 비켜서기 · 조정 = 전체 피해와 함께 인장이 사라짐',
            start: 0,
            steps: [
              '[빛과 어둠의 조정] 서쪽 보라 원 · 동쪽 노란 원(반지름 8m)이 깔림: 보스 둘레에서 인장을 기다림.',
              '[부조화의 인장] T1 · H1 · D1 · D3 = 빛 인장 · T2 · H2 · D2 · D4 = 어둠 인장(예시): 머리 위 색 확인.',
              '[반대색 원] 색 확인 뒤 이동: 빛 인장은 서쪽 보라 원 · 어둠 인장은 동쪽 노란 원 안으로.',
              '[디네] 저마다 발밑에 4m 원 예고: 원 안에서 보스 쪽으로 모여 한곳에 깔아 둠.',
              '[디네] 첫 원이 터짐: 색 원을 벗어나지 않고 바깥쪽으로 비켜섬 · 그 자리에 둘째 원 예고.',
              '[디네] 둘째 원이 터짐: 첫 원이 터진 자리로 돌아옴.',
              '[조정] 피할 수 없는 전체 피해: 인장과 색 원이 사라지니 광역 치유.'
            ],
            seq: [
              { s: '두 색 원', cast: '빛과 어둠의 조정', by: TM, mv: HOME, face: 'T1', mk: [] },
              { s: '인장', cast: '부조화의 인장', by: TM, face: 'T1', mk: R8, mkc: SGC },
              { s: '반대색', mv: SG0, face: 'T1' },
              { s: '디네 1', cast: '디네', by: TM, mv: TWO(BAIT), face: 'T1' },
              { s: '비켜서기', mv: TWO(BAIT2), face: 'T1' },
              { s: '디네 2', mv: TWO(BAIT), face: 'T1' },
              { s: '전체', cast: '조정', by: TM, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: RL(), why: { H1: '인장과 같은 색 원에 있으면 속성이 더 기울어 피해가 이어짐.' },
            sw: { 2: '노란 인장 = 보라 원 · 보라 인장 = 노란 원.', 4: '원 밖으로 피하면 인장 피해를 받음 → 색 원 안에서만 움직임.' },
            kp: ['인장과 반대색 원', '디네 = 원 안에서 피하기'] },

          { h: '퇴거 집행: 보라 고리(어둠) = 11m 넉백 → 외면의 어둠 → 안으로', en: 'Dismissal Ruling · Outer Dark', cast: '퇴거 집행',
            d: [...D0(), RG(DK, 1, 4), DN(C0, 40, 100, 3, 'warn'), DN(C0, 40, 100, 4, 'bad')],
            cap: '퇴거 집행 = 가운데에서 11m 넉백(넉백 방지로 막을 수 있음) → 보라 고리(어둠)면 보스 둘레 8m 안만 안전한 고리 장판(외면의 어둠) → 밀려난 뒤 바로 안으로',
            start: 0,
            steps: [
              '[퇴거 집행] 보스 둘레 보라 고리 · 넉백 시전: 저마다 방향을 나눠 보스 가까이 붙음.',
              '[퇴거 집행] 가운데에서 11m 밀려남: 보스 옆에서 출발해 빛 벽 앞에서 멈춤.',
              '[기술 대비] 보라 고리라 바깥이 터질 차례: 보스 둘레 8m 안으로 뛰어 들어감.',
              '[외면의 어둠] 바깥 고리 장판이 터짐: 안쪽에서 무사.'
            ],
            seq: [
              { s: '보라 고리', cast: '퇴거 집행', by: TM, mv: KBR, face: 'T1', mk: [] },
              { s: '넉백', cast: '퇴거 집행', by: TM, face: 'T1', kb: { from: C0, d: 55, arrow: true } },
              { s: '안으로', mv: INR, face: 'T1' },
              { s: '바깥', cast: '외면의 어둠', by: TM, face: 'T1' }
            ],
            roles: RL(), sw: { 0: '보스에서 9m 넘게 떨어져 있으면 벽까지 밀림.' },
            kp: ['보라 = 밀린 뒤 안으로'] },

          { h: '퇴거 집행: 노란 고리(빛) = 11m 넉백 → 내면의 빛 → 바깥에 그대로', en: 'Dismissal Ruling · Inner Light', cast: '퇴거 집행',
            d: [...D0(), RG(LT, 1, 4), ZC(C0, 65, 3, 'warn'), ZC(C0, 65, 4, 'bad')],
            cap: '노란 고리(빛)면 넉백 뒤에 보스 둘레 13m 원이 터짐(내면의 빛) → 밀려난 자리에서 조금만 더 나가면 안전 · 넉백 방지를 썼으면 직접 바깥으로',
            start: 0,
            steps: [
              '[퇴거 집행] 보스 둘레 노란 고리 · 넉백 시전: 같은 자리에서 보스 가까이.',
              '[퇴거 집행] 가운데에서 11m 밀려남: 빛 벽 앞에서 멈춤.',
              '[기술 대비] 노란 고리라 안쪽 13m가 터질 차례: 바깥에 머물며 조금 더 나감.',
              '[내면의 빛] 보스 둘레 큰 원이 터짐: 바깥에서 무사.'
            ],
            seq: [
              { s: '노란 고리', cast: '퇴거 집행', by: TM, mv: KBR, face: 'T1', mk: [] },
              { s: '넉백', cast: '퇴거 집행', by: TM, face: 'T1', kb: { from: C0, d: 55, arrow: true } },
              { s: '바깥', mv: CLK(86), face: 'T1' },
              { s: '안쪽', cast: '내면의 빛', by: TM, face: 'T1' }
            ],
            roles: RL(), sw: { 0: '넉백 방지를 썼다면 바로 13m 밖으로 달려야 함.' },
            kp: ['노랑 = 밀린 채 바깥'] }
        ] },

      { id: 'pd11n2', name: '확정 집행 · 스틱스', color: TBC,
        wake: '보스에서 줄이 이어진 한 명에게 뛰어듦. 줄은 옮기거나 끊을 수 없음.',
        cards: [
          { h: '확정 집행: 보라 고리(어둠) = 탱커 줄 13m 탱버 → 어둠의 둘레 → 안으로', en: 'Upheld Ruling · Dark Perimeter', cast: '확정 집행',
            d: [...D0(), RG(DK, 1, 4), TE(TM, 'T1', C0, FARS.T1, 1, 2, DK), ON('T1', FARS.T1, 65, 2, 'bad', 2, { c: TBC }), DN(C0, 40, 100, 3, 'warn'), DN(C0, 40, 100, 4, 'bad')],
            cap: '확정 집행(어둠) = 탱커 한 명에게 보라 줄 → 반지름 13m 원형 강한 공격 → 탱커는 가운데에서 받고 나머지는 끝까지 물러남 · 곧바로 보스 둘레 8m 안만 안전한 어둠의 둘레 → 모두 안으로',
            start: 0,
            steps: [
              '[확정 집행] 보라 고리 · T1에게 보라 줄(예시): T1은 가운데에 남고 나머지는 바깥 끝으로.',
              '[확정 집행] 보스가 T1에게 뛰어들어 반지름 13m 강한 공격: 바깥에 있어 무사.',
              '[기술 대비] 보라 고리라 바깥이 터질 차례: 모두 보스 둘레 8m 안으로.',
              '[어둠의 둘레] 바깥 고리 장판이 터짐: 안쪽에서 무사.'
            ],
            seq: [
              { s: '보라 줄', cast: '확정 집행', by: TM, mv: FARS, face: 'T1', mk: ['T1'], mkc: DK },
              { s: '탱버', cast: '확정 집행', by: TM, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '안으로', mv: S(PIN, { T1: [0, -26], D4: [22, -20] }), face: 'T1', mk: [] },
              { s: '바깥', cast: '어둠의 둘레', by: TM, face: 'T1' }
            ],
            roles: [['줄 = 가운데 · 방어 기술', ''], ['줄이면 가운데', '아니면 바깥'], ['바깥 → 안', ''], ['바깥 → 안', ''], ['바깥 → 안', ''], ['바깥 → 안', ''], ['바깥 → 안', ''], ['바깥 → 안', '']],
            sw: { 1: '탱커 곁에 있으면 함께 맞고 쓰러짐.' },
            kp: ['줄 탱커 = 가운데', '맞은 뒤 안으로'] },

          { h: '확정 집행: 노란 고리(빛) = 쉐어 → 빛 분출 13m → 바깥으로', en: 'Upheld Ruling · Lightburst', cast: '확정 집행',
            d: [...D0(), RG(LT, 1, 4), TE(TM, 'H1', C0, STK.H1, 1, 2, LT), ZC(STKZ, 30, 2, 'buf', 2, { c: LT }), ZC(C0, 65, 3, 'warn'), ZC(C0, 65, 4, 'bad')],
            cap: '확정 집행(빛) = 한 명에게 노란 줄 → 반지름 6m 쉐어(4명 이상) → 가운데에 모여 나눠 맞고 · 곧바로 보스 둘레 13m가 터지는 빛 분출 → 바깥으로',
            start: 0,
            steps: [
              '[확정 집행] 노란 고리 · H1에게 노란 줄(예시): 모두 가운데로 모임.',
              '[확정 집행] 보스가 H1에게 뛰어들어 쉐어(반지름 6m): 여덟이 함께 나눠 맞음.',
              '[기술 대비] 노란 고리라 안쪽 13m가 터질 차례: 서쪽 · 동쪽 바깥으로 나감.',
              '[빛 분출] 보스 둘레 큰 원이 터짐: 바깥에서 무사.'
            ],
            seq: [
              { s: '노란 줄', cast: '확정 집행', by: TM, mv: STK, face: 'H1', mk: ['H1'], mkc: LT },
              { s: '쉐어', cast: '확정 집행', by: TM, face: 'H1', mk: ['H1'], mkc: LT },
              { s: '바깥으로', mv: WE, face: 'T1', mk: [] },
              { s: '안쪽', cast: '빛 분출', by: TM, face: 'T1' }
            ],
            roles: RL(), sw: { 2: '모인 자리 그대로가 다음 원의 한가운데 → 맞자마자 나감.' },
            kp: ['모였다가 바깥으로'] },

          { h: '스틱스 = 다섯 번 연속 쉐어', en: 'Styx', cast: '스틱스',
            d: [...D0(), ON('H1', STK.H1, 30, 2, 'buf', 4, { c: '#d86ab8' })],
            cap: '스틱스 = 무작위 한 명에게 쉐어 표식 → 반지름 6m 안에서 다섯 번 연속으로 나눠 맞음 → 끝날 때까지 흩어지지 않기',
            start: 0,
            steps: [
              '[스틱스] H1에게 쉐어 표식(예시): 모두 H1 둘레로 모임 · 경감 준비.',
              '[스틱스] 첫 타(반지름 6m): 여덟이 함께 나눠 맞음.',
              '[스틱스] 이어서 네 번 더: 자리를 지키며 광역 치유를 이어 감.'
            ],
            seq: [
              { s: '표식', cast: '스틱스', by: TM, mv: STK, face: 'H1', mk: ['H1'], mkc: '#d86ab8' },
              { s: '첫 타', cast: '스틱스', by: TM, face: 'H1', mk: ['H1'], mkc: '#d86ab8', tint: FLASH },
              { s: '네 번 더', cast: '스틱스', by: TM, face: 'H1', mk: R8, mkc: '#d86ab8', tint: FLASH }
            ],
            roles: [['경감', ''], ['경감', ''], ['연속 치유', ''], ['연속 치유', ''], ['경감', ''], ['경감', ''], ['경감', ''], ['경감', '']],
            sw: { 2: '첫 타만 맞고 나가면 남은 사람의 피해가 커짐.' },
            kp: ['다섯 번 끝까지 모이기'] }
        ] },

      { id: 'pd11n3', name: '합친 기술 · 계율의 환영', color: LT,
        wake: '여기부터는 새 기술 하나(계율의 환영)를 빼고 앞에서 본 기술이 둘씩 겹쳐 나옴. 계율의 환영 뒤로는 같은 순서가 되풀이됨.',
        cards: [
          { h: '부조화의 인장 + 분할 집행 → 퇴거 집행 = 색 원 안에서만 피하기', en: 'Sigils of Discord + Divisive Ruling → Dismissal Ruling', cast: '분할 집행',
            d: [...D0(), ...SIG(1, 7), RG(LT, 2, 3), LINE(0, 80, 2, 'bad'), LINE(0, 130, 3, 'bad'), RG(DK, 4, 6), DN(C0, 40, 100, 6, 'bad')],
            cap: '색 원 안에 머문 채 분할 집행 → 퇴거 집행을 이어서 피함 · 바깥으로 = 색 원의 바깥 끝 · 안으로 = 색 원의 보스 쪽 끝 · 그림: 분할 = 노랑(빛) · 퇴거 = 보라(어둠) · 색은 때마다 다름',
            start: 0,
            steps: [
              '[부조화의 인장] 빛 인장은 서쪽 보라 원 · 어둠 인장은 동쪽 노란 원: 분할 집행 줄을 피해 원 바깥 절반에 섬.',
              '[분할 집행] 노란 고리(예시) · 가운데 줄이 터짐: 색 원의 바깥 끝으로.',
              '[빛의 폭발] 줄이 폭 26m로 넓어짐: 색 원 바깥 끝에서 무사.',
              '[퇴거 집행] 보라 고리(예시) · 넉백 시전: 색 원의 보스 쪽 끝으로 붙음.',
              '[퇴거 집행] 11m 밀려남: 색 원 안 서쪽 · 동쪽에서 멈춤.',
              '[외면의 어둠] 바깥이 터짐: 색 원의 보스 쪽 끝으로 돌아와 무사.',
              '[조정] 피할 수 없는 전체 피해: 인장과 색 원이 사라짐.'
            ],
            seq: [
              { s: '반대색', cast: '부조화의 인장', by: TM, mv: SG0, face: 0, mk: R8, mkc: SGC },
              { s: '노란 줄', cast: '분할 집행', by: TM, mv: TWO([[-76, -19], [-88, -7], [-76, 7], [-86, 19]]), face: 0 },
              { s: '넓은 줄', cast: '빛의 폭발', by: TM, face: 0 },
              { s: '보라 고리', cast: '퇴거 집행', by: TM, mv: TWO(NEAR), face: 0 },
              { s: '넉백', cast: '퇴거 집행', by: TM, face: 0, kb: { from: C0, d: 55, arrow: true } },
              { s: '바깥', cast: '외면의 어둠', by: TM, mv: TWO(NEAR), face: 0 },
              { s: '전체', cast: '조정', by: TM, face: 0, tint: FLASH, mk: [] }
            ],
            roles: RL(), sw: { 3: '보스의 정서쪽 · 정동쪽에 붙어야 색 원 안으로 밀림.' },
            kp: ['색 원 안에서 안팎 이동'] },

          { h: '계율의 환영: 십자 = 대각에서 피하고 보라 분신 앞으로 → 빛 폭탄 산개', en: 'Shadowed Messengers · Divisive Ruling · Blinding Light', cast: '계율의 환영',
            d: [...D0(), ...CL4(1, 5), LINE(0, 80, 2, 'warn'), LINE(90, 80, 2, 'warn'), LINE(0, 80, 3, 'bad'), LINE(90, 80, 3, 'bad'), ...SIDES(0, 4, 'warn', 4, { c: DK }), LINE(90, 130, 4, 'warn', 4, { c: LT }), ...SIDES(0, 5, 'bad'), LINE(90, 130, 5, 'bad'),
              ...R8.map(r => ON(r, CLK(80)[r], 30, 7, 'bad', 7, { c: LT }))],
            cap: '계율의 환영 = 동서남북 바깥에 분신 넷(그림: 북 · 남 = 보라 · 동 · 서 = 노랑 · 자리는 때마다 다름) · 모두 분할 집행 → 십자 줄 → 보라 줄은 양옆 · 노란 줄은 넓어짐 → 보라 분신 바로 앞만 안전 · 빛 폭탄 = 저마다 반지름 6m 원 산개',
            start: 0,
            steps: [
              '[계율의 환영] 동서남북 바깥에 테미스의 환영 넷: 북쪽 · 남쪽 분신이 보라 고리인 것을 봐 둠.',
              '[분할 집행] 네 분신이 가운데로 줄을 겨눔(십자 예고): 대각 네 곳으로 흩어짐.',
              '[분할 집행] 십자 줄이 터짐: 대각에서 무사.',
              '[기술 대비] 보라 줄은 양옆 · 노란 줄은 넓어질 차례: 보라 분신(북쪽 · 남쪽) 바로 앞으로.',
              '[빛의 폭발] 넓은 줄과 어둠의 충격이 함께 터짐: 보라 분신 앞에서 무사.',
              '[빛 폭탄] 여덟 모두에게 표식: 여덟 방향으로 벌어짐.',
              '[빛 폭탄] 저마다 반지름 6m 원이 터짐: 겹치지 않게 · 이어서 퇴거 집행 → 스틱스.'
            ],
            seq: [
              { s: '분신 넷', cast: '계율의 환영', by: TM, mv: CLK(30), face: 0, mk: [] },
              { s: '십자', cast: '분할 집행', by: IL, mv: CROSS0, face: 0 },
              { s: '십자 터짐', cast: '분할 집행', by: IL, face: 0 },
              { s: '보라 앞', mv: NSN, face: 0 },
              { s: '터짐', cast: '빛의 폭발', by: IL, face: 0 },
              { s: '산개', cast: '빛 폭탄', by: TM, mv: CLK(80), face: 0, mk: R8, mkc: LT },
              { s: '빛 폭탄', cast: '빛 폭탄', by: TM, face: 0, mk: R8, mkc: LT }
            ],
            roles: RL(), sw: { 3: '노란 분신 앞은 넓은 줄에 덮임 → 반드시 보라 쪽.', 5: '보라 분신 앞에 넷씩 모여 있으니 바로 벌어짐.' },
            kp: ['대각 → 보라 분신 앞', '빛 폭탄 = 산개'] }
        ] }
    ]),
    GL: [
      ['고리 색', '어디로?', '노랑(빛) = 바깥 · 보라(어둠) = 안쪽.'],
      ['부조화의 인장', '어느 원?', '내 인장과 반대색 원 · 조정이 끝날 때까지.'],
      ['퇴거 집행', '어디서 밀려?', '보스 바로 옆 · 9m 안 · 넉백 방지 가능.'],
      ['확정 집행', '누가 가운데?', '보라 = 줄 탱커만 · 노랑 = 모두.'],
      ['계율의 환영', '어디가 안전?', '대각에서 십자를 피한 뒤 보라 분신 앞.']
    ],
    EV: [
      ['pd11n0', 12, '에우노미아', 'aoe', null, 0, 2],
      ['pd11n0', 61, '에우노미아', 'aoe', null, null, 0],
      ['pd11n1', 100, '조정', 'aoe', null, 0, 7],
      ['pd11n1', 133, '디케', 'tb', 'T1', null, 0],
      ['pd11n1', 174, '조정', 'aoe', null, null, 0],
      ['pd11n2', 186, '확정 집행', 'tb', 'T1', 0, 2],
      ['pd11n2', 216, '스틱스', 'big', null, 2, 2],
      ['pd11n3', 281, '조정', 'aoe', null, 0, 7],
      ['pd11n3', 290, '디케', 'tb', 'T1', null, 0],
      ['pd11n3', 337, '에우노미아', 'aoe', null, null, 0],
      ['pd11n3', 381, '스틱스', 'big', null, null, 0],
      ['pd11n3', 432, '에우노미아', 'aoe', null, null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '천옥편 3층(일반) 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 940 마의 전당 판데모니움: 천옥편 3 · 테미스(BNpcName 12388) · 테미스의 환영(12389) · 에우노미아(81E2) · 디케(81E3) · 분할 집행(81B3~81B5 폭 16m) · 빛의 폭발(81B6 폭 26m) · 어둠의 충격(81B7 · 81B8 폭 16m) · 확정 집행(81B9 6m · 81BA 13m) · 빛 분출(81BD 13m) · 어둠의 둘레(81BE 8~50m) · 빛과 어둠의 조정(81C3) · 부조화의 인장(81C4) · 조정(81C7) · 계율의 환영(81D4) · 스틱스(81DB 6m) · 빛 폭탄(81E1 6m) · 퇴거 집행(81F8~81FB) · 내면의 빛(86F3 13m) · 외면의 어둠(86F4) · 디네(8725 · 8726 4m) · 인장 디버프(Status 3553~3556).'
      + ' 자료: 영문 위키 · 공개 타임라인(cactbot p11n) · 공개 모듈(BossmodReborn P11N). 부조화의 인장은 게임 데이터 설명(반대 속성과 조화를 이루지 않으면 피해)과 위키가 모두 「반대색 원」이라 그대로 적음.'
      + ' 확인 못 함: 서쪽 · 동쪽 원의 색 자리(모듈은 빛 인장 = 서쪽만 적음 → 서쪽을 보라로 그림) · 계율의 환영 분신 넷의 색 배치(위키의 「보라 분신 앞」만 확인 · 마주 보는 둘이 같은 색으로 그림) · 외면의 어둠 안쪽 반지름(모듈 표에 8m 와 10m 두 값 → 좁은 8m 로 그림) · 인장 · 줄 대상은 예시 · 징 자리는 예시.'
      + ' 엔진 바람: 보스 몸 둘레 고리가 색을 바꾸는 모습(지금은 바닥 고리로 표시).'
  });

  /* =========================== 영웅 =========================== */
  const SPR = CLK(70), AN = { T1: 0, D4: 45, H2: 90, D2: 135, T2: 180, D1: 225, H1: 270, D3: 315 };
  // 배심 강행: 저마다 폭 8m 직선
  const RAY = (pos, sq, k = 'bad') => R8.map(r => BQ(C0, P(Math.atan2(pos[r][0], -pos[r][1]) * 180 / Math.PI, 112), 40, sq, k, sq, { ok: [r] }));
  const GLA = (pos, sq, k = 'bad') => R8.map(r => ZC(pos[r], 25, sq, k, sq, { c: LT }));
  const GLO = (pos, sq, k = 'bad') => R8.map(r => DN(pos[r], 10, 45, sq, k, sq, { c: DK }));
  const LAWI = S(GO(GA, [[-26, -7], [-38, -7], [-26, 7], [-38, 7]]), GO(GB, [[26, -7], [38, -7], [26, 7], [38, 7]])); // 원 안쪽 서 · 동
  // 도넛 구멍: 딜러는 제자리 · 탱커 · 힐러는 시계 방향 한 칸
  const HOLE = { D4: P(45, 64), T1: P(45, 76), D2: P(135, 64), H2: P(135, 76), D1: P(225, 64), T2: P(225, 76), D3: P(315, 64), H1: P(315, 76) };
  const UPD = S(CLK(88), { T1: [0, 18] });
  // 마법진 전개(거울): 북쪽 · 서쪽에 넷씩 · 폭 10m 줄
  const OFF = [-75, -25, 25, 75], NPA = ['어둠', '빛', '빛', '어둠'], WPA = ['빛', '어둠', '어둠', '빛'];
  const COL = { 빛: LT, 어둠: DK };
  const MIR = (sq, gq, o = {}) => [...OFF.map((x, i) => ({ xy: [x, -108], el: NPA[i], look: [x, 0] })), ...OFF.map((y, i) => ({ xy: [-108, y], el: WPA[i], look: [0, y] }))].map((m, i) => Object.assign({ b: NM(SP, i), xy: m.xy, r: 6, c: COL[m.el], md: '거울' + m.el, look: m.look, sq, gq, out: 'fade' }, i ? { nl: 1 } : {}, o));
  const ARCH = (el, sq, k, gq) => [...OFF.filter((x, i) => NPA[i] === el).map(x => BQ([x, -106], [x, 106], 50, sq, k, gq, { c: COL[el] })), ...OFF.filter((x, i) => WPA[i] === el).map(y => BQ([-106, y], [106, y], 50, sq, k, gq, { c: COL[el] }))];
  const KBNS = S(GO(GA, [[-7, -20], [-7, -33], [7, -20], [7, -33]]), GO(GB, [[-7, 20], [-7, 33], [7, 20], [7, 33]]));
  // 계율의 환영: 북서 = 빛 분신 · 북동 = 어둠 분신
  const AX = (a, s, p) => { const u = [Math.sin(rad(a)), -Math.cos(rad(a))], n = [Math.cos(rad(a)), Math.sin(rad(a))]; return [r1(u[0] * s + n[0] * p), r1(u[1] * s + n[1] * p)]; };
  const CL = (i, a, el, sq, gq) => Object.assign({ b: NM(IL, i), xy: P(a, 106), r: 9, c: COL[el], look: C0, sq, gq, out: 'fade' }, i ? { nl: 1 } : {});
  const SWNE = S(GO(GA, [[72, -7], [86, -7], [72, 7], [86, 7]].map(([s, p]) => AX(225, s, p))), GO(GB, [[72, -7], [86, -7], [72, 7], [86, 7]].map(([s, p]) => AX(45, s, p))));
  const SNF = S(GO(GA, S4), GO(GB, N4)); // MT조 남 · ST조 북
  const UPC = { T1: [-82, 0], H2: [24, 0], D1: [14, -17], D2: [14, 17], D3: [28, -20], D4: [28, 20], H1: [40, -9], T2: [40, 9] };
  const UPW = { T1: [-84, 0], D1: [-70, -9], D2: [-70, 9], D3: [-81, -15], D4: [-81, 15], H1: [-74, -27], T2: [-74, 27], H2: [-57, 0] };
  // 빛의 급류: 북서 · 북동(파랑 = 반시계) · 남(주황 = 시계)
  const CYA = [[300, -1], [60, -1], [180, 1]], CYP = a => P(a, 106);
  const CYL = (sq, gq) => CYA.map(([a, d], i) => Object.assign({ b: NM(CY, i), xy: CYP(a), r: 7, c: d > 0 ? '#f08030' : '#3a86f0', md: d > 0 ? '시계' : '반시계', look: C0, sq, gq, out: 'fade' }, i ? { nl: 1 } : {}));
  const BEAM = (i, sq, k = 'bad') => CYA.map(([a, d]) => { const o = CYP(a); return BQ(o, P(a + 180 + d * 10 * i, 250, o), 50, sq, k); });
  const LSW = { T1: [-60, 0], T2: [-72, 0], D1: [-83, -11.5], D2: [-83.5, 0], D4: [-83, 11.5], H1: [-92, -20], H2: [-92, 20], D3: [-95, 0] };

  // 빛과 어둠의 조정: 서 = T1(빛) · D3(어둠) · H1(빛) · D1(어둠) / 동 = D2(빛) · H2(어둠) · D4(빛) · T2(어둠)
  const DLC = { T1: LT, H1: LT, D2: LT, D4: LT, T2: DK, H2: DK, D1: DK, D3: DK }, MXC = '#5ac8d8';
  const DLT = (pos, sq, gq) => [TE('T1', 'D2', pos.T1, pos.D2, sq, gq, LT), TE('D3', 'H2', pos.D3, pos.H2, sq, gq, DK), TE('H1', 'D1', pos.H1, pos.D1, sq, gq, MXC), TE('T2', 'D4', pos.T2, pos.D4, sq, gq, MXC)];
  const DL0 = CLK(34);
  const DL1 = { T1: [-44, -14], D3: [-44, 14], H1: [-30, 7], D1: [-30, -7], D2: [44, -14], H2: [44, 14], T2: [30, 7], D4: [30, -7] };
  const DL2 = { T1: [-80, -14], D3: [-80, 14], H1: [-62, 14], D1: [-62, -14], D2: [80, -14], H2: [80, 14], T2: [62, 14], D4: [62, -14] };
  const CW90 = o => Object.fromEntries(Object.entries(o).map(([r, v]) => [r, [-v[1], v[0]]]));
  const DL3 = CW90(DL2); // 북 = T1 · D3 · H1 · D1 / 남 = D2 · H2 · D4 · T2
  const ORB = (sq, gq, at = [[0, '빛'], [90, '어둠'], [180, '빛'], [270, '어둠']], off = 0) => at.map(([a, el], i) => Object.assign({ b: NM(SP, i + off), xy: P(a, 75), r: 7, c: COL[el], md: '구슬' + el, sq, gq, out: 'fade' }, i + off ? { nl: 1 } : {}));
  const LOT = (list, sq, k) => list.map(a => ZC(P(a, 75), 75, sq, k, sq, { c: DK }));
  const GN = ['T1', 'D3', 'H1', 'D1'], GS = ['D2', 'H2', 'D4', 'T2'];
  const DJ = { T1: P(0, 78), D3: P(45, 78), H1: P(90, 34), D1: P(135, 34), D2: P(180, 78), H2: P(225, 78), D4: P(270, 34), T2: P(315, 34) };
  const DJL = S(GO(GN, E4), GO(GS, W4));
  const DJD = { D3: P(45, 72), T1: P(45, 84), H2: P(225, 72), D2: P(225, 84), H1: P(108, 86), D1: P(117, 86), D4: P(297, 86), T2: P(288, 86) };
  const DV = { T1: [20, -56], D3: [20, -69], D2: [-20, 56], H2: [-20, 69], H1: [24, 14], D1: [24, 27], T2: [-24, -27], D4: [-24, -14] };
  const DVW = S(GO(GN, [[52, -7], [65, -7], [52, 7], [65, 7]]), GO(GS, [[-52, 7], [-65, 7], [-52, -7], [-65, -7]]));
  // 어둠의 급류: 가운데 + 13m 양쪽 원 · 22.5도씩 시계 방향
  const DC = (i, sq, k = 'bad') => [C0, P(22.5 * i, 65), P(180 + 22.5 * i, 65)].map(p => ZC(p, 40, sq, k));
  const DCP = i => { const w = 270 + 22.5 * i, g = (l, a) => ({ [l[0]]: P(a - 19.5, 53), [l[1]]: P(a + 19.5, 53), [l[2]]: P(a - 15, 90), [l[3]]: P(a + 15, 90) }); return S(g(['D1', 'T1', 'D3', 'H1'], w), g(['D2', 'T2', 'D4', 'H2'], w + 180)); };
  // 이법의 환영
  const LW0 = { T1: [0, -58], T2: [-14, 56], H1: [-28, 62], H2: [0, 60], D1: [-20, 40], D2: [6, 42], D3: [-14, 74], D4: [14, 74] };
  const LW1 = { T1: [33, -72], H2: [-31, 67], T2: [-31, 55], D1: [-44, 62], D2: [-44, 74], H1: [-41, 85.5], D3: [-31, 79], D4: [-19, 87] };
  const LWC = [-36, 69], LW2 = S(LW1, { T1: [14, -14] });
  const LW3 = { T1: [14, -14], T2: [28, -14], D1: [14, -28], D2: [28, -28], H1: [6, -42], D3: [20, -42], H2: [40, -20], D4: [42, -6] };
  const TWR = [45, 135, 225, 315].map(a => P(a, 57.5));
  const TWP = { T1: P(45, 51), D4: P(45, 64), H2: P(135, 64), D2: P(135, 51), T2: P(225, 64), D1: P(225, 51), H1: P(315, 64), D3: P(315, 51) };
  const KBSN = S(GO(GA, [[-7, 20], [-7, 33], [7, 20], [7, 33]]), GO(GB, [[-7, -20], [-7, -33], [7, -20], [7, -33]]));

  H.add({
    key: 'pdns11', raid: '마의 전당 판데모니움: 천옥편(영웅) 3', en: ['anabaseios: the eleventh circle (savage)', 'p11s'], names: ['마의 전당 판데모니움: 천옥편(영웅) 3', '천옥편 영웅 3층'], lv: 90,
    BC: { [TM]: TMC, [IL]: ILC, [SP]: '#b0a0d0', [CY]: '#3a86f0' },
    ov: { title: '한눈에 보는 천옥편 영웅 3층', one: '테미스. 배심 · 확정 · 분할 강행을 빛(바깥 · 넷씩)과 어둠(안쪽 · 둘씩)으로 나눠 푸는 것이 전부이고, 뒤로 갈수록 거울 · 분신 · 줄이 겹치는 레이드',
      lines: ['**노란 고리(빛)** = 바깥 · 힐러마다 넷씩 쉐어', '**보라 고리(어둠)** = 안쪽 · 딜러마다 둘씩 쉐어', '**마법진 전개** = 보스 고리와 반대색 거울 · 구슬이 안전', '**빛과 어둠의 조정** = 같은 색 줄은 멀리 · 다른 색 줄은 가까이'],
      wipe: '어둠 탱버에 함께 맞음 · 조정 줄 길이 실패 · 탑을 둘 이상 비움 · 궁극의 조정',
      text: '에우노미아 → 디케(교대) → 배심 강행 · 확정 강행 · 분할 강행(빛 또는 어둠) → 스틱스 5회 → 마법진 전개(거울) + 퇴거 강행 → 계율의 환영 → 배심 → 스틱스 6회 → 빛의 급류 + 분할 → 확정 → 빛과 어둠의 조정(구슬 · 배심 · 분할) → 스틱스 7회 → 디케 → 어둠의 급류 + 빛 폭탄 → 배심 · 확정 · 분할 → 이법의 환영 → 스틱스 8회 → 빛의 급류 · 분할 · 디케 · 배심 → 궁극의 조정(시작 약 11분 2초 · 끝나면 전멸).',
      flow: [['기본', '배심 · 확정 · 분할 강행', '노랑 = 넷씩 · 보라 = 둘씩', TMC], ['환영', '마법진 · 계율의 환영', '빛의 급류', LT], ['조정', '빛과 어둠의 조정', '줄 길이 · 어둠의 급류', DK], ['이법', '이법의 환영', '거울 · 탑 · 넉백 → 격노', TBC]] },
    PH: LINK([
      { id: 'pd11s0', name: '준비 · 배심 강행', color: '#7d8aa0',
        wake: '반지름 20m 둥근 바닥 · 가장자리 빛 벽에 닿으면 바로 쓰러짐. 여덟 방향 자리 · 라이트 파티(예시 서 = T1 · H1 · D1 · D3 / 동 = T2 · H2 · D2 · D4) · 2인 짝을 정해 둠.',
        cards: [
          { h: '준비 · 추천 징 · 에우노미아 = 전체 + 출혈 · 디케 = 두 번 → 두 탱커가 교대', en: 'Waymarks · Eunomia · Dike', cast: '디케',
            d: [...D0(), TE(TM, 'T1', C0, [-26, -30], 4, 4, TBC), TE(TM, 'T2', C0, [26, -30], 4, 4, TBC), TE(TM, 'T1', C0, [-26, -30], 5, 5, TBC), TE(TM, 'T2', C0, [26, -30], 5, 5, TBC)],
            cap: '둥근 바닥(반지름 20m) · 가장자리 빛 벽에 닿으면 쓰러짐 · 추천 징(예시): A~D = 동서남북 · 1~4 = 대각 · 에우노미아 = 큰 전체 + 출혈 · 디케 = 적개심 1위(어둠 저항 저하) · 2위(빛 저항 저하)가 함께 맞고 3초 뒤 한 번 더 → 그 사이 도발로 순위를 바꿈(또는 무적)',
            start: HOME,
            steps: [
              '[추천 징] 반지름 20m 둥근 바닥 · 가장자리 빛 벽 · A~D = 동서남북 · 1~4 = 대각(예시): 여덟 방향 자리를 정해 둠.',
              '[에우노미아] 피할 수 없는 큰 전체 피해 + 출혈: 경감 · 광역 치유.',
              '[기술 전조] 디케 시전 · T1 · T2에게 표식: 두 탱커가 방어 기술을 켬.',
              '[디케] 첫 타: T1 · T2가 하나씩 받고 저마다 다른 속성 저항이 떨어짐.',
              '[디케] 둘째 타 3초 뒤: T2가 도발해 순위를 바꾼 채 한 번 더 받음.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(TM), face: 'T1' },
              { s: '전체', cast: '에우노미아', by: TM, face: 'T1', tint: FLASH, mk: [] },
              { s: '표식', mv: { T1: [-26, -30], T2: [26, -30] }, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '첫 타', cast: '디케', by: TM, face: 'T1', aggro: { [TM]: 'T1' }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '둘째 타', cast: '디케', by: TM, face: 'T2', aggro: { [TM]: 'T2' }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['첫 타 1위', '방어 기술 · 무적'], ['첫 타 뒤 도발', '방어 기술 · 무적'], ['출혈 치유', '두 탱커 회복'], ['출혈 치유', '두 탱커 회복'], ['경감', ''], ['경감', ''], ['경감', ''], ['경감', '']],
            sw: { 4: '순위를 안 바꾸면 같은 저항이 겹쳐 버티기 어려움.' },
            kp: ['디케 = 첫 타 뒤 도발'] },

          { h: '배심 강행: 노란 고리(빛) = 8방향 직선 → 환영 글레어 원 → 넷씩 쉐어', en: 'Jury Overruling · Illusory Glare · Inevitable Law', cast: '배심 강행',
            d: [...D0(), RG(LT, 1, 4), ...RAY(SPR, 1, 'warn'), ...RAY(SPR, 2), ...GLA(SPR, 3, 'warn'), ...GLA(SPR, 4), ...LAW(LAWI.H1, LAWI.H2, 4)],
            cap: '배심 강행 = 여덟 모두에게 폭 8m 직선 → 여덟 방향 산개 · 노란 고리(빛)면 맞은 자리마다 반지름 5m 원(환영 글레어) → 안쪽 서 · 동으로 넷씩 모여 추가 기소(힐러마다 6m · 4인 쉐어)',
            start: 0,
            steps: [
              '[배심 강행] 보스 둘레 노란 고리: T1 북 · D4 북동 · H2 동 · D2 남동 · T2 남 · D1 남서 · H1 서 · D3 북서로 산개.',
              '[배심 강행] 저마다 폭 8m 직선을 하나씩 받음: 다른 사람 줄과 겹치지 않게.',
              '[기술 대비] 맞은 자리마다 원 예고: 보스 가까이 서쪽(T1 · H1 · D1 · D3) · 동쪽(T2 · H2 · D2 · D4)으로 모임.',
              '[추가 기소] 환영 글레어 원이 터짐 · 동시에 추가 기소: H1 · H2에게 넷씩 쉐어(반지름 6m).'
            ],
            seq: [
              { s: '산개', cast: '배심 강행', by: TM, mv: SPR, face: 'T1', mk: R8, mkc: LT },
              { s: '직선', cast: '배심 강행', by: TM, face: 'T1', mk: [] },
              { s: '서 · 동', mv: LAWI, face: 'T1' },
              { s: '4인 쉐어', cast: '추가 기소', by: TM, face: 'T1', mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: [['북 → 서쪽', ''], ['남 → 동쪽', ''], ['서 → 서쪽', '쉐어 대상'], ['동 → 동쪽', '쉐어 대상'], ['남서 → 서쪽', ''], ['남동 → 동쪽', ''], ['북서 → 서쪽', ''], ['북동 → 동쪽', '']],
            sw: { 3: '힐러가 쓰러져 있으면 무작위 한 명이 대신 대상이 됨.' },
            kp: ['노랑 = 넷씩 서 · 동'] },

          { h: '배심 강행: 보라 고리(어둠) = 8방향 직선 → 환영 다크 도넛 → 둘씩 쉐어', en: 'Jury Overruling · Illusory Gloom · Inevitable Sentence', cast: '배심 강행',
            d: [...D0(), RG(DK, 1, 4), ...RAY(SPR, 1, 'warn'), ...RAY(SPR, 2), ...GLO(SPR, 3, 'warn'), ...GLO(SPR, 4), ...SEN(HOLE, 4)],
            cap: '보라 고리(어둠)면 맞은 자리마다 도넛(안쪽 2m만 안전 · 바깥 9m) → 딜러는 제자리 · 탱커 · 힐러는 시계 방향으로 한 칸 옮겨 도넛 구멍에서 둘씩 추가 선고(딜러마다 3m · 2인 쉐어)',
            start: 0,
            steps: [
              '[배심 강행] 보스 둘레 보라 고리: 같은 여덟 방향으로 산개.',
              '[배심 강행] 저마다 폭 8m 직선을 하나씩 받음: 옆 사람 줄에 걸치지 않게.',
              '[기술 대비] 맞은 자리마다 도넛 예고: 딜러는 제자리 · T1 · H1 · T2 · H2는 시계 방향 한 칸 옆 딜러의 구멍으로.',
              '[추가 선고] 환영 다크 도넛이 터짐 · 동시에 추가 선고: 딜러마다 둘씩 쉐어(반지름 3m).'
            ],
            seq: [
              { s: '산개', cast: '배심 강행', by: TM, mv: SPR, face: 'T1', mk: R8, mkc: DK },
              { s: '직선', cast: '배심 강행', by: TM, face: 'T1', mk: [] },
              { s: '한 칸', mv: HOLE, face: 'T1' },
              { s: '2인 쉐어', cast: '추가 선고', by: TM, face: 'T1', mk: DPS, mkc: DK }
            ],
            roles: [['북 → 북동', '짝 = D4'], ['남 → 남서', '짝 = D1'], ['서 → 북서', '짝 = D3'], ['동 → 남동', '짝 = D2'], ['제자리', '남서'], ['제자리', '남동'], ['제자리', '북서'], ['제자리', '북동']],
            sw: { 3: '구멍은 반지름 2m로 좁음 → 딜러가 맞은 자리에서 움직이지 않아야 함.' },
            kp: ['보라 = 둘씩 대각'] }
        ] },

      { id: 'pd11s1', name: '확정 · 분할 강행 · 스틱스', color: TBC,
        wake: '배심 · 확정 · 분할은 늘 이 순서로 나오고, 마지막 쉐어는 노랑이면 서 · 동 넷씩 · 보라면 대각 둘씩으로 똑같음.',
        cards: [
          { h: '확정 강행: 노란 고리(빛) = 8인 쉐어 → 빛 분출 13m + 넷씩 쉐어', en: 'Upheld Overruling · Lightburst · Inevitable Law', cast: '확정 강행',
            d: [...D0(), RG(LT, 1, 4), TE(TM, 'H1', C0, STK.H1, 1, 2, LT), ZC(STKZ, 30, 2, 'buf', 2, { c: LT }), ZC(C0, 65, 3, 'warn'), ZC(C0, 65, 4, 'bad'), ...LAW(WE.H1, WE.H2, 4)],
            cap: '확정 강행(빛) = 탱커가 아닌 한 명에게 노란 줄 → 보스 발밑에서 여덟이 함께 쉐어(반지름 6m) → 곧바로 보스 둘레 13m가 터지며(빛 분출) 힐러마다 4인 쉐어 → 서 · 동 바깥',
            start: 0,
            steps: [
              '[확정 강행] 노란 고리 · H1에게 노란 줄(예시): 모두 보스 발밑으로 모임.',
              '[확정 강행] 보스가 H1에게 뛰어들어 쉐어(반지름 6m): 여덟이 함께 나눠 맞음.',
              '[기술 대비] 안쪽 13m 예고: 서쪽 · 동쪽 바깥으로 넷씩 나감.',
              '[빛 분출] 안쪽 원이 터짐 · 동시에 추가 기소: H1 · H2에게 넷씩 쉐어.'
            ],
            seq: [
              { s: '노란 줄', cast: '확정 강행', by: TM, mv: STK, face: 'H1', mk: ['H1'], mkc: LT },
              { s: '8인 쉐어', cast: '확정 강행', by: TM, face: 'H1', mk: ['H1'], mkc: LT },
              { s: '바깥', mv: WE, face: 'T1', mk: [] },
              { s: '4인 쉐어', cast: '빛 분출', by: TM, face: 'T1', mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: [['발밑 → 서쪽', ''], ['발밑 → 동쪽', ''], ['발밑 → 서쪽', ''], ['발밑 → 동쪽', ''], ['발밑 → 서쪽', ''], ['발밑 → 동쪽', ''], ['발밑 → 서쪽', ''], ['발밑 → 동쪽', '']],
            sw: { 2: '안쪽 원은 줄 대상이 맞은 자리가 가운데 → 모두 보스 발밑에서 맞아야 서 · 동이 비어 있음.' },
            kp: ['발밑 → 서 · 동 넷씩'] },

          { h: '확정 강행: 보라 고리(어둠) = 탱커 13m 탱버 → 어둠의 둘레 + 둘씩 쉐어', en: 'Upheld Overruling · Dark Perimeter · Inevitable Sentence', cast: '확정 강행',
            d: [...D0(), RG(DK, 1, 4), TE(TM, 'T1', C0, UPD.T1, 1, 2, DK), ON('T1', UPD.T1, 65, 2, 'bad', 2, { c: TBC }), DN(C0, 40, 100, 3, 'warn'), DN(C0, 40, 100, 4, 'bad'), ...SEN(PIN, 4)],
            cap: '확정 강행(어둠) = 탱커 한 명에게 보라 줄 → 반지름 13m 강한 공격 · 함께 맞은 사람은 크게 날아가 쓰러짐 → 줄 탱커만 보스 발밑 · 나머지는 바깥 끝 → 곧바로 안쪽 8m만 안전 + 딜러마다 2인 쉐어',
            start: 0,
            steps: [
              '[확정 강행] 보라 고리 · T1에게 보라 줄(예시): T1은 보스 발밑 · 나머지는 바깥 끝으로.',
              '[확정 강행] T1에게 반지름 13m 강한 공격: 바깥에 있어 무사.',
              '[기술 대비] 바깥 고리 예고: 안쪽 8m로 뛰어들며 대각 짝을 찾음.',
              '[어둠의 둘레] 바깥이 터짐 · 동시에 추가 선고: 딜러마다 둘씩 쉐어(반지름 3m).'
            ],
            seq: [
              { s: '보라 줄', cast: '확정 강행', by: TM, mv: UPD, face: 'T1', mk: ['T1'], mkc: DK },
              { s: '탱버', cast: '확정 강행', by: TM, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '안으로', mv: PIN, face: 'T1', mk: [] },
              { s: '2인 쉐어', cast: '어둠의 둘레', by: TM, face: 'T1', mk: DPS, mkc: DK }
            ],
            roles: [['줄 = 발밑 · 방어 기술', '북동 = D4'], ['줄이면 발밑 · 방어 기술', '남서 = D1'], ['북서 = D3', ''], ['남동 = D2', ''], ['남서 = T2', ''], ['남동 = H2', ''], ['북서 = H1', ''], ['북동 = T1', '']],
            sw: { 1: '보스 표적 원 근처에 있어도 닿음 → 넉넉히 떨어지기.' },
            kp: ['줄 탱커만 발밑', '맞은 뒤 안으로 둘씩'] },

          { h: '분할 강행: 노란 고리(빛) = 가운데 줄 → 폭 26m + 넷씩 쉐어', en: 'Divisive Overruling · Divine Ruination · Inevitable Law', cast: '분할 강행',
            d: [...D0(), RG(LT, 1, 4), LINE(0, 80, 1, 'warn'), LINE(0, 80, 2, 'bad'), LINE(0, 130, 3, 'warn'), LINE(0, 130, 4, 'bad'), ...LAW(WE.H1, WE.H2, 4)],
            cap: '분할 강행 = 보스가 보는 방향으로 폭 16m 줄 · 노란 고리(빛)면 폭 26m로 넓어지면서 힐러마다 4인 쉐어 → 보스 옆 양쪽 바깥에 넷씩 고정',
            start: 0,
            steps: [
              '[분할 강행] 노란 고리 · 보스가 보는 방향(북쪽)으로 줄 예고: 서쪽 · 동쪽에 넷씩.',
              '[분할 강행] 가운데 줄이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 줄이 폭 26m로 넓어질 차례: 서쪽 · 동쪽 끝까지 더 나감.',
              '[빛의 폭발] 넓은 줄이 터짐 · 동시에 추가 기소: H1 · H2에게 넷씩 쉐어.'
            ],
            seq: [
              { s: '노란 고리', cast: '분할 강행', by: TM, mv: WEM, face: 0, mk: [] },
              { s: '가운데', cast: '분할 강행', by: TM, face: 0 },
              { s: '바깥', mv: WE, face: 0 },
              { s: '4인 쉐어', cast: '빛의 폭발', by: TM, face: 0, mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: RL(), sw: { 0: '보스가 다른 방향을 보면 그 옆 양쪽이 자리.' },
            kp: ['노랑 = 양쪽 끝 넷씩'] },

          { h: '분할 강행: 보라 고리(어둠) = 가운데 줄 → 양옆 + 둘씩 쉐어', en: 'Divisive Overruling · Ripples of Gloom · Inevitable Sentence', cast: '분할 강행',
            d: [...D0(), RG(DK, 1, 4), LINE(0, 80, 1, 'warn'), LINE(0, 80, 2, 'bad'), ...SIDES(0, 3, 'warn'), ...SIDES(0, 4, 'bad'), ...SEN(PIN, 4)],
            cap: '보라 고리(어둠)면 줄이 터지자마자 양옆이 터지면서 딜러마다 2인 쉐어 → 바깥에서 기다리다가 방금 터진 가운데로 뛰어들어 대각 짝과 겹침',
            start: 0,
            steps: [
              '[분할 강행] 보라 고리 · 같은 줄 예고: 서쪽 · 동쪽에 넷씩.',
              '[분할 강행] 가운데 줄이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 양옆이 터질 차례: 방금 터진 가운데로 뛰어들며 대각 짝을 찾음.',
              '[어둠의 충격] 양옆이 터짐 · 동시에 추가 선고: 딜러마다 둘씩 쉐어.'
            ],
            seq: [
              { s: '보라 고리', cast: '분할 강행', by: TM, mv: WEM, face: 0, mk: [] },
              { s: '가운데', cast: '분할 강행', by: TM, face: 0 },
              { s: '안으로', mv: PIN, face: 0 },
              { s: '2인 쉐어', cast: '어둠의 충격', by: TM, face: 0, mk: DPS, mkc: DK }
            ],
            roles: [['북동 = D4', ''], ['남서 = D1', ''], ['북서 = D3', ''], ['남동 = D2', ''], ['남서 = T2', ''], ['남동 = H2', ''], ['북서 = H1', ''], ['북동 = T1', '']],
            sw: { 2: '줄이 터지는 모습을 보고 들어감.' },
            kp: ['보라 = 가운데 둘씩'] },

          { h: '스틱스 = 쓸 때마다 한 번씩 늘어나는 8인 쉐어(5 → 6 → 7 → 8회)', en: 'Styx', cast: '스틱스',
            d: [...D0(), ON('H1', STK.H1, 30, 2, 'buf', 4, { c: '#d86ab8' })],
            cap: '스틱스 = 무작위 한 명에게 반지름 6m 쉐어 · 처음 5회 → 쓸 때마다 1회씩 늘어 마지막은 8회 → 여덟이 끝까지 모여 경감을 나눠 씀',
            start: 0,
            steps: [
              '[스틱스] H1에게 쉐어 표식(예시): 모두 보스 발밑으로 모임 · 광역 경감.',
              '[스틱스] 첫 타(반지름 6m): 여덟이 함께 나눠 맞음.',
              '[스틱스] 이어서 네 번 더: 광역 치유를 이어 가며 자리 유지.'
            ],
            seq: [
              { s: '표식', cast: '스틱스', by: TM, mv: STK, face: 'H1', mk: ['H1'], mkc: '#d86ab8' },
              { s: '첫 타', cast: '스틱스', by: TM, face: 'H1', mk: ['H1'], mkc: '#d86ab8', tint: FLASH },
              { s: '이어서', cast: '스틱스', by: TM, face: 'H1', mk: R8, mkc: '#d86ab8', tint: FLASH }
            ],
            roles: [['광역 경감', ''], ['광역 경감', ''], ['연속 치유', ''], ['연속 치유', ''], ['견제', ''], ['견제', ''], ['견제', ''], ['견제', '']],
            sw: { 2: '뒤로 갈수록 횟수가 늘어 경감 없이는 버티지 못함.' },
            kp: ['회차마다 경감 나누기'] }
        ] },

      { id: 'pd11s2', name: '마법진 전개 · 계율의 환영', color: LT,
        wake: '배심 · 확정 · 분할이 분신 · 거울과 함께 나옴. 새 자리는 거의 없고 「어느 색이 안전한가」만 더해짐.',
        cards: [
          { h: '마법진 전개(거울) + 퇴거 강행 = 반대색 거울 자리로 밀려나기', en: 'Arcane Revelation · Arche · Dismissal Overruling', cast: '마법진 전개',
            d: [...D0(), ...MIR(1, 4), RG(DK, 1, 1), RG(LT, 2, 5), ...ARCH('어둠', 2, 'warn', 3), ...ARCH('어둠', 4, 'bad', 4), ZC(C0, 65, 4, 'warn'), ZC(C0, 65, 5, 'bad'), ...LAW(NS.H1, NS.H2, 5)],
            cap: '마법진 전개 = 이웃한 두 방향에 거울 넷씩(한쪽은 보라 · 노랑 · 노랑 · 보라 / 다른 쪽은 반대) · 시전 때 보스 고리와 같은 색 거울이 폭 10m 줄을 쏨 → 다른 색 거울 앞이 안전 · 퇴거 강행 = 가운데에서 11m 넉백(넉백 방지 가능) 뒤 노랑 = 바깥 넷씩 / 보라 = 안쪽 둘씩 · 그림: 거울 = 보라 · 퇴거 = 노랑',
            start: 0,
            steps: [
              '[마법진 전개] 북쪽 · 서쪽에 거울 넷씩 · 보스 보라 고리(예시): 보라 거울이 쏠 차례라 노란 거울이 만나는 북쪽 · 남쪽이 안전.',
              '[퇴거 강행] 노란 고리로 바뀜 · 보라 줄 예고: T1 · H1 · D1 · D3 = 보스 북쪽 · T2 · H2 · D2 · D4 = 남쪽에 붙음.',
              '[퇴거 강행] 가운데에서 11m 밀려남: 북쪽 · 남쪽 안전한 칸으로 들어감.',
              '[아르케] 보라 거울에서 폭 10m 줄이 터짐: 북쪽 · 남쪽 칸에서 넷씩 모임.',
              '[내면의 빛] 안쪽 13m가 터짐 · 동시에 추가 기소: H1 · H2에게 넷씩 쉐어.'
            ],
            seq: [
              { s: '거울', cast: '마법진 전개', by: TM, mv: CLK(30), face: 0, mk: [] },
              { s: '붙기', cast: '퇴거 강행', by: TM, mv: KBNS, face: 0 },
              { s: '넉백', cast: '퇴거 강행', by: TM, face: 0, kb: { from: C0, d: 55, arrow: true } },
              { s: '줄', cast: '아르케', by: SP, mv: NS, face: 0 },
              { s: '4인 쉐어', cast: '내면의 빛', by: TM, face: 0, mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: RL(), sw: { 0: '노란 고리로 시전하면 노란 거울이 쏘니 보라 거울이 만나는 쪽으로.', 4: '퇴거 때 보라 고리였다면 보스 둘레 8m 안으로 들어가 대각 짝과 둘씩.' },
            kp: ['보스 고리와 반대색 거울', '넉백 뒤 노랑 · 보라'] },

          { h: '계율의 환영 ①: 대각 분신 줄 → 보라 줄 자리 → 보스 분할 강행', en: 'Shadowed Messengers · Divisive Ruling · Divisive Overruling', cast: '계율의 환영',
            d: [...D0(), CL(0, 315, '빛', 1, 5), CL(1, 45, '어둠', 1, 5), RG(LT, 2, 6), LINE(135, 80, 2, 'warn'), LINE(45, 80, 2, 'warn'), LINE(135, 80, 3, 'bad'), LINE(45, 80, 3, 'bad'), LINE(135, 130, 4, 'warn', 4, { c: LT }), ...SIDES(45, 4, 'warn', 4, { c: DK }), LINE(135, 130, 5, 'bad'), ...SIDES(45, 5, 'bad'), LINE(90, 80, 5, 'bad'), LINE(90, 130, 6, 'bad'), ...LAW(SNF.H1, SNF.H2, 6)],
            cap: '계율의 환영 = 이웃한 두 대각에 분신 둘(노랑 하나 · 보라 하나)이 분할 집행 → 서 · 동에서 첫 줄을 피하고 방금 터진 보라 줄 자리로 · 그 사이 보스도 분할 강행(그림: 서쪽을 보고 노랑) → 노랑이면 남 · 북 바깥 넷씩 / 보라면 안쪽 둘씩',
            start: 0,
            steps: [
              '[계율의 환영] 북서 노란 분신 · 북동 보라 분신(예시): T1은 보스를 서쪽으로 돌리고 서쪽 · 동쪽에 넷씩.',
              '[분할 집행] 두 분신이 대각 줄을 겨눔 · 보스도 노란 고리(예시)로 분할 강행 시전: 자리 유지.',
              '[분할 집행] 대각 두 줄이 터짐: 서쪽 · 동쪽에서 무사.',
              '[기술 대비] 노란 줄은 넓어지고 보라 줄은 양옆이 터질 차례: 방금 터진 보라 줄의 남서 끝 · 북동 끝으로.',
              '[분할 강행] 분신의 뒤 장판과 보스의 가로 줄이 터짐: 남서 · 북동 끝에서 무사.',
              '[빛의 폭발] 보스 줄이 폭 26m로 넓어짐 · 추가 기소: 남쪽 H1 · 북쪽 H2에게 넷씩 쉐어.'
            ],
            seq: [
              { s: '분신 둘', cast: '계율의 환영', by: TM, mv: WE, face: 270, mk: [] },
              { s: '대각 줄', cast: '분할 집행', by: IL, face: 270 },
              { s: '터짐', cast: '분할 집행', by: IL, face: 270 },
              { s: '보라 자리', mv: SWNE, face: 270 },
              { s: '뒤 장판', cast: '분할 강행', by: TM, face: 270 },
              { s: '4인 쉐어', cast: '빛의 폭발', by: TM, mv: SNF, face: 270, mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: [['보스를 서쪽으로', '서 → 남서 → 남'], ['동 → 북동 → 북', ''], ['서 → 남서 → 남', ''], ['동 → 북동 → 북', ''], ['서 → 남서 → 남', ''], ['동 → 북동 → 북', ''], ['서 → 남서 → 남', ''], ['동 → 북동 → 북', '']],
            sw: { 3: '보라 분신이 북서였다면 북서 끝 · 남동 끝이 자리.', 5: '보스가 보라 고리였다면 보스 둘레 안쪽에서 대각 짝과 둘씩.' },
            kp: ['서 · 동 → 보라 줄 자리', '이어서 보스 분할 강행'] },

          { h: '계율의 환영 ②: 보라 줄 탱커 = 분신 앞 · 나머지 = 가운데 쉐어 → 탱커 자리로', en: 'Upheld Ruling ×2 · Lightburst · Dark Perimeter', cast: '확정 집행',
            d: [...D0(), CL(0, 270, '어둠', 1, 4), CL(1, 90, '빛', 1, 4), TE(IL, 'T1', P(270, 106), UPC.T1, 1, 2, DK), TE(NM(IL, 1), 'H2', P(90, 106), UPC.H2, 1, 2, LT), ON('T1', UPC.T1, 65, 2, 'bad', 2, { c: TBC }), ZC([27, 0], 30, 2, 'buf', 2, { c: LT }), ZC(UPC.H2, 65, 3, 'warn'), DN(UPC.T1, 40, 200, 3, 'warn'), ZC(UPC.H2, 65, 4, 'bad'), DN(UPC.T1, 40, 200, 4, 'bad'), ...RAY(SPR, 5, 'warn')],
            cap: '새 분신 둘 = 보라 줄(탱커 하나 · 13m 탱버) + 노란 줄(탱커가 아닌 한 명 · 6m 쉐어) → 보라 줄 탱커는 보라 분신 앞 끝 · 나머지 일곱은 가운데 → 곧바로 노란 쪽은 13m 원 · 보라 쪽은 8m 밖 도넛 → 탱커가 맞은 자리만 안전 → 이어서 배심 강행',
            start: 0,
            steps: [
              '[확정 집행] 서쪽 보라 분신 줄 = T1 · 동쪽 노란 분신 줄 = H2(예시): T1은 서쪽 끝 · 나머지는 가운데 조금 동쪽에 모임.',
              '[확정 집행] T1 = 반지름 13m 강한 공격 · H2 = 일곱이 쉐어(반지름 6m): 서로 멀리 떨어져 무사.',
              '[기술 대비] 쉐어 자리는 13m 원 · 탱커 자리는 바깥 도넛 예고: 모두 T1이 있던 서쪽 끝으로 달림.',
              '[빛 분출] 두 장판이 함께 터짐: T1 둘레 8m 안에서 무사.',
              '[배심 강행] 곧바로 이어짐: 여덟 방향 산개 자리로 → 고리 색대로 처리 → 스틱스 6회.'
            ],
            seq: [
              { s: '두 줄', cast: '확정 집행', by: IL, mv: UPC, face: 270, mk: ['T1', 'H2'], mkc: { T1: DK, H2: LT } },
              { s: '탱버 · 쉐어', cast: '확정 집행', by: IL, face: 270, mk: ['T1', 'H2'], mkc: { T1: TBC, H2: LT } },
              { s: '서쪽 끝', mv: UPW, face: 270, mk: [] },
              { s: '터짐', cast: '빛 분출', by: IL, face: 270 },
              { s: '배심', cast: '배심 강행', by: TM, mv: SPR, face: 0, mk: R8, mkc: LT }
            ],
            roles: [['보라 줄 = 분신 앞', '방어 기술'], ['보라 줄이면 분신 앞', '아니면 쉐어'], ['쉐어 → 탱커 자리', ''], ['쉐어 → 탱커 자리', ''], ['쉐어 → 탱커 자리', ''], ['쉐어 → 탱커 자리', ''], ['쉐어 → 탱커 자리', ''], ['쉐어 → 탱커 자리', '']],
            sw: { 0: '쉐어 무리가 서쪽에 치우치면 13m 탱버에 함께 맞음.', 2: '쉐어를 맞자마자 출발 → 4초 뒤 터짐.' },
            kp: ['맞은 뒤 탱커 자리로'] },

          { h: '빛의 급류 = 화살표 색으로 안전한 6분의 1 찾기 → 분할 강행', en: 'Lightstream · Divisive Overruling', cast: '빛의 급류',
            d: [...D0(), ...CYL(1, 5), ...BEAM(0, 2, 'warn'), ...BEAM(0, 3), ...BEAM(3, 4), ...BEAM(6, 5), RG(LT, 6, 7), LINE(90, 80, 6, 'warn'), LINE(90, 130, 7, 'bad'), ...LAW(N4[1], S4[1], 7)],
            cap: '빛의 급류 = 가장자리에 방향마법진 셋 → 폭 10m 줄을 10도씩 일곱 번 돌리며 쏨 · 주황 = 시계 방향 · 파랑 = 반시계 방향 · 같은 색 둘을 위쪽(12시)으로 보면 파랑 둘 = 왼쪽 · 주황 둘 = 오른쪽이 안전 · 끝나면 보스가 무작위 한 명을 보고 분할 강행',
            start: 0,
            steps: [
              '[빛의 급류] 북서 · 북동에 파란 화살표 · 남쪽에 주황 화살표(예시): 같은 색 둘이 있는 북쪽을 위로 봄.',
              '[기술 대비] 파랑이 둘이라 왼쪽: 모두 서쪽 끝 가까이로 모임.',
              '[빛의 급류] 첫 줄 셋이 터짐: 줄 사이 서쪽에서 무사.',
              '[빛의 급류] 10도씩 돌며 이어짐: 줄이 서쪽에서 멀어지니 그대로.',
              '[빛의 급류] 일곱째 줄: 끝날 때까지 자리 유지.',
              '[분할 강행] 보스가 서쪽(예시)을 봄 · 노란 고리: 보스를 보고 왼쪽(북) = T1 · H1 · D1 · D3 / 오른쪽(남) = T2 · H2 · D2 · D4.',
              '[빛의 폭발] 가운데 줄에 이어 폭 26m로 터짐 · 추가 기소: 북쪽 · 남쪽에서 넷씩 쉐어.'
            ],
            seq: [
              { s: '화살표', cast: '빛의 급류', by: TM, mv: CLK(32), face: 0, mk: [] },
              { s: '서쪽', mv: LSW, face: 0 },
              { s: '첫 줄', cast: '빛의 급류', by: CY, face: 0 },
              { s: '회전', cast: '빛의 급류', by: CY, face: 0 },
              { s: '일곱째', cast: '빛의 급류', by: CY, face: 0 },
              { s: '분할', cast: '분할 강행', by: TM, mv: NS, face: 270 },
              { s: '4인 쉐어', cast: '빛의 폭발', by: TM, face: 270, mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: RL(), sw: { 1: '주황이 둘이면 그 둘을 위로 보고 오른쪽.', 5: '보라 고리면 첫 줄 뒤에 안으로 들어가 대각 짝과 둘씩.' },
            kp: ['파랑 둘 = 왼쪽', '주황 둘 = 오른쪽'] }
        ] },

      { id: 'pd11s3', name: '빛과 어둠의 조정 · 어둠의 급류', color: DK,
        wake: '탱커 · 힐러마다 딜러 한 명과 줄이 이어짐. 조정이 끝날 때까지 줄 길이를 지키며 앞에서 배운 기술을 풂.',
        cards: [
          { h: '빛과 어둠의 조정: 같은 색 줄 = 멀리 · 두 색 줄 = 가까이 → 구슬 피하기', en: 'Dark and Light · Arcane Revelation (orbs) · Unlucky Lot', cast: '빛과 어둠의 조정',
            d: [...D0(), ...DLT(DL0, 1), ...ORB(4, 5), RG(DK, 4, 5), ...LOT([90, 270], 4, 'warn'), ...LOT([90, 270], 5, 'bad')],
            cap: '빛과 어둠의 조정 = 줄 넷 · 노란 줄(둘 다 빛) · 보라 줄(둘 다 어둠) = 약 20m 넘게 멀리 · 두 색 줄(하나는 빛 · 하나는 어둠) = 약 7m 안으로 가까이 → 길이가 틀리면 큰 지속 피해 · 자리(예시): 탱커 · 힐러는 빛 = 서쪽 / 어둠 = 동쪽 · 딜러는 빛 = 동쪽 / 어둠 = 서쪽 · 구슬 = 보스 고리와 같은 색이 반지름 15m로 터짐 → 안전한 쪽으로 늘 시계 방향',
            start: 0,
            steps: [
              '[빛과 어둠의 조정] 줄 넷이 이어짐: 머리 위 인장 색(노랑 = 빛 · 보라 = 어둠)과 줄 색을 확인.',
              '[자리 나누기] 인장 색대로 양쪽에 넷씩: T1 · H1(빛) · D1 · D3(어둠)은 서쪽 / T2 · H2(어둠) · D2 · D4(빛)는 동쪽.',
              '[줄 길이] 줄 색대로 거리 맞추기: T1-D2 · D3-H2는 서로 끝까지 멀리 · H1-D1 · T2-D4는 바로 옆에 붙음.',
              '[마법진 전개] 구슬 넷 · 보스 보라 고리(예시) → 서쪽 · 동쪽 보라 구슬이 터질 차례: 모두 시계 방향으로 90도.',
              '[마력 폭발] 보라 구슬 둘이 반지름 15m로 터짐: 노란 구슬이 있는 북쪽 · 남쪽에서 무사.'
            ],
            seq: [
              { s: '줄 넷', cast: '빛과 어둠의 조정', by: TM, mv: DL0, face: 0, mk: R8, mkc: DLC },
              { s: '서 · 동', mv: DL1, face: 0, mk: R8, mkc: DLC },
              { s: '길이', mv: DL2, face: 0, mk: R8, mkc: DLC },
              { s: '시계 90도', cast: '마법진 전개', by: TM, mv: S(DL3, { T1: [P(315, 80), DL3.T1], D3: [P(312, 80), DL3.D3], D2: [P(135, 80), DL3.D2], H2: [P(132, 80), DL3.H2], H1: [P(312, 62), DL3.H1], D1: [P(315, 62), DL3.D1], T2: [P(132, 62), DL3.T2], D4: [P(135, 62), DL3.D4] }), face: 0, mk: [] },
              { s: '구슬', cast: '마력 폭발', by: SP, face: 0 }
            ],
            roles: [['빛 = 서 · 어둠 = 동', ''], ['빛 = 서 · 어둠 = 동', ''], ['빛 = 서 · 어둠 = 동', ''], ['빛 = 서 · 어둠 = 동', ''], ['빛 = 동 · 어둠 = 서', ''], ['빛 = 동 · 어둠 = 서', ''], ['빛 = 동 · 어둠 = 서', ''], ['빛 = 동 · 어둠 = 서', '']],
            sw: { 2: '짝이 쓰러져도 줄은 남음 → 살아 있는 사람이 길이를 지킴.', 3: '노란 고리였다면 북쪽 · 남쪽 구슬이 터지니 서쪽 · 동쪽에 그대로.' },
            kp: ['같은 색 = 멀리', '두 색 = 붙기', '이동은 시계 방향'] },

          { h: '조정 + 배심 강행 노란 고리(빛) = 빛은 동서남북 · 어둠은 대각 → 넷씩', en: 'Dark and Light + Jury Overruling (light)', cast: '배심 강행',
            d: [...D0(), RG(LT, 1, 4), ...DLT(DJ, 1), ...RAY(DJ, 1, 'warn'), ...RAY(DJ, 2), ...GLA(DJ, 3, 'warn'), ...GLA(DJ, 4), ...LAW(DJL.H1, DJL.H2, 4)],
            cap: '줄 길이를 지키며 여덟 방향으로 · 긴 노란 줄 = 있던 자리 바깥 · 긴 보라 줄 = 시계 방향 45도 바깥 · 두 색 줄은 안쪽에서 빛 = 시계 방향 90도 · 어둠 = 135도 → 직선 뒤 원을 피해 옆으로 넷씩',
            start: 0,
            steps: [
              '[배심 강행] 노란 고리: T1 북 · D2 남(긴 노란 줄)은 그대로 / D3 북동 · H2 남서(긴 보라 줄) / 안쪽에 H1 동 · D1 남동 · D4 서 · T2 북서.',
              '[배심 강행] 저마다 폭 8m 직선을 받음: 붙은 짝은 바로 옆 방향이라 길이 유지.',
              '[기술 대비] 맞은 자리마다 원 예고: 북쪽 넷(T1 · D3 · H1 · D1)은 동쪽 끝 · 남쪽 넷(D2 · H2 · D4 · T2)은 서쪽 끝으로.',
              '[추가 기소] 환영 글레어 원이 터짐 · 동시에 추가 기소: H1 · H2에게 넷씩 쉐어.'
            ],
            seq: [
              { s: '여덟 방향', cast: '배심 강행', by: TM, mv: DJ, face: 0, mk: R8, mkc: DLC },
              { s: '직선', cast: '배심 강행', by: TM, face: 0, mk: R8, mkc: DLC },
              { s: '동 · 서', mv: DJL, face: 0, mk: [] },
              { s: '4인 쉐어', cast: '추가 기소', by: TM, face: 0, mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: RL(), why: { D3: '어둠 인장은 늘 대각이라 빛 인장과 방향이 겹치지 않음.' },
            sw: { 2: '긴 줄 짝은 서로 반대쪽 끝에 가야 줄이 안 짧아짐.' },
            kp: ['빛 = 동서남북', '어둠 = 대각'] },

          { h: '조정 + 배심 강행 보라 고리(어둠) = 도넛 사이에서 둘씩', en: 'Dark and Light + Jury Overruling (dark)', cast: '배심 강행',
            d: [...D0(), RG(DK, 1, 4), ...DLT(DJ, 1), ...RAY(DJ, 1, 'warn'), ...RAY(DJ, 2), ...GLO(DJ, 3, 'warn'), ...GLO(DJ, 4), ...SEN(DJD, 4)],
            cap: '같은 여덟 자리에서 직선을 받고 · 긴 줄 = 빛이 시계 방향 45도 옆 어둠의 도넛 구멍으로 가서 둘 · 두 색 줄 = 짝끼리 도넛 바깥 가장자리로 나가서 둘',
            start: 0,
            steps: [
              '[배심 강행] 보라 고리: 빛 = 동서남북 · 어둠 = 대각으로 같은 자리.',
              '[배심 강행] 저마다 폭 8m 직선을 하나씩 받음: 옆 사람 줄에 걸치지 않게.',
              '[기술 대비] 맞은 자리마다 도넛 예고: T1은 D3의 구멍 · D2는 H2의 구멍 / H1-D1은 동남동 끝 · T2-D4는 서북서 끝으로.',
              '[추가 선고] 환영 다크 도넛이 터짐 · 동시에 추가 선고: 딜러마다 둘씩 쉐어(반지름 3m).'
            ],
            seq: [
              { s: '여덟 방향', cast: '배심 강행', by: TM, mv: DJ, face: 0, mk: R8, mkc: DLC },
              { s: '직선', cast: '배심 강행', by: TM, face: 0, mk: R8, mkc: DLC },
              { s: '구멍 · 끝', mv: DJD, face: 0, mk: [] },
              { s: '2인 쉐어', cast: '추가 선고', by: TM, face: 0, mk: DPS, mkc: DK }
            ],
            roles: RL(), sw: { 2: '두 색 줄 짝은 함께 움직여 줄이 길어지지 않게.' },
            kp: ['긴 줄 = 어둠 자리 구멍', '짧은 줄 = 바깥 끝'] },

          { h: '조정 + 분할 강행 → 조정 = 줄 길이를 지킨 채 넷씩 또는 둘씩', en: 'Dark and Light + Divisive Overruling → Emissary’s Will', cast: '분할 강행',
            d: [...D0(), RG(DK, 1, 4), ...DLT(DVW, 1, 4), LINE(0, 80, 1, 'warn'), LINE(0, 80, 2, 'bad'), ...SIDES(0, 3, 'warn'), ...SIDES(0, 4, 'bad'), ...SEN(DV, 4)],
            cap: '보스 머리가 돌아가니 줄 방향을 보고 가까운 옆으로(이동은 시계 방향) · 노랑 = 그대로 양쪽 바깥 끝에서 넷씩 · 보라 = 안으로 들어가 보스를 보고 왼쪽 = 짧은 줄 짝 · 오른쪽 = 긴 줄끼리 둘씩 · 조정 = 부조화의 낙인이 남은 사람은 바로 쓰러짐 → 끝날 때까지 줄 길이 유지',
            start: 0,
            steps: [
              '[분할 강행] 보라 고리(예시) · 줄 예고: T1 · D3 · H1 · D1은 동쪽 · D2 · H2 · D4 · T2는 서쪽에서 기다림.',
              '[분할 강행] 가운데 줄이 터짐: 옆에 서 있어 무사.',
              '[기술 대비] 가운데로 들어가 둘씩: 보스를 보고 왼쪽 = 짧은 줄(H1-D1 · T2-D4) / 오른쪽 = 긴 줄(T1 · D3 = 북쪽 끝 · D2 · H2 = 남쪽 끝).',
              '[어둠의 충격] 양옆이 터짐 · 동시에 추가 선고: 딜러마다 둘씩 쉐어.',
              '[조정] 줄이 사라짐: 부조화의 낙인이 없는 여덟 모두 무사 → 스틱스 7회 준비.'
            ],
            seq: [
              { s: '보라 고리', cast: '분할 강행', by: TM, mv: DVW, face: 0, mk: R8, mkc: DLC },
              { s: '가운데', cast: '분할 강행', by: TM, face: 0, mk: R8, mkc: DLC },
              { s: '안으로', mv: DV, face: 0, mk: [] },
              { s: '2인 쉐어', cast: '어둠의 충격', by: TM, face: 0, mk: DPS, mkc: DK },
              { s: '조정', cast: '조정', by: TM, mv: STK, face: 0, tint: FLASH, mk: [] }
            ],
            roles: RL(), sw: { 0: '노란 고리면 끝까지 바깥에서 넷씩 → 안으로 들어가지 않음.', 4: '디버프가 사라지기 전에 먼저 움직이면 줄 길이가 틀어짐.' },
            kp: ['짧은 줄 = 왼쪽', '긴 줄 = 오른쪽', '조정까지 길이 유지'] },

          { h: '어둠의 급류 + 빛 폭탄 = 도는 원 셋을 따라 돌며 산개', en: 'Dark Current · Blinding Light', cast: '어둠의 급류',
            d: [...D0(), ...DC(0, 1, 'warn'), ...DC(0, 2), ...DC(2, 2, 'warn'), ...DC(2, 3), ...DC(4, 3, 'warn'), ...DC(4, 4), ...R8.map(r => ON(r, DCP(4)[r], 30, 4, 'bad', 4, { c: LT })), ...DC(7, 5)],
            cap: '어둠의 급류 = 가운데 + 양쪽 13m에 반지름 8m 원 셋 → 가운데를 축으로 22.5도씩 여덟 번 돌며 터짐 · 바닥에 도는 빛 무늬로 방향을 봄 · 빛 폭탄 = 저마다 반지름 6m 원 → 서쪽 조 · 동쪽 조가 안쪽(탱커 · 근접) · 바깥쪽(힐러 · 원거리)으로 벌어져 함께 돎',
            start: 0,
            steps: [
              '[어둠의 급류] 가운데 · 북쪽 · 남쪽에 원 예고(예시 · 시계 방향): 서쪽 = T1 · D1 안쪽 · H1 · D3 바깥 / 동쪽 = T2 · D2 안쪽 · H2 · D4 바깥.',
              '[어둠의 급류] 첫 원 셋이 터짐 · 다음 자리는 시계 방향: 원과 같은 빠르기로 돌기 시작.',
              '[빛 폭탄] 여덟 모두에게 표식 · 원은 계속 돎: 안쪽 · 바깥쪽 간격을 유지하며 따라 돎.',
              '[빛 폭탄] 저마다 반지름 6m 원이 터짐: 앞뒤 원 사이에서 벌어진 채 무사.',
              '[어둠의 급류] 여덟째 원까지 이어짐: 끝까지 같은 방향으로 돌기.'
            ],
            seq: [
              { s: '원 셋', cast: '어둠의 급류', by: TM, mv: DCP(0), face: 0, mk: [] },
              { s: '첫 타', cast: '어둠의 급류', by: TM, face: 0 },
              { s: '표식', cast: '빛 폭탄', by: TM, mv: DCP(2), face: 0, mk: R8, mkc: LT },
              { s: '빛 폭탄', cast: '빛 폭탄', by: TM, mv: DCP(4), face: 0, mk: R8, mkc: LT },
              { s: '여덟째', cast: '어둠의 급류', by: TM, mv: DCP(7), face: 0, mk: [] }
            ],
            roles: [['서쪽 안', ''], ['동쪽 안', ''], ['서쪽 바깥', ''], ['동쪽 바깥', ''], ['서쪽 안', ''], ['동쪽 안', ''], ['서쪽 바깥', ''], ['동쪽 바깥', '']],
            sw: { 1: '반시계 방향이면 좌우만 바꿔 같은 방법.' },
            kp: ['원이 도는 방향으로 함께', '안쪽 · 바깥쪽 산개'] }
        ] },

      { id: 'pd11s4', name: '이법의 환영', color: '#c86ad8',
        wake: '거울 · 구슬 · 확정 집행 · 탑 · 분할 집행 · 퇴거 강행이 한 번에 이어짐. 앞에서 배운 것만 차례로 떠올리면 됨.',
        cards: [
          { h: '이법의 환영 ①: 거울 + 구슬 = 반대색 자리 → 탱버 · 쉐어 → 탱커 곁으로', en: 'Letter of the Law · Twofold Revelation · Upheld Ruling', cast: '이중 마법진 전개',
            d: [...D0(), CL(0, 315, '빛', 1, 6), CL(1, 45, '어둠', 1, 6), TE(NM(IL, 1), 'T1', P(45, 106), LW1.T1, 2, 4, DK), TE(IL, 'H2', P(315, 106), LW1.H2, 2, 4, LT), ...MIR(2, 3), ...ORB(2, 3, [[315, '어둠'], [45, '빛'], [225, '빛'], [135, '어둠']], 8), RG(DK, 2, 3), ...ARCH('어둠', 2, 'warn', 2), ...ARCH('어둠', 3, 'bad', 3), ...LOT([315, 135], 2, 'warn'), ...LOT([315, 135], 3, 'bad'),
              ON('T1', LW2.T1, 65, 4, 'bad', 4, { c: TBC }), ZC(LWC, 30, 4, 'buf', 4, { c: LT }), ZC(LWC, 65, 5, 'warn'), DN(LW2.T1, 40, 200, 5, 'warn'), ZC(LWC, 65, 6, 'bad'), DN(LW2.T1, 40, 200, 6, 'bad')],
            cap: '이법의 환영 → 탱커는 북쪽 · 나머지는 남쪽 → 보라 줄 탱커만 북쪽에 남고 다른 탱커는 남쪽에 합류 · 이중 마법진 전개 = 거울과 구슬이 함께 → 보스 고리와 반대색 거울 · 구슬이 겹치는 곳(그림: 보스 보라 → 노란 구슬 쪽) · 이어서 13m 탱버 + 쉐어 → 13m 원 + 도넛 → 탱커 곁',
            start: 0,
            steps: [
              '[이법의 환영] 북서 노란 분신 · 북동 보라 분신: 두 탱커는 북쪽을 살피고 나머지는 남쪽(그림은 줄이 이어질 T1만 북쪽).',
              '[이중 마법진 전개] 보스 보라 고리(예시) · 보라 줄 = T1 · 노란 줄 = H2: T1은 북쪽 노란 구슬 옆 · 나머지는 남쪽 노란 구슬 옆.',
              '[마력 폭발] 보라 거울 줄과 보라 구슬이 함께 터짐: 노란 구슬 옆에서 무사.',
              '[확정 집행] 탱버와 쉐어가 동시에: T1은 가운데 가까이로 와 13m 탱버 · 나머지 일곱은 그 자리에서 H2 쉐어.',
              '[기술 대비] 쉐어 자리 13m 원 · T1 둘레 도넛 예고: 모두 T1 곁으로 달림.',
              '[빛 분출] 두 장판이 함께 터짐: T1 둘레 8m 안에서 무사.'
            ],
            seq: [
              { s: '북 · 남', cast: '이법의 환영', by: TM, mv: LW0, face: 0, mk: [] },
              { s: '거울 · 구슬', cast: '이중 마법진 전개', by: TM, mv: LW1, face: 0, mk: ['T1', 'H2'], mkc: { T1: DK, H2: LT } },
              { s: '터짐', cast: '마력 폭발', by: SP, face: 0, mk: ['T1', 'H2'], mkc: { T1: DK, H2: LT } },
              { s: '탱버 · 쉐어', cast: '확정 집행', by: IL, mv: { T1: LW2.T1 }, face: 0, mk: ['T1', 'H2'], mkc: { T1: TBC, H2: LT } },
              { s: 'T1 곁', mv: LW3, face: 0, mk: [] },
              { s: '터짐', cast: '빛 분출', by: IL, face: 0 }
            ],
            roles: [['보라 줄 = 북쪽', '가운데 가까이서 탱버'], ['줄 없으면 남쪽 합류', ''], ['남쪽 → 탱커 곁', ''], ['남쪽 → 탱커 곁', ''], ['남쪽 → 탱커 곁', ''], ['남쪽 → 탱커 곁', ''], ['남쪽 → 탱커 곁', ''], ['남쪽 → 탱커 곁', '']],
            sw: { 1: '보스가 노란 고리면 보라 거울 · 보라 구슬이 안전.', 3: 'T1이 너무 남쪽으로 오면 쉐어 무리가 탱버에 맞음.' },
            kp: ['반대색 구슬 옆', '맞은 뒤 탱커 곁'] },

          { h: '이법의 환영 ②: 2인 탑 넷 → 대각 줄 → 보라 줄 자리 → 넉백 → 쉐어', en: 'Heart of Judgment · Divisive Ruling · Dismissal Overruling', cast: '형률의 파동',
            d: [...D0(), ...TWR.map(p => ZC(p, 20, 1, 'safe', 1, { c: '#5ad0b0' })), CL(0, 315, '빛', 2, 5), CL(1, 45, '어둠', 2, 5), LINE(135, 80, 2, 'warn'), LINE(45, 80, 2, 'warn'), LINE(135, 80, 3, 'bad'), LINE(45, 80, 3, 'bad'), LINE(135, 130, 4, 'warn', 4, { c: LT }), ...SIDES(45, 4, 'warn', 4, { c: DK }), LINE(135, 130, 5, 'bad'), ...SIDES(45, 5, 'bad'), RG(LT, 6, 8), ZC(C0, 65, 8, 'bad'), ...LAW(SNF.H1, SNF.H2, 8)],
            cap: '형률의 파동 = 대각 네 곳에 2인 탑(반지름 4m) → 안쪽에서 모였던 자리에서 바로 짝과 함께 밟음 · 하나를 비우면 큰 전체 피해 · 둘을 비우면 전멸 → 새 분신 둘의 분할 집행(계율의 환영과 같은 방법) → 퇴거 강행(그림: 노랑)',
            start: 0,
            steps: [
              '[형률의 파동] 대각 탑 넷이 터질 차례: 북서 H1 · D3 / 북동 T1 · D4 / 남서 T2 · D1 / 남동 H2 · D2가 둘씩 밟음.',
              '[분할 집행] 북서 노란 분신 · 북동 보라 분신이 대각 줄을 겨눔: 탑에서 나와 서쪽 · 동쪽에 넷씩.',
              '[분할 집행] 대각 두 줄이 터짐: 서쪽 · 동쪽에서 무사.',
              '[기술 대비] 노란 줄은 넓어지고 보라 줄은 양옆이 터질 차례: 보라 줄의 남서 끝 · 북동 끝으로.',
              '[빛의 폭발] 분신의 뒤 장판이 터짐: 보라 줄 자리에서 무사.',
              '[퇴거 강행] 노란 고리(예시) · 넉백 시전: 남쪽 · 북쪽에서 보스 가까이 붙음.',
              '[퇴거 강행] 11m 밀려남(넉백 방지로 버텨도 됨): 남쪽 · 북쪽 바깥에 멈춤.',
              '[내면의 빛] 안쪽 13m가 터짐 · 추가 기소: 남쪽 H1 · 북쪽 H2에게 넷씩 쉐어.'
            ],
            seq: [
              { s: '탑 넷', cast: '형률의 파동', by: TM, mv: TWP, face: 0, mk: [] },
              { s: '대각 줄', cast: '분할 집행', by: IL, mv: WE, face: 270 },
              { s: '터짐', cast: '분할 집행', by: IL, face: 270 },
              { s: '보라 자리', mv: SWNE, face: 270 },
              { s: '뒤 장판', cast: '빛의 폭발', by: IL, face: 270 },
              { s: '붙기', cast: '퇴거 강행', by: TM, mv: KBSN, face: 270 },
              { s: '넉백', cast: '퇴거 강행', by: TM, face: 270, kb: { from: C0, d: 55, arrow: true } },
              { s: '4인 쉐어', cast: '내면의 빛', by: TM, mv: SNF, face: 270, mk: ['H1', 'H2'], mkc: LT }
            ],
            roles: [['북동 탑', '서쪽 조'], ['남서 탑', '동쪽 조'], ['북서 탑', '서쪽 조'], ['남동 탑', '동쪽 조'], ['남서 탑', '서쪽 조'], ['남동 탑', '동쪽 조'], ['북서 탑', '서쪽 조'], ['북동 탑', '동쪽 조']],
            sw: { 5: '넉백이 빠르게 오니 넉백 방지를 이때 쓰는 파티가 많음.', 7: '보라 고리였다면 안쪽 8m로 들어가 대각 짝과 둘씩.' },
            kp: ['탑 = 2인 짝', '분신은 계율과 같음', '넉백 뒤 쉐어'] }
        ] },

      { id: 'pd11s5', name: '마무리 · 격노', color: TBC,
        wake: '새 기술은 없음. 스틱스 8회 뒤로는 아는 기술만 이어지다가 궁극의 조정으로 끝남.',
        cards: [
          { h: '마무리: 스틱스 8회 → 빛의 급류 → 디케 → 배심 강행 → 궁극의 조정 전에 처치', en: 'Styx ×8 → Lightstream → Dike → Jury → Ultimate Verdict', cast: '궁극의 조정',
            d: [...D0(), ON('H1', STK.H1, 30, 1, 'buf', 1, { c: '#d86ab8' }), ...CYL(2, 2), ...BEAM(0, 2), TE(TM, 'T1', C0, [-26, -30], 3, 3, TBC), TE(TM, 'T2', C0, [26, -30], 3, 3, TBC), RG(LT, 4, 4), ...RAY(SPR, 4)],
            cap: '스틱스 8회(약 9분 22초) → 빛의 급류 + 분할 강행 → 디케 → 배심 강행 → 에우노미아 → 궁극의 조정(약 11분 2초 시작 · 시전 10초) = 격노 → 시전이 끝나기 전에 처치',
            start: 0,
            steps: [
              '[스틱스] 여덟 번 연속 쉐어: 남은 광역 경감을 모두 겹쳐 씀.',
              '[빛의 급류] 같은 색 둘을 위로 봄: 파랑 둘 = 왼쪽(그림 서쪽) · 주황 둘 = 오른쪽 → 이어서 분할 강행.',
              '[디케] 두 탱커가 두 번 받음: 첫 타 뒤 도발로 교대하거나 무적.',
              '[배심 강행] 여덟 방향 산개: 직선 뒤 노랑이면 넷씩 · 보라면 둘씩.',
              '[에우노미아] 마지막 전체 피해 + 출혈: 치유는 최소로 하고 공격을 몰아침.',
              '[궁극의 조정] 격노 시전(10초): 끝나면 전멸이니 그 전에 처치.'
            ],
            seq: [
              { s: '8회 쉐어', cast: '스틱스', by: TM, mv: STK, face: 'H1', mk: ['H1'], mkc: '#d86ab8', tint: FLASH },
              { s: '급류', cast: '빛의 급류', by: CY, mv: LSW, face: 0, mk: [] },
              { s: '탱버', cast: '디케', by: TM, mv: S(HOME, { T1: [-26, -30], T2: [26, -30] }), face: 'T2', aggro: { [TM]: 'T2' }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '산개', cast: '배심 강행', by: TM, mv: SPR, face: 'T1', mk: R8, mkc: LT },
              { s: '전체', cast: '에우노미아', by: TM, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '격노', cast: '궁극의 조정', by: TM, face: 'T1', tint: { c: '#c02030', a: 0.26 }, tg: TGT(TM) }
            ],
            roles: RL(), sw: { 5: '시전이 끝날 때 살아 있으면 모두 쓰러짐.' },
            kp: ['격노 전 처치'] }
        ] }
    ]),
    GL: [
      ['고리 색', '어디로 · 몇 명?', '노랑 = 바깥 넷씩 · 보라 = 안쪽 둘씩.'],
      ['배심 강행(보라)', '누가 움직여?', '딜러는 제자리 · 탱커 · 힐러가 시계 방향 한 칸.'],
      ['마법진 전개', '어느 색이 안전?', '보스 고리와 반대색 거울 · 구슬.'],
      ['빛의 급류', '왼쪽? 오른쪽?', '같은 색 둘을 위로 → 파랑 = 왼쪽 · 주황 = 오른쪽.'],
      ['조정 줄', '길이는?', '같은 색 = 20m 넘게 · 두 색 = 7m 안.'],
      ['계율 · 이법', '맞은 뒤엔?', '보라 줄 탱커가 있던 자리로.'],
      ['탑', '누구랑?', '2인 짝 그대로 대각 탑.']
    ],
    EV: [
      ['pd11s0', 16, '에우노미아', 'aoe', null, 0, 2],
      ['pd11s0', 26, '디케', 'tb', 'T1', 0, 4],
      ['pd11s1', 62, '확정 강행', 'big', null, 0, 2],
      ['pd11s1', 94, '스틱스', 'big', null, 4, 2],
      ['pd11s2', 126, '추가 기소', 'stack', null, 0, 5],
      ['pd11s2', 174, '추가 기소', 'stack', null, 1, 6],
      ['pd11s2', 180, '확정 집행', 'tb', 'T1', 2, 2],
      ['pd11s2', 203, '스틱스', 'big', null, null, 0],
      ['pd11s2', 257, '에우노미아', 'aoe', null, null, 0],
      ['pd11s2', 271, '확정 강행', 'big', null, null, 0],
      ['pd11s3', 361, '스틱스', 'big', null, null, 0],
      ['pd11s3', 380, '디케', 'tb', 'T1', null, 0],
      ['pd11s3', 412, '빛 폭탄', 'aoe', null, 4, 4],
      ['pd11s3', 446, '확정 강행', 'big', null, null, 0],
      ['pd11s3', 484, '에우노미아', 'aoe', null, null, 0],
      ['pd11s4', 530, '확정 집행', 'tb', 'T1', 0, 4],
      ['pd11s4', 538, '폭발', 'aoe', null, 1, 2],
      ['pd11s5', 562, '스틱스', 'big', null, 0, 1],
      ['pd11s5', 620, '디케', 'tb', 'T1', 0, 3],
      ['pd11s5', 656, '에우노미아', 'aoe', null, 0, 5]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '천옥편 영웅 3층 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 941 마의 전당 판데모니움: 천옥편(영웅) 3 · 테미스(BNpcName 12388) · 테미스의 환영(12389) · 입체마법진(12390 거울 · 구슬) · 방향마법진(12391) · 에우노미아(822B) · 디케(822D · 822E) · 배심 강행(81E6 · 81E7 폭 8m) · 환영 글레어(5m) · 환영 다크(2~9m) · 추가 기소(81FC 6m) · 추가 선고(81FD 3m) · 확정 강행(87D3 6m · 87D4 13m) · 분할 강행(81EC · 81ED · 87B3 · 87B4 폭 16m) · 빛의 폭발(폭 26m) · 어둠의 충격 · 스틱스(8217 6m) · 마법진 전개(820D~8210) · 아르케(8213 · 8214 폭 10m) · 마력 폭발(8215 · 8216 15m) · 퇴거 강행(8784 · 8785 넉백 11m) · 계율의 환영(8219) · 분할 집행(821C) · 확정 집행(8221) · 빛 분출(8224 13m) · 어둠의 둘레(8225 8~50m) · 빛의 급류(8203 · 8207 폭 10m) · 빛과 어둠의 조정(81FE) · 조정(8202) · 어둠의 급류(8204 · 8209 8m) · 빛 폭탄(8229 6m) · 이법의 환영(87D2) · 이중 마법진 전개(8211 · 8212) · 형률의 파동(8226) · 폭발(8227 4m) · 궁극의 조정(822C).'
      + ' 자료: 영문 위키(영웅 · 처리) · 공개 타임라인(cactbot p11s) · 공개 모듈(BossmodReborn P11S: 급류 회전 10도 · 22.5도 · 탑 11.5m · 줄 자리) · 한국 공략 글(서 = MT조 · 동 = ST조 · 줄 자리 · 이법 순서) · 일본 공략 글(짧은 줄 왼쪽 · 긴 줄 오른쪽).'
      + ' 확인 못 함: 조정 줄의 정확한 기준 거리(모듈 자리 13m · 7m 로 미루어 약 20m · 7m) · 구슬이 놓이는 정확한 거리(그림 15m) · 방향마법진 · 거울 · 분신의 정확한 거리(그림 가장자리 바깥) · 짧은 줄 두 쌍에서 어느 역할이 빛인지(위키와 한국 공략 그림이 달라 그림 쪽을 따름) · 줄 · 고리 색 · 방향은 예시 · 징 자리는 예시.'
      + ' 엔진 바람: 보스 몸 둘레 고리가 색을 바꾸는 모습 · 바닥에 도는 화살표(급류 방향) 표시 · 줄 길이가 맞을 때 색이 바뀌는 모습.'
  });
})();
