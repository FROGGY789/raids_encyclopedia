/* notes-ew-p3.js — 마의 전당 판데모니움: 변옥편 3 + 변옥편(영웅) 3 (페넥스)
 * 열쇠 pdn3 · pdns3 · 페이즈 pd3n0~pd3n2 · pd3s0~pd3s3 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 806 · 807 · BNpcName 10720 페넥스 · 10721 화령조 · 10722~10724 양염조 · 10725 염령조 · 10726 어둠의 불꽃
 *       · 10727 영검의 불꽃 · 10728 어둠불꽃 회오리 · Action 6696~6706 · 6C2B · 6D82 · 6D83 · 6EDA~6EDE 한글 이름 · 범위 · Status 2550 · 2762)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p3n · p3s) · 공개 모듈(BossmodReborn P3N · P3S 자리 · 크기) · 한섭 파티 공략표(징 · 자리)
 * 지형: 반지름 20m 둥근 바닥 → 반지름 100(1m = 5) · 가장자리 불길에 닿으면 쓰러짐.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const PX = '페넥스', PXC = '#d8402a', SF = '화령조', SB = '양염조', SH = '염령조', DF = '어둠의 불꽃', FF = '영검의 불꽃', TW = '어둠불꽃 회오리', OS = '작은 불꽃', OB = '큰 불꽃';
  const DFC = '#7a5ad8', SBC = '#ff9a3a', SFC = '#ffb870', SHC = '#8a4ac8';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff9a50', a: 0.17 }, DARK = { c: '#5a3a80', a: 0.2 }, RED = '#e8553a', ORA = '#e0a030', PUR = '#8a5ad8', TBC = '#e0503a';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const ON = (r, xy, rad, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq: gq || sq, fall: 0 }, o);
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const RL = () => R8.map(() => ['', '']);
  const C0 = [0, 0];
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const BOSS = (xy = C0, o = {}) => Object.assign({ b: PX, xy, r: 9, c: PXC }, o);
  // 같은 이름 여럿: 첫째만 이름표
  const MANY = (n, pts, r, c, sq, gq, o = {}, off = 0) => pts.map((p, i) => Object.assign({ b: NM(n, i + off), xy: p, r, c }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, i + off ? { nl: 1 } : {}, typeof o === 'function' ? o(i) : o));
  const FLOOR = [{ z: 'donut', xy: C0, r1: 97.6, r2: 100.4, k: 'bad', c: '#ff5a20', env: 1 }, DN(C0, 57.4, 58.6, 0, 'shade'), DN(C0, 21.4, 22.6, 0, 'shade')];
  const MARKS = [{ m: 'A', xy: P(0, 80) }, { m: 'B', xy: P(90, 80) }, { m: 'C', xy: P(180, 80) }, { m: 'D', xy: P(270, 80) }, { m: '1', xy: P(315, 42) }, { m: '2', xy: P(45, 42) }, { m: '3', xy: P(135, 42) }, { m: '4', xy: P(225, 42) }];
  const D0 = (xy = C0, o) => [...FLOOR, BOSS(xy, o), ...MARKS];
  const DX = () => [...FLOOR, ...MARKS];
  const TE = (a, b, pa, pb, sq, gq, c = '#ffb040') => ({ te: [a, b], teP: [pa, pb], c, sq, gq });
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
  const ARC = (roles, a0, step, d, o = C0) => Object.fromEntries(roles.map((r, i) => [r, P(a0 + i * step, d, o)]));
  const ROUND = (c, rr, roles, off = 0) => Object.fromEntries(roles.map((r, i) => [r, P(off + i * 360 / roles.length, rr, c)]));
  const CLK = (d, off = 0) => ({ T1: P(0 + off, d), D2: P(45 + off, d), T2: P(90 + off, d), D4: P(135 + off, d), H2: P(180 + off, d), D3: P(225 + off, d), H1: P(270 + off, d), D1: P(315 + off, d) });
  const S = (...o) => Object.assign({}, ...o);

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · Asphodelos: The Third Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Asphodelos:_The_Third_Circle_(Savage)', '기술표 · 페이즈별 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Asphodelos: The Third Circle', 'https://ffxiv.consolegameswiki.com/wiki/Asphodelos:_The_Third_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p3s' : 'p3n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p3s' : 'p3n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P3SPhoinix' : 'P3NPhoinix'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 자리 · 줄 길이'],
    ...(savage ? [['한섭 파티 공략표(변옥편 영웅)', 'https://docs.google.com/spreadsheets/d/1VMzjx', '한국 파티가 쓰는 징 · 자리 · 순서']] : [])
  ];

  /* ---- 공통 자리 ---- */
  const HOME = { T1: [0, -26], T2: [20, -27], D1: [-26, 14], D2: [26, 14], H1: [-38, 42], H2: [38, 42], D3: [-58, 14], D4: [58, 14] };
  const INN = CLK(19); // 겁화천초 작은 원: 가운데 모임(가장자리 원 안쪽)
  const NGRP = ['T1', 'D1', 'H1', 'D3'], SGRP = ['T2', 'D2', 'H2', 'D4'];
  const NS4 = { T1: [0, -61], D1: [0, -76], H1: [-14, -90], D3: [14, -90], T2: [0, 61], D2: [0, 76], H2: [-14, 90], D4: [14, 90] };
  const RIM = CLK(88);
  const FP = a => P(a, 75); // 겁화천초 작은 원(10m) 중심 = 가운데에서 15m
  const FPS = (as, sq, k = 'bad', gq) => as.map(a => ZC(FP(a), 50, sq, k, gq));
  const ORBS = (sq, gq) => MANY(OS, [P(22.5, 32), P(142.5, 32), P(262.5, 32)], 2.6, '#ff8a3a', sq, gq);
  const ORB1 = (sq, gq) => ({ b: OB, xy: P(67.5, 34), r: 5, c: '#ff6a2a', sq, gq, out: 'fade' });
  const TB = { T1: P(315, 52), T2: P(45, 52), D1: [-14, 28], D2: [14, 28], H1: [-30, 48], H2: [30, 48], D3: [-10, 56], D4: [10, 56] };
  const SPR = CLK(84);
  // 어둠의 불꽃: 대각 넷(가운데에서 약 9m) · 두 불꽃 사이 = 동서남북
  const DFA = [315, 45, 135, 225], DFP = DFA.map(a => P(a, 44));
  const WST = { T1: [-18, -24], T2: [-36, -30], D1: [-24, 6], D2: [-28, 26], H1: [-56, 30], H2: [-46, 48], D3: [-62, -6], D4: [-66, -28] };
  const MIR = o => Object.fromEntries(Object.entries(o).map(([r, v]) => [r, [-v[0], v[1]]]));
  const EST = MIR(WST);
  // 지옥불 불길(가운데 15m 띠) → 왼 · 오른 넷씩(사이 12m 이상)
  const COL4 = [[-43, -84], [-76, -32], [-76, 32], [-43, 84]];
  const SIDE = (L, R) => S(Object.fromEntries(L.map((r, i) => [r, COL4[i]])), Object.fromEntries(R.map((r, i) => [r, [-COL4[i][0], COL4[i][1]]])));
  const LR = SIDE(['T1', 'D1', 'D3', 'H1'], ['T2', 'D2', 'D4', 'H2']);
  const NBIRD = [[-52, 0], [52, 0]], NBIRD2 = [[0, -56], [0, 56]];
  const HALF = (a, d = 90, st = 8.6) => ARC(['T1', 'D1', 'H1', 'D3', 'D4', 'H2', 'D2', 'T2'], a - st * 3.5, st, d);
  const EDGE4 = [0, 90, 180, 270].map(a => P(a, 100)), EDGE4U = [0, 90, 180, 270].map(a => P(a, 92));
  const DIAG2 = (d, sp) => ({ T1: P(315 - sp, d), D1: P(315 + sp, d), T2: P(45 - sp, d), D2: P(45 + sp, d), H1: P(225 - sp, d), D3: P(225 + sp, d), H2: P(135 - sp, d), D4: P(135 + sp, d) });
  const CARD2 = (d, sp) => ({ T1: P(0 - sp, d), D1: P(0 + sp, d), T2: P(90 - sp, d), D2: P(90 + sp, d), H1: P(270 - sp, d), D3: P(270 + sp, d), H2: P(180 - sp, d), D4: P(180 + sp, d) });

  /* =========================== 일반 =========================== */
  const NB1 = { T1: [-78, 0], D1: [-70, -26], H1: [-88, 24], D3: [-70, 26], T2: [78, 0], D2: [70, -26], H2: [88, 24], D4: [70, 26] };
  const NB2 = { T1: [-30, -4], D1: [-34, -24], H1: [-27, 10], D3: [-32, 26], T2: [72, 0], D2: [74, -26], H2: [88, 22], D4: [72, 26] };
  const NB3 = { T1: [0, -82], D1: [-24, -72], H1: [-20, -90], D3: [22, -76], T2: [0, 82], D2: [24, 72], H2: [20, 90], D4: [-22, 76] };
  const NB4 = { T1: [0, -32], T2: [22, -26], D1: [-26, -14], D2: [27, 2], H1: [-24, 20], H2: [24, 24], D3: [-9, 32], D4: [9, 22] };
  const LIT4 = { D1: P(0, 40), D2: P(90, 40), D3: P(180, 40), D4: P(270, 40), T1: P(315, 68), T2: P(45, 68), H1: P(225, 68), H2: P(135, 68) };

  H.add({
    key: 'pdn3', raid: '마의 전당 판데모니움: 변옥편 3', en: ['asphodelos: the third circle', 'p3n'], names: ['마의 전당 판데모니움: 변옥편 3', '변옥편 3층'], lv: 90,
    BC: { [PX]: PXC, [SF]: SFC, [SB]: SBC, [DF]: DFC, [OS]: '#ff8a3a', [OB]: '#ff6a2a' },
    ov: { title: '한눈에 보는 변옥편 3층', one: '페넥스. 보스 둘레의 불꽃 모양과 몸 방향을 보고 안전한 자리로 옮기고, 중간에 나오는 양염조를 서로 떨어뜨려 처치하는 레이드',
      lines: ['**겁화천초** = 큰 불꽃 하나면 가장자리로 · 작은 불꽃 여럿이면 가운데에서 기다렸다가 먼저 터진 자리로', '**어둠의 불꽃** = 번호를 받은 넷이 두 불꽃 사이에서 차례로 지움', '**양염조** = 죽은 자리 원이 겹치지 않게 멀리 떨어뜨려 처치', '**새떼 비상** = 먼저 노려보는 둘 사이 → 나중 둘 사이'],
      wipe: '바닥 가장자리 불길에 닿음 · 어둠의 불꽃을 남겨 발화가 터짐 · 양염조를 겹쳐 죽여 검은 불사조가 커짐 · 양염조를 늦게 처치함',
      text: '페넥스 하나(중간에 양염조 넷 → 화령조). 겁화천초(큰 원 / 작은 원 연속) · 잿더미 화염 = 전체 · 지옥불 염격 = 탱커 둘 · 어둠의 불꽃 + 빛의 불꽃 · 오른날개 · 왼날개 소각 · 지옥불 불길 = 가운데 돌진. 양염조 둘씩 두 번 → 반혼의 불꽃 → 검은 불사조. 뒷부분은 새떼 비상 · 어둠의 겁화천초(산개) · 십자 불길 · 열 분사가 더해져 반복.',
      flow: [['기본', '겁화천초 · 지옥불 염격', '어둠의 불꽃 · 날개 소각', PXC], ['양염조', '둘씩 두 번', '반혼의 불꽃 → 검은 불사조', SBC], ['반복', '새떼 비상 · 십자 불길', '지옥불 불길 + 산개', '#8a5ad8']] },
    PH: CUT(chain([
      { id: 'pd3n0', name: '준비 · 추천 징 · 기본 기술', color: '#7d8aa0',
        wake: '반지름 20m 둥근 바닥 · 가장자리는 불길이라 닿으면 바로 쓰러짐. 보스는 가운데에서 거의 움직이지 않음.',
        cards: [
          { h: '준비 · 추천 징 · 잿더미 화염 = 전체 · 지옥불 염격 = 탱커 둘 원형 탱버', en: 'Waymarks · Scorched Exaltation · Heat of Condemnation', cast: '지옥불 염격',
            d: [...D0(), ON('T1', TB.T1, 30, 4, 'bad', 4, { c: TBC }), ON('T2', TB.T2, 30, 4, 'bad', 4, { c: TBC })],
            cap: '둥근 바닥(반지름 20m) · 가장자리 불길에 닿으면 바로 쓰러짐 · 추천 징(예시): A~D = 가장자리 동서남북 · 1~4 = 안쪽 대각 · 잿더미 화염 = 피할 수 없는 전체 · 지옥불 염격 = 탱커 둘에게 동시에 원형 강한 공격(반지름 6m) → 탱커끼리 떨어지고 나머지는 뒤쪽',
            start: HOME,
            steps: [
              '[추천 징] 반지름 20m 둥근 바닥 · 가장자리 불길에 닿으면 쓰러짐 · A~D = 북동남서 · 1~4 = 안쪽 대각(예시): 모두 보스 둘레로.',
              '[잿더미 화염] 피할 수 없는 전체 피해: 광역 치유.',
              '[기술 전조] 지옥불 염격 시전 · 탱커 둘에게 표식: T1은 북서 · T2는 북동으로 떨어지고 나머지는 남쪽으로.',
              '[지옥불 염격] 탱커 둘에게 원형 강한 공격(반지름 6m): 서로 떨어져 있어 한 번씩만 맞음.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(PX), face: 'T1' },
              { s: '전체', cast: '잿더미 화염', by: PX, tint: FLASH, mk: [] },
              { s: '탱커 표식', mv: TB, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '지옥불 염격', by: PX, face: 'T1', mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서 · 경감', ''], ['북동 · 경감', ''], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '두 원이 겹치면 탱커가 두 번 맞음. 다른 사람이 원 안에 있어도 쓰러짐.' },
            kp: ['가장자리 불길 = 쓰러짐', '염격 = 탱커 둘 떨어지기'] },

          { h: '마력 연성: 겁화천초 → 작은 불꽃 여럿 = 가운데에서 기다렸다가 먼저 터진 자리로 / 큰 불꽃 하나 = 가장자리로', en: 'Experimental Fireplume · Fireplume', cast: '마력 연성: 겁화천초',
            d: [...D0(), ...ORBS(1, 1), ...FPS([0, 180], 1, 'warn'), ...FPS([0, 180], 2), ...FPS([45, 225], 3), ...FPS([90, 270, 135, 315], 4), ZC(C0, 50, 4, 'warn'), ZC(C0, 50, 5), ORB1(6, 6), ZC(C0, 75, 6, 'warn'), ZC(C0, 75, 7)],
            cap: '보스 둘레에 도는 불꽃을 보고 구분 · 작은 불꽃 여럿 = 반지름 10m 원이 가장자리를 둘씩(마주 보는 자리) 돌며 터지고 마지막에 가운데 → 가운데에서 기다렸다가 첫 자리가 터지면 그리로 들어감 · 큰 불꽃 하나 = 가운데 반지름 15m 원 → 가장자리로(불길은 밟지 않기) · 어느 자리부터 도는지는 때마다 다름(그림은 북 · 남부터 시계 방향 예시)',
            start: TB,
            steps: [
              '[마력 연성: 겁화천초] 보스 둘레에 작은 불꽃 여럿: 가장자리 원이 둘씩 돌며 터짐 → 모두 가운데로.',
              '[겁화천초] 북 · 남 원(반지름 10m)이 먼저 터짐(예시): 가운데에서 기다림.',
              '[겁화천초] 북동 · 남서가 터지는 동안: 방금 터진 북 · 남 자리로 나뉘어 들어감.',
              '[겁화천초] 동 · 서 · 남동 · 북서가 이어서 터짐: 북 · 남 자리에 그대로.',
              '[겁화천초] 마지막으로 가운데 원: 북 · 남이라 무사.',
              '[마력 연성: 겁화천초] 다른 때 큰 불꽃 하나: 가운데에 큰 원 → 모두 가장자리로.',
              '[겁화천초] 가운데 반지름 15m 원: 가장자리라 무사 · 불길은 밟지 않기.'
            ],
            seq: [
              { s: '작은 불꽃', cast: '마력 연성: 겁화천초', by: PX, mv: INN, face: 'T1', mk: [] },
              { s: '첫 쌍', cast: '겁화천초', by: PX, face: 'T1', mk: [] },
              { s: '첫 자리로', cast: '겁화천초', by: PX, mv: NS4, face: 'T1', mk: [] },
              { s: '이어서', cast: '겁화천초', by: PX, face: 'T1', mk: [] },
              { s: '가운데', cast: '겁화천초', by: PX, face: 'T1', mk: [] },
              { s: '큰 불꽃', cast: '마력 연성: 겁화천초', by: PX, mv: RIM, face: 'T1', mk: [] },
              { s: '큰 원', cast: '겁화천초', by: PX, face: 'T1', mk: [] }
            ],
            roles: RL(),
            sw: { 2: '계속 가운데에 있으면 마지막 가운데 원에 맞음.', 6: '너무 바깥으로 나가면 가장자리 불길에 닿아 쓰러짐.' },
            kp: ['작은 불꽃 = 먼저 터진 자리', '큰 불꽃 = 가장자리'] },

          { h: '어둠의 불꽃 넷 → 빛의 불꽃(번호 넷)이 두 불꽃 사이에서 차례로 지움', en: 'Darkened Fire · Brightened Fire · Darkened Blaze', cast: '빛의 불꽃',
            d: [...D0(), ...MANY(DF, DFP, 5, DFC, 1, 3, i => ({ gq: i < 2 ? 3 : 4 })), ON('D1', LIT4.D1, 35, 3, 'buf', 3, { c: ORA }), ON('D2', LIT4.D2, 35, 4, 'buf', 4, { c: ORA }), ON('D3', LIT4.D3, 35, 4, 'buf', 4, { c: ORA }), ON('D4', LIT4.D4, 35, 4, 'buf', 4, { c: ORA })],
            cap: '어둠의 불꽃 넷이 보스 둘레에 생김(그림은 대각 예시) · 남겨 두면 약 15초 뒤 어둠의 불꽃 발화 = 전체에 아주 큰 피해 · 빛의 불꽃 = 무작위 넷에게 1~4 번호 → 번호 순서로 그 사람 둘레(반지름 7m)가 터지며 닿은 어둠의 불꽃을 지움 → 번호를 받은 사람은 두 불꽃 사이에 서고 나머지는 떨어짐',
            start: RIM,
            steps: [
              '[어둠의 불꽃] 보스 둘레에 어둠의 불꽃 넷이 생김: 남겨 두면 어둠의 불꽃 발화로 전체에 아주 큰 피해.',
              '[기술 대비] 넷에게 1~4 번호(예시 D1~D4): 번호는 두 불꽃 사이(동서남북)로 · 나머지는 대각 바깥으로.',
              '[빛의 불꽃] 1번 D1 둘레(반지름 7m)가 터짐: 양옆 어둠의 불꽃 둘이 사라짐.',
              '[빛의 불꽃] 2 · 3 · 4번이 차례로 터짐: 남은 어둠의 불꽃 둘도 사라짐.',
              '[기술 대비] 어둠의 불꽃이 모두 사라져 발화 없음: 모두 제자리로.'
            ],
            seq: [
              { s: '불꽃 넷', cast: '어둠의 불꽃', by: PX, mv: S(CLK(74), { T1: P(0, 30) }), face: 'T1', tint: DARK, mk: [] },
              { s: '번호', mv: LIT4, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '1번', cast: '빛의 불꽃', by: PX, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '2 · 3 · 4번', cast: '빛의 불꽃', by: PX, face: 'T1', mk: ['D2', 'D3', 'D4'], mkc: ORA },
              { s: '제자리', mv: HOME, face: 'T1', mk: [] }
            ],
            roles: [['', '번호 원 밖'], ['', '번호 원 밖'], ['', '번호 원 밖'], ['', '번호 원 밖'], ['1번(예시) · 북', ''], ['2번(예시) · 동', ''], ['3번(예시) · 남', ''], ['4번(예시) · 서', '']],
            sw: { 2: '번호 없는 사람이 원 안에 있으면 함께 맞음.', 4: '하나라도 남으면 발화 피해가 아주 큼.' },
            kp: ['번호 = 두 불꽃 사이', '나머지 = 떨어지기'] },

          { h: '오른날개 소각 / 왼날개 소각 = 보스 기준 오른쪽 · 왼쪽 절반 → 반대쪽으로', en: 'Right Cinderwing · Left Cinderwing', cast: '오른날개 소각',
            d: [...D0(), CQ(C0, 90, 180, 210, 1, 'warn'), CQ(C0, 90, 180, 210, 2), CQ(C0, 270, 180, 210, 3)],
            cap: '오른날개 소각 = 보스가 보는 방향에서 오른쪽 절반 · 왼날개 소각 = 왼쪽 절반(부채꼴 180°) → 불타는 날개의 반대쪽으로 · 보스가 나를 마주 보고 있으면 좌우가 뒤집혀 보이니 보스 등 뒤에서 본다고 생각하기 · 그림은 보스가 북쪽을 봄',
            start: HOME,
            steps: [
              '[기술 전조] 북쪽을 보는 보스의 오른날개가 불탐: 오른쪽(동) 절반이 위험 → 모두 왼쪽(서)으로.',
              '[오른날개 소각] 보스 오른쪽 절반: 왼쪽이라 무사.',
              '[왼날개 소각] 다른 때 왼날개가 불타면 왼쪽(서) 절반: 모두 오른쪽(동)으로.'
            ],
            seq: [
              { s: '오른날개', mv: WST, face: 0, mk: [] },
              { s: '오른쪽', cast: '오른날개 소각', by: PX, face: 0, mk: [] },
              { s: '왼쪽', cast: '왼날개 소각', by: PX, mv: EST, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '화면 기준이 아니라 보스가 보는 방향 기준.' },
            kp: ['오른날개 = 보스 왼쪽', '왼날개 = 보스 오른쪽'] },

          { h: '지옥불 불길 = 보스가 날아올라 가운데를 돌진(폭 15m) → 양옆으로', en: 'Trail of Condemnation', cast: '지옥불 불길',
            d: [...D0(), BQ([0, -100], [0, 100], 75, 1, 'warn'), BQ([0, -100], [0, 100], 75, 2)],
            cap: '보스가 날아올라 사라졌다가 가장자리에 나타나(그림은 북쪽 예시) 가운데를 가로질러 돌진 · 폭 15m → 보스가 나타난 방향에서 양옆 가장자리로 · 이어서 양염조가 나옴 · 뒷부분에서는 산개(지옥불 화격)가 함께 옴',
            start: EST,
            steps: [
              '[페넥스] 날아올라 북쪽 가장자리에 나타남(예시) · 가운데를 가로지르는 돌진 준비: 모두 양옆(동 · 서) 가장자리로.',
              '[지옥불 불길] 가운데 폭 15m를 돌진: 양옆이라 무사.'
            ],
            seq: [
              { s: '날아오름', bm: { [PX]: { to: [0, -88], leap: 1 } }, mv: LR, face: 180, mk: [] },
              { s: '돌진', cast: '지옥불 불길', by: PX, bm: { [PX]: { to: [0, 88] } }, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 1: '가운데에 남으면 크게 맞음. 돌진이 끝날 때까지 양옆에서 기다리기.' },
            kp: ['가운데 비우기'] }
        ] },

      { id: 'pd3n1', name: '양염조 · 새떼 비상', color: '#c8762a',
        wake: '양염조는 둘씩 두 번 나옴. 화면의 불꽃 게이지가 다 차기 전에 넷을 처치하되, 죽은 자리의 원이 겹치지 않게 서로 멀리 둠.',
        cards: [
          { h: '양염조 둘씩 두 번 → 서로 멀리 떨어뜨려 처치 · 전방 난류 / 후방 난류 · 불비 = 계속 전체', en: 'Sunbird · Blazing Rain · Fore Carve · Rear Carve', cast: '전방 난류',
            d: [...DX(), ...MANY(SB, NBIRD, 7, SBC, 1, 4), CQ(NBIRD[0], 270, 180, 75, 3), CQ(NBIRD[1], 270, 180, 75, 3), ...NBIRD.map(p => ZC(p, 26, 4, 'safe', 7)), ...MANY(SB, NBIRD2, 7, SBC, 5, 6, {}, 2), ...NBIRD2.map(p => ZC(p, 26, 6, 'safe', 6))],
            cap: '양염조가 둘 나오고, 처치하면 둘이 더 나옴 · 둘레의 초록 원이 다른 양염조의 원과 겹친 채 죽으면 나중에 서로 이어져 검은 불사조가 강해짐 → 탱커가 하나씩 맡아 멀리 떨어뜨림(그림: 처음 서 · 동 → 다음 북 · 남) · 전방 난류 = 양염조 앞쪽 절반 · 후방 난류 = 뒤쪽 절반(반지름 15m) · 불비 = 양염조가 있는 동안 약 8초마다 약한 전체',
            start: LR,
            steps: [
              '[양염조] 둘이 나타남: T1은 서쪽 · T2는 동쪽에서 하나씩 맡아 서로 멀리 떨어뜨림.',
              '[불비] 약 8초마다 약한 전체 피해: 힐러는 계속 치유.',
              '[전방 난류] 앞뒤 절반: 서쪽은 앞쪽(전방 난류) → 뒤로 · 동쪽은 뒤쪽(후방 난류) → 앞에 그대로.',
              '[기술 대비] 떨어뜨린 채 처치 · 죽은 자리에 초록 원이 남음: 다음 양염조는 이 원과 겹치지 않는 북 · 남으로.',
              '[양염조] 둘이 더 나타남: T1은 북쪽 · T2는 남쪽에서 맡음.',
              '[기술 대비] 초록 원 넷이 겹치지 않은 채 모두 처치: 불꽃 게이지가 다 차기 전에 끝냄.'
            ],
            seq: [
              { s: '첫 둘', mv: NB1, bm: {}, face: { [SB]: 270, [SB + '#2']: 90 }, hide: [PX], tg: S(TGT(SB), { T2: SB + '#2', D2: SB + '#2', H2: SB + '#2', D4: SB + '#2' }), mk: [] },
              { s: '전체', cast: '불비', by: SB, tint: FLASH, mk: [] },
              { s: '앞 / 뒤', cast: '전방 난류', by: SB, mv: NB2, mk: [] },
              { s: '처치', mv: CLK(24), mk: [] },
              { s: '다음 둘', mv: NB3, mk: [] },
              { s: '처치', cast: '불비', by: SB + '#3', tint: FLASH, mk: [] }
            ],
            roles: [['서 → 북 양염조', ''], ['동 → 남 양염조', ''], ['계속 치유', ''], ['계속 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 3: '두 원이 겹친 채 죽으면 나중에 화령조끼리 이어져 피해가 커짐.', 5: '게이지가 다 차면 전멸.' },
            kp: ['원이 안 겹치게 처치', '난류 = 앞 / 뒤 보고 반대로'] },

          { h: '반혼의 불꽃 → 화령조 넷(동반 연소) → 검은 불사조 = 큰 전체', en: 'Flames of Undeath · Joint Pyre · Dead Rebirth', cast: '검은 불사조',
            d: [...DX(), BOSS(C0, { sq: 1 }), ...MANY(SF, [...NBIRD, ...NBIRD2], 6, SFC, 1, 3), ...[...NBIRD, ...NBIRD2].map(p => ZC(p, 45, 2, 'warn', 2, { c: '#ffb870' }))],
            cap: '반혼의 불꽃 = 전체 + 죽은 양염조가 화령조로 되살아남(공격할 수 없음) · 동반 연소 = 화령조 둘레 9m 안에 다른 화령조가 있으면 서로 이어져 강해짐 → 멀리 떨어뜨려 죽였으면 이어지지 않음 · 검은 불사조 = 큰 전체(이어진 만큼 더 아픔) · 그 뒤 화령조는 보스 몸에 붙어 T2(두 번째 어그로)를 계속 공격',
            start: NB3,
            steps: [
              '[반혼의 불꽃] 페넥스가 돌아와 전체 피해 · 죽은 자리에서 화령조 넷이 되살아남: 광역 치유.',
              '[동반 연소] 화령조마다 둘레 9m 안의 다른 화령조와 이어짐: 멀리 떨어뜨려 죽여 하나도 이어지지 않음 · 모두 보스 곁으로.',
              '[검은 불사조] 시전이 긴 큰 전체 피해: 파티 경감 · 광역 치유 · T2는 조금 뒤 화령조의 공격을 맡음.'
            ],
            seq: [
              { s: '되살아남', cast: '반혼의 불꽃', by: PX, tint: FLASH, face: 'T1', tg: TGT(PX), mk: [] },
              { s: '이어지지 않음', cast: '동반 연소', by: SF, mv: NB4, face: 'T1', mk: [] },
              { s: '큰 전체', cast: '검은 불사조', by: PX, tint: { c: '#ff6a20', a: 0.25 }, face: 'T1', mk: [] }
            ],
            roles: [['경감', ''], ['경감 · 화령조 공격 받음', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['경감', ''], ['', ''], ['', '']],
            sw: { 2: '화령조가 많이 이어졌거나 게이지가 다 찼으면 여기서 전멸.' },
            kp: ['검은 불사조 = 경감', 'T2 = 화령조 평타'] },

          { h: '새떼 비상 → 화령조 넷의 어둠의 눈동자(90° 부채꼴) · 먼저 둘 사이 → 나중 둘 사이 · 어둠의 겁화천초 = 산개', en: 'Fledgling Flight · Ashen Eye · Experimental Charplume · Charplume', cast: '어둠의 눈동자',
            d: [...D0(), ...MANY(SF, EDGE4U, 6, SFC, 1, 4, i => ({ look: i * 90 + 180, gq: i < 2 ? 3 : 4 })), ...[0, 1].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 2, 'warn')), ...[0, 1].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 3)), ...[2, 3].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 3, 'warn')), ...[2, 3].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 4)), ...R8.map(r => ON(r, SPR[r], 30, 6))],
            cap: '새떼 비상 = 화령조 넷이 동서남북 가장자리로 날아가 가운데를 봄 · 어둠의 눈동자 = 하나씩 시계(또는 반시계) 방향으로 약 2초 간격 90° 부채꼴 → 먼저 노려본 둘 사이 가장자리에서 두 번 피한 뒤, 가운데를 지나 나중 둘 사이로 · 그림은 북 → 동 → 남 → 서 예시 · 이어서 어둠의 겁화천초 = 모두에게 반지름 6m 원 → 산개',
            start: NB4,
            steps: [
              '[새떼 비상] 화령조 넷이 동서남북 가장자리로 날아가 가운데를 봄: 어느 쪽이 먼저 빛나는지 확인.',
              '[기술 전조] 북 → 동 순서로 먼저 빛남(예시): 그 둘 사이인 북동 가장자리로 모임.',
              '[어둠의 눈동자] 북 · 동 화령조의 90° 부채꼴이 차례로 터짐: 둘 사이라 무사.',
              '[어둠의 눈동자] 이어서 남 · 서: 가운데를 지나 남서 가장자리로 옮겨 피함.',
              '[마력 연성: 어둠의 겁화천초] 모두에게 표식: 서로 떨어질 자리로 흩어짐.',
              '[어둠의 겁화천초] 저마다 둘레 원(반지름 6m): 산개해 있어 안 겹침.'
            ],
            seq: [
              { s: '새떼', cast: '새떼 비상', by: PX, face: 'T1', mk: [] },
              { s: '첫 둘 사이', mv: HALF(45), mk: [] },
              { s: '첫째 · 둘째', cast: '어둠의 눈동자', by: SF, mk: [] },
              { s: '셋째 · 넷째', cast: '어둠의 눈동자', by: SF + '#3', mv: HALF(225), mk: [] },
              { s: '흩어짐', cast: '마력 연성: 어둠의 겁화천초', by: PX, mv: SPR, face: 'T1', tint: DARK, mk: R8, mkc: PUR },
              { s: '산개', cast: '어둠의 겁화천초', by: PX, face: 'T1', mk: R8, mkc: PUR }
            ],
            roles: RL(),
            sw: { 3: '첫 둘이 터지자마자 옮겨야 셋째 부채꼴을 피함.', 5: '원이 겹치면 두 번 맞음.' },
            kp: ['먼저 둘 사이 → 나중 둘 사이', '보라 표식 = 산개'] }
        ] },

      { id: 'pd3n2', name: '십자 불길 · 반복', color: '#8a5ad8',
        wake: '새 기술 십자 불길 · 열 분사가 나온 뒤에는 앞의 기술을 겹쳐 쓰며 쓰러질 때까지 반복.',
        cards: [
          { h: '십자 불길 = 동서남북에서 가운데로 불길 → 십자로 넓어짐(폭 10m) → 대각으로 · 열 분사 = 발밑 원 세 번', en: 'Devouring Brand · Searing Breeze', cast: '십자 불길',
            d: [...D0(), ...[0, 90, 180, 270].map(a => BQ(P(a, 100), P(a, 40), 25, 1, 'bad', 1)), BQ([0, -100], [0, 100], 50, 1, 'warn'), BQ([-100, 0], [100, 0], 50, 1, 'warn'), BQ([0, -100], [0, 100], 50, 2), BQ([-100, 0], [100, 0], 50, 2),
              ...[45, 135, 225, 315].map(a => ZC(P(a, 62), 30, 3, 'warn')), ...[45, 135, 225, 315].map(a => ZC(P(a, 62), 30, 4))],
            cap: '십자 불길 = 동서남북 가장자리에서 폭 5m 불길이 가운데로 뻗어 오고, 십자로 이어지면 폭 10m로 넓어져 몇 번 더 터짐 → 네 칸으로 나뉘니 미리 대각 칸 안쪽으로 · 열 분사 = 사람 발밑에 반지름 6m 원이 세 번 → 한곳에서 받고 한 걸음씩 옮김 · 이어서 잿더미 화염',
            start: SPR,
            steps: [
              '[십자 불길] 동서남북 가장자리에서 가운데로 불길이 뻗어 옴: 둘씩 대각 칸으로.',
              '[십자 불길] 십자로 이어지며 폭 10m로 넓어져 여러 번 터짐: 대각 칸에서 기다림.',
              '[열 분사] 저마다 발밑에 원(반지름 6m): 십자 불길이 꺼진 뒤 옆으로 비킬 준비.',
              '[열 분사] 원이 터짐 · 세 번 이어짐: 동서남북 쪽으로 비켜 무사.',
              '[잿더미 화염] 피할 수 없는 전체 피해: 광역 치유 · 제자리로.'
            ],
            seq: [
              { s: '불길', cast: '십자 불길', by: PX, mv: DIAG2(62, 8), face: 'T1', tint: FLASH, mk: [] },
              { s: '넓어짐', cast: '십자 불길', by: PX, mk: [] },
              { s: '발밑 원', mk: [] },
              { s: '비킴', cast: '열 분사', by: PX, mv: CARD2(56, 9), mk: [] },
              { s: '전체', cast: '잿더미 화염', by: PX, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 0: '칸이 나뉜 뒤에는 건너갈 수 없음.', 3: '너무 크게 움직이지 말고 한 걸음씩.' },
            kp: ['십자 불길 = 대각 칸', '열 분사 = 한 걸음씩'] },

          { h: '어둠의 겁화천초(산개) → 겁화천초 → 지옥불 불길(가운데 돌진) + 지옥불 화격(산개)', en: 'Charplume · Fireplume · Trail of Condemnation · Flare of Condemnation', cast: '지옥불 화격',
            d: [...D0(), ...R8.map(r => ON(r, SPR[r], 30, 1)), ORB1(2, 2), ZC(C0, 75, 2, 'warn'), ZC(C0, 75, 3), BQ([0, -100], [0, 100], 75, 4, 'warn'), BQ([0, -100], [0, 100], 75, 5), ...R8.map(r => ON(r, LR[r], 30, 6))],
            cap: '어둠의 겁화천초 = 산개 → 겁화천초(큰 불꽃 / 작은 불꽃 · 그림은 큰 불꽃 예시) → 보스가 날아올라 지옥불 불길(가운데 폭 15m) + 지옥불 화격 = 모두에게 반지름 6m 원 → 왼쪽 넷 · 오른쪽 넷으로 나뉘어 세로로 넓게 섬 · 이어서 지옥불 염격(탱커 둘)',
            start: HOME,
            steps: [
              '[어둠의 겁화천초] 저마다 둘레 원(반지름 6m): 서로 떨어져 산개.',
              '[마력 연성: 겁화천초] 큰 불꽃 하나(예시): 산개 자리 그대로 가장자리에 있음.',
              '[겁화천초] 가운데 반지름 15m 원: 가장자리라 무사.',
              '[페넥스] 날아올라 북쪽 가장자리에 나타남(예시) + 모두에게 표식: 왼쪽 넷 · 오른쪽 넷으로 나뉘어 넓게 섬.',
              '[지옥불 불길] 가운데 폭 15m를 돌진: 양옆이라 무사.',
              '[지옥불 화격] 이어서 저마다 둘레 원(반지름 6m): 세로로 떨어져 있어 안 겹침.'
            ],
            seq: [
              { s: '산개', cast: '어둠의 겁화천초', by: PX, mv: SPR, face: 'T1', mk: R8, mkc: PUR },
              { s: '큰 불꽃', cast: '마력 연성: 겁화천초', by: PX, mk: [] },
              { s: '큰 원', cast: '겁화천초', by: PX, mk: [] },
              { s: '날아오름', bm: { [PX]: { to: [0, -88], leap: 1 } }, mv: LR, face: 180, mk: R8, mkc: PUR },
              { s: '돌진', cast: '지옥불 불길', by: PX, bm: { [PX]: { to: [0, 88] } }, face: 180, mk: R8, mkc: PUR },
              { s: '산개', cast: '지옥불 화격', by: PX, face: 180, mk: R8, mkc: PUR }
            ],
            roles: [['왼쪽 첫째', ''], ['오른쪽 첫째', ''], ['왼쪽 넷째', ''], ['오른쪽 넷째', ''], ['왼쪽 둘째', ''], ['오른쪽 둘째', ''], ['왼쪽 셋째', ''], ['오른쪽 셋째', '']],
            sw: { 5: '양옆에 뭉쳐 있으면 원이 겹쳐 여러 번 맞음.' },
            kp: ['왼쪽 넷 · 오른쪽 넷', '세로로 넓게'] },

          { h: '새떼 비상 + 겁화천초 → 마지막 부채꼴을 피한 뒤 큰 불꽃이면 가장자리 · 작은 불꽃이면 가운데', en: 'Fledgling Flight · Ashen Eye · Fireplume', cast: '새떼 비상',
            d: [...FLOOR, BOSS(C0, { sq: 1 }), ...MARKS, ...MANY(SF, EDGE4U, 6, SFC, 1, 3, i => ({ look: i * 90 + 180, gq: i < 2 ? 2 : 3 })), ...[0, 1].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 1, 'warn')), ...[0, 1].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 2)), ...[2, 3].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 2, 'warn')), ...[2, 3].map(i => CQ(EDGE4[i], i * 90 + 180, 90, 300, 3)), ORB1(3, 3), ZC(C0, 75, 4)],
            cap: '반복 구간에서는 새떼 비상의 마지막 부채꼴과 겁화천초가 이어서 옴 · 먼저 둘 사이 → 나중 둘 사이로 피하면서 보스 둘레 불꽃을 확인 → 큰 불꽃이면 가장자리 그대로 · 작은 불꽃이면 가운데로(그림은 큰 불꽃 예시)',
            start: LR,
            steps: [
              '[새떼 비상] 화령조 넷이 동서남북으로 · 북 → 동이 먼저 빛남(예시): 북동 가장자리로 모임.',
              '[어둠의 눈동자] 북 · 동의 90° 부채꼴: 둘 사이라 무사.',
              '[어둠의 눈동자] 남 · 서의 부채꼴: 남서 가장자리로 옮기며 보스 둘레의 큰 불꽃(예시)을 확인.',
              '[겁화천초] 가운데 반지름 15m 원: 큰 불꽃이라 가장자리 그대로.'
            ],
            seq: [
              { s: '새떼', cast: '새떼 비상', by: PX, mv: HALF(45), face: 'T1', mk: [] },
              { s: '첫째 · 둘째', cast: '어둠의 눈동자', by: SF, mk: [] },
              { s: '셋째 · 넷째', cast: '어둠의 눈동자', by: SF + '#3', mv: HALF(225), mk: [] },
              { s: '큰 원', cast: '겁화천초', by: PX, face: 'T1', mk: [] }
            ],
            roles: RL(),
            sw: { 2: '부채꼴만 보다가 보스 둘레 불꽃을 놓치기 쉬움.' },
            kp: ['피하면서 불꽃 확인'] },

          { h: '열 분사 → 십자 불길 → 어둠의 불꽃 · 빛의 불꽃 → 날개 소각 (끝까지 반복)', en: 'Searing Breeze · Devouring Brand · Darkened Fire · Brightened Fire · Cinderwing', cast: '빛의 불꽃',
            d: [...D0(), ZC(P(225, 60), 30, 1), ...[0, 90, 180, 270].map(a => BQ(P(a, 100), P(a, 40), 25, 2, 'bad', 2)), BQ([0, -100], [0, 100], 50, 2, 'warn'), BQ([-100, 0], [100, 0], 50, 2, 'warn'), BQ([0, -100], [0, 100], 50, 3), BQ([-100, 0], [100, 0], 50, 3),
              ...MANY(DF, DFP, 5, DFC, 4, 5), ...['D1', 'D2', 'D3', 'D4'].map(r => ON(r, LIT4[r], 35, 5, 'buf', 5, { c: ORA })), CQ(C0, 270, 180, 210, 6)],
            cap: '열 분사 세 번이 끝나기 전에 십자 불길이 뻗어 옴 → 대각 칸으로 · 십자 불길이 넓어질 때 어둠의 불꽃 넷이 생김 → 십자가 꺼지면 번호를 받은 넷이 두 불꽃 사이로 · 이어서 날개 소각 → 잿더미 화염 → 앞 카드(산개 · 겁화천초 · 지옥불 불길)부터 반복 · 그림의 번호 · 방향은 예시',
            start: HALF(225),
            steps: [
              '[열 분사] 발밑 원(반지름 6m)이 이어짐: 한 걸음씩 비키며 네 칸으로 나뉠 준비.',
              '[십자 불길] 동서남북에서 불길이 뻗어 옴: 둘씩 대각 칸으로.',
              '[십자 불길] 폭 10m로 넓어져 여러 번 터짐: 대각 칸에서 기다림.',
              '[어둠의 불꽃] 어둠의 불꽃 넷 + 1~4 번호(예시 D1~D4): 번호는 두 불꽃 사이 · 나머지는 대각 바깥.',
              '[빛의 불꽃] 번호 순서로 둘레(반지름 7m)가 터짐: 어둠의 불꽃 넷이 모두 사라짐.',
              '[왼날개 소각] 보스 왼쪽(서) 절반(예시): 모두 오른쪽(동)으로.'
            ],
            seq: [
              { s: '발밑 원', cast: '열 분사', by: PX, mv: CARD2(64, 9), face: 'T1', mk: [] },
              { s: '불길', cast: '십자 불길', by: PX, mv: DIAG2(62, 8), mk: [] },
              { s: '넓어짐', cast: '십자 불길', by: PX, mk: [] },
              { s: '불꽃 넷', cast: '어둠의 불꽃', by: PX, mv: LIT4, face: 'T1', tint: DARK, mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '지우기', cast: '빛의 불꽃', by: PX, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '왼쪽', cast: '왼날개 소각', by: PX, mv: EST, face: 0, mk: [] }
            ],
            roles: [['', ''], ['', ''], ['', ''], ['', ''], ['1번(예시)', ''], ['2번(예시)', ''], ['3번(예시)', ''], ['4번(예시)', '']],
            sw: { 1: '열 분사를 피하다가 칸 경계에 서지 않기.' },
            kp: ['칸 먼저 → 번호 → 날개'] }
        ] }
    ])),
    GL: [
      ['겁화천초', '어떻게?', '큰 불꽃 = 가장자리 · 작은 불꽃 = 가운데 → 먼저 터진 자리.'],
      ['어둠의 불꽃', '어떻게?', '번호 넷이 두 불꽃 사이에서 차례로 지움.'],
      ['날개 소각', '어디?', '보스가 보는 방향 기준 · 불타는 날개의 반대쪽.'],
      ['양염조', '어떻게?', '초록 원이 겹치지 않게 떨어뜨려 처치.'],
      ['새떼 비상', '어디?', '먼저 둘 사이 → 나중 둘 사이.']
    ],
    EV: [
      ['pd3n0', 49, '잿더미 화염', 'aoe', null, 0, 1],
      ['pd3n0', 61, '지옥불 염격', 'tb', 'T1', 0, 4],
      ['pd3n1', 200, '반혼의 불꽃', 'aoe', null, 1, 1],
      ['pd3n1', 221, '검은 불사조', 'big', null, 0, 1],
      ['pd3n1', 278, '지옥불 염격', 'tb', 'T1', null, 0],
      ['pd3n2', 317, '잿더미 화염', 'aoe', null, 0, 5],
      ['pd3n2', 369, '지옥불 염격', 'tb', 'T1', 1, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '변옥편 3층 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 806 마의 전당 판데모니움: 변옥편 3 · 페넥스(BNpcName 10720) · 화령조(10721) · 양염조(10722~10724) · 어둠의 불꽃(10726) · 마력 연성: 겁화천초(6696 · 6698) · 겁화천초(6697 원 15m · 6699 원 10m) · 마력 연성: 어둠의 겁화천초(669C) · 어둠의 겁화천초(669D 원 6m) · 십자 불길(669E · 669F · 66A0 폭 5m · 66A1 · 6D82 십자 40m × 10m) · 불비(66A2) · 반혼의 불꽃(66A3) · 동반 연소(66A4 · 66A5 원 9m) · 전방 난류(66A7) · 후방 난류(66A8 부채꼴 180° 15m) · 검은 불사조(66A9 · 6EDE) · 새떼 비상(66AA) · 어둠의 눈동자(66AB 부채꼴 90°) · 지옥불 불길(66AD · 66AF 직선 40m × 15m) · 지옥불 화격(66B0 원 6m) · 지옥불 염격(66B2 · 66B3 원 6m) · 오른날개 소각(66B4) · 왼날개 소각(66B5 부채꼴 180°) · 열 분사(66B6 · 66B7 원 6m) · 잿더미 화염(66B8) · 어둠의 불꽃(6EDA) · 어둠의 불꽃 발화(6EDB) · 빛의 불꽃(6EDC · 6EDD 원 7m).'
      + ' 자료: 영문 위키(일반 기술 설명 · 순서) · 공개 타임라인(cactbot p3n) · 공개 모듈(BossmodReborn P3NPhoinix 크기 · 양염조가 이어지는 거리 10.5m). 영상은 자막을 못 봐서(봇 확인) 영상 내용은 안 씀.'
      + ' 확인 못 함: 작은 겁화천초가 처음 터지는 자리와 도는 방향(그림은 영웅과 같은 자리 · 북 · 남부터 시계 방향 예시) · 어둠의 불꽃 넷이 생기는 자리(그림 대각 약 9m) · 빛의 불꽃 대상(무작위로 알려짐 · 그림 D1~D4) · 지옥불 불길 돌진 방향(그림 북 → 남) · 양염조가 나타나는 자리와 놓는 자리(예시) · 불꽃 게이지의 한글 이름 · 일반 격노 시간 · 징 자리는 예시.'
      + ' 엔진 바람: 보스 한쪽 날개만 불타는 모습 · 보스 둘레를 도는 불꽃 · 번호 징(1~4)을 사람 머리 위에 숫자로 보이기.'
  });

  /* =========================== 영웅 =========================== */
  const NG = ['T1', 'T2', 'D1', 'D2'], SG = ['H1', 'H2', 'D3', 'D4'];
  const LINE4 = [[0, -61], [0, -76], [-14, -90], [14, -90]];
  const NS4S = S(Object.fromEntries(NG.map((r, i) => [r, LINE4[i]])), Object.fromEntries(SG.map((r, i) => [r, [LINE4[i][0], -LINE4[i][1]]])));
  // 어둠의 불꽃: 대각 짝(한 자리에 둘) · 불꽃 사이 12m
  const DFS = DFA.map(a => P(a, 42)), PAIRD = { T1: P(301, 46), D3: P(329, 46), T2: P(59, 46), D4: P(31, 46), H1: P(239, 46), D1: P(211, 46), H2: P(121, 46), D2: P(149, 46) };
  const NUM8 = { T1: [-8, -40], D1: [8, -40], T2: [40, -8], D2: [40, 8], H2: [8, 40], D4: [-8, 40], H1: [-40, 8], D3: [-40, -8] };
  // 북동 칸(십자 불길 사이)
  const NEO = S(Object.fromEntries(['T1', 'D1', 'T2', 'D2', 'H2'].map((r, i) => [r, P(23 + i * 11, 93)])), { H1: P(33, 80), D3: P(45, 80), D4: P(57, 80) });
  const NEC = { T1: [34, -34], T2: [46, -34], H1: [58, -34], H2: [34, -46], D1: [46, -46], D2: [58, -46], D3: [34, -58], D4: [46, -58] };
  const NEX = { T1: [31, -78], D1: [31, -90], D3: [43, -84], D4: [55, -78], T2: [78, -31], D2: [90, -31], H1: [84, -43], H2: [78, -55] };
  const SPL = SIDE(['D1', 'H1', 'D3', 'T2'], ['T1', 'D2', 'H2', 'D4']);
  const PRY = [-78, -26, 26, 78], PRR = [['T1', 'D1'], ['H1', 'D2'], ['H2', 'D3'], ['T2', 'D4']];
  const PRP = Object.fromEntries(PRR.flatMap(([a, b], i) => [[a, [-7, PRY[i]]], [b, [7, PRY[i]]]]));
  const SBAND = (sq, k, gq) => [BQ([-62.5, -100], [-62.5, 100], 75, sq, k, gq), BQ([62.5, -100], [62.5, 100], 75, sq, k, gq)];
  // 양염조: 북 · 동 · 남 · 서에서 처치
  const BN = P(350, 70), BE = P(90, 72), BS = P(170, 70), BW = P(270, 72), BPOS = [BN, BE, BS, BW];
  const BG = [BN, P(14, 70), BS, P(194, 70)];
  const SBS = (sq, gq, r, at0) => MANY(SB, at0, r, SBC, sq, gq);
  const BPT = { T1: [2, -92], T2: [-2, 92], D1: [-20, -48], D3: [0, -40], H1: [18, -46], D2: [20, 48], D4: [0, 40], H2: [-18, 46] };
  const BPT2 = { T1: [92, 0], D1: [48, -18], D3: [40, 2], H1: [46, 20], T2: [-92, 0], D2: [-48, 18], D4: [-40, -2], H2: [-46, -20] };
  const BA = [200, 292, 20, 112].map(a => P(a, 88)), BB = [334, 74, 154, 254].map(a => P(a, 88)), BA2 = [222, 314, 42, 134].map(a => P(a, 88));
  const AR = ['D1', 'D2', 'D3', 'D4'], BR = ['H1', 'H2', 'T1', 'T2'];
  const TW1 = S(Object.fromEntries(AR.map((r, i) => [r, BA[i]])), Object.fromEntries(BR.map((r, i) => [r, BB[i]])));
  const TW2 = Object.fromEntries(AR.map((r, i) => [r, BA2[i]]));
  const N_ = i => NM(SB, i);
  // 새떼 비상: 보스 둘레 넷
  const FL4 = [0, 90, 180, 270], FLP = FL4.map(a => P(a, 46));
  const EYE = (sq, gq, out) => MANY(SF, FLP, 5, SFC, sq, gq, i => ({ look: out ? FL4[i] : FL4[i] + 180 }));
  const EYEC = (sq, k, gq, out) => FL4.map((a, i) => CQ(FLP[i], out ? a : a + 180, 90, 300, sq, k, gq));
  const FF1 = { D3: P(0, 62), D4: P(90, 62), D1: P(180, 62), D2: P(270, 62), T1: P(315, 20), T2: P(45, 20), H1: P(225, 20), H2: P(135, 20) };
  const MID8 = CLK(20, 22.5);
  const RIMG = (L, a0) => Object.fromEntries(L.map((r, i) => [r, P(a0 - 15 + i * 10, 88)]));
  // 영검의 불꽃: 웅덩이 자리(가장자리 74) · 힐러 84 · 표식 46 · 멀리 72
  const FT = a => [P(a, 74), P(a + 180, 74)], FTZ = (a, sq, gq) => FT(a).map(p => ZC(p, 25, sq, 'buf', gq, { c: '#ff9a3a' }));
  const FTU = (a, sq, gq, off) => MANY(FF, FT(a), 4, '#ff9a3a', sq, gq, {}, off);
  const W4 = P(270, 46), E4 = P(90, 46), N4 = P(0, 46), S4 = P(180, 46), WF = [-72, 0], EF = [72, 0], NF = [0, -72], SFR = [0, 72];
  const FO1 = { H1: P(0, 84), H2: P(180, 84), D3: W4, D4: E4, T1: P(335, 60), T2: P(25, 60), D1: P(205, 60), D2: P(155, 60) };
  const FO3 = { H1: P(45, 84), H2: P(225, 84), D3: EF, D4: WF, T1: N4, D2: S4, T2: P(62, 56), D1: P(242, 56) };
  const FO5 = { H1: P(90, 84), H2: P(270, 84), T1: SFR, D2: NF, T2: E4, D1: W4, D3: P(35, 62), D4: P(215, 62) };
  const FO7 = { H1: P(135, 84), H2: P(315, 84), T2: WF, D1: EF };
  // 회오리 셋 (북 · 남동 · 남서 · 가운데에서 16m)
  const TWP = [0, 120, 240].map(a => P(a, 80)), TWU = (sq) => MANY(TW, TWP, 7, '#ff6a3a', sq, 0, i => ({ c: i ? '#ff6a3a' : '#7a4ad0' })), TWZ = (sq, gq) => TWP.map(p => ({ z: 'c', xy: p, r: 25, k: 'bad', sq, gq, clip: 1 }));
  const TR = ['T1', 'T2', 'D3', 'D4'], HM = ['H1', 'H2', 'D1', 'D2'];
  const G4 = (L, off, A) => Object.fromEntries(L.map((r, i) => [r, P(A[i][0] + off, A[i][1])]));
  const FA2 = [[342, 28], [10, 28], [338, 44], [356, 44]], FA1 = [[318, 28], [290, 28], [322, 44], [305, 44]];
  const FLA2 = S(G4(TR, 0, FA2), G4(HM, 180, FA2)), FLA1 = S(G4(TR, 0, FA1), G4(HM, 180, FA1));
  const FLC = (a, sq, k, gq) => [CQ(C0, a, 60, 200, sq, k, gq), CQ(C0, a + 180, 60, 200, sq, k, gq)];
  const ASP = { D3: [-44, -76], D4: [44, -76], T1: [-30, -34], T2: [30, -34], H1: [-60, 6], H2: [60, 6], D1: [-24, 44], D2: [24, 44] };
  const STO = { T1: [-42, -32], T2: [42, -32], D3: P(331, 90), H1: P(262, 95), H2: P(98, 95), D1: P(222, 42), D4: P(180, 46), D2: P(138, 42) };
  const DIRTO = (a, b) => (Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI + 360) % 360;
  // 열 분사 네 번: 보스 둘레를 시계 방향으로 (한 무리)
  const STN = c => Object.fromEntries(['T1', 'T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4'].map((r, i) => [r, i < 4 ? P(c - 27 + i * 18, 36) : P(c - 24 + (i - 4) * 16, 50)]));
  const STA = [28, 112, 196, 280];
  const KA = [[28, 9], [28, -9], [38, 10], [38, -10]], KB0 = S(Object.fromEntries(TR.map((r, i) => [r, P(210 + KA[i][1], KA[i][0], TWP[0])])), Object.fromEntries(HM.map((r, i) => [r, P(150 + KA[i][1], KA[i][0], TWP[0])])));
  const ST3L = [[-50, 8], [-36, 18], [-64, 0], [-42, -6]], ST3 = S(Object.fromEntries(TR.map((r, i) => [r, ST3L[i]])), Object.fromEntries(HM.map((r, i) => [r, [-ST3L[i][0], ST3L[i][1]]])));
  // 죽음의 운명: 중첩 1 = 동서남북 바깥 · 2 = 대각 · 4 = 가운데
  const DT1 = { D1: P(0, 62), D2: P(90, 62), D3: P(180, 62), D4: P(270, 62), T1: P(315, 20), T2: P(45, 20), H1: P(225, 20), H2: P(135, 20) };
  const DT2 = { D1: P(0, 80), D3: P(180, 80), T1: P(315, 74), T2: P(45, 74), H1: P(225, 74), H2: P(135, 74), D2: P(90, 18), D4: P(270, 18) };

  H.add({
    key: 'pdns3', raid: '마의 전당 판데모니움: 변옥편(영웅) 3', en: ['asphodelos: the third circle (savage)', 'p3s'], names: ['마의 전당 판데모니움: 변옥편(영웅) 3', '변옥편 영웅 3층'], lv: 90,
    BC: { [PX]: PXC, [SF]: SFC, [SB]: SBC, [DF]: DFC, [SH]: SHC, [FF]: '#ff9a3a', [TW]: '#ff6a3a', [OS]: '#ff8a3a', [OB]: '#ff6a2a' },
    ov: { title: '한눈에 보는 변옥편 영웅 3층', one: '페넥스. 탱커 둘이 줄을 가져가고, 여덟이 정해진 자리에서 표식을 겹치지 않게 받으며, 영검의 불꽃과 회오리 구간을 넘기는 레이드',
      lines: ['**겁화천초 계열** = 화염 구슬(큰 원 / 작은 원 연속)을 피한 뒤 검은 구슬(큰 = 넷씩 쉐어 · 작은 = 산개)', '**어둠의 불꽃** = 대각 네 자리에 놓고 1~8번이 두 불꽃 사이에서 처리', '**연속 강습 활공** = 줄 거리를 30m쯤 벌리기', '**영검의 불꽃** = 힐러가 웅덩이를 밟고 나머지는 염령조 줄을 늘임', '**변옥의 폭풍** = 탱커 둘 줄 · 셋은 회오리 · 셋은 보스 부채꼴을 유도'],
      wipe: '바닥 가장자리 불길 · 어둠의 불꽃을 너무 가깝게 놓음 · 시간 안에 양염조를 못 잡음(대선풍) · 불속성 저항 감소가 남은 채 한 번 더 맞음 · 죽음의 운명 중첩이 남음 · 생고의 불꽃 때 체력이 가득 차지 않음 · 격노(잿더미 대화염)',
      text: '앞부분: 잿더미 화염 · 지옥불 염격(줄) · 겁화천초 · 날개 소각 · 어둠의 불꽃 + 빛의 불꽃 · 십자 불길 + 열 분사 · 지옥불 불길(산개 / 둘씩 쉐어). 쫄: 작은 양염조 넷 → 큰 양염조 넷(연속 강습 활공) → 검은 불사조. 중간: 새떼 비상 · 염암겁화 · 영검의 불꽃 + 양염의 날개. 뒷부분: 변옥의 화염 폭풍(회오리 셋) · 변옥의 화염 · 변옥의 폭풍 · 어둠불꽃 회오리 · 죽음의 운명 + 생고의 불꽃 → 앞 기술 반복 → 격노.',
      flow: [['앞부분', '염격 줄 · 어둠의 불꽃', '십자 불길 · 지옥불 불길', PXC], ['양염조', '작은 넷 → 큰 넷', '연속 강습 활공', SBC], ['중간', '새떼 비상 · 염암겁화', '영검의 불꽃', '#8a5ad8'], ['뒷부분', '회오리 셋 · 변옥의 폭풍', '죽음의 운명 → 격노', '#a03a3a']] },
    PH: CUT(chain([
      { id: 'pd3s0', name: '준비 · 추천 징 · 앞부분', color: '#7d8aa0',
        wake: '반지름 20m 둥근 바닥 · 가장자리 불길에 닿으면 바로 쓰러짐. 탱커 · 근접 딜러 한 무리, 힐러 · 원거리 딜러 한 무리로 나눠 두고 산개 자리도 미리 정함.',
        cards: [
          { h: '준비 · 추천 징 · 잿더미 화염 = 전체 · 지옥불 염격 = 줄 둘을 탱커가 가져감', en: 'Waymarks · Scorched Exaltation · Heat of Condemnation', cast: '지옥불 염격',
            d: [...D0(), TE(C0, TB.D1, PX, 'D1', 3, 3, TBC), TE(C0, TB.D4, PX, 'D4', 3, 3, TBC), TE(C0, TB.T1, PX, 'T1', 4, 5, TBC), TE(C0, TB.T2, PX, 'T2', 4, 5, TBC), ON('T1', TB.T1, 30, 5, 'bad', 5, { c: TBC }), ON('T2', TB.T2, 30, 5, 'bad', 5, { c: TBC })],
            cap: '둥근 바닥(반지름 20m) · 추천 징(예시): A~D = 가장자리 동서남북 · 1~4 = 어둠의 불꽃을 놓는 안쪽 대각 · 잿더미 화염 = 전체 · 지옥불 염격 = 무작위 둘에게 줄 → 탱커 둘이 줄을 하나씩 가로채 북서 · 북동으로 떨어짐 → 저마다 반지름 6m 원형 강한 공격 + 잠깐 불속성 저항 감소 · 줄 대상은 예시',
            start: HOME,
            steps: [
              '[추천 징] 반지름 20m 둥근 바닥 · 가장자리 불길에 닿으면 쓰러짐 · A~D = 북동남서 · 1~4 = 안쪽 대각(예시): 모두 보스 둘레로.',
              '[잿더미 화염] 피할 수 없는 전체 피해: 파티 경감 · 광역 치유.',
              '[기술 전조] 지옥불 염격 · 무작위 둘(예시 D1 · D4)에게 줄: 나머지는 남쪽 · 탱커는 줄을 가져갈 준비.',
              '[기술 대비] T1 · T2가 보스와 대상 사이를 지나 줄을 하나씩 가져감: T1 북서 · T2 북동으로 떨어짐.',
              '[지옥불 염격] 탱커 둘에게 원형 강한 공격(반지름 6m): 서로 떨어져 있어 한 번씩만 맞음.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(PX), face: 'T1' },
              { s: '전체', cast: '잿더미 화염', by: PX, tint: FLASH, mk: [] },
              { s: '줄 둘', mv: S(TB, { T1: P(300, 24), T2: P(60, 24) }), face: 'T1', mk: ['D1', 'D4'], mkc: TBC },
              { s: '탱커가 가져감', mv: { T1: TB.T1, T2: TB.T2 }, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '지옥불 염격', by: PX, face: 'T1', mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['줄 하나 · 북서', '경감'], ['줄 하나 · 북동', '경감'], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['', '탱커가 줄을 가져갈 때까지 멈춤'], ['', ''], ['', ''], ['', '탱커가 줄을 가져갈 때까지 멈춤']],
            sw: { 3: '한 탱커가 줄 둘을 다 가져가거나 원이 겹치면 쓰러짐.' },
            fx: [['d', '불속성 저항 감소', '염격을 맞은 탱커', '짧게', '다른 불 공격을 맞지 않기']],
            kp: ['줄 하나씩 = 탱커', '북서 · 북동'] },

          { h: '겁화천초(작은 불꽃) = 가운데 → 먼저 터진 자리 · 이어서 날개 소각 = 보스 기준 반대쪽', en: 'Experimental Fireplume · Fireplume · Left/Right Cinderwing', cast: '겁화천초',
            d: [...D0(), ...ORBS(1, 1), ...FPS([0, 180], 1, 'warn'), ...FPS([0, 180], 2), ...FPS([45, 225], 3), ...FPS([90, 270, 135, 315], 4), ZC(C0, 50, 4, 'warn'), ZC(C0, 50, 5), CQ(C0, 90, 180, 210, 6), CQ(C0, 270, 180, 210, 7)],
            cap: '작은 불꽃 = 반지름 10m 원이 마주 보는 자리에 둘씩 1초 간격으로 시계 방향(첫 자리는 때마다 다름 · 그림은 북 · 남 예시) → 마지막에 가운데 → 가운데에서 기다렸다가 첫 자리로 · 큰 불꽃은 가운데에서 유도하고 가장자리로(십자 불길 카드에서 보여 줌) · 약 4초 뒤 날개 소각: 오른날개 = 보스의 오른쪽 절반 · 왼날개 = 왼쪽 절반',
            start: TB,
            steps: [
              '[마력 연성: 겁화천초] 보스 둘레에 작은 불꽃 여럿: 모두 가운데로.',
              '[겁화천초] 북 · 남 원(반지름 10m)이 먼저 터짐(예시): 가운데에서 기다림.',
              '[겁화천초] 북동 · 남서가 터지는 동안: 방금 터진 북(탱커 · D1 · D2) · 남(힐러 · D3 · D4) 자리로.',
              '[겁화천초] 동 · 서 · 남동 · 북서가 이어서 터짐: 그 자리에 그대로.',
              '[겁화천초] 마지막으로 가운데 원: 북 · 남이라 무사.',
              '[오른날개 소각] 곧바로 보스 오른쪽 절반(북쪽을 봄): 모두 왼쪽(서)으로.',
              '[왼날개 소각] 왼날개가 불타면 왼쪽(서) 절반: 모두 오른쪽(동)으로.'
            ],
            seq: [
              { s: '작은 불꽃', cast: '마력 연성: 겁화천초', by: PX, mv: INN, face: 0, mk: [] },
              { s: '첫 쌍', cast: '겁화천초', by: PX, face: 0, mk: [] },
              { s: '첫 자리로', cast: '겁화천초', by: PX, mv: NS4S, face: 0, mk: [] },
              { s: '이어서', cast: '겁화천초', by: PX, face: 0, mk: [] },
              { s: '가운데', cast: '겁화천초', by: PX, face: 0, mk: [] },
              { s: '오른쪽', cast: '오른날개 소각', by: PX, mv: WST, face: 0, mk: [] },
              { s: '왼쪽', cast: '왼날개 소각', by: PX, mv: EST, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '계속 가운데에 있으면 마지막 가운데 원에 맞음.', 5: '화면 기준이 아니라 보스가 보는 방향 기준.' },
            kp: ['먼저 터진 자리로', '날개 = 반대쪽'] },

          { h: '어둠의 불꽃 = 대각 짝 자리에 넷 설치 → 빛의 불꽃 1~8번이 두 불꽃 사이에서 처리 → 불꽃 처치', en: 'Darkened Fire · Brightened Fire · Darkened Blaze', cast: '어둠의 불꽃',
            d: [...D0(), ...MANY(DF, DFS, 5, DFC, 2, 5), ...['T1', 'T2', 'H2', 'H1'].map(r => ON(r, NUM8[r], 35, 4, 'buf', 4, { c: ORA })), ...['D1', 'D2', 'D4', 'D3'].map(r => ON(r, NUM8[r], 35, 5, 'buf', 5, { c: ORA }))],
            cap: '어둠의 불꽃 = 지원 넷이나 딜러 넷의 발밑에 어둠의 불꽃이 하나씩 생김 → 대각 짝(예시: 북서 T1 · D3 / 북동 T2 · D4 / 남서 H1 · D1 / 남동 H2 · D2)으로 섬 · 불꽃끼리 11m보다 가까우면 서로 이어져 전멸 · 너무 멀면 다음 기술이 둘에 안 닿음 → 안쪽 대각 징에 딱 맞게 · 처음에는 무적 → 빛의 불꽃 = 1~8번 순서로 저마다 반지름 7m 원 → 두 불꽃 사이(1 · 5 북 / 2 · 6 동 / 3 · 7 남 / 4 · 8 서)에서 맞혀야 공격할 수 있게 됨 → 22초 시전 어둠의 불꽃 발화가 끝나기 전에 모두 처치',
            start: EST,
            steps: [
              '[어둠의 불꽃] 지원 넷이나 딜러 넷의 발밑에 불꽃이 생김: 대각 짝(북서 T1 · D3 / 북동 T2 · D4 / 남서 H1 · D1 / 남동 H2 · D2)으로.',
              '[어둠의 불꽃] 대각에 어둠의 불꽃 넷이 생김 · 처음에는 무적: 서로 12m쯤 떨어져 있어 이어지지 않음.',
              '[기술 대비] 1~8번을 받음: 두 불꽃 사이로 → 1 · 5번 북 · 2 · 6번 동 · 3 · 7번 남 · 4 · 8번 서.',
              '[빛의 불꽃] 1~4번 둘레(반지름 7m)가 차례로 터짐: 양옆 어둠의 불꽃에 맞음 · 자리를 바꾸지 않고 그대로.',
              '[빛의 불꽃] 5~8번도 차례로 터짐: 어둠의 불꽃 넷의 무적이 풀림.',
              '[기술 대비] 발화 시전이 끝나기 전에 어둠의 불꽃 넷을 모두 처치: 이어서 염격 줄 준비.'
            ],
            seq: [
              { s: '대각 짝', cast: '어둠의 불꽃', by: PX, mv: PAIRD, face: 'T1', tint: DARK, mk: [] },
              { s: '불꽃 넷', face: 'T1', mk: [] },
              { s: '번호', mv: NUM8, face: 'T1', mk: R8, mkc: ORA },
              { s: '1~4번', cast: '빛의 불꽃', by: PX, face: 'T1', mk: R8, mkc: ORA },
              { s: '5~8번', cast: '빛의 불꽃', by: PX, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '처치', mv: HOME, face: 'T1', mk: [] }
            ],
            roles: [['북서 · 1번(예시)', ''], ['북동 · 2번(예시)', ''], ['남서 · 4번(예시)', ''], ['남동 · 3번(예시)', ''], ['남서 · 5번(예시)', ''], ['남동 · 6번(예시)', ''], ['북서 · 8번(예시)', ''], ['북동 · 7번(예시)', '']],
            sw: { 0: '짝끼리 다른 자리에 서면 불꽃 간격이 틀어져 전멸.', 3: '번호 자리에서 벗어나면 불꽃 하나를 못 맞힘.' },
            kp: ['대각 짝 = 12m 간격', '번호 = 북 동 남 서 두 바퀴'] },

          { h: '십자 불길 + 겁화천초(큰 불꽃) → 한 칸에 모여 열 분사 유도 → 날개 소각', en: 'Devouring Brand · Experimental Fireplume · Searing Breeze · Cinderwing', cast: '십자 불길',
            d: [...D0(), ...[0, 90, 180, 270].map(a => BQ(P(a, 100), P(a, 64), 25, 1, 'bad', 2)), ORB1(1, 1), ZC(C0, 75, 1, 'warn'), ZC(C0, 75, 2), BQ([0, -100], [0, 100], 25, 3, 'bad', 3), BQ([-100, 0], [100, 0], 25, 3, 'bad', 3), ZC([46, -46], 34, 3, 'warn', 3),
              BQ([0, -100], [0, 100], 50, 4), BQ([-100, 0], [100, 0], 50, 4), ZC([46, -46], 30, 4), CQ(C0, 270, 180, 210, 5)],
            cap: '십자 불길 = 동서남북 가장자리에서 폭 5m 불길이 천천히 가운데로 → 십자로 이어지면 폭 10m로 넓어져 여러 번 터짐 · 그 사이 겁화천초(그림은 큰 불꽃 = 가운데에서 유도하고 가장자리로 · 작은 불꽃이면 먼저 터진 자리로) → 모두 같은 칸(예시 북동)에 모여 열 분사(발밑 반지름 6m)를 유도하고 옆으로 비킴 → 날개 소각',
            start: HOME,
            steps: [
              '[십자 불길] 동서남북 가장자리에서 불길이 다가옴 · 큰 불꽃 하나(예시): 모두 가운데에서 큰 원을 유도.',
              '[겁화천초] 가운데 반지름 15m 원: 모두 북동 칸 바깥쪽으로 옮겨 피함.',
              '[열 분사] 북동 칸 안쪽: 모두 모여 발밑 원을 한곳에 유도 · 불길은 십자로 이어짐.',
              '[십자 불길] 폭 10m로 넓어지며 열 분사 원(반지름 6m)도 터짐: 같은 칸 안에서 양옆으로 비켜 있음.',
              '[왼날개 소각] 보스 왼쪽(서) 절반(예시): 모두 오른쪽(동)으로.'
            ],
            seq: [
              { s: '유도', cast: '십자 불길', by: PX, mv: CLK(19), face: 'T1', tint: FLASH, mk: [] },
              { s: '큰 원', cast: '겁화천초', by: PX, mv: NEO, mk: [] },
              { s: '모임', cast: '열 분사', by: PX, mv: NEC, mk: [] },
              { s: '넓어짐', cast: '십자 불길', by: PX, mv: NEX, mk: [] },
              { s: '왼쪽', cast: '왼날개 소각', by: PX, mv: EST, face: 0, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '흩어져 있으면 칸 안에 비킬 자리가 없어짐.', 3: '불길을 밟으면 화상으로 강한 지속 피해.' },
            kp: ['북동 칸에 모두', '원 유도 → 옆으로'] },

          { h: '지옥불 불길 → 가운데 머리의 불 = 양옆 산개(지옥불 화격) / 양옆 머리의 불 = 가운데 둘씩 쉐어(지옥불 불똥)', en: 'Trail of Condemnation · Flare of Condemnation · Sparks of Condemnation', cast: '지옥불 불길',
            d: [...D0(), BQ([0, -100], [0, 100], 75, 1, 'warn'), BQ([0, -100], [0, 100], 75, 2), ...R8.map(r => ON(r, SPL[r], 30, 3)), ...SBAND(4, 'warn', 4), ...SBAND(5, 'bad', 5), ...['D1', 'D2', 'D3', 'D4'].map(r => ON(r, PRP[r], 30, 6, 'buf', 6, { c: ORA }))],
            cap: '염격 · 겁화천초 뒤 보스가 날아올라 가장자리(그림은 북쪽 예시)에 나타남 · 가운데 머리에 불이면 가운데 폭 15m 돌진 → 왼쪽 넷(D1 · H1 · D3 · T2) · 오른쪽 넷(T1 · D2 · H2 · D4)으로 나뉘어 지옥불 화격(모두 반지름 6m 원) · 양옆 머리에 불이면 양옆을 돌진해 가운데 좁은 길만 안전 → 지원 넷이나 딜러 넷에게 지옥불 불똥(반지름 6m 쉐어) → 지원 + 딜러 둘씩 넷이 세로로 섬(북쪽부터 T1 · D1 / H1 · D2 / H2 · D3 / T2 · D4)',
            start: EST,
            steps: [
              '[페넥스] 날아올라 북쪽 가장자리로(예시) · 가운데 머리에 불: 왼쪽 D1 · H1 · D3 · T2 / 오른쪽 T1 · D2 · H2 · D4로 나뉨.',
              '[지옥불 불길] 가운데 폭 15m를 돌진: 양옆이라 무사.',
              '[지옥불 화격] 모두에게 반지름 6m 원: 세로로 떨어져 있어 안 겹침.',
              '[페넥스] 다른 때 양옆 머리에 불: 가운데 길에 지원 + 딜러 둘씩 세로로 넷(북쪽부터 T1 · D1 / H1 · D2 / H2 · D3 / T2 · D4).',
              '[지옥불 불길] 양옆을 돌진: 가운데 길이라 무사.',
              '[지옥불 불똥] 지원 넷이나 딜러 넷(예시 딜러)에게 쉐어(반지름 6m): 짝과 둘이 나눠 맞음.'
            ],
            seq: [
              { s: '가운데 불', bm: { [PX]: { to: [0, -88], leap: 1 } }, mv: SPL, face: 180, mk: [] },
              { s: '가운데 돌진', cast: '지옥불 불길', by: PX, bm: { [PX]: { to: [0, 88] } }, face: 180, mk: R8, mkc: PUR },
              { s: '산개', cast: '지옥불 화격', by: PX, face: 180, mk: R8, mkc: PUR },
              { s: '양옆 불', bm: { [PX]: { to: [0, -94], leap: 1 } }, mv: PRP, face: 180, mk: [] },
              { s: '양옆 돌진', cast: '지옥불 불길', by: PX, face: 180, mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '둘씩 쉐어', cast: '지옥불 불똥', by: PX, face: 180, mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA }
            ],
            roles: [['오른쪽 첫째 / D1과', ''], ['왼쪽 넷째 / D4와', ''], ['왼쪽 둘째 / D2와', ''], ['오른쪽 셋째 / D3과', ''], ['왼쪽 첫째 / T1과', ''], ['오른쪽 둘째 / H1과', ''], ['왼쪽 셋째 / H2와', ''], ['오른쪽 넷째 / T2와', '']],
            sw: { 2: '맞으면 불속성 저항이 줄어 두 번 맞으면 쓰러짐.', 5: '지원끼리 · 딜러끼리 짝이 되면 쉐어가 하나 비거나 둘이 겹침.' },
            fx: [['d', '불속성 저항 감소', '화격 · 불똥을 맞은 사람', '짧게', '두 번 맞지 않기']],
            kp: ['가운데 불 = 양옆 산개', '양옆 불 = 가운데 둘씩'] }
        ] },

      { id: 'pd3s1', name: '양염조', color: '#c8762a',
        wake: '작은 양염조 넷 → 큰 양염조 넷. 넷을 서로 멀리(북 · 동 · 남 · 서) 떨어뜨려 죽여야 되살아날 때 서로 강해지지 않음. 시간이 지나면 대선풍으로 전멸.',
        cards: [
          { h: '작은 양염조 넷 = 탱커가 둘씩 북 · 남으로 → 하나씩 처치 → 시계 방향으로 옮겨 나머지 처치', en: 'Sunbird · Blazing Rain · Great Whirlwind', cast: '불비',
            d: [...DX(), ...MANY(SB, [P(338, 78), P(62, 78), P(158, 78), P(242, 78)], 6, SBC, 1, 4, i => ({ gq: i % 2 ? 4 : 3 })), ...[BN, BS].map(p => ZC(p, 32, 3, 'safe', 6)), ...[BE, BW].map(p => ZC(p, 32, 4, 'safe', 6))],
            cap: 'T1이 북쪽 둘 · T2가 남쪽 둘을 맡음 → 북 · 남에서 하나씩 처치 → 남은 하나를 시계 방향(T1 동 · T2 서)으로 옮겨 처치 → 죽은 자리 넷이 북 · 동 · 남 · 서로 떨어짐(그림의 초록 원) · 가까이 죽으면 되살아날 때 동반 연소로 서로 주는 피해량이 늘어 버틸 수 없음 · 불비 = 약 8초마다 전체 · 25초쯤 지나면 대선풍 = 전멸',
            start: PRP,
            steps: [
              '[양염조] 작은 양염조 넷이 나타남: T1이 북쪽 둘 · T2가 남쪽 둘을 맡음.',
              '[불비] 약 8초마다 전체 피해: T1은 둘을 북쪽 · T2는 둘을 남쪽으로 모음.',
              '[기술 대비] 북 · 남에서 하나씩 처치: T1은 남은 하나를 동쪽 · T2는 서쪽으로 옮김(시계 방향).',
              '[기술 대비] 동 · 서에서 나머지 처치: 대선풍(전멸)이 시전되기 전에 끝냄.',
              '[기술 대비] 죽은 자리 넷이 서로 떨어져 있음: 모두 가운데에 모여 다음 전체를 대비해 치유 · 경감.'
            ],
            seq: [
              { s: '넷', mv: S(BPT, { T1: P(8, 88), T2: P(188, 88) }), hide: [PX], tg: { T1: SB, D1: SB, D3: SB, H1: SB, T2: SB + '#3', D2: SB + '#3', D4: SB + '#3', H2: SB + '#3' }, mk: [] },
              { s: '모으기', cast: '불비', by: SB, bm: { [SB]: { to: BG[0] }, [SB + '#2']: { to: BG[1] }, [SB + '#3']: { to: BG[2] }, [SB + '#4']: { to: BG[3] } }, mv: BPT, tint: FLASH, mk: [] },
              { s: '하나씩', bm: { [SB + '#2']: { to: BE }, [SB + '#4']: { to: BW } }, mv: BPT2, tg: { T1: SB + '#2', D1: SB + '#2', D3: SB + '#2', H1: SB + '#2', T2: SB + '#4', D2: SB + '#4', D4: SB + '#4', H2: SB + '#4' }, mk: [] },
              { s: '나머지', cast: '불비', by: SB + '#2', tint: FLASH, mk: [] },
              { s: '모임', mv: CLK(22), mk: [] }
            ],
            roles: [['북쪽 둘 → 동', ''], ['남쪽 둘 → 서', ''], ['계속 치유', ''], ['계속 치유', ''], ['북 → 동', ''], ['남 → 서', ''], ['북 → 동', ''], ['남 → 서', '']],
            sw: { 2: '남은 하나를 같은 자리에서 잡으면 원이 겹침.' },
            kp: ['북 · 남 → 동 · 서', '원 넷 떨어뜨리기'] },

          { h: '반혼의 불꽃 → 큰 양염조 넷 · 연속 강습 활공 = 줄 두 겹을 30m쯤 늘임 → 다시 북 · 남 → 동 · 서로 처치', en: 'Flames of Undeath · Joint Pyre · Fireglide Sweep · Great Whirlwind', cast: '연속 강습 활공',
            d: [...DX(), ...MANY(SB, BPOS, 8, SBC, 1, 6, i => ({ gq: i % 2 ? 6 : 5 })), ...AR.map((r, i) => TE(BPOS[i], BA[i], N_(i), r, 2, 2, '#b06aff')), ...AR.map((r, i) => TE(BA[i], BB[i], r, BR[i], 2, 3, '#b06aff')),
              ...AR.map((r, i) => BQ(BPOS[i], BA[i], 30, 3, 'bad', 3, { ok: [r] })), ...AR.map((r, i) => BQ(BA[i], BB[i], 30, 4, 'bad', 4, { ok: [BR[i]] })), ...[BN, BS].map(p => ZC(p, 32, 5, 'safe', 7)), ...[BE, BW].map(p => ZC(p, 32, 6, 'safe', 6))],
            cap: '반혼의 불꽃 = 전체 + 큰 양염조 넷으로 되살아남(가까이 죽었으면 동반 연소로 강해짐) · 연속 강습 활공(11초) = 양염조마다 한 사람에게 줄, 그 사람에게서 또 한 사람에게 줄 → 양염조가 첫째 → 둘째 순서로 돌진(폭 6m) · 줄이 30m쯤 되어 색이 바뀌면 피해가 줄어듦 → 양염조와 이어진 사람은 그 새의 맞은편 끝(살짝 시계 방향) · 사람과 이어진 사람은 그 사람의 맞은편(새 옆) · 첫 돌진을 맞은 사람은 시계 방향으로 비켜 둘째 돌진 길에서 나옴 · 이어서 작은 양염조와 똑같이 처치 · 55초쯤 지나면 대선풍 = 전멸 · 줄 대상은 예시',
            start: CLK(22),
            steps: [
              '[반혼의 불꽃] 전체 피해 + 큰 양염조 넷이 북 · 동 · 남 · 서에서 되살아남: 파티 경감 · 광역 치유.',
              '[기술 전조] 양염조 → 첫째(예시 딜러) → 둘째(예시 지원)로 줄이 이어짐: 첫째는 새의 맞은편 끝 · 둘째는 새 옆.',
              '[연속 강습 활공] 양염조 넷이 첫째에게 돌진(폭 6m): 줄이 30m쯤 늘어나 있어 버팀.',
              '[연속 강습 활공] 첫째는 시계 방향으로 비키고 양염조가 둘째에게 돌진: 지원 넷이 맞음.',
              '[기술 대비] 다시 몰기: T1은 북쪽 · T2는 남쪽에 둘씩 모아 하나씩 처치 → 남은 하나를 동 · 서로 옮김.',
              '[기술 대비] 동 · 서에서 나머지 처치: 대선풍 전에 끝내고 모두 가운데로 모일 준비.'
            ],
            seq: [
              { s: '되살아남', cast: '반혼의 불꽃', by: SB, tint: FLASH, tg: TGT(SB), mk: [] },
              { s: '줄 두 겹', mv: TW1, mk: ['D1', 'D2', 'D3', 'D4'], mkc: '#b06aff' },
              { s: '첫 돌진', cast: '연속 강습 활공', by: SB, bm: Object.fromEntries(BA.map((p, i) => [N_(i), { to: P([200, 292, 20, 112][i], 70) }])), mk: ['D1', 'D2', 'D3', 'D4'], mkc: '#b06aff' },
              { s: '둘째 돌진', cast: '연속 강습 활공', by: SB, mv: TW2, bm: Object.fromEntries(BB.map((p, i) => [N_(i), { to: P([334, 74, 154, 254][i], 70) }])), mk: ['H1', 'H2', 'T1', 'T2'], mkc: '#b06aff' },
              { s: '북 · 남', mv: BPT2, bm: { [SB]: { to: BN }, [SB + '#2']: { to: BE }, [SB + '#3']: { to: BS }, [SB + '#4']: { to: BW } }, tg: { T1: SB + '#2', D1: SB + '#2', D3: SB + '#2', H1: SB + '#2', T2: SB + '#4', D2: SB + '#4', D4: SB + '#4', H2: SB + '#4' }, mk: [] },
              { s: '동 · 서', cast: '불비', by: SB + '#2', tint: FLASH, mk: [] }
            ],
            roles: [['둘째(예시) · 돌진 뒤 둘 모으기', ''], ['둘째(예시) · 돌진 뒤 둘 모으기', ''], ['둘째(예시)', ''], ['둘째(예시)', ''], ['첫째(예시) · 맞은편 끝', ''], ['첫째(예시) · 맞은편 끝', ''], ['첫째(예시) · 맞은편 끝', ''], ['첫째(예시) · 맞은편 끝', '']],
            sw: { 2: '줄이 짧으면 돌진 한 번에 쓰러짐.', 3: '첫째가 그대로 있으면 둘째 돌진까지 맞아 쓰러짐.' },
            fx: [['d', '타격속성 저항 감소', '돌진을 맞은 사람', '잠깐', '두 번 맞지 않기']],
            kp: ['첫째 = 맞은편 끝', '맞고 시계 방향', '둘째 = 새 옆'] },

          { h: '반혼의 불꽃 → 검은 불사조 = 큰 전체 → 지옥불 염격(줄) · 화령조는 T2를 공격', en: 'Flames of Undeath · Dead Rebirth · Heat of Condemnation', cast: '검은 불사조',
            d: [...DX(), BOSS(C0, { sq: 1 }), ...MANY(SF, BPOS, 5, SFC, 1), TE(C0, TB.T1, PX, 'T1', 3, 4, TBC), TE(C0, TB.T2, PX, 'T2', 3, 4, TBC), ON('T1', TB.T1, 30, 4, 'bad', 4, { c: TBC }), ON('T2', TB.T2, 30, 4, 'bad', 4, { c: TBC })],
            cap: '반혼의 불꽃 = 전체 + 보스가 돌아옴 · 되살아난 화령조 넷은 공격할 수 없음 · 검은 불사조(10초) = 큰 전체 → 파티 경감 · 그 뒤 화령조가 보스에 붙어 두 번째 어그로를 계속 공격 → T2가 두 번째 어그로를 지킴 · 이어서 염격 줄은 앞과 같음',
            start: BPT2,
            steps: [
              '[반혼의 불꽃] 페넥스가 돌아와 전체 피해 · 화령조 넷이 되살아남: 모두 가운데로.',
              '[검은 불사조] 시전이 긴 큰 전체 피해: 파티 경감 · 광역 치유.',
              '[기술 전조] 화령조는 보스에 붙어 T2(두 번째 어그로)를 공격 · 염격 줄 둘: T1 북서 · T2 북동으로 가져감.',
              '[지옥불 염격] 탱커 둘에게 원형 강한 공격(반지름 6m): 서로 떨어져 있어 한 번씩만.'
            ],
            seq: [
              { s: '전체', cast: '반혼의 불꽃', by: PX, mv: CLK(28), face: 'T1', tint: FLASH, tg: TGT(PX), mk: [] },
              { s: '큰 전체', cast: '검은 불사조', by: PX, face: 'T1', tint: { c: '#ff6a20', a: 0.25 }, mk: [] },
              { s: '줄', mv: TB, bm: Object.fromEntries([35, 65, 95, 125].map((a, i) => [NM(SF, i), { to: P(a, 31) }])), face: { [PX]: 'T1', [SF]: 'T2', [SF + '#2']: 'T2', [SF + '#3']: 'T2', [SF + '#4']: 'T2' }, mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '지옥불 염격', by: PX, face: { [PX]: 'T1', [SF]: 'T2', [SF + '#2']: 'T2', [SF + '#3']: 'T2', [SF + '#4']: 'T2' }, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['줄 하나 · 북서', ''], ['줄 하나 · 북동', '두 번째 어그로 유지'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['경감', ''], ['경감', ''], ['', '']],
            sw: { 1: '여기서 회복이 늦으면 이어지는 염격까지 위험.', 2: '딜러가 두 번째 어그로가 되면 화령조 공격에 쓰러짐.' },
            kp: ['T2 = 두 번째 어그로'] }
        ] },

      { id: 'pd3s2', name: '새떼 비상 · 염암겁화 · 영검의 불꽃', color: '#8a5ad8',
        wake: '화염 구슬을 피한 뒤 검은 구슬을 처리하는 염암겁화와, 힐러가 웅덩이를 도는 영검의 불꽃이 핵심.',
        cards: [
          { h: '새떼 비상 = 네 사람 머리 위 화령조 → 화살표가 바깥을 보게 놓고 가운데로 · 어둠의 눈동자 = 90° 부채꼴', en: 'Fledgling Flight · Ashen Eye', cast: '새떼 비상',
            d: [...D0(), ...EYE(2, 3, true), ...EYEC(2, 'warn', 2, true), ...EYEC(3, 'bad', 3, true)],
            cap: '지원 넷이나 딜러 넷(예시 딜러)에게 화령조가 붙음 · 머리 위 화살표 = 화령조가 볼 방향(때마다 다름) → 보스 둘레에서 화살표가 바깥을 보는 쪽에 섬(예시: D3 북 · D4 동 · D1 남 · D2 서) · 화령조끼리 너무 가까우면 이어져 전멸 · 놓인 자리에서 바깥으로 90° 부채꼴 → 놓은 뒤 모두 가운데로',
            start: TB,
            steps: [
              '[새떼 비상] 네 사람(예시 딜러)에게 화령조: 화살표가 바깥을 보게 D3 북 · D4 동 · D1 남 · D2 서로 · 나머지는 가운데.',
              '[기술 전조] 화령조 넷이 그 자리에 놓여 바깥을 봄: 모두 가운데로 모임.',
              '[어둠의 눈동자] 저마다 바깥으로 90° 부채꼴: 가운데라 무사.'
            ],
            seq: [
              { s: '넷에게', cast: '새떼 비상', by: PX, mv: FF1, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '놓임', mv: MID8, face: 'T1', mk: [] },
              { s: '바깥 부채꼴', cast: '어둠의 눈동자', by: SF, face: 'T1', mk: [] }
            ],
            roles: [['가운데', ''], ['가운데', ''], ['가운데', ''], ['가운데', ''], ['남(예시)', '화살표 확인'], ['서(예시)', '화살표 확인'], ['북(예시)', '화살표 확인'], ['동(예시)', '화살표 확인']],
            sw: { 0: '화살표가 안쪽을 보게 서면 모두 부채꼴에 맞음.' },
            kp: ['화살표 = 바깥', '놓고 가운데'] },

          { h: '염암겁화 = 화염 구슬(작은 / 큰)을 피한 뒤 검은 구슬(큰 = 넷씩 쉐어 둘 / 작은 = 산개)', en: 'Experimental Gloryplume · Gloryplume', cast: '염암겁화',
            d: [...D0(), ...ORBS(1, 1), ...FPS([0, 180], 1, 'warn'), ...FPS([0, 180], 2), ...FPS([45, 225], 3), ...FPS([90, 270, 135, 315], 4), ZC(C0, 50, 4), ON('T1', NS4S.T1, 40, 5, 'buf', 5, { c: PUR }), ON('H1', NS4S.H1, 40, 5, 'buf', 5, { c: PUR }), ...R8.map(r => ON(r, SPR[r], 30, 6))],
            cap: '염암겁화 = 화염 구슬 뒤에 검은 구슬이 솟음 · 화염: 작은 불꽃 여럿 = 먼저 터진 자리로 / 큰 불꽃 = 가장자리 북 · 남으로 · 검은: 큰 구슬 = 탱커 하나 · 힐러 하나에게 쉐어(반지름 8m) → 북쪽 T1 · T2 · D1 · D2 / 남쪽 H1 · H2 · D3 · D4 · 작은 구슬 여럿 = 모두에게 반지름 6m 원 → 시계 자리로 산개 · 그림은 작은 화염 예시',
            start: MID8,
            steps: [
              '[마력 연성: 염암겁화] 작은 화염 구슬 여럿(예시) · 뒤이어 솟는 검은 구슬의 크기도 확인: 모두 가운데로.',
              '[염암겁화] 북 · 남 원(반지름 10m)이 먼저 터짐(예시): 가운데에서 기다림.',
              '[염암겁화] 북동 · 남서가 터지는 동안: 북 = T1 · T2 · D1 · D2 / 남 = H1 · H2 · D3 · D4로 들어감.',
              '[염암겁화] 나머지와 가운데 원이 이어서 터짐: 북 · 남 자리에 그대로.',
              '[염암겁화] 큰 검은 구슬이면 탱커 하나 · 힐러 하나(예시 T1 · H1)에게 쉐어(반지름 8m): 넷씩 나눠 맞음.',
              '[염암겁화] 작은 검은 구슬이면 저마다 반지름 6m 원: 가장자리 시계 자리로 산개.'
            ],
            seq: [
              { s: '구슬', cast: '마력 연성: 염암겁화', by: PX, mv: INN, face: 'T1', mk: [] },
              { s: '첫 쌍', cast: '염암겁화', by: PX, face: 'T1', mk: [] },
              { s: '첫 자리로', cast: '염암겁화', by: PX, mv: NS4S, face: 'T1', mk: [] },
              { s: '나머지', cast: '염암겁화', by: PX, face: 'T1', mk: [] },
              { s: '넷씩 쉐어', cast: '염암겁화', by: PX, face: 'T1', mk: ['T1', 'H1'], mkc: PUR },
              { s: '산개', cast: '염암겁화', by: PX, mv: SPR, face: 'T1', mk: R8, mkc: PUR }
            ],
            roles: [['북 · 쉐어', '산개 북'], ['북 · 쉐어', '산개 동'], ['남 · 쉐어', '산개 서'], ['남 · 쉐어', '산개 남'], ['북 · 쉐어', '산개 북서'], ['북 · 쉐어', '산개 북동'], ['남 · 쉐어', '산개 남서'], ['남 · 쉐어', '산개 남동']],
            sw: { 0: '화염만 보다가 검은 구슬 크기를 놓치기 쉬움.', 4: '넷이 안 모이면 쉐어 피해로 쓰러짐.' },
            kp: ['큰 검은 구슬 = 넷씩', '작은 검은 구슬 = 산개'] },

          { h: '영검의 불꽃(웅덩이를 힐러가 네 번) + 양염의 날개(가까운 둘에게 표식) → 염령조 줄을 늘여 강습 활공', en: "Fountain of Fire · Sun's Pinion · Sunshadow · Fireglide · Fountain of Death", cast: '영검의 불꽃',
            d: [...D0(), ...FTU(0, 1, 2, 0), ...FTZ(0, 1, 2), ...FTU(45, 3, 4, 2), ...FTZ(45, 3, 4), ...FTU(90, 5, 6, 4), ...FTZ(90, 5, 6), ...FTU(135, 7, 8, 6), ...FTZ(135, 7, 8),
              ON('D3', W4, 30, 2), ON('D4', E4, 30, 2), ...MANY(SH, [W4, E4], 4, SHC, 3, 4), TE(W4, EF, SH, 'D3', 3, 4, '#b06aff'), TE(E4, WF, SH + '#2', 'D4', 3, 4, '#b06aff'), BQ(W4, EF, 30, 4, 'bad', 4, { ok: ['D3', 'D4'] }),
              ON('T1', N4, 30, 4), ON('D2', S4, 30, 4), ...MANY(SH, [N4, S4], 4, SHC, 5, 6, {}, 2), TE(N4, SFR, SH + '#3', 'T1', 5, 6, '#b06aff'), TE(S4, NF, SH + '#4', 'D2', 5, 6, '#b06aff'), BQ(N4, SFR, 30, 6, 'bad', 6, { ok: ['T1', 'D2'] }), BQ(S4, NF, 30, 6, 'bad', 6, { ok: ['T1', 'D2'] }),
              ON('T2', E4, 30, 6), ON('D1', W4, 30, 6), ...MANY(SH, [E4, W4], 4, SHC, 7, 8, {}, 4), TE(E4, WF, SH + '#5', 'T2', 7, 8, '#b06aff'), TE(W4, EF, SH + '#6', 'D1', 7, 8, '#b06aff'), BQ(E4, WF, 30, 8, 'bad', 8, { ok: ['T2', 'D1'] }), BQ(W4, EF, 30, 8, 'bad', 8, { ok: ['T2', 'D1'] })],
            cap: '영검의 불꽃 = 가장자리에 웅덩이가 둘씩(마주 보는 자리) 시계 방향 45°로 네 번 · 터질 때 한 사람이 안에 있어야 하고 밟은 사람은 회복량이 크게 늘어남 → 힐러 둘이 맡음(예시 북 · 남 시작: H1 북 → 북동 → 동 → 남동 / H2 남 → 남서 → 서 → 북서) · 양염의 날개 = 보스와 가장 가까운 둘에게 반지름 6m 표식, 터진 자리에 염령조가 생겨 그 사람에게 줄 → 맞은편으로 건너가 줄을 늘여 강습 활공(폭 6m)을 약하게 받음 · 순서(예시): D3 · D4 서 동 → T1 · D2 북 남 → T2 · D1 동 서 · 맞으면 불속성 저항이 줄어 웅덩이를 밟을 수 없음',
            start: SPR,
            steps: [
              '[영검의 불꽃] 북 · 남에 웅덩이 둘(예시): H1 북 · H2 남으로 · D3 서쪽 · D4 동쪽은 보스 가까이 · 나머지는 조금 떨어짐.',
              '[양염의 날개] 가까운 D3 · D4에게 반지름 6m 표식이 터짐 · 북 · 남 웅덩이도 터짐: 힐러가 안에 있어 무사.',
              '[기술 대비] 표식 자리에 염령조가 생겨 줄이 이어짐: D3은 동쪽 · D4는 서쪽으로 건너감 · H1 북동 · H2 남서 · T1 북 · D2 남.',
              '[강습 활공] 동 · 서로 돌진: 염령조 둘이 D3 · D4에게 돌진 · T1 · D2의 양염의 날개와 북동 · 남서 웅덩이도 터짐.',
              '[기술 대비] 다음 줄: T1은 남쪽 · D2는 북쪽으로 건너감 · H1 동 · H2 서 · T2 동쪽 안 · D1 서쪽 안.',
              '[강습 활공] 북 · 남으로 돌진: 염령조 둘이 T1 · D2에게 돌진 · T2 · D1의 양염의 날개와 동 · 서 웅덩이도 터짐.',
              '[기술 대비] 마지막 줄: T2는 서쪽 · D1은 동쪽으로 건너감 · H1 남동 · H2 북서.',
              '[강습 활공] 마지막 염령조 둘이 돌진 · 마지막 웅덩이도 터짐: 이어서 잿더미 화염 두 번이라 바로 치유.'
            ],
            seq: [
              { s: '북 · 남 웅덩이', cast: '영검의 불꽃', by: PX, mv: FO1, face: 'T1', mk: ['D3', 'D4'], mkc: PUR },
              { s: '첫 표식', cast: '양염의 날개', by: PX, face: 'T1', mk: ['D3', 'D4'], mkc: PUR },
              { s: '건너감', mv: FO3, face: 'T1', mk: ['T1', 'D2'], mkc: PUR },
              { s: '첫 돌진', cast: '강습 활공', by: SH, bm: { [SH]: { to: [58, 0] }, [SH + '#2']: { to: [-58, 0] } }, face: 'T1', mk: ['T1', 'D2'], mkc: PUR },
              { s: '건너감', mv: FO5, face: 'T2', mk: ['T2', 'D1'], mkc: PUR },
              { s: '둘째 돌진', cast: '강습 활공', by: SH + '#3', bm: { [SH + '#3']: { to: [0, 58] }, [SH + '#4']: { to: [0, -58] } }, face: 'T2', mk: ['T2', 'D1'], mkc: PUR },
              { s: '건너감', mv: FO7, face: 'T1', mk: [] },
              { s: '마지막 돌진', cast: '강습 활공', by: SH + '#5', bm: { [SH + '#5']: { to: [-58, 0] }, [SH + '#6']: { to: [58, 0] } }, face: 'T1', mk: [] }
            ],
            roles: [['둘째 · 북 → 남', ''], ['셋째 · 동 → 서', ''], ['북 → 북동 → 동 → 남동', ''], ['남 → 남서 → 서 → 북서', ''], ['셋째 · 서 → 동', ''], ['둘째 · 남 → 북', ''], ['첫째 · 서 → 동', ''], ['첫째 · 동 → 서', '']],
            sw: { 1: '보스와 가까운 순서가 바뀌면 힐러가 표식을 받아 웅덩이를 못 밟음.', 2: '줄이 짧으면 강습 활공 피해가 큼.' },
            fx: [['d', '불속성 저항 감소', '표식 · 돌진을 맞은 사람', '잠깐', '웅덩이를 밟지 않기']],
            kp: ['힐러 = 시계 방향 45°', '표식 → 맞은편으로'] }
        ] },

      { id: 'pd3s3', name: '변옥의 화염 폭풍 · 죽음의 운명 · 격노', color: '#a03a3a',
        wake: '회오리 셋이 북 · 남동 · 남서에 생김. 회오리 웅덩이(반지름 5m)는 밟지 않기. 무리는 탱커 · 원거리(북) / 힐러 · 근접(남).',
        cards: [
          { h: '변옥의 화염 폭풍 = 큰 전체 + 회오리 셋 → 변옥의 화염(60° 부채꼴 둘씩 세 번) → 암흑의 겁화천초(쉐어 / 산개)', en: 'Firestorms of Asphodelos · Flames of Asphodelos · Experimental Ashplume · Ashplume', cast: '변옥의 화염',
            d: [...D0(), ...TWU(1), ...TWZ(1, 6), ...FLC(300, 2, 'warn', 2), ...FLC(300, 3, 'bad', 3), ...FLC(0, 3, 'warn', 3), ...FLC(0, 4, 'bad', 4), ...FLC(60, 4, 'bad', 4), ON('T1', FLA1.T1, 40, 5, 'buf', 5, { c: PUR }), ON('H1', FLA1.H1, 40, 5, 'buf', 5, { c: PUR }), ...R8.map(r => ON(r, ASP[r], 30, 6))],
            cap: '변옥의 화염 폭풍 = 큰 전체 + 가장자리에 회오리 셋(북 · 남동 · 남서) · 변옥의 화염 = 보스에서 60° 부채꼴이 마주 보는 둘씩 1초 간격으로 세 번(첫 방향은 때마다 다름) → 둘째로 터질 곳에 섰다가 첫째가 터진 자리로 · 탱커 · 원거리는 북쪽 / 힐러 · 근접은 남쪽 · 마력 연성: 암흑의 겁화천초 = 큰 검은 구슬이면 두 무리가 쉐어(반지름 8m) · 작은 검은 구슬이면 산개(반지름 6m) · 이어서 변옥의 화염 한 번 더',
            start: S(FO5, FO7),
            steps: [
              '[변옥의 화염 폭풍] 큰 전체 피해 + 회오리 셋(북 · 남동 · 남서): 파티 경감 · 탱커 · 원거리는 북쪽 · 힐러 · 근접은 남쪽으로.',
              '[기술 전조] 변옥의 화염 · 북서 · 남동이 먼저 터질 곳(예시): 둘째로 터질 북 · 남에서 경계 가까이 기다림.',
              '[변옥의 화염] 첫째 부채꼴 둘(60°): 북 · 남이라 무사.',
              '[변옥의 화염] 둘째 · 셋째 부채꼴이 이어짐: 첫째가 터진 북서 · 남동으로 한 걸음 옮겨 무사.',
              '[암흑의 겁화천초] 큰 검은 구슬이면 탱커 하나 · 힐러 하나에게 쉐어(반지름 8m): 두 무리가 넷씩 맞음.',
              '[암흑의 겁화천초] 작은 검은 구슬이면 저마다 반지름 6m 원: 회오리를 피해 여덟 자리로 산개.'
            ],
            seq: [
              { s: '회오리 셋', cast: '변옥의 화염 폭풍', by: PX, mv: FLA2, face: 'T1', tint: { c: '#ff6a20', a: 0.22 }, tg: TGT(PX), mk: [] },
              { s: '둘째 자리', face: 'T1', mk: [] },
              { s: '첫째', cast: '변옥의 화염', by: PX, face: 'T1', mk: [] },
              { s: '옮김', cast: '변옥의 화염', by: PX, mv: FLA1, face: 'T1', mk: [] },
              { s: '넷씩', cast: '암흑의 겁화천초', by: PX, face: 'T1', mk: ['T1', 'H1'], mkc: PUR },
              { s: '산개', cast: '암흑의 겁화천초', by: PX, mv: ASP, face: 'T1', mk: R8, mkc: PUR }
            ],
            roles: [['북 무리', '산개 북서 안쪽'], ['북 무리', '산개 북동 안쪽'], ['남 무리', '산개 서'], ['남 무리', '산개 동'], ['남 무리', '산개 남서 안쪽'], ['남 무리', '산개 남동 안쪽'], ['북 무리', '산개 북서 바깥'], ['북 무리', '산개 북동 바깥']],
            sw: { 3: '크게 돌지 말고 보스 가까이에서 한 걸음만.', 5: '회오리 웅덩이도 밟으면 피해가 큼.' },
            kp: ['둘째 자리 → 첫째 자리', '북 = 탱 · 원거리 / 남 = 힐 · 근접'] },

          { h: '변옥의 폭풍 = 탱커 둘 줄(변옥의 불) + 회오리 셋 · 보스 셋의 60° 부채꼴(변옥의 바람)을 한 사람씩 유도', en: 'Storms of Asphodelos · Winds of Asphodelos · Beacons of Asphodelos', cast: '변옥의 폭풍',
            d: [...D0(), ...TWU(), ...TWZ(1, 4), ...FLC(300, 1, 'bad', 1), ...FLC(0, 2, 'bad', 2), ...FLC(60, 2, 'bad', 2), TE(C0, STO.T1, PX, 'T1', 3, 4, TBC), TE(C0, STO.T2, PX, 'T2', 3, 4, TBC), ON('T1', STO.T1, 30, 4, 'bad', 4, { c: TBC }), ON('T2', STO.T2, 30, 4, 'bad', 4, { c: TBC }),
              ...['D1', 'D4', 'D2'].map(r => CQ(C0, DIRTO(C0, STO[r]), 60, 200, 4, 'bad', 4, { ok: [r] })), ...[['D3', 0], ['H2', 1], ['H1', 2]].map(([r, i]) => CQ(TWP[i], DIRTO(TWP[i], STO[r]), 60, 200, 4, 'bad', 4, { ok: [r], c: '#ff8a4a' }))],
            cap: '변옥의 화염을 한 번 더 피한 뒤 바로 변옥의 폭풍 · 변옥의 불 = 줄 둘 → 탱커가 가져가 북서 · 북동 안쪽(반지름 6m) · 변옥의 바람 = 회오리마다 가장 가까운 한 사람, 보스와 가장 가까운 셋에게 60° 부채꼴 → D3 · H1 · H2는 회오리 옆 바깥쪽에서 벽 쪽으로 유도 · D1 · D4 · D2는 보스 남쪽 바로 앞에 나란히 → 여덟 모두 하나씩만 맞음 · 맞으면 불속성 저항이 줄어 두 번 맞으면 쓰러짐',
            start: ASP,
            steps: [
              '[변옥의 화염] 첫째 부채꼴 둘(60°): 둘째로 터질 북 · 남에서 기다려 무사.',
              '[변옥의 화염] 둘째 · 셋째가 이어짐: 첫째가 터진 북서 · 남동으로 옮김.',
              '[기술 전조] 변옥의 폭풍: T1 · T2가 줄을 가져가 북서 · 북동 안쪽 · D3 북 · H1 남서 · H2 남동 회오리 옆 · D1 · D4 · D2는 보스 남쪽.',
              '[변옥의 바람] 회오리 셋 · 보스에서 60° 부채꼴 여섯과 탱커의 변옥의 불(반지름 6m)이 함께 터짐: 모두 하나씩만 맞음.'
            ],
            seq: [
              { s: '첫째', cast: '변옥의 화염', by: PX, mv: FLA2, face: 'T1', mk: [] },
              { s: '옮김', cast: '변옥의 화염', by: PX, mv: FLA1, face: 'T1', mk: [] },
              { s: '자리', cast: '변옥의 폭풍', by: PX, mv: STO, face: 'T1', mk: ['T1', 'T2'], mkc: TBC },
              { s: '한꺼번에', cast: '변옥의 바람', by: PX, face: 'T1', mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['줄 · 북서 안쪽', '경감'], ['줄 · 북동 안쪽', '경감'], ['남서 회오리 옆', ''], ['남동 회오리 옆', ''], ['보스 남서', ''], ['보스 남동', ''], ['북 회오리 옆', ''], ['보스 남쪽', '']],
            sw: { 2: '보스와 더 가까운 사람이 넷이 되면 부채꼴 대상이 바뀜.', 3: '두 가지에 함께 맞은 사람은 쓰러짐.' },
            fx: [['d', '불속성 저항 감소', '맞은 사람 모두', '잠깐', '두 번 맞지 않기']],
            kp: ['회오리 옆 셋 = 벽 쪽', '보스 앞 셋 = 남쪽', '탱커 = 줄'] },

          { h: '어둠불꽃 회오리 → 열 분사 네 번 유도 → 어둠 회오리(17m 넉백) → 불꽃 회오리(도넛) 안쪽 → 암흑의 겁화천초', en: 'Darkblaze Twister · Searing Breeze · Dark Twister · Burning Twister · Ashplume', cast: '어둠불꽃 회오리',
            d: [...D0(), ...TWU(), ...TWZ(1, 9), TE(C0, TWP[0], PX, TW, 1, 6, '#7a4ad0'), TE(C0, TWP[1], PX, TW + '#2', 1, 7, '#ff5a30'), TE(C0, TWP[2], PX, TW + '#3', 1, 7, '#ff5a30'), ...STA.map((a, i) => ZC(P(a, 43), 30, i + 1, 'warn', i + 1)), ...STA.map((a, i) => ZC(P(a, 43), 30, i + 2)),
              DN(TWP[1], 35, 100, 6, 'warn', 6), DN(TWP[2], 35, 100, 6, 'warn', 6), DN(TWP[1], 35, 100, 7), DN(TWP[2], 35, 100, 7), ON('T1', ST3.T1, 40, 8, 'buf', 8, { c: PUR }), ON('H1', ST3.H1, 40, 8, 'buf', 8, { c: PUR })],
            cap: '어둠불꽃 회오리 = 보스와 회오리 셋이 줄로 이어짐 · 검은 줄 하나(그림 북쪽) = 어둠 회오리(17m 넉백) · 붉은 줄 둘 = 불꽃 회오리(안쪽 반지름 7m만 안전한 도넛) · 그 전에 열 분사 네 번 → 모두 한 무리로 검은 줄 회오리의 오른쪽부터 시계 방향으로 돌며 유도하고 돌아옴 → 검은 줄 회오리에 붙어 탱커 · 원거리는 왼쪽 · 힐러 · 근접은 오른쪽 붉은 회오리로 밀림 → 웅덩이(5m)는 밟지 않고 그 바로 바깥 → 암흑의 겁화천초(그림은 쉐어 예시)',
            start: STO,
            steps: [
              '[어둠불꽃 회오리] 검은 줄 하나(북쪽) · 붉은 줄 둘: 모두 검은 줄 회오리의 오른쪽 안쪽에 모임.',
              '[열 분사] 첫 번째 원(반지름 6m)을 두고 시계 방향으로: 다음 자리(동남쪽)로.',
              '[열 분사] 두 번째 원: 두고 바로 다음 자리(남쪽)로.',
              '[열 분사] 세 번째 원: 두고 바로 다음 자리(서쪽)로.',
              '[열 분사] 네 번째 원을 두고 검은 줄 회오리 앞으로: 탱커 · 원거리는 왼쪽 · 힐러 · 근접은 오른쪽을 등지고 섬.',
              '[어둠 회오리] 검은 줄 회오리에서 17m 넉백: 저마다 붉은 회오리 앞으로 밀려남.',
              '[불꽃 회오리] 붉은 회오리 둘에서 도넛(안쪽 7m만 안전): 웅덩이 바로 바깥이라 무사.',
              '[암흑의 겁화천초] 구슬 크기: 큰 검은 구슬이면 두 무리가 넷씩 쉐어(반지름 8m) · 작은 구슬이면 그 자리에서 산개.'
            ],
            seq: [
              { s: '줄 셋', cast: '어둠불꽃 회오리', by: PX, mv: STN(STA[0]), face: 'T1', mk: [] },
              { s: '첫째', cast: '열 분사', by: PX, mv: STN(STA[1]), face: 'T1', mk: [] },
              { s: '둘째', cast: '열 분사', by: PX, mv: STN(STA[2]), face: 'T1', mk: [] },
              { s: '셋째', cast: '열 분사', by: PX, mv: STN(STA[3]), face: 'T1', mk: [] },
              { s: '넷째', cast: '열 분사', by: PX, mv: KB0, face: 'T1', mk: [] },
              { s: '넉백', cast: '어둠 회오리', by: TW, kb: { from: TWP[0], d: 85, arrow: true }, mk: [] },
              { s: '도넛', cast: '불꽃 회오리', by: TW + '#2', mk: [] },
              { s: '넷씩', cast: '암흑의 겁화천초', by: PX, mv: ST3, face: 'T1', mk: ['T1', 'H1'], mkc: PUR }
            ],
            roles: [['왼쪽 회오리', ''], ['왼쪽 회오리', ''], ['오른쪽 회오리', ''], ['오른쪽 회오리', ''], ['오른쪽 회오리', ''], ['오른쪽 회오리', ''], ['왼쪽 회오리', ''], ['왼쪽 회오리', '']],
            sw: { 4: '넉백 방지 기술을 쓰면 도넛에 맞음.', 6: '회오리에서 7m보다 멀면 도넛에 맞고, 5m 안은 웅덩이.' },
            kp: ['검은 줄 = 넉백 시작', '붉은 줄 = 도넛 안쪽', '시계 방향 네 번'] },

          { h: '죽음의 운명(1 · 2 · 4 중첩) + 새떼 비상(안쪽을 보게) → 중첩만큼 맞기 → 생고의 불꽃 = 모두 체력 가득', en: "Death's Toll · Fledgling Flight · Ashen Eye · Life's Agonies", cast: '죽음의 운명',
            d: [...D0(), ...EYE(3, 4, false), ...EYEC(3, 'warn', 3, false), ...EYEC(4, 'buf', 4, false).map(z => Object.assign(z, { c: '#8a5ad8' }))],
            cap: '죽음의 운명 = 저마다 1 · 2 · 4 중첩 → 중첩 수만큼 공격을 맞아야 풀림 · 새떼 비상 넷(예시 딜러)은 이번에는 화살표가 안쪽을 보게 놓음(예시: D1 북 · D2 동 · D3 남 · D4 서) → 부채꼴 넷이 겹치는 수: 동서남북 바깥 = 1 · 대각 = 2 · 가운데 = 4 → 자기 중첩 자리로 · 이어서 생고의 불꽃(24초 시전)이 끝날 때 체력이 가득 차 있지 않으면 쓰러짐 → 가운데에 모여 치유 · 누가 몇 중첩인지는 예시',
            start: ST3,
            steps: [
              '[죽음의 운명] 저마다 1 · 2 · 4 중첩을 받음: 자기 중첩 수를 확인하고 보스 둘레로.',
              '[새떼 비상] 네 사람(예시 딜러): 화살표가 안쪽을 보게 D1 북 · D2 동 · D3 남 · D4 서로 · 나머지는 가운데.',
              '[기술 대비] 화령조 넷이 놓이면 중첩 자리로: 1 = 동서남북 바깥(예시 D1 · D3) · 2 = 대각(지원 넷) · 4 = 가운데(D2 · D4).',
              '[어둠의 눈동자] 안쪽으로 90° 부채꼴 넷: 자리마다 1 · 2 · 4번 맞아 죽음의 운명이 풀림.',
              '[기술 대비] 모두 가운데로 모임: 광역 치유 · 경감을 겹침.',
              '[생고의 불꽃] 시전이 끝날 때 체력이 가득 차 있어야 살아남음: 모두 가득 채움.'
            ],
            seq: [
              { s: '중첩', cast: '죽음의 운명', by: PX, mv: CLK(40), face: 'T1', tint: DARK, mk: [] },
              { s: '안쪽', cast: '새떼 비상', by: PX, mv: DT1, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: ORA },
              { s: '중첩 자리', mv: DT2, face: 'T1', mk: [] },
              { s: '1 · 2 · 4번', cast: '어둠의 눈동자', by: SF, face: 'T1', mk: [] },
              { s: '모임', mv: CLK(24), face: 'T1', mk: [] },
              { s: '가득', cast: '생고의 불꽃', by: PX, face: 'T1', tint: { c: '#ff6a20', a: 0.22 }, mk: [] }
            ],
            roles: [['가운데 → 중첩 자리', ''], ['가운데 → 중첩 자리', ''], ['모두 가득 치유', ''], ['모두 가득 치유', ''], ['북(예시)', '화살표 확인'], ['동(예시)', '화살표 확인'], ['남(예시)', '화살표 확인'], ['서(예시)', '화살표 확인']],
            sw: { 3: '중첩이 남거나 덜 맞으면 쓰러짐.', 5: '경감보다 치유가 먼저. 한 사람이라도 체력이 모자라면 쓰러짐.' },
            fx: [['d', '죽음의 운명', '모두', '눈동자까지', '중첩 수만큼 맞기'], ['d', '받는 HP 회복 효과 감소', '모두', '생고의 불꽃 전', '치유를 일찍 시작']],
            kp: ['이번에는 화살표 = 안쪽', '1 바깥 · 2 대각 · 4 가운데'] },

          { h: '염암겁화 → 지옥불 불길 → 십자 불길 묶음 → 잿더미 화염 두 번 → 잿더미 대화염 = 격노', en: 'Gloryplume · Trail of Condemnation · Devouring Brand · Scorched Exaltation · Final Exaltation', cast: '잿더미 대화염',
            d: [...D0(), ORB1(1, 1), ZC(C0, 75, 1, 'warn'), ZC(C0, 75, 2), ON('T2', P(355, 88), 40, 3, 'buf', 3, { c: PUR }), ON('H2', P(175, 88), 40, 3, 'buf', 3, { c: PUR }), ...SBAND(4, 'bad', 4), ...['T1', 'T2', 'H1', 'H2'].map(r => ON(r, PRP[r], 30, 5, 'buf', 5, { c: ORA })), ...[0, 90, 180, 270].map(a => BQ(P(a, 100), P(a, 30), 25, 6, 'bad', 6))],
            cap: '앞에서 배운 기술이 그대로 한 번 더 · 염암겁화(그림은 큰 화염 + 큰 검은 구슬 예시: 북 · 남 가장자리에 넷씩) → 지옥불 불길(그림은 양옆 예시: 가운데 둘씩) → 십자 불길 + 겁화천초 + 열 분사 + 날개 소각 → 잿더미 화염 두 번 → 잿더미 대화염 시전이 끝나면 전멸 → 그 전에 처치',
            start: CLK(24),
            steps: [
              '[마력 연성: 염암겁화] 큰 화염 구슬(예시): 가운데에 큰 원 → 넷씩 북 · 남 가장자리로.',
              '[염암겁화] 가운데 반지름 15m 원: 가장자리라 무사.',
              '[염암겁화] 큰 검은 구슬(예시): 탱커 하나 · 힐러 하나에게 쉐어(반지름 8m) → 넷씩 나눠 맞음.',
              '[지옥불 불길] 양옆 머리에 불(예시) · 양옆을 돌진: 가운데 길에 지원 + 딜러 둘씩 넷.',
              '[지옥불 불똥] 지원 넷(예시)에게 쉐어(반지름 6m): 짝과 둘이 나눠 맞음.',
              '[십자 불길] 앞부분과 같은 묶음(겁화천초 → 열 분사 → 날개 소각): 북동 칸에 모여 처리.',
              '[잿더미 화염] 전체 피해가 두 번 이어짐: 남은 경감 · 치유를 모두 씀.',
              '[잿더미 대화염] 시전이 끝나면 전멸: 그 전에 처치.'
            ],
            seq: [
              { s: '큰 화염', cast: '마력 연성: 염암겁화', by: PX, mv: S(RIMG(NG, 0), RIMG(SG, 180)), face: 'T1', mk: [] },
              { s: '큰 원', cast: '염암겁화', by: PX, face: 'T1', mk: [] },
              { s: '넷씩', cast: '염암겁화', by: PX, face: 'T1', mk: ['T2', 'H2'], mkc: PUR },
              { s: '양옆 돌진', cast: '지옥불 불길', by: PX, bm: { [PX]: { to: [0, -94], leap: 1 } }, mv: PRP, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '둘씩', cast: '지옥불 불똥', by: PX, face: 180, mk: ['T1', 'T2', 'H1', 'H2'], mkc: ORA },
              { s: '십자', cast: '십자 불길', by: PX, bm: { [PX]: { to: C0, leap: 1 } }, mv: NEC, face: 'T1', mk: [] },
              { s: '두 번', cast: '잿더미 화염', by: PX, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '격노', cast: '잿더미 대화염', by: PX, face: 'T1', tint: { c: '#ff4010', a: 0.3 }, mk: [] }
            ],
            roles: RL(),
            sw: { 3: '어느 머리에 불이 있는지 먼저 확인.', 7: '십자 불길 뒤에는 잿더미 화염 두 번과 격노만 남음.' },
            kp: ['앞에서 배운 그대로', '격노 전 처치'] }
        ] }
    ])),
    GL: [
      ['지옥불 염격', '어떻게?', '무작위 둘의 줄을 탱커가 하나씩 가져가 북서 · 북동으로.'],
      ['검은 구슬', '어떻게?', '큰 구슬 = 넷씩 쉐어 둘 · 작은 구슬 = 산개.'],
      ['연속 강습 활공', '어디?', '첫째 = 새 맞은편 끝 → 맞고 시계 방향 · 둘째 = 새 옆.'],
      ['영검의 불꽃', '누구?', '힐러 둘이 시계 방향 45°로 네 번 · 나머지는 염령조 줄 늘이기.'],
      ['변옥의 폭풍', '어디?', '탱커 = 줄 · D3 H1 H2 = 회오리 옆 · D1 D4 D2 = 보스 남쪽.'],
      ['죽음의 운명', '어디?', '1 = 동서남북 바깥 · 2 = 대각 · 4 = 가운데.']
    ],
    EV: [
      ['pd3s0', 14, '잿더미 화염', 'aoe', null, 0, 1],
      ['pd3s0', 23, '지옥불 염격', 'tb', 'T1', 0, 5],
      ['pd3s0', 97, '지옥불 염격', 'tb', 'T1', 0, 5],
      ['pd3s0', 105, '잿더미 화염', 'aoe', null, 0, 1],
      ['pd3s0', 150, '지옥불 염격', 'tb', 'T1', 0, 5],
      ['pd3s1', 300, '반혼의 불꽃', 'aoe', null, 1, 1],
      ['pd3s1', 500, '반혼의 불꽃', 'aoe', null, 1, 1],
      ['pd3s1', 521, '검은 불사조', 'big', null, 2, 2],
      ['pd3s1', 536, '지옥불 염격', 'tb', 'T1', 2, 4],
      ['pd3s2', 637, '잿더미 화염', 'aoe', null, 2, 0],
      ['pd3s2', 645, '잿더미 화염', 'aoe', null, 2, 0],
      ['pd3s2', 656, '지옥불 염격', 'tb', 'T1', null, 0],
      ['pd3s3', 670, '변옥의 화염 폭풍', 'big', null, 0, 1],
      ['pd3s3', 713, '변옥의 폭풍', 'tb', 'T1', 1, 0],
      ['pd3s3', 749, '잿더미 화염', 'aoe', null, 4, 7],
      ['pd3s3', 798, '생고의 불꽃', 'big', null, 3, 6],
      ['pd3s3', 877, '잿더미 화염', 'aoe', null, 4, 7],
      ['pd3s3', 884, '잿더미 화염', 'aoe', null, 4, 7],
      ['pd3s3', 896, '잿더미 대화염', 'big', null, 4, 8]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '변옥편 영웅 3층 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 807 마의 전당 판데모니움: 변옥편(영웅) 3 · 페넥스(BNpcName 10720) · 화령조(10721) · 양염조(10722~10724) · 염령조(10725) · 어둠의 불꽃(10726) · 영검의 불꽃(10727) · 어둠불꽃 회오리(10728) · 어둠의 불꽃(66B9) · 어둠의 불꽃 발화(66BA · 66BB) · 빛의 불꽃(66BC · 66BD 원 7m) · 마력 연성: 겁화천초(66BE · 66C0) · 겁화천초(66BF 원 15m · 66C1 원 10m) · 마력 연성: 암흑의 겁화천초(66C2 · 66C4) · 암흑의 겁화천초(66C3 원 8m · 66C5 원 6m) · 마력 연성: 염암겁화(66C6 · 66C8 · 66CA · 66CC) · 염암겁화(66C7 원 15m · 66C9 원 6m · 66CB 원 10m · 66CD 원 8m) · 십자 불길(66CE~66D1 · 6D83) · 불비(66D2) · 대선풍(66D3 · 66D5) · 반혼의 불꽃(66D6) · 동반 연소(66D8 · 66D9 원 13m) · 연속 강습 활공(66E0 · 66E1 폭 6m) · 검은 불사조(66E4) · 새떼 비상(66AA) · 어둠의 눈동자(66E6 부채꼴 90°) · 영검의 불꽃(66E7) · 영검의 숨결(66E8) · 영검의 파동(66E9) · 양염의 날개(66EA · 66EB 원 6m) · 강습 활공(66EC 직선 폭 6m) · 죽음의 운명(66ED · Status 2762) · 생고의 불꽃(66EE) · 변옥의 화염 폭풍(66F0) · 변옥의 화염(66F1~66F4 부채꼴 60°) · 변옥의 폭풍(66F5) · 변옥의 바람(66F6 부채꼴 60°) · 변옥의 불(66F7 원 6m) · 어둠불꽃 회오리(66F8) · 어둠 회오리(66F9 넉백 17m) · 불꽃 회오리(66FA 도넛 7~20m) · 지옥불 불길(66FB · 66FC · 66FD 직선 40m × 15m) · 지옥불 화격(66FE 원 6m) · 지옥불 불똥(66FF 원 6m) · 지옥불 염격(6700 · 6701 원 6m) · 오른날개 소각(6702) · 왼날개 소각(6703) · 열 분사(6704 · 6705 원 6m) · 잿더미 화염(6706) · 잿더미 대화염(6C2B).'
      + ' 자료: 영문 위키(영웅 기술 설명 · 대처) · 공개 타임라인(cactbot p3s) · 공개 모듈(BossmodReborn P3SPhoinix 크기 · 간격 11~13m · 돌진 30m · 넉백 17m · 회오리 웅덩이 5m) · 한섭 파티 공략표(자리 · 징 · 순서 그림). 영상은 자막을 못 봐서(봇 확인) 영상 내용은 안 씀.'
      + ' 확인 못 함: 양옆 지옥불 불길 두 줄의 정확한 자리(그림은 가운데 폭 10m만 안전하게) · 회오리 중심 거리(공략표 그림 기준 약 15~16m · 그림 16m) · 영검의 불꽃 웅덩이 크기(그림 반지름 5m) · 죽음의 운명 1 · 2 · 4 중첩이 몇 명씩인지(그림 1 둘 · 2 넷 · 4 둘 예시) · 회복량 감소 디버프의 한글 이름과 시간 · 줄 색이 바뀌는 정확한 거리(약 30m로 알려짐 · 염령조 줄은 확인 못 함) · 양염조가 처음 나타나는 자리(예시) · 첫 부채꼴 · 첫 원 방향은 무작위라 그림은 예시 · 줄 · 표식 대상과 징 자리는 예시.'
      + ' 엔진 바람: 보스 머리 셋 가운데 불이 붙은 머리 보이기 · 한쪽 날개만 불타는 모습 · 사람 머리 위 번호(1~8)와 화살표 · 죽음의 운명 중첩 숫자 보이기.'
  });
})();
