/* notes-ew-top.js — 절 오메가 검증전 (The Omega Protocol (Ultimate))
 * 열쇠 top · 페이즈 top1~top8 · lv 90. notes-hw.js 의 JamHW 틀로 등록.
 *   top1 1단계 오메가 · top2 2단계 오메가 M · F · top3 3단계 오메가(최종형 · 헬로 월드) · top4 4단계 오메가(블루 스크린)
 *   top5 5단계 델타 · top6 5단계 시그마 · top7 5단계 오메가 · top8 6단계 알파 오메가
 * 자료: 한섭 게임 데이터(ContentFinderCondition 908 · BNpcName 7633~7640 · 7696~7698 · 12256~12260 · Action 7AF8~7BCF 무렵 · Status BBC~DCC)
 *       · 한국 공대 공략 시트(글 · 자리 그림) · 한글 위키 · 영문 글 공략 · 공개 타임라인(번호 · 순서)
 * 지형: 둥근 발판 · 반지름 20m = 100 (1m = 5) · 징은 가운데에서 12m = 60
 * 규칙: 줄마다 3D 한 장면(seq 하나) · [키워드] 「머리: 설명」 · 날것 sq/gq 만 씀 · 띠 · 부채꼴 · 도넛은 clip:1
 *       · 주황(buf) 장판 = 맡은 사람이 일부러 맞는 범위 · 빨강(bad) = 피하는 범위 · 카드끼리 이어짐(H.chain)
 *       · 가장자리 밖으로 넘치는 원은 안쪽 0.5 도넛으로 바꿔 발판 안만 그림(CUT) */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { chain } = H;

  const OM = '오메가', MM = '오메가 M', FF = '오메가 F', EYE = '광학 유닛', LA = '왼팔 유닛', RA = '오른팔 유닛', RU = '후면 유닛', FIST = '로켓 주먹', O1 = '오메가(1단계)', O3 = '오메가(3단계)', AO = '알파 오메가', MT = '세계의 메테오', CT = '세계의 혜성';
  const BC = { [OM]: '#6a7486', [MM]: '#4a62a8', [FF]: '#a85a8a', [EYE]: '#c05040', [LA]: '#8a8a9a', [RA]: '#8a8a9a', [RU]: '#7a8296', [FIST]: '#c8a030', [O1]: '#8a7a5a', [O3]: '#5a8ab0', [AO]: '#c8a030', [MT]: '#b0603a', [CT]: '#5a78b0' };
  const BR = { [OM]: 15, [MM]: 12, [FF]: 12, [EYE]: 14, [LA]: 8, [RA]: 8, [RU]: 12, [FIST]: 6, [O1]: 14, [O3]: 14, [AO]: 14, [MT]: 13, [CT]: 9 };
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const FLASH = { c: '#ffd8a0', a: 0.16 }, HOLY = { c: '#fff0b0', a: 0.18 }, CYB = { c: '#7ad0ff', a: 0.16 }, DARK = { c: '#6a4a9a', a: 0.18 }, STAR = { c: '#9ab0ff', a: 0.18 };
  const ORA = '#e0a030', RED = '#e0503a', YEL = '#f0d040', BLU = '#4a90e0', GRN = '#4ab060', PUR = '#9a5ad0', WHT = '#f4f0d8', CY = '#5ac8ff', GRY = '#9aa4b8', PNK = '#e070b0';

  const rad = a => a * Math.PI / 180, r1 = v => +v.toFixed(1), M = v => r1(v * 5);
  const P = (a, d, o = [0, 0]) => [r1(o[0] + Math.sin(rad(a)) * d), r1(o[1] - Math.cos(rad(a)) * d)];
  const ANG = (from, to) => { const a = Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180 / Math.PI; return r1((a + 360) % 360); };
  const SQ = (sq, gq) => sq ? { sq, gq: gq || sq } : gq === 0 ? { gq: 0 } : {};
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, SQ(sq, gq), o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k, clip: 1 }, SQ(sq, gq), o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k, clip: 1 }, SQ(sq, gq), o);
  const DN = (xy, a, b, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1: a, r2: b, k, clip: 1 }, SQ(sq, gq), o);
  const LINE = (from, dir, len, w, sq, k, gq, o) => BQ(from, P(dir, len, from), w, sq, k, gq, o);
  const HIT = (xy, rr, sq, o = {}) => ZC(xy, rr, sq, 'buf', o.gq || sq, Object.assign({ c: ORA, fall: 0 }, o));      // 맡은 사람이 맞는 원
  const HITC = (xy, to, w, len, sq, o = {}) => CQ(xy, typeof to === 'number' ? to : ANG(xy, to), w, len, sq, 'buf', o.gq || sq, Object.assign({ c: ORA }, o));
  const HITL = (from, to, w, sq, o = {}) => LINE(from, typeof to === 'number' ? to : ANG(from, to), o.len || 200, w, sq, 'buf', o.gq || sq, Object.assign({ c: ORA }, o, { len: undefined }));
  const NM = (n, i) => i ? n + '#' + (i + 1) : n;
  const U = (n, xy, o = {}) => { const b = n.replace(/#\d+$/, ''); return Object.assign({ b: n, xy, r: BR[b], c: BC[b] }, b === LA || b === RA ? { md: '기본' } : {}, /#/.test(n) ? { nl: 1 } : {}, o); };
  const TE = (a, b, pa, pb, sq, gq, c = '#f0e070') => Object.assign({ te: [pa, pb], teP: [a, b], c }, SQ(sq, gq));
  const TGT = n => Object.fromEntries(R8.map(x => [x, n]));
  const ROUND = (c, rr, roles = R8, off = 0) => Object.fromEntries(roles.map((r, i) => [r, P(off + i * 360 / roles.length, rr, c)]));
  const LM = o => ({ mk: Object.fromEntries(Object.entries(o).map(([r, v]) => [r, v[0]])), mkc: Object.fromEntries(Object.entries(o).map(([r, v]) => [r, v[1]])) });   // 머리 위 글자 + 색
  const NCOL = { 1: RED, 2: BLU, 3: GRN, 4: PUR };
  const NUM = (N, only) => LM(Object.fromEntries(Object.entries(N).filter(([, n]) => !only || only.includes(n)).map(([r, n]) => [r, [n, NCOL[n]]])));
  const KB = (who, dir, d) => ({ who, dir, d, wall: false, arrow: true });
  const CLP = PH => { PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [];
    d.forEach((o, i) => { if (!o || o.z !== 'c' || (o.on && o.sq !== o.gq) || o.k === 'shade' || o.k === 'safe' || !o.xy) return;
      if (Math.hypot(o.xy[0], o.xy[1]) + o.r - 100 <= 3) return;
      const n = Object.assign({}, o, { z: 'donut', r1: 0.5, r2: o.r, clip: 1 }); delete n.r; delete n.on; d[i] = n; }); })); return PH; };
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
  const C0 = [0, 0], R0 = o => R8.map(r => o[r] || ['', '']);
  const MARKS = [['A', 0], ['1', 45], ['B', 90], ['2', 135], ['C', 180], ['3', 225], ['D', 270], ['4', 315]].map(([m, a]) => ({ m, xy: P(a, 60) }));
  /* 순환 이동 길: a0 → a1 을 거리 d 의 호로 */
  const ARC = (a0, a1, d, off = [0, 0]) => { const n = Math.max(1, Math.round(Math.abs(a1 - a0) / 30)); return Array.from({ length: n }, (_, i) => { const p = P(a0 + (a1 - a0) * (i + 1) / n, d); return [r1(p[0] + off[0]), r1(p[1] + off[1])]; }); };

  /* ================= 1단계: 오메가 ================= */
  const HOME1 = { T1: [0, -30], T2: [24, -20], D1: [-24, 12], D2: [24, 12], H1: [-13, 42], H2: [13, 42], D3: [-42, 28], D4: [42, 28] };
  const N1 = { T1: 1, D4: 1, D1: 2, H2: 2, H1: 3, D2: 3, T2: 4, D3: 4 }, N2 = { T1: 1, D3: 1, D1: 2, H2: 2, H1: 3, D4: 3, T2: 4, D2: 4 };       // 예시 번호(순환 프로그램 · 전지전능)
  const TOW = (xy, sq, gq) => ZC(xy, 15, sq, 'buf', gq, { c: YEL, fall: 0 });
  const BLA = (r, xy, sq) => HIT(xy, 75, sq, { on: r, c: '#e8743a' });
  /* 전지전능: 무리 셋 = 각도 a · 거리 56 둘레 */
  const G3 = (a, list, off = [[0, -8], [0, 8], [15, 0], [-15, 0]]) => Object.fromEntries(list.map((r, i) => { const [dr, dt] = off[i], p = P(a, 56 + dr), q = P(a + 90, dt); return [r, [r1(p[0] + q[0]), r1(p[1] + q[1])]]; }));
  const GO = (a0, a1, d, to) => { const w = ARC(a0, a1, d); return Object.fromEntries(Object.entries(to).map(([r, p]) => [r, w.length > 1 ? [...w.slice(0, -1), p] : p])); };
  const FLM = (a, sq, k = 'bad', gq) => [CQ(C0, a, 60, 100, sq, k, gq), CQ(C0, a + 180, 60, 100, sq, k, gq)];
  const WV = { T1: [-7, -68], T2: [7, -68], D3: [-42, -13], D1: [-40, 19], H1: [-16, 40], H2: [16, 42], D2: [40, 21], D4: [42, -13] };

  /* ================= 2단계: 오메가 M · F ================= */
  const HOME2 = { T1: [-58, -14], T2: [58, -14], D1: [-46, 18], D2: [-26, 18], D4: [-36, 48], H1: [26, 24], H2: [46, 24], D3: [36, 52] };
  const SHP = { T1: ['○', RED], D3: ['○', RED], H1: ['✕', BLU], T2: ['✕', BLU], D1: ['△', GRN], D2: ['△', GRN], H2: ['□', PUR], D4: ['□', PUR] };
  const ROW2 = { T1: [-40, -48], H1: [-40, -16], D1: [-40, 16], D3: [-40, 48], T2: [40, -48], H2: [40, -16], D2: [40, 16], D4: [40, 48] };
  const TIE2 = (pos, sq, c) => [['T1', 'D3', RED], ['H1', 'T2', BLU], ['D1', 'D2', GRN], ['D4', 'H2', PUR]].map(([a, b, k]) => TE(a, b, pos[a], pos[b], sq, sq, c || k));
  const GF = [0, -52], GM = [0, 52];                                          // 연계 프로그램[파티]의 F · M 예시 자리
  const MSW = (xy, sq) => ZC(xy, 50, sq, 'bad', sq, { c: '#e0503a' }), MSH = (xy, sq) => DN(xy, 50, 205, sq, 'bad', sq, { c: '#e0503a' });
  const FST = (xy, sq) => [BQ([xy[0], -100], [xy[0], 100], 50, sq, 'bad', sq, { c: '#5aa8f0' }), BQ([-100, xy[1]], [100, xy[1]], 50, sq, 'bad', sq, { c: '#5aa8f0' })];
  const FBL = (xy, sq) => [-1, 1].map(s => BQ([xy[0] + s * 110, -100], [xy[0] + s * 110, 100], 180, sq, 'bad', sq, { c: '#5aa8f0' }));
  const MID = { T1: [-55, -65], H1: [-55, -20], D1: [-55, 20], D4: [-55, 62], D3: [55, -65], T2: [55, -20], D2: [55, 20], H2: [55, 62] };
  const FAR = { T1: [-58, -66], H1: [-90, -20], D1: [-90, 20], D4: [-55, 75], H2: [58, -66], T2: [90, -20], D2: [90, 20], D3: [55, 75] };
  const CL5 = [315, 0, 45, 135, 225].map(a => P(a, 85));
  const M5 = (sq, gq) => CL5.map((p, i) => U(NM(MM, i + 1), p, { md: '검', sq, gq, out: 'fade', sub: 1, nl: 1, face: ANG(p, C0), r: 11 }));

  /* ================= 3단계: 오메가(최종형) ================= */
  const CAL = (n, sq, k = 'bad') => n === 1 ? ZC(C0, 30, sq, k, sq, { c: '#4a90d0' }) : DN(C0, 30 * (n - 1), Math.min(100, 30 * n), sq, k, sq, { c: '#4a90d0' });   // 속사식 파동포 네 고리
  const ARM = (angs, sq, gq, i0) => angs.map((a, i) => U(NM(i % 2 ? LA : RA, i0 + i), P(a, 72), { sq, gq, out: 'fade', nl: 1, sub: 1, face: ANG(P(a, 72), C0) }));
  const FISTC = (angs, sq) => angs.map(a => ZC(P(a, 72), 55, sq, 'bad', sq, { c: '#e0a030' }));
  const TRI = [0, 120, 240], INV = [60, 180, 300];
  const SNP = { T1: ['개인', PUR], H2: ['개인', PUR], D1: ['개인', PUR], D4: ['개인', PUR], H1: ['쉐어', ORA], D3: ['쉐어', ORA] };
  const W1 = { T1: [-92, -22], H2: [-27, 91], D1: [27, 91], D4: [92, -22], H1: [-66, -69], T2: [-75, -60], D3: [66, -69], D2: [75, -60] };
  const W1b = { T1: [-80, 22], H2: [-58, 60], D1: [58, 60], D4: [80, 22], H1: [-22, -78], T2: [-11, -84], D3: [22, -78], D2: [11, -84] };
  const W2 = { T1: [-92, 22], H2: [-66, 68], D1: [66, 68], D4: [92, 22], H1: [-23, -92], T2: [-11, -95], D3: [23, -92], D2: [11, -95] };
  const W2b = { T1: [-80, -20], H2: [-22, 81], D1: [22, 81], D4: [80, -20], H1: [-60, -60], T2: [-68, -51], D3: [60, -60], D2: [68, -51] };
  const SNZ = (pos, sq) => [...['T1', 'H2', 'D1', 'D4'].map(r => HIT(pos[r], 30, sq, { on: r, c: '#b070e0' })), ...['H1', 'D3'].map(r => HIT(pos[r], 30, sq, { on: r, c: '#f0c860' }))];
  /* 헬로 월드: A 광역 · B 분배 · C 잠재적 오류 · D 디버프 없음 (예시) · 왼 · 오른 */
  const HG = { A: ['H1', 'D1'], B: ['T1', 'D3'], C: ['T2', 'D2'], D: ['H2', 'D4'] };
  const HSP = { 광역: [-60, -62], 바깥: [-82, -28], 분배: [-30, 48], 사이: [-13, 48], 빨탑: [-47, -47], 파탑: [-47, 47], 먼줄: [-86, 28], 가까운줄: [-7, -72], 뒤: [-14, 78], 뒤끝: [-7, 76], 옆: [-62, -36] };
  const HP = o => Object.assign({}, ...Object.entries(o).map(([k, g]) => { const [x, y] = HSP[k], [l, r] = HG[g]; return { [l]: [x, y], [r]: [-x, y] }; }));
  const TWR = (sq, gq) => [[-47, -47, RED], [47, -47, RED], [-47, 47, BLU], [47, 47, BLU]].map(([x, y, c]) => ZC([x, y], 30, sq, 'buf', gq, { c, fall: 0 }));
  const HEX = (w, s, sq) => [...HG[w].map((r, i) => HIT([i ? 60 : -60, -62], 100, sq, { on: r, c: '#e8743a' })), ...HG[s].map((r, i) => HIT([i ? 30 : -30, 48], 25, sq, { on: r }))];
  const HTW = (red, blu, sq) => [...(red ? HG[red].map((r, i) => HIT([i ? 47 : -47, -47], 25, sq, { on: r, c: RED })) : []), ...HG[blu].map((r, i) => HIT([i ? 47 : -47, 47], 25, sq, { on: r, c: BLU }))];
  const HTE = (g, a, b, sq, gq, c) => TE(HG[g][0], HG[g][1], a, [-a[0], a[1]], sq, gq, c);
  const HMK = o => LM(Object.assign({}, ...Object.entries(o).map(([k, g]) => ({ [HG[g][0]]: k.split('|'), [HG[g][1]]: k.split('|') }))));
  const FO = { md: '최종', r: 14 };

  /* ================= 4단계: 블루 스크린 ================= */
  const S4 = { T1: [-58, -28], D3: [-66, 0], H1: [-59, 27], D1: [-47, 48], T2: [58, -28], D4: [66, 0], H2: [59, 27], D2: [47, 48] };
  const PUL = (o, k) => Object.fromEntries(Object.entries(o).map(([r, [x, y]]) => [r, [r1(x * k), r1(y * k)]]));
  const C4 = (left, right) => Object.fromEntries([[left, 200], [right, 160]].flatMap(([g, a]) => g.map((r, i) => { const p = P(a, i < 2 ? 66 : 79), q = P(a + 90, i % 2 ? 5.5 : -5.5); return [r, [r1(p[0] + q[0]), r1(p[1] + q[1])]]; })));
  const WV8 = sq => R8.map(r => HITL(C0, S4[r], 30, sq, { len: 100, c: CY })), WV8B = sq => R8.map(r => LINE(C0, ANG(C0, S4[r]), 100, 30, sq, 'bad', sq, { c: '#3a78e0' }));
  const SHL = (pos, a, b, sq) => [a, b].map(r => HITL(C0, pos[r], 30, sq, { len: 100 }));
  const Q1 = C4(['H1', 'T1', 'D3', 'D1'], ['H2', 'T2', 'D4', 'D2']), Q2 = C4(['T1', 'D2', 'D3', 'D1'], ['H1', 'T2', 'D4', 'H2']), Q3 = C4(['H2', 'T1', 'D3', 'H1'], ['D4', 'T2', 'D1', 'D2']);

  /* ================= 5단계: 뒤나미스 (델타 · 시그마 · 오메가) ================= */
  const HOME5 = { T1: [0, -30], T2: [24, -24], D1: [22, 12], D2: [-22, 12], H1: [-14, 40], H2: [14, 40], D3: [-42, 28], D4: [42, 28] };
  const GMM = (o = {}) => U(MM, C0, Object.assign({ md: '금빛', r: 13 }, o));
  const HW1 = (r, xy, sq) => HIT(xy, 40, sq, { on: r, c: '#f0b040' }), HW2 = (r, xy, sq) => HIT(xy, 20, sq, { on: r, c: '#e8743a' });
  /* 델타 */
  const DL0 = { H1: [-17, -62], D3: [17, -62], T1: [-42, -45], D1: [42, -45], H2: [-43, 46], D4: [43, 46], T2: [-43, 62], D2: [43, 62] };
  const FCOL = { H1: '노랑', T1: '노랑', D3: '파랑', D1: '파랑', H2: '파랑', T2: '파랑', D4: '노랑', D2: '노랑' };
  const DL5 = { D1: [-28, -48], H1: [-16, -48], D3: [16, -48], T1: [28, -48], T2: [-52, 49], D4: [-40, 49], H2: [40, 49], D2: [52, 49] };
  const DARMS = [[330, '파랑', 'H1'], [30, '주황', 'D3'], [90, '주황', 'H2'], [270, '주황', 'D4'], [210, '주황', 'T2'], [150, '파랑', 'D2']];
  const DB = { H1: [-23, -82], D3: [23, -82], H2: [85, -15], D4: [-79, 27], T2: [-32, 77], D2: [32, 77], D1: [-22, 0], T1: [22, 0] };
  const DBEAM = (off, sq, k, w = 40) => DARMS.map(([a, col, r]) => { const p = P(a, 108); return LINE(p, ANG(p, DB[r]) + off * (col === '주황' ? 1 : -1), 210, w, sq, k, sq, { c: col === '주황' ? '#f08a3a' : '#4aa8f0' }); });

  /* 시그마: 왼 · 오른 두 줄 → 파동포 6명 → 탑 */
  const SG0 = { T1: [-24, -84], H1: [-24, -65], D1: [-24, -46], D3: [-24, -27], T2: [24, -84], H2: [24, -65], D2: [24, -46], D4: [24, -27] };
  const SSH = { T1: ['○', RED], T2: ['○', RED], H1: ['✕', BLU], H2: ['✕', BLU], D1: ['△', GRN], D2: ['△', GRN], D3: ['□', PUR], D4: ['□', PUR] };
  const SA = { H1: 0, D2: 45, D4: 90, T2: 135, H2: 180, D1: 225, D3: 270, T1: 315 };
  const SFAR = Object.fromEntries(Object.entries(SA).map(([r, a]) => [r, P(a, 90)])), SMID = Object.fromEntries(Object.entries(SA).map(([r, a]) => [r, P(a, r === 'T2' || r === 'D1' ? 62 : 50)]));
  const SRED = ['H1', 'H2', 'D3', 'D4', 'D1', 'T2'];
  const ST = (pos, sq, gq, c) => [['T1', 'T2', RED], ['H1', 'H2', BLU], ['D1', 'D2', GRN], ['D3', 'D4', PUR]].map(([a, b, k]) => TE(a, b, pos[a], pos[b], sq, gq || sq, c || k));
  const SWV = sq => SRED.map(r => HITC(C0, SA[r], 60, 100, sq, { c: '#e8743a' }));
  const SARM = (sq, gq) => [U(LA, [-32, 34], { sq, gq, out: 'fade', r: 7 }), U(RA, [32, 34], { sq, gq, out: 'fade', r: 7 })];
  const SBM = (pos, sq) => [[[32, 34], 'T1'], [[-32, 34], 'D2']].map(([p, r]) => HITL(p, pos[r], 30, sq, { len: 215, c: CY }));
  /* 탑 자리로 날리기: 가운데 모임 자리(거리 18 = 3.6m) + 같은 방향으로 65(13m) */
  const TW5 = [[314, ['H1', 'D2']], [46, ['T2', 'D4']], [270, ['D3']], [90, ['H2']], [180, ['D1', 'T1']]], TW6 = [[338, ['H1']], [22, ['D4']], [291, ['D3', 'D2']], [69, ['H2', 'T2']], [203, ['D1']], [157, ['T1']]];
  const TWG = (tw, d) => Object.fromEntries(tw.flatMap(([a, l]) => l.map((r, i) => { const p = P(a, d), q = P(a + 90, l.length > 1 ? (i ? 6 : -6) : 0); return [r, [r1(p[0] + q[0]), r1(p[1] + q[1])]]; })));
  const TWZ = (tw, sq, gq) => tw.map(([a]) => ZC(P(a, 78), 15, sq, 'buf', gq, { c: YEL, fall: 0 }));
  const TWK = tw => tw.map(([a, l]) => KB(l, a, 65));
  const LAS = (a, sq, k = 'bad') => BQ(P(a, 100), P(a + 180, 100), 60, sq, k, sq, { c: '#4a90e0' });
  const TURN = (s, a, b) => [0, 180].flatMap(o => Array.from({ length: b - a + 1 }, (_, i) => ({ z: 'arrow', a: P(o + s * 14, 40), b: P(o + s * 62, 40), w: 14, k: 'warn', c: s > 0 ? '#f08a3a' : '#4aa8f0', sq: a + i, gq: a + i })));

  /* 오메가: 확산 파동포(마주 보는 120° 둘) */
  const DIF = (a, sq) => [CQ(C0, a, 120, 100, sq, 'bad', sq, { c: '#4a90e0' }), CQ(C0, a + 180, 120, 100, sq, 'bad', sq, { c: '#4a90e0' })];
  const DGX = (p, sq) => [45, 135].map(a => BQ(P(a, 220, p), P(a + 180, 220, p), 50, sq, 'bad', sq, { c: '#5aa8f0' }));   // 대각선에 선 F의 십자
  const OM1 = { T1: [70, -36], T2: [82, -36], H1: [59, -24], H2: [59, -12], D1: [70, -24], D2: [82, -24], D3: [70, -12], D4: [82, -12] };
  const OM2 = { D3: [2, -47], H2: [0, -58], H1: [12, -58], D1: [6, -69], D4: [17.5, -69], T1: [23, -81], D2: [29, -70], T2: [35, -81] };

  /* ================= 6단계: 알파 오메가 ================= */
  const HOME6 = { T1: [0, -28], T2: [74, -44], D1: [-20, 18], D2: [20, 18], H1: [-12, 40], H2: [12, 40], D3: [-36, 34], D4: [36, 34] };
  const AOU = (o = {}) => U(AO, C0, Object.assign({ face: 0, r: 14 }, o));
  /* 세계의 화살: 가운데에서 a~b m 떨어진 격자 줄(가로 · 세로 양쪽) */
  const AR = (a, b, sq, o = {}) => (a ? [-(a + b) / 2, (a + b) / 2] : [0]).flatMap(m => { const w = M(a ? b - a : 2 * b), x = M(m); return [BQ([x, -100], [x, 100], w, sq, 'bad', sq, Object.assign({ c: '#f0803a' }, o)), BQ([-100, x], [100, x], w, sq, 'bad', sq, Object.assign({ c: '#f0803a' }, o))]; });
  const P6 = (c, s = 11) => { const o = [[-1, -0.5], [0, -0.5], [1, -0.5], [-1, 0.5], [0, 0.5], [1, 0.5]]; return Object.fromEntries(['D1', 'D2', 'H1', 'D3', 'D4', 'H2'].map((r, i) => [r, [r1(c[0] + o[i][0] * s), r1(c[1] + o[i][1] * s)]])); };
  const PT = (a, b, c) => Object.assign({ T1: a, T2: b }, P6(c));
  /* 파동포: 리미터 해제 — 원 넷이 바깥에서 가운데를 지나 반대편으로 8m 씩, 발밑 원 여섯 번 */
  const EX = (a, k, sq) => [0, 1, 2, 3].flatMap(i => { const n = k - i; if (n < 0 || n > 5) return []; const d = 100 - 40 * n; return [ZC(P(a[i], d), 40, sq, 'bad', sq, { c: i ? '#f0803a' : '#e0503a' })]; });
  const EA = [45, 90, 135, 180], EB = [0, -45, -90, -135];
  const G8 = (c, s = 11.5) => Object.fromEntries(R8.map((r, i) => { const q = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]][i]; return [r, [r1(c[0] + q[0] * s), r1(c[1] + q[1] * s)]]; }));
  const EP = [[0, 0], [-16, -48], [34, -73], [70, -37], [78, 10], [56, 56]], EM = p => { const d = Math.hypot(p[0], p[1]); return d ? P(45 - ANG(C0, p), d) : [0, 0]; }, EQ = EP.map(EM); EQ[1] = [50, -28]; EQ[4] = [-58, -54];
  const PUD = (p, sq) => ZC(p, 30, sq, 'bad', sq, { c: '#f0c040' });
  const RING6 = ROUND(C0, 20, ['T1', 'D4', 'H2', 'D2', 'T2', 'D1', 'H1', 'D3']);
  const S8 = d => Object.fromEntries([['T1', 0], ['D4', 45], ['H2', 90], ['D2', 135], ['T2', 180], ['D1', 225], ['H1', 270], ['D3', 315]].map(([r, a]) => [r, P(a, d)]));
  const W8 = (rs, sq) => rs.map(r => HITC2(S8(42)[r], sq)), HITC2 = (p, sq) => HITL(C0, p, 40, sq, { len: 100, c: CY });
  const STK = { T1: [-7, 24], T2: [7, 24], D1: [-8, 44], D2: [8, 44], H1: [-8, 56], H2: [8, 56], D3: [-8, 68], D4: [8, 68] };
  const CMT = (o = {}) => [45, 90, 135, 225, 270, 315].map((a, i) => U(NM(CT, i), P(a, 82), Object.assign({ face: a + 180, r: 8 }, o)));
  const MTT = (o = {}) => [U(MT, [0, -72], Object.assign({ face: 180, r: 11 }, o)), U(MT + '#2', [0, 72], Object.assign({ face: 0, r: 11 }, o))];
  const MS8 = Object.fromEntries([['D3', 0], ['D4', 45], ['H2', 90], ['D2', 135], ['T2', 180], ['D1', 225], ['H1', 270], ['T1', 315]].map(([r, a]) => [r, P(a, 54)])), MR6 = Object.fromEntries(Object.entries(MS8).map(([r, p]) => [r, P(ANG(C0, p), 20)]));
  const RC = Object.fromEntries([['T1', 315], ['D1', 0], ['T2', 45], ['H2', 90], ['D4', 135], ['D3', 180], ['H1', 225], ['D2', 270]].map(([r, a]) => [r, P(a, 20)]));
  const END1 = PT([-20, -26], [30, -32], [36, 36]), END8 = { D3: [0, -88], D1: [-90, 0], T2: [90, 0], D2: [12, 66], H1: [0, 78], T1: [-12, 66], D4: [7, 53], H2: [-7, 53] };
  const LBZ = (sq, c) => ZC(C0, 97, sq, 'safe', sq, { c, fall: 0 });   // 리미트 브레이크가 파티를 덮는 빛

  const AUDIT = '절 오메가 검증전 새로 씀(효월 절 · 페이즈 8개 · 카드 47장). 이름은 한섭 게임 데이터 번호로 맞춤: 콘텐츠 908 · 오메가(BNpcName 7633~7640 · 7695) · 로켓 주먹(7696~7698) · 알파 오메가(12256) · 오메가 M/F(12257 · 12258) · 세계의 메테오(12259) · 세계의 혜성(12260) · 기술 7AF8~7BB6 · 7DDF · 7E6A~7E76 · 7F2F · 7F72~7F76 · 7FBB · 8014 · 8015 · 8110 · 8111 · 81AC · 81AD. 범위는 같은 표의 CastType · EffectRange · XAxisModifier 값. '
    + '처리 방식: 한국 공대 공략 시트의 글과 자리 그림을 기준으로 함 → 1~3단계 우선순위 줄서기, 2단계 쉐어는 정해진 자리에 남아 경감으로 버티는 방식, 델타는 1단계 모습을 12시로, 시그마 탑은 파동포를 맞은 징으로 정하는 방식(시트에 「공팟 주 사용」), 시그마 헬로 월드도 시트에 「공팟」으로 적힌 자리, 6단계 파동포는 징 기준 산개(시트에 「공팟 주 사용」). 롤 배치 · 번호 · 표식 · 헬로 월드 대상과 탑 배치는 모두 예시. '
    + '근거가 약하거나 그림용으로 정한 것: ① 1단계 화염방사는 6초마다 도는데 카드에서는 한 장면에 90°로 줄여 그림 ② 쾌검난무 · 확산 파동포 P의 부채꼴 각도 90°는 시트 그림에서 잰 값(게임 데이터에 각도 없음 · 확산 파동포 P는 120°로 보는 자료도 있어 여섯 명 자리는 120° 밖에 둠) ③ 선회식 파동포 210°, 확산 파동포 120°, 파동포 60°는 영문 위키 · 예고 장판 번호 기준 ④ 방출 넉백 거리 13m는 공개 전투 보조 모듈의 값(게임 데이터에는 숫자가 없음) ⑤ 후면 레이저가 도는 각도와 시간은 그림용으로 끊어 그림 ⑥ 리미터 해제의 원 넷이 나오는 간격 · 한 번에 나아가는 거리(8m)는 시트 그림의 길에 맞춘 것 ⑦ 세계의 혜성 여섯의 정확한 자리는 못 찾음(「보스 둘레에 원으로」만 확인) · 큰 메테오 둘은 남북으로 확인 ⑧ 세계의 메테오 표적 셋은 거리로 줄어드는 피해라 안전 거리 숫자가 없음(그림의 9m는 표시용) ⑨ 7DDF는 한섭 표에 이름이 없음 → 「이름 없는 평타」로 적음(시트에는 「돌풍」) ⑩ 2단계 원거리일 때 2조 순서는 글 자료(□ ✕ △ ○)를 따름(시트 그림은 순서가 다름) ⑪ 연계 프로그램[파티]의 첫 공격에서 M · F 분신 둘 말고 더 나오는 것이 있는지 자료마다 그림이 달라 답이 되는 한 쌍만 그림 ⑫ 영상 자막은 확인하지 못함. '
    + '전투 기록 없음 → 다시보기 모양표만 카드와 맞춤. 첫 기록이 들어오면 방출 거리 · 후면 레이저 각도 · 쾌검난무 각도 · 혜성 자리 · 리미터 해제 간격을 재서 고칠 것. '
    + '외생기 시각표(EV): 공개 타임라인(cactbot)의 페이즈별 시각에서 2단계 78.3 · 3단계 131.3 · 4단계 148 · 5단계 183.6 · 6단계 284초를 빼 한 줄로 이어진 시각으로 바꿈. 빼는 값은 한국 공대 시트 「외생기 시트」의 이어진 시각(2단계 등장 2:04 · 3단계 4:28 · 4단계 7:32 · 5단계 첫 태양 광선 9:00 · 마지막 매직 넘버 18:19)에 맞춤. 5단계 뒷부분과 6단계 앞부분은 시트와 최대 8초 차이가 있어 타임라인을 따름. 종류는 같은 시트의 피해량 · 영문 위키 설명 기준. 메테오: 오메가는 쉐어(에너지 투사)와 함께 맞는 처리라 「아주 센 전체」로, 감지식 파동포 · 시그마 파동포 · 6단계 파동포 · 세계의 메테오(개인)는 여덟 명이 저마다 맞는 공격이라 「전체」로 넣음. 피해가 작거나 일부만 맞는 것(블래스터 · 방패 연격 S · 헬로 월드 폭발 · 이름 없는 평타 등)은 뺌.';

  H.add({
    key: 'top', raid: '절 오메가 검증전', en: ['the omega protocol (ultimate)', 'the omega protocol'], names: ['절 오메가 검증전', '절 오메가'], lv: 90, BC,
    ov: { title: '한눈에 보는 절 오메가', one: '오메가 → 오메가 M · F → 최종형 오메가 → 뒤나미스로 강해진 오메가 → 알파 오메가를 쉬지 않고 이어 잡는 레벨 90 절 토벌전',
      lines: ['**1단계** = 1~4번 번호를 받아 탑 · 줄 · 미사일을 차례로 처리', '**2단계** = M과 F의 무기 모양을 읽고, 같은 도형끼리 거리를 맞춰 피하기', '**3 · 4단계** = 헬로 월드 네 바퀴(광역 → 먼 줄 → 분배 → 가까운 줄) → 파동포 세 번', '**5단계** = 델타 · 시그마 · 오메가 세 대형 동안 여덟 명 모두 「뒤나미스 고양」 3중첩 모으기', '**6단계** = 모두가 리미트 브레이크를 한 번씩 써서 버티고 처치'],
      wipe: '빈 탑 · 줄을 동시에 끊음 · 헬로 월드 대상이 쓰러짐 · 5단계 끝에 「뒤나미스 고양」 3중첩이 안 됨',
      text: '여섯 단계를 이어 싸우는 절 토벌전(제한 시간 120분). 한 사람이 쓰러지면 다음 기믹의 자리가 비어 대부분 전멸로 이어지므로, 딜보다 정해진 자리와 순서가 먼저. 자리와 역할은 한국 공대에서 많이 쓰는 방식(1~3단계 우선순위 줄서기, 델타는 1단계 모습 오메가를 12시로 두는 방식, 시그마 탑은 파동포를 받은 징으로 정하는 방식, 6단계 파동포는 징 기준 산개)을 기준으로 적음.',
      flow: [['1단계', '순환 프로그램', '전지전능 · 파동포 P', '#6a7486'], ['2단계', '파티 연계', '리미트 연계', '#8a5aa0'], ['3단계', '헬로 월드', '감지식 파동포', '#3a7ab0'], ['4단계', '파동포 세 번', '블루 스크린', '#2a5a9a'], ['5단계', '델타 · 시그마', '오메가', '#b0883a'], ['6단계', '세계의 화살 · 강하', '메테오 · 매직 넘버', '#c8a030']] },
    PH: CUT(CLP(chain([
      { id: 'top1', name: '준비 · 추천 징 · 1단계 오메가', color: '#6a7486',
        wake: '네 다리 전투 기계 모습의 오메가. 여덟 명이 1번부터 4번까지 둘씩 번호를 받아 자기 차례를 처리하는 기믹 두 개(순환 프로그램 · 전지전능)가 전부임. 번호가 같은 두 사람은 미리 정한 우선순위로 자리를 나눔.',
        cards: [
          { h: '준비 · 추천 징 → 순환 프로그램 = 1~4번이 두 명씩 → 탑은 1 · 2 · 3 · 4번 순서, 줄은 3 · 4 · 1 · 2번 순서로 맡음', en: 'Waymarks · Program Loop · Blaster', cast: '순환 프로그램',
            d: [...MARKS, U(OM, C0), TE(OM, 'T2', C0, [32, 58], 4, 4, RED), TE(OM, 'D3', C0, [-36, 64], 4, 4, RED), TE(OM, 'H1', C0, [-9, 27], 5, 5, RED), TE(OM, 'D2', C0, [9, 27], 5, 5, RED), TOW([-15, -62], 5), TOW([-60, 15], 5)],
            cap: '둥근 발판 · 가장자리는 닿으면 쓰러지는 벽 · 추천 징 = A 북 · 1 북동 · B 동 · 2 남동 · C 남 · 3 남서 · D 서 · 4 북서, 모두 가운데에서 12m · 순환 프로그램 = 모두에게 번호와 「순환 프로그램」 디버프 → 시간이 끝나기 전에 탑에 들어가야 풀림(못 풀면 조종 불가) · 블래스터 줄 둘은 처음에 아무에게나 이어지고, 다른 사람이 지나가며 가로챌 수 있음 · 그림의 번호는 예시(1번 T1 · D4, 2번 D1 · H2, 3번 H1 · D2, 4번 T2 · D3)',
            start: HOME1,
            steps: [
              '[추천 징] A~D 북동남서 · 1~4 대각선, 가운데에서 12m: 같은 번호 둘의 우선순위는 H1 → T1 → T2 → D1 → D2 → D3 → D4 → H2.',
              '[순환 프로그램] 여덟 명에게 1~4번이 두 명씩: 자기 번호와 짝을 먼저 확인.',
              '[모이기] C징 앞에 모두 모임: 줄을 먼저 가져갈 3번 H1 · D2만 오메가 쪽 안쪽에 섬.',
              '[블래스터] 오메가에게서 줄 둘이 아무에게나 이어짐(예시 T2 · D3): 이어진 사람은 그대로 멈춰 있음.',
              '[기억 오염 제거 S] 탑 둘이 나타나는 동시에 3번 H1 · D2가 줄을 가로챔: 우선순위가 높은 사람이 A징부터 시계 방향으로 첫 자리.'
            ],
            seq: [
              { s: '징', tg: TGT(OM), face: 'T1', mk: [] },
              Object.assign({ s: '번호', cast: '순환 프로그램', by: OM, face: 'T1' }, NUM(N1)),
              { s: 'C징 앞', mv: { H1: [-9, 27], D2: [9, 27], T1: [-14, 50], D4: [13, 70], D1: [-32, 46], H2: [-13, 70], T2: [32, 58], D3: [-36, 64] }, face: 180, mk: ['H1', 'D2'], mkc: GRN },
              { s: '줄 둘', cast: '블래스터', by: OM, face: 180, mk: ['T2', 'D3'], mkc: RED },
              { s: '가로채기', mv: { H1: [-15, 38], D2: [18, 38] }, face: 180, mk: ['H1', 'D2'], mkc: GRN }
            ],
            roles: R0({ T1: ['1번(예시)', '우선순위 2'], T2: ['4번(예시)', '우선순위 3'], H1: ['3번(예시)', '우선순위 1'], H2: ['2번(예시)', '우선순위 8'], D1: ['2번(예시)', '우선순위 4'], D2: ['3번(예시)', '우선순위 5'], D3: ['4번(예시)', '우선순위 6'], D4: ['1번(예시)', '우선순위 7'] }),
            fx: [['d', '순환 프로그램', '여덟 명', '', '탑에 들어가야 풀림 · 못 풀면 조종 불가']],
            sw: { 2: '줄 담당이 안쪽에 있어야 줄이 누구에게 이어지든 가장 먼저 지나가며 가로챌 수 있음.' },
            kp: ['탑 1 · 2 · 3 · 4', '줄 3 · 4 · 1 · 2'] },

          { h: '첫째 = 1번 탑 + 3번 줄 → 둘째 = 2번 탑 + 4번 줄 · 블래스터는 반지름 15m → 탑 반대편 끝으로 가져감', en: 'Storage Violation 1 · 2 · Blaster 1 · 2', cast: '블래스터',
            d: [...MARKS, U(OM, C0), TOW([-15, -62], 1, 2), TOW([-60, 15], 1, 2), TE(OM, 'H1', C0, [82, 0], 1, 2, RED), TE(OM, 'D2', C0, [0, 82], 1, 2, RED), BLA('H1', [82, 0], 2), BLA('D2', [0, 82], 2),
              TOW([58, 15], 3, 4), TOW([-58, -15], 3, 4), TE(OM, 'D3', C0, [0, 73], 3, 4, RED), TE(OM, 'T2', C0, [0, -73], 3, 4, RED), BLA('T2', [0, -73], 4), BLA('D3', [0, 73], 4)],
            cap: '탑은 A · B · C · D징의 양옆 여덟 자리 가운데 둘(서로 90° 넘게 떨어짐) · 탑과 블래스터가 함께 터지고, 둘 다 「파멸의 각인」을 남겨 이어서 다른 공격을 맞으면 쓰러짐 · 블래스터를 맞으면 최대 HP가 99% 줄었다가 약 10초 뒤 돌아옴 → 다음 탑에 들어가기 전에 채워 줘야 함 · 아무것도 맡지 않은 사람은 두 블래스터가 닿지 않는 탑 옆에 섬',
            start: { H1: [-15, 38], D2: [18, 38], T1: [-14, 50], D4: [13, 70], D1: [-32, 46], H2: [-13, 70], T2: [32, 58], D3: [-36, 64] },
            steps: [
              '[기억 오염 제거 S] 첫째 탑: 1번 T1 · D4가 하나씩 들어감 · 3번 H1 · D2는 줄을 탑 없는 쪽 끝으로 · 나머지는 두 탑 사이.',
              '[블래스터] H1 · D2 둘레 15m가 터짐: 나머지는 북서쪽 탑 옆이라 닿지 않음 · 둘은 최대 HP가 크게 줄어듦.',
              '[기억 오염 제거 S] 둘째 탑: 2번 D1 · H2가 들어감 · 4번 T2 · D3이 줄을 이어받아 북쪽과 남쪽 끝으로.',
              '[블래스터] T2 · D3 둘레 15m가 터짐: 나머지 넷은 두 탑 옆 동 · 서쪽에서 기다림.'
            ],
            seq: [
              { s: '1번 탑', mv: { T1: [[-30, -10], [-15, -62]], D4: [[-20, 50], [-60, 15]], H1: [[30, 28], [82, 0]], D2: [0, 82], D1: [[-34, 14], [-42, -30]], H2: [[-44, 30], [-34, -44]], T2: [[-28, 26], [-20, -12]], D3: [[-40, 20], [-13, -24]] }, dur: 2.4, face: 180, mk: { T1: 1, D4: 1, H1: 3, D2: 3 }, mkc: { T1: RED, D4: RED, H1: GRN, D2: GRN } },
              { s: '동시에 터짐', cast: '블래스터', by: OM, face: 180, mk: ['H1', 'D2'], mkc: GRN },
              { s: '2번 탑', mv: { D1: [[-10, -30], [30, -20], [58, 15]], H2: [-58, -15], T2: [0, -73], D3: [[-26, 10], [0, 73]], T1: [[-40, -30], [-62, 16]], D4: [-80, 4], H1: [62, -16], D2: [[40, 50], [80, -4]] }, dur: 2.6, face: 180, mk: { D1: 2, H2: 2, T2: 4, D3: 4 }, mkc: { D1: BLU, H2: BLU, T2: PUR, D3: PUR } },
              { s: '동시에 터짐', cast: '블래스터', by: OM, face: 180, mk: ['T2', 'D3'], mkc: PUR }
            ],
            roles: R0({ T1: ['첫째 탑', ''], D4: ['첫째 탑', ''], D1: ['둘째 탑', ''], H2: ['둘째 탑', ''], H1: ['첫째 줄', ''], D2: ['첫째 줄', ''], T2: ['둘째 줄', ''], D3: ['둘째 줄', ''] }),
            fx: [['d', '파멸의 각인', '탑 · 블래스터를 맞은 사람', '', '남은 동안 또 맞으면 쓰러짐'], ['d', '최대 HP 감소', '블래스터를 맞은 사람', '', '약 10초 뒤 돌아오면 바로 치유']],
            sw: { 0: '블래스터가 15m로 커서, 탑이 없는 쪽 끝까지 가지 않으면 탑에 들어간 사람까지 함께 맞음.' },
            kp: ['탑 없는 쪽 끝으로', '남은 넷 = 탑 옆'] },

          { h: '셋째 = 3번 탑 + 1번 줄 → 넷째 = 4번 탑 + 2번 줄 · 앞에서 블래스터를 맞은 3 · 4번은 탑에 들어가기 전에 HP를 채움', en: 'Storage Violation 3 · 4 · Blaster 3 · 4', cast: '블래스터',
            d: [...MARKS, U(OM, C0), TOW([15, -62], 1, 2), TOW([-15, 62], 1, 2), TE(OM, 'T1', C0, [-82, 0], 1, 2, RED), TE(OM, 'D4', C0, [82, 0], 1, 2, RED), BLA('T1', [-82, 0], 2), BLA('D4', [82, 0], 2),
              TOW([58, -15], 3, 4), TOW([15, 62], 3, 4), TE(OM, 'D1', C0, [0, -82], 3, 4, RED), TE(OM, 'H2', C0, [-82, 0], 3, 4, RED), BLA('D1', [0, -82], 4), BLA('H2', [-82, 0], 4)],
            cap: '3번과 4번은 블래스터로 최대 HP가 줄었다가 막 돌아온 상태 → 힐러가 탑에 들어가기 전에 먼저 채움 · 탑 자리는 매번 무작위(그림은 예시) · 탑에 아무도 없으면 「기억 오염 폭발」로 전멸 · 넷째까지 끝나면 모두 가운데로 모여 회복하고 전지전능을 준비',
            start: { T1: [-62, 16], T2: [0, -73], H1: [62, -16], H2: [-58, -15], D1: [58, 15], D2: [80, -4], D3: [0, 73], D4: [-80, 4] },
            steps: [
              '[기억 오염 제거 S] 셋째 탑: 3번 H1 · D2가 들어가기 전에 HP부터 채움 · 1번 T1 · D4가 줄을 이어받아 서쪽과 동쪽 끝으로.',
              '[블래스터] T1 · D4 둘레 15m가 터짐: 나머지는 북쪽 · 남쪽 탑 안쪽에서 기다림.',
              '[기억 오염 제거 S] 넷째 탑: 4번 T2 · D3이 들어감 · 2번 D1 · H2가 마지막 줄을 북쪽과 서쪽 끝으로.',
              '[블래스터] D1 · H2 둘레 15m가 터짐: 나머지 넷은 두 탑 사이인 남동쪽.',
              '[모이기] 네 번이 모두 끝남: 가운데로 돌아와 H1 · H2가 모두의 HP를 가득 채움.'
            ],
            seq: [
              { s: '3번 탑', mv: { H1: [15, -62], D2: [[60, 50], [-15, 62]], T1: [-82, 0], D4: [[-60, -40], [0, -34], [60, -30], [82, 0]], T2: [-13, -44], D1: [[34, 6], [8, -28]], D3: [12, 42], H2: [[-34, 16], [-7, 28]] }, dur: 2.6, face: 180, mk: { H1: 3, D2: 3, T1: 1, D4: 1 }, mkc: { H1: GRN, D2: GRN, T1: RED, D4: RED } },
              { s: '동시에 터짐', cast: '블래스터', by: OM, face: 180, mk: ['T1', 'D4'], mkc: RED },
              { s: '4번 탑', mv: { T2: [[20, -30], [58, -15]], D3: [15, 62], D1: [0, -82], H2: [[-34, 14], [-82, 0]], T1: [[-40, 30], [-6, 30], [14, 30]], D4: [38, 14], H1: [[34, -30], [28, 6]], D2: [[-6, 40], [30, 28]] }, dur: 2.6, face: 180, mk: { T2: 4, D3: 4, D1: 2, H2: 2 }, mkc: { T2: PUR, D3: PUR, D1: BLU, H2: BLU } },
              { s: '동시에 터짐', cast: '블래스터', by: OM, face: 180, mk: ['D1', 'H2'], mkc: BLU },
              { s: '회복', mv: Object.assign({}, HOME1, { H2: [[-40, 40], [13, 42]], D1: [[-30, -30], [-24, 12]], T1: [[30, 0], [0, -30]], D3: [[-10, 56], [-42, 28]] }), dur: 2.4, face: 180, tg: TGT(OM), mk: [] }
            ],
            roles: R0({ T1: ['셋째 줄', ''], D4: ['셋째 줄', ''], D1: ['넷째 줄', ''], H2: ['넷째 줄', '회복'], H1: ['셋째 탑', '회복'], D2: ['셋째 탑', ''], T2: ['넷째 탑', ''], D3: ['넷째 탑', ''] }),
            sw: { 0: '최대 HP만 돌아오고 현재 HP는 낮은 채라, 그대로 탑에 들어가면 피해를 버티지 못함.' },
            kp: ['3 · 4번 먼저 치유', '빈 탑 = 전멸'] },

          { h: '전지전능 = 번호를 새로 받고 네 명씩 두 무리 → 화염방사(마주 보는 60° 부채꼴 둘)가 도는 방향을 따라감 → 1번은 미리 앞으로', en: 'Pantokrator · Flamethrower · Ballistic Impact', cast: '전지전능',
            d: [...MARKS, U(OM, C0), ...FLM(30, 3), ...FLM(60, 4), ...FLM(90, 5), ...['T1', 'D1', 'H1', 'T2'].map((r, i) => ZC(G3(300, ['D1', 'H1', 'T2'])[r] || [0, -80], 25, 5, 'bad', 5, { c: '#e06a3a' })).slice(1), ...['H2', 'D4', 'D2'].map(r => ZC(G3(120, ['H2', 'D4', 'D2'])[r], 25, 5, 'bad', 5, { c: '#e06a3a' }))],
            cap: '전지전능 = 1~4번을 다시 두 명씩 받음 · 번호마다 「유도 미사일 P」(5m 원 · 혼자)와 「고출력 파동포 P」(3명이 나눠 맞는 직선)가 함께 걸림 → 네 번호가 하나씩 든 두 무리로 나뉨: 우선순위가 높은 쪽이 북서, 낮은 쪽이 남동 · 화염방사 = 마주 보는 부채꼴 둘이 30°씩 시계 또는 반시계 방향으로 돎(그림은 시계 방향 예시) · 미사일 착탄 P = 여덟 명 발밑에 5m 원이 계속 깔림 → 무리는 한 점에 모여 함께 움직임',
            start: HOME1,
            steps: [
              '[전지전능] 번호를 새로 받음(예시 1번 T1 · D3 / 2번 D1 · H2 / 3번 H1 · D4 / 4번 T2 · D2): 탱커가 한 번 더 북쪽을 보게 잡음.',
              '[자리] 우선순위가 높은 T1 · D1 · H1 · T2는 북서, 낮은 D3 · H2 · D4 · D2는 남동: 1번 둘은 오메가 쪽 안쪽.',
              '[화염방사] 마주 보는 60° 부채꼴 둘: 두 무리는 부채꼴 사이에 서서 도는 방향을 기다림.',
              '[화염방사] 시계 방향으로 돌기 시작(예시): 1번 T1 · D3이 도는 쪽 앞으로 먼저 나감.',
              '[미사일 착탄 P] 발밑마다 5m 원: 원이 깔린 것을 보고 두 무리가 뭉친 채 도는 방향으로 이동.'
            ],
            seq: [
              Object.assign({ s: '새 번호', cast: '전지전능', by: OM, face: 0 }, NUM(N2)),
              { s: '북서 · 남동', mv: Object.assign({ T1: P(300, 30), D3: P(120, 30) }, G3(300, ['D1', 'H1', 'T2']), G3(120, ['H2', 'D4', 'D2'])), dur: 2.2, face: 0, mk: { T1: 1, D3: 1 }, mkc: RED },
              { s: '60° 둘', cast: '화염방사', by: OM, face: 0, mk: [] },
              { s: '1번이 앞으로', cast: '화염방사', by: OM, mv: { T1: P(0, 80), D3: P(180, 80) }, face: 0, mk: { T1: 1, D3: 1 }, mkc: RED },
              { s: '발밑 원', cast: '미사일 착탄 P', by: OM, mv: Object.assign({ T1: P(30, 80), D3: P(210, 80) }, GO(300, 350, 56, G3(350, ['D1', 'H1', 'T2'])), GO(120, 170, 56, G3(170, ['H2', 'D4', 'D2']))), dur: 2, face: 0, mk: [] }
            ],
            roles: R0({ T1: ['1번(예시)', '북서 무리'], D1: ['2번(예시)', '북서 무리'], H1: ['3번(예시)', '북서 무리'], T2: ['4번(예시)', '북서 무리'], D3: ['1번(예시)', '남동 무리'], H2: ['2번(예시)', '남동 무리'], D4: ['3번(예시)', '남동 무리'], D2: ['4번(예시)', '남동 무리'] }),
            fx: [['d', '유도 미사일 P 표적', '여덟 명', '', '시간이 끝나면 둘레 5m 폭발 → 혼자'], ['d', '고출력 파동포 P 표적', '여덟 명', '', '시간이 끝나면 직선 → 3명이 함께']],
            sw: { 4: '한 사람이라도 떨어져 있으면 그 발밑에 깔린 원이 무리가 갈 길을 막음.' },
            kp: ['높은 쪽 북서 · 낮은 쪽 남동', '1번 먼저 앞으로'] },

          { h: '유도 미사일 P · 고출력 파동포 P 네 번 = 자기 번호면 앞으로 나가 혼자, 나머지 셋은 부채꼴 뒤를 따라가며 나눠 맞음', en: 'Guided Missile Kyrios · Condensed Wave Cannon Kyrios', cast: '고출력 파동포 P',
            d: [...MARKS, U(OM, C0), ...[[120, 30, 70, 'T1', 'D3'], [210, 120, 160, 'D1', 'H2'], [300, 210, 250, 'H1', 'D4'], [30, 300, 340, 'T2', 'D2']].flatMap(([c, a, m, x, y], i) => [...FLM(c, i + 1), HITL(C0, a, 30, i + 1, { len: 100 }), HITL(C0, a + 180, 30, i + 1, { len: 100 }), HIT(P(m, 80), 25, i + 1, { on: x, c: RED }), HIT(P(m + 180, 80), 25, i + 1, { on: y, c: RED }), ZC(P(i ? a - 90 : a - 40, 56), 25, i + 1, 'bad', i + 1, { c: '#e06a3a' }), ZC(P(i ? a + 90 : a + 140, 56), 25, i + 1, 'bad', i + 1, { c: '#e06a3a' })])],
            cap: '6초마다 한 번호씩 네 번 · 자기 번호 차례 = 무리에서 앞(도는 방향)으로 나가 바깥쪽 끝에서 5m 원을 혼자 맞음 → 함께 맞은 사람은 멀리 날아가 쓰러짐 · 무리에 남은 셋 = 부채꼴이 막 지나간 자리에 모여 직선 공격을 나눠 맞음 · 둘 다 받는 마법 피해를 잠깐 늘리므로 겹치면 안 됨 · 나갈 때는 안쪽으로, 돌아올 때는 바깥쪽으로 돌아 합류 · 광역 경감과 치유를 네 번에 고르게 나눔',
            start: Object.assign({ T1: P(30, 80), D3: P(210, 80) }, G3(350, ['D1', 'H1', 'T2']), G3(170, ['H2', 'D4', 'D2'])),
            steps: [
              '[유도 미사일 P] 1번 T1 · D3은 앞쪽 끝에서 혼자: 나머지 셋씩은 부채꼴 뒤에서 직선을 나눠 맞음.',
              '[유도 미사일 P] 2번 D1 · H2 차례: 앞으로 나감 · T1 · D3은 바깥으로 돌아 무리에 합류.',
              '[유도 미사일 P] 3번 H1 · D4 차례: 앞으로 나감 · D1 · H2가 무리에 합류.',
              '[유도 미사일 P] 4번 T2 · D2 차례: 앞으로 나감 · H1 · D4가 무리에 합류 → 화염방사도 함께 끝남.'
            ],
            seq: [
              { s: '첫째', cast: '고출력 파동포 P', by: OM, mv: Object.assign(GO(350, 390, 56, G3(30, ['D1', 'H1', 'T2'])), GO(170, 210, 56, G3(210, ['H2', 'D4', 'D2'])), { T1: P(70, 80), D3: P(250, 80) }), dur: 2.4, face: 0, mk: { T1: 1, D3: 1 }, mkc: RED },
              { s: '둘째', cast: '고출력 파동포 P', by: OM, mv: Object.assign(GO(30, 120, 56, G3(120, ['T1', 'H1', 'T2'])), GO(210, 300, 56, G3(300, ['D3', 'D4', 'D2'])), GO(30, 160, 62, { D1: P(160, 80) }), GO(210, 340, 62, { H2: P(340, 80) }), { T1: [P(100, 78), G3(120, ['T1', 'H1', 'T2']).T1], D3: [P(280, 78), G3(300, ['D3', 'D4', 'D2']).D3] }), dur: 2.6, face: 0, mk: { D1: 2, H2: 2 }, mkc: BLU },
              { s: '셋째', cast: '고출력 파동포 P', by: OM, mv: Object.assign(GO(120, 210, 56, G3(210, ['T1', 'D1', 'T2'])), GO(300, 390, 56, G3(30, ['D3', 'H2', 'D2'])), GO(120, 250, 62, { H1: P(250, 80) }), GO(300, 430, 62, { D4: P(70, 80) }), { D1: [P(190, 78), G3(210, ['T1', 'D1', 'T2']).D1], H2: [P(10, 78), G3(30, ['D3', 'H2', 'D2']).H2] }), dur: 2.6, face: 0, mk: { H1: 3, D4: 3 }, mkc: GRN },
              { s: '넷째', cast: '고출력 파동포 P', by: OM, mv: Object.assign(GO(210, 300, 56, G3(300, ['T1', 'D1', 'H1'])), GO(30, 120, 56, G3(120, ['D3', 'H2', 'D4'])), GO(210, 340, 62, { T2: P(340, 80) }), GO(30, 160, 62, { D2: P(160, 80) }), { H1: [P(280, 78), G3(300, ['T1', 'D1', 'H1']).H1], D4: [P(100, 78), G3(120, ['D3', 'H2', 'D4']).D4] }), dur: 2.6, face: 0, mk: { T2: 4, D2: 4 }, mkc: PUR }
            ],
            roles: R0({ T1: ['첫째 미사일', ''], D3: ['첫째 미사일', ''], D1: ['둘째 미사일', ''], H2: ['둘째 미사일', '광역 치유'], H1: ['셋째 미사일', '광역 치유'], D4: ['셋째 미사일', ''], T2: ['넷째 미사일', ''], D2: ['넷째 미사일', ''] }),
            sw: { 1: '앞쪽은 부채꼴이 가장 늦게 오는 자리라, 혼자 떨어져 있어도 부채꼴과 무리의 직선이 모두 닿지 않음.' },
            kp: ['내 번호 = 앞쪽 끝 혼자', '나머지 = 뒤따라가며 셋이'] },

          { h: '확산 파동포 P 다섯 번 = 가장 먼 두 명 → 두 탱커가 북쪽 바깥에서 겹쳐 무적 · 파동포 P = 나머지 여섯에게 셋씩 두 번 직선 → 원자 파동 전에 처치', en: 'Diffuse Wave Cannon Kyrios · Wave Cannon Kyrios · Atomic Ray', cast: '확산 파동포 P',
            d: [...MARKS, U(OM, C0), HITC(C0, 0, 90, 100, 2, { gq: 4 }), ...['H1', 'D2', 'D3'].map(r => HITL(C0, WV[r], 30, 3, { len: 100, c: CY })), ...['D1', 'H2', 'D4'].map(r => HITL(C0, WV[r], 30, 4, { len: 100, c: CY }))],
            cap: '확산 파동포 P = 오메가에게서 가장 먼 두 명에게 90° 부채꼴 강공격 다섯 번 → 두 탱커가 북쪽 과녁 밖에 겹쳐 서서 무적 기술로 함께 받음 · 파동포 P = 탱커를 뺀 여섯 가운데 셋에게 폭 6m 직선 → 잠시 뒤 남은 셋에게 한 번 더 → 여섯은 과녁 안에서 서로 다른 방향으로 벌려 서서 움직이지 않음(누가 먼저인지는 무작위 · 그림은 예시) · 원자 파동 = 시전이 끝나면 전멸 → 그 전에 처치',
            start: Object.assign({ T2: P(340, 80), D2: P(160, 80) }, G3(300, ['T1', 'D1', 'H1']), G3(120, ['D3', 'H2', 'D4'])),
            steps: [
              '[자리] T1 · T2는 북쪽 과녁 밖에서 겹침: 나머지 여섯은 과녁 안 옆과 뒤로 벌려 섬.',
              '[확산 파동포 P] 가장 먼 T1 · T2에게 90° 부채꼴 다섯 번: 둘 다 무적 기술 · 나머지는 북쪽을 비움.',
              '[파동포 P] 여섯 가운데 셋(예시 H1 · D2 · D3)에게 직선: 제자리에서 하나씩 받음.',
              '[파동포 P] 남은 셋(D1 · H2 · D4)에게 한 번 더: 먼저 맞은 셋도 움직이지 않음.',
              '[원자 파동] 시전이 끝나면 전멸: 그 전에 오메가를 처치.'
            ],
            seq: [
              { s: '벌려 서기', mv: Object.assign({}, WV, { H1: [[-60, 0], [-34, 34], WV.H1], D3: [[50, 40], [0, 36], [-34, 20], WV.D3], D2: [[34, 50], WV.D2], H2: [[34, 44], WV.H2], T1: [[-36, -44], WV.T1] }), dur: 2.8, face: 0, mk: [] },
              { s: '무적 둘', cast: '확산 파동포 P', by: OM, face: 0, hits: { n: 5, on: ['T1', 'T2'] }, mk: ['T1', 'T2'], mkc: RED },
              { s: '먼저 셋', cast: '파동포 P', by: OM, face: 0, mk: ['H1', 'D2', 'D3'], mkc: CY },
              { s: '남은 셋', cast: '파동포 P', by: OM, face: 0, mk: ['D1', 'H2', 'D4'], mkc: CY },
              { s: '처치', cast: '원자 파동', by: OM, face: 0, tg: TGT(OM), mk: [] }
            ],
            roles: R0({ T1: ['확산 파동포 P', '무적'], T2: ['확산 파동포 P', '무적'], H1: ['남서쪽', ''], H2: ['남동쪽', ''], D1: ['서쪽 아래', ''], D2: ['동쪽 아래', ''], D3: ['서쪽 위', ''], D4: ['동쪽 위', ''] }),
            sw: { 1: '둘이 겹쳐 있으면 부채꼴 두 개가 한 방향으로만 나가, 나머지 여섯이 설 자리가 넓어짐.' },
            kp: ['탱커 둘 = 북쪽 겹침 · 무적', '여섯 = 제자리'] }
        ] },

      { id: 'top2', name: '2단계 오메가 M · 오메가 F', color: '#8a5aa0',
        wake: '사람 모습의 둘을 양쪽으로 갈라 네 명씩 맡음. 큰 기믹은 두 번: 도형 네 쌍으로 자리를 정하는 「연계 프로그램[파티]」, 탱커 둘이 줄을 맡는 「연계 프로그램[리미트]」. 둘을 비슷하게 깎아야 마지막 레이저 세례 전에 끝남.',
        cards: [
          { h: '방어 프로그램 = 가까운 네 명씩 M 담당 · F 담당으로 갈림 → 양쪽에 완전히 나눠 섬 · 태양 광선 = 두 탱커 강공격', en: 'Firewall · Solar Ray', cast: '방어 프로그램',
            d: [...MARKS, U(OM, C0, { gq: 1, out: 'fade' }), U(MM, [-36, -12], { md: '검', sq: 2 }), U(FF, [36, -12], { md: '지팡이', sq: 2 }), HIT(HOME2.T1, 25, 4, { on: 'T1' }), HIT(HOME2.T2, 25, 4, { on: 'T2' })],
            cap: '방어 프로그램 = 시전이 끝날 때 M과 F에게 가장 가까운 네 명씩 디버프 → M 옆에 있던 사람은 F를, F 옆에 있던 사람은 M을 때릴 수 없음 · 그림은 근거리 화력을 M에 모으는 예시(M = T1 · D1 · D2 · D4 / F = T2 · H1 · H2 · D3) · 디버프가 걸리기 전에는 둘을 함께 때릴 수 있음 · 태양 광선 = M과 F가 저마다 자기 탱커에게 둘레 5m 강공격, 이어서 평타 세 번',
            start: WV,
            steps: [
              '[시작] 1단계 오메가를 처치: 모두 가운데로 모여 회복.',
              '[방어 프로그램] 오메가 M은 서쪽, 오메가 F는 동쪽: T1 · T2가 하나씩 잡고 벌림.',
              '[방어 프로그램] M과 F 옆에 네 명씩 완전히 나눠 섬: 시전이 끝나면 디버프로 때릴 상대가 정해짐.',
              '[태양 광선] M이 T1, F가 T2에게 5m 강공격: 두 탱커 개인 경감 · 나머지는 옆과 뒤.'
            ],
            seq: [
              { s: '처치', mv: { T1: [-24, -40], T2: [24, -40], H1: [-14, 40], H2: [14, 44], D1: [-36, 14], D2: [36, 14], D3: [-16, 22], D4: [16, 22] }, mk: [] },
              { s: 'M · F 등장', mv: { T1: HOME2.T1, T2: HOME2.T2, D1: [-46, 18], D2: [[16, 30], [-26, 18]], D4: [[0, 52], [-36, 48]], H1: [[0, 34], [26, 24]], H2: [46, 24], D3: [[0, 60], [36, 52]] }, dur: 2.6, face: { [MM]: 'T1', [FF]: 'T2' }, tint: CYB, mk: ['T1', 'T2'], mkc: BLU },
              { s: '넷씩', cast: '방어 프로그램', by: MM, face: { [MM]: 'T1', [FF]: 'T2' }, tg: { T1: MM, D1: MM, D2: MM, D4: MM, T2: FF, H1: FF, H2: FF, D3: FF }, mk: [] },
              { s: '강공격', cast: '태양 광선', by: MM, face: { [MM]: 'T1', [FF]: 'T2' }, mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['오메가 M', '경감'], T2: ['오메가 F', '경감'], D1: ['M 담당', ''], D2: ['M 담당', ''], D4: ['M 담당', ''], H1: ['F 담당', ''], H2: ['F 담당', ''], D3: ['F 담당', ''] }),
            fx: [['d', '방어 프로그램', '여덟 명', '', '한쪽만 때릴 수 있음']],
            sw: { 2: '어중간하게 서면 한쪽에 다섯 명, 다른 쪽에 세 명이 걸려 화력이 기움.' },
            kp: ['네 명씩 나눠 서기', '탱커 5m 비우기'] },

          { h: '연계 프로그램[파티] = 도형 네 쌍 + 거리 디버프 하나 → 왼쪽 · 오른쪽 네 명씩 줄서기 → 같은 도형이 한 줄에 겹치면 아래 사람이 건너감', en: 'Party Synergy · Mid / Remote Glitch', cast: '연계 프로그램[파티]',
            d: [...MARKS, U(MM, [-36, -12], { md: '검', gq: 1, out: 'fade' }), U(FF, [36, -12], { md: '지팡이', gq: 1, out: 'fade' }), ...TIE2(ROW2, 3), ...TIE2(Object.assign({}, ROW2, { D3: ROW2.D4, D4: ROW2.D3 }), 4)],
            cap: '연계 프로그램[파티] = M과 F가 사라지고 여덟 명 머리 위에 ○ ✕ △ □ 가 두 명씩 · 같은 도형끼리 줄로 이어짐 · 모두에게 같은 거리 디버프 하나: 「결함: 중거리」 = 짝과 중간 거리(발판 절반쯤) · 「결함: 원거리」 = 짝과 아주 멀리(양 끝) → 이어지는 공격을 맞을 때마다 이 거리를 못 지키면 큰 피해 · 왼쪽 = 1조, 오른쪽 = 2조 · 도형은 예시(○ T1 · D3 / ✕ H1 · T2 / △ D1 · D2 / □ H2 · D4)',
            start: HOME2,
            steps: [
              '[파티 연계] M과 F가 사라짐: 가운데로 모이며 두 줄로 섬.',
              '[줄서기] 왼쪽은 위부터 T1 · H1 · D1 · D3, 오른쪽은 T2 · H2 · D2 · D4: 탱커 · 힐러 · 근거리 · 원거리 순서.',
              '[같은 도형] 짝끼리 줄이 이어짐: 한 줄에 같은 도형 둘이 있는지 확인(예시: 왼쪽에 ○ 둘, 오른쪽에 □ 둘).',
              '[자리 교환] 겹친 도형의 아래 사람 D3 · D4가 서로 줄을 바꿈: 이제 왼쪽 1조와 오른쪽 2조에 ○ ✕ △ □ 가 하나씩.'
            ],
            seq: [
              { s: '사라짐', cast: '연계 프로그램[파티]', by: MM, bm: { [MM]: { to: [-22, -60] }, [FF]: { to: [22, -60] } }, mv: { T1: [-46, -30], T2: [46, -30], H1: [20, 6], H2: [48, 5], D1: [-46, 18], D2: [-20, 22], D3: [22, 40], D4: [-22, 46] }, face: { [MM]: 'T1', [FF]: 'T2' }, tint: CYB, mk: [] },
              { s: '두 줄', mv: { T1: ROW2.T1, H1: [[0, -16], ROW2.H1], D1: ROW2.D1, D3: [[0, 62], ROW2.D3], T2: ROW2.T2, H2: ROW2.H2, D2: [[0, 28], ROW2.D2], D4: [[0, 38], ROW2.D4] }, dur: 2.2, mk: ['T1', 'H1', 'D1', 'D3'], mkc: BLU },
              Object.assign({ s: '도형 확인' }, LM(SHP)),
              Object.assign({ s: 'D3 ↔ D4', mv: { D3: [[0, 60], ROW2.D4], D4: [[0, 36], ROW2.D3] }, dur: 2 }, LM(SHP))
            ],
            roles: R0({ T1: ['1조 ○', '첫 자리'], H1: ['1조 ✕', '둘째'], D1: ['1조 △', '셋째'], D4: ['1조 □', '넷째(교환)'], D3: ['2조 ○', '넷째(교환)'], T2: ['2조 ✕', ''], D2: ['2조 △', ''], H2: ['2조 □', ''] }),
            fx: [['d', '결함: 중거리', '여덟 명', '', '짝과 중간 거리'], ['d', '결함: 원거리', '여덟 명', '', '짝과 아주 멀리']],
            sw: { 3: '한 줄에 네 도형이 하나씩 있어야 다음 산개에서 짝끼리 정확히 마주 봄.' },
            kp: ['왼 1조 · 오른 2조', '겹치면 아래 사람이 이동'] },

          { h: '첫 공격 = 네 가지 무기 조합 읽기: 검은 M에서 멀리 · 방패는 M 발밑 · 지팡이는 십자 사이 · 칼날은 F 앞뒤 가운데 줄', en: 'Beyond Strength · Efficient Bladework · Superliminal Steel · Optimized Blizzard III', cast: '형태 변경',
            d: [...MARKS, U(FF, GF, { md: '지팡이', gq: 1, out: 'swap', face: 180 }), U(MM, GM, { md: '검', gq: 2, out: 'swap', face: 0 }), U(FF + '#2', GF, { md: '칼날', sq: 2, gq: 2, out: 'swap', face: 180 }), U(FF + '#3', GF, { md: '지팡이', sq: 3, gq: 3, out: 'swap', face: 180 }), U(MM + '#2', GM, { md: '방패', sq: 3, face: 0 }), U(FF + '#4', GF, { md: '칼날', sq: 4, face: 180 }),
              MSW(GM, 1), ...FST(GF, 1), MSW(GM, 2), ...FBL(GF, 2), MSH(GM, 3), ...FST(GF, 3), MSH(GM, 4), ...FBL(GF, 4)],
            cap: 'M 둘 · F 둘이 나타나고, 그중 대각선 징 사이에 선 M과 그 반대편 F만 공격함(나머지 둘은 무시 · 그림은 공격하는 둘만) · M이 검이면 「검격」 = 둘레 10m / 방패면 「방패 연격 G」 = 둘레 10m만 안전 · F가 지팡이면 「블리자가: 오메가」 = 십자 / 다리가 칼날이면 「칼날 연격 B」 = 양옆 전부, 가운데 세로 띠만 안전 · 네 줄은 순서가 아니라 네 가지 경우 — 실전에는 그중 하나 · 이때 바깥에 광학 유닛도 나타나니 방향을 함께 봐 둠',
            start: Object.assign({}, ROW2, { D3: ROW2.D4, D4: ROW2.D3 }),
            steps: [
              '[지팡이 + 검] F의 십자와 M의 큰 원: 십자 사이이면서 M에게서 먼 양옆 바깥.',
              '[칼날 + 검] F 양옆이 모두 위험: F 앞 가운데 세로 띠에 겹쳐 서서 M에게서 멀어짐.',
              '[지팡이 + 방패] M 둘레 10m만 안전: M에 붙되 F의 십자를 피해 M 양옆 대각선.',
              '[칼날 + 방패] F 앞뒤의 세로 띠이면서 M 발밑: M 앞뒤로 붙음.'
            ],
            seq: [
              { s: '양옆 바깥', cast: '검격', by: MM, mv: { T1: [-70, -14], H1: [-86, -6], D1: [-72, 6], D4: [-84, 16], T2: [70, -14], H2: [86, -6], D2: [72, 6], D3: [84, 16] }, face: { [MM]: 0, [FF]: 180 }, mk: [] },
              { s: 'F 앞 세로 띠', cast: '칼날 연격 B', by: FF + '#2', mv: { T1: [-14, -30], H1: [-14, -17], D1: [0, -34], D4: [-14, -4], T2: [14, -30], H2: [14, -17], D2: [0, -21], D3: [14, -4] }, dur: 2.2, face: { [MM]: 0, [FF + '#2']: 180 }, mk: [] },
              { s: 'M 양옆 대각선', cast: '방패 연격 G', by: MM + '#2', mv: { T1: [-32, 34], H1: [-32, 47], D1: [-32, 60], D4: [-32, 73], T2: [32, 34], H2: [32, 47], D2: [32, 60], D3: [32, 73] }, dur: 2.4, face: { [MM + '#2']: 0, [FF + '#3']: 180 }, mk: [] },
              { s: 'M 발밑 줄', cast: '방패 연격 G', by: MM + '#2', mv: { T1: [-13, 32], H1: [-13, 19], D1: [-13, 71], D4: [-13, 84], T2: [13, 32], H2: [13, 19], D2: [13, 71], D3: [13, 84] }, dur: 2.2, face: { [MM + '#2']: 0, [FF + '#4']: 180 }, mk: [] }
            ],
            roles: R0({ T1: ['도형 자리 유지', '무기 확인'], T2: ['도형 자리 유지', '무기 확인'], H1: ['무기 확인', ''], H2: ['무기 확인', ''], D1: ['무기 확인', ''], D2: ['무기 확인', ''], D3: ['무기 확인', ''], D4: ['무기 확인', ''] }),
            sw: { 1: '칼날은 F의 양옆을 모두 덮지만 F 앞뒤로 폭 8m쯤은 비워 둠.' },
            kp: ['검 = M에서 멀리 · 방패 = M 발밑', '지팡이 = 대각선 · 칼날 = 앞뒤'] },

          { h: '중거리일 때: 눈을 새 12시로 → 1조 왼쪽 · 2조 오른쪽에 ○ ✕ △ □ 순서로 같은 높이 → 방출에 1조는 왼쪽, 2조는 아래로 날아가 쉐어', en: 'Mid Glitch · Optical Laser · Optimized Fire III · Discharger · Spotlight', cast: '광학 레이저 F',
            d: [...MARKS, U(MM, GM, { md: '방패', gq: 1, out: 'fade', face: 0 }), U(FF, GF, { md: '칼날', gq: 1, out: 'fade', face: 180 }), U(EYE, [0, -112], { face: 180, gq: 3, out: 'fade' }), BQ([0, -100], [0, 100], 80, 2, 'bad', 2), ...R8.map(r => HIT(MID[r], 35, 2, { on: r, c: '#e8743a' })), ...TIE2(MID, 1),
              U(FF + '#2', C0, { md: '지팡이', sq: 3, face: 180 }), ...M5(3), ...CL5.map(p => MSW(p, 5)), HIT([-72, -6], 30, 5, { on: 'H1' }), HIT([-6, 72], 30, 5, { on: 'H2' })],
            cap: '광학 유닛(눈)이 있는 쪽을 새 12시로 삼음 · 「광학 레이저 F」 = 눈에서 나오는 폭 16m 직선 · 「파이라: 오메가」 = 여덟 명 모두 둘레 7m → 레이저 양옆에 벌려 서면서 짝과 같은 높이로 마주 봄 · 이어서 가운데 F가 「방출」로 모두를 날림(넉백 방지 기술 안 됨) · 둘레에는 M 다섯이 서서 「검격」 → M이 셋 이어진 쪽의 가운데가 새 북쪽, 1조는 서쪽 빈틈 · 2조는 남쪽 빈틈 · 「집중 조명」 = 두 명에게 쉐어 → 네 명씩 나눠 맞음',
            start: { T1: [-13, 32], H1: [-13, 19], D1: [-13, 71], D4: [-13, 84], T2: [13, 32], H2: [13, 19], D2: [13, 71], D3: [13, 84] },
            steps: [
              '[산개] 눈을 12시로 1조는 왼쪽, 2조는 오른쪽: 위에서부터 ○ ✕ △ □, 짝은 정반대가 아니라 같은 높이 맞은편.',
              '[파이라: 오메가] 여덟 명 둘레 7m와 폭 16m 레이저가 함께 터짐: 짝과의 거리는 발판 절반.',
              '[모이기] 가운데에 F, 둘레에 M 다섯: 1조는 F의 왼쪽, 2조는 F의 아래쪽에 붙음.',
              '[방출] F가 모두를 밀어냄: 1조는 서쪽 빈틈, 2조는 남쪽 빈틈으로 날아감.',
              '[집중 조명] 쉐어 둘(예시 H1 · H2)을 네 명씩 나눠 맞으며 검격도 피함: 짝과의 거리는 여전히 발판 절반.'
            ],
            seq: [
              Object.assign({ s: '○✕△□ 같은 높이', mv: { T1: [[-50, 30], MID.T1], H1: MID.H1, D1: MID.D1, D4: MID.D4, T2: MID.T2, H2: [[40, 40], MID.H2], D2: MID.D2, D3: [[84, 40], MID.D3] }, dur: 2.6 }, LM(SHP)),
              { s: '레이저 + 원', cast: '광학 레이저 F', by: EYE, mk: [] },
              { s: '왼쪽 · 아래', cast: '방출', by: FF + '#2', mv: { T1: [-16, -6], H1: [-16, 6], D1: [-27, -6], D4: [-27, 6], D3: [[34, -20], [6, 16]], T2: [-6, 16], D2: [6, 27], H2: [-6, 27] }, dur: 2.2, mk: [] },
              { s: '날아감', by: FF + '#2', kb: [KB(['T1', 'H1', 'D1', 'D4'], 270, 65), KB(['D3', 'T2', 'D2', 'H2'], 180, 65)], mk: [] },
              { s: '4 : 4', cast: '집중 조명', by: FF + '#2', mv: { T1: [-84, -7], H1: [-72, -6], D1: [-72, 6], D4: [-84, 7], H2: [-6, 72], T2: [6, 72], D2: [-6, 85], D3: [6, 85] }, mk: ['H1', 'H2'], mkc: ORA }
            ],
            roles: R0({ T1: ['1조 ○ 첫째', ''], H1: ['1조 ✕ 둘째', '회복'], D1: ['1조 △ 셋째', ''], D4: ['1조 □ 넷째', ''], D3: ['2조 ○ 첫째', ''], T2: ['2조 ✕ 둘째', ''], D2: ['2조 △ 셋째', ''], H2: ['2조 □ 넷째', '회복'] }),
            sw: { 3: '1조는 왼쪽, 2조는 아래로 가면 짝끼리의 거리가 다시 발판 절반쯤이 되어 중거리 조건이 맞음.' },
            kp: ['짝 = 같은 높이 맞은편', '1조 왼쪽 · 2조 아래'] },

          { h: '원거리일 때: 2조만 □ ✕ △ ○ 로 ○와 □를 뒤집어 짝과 정반대 끝 → 방출은 1조 왼쪽 · 2조 오른쪽 · 쉐어 둘이 한 조면 아래 사람이 짝과 교환', en: 'Remote Glitch · Discharger · Spotlight', cast: '방출',
            d: [...MARKS, U(FF, C0, { md: '지팡이', gq: 1, out: 'fade', face: 180 }), U(EYE, [0, -112], { face: 180, gq: 3, out: 'fade' }), BQ([0, -100], [0, 100], 80, 2, 'bad', 2), ...R8.map(r => HIT(FAR[r], 35, 2, { on: r, c: '#e8743a' })), ...TIE2(FAR, 1),
              U(FF + '#2', C0, { md: '지팡이', sq: 3, face: 180 }), ...M5(3), ...CL5.map(p => MSW(p, 5)), HIT([-72, -6], 30, 5, { on: 'H1' }), HIT([72, -6], 30, 5, { on: 'D4' })],
            cap: '앞 카드 대신 「결함: 원거리」가 걸린 경우 — 처리 순서는 같고 자리만 다름 · 1조는 위부터 ○ ✕ △ □, 2조는 □ ✕ △ ○ → 짝끼리 발판 양 끝 · ✕ △ 는 가장자리 끝까지, ○ □ 는 살짝 안쪽 · 방출은 1조 서쪽 · 2조 동쪽 · 집중 조명 둘이 같은 조면 눈에서 먼 아래쪽 사람이 자기 짝과 조를 바꿈(그림: H1 · D4가 모두 1조 → D4가 짝 H2와 교환)',
            start: { T1: [-84, -7], H1: [-72, -6], D1: [-72, 6], D4: [-84, 7], H2: [-6, 72], T2: [6, 72], D2: [-6, 85], D3: [6, 85] },
            steps: [
              '[원거리] 이번에는 짝과 가장 멀리: 1조는 왼쪽 끝에 ○ ✕ △ □, 2조는 오른쪽 끝에 □ ✕ △ ○.',
              '[파이라: 오메가] 여덟 명 둘레 7m와 레이저가 함께 터짐: ✕ △ 는 가장자리 끝, ○ □ 는 조금 안쪽.',
              '[집중 조명] 표식 둘이 모두 1조(H1 · D4): 아래쪽 D4가 짝 H2와 조를 바꿔 F 옆에 모임.',
              '[방출] F가 밀어냄: 1조는 서쪽 빈틈, 2조는 동쪽 빈틈.',
              '[집중 조명] H1 쪽 넷, D4 쪽 넷이 나눠 맞음: 짝끼리는 여전히 발판 양 끝.'
            ],
            seq: [
              Object.assign({ s: '짝과 양 끝', mv: { T1: FAR.T1, H1: FAR.H1, D1: FAR.D1, D4: FAR.D4, H2: [[30, 30], [50, -40], FAR.H2], T2: [[60, 30], FAR.T2], D2: [[50, 60], FAR.D2], D3: FAR.D3 }, dur: 2.8 }, LM(SHP)),
              { s: '레이저 + 원', cast: '광학 레이저 F', by: EYE, mk: [] },
              { s: 'D4 ↔ H2', mv: { T1: [-16, -6], H1: [-16, 6], D1: [-27, -6], H2: [[0, -40], [-27, 6]], D3: [[50, 40], [27, 6]], T2: [16, 6], D2: [27, -6], D4: [[0, 40], [16, -6]] }, dur: 2.6, mk: ['H1', 'D4'], mkc: ORA },
              { s: '날아감', cast: '방출', by: FF + '#2', kb: [KB(['T1', 'H1', 'D1', 'H2'], 270, 65), KB(['D3', 'T2', 'D2', 'D4'], 90, 65)], mk: [] },
              { s: '4 : 4', cast: '집중 조명', by: FF + '#2', mv: { T1: [-84, -7], H1: [-72, -6], D1: [-72, 6], H2: [-84, 7], D4: [72, -6], T2: [72, 6], D2: [84, -7], D3: [84, 7] }, mk: ['H1', 'D4'], mkc: ORA }
            ],
            roles: R0({ T1: ['1조 ○ 위', ''], H1: ['1조 ✕ 끝', '쉐어(예시)'], D1: ['1조 △ 끝', ''], D4: ['1조 □ 아래', '쉐어 → 2조로'], H2: ['2조 □ 위', '1조로'], T2: ['2조 ✕ 끝', ''], D2: ['2조 △ 끝', ''], D3: ['2조 ○ 아래', ''] }),
            sw: { 2: '표식은 파이라가 터진 직후에 뜨므로, F 옆으로 모이는 짧은 사이에 교환을 끝내야 함.' },
            kp: ['2조 = □✕△○', '쉐어 겹침 = 아래 사람이 짝과 교환'] },

          { h: '연계 프로그램[리미트] = F 무적 · M만 공격 → C징 쪽에서 화살을 유도하고 M 옆으로 → 두 탱커가 줄을 채 가장자리에서 시계 방향으로', en: 'Synthetic Shield · Limitless Synergy · Optimized Bladedance · Optimized Sagittarius Arrow', cast: '연계 프로그램[리미트]',
            d: [...MARKS, U(FF, C0, { md: '지팡이', gq: 1, out: 'fade', face: 180 }), U(MM, [36, -12], { md: '방패', sq: 2 }), U(FF + '#2', [-36, -12], { md: '지팡이', sq: 2 }),
              U(MM + '#2', [-72, -68], { md: '검', sq: 5, face: 90, nl: 1, sub: 1 }), U(FF + '#3', [72, 68], { md: '지팡이', sq: 5, face: 270, nl: 1, sub: 1 }), U(MM + '#3', [104, -5], { md: '검', sq: 5, face: 240, nl: 1, sub: 1, gq: 6, out: 'fade' }), TE(MM + '#2', 'T1', [-72, -68], [-14, -94], 5, 6, RED), TE(FF + '#3', 'T2', [72, 68], [14, 94], 5, 6, RED),
              LINE([104, -5], 238, 210, 50, 5, 'bad', 5), HITC([-72, -68], 65.9, 90, 100, 6), HITC([72, 68], 245.9, 90, 100, 6)],
            cap: '다시 나타난 M과 F는 자리가 서로 바뀜 · 방어 프로그램은 그대로 → T1은 M, T2는 F를 다시 도발 · 방패 장착 뒤 연계 프로그램[리미트]가 끝나면 F는 무적이 되고 방어 프로그램이 사라짐 → 모두 M 공격 · 「궁수자리 화살: 오메가」 = 가까운 한 명 쪽으로 폭 10m 직선 → C징 앞에 모여 유도하고 M 옆으로 들어감 · 「쾌검난무: 오메가」 = 마주 보는 대각선의 분신 둘에게서 줄 → 강한 부채꼴 공격 → T1이 북쪽 줄, T2가 남쪽 줄',
            start: { T1: [-84, -7], H1: [-72, -6], D1: [-72, 6], H2: [-84, 7], D4: [72, -6], T2: [72, 6], D2: [84, -7], D3: [84, 7] },
            steps: [
              '[정리] 쉐어가 끝남: 가운데로 돌아오며 M과 F가 나타날 자리를 비움.',
              '[방패 장착] M이 동쪽, F가 서쪽으로 뒤바뀌어 등장: T1이 M을, T2가 F를 다시 도발.',
              '[리미트 연계] F가 무적이 되기 전까지 둘을 함께 공격: 시전이 끝날 즈음 C징 앞에 모임.',
              '[오메가의 결의] M이 가운데로 옴: F는 북쪽에서 무적 · 모두 M만 공격.',
              '[궁수자리 화살: 오메가] 직선이 보이면 M 옆 빈 곳으로: 분신의 줄은 T1이 북쪽, T2가 남쪽에서 가로챔.',
              '[쾌검난무: 오메가] T1 · T2는 가장자리에서 시계 방향으로 떨어져 부채꼴을 바깥으로 뺌: 둘 다 강한 경감.'
            ],
            seq: [
              { s: '가운데로', mv: { T1: [-24, 40], H1: [-38, 34], D1: [-28, 26], H2: [-10, 52], D4: [38, 46], T2: [24, 40], D2: [28, 26], D3: [12, 54] }, dur: 2, mk: [] },
              { s: '뒤바뀜 · 도발', cast: '방패 장착', by: MM, mv: { T1: [[0, 28], [58, -14]], T2: [[0, 14], [-58, -14]], D1: [[0, 38], [46, 18]], D2: [26, 18], D4: [36, 48], H1: [-26, 24], H2: [-46, 24], D3: [[-10, 54], [-36, 52]] }, dur: 2.4, face: { [MM]: 'T1', [FF + '#2']: 'T2' }, aggro: 'T1', mk: ['T1', 'T2'], mkc: BLU },
              { s: 'C징 앞으로', cast: '연계 프로그램[리미트]', by: MM, mv: { T1: [28, 40], T2: [-28, 40], D1: [14, 46], D2: [0, 40], D4: [24, 62], H1: [-14, 46], H2: [-24, 62], D3: [0, 58] }, dur: 2, face: 180, mk: [] },
              { s: 'F 무적', cast: '오메가의 결의', by: FF + '#2', bm: { [MM]: { to: [0, 0] }, [FF + '#2']: { to: [0, -58] } }, face: 180, tg: TGT(MM), tint: CYB, mk: [] },
              { s: '화살 피하기', cast: '궁수자리 화살: 오메가', by: MM + '#3', bm: { [MM + '#2']: { to: [-72, -68], tp: 1 } }, mv: { D1: [-18, 6], D2: [16, -11], H1: [-18, -8], H2: [-31, -1], D3: [-4, -21], D4: [10, -24], T1: [[-34, 30], [-40, -30], [-14, -94]], T2: [[-20, 60], [-6, 92], [14, 94]] }, dur: 2.8, tg: { D1: MM, D2: MM, D3: MM, D4: MM }, mk: ['T1', 'T2'], mkc: RED },
              { s: '바깥에서 받기', cast: '쾌검난무: 오메가', by: MM + '#2', mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['북쪽 줄', '강한 경감'], T2: ['남쪽 줄', '강한 경감'], H1: ['M 옆', '두 탱커 보호'], H2: ['M 옆', '두 탱커 보호'], D1: ['M 옆', ''], D2: ['M 옆', ''], D3: ['M 옆', ''], D4: ['M 옆', ''] }),
            sw: { 4: '화살은 한 번 정해진 방향으로 곧게 나가므로, C징 쪽으로 유도하면 M 옆이 비어 계속 공격할 수 있음.' },
            kp: ['C징에서 유도 → M 옆', 'T1 북쪽 줄 · T2 남쪽 줄'] },

          { h: '메테오: 오메가 + 방패 연격 S = 자리를 벗어나지 않고 경감으로 버팀 → 방패에 맞은 탱커는 빠지고, 안 맞은 탱커가 모두와 쉐어 → M 다음 F', en: 'Optimized Meteor · Beyond Defense · Pile Pitch · Cosmo Memory · Laser Shower', cast: '메테오: 오메가',
            d: [...MARKS, U(MM, C0, { md: '검' }), U(FF, [0, -58], { md: '지팡이' }), U(MM + '#4', [72, -62], { md: '방패', face: 235, nl: 1, sub: 1, gq: 5, out: 'fade' }), HIT([36, -36], 25, 2, { on: 'T1', c: RED }), HIT([30, -20], 30, 4, { on: 'T2' })],
            cap: '「메테오: 오메가」 = 무작위 세 명에게 거리가 멀수록 약해지는 큰 폭발 · 원래는 셋이 바깥으로 벌어지지만, 많은 공대가 경감을 몰아 쓰고 M 옆에 그대로 모여 버팀(그림의 방식) · 「방패 연격 S」 = 바깥 대각선의 방패 든 M이 가까운 둘 가운데 한 명에게 뛰어듦(함께 맞으면 날아감) → 두 탱커가 그 앞에서 유도 · 「에너지 투사」 = 뛰어든 자리에서 가장 가까운 사람에게 쉐어 → 방패에 맞은 탱커는 「파멸의 각인」 때문에 빠져야 함 · 「세계의 기억」 = 큰 전체 공격 · 「레이저 세례」 = F가 60초 동안 시전하는 전멸기',
            start: { D1: [-18, 6], D2: [16, -11], H1: [-18, -8], H2: [-31, -1], D3: [-4, -21], D4: [10, -24], T1: [-14, -94], T2: [14, 94] },
            steps: [
              '[메테오: 오메가] 세 명(예시 D1 · H2 · D4)에게 큰 표식: 흩어지지 않고 M 발밑에 모인 채 경감을 몰아 씀.',
              '[방패 연격 S] 방패 든 M 앞에 두 탱커: T1이 맞고(예시), T2는 5m 넘게 떨어져 안 맞음.',
              '[자리 바꾸기] 방패에 맞은 T1은 반대쪽으로 돌아 빠짐: T2는 모두와 M 옆에 합류.',
              '[에너지 투사] 방패 든 M에게 가장 가까운 T2가 쉐어: 메테오 폭발까지 함께 버팀.',
              '[세계의 기억] 바로 이어지는 큰 전체 공격: 남은 경감과 치유를 모두 씀.',
              '[레이저 세례] M을 먼저 처치하면 F의 무적이 풀림: 시전이 끝나기 전에 F도 처치.'
            ],
            seq: [
              { s: '표식 셋', cast: '메테오: 오메가', by: MM, mv: { T1: [[-6, -88], [22, -82], [36, -36]], T2: [[60, 56], [50, 14], [42, -4]], D1: [6, 20], D2: [20, 10], H1: [-16, 12], H2: [-6, 25], D3: [-20, -2], D4: [10, 33] }, dur: 2.8, face: 180, mk: ['D1', 'H2', 'D4'], mkc: ORA },
              { s: '먼저 T1', cast: '방패 연격 S', by: MM + '#4', bm: { [MM + '#4']: { to: [48, -48], leap: 1 } }, face: { [MM + '#4']: 'T1', [MM]: 180 }, mk: ['T1'], mkc: RED },
              { s: 'T1은 빠짐', mv: { T1: [[34, -58], [-24, -84], [-50, -40], [-52, 10]], T2: [30, -20], D1: [30, -6], D2: [20, 4], D3: [8, -22], H1: [17, -10], H2: [41, -9], D4: [18, -32] }, dur: 2.6, face: { [MM + '#4']: 'T2', [MM]: 180 }, mk: ['T1'], mkc: RED },
              { s: '일곱이 쉐어', cast: '에너지 투사', by: MM + '#4', face: { [MM + '#4']: 'T2', [MM]: 180 }, tint: FLASH, mk: ['T2'], mkc: ORA },
              { s: '버티기', cast: '세계의 기억', by: MM, mv: { T1: [-24, 34], T2: [24, 34], H1: [-12, 48], H2: [12, 48], D1: [-24, 8], D2: [24, 8], D3: [-38, 44], D4: [38, 44] }, dur: 2, face: 180, tint: CYB, mk: [] },
              { s: 'M → F', cast: '레이저 세례', by: FF, down: [MM], face: 180, tg: TGT(FF), mv: { T1: [-24, -40], T2: [24, -40], D1: [-20, -28], D2: [20, -28], H1: [-12, 20], H2: [12, 20], D3: [-32, -8], D4: [32, -8] }, dur: 2, mk: [] }
            ],
            roles: R0({ T1: ['방패 유도', '맞으면 빠짐'], T2: ['방패 유도', '안 맞으면 합류'], H1: ['모두 보호막', '회복'], H2: ['메테오(예시)', '회복'], D1: ['메테오(예시)', ''], D4: ['메테오(예시)', ''], D2: ['M 발밑', ''], D3: ['M 발밑', ''] }),
            fx: [['d', '파멸의 각인', '방패에 맞은 사람', '', '남은 동안 쉐어를 맞으면 쓰러짐']],
            sw: { 2: 'T1이 방패 든 M 옆에 남아 있으면 가장 가까운 사람이 되어 쉐어까지 맞고 쓰러짐.' },
            kp: ['맞은 탱커는 바깥으로 돌아 빠짐', 'M 먼저 → F'] }
        ] },

      { id: 'top3', name: '3단계 최종형 오메가', color: '#3a7ab0',
        wake: '바닥이 고리 모양으로 차례차례 터지는 사이 개인 · 쉐어를 처리하고 시작. 핵심은 「헬로 월드」 네 바퀴: 역할 네 가지(광역 · 먼 줄 · 분배 · 가까운 줄)를 둘씩 돌아가며 한 번씩 모두 맡음. 자기 순서만 외우면 됨.',
        cards: [
          { h: '속사식 파동포 = 가운데부터 바깥으로 네 고리, 두 번 → 두 번째에 팔 유닛 세 개씩 두 차례 + 개인 넷 · 쉐어 둘 → 먼저 터진 팔 자리로 한 칸 안', en: 'Wave Repeater · Sniper Cannon · High-powered Sniper Cannon · Colossal Blow', cast: '속사식 파동포',
            d: [...MARKS, U(FF, [0, -58], { md: '지팡이', gq: 1, out: 'fade' }), CAL(1, 2), ...ARM(TRI, 3, 5, 0), ...ARM(INV, 3, 9, 3), CAL(2, 3), CAL(3, 4), ...FISTC(TRI, 4), CAL(4, 5), ...FISTC(INV, 5), ...SNZ(W1b, 5)],
            cap: '속사식 파동포 = 반지름 6m 원 → 6~12m → 12~18m → 18~24m 고리가 2초 간격으로, 이것이 두 번 · 첫 번째에는 우선순위대로 한 줄로 서서 디버프 확인: 「저격식 파동포」 표적 넷 = 둘레 6m 개인 / 「저격식 고출력 파동포」 표적 둘 = 표적 없는 사람과 둘씩 쉐어 · 「광역 폭파」 = 팔 유닛이 둘레 11m를 터뜨림(발판에 보이는 여섯 가운데 세 개씩 두 차례) · 그림은 북쪽 팔이 먼저(정삼각) 터지는 경우와 두 번째 고리 묶음',
            start: { T1: [-24, -40], T2: [24, -40], D1: [-20, -28], D2: [20, -28], H1: [-12, 20], H2: [12, 20], D3: [-32, -8], D4: [32, -8] },
            steps: [
              '[줄서기] F를 처치하면 T1 · T2 · H1 · H2 · D1 · D2 · D3 · D4 순서로 서쪽부터 나란히: 디버프가 뜨면 양옆을 보고 순서를 확인.',
              '[속사식 파동포] 가운데 원부터 터지기 시작: 개인 넷(예시 T1 · H2 · D1 · D4), 쉐어 둘(H1 · D3), 표적 없음 둘(T2 · D2).',
              '[대기] 팔 유닛 여섯이 나타남: 개인 넷은 옆과 남쪽 바깥, 쉐어 두 쌍은 북쪽 바깥에서 가장자리 가까이.',
              '[광역 폭파] 북쪽을 포함한 세 팔이 먼저 터짐: 셋째 고리와 함께 피하며 가장자리에서 기다림.',
              '[저격식 파동포] 방금 터진 팔 자리로 한 칸 안쪽: 개인 넷은 따로, H1 · T2 / D3 · D2는 둘씩 쉐어 · 넷째 고리와 나머지 세 팔을 피함.'
            ],
            seq: [
              { s: '서쪽부터', mv: Object.fromEntries(['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'].map((r, i) => [r, [-77 + 22 * i, 42]])), dur: 2.4, tint: CYB, mk: [] },
              Object.assign({ s: '디버프 확인', cast: '속사식 파동포', by: RA }, LM(SNP)),
              Object.assign({ s: '가장자리에서 대기', mv: Object.assign({}, W1, { T1: [[-88, 20], W1.T1], T2: [[-78, 30], [-88, -30], W1.T2], H1: [[-50, 36], [-86, -18], W1.H1], H2: [[-20, 70], W1.H2], D2: [[78, 40], [90, -26], W1.D2], D3: [[80, 34], [88, -16], W1.D3], D4: [[90, 16], W1.D4] }), dur: 3 }, LM(SNP)),
              Object.assign({ s: '세 팔 먼저', cast: '광역 폭파', by: RA }, LM(SNP)),
              Object.assign({ s: '한 칸 안쪽', cast: '저격식 파동포', by: RA, mv: Object.assign({}, W1b) }, LM(SNP))
            ],
            roles: R0({ T1: ['개인(예시)', '서쪽'], H2: ['개인(예시)', '남서쪽'], D1: ['개인(예시)', '남동쪽'], D4: ['개인(예시)', '동쪽'], H1: ['쉐어(예시)', '북서쪽'], T2: ['표적 없음', 'H1과 쉐어'], D3: ['쉐어(예시)', '북동쪽'], D2: ['표적 없음', 'D3과 쉐어'] }),
            fx: [['d', '저격식 파동포 표적', '네 명', '', '둘레 6m · 혼자'], ['d', '저격식 고출력 파동포 표적', '두 명', '', '표적 없는 사람과 둘이']],
            sw: { 4: '먼저 터진 팔 자리와 셋째 고리 자리는 한 번 터진 뒤라 안전함.' },
            kp: ['개인 = 옆 · 남쪽 / 쉐어 = 북쪽', '먼저 터진 팔 자리로 한 칸 안'] },

          { h: '남쪽 팔이 먼저(역삼각)면 기다리는 자리만 바뀜: 쉐어는 북쪽 한가운데, 개인은 옆 아래 → 똑같이 한 칸 안으로', en: 'Colossal Blow (inverted) · Wave Repeater', cast: '광역 폭파',
            d: [...MARKS, ...ARM(INV, 1, 3, 0), ...ARM(TRI, 1, 4, 3), CAL(2, 1), CAL(3, 2), ...FISTC(INV, 2), CAL(4, 3), ...FISTC(TRI, 3), ...SNZ(W2b, 3), U(OM, C0, Object.assign({ sq: 4 }, FO))],
            cap: '앞 카드와 같은 기믹의 다른 경우 · 팔 유닛은 정삼각(북 · 남동 · 남서) 또는 역삼각(남 · 북동 · 북서) 순서로 세 개씩 터짐 → 가장자리에서 두 팔 사이에 서 있다가 먼저 터진 팔 쪽으로 들어가면 됨 · 다 끝나면 최종형 오메가가 가운데에 나타남',
            start: W1b,
            steps: [
              '[역삼각이면] 처음부터 자리를 다르게: 쉐어 두 쌍은 북쪽 한가운데 양옆, 개인 넷은 옆 아래와 남동 · 남서 바깥.',
              '[광역 폭파] 남쪽을 포함한 세 팔이 먼저 터짐: 가장자리에서 셋째 고리까지 피함.',
              '[저격식 파동포] 방금 터진 팔 자리로 한 칸 안쪽: 쉐어는 북서 · 북동, 개인은 옆 위와 남쪽.',
              '[오메가] 최종형 오메가 등장: 가운데로 모여 회복하고 T1이 북쪽을 보게 잡음.'
            ],
            seq: [
              Object.assign({ s: '대기 자리', mv: Object.assign({}, W2, { T1: [[-94, 10], W2.T1], H2: [[-66, 60], W2.H2], D1: [[66, 60], W2.D1], D4: [[94, 10], W2.D4] }), dur: 2 }, LM(SNP)),
              Object.assign({ s: '세 팔 먼저', cast: '광역 폭파', by: RA }, LM(SNP)),
              Object.assign({ s: '한 칸 안쪽', cast: '저격식 파동포', by: RA, mv: Object.assign({}, W2b) }, LM(SNP)),
              { s: '등장', mv: { T1: [0, -34], T2: [26, -22], D1: [24, 14], D2: [-24, 14], H1: [-15, 42], H2: [15, 42], D3: [-44, 30], D4: [44, 30] }, dur: 2.4, face: 0, tint: CYB, mk: [] }
            ],
            roles: R0({ T1: ['개인', '서쪽 아래 → 위'], H2: ['개인', '남서 → 남'], D1: ['개인', '남동 → 남'], D4: ['개인', '동쪽 아래 → 위'], H1: ['쉐어', '북 → 북서'], T2: ['H1과 쉐어', ''], D3: ['쉐어', '북 → 북동'], D2: ['D3과 쉐어', ''] }),
            kp: ['두 팔 사이에서 대기', '먼저 터진 쪽으로 한 칸'] },

          { h: '헬로 월드 = 역할 넷을 둘씩 → 「광역 → 먼 줄 → 분배 → 가까운 줄」 순서로 네 바퀴 · 첫 바퀴에 자기가 어디서 시작하는지만 확인', en: 'Hello, World · Latent Defect 1', cast: '헬로 월드',
            d: [...MARKS, U(OM, C0, FO), ...TWR(3, 6), ...HEX('A', 'B', 4), HTE('D', [-13, 48], 0, 3, 4, CY), HTE('D', [-86, 28], 0, 5, 5, CY), HTE('C', [-82, -28], 0, 4, 5, PNK), ...HTW('A', 'B', 6)],
            cap: '헬로 월드 = 강한 전체 공격 + 디버프 · 네 역할(그림의 색 탑은 예시 — 두 색이 반대로 나올 수 있음): 광역 = 「치명적 오류: 광역」 둘레 20m + 빨강 「전이」(H1 · D1) / 분배 = 「치명적 오류: 분배」 둘레 5m를 둘이서 + 파랑 「성능」(T1 · D3) / 잠재 = 「잠재적 오류」 + 가까운 줄(T2 · D2) / 없음 = 먼 줄(H2 · D4) · 빨강 탑 둘 + 파랑 탑 둘 → 같은 색 디버프를 가진 사람이 그 색 탑 안에서 터뜨려야 함 · 전이 · 성능은 닿으면 옆 사람에게 옮음 · 잠재적 오류가 끝나기 전에 광역이나 분배를 맞아야 함(못 맞으면 쓰러짐)',
            start: { T1: [0, -34], T2: [26, -22], D1: [24, 14], D2: [-24, 14], H1: [-15, 42], H2: [15, 42], D3: [-44, 30], D4: [44, 30] },
            steps: [
              '[헬로 월드] 큰 전체 공격: 경감하고 디버프를 읽을 준비.',
              '[역할 확인] 광역 H1 · D1 / 분배 T1 · D3 / 잠재 T2 · D2 / 없음 H2 · D4(예시): 같은 역할끼리 왼쪽 · 오른쪽을 나눔.',
              '[자리] 광역은 빨강 탑 바깥 끝, 잠재는 그 바로 옆 바깥: 분배와 없음은 두 파랑 탑 사이에 나란히.',
              '[잠재적 오류] 광역 20m와 분배 5m가 함께 터짐: 잠재 T2 · D2는 광역을, 없음 H2 · D4는 분배를 일부러 맞음 → 다음 바퀴의 디버프가 됨.',
              '[옮기고 끊기] 광역 H1 · D1은 빨강 탑, 분배 T1 · D3은 파랑 탑 가운데로: 곁을 지나며 전이 · 성능을 넘김 · H2 · D4는 바깥으로 벌려 먼 줄을 끊음.',
              '[가까운 줄] H1 · D1과 T1 · D3이 탑 안에서 혼자 터뜨림: 모두 비킨 뒤 T2 · D2가 북쪽 가운데에서 만나 가까운 줄을 끊음.'
            ],
            seq: [
              { s: '전체 공격', cast: '헬로 월드', by: OM, face: 0, tint: CYB, mk: [] },
              Object.assign({ s: '역할 넷', mv: { H1: [-20, 30], T1: [-34, 14], T2: [-34, -14], H2: [-14, 56], D1: [20, 30], D3: [34, 14], D2: [34, -14], D4: [14, 56] }, dur: 2.2, face: 0 }, HMK({ '광역|#e0503a': 'A', '분배|#4a90e0': 'B', '잠재|#9a5ad0': 'C', '없음|#5ac8ff': 'D' })),
              Object.assign({ s: '탑 넷', mv: HP({ 광역: 'A', 바깥: 'C', 분배: 'B', 사이: 'D' }), dur: 2.4, face: 0 }, HMK({ '광역|#e0503a': 'A', '분배|#4a90e0': 'B' })),
              Object.assign({ s: '20m + 5m', cast: '잠재적 오류', by: OM, face: 0 }, HMK({ '광역|#e0503a': 'A', '분배|#4a90e0': 'B' })),
              Object.assign({ s: '옮기고 먼 줄', mv: HP({ 빨탑: 'A', 옆: 'C', 파탑: 'B', 먼줄: 'D' }), dur: 2, face: 0 }, HMK({ '먼줄|#5ac8ff': 'D' })),
              Object.assign({ s: '탑 → 가까운 줄', mv: HP({ 가까운줄: 'C' }), dur: 2, face: 0 }, HMK({ '가까운줄|#e070b0': 'C' }))
            ],
            roles: R0({ H1: ['광역(예시)', '1바퀴'], D1: ['광역(예시)', '1바퀴'], T1: ['분배(예시)', '1바퀴'], D3: ['분배(예시)', '1바퀴'], T2: ['잠재(예시)', '가까운 줄'], D2: ['잠재(예시)', '가까운 줄'], H2: ['없음(예시)', '먼 줄'], D4: ['없음(예시)', '먼 줄'] }),
            fx: [['d', '잠재적 오류', '두 명 → 돌아가며', '', '시간 안에 광역이나 분배를 맞아야 함'], ['d', '오류 징후: 전이 · 성능', '두 명씩 → 돌아가며', '', '같은 색 탑 안에서 터뜨림'], ['d', '연쇄 오류: 근거리 · 원거리', '두 쌍', '', '붙거나 멀어져야 끊김']],
            sw: { 5: '줄이 둘 다 한꺼번에 끊기면 전체 피해가 겹쳐 쓰러지므로, 먼 줄 → 가까운 줄 순서로 사이를 둠.' },
            kp: ['광역 → 먼 줄 → 분배 → 가까운 줄', '먼 줄 먼저 · 가까운 줄 나중'] },

          { h: '둘째 바퀴 = 방금 광역을 맞은 T2 · D2가 광역 · 광역이었던 H1 · D1은 먼 줄 · 분배였던 T1 · D3은 가까운 줄', en: 'Latent Defect 2', cast: '잠재적 오류',
            d: [...MARKS, U(OM, C0, FO), ...TWR(1, 4), ...HEX('C', 'D', 2), HTE('A', [-13, 48], 0, 1, 2, CY), HTE('A', [-86, 28], 0, 3, 3, CY), HTE('B', [-82, -28], 0, 2, 3, PNK), ...HTW('C', 'D', 4)],
            cap: '한 바퀴마다 역할이 한 칸씩 돌아감: 광역 → 먼 줄 → 분배 → 가까운 줄 → 광역 · 앞 바퀴에서 광역을 맞은 사람이 광역을, 분배를 맞은 사람이 분배를 이어받음 · 자리는 언제나 같음: 광역 = 광역 색 탑의 바깥 끝 / 가까운 줄 = 그 옆 바깥 / 분배 · 먼 줄 = 다른 색 두 탑 사이 · 탑 자리와 색은 바퀴마다 다시 정해지므로 색을 보고 찾아감',
            start: HP({ 빨탑: 'A', 가까운줄: 'C', 파탑: 'B', 먼줄: 'D' }),
            steps: [
              '[자리] 광역 T2 · D2는 빨강 탑 바깥 끝, 분배 H2 · D4는 파랑 탑 사이: 먼 줄 H1 · D1이 분배 옆, 가까운 줄 T1 · D3이 광역 옆.',
              '[잠재적 오류] 광역과 분배가 터짐: T1 · D3은 광역을, H1 · D1은 분배를 맞음.',
              '[옮기고 끊기] T2 · D2와 H2 · D4가 탑 가운데로 들어가며 넘김: H1 · D1이 양옆으로 멀어져 먼 줄을 끊음.',
              '[가까운 줄] 탑 안에서 혼자 터뜨림: 이어서 T1 · D3이 북쪽 가운데에서 붙어 가까운 줄을 끊음.'
            ],
            seq: [
              Object.assign({ s: '한 칸씩', mv: Object.assign(HP({ 광역: 'C', 바깥: 'B', 분배: 'D', 사이: 'A' }), { H1: [[-22, 4], [-13, 48]], D1: [[22, 4], [13, 48]], T1: [[-84, 20], [-82, -28]], D3: [[84, 20], [82, -28]] }), dur: 2.6, face: 0 }, HMK({ '광역|#e0503a': 'C', '분배|#4a90e0': 'D', '먼줄|#5ac8ff': 'A', '가까운줄|#e070b0': 'B' })),
              Object.assign({ s: '20m + 5m', cast: '잠재적 오류', by: OM, face: 0 }, HMK({ '광역|#e0503a': 'C', '분배|#4a90e0': 'D' })),
              Object.assign({ s: '옮기고 먼 줄', mv: HP({ 빨탑: 'C', 옆: 'B', 파탑: 'D', 먼줄: 'A' }), dur: 2, face: 0 }, HMK({ '먼줄|#5ac8ff': 'A' })),
              Object.assign({ s: '탑 → 가까운 줄', mv: HP({ 가까운줄: 'B' }), dur: 2, face: 0 }, HMK({ '가까운줄|#e070b0': 'B' }))
            ],
            roles: R0({ H1: ['먼 줄', '2바퀴'], D1: ['먼 줄', '2바퀴'], T1: ['가까운 줄', '2바퀴'], D3: ['가까운 줄', '2바퀴'], T2: ['광역', '2바퀴'], D2: ['광역', '2바퀴'], H2: ['분배', '2바퀴'], D4: ['분배', '2바퀴'] }),
            sw: { 0: '방금 탑에서 터뜨린 사람은 같은 색에 잠깐 면역이라 반대쪽 색 탑으로 건너감.' },
            kp: ['맞은 것이 다음 내 역할', '자리는 항상 같음'] },

          { h: '셋째 바퀴 = T1 · D3 광역 · T2 · D2 먼 줄 · H1 · D1 분배 · H2 · D4 가까운 줄 — 순서만 한 칸 더', en: 'Latent Defect 3', cast: '잠재적 오류',
            d: [...MARKS, U(OM, C0, FO), ...TWR(1, 4), ...HEX('B', 'A', 2), HTE('C', [-13, 48], 0, 1, 2, CY), HTE('C', [-86, 28], 0, 3, 3, CY), HTE('D', [-82, -28], 0, 2, 3, PNK), ...HTW('B', 'A', 4)],
            cap: '바퀴가 거듭될수록 맞은 피해가 쌓이므로 세 번째부터 광역 치유를 더 아낌없이 씀 · 두 줄이 끊길 때마다 전체 피해가 들어오므로 먼 줄이 끊기고 HP가 찬 것을 본 뒤 가까운 줄을 끊음',
            start: HP({ 빨탑: 'C', 가까운줄: 'B', 파탑: 'D', 먼줄: 'A' }),
            steps: [
              '[자리] 광역 T1 · D3은 빨강 탑 바깥 끝, 분배 H1 · D1은 파랑 탑 사이: 먼 줄 T2 · D2가 분배 옆, 가까운 줄 H2 · D4가 광역 옆.',
              '[잠재적 오류] 광역과 분배가 터짐: H2 · D4는 광역을, T2 · D2는 분배를 맞음.',
              '[옮기고 끊기] T1 · D3과 H1 · D1이 탑 가운데로 들어가며 넘김: T2 · D2가 양옆으로 멀어져 먼 줄을 끊음.',
              '[가까운 줄] 탑 안에서 혼자 터뜨림: 이어서 H2 · D4가 북쪽 가운데에서 붙어 가까운 줄을 끊음.'
            ],
            seq: [
              Object.assign({ s: '한 칸씩', mv: Object.assign(HP({ 광역: 'B', 바깥: 'D', 분배: 'A', 사이: 'C' }), { T2: [[-22, 4], [-13, 48]], D2: [[22, 4], [13, 48]], H2: [[-84, 20], [-82, -28]], D4: [[84, 20], [82, -28]] }), dur: 2.6, face: 0 }, HMK({ '광역|#e0503a': 'B', '분배|#4a90e0': 'A', '먼줄|#5ac8ff': 'C', '가까운줄|#e070b0': 'D' })),
              Object.assign({ s: '20m + 5m', cast: '잠재적 오류', by: OM, face: 0 }, HMK({ '광역|#e0503a': 'B', '분배|#4a90e0': 'A' })),
              Object.assign({ s: '옮기고 먼 줄', mv: HP({ 빨탑: 'B', 옆: 'D', 파탑: 'A', 먼줄: 'C' }), dur: 2, face: 0 }, HMK({ '먼줄|#5ac8ff': 'C' })),
              Object.assign({ s: '탑 → 가까운 줄', mv: HP({ 가까운줄: 'D' }), dur: 2, face: 0 }, HMK({ '가까운줄|#e070b0': 'D' }))
            ],
            roles: R0({ H1: ['분배', '3바퀴'], D1: ['분배', '3바퀴'], T1: ['광역', '3바퀴'], D3: ['광역', '3바퀴'], T2: ['먼 줄', '3바퀴'], D2: ['먼 줄', '3바퀴'], H2: ['가까운 줄', '3바퀴'], D4: ['가까운 줄', '3바퀴'] }),
            kp: ['맞은 것이 다음 내 역할', 'HP를 채우고 가까운 줄'] },

          { h: '넷째 바퀴만 다름 = 가까운 줄은 광역을 맞으러 가지 않고 분배 쪽 뒤에서 끊음 → 여덟 명이 모두 끝나면 치명적인 오류를 버팀', en: 'Latent Defect 4 · Critical Error', cast: '잠재적 오류',
            d: [...MARKS, U(OM, C0, FO), ...TWR(1, 4), ...HEX('D', 'C', 2), HTE('B', [-13, 48], 0, 1, 2, CY), HTE('B', [-86, 28], 0, 3, 3, CY), HTE('A', [-14, 78], 0, 2, 3, PNK), ...HTW('D', 'C', 4)],
            cap: '네 번째에는 다음에 넘겨받을 사람이 없음 → 이미 광역 역할을 한 H1 · D1이 광역 근처로 가면 안 됨: 분배 쪽 바깥(파랑 탑 사이 남쪽 끝)에 모여 가까운 줄만 끊음 · 모두 끝난 뒤 「치명적인 오류」 = 강한 전체 공격: 헬로 월드를 끝까지 마친 표시(오류 수정)가 하나라도 빠졌으면 다시 터져 전멸',
            start: HP({ 빨탑: 'B', 가까운줄: 'D', 파탑: 'A', 먼줄: 'C' }),
            steps: [
              '[자리] 마지막 광역 H2 · D4는 빨강 탑 바깥 끝, 분배 T2 · D2는 파랑 탑 사이: 먼 줄 T1 · D3이 분배 옆, 가까운 줄 H1 · D1은 남쪽 끝.',
              '[잠재적 오류] 광역은 아무도 함께 맞지 않음: 분배는 T1 · D3이 함께 맞음.',
              '[옮기고 끊기] H2 · D4와 T2 · D2가 탑 가운데로: T1 · D3이 양옆으로 멀어져 먼 줄을 끊음.',
              '[가까운 줄] 탑 안에서 혼자 터뜨림: 이어서 H1 · D1이 남쪽 끝에서 붙어 마지막 가까운 줄을 끊음.',
              '[치명적인 오류] 가운데로 모여 강한 전체 공격을 버팀: 경감을 모으고 바로 회복.'
            ],
            seq: [
              Object.assign({ s: '마지막 자리', mv: Object.assign(HP({ 광역: 'D', 분배: 'C', 사이: 'B', 뒤: 'A' }), { T1: [[-22, 4], [-13, 48]], D3: [[22, 4], [13, 48]], T2: [[-70, 52], [-30, 48]], D2: [[70, 52], [30, 48]] }), dur: 2.6, face: 0 }, HMK({ '광역|#e0503a': 'D', '분배|#4a90e0': 'C', '먼줄|#5ac8ff': 'B', '가까운줄|#e070b0': 'A' })),
              Object.assign({ s: '20m + 5m', cast: '잠재적 오류', by: OM, face: 0 }, HMK({ '광역|#e0503a': 'D', '분배|#4a90e0': 'C' })),
              Object.assign({ s: '옮기고 먼 줄', mv: HP({ 빨탑: 'D', 파탑: 'C', 먼줄: 'B' }), dur: 2, face: 0 }, HMK({ '먼줄|#5ac8ff': 'B' })),
              Object.assign({ s: '탑 → 가까운 줄', mv: HP({ 뒤끝: 'A' }), dur: 1.6, face: 0 }, HMK({ '가까운줄|#e070b0': 'A' })),
              { s: '버티기', cast: '치명적인 오류', by: OM, mv: { T1: [0, -34], T2: [26, -22], D1: [24, 14], D2: [-24, 14], H1: [-15, 42], H2: [15, 42], D3: [-44, 30], D4: [44, 30] }, dur: 2.4, face: 0, tint: DARK, mk: [] }
            ],
            roles: R0({ H1: ['가까운 줄', '남쪽 끝'], D1: ['가까운 줄', '남쪽 끝'], T1: ['먼 줄', '4바퀴'], D3: ['먼 줄', '4바퀴'], T2: ['분배', '4바퀴'], D2: ['분배', '4바퀴'], H2: ['광역', '4바퀴'], D4: ['광역', '4바퀴'] }),
            sw: { 0: '잠재적 오류를 이미 다 지운 사람이 광역을 또 맞으면 필요 없는 디버프가 다시 옮아 전멸로 이어짐.' },
            kp: ['4바퀴 가까운 줄 = 분배 쪽 뒤', '치명적인 오류 = 경감'] },

          { h: '감지식 파동포 = 오메가와 화면 셋이 저마다 한쪽의 가까운 두 명에게 7m 원 → 여덟 명이 정확히 한 번씩 → 이온 유출 전에 처치', en: 'Oversampled Wave Cannon · Ion Efflux', cast: '감지식 파동포',
            d: [...MARKS, U(OM, C0, FO), CQ(C0, 270, 180, 34, 1, 'shade', 3, { c: CY }), CQ([45, -55], 90, 180, 22, 3, 'shade', 3, { c: YEL }), CQ([65, -22], 0, 180, 22, 3, 'shade', 3, { c: YEL }), CQ([65, 22], 180, 180, 22, 3, 'shade', 3, { c: YEL }), ...Object.entries({ T2: [45, -55], H2: [65, -22], D3: [65, 22], T1: [8, -78], H1: [-20, 0], D1: [-58, 0], D2: [8, 40], D4: [8, 80] }).map(([r, p]) => HIT(p, 35, 4, { on: r, c: '#5aa8f0' }))],
            cap: '오메가가 왼쪽 또는 오른쪽 가슴에 화면을 켬(그림은 서쪽 예시) · 같은 때 세 명에게도 화면 디버프 = 자기 몸의 왼쪽이나 오른쪽을 비춤 → 화면마다 비추는 쪽에서 가까운 두 명에게 둘레 7m 공격 · 넷 × 2명 = 여덟 명이 한 번씩 → 두 번 맞으면 쓰러짐 · 화면이 있는 사람은 오메가 화면의 반대쪽(동쪽)에, 나머지 다섯은 가운데 줄과 화면 쪽에 섬 · 화면 사람은 자기 화면이 어느 쪽인지 보고 몸을 돌려 방향을 맞춤 · 「이온 유출」 = 시전이 끝나면 전멸',
            start: { T1: [0, -34], T2: [26, -22], D1: [24, 14], D2: [-24, 14], H1: [-15, 42], H2: [15, 42], D3: [-44, 30], D4: [44, 30] },
            steps: [
              '[감지식 파동포] 오메가 가슴의 화면이 켜진 쪽을 확인: 그림은 서쪽.',
              '[화면 셋] 화면 디버프 T2 · H2 · D3(예시)은 동쪽에 위 · 가운데 · 아래로: 나머지 다섯은 북쪽 끝부터 차례로 자기 자리.',
              '[몸 돌리기] 화면 셋은 비출 방향을 맞춤: T2는 동쪽, H2는 북쪽, D3은 남쪽을 비춤(그림은 셋 다 오른쪽 화면).',
              '[감지식 파동포] 여덟 명에게 둘레 7m가 한 번씩: 서로 7m 넘게 떨어져 있으면 끝.',
              '[이온 유출] 시전이 끝나면 전멸: 그 전에 처치하면 4단계.'
            ],
            seq: [
              { s: '서쪽 화면', cast: '감지식 파동포', by: OM, face: 0, mk: [] },
              { s: '화면 셋 = 동쪽', mv: { T2: [45, -55], H2: [[40, 24], [65, -22]], D3: [[-10, 52], [40, 44], [65, 22]], T1: [8, -78], H1: [[-34, 20], [-20, 0]], D1: [[0, 28], [-34, 20], [-58, 0]], D2: [8, 40], D4: [[40, 60], [8, 80]] }, dur: 2.8, face: 0, mk: ['T2', 'H2', 'D3'], mkc: YEL },
              { s: '몸 방향', face: 0, pface: { T2: 0, H2: 270, D3: 90 }, mk: ['T2', 'H2', 'D3'], mkc: YEL },
              { s: '한 명씩 한 번', cast: '감지식 파동포', by: OM, face: 0, mk: [] },
              { s: '처치', cast: '이온 유출', by: OM, face: 0, tg: TGT(OM), mv: { T1: [0, -34], T2: [26, -22], D1: [24, 14], D2: [-24, 14], H1: [-15, 42], H2: [15, 42], D3: [44, 30], D4: [-44, 30] }, dur: 2, mk: [] }
            ],
            roles: R0({ T2: ['화면 1(예시)', '북동 안쪽 · 동쪽'], H2: ['화면 2(예시)', '동쪽 위 · 북쪽'], D3: ['화면 3(예시)', '동쪽 아래 · 남쪽'], T1: ['나머지 1', '북쪽 끝'], H1: ['나머지 2', '오메가 옆 서쪽'], D1: ['나머지 3', '서쪽'], D2: ['나머지 4', '남쪽 안쪽'], D4: ['나머지 5', '남쪽 끝'] }),
            fx: [['d', '감지식 파동포(왼쪽 · 오른쪽)', '세 명', '', '몸의 그쪽에서 가까운 두 명에게 7m']],
            sw: { 2: '화면은 몸을 기준으로 왼쪽 · 오른쪽이라, 오른쪽 화면이면 비출 방향의 왼쪽을 바라봐야 함.' },
            kp: ['화면 셋 = 오메가 화면 반대쪽', '7m씩 벌리기'] }
        ] },

      { id: 'top4', name: '4단계 최종형 오메가', color: '#2a5a9a',
        wake: '「개인 직선 → 쉐어 직선」을 세 번 하고 끝나는 짧은 단계. 쉐어 표식이 한쪽에 몰렸을 때 누가 건너가는지만 정해 두면 됨. 마지막 블루 스크린 전에 HP를 20% 아래로 깎아야 5단계로 넘어감.',
        cards: [
          { h: '파동포 = 여덟 명에게 직선 → 같은 자리에 한 번 더 → 그 사이 C징 양옆으로 뛰어 네 명씩 쉐어', en: 'Wave Cannon 1 · Wave Cannon Stack 1', cast: '파동포',
            d: [...MARKS, U(OM, C0, FO), ...WV8(2), ...WV8B(3), ...SHL(Q1, 'H1', 'H2', 3)],
            cap: '개인 파동포 = 여덟 명 모두에게 폭 6m 직선 → 약 5초 뒤 같은 자리에 직선이 한 번 더 · 그 사이 두 명에게 쉐어 직선 표식 → C징 양옆에서 네 명씩 · 자리: 탱커 = 4징 · 1징과 D징 · B징 사이 / 원거리 = D징 · B징 / 힐러 = 그 아래 / 근거리 = 3징 · 2징 · 쉐어 표식은 예시(H1 · H2)',
            start: { T1: [0, -34], T2: [26, -22], D1: [24, 14], D2: [-24, 14], H1: [-15, 42], H2: [15, 42], D3: [44, 30], D4: [-44, 30] },
            steps: [
              '[산개] 이온 유출 전에 넘기면 바로 이어짐: 서쪽은 위부터 T1 · D3 · H1 · D1, 동쪽은 T2 · D4 · H2 · D2.',
              '[파동포] 여덟 명에게 직선: 서로 겹치지 않게 제자리에서 맞음 · 쉐어 표식 둘이 누구인지 확인.',
              '[파동포] 같은 자리에 두 번째 직선이 오기 전에 C징 양옆으로: 서쪽 넷은 H1, 동쪽 넷은 H2와 쉐어.'
            ],
            seq: [
              { s: '좌우 네 명씩', mv: Object.assign({}, S4, { D3: [[34, 50], [-30, 44], S4.D3], D4: [[-34, 50], [30, 44], S4.D4], D1: [[14, 40], [-20, 46], S4.D1], D2: [[-14, 34], [22, 46], S4.D2], T1: [[-20, -34], S4.T1] }), dur: 3, face: 0, mk: [] },
              { s: '개인', cast: '파동포', by: OM, face: 0, mk: ['H1', 'H2'], mkc: ORA },
              { s: 'C징 양옆 쉐어', cast: '파동포', by: OM, mv: Q1, dur: 2, face: 0, mk: ['H1', 'H2'], mkc: ORA }
            ],
            roles: R0({ T1: ['서쪽 첫째', ''], D3: ['서쪽 둘째', ''], H1: ['서쪽 셋째', '회복'], D1: ['서쪽 넷째', ''], T2: ['동쪽 첫째', ''], D4: ['동쪽 둘째', ''], H2: ['동쪽 셋째', '회복'], D2: ['동쪽 넷째', ''] }),
            sw: { 2: '같은 자리에 직선이 다시 오므로, 쉐어가 뜨지 않은 사람도 자리를 반드시 비워야 함.' },
            kp: ['맞자마자 C징 양옆', '서쪽 넷 · 동쪽 넷'] },

          { h: '둘째 = 속사식 파동포가 함께 시작 → 과녁 밖에서 직선을 맞고 바로 안으로 → 쉐어 둘이 한쪽이면 아래 사람이 건너가고 반대쪽 근거리가 채움', en: 'Wave Repeater · Wave Cannon 2 · Wave Cannon Stack 2', cast: '속사식 파동포',
            d: [...MARKS, U(OM, C0, FO), CAL(1, 1), CAL(2, 2), ...WV8(2), CAL(3, 3), CAL(4, 4), ...WV8B(5), ...SHL(Q2, 'T1', 'H1', 5)],
            cap: '속사식 파동포는 3단계와 같은 네 고리(안쪽부터 2초 간격) · 둘째 고리가 터지는 순간 개인 직선이 함께 오므로 과녁 바깥 끝에서 맞고, 셋째 고리 전에 안으로 들어감 · 쉐어 둘이 서쪽에 몰리면: 아래쪽 표식 사람이 동쪽으로, 동쪽 근거리 D2가 서쪽으로 / 동쪽에 몰리면: 아래쪽 표식 사람이 서쪽으로, D1이 동쪽으로 · 그림은 T1 · H1이 모두 서쪽인 예시',
            start: Q1,
            steps: [
              '[속사식 파동포] 산개 자리로 돌아가며 과녁 밖에 섬: 가운데 원이 먼저 터짐.',
              '[파동포] 둘째 고리와 동시에 여덟 명에게 직선: 고리에 닿지 않게 과녁 바깥에서 맞음.',
              '[안으로] 직선을 맞자마자 과녁 안쪽으로: 셋째 고리를 지나쳐 피함.',
              '[속사식 파동포] 바깥쪽 넷째 고리까지 안에서 기다림: 쉐어 표식이 서쪽에 둘(T1 · H1)인 것을 확인.',
              '[파동포] H1이 동쪽, D2가 서쪽으로 건너가 다시 네 명씩: 같은 자리 두 번째 직선을 피하며 쉐어.'
            ],
            seq: [
              { s: '과녁 밖', cast: '속사식 파동포', by: OM, mv: S4, dur: 1.8, face: 0, mk: [] },
              { s: '개인 + 고리', cast: '파동포', by: OM, face: 0, mk: [] },
              { s: '안쪽으로', cast: '속사식 파동포', by: OM, mv: PUL(S4, 0.62), dur: 1.4, face: 0, mk: [] },
              { s: '안에서 대기', face: 0, tint: CYB, mk: ['T1', 'H1'], mkc: ORA },
              { s: 'H1 ↔ D2', cast: '파동포', by: OM, mv: Object.assign({}, Q2, { H1: [[-10, 40], Q2.H1], D2: [[10, 34], [-8, 40], Q2.D2] }), dur: 2.2, face: 0, mk: ['T1', 'H1'], mkc: ORA }
            ],
            roles: R0({ T1: ['서쪽 첫째', '쉐어(예시)'], D3: ['서쪽 둘째', ''], H1: ['서쪽 셋째', '동쪽으로(예시)'], D1: ['서쪽 넷째', '동쪽 몰림이면 이동'], T2: ['동쪽 첫째', ''], D4: ['동쪽 둘째', ''], H2: ['동쪽 셋째', ''], D2: ['동쪽 넷째', '서쪽 몰림이면 이동'] }),
            sw: { 2: '둘째 고리는 한 번 터진 뒤라 안전하고, 셋째 고리는 산개 자리를 덮음.' },
            kp: ['과녁 밖에서 맞고 안으로', '서쪽 몰림 = D2 · 동쪽 몰림 = D1'] },

          { h: '셋째 = 쉐어를 맞은 뒤 바로 들어가지 말고 둘째 고리가 터진 다음 안으로 → 블루 스크린 전에 HP 20% 아래', en: 'Wave Cannon 3 · Wave Repeater · Blue Screen', cast: '블루 스크린',
            d: [...MARKS, U(OM, C0, FO), ...WV8(1), CAL(1, 2), ...WV8B(2), ...SHL(Q3, 'D4', 'H2', 2), CAL(2, 3), CAL(3, 4), CAL(4, 5)],
            cap: '이번에는 고리가 쉐어와 함께 시작됨 → 쉐어는 과녁 바깥에서 맞고, 둘째 고리(6~12m)가 터질 때까지 그대로 기다렸다가 안으로 · 그림은 쉐어 둘이 동쪽(D4 · H2)인 예시: H2가 서쪽, D1이 동쪽으로 · 「블루 스크린」 = HP가 20% 아래면 강한 전체 공격 뒤 5단계, 20% 이상이면 전멸',
            start: Q2,
            steps: [
              '[파동포] 산개 자리로 돌아가 세 번째 개인 직선: 쉐어 표식이 동쪽에 둘(D4 · H2)인 것을 확인.',
              '[파동포] H2가 서쪽, D1이 동쪽으로 건너가 쉐어: 가운데 원이 함께 터짐.',
              '[대기] 둘째 고리가 터질 때까지 바깥에서 멈춤: 먼저 들어가면 맞음.',
              '[속사식 파동포] 둘째 고리가 터지자마자 안쪽으로: 셋째 고리를 피함.',
              '[속사식 파동포] 넷째 고리가 바깥에서 터질 때까지: 안쪽에 그대로 머물며 공격.',
              '[블루 스크린] HP 20% 아래면 강한 전체 공격으로 끝나고 5단계 시작: 경감과 회복 준비.'
            ],
            seq: [
              { s: '개인', cast: '파동포', by: OM, mv: Object.assign({}, S4, { H1: [[6, 46], [-24, 44], S4.H1], D2: [[-6, 42], [24, 44], S4.D2] }), dur: 2, face: 0, mk: ['D4', 'H2'], mkc: ORA },
              { s: 'H2 ↔ D1', cast: '파동포', by: OM, mv: Object.assign({}, Q3, { H2: [[30, 44], [-8, 42], Q3.H2], D1: [[-20, 36], [8, 40], Q3.D1] }), dur: 2.2, face: 0, mk: ['D4', 'H2'], mkc: ORA },
              { s: '아직 바깥', cast: '속사식 파동포', by: OM, face: 0, mk: [] },
              { s: '이제 안으로', cast: '속사식 파동포', by: OM, mv: { H2: [-20, 46], T1: [-36, 40], D3: [-40, 20], H1: [-22, 32], D4: [20, 46], T2: [36, 40], D1: [22, 32], D2: [40, 20] }, dur: 1.4, face: 0, mk: [] },
              { s: '안에서 대기', face: 0, tint: CYB, tg: TGT(OM), mk: [] },
              { s: '20% 아래', cast: '블루 스크린', by: OM, face: 0, tint: DARK, mv: { T1: [-24, -20], T2: [24, -20], D1: [30, 4], D2: [30, 18], H1: [-14, 40], H2: [14, 44], D3: [-34, 6], D4: [34, 36] }, dur: 1.8, mk: [] }
            ],
            roles: R0({ T1: ['서쪽', '전체 경감'], T2: ['동쪽', '전체 경감'], H1: ['서쪽', '보호막'], H2: ['서쪽으로(예시)', '회복'], D1: ['동쪽으로(예시)', ''], D2: ['동쪽', ''], D3: ['서쪽', ''], D4: ['동쪽 쉐어(예시)', ''] }),
            sw: { 2: '첫 번째 고리 묶음은 먼저 안으로, 두 번째 묶음은 한 번 기다렸다가 안으로 — 순서가 반대임.' },
            kp: ['쉐어 뒤 한 번 멈춤', '20% 아래로'] }
        ] },

      { id: 'top5', name: '5단계 델타', color: '#b0883a',
        wake: '금빛 오메가 M과 싸우며 대형 기믹 세 번(델타 · 시그마 · 오메가)을 지남. 「헬로 월드」를 맞을 때마다 「뒤나미스 고양」이 한 겹씩 쌓이고, 세 번이 끝날 때 여덟 명 모두 3중첩이어야 마지막 맹목적인 믿음을 버팀. 델타에서는 누가 맞아도 괜찮으니 자리만 지킴.',
        cards: [
          { h: '5단계 규칙 = 헬로 월드 네 번 × 6명 = 여덟 명 모두 「뒤나미스 고양」 3중첩 · 태양 광선 두 번 = 탱커 교대 → 델타', en: 'Dynamis · Solar Ray · Run: Delta Version', cast: '코드: ＊＊미＊[델타]',
            d: [...MARKS, GMM(), HIT([0, -30], 25, 2, { on: 'T1' }), HIT([0, -34], 25, 3, { on: 'T2' })],
            cap: '「헬로 월드: 근거리」 · 「헬로 월드: 원거리」 = 시간이 끝나면 대상 둘레 8m 폭발 → 근거리는 가장 가까운 사람, 원거리는 가장 먼 사람에게 4m로 튕기고 거기서 한 번 더 튕김 → 저마다 세 명씩, 한 번에 여섯 명이 맞음 · 맞은 사람은 「뒤나미스 고양」 +1과 잠깐 받는 마법 피해 증가 → 같은 사람이 두 번 맞으면 쓰러짐 · 네 번 = 델타 1 · 시그마 1 · 오메가 2 · 태양 광선 = 1위 어그로에게 5m 강공격 두 번 + 받는 마법 피해 증가 → 교대하거나 무적',
            start: { T1: [-24, -20], T2: [24, -20], D1: [30, 4], D2: [30, 18], H1: [-14, 40], H2: [14, 44], D3: [-34, 6], D4: [34, 36] },
            steps: [
              '[등장] 블루 스크린을 버티면 금빛 오메가 M이 나타남: T1이 북쪽을 보게 잡음.',
              '[태양 광선] 첫 번째는 T1: 둘레 5m라 나머지는 앞을 비움.',
              '[태양 광선] T2가 도발해 두 번째를 받음: T1은 자리를 비켜 줌.',
              '[델타 시전] 아주 아픈 전체 공격과 함께 오메가가 사라짐: 모두 경감 · 이어서 연쇄 오류 디버프 네 쌍.'
            ],
            seq: [
              { s: '금빛 오메가 M', mv: HOME5, dur: 2.4, face: 0, tint: HOLY, mk: [] },
              { s: 'T1', cast: '태양 광선', by: MM, face: 0, mk: ['T1'], mkc: RED },
              { s: 'T2 교대', cast: '태양 광선', by: MM, aggro: 'T2', mv: { T1: [[-24, -30], [-28, -24]], T2: [0, -34] }, dur: 1.6, face: 0, mk: ['T2'], mkc: RED },
              { s: '전체 공격', cast: '코드: ＊＊미＊[델타]', by: MM, tint: HOLY, face: 0, mk: [] }
            ],
            roles: R0({ T1: ['첫 태양 광선', ''], T2: ['둘째 태양 광선', '도발'], H1: ['전체 회복', ''], H2: ['전체 회복', ''], D1: ['공격', ''], D2: ['공격', ''], D3: ['공격', ''], D4: ['공격', ''] }),
            fx: [['b', '뒤나미스 고양', '헬로 월드를 맞은 사람', '', '여덟 명 모두 3중첩이 목표'], ['d', '받는 마법 피해 증가', '헬로 월드 · 태양 광선을 맞은 사람', '', '사라지기 전에는 또 맞지 않기']],
            sw: { 3: '델타가 끝나면 여섯 명이 1중첩, 두 명이 0중첩 → 0중첩 둘은 시그마에서 꼭 맞아야 함.' },
            kp: ['여덟 명 모두 3중첩', '태양 광선 = 교대'] },

          { h: '델타 1 = 1단계 모습 앞에 파란 줄, 3단계 모습 앞에 초록 줄 → 마주 보는 주먹 색이 같으면 안쪽 두 사람이 자리 교환 → 노랑 · 파랑을 겹쳐 지움', en: 'Run: Delta Version · Peripheral Synthesis · Optical Laser · Explosion', cast: '출력',
            d: [...MARKS, U(O1, [0, -112], { face: 180 }), U(O3, [0, 112], { face: 0 }), U(EYE, [114, 0], { face: 270, sq: 1 }), TE('H1', 'D3', DL0.H1, DL0.D3, 1, 9, BLU), TE('T1', 'D1', DL0.T1, DL0.D1, 1, 3, BLU), TE('H2', 'D4', DL0.H2, DL0.D4, 1, 9, GRN), TE('T2', 'D2', DL0.T2, DL0.D2, 1, 9, GRN),
              ...R8.map((r, i) => U(NM(FIST, i), DL0[r], { md: FCOL[r], sq: 2, gq: 5, out: 'fade', nl: 1, sub: 1, face: 180 })), BQ([-100, 0], [100, 0], 80, 5, 'bad', 5)],
            cap: '한쪽에 1단계 모습 오메가, 반대쪽에 3단계 모습 오메가, 옆에 광학 유닛(눈) → 1단계 모습 쪽을 새 12시로 삼음(그림은 북쪽) · 파란 줄 = 「연쇄 오류: 원거리」, 멀어지면 끊김 / 초록 줄 = 「연쇄 오류: 근거리」, 붙으면 끊김 → 정해진 때 말고 끊으면 안 됨 · 「출력」 = 여덟 명 머리 위에 노란 주먹 넷 · 파란 주먹 넷 → 다른 색 둘이 같은 자리에 떨어지면 지워지고, 혼자 떨어지거나 같은 색끼리면 「대폭발」로 전멸 · 롤 배치는 예시',
            start: Object.assign({}, HOME5, { T1: [-28, -24], T2: [0, -34] }),
            steps: [
              '[줄 확인] 새 12시 쪽에 파란 줄 두 쌍, 6시 쪽에 초록 줄 두 쌍: 북쪽은 H1 · D3이 바깥, T1 · D1이 안쪽 / 남쪽은 H2 · D4가 안쪽, T2 · D2가 바깥.',
              '[출력] 머리 위 주먹 색 확인: 같은 쪽 두 사람(H1 · T1, D3 · D1 / H2 · T2, D4 · D2)의 색이 서로 같음.',
              '[자리 교환] 안쪽 두 사람이 좌우를 바꿈: T1 ↔ D1, H2 ↔ D4 → 이제 겹칠 두 사람의 색이 다름.',
              '[연쇄 오류: 원거리] 줄이 켜지자마자 T1 · D1이 바깥으로 벌려 첫 파란 줄을 끊음: 전체 피해를 바로 회복.',
              '[광학 레이저 F] 가운데 폭 16m 직선을 피한 채 둘씩 거의 겹침: 노랑 · 파랑 주먹이 같은 자리에 떨어져 지워짐.'
            ],
            seq: [
              { s: '파랑 북 · 초록 남', mv: DL0, dur: 2.6, tint: HOLY, mk: { T1: '파랑', D1: '파랑', H1: '파랑', D3: '파랑', T2: '초록', D2: '초록', H2: '초록', D4: '초록' }, mkc: { T1: BLU, D1: BLU, H1: BLU, D3: BLU, T2: GRN, D2: GRN, H2: GRN, D4: GRN } },
              { s: '주먹 색', cast: '출력', by: O3, mk: [] },
              { s: 'T1 ↔ D1 · H2 ↔ D4', mv: { T1: [[0, -26], [42, -45]], D1: [[0, -38], [-42, -45]], H2: [[0, 32], [43, 46]], D4: [[0, 44], [-43, 46]] }, bm: { [NM(FIST, 0)]: { to: [42, -45] }, [NM(FIST, 4)]: { to: [-42, -45] }, [NM(FIST, 3)]: { to: [43, 46] }, [NM(FIST, 7)]: { to: [-43, 46] } }, dur: 2, mk: ['T1', 'D1', 'H2', 'D4'], mkc: YEL },
              { s: '첫 파란 줄', mv: { T1: [66, -45], D1: [-66, -45] }, bm: { [NM(FIST, 0)]: { to: [66, -45] }, [NM(FIST, 4)]: { to: [-66, -45] } }, dur: 1.4, tint: FLASH, mk: ['T1', 'D1'], mkc: BLU },
              { s: '둘씩 겹치기', cast: '광학 레이저 F', by: EYE, mv: DL5, bm: Object.fromEntries(R8.map((r, i) => [NM(FIST, i), { to: DL5[r] }])), dur: 1.8, mk: [] }
            ],
            roles: R0({ T1: ['파란 줄 1(예시)', '첫 줄 끊기'], D1: ['파란 줄 1(예시)', '첫 줄 끊기'], H1: ['파란 줄 2(예시)', '주먹 자리 고정'], D3: ['파란 줄 2(예시)', '주먹 자리 고정'], T2: ['초록 줄 1(예시)', '주먹 자리 고정'], D2: ['초록 줄 1(예시)', '주먹 자리 고정'], H2: ['초록 줄 2(예시)', '색 같으면 교환'], D4: ['초록 줄 2(예시)', '색 같으면 교환'] }),
            fx: [['d', '연쇄 오류: 원거리', '두 쌍(파란 줄)', '', '멀어지면 끊김'], ['d', '연쇄 오류: 근거리', '두 쌍(초록 줄)', '', '붙으면 끊김']],
            sw: { 3: '두 파란 줄을 한꺼번에 끊으면 전체 피해가 겹치므로 첫 줄은 지금, 둘째 줄은 주먹 다음에 끊음.' },
            kp: ['1단계 모습 앞 파랑 · 3단계 모습 앞 초록', '색 같으면 안쪽 사람 교환'] },

          { h: '델타 2 = 팔 유닛 여섯을 여섯 명이 하나씩 유도 → 가운데 둘은 방패 유도 → 맞은 사람은 빠지고 셋이 쉐어하며 감지식 파동포까지', en: 'Archive Peripheral · Hyper Pulse · Beyond Defense · Pile Pitch · Oversampled Wave Cannon', cast: '기록 보존 장치',
            d: [...MARKS, U(O1, [0, -112], { face: 180 }), U(O3, [0, 112], { face: 0 }), GMM({ sq: 1, md: '방패', r: 12 }), ...DARMS.map(([a, col], i) => U(NM(i % 2 ? RA : LA, i), P(a, 108), { md: col, sq: 1, gq: 4, out: 'fade', nl: 1, sub: 1, face: ANG(P(a, 108), C0) })), TE('H2', 'D4', DL5.H2, DL5.D4, 1, 9, GRN), TE('T2', 'D2', DL5.T2, DL5.D2, 1, 9, GRN),
              ...DBEAM(0, 2, 'warn'), HIT(DB.T1, 25, 2, { on: 'T1', c: RED }), ...DBEAM(20, 3, 'bad'),
              CQ([0, 112], 270, 180, 40, 4, 'shade', 4, { c: CY }), CQ([28, 0], 90, 180, 22, 4, 'shade', 4, { c: YEL }), HIT([16, -4], 30, 4, { on: 'D1' }), ...[['T2', [-69, 40]], ['D4', [-74, -27]], ['D2', [69, 40]], ['H2', [74, -27]]].map(([r, p]) => HIT(p, 35, 4, { on: r, c: '#5aa8f0' }))],
            cap: '팔 유닛 여섯 = 가장자리 60° 간격 · 가장 가까운 사람 쪽으로 폭 8m 「초파동 광선」을 쏜 뒤 돌면서 다섯 번 더(주황 화살표 = 시계 방향, 파랑 = 반시계 방향) → 유도한 뒤 도는 반대쪽으로 비킴 · 방패 연격 S → 에너지 투사는 2단계와 같음 · 「감지식 파동포」 = 3단계 모습 오메가의 화면 쪽 가까운 두 명 + 파란 줄 가운데 한 명의 화면 쪽 가까운 두 명에게 7m → 초록 줄 넷이 하나씩 맞음',
            start: DL5,
            steps: [
              '[기록 보존 장치] H1 · D3이 바깥으로 벌려 둘째 파란 줄을 끊고 북쪽 팔로: T1 · D1은 가운데 M 옆, 초록 넷은 옆과 남쪽 팔로.',
              '[초파동 광선] 여섯 명이 팔 하나씩 유도: 가운데에서는 M이 T1에게 방패로 뛰어듦(예시).',
              '[비키기] 광선이 바깥쪽으로 돌아가는 동안 안쪽으로: T1은 1단계 모습 쪽으로 멀리 빠짐.',
              '[감지식 파동포] 3단계 모습의 화면이 서쪽(예시)이면 파란 줄 셋은 M의 동쪽에서 쉐어: 화면이 걸린 H1은 동쪽을 비추고, 초록 넷은 네 모서리에서 하나씩 맞음.'
            ],
            seq: [
              { s: '팔 하나씩', cast: '기록 보존 장치', by: O3, mv: { H1: [[-64, -62], DB.H1], D3: [[64, -62], DB.D3], D1: [[-30, -30], DB.D1], T1: [[30, -30], DB.T1], D4: [[-70, 40], DB.D4], H2: [[74, 20], DB.H2], T2: [[-50, 62], DB.T2], D2: [[50, 62], DB.D2] }, dur: 2.8, face: { [MM]: 180 }, mk: [] },
              { s: '유도 + 방패', cast: '초파동 광선', by: LA, face: { [MM]: 'T1' }, mk: ['T1'], mkc: RED },
              { s: '안으로 비키기', cast: '초파동 광선', by: LA, mv: { H1: [[-20, -44], [22, -28], [28, 0]], D3: [[24, -40], [30, 14], [17, 11]], D1: [[-14, -18], [4, -22], [16, -5]], T1: [[24, -26], [8, -52]], H2: [58, 0], D4: [-58, 0], T2: [-58, 28], D2: [58, 28] }, dur: 2.2, face: { [MM]: 'D1' }, mk: ['T1'], mkc: RED },
              { s: '쉐어 셋 · 하나씩 넷', cast: '감지식 파동포', by: O3, bm: { [O3]: { to: [0, 112], tp: 1 } }, mv: { H2: [74, -27], D4: [-74, -27], T2: [-69, 40], D2: [69, 40] }, dur: 1.6, face: { [MM]: 'D1' }, pface: { H1: 0 }, mk: ['H1'], mkc: YEL }
            ],
            roles: R0({ H1: ['북서쪽 팔', '화면(예시) · 쉐어'], D3: ['북동쪽 팔', '쉐어'], T1: ['방패 유도', '맞으면 북쪽으로'], D1: ['방패 유도', '안 맞으면 쉐어'], D4: ['서쪽 팔', '모서리에서 하나'], H2: ['동쪽 팔', '모서리에서 하나'], T2: ['남서쪽 팔', '모서리에서 하나'], D2: ['남동쪽 팔', '모서리에서 하나'] }),
            fx: [['d', '파멸의 각인', '방패 · 쉐어 · 줄을 끊은 사람', '', '남은 동안 겹치면 쓰러짐']],
            sw: { 3: '화면이 걸린 사람이 방패까지 맞았으면 쉐어에 끼지 않고 3단계 모습 쪽으로 빠져서 몸 방향만 맞춤.' },
            kp: ['유도 → 안쪽으로', '방패에 맞으면 빠지기'] },

          { h: '델타 3 = 선회식 파동포의 안전한 반쪽에 헬로 월드 자리 → 근거리는 파란 줄 셋, 원거리는 초록 줄 둘이 이어받음 → 남은 줄은 하나씩', en: 'Swivel Cannon · Hello, Near World · Hello, Distant World', cast: '선회식 파동포',
            d: [...MARKS, U(O1, [0, -112], { face: 180, gq: 5, out: 'fade' }), U(O3, [0, 112], { face: 0, gq: 2, out: 'fade' }), CQ([0, -104], 90, 210, 215, 2, 'bad', 2), TE('H2', 'D4', [74, -27], [-74, -27], 1, 5, GRN), TE('T2', 'D2', [-69, 40], [69, 40], 1, 1, GRN),
              HW1('D3', [-66, -58], 3), HW1('D1', [-38, 6], 3), HW2('T1', [-74, -14], 4), HW2('D4', [-20, -93], 4), HW2('H1', [-92, 6], 5), HW2('H2', [-57, 70], 5), GMM({ sq: 6 })],
            cap: '선회식 파동포 = 1단계 모습 오메가가 빛나는 다리 쪽을 가운데 너머까지 크게 휩씀(그림은 동쪽) → 반대쪽에서 자리: 헬로 월드 근거리(예시 D3) = 1단계 모습에 가까운 숫자 징 바깥 / 원거리(예시 D1) = 가운데 가까이 / 근거리를 받을 파란 줄 둘 = 영문 징 양쪽 / 원거리를 받을 초록 줄 둘 = 북쪽과 남쪽 끝 / 줄을 먼저 끊은 초록 둘 = 근거리와 원거리 사이 바깥 · 끝나면 T2 · D2만 0중첩, 나머지 여섯은 1중첩(예시)',
            start: { H1: [28, 0], D3: [17, 11], D1: [16, -5], T1: [8, -52], H2: [74, -27], D4: [-74, -27], T2: [-69, 40], D2: [69, 40] },
            steps: [
              '[선회식 파동포] 빛나는 다리를 보고 반대쪽(서쪽)으로: 초록 줄 T2 · D2는 「파멸의 각인」이 끝난 뒤 붙어서 줄을 끊음.',
              '[자리 잡기] 동쪽 전부가 휩쓸림: D4는 북쪽 끝, H2는 남쪽 끝으로 돌아 줄을 길게 유지.',
              '[헬로 월드] D3(근거리)과 D1(원거리) 둘레 8m가 먼저 터짐: 아무도 함께 맞지 않게 비움.',
              '[튕김] 둘레 4m가 한 번씩 이어짐: 근거리는 가장 가까운 T1에게, 원거리는 가장 먼 D4에게.',
              '[튕김] 한 번 더: T1에게서 가장 가까운 H1, D4에게서 가장 먼 H2 → 여섯 명이 뒤나미스 고양 1중첩.',
              '[연쇄 오류: 근거리] 오메가 M이 다시 나타남: H2 · D4는 받는 마법 피해 증가가 사라진 것을 보고 붙어 마지막 줄을 끊음.'
            ],
            seq: [
              { s: '서쪽으로', cast: '선회식 파동포', by: O1, mv: { D3: [[10, 30], [-30, 24], [-52, -30], [-66, -58]], D1: [[14, -22], [-20, -22], [-38, 6]], H1: [[24, 24], [-20, 34], [-60, 20], [-92, 6]], T1: [[-30, -46], [-74, -14]], D4: [[-60, -66], [-20, -93]], H2: [[80, 30], [40, 80], [-20, 88], [-57, 70]], D2: [[40, 56], [-20, 54], [-75, 43]], T2: [-86, 32] }, dur: 3, mk: ['T2', 'D2'], mkc: GRN },
              { s: '동쪽 전부', cast: '선회식 파동포', by: O1, tint: FLASH, mk: [] },
              { s: '첫 폭발', mk: { D3: '근', D1: '원' }, mkc: { D3: ORA, D1: PUR } },
              { s: '첫 튕김', mk: ['T1', 'D4'], mkc: ORA },
              { s: '둘째 튕김', mk: ['H1', 'H2'], mkc: ORA },
              { s: '마지막 줄', mv: { T1: [0, -30], T2: [-28, -24], D1: [22, 12], D2: [-22, 12], D3: [-42, 28], D4: [[-10, -60], [40, -20], [42, 28]], H1: [-14, 40], H2: [[-10, 60], [20, 48], [30, 38]] }, dur: 2.8, face: 0, tint: HOLY, mk: ['H2', 'D4'], mkc: GRN }
            ],
            roles: R0({ D3: ['헬로 월드: 근거리(예시)', '북서쪽 바깥'], D1: ['헬로 월드: 원거리(예시)', '가운데 가까이'], T1: ['근거리 첫 튕김', '서쪽'], H1: ['근거리 둘째 튕김', '서쪽 끝'], D4: ['원거리 첫 튕김', '북쪽 끝'], H2: ['원거리 둘째 튕김', '남쪽 끝'], T2: ['줄 끊고 대기', '0중첩'], D2: ['줄 끊고 대기', '0중첩'] }),
            fx: [['d', '헬로 월드: 근거리', '한 명', '', '가장 가까운 사람에게 두 번 튕김'], ['d', '헬로 월드: 원거리', '한 명', '', '가장 먼 사람에게 두 번 튕김']],
            sw: { 5: '받는 마법 피해 증가가 남은 채 줄을 끊으면 전체 피해가 커져 쓰러지는 사람이 나옴.' },
            kp: ['빛나는 다리 반대쪽', '0중첩 둘을 기억'] }
        ] },

      { id: 'top6', name: '5단계 시그마', color: '#b0883a',
        wake: '도형 네 쌍 + 파동포 표적 여섯 → 넉백으로 탑 → 도는 레이저를 피하고 → 헬로 월드. 델타에서 0중첩이었던 두 명은 이번 헬로 월드를 반드시 맞아야 함.',
        cards: [
          { h: '시그마 1 = 오메가 M 쪽을 북쪽으로 두 줄(○ ✕ △ □) → 파동포 표적 여섯과 표적 없음 둘을 보고 여덟 방향으로', en: 'Run: Sigma Version · Wave Cannon · Hyper Pulse', cast: '코드: ＊＊미＊[시그마]',
            d: [...MARKS, GMM({ gq: 2, out: 'fade' }), HIT([0, -30], 25, 1, { on: 'T1', til: 0.5 }), HIT([-28, -24], 25, 1, { on: 'T2', dl: 0.55 }), U(MM + '#2', [0, -108], { md: '검', sq: 3, face: 180, sub: 1 }), U(O1, [0, 110], { sq: 3, face: 0 }), U(O3, C0, { sq: 3, face: 180, r: 14 }), ...SARM(3, 9), ...ST(SG0, 3, 4), ...ST(SFAR, 5, 5), ...SWV(6), ...SBM(SFAR, 6)],
            cap: '가운데 3단계 모습 오메가 · 바깥에 오메가 M(북쪽으로 삼음)과 그 반대쪽 1단계 모습 · 팔 유닛 둘은 남서 · 남동 · 「파동포」 = 빨간 표적이 뜬 여섯 명에게 60° 부채꼴 / 표적이 없는 둘 = 가장 멀리 서서 두 팔의 폭 6m 「초파동 광선」을 유도 · 자리 규칙: 둘 다 표적인 두 쌍 = 위쪽 줄이 12시 – 6시, 아래쪽 줄이 9시 – 3시 / 표적 없는 사람이 낀 두 쌍 = 위쪽 줄의 표적 없는 사람이 10시, 아래쪽 줄이 2시, 짝은 정반대 · 「결함: 원거리」면 가장자리 끝, 「결함: 중거리」면 징 안쪽 · 롤과 도형은 예시',
            start: { T1: [0, -30], T2: [-28, -24], D1: [22, 12], D2: [-22, 12], D3: [-42, 28], D4: [42, 28], H1: [-14, 40], H2: [30, 38] },
            steps: [
              '[태양 광선] 델타 뒤와 같음: 첫 번째 T1, 이어서 T2가 도발해 두 번째.',
              '[시그마 시전] 아주 아픈 전체 공격: 경감하고 버팀 · 오메가 M이 사라짐.',
              '[○ ✕ △ □] 바깥의 오메가 M 앞에 두 줄: 위에서부터 ○ ✕ △ □, 짝은 같은 높이 옆자리.',
              '[파동포] 빨간 표적 여섯 확인: 예시는 T1(○)과 D2(△)만 없음 → 위쪽 줄 T1이 10시, 아래쪽 줄 D2가 2시.',
              '[결함: 원거리] 여덟 방향 끝으로: 둘 다 표적인 ✕ 는 12시 – 6시, □ 는 9시 – 3시 · T2와 D1은 짝의 정반대.',
              '[파동포] 부채꼴 여섯과 광선 둘이 함께: 두 팔의 광선은 가장 먼 T1 · D2를 향해 가운데를 지나감.'
            ],
            seq: [
              { s: 'T1 → T2', cast: '태양 광선', by: MM, face: 0, aggro: 'T2', mk: ['T1', 'T2'], mkc: RED },
              { s: '전체 공격', cast: '코드: ＊＊미＊[시그마]', by: MM, face: 0, tint: HOLY, mk: [] },
              Object.assign({ s: '두 줄', mv: { T1: [[-26, -44], SG0.T1], H1: [[-34, 10], SG0.H1], D1: [[16, -20], [-6, -24], SG0.D1], D3: [[-30, -10], SG0.D3], T2: [[-6, -40], [6, -60], SG0.T2], H2: [[40, 0], SG0.H2], D2: [[-10, -26], [8, -30], SG0.D2], D4: [[36, -8], SG0.D4] }, dur: 2.8 }, LM(SSH)),
              { s: '표적 여섯', cast: '파동포', by: O3, mk: SRED, mkc: RED },
              Object.assign({ s: '끝까지 벌리기', mv: { H1: SFAR.H1, H2: [[50, -40], [60, 40], [20, 84], SFAR.H2], T1: [[-34, -74], SFAR.T1], T2: [[60, -50], [76, 10], SFAR.T2], D1: [[-60, -40], [-76, 10], SFAR.D1], D2: [[34, -52], SFAR.D2], D3: [[-40, -20], SFAR.D3], D4: [[40, -20], SFAR.D4] }, dur: 3 }, LM(SSH)),
              { s: '동시에', cast: '파동포', by: O3, mk: SRED, mkc: RED }
            ],
            roles: R0({ T1: ['표적 없음(예시)', '10시 · 팔 유도'], D2: ['표적 없음(예시)', '2시 · 팔 유도'], H1: ['표적(예시)', '12시'], H2: ['표적(예시)', '6시'], D3: ['표적(예시)', '9시'], D4: ['표적(예시)', '3시'], T2: ['T1의 짝', '4시'], D1: ['D2의 짝', '8시'] }),
            fx: [['d', '결함: 중거리 · 원거리', '여덟 명', '', '짝과의 거리 유지'], ['d', '순환 프로그램', '여덟 명', '', '곧 나올 탑에 들어가야 풀림']],
            sw: { 5: '광선은 팔에서 나와 가운데를 지나므로, 표적 없는 둘이 끝까지 가야 다른 사람 위로 지나가지 않음.' },
            kp: ['표적 없음 = 10시 · 2시', '원거리 = 끝 · 중거리 = 징 안쪽'] },

          { h: '시그마 2(원거리) = 파동포를 맞은 자리의 징으로 갈 탑이 정해짐 → 오메가 F 옆에서 방출로 날아가 탑 다섯에 들어감', en: 'Discharger · Storage Violation x5', cast: '방출',
            d: [...MARKS, U(MM, [0, -108], { md: '검', face: 180 }), U(O1, [0, 110], { face: 0, gq: 1, out: 'fade' }), U(O3, C0, { gq: 2, out: 'swap', face: 180 }), U(FF, C0, { md: '지팡이', sq: 2, face: 180 }), ...TWZ(TW5, 1, 9)],
            cap: '방출 = 가운데 오메가 F가 모두를 바깥으로 날림(넉백 방지 기술 안 됨) → F에 붙어 가고 싶은 탑 쪽에 섬 · 원거리면 탑 다섯: 북서 2명 · 북동 2명 · 서 1명 · 동 1명 · 남 2명 · 맞은 자리로 정함(많이 쓰는 방식): A · 1 → 북서 / B · 2 → 북동 / D → 서 / C → 동 / 3 · 4 → 남 · 탑 모양은 위아래가 뒤집혀 나오기도 함 → 혼자 떨어진 남쪽 탑이 반대로 가 있으면 모두 180° 돌려서 봄 · 탑에 들어가면 순환 프로그램이 풀림',
            start: SFAR,
            steps: [
              '[기억 오염 제거 S] 탑 다섯이 나타남: 떠 있는 구슬 수가 들어갈 사람 수 · 자기가 맞은 징의 탑을 찾음.',
              '[모이기] 가운데 F에게 붙음: 자기 탑이 있는 방향으로 서기.',
              '[방출] F가 바깥으로 날림: 걷지 않아도 탑 근처에 떨어짐.',
              '[들어가기] 탑 자리 조정: H1 · D2 북서, D4 · T2 북동, D3 서, H2 동, D1 · T1 남.'
            ],
            seq: [
              { s: '탑 다섯', cast: '기억 오염 제거 S', by: O3, mk: [] },
              { s: '내 탑 방향', cast: '방출', by: FF, mv: Object.assign({}, TWG(TW5, 18), { T1: [[-60, 10], [-24, 40], TWG(TW5, 18).T1], H2: [[40, 50], TWG(TW5, 18).H2], T2: [[60, -10], TWG(TW5, 18).T2], D2: [[20, -60], TWG(TW5, 18).D2] }), dur: 2.6, mk: [] },
              { s: '날아감', by: FF, kb: TWK(TW5), mk: [] },
              { s: '탑 안', mv: TWG(TW5, 80), dur: 1, tint: CYB, mk: [] }
            ],
            roles: R0({ H1: ['A에서 맞음', '북서 탑'], D2: ['1에서 유도', '북서 탑'], D4: ['B에서 맞음', '북동 탑'], T2: ['2에서 맞음', '북동 탑'], D3: ['D에서 맞음', '서쪽 탑'], H2: ['C에서 맞음', '동쪽 탑'], D1: ['3에서 맞음', '남쪽 탑'], T1: ['4에서 유도', '남쪽 탑'] }),
            sw: { 0: '맞은 자리로 정하면 짝끼리의 거리가 저절로 「아주 멀리」가 됨.' },
            kp: ['A1 북서 · B2 북동 · D 서 · C 동 · 34 남', 'F에 붙어 날아가기'] },

          { h: '시그마 2(중거리) = 산개는 징 안쪽 · 탑은 여섯 → A 북왼쪽 · B 북오른쪽 · 1D 서쪽 · C2 동쪽 · 3 남왼쪽 · 4 남오른쪽', en: 'Mid Glitch · Storage Violation x6', cast: '방출',
            d: [...MARKS, U(MM, [0, -108], { md: '검', face: 180 }), U(FF, C0, { md: '지팡이', gq: 0, out: 'swap', face: 180 }), U(O3, C0, { sq: 1, gq: 3, out: 'swap', face: 180 }), ...SARM(1, 3), ...ST(SMID, 1, 1), ...SWV(2), ...SBM(SMID, 2), U(FF + '#2', C0, { md: '지팡이', sq: 3, face: 180 }), ...TWZ(TW6, 3, 9)],
            cap: '「결함: 중거리」가 걸린 경우 — 방향은 같고 거리만 짧음 · 파동포는 영문 · 숫자 징 안쪽 선에서 맞고, 탑은 여섯: 북쪽 양옆 1명씩 · 서쪽 2명 · 동쪽 2명 · 남쪽 양옆 1명씩 · 맞은 자리 → 탑: A 북왼쪽 / B 북오른쪽 / 1 · D 서쪽 / C · 2 동쪽 / 3 남왼쪽 / 4 남오른쪽 · 위아래가 뒤집혀 나오면 모두 180° 돌려서 봄',
            start: TWG(TW5, 80),
            steps: [
              '[중거리일 때] 여덟 방향은 같고 징 안쪽 선까지만: 짝과의 거리는 발판 절반.',
              '[파동포] 부채꼴 여섯과 광선 둘이 터짐: 제자리에서 맞고 자기 징을 기억.',
              '[모이기] 탑 여섯이 나타남: 가운데 F에게 붙어 자기 탑 방향으로.',
              '[방출] F가 날림: 여섯 방향으로 흩어짐.',
              '[기억 오염 제거 S] 탑 안으로: H1 북왼쪽, D4 북오른쪽, D3 · D2 서쪽, H2 · T2 동쪽, D1 남왼쪽, T1 남오른쪽.'
            ],
            seq: [
              Object.assign({ s: '징 안쪽', mv: Object.assign({}, SMID, { H1: [[-20, -60], SMID.H1], D2: [[-30, -76], [20, -66], SMID.D2], T2: [[70, -20], SMID.T2], D1: [[-30, 66], SMID.D1], T1: [[-20, 76], [-66, 30], [-60, -20], SMID.T1], H2: [[60, 30], SMID.H2] }), dur: 3 }, LM(SSH)),
              { s: '동시에', cast: '파동포', by: O3, mk: SRED, mkc: RED },
              { s: '내 탑 방향', cast: '방출', by: FF + '#2', mv: Object.assign({}, TWG(TW6, 18), { T1: [[-44, 10], [-26, 34], TWG(TW6, 18).T1], D2: [[10, -40], [-20, -30], TWG(TW6, 18).D2], D4: [[40, -20], TWG(TW6, 18).D4] }), dur: 2.6, mk: [] },
              { s: '날아감', by: FF + '#2', kb: TWK(TW6), mk: [] },
              { s: '탑 안', cast: '기억 오염 제거 S', by: FF + '#2', mv: TWG(TW6, 80), dur: 1, mk: [] }
            ],
            roles: R0({ H1: ['A에서 맞음', '북왼쪽 탑'], D4: ['B에서 맞음', '북오른쪽 탑'], D2: ['1에서 유도', '서쪽 탑'], D3: ['D에서 맞음', '서쪽 탑'], H2: ['C에서 맞음', '동쪽 탑'], T2: ['2에서 맞음', '동쪽 탑'], D1: ['3에서 맞음', '남왼쪽 탑'], T1: ['4에서 유도', '남오른쪽 탑'] }),
            kp: ['A · B 북 / 1D 서 · C2 동 / 3 · 4 남', '징 안쪽 선에서 산개'] },

          { h: '시그마 3(칼날일 때) = 오메가 F를 북쪽으로 · 도는 레이저가 지나가자마자 F 앞뒤 가운데 띠로 뛰어듦', en: 'Rear Lasers · Superliminal Steel', cast: '후면 레이저',
            d: [...MARKS, U(MM, [0, -108], { md: '검', face: 180, gq: 1, out: 'fade' }), U(FF, C0, { md: '지팡이', gq: 0, out: 'fade', face: 180 }), U(RU, C0, { sq: 1 }), U(FF + '#2', [0, -47], { md: '칼날', sq: 1, face: 180 }), ...TURN(1, 1, 2), LAS(0, 2), LAS(45, 3), ...[-1, 1].map(s => BQ([s * 110, -100], [s * 110, 100], 180, 3, 'bad', 3, { c: '#5aa8f0' }))],
            cap: '가운데 후면 유닛이 앞뒤로 폭 12m 직선을 쏘며 돎: 처음은 F가 있는 북쪽 – 남쪽, 주황 화살표 = 시계 방향 / 파란 화살표 = 반시계 방향 → 도는 쪽의 반대편(막 지나간 자리)에 붙어서 시작 · 그동안 F가 「칼날 연격 B」(양옆 전부) 또는 「블리자가: 오메가」(십자) · 네 명씩 F 쪽과 반대쪽: F 쪽 = 속박 1 · 2 · 3번 + 헬로 월드 원거리 / 반대쪽 = 헬로 월드 근거리 + 표시 없는 셋 · 그림은 시계 방향 + 칼날',
            start: TWG(TW6, 80),
            steps: [
              '[속박 1 · 2 · 3] 1중첩이면서 헬로 월드가 없는 셋이 머리 표시 1 · 2 · 3(예시 T1 · D3 · D4): 시계 방향이면 북서와 남동에서 출발.',
              '[후면 레이저] 북쪽 – 남쪽 직선부터 시작: 북서쪽 넷(T1 · D3 · D4 · D1)과 남동쪽 넷(H2 · T2 · D2 · H1).',
              '[칼날 연격 B] F의 다리가 칼날: 레이저가 지나가자마자 F 앞뒤의 가운데 띠로 들어가 양옆을 피함.'
            ],
            seq: [
              Object.assign({ s: '출발 자리', mv: { T1: [[60, 60], [80, 0], [50, -70], [0, -90], [-36, -84]], D3: [[-60, -50], [-36, -72]], D4: [[0, -80], [-47, -76]], D1: [[-70, 40], [-80, -20], [-57, -70]], H1: [[-76, -40], [-60, 50], [0, 80], [36, 76]], H2: [[64, 10], [36, 52]], T2: [[70, 20], [47, 60]], D2: [[-66, 20], [-30, 70], [20, 70], [36, 64]] }, dur: 3.4, face: { [FF + '#2']: 180 } }, LM({ T1: [1, PNK], D3: [2, PNK], D4: [3, PNK], H2: ['근', ORA], D1: ['원', PUR] })),
              { s: '첫 직선', cast: '후면 레이저', by: RU, face: { [FF + '#2']: 180 }, mk: [] },
              { s: '가운데 띠로', cast: '칼날 연격 B', by: FF + '#2', mv: { T1: [-12, -76], D3: [-12, -88], D4: [0, -70], D1: [0, -82], H1: [12, 80], H2: [12, 56], T2: [0, 74], D2: [12, 68] }, dur: 1.5, face: { [FF + '#2']: 180 }, mk: [] }
            ],
            roles: R0({ T1: ['속박 1(예시)', 'F 쪽'], D3: ['속박 2(예시)', 'F 쪽'], D4: ['속박 3(예시)', 'F 쪽'], D1: ['헬로 월드: 원거리(예시)', 'F 쪽'], H2: ['헬로 월드: 근거리(예시)', '반대쪽'], T2: ['0중첩(예시)', '반대쪽'], D2: ['0중첩(예시)', '반대쪽'], H1: ['표시 없음(예시)', '반대쪽'] }),
            sw: { 0: '1중첩은 여섯, 그중 헬로 월드 둘과 표시 셋을 빼면 하나 → 이 한 명과 0중첩 둘이 남쪽에서 헬로 월드를 이어받음.' },
            kp: ['화살표 = 도는 방향', '칼날 = 지나가자마자 가운데 띠'] },

          { h: '시그마 3(지팡이일 때) = 출발 자리에서 십자가 끝날 때까지 기다렸다가 레이저를 따라 들어감 · 파란 화살표면 북동 · 남서에서 출발', en: 'Rear Lasers · Optimized Blizzard III', cast: '블리자가: 오메가',
            d: [...MARKS, U(RU, C0), U(FF, [0, -47], { md: '칼날', gq: 0, out: 'swap', face: 180 }), U(FF + '#2', [0, -47], { md: '지팡이', sq: 1, gq: 4, out: 'fade', face: 180 }), ...TURN(-1, 1, 3), LAS(0, 2), LAS(-45, 3), ...FST([0, -47], 3), LAS(-90, 4)],
            cap: '파란 화살표 = 반시계 방향 → 북동쪽과 남서쪽에서 출발 · F가 지팡이면 「블리자가: 오메가」 = F를 지나는 폭 10m 십자 → 출발 자리(십자 밖)에서 움직이지 않고 있다가, 십자가 사라진 뒤 레이저가 지나간 곳으로 들어감 · 레이저는 약 8초 동안 반 바퀴쯤 돎 → 그 사이 헬로 월드 자리로 이동',
            start: { T1: [-12, -76], D3: [-12, -88], D4: [0, -70], D1: [0, -82], H1: [12, 80], H2: [12, 56], T2: [0, 74], D2: [12, 68] },
            steps: [
              '[반시계 방향이면] 북동쪽과 남서쪽에서 출발: F 쪽 넷은 십자 바깥이 되도록 가장자리 가까이.',
              '[후면 레이저] 북쪽 – 남쪽 직선부터 반시계 방향으로 돎: 아직 들어가지 않음.',
              '[블리자가: 오메가] F를 지나는 십자: 출발 자리에서 그대로 기다림.',
              '[따라 들어가기] 십자가 끝나면 레이저 뒤를 따라 이동: 속박 1은 북동 끝, 2는 북쪽 끝, 3은 북서 끝, 근거리는 동쪽으로.'
            ],
            seq: [
              Object.assign({ s: '출발 자리', mv: { T1: [[14, -92], [34, -88]], D3: [[16, -78], [34, -76]], D4: [[24, -76], [45, -82]], D1: [[30, -66], [56, -76]], H1: [[-10, 84], [-34, 76]], H2: [[-14, 56], [-34, 52]], T2: [[-20, 78], [-47, 70]], D2: [[-10, 68], [-34, 64]] }, dur: 2.2, face: { [FF + '#2']: 180 } }, LM({ T1: [1, PNK], D3: [2, PNK], D4: [3, PNK], H2: ['근', ORA], D1: ['원', PUR] })),
              { s: '첫 직선', cast: '후면 레이저', by: RU, face: { [FF + '#2']: 180 }, mk: [] },
              { s: '십자 = 대기', cast: '블리자가: 오메가', by: FF + '#2', face: { [FF + '#2']: 180 }, mk: [] },
              Object.assign({ s: '레이저 뒤로', cast: '후면 레이저', by: RU, mv: { T1: [62, -68], D3: [[20, -90], [0, -92]], D4: [[10, -80], [-62, -68]], D1: [[44, -50], [27, -37]], H1: [[-30, 60], [-15, 50]], T2: [[-30, 84], [0, 82]], D2: [[-20, 66], [15, 50]], H2: [[-10, 40], [55, 40]] }, dur: 2.8 }, LM({ T1: [1, PNK], D3: [2, PNK], D4: [3, PNK], H2: ['근', ORA], D1: ['원', PUR] }))
            ],
            roles: R0({ T1: ['속박 1(예시)', '북동 끝'], D3: ['속박 2(예시)', '북쪽 끝'], D4: ['속박 3(예시)', '레이저 따라 북서 끝'], D1: ['원거리(예시)', 'F가 있던 자리'], H2: ['근거리(예시)', '레이저 따라 동쪽'], T2: ['남쪽 끝', ''], D2: ['남쪽 오른편', ''], H1: ['남쪽 왼편', ''] }),
            sw: { 3: '시계 방향이면 좌우만 바뀜: 1은 북서 끝, 3은 레이저를 따라 북동 끝, 근거리는 서쪽.' },
            kp: ['지팡이 = 끝날 때까지 대기', '도는 쪽 뒤를 따라가기'] },

          { h: '시그마 4 = 속박 1 · 3이 팔 유닛을 위로 유도 · 헬로 월드는 남쪽 셋과 북쪽 끝 2번이 이어받음 → 2중첩 넷 · 1중첩 넷', en: 'Hello, Near World · Hello, Distant World · Hyper Pulse', cast: '헬로 월드',
            d: [...MARKS, U(RU, C0, { gq: 1, out: 'fade' }), U(LA, [-62, 63], { sq: 1, gq: 3, out: 'fade' }), U(RA, [62, 63], { sq: 1, gq: 3, out: 'fade' }), HITL([-62, 63], [62, -68], 30, 2, { len: 215, c: CY }), HITL([62, 63], [-62, -68], 30, 2, { len: 215, c: CY }), HW1('H2', [55, 13], 2), HW1('D1', [0, -42], 2), HW2('D2', [15, 50], 3), HW2('T2', [0, 82], 3), HW2('H1', [-15, 50], 4), HW2('D3', [0, -92], 4), GMM({ sq: 5 })],
            cap: '팔 유닛 둘이 남서 · 남동에 다시 나타나 가장 먼 사람에게 폭 6m 직선 → 1번(북동 끝)과 3번(북서 끝)이 유도하므로 가운데를 지나는 ╳ 모양 · 근거리 헬로 월드(H2)는 동쪽 → 남쪽 두 명 / 원거리 헬로 월드(D1)는 북쪽 안쪽 → 남쪽 끝 → 북쪽 끝 2번 · 결과(예시): 2중첩 = H1 · H2 · D1 · D3, 1중첩 = T1 · T2 · D2 · D4',
            start: { T1: [62, -68], D3: [0, -92], D4: [-62, -68], D1: [27, -37], H1: [-15, 50], T2: [0, 82], D2: [15, 50], H2: [55, 40] },
            steps: [
              '[자리 확인] 팔 유닛이 나타남: 근거리 H2는 동쪽 징 안쪽, 원거리 D1은 북쪽 안쪽, 남쪽 셋은 삼각형.',
              '[초파동 광선] ╳ 모양 직선과 함께 H2 · D1 둘레 8m가 터짐: 남쪽 셋은 직선 사이에 있음.',
              '[튕김] 근거리는 가까운 D2로: 원거리는 가장 먼 남쪽 끝 T2로.',
              '[튕김] 한 번 더: D2 옆의 H1, T2에게서 가장 먼 북쪽 끝 D3.',
              '[오메가 M] 다시 나타남: 가운데로 모여 회복하고 자기 중첩 수를 확인.'
            ],
            seq: [
              Object.assign({ s: '마지막 자리', mv: { H2: [55, 13], D1: [0, -42] }, dur: 1.2 }, LM({ T1: [1, PNK], D3: [2, PNK], D4: [3, PNK], H2: ['근', ORA], D1: ['원', PUR] })),
              { s: '╳ + 첫 폭발', cast: '초파동 광선', by: LA, mk: { H2: '근', D1: '원' }, mkc: { H2: ORA, D1: PUR } },
              { s: '첫 튕김', mk: ['D2', 'T2'], mkc: ORA },
              { s: '둘째 튕김', mk: ['H1', 'D3'], mkc: ORA },
              { s: '회복', mv: { T1: [[30, -50], [0, -30]], T2: [[-34, 60], [-34, 0], [-28, -24]], D1: [[24, -30], [22, 12]], D2: [[16, 34], [-22, 12]], H1: [-14, 40], H2: [[40, 34], [14, 40]], D3: [[-30, -70], [-42, 28]], D4: [[-20, -70], [40, -40], [42, 28]] }, dur: 2.8, face: 0, tint: HOLY, mk: [] }
            ],
            roles: R0({ T1: ['속박 1(예시)', '북동 끝 · 팔 유도'], D4: ['속박 3(예시)', '북서 끝 · 팔 유도'], D3: ['속박 2(예시)', '원거리 둘째 튕김'], D1: ['헬로 월드: 원거리(예시)', '북쪽 안쪽'], H2: ['헬로 월드: 근거리(예시)', '동쪽'], D2: ['0중첩 → 1중첩', '근거리 첫 튕김'], T2: ['0중첩 → 1중첩', '원거리 첫 튕김'], H1: ['1중첩 → 2중첩', '근거리 둘째 튕김'] }),
            sw: { 1: '팔을 유도한 둘은 이번 헬로 월드를 맞지 않으므로 중첩이 늘지 않음.' },
            kp: ['1 · 3번 = 위쪽 대각 끝', '0중첩 둘 = 반드시 남쪽에서 맞기'] }
        ] },

      { id: 'top7', name: '5단계 오메가', color: '#b0883a',
        wake: '헬로 월드가 두 번. 2중첩인 사람부터 다른 일을 맡겨, 끝날 때 여덟 명 모두 3중첩이 되게 함. 오메가 M을 계속 때릴 수 있으므로 화력을 아끼지 말고, 맹목적인 믿음 전에 HP를 20% 아래로.',
        cards: [
          { h: '오메가 1 = 가운데 3단계 모습의 확산 파동포(앞뒤 ↔ 양옆 두 번) + 대각선에 나타나는 M · F 공격 두 번 → F의 다리부터 보고, 다음 M', en: 'Run: Omega Version · Diffuse Wave Cannon', cast: '코드: ＊＊미＊[오메가]',
            d: [...MARKS, GMM({ gq: 2, out: 'swap' }), HIT([0, -30], 25, 1, { on: 'T1', til: 0.5 }), HIT([-28, -24], 25, 1, { on: 'T2', dl: 0.55 }), U(O3, C0, { sq: 3, r: 14 }), U(FF, [-36, -36], { md: '지팡이', sq: 3, gq: 5, out: 'fade', face: 135 }), U(MM + '#2', [36, 36], { md: '검', sq: 3, gq: 5, out: 'fade', face: 315, r: 12 }), ...DIF(0, 4), ...DGX([-36, -36], 4), MSW([36, 36], 4),
              U(FF + '#2', [-36, 36], { md: '지팡이', sq: 5, face: 45 }), U(MM + '#3', [36, -36], { md: '방패', sq: 5, face: 225, r: 12 }), ...DIF(90, 6), ...DGX([-36, 36], 6), MSH([36, -36], 6)],
            cap: '「코드: ＊＊미＊[오메가]」 = 전체 공격 + 헬로 월드 두 쌍(1번 · 2번 순서) · 「확산 파동포」 = 가운데에서 마주 보는 120° 부채꼴 둘: 앞뒤 → 양옆 또는 양옆 → 앞뒤, 몸에서 빛나는 쪽이 먼저 안전한 쪽 · M · F는 2단계 공격 그대로 · 설 자리: 칼날 + 방패 = 가운데 과녁 안 M 쪽 / 칼날 + 검 = 과녁 안 F 쪽 / 지팡이 + 방패 = A · B · C · D징에서 M 쪽으로 살짝 / 지팡이 + 검 = 징보다 멀리 · 그림은 첫 번째 지팡이 + 검, 두 번째 지팡이 + 방패인 예시',
            start: { T1: [0, -30], T2: [-28, -24], D1: [22, 12], D2: [-22, 12], H1: [-14, 40], H2: [14, 40], D3: [-42, 28], D4: [42, 28] },
            steps: [
              '[태양 광선] 시그마 뒤에도 두 번: 첫 번째 T1, 이어서 T2가 도발해 두 번째.',
              '[오메가 시전] 전체 공격과 함께 헬로 월드 두 쌍: 자기가 1번인지 2번인지, 지금 몇 중첩인지 확인.',
              '[첫 번째 M · F] 북서쪽 F가 지팡이, 남동쪽 M이 검: 징보다 먼 바깥이 답 → 확산 파동포가 앞뒤부터면 동쪽.',
              '[확산 파동포] 앞뒤 120°와 십자, 큰 원이 함께: 동쪽 바깥에서 피함.',
              '[두 번째 M · F] 다른 대각선에 다시 등장: F가 지팡이, M이 방패 → A징에서 M 쪽으로 살짝, 다음 확산 파동포는 반드시 양옆.',
              '[확산 파동포] 양옆 120°와 십자, 방패 고리가 함께: 북쪽 A징 옆에서 피함.'
            ],
            seq: [
              { s: 'T1 → T2', cast: '태양 광선', by: MM, face: 0, aggro: 'T2', mk: ['T1', 'T2'], mkc: RED },
              Object.assign({ s: '헬로 월드 두 쌍', cast: '코드: ＊＊미＊[오메가]', by: MM, face: 0, tint: HOLY }, LM({ T2: ['근1', ORA], D4: ['원1', PUR], H1: ['근2', ORA], T1: ['원2', PUR] })),
              { s: '동쪽 바깥으로', mv: { T1: [[34, -36], OM1.T1], T2: [[-10, -40], [40, -50], OM1.T2], H1: [[-26, 0], [-10, -24], [26, -26], OM1.H1], H2: OM1.H2, D1: [[40, -6], OM1.D1], D2: [[-20, -10], [6, -26], [50, -36], OM1.D2], D3: [[-30, -6], [0, -34], [44, -18], OM1.D3], D4: OM1.D4 }, dur: 3, face: { [O3]: 0 }, mk: [] },
              { s: '앞뒤 먼저', cast: '확산 파동포', by: O3, face: { [O3]: 0 }, mk: [] },
              { s: 'A징 옆으로', mv: OM2, dur: 2.4, face: { [O3]: 0 }, mk: [] },
              { s: '양옆', cast: '확산 파동포', by: O3, face: { [O3]: 0 }, mk: [] }
            ],
            roles: R0({ T2: ['1번 근거리(예시)', ''], D4: ['1번 원거리(예시)', ''], H1: ['2번 근거리(예시)', '2중첩'], T1: ['2번 원거리(예시)', '1중첩'], H2: ['없음(예시)', '2중첩'], D1: ['없음(예시)', '2중첩'], D2: ['없음(예시)', '1중첩'], D3: ['없음(예시)', '2중첩'] }),
            fx: [['d', '헬로 월드: 근거리 · 원거리', '네 명(1번 · 2번 두 쌍)', '', '1번이 먼저, 2번이 약 18초 뒤']],
            sw: { 4: '확산 파동포는 한 번은 앞뒤, 한 번은 양옆이라 첫 번째만 보면 두 번째 방향도 정해짐.' },
            kp: ['F 먼저 보고 M', '첫 번째 → 90° 옆이 두 번째'] },

          { h: '오메가 2 = 첫 헬로 월드 + 감지식 파동포 → 2번 헬로 월드를 가진 2중첩(모자라면 2중첩 아무나) 둘이 화면 쪽에서 감지식을 받음', en: 'Hello, World 1 · Oversampled Wave Cannon', cast: '감지식 파동포',
            d: [...MARKS, U(O3, C0, { r: 14 }), U(FF, [-36, 36], { md: '지팡이', gq: 0, out: 'fade', face: 45 }), U(MM, [36, -36], { md: '방패', gq: 0, out: 'fade', face: 225, r: 12 }), CQ(C0, 0, 180, 40, 1, 'shade', 2, { c: CY }), HIT([-42, -52], 35, 2, { on: 'H1', c: '#5aa8f0' }), HIT([42, -52], 35, 2, { on: 'H2', c: '#5aa8f0' }), HW1('T2', [-58, 62], 2), HW1('D4', [40, 6], 2), HW2('D1', [-15, 80], 3), HW2('D2', [-83, 8], 3), HW2('D3', [15, 80], 4), HW2('T1', [85, 6], 4)],
            cap: '3단계 모습 오메가의 화면은 서쪽이나 동쪽 → 화면이 켜진 쪽을 새 12시로(그림은 화면 쪽을 북쪽으로 돌려 그림) · 속박 1 · 2 = 2번 헬로 월드가 있는 2중첩 → 그다음 2중첩 순서로 둘(예시 H1 · H2): 화면 쪽 양 대각선에서 감지식 파동포 · 공격 1 = 1중첩이면서 헬로 월드가 없는 한 명(예시 D2): 9시 끝 · 표시 없는 셋(예시 T1 · D1 · D3): 3시 끝과 6시 양옆 · 원거리(예시 D4)는 가운데보다 살짝 아래 동쪽, 근거리(예시 T2)는 남서쪽 바깥',
            start: OM2,
            steps: [
              '[화면 확인] 화면이 켜진 쪽을 12시로: 속박 1 · 2(H1 · H2)는 화면 쪽 양옆, 나머지는 9시 · 3시 · 6시.',
              '[감지식 파동포] H1 · H2가 둘레 7m를 하나씩 받음: 동시에 근거리 T2와 원거리 D4 둘레 8m가 터짐.',
              '[튕김] 근거리는 가까운 D1로: 원거리는 가장 먼 9시 끝 D2로.',
              '[튕김] 한 번 더: D1 옆의 D3, D2에게서 가장 먼 3시 끝 T1 → 이제 D1 · D3이 3중첩, 나머지는 2중첩.'
            ],
            seq: [
              Object.assign({ s: '화면이 12시', mv: { H1: [[-24, -58], [-42, -52]], H2: [[10, -40], [42, -52]], D1: [[30, -30], [40, 20], [20, 60], [-15, 80]], D3: [[-30, -30], [-36, 20], [-10, 60], [15, 80]], D2: [[-10, -76], [-70, -40], [-83, 8]], T1: [[50, -72], [85, 6]], T2: [[54, -44], [50, 30], [0, 62], [-58, 62]], D4: [[36, -40], [40, 6]] }, dur: 3.2, face: { [O3]: 0 } }, LM({ H1: ['속1', PNK], H2: ['속2', PNK], D2: ['공1', RED], T2: ['근1', ORA], D4: ['원1', PUR] })),
              { s: '한꺼번에', cast: '감지식 파동포', by: O3, face: { [O3]: 0 }, mk: { H1: '속1', H2: '속2', T2: '근1', D4: '원1' }, mkc: { H1: PNK, H2: PNK, T2: ORA, D4: PUR } },
              { s: '첫 튕김', face: { [O3]: 0 }, mk: ['D1', 'D2'], mkc: ORA },
              { s: '둘째 튕김', face: { [O3]: 0 }, mk: ['D3', 'T1'], mkc: ORA }
            ],
            roles: R0({ H1: ['속박 1(예시)', '화면 쪽 왼편'], H2: ['속박 2(예시)', '화면 쪽 오른편'], D2: ['공격 1(예시)', '9시 끝'], T1: ['표시 없음(예시)', '3시 끝'], D1: ['표시 없음(예시)', '6시 왼편'], D3: ['표시 없음(예시)', '6시 오른편'], T2: ['1번 근거리(예시)', '남서쪽'], D4: ['1번 원거리(예시)', '가운데 동쪽'] }),
            sw: { 0: '2번 헬로 월드를 가진 2중첩은 두 번째에 어차피 맞으므로, 지금은 맞지 않아야 3중첩에서 넘치지 않음.' },
            kp: ['화면 쪽 = 12시', '속박 둘은 헬로 월드를 안 맞음'] },

          { h: '오메가 3 = 둘째 헬로 월드 + 블래스터 → 3중첩이 된 두 명이 1단계 모습 앞에서 줄을 채 감, 나머지 여섯은 같은 자리', en: 'Hello, World 2 · Blaster', cast: '블래스터',
            d: [...MARKS, U(O3, C0, { r: 14, gq: 0, out: 'fade' }), U(O1, [0, -112], { sq: 1, face: 180 }), TE(O1, 'D1', [0, -112], [-40, -72], 1, 2, RED), TE(O1, 'D3', [0, -112], [40, -72], 1, 2, RED), HIT([-40, -72], 75, 2, { on: 'D1', c: '#e8743a' }), HIT([40, -72], 75, 2, { on: 'D3', c: '#e8743a' }), HW1('H1', [-58, 60], 3), HW1('T1', [42, 10], 3), HW2('T2', [-15, 78], 4), HW2('D2', [-83, 8], 4), HW2('H2', [15, 78], 5), HW2('D4', [85, 12], 5)],
            cap: '1단계 모습 오메가가 바깥에 나타나 가까운 둘에게 줄 → 그쪽을 12시로 · 3중첩 둘(예시 D1 · D3)이 12시 양옆 대각선 바깥에서 줄을 받음: 블래스터 = 둘레 15m라 서로와 나머지에게 닿지 않게 · 헬로 월드 자리는 첫 번째와 같음: 9시 끝 · 3시 끝 · 6시 양옆 + 근거리 남서쪽 + 원거리 가운데 동쪽 아래 · 끝나면 여덟 명 모두 3중첩',
            start: { H1: [-42, -52], H2: [42, -52], D1: [-15, 80], D3: [15, 80], D2: [-83, 8], T1: [85, 6], T2: [-58, 62], D4: [40, 6] },
            steps: [
              '[블래스터] 1단계 모습이 있는 쪽이 12시: 3중첩 D1 · D3이 양옆에서 줄을 가로챔 · 근거리 H1은 남서쪽, 원거리 T1은 가운데 동쪽.',
              '[블래스터] D1 · D3 둘레 15m가 터짐: 나머지 여섯은 가운데보다 아래라 닿지 않음.',
              '[헬로 월드] 근거리 H1과 원거리 T1 둘레 8m가 터짐: 아무도 함께 맞지 않게.',
              '[튕김] 근거리는 가까운 T2로: 원거리는 가장 먼 9시 끝 D2로.',
              '[튕김] 한 번 더: T2 옆의 H2, D2에게서 가장 먼 3시 끝 D4 → 여덟 명 모두 3중첩.'
            ],
            seq: [
              Object.assign({ s: '3중첩이 줄', cast: '블래스터', by: O1, mv: { D1: [[-30, 40], [-36, -20], [-40, -72]], D3: [[40, 50], [52, -10], [40, -72]], H1: [[-60, -10], [-68, 40], [-58, 60]], H2: [[54, -20], [40, 50], [15, 78]], T2: [-15, 78], T1: [42, 10], D4: [[60, -8], [85, 12]] }, dur: 3.2 }, LM({ D1: ['3', YEL], D3: ['3', YEL], H1: ['근2', ORA], T1: ['원2', PUR] })),
              { s: '둘레 15m', cast: '블래스터', by: O1, mk: ['D1', 'D3'], mkc: YEL },
              { s: '첫 폭발', mk: { H1: '근2', T1: '원2' }, mkc: { H1: ORA, T1: PUR } },
              { s: '첫 튕김', mk: ['T2', 'D2'], mkc: ORA },
              { s: '둘째 튕김', mk: ['H2', 'D4'], mkc: ORA }
            ],
            roles: R0({ D1: ['3중첩(예시)', '블래스터 왼편'], D3: ['3중첩(예시)', '블래스터 오른편'], H1: ['2번 근거리(예시)', '남서쪽'], T1: ['2번 원거리(예시)', '가운데 동쪽'], T2: ['근거리 첫 튕김', '6시 왼편'], H2: ['근거리 둘째 튕김', '6시 오른편'], D2: ['원거리 첫 튕김', '9시 끝'], D4: ['원거리 둘째 튕김', '3시 끝'] }),
            sw: { 0: '3중첩인 사람은 더 맞아도 쌓이지 않으므로, 블래스터를 맡겨 2중첩 여섯이 모두 맞게 함.' },
            kp: ['3중첩 둘 = 블래스터', '끝나면 모두 3중첩'] },

          { h: '맹목적인 믿음 = 시전 전에 HP 20% 아래 → 전체 공격과 함께 밀려나고 6단계 장면으로', en: 'Solar Ray · Blind Faith', cast: '맹목적인 믿음',
            d: [...MARKS, U(O1, [0, -112], { face: 180, gq: 0, out: 'fade' }), GMM({ sq: 1 }), HIT([0, -30], 25, 2, { on: 'T1', til: 0.5 }), HIT([-28, -24], 25, 2, { on: 'T2', dl: 0.55 })],
            cap: '마지막 화력 구간 · 태양 광선 두 번은 앞과 같음 · 맹목적인 믿음 = HP가 20% 이상 남아 있거나 「뒤나미스 고양」 3중첩이 모자라면 전멸 → 성공하면 모두 밀려나며 긴 이야기 장면 뒤 6단계 시작',
            start: { D1: [-40, -72], D3: [40, -72], H1: [-58, 60], T1: [42, 10], T2: [-15, 78], H2: [15, 78], D2: [-83, 8], D4: [85, 12] },
            steps: [
              '[오메가 M] 다시 나타남: 바로 모여 남은 버프와 기술을 모두 씀.',
              '[태양 광선] 두 번 이어짐: 첫 번째는 T1, 두 번째는 T2가 도발해 받음.',
              '[맹목적인 믿음] HP 20% 아래면 모두 바깥으로 밀려나며 단계가 끝남: 넉백 방지는 필요 없음.'
            ],
            seq: [
              { s: '집중 공격', mv: { T1: [[34, -10], [0, -30]], T2: [[-34, 50], [-36, -4], [-28, -24]], D1: [[30, -60], [36, -10], [22, 12]], D2: [-22, 12], H1: [-14, 40], H2: [14, 40], D3: [[-10, -60], [-46, -20], [-42, 28]], D4: [42, 28] }, dur: 2.8, face: 0, tg: TGT(MM), mk: [] },
              { s: 'T1 → T2', cast: '태양 광선', by: MM, face: 0, aggro: 'T2', mk: ['T1', 'T2'], mkc: RED },
              { s: '20% 아래', cast: '맹목적인 믿음', by: MM, face: 0, tint: HOLY, kb: Object.entries({ T1: 0, T2: 311, D1: 119, D2: 241, H1: 199, H2: 161, D3: 236, D4: 124 }).map(([r, a]) => KB([r], a, 36)), mk: [] }
            ],
            roles: R0({ T1: ['첫 태양 광선', ''], T2: ['둘째 태양 광선', '도발'], H1: ['공격 도움', ''], H2: ['공격 도움', ''], D1: ['모든 버프', ''], D2: ['모든 버프', ''], D3: ['모든 버프', ''], D4: ['모든 버프', ''] }),
            kp: ['20% 아래 + 모두 3중첩', '실패 = 전멸'] }
        ] },

      { id: 'top8', name: '6단계 알파 오메가', color: '#c8a030',
        wake: '여덟 명이 저마다 리미트 브레이크를 한 번씩 더 쓸 수 있는 단계. 쓸 때와 순서가 정해져 있어 하나라도 빠지면 전멸. 공격 하나하나가 아주 아프므로 경감 순서도 미리 정해 둠.',
        cards: [
          { h: '6단계 규칙 = 세계의 기억은 T1의 리미트 브레이크로 버팀 → 그 뒤 여덟 명 모두 한 번씩 쓸 수 있는 버프를 받음', en: 'Alpha Omega · Cosmo Memory', cast: '세계의 기억',
            d: [...MARKS, AOU(), LBZ(2, '#ffd860'), HIT(HOME6.T1, 25, 4, { on: 'T1' }), HIT(HOME6.T2, 25, 4, { on: 'T2' })],
            cap: '세계의 기억을 맞고 나면 「뒤나미스 고양」 3중첩이 「뒤나미스의 빛[강]」으로 바뀜 → 리미트 브레이크를 쓰면 게이지가 다시 차고 「뒤나미스의 빛」으로 바뀜(한 사람에 한 번) · 둘 다 없으면 어떤 공격에도 쓰러지고, 쓰러지면 버프도 사라짐 · 쓰는 순서: 근접 둘 = 두 번째 리미터 해제 뒤 → 마법 · 원거리 = 세계의 메테오 → T1 · H1, T2 · H2 = 매직 넘버 두 번 · 「이름 없는 평타」 = 1위 어그로와 가장 먼 사람에게 둘레 5m 두 번',
            start: { T1: [-14, -46], T2: [14, -46], D1: [-26, 26], D2: [26, 26], H1: [-14, 48], H2: [14, 48], D3: [-44, 44], D4: [44, 44] },
            steps: [
              '[알파 오메가] 이야기 장면 뒤 가운데에 등장: 자리를 잡고 공격 시작.',
              '[세계의 기억] 시전 끝에 맞춰 T1이 리미트 브레이크: 나머지도 경감을 모두 겹쳐 버팀.',
              '[빛 강화] 여덟 명에게 버프: 버프가 있는지 확인하고, T2는 바로 바깥으로.',
              '[이름 없는 평타] T1과 가장 먼 T2 둘레 5m에 두 번: 나머지는 T2보다 가까이 있음.'
            ],
            seq: [
              { s: '자리 잡기', mv: { T1: [0, -30], T2: [24, -34], D1: [-20, 18], D2: [20, 18], H1: [-12, 40], H2: [12, 40], D3: [-36, 34], D4: [36, 34] }, dur: 1.8, face: 'T1', aggro: 'T1', tint: HOLY },
              { s: 'T1 리미트 브레이크', cast: '세계의 기억', by: AO, face: 'T1', tint: STAR, mk: ['T1'], mkc: YEL },
              { s: '빛[강]', mv: { T1: [0, -28], T2: [[50, -40], HOME6.T2] }, dur: 1.6, face: 'T1', tint: HOLY, mk: Object.fromEntries(R8.map(r => [r, '강'])), mkc: YEL },
              { s: '1위 + 가장 먼 사람', by: AO, face: 'T1', mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['리미트 브레이크', '세계의 기억에 맞춰'], T2: ['가장 먼 자리', '이름 없는 평타'], H1: ['경감 · 회복', ''], H2: ['경감 · 회복', ''], D1: ['경감', ''], D2: ['경감', ''], D3: ['경감', ''], D4: ['경감', ''] }),
            fx: [['b', '뒤나미스의 빛[강]', '여덟 명', '', '리미트 브레이크를 한 번 쓸 수 있음'], ['b', '뒤나미스의 빛', '리미트 브레이크를 쓴 사람', '', '두 번 쓰면 안 됨']],
            kp: ['버프 뒤로는 저마다 한 번씩', 'T2 = 가장 멀리'] },

          { h: '세계의 화살(안쪽부터) = 십자 바깥에서 대기 → 가운데 2번 → 한 칸 밖 2번 → 옆으로 비껴 1번 → 안쪽 1번', en: 'Cosmo Arrow (inside first)', cast: '세계의 화살',
            d: [...MARKS, AOU(), ...AR(0, 5, 1), ...AR(10, 20, 2), ...AR(5, 10, 2), ...AR(10, 15, 3), ...AR(5, 10, 3), ...AR(15, 20, 4), ...AR(0, 5, 4), ...AR(5, 10, 6), ...AR(10, 15, 7), ...AR(0, 5, 5)],
            cap: '바닥을 5m 격자로 나눠 가로줄과 세로줄이 함께 터짐: 가운데에서 바깥으로 퍼지는 묶음과, 바깥에서 들어왔다가 다시 나가는 묶음이 겹쳐 나옴 → 첫 줄이 「+」(안쪽부터)인지 「□」(바깥부터)인지만 보면 나머지는 순서가 정해짐 · 안쪽부터: 대각선 7m에서 대기 → 가운데에서 2번 → 처음 자리에서 2번 → 옆으로 비껴 1번 → 10m 안에서 1번 · 바깥부터는 두 번째 세계의 화살 카드에 · 자리: T1 북서 · T2 북동 · 나머지 여섯 남동(2징)',
            start: HOME6,
            steps: [
              '[안쪽부터] 가운데에 폭 10m 십자 예고: T1 북서, T2 북동, 여섯 명은 2징 쪽 대각선 7m.',
              '[가운데로] 십자가 터지자마자 가운데 5m 안으로: 바깥쪽이 모두 터짐.',
              '[그대로] 가운데에서 한 번 더: 두 묶음이 5~15m에서 엇갈림.',
              '[한 칸 밖] 처음의 대각선 자리로 나감: 십자와 가장자리 칸이 함께 터짐.',
              '[그대로] 같은 자리에서 한 번 더: 십자만 다시 터짐.',
              '[비껴 서기] 옆으로 빠짐: 탱커 둘은 A징 양옆, 여섯 명은 B징 아래.',
              '[안쪽으로] 10m 안으로 들어옴: 10~15m 칸, 마지막에 가장자리 칸이 터지며 끝남.'
            ],
            seq: [
              { s: '십자 = 안쪽부터', cast: '세계의 화살', by: AO, mv: PT([-36, -36], [36, -36], [44, 38]), dur: 2.2, face: 'T1', mk: [] },
              { s: '가운데 1번', mv: RC, pack: 1, dur: 1.3, face: 'T1', mk: [] },
              { s: '가운데 2번', face: 'T1', mk: [] },
              { s: '한 칸 밖 1번', mv: PT([-36, -36], [36, -36], [44, 38]), dur: 1.3, face: 'T1', mk: [] },
              { s: '한 칸 밖 2번', face: 'T1', mk: [] },
              { s: '비껴 1번', mv: PT([-13, -62], [13, -62], [66, 13]), dur: 1.3, face: 'T1', mk: [] },
              { s: '안쪽 1번', mv: PT([-20, -26], [30, -32], [36, 36]), dur: 1.3, face: 'T1', mk: [] }
            ],
            roles: R0({ T1: ['북서', ''], T2: ['북동', ''], H1: ['2징 쪽', ''], H2: ['2징 쪽', ''], D1: ['2징 쪽', ''], D2: ['2징 쪽', ''], D3: ['2징 쪽', ''], D4: ['2징 쪽', ''] }),
            sw: { 0: '첫 줄이 + 이면 안쪽부터, □ 이면 바깥부터.' },
            kp: ['+ = 안쪽 2번 → 밖 2번 → 비껴 → 안쪽', '한 줄 = 5m 한 칸'] },

          { h: '세계의 강하 = 가까운 둘은 탱커가 따로따로, 나머지 여섯은 2징에 모여 한 덩이로', en: 'Cosmo Dive', cast: '세계의 강하',
            d: [...MARKS, AOU(), HIT([-18, -20], 40, 2, { on: 'T1' }), HIT([34, -34], 40, 2, { on: 'T2' }), HIT([46, 46], 30, 2, { c: YEL }), HIT(HOME6.T1, 25, 3, { on: 'T1' }), HIT(HOME6.T2, 25, 3, { on: 'T2' })],
            cap: '세계의 화살이 끝나자마자 이어짐 · 가장 가까운 두 명에게 둘레 8m 강공격, 먼 쪽 한 명에게 둘레 6m 함께 맞기 → 탱커 둘은 과녁 안에서 서로 8m 넘게 벌리고, 여섯 명은 과녁 가장자리 2징에 모임 · 끝나면 바로 「이름 없는 평타」 두 번 → T2는 다시 바깥으로',
            start: END1,
            steps: [
              '[자리] T1은 보스 바로 앞, T2는 북동쪽: 여섯 명은 2징에 모임.',
              '[세계의 강하] 한꺼번에 터짐: 탱커 둘은 저마다 생존기로 버티고, 여섯 명은 함께 나눠 맞음.',
              '[이름 없는 평타] T2가 바깥으로 달림: T1과 T2 둘레 5m에 두 번.'
            ],
            seq: [
              { s: '가까운 둘 = 탱커', mv: PT([-18, -20], [34, -34], [46, 46]), dur: 1.4, face: 'T1', tg: { T1: AO, T2: AO }, mk: ['T1', 'T2'], mkc: RED },
              { s: '둘 + 함께', cast: '세계의 강하', by: AO, face: 'T1', mk: [] },
              { s: 'T2 바깥', mv: HOME6, dur: 1.8, face: 'T1', mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['가까운 자리', '생존기'], T2: ['가까운 자리', '끝나면 바깥으로'], H1: ['함께 맞기', ''], H2: ['함께 맞기', ''], D1: ['함께 맞기', ''], D2: ['함께 맞기', ''], D3: ['함께 맞기', ''], D4: ['함께 맞기', ''] }),
            kp: ['탱커 둘 = 안에서 따로', '여섯 = 2징'] },

          { h: '파동포: 리미터 해제 = 가장 먼저 나온 원의 옆 칸에서 시작 → 바깥으로 3번, 원이 지나간 쪽으로 돌며 3번', en: 'Unlimited Wave Cannon', cast: '파동포: 리미터 해제',
            d: [...MARKS, AOU(), ZC(P(45, 100), 40, 1, 'bad', 1, { c: '#e0503a' }), ...[0, 1, 2, 3, 4].flatMap(k => [...EX(EA, k + 1, k + 2), PUD(EP[k], k + 2)]), ...EA.map((a, i) => ({ z: 'arrow', a: P(a, 97), b: P(a, 58), w: 14, k: 'warn', c: i ? '#f0803a' : '#e0503a', sq: 1, gq: 1 }))],
            cap: '바깥 여덟 방향 가운데 한 곳에서 둘레 8m 원이 먼저 나오고, 시계 방향이나 반시계 방향으로 셋이 더 이어짐 → 저마다 가운데를 지나 반대편으로 나아감 · 그동안 여덟 명 발밑에 둘레 6m 원이 여섯 번 → 다 함께 움직임 · 가는 길: 먼저 나온 곳의 옆 칸(이어지는 쪽의 반대편)으로 나가면서 3번 → 먼저 나온 곳부터 원이 지나간 쪽으로 돌면서 3번 · 그림은 1징에서 먼저, 시계 방향',
            start: HOME6,
            steps: [
              '[파동포: 리미터 해제] 첫 원이 1징 쪽, 그다음이 B · 2 · C 순서: 모두 가운데로 모임.',
              '[발밑 1번] 가운데에 깔고 북쪽으로 나감: 첫 원은 1징 바깥에서 터짐.',
              '[발밑 2번] 북쪽에 깔고 첫 원이 지나간 1징 쪽으로: 원은 이미 가운데로 들어감.',
              '[발밑 3번] 1징 위쪽에 깔고 시계 방향으로 돎: 원이 지나간 뒤만 따라감.',
              '[발밑 4번] 계속 돌아 B징 바깥으로: 두 번째 원도 지나간 뒤.',
              '[발밑 5 · 6번] B징을 지나 2징 쪽까지: 여섯 번째를 깔고 자기 산개 자리로.'
            ],
            seq: [
              { s: '첫 원 = 1징', cast: '파동포: 리미터 해제', by: AO, mv: Object.assign({}, RING6, { T2: [[70, -10], [40, 20], RING6.T2] }), pack: 1, dur: 2.2, face: 0, mk: [] },
              { s: '1번 → 북쪽', cast: '파동포', by: AO, mv: G8(EP[1]), dur: 1.4, face: 0, mk: [] },
              { s: '2번 → 1징', cast: '파동포', by: AO, mv: G8(EP[2]), dur: 1.4, face: 0, mk: [] },
              { s: '3번 → 돌기', cast: '파동포', by: AO, mv: G8(EP[3]), dur: 1.4, face: 0, mk: [] },
              { s: '4번 → B징', cast: '파동포', by: AO, mv: G8(EP[4]), dur: 1.4, face: 0, mk: [] },
              { s: '5번 → 2징', cast: '파동포', by: AO, mv: G8(EP[5]), dur: 1.4, face: 0, mk: [] }
            ],
            roles: R0({ T1: ['다 함께 이동', ''], T2: ['다 함께 이동', ''], H1: ['다 함께 이동', ''], H2: ['다 함께 이동', ''], D1: ['다 함께 이동', ''], D2: ['다 함께 이동', ''], D3: ['다 함께 이동', ''], D4: ['다 함께 이동', ''] }),
            sw: { 0: '두 번째 원이 오른쪽에 나오면 왼쪽 칸, 왼쪽에 나오면 오른쪽 칸에서 시작.' },
            kp: ['바깥으로 3 · 돌면서 3', '먼저 나온 원만 보기'] },

          { h: '파동포 = 징 여덟 방향 산개로 네 명씩 두 번 → C징에 한 줄로 모여 탱커 둘이 맨 앞', en: 'Wave Cannon', cast: '파동포',
            d: [...MARKS, AOU(), PUD(EP[5], 1), ...W8(['T1', 'H2', 'D1', 'D3'], 2), ...W8(['T2', 'H1', 'D2', 'D4'], 3), HITL(C0, 180, 40, 4, { len: 100, c: YEL }), HIT(HOME6.T1, 25, 5, { on: 'T1' }), HIT(HOME6.T2, 25, 5, { on: 'T2' })],
            cap: '시전 중 네 명씩 두 번, 저마다에게 폭 8m 직선 + 받는 마법 피해 증가 → 시전 끝에 한 줄로 함께 맞기(폭 8m), 맨 앞 두 명이 훨씬 아프게 맞음 · 산개 자리: 북 T1 · 북동 D4 · 동 H2 · 남동 D2 · 남 T2 · 남서 D1 · 서 H1 · 북서 D3, 거리 8m쯤(너무 멀리 가지 않기) · 네 명의 순서는 무작위',
            start: G8(EP[5]),
            steps: [
              '[산개] 여섯 번째 원을 깔고 자기 방향으로: 징보다 안쪽 8m.',
              '[파동포] 네 명에게 직선(예시 T1 · H2 · D1 · D3): 이웃과 겹치지 않게 자리 유지.',
              '[파동포] 남은 네 명(예시 T2 · H1 · D2 · D4): 맞자마자 C징으로.',
              '[함께 맞기] C징 쪽 한 줄: T1 · T2가 맨 앞에서 생존기, 여섯 명은 바로 뒤.',
              '[이름 없는 평타] T1은 북쪽으로, T2는 바깥으로: 둘레 5m 두 번.'
            ],
            seq: [
              { s: '여덟 방향', cast: '파동포', by: AO, mv: Object.assign({}, S8(42), { T1: [[40, -60], S8(42).T1], D3: [[50, -60], [10, -70], S8(42).D3], H1: [[60, 60], [0, 60], S8(42).H1], D1: [[60, 60], [10, 64], S8(42).D1] }), dur: 2.6, face: 0, mk: [] },
              { s: '첫 네 명', cast: '파동포', by: AO, face: 0, mk: ['T1', 'H2', 'D1', 'D3'], mkc: RED },
              { s: '다음 네 명', cast: '파동포', by: AO, face: 0, mk: ['T2', 'H1', 'D2', 'D4'], mkc: RED },
              { s: '탱커 앞 · 여섯 뒤', cast: '파동포', by: AO, mv: Object.assign({}, STK, { T1: [[-28, -20], [-26, 16], STK.T1], H2: [[40, 30], STK.H2], H1: [[-40, 30], STK.H1], D3: [[-46, 0], [-30, 50], STK.D3], D4: [[46, 0], [30, 50], STK.D4] }), dur: 2.2, face: 180, mk: ['T1', 'T2'], mkc: RED },
              { s: '평타 두 번', mv: Object.assign({}, HOME6, { T1: [[-26, 10], [-22, -20], HOME6.T1], T2: [[34, 14], HOME6.T2] }), dur: 2, face: 'T1', mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['북', '한 줄 맨 앞'], T2: ['남', '한 줄 맨 앞'], H1: ['서', ''], H2: ['동', ''], D1: ['남서', ''], D2: ['남동', ''], D3: ['북서', ''], D4: ['북동', ''] }),
            kp: ['징 방향 8m 산개', 'C징 한 줄 · 탱커 앞'] },

          { h: '두 번째 세계의 화살 + 파동포 = 이번에는 처음부터 네 방향으로 나눠 피하고, 끝나는 자리가 곧 산개 자리', en: 'Cosmo Arrow (outside first) · Wave Cannon', cast: '세계의 화살',
            d: [...MARKS, AOU(), ...AR(10, 20, 1), ...AR(5, 10, 2), ...AR(0, 5, 2), ...AR(0, 5, 3), ...AR(10, 15, 3), ...AR(5, 10, 4), ...AR(15, 20, 4), ...AR(10, 15, 5), ...AR(15, 20, 6), ...W8(['T1', 'H2', 'D1', 'D3'], 6), HITL(C0, 180, 40, 7, { len: 100, c: YEL })],
            cap: '「□」(바깥부터): 10m 안쪽 모서리에서 대기 → 바깥 모서리에서 2번 → 안으로 1번 → 옆으로 비껴 1번 → 10m 안에서 끝 · 두 번째 세계의 화살은 끝날 때 파동포 네 명씩 두 번이 겹치고 바로 C징 한 줄로 이어짐 → 둘씩 자기 산개 자리 가까운 모서리에서 움직임: 북서 T1 · D3 / 북동 D4 · H2 / 남동 D2 · T2 / 남서 D1 · H1 · 안쪽부터 나오면 앞의 카드 순서로 같은 네 방향에서',
            start: HOME6,
            steps: [
              '[바깥부터] 가장자리 폭 10m가 먼저: 둘씩 안쪽 모서리에서 대기.',
              '[밖으로] 터지자마자 바깥 모서리로 나가 2번: 안쪽 10m가 두 번 연달아 터짐.',
              '[안으로] 처음 자리로 돌아와 1번: 십자와 10~15m 칸이 함께 터짐.',
              '[비껴 서기] 옆으로 한 칸씩 비껴 1번: 5~10m 칸과 가장자리 칸이 함께 터짐.',
              '[산개 자리] 10m 안 여덟 방향으로: 북 T1부터 시계 방향으로 D4 · H2 · D2 · T2 · D1 · H1 · D3.',
              '[파동포] 마지막 가장자리 칸과 함께 네 명, 바로 이어 남은 네 명: 제자리에서 맞음.',
              '[함께 맞기] C징에 한 줄: T1 · T2가 맨 앞, 끝나면 이름 없는 평타 두 번.'
            ],
            seq: [
              { s: '□ = 바깥부터', cast: '세계의 화살', by: AO, mv: { T1: [-36, -42], D3: [-43, -33], D4: [36, -42], H2: [43, -33], D2: [43, 33], T2: [[80, 10], [36, 42]], D1: [-36, 42], H1: [-43, 33] }, dur: 2.4, face: 0, mk: [] },
              { s: '밖 1 · 2번', mv: { T1: [-57, -64], D3: [-66, -56], D4: [57, -64], H2: [66, -56], D2: [66, 56], T2: [57, 64], D1: [-57, 64], H1: [-66, 56] }, dur: 1.4, face: 0, mk: [] },
              { s: '안 1번', mv: { T1: [-32, -42], D3: [-42, -34], D4: [32, -42], H2: [42, -34], D2: [42, 34], T2: [32, 42], D1: [-32, 42], H1: [-42, 34] }, dur: 1.4, face: 0, mk: [] },
              { s: '비껴 1번', mv: { T1: [-12, -62], D3: [-62, -12], D4: [12, -62], H2: [62, -12], D2: [62, 12], T2: [12, 62], D1: [-12, 62], H1: [-62, 12] }, dur: 1.4, face: 0, mk: [] },
              { s: '여덟 방향', mv: S8(42), dur: 1.4, face: 0, mk: [] },
              { s: '네 명씩 두 번', cast: '파동포', by: AO, face: 0, mk: ['T1', 'H2', 'D1', 'D3'], mkc: RED },
              { s: 'C징 한 줄', cast: '파동포', by: AO, mv: Object.assign({}, STK, { T1: [[-28, -20], [-26, 16], STK.T1], H2: [[40, 30], STK.H2], H1: [[-40, 30], STK.H1], D3: [[-46, 0], [-30, 50], STK.D3], D4: [[46, 0], [30, 50], STK.D4] }), dur: 2.2, face: 180, mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['북서 모서리', '산개 북'], D3: ['북서 모서리', '산개 북서'], D4: ['북동 모서리', '산개 북동'], H2: ['북동 모서리', '산개 동'], D2: ['남동 모서리', '산개 남동'], T2: ['남동 모서리', '산개 남'], D1: ['남서 모서리', '산개 남서'], H1: ['남서 모서리', '산개 서'] }),
            sw: { 0: '두 번의 세계의 화살 가운데 어느 쪽이 안쪽부터일지는 정해져 있지 않음.' },
            kp: ['□ = 밖 2번 → 안 → 비껴 → 안쪽', '둘씩 네 모서리'] },

          { h: '두 번째 리미터 해제 + 세계의 강하 = 여섯 번을 다 피하고 근접 한 명, 강하를 맞고 나머지 근접 한 명이 리미트 브레이크', en: 'Unlimited Wave Cannon · Cosmo Dive', cast: '파동포: 리미터 해제',
            d: [...MARKS, AOU(), ZC(P(0, 100), 40, 1, 'bad', 1, { c: '#e0503a' }), ...EB.map((a, i) => ({ z: 'arrow', a: P(a, 97), b: P(a, 58), w: 14, k: 'warn', c: i ? '#f0803a' : '#e0503a', sq: 1, gq: 1 })), ...EX(EB, 1, 2), PUD(EQ[0], 2), ...EX(EB, 3, 3), PUD(EQ[2], 3), ZC(P(45, 60), 40, 4, 'bad', 4, { c: '#f0803a' }), PUD(EQ[4], 4), HIT([44, 4], 40, 5, { on: 'T1' }), HIT([4, 48], 40, 5, { on: 'T2' }), HIT([-76, -14], 30, 5, { c: YEL })],
            cap: '피하는 법은 첫 번째와 같음: 먼저 나온 곳의 옆 칸으로 3번, 지나간 쪽으로 돌며 3번 · 여섯 번째가 터지자마자 「세계의 강하」 → 여섯 명은 그대로 과녁 밖에 모이고, 탱커 둘은 보스 반대편으로 가서 따로 맞음 · 근접 리미트 브레이크: 첫 사람은 여섯 번을 다 피한 뒤 바깥에서, 둘째 사람은 강하를 맞은 뒤 가까이에서 · 그림은 A징에서 먼저, 반시계 방향',
            start: STK,
            steps: [
              '[파동포: 리미터 해제] 첫 원이 A징, 그다음이 4 · D · 3 순서: 모두 가운데로 모임.',
              '[발밑 1 · 2번] 가운데에 깔고 1징 쪽으로: 첫 원은 A징 바깥에서 터짐.',
              '[발밑 3 · 4번] 원이 지나간 A징을 지나 반시계 방향으로: 4징 바깥까지.',
              '[발밑 5 · 6번] 여섯 명은 D징 바깥에서 멈춤: 탱커 둘은 보스 반대편으로 달리고, D1이 리미트 브레이크.',
              '[세계의 강하] T1 동쪽 · T2 남쪽에서 따로, 여섯 명은 함께 맞음: 바로 이어 D2가 리미트 브레이크.',
              '[이름 없는 평타] T1은 북쪽으로, T2는 바깥으로: 여섯 명은 안쪽으로 돌아옴.'
            ],
            seq: [
              { s: '첫 원 = A징', cast: '파동포: 리미터 해제', by: AO, mv: Object.assign({}, RING6, { T1: [[-26, 20], [-26, -14], RING6.T1] }), pack: 1, dur: 2.2, face: 0, mk: [] },
              { s: '1 · 2번 → 1징', cast: '파동포', by: AO, mv: G8(EQ[1]), dur: 1.4, face: 0, mk: [] },
              { s: '3 · 4번 → 4징', cast: '파동포', by: AO, mv: Object.fromEntries(Object.entries(G8(EQ[3])).map(([r, p]) => [r, [G8(EQ[2])[r], p]])), dur: 2, face: 0, mk: [] },
              { s: '탱커는 반대편', cast: '파동포', by: AO, mv: PT([[0, -50], [40, -30], [44, 4]], [[20, -46], [46, 0], [30, 34], [4, 48]], [-76, -14]), dur: 2.4, face: 0, mk: { D1: 'LB' }, mkc: { D1: YEL } },
              { s: '따로 둘 + 함께', cast: '세계의 강하', by: AO, face: 'T1', mk: { D2: 'LB' }, mkc: { D2: YEL } },
              { s: '평타 두 번', mv: Object.assign({}, HOME6, { T1: [[30, -20], HOME6.T1], T2: [[50, 40], [80, 0], HOME6.T2], H1: [[-50, 30], HOME6.H1], H2: [[-40, 40], HOME6.H2], D2: [[-30, 36], [0, 30], HOME6.D2], D4: [[-40, 50], [0, 56], HOME6.D4] }), dur: 2.4, face: 'T1', mk: ['T1', 'T2'], mkc: RED }
            ],
            roles: R0({ T1: ['보스 동쪽', '강하 따로'], T2: ['보스 남쪽', '강하 따로'], D1: ['리미트 브레이크', '여섯 번 뒤'], D2: ['리미트 브레이크', '강하 뒤'], H1: ['함께 맞기', ''], H2: ['함께 맞기', ''], D3: ['함께 맞기', ''], D4: ['함께 맞기', ''] }),
            kp: ['근접 둘 = 여기서 사용', '탱커는 반대편'] },

          { h: '세계의 메테오 1 = 가운데에 깔고 여덟 방향으로 → 작은 혜성 여섯은 마법, 큰 메테오 둘은 원거리가 리미트 브레이크로 제거', en: 'Cosmo Meteor', cast: '세계의 메테오',
            d: [...MARKS, AOU(), HIT(C0, 50, 2, { c: '#f0a040' }), ...R8.map(r => HIT(MS8[r], 25, 3, { on: r })), ...CMT({ sq: 4, gq: 5, out: 'fade' }), ...MTT({ sq: 4 }), HIT(C0, 80, 5, { c: '#b070ff' })],
            cap: '모두 가운데에 모여 둘레 10m 원을 한곳에 겹쳐 깔고 여덟 방향으로 → 저마다 둘레 5m 피해를 두 번 → 바깥에 「세계의 혜성」 여섯과 「세계의 메테오」 둘(A징 · C징 고정) · 혜성이 먼저 떨어지므로 마법 딜러가 먼저, 이어서 원거리 딜러 · 하나라도 떨어지면 전멸 · 산개: 북 D3 · 북동 D4 · 동 H2 · 남동 D2 · 남 T2 · 남서 D1 · 서 H1 · 북서 T1 · 회복이 닿도록 너무 멀리 가지 않음',
            start: HOME6,
            steps: [
              '[모이기] 보스 발밑으로 바짝: 여덟 명의 큰 원이 한곳에 겹침.',
              '[산개] 원이 생기면 바깥 여덟 방향으로: 둘레 10m가 터질 때 징 앞까지.',
              '[개인 피해] 저마다 둘레 5m가 두 번: 겹치지 않게 자리를 지키고 힐러는 계속 회복.',
              '[세계의 혜성] 작은 혜성 여섯 + 큰 메테오 둘: 먼저 떨어지는 것은 작은 혜성.',
              '[마법 리미트 브레이크] D4가 가운데를 겨눠 사용: 혜성 여섯이 한 번에 사라짐.'
            ],
            seq: [
              { s: '한곳에 겹치기', cast: '세계의 메테오', by: AO, mv: Object.assign({}, MR6, { T2: [[70, 10], [36, 30], MR6.T2] }), pack: 1, dur: 2.2, face: 0, mk: [] },
              { s: '여덟 방향', cast: '세계의 메테오', by: AO, mv: MS8, dur: 1.6, face: 0, mk: [] },
              { s: '저마다 두 번', by: AO, face: 0, mk: [] },
              { s: '혜성 6 · 메테오 2', by: AO, face: 0, tint: DARK, mk: [] },
              { s: 'D4 리미트 브레이크', by: AO, face: 0, tint: STAR, mk: { D4: 'LB' }, mkc: { D4: YEL } }
            ],
            roles: R0({ T1: ['북서', ''], T2: ['남', ''], H1: ['서', '계속 회복'], H2: ['동', '계속 회복'], D1: ['남서', ''], D2: ['남동', ''], D3: ['북', '다음 리미트 브레이크'], D4: ['북동', '혜성에 리미트 브레이크'] }),
            kp: ['작은 혜성 = 마법', '큰 메테오 = 원거리'] },

          { h: '세계의 메테오 2 = 원거리가 큰 메테오 둘을 한 줄로 제거 → 표적 셋은 멀리, 나머지는 함께: D3에 표적이 없으면 A징 · 있으면 C징', en: 'Cosmo Meteor · Flare x3', cast: '세계의 메테오',
            d: [...MARKS, AOU(), ...MTT({ gq: 1, out: 'fade' }), HITL([0, -94], 180, 40, 1, { len: 160, c: '#7ad0ff' }), HIT([0, -64], 30, 3, { c: YEL }), ...[[-90, 0], [90, 0], [0, 88]].map(p => HIT(p, 45, 3, { c: '#e8543a' })), HIT([0, 64], 30, 5, { c: YEL }), ...[[-90, 0], [90, 0], [0, -88]].map(p => HIT(p, 45, 5, { c: '#e8543a' }))],
            cap: '큰 메테오 둘은 A징과 C징에 마주 있음 → 원거리 딜러가 북쪽 끝에서 남쪽을 보고 한 줄로 두 개를 함께 · 바로 이어 무작위 세 명에게 거리로 줄어드는 큰 피해 표적, 나머지 다섯 가운데 한 명에게 함께 맞기 · 원거리 딜러(D3)를 기준으로 정함: D3에 표적이 없으면 다섯 명이 A징, D3에 표적이 있으면 D3은 북쪽 끝에 남고 다섯 명이 C징 · 표적 셋은 서로와 다섯 명에게서 가장 멀리',
            start: MS8,
            steps: [
              '[원거리 리미트 브레이크] D3이 북쪽 메테오 뒤에서 남쪽을 보고 사용: 큰 메테오 둘이 함께 사라짐.',
              '[표적 셋] D3에 표적이 없는 경우(예시 D1 · D2 · H1): D1 서쪽 끝, D2 동쪽 끝, H1 남쪽 끝, 나머지는 A징으로.',
              '[함께 맞기] 다섯 명은 A징에서 나눠 맞고: 표적 셋은 끝에서 저마다 버팀.',
              '[D3에 표적이 있으면] 반대로(예시 D3 · D1 · T2): D3은 북쪽 끝, D1 서쪽 끝, T2 동쪽 끝, 나머지는 C징으로.',
              '[함께 맞기] 다섯 명은 C징에서 나눠 맞음: 끝나면 바로 매직 넘버를 준비.'
            ],
            seq: [
              { s: 'D3 리미트 브레이크', by: AO, mv: { D3: [[-18, -58], [-18, -88], [0, -94]], T1: [-44, -34] }, dur: 1.8, pface: { D3: 180 }, face: 0, tint: STAR, mk: { D3: 'LB' }, mkc: { D3: YEL } },
              { s: 'D3 표적 없음', cast: '세계의 메테오', by: AO, mv: { D1: [[-70, 30], [-90, 0]], D2: [[70, 30], [90, 0]], H1: [[-30, 40], [0, 88]], D3: [0, -76], T1: [-12, -66], D4: [12, -66], H2: [[40, -36], [6, -54]], T2: [[36, 40], [44, -20], [-6, -54]] }, dur: 2.6, face: 0, mk: ['D1', 'D2', 'H1'], mkc: RED },
              { s: '다섯 = A징', cast: '세계의 메테오', by: AO, face: 0, mk: [] },
              { s: 'D3 표적 있음', cast: '세계의 메테오', by: AO, mv: { D3: [0, -88], D1: [-90, 0], T2: [[40, -40], [90, 0]], D2: [[70, 50], [12, 66]], H1: [0, 78], T1: [[-46, -40], [-48, 30], [-12, 66]], D4: [[30, -40], [50, 24], [7, 53]], H2: [[24, -34], [44, 10], [30, 44], [-7, 53]] }, dur: 2.8, face: 0, mk: ['D3', 'D1', 'T2'], mkc: RED },
              { s: '다섯 = C징', cast: '세계의 메테오', by: AO, face: 0, mk: [] }
            ],
            roles: R0({ D3: ['큰 메테오에 리미트 브레이크', '표적 없으면 A · 있으면 북쪽 끝'], D1: ['표적이면 서쪽 끝', ''], D2: ['표적이면 동쪽 끝', ''], H1: ['표적이면 남쪽 끝', ''], T2: ['표적이면 동쪽 끝', ''], T1: ['함께 맞기', ''], H2: ['함께 맞기', ''], D4: ['함께 맞기', ''] }),
            sw: { 3: '네 번째 장면은 D3에 표적이 뜬 다른 경우를 이어서 보여 줌: 실제로는 둘 중 하나만 나옴.' },
            kp: ['D3 표적 없음 = A · 있음 = C', '표적 셋 = 끝으로'] },

          { h: '매직 넘버 두 번 = 탱커가 피해를, 바로 뒤 힐러가 디버프를 리미트 브레이크로 막음 → 코드: ＊＊미＊ 전에 처치', en: 'Magic Number · Run: ****mi*', cast: '매직 넘버',
            d: [...MARKS, AOU(), LBZ(1, '#ffd860'), LBZ(2, '#6ad08a'), LBZ(3, '#ffd860'), LBZ(4, '#6ad08a')],
            cap: '「매직 넘버」 = 탱커 리미트 브레이크 없이는 버틸 수 없는 전체 공격 + 여덟 명에게 6초 뒤 쓰러지는 디버프 → 디버프는 힐러 리미트 브레이크로만 풀림 · 피해가 들어온 뒤 디버프가 붙기까지 1~2초 걸리므로, 힐러는 디버프 아이콘을 눈으로 본 다음에 사용(너무 빠르면 풀리지 않음) · 첫 번째 T1 → H1, 두 번째 T2 → H2 · 마지막 「코드: ＊＊미＊」 시전이 끝나면 전멸',
            start: END8,
            steps: [
              '[매직 넘버] 모두 다시 모여 첫 시전: 끝나기 직전에 T1이 리미트 브레이크.',
              '[디버프 해제] 여덟 명에게 매직 넘버 디버프: 뜬 것을 보고 H1이 리미트 브레이크.',
              '[매직 넘버] 두 번째 시전: 이번에는 T2가 리미트 브레이크.',
              '[디버프 해제] 같은 방법으로 H2가 리미트 브레이크: 이제 더 막을 기술이 없음.',
              '[코드: ＊＊미＊] 시전이 끝나기 전에 처치: 남은 공격을 모두 쏟아부음.'
            ],
            seq: [
              { s: 'T1 리미트 브레이크', cast: '매직 넘버', by: AO, mv: { T1: [[-44, 40], [-40, -10], [0, -28]], T2: [[60, -30], [24, -34]], D1: [[-60, 14], [-20, 18]], D2: [[24, 40], [20, 18]], H1: [[-24, 64], [-12, 40]], H2: [[20, 44], [12, 40]], D3: [[-40, -60], [-60, 0], [-36, 34]], D4: [[34, 44], [36, 34]] }, dur: 2.8, face: 'T1', tint: STAR, mk: { T1: 'LB' }, mkc: { T1: YEL } },
              { s: 'H1 리미트 브레이크', by: AO, face: 'T1', tint: HOLY, mk: { H1: 'LB' }, mkc: { H1: GRN } },
              { s: 'T2 리미트 브레이크', cast: '매직 넘버', by: AO, face: 'T1', tint: STAR, mk: { T2: 'LB' }, mkc: { T2: YEL } },
              { s: 'H2 리미트 브레이크', by: AO, face: 'T1', tint: HOLY, mk: { H2: 'LB' }, mkc: { H2: GRN } },
              { s: '마지막 화력', cast: '코드: ＊＊미＊', by: AO, face: 'T1', tint: DARK, tg: TGT(AO), mk: [] }
            ],
            roles: R0({ T1: ['첫 번째', '시전 끝에 맞춰'], H1: ['첫 번째', '디버프를 본 뒤'], T2: ['두 번째', '시전 끝에 맞춰'], H2: ['두 번째', '디버프를 본 뒤'], D1: ['공격', ''], D2: ['공격', ''], D3: ['공격', ''], D4: ['공격', ''] }),
            fx: [['d', '매직 넘버', '여덟 명', '6초', '끝나면 쓰러짐 · 힐러 리미트 브레이크로만 풀림']],
            kp: ['탱커 = 맞기 전 · 힐러 = 맞은 뒤', 'T1 → H1, T2 → H2'] }
        ] },

    ]))),
    // 외생기 시각표: [페이즈, 전투 시작부터 초, 이름, 종류, 탱커, 카드(0부터), 장면] — 바꾼 법은 audit 끝 줄
    EV: [
      ['top1', 81, '고출력 파동포 P', 'stack', null, 4, 1], ['top1', 87, '고출력 파동포 P', 'stack', null, 4, 2], ['top1', 93, '고출력 파동포 P', 'stack', null, 4, 3], ['top1', 99, '고출력 파동포 P', 'stack', null, 4, 4], ['top1', 108, '확산 파동포 P', 'tb', 'T1·T2', 5, 2],
      ['top2', 136, '태양 광선', 'tb', 'T1·T2', 0, 4], ['top2', 181, '집중 조명', 'stack', null, 3, 5], ['top2', 217, '쾌검난무: 오메가', 'tb', 'T1·T2', 5, 6], ['top2', 231, '메테오: 오메가', 'big', null, 6, 4], ['top2', 240, '세계의 기억', 'big', null, 6, 5],
      ['top3', 310, '헬로 월드', 'aoe', null, 2, 1], ['top3', 333, '잠재적 오류', 'aoe', null, 2, 4], ['top3', 354, '잠재적 오류', 'aoe', null, 3, 2], ['top3', 375, '잠재적 오류', 'aoe', null, 4, 2], ['top3', 396, '잠재적 오류', 'aoe', null, 5, 2], ['top3', 419, '치명적인 오류', 'big', null, 5, 5], ['top3', 440, '감지식 파동포', 'aoe', null, 6, 4],
      ['top4', 479, '파동포', 'stack', null, 0, 3], ['top4', 489, '파동포', 'stack', null, 1, 5], ['top4', 499, '파동포', 'stack', null, 2, 2], ['top4', 514, '블루 스크린', 'big', null, 2, 6],
      ['top5', 540, '태양 광선', 'tb', 'T1', 0, 2], ['top5', 543, '태양 광선', 'tb', 'T2', 0, 3], ['top5', 556, '코드: ＊＊미＊[델타]', 'big', null, 0, 4], ['top5', 578, '연쇄 오류', 'aoe', null, 1, 4], ['top5', 590, '에너지 투사', 'stack', null, 2, 4],
      ['top6', 622, '태양 광선', 'tb', 'T1', 0, 1], ['top6', 625, '태양 광선', 'tb', 'T2', 0, 1], ['top6', 638, '코드: ＊＊미＊[시그마]', 'big', null, 0, 2], ['top6', 660, '파동포', 'aoe', null, 0, 6],
      ['top7', 711, '태양 광선', 'tb', 'T1', 0, 1], ['top7', 714, '태양 광선', 'tb', 'T2', 0, 1], ['top7', 727, '코드: ＊＊미＊[오메가]', 'big', null, 0, 2], ['top7', 793, '태양 광선', 'tb', 'T1', 3, 2], ['top7', 796, '태양 광선', 'tb', 'T2', 3, 2], ['top7', 815, '맹목적인 믿음', 'kb', null, 3, 3],
      ['top8', 884, '세계의 기억', 'big', null, 0, 2], ['top8', 915, '세계의 강하', 'tb', 'T1·T2', 2, 2], ['top8', 915, '세계의 강하', 'stack', null, 2, 2], ['top8', 952, '파동포', 'aoe', null, 4, 2], ['top8', 960, '파동포(함께 맞기)', 'stack', null, 4, 4], ['top8', 986, '파동포', 'aoe', null, 5, 6], ['top8', 994, '파동포(함께 맞기)', 'stack', null, 5, 7], ['top8', 1028, '세계의 강하', 'tb', 'T1·T2', 6, 5], ['top8', 1028, '세계의 강하', 'stack', null, 6, 5], ['top8', 1053, '세계의 메테오', 'aoe', null, 7, 3], ['top8', 1071, '세계의 메테오', 'stack', null, 8, 3], ['top8', 1083, '매직 넘버', 'big', null, 9, 1], ['top8', 1099, '매직 넘버', 'big', null, 9, 3]
    ],
    SRC: [
      ['한섭 게임 데이터 · Action / BNpcName / Status / ContentFinderCondition (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '기술 이름(번호로 맞춤) · 범위 · 몹 이름 · 디버프 이름 · 콘텐츠 이름'],
      ['절 오메가 검증전 공략 시트(한국 공대 · 글과 자리 그림)', 'https://docs.google.com/spreadsheets/d/1Hp9JdOPMhcAdCIwErMCsw6VH7ju_5oyobagtnT_TgKA/edit', '외생기 시각 · 피해량 표 · 1~6페이즈 자리 그림 · 우선순위 · 처리 방식 이름 · 어느 방식을 많이 쓰는지'],
      ['절 오메가 검증전 공략글 모음(한섭 게시판)', 'https://www.inven.co.kr/board/ff14/4338/7039', '한섭 공략 영상 목록과 시트 배포 글'],
      ['절 오메가 검증전(한글 위키)', 'https://femiwiki.com/w/%EC%A0%88_%EC%98%A4%EB%A9%94%EA%B0%80_%EA%B2%80%EC%A6%9D%EC%A0%84', '페이즈 순서 · 기술 설명 · 디버프 이름'],
      ['The Omega Protocol (Ultimate) (영문 위키)', 'https://ffxiv.consolegameswiki.com/wiki/The_Omega_Protocol_(Ultimate)', '기믹 규칙 · 모양 · 전멸 조건'],
      ["TOP (Elemental) · Tuufless's FFXIV Notes", 'https://ffxiv.tuufless.com/elemental/top/', '징 좌표 · 처리 순서 대조'],
      ['공개 타임라인(cactbot) · the_omega_protocol', 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/ultimate/the_omega_protocol.txt', '기술 번호 · 시간 순서']
    ],
    VID: [],
    audit: AUDIT
  });
})();
