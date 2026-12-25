/* notes-dt-m2.js — 아르카디아 선수권: 라이트헤비급 2 + 라이트헤비급(영웅) 2 (허니 B. 러블리)
 * 열쇠 arl2 · arls2 · 페이즈 ar2n0~ar2n4 · ar2s0~ar2s6 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 987 · 988 · BNpcName 12685 허니 B. 러블리 · 13063 러블리 꿀벌 · 13064 러블리 하트 · 13065 독 덩어리
 *       · Action 9164~91D2 · 9A65 · 9A66 · 9A6A · 9A7E · 9A7F · 9AC1 · 9AC9~9ACD · 9B08~9B11 · 9B39~9B3C · 9B7D · 9B7E · 9B8D · 9C24~9C28 한글 이름 · 범위 · Status 3915 · 3917~3937)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r2n · r2s) · 공개 모듈(BossmodReborn M02N · M02S 크기) · 한국 공략 시트(시각 · 자리) · 일본 공략 글(독 덩어리 · 탑 · 벌 자리)
 * 지형: 반지름 20m 둥근 무대(가장자리 전기) → 1m = 5.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 무대 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const HB = '허니 B. 러블리', HBC = '#e0a020', BE = '러블리 꿀벌', BEC = '#e8b030', HT = '러블리 하트', HTC = '#ff5a9a', PO = '독 덩어리', POC = '#9a4ad0';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', PNK = '#ff6aa8', SKY = '#3a9ae8';
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq, gq: gq || sq } : {}, o);
  const DN = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, sq ? { sq, gq: gq || sq } : {}, o);
  const CN = (xy, dir, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len: 200, k, clip: 1, sq, gq: gq || sq }, o);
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
  const SHIFT = (m, o) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [r1(v[0] + o[0]), r1(v[1] + o[1])]]));
  // sq = 나타나는 장면 · gq = 그 장면이 끝날 때 사라짐 (날것 그대로)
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
      d.forEach(o => { if (!o || !o.z || o.clip || o.env || o.k === 'shade' || o.rot || o.path || o.aim || o.chase) return;
        const s = o.sq == null ? 1 : +o.sq, who = o.on && AT[s] && AT[s][o.on]; if (o.on && !(who && (o.z === 'c' || o.z === 'donut'))) return;
        if (o.on) for (let k = s; k <= Math.min(AT.length - 1, o.gq == null ? 99 : o.gq); k++) if (dist(AT[k][o.on], who) > 1) return; // 도중에 자리가 바뀌면 자르지 않음
        const p = who || end(o); if (o.z === 'c' && !(p && out(p) + o.r > 3)) return; if (who) { o.xy = who; delete o.at; } o.clip = 1; }); }));
    return PH; };
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };

  /* ---- 바닥 · 보스 · 징 ---- */
  const FLOOR = [{ z: 'donut', xy: C0, r1: 97.4, r2: 100.6, k: 'bad', c: '#ffd040', env: 1 }, DN(C0, 71.4, 72.6, 0, 'shade', 0, { c: '#d8b8d0', env: 1 }), DN(C0, 34.4, 35.6, 0, 'shade', 0, { c: '#d8b8d0', env: 1 })];
  const MKS = [{ m: 'A', xy: [0, -76] }, { m: 'B', xy: [76, 0] }, { m: 'C', xy: [0, 76] }, { m: 'D', xy: [-76, 0] }, { m: '1', xy: [-48, -48] }, { m: '2', xy: [48, -48] }, { m: '3', xy: [48, 48] }, { m: '4', xy: [-48, 48] }];
  const D0 = (o = {}) => [...FLOOR, Object.assign({ b: HB, xy: C0, r: 11, c: HBC }, o), ...MKS];
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };

  /* ---- 공통 자리 ---- */
  // 여덟 방향: 십자 = 탱커 · 힐러(T1 북 · H2 동 · T2 남 · H1 서), 대각 = 딜러 / 짝 = T1·D3 북서 · H2·D4 북동 · T2·D2 남동 · H1·D1 남서
  const CLK = d => ({ T1: P(0, d), D4: P(45, d), H2: P(90, d), D2: P(135, d), T2: P(180, d), D1: P(225, d), H1: P(270, d), D3: P(315, d) });
  const CRS = d => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d) }), DIA = d => ({ D4: P(45, d), D2: P(135, d), D1: P(225, d), D3: P(315, d) });
  const DIAP = (n, f) => ({ T1: P(315, n), D3: P(315, f), H2: P(45, n), D4: P(45, f), T2: P(135, n), D2: P(135, f), H1: P(225, n), D1: P(225, f) });
  const QUAD = (n, f) => ({ T1: P(0, n), D3: P(0, f), H2: P(90, n), D4: P(90, f), T2: P(180, n), D2: P(180, f), H1: P(270, n), D1: P(270, f) });
  const HOME = { T1: [0, -28], T2: [22, -30], D1: [-24, 18], D2: [24, 18], H1: [-34, 46], H2: [34, 46], D3: [-12, 54], D4: [12, 54] };
  const STK = { H1: [0, 20], T1: [-15, 13], T2: [15, 13], D1: [-24, 25], D2: [24, 25], H2: [12, 33], D3: [-12, 33], D4: [0, 42] };
  const FLIP = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [-v[0], -v[1]]]));
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  // 허니 회오리(도넛 7~30m) · 허니 폭발(폭 14m 직선)
  const TW = (sq, k, gq, o) => DN(C0, 35, 150, sq, k, gq, o), BL = (sq, k, gq, o) => BQ([0, -130], [0, 130], 70, sq, k, gq, o);
  const UNDER = CLK(28), SIDEW = { T1: [-44, -22], D3: [-58, -34], H1: [-58, 12], D1: [-42, 24], H2: [58, -12], D4: [44, -26], T2: [44, 22], D2: [58, 34] };
  // 독 덩어리 자리: 회오리 뒤 = 십자 넷 + 가운데 셋 → 대각이 비고 · 폭발 뒤 = 양옆 넷씩 → 가운데 세로줄이 빔
  const BT = [[0, -80], [76, 0], [0, 80], [-76, 0], [-20, -12], [20, -12], [0, 18]], BB = [-67, 67].flatMap(x => [-68, -21, 26, 70].map(y => [x, y]));
  const BLOB = (L, sq, gq, nm = PO, c = POC) => L.map((p, i) => ({ b: NM(nm, i), xy: p, r: 5, c, sq, gq, nl: i ? 1 : 0, out: 'fade' }));
  const POP = (L, sq, k, gq) => L.map(p => ZC(p, 40, sq, k, gq, { clip: 1 }));
  // 회오리 뒤 산개(대각마다 둘) · 둘씩 / 폭발 뒤 산개(두 줄) · 둘씩
  const TWS = { T1: [-46, -80], D3: [-60, -46], H2: [80, -46], D4: [46, -60], T2: [46, 80], D2: [60, 46], H1: [-80, 46], D1: [-46, 60] };
  const TWP = DIAP(76, 90), PTW = [315, 45, 135, 225].map(a => P(a, 83));
  const BLS = { D3: [-22, -83], D4: [22, -83], T1: [-22, -35], H2: [22, -35], H1: [-22, 29], T2: [22, 29], D1: [-22, 79], D2: [22, 79] };
  const BLW = { D3: [-31, -86], D4: [31, -86], T1: [-53, -30], H2: [53, -30], H1: [-53, 30], T2: [53, 30], D1: [-31, 86], D2: [31, 86] }; // 일반: 파열이 끝나고 몇 초 뒤라 원이 겹치지 않게 넓게 벌어진 자리
  const BLP = { T1: [-22, -34], D3: [-22, -48], H2: [22, -34], D4: [22, -48], H1: [-22, 32], D1: [-22, 46], T2: [22, 32], D2: [22, 46] }, PBL = [[-22, -41], [22, -41], [22, 39], [-22, 39]]; // 영웅: 파열과 거의 동시에 맞으므로 가운데 줄 안에서 받음
  // 넷씩: 보스 북쪽 탱커 · 힐러 / 남쪽 딜러
  // 탑: sq 에 생겨 gq(밟는 장면)까지 — 밟는 장면은 따로 한 번 번쩍
  const TOWER = (p, sq, gq) => [...(gq > sq ? [ZC(p, 20, sq, 'buf', gq - 1, { c: PNK })] : []), ZC(p, 20, gq, 'buf', gq, { c: PNK })];
  // 움직이는 하트: [처음, 끝] 목록 → 장면 s0 부터 s1 까지
  const HRT = (L, sq, gq) => L.map(([a], i) => ({ b: NM(HT, i), xy: a, r: 4, c: HTC, sq, gq, nl: i ? 1 : 0, out: 'fade' }));
  const HMV = (L, u) => Object.fromEntries(L.map(([a, b], i) => [NM(HT, i), [r1(a[0] + (b[0] - a[0]) * u), r1(a[1] + (b[1] - a[1]) * u)]]));
  // 벌: 무대 밖 각도 a 에서 쏘는 직선
  const BEE = (a, d = 110) => P(a, d);
  const BEEU = (L, sq, gq) => L.map((a, i) => ({ b: NM(BE, i), xy: Array.isArray(a) ? a : BEE(a), r: 6, c: BEC, sq, gq, dl: r1(i * 0.2), nl: i ? 1 : 0, out: 'fade', look: C0 }));
  const RAY = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [r1(a[0] + (b[0] - a[0]) / l * 250), r1(a[1] + (b[1] - a[1]) / l * 250)]; };

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Light-heavyweight M2 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M2_(Savage)', '기술 설명 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · AAC Light-heavyweight M2', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M2', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r2s' : 'r2n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r2s' : 'r2n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M02SHoneyBLovely' : 'M02NHoneyBLovely'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 순서'],
    ...(savage ? [['한국 공략 시트 · 라이트헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 7715 글)', 'https://www.inven.co.kr/board/ff14/4338/7715', '한국 파티 자리 · 처리 순서 · 시각'], ['Game8 · ライトヘビー級零式2層', 'https://game8.jp/ff14/630353', '독 덩어리 · 탑 · 벌 직선 자리 그림 · 처리 순서']]
      : [['Game8 · ライトヘビー級2層ノーマル', 'https://game8.jp/ff14/625673', '기술 화면 · 피하는 법']])
  ];

  /* =========================== 일반 =========================== */
  // 구애 뒤 하트: 가운데에서 나가는 다섯(남쪽은 비움) + 가장자리에서 들어오는 셋
  const HL = [[P(245, 18), P(245, 93)], [P(0, 18), P(0, 93)], [P(60, 18), P(60, 93)], [P(115, 18), P(115, 93)], [P(300, 18), P(300, 93)], [P(28, 93), P(208, 40)], [P(85, 93), P(265, 60)], [P(330, 93), P(150, 40)]];
  const SPT = GO(R8, [[-11, 68], [11, 68], [-22, 80], [22, 78], [0, 80], [-8, 92], [8, 92], [0, 60]]); // 작은 · 중간 원 사이 남쪽
  const HS = [[[-2, 34], 20], [[-46, 62], 20], [[52, 14], 20]], HM = [[[58, 58], 30], [[-66, 6], 30], [[10, -64], 30]], HLG = [[[-42, -52], 50], [[54, -44], 50]];
  const CIR = (L, sq, k, gq, dl) => L.map(([p, r]) => ZC(p, r, sq, k, gq, { clip: 1, dl }));
  // 애통 아홉 개: 남쪽부터 시계 방향 여덟 + 가운데
  const NN = [180, 225, 270, 315, 0, 45, 90, 135].map(a => P(a, 72)).concat([C0]);
  const NBX = GO(R8, [[0, 67], [-5, 76], [5, 76], [-9, 85], [0, 85], [9, 85], [-6, 92], [6, 92]]);
  // 페로몬 경보 1: 남쪽부터 시계 방향으로 여섯 줄(폭 8m)
  const BA = [180, 210, 240, 270, 300, 330], BR = (a, sq, k, gq, o) => BQ(P(a, 112), P(a + 180, 112), 40, sq, k, gq, o);
  const BSIDE = GO(R8, [[26, 88], [26, 74], [26, 60], [40, 82], [40, 68], [40, 54], [54, 74], [54, 60]]), BIN = GO(R8, [[-13, 90], [0, 90], [13, 90], [-13, 77], [0, 77], [13, 77], [-7, 63], [7, 63]]);
  const CL8 = [[0, -11], [-13, -6], [13, -6], [-13, 8], [0, 3], [13, 8], [-7, 19], [7, 19]], CLU = c => GO(R8, CL8.map(p => [c[0] + p[0], c[1] + p[1]]));
  const NWB = CLU([62, 44]);
  const Q1 = [0, 64], Q2 = [-64, 0], Q3 = [0, -68];

  H.add({
    key: 'arl2', raid: '아르카디아 선수권: 라이트헤비급 2', en: ['aac light-heavyweight m2', 'm2n', 'r2n'], names: ['아르카디아 선수권: 라이트헤비급 2', '라이트헤비급 2층'], lv: 100,
    BC: { [HB]: HBC, [BE]: BEC, [HT]: HTC, [PO]: POC },
    ov: { title: '한눈에 보는 라이트헤비급 2', one: '허니 B. 러블리. 머리 위 하트 세 칸을 채우지 않고 라이브를 버티는 레이드',
      lines: ['**허니 회오리** = 보스 발밑 · **허니 폭발** = 보스 옆', '**하트** = 세 칸이 차면 매료돼 움직이지 못함', '**애통** = 먼저 뜬 원이 터진 자리로', '**독성 비** = 흩어지기 · **독성 빗방울** = 모이기'],
      wipe: '하트 세 칸 · 가장자리 전기 · 산개 겹침',
      text: '반지름 20m 둥근 무대 · 가장자리는 전기라 닿으면 감전. 기본 기술(회오리 · 폭발) → 허니 B. 라이브(하트 세 칸 관리) → 독성 비 · 독성 빗방울을 저장했다가 함께 씀 → 페로몬 경보(벌 직선) → 라이브 두 번째(넷씩 쉐어) → 페로몬 경보 · 독성 빗방울 → 반복.',
      flow: [['기본', '회오리 · 폭발 · 돌풍', '이름으로 구분', HBC], ['라이브', '하트 세 칸', '맞을 것만 맞기', PNK], ['독', '독성 비 · 빗방울', '기억했다가 산개 · 쉐어', POC], ['벌', '페로몬 경보', '터진 줄로 따라 돌기', '#c8a020']] },
    PH: LINK(FIX([
      { id: 'ar2n0', name: '준비 · 허니', color: HBC,
        wake: '반지름 20m 둥근 무대 · 가장자리 전기에 닿으면 감전 디버프.',
        cards: [
          { h: '준비 · 추천 징 · 러블리한 인사 = 전체', en: 'Waymarks · Call Me Honey', cast: '러블리한 인사',
            d: [...D0()],
            cap: '반지름 20m 둥근 무대 · 가장자리 전기 = 감전 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 러블리한 인사 = 피할 수 없는 전체 피해',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 모두 보스 둘레로 모임.',
              '[러블리한 인사] 피할 수 없는 전체 피해: 경감 · 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HB), face: 'T1' },
              { s: '전체', cast: '러블리한 인사', by: HB, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['가장자리 = 전기'] },

          { h: '허니 회오리 = 보스 발밑만 안전', en: 'Tempting Twist', cast: '허니 회오리',
            d: [...D0(), TW(1, 'warn'), TW(2, 'bad')],
            cap: '허니 회오리 = 보스 발밑 반지름 7m 를 뺀 무대 전체 → 창 그림이 보스 둘레를 돌면 발밑으로',
            start: 0,
            steps: [
              '[기술 전조] 보스 둘레에 창 그림이 빙빙 돎: 보스 발밑으로 바짝 붙음.',
              '[허니 회오리] 반지름 7m 바깥이 모두 터짐: 발밑에서 무사.'
            ],
            seq: [
              { s: '창 고리', cast: '허니 회오리', by: HB, mv: UNDER, face: 0, mk: [] },
              { s: '도넛', cast: '허니 회오리', by: HB, face: 0 }
            ],
            roles: RL(), sw: { 0: '바닥 장판은 거의 끝에야 보임 → 이름과 창 그림으로 먼저 판단.' },
            kp: ['회오리 = 발밑'] },

          { h: '허니 폭발 = 보스 앞뒤 직선 → 옆으로', en: 'Honey Beeline', cast: '허니 폭발',
            d: [...D0(), BL(1, 'warn'), BL(2, 'bad')],
            cap: '허니 폭발 = 보스가 보는 방향 앞뒤로 폭 14m 직선 → 보스 옆 근접 공격이 닿는 끝에 서면 됨',
            start: 0,
            steps: [
              '[기술 전조] 창 그림이 보스 앞뒤로 줄지어 섬: 보스 옆으로 비켜섬.',
              '[허니 폭발] 앞뒤로 폭 14m 직선이 터짐: 옆에서 무사.'
            ],
            seq: [
              { s: '창 줄', cast: '허니 폭발', by: HB, mv: SIDEW, face: 0, mk: [] },
              { s: '직선', cast: '허니 폭발', by: HB, face: 0 }
            ],
            roles: RL(), sw: { 0: '직선은 보스가 보는 쪽을 따라감 → 보스 앞뒤에만 서지 않으면 됨.' },
            kp: ['폭발 = 옆구리'] },

          { h: '허니 돌풍 = 두 탱커에게 좁은 부채꼴', en: 'Honeyed Breeze', cast: '허니 돌풍',
            d: [...D0(), CN(C0, 315, 30, 2, 'bad', 2, { ok: ['T1'], c: '#e05a40' }), CN(C0, 45, 30, 2, 'bad', 2, { ok: ['T2'], c: '#e05a40' })],
            cap: '허니 돌풍 = 두 탱커를 향한 30도 부채꼴 → 북서 · 북동으로 갈라서고 나머지는 남쪽',
            start: 0,
            steps: [
              '[허니 돌풍] 두 탱커에게 표식: T1은 북서 · T2는 북동으로 갈라섬 · 나머지는 남쪽.',
              '[허니 돌풍] 두 탱커 쪽으로 좁은 부채꼴: 한 명씩 받고 힐러가 바로 회복.'
            ],
            seq: [
              { s: '표식', cast: '허니 돌풍', by: HB, mv: S(HOME, { T1: P(315, 32), T2: P(45, 32) }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '부채꼴', cast: '허니 돌풍', by: HB, face: 0, mk: ['T1', 'T2'], mkc: TBC }
            ],
            roles: [['북서로', '방어 기술'], ['북동으로', '방어 기술'], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 = 양쪽 앞'] }
        ] },

      { id: 'ar2n1', name: '라이브 1', color: PNK,
        wake: '맞을 때마다 하트가 한 칸 참. 세 칸이 차면 매료돼 몇 초 동안 움직이지 못함. 피날레에서 모두 사라짐.',
        cards: [
          { h: '허니 B. 라이브 → 러브 미 텐더: 저마다 산개 → 탑 넷', en: 'Honey B. Live · Heartsore · Fracture', cast: '허니 B. 라이브',
            d: [...D0(), ...SPZ(CLK(80), 30, 3, PNK), ...[45, 135, 225, 315].flatMap(a => TOWER(P(a, 50), 4, 5))],
            cap: '허니 B. 라이브 = 전체 피해 + 머리 위 빈 하트 세 칸 · 러브 미 텐더 = 저마다 반지름 6m 산개(상심 · 하트 1칸은 반드시 참) → 탑 넷(작렬 · 반지름 4m)에 한 명씩 · 그림은 딜러가 밟는 예시',
            start: 0,
            steps: [
              '[허니 B. 라이브] 전체 피해와 함께 머리 위에 빈 하트 세 칸: 이제부터 맞을 때마다 한 칸씩 참.',
              '[러브 미 텐더] 모두에게 산개 표식: 여덟 방향으로 흩어짐.',
              '[상심] 저마다 반지름 6m 원: 겹치지 않으면 하트는 한 칸만 참.',
              '[작렬] 탑 넷이 생김(예시): 딜러 넷이 하나씩 밟을 준비.',
              '[작렬] 탑마다 한 명씩: 밟은 사람만 하트가 두 칸 · 빈 탑이 있으면 모두 한 칸씩 참.'
            ],
            seq: [
              { s: '라이브', cast: '허니 B. 라이브', by: HB, mv: HOME, face: 'T1', tint: { c: '#ff8ac0', a: 0.2 }, mk: [] },
              { s: '산개 표식', cast: '러브 미 텐더', by: HB, mv: CLK(80), face: 0, mk: R8, mkc: PNK },
              { s: '산개', cast: '상심', by: HB, face: 0, mk: R8, mkc: PNK },
              { s: '탑 넷', mv: S(CRS(26), DIA(30)), face: 0, mk: [] },
              { s: '밟기', cast: '작렬', by: HB, mv: DIA(50), face: 0 }
            ],
            roles: RL(), sw: { 4: '이미 하트가 두 칸인 사람은 탑을 밟지 않음.' },
            kp: ['세 칸 = 매료', '탑 하나 = 한 명'] },

          { h: '구애 → 하트 비 + 애통: 작은 원부터 차례로', en: 'Loveseeker → Heart-struck', cast: '구애',
            d: [...D0(), ZC(C0, 50, 1, 'warn'), ZC(C0, 50, 2, 'bad'), ...HRT(HL, 2, 6), ...CIR(HS, 3, 'warn', 3), ...CIR(HM, 3, 'warn', 3), ...CIR(HM, 4, 'warn', 4), ...CIR(HLG, 3, 'warn', 4), ...CIR(HLG, 5, 'warn', 5), ...CIR(HS, 4, 'bad'), ...CIR(HM, 5, 'bad'), ...CIR(HLG, 6, 'bad')],
            cap: '구애 = 보스 발밑 반지름 10m → 가운데와 가장자리에서 하트가 떠다니고 크기가 다른 원이 차례로 떨어짐(애통 4m · 6m · 10m) → 작은 원이 가장 먼저, 큰 원이 가장 늦게 터짐 · 그림의 자리는 예시',
            start: 0,
            steps: [
              '[구애] 보스 발밑 반지름 10m 예고: 바깥으로 물러남.',
              '[구애] 발밑이 터지고 하트가 떠다니기 시작: 가운데에서 바깥으로 · 가장자리에서 안으로.',
              '[러브 미 텐더] 크기가 다른 원이 잇따라 예고됨: 하트가 드문 틈을 찾음.',
              '[애통] 작은 원(4m)이 먼저 터짐: 작은 원부터 벗어남.',
              '[애통] 다음은 중간 원(6m): 방금 터진 자리로 옮겨도 됨.',
              '[애통] 마지막은 큰 원(10m): 하트가 모두 지나갈 때까지 천천히 피함.'
            ],
            seq: [
              { s: '10m 원', cast: '구애', by: HB, mv: SPT, face: 0, mk: [] },
              { s: '하트 시작', cast: '구애', by: HB, face: 0 },
              { s: '원 예고', cast: '러브 미 텐더', by: HB, face: 0, bm: HMV(HL, 0.25) },
              { s: '작은 원', cast: '애통', by: HB, face: 0, bm: HMV(HL, 0.5) },
              { s: '중간 원', cast: '애통', by: HB, face: 0, bm: HMV(HL, 0.75) },
              { s: '큰 원', cast: '애통', by: HB, face: 0, bm: HMV(HL, 1) }
            ],
            roles: RL(), sw: { 1: '하트는 가운데와 가장자리에 몰려 있음 → 그 사이 중간 거리가 가장 드묾.' },
            kp: ['작은 원 → 큰 원'] },

          { h: '손키스 → 애통 아홉 개 → 손키스 → 허니 B. 피날레', en: 'Blow Kiss → Heart-struck ×9 → Honey B. Finale', cast: '손키스',
            d: [...D0(), CN(C0, 0, 120, 1, 'warn'), CN(C0, 0, 120, 2, 'bad'), ...NN.map((p, i) => ZC(p, 50, 3, 'warn', i ? 6 : 3, { clip: 1, dl: r1(i * 0.09) })), ZC(NN[0], 50, 4, 'bad', 4, { clip: 1 }), ...NN.slice(1).map((p, i) => ZC(p, 50, 6, 'bad', 6, { clip: 1, dl: r1(i * 0.09) })), CN(C0, 0, 120, 7, 'bad')],
            cap: '손키스 = 보스 앞 120도 부채꼴 → 애통 반지름 10m 원 아홉 개가 차례로(둘레 여덟 + 가운데) → 첫 원 옆에서 기다렸다가 터지면 그 자리로 → 손키스 한 번 더 → 피날레로 하트가 모두 사라짐 · 도는 방향은 예시',
            start: 0,
            steps: [
              '[손키스] 보스가 보는 쪽 120도 예고: 보스 뒤로 돌아감.',
              '[손키스] 앞쪽 120도가 터짐: 뒤쪽에서 무사.',
              '[러브 미 텐더] 반지름 10m 원 아홉 개가 남쪽부터 차례로 생김(예시): 맨 끝에 생긴 원 쪽에서 첫 원 옆에 섬.',
              '[애통] 첫 원이 터짐: 바로 옆에서 무사.',
              '[애통] 첫 원은 다시 터지지 않음: 방금 터진 자리로 들어감.',
              '[애통] 나머지 여덟 개가 차례로 터짐: 첫 자리에서 끝까지 기다림.',
              '[손키스] 보스가 보는 쪽을 확인하고 뒤쪽에 섬: 120도가 한 번 더 터짐.',
              '[허니 B. 피날레] 강한 전체 피해: 경감 · 광역 치유 · 하트가 모두 사라짐.'
            ],
            seq: [
              { s: '앞 120도', cast: '손키스', by: HB, mv: STK, face: 0, mk: [] },
              { s: '손키스', cast: '손키스', by: HB, face: 0 },
              { s: '원 아홉', cast: '러브 미 텐더', by: HB, mv: NWB, face: 0 },
              { s: '첫 원', cast: '애통', by: HB, face: 0 },
              { s: '첫 자리로', mv: NBX, face: 0 },
              { s: '나머지', cast: '애통', by: HB, face: 0 },
              { s: '손키스', cast: '손키스', by: HB, face: 0 },
              { s: '피날레', cast: '허니 B. 피날레', by: HB, mv: HOME, face: 'T1', tint: FLASH }
            ],
            roles: RL(), sw: { 2: '마지막 원 옆이면 첫 원이 터질 때까지 시간이 넉넉함.' },
            kp: ['손키스 = 뒤로', '첫 원 옆 → 첫 원 안'] }
        ] },

      { id: 'ar2n2', name: '독성 비', color: POC,
        wake: '시전 이름만 보여 주고 다음 기술과 함께 터짐. 「비」면 흩어지기, 「빗방울」이면 모이기.',
        cards: [
          { h: '독성 비 + 허니 폭발: 옆 → 가운데 → 저마다 산개', en: 'Splash of Venom + Honey Beeline', cast: '독성 비',
            d: [...D0(), BL(2, 'warn'), BL(3, 'bad'), ...BLOB(BB, 3, 4), ...POP(BB, 4, 'bad'), ...SPZ(BLW, 30, 5, POC)],
            cap: '독성 비 = 저장 · 다음 기술 뒤에 저마다 반지름 6m 산개 · 맞으면 독 저항이 떨어져 겹치면 위험 → 허니 폭발을 옆에서 피하면 양옆에 독 덩어리(반지름 8m) → 비어 있는 가운데로 들어가 흩어짐',
            start: 0,
            steps: [
              '[독성 비] 보스가 독침에 독을 바름: 「비 = 흩어지기」로 기억.',
              '[기술 전조] 허니 폭발 · 창 그림이 앞뒤로 줄지어 섬: 보스 옆으로 비켜섬.',
              '[허니 폭발] 앞뒤 직선이 터지고 양옆에 독 덩어리가 나타남: 서 있는 곳이 이제 위험.',
              '[파열] 독 덩어리가 반지름 8m 로 터짐: 방금 터진 가운데 세로줄로 들어감.',
              '[독성 비] 저마다 반지름 6m 원: 가운데 줄에서 두 줄로 흩어짐.'
            ],
            seq: [
              { s: '저장', cast: '독성 비', by: HB, mv: HOME, face: 'T1', mk: [] },
              { s: '창 줄', cast: '허니 폭발', by: HB, mv: SIDEW, face: 0 },
              { s: '직선', cast: '허니 폭발', by: HB, face: 0 },
              { s: '가운데로', cast: '파열', by: PO, mv: BLS, face: 0 },
              { s: '산개', cast: '독성 비', by: HB, mv: BLW, face: 0, mk: R8, mkc: PUR }
            ],
            roles: RL(), sw: { 3: '파열이 끝나면 넓게 퍼져도 됨 → 산개는 몇 초 뒤라 서두르지 않음.' },
            kp: ['비 = 흩어지기', '폭발 뒤 = 가운데'] },

          { h: '독성 빗방울 + 허니 회오리: 발밑 → 대각 → 다시 모이기', en: 'Drop of Venom + Tempting Twist', cast: '독성 빗방울',
            d: [...D0(), TW(2, 'warn'), TW(3, 'bad'), ...BLOB(BT, 3, 4), ...POP(BT, 4, 'bad'), ON('H1', STK.H1, 30, 5, 'buf', 5, { c: GRN })],
            cap: '독성 빗방울 = 저장 · 다음 기술 뒤에 여덟이 나눠 맞는 쉐어(반지름 6m) → 허니 회오리를 발밑에서 피하면 십자와 가운데에 독 덩어리(반지름 8m) → 대각으로 나갔다가 터진 뒤 남쪽에 모임',
            start: 0,
            steps: [
              '[독성 빗방울] 보스가 독침에 독을 바름: 「빗방울 = 모이기」로 기억.',
              '[기술 전조] 허니 회오리 · 창 그림이 보스 둘레를 돎: 보스 발밑으로.',
              '[허니 회오리] 반지름 7m 바깥이 터지고 십자와 가운데에 독 덩어리가 나타남: 발밑이 이제 위험.',
              '[파열] 독 덩어리가 반지름 8m 로 터짐: 비어 있는 대각 네 곳으로 나감.',
              '[독성 빗방울] H1에게 쉐어 표식(예시): 모두 보스 남쪽 발밑에 모여 나눠 맞음.'
            ],
            seq: [
              { s: '저장', cast: '독성 빗방울', by: HB, mv: HOME, face: 'T1', mk: [] },
              { s: '창 고리', cast: '허니 회오리', by: HB, mv: UNDER, face: 0 },
              { s: '도넛', cast: '허니 회오리', by: HB, face: 0 },
              { s: '대각으로', cast: '파열', by: PO, mv: TWP, face: 0 },
              { s: '쉐어', cast: '독성 빗방울', by: HB, mv: STK, face: 0, mk: ['H1'], mkc: GRN }
            ],
            roles: RL(), sw: { 3: '파열과 쉐어 사이가 몇 초 있음 → 대각에서 피한 뒤 돌아와도 늦지 않음.' },
            kp: ['빗방울 = 모이기', '회오리 뒤 = 대각'] }
        ] },

      { id: 'ar2n3', name: '페로몬 1', color: '#c8a020',
        wake: '무대 밖 꿀벌이 초록 화살표가 뜬 순서대로 직선으로 날아옴. 꿀벌은 공격할 수 없음.',
        cards: [
          { h: '페로몬 경보: 첫 벌 옆 → 첫 줄 자리로 → 돌아가며 피하기', en: 'Alarm Pheromones · Blinding Love', cast: '페로몬 경보',
            d: [...D0(), ...BEEU(BA, 1), BR(180, 1, 'warn'), BR(180, 2, 'bad'), ...BA.slice(1).map((a, i) => BR(a, 3, 'warn', 3)), ...BA.slice(1).map((a, i) => BR(a, 4, 'bad', 4, { dl: r1(i * 0.16) }))],
            cap: '페로몬 경보 = 무대 밖 꿀벌이 나타난 순서대로 가운데를 지나는 폭 8m 직선(맹목적인 사랑) · 맞으면 밀려남 → 첫 벌 바로 옆에서 기다렸다가 첫 줄이 터진 자리로 · 그림은 남쪽부터 시계 방향인 예시',
            start: 0,
            steps: [
              '[페로몬 경보] 무대 밖에 꿀벌이 차례로 나타남(예시: 남쪽부터 시계 방향): 첫 벌 바로 옆, 아직 줄이 오지 않는 쪽에 섬.',
              '[맹목적인 사랑] 첫 꿀벌의 직선이 가운데를 가로지름: 바로 옆에서 무사.',
              '[기술 대비] 나머지 꿀벌이 차례로 준비: 방금 지나간 첫 줄 자리로 들어감.',
              '[맹목적인 사랑] 남은 직선이 시계 방향으로 차례로 터짐: 첫 줄 자리에서 무사 · 이어지는 줄도 같은 방법으로 따라 돎.'
            ],
            seq: [
              { s: '첫 벌 옆', cast: '페로몬 경보', by: HB, mv: BSIDE, face: 0, mk: [] },
              { s: '첫 줄', cast: '맹목적인 사랑', by: BE, face: 0, bm: { [BE]: P(0, 110) } },
              { s: '그 자리로', mv: BIN, face: 0 },
              { s: '나머지 줄', cast: '맹목적인 사랑', by: BE, face: 0, bm: Object.fromEntries(BA.slice(1).map((a, i) => [NM(BE, i + 1), { to: P(a + 180, 110), dl: r1(i * 0.16) }])) }
            ],
            roles: RL(), sw: { 0: '첫 벌만 찾으면 됨 → 벌이 나타나는 방향으로 마지막 줄 쪽에 서면 여유가 큼.' },
            kp: ['첫 벌 옆 → 첫 줄 자리'] },

          { h: '줄로 이어진 꿀벌 + 허니 폭발: 벌이 없는 쪽', en: 'Blinding Love (quadrants) + Honey Beeline', cast: '맹목적인 사랑',
            d: [...D0(), ...BEEU([-28, 0, 28], 1), TE(BE, NM(BE, 1), BEE(-28), BEE(0), 1, 0, GRN), TE(NM(BE, 1), NM(BE, 2), BEE(0), BEE(28), 1, 0, GRN), ...[-28, 0, 28].map(a => BR(a, 1, 'warn', 1)), ...[-28, 0, 28].map(a => BR(a, 2, 'warn', 2)), BL(2, 'warn', 2), ...[-28, 0, 28].map(a => BR(a, 3, 'bad')), BL(3, 'bad')],
            cap: '초록 줄로 이어진 꿀벌 무리가 한쪽에 몰림 → 그쪽과 맞은편이 한꺼번에 터지고 양옆 두 곳이 안전 · 그 사이 보스는 허니 폭발 → 벌이 없는 쪽이면서 보스 옆인 자리로 · 방향은 예시',
            start: 0,
            steps: [
              '[페로몬 경보] 꿀벌 셋이 북쪽에 몰려 줄로 이어짐(예시): 북쪽과 맞은편 남쪽이 위험 → 동쪽 · 서쪽으로.',
              '[기술 전조] 보스가 허니 폭발 시전 · 앞뒤로 창 그림: 벌이 없는 쪽이면서 보스 옆인지 확인.',
              '[허니 폭발] 꿀벌의 직선과 보스의 직선이 겹쳐 터짐: 동쪽 · 서쪽에서 무사.'
            ],
            seq: [
              { s: '벌 무리', cast: '페로몬 경보', by: HB, mv: { T1: [-52, -10], D1: [-52, 8], H1: [-68, -14], D3: [-68, 6], T2: [52, -10], D2: [52, 8], H2: [68, -14], D4: [68, 6] }, face: 0, mk: [] },
              { s: '보스 직선', cast: '허니 폭발', by: HB, face: 0 },
              { s: '겹침', cast: '허니 폭발', by: HB, face: 0 }
            ],
            roles: RL(), sw: { 1: '보스가 벌이 없는 쪽을 보면 안전한 곳이 좁아짐 → 보스 앞뒤에서 확실히 벗어남.' },
            kp: ['벌 없는 쪽 + 보스 옆'] }
        ] },

      { id: 'ar2n4', name: '라이브 2 · 반복', color: '#d060a0',
        wake: '두 번째 라이브는 넷씩 나눠 맞는 쉐어와 탑 여섯으로 시작. 뒤로는 첫 라이브와 거의 같음.',
        cards: [
          { h: '라이브 두 번째: 가슴앓이 = 넷씩 쉐어 → 탑 여섯 → 구애', en: 'Honey B. Live · Heartsick · Fracture ×6', cast: '허니 B. 라이브',
            d: [...D0(), ZC([-46, 0], 30, 2, 'warn', 2, { c: GRN }), ZC([46, 0], 30, 2, 'warn', 2, { c: GRN }), ZC([-46, 0], 30, 3, 'buf', 3, { c: GRN }), ZC([46, 0], 30, 3, 'buf', 3, { c: GRN }), ...[30, 90, 150, 210, 270, 330].flatMap(a => TOWER(P(a, 56), 4, 4)), ZC(C0, 50, 5, 'bad')],
            cap: '가슴앓이 = 두 사람에게 쉐어 표식(반지름 6m) → 넷씩 정확히 나눠야 하트가 한 칸씩만 참 → 탑 여섯에 한 명씩 → 구애 · 애통 · 손키스 · 피날레가 첫 라이브처럼 이어짐 · 자리는 예시',
            start: 0,
            steps: [
              '[허니 B. 라이브] 전체 피해와 함께 빈 하트 세 칸: 이번에도 세 칸이 차지 않게.',
              '[러브 미 텐더] 힐러 둘에게 쉐어 표식(예시): 서쪽 · 동쪽으로 넷씩 갈라짐.',
              '[가슴앓이] 두 곳에서 넷씩 나눠 맞음: 하트가 한 칸씩 참 · 두 원이 겹치면 안 됨.',
              '[작렬] 탑 여섯에 한 명씩: 서쪽 조는 서쪽 · 동쪽 조는 동쪽 탑(예시) · 두 힐러는 가운데에서 회복.',
              '[구애] 보스 발밑 반지름 10m: 물러난 뒤 하트 · 애통 · 손키스를 첫 라이브처럼 피함.'
            ],
            seq: [
              { s: '라이브', cast: '허니 B. 라이브', by: HB, mv: HOME, face: 'T1', tint: { c: '#ff8ac0', a: 0.2 }, mk: [] },
              { s: '넷씩', cast: '러브 미 텐더', by: HB, mv: { H1: [-46, 0], T1: [-36, -12], D1: [-36, 14], D3: [-60, -4], H2: [46, 0], T2: [36, -12], D2: [36, 14], D4: [60, -4] }, face: 0, mk: ['H1', 'H2'], mkc: GRN },
              { s: '쉐어', cast: '가슴앓이', by: HB, face: 0, mk: ['H1', 'H2'], mkc: GRN },
              { s: '탑 여섯', cast: '작렬', by: HB, mv: { T1: P(330, 56), D3: P(270, 56), D1: P(210, 56), T2: P(30, 56), D4: P(90, 56), D2: P(150, 56), H1: [-18, 8], H2: [18, 8] }, face: 0, mk: [] },
              { s: '구애', cast: '구애', by: HB, mv: { T1: P(330, 64), D3: P(270, 64), D1: P(210, 64), T2: P(30, 64), D4: P(90, 64), D2: P(150, 64), H1: P(240, 66), H2: P(120, 66) }, face: 0 }
            ],
            roles: RL(), sw: { 2: '다섯과 셋으로 갈리면 셋 쪽 누군가의 하트가 두 칸 참.' },
            kp: ['넷씩 정확히', '탑 하나 = 한 명'] },

          { h: '페로몬 경보 두 번째: 나를 노리는 직선 → 돌면서 유도 → 독성 빗방울', en: 'Alarm Pheromones 2 + Drop of Venom', cast: '페로몬 경보',
            d: [...D0(), ...BEEU([90, 135, 180, 225], 1, 4), ...[[90, Q1], [135, Q1]].map(([a, q]) => BQ(BEE(a), RAY(BEE(a), q), 40, 2, 'warn', 2)), ...[[90, Q1], [135, Q1]].map(([a, q]) => BQ(BEE(a), RAY(BEE(a), q), 40, 3, 'bad')), ...[[180, Q2], [225, Q2]].map(([a, q]) => BQ(BEE(a), RAY(BEE(a), q), 40, 3, 'warn', 3)), ...[[180, Q2], [225, Q2]].map(([a, q]) => BQ(BEE(a), RAY(BEE(a), q), 40, 4, 'bad')), ON('H1', STK.H1, 30, 5, 'buf', 5, { c: GRN })],
            cap: '이번 꿀벌은 아무 곳에나 나타나 사람을 노림(폭 8m 직선) → 다 같이 가장자리 안쪽을 따라 한 방향으로 돌면 직선이 지나온 자리에 깔림 → 그 사이 독성 빗방울 저장 → 끝에 여덟이 모여 쉐어 · 이 뒤로 러블리한 인사부터 되풀이',
            start: 0,
            steps: [
              '[페로몬 경보] 무대 밖 여기저기에 꿀벌이 나타남(예시): 모두 남쪽에 모여 섬 · 보스는 독성 빗방울을 저장.',
              '[기술 전조] 초록 화살표가 우리를 가리키고 직선이 예고됨: 시계 방향으로 돌 준비.',
              '[맹목적인 사랑] 서쪽으로 옮기는 동안 남쪽에 직선이 깔림: 다음 화살표도 지금 자리를 가리킴.',
              '[맹목적인 사랑] 북쪽으로 계속 돎: 직선은 늘 지나온 자리에 깔림.',
              '[독성 빗방울] 벌이 끝나면 저장해 둔 쉐어: 보스 남쪽 발밑에 모여 나눠 맞음.'
            ],
            seq: [
              { s: '벌 등장', cast: '페로몬 경보', by: HB, mv: CLU(Q1), face: 0, mk: [] },
              { s: '화살표', cast: '맹목적인 사랑', by: BE, face: 0 },
              { s: '서쪽으로', cast: '맹목적인 사랑', by: BE, mv: CLU(Q2), face: 0 },
              { s: '북쪽으로', cast: '맹목적인 사랑', by: BE, mv: CLU(Q3), face: 0 },
              { s: '쉐어', cast: '독성 빗방울', by: HB, mv: STK, face: 0, mk: ['H1'], mkc: GRN }
            ],
            roles: RL(), sw: { 1: '한 사람만 반대로 돌면 그 직선이 모두를 덮침 → 도는 방향을 미리 맞춤.' },
            kp: ['같은 방향으로 돌기', '빗방울 기억'] }
        ] }
    ])),
    GL: [
      ['허니 회오리 · 허니 폭발', '어디로?', '회오리 = 발밑 · 폭발 = 옆.'],
      ['독성 비 · 독성 빗방울', '어떻게 달라?', '비 = 흩어지기 · 빗방울 = 모이기.'],
      ['하트', '몇 칸까지?', '두 칸까지 · 세 칸이면 매료.'],
      ['애통', '어떤 원부터?', '작은 원이 먼저 터짐.'],
      ['페로몬 경보', '어디서 기다려?', '첫 벌 바로 옆 → 첫 줄 자리.']
    ],
    EV: [
      ['ar2n0', 11, '러블리한 인사', 'aoe', null, 0, 2],
      ['ar2n0', 41, '허니 돌풍', 'tb', 'T1', 3, 2],
      ['ar2n0', 53, '러블리한 인사', 'aoe', null, null, 0],
      ['ar2n1', 70, '허니 B. 라이브', 'aoe', null, 0, 1],
      ['ar2n1', 88, '상심', 'aoe', null, 0, 3],
      ['ar2n1', 172, '허니 B. 피날레', 'aoe', null, 2, 8],
      ['ar2n1', 181, '허니 돌풍', 'tb', 'T1', null, 0],
      ['ar2n2', 213, '독성 비', 'aoe', null, 0, 5],
      ['ar2n2', 240, '독성 빗방울', 'stack', null, 1, 5],
      ['ar2n3', 293, '러블리한 인사', 'aoe', null, null, 0],
      ['ar2n4', 310, '허니 B. 라이브', 'aoe', null, 0, 1],
      ['ar2n4', 323, '가슴앓이', 'stack', null, 0, 3],
      ['ar2n4', 388, '허니 B. 피날레', 'aoe', null, null, 0],
      ['ar2n4', 397, '허니 돌풍', 'tb', 'T1', null, 0],
      ['ar2n4', 491, '러블리한 인사', 'aoe', null, null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '라이트헤비급 2(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 987 아르카디아 선수권: 라이트헤비급 2 · 허니 B. 러블리(BNpcName 12685) · 러블리 꿀벌(13063) · 러블리 하트(13064) · 독 덩어리(13065) · 러블리한 인사(9164) · 허니 회오리(9166 · 916C · 9B3A · 9B3C 도넛 안쪽 7m) · 허니 폭발(9165 · 916B · 9B39 · 9B3B 폭 14m) · 허니 돌풍(9168 30도) · 독성 비(9169 · 916F 6m) · 독성 빗방울(916A · 9170 6m) · 파열(916E 8m) · 허니 B. 라이브(9172 · 9A7E) · 러브 미 텐더(9174) · 상심(917A 6m) · 작렬(9178 4m) · 구애(9A6A · 9AC1 10m) · 애통(9175 4m · 9176 6m · 9177 10m) · 손키스(9173 120도) · 가슴앓이(9B8D 6m) · 허니 B. 피날레(917B) · 페로몬 경보(917D) · 맹목적인 사랑(9A65 · 9A66 폭 8m).'
      + ' 자료: 영문 위키(설명 · 순서) · 공개 타임라인(cactbot r2n) · 공개 모듈(M02N: 도넛 안쪽 7m · 부채꼴 각도 · 쉐어 인원) · 일본 공략 글(작은 원 2초 · 중간 3초 · 큰 원 4초 · 첫 벌 옆 → 첫 줄 자리).'
      + ' 확인 못 함: 독 덩어리가 놓이는 자리(그림은 영웅과 같은 자리) · 탑 · 애통 · 하트 · 꿀벌이 나타나는 정확한 자리와 순서(그림은 예시) · 가슴앓이 자리를 정한 한국 글(일반은 정해진 자리 없음) · 징 자리는 예시.'
      + ' 엔진 바람: 머리 위 하트 칸(몇 칸 찼는지) 표시 · 창 그림 전조.'
  });

  /* =========================== 영웅 =========================== */
  const PR = [['T1', 'D3'], ['H2', 'D4'], ['T2', 'D2'], ['H1', 'D1']]; // 북서 · 북동 · 남동 · 남서 짝
  const PRC = GO(R8, [SKY, ORA, SKY, SKY, ORA, ORA, ORA, ORA]);
  // 둘씩 쉐어 원 넷 (자리 넷 · 장면)
  const PZ = (L, sq, c = GRN) => L.map(p => ZC(p, 30, sq, 'buf', sq, { c }));
  // 사랑의 연격 세 동작: ① 도넛 + 십자 부채꼴 ② 십자(폭 14m) ③ 7m 원 + 대각 부채꼴
  const SA = (sq, k, gq) => [TW(sq, k, gq), ...[0, 90, 180, 270].map(a => CN(C0, a, 45, sq, k, gq))];
  const SB = (sq, k, gq) => [BL(sq, k, gq), BQ([-130, 0], [130, 0], 70, sq, k, gq)];
  const SC = (sq, k, gq) => [ZC(C0, 35, sq, k, gq), ...[45, 135, 225, 315].map(a => CN(C0, a, 45, sq, k, gq))];
  const CA = DIAP(18, 28), CB = DIAP(66, 80), CC = QUAD(46, 60);
  // 개막 탑: 안쪽 = 근접 · 바깥 = 원거리 (예시 자리)
  const TI = { T1: P(330, 34), D1: P(210, 34), T2: P(30, 34), D2: P(150, 34) }, TO = { H1: P(265, 74), D3: P(310, 74), H2: P(95, 74), D4: P(50, 74) };
  // 구애 뒤 하트: 가운데에서 세 갈래로 돌며 나감 + 바깥에서 들어옴
  const HS3 = [0, 120, 240].flatMap(a => [[P(a, 16), P(a + 40, 93)], [P(a - 25, 12), P(a + 15, 70)]]).concat([[P(75, 93), P(255, 30)], [P(200, 93), P(20, 30)]]);
  const LSP = GO(R8, [P(332, 78), P(92, 78), P(278, 78), P(108, 78), P(262, 78), P(212, 78), P(320, 86), P(222, 86)]);
  const LST = GO(R8, [P(262, 62), P(332, 78), P(320, 88), P(90, 78), P(272, 76), P(268, 50), P(212, 82), P(100, 88)]); // T1 · T2 · D1 · D2 자리는 아래에서 덮어씀
  // 페로몬 2: 벌 넷이 # 모양 직선(폭 10m)
  const ROT = (p, a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [r1(p[0] * c - p[1] * s), r1(p[0] * s + p[1] * c)]; };
  const BOX = (a, sq, k, gq, o) => [[[-50, -112], [-50, 112]], [[50, 112], [50, -112]], [[-112, 50], [112, 50]], [[112, -50], [-112, -50]]].map(([p, q]) => BQ(ROT(p, a), ROT(q, a), 50, sq, k, gq, o));
  const BXU = (a, sq, gq, n) => [[-50, -112], [50, 112], [-112, 50], [112, -50]].map((p, i) => ({ b: NM(BE, n + i), xy: ROT(p, a), r: 6, c: BEC, sq, gq, nl: i ? 1 : 0, out: 'fade', look: C0 }));
  const INN = GO(R8, [P(0, 18), P(60, 18), P(300, 18), P(120, 18), P(240, 18), P(150, 18), P(330, 20), P(30, 20)]);
  const PUD = (r, a, sq) => [ON(r, P(a, 90), 30, sq, 'bad', sq, { ok: [r], c: PUR }), ...(sq < 5 ? [ZC(P(a, 90), 30, sq + 1, 'bad', 99, { c: '#7a3ab0', clip: 1 })] : [])];
  // 앙코르: 대각 끝 · 십자 끝에서 폭발(14m) + 탑 넷
  const T4E = { T1: [-55, -22], H1: [-55, 22], H2: [55, -22], T2: [55, 22] }, T4N = { D3: [-22, -55], D4: [22, -55], D1: [-22, 55], D2: [22, 55] };
  const MIDT = { T1: [-13, -9], H1: [-13, 9], H2: [13, -9], T2: [13, 9] }, MIDD = { D3: [-9, -13], D4: [9, -13], D1: [-9, 13], D2: [9, 13] };
  const BIG = (L, d, sq) => L.map(r => ON(r, CLK(d)[r], 70, sq, 'bad', sq, { ok: L, c: '#c04a90', clip: 1 }));
  // 페로몬 1: 북쪽 → 시계 방향으로 함께 도는 자리
  const N1 = P(0, 74), N2 = P(48, 70), N3 = P(100, 70), N4 = P(155, 70);
  const BR2 = (a, q, sq, k, gq) => BQ(BEE(a), RAY(BEE(a), q), 40, sq, k, gq);
  // 절정: 0개 조(남쪽에서 유도) · 1개 조(북쪽)
  const G0 = ['T2', 'H2', 'D2', 'D4'], G1 = ['T1', 'H1', 'D1', 'D3'], SQ4 = [[0, 0], [-9, 7], [9, 7], [0, 14]];
  const G0P = a => GO(G0, SQ4.map(o => { const p = P(a, 66); return [r1(p[0] + o[0]), r1(p[1] + o[1] - 7)]; })), G1P = a => GO(G1, SQ4.map(o => { const p = P(a, 66); return [r1(p[0] + o[0]), r1(p[1] + o[1] - 7)]; }));
  const PUDS = (a, sq, k, gq, dl) => [ZC(P(a, 66), 30, sq, k, gq, dl ? { clip: 1, dl } : { clip: 1 })];
  // 벌침: 네모의 북쪽 · 남쪽 모서리 / 흑심: 짝마다 보스 밑에서 만나는 자리
  const BSTP = { H1: [0, -30], T1: [-7, -24], T2: [7, -24], H2: [0, -19], D1: [0, 30], D2: [7, 24], D3: [-7, 24], D4: [0, 19] };
  const RHN = [315, 45, 135, 225].map(a => [P(a - 14, 18), P(a + 14, 18)]);

  H.add({
    key: 'arls2', raid: '아르카디아 선수권: 라이트헤비급(영웅) 2', en: ['aac light-heavyweight m2 (savage)', 'm2s', 'r2s'], names: ['아르카디아 선수권: 라이트헤비급(영웅) 2', '라이트헤비급 영웅 2층'], lv: 100,
    BC: { [HB]: HBC, [BE]: BEC, [HT]: HTC, [PO]: POC },
    ov: { title: '한눈에 보는 라이트헤비급(영웅) 2', one: '허니 B. 러블리. 라이브 세 번 동안 머리 위 하트를 네 칸 채우지 않는 레이드',
      lines: ['**회오리** = 발밑 → 대각 · **폭발** = 옆 → 가운데', '**독성 비 · 사랑비** = 흩어지기 · **빗방울 · 방울** = 둘씩', '**하트 네 칸** = 매료 · 보스 회복과 강화', '**흑심** = 6초 남으면 보스 밑에서 짝과 만나기'],
      wipe: '하트 네 칸 · 가장자리 전기 · α · β 중화 실패 · 10:09 격노',
      text: '반지름 20m 둥근 무대 · 가장자리는 전기. 독을 저장한 채 회오리 · 폭발을 피하고 산개나 둘씩 쉐어 → 라이브 개막(탑으로 하트 맞추기) → 페로몬 경보(벌 직선 열여섯) → 라이브 절정(하트 0개 조 · 1개 조) → 페로몬 경보 두 번째(네모 직선 + 독 웅덩이) → 라이브 앙코르(폭발 뒤 탑) → 흑심(α · β 중화 네 번) → 격노.',
      flow: [['기본', '회오리 · 폭발 + 독', '피한 뒤 산개 · 둘씩', HBC], ['개막', '탑 열하나', '하트 2~3개로 맞추기', PNK], ['벌', '페로몬 경보', '함께 돌기 · 네모 안', '#c8a020'], ['절정 · 앙코르', '조를 나눠 처리', '하트 수 · 남은 시간', PUR], ['마지막', '흑심 · 격노', '6초에 짝과 만나기', TBC]] },
    PH: LINK(FIX([
      { id: 'ar2s0', name: '준비 · 독', color: HBC,
        wake: '독은 이름만 보여 주고 회오리 · 폭발 뒤에 터짐. 이 묶음이 끝까지 여섯 번 더 나옴.',
        cards: [
          { h: '준비 · 추천 징 · 여덟 방향 · 2인 짝 → 러블리한 인사', en: 'Waymarks · Positions · Call Me Honey', cast: '러블리한 인사',
            d: [...D0(), ...PZ([315, 45, 135, 225].map(a => P(a, 54)), 3)],
            cap: '추천 징(예시): A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각 · 십자 = 탱커 · 힐러(T1 북 · H2 동 · T2 남 · H1 서) · 대각 = 딜러 · 2인 짝 = 북서 T1 · D3 / 북동 H2 · D4 / 남동 T2 · D2 / 남서 H1 · D1',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북서부터 시계 방향 대각(예시): 보스 둘레로 모임.',
              '[자리 정하기] 여덟 방향: 십자는 탱커와 힐러 · 대각은 딜러.',
              '[자리 정하기] 2인 짝: 대각마다 십자 한 명과 대각 한 명이 한 짝.',
              '[러블리한 인사] 피할 수 없는 전체 피해: 경감 · 광역 치유.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(HB), face: 'T1' },
              { s: '여덟 방향', mv: CLK(54), face: 0, mk: [] },
              { s: '짝', mv: DIAP(44, 62), face: 0, mk: R8, mkc: PRC },
              { s: '전체', cast: '러블리한 인사', by: HB, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: [['북 · 북서 짝', ''], ['남 · 남동 짝', ''], ['서 · 남서 짝', '광역 치유'], ['동 · 북동 짝', '광역 치유'], ['남서', ''], ['남동', ''], ['북서', ''], ['북동', '']],
            kp: ['십자 = 탱 · 힐', '대각 = 딜러'] },

          { h: '허니 회오리 뒤: 발밑 → 대각 넷 (독성 빗방울 = 둘씩)', en: 'Drop of Venom + Tempting Twist', cast: '독성 빗방울',
            d: [...D0(), TW(2, 'warn'), TW(3, 'bad'), ...BLOB(BT, 3, 4), ...POP(BT, 4, 'bad'), ...PZ(PTW, 5)],
            cap: '허니 회오리 = 보스 발밑 반지름 7m 만 안전 → 십자와 가운데의 독 덩어리가 반지름 8m 로 터져 대각 네 곳만 남음 → 독성 빗방울 = 둘씩 쉐어(반지름 6m) · 독성 비였다면 같은 대각에서 둘이 벌어져 산개',
            start: 0,
            steps: [
              '[독성 빗방울] 보스가 독침에 독을 바름: 「빗방울 = 둘씩」으로 기억.',
              '[기술 전조] 창 그림이 보스 둘레를 돎 = 허니 회오리: 보스 발밑에서 자기 짝의 대각 쪽에 섬.',
              '[허니 회오리] 반지름 7m 바깥이 터지고 독 덩어리 일곱이 나타남: 발밑이 이제 위험.',
              '[파열] 독 덩어리가 터짐: 짝의 대각 바깥쪽 끝으로 나감.',
              '[독성 빗방울] 짝끼리 둘씩 쉐어: 같은 대각에 겹쳐 서서 나눠 맞음.'
            ],
            seq: [
              { s: '저장', cast: '독성 빗방울', by: HB, mv: HOME, face: 'T1', mk: [] },
              { s: '창 고리', cast: '허니 회오리', by: HB, mv: DIAP(18, 28), face: 0 },
              { s: '도넛', cast: '허니 회오리', by: HB, face: 0 },
              { s: '대각으로', cast: '파열', by: PO, mv: TWP, face: 0 },
              { s: '둘씩', cast: '독성 빗방울', by: HB, face: 0, mk: R8, mkc: PRC }
            ],
            roles: RL(), sw: { 3: '도넛이 터진 것을 보고 바로 나감 → 처음부터 대각 쪽에 서 있으면 곧은 길.' },
            kp: ['회오리 = 발밑 → 대각', '빗방울 = 둘씩'] },

          { h: '허니 회오리 뒤: 독성 비 = 대각마다 둘이 벌어져 산개', en: 'Splash of Venom + Tempting Twist', cast: '독성 비',
            d: [...D0(), TW(2, 'warn'), TW(3, 'bad'), ...BLOB(BT, 3, 4), ...POP(BT, 4, 'bad'), ...SPZ(TWS, 30, 5, POC)],
            cap: '독성 비 = 저마다 반지름 6m 원 → 대각 바깥쪽에서 짝 둘이 벽을 따라 양옆으로 벌어짐 · 파열과 거의 동시에 터짐 · 남의 원에 들어가면 독 저항이 떨어져 둘 다 위험',
            start: 0,
            steps: [
              '[독성 비] 보스가 독침에 독을 바름: 「비 = 흩어지기」로 기억.',
              '[기술 전조] 창 그림이 보스 둘레를 돎 = 허니 회오리: 보스 발밑으로.',
              '[허니 회오리] 반지름 7m 바깥이 터지고 독 덩어리 일곱이 나타남: 대각으로 나갈 준비.',
              '[파열] 독 덩어리가 터짐: 대각 바깥쪽에서 짝과 양옆으로 벌어짐.',
              '[독성 비] 파열과 거의 동시에 저마다 반지름 6m 원: 짝과 6m 넘게 떨어져 서로의 원에 들지 않음.'
            ],
            seq: [
              { s: '저장', cast: '독성 비', by: HB, mv: HOME, face: 'T1', mk: [] },
              { s: '창 고리', cast: '허니 회오리', by: HB, mv: DIAP(18, 28), face: 0 },
              { s: '도넛', cast: '허니 회오리', by: HB, face: 0 },
              { s: '벌어지기', cast: '파열', by: PO, mv: TWS, face: 0 },
              { s: '산개', cast: '독성 비', by: HB, face: 0, mk: R8, mkc: PUR }
            ],
            roles: RL(), sw: { 3: '십자 담당은 자기 십자 쪽 · 딜러는 대각 쪽으로 벌어지면 서로 엇갈리지 않음.' },
            kp: ['비 = 흩어지기', '짝끼리 양옆으로'] },

          { h: '허니 폭발 뒤: 옆 → 가운데 세로줄 (둘씩)', en: 'Drop of Venom + Honey Beeline', cast: '독성 빗방울',
            d: [...D0(), BL(2, 'warn'), BL(3, 'bad'), ...BLOB(BB, 3, 4), ...POP(BB, 4, 'bad'), ...PZ(PBL, 5)],
            cap: '허니 폭발 = 보스 앞뒤 폭 14m 직선 → 양옆의 독 덩어리가 반지름 8m 로 터져 가운데 세로줄만 남음 → 보스 옆 근접 공격이 닿는 끝에서 기다렸다가 안쪽으로 → 둘씩 쉐어',
            start: 0,
            steps: [
              '[독성 빗방울] 보스가 독침에 독을 바름: 「빗방울 = 둘씩」으로 기억.',
              '[기술 전조] 창 그림이 앞뒤로 줄지어 섬 = 허니 폭발: 보스 옆 근접 공격이 닿는 끝으로.',
              '[허니 폭발] 앞뒤 직선이 터지고 양옆에 독 덩어리가 나타남: 가운데로 들어갈 준비.',
              '[파열] 독 덩어리가 터짐: 가운데 세로줄에서 짝과 모임.',
              '[독성 빗방울] 짝끼리 둘씩 쉐어: 북서 · 북동 · 남서 · 남동 네 곳에서 나눠 맞음.'
            ],
            seq: [
              { s: '저장', cast: '독성 빗방울', by: HB, mv: HOME, face: 'T1', mk: [] },
              { s: '창 줄', cast: '허니 폭발', by: HB, mv: SIDEW, face: 0 },
              { s: '직선', cast: '허니 폭발', by: HB, face: 0 },
              { s: '가운데로', cast: '파열', by: PO, mv: BLP, face: 0 },
              { s: '둘씩', cast: '독성 빗방울', by: HB, face: 0, mk: R8, mkc: PRC }
            ],
            roles: RL(), sw: { 3: '직선이 터지는 모습을 보고 들어감 → 먼저 들어가면 직선에 맞음.' },
            kp: ['폭발 = 옆 → 가운데', '빗방울 = 둘씩'] },

          { h: '허니 폭발 뒤: 독성 비 = 가운데 두 줄로 산개', en: 'Splash of Venom + Honey Beeline', cast: '독성 비',
            d: [...D0(), BL(2, 'warn'), BL(3, 'bad'), ...BLOB(BB, 3, 4), ...POP(BB, 4, 'bad'), ...SPZ(BLS, 30, 5, POC)],
            cap: '독성 비 + 허니 폭발 = 가운데 세로줄에서 두 줄 네 칸으로 산개 · 북쪽부터 D3 D4 / T1 H2 / H1 T2 / D1 D2 (예시) · 근접은 보스 가까이 · 원거리는 끝 쪽',
            start: 0,
            steps: [
              '[독성 비] 보스가 독침에 독을 바름: 「비 = 흩어지기」로 기억.',
              '[기술 전조] 창 그림이 앞뒤로 줄지어 섬 = 허니 폭발: 보스 옆으로.',
              '[허니 폭발] 앞뒤 직선이 터지고 양옆에 독 덩어리가 나타남: 자기 칸을 떠올림.',
              '[파열] 독 덩어리가 터짐: 가운데 세로줄에서 북쪽부터 D3 D4 / T1 H2 / H1 T2 / D1 D2(예시).',
              '[독성 비] 파열과 거의 동시에 저마다 반지름 6m 원: 두 줄 네 칸에 떨어져 서서 서로의 원에 들지 않음.'
            ],
            seq: [
              { s: '저장', cast: '독성 비', by: HB, mv: HOME, face: 'T1', mk: [] },
              { s: '창 줄', cast: '허니 폭발', by: HB, mv: SIDEW, face: 0 },
              { s: '직선', cast: '허니 폭발', by: HB, face: 0 },
              { s: '두 줄로', cast: '파열', by: PO, mv: BLS, face: 0 },
              { s: '산개', cast: '독성 비', by: HB, face: 0, mk: R8, mkc: PUR }
            ],
            roles: RL(), sw: { 4: '파열을 보고 나서 벌어지면 늦음 → 처음부터 자기 칸으로 바로 들어감.' },
            kp: ['비 = 두 줄 네 칸'] },

          { h: '탱커 기술 둘: 살인 참격 = 갈라서기 · 살인 벌침 = 둘이 함께', en: 'Stinging Slash · Killer Sting', cast: '살인 참격',
            d: [...D0(), CN(C0, 315, 90, 2, 'bad', 2, { ok: ['T1'], c: '#e05a40' }), CN(C0, 45, 90, 2, 'bad', 2, { ok: ['T2'], c: '#e05a40' }), ON('T1', [-5, -34], 30, 4, 'buf', 4, { ok: ['T1', 'T2'], c: ORA })],
            cap: '살인 참격 = 적개심 1 · 2위를 향한 90도 부채꼴 둘 → 북서 · 북동으로 갈라섬 · 살인 벌침 = 적개심 1위에게 반지름 6m 쉐어 → 두 탱커가 겹쳐서 받음 · 둘 중 하나만 나오고 나머지는 늘 남쪽',
            start: 0,
            steps: [
              '[살인 참격] 두 탱커에게 표식: T1은 북서 · T2는 북동으로 갈라섬 · 나머지는 남쪽.',
              '[살인 참격] 두 탱커 쪽으로 90도 부채꼴: 방어 기술을 켜고 한 명씩 받음.',
              '[살인 벌침] 이름이 벌침이면 북쪽에서 두 탱커가 겹쳐 섬: 나머지는 그대로 남쪽.',
              '[살인 벌침] 반지름 6m 쉐어: 두 탱커가 나눠 맞음.'
            ],
            seq: [
              { s: '참격 표식', cast: '살인 참격', by: HB, mv: S(HOME, { T1: P(315, 34), T2: P(45, 34) }), face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '부채꼴 둘', cast: '살인 참격', by: HB, face: 0, mk: ['T1', 'T2'], mkc: TBC },
              { s: '벌침 표식', cast: '살인 벌침', by: HB, mv: { T1: [-5, -34], T2: [7, -34] }, face: 0, mk: ['T1'], mkc: TBC },
              { s: '둘이 쉐어', cast: '살인 벌침', by: HB, face: 0, mk: ['T1'], mkc: TBC }
            ],
            roles: [['북서 · 겹치기', '방어 기술'], ['북동 · 겹치기', '방어 기술'], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', ''], ['남쪽', '']],
            kp: ['참격 = 갈라서기', '벌침 = 겹치기'] }
        ] },

      { id: 'ar2s1', name: '개막', color: PNK,
        wake: '첫 라이브. 하트 0 · 1 · 2개로 시작해 탑을 밟아 모두 2개 이상으로 맞춤. 네 칸이 차면 매료.',
        cards: [
          { h: '허니 B. 라이브: 개막 → 사랑의 연격: 외측', en: 'Honey B. Live: 1st Beat · Centerstage Combo', cast: '허니 B. 라이브: 개막',
            d: [...D0(), ...SA(2, 'warn'), ...SA(3, 'bad'), ...SB(4, 'bad'), ...SC(5, 'bad')],
            cap: '개막 = 전체 피해 + 하트 0~2개로 시작(여덟 명 합계 8개) · 사랑의 연격: 외측 = 도넛 · 십자 부채꼴 → 폭 14m 십자 → 반지름 7m 원 · 대각 부채꼴 → 대각 안 → 대각 밖 → 십자 밖 순서로 안전',
            start: 0,
            steps: [
              '[허니 B. 라이브: 개막] 전체 피해: 머리 위 하트가 0 · 1 · 2개 중 하나로 시작 → 자기 수를 확인.',
              '[사랑의 연격: 외측] 보스에서 빛줄기 넷이 동서남북으로 나옴: 보스 발밑의 대각 쪽으로.',
              '[참격] 도넛과 십자 부채꼴이 터짐: 대각 발밑에서 무사 → 바로 바깥으로 나갈 준비.',
              '[참격] 폭 14m 십자가 터짐: 같은 대각의 바깥쪽에서 무사.',
              '[참격] 발밑 원과 대각 부채꼴이 터짐: 옆 십자로 한 칸 돌아 근접 공격이 닿는 끝에 섬.'
            ],
            seq: [
              { s: '개막', cast: '허니 B. 라이브: 개막', by: HB, mv: HOME, face: 'T1', tint: { c: '#ff8ac0', a: 0.2 }, mk: [] },
              { s: '빛줄기 십자', cast: '사랑의 연격: 외측', by: HB, mv: CA, face: 0 },
              { s: '대각 안', cast: '참격', by: HB, face: 0 },
              { s: '대각 밖', cast: '참격', by: HB, mv: CB, face: 0 },
              { s: '십자 밖', cast: '참격', by: HB, mv: CC, face: 0 }
            ],
            roles: RL(), sw: { 3: '한 자리에서 시작해 밖으로 → 옆으로, 짧게 세 번만 움직임.' },
            kp: ['외측 = 대각 안부터', '대각 안 → 대각 밖 → 십자'] },

          { h: '러브 미 텐더: 탑 열하나로 하트 맞추기', en: 'Love Me Tender · Fracture ×11', cast: '러브 미 텐더',
            d: [...D0(), ...[TI.T1, TI.D1, TO.H1, TO.D3].flatMap(p => TOWER(p, 1, 2)), ...[TI.T2, TI.D2].flatMap(p => TOWER(p, 2, 3)), ...[TI.T1, TI.D1].flatMap(p => TOWER(p, 3, 3)), ...TOWER(TO.H2, 3, 4), ...[TO.H1, TO.D3].flatMap(p => TOWER(p, 4, 4))],
            cap: '탑(반지름 4m)이 열하나 차례로 생김 · 하나에 한 명 · 밟으면 하트 한 칸 → 안쪽 탑 = 근접 · 바깥 탑 = 원거리 · 하트가 적은 사람 먼저 → 끝나면 2개 다섯 명 · 3개 세 명 · 빈 탑 = 전체 폭발 + 모두 한 칸 · 자리와 하트 수는 예시',
            start: 0,
            steps: [
              '[러브 미 텐더] 탑이 차례로 나타남(예시): 하트 0 · 1개인 사람부터 가까운 탑으로 · 안쪽은 근접 · 바깥은 원거리.',
              '[작렬] 처음 넷을 T1 · D1 · H1 · D3가 밟음(예시): 밟은 사람은 하트가 한 칸 참.',
              '[작렬] 다음 넷은 모두 안쪽(예시): 근접 넷이 하나씩 밟아 하트 2개를 맞춤.',
              '[작렬] 마지막 셋은 바깥(예시): 원거리 셋이 3개까지 맡음.',
              '[기술 대비] 하트 2개 다섯 명 · 3개 세 명: 2개인 사람은 다음 쉐어 담당 → 자기 수를 다시 확인.'
            ],
            seq: [
              { s: '탑 등장', cast: '러브 미 텐더', by: HB, mv: { T1: P(330, 20), D1: P(210, 20), T2: P(30, 20), D2: P(150, 20), H1: P(265, 58), D3: P(310, 58), H2: P(95, 58), D4: P(50, 58) }, face: 0, mk: [] },
              { s: '처음 넷', cast: '작렬', by: HB, mv: { T1: TI.T1, D1: TI.D1, H1: TO.H1, D3: TO.D3 }, face: 0, mk: ['T1', 'D1', 'H1', 'D3'], mkc: PNK },
              { s: '안쪽 넷', cast: '작렬', by: HB, mv: { T2: TI.T2, D2: TI.D2 }, face: 0, mk: ['T1', 'D1', 'T2', 'D2'], mkc: PNK },
              { s: '바깥 셋', cast: '작렬', by: HB, mv: { H2: TO.H2 }, face: 0, mk: ['H1', 'D3', 'H2'], mkc: PNK },
              { s: '수 확인', mv: S(GO(['T1', 'T2', 'D1', 'D2'], [P(330, 20), P(30, 20), P(210, 20), P(150, 20)])), face: 0, mk: ['T1', 'T2', 'D1', 'D2', 'D4'], mkc: GRN }
            ],
            roles: RL(), sw: { 0: '하트가 3개면 더는 밟지 않음 → 네 칸이 차면 매료돼 보스가 회복하고 강해짐.' },
            kp: ['안쪽 = 근접 · 바깥 = 원거리', '3개면 멈춤'] },

          { h: '구애 → 떠다니는 하트 → 가슴앓이 = 하트 2개 넷', en: 'Loveseeker · Heartsick', cast: '구애',
            d: [...D0(), ZC(C0, 50, 1, 'warn'), ZC(C0, 50, 2, 'bad'), ...HRT(HS3, 2, 4), ON('T1', P(180, 64), 30, 4, 'buf', 4, { c: GRN, ok: ['T1', 'T2', 'D1', 'D2'] })],
            cap: '구애 = 보스 중심 반지름 10m → 하트가 가운데에서 세 갈래로 돌며 나가고 바깥에서도 들어옴 → 하트 2개인 한 명에게 쉐어(가슴앓이 · 반지름 6m · 하트 넷을 나눔) → 2개인 넷만 모이고 3개인 사람은 비켜섬 · 자리는 예시',
            start: 0,
            steps: [
              '[구애] 보스 중심 반지름 10m 예고: 바깥으로 물러남.',
              '[구애] 발밑이 터지고 하트가 세 갈래로 돌며 퍼짐: 갈래 사이에 서서 같은 방향으로 조금씩 따라 돎.',
              '[러브 미 텐더] 하트 2개인 T1에게 쉐어 표식(예시): 2개인 T1 · T2 · D1 · D2가 남쪽으로 모임 · 나머지 넷은 비켜섬.',
              '[가슴앓이] 넷이 나눠 맞아 하트가 한 칸씩 참: 이제 일곱 명이 3개 · 한 명이 2개.'
            ],
            seq: [
              { s: '10m 원', cast: '구애', by: HB, mv: LSP, face: 0, mk: [] },
              { s: '하트 갈래', cast: '구애', by: HB, face: 0, bm: HMV(HS3, 0.25) },
              { s: '2개만 모임', cast: '러브 미 텐더', by: HB, mv: { T1: P(180, 64), T2: [14, 72], D1: [-14, 72], D2: [0, 80], H1: P(262, 84), D3: P(290, 88), H2: P(98, 84), D4: P(70, 88) }, face: 0, bm: HMV(HS3, 0.6), mk: ['T1'], mkc: GRN },
              { s: '넷이 쉐어', cast: '가슴앓이', by: HB, face: 0, bm: HMV(HS3, 1), mk: ['T1'], mkc: GRN }
            ],
            roles: RL(), sw: { 2: '하트 3개인 사람이 쉐어에 닿으면 네 칸이 참 → 원에서 확실히 떨어짐.' },
            kp: ['2개 = 모이기', '3개 = 비키기'] },

          { h: '사랑의 연격: 내측 = 거꾸로 → 허니 B. 피날레', en: 'Outerstage Combo · Honey B. Finale', cast: '사랑의 연격: 내측',
            d: [...D0(), ...SC(1, 'warn'), ...SC(2, 'bad'), ...SB(3, 'bad'), ...SA(4, 'bad')],
            cap: '사랑의 연격: 내측 = 외측의 거꾸로: 십자 밖 → 대각 밖 → 대각 안 · 개막에서는 처음과 다른 쪽이 두 번째로 나옴(그림은 두 번째가 내측인 예시) → 피날레 = 전체 피해 + 하트가 모두 사라짐',
            start: 0,
            steps: [
              '[사랑의 연격: 내측] 빛줄기 넷이 대각으로 나옴: 십자에서 근접 공격이 닿는 끝에 섬.',
              '[참격] 발밑 원과 대각 부채꼴이 터짐: 십자 바깥에서 무사.',
              '[참격] 폭 14m 십자가 터짐: 옆 대각의 바깥쪽에서 무사.',
              '[참격] 도넛과 십자 부채꼴이 터짐: 같은 대각의 보스 발밑에서 무사.',
              '[허니 B. 피날레] 강한 전체 피해: 경감 · 광역 치유 · 하트가 모두 사라짐.'
            ],
            seq: [
              { s: '빛줄기 대각', cast: '사랑의 연격: 내측', by: HB, mv: CC, face: 0, mk: [] },
              { s: '십자 밖', cast: '참격', by: HB, face: 0 },
              { s: '대각 밖', cast: '참격', by: HB, mv: CB, face: 0 },
              { s: '대각 안', cast: '참격', by: HB, mv: CA, face: 0 },
              { s: '피날레', cast: '허니 B. 피날레', by: HB, mv: HOME, face: 'T1', tint: FLASH }
            ],
            roles: RL(), sw: { 0: '이름을 못 봤으면 빛줄기만 봄 → 줄이 없는 쪽이 첫 안전지대.' },
            kp: ['내측 = 십자 밖부터', '십자 → 대각 밖 → 대각 안'] }
        ] },

      { id: 'ar2s2', name: '페로몬 1', color: '#c8a020',
        wake: '무대 밖 꿀벌이 우리를 겨눔. 맞으면 크게 밀리고 주는 피해가 줄어듦.',
        cards: [
          { h: '페로몬 경보 1: 북쪽에 모여 함께 시계 방향으로', en: 'Alarm Pheromones 1 · Blinding Love ×16', cast: '페로몬 경보',
            d: [...D0(), ...BEEU([0, 20, 40, 75], 1, 4), ...[[0, N1], [20, N1]].map(([a, q]) => BR2(a, q, 2, 'warn', 2)), ...[[0, N1], [20, N1]].map(([a, q]) => BR2(a, q, 3, 'bad')), ...[[40, N2], [75, N2]].map(([a, q]) => BR2(a, q, 3, 'warn', 3)), ...[[40, N2], [75, N2]].map(([a, q]) => BR2(a, q, 4, 'bad')), ...BEEU([95, 120], 3, 5).map((u, i) => Object.assign(u, { b: BE + '#' + (i + 5), nl: 1 })), ...[[95, N3], [120, N3]].map(([a, q]) => BR2(a, q, 4, 'warn', 4)), ...[[95, N3], [120, N3]].map(([a, q]) => BR2(a, q, 5, 'bad'))],
            cap: '꿀벌이 아무 곳에나 하나씩 나타나 사람을 겨눔(폭 8m 직선 · 모두 열여섯 줄) → 다 같이 북쪽 끝에 모임 → 초록 화살표가 서너 개 뜨면 가장자리를 따라 시계 방향으로 함께 돎 → 맞을 것 같으면 넉백 방지 기술 · 벌 자리는 예시',
            start: 0,
            steps: [
              '[페로몬 경보] 보스를 북쪽으로 끌어 두고 모두 북쪽 끝에 모임: 꿀벌이 무대 밖에 하나씩 나타남(예시).',
              '[기술 전조] 초록 화살표가 서너 개까지 뜰 때까지 기다림: 겨눈 자리에 가는 직선이 예고됨.',
              '[맹목적인 사랑] 시계 방향으로 함께 출발: 직선은 방금까지 있던 북쪽에 깔림.',
              '[맹목적인 사랑] 멈추지 않고 동쪽을 지나감: 직선은 늘 한 박자 뒤 자리에 깔림.',
              '[맹목적인 사랑] 열여섯 줄이 끝날 때까지 한 바퀴를 넘게 돎: 앞이 막히면 안쪽으로 살짝 돌아서 지나감.'
            ],
            seq: [
              { s: '북쪽 대기', cast: '페로몬 경보', by: HB, mv: CLU(N1), face: 0, bm: { [HB]: [0, -30] }, mk: [] },
              { s: '화살표 넷', cast: '맹목적인 사랑', by: BE, face: 0 },
              { s: '출발', cast: '맹목적인 사랑', by: BE, mv: CLU(N2), face: 90 },
              { s: '동쪽', cast: '맹목적인 사랑', by: BE, mv: CLU(N3), face: 135 },
              { s: '계속', cast: '맹목적인 사랑', by: BE, mv: CLU(N4), face: 180 }
            ],
            roles: [['보스를 북쪽으로', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '너무 빨리 출발하면 직선이 앞쪽에 깔림 → 화살표 수를 세고 한 사람이 출발을 알림.' },
            kp: ['북쪽 대기 → 함께 시계 방향', '위험하면 넉백 방지'] }
        ] },

      { id: 'ar2s3', name: '절정', color: '#e0508a',
        wake: '둘째 라이브. 탱힐 둘 · 딜러 둘은 하트 1개, 나머지 넷은 0개로 시작.',
        cards: [
          { h: '라이브: 절정 → 0개 조 = 장판 다섯 번 유도 + 쉐어 둘', en: 'Honey B. Live: 2nd Beat · Heart-struck ×5 · Heartsick ×2', cast: '허니 B. 라이브: 절정',
            d: [...D0(), ...PUDS(168, 3, 'warn', 3), ...PUDS(168, 4, 'bad'), ...PUDS(190, 4, 'warn', 4, 0.3), ...PUDS(211, 4, 'warn', 4, 0.6), ...PUDS(190, 5, 'bad'), ...PUDS(211, 5, 'bad', 5, 0.35), ...PUDS(232, 5, 'warn', 5, 0.3), ...PUDS(253, 5, 'warn', 5, 0.6), ...PUDS(232, 6, 'bad'), ...PUDS(253, 6, 'bad', 6, 0.35), ON('T2', G0P(294).T2, 30, 7, 'buf', 7, { c: GRN }), ON('D2', G0P(294).D2, 30, 7, 'buf', 7, { c: GRN })],
            cap: '절정 = 전체 피해 + 하트 1개 넷(탱힐 둘 · 딜러 둘) · 0개 넷 → 사랑비(산개) 또는 사랑 방울(둘씩)을 저장 → 0개 조는 남쪽에서 시작해 발밑 원(애통) 다섯 번을 시계 방향으로 유도 → 끝에 탱힐 한 명 · 딜러 한 명에게 쉐어(가슴앓이) → 넷이 겹쳐서 둘 다 맞아 하트 2개 · 1개 조는 북쪽에서 같은 방향으로 비켜 줌 · 하트 배정은 예시',
            start: 0,
            steps: [
              '[허니 B. 라이브: 절정] 전체 피해: 머리 위 하트가 0개인지 1개인지 확인.',
              '[사랑 방울] 보스가 사랑을 저장함(예시: 방울 = 둘씩 · 사랑비 = 흩어지기): 끝까지 기억.',
              '[러브 미 텐더] 하트 수대로 갈라섬: 0개 조(예시 T2 · H2 · D2 · D4)는 남쪽 · 1개 조(T1 · H1 · D1 · D3)는 북쪽.',
              '[애통] 0개 조 발밑에 원이 잇따라 깔림: 시계 방향으로 한 걸음씩 함께 옮김.',
              '[애통] 두 번째 · 세 번째 원: 0개 조는 계속 서쪽으로 · 1개 조는 동쪽으로 비켜 줌.',
              '[애통] 네 번째 · 다섯 번째 원: 0개 조가 서쪽에서 멈추고 바짝 모임.',
              '[가슴앓이] 0개 조 T2 · D2에게 쉐어(예시): 넷이 겹쳐 서서 두 개를 함께 맞고 하트 2개.'
            ],
            seq: [
              { s: '절정', cast: '허니 B. 라이브: 절정', by: HB, mv: HOME, face: 'T1', tint: { c: '#ff8ac0', a: 0.2 }, mk: [] },
              { s: '저장', cast: '사랑 방울', by: HB, face: 'T1', mk: G1, mkc: PNK },
              { s: '남 · 북', cast: '러브 미 텐더', by: HB, mv: S(G0P(168), G1P(0)), face: 0, mk: G0, mkc: GRN },
              { s: '첫 원', cast: '애통', by: HB, mv: S(G0P(210), G1P(28)), face: 0 },
              { s: '둘 · 셋', cast: '애통', by: HB, mv: S(G0P(252), G1P(56)), face: 0 },
              { s: '넷 · 다섯', cast: '애통', by: HB, mv: S(G0P(294), G1P(84)), face: 0 },
              { s: '쉐어 둘', cast: '가슴앓이', by: HB, face: 0, mk: ['T2', 'D2'], mkc: GRN }
            ],
            roles: RL(), sw: { 3: '혼자 뛰면 원이 엉뚱한 곳에 깔림 → 넷이 한 덩어리로 짧게 움직임.', 6: '1개 조가 쉐어에 닿으면 하트가 늘어남 → 반대편에 머무름.' },
            kp: ['0개 = 남쪽에서 유도', '1개 = 북쪽'] },

          { h: '1개 조 = 상심 둘은 밖으로 · 나머지 둘은 탑', en: 'Heartsore · Fracture', cast: '상심',
            d: [...D0(), ON('H1', P(62, 82), 30, 2, 'bad', 2, { ok: ['H1'], c: PNK }), ON('D3', P(118, 82), 30, 2, 'bad', 2, { ok: ['D3'], c: PNK }), ...TOWER([0, -56], 1, 3), ...TOWER([0, 56], 1, 3), TW(4, 'warn'), TW(5, 'bad'), ...BLOB(BT, 5, 6, HT, HTC), ...POP(BT, 6, 'bad'), ...PZ(PTW, 7, PNK)],
            cap: '1개 조 넷 중 둘에게 반지름 6m 표식(상심) → 사람 없는 바깥에서 받음 · 표식 없는 둘은 탑 둘(북 · 남 또는 동 · 서)을 하나씩: 탱커 · 힐러 = 북 또는 서 · 딜러 = 남 또는 동 → 곧바로 회오리 또는 폭발 + 저장해 둔 사랑비 · 사랑 방울 → 여덟 모두 하트 3개 → 피날레 · 배정은 예시',
            start: 0,
            steps: [
              '[러브 미 텐더] H1 · D3에게 원 표식(예시) · 북쪽과 남쪽에 탑: 표식 둘은 동쪽 바깥 · T1과 D1은 탑 앞으로.',
              '[상심] 표식 둘이 바깥에서 터짐: 저마다 하트 한 칸.',
              '[작렬] 북쪽 탑은 T1 · 남쪽 탑은 D1(예시): 하나에 한 명씩 하트 한 칸.',
              '[기술 전조] 보스가 북쪽을 보고 허니 회오리(예시): 모두 보스 발밑, 자기 짝의 대각 쪽으로.',
              '[허니 회오리] 바깥이 터지고 하트 일곱이 나타남: 독 덩어리와 같은 자리.',
              '[파열] 하트가 반지름 8m 로 터짐: 대각 바깥쪽으로 나감.',
              '[사랑 방울] 저장해 둔 둘씩 쉐어(예시): 짝과 겹쳐 맞아 하트 3개 · 사랑비였다면 산개.',
              '[허니 B. 피날레] 강한 전체 피해: 경감 · 광역 치유 · 하트가 모두 사라짐.'
            ],
            seq: [
              { s: '표식 · 탑', cast: '러브 미 텐더', by: HB, mv: { H1: P(62, 82), D3: P(118, 82), T1: [4, -40], D1: [4, 40] }, face: 0, mk: ['H1', 'D3'], mkc: PNK },
              { s: '상심', cast: '상심', by: HB, face: 0, mk: ['H1', 'D3'], mkc: PNK },
              { s: '탑 둘', cast: '작렬', by: HB, mv: { T1: [0, -56], D1: [0, 56] }, face: 0, mk: [] },
              { s: '창 고리', cast: '허니 회오리', by: HB, mv: DIAP(18, 28), face: 0 },
              { s: '도넛', cast: '허니 회오리', by: HB, face: 0 },
              { s: '대각으로', cast: '파열', by: HT, mv: TWP, face: 0 },
              { s: '둘씩', cast: '사랑 방울', by: HB, face: 0, mk: R8, mkc: PRC },
              { s: '피날레', cast: '허니 B. 피날레', by: HB, mv: HOME, face: 'T1', tint: FLASH, mk: [] }
            ],
            roles: RL(), sw: { 0: '탑이 동 · 서면 탱커 · 힐러 = 서쪽 · 딜러 = 동쪽.' },
            kp: ['탱힐 = 북 · 서 탑', '딜러 = 남 · 동 탑'] }
        ] },

      { id: 'ar2s4', name: '페로몬 2', color: '#b89018',
        wake: '벌 넷이 만드는 우물 정자(#) 모양. 가운데 네모와 바깥 네 곳만 안전.',
        cards: [
          { h: '페로몬 경보 2: 가운데 네모 + 독침 찌르기 네 번', en: 'Alarm Pheromones 2 · Poison Sting ×4', cast: '페로몬 경보',
            d: [...D0(), ...BXU(0, 1, 2, 0), ...BOX(0, 1, 'warn', 1), ...BOX(0, 2, 'bad'), ...BXU(30, 2, 3, 4), ...BOX(30, 3, 'bad'), ...BXU(60, 3, 4, 8), ...BOX(60, 4, 'bad'), ...BXU(90, 4, 5, 12), ...BOX(90, 5, 'bad'),
              ...PUD('H1', 0, 2), ...PUD('D1', 180, 2), ...PUD('T1', 300, 3), ...PUD('D4', 120, 3), ...PUD('H2', 330, 4), ...PUD('D2', 150, 4), ...PUD('T2', 270, 5), ...PUD('D3', 90, 5)],
            cap: '벌 넷 = 폭 10m 직선 넷이 우물 정자(#)로 겹침 → 가운데 작은 네모와 바깥 네 곳이 안전 · 매번 한 방향으로 돌아감 → 표식 받은 탱힐 한 명 · 딜러 한 명이 바깥 안전지대에 독 웅덩이를 버리고 돌아옴 · 탱힐 = 북 · 서쪽 · 딜러 = 남 · 동쪽 · 네 번 되풀이 · 순서와 도는 방향은 예시',
            start: 0,
            steps: [
              '[페로몬 경보] 벌 넷의 직선이 우물 정자(#)로 예고됨: 모두 가운데 작은 네모 안 · 첫 독침 대상 H1 · D1(예시)은 바깥 안전지대로.',
              '[독침 찌르기] H1은 북쪽 · D1은 남쪽 끝에 버림: 자리에 독 웅덩이가 남음.',
              '[독침 찌르기] 우물 정자가 시계 방향으로 조금 돌아감(예시): T1은 북서쪽 · D4는 남동쪽 새 안전지대에 버림.',
              '[독침 찌르기] 한 번 더 돌아감: H2는 북쪽 · D2는 남쪽의 웅덩이 옆에 이어서 버림.',
              '[독침 찌르기] 마지막: T2는 서쪽 · D3는 동쪽 끝에 버리고 가운데로 돌아옴.'
            ],
            seq: [
              { s: '네모 예고', cast: '페로몬 경보', by: HB, mv: S(INN, { H1: P(0, 90), D1: P(180, 90) }), face: 0, mk: ['H1', 'D1'], mkc: PUR },
              { s: '1번째', cast: '독침 찌르기', by: HB, face: 0, mk: ['H1', 'D1'], mkc: PUR },
              { s: '2번째', cast: '독침 찌르기', by: HB, mv: { H1: INN.H1, D1: INN.D1, T1: P(300, 90), D4: P(120, 90) }, face: 0, mk: ['T1', 'D4'], mkc: PUR },
              { s: '3번째', cast: '독침 찌르기', by: HB, mv: { T1: INN.T1, D4: INN.D4, H2: P(330, 90), D2: P(150, 90) }, face: 0, mk: ['H2', 'D2'], mkc: PUR },
              { s: '4번째', cast: '독침 찌르기', by: HB, mv: { H2: INN.H2, D2: INN.D2, T2: P(270, 90), D3: P(90, 90) }, face: 0, mk: ['T2', 'D3'], mkc: PUR }
            ],
            roles: [['북 · 서쪽에 버림', ''], ['북 · 서쪽에 버림', ''], ['북 · 서쪽에 버림', ''], ['북 · 서쪽에 버림', ''], ['남 · 동쪽에 버림', ''], ['남 · 동쪽에 버림', ''], ['남 · 동쪽에 버림', ''], ['남 · 동쪽에 버림', '']],
            sw: { 1: '직선이 터진 뒤에 나가고, 버린 뒤에는 바로 돌아옴 → 다음 직선이 길을 막음.' },
            kp: ['가운데 작은 네모', '웅덩이는 바깥 끝에'] },

          { h: '벌침 = 역할별 4인 쉐어 → 살인 벌침 → 저장한 독', en: 'Bee Sting · Killer Sting · stored venom', cast: '벌침',
            d: [...D0(), ...[0, 90, 120, 150, 180, 270, 300, 330].map(a => ZC(P(a, 90), 30, 0, 'bad', 0, { env: 1, gq: 2, c: '#7a3ab0', clip: 1 })), ...BXU(45, 1, 2, 0), ...BOX(45, 1, 'warn', 1), ...BOX(45, 2, 'bad'), ON('H1', [0, -26], 30, 2, 'buf', 2, { c: GRN }), ON('D1', [0, 26], 30, 2, 'buf', 2, { c: ORA }), ON('T1', [-5, -34], 30, 3, 'buf', 3, { ok: ['T1', 'T2'], c: ORA }), BL(4, 'bad'), ...BLOB(BB, 4, 5), ...POP(BB, 5, 'bad'), ...SPZ(BLS, 30, 6, POC)],
            cap: '벌침 = 탱커 · 힐러 넷과 딜러 넷이 따로 쉐어(반지름 6m) → 가운데 네모의 마주 보는 두 모서리로 갈라져 겹치지 않게 → 살인 벌침 또는 살인 참격 → 페로몬 직전에 저장한 독성 비 · 독성 빗방울을 회오리 · 폭발과 함께 처리 · 그림은 폭발 + 독성 비 예시',
            start: 0,
            steps: [
              '[벌침] H1 · D1에게 쉐어 표식(예시): 탱커 · 힐러는 네모의 북쪽 모서리 · 딜러는 남쪽 모서리로 모임.',
              '[벌침] 역할끼리 넷씩 나눠 맞음: 마지막 벌 직선도 함께 터지니 네모 밖으로 나가지 않음.',
              '[살인 벌침] 두 탱커가 겹쳐 받음(예시) · 살인 참격이면 갈라섬: 나머지는 남쪽.',
              '[허니 폭발] 저장한 독이 터질 차례(예시): 보스 옆에서 직선을 피함.',
              '[파열] 독 덩어리가 터짐: 가운데 세로줄로 들어감.',
              '[독성 비] 저마다 반지름 6m 원(예시): 두 줄 네 칸으로 산개 · 빗방울이었다면 둘씩.'
            ],
            seq: [
              { s: '모서리로', cast: '벌침', by: HB, mv: BSTP, face: 0, mk: ['H1', 'D1'], mkc: GRN },
              { s: '넷씩', cast: '벌침', by: HB, face: 0, mk: ['H1', 'D1'], mkc: GRN },
              { s: '탱커 둘', cast: '살인 벌침', by: HB, mv: S(HOME, { T1: [-5, -34], T2: [7, -34] }), face: 0, mk: ['T1'], mkc: TBC },
              { s: '폭발', cast: '허니 폭발', by: HB, mv: SIDEW, face: 0, mk: [] },
              { s: '가운데로', cast: '파열', by: PO, mv: BLS, face: 0 },
              { s: '산개', cast: '독성 비', by: HB, face: 0, mk: R8, mkc: PUR }
            ],
            roles: RL(), sw: { 1: '두 쉐어가 겹치면 관통 저항이 떨어져 위험 → 모서리 끝까지 벌어짐.' },
            kp: ['탱힐 넷 · 딜러 넷', '독은 1분 전에 저장'] }
        ] },

      { id: 'ar2s5', name: '앙코르', color: '#c04a90',
        wake: '셋째 라이브. 하트는 모두 0개, 대신 독 풍선이 탱힐과 딜러 중 한쪽은 26초 · 한쪽은 46초 뒤에 터짐.',
        cards: [
          { h: '라이브: 앙코르 → 연격 → 짧은 조 폭발 → 긴 조 탑', en: 'Honey B. Live: 3rd Beat · Big Burst · Fracture', cast: '허니 B. 라이브: 앙코르',
            d: [...D0(), ...SA(3, 'bad'), ...SB(4, 'bad'), ...SC(5, 'bad'), ...TH.flatMap(r => TOWER(T4E[r], 6, 8)), ...BIG(DP, 92, 7)],
            cap: '앙코르 = 전체 피해 + 독 풍선(26초 · 46초 · 역할별로 같음) → 사랑비 · 사랑 방울 저장 → 사랑의 연격 → 짧은 조는 자기 방향 끝에서 폭발(반지름 14m) · 긴 조는 보스 밑 → 폭발을 본 뒤 긴 조가 탑 넷에 한 명씩 · 그림은 딜러가 26초인 예시',
            start: 0,
            steps: [
              '[허니 B. 라이브: 앙코르] 전체 피해: 자기 독 풍선이 26초인지 46초인지 확인(예시: 딜러 26초 · 탱힐 46초).',
              '[사랑비] 보스가 사랑을 저장함(예시: 사랑비 = 흩어지기): 끝까지 기억.',
              '[사랑의 연격: 외측] 도넛과 십자 부채꼴(예시): 대각 발밑에서 시작.',
              '[참격] 폭 14m 십자: 같은 대각의 바깥쪽으로.',
              '[참격] 발밑 원과 대각 부채꼴: 옆 십자 바깥으로 · 짧은 조는 몇 초 뒤 바로 출발.',
              '[작렬] 탑 넷이 동쪽 · 서쪽에 생김(예시): 짧은 조 딜러는 자기 대각 끝 · 긴 조 탱힐은 보스 밑.',
              '[폭발] 딜러의 독 풍선이 반지름 14m 로 터짐: 탑 자리까지 닿으니 긴 조는 아직 들어가지 않음.',
              '[작렬] 폭발을 본 뒤 탱힐이 자기 짝 방향의 탑으로: 하나에 한 명씩.'
            ],
            seq: [
              { s: '앙코르', cast: '허니 B. 라이브: 앙코르', by: HB, mv: HOME, face: 'T1', tint: { c: '#ff8ac0', a: 0.2 }, mk: [] },
              { s: '저장', cast: '사랑비', by: HB, face: 'T1', mk: DP, mkc: '#c04a90' },
              { s: '대각 안', cast: '사랑의 연격: 외측', by: HB, mv: CA, face: 0 },
              { s: '대각 밖', cast: '참격', by: HB, mv: CB, face: 0 },
              { s: '십자 밖', cast: '참격', by: HB, mv: CC, face: 0 },
              { s: '갈라서기', mv: S(MIDT, DIA(92)), face: 0 },
              { s: '짧은 조 폭발', cast: '폭발', by: HB, face: 0 },
              { s: '긴 조 탑', cast: '작렬', by: HB, mv: S(T4E, DIA(80)), face: 0, mk: [] }
            ],
            roles: RL(), sw: { 5: '탑은 반대 조가 밟음 → 폭발 전에 들어가면 하트가 한 칸 더 참.' },
            kp: ['짧은 조 = 끝', '폭발 보고 탑'] },

          { h: '반대 연격 → 긴 조 폭발 → 짧은 조 탑 → 저장한 사랑', en: 'Outerstage Combo · Big Burst · Fracture · stored love', cast: '사랑의 연격: 내측',
            d: [...D0(), ...SC(1, 'bad'), ...SB(2, 'bad'), ...SA(3, 'bad'), ...DP.flatMap(r => TOWER(T4N[r], 4, 6)), ...BIG(TH, 92, 5), BL(7, 'bad'), ...BLOB(BB, 7, 8, HT, HTC), ...POP(BB, 8, 'bad'), ...SPZ(BLS, 30, 9, PNK)],
            cap: '첫 번째와 반대쪽 연격 → 이번에는 긴 조가 자기 방향 끝에서 폭발 · 짧은 조가 보스 밑에서 기다렸다가 탑 넷(이번엔 북 · 남쪽) → 회오리 또는 폭발 + 저장한 사랑비 · 사랑 방울 → 피날레 · 그림은 내측 · 허니 폭발 · 사랑비 예시',
            start: 0,
            steps: [
              '[사랑의 연격: 내측] 발밑 원과 대각 부채꼴(예시): 십자 바깥에서 시작.',
              '[참격] 폭 14m 십자: 옆 대각의 바깥쪽으로.',
              '[참격] 도넛과 십자 부채꼴: 같은 대각의 보스 발밑으로.',
              '[작렬] 탑 넷이 북쪽 · 남쪽에 생김(예시): 긴 조 탱힐은 자기 십자 끝 · 짧은 조 딜러는 보스 밑.',
              '[폭발] 탱힐의 독 풍선이 반지름 14m 로 터짐: 딜러는 보스 밑에서 기다림.',
              '[작렬] 폭발을 본 뒤 딜러가 자기 짝 방향의 탑으로: 하나에 한 명씩.',
              '[허니 폭발] 저장한 사랑이 터질 차례(예시): 보스 옆에서 직선을 피함.',
              '[파열] 하트가 반지름 8m 로 터짐: 가운데 세로줄로 들어감.',
              '[사랑비] 저마다 반지름 6m 원(예시): 두 줄 네 칸으로 산개 · 사랑 방울이었다면 둘씩 → 곧 피날레로 전체 피해.'
            ],
            seq: [
              { s: '십자 밖', cast: '사랑의 연격: 내측', by: HB, mv: CC, face: 0, mk: TH, mkc: '#c04a90' },
              { s: '대각 밖', cast: '참격', by: HB, mv: CB, face: 0 },
              { s: '대각 안', cast: '참격', by: HB, mv: CA, face: 0 },
              { s: '갈라서기', mv: S(MIDD, CRS(92)), face: 0 },
              { s: '긴 조 폭발', cast: '폭발', by: HB, face: 0 },
              { s: '짧은 조 탑', cast: '작렬', by: HB, mv: S(T4N, CRS(80)), face: 0, mk: [] },
              { s: '폭발', cast: '허니 폭발', by: HB, mv: SIDEW, face: 0 },
              { s: '가운데로', cast: '파열', by: HT, mv: BLS, face: 0 },
              { s: '산개', cast: '사랑비', by: HB, face: 0, mk: R8, mkc: PNK }
            ],
            roles: RL(), sw: { 3: '두 번째 탑은 첫 번째 탑이 없던 쪽에 생김.' },
            kp: ['긴 조 = 끝', '사랑비 = 산개'] }
        ] },

      { id: 'ar2s6', name: '흑심', color: TBC,
        wake: '마지막 살인 벌침 · 살인 참격 뒤에 시작. 네 쌍을 차례로 중화하면 격노까지 때리는 것만 남음.',
        cards: [
          { h: '흑심: α · β = 여섯 초 남으면 보스 밑에서 짝과 만나기', en: 'Rotten Heart · Beeloved Venom', cast: '흑심',
            d: [...D0(), TE('T1', 'D3', RHN[0][0], RHN[0][1], 3, 3, PUR), TE('H2', 'D4', RHN[1][0], RHN[1][1], 5, 5, PUR)],
            cap: '흑심 = 강한 전체 피해 + 사랑의 독 α 넷 · β 넷 → 남은 시간이 네 가지로 같은 α · β가 한 쌍 → 자기 방향에서 기다리다 6초쯤 남으면 보스 밑으로 · 짝과 닿으면 중화되며 전체 피해 + 받는 마법 피해 증가 7초 → 다음 전체 피해(러블리한 인사)는 7초가 지난 뒤에 맞음 · 쌍은 예시',
            start: 0,
            steps: [
              '[흑심] 강한 전체 피해: 경감을 겹치고 바로 회복 · 저마다 α 또는 β와 남은 시간을 받음.',
              '[사랑의 독 α] 글자는 몰라도 됨: 여덟 방향 자기 자리에서 남은 시간만 봄.',
              '[흑심] 첫 쌍 T1 · D3가 6초 남음(예시): 보스 밑으로 들어가 서로 닿음 → 중화되며 전체 피해.',
              '[러블리한 인사] 받는 마법 피해 증가 7초가 끝난 뒤 전체 피해: 첫 쌍은 제자리로 돌아가고 힐러가 채움.',
              '[흑심] 둘째 쌍 H2 · D4가 6초 남음(예시): 같은 방법으로 보스 밑에서 만나 전체 피해.'
            ],
            seq: [
              { s: '흑심', cast: '흑심', by: HB, mv: HOME, face: 'T1', tint: { c: '#7a3ab0', a: 0.2 }, mk: [] },
              { s: '여덟 방향', cast: '흑심', by: HB, mv: CLK(54), face: 0, mk: R8, mkc: GO(R8, [PUR, PUR, PUR, PUR, PNK, PNK, PNK, PNK]) },
              { s: '첫 쌍', cast: '흑심', by: HB, mv: { T1: RHN[0][0], D3: RHN[0][1] }, face: 0, mk: ['T1', 'D3'], mkc: PUR, tint: { c: '#ff7a80', a: 0.1 } },
              { s: '인사 1', cast: '러블리한 인사', by: HB, mv: { T1: P(0, 54), D3: P(315, 54) }, face: 0, tint: FLASH, mk: [] },
              { s: '둘째 쌍', cast: '흑심', by: HB, mv: { H2: RHN[1][0], D4: RHN[1][1] }, face: 0, mk: ['H2', 'D4'], mkc: PUR, tint: { c: '#ff7a80', a: 0.1 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            sw: { 2: '시간이 다른 사람과 닿으면 엉뚱하게 중화됨 → 자기 차례가 아니면 보스 밑에 들어가지 않음.' },
            kp: ['6초 = 보스 밑', '중화 → 7초 뒤 인사'] },

          { h: '남은 두 쌍 → 심쿵사 = 격노', en: 'Rotten Heart (cont.) · Sheer Heart Attack', cast: '흑심',
            d: [...D0(), TE('T2', 'D2', RHN[2][0], RHN[2][1], 1, 1, PUR), TE('H1', 'D1', RHN[3][0], RHN[3][1], 3, 3, PUR)],
            cap: '셋째 · 넷째 쌍도 같은 방법 → 중화 피해와 러블리한 인사가 번갈아 네 번씩 옴 → 회복 · 경감을 네 번에 나눠 씀 → 심쿵사 시전이 끝나면 전원 하트 네 칸 = 전멸(약 10분 9초)',
            start: 0,
            steps: [
              '[흑심] 셋째 쌍 T2 · D2가 보스 밑에서 만남(예시): 중화되며 전체 피해.',
              '[러블리한 인사] 7초 뒤 세 번째 전체 피해: 광역 치유로 체력을 가득.',
              '[흑심] 넷째 쌍 H1 · D1이 만남(예시): 마지막 중화와 전체 피해.',
              '[러블리한 인사] 네 번째 전체 피해: 여기까지 버티면 기믹이 끝남.',
              '[심쿵사] 마지막 시전: 보스에게 모여 남은 공격 기술을 모두 씀.',
              '[심쿵사] 시전이 끝나면 전원 하트 네 칸: 약 10분 9초 안에 처치.'
            ],
            seq: [
              { s: '셋째 쌍', cast: '흑심', by: HB, mv: { H2: P(90, 54), D4: P(45, 54), T2: RHN[2][0], D2: RHN[2][1] }, face: 0, mk: ['T2', 'D2'], mkc: PUR, tint: { c: '#ff7a80', a: 0.1 } },
              { s: '인사 3', cast: '러블리한 인사', by: HB, mv: { T2: P(180, 54), D2: P(135, 54) }, face: 0, tint: FLASH, mk: [] },
              { s: '넷째 쌍', cast: '흑심', by: HB, mv: { H1: RHN[3][0], D1: RHN[3][1] }, face: 0, mk: ['H1', 'D1'], mkc: PUR, tint: { c: '#ff7a80', a: 0.1 } },
              { s: '인사 4', cast: '러블리한 인사', by: HB, mv: { H1: P(270, 54), D1: P(225, 54) }, face: 0, tint: FLASH, mk: [] },
              { s: '격노 시전', cast: '심쿵사', by: HB, mv: HOME, face: 'T1' },
              { s: '격노', cast: '심쿵사', by: HB, face: 'T1', tint: { c: '#ff4a60', a: 0.32 } }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', '경감'], ['', '경감'], ['', '경감'], ['', '경감']],
            sw: { 1: '중화 직후에는 마법 피해가 크게 아픔 → 인사가 오기 직전의 중화는 전멸로 이어짐.' },
            kp: ['네 쌍 · 네 번의 인사', '10:09 격노'] }
        ] }
    ])),
    GL: [
      ['회오리 · 폭발', '피한 다음은?', '회오리 = 대각 네 곳 · 폭발 = 가운데 세로줄.'],
      ['비 · 빗방울(방울)', '어떻게 달라?', '비 = 산개 · 빗방울 = 짝끼리 둘씩.'],
      ['사랑의 연격', '어디부터?', '외측 = 대각 안부터 · 내측 = 십자 밖부터.'],
      ['하트', '몇 칸까지?', '세 칸까지 · 네 칸이면 매료와 보스 회복.'],
      ['개막 탑', '누가 어디?', '안쪽 = 근접 · 바깥 = 원거리 · 적은 사람부터.'],
      ['절정', '0개 · 1개는?', '0개 = 남쪽에서 유도 후 쉐어 · 1개 = 상심 또는 탑.'],
      ['페로몬 경보 1 · 2', '어떻게 달라?', '1 = 함께 시계 방향 · 2 = 가운데 네모.'],
      ['앙코르', '탑은 언제?', '반대 조의 폭발을 본 뒤.'],
      ['흑심', '언제 만나?', '6초 남으면 보스 밑.']
    ],
    EV: [
      ['ar2s0', 11, '러블리한 인사', 'aoe', null, 0, 4],
      ['ar2s0', 34, '독성 비 · 빗방울', 'stack', null, 1, 5],
      ['ar2s0', 53, '독성 비 · 빗방울', 'stack', null, 3, 5],
      ['ar2s0', 61, '살인 참격 · 벌침', 'tb', 'T1', 5, 2],
      ['ar2s1', 79, '허니 B. 라이브: 개막', 'aoe', null, 0, 1],
      ['ar2s1', 113, '작렬', 'big', null, 1, 2],
      ['ar2s1', 158, '가슴앓이', 'stack', null, 2, 4],
      ['ar2s1', 187, '허니 B. 피날레', 'aoe', null, 3, 5],
      ['ar2s2', 202, '살인 참격 · 벌침', 'tb', 'T1', null, 0],
      ['ar2s3', 254, '허니 B. 라이브: 절정', 'aoe', null, 0, 1],
      ['ar2s3', 280, '가슴앓이', 'stack', null, 0, 7],
      ['ar2s3', 286, '상심', 'big', null, 1, 2],
      ['ar2s3', 301, '사랑비 · 방울', 'stack', null, 1, 7],
      ['ar2s3', 310, '허니 B. 피날레', 'aoe', null, 1, 8],
      ['ar2s4', 343, '독침 찌르기', 'big', null, 0, 2],
      ['ar2s4', 368, '벌침', 'stack', null, 1, 2],
      ['ar2s4', 376, '살인 벌침 · 참격', 'tb', 'T1', 1, 3],
      ['ar2s4', 394, '독성 비 · 빗방울', 'stack', null, 1, 6],
      ['ar2s5', 413, '허니 B. 라이브: 앙코르', 'aoe', null, 0, 1],
      ['ar2s5', 439, '폭발(짧은 조)', 'big', null, 0, 7],
      ['ar2s5', 459, '폭발(긴 조)', 'big', null, 1, 5],
      ['ar2s5', 477, '사랑비 · 방울', 'stack', null, 1, 9],
      ['ar2s5', 485, '허니 B. 피날레', 'aoe', null, null, 0],
      ['ar2s6', 499, '살인 참격 · 벌침', 'tb', 'T1', null, 0],
      ['ar2s6', 515, '흑심', 'aoe', null, 0, 1],
      ['ar2s6', 520, '중화 1', 'aoe', null, 0, 3],
      ['ar2s6', 532, '러블리한 인사', 'aoe', null, 0, 4],
      ['ar2s6', 538, '중화 2', 'aoe', null, 0, 5],
      ['ar2s6', 549, '러블리한 인사', 'aoe', null, null, 0],
      ['ar2s6', 555, '중화 3', 'aoe', null, 1, 1],
      ['ar2s6', 566, '러블리한 인사', 'aoe', null, 1, 2],
      ['ar2s6', 572, '중화 4', 'aoe', null, 1, 3],
      ['ar2s6', 583, '러블리한 인사', 'aoe', null, 1, 4]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '라이트헤비급(영웅) 2 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 988 아르카디아 선수권: 라이트헤비급(영웅) 2 · 허니 B. 러블리(BNpcName 12685) · 러블리 꿀벌(13063) · 러블리 하트(13064) · 독 덩어리(13065) · 허니 B. 라이브: 개막 · 절정 · 앙코르(9C24~9C26) · 사랑의 연격: 외측(91AC) · 내측(91AD) · 참격(91B1~91B4) · 가슴앓이(91A0) · 상심(91A1) · 작렬(91A3) · 애통(91A7) · 구애(9B7D · 9B7E) · 맹목적인 사랑(9ACB~9ACD) · 독침 찌르기(9192~9194) · 벌침(91A9) · 살인 참격(919D) · 살인 벌침(919E) · 사랑비(9B0E) · 사랑 방울(9B0F) · 폭발(91B6 14m) · 흑심 · 심쿵사 · 디버프 사랑의 독 α · β(3932 · 3933) · 독 풍선(3934).'
      + ' 자료: 영문 위키(영웅 · 처리) · 공개 타임라인(cactbot r2s) · 공개 모듈(BossmodReborn M02S: 직선 폭 8m · 10m · 부채꼴 90도 · 쉐어 6m) · 한국 공략 시트(시각 · 십자와 대각 자리 · 북쪽 시계 방향 · 0개 조 남쪽 · 6초 중화) · 일본 공략 글(독 덩어리 자리 · 탑 안팎 · 우물 정자 · 앙코르 탑 자리 그림).'
      + ' 자료끼리 다른 것: 절정에서 0개 조가 한국 시트 · 영문 = 남쪽, 일본 = 보스 발밑에서 북쪽 → 한국 쪽을 따름 · 2인 짝은 일본 T1 · D3 / T2 · D4 / H1 · D1 / D2 · H2 로 다름 · 흑심 남은 시간은 자료마다 1~3초 다름(12 · 28 · 44 · 62초 안팎) · 한국 시트의 회오리 산개 · 쉐어 표기 일부는 뒤바뀐 것으로 보고 기술 이름(비 = 산개)을 따름.'
      + ' 확인 못 함: 개막 탑 · 떠다니는 하트 · 꿀벌이 나타나는 정확한 자리(무작위라 그림은 예시) · 페로몬 2 우물 정자가 한 번에 도는 각도 · 두 줄 네 칸 산개의 한국 자리(일본 그림을 우리 자리로 옮김) · 영상 공략은 자동 접속 제한으로 보지 못함.'
      + ' 엔진 바람: 머리 위 하트 칸(몇 칸 찼는지) · 디버프 남은 시간 · α · β 글자 표시 · 창 그림 전조.'
  });
})();
