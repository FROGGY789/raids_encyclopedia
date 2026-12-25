/* notes-ew-p1.js — 마의 전당 판데모니움: 변옥편 1 + 변옥편(영웅) 1 (에리크토니오스)
 * 열쇠 pdn1 · pdns1 · 페이즈 p1w~p1d · ps1w~ps1e · lv 90
 * 자료: 한섭 게임 데이터(ContentFinderCondition 808 · 809 · BNpcName 10345 · 10576 에리크토니오스 · Action 65D9 · 65DA · 65DF · 65E0 · 65E5~65F4 · 65F6~662A · 6CC5 · 6CC6 · 6C75 · 6C76 · 6DA2 · 6DA3 · 6DA6~6DAD · 6EC1 · 6EC2 한글 이름
 *       · Status 2739 얼음의 침식 · 2740 불의 침식 · 2741 시한부 사슬 · 2742 근거리 사슬 · 2743 원거리 사슬 · 2744 근거리 사슬: 발동 · 2745 원거리 사슬: 발동 · 2941 받는 마법 피해량 증가)
 *       · 영문 위키 · 공개 타임라인 · 트리거 · 공개 전투 모듈(결정 배열 · 칸 크기 · 감옥 칸 색) · 한국어 공략 글 · 표(파티 자리) · 영문 공략. 영상은 못 봄 → audit
 * 지형: 40m × 40m 네모 경기장(그림 반폭 100 · 1m = 5) · 얼음불 침식 = 일반은 19m 칸 4개 · 영웅은 12m 칸 9개 · 광염 감옥 = 반지름 20m 둥근 방, 8조각 × 안 · 밖(경계 12m)
 * 규칙: 줄마다 3D 한 장면(seq 하나) · 줄 맨 앞 [키워드] · 「머리: 설명」 · 물건은 글 순서대로 나타나고 끝나면 사라짐 · 카드끼리 이어짐(H.chain) · 날것 sq/gq 만 씀
 *       · 감옥의 바깥 칸(안쪽이 비어 있는 부채꼴)은 엔진 장판으로 못 그려서 「감옥 바닥」 모형(models3d-raid.js)이 칸 색 · 터지는 칸을 그림 */
