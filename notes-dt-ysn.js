/* notes-dt-ysn.js — 절 요성난무 (Dancing Mad (Ultimate))
 * 열쇠 ysn · 페이즈 ysn1~ysn5 · lv 100. notes-hw.js 의 JamHW 틀로 등록.
 *   ysn1 1단계 케프카 · ysn2 2단계 케프카(신) · ysn3 3단계 카오스 · 엑스데스 · ysn4 4단계 케프카 · 세 보스 협공 · ysn5 5단계 케프카(마신)
 * 자료: 한섭 게임 데이터(ContentFinderCondition 1094 · BNpcName 6052 · 6055 · 7131 · 7132 · 7691 · Action BA94~C654 무렵 · Status 1382 · 1600~1604 · 3004~3006 · 4192 · 4194 · 4876~5082 · 5541~5548)
 *       · 한국 공대 공략 시트 3곳(글 · 자리 그림 · 시각표) · 한국 연습 시뮬레이터(미터 단위 자리) · 영문 · 일문 글 공략 · 공개 타임라인과 공개 모듈(번호 · 순서 · 판정 크기)
 * 지형: 둥근 발판 · 반지름 20m = 100 (1m = 5) · 징은 가운데에서 약 13m = 66
 * 규칙: 줄마다 3D 한 장면 — 카드의 S = [줄, 장면, 「왜?」] 를 CARD 가 steps / seq / sw 로 풂 · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1
 *       · 주황(buf) 장판 = 맡은 사람이 일부러 맞는 범위 · 빨강(bad) = 피하는 범위 · 카드끼리 이어짐(H.chain)
 *       · 가장자리 밖으로 넘치는 원은 clip:1 로 자르고, 걷는 길이 보스 · 블랙홀 몸을 뚫으면 둘레로 돌림(CUT) */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const KF = '케프카', ST = '신들의 상', CH = '카오스', EX = '엑스데스', NEO = '네오 엑스데스', RF = '불 고리', RI = '얼음 고리', RT = '번개 고리', ORB = '진위 구슬', EYE = '석상의 눈', PO = '보라 구슬', YO = '노랑 구슬', TRI = '트라인', XF = '불 크리스탈', XW = '물 크리스탈', XA = '바람 크리스탈', BH = '블랙홀', HAND = '큰 손', FOOT = '큰 발';
  const BC = { [KF]: '#b03a5a', [ST]: '#8a8478', [CH]: '#3a6a8a', [EX]: '#3a5aa0', [NEO]: '#6a5a4a', [RF]: '#e06a3a', [RI]: '#4aa0e0', [RT]: '#9a6ae0', [ORB]: '#4a80d0', [EYE]: '#8a5ab0', [PO]: '#9a5ad0', [YO]: '#d0a030', [TRI]: '#d0a030', [XF]: '#e0503a', [XW]: '#3a80e0', [XA]: '#2eae78', [BH]: '#3a2a5a', [HAND]: '#c0a890', [FOOT]: '#b03a5a' };
  const BR = { [KF]: 15, [ST]: 26, [CH]: 13, [EX]: 11, [NEO]: 17, [RF]: 27, [RI]: 27, [RT]: 27, [ORB]: 5, [EYE]: 11, [PO]: 13, [YO]: 13, [TRI]: 22, [XF]: 7, [XW]: 7, [XA]: 7, [BH]: 6, [HAND]: 11, [FOOT]: 12 };
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'], TH = ['T1', 'T2', 'H1', 'H2'], DD = ['D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#fff0c0', a: 0.18 }, DARK = { c: '#6a4a9a', a: 0.18 }, FIRE = { c: '#ff9a5a', a: 0.16 }, WATER = { c: '#7ab8ff', a: 0.16 }, MAD = { c: '#e07ac0', a: 0.16 };
  const ORA = '#e0a030', RED = '#e0503a', YEL = '#e8c030', BLU = '#4a90e0', GRN = '#3ab070', PUR = '#9a5ad0', CY = '#5ac8ff', GRY = '#9aa4b8', PNK = '#e070b0', ICE = '#6ac0f0', THU = '#a070f0';

  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1), M = v => r1(v * 5), C0 = [0, 0];
  const P = (a, d, o = C0) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const ANG = (from, to) => r1((Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180 / Math.PI + 360) % 360);
  const SQ = (sq, gq) => sq ? { sq, gq: gq || sq } : {};
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, SQ(sq, gq), o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, SQ(sq, gq), o);
  const DN = (xy, a, b, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1: a, r2: b, k, clip: 1 }, SQ(sq, gq), o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, SQ(sq, gq), o);
  const LINE = (from, dir, len, w, sq, k, gq, o) => BQ(from, P(dir, len, from), w, sq, k, gq, o);
  const HIT = (xy, rr, sq, o = {}) => ZC(xy, rr, sq, 'buf', o.gq || sq, Object.assign({ c: ORA, fall: 0 }, o));      // 맡은 사람이 맞는 원
  const TOW = (xy, r, sq, gq, c = YEL) => Array.from({ length: gq - sq + 1 }, (_, i) => ZC(xy, r, sq + i, 'buf', sq + i, { c, fall: 0 }));   // 탑: 서 있는 구간 + 밟는 장면(장면마다 하나씩)
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const U = (n, xy, o = {}) => { const b = n.replace(/#\d+$/, ''); return Object.assign({ b: n, xy, r: BR[b], c: BC[b] }, /#/.test(n) ? { nl: 1 } : {}, o); };
  const TE = (a, b, pa, pb, sq, gq, c = YEL) => Object.assign({ te: [pa, pb], teP: [a, b], c }, SQ(sq, gq));
  const TGT = n => Object.fromEntries(R8.map(x => [x, n]));
  const LM = o => ({ mk: Object.fromEntries(Object.entries(o).map(([r, v]) => [r, v[0]])), mkc: Object.fromEntries(Object.entries(o).map(([r, v]) => [r, v[1]])) });   // 머리 위 글자 + 색
  const MK = (rs, t, c) => LM(Object.fromEntries(rs.map(r => [r, [t, c]])));
  const KB = (who, dir, d) => ({ who: [].concat(who), dir, d, wall: false, arrow: true });
  const A8 = (c, s = 9) => Object.fromEntries(R8.map((r, i) => { const q = [[-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1], [-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]][i]; return [r, [r1(c[0] + q[0] * s), r1(c[1] + q[1] * s)]]; }));   // 여덟 명 모임
  const G4 = (list, c, s = 6) => Object.fromEntries(list.map((r, i) => [r, [r1(c[0] + [-1, 1, -1, 1][i] * s), r1(c[1] + [-1, -1, 1, 1][i] * s)]]));       // 네 명 모임
  const CIR = (list, c, s = 8) => Object.fromEntries(list.map((r, i) => [r, P(i * 360 / list.length, s, c)]));
  const R0 = o => R8.map(r => o[r] || ['', '']);
  const CARD = c => { const S = c.S; delete c.S; c.steps = S.map(x => x[0]); c.seq = S.map(x => x[1]); const w = {}; S.forEach((x, i) => { if (x[2]) w[i] = x[2]; }); if (Object.keys(w).length) c.sw = w; return c; };
  const DEAL = PH => { PH.forEach(ph => ph.cards.forEach(CARD)); return PH; };
  // 카드 마무리(모든 카드에 한 번): ① 걷는 길이 보스 · 블랙홀 · 크리스탈 몸(r 6 이상 · 진위 고리와 트라인은 빼고)을 뚫으면 둘레를 돌아가는 경로점을 넣음 ② 경기장 밖으로 넘치는 장판은 clip:1 로 자름(사람을 따라다니는 원은 그 장면의 사람 자리에서)
  const CUT = PH => {
    const pts = v => !v || v === 'home' ? [] : Array.isArray(v) ? (Array.isArray(v[0]) || (v[0] && v[0].at) ? v.map(x => pts(x)[0]) : [v.pol ? P(v[0], v[1]) : v]) : v.to !== undefined ? pts(v.to) : v.at ? [P(v.at[0], v.at[1])] : v.xy ? [v.xy] : [];
    const end = v => { const q = pts(v); return q[q.length - 1] || null; }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], A = d.find(o => o && o.arena === 'rect'), cur = {}, AT = [];
      const out = p => A ? Math.max(Math.abs(p[0]) - (A.w || 64), Math.abs(p[1]) - (A.h || 96)) : Math.hypot(p[0], p[1]) - 100;
      const U = d.filter(o => o && o.b && (o.r || 11) >= 6 && !o.on && !/고리|트라인|큰 발/.test(o.b) && end(o)).map(o => ({ n: String(o.b), p: end(o), r: o.r || 11, sq: o.sq || 0, gq: o.gq == null ? 99 : o.gq }));
      const unit = k => U.find(u => u.n === k);
      const go = (a, b, obs, dep) => { if (dep > 4) return [b]; let hit = null; const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; if (L2 < 16) return [b];
        obs.forEach(O => { const R = Math.min(O.r + 5, dist(a, O.c) - 0.5, dist(b, O.c) - 0.5); if (R < O.r * 0.75) return;
          const t = Math.max(0, Math.min(1, ((O.c[0] - a[0]) * dx + (O.c[1] - a[1]) * dy) / L2)), q = [a[0] + dx * t, a[1] + dy * t], D = dist(q, O.c); if (t > 0.01 && t < 0.99 && D < R - 0.6 && (!hit || t < hit.t)) hit = { O, R, t, q, D }; });
        if (!hit) return [b];
        const L = Math.sqrt(L2), n = hit.D < 0.5 ? [-dy / L, dx / L] : [(hit.q[0] - hit.O.c[0]) / hit.D, (hit.q[1] - hit.O.c[1]) / hit.D], at = s => [+(hit.O.c[0] + n[0] * s).toFixed(1), +(hit.O.c[1] + n[1] * s).toFixed(1)];
        const w = [1.14, -1.14, 1.7, -1.7].map(k => at(hit.R * k)).find(w => out(w) <= -5 && !obs.some(O => O !== hit.O && dist(w, O.c) < O.r)) || at(hit.R * 1.14); return [...go(a, w, obs, dep + 1), ...go(w, b, obs, dep + 1)]; };
      d.forEach(o => { if (o && o.z && o.k === 'safe' && o.gq >= (c.seq || []).length) delete o.gq; }); // 마지막 장면의 함께 맞기 원은 끝까지 보임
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
  const MARKS = [['A', 0], ['2', 45], ['B', 90], ['3', 135], ['C', 180], ['4', 225], ['D', 270], ['1', 315]].map(([m, a]) => ({ m, xy: P(a, 66) }));

  /* 진위 고리: 보스를 두른 고리 둘. t = '진짜' | '가짜' */
  const RING = (n, t, sq, gq, xy = C0) => U(n, xy, { md: t, sq, gq, nl: 1, out: 'fade' });
  /* 널리널리 블리자가: 마주 보는 90° 부채꼴 둘 (a = 한쪽 방향) */
  const BLZ = (a, sq, k = 'bad', gq) => [a, a + 180].map(x => CQ(C0, x, 90, 100, sq, k, gq, { c: k === 'bad' ? '#4a9ae0' : '#8ac8f0' }));
  /* 찌릿찌릿 선더가: 폭 10m 직선 둘. a = 뻗는 방향, s = 가운데 옆 한 칸이 놓이는 쪽(+1 / -1) */
  const THD = (a, s, sq, k = 'bad', gq) => [[0, 50], [-100, -50]].map(([p, q]) => { const m = P(a + 90, s * (p + q) / 2); return BQ(P(a, 130, m), P(a + 180, 130, m), 50, sq, k, gq, { c: k === 'bad' ? '#9a5ae0' : '#c0a0f0' }); });
  const STU = (o = {}) => U(ST, [0, -140], Object.assign({ face: 180, env: 1 }, o));

  /* ================= 1단계: 케프카 ================= */
  const HOME1 = { T1: [0, -34], T2: [-26, -22], D1: [-22, 24], D2: [22, 24], H1: [-12, 46], H2: [12, 46], D3: [-40, 40], D4: [40, 40] };
  const ROW1 = { T1: [-34, -8], T2: [-34, 8], H1: [-50, -8], H2: [-50, 8], D1: [34, -8], D2: [34, 8], D3: [50, -8], D4: [50, 8] };
  const SP1 = { T1: [-6, -31], T2: [-31, -6], H1: [-53, -53], H2: [-91, -6], D1: [6, 31], D2: [31, 6], D3: [53, 53], D4: [91, 6] };       // 북서 · 남동이 안전할 때 산개
  const LINE8 = { T1: [-13.5, 24], T2: [-40, 4], H1: [-67, 4], H2: [-93, 4], D1: [13.5, 24], D2: [40, 4], D3: [67, 4], D4: [93, 4] };
  const PUD = (xy, sq, gq) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => ZC([xy[0] + x * 4, xy[1] + y * 4], 25, sq, 'bad', gq, { c: '#8a4ad0' }));
  const N12 = [0, -50], S12 = [0, 50];
  const SPN = l => ({ [l[2]]: [-62, -54], [l[3]]: [62, -54], [l[1]]: [-48, 2], [l[0]]: [48, 2] }), SPS = l => ({ [l[0]]: [-48, -2], [l[1]]: [48, -2], [l[2]]: [-58, 58], [l[3]]: [58, 58] });
  const HALF = (s, sq, k = 'bad') => BQ([s * 50, -100], [s * 50, 100], 100, sq, k, sq, { c: s > 0 ? '#d8b030' : '#8a4ad0' });   // 반쪽 공격: 동(+1) · 서(-1)
  /* 화살표 열여섯: [자리, 방향] — 칸마다 가운데 쪽 화살표에서 시작해 네 개를 돌아 나옴 */
  const ARW = { 1: [[-60, -60, 180], [-60, -30, 180], [-30, -30, 0], [-30, -60, 270]], 2: [[60, -60, 270], [30, -60, 270], [30, -30, 90], [60, -30, 0]], 3: [[60, 60, 0], [60, 30, 0], [30, 30, 180], [30, 60, 90]], 4: [[-60, 60, 90], [-30, 60, 90], [-30, 30, 270], [-60, 30, 180]] };
  const AR1 = ([x, y, a], sq, gq) => ({ z: 'arrow', a: P(a + 180, 10, [x, y]), b: P(a, 10, [x, y]), w: 13, k: 'warn', c: '#f0b040', sq, gq });
  const ARS = (is, sq, gq) => [1, 2, 3, 4].flatMap(q => is.map(i => AR1(ARW[q][i], sq, gq)));
  const TEL = i => ({ D3: ARW[1][i ? 1 : 0], D4: ARW[2][i ? 1 : 0], D2: ARW[3][i ? 1 : 0], D1: ARW[4][i ? 1 : 0], T1: ARW[1][i ? 3 : 2], T2: ARW[2][i ? 3 : 2], H2: ARW[3][i ? 3 : 2], H1: ARW[4][i ? 3 : 2] });
  const TPOS = i => Object.fromEntries(Object.entries(TEL(i)).map(([r, [x, y]]) => [r, [x, y]]));
  const FIX = { D3: [-45, -45], D4: [45, -45], H1: [-45, 45], H2: [45, 45], T1: [-23, -23], T2: [23, -23], D1: [-23, 23], D2: [23, 23] };
  const SP3 = { D4: [4, -62], D3: [-62, 4], H2: [70, 4], H1: [4, 70], T1: [-39, 31], T2: [39, 39], D1: [-31, -31], D2: [31, -39] };       // 마지막 산개(직선이 북동 → 남서로 뻗을 때, 경계에 선 저마다가 가까운 안전한 줄 쪽으로 1m)

  /* ================= 2단계 자리: 탑 두 개의 가운데 방향 c 를 「6시」로 놓고 본 자리 =================
   * 왼쪽 탑 = c + 45° · 오른쪽 탑 = c − 45° · 가운데에서 8m · 반지름 4m */
  const WAIT2 = { T1: [-24, 22], T2: [-9, 26], H1: [-24, 40], H2: [-9, 42], D1: [9, 26], D2: [24, 22], D3: [9, 42], D4: [24, 40] };
  const FC = { 쉐어: ORA, 부채: CY, 원형: YEL }, FIGC = o => Object.fromEntries(Object.entries(o).map(([r, v]) => [r, FC[v]]));
  const Q = (c, x, y) => P(c - 180 + (Math.atan2(x, -y) * 180 / Math.PI), Math.hypot(x, y));      // 6시 기준 [x, y] → 실제 자리
  const PICK = (c, o, T) => Object.fromEntries(Object.entries(T).filter(([k]) => o[k]).map(([k, [x, y]]) => [o[k], Q(c, x, y)]));
  const ODDP = { sl: [-28.3, 28.3], fan: [-41.4, 41.4], sr: [18.7, 20.8], cir: [42, 42], tk: [-9, 39], cat: [-47.6, 47.6], a: [9, 38], b: [1, 26] };
  const EVENP = { fl: [-30, 10], cl: [-30, 46], fr: [30, 10], cr: [30, 46], tk: [-24, -27.5], ml: [24, -27.5], hl: [-62, 0], hr: [62, 0] };
  const ODD = (c, o) => PICK(c, o, ODDP), EVEN = (c, o) => PICK(c, o, EVENP);
  const TW2 = (c, sq, gq) => [45, -45].flatMap(a => sq === gq ? [ZC(P(c + a, 40), 20, sq, 'buf', gq, { c: '#a070e0', fall: 0 })] : TOW(P(c + a, 40), 20, sq, gq, '#a070e0'));
  const FANZ = (a, b, sq) => CQ(a, ANG(a, b), 90, 130, sq, 'buf', sq, { c: CY });
  const ODDZ = (c, o, sq) => { const p = ODD(c, o); return [HIT(p[o.sl], 25, sq, { on: o.sl }), HIT(p[o.sr], 25, sq, { on: o.sr }), HIT(p[o.cir], 25, sq, { on: o.cir, c: YEL }), FANZ(p[o.fan], p[o.cat], sq)]; };
  const EVENZ = (c, o, sq) => { const p = EVEN(c, o); return [HIT(p[o.cl], 25, sq, { on: o.cl, c: YEL }), HIT(p[o.cr], 25, sq, { on: o.cr, c: YEL }), FANZ(p[o.fl], p[o.hl], sq), FANZ(p[o.fr], p[o.hr], sq), ...[o.fl, o.fr, o.tk, o.ml].map(r => HIT(p[r], 25, sq, { on: r, c: PUR }))]; };
  const CLN = (c, sq, gq, to) => ['fl', 'fr', 'tk', 'ml'].map((k, i) => { const xy = Q(c, EVENP[k][0] * 0.85, EVENP[k][1] * 0.85); return U(KF + '#' + (i + 2), xy, { md: '신', r: 5, sq, gq, out: 'fade', face: to == null ? ANG(C0, xy) : to }); });
  const HALFP = (a, e, sq, k, gq, c) => { const m = P(a, (100 - e) / 2); return BQ(P(a + 90, 110, m), P(a - 90, 110, m), 100 + e, sq, k, gq, { c }); };     // 방향 a 쪽 절반 (e = 가운데를 넘어오는 폭)
  const KICK = (a, sq, k = 'bad', gq) => HALFP(a, a === 270 ? 8 : 10, sq, k, gq, '#8a4ad0');
  const WING = (s, sq, k = 'bad', gq) => HALFP(s > 0 ? 90 : 270, 0, sq, k, gq, '#e0503a');
  const GATH = (a, d, s = 6) => A8(P(a, d), s);
  const MID2 = c => PICK(c, { fl: 'T1', cl: 'D1', fr: 'D3', cr: 'H1', tk: 'T2', ml: 'D2', hl: 'H2', hr: 'D4' }, { fl: [-34, 20], cl: [-20, 46], fr: [10, 30], cr: [6, 52], tk: [-38, 0], ml: [30, 4], hl: [-52, 24], hr: [30, 22] });
  const MID1 = c => PICK(c, { fl: 'D2', cl: 'H2', fr: 'T2', cr: 'D4', tk: 'T1', ml: 'D1', hl: 'H1', hr: 'D3' }, { fl: [-32, 22], cl: [-30, 40], fr: [6, 32], cr: [16, 44], tk: [-32, -12], ml: [30, -8], hl: [-52, 14], hr: [34, 14] });
  const MID3 = c => PICK(c, { fl: 'D2', cl: 'H2', fr: 'T2', cr: 'D4', tk: 'T1', ml: 'D1', hl: 'H1', hr: 'D3' }, { fl: [-32, 20], cl: [-34, 42], fr: [20, 26], cr: [28, 44], tk: [-32, -10], ml: [32, -8], hl: [-52, 14], hr: [40, 10] });
  const MID4 = c => PICK(c, { fl: 'T1', cl: 'H1', fr: 'D3', cr: 'D1', tk: 'T2', ml: 'D2', hl: 'H2', hr: 'D4' }, { fl: [-30, 20], cl: [-34, 42], fr: [18, 26], cr: [26, 42], tk: [-32, -8], ml: [30, -12], hl: [-52, 18], hr: [44, 14] });
  const GO5 = () => { const t = ODD(45, { sl: 'D2', fan: 'H2', sr: 'T2', cir: 'D4', tk: 'T1', cat: 'H1', a: 'D1', b: 'D3' }), via = { D2: 1, H2: 1, T1: 1, H1: 1, T2: 0, D4: 0, D1: 0, D3: 0 }; return Object.fromEntries(Object.entries(t).map(([r, q]) => [r, via[r] ? [P(160, 34), P(110, 36), q] : [P(290, 34), P(340, 36), q]])); };
  /* 트라인: 한 변 10m 삼각형 일곱 개. 나타나는 순서 = [[북서, 북, 북동], [남], [가운데, 남동, 남서]] (예시) */
  const TRS = [[[-57.7, -50, -1], [14.4, -75, 1], [72.2, -25, -1]], [[-14.4, 75, -1]], [[0, 0, 1], [57.7, 50, 1], [-72.2, 25, 1]]];
  const TRIU = (w, sq, gq) => TRS[w - 1].map(([x, y, s], i) => U(NM(TRI, [0, 3, 4][w - 1] + i), [x, y], { r: 28.9, face: s > 0 ? 180 : 0, sq, gq, out: 'fade', nl: w > 1 || i ? 1 : undefined }));
  const TRIZ = (w, sq) => TRS[w - 1].flatMap(([x, y, s]) => [[28.9, 0], [-14.4, 25], [-14.4, -25]].map(([a, b]) => ZC([r1(x + s * a), r1(y + b)], 30, sq, 'bad', sq, { c: '#e0a020' })));

  /* ================= 3단계 자리 =================
   * 전반: 바람 크리스탈을 「북」으로 놓고 잡은 자리를 V 로 45° 돌림(그림: 바람 북서 · 물 북동 · 불 남서) · 후반: 블랙홀 자리 그대로 */
  const V = (x, y) => Q(135, x, y), V8 = (c, s = 6) => A8(V(...c), s);
  const SPR = { T1: V(-5, -30), T2: V(5, -30), H1: V(-5, -21), H2: V(5, -21), D1: V(-30, -86), D2: V(-22, -88), D3: V(83, 40), D4: V(85, -30) };
  const DON = (xy, sq, c) => DN(xy, 20, 50, sq, 'bad', sq, { c });
  const CROSS = (xy, a, sq, k, gq) => [a, a + 180].map(x => CQ(xy, x, 90, 200, sq, k, gq, { c: '#e0a020' }));
  const GIANT = (a, o = {}) => U(KF, P(a, 138), Object.assign({ r: 34, face: (a + 180) % 360, env: 1 }, o));      // 맥시멈으로 커진 케프카
  const GH = (a, side, sq, gq) => U(HAND, P(a + side * 22, 122), { md: side < 0 ? '왼손' : '오른손', r: 14, sq, gq, out: 'fade', face: (a + 180) % 360, nl: 1 });
  /* 따귀: a = 케프카 방향, side = 케프카를 볼 때 손이 올라간 쪽(-1 왼쪽 · +1 오른쪽) → 그쪽에 반지름 13m 셋 + 가운데 6m */
  const SLAP = (a, side, sq, k = 'bad', gq) => [-50, 0, 50].map(t => { const m = P(a + side * 90, 50); return ZC(P(a, t, m), 65, sq, k, gq, { c: '#e0603a' }); });
  const MIDC = (sq, k = 'bad', gq) => ZC(C0, 30, sq, k, gq, { c: '#e0603a' });
  /* 블랙홀: 바깥 넷(북 · 동 · 남 · 서) + 안쪽 여덟 */
  const BHO = { N: [0, -88], E: [88, 0], S: [0, 88], W: [-88, 0] }, BHI = [[-27, -61], [-29, -28], [28, -30], [60, -24], [-61, 25], [-29, 30], [29, 30], [25, 61]];
  const BHS = (sq, gq) => [...Object.values(BHO), ...BHI].map((xy, i) => U(NM(BH, i), xy, { sq, gq, out: 'fade' }));
  const BT = { N: [42, -12], E: [12, 43], S: [-43, 13] };
  const RAY = (h, xy, sq) => LINE(BHO[h], ANG(BHO[h], xy), 230, 30, sq, 'buf', sq, { c: '#8a4ad0' });
  const TIE = (h, r, xy, sq, gq) => TE(BHO[h], r, BHO[h], xy, sq, gq || sq, '#c070ff');
  const ARC = (list, a0, a1, d) => Object.fromEntries(list.map((r, i) => [r, P(a0 + (a1 - a0) * (list.length > 1 ? i / (list.length - 1) : 0.5), d)]));
  const DICE = ['T1', 'D2', 'H2', 'D4', 'T2', 'H1', 'D1', 'D3'], DICP = Object.fromEntries(DICE.map((r, i) => [r, P(157.5 - 45 * i, 93)]));
  const HOLD = { D1: '1', D2: '2', T2: '3', T1: '속박1', H1: '속박2', D3: '속박3', H2: '금지1', D4: '금지2' }, HOLC = { D1: RED, D2: RED, T2: RED, T1: CY, H1: CY, D3: CY, H2: PUR, D4: PUR };
  const HM = (...rs) => ({ mk: Object.fromEntries(rs.map(r => [r, HOLD[r]])), mkc: Object.fromEntries(rs.map(r => [r, HOLC[r]])) });
  const CC = [0, 8], EC = [8, -16];

  /* ================= 4단계 자리: XY(북동으로, 북서로) = 대각선 두 축으로 본 자리 ================= */
  const XY = (ne, nw) => [r1((ne - nw) * 0.7071), r1((-ne - nw) * 0.7071)];
  const CHP = [-66, -66], NEP = [66, -66], N4 = [0, -50], S4 = [0, 50], W4 = [-50, 0], E4 = [50, 0];
  const ORBS = (who, t, sq, gq) => { const p = who === CH ? CHP : NEP, a = who === CH ? 135 : 225; return U(ORB + (who === CH ? '' : '#2'), P(a, 30, p), { md: t, sq, gq, out: 'fade', nl: 1 }); };
  const SPD = o => Object.assign({ [o.w]: W4, [o.e]: E4 }, Object.fromEntries(o.n.map((r, i) => [r, P(i * 120, 7, N4)])), Object.fromEntries(o.s.map((r, i) => [r, P(i * 120, 7, S4)])));
  const FAST = SPD({ w: 'T1', e: 'D1', n: ['H1', 'T2', 'H2'], s: ['D4', 'D2', 'D3'] });
  const MD4 = [-19, 19], OUT4 = SPD({ w: 'T2', e: 'D3', n: ['H2', 'T1', 'H1'], s: ['D2', 'D1', 'D4'] });      // 장판을 겹쳐 놓는 자리(보스 발밑 남서) · 십자로 나간 자리
  const LATE0 = { w: 'T2', e: 'D3', n: ['H2', 'T1', 'H1'], s: ['D2', 'D1', 'D4'] };
  const LATE = (() => { const n = [-13, -48], s = [13, 48], o = { T2: [-48, -14], D3: [48, 14] }; LATE0.n.forEach((r, i) => { o[r] = P(i * 120, 6, n); }); LATE0.s.forEach((r, i) => { o[r] = P(i * 120, 6, s); }); return o; })();
  const STK = (p, sq, a, b) => [HIT(p[a], 40, sq, { on: a, c: ORA }), HIT(p[b], 40, sq, { on: b, c: ORA })], SPRD = (p, sq, a, b) => [HIT(p[a], 40, sq, { on: a, c: YEL }), HIT(p[b], 40, sq, { on: b, c: YEL })];
  const BO4 = [U(CH, CHP, { env: 1, face: 135 }), U(NEO, NEP, { env: 1, face: 225 })];
  const DB4 = (o, c) => ({ mk: o, mkc: Object.fromEntries(Object.entries(o).map(([r, v]) => [r, /물/.test(v) ? BLU : /번개/.test(v) ? THU : /마안/.test(v) ? PUR : c || GRN])) });
  /* ================= 5단계 자리: 마격 = 탱커 12시 · 힐러 7시 · 딜러 5시 ================= */
  const TK = [0, -42], HL = [-33, 33], DP = [33, 33];
  const SHV = (() => { const o = Object.assign({ T1: [-6, -42], T2: [6, -42], H1: [-38, 30], H2: [-29, 38] }, G4(DD, DP, 6)); return o; })();
  const MAG = (sq, t, h, d) => [HIT(t === 'T1' || t === 'T2' ? SHV[t] : TK, 15, sq, { on: t, c: BLU }), HIT(SHV[h], 25, sq, { on: h, c: GRN }), HIT(SHV[d], 25, sq, { on: d, c: RED })];
  const ORC = { T1: P(-22.5, 50), T2: P(22.5, 50), D3: P(-67.5, 50), D4: P(67.5, 50), D1: P(-112.5, 50), D2: P(112.5, 50), H1: P(-157.5, 50), H2: P(157.5, 50) };
  const ORC2 = { D1: P(-112.5, 38), D2: P(112.5, 38), H1: P(-157.5, 38), D3: P(-67.5, 66), D4: P(67.5, 66), H2: P(157.5, 66) };
  const FAR6 = { D3: [-48, 46], H1: [-32, 52], H2: [-13, 55], D1: [9, 53], D2: [29, 48], D4: [48, 42] };
  /* 세 개의 별: 가운데에서 10m, 40° 간격 아홉 탑 — 번개(북서) · 얼음(북동) · 불(남) 인 예시 */
  const STAR = { 번개: [260, 300, 340], 얼음: [20, 60, 100], 불: [140, 180, 220] }, SCOL = { 번개: '#d8b020', 얼음: '#3a9ae0', 불: '#e0503a' };
  const ELE = a => Object.keys(STAR).find(k => STAR[k].includes(a));
  const TWO = (f, sq, gq) => Array.from({ length: gq - sq + 1 }, (_, i) => f(sq + i, sq + i));      // 장면마다 하나씩: 이어지는 장면에서도 사라지지 않게
  const RIMS = (sq, gq) => TWO((q, g) => RIM0(q, g), sq, gq).flat();
  const RIM0 = (sq, gq) => Object.entries(STAR).flatMap(([k, l]) => l.map(a => ({ z: 'donut', xy: P(a, 50), r1: 12.5, r2: 15, k: 'buf', c: SCOL[k], sq, gq })));
  const ONT = (l, sq, gq) => l.flatMap(a => sq === gq ? [ZC(P(a, 50), 15, sq, 'buf', gq, { c: SCOL[ELE(a)], fall: 0 })] : TOW(P(a, 50), 15, sq, gq, SCOL[ELE(a)]));
  const PAIR = (o, d) => Object.fromEntries(Object.entries(o).flatMap(([a, [x, y]]) => [[x, P(+a - 7, d)], [y, P(+a + 7, d)]]));
  const W1 = { 300: ['T1', 'D1'], 340: ['H2', 'D4'], 100: ['T2', 'D2'], 180: ['H1', 'D3'] }, W2 = { 60: ['T1', 'D1'], 140: ['T2', 'D2'], 260: ['H1', 'D3'], 220: ['H2', 'D4'] }, W3 = { 180: ['T1', 'D1'], 300: ['T2', 'D2'], 20: ['H1', 'D3'], 100: ['H2', 'D4'] };
  const RES = { T1: '불', D1: '불', T2: '번개', D2: '번개', H1: '얼음', D3: '얼음', H2: '무징', D4: '무징' }, RESC = { 불: RED, 번개: YEL, 얼음: CY, 무징: GRY };
  const RESM = { mk: RES, mkc: Object.fromEntries(R8.map(r => [r, RESC[RES[r]]])) };
  /* 혼돈의 종말: 11시(NW)에서 남동으로 · 1시(NE)에서 남서로. o = 가운데에서 옆으로 떨어진 거리 */
  const XN = (o, t) => XY(o, t), XE = (o, t) => XY(t, o), EXA = { NW: [XN, [[50, -50], [20, -80], [80, -20]]], NE: [XE, [[50, -50], [80, -20], [20, -80]]] };
  const EXW = (s, i, sq) => EXA[s][1][i].flatMap(o => { const f = EXA[s][0], e = Math.sqrt(1e4 - o * o); return [ZC(f(o, e - 14), 30, sq, 'warn', sq, { c: '#f08030' }), { z: 'arrow', a: f(o, e - 12), b: f(o, e - 46), w: 18, k: 'warn', c: '#ffd040', sq, gq: sq }]; });
  const EXB = (s, i, sq) => EXA[s][1][i].map(o => BQ(EXA[s][0](o, 120), EXA[s][0](o, -120), 60, sq, 'bad', sq, { c: '#e8602a' }));
  /* 행방불명: 숫자징 앞 자리 · 검은 장판 */
  const FR = { 1: [-34, -34], 2: [34, -34], 3: [34, 34], 4: [-34, 34] }, F8 = n => A8(FR[n], 3);
  const GO8 = (n, via) => Object.fromEntries(R8.map(r => [r, [via, F8(n)[r]]]));
  const PIT = (xy, w, b, gq) => [...(w ? [ZC(xy, 40, w, 'warn', w, { c: '#4a2a6a' })] : []), ...TWO((q, g) => ZC(xy, 40, q, 'bad', g, { c: '#2a1a4a' }), b, gq)];
  const CN = { NE: [67.5, -67.5], NW: [-67.5, -67.5], SE: [67.5, 67.5], SW: [-67.5, 67.5], E: [67.5, 0], W: [-67.5, 0], S: [0, 67.5], N: [0, -67.5] };
  const AUDIT = '절 요성난무 새로 씀(황금 절 · 페이즈 5개 · 카드 70장). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 1094 · 케프카(BNpcName 7131) · 신들의 상(7132) · 카오스(7691) · 엑스데스(6052) · 네오 엑스데스(6055) · 1 · 2단계 기술 BA94~BADF · C403~C655 · 상태 454 · 1382 · 1600~1604 · 3004~3006 · 4192 · 4194 · 4876~5079 무렵 · 5541~5546. '
    + '3~5단계 기술 이름은 한섭 데이터에서 이름 칸이 잠겨 있어(rsv), 같은 영문 이름을 쓰는 다른 콘텐츠의 한섭 줄로 맞춤(결전 41057 · 고통의 심핵 12682 · 혼돈의 불 12684 · 물 12685 · 그림자 타격 40798 · 무의 파동 49958 · 파멸 포고 12657 · 그랜드크로스 44570 · 무의 범람 9233 · 산 자의 암흑광 9235 · 죽은 자의 암흑광 9236 · 두근두근 알테마 49738 · 마격 50771 · 플러드 49471 · 세 개의 별 10503 · 행방불명 10473 등). '
    + '맞는 줄을 못 찾아 한국 공략 시트 셋이 함께 쓰는 이름을 그대로 쓴 것(공식 이름인지 확인 못 함): 재구성 · 알테마 블래스터 · 철썩철썩 따귀 · 있는 그대로의 나 · 쿵쿵 발 지르기(한 곳은 「발구르기」) · 꼭두각시 인형 · 연속 알테마 · 광기의 오케스트라 · 겸사겸사 플레어/홀리 · 혼돈의 플레어 · 두 가지 선택의 참사 · 혼돈의 종말 · 혼돈의 와류(한 곳은 「소용돌이」) · 행방불명: 유대/소실. 상태 줄줄이 함정(5078) · 위험한 주문(5083)도 이름 칸이 잠겨 같은 이름의 기술로 맞춤. '
    + '처리 방식: 한국 공략 시트 최종판(글 · 자리 그림)을 기준으로 함 → 한국의 다른 공략 노트 · 연습 시뮬레이터 · 매크로가 같은 처리법을 기본으로 싣고 있어 한섭 공개 파티에서 가장 널리 쓰는 것으로 보고 고름(집계 숫자는 찾지 못함). 롤 · 번호 · 진짜/가짜 · 탑과 장판의 무작위 자리는 모두 예시. '
    + '근거가 약하거나 그림용으로 정한 것: ① 석상 줄 넉백 거리는 시뮬레이터 10m, 공개 모듈 13m로 달라 모듈 값으로 그림 ② 줄줄이 함정 넉백 14m는 모듈 값, 진공파 약 10m는 시뮬레이터 값 ③ 2단계 분신이 떨어지는 자리와 3단계 자리는 시트 그림에서 잰 값 ④ 3단계 엑스데스 둘레 선더가 15m는 모듈 값(엑스데스 크기에 따라 달라질 수 있음) ⑤ 철썩철썩 따귀 쉐어의 부채꼴 60°/45°는 시트 그림 값(게임 데이터에 각도 없음) ⑥ 4단계에서 무의 범람 뒤 카오스 · 네오 엑스데스가 계속 서 있는지 확인 못 함 → 그림에서는 뺌 ⑦ 4단계 혼돈의 불 · 물을 겹쳐 놓는 자리는 발판 한가운데가 정석이지만 케프카에 가려 발밑 남서쪽으로 옮겨 그림 ⑧ 4단계 혼돈의 불 · 물을 몇 명이 받는지는 자료마다 분명하지 않아 「모두 겹쳐 놓기」만 적음 ⑨ 5단계 플러드의 쉐어가 직선마다 한 번씩인지는 시트 글(「동시에 실행」)을 따름 ⑩ 혼돈의 종말 화살표 간격(20m)과 세 가지 배치는 시뮬레이터 값 ⑪ 행방불명 검은 장판의 자리 후보는 시뮬레이터 값(가운데에서 13.5m) ⑫ 4단계 케프카의 체력 25% · 5단계 전환 말풍선 경감 시점은 시트 글 ⑬ 영상은 확인하지 못함. '
    + '전투 기록 없음 → 다시보기 모양표만 카드와 맞춤. 첫 기록이 들어오면 넉백 거리 · 선더가 반지름 · 따귀 각도 · 화살표 간격 · 검은 장판 자리를 재서 고칠 것. '
    + '외생기 시각표(EV): 한국 공략 시트 「탱커 버스터 · 공생기」 표의 이어진 시각(초)을 씀. 카드에 따라 여러 번 맞는 것(탑 · 블랙홀 직선)은 큰 것만 넣음.';

  H.add({
    key: 'ysn', raid: '절 요성난무', en: ['dancing mad (ultimate)', 'dancing mad'], names: ['절 요성난무'], lv: 100, BC,
    ov: { title: '한눈에 보는 절 요성난무', one: '다섯 단계를 쉬지 않고 잇는 레벨 100 절 토벌전',
      lines: ['**진짜와 가짜** = 구슬은 그대로, 「?」는 거꾸로', '**1단계** = 석상 줄 · 숨은 조건 셋', '**2단계** = 번갈아 탑 여덟 번 → 트라인', '**3단계** = 불 · 물 · 바람 → 블랙홀 열 번', '**4단계** = 디버프를 기억했다가 순서대로 풀기', '**5단계** = 마격과 큰 기믹 → 행방불명'],
      wipe: '숨은 조건 실패 · 빈 탑 · 진위 거꾸로',
      text: '다섯 단계를 이어 싸우는 절 토벌전(제한 시간 120분). 자리와 역할은 한국 공개 파티에서 가장 널리 쓰는 처리법을 기준으로 적음 — 한국 공략 시트의 최종판을 따랐고, 같은 처리법이 한국의 다른 공략 노트 · 연습 시뮬레이터 · 매크로에도 기본으로 실려 있어 그렇게 고름. 진짜 · 가짜와 대상은 매번 바뀌므로 그림은 모두 한 가지 예시.',
      flow: [['1단계', '신들의 상', '숨은 조건 셋', '#b03a5a'], ['2단계', '행방불명 탑', '트라인', '#8a5aa8'], ['3단계', '고통의 심핵', '블랙홀 열 번', '#3a5a9a'], ['4단계', '디버프 기억', '마력 방출', '#7a4a9a'], ['5단계', '마격 · 세 개의 별', '행방불명', '#b0502a']] },
    PH: CUT(chain(DEAL([
      { id: 'ysn1', name: '준비 · 추천 징 · 1단계 케프카', color: '#b03a5a',
        wake: '광대 케프카와 북쪽 밖의 거대한 석상 「신들의 상」. 마법마다 진짜와 가짜가 섞여 나오고, 숨은 조건 세 가지를 지켜야 다음 단계들이 끝까지 이어짐.',
        cards: [
          { h: '준비 · 추천 징 → 파삭파삭 루인가 = 150° 부채꼴 두 번 → T1이 북쪽에서 혼자, 시전 중에 T2가 도발', en: 'Waymarks · Revolting Ruin III', cast: '파삭파삭 루인가',
            d: [...MARKS, U(KF, C0), CQ(C0, 0, 150, 100, 3), CQ(C0, 0, 150, 100, 4)],
            cap: '둥근 발판(반지름 20m) · 추천 징 = A 북 · 2 북동 · B 동 · 3 남동 · C 남 · 4 남서 · D 서 · 1 북서, 모두 가운데에서 약 13m · 숨은 조건 셋: ① 「줄줄이 함정」을 세 번 모두 네 명이 함께 맞아 옮기기 ② 중력탄이 남긴 장판 여덟 개를 모두 밟아 없애기 ③ 혼란에 걸린 네 명이 화살표를 네 개씩, 모두 열여섯 개 밟기 → 하나라도 빠지면 2단계 뒤로 이어지지 않음',
            start: HOME1,
            S: [
              ['[추천 징] A~D 동서남북 · 1~4 대각선, 가운데에서 약 13m: 케프카는 북쪽의 T1을 봄.', { s: '징', tg: TGT(KF), face: 'T1', mk: [] }],
              ['[파삭파삭 루인가] T1이 생존기를 모두 켜고 북쪽에 섬: 시전 도중에 T2가 도발.', { s: '시전 중 도발', cast: '파삭파삭 루인가', by: KF, face: 'T1', aggro: 'T2', mv: { T2: [-24, 14], D1: [-18, 30], D2: [18, 30], H1: [-10, 46], H2: [10, 46], D3: [-34, 44], D4: [34, 44] }, mk: ['T1'], mkc: BLU }, '첫 번째는 시전을 시작할 때의 어그로 1위, 두 번째는 그때의 2위에게 감. 그 사이 T2가 1위를 가져가면 T1이 2위가 되어 두 번 모두 T1에게 감.'],
              ['[파삭파삭 루인가] 첫 번째 150° 부채꼴: T1 혼자 맞고 나머지는 남쪽.', { s: '첫 번째', cast: '파삭파삭 루인가', by: KF, face: 'T1', aggro: 'T2', mk: ['T1'], mkc: BLU }],
              ['[파삭파삭 루인가] 3초 뒤 두 번째: 다시 T1에게, 아무도 북쪽으로 넘어가지 않음.', { s: '두 번째', by: KF, cast: '파삭파삭 루인가', face: 'T1', aggro: 'T2', hits: { n: 1, on: ['T1'] }, mk: ['T1'], mkc: BLU }]
            ],
            roles: R0({ T1: ['두 번 모두 받음', '생존기 전부'], T2: ['시전 중 도발', '남쪽으로'], H1: ['T1 회복', ''], H2: ['T1 회복', ''], D1: ['남쪽', ''], D2: ['남쪽', ''], D3: ['남쪽', ''], D4: ['남쪽', ''] }),
            kp: ['시전 중 T2 도발', '북쪽에는 T1만'] },

          { h: '신들의 상 ① = 줄 넷은 남쪽으로 넉백 + 알쏭달쏭 마법(부채꼴 · 쉐어/산개) → 고리에 「?」가 뜨면 가짜, 반대로 처리', en: 'Graven Image 1 · Mystery Magic', cast: '알쏭달쏭 마법',
            d: [...MARKS, STU(), U(KF, C0), ...TH.map((r, i) => TE(ST, r, [0, -140], ROW1[r], 2, 4, '#e0c060')), RING(RF, '진짜', 3, 4), RING(RI, '가짜', 3, 4), ...BLZ(315, 3, 'warn', 4), ...BLZ(45, 5), ...R8.map(r => HIT(SP1[r], 25, 5, { on: r, c: '#e8743a' }))],
            cap: '석상이 탱 · 힐 넷 또는 딜러 넷에게 줄을 잇고 남쪽으로 밀어냄(넉백 방지 기술이 듣지 않음) · 알쏭달쏭 마법 = 위쪽 불 고리는 파이가(쉐어/산개), 아래쪽 얼음 고리는 널리널리 블리자가(부채꼴 둘) · 고리의 구슬이 「?」면 가짜: 표식이 쉐어면 산개로 · 보이는 부채꼴 자리가 오히려 안전 · 쉐어일 때는 탱 · 힐 넷과 딜러 넷이 각자 안전한 부채꼴 안에 모여 나눠 맞음 · 그림의 진위와 방향은 예시',
            start: Object.assign({}, HOME1, { T2: [-24, 14] }),
            S: [
              ['[신들의 상] 북쪽 밖에 석상이 섬: 탱커 · 힐러는 서쪽, 딜러는 동쪽에 나눠 섬.', { s: '서 · 동', cast: '신들의 상', by: KF, mv: Object.assign({}, ROW1, { T1: [[-34, -30], ROW1.T1], D3: [[-30, 56], [20, 52], ROW1.D3], H2: [[-20, 40], ROW1.H2] }), face: 0, mk: [] }],
              ['[신들의 상] 줄 넷이 이어짐(예시 탱 · 힐): 이어진 넷은 밀릴 거리만큼 북쪽 끝으로 올라감.', { s: '줄 넷', cast: '신들의 상', by: ST, face: 0, mv: { T1: [-9, -88], T2: [-24, -84], H1: [-42, -78], H2: [-58, -68] }, mk: TH, mkc: YEL }],
              ['[알쏭달쏭 마법] 불 고리 진짜 · 얼음 고리 「?」(예시): 표식은 그대로 산개, 부채꼴은 거꾸로.', { s: '고리 확인', cast: '알쏭달쏭 마법', by: KF, face: 0, mk: R8, mkc: '#e8743a' }, '불과 얼음은 따로 봐야 함. 하나만 가짜면 그 하나만 거꾸로 하면 됨.'],
              ['[신들의 상] 넉백: 줄 넷이 남쪽으로 밀려나 케프카 서쪽에 섬.', { s: '넉백', by: KF, cast: '알쏭달쏭 마법', face: 0, kb: [KB(TH, 180, 65)], mk: [] }],
              ['[알쏭달쏭 마법] 진짜 부채꼴은 북동 · 남서: 탱 · 힐은 북서, 딜러는 남동에서 정해진 자리로 산개.', { s: '산개', cast: '널리널리 블리자가', by: KF, face: 0, mv: SP1, mk: [] }]
            ],
            roles: R0({ T1: ['서쪽 · 안쪽', '북서 또는 남서'], T2: ['서쪽 · 안쪽', ''], H1: ['서쪽 · 대각 바깥', ''], H2: ['서쪽 끝', ''], D1: ['동쪽 · 안쪽', '남동 또는 북동'], D2: ['동쪽 · 안쪽', ''], D3: ['동쪽 · 대각 바깥', ''], D4: ['동쪽 끝', ''] }),
            fx: [['d', '「?」 고리', '케프카 둘레', '', '가짜 → 그 마법만 반대로']],
            kp: ['불 고리 = 쉐어/산개', '얼음 고리 = 부채꼴', '「?」 = 반대로'] },

          { h: '파동포 = 탱 · 힐 둘과 딜러 둘에게 직선 → 맞은 자리에 탑 넷 → 맞지 않은 넷이 같은 쪽 탑에 들어감', en: 'Wave Cannon · Explosion', cast: '파동포',
            d: [...MARKS, STU(), U(KF, C0), ...['H2', 'H1', 'D1', 'D2'].map(r => BQ([LINE8[r][0] * 0.35, -100], P(ANG([LINE8[r][0] * 0.35, -100], LINE8[r]), 215, [LINE8[r][0] * 0.35, -100]), 30, 2, 'buf', 2, { c: CY })), ...['H2', 'H1', 'D1', 'D2'].flatMap(r => TOW(LINE8[r], 20, 3, 4))],
            cap: '파동포 = 폭 6m 직선 · 맞으면 받는 마법 피해가 늘어 탑에 들어가면 안 됨 → 가로 한 줄로 서로 떨어져 서서 옆 사람 직선에 걸리지 않게 함 · 탑(반지름 4m) = 한 명씩, 비면 전멸 · 서쪽 탑 둘은 탱 · 힐, 동쪽 탑 둘은 딜러가 맡고, 서 있던 순서대로 바깥 탑부터 들어감 · 누가 맞는지는 무작위(그림은 예시)',
            start: SP1,
            S: [
              ['[파동포 전조] 가로 한 줄: 서쪽 끝부터 H2 · H1 · T2 · T1, D1 · D2 · D3 · D4가 동쪽 끝.', { s: '가로 한 줄', by: ST, face: 0, mv: Object.assign({}, LINE8, { T1: [[-34, -20], [-30, 20], LINE8.T1] }), tg: TGT(KF), mk: [] }],
              ['[파동포] 석상이 넷에게 직선(예시 H2 · H1 · D1 · D2): 움직이지 않고 받음.', { s: '직선 넷', cast: '파동포', by: ST, face: 0, mk: ['H2', 'H1', 'D1', 'D2'], mkc: CY }],
              ['[폭발] 맞은 자리에 탑 넷: 맞지 않은 T2 · T1은 서쪽, D4 · D3은 동쪽 탑으로, 맞은 넷은 북쪽으로 비킴.', { s: '탑 넷', cast: '폭발', by: KF, face: 0, mv: { T2: LINE8.H2, T1: LINE8.H1, D3: [[70, 26], [40, 26], [20, 28], LINE8.D1], D4: LINE8.D2, H2: [-56, -58], H1: [-40, -52], D1: [[30, -14], [44, -52]], D2: [60, -58] }, dur: 2.4, mk: ['T1', 'T2', 'D3', 'D4'], mkc: GRN }, '맞은 넷은 받는 마법 피해가 늘어난 상태라, 탑에 들어가면 버티지 못함.'],
              ['[폭발] 탑이 터짐: 넷이 하나씩 밟고 버팀.', { s: '탑 폭발', cast: '폭발', by: KF, face: 0, hits: { n: 1, on: ['T1', 'T2', 'D3', 'D4'] }, mk: [] }]
            ],
            roles: R0({ T1: ['서쪽 탑', '바깥부터 H2 · H1 · T2 · T1'], T2: ['서쪽 탑', ''], H1: ['서쪽 탑', ''], H2: ['서쪽 탑', '바깥 탑 먼저'], D1: ['동쪽 탑', '바깥부터 D4 · D3 · D2 · D1'], D2: ['동쪽 탑', ''], D3: ['동쪽 탑', ''], D4: ['동쪽 탑', '바깥 탑 먼저'] }),
            fx: [['d', '받는 마법 피해량 증가', '파동포를 맞은 넷', '', '탑에 들어가지 않음']],
            kp: ['안 맞은 넷 = 탑', '바깥 탑부터 순서대로'] },

          { h: '줄줄이 함정 ① = 네 명이 함께 맞아 함정을 옮김 → 곧바로 알쏭달쏭 마법(직선 + 부채꼴)을 읽고 피함', en: 'Double-trouble Trap 1 · Mystery Magic', cast: '줄줄이 함정',
            d: [...MARKS, STU(), U(KF, C0), HIT([-40, 0], 30, 2, { on: 'H1' }), HIT([40, 0], 30, 2, { on: 'D3' }), RING(RT, '진짜', 3, 4), RING(RI, '가짜', 3, 4), ...THD(135, -1, 3, 'warn', 3), ...THD(135, -1, 4), ...BLZ(45, 3, 'warn', 3), ...BLZ(135, 4)],
            cap: '줄줄이 함정 = 탱 · 힐 하나와 딜러 하나에게 걸림 → 시간이 끝나면 둘레 6m가 터지고, 함께 맞은 셋을 밀어내며 그중 하나에게 함정이 옮겨 감 · 꼭 네 명이 함께 맞아야 버티고, 옮겨야 숨은 조건 하나가 지켜짐 · 대상은 바깥, 셋은 안쪽에 서서 가운데 쪽으로 밀림 · 번개 고리 = 찌릿찌릿 선더가(폭 10m 직선 둘), 얼음 고리 = 부채꼴 둘 · 「?」가 하나면 그 하나만 맞는 자리에 들어감',
            start: Object.assign({}, LINE8, { T2: LINE8.H2, T1: LINE8.H1, D3: LINE8.D1, D4: LINE8.D2, H2: [-56, -58], H1: [-40, -52], D1: [44, -52], D2: [60, -58] }),
            S: [
              ['[줄줄이 함정] 하나씩 걸림(예시 H1 · D3): 탱 · 힐은 서쪽, 딜러는 동쪽 과녁 옆에 모이고 대상이 바깥.', { s: '네 명씩', cast: '줄줄이 함정', by: KF, face: 0, mv: { H1: [-40, 0], T1: [-31, -9], T2: [-29, 0], H2: [-31, 9], D3: [40, 0], D1: [31, -9], D2: [29, 0], D4: [31, 9] }, dur: 2, mk: ['H1', 'D3'], mkc: PUR }],
              ['[줄줄이 함정] 터짐: 셋씩 가운데 쪽으로 밀려나고, 함정이 T1 · D2에게 옮겨 감(예시).', { s: '함께 맞음', by: KF, face: 0, kb: [KB(['T1', 'T2', 'H2'], 90, 70), KB(['D1', 'D2', 'D4'], 270, 70)], mk: ['T1', 'D2'], mkc: PUR }, '혼자 맞으면 버티지 못하고, 옮기지 못하면 2단계 뒤로 이어지지 않음.'],
              ['[알쏭달쏭 마법] 번개 고리 진짜 · 얼음 고리 「?」(예시): 보이는 직선은 피하고, 보이는 부채꼴 안으로.', { s: '고리 확인', cast: '알쏭달쏭 마법', by: KF, face: 0, mv: A8([-26, 24], 5), dur: 2.4, mk: [] }],
              ['[찌릿찌릿 선더가] 직선 둘과 진짜 부채꼴 둘(북서 · 남동)이 함께: 모두 남서쪽 안쪽에서 피함.', { s: '함께 피함', cast: '찌릿찌릿 선더가', by: KF, face: 0, mk: [] }]
            ],
            roles: R0({ T1: ['서쪽 묶음', ''], T2: ['서쪽 묶음', ''], H1: ['서쪽 묶음', '바로 전체 회복'], H2: ['서쪽 묶음', '바로 전체 회복'], D1: ['동쪽 묶음', ''], D2: ['동쪽 묶음', ''], D3: ['동쪽 묶음', ''], D4: ['동쪽 묶음', ''] }),
            fx: [['d', '줄줄이 함정', '탱 · 힐 하나 + 딜러 하나', '', '네 명이 함께 맞아 옮기기 · 세 번 모두']],
            kp: ['대상 바깥 · 셋 안쪽', '세 번 모두 옮기기'] },

          { h: '심판의 빛 = 센 전체 공격 → 곧바로 시전 없이 하이퍼드라이브 세 번 → 생존기는 심판의 빛 시전 중에 미리', en: 'Light of Judgment · Hyperdrive', cast: '심판의 빛',
            d: [...MARKS, U(KF, C0), ...[2, 3].map(q => HIT([0, -40], 25, q, { on: 'T2' }))],
            cap: '하이퍼드라이브 = 어그로 1위 둘레 5m 강공격 세 번(2초 간격) · 시전 막대가 없으므로 심판의 빛 시전 동안 미리 생존기를 켬 · 첫 번째는 T2, 신들의 상 ② 뒤 두 번째는 T1이 무적 기술로 받는 배분 · 나머지는 탱커와 5m 넘게 떨어짐',
            start: A8([-26, 24], 5),
            S: [
              ['[심판의 빛] 전체 공격: 케프카를 북쪽으로 보게 하고, T2가 생존기를 미리 켬.', { s: '전체 공격', cast: '심판의 빛', by: KF, face: 'T2', aggro: 'T2', tint: FLASH, mv: Object.assign({}, HOME1, { T2: [[-44, -10], [-20, -38], [0, -40]], T1: [[-40, 0], [-28, -4]], D2: [[0, 36], [22, 24]] }), mk: ['T2'], mkc: BLU }],
              ['[하이퍼드라이브] 시전 없이 T2 둘레 5m: 나머지는 남쪽에서 떨어져 있음.', { s: '첫 번째', cast: '하이퍼드라이브', by: KF, face: 'T2', aggro: 'T2', hits: { n: 1, on: ['T2'] }, mk: ['T2'], mkc: BLU, tg: TGT(KF) }],
              ['[하이퍼드라이브] 2초 간격으로 두 번 더: 세 번이 끝날 때까지 생존기 유지.', { s: '두 번 더', cast: '하이퍼드라이브', by: KF, face: 'T2', aggro: 'T2', hits: { n: 2, on: ['T2'] }, mk: ['T2'], mkc: BLU }],
              ['[하이퍼드라이브] 끝나면 회복: H1 · H2가 모두를 채우고 다음 석상을 준비.', { s: '회복', face: 'T2', aggro: 'T2', by: KF, mv: { H1: [-12, 38], H2: [12, 38] }, tg: TGT(KF), mk: ['H1', 'H2'], mkc: GRN }]
            ],
            roles: R0({ T1: ['두 번째 때 담당', '무적'], T2: ['첫 번째 담당', '생존기 전부'], H1: ['전체 회복', ''], H2: ['전체 회복', ''], D1: ['공격', ''], D2: ['공격', ''], D3: ['공격', ''], D4: ['공격', ''] }),
            kp: ['시전 막대 없음', '생존기 미리'] },

          { h: '신들의 상 ② = 보라 줄 넷은 중력탄(바닥에 장판이 남음) · 노란 줄 넷은 암석탄(혼자) → 북쪽에 장판을 모아 두고 흩어짐', en: 'Graven Image 2 · Gravitas · Vitrophyre', cast: '신들의 상',
            d: [...MARKS, STU(), U(KF, C0), RING(RI, '진짜', 2, 3), ...BLZ(45, 2, 'warn', 2), ...BLZ(45, 3), ...TH.map(r => TE(ST, r, [-20, -140], A8(N12, 4)[r], 2, 3, PUR)), ...TH.map(r => HIT(A8([-9, -50], 4)[r], 25, 3, { on: r, c: PUR })), ...PUD(N12, 4), ...DD.map(r => TE(ST, r, [20, -140], SPN(DD)[r], 4, 5, YEL)), ...DD.map(r => HIT(SPN(DD)[r], 25, 5, { on: r, c: '#b08a4a' }))],
            cap: '석상 왼쪽에서 오는 보라 줄 = 중력탄(반지름 5m · 두 명 이상 함께) → 맞은 자리에 장판이 남음 · 오른쪽에서 오는 노란 줄 = 암석탄(반지름 5m · 대상만, 다른 사람이 맞으면 밀려남) · 남은 장판에 다른 중력탄이나 암석탄이 닿으면 크게 터짐 → 첫 번째는 북쪽에 모두 모아 두고, 암석탄은 멀리서 · 이때 나오는 부채꼴은 얼음 고리로 진위만 확인 · 탱 · 힐과 딜러 가운데 누가 어느 줄인지는 무작위(그림은 예시)',
            start: Object.assign({}, HOME1, { T2: [0, -40], T1: [-28, -4], H1: [-12, 38], H2: [12, 38] }),
            S: [
              ['[신들의 상] 석상이 다시 섬: 여덟 명 모두 북쪽 숫자징 높이에 모임.', { s: '북쪽에 모임', cast: '신들의 상', by: KF, face: 0, mv: Object.assign(A8([-9, -50], 4), { D2: [[36, 0], A8([-9, -50], 4).D2], D4: [[48, 0], A8([-9, -50], 4).D4], D1: [[-34, 0], A8([-9, -50], 4).D1], H1: [[-36, 20], [-36, -20], A8([-9, -50], 4).H1], H2: [[36, 20], [36, -20], A8([-9, -50], 4).H2], D3: [[-44, 0], A8([-9, -50], 4).D3] }), dur: 2.4, mk: [] }],
              ['[중력탄 전조] 보라 줄 넷(예시 탱 · 힐) · 얼음 고리 진짜: 부채꼴이 없는 북서쪽으로 살짝 비켜 섬.', { s: '보라 줄 넷', cast: '널리널리 블리자가', by: KF, face: 0, mk: TH, mkc: PUR }],
              ['[중력탄] 네 개가 함께 떨어짐: 모두 모여 나눠 맞음 · 부채꼴은 북동 · 남서.', { s: '함께 맞음', cast: '중력탄', by: ST, face: 0, mk: TH, mkc: PUR }],
              ['[암석탄 전조] 바닥에 장판이 남고 노란 줄 넷(예시 딜러): 왼쪽에 D1 · D3, 오른쪽에 D2 · D4로 흩어짐.', { s: '흩어짐', cast: '암석탄', by: ST, face: 0, mv: Object.assign({ D1: [[-44, -30], [-48, 2]], D2: [[44, -28], [48, 2]], D3: [-62, -54], D4: [62, -54] }, CIR(TH, [0, 30], 7), { T1: [[-34, -20], [-34, 16], [-6, 24]], T2: [[34, -20], [34, 16], [6, 24]], H1: [[-34, -24], [-36, 20], [-6, 36]], H2: [[34, -24], [36, 20], [6, 36]] }), dur: 2.6, mk: DD, mkc: YEL }, '장판에 닿으면 바로 터지므로, 북쪽 장판과 5m 넘게 떨어져야 함.'],
              ['[암석탄] 넷이 따로 맞음: 탱 · 힐은 케프카 남쪽에 붙어 기다림.', { s: '따로 맞음', cast: '암석탄', by: ST, face: 0, mk: DD, mkc: YEL }]
            ],
            roles: R0({ T1: ['홀수 = 왼쪽 안', ''], T2: ['짝수 = 오른쪽 안', ''], H1: ['왼쪽 바깥', '함께 맞은 뒤 회복'], H2: ['오른쪽 바깥', '함께 맞은 뒤 회복'], D1: ['왼쪽 안', ''], D2: ['오른쪽 안', ''], D3: ['왼쪽 바깥', ''], D4: ['오른쪽 바깥', ''] }),
            fx: [['d', '중력탄 장판', '북쪽', '', '나중에 넷이 나눠 밟아 없앰 · 다른 탄이 닿으면 폭발']],
            kp: ['보라 = 모여서 · 노랑 = 혼자', '홀수 왼쪽 · 짝수 오른쪽'] },

          { h: '루인가 두 번은 T2가 북쪽에서 + 두 번째와 함께 석상의 반쪽 공격 → 빛나는 구슬 반대편으로 → 중력탄 ②는 남쪽에', en: 'Revolting Ruin III 2 · Gravitational Wave · Intemperate Will · Gravitas 2', cast: '파삭파삭 루인가',
            d: [...MARKS, STU(), U(KF, C0), ...PUD(N12), CQ(C0, 0, 150, 100, 2), CQ(C0, 330, 150, 100, 3), U(YO, [44, -126], { sq: 2, gq: 3, out: 'fade', nl: 1 }), HALF(1, 3), ...DD.map(r => TE(ST, r, [-20, -140], A8(S12, 4)[r], 4, 4, PUR)), ...DD.map(r => HIT(A8(S12, 4)[r], 25, 4, { on: r, c: PUR })), ...PUD(S12, 5)],
            cap: '석상 한쪽에 큰 구슬이 빛나면 그쪽 절반이 위험 = 노란 구슬은 동쪽(박살의 신기), 보라 구슬은 서쪽(중력파) · 두 번째 루인가와 거의 동시라, 모두 구슬 없는 쪽 뒤로 돌아가 피함 · T2는 북쪽 장판에 닿지 않게 케프카에게 바짝 붙음 · 끝나면 남쪽으로 내려가 두 번째 중력탄 넷을 모아 둠 · 구슬의 자리와 중력탄 대상은 예시',
            start: Object.assign({ D1: [-48, 2], D2: [48, 2], D3: [-62, -54], D4: [62, -54] }, CIR(TH, [0, 30], 7), { T1: [-6, 24], T2: [6, 24], H1: [-6, 36], H2: [6, 36] }),
            S: [
              ['[파삭파삭 루인가] T2가 어그로를 잡고 북쪽 안쪽에 섬: 시전 도중에 T1이 도발.', { s: 'T2가 북쪽', cast: '파삭파삭 루인가', by: KF, face: 'T2', aggro: 'T1', mv: { T2: [[28, 10], [26, -14], [-2, -19]], T1: [-22, 22], D1: [-30, 14], D2: [[34, 26], [10, 40]], D3: [[-66, 0], [-36, 30]], D4: [[66, 20], [18, 46]], H1: [-14, 38], H2: [2, 44] }, dur: 2.2, mk: ['T2'], mkc: BLU }],
              ['[파삭파삭 루인가] 첫 번째는 T2에게: 동쪽에 노란 구슬이 빛나니(예시) 나머지는 서쪽 뒤로.', { s: '첫 번째', cast: '파삭파삭 루인가', by: KF, face: 'T2', aggro: 'T1', mv: { D2: [-10, 34], D4: [-12, 50], H2: [-24, 44], H1: [-26, 32] }, mvAfter: true, mk: ['T2'], mkc: BLU }],
              ['[박살의 신기] 두 번째 루인가와 함께 동쪽 절반: T2도 서쪽으로 반 걸음, 모두 서쪽에서 피함.', { s: '두 번째 + 반쪽', cast: '박살의 신기', by: ST, face: 'T2', aggro: 'T1', mv: { T2: [-14, -17] }, mk: ['T2'], mkc: BLU }, '구슬은 루인가 시전 도중에 나타남. 두 번째를 받는 T2까지 함께 비켜야 함.'],
              ['[중력탄] 모두 남쪽 숫자징 높이로: 보라 줄 넷(예시 딜러)을 함께 맞음.', { s: '남쪽에 모임', cast: '중력탄', by: ST, face: 0, mv: Object.assign(A8(S12, 4), { T2: [[-34, 0], [-28, 30], A8(S12, 4).T2] }), dur: 2, mk: DD, mkc: PUR }],
              ['[중력탄] 남쪽에도 장판 넷이 남음: 바로 벗어나 가운데로.', { s: '남쪽 장판', cast: '중력탄', by: ST, face: 0, mv: { T1: [[-34, 24], [-48, -2]], T2: [[34, 24], [48, -2]], H1: [-58, 58], H2: [58, 58], D1: [-24, 6], D3: [-24, -8], D2: [24, 6], D4: [24, -8] }, mk: TH, mkc: YEL }]
            ],
            roles: R0({ T1: ['시전 중 도발', '서쪽 뒤로'], T2: ['두 번 모두 받음', '무적'], H1: ['남쪽에 모임', ''], H2: ['남쪽에 모임', ''], D1: ['구슬 반대편', ''], D2: ['구슬 반대편', ''], D3: ['구슬 반대편', ''], D4: ['구슬 반대편', ''] }),
            kp: ['구슬 반대편으로', '두 번째 장판은 남쪽'] },

          { h: '암석탄 ② → 반쪽 공격 ② → 줄줄이 함정 ② = 탱 · 힐은 북쪽, 딜러는 남쪽에서 서로 엇갈려 밀려나 → 장판 여덟 개를 모두 밟음', en: 'Vitrophyre 2 · Double-trouble Trap 2 · Gravity III', cast: '줄줄이 함정',
            d: [...MARKS, STU(), U(KF, C0), ...PUD(N12, 1, 4), ...PUD(S12, 1, 4), ...TH.map(r => HIT(SPS(TH)[r], 25, 1, { on: r, c: '#b08a4a' })), U(PO, [-44, -126], { sq: 2, gq: 3, out: 'fade', nl: 1 }), HALF(-1, 3), HIT([32, -34], 30, 4, { on: 'H2' }), HIT([32, 34], 30, 4, { on: 'D3' })].map(o => o.k === 'bad' && o.c === '#8a4ad0' && o.z === 'c' ? Object.assign(o, { gq: 4 }) : o).concat([4, 5].flatMap(q => [N12, S12].flatMap(c => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => ZC([c[0] + x * 4, c[1] + y * 4], 25, q, 'buf', q, { c: '#8a4ad0', fall: 0 }))))),
            cap: '줄줄이 함정은 안쪽 셋을 14m 밀어냄 → 북쪽에서 터진 탱 · 힐 셋은 남쪽 장판 위로, 남쪽에서 터진 딜러 셋은 북쪽 장판 위로 엇갈려 날아가게 섬 · 함정 대상 둘은 터진 뒤 가까운 장판으로 걸어가 네 명씩 맞춤 · 장판을 밟으면 터지며(그라비가) 사라짐 → 여덟 개를 모두 없애야 숨은 조건이 지켜짐 · 반쪽 공격이 끝난 쪽이 아니라 안전한 쪽에서 준비',
            start: { T1: [-48, -2], T2: [48, -2], H1: [-58, 58], H2: [58, 58], D1: [-24, 6], D3: [-24, -8], D2: [24, 6], D4: [24, -8] },
            S: [
              ['[암석탄] 노란 줄 넷(예시 탱 · 힐): 왼쪽에 T1 · H1, 오른쪽에 T2 · H2가 흩어져 따로 맞음.', { s: '따로 맞음', cast: '암석탄', by: ST, face: 0, mk: TH, mkc: YEL }, '첫 번째와 두 번째에 같은 사람이 연달아 걸릴 수도 있으니, 매번 줄 색을 다시 확인.'],
              ['[중력파 전조] 서쪽에 보라 구슬(예시): 모두 동쪽에서 탱 · 힐은 북쪽, 딜러는 남쪽에 섬.', { s: '동쪽으로', by: ST, face: 0, mv: { T1: [[-20, -14], [0, -18], [20, -14], [27, -22]], T2: [29, -14], H1: [[-60, 24], [-40, 0], [-20, -14], [0, -18], [20, -12], [23, -14]], H2: [[62, 0], [32, -34]], D1: [[-20, 14], [0, 18], [20, 14], [27, 22]], D2: [23, 14], D3: [[-22, 12], [0, 18], [20, 16], [32, 34]], D4: [29, 14] }, dur: 2.8, mk: ['H2', 'D3'], mkc: PUR }],
              ['[중력파] 서쪽 절반이 터짐: 함정 대상 H2 · D3(예시)은 바깥쪽, 셋은 케프카 쪽에 붙음.', { s: '반쪽 공격', cast: '중력파', by: ST, face: 0, mk: ['H2', 'D3'], mkc: PUR }],
              ['[줄줄이 함정] 터짐: 탱 · 힐 셋은 남쪽으로, 딜러 셋은 북쪽으로 밀려나 장판 위에 떨어짐.', { s: '엇갈려 넉백', cast: '줄줄이 함정', by: KF, face: 0, kb: [KB('T1', 202.6, 70), KB('T2', 188.5, 70), KB('H1', 204.2, 70), KB('D1', 337.4, 70), KB('D2', 335.8, 70), KB('D4', 351.5, 70)], mk: ['T2', 'D2'], mkc: PUR }],
              ['[그라비가] 장판 위에 네 명씩: H2는 북쪽, D3은 남쪽으로 가서 여덟 개를 모두 밟아 없앰.', { s: '장판 밟기', cast: '그라비가', by: KF, face: 0, mv: { H2: [7, -52], D3: [7, 52], T1: [-4, 44], T2: [4, 44], H1: [-4, 52], D1: [-4, -44], D2: [4, -44], D4: [-4, -52] }, mk: [], hits: { n: 2, on: '*' } }]
            ],
            roles: R0({ T1: ['북쪽에서 준비', '남쪽 장판'], T2: ['북쪽에서 준비', '남쪽 장판'], H1: ['북쪽에서 준비', '전체 회복'], H2: ['함정 대상(예시)', '북쪽 장판'], D1: ['남쪽에서 준비', '북쪽 장판'], D2: ['남쪽에서 준비', '북쪽 장판'], D3: ['함정 대상(예시)', '남쪽 장판'], D4: ['남쪽에서 준비', '북쪽 장판'] }),
            fx: [['d', '중력탄 장판', '북쪽 넷 · 남쪽 넷', '', '네 명씩 밟아 모두 없앰']],
            kp: ['탱 · 힐 북 → 남', '딜러 남 → 북', '장판 여덟 개 전부'] },

          { h: '심판의 빛 + 하이퍼드라이브 ②(T1 무적) → 성큼성큼 텔레포 = 화살표를 두 개씩 받아, 순서대로 정해진 칸에 설치', en: 'Light of Judgment 2 · Tele-trouncing', cast: '성큼성큼 텔레포',
            d: [...MARKS, U(KF, C0), HIT([0, -40], 25, 2, { on: 'T1' }), ...ARS([0, 2], 4), ...ARS([1, 3], 5)].map(o => { if (o.z === 'arrow') delete o.gq; return o; }),
            cap: '화살표 = 같은 방향 두 개를 받는 넷과 서로 다른 방향 두 개를 받는 넷으로 나뉨(탱 · 힐 넷과 딜러 넷, 그림은 딜러가 같은 방향인 예시) · 시간이 끝나면 발밑에 그 방향 화살표가 깔리고, 겹치면 둘 다 사라짐 · 자리 = 숫자징마다 두 명, 징에서 대각선으로 징 하나만큼 떨어진 네 귀퉁이 · 바깥을 도는 두 칸은 같은 방향 담당(1 옆 ↓↓ · 2 위 ←← · 3 옆 ↑↑ · 4 아래 →→), 나머지 두 칸은 다른 방향 담당이 남은 시간이 짧은 화살표부터 설치 · 다 깔면 칸마다 화살표 넷이 고리처럼 이어짐',
            start: { H2: [7, -52], D3: [7, 52], T1: [-4, 44], T2: [4, 44], H1: [-4, 52], D1: [-4, -44], D2: [4, -44], D4: [-4, -52] },
            S: [
              ['[심판의 빛] 전체 공격: 막 터진 장판 피해에 이어지니 먼저 회복 · T1이 북쪽으로.', { s: '전체 공격', cast: '심판의 빛', by: KF, face: 'T1', aggro: 'T1', tint: FLASH, mv: Object.assign({}, HOME1, { T1: [[-34, 24], [-34, -20], [0, -40]], T2: [-28, 14], D1: [[-34, -20], [-22, 24]], D2: [[34, -20], [22, 24]], D4: [[34, -46], [50, 0], [40, 40]], H2: [[40, -20], [36, 20], [12, 46]] }), dur: 2.4, mk: ['T1'], mkc: BLU }],
              ['[하이퍼드라이브] 시전 없이 세 번: T1이 무적 기술로 받음.', { s: 'T1 무적', cast: '하이퍼드라이브', by: KF, face: 'T1', aggro: 'T1', hits: { n: 3, on: ['T1'] }, mk: ['T1'], mkc: BLU }],
              ['[성큼성큼 텔레포] 화살표 두 개씩: 딜러는 같은 방향, 탱 · 힐은 다른 방향(예시) → 자기 칸으로.', { s: '화살표 확인', cast: '성큼성큼 텔레포', by: KF, face: 0, mv: TPOS(0), dur: 2.4, mk: { D3: '↓↓', D4: '←←', D2: '↑↑', D1: '→→', T1: '↑←', T2: '→↑', H2: '↓→', H1: '←↓' }, mkc: ORA }, '다른 방향을 받은 넷은 두 화살표의 남은 시간이 사람마다 다르게 붙으니, 어느 쪽이 먼저인지 꼭 확인.'],
              ['[성큼성큼 텔레포] 첫 화살표가 발밑에 깔림: 바로 옆 칸으로 옮김.', { s: '첫 화살표', cast: '성큼성큼 텔레포', by: KF, face: 0, mv: TPOS(1), mvAfter: true, mk: { D3: '↓', D4: '←', D2: '↑', D1: '→', T1: '←', T2: '↑', H2: '→', H1: '↓' }, mkc: ORA }],
              ['[성큼성큼 텔레포] 3초 뒤 둘째 화살표: 숫자징마다 넷씩, 모두 열여섯 개.', { s: '둘째 화살표', cast: '성큼성큼 텔레포', by: KF, face: 0, mk: [] }]
            ],
            roles: R0({ T1: ['1번 징 안쪽 칸', '하이퍼드라이브 ② 무적'], T2: ['2번 징 안쪽 칸', ''], H1: ['4번 징 안쪽 칸', '전체 회복'], H2: ['3번 징 안쪽 칸', '전체 회복'], D1: ['4번 징 아래 칸', ''], D2: ['3번 징 옆 칸', ''], D3: ['1번 징 옆 칸', ''], D4: ['2번 징 위 칸', ''] }),
            fx: [['d', '성큼성큼 텔레포', '여덟 명', '', '두 개씩 · 시간이 끝나면 발밑에 화살표']],
            kp: ['겹치면 사라짐', '짧은 시간 먼저'] },

          { h: '신들의 상 ③ = 줄줄이 함정 ③으로 모였다가 고정 산개 → 넷은 수면, 넷은 혼란 → 혼란에 걸린 넷이 화살표를 네 개씩 밟음', en: 'Graven Image 3 · Idyllic Will · Indulgent Will', cast: '수마의 신기',
            d: [...MARKS, STU(), U(KF, C0), ...ARS([0, 1, 2, 3], 1, 5), HIT([0, -62], 30, 2, { on: 'T2' }), HIT([0, 62], 30, 2, { on: 'D2' }), ...DD.map(r => TE(ST, r, [20, -140], FIX[r], 3, 4, PUR)), ...TH.map(r => TE(ST, r, [-20, -140], FIX[r], 3, 4, YEL)), ...DD.map(r => HIT(FIX[r], 25, 4, { on: r, c: PUR }))],
            cap: '함정 ③ = 탱 · 힐은 A징, 딜러는 C징 앞에서 세로로 맞고 가운데 쪽으로 밀림 → 곧바로 고정 자리: 힐러 · 원딜은 숫자징 한가운데, 탱커 · 근딜은 가운데 쪽 화살표에 바짝 붙음 · 노란 줄 = 성모의 신기(혼란) · 보라 줄 = 수마의 신기(둘레 5m가 터지고 잠듦) · 혼란에 걸리면 가장 가까운 사람에게 걸어가 때리고, 맞으면 쓰러짐 → 가는 길에 놓인 화살표를 밟고 네 번 옮겨지는 동안 풀림 · 어느 쪽 넷이 혼란인지는 무작위(그림은 탱 · 힐이 혼란인 예시)',
            start: TPOS(1),
            S: [
              ['[신들의 상] 탱 · 힐은 A징, 딜러는 C징 앞으로: 함정 대상(예시 T2 · D2)이 바깥, 셋이 안쪽.', { s: '세로로 모임', cast: '신들의 상', by: KF, face: 0, mv: { T2: [[15, -45], [0, -62]], T1: [[-15, -46], [-7, -52]], H1: [[-46, 40], [-45, 0], [-15, -40], [0, -50]], H2: [[46, 45], [45, 0], [15, -40], [7, -52]], D2: [[45, 46], [15, 50], [0, 62]], D1: [[-15, 46], [-7, 52]], D3: [[-45, -20], [-45, 0], [-15, 40], [0, 50]], D4: [[45, -46], [45, 0], [15, 40], [7, 52]] }, dur: 3, mk: ['T2', 'D2'], mkc: PUR }],
              ['[줄줄이 함정] 세 번째도 네 명씩 함께: 가운데 쪽으로 밀려남.', { s: '세로로 넉백', cast: '줄줄이 함정', by: KF, face: 0, kb: [KB('T1', 200, 70), KB('H1', 180, 70), KB('H2', 160, 70), KB('D1', 340, 70), KB('D3', 0, 70), KB('D4', 20, 70)], mk: [] }, '여기까지 세 번을 모두 옮기면 첫 번째 숨은 조건이 지켜짐.'],
              ['[성모의 신기 · 수마의 신기 전조] 고정 자리로: 힐러 · 원딜은 숫자징 가운데, 탱커 · 근딜은 안쪽 화살표 옆.', { s: '고정 산개', cast: '수마의 신기', by: ST, face: 0, mv: { T1: [[-25, 0], FIX.T1], T2: [[15, -45], [15, -30], FIX.T2], D1: [[-25, 0], FIX.D1], D2: [[15, 45], [15, 30], FIX.D2], D3: [[-20, -20], [-45, -15], FIX.D3], D4: [[45, -14], FIX.D4], H1: [[-20, 20], [-45, 15], FIX.H1], H2: [[45, 14], FIX.H2] }, dur: 2.8, mk: [] }],
              ['[수마의 신기] 보라 줄 넷(딜러)은 잠들고, 노란 줄 넷(탱 · 힐)은 혼란에 걸림: 자리에서 그대로 기다림.', { s: '수면 · 혼란', cast: '수마의 신기', by: ST, face: 0, mk: Object.assign({}, ...TH.map(r => ({ [r]: '혼란' })), ...DD.map(r => ({ [r]: '수면' }))), mkc: Object.assign({}, ...TH.map(r => ({ [r]: YEL })), ...DD.map(r => ({ [r]: PUR }))) }],
              ['[성큼성큼 텔레포] 혼란에 걸린 넷이 옆 사람에게 가려다 화살표를 밟고 네 번씩 옮겨짐: 화살표 열여섯 개가 모두 사라짐.', { s: '네 번씩 이동', by: KF, cast: '성큼성큼 텔레포', face: 0, mv: { T1: [[-30, -30], [-30, -60], [-60, -60], [-60, -30], [-60, 0]], T2: [[30, -30], [60, -30], [60, -60], [30, -60], [0, -60]], H1: [[-30, 30], [-60, 30], [-60, 60], [-30, 60], [0, 60]], H2: [[30, 30], [30, 60], [60, 60], [60, 30], [60, 0]] }, dur: 3.6, mk: MK(TH, '혼란', YEL).mk, mkc: YEL }]
            ],
            roles: R0({ T1: ['1번 안쪽', ''], T2: ['2번 안쪽', ''], H1: ['4번 가운데', ''], H2: ['3번 가운데', ''], D1: ['4번 안쪽', ''], D2: ['3번 안쪽', ''], D3: ['1번 가운데', ''], D4: ['2번 가운데', ''] }),
            fx: [['d', '혼란', '노란 줄 넷', '', '가장 가까운 사람을 공격 → 화살표로 멀어지게'], ['d', '수면', '보라 줄 넷', '', '둘레 5m 피해 뒤 잠듦']],
            kp: ['힐러 · 원딜 = 숫자징', '탱커 · 근딜 = 안쪽', '화살표 16개'] },

          { h: '마지막 알쏭달쏭 마법 = 직선 + 쉐어/산개 + 석상의 눈 → 노란 「?」 눈은 바라보고, 보라 눈은 등지기 → 체력 15% 미만이면 2단계', en: 'Mystery Magic 3 · Ave Maria · Indolent Will', cast: '알쏭달쏭 마법',
            d: [...MARKS, STU(), U(KF, C0, { gq: 5, out: 'fade' }), RING(RF, '진짜', 2, 3), RING(RT, '진짜', 2, 3), U(EYE, [0, -112], { md: '보라', sq: 2, gq: 4, out: 'fade', face: 180 }), ...THD(45, 1, 3, 'warn', 3), ...THD(45, 1, 4), ...R8.map(r => HIT(SP3[r], 25, 4, { on: r, c: '#e8743a' }))],
            cap: '세 가지가 한꺼번에: 불 고리(파이가 쉐어/산개) · 번개 고리(직선 둘) · 석상의 눈 · 눈은 노란색 「?」면 석상을 바라보고(아베 마리아), 보라색이면 등짐(태만의 신기) · 고정 자리에서 시작 → 산개면 그대로 바깥으로, 쉐어면 딜러는 가운데 · 탱 · 힐은 C징 아래로 모임 · 그 뒤 안전한 줄 쪽으로 1m만 옮기면 직선을 피함 · 끝나고 케프카 체력이 15% 미만이어야 2단계로 넘어감(전투 시작 3분 22초 무렵까지)',
            start: Object.assign({}, FIX, { T1: [-60, 0], T2: [0, -60], H1: [0, 60], H2: [60, 0] }),
            S: [
              ['[알쏭달쏭 전조] 기본 자리: 원딜은 북 · 서, 힐러는 남 · 동, 탱커는 남쪽 안, 근딜은 북쪽 안.', { s: '기본 자리', cast: '알쏭달쏭 마법', by: KF, face: 0, mv: { D4: [[24, -56], [0, -66]], D3: [-66, 0], H2: [66, 0], H1: [0, 66], T1: [-35, 35], T2: [[34, -40], [40, 0], [35, 35]], D1: [[-38, 0], [-35, -35]], D2: [[38, 0], [35, -35]] }, dur: 2.4, mk: [] }],
              ['[아베 마리아 · 태만의 신기 전조] 불 · 번개 고리와 눈을 봄: 둘 다 진짜, 눈은 보라색(예시).', { s: '고리와 눈', cast: '알쏭달쏭 마법', by: KF, face: 0, mk: R8, mkc: '#e8743a' }, '눈의 색을 잊는 실수가 가장 많음. 노란 「?」는 봐야 하고, 보라색은 보면 안 됨.'],
              ['[찌릿찌릿 선더가 전조] 산개: 여덟 명이 제자리에서 저마다 가까운 안전한 줄 쪽으로 1m 옮김.', { s: '1m 옮기기', cast: '찌릿찌릿 선더가', by: KF, face: 0, mv: SP3, mk: R8, mkc: '#e8743a' }],
              ['[태만의 신기] 모두 석상을 등지고 직선과 파이가를 받아 냄: 눈이 터지는 순간 보고 있으면 안 됨.', { s: '석상 등지기', cast: '태만의 신기', by: ST, face: 0, pface: { '*': 180 }, mk: [] }],
              ['[심판의 빛] 케프카가 사라지며 전멸 공격: 체력을 15% 미만으로 줄였으면 2단계로 넘어감.', { s: '2단계로', cast: '심판의 빛', by: KF, face: 0, tint: FLASH, tg: TGT(KF), mk: [] }]
            ],
            roles: R0({ T1: ['남서 안쪽', '쉐어 = C징 아래'], T2: ['남동 안쪽', '쉐어 = C징 아래'], H1: ['남쪽', '쉐어 = C징 아래'], H2: ['동쪽', '쉐어 = C징 아래'], D1: ['북서 안쪽', '쉐어 = 가운데'], D2: ['북동 안쪽', '쉐어 = 가운데'], D3: ['서쪽', '쉐어 = 가운데'], D4: ['북쪽', '쉐어 = 가운데'] }),
            kp: ['노란 「?」 눈 = 보기', '보라 눈 = 등지기', '안전한 줄로 1m'] }
        ] },

      /* ================= 2단계: 케프카(신) ================= */
      { id: 'ysn2', name: '2단계 케프카 · 행방불명 · 트라인', color: '#7a4ab8',
        wake: '신이 된 케프카. 「행방불명」 동안 두 명이 들어갈 탑이 여덟 번 돌아가며 나타나고, 머리 위 도형에 따라 자리가 정해짐.',
        cards: [
          { h: '종말의 포옹 = 어그로 1위 둘레 5m, 두 명이 나눠 맞는 강공격 → 탱커 둘만 북쪽에서 함께', en: 'Ultimate Embrace', cast: '종말의 포옹',
            d: [...MARKS, U(KF, C0, { md: '신' }), HIT([-2, -46], 25, 2, { on: 'T1' })],
            cap: '두 명이 나눠 맞도록 만들어진 공격이라 세 명 이상 들어가면 안 됨 · 탱커 둘이 생존기를 켜고 겹치거나, 한 명이 무적 기술로 혼자 받음 · 1단계의 숨은 조건 셋을 지켰으면 케프카의 대사가 「걸렸구나!? 바, 보, 래, 요♪」로 시작하는 말로 바뀜',
            start: SP3,
            S: [
              ['[종말의 포옹] T1 · T2가 북쪽에서 겹침: 나머지는 남쪽으로 멀리.', { s: '탱커 둘', cast: '종말의 포옹', by: KF, face: 'T1', aggro: 'T1', mv: Object.assign({}, HOME1, { T1: [[-46, 24], [-46, -20], [-5, -46]], T2: [[46, 24], [46, -20], [5, -46]], D1: [[-46, -20], [-46, 10], [-22, 30]], D2: [[46, -24], [46, 10], [22, 30]], D3: [-40, 44], D4: [[50, -50], [62, 0], [40, 44]], H1: [-12, 52], H2: [12, 52] }), dur: 2.6, mk: ['T1', 'T2'], mkc: BLU }],
              ['[종말의 포옹] T1 둘레 5m를 둘이 나눠 맞음: 생존기를 함께 켬.', { s: '둘이 나눔', cast: '종말의 포옹', by: KF, face: 'T1', aggro: 'T1', hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: BLU }, '나머지 여섯 명이 한 명이라도 5m 안에 있으면 그 사람이 버티지 못함.'],
              ['[종말의 포옹] 끝나면 모두 남쪽 정해진 자리로: 왼쪽에 탱 · 힐, 오른쪽에 딜러.', { s: '두 줄로', by: KF, face: 0, mv: WAIT2, dur: 2, mk: [] }]
            ],
            roles: R0({ T1: ['북쪽에서 나눠 맞음', '어그로 1위'], T2: ['북쪽에서 나눠 맞음', ''], H1: ['남쪽 · 탱커 회복', ''], H2: ['남쪽 · 탱커 회복', ''], D1: ['남쪽', ''], D2: ['남쪽', ''], D3: ['남쪽', ''], D4: ['남쪽', ''] }),
            kp: ['두 명만 나눠 맞기'] },

          { h: '행방불명 = 큰 전체 공격 + 머리 위 도형(쉐어 둘 · 원형 셋 · 부채꼴 셋) → 쉐어가 있는 두 짝이 1조, 없는 두 짝이 2조', en: 'Forsaken', cast: '행방불명',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TW2(225, 4, 4)],
            cap: '짝 = T1 · H1 / T2 · H2 / D1 · D3 / D2 · D4 · 쉐어 도형은 탱 · 힐 하나와 딜러 하나에게 감 → 쉐어를 받은 사람의 짝까지 넷이 1조, 나머지 넷이 2조 · 1조는 1 · 2 · 3 · 8번째 탑, 2조는 4 · 5 · 6 · 7번째 탑에 들어감 · 모두 「위험한 주문」을 네 겹 받고, 탑에 들어갈 때마다 한 겹씩 줄며 도형이 터진 뒤 다른 도형으로 바뀜 · 탑은 두 개씩, 45°씩 돌아가며 나타남(그림은 남서쪽에서 시작해 반시계로 도는 예시)',
            start: WAIT2,
            S: [
              ['[행방불명] 남쪽에 두 줄: 앞줄 T1 · T2 · D1 · D2, 뒷줄 H1 · H2 · D3 · D4.', { s: '짝끼리 앞뒤', cast: '행방불명', by: KF, face: 0, mk: [] }],
              ['[행방불명] 큰 전체 공격: 생존기를 여럿이 겹치고 바로 회복.', { s: '전체 공격', cast: '행방불명', by: KF, face: 0, tint: DARK, mk: ['H1', 'H2'], mkc: GRN }],
              ['[위험한 주문] 머리 위 도형 확인(예시): T1 · D3이 쉐어 → T1 · H1 · D1 · D3이 1조, T2 · H2 · D2 · D4가 2조.', { s: '조 나누기', cast: '위험한 주문', by: KF, face: 0, mk: { T1: '쉐어', D3: '쉐어', H1: '원형', D1: '부채', T2: '부채', H2: '원형', D2: '부채', D4: '원형' }, mkc: FIGC({ T1: '쉐어', D3: '쉐어', H1: '원형', D1: '부채', T2: '부채', H2: '원형', D2: '부채', D4: '원형' }) }, '쉐어 둘은 언제나 탱 · 힐 하나와 딜러 하나. 그래서 1조는 늘 탱 · 힐 짝 하나와 딜러 짝 하나가 됨.'],
              ['[행방불명] 첫 탑 두 개가 나타남: 1조가 탑으로 갈 준비, 2조는 탑 바깥 자리를 확인.', { s: '첫 탑', by: KF, face: 0, mv: { T1: [-36, 14], H1: [-34, 32], D1: [-20, 34], D3: [-4, 44], T2: [-20, 48], H2: [-42, 44], D2: [6, 34], D4: [14, 46] }, mk: ['T1', 'H1', 'D1', 'D3'], mkc: ORA }]
            ],
            roles: R0({ T1: ['앞줄 왼쪽', 'H1과 짝'], T2: ['앞줄', 'H2와 짝'], H1: ['뒷줄 왼쪽', '전체 회복'], H2: ['뒷줄', '전체 회복'], D1: ['앞줄', 'D3과 짝'], D2: ['앞줄 오른쪽', 'D4와 짝'], D3: ['뒷줄', ''], D4: ['뒷줄 오른쪽', ''] }),
            fx: [['d', '위험한 주문', '여덟 명', '', '네 겹 · 탑에 들어갈 때마다 하나씩']],
            kp: ['쉐어 있는 두 짝 = 1조', '1조 1·2·3·8', '2조 4·5·6·7'] },

          { h: '1번째 탑(1조) = 홀수 탑 자리: 왼쪽 탑에 쉐어 · 부채꼴, 오른쪽 탑에 쉐어 · 원형 → 2조가 밖에서 함께 맞아 줌', en: 'Tower 1 · Beware of Mystery Magic', cast: '빛의 파동',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TW2(225, 1, 2), ...ODDZ(225, { sl: 'T1', fan: 'D1', sr: 'D3', cir: 'H1', cat: 'H2' }, 2)],
            cap: '홀수 탑(1 · 3 · 5 · 7) = 쉐어 둘 · 부채꼴 하나 · 원형 하나 · 두 탑을 6시로 놓고 봤을 때 왼쪽 탑: 쉐어는 탑 가운데, 부채꼴은 바깥쪽 끝 · 오른쪽 탑: 쉐어는 안쪽 끝, 원형은 바깥쪽 끝 · 밖에서는 탱커가 왼쪽 탑 안쪽 옆에 붙어 왼쪽 쉐어를, 딜러 둘이 오른쪽 탑 옆에 붙어 오른쪽 쉐어를, 힐러가 왼쪽 탑 바로 뒤에서 부채꼴을 받음 · 쉐어는 반지름 5m에 세 명',
            start: { T1: [-36, 14], H1: [-34, 32], D1: [-20, 34], D3: [-4, 44], T2: [-20, 48], H2: [-42, 44], D2: [6, 34], D4: [14, 46] },
            S: [
              ['[빛의 파동 전조] 1조가 탑 안으로: T1 · D1이 왼쪽(서), D3 · H1이 오른쪽(남), 2조는 탑 바로 밖.', { s: '탑 안 · 밖', cast: '빛의 파동', by: KF, face: 0, mv: Object.assign(ODD(225, { sl: 'T1', fan: 'D1', sr: 'D3', cir: 'H1', tk: 'T2', cat: 'H2', a: 'D2', b: 'D4' }), { H1: [[-30, 60], ODD(225, { cir: 'H1' }).H1], T2: ODD(225, { tk: 'T2' }).T2 }), dur: 2.4, mk: { T1: '쉐어', D1: '부채', D3: '쉐어', H1: '원형' }, mkc: FIGC({ T1: '쉐어', D1: '부채', D3: '쉐어', H1: '원형' }) }],
              ['[빛의 파동] 탑이 터지며 도형이 함께 실행: 쉐어는 세 명씩, 부채꼴은 H2가, 원형은 H1 혼자.', { s: '함께 터짐', cast: '위험한 주문', by: KF, face: 0, mk: { T1: '쉐어', D1: '부채', D3: '쉐어', H1: '원형' }, mkc: FIGC({ T1: '쉐어', D1: '부채', D3: '쉐어', H1: '원형' }) }, '맞은 사람은 받는 마법 피해가 늘어, 다른 도형을 하나라도 더 맞으면 버티지 못함.'],
              ['[위험한 주문] 도형이 바뀜(예시 T1 · D3 부채꼴, D1 · H1 원형): 같은 탑 둘의 도형이 다르니 그대로 다음 탑으로.', { s: '도형 바뀜', by: KF, face: 0, mv: MID2(180), dur: 1.8, mk: { T1: '부채', D1: '원형', D3: '부채', H1: '원형' }, mkc: FIGC({ T1: '부채', D1: '원형', D3: '부채', H1: '원형' }) }]
            ],
            roles: R0({ T1: ['1조 · 왼쪽 쉐어', ''], T2: ['2조 · 왼쪽 탑 옆', '쉐어 함께 맞음'], H1: ['1조 · 오른쪽 원형', ''], H2: ['2조 · 왼쪽 탑 뒤', '부채꼴 받음'], D1: ['1조 · 왼쪽 부채꼴', ''], D2: ['2조 · 오른쪽 탑 옆', '쉐어 함께 맞음'], D3: ['1조 · 오른쪽 쉐어', ''], D4: ['2조 · 오른쪽 탑 옆', '쉐어 함께 맞음'] }),
            fx: [['d', '받는 마법 피해량 증가', '도형을 맞은 사람', '', '다른 도형에 겹쳐 맞지 않기']],
            kp: ['왼쪽 = 쉐어 · 부채꼴', '오른쪽 = 쉐어 · 원형'] },

          { h: '2번째 탑(1조) + 종언 ① = 짝수 탑 자리: 탑마다 부채꼴은 안쪽, 원형은 바깥쪽 → 가까운 네 명에게 분신이 떨어짐', en: "Tower 2 · Past's End / Future's End 1", cast: '과거의 종언',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TW2(180, 1, 2), ...EVENZ(180, { fl: 'T1', cl: 'D1', fr: 'D3', cr: 'H1', hl: 'H2', hr: 'D4', tk: 'T2', ml: 'D2' }, 2), ...CLN(180, 3, 3)],
            cap: '짝수 탑(2 · 4 · 6 · 8) = 부채꼴 둘 · 원형 둘 · 두 탑을 6시로 놓고 부채꼴은 탑 안쪽의 보스 원 끝, 원형은 바깥쪽 끝 · 밖에서는 탱커가 11시, 근딜이 1시의 보스 원 바로 앞, 힐러가 왼쪽 · 원딜이 오른쪽 옆 바닥징 앞에서 부채꼴을 받음 · 동시에 가장 가까운 네 명(부채꼴 둘 · 탱커 · 근딜)에게 종언이 떨어지고, 그 자리에 분신 넷이 남음 · 시전 이름이 「과거」인지 「미래」인지 꼭 기억',
            start: MID2(180),
            S: [
              ['[과거의 종언 전조] 1조는 탑 안: T1 · D3이 안쪽, D1 · H1이 바깥쪽 · 2조는 T2 11시 · D2 1시 · H2 서쪽 · D4 동쪽.', { s: '자리 잡기', cast: '과거의 종언', by: KF, face: 0, mv: EVEN(180, { fl: 'T1', cl: 'D1', fr: 'D3', cr: 'H1', hl: 'H2', hr: 'D4', tk: 'T2', ml: 'D2' }), dur: 2.6, mk: { T1: '부채', D3: '부채', D1: '원형', H1: '원형' }, mkc: FIGC({ T1: '부채', D3: '부채', D1: '원형', H1: '원형' }) }],
              ['[과거의 종언] 탑 · 도형 · 종언이 함께: T1 · D3 · T2 · D2에게 둘레 5m씩, 부채꼴은 H2 · D4 쪽으로.', { s: '함께 터짐', cast: '과거의 종언', by: KF, face: 0, mk: ['T1', 'D3', 'T2', 'D2'], mkc: PUR }, '가장 가까운 네 명이 정해진 넷이어야 함. 원형 · 힐러 · 원딜은 안쪽으로 들어오지 않음.'],
              ['[과거의 종언] 맞은 자리에 케프카 분신 넷이 남음: 시전 이름 「과거」를 기억하고 다음 탑 쪽으로.', { s: '분신 넷', by: KF, face: 0, mv: GATH(157, 40), dur: 1.6, mk: [] }]
            ],
            roles: R0({ T1: ['1조 · 왼쪽 안쪽', '부채꼴'], T2: ['2조 · 11시', '종언 받음'], H1: ['1조 · 오른쪽 바깥', '원형'], H2: ['2조 · 왼쪽 옆', '부채꼴 받음'], D1: ['1조 · 왼쪽 바깥', '원형'], D2: ['2조 · 1시', '종언 받음'], D3: ['1조 · 오른쪽 안쪽', '부채꼴'], D4: ['2조 · 오른쪽 옆', '부채꼴 받음'] }),
            kp: ['부채꼴 = 안쪽 · 원형 = 바깥', '과거 / 미래 기억'] },

          { h: '소멸의 발차기 ① + 3번째 탑(1조) = 「과거」는 분신이 뒤쪽 180° → 다음 탑 두 개 사이에 모여 분신을 돌려놓고 탑으로', en: 'All Things Ending 1 · Tower 3', cast: '소멸의 발차기',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...CLN(180, 1, 3, 135), ...TW2(135, 1, 3), KICK(315, 2, 'warn', 2), KICK(315, 3), ...ODDZ(135, { sl: 'T1', fan: 'H1', sr: 'D3', cir: 'D1', cat: 'H2' }, 3)],
            cap: '분신은 가까운 사람을 계속 바라보다가 「소멸의 발차기」 시전과 함께 방향이 고정되고, 다음 탑과 거의 동시에 180°를 참 · 과거의 종언 = 뒤쪽을 참 → 다음 탑 사이에 모여 분신이 탑 쪽을 보게 함 · 미래의 종언 = 앞쪽을 참 → 다음 탑 반대편에 모임 · 어느 쪽이든 다음 탑이 있는 반쪽이 안전해짐 · 1조는 이 탑이 끝난 뒤 받은 도형을 머리 표식으로 남겨 둠(부채꼴 = 공격 1 · 2, 원형 = 금지 1 · 2) → 8번째 탑에서 씀',
            start: GATH(157, 40),
            S: [
              ['[소멸의 발차기 전조] 「과거」였으니 다음 탑 두 개 사이(남동쪽)에 모두 모임: 분신이 모두를 바라봄.', { s: '탑 사이 모임', by: KF, face: 0, mv: GATH(135, 34), mk: [] }],
              ['[소멸의 발차기] 시전이 시작되면 방향이 고정됨: 곧바로 홀수 탑 자리로.', { s: '탑으로', cast: '소멸의 발차기', by: KF, face: 0, mv: ODD(135, { sl: 'T1', fan: 'H1', sr: 'D3', cir: 'D1', tk: 'T2', cat: 'H2', a: 'D2', b: 'D4' }), dur: 2.2, mk: { T1: '쉐어', H1: '부채', D3: '쉐어', D1: '원형' }, mkc: FIGC({ T1: '쉐어', H1: '부채', D3: '쉐어', D1: '원형' }) }],
              ['[소멸의 발차기] 분신 넷이 북서쪽 절반을 차는 순간 탑도 터짐: 쉐어 셋씩 · 부채꼴은 H2 · 원형은 D1 혼자.', { s: '함께 터짐', cast: '소멸의 발차기', by: KF, face: 0, mk: { T1: '쉐어', H1: '부채', D3: '쉐어', D1: '원형' }, mkc: FIGC({ T1: '쉐어', H1: '부채', D3: '쉐어', D1: '원형' }) }],
              ['[위험한 주문] 1조는 새 도형을 표식으로 남김(예시): T1 · D3 부채꼴은 공격 1 · 2, H1 · D1 원형은 금지 1 · 2.', { s: '표식 남기기', by: KF, face: 0, mv: MID1(90), dur: 1.8, mk: { T1: '1', D3: '2', H1: '금지1', D1: '금지2' }, mkc: { T1: RED, D3: RED, H1: PUR, D1: PUR } }]
            ],
            roles: R0({ T1: ['1조 · 왼쪽 쉐어', '끝나면 표식'], T2: ['2조 · 왼쪽 탑 옆', '쉐어 함께'], H1: ['1조 · 왼쪽 부채꼴', '끝나면 표식'], H2: ['2조 · 왼쪽 탑 뒤', '부채꼴 받음'], D1: ['1조 · 오른쪽 원형', '끝나면 표식'], D2: ['2조 · 오른쪽 탑 옆', '쉐어 함께'], D3: ['1조 · 오른쪽 쉐어', '끝나면 표식'], D4: ['2조 · 오른쪽 탑 옆', '쉐어 함께'] }),
            kp: ['과거 = 다음 탑 사이', '미래 = 다음 탑 반대편'] },

          { h: '4번째 탑(2조) + 종언 ② = 여기서 조가 바뀜 → 왼쪽 탑은 힐러 · 근딜, 오른쪽 탑은 탱커 · 원딜로 고정', en: "Tower 4 · Past's End / Future's End 2", cast: '미래의 종언',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TW2(90, 1, 2), ...EVENZ(90, { fl: 'D2', cl: 'H2', fr: 'T2', cr: 'D4', hl: 'H1', hr: 'D3', tk: 'T1', ml: 'D1' }, 2), ...CLN(90, 3, 3)],
            cap: '2조가 처음 들어가는 탑 · 자기 도형은 맨 처음 받은 그대로라 꼭 기억해 둠 · 앞선 탑이 없으므로 「뒤쪽 사람이 자리 바꾸기」를 쓰지 않고, 왼쪽 탑은 힐러와 근딜, 오른쪽 탑은 탱커와 원딜로 고정 · 자리는 짝수 탑 그대로: 부채꼴은 안쪽, 원형은 바깥쪽 · 1조는 밖에서 T1 11시 · D1 1시 · H1 왼쪽 · D3 오른쪽(탑을 6시로 놓고 본 방향)',
            start: MID1(90),
            S: [
              ['[미래의 종언 전조] 2조가 동쪽 탑으로: D2 · H2가 남동쪽 탑, T2 · D4가 북동쪽 탑 · 1조는 바깥 자리.', { s: '조 바뀜', cast: '미래의 종언', by: KF, face: 0, mv: EVEN(90, { fl: 'D2', cl: 'H2', fr: 'T2', cr: 'D4', hl: 'H1', hr: 'D3', tk: 'T1', ml: 'D1' }), dur: 2.6, mk: { D2: '부채', T2: '부채', H2: '원형', D4: '원형' }, mkc: FIGC({ D2: '부채', T2: '부채', H2: '원형', D4: '원형' }) }],
              ['[미래의 종언] 탑 · 도형 · 종언이 함께: D2 · T2 · T1 · D1에게 둘레 5m씩, 부채꼴은 H1 · D3 쪽으로.', { s: '함께 터짐', cast: '미래의 종언', by: KF, face: 0, mk: ['D2', 'T2', 'T1', 'D1'], mkc: PUR }],
              ['[미래의 종언] 분신 넷이 남음: 이번에는 「미래」(예시)이니 다음 탑의 반대편으로.', { s: '분신 넷', by: KF, face: 0, mv: GATH(180, 42), dur: 1.8, mk: [] }]
            ],
            roles: R0({ T1: ['1조 · 11시', '종언 받음'], T2: ['2조 · 오른쪽 안쪽', '부채꼴'], H1: ['1조 · 왼쪽 옆', '부채꼴 받음'], H2: ['2조 · 왼쪽 바깥', '원형'], D1: ['1조 · 1시', '종언 받음'], D2: ['2조 · 왼쪽 안쪽', '부채꼴'], D3: ['1조 · 오른쪽 옆', '부채꼴 받음'], D4: ['2조 · 오른쪽 바깥', '원형'] }),
            kp: ['여기부터 2조', '왼쪽 힐러 · 근딜', '오른쪽 탱커 · 원딜'] },

          { h: '소멸의 발차기 ② + 5번째 탑(2조) = 「미래」는 분신이 앞쪽 180° → 다음 탑 반대편에 모였다가 탑으로 뛰어감', en: 'All Things Ending 2 · Tower 5', cast: '소멸의 발차기',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...CLN(90, 1, 3, 225), ...TW2(45, 1, 3), KICK(225, 2, 'warn', 2), KICK(225, 3), ...ODDZ(45, { sl: 'D2', fan: 'H2', sr: 'T2', cir: 'D4', cat: 'H1' }, 3)],
            cap: '「미래」일 때는 다음 탑 반대편(그림은 남서쪽)에 모여 분신이 그쪽을 보게 하고, 시전이 시작되는 순간 보스를 옆으로 돌아 탑으로 감 · 달리는 거리가 길어 시전 막대를 보자마자 출발해야 함 · 2조는 4번째 탑에서 섰던 쪽을 그대로 이어 감(왼쪽 D2 · H2, 오른쪽 T2 · D4)',
            start: GATH(180, 42),
            S: [
              ['[소멸의 발차기 전조] 「미래」이면 반대편: 다음 탑(북 · 동)과 마주 보는 남서쪽에 모두 모임.', { s: '반대편 모임', by: KF, face: 0, mv: GATH(225, 48), mk: [] }],
              ['[소멸의 발차기] 시전과 함께 방향 고정: 보스 옆으로 돌아 홀수 탑 자리로.', { s: '탑으로', cast: '소멸의 발차기', by: KF, face: 0, mv: GO5(), dur: 3, mk: { D2: '쉐어', H2: '부채', T2: '쉐어', D4: '원형' }, mkc: FIGC({ D2: '쉐어', H2: '부채', T2: '쉐어', D4: '원형' }) }],
              ['[소멸의 발차기] 분신 넷이 남서쪽 절반을 차고 탑도 터짐: 쉐어 셋씩 · 부채꼴은 H1 · 원형은 D4 혼자.', { s: '함께 터짐', cast: '소멸의 발차기', by: KF, face: 0, mk: { D2: '쉐어', H2: '부채', T2: '쉐어', D4: '원형' }, mkc: FIGC({ D2: '쉐어', H2: '부채', T2: '쉐어', D4: '원형' }) }],
              ['[위험한 주문] 2조의 도형이 바뀜(예시 D2 · T2 부채꼴, H2 · D4 원형): 겹치지 않으니 그대로 다음 탑으로.', { s: '도형 바뀜', by: KF, face: 0, mv: MID3(0), dur: 1.8, mk: { D2: '부채', T2: '부채', H2: '원형', D4: '원형' }, mkc: FIGC({ D2: '부채', T2: '부채', H2: '원형', D4: '원형' }) }]
            ],
            roles: R0({ T1: ['1조 · 왼쪽 탑 옆', '쉐어 함께'], T2: ['2조 · 오른쪽 쉐어', ''], H1: ['1조 · 왼쪽 탑 뒤', '부채꼴 받음'], H2: ['2조 · 왼쪽 부채꼴', ''], D1: ['1조 · 오른쪽 탑 옆', '쉐어 함께'], D2: ['2조 · 왼쪽 쉐어', ''], D3: ['1조 · 오른쪽 탑 옆', '쉐어 함께'], D4: ['2조 · 오른쪽 원형', ''] }),
            kp: ['미래 = 다음 탑 반대편', '시전 보자마자 출발'] },

          { h: '6번째 탑(2조) + 종언 ③ = 짝수 탑 자리 한 번 더 → 끝난 뒤 쉐어 둘이 같은 탑이면 뒤쪽 사람이 반대쪽으로 자리를 바꿈', en: "Tower 6 · Past's End / Future's End 3", cast: '과거의 종언',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TW2(0, 1, 2), ...EVENZ(0, { fl: 'D2', cl: 'H2', fr: 'T2', cr: 'D4', hl: 'H1', hr: 'D3', tk: 'T1', ml: 'D1' }, 2), ...CLN(0, 3, 3)],
            cap: '자리는 4번째 탑과 같고 방향만 북쪽 · 탑이 터지면 도형이 다시 홀수 묶음(쉐어 둘 · 부채꼴 · 원형)으로 바뀜 → 쉐어가 두 탑에 하나씩이면 그대로, 같은 탑에 둘이면 바깥쪽(원형을 했던) 사람이 다음 탑에서 반대쪽으로 감 · 부채꼴은 늘 왼쪽 탑, 원형은 늘 오른쪽 탑이라 따로 맞출 필요가 없음',
            start: MID3(0),
            S: [
              ['[과거의 종언 전조] 2조는 북쪽 탑 안: D2 · T2가 안쪽, H2 · D4가 바깥쪽 · 1조는 바깥 자리.', { s: '자리 잡기', cast: '과거의 종언', by: KF, face: 0, mv: EVEN(0, { fl: 'D2', cl: 'H2', fr: 'T2', cr: 'D4', hl: 'H1', hr: 'D3', tk: 'T1', ml: 'D1' }), dur: 2.6, mk: { D2: '부채', T2: '부채', H2: '원형', D4: '원형' }, mkc: FIGC({ D2: '부채', T2: '부채', H2: '원형', D4: '원형' }) }],
              ['[과거의 종언] 탑 · 도형 · 종언이 함께: D2 · T2 · T1 · D1에게 둘레 5m씩, 부채꼴은 H1 · D3 쪽으로.', { s: '함께 터짐', cast: '과거의 종언', by: KF, face: 0, mk: ['D2', 'T2', 'T1', 'D1'], mkc: PUR }],
              ['[위험한 주문] 쉐어가 D2 · H2에게 함께 감(예시): 같은 탑이었으니 뒤쪽의 H2가 다음 오른쪽 탑으로 바꿈.', { s: '자리 바꾸기', by: KF, face: 0, mv: GATH(338, 40), dur: 1.8, mk: { D2: '쉐어', H2: '쉐어', T2: '부채', D4: '원형' }, mkc: FIGC({ D2: '쉐어', H2: '쉐어', T2: '부채', D4: '원형' }) }, '뒤쪽 사람만 움직인다고 정해 두면, 둘이 동시에 바꾸거나 둘 다 남는 일이 없음.']
            ],
            roles: R0({ T1: ['1조 · 11시', '종언 받음'], T2: ['2조 · 오른쪽 안쪽', '부채꼴'], H1: ['1조 · 왼쪽 옆', '부채꼴 받음'], H2: ['2조 · 왼쪽 바깥', '원형 · 바꿀 수 있음'], D1: ['1조 · 1시', '종언 받음'], D2: ['2조 · 왼쪽 안쪽', '부채꼴'], D3: ['1조 · 오른쪽 옆', '부채꼴 받음'], D4: ['2조 · 오른쪽 바깥', '원형 · 바꿀 수 있음'] }),
            kp: ['쉐어가 겹치면', '뒤쪽 사람이 바꿈'] },

          { h: '소멸의 발차기 ③ + 7번째 탑(2조) = 다시 「과거」(예시) → 다음 탑 사이에 모였다가 홀수 탑 자리 · 2조는 여기까지', en: 'All Things Ending 3 · Tower 7', cast: '소멸의 발차기',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...CLN(0, 1, 3, 315), ...TW2(315, 1, 3), KICK(135, 2, 'warn', 2), KICK(135, 3), ...ODDZ(315, { sl: 'D2', fan: 'T2', sr: 'H2', cir: 'D4', cat: 'H1' }, 3)],
            cap: '자리를 바꾼 H2가 오른쪽 탑(그림은 서쪽) 쉐어, 부채꼴은 늘 왼쪽 탑이므로 T2가 왼쪽(북쪽) 탑으로 · 2조의 「위험한 주문」 네 겹이 여기서 모두 끝남 · 다음 8번째 탑은 1조가 3번째 탑 뒤에 남긴 표식대로 들어감',
            start: GATH(338, 40),
            S: [
              ['[소멸의 발차기 전조] 「과거」이면 탑 사이: 다음 탑(서 · 북) 가운데인 북서쪽에 모두 모임.', { s: '탑 사이 모임', by: KF, face: 0, mv: GATH(315, 34), mk: [] }],
              ['[소멸의 발차기] 시전과 함께 탑으로: 왼쪽(북) 탑에 D2 · T2, 오른쪽(서) 탑에 H2 · D4.', { s: '탑으로', cast: '소멸의 발차기', by: KF, face: 0, mv: ODD(315, { sl: 'D2', fan: 'T2', sr: 'H2', cir: 'D4', tk: 'T1', cat: 'H1', a: 'D1', b: 'D3' }), dur: 2.2, mk: { D2: '쉐어', T2: '부채', H2: '쉐어', D4: '원형' }, mkc: FIGC({ D2: '쉐어', T2: '부채', H2: '쉐어', D4: '원형' }) }],
              ['[소멸의 발차기] 분신 넷이 남동쪽 절반을 차고 탑도 터짐: 쉐어 셋씩 · 부채꼴은 H1 · 원형은 D4 혼자.', { s: '함께 터짐', cast: '소멸의 발차기', by: KF, face: 0, mk: { D2: '쉐어', T2: '부채', H2: '쉐어', D4: '원형' }, mkc: FIGC({ D2: '쉐어', T2: '부채', H2: '쉐어', D4: '원형' }) }],
              ['[위험한 주문] 2조는 네 겹이 모두 끝남: 1조가 표식(공격 1 · 2, 금지 1 · 2)을 다시 확인.', { s: '1조 준비', by: KF, face: 0, mv: MID4(270), dur: 1.8, mk: { T1: '1', D3: '2', H1: '금지1', D1: '금지2' }, mkc: { T1: RED, D3: RED, H1: PUR, D1: PUR } }]
            ],
            roles: R0({ T1: ['1조 · 왼쪽 탑 옆', '쉐어 함께'], T2: ['2조 · 왼쪽 부채꼴', ''], H1: ['1조 · 왼쪽 탑 뒤', '부채꼴 받음'], H2: ['2조 · 오른쪽 쉐어', '바꾼 자리'], D1: ['1조 · 오른쪽 탑 옆', '쉐어 함께'], D2: ['2조 · 왼쪽 쉐어', ''], D3: ['1조 · 오른쪽 탑 옆', '쉐어 함께'], D4: ['2조 · 오른쪽 원형', ''] }),
            kp: ['2조는 여기까지', '1조는 표식 확인'] },

          { h: '8번째 탑(1조) + 종언 ④ = 남겨 둔 표식대로: 홀수 번호는 왼쪽 탑, 짝수 번호는 오른쪽 탑 · 공격 표식 = 부채꼴, 금지 표식 = 원형', en: "Tower 8 · Past's End / Future's End 4", cast: '미래의 종언',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TW2(270, 1, 2), ...EVENZ(270, { fl: 'T1', cl: 'H1', fr: 'D3', cr: 'D1', hl: 'H2', hr: 'D4', tk: 'T2', ml: 'D2' }, 2), ...CLN(270, 3, 3)],
            cap: '1조가 네 번째로 들어가는 마지막 탑 · 공격 1 · 금지 1은 왼쪽 탑(탑을 6시로 놓고 본 방향, 그림은 북서쪽), 공격 2 · 금지 2는 오른쪽 탑 · 공격 표식은 안쪽, 금지 표식은 바깥쪽 · 종언이 떨어지면 분신 넷이 남고 마지막 발차기가 이어짐',
            start: MID4(270),
            S: [
              ['[미래의 종언 전조] 표식대로 탑에: T1(공격 1) · H1(금지 1)은 북서쪽, D3(공격 2) · D1(금지 2)은 남서쪽.', { s: '표식대로', cast: '미래의 종언', by: KF, face: 0, mv: EVEN(270, { fl: 'T1', cl: 'H1', fr: 'D3', cr: 'D1', hl: 'H2', hr: 'D4', tk: 'T2', ml: 'D2' }), dur: 2.6, mk: { T1: '1', D3: '2', H1: '금지1', D1: '금지2' }, mkc: { T1: RED, D3: RED, H1: PUR, D1: PUR } }],
              ['[미래의 종언] 탑 · 도형 · 종언이 함께: T1 · D3 · T2 · D2에게 둘레 5m씩, 부채꼴은 H2 · D4 쪽으로.', { s: '함께 터짐', cast: '미래의 종언', by: KF, face: 0, mk: ['T1', 'D3', 'T2', 'D2'], mkc: PUR }],
              ['[미래의 종언] 마지막 분신 넷이 남음: 모두 서쪽 탑이 있던 자리 사이로 모임.', { s: '마지막 분신', by: KF, face: 0, mv: GATH(270, 34), dur: 2, mk: [] }]
            ],
            roles: R0({ T1: ['1조 · 왼쪽 안쪽', '공격 1'], T2: ['2조 · 11시', '종언 받음'], H1: ['1조 · 왼쪽 바깥', '금지 1'], H2: ['2조 · 왼쪽 옆', '부채꼴 받음'], D1: ['1조 · 오른쪽 바깥', '금지 2'], D2: ['2조 · 1시', '종언 받음'], D3: ['1조 · 오른쪽 안쪽', '공격 2'], D4: ['2조 · 오른쪽 옆', '부채꼴 받음'] }),
            kp: ['홀수 왼쪽 · 짝수 오른쪽', '공격 안쪽 · 금지 바깥'] },

          { h: '마지막 소멸의 발차기 ④ = 탑이 없으니 한곳에 모여 유도 → 「과거」면 그 자리, 「미래」면 반대편으로 → 심판의 빛', en: 'All Things Ending 4 · Light of Judgment', cast: '소멸의 발차기',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...CLN(270, 1, 3, 270), KICK(270, 2, 'warn', 2), KICK(270, 3)],
            cap: '이제 다음 탑이 없으므로 모두 같은 곳(8번째 탑 두 개가 있던 사이)에 모여 분신이 그쪽을 보게 함 · 과거의 종언이었다면 분신이 뒤쪽을 차니 그대로 있고, 미래의 종언이었다면 앞쪽을 차니 시전이 시작된 뒤 보스 반대편으로 넘어감 · 이어서 심판의 빛 전체 공격',
            start: GATH(270, 34),
            S: [
              ['[소멸의 발차기 전조] 여덟 명이 서쪽에 모임: 분신 넷이 모두 서쪽을 보게 됨.', { s: '한곳에 모임', by: KF, face: 0, mv: GATH(270, 38), mk: [] }],
              ['[소멸의 발차기] 「미래」이면(예시) 반대편으로: 시전이 시작되면 보스 북쪽과 남쪽을 돌아 동쪽으로.', { s: '반대편으로', cast: '소멸의 발차기', by: KF, face: 0, mv: Object.fromEntries(R8.map((r, i) => [r, [P(i % 4 < 2 ? 315 : 225, 36), P(i % 4 < 2 ? 0 : 180, 36), GATH(90, 38)[r]]])), dur: 2.8, mk: [] }],
              ['[소멸의 발차기] 분신 넷이 서쪽 절반을 참: 모두 동쪽에서 피함.', { s: '서쪽 절반', cast: '소멸의 발차기', by: KF, face: 0, mk: [] }],
              ['[심판의 빛] 전체 공격: 회복하며 보스 바로 밑으로 모일 준비.', { s: '전체 공격', cast: '심판의 빛', by: KF, face: 0, tint: FLASH, mv: A8([0, 30], 7), tg: TGT(KF), dur: 1.8, mk: ['H1', 'H2'], mkc: GRN }]
            ],
            roles: R0({ T1: ['함께 유도', ''], T2: ['함께 유도', ''], H1: ['함께 유도', '전체 회복'], H2: ['함께 유도', '전체 회복'], D1: ['함께 유도', ''], D2: ['함께 유도', ''], D3: ['함께 유도', ''], D4: ['함께 유도', ''] }),
            kp: ['과거 = 그대로', '미래 = 반대편'] },

          { h: '트라인 + 파괴의 날개(한쪽) = 가운데에서 삼각형이 나타난 순서를 읽음 → 빛나는 날개 쪽 절반을 피함', en: 'Trine · Wings of Destruction', cast: '트라인',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TRIU(1, 1, 5), ...TRIU(2, 2, 5), ...TRIU(3, 3, 5), WING(-1, 3, 'warn', 3), WING(-1, 4)].map(o => { if (o.b === TRI) delete o.gq; return o; }),
            cap: '트라인 = 작은 삼각형 일곱 개가 세 번에 나눠 나타남(첫 번째 셋 · 두 번째 하나 · 세 번째 셋, 가운데는 언제나 세 번째) → 나타난 순서대로 꼭짓점마다 반지름 6m가 터짐 · 바깥 첫 번째 셋의 모양은 세 가지: 셋이 나란히 · 둘과 하나 · 하나씩 떨어짐 · 셋을 왼쪽부터 T1, T2, 힐러 · 딜러가 하나씩 맡음(둘과 하나면 둘의 왼쪽이 T1, 오른쪽이 T2) · 그림은 북쪽에 셋이 나란한 예시',
            start: A8([0, 30], 7),
            S: [
              ['[트라인] 가운데에서 확인: 첫 번째 삼각형 셋이 북서 · 북 · 북동에 나란히(예시).', { s: '첫 번째 셋', cast: '트라인', by: KF, face: 0, mv: A8([0, 29], 6), mk: [] }],
              ['[트라인] 두 번째 하나는 남쪽: 첫 번째 셋의 왼쪽이 T1, 가운데가 T2, 오른쪽이 힐러 · 딜러.', { s: '두 번째 하나', cast: '트라인', by: KF, face: 0, mk: ['T1', 'T2'], mkc: BLU }],
              ['[파괴의 날개] 왼쪽 날개가 빛남(예시): 세 번째 셋을 확인하며 보스 오른쪽(동쪽)으로.', { s: '날개 확인', cast: '파괴의 날개', by: KF, face: 0, mv: { T1: [15, -21], T2: [22, -14], D1: [21, 22], D2: [27, 14], H1: [21, 6], H2: [28, 4], D3: [31, -8], D4: [13, 24] }, dur: 1.6, mk: [] }],
              ['[파괴의 날개] 서쪽 절반을 때림: 모두 가운데 가까운 동쪽에서 피함.', { s: '서쪽 절반', cast: '파괴의 날개', by: KF, face: 0, mk: [] }, '가운데에서 멀어지면 곧 터질 첫 번째 삼각형의 폭발에 닿음.']
            ],
            roles: R0({ T1: ['왼쪽 삼각형 담당', ''], T2: ['가운데 삼각형 담당', ''], H1: ['오른쪽 삼각형 담당', ''], H2: ['오른쪽 삼각형 담당', ''], D1: ['오른쪽 삼각형 담당', ''], D2: ['오른쪽 삼각형 담당', ''], D3: ['오른쪽 삼각형 담당', ''], D4: ['오른쪽 삼각형 담당', ''] }),
            kp: ['첫 번째 셋의 자리', '빛나는 날개 반대편'] },

          { h: '트라인 폭발 셋 + 파괴의 날개(양쪽) = 첫 번째가 터진 자리로 뛰어감 → T2는 안쪽, T1은 맨 끝에서 강공격을 하나씩', en: 'Trine · Wings of Destruction (both)', cast: '파괴의 날개',
            d: [...MARKS, U(KF, C0, { md: '신' }), ...TRIU(1, 1, 1), ...TRIU(2, 1, 2), ...TRIU(3, 1, 3), ...TRIZ(1, 1), ...TRIZ(2, 2), ...TRIZ(3, 3), HIT([-78, -57], 35, 3, { on: 'T1', c: BLU }), HIT([0, -66], 35, 3, { on: 'T2', c: BLU })],
            cap: '첫 번째가 터지면 그 자리가 곧바로 안전해짐 → 맡은 삼각형 쪽으로 들어가 두 번째 · 세 번째를 피함 · 양쪽 날개가 빛나면 가장 가까운 사람과 가장 먼 사람에게 반지름 7m 강공격 → T2가 가장 안쪽, T1이 발판 맨 끝, 나머지는 끝에서 한 칸 안쪽 · 탱커 둘과 나머지는 서로 7m 넘게 떨어짐',
            start: { T1: [15, -21], T2: [22, -14], D1: [21, 22], D2: [27, 14], H1: [21, 6], H2: [28, 4], D3: [31, -8], D4: [13, 24] },
            S: [
              ['[트라인] 첫 번째 셋의 꼭짓점 아홉 곳이 터짐: 모두 가운데에서 기다림.', { s: '첫 번째 폭발', cast: '트라인', by: KF, face: 0, mv: { T1: [-18, 9], T2: [12, -17], D1: [18, 14], D2: [22, 1], H1: [11, 20], H2: [3, 24], D3: [27, 8], D4: [-4, 24] }, mk: [] }],
              ['[트라인] 두 번째는 남쪽: 터진 자리로 T1 북서쪽 끝, T2 북쪽, 나머지 북동쪽.', { s: '터진 자리로', cast: '파괴의 날개', by: KF, face: 0, mv: { T1: [[-30, -28], [-78, -57]], T2: [0, -66], D1: [[34, -10], [62, -54]], D2: [[38, -16], [72, -44]], H1: [[30, -4], [50, -58]], H2: [[28, 0], [60, -40]], D3: [[40, -20], [70, -55]], D4: [[28, -20], [52, -47]] }, dur: 2.4, mk: ['T1', 'T2'], mkc: BLU }],
              ['[파괴의 날개] 세 번째 폭발과 함께 강공격: 가장 가까운 T2와 가장 먼 T1이 하나씩 받음.', { s: '강공격 둘', cast: '파괴의 날개', by: KF, face: 0, hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: BLU }, '다른 사람이 T2보다 가깝거나 T1보다 멀면 강공격이 그쪽으로 감.']
            ],
            roles: R0({ T1: ['왼쪽 · 발판 맨 끝', '생존기'], T2: ['가운데 · 안쪽', '생존기'], H1: ['오른쪽 · 한 칸 안', ''], H2: ['오른쪽 · 한 칸 안', ''], D1: ['오른쪽 · 한 칸 안', ''], D2: ['오른쪽 · 한 칸 안', ''], D3: ['오른쪽 · 한 칸 안', ''], D4: ['오른쪽 · 한 칸 안', ''] }),
            kp: ['T2 가장 안쪽', 'T1 가장 바깥', '나머지는 그 사이'] },

          { h: '종말의 포옹 ② → 심판의 빛(전멸) 전에 케프카 체력을 0.1% 아래로 → 숨은 조건 셋을 지켰으면 3단계', en: 'Ultimate Embrace 2 · Light of Judgment', cast: '종말의 포옹',
            d: [...MARKS, U(KF, C0, { md: '신' }), HIT([-2, -46], 25, 2, { on: 'T1' })],
            cap: '강공격 직후라 탱커 회복을 먼저 챙김 · 케프카가 전멸 공격 「심판의 빛」을 시전하기 전에 체력을 0.1% 아래로 줄이면 전환 장면으로 넘어감 · 1단계의 숨은 조건을 하나라도 놓쳤으면 여기서 임무가 끝나고 3단계는 나오지 않음(빈 보물상자가 나옴)',
            start: { T1: [-78, -57], T2: [0, -66], D1: [62, -54], D2: [72, -44], H1: [50, -58], H2: [60, -40], D3: [70, -55], D4: [52, -47] },
            S: [
              ['[종말의 포옹] 탱커 둘이 다시 북쪽에서 겹침: 나머지는 남쪽으로 멀리.', { s: '탱커 둘', cast: '종말의 포옹', by: KF, face: 'T1', aggro: 'T1', mv: { T1: [-5, -46], T2: [5, -46], D1: [[50, 0], [22, 30]], D2: [[56, 6], [32, 24]], H1: [[46, 0], [0, 48]], H2: [[52, 10], [16, 50]], D3: [[54, 10], [-20, 44]], D4: [[44, 8], [36, 44]] }, dur: 2.8, mk: ['T1', 'T2'], mkc: BLU }],
              ['[종말의 포옹] T1 둘레 5m를 둘이 나눠 맞음: 짧은 생존기를 겹침.', { s: '둘이 나눔', cast: '종말의 포옹', by: KF, face: 'T1', aggro: 'T1', hits: { n: 1, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: BLU }],
              ['[심판의 빛] 전멸 공격 시전 중: 남은 체력을 모두 줄여 전환 장면으로.', { s: '마지막 공격', cast: '심판의 빛', by: KF, face: 'T1', aggro: 'T1', tg: TGT(KF), mk: [] }]
            ],
            roles: R0({ T1: ['북쪽에서 나눠 맞음', ''], T2: ['북쪽에서 나눠 맞음', ''], H1: ['탱커 회복', ''], H2: ['탱커 회복', ''], D1: ['공격', ''], D2: ['공격', ''], D3: ['공격', ''], D4: ['공격', ''] }),
            kp: ['전멸 전에 0.1% 아래'] }
        ] },

      /* ================= 3단계: 카오스 · 엑스데스 ================= */
      { id: 'ysn3', name: '3단계 카오스 · 엑스데스 · 블랙홀', color: '#3a5a9a',
        wake: '서쪽에 카오스, 동쪽에 엑스데스. 불 · 물 · 바람 디버프를 크리스탈 자리에 맞춰 풀고, 거대해진 케프카가 밖에서 거드는 동안 블랙홀 직선을 열 번 나눠 맞음.',
        cards: [
          { h: '재구성 → 결전 = 보스마다 가장 가까운 네 명이 정해짐 → 카오스 T1 · H2 · D1 · D2, 엑스데스 T2 · H1 · D3 · D4', en: 'The Decisive Battle', cast: '결전',
            d: [...MARKS, U(CH, [-35, 0]), U(EX, [31, 0])],
            cap: '결전이 끝날 때 카오스에게 가까운 넷은 α, 엑스데스에게 가까운 넷은 β를 받음 → 받은 쪽 보스만 공격할 수 있음 · 받고 나면 두 보스를 가운데로 모아 두고 다음 기믹을 기다림',
            start: { T1: [-34, -20], H2: [-53, -6], D1: [-51, 12], D2: [-36, 21], T2: [40, -18], H1: [51, -8], D3: [49, 10], D4: [38, 19] },
            S: [
              ['[재구성] 서쪽에 카오스, 동쪽에 엑스데스가 나타남: 네 명씩 나눠 섬.', { s: '네 명씩', cast: '재구성', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, mk: ['T1', 'T2'], mkc: BLU }],
              ['[결전] 끝나는 순간 가까운 넷에게 표식: 카오스 쪽 α, 엑스데스 쪽 β.', { s: 'α · β', cast: '결전', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, mk: { T1: 'α', H2: 'α', D1: 'α', D2: 'α', T2: 'β', H1: 'β', D3: 'β', D4: 'β' }, mkc: { T1: RED, H2: RED, D1: RED, D2: RED, T2: YEL, H1: YEL, D3: YEL, D4: YEL } }, '표식과 다른 보스를 때리면 피해가 전혀 들어가지 않음.'],
              ['[결전] T1 · T2가 두 보스를 가운데로 끌고 옴: 모두 가운데 둘레로.', { s: '가운데로', face: { [CH]: 'T1', [EX]: 'T2' }, bm: { [CH]: [-13, 0], [EX]: [13, 0] }, mv: { T1: [-14, -20], T2: [14, -20], H2: [-34, -4], D1: [-30, 12], D2: [-14, 21], H1: [34, -4], D3: [30, 12], D4: [14, 21] }, dur: 1.8, mk: [] }]
            ],
            roles: R0({ T1: ['카오스 담당', ''], T2: ['엑스데스 담당', ''], H1: ['엑스데스 쪽', ''], H2: ['카오스 쪽', ''], D1: ['카오스 쪽', ''], D2: ['카오스 쪽', ''], D3: ['엑스데스 쪽', ''], D4: ['엑스데스 쪽', ''] }),
            fx: [['d', '결전 α · β', '네 명씩', '', '같은 표식의 보스만 공격 가능']],
            kp: ['카오스 T1 H2 D1 D2', '엑스데스 T2 H1 D3 D4'] },

          { h: '고통의 심핵 = 전체 공격 + 불 · 물(시간 다름) + 역풍 · 바람 디버프 → 크리스탈 셋의 자리를 보고 두 보스를 떼어 놓음', en: 'Bowels of Agony', cast: '고통의 심핵',
            d: [...MARKS, U(CH, [-13, 0]), U(EX, [13, 0]), U(XA, V(0, -80), { sq: 2 }), U(XW, V(66, 0), { sq: 2 }), U(XF, V(-66, 0), { sq: 2 })],
            cap: '혼돈의 불 = 시간이 끝나면 내 둘레 5m 폭발, 이어서 불 크리스탈에 가까운 두 명에게 도넛 · 혼돈의 물 = 내 둘레 도넛(안쪽 4m만 안전), 이어서 물 크리스탈에 가까운 두 명에게 둘레 5m · 둘은 탱 · 힐 하나와 딜러 하나씩, 18초와 45초로 나뉨 · 혼돈의 역풍 = 정면으로, 혼돈의 바람 = 등으로 넉백을 맞아야 풀림(나중에 진공파로) · 불과 물 크리스탈은 마주 보고 바람은 그 사이 · 자리는 언제나 바람 크리스탈 기준(그림은 바람 북서 · 물 북동 · 불 남서인 예시)',
            start: { T1: [-14, -20], T2: [14, -20], H2: [-34, -4], D1: [-30, 12], D2: [-14, 21], H1: [34, -4], D3: [30, 12], D4: [14, 21] },
            S: [
              ['[고통의 심핵] 전체 공격: 두 보스 둘레에서 함께 받고 회복.', { s: '전체 공격', cast: '고통의 심핵', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, tint: DARK, mk: ['H1', 'H2'], mkc: GRN }],
              ['[혼돈의 불 · 혼돈의 물] 디버프와 크리스탈 확인: H1 · D3 불(18초), T2 · D2 물(45초)인 예시.', { s: '디버프 확인', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, mk: { H1: '불', D3: '불', T2: '물', D2: '물' }, mkc: { H1: RED, D3: RED, T2: BLU, D2: BLU } }, '불이 먼저인지 물이 먼저인지에 따라 첫 폭발의 모양이 바뀜. 자리는 어느 쪽이든 같음.'],
              ['[고통의 심핵] 카오스는 바람 크리스탈로, 엑스데스는 그 반대편 끝으로: T2가 멀리 끌고 감.', { s: '보스 떼기', face: { [CH]: 'T1', [EX]: 'T2' }, bm: { [CH]: V(0, -62), [EX]: V(0, 66) }, mv: { T1: V(-5, -36), T2: V(-10, 84), H1: V(4, -21), H2: V(-6, -21), D1: V(-24, -62), D2: V(-20, -78), D3: V(60, 26), D4: V(60, -20) }, dur: 2.4, mk: [] }]
            ],
            roles: R0({ T1: ['카오스를 바람 쪽으로', ''], T2: ['엑스데스를 반대편으로', ''], H1: ['전체 회복', '배리어 준비'], H2: ['전체 회복', '배리어 준비'], D1: ['카오스 쪽', ''], D2: ['카오스 쪽', ''], D3: ['물 크리스탈 쪽', ''], D4: ['물 크리스탈 쪽', ''] }),
            fx: [['d', '혼돈의 불', '탱 · 힐 하나 + 딜러 하나', '18 / 45초', '둘레 5m 폭발'], ['d', '혼돈의 물', '탱 · 힐 하나 + 딜러 하나', '18 / 45초', '둘레 도넛'], ['d', '혼돈의 역풍', '네 명', '', '정면으로 넉백 맞기'], ['d', '혼돈의 바람', '네 명', '', '등으로 넉백 맞기']],
            kp: ['카오스 = 바람 크리스탈', '엑스데스 = 반대편'] },

          { h: '첫 불(또는 물) = 직군별 고정 자리에서 받음: 탱 · 힐 넷과 근딜 둘은 겹쳐서, D3 · D4는 물 크리스탈 양옆 → 이어서 크리스탈 공격', en: 'Chaotic Flame / Chaotic Water 1 · Thunder III', cast: '선더가',
            d: [...MARKS, U(CH, V(0, -62)), U(EX, V(0, 66)), U(XA, V(0, -80)), U(XW, V(66, 0)), U(XF, V(-66, 0)), ZC(V(0, 66), 75, 1, 'warn', 1, { c: '#a070f0' }), ZC(V(0, 66), 75, 2, 'bad', 2, { c: '#a070f0' }), HIT(SPR.H1, 25, 2, { on: 'H1', c: RED }), HIT(SPR.D3, 25, 2, { on: 'D3', c: RED }), DN(V(0, -26), 20, 50, 3, 'buf', 3, { c: RED })],
            cap: '탱 · 힐 넷은 카오스와 가운데 사이, 근딜 둘은 카오스 뒤쪽 불 크리스탈 편 가장자리, D3 · D4는 물 크리스탈 양옆 숫자징 바깥 · 불이 먼저면: 내 둘레 폭발(겹친 사람은 함께 맞음) → 불 크리스탈에 가까운 두 명에게 도넛, 겹쳐 있으면 안쪽이라 다른 사람은 안 맞음 · 물이 먼저면: 도넛 → 물 크리스탈에 가까운 D3 · D4에게 둘레 5m · 같은 때 엑스데스가 둘레 15m 선더가 → T2는 시전이 시작되면 카오스 쪽으로 돌아옴',
            start: { T1: V(-5, -36), T2: V(-10, 84), H1: V(4, -21), H2: V(-6, -21), D1: V(-24, -62), D2: V(-20, -78), D3: V(60, 26), D4: V(60, -20) },
            S: [
              ['[선더가] 엑스데스 둘레 15m가 커짐: T2가 돌아오고, 모두 고정 자리로.', { s: '고정 자리', cast: '선더가', by: EX, face: { [CH]: 'T1', [EX]: 0 }, mv: Object.assign({}, SPR, { T2: [V(-34, 66), V(-30, 0), SPR.T2] }), dur: 2.6, mk: { H1: '불', D3: '불' }, mkc: RED }],
              ['[혼돈의 불] H1 · D3 둘레 5m(예시): 겹친 탱 · 힐 넷은 함께, D3은 혼자 맞음.', { s: '불 폭발', cast: '선더가', by: EX, face: { [CH]: 'T1' }, tint: FIRE, mk: { H1: '불', D3: '불' }, mkc: RED }, '탱커는 카오스의 자동 공격과 겹치면 위험하므로 폭발에 맞춰 짧은 생존기를 켬.'],
              ['[혼돈의 불] 불 크리스탈에 가까운 두 명에게 도넛: 네 명이 붙어 있어 아무도 걸리지 않음.', { s: '도넛', by: XF, face: { [CH]: 'T1' }, mk: ['T1', 'H1'], mkc: RED }]
            ],
            roles: R0({ T1: ['가운데 겹침', '카오스'], T2: ['돌아와 겹침', ''], H1: ['가운데 겹침', '배리어'], H2: ['가운데 겹침', '배리어'], D1: ['카오스 뒤 가장자리', ''], D2: ['카오스 뒤 가장자리', ''], D3: ['물 크리스탈 옆', '홀로'], D4: ['물 크리스탈 옆', '홀로'] }),
            kp: ['자리는 늘 같음', '겹친 채 움직이지 않기'] },

          { h: '선더가(강공격) = 엑스데스에게 가장 가까운 사람에게 두 번 → T2가 혼자 무적으로 → 끝나면 카오스 옆으로 끌어옴', en: 'Thunder III (tankbuster)', cast: '선더가',
            d: [...MARKS, U(CH, V(0, -62)), U(EX, V(0, 66)), U(XA, V(0, -80)), U(XW, V(66, 0)), U(XF, V(-66, 0)), ...[1, 2].map(q => HIT(V(0, 40), 25, q, { on: 'T2', c: THU }))],
            cap: '같은 이름의 다른 공격: 이번 선더가는 가장 가까운 한 명에게 둘레 5m 강공격 두 번 · 한 번 맞으면 번개 저항력이 떨어져 두 번째는 버티기 어려움 → 무적 기술 하나로 두 번을 모두 받음 · 엑스데스가 시전하는 동안 결전 표식이 풀리므로 나머지는 모두 카오스를 공격',
            start: SPR,
            S: [
              ['[선더가] T2가 엑스데스에게 달려가 무적: 첫 번째를 혼자 받음.', { s: 'T2 무적', cast: '선더가', by: EX, face: { [CH]: 'T1', [EX]: 'T2' }, mv: { T2: V(0, 40), D3: V(46, 6), D4: V(46, -14), D1: V(-24, -70), D2: V(-14, -84) }, dur: 1.8, mk: ['T2'], mkc: BLU }],
              ['[선더가] 3초 뒤 두 번째도 T2: 나머지는 카오스 공격.', { s: '두 번째', cast: '선더가', by: EX, face: { [CH]: 'T1', [EX]: 'T2' }, hits: { n: 1, on: ['T2'] }, tg: Object.assign(TGT(CH), { T2: EX }), mk: ['T2'], mkc: BLU }],
              ['[선더가] 끝나면 엑스데스를 카오스 옆으로: T2가 바로 끌고 옴.', { s: '두 보스 모으기', face: { [CH]: 'T1', [EX]: 'T2' }, bm: { [EX]: V(27, -58) }, mv: { T2: [V(26, 10), V(14, -30)], T1: V(-6, -36), H1: V(-10, -22), H2: V(2, -20), D3: V(54, 14), D4: V(48, 4) }, dur: 2.2, mk: [] }]
            ],
            roles: R0({ T1: ['카오스 유지', ''], T2: ['혼자 두 번', '무적'], H1: ['회복', ''], H2: ['회복', ''], D1: ['카오스 공격', ''], D2: ['카오스 공격', ''], D3: ['카오스 공격', ''], D4: ['카오스 공격', ''] }),
            kp: ['T2 무적으로 두 번'] },

          { h: '가로/세로 내파 = 카오스가 부채꼴 둘을 두 번 → 가로는 양옆부터, 세로는 앞뒤부터 → 곧바로 두 번째 물(또는 불)', en: 'Latitudinal / Longitudinal Implosion · Chaotic Water 2', cast: '가로 내파',
            d: [...MARKS, U(CH, V(0, -62)), U(EX, V(27, -58)), U(XA, V(0, -80)), U(XW, V(66, 0)), U(XF, V(-66, 0)), ...CROSS(V(0, -62), 45, 1, 'warn', 1), ...CROSS(V(0, -62), 45, 2), ...CROSS(V(0, -62), 135, 3), DN(SPR.D2, 20, 50, 4, 'buf', 4, { c: BLU }), DN(V(0, -26), 20, 50, 4, 'buf', 4, { c: BLU }), HIT(SPR.D3, 25, 5, { on: 'D3', c: BLU }), HIT(SPR.D4, 25, 5, { on: 'D4', c: BLU })],
            cap: '가로 내파 = 양옆 90° 둘 → 2초 뒤 앞뒤 90° 둘 · 세로 내파 = 앞뒤 → 양옆 · 처음엔 비는 쪽, 터지면 방금 터진 쪽으로 · D3 · D4는 멀리서 물 크리스탈 쪽 숫자징 앞뒤로만 움직여 피함 · 두 번째 폭발이 끝나자마자 남은 디버프(예시 T2 · D2의 물)가 터지므로 처음과 같은 고정 자리로 · 물 도넛은 안쪽 4m가 안전하니 겹친 사람끼리 바짝 붙음',
            start: { T1: V(-6, -36), T2: V(14, -30), H1: V(-10, -22), H2: V(2, -20), D1: V(-24, -70), D2: V(-14, -84), D3: V(54, 14), D4: V(48, 4) },
            S: [
              ['[가로 내파] 시전 이름이 「가로」(예시): 양옆이 먼저이니 모두 카오스 앞이나 뒤로.', { s: '앞 · 뒤로', cast: '가로 내파', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, mv: { T1: V(-4, -38), T2: V(6, -38), H1: V(-8, -28), H2: V(4, -28), D1: V(-8, -88), D2: V(4, -90), D3: V(58, 24), D4: V(48, 14) }, mk: [] }],
              ['[가로 내파] 양옆 부채꼴 둘: 앞뒤에서 피함.', { s: '양옆', cast: '충격파', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, mk: [] }],
              ['[가로 내파] 2초 뒤 앞뒤 부채꼴 둘: 방금 터진 양옆으로 한 걸음 돌아감.', { s: '앞뒤', cast: '충격파', by: CH, face: { [CH]: V(0, 0), [EX]: 'T2' }, mv: { T1: V(-26, -56), T2: V(-26, -47), H1: V(-35, -52), H2: V(-36, -43), D1: V(-28, -72), D2: V(-20, -70), D3: V(82, -6), D4: V(72, -16) }, dur: 1.2, mk: [] }],
              ['[혼돈의 물] 곧바로 고정 자리: T2와 D2 둘레에 도넛, 겹친 사람은 안쪽에 있어 안전.', { s: '물 도넛', face: { [CH]: 'T1', [EX]: 'T2' }, tint: WATER, mv: SPR, dur: 1.6, mk: { T2: '물', D2: '물' }, mkc: BLU }, '도넛은 바깥 10m까지 닿음. 직군끼리 떨어진 거리가 10m를 넘어야 서로 걸리지 않음.'],
              ['[혼돈의 물] 물 크리스탈에 가까운 D3 · D4에게 둘레 5m: 둘이 따로 받음.', { s: '물 원형', by: XW, face: { [CH]: 'T1', [EX]: 'T2' }, mk: ['D3', 'D4'], mkc: BLU }]
            ],
            roles: R0({ T1: ['앞뒤 ↔ 양옆', '고정 자리'], T2: ['앞뒤 ↔ 양옆', '고정 자리'], H1: ['앞뒤 ↔ 양옆', '회복'], H2: ['앞뒤 ↔ 양옆', '회복'], D1: ['앞뒤 ↔ 양옆', '카오스 뒤 가장자리'], D2: ['앞뒤 ↔ 양옆', '카오스 뒤 가장자리'], D3: ['멀리서 피함', '물 크리스탈 옆'], D4: ['멀리서 피함', '물 크리스탈 옆'] }),
            kp: ['가로 = 양옆 먼저', '세로 = 앞뒤 먼저'] },

          { h: '그림자 타격 + 진공파 = D3이 반대편 끝에서 카오스를 유도 → 역풍은 엑스데스를 보고, 바람은 등지고 넉백 → 바람 쉐어 여덟 명', en: 'Umbra Smash · Vacuum Wave · Cyclone', cast: '진공파',
            d: [...MARKS, U(CH, V(0, -62)), U(EX, V(27, -58)), U(XA, V(0, -80)), HIT(V(0, 88), 40, 2, { c: '#7a5ad0' }), ZC(V(0, 14), 30, 4, 'buf', 4, { c: GRN, fall: 0 })],
            cap: '그림자 타격 = 가장 먼 사람에게 뛰어들어 멀수록 약한 피해 → D3이 끝에서 유도하고 시전이 보이면 본대로 돌아옴 · 진공파 = 엑스데스에게서 밀려나는 넉백 · 혼돈의 역풍은 정면으로 맞아야, 혼돈의 바람은 등으로 맞아야 풀리고 넉백도 짧아짐 · 풀린 사람 수만큼 바람 크리스탈이 둘레 6m 쉐어를 떨어뜨림 → 여덟 명이 한꺼번에 풀리므로 T2가 3단 리미트 브레이크를 켜고 모두 겹쳐 맞음 · T1만 따로 빠져 1대 7로 나눠 맞는 공대도 있음',
            start: SPR,
            S: [
              ['[그림자 타격] D3이 반대편 끝으로: 나머지는 엑스데스 앞에 모임.', { s: '끝에서 유도', cast: '그림자 타격', by: CH, face: { [CH]: 'D3', [EX]: 'T2' }, bm: { [EX]: V(0, -62), [CH]: V(-27, -58) }, mv: Object.assign(V8([0, -34], 5), { D3: [V(66, 70), V(0, 88)] }), dur: 2.4, mk: ['D3'], mkc: PUR }],
              ['[그림자 타격] 카오스가 D3이 있던 곳으로 뛰어듦: D3은 이미 본대로 돌아오는 중.', { s: '카오스 도약', cast: '그림자 타격', by: CH, face: { [EX]: 'T2' }, bm: { [CH]: V(0, 84) }, mv: { D3: [V(20, 40), V8([0, -34], 5).D3] }, dur: 2, mk: ['D3'], mkc: PUR }],
              ['[진공파] 방향 맞춰 밀려남: 역풍(T1 · H1 · D1 · D3)은 엑스데스를 보고, 바람(T2 · H2 · D2 · D4)은 등짐.', { s: '방향 맞춰 넉백', cast: '진공파', by: EX, face: { [EX]: 'T2' }, pface: { T1: EX, H1: EX, D1: EX, D3: EX, T2: 135, H2: 135, D2: 135, D4: 135 }, kb: [KB(R8, 135, 48)], mk: { T1: '역풍', H1: '역풍', D1: '역풍', D3: '역풍', T2: '바람', H2: '바람', D2: '바람', D4: '바람' }, mkc: { T1: ORA, H1: ORA, D1: ORA, D3: ORA, T2: GRN, H2: GRN, D2: GRN, D4: GRN } }, '방향이 틀리면 디버프가 남고, 남은 채 시간이 끝나면 쓰러짐. 넉백도 두 배로 길어짐.'],
              ['[혼돈의 바람] 풀린 여덟 명에게 바람 쉐어: T2 리미트 브레이크로 모두 겹쳐 맞음.', { s: '여덟 명 쉐어', by: XA, face: { [EX]: 'T2', [CH]: 'T1' }, mk: ['T2'], mkc: GRN }]
            ],
            roles: R0({ T1: ['엑스데스 앞', ''], T2: ['엑스데스 앞', '3단 리미트 브레이크'], H1: ['엑스데스 앞', '배리어'], H2: ['엑스데스 앞', '배리어'], D1: ['엑스데스 앞', ''], D2: ['엑스데스 앞', ''], D3: ['반대편 끝에서 유도', '바로 복귀'], D4: ['엑스데스 앞', ''] }),
            fx: [['d', '혼돈의 역풍', '네 명', '', '엑스데스를 바라보고'], ['d', '혼돈의 바람', '네 명', '', '엑스데스를 등지고']],
            kp: ['역풍 = 보기 · 바람 = 등지기', 'T2 3단 리미트 브레이크'] },

          { h: '알테마 블래스터 = 케프카가 끝에서 여덟 번 돌진 → 주사위 1번은 첫 등장의 반대편, 도는 방향은 거꾸로 → 징과 징 사이 끝', en: 'Ultima Blaster', cast: '알테마 블래스터',
            d: [...MARKS, U(CH, V(0, 84)), U(EX, V(0, -62)), ...[0, 45, 90].map((a, i) => U(NM(KF, i), P(a, 104), Object.assign({ sq: 1 + (i > 0), out: 'fade', face: a + 180, r: 9 }, i ? { gq: 2 } : {}))), LINE(P(0, 100), 180, 200, 30, 1, 'warn', 1, { c: '#a050e0' }), ...[1, 2].map(i => LINE(P(45 * i, 100), 45 * i + 180, 200, 30, 2, 'warn', 2, { c: '#a050e0' })), ...DICE.map((r, i) => LINE(P(-45 * i, 100), ANG(P(-45 * i, 100), DICP[r]), 205, 30, 4, 'buf', 4, { c: '#a050e0' }))],
            cap: '보라빛 케프카가 가장자리에서 가장자리로 돌진하며 시계 또는 반시계로 여덟 번 돎 → 기억할 것 둘: 처음 나타난 자리, 도는 방향 · 진공파 뒤 여덟 명에게 주사위 1~8 · 1번은 첫 등장 자리의 반대편에서 도는 방향 반대쪽 첫 칸, 그 뒤로 도는 방향의 반대로 한 칸씩, 모두 징과 징 사이 맨 끝 · 직선은 멀리서 맞을수록 약함 · 그림은 북쪽에서 시계 방향으로 돈 예시 → 1번이 C징과 3번 징 사이, 이어서 반시계로 2 ~ 8번',
            start: V8([0, 14], 5),
            S: [
              ['[알테마 블래스터 전조] 첫 케프카가 북쪽(A징)에 나타나 남쪽으로 지나감: 이 자리를 기억.', { s: '첫 등장', cast: '알테마 블래스터', by: KF, face: { [CH]: 'T1', [EX]: 'T2' }, mk: [] }],
              ['[알테마 블래스터 전조] 다음은 북동, 그다음은 동쪽: 시계 방향으로 도는 것을 확인.', { s: '도는 방향', cast: '알테마 블래스터', by: KF, face: { [CH]: 'T1', [EX]: 'T2' }, mk: [] }, '여덟 번을 모두 외울 필요 없음. 첫 자리와 다음 자리만 보면 방향까지 정해짐.'],
              ['[알테마 블래스터] 주사위 1번은 C징과 3번 징 사이: 2번부터 반시계로 한 칸씩 끝에 섬.', { s: '주사위 자리', by: KF, face: { [CH]: 0, [EX]: 0 }, bm: { [CH]: [16, 16] }, mv: DICP, dur: 2.6, mk: Object.fromEntries(DICE.map((r, i) => [r, String(i + 1)])), mkc: PUR }],
              ['[알테마 블래스터] 번호 순서대로 직선이 지나감: 끝에 붙어 한 명씩 받음.', { s: '직선 여덟', cast: '알테마 블래스터', by: KF, face: { [CH]: 0, [EX]: 0 }, mk: Object.fromEntries(DICE.map((r, i) => [r, String(i + 1)])), mkc: PUR }]
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['주사위 번호 자리', '징과 징 사이 맨 끝']]))),
            kp: ['첫 자리의 반대편 = 1번', '도는 방향의 반대로'] },

          { h: '선더가 ②(T2 → T1 한 대씩) + 결전 ② = 카오스 조는 바짝 붙고 나머지는 멀리 → 이번 표식은 보스가 쓰러질 때까지 유지', en: 'Thunder III 2 · The Decisive Battle 2', cast: '선더가',
            d: [...MARKS, U(CH, [16, 16]), U(EX, V(0, -62)), HIT([-68, -44], 25, 1, { on: 'T2', c: THU }), HIT([-68, -44], 25, 2, { on: 'T1', c: THU })],
            cap: '무적이 아직 돌아오지 않으므로 두 탱커가 한 대씩: T2가 먼저 가장 가까이 서서 첫 번째, 곧바로 물러나고 T1이 들어가 두 번째 · 서로의 둘레 5m에 겹치지 않음 · 이어지는 결전 ②는 처음과 같은 조로: T1 · H2 · D1 · D2가 카오스에게 붙어 α, 나머지는 멀리 떨어져 β · 이때 두 보스의 체력이 같아짐',
            start: DICP,
            S: [
              ['[선더가] 엑스데스를 북서쪽에: T2가 가장 가까이에서 첫 번째를 받음.', { s: 'T2 첫 번째', cast: '선더가', by: EX, face: { [EX]: 'T2', [CH]: 'T1' }, bm: { [EX]: [-52, -30] }, mv: { T2: [-68, -44], T1: [[70, 50], [30, -8], [-22, -12]], D1: [[-80, 0], [-4, 34]], D2: [36, 22], H1: [[-60, -60], [0, -50], [30, -44]], H2: [30, 36], D3: [[-30, 70], [10, 44]], D4: [40, 8] }, dur: 3, mk: ['T2'], mkc: BLU }],
              ['[선더가] 두 번째는 T1: T2가 남쪽으로 빠지는 동시에 T1이 가장 가까이로.', { s: 'T1 두 번째', cast: '선더가', by: EX, face: { [EX]: 'T1' }, mv: { T1: [[-40, -52], [-68, -44]], T2: [[-78, -20], [-62, 6]] }, dur: 1.6, mk: ['T1'], mkc: BLU }, '첫 번째를 맞으면 번개 저항력이 떨어져, 같은 사람이 두 번 맞으면 버티지 못함.'],
              ['[결전] 카오스에게 T1 · H2 · D1 · D2가 바짝: 나머지 넷은 북쪽으로 멀리.', { s: '다시 α · β', cast: '결전', by: EX, face: { [EX]: 'T2', [CH]: 'T1' }, bm: { [CH]: [0, 14] }, mv: { T1: [[-40, -4], [-20, 8]], H2: [6, 34], D1: [-14, 30], D2: [20, 22], T2: [-72, -36], H1: [32, -42], D3: [[34, 30], [46, -10], [38, -52]], D4: [44, -34] }, dur: 2.2, mk: { T1: 'α', H2: 'α', D1: 'α', D2: 'α', T2: 'β', H1: 'β', D3: 'β', D4: 'β' }, mkc: { T1: RED, H2: RED, D1: RED, D2: RED, T2: YEL, H1: YEL, D3: YEL, D4: YEL } }]
            ],
            roles: R0({ T1: ['두 번째 선더가', '결전은 카오스'], T2: ['첫 번째 선더가', '결전은 엑스데스'], H1: ['탱커 회복', '엑스데스 조'], H2: ['탱커 회복', '카오스 조'], D1: ['카오스 조', ''], D2: ['카오스 조', ''], D3: ['엑스데스 조', '카오스에서 멀리'], D4: ['엑스데스 조', '카오스에서 멀리'] }),
            kp: ['T2 → T1 한 대씩', '결전 조는 처음 그대로'] },

          { h: '선더가 ③ → 맥시멈 → 지진 = 모두 체력 1 + 흙 디버프(블랙홀 직선 세 번 맞으면 풀림) → 순서대로 머리 표식', en: 'Thunder III 3 · Maximum · Earthquake', cast: '지진',
            d: [...MARKS, U(CH, [0, 14]), U(EX, [-52, -30]), HIT([-68, -44], 25, 1, { on: 'T2', c: THU }), HIT([-68, -44], 25, 2, { on: 'T1', c: THU }), GIANT(0, { env: undefined, sq: 3 })],
            cap: '지진 = 전원 체력이 1이 되고, 혼돈의 흙(여덟 명)과 혼돈의 진흙(두 명)이 붙음 · 진흙은 체력을 가득 채우면 풀림 · 흙은 쓰러질 만한 피해를 맞으면 체력 1로 버티며 풀림 → 블랙홀 직선을 세 번 맞아 품 · 흙의 남은 시간이 짧은 순서로 1번 세 명 · 2번 세 명 · 3번 두 명 → 머리 표식: 1번 = 숫자 1 · 2 · 3, 2번 = 속박 1 · 2 · 3, 3번 = 금지 1 · 2 · T2가 1번이면 늘 숫자 3(엑스데스를 옮길 시간이 필요함)',
            start: { T1: [-20, 8], H2: [6, 34], D1: [-14, 30], D2: [20, 22], T2: [-72, -36], H1: [32, -42], D3: [38, -52], D4: [44, -34] },
            S: [
              ['[선더가] 다시 T2가 첫 번째: 카오스는 가운데에 세워 둠.', { s: 'T2 첫 번째', cast: '선더가', by: EX, face: { [EX]: 'T2', [CH]: 'T1' }, bm: { [CH]: [0, 0] }, mv: { T2: [-68, -44], T1: [-22, -8], H2: [6, 24], D1: [-12, 20], D2: [20, 12], H1: [14, -28], D3: [24, -22], D4: [28, -6] }, dur: 1.6, mk: ['T2'], mkc: BLU }],
              ['[선더가] T1이 두 번째: T2는 남쪽으로 빠짐.', { s: 'T1 두 번째', cast: '선더가', by: EX, face: { [EX]: 'T1' }, mv: { T1: [[-40, -52], [-68, -44]], T2: [[-78, -20], [-62, 6]] }, dur: 1.6, mk: ['T1'], mkc: BLU }],
              ['[지진] 거대해진 케프카가 북쪽에: 전체 공격으로 모두 체력 1, 바로 회복 시작.', { s: '모두 체력 1', cast: '지진', by: CH, face: { [EX]: 'T2', [CH]: 'T1' }, tint: { c: '#c09050', a: 0.18 }, bm: { [EX]: EC, [CH]: CC }, mv: { T1: [[-40, -52], [-14, -28]], T2: [[-40, -20], [26, -32]], H1: [30, -14], H2: [8, 32], D1: [-16, 26], D2: [20, 22], D3: [28, 0], D4: [-24, 10] }, dur: 2, mk: ['H1', 'H2'], mkc: GRN }],
              ['[혼돈의 흙] 순서 확인 뒤 표식: 숫자 1 ~ 3 · 속박 1 ~ 3 · 금지 1 ~ 2(그림은 예시).', { s: '머리 표식', cast: '지진', by: CH, face: { [EX]: 'T2', [CH]: 'T1' }, mv: { T1: [-30, -36], T2: [44, -40], H1: [58, -12], H2: [14, 50], D1: [-30, 38], D2: [44, 34], D3: [56, 12], D4: [-50, 4] }, dur: 1.4, ...HM(...R8) }, '블랙홀 열 번의 담당이 이 표식만으로 모두 정해짐.']
            ],
            roles: R0({ T1: ['두 번째 선더가', ''], T2: ['첫 번째 선더가', '1번이면 숫자 3'], H1: ['위쪽부터 회복', '진흙 둘 가득'], H2: ['아래쪽부터 회복', '진흙 둘 가득'], D1: ['표식 남기기', ''], D2: ['표식 남기기', ''], D3: ['표식 남기기', ''], D4: ['표식 남기기', ''] }),
            fx: [['d', '혼돈의 흙', '여덟 명', '순서 1 · 2 · 3', '블랙홀 직선 세 번으로 풂'], ['d', '혼돈의 진흙', '두 명', '', '체력을 가득 채워 풂']],
            kp: ['1번 숫자 · 2번 속박 · 3번 금지'] },

          { h: '진흙 회복 → 철썩철썩 따귀 ① = 밖의 케프카가 든 손 쪽 절반이 터짐 → 왼손이면 오른쪽에서 여덟 명 쉐어, 오른손이면 왼쪽에서 직군 쉐어', en: 'Slap Happy', cast: '철썩철썩 따귀',
            d: [...MARKS, U(CH, CC), U(EX, EC), GIANT(0), GH(0, -1, 2, 4), ...SLAP(0, -1, 2, 'warn', 2), ...SLAP(0, -1, 3), MIDC(4), CQ(C0, 90, 60, 100, 4, 'buf', 4, { c: ORA })],
            cap: '왼쪽 · 오른쪽은 모두 케프카를 마주 보고 말함 · 손이 올라간 쪽 절반(반지름 13m 셋)이 차례로 터지고, 이어서 가운데 6m와 부채꼴 쉐어 · 왼손 → 오른쪽으로 피한 뒤 여덟 명이 한 부채꼴(60°)에 모임 · 오른손 → 왼쪽으로 피한 뒤 탱커 · 힐러 · 딜러가 따로 모여 45°씩 셋 · 진흙 두 명은 그 전에 힐러가 조금 시간 차를 두고 체력을 가득 채움(풀릴 때마다 전체 공격)',
            start: { T1: [-30, -36], T2: [44, -40], H1: [58, -12], H2: [14, 50], D1: [-30, 38], D2: [44, 34], D3: [56, 12], D4: [-50, 4] },
            S: [
              ['[혼돈의 진흙] H1 · H2가 진흙 두 명(예시 D3 · D4)을 하나씩 가득 채움: 풀릴 때마다 전체 피해.', { s: '진흙 회복', cast: '지진', by: CH, mv: { T1: [-14, -28], T2: [26, -32], H1: [30, -14], H2: [-8, 32], D1: [-20, 24], D2: [20, 26], D3: [29, 6], D4: [-26, 10] }, face: { [EX]: 'T2', [CH]: 'T1' }, tint: { c: '#c09050', a: 0.14 }, mk: ['D3', 'D4'], mkc: GRN }],
              ['[철썩철썩 따귀] 북쪽 케프카가 왼손을 듦(예시): 모두 오른쪽(동쪽)으로.', { s: '왼손', cast: '철썩철썩 따귀', by: KF, face: { [EX]: 'T2', [CH]: 'T1' }, mv: Object.assign(A8([52, 0], 6), { D4: [[-10, 34], [30, 36], A8([52, 0], 6).D4], D1: [[14, 36], A8([52, 0], 6).D1] }), dur: 2, mk: [] }],
              ['[철썩철썩 따귀] 서쪽 절반이 세 번 이어서 터짐: 동쪽에 모여 있음.', { s: '서쪽 절반', cast: '철썩철썩 따귀', by: KF, face: { [EX]: 0, [CH]: 0 }, mk: [] }],
              ['[철썩철썩 따귀] 가운데 폭발과 부채꼴 쉐어: 여덟 명이 동쪽에서 함께 맞음.', { s: '여덟 명 쉐어', by: KF, face: { [EX]: 0, [CH]: 0 }, hits: { n: 1, on: '*' }, mk: [] }, '오른손이었다면 서쪽에서 탱커 · 힐러 · 딜러가 세 갈래로 나뉘어 맞음.']
            ],
            roles: R0({ T1: ['손 반대편', ''], T2: ['손 반대편', ''], H1: ['진흙 회복', '손 반대편'], H2: ['진흙 회복', '손 반대편'], D1: ['손 반대편', ''], D2: ['손 반대편', ''], D3: ['손 반대편', ''], D4: ['손 반대편', ''] }),
            kp: ['왼손 → 여덟 명', '오른손 → 직군끼리'] },

          { h: '블랙홀 ① · ② = 첫 줄은 숫자 2, 둘째 줄 두 개는 숫자 1이 7시에서 혼자 → 동시에 선더가 ④는 T1이 무적으로', en: 'Black Hole 1 · 2 · Thunder III 4', cast: '블랙홀',
            d: [...MARKS, U(CH, CC), U(EX, EC), GIANT(0), ...BHS(1), TIE('N', 'D2', BT.N, 1, 2), RAY('N', BT.N, 2), TIE('W', 'D1', [-23, 20], 3, 4), TIE('S', 'D1', [-23, 20], 3, 4), RAY('W', [-23, 20], 4), RAY('S', [-23, 20], 4), HIT([-52, -16], 25, 4, { on: 'T1', c: THU }), HIT([-52, -16], 25, 5, { on: 'T1', c: THU })],
            cap: '바깥 블랙홀에서 줄이 이어지고 잠시 뒤 그 줄을 따라 폭 6m 직선(무의 파동) · 줄은 가로채서 옮길 수 있고, 한 번 맞을 때마다 흙을 푸는 세 번 중 한 번이 채워짐 · 첫 줄이 12시면 둘째 줄 두 개는 6시와 9시로 정해져 있음(첫 줄의 반대편과 그 다음 칸) · 담당이 아닌 사람은 가운데에서 움직이지 않음 · 블랙홀에 닿지 않기 · 엑스데스의 선더가는 가장 가까운 사람에게 가므로 T1만 붙고 모두 떨어짐',
            start: A8([52, 0], 6),
            S: [
              ['[블랙홀] 첫 줄이 북쪽에서(예시): 숫자 2(D2)가 줄을 가로채고, 나머지는 가운데로.', { s: '① 숫자 2', cast: '블랙홀', by: EX, face: { [EX]: 'T2', [CH]: 'T1' }, mv: Object.assign({ D2: BT.N }, { T1: [24, -11], H1: [25, 2], H2: [22, 12], D3: [16, 22], D4: [6, 28], T2: [27, -18], D1: [[14, 34], [-6, 34]] }), dur: 2.2, ...HM('D2') }],
              ['[무의 파동] ① 발사: 직선이 D2를 지나감 · T2는 엑스데스를 11시 쪽으로 조금 끌어 놓음.', { s: '① 발사', cast: '무의 파동', by: BH, face: { [EX]: 'T2', [CH]: 'T1' }, bm: { [EX]: [-34, -8] }, mv: { T2: [[4, -40], [-14, -28]] }, mvAfter: true, ...HM('D2') }],
              ['[블랙홀] 둘째 줄 두 개가 서쪽과 남쪽에서: 숫자 1(D1)이 7시에서 둘 다 잡음.', { s: '② 숫자 1', cast: '블랙홀', by: EX, face: { [EX]: 'T1', [CH]: 'T1' }, mv: { D1: [-23, 20], D2: [26, -8], T2: [10, -18], T1: [[14, -26], [-10, -40], [-50, -44], [-52, -16]] }, dur: 2.2, ...HM('D1') }, '한 사람이 두 줄을 받으면 두 번 맞은 것으로 쳐서, 숫자 1은 여기서 세 번 중 두 번을 채움.'],
              ['[무의 파동] 두 직선이 D1을 지나감 · 동시에 선더가 첫 번째: T1이 혼자 무적으로.', { s: '② 발사 + 선더가', cast: '선더가', by: EX, face: { [EX]: 'T1', [CH]: 'T1' }, mk: { D1: '1', T1: '무적' }, mkc: { D1: RED, T1: BLU } }],
              ['[선더가] 3초 뒤 두 번째도 T1: 모두 가운데에서 떨어져 있음.', { s: '두 번째', cast: '선더가', by: EX, face: { [EX]: 'T1', [CH]: 'T1' }, mv: { D1: [-20, 24] }, hits: { n: 1, on: ['T1'] }, mk: ['T1'], mkc: BLU }]
            ],
            roles: R0({ T1: ['선더가 두 번', '무적'], T2: ['엑스데스를 11시로', '가운데로 복귀'], H1: ['가운데', ''], H2: ['가운데', ''], D1: ['숫자 1 · ②의 두 줄', '7시'], D2: ['숫자 2 · ①의 한 줄', ''], D3: ['가운데', ''], D4: ['가운데', ''] }),
            kp: ['① 숫자 2 · ② 숫자 1', '나머지는 가운데'] },

          { h: '파멸 포고 + 철썩철썩 따귀 ② = 카오스가 고개를 돌려 앞쪽 180° → 등 뒤에서 피한 다음, 케프카 손의 반대편으로', en: 'Damning Edict · Slap Happy 2', cast: '파멸 포고',
            d: [...MARKS, U(CH, CC), U(EX, [-34, -8]), GIANT(315), GH(315, 1, 1, 4), HALFP(150, 0, 1, 'warn', 1, '#c07a20'), HALFP(150, 0, 2, 'bad', 2, '#c07a20'), ...SLAP(315, 1, 2, 'warn', 2), ...SLAP(315, 1, 3), MIDC(4), ...[270, 225, 180].map(a => CQ(C0, a, 45, 100, 4, 'buf', 4, { c: ORA }))],
            cap: '파멸 포고 = 카오스가 아무 방향으로나 고개를 돌리고 그 앞 절반을 때림 → 등 뒤가 안전 · 1초쯤 뒤 케프카의 따귀가 이어지므로, 카오스 등 뒤에 있으면서 손 반대편과 가까운 쪽에 붙어 섬 · 그림은 케프카가 북서쪽에서 오른손을 든 예시 → 북동쪽 절반이 터지니 남서쪽으로 · 오른손이니 직군끼리: 탱커 서쪽 · 힐러 남서쪽 · 딜러 남쪽',
            start: { T1: [-52, -16], T2: [10, -18], H1: [24, 2], H2: [22, 12], D1: [-20, 24], D2: [26, -8], D3: [16, 22], D4: [6, 28] },
            S: [
              ['[파멸 포고] 카오스가 남동쪽으로 고개를 돌림: 모두 등 뒤(북서쪽)로, 케프카의 손도 확인.', { s: '등 뒤로', cast: '파멸 포고', by: CH, face: { [CH]: 150, [EX]: 'T1' }, bm: { [EX]: EC }, mv: { T1: [-26, -22], T2: [-20, -34], H1: [[26, -26], [0, -46], [-34, -18]], H2: [[20, -14], [6, -46], [-28, -36]], D1: [-30, -8], D2: [[14, -46], [-14, -46]], D3: [[28, -4], [24, -38], [-6, -48]], D4: [[-20, 26], [-38, -6]] }, dur: 2.6, mk: [] }],
              ['[파멸 포고] 남동쪽 절반이 터짐: 바로 이어 케프카가 오른손을 내려치기 시작.', { s: '앞쪽 절반', cast: '파멸 포고', by: CH, face: { [CH]: 150, [EX]: 'T1' }, mk: [] }],
              ['[철썩철썩 따귀] 북동쪽 절반이 세 번: 남서쪽으로 돌아 탱커 서 · 힐러 남서 · 딜러 남으로.', { s: '북동쪽 절반', cast: '철썩철썩 따귀', by: KF, face: { [CH]: 150, [EX]: 'T1' }, mv: { T1: P(273, 50), T2: P(266, 58), H1: P(229, 50), H2: P(222, 58), D1: P(188, 50), D2: [[-50, 6], [-36, 36], P(172, 50)], D3: [[-54, 0], [-40, 40], P(174, 62)], D4: P(186, 62) }, dur: 1.8, mk: [] }, '카오스가 때린 쪽이 손의 안전한 쪽일 수도 있음. 그때는 카오스가 때린 다음에 들어감.'],
              ['[철썩철썩 따귀] 가운데 폭발과 부채꼴 셋: 직군끼리 나눠 맞음.', { s: '직군 쉐어', by: KF, face: { [CH]: 150, [EX]: 'T1' }, hits: { n: 1, on: '*' }, mk: [] }]
            ],
            roles: R0({ T1: ['등 뒤 → 서쪽', '탱커 쉐어'], T2: ['등 뒤 → 서쪽', '탱커 쉐어'], H1: ['등 뒤 → 남서쪽', '힐러 쉐어'], H2: ['등 뒤 → 남서쪽', '힐러 쉐어'], D1: ['등 뒤 → 남쪽', '딜러 쉐어'], D2: ['등 뒤 → 남쪽', ''], D3: ['등 뒤 → 남쪽', ''], D4: ['등 뒤 → 남쪽', ''] }),
            kp: ['카오스 등 뒤 먼저', '그다음 손 반대편'] },

          { h: '블랙홀 ③ · ④ · ⑤ = 세 줄을 셋이서, 케프카 자리에서 시계 방향으로 → 한 번마다 가장 먼저 끝난 사람이 다음 사람과 교대', en: 'Black Hole 3 · 4 · 5', cast: '블랙홀',
            d: [...MARKS, U(CH, CC), U(EX, EC), GIANT(315), ...BHS(1), TIE('N', 'D1', BT.N, 1, 2), TIE('E', 'D2', BT.E, 1, 3), TIE('S', 'T2', BT.S, 1, 4), TIE('N', 'T1', BT.N, 3, 4), TIE('E', 'H1', BT.E, 4, 4), ...[2, 3, 4].flatMap(q => ['N', 'E', 'S'].map(h => RAY(h, BT[h], q)))],
            cap: '③ = 숫자 1 · 숫자 2 · 숫자 3 → ④ = 속박 1이 숫자 1과 교대 → ⑤ = 속박 2가 숫자 2와 교대 · 줄 자리는 셋 동안 바뀌지 않음 · 케프카가 있는 곳에서 시계 방향으로 먼저 만나는 줄부터 차례로 맡음(그림은 케프카 북서쪽 → 북 · 동 · 남) · 줄을 잡은 사람은 시계 방향으로 80°쯤 돌아가, 직선 셋이 가운데를 비켜 지나가게 함 · 담당이 아닌 사람은 줄이 없는 쪽(서쪽) 가운데에',
            start: { T1: P(273, 50), T2: P(266, 58), H1: P(229, 50), H2: P(222, 58), D1: P(188, 50), D2: P(172, 50), D3: P(174, 62), D4: P(186, 62) },
            S: [
              ['[블랙홀] ③ 세 줄: 숫자 1 북쪽 · 숫자 2 동쪽 · 숫자 3 남쪽 줄을 잡고 시계 방향으로 돌림.', { s: '③ 숫자 1 · 2 · 3', cast: '블랙홀', by: EX, face: { [EX]: 'T1', [CH]: 'T1' }, mv: { D1: [[14, 44], [40, 14], BT.N], D2: BT.E, T2: [[-44, 2], BT.S], T1: P(290, 27), H1: P(272, 27), H2: P(254, 27), D3: [[-16, 48], [-46, 10], P(308, 27)], D4: [[-18, 46], [-46, 4], P(326, 27)] }, dur: 2.8, ...HM('D1', 'D2', 'T2') }],
              ['[무의 파동] ③ 발사: 직선 셋이 가운데를 비켜 지나감 · 숫자 1은 이제 세 번을 모두 채움.', { s: '③ 발사', cast: '무의 파동', by: BH, face: { [EX]: 'T1', [CH]: 'T1' }, ...HM('D1', 'D2', 'T2') }],
              ['[무의 파동] ④ 속박 1(T1)이 숫자 1의 줄을 가로채 교대: 숫자 2와 함께 숫자 3도 한 번 더.', { s: '④ 속박 1 교대', cast: '무의 파동', by: BH, face: { [EX]: 'H1', [CH]: 'H1' }, mv: { T1: [[-6, -34], [22, -34], BT.N], D1: [[32, -26], [8, -36], P(318, 27)] }, dur: 1.8, ...HM('T1', 'D2', 'T2') }, '앞사람이 나가기 전에 뒷사람이 줄을 끊어야 함. 줄이 비면 엉뚱한 사람에게 이어짐.'],
              ['[무의 파동] ⑤ 속박 2(H1)가 숫자 2와 교대: 이때 케프카가 다른 가장자리로 옮겨 감.', { s: '⑤ 속박 2 교대', cast: '무의 파동', by: BH, face: { [EX]: 'D1', [CH]: 'D1', [KF]: 0 }, bm: { [KF]: { to: P(180, 138), tp: 1 } }, mv: { H1: [[-28, 10], [-14, 34], BT.E], D2: [[8, 34], [-16, 28], P(262, 27)] }, dur: 1.8, ...HM('T1', 'H1', 'T2') }]
            ],
            roles: R0({ T1: ['속박 1 · ④⑤', ''], T2: ['숫자 3 · ③④⑤', ''], H1: ['속박 2 · ⑤', ''], H2: ['가운데', '회복'], D1: ['숫자 1 · ③', '여기서 끝'], D2: ['숫자 2 · ③④', '여기서 끝'], D3: ['가운데', ''], D4: ['가운데', ''] }),
            kp: ['③ 1 · 2 · 3', '④ 속박1 · 2 · 3', '⑤ 속박1 · 속박2 · 3'] },

          { h: '파멸 포고 + 있는 그대로의 나 = 카오스 등 뒤 → 케프카 앞 폭 16m 직선의 옆으로 → 선더가 ⑤는 엑스데스를 끝에 두고 T2 → T1', en: 'Damning Edict 2 · Look Upon Me and Despair · Thunder III 5', cast: '있는 그대로의 나',
            d: [...MARKS, U(CH, CC), U(EX, EC), GIANT(180), HALFP(315, 0, 1, 'warn', 1, '#c07a20'), HALFP(315, 0, 2, 'bad', 2, '#c07a20'), BQ([0, 110], [0, -110], 80, 2, 'warn', 2, { c: '#e0603a' }), BQ([0, 110], [0, -110], 80, 3, 'bad', 3, { c: '#e0603a' }), HIT([80, -20], 25, 4, { on: 'T2', c: THU }), HIT([80, -20], 25, 5, { on: 'T1', c: THU })],
            cap: '있는 그대로의 나 = 거대한 케프카 앞에서 가운데를 지나는 폭 16m 직선 → 숫자징이 있는 줄 바깥이면 안전 · 카오스 등 뒤에서 앞쪽 절반을 피하자마자 가까운 옆으로 나감 · 그사이 T2는 엑스데스를 되도록 가장자리로 끌고 감 → 바로 이어지는 선더가를 본대에서 멀리 떨어뜨려 받기 위함',
            start: { T1: BT.N, H1: BT.E, T2: BT.S, D1: P(318, 27), D2: P(262, 27), H2: P(254, 27), D3: P(308, 27), D4: P(326, 27) },
            S: [
              ['[파멸 포고] 카오스가 북서쪽으로 고개를 돌림: 모두 등 뒤인 남동쪽으로, 케프카는 남쪽.', { s: '등 뒤로', cast: '파멸 포고', by: CH, face: { [CH]: 315, [EX]: 'T2' }, bm: { [EX]: [28, -10] }, mv: { T1: [36, 22], H1: [16, 36], T2: [[-28, 34], [10, 46], [48, 6]], D1: [[-6, -40], [40, -34], [44, 18]], D2: [[-20, 34], [24, 38]], H2: [[-16, 38], [26, 26]], D3: [[-20, -34], [30, -38], [48, 26]], D4: [[10, -40], [46, -22], [36, 34]] }, dur: 2.6, mk: [] }],
              ['[파멸 포고] 북서쪽 절반이 터짐: 1초 남짓 뒤에 가운데 직선, 곧바로 동쪽으로.', { s: '앞쪽 절반', cast: '파멸 포고', by: CH, face: { [CH]: 315, [EX]: 'T2' }, mk: [] }],
              ['[있는 그대로의 나] 남북으로 폭 16m 직선: 동쪽 옆에서 피함 · T2는 엑스데스를 동쪽 끝으로.', { s: '가운데 직선', cast: '있는 그대로의 나', by: KF, face: { [CH]: 315, [EX]: 'T2' }, bm: { [EX]: [62, -20] }, mv: { T1: [56, 14], H1: [52, 36], T2: [80, -20], D1: [64, 10], D2: [58, 28], H2: [56, 44], D3: [68, 22], D4: [66, 34] }, dur: 1.4, mk: [] }, '따귀와 달리 이번에는 손이 아니라 케프카가 서 있는 방향만 보면 됨.'],
              ['[선더가] T2가 동쪽 끝에서 첫 번째: 나머지는 가운데로 돌아가 떨어짐.', { s: 'T2 첫 번째', cast: '선더가', by: EX, face: { [CH]: 'D1', [EX]: 'T2' }, mv: { T1: [36, -14], H1: [16, 34], H2: [26, 26], D1: [-14, 26], D2: [2, 30], D3: [24, 14], D4: [-20, 14] }, dur: 1.6, mk: ['T2'], mkc: BLU }],
              ['[선더가] T1이 들어가 두 번째: T2는 가운데로 빠짐.', { s: 'T1 두 번째', cast: '선더가', by: EX, face: { [CH]: 'D1', [EX]: 'T1' }, mv: { T1: [[56, -44], [80, -20]], T2: [[80, 6], [36, 0]] }, dur: 1.6, mk: ['T1'], mkc: BLU }]
            ],
            roles: R0({ T1: ['두 번째 선더가', ''], T2: ['엑스데스를 끝으로', '첫 번째 선더가'], H1: ['등 뒤 → 옆', '탱커 회복'], H2: ['등 뒤 → 옆', '탱커 회복'], D1: ['등 뒤 → 옆', ''], D2: ['등 뒤 → 옆', ''], D3: ['등 뒤 → 옆', ''], D4: ['등 뒤 → 옆', ''] }),
            kp: ['등 뒤 → 바로 옆으로', 'T2 → T1'] },

          { h: '블랙홀 ⑥ · ⑦ · ⑧ = 이번에는 속박 셋이 시작 → 금지 1, 금지 2가 차례로 이어받음', en: 'Black Hole 6 · 7 · 8', cast: '블랙홀',
            d: [...MARKS, U(CH, CC), U(EX, [62, -20]), GIANT(180), ...BHS(1), TIE('S', 'T1', BT.S, 1, 2), TIE('N', 'H1', BT.N, 1, 3), TIE('E', 'D3', BT.E, 1, 4), TIE('S', 'H2', BT.S, 3, 4), TIE('N', 'D4', BT.N, 4, 4), ...[2, 3, 4].flatMap(q => ['N', 'E', 'S'].map(h => RAY(h, BT[h], q)))],
            cap: '⑥ = 속박 1 · 속박 2 · 속박 3 → ⑦ = 금지 1이 속박 1과 교대 → ⑧ = 금지 2가 속박 2와 교대 · 시작점은 케프카 자리(그림은 남쪽) → 시계 방향으로 남 · 북 · 동 줄을 속박 1 · 2 · 3이 맡음 · 돌리는 방향과 가운데 모임은 앞과 같음',
            start: { T1: [80, -20], T2: [36, 0], H1: [16, 34], H2: [26, 26], D1: [-14, 26], D2: [2, 30], D3: [24, 14], D4: [-20, 14] },
            S: [
              ['[블랙홀] ⑥ 세 줄: 속박 1 남쪽 · 속박 2 북쪽 · 속박 3 동쪽 줄을 잡고 돌림.', { s: '⑥ 속박 1 · 2 · 3', cast: '블랙홀', by: EX, face: { [EX]: 'T2', [CH]: 'T2' }, bm: { [EX]: EC }, mv: { T1: [[44, -40], [8, -42], [-30, -14], BT.S], H1: [[34, 14], BT.N], D3: BT.E, T2: [[44, -36], [18, -44], P(326, 29)], H2: [[4, 32], P(254, 27)], D1: P(272, 27), D2: [[-16, 28], P(290, 27)], D4: P(308, 27) }, dur: 3, ...HM('T1', 'H1', 'D3') }],
              ['[무의 파동] ⑥ 발사: 속박 1은 여기까지 세 번을 모두 채움.', { s: '⑥ 발사', cast: '무의 파동', by: BH, face: { [EX]: 'T2', [CH]: 'T2' }, ...HM('T1', 'H1', 'D3') }],
              ['[무의 파동] ⑦ 금지 1(H2)이 속박 1과 교대: 속박 2와 함께 속박 3도 한 번 더.', { s: '⑦ 금지 1 교대', cast: '무의 파동', by: BH, face: { [EX]: 'T2', [CH]: 'T2' }, mv: { H2: BT.S, T1: P(246, 27) }, dur: 1.6, ...HM('H2', 'H1', 'D3') }],
              ['[무의 파동] ⑧ 금지 2(D4)가 속박 2와 교대: 케프카가 다시 다른 가장자리로 옮겨 감.', { s: '⑧ 금지 2 교대', cast: '무의 파동', by: BH, face: { [EX]: 'T2', [CH]: 'T2', [KF]: 180 }, bm: { [KF]: { to: P(0, 138), tp: 1 } }, mv: { D4: [[-10, -38], [22, -36], BT.N], H1: [[44, -36], [18, -44], P(312, 30)] }, dur: 1.8, ...HM('H2', 'D4', 'D3') }]
            ],
            roles: R0({ T1: ['속박 1 · ⑥', '여기서 끝'], T2: ['가운데', '엑스데스 유지'], H1: ['속박 2 · ⑥⑦', '여기서 끝'], H2: ['금지 1 · ⑦⑧', ''], D1: ['가운데', ''], D2: ['가운데', ''], D3: ['속박 3 · ⑥⑦⑧', '여기서 끝'], D4: ['금지 2 · ⑧', ''] }),
            kp: ['⑥ 속박1 · 2 · 3', '⑦ 금지1 · 속박2 · 3', '⑧ 금지1 · 금지2 · 속박3'] },

          { h: '화이트홀 + 내파 + 철썩철썩 따귀 ③ = 모두 체력 가득 → 카오스 머리를 45° 돌려 두고, 손 반대편에서 위아래로 한 걸음씩 피함', en: 'White Hole · Implosion · Slap Happy 3', cast: '화이트홀',
            d: [...MARKS, U(CH, CC), U(EX, EC), GIANT(0), GH(0, -1, 1, 4), ...CROSS(CC, 45, 2), ...CROSS(CC, 135, 3), ...SLAP(0, -1, 1, 'warn', 2), ...SLAP(0, -1, 3), MIDC(4), CQ(C0, 90, 60, 100, 4, 'buf', 4, { c: ORA })],
            cap: '화이트홀 = 끝날 때 체력이 가득하지 않은 사람은 돌로 굳음 · 카오스의 내파는 보통 앞뒤 · 양옆이라 옆으로 피할 때 걸림 → T1이 카오스 머리를 케프카 기준 1시 방향(그림은 2번 징)으로 45° 돌려 두면, 손 반대편에서 남쪽 → 북쪽으로 조금만 움직여 두 번을 모두 피함 · 왼손이면 여덟 명 쉐어, 오른손이면 직군 쉐어는 그대로 · 그림은 세로 내파 + 왼손인 예시',
            start: { D4: BT.N, D3: BT.E, H2: BT.S, T1: P(246, 27), T2: P(326, 29), D1: P(272, 27), D2: P(290, 27), H1: P(312, 30) },
            S: [
              ['[세로 내파] 모두 회복하며 가운데 옆으로: T1이 카오스 머리를 북동쪽(2번 징)으로, 케프카는 왼손.', { s: '머리 45°', cast: '세로 내파', by: CH, face: { [CH]: 45, [EX]: 'T2' }, mv: { T1: [[-8, -44], [32, -32]], T2: [[10, -44], [36, -22]], H1: [[-6, -46], [30, -40], [44, -8]], H2: [[-20, 34], [10, 40], [44, 22]], D1: [[-34, 24], [-6, 40], [30, 30]], D2: [[-36, 20], [-10, 36], [22, 34]], D3: [40, 32], D4: [50, 8] }, dur: 3, mk: ['H1', 'H2'], mkc: GRN }],
              ['[화이트홀 · 세로 내파] 북동 · 남서가 먼저: 동쪽에서 살짝 아래(남쪽)로 내려가 피함.', { s: '남쪽으로 살짝', cast: '화이트홀', by: EX, face: { [CH]: 45, [EX]: 'T2' }, mv: A8([64, 32], 5), dur: 1.4, mk: [] }, '체력이 1이라도 모자라면 굳어 버려 다음 공격을 피할 수 없음.'],
              ['[철썩철썩 따귀 · 세로 내파] 북서 · 남동이 이어서 터지고 서쪽 절반도: 살짝 위(북쪽)로.', { s: '북쪽으로 살짝', cast: '철썩철썩 따귀', by: KF, face: { [CH]: 45, [EX]: 'T2' }, mv: A8([64, -14], 5), dur: 1.2, mk: [] }],
              ['[철썩철썩 따귀] 가운데 폭발과 부채꼴 쉐어: 동쪽에서 여덟 명이 함께 맞음.', { s: '여덟 명 쉐어', by: KF, face: { [CH]: 45, [EX]: 'T2' }, mv: A8([56, 0], 6), dur: 1, mk: [] }]
            ],
            roles: R0({ T1: ['카오스 머리 45°', ''], T2: ['손 반대편', ''], H1: ['모두 체력 가득', ''], H2: ['모두 체력 가득', ''], D1: ['손 반대편', ''], D2: ['손 반대편', ''], D3: ['손 반대편', ''], D4: ['손 반대편', ''] }),
            kp: ['체력 가득', '머리 45° 돌리기', '아래 → 위 한 걸음'] },

          { h: '블랙홀 ⑨ · ⑩ + 있는 그대로의 나 = 가운데에서 본 V자 두 줄: 왼쪽이 금지 1, 오른쪽이 금지 2 → 마지막 한 줄은 금지 2 → 케프카를 볼 때 왼쪽으로', en: 'Black Hole 9 · 10 · Look Upon Me and Despair 2', cast: '블랙홀',
            d: [...MARKS, U(CH, CC), U(EX, EC), GIANT(0), ...BHS(1), TIE('N', 'H2', BT.N, 1, 2), TIE('E', 'D4', BT.E, 1, 2), RAY('N', BT.N, 2), RAY('E', BT.E, 2), TIE('S', 'D4', [-50, 48], 3, 4), RAY('S', [-50, 48], 4), BQ([0, -110], [0, 110], 80, 3, 'warn', 3, { c: '#e0603a' }), BQ([0, -110], [0, 110], 80, 4, 'bad', 4, { c: '#e0603a' })],
            cap: '⑨는 언제나 90° 떨어진 두 줄 → 케프카 자리는 보지 않고, 가운데에서 두 줄을 보고 왼쪽을 금지 1, 오른쪽을 금지 2가 맡아 시계 방향으로 돌림 · ⑩은 금지 2 앞쪽의 한 줄로 정해져 있음(그림은 북 · 동 다음 남) · 바로 이어지는 폭 16m 직선은 모두 케프카를 볼 때 왼쪽으로 피함 · 금지 2는 줄을 단 채 본대에서 떨어진 바깥쪽으로 직선을 흘림 · 직선이 나가는 것을 보고 나서 움직임',
            start: A8([56, 0], 6),
            S: [
              ['[블랙홀] ⑨ 두 줄이 V자로: 왼쪽(북)은 금지 1, 오른쪽(동)은 금지 2가 잡고 시계 방향으로.', { s: '⑨ 금지 1 · 2', cast: '블랙홀', by: EX, face: { [EX]: 'T2', [CH]: 'T1' }, mv: { H2: BT.N, D4: BT.E, T1: [[20, -42], [-10, -36], P(290, 27)], T2: [[24, -44], [-6, -40], P(326, 29)], H1: [[22, 36], [-10, 36], P(254, 27)], D1: [[44, 24], [30, 42], [-14, 34], P(272, 27)], D2: [[18, -44], [-12, -38], P(308, 28)], D3: [[24, 40], [-10, 40], P(240, 29)] }, dur: 3, ...HM('H2', 'D4') }],
              ['[무의 파동] ⑨ 발사: 금지 1은 여기서 세 번을 모두 채움.', { s: '⑨ 발사', cast: '무의 파동', by: BH, face: { [EX]: 'T2', [CH]: 'T1' }, ...HM('H2', 'D4') }],
              ['[블랙홀] ⑩ 남쪽 한 줄은 금지 2가 그대로: 모두 케프카를 볼 때 왼쪽(서쪽)으로.', { s: '⑩ 금지 2', cast: '있는 그대로의 나', by: KF, face: { [EX]: 'T2', [CH]: 'T1' }, bm: { [CH]: [-38, -4] }, mv: Object.assign({ D4: [[-6, 52], [-50, 48]], H2: [[20, -42], [-10, -44], [-40, -50], [-62, -26]] }, { T1: [-56, -20], T2: [-52, -34], H1: [-68, -8], D1: [-60, -2], D2: [-70, -30], D3: [-74, -16] }), dur: 2.4, ...HM('D4') }],
              ['[있는 그대로의 나 · 무의 파동] 가운데 직선과 ⑩ 직선이 이어서: 금지 2의 직선은 바깥으로.', { s: '두 직선', cast: '있는 그대로의 나', by: KF, face: { [EX]: 'T2', [CH]: 'T1' }, ...HM('D4') }, '금지 2가 직선이 나가기 전에 안으로 들어오면 직선이 본대를 지나감.']
            ],
            roles: R0({ T1: ['가운데 → 왼쪽', ''], T2: ['가운데 → 왼쪽', ''], H1: ['가운데 → 왼쪽', ''], H2: ['금지 1 · ⑨', '여기서 끝'], D1: ['가운데 → 왼쪽', ''], D2: ['가운데 → 왼쪽', ''], D3: ['가운데 → 왼쪽', ''], D4: ['금지 2 · ⑨⑩', '바깥으로 흘리기'] }),
            kp: ['V자 왼쪽 금지1 · 오른쪽 금지2', '케프카를 볼 때 왼쪽'] },

          { h: '블리자가 + 쿵쿵 발 지르기 + 착탄하라 = 가운데에서 장판을 깔고 흩어짐 → 쉐어 조는 가운데, 나머지는 9시 · 3시 발에 둘씩 → 교대', en: 'Blizzard III · Stomp-a-Mole · Knock Down', cast: '쿵쿵 발 지르기',
            d: [...MARKS, U(CH, [-38, -4]), U(EX, EC), GIANT(0), ZC([0, 6], 30, 2, 'bad', 2, { c: ICE }), ...[[-47, -47], [47, -47], [-47, 47], [47, 47]].map(xy => ZC(xy, 30, 3, 'warn', 3, { c: ICE })), ...[[-47, -47], [47, -47], [-47, 47], [47, 47]].map(xy => ZC(xy, 30, 4, 'bad', 4, { c: ICE })), U(FOOT, [-52, 0], { sq: 4, gq: 4, out: 'fade', face: 180 }), U(FOOT + '#2', [52, 0], { sq: 4, gq: 4, out: 'fade', face: 180 }), U(FOOT + '#3', [-52, 0], { sq: 5, gq: 5, out: 'fade', face: 180 }), U(FOOT + '#4', [52, 0], { sq: 5, gq: 5, out: 'fade', face: 180 }), ...[4, 5].flatMap(q => [ZC([-52, 0], 25, q, 'buf', q, { c: YEL, fall: 0 }), ZC([52, 0], 25, q, 'buf', q, { c: YEL, fall: 0 }), ZC([0, 6], 26, q, 'buf', q, { c: ORA, fall: 0 })])],
            cap: '블리자가 = 발밑에 반지름 6m 장판을 두 번 → 첫 번째는 모두 가운데, 두 번째는 숫자징에 둘씩(T1 · H1 1번, T2 · H2 2번, D1 · D3 4번, D2 · D4 3번) · 착탄하라 = 탱 · 힐 넷과 딜러 넷에게 번갈아 네 명 쉐어(반지름 6m) · 쿵쿵 발 지르기 = 케프카의 두 발이 9시부터 3시 · 9시 · 3시로 네 번, 한 번마다 두 명이 나눠 맞음 · 쉐어 표식이 붙은 조는 가운데, 나머지는 홀수 둘 9시 · 짝수 둘 3시 → 맞은 뒤 가운데 조와 자리를 바꿈 · 두 번째로 발을 맞은 조는 가운데로 돌아오지 않음 · 그림의 반지름은 발 5m, 쉐어 표식은 딜러가 먼저인 예시',
            start: { T1: [-56, -20], T2: [-52, -34], H1: [-68, -8], H2: [-62, -26], D1: [-60, -2], D2: [-70, -30], D3: [-74, -16], D4: [-50, 48] },
            S: [
              ['[블리자가] 모두 가운데에 모임: 첫 번째 장판이 한곳에 겹치게 함.', { s: '가운데 모임', cast: '블리자가', by: EX, face: { [CH]: 'T1', [EX]: 'T2' }, bm: { [CH]: [0, -42], [EX]: [[30, -44], [0, -68]] }, mv: A8([0, 6], 6), dur: 2, mk: [] }],
              ['[블리자가] 바로 둘씩 숫자징으로: 가운데 장판이 터지는 동안 두 번째 장판을 숫자징에.', { s: '숫자징 둘씩', cast: '블리자가', by: EX, face: { [CH]: 0, [EX]: 0 }, mv: { T1: [-50, -44], H1: [-42, -52], T2: [50, -44], H2: [42, -52], D1: [-50, 44], D3: [-42, 52], D2: [50, 44], D4: [42, 52] }, dur: 1.6, mk: DD, mkc: ORA }],
              ['[착탄하라] 쉐어 표식이 붙은 딜러 넷은 가운데로: T1 · H1은 9시, T2 · H2는 3시로.', { s: '가운데 · 9시 · 3시', cast: '착탄하라', by: CH, face: { [CH]: 0, [EX]: 0 }, mv: Object.assign(G4(DD, [0, 6], 6), { T1: [-48, 0], H1: [-58, 0], T2: [48, 0], H2: [58, 0] }), dur: 1.5, mk: DD, mkc: ORA }],
              ['[쿵쿵 발 지르기] 9시 → 3시 발을 둘씩, 가운데는 네 명 쉐어: 맞은 쪽부터 자리를 바꿀 준비.', { s: '첫 발 둘', cast: '쿵쿵 발 지르기', by: KF, face: { [CH]: 0, [EX]: 0 }, mk: DD, mkc: ORA }, '발은 1초 남짓마다 하나씩 떨어짐. 9시 조가 먼저 바꾸고 3시 조가 이어서 바꿈.'],
              ['[쿵쿵 발 지르기] 교대: D1 · D3이 9시, D2 · D4가 3시, 가운데는 탱 · 힐 넷이 두 번째 쉐어.', { s: '교대 뒤 둘', cast: '쿵쿵 발 지르기', by: KF, face: { [CH]: 0, [EX]: 0 }, mv: Object.assign(G4(TH, [0, 6], 6), { D1: [-48, 0], D3: [-58, 0], D2: [48, 0], D4: [58, 0] }), dur: 1.4, mk: TH, mkc: ORA }]
            ],
            roles: R0({ T1: ['1번 징 · 9시 발', '교대 뒤 가운데'], T2: ['2번 징 · 3시 발', '교대 뒤 가운데'], H1: ['1번 징 · 9시 발', '교대 뒤 가운데'], H2: ['2번 징 · 3시 발', '교대 뒤 가운데'], D1: ['4번 징 · 가운데', '교대 뒤 9시'], D2: ['3번 징 · 가운데', '교대 뒤 3시'], D3: ['4번 징 · 가운데', '교대 뒤 9시'], D4: ['3번 징 · 가운데', '교대 뒤 3시'] }),
            kp: ['표식 조 = 가운데', '홀수 9시 · 짝수 3시', '한 번 교대'] },

          { h: '돌출하라 + 블리자가(움직이기) = 쉐어 자리 가운데가 솟구침 → 멈추지 말고 계속 걷기 → 카오스 먼저, 엑스데스는 전멸 전에', en: 'Big Bang · Blizzard III · Meteor', cast: '돌출하라',
            d: [...MARKS, U(CH, [0, -42], { gq: 3, out: 'down' }), U(EX, [0, -68]), GIANT(0), ZC([0, 6], 30, 1, 'warn', 1, { c: '#c07a30' }), ZC([0, 6], 30, 2, 'bad', 2, { c: '#c07a30' })],
            cap: '블리자가는 시전이 끝날 때부터 효과가 사라질 때까지 멈춰 있는 사람을 얼림 → 걷기만 하면 됨 · 돌출하라 = 방금 쉐어를 맞은 가운데 자리 둘이 반지름 6m로 터짐 · 두 보스는 거의 함께 쓰러뜨려야 함: 하나가 쓰러지면 남은 쪽이 전멸 공격을 시전 → 보통 카오스를 먼저, 엑스데스를 메테오 시전이 끝나기 전에 처치',
            start: Object.assign(G4(TH, [0, 6], 6), { D1: [-48, 0], D3: [-58, 0], D2: [48, 0], D4: [58, 0] }),
            S: [
              ['[블리자가] 가운데를 비우며 바깥으로 계속 걸음: 홀수는 서쪽, 짝수는 동쪽으로 돎.', { s: '계속 걷기', cast: '블리자가', by: EX, face: { [CH]: 'T1', [EX]: 'T2' }, mv: { T1: [[-24, 14], [-40, 0], [-34, -30]], H1: [[-14, 34], [-36, 30], [-50, 8]], T2: [[24, 14], [40, 0], [34, -30]], H2: [[14, 34], [36, 30], [50, 8]], D1: [[-58, 20], [-50, 38], [-30, 48]], D3: [[-70, 20], [-60, 48], [-34, 62]], D2: [[58, 20], [50, 38], [30, 48]], D4: [[70, 20], [60, 48], [34, 62]] }, dur: 3, mk: [] }, '기술을 쓰느라 발이 멈추는 순간이 가장 위험함.'],
              ['[돌출하라] 가운데가 솟구침: 돌던 방향 그대로 계속 움직임.', { s: '가운데 폭발', cast: '돌출하라', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, mv: { T1: [[-46, -20], [-26, -38]], H1: [[-60, -8], [-48, -14]], T2: [[46, -20], [26, -62]], H2: [[60, -8], [48, -14]], D1: [[-48, 34], [-44, 6]], D3: [[-54, 44], [-62, 18]], D2: [[48, 34], [44, 6]], D4: [[54, 44], [62, 18]] }, dur: 2.4, mk: [] }],
              ['[카오스] 남은 체력을 먼저 줄여 쓰러뜨림: 쓰러지면 엑스데스가 메테오를 시전.', { s: '카오스 먼저', by: CH, face: { [CH]: 'T1', [EX]: 'T2' }, tg: TGT(CH), mv: { D1: [-20, -28], D2: [20, -28], D3: [-40, -8], D4: [40, -8] }, dur: 1.4, mk: [] }],
              ['[메테오] 시전이 끝나기 전에 엑스데스까지: 둘 다 쓰러지면 4단계로.', { s: '엑스데스까지', cast: '메테오', by: EX, face: { [EX]: 'T2' }, tg: TGT(EX), mv: { T1: [-24, -58], D1: [-22, -48], D2: [22, -48] }, dur: 1.2, mk: [] }]
            ],
            roles: R0({ T1: ['계속 걷기', '카오스'], T2: ['계속 걷기', '엑스데스'], H1: ['계속 걷기', '회복'], H2: ['계속 걷기', '회복'], D1: ['계속 걷기', '카오스 → 엑스데스'], D2: ['계속 걷기', '카오스 → 엑스데스'], D3: ['계속 걷기', '카오스 → 엑스데스'], D4: ['계속 걷기', '카오스 → 엑스데스'] }),
            kp: ['멈추지 않기', '카오스 → 엑스데스'] }
        ] },

      { id: 'ysn4', name: '4단계 케프카 · 세 보스 협공', color: '#7a4a9a',
        wake: '가운데에 케프카, 북서 끝에 카오스, 북동 끝에 네오 엑스데스. 저마다 진짜와 가짜를 섞어 디버프를 나눠 주고, 약 1분 동안 순서대로 풀게 함.',
        cards: [
          { h: '꼭두각시 인형 = 카오스와 네오 엑스데스가 다시 나옴 → 두 보스 옆 구슬로 진짜 · 가짜를 읽고 순서를 적어 둠', en: 'Kefka Says', cast: '꼭두각시 인형',
            d: [...MARKS, U(KF, C0), U(CH, CHP, { sq: 2, face: 135 }), U(NEO, NEP, { sq: 2, face: 225 }), ORBS(NEO, '진짜', 3, 3), ORBS(CH, '가짜', 3, 3)],
            cap: '푸른 구슬 = 진짜, 붉은 물음표 구슬 = 가짜 · 진짜일 때 / 가짜일 때: 물 = 쉐어 / 산개, 번개 = 산개 / 쉐어, 저주의 외침(마안) = 등지기 / 바라보기, 가속도 폭탄 = 멈추기 / 움직이기, 혼돈의 불 = 원형 / 도넛, 혼돈의 물 = 도넛 / 원형 · 한 명이 채팅 매크로로 「첫 마안 · 불 · 두 번째 마안 · 물」 네 가지를 적어 주면 외울 것이 자기 디버프만 남음 · 진위와 담당은 매번 바뀜(이 단계 그림은 모두 한 가지 예시)',
            start: { T1: [-22, -46], H1: [-46, 6], T2: [24, -48], H2: [44, 6], D1: [-22, 30], D3: [-40, 40], D2: [22, 30], D4: [40, 40] },
            S: [
              ['[케프카] 가운데에 다시 나타남: T1이 어그로를 잡고 모두 둘레에 섬.', { s: '케프카 등장', by: KF, face: 'T1', mv: { T1: [0, -30], T2: [-22, -20], H1: [-14, 40], H2: [14, 40], D1: [-20, 22], D2: [20, 22], D3: [-34, 36], D4: [34, 36] }, dur: 1.6, mk: ['T1'], mkc: BLU }],
              ['[꼭두각시 인형] 북서 끝에 카오스, 북동 끝에 네오 엑스데스: 무의 범람 때 말고는 자리를 지킴.', { s: '두 보스', cast: '꼭두각시 인형', by: KF, face: 'T1', mk: [] }],
              ['[진짜 · 가짜] 시전할 때 옆에 뜨는 구슬 확인: 푸른색은 그대로, 물음표는 거꾸로.', { s: '구슬 읽기', by: KF, face: 'T1', mk: { D4: '기록' }, mkc: YEL }, '디버프 설명 글은 언제나 진짜일 때의 내용만 보여 줌. 구슬을 못 보면 거꾸로 해야 하는지 알 수 없음.']
            ],
            roles: R0({ T1: ['케프카 북쪽', ''], T2: ['', ''], H1: ['회복 준비', ''], H2: ['회복 준비', ''], D1: ['', ''], D2: ['', ''], D3: ['', ''], D4: ['진위 기록(예시)', ''] }),
            kp: ['푸른 구슬 = 그대로', '물음표 = 거꾸로'] },

          { h: '알쏭달쏭 마법 ① + 그랜드크로스 ① = 부채꼴 · 직선을 피하는 동안 첫 디버프가 붙음 → 초를 보고 빠름 · 느림을 나눔', en: 'Mystery Magic 1 · Grand Cross 1', cast: '알쏭달쏭 마법',
            d: [...MARKS, U(KF, C0), ...BO4, RING(RT, '진짜', 1, 2), RING(RI, '진짜', 1, 2), ORBS(NEO, '진짜', 1, 3), ...BLZ(45, 1, 'warn', 1), ...THD(135, -1, 1, 'warn', 1), ...BLZ(45, 2), ...THD(135, -1, 2)],
            cap: '첫 그랜드크로스 = 탱 · 힐 넷과 딜러 넷에게 똑같이 하나씩: 물속성 압축 · 갈래 번개 · 저주의 외침(+ 가속도 폭탄) · 가속도 폭탄 · 물과 번개는 약 51초면 빠른 순서, 약 1분이면 느린 순서 · 가속도 폭탄도 짧은 것과 긴 것이 있음 · 산개가 될 사람은 스스로 머리 표식: 빠르면 숫자, 느리면 속박 · 공격력을 낮추는 기술이 듣지 않으므로 배리어와 회복으로 버팀',
            start: { T1: [0, -30], T2: [-22, -20], H1: [-14, 40], H2: [14, 40], D1: [-20, 22], D2: [20, 22], D3: [-34, 36], D4: [34, 36] },
            S: [
              ['[알쏭달쏭 마법] 두 고리 모두 진짜(예시): 보이는 부채꼴과 직선을 그대로 피함.', { s: '고리 읽기', cast: '알쏭달쏭 마법', by: KF, face: 'T1', mv: Object.assign({}, G4(TH, XY(-14, 34), 5), G4(DD, XY(-14, -34), 5)), dur: 1.6, mk: [] }],
              ['[알쏭달쏭 마법] 부채꼴 둘과 직선 둘이 터짐: 남은 북서 · 남동 틈에 서 있음.', { s: '첫 회피', cast: '알쏭달쏭 마법', by: KF, face: 'T1', mk: [] }],
              ['[그랜드크로스] 전체 공격과 첫 디버프: 네오 엑스데스 구슬은 진짜(예시).', Object.assign({ s: '첫 디버프', cast: '그랜드크로스', by: NEO, face: 'T1', tint: DARK, dur: 1 }, DB4({ T1: '번개', D1: '번개', H1: '물', D4: '물', T2: '마안', D2: '마안', H2: '가속도', D3: '가속도' }))],
              ['[머리 표식] 진짜 번개 = 산개: 빠른 T1과 D1이 숫자 표식을 직접 찍음.', { s: '표식 찍기', by: KF, face: 'T1', mv: { T1: [0, -34], T2: [-24, -24], H1: [-14, 36], H2: [14, 36], D1: [-20, 22], D2: [20, 22], D3: [-34, 32], D4: [34, 32] }, dur: 1.4, mk: { T1: '1', D1: '2' }, mkc: RED }, '산개할 두 사람이 정해지면 나머지 여섯은 저절로 쉐어임.']
            ],
            roles: R0({ T1: ['북서 틈', '디버프 확인'], T2: ['북서 틈', ''], H1: ['북서 틈', '전체 회복'], H2: ['북서 틈', '전체 회복'], D1: ['남동 틈', '디버프 확인'], D2: ['남동 틈', ''], D3: ['남동 틈', ''], D4: ['남동 틈', ''] }),
            fx: [['d', '물속성 압축 · 갈래 번개', '묶음마다 하나씩', '약 51초 / 1분', '둘레 8m 쉐어 / 산개'], ['d', '저주의 외침', '묶음마다 한 명', '', '터질 때 시선'], ['d', '가속도 폭탄', '묶음마다 두 명', '짧음 / 김', '멈추기 / 움직이기']],
            kp: ['약 51초 = 빠름', '빠른 산개 = 숫자'] },

          { h: '화염 · 해일(순서 무작위) = 카오스의 전체 공격 + 혼돈의 불 · 물 → 바로 이어서 두 번째 부채꼴 · 직선', en: 'Inferno / Tsunami · Mystery Magic 2', cast: '화염',
            d: [...MARKS, U(KF, C0), ...BO4, ORBS(CH, '진짜', 1, 2), RING(RT, '가짜', 2, 3), RING(RI, '진짜', 2, 3), ...BLZ(135, 2, 'warn', 2), ...THD(45, -1, 2, 'warn', 2), ...BLZ(135, 3), ...THD(45, 1, 3)],
            cap: '화염이 먼저든 해일이 먼저든 터지는 순서는 언제나 불 → 물 · 화염의 진위 = 불 장판 모양, 해일의 진위 = 물 장판 모양 · 카오스의 전체 공격 빛 때문에 바닥이 잘 안 보이므로, 고리를 먼저 보고 자리를 정함 · 고리 하나만 가짜면 그 하나만 거꾸로',
            start: { T1: [0, -34], T2: [-24, -24], H1: [-14, 36], H2: [14, 36], D1: [-20, 22], D2: [20, 22], D3: [-34, 32], D4: [34, 32] },
            S: [
              ['[화염] 카오스 구슬 확인: 진짜(예시)면 나중에 둥근 장판, 물음표면 도넛.', { s: '화염 진위', cast: '화염', by: CH, face: 'T1', mk: { D4: '불 원형' }, mkc: RED }],
              ['[화염] 전체 공격과 함께 고리 등장: 번개 고리만 물음표(예시), 직선만 거꾸로.', { s: '고리 읽기', cast: '알쏭달쏭 마법', by: KF, face: 'T1', tint: FIRE, mv: Object.assign({}, G4(TH, XY(36, 14), 5), G4(DD, XY(-36, 14), 5)), dur: 1.6, mk: ['H1', 'H2'], mkc: GRN }],
              ['[알쏭달쏭 마법] 진짜 직선은 보이던 곳의 옆 칸: 부채꼴 밖, 보이던 직선 위에서 버팀.', { s: '두 번째 회피', cast: '알쏭달쏭 마법', by: KF, face: 'T1', mk: [] }]
            ],
            roles: R0({ T1: ['북동 틈', ''], T2: ['북동 틈', ''], H1: ['북동 틈', '전체 회복'], H2: ['북동 틈', '전체 회복'], D1: ['남서 틈', ''], D2: ['남서 틈', ''], D3: ['남서 틈', ''], D4: ['남서 틈', '진위 기록'] }),
            kp: ['터지는 순서 = 불 → 물', '가짜 고리만 거꾸로'] },

          { h: '그랜드크로스 ② + 해일 = 물 · 번개와 가속도가 서로 바뀌어 붙음 → 세 번째 부채꼴 · 직선까지 피하면 디버프가 다 모임', en: 'Grand Cross 2 · Tsunami · Mystery Magic 3', cast: '그랜드크로스',
            d: [...MARKS, U(KF, C0), ...BO4, ORBS(NEO, '가짜', 1, 1), ORBS(CH, '진짜', 2, 3), RING(RT, '가짜', 3, 4), RING(RI, '가짜', 3, 4), ...BLZ(45, 3, 'warn', 3), ...THD(135, -1, 3, 'warn', 3), ...BLZ(135, 4), ...THD(135, 1, 4)],
            cap: '첫 번째에 물 · 번개를 받은 사람 = 이번에는 가속도 폭탄, 첫 번째에 가속도 폭탄을 받은 사람 = 이번에는 물 · 번개 · 두 번째 저주의 외침은 언제나 느린 순서 · 물 · 번개가 약 35초면 빠른 순서, 약 1분이면 느린 순서 · 느린 산개 두 사람은 속박 표식 · 세 번째 부채꼴 · 직선을 피하는 동안이 근딜 3단 리미트 브레이크를 쓰기 좋은 때',
            start: Object.assign({}, G4(TH, XY(36, 14), 5), G4(DD, XY(-36, 14), 5)),
            S: [
              ['[그랜드크로스] 두 번째 디버프: 구슬이 물음표(예시)라 이번에 받은 것은 모두 거꾸로.', Object.assign({ s: '두 번째 디버프', cast: '그랜드크로스', by: NEO, face: 'T1', tint: DARK, mv: { T1: [0, -34], T2: [-24, -24], H1: [-14, 36], H2: [14, 36], D1: [-20, 22], D2: [20, 22], D3: [-34, 32], D4: [34, 32] }, dur: 1.4 }, DB4({ T1: '마안', D4: '마안', H1: '가속도', D1: '가속도', T2: '물', D3: '물', H2: '번개', D2: '번개' }))],
              ['[머리 표식] 가짜 물 = 산개: 느린 T2와 D3이 속박 표식을 직접 찍음.', { s: '표식 찍기', cast: '해일', by: CH, face: 'T1', mk: { T1: '1', D1: '2', T2: '속박1', D3: '속박2' }, mkc: { T1: RED, D1: RED, T2: CY, D3: CY } }],
              ['[해일] 전체 공격과 함께 고리 둘 다 물음표(예시): 보이는 자리가 모두 거꾸로.', { s: '고리 읽기', cast: '알쏭달쏭 마법', by: KF, face: 'T1', tint: WATER, mv: A8(XY(34, 0), 5), dur: 1.6, mk: { D4: '물 도넛' }, mkc: BLU }],
              ['[알쏭달쏭 마법] 보이던 부채꼴과 직선이 겹친 북동쪽이 안전: 여덟 명이 함께 섬.', { s: '세 번째 회피', cast: '알쏭달쏭 마법', by: KF, face: 'T1', mk: [] }, '둘 다 가짜면 「보이는 장판을 모두 맞는 자리」를 찾는 것이 가장 빠름.']
            ],
            roles: R0({ T1: ['북동 틈', ''], T2: ['속박 표식(예시)', '북동 틈'], H1: ['북동 틈', '전체 회복'], H2: ['북동 틈', '전체 회복'], D1: ['북동 틈', ''], D2: ['북동 틈', ''], D3: ['속박 표식(예시)', '북동 틈'], D4: ['진위 기록', '북동 틈'] }),
            kp: ['물 · 번개 ↔ 가속도', '느린 산개 = 속박'] },

          { h: '그랜드크로스 ③ = 상처 색 하나 + 알라그 필드 또는 죽음 초월 → 알라그 필드는 다른 색, 죽음 초월은 같은 색을 맞을 준비', en: 'Grand Cross 3', cast: '그랜드크로스',
            d: [...MARKS, U(KF, C0), ...BO4, ORBS(NEO, '진짜', 1, 1)],
            cap: '산 자의 상처 = 산 자의 암흑광을 맞으면 죽음, 죽은 자의 상처 = 죽은 자의 암흑광을 맞으면 죽음 · 알라그 필드 = 받은 피해가 전체로 퍼지므로 죽으면 안 됨 → 내 상처와 다른 색을 맞음 · 죽음 초월 = 시간이 끝나기 전에 죽을 만큼의 피해를 받아야 풀림 → 내 상처와 같은 색을 맞음 · 디버프 자체가 색과 처리에 함께 맞춰져 붙으므로 이 그랜드크로스의 구슬은 보지 않아도 됨',
            start: A8(XY(34, 0), 5),
            S: [
              ['[그랜드크로스] 세 번째 전체 공격: 상처 색과 알라그 필드 · 죽음 초월 확인.', { s: '세 번째 디버프', cast: '그랜드크로스', by: NEO, face: 'T1', tint: DARK, mv: { T1: [0, -34], T2: [-24, -24], H1: [-14, 36], H2: [14, 36], D1: [-20, 22], D2: [20, 22], D3: [-34, 32], D4: [34, 32] }, dur: 1.6, mk: { T1: '산 자', H1: '산 자', D1: '산 자', D3: '산 자', T2: '죽은 자', H2: '죽은 자', D2: '죽은 자', D4: '죽은 자' }, mkc: { T1: PNK, H1: PNK, D1: PNK, D3: PNK, T2: CY, H2: CY, D2: CY, D4: CY } }],
              ['[죽음 초월 · 알라그 필드] 내 짝 정하기: 초월은 상처와 같은 색, 알라그는 다른 색.', { s: '맞을 색', cast: '그랜드크로스', by: NEO, face: 'T1', mk: { T1: '초월', H1: '알라그', D1: '초월', D3: '알라그', T2: '알라그', H2: '초월', D2: '알라그', D4: '초월' }, mkc: { T1: PUR, D1: PUR, H2: PUR, D4: PUR, H1: YEL, D3: YEL, T2: YEL, D2: YEL } }, '먼저 진짜일 때의 색을 정해 두고, 다음 시전이 가짜면 그 자리에서 반대편으로 가는 편이 헷갈리지 않음.']
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['맞을 색 정하기', /^H/.test(r) ? '전체 회복' : '']]))),
            fx: [['d', '산 자의 상처 · 죽은 자의 상처', '여덟 명', '', '같은 색 암흑광 = 죽음'], ['d', '알라그 필드', '네 명 안팎', '', '죽으면 전체 피해'], ['d', '죽음 초월', '네 명 안팎', '', '죽을 만큼 맞아야 풀림']],
            kp: ['알라그 필드 = 다른 색', '죽음 초월 = 같은 색'] },

          { h: '무의 범람 = 네오 엑스데스가 옮겨 가 발판을 두 색으로 나눠 침 → 진짜면 정한 색, 가짜면 반대편 · 가운데 선은 둘 다 맞음', en: 'Flood of Naught', cast: '무의 범람',
            d: [...MARKS, U(KF, C0), U(CH, CHP, { env: 1, face: 135 }), U(NEO, NEP, { face: 225 }), U(ORB, [16, -84], { md: '진짜', sq: 2, gq: 3, out: 'fade', nl: 1 }), ...[['bad', PNK, -1], ['bad', CY, 1]].flatMap(([k, c, s]) => [BQ([s * 57, -110], [s * 57, 110], 105, 2, 'warn', 2, { c }), BQ([s * 57, -110], [s * 57, 110], 105, 3, 'buf', 3, { c })]), BQ([0, -110], [0, 110], 10, 3, 'bad', 3, { c: '#ffffff' })],
            cap: '네오 엑스데스가 무작위 방향의 가장자리로 옮겨 가 가운데를 봄(그림은 북쪽) · 한쪽은 산 자의 암흑광, 반대쪽은 죽은 자의 암흑광 · 구슬이 진짜면 보이는 색 그대로, 물음표면 두 색이 서로 바뀜 → 정해 둔 반대편으로 · 가운데 폭 2m는 두 공격이 겹치므로 비움',
            start: { T1: [0, -34], T2: [-24, -24], H1: [-14, 36], H2: [14, 36], D1: [-20, 22], D2: [20, 22], D3: [-34, 32], D4: [34, 32] },
            S: [
              ['[무의 범람] 네오 엑스데스가 어디로 옮기는지 확인: 이번에는 북쪽(예시).', { s: '옮긴 자리', cast: '무의 범람', by: NEO, face: 'T1', bm: { [NEO]: [0, -92] }, dur: 1.4, mk: [] }],
              ['[무의 범람] 구슬 진짜(예시): 초월은 상처와 같은 색 쪽, 알라그는 다른 색 쪽으로.', { s: '색 고르기', cast: '무의 범람', by: NEO, face: 'T1', mv: { T1: [-14, -30], D1: [-26, 14], T2: [-30, -12], D2: [-16, 28], H1: [16, 32], D3: [32, 26], H2: [30, 8], D4: [40, 10] }, dur: 1.8, mk: { T1: '초월', H1: '알라그', D1: '초월', D3: '알라그', T2: '알라그', H2: '초월', D2: '알라그', D4: '초월' }, mkc: { T1: PNK, H1: PNK, D1: PNK, D3: PNK, T2: CY, H2: CY, D2: CY, D4: CY } }],
              ['[산 자의 암흑광 · 죽은 자의 암흑광] 양쪽 폭발: 가운데 선만 비워 둠.', { s: '두 색 폭발', cast: '무의 범람', by: NEO, face: 'T1', mk: [] }, '가운데 선에 서면 두 색을 모두 맞아, 어떤 디버프든 실패함.']
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['정한 색 쪽', '물음표면 반대편']]))),
            kp: ['물음표 = 반대편', '가운데 선 비우기'] },

          { h: '빠른 물 · 번개 + 빠른 가속도 폭탄 = 탱 · 힐 12시, 딜러 6시 쉐어 · 숫자 표식은 9시와 3시 산개 → 멈춤 · 움직임도 함께', en: 'Compressed Water · Forked Lightning · Acceleration Bomb 1', cast: '마력 충전',
            d: [...MARKS, U(KF, C0), ...STK(FAST, 2, 'H1', 'D4'), ...SPRD(FAST, 2, 'T1', 'D1')],
            cap: '쉐어와 산개 모두 둘레 8m → 네 자리가 서로 멀어야 함 · 탱 · 힐: 쉐어 12시, 산개 9시 · 딜러: 쉐어 6시, 산개 3시 · 쉐어는 세 명이 나눠 맞음, 피해가 크므로 배리어 필수 · 가속도 폭탄은 거의 같은 때 터짐: 진짜면 4초 전부터 완전히 멈춤, 가짜면 제자리에서 작게 빙글빙글 돎 · 케프카의 마력 충전 = 다음 선더가와 블리자가를 저장해 둔다는 뜻',
            start: { T1: [-14, -30], D1: [-26, 14], T2: [-30, -12], D2: [-16, 28], H1: [16, 32], D3: [32, 26], H2: [30, 8], D4: [40, 10] },
            S: [
              ['[마력 충전] 바로 십자 자리로: 숫자 표식 T1은 9시, D1은 3시, 나머지는 12시와 6시.', { s: '십자 자리', cast: '마력 충전', by: KF, face: 'T2', mv: Object.assign({}, FAST, { H1: [[34, 6], FAST.H1], D1: [[-22, 26], [20, 30], FAST.D1], D2: [[-14, 34], FAST.D2] }), dur: 2.2, mk: { T1: '산개', D1: '산개', H1: '쉐어', D4: '쉐어' }, mkc: { T1: YEL, D1: YEL, H1: ORA, D4: ORA } }],
              ['[물속성 압축 · 갈래 번개] 네 자리가 함께 터짐: 움직이지 않고 받음.', { s: '쉐어 · 산개', by: KF, face: 'T2', hits: { n: 1, on: R8 }, mk: { T1: '산개', D1: '산개', H1: '쉐어', D4: '쉐어' }, mkc: { T1: YEL, D1: YEL, H1: ORA, D4: ORA } }],
              ['[가속도 폭탄] 멈춤과 움직임: 진짜인 T2 · D2는 멈추고, 가짜인 H1 · D1은 제자리에서 돎(예시).', { s: '가속도 폭탄', by: KF, face: 'T2', mv: { H1: [[7, -57], [0, -64], [-7, -57], FAST.H1], D1: [[57, 0], [50, 8], [43, 0], FAST.D1] }, dur: 2.4, mk: { T2: '멈춤', D2: '멈춤', H1: '움직임', D1: '움직임' }, mkc: { T2: RED, D2: RED, H1: GRN, D1: GRN } }, '판정이 매우 빡빡함. 시전 중인 기술도 움직임으로 볼 수 있어, 진짜면 자동 공격까지 끊고 가만히 있음.']
            ],
            roles: R0({ T1: ['산개 → 9시', ''], T2: ['쉐어 → 12시', '가속도 확인'], H1: ['쉐어 → 12시', '가속도 확인'], H2: ['쉐어 → 12시', ''], D1: ['산개 → 3시', '가속도 확인'], D2: ['쉐어 → 6시', '가속도 확인'], D3: ['쉐어 → 6시', ''], D4: ['쉐어 → 6시', ''] }),
            kp: ['탱 · 힐 12시 / 9시', '딜러 6시 / 3시'] },

          { h: '찌릿찌릿 선더가 → 빠른 저주의 외침 = 탱 · 힐은 위쪽, 딜러는 아래쪽 틈 → 마안 둘은 보스 가까이, 진짜면 모두 등지기', en: 'Thrumming Thunder III · Cursed Shriek 1', cast: '찌릿찌릿 선더가',
            d: [...MARKS, U(KF, C0), RING(RT, '진짜', 1, 2), ...THD(45, -1, 1, 'warn', 1), ...THD(45, -1, 2)],
            cap: '이번 선더가의 진위(예시 진짜)를 꼭 적어 둠: 뒤의 마력 방출에서 한 번 더 씀 · 마안 = 저주의 외침을 가진 사람에게서 나오는 시선 · 진짜면 그 사람을 보지 않게, 가짜면 그 사람을 보게 → 마안 둘이 가운데 쪽에 있으면 모두 바깥을 보거나 가운데를 보기만 하면 됨 · 마안을 가진 사람끼리도 서로를 피해서 봄',
            start: FAST,
            S: [
              ['[찌릿찌릿 선더가] 번개 고리 진짜(예시): 직선 사이 틈으로, 마안 T2 · D2는 안쪽에.', { s: '직선 틈', cast: '찌릿찌릿 선더가', by: KF, face: 'T2', mv: { T2: XY(22, -24), T1: [[-40, -30], [10, -50], XY(48, -14)], H1: XY(52, -26), H2: XY(44, -36), D2: XY(-22, -24), D1: XY(-44, -36), D3: XY(-52, -26), D4: XY(-48, -14) }, dur: 2.2, mk: { T2: '마안', D2: '마안' }, mkc: PUR }],
              ['[찌릿찌릿 선더가] 직선 둘이 터짐: 틈 안에서 그대로, 진짜였다는 것을 기록.', { s: '직선 폭발', cast: '찌릿찌릿 선더가', by: KF, face: 'T2', mk: { D4: '직선 진짜' }, mkc: THU }],
              ['[저주의 외침] 진짜(예시): 마안 둘이 터지는 순간, 모두 가운데를 등지고 바깥을 봄.', { s: '마안 등지기', by: KF, face: 'T2', pface: { T1: 45, H1: 45, H2: 45, T2: 45, D1: 225, D3: 225, D4: 225, D2: 225 }, mk: { T2: '마안', D2: '마안' }, mkc: PUR }]
            ],
            roles: R0({ T1: ['위쪽 틈 바깥', '등지기'], T2: ['위쪽 틈 안쪽', '마안(예시)'], H1: ['위쪽 틈 바깥', '등지기'], H2: ['위쪽 틈 바깥', '등지기'], D1: ['아래쪽 틈 바깥', '등지기'], D2: ['아래쪽 틈 안쪽', '마안(예시)'], D3: ['아래쪽 틈 바깥', '등지기'], D4: ['아래쪽 틈 바깥', '등지기'] }),
            kp: ['선더가 진위 기록', '마안 = 안쪽'] },

          { h: '혼돈의 불 = 모두 가운데에 겹쳐 장판을 놓음 → 원형이면 바로 십자로 나감, 도넛이면 가운데에 남음 + 두근두근 알테마', en: 'Chaotic Flame · Light of Judgment', cast: '두근두근 알테마',
            d: [...MARKS, U(KF, C0), ZC(MD4, 30, 1, 'warn', 2, { c: RED }), ZC(MD4, 30, 3, 'bad', 3, { c: RED })],
            cap: '혼돈의 불이 끝나는 순간 서 있던 자리에 장판이 생기고 5초 뒤 터짐 · 자리는 발판 한가운데(그림은 케프카에 가리지 않게 발밑 남서쪽으로 그림) · 화염이 진짜였으면 반지름 6m 원 → 놓고 나가기 · 가짜였으면 6m 바깥이 모두 위험한 도넛 → 터질 때까지 가운데 · 그 사이 두근두근 알테마(전체 공격)가 겹치므로 회복이 닿는 거리에서 나감 · 도넛 뒤에 멈추는 가속도 폭탄이 이어지면 가장 위험함: 터지자마자 짧게 나가서 바로 멈춤',
            start: { T2: XY(22, -24), T1: XY(48, -14), H1: XY(52, -26), H2: XY(44, -36), D2: XY(-22, -24), D1: XY(-44, -36), D3: XY(-52, -26), D4: XY(-48, -14) },
            S: [
              ['[혼돈의 불] 모두 보스 발밑으로 겹침: 장판을 한 덩어리로 놓음.', { s: '가운데에 놓기', by: KF, face: 'T1', mv: A8(MD4, 4), dur: 1.8, mk: { H2: '불 놓기' }, mkc: RED }],
              ['[두근두근 알테마] 원형(예시)이라 바로 나감: 느린 산개 T2는 9시, D3은 3시.', { s: '십자로 나가기', cast: '두근두근 알테마', by: KF, face: 'T1', mv: Object.assign({}, OUT4, { H2: [[-34, -14], OUT4.H2], T1: [[-34, -14], OUT4.T1], H1: [[-34, -14], OUT4.H1], D3: [[20, 28], OUT4.D3] }), dur: 1.8, mk: { T2: '속박1', D3: '속박2' }, mkc: CY }],
              ['[두근두근 알테마] 전체 공격과 가운데 폭발: 멀리 가지 않고 회복을 받음.', { s: '전체 공격', cast: '두근두근 알테마', by: KF, face: 'T1', tint: MAD, mk: ['H1', 'H2'], mkc: GRN }]
            ],
            roles: R0({ T1: ['가운데 → 12시', ''], T2: ['가운데 → 9시', ''], H1: ['가운데 → 12시', '전체 회복'], H2: ['가운데 → 12시', '전체 회복'], D1: ['가운데 → 6시', ''], D2: ['가운데 → 6시', ''], D3: ['가운데 → 3시', ''], D4: ['가운데 → 6시', ''] }),
            kp: ['원형 = 놓고 나가기', '도넛 = 가운데'] },

          { h: '널리널리 블리자가 + 느린 물 · 번개 · 가속도 = 십자 자리를 지키면서 부채꼴만 옆으로 비킴', en: 'Blizzard III Blowout · Compressed Water · Forked Lightning 2', cast: '널리널리 블리자가',
            d: [...MARKS, U(KF, C0), RING(RI, '가짜', 1, 2), ...BLZ(135, 1, 'warn', 1), ...BLZ(45, 2), ...STK(LATE, 2, 'H2', 'D2'), ...SPRD(LATE, 2, 'T2', 'D3')],
            cap: '자리는 첫 번째와 같음: 탱 · 힐 쉐어 12시 · 산개 9시, 딜러 쉐어 6시 · 산개 3시 · 부채꼴 경계가 십자 위에 놓이므로, 안전한 부채꼴 쪽으로 조금씩만 비켜 섬 · 이번 블리자가의 진위(예시 가짜)도 꼭 적어 둠 · 가속도 폭탄도 같은 때 터지므로 자리를 일찍 잡고 멈추거나 돎',
            start: OUT4,
            S: [
              ['[널리널리 블리자가] 얼음 고리 물음표(예시): 보이는 북서 · 남동 부채꼴 안이 안전.', { s: '조금씩 비키기', cast: '널리널리 블리자가', by: KF, face: 'T1', mv: LATE, dur: 1.4, mk: { T2: '산개', D3: '산개', H2: '쉐어', D2: '쉐어' }, mkc: { T2: YEL, D3: YEL, H2: ORA, D2: ORA } }],
              ['[물속성 압축 · 갈래 번개] 부채꼴과 쉐어 · 산개가 함께: 자리에서 받음.', { s: '쉐어 · 산개', cast: '널리널리 블리자가', by: KF, face: 'T1', hits: { n: 1, on: R8 }, mk: { T2: '산개', D3: '산개', H2: '쉐어', D2: '쉐어' }, mkc: { T2: YEL, D3: YEL, H2: ORA, D2: ORA } }],
              ['[가속도 폭탄] 멈춤과 움직임: 진짜인 H2 · D3은 멈추고, 가짜인 T1 · D4는 제자리에서 돎(예시).', { s: '가속도 폭탄', by: KF, face: 'T1', mv: { T1: [[LATE.T1[0] - 6, LATE.T1[1] - 4], [LATE.T1[0] - 2, LATE.T1[1] - 10], LATE.T1], D4: [[LATE.D4[0] + 6, LATE.D4[1] + 4], [LATE.D4[0] + 2, LATE.D4[1] + 10], LATE.D4] }, dur: 2.2, mk: { H2: '멈춤', D3: '멈춤', T1: '움직임', D4: '움직임' }, mkc: { H2: RED, D3: RED, T1: GRN, D4: GRN } }]
            ],
            roles: R0({ T1: ['쉐어 → 12시', '가속도 확인'], T2: ['산개 → 9시', ''], H1: ['쉐어 → 12시', ''], H2: ['쉐어 → 12시', '가속도 확인'], D1: ['쉐어 → 6시', ''], D2: ['쉐어 → 6시', ''], D3: ['산개 → 3시', '가속도 확인'], D4: ['쉐어 → 6시', '가속도 확인'] }),
            kp: ['블리자가 진위 기록', '십자에서 조금만'] },

          { h: '느린 저주의 외침 → 혼돈의 물 = 마안 둘이 안쪽으로, 가짜면 모두 바라보기 → 곧바로 가운데에 물 장판을 겹쳐 놓음', en: 'Cursed Shriek 2 · Chaotic Water', cast: '마력 방출',
            d: [...MARKS, U(KF, C0), DN(MD4, 30, 130, 3, 'warn', 3, { c: BLU })],
            cap: '느린 마안은 두 번째 그랜드크로스에서 받은 두 명 · 케프카가 마력 방출을 시전하는 동안 터지므로 시전에 정신이 팔리지 않게 함 · 혼돈의 물은 불과 반대: 진짜였으면 도넛 → 가운데에 남기, 가짜였으면 반지름 6m 원 → 놓고 나가기',
            start: LATE,
            S: [
              ['[저주의 외침] 마안 T1 · D4가 보스 쪽 안으로: 나머지는 두 사람이 한눈에 보이게 섬.', { s: '마안 안쪽', cast: '마력 방출', by: KF, face: 'T1', mv: { T1: [-4, -22], D4: [4, 22], H2: [-10, -46], H1: [4, -48], T2: [-36, -26], D2: [10, 46], D1: [-4, 48], D3: [36, 26] }, dur: 1.4, mk: { T1: '마안', D4: '마안' }, mkc: PUR }],
              ['[저주의 외침] 가짜(예시): 터지는 순간, 모두 마안을 가진 두 사람을 바라봄.', { s: '마안 보기', cast: '마력 방출', by: KF, face: 'T1', pface: { T1: 180, D4: 0, H2: 168, H1: 188, T2: 135, D2: 348, D1: 8, D3: 315 }, mk: { T1: '마안', D4: '마안' }, mkc: PUR }, '가짜 마안은 바라보지 않은 사람이 당함. 가운데를 보면 두 사람이 모두 시야에 들어옴.'],
              ['[혼돈의 물] 바로 가운데로 겹쳐 물 장판을 놓음: 도넛(예시)이라 나가지 않음.', { s: '가운데에 놓기', by: KF, face: 'T1', mv: Object.assign({}, A8(MD4, 4), { T1: [[-22, -12], A8(MD4, 4).T1], D3: [[20, 28], A8(MD4, 4).D3] }), dur: 1.6, mk: { H2: '물 놓기' }, mkc: BLU }]
            ],
            roles: R0({ T1: ['마안(예시) → 가운데', ''], T2: ['바라보기 → 가운데', ''], H1: ['바라보기 → 가운데', ''], H2: ['바라보기 → 가운데', ''], D1: ['바라보기 → 가운데', ''], D2: ['바라보기 → 가운데', ''], D3: ['바라보기 → 가운데', ''], D4: ['마안(예시) → 가운데', ''] }),
            kp: ['가짜 = 바라보기', '물은 가운데에'] },

          { h: '마력 방출 = 저장한 선더가 + 블리자가가 함께 → 기록한 진위 × 방출의 진위로 읽고, 물 장판에 맞춰 안 또는 밖에서 피함', en: 'Mana Release', cast: '마력 방출',
            d: [...MARKS, U(KF, C0), RING(RT, '가짜', 1, 2), RING(RI, '가짜', 1, 2), DN(MD4, 30, 130, 1, 'warn', 1, { c: BLU }), DN(MD4, 30, 130, 2, 'bad', 2, { c: BLU }), ...BLZ(135, 1, 'warn', 1), ...THD(135, 1, 1, 'warn', 1), ...BLZ(135, 2), ...THD(135, -1, 2)],
            cap: '셈법: 기록이 진짜 + 방출이 진짜 = 진짜 · 진짜 + 가짜 = 가짜 · 가짜 + 진짜 = 가짜 · 가짜 + 가짜 = 진짜 → 같으면 보이는 대로, 다르면 거꾸로 · 예시: 선더가(진짜) × 방출(가짜) = 거꾸로, 블리자가(가짜) × 방출(가짜) = 보이는 대로 · 물이 도넛이면 보스 발밑 6m 안에서, 원형이면 바깥으로 나가면서 틈을 찾음 · 끝나면 체력 25% 미만까지 깎아야 다음 단계로 넘어감',
            start: A8(MD4, 4),
            S: [
              ['[마력 방출] 물음표(예시): 직선은 거꾸로, 부채꼴은 보이는 대로 → 발밑 남서 틈으로.', { s: '진위 셈', cast: '마력 방출', by: KF, face: 'T1', mv: A8([-20, 20], 3), dur: 1.4, mk: { D4: '직선 반대' }, mkc: THU }],
              ['[마력 방출] 도넛 · 직선 · 부채꼴이 함께: 보스 발밑 틈에서 버팀.', { s: '함께 폭발', cast: '마력 방출', by: KF, face: 'T1', mk: [] }],
              ['[케프카] 체력을 25% 아래로: 저장된 마법이 끝나면 남은 힘을 모두 쏟음.', { s: '마무리', by: KF, face: 'T1', tg: TGT(KF), mv: { T1: [0, -30], T2: [-22, -20], H1: [-14, 40], H2: [14, 40], D1: [-20, 22], D2: [20, 22], D3: [-34, 36], D4: [34, 36] }, dur: 1.4, mk: [] }],
              ['[두근두근 알테마] 마지막 전체 공격: 배리어로 버티면 5단계로 넘어감.', { s: '마지막 전체 공격', cast: '두근두근 알테마', by: KF, face: 'T1', tint: MAD, mk: ['H1', 'H2'], mkc: GRN }]
            ],
            roles: R0({ T1: ['틈 → 북쪽', ''], T2: ['틈', ''], H1: ['틈 → 전체 회복', '배리어'], H2: ['틈 → 전체 회복', '배리어'], D1: ['틈 → 공격', ''], D2: ['틈 → 공격', ''], D3: ['틈 → 공격', ''], D4: ['진위 셈 알리기', '공격'] }),
            kp: ['같으면 그대로', '다르면 거꾸로'] }
        ] },

      { id: 'ysn5', name: '5단계 케프카(마신)', color: '#b0502a',
        wake: '날개를 편 케프카 하나와의 마지막 싸움. 자동 공격이 언제나 직군별 쉐어인 「마격」으로 바뀌고, 플러드 · 오케스트라 · 별 · 종말을 지나 행방불명으로 끝남.',
        cards: [
          { h: '전환 → 연속 알테마 = 전체 공격 네 번 → 마격 세 번 = 탱커 12시 · 힐러 7시 · 딜러 5시에 모여 직군끼리 나눠 맞음', en: 'Ultima Repeater · Fell Forces', cast: '연속 알테마',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...MAG(4, 'T1', 'H1', 'D2')],
            cap: '전환 장면에서 첫 말풍선이 뜨면 30초짜리 배리어, 두 번째 말풍선이 끝날 무렵 90초짜리 경감을 씀 · 마격 = 어그로 1위 탱커 둘레 3m, 힐러 하나 · 딜러 하나 둘레 5m가 동시에 · 3초 간격으로 세 번 · 탱커 몫은 탱커 강공격만큼 아프므로 둘 다 정해 둔 생존기를 켬',
            start: { T1: [0, -30], T2: [-22, -20], H1: [-14, 40], H2: [14, 40], D1: [-20, 22], D2: [20, 22], D3: [-34, 36], D4: [34, 36] },
            S: [
              ['[케프카] 변신하는 동안: 첫 말풍선에 배리어, 두 번째 말풍선 끝에 경감.', { s: '전환 경감', by: KF, face: 0, cast: '연속 알테마', mk: ['H1', 'H2'], mkc: GRN }],
              ['[연속 알테마] 전체 공격이 네 번 이어짐: 맞는 동안 세 자리로 나뉨.', { s: '네 번 연속', cast: '연속 알테마', by: KF, face: 'T1', tint: MAD, mv: SHV, dur: 2, mk: ['H1', 'H2'], mkc: GRN }],
              ['[마격] 탱커 · 힐러 · 딜러가 자리에 모임: T1이 어그로 1위.', { s: '세 자리', by: KF, cast: '마격', face: 'T1', mk: ['T1'], mkc: BLU }],
              ['[마격] 세 원이 함께 터짐: 세 번 모두 끝날 때까지 자리를 지킴.', { s: '직군 쉐어', cast: '마격', by: KF, face: 'T1', hits: { n: 3, on: R8 }, mk: { T1: '쉐어', H1: '쉐어', D2: '쉐어' }, mkc: { T1: BLU, H1: GRN, D2: RED } }, '혼자 맞으면 버티지 못함. 움직이는 기믹이 끝날 때마다 이 자리로 곧장 돌아오는 것이 5단계의 기본임.']
            ],
            roles: R0({ T1: ['12시', '생존기'], T2: ['12시', '생존기'], H1: ['7시', '전체 회복'], H2: ['7시', '전체 회복'], D1: ['5시', ''], D2: ['5시', ''], D3: ['5시', ''], D4: ['5시', ''] }),
            kp: ['탱커 12 · 힐러 7 · 딜러 5'] },

          { h: '플러드 = 직선 전조가 네 번 차례로 → 1 · 2번이 모두 비는 영어징에서 시작 → 공격 방향을 따라 영어징 두 칸', en: 'Chaotic Flood', cast: '플러드',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...THD(135, -1, 1, 'warn', 1), ...THD(45, -1, 1, 'warn', 1), ...THD(135, 1, 2, 'warn', 2), ...THD(45, 1, 2, 'warn', 2), ...THD(135, -1, 3), ...THD(45, -1, 4), ...THD(135, 1, 5), ...THD(45, 1, 6), ...[[3, 'C'], [4, 'B'], [5, 'B'], [6, 'A']].map(([q, m]) => HIT(({ A: [0, -36], B: [36, 0], C: [0, 36] })[m], 30, q, { c: ORA }))],
            cap: '전조 하나 = 폭 10m 직선 둘 · 1번과 3번이 같은 방향, 2번과 4번이 같은 방향으로 서로 빈칸을 메움 · 1 · 2번이 비는 자리는 언제나 영어징(A · B · C · D) 안쪽 하나 → 거기서 네 번째 직선이 마지막에 닿는 옆 칸 쪽으로 돎(예시 C → B → A) · 여덟 명이 함께 움직이며 둘레 6m 쉐어도 같이 받음 · 매우 빠르므로 한 칸이 아니라 꼭 두 칸을 돎',
            start: SHV,
            S: [
              ['[플러드 전조] 1 · 2번 직선 확인: 둘 다 비는 C징 안쪽으로 모두 모임(예시).', { s: '1 · 2번 전조', cast: '플러드', by: KF, face: 'T1', mv: Object.assign({}, A8([0, 36], 5), { T1: [[-34, -12], [-26, 20], A8([0, 36], 5).T1], T2: [[34, -12], [26, 20], A8([0, 36], 5).T2] }), dur: 2, mk: [] }],
              ['[플러드 전조] 3 · 4번 직선 확인: 다음은 B징, 그다음은 A징이 빔.', { s: '3 · 4번 전조', cast: '플러드', by: KF, face: 'T1', mk: ['D3'], mkc: YEL }],
              ['[플러드] 1번 직선과 쉐어: C징에서 받자마자 B징으로 출발.', { s: '1번 → C징', cast: '플러드', by: KF, face: 'T1', mk: [] }],
              ['[플러드] 2번 직선과 쉐어: 첫 직선이 지나간 B징으로 한 칸.', { s: '2번 → B징', cast: '플러드', by: KF, face: 'T1', mv: A8([36, 0], 5), dur: 0.8, mk: [] }],
              ['[플러드] 3번 직선과 쉐어: B징에서 받자마자 A징으로 출발.', { s: '3번 → B징', cast: '플러드', by: KF, face: 'T1', mk: [] }],
              ['[플러드] 4번 직선과 쉐어: A징까지 두 칸을 돌면 끝.', { s: '4번 → A징', cast: '플러드', by: KF, face: 'T1', mv: A8([0, -36], 5), dur: 0.8, mk: [] }, '한 칸만 돌면 마지막 직선에 맞음. 1번에서 3번 자리로 곧장 건너가는 것도 되지만 매우 위험함.']
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['함께 두 칸', /^H/.test(r) ? '회복' : '']]))),
            kp: ['1 · 2번이 비는 영어징', '두 칸 이동'] },

          { h: '광기의 오케스트라 ① = 징 사이 여덟 자리 → 탱커 둘 + 셋에게 원 → 탱커는 12시 겹치기(T2 도발), 안 맞은 셋은 앞으로', en: 'Maddening Orchestra 1', cast: '광기의 오케스트라',
            d: [...MARKS, U(KF, C0, { md: '마신' }), HIT(ORC.T1, 25, 2, { on: 'T1', c: RED }), HIT(ORC.T2, 25, 2, { on: 'T2', c: RED }), ...['D3', 'D4', 'H2'].map(r => HIT(ORC[r], 25, 2, { on: r, c: '#d8d0c0' })), HIT(TK, 25, 4, { c: RED }), ...['D1', 'D2', 'H1'].map(r => HIT(ORC2[r], 25, 4, { on: r, c: '#d8d0c0' }))],
            cap: '첫 공격 = 어그로 1 · 2위에게 플레어(둘레 5m), 나머지 여섯 중 셋에게 홀리(둘레 5m) · 맞은 셋은 받는 마법 피해가 늘어 다시 맞으면 안 됨 · 두 번째 공격 = 어그로 1위에게 혼돈의 플레어(탱커 둘이 나눠 맞음), 가운데에 가까운 셋에게 홀리 → 안 맞은 셋이 보스 표적 원까지 앞으로, 맞은 셋은 뒤로 · 어그로 1위는 겸사겸사 플레어, 2위는 겸사겸사 홀리를 받음 · 누가 먼저 맞는지는 무작위(그림은 예시)',
            start: A8([0, -36], 5),
            S: [
              ['[광기의 오케스트라] 여덟 자리로 산개: 징과 징 사이, 가운데 바깥 원 위.', { s: '여덟 자리', cast: '광기의 오케스트라', by: KF, face: 'T1', mv: Object.assign({}, ORC, { H1: [[-46, -10], [-44, 24], ORC.H1], H2: [[46, -10], [44, 24], ORC.H2], D1: [[-40, -24], ORC.D1], D2: [[40, -24], ORC.D2] }), dur: 2.2, mk: ['T1', 'T2'], mkc: BLU }],
              ['[플레어 · 홀리] 첫 공격: 탱커 둘과 여섯 중 셋(예시 D3 · D4 · H2).', { s: '첫 번째 원', cast: '플레어', by: KF, face: 'T1', mk: { T1: '플레어', T2: '홀리', D3: '맞음', D4: '맞음', H2: '맞음' }, mkc: { T1: RED, T2: CY, D3: GRY, D4: GRY, H2: GRY } }],
              ['[혼돈의 플레어] T2가 도발하며 탱커 둘이 12시에 겹침: 안 맞은 셋은 앞, 맞은 셋은 뒤.', { s: '앞뒤 바꾸기', cast: '혼돈의 플레어', by: KF, face: 'T2', aggro: 'T2', mv: Object.assign({ T1: [-4, -42], T2: [4, -42] }, ORC2), dur: 1, mk: { D1: '앞', D2: '앞', H1: '앞', D3: '뒤', D4: '뒤', H2: '뒤' }, mkc: { D1: GRN, D2: GRN, H1: GRN, D3: GRY, D4: GRY, H2: GRY } }, '탱커가 보스 발밑으로 들어가면 가까운 세 명에 끼어들어 홀리를 빼앗게 되므로 앞으로 붙지 않음.'],
              ['[혼돈의 플레어 · 홀리] 두 번째 공격: 탱커 둘은 나눠 맞고, 앞의 셋이 한 번씩.', { s: '두 번째 원', cast: '혼돈의 플레어', by: KF, face: 'T2', aggro: 'T2', hits: { n: 1, on: ['T1', 'T2', 'D1', 'D2', 'H1'] }, mk: { T2: '쉐어' }, mkc: RED }]
            ],
            roles: R0({ T1: ['북북서 → 12시', '생존기'], T2: ['북북동 → 12시', '도발'], H1: ['남남서', '맞았으면 뒤'], H2: ['남남동', '맞았으면 뒤'], D1: ['서남서', '맞았으면 뒤'], D2: ['동남동', '맞았으면 뒤'], D3: ['서북서', '맞았으면 뒤'], D4: ['동북동', '맞았으면 뒤'] }),
            fx: [['d', '겸사겸사 플레어', '첫 공격 때 어그로 1위', '', '둘레 25m 큰 폭발'], ['d', '겸사겸사 홀리', '첫 공격 때 어그로 2위', '', '둘레 6m 강한 폭발']],
            kp: ['안 맞은 셋 = 앞으로', '시전 끝나면 T2 도발'] },

          { h: '겸사겸사 플레어 · 홀리 = T1은 12시 끝으로, T2는 그 자리에서 무적, 나머지는 6시 → 마격 두 번은 T2가 혼자', en: 'Flare Diffusion · Chaotic Holy · Fell Forces', cast: '겸사겸사 플레어',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ZC([0, -92], 125, 1, 'warn', 1, { c: RED, clip: 1 }), ZC([0, -92], 125, 2, 'bad', 2, { c: RED, clip: 1 }), HIT([0, -44], 30, 2, { on: 'T2', c: CY }), HIT([0, -44], 15, 4, { on: 'T2', c: BLU }), HIT(SHV.H2, 25, 4, { on: 'H2', c: GRN }), HIT(SHV.D3, 25, 4, { on: 'D3', c: RED })],
            cap: '겸사겸사 플레어 = 둘레 25m로 매우 넓음 → T1이 12시 끝까지 나가고, 나머지는 6시에서 공격이 닿는 끝 거리에 섬 · 겸사겸사 홀리 = 둘레 6m지만 매우 강함 → T2가 시간이 끝나기 직전에 무적 기술 · 곧바로 이어지는 마격 두 번의 탱커 몫도 T2가 무적으로 혼자 받음 → T1은 옆으로 비켜 맞지 않음',
            start: Object.assign({ T1: [-4, -42], T2: [4, -42] }, ORC2),
            S: [
              ['[겸사겸사 플레어] T1은 12시 끝, 여섯 명은 6시로 멀리: T2는 제자리에서 무적.', { s: '세 곳으로', cast: '겸사겸사 플레어', by: KF, face: 'T2', aggro: 'T2', mv: Object.assign({ T1: [0, -92], T2: [0, -44] }, FAR6), dur: 1.8, mk: { T1: '플레어', T2: '무적' }, mkc: { T1: RED, T2: YEL } }],
              ['[겸사겸사 플레어 · 겸사겸사 홀리] 두 폭발이 함께: 6시 끝은 닿지 않음.', { s: '두 폭발', cast: '겸사겸사 홀리', by: KF, face: 'T2', aggro: 'T2', mk: { T1: '플레어', T2: '무적' }, mkc: { T1: RED, T2: YEL } }],
              ['[마격] 곧장 직군 자리로: 힐러 7시, 딜러 5시, T1은 동쪽으로 비킴.', { s: '자리로', by: KF, cast: '마격', face: 'T2', aggro: 'T2', mv: Object.assign({}, SHV, { T2: [0, -44], T1: [[34, -78], [50, -30]] }), dur: 1.4, mk: { T2: '무적' }, mkc: YEL }],
              ['[마격] 두 번: 탱커 몫은 T2 혼자, 힐러 둘과 딜러 넷은 나눠 맞음.', { s: '마격 두 번', cast: '마격', by: KF, face: 'T2', aggro: 'T2', hits: { n: 2, on: ['T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'] }, mk: { T2: '무적', H2: '쉐어', D3: '쉐어' }, mkc: { T2: YEL, H2: GRN, D3: RED } }]
            ],
            roles: R0({ T1: ['12시 끝', '마격은 피함'], T2: ['12시', '무적'], H1: ['6시 → 7시', ''], H2: ['6시 → 7시', ''], D1: ['6시 → 5시', ''], D2: ['6시 → 5시', ''], D3: ['6시 → 5시', ''], D4: ['6시 → 5시', ''] }),
            kp: ['T1 = 12시 끝', 'T2 = 무적'] },

          { h: '세 개의 별 = 불 · 얼음 · 번개 탑이 셋씩, 약점 디버프는 둘씩 + 표시 없는 둘 → 내 디버프의 시계 방향 다음 속성으로', en: 'Celestriad', cast: '세 개의 별',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...RIMS(2, 3), ...ONT([300, 340, 100, 180], 3, 3)],
            cap: '탑 아홉 개가 가운데에서 10m에 원으로 놓이고 같은 속성끼리 셋씩 붙어 있음 · 탑마다 두 명, 모두 세 번 · 밟으면 그 속성의 약점이 붙으므로 같은 속성을 두 번 밟을 수 없음 · 디버프가 있는 여섯은 언제나 시계 방향으로 한 속성씩 · 표시가 없는 둘은 「탑이 두 개 켜진 속성」의 시계 방향 쪽 탑 · 비면 전체 피해와 공격력 감소, 한 명뿐이면 전멸 · 속성 위치와 켜지는 순서는 무작위(그림은 예시)',
            start: Object.assign({}, SHV, { T2: [0, -44], T1: [50, -30] }),
            S: [
              ['[세 개의 별] 시전 동안 가운데로 모임: 끝나면 약점 디버프가 붙음.', { s: '모이기', cast: '세 개의 별', by: KF, face: 'T2', aggro: 'T2', mv: { T2: [0, -30], T1: [22, -22], H1: [-10, 30], H2: [-24, 18], D1: [10, 30], D2: [22, 20], D3: [30, 6], D4: [-30, 4] }, dur: 1.4, mk: [] }],
              ['[세 개의 별] 탑 아홉과 내 디버프 확인: 번개 북서 · 얼음 북동 · 불 남쪽(예시).', Object.assign({ s: '디버프 확인', cast: '세 개의 별', by: KF, face: 'T2', aggro: 'T2' }, RESM)],
              ['[세 개의 별] 약점의 시계 방향 다음: 번개는 얼음 탑, 얼음은 불 탑, 불은 번개 탑.', Object.assign({ s: '다음 속성', by: KF, cast: '세 개의 별', face: 'T2', aggro: 'T2', mv: PAIR(W1, 44), dur: 1.6 }, RESM), '켜진 탑이 두 개인 속성이 하나 있음(예시 번개). 표시 없는 H2 · D4가 그중 시계 방향 쪽을 맡음.']
            ],
            roles: R0({ T1: ['불 약점 → 번개 탑', '(예시)'], T2: ['번개 약점 → 얼음 탑', '(예시)'], H1: ['얼음 약점 → 불 탑', '(예시)'], H2: ['표시 없음 → 두 개 켜진 곳', '(예시)'], D1: ['불 약점 → 번개 탑', '(예시)'], D2: ['번개 약점 → 얼음 탑', '(예시)'], D3: ['얼음 약점 → 불 탑', '(예시)'], D4: ['표시 없음 → 두 개 켜진 곳', '(예시)'] }),
            fx: [['d', '불 · 얼음 · 번개 저항력 감소', '둘씩', '', '같은 속성을 또 맞으면 죽음']],
            kp: ['시계 방향 다음 속성', '무징 = 두 개 켜진 곳'] },

          { h: '첫 번째 탑 + 두 가지 선택의 참사 = 바람이면 탑 안쪽, 땅이면 탑 바깥쪽을 밟음', en: 'Catastrophic Choice', cast: '두 가지 선택의 참사',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...RIMS(1, 3), ...ONT([300, 340, 100, 180], 1, 2), DN(C0, 50, 130, 1, 'warn', 1, { c: GRN }), DN(C0, 50, 130, 2, 'bad', 2, { c: GRN }), ...ONT([60, 140, 220, 260], 3, 3)],
            cap: '첫 번째와 세 번째 탑에서 시전 · 바람 = 토네이도: 가운데 10m 안쪽만 안전한 도넛 → 탑의 보스 쪽 가장자리 · 땅 = 퀘이크: 가운데 10m 원 → 탑의 바깥쪽 가장자리 · 탑 가운데가 정확히 10m라서 한 걸음 차이로 갈림 · 바람과 땅 중 무엇이 오는지는 무작위(예시는 첫 번째 바람)',
            start: PAIR(W1, 44),
            S: [
              ['[두 가지 선택의 참사] 바람(예시): 탑을 밟은 채 보스 쪽 안쪽 가장자리로.', { s: '바람 → 안쪽', cast: '두 가지 선택의 참사', by: KF, face: 'T2', aggro: 'T2', mv: PAIR(W1, 40), dur: 1, mk: { T2: '안쪽' }, mkc: GRN }],
              ['[토네이도] 바깥이 휩쓸리고 탑 넷이 함께 터짐: 두 명씩 밟고 버팀.', { s: '첫 번째 탑', cast: '토네이도', by: KF, face: 'T2', aggro: 'T2', hits: { n: 1, on: R8 }, mk: [] }],
              ['[세 개의 별] 다음 탑: 여섯은 시계 방향 한 속성, H2 · D4는 두 개 켜진 불 쪽으로.', { s: '두 번째로 이동', cast: '세 개의 별', by: KF, face: 'T2', aggro: 'T2', mv: PAIR(W2, 46), dur: 1.8, mk: { H2: '무징', D4: '무징' }, mkc: GRY }, '방금 밟은 속성의 약점이 새로 붙으므로, 디버프만 보고 다시 「시계 방향 다음」을 고르면 됨.']
            ],
            roles: R0({ T1: ['번개 → 얼음', ''], T2: ['얼음 → 불(앞쪽)', ''], H1: ['불 → 번개', ''], H2: ['번개(끝) → 불(끝)', '무징'], D1: ['번개 → 얼음', ''], D2: ['얼음 → 불(앞쪽)', ''], D3: ['불 → 번개', ''], D4: ['번개(끝) → 불(끝)', '무징'] }),
            kp: ['바람 = 안쪽', '땅 = 바깥쪽'] },

          { h: '두 번째 · 세 번째 탑 = 같은 규칙으로 한 속성씩 더 → 세 번째에 참사가 한 번 더 옴', en: 'Celestriad · Catastrophic Choice', cast: '두 가지 선택의 참사',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...RIMS(1, 4), ...ONT([60, 140, 220, 260], 1, 1), ...ONT([20, 100, 180, 300], 2, 4), ZC(C0, 50, 3, 'warn', 3, { c: '#c08a40' }), ZC(C0, 50, 4, 'bad', 4, { c: '#c08a40' })],
            cap: '탑은 6초 간격 · 세 번 동안 속성마다 한 번씩 「두 개 켜짐」이 돌아옴 → 표시 없는 둘은 세 속성을 모두 한 번씩 밟게 됨 · 두 개 켜진 곳에서는 디버프 조가 앞쪽(반시계), 표시 없는 조가 뒤쪽(시계 방향) · 2분 강화 기술은 세 번째 탑을 밟을 때 맞춤',
            start: PAIR(W2, 46),
            S: [
              ['[세 개의 별] 두 번째 탑 넷이 터짐: 참사 없이 그대로 밟음.', { s: '두 번째 탑', cast: '세 개의 별', by: KF, face: 'T2', aggro: 'T2', hits: { n: 1, on: R8 }, mk: [] }],
              ['[세 개의 별] 마지막 이동: 다시 시계 방향 한 속성, H2 · D4는 두 개 켜진 얼음 쪽.', { s: '세 번째로 이동', cast: '세 개의 별', by: KF, face: 'T2', aggro: 'T2', mv: Object.assign({}, PAIR(W3, 52), { T2: [P(215, 32), PAIR(W3, 52).T2], D2: [P(225, 34), PAIR(W3, 52).D2] }), dur: 1.8, mk: { H2: '무징', D4: '무징' }, mkc: GRY }],
              ['[두 가지 선택의 참사] 땅(예시): 탑을 밟은 채 바깥쪽 가장자리로.', { s: '땅 → 바깥쪽', cast: '두 가지 선택의 참사', by: KF, face: 'T2', aggro: 'T2', mv: PAIR(W3, 59), dur: 1, mk: { T2: '바깥쪽' }, mkc: YEL }],
              ['[퀘이크] 가운데 10m가 솟구치고 마지막 탑이 터짐: 끝나면 마격 자리로.', { s: '세 번째 탑', cast: '퀘이크', by: KF, face: 'T2', aggro: 'T2', hits: { n: 1, on: R8 }, mk: [] }]
            ],
            roles: R0({ T1: ['얼음 → 불', ''], T2: ['불 → 번개', '경감'], H1: ['번개 → 얼음(앞쪽)', ''], H2: ['불 → 얼음(끝)', '무징'], D1: ['얼음 → 불', '경감'], D2: ['불 → 번개', '경감'], D3: ['번개 → 얼음(앞쪽)', ''], D4: ['불 → 얼음(끝)', '무징'] }),
            kp: ['6초마다 한 속성', '세 번째도 참사'] },

          { h: '연속 알테마 ② + 마격 두 번 = 경감이 모자라기 쉬운 곳 → 맞으면서 직군 자리로 모임', en: 'Ultima Repeater 2 · Fell Forces', cast: '연속 알테마',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...MAG(3, 'T2', 'H2', 'D1')],
            cap: '세 번째 탑에서 쓴 경감이 연속 알테마까지 이어지게 맞춤 · 탱커 생존기가 가장 비는 때라 짧은 생존기를 서로에게 걸어 줌 · 어그로 1위는 그대로 T2',
            start: PAIR(W3, 59),
            S: [
              ['[연속 알테마] 시전하는 동안 바깥에서 안으로 모임: 배리어를 준비.', { s: '모이기', cast: '연속 알테마', by: KF, face: 'T2', aggro: 'T2', mv: { T2: [[-30, -30], [6, -36]], T1: [[-34, 34], [-38, -10], [-10, -36]], H1: [[10, -44], [-36, -18], [-34, 26]], H2: [[40, 24], [6, 44], [-24, 36]], D1: [22, 34], D2: [[-40, -10], [-24, 34], [20, 44]], D3: [[40, -24], [40, 26]], D4: [42, 36] }, dur: 2.2, mk: ['H1', 'H2'], mkc: GRN }],
              ['[연속 알테마] 전체 공격 네 번: 세 자리에서 받으며 회복.', { s: '네 번 연속', cast: '연속 알테마', by: KF, face: 'T2', aggro: 'T2', tint: MAD, mv: SHV, dur: 1, mk: ['H1', 'H2'], mkc: GRN }],
              ['[마격] 두 번: 직군끼리 나눠 맞고 탱커는 짧은 생존기.', { s: '마격 두 번', cast: '마격', by: KF, face: 'T2', aggro: 'T2', hits: { n: 2, on: R8 }, mk: { T2: '쉐어', H2: '쉐어', D1: '쉐어' }, mkc: { T2: BLU, H2: GRN, D1: RED } }]
            ],
            roles: R0({ T1: ['12시', '짧은 생존기'], T2: ['12시', '짧은 생존기'], H1: ['7시', '전체 회복'], H2: ['7시', '배리어'], D1: ['5시', ''], D2: ['5시', ''], D3: ['5시', ''], D4: ['5시', ''] }),
            kp: ['탱커 생존기 부족 주의'] },

          { h: '혼돈의 종말 = 11시와 1시에서 번갈아 화살표 둘씩 여섯 번 → 화살표 사이로 한 번에 한 칸씩만 고쳐 섬', en: 'Stray Apocalypse', cast: '혼돈의 종말',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...EXW('NW', 0, 1), ...EXB('NW', 0, 2), ...EXW('NE', 0, 2), ...EXB('NE', 0, 3), ...EXW('NW', 1, 3), ...EXB('NW', 1, 4), ...EXW('NE', 1, 4)],
            cap: '화살표 하나 = 반지름 6m 폭발이 발판 끝까지 줄줄이 달려가는 길 · 둘 사이에 폭 약 8m의 틈이 남음 · 11시 → 1시 → 11시 → 1시 → 11시 → 1시 순서, 2~3초 간격으로 앞의 것이 달리는 동안 다음 화살표가 뜸 · 11시 화살표는 왼쪽 · 오른쪽만, 1시 화살표는 앞뒤만 맞추면 됨 · 맞으면 주는 피해가 줄어듦 · 보스가 가운데를 벗어나지 않게 T2는 크게 움직이지 않음 · 틈의 위치는 무작위(그림은 예시)',
            start: SHV,
            S: [
              ['[혼돈의 종말] 11시에서 화살표 둘: 정면으로 바라보고 그 사이로 모임.', { s: '첫 번째 11시', cast: '혼돈의 종말', by: KF, face: 'T2', aggro: 'T2', mv: Object.assign({}, A8([0, 21], 3), { T1: [[-30, -20], [-24, 12], A8([0, 21], 3).T1], T2: [[30, -20], [24, 12], A8([0, 21], 3).T2] }), dur: 1.8, mk: [] }],
              ['[혼돈의 종말] 첫 폭발이 달리는 동안 1시에 화살표 둘: 이번에도 사이에 있음(예시).', { s: '첫 번째 1시', cast: '혼돈의 종말', by: KF, face: 'T2', aggro: 'T2', mk: [] }],
              ['[혼돈의 종말] 다시 11시: 옆으로만 옮겨 새 화살표 사이로.', { s: '두 번째 11시', cast: '혼돈의 종말', by: KF, face: 'T2', aggro: 'T2', mv: A8(XY(-30, 0), 3), dur: 1, mk: [] }],
              ['[혼돈의 종말] 다시 1시: 이번에는 북서쪽으로 한 칸 올라감.', { s: '두 번째 1시', cast: '혼돈의 종말', by: KF, face: 'T2', aggro: 'T2', mv: A8(XY(-30, 30), 3), dur: 1.2, mk: [] }, '새 화살표가 나타난 쪽의 틈만 맞추면 됨. 앞서 맞춘 방향은 다음 같은 쪽 화살표가 뜰 때까지 그대로 둠.']
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['화살표 사이', r === 'T2' ? '보스 가운데 유지' : '']]))),
            kp: ['11시 ↔ 1시 번갈아', '한 번에 한 방향만'] },

          { h: '혼돈의 종말 끝 + 혼돈의 와류 = 여섯 번째가 다 지나간 뒤에 산개 → 원딜은 폭발이 온 쪽, 힐러는 반대쪽, 근접은 보스 둘레', en: 'Stray Apocalypse · Stray Entropy', cast: '혼돈의 와류',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...EXB('NE', 1, 1), ...EXW('NW', 2, 1), ...EXB('NW', 2, 2), ...EXW('NE', 2, 2), ...EXB('NE', 2, 3), ...R8.map(r => HIT(({ T1: [0, -50], T2: [0, -21], D1: [-50, 0], D2: [50, 0], D3: [42, -64], D4: [82, -34], H1: [-6, 42], H2: [-40, 72] })[r], 25, 4, { on: r, c: '#b070d0' }))],
            cap: '혼돈의 와류 = 여덟 명 모두에게 둘레 5m, 받는 마법 피해 증가가 붙으므로 겹치면 안 됨 · 시전이 여섯 번째 폭발과 겹쳐 시작되므로, 시전만 보고 먼저 뛰면 폭발에 맞음 · 원딜 둘은 폭발이 가장 먼저 지나가는 쪽에 있어 바로 양옆으로 벌림 · 힐러 둘은 반대편 틈 안에서 앞뒤로 · T1 A징, T2 보스 밑, D1 D징, D2 B징',
            start: A8(XY(-30, 30), 3),
            S: [
              ['[혼돈의 종말] 세 번째 11시: 옆으로 크게 옮겨 보스 북쪽 틈으로.', { s: '세 번째 11시', cast: '혼돈의 종말', by: KF, face: 'T2', aggro: 'T2', mv: A8(XY(30, 30), 3), dur: 1.4, mk: [] }],
              ['[혼돈의 종말] 마지막 1시: 틈을 따라 D3 · D4는 폭발이 오는 쪽, H1 · H2는 반대쪽 끝으로.', { s: '세 번째 1시', cast: '혼돈의 종말', by: KF, face: 'T2', aggro: 'T2', mv: { T1: XY(22, -24), T2: XY(18, -18), D1: XY(26, -36), D2: XY(36, -30), D3: XY(70, -20), D4: XY(72, -40), H1: [XY(30, -22), XY(-24, -32)], H2: [XY(30, -30), XY(-62, -30)] }, mvAfter: true, dur: 1.8, mk: [] }],
              ['[혼돈의 와류] 아직 출발하지 않음: 마지막 폭발이 지나갈 때까지 틈 안에서 기다림.', { s: '끝까지 대기', cast: '혼돈의 와류', by: KF, face: 'T2', aggro: 'T2', mk: { T1: '대기', D1: '대기', D2: '대기' }, mkc: YEL }, '시전 5초 가운데 앞부분은 폭발이 아직 달리는 중임. 폭발이 내 옆을 지나간 다음에 출발해도 늦지 않음.'],
              ['[혼돈의 와류] 폭발이 지나가면 바로 산개: 여덟 원이 겹치지 않게.', { s: '여덟 명 산개', cast: '혼돈의 와류', by: KF, face: 'T2', aggro: 'T2', mv: { T1: [[32, -30], [0, -50]], T2: [0, -21], D1: [[30, -34], [-36, -34], [-50, 0]], D2: [50, 0], D3: [42, -64], D4: [82, -34], H1: [-6, 42], H2: [-40, 72] }, dur: 1.6, mk: [] }]
            ],
            roles: R0({ T1: ['A징', ''], T2: ['보스 밑', '보스 고정'], H1: ['반대쪽 안', ''], H2: ['반대쪽 끝', ''], D1: ['D징', ''], D2: ['B징', ''], D3: ['폭발이 온 쪽 옆', ''], D4: ['폭발이 온 쪽 옆', ''] }),
            kp: ['여섯 번째가 지나간 뒤', '그다음 산개'] },

          { h: '광기의 오케스트라 ② = 자리는 첫 번째와 같고 탱커만 서로 바뀜 → T1이 도발, T2는 플레어를 들고 12시 끝', en: 'Maddening Orchestra 2', cast: '광기의 오케스트라',
            d: [...MARKS, U(KF, C0, { md: '마신' }), HIT(ORC.T1, 25, 2, { on: 'T1', c: RED }), HIT(ORC.T2, 25, 2, { on: 'T2', c: RED }), ...['D1', 'D2', 'H1'].map(r => HIT(ORC[r], 25, 2, { on: r, c: '#d8d0c0' })), HIT(TK, 25, 3, { c: RED }), HIT(P(-67.5, 38), 25, 3, { on: 'D3', c: '#d8d0c0' }), HIT(P(67.5, 38), 25, 3, { on: 'D4', c: '#d8d0c0' }), HIT(P(157.5, 38), 25, 3, { on: 'H2', c: '#d8d0c0' }), ZC([0, -92], 125, 4, 'bad', 4, { c: RED, clip: 1 }), HIT([0, -44], 30, 4, { on: 'T1', c: CY })],
            cap: '지금 어그로 1위는 T2 → 겸사겸사 플레어는 T2, 겸사겸사 홀리는 T1 · 시전이 끝난 뒤 T1이 도발하며 12시에 겹쳐 혼돈의 플레어를 나눠 맞음 · T1은 겸사겸사 홀리가 끝나기 직전에 무적 기술 · 딜러 · 힐러가 할 일은 첫 번째와 똑같음',
            start: { T1: [0, -50], T2: [0, -21], D1: [-50, 0], D2: [50, 0], D3: [42, -64], D4: [82, -34], H1: [-6, 42], H2: [-40, 72] },
            S: [
              ['[광기의 오케스트라] 다시 여덟 자리로: 징과 징 사이, 가운데 바깥 원 위.', { s: '여덟 자리', cast: '광기의 오케스트라', by: KF, face: 'T2', aggro: 'T2', mv: Object.assign({}, ORC, { D3: [[-6, -68], ORC.D3], H2: [[-24, 60], ORC.H2] }), dur: 2.2, mk: ['T1', 'T2'], mkc: BLU }],
              ['[플레어 · 홀리] 첫 공격: 탱커 둘과 여섯 중 셋(예시 D1 · D2 · H1).', { s: '첫 번째 원', cast: '플레어', by: KF, face: 'T2', aggro: 'T2', mk: { T2: '플레어', T1: '홀리', D1: '맞음', D2: '맞음', H1: '맞음' }, mkc: { T2: RED, T1: CY, D1: GRY, D2: GRY, H1: GRY } }],
              ['[혼돈의 플레어] T1이 도발하며 12시에 겹침: 안 맞은 D3 · D4 · H2가 앞으로.', { s: '두 번째 원', cast: '혼돈의 플레어', by: KF, face: 'T1', aggro: 'T1', mv: { T1: [-4, -42], T2: [4, -42], D3: P(-67.5, 38), D4: P(67.5, 38), H2: P(157.5, 38), D1: P(-112.5, 66), D2: P(112.5, 66), H1: P(-157.5, 66) }, dur: 1, hits: { n: 1, on: ['T1', 'T2', 'D3', 'D4', 'H2'] }, mk: { D3: '앞', D4: '앞', H2: '앞' }, mkc: GRN }],
              ['[겸사겸사 플레어 · 겸사겸사 홀리] 탱커 역할만 반대: T2는 12시 끝, T1은 무적, 나머지는 6시 끝.', { s: '두 폭발', cast: '겸사겸사 홀리', by: KF, face: 'T1', aggro: 'T1', mv: Object.assign({ T2: [0, -92], T1: [0, -44] }, FAR6), dur: 1.8, mk: { T2: '플레어', T1: '무적' }, mkc: { T2: RED, T1: YEL } }]
            ],
            roles: R0({ T1: ['도발 → 12시', '무적'], T2: ['12시 끝', '플레어'], H1: ['남남서', '맞았으면 뒤'], H2: ['남남동', '맞았으면 뒤'], D1: ['서남서', '맞았으면 뒤'], D2: ['동남동', '맞았으면 뒤'], D3: ['서북서', '맞았으면 뒤'], D4: ['동북동', '맞았으면 뒤'] }),
            kp: ['T1 · T2 역할 교대'] },

          { h: '마격 세 번 = 두 번째까지 T1이 무적으로 혼자, 세 번째는 탱커 둘이 나눠 맞음 → 근딜 3단 리미트 브레이크', en: 'Fell Forces', cast: '마격',
            d: [...MARKS, U(KF, C0, { md: '마신' }), HIT([0, -44], 15, 2, { on: 'T1', c: BLU }), HIT(SHV.H1, 25, 2, { on: 'H1', c: GRN }), HIT(SHV.D4, 25, 2, { on: 'D4', c: RED }), ...MAG(3, 'T1', 'H2', 'D2')],
            cap: '무적 기술은 두 번째 마격까지만 이어짐 → 세 번째 전에 T2가 12시로 돌아와 짧은 생존기를 켜고 겹침 · 마격을 맞는 동안에는 움직일 일이 없어 근딜 3단 리미트 브레이크를 쓰기 좋음',
            start: Object.assign({ T2: [0, -92], T1: [0, -44] }, FAR6),
            S: [
              ['[마격] 힐러 7시, 딜러 5시: T2는 옆으로 비켜 섬.', { s: '자리로', cast: '마격', by: KF, face: 'T1', aggro: 'T1', mv: Object.assign({}, SHV, { T1: [0, -44], T2: [[34, -78], [50, -30]] }), dur: 1.4, mk: { T1: '무적' }, mkc: YEL }],
              ['[마격] 첫 번째와 두 번째: 탱커 몫은 T1 혼자.', { s: '두 번은 혼자', cast: '마격', by: KF, face: 'T1', aggro: 'T1', hits: { n: 2, on: ['T1', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'] }, mk: { T1: '무적', H1: '쉐어', D4: '쉐어' }, mkc: { T1: YEL, H1: GRN, D4: RED } }],
              ['[마격] 세 번째: T2가 돌아와 함께 맞음, 둘 다 짧은 생존기.', { s: '세 번째는 함께', cast: '마격', by: KF, face: 'T1', aggro: 'T1', mv: { T1: SHV.T1, T2: SHV.T2 }, dur: 0.9, hits: { n: 1, on: R8 }, mk: { T1: '쉐어', H2: '쉐어', D2: '쉐어' }, mkc: { T1: BLU, H2: GRN, D2: RED } }]
            ],
            roles: R0({ T1: ['12시', '무적 → 나눠 맞기'], T2: ['비키기 → 12시', '짧은 생존기'], H1: ['7시', ''], H2: ['7시', ''], D1: ['5시', '3단 리미트'], D2: ['5시', '3단 리미트'], D3: ['5시', ''], D4: ['5시', ''] }),
            kp: ['두 번 T1 → 세 번째 함께'] },

          { h: '행방불명 ① ② = 4번 징 앞에서 전체 공격을 맞고 → 시계 방향 90° 다음 징 앞에서 여덟 명 쉐어', en: 'Forsaken 1 · 2', cast: '행방불명',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...PIT(C0, 2, 3, 5), ...PIT(CN.SW, 2, 3, 5), ZC(P(225, 47.5), 40, 2, 'warn', 2, { c: '#e0a020' }), ZC(P(225, 47.5), 40, 3, 'bad', 3, { c: '#e0a020' }), HIT(FR[1], 30, 3, { on: 'H1', c: ORA }), ...PIT(CN.NW, 4, 5, 5), ...PIT(CN.SE, 4, 5, 5), ZC(P(315, 47.5), 40, 4, 'warn', 4, { c: '#e0a020' }), ZC(P(315, 47.5), 40, 5, 'bad', 5, { c: '#e0a020' }), HIT(FR[2], 30, 5, { on: 'D3', c: ORA })],
            cap: '첫 번째만 긴 시전이 있고, 두 번째부터는 시전 없이 약 8초마다 전체 공격 → 새 장판 → 5초 뒤 쉐어 · 검은 장판(반지름 8m)은 끝까지 남고, 밟으면 되살릴 수 없는 즉사 · 노란 장판은 서 있던 곳에서 가까운 방위 두 곳 중 하나에 생기므로, 90° 옮기면 어느 쪽이든 피해짐 · 미리 움직이지 말고 전체 공격을 맞은 뒤에 출발 · 검은 장판의 자리는 무작위(그림은 예시)',
            start: SHV,
            S: [
              ['[행방불명] 10초 시전 동안 모두 4번 징 앞에 겹침: 경감을 모아 씀.', { s: '4번 징 앞', cast: '행방불명', by: KF, face: 'T1', mv: Object.assign({}, F8(4), { T1: [[-40, -14], F8(4).T1], T2: [[-36, -22], [-44, 6], F8(4).T2] }), dur: 2, mk: ['H1', 'H2'], mkc: GRN }],
              ['[행방불명] 전체 공격 뒤 가운데와 구석에 검은 장판: 시계 방향으로 1번 징 앞.', { s: '1번 징 앞으로', cast: '행방불명', by: KF, face: 'T1', tint: DARK, mv: GO8(1, [-52, 0]), dur: 1.8, mk: { H1: '쉐어' }, mkc: ORA }],
              ['[행방불명: 유대] 1번 징 앞에서 여덟 명 쉐어: 겹친 채 받고 회복.', { s: '첫 번째 쉐어', cast: '행방불명: 유대', by: KF, face: 'T1', hits: { n: 1, on: R8 }, mk: { H1: '쉐어' }, mkc: ORA }],
              ['[행방불명] 두 번째 전체 공격: 그 자리에서 맞고 바로 2번 징 앞.', { s: '2번 징 앞으로', cast: '행방불명', by: KF, face: 'T1', tint: DARK, mv: GO8(2, [0, -52]), dur: 1.8, mk: { D3: '쉐어' }, mkc: ORA }, '쉐어 뒤 약 3초면 다음 전체 공격이라, 미리 옮기면 노란 장판이 엉뚱한 곳에 깔림.'],
              ['[행방불명: 유대] 2번 징 앞에서 두 번째 쉐어.', { s: '두 번째 쉐어', cast: '행방불명: 유대', by: KF, face: 'T1', hits: { n: 1, on: R8 }, mk: { D3: '쉐어' }, mkc: ORA }]
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['함께 90°씩', /^H/.test(r) ? '전체 회복' : '정해 둔 경감']]))),
            kp: ['맞은 뒤에 출발', '4 → 1 → 2번 징'] },

          { h: '행방불명 ③ ④ → 전멸기 = 3번 징, 다시 4번 징 앞까지 → 그 자리에서 모든 힘을 쏟아 끝냄', en: 'Forsaken 3 · 4 · Enrage', cast: '행방불명',
            d: [...MARKS, U(KF, C0, { md: '마신' }), ...[C0, CN.SW, CN.NW, CN.SE].map(xy => ZC(xy, 40, 0, 'bad', 0, { c: '#2a1a4a' })), ...PIT(CN.NE, 1, 2, 5), ...PIT(CN.E, 1, 2, 5), ZC(P(45, 47.5), 40, 1, 'warn', 1, { c: '#e0a020' }), ZC(P(45, 47.5), 40, 2, 'bad', 2, { c: '#e0a020' }), HIT(FR[3], 30, 2, { on: 'T2', c: ORA }), ...PIT(CN.S, 3, 4, 5), ...PIT(CN.W, 3, 4, 5), ZC(P(135, 47.5), 40, 3, 'warn', 3, { c: '#e0a020' }), ZC(P(135, 47.5), 40, 4, 'bad', 4, { c: '#e0a020' }), HIT(FR[4], 30, 4, { on: 'H2', c: ORA })],
            cap: '세 번째 · 네 번째는 검은 장판이 동서남북에도 생겨, 가는 길에 새 장판이 걸칠 수 있음 → 아직 굳기 전이므로 망설이지 않고 지나감 · 도착 자리는 언제나 비어 있음 · 가운데 검은 장판 때문에 보스에게 돌진하는 기술은 쓰지 않음 · 전멸기 「행방불명: 소실」은 시전 26초, 네 번째 쉐어가 끝나면 모아 둔 강화 기술과 약을 모두 씀',
            start: F8(2),
            S: [
              ['[행방불명] 세 번째 전체 공격 뒤 북동과 동쪽에 새 장판(예시): 망설이지 않고 지나 3번 징 앞.', { s: '3번 징 앞으로', cast: '행방불명', by: KF, face: 'T1', tint: DARK, mv: GO8(3, [50, 0]), dur: 1.8, mk: { T2: '쉐어' }, mkc: ORA }],
              ['[행방불명: 유대] 3번 징 앞에서 세 번째 쉐어.', { s: '세 번째 쉐어', cast: '행방불명: 유대', by: KF, face: 'T1', hits: { n: 1, on: R8 }, mk: { T2: '쉐어' }, mkc: ORA }],
              ['[행방불명] 네 번째 전체 공격 뒤 남쪽과 서쪽(예시): 그대로 지나 4번 징 앞.', { s: '4번 징 앞으로', cast: '행방불명', by: KF, face: 'T1', tint: DARK, mv: GO8(4, [0, 50]), dur: 1.8, mk: { H2: '쉐어' }, mkc: ORA }],
              ['[행방불명: 유대] 처음 자리에서 네 번째 쉐어: 남은 경감을 모두 씀.', { s: '네 번째 쉐어', cast: '행방불명: 유대', by: KF, face: 'T1', hits: { n: 1, on: R8 }, mk: { H2: '쉐어' }, mkc: ORA }],
              ['[행방불명: 소실] 26초 전멸기: 4번 징 앞에서 케프카를 쓰러뜨리면 끝.', { s: '마지막 공격', cast: '행방불명: 소실', by: KF, face: 'T1', tint: MAD, tg: TGT(KF), mk: [] }]
            ],
            roles: R0(Object.fromEntries(R8.map(r => [r, ['함께 90°씩', /^H/.test(r) ? '전체 회복' : '마지막 강화 기술']]))),
            kp: ['2 → 3 → 4번 징', '검은 장판 = 즉사'] }
        ] }
    ]))),
    // 외생기 시각표: [페이즈, 전투 시작부터 초, 이름, 종류, 탱커, 카드(0부터), 장면] — 바꾼 법은 audit 끝 줄
    EV: [
      ['ysn1', 16, '파삭파삭 루인가', 'tb', 'T1', 0, 3], ['ysn1', 38, '이글이글 파이가', 'aoe', null, 1, 5], ['ysn1', 43, '파동포', 'aoe', null, 2, 2], ['ysn1', 50, '줄줄이 함정', 'stack', null, 3, 2], ['ysn1', 63, '심판의 빛', 'big', null, 4, 1], ['ysn1', 66, '하이퍼드라이브', 'tb', 'T2', 4, 2], ['ysn1', 88, '중력탄', 'aoe', null, 5, 3], ['ysn1', 97, '파삭파삭 루인가', 'tb', 'T2', 6, 2], ['ysn1', 106, '중력탄', 'aoe', null, 7, 1], ['ysn1', 120, '줄줄이 함정', 'stack', null, 7, 4], ['ysn1', 132, '심판의 빛', 'big', null, 8, 1], ['ysn1', 136, '하이퍼드라이브', 'tb', 'T1', 8, 2], ['ysn1', 173, '성모의 신기', 'aoe', null, 9, 4], ['ysn1', 186, '이글이글 파이가', 'aoe', null, 10, 4],
      ['ysn2', 221, '종말의 포옹', 'tb', 'T1·T2', 0, 2], ['ysn2', 236, '행방불명', 'big', null, 1, 2], ['ysn2', 250, '빛의 파동(1번째 탑)', 'stack', null, 2, 2], ['ysn2', 260, '빛의 파동(2번째 탑)', 'aoe', null, 3, 2], ['ysn2', 271, '빛의 파동(3번째 탑)', 'stack', null, 4, 3], ['ysn2', 281, '빛의 파동(4번째 탑)', 'aoe', null, 5, 2], ['ysn2', 292, '빛의 파동(5번째 탑)', 'stack', null, 6, 3], ['ysn2', 302, '빛의 파동(6번째 탑)', 'aoe', null, 7, 2], ['ysn2', 313, '빛의 파동(7번째 탑)', 'stack', null, 8, 3], ['ysn2', 323, '빛의 파동(8번째 탑)', 'aoe', null, 9, 2], ['ysn2', 343, '심판의 빛', 'big', null, 10, 4], ['ysn2', 371, '파괴의 날개', 'tb', 'T1·T2', 12, 3], ['ysn2', 378, '종말의 포옹', 'tb', 'T1·T2', 13, 2],
      ['ysn3', 450, '고통의 심핵', 'big', null, 1, 1], ['ysn3', 469, '혼돈의 불 · 혼돈의 물', 'aoe', null, 2, 2], ['ysn3', 478, '선더가', 'tb', 'T2', 3, 1], ['ysn3', 496, '혼돈의 불 · 혼돈의 물', 'aoe', null, 4, 4], ['ysn3', 514, '진공파', 'big', null, 5, 4], ['ysn3', 537, '선더가', 'tb', 'T1·T2', 7, 1], ['ysn3', 554, '선더가', 'tb', 'T1·T2', 8, 1], ['ysn3', 559, '지진', 'big', null, 8, 3], ['ysn3', 578, '철썩철썩 따귀', 'stack', null, 9, 4], ['ysn3', 596, '선더가', 'tb', 'T1', 10, 4], ['ysn3', 609, '철썩철썩 따귀', 'stack', null, 11, 4], ['ysn3', 618, '지진', 'aoe', null, 12, 2], ['ysn3', 637, '선더가', 'tb', 'T1·T2', 13, 4], ['ysn3', 652, '지진', 'aoe', null, 14, 2], ['ysn3', 677, '철썩철썩 따귀', 'stack', null, 15, 4], ['ysn3', 706, '쿵쿵 발 지르기 · 착탄하라', 'stack', null, 17, 4],
      ['ysn4', 763, '그랜드크로스', 'big', null, 1, 3], ['ysn4', 769, '화염 · 해일', 'aoe', null, 2, 2], ['ysn4', 778, '그랜드크로스', 'big', null, 3, 1], ['ysn4', 783, '화염 · 해일', 'aoe', null, 3, 3], ['ysn4', 793, '그랜드크로스', 'big', null, 4, 1], ['ysn4', 805, '무의 범람', 'aoe', null, 5, 3], ['ysn4', 815, '물속성 압축 · 갈래 번개', 'stack', null, 6, 2], ['ysn4', 833, '두근두근 알테마', 'big', null, 8, 3], ['ysn4', 840, '물속성 압축 · 갈래 번개', 'stack', null, 9, 2], ['ysn4', 872, '두근두근 알테마', 'big', null, 11, 4],
      ['ysn5', 911, '연속 알테마', 'big', null, 0, 2], ['ysn5', 916, '마격', 'tb', 'T1·T2', 0, 4], ['ysn5', 919, '마격', 'tb', 'T1·T2', 0, 4], ['ysn5', 922, '마격', 'tb', 'T1·T2', 0, 4], ['ysn5', 928, '플러드', 'stack', null, 1, 3], ['ysn5', 941, '플레어 · 홀리', 'tb', 'T1·T2', 2, 2], ['ysn5', 945, '혼돈의 플레어', 'tb', 'T1·T2', 2, 4], ['ysn5', 948, '겸사겸사 플레어 · 홀리', 'tb', 'T1·T2', 3, 2], ['ysn5', 953, '마격', 'tb', 'T2', 3, 4], ['ysn5', 956, '마격', 'tb', 'T2', 3, 4], ['ysn5', 962, '세 개의 별', 'aoe', null, 4, 1],
      ['ysn5', 993, '연속 알테마', 'big', null, 7, 2], ['ysn5', 998, '마격', 'tb', 'T1·T2', 7, 3], ['ysn5', 1001, '마격', 'tb', 'T1·T2', 7, 3], ['ysn5', 1024, '혼돈의 와류', 'aoe', null, 9, 4], ['ysn5', 1033, '플레어 · 홀리', 'tb', 'T1·T2', 10, 2], ['ysn5', 1037, '혼돈의 플레어', 'tb', 'T1·T2', 10, 3], ['ysn5', 1040, '겸사겸사 플레어 · 홀리', 'tb', 'T1·T2', 10, 4], ['ysn5', 1045, '마격', 'tb', 'T1', 11, 2], ['ysn5', 1048, '마격', 'tb', 'T1', 11, 2], ['ysn5', 1051, '마격', 'tb', 'T1·T2', 11, 3],
      ['ysn5', 1062, '행방불명', 'big', null, 12, 2], ['ysn5', 1067, '행방불명: 유대', 'stack', null, 12, 3], ['ysn5', 1070, '행방불명', 'big', null, 12, 4], ['ysn5', 1076, '행방불명: 유대', 'stack', null, 12, 5], ['ysn5', 1079, '행방불명', 'big', null, 13, 1], ['ysn5', 1084, '행방불명: 유대', 'stack', null, 13, 2], ['ysn5', 1087, '행방불명', 'big', null, 13, 3], ['ysn5', 1092, '행방불명: 유대', 'stack', null, 13, 4]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
      ['절 요성난무 공략 시트 09STOP(한국 공대 · 글과 자리 그림)', 'https://docs.google.com/spreadsheets/d/1xQ_eriIXK9v-KGp2WZ8uSxQaGv4dYH_E2-YqjiEFIrE', '처리법과 자리(기준) · 1~5단계 자리 그림 · 외생기 시각표 · 매크로 · 추천 징'],
      ['절 요성난무 기믹 노트(한국 · 글)', 'https://docs.google.com/document/d/1DjQaGbcE8ofCw63xyRQITjJGvEpDkI17Fbg5dsDCtpI', '기술 설명 · 한국에서 부르는 이름 · 처리법 대조'],
      ['절 요성난무 공략 시트 JAMJAM(한국)', 'https://docs.google.com/spreadsheets/d/15i86Cd71PpdYsdqMM6BUuVa0gLvWVqgiNRQivlEoRTc', '처리법 · 자리 대조'],
      ['절 요성난무 공략 시트 RAID GOSU(한국)', 'https://docs.google.com/spreadsheets/d/1VNbY_c00fp-AkJ3rTqJJDBWFB4lyIZf01ePY-GnDzWo', '처리법 · 자리 대조'],
      ['절 요성난무 연습 시뮬레이터(한국)', 'https://ff14sim.xyz', '미터 단위 자리 · 탑과 장판 위치 · 시전 간격 · 널리 쓰는 처리법 이름'],
      ['絶妖星乱舞 攻略(일문)', 'https://yan-flash.com/ultimate/yosei-ranbu', '페이즈 순서 · 기술 설명 대조'],
      ['絶妖星乱舞 攻略(일문 · 글)', 'https://kanatan.info/archives/41988193.html', '기술 설명 대조'],
      ['Dancing Mad (Ultimate) (영문 위키)', 'https://ffxiv.consolegameswiki.com/wiki/Dancing_Mad_(Ultimate)', '페이즈 구성 · 입장 조건 · 보상 · 대표 사진'],
      ['공개 타임라인(cactbot) · dancing_mad', 'https://github.com/OverlayPlugin/cactbot', '기술 번호 · 시간 순서'],
      ['공개 모듈(BossmodReborn) · DMU', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '기술 번호 · 판정 모양과 크기']
    ],
    VID: [], audit: AUDIT
  });
})();
