/* notes-dt-m3.js — 아르카디아 선수권: 라이트헤비급 3 + 라이트헤비급(영웅) 3 (브루트 봄버)
 * 열쇠 arl3 · arls3 · 페이즈 ar3n0~ar3n2 · ar3s0~ar3s6 · lv 100. notes-hw.js 의 JamHW 틀로 등록 (한 파일에 일반 + 영웅).
 * 자료: 한섭 게임 데이터(ContentFinderCondition 989 · 990 · BNpcName 13356 브루트 봄버 · 13357 불붙은 봄 · 13358 브루트 봄버의 환영 · 13446 마염
 *       · Action 93B2~93FF · 9401~942F · 9430~9435 · 968D~968F · 9752~9754 · 9998 · 9AD4~9AD7 · 9ADC~9AF3 · 9B34~9B37 · 9B42~9B5B · 9BAF · 9BD7 · 9BED~9BF0 한글 이름 · 범위 · Status 4019~4023)
 *       · 영문 위키(기술 설명 · 순서) · 공개 타임라인(cactbot r3n · r3s) · 공개 모듈(BossmodReborn M03N · M03S 크기) · 한국 공략 시트(시각 · 자리 그림) · 일본 공략 글(넉백 방향)
 * 지형: 한 변 30m 네모 링 · 둘레는 불 → 1m = 6.667.
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain)
 *       · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1 로 바닥 가장자리에서 자름 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const BB = '브루트 봄버', BBC = '#d04a30', GH = '브루트 봄버의 환영', GHC = '#c06a58', FU = '불붙은 봄', FUC = '#6a5a8a', SP = '마염', SPC = '#ff7a20';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DP = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ff7a80', a: 0.17 }, TBC = '#e0503a', GRN = '#3fae5a', ORA = '#ffa030', PUR = '#a858d8', SKY = '#3a9ae8', RED = '#e8483a';
  const M = 20 / 3; // 1m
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
    const hit = c.d.some(z => { if (!z || !z.z || z.sq !== o.gq || z.k === 'warn' || z.k === 'shade') return false; const q = LAST(z.a || z.xy); return !!q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 14; });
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
      d.forEach(o => { if (!o || !o.z || o.clip || o.env || o.k === 'shade' || o.rot || o.path || o.aim || o.chase) return;
        const s = o.sq == null ? 1 : +o.sq, who = o.on && AT[s] && AT[s][o.on]; if (o.on && !(who && (o.z === 'c' || o.z === 'donut'))) return;
        if (o.on) for (let k = s; k <= Math.min(AT.length - 1, o.gq == null ? 99 : o.gq); k++) if (dist(AT[k][o.on], who) > 1) return; // 도중에 자리가 바뀌면 자르지 않음
        const p = who || end(o); if (o.z === 'c' && !(p && out(p) + o.r > 3)) return; if (who) { o.xy = who; delete o.at; } o.clip = 1; }); }));
    return PH; };
  const LINK = PH => { let pv = null; PH.forEach(ph => ph.cards.forEach(c => { HOLD(c); const z = !c.start, m = c.seq[0].mv; if (z) c.start = Object.assign({}, HOME, m || {});
    if (pv) { const s0 = c.start; chain([{ cards: [pv, c] }]); if (z && c.start !== s0) { if (m) c.seq[0].mv = m; else delete c.seq[0].mv; } } pv = c; })); return CUT(PH); };
  const FIX = PH => { PH.forEach(ph => ph.cards.forEach(c => { const n = c.seq.length; c.d.forEach(o => { if (o && o.gq > n) delete o.gq; if (o && o.sq === 0) { delete o.sq; } }); })); return PH; };

  /* ---- 바닥 · 보스 · 징 ---- */
  const SQ = { arena: 'rect', w: 100, h: 100, rail: false, tiles: 0 };
  // 링 둘레의 불
  const FIRE = [[[-107, -104], [107, -104]], [[107, 104], [-107, 104]], [[-104, 107], [-104, -107]], [[104, -107], [104, 107]]].map(([a, b]) => ({ z: 'band', a, b, w: 7, k: 'bad', c: '#ff6a1a', env: 1 }));
  // 징: 한국 공략 시트 그림 순서(1 북동 · 2 남동 · 3 남서 · 4 북서) · 시트는 A~D 가 7m 인데 사람을 가리지 않게 그림만 조금 바깥(9.6m)
  const MKS = [{ m: 'A', xy: [0, -64] }, { m: 'B', xy: [64, 0] }, { m: 'C', xy: [0, 64] }, { m: 'D', xy: [-64, 0] }, { m: '1', xy: [56, -56] }, { m: '2', xy: [56, 56] }, { m: '3', xy: [-56, 56] }, { m: '4', xy: [-56, -56] }];
  const D0 = (o = {}) => [SQ, ...FIRE, Object.assign({ b: BB, xy: C0, r: 11, c: BBC }, o), ...MKS];
  const DOP = { md: '도핑' };

  /* ---- 공통 자리 ---- */
  // 여덟 방향: 십자 = 탱커 · 힐러(T1 북 · H2 동 · T2 남 · H1 서), 대각 = 딜러 / 짝 = T1·D3 북서 · H2·D4 북동 · T2·D2 남동 · H1·D1 남서 (탱커 · 힐러가 시계 반대쪽으로)
  const CRS = d => ({ T1: P(0, d), H2: P(90, d), T2: P(180, d), H1: P(270, d) }), DIA = d => ({ D4: P(45, d), D2: P(135, d), D1: P(225, d), D3: P(315, d) });
  const CLK = (d, e = d) => S(CRS(d), DIA(e));
  const DIAP = (n, f) => ({ T1: P(315, n), D3: P(315, f), H2: P(45, n), D4: P(45, f), T2: P(135, n), D2: P(135, f), H1: P(225, n), D1: P(225, f) });
  const HOME = { T1: [0, -28], T2: [22, -30], D1: [-24, 18], D2: [24, 18], H1: [-34, 46], H2: [34, 46], D3: [-12, 54], D4: [12, 54] };
  const STK = { H1: [0, 20], T1: [-15, 13], T2: [15, 13], D1: [-24, 25], D2: [24, 25], H2: [12, 33], D3: [-12, 33], D4: [0, 42] };
  const SPZ = (pos, r, sq, c, k) => Object.keys(pos).map(x => ON(x, pos[x], r, sq, k || 'bad', sq, { ok: [x], c: c || ORA }));
  const PZ = (L, r, sq, c = GRN) => L.map(p => ZC(p, r, sq, 'buf', sq, { c }));
  const MID = (m, a, b) => [r1((m[a][0] + m[b][0]) / 2), r1((m[a][1] + m[b][1]) / 2)];
  // 후려갈기기: 가운데를 5m 넘어 빛나는 팔 쪽을 모두 덮음 · side = 맞는 쪽 (W E N S)
  const LAR = (side, sq, k, gq, o) => { const t = 133.4, m = -33.3; return side === 'W' ? BQ([m, -112], [m, 112], t, sq, k, gq, o) : side === 'E' ? BQ([-m, -112], [-m, 112], t, sq, k, gq, o) : side === 'N' ? BQ([-112, m], [112, m], t, sq, k, gq, o) : BQ([-112, -m], [112, -m], t, sq, k, gq, o); };
  // 동쪽 · 서쪽 안전한 띠
  const ESTR = GO(R8, [[44, -34], [44, -10], [62, -22], [62, 2], [44, 14], [44, 38], [62, 26], [62, 50]]), WSTR = MAP(ESTR, v => [-v[0], v[1]]);
  // 안개(앞 270도) 뒤쪽 90도 · 남쪽
  const BACK = GO(R8, [[0, 24], [-9, 35], [9, 35], [0, 46], [-19, 47], [19, 47], [-10, 58], [10, 58]]);
  // 폭탄 여덟: 동서남북 8m · 대각 바깥 / 긴 심지 = 북서 모서리에 모인 셋 + 남동 하나 (예시)
  const BP = { N: [0, -53], E: [53, 0], S: [0, 53], W: [-53, 0], NE: [64, -64], SE: [64, 64], SW: [-64, 64], NW: [-64, -64] };
  const SHT = ['NE', 'E', 'S', 'SW'], LNG = ['NW', 'N', 'W', 'SE'];
  const BMB = (sq, g1, g2) => [...SHT.map((k, i) => ({ b: NM(FU, i), xy: BP[k], r: 7.5, c: FUC, sq, gq: g1, nl: i ? 1 : 0, out: 'fade', pop: 1, look: C0 })), ...LNG.map((k, i) => ({ b: NM(FU, i + 4), md: '긴', xy: BP[k], r: 7.5, c: FUC, sq, gq: g2, nl: i ? 1 : 0, out: 'fade', pop: 1, look: C0 }))];
  const FLB = { [FU]: { lb: '짧은 심지' }, [FU + '#5']: { lb: '긴 심지' } };
  const BLT = (L, sq, k = 'bad', gq) => L.map(k1 => ZC(BP[k1], 53.3, sq, k, gq, { clip: 1 }));
  const CL8 = [[0, -14], [-14, -8], [14, -8], [-14, 7], [0, 0], [14, 7], [-7, 20], [7, 20]], CLU = c => GO(R8, CL8.map(p => [r1(c[0] + p[0]), r1(c[1] + p[1])]));
  // 회전하며 뿜는 불: 60도 부채꼴이 45도씩 여덟 번 · 시계 방향 예시
  const SPINP = GO(R8, [[0, -28], [-8, -42], [8, -42], [-8, -56], [8, -56], [-8, -70], [8, -70], [0, -84]]);
  const ROTP = (m, a) => MAP(m, v => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; });
  const SPC1 = (a0, L, sq, k, o = {}) => L.map((i, j) => CN(C0, a0 + 45 * i, 60, sq, k, sq, Object.assign({ dl: r1(j * 0.13) }, o)));
  const TURN = (a0, sq, d = 62) => [[330, 20], [30, 80], [90, 140]].map(([a, b]) => AW(P(a + a0, d), P(b + a0, d), sq, sq, '#ffd040'));

  const SRCS = (savage) => [
    ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
    savage ? ['영문 위키(consolegameswiki) · AAC Light-heavyweight M3 (Savage)', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M3_(Savage)', '기술 설명 · 순서 · 대처']
      : ['영문 위키(consolegameswiki) · AAC Light-heavyweight M3', 'https://ffxiv.consolegameswiki.com/wiki/AAC_Light-heavyweight_M3', '기술 설명 · 순서'],
    ['공개 타임라인(cactbot) · ' + (savage ? 'r3s' : 'r3n'), 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/07-dt/raid/' + (savage ? 'r3s' : 'r3n') + '.txt', '기술 번호 · 시간 순서'],
    ['공개 모듈(BossmodReborn) · ' + (savage ? 'M03SBruteBomber' : 'M03NBruteBomber'), 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 크기 · 순서'],
    ...(savage ? [['한국 공략 시트 · 라이트헤비급(영웅) 타임라인 · 설명 (인벤 팁과 노하우 7715 글)', 'https://www.inven.co.kr/board/ff14/4338/7715', '한국 파티 자리 그림 · 처리 순서 · 시각'], ['Game8 · ライトヘビー級零式3層', 'https://game8.jp/ff14/630870', '넉백 방향 · 봄 세례 순서 · 처리 순서']]
      : [['Game8 · ライトヘビー級3層ノーマル', 'https://game8.jp/ff14/625674', '기술 화면 · 피하는 법']])
  ];

  /* =========================== 일반 =========================== */
  // 봄버리안 봄: 가운데에서 대각 6m 탑 넷(반지름 4m) · 22m 밀림
  const TW4 = { D3: [-40, -40], D4: [40, -40], D2: [40, 40], D1: [-40, 40] };
  const TWI = { D3: [-31, -31], D4: [31, -31], D2: [31, 31], D1: [-31, 31], T1: [0, -26], T2: [0, -66], H1: [-68, 0], H2: [68, 0] };
  const TW = (p, r, sq, gq, c = ORA) => [...(gq > sq ? [ZC(p, r, sq, 'buf', gq, { c })] : []), ZC(p, r, gq, 'buf', gq, { c })];
  const KBT = (L, d) => L.map(([p, who]) => ({ from: p, d, who, arrow: true }));
  // 봄 세례 때 자리: 원 바깥(첫 불 바로 뒤쪽) → 안쪽 → 첫 불 자리
  const RO = GO(R8, [P(307, 64), P(321, 66), P(303, 80), P(316, 82), P(309, 98), P(321, 98), P(302, 96), P(314, 114)]);
  const RI = GO(R8, [P(318, 21), P(4, 22), P(310, 35), P(8, 37), P(340, 34), P(318, 48), P(341, 48), P(2, 48)]);
  const RN = GO(R8, [[-4, -24], [11, -24], [0, -36], [16, -40], [-8, -50], [9, -52], [-6, -66], [10, -68]]);

  H.add({
    key: 'arl3', raid: '아르카디아 선수권: 라이트헤비급 3', en: ['aac light-heavyweight m3', 'm3n', 'r3n'], names: ['아르카디아 선수권: 라이트헤비급 3', '라이트헤비급 3층'], lv: 100,
    BC: { [BB]: BBC, [FU]: FUC },
    ov: { title: '한눈에 보는 라이트헤비급 3', one: '브루트 봄버. 빛나는 팔과 폭탄 심지 길이를 보고 자리를 바꾸는 레이드',
      lines: ['**후려갈기기** = 빛나지 않는 팔 쪽으로', '**녹색 안개** = 보스 등 뒤', '**봄버리안 봄** = 탑에 한 명씩 · 맞은편 대각으로 밀리기', '**불붙은 봄** = 짧은 심지가 터진 자리로'],
      wipe: '둘레의 불로 밀려남 · 빈 탑 · 큰 폭발에 연달아 맞음',
      text: '한 변 30m 네모 링 · 둘레는 불이라 닿으면 화상. 기본 기술(내리치기 · 주먹질 · 후려갈기기 · 안개) → 봄버리안 봄 · 회전 불 뿜기 · 불붙은 봄을 하나씩 → 도핑 뒤로 후려갈기기가 두 번씩 · 앞에서 본 기술 둘을 겹쳐서 → 반복.',
      flow: [['기본', '후려갈기기 · 녹색 안개', '팔과 등 보기', BBC], ['폭탄', '봄버리안 봄 · 불붙은 봄', '대각으로 밀리기 · 심지 길이', FUC], ['회전', '회전 불 뿜기', '첫 불 바로 뒤에서 시작', ORA], ['도핑', '연속 후려갈기기 · 겹침', '두 번째 팔 다시 보기', TBC]] },
    PH: LINK(FIX([
      { id: 'ar3n0', name: '준비 · 기본', color: BBC,
        wake: '한 변 30m 네모 링 · 둘레의 불에 닿으면 화상.',
        cards: [
          { h: '준비 · 추천 징 · 비열한 내리치기 = 전체 네 번', en: 'Waymarks · Brutal Impact', cast: '비열한 내리치기',
            d: [...D0()],
            cap: '한 변 30m 네모 링 · 둘레의 불에 닿으면 화상 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북동부터 시계 방향 대각 · 비열한 내리치기 = 피할 수 없는 전체 피해가 네 번 이어짐(도핑 뒤로 여섯 번)',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북동부터 시계 방향 대각(예시): 모두 보스 둘레로 모임.',
              '[비열한 내리치기] 피할 수 없는 전체 피해가 네 번: 경감을 켜고 맞는 동안 광역 치유를 이어 감.'
            ],
            seq: [
              { s: '징', mv: HOME, tg: TGT(BB), face: 'T1' },
              { s: '전체 네 번', cast: '비열한 내리치기', by: BB, face: 'T1', tint: FLASH, hits: { n: 4 }, mk: [] }
            ],
            roles: [['', ''], ['', ''], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['둘레 = 불'] },

          { h: '비열한 주먹질 = 탱커 둘이 나눠 맞기', en: 'Knuckle Sandwich', cast: '비열한 주먹질',
            d: [...D0(), ON('T1', [-7, -44], 40, 2, 'buf', 2, { c: ORA })],
            cap: '비열한 주먹질 = 탱커 한 명을 겨눈 반지름 6m 강한 공격 → 두 탱커가 함께 맞고 나머지는 떨어져 섬',
            start: 0,
            steps: [
              '[비열한 주먹질] T1에게 표식(예시): 두 탱커가 보스 앞에 모이고 나머지는 남쪽으로 떨어짐.',
              '[비열한 주먹질] 반지름 6m: 탱커 둘이 나눠 맞고 힐러가 바로 회복.'
            ],
            seq: [
              { s: '표식', cast: '비열한 주먹질', by: BB, mv: S(HOME, { T1: [-7, -44], T2: [7, -44] }), face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '나눠 맞기', cast: '비열한 주먹질', by: BB, face: 'T1', mk: ['T1'], mkc: TBC }
            ],
            roles: [['T2와 겹치기', '방어 기술'], ['T1과 겹치기', '방어 기술'], ['두 탱커 회복', ''], ['두 탱커 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['탱커 둘이 함께'] },

          { h: '비열한 후려갈기기 = 빛나지 않는 팔 쪽으로', en: 'Brutal Lariat', cast: '비열한 후려갈기기',
            d: [...D0(), LAR('W', 1, 'warn'), LAR('W', 2, 'bad')],
            cap: '보스가 한쪽 벽으로 뛴 뒤 한 팔이 빛남 → 그 팔 쪽을 모두 휩쓸며 맞은편 벽까지 돌진 · 가운데를 5m 넘어서까지 맞음 → 빛나지 않는 팔 쪽 끝으로 · 벽과 팔은 예시',
            start: 0,
            steps: [
              '[비열한 후려갈기기] 보스가 북쪽 벽으로 뛰고 오른팔이 빛남(예시): 빛나지 않는 왼팔 쪽, 동쪽 끝으로 감.',
              '[비열한 후려갈기기] 남쪽 벽까지 돌진하며 서쪽과 가운데를 휩쓺: 동쪽 띠에서 무사.'
            ],
            seq: [
              { s: '빛나는 팔', cast: '비열한 후려갈기기', by: BB, mv: ESTR, bm: { [BB]: { to: [0, -86], leap: 1 } }, form: { [BB]: '오른팔' }, face: 180, mk: [] },
              { s: '돌진', cast: '비열한 후려갈기기', by: BB, bm: { [BB]: [0, 86] }, face: 180 }
            ],
            roles: RL(), sw: { 0: '절반이 아니라 가운데를 5m 넘어까지 맞음 → 보스 몸에 붙지 말고 확실히 바깥으로.' },
            kp: ['빛나지 않는 팔 쪽'] },

          { h: '녹색 안개 = 보스 앞 270도 → 등 뒤로', en: 'Murderous Mist', cast: '녹색 안개',
            d: [...D0({ xy: [0, 86] }), CN(C0, 0, 270, 1, 'warn'), CN(C0, 0, 270, 2, 'bad')],
            cap: '녹색 안개 = 보스가 보는 쪽 270도 부채꼴 · 바닥 표시는 거의 끝에야 보임 → 몸에 초록 안개가 모이면 등 뒤 90도로',
            start: 0,
            steps: [
              '[녹색 안개] 보스가 초록 안개를 모음: 바닥 표시를 기다리지 말고 보스 등 뒤로 감.',
              '[녹색 안개] 앞쪽 270도가 모두 터짐: 등 뒤 90도에서 무사.'
            ],
            seq: [
              { s: '안개 모으기', cast: '녹색 안개', by: BB, mv: BACK, bm: { [BB]: { to: C0, leap: 1 } }, form: { [BB]: '' }, face: 0, mk: [] },
              { s: '앞 270도', cast: '녹색 안개', by: BB, face: 0 }
            ],
            roles: RL(), sw: { 0: '시전하는 동안 보스 방향은 바뀌지 않음 → 옆이 아니라 정확히 등 뒤까지.' },
            kp: ['안개 = 등 뒤'] }
        ] },

      { id: 'ar3n1', name: '폭탄 · 회전', color: FUC,
        wake: '탑에서 밀리기 · 회전하는 불 · 심지 길이가 다른 폭탄을 하나씩 배움.',
        cards: [
          { h: '봄버리안 봄: 탑 넷에 한 명씩 → 맞은편 대각으로 밀리기', en: 'Barbarous Barrage · Explosion', cast: '봄버리안 봄',
            d: [...D0(), ...Object.values(TW4).flatMap(p => TW(p, 26.7, 1, 3))],
            cap: '봄버리안 봄 = 대각 네 곳에 탑(반지름 4m) · 한 명씩 밟음 → 폭발하면 탑 가운데에서 22m 밀림 → 탑의 안쪽 끝에 서서 맞은편 대각 모서리로 · 넉백 방지 기술로 막을 수 있음 · 그림은 딜러가 밟는 예시',
            start: 0,
            steps: [
              '[봄버리안 봄] 대각 네 곳에 탑이 생김: 한 명씩 맡고(예시: 딜러 넷) 나머지는 탑 밖으로 비킴.',
              '[자리 잡기] 탑 한가운데가 아니라 보스 쪽 끝에 섬: 밀리는 방향이 맞은편 대각 모서리가 되게.',
              '[폭발] 네 탑이 터지며 밟은 사람이 22m 밀림: 맞은편 모서리에서 멈춤 · 빈 탑이 있으면 대폭발로 모두 크게 다침.'
            ],
            seq: [
              { s: '탑 넷', cast: '봄버리안 봄', by: BB, mv: S(TWI, { D3: [-44, -44], D4: [44, -44], D2: [44, 44], D1: [-44, 44] }), face: 0, mk: [] },
              { s: '안쪽 끝', mv: TWI, face: 0 },
              { s: '밀림', cast: '폭발', by: BB, face: 0, kb: KBT([[TW4.D3, ['D3']], [TW4.D4, ['D4']], [TW4.D2, ['D2']], [TW4.D1, ['D1']]], 146) }
            ],
            roles: [['탑이 비면 채우기', ''], ['탑이 비면 채우기', ''], ['광역 치유', ''], ['광역 치유', ''], ['탑 하나', ''], ['탑 하나', ''], ['탑 하나', ''], ['탑 하나', '']],
            sw: { 1: '옆으로 밀리면 바닥이 짧아 둘레의 불까지 감 → 반드시 대각.' },
            kp: ['탑 하나 = 한 명', '맞은편 대각으로'] },

          { h: '회전 불 뿜기: 첫 불 바로 뒤 → 첫 자리로', en: 'Fire Spin', cast: '회전 불 뿜기',
            d: [...D0(), CN(C0, 90, 60, 1, 'warn'), ...TURN(90, 1), CN(C0, 90, 60, 2, 'bad'), ...SPC1(90, [1, 2], 3, 'bad'), ...SPC1(90, [3, 4, 5, 6, 7], 4, 'bad')],
            cap: '회전 불 뿜기 = 60도 부채꼴이 45도씩 여덟 번 돌아 한 바퀴 → 화살표가 도는 방향을 알려 줌 → 첫 불의 뒤쪽(도는 방향 반대)에 섰다가 첫 불이 지나간 자리로 · 그림은 동쪽부터 시계 방향인 예시',
            start: 0,
            steps: [
              '[회전 불 뿜기] 동쪽에 첫 불 예고 · 화살표는 시계 방향(예시): 도는 방향의 반대쪽, 북동쪽에 섬.',
              '[회전 불 뿜기] 첫 불이 동쪽을 태움: 바로 옆에서 무사.',
              '[따라 들어가기] 불이 시계 방향으로 넘어감: 방금 탄 동쪽으로 들어감.',
              '[회전 불 뿜기] 불이 한 바퀴를 마저 돎: 동쪽은 다시 타지 않으니 그대로 기다림.'
            ],
            seq: [
              { s: '화살표', cast: '회전 불 뿜기', by: BB, mv: ROTP(SPINP, 42), face: 90, mk: [] },
              { s: '첫 불', cast: '회전 불 뿜기', by: BB, face: 90 },
              { s: '첫 자리로', cast: '회전 불 뿜기', by: BB, mv: ROTP(SPINP, 90), face: 180 },
              { s: '한 바퀴', cast: '회전 불 뿜기', by: BB, face: 45 }
            ],
            roles: RL(), sw: { 0: '화살표가 시계 방향이면 불의 왼쪽(반시계 쪽)이 뒤쪽.' },
            kp: ['첫 불 뒤 → 첫 불 자리'] },

          { h: '불붙은 봄: 긴 심지 곁 → 짧은 심지가 터진 자리로', en: 'Fuses of Fury · Self-destruct', cast: '불붙은 봄',
            d: [...D0(), ...BMB(1, 3, 5), ...BLT(SHT, 2, 'warn'), ...BLT(SHT, 3), ...BLT(LNG, 4, 'warn'), ...BLT(LNG, 5)],
            cap: '폭탄 여덟 개 · 심지가 짧은 넷이 먼저, 긴 넷이 3초 뒤에 자폭(반지름 8m) → 긴 심지가 모인 쪽에서 기다렸다가 짧은 것이 터진 자리로 · 그림은 긴 심지 셋이 북서에 모인 예시',
            start: 0,
            steps: [
              '[불붙은 봄] 폭탄 여덟 개가 나타남: 심지가 길게 휘어진 폭탄이 모인 곳, 북서쪽을 찾음(예시).',
              '[기술 대비] 긴 심지 곁에 섬: 짧은 심지 넷의 반지름 8m 원에서 벗어남.',
              '[자폭] 짧은 심지 넷이 터짐: 긴 심지 곁에서 무사.',
              '[기술 대비] 방금 터진 동쪽으로 건너감: 이제 긴 심지 넷이 터질 차례.',
              '[자폭] 긴 심지 넷이 터짐: 짧은 심지가 있던 자리에서 무사.'
            ],
            seq: [
              { s: '폭탄 여덟', cast: '불붙은 봄', by: BB, form: FLB, mv: CLU([-32, -34]), face: 'T1', mk: [] },
              { s: '긴 심지 곁', mv: CLU([-40, -40]), face: 'T1' },
              { s: '짧은 것', cast: '자폭', by: FU, face: 'T1' },
              { s: '터진 자리로', mv: CLU([66, -16]), face: 'T1' },
              { s: '긴 것', cast: '자폭', by: FU + '#5', face: 'T1' }
            ],
            roles: RL(), sw: { 3: '두 번 사이가 약 3초 → 첫 폭발을 보자마자 출발.' },
            kp: ['짧은 심지 먼저', '터진 자리로'] }
        ] },

      { id: 'ar3n2', name: '도핑 · 겹침', color: TBC,
        wake: '도핑 뒤로 피해가 커지고 앞에서 본 기술이 둘씩 겹침. 끝까지 버티면 이 구간이 되풀이됨.',
        cards: [
          { h: '도핑 → 연속 후려갈기기: 두 번째 팔을 다시 보기', en: 'Doping Draught · Lariat Combo', cast: '연속 후려갈기기',
            d: [...D0(), LAR('W', 2, 'warn'), LAR('W', 3, 'bad'), LAR('E', 4, 'warn'), LAR('E', 5, 'bad')],
            cap: '도핑 = 보스 공격력 증가 · 내리치기가 여섯 번으로 → 연속 후려갈기기 = 돌진해서 맞은편 벽에 선 뒤 한 번 더 돌진 · 두 번째 팔은 같은 쪽일 수도 반대쪽일 수도 있음 → 첫 돌진 뒤 바로 다시 확인 · 방향은 예시',
            start: 0,
            steps: [
              '[도핑] 보스가 약을 들이켜 몸집이 커짐: 피해는 없으니 그동안 체력을 채움.',
              '[연속 후려갈기기] 북쪽 벽으로 뛰고 오른팔이 빛남(예시): 빛나지 않는 동쪽 끝으로 감.',
              '[연속 후려갈기기] 첫 돌진이 서쪽과 가운데를 휩쓺: 동쪽 띠에서 무사.',
              '[두 번째 팔] 남쪽 벽에서 돌아선 보스의 팔을 다시 봄: 이번엔 동쪽 팔이 빛나니 서쪽으로 건너감.',
              '[연속 후려갈기기] 두 번째 돌진이 동쪽과 가운데를 휩쓺: 서쪽 띠에서 무사.'
            ],
            seq: [
              { s: '도핑', cast: '도핑', by: BB, mv: HOME, form: { [BB]: '도핑' }, face: 'T1', mk: [] },
              { s: '첫 번째 팔', cast: '연속 후려갈기기', by: BB, mv: ESTR, bm: { [BB]: { to: [0, -86], leap: 1 } }, form: { [BB]: '도핑오른팔' }, face: 180 },
              { s: '첫 돌진', cast: '연속 후려갈기기', by: BB, bm: { [BB]: [0, 86] }, face: 180 },
              { s: '두 번째 팔', mv: WSTR, face: 0 },
              { s: '둘째 돌진', cast: '연속 후려갈기기', by: BB, bm: { [BB]: [0, -86] }, face: 0 }
            ],
            roles: RL(), sw: { 3: '보스가 돌아서면 왼쪽 오른쪽이 뒤바뀜 → 팔 이름이 아니라 빛이 있는 쪽을 봄.' },
            kp: ['두 번 = 두 번 보기'] },

          { h: '비열한 화염 = 여덟이 나눠 맞기 → 내리치기 여섯 번', en: 'Brutal Burn → Brutal Impact', cast: '비열한 화염',
            d: [...D0(S(DOP, { xy: [0, -86] })), ON('H1', STK.H1, 40, 2, 'buf', 2, { c: GRN })],
            cap: '비열한 화염 = 한 명을 겨눈 반지름 6m 쉐어 → 모두 모여 나눠 맞음 → 곧바로 비열한 내리치기 여섯 번이라 바로 회복',
            start: 0,
            steps: [
              '[비열한 화염] H1에게 쉐어 표식(예시): 모두 보스 남쪽 발밑으로 모임.',
              '[비열한 화염] 여덟이 나눠 맞음: 맞자마자 광역 치유로 체력을 채움.',
              '[비열한 내리치기] 전체 피해가 여섯 번: 경감을 켜고 버팀.'
            ],
            seq: [
              { s: '쉐어 표식', cast: '비열한 화염', by: BB, mv: STK, bm: { [BB]: { to: C0, leap: 1 } }, face: 0, mk: ['H1'], mkc: GRN },
              { s: '쉐어', cast: '비열한 화염', by: BB, face: 0, mk: ['H1'], mkc: GRN },
              { s: '전체 여섯 번', cast: '비열한 내리치기', by: BB, mv: HOME, face: 'T1', tint: FLASH, hits: { n: 6 }, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['모이기 → 회복'] },

          { h: '회전 지옥불 뿜기 + 봄 세례: 바깥 → 안쪽 → 첫 불 자리', en: 'Infernal Spin + Explosive Rain', cast: '회전 지옥불 뿜기',
            d: [...D0(DOP), CN(C0, 90, 60, 1, 'warn'), ...TURN(90, 1, 76), ZC(C0, 53.3, 1, 'warn'), CN(C0, 90, 60, 2, 'bad'), ZC(C0, 53.3, 2, 'bad'), ...SPC1(90, [1, 2, 3], 3, 'bad'), DN(C0, 53.3, 106.7, 4, 'bad'), ...SPC1(90, [4, 5], 4, 'bad'), DN(C0, 106.7, 160, 5, 'bad'), ...SPC1(90, [6, 7], 5, 'bad'), ...[[44, -52], [30, 44], [-48, 22]].map((p, i) => ZC(p, 40, 6, 'bad', 6, { clip: 1, dl: r1(i * 0.2) }))],
            cap: '도는 불과 함께 보스 발밑에서 봄 세례가 원 8m → 도넛 8~16m → 도넛 16~24m 로 퍼짐 → 첫 불 뒤쪽이면서 8m 바깥 → 원이 터지면 안으로 → 끝나면 무작위 자리에 반지름 6m 검붉은 원 · 그림은 동쪽부터 시계 방향인 예시',
            start: 0,
            steps: [
              '[회전 지옥불 뿜기] 동쪽 첫 불과 발밑 8m 원이 함께 예고됨(예시): 북동쪽에서 원 바로 바깥에 섬.',
              '[봄 세례] 원과 첫 불이 함께 터짐: 북동쪽 바깥에서 무사.',
              '[안으로] 불이 시계 방향으로 넘어가는 동안 방금 터진 원 안으로 들어감: 동쪽 언저리.',
              '[봄 세례] 도넛 8~16m가 터짐: 보스 가까이에서 무사.',
              '[봄 세례] 도넛 16~24m와 마지막 불: 동쪽 첫 불 자리로 옮겨 불을 흘려보냄.',
              '[봄 세례] 검붉은 원이 무작위 자리에 셋씩 이어짐: 원 밖으로 비키며 다음 연속 후려갈기기를 준비.'
            ],
            seq: [
              { s: '불 + 원 예고', cast: '회전 지옥불 뿜기', by: BB, mv: ROTP(RO, 90), face: 90, mk: [] },
              { s: '첫 불 + 원', cast: '봄 세례', by: BB, face: 90 },
              { s: '안으로', cast: '회전 지옥불 뿜기', by: BB, mv: ROTP(RI, 90), face: 180 },
              { s: '도넛 8~16m', cast: '봄 세례', by: BB, face: 315 },
              { s: '도넛 16~24m', cast: '봄 세례', by: BB, mv: ROTP(RN, 90), face: 45 },
              { s: '검붉은 원', cast: '봄 세례', by: BB, mv: ROTP({ T1: [-4, -92], T2: [-22, 0], H1: [-66, 8], H2: [-24, 16], D1: [-50, 16], D2: [-40, 30], D3: [-6, -78], D4: [-52, 40] }, 90), face: 'T1' }
            ],
            roles: RL(), sw: { 0: '불의 뒤쪽을 먼저 고르고, 그 줄에서 원 바깥 거리를 맞춤.' },
            kp: ['불 뒤 + 원 밖', '터지면 안으로'] },

          { h: '불붙은 봄 + 연속 후려갈기기: 터진 자리이면서 빛나지 않는 쪽', en: 'Fuses of Fury + Lariat Combo', cast: '불붙은 봄',
            d: [...D0(DOP), ...BMB(1, 3, 4), ...BLT(SHT, 2, 'warn'), ...BLT(SHT, 3), ...BLT(LNG, 4), LAR('W', 2, 'warn', 3), LAR('W', 4, 'bad'), LAR('E', 5, 'warn'), LAR('E', 6, 'bad')],
            cap: '짧은 심지 → 긴 심지와 첫 돌진이 동시에 → 두 번째 돌진 → 긴 심지 곁에서 시작해, 짧은 심지가 터진 자리 가운데 빛나지 않는 팔 쪽으로 · 방향은 예시',
            start: 0,
            steps: [
              '[불붙은 봄] 폭탄 여덟 개가 나타남: 긴 심지가 모인 북서쪽으로(예시).',
              '[연속 후려갈기기] 북쪽 벽의 보스 오른팔이 빛남: 다음 갈 곳은 짧은 심지가 있는 동쪽이라고 정해 둠.',
              '[자폭] 짧은 심지 넷이 터짐: 터지는 것을 보자마자 동쪽으로 출발.',
              '[자폭] 긴 심지와 첫 돌진이 한꺼번에: 터진 자리이면서 빛나지 않는 동쪽에서 무사.',
              '[두 번째 팔] 남쪽 벽에서 동쪽 팔이 빛남: 폭탄은 모두 끝났으니 서쪽으로만 건너감.',
              '[연속 후려갈기기] 두 번째 돌진이 동쪽과 가운데를 휩쓺: 서쪽 띠에서 무사.'
            ],
            seq: [
              { s: '폭탄 여덟', cast: '불붙은 봄', by: BB, form: FLB, mv: CLU([-40, -34]), face: 'T1', mk: [] },
              { s: '첫 번째 팔', cast: '연속 후려갈기기', by: BB, bm: { [BB]: { to: [0, -86], leap: 1 } }, form: { [BB]: '도핑오른팔' }, face: 180 },
              { s: '짧은 것', cast: '자폭', by: FU, face: 180 },
              { s: '긴 것 + 돌진', cast: '연속 후려갈기기', by: BB, mv: CLU([66, -16]), bm: { [BB]: [0, 86] }, face: 180 },
              { s: '두 번째 팔', mv: WSTR, face: 0 },
              { s: '둘째 돌진', cast: '연속 후려갈기기', by: BB, bm: { [BB]: [0, -86] }, face: 0 }
            ],
            roles: RL(), sw: { 2: '긴 심지가 빛나지 않는 쪽에 몰려 있으면 같은 쪽 안에서 짧은 심지 자리로만 옮김.' },
            kp: ['짧은 심지 + 빛나지 않는 쪽'] },

          { h: '봄버리안 봄 + 불붙은 봄 → 녹색 안개', en: 'Barbarous Barrage + Fuses of Fury → Murderous Mist', cast: '봄버리안 봄',
            d: [...D0(S(DOP, { xy: [0, -86] })), ...Object.values(TW4).flatMap(p => TW(p, 26.7, 1, 2)), ...BMB(1, 3, 4), ...BLT(SHT, 3), ...BLT(LNG, 4), CN(C0, 0, 270, 5, 'warn'), CN(C0, 0, 270, 6, 'bad')],
            cap: '탑 폭발 → 짧은 심지 → 긴 심지 → 녹색 안개 순서 → 맞은편 대각으로 밀린 뒤 긴 심지 곁으로 모이고, 터진 자리로 건너갔다가 마지막에 보스 등 뒤로 · 이 뒤로 비열한 화염부터 되풀이',
            start: 0,
            steps: [
              '[봄버리안 봄] 탑 넷과 폭탄 여덟이 함께 나타남: 탑에 한 명씩(예시: 딜러 넷) · 안쪽 끝에 섬.',
              '[폭발] 밟은 사람이 맞은편 대각으로 밀림: 긴 심지가 모인 북서쪽이 어디인지 바로 확인.',
              '[자폭] 짧은 심지 넷이 터짐: 모두 긴 심지 곁에 모여 있음.',
              '[자폭] 긴 심지 넷이 터짐: 짧은 심지가 터진 동쪽으로 건너가 무사.',
              '[녹색 안개] 보스가 초록 안개를 모음: 쉬지 말고 등 뒤로.',
              '[녹색 안개] 앞쪽 270도가 터짐: 등 뒤에서 무사.'
            ],
            seq: [
              { s: '탑 + 폭탄', cast: '봄버리안 봄', by: BB, form: FLB, mv: TWI, bm: { [BB]: { to: C0, leap: 1 } }, face: 0, mk: [] },
              { s: '밀림', cast: '폭발', by: BB, face: 0, kb: KBT([[TW4.D3, ['D3']], [TW4.D4, ['D4']], [TW4.D2, ['D2']], [TW4.D1, ['D1']]], 146) },
              { s: '짧은 것', cast: '자폭', by: FU, mv: CLU([-40, -40]), face: 0 },
              { s: '긴 것', cast: '자폭', by: FU + '#5', mv: CLU([66, -16]), face: 0 },
              { s: '안개 모으기', cast: '녹색 안개', by: BB, mv: BACK, face: 0 },
              { s: '앞 270도', cast: '녹색 안개', by: BB, face: 0 }
            ],
            roles: RL(), sw: { 1: '긴 심지 쪽 모서리로 밀리는 탑을 고르면 움직일 거리가 가장 짧음.' },
            kp: ['밀림 → 긴 심지 → 터진 자리 → 등 뒤'] }
        ] }
    ])),
    GL: [
      ['후려갈기기', '어느 쪽이 안전해?', '빛나지 않는 팔 쪽 · 가운데는 위험.'],
      ['녹색 안개', '어디로?', '보스 등 뒤 90도.'],
      ['봄버리안 봄', '어디에 서?', '탑의 보스 쪽 끝 · 맞은편 대각으로.'],
      ['불붙은 봄', '무엇부터 터져?', '짧은 심지 먼저 · 3초 뒤 긴 심지.'],
      ['회전 불 뿜기', '어디서 시작해?', '첫 불 바로 뒤 → 첫 불 자리.']
    ],
    EV: [
      ['ar3n0', 18, '비열한 내리치기 ×4', 'aoe', null, 0, 2],
      ['ar3n0', 28, '비열한 주먹질', 'tb', 'T1', 1, 2],
      ['ar3n1', 90, '폭발', 'kb', null, 0, 3],
      ['ar3n2', 218, '비열한 화염', 'stack', null, 1, 2],
      ['ar3n2', 225, '비열한 내리치기 ×6', 'aoe', null, 1, 3],
      ['ar3n2', 294, '비열한 화염', 'stack', null, null, 0],
      ['ar3n2', 301, '비열한 내리치기 ×6', 'aoe', null, null, 0],
      ['ar3n2', 343, '비열한 내리치기 ×6', 'aoe', null, null, 0],
      ['ar3n2', 358, '비열한 주먹질', 'tb', 'T1', null, 0],
      ['ar3n2', 382, '폭발', 'kb', null, 4, 2],
      ['ar3n2', 401, '비열한 화염', 'stack', null, null, 0],
      ['ar3n2', 408, '비열한 내리치기 ×6', 'aoe', null, null, 0],
      ['ar3n2', 423, '비열한 주먹질', 'tb', 'T1', null, 0]
    ],
    SRC: SRCS(false),
    VID: [],
    audit: '라이트헤비급 3(일반) 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 989 아르카디아 선수권: 라이트헤비급 3 · 브루트 봄버(BNpcName 13356) · 불붙은 봄(13357) · 비열한 내리치기(93D6 · 93D7) · 비열한 주먹질(93D5 6m) · 비열한 후려갈기기(9AD4~9AD7 폭 34m) · 녹색 안개(93B5 270도) · 봄버리안 봄(93B2) · 폭발(93B3 4m) · 대폭발(93B4) · 회전 불 뿜기(93D0 · 93D1 · 9B58 · 9B59 60도) · 불붙은 봄(93B6) · 자폭(93B8 · 93B9 8m) · 도핑(93BE) · 연속 후려갈기기(9ADC~9ADF · 9AE4~9AE7) · 비열한 화염(9428 · 9429 6m) · 회전 지옥불 뿜기(9B42 · 9B43 · 9B5A · 9B5B) · 봄 세례(93CD 8m · 93CE 8~16m · 93CF 16~24m · 968D 6m).'
      + ' 자료: 영문 위키(설명 · 순서) · 공개 타임라인(cactbot r3n) · 공개 모듈(M03N: 후려갈기기 띠가 가운데를 5m 넘음 · 탑 자리 ±6m · 넉백 22m · 폭탄 순서) · 일본 공략 글(피하는 법).'
      + ' 확인 못 함: 폭탄 여덟 개가 놓이는 자리(그림은 영웅의 한국 시트 그림과 같은 자리) · 탑을 밟는 사람(일반은 정해진 자리 없음 → 딜러 예시) · 첫 불의 방향과 벽 · 빛나는 팔(무작위 → 예시) · 검붉은 원 자리(무작위) · 징 순서는 영웅 시트 그림 예시(시트의 A~D 는 7m, 그림은 사람을 가리지 않게 조금 바깥).'
      + ' 엔진 바람: 한쪽 팔만 도는 후려갈기기 동작.'
  });

  /* =========================== 영웅 =========================== */
  const GN = ['T1', 'H1', 'D1', 'D3'], GE = ['T2', 'H2', 'D2', 'D4'];
  const DEB = GO(R8, [RED, RED, RED, RED, SKY, SKY, SKY, SKY]); // 탱커 · 힐러 = 짧은 조(빨강) · 딜러 = 긴 조(파랑) 예시
  // 양팔 후려갈기기 자리
  const L8O = CLK(82, 100), L8I = CLK(42, 52), L4O = DIAP(84, 98), L4I = DIAP(36, 50);
  const X8 = (sq, k, o = {}) => Object.entries({ T1: 0, D4: 45, H2: 90, D2: 135, T2: 180, D1: 225, H1: 270, D3: 315 }).map(([r, a]) => CN(C0, a, 45, sq, k, sq, S({ ok: [r], c: ORA }, o)));
  const X4 = (sq, k, o = {}) => [[315, ['T1', 'D3']], [45, ['H2', 'D4']], [135, ['T2', 'D2']], [225, ['H1', 'D1']]].map(([a, r]) => CN(C0, a, 20, sq, k, sq, S({ ok: r, c: ORA }, o)));
  // 강타: 보스가 보는 벽(북쪽 예시)에 착지 → 반대쪽 끝 → 산개 / 짝
  const DVB = [0, -78], DVS = GO(R8, [[-9, 76], [9, 76], [-42, 80], [42, 80], [-26, 76], [26, 76], [-18, 92], [18, 92]]);
  const DV8 = { T1: [0, -95], T2: [0, -48], D1: [-51, -92], D2: [51, -92], D3: [-74, -10], D4: [74, -10], H1: [-34, 26], H2: [34, 26] };
  const DV4 = { T1: [-42, -92], D1: [-56, -86], T2: [42, -92], D2: [56, -86], H1: [-64, 4], D3: [-52, -6], H2: [64, 4], D4: [52, -6] };
  const DVP = [['T1', 'D1'], ['T2', 'D2'], ['H1', 'D3'], ['H2', 'D4']].map(([a, b]) => MID(DV4, a, b));
  // 봄버리안 봄(영웅): 4인 탑 남북 · 2인 탑 대각 · 8인 탑 가운데 (반지름 4m · 11m 자리)
  const B4 = [[0, -73], [0, 73]], B2 = [[73, -73], [73, 73], [-73, 73], [-73, -73]];
  const B4P = { T1: [7, -61], D1: [11, -49], T2: [-7, -61], D2: [-11, -49], H1: [-7, 61], D3: [-11, 49], H2: [7, 61], D4: [11, 49] };
  const B2P = { T1: [66, 66], D1: [56, 56], T2: [-66, 66], D2: [-56, 56], H1: [-66, -66], D3: [-56, -56], H2: [66, -66], D4: [56, -56] };
  const B8P = GO(R8, [[-20, -8], [-8, -20], [-17, -17], [6, -16], [-16, 6], [-6, -6], [5, -3], [-2, 8]].map(v => [-v[0], -v[1]]));
  const RT = v => [v[1], -v[0]]; // 남북 → 서동으로 돌림
  const BHD = GO(R8, [[-72, -79], [-88, -66], [-64, -93], [-94, -79], [-79, -93], [-83, -79], [-94, -93], [-75, -65]].map(v => [-v[0], -v[1]]));
  // 태그매치: 사슬에 맞는 자리 → 마지막 안전한 모서리
  const TG1 = { T1: [-14, -52], D1: [-32, -52], H1: [-46, -68], D3: [-62, -52], T2: [46, -8], D2: [46, 12], H2: [64, -16], D4: [64, 6] };
  const TG2 = { T1: [-42, -60], D1: [-42, -78], H1: [-58, -78], D3: [-60, -94], T2: [12, 48], D2: [32, 48], H2: [12, 66], D4: [32, 66] };
  const SWC = CLU([-62, 60]), NEC = CLU([64, -66]);
  // 0식 불붙은 봄: 먼저 터지는 넷 = 긴 심지 쪽 산개 · 나머지 = 보스 발밑
  const F1 = { T1: [-66, 0], T2: [0, -66], H1: [-47, -92], H2: [-89, -73], D1: [-18, -4], D2: [-4, -18], D3: [-26, -19], D4: [-18, -27] };
  const F2 = { D1: [-14, 58], D2: [58, -14], D3: [-76, 78], D4: [79, -77], T1: [18, 4], T2: [4, 18], H1: [28, 17], H2: [17, 28] };
  // 도화선 지옥: 12시부터 시계 방향으로 짧은 심지(탱커 · 힐러 예시) · 긴 심지(딜러)
  const FFS = { T1: 0, T2: 135, H1: 270, H2: 315 }, FFL = { D1: 45, D2: 90, D3: 180, D4: 225 }, FFA = S(FFS, FFL);
  const FFP = Object.fromEntries(Object.entries(FFA).map(([r, a]) => [r, P(a, 47)])), FFW = Object.fromEntries(Object.entries(FFA).map(([r, a]) => [r, P(a, FFS[r] != null ? 47 : 60)]));
  const FFK = Object.keys(FFA), FFN = r => NM(SP, FFK.indexOf(r));
  const SPK = (g) => FFK.map((r, i) => ({ b: NM(SP, i), xy: P(FFA[r], i < 4 ? 74 : 96), r: 5, c: SPC, sq: 2, gq: g[i], nl: i ? 1 : 0, out: 'fade', pop: 1, look: C0 }));
  const FUSL = (g) => FFK.map((r, i) => ({ z: 'band', a: P(FFA[r], 14), b: P(FFA[r], i < 4 ? 72 : 94), w: 3, k: 'shade', c: '#e0a040', sq: 1, gq: g[i], fall: 0 }));
  // 봄버리안 스페셜 뒤 산개 · 짝
  const SPW = DIAP(38, 52), SPO = DIAP(84, 98), SPI = DIAP(20, 33);
  const SX8 = { T1: [-9, -34], D3: [-74, -73], D4: [56, -76], H2: [88, -42], D2: [37, -16], T2: [30, 27], D1: [-20, 28], H1: [-74, 56] };
  const SX4 = { T1: [-16, -30], D3: [-28, -40], D1: [-18, 28], H1: [-30, 38], T2: [38, 20], D2: [50, 10], H2: [72, -58], D4: [60, -70] };
  const SXP = [['T1', 'D3'], ['H1', 'D1'], ['T2', 'D2'], ['H2', 'D4']].map(([a, b]) => MID(SX4, a, b));
  // 봄 세례(부착): 첫 쌍 = 북서 · 남동, 둘째 쌍 = 북동 · 남서 (가운데에서 7.5m)
  const RA = [[-50, -50], [50, 50]], RB = [[50, -50], [-50, 50]];
  const RING = (L, i, sq, k = 'bad', gq) => L.map(p => i ? DN(p, 53.3 * i, 53.3 * (i + 1), sq, k, gq) : ZC(p, 53.3, sq, k, gq, { clip: 1 }));
  const NEW = GO(R8, [[56, -76], [70, -66], [58, -90], [84, -62], [70, -80], [84, -76], [72, -94], [94, -88]]);
  const CTR = { T1: [-4, -21], D1: [-21, -4], D3: [-23, -23], D2: [21, 4], T2: [4, 21], H2: [23, 23], D4: [32, 12], H1: [12, 32] };
  const E1 = { T1: [5, -46], T2: [-5, 46], H1: [-56, 54], H2: [92, 90], D1: [-46, 5], D2: [46, -5], D3: [-92, -92], D4: [56, -54] };
  const E2 = { T1: [-3, -40], T2: [3, 40], H1: [-90, 90], H2: [50, 50], D1: [-40, -3], D2: [40, 3], D3: [-50, -50], D4: [90, -90] };

  H.add({
    key: 'arls3', raid: '아르카디아 선수권: 라이트헤비급(영웅) 3', en: ['aac light-heavyweight m3 (savage)', 'm3s', 'r3s'], names: ['아르카디아 선수권: 라이트헤비급(영웅) 3', '라이트헤비급 영웅 3층'], lv: 100,
    BC: { [BB]: BBC, [GH]: GHC, [FU]: FUC, [SP]: SPC },
    ov: { title: '한눈에 보는 라이트헤비급(영웅) 3', one: '브루트 봄버. 기술 이름의 4 · 8과 몸에 붙은 불을 보고 짝 · 산개를 바꾸는 레이드',
      lines: ['**8갈래 · 8폭발** = 저마다 산개 · **4갈래 · 4폭발** = 둘씩', '**몸에 불** = 안쪽 안전 · 넉백 / **불 없음** = 바깥 안전 · 거리 감쇠', '**태그매치** = 내 사슬에는 맞고 다른 쪽은 피하기', '**도화선 지옥** = 한 명씩 차례로 끄기'],
      wipe: '사슬 분신에 안 맞음 · 심지를 한꺼번에 끔 · 둘레의 불 · 약 11분 15초 격노',
      text: '한 변 30m 네모 링 · 둘레는 불. 양팔 후려갈기기 · 강타(짝 / 산개) → 봄버리안 봄 세 번 밀리기 → 도핑 → 태그매치 · 0식 불붙은 봄 → 도화선 지옥 → 두 번째 도핑 · 봄버리안 스페셜 → 불붙은 봄 + 태그매치 → 불붙은 봄 부착 + 회전 지옥불 → 봄버리안 봄 두 번째 → 세 번째 도핑 · 궁극의 봄버리안 스페셜 → 격노.',
      flow: [['기본', '양팔 후려갈기기 · 강타', '4 = 둘씩 · 8 = 산개', BBC], ['폭탄', '봄버리안 봄', '4인 → 2인 → 8인 탑', FUC], ['사슬', '태그매치 · 체인 데스매치', '내 사슬에는 맞기', GHC], ['심지', '0식 · 도화선 지옥', '짧은 조 먼저', SPC], ['마지막', '스페셜 · 회전 · 격노', '원 → 도넛 → 넉백', TBC]] },
    PH: LINK(FIX([
      { id: 'ar3s0', name: '준비 · 기본', color: BBC,
        wake: '한 변 30m 네모 링 · 둘레의 불에 닿으면 화상. 도핑 때마다 내리치기 · 주먹질이 4타 → 6타 → 8타로 늘어남.',
        cards: [
          { h: '준비 · 추천 징 · 비열한 내리치기 = 전체 네 번', en: 'Waymarks · Brutal Impact', cast: '비열한 내리치기',
            d: [...D0()],
            cap: '한 변 30m 네모 링 · 추천 징(예시): A~D = 북동남서 · 1~4 = 북동부터 시계 방향 대각 · 비열한 내리치기 = 전체 피해 네 번 → 도핑 뒤 여섯 번 → 두 번째 도핑 뒤 여덟 번',
            start: HOME,
            steps: [
              '[추천 징] A~D = 북동남서 · 1~4 = 북동부터 시계 방향 대각(예시): 산개 = 탱커 · 힐러 십자, 딜러 대각.',
              '[비열한 내리치기] 피할 수 없는 전체 피해가 네 번: 경감을 켜고 맞는 동안 광역 치유를 이어 감.'
            ],
            seq: [
              { s: '징 · 산개', mv: CLK(48, 60), tg: TGT(BB), face: 'T1' },
              { s: '전체 네 번', cast: '비열한 내리치기', by: BB, mv: HOME, face: 'T1', tint: FLASH, hits: { n: 4 }, mk: [] }
            ],
            roles: [['', '경감'], ['', '경감'], ['광역 치유', ''], ['광역 치유', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['4타 → 6타 → 8타'] },

          { h: '비열한 주먹질 = 탱커 둘이 네 번 나눠 맞기', en: 'Knuckle Sandwich', cast: '비열한 주먹질',
            d: [...D0(), ON('T1', [-7, -44], 40, 2, 'buf', 2, { c: ORA })],
            cap: '비열한 주먹질 = 적개심 1위 탱커에게 반지름 6m 물리 피해 네 번 → 두 탱커가 함께 맞고 나머지는 떨어져 섬',
            start: 0,
            steps: [
              '[비열한 주먹질] T1에게 표식(예시): 두 탱커가 보스 앞에 모이고 나머지는 남쪽으로 떨어짐.',
              '[비열한 주먹질] 반지름 6m 가 네 번 이어짐: 탱커 둘이 끝까지 붙어서 나눠 맞음.'
            ],
            seq: [
              { s: '표식', cast: '비열한 주먹질', by: BB, mv: S(HOME, { T1: [-7, -44], T2: [7, -44] }), face: 'T1', mk: ['T1'], mkc: TBC },
              { s: '네 번', cast: '비열한 주먹질', by: BB, face: 'T1', hits: { n: 4, on: ['T1', 'T2'] }, mk: ['T1'], mkc: TBC }
            ],
            roles: [['T2와 겹치기', '방어 기술'], ['T1과 겹치기', '방어 기술'], ['두 탱커 회복', '보호막'], ['두 탱커 회복', '보호막'], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['끝까지 함께'] },

          { h: '8갈래 양팔 후려갈기기: 첫 번째는 바깥 + 여덟 방향 산개', en: 'Octuple Lariat (Out) · Blazing Lariat', cast: '8갈래 양팔 후려갈기기',
            d: [...D0(), ZC(C0, 66.7, 2, 'warn'), ZC(C0, 66.7, 3, 'bad'), ...X8(3, 'bad')],
            cap: '양팔 후려갈기기 = 몸에 불이 없으면 반지름 10m 바깥이 안전 → 동시에 불타는 후려갈기기: 8갈래 = 저마다 45도 부채꼴 · 4갈래 = 둘씩 20도 부채꼴 → 첫 번째는 언제나 바깥이 안전 · 그림은 8갈래',
            start: 0,
            steps: [
              '[8갈래 양팔 후려갈기기] 이름의 숫자를 읽음: 8 = 저마다 산개(4 = 둘씩).',
              '[자리 잡기] 보스 몸에 불이 없음: 반지름 10m 밖에서 여덟 방향으로 흩어짐.',
              '[불타는 후려갈기기] 발밑 원과 한 사람씩 부채꼴이 함께 터짐: 옆 사람과 겹치지 않게 제자리.'
            ],
            seq: [
              { s: '이름 확인', cast: '8갈래 양팔 후려갈기기', by: BB, mv: CLK(48, 60), face: 0, mk: [] },
              { s: '바깥으로', cast: '8갈래 양팔 후려갈기기', by: BB, mv: L8O, face: 0 },
              { s: '원 + 여덟', cast: '불타는 후려갈기기', by: BB, face: 0, mk: R8, mkc: ORA }
            ],
            roles: [['북쪽', ''], ['남쪽', ''], ['서쪽', ''], ['동쪽', ''], ['남서쪽', ''], ['남동쪽', ''], ['북서쪽', ''], ['북동쪽', '']],
            sw: { 2: '터지는 순간 서 있는 방향으로 부채꼴이 나감 → 미리 멈춰 서기.' },
            kp: ['첫 번째 = 바깥'] },

          { h: '4폭발 강타: 첫 번째는 거리 감쇠 → 둘씩 모이기', en: 'Quadroboom Dive (Proximity) · Diveboom', cast: '4폭발 강타',
            d: [...D0(), ZC(DVB, 135, 2, 'bad', 2, { falloff: 1, clip: 1 }), ...PZ(DVP, 33.3, 4)],
            cap: '강타 = 보스가 보는 쪽 벽으로 뛰어내림 · 몸에 불이 없으면 가까울수록 아픈 거리 감쇠 → 반대쪽 끝에서 피한 뒤 3초 안에 보스 쪽으로 돌아와 강타 폭발(반지름 5m) · 4폭발 = 둘씩(T1·D1 / T2·D2 / H1·D3 / H2·D4) · 8폭발 = 저마다 산개 · 북쪽은 예시',
            start: 0,
            steps: [
              '[4폭발 강타] 보스가 북쪽 벽을 봄(예시): 모두 반대쪽 남쪽 끝으로 감.',
              '[4폭발 강타] 북쪽 벽에 뛰어내림: 가까울수록 크게 다치니 남쪽 끝에서 받음.',
              '[자리 잡기] 곧바로 보스 쪽으로 달려감: 탱커와 근딜은 보스 양옆 · 힐러와 원딜은 서쪽과 동쪽.',
              '[강타 폭발] 둘씩 나눠 맞음: 네 짝의 원이 서로 겹치지 않게.'
            ],
            seq: [
              { s: '반대쪽으로', cast: '4폭발 강타', by: BB, mv: DVS, face: 0, mk: [] },
              { s: '거리 감쇠', cast: '4폭발 강타', by: BB, bm: { [BB]: { to: DVB, leap: 1 } }, face: 0 },
              { s: '둘씩', mv: DV4, face: 'T1' },
              { s: '강타 폭발', cast: '강타 폭발', by: BB, face: 'T1', mk: DP, mkc: GRN }
            ],
            roles: [['북서', ''], ['북동', ''], ['서쪽', ''], ['동쪽', ''], ['북서', ''], ['북동', ''], ['서쪽', ''], ['동쪽', '']],
            sw: { 1: '어중간한 거리에서 받으면 뒤이은 폭발을 버티지 못함 → 징 밖까지 확실히.' },
            kp: ['첫 번째 = 거리 감쇠'] }
        ] },

      { id: 'ar3s1', name: '봄버리안 봄', color: FUC,
        wake: '넷 → 둘 → 여덟이 밟는 탑이 차례로 터지며 세 번 밀림. 마지막은 보스가 있는 모서리로.',
        cards: [
          { h: '봄버리안 봄: 4인 탑 → 2인 탑 → 8인 탑 → 보스 뒤로', en: 'Barbarous Barrage → Murderous Mist', cast: '봄버리안 봄',
            d: [...D0({ xy: DVB }), ...B4.flatMap(p => TW(p, 26.7, 1, 2, '#ffa030')), ...B2.flatMap(p => TW(p, 26.7, 1, 3, '#6ab0ff')), ...TW(C0, 26.7, 1, 4, '#ff6aa8'), CN([58, 58], 315, 270, 5, 'warn'), CN([58, 58], 315, 270, 6, 'bad')],
            cap: '탑이 3초 간격으로 터짐 · 4인 탑(북 · 남) = 23m, 2인 탑(대각 넷) = 19m, 8인 탑(가운데) = 15m 밀림 → 보스를 바라보고 T1·D1 / H1·D3 는 왼쪽 대각, T2·D2 / H2·D4 는 오른쪽 대각 → 가운데 → 보스가 뛴 모서리로 밀려 등 뒤에서 녹색 안개를 피함 · 동서로 생기면 북 → 서, 남 → 동',
            start: 0,
            steps: [
              '[봄버리안 봄] 탑 일곱 개가 한꺼번에 생김: 탱커와 근딜은 북쪽 · 힐러와 원딜은 남쪽 4인 탑으로.',
              '[폭발] 4인 탑이 터짐: 보스를 보고 T1·D1 / H1·D3 는 왼쪽, T2·D2 / H2·D4 는 오른쪽 대각 탑으로 밀림.',
              '[폭발] 2인 탑이 터짐: 탑의 안쪽에 서서 가운데 쪽으로 밀림.',
              '[폭발] 보스가 한 모서리로 뜀(예시: 남동): 여덟이 가운데 탑에 모여 보스가 있는 쪽으로 밀림.',
              '[녹색 안개] 보스가 링 안쪽을 보고 안개를 모음: 보스 등 뒤 모서리로 돌아 들어감.',
              '[녹색 안개] 앞쪽 270도가 터짐: 등 뒤 모서리에서 무사.'
            ],
            seq: [
              { s: '4인 탑', cast: '봄버리안 봄', by: BB, mv: B4P, bm: { [BB]: { to: C0, leap: 1 } }, face: 0, mk: [] },
              { s: '첫 폭발', cast: '폭발', by: BB, face: 0, kb: [{ from: B4[0], d: 153, who: ['T1', 'T2', 'D1', 'D2'], arrow: true }, { from: B4[1], d: 153, who: ['H1', 'H2', 'D3', 'D4'], arrow: true }] },
              { s: '둘째 폭발', cast: '폭발', by: BB, mv: B2P, face: 0, kb: [[B2[1], ['T1', 'D1']], [B2[2], ['T2', 'D2']], [B2[3], ['H1', 'D3']], [B2[0], ['H2', 'D4']]].map(([p, who]) => ({ from: p, d: 126, who, arrow: true })) },
              { s: '셋째 폭발', cast: '폭발', by: BB, mv: B8P, bm: { [BB]: { to: [58, 58], leap: 1 } }, face: 315, kb: { dir: 135, d: 100, arrow: true } },
              { s: '등 뒤로', cast: '녹색 안개', by: BB, mv: BHD, face: 315 },
              { s: '앞 270도', cast: '녹색 안개', by: BB, face: 315 }
            ],
            roles: [['북쪽 → 왼쪽', ''], ['북쪽 → 오른쪽', ''], ['남쪽 → 왼쪽', ''], ['남쪽 → 오른쪽', ''], ['북쪽 → 왼쪽', ''], ['북쪽 → 오른쪽', ''], ['남쪽 → 왼쪽', ''], ['남쪽 → 오른쪽', '']],
            sw: { 1: '정확히 45도로 밀리면 둘레의 불까지 감 → 그보다 좁은 각으로 맞은편 모서리 탑을 겨냥.' },
            kp: ['4인 → 2인 → 8인', '마지막 = 보스 쪽'] }
        ] },

      { id: 'ar3s2', name: '도핑 1 · 태그매치', color: TBC,
        wake: '몸에 불이 붙은 판정이 섞임. 도핑 뒤 첫 후려갈기기는 언제나 안쪽 · 첫 강타는 언제나 넉백.',
        cards: [
          { h: '도핑 → 4갈래 양팔 후려갈기기: 몸에 불 = 안쪽 + 둘씩', en: 'Doping Draught · Quadruple Lariat (In)', cast: '4갈래 양팔 후려갈기기',
            d: [...D0({ xy: [58, 58] }), DN(C0, 66.7, 200, 2, 'warn'), DN(C0, 66.7, 200, 3, 'bad'), ...X4(3, 'bad')],
            cap: '도핑 뒤로 보스 몸에 불이 붙으면 반대로 반지름 10m 안쪽이 안전 → 4갈래 = 둘씩 대각에서 20도 부채꼴을 나눠 맞음(T1·D3 북서 · H2·D4 북동 · T2·D2 남동 · H1·D1 남서) · 도핑 뒤 첫 번째는 언제나 안쪽',
            start: 0,
            steps: [
              '[도핑] 보스의 몸집이 커짐: 이제부터 내리치기와 주먹질이 여섯 번으로 늘어남.',
              '[4갈래 양팔 후려갈기기] 두 팔에 불이 붙음: 10m 안쪽으로 들어가 대각마다 둘씩.',
              '[불타는 후려갈기기] 10m 바깥이 모두 터지고 짝마다 부채꼴 하나: 둘이 같은 방향에서 나눠 맞음.'
            ],
            seq: [
              { s: '도핑', cast: '도핑', by: BB, mv: HOME, bm: { [BB]: { to: C0, leap: 1 } }, form: { [BB]: '도핑' }, face: 'T1', mk: [] },
              { s: '불 = 안쪽', cast: '4갈래 양팔 후려갈기기', by: BB, mv: L4I, form: { [BB]: '도핑불' }, face: 0 },
              { s: '도넛 + 네 짝', cast: '불타는 후려갈기기', by: BB, face: 0, mk: DP, mkc: GRN }
            ],
            roles: [['북서', ''], ['남동', ''], ['남서', ''], ['북동', ''], ['남서', ''], ['남동', ''], ['북서', ''], ['북동', '']],
            sw: { 1: '산개 자리에서 탱커 · 힐러만 시계 반대쪽으로 한 칸 옮기면 짝 자리가 됨.' },
            kp: ['불 = 안쪽', '4 = 둘씩'] },

          { h: '8폭발 강타: 몸에 불 = 넉백 → 저마다 산개', en: 'Octoboom Dive (Knockback) · Diveboom', cast: '8폭발 강타',
            d: [...D0(DOP), ...SPZ(DV8, 33.3, 4)],
            cap: '몸에 불이 붙은 강타 = 뛰어내린 자리에서 25m 넉백 → 넉백 방지 기술로 제자리에서 버티거나, 떨어질 자리 바로 앞에서 비스듬히 밀림 → 3초 뒤 강타 폭발: 8폭발 = 저마다 반지름 5m · 그림은 D3·D4 만 밀리는 예시 · 도핑 뒤 첫 번째는 언제나 넉백',
            start: 0,
            steps: [
              '[8폭발 강타] 두 팔에 불이 붙고 북쪽을 봄(예시): 미리 산개 자리로 감 · 넉백 방지가 없는 사람은 북쪽 가까이로.',
              '[8폭발 강타] 북쪽 벽에 뛰어내리며 25m 넉백: 넉백 방지를 켠 사람은 제자리, D3·D4 는 남쪽 모서리로 밀림.',
              '[자리 잡기] 밀린 사람이 서쪽 · 동쪽으로 돌아옴: T1은 보스 뒤 벽 끝, D1·D2 는 보스 양옆 끝.',
              '[강타 폭발] 저마다 반지름 5m: 남의 원에 들지 않게 제자리.'
            ],
            seq: [
              { s: '불 = 넉백', cast: '8폭발 강타', by: BB, mv: S(DV8, { T1: [0, -97], D3: [-7.3, -61.6], D4: [7.3, -61.6], T2: [0, -46] }), form: { [BB]: '도핑불' }, face: 0, mk: [] },
              { s: '넉백 25m', cast: '8폭발 강타', by: BB, bm: { [BB]: { to: DVB, leap: 1 } }, face: 0, kb: { from: DVB, d: 166, who: ['D3', 'D4'], resist: ['T1', 'T2', 'H1', 'H2', 'D1', 'D2'], arrow: true } },
              { s: '산개', mv: DV8, face: 'T1' },
              { s: '강타 폭발', cast: '강타 폭발', by: BB, face: 'T1', mk: R8, mkc: ORA }
            ],
            roles: [['보스 뒤 벽 끝', '넉백 방지'], ['보스 앞', '넉백 방지'], ['남서', '넉백 방지'], ['남동', '넉백 방지'], ['보스 왼쪽 끝', '넉백 방지'], ['보스 오른쪽 끝', '넉백 방지'], ['서쪽', ''], ['동쪽', '']],
            sw: { 1: '정남쪽으로 곧게 밀리면 바닥이 가장 짧음 → 살짝 비스듬히.' },
            kp: ['불 = 넉백', '8 = 산개'] },

          { h: '태그매치 → 체인 데스매치: 내 사슬에는 맞기 → 모서리로', en: 'Tag Team · Chain Deathmatch · Lariat Combo', cast: '체인 데스매치',
            d: [...D0(S(DOP, { xy: DVB })), { b: GH, xy: [0, -98], r: 9, c: GHC, sq: 1, look: C0 }, { b: GH + '#2', xy: [98, 0], r: 9, c: GHC, sq: 1, look: C0, nl: 1 },
              ...GN.map(r => TE(r, GH, TG1[r], [0, -98], 2, 2, SKY)), ...GE.map(r => TE(r, GH + '#2', TG1[r], [98, 0], 2, 2, ORA)),
              LAR('W', 2, 'warn', 2, { c: '#6ab0ff' }), LAR('S', 2, 'warn', 2, { c: ORA }), LAR('W', 3, 'bad', 3, { ok: GN, c: '#4a90e0' }), LAR('S', 3, 'bad', 3, { ok: GE, c: ORA }), LAR('E', 4, 'warn', 4, { c: '#6ab0ff' }), LAR('N', 4, 'warn', 4, { c: ORA }), LAR('E', 5, 'bad', 5, { c: '#4a90e0' }), LAR('N', 5, 'bad', 5, { c: ORA })],
            cap: '분신 둘이 이웃한 두 벽에 섬 → 저마다 한 분신과 사슬로 이어짐(내 사슬만 보임) → 내 분신의 첫 돌진에는 반드시 맞고 다른 분신은 피함 · 안 맞으면 사망 → 두 번째 돌진은 처음에 둘 다 휩쓴 모서리가 안전 · 그림은 북쪽(T1 H1 D1 D3) · 동쪽(T2 H2 D2 D4) 분신에 걸린 예시',
            start: 0,
            steps: [
              '[태그매치] 분신 둘이 북쪽과 동쪽 벽에 나타남(예시): 어느 두 벽인지 확인.',
              '[체인 데스매치] 저마다 한 분신과 사슬로 이어짐: 북쪽 조는 북서쪽, 동쪽 조는 동쪽으로 · 다른 분신의 빛나는 팔은 피해서.',
              '[연속 후려갈기기] 두 분신이 함께 돌진: 내 사슬에는 맞고 다른 쪽은 피함 → 사슬이 풀림.',
              '[자리 잡기] 처음에 둘 다 휩쓴 남서 모서리로 모두 모임: 두 번째 돌진은 반대쪽을 휩쓺.',
              '[연속 후려갈기기] 두 번째 돌진: 남서 모서리에서 무사.'
            ],
            seq: [
              { s: '분신 둘', cast: '태그매치', by: BB, mv: HOME, bm: { [BB]: { to: C0, leap: 1 } }, form: { [BB]: '도핑' }, face: 0, mk: [] },
              { s: '사슬', cast: '체인 데스매치', by: BB, mv: TG1, face: 0, form: { [GH]: '오른팔', [GH + '#2']: '왼팔' }, uface: { [GH]: 180, [GH + '#2']: 270 }, mk: R8, mkc: GO(R8, [SKY, ORA, SKY, ORA, SKY, ORA, SKY, ORA]) },
              { s: '첫 돌진', cast: '연속 후려갈기기', by: GH, face: 0, bm: { [GH]: [0, 98], [GH + '#2']: [-98, 0] }, uface: { [GH]: 180, [GH + '#2']: 270 }, mk: [] },
              { s: '모서리로', mv: SWC, face: 0, form: { [GH]: '오른팔', [GH + '#2']: '왼팔' }, uface: { [GH]: 0, [GH + '#2']: 90 } },
              { s: '둘째 돌진', cast: '연속 후려갈기기', by: GH, face: 0, bm: { [GH]: [0, -98], [GH + '#2']: [98, 0] }, uface: { [GH]: 0, [GH + '#2']: 90 } }
            ],
            roles: RL(), sw: { 1: '사슬은 자기 것만 보이니 남을 따라가면 안 됨 → 내 분신의 팔과 다른 분신의 팔을 직접 확인.' },
            kp: ['내 사슬 = 맞기', '둘 다 맞은 모서리 = 다음 안전'] },

          { h: '0식 불붙은 봄: 짧은 심지 조 먼저 산개 → 자리 바꾸기', en: 'Final Fusedown', cast: '0식 불붙은 봄',
            d: [...D0(DOP), ...BMB(1, 3, 5), ...BLT(SHT, 2, 'warn'), ...BLT(SHT, 3), ...SPZ(GO(TH, TH.map(r => F1[r])), 40, 3, RED), ...BLT(LNG, 4, 'warn'), ...BLT(LNG, 5), ...SPZ(GO(DP, DP.map(r => F2[r])), 40, 5, SKY)],
            cap: '폭탄 여덟 + 모두의 몸에도 심지 · 탱커와 힐러 / 딜러 가운데 한쪽이 짧은 심지 → 긴 심지 셋이 모인 모서리를 북쪽으로 보고 짧은 조가 그쪽에 산개(반지름 6m) · 긴 조는 보스 발밑 → 5초 뒤 자리를 바꿔 긴 조가 반대쪽에 산개 · 그림은 북서에 모이고 탱커와 힐러가 짧은 예시',
            start: 0,
            steps: [
              '[0식 불붙은 봄] 폭탄 여덟과 몸의 심지를 확인: 긴 심지 셋이 모인 모서리를 찾음(예시: 북서).',
              '[자리 잡기] 짧은 조는 북서쪽으로 흩어짐: 탱커는 보스 가까운 두 곳 · 힐러는 모서리 양옆 · 긴 조는 보스 발밑 북서쪽.',
              '[자폭] 짧은 심지 폭탄과 짧은 조의 몸이 함께 터짐: 반지름 6m 안에 다른 사람이 없게.',
              '[자리 바꾸기] 짧은 조와 긴 조가 서로 바뀜: 짧은 조는 보스 발밑으로 · 긴 조는 방금 폭탄이 터진 남동쪽 바깥으로.',
              '[자폭] 긴 심지 폭탄과 긴 조의 몸이 터짐: 근딜은 보스 가까운 두 곳 · 원딜은 양 끝 모서리.'
            ],
            seq: [
              { s: '심지 확인', cast: '0식 불붙은 봄', by: BB, form: FLB, mv: HOME, face: 'T1', mk: R8, mkc: DEB },
              { s: '짧은 조 산개', mv: F1, face: 315, mk: TH, mkc: RED },
              { s: '짧은 것', cast: '자폭', by: FU, face: 315, mk: TH, mkc: RED },
              { s: '자리 바꾸기', mv: F2, face: 135, mk: DP, mkc: SKY },
              { s: '긴 것', cast: '자폭', by: FU + '#5', face: 135, mk: DP, mkc: SKY }
            ],
            roles: [['보스 왼쪽', ''], ['보스 오른쪽', ''], ['모서리 옆', ''], ['모서리 옆', ''], ['남쪽', ''], ['동쪽', ''], ['남서 끝', ''], ['북동 끝', '']],
            sw: { 1: '보스 정가운데는 폭탄 끝에 걸림 → 발밑에서도 긴 심지 쪽으로 붙어 섬.' },
            kp: ['긴 심지 셋 = 북쪽', '짧은 조 먼저'] }
        ] },

      { id: 'ar3s3', name: '도화선 지옥', color: SPC,
        wake: '심지 여덟 개를 한 명씩 차례로 끔. 끌 때마다 전체 피해 + 마법 저항 감소 2초.',
        cards: [
          { h: '도화선 지옥: 짧은 조 넷 → 긴 조 넷, 12시부터 시계 방향으로 끄기', en: 'Fusefield · Bombarian Flame · Mana Explosion', cast: '도화선 지옥',
            d: [...D0(DOP), ZC(C0, 33.3, 1, 'bad', 6, { fall: 0 }), ...FUSL([3, 4, 4, 4, 5, 6, 6, 6]), ...SPK([3, 4, 4, 4, 5, 6, 6, 6])],
            cap: '보스에게 이어진 심지 여덟(짧은 넷 · 긴 넷) + 봄버리움: 짧은 조 26초 · 긴 조 44초 → 자기 차례에 타들어 오는 마염에 닿으면 마력 폭발로 꺼짐 → 전체 피해와 마법 저항 감소 2초 → 회복한 뒤 다음 사람 · 순서: T1 → T2 → H1 → H2 / D1 → D2 → D3 → D4 · 가운데 반지름 5m 는 화상 · 그림은 탱커와 힐러가 짧은 예시',
            start: 0,
            steps: [
              '[도화선 지옥] 보스에게서 심지 여덟 개가 뻗고 발밑 5m 가 불바다가 됨: 가운데에서 나와 여덟 방향으로.',
              '[봄버리안 파이어] 심지 끝에 마염이 붙음: 12시부터 시계 방향으로 짧은 심지에 짧은 조, 긴 심지에 긴 조가 섬.',
              '[마력 폭발] T1이 마염에 닿아 첫 심지를 끔: 전체 피해 · 모두 마법 저항이 2초 동안 떨어짐.',
              '[마력 폭발] 전체 피해를 회복하며 T2 → H1 → H2 차례로 끔: 두 명이 한꺼번에 닿으면 버티지 못함.',
              '[마력 폭발] 긴 조 차례: D1이 시계 방향의 첫 긴 심지를 끔 · 끌 때마다 전체 피해.',
              '[마력 폭발] 전체 피해를 회복하며 D2 → D3 → D4 까지 모두 끔: 하나라도 보스에게 닿으면 도화선 전소로 전멸.'
            ],
            seq: [
              { s: '심지 여덟', cast: '도화선 지옥', by: BB, mv: Object.fromEntries(Object.entries(FFA).map(([r, a]) => [r, P(a, 60)])), face: 0, mk: [] },
              { s: '마염', cast: '봄버리안 파이어', by: BB, mv: FFW, face: 0, mk: R8, mkc: DEB, bm: Object.fromEntries(FFK.map((r, i) => [FFN(r), P(FFA[r], i < 4 ? 62 : 90)])) },
              { s: 'T1', cast: '마력 폭발', by: SP, face: 0, mk: ['T1'], mkc: RED, tint: FLASH, bm: S({ [FFN('T1')]: P(0, 48) }, Object.fromEntries(['T2', 'H1', 'H2'].map(r => [FFN(r), P(FFA[r], 58)]))) },
              { s: 'T2 · H1 · H2', cast: '마력 폭발', by: SP + '#2', face: 0, mk: ['T2', 'H1', 'H2'], mkc: RED, tint: FLASH, hits: { n: 3 }, bm: S(Object.fromEntries(['T2', 'H1', 'H2'].map(r => [FFN(r), P(FFA[r], 48)])), Object.fromEntries(DP.map(r => [FFN(r), P(FFA[r], 76)]))) },
              { s: 'D1', cast: '마력 폭발', by: SP + '#5', face: 0, mk: ['D1'], mkc: SKY, tint: FLASH, bm: { [FFN('D1')]: P(45, 61) } },
              { s: 'D2 · D3 · D4', cast: '마력 폭발', by: SP + '#6', face: 0, mk: ['D2', 'D3', 'D4'], mkc: SKY, tint: FLASH, hits: { n: 3 }, bm: Object.fromEntries(['D2', 'D3', 'D4'].map(r => [FFN(r), P(FFA[r], 61)])) }
            ],
            roles: [['첫째', ''], ['둘째', ''], ['셋째', '광역 치유'], ['넷째', '광역 치유'], ['다섯째', ''], ['여섯째', ''], ['일곱째', ''], ['여덟째', '']],
            sw: { 3: '디버프가 사라지고 회복이 들어온 것을 본 뒤 닿아도 시간은 넉넉함.' },
            kp: ['한 명씩', '짧은 조 → 긴 조'] }
        ] },

      { id: 'ar3s4', name: '도핑 2 · 스페셜', color: PUR,
        wake: '두 번째 도핑. 내리치기 · 주먹질이 여덟 번으로 늘고, 봄버리안 스페셜은 열 번 가까이 이어서 맞음.',
        cards: [
          { h: '봄버리안 스페셜: 전체 다섯 번 → 밖 → 안 → 전체', en: 'Bombarian Special', cast: '봄버리안 스페셜',
            d: [...D0(DOP), ZC(C0, 66.7, 2, 'warn'), ZC(C0, 66.7, 3, 'bad'), DN(C0, 40, 267, 4, 'bad')],
            cap: '이름이 4폭발 / 8폭발 봄버리안 스페셜인지 먼저 읽음 → 전체 피해 다섯 번 → 반지름 10m 원 → 보스 발밑 6m 안만 안전한 도넛 → 전체 피해 → 넉백으로 이어짐',
            start: 0,
            steps: [
              '[봄버리안 스페셜] 전체 피해가 다섯 번 이어짐: 대각 짝 자리에서 기다리며 경감과 회복을 이어 감.',
              '[자리 잡기] 다섯 번째 피해에 맞춰 바깥으로 나감: 반지름 10m 밖.',
              '[봄버리안 스페셜] 발밑 10m 원이 터짐: 바깥에서 무사.',
              '[봄버리안 스페셜] 곧바로 도넛: 원이 터진 순간 보스 발밑 6m 안으로 뛰어듦.',
              '[봄버리안 스페셜] 전체 피해 한 번 더: 발밑에서 맞고 바로 회복.'
            ],
            seq: [
              { s: '전체 다섯 번', cast: '봄버리안 스페셜', by: BB, mv: SPW, bm: { [BB]: { to: C0 } }, face: 0, tint: FLASH, hits: { n: 5 }, mk: [] },
              { s: '밖으로', cast: '봄버리안 스페셜', by: BB, mv: SPO, face: 0 },
              { s: '원', cast: '봄버리안 스페셜', by: BB, face: 0 },
              { s: '도넛', cast: '봄버리안 스페셜', by: BB, mv: SPI, face: 0 },
              { s: '전체', cast: '봄버리안 스페셜', by: BB, face: 0, tint: FLASH }
            ],
            roles: RL(), sw: { 3: '원과 도넛 사이가 약 2.5초 → 원 바로 바깥에 붙어 있으면 여유가 있음.' },
            kp: ['밖 → 안'] },

          { h: '8폭발 봄버리안 스페셜: 대각으로 밀린 뒤 저마다 산개', en: 'Octoboom Bombarian Special · Bombariboom', cast: '8폭발 봄버리안 스페셜',
            d: [...D0(DOP), ZC(C0, 53.3, 1, 'warn'), ZC(C0, 53.3, 2, 'bad'), ...SPZ(SX8, 33.3, 3)],
            cap: '보스가 뛰어올랐다 가운데로 떨어지며 반지름 8m 원 + 10m 넉백 → 대각 모서리로 밀림 → 봄버리안 폭발: 8폭발 = 저마다 반지름 5m · 탱커와 근딜은 보스 곁으로, 힐러와 원딜은 모서리에서 벌어짐',
            start: 0,
            steps: [
              '[8폭발 봄버리안 스페셜] 가운데에 8m 원 예고: 원 바로 바깥, 대각 짝 자리에 섬.',
              '[넉백] 보스가 가운데로 떨어지며 10m 밀림: 바닥이 가장 긴 대각 모서리로.',
              '[봄버리안 폭발] 저마다 반지름 5m: 탱커와 근딜은 보스 곁 네 곳 · 힐러와 원딜은 모서리에서 갈라섬.'
            ],
            seq: [
              { s: '대각 자리', cast: '8폭발 봄버리안 스페셜', by: BB, mv: DIAP(58, 70), face: 0, mk: [] },
              { s: '넉백', cast: '봄버리안 스페셜', by: BB, face: 0, bm: { [BB]: { to: C0, leap: 1 } }, tint: FLASH, kb: { from: C0, d: 66, arrow: true, t: 0.5 } },
              { s: '여덟 산개', cast: '봄버리안 폭발', by: BB, mv: SX8, face: 0, mk: R8, mkc: ORA }
            ],
            roles: [['보스 북쪽', ''], ['보스 남동', ''], ['남서 끝', ''], ['북동 동쪽', ''], ['보스 남서', ''], ['보스 동쪽', ''], ['북서 끝', ''], ['북동 북쪽', '']],
            sw: { 1: '십자 방향으로 밀리면 둘레의 불에 닿음 → 반드시 대각.' },
            kp: ['대각으로 밀리기', '8 = 산개'] },

          { h: '4폭발 봄버리안 스페셜: 대각으로 밀린 뒤 둘씩', en: 'Quadroboom Bombarian Special · Bombariboom', cast: '4폭발 봄버리안 스페셜',
            d: [...D0(DOP), ZC(C0, 53.3, 1, 'bad'), ...PZ(SXP, 33.3, 3)],
            cap: '앞부분은 8폭발과 모두 같음 → 넉백 뒤 봄버리안 폭발만 둘씩 나눠 맞음(T1·D3 / H2·D4 / T2·D2 / H1·D1) · 탱커와 근딜이 낀 짝은 돌진으로 보스 곁에 붙어도 됨',
            start: 0,
            steps: [
              '[넉백] 이름이 4폭발이어도 넉백까지는 똑같음: 짝과 같은 대각 모서리로 밀림.',
              '[자리 잡기] 짝끼리 바로 붙음: 근접 직업이 있는 짝은 보스 곁, H2·D4 는 북동 모서리.',
              '[봄버리안 폭발] 둘씩 나눠 맞음: 네 짝의 원이 겹치지 않게.'
            ],
            seq: [
              { s: '넉백', cast: '4폭발 봄버리안 스페셜', by: BB, mv: DIAP(58, 70), face: 0, bm: { [BB]: { to: C0, leap: 1 } }, tint: FLASH, kb: { from: C0, d: 66, arrow: true, t: 0.7 }, mk: [] },
              { s: '둘씩', mv: SX4, face: 0 },
              { s: '네 짝', cast: '봄버리안 폭발', by: BB, face: 0, mk: DP, mkc: GRN }
            ],
            roles: [['북서 짝', ''], ['남동 짝', ''], ['남서 짝', ''], ['북동 짝', ''], ['남서 짝', ''], ['남동 짝', ''], ['북서 짝', ''], ['북동 짝', '']],
            sw: { 0: '시전 이름의 4 · 8 은 맨 처음에만 보임 → 읽자마자 음성이나 채팅으로 알려 두기.' },
            kp: ['4 = 둘씩'] },

          { h: '불붙은 봄 → 태그매치 2: 사슬과 안개를 함께 맞기', en: 'Fuses of Fury → Tag Team 2 + Murderous Mist', cast: '체인 데스매치',
            d: [...D0(DOP), ...BMB(1, 3, 4), ...BLT(SHT, 2, 'warn'), ...BLT(SHT, 3), ...BLT(LNG, 4), { b: GH, xy: [-98, 0], r: 9, c: GHC, sq: 2, look: C0 }, { b: GH + '#2', xy: [0, 98], r: 9, c: GHC, sq: 2, look: C0, nl: 1 },
              ...GN.map(r => TE(r, GH, TG2[r], [-98, 0], 2, 5, SKY)), ...GE.map(r => TE(r, GH + '#2', TG2[r], [0, 98], 2, 5, ORA)), ...R8.map(r => TE(r, BB, TG2[r], C0, 5, 5, GRN)), CN(C0, 90, 270, 5, 'warn', 5, { c: '#7ad060' }), LAR('N', 5, 'warn', 5, { c: '#6ab0ff' }), LAR('E', 5, 'warn', 5, { c: ORA }),
              CN(C0, 90, 270, 6, 'bad', 6, { c: '#5ab040', ok: R8 }), LAR('N', 6, 'bad', 6, { ok: GN, c: '#4a90e0' }), LAR('E', 6, 'bad', 6, { ok: GE, c: ORA }), LAR('S', 7, 'bad', 7, { c: '#4a90e0' }), LAR('W', 7, 'bad', 7, { c: ORA })],
            cap: '이번에는 사슬이 둘(내 분신 + 보스) → 폭탄을 피하는 사이 분신이 벽에 섬 → 내 분신의 첫 돌진과 보스의 녹색 안개(270도)에 함께 맞고 다른 분신은 피함 → 두 번째 돌진은 처음에 둘 다 휩쓴 모서리로 · 그림은 서쪽(T1 H1 D1 D3) · 남쪽(T2 H2 D2 D4) 분신에 걸린 예시',
            start: 0,
            steps: [
              '[불붙은 봄] 폭탄 여덟 개: 긴 심지가 모인 북서쪽에 모임(예시).',
              '[태그매치] 분신 둘이 서쪽과 남쪽 벽에 나타나고 사슬이 이어짐: 내 사슬이 어느 분신인지 먼저 확인.',
              '[자폭] 짧은 심지 넷이 터짐: 긴 심지 곁에서 무사.',
              '[자폭] 긴 심지 넷이 터짐: 짧은 심지가 터진 동쪽으로 옮겨 무사.',
              '[자리 잡기] 보스는 동쪽을 보고 안개를 모음: 등 뒤 서쪽이 아니라 안개 안에 서면서, 내 분신에는 맞고 다른 분신은 피하는 칸으로.',
              '[녹색 안개] 안개와 내 분신의 돌진에 함께 맞음: 두 사슬이 모두 풀림.',
              '[연속 후려갈기기] 처음에 둘 다 휩쓴 북동 모서리로 모임: 두 번째 돌진을 피함.'
            ],
            seq: [
              { s: '폭탄 여덟', cast: '불붙은 봄', by: BB, form: FLB, mv: CLU([-40, -34]), face: 'T1', mk: [] },
              { s: '분신 둘', cast: '태그매치', by: BB, face: 90, mk: [] },
              { s: '짧은 것', cast: '자폭', by: FU, face: 90 },
              { s: '긴 것', cast: '자폭', by: FU + '#5', mv: CLU([66, -16]), face: 90 },
              { s: '사슬 + 안개', cast: '체인 데스매치', by: BB, mv: TG2, face: 90, form: { [GH]: '왼팔', [GH + '#2']: '오른팔' }, uface: { [GH]: 90, [GH + '#2']: 0 }, mk: R8, mkc: GO(R8, [SKY, ORA, SKY, ORA, SKY, ORA, SKY, ORA]) },
              { s: '함께 맞기', cast: '녹색 안개', by: BB, face: 90, bm: { [GH]: [98, 0], [GH + '#2']: [0, -98] }, uface: { [GH]: 90, [GH + '#2']: 0 }, mk: [] },
              { s: '모서리', cast: '연속 후려갈기기', by: GH, mv: NEC, face: 90, bm: { [GH]: { to: [-98, 0], dl: 0.6 }, [GH + '#2']: { to: [0, 98], dl: 0.6 } }, uface: { [GH]: 270, [GH + '#2']: 180 } }
            ],
            roles: RL(), sw: { 4: '보스 등 뒤 90도에 들어가면 안개를 못 맞아 사망 → 옆이나 앞에 섬.' },
            kp: ['사슬 둘 = 둘 다 맞기'] }
        ] },

      { id: 'ar3s5', name: '회전 · 봄 2', color: ORA,
        wake: '몸에 붙은 심지는 자리로만 해결. 봄 세례와 도는 불을 읽어 안전한 곳을 옮겨 다님.',
        cards: [
          { h: '불붙은 봄 부착 → 회전 지옥불 뿜기 + 봄 세례', en: 'Fuse or Foe → Infernal Spin + Explosive Rain', cast: '불붙은 봄 부착',
            d: [...D0(DOP), CN(C0, 90, 60, 2, 'warn'), ...[[70, 110], [120, 160], [170, 210]].map(([a, b]) => AW(P(a, 34), P(b, 34), 2, 2, '#ffd040')), ...RING(RA, 0, 2, 'warn'), CN(C0, 90, 60, 3, 'bad'), ...RING(RA, 0, 3), ...RING(RA, 1, 4), ...SPC1(90, [1, 2, 3, 4, 5, 6], 4, 'bad'), ...SPC1(90, [7], 5, 'bad'), ...RING(RA, 2, 5), ...RING(RB, 0, 5), ...SPZ(GO(TH, TH.map(r => E1[r])), 40, 6, RED), ...RING(RB, 1, 7), ...RING(RB, 2, 8), ...SPZ(GO(DP, DP.map(r => E2[r])), 40, 8, SKY)],
            cap: '몸에 짧은 심지 · 긴 심지가 붙음 → 60도 불이 45도씩 여덟 번 돌고, 봄 세례는 대각 한 쌍에서 원 8m → 도넛 8~16m → 도넛 16~24m, 8초 뒤 다른 대각 쌍에서 되풀이 → 첫 불 뒤쪽에서 시작해 보스 곁으로, 이어서 정해진 산개 자리에서 심지 폭발(반지름 6m) 두 번 · 그림은 동쪽부터 시계 방향 · 북서와 남동이 먼저 터지는 예시',
            start: 0,
            steps: [
              '[불붙은 봄 부착] 몸에 심지가 붙음: 길이는 외우지 않아도 됨 · 첫 불의 방향부터 봄.',
              '[회전 지옥불 뿜기] 동쪽에 첫 불, 북서와 남동에 8m 원 예고(예시): 불의 뒤쪽이면서 원이 없는 북동 모서리로.',
              '[봄 세례] 첫 불과 첫 원 둘이 터짐: 북동에서 무사.',
              '[봄 세례] 도넛 8~16m: 두 원에서 가장 먼 북동 모서리로 더 들어가 피함 · 그동안 불은 반대편을 돌아 북쪽까지 옴.',
              '[봄 세례] 도넛 16~24m와 둘째 원 둘(북동 · 남서)이 한꺼번에: 마지막 불이 오기 전에 보스 곁으로 바짝 들어감.',
              '[폭발] 짧은 심지가 터짐(예시: 탱커와 힐러): 십자 = 탱커와 근딜 · 모서리 = 힐러와 원딜로 산개.',
              '[봄 세례] 둘째 쌍의 도넛 8~16m: 둘째 원이 터진 자리 안쪽 끝에 그대로 있으면 무사.',
              '[폭발] 마지막 도넛과 긴 심지: H1·D4 는 모서리 그대로 · H2·D3 는 안쪽으로 한 걸음 · 나머지는 보스 곁 산개.'
            ],
            seq: [
              { s: '심지 부착', cast: '불붙은 봄 부착', by: BB, mv: HOME, bm: { [BB]: { to: C0 } }, face: 'T1', mk: R8, mkc: DEB },
              { s: '첫 불 + 원', cast: '회전 지옥불 뿜기', by: BB, mv: CLU([62, -72]), face: 90, mk: [] },
              { s: '첫 원', cast: '봄 세례', by: BB, face: 90 },
              { s: '도넛 8~16m', cast: '봄 세례', by: BB, mv: NEW, face: 225 },
              { s: '보스 곁으로', cast: '봄 세례', by: BB, mv: CTR, face: 45 },
              { s: '짧은 심지', cast: '폭발', by: BB, mv: E1, face: 0, mk: TH, mkc: RED },
              { s: '도넛 8~16m', cast: '봄 세례', by: BB, face: 0, mk: [] },
              { s: '긴 심지', cast: '폭발', by: BB, mv: E2, face: 0, mk: DP, mkc: SKY }
            ],
            roles: [['북쪽', ''], ['남쪽', ''], ['남서', ''], ['남동', ''], ['서쪽', ''], ['동쪽', ''], ['북서', ''], ['북동', '']],
            sw: { 1: '첫 원이 있는 모서리는 피하고 원이 없는 대각 가운데 불의 뒤쪽을 고름.' },
            kp: ['불 뒤 + 원 없는 모서리', '산개 자리 고정'] },

          { h: '봄버리안 봄 2 → 연속 후려갈기기: 마지막은 빛나지 않는 팔 쪽으로', en: 'Barbarous Barrage 2 → Lariat Combo', cast: '봄버리안 봄',
            d: [...D0(DOP), ...B4.map(RT).flatMap(p => TW(p, 26.7, 1, 2, '#ffa030')), ...B2.flatMap(p => TW(p, 26.7, 1, 3, '#6ab0ff')), ...TW(C0, 26.7, 1, 4, '#ff6aa8'), LAR('W', 4, 'warn'), LAR('W', 5, 'bad'), LAR('E', 6, 'warn'), LAR('E', 7, 'bad')],
            cap: '밀리는 순서는 첫 번째와 같음 → 마지막 8인 탑 때 보스가 모서리가 아니라 한 벽의 가운데로 뛰고 팔이 빛남 → 빛나지 않는 팔 쪽 대각으로 밀림 → 돌진이 두 번 이어지니 두 번째 팔도 다시 확인 · 그림은 탑이 서쪽 · 동쪽에 생긴 예시',
            start: 0,
            steps: [
              '[봄버리안 봄] 4인 탑이 서쪽과 동쪽에 생김(예시): 탱커와 근딜은 서쪽 · 힐러와 원딜은 동쪽.',
              '[폭발] 4인 탑이 터짐: 보스를 보고 T1·D1 / H1·D3 는 왼쪽, T2·D2 / H2·D4 는 오른쪽 대각 탑으로.',
              '[폭발] 2인 탑이 터짐: 가운데 쪽으로 밀려 8인 탑으로 모임.',
              '[폭발] 보스가 북쪽 벽으로 뛰고 오른팔이 빛남(예시): 빛나지 않는 동쪽, 남동 대각으로 밀림.',
              '[연속 후려갈기기] 첫 돌진이 서쪽과 가운데를 휩쓺: 동쪽에서 무사.',
              '[두 번째 팔] 남쪽 벽에서 동쪽 팔이 빛남: 서쪽으로 건너감 · 서쪽 팔이면 그대로.',
              '[연속 후려갈기기] 두 번째 돌진: 서쪽 띠에서 무사.'
            ],
            seq: [
              { s: '4인 탑', cast: '봄버리안 봄', by: BB, mv: MAP(B4P, RT), face: 270, mk: [] },
              { s: '첫 폭발', cast: '폭발', by: BB, face: 270, kb: [{ from: RT(B4[0]), d: 153, who: ['T1', 'T2', 'D1', 'D2'], arrow: true }, { from: RT(B4[1]), d: 153, who: ['H1', 'H2', 'D3', 'D4'], arrow: true }] },
              { s: '둘째 폭발', cast: '폭발', by: BB, mv: MAP(B2P, RT), face: 270, kb: [[B2[1], ['T1', 'D1']], [B2[2], ['T2', 'D2']], [B2[3], ['H1', 'D3']], [B2[0], ['H2', 'D4']]].map(([p, who]) => ({ from: RT(p), d: 126, who, arrow: true })) },
              { s: '셋째 폭발', cast: '폭발', by: BB, mv: CLU([-2, -2]), bm: { [BB]: { to: [0, -86], leap: 1 } }, form: { [BB]: '도핑오른팔' }, face: 180, kb: { dir: 135, d: 100, arrow: true } },
              { s: '첫 돌진', cast: '연속 후려갈기기', by: BB, bm: { [BB]: [0, 86] }, face: 180 },
              { s: '두 번째 팔', mv: WSTR, face: 0 },
              { s: '둘째 돌진', cast: '연속 후려갈기기', by: BB, bm: { [BB]: [0, -86] }, face: 0 }
            ],
            roles: [['서쪽 → 왼쪽', ''], ['서쪽 → 오른쪽', ''], ['동쪽 → 왼쪽', ''], ['동쪽 → 오른쪽', ''], ['서쪽 → 왼쪽', ''], ['서쪽 → 오른쪽', ''], ['동쪽 → 왼쪽', ''], ['동쪽 → 오른쪽', '']],
            sw: { 3: '가운데로 밀리기 전에 보스가 어느 벽에 섰는지 먼저 봄 → 팔은 그다음.' },
            kp: ['마지막 = 빛나지 않는 팔 쪽'] }
        ] },

      { id: 'ar3s6', name: '도핑 3 · 격노', color: '#b03030',
        wake: '세 번째 도핑 뒤 마지막 연속 공격. 약 11분 15초에 전멸.',
        cards: [
          { h: '도핑 3 → 궁극의 봄버리안 스페셜 → 격노', en: 'Special Bombarian Special (enrage)', cast: '궁극의 봄버리안 스페셜',
            d: [...D0(S(DOP, { xy: [0, -86] })), ZC(C0, 66.7, 3, 'bad'), DN(C0, 40, 267, 4, 'bad')],
            cap: '세 번째 도핑 → 궁극의 봄버리안 스페셜 = 봄버리안 스페셜과 같은 순서로 전체 피해 다섯 번 → 10m 원 → 6m 안 도넛 → 전체 피해 → 마지막 한 방으로 전멸 · 시전부터 약 20초 · 전투 시작 약 11분 15초',
            start: 0,
            steps: [
              '[도핑] 세 번째 도핑: 피해가 없는 시간이니 체력을 가득 채우고 남은 공격 기술을 준비.',
              '[궁극의 봄버리안 스페셜] 전체 피해 다섯 번: 남은 경감을 모두 나눠 쓰며 공격을 이어 감.',
              '[궁극의 봄버리안 스페셜] 발밑 10m 원: 바깥으로.',
              '[궁극의 봄버리안 스페셜] 도넛: 발밑 6m 안으로.',
              '[궁극의 봄버리안 스페셜] 전체 피해 한 번 더: 회복하면서 끝까지 공격.',
              '[격노] 마지막 한 방이 떨어지면 전멸: 그 전에 처치.'
            ],
            seq: [
              { s: '도핑', cast: '도핑', by: BB, mv: HOME, bm: { [BB]: { to: C0, leap: 1 } }, form: { [BB]: '도핑' }, face: 'T1', mk: [] },
              { s: '전체 다섯 번', cast: '궁극의 봄버리안 스페셜', by: BB, mv: SPW, face: 0, tint: FLASH, hits: { n: 5 } },
              { s: '원', cast: '궁극의 봄버리안 스페셜', by: BB, mv: SPO, face: 0 },
              { s: '도넛', cast: '궁극의 봄버리안 스페셜', by: BB, mv: SPI, face: 0 },
              { s: '전체', cast: '궁극의 봄버리안 스페셜', by: BB, face: 0, tint: FLASH },
              { s: '격노', cast: '궁극의 봄버리안 스페셜', by: BB, face: 0, tint: { c: '#7a1018', a: 0.34 }, form: { [BB]: '도핑불' } }
            ],
            roles: [['', '남은 경감'], ['', '남은 경감'], ['광역 치유', ''], ['광역 치유', ''], ['', '남은 경감'], ['', '남은 경감'], ['', '남은 경감'], ['', '남은 경감']],
            sw: { 1: '힐러는 다섯 번을 버틸 만큼만 회복하고 공격을 섞음.' },
            kp: ['약 11분 15초 = 전멸'] }
        ] }
    ])),
    GL: [
      ['8갈래 · 4갈래', '숫자가 뭐야?', '8 = 저마다 · 4 = 둘씩.'],
      ['몸에 불', '뭐가 달라져?', '후려갈기기는 안쪽 · 강타는 넉백.'],
      ['체인 데스매치', '맞아야 해?', '내 사슬 분신에는 꼭 맞기.'],
      ['0식 불붙은 봄', '북쪽이 어디야?', '긴 심지 셋이 모인 모서리.'],
      ['봄버리움', '언제 꺼?', '내 차례에 마염에 닿기 · 한 명씩.'],
      ['봄버리안 스페셜', '순서는?', '전체 5번 → 밖 → 안 → 전체 → 넉백.']
    ],
    EV: [
      ['ar3s0', 11, '비열한 내리치기 ×4', 'aoe', null, 0, 2],
      ['ar3s0', 21, '비열한 주먹질 ×4', 'tb', 'T1', 1, 2],
      ['ar3s0', 38, '불타는 후려갈기기', 'big', null, 2, 3],
      ['ar3s0', 52, '강타 폭발', 'big', null, 3, 4],
      ['ar3s0', 60, '비열한 내리치기 ×4', 'aoe', null, null, 0],
      ['ar3s1', 87, '폭발 ×3', 'kb', null, 0, 2],
      ['ar3s2', 143, '불타는 후려갈기기', 'stack', null, 0, 3],
      ['ar3s2', 154, '강타(넉백)', 'kb', null, 1, 2],
      ['ar3s2', 158, '강타 폭발', 'big', null, 1, 4],
      ['ar3s2', 166, '비열한 내리치기 ×6', 'aoe', null, null, 0],
      ['ar3s2', 178, '비열한 주먹질 ×6', 'tb', 'T1', null, 0],
      ['ar3s2', 214, '연속 후려갈기기', 'big', null, 2, 3],
      ['ar3s2', 226, '불타는 후려갈기기', 'big', null, null, 0],
      ['ar3s2', 234, '비열한 내리치기 ×6', 'aoe', null, null, 0],
      ['ar3s2', 265, '심지 폭발 1', 'big', null, 3, 3],
      ['ar3s2', 270, '심지 폭발 2', 'big', null, 3, 5],
      ['ar3s2', 281, '강타 폭발', 'big', null, null, 0],
      ['ar3s3', 305, '마력 폭발 ×8 시작', 'aoe', null, 0, 3],
      ['ar3s3', 354, '비열한 주먹질 ×6', 'tb', 'T1', null, 0],
      ['ar3s4', 391, '봄버리안 스페셜 ×5', 'aoe', null, 0, 1],
      ['ar3s4', 405, '봄버리안 스페셜', 'aoe', null, 0, 5],
      ['ar3s4', 410, '봄버리안 스페셜(넉백)', 'kb', null, 1, 2],
      ['ar3s4', 414, '봄버리안 폭발', 'big', null, 1, 3],
      ['ar3s4', 457, '녹색 안개 · 후려갈기기', 'big', null, 3, 6],
      ['ar3s4', 473, '강타 폭발', 'big', null, null, 0],
      ['ar3s4', 483, '비열한 내리치기 ×8', 'aoe', null, null, 0],
      ['ar3s4', 496, '비열한 주먹질 ×8', 'tb', 'T1', null, 0],
      ['ar3s5', 536, '심지 폭발 1', 'big', null, 0, 6],
      ['ar3s5', 541, '심지 폭발 2', 'big', null, 0, 8],
      ['ar3s5', 546, '불타는 후려갈기기', 'big', null, null, 0],
      ['ar3s5', 554, '비열한 내리치기 ×8', 'aoe', null, null, 0],
      ['ar3s5', 584, '폭발 ×3', 'kb', null, 1, 2],
      ['ar3s5', 613, '비열한 주먹질 ×8', 'tb', 'T1', null, 0],
      ['ar3s6', 655, '궁극의 봄버리안 스페셜', 'aoe', null, 0, 2]
    ],
    SRC: SRCS(true),
    VID: [],
    audit: '라이트헤비급(영웅) 3 새로 씀(황금 레이드). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 990 아르카디아 선수권: 라이트헤비급(영웅) 3 · 브루트 봄버(BNpcName 13356) · 불붙은 봄(13357) · 브루트 봄버의 환영(13358) · 마염(13446) · 비열한 내리치기(9425 · 9426) · 비열한 주먹질(9423 · 9424 6m) · 8갈래 / 4갈래 양팔 후려갈기기(93D8~93DB · 93E8~93EB 10m) · 불타는 후려갈기기(93DC 45도 · 93DD 20도) · 8폭발 / 4폭발 강타(93DE~93E1 · 93EC · 93ED · 93F5 · 93F6) · 강타 폭발(93E2 · 93E3 5m) · 봄버리안 봄(93FB) · 폭발(968E · 93FC · 968F 4m) · 녹색 안개(93FE · 9BD7 270도) · 도핑(9407 · 9427 · 9998) · 태그매치(93E7) · 체인 데스매치(93E5 · 디버프 4019) · 연속 후려갈기기(9B34~9B37 · 9BED~9BF0 · 9AE8~9AF3) · 0식 불붙은 봄(9406) · 자폭(9401 · 9402 8m) · 폭발(9404 · 9405 6m) · 도화선 지옥(93EE) · 봄버리안 파이어(93EF) · 봄버리움(디버프 4020) · 마력 폭발(93F3) · 도화선 전소(93F2) · 8폭발 / 4폭발 봄버리안 스페셜(9752 · 940A) · 봄버리안 스페셜(940B~9414) · 봄버리안 폭발(9753 · 9754 5m) · 불붙은 봄 부착(9403) · 회전 지옥불 뿜기(941C~941E · 9BAF · 9B5B 60도) · 봄 세례(9416~941B) · 궁극의 봄버리안 스페셜(942B~9435).'
      + ' 자료: 영문 위키(영웅 · 처리) · 공개 타임라인(cactbot r3s) · 공개 모듈(BossmodReborn M03S: 부채꼴 45도 / 20도 · 넉백 23m · 19m · 15m · 25m · 10m · 봄 세례 중심과 4초 간격) · 한국 공략 시트(시각 · 산개 / 짝 / 강타 / 0식 / 도화선 순서 / 회전 산개 그림) · 일본 공략 글(넉백 방향 · 태그매치 안전지대).'
      + ' 자료끼리 다른 것: 0식 불붙은 봄의 기준 북쪽이 한국 시트 = 긴 심지 셋이 모인 쪽, 일본 = 따로 떨어진 긴 심지 → 한국 쪽을 따름 · 짝 구성도 한국 시트 기준.'
      + ' 확인 못 함: 거리 감쇠가 약해지는 정확한 거리(그림은 약 20m) · 넉백 강타가 시작되는 정확한 점(그림은 보스가 내려선 자리) · 마염이 타들어 오는 빠르기 · 심지의 정확한 길이 · 벽 · 팔 · 모서리 · 심지 배치는 무작위라 그림은 예시 · 영상 공략은 자동 접근이 막혀 보지 못함.'
      + ' 엔진 바람: 한쪽 팔만 도는 후려갈기기 동작 · 디버프 남은 시간 표시 · 심지가 타들어 가며 짧아지는 줄.'
  });
})();