(function () {
  'use strict';
  const H = window.JamHW; if (!H) return;
  const { P, chain } = H;

  const ER = '에리크토니오스', ERC = '#8a7434', GT = '결정 탑', GTC = '#7a6ab0', FL = '감옥 바닥', FLC = '#c08a5a';
  const R8 = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4'];
  const DARK = { c: '#3a2a6a', a: 0.3 }, DEEP = { c: '#200a40', a: 0.42 }, FTINT = { c: '#c0501a', a: 0.3 };
  const FIRE = '#e8703a', ICE = '#3aa0e8', DOOM = '#a050e0', REDM = '#d24545', PURP = '#a060e0', GOLD = '#e0b030';
  const ARENA = { arena: 'rect', w: 100, h: 100, rail: false };
  const XB = (b, xy, c, o = {}) => Object.assign({ b, xy, r: 10, c }, o);
  const ZC = (xy, r, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'c', xy, r, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const BQ = (a, b, w, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'band', a, b, w, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const DQ = (xy, r1, r2, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'donut', xy, r1, r2, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const CQ = (xy, dir, w, len, sq, k = 'bad', gq, o = {}) => Object.assign({ z: 'cone', xy, dir, w, len, k }, sq ? { sq } : {}, gq ? { gq } : {}, o);
  const ON = (r, xy, rad, sq, k, gq, o = {}) => Object.assign({ z: 'c', on: r, xy, r: rad, k, sq, gq, fall: 0 }, o);
  const MK = (m, xy, o = {}) => Object.assign({ m, xy }, o);
  const TE = (a, b, pa, pb, c, sq, gq, o = {}) => Object.assign({ te: [a, b], teP: [pa, pb], c, sq, gq }, o);
  const TGT = r => Object.fromEntries(R8.map(x => [x, r]));
  const NM = (n, i) => n + (i ? '#' + (i + 1) : '');
  const WK = n => 'https://ffxiv.consolegameswiki.com/wiki/' + n;
  const CB = f => 'https://github.com/OverlayPlugin/cactbot/blob/main/ui/raidboss/data/06-ew/raid/' + f;
  const r1 = v => +v.toFixed(1);
  const PP = (a, d, c = [0, 0]) => { const q = P(a, d); return [r1(c[0] + q[0]), r1(c[1] + q[1])]; };
  const AS = (o, ...x) => Object.assign({}, o, ...x);

  // 경기장 밖으로 넘치는 장판 자르기(재생편과 같은 방법): 부채꼴 · 띠 · 도넛은 clip:1 · 넘치는 원은 안쪽 0.5 도넛(clip:1)
  const CLP = (PH, rect = [100, 100]) => {
    const pt = v => !v ? null : Array.isArray(v) ? (v.length && Array.isArray(v[0]) ? pt(v[v.length - 1]) : v) : v.to !== undefined ? pt(v.to) : v.at ? P(v.at[0], v.at[1]) : v.xy || null;
    PH.forEach(ph => ph.cards.forEach(c => { const d = c.d || [], cur = {}, AT = [], sq4 = d.some(o => o && o.arena === 'rect');
      const over = (p, r) => sq4 ? Math.max(Math.abs(p[0]) + r - rect[0], Math.abs(p[1]) + r - rect[1]) : Math.hypot(p[0], p[1]) + r - 100;
      Object.entries(c.start || {}).forEach(([r, v]) => { cur[r] = pt(v); });
      (c.seq || []).forEach((f, j) => { Object.entries(f.mv || {}).forEach(([r, v]) => { const q = v !== 'home' && pt(v); if (q) cur[r] = q; }); AT[j + 1] = Object.assign({}, cur); });
      d.forEach((o, i) => { if (!o || !o.z || o.clip || o.k === 'shade' || o.k === 'lit' || o.rot || o.path || o.aim) return;
        const s = o.sq == null ? 1 : +o.sq, who = o.on && AT[s] && AT[s][o.on];
        if (o.z === 'cone' || o.z === 'band') { if (!o.on) o.clip = 1; return; }
        if (o.z === 'donut') { if (o.on && !who) return; if (who) o.xy = who; o.clip = 1; return; }
        if (o.z !== 'c') return; const p = who || o.xy; if (!p || over(p, o.r) <= 3) return;
        const n = Object.assign({}, o, { z: 'donut', r1: 0.5, r2: o.r, clip: 1, xy: p }); delete n.r; delete n.on; d[i] = n; }); }));
    return PH; };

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

  /* 징 · 유닛 */
  const MARKS = sq => { const o = sq ? { sq } : {}; return [MK('A', [0, -88], o), MK('B', [88, 0], o), MK('C', [0, 88], o), MK('D', [-88, 0], o), MK('1', [84, -84], o), MK('2', [84, 84], o), MK('3', [-84, 84], o), MK('4', [-84, -84], o)]; };
  const BOSS = (o = {}) => XB(ER, [0, 0], ERC, AS({ r: 13 }, o));
  // 감옥 바닥: 모형이 칸 색을 그림 · 모양 '불 예고' · '불' · '빛 예고' · '빛'
  const CELL = (o = {}) => XB(FL, [0, 0], FLC, AS({ r: 3, nl: 1 }, o));
  const F = (b, fl) => AS(b != null ? { [ER]: b } : {}, fl != null ? { [FL]: fl } : {});

  /* 자리 공통 */
  const BASE = { T1: [0, -38], T2: [26, -32], D1: [-24, 28], D2: [24, 28], H1: [-46, 40], H2: [46, 40], D3: [-16, 54], D4: [16, 54] };
  const RING = (d, ang) => Object.fromEntries(Object.entries(ang).map(([k, a]) => [k, PP(a, d)]));
  const RANG = { T1: 0, T2: 45, H2: 90, D2: 135, D4: 180, D3: 225, H1: 270, D1: 315 };
  const MX = o => Object.fromEntries(Object.entries(o).map(([k, [x, y]]) => [k, [-x, y]])); // 동 · 서 뒤집기
  // 한곳에 모이기: 서로 12 이상 떨어진 8칸(반지름 25 안)
  const OFF8 = [[0, 0], [13, -6], [-13, -6], [0, 14], [13, 10], [-13, 10], [0, -15], [24, 2]];
  const GATH = (c, who) => Object.fromEntries(who.map((r, i) => [r, [c[0] + OFF8[i][0], c[1] + OFF8[i][1]]]));
  const WEST = { T1: [-14, -46], T2: [-50, -32], D1: [-26, 24], D2: [-52, 42], H1: [-76, 0], H2: [-80, 56], D3: [-28, 62], D4: [-62, 74] };
  const EAST = MX({ T1: WEST.T1, T2: WEST.T2, D1: WEST.D2, D2: WEST.D1, H1: WEST.H2, H2: WEST.H1, D3: WEST.D4, D4: WEST.D3 });

  /* =========================== 일반 =========================== */
  // 넷으로 나뉜 방: 칸 가운데 (±52.5) · 한 칸 95 · 칸 사이 줄 10
  const QC = { NW: [-52.5, -52.5], NE: [52.5, -52.5], SW: [-52.5, 52.5], SE: [52.5, 52.5] }, QK = ['NW', 'NE', 'SW', 'SE'];
  // 결정 순서(아래 → 위) — 예시
  const QG = { NW: '빨빨파', NE: '파빨빨', SW: '빨파파', SE: '파파빨' }, GCOL = { 빨: FIRE, 파: ICE, 보: DOOM };
  const QT = { NW: [-80, -80], NE: [80, -80], SW: [-80, 80], SE: [80, 80] };
  const QTOW = (o = {}) => QK.map((q, i) => XB(NM(GT, i), QT[q], GTC, AS({ r: 9, md: QG[q] }, i ? { nl: 1 } : {}, o)));
  const popB = (s, n) => 'x'.repeat(n) + s.slice(n), popT = (s, n) => s.slice(0, 3 - n) + 'x'.repeat(n);
  const QF = n => Object.fromEntries(QK.map((q, i) => [NM(GT, i), popB(QG[q], n)]));
  const QZ = (n, sq) => [...QK.map(q => BQ([QC[q][0], QC[q][1] - 47.5], [QC[q][0], QC[q][1] + 47.5], 95, sq, 'buf', sq, { c: GCOL[QG[q][n]] })), BQ([0, -100], [0, 100], 10, sq, 'bad', sq), BQ([-100, 0], [-5, 0], 10, sq, 'bad', sq), BQ([5, 0], [100, 0], 10, sq, 'bad', sq)];
  const GA = ['T2', 'D1', 'H1', 'D3'], GB = ['T1', 'D2', 'H2', 'D4']; // 처음 디버프: GA = 불의 침식 · GB = 얼음의 침식 (무작위 · 예시)
  const QP = (who, sx, sy) => ({ [who[0]]: [sx * 24, sy * 28], [who[1]]: [sx * 46, sy * 22], [who[2]]: [sx * 40, sy * 74], [who[3]]: [sx * 62, sy * 48] });
  const DEB = (a, b) => ({ mk: R8, mkc: Object.fromEntries([...GA.map(r => [r, a]), ...GB.map(r => [r, b])]) });
  // 광염 감옥: 조각 가운데 각도 · 안(17~60) · 밖(60~100). 빛 칸 = 안 67.5 · 157.5 · 247.5 · 337.5 / 밖 22.5 · 112.5 · 202.5 · 292.5, 불 칸은 그 반대
  const LIGHT8 = { T1: [337.5, 44], T2: [67.5, 44], D1: [247.5, 40], D2: [157.5, 40], H1: [202.5, 72], H2: [112.5, 72], D3: [202.5, 90], D4: [112.5, 90] };
  const POL = o => Object.fromEntries(Object.entries(o).map(([k, [a, d]]) => [k, PP(a, d)]));
  const TURN = (o, da) => Object.fromEntries(Object.entries(o).map(([k, [a, d]]) => [k, [(a + da + 360) % 360, d]]));
  const MIR = o => Object.fromEntries(Object.entries(o).map(([k, [a, d]]) => [k, [(360 - a) % 360, d]]));
  // 징벌 폭쇄: 서쪽 반의 빛 칸(안 247.5 · 337.5 · 밖 202.5 · 292.5) · 거울 = 동쪽 반의 불 칸
  const WL = { T1: [337.5, 44], T2: [285, 78], D1: [247.5, 34], D2: [247.5, 50], H1: [202.5, 72], H2: [300, 78], D3: [202.5, 90], D4: [292.5, 92] };
  // 동쪽 반의 빛 칸(안 67.5 · 157.5 · 밖 22.5 · 112.5)
  const EL = { T1: [22.5, 72], T2: [67.5, 50], D1: [157.5, 34], D2: [157.5, 50], H1: [105, 78], H2: [120, 78], D3: [112.5, 92], D4: [22.5, 90] };

  H.add({
    key: 'pdn1', raid: '마의 전당 판데모니움: 변옥편 1', en: ['asphodelos: the first circle', 'p1n'], names: ['마의 전당 판데모니움: 변옥편 1', '변옥편 1'], lv: 90,
    BC: { [ER]: ERC, [GT]: GTC, [FL]: FLC },
    ov: { title: '한눈에 보는 변옥편 1층', one: '에리크토니오스. 무기를 든 손 · 결정 색 · 감옥 칸 색을 보고 안전한 반 · 칸으로 옮기는 레이드',
      lines: ['**징벌격** = 무기를 휘두르는 손 쪽 반이 터짐 → 반대쪽 반', '**얼음불 침식** = 불의 침식이면 얼음(파랑) · 얼음의 침식이면 불(빨강) 결정 칸으로 · 맞을 때마다 색이 바뀜', '**광염 감옥** = 둥근 방 · 보스 둘레의 구슬과 같은 색 칸이 터짐 → 다른 색 칸으로', '**징벌 연격** = 한 명이 직선에 밀린 뒤 그 사람에게 다 같이 모임'],
      wipe: '같은 색 결정 거듭 맞음 · 칸 사이 줄 위 · 진 홀리 혼자', text: '처음 바닥: 징벌격(손 쪽 반) · 사슬난류(전체) · 징벌 연격(직선 넉백 → 진 홀리 쉐어) · 통격(탱버). 얼음불 침식: 방이 넷으로 나뉘고 결정 3개씩 → 아래부터 차례로 세 번 폭발, 디버프와 반대 색 칸으로. 광염 감옥: 둥근 방 여덟 조각의 불 칸 · 빛 칸이 번갈아 터짐(폭쇄) · 손 쪽 반까지 겹침(징벌 폭쇄) → 감옥 폐쇄. 뒤에는 얼음불 침식(끝에 징벌격이 겹침)과 광염 감옥이 되풀이.',
      flow: [['처음 바닥', '징벌격 · 연격', '통격', ERC], ['얼음불 침식', '반대 색 결정', '세 번 폭발', ICE], ['광염 감옥', '폭쇄 · 칸 색', '징벌 폭쇄', FIRE], ['되풀이', '침식 + 징벌격', '감옥', '#6a5a90']] },
    PH: CUT(CLP(chain([
      /* ---------------- 준비 ---------------- */
      { id: 'p1w', name: '준비 · 추천 징 · 에리크토니오스', color: '#6a5a90',
        wake: '들어가기 전에: 40m 네모 경기장. 징 A 북 · B 동 · C 남 · D 서 · 1 북동 · 2 남동 · 3 남서 · 4 북서(예시). 얼음불 침식 때 방이 넷으로 나뉘면 이 징으로 칸을 부름.',
        cards: [
          { h: '준비 · 추천 징 · 네모 경기장 · 기본 자리', en: 'Arena · Waymarks · Default spots', cast: '',
            d: [ARENA, BOSS(), ...MARKS(2)],
            cap: '40m × 40m 네모 경기장 · 에리크토니오스는 가운데 · 싸우는 동안 바닥이 네 칸(얼음불 침식) · 둥근 감옥(광염 감옥)으로 바뀌었다가 돌아옴 · 징은 예시',
            start: BASE,
            steps: [
              '[경기장] 40m × 40m 네모 경기장: 에리크토니오스는 가운데 · 두 팔에 사슬 무기를 감고 있음.',
              '[추천 징] A 북 · B 동 · C 남 · D 서 · 1 북동 · 2 남동 · 3 남서 · 4 북서(예시): 자리를 부를 때 씀.',
              '[기본 자리] T1이 북쪽에서 잡고 나머지는 남쪽: 에리크토니오스는 T1을 봄.'
            ],
            seq: [
              { s: '경기장', mv: RING(66, RANG) },
              { s: '징 찍기' },
              { s: '기본 자리', mv: BASE, tg: TGT(ER), face: 'T1' }
            ],
            seqMap: [1, 2, 3],
            roles: [['북쪽 탱커', ''], ['보조 탱커', ''], ['남서', ''], ['남동', ''], ['근딜', ''], ['근딜', ''], ['원딜', ''], ['원딜', '']],
            kp: ['보스는 T1을 봄', '오른손 · 왼손은 보스 기준'] }
        ] },

      /* ---------------- 처음 바닥 ---------------- */
      { id: 'p1a', name: '처음 바닥 · 징벌격 · 징벌 연격 · 통격', color: ERC,
        wake: '징벌격은 에리크토니오스가 무기를 돌리는 손만 보면 됨. 보스 기준 오른손이라 마주 보고 있으면 내 왼쪽임.',
        cards: [
          { h: '징벌격(무기 든 손 쪽 반) 두 번 · 사슬난류(전체)', en: "Gaoler's Flail · Warder's Wrath", cast: '징벌격',
            d: [ARENA, ...MARKS(), BOSS(), CQ([0, 0], 90, 180, 300, 1, 'warn', 1), CQ([0, 0], 90, 180, 300, 2, 'bad', 2), CQ([0, 0], 270, 180, 300, 3, 'warn', 3), CQ([0, 0], 270, 180, 300, 4, 'bad', 4)],
            cap: '징벌격 = 사슬 무기를 돌리는 손 쪽 반(60m)이 터짐 · 바닥 예고가 거의 없으니 손을 봄 · 그림은 오른손(동쪽 반) → 왼손(서쪽 반) 예시 · 사슬난류 = 피할 수 없는 전체 피해',
            start: BASE,
            steps: [
              '[징벌격] 오른손으로 무기를 돌림(예시): 오른쪽(동쪽) 반이 위험 → 서쪽으로.',
              '[징벌격] 동쪽 반이 터짐: 서쪽이면 안전.',
              '[징벌격] 이번에는 왼손(예시): 왼쪽(서쪽) 반이 위험 → 동쪽으로.',
              '[징벌격] 서쪽 반이 터짐: 동쪽이면 안전.',
              '[사슬난류] 피할 수 없는 전체 피해: 기본 자리로 돌아오고 힐러가 회복.'
            ],
            seq: [
              { s: '오른손 예고', cast: '징벌격', by: ER, form: F('오른철퇴'), mv: WEST, tg: TGT(ER), face: 0 },
              { s: '동쪽 반', cast: '징벌격', by: ER, face: 0 },
              { s: '왼손 예고', cast: '징벌격', by: ER, form: F('왼철퇴'), mv: EAST, face: 0 },
              { s: '서쪽 반', cast: '징벌격', by: ER, face: 0 },
              { s: '전체 피해', cast: '사슬난류', by: ER, form: F(''), tint: DARK, mv: BASE, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['북쪽에서 잡기', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '바닥 예고를 기다리면 늦기 쉬움. 시전 이름이 뜨면 어느 손이 무기를 돌리는지 먼저 봄.' },
            kp: ['무기 든 손 쪽 = 위험', '반대쪽 반 = 안전'] },

          { h: '징벌 연격(직선 넉백) → 진 홀리(모여서 나눠 맞기)', en: 'Pitiless Flail · True Holy', cast: '징벌 연격',
            d: [ARENA, ...MARKS(), BOSS(), BQ([0, 0], [0, 300], 30, 1, 'warn', 1), BQ([0, 0], [0, 300], 30, 2, 'bad', 2), ON('D4', [0, 58], 30, 3, 'warn', 3), ON('D4', [0, 58], 30, 4, 'buf', 4, { c: GOLD })],
            cap: '징벌 연격 = 무작위 한 명(그림은 D4)에게 폭 6m 직선 · 맞으면 뒤로 약 11m 밀림 → 약 7초 뒤 같은 사람에게 진 홀리(6m 원) = 모여서 나눠 맞음',
            start: BASE,
            steps: [
              '[징벌 연격] D4에게 표식(예시) · 직선 예고: D4는 보스 가까이 · 다른 사람은 직선 밖으로.',
              '[징벌 연격] 직선이 D4를 뒤로 밀어냄(약 11m): 가장자리를 등지고 가까이 서지 않기.',
              '[진 홀리] 밀려난 D4에게 다 같이 모임: 원 6m 안에 모두 들어감.',
              '[진 홀리] 모여서 나눠 맞음: 혼자 맞으면 매우 아픔 → 힐러가 광역 회복.'
            ],
            seq: [
              { s: '표식 · 직선 예고', cast: '징벌 연격', by: ER, mk: ['D4'], mkc: REDM, mv: { D4: [0, 32], D3: [-36, 60], D2: [32, 26], D1: [-32, 24], H1: [-54, 40], H2: [54, 40] }, tg: TGT(ER), face: 'D4' },
              { s: '직선 넉백', cast: '징벌 연격', by: ER, mk: [], face: 'D4', kb: { from: [0, 0], d: 52, who: ['D4'], arrow: true } },
              { s: '모이기', cast: '진 홀리', by: ER, mk: ['D4'], mkc: GOLD, mv: GATH([0, 58], ['D4', 'D2', 'D1', 'D3', 'H2', 'H1', 'T1', 'T2']), face: 'T1' },
              { s: '쉐어', cast: '진 홀리', by: ER, mk: [], face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['모이기', ''], ['모이기', ''], ['광역 회복', ''], ['광역 회복', ''], ['모이기', ''], ['모이기', ''], ['모이기', ''], ['표식 대상(예시)', '']],
            kp: ['직선 = 대상만', '그다음 = 대상에게 모임'] },

          { h: '징벌격(한 번) · 통격(탱버)', en: "Gaoler's Flail · Heavy Hand", cast: '통격',
            d: [ARENA, ...MARKS(), BOSS(), CQ([0, 0], 90, 180, 300, 1, 'warn', 1), CQ([0, 0], 90, 180, 300, 2, 'bad', 2)],
            cap: '징벌격 한 번 뒤에 통격 = 적개심 1위 탱커에게 강한 한 방 · 그림은 오른손(동쪽 반) 예시',
            start: BASE,
            steps: [
              '[징벌격] 오른손으로 무기를 돌림(예시): 서쪽으로.',
              '[징벌격] 동쪽 반이 터짐: 서쪽이면 안전.',
              '[통격] T1에게 강한 탱버: T1은 북쪽으로 돌아와 경감 · 힐러는 T1을 회복.'
            ],
            seq: [
              { s: '오른손 예고', cast: '징벌격', by: ER, form: F('오른철퇴'), mv: WEST, tg: TGT(ER), face: 0 },
              { s: '동쪽 반', cast: '징벌격', by: ER, face: 0 },
              { s: '탱버', cast: '통격', by: ER, form: F(''), mk: ['T1'], mkc: REDM, mv: BASE, face: 'T1' }
            ],
            seqMap: [1, 2, 3],
            roles: [['탱버 · 경감', ''], ['', ''], ['T1 회복', ''], ['T1 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            kp: ['통격 = T1 경감'] }
        ] },

      /* ---------------- 얼음불 침식 ---------------- */
      { id: 'p1b', name: '얼음불 침식 · 반대 색 결정 세 번', color: ICE,
        wake: '내 디버프만 보면 됨: 불의 침식(빨강)이면 파란 결정, 얼음의 침식(파랑)이면 빨간 결정. 맞고 나면 디버프 색이 바뀌므로 세 번 모두 새로 봄.',
        cards: [
          { h: '얼음불 침식(네 칸 · 결정 3개씩) → 침식 집행 = 첫 번째 폭발', en: 'Intemperance · Intemperate Torment', cast: '얼음불 침식',
            d: [ARENA, BOSS(), ...QTOW({ sq: 1 }), ...QZ(0, 3)],
            cap: '얼음불 침식 = 방이 네 칸으로 나뉘고 칸마다 결정이 3개 쌓임 · 여덟 명에게 불의 침식 또는 얼음의 침식 · 침식 집행 뒤 맨 아래 결정부터 차례로 폭발 = 칸 전체가 그 색 피해 · 칸 사이 줄 위에 있으면 얼음불 방류로 죽음 · 결정 순서 · 디버프는 예시',
            start: BASE,
            steps: [
              '[얼음불 침식] 방이 네 칸으로 나뉘고 칸마다 결정이 3개 쌓임: 모두에게 불의 침식(빨강) 또는 얼음의 침식(파랑).',
              '[침식 집행] 맨 아래 결정부터 터짐: 불의 침식은 파란 결정이 맨 아래인 칸(북동) · 얼음의 침식은 빨간 결정이 맨 아래인 칸(남서)으로.',
              '[마력 해방: 불] 네 칸이 맨 아래 결정 색으로 터짐: 반대 색에 맞으면 디버프가 그 색으로 바뀜 · 칸 사이 줄 위에 서지 않기.'
            ],
            seq: [
              AS({ s: '결정 · 디버프', cast: '얼음불 침식', by: ER, face: 'T1' }, DEB(FIRE, ICE), { mv: { T1: [-14, -40], T2: [24, -34], D1: [-26, 26], D2: [26, 26] }, tg: TGT(ER) }),
              AS({ s: '반대 색 칸으로', cast: '침식 집행', by: ER, face: 'T1' }, DEB(FIRE, ICE), { mv: AS(QP(GA, 1, -1), QP(GB, -1, 1)) }),
              AS({ s: '첫 번째 폭발', cast: '마력 해방: 불', by: ER, face: 'T1' }, DEB(ICE, FIRE), { form: QF(1) })
            ],
            seqMap: [1, 2, 3],
            roles: [['얼음의 침식(예시)', '빨간 결정'], ['불의 침식(예시)', '파란 결정'], ['불의 침식(예시)', '파란 결정'], ['얼음의 침식(예시)', '빨간 결정'], ['불의 침식(예시)', '파란 결정'], ['얼음의 침식(예시)', '빨간 결정'], ['불의 침식(예시)', '파란 결정'], ['얼음의 침식(예시)', '빨간 결정']],
            fx: [['d', '불의 침식', '빨간 표시', '', '파란(얼음) 결정에 맞기 · 또 불을 맞으면 큰 피해'], ['d', '얼음의 침식', '파란 표시', '', '빨간(불) 결정에 맞기 · 또 얼음을 맞으면 큰 피해']],
            sw: { 1: '결정이 3개라 위쪽 색에 눈이 가기 쉬움. 지금 남은 것 중 맨 아래 색만 봄.' },
            kp: ['불의 침식 → 파란 결정', '얼음의 침식 → 빨간 결정', '맨 아래부터'] },

          { h: '두 번째 · 세 번째 폭발(약 9초 간격) → 사슬난류 · 통격', en: 'Intemperate Torment · Warder’s Wrath · Heavy Hand', cast: '마력 해방: 얼음',
            d: [ARENA, BOSS(), ...QTOW({ gq: 3 }).map((o, i) => AS(o, { md: popB(QG[QK[i]], 1) })), ...QZ(1, 1), ...QZ(2, 3)],
            cap: '첫 폭발에서 디버프 색이 바뀌었으니 이번에도 반대 색 칸 · 두 번째 색이 마침 내 반대 색이면 같은 칸에 그대로 · 세 번째는 다시 새 색을 보고 옮김 · 폭발 사이는 약 9초',
            start: AS(QP(GA, 1, -1), QP(GB, -1, 1)),
            steps: [
              '[마력 해방: 불] 두 번째 결정 폭발(예시: 북쪽 두 칸 빨강 · 남쪽 두 칸 파랑): 북동 칸 · 남서 칸이 다시 반대 색이라 제자리.',
              '[마력 해방: 얼음] 마지막 결정을 보고 옮김: 다시 불의 침식이 된 넷은 파란 결정(북서) · 얼음의 침식 넷은 빨간 결정(남동)으로.',
              '[마력 해방: 얼음] 세 번째 폭발: 디버프가 사라지고 방이 원래대로 돌아옴.',
              '[사슬난류] 피할 수 없는 전체 피해: 기본 자리로 · 힐러가 회복.',
              '[통격] T1에게 탱버: T1은 경감.'
            ],
            seq: [
              AS({ s: '두 번째 폭발', cast: '마력 해방: 불', by: ER, face: 'T1' }, DEB(FIRE, ICE), { form: QF(2), tg: TGT(ER) }),
              AS({ s: '마지막 색으로', cast: '마력 해방: 얼음', by: ER, face: 'T1' }, DEB(FIRE, ICE), { mv: AS(QP(GA, -1, -1), QP(GB, 1, 1)) }),
              { s: '세 번째 폭발', cast: '마력 해방: 얼음', by: ER, mk: [], form: QF(3), face: 0 },
              { s: '전체 피해', cast: '사슬난류', by: ER, tint: DARK, mv: BASE, face: 'T1' },
              { s: '탱버', cast: '통격', by: ER, mk: ['T1'], mkc: REDM, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['탱버 · 경감', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            fx: [['d', '불의 침식', '빨간 표시', '', '파란(얼음) 결정에 맞기'], ['d', '얼음의 침식', '파란 표시', '', '빨간(불) 결정에 맞기']],
            sw: { 1: '맞을 때마다 색이 바뀜. 폭발이 끝난 뒤 내 디버프를 다시 보고 다음 칸을 정함.' },
            kp: ['폭발마다 색이 바뀜', '새 디버프의 반대 색'] }
        ] },

      /* ---------------- 광염 감옥 ---------------- */
      { id: 'p1c', name: '광염 감옥 · 폭쇄 · 징벌 폭쇄', color: FIRE,
        wake: '둥근 방이 여덟 조각, 조각마다 안쪽 · 바깥쪽으로 나뉘어 불 칸(주황)과 빛 칸(흰색)이 엇갈림. 보스 둘레의 구슬 색과 다른 색 칸이 안전함.',
        cards: [
          { h: '광염 감옥(전체 · 둥근 방) → 폭쇄 = 구슬과 같은 색 칸이 터짐', en: 'Shining Cells · Aetherchain', cast: '폭쇄',
            d: [CELL(), BOSS(), ],
            cap: '광염 감옥 = 강한 전체 피해 · 방이 반지름 20m 둥근 감옥으로 바뀜(여덟 조각 × 안 · 밖, 불 칸 · 빛 칸이 번갈아) · 폭쇄 = 보스 둘레에 불 구슬이면 불 칸 · 빛 구슬이면 빛 칸이 터짐 · 그림은 불 → 빛 예시',
            start: BASE,
            steps: [
              '[광염 감옥] 강한 전체 피해 · 둥근 감옥으로 바뀜: 힐러는 광역 회복 · 바닥의 불 칸(주황) · 빛 칸(흰색)을 확인.',
              '[폭쇄] 보스 둘레에 불 구슬(예시): 불 칸이 터질 예정 → 가까운 빛 칸으로.',
              '[염폭] 불 칸이 모두 터짐: 빛 칸이면 안전.',
              '[폭쇄] 이번에는 빛 구슬(예시): 바로 옆 불 칸으로 한 칸 옮김.',
              '[빛의 폭발] 빛 칸이 모두 터짐: 불 칸이면 안전.'
            ],
            seq: [
              { s: '전체 · 둥근 방', cast: '광염 감옥', by: ER, tint: FTINT, mv: { D3: [-30, 60], D4: [30, 60] }, tg: TGT(ER), face: 'T1' },
              { s: '불 구슬 → 빛 칸', cast: '폭쇄', by: ER, form: F('불', '불 예고'), mv: POL(LIGHT8), face: 'T1' },
              { s: '불 칸 폭발', cast: '염폭', by: ER, form: F(null, '불'), face: 'T1' },
              { s: '빛 구슬 → 불 칸', cast: '폭쇄', by: ER, form: F('빛', '빛 예고'), mv: POL(TURN(LIGHT8, 45)), face: 'T1' },
              { s: '빛 칸 폭발', cast: '빛의 폭발', by: ER, form: F(null, '빛'), face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['안쪽 칸', ''], ['안쪽 칸', ''], ['바깥 칸', ''], ['바깥 칸', '']],
            sw: { 1: '구슬 색 = 터지는 칸 색. 구슬과 같은 색으로 가지 않기.' },
            kp: ['구슬과 다른 색 칸', '옆 칸 = 반대 색'] },

          { h: '징벌 폭쇄 = 손 쪽 반 + 구슬 색 칸 두 번', en: 'Aetherflail', cast: '징벌 폭쇄',
            d: [CELL(), BOSS(), CQ([0, 0], 90, 180, 100, 1, 'warn', 1), CQ([0, 0], 90, 180, 100, 2, 'bad', 2), CQ([0, 0], 270, 180, 100, 3, 'warn', 3), CQ([0, 0], 270, 180, 100, 4, 'bad', 4)],
            cap: '징벌 폭쇄 = 징벌격(손 쪽 반)과 폭쇄(구슬 색 칸)가 함께 · 먼저 손 반대쪽 반으로 가고, 그 안에서 구슬과 다른 색 칸을 밟음 · 그림은 오른손 + 불 → 왼손 + 빛 예시',
            start: POL(TURN(LIGHT8, 45)),
            steps: [
              '[징벌 폭쇄] 오른손 + 불 구슬(예시): 서쪽 반으로 → 그 안의 빛 칸(흰색)에 섬.',
              '[징벌 폭쇄] 동쪽 반과 불 칸이 함께 터짐: 서쪽 반의 빛 칸이면 안전.',
              '[징벌 폭쇄] 왼손 + 빛 구슬(예시): 동쪽 반으로 → 그 안의 불 칸(주황)에 섬.',
              '[징벌 폭쇄] 서쪽 반과 빛 칸이 함께 터짐: 동쪽 반의 불 칸이면 안전.'
            ],
            seq: [
              { s: '오른손 + 불', cast: '징벌 폭쇄', by: ER, form: F('오른철퇴·불', '불 예고'), mv: POL(WL), tg: TGT(ER), face: 0 },
              { s: '터짐', cast: '징벌 폭쇄', by: ER, form: F(null, '불'), face: 0 },
              { s: '왼손 + 빛', cast: '징벌 폭쇄', by: ER, form: F('왼철퇴·빛', '빛 예고'), mv: POL(MIR(WL)), face: 0 },
              { s: '터짐', cast: '징벌 폭쇄', by: ER, form: F(null, '빛'), face: 0 }
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['', ''], ['', ''], ['', ''], ['', ''], ['안쪽 칸', ''], ['안쪽 칸', ''], ['바깥 칸', ''], ['바깥 칸', '']],
            sw: { 0: '반과 칸을 한꺼번에 찾으면 헷갈림. 「손 반대쪽 → 구슬 다른 색」 순서로 봄.' },
            kp: ['① 손 반대쪽 반', '② 구슬과 다른 색 칸'] },

          { h: '감옥 안의 징벌 연격 · 진 홀리 → 징벌 폭쇄 → 감옥 폐쇄', en: 'Pitiless Flail · True Holy · Aetherflail · Slam Shut', cast: '감옥 폐쇄',
            d: [CELL({ gq: 6 }), BOSS(), BQ([0, 0], [0, 300], 30, 1, 'warn', 1), BQ([0, 0], [0, 300], 30, 2, 'bad', 2), ON('D4', [0, 58], 30, 3, 'buf', 3, { c: GOLD }), CQ([0, 0], 270, 180, 100, 4, 'warn', 4), CQ([0, 0], 270, 180, 100, 5, 'bad', 5)],
            cap: '감옥 안에서도 징벌 연격(직선 넉백 → 진 홀리)은 똑같이 처리 · 이때는 칸이 터지지 않음 · 이어서 징벌 폭쇄 한 번 더 → 감옥 폐쇄 = 전체 피해와 함께 네모 방으로 돌아감',
            start: POL(MIR(WL)),
            steps: [
              '[징벌 연격] D4에게 표식(예시) · 직선 예고: D4는 보스 가까이 · 다른 사람은 직선 밖으로.',
              '[징벌 연격] 직선이 D4를 뒤로 밀어냄: 다른 사람은 D4 쪽으로 갈 준비.',
              '[진 홀리] D4에게 모두 모여 나눠 맞음: 힐러가 광역 회복.',
              '[징벌 폭쇄] 왼손 + 불 구슬(예시): 동쪽 반의 빛 칸(흰색)으로.',
              '[징벌 폭쇄] 서쪽 반과 불 칸이 함께 터짐: 동쪽 반의 빛 칸이면 안전.',
              '[감옥 폐쇄] 강한 전체 피해 · 네모 방으로 돌아감: 힐러가 광역 회복.'
            ],
            seq: [
              { s: '표식 · 직선 예고', cast: '징벌 연격', by: ER, form: F('', ''), mk: ['D4'], mkc: REDM, mv: { D4: [0, 32], T1: [0, -38], T2: [34, -30], D2: [34, 22], D1: [-34, 22], H1: [-54, 40], H2: [54, 40], D3: [-38, 62] }, tg: TGT(ER), face: 'D4' },
              { s: '직선 넉백', cast: '징벌 연격', by: ER, mk: [], face: 'D4', kb: { from: [0, 0], d: 50, who: ['D4'], arrow: true } },
              { s: '쉐어', cast: '진 홀리', by: ER, mv: GATH([0, 58], ['D4', 'D2', 'D1', 'D3', 'H2', 'H1', 'T1', 'T2']), face: 'T1' },
              { s: '왼손 + 불', cast: '징벌 폭쇄', by: ER, form: F('왼철퇴·불', '불 예고'), mv: POL(EL), face: 0 },
              { s: '터짐', cast: '징벌 폭쇄', by: ER, form: F(null, '불'), face: 0 },
              { s: '전체 · 네모 방', cast: '감옥 폐쇄', by: ER, form: F(''), tint: DEEP, mv: BASE, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            roles: [['', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['표식 대상(예시)', '']],
            kp: ['연격 = 평소처럼', '폐쇄 = 전체 피해'] }
        ] },

      /* ---------------- 되풀이 ---------------- */
      { id: 'p1d', name: '되풀이 · 얼음불 침식 + 징벌격', color: '#6a5a90',
        wake: '두 번째 얼음불 침식부터는 세 번째 폭발 바로 뒤에 징벌격이 옴. 폭발이 끝나자마자 손 반대쪽으로 건너감. 이 뒤는 광염 감옥과 얼음불 침식이 쓰러질 때까지 되풀이.',
        cards: [
          { h: '되풀이: 얼음불 침식 → 세 번째 폭발 바로 뒤 징벌격 → 사슬난류 두 번 · 통격 → 광염 감옥', en: "Intemperance · Gaoler's Flail · Warder's Wrath · Heavy Hand", cast: '얼음불 침식',
            d: [ARENA, BOSS(), ...QTOW({ sq: 1, gq: 4 }), ...QZ(0, 2), ...QZ(1, 3), ...QZ(2, 4), CQ([0, 0], 90, 180, 300, 5, 'bad', 5)],
            cap: '결정 색 고르기는 처음과 똑같음 · 다른 점은 세 번째 폭발 약 4초 뒤에 징벌격이 터지는 것 · 폭발을 맞을 때 이미 손을 보고, 끝나면 바로 반대쪽 반으로 · 결정 · 디버프 · 손은 예시',
            start: BASE,
            steps: [
              '[얼음불 침식] 다시 네 칸 · 결정 3개씩 · 디버프: 맨 아래 결정이 내 반대 색인 칸으로.',
              '[마력 해방: 불] 첫 번째 폭발: 디버프 색이 바뀜.',
              '[마력 해방: 불] 두 번째 폭발(약 9초 뒤): 이번에도 같은 칸이 반대 색이라 제자리(예시).',
              '[마력 해방: 얼음] 세 번째 폭발: 새 디버프의 반대 색 칸 · 이때 이미 무기를 든 손을 봄(오른손 예시).',
              '[징벌격] 약 4초 뒤 동쪽 반이 터짐: 폭발이 끝나자마자 서쪽으로 건너감.',
              '[사슬난류] 전체 피해가 두 번 이어짐: 힐러가 광역 회복.',
              '[통격] T1 탱버 → 다시 광염 감옥: 이 순서를 쓰러질 때까지 되풀이.'
            ],
            seq: [
              AS({ s: '결정 · 디버프', cast: '얼음불 침식', by: ER, face: 'T1' }, DEB(FIRE, ICE), { mv: AS(QP(GA, 1, -1), QP(GB, -1, 1)), tg: TGT(ER) }),
              AS({ s: '첫 번째', cast: '마력 해방: 불', by: ER, face: 'T1' }, DEB(ICE, FIRE), { form: QF(1) }),
              AS({ s: '두 번째', cast: '마력 해방: 불', by: ER, face: 'T1' }, DEB(FIRE, ICE), { form: QF(2) }),
              { s: '세 번째 + 오른손', cast: '마력 해방: 얼음', by: ER, mk: [], form: AS(QF(3), F('오른철퇴')), mv: AS(QP(GA, -1, -1), QP(GB, 1, 1)), face: 0 },
              { s: '서쪽으로', cast: '징벌격', by: ER, mv: QP(GB, -1, 1), face: 0 },
              { s: '전체 × 2', cast: '사슬난류', by: ER, form: F(''), tint: DARK, mv: BASE, face: 'T1' },
              { s: '탱버 → 되풀이', cast: '통격', by: ER, mk: ['T1'], mkc: REDM, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5, 6, 7],
            roles: [['탱버 · 경감', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            fx: [['d', '불의 침식', '빨간 표시', '', '파란(얼음) 결정에 맞기'], ['d', '얼음의 침식', '파란 표시', '', '빨간(불) 결정에 맞기']],
            sw: { 4: '세 번째 폭발 전에 미리 건너가면 결정 색이 틀리거나 줄 위에서 죽음. 폭발을 맞고 나서 움직임.' },
            kp: ['세 번째 폭발 → 바로 손 반대쪽', '그 뒤는 되풀이'] }
        ] }
    ]))),
    GL: [
      ['징벌격', '어디?', '무기 든 손의 반대쪽 반.'],
      ['징벌 연격', '그다음은?', '밀려난 사람에게 모여 나눠 맞기.'],
      ['얼음불 침식', '무슨 칸?', '내 디버프와 반대 색 결정 칸 · 맨 아래부터.'],
      ['폭쇄', '무슨 칸?', '구슬과 다른 색 칸.'],
      ['징벌 폭쇄', '순서는?', '손 반대쪽 반 → 구슬과 다른 색 칸.']
    ],
    EV: [
      ['p1a', 39, '사슬난류', 'aoe', null, 0, 5],
      ['p1a', 81, '통격', 'tb', 'T1', 2, 3],
      ['p1b', 135, '사슬난류', 'aoe', null, 1, 4],
      ['p1b', 148, '통격', 'tb', 'T1', 1, 5],
      ['p1c', 163, '광염 감옥', 'big', null, 0, 1],
      ['p1c', 261, '감옥 폐쇄', 'big', null, 2, 6],
      ['p1d', 316, '사슬난류', 'aoe', null, 0, 6],
      ['p1d', 327, '사슬난류', 'aoe', null, 0, 6],
      ['p1d', 337, '통격', 'tb', 'T1', 0, 7]
    ],
    SRC: [
      ['한섭 게임 데이터 · ContentFinderCondition / Action / BNpcName / Status (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '레이드 · 기술 · 몹 · 상태 이름(번호로 맞춤)'],
      ['영문 위키(consolegameswiki) · Asphodelos: The First Circle', WK('Asphodelos:_The_First_Circle'), '기술 설명 · 순서'],
      ['공개 타임라인 · 트리거(cactbot) · p1n', CB('p1n.txt'), '기술 번호 · 시간 순서 · 되풀이 순서'],
      ['공개 전투 모듈(BossmodReborn) · P1N', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 모양 · 칸 크기 · 감옥 칸 색'],
      ['한국어 공략 표 · 변옥편 일반 기믹 정리', 'https://docs.google.com/spreadsheets/d/1VMzjxAPjIH5GpEJwJLEs87A8wHcYDYYvXO6nRjYviG4', '얼음불 침식 예시 배치 · 처리']
    ],
    VID: [],
    audit: '변옥편 1층 새로 씀(효월 레이드 1차). 이름은 한섭 게임 데이터 번호로 맞춤: 레이드 「마의 전당 판데모니움: 변옥편 1」(ContentFinderCondition 808) · 에리크토니오스(BNpcName 10345) · 징벌격(65D9 · 65DA · 6DA2 · 6DA3 부채꼴 180° 60m) · 징벌 폭쇄(65DF · 65E0) · 징벌 연격(65E5 직선 60m × 6m) · 진 홀리(65E6 · 65E7 원 6m) · 광염 감옥(65E9) · 감옥 폐쇄(65EA) · 폭쇄(65EB) · 염폭(65EC) · 빛의 폭발(65ED) · 얼음불 침식(65EE) · 침식 집행(65EF) · 마력 해방: 불(65F0 · 6CC5) · 마력 해방: 얼음(65F1 · 6CC6) · 얼음불 방류(65F2) · 통격(65F3) · 사슬난류(65F4) · 상태 얼음의 침식(2739) · 불의 침식(2740). 순서 · 시간은 공개 타임라인, 장판 모양 · 칸 크기(19m 칸 4개 · 칸 사이 2m · 감옥 안쪽 경계 12m)와 칸 색 배열은 공개 전투 모듈. 확인 못 함: 결정을 부르는 정식 이름(글에서는 「빨간 결정 · 파란 결정」) · 징벌 연격 넉백 거리의 정확한 값(모듈 값 약 11m) · 영상 공략(자막을 받지 못해 못 봄). 결정 순서 · 디버프 · 손 · 구슬 색은 싸울 때마다 바뀌어 그림은 예시.'
  });

  /* =========================== 영웅 =========================== */
  const MVULN = ['d', '받는 마법 피해량 증가', '맞은 탱커', '', '이어지는 진 홀리 · 진 플레어를 같은 탱커가 받지 않기'];
  // 결박 사슬 산개: 안쪽 십자(근거리 = 원 4m) · 네 구석(원거리 = 원 8m)
  const SH = { T1: [0, -32], D2: [32, 0], T2: [0, 32], D1: [-32, 0], D3: [-84, -84], D4: [84, -84], H2: [84, 84], H1: [-84, 84] };
  const SHR = r => (Math.hypot(...SH[r]) < 50 ? 20 : 40);
  const TES = (at, src, list, c, sq, gq) => list.map(r => TE(at[src], at[r], src, r, c, sq, gq));
  // 낫 = 반대 옆 90° 부채꼴만 안전. 서쪽 안전 자리
  const WEDGE = { T1: [-22, -9], D1: [-24, 7], T2: [-40, -22], D2: [-42, 4], H1: [-58, -8], H2: [-62, 30], D3: [-76, -44], D4: [-80, 8] };
  const OUT = { T1: [0, -72], T2: [54, -52], D1: [-54, 52], D2: [54, 52], H1: [-74, 0], H2: [74, 0], D3: [-14, 76], D4: [14, 76] };
  const INS = { T1: [0, -34], T2: [26, -26], D1: [-26, 26], D2: [26, 26], H1: [-40, 0], H2: [40, 0], D3: [-12, 46], D4: [12, 46] };
  // 얼음불 침식(영웅): 12m 칸 9개 · 바깥 칸 가운데 ±70 · 칸 사이 줄 = ±30 ~ ±40
  const NC = { NW: [-70, -70], N: [0, -70], NE: [70, -70], E: [70, 0], SE: [70, 70], S: [0, 70], SW: [-70, 70], W: [-70, 0] }, NK = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const SYM = { NW: '빨보빨', N: '파빨파', NE: '빨보빨', E: '빨보파', SE: '빨보빨', S: '파파파', SW: '빨보빨', W: '빨보파' };
  const ASY = { NW: '파보빨', N: '빨빨파', NE: '파보빨', E: '빨보빨', SE: '파보빨', S: '빨파파', SW: '파보빨', W: '빨보빨' };
  const NT = { N: [0, -94], NE: [92, -92], E: [94, 0], SE: [92, 92], S: [0, 94], SW: [-92, 92], W: [-94, 0], NW: [-92, -92] };
  const NTOW = (G, n = 0, pop = popB, o = {}) => NK.map((q, i) => XB(NM(GT, i), NT[q], GTC, AS({ r: 6, md: pop(G[q], n) }, i ? { nl: 1 } : {}, o)));
  const NF = (G, n, pop = popB) => Object.fromEntries(NK.map((q, i) => [NM(GT, i), pop(G[q], n)]));
  const LINES9 = sq => [[-35, 0, 0], [35, 0, 0], [0, -35, 1], [0, 35, 1]].map(([x, y, h]) => (h ? BQ([-100, y], [100, y], 10, sq, 'bad', sq) : BQ([x, -100], [x, 100], 10, sq, 'bad', sq)));
  // idx = 이번에 터지는 층(0 = 아래)
  const NZ = (G, idx, sq) => [...NK.map(q => BQ([NC[q][0], NC[q][1] - 30], [NC[q][0], NC[q][1] + 30], 60, sq, G[q][idx] === '보' ? 'bad' : 'buf', sq, { c: GCOL[G[q][idx]] })), ...LINES9(sq)];
  const HOME9 = { D3: [-64, -64], T1: [0, -62], D4: [64, -64], H1: [-62, 0], H2: [62, 0], D1: [-64, 64], T2: [0, 62], D2: [64, 64] };
  const SYM2 = { T1: [-13, -60], T2: [13, -60], H1: [-24, 0], H2: [24, 0], D1: [-14, 56], D2: [14, 56], D3: [-16, 76], D4: [16, 76] };
  const ASY2 = { T1: [0, -62], D3: [0, 52], H1: [-17, 68], H2: [17, 68], T2: [-20, 18], D1: [-22, -14], D2: [20, 18], D4: [22, -14] };
  const ASY3 = AS(HOME9, { T1: [-64, -64], D3: [0, -72] });
  const D9 = o => ({ mk: Object.keys(o), mkc: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === '빨' ? FIRE : ICE])) });
  const C9 = (G, at, i) => D9(Object.fromEntries(Object.entries(at).filter(([, q]) => q).map(([r, q]) => [r, G[q][i]]).filter(([, v]) => v !== '보')));
  const AT0 = { D3: 'NW', T1: 'N', D4: 'NE', H1: 'W', H2: 'E', D1: 'SW', T2: 'S', D2: 'SE' };
  // 감옥 한 칸에 여덟 명: 조각 가운데 각도 기준 [각도 차, 거리]
  const OUT8 = [[-12, 68], [0, 68], [12, 68], [-6, 82], [6, 82], [-12, 95], [0, 95], [12, 95]], IN8 = [[0, 18], [-12, 30], [12, 30], [-9, 42], [9, 42], [-14, 55], [0, 55], [14, 55]];
  const ORD = ['T1', 'D1', 'D2', 'T2', 'H1', 'H2', 'D3', 'D4'];
  const CO = (a, who = ORD) => Object.fromEntries(who.map((r, i) => [r, PP(a + OUT8[i][0], OUT8[i][1])]));
  const CI = (a, who = ORD) => Object.fromEntries(who.map((r, i) => [r, PP(a + IN8[i][0], IN8[i][1])]));
  const SICK = (safe, sq, k = 'bad', gq = sq, len = 300) => CQ([0, 0], (safe + 180) % 360, 270, len, sq, k, gq);
  const MACE = (sq, k = 'bad', gq = sq) => ZC([0, 0], 60, sq, k, gq);
  const CHAK = (sq, k = 'bad', gq = sq) => DQ([0, 0], 60, 300, sq, k, gq);

  H.add({
    key: 'pdns1', raid: '마의 전당 판데모니움: 변옥편(영웅) 1', en: ['asphodelos: the first circle (savage)', 'p1s'], names: ['마의 전당 판데모니움: 변옥편(영웅) 1', '변옥편 영웅 1', '변옥편(영웅) 1'], lv: 90,
    BC: { [ER]: ERC, [GT]: GTC, [FL]: FLC },
    ov: { title: '한눈에 보는 변옥편(영웅) 1층', one: '에리크토니오스. 결박 사슬 산개 자리와 얼음불 침식 칸 자리를 미리 정해 두고, 무기 두 개를 꺼낸 차례대로 피하는 레이드',
      lines: ['**징벌격** = 꺼낸 차례대로 두 번: 낫 = 반대 옆만 안전 · 철퇴 = 밖 · 고리 = 안', '**징벌 연격** = 1위 탱커 넉백 → 다른 탱커가 도발해 진 홀리(모임) · 진 플레어(멀리)', '**결박 사슬** = 근거리(보라) 넷은 안쪽 십자 · 원거리(빨강) 넷은 구석', '**얼음불 침식** = 같은 색 두 번 · 보라 결정 = 죽음 → 두 번째 폭발 때 자리 바꾸기', '**시한부 사슬** = 대상이 선 칸 색이 모두 터짐 → 대상은 불 칸 · 나머지는 빛 칸'],
      wipe: '사슬 원 겹침 · 같은 색 결정 두 번 · 10분 변옥 수감', text: '1구간: 통격 · 결박 사슬(근거리 · 원거리) · 징벌격(무기 둘) · 징벌 연격(신성 · 화염). 2구간: 얼음불 침식(칸 9개 · 결정 3층 · 사이사이 사슬난류). 3구간: 광염 감옥 · 징벌 폭쇄(무기 둘 + 칸 색) · 징벌 연격 · 시한부 사슬 + 통격 · 감옥 폐쇄. 4구간: 4연속 결박 사슬 · 얼음불 침식 + 징벌격. 5구간: 광염 감옥에서 시한부 사슬 + 징벌 연격, 결박 사슬 + 폭쇄(순서 무작위) → 징벌 폭쇄 세 번 → 10분에 변옥 수감(전멸).',
      flow: [['1구간', '결박 사슬', '징벌격 · 연격', ERC], ['2구간', '얼음불 침식', '세 번 폭발', ICE], ['3구간', '감옥 · 폭쇄', '시한부 사슬', FIRE], ['4구간', '4연속 사슬', '침식 + 징벌격', PURP], ['5구간', '감옥 겹침', '변옥 수감(전멸)', '#402060']] },
    PH: CUT(CLP(chain([
      /* ---------------- 준비 ---------------- */
      { id: 'ps1w', name: '준비 · 결박 사슬 자리 · 침식 칸 자리', color: '#6a5a90',
        wake: '들어가기 전에: 결박 사슬 산개 자리(안쪽 십자 넷 · 구석 넷)와 자리 바꿀 짝, 얼음불 침식 칸 자리, 근거리 A·B·C·D / 원거리 1·2·3·4 순서를 정함(한국 파티에서 널리 쓰는 방식 · 예시).',
        cards: [
          { h: '준비 · 추천 징 · 결박 사슬 산개 자리 · 얼음불 침식 칸 자리', en: 'Arena · Waymarks · Shackles spots · Intemperance spots', cast: '',
            d: [ARENA, BOSS(), ...MARKS(2), ZC(SH.T1, 20, 3, 'safe', 3), ZC(SH.D2, 20, 3, 'safe', 3), ZC(SH.T2, 20, 3, 'safe', 3), ZC(SH.D1, 20, 3, 'safe', 3), ...['D3', 'D4', 'H1', 'H2'].map(r => ZC(SH[r], 40, 3, 'safe', 3)), ...NK.map(q => BQ([NC[q][0], NC[q][1] - 30], [NC[q][0], NC[q][1] + 30], 60, 4, 'safe', 4))],
            cap: '결박 사슬 = 안쪽 T1 북 · D2 동 · T2 남 · D1 서 / 구석 D3 북서 · D4 북동 · H2 남동 · H1 남서 · 색이 어긋나면 짝끼리 교대: T1–D4 · D2–H2 · T2–H1 · D1–D3 · 얼음불 침식 = D3 북서 · T1 북 · D4 북동 · H1 서 · H2 동 · D1 남서 · T2 남 · D2 남동(예시)',
            start: BASE,
            steps: [
              '[경기장] 40m × 40m 네모 경기장: 에리크토니오스는 가운데 · T1은 북쪽.',
              '[추천 징] A 북 · B 동 · C 남 · D 서 · 1 북동 · 2 남동 · 3 남서 · 4 북서: 4연속 결박 사슬에서 근거리는 글자 쪽 · 원거리는 숫자 구석.',
              '[결박 사슬 자리] 안쪽 십자 = T1 · D2 · T2 · D1 · 네 구석 = D3 · D4 · H2 · H1: 색이 어긋나면 짝(T1–D4 · D2–H2 · T2–H1 · D1–D3)끼리 바꿈.',
              '[얼음불 침식 자리] 바깥 칸 여덟에 한 명씩: D3 북서 · T1 북 · D4 북동 · H1 서 · H2 동 · D1 남서 · T2 남 · D2 남동.'
            ],
            seq: [
              { s: '경기장', mv: RING(66, RANG) },
              { s: '징 찍기' },
              { s: '결박 사슬 자리', mv: SH, tg: TGT(ER), face: 'T1' },
              { s: '침식 칸 자리', mv: HOME9, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['안쪽 북 · 짝 D4', '침식 북'], ['안쪽 남 · 짝 H1', '침식 남'], ['구석 남서 · 짝 T2', '침식 서'], ['구석 남동 · 짝 D2', '침식 동'], ['안쪽 서 · 짝 D3', '침식 남서'], ['안쪽 동 · 짝 H2', '침식 남동'], ['구석 북서 · 짝 D1', '침식 북서'], ['구석 북동 · 짝 T1', '침식 북동']],
            kp: ['안쪽 십자 · 구석', '짝끼리 교대', '침식 여덟 칸'] }
        ] },

      /* ---------------- 1구간 ---------------- */
      { id: 'ps1a', name: '1구간 · 결박 사슬 · 징벌격 · 징벌 연격', color: ERC,
        wake: '통격 뒤 바로 결박 사슬. 보라(근거리)는 가까운 셋을, 빨강(원거리)은 먼 셋을 함께 묶으므로 대상이 자기 색 자리(안쪽 · 구석)에 있어야 함.',
        cards: [
          { h: '통격(탱버) → 결박 사슬(근거리 · 원거리) → 결박 집행(원 8개)', en: 'Heavy Hand · Aetherial Shackles · Shackles of Companionship / Loneliness', cast: '결박 사슬',
            d: [ARENA, ...MARKS(), BOSS(), ...TES(AS(SH, { T2: SH.H1, H1: SH.T2 }), 'D2', ['T1', 'H1', 'D1'], PURP, 4, 5), ...TES(AS(SH, { T2: SH.H1, H1: SH.T2 }), 'T2', ['D3', 'D4', 'H2'], REDM, 4, 5),
              ...['T1', 'D2', 'H1', 'D1'].map(r => ON(r, AS(SH, { H1: SH.T2 })[r], 20, 5, 'bad', 5, { c: PURP })), ...['D3', 'D4', 'H2', 'T2'].map(r => ON(r, AS(SH, { T2: SH.H1 })[r], 40, 5, 'bad', 5, { c: REDM }))],
            cap: '결박 사슬 = 한 명에게 근거리 사슬(보라) · 다른 한 명에게 원거리 사슬(빨강) · 약 13초 뒤 보라는 가까운 3명, 빨강은 먼 3명을 함께 묶음 → 약 5초 뒤 보라 넷 = 원 4m · 빨강 넷 = 원 8m · 원 두 개를 함께 맞으면 죽음 · 대상은 무작위(그림은 보라 D2 · 빨강 T2 예시)',
            start: BASE,
            steps: [
              '[통격] T1에게 강한 탱버: T1은 경감 · 교대는 하지 않아도 됨.',
              '[결박 사슬] D2에게 근거리 사슬(보라) · T2에게 원거리 사슬(빨강)(예시): 모두 산개 자리로.',
              '[사슬난류] 피할 수 없는 전체 피해: 그 사이 빨강인 T2가 안쪽이므로 짝 H1과 자리를 바꿈.',
              '[근거리 사슬: 발동] 보라 D2와 가까운 셋(T1 · H1 · D1) · 빨강 T2와 먼 셋(D3 · D4 · H2)이 묶임: 움직이지 않기.',
              '[결박 집행] 안쪽 넷에게 원 4m · 구석 넷에게 원 8m: 원끼리 겹치지 않으면 안전 → 힐러가 광역 회복.'
            ],
            seq: [
              { s: '탱버', cast: '통격', by: ER, mk: ['T1'], mkc: REDM, mv: { T1: [0, -34], D3: [-20, 60], D4: [20, 60] }, tg: TGT(ER), face: 'T1' },
              { s: '보라 · 빨강 → 산개', cast: '결박 사슬', by: ER, mk: ['D2', 'T2'], mkc: { D2: PURP, T2: REDM }, mv: SH, face: 'T1' },
              { s: '짝 교대', cast: '사슬난류', by: ER, tint: DARK, mk: ['D2', 'T2'], mkc: { D2: PURP, T2: REDM }, mv: { T2: [[-20, 66], SH.H1], H1: [[-56, 28], SH.T2] }, face: 'T1' },
              { s: '셋씩 묶임', mk: ['D2', 'T2'], mkc: { D2: PURP, T2: REDM }, face: 'T1' },
              { s: '원 8개', cast: '결박 집행', by: ER, mk: [], face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['탱버 · 경감', '안쪽 북'], ['빨강(예시) → 구석', 'H1과 교대'], ['T2와 교대', '안쪽 남'], ['구석 남동', ''], ['안쪽 서', ''], ['보라(예시)', '안쪽 동'], ['구석 북서', ''], ['구석 북동', '']],
            fx: [['d', '근거리 사슬', '보라 표시 1명', '', '안쪽 십자에 서기 · 가까운 3명이 함께 묶임'], ['d', '원거리 사슬', '빨간 표시 1명', '', '구석에 서기 · 먼 3명이 함께 묶임']],
            sw: { 2: '대상이 아닌 사람은 짝이 어긋난 색을 받았을 때만 움직임. 모두가 움직이면 가까운 셋 · 먼 셋이 흐트러짐.' },
            kp: ['보라 = 안쪽', '빨강 = 구석', '짝끼리만 교대'] },

          { h: '징벌격 = 무기 두 개를 꺼낸 차례대로 (낫 → 낫 예시)', en: "Gaoler's Flail (Sickle)", cast: '징벌격',
            d: [ARENA, ...MARKS(), BOSS(), SICK(270, 1, 'warn', 1), SICK(90, 2, 'warn', 2), SICK(270, 3), SICK(90, 4)],
            cap: '징벌격(영웅) = 시전 동안 무기 두 개를 하나씩 꺼냄 → 꺼낸 차례대로 약 3초 간격으로 두 번 · 낫(갈고리) = 든 손의 반대 옆 90° 부채꼴만 안전 · 철퇴 = 보스 둘레 12m 원 · 고리 = 12m 밖 전부 · 그림은 오른손 낫 → 왼손 낫 예시',
            start: AS(SH, { T2: SH.H1, H1: SH.T2 }),
            steps: [
              '[징벌격] 첫 번째 무기 = 오른손 낫(예시): 왼쪽(서쪽) 옆 부채꼴만 안전 → 서쪽으로.',
              '[징벌격] 두 번째 무기 = 왼손 낫(예시): 다음은 동쪽 옆 부채꼴이 안전 · 아직 서쪽에서 기다림.',
              '[징벌격] 첫 번째 낫이 270°를 휩쓺: 서쪽 옆이면 안전.',
              '[징벌격] 약 3초 뒤 두 번째 낫: 첫 낫이 지나가자마자 보스 곁을 돌아 동쪽 옆으로.'
            ],
            seq: [
              { s: '오른손 낫', cast: '징벌격', by: ER, form: F('오른낫'), mv: WEDGE, tg: TGT(ER), face: 0 },
              { s: '왼손 낫', cast: '징벌격', by: ER, form: F('오른낫+왼낫'), mv: { H2: [-52, 18], D3: [-58, -32], D4: [-70, 12] }, face: 0 },
              { s: '첫 낫', cast: '징벌격', by: ER, face: 0 },
              { s: '둘째 낫', cast: '징벌격', by: ER, form: F('왼낫'), mv: { T1: [22, -9], D1: [24, 7], T2: [40, -22], D2: [42, 4], H1: [58, -8], H2: [52, 18], D3: [58, -32], D4: [70, 12] }, face: 0 }
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '두 번째 무기에 끌려 미리 옮기면 첫 번째에 맞음. 차례를 소리 내어 부르면 좋음.' },
            kp: ['먼저 꺼낸 무기가 먼저', '낫 = 반대 옆 부채꼴만'] },

          { h: '징벌 연격: 신성(탱커 넉백) → 도발 → 진 홀리(모임)', en: 'Pitiless Flail of Grace · True Holy', cast: '징벌 연격: 신성',
            d: [ARENA, ...MARKS(), BOSS(), BQ([0, 0], [300, -300], 30, 1, 'warn', 1), BQ([0, 0], [300, -300], 30, 2, 'bad', 2), ON('T2', [-34, 44], 30, 3, 'buf', 3, { c: GOLD })],
            cap: '징벌 연격: 신성 = 1위 탱커에게 폭 6m 직선 탱버 · 뒤로 약 15m 밀리고 받는 마법 피해량 증가 → 약 4초 뒤 그때의 1위에게 진 홀리(6m 원 쉐어) · 시전 동안 다른 탱커가 도발해 나머지 여섯과 함께 받음 · 밀리는 쪽은 구석(대각선)이 넉넉함',
            start: { T1: [22, -9], D1: [24, 7], T2: [40, -22], D2: [42, 4], H1: [58, -8], H2: [52, 18], D3: [58, -32], D4: [70, 12] },
            steps: [
              '[징벌 연격: 신성] T1은 보스 곁 북동쪽에서 구석을 등짐 · 나머지는 남서쪽으로: 직선 밖.',
              '[징벌 연격: 신성] 직선 탱버가 T1을 구석으로 밀어냄(약 15m): T2가 바로 도발.',
              '[진 홀리] T2에게 T1을 뺀 모두가 모여 나눠 맞음: T1은 받는 마법 피해량 증가가 있으니 멀리 있기.'
            ],
            seq: [
              { s: '방향 잡기', cast: '징벌 연격: 신성', by: ER, form: F(''), mk: ['T1'], mkc: REDM, mv: { T1: [15, -15], T2: [-20, 26], D1: [-34, 14], D2: [-8, 36], H1: [-54, 30], H2: [-30, 58], D3: [-56, 52], D4: [-10, 68] }, tg: TGT(ER), face: 'T1' },
              { s: '직선 넉백 · 도발', cast: '징벌 연격: 신성', by: ER, mk: [], aggro: 'T2', face: 45, kb: { from: [0, 0], d: 75, who: ['T1'], arrow: true } },
              { s: '쉐어', cast: '진 홀리', by: ER, mk: ['T2'], mkc: GOLD, mv: GATH([-34, 44], ['T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4']), face: 'T2' }
            ],
            seqMap: [1, 2, 3],
            roles: [['직선 받기 · 경감', '쉐어에서 빠지기'], ['도발', '쉐어 대상'], ['T1 회복 · 쉐어', ''], ['T1 회복 · 쉐어', ''], ['쉐어', ''], ['쉐어', ''], ['쉐어', ''], ['쉐어', '']],
            fx: [MVULN],
            sw: { 1: '도발이 늦으면 진 홀리가 T1에게 감. 직선이 나가기 전, 시전이 끝날 무렵에 도발하면 안전함.' },
            kp: ['T1 = 구석 등지기', '신성 = T2에게 모임'] },

          { h: '징벌격: 철퇴(밖) → 고리(안) · 사슬난류', en: "Gaoler's Flail (Mace · Ring) · Warder's Wrath", cast: '징벌격',
            d: [ARENA, ...MARKS(), BOSS(), MACE(1, 'warn', 1), CHAK(2, 'warn', 2), MACE(3), CHAK(4)],
            cap: '철퇴 = 보스 둘레 12m 원 → 밖으로 · 고리 = 12m 밖 전부 → 안으로 · 꺼낸 차례대로 약 3초 간격 · 그림은 철퇴 → 고리 예시 · 뒤에 사슬난류(전체)',
            start: AS(GATH([-34, 44], ['T2', 'D1', 'D2', 'H1', 'H2', 'D3', 'D4']), { T1: [66, -66] }),
            steps: [
              '[징벌격] 첫 번째 무기 = 철퇴(예시): 보스 둘레 12m가 위험 → 밖으로.',
              '[징벌격] 두 번째 무기 = 고리(예시): 다음은 안쪽이 안전 · 12m 선 바로 밖에서 기다림.',
              '[징벌격] 철퇴가 보스 둘레를 내려침: 12m 밖이면 안전.',
              '[징벌격] 약 3초 뒤 고리가 바깥을 휩쓺: 철퇴가 지나가자마자 보스 쪽으로 들어감.',
              '[사슬난류] 피할 수 없는 전체 피해: 기본 자리로 · 힐러가 회복.'
            ],
            seq: [
              { s: '철퇴', cast: '징벌격', by: ER, form: F('오른철퇴'), mv: AS(OUT, { D3: [-14, 84], D4: [14, 84], H1: [-84, 0], H2: [84, 0] }), aggro: 'T2', tg: TGT(ER), face: 0 },
              { s: '고리', cast: '징벌격', by: ER, form: F('오른철퇴+왼고리'), mv: { D3: OUT.D3, D4: OUT.D4, H1: OUT.H1, H2: OUT.H2, T1: [0, -68], T2: [49, -49], D1: [-49, 49], D2: [49, 49] }, face: 0 },
              { s: '철퇴 → 밖', cast: '징벌격', by: ER, face: 0 },
              { s: '고리 → 안', cast: '징벌격', by: ER, form: F('왼고리'), mv: INS, face: 0 },
              { s: '전체 피해', cast: '사슬난류', by: ER, form: F(''), tint: DARK, mv: BASE, aggro: 'T1', face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 1: '낫 + 철퇴 · 낫 + 고리로도 나올 수 있음. 모양 셋(낫 · 철퇴 · 고리)과 차례만 외우면 모두 풀림.' },
            kp: ['철퇴 = 밖', '고리 = 안', '12m 선 근처에서 한 발'] }
        ] },

      /* ---------------- 2구간 ---------------- */
      { id: 'ps1b', name: '2구간 · 얼음불 침식(칸 9개)', color: ICE,
        wake: '결정 배열은 두 가지: 구석이 빨강-보라-빨강이면 대칭, 구석이 파랑-보라-빨강이면 비대칭. 손을 낮추면 아래부터, 높이면 위부터 터짐.',
        cards: [
          { h: '얼음불 침식(칸 9개 · 결정 3층) → 침식 집행 = 첫 번째 폭발', en: 'Intemperance · Intemperate Torment', cast: '얼음불 침식',
            d: [ARENA, BOSS(), ...NTOW(SYM, 0, popB, { sq: 1 }), ...NZ(SYM, 0, 4)],
            cap: '방이 12m 칸 9개로 나뉘고 가운데를 뺀 여덟 칸에 결정이 3층 · 침식 집행 때 손을 낮추면 아래부터, 높이 들면 위부터 · 첫 번째 · 세 번째는 여덟 칸 모두 한 명씩 맞음 · 같은 색을 연달아 맞거나 보라 결정에 맞으면 죽음 · 칸 사이 줄 위도 죽음 · 그림은 대칭 배열 + 아래부터 예시',
            start: BASE,
            steps: [
              '[얼음불 침식] 바깥 여덟 칸에 결정이 3층으로 쌓임(예시: 구석 = 빨강-보라-빨강 → 대칭 배열).',
              '[얼음불 침식] 정한 칸으로: D3 북서 · T1 북 · D4 북동 · H1 서 · H2 동 · D1 남서 · T2 남 · D2 남동.',
              '[침식 집행] 손을 낮춤(예시) = 아래 결정부터: 자기 칸 가운데에 섬 · 칸 사이 줄 위는 피함.',
              '[마력 해방: 불] 첫 번째 폭발: 여덟 칸 모두 한 명씩 맞고 그 색 디버프를 받음.'
            ],
            seq: [
              { s: '결정 3층', cast: '얼음불 침식', by: ER, mv: { T1: [0, -30], D3: [-20, 48], D4: [20, 48], H1: [-36, 28], H2: [32, 26], D1: [-20, 22], D2: [14, 24], T2: [26, -20] }, tg: TGT(ER), face: 'T1' },
              { s: '여덟 칸', cast: '얼음불 침식', by: ER, mv: HOME9, face: 0 },
              { s: '손 낮음 = 아래부터', cast: '침식 집행', by: ER, form: F('손낮'), mv: { D3: [-70, -70], D4: [70, -70], D1: [-70, 70], D2: [70, 70], H1: [-68, 0], H2: [68, 0] }, face: 0 },
              AS({ s: '첫 번째 폭발', cast: '마력 해방: 불', by: ER, face: 0 }, C9(SYM, AT0, 0), { form: AS(NF(SYM, 1), F('')) })
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['북 칸', ''], ['남 칸', ''], ['서 칸', ''], ['동 칸', ''], ['남서 칸', ''], ['남동 칸', ''], ['북서 칸', ''], ['북동 칸', '']],
            fx: [['d', '불의 침식', '빨간 결정에 맞음', '', '또 빨간 결정에 맞으면 죽음'], ['d', '얼음의 침식', '파란 결정에 맞음', '', '또 파란 결정에 맞으면 죽음']],
            sw: { 2: '손 높이를 못 봤으면 첫 폭발 뒤 어느 쪽 결정이 사라졌는지 보면 됨.' },
            kp: ['손 낮음 = 아래부터', '손 높음 = 위부터', '첫 폭발 = 여덟 칸 모두'] },

          { h: '두 번째 폭발 = 북 · 남 칸만 · 세 번째 = 제자리 (대칭 배열)', en: 'Intemperate Torment 2 · 3 (symmetrical)', cast: '마력 해방: 파멸',
            d: [ARENA, BOSS(), ...NTOW(SYM, 1, popB, { gq: 4 }), ...NZ(SYM, 1, 2), ...NZ(SYM, 2, 4)],
            cap: '두 번째 층은 북 · 남 말고 모두 보라 = 그 칸에 있으면 죽음 · 북 칸과 남 칸은 누군가 맞아야 함(비면 전체 큰 피해) · 대칭 배열: T1 그대로 · T2 남 → 북 · 네 구석 → 남 · 동 · 서 → 가운데 → 세 번째에 모두 제자리 · 폭발 사이마다 사슬난류',
            start: AS(HOME9, { D3: [-70, -70], D4: [70, -70], D1: [-70, 70], D2: [70, 70], H1: [-68, 0], H2: [68, 0] }),
            steps: [
              '[사슬난류] 첫 폭발 바로 뒤 전체 피해: 그 사이 T2는 남 → 북 · 네 구석(D1 · D2 · D3 · D4)은 남 칸 · H1 · H2는 가운데 칸으로.',
              '[마력 해방: 파멸] 두 번째 폭발: 보라 칸 여섯이 터짐 · 북 칸(빨강)은 T1 · T2 · 남 칸(파랑)은 딜러 넷이 맞음.',
              '[사슬난류] 또 전체 피해: 모두 처음 자기 칸으로 돌아감.',
              '[마력 해방: 얼음] 세 번째 폭발: 여덟 칸 모두 한 명씩 · 앞에서 맞은 색과 달라 안전 → 방이 돌아옴.'
            ],
            seq: [
              AS({ s: '전체 · 자리 바꾸기', cast: '사슬난류', by: ER, tint: DARK, face: 0 }, C9(SYM, AT0, 0), { mv: AS(SYM2, { T2: [[40, 40], [36, -36], SYM2.T2] }), tg: TGT(ER) }),
              AS({ s: '두 번째 폭발', cast: '마력 해방: 파멸', by: ER, face: 0 }, C9(SYM, { T1: 'N', T2: 'N', D1: 'S', D2: 'S', D3: 'S', D4: 'S' }, 1), { form: NF(SYM, 2) }),
              AS({ s: '전체 · 제자리', cast: '사슬난류', by: ER, tint: DARK, face: 0 }, C9(SYM, { T1: 'N', T2: 'N', D1: 'S', D2: 'S', D3: 'S', D4: 'S' }, 1), { mv: AS(HOME9, { T2: [[36, -36], [40, 40], HOME9.T2] }) }),
              { s: '세 번째 폭발', cast: '마력 해방: 얼음', by: ER, mk: [], form: NF(SYM, 3), mv: { H1: [-68, 0], H2: [68, 0] }, face: 0 }
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['북 칸 유지', ''], ['남 → 북 → 남', ''], ['가운데 → 서', '광역 회복'], ['가운데 → 동', '광역 회복'], ['남 → 남서', ''], ['남 → 남동', ''], ['남 → 북서', ''], ['남 → 북동', '']],
            fx: [['d', '불의 침식', '빨간 결정에 맞음', '', '또 빨간 결정에 맞으면 죽음'], ['d', '얼음의 침식', '파란 결정에 맞음', '', '또 파란 결정에 맞으면 죽음']],
            sw: { 0: '첫 번째 폭발을 맞고 나서 움직임. 먼저 나가면 줄 위에서 죽거나 빈 칸이 생김.' },
            kp: ['두 번째 = 북 · 남만', '구석 → 남', '동 · 서 → 가운데', '세 번째 = 제자리'] },

          { h: '징벌 연격: 화염(탱커 넉백) → 도발 → 진 플레어(멀리)', en: 'Pitiless Flail of Purgation · True Flare', cast: '징벌 연격: 화염',
            d: [ARENA, ...MARKS(), BOSS(), BQ([0, 0], [300, -300], 30, 1, 'warn', 1), BQ([0, 0], [300, -300], 30, 2, 'bad', 2), ON('T2', [-84, -84], 120, 3, 'bad', 3, { falloff: 0.15 })],
            cap: '징벌 연격: 화염 = 직선 넉백까지는 신성과 같음 → 약 4초 뒤 1위에게 진 플레어(가까울수록 아픈 폭발) · 다른 탱커가 도발해 구석으로 빠지고, 나머지는 반대쪽 멀리 · 신성과 화염은 무작위라 시전 이름을 봄',
            start: AS(HOME9, { H1: [-68, 0], H2: [68, 0] }),
            steps: [
              '[징벌 연격: 화염] T1은 보스 곁 북동쪽에서 구석을 등짐 · T2는 북서쪽 · 나머지는 남동쪽으로.',
              '[징벌 연격: 화염] 직선 탱버가 T1을 밀어냄: T2가 바로 도발하고 북서 구석으로 달림.',
              '[진 플레어] T2에게 큰 폭발: T2는 경감 · 나머지는 남동쪽 멀리(약 24m 밖이면 덜 아픔).'
            ],
            seq: [
              { s: '방향 잡기', cast: '징벌 연격: 화염', by: ER, mk: ['T1'], mkc: REDM, mv: { T1: [15, -15], T2: [-30, -26], D1: [14, 26], D2: [28, 14], H1: [30, 44], H2: [54, 34], D3: [22, 66], D4: [62, 60] }, tg: TGT(ER), face: 'T1' },
              { s: '직선 넉백 · 도발', cast: '징벌 연격: 화염', by: ER, mk: [], aggro: 'T2', mv: { T2: [-46, -46] }, face: 45, kb: { from: [0, 0], d: 75, who: ['T1'], arrow: true } },
              { s: '플레어', cast: '진 플레어', by: ER, mk: ['T2'], mkc: REDM, mv: { T2: [-84, -84], T1: [80, -48], D1: [44, 58], D2: [60, 44], H1: [50, 78], H2: [80, 54], D3: [66, 88], D4: [88, 74] }, face: 'T2' }
            ],
            seqMap: [1, 2, 3],
            roles: [['직선 받기 · 경감', ''], ['도발 → 북서 구석', '플레어 · 경감'], ['T2 회복', ''], ['T2 회복', ''], ['멀리', ''], ['멀리', ''], ['멀리', ''], ['멀리', '']],
            fx: [MVULN],
            kp: ['화염 = T2만 멀리', '신성 = T2에게 모임'] }
        ] },

      /* ---------------- 3구간 ---------------- */
      { id: 'ps1c', name: '3구간 · 광염 감옥 · 시한부 사슬', color: FIRE,
        wake: '징벌 폭쇄는 낫 하나 + 철퇴(또는 고리) 하나 + 구슬 색. 「밖이냐 안이냐 → 왼쪽이냐 오른쪽이냐 → 구슬과 다른 색」 세 가지를 맞추면 답은 한 칸이고, 두 번 모두 그 칸이 안전함.',
        cards: [
          { h: '광염 감옥 → 징벌 폭쇄 = 무기 둘 + 구슬 색 → 안전한 칸 하나', en: 'Shining Cells · Aetherflail', cast: '징벌 폭쇄',
            d: [CELL(), BOSS(), SICK(270, 2, 'warn', 2, 100), MACE(3, 'warn', 3), SICK(270, 4, 'bad', 4, 100), MACE(5)],
            cap: '광염 감옥 = 강한 전체 피해 · 둥근 감옥 · 징벌 폭쇄 = 무기 두 개를 차례로 꺼내고 구슬 색까지 나타남 · 낫과 철퇴(또는 고리)가 하나씩 섞여 나오므로 두 번 다 안전한 칸이 하나 · 그림은 오른손 낫 + 철퇴 + 불 = 서쪽 바깥 빛 칸(D와 4 사이) 예시',
            start: { T2: [-84, -84], T1: [80, -48], D1: [44, 58], D2: [60, 44], H1: [44, 74], H2: [76, 54], D3: [58, 78], D4: [72, 66] },
            steps: [
              '[광염 감옥] 강한 전체 피해 · 둥근 감옥으로 바뀜: 파티 경감 · 광역 회복 · T1이 다시 도발.',
              '[징벌 폭쇄] 첫 번째 = 오른손 낫(예시): 서쪽 옆 부채꼴이 안전.',
              '[징벌 폭쇄] 두 번째 = 철퇴 + 불 구슬(예시): 밖 · 서쪽 · 빛 칸 → 북서쪽 바깥의 흰 칸 하나로 모두 모임.',
              '[징벌 폭쇄] 첫 번째 낫: 그 칸이면 안전.',
              '[징벌 폭쇄] 두 번째 철퇴와 함께 불 칸이 터짐: 움직이지 않아도 안전.'
            ],
            seq: [
              { s: '전체 · 둥근 방', cast: '광염 감옥', by: ER, tint: FTINT, mv: BASE, aggro: 'T1', tg: TGT(ER), face: 'T1' },
              { s: '오른손 낫', cast: '징벌 폭쇄', by: ER, form: F('오른낫'), mv: WEDGE, face: 0 },
              { s: '철퇴 + 불', cast: '징벌 폭쇄', by: ER, form: F('오른낫+왼철퇴·불', '불 예고'), mv: CO(292.5), face: 0 },
              { s: '첫 번째', cast: '징벌 폭쇄', by: ER, face: 0 },
              { s: '두 번째 + 불 칸', cast: '징벌 폭쇄', by: ER, form: F('왼철퇴·불', '불'), face: 0 }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 2: '철퇴 = 바깥 칸 · 고리 = 안쪽 칸. 낫의 반대쪽 옆 90° 안에는 바깥 둘 · 안쪽 둘뿐이라 색으로 하나만 남음.' },
            kp: ['철퇴 = 밖 · 고리 = 안', '낫의 반대 옆', '구슬과 다른 색'] },

          { h: '감옥 안의 징벌 연격(화염 예시) → 징벌 폭쇄(고리 + 낫 + 빛)', en: 'Pitiless Flail · True Flare · Aetherflail', cast: '징벌 폭쇄',
            d: [CELL(), BOSS(), BQ([0, 0], [300, -300], 30, 1, 'bad', 1), ON('T2', [-70, -58], 120, 2, 'bad', 2, { falloff: 0.15 }), CHAK(3, 'warn', 3), SICK(90, 3, 'warn', 3, 100), CHAK(4), SICK(90, 5, 'bad', 5, 100)],
            cap: '감옥에서도 징벌 연격(신성 · 화염 무작위)은 똑같이 처리 · 이어서 징벌 폭쇄 두 번째: 그림은 고리(안) → 왼손 낫(동쪽) + 빛 구슬 = 남동쪽 안쪽 불 칸 예시',
            start: CO(292.5),
            steps: [
              '[징벌 연격: 화염] T1은 북동쪽 끝으로 밀려남(예시: 화염) · T2가 도발하고 북서쪽으로 · 나머지는 남동쪽.',
              '[진 플레어] T2에게 큰 폭발: 나머지는 남동쪽 멀리 · T2 경감.',
              '[징벌 폭쇄] 고리 → 왼손 낫 + 빛 구슬(예시): 안 · 동쪽 · 불 칸 → 남동쪽 안쪽의 주황 칸 하나로.',
              '[징벌 폭쇄] 첫 번째 고리가 바깥을 휩쓺: 안쪽 칸이면 안전.',
              '[징벌 폭쇄] 두 번째 낫과 함께 빛 칸이 터짐: 그대로 있으면 안전.'
            ],
            seq: [
              { s: '직선 넉백 · 도발', cast: '징벌 연격: 화염', by: ER, form: F('', ''), mk: ['T1'], mkc: REDM, mv: { T1: [14, -14], T2: [-34, -26], D1: [16, 26], D2: [30, 12], H1: [32, 44], H2: [54, 34], D3: [22, 66], D4: [52, 54] }, aggro: 'T2', tg: TGT(ER), face: 45, kb: { from: [0, 0], d: 75, who: ['T1'], arrow: true } },
              { s: '플레어', cast: '진 플레어', by: ER, mk: ['T2'], mkc: REDM, mv: { T2: [-70, -58], T1: [80, -40], D1: [38, 52], D2: [52, 38], H1: [36, 76], H2: [74, 36], D3: [54, 64], D4: [68, 54] }, face: 'T2' },
              { s: '고리 + 낫 + 빛', cast: '징벌 폭쇄', by: ER, form: F('오른고리+왼낫·빛', '빛 예고'), mk: [], mv: CI(112.5, ['T2', 'D1', 'D2', 'T1', 'H1', 'H2', 'D3', 'D4']), face: 0 },
              { s: '첫 번째', cast: '징벌 폭쇄', by: ER, face: 0 },
              { s: '두 번째 + 빛 칸', cast: '징벌 폭쇄', by: ER, form: F('왼낫·빛', '빛'), face: 0 }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['직선 받기', ''], ['도발 → 플레어', ''], ['T2 회복', ''], ['T2 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            fx: [MVULN],
            kp: ['연격은 평소처럼', '고리 = 안쪽 칸'] },

          { h: '시한부 사슬 = 대상 혼자 불 칸 · 나머지 빛 칸 + 통격 → 감옥 폐쇄', en: 'Shackles of Time · Heavy Hand · Slam Shut', cast: '시한부 사슬',
            d: [CELL({ gq: 4 }), BOSS()],
            cap: '시한부 사슬 = 무작위 한 명(그림은 D3)에게 보라 사슬 · 시간이 끝나면 그 사람이 선 칸과 같은 색 칸이 모두 터짐 · 대상은 불 칸, 나머지는 빛 칸으로 정해 두면 말이 필요 없음(예시) · 끝나기 직전에 통격(탱버)',
            start: CI(112.5, ['T2', 'D1', 'D2', 'T1', 'H1', 'H2', 'D3', 'D4']),
            steps: [
              '[시한부 사슬] D3에게 사슬(예시): D3만 불 칸(주황) · 나머지는 빛 칸(흰색)으로.',
              '[통격] T1에게 탱버: T1은 북쪽 빛 칸에서 경감 · 힐러는 T1을 회복.',
              '[시한 염폭] D3이 선 색(불 칸)이 모두 터짐: 나머지는 빛 칸이면 안전 · D3은 혼자 맞으니 방어 기술.',
              '[감옥 폐쇄] 강한 전체 피해 · 네모 방으로 돌아감: 파티 경감 · 광역 회복.'
            ],
            seq: [
              { s: '대상 확인', cast: '시한부 사슬', by: ER, form: F('', ''), mk: ['D3'], mkc: PURP, mv: AS(POL(LIGHT8), { D3: PP(157.5, 84), H1: PP(202.5, 76) }), aggro: 'T1', tg: TGT(ER), face: 'T1' },
              { s: '탱버', cast: '통격', by: ER, mk: ['T1', 'D3'], mkc: { T1: REDM, D3: PURP }, form: F(null, '불 예고'), face: 'T1' },
              { s: '불 칸 폭발', cast: '시한 염폭', by: ER, mk: [], form: F(null, '불'), face: 'T1' },
              { s: '전체 · 네모 방', cast: '감옥 폐쇄', by: ER, tint: DEEP, mv: BASE, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4],
            roles: [['탱버 · 경감', '빛 칸'], ['', '빛 칸'], ['T1 회복', '빛 칸'], ['T1 회복', '빛 칸'], ['', '빛 칸'], ['', '빛 칸'], ['사슬 대상(예시)', '불 칸'], ['', '빛 칸']],
            fx: [['d', '시한부 사슬', '무작위 1명', '', '끝날 때 선 칸과 같은 색 칸이 모두 터짐 · 혼자 불 칸에 서기']],
            sw: { 0: '두 칸에 걸쳐 서면 어느 색으로 터질지 알기 어려움. 대상은 칸 한가운데에 섬.' },
            kp: ['대상 = 불 칸', '나머지 = 빛 칸'] }
        ] },

      /* ---------------- 4구간 ---------------- */
      { id: 'ps1d', name: '4구간 · 4연속 결박 사슬 · 얼음불 침식 + 징벌격', color: PURP,
        wake: '4연속 결박 사슬은 여덟 명 모두 디버프를 받음. 보라 1·2·3·4번 = A·B·C·D 쪽 안쪽, 빨강 1·2·3·4번 = 1·2·3·4 징 구석. 자리에 가서 네 번 터질 때까지 움직이지 않음.',
        cards: [
          { h: '4연속 결박 사슬 = 보라 A·B·C·D 안쪽 · 빨강 1·2·3·4 구석 → 네 번 폭발', en: 'Fourfold Shackles', cast: '4연속 결박 사슬',
            d: (() => { const at = { T1: [0, -32], D2: [32, 0], H1: [0, 32], D1: [-32, 0], D4: [84, -84], H2: [84, 84], T2: [-84, 84], D3: [-84, -84] }, N = ['T1', 'D2', 'H1', 'D1'], FAR = ['D4', 'H2', 'T2', 'D3'], out = [ARENA, ...MARKS(), BOSS()];
              [0, 1, 2, 3].forEach(i => { const sq = i + 3; out.push(...TES(at, N[i], N.filter(r => r !== N[i]), PURP, sq, sq), ...TES(at, FAR[i], FAR.filter(r => r !== FAR[i]), REDM, sq, sq), ...N.map(r => ON(r, at[r], 20, sq, 'bad', sq, { c: PURP })), ...FAR.map(r => ON(r, at[r], 40, sq, 'bad', sq, { c: REDM }))); }); return out; })(),
            cap: '여덟 명 모두 근거리 사슬(보라) 또는 원거리 사슬(빨강) · 남은 시간 3 · 8 · 13 · 18초(= 1 · 2 · 3 · 4번) · 5초마다 보라 대상 + 가까운 셋 = 원 4m, 빨강 대상 + 먼 셋 = 원 8m · 한 번 자리를 잡으면 네 번 모두 그대로 · 번호는 예시',
            start: BASE,
            steps: [
              '[4연속 결박 사슬] 모두에게 보라 또는 빨강 사슬 · 남은 시간이 짧은 차례로 1 · 2 · 3 · 4번: 보스 둘레에서 내 색과 번호를 확인.',
              '[4연속 결박 사슬] 자리로: 보라 1 · 2 · 3 · 4번 = 보스 곁 A(북) · B(동) · C(남) · D(서) · 빨강 1 · 2 · 3 · 4번 = 1 · 2 · 3 · 4 징 구석.',
              '[결박 집행] 1번(T1 · D4) 폭발: 안쪽 넷 원 4m · 구석 넷 원 8m · 움직이지 않기.',
              '[결박 집행] 2번(D2 · H2) 폭발: 약 5초 뒤 같은 자리에서 또 맞음 → 힐러는 계속 광역 회복.',
              '[결박 집행] 3번(H1 · T2) 폭발: 자리 유지.',
              '[결박 집행] 4번(D1 · D3) 폭발: 끝나면 가운데로 모여 회복.'
            ],
            seq: [
              AS({ s: '색 · 번호 확인', cast: '4연속 결박 사슬', by: ER, mv: RING(44, { T1: 0, T2: 45, H2: 90, D2: 135, D4: 180, D3: 225, H1: 270, D1: 315 }), tg: TGT(ER), face: 'T1' }, { mk: { T1: 1, D2: 2, H1: 3, D1: 4, D4: 1, H2: 2, T2: 3, D3: 4 }, mkc: { T1: PURP, D2: PURP, H1: PURP, D1: PURP, D4: REDM, H2: REDM, T2: REDM, D3: REDM } }),
              { s: '자리로', cast: '4연속 결박 사슬', by: ER, mk: { T1: 1, D2: 2, H1: 3, D1: 4, D4: 1, H2: 2, T2: 3, D3: 4 }, mkc: { T1: PURP, D2: PURP, H1: PURP, D1: PURP, D4: REDM, H2: REDM, T2: REDM, D3: REDM }, mv: { T1: [0, -32], D2: [[40, 34], [32, 0]], H1: [[-34, 34], [0, 32]], D1: [-32, 0], D4: [[62, 40], [70, 0], [84, -84]], H2: [84, 84], T2: [[50, -48], [0, -64], [-62, 0], [-84, 84]], D3: [[-62, 20], [-84, -84]] }, face: 0 },
              { s: '1번', cast: '결박 집행', by: ER, mk: ['T1', 'D4'], mkc: { T1: PURP, D4: REDM }, face: 0 },
              { s: '2번', cast: '결박 집행', by: ER, mk: ['D2', 'H2'], mkc: { D2: PURP, H2: REDM }, face: 0 },
              { s: '3번', cast: '결박 집행', by: ER, mk: ['H1', 'T2'], mkc: { H1: PURP, T2: REDM }, face: 0 },
              { s: '4번', cast: '결박 집행', by: ER, mk: ['D1', 'D3'], mkc: { D1: PURP, D3: REDM }, face: 0 }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            roles: [['보라 1번(예시)', 'A 안쪽'], ['빨강 3번(예시)', '3 구석'], ['보라 3번(예시)', 'C 안쪽'], ['빨강 2번(예시)', '2 구석'], ['보라 4번(예시)', 'D 안쪽'], ['보라 2번(예시)', 'B 안쪽'], ['빨강 4번(예시)', '4 구석'], ['빨강 1번(예시)', '1 구석']],
            fx: [['d', '근거리 사슬', '보라 표시 4명', '', '안쪽 A · B · C · D 쪽에서 움직이지 않기'], ['d', '원거리 사슬', '빨간 표시 4명', '', '1 · 2 · 3 · 4 징 구석에서 움직이지 않기']],
            sw: { 0: '3초짜리는 시간이 거의 없음. 번호가 보이지 않으면 색부터 보고 안쪽 · 구석을 먼저 정한 뒤 빈자리로 감.' },
            kp: ['보라 = 글자 쪽 안쪽', '빨강 = 숫자 구석', '네 번 모두 그대로'] },

          { h: '사슬난류 → 얼음불 침식 2 (비대칭 배열 · 위부터) · 두 번째 폭발까지', en: 'Warder’s Wrath · Intemperance (asymmetrical)', cast: '얼음불 침식',
            d: [ARENA, BOSS(), ...NTOW(ASY, 0, popB, { sq: 2 }), ...NZ(ASY, 2, 4), ...NZ(ASY, 1, 6)],
            cap: '비대칭 배열 = 구석이 파랑-보라-빨강 · 두 번째에 북 칸 · 남 칸만 비지 않게: 동 · 서(H1 · H2)는 남 칸 · 구석은 가운데 칸 · 다만 북서 D3과 북 T1은 자리를 바꾸는 짝 · 첫 폭발 뒤 북 칸에 남은 두 결정이 같은 색 = 아래부터(T1 남 칸 · D3 북 칸) · 다른 색 = 위부터(T1 북 칸 그대로 · D3 남 칸) · 그림은 위부터 예시',
            start: { T1: [0, -32], D2: [32, 0], H1: [0, 32], D1: [-32, 0], D4: [84, -84], H2: [84, 84], T2: [-84, 84], D3: [-84, -84] },
            steps: [
              '[사슬난류] 피할 수 없는 전체 피해: 가운데로 모여 회복.',
              '[얼음불 침식] 다시 칸 9개 · 이번에는 구석이 파랑-보라-빨강(예시 → 비대칭 배열): 정한 칸으로.',
              '[침식 집행] 손을 높이 듦(예시) = 위 결정부터 터짐: 자기 칸 가운데로.',
              '[마력 해방: 불] 첫 번째 폭발: 여덟 칸 모두 한 명씩 맞음.',
              '[자리 바꾸기] 북 칸에 남은 두 결정의 색이 서로 다름 = 위부터: T1은 북 칸 그대로 · D3 · H1 · H2는 남 칸 · T2 · D1 · D2 · D4는 가운데 칸.',
              '[마력 해방: 파멸] 두 번째 폭발: 보라 칸 여섯이 터짐 · 북 칸은 T1 · 남 칸은 D3 · H1 · H2가 맞음.'
            ],
            seq: [
              { s: '전체 피해', cast: '사슬난류', by: ER, tint: DARK, mk: [], mv: INS, tg: TGT(ER), face: 'T1' },
              { s: '여덟 칸', cast: '얼음불 침식', by: ER, mv: AS(HOME9, { T2: [0, 62] }), face: 0 },
              { s: '손 높음 = 위부터', cast: '침식 집행', by: ER, form: F('손높'), mv: { D3: [-70, -70], D4: [70, -70], D1: [-70, 70], D2: [70, 70], H1: [-68, 0], H2: [68, 0] }, face: 0 },
              AS({ s: '첫 번째 폭발', cast: '마력 해방: 불', by: ER, face: 0 }, C9(ASY, AT0, 2), { form: AS(NF(ASY, 1, popT), F('')) }),
              AS({ s: '자리 바꾸기', face: 0 }, C9(ASY, AT0, 2), { mv: AS(ASY2, { D3: [[-36, -36], [-36, 36], ASY2.D3] }) }),
              AS({ s: '두 번째 폭발', cast: '마력 해방: 파멸', by: ER, face: 0 }, C9(ASY, { T1: 'N', D3: 'S', H1: 'S', H2: 'S' }, 1), { form: NF(ASY, 2, popT) })
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            roles: [['북 칸 유지(위부터)', '남 칸(아래부터)'], ['남 → 가운데', ''], ['서 → 남', '광역 회복'], ['동 → 남', '광역 회복'], ['남서 → 가운데', ''], ['남동 → 가운데', ''], ['북서 → 남(위부터)', '북 칸(아래부터)'], ['북동 → 가운데', '']],
            fx: [['d', '불의 침식', '빨간 결정에 맞음', '', '또 빨간 결정에 맞으면 죽음'], ['d', '얼음의 침식', '파란 결정에 맞음', '', '또 파란 결정에 맞으면 죽음']],
            sw: { 4: 'T1과 D3 말고는 위부터든 아래부터든 움직임이 같음. 둘만 북 칸의 남은 결정을 보고 정함.' },
            kp: ['T1 · D3만 판단', '동 · 서 → 남', '나머지 → 가운데'] },

          { h: '징벌격(고리 → 철퇴) 사이에 두고 세 번째 폭발 → 사슬난류', en: "Gaoler's Flail · Intemperate Torment 3 · Warder's Wrath", cast: '징벌격',
            d: [ARENA, BOSS(), ...NTOW(ASY, 2, popT, { gq: 4 }), CHAK(1, 'warn', 1), CHAK(2), MACE(3), ...NZ(ASY, 0, 4)],
            cap: '4구간에서는 폭발 사이에 사슬난류 대신 징벌격(철퇴 · 고리) · 두 번째 폭발 뒤 약 4초에 첫 무기, 그 3초 뒤 둘째 무기, 다시 약 4초 뒤 세 번째 폭발 · 북서 D3과 북 T1은 마지막에 자리를 바꿔 섬(T1 북서 · D3 북) · 그림은 고리 → 철퇴 예시',
            start: ASY2,
            steps: [
              '[징벌격] 고리 → 철퇴(예시): 먼저 안쪽(12m 안)으로 모임.',
              '[징벌격] 첫 번째 고리가 바깥을 휩쓺: 안쪽이면 안전.',
              '[징벌격] 두 번째 철퇴: 고리가 지나가자마자 마지막 칸 쪽으로 나감 · T1은 북서 · D3은 북 · 나머지는 처음 자기 칸.',
              '[마력 해방: 얼음] 세 번째 폭발: 여덟 칸 모두 한 명씩 맞음 → 방이 돌아옴.',
              '[사슬난류] 피할 수 없는 전체 피해: 가운데로 모여 회복.'
            ],
            seq: [
              { s: '고리 → 안', cast: '징벌격', by: ER, form: F('오른고리+왼철퇴'), mv: { T1: [0, -46], D3: [0, 28], H1: [-14, 46], H2: [14, 46] }, tg: TGT(ER), face: 0 },
              { s: '고리', cast: '징벌격', by: ER, face: 0 },
              { s: '철퇴 → 밖', cast: '징벌격', by: ER, form: F('왼철퇴'), mv: AS(ASY3, { H1: [-68, 0], H2: [68, 0], T2: [0, 68], D3: [[-36, 36], [-36, -36], [0, -72]] }), face: 0 },
              { s: '세 번째 폭발', cast: '마력 해방: 얼음', by: ER, form: AS(NF(ASY, 3, popT), F('')), face: 0 },
              { s: '전체 피해', cast: '사슬난류', by: ER, tint: DARK, mv: BASE, face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5],
            roles: [['북서 칸', ''], ['남 칸', ''], ['서 칸', '광역 회복'], ['동 칸', '광역 회복'], ['남서 칸', ''], ['남동 칸', ''], ['북 칸', ''], ['북동 칸', '']],
            sw: { 2: '철퇴를 피해 나갈 때 곧장 자기 칸으로 감. 12m 밖으로만 나갔다가 다시 옮기면 시간이 모자람.' },
            kp: ['무기 차례대로', '밖으로 나갈 때 자기 칸', 'T1 북서 · D3 북'] }
        ] },

      /* ---------------- 5구간 ---------------- */
      { id: 'ps1e', name: '5구간 · 감옥 겹침 · 변옥 수감', color: '#402060',
        wake: '두 번째 광염 감옥에서는 「시한부 사슬 + 징벌 연격」과 「결박 사슬 + 폭쇄」가 한 번씩, 순서는 무작위. 이어서 징벌 폭쇄 세 번과 사슬난류 세 번 뒤 10분에 전멸기.',
        cards: [
          { h: '광염 감옥 → 시한부 사슬 + 징벌 연격(신성 예시) → 시한 폭발', en: 'Shining Cells · Shackles of Time · Pitiless Flail of Grace', cast: '시한부 사슬',
            d: [CELL(), BOSS(), BQ([0, 0], P(22.5, 300), 30, 3, 'bad', 3), ON('T2', PP(202.5, 74), 30, 4, 'buf', 4, { c: GOLD })],
            cap: '시한부 사슬 대상은 불 칸 · 나머지는 빛 칸에서 징벌 연격까지 처리 · 신성이면 T2가 선 바깥 빛 칸에 모이고, 대상은 바로 안쪽 불 칸에서 함께 맞음(6m 안) · 화염이면 T2만 먼 빛 칸으로 · 그림은 대상 H2 · 신성 예시',
            start: BASE,
            steps: [
              '[광염 감옥] 강한 전체 피해 · 둥근 감옥: 파티 경감 · 광역 회복.',
              '[시한부 사슬] H2에게 사슬(예시): H2만 남쪽 안쪽 불 칸 · 나머지는 그 바깥의 빛 칸 · T1은 북쪽 빛 칸.',
              '[징벌 연격: 신성] T1을 북쪽 바깥 빛 칸으로 밀어냄: T2가 바로 도발.',
              '[진 홀리] T2에게 T1을 뺀 일곱이 나눠 맞음: H2는 불 칸 안에서 원에 닿기만 하면 됨.',
              '[시한 염폭] H2가 선 불 칸이 모두 터짐: 나머지는 빛 칸이면 안전 · H2는 혼자 맞으니 방어 기술.',
              '[사슬난류] 이어지는 전체 피해: 힐러가 광역 회복.'
            ],
            seq: [
              { s: '전체 · 둥근 방', cast: '광염 감옥', by: ER, tint: FTINT, mv: { D3: [-24, 60], D4: [24, 60] }, tg: TGT(ER), face: 'T1' },
              { s: '대상 → 불 칸', cast: '시한부 사슬', by: ER, mk: ['H2'], mkc: PURP, mv: { T1: PP(337.5, 24), T2: PP(202.5, 74), H2: PP(202.5, 52), D1: PP(192, 68), D2: PP(191, 83), H1: PP(213, 68), D3: PP(214, 83), D4: PP(202.5, 90) }, face: 'T1' },
              { s: '직선 넉백 · 도발', cast: '징벌 연격: 신성', by: ER, mk: ['H2'], mkc: PURP, mv: { T1: { at: [22.5, 19] } }, aggro: 'T2', face: 22.5, kb: { from: [0, 0], d: 75, who: ['T1'], arrow: true } },
              { s: '쉐어', cast: '진 홀리', by: ER, mk: ['T2'], mkc: GOLD, face: 'T2' },
              { s: '불 칸 폭발', cast: '시한 염폭', by: ER, mk: [], form: F(null, '불'), face: 'T2' },
              { s: '전체 피해', cast: '사슬난류', by: ER, tint: DARK, form: F(null, ''), mv: POL(LIGHT8), aggro: 'T1', face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            roles: [['직선 받기', '빛 칸'], ['도발 · 쉐어', '빛 칸'], ['쉐어', '빛 칸'], ['사슬 대상(예시)', '불 칸'], ['쉐어', '빛 칸'], ['쉐어', '빛 칸'], ['쉐어', '빛 칸'], ['쉐어', '빛 칸']],
            fx: [['d', '시한부 사슬', '무작위 1명', '', '끝날 때 선 칸과 같은 색 칸이 모두 터짐'], MVULN],
            sw: { 1: '대상이 무리에서 멀리 떨어지면 진 홀리를 여섯이서 받게 됨. 안쪽 불 칸과 바깥 빛 칸은 맞닿아 있음.' },
            kp: ['대상 = 안쪽 불 칸', '나머지 = 그 바깥 빛 칸', 'T1은 반대쪽'] },

          { h: '결박 사슬 + 폭쇄 두 번 → 결박 집행과 칸 폭발이 동시에', en: 'Aetherial Shackles · Aetherchain ×2', cast: '결박 사슬',
            d: (() => { const at = { T1: PP(22.5, 32), H2: PP(112.5, 32), T2: PP(202.5, 32), D1: PP(292.5, 32), D3: PP(337.5, 82), D4: PP(67.5, 82), D2: PP(157.5, 82), H1: PP(247.5, 82) };
              return [CELL(), BOSS(), ...TES(at, 'H2', ['T1', 'T2', 'D1'], PURP, 4, 5), ...TES(at, 'D3', ['D4', 'D2', 'H1'], REDM, 4, 5), ...['T1', 'H2', 'T2', 'D1'].map(r => ON(r, at[r], 20, 5, 'bad', 5, { c: PURP })), ...['D3', 'D4', 'D2', 'H1'].map(r => ON(r, at[r], 40, 5, 'bad', 5, { c: REDM }))]; })(),
            cap: '결박 사슬 산개(안쪽 넷 · 바깥 넷)를 구슬 색과 다른 칸 위에서 함 · 첫 폭쇄는 자리만 살짝 돌고, 두 번째 폭쇄와 결박 집행이 같이 터짐 · 색이 바뀌면 모두 같은 방향으로 옆 칸 하나씩 돎 · 그림은 보라 H2 · 빨강 D3 · 불 → 빛 예시',
            start: POL(LIGHT8),
            steps: [
              '[결박 사슬] H2에게 근거리(보라) · D3에게 원거리(빨강)(예시): H2가 바깥 자리라 짝 D2와 바꿔 H2가 안쪽으로.',
              '[폭쇄] 첫 번째 = 불 구슬(예시): 산개 모양 그대로 안쪽 넷 · 바깥 넷 모두 빛 칸에 섬.',
              '[염폭] 불 칸이 모두 터짐: 빛 칸이면 안전.',
              '[폭쇄] 두 번째 = 빛 구슬(예시): 모두 시계 방향으로 옆 칸 하나 → 불 칸 · 보라는 가까운 셋 · 빨강은 먼 셋과 묶임.',
              '[결박 집행] 안쪽 원 4m 넷 · 바깥 원 8m 넷과 빛 칸 폭발이 한꺼번에: 불 칸에서 흩어져 있으면 안전.',
              '[사슬난류] 이어지는 전체 피해: 힐러가 광역 회복.'
            ],
            seq: [
              { s: '보라 · 빨강', cast: '결박 사슬', by: ER, mk: ['H2', 'D3'], mkc: { H2: PURP, D3: REDM }, mv: { T1: [0, -34], H2: [34, 0], T2: [0, 34], D1: [-34, 0], D3: [-60, -60], D4: [60, -60], D2: [60, 60], H1: [-60, 60] }, tg: TGT(ER), face: 'T1' },
              { s: '불 구슬 → 빛 칸', cast: '폭쇄', by: ER, mk: ['H2', 'D3'], mkc: { H2: PURP, D3: REDM }, form: F('불', '불 예고'), mv: { T1: PP(337.5, 32), H2: PP(67.5, 32), T2: PP(157.5, 32), D1: PP(247.5, 32), D3: PP(292.5, 82), D4: PP(22.5, 82), D2: PP(112.5, 82), H1: PP(202.5, 82) }, face: 0 },
              { s: '불 칸 폭발', cast: '염폭', by: ER, mk: ['H2', 'D3'], mkc: { H2: PURP, D3: REDM }, form: F('', '불'), face: 0 },
              { s: '빛 구슬 → 옆 칸', cast: '폭쇄', by: ER, mk: ['H2', 'D3'], mkc: { H2: PURP, D3: REDM }, form: F('빛', '빛 예고'), mv: { T1: PP(22.5, 32), H2: PP(112.5, 32), T2: PP(202.5, 32), D1: PP(292.5, 32), D3: PP(337.5, 82), D4: PP(67.5, 82), D2: PP(157.5, 82), H1: PP(247.5, 82) }, face: 0 },
              { s: '원 8개 + 빛 칸', cast: '결박 집행', by: ER, mk: [], form: F('', '빛'), face: 0 },
              { s: '전체 피해', cast: '사슬난류', by: ER, tint: DARK, form: F(null, ''), mv: POL(WL), face: 'T1' }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            roles: [['안쪽 북', ''], ['안쪽 남', ''], ['바깥 남서', ''], ['보라(예시) → 안쪽 동', 'D2와 교대'], ['안쪽 서', ''], ['H2와 교대 → 바깥 남동', ''], ['빨강(예시) · 바깥 북서', ''], ['바깥 북동', '']],
            fx: [['d', '근거리 사슬', '보라 표시 1명', '', '안쪽 자리 · 가까운 3명이 함께 묶임'], ['d', '원거리 사슬', '빨간 표시 1명', '', '바깥 자리 · 먼 3명이 함께 묶임']],
            sw: { 3: '저마다 가까운 칸으로 흩어지면 원이 겹침. 모두 같은 방향(시계 방향)으로 한 칸만 돌기로 정함.' },
            kp: ['산개 모양 그대로', '색이 바뀌면 시계 방향 한 칸'] },

          { h: '징벌 폭쇄 세 번 연속 · 매번 안전한 칸 하나', en: 'Aetherflail ×3', cast: '징벌 폭쇄',
            d: [CELL(), BOSS(), MACE(1, 'warn', 1), SICK(90, 1, 'warn', 1, 100), MACE(2), SICK(90, 2, 'bad', 2, 100), CHAK(3, 'warn', 3), SICK(270, 3, 'warn', 3, 100), CHAK(4), SICK(270, 4, 'bad', 4, 100), MACE(5, 'warn', 5), SICK(90, 5, 'warn', 5, 100), MACE(6), SICK(90, 6, 'bad', 6, 100)],
            cap: '무기 둘 + 구슬 색을 세 번 연속으로 · 매번 「철퇴 밖 · 고리 안 → 낫 반대 옆 → 구슬 다른 색」 · 그림은 ① 철퇴 + 왼손 낫 + 빛 ② 오른손 낫 + 고리 + 불 ③ 왼손 낫 + 철퇴 + 불 예시',
            start: POL(WL),
            steps: [
              '[징벌 폭쇄] ① 철퇴 → 왼손 낫 + 빛 구슬(예시): 밖 · 동쪽 · 불 칸 = 동쪽 바깥 주황 칸.',
              '[징벌 폭쇄] ① 두 번 터지는 동안 그 칸에 그대로: 두 번째에 빛 칸이 함께 터짐.',
              '[징벌 폭쇄] ② 오른손 낫 → 고리 + 불 구슬(예시): 안 · 서쪽 · 빛 칸 = 서쪽 안쪽 흰 칸.',
              '[징벌 폭쇄] ② 두 번 터지는 동안 그대로: 두 번째에 불 칸이 함께 터짐.',
              '[징벌 폭쇄] ③ 왼손 낫 → 철퇴 + 불 구슬(예시): 밖 · 동쪽 · 빛 칸 = 남동쪽 바깥 흰 칸.',
              '[징벌 폭쇄] ③ 두 번 터지는 동안 그대로: 끝나면 북쪽부터 기본 자리로 돌아갈 준비.'
            ],
            seq: [
              { s: '① 밖 · 동 · 불', cast: '징벌 폭쇄', by: ER, form: F('오른철퇴+왼낫·빛', '빛 예고'), mv: CO(67.5), tg: TGT(ER), face: 0 },
              { s: '① 터짐', cast: '징벌 폭쇄', by: ER, form: F(null, '빛'), face: 0 },
              { s: '② 안 · 서 · 빛', cast: '징벌 폭쇄', by: ER, form: F('오른낫+왼고리·불', '불 예고'), mv: CI(247.5), face: 0 },
              { s: '② 터짐', cast: '징벌 폭쇄', by: ER, form: F(null, '불'), face: 0 },
              { s: '③ 밖 · 동 · 빛', cast: '징벌 폭쇄', by: ER, form: F('오른철퇴+왼낫·불', '불 예고'), mv: CO(112.5), face: 0 },
              { s: '③ 터짐', cast: '징벌 폭쇄', by: ER, form: F(null, '불'), face: 0 }
            ],
            seqMap: [1, 2, 3, 4, 5, 6],
            roles: [['', ''], ['', ''], ['광역 회복', ''], ['광역 회복', ''], ['', ''], ['', ''], ['', ''], ['', '']],
            sw: { 0: '세 가지를 한꺼번에 보기 어려우면 한 사람이 「밖 동쪽 불」처럼 짧게 불러 줌.' },
            kp: ['밖 / 안 → 좌 / 우 → 색', '칸 하나에서 두 번 다 버팀'] },

          { h: '사슬난류 세 번 → 변옥 수감(10분 전멸)', en: "Warder's Wrath ×3 · Lethe", cast: '변옥 수감',
            d: [CELL(), BOSS()],
            cap: '사슬난류(전체)가 세 번 이어진 뒤 변옥 수감 시전 · 끝나면(약 10분) 전멸 · 남은 파티 경감 · 회복을 사슬난류마다 나눠 쓰고 화력을 모두 쏟음',
            start: CO(112.5),
            steps: [
              '[사슬난류] 피할 수 없는 전체 피해가 세 번 이어짐: 보스 둘레로 모여 공격 · 광역 회복과 파티 경감을 하나씩 나눠 씀.',
              '[변옥 수감] 10분에 시전이 끝나면 전멸: 그 전에 쓰러뜨림.'
            ],
            seq: [
              { s: '전체 × 3', cast: '사슬난류', by: ER, form: F('', ''), tint: DARK, mv: INS, tg: TGT(ER), face: 'T1' },
              { s: '전멸기', cast: '변옥 수감', by: ER, tint: DEEP, face: 'T1' }
            ],
            seqMap: [1, 2],
            roles: [['경감', ''], ['경감', ''], ['광역 회복', ''], ['광역 회복', ''], ['화력', ''], ['화력', ''], ['화력', ''], ['화력', '']],
            kp: ['10분 = 전멸', '경감은 하나씩'] }
        ] }
    ]))),
    GL: [
      ['징벌격', '낫 · 철퇴 · 고리는?', '낫 = 든 손의 반대 옆 · 철퇴 = 밖 · 고리 = 안. 꺼낸 차례대로.'],
      ['징벌 연격', '신성 · 화염은?', '신성 = 도발한 탱커에게 모임 · 화염 = 도발한 탱커에게서 멀리.'],
      ['결박 사슬', '어디에 섬?', '보라 = 안쪽 십자 · 빨강 = 구석. 어긋나면 짝과 교대.'],
      ['얼음불 침식', '두 번째 폭발은?', '북 칸 · 남 칸만 사람이 맞고 나머지는 가운데 칸.'],
      ['징벌 폭쇄', '순서는?', '밖 / 안 → 낫 반대 옆 → 구슬과 다른 색.'],
      ['시한부 사슬', '대상은?', '불 칸. 나머지는 빛 칸.']
    ],
    EV: [
      ['ps1a', 14, '통격', 'tb', 'T1', 0, 1],
      ['ps1a', 32, '사슬난류', 'aoe', null, 0, 3],
      ['ps1a', 72, '징벌 연격', 'tb', 'T1', 2, 2],
      ['ps1a', 105, '사슬난류', 'aoe', null, 3, 5],
      ['ps1b', 141, '사슬난류', 'aoe', null, 1, 1],
      ['ps1b', 152, '사슬난류', 'aoe', null, 1, 3],
      ['ps1b', 168, '징벌 연격', 'tb', 'T1', 2, 2],
      ['ps1c', 188, '광염 감옥', 'big', null, 0, 1],
      ['ps1c', 224, '징벌 연격', 'tb', 'T1', 1, 1],
      ['ps1c', 265, '통격', 'tb', 'T1', 2, 2],
      ['ps1c', 278, '감옥 폐쇄', 'big', null, 2, 4],
      ['ps1d', 328, '사슬난류', 'aoe', null, 1, 1],
      ['ps1d', 389, '사슬난류', 'aoe', null, 2, 5],
      ['ps1e', 408, '광염 감옥', 'big', null, 0, 1],
      ['ps1e', 600, '변옥 수감', 'big', null, null, 0]
    ],
    SRC: [
      ['한섭 게임 데이터 · ContentFinderCondition / Action / BNpcName / Status (ffxiv-datamining-ko)', 'https://github.com/Ra-Workspace/ffxiv-datamining-ko', '레이드 · 기술 · 몹 · 상태 이름(번호로 맞춤)'],
      ['영문 위키(consolegameswiki) · Asphodelos: The First Circle (Savage)', WK('Asphodelos:_The_First_Circle_(Savage)'), '기술 설명 · 순서'],
      ['공개 타임라인 · 트리거(cactbot) · p1s', CB('p1s.txt'), '기술 번호 · 시간 순서'],
      ['공개 전투 모듈(BossmodReborn) · P1S', 'https://github.com/FFXIV-CombatReborn/BossmodReborn', '장판 모양 · 결정 배열 두 가지 · 감옥 칸 색 · 넉백 거리'],
      ['영문 공략(AkhMorning) · P1S', 'https://www.akhmorning.com/raids/p1s/', '기술 설명 · 시간표 · 탱커 교대'],
      ['한국어 공략 글(인벤) · 변옥 영웅 1층 정리', 'https://www.inven.co.kr/board/ff14/4338/6728', '결박 사슬 · 4연속 결박 사슬 · 얼음불 침식 자리'],
      ['한국어 공략 글(인벤) · 얼음불 침식 비대칭 배열', 'https://www.inven.co.kr/board/ff14/4338/6749', '북 · 북서 교대 판단'],
      ['한국어 공략 표 · 변옥 영웅 1층', 'https://docs.google.com/spreadsheets/d/1crUp095ud1UkrJAHO_dwcEfVmlwI9xzzbXvTVt_HpcU', '징벌 폭쇄 조합 · 시한부 사슬 칸 정하기']
    ],
    VID: [],
    audit: '변옥편(영웅) 1층 새로 씀(효월 레이드 1차). 이름은 한섭 게임 데이터 번호로 맞춤: 레이드 「마의 전당 판데모니움: 변옥편(영웅) 1」(ContentFinderCondition 809) · 에리크토니오스(BNpcName 10576) · 징벌격(65F6~65FB · 피해 6DA6~6DAD: 낫 = 부채꼴 270° · 철퇴 = 원 12m · 고리 = 도넛 12~60m) · 징벌 폭쇄(6602~660D) · 징벌 연격: 신성(660E) · 징벌 연격: 화염(660F) · 진 홀리(6610 · 6612 원 6m) · 진 플레어(6611 · 6613) · 광염 감옥(6616) · 감옥 폐쇄(6617) · 변옥 수감(6618) · 폭쇄(6619) · 염폭(661A) · 빛의 폭발(661B) · 시한부 사슬(661C) · 시한부 집행(661D) · 시한 염폭(6EC1) · 시한 광폭(6EC2) · 얼음불 침식(661E) · 침식 집행(661F · 6620) · 마력 해방: 불 · 얼음 · 파멸(6621 · 6622 · 6623 네모 12m) · 얼음불 방류(6624) · 마력 연소 · 마력 빙결(6C75 · 6C76) · 결박 사슬(6625) · 4연속 결박 사슬(6626) · 결박 집행(6627 원 4m · 6628 원 8m) · 통격(6629) · 사슬난류(662A). 결정 배열 두 가지 · 칸 크기(12m · 사이 2m) · 감옥 칸 색은 공개 전투 모듈. 파티 자리(결박 사슬 산개 · 교대 짝 · 침식 칸 · 4연속 A~D / 1~4)는 한국어 공략 글을 따름. 확인 못 함: 결정을 부르는 정식 이름(글에서는 색으로) · 진 플레어가 약해지는 정확한 거리(공개 전투 모듈 값 약 24m) · 시한부 사슬 대상이 자기 칸 폭발로 받는 피해량 · 영상 공략(자막을 받지 못해 못 봄). 무기 차례 · 구슬 색 · 대상 · 결정 배열은 싸울 때마다 바뀌어 그림은 예시.'
  });
})();
