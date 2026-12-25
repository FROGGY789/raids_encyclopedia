/* notes-ew-p4.js — 마의 전당 판데모니움: 변옥편 4 + 변옥편(영웅) 4 (헤스페로스 · 영웅은 전반 · 후반 두 전투)
 * 열쇠 pdn4 · pdns4 · 페이즈 pd4n0~pd4n2 · pd4s0~pd4s7 · lv 90. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 800 · 801 · BNpcName 10742 · 10744 헤스페로스 · 10743 폭발 에테르 · 10745 에테르 가시
 *       · Action 69CB~6A51 · 6819 · 6DAE~6DB2 · 6DDB · 6E22 · 6E74~6E78 · 6EB4~6EB8 한글 이름 · 범위 · Status 2530 · 2801~2804 · 2925~2927)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot p4n · p4s) · 공개 모듈(BossmodReborn P4N · P4S 자리 · 크기) · 한섭 파티 공략표(징 · 자리)
 * 지형: 전반 = 한 변 40m 네모(가장자리 가시) → 1m = 5 · 후반 = 반지름 20m 둥근 바닥(가장자리 가시) → 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const HS = '헤스페로스', HSC = '#a03038', OR = '폭발 에테르', TN = '에테르 가시';
  const ORC = '#6fc06a', TNC = '#c84a78';
  const EL = { 번개: '#a487f0', 용암: '#ef7a34', 독: '#6fb84a', 물: '#4a9ae0' };
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, DARK = { c: '#4a2a60', a: 0.2 }, ORA = '#e0a030', PUR = '#8a5ad8', TBC = '#e0503a', GRN = '#3fae5a', BLU = '#4a90e0', PNK = '#e0609a';
  const CT = '#4a80e0', CH = '#3fae5a', CD = '#e0503a'; // 역할 색: 탱커 · 힐러 · 딜러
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
  const MANY = (n, pts, r, c, sq, gq, o = {}, off = 0) => pts.map((p, i) => Object.assign({ b: NM(n, i + off), xy: p, r, c }, sq ? { sq } : {}, gq ? { gq, out: 'fade' } : {}, i + off ? { nl: 1 } : {}, typeof o === 'function' ? o(i) : o));
  const TE = (a, b, pa, pb, sq, gq, c = '#ffb040') => Object.assign({ te: [pa, pb], teP: [a, b], c, sq }, gq ? { gq } : {});
  const S = (...o) => Object.assign({}, ...o);
  const CLK = (d, off = 0) => ({ T1: P(0 + off, d), D4: P(45 + off, d), H2: P(90 + off, d), D2: P(135 + off, d), T2: P(180 + off, d), D1: P(225 + off, d), H1: P(270 + off, d), D3: P(315 + off, d) });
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
  // 시작 자리를 안 적은 카드(start: 0)는 첫 장면 자리로 두고 chain 이 앞 카드 끝 자리에서 이어 줌
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };

  /* ---- 전반: 네모 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false };
  const RIMS = [[[-100, -99], [100, -99]], [[-100, 99], [100, 99]], [[-99, -100], [-99, 100]], [[99, -100], [99, 100]]].map(([a, b]) => ({ z: 'band', a, b, w: 3, k: 'bad', c: '#c03050', env: 1 }));
  const MKS = [{ m: 'A', xy: [0, -72] }, { m: 'B', xy: [72, 0] }, { m: 'C', xy: [0, 72] }, { m: 'D', xy: [-72, 0] }, { m: '1', xy: [-24, -24] }, { m: '2', xy: [24, -24] }, { m: '3', xy: [24, 24] }, { m: '4', xy: [-24, 24] }];
  const BOSS = (xy = C0, o = {}) => Object.assign({ b: HS, xy, r: 9, c: HSC }, o);
  const D0 = (xy, o) => [SQ, ...RIMS, BOSS(xy, o), ...MKS];
  // 배경판 = 네모 넷 · 가운데 웅덩이
  const Q = { NW: [-50, -50], NE: [50, -50], SW: [-50, 50], SE: [50, 50] };
  const QB = (q, sq, k, gq, o) => BQ([Q[q][0], Q[q][1] - 50], [Q[q][0], Q[q][1] + 50], 100, sq, k, gq, o);
  const PANEL = (q, el, sq, gq) => [QB(q, sq, 'shade', gq, { c: EL[el] }), ZC(Q[q], 12.5, sq, 'bad', gq, { c: EL[el], ok: [] })];
  const BOOM = (q, sq, k = 'bad') => QB(q, sq, k, sq);

  /* ---- 후반: 둥근 바닥 ---- */
  const FLOOR = [{ z: 'donut', xy: C0, r1: 97.6, r2: 100.4, k: 'bad', c: '#e04a88', env: 1 }, DN(C0, 59.4, 60.6, 0, 'shade'), DN(C0, 19.4, 20.6, 0, 'shade')];
  const MK2 = [{ m: 'A', xy: P(0, 78) }, { m: 'B', xy: P(90, 78) }, { m: 'C', xy: P(180, 78) }, { m: 'D', xy: P(270, 78) }, { m: '1', xy: P(315, 44) }, { m: '2', xy: P(45, 44) }, { m: '3', xy: P(135, 44) }, { m: '4', xy: P(225, 44) }];
  const D2 = (xy = C0, o) => [...FLOOR, BOSS(xy, Object.assign({ md: '후반' }, o)), ...MK2];
  // 가장자리에서 반지름 20m 원: 바닥 밖으로 나가는 부분은 잘라 그림
  const BIG = (xy, sq, k = 'bad', gq) => DN(xy, 0.5, 100, sq, k, gq);
  const RNG = (pts, sq) => pts.map(p => DN(p, 97, 100, sq, 'bad', sq, { c: '#e0503a', ok: R8 })); // 큰 원(반지름 20m)의 자리: 테두리만
  const TOW = (pts, sq, gq) => pts.map(p => ZC(p, 20, sq, 'safe', gq, { c: '#5ad0b0' }));
  const THN = (pts, sq, gq, off = 0) => MANY(TN, pts, 3.2, TNC, sq, gq, {}, off);

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · Asphodelos: The Fourth Circle (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/Asphodelos:_The_Fourth_Circle_(Savage)', '기술표 · 페이즈별 순서 · 대처']
      : ['영문 위키(consolegameswiki) · Asphodelos: The Fourth Circle', 'https://ffxiv.consolegameswiki.com/wiki/Asphodelos:_The_Fourth_Circle', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'p4s' : 'p4n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + (savage ? 'p4s' : 'p4n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'P4S1 · P4S2 Hesperos' : 'P4NHesperos'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 자리 · 순서'],
    ...(savage ? [['한섭 파티 공략표(변옥편 영웅)', 'https://docs.google.com/spreadsheets/d/1VMzjx', '한국 파티가 쓰는 징 · 자리 · 순서']] : [])
  ];

  /* ---- 공통 자리(네모) ---- */
  const HOME = { T1: [0, -28], T2: [22, -28], D1: [-24, 16], D2: [24, 16], H1: [-34, 44], H2: [34, 44], D3: [-12, 54], D4: [12, 54] };
  const TB = { T1: [0, -48], T2: [34, -20], D1: [-22, 20], D2: [22, 20], H1: [-30, 46], H2: [30, 46], D3: [-10, 56], D4: [10, 56] };
  // 남쪽 두 구석(번개 = 가운데에서 멀리)
  const COR = { T1: [-90, 90], D1: [-74, 90], H1: [-90, 74], D3: [-58, 90], T2: [90, 90], D2: [74, 90], H2: [90, 74], D4: [58, 90] };
  const FAN = (list, a0, st, d, o = C0) => Object.fromEntries(list.map((r, i) => [r, P(a0 + i * st, d, o)]));

  /* =========================== 일반 =========================== */
  // 물 넉백(15m): 남동(물) 빼고 가운데에 붙음
  const WK = FAN(['H1', 'D1', 'D3', 'T1', 'T2', 'D2', 'D4', 'H2'], 195, 34.3, 20);
  const SPN = { T1: [16, -90], D1: [90, -90], H1: [90, -30], D3: [20, -24], T2: [90, 30], D2: [20, 26], H2: [90, 90], D4: [16, 90] };
  const STN = S({ H1: [58, 50] }, FAN(['T1', 'T2', 'D2', 'H2', 'D4', 'D3', 'D1'], 0, 51.43, 22, [58, 50]));
  const SK = { T1: [-26, -14], T2: [28, -14], D1: [-28, 8], D2: [30, 8], H1: [-24, 30], H2: [28, 32], D3: [-36, 48], D4: [40, 48] };
  const TW4 = [[-40, -40], [40, -40], [-40, 40], [40, 40]];
  const TWN = { T1: [-44, -50], H1: [-32, -36], T2: [44, -50], H2: [32, -36], D1: [-32, 36], D3: [-44, 50], D2: [32, 36], D4: [44, 50] };
  // 이동 공격: 북쪽 끝
  const WALLN = { D3: [-64, -92], H1: [-50, -92], D1: [-36, -92], T1: [-22, -92], T2: [22, -92], D2: [36, -92], H2: [50, -92], D4: [64, -92] };
  const KBN = S(FAN(['D1', 'T1', 'T2', 'D2'], 204, -16, 34, [0, -100]), FAN(['D3', 'H1', 'H2', 'D4'], 204, -16, 49, [0, -100])); // 25m 밀려도 옆 벽 가시에 안 닿는 각도
  const OBA = [0, 45, 90, 135, 180, 225, 270, 315], OBX = OBA.map(a => a % 90 ? P(a, 118) : P(a, 88)), OBN = OBA.map(a => P(a, 52));
  const OBC = i => ({ c: [CD, CT, CD, CH, CD, CT, CD, CH][i] });
  const OR0 = { D3: P(0, 30), T1: P(45, 30), D4: P(90, 30), H2: P(135, 30), D2: P(180, 30), T2: P(225, 30), D1: P(270, 30), H1: P(315, 30) };
  const OR1 = { T1: P(0, 38), D3: P(45, 38), H2: P(90, 38), D4: P(135, 38), T2: P(180, 38), D2: P(225, 38), H1: P(270, 38), D1: P(315, 38) };

  // 구슬 ↔ 가까운 사람 줄 (북쪽부터 시계 방향 자리 순서)
  const OBL8 = (o, q) => Object.keys(o).map((w, k) => { const i = Math.round(((Math.atan2(o[w][0], -o[w][1]) * 180 / Math.PI + 360) % 360) / 45) % 8; void k; return TE(NM(OR, i), w, i % 2 ? P(OBA[i], 110) : OBX[i], o[w], q, q, OBC(i).c); });

  H.add({
    key: 'pdn4', raid: '마의 전당 판데모니움: 변옥편 4', en: ['asphodelos: the fourth circle', 'p4n'], names: ['마의 전당 판데모니움: 변옥편 4', '변옥편 4층'], lv: 90,
    BC: { [HS]: HSC, [OR]: ORC },
    ov: { title: '한눈에 보는 변옥편 4층', one: '헤스페로스. 바닥에 깔린 배경판의 색을 보고 가장자리 · 가운데 · 산개 · 쉐어를 고르고, 칼과 망토 중 어느 쪽이 빛나는지 보고 피하는 레이드',
      lines: ['**번개** = 구석 · **물기둥** = 가운데에서 넉백 · **독** = 산개 · **용암** = 모여서 쉐어', '**이동 공격** = 칼이면 보스가 간 벽에 붙기 · 망토면 그 앞에 서서 밀려남', '**마법검 벨로네: 원형** = 내 역할이 금지되지 않은 원 안으로', '**마법검 벨로네: 폭발** = 내 역할이 아닌 구슬 하나만'],
      wipe: '가장자리 가시에 닿음 · 번개를 가운데에서 맞음 · 내 역할이 금지된 원이나 구슬에 닿음 · 파멸의 각인이 셋 쌓임',
      text: '한 변 40m 네모 바닥 · 가장자리는 가시. 우아한 적출 = 탱버 · 집단 참수 · 피갈퀴 = 전체 · 지옥 찌르기 = 직선. 극장 창조 → 배경판(번개 · 물기둥 · 독 · 용암). 피갈퀴 뒤에는 마법검 벨로네: 원형(역할 금지 원 넷) 또는 폭발(역할 금지 구슬 여덟). 이동 공격(칼 · 망토). 뒷부분은 배경판 넷에 원형 · 이동 공격이 섞여 반복.',
      flow: [['기본', '극장 창조 · 배경판', '번개 · 물기둥 · 독 · 용암', HSC], ['벨로네', '원형 · 폭발', '이동 공격(칼 · 망토)', '#6fc06a'], ['반복', '배경판 넷', '원형 · 이동 공격이 섞임', '#8a5ad8']] },
    PH: LINK([
      { id: 'pd4n0', name: '준비 · 추천 징 · 배경판', color: '#7d8aa0',
        wake: '한 변 40m 네모 바닥 · 가장자리 가시에 닿으면 바로 쓰러짐. 배경판은 색마다 할 일이 하나씩 정해져 있음.',
        cards: [
          { h: '준비 · 추천 징 · 우아한 적출 = 탱커 원형 탱버 · 집단 참수 = 전체', en: 'Waymarks · Elegant Evisceration · Decollation', cast: '우아한 적출',
            d: [...D0(), ON('T1', TB.T1, 25, 3, 'bad', 3, { c: TBC })],
            cap: '네모 바닥(한 변 40m) · 가장자리 가시에 닿으면 바로 쓰러짐 · 추천 징(예시): A~D = 동서남북 · 1~4 = 안쪽 대각 · 우아한 적출 = 적개심 1위에게 원형 강한 공격(반지름 5m) → 나머지는 뒤쪽 · 집단 참수 = 피할 수 없는 전체',
            start: HOME,
            steps: [
              '[추천 징] 한 변 40m 네모 바닥 · 가장자리 가시에 닿으면 쓰러짐 · A~D = 동서남북 · 1~4 = 안쪽 대각(예시): 모두 보스 둘레로.',
              '[기술 전조] 우아한 적출 시전 · T1에게 표식: T1은 북쪽으로 조금 떨어지고 나머지는 남쪽으로.',
              '[우아한 적출] T1에게 원형 강한 공격(반지름 5m): 다른 사람은 원 밖.',
              '[집단 참수] 피할 수 없는 전체 피해: 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HS), face: 'T1' },
              { s: '표식', mv: TB, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '탱버', cast: '우아한 적출', by: HS, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '전체', cast: '집단 참수', by: HS, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['북쪽 · 경감', ''], ['원 밖', ''], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '원 안에 다른 사람이 있으면 함께 큰 피해.' },
            kp: ['가장자리 가시 = 쓰러짐', '탱커 옆 비우기'] },

          { h: '극장 창조 → 배경판: 번개 = 가운데에서 가장 먼 구석으로', en: 'Setting the Scene · Pinax · Levinstrike Mekhane', cast: '번개 무대장치',
            d: [...D0(), ...PANEL('NW', '번개', 1, 4), BOOM('NW', 2, 'warn'), ZC(C0, 80, 3, 'warn'), BOOM('NW', 4), ZC(C0, 80, 4)],
            cap: '극장 창조 = 바닥에 색이 있는 배경판이 깔림(처음에는 번개 하나 · 그림 북서는 예시) · 배경판 = 깔린 판이 빛나고 약 10초 뒤 그 칸이 터짐 · 번개 = 칸이 터지면서 가운데에서 가까울수록 아픈 전체 → 구석으로 · 판 한가운데 웅덩이는 밟지 않기',
            start: TB,
            steps: [
              '[극장 창조] 북서(예시)에 보랏빛 번개 배경판: 한가운데 웅덩이를 밟지 않고 보스 둘레로.',
              '[배경판] 번개 배경판이 빛남: 약 10초 뒤 그 칸 전체가 터짐.',
              '[기술 대비] 번개 = 가운데에서 가까울수록 아픔: 넷씩 남서 · 남동 구석으로.',
              '[번개 무대장치] 북서 칸이 터지고 가운데에서 번개가 퍼짐: 구석이라 피해가 작음.'
            ],
            seq: [
              { s: '번개 판', cast: '극장 창조', by: HS, mv: HOME, face: 'T1', mk: [] },
              { s: '빛남', cast: '배경판', by: HS, face: 'T1', mk: [] },
              { s: '구석', mv: COR, face: 'T1', mk: [] },
              { s: '번개', cast: '번개 무대장치', by: HS, face: 'T1', mk: [] }
            ],
            roles: RL(),
            sw: { 3: '가운데에 남아 있으면 번개 피해에 쓰러짐.' },
            kp: ['보라 = 번개 = 구석'] },

          { h: '배경판: 물기둥 = 가운데에 붙어 넉백 15m · 지옥 찌르기 = 한 사람 쪽 직선', en: 'Well Mekhane · Hell Skewer', cast: '물기둥 무대장치',
            d: [...D0(), ...PANEL('SE', '물', 1, 3), BOOM('SE', 1, 'warn'), BOOM('SE', 3), BQ([0, 0], [142, 142], 30, 5, 'warn'), BQ([0, 0], [142, 142], 30, 6)],
            cap: '물기둥 = 칸이 터지면서 가운데에서 바깥으로 15m 넉백 → 보스 바로 옆(가운데 4m 안)에 서야 가시까지 안 밀림 · 넉백 방지로 버텨도 됨 · 지옥 찌르기 = 무작위 한 사람(예시 H2) 쪽 직선(폭 6m · 끝까지) → 옆으로 비킴',
            start: COR,
            steps: [
              '[배경판] 남동(예시)의 파란 물기둥 배경판이 빛남: 그 칸을 비우고 보스 쪽으로 움직일 준비.',
              '[기술 대비] 자리: 남동 칸을 빼고 보스 바로 옆(가운데 4m 안)에 붙음.',
              '[물기둥 무대장치] 남동 칸이 터지고 15m 밀려남: 가운데에 붙어 있어 가시 앞에서 멈춤.',
              '[집단 참수] 다시 보스 둘레로 모이며 전체 피해: 광역 치유.',
              '[기술 전조] 보스가 한 사람(예시 H2) 쪽으로 칼을 겨눔: 모두 그 직선 밖으로.',
              '[지옥 찌르기] 보스에서 끝까지 뻗는 직선(폭 6m): 옆이라 무사.'
            ],
            seq: [
              { s: '물 판', cast: '배경판', by: HS, face: 'T1', mk: [] },
              { s: '가운데', mv: WK, face: 'T1', mk: [] },
              { s: '넉백', cast: '물기둥 무대장치', by: HS, kb: { from: C0, d: 75, arrow: true }, face: 'T1', mk: [] },
              { s: '전체', cast: '집단 참수', by: HS, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '겨눔', mv: { D2: [-6, 34], H2: [10, 60], D4: [-4, 72], H1: [-46, 30], D3: [-30, 60] }, face: 135, mk: ['H2'], mkc: PNK },
              { s: '직선', cast: '지옥 찌르기', by: HS, face: 135, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '보스에서 두세 걸음만 떨어져도 가시까지 밀려 쓰러짐.', 4: '직선은 보스 앞에 넓게 깔리니 보스 옆으로 비키는 것이 빠름.' },
            kp: ['파랑 = 물 = 가운데', '찌르기 = 옆으로'] },

          { h: '배경판: 독 = 저마다 5m 원 → 산개 · 용암 = 한곳에 모여 쉐어(6m)', en: 'Acid Mekhane · Lava Mekhane', cast: '독 무대장치',
            d: [...D0(), ...PANEL('SW', '독', 1, 3), BOOM('SW', 2, 'warn'), BOOM('SW', 3), ...R8.map(r => ON(r, SPN[r], 25, 3)), ...PANEL('NE', '용암', 4, 6), BOOM('NE', 5, 'warn'), BOOM('NE', 6), ON('H1', STN.H1, 30, 6, 'buf', 6, { c: EL.용암 })],
            cap: '독 = 칸이 터지면서 저마다 반지름 5m 원 → 터지는 칸 밖에서 서로 10m 이상 떨어짐 · 용암 = 칸이 터지면서 한 사람(예시 H1)에게 쉐어(반지름 6m) → 터지는 칸 밖에 모두 모임 · 여러 판이 깔렸을 때는 빛나는 순서대로 하나씩 처리',
            start: S(HOME, { D2: [-6, 34], H2: [10, 60], D4: [-4, 72], H1: [-46, 30], D3: [-30, 60] }),
            steps: [
              '[극장 창조] 남서(예시)에 초록 독 배경판: 웅덩이를 밟지 않고 동쪽으로 물러남.',
              '[배경판] 독 배경판이 빛남: 터질 칸 밖에서 저마다 10m 이상 떨어짐.',
              '[독 무대장치] 남서 칸이 터지고 저마다 반지름 5m 원: 서로 떨어져 있어 안 겹침.',
              '[극장 창조] 다른 때 북동(예시)에 주황 용암 배경판: 빛나면 모일 준비.',
              '[배경판] 용암 배경판이 빛남: 모두 남동에 모임.',
              '[용암 무대장치] 북동 칸이 터지고 한 사람(예시 H1)에게 쉐어(반지름 6m): 모두 나눠 맞음.'
            ],
            seq: [
              { s: '독 판', cast: '극장 창조', by: HS, mv: { T1: [0, -28], T2: [22, -28], D1: [-14, 30], D2: [24, 16], H1: [4, 46], H2: [34, 44], D3: [6, 70], D4: [26, 72] }, face: 'T1', mk: [] },
              { s: '산개', cast: '배경판', by: HS, mv: SPN, face: 'T1', mk: R8, mkc: EL.독 },
              { s: '독', cast: '독 무대장치', by: HS, face: 'T1', mk: R8, mkc: EL.독 },
              { s: '용암 판', cast: '극장 창조', by: HS, face: 'T1', mk: [] },
              { s: '모임', cast: '배경판', by: HS, mv: STN, face: 'T1', mk: [] },
              { s: '쉐어', cast: '용암 무대장치', by: HS, face: 'T1', mk: ['H1'], mkc: EL.용암 }
            ],
            roles: RL(),
            sw: { 2: '두 원이 겹치면 살아남기 어려움.', 5: '쉐어를 피하려고 혼자 떨어지면 남은 사람이 더 아픔.' },
            kp: ['초록 = 독 = 산개', '주황 = 용암 = 모임'] }
        ] },

      { id: 'pd4n1', name: '벨로네 · 이동 공격', color: '#6fc06a',
        wake: '역할 그림에 금지 표시가 있는 원 · 구슬은 그 역할이 닿으면 안 됨. 색은 그림에서 파랑 = 탱커 금지 · 초록 = 힐러 금지 · 빨강 = 딜러 금지.',
        cards: [
          { h: '피갈퀴 → 마법검 벨로네: 원형 = 금지된 역할이 아닌 사람이 원 넷에 들어감', en: 'Bloodrake · Belone Coils', cast: '폭발',
            d: [...D0(), ...TW4.map((p, i) => ZC(p, 20, 2, 'warn', 3, { c: [CD, CD, CT, CH][i] })), ...TW4.map((p, i) => ZC(p, 20, 4, 'safe', 4, { c: [CD, CD, CT, CH][i] }))],
            cap: '피갈퀴 = 전체 · 원형 = 가운데 둘레에 운석 원 넷(반지름 4m) · 원 위 그림에 금지 표시가 있는 역할은 들어가면 안 됨 · 원마다 다른 역할이 한 명 이상 들어가야 함 · 그림은 북쪽 둘 = 딜러 금지(빨강) · 남서 = 탱커 금지(파랑) · 남동 = 힐러 금지(초록) 예시',
            start: STN,
            steps: [
              '[피갈퀴] 모두의 에테르를 빨아들이는 전체 피해: 가운데로 모여 광역 치유.',
              '[마법검 벨로네: 원형] 운석 원 넷이 나타남: 북쪽 둘 = 딜러 금지 · 남서 = 탱커 금지 · 남동 = 힐러 금지(예시).',
              '[기술 대비] 원 나누기: T1 · H1은 북서 · T2 · H2는 북동 · D1 · D3은 남서 · D2 · D4는 남동 원으로.',
              '[폭발] 운석이 떨어짐: 원마다 금지되지 않은 사람이 둘씩 있어 대폭발 없음.'
            ],
            seq: [
              { s: '전체', cast: '피갈퀴', by: HS, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '원 넷', cast: '마법검 벨로네: 원형', by: HS, face: 'T1', mk: [] },
              { s: '들어감', mv: TWN, face: 'T1', mk: [] },
              { s: '폭발', cast: '폭발', by: HS, face: 'T1', mk: [] }
            ],
            roles: [['북서 원(예시)', ''], ['북동 원(예시)', ''], ['북서 원(예시)', ''], ['북동 원(예시)', ''], ['남서 원(예시)', ''], ['남동 원(예시)', ''], ['남서 원(예시)', ''], ['남동 원(예시)', '']],
            sw: { 3: '빈 원이 있으면 대폭발 = 모두에게 큰 피해.' },
            kp: ['내 역할 금지면 다른 원'] },

          { h: '이동 공격: 칼이 빛남 = 보스가 간 벽에 붙기 / 망토가 빛남 = 보스 앞에서 25m 넉백', en: 'Northerly Shift (sword / cloak) · Shifting Strike', cast: '이동 공격',
            d: [...D0(), CQ([0, -100], 180, 120, 260, 2, 'warn'), CQ([0, -100], 180, 120, 260, 3)],
            cap: '이동 공격 = 보스가 가운데에 섰다가 기술 이름의 방향(예시 북) 벽으로 옮겨 감 · 칼이 빛나면 그 벽에서 안쪽으로 120° 부채꼴 → 보스 옆 벽에 붙음 · 망토가 빛나면 그 벽에서 25m 넉백 → 보스 바로 앞에 서서 반대쪽으로 밀려남(넉백 방지도 가능) · 북 · 남 · 동 · 서는 때마다 다름',
            start: TWN,
            steps: [
              '[이동 공격: 북] 보스가 가운데에서 북쪽 벽을 노림 · 칼이 빛남: 모두 북쪽 벽으로.',
              '[이동 공격: 북] 보스가 북쪽 벽으로 옮겨 감: 보스 양옆 벽에 바짝 붙음.',
              '[이동 공격] 벽에서 안쪽으로 120° 부채꼴: 보스 옆이라 무사.',
              '[이동 공격: 북] 다른 때 망토가 빛남: 옮겨 갈 북쪽 벽 바로 앞에 부채꼴로 섬.',
              '[이동 공격] 벽에서 25m 넉백: 보스 앞이라 남쪽으로 밀려도 가시에 안 닿음.'
            ],
            seq: [
              { s: '칼', cast: '이동 공격: 북', by: HS, mv: S(WALLN, {}), face: 0, mk: [] },
              { s: '벽으로', cast: '이동 공격: 북', by: HS, bm: { [HS]: { to: [0, -93], leap: true } }, face: 180, mk: [] },
              { s: '부채꼴', cast: '이동 공격', by: HS, face: 180, mk: [] },
              { s: '망토', cast: '이동 공격: 북', by: HS, mv: KBN, face: 180, tint: DARK, mk: [] },
              { s: '넉백', cast: '이동 공격', by: HS, kb: { from: [0, -100], d: 125, arrow: true }, face: 180, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '벽에서 몇 걸음만 안쪽이면 부채꼴에 맞음.', 4: '옆으로 비스듬히 서면 옆 벽 가시로 밀려 쓰러짐.' },
            kp: ['칼 = 보스 옆 벽', '망토 = 보스 앞'] },

          { h: '피갈퀴 → 마법검 벨로네: 폭발 = 구슬 여덟 · 내 역할이 아닌 구슬 하나씩', en: 'Bloodrake · Belone Bursts', cast: '마법검 벨로네: 폭발',
            d: [...D0(), ...MANY(OR, OBX.map((p, i) => i % 2 ? P(OBA[i], 110) : p), 4, ORC, 2, 4, OBC), ...OBL8(OR0, 2), ...OBL8(OR1, 3)],
            cap: '폭발 = 가장자리에 구슬 여덟이 생겨 가까운 사람과 줄로 이어져 다가옴 · 구슬 그림에 금지 표시가 있는 역할이 닿으면 쓰러짐 · 하나에 닿을 때마다 파멸의 각인이 쌓이고 셋이면 죽음의 선고 → 한 사람이 하나씩(두 개까지) · 그림: 빨강 = 딜러 금지 · 파랑 = 탱커 금지 · 초록 = 힐러 금지(예시)',
            start: 0,
            steps: [
              '[피갈퀴] 전체 피해: 가운데로 모여 광역 치유.',
              '[마법검 벨로네: 폭발] 가장자리에 폭발 에테르 여덟: 가까운 사람과 줄로 이어짐.',
              '[기술 대비] 옆 사람과 자리를 바꿈: 딜러 금지(동서남북)는 탱커 · 힐러가 · 나머지(대각)는 딜러가.',
              '[폭발] 구슬이 다가와 터짐: 한 사람이 하나씩 받아 파멸의 각인은 하나뿐.'
            ],
            seq: [
              { s: '전체', cast: '피갈퀴', by: HS, mv: OR0, bm: { [HS]: { to: C0, leap: true } }, face: 'T1', tint: FLASH, mk: [] },
              { s: '구슬 여덟', cast: '마법검 벨로네: 폭발', by: HS, face: 'T1', mk: [] },
              { s: '자리 바꿈', mv: OR1, face: 'T1', mk: [] },
              { s: '폭발', cast: '폭발', by: OR, bm: Object.fromEntries(OBN.map((p, i) => [NM(OR, i), p])), face: 'T1', mk: [] }
            ],
            roles: [['딜러 금지 구슬(예시 북)', ''], ['딜러 금지 구슬(예시 남)', ''], ['딜러 금지 구슬(예시 서)', ''], ['딜러 금지 구슬(예시 동)', ''], ['힐러 금지 구슬(예시)', ''], ['탱커 금지 구슬(예시)', ''], ['탱커 금지 구슬(예시)', ''], ['힐러 금지 구슬(예시)', '']],
            sw: { 3: '세 개째에 닿으면 죽음의 선고.' },
            kp: ['내 역할 아닌 구슬', '한 사람 하나'] }
        ] },

      { id: 'pd4n2', name: '뒷부분 · 섞여서 반복', color: '#8a5ad8',
        wake: '새 기술은 없음. 배경판 넷이 차례로 터지는 사이에 지옥 찌르기 · 원형 · 이동 공격이 끼어듦.',
        cards: [
          { h: '극장 창조(넷) → 배경판 둘 → 지옥 찌르기 → 마법검 벨로네: 원형', en: 'Setting the Scene (all) · Pinax ×2 · Hell Skewer · Belone Coils', cast: '배경판',
            d: [...D0(), ...PANEL('NW', '번개', 1, 2), ...PANEL('NE', '용암', 1, 7), ...PANEL('SW', '독', 1, 4), ...PANEL('SE', '물', 1, 7), BOOM('NW', 2), ZC(C0, 80, 2), BQ([0, 0], [142, 142], 30, 3, 'bad', 3), BOOM('SW', 4), ...R8.map(r => ON(r, SPN[r], 25, 4)),
              ...TW4.map((p, i) => ZC(p, 20, 5, 'warn', 5, { c: [CD, CD, CT, CH][i] })), ...TW4.map((p, i) => ZC(p, 20, 6, 'safe', 6, { c: [CD, CD, CT, CH][i] }))],
            cap: '배경판 넷이 모두 깔리고 하나씩 빛남(순서는 때마다 다름) · 번개 · 물기둥과 독 · 용암이 번갈아 나옴 → 빛난 칸 밖에서 그 색의 할 일을 함 · 사이사이 지옥 찌르기 · 피갈퀴 · 원형 · 그림은 번개 → 독 → (물기둥 → 용암) 예시',
            start: 0,
            steps: [
              '[극장 창조] 네 칸 모두 배경판: 북서 번개 · 북동 용암 · 남서 독 · 남동 물(예시) · 웅덩이는 밟지 않기.',
              '[번개 무대장치] 북서 칸 + 가운데 번개: 넷씩 남서 · 남동 구석이라 무사.',
              '[지옥 찌르기] 한 사람 쪽 직선(폭 6m): 보스 옆으로 비킴.',
              '[독 무대장치] 남서 칸 + 저마다 5m 원: 남서 밖에서 서로 떨어짐.',
              '[마법검 벨로네: 원형] 남은 배경판을 기다리는 동안 운석 원 넷: 금지되지 않은 원으로.',
              '[폭발] 운석이 떨어짐: 이어서 물기둥이면 가운데로 · 용암이면 모일 준비.'
            ],
            seq: [
              { s: '판 넷', cast: '극장 창조', by: HS, mv: { T1: [0, -28], T2: [22, -28], D1: [-24, 16], D2: [24, 16], H1: [-24, 32], H2: [24, 32], D3: [-12, 54], D4: [12, 54] }, face: 'T1', mk: [] },
              { s: '번개', cast: '번개 무대장치', by: HS, mv: S(COR, { H1: [-88, 72], H2: [88, 72] }), face: 'T1', mk: [] },
              { s: '직선', cast: '지옥 찌르기', by: HS, mv: { T1: [0, -28], T2: [26, -14], D1: [-22, 14], D2: [-6, 32], H1: [-26, 30], D3: [-14, 48], D4: [2, 62], H2: [6, 78] }, face: 135, mk: [] },
              { s: '독', cast: '독 무대장치', by: HS, mv: SPN, face: 'T1', mk: R8, mkc: EL.독 },
              { s: '원 넷', cast: '마법검 벨로네: 원형', by: HS, mv: S(TWN, { T1: [-44, -48], T2: [32, -32], H2: [44, -32], D4: [30, 34], D2: [36, 24] }), face: 'T1', mk: [] },
              { s: '폭발', cast: '폭발', by: HS, face: 'T1', mk: [] }
            ],
            roles: RL(),
            sw: { 1: '구석으로 갈 때 한가운데 웅덩이를 밟지 않기.' },
            kp: ['빛나는 칸 → 색 → 할 일'] },

          { h: '물기둥 → 이동 공격 → 집단 참수 → 피갈퀴 · 폭발 (끝까지 반복)', en: 'Well Pinax · Directional Shift · Decollation', cast: '이동 공격',
            d: [...D0(), ...PANEL('SE', '물', 1, 2), BOOM('SE', 1, 'warn'), BOOM('SE', 2), CQ([0, -100], 180, 120, 260, 3, 'warn'), CQ([0, -100], 180, 120, 260, 4)],
            cap: '배경판이 끝나면 바로 이동 공격(칼 또는 망토) → 집단 참수 → 피갈퀴 · 폭발 → 이동 공격 → 집단 참수 → 우아한 적출 → 다시 극장 창조부터 반복 · 그림은 물기둥에 북쪽으로 밀린 뒤 칼 예시',
            start: 0,
            steps: [
              '[배경판] 남동 물기둥(예시)이 빛남: 남동을 빼고 보스 바로 옆에 붙음.',
              '[물기둥 무대장치] 15m 밀려남: 가운데에 붙어 있어 가시 앞에서 멈춤.',
              '[이동 공격: 북] 보스가 북쪽 벽으로 · 칼이 빛남(예시): 모두 보스 양옆 벽으로.',
              '[이동 공격] 120° 부채꼴: 벽에 붙어 있어 무사.',
              '[집단 참수] 전체 피해: 가운데로 돌아와 광역 치유 · 이어서 피갈퀴와 폭발.'
            ],
            seq: [
              { s: '물', cast: '배경판', by: HS, mv: WK, face: 'T1', mk: [] },
              { s: '넉백', cast: '물기둥 무대장치', by: HS, kb: { from: C0, d: 75, arrow: true }, face: 'T1', mk: [] },
              { s: '칼', cast: '이동 공격: 북', by: HS, mv: WALLN, bm: { [HS]: { to: [0, -93], leap: true } }, face: 180, mk: [] },
              { s: '부채꼴', cast: '이동 공격', by: HS, face: 180, mk: [] },
              { s: '전체', cast: '집단 참수', by: HS, mv: HOME, bm: { [HS]: { to: C0, leap: true } }, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: RL(),
            sw: { 2: '밀려난 자리에서 멀리 뛰어야 하니 칼과 망토를 먼저 확인.' },
            kp: ['판 끝 = 이동 공격 준비'] }
        ] }
    ]),
    GL: [
      ['번개(보라)', '어디?', '가운데에서 가장 먼 구석.'],
      ['물기둥(파랑)', '어디?', '보스 바로 옆 · 가운데 4m 안.'],
      ['독(초록)', '어떻게?', '저마다 10m 이상 떨어져 산개.'],
      ['용암(주황)', '어떻게?', '빛난 칸 밖에 모두 모여 쉐어.'],
      ['이동 공격', '어떻게?', '칼 = 보스가 간 벽 옆 · 망토 = 보스 바로 앞.'],
      ['벨로네', '어떻게?', '내 역할 금지 표시가 없는 원 · 구슬.']
    ],
    EV: [
      ['pd4n0', 15, '우아한 적출', 'tb', 'T1', 0, 3],
      ['pd4n0', 65, '집단 참수', 'aoe', null, 0, 4],
      ['pd4n0', 121, '우아한 적출', 'tb', 'T1', 0, 3],
      ['pd4n1', 199, '피갈퀴', 'aoe', null, 0, 1],
      ['pd4n1', 232, '집단 참수', 'aoe', null, null, 0],
      ['pd4n1', 292, '피갈퀴', 'aoe', null, 2, 1],
      ['pd4n1', 324, '우아한 적출', 'tb', 'T1', null, 0],
      ['pd4n2', 349, '피갈퀴', 'aoe', null, null, 0],
      ['pd4n2', 428, '집단 참수', 'aoe', null, 1, 5],
      ['pd4n2', 438, '피갈퀴', 'aoe', null, 1, 5],
      ['pd4n2', 491, '우아한 적출', 'tb', 'T1', null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '변옥편 4층 새로 씀(효월 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 800 마의 전당 판데모니움: 변옥편 4 · 헤스페로스(BNpcName 10742) · 폭발 에테르(10743) · 극장 창조(69CB) · 배경판(69CF) · 독 · 용암 · 물기둥 · 번개 무대장치(6A38 5m · 6A39 6m · 6A3A · 6A3B) · 피갈퀴(6A40) · 마법검 벨로네: 폭발(69D9) · 원형(69DD) · 폭발(6A41~6A46) · 대폭발(6A47~6A49) · 이동 공격(6A4A~6A4E · 6DAE~6DB2 · 부채꼴 120°) · 지옥 찌르기(6A4F 폭 6m) · 우아한 적출(6A50 5m) · 집단 참수(6A51) · 파멸의 각인(Status 2530).'
      + ' 자료: 영문 위키(일반 기술 설명 · 순서) · 공개 타임라인(cactbot p4n) · 공개 모듈(BossmodReborn P4NHesperos: 물기둥 넉백 15m · 망토 넉백 25m · 번개는 16m 밖부터 피해가 같음). 영상은 자막을 못 봐서(봇 확인) 영상 내용은 안 씀.'
      + ' 확인 못 함: 처음 극장 창조에서 깔리는 칸 수와 자리(그림은 하나씩 예시) · 마법검 벨로네: 원형 네 원의 정확한 자리(그림 가운데에서 약 11m 대각)와 금지 역할이 섞이는 수 · 구슬 여덟의 금지 역할 수와 순서 · 지옥 찌르기 대상 고르는 규칙 · 일반 격노 시간 · 징 자리는 예시.'
      + ' 엔진 바람: 구슬 · 원 위에 역할 금지 그림 표시 · 보스의 칼 · 망토만 빛나는 모습.'
  });
  /* =========================== 영웅 =========================== */
  const DP = ['D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'];
  const GA = ['T1', 'H1', 'D1', 'D3'], GB = ['T2', 'H2', 'D2', 'D4'];
  const RING = CLK(34);
  // 망토 · 역할 저주
  const DRK = (list, pos, sq, gq, c) => list.map(r => TE(HS, r, C0, pos[r], sq, gq, c));
  const CUR = { T1: [-6, -34], T2: [6, -34], H1: [-6, -46], H2: [6, -46], D3: [-46, -14], D1: [-34, 34], D2: [34, 34], D4: [46, -14] };
  const CURP = { T1: [-7, -30], T2: [7, -30], H1: [-7, -43], H2: [7, -43], D1: [-21, 34], D3: [-9, 46], D4: [9, 46], D2: [21, 34] };
  const CHL = { H1: [-78, -40], T1: [-27, -50], T2: [27, -50], H2: [78, -40], D1: [-18, 52], D3: [-6, 64], D4: [6, 64], D2: [18, 52] };
  // 배경판 묶음 1: 북서 번개 · 북동 용암 · 남서 독 · 남동 물
  const PSET = (m, sq, gq) => Object.entries(m).flatMap(([q, el]) => PANEL(q, el, sq, typeof gq === 'object' ? gq[el] : gq));
  const M1 = { NW: '번개', NE: '용암', SW: '독', SE: '물' }, M2 = { NW: '물', NE: '독', SW: '번개', SE: '용암' }, M3 = { NW: '번개', NE: '물', SW: '용암', SE: '독' };
  const EH = { D1: [1, -96], T1: [50.5, -96], T2: [96, -75], D2: [96, -25], H2: [96, 25], D4: [96, 75], D3: [50.5, 96], H1: [1, 96] }; // 번개(16m) 밖이면서 서로 10m 간격
  const EHW = { T1: [-40, -66], D1: [-40, -14], D2: [-40, 38], T2: [-40, 92], H1: [-92, -92], D3: [-92, -40], D4: [-92, 12], H2: [-92, 64] };
  const ZIG = (a0, st, lo, hi) => Object.fromEntries(['H1', 'D3', 'D1', 'T1', 'T2', 'D2', 'D4', 'H2'].map((r, i) => [r, P(a0 + i * st, i % 2 ? lo : hi)]));
  const WKN = ZIG(-63, 18, 17, 30); // 물 넉백 13m: 북쪽으로 밀리게
  const LAVW = { H1: [-76, -76], T1: [-63, -84], D1: [-88, -66], D3: [-78, -91], H2: [-31, -32], T2: [-17, -40], D2: [-19, -19], D4: [-43, -22] };
  const GRPD = (g, a) => ({ [g[1]]: P(a - 12, 25), [g[0]]: P(a - 36, 22), [g[2]]: P(a + 36, 22), [g[3]]: P(a + 12, 25) });
  const LV2 = { H1: [64, -64], T1: [49, -69], D1: [77, -53], D3: [73, -79], H2: [-64, 64], T2: [-49, 69], D2: [-77, 53], D4: [-73, 79] }; // 밀려난 뒤 넷씩 모임
  const WLE = { D3: [92, -64], H1: [92, -50], D1: [92, -36], T1: [92, -22], T2: [92, 22], D2: [92, 36], H2: [92, 50], D4: [92, 64] };
  const KBE = S(FAN(['T1', 'D1', 'D2', 'T2'], 298, -18.7, 34, [100, 0]), FAN(['H1', 'D3', 'D4', 'H2'], 297, -18, 47, [100, 0]));
  // 폭발 구슬: 같은 저주 둘씩
  const VR = { T1: P(0, 34), T2: P(45, 34), D3: P(90, 34), D4: P(135, 34), D1: P(180, 34), D2: P(225, 34), H1: P(270, 34), H2: P(315, 34) };
  const PR2 = (a, d, s) => [P(a - s, d), P(a + s, d)];
  const PAIRS = (o, d, s) => Object.fromEntries(Object.entries(o).flatMap(([a, [x, y]]) => { const q = PR2(+a, d, s); return [[x, q[0]], [y, q[1]]]; }));
  const V1 = PAIRS({ 0: ['D1', 'D2'], 90: ['H1', 'H2'], 180: ['T1', 'T2'], 270: ['D3', 'D4'] }, 56, 7);
  const V2 = PAIRS({ 45: ['D1', 'D2'], 135: ['H1', 'H2'], 225: ['T1', 'T2'], 315: ['D3', 'D4'] }, 62, 7);
  const OB4 = [0, 90, 180, 270], OBD = [45, 135, 225, 315];
  const OCOL = [CT, CD, CD, CH]; // 북 · 동 · 남 · 서 = 탱커 · 딜러 · 딜러 · 힐러 구슬
  const OBL = [CT, CD, CD, CH]; // 북동 · 남동 · 남서 · 북서
  const SAFE8 = { T1: [30, 24], T2: [80, 24], H1: [24, 74], H2: [84, 74], D1: [54, 26], D2: [28, 48], D3: [84, 48], D4: [54, 78] };
  // 원형 운석
  const TWS = (sq, k, c, gq) => TW4.map(p => ZC(p, 20, sq, k, gq, { c }));
  const COIL_TH = { H1: [-44, -44], T1: [44, -44], T2: [-44, 44], H2: [44, 44], D3: [-7, -20], D4: [20, -7], D2: [7, 20], D1: [-20, 7] };
  const COIL_TH2 = S(COIL_TH, { D3: [0, -88], D4: [88, 0], D2: [0, 88], D1: [-88, 0] });
  const COIL_D = { D3: [-44, -44], D4: [44, -44], D1: [-44, 44], D2: [44, 44], T1: [0, -34], H2: [36, 0], T2: [0, 34], H1: [-36, 0] };
  const CUR2 = { D1: [-6, 34], D2: [6, 34], D3: [-6, 46], D4: [6, 46], T1: [-20, -30], T2: [20, -30], H1: [-46, 10], H2: [46, 10] };
  const CUR2P = { D1: [-7, 30], D2: [7, 30], D3: [-7, 43], D4: [7, 43], T1: [-20, -30], T2: [20, -30], H1: [-8, -44], H2: [8, -44] };
  const CHL2 = { D1: [-27, 50], D2: [27, 50], D3: [-78, 40], D4: [78, 40], T1: [-18, -52], T2: [18, -52], H1: [-6, -64], H2: [6, -64] };

  /* ---- 후반 자리 ---- */
  const FAR0 = { T1: P(0, 24), T2: P(180, 24), D1: P(225, 26), D2: P(135, 26), H1: P(250, 50), H2: P(110, 50), D3: P(300, 54), D4: P(60, 54) };
  const NSP = { T1: [-7, -63], T2: [7, -63], D3: [-12, -78], D4: [12, -78], D1: [-7, 63], D2: [7, 63], H1: [-12, 78], H2: [12, 78] };
  const EWP = { T1: [-63, -7], D1: [-63, 7], D3: [-78, -12], H1: [-78, 12], T2: [63, -7], D2: [63, 7], D4: [78, -12], H2: [78, 12] };
  const IN4 = [[-24.7, -24.7], [24.7, -24.7], [-24.7, 24.7], [24.7, 24.7]], OUT4 = [[-56.6, -56.6], [56.6, -56.6], [-56.6, 56.6], [56.6, 56.6]];
  const TW8 = { T1: IN4[0], T2: IN4[1], D1: IN4[2], D2: IN4[3], D3: OUT4[0], D4: OUT4[1], H1: OUT4[2], H2: OUT4[3] };
  const E90 = [90, 0], W90 = [-90, 0], N90 = [0, -90], S90 = [0, 90];
  const FARP = { T1: [-88, 0], T2: [88, 0], D1: [-16, 14], D2: [16, 14], H1: [-14, 30], H2: [14, 30], D3: [-10, -26], D4: [10, -26] };
  const NEARP = { T1: [-26, -8], T2: [26, -8], D1: [-14, 56], D2: [14, 56], H1: [-50, 50], H2: [50, 50], D3: [-62, -44], D4: [62, -44] };
  // 제2막
  const A2T = [[-20, -90], [20, 90], [90, -20], [-90, 20]], A2F = [[90, 20], [-90, -20], [20, -90], [-20, 90]];
  const DDP = { T1: [-7, -34], T2: [7, -34], D1: [-26, 26], D2: [26, 26], H1: [-46, 40], H2: [46, 40], D3: [-12, 54], D4: [12, 54] };
  const MID2 = { T1: P(0, 27), T2: P(45, 27), D1: P(225, 27), D2: P(135, 27), H1: P(270, 27), H2: P(90, 27), D3: P(315, 27), D4: P(180, 27) };
  const DRKB = S(MID2, { T2: P(20, 88), H1: P(200, 88) });
  const F1P = [[30, -80], [43, -76], [20, -69]];
  const neg = p => [-p[0], -p[1]], rot = p => [p[1], -p[0]]; // rot = 반시계 90°
  const SET1 = S({ T2: [-10, -88], H1: [10, 88] }, { H2: F1P[0], D3: F1P[1], D4: F1P[2] }, { T1: neg(F1P[0]), D1: neg(F1P[1]), D2: neg(F1P[2]) });
  const F2P = F1P.map(p => rot(p)); // 북동 1시 → 서쪽 10시
  const SET2 = S({ H2: [88, -10], H1: [-88, 10] }, { D1: F2P[0], T1: F2P[1], T2: F2P[2] }, { D2: neg(F2P[0]), D3: neg(F2P[1]), D4: neg(F2P[2]) });
  // 제3막
  const A3E = [[63.6, -63.6], [87, -23.3], [87, 23.3], [63.6, 63.6]], A3W = A3E.map(([x, y]) => [-x, y]);
  const K0 = { T2: [-62, 0], T1: [14, 0], D1: [14, -13], D2: [14, 13], H1: [27, -20], H2: [27, 20], D3: [30, -6], D4: [30, 7] };
  const K1 = { T2: [-4, -8], T1: [-86, 0], D1: [-58, -30], D2: [-58, 30], D3: [62, -62], H1: [84, -23], H2: [84, 23], D4: [62, 62] };
  const K1B = S(K1, { T2: [20, -6], T1: [-40, 0], D1: [-46, -16], D2: [-46, 16] });
  const K2 = { T2: [74, 0], T1: [-38, 0], D1: [-46, -16], D2: [-46, 16], D3: [-62, -62], H1: [-84, -23], H2: [-84, 23], D4: [-62, 62] };
  const K3 = { T2: [-4, 0], T1: [88, 0], D1: [62, -30], D2: [62, 30], D3: [-26, -22], H1: [-18, -8], H2: [-18, 8], D4: [-26, 22] };
  // 제4막 · 십자 탑
  const A4T = [N90, E90, S90, W90], A4F = [[63.6, -63.6], [63.6, 63.6], [-63.6, 63.6], [-63.6, -63.6]];
  const R4 = CLK(32); // T1 북 · D4 북동 · H2 동 · D2 남동 · T2 남 · D1 남서 · H1 서 · D3 북서
  const BL = { D1: 0, D2: 3, D4: 2, D3: 1 }, PU = { T1: 3, H2: 0, T2: 1, H1: 2 }; // 파랑 = 탑 가시 · 보라 = 원 가시
  const B4 = { T1: P(0, 88), H2: P(90, 88), T2: P(180, 88), H1: P(270, 88), D4: P(45, 90), D2: P(135, 90), D1: P(225, 90), D3: P(315, 90) };
  const LUMP = (a, who) => { const oth = R8.filter(r => r !== who), o = {}; o[who] = P(a, 92); oth.forEach((r, i) => { o[r] = P(a + [-34, -12, 12, 34, -26, 0, 26][i], i < 4 ? 42 : 56); }); return o; };
  // 종막
  const FA = [270, 315, 0, 45, 90, 135, 180, 225], FO = ['T1', 'H1', 'D1', 'D3', 'T2', 'H2', 'D2', 'D4'], F8 = FA.map(a => P(a, 60));
  const G1 = [-50, -50], G2 = [50, 50];
  const FSP = { T1: [-6, -44], T2: [-44, -6], H1: [-40, -84], H2: [-84, -40], D1: [6, 44], D2: [44, 6], D3: [40, 84], D4: [84, 40] };
  const FTW = Object.fromEntries(FO.map((r, i) => [r, F8[i]]));
  // 커튼콜
  const CA = { T1: 0, D4: 45, H2: 90, D2: 135, T2: 180, D1: 225, H1: 270, D3: 315 }, CR = CLK(46);
  const CTH = r => P(CA[r] + 180, 94), OUTC = (...l) => Object.fromEntries(l.map(r => [r, P(CA[r], 92)])), INC = (...l) => Object.fromEntries(l.map(r => [r, CR[r]]));
  const TURN = (o, d) => Object.fromEntries(Object.entries(o).map(([r, v]) => { const a = Math.atan2(v[0], -v[1]) * 180 / Math.PI, l = Math.hypot(v[0], v[1]); return [r, P(a + d, l)]; }));
  const STING = (off, sq, k = 'bad') => [0, 1, 2, 3, 4, 5, 6, 7].map(i => CQ(C0, off + i * 45, 30, 210, sq, k));
  const CTE = (list, sq, gq) => list.map((r, i) => TE(TN + (Object.keys(CA).indexOf(r) ? '#' + (Object.keys(CA).indexOf(r) + 1) : ''), r, CTH(r), CR[r], sq, gq, PUR));
  const CTN = () => THN(Object.keys(CA).map(CTH), 1, 0);

  H.add({
    key: 'pdns4', raid: '마의 전당 판데모니움: 변옥편(영웅) 4', en: ['asphodelos: the fourth circle (savage)', 'p4s'], names: ['마의 전당 판데모니움: 변옥편(영웅) 4', '변옥편 영웅 4층'], lv: 90,
    BC: { [HS]: HSC, [OR]: ORC, [TN]: TNC },
    ov: { title: '한눈에 보는 변옥편 영웅 4층', one: '전반은 역할을 가르는 피갈퀴와 배경판 네 색, 후반은 가시 울타리의 순서를 외우는 전투. 두 전투가 이어지고, 후반까지 가면 전멸해도 후반부터 다시 시작하는 레이드',
      lines: ['**피갈퀴 A · B** = A에 안 빨린 쪽이 줄 · B에 안 빨린 쪽이 저주', '**배경판 + 이동 공격** = 번개 · 물기둥 뒤에 독 · 용암, 셋째 칸과 함께 칼 · 망토', '**가시 울타리** = 줄이 이어진 순서대로 원과 탑이 터짐', '**커튼콜** = 디버프 시간 순서대로 한 명씩 줄을 끊음'],
      wipe: '줄 · 저주를 잘못된 역할이 받음 · 삼면 배경 때 안전 속성 밖 · 탑을 비움 · 보라 표식이 겹쳐 터짐 · 전반 체력을 절반 밑으로 못 내림 · 격노',
      text: '전반(네모): 집단 참수 · 피갈퀴 A · B → 역할 저주 · 망토 휘두르기 → 우아한 적출(두 번) → 극장 창조 · 배경판 · 이동 공격 → 복수 · 속성 · 폭발 · 삼면 배경 → 원형 둘 → 배경판 반복 → 집단 참수 격노. 후반(둥근 바닥): 가시의 비극 제1막 ~ 제4막 · 종막 · 커튼콜 둘 → 극한 충격 격노.',
      flow: [['전반', '피갈퀴 · 배경판', '복수 · 폭발 · 원형', HSC], ['후반 1', '가시의 비극 제1 · 2 · 3막', '근거리 · 원거리 마격', '#c84a78'], ['후반 2', '제4막 · 종막', '커튼콜 둘 → 격노', PUR]] },
    PH: LINK([
      { id: 'pd4s0', name: '전반 · 피갈퀴 · 역할 저주', color: '#7d8aa0',
        wake: '한 변 40m 네모 바닥 · 가장자리 가시에 닿으면 바로 쓰러짐. 라이트 파티 둘(예시 1 = T1 · H1 · D1 · D3 / 2 = T2 · H2 · D2 · D4)을 정해 둠.',
        cards: [
          { h: '준비 · 추천 징 · 집단 참수 = 전체 · 우아한 적출 = 두 번 맞는 탱버 → 교대', en: 'Waymarks · Decollation · Elegant Evisceration', cast: '우아한 적출',
            d: [...D0(), ON('T1', TB.T1, 25, 4, 'bad', 4, { c: TBC }), ON('T2', [0, -48], 25, 5, 'bad', 5, { c: TBC })],
            cap: '네모 바닥(한 변 40m) · 가장자리 가시에 닿으면 바로 쓰러짐 · 추천 징(예시): A~D = 동서남북 · 1~4 = 안쪽 대각 · 집단 참수 = 큰 전체 · 우아한 적출 = 두 번 치는 원형 탱버(반지름 5m) · 첫 타 뒤 받는 피해가 늘어 둘째 타는 버티기 어려움 → 첫 타 뒤 도발로 교대(또는 무적)',
            start: HOME,
            steps: [
              '[추천 징] 한 변 40m 네모 바닥 · 가장자리 가시 · A~D = 동서남북 · 1~4 = 안쪽 대각(예시): 자리와 라이트 파티 둘을 정해 둠.',
              '[집단 참수] 피할 수 없는 큰 전체 피해: 경감 · 광역 치유.',
              '[기술 전조] 우아한 적출 시전 · T1에게 표식: T1은 북쪽 · T2는 바로 옆에서 이어받을 준비 · 나머지는 남쪽.',
              '[우아한 적출] 첫 타: T1이 원형 강한 공격(반지름 5m)을 받음.',
              '[우아한 적출] 둘째 타: T2가 도발하고 북쪽 자리로 · T1은 물러남.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HS), face: 'T1' },
              { s: '전체', cast: '집단 참수', by: HS, face: 'T1', tint: FLASH, mk: [] },
              { s: '표식', mv: TB, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '첫 타', cast: '우아한 적출', by: HS, face: 'T1', aggro: { [HS]: 'T1' }, mk: ['T1'], mkc: TBC },
              { s: '둘째 타', cast: '우아한 적출', by: HS, mv: { T1: [-40, -14], T2: [0, -48] }, face: 'T2', aggro: { [HS]: 'T2' }, mk: ['T2'], mkc: TBC }
            ],
            roles: [['첫 타', '교대 뒤 물러남'], ['첫 타 뒤 도발', '둘째 타'], ['광역 치유', '탱커 회복'], ['광역 치유', '탱커 회복'], ['경감', ''], ['경감', ''], ['경감', ''], ['경감', '']],
            sw: { 4: '도발이 늦으면 T1이 두 번 다 맞고 쓰러짐.' },
            kp: ['적출 = 첫 타 뒤 도발'] },

          { h: '피갈퀴 A · B → 마법검 벨로네: 역할(저주) · 망토 휘두르기(줄) = 안 빨린 쪽이 처리', en: 'Bloodrake ×2 · Aetheric Chlamys · Director’s Belone · Inversive Chlamys', cast: '망토 휘두르기',
            d: [...D0(), ...DRK(DP, RING, 1, 1, '#e05060'), ...DRK(TH, RING, 3, 3, '#e05060'), ...TH.map(r => TE(HS, r, C0, CHL[r], 6, 7, PNK)), ...TH.map(r => ON(r, CHL[r], 25, 7, 'bad', 7, { c: PNK }))],
            cap: '피갈퀴 A = 딜러 넷 또는 탱커 · 힐러 넷에게 줄(전체 피해는 아님) → 망토에 저장 · 피갈퀴 B도 둘 중 한쪽(같을 수도 다를 수도 있음) · 세 역할 저주는 닿으면 옮겨 감 → B에 안 빨린 넷이 가져야 함 · 망토 휘두르기 줄은 가로채기 → A에 안 빨린 넷이 가져야 함 · 그림: A = 딜러 · B = 탱커 · 힐러 → 저주 = 딜러 · 줄 = 탱커 · 힐러',
            start: 0,
            steps: [
              '[피갈퀴] A: 딜러 넷(예시)에게 줄 → 망토 줄은 탱커 · 힐러 몫으로 기억.',
              '[에테르 망토] 방금 빨아들인 에테르를 망토에 담음: 자리 그대로.',
              '[피갈퀴] B: 탱커 · 힐러 넷(예시)에게 줄 → 역할 저주는 딜러 몫으로 기억.',
              '[마법검 벨로네: 역할] 무작위 넷에게 세 역할 저주: 탱커 · 힐러는 보스 북쪽에 뭉치고 딜러는 벌어짐.',
              '[기술 대비] 저주 옮기기: 딜러가 D1 → D2 → D3 → D4 순서로 뭉친 넷을 스치며 저주를 받아 남쪽으로.',
              '[저주 발동] 딜러 넷이 저주를 지님: 무사히 지나감 · 이어서 망토 줄 넷은 앞에 선 탱커 · 힐러가 가로챔.',
              '[망토 휘두르기] 줄이 붙은 T1 · T2 · H1 · H2에게 반지름 5m 원: 서로 떨어지고 딜러는 남쪽에 그대로.'
            ],
            seq: [
              { s: 'A = 딜러', cast: '피갈퀴', by: HS, mv: RING, face: 'T1', mk: DP, mkc: '#e05060' },
              { s: '망토', cast: '에테르 망토', by: HS, face: 'T1', tint: DARK, mk: [] },
              { s: 'B = 탱힐', cast: '피갈퀴', by: HS, face: 'T1', mk: TH, mkc: '#e05060' },
              { s: '저주', cast: '마법검 벨로네: 역할', by: HS, mv: CUR, face: 'T1', mk: ['T1', 'H2', 'D1', 'D4'], mkc: PUR },
              { s: '옮기기', mv: S(CURP, { D1: [[-14, -52], CURP.D1], D2: [[14, -52], CURP.D2] }), face: 'T1', mk: DP, mkc: PUR },
              { s: '저주 발동', cast: '저주 발동', by: HS, mv: CHL, face: 'T1', mk: DP, mkc: PUR },
              { s: '줄 폭발', cast: '망토 휘두르기', by: HS, face: 'T1', mk: TH, mkc: PNK }
            ],
            roles: [['안 빨린 쪽 = 처리', 'A 줄 · B 저주'], ['안 빨린 쪽 = 처리', 'A 줄 · B 저주'], ['안 빨린 쪽 = 처리', 'A 줄 · B 저주'], ['안 빨린 쪽 = 처리', 'A 줄 · B 저주'], ['안 빨린 쪽 = 처리', '저주 순서 1'], ['안 빨린 쪽 = 처리', '저주 순서 2'], ['안 빨린 쪽 = 처리', '저주 순서 3'], ['안 빨린 쪽 = 처리', '저주 순서 4']],
            why: { D1: 'B에 안 빨린 쪽이 저주를 가져야 하므로 뭉친 사람들을 차례로 스쳐 받음.' },
            sw: { 4: '한 번 넘긴 사람은 저주 저항이 생겨 다시 못 받음 → 한 명씩 차례로.', 6: 'A · B에서 모두 같은 쪽이 빨렸으면 남은 넷이 저주와 줄을 둘 다 가짐.' },
            kp: ['A에 안 빨림 = 줄', 'B에 안 빨림 = 저주'] }
        ] },

      { id: 'pd4s1', name: '전반 · 배경판 · 이동 공격', color: '#4a9ae0',
        wake: '배경판 순서는 늘 (번개 또는 물기둥) → (독 또는 용암) → 남은 번개 · 물기둥 → 남은 독 · 용암. 셋째 칸이 빛날 때 이동 공격이 함께 옴.',
        cards: [
          { h: '배경판: 번개 → 독 → 물기둥 + 이동 공격(칼) → 용암', en: 'Setting the Scene · Pinax · Shift (sword)', cast: '배경판',
            d: [...D0(), ...PSET(M1, 1, { 번개: 3, 독: 4, 물: 6, 용암: 8 }), BOOM('NW', 2, 'warn'), BOOM('SW', 2, 'warn'), BOOM('NW', 3), ZC(C0, 80, 3), BOOM('SW', 4), ...R8.map(r => ON(r, EH[r], 25, 4)), BOOM('SE', 6), CQ([0, -100], 180, 120, 260, 7), BOOM('NE', 8), ON('H1', LAVW.H1, 30, 8, 'buf', 8, { c: EL.용암 }), ON('H2', LAVW.H2, 30, 8, 'buf', 8, { c: EL.용암 })],
            cap: '극장 창조 = 네 칸에 배경판(자리는 때마다 다름) · 배경판 = 두 칸이 3초 간격으로 빛나고 차례로 터짐 → 남은 두 칸은 뒤이어 하나씩 · 번개 = 가운데에서 16m 밖 · 독 = 저마다 5m 원 · 물기둥 = 가운데에서 13m 넉백 · 용암 = 힐러 둘에게 넷씩 쉐어(6m) · 터지는 칸에 있으면 주는 피해량 감소 · 이동 공격: 칼 = 보스가 간 벽에서 120° 부채꼴',
            start: 0,
            steps: [
              '[극장 창조] 북서 번개 · 북동 용암 · 남서 독 · 남동 물(예시): T1이 보스를 가운데에 두고 모두 웅덩이를 피해 섬.',
              '[배경판] 번개 → 독 순서로 빛남: 두 칸 모두 서쪽이라 여덟이 동쪽 절반 가장자리로 벌어짐.',
              '[번개 무대장치] 북서 칸 + 가운데 번개(16m 안은 큰 피해): 가장자리라 피해가 작음.',
              '[독 무대장치] 남서 칸 + 저마다 5m 원: 벌어진 자리 그대로.',
              '[이동 공격: 북] 물기둥 칸이 빛나고 보스는 칼을 듦: 가운데에서 북쪽을 등지고 붙음.',
              '[물기둥 무대장치] 남동 칸 + 13m 넉백: 북쪽 벽 앞까지 밀려 보스가 옮겨 갈 곳 옆으로.',
              '[이동 공격] 북쪽 벽에서 120° 부채꼴: 보스 양옆 벽에 바짝 붙어 무사.',
              '[용암 무대장치] 북동 칸 + 힐러 둘에게 쉐어(반지름 6m): 북서에서 넷씩 나눠 섬.'
            ],
            seq: [
              { s: '판 넷', cast: '극장 창조', by: HS, mv: { T1: [0, -30], T2: [22, -26], H1: [-26, 28], H2: [26, 28], D1: [-28, 8], D2: [28, 8], D3: [-14, 42], D4: [14, 42] }, face: 'T1', mk: [] },
              { s: '번개 · 독', cast: '배경판', by: HS, mv: EH, face: 'T1', mk: [] },
              { s: '번개', cast: '번개 무대장치', by: HS, face: 'T1', mk: [] },
              { s: '독', cast: '독 무대장치', by: HS, face: 'T1', mk: R8, mkc: EL.독 },
              { s: '칼 · 물', cast: '이동 공격: 북', by: HS, mv: WKN, face: 0, mk: [] },
              { s: '넉백', cast: '물기둥 무대장치', by: HS, kb: { from: C0, d: 65, arrow: true }, face: 0, mk: [] },
              { s: '칼', cast: '이동 공격', by: HS, mv: WALLN, bm: { [HS]: { to: [0, -93], leap: true } }, face: 180, mk: [] },
              { s: '용암', cast: '용암 무대장치', by: HS, mv: LAVW, face: 180, mk: ['H1', 'H2'], mkc: EL.용암 }
            ],
            roles: [['보스 = 가운데', '쉐어 1조'], ['', '쉐어 2조'], ['', '쉐어 1조 중심'], ['', '쉐어 2조 중심'], ['', '쉐어 1조'], ['', '쉐어 2조'], ['', '쉐어 1조'], ['', '쉐어 2조']],
            why: { T1: '넉백 방지를 이동 공격 시전의 70%쯤에 쓰면 물기둥 넉백도 막을 수 있음.' },
            sw: { 5: '밀려나는 방향이 터지는 칸 쪽이면 안 됨.', 7: '두 쉐어 원이 겹치면 쓰러짐.' },
            kp: ['칼 = 보스가 간 벽 옆', '용암 = 힐러마다 넷'] },

          { h: '배경판: 물기둥 → 용암 → 번개 + 이동 공격(망토) → 독', en: 'Pinax · Shift (cloak)', cast: '이동 공격',
            d: [...D0(), ...PSET(M2, 1, { 물: 3, 용암: 4, 번개: 6, 독: 8 }), BOOM('NW', 1, 'warn'), BOOM('SE', 1, 'warn'), BOOM('NW', 3), BOOM('SE', 4), ON('H1', LV2.H1, 30, 4, 'buf', 4, { c: EL.용암 }), ON('H2', LV2.H2, 30, 4, 'buf', 4, { c: EL.용암 }), BOOM('SW', 6), ZC(C0, 80, 6), BOOM('NE', 8), ...R8.map(r => ON(r, EHW[r], 25, 8))],
            cap: '물기둥이 먼저면 넉백 3초 뒤 용암 → 밀려난 자리가 곧 쉐어 자리가 되게 넷씩 같은 방향으로 밀림 · 망토 = 보스가 간 벽에서 30m 넉백 → 보스 바로 앞에 부채꼴로 서거나 넉백 방지 · 그림: 북서 물 · 남동 용암 · 남서 번개 · 북동 독 · 망토 동쪽은 예시',
            start: 0,
            steps: [
              '[배경판] 북서 물기둥 → 남동 용암 순서로 빛남(예시): 1조는 북동 · 2조는 남서로 밀릴 준비.',
              '[기술 대비] 자리: 보스 바로 옆 북동에 1조 · 남서에 2조가 붙음.',
              '[물기둥 무대장치] 북서 칸 + 13m 넉백: 넷씩 북동 · 남서로 함께 밀려남.',
              '[용암 무대장치] 남동 칸 + 힐러 둘에게 쉐어(반지름 6m): 도착한 쪽에서 넷씩 모여 나눠 맞음.',
              '[이동 공격: 동] 남서 번개 칸이 빛나고 보스는 망토를 듦: 모두 동쪽 벽으로.',
              '[번개 무대장치] 남서 칸 + 가운데 번개: 동쪽 벽이라 피해가 작음.',
              '[이동 공격] 동쪽 벽에서 30m 넉백: 보스 바로 앞에 부채꼴로 서서 서쪽으로 밀려남.',
              '[독 무대장치] 북동 칸 + 저마다 5m 원: 서쪽 절반에서 서로 떨어짐.'
            ],
            seq: [
              { s: '물 · 용암', cast: '배경판', by: HS, mv: { T1: [0, -30], T2: [22, -26], H1: [-26, 28], H2: [26, 28], D1: [-28, 8], D2: [28, 8], D3: [-14, 42], D4: [14, 42] }, bm: { [HS]: { to: C0, leap: true } }, face: 'T1', mk: [] },
              { s: '붙기', mv: S(GRPD(GA, 45), GRPD(GB, 225)), face: 'T1', mk: [] },
              { s: '넉백', cast: '물기둥 무대장치', by: HS, kb: { from: C0, d: 65, arrow: true }, face: 'T1', mk: [] },
              { s: '용암', cast: '용암 무대장치', by: HS, mv: LV2, face: 'T1', mk: ['H1', 'H2'], mkc: EL.용암 },
              { s: '망토 · 번개', cast: '이동 공격: 동', by: HS, mv: WLE, face: 0, tint: DARK, mk: [] },
              { s: '번개', cast: '번개 무대장치', by: HS, bm: { [HS]: { to: [93, 0], leap: true } }, face: 270, mk: [] },
              { s: '넉백', cast: '이동 공격', by: HS, mv: KBE, kb: { from: [100, 0], d: 150, arrow: true }, face: 270, mk: [] },
              { s: '독', cast: '독 무대장치', by: HS, mv: EHW, face: 270, mk: R8, mkc: EL.독 }
            ],
            roles: [['1조 = 북동(예시)', ''], ['2조 = 남서(예시)', ''], ['1조 중심', ''], ['2조 중심', ''], ['1조', ''], ['2조', ''], ['1조', ''], ['2조', '']],
            sw: { 6: '비스듬히 서면 옆 벽 가시로 밀려 쓰러짐 · 넉백 방지가 가장 안전.' },
            kp: ['망토 = 보스 앞 · 넉백 방지', '끝나면 바로 적출 교대'] }
        ] },

      { id: 'pd4s2', name: '전반 · 복수 · 폭발 · 삼면 배경', color: '#6fc06a',
        wake: '피갈퀴 때 줄이 안 이어진 배경판의 속성이 삼면 배경의 안전 속성. 판 자리가 새로 바뀌므로 자리가 아니라 색을 기억.',
        cards: [
          { h: '피갈퀴(줄 없는 색 = 안전) → 극장 창조 → 마법검 벨로네: 복수(바뀐 역할) · 속성(저항 감소)', en: 'Bloodrake · Setting the Scene · Vengeful Belone · Elemental Belone', cast: '마법검 벨로네: 복수',
            d: [...D0(), ...PSET(M2, 1, 1), ...['NW', 'SW', 'SE'].map(q => TE(HS, '', C0, Q[q], 1, 1, '#e05060')), ...PSET(M3, 2, 5)],
            cap: '세 번째 피갈퀴 = 전체 + 배경판 셋에 줄 → 줄이 없는 색(예시 독)이 나중에 안전한 속성 · 극장 창조로 판 자리가 새로 바뀜 · 복수 = 탱커 · 힐러는 공격수의 저주 · 딜러 둘은 수호자의 저주 · 둘은 치유사의 저주 · 속성 = 모두 속성 저항 감소 → 안전 속성 밖에서 삼면 배경을 맞으면 쓰러짐 · 저주가 같은 사람끼리 짝을 지어 보스 둘레에 섬',
            start: 0,
            steps: [
              '[피갈퀴] 전체 피해 + 북서 물 · 남서 번개 · 남동 용암에 줄: 줄이 없는 독(북동)이 안전 속성.',
              '[극장 창조] 배경판이 새로 깔림: 안전 속성 독은 이제 남동(예시).',
              '[마법검 벨로네: 복수] 저주 확인: T1 · T2 · H1 · H2 공격수 · D1 · D2 수호자 · D3 · D4 치유사(예시) → 짝끼리 보스 둘레로.',
              '[마법검 벨로네: 속성] 모두 속성 저항 감소: 안전 속성 자리를 다시 확인.',
              '[피갈퀴] 큰 전체 피해: 경감 · 광역 치유 뒤 바로 구슬.'
            ],
            seq: [
              { s: '줄 셋', cast: '피갈퀴', by: HS, mv: { T1: [0, -30], T2: [22, -26], H1: [-26, 14], H2: [30, 8], D1: [-12, 28], D2: [12, 28], D3: [-14, 44], D4: [14, 44] }, bm: { [HS]: { to: C0, leap: true } }, face: 'T1', tint: FLASH, mk: [] },
              { s: '새 판', cast: '극장 창조', by: HS, face: 'T1', mk: [] },
              { s: '바뀐 역할', cast: '마법검 벨로네: 복수', by: HS, mv: VR, face: 'T1', mk: R8, mkc: PUR },
              { s: '저항 감소', cast: '마법검 벨로네: 속성', by: HS, face: 'T1', tint: DARK, mk: [] },
              { s: '전체', cast: '피갈퀴', by: HS, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['공격수의 저주 · 북', ''], ['공격수의 저주 · 북동', ''], ['공격수의 저주 · 서', ''], ['공격수의 저주 · 북서', ''], ['수호자의 저주 · 남(예시)', ''], ['수호자의 저주 · 남서(예시)', ''], ['치유사의 저주 · 동(예시)', ''], ['치유사의 저주 · 남동(예시)', '']],
            sw: { 1: '자리가 아니라 색을 기억. 판이 새로 깔리면 위치가 바뀜.' },
            kp: ['줄 없는 색 = 안전', '저주 짝끼리'] },

          { h: '마법검 벨로네: 폭발 = 구슬마다 둘씩 두 번 → 삼면 배경 = 안전 속성 칸으로', en: 'Belone Bursts · Periaktoi', cast: '마법검 벨로네: 폭발',
            d: [...D0(), ...PSET(M3, 1, { 번개: 6, 물: 6, 용암: 6, 독: 7 }), ...MANY(OR, OB4.map(a => P(a, 90)), 4, ORC, 1, 2, i => ({ c: OCOL[i] })), ...MANY(OR, OBD.map(a => P(a, 118)), 4, ORC, 1, 4, i => ({ c: OBL[i] }), 4), ...['T1', 'D3', 'D1', 'H1'].map((w, i) => TE(NM(OR, i), w, P(OB4[i], 90), VR[w], 1, 1, OCOL[i])), ...['T2', 'D4', 'D2', 'H2'].map((w, i) => TE(NM(OR, i + 4), w, P(OBD[i], 118), VR[w], 1, 1, OBL[i])),
              ...OB4.map((a, i) => ZC(P(a, 62), 40, 2, 'buf', 2, { c: OCOL[i] })), ...OBD.map((a, i) => ZC(P(a, 72), 40, 4, 'buf', 4, { c: OBL[i] })), ...['NW', 'NE', 'SW'].map(q => BOOM(q, 5, 'warn')), ...['NW', 'NE', 'SW'].map(q => BOOM(q, 6)), QB('SE', 6, 'safe', 6, { c: EL.독 })],
            cap: '구슬 여덟이 가까운 사람과 이어져 천천히 다가옴 · 구슬 역할 = 이어진 사람의 본래 역할(그림 파랑 탱커 · 초록 힐러 · 빨강 딜러) · 하나에 둘씩 나눠 맞고 한 사람이 두 개까지(셋이면 죽음의 선고) · 저주와 같은 역할의 구슬을 받아야 저주가 풀림 → 십자 구슬은 보스를 가로질러 맞은편 짝이 · 대각 구슬은 거기서 시계 방향으로',
            start: 0,
            steps: [
              '[마법검 벨로네: 폭발] 여덟 방향에 폭발 에테르: 파랑 = 탱커 · 초록 = 힐러 · 빨강 = 딜러 구슬이 가까운 사람과 이어짐.',
              '[폭발] 십자 구슬: 짝끼리 보스를 가로질러 맞은편으로 → 북 D1 · D2 / 동 H1 · H2 / 남 T1 · T2 / 서 D3 · D4가 둘씩 나눠 맞음.',
              '[기술 대비] 체력을 채우며 시계 방향으로 옮김: 대각 구슬이 다가오기를 기다림.',
              '[폭발] 대각 구슬: 북동 D1 · D2 / 남동 H1 · H2 / 남서 T1 · T2 / 북서 D3 · D4 → 모든 저주가 풀림.',
              '[삼면 배경] 네 칸이 모두 터지는 시전: 안전 속성 독(남동)으로 모두 달림.',
              '[삼면 배경] 독 칸만 안전: 그래도 큰 전체 피해라 경감 · 광역 치유.'
            ],
            seq: [
              { s: '구슬 여덟', cast: '마법검 벨로네: 폭발', by: HS, face: 'T1', mk: [] },
              { s: '십자', cast: '폭발', by: OR, mv: V1, bm: S(Object.fromEntries(OB4.map((a, i) => [NM(OR, i), P(a, 74)])), Object.fromEntries(OBD.map((a, i) => [NM(OR, i + 4), P(a, 112)]))), face: 'T1', mk: [] },
              { s: '시계로', mv: PAIRS({ 30: ['D1', 'D2'], 120: ['H1', 'H2'], 210: ['T1', 'T2'], 300: ['D3', 'D4'] }, 40, 10), face: 'T1', mk: [] },
              { s: '대각', cast: '폭발', by: OR + '#5', mv: PAIRS({ 45: ['D1', 'D2'], 135: ['H1', 'H2'], 225: ['T1', 'T2'], 315: ['D3', 'D4'] }, 46, 8), bm: Object.fromEntries(OBD.map((a, i) => [NM(OR, i + 4), P(a, 90)])), face: 'T1', mk: [] },
              { s: '안전 칸', cast: '삼면 배경', by: HS, mv: SAFE8, face: 'T1', mk: [] },
              { s: '삼면 폭발', cast: '삼면 배경', by: HS, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['남 → 남서', '딜러 구슬'], ['남 → 남서', '딜러 구슬'], ['동 → 남동', '딜러 구슬'], ['동 → 남동', '딜러 구슬'], ['북 → 북동(수호자)', '탱커 구슬'], ['북 → 북동(수호자)', '탱커 구슬'], ['서 → 북서(치유사)', '힐러 구슬'], ['서 → 북서(치유사)', '힐러 구슬']],
            sw: { 1: '혼자 맞으면 쉐어 피해로 쓰러짐 · 반드시 둘씩.', 3: '저주가 안 풀리면 효과가 끝날 때 큰 피해.', 5: '안전 속성을 헷갈리면 바로 쓰러짐.' },
            kp: ['맞은편 → 시계 방향', '안전 색 칸으로'] }
        ] },

      { id: 'pd4s3', name: '전반 · 원형 둘 · 격노', color: '#e0a030',
        wake: '원형 운석 그림에 금지된 역할은 줄 또는 저주를 맡음. 첫째 원형에서 금지 = 망토 줄(두 번) · 둘째 원형에서 금지 = 역할 저주.',
        cards: [
          { h: '피갈퀴 → 마법검 벨로네: 원형(딜러 금지 예시) + 망토 휘두르기 = 딜러가 줄 넷', en: 'Bloodrake · Belone Coils 1 · Inversive Chlamys', cast: '망토 휘두르기',
            d: [...D0(), ...TWS(2, 'warn', CD, 5), ...DP.map(r => TE(HS, r, C0, COIL_TH2[r], 3, 5, PNK)), ...TWS(5, 'safe', CD), ...DP.map(r => ON(r, COIL_TH2[r], 25, 5, 'bad', 5, { c: PNK }))],
            cap: '원형 = 가운데 둘레에 운석 원 넷(반지름 4m) · 그림에 금지된 역할(딜러 또는 탱커 · 힐러)은 못 들어감 → 나머지 넷이 하나씩 · 동시에 망토 줄 넷 → 금지된 쪽이 모두 가로챔 · 줄은 저마다 반지름 5m 원이 터지므로 십자로 벌어짐 · 이때 줄을 맡은 쪽이 나중 망토 줄도 맡음',
            start: 0,
            steps: [
              '[피갈퀴] 큰 전체 피해: 보스 둘레로 돌아와 경감 · 광역 치유.',
              '[마법검 벨로네: 원형] 운석 원 넷 = 딜러 금지(예시): 탱커 · 힐러는 대각 원으로 · 딜러는 가운데에.',
              '[기술 전조] 망토 줄 넷이 아무에게나 붙음: 딜러 넷이 가운데에서 돌며 모두 가로챔.',
              '[기술 대비] 벌어지기: 줄이 붙은 D3 북 · D4 동 · D2 남 · D1 서 가장자리로 · 탱커 · 힐러는 원 안에서 기다림.',
              '[망토 휘두르기] 딜러마다 반지름 5m 원 + 운석 넷이 떨어짐: 원마다 한 명씩 있어 대폭발 없음.'
            ],
            seq: [
              { s: '전체', cast: '피갈퀴', by: HS, mv: RING, face: 'T1', tint: FLASH, mk: [] },
              { s: '원 넷', cast: '마법검 벨로네: 원형', by: HS, mv: { D3: [-7, -20], D4: [20, -7], D2: [7, 20], D1: [-20, 7], T1: [44, -44], H1: [-44, -44], T2: [-44, 44], H2: [44, 44] }, face: 0, mk: [] },
              { s: '가로채기', cast: '망토 휘두르기', by: HS, mv: { D3: [[20, -7], [7, 20], [-20, 7], [-7, -20]], D4: [[7, 20], [-20, 7], [-7, -20], [20, -7]], D2: [[-20, 7], [-7, -20], [20, -7], [7, 20]], D1: [[-7, -20], [20, -7], [7, 20], [-20, 7]] }, face: 0, mk: DP, mkc: PNK },
              { s: '십자로', mv: COIL_TH2, face: 0, mk: DP, mkc: PNK },
              { s: '폭발', cast: '망토 휘두르기', by: HS, face: 0, mk: DP, mkc: PNK }
            ],
            roles: [['북동 원', ''], ['남서 원', ''], ['북서 원', ''], ['남동 원', ''], ['줄 · 서', ''], ['줄 · 남', ''], ['줄 · 북', ''], ['줄 · 동', '']],
            sw: { 2: '줄 하나라도 탱커 · 힐러에게 남으면 쓰러짐.', 4: '금지된 역할이 원에 들어가면 쓰러짐.' },
            kp: ['첫 원형 금지 = 망토 줄'] },

          { h: '에테르 망토 → 피갈퀴 → 원형(탱커 · 힐러 금지 예시) → 역할 저주 → 망토 휘두르기', en: 'Belone Coils 2 · Director’s Belone · Inversive Chlamys', cast: '마법검 벨로네: 역할',
            d: [...D0(), ...TWS(3, 'warn', CT, 3), ...TWS(4, 'safe', CT), ...DP.map(r => TE(HS, r, C0, CHL2[r], 7, 8, PNK)), ...DP.map(r => ON(r, CHL2[r], 25, 8, 'bad', 8, { c: PNK }))],
            cap: '두 번째 원형에는 줄이 없음 · 이번에 금지된 쪽(예시 탱커 · 힐러)이 곧 올 역할 저주를 맡음 · 첫 원형에서 금지됐던 쪽(예시 딜러)이 망토 줄을 다시 맡음 · 저주를 안 맡는 쪽이 한곳에 뭉치고 맡는 쪽이 한 명씩 스쳐 받음(예시 T1 → T2 → H1 → H2)',
            start: 0,
            steps: [
              '[에테르 망토] 앞에서 줄을 맡은 딜러의 에테르를 망토에 담음: 가운데로 돌아옴.',
              '[피갈퀴] 큰 전체 피해: 경감 · 광역 치유.',
              '[마법검 벨로네: 원형] 운석 원 넷 = 탱커 · 힐러 금지(예시): 딜러는 대각 원으로 · 탱커 · 힐러는 십자로.',
              '[폭발] 운석 넷이 떨어짐: 딜러가 한 명씩 받음 · 역할 저주는 탱커 · 힐러 몫으로 기억.',
              '[마법검 벨로네: 역할] 무작위 넷에게 세 역할 저주: 딜러는 보스 남쪽에 뭉치고 탱커 · 힐러는 벌어짐.',
              '[기술 대비] 저주 옮기기: T1 → T2 → H1 → H2 순서로 뭉친 넷을 스치며 저주를 받아 북쪽으로.',
              '[저주 발동] 탱커 · 힐러가 저주를 지님: 무사히 지나감 · 망토 줄 넷은 딜러가 가로챔.',
              '[망토 휘두르기] 딜러마다 반지름 5m 원: 남쪽에서 서로 떨어짐.'
            ],
            seq: [
              { s: '망토', cast: '에테르 망토', by: HS, mv: RING, face: 'T1', tint: DARK, mk: [] },
              { s: '전체', cast: '피갈퀴', by: HS, face: 'T1', tint: FLASH, mk: [] },
              { s: '원 넷', cast: '마법검 벨로네: 원형', by: HS, mv: COIL_D, face: 'T1', mk: [] },
              { s: '폭발', cast: '폭발', by: HS, face: 'T1', mk: [] },
              { s: '저주', cast: '마법검 벨로네: 역할', by: HS, mv: CUR2, face: 'T1', mk: ['T1', 'H1', 'D2', 'D3'], mkc: PUR },
              { s: '옮기기', mv: S(CUR2P, { T1: [[-30, 20], [-16, 52], [-30, 20], CUR2P.T1], T2: [[30, 20], [16, 52], [30, 20], CUR2P.T2] }), face: 'T1', mk: TH, mkc: PUR },
              { s: '저주 발동', cast: '저주 발동', by: HS, mv: CHL2, face: 'T1', mk: TH, mkc: PUR },
              { s: '줄 폭발', cast: '망토 휘두르기', by: HS, face: 'T1', mk: DP, mkc: PNK }
            ],
            roles: [['저주 순서 1', ''], ['저주 순서 2', ''], ['저주 순서 3', ''], ['저주 순서 4', ''], ['원 · 줄', ''], ['원 · 줄', ''], ['원 · 줄', ''], ['원 · 줄', '']],
            sw: { 4: '둘째 원형만 보면 됨: 못 들어간 쪽 = 저주.', 7: '두 원형 모두 같은 쪽이 금지면 그 넷이 저주와 줄을 다 맡음.' },
            kp: ['둘째 원형 금지 = 저주', '첫 원형 금지 = 줄'] },

          { h: '집단 참수 → 우아한 적출 → 배경판 반복 → 집단 참수 셋 → 격노(체력 절반 밑이어야 통과)', en: 'Pinax 2 · Decollation ×3 · Enrage', cast: '집단 참수',
            d: [...D0(), ON('T1', [0, -48], 25, 2, 'bad', 2, { c: TBC }), ON('T2', [0, -48], 25, 3, 'bad', 3, { c: TBC }), ...PSET(M3, 4, 4), BOOM('NW', 4, 'warn'), BOOM('SW', 4, 'warn')],
            cap: '두 번째 배경판 묶음은 앞과 같은 규칙(판 자리와 순서만 다름) · 이어서 집단 참수 세 번이 약 9초 간격 · 그 뒤 보스가 사라졌다가 집단 참수 격노 → 사라지기 전에 체력을 절반 밑으로 내려야 후반으로 넘어감',
            start: 0,
            steps: [
              '[집단 참수] 큰 전체 피해: 가운데로 모여 광역 치유.',
              '[우아한 적출] 첫 타: T1이 북쪽에서 받음 · 나머지는 남쪽.',
              '[우아한 적출] 둘째 타: T2가 도발하고 북쪽 자리로 · T1은 물러남.',
              '[배경판] 새 배경판 넷이 앞과 같은 규칙으로 터짐: 번개 · 물기둥 → 독 · 용암 → 이동 공격.',
              '[집단 참수] 전체 피해가 세 번 이어짐: 남은 경감을 나눠 씀 · 이때까지 체력을 절반 밑으로.',
              '[집단 참수] 보스가 사라졌다가 격노: 체력이 절반 밑이면 후반 전투로 넘어감.'
            ],
            seq: [
              { s: '전체', cast: '집단 참수', by: HS, mv: TB, face: 'T1', tint: FLASH, mk: [] },
              { s: '첫 타', cast: '우아한 적출', by: HS, face: 'T1', aggro: { [HS]: 'T1' }, mk: ['T1'], mkc: TBC },
              { s: '둘째 타', cast: '우아한 적출', by: HS, mv: { T1: [-40, -14], T2: [0, -48] }, face: 'T2', aggro: { [HS]: 'T2' }, mk: ['T2'], mkc: TBC },
              { s: '배경판', cast: '배경판', by: HS, mv: EH, face: 'T1', mk: [] },
              { s: '세 번', cast: '집단 참수', by: HS, mv: HOME, face: 'T1', tint: FLASH, mk: [] },
              { s: '격노', cast: '집단 참수', by: HS, face: 'T1', tint: { c: '#ff3a50', a: 0.3 }, mk: [] }
            ],
            roles: [['첫 타', ''], ['도발 · 둘째 타', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 5: '체력이 절반보다 많이 남으면 전멸.' },
            kp: ['체력 절반 밑 = 통과'] }
        ] },

      { id: 'pd4s4', name: '후반 · 제1막 · 제2막', color: '#c84a78',
        wake: '반지름 20m 둥근 바닥 · 가장자리 가시에 닿으면 쓰러짐. 여기서 전멸하면 후반부터 다시 시작(나갔다 들어오면 처음부터).',
        cards: [
          { h: '후반 준비 · 추천 징 · 작열 기류 = 전체 · 원거리 / 근거리 마격 = 가장 먼 · 가까운 둘에게 탱버', en: 'Searing Stream · Farsight · Nearsight', cast: '원거리 마격',
            d: [...D2(), ON('T1', FARP.T1, 25, 4, 'bad', 4, { c: TBC }), ON('T2', FARP.T2, 25, 4, 'bad', 4, { c: TBC }), ON('T1', NEARP.T1, 25, 6, 'bad', 6, { c: TBC }), ON('T2', NEARP.T2, 25, 6, 'bad', 6, { c: TBC })],
            cap: '둥근 바닥(반지름 20m) · 가장자리 가시 · 추천 징(예시): A~D = 동서남북 · 1~4 = 안쪽 대각 · 작열 기류 = 전체 · 원거리 마격 = 보스에서 가장 먼 둘 · 근거리 마격 = 가장 가까운 둘에게 원형 강한 공격(반지름 5m) → 언제나 탱커 둘이 대상이 되게 나머지가 반대로 움직임 · 제1막 · 제3막 · 종막 뒤에 나옴',
            start: FAR0,
            steps: [
              '[추천 징] 반지름 20m 둥근 바닥 · 가장자리 가시 · A~D = 동서남북 · 1~4 = 안쪽 대각(예시): 보스 둘레로.',
              '[작열 기류] 피할 수 없는 전체 피해: 경감 · 광역 치유.',
              '[원거리 마격] 가장 먼 둘을 노림: T1은 서쪽 · T2는 동쪽 가장자리로 · 나머지는 보스 곁으로.',
              '[원거리 마격] 탱커 둘에게 원형 강한 공격(반지름 5m): 다른 사람은 원 밖.',
              '[근거리 마격] 가장 가까운 둘을 노림: 탱커 둘은 보스 바로 옆 좌우 · 나머지는 바깥으로.',
              '[근거리 마격] 탱커 둘에게 원형 강한 공격(반지름 5m): 둘의 원도 서로 안 겹침.'
            ],
            seq: [
              { s: '징', mv: FAR0, tg: TGT(HS), face: 'T1' },
              { s: '전체', cast: '작열 기류', by: HS, face: 'T1', tint: FLASH, mk: [] },
              { s: '먼 둘', cast: '원거리 마격', by: HS, mv: FARP, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '원거리 마격', by: HS, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '가까운 둘', cast: '근거리 마격', by: HS, mv: NEARP, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '탱버', cast: '근거리 마격', by: HS, face: 0, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['원거리 = 서 끝', '근거리 = 보스 옆'], ['원거리 = 동 끝', '근거리 = 보스 옆'], ['탱커 반대로', ''], ['탱커 반대로', ''], ['탱커 반대로', ''], ['탱커 반대로', ''], ['탱커 반대로', ''], ['탱커 반대로', '']],
            sw: { 3: '탱커 말고 다른 사람이 더 멀리 있으면 그 사람이 맞음.' },
            kp: ['원거리 = 탱커 멀리', '근거리 = 탱커 가까이'] },

          { h: '가시의 비극: 서막 → 가시 울타리 = 첫 원 둘 → 탑 여덟 → 나중 원 둘', en: 'Akanthai: Act 1 · Wreath of Thorns · Hemitheos’s Fire IV · Thunder III', cast: '가시 울타리',
            d: [...D2(), ...THN([E90, W90, N90, S90], 1, 0), ...THN([...IN4, ...OUT4], 1, 5, 4), ...TOW([...IN4, ...OUT4], 1, 1), ...RNG([E90, W90, N90, S90], 1),
              TE(HS, TN, C0, E90, 3, 4, PNK), TE(HS, TN + '#2', C0, W90, 3, 4, PNK), BIG(E90, 3, 'warn'), BIG(W90, 3, 'warn'), BIG(E90, 4), BIG(W90, 4), ...TOW([...IN4, ...OUT4], 5, 5), BIG(N90, 5, 'warn'), BIG(S90, 5, 'warn'), BIG(N90, 6), BIG(S90, 6)],
            cap: '서막 = 동서남북에 큰 원(반지름 20m) 넷 · 대각에 탑 여덟의 자리를 보여 주고 가시만 남음 · 가시 울타리 = 보스가 줄을 잇는 순서대로 터짐: 원 둘(마주 보는 둘) → 탑 여덟(한 명씩 · 반지름 4m) → 남은 원 둘(3초 간격) · 그림은 동 · 서가 먼저(예시) · 남 · 북이 먼저면 반대로',
            start: 0,
            steps: [
              '[가시의 비극: 서막] 동서남북에 큰 원 넷 · 대각에 탑 여덟의 자리를 보여 준 뒤 에테르 가시만 남음.',
              '[작열 기류] 전체 피해: 보스 둘레에서 광역 치유.',
              '[가시 울타리] 동 · 서 가시에 먼저 줄(예시): 넷씩 북쪽 · 남쪽으로.',
              '[헤미테오스 파이쟈] 동 · 서에서 반지름 20m 원: 북 · 남이라 무사.',
              '[헤미테오스 선더가] 3초 뒤 탑 여덟: 안쪽은 탱커 · 근접 · 바깥은 원거리 · 힐러가 한 명씩 밟음.',
              '[헤미테오스 파이쟈] 3초 뒤 남은 북 · 남에서 반지름 20m 원: 곧바로 동 · 서로.'
            ],
            seq: [
              { s: '자리 보기', cast: '가시의 비극: 서막', by: HS, mv: FAR0, face: 'T1', mk: [] },
              { s: '전체', cast: '작열 기류', by: HS, face: 'T1', tint: FLASH, mk: [] },
              { s: '첫 줄', cast: '가시 울타리', by: HS, mv: NSP, face: 0, mk: [] },
              { s: '동 · 서', cast: '헤미테오스 파이쟈', by: HS, face: 0, mk: [] },
              { s: '탑 여덟', cast: '헤미테오스 선더가', by: HS, mv: TW8, face: 0, mk: [] },
              { s: '남 · 북', cast: '헤미테오스 파이쟈', by: HS, mv: EWP, face: 0, mk: [] }
            ],
            roles: [['북서 안쪽 탑', ''], ['북동 안쪽 탑', ''], ['남서 바깥 탑', ''], ['남동 바깥 탑', ''], ['남서 안쪽 탑', ''], ['남동 안쪽 탑', ''], ['북서 바깥 탑', ''], ['북동 바깥 탑', '']],
            sw: { 4: '탑 하나에 둘이 들어가면 다른 탑이 빔.' },
            kp: ['줄 순서 = 터지는 순서', '원 → 탑 → 원'] },

          { h: '가시의 비극: 제2막 1 = 반신의 쌍격(탱커 둘 쉐어) → 색 줄 · 어둠 설계(발밑 원)', en: 'Akanthai: Act 2 · Demigod Double · Wreath of Thorns 2 · Dark Design', cast: '어둠 설계',
            d: [...D2(), ...THN([...A2T, ...A2F], 1, 0), ...TOW(A2T, 1, 1), ...RNG(A2F, 1), ON('T1', DDP.T1, 30, 2, 'buf', 2, { c: TBC }), TE('T1', 'H2', MID2.T1, MID2.H2, 3, 0, ORA), TE('D1', 'D2', MID2.D1, MID2.D2, 3, 0, ORA), TE('H1', 'T2', MID2.H1, MID2.T2, 3, 4, PUR), TE('D3', 'D4', MID2.D3, MID2.D4, 3, 0, GRN),
              ...R8.map(r => ZC(MID2[r], 30, 5, 'warn', 5, { c: '#8a5ad8', a: 0.35 }))],
            cap: '제2막 = 동서남북마다 탑 하나 · 큰 원 하나의 자리를 보여 줌 · 반신의 쌍격 = 탱커 둘이 겹쳐 나눠 맞음(반지름 6m) · 색 줄 = 멀어지면 끊어지며 발동 · 주황 = 그 자리에 쉐어(6m) · 보라 = 전체 피해 · 초록 = 끊으면 둘 다 쓰러짐(끝까지 붙어 있기) · 주황 = 탱커 하나 + 힐러 하나 · 딜러 둘 / 보라 = 힐러 하나 + 남은 탱커 / 초록 = 딜러 둘 · 그림: T1 · H2 주황 · D1 · D2 주황 · H1 · T2 보라 · D3 · D4 초록',
            start: 0,
            steps: [
              '[가시의 비극: 제2막] 동서남북에 탑 넷과 큰 원 넷의 자리를 보여 준 뒤 에테르 가시만 남음.',
              '[반신의 쌍격] T1에게 원형 강한 공격(반지름 6m): T1 · T2가 겹쳐 나눠 맞음 · 나머지는 남쪽.',
              '[가시 울타리] 여덟에게 색 줄: T1 · H2 주황 · D1 · D2 주황 · D3 · D4 초록 · H1 · T2 보라(예시) → 모두 가운데로.',
              '[헤미테오스 다쟈] 보라 줄 둘이 먼저 북동 · 남서로 멀어져 끊음: 전체 피해 · 광역 치유.',
              '[어둠 설계] 저마다 발밑에 반지름 6m 원: 가운데에 겹쳐 깔고 곧바로 첫 자리로 달릴 준비.'
            ],
            seq: [
              { s: '자리 보기', cast: '가시의 비극: 제2막', by: HS, mv: FAR0, face: 'T1', mk: [] },
              { s: '쌍격', cast: '반신의 쌍격', by: HS, mv: DDP, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '색 줄', cast: '가시 울타리', by: HS, mv: MID2, face: 0, mk: R8, mkc: { T1: ORA, H2: ORA, D1: ORA, D2: ORA, H1: PUR, T2: PUR, D3: GRN, D4: GRN } },
              { s: '보라 끊기', cast: '헤미테오스 다쟈', by: HS, mv: { T2: P(20, 88), H1: P(200, 88) }, face: 0, tint: DARK, mk: ['T2', 'H1'], mkc: PUR },
              { s: '발밑 원', cast: '어둠 설계', by: HS, mv: { T2: MID2.T2, H1: MID2.H1 }, face: 0, mk: [] }
            ],
            roles: [['쌍격 · 주황(예시)', ''], ['쌍격 · 보라 짝(예시)', '먼저 끊기'], ['보라(예시)', '먼저 끊기'], ['주황(예시)', ''], ['주황(예시)', ''], ['주황(예시)', ''], ['초록(예시)', '끝까지 붙기'], ['초록(예시)', '끝까지 붙기']],
            sw: { 2: '초록 둘은 어떤 경우에도 멀어지지 않기.' },
            kp: ['보라 먼저 끊기', '초록 = 붙어 있기'] },

          { h: '가시의 비극: 제2막 2 = 첫 탑 · 원 둘씩 + 주황 끊기 → 시계 방향으로 둘째 탑 · 원 → 극한 충격', en: 'Act 2 resolution · Ultimate Impulse', cast: '헤미테오스 선더가',
            d: [...D2(), ...THN([...A2T, ...A2F], 0, 0), ...R8.map(r => ZC(MID2[r], 30, 1, 'bad', 1, { c: '#8a5ad8' })), BIG(A2F[0], 1, 'warn'), BIG(A2F[1], 1, 'warn'), ...TOW(A2T.slice(0, 2), 1, 3), BIG(A2F[0], 2), BIG(A2F[1], 2), TE('T1', 'H2', SET1.T1, SET1.H2, 1, 3, ORA), TE('D1', 'D2', SET1.D1, SET1.D2, 1, 6, ORA), TE('D3', 'D4', SET1.D3, SET1.D4, 1, 7, GRN),
              ON('H2', SET1.H2, 30, 3, 'buf', 3, { c: ORA }), ON('T1', SET1.T1, 30, 3, 'buf', 3, { c: ORA }), BIG(A2F[2], 4, 'warn'), BIG(A2F[3], 4, 'warn'), ...TOW(A2T.slice(2), 4, 6), BIG(A2F[2], 5), BIG(A2F[3], 5), ON('D1', SET2.D1, 30, 6, 'buf', 6, { c: ORA }), ON('D2', SET2.D2, 30, 6, 'buf', 6, { c: ORA })],
            cap: '첫 묶음(그림 북 · 남 탑 + 동 · 서 원): 보라를 끊은 둘이 탑 · 주황 하나와 초록 둘이 1시 · 나머지 셋이 7시 → 멀어지며 T1 · H2 주황이 끊어져 셋씩 쉐어 · 둘째 묶음(동 · 서 탑 + 북 · 남 원): 시계 / 반시계로 4분의 1바퀴 → D1 · D2 주황이 끊어져 셋씩 쉐어 · 동 · 서 탑이 먼저면 전체를 90° 돌려 생각',
            start: 0,
            steps: [
              '[어둠 설계] 가운데 발밑 원이 터지기 전에 흩어짐: T2 북쪽 탑 · H1 남쪽 탑 · H2 · D3 · D4 1시 · T1 · D1 · D2 7시.',
              '[헤미테오스 선더가] 북 · 남 탑을 T2 · H1이 밟음 + 동 · 서에서 반지름 20m 원: 북 · 남이라 무사.',
              '[헤미테오스 파이가] 멀어진 T1 · H2의 주황 줄이 끊어짐: 셋씩 모여 쉐어(반지름 6m).',
              '[기술 대비] 둘째 자리로: H2 동쪽 탑 · H1 서쪽 탑 · T1 · T2 · D1 10시 · D2 · D3 · D4 4시.',
              '[헤미테오스 선더가] 동 · 서 탑을 H2 · H1이 밟음 + 북 · 남에서 반지름 20m 원: 동 · 서라 무사.',
              '[헤미테오스 파이가] 멀어진 D1 · D2의 주황 줄이 끊어짐: 셋씩 모여 쉐어 · 초록 둘은 그대로 붙어 있음.',
              '[극한 충격] 큰 전체 피해: 가운데로 모여 경감 · 광역 치유.'
            ],
            seq: [
              { s: '첫 자리', cast: '어둠 설계', by: HS, mv: SET1, face: 0, mk: [] },
              { s: '탑 · 원', cast: '헤미테오스 선더가', by: HS, face: 0, mk: [] },
              { s: '주황 1', cast: '헤미테오스 파이가', by: HS, face: 0, mk: ['T1', 'H2'], mkc: ORA },
              { s: '둘째 자리', mv: SET2, face: 0, mk: [] },
              { s: '탑 · 원', cast: '헤미테오스 선더가', by: HS, face: 0, mk: [] },
              { s: '주황 2', cast: '헤미테오스 파이가', by: HS, face: 0, mk: ['D1', 'D2'], mkc: ORA },
              { s: '큰 전체', cast: '극한 충격', by: HS, mv: MID2, face: 'T1', tint: { c: '#ff6a90', a: 0.25 }, mk: [] }
            ],
            roles: [['7시 → 10시', ''], ['북쪽 탑 → 10시', ''], ['남쪽 탑 → 서쪽 탑', ''], ['1시 → 동쪽 탑', ''], ['7시 → 10시', ''], ['7시 → 4시', ''], ['1시 → 4시', ''], ['1시 → 4시', '']],
            sw: { 2: '쉐어 자리에 셋이 안 모이면 쓰러짐.', 4: '탑은 원 끝에 걸치므로 바깥쪽보다 안전한 쪽 절반에 섬.' },
            kp: ['탑 = 보라 둘 → 힐러 둘', '주황 = 멀어지면 쉐어'] }
        ] },

      { id: 'pd4s5', name: '후반 · 제3막 · 심장 말뚝', color: '#4a9ae0',
        wake: '탑이 동쪽 넷 · 서쪽 넷으로 나뉘고 가운데 넉백이 끼어듦. 보스는 가장 먼 사람에게 두 번 뛰어듦.',
        cards: [
          { h: '가시의 비극: 제3막 = 무대신 발길질(먼 사람) · 땅울림(가까운 셋) + 탑 넷 → 넉백 → 탑 넷', en: 'Akanthai: Act 3 · Kothornos Kick · Kothornos Quake · Water IV', cast: '무대신 발길질',
            d: [...D2(), ...THN([...A3E, ...A3W], 1, 0), ...THN([[0, 0.5]], 1, 6, 8), ...TOW([...A3E, ...A3W], 1, 1), ...A3E.map((p, i) => TE(HS, NM(TN, i), C0, p, 2, 2, PNK)), ON('T2', K0.T2, 50, 3, 'warn', 3, { c: TBC }), ZC(K0.T2, 50, 4, 'bad', 4, { ok: ['T2'] }),
              ...[270, 0, 180].map(a => CQ([-58, 0], a, 60, 210, 5, 'bad', 5, { ok: ['T1', 'D1', 'D2'] })), ...TOW(A3E, 5, 5), ...TOW(A3W, 7, 7), ZC(K2.T2, 50, 7, 'bad', 7, { ok: ['T2'] }), ...[90, 0, 180].map(a => CQ([64, 0], a, 60, 210, 8, 'bad', 8, { ok: ['T1', 'D1', 'D2'] }))],
            cap: '제3막 = 동 · 서에 탑 넷씩 · 가운데에 넉백 가시 · 먼저 줄이 이어진 쪽 탑이 먼저(예시 동쪽) · 무대신 발길질 = 가장 먼 사람에게 뛰어 반지름 10m → T2가 늦은 탑 쪽으로 유도 · 무대신 땅울림 = 보스에서 가장 가까운 셋에게 부채꼴 → T1 · D1 · D2가 세 방향으로 · 탑 = 힐러 둘 · 원거리 둘 · 탑 직후 가운데 넉백 → 여덟 모두 넉백 방지 · 발길질과 땅울림이 반대쪽에서 한 번 더',
            start: 0,
            steps: [
              '[가시의 비극: 제3막] 동 · 서에 탑 넷씩과 한가운데 가시 하나의 자리를 보여 줌.',
              '[가시 울타리] 동쪽 탑 넷에 먼저 줄(예시): 이어서 가운데 → 서쪽 순서.',
              '[무대신 발길질] 가장 먼 사람을 노림: T2는 서쪽으로 멀리 · 나머지는 보스 동쪽에 모임.',
              '[무대신 발길질] 보스가 T2에게 뛰어 반지름 10m 원: 나머지는 멀리 있어 무사.',
              '[무대신 땅울림] 가까운 셋에게 부채꼴: T1 서 · D1 북 · D2 남 · 동시에 H1 · H2 · D3 · D4는 동쪽 탑 넷.',
              '[헤미테오스 워터쟈] 가운데에서 넉백: 여덟 모두 넉백 방지로 버팀 · 보스 곁과 가운데로 모이기 시작.',
              '[무대신 발길질] 둘째는 시전 없이 바로: T2가 동쪽으로 유도 · 서쪽 탑 넷은 H1 · H2 · D3 · D4.',
              '[무대신 땅울림] 다시 가까운 셋에게 부채꼴: T1 동 · D1 북 · D2 남 · 나머지는 가운데 서쪽으로.'
            ],
            seq: [
              { s: '자리 보기', cast: '가시의 비극: 제3막', by: HS, mv: FAR0, face: 'T1', mk: [] },
              { s: '동쪽 먼저', cast: '가시 울타리', by: HS, face: 'T1', mk: [] },
              { s: '유도', cast: '무대신 발길질', by: HS, mv: K0, face: 'T2', mk: ['T2'], mkc: TBC },
              { s: '첫 발길질', cast: '무대신 발길질', by: HS, bm: { [HS]: { to: [-46, 0], leap: true } }, face: 270, mk: ['T2'], mkc: TBC },
              { s: '부채꼴 · 탑', cast: '무대신 땅울림', by: HS, mv: K1, bm: { [HS]: [-58, 0] }, face: 270, mk: ['T1', 'D1', 'D2'], mkc: PUR },
              { s: '넉백', cast: '헤미테오스 워터쟈', by: HS, mv: K1B, kb: { from: C0, d: 75, arrow: true, resist: R8 }, face: 90, mk: [] },
              { s: '둘째 · 서쪽 탑', cast: '무대신 발길질', by: HS, mv: S(K2, {}), bm: { [HS]: { to: [58, 0], leap: true } }, face: 90, mk: ['T2'], mkc: TBC },
              { s: '부채꼴', cast: '무대신 땅울림', by: HS, mv: K3, bm: { [HS]: [64, 0] }, face: 90, mk: ['T1', 'D1', 'D2'], mkc: PUR }
            ],
            roles: [['보스 뒤 부채꼴', ''], ['발길질 유도 둘', '뛴 뒤 가운데로'], ['탑 · 가운데 북', ''], ['탑 · 가운데 남', ''], ['북쪽 부채꼴', ''], ['남쪽 부채꼴', ''], ['탑 · 바깥 북', ''], ['탑 · 바깥 남', '']],
            sw: { 4: 'T2가 보스 곁에 남으면 부채꼴 대상이 바뀜.', 5: '넉백 방지는 첫 탑이 터지기 직전에 미리 켬.' },
            kp: ['T2 = 먼 사람', 'T1 · D1 · D2 = 가까운 셋', '넉백 방지 켜기'] },

          { h: '심장 말뚝 = 적개심 1위 → 2위에게 연달아 탱버 + 지속 피해', en: 'Heart Stake', cast: '심장 말뚝',
            d: [...D2()],
            cap: '제3막 뒤에는 원거리 / 근거리 마격이 먼저 · 심장 말뚝 = 적개심 1위에게 강한 공격, 약 3초 뒤 2위에게 한 번 더 · 둘 다 큰 지속 피해가 붙음 → 경감 · 단일 치유 · 시전 중 교대해 한 사람이 무적으로 두 번 다 받는 방법도 있음',
            start: 0,
            steps: [
              '[기술 전조] 마격이 끝나면 보스 둘레로 모임: T1이 적개심 1위 · T2가 2위를 확인.',
              '[심장 말뚝] T1에게 강한 공격 + 지속 피해: 경감 · 단일 치유.',
              '[심장 말뚝] 약 3초 뒤 2위 T2에게 한 번 더: 힐러가 한 명씩 맡아 지속 피해를 채움.'
            ],
            seq: [
              { s: '모임', mv: S(FAR0, { T1: P(0, 26), T2: P(35, 28) }), bm: { [HS]: C0 }, face: 'T1', aggro: { [HS]: 'T1' }, mk: [] },
              { s: '첫 타', cast: '심장 말뚝', by: HS, face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '둘째 타', cast: '심장 말뚝', by: HS, face: 'T2', mk: ['T2'], mkc: TBC }
            ],
            roles: [['적개심 1위 · 경감', ''], ['적개심 2위 · 경감', ''], ['T1 치유', ''], ['T2 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '딜러가 적개심 2위면 바로 쓰러짐.' },
            kp: ['1위 → 2위 차례'] }
        ] },

      { id: 'pd4s6', name: '후반 · 제4막 · 종막', color: '#8a5ad8',
        wake: '줄 색과 이어진 가시의 자리를 읽는 구간. 파랑은 넓게 떨어져 함께, 보라는 한 명씩 차례로.',
        cards: [
          { h: '가시의 비극: 제4막 = 파랑(탑 가시) 함께 끊고 탑 넷 → 보라(원 가시) 한 명씩 차례로', en: 'Akanthai: Act 4 · Water III · Dark IV', cast: '헤미테오스 워터가',
            d: [...D2(), ...THN(A4T, 1, 4), ...THN(A4F, 1, 0, 4), ...TOW(A4T, 1, 1), ...RNG(A4F, 1), ...Object.entries(BL).map(([r, i]) => TE(NM(TN, i), r, A4T[i], R4[r], 2, 4, BLU)), ...Object.entries(PU).map(([r, i]) => TE(NM(TN, i + 4), r, A4F[i], R4[r], 2, 5 + [0, 1, 2, 3].indexOf(i) - 0, PUR)),
              ...TOW(A4T, 4, 4), ...['D1', 'D2', 'D3', 'D4'].map(r => ON(r, B4[r], 50, 4, 'bad', 4, { c: BLU })), BIG(A4F[0], 5), BIG(A4F[1], 6), BIG(A4F[2], 7), BIG(A4F[3], 8)],
            cap: '제4막 = 탑 넷 · 큰 원 넷의 자리(그림 십자 탑 · 대각 원) · 파랑 넷은 탑 가시와 · 보라 넷은 원 가시와 이어짐 · 파랑 = 맞은편에서 시계 방향 한 칸 → 멀어져 끊으면 자기 둘레 10m 원 + 그 탑이 터짐 · 보라 = 자기 가시에서 시계 방향 한 칸의 탑을 밟음 · 그 뒤 보라는 1시 가시부터 시계 방향으로 한 명씩 맞은편 끝에서 끊음 = 전체 피해 + 그 가시의 20m 원 · 파랑 · 보라가 누구인지는 때마다 다름(그림: 딜러 파랑 · 탱커 · 힐러 보라)',
            start: 0,
            steps: [
              '[가시의 비극: 제4막] 십자에 탑 넷 · 대각에 큰 원 넷의 자리(예시)를 보여 줌: 이어서 작열 기류를 버팀.',
              '[가시 울타리] 줄 여덟: D1~D4 파랑 = 탑 가시 · T1 · T2 · H1 · H2 보라 = 원 가시(예시).',
              '[작열 기류] 전체 피해: 파랑은 맞은편에서 시계 방향 한 칸 · 보라는 시계 방향 한 칸 자리로 준비 · 광역 치유.',
              '[헤미테오스 워터가] 여덟이 함께 바깥으로: 파랑 줄이 끊어지며 10m 원 · 보라는 십자 탑 넷을 밟음.',
              '[헤미테오스 다쟈] H2(1시 가시)가 7시 끝에서 보라를 끊음: 전체 피해 + 1시에서 20m 원 → 모두 남서로.',
              '[헤미테오스 다쟈] T2(4시 가시)가 10시 끝에서 끊음: 4시에서 20m 원 → 모두 북서로.',
              '[헤미테오스 다쟈] H1(7시 가시)이 1시 끝에서 끊음: 7시에서 20m 원 → 모두 북동으로.',
              '[헤미테오스 다쟈] T1(10시 가시)이 4시 끝에서 끊음: 10시에서 20m 원 → 모두 남동으로.'
            ],
            seq: [
              { s: '자리 보기', cast: '가시의 비극: 제4막', by: HS, mv: R4, face: 'T1', mk: [] },
              { s: '줄 여덟', cast: '가시 울타리', by: HS, face: 'T1', mk: ['D1', 'D2', 'D3', 'D4'], mkc: BLU },
              { s: '전체', cast: '작열 기류', by: HS, mv: CLK(40), face: 'T1', tint: FLASH, mk: [] },
              { s: '파랑 · 탑', cast: '헤미테오스 워터가', by: HS, mv: B4, face: 0, mk: ['D1', 'D2', 'D3', 'D4'], mkc: BLU },
              { s: '보라 1', cast: '헤미테오스 다쟈', by: HS, mv: LUMP(225, 'H2'), face: 225, tint: DARK, mk: ['H2'], mkc: PUR },
              { s: '보라 2', cast: '헤미테오스 다쟈', by: HS, mv: LUMP(315, 'T2'), face: 315, tint: DARK, mk: ['T2'], mkc: PUR },
              { s: '보라 3', cast: '헤미테오스 다쟈', by: HS, mv: LUMP(45, 'H1'), face: 45, tint: DARK, mk: ['H1'], mkc: PUR },
              { s: '보라 4', cast: '헤미테오스 다쟈', by: HS, mv: LUMP(135, 'T1'), face: 135, tint: DARK, mk: ['T1'], mkc: PUR }
            ],
            roles: [['보라 4(예시)', '북쪽 탑'], ['보라 2(예시)', '남쪽 탑'], ['보라 3(예시)', '서쪽 탑'], ['보라 1(예시)', '동쪽 탑'], ['파랑 → 남서', ''], ['파랑 → 남동', ''], ['파랑 → 북서', ''], ['파랑 → 북동', '']],
            sw: { 3: '파랑 원끼리 · 파랑 원과 탑 자리가 겹치면 쓰러짐.', 4: '받는 마법 피해가 잠깐 늘므로 체력을 보고 천천히 하나씩.' },
            kp: ['파랑 = 맞은편 + 시계 한 칸', '보라 = 1시부터 시계 방향'] },

          { h: '극한 충격 → 작열 기류 → 가시의 비극: 종막 = 순간 충격 순서대로 탑 여덟', en: 'Ultimate Impulse · Akanthai: Finale · Fleeting Impulse · Wreath of Thorns 6', cast: '순간 충격',
            d: [...D2(), ...THN(F8, 2, 0), ...TOW(F8, 2, 2), ...MANY(TN, [G1, G2], 3.2, GRN, 3, 4, {}, 8), ...TH.map(r => TE(NM(TN, 8), r, G1, FSP[r], 3, 4, GRN)), ...DP.map(r => TE(NM(TN, 9), r, G2, FSP[r], 3, 4, GRN)),
              ...FO.map((r, i) => ON(r, FSP[r], 25, 4, 'bad', 4, { c: GRN, dl: 0.1 + i * 0.09 })), ...F8.map((p, i) => TE(HS, NM(TN, i), C0, p, 5, 5, PNK)), ...F8.map((p, i) => ZC(p, 20, 5, 'safe', 6, { c: '#5ad0b0', til: 0.24 + i * 0.1 }))],
            cap: '종막 = 가운데에서 12m에 탑 여덟의 자리 · 바깥에 가시 둘이 더 생겨 넷씩 줄 · 순간 충격 = 여덟에게 하나씩 차례로 검은 구슬(반지름 5m) → 내가 몇 번째인지 기억 · 약 1.3초 간격 · 이어서 보스가 탑 여덟에 차례로 줄 → 첫 줄이 이어진 탑이 1번 · 시계 방향으로 내 번호의 탑을 밟음 · 그림: 서쪽이 1번 · 순서는 T1 · H1 · D1 · D3 · T2 · H2 · D2 · D4(예시)',
            start: 0,
            steps: [
              '[극한 충격] 큰 전체 피해: 가운데로 모여 경감 · 광역 치유 · 이어지는 작열 기류도 버팀.',
              '[가시의 비극: 종막] 가운데에서 12m에 탑 여덟의 자리를 보여 주고 에테르 가시만 남음.',
              '[가시 울타리] 북서 · 남동에 가시 둘이 더 생겨 넷씩 줄(예시): 이어진 가시 둘레로 서로 떨어짐.',
              '[순간 충격] 여덟에게 하나씩 차례로 반지름 5m 공격: 내가 맞은 순서를 1~8로 기억.',
              '[가시 울타리] 보스가 서쪽 탑(예시 1번)부터 시계 방향으로 줄: 내 번호의 탑으로 감.',
              '[헤미테오스 선더가] 탑 여덟이 1번부터 약 1.3초 간격으로 터짐: 내 탑이 터질 때까지 그대로.'
            ],
            seq: [
              { s: '큰 전체', cast: '극한 충격', by: HS, mv: MID2, face: 'T1', tint: { c: '#ff6a90', a: 0.25 }, mk: [] },
              { s: '자리 보기', cast: '가시의 비극: 종막', by: HS, face: 'T1', mk: [] },
              { s: '줄 넷씩', cast: '가시 울타리', by: HS, mv: FSP, face: 0, mk: [] },
              { s: '순서', cast: '순간 충격', by: HS, face: 0, mk: Object.fromEntries(FO.map((r, i) => [r, i + 1])), mkc: PUR },
              { s: '번호 탑', cast: '가시 울타리', by: HS, mv: FTW, face: 0, mk: Object.fromEntries(FO.map((r, i) => [r, i + 1])), mkc: PUR },
              { s: '탑 차례로', cast: '헤미테오스 선더가', by: HS, face: 0, mk: Object.fromEntries(FO.map((r, i) => [r, i + 1])), mkc: PUR }
            ],
            roles: [['1번(예시)', ''], ['5번(예시)', ''], ['2번(예시)', ''], ['6번(예시)', ''], ['3번(예시)', ''], ['7번(예시)', ''], ['4번(예시)', ''], ['8번(예시)', '']],
            sw: { 3: '원이 겹치면 받는 마법 피해가 늘어 쓰러짐.', 5: '끝나자마자 원거리 / 근거리 마격 · 작열 기류 · 반신의 쌍격이 이어짐.' },
            kp: ['맞은 순서 = 탑 순서', '첫 줄 탑 = 1번 → 시계'] }
        ] },

      { id: 'pd4s7', name: '후반 · 커튼콜 · 격노', color: '#e0503a',
        wake: '여덟 명 모두 보라 줄. 디버프 12 · 22 · 32 · 42초를 딜러 → 탱커 · 힐러 순서로 한 명씩 끊음.',
        cards: [
          { h: '가시의 비극: 커튼콜 = 보라 줄 여덟을 시간 순서대로 끊기 + 지옥 할퀴기 두 번씩', en: 'Akanthai: Curtain Call · Hell’s Sting', cast: '지옥 할퀴기',
            d: [...D2(), ...THN(Object.keys(CA).map(CTH), 1, 0), ...CTE(['D1'], 1, 2), ...CTE(['T1'], 1, 3), ...CTE(['D2'], 1, 5), ...CTE(['T2'], 1, 5), ...CTE(['D3'], 1, 6), ...CTE(['H1'], 1, 6), ...CTE(['D4', 'H2'], 1, 8),
              ...STING(22.5, 3), ...STING(0, 4), ...STING(22.5, 6), ...STING(0, 7)],
            cap: '커튼콜 = 가장자리 가시 여덟이 한 명씩 이어짐 · 모두 보라(끊으면 전체 피해 + 받는 마법 피해 증가) · 디버프 12 · 22 · 32 · 42초가 딜러 하나 · 탱커나 힐러 하나씩 → 12초 딜러부터 약 5초 간격으로 한 명씩 가시 반대쪽 끝으로 나가 끊고 돌아옴(딜러는 11초쯤 · 탱커 · 힐러는 6초쯤 남았을 때) · 지옥 할퀴기 = 보스에서 30° 부채꼴 여덟 → 이어서 그 사이 여덟 · 그림 순서는 D1 · T1 · D2 · T2 · D3 · H1 · D4 · H2 예시',
            start: 0,
            steps: [
              '[가시의 비극: 커튼콜] 여덟 모두 맞은편 가시와 보라 줄: 가시 반대쪽 시계 자리에 서서 디버프 시간을 확인.',
              '[헤미테오스 다쟈] 12초 딜러 D1이 바깥 끝으로 나가 끊음: 전체 피해 · 광역 치유 뒤 제자리로.',
              '[지옥 할퀴기] 첫 부채꼴 여덟(30°): 부채꼴 사이 좁은 틈에 섬 · 그사이 12초 T1이 끊음.',
              '[지옥 할퀴기] 곧바로 비어 있던 틈에 부채꼴 여덟: 방금 터진 자리로 반 칸 옮김.',
              '[헤미테오스 다쟈] 22초 D2 → 약 5초 뒤 22초 T2가 차례로 나가 끊음: 사이마다 광역 치유.',
              '[지옥 할퀴기] 다시 첫 부채꼴 여덟: 틈에 섬 · 이 앞뒤로 32초 D3 → H1이 끊음.',
              '[지옥 할퀴기] 비어 있던 틈에 부채꼴 여덟: 방금 터진 자리로 반 칸 옮김.',
              '[헤미테오스 다쟈] 42초 D4 → H2가 마지막으로 끊음: 모든 줄이 사라지고 극한 충격을 준비.'
            ],
            seq: [
              { s: '보라 줄', cast: '가시의 비극: 커튼콜', by: HS, mv: CR, face: 0, mk: R8, mkc: PUR },
              { s: '12초 딜러', cast: '헤미테오스 다쟈', by: HS, mv: OUTC('D1'), face: 0, tint: DARK, mk: ['D1'], mkc: PUR },
              { s: '첫 할퀴기', cast: '지옥 할퀴기', by: HS, mv: S(INC('D1'), OUTC('T1')), face: 0, mk: ['T1'], mkc: PUR },
              { s: '둘째', cast: '지옥 할퀴기', by: HS, mv: TURN(CR, 22.5), face: 0, mk: [] },
              { s: '22초 둘', cast: '헤미테오스 다쟈', by: HS, mv: S(CR, OUTC('D2', 'T2')), mvAfter: ['T2'], face: 0, tint: DARK, mk: ['D2', 'T2'], mkc: PUR },
              { s: '첫 할퀴기', cast: '지옥 할퀴기', by: HS, mv: S(INC('D2', 'T2'), OUTC('D3', 'H1')), mvAfter: ['H1'], face: 0, mk: ['D3', 'H1'], mkc: PUR },
              { s: '둘째', cast: '지옥 할퀴기', by: HS, mv: TURN(CR, 22.5), face: 0, mk: [] },
              { s: '42초 둘', cast: '헤미테오스 다쟈', by: HS, mv: S(CR, OUTC('D4', 'H2')), mvAfter: ['H2'], face: 0, tint: DARK, mk: ['D4', 'H2'], mkc: PUR }
            ],
            roles: [['12초 둘째(예시)', ''], ['22초 둘째(예시)', ''], ['32초 둘째(예시)', ''], ['42초 둘째(예시)', ''], ['12초 첫째(예시)', ''], ['22초 첫째(예시)', ''], ['32초 첫째(예시)', ''], ['42초 첫째(예시)', '']],
            sw: { 1: '두 명이 동시에 끊으면 늘어난 마법 피해로 전멸.', 2: '틈이 좁아 보스에 붙으면 옆 부채꼴에 걸림.' },
            kp: ['12 → 22 → 32 → 42초', '딜러 → 탱커 · 힐러'] },

          { h: '극한 충격 → 커튼콜 한 번 더 → 극한 충격 → 극한 충격 격노', en: 'Ultimate Impulse · Curtain Call 2 · Enrage', cast: '극한 충격',
            d: [...D2(), ...THN(Object.keys(CA).map(CTH), 2, 3), ...CTE(Object.keys(CA), 2, 3), ...STING(22.5, 3)],
            cap: '첫 커튼콜 뒤 극한 충격이 끝나면 약 3초 뒤 보라 줄과 디버프가 다시 붙음(커튼콜 시전 없음) → 같은 순서로 한 번 더 · 다시 극한 충격 · 마지막에 시전이 긴 극한 충격 = 격노 → 끝나기 전에 쓰러뜨림',
            start: 0,
            steps: [
              '[극한 충격] 큰 전체 피해: 가운데로 모여 경감 · 광역 치유.',
              '[에테르 가시] 여덟에게 다시 보라 줄: 앞과 같은 시계 자리로 가서 새 디버프 시간을 확인.',
              '[지옥 할퀴기] 앞과 똑같이: 두 번씩 두 차례 피하며 12 · 22 · 32 · 42초 순서로 끊음.',
              '[극한 충격] 두 번째 큰 전체 피해: 남은 경감을 모두 씀.',
              '[극한 충격] 시전이 긴 마지막 극한 충격 = 격노: 끝나기 전에 쓰러뜨림.'
            ],
            seq: [
              { s: '큰 전체', cast: '극한 충격', by: HS, mv: MID2, face: 'T1', tint: { c: '#ff6a90', a: 0.25 }, mk: [] },
              { s: '다시 줄', mv: CR, face: 0, mk: R8, mkc: PUR },
              { s: '할퀴기', cast: '지옥 할퀴기', by: HS, face: 0, mk: [] },
              { s: '큰 전체', cast: '극한 충격', by: HS, mv: FAR0, face: 'T1', tint: { c: '#ff6a90', a: 0.25 }, mk: [] },
              { s: '격노', cast: '극한 충격', by: HS, face: 'T1', tint: { c: '#ff2a50', a: 0.32 }, mk: [] }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '두 번째는 시전 없이 시작하므로 미리 시계 자리로.' },
            kp: ['같은 순서로 한 번 더', '격노 전 처치'] }
        ] }
    ]),
    GL: [
      ['피갈퀴 A · B', '누가?', 'A에 안 빨린 쪽 = 망토 줄 · B에 안 빨린 쪽 = 역할 저주.'],
      ['배경판', '어떻게?', '번개 = 가장자리 · 물기둥 = 가운데 · 독 = 산개 · 용암 = 힐러마다 넷.'],
      ['이동 공격', '어떻게?', '칼 = 보스가 간 벽 옆 · 망토 = 보스 앞에서 밀리거나 넉백 방지.'],
      ['삼면 배경', '어디?', '셋째 피갈퀴 때 줄이 없던 색의 칸.'],
      ['가시 울타리', '순서는?', '보스가 줄을 이은 순서대로 터짐.'],
      ['색 줄', '어떻게?', '주황 = 쉐어 · 보라 = 전체 · 초록 = 끊지 않기 · 파랑 = 10m 원.'],
      ['커튼콜', '순서는?', '12 · 22 · 32 · 42초 · 딜러 → 탱커 · 힐러.']
    ],
    EV: [
      ['pd4s0', 15, '집단 참수', 'aoe', null, 0, 2],
      ['pd4s0', 73, '집단 참수', 'aoe', null, 0, 2],
      ['pd4s0', 82, '우아한 적출', 'tb', 'T1', 0, 4],
      ['pd4s1', 156, '우아한 적출', 'tb', 'T1', null, 0],
      ['pd4s2', 168, '피갈퀴', 'aoe', null, 0, 1],
      ['pd4s2', 208, '피갈퀴', 'big', null, 0, 5],
      ['pd4s2', 231, '삼면 배경', 'big', null, 1, 6],
      ['pd4s3', 243, '피갈퀴', 'big', null, 0, 1],
      ['pd4s3', 276, '피갈퀴', 'big', null, 1, 2],
      ['pd4s3', 323, '집단 참수', 'aoe', null, 2, 1],
      ['pd4s3', 332, '우아한 적출', 'tb', 'T1', 2, 2],
      ['pd4s3', 403, '집단 참수', 'aoe', null, 2, 5],
      ['pd4s3', 412, '집단 참수', 'aoe', null, 2, 5],
      ['pd4s3', 422, '집단 참수', 'aoe', null, 2, 5],
      ['pd4s4', 1016, '작열 기류', 'aoe', null, 0, 2],
      ['pd4s4', 1092, '반신의 쌍격', 'tb', 'T1', 2, 2],
      ['pd4s4', 1129, '극한 충격', 'big', null, 3, 7],
      ['pd4s5', 1201, '심장 말뚝', 'tb', 'T1', 1, 2],
      ['pd4s6', 1240, '작열 기류', 'aoe', null, 0, 3],
      ['pd4s6', 1275, '극한 충격', 'big', null, 1, 1],
      ['pd4s6', 1374, '반신의 쌍격', 'tb', 'T1', null, 0],
      ['pd4s7', 1440, '극한 충격', 'big', null, 1, 1],
      ['pd4s7', 1489, '극한 충격', 'big', null, 1, 4]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '변옥편 영웅 4층 새로 씀(효월 레이드 · 전반 · 후반 두 전투). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 801 마의 전당 판데모니움: 변옥편(영웅) 4 · 헤스페로스(BNpcName 10742 전반 · 10744 후반) · 폭발 에테르(10743) · 에테르 가시(10745) · 피갈퀴(69D8) · 에테르 망토(69EC) · 마법검 벨로네: 역할(69E6) · 망토 휘두르기(69ED~69F1 5m) · 저주 발동(69E8 · 69E9) · 우아한 적출(6A08 · 6819 5m) · 집단 참수(6A09 · 격노 6A0B) · 배경판(69CF · 69D4~69D7 20m 네모) · 독 5m · 용암 6m · 물기둥 · 번개 무대장치(69D0~69D3) · 이동 공격(69FD~6A06) · 복수(6E22) · 속성(69F2) · 폭발(69D9 · 69DA~69DC 8m) · 삼면 배경(69F4) · 원형(69DD · 69DE · 69DF 4m) · 가시의 비극 서막(6A0C) · 제2 · 3 · 4막 · 종막(6EB4~6EB7) · 커튼콜(6A36) · 가시 울타리(6A2F~6A35) · 헤미테오스 파이쟈(6A0D 20m) · 선더가(6A0E 4m) · 워터쟈(6A10) · 워터가(6A14 10m) · 다쟈(6A16) · 파이가(6A18 6m) · 순간 충격(6A1C 5m · 6EB8) · 지옥 할퀴기(6A20 · 6A21) · 무대신 발길질(6A23 10m) · 땅울림(6A25) · 원거리 · 근거리 마격(6DDB · 6A28 5m) · 어둠 설계(6A2A 6m) · 심장 말뚝(6A2B · 6E77) · 극한 충격(6A2C · 격노 6A37) · 작열 기류(6A2D) · 반신의 쌍격(6E78 6m) · 공격수 · 치유사 · 수호자의 저주(Status 2925~2927).'
      + ' 자료: 영문 위키(영웅 기술표 · 순서) · 공개 타임라인(cactbot p4s) · 공개 모듈(BossmodReborn P4S1 · P4S2: 넉백 13m · 30m · 탑 · 원 자리 · 순서) · 한섭 파티 공략표(전반 · 후반 자리). 영상은 자막을 못 봐서(봇 확인) 영상 내용은 안 씀.'
      + ' 확인 못 함: 원형 운석 넷의 정확한 자리(그림 가운데에서 약 11m 대각) · 무대신 땅울림 부채꼴 각도(게임 데이터에 각도 없음 · 그림 60°) · 제3막 가운데 넉백 거리(그림 화살표 15m · 모두 넉백 방지) · 종막에서 더 생기는 가시 둘의 자리(때마다 다름 · 그림 북서 · 남동) · 커튼콜 가시의 정확한 거리(그림 가장자리) · 줄이 끊어지는 거리 · 색 줄 · 파랑 · 보라 대상은 예시 · 징 자리는 예시 · 막 이름은 게임 데이터가 처음만 「서막」이고 나머지는 제2막부터.'
      + ' 엔진 바람: 구슬 · 원 위에 역할 금지 그림 표시 · 줄이 일정 거리에서 색이 바뀌는 모습 · 보스의 칼 · 망토만 빛나는 모습.'
  });
})();
