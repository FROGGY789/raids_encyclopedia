/* models3d-ew-p1112.js — 마의 전당 판데모니움: 천옥편 3 · 4 모형
 *   테미스 · 테미스의 환영 · 입체마법진(거울 · 구슬) · 방향마법진 / 아테나 · 안트로포스 · 사슬 뭉치 · 사슬 물체 · 날개 고리 / 팔라스 아테나 · 헤미테오스 · 개념 셋 · 금기 인자
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(형태는 이름:형태)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function ewP1112(K, n) {
    if (!/^(테미스|테미스의 환영|입체마법진|방향마법진|아테나|안트로포스|사슬 뭉치|사슬 물체|날개 고리|팔라스 아테나|헤미테오스|불의 개념|물의 개념|땅의 개념|금기 인자)(:|$)/.test(n)) return 0;
    const { T, add, S, glowM, eyeM, lit, anims, ph, r } = K; const nm = n.split(':')[0], fm = n.split(':')[1] || '';
    let k = r / 8;
    const V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par, sg) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), sg || 9), m, a, b, par);
    const cone = (q, a, b, m, par, sg) => stick(K, new T.ConeGeometry(q * k, D(a, b), sg || 6), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 16, 12), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.6 }, o || {}));
    const two = f => [-1, 1].map(f);
    const gl = (c, o) => { const m = glowM(c, o); m.blending = T.NormalBlending; return m; };
    const colOf = d => new T.Color(K.col == null ? d : K.col).getHex();
    // 납작한 판(윤곽 점들): 날개 · 천
    const plate = (pts, m, par, bend) => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0] * k, p[1] * k) : s.moveTo(p[0] * k, p[1] * k)); const g = new T.ShapeGeometry(s, 6); if (bend) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, bend(a.getX(i) / k, a.getY(i) / k) * k); g.computeVertexNormals(); } return add(g, m, 0, 0, 0, par); };
    // 깃 날개: 어깨에서 위로 솟았다가 아래로 늘어지는 모양 · 윗덮개깃 cm · 긴 깃 fm
    const wing = (sx, x, y, z, L, up, cm, qm, par, nf) => { const w = grp(K, sx * x * k, y * k, z * k, par), el = [sx * L * 0.46, L * up, -1.2], tip = [sx * L * 0.96, L * up * 0.62, -2.4];
      cyl(0.9, 0.7, V(0, 0, 0), V(...el), cm, w); cyl(0.7, 0.3, V(...el), V(...tip), cm, w);
      const pt = u => u < 0.48 ? el.map(v => v * u / 0.48) : el.map((v, i) => v + (tip[i] - v) * (u - 0.48) / 0.52);
      for (let i = 0; i < nf; i++) { const u = 0.1 + 0.9 * i / (nf - 1), a = pt(u), len = L * (0.42 + 0.5 * u), dx = sx * (0.05 + 0.3 * u), b = [a[0] + dx * len, a[1] - len, a[2] - 0.8]; const f = stick(K, new T.ConeGeometry(L * 0.062 * k, D(V(...a), V(...b)), 4), qm, V(...b), V(...a), w); f.rotateX(Math.PI); f.scale.z = 0.28;
        const c = [a[0] + dx * len * 0.42, a[1] - len * 0.42, a[2] + 0.25], g2 = stick(K, new T.SphereGeometry(L * 0.07 * k, 8, 6), cm, V(...a), V(...c), w); g2.scale.set(1, 3.1, 0.34); }
      return w; };

    /* ── 테미스: 검은 가시 갑옷 · 창백한 가면 얼굴 · 흰 긴 머리채 · 푸른 보랏빛 팔 · 연두빛에서 검정으로 물드는 날개 · 별 창끝과 검은 갈퀴가 달린 긴 지팡이 */
    if (nm === '테미스' || nm === '테미스의 환영') { const gh = nm !== '테미스'; k = r / 8 * (gh ? 1.25 : 1.5); const c = colOf(0xa8a0c0);
      const G = q => K.ghostM(new T.Color(c).lerp(new T.Color(q), 0.35).getHex());
      const M = (q, o) => gh ? G(q) : soft(q, o), bk = M(0x1c1a20, { metalness: 0.35, roughness: 0.42 }), arm = M(0x3a3478), wh = M(0xf0f2fa), face = M(0xcfd4dc), cv = M(0xb4bc98), qf = M(0x17181a), cl = gh ? bk : S(0x3a3aa0, { side: T.DoubleSide, flatShading: false, roughness: 0.5 }), lg = M(0xd4dccf), gd = M(0x8a8ac0);
      const b = grp(K, 0, 0, 0);
      two(sx => { cyl(1.1, 0.85, V(sx * 1.2, 9.4, 0), V(sx * 1.8, 5, 0.9), bk, b); cyl(0.85, 0.55, V(sx * 1.8, 5, 0.9), V(sx * 1.7, 1.1, 0), lg, b); ball(0.95, bk, sx * 1.8, 5, 1, b, [1, 1, 0.9]); ball(0.9, bk, sx * 1.7, 0.6, 0.6, b, [0.8, 0.6, 1.7]); });
      stick(K, new T.CylinderGeometry(2.7 * k, 1.5 * k, 6.4 * k, 12), bk, V(0, 8.8, 0), V(0, 15.2, 0), b).scale.z = 0.72;
      for (let i = 0; i < 3; i++) { box(0.4, 2.2, 0.3, wh, (i - 1) * 0.75, 11.8, 1.75, b); } // 앞의 흰 늑골 장식
      // 어깨 · 가슴의 검은 가시
      two(sx => { ball(1.7, bk, sx * 2.9, 14.9, 0, b, [1.1, 0.8, 1]); for (let i = 0; i < 4; i++) cone(0.62 - i * 0.06, V(sx * (2.6 - i * 0.1), 15.6 - i * 0.9, 0.5 - i * 0.35), V(sx * (6.4 - i * 0.7), 17.4 - i * 1.7, -0.6 - i * 0.3), bk, b); for (let i = 0; i < 2; i++) cone(0.5, V(sx * 1.4, 10 - i * 0.6, 1), V(sx * (3.4 - i * 0.6), 7.2 - i, 1.6), bk, b); });
      // 앞 천
      const ap = grp(K, 0, 9.6 * k, 1.6 * k, b), pg = new T.PlaneGeometry(3.2 * k, 9.6 * k, 6, 8), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const v = 0.5 - pp.getY(i) / (9.6 * k), x = pp.getX(i) / k; pp.setXYZ(i, x * (0.7 + v * 0.75) * k, -v * 9.4 * k, (0.5 + v * 1.8 + 0.25 * Math.sin(x * 4)) * k); } pg.computeVertexNormals(); add(pg, cl, 0, 0, 0, ap); if (!gh) for (let i = 0; i < 4; i++) cyl(0.1, 0.14, V((i - 1.5) * 0.55, -0.4, 0.75), V((i - 1.5) * 0.95, -9, 2.5), soft(0x7a5ad8), ap);
      // 머리: 검은 투구 · 가면 · 흰 머리채
      cyl(0.7, 0.65, V(0, 15, 0), V(0, 16.4, 0.2), bk, b); const hd = grp(K, 0, 17.6 * k, 0.4 * k, b); ball(1.55, bk, 0, 0.2, -0.2, hd, [0.95, 1.1, 1.05]); ball(1.12, face, 0, -0.1, 0.62, hd, [0.82, 1.1, 0.75]); two(sx => { K.noSh(ball(0.2, eyeM(0x1a1a28), sx * 0.42, 0.08, 1.34, hd)); cone(0.34, V(sx * 1.1, 0.9, 0), V(sx * 1.9, 2.4, -0.7), bk, hd); }); cone(0.5, V(0, 1, 0.3), V(0, 3.1, -0.5), bk, hd);
      const hr = grp(K, 0, 1.3 * k, -0.8 * k, hd); [-2, -1, 0, 1, 2].forEach(i => K.chain([V(i * 0.2, 0, 0), V(i * 0.7, 1.5 - Math.abs(i) * 0.3, -2.6), V(i * 1.3 + 0.5, 0.2, -5.6), V(i * 1.8 + 1.2, -2.6, -8.4)], (0.72 - Math.abs(i) * 0.08) * k, 0.12 * k, wh, hr)); K.chain([V(0, 1.4, 0), V(0.6, 3.2, 0.2), V(2, 3.8, 0.4)], 0.42 * k, 0.1 * k, wh, hr);
      // 팔 · 지팡이(왼쪽 아래 별 창끝 → 오른쪽 위 검은 갈퀴)
      const h0 = V(-3.4, 9.2, 3.4), h1 = V(4.4, 12.6, 3.2); [[-1, h0], [1, h1]].forEach(([sx, h]) => { const e = V(sx * 4.4, 11.4, 1), s = V(sx * 2.9, 14.8, 0); cyl(1.15, 0.95, s, e, arm, b); cyl(0.95, 0.7, e, h, arm, b); ball(0.9, bk, h[0] / k, h[1] / k, h[2] / k, b); });
      const u = (t => V(-3.4 + 7.8 * t, 9.2 + 3.4 * t, 3.4 - 0.2 * t)); cyl(0.32, 0.32, u(-0.7), u(1.7), gd, b); cone(0.7, u(-0.75), u(-1.35), wh, b, 4); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, c0 = u(-0.68); cone(0.34, c0, [c0[0] - Math.sin(a) * 0.9 * k, c0[1] + Math.cos(a) * 2 * k, c0[2] + Math.sin(a) * 2 * k], wh, b, 4); }
      [-1, 0, 1].forEach(i => { const p = u(1.7), q = u(2.05), e = u(2.45); K.chain([p, [q[0] - i * 0.6 * k, q[1] + i * 1.5 * k, q[2]], [e[0] - i * 0.2 * k, e[1] + i * 0.7 * k, e[2]]], 0.36 * k, 0.12 * k, bk, b); });
      const ws = two(sx => wing(sx, 1.6, 14.2, -1.6, 13.5, 0.34, cv, qf, b, 10));
      anims.push(t => { b.position.y = (0.8 + 0.4 * Math.sin(t * 1.3 + ph)) * k; ws.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.05 + 0.07 * Math.sin(t * 1.5 + ph)); w.rotation.y = (i ? 1 : -1) * 0.18; }); hr.rotation.y = 0.12 * Math.sin(t * 1.1 + ph); ap.rotation.x = 0.05 * Math.sin(t * 1.6 + ph); });
      K.beast(); return { top: 21.5 * k, ls: gh ? 4.8 : 6 }; }

    /* ── 입체마법진: 거울(세운 네모 판) · 구슬(고리 두른 구) / 방향마법진: 원기둥 + 도는 화살표 */
    if (nm === '입체마법진') { const c = colOf(0xb0a0d0), dk = soft(0x2a2436); if (/^거울/.test(fm)) { k = r / 6; const f = grp(K, 0, 0, 0); box(16, 12, 0.8, dk, 0, 7.4, -0.5, f); const p = K.noSh(box(14.4, 10.6, 0.5, lit(c, 0.7), 0, 7.4, 0.1, f)); [3.6, 2.2].forEach(q => { const o = K.noSh(add(new T.TorusGeometry(q * k, 0.18 * k, 5, 28), gl(0xffffff, 0.85), 0, 7.4 * k, 0.5 * k, f)); anims.push(t => { o.rotation.z = t * (q > 3 ? 0.8 : -1.2); }); }); two(sx => cone(0.8, V(sx * 8, 1.4, -0.5), V(sx * 8, 15, -0.5), dk, f, 4)); void p; return { top: 16 * k, ls: 4.4 }; }
      k = r / 6; const o = K.noSh(ball(4.2, lit(c, 0.75), 0, 8, 0)), h = K.noSh(ball(5.8, gl(c, 0.25), 0, 8, 0)), L = [0, 1, 2].map(i => { const q = K.noSh(add(new T.TorusGeometry(6.2 * k, 0.2 * k, 5, 34), gl(i ? c : 0xffffff, 0.9), 0, 8 * k, 0)); q.rotation.set(i * 1.05, i * 0.7, 0); return q; }); anims.push(t => { L.forEach((q, i) => { q.rotation.z = t * (0.8 + i * 0.4); q.rotation.y = i * 0.7 + t * 0.3; }); h.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + ph)); o.rotation.y = t; }); return { top: 15.5 * k, ls: 4.4 }; }
    if (nm === '방향마법진') { k = r / 7; const c = colOf(0x3a86f0), cw = fm === '시계', b = grp(K, 0, 0, 0), dk = soft(0x2a2c44); K.noSh(add(new T.CylinderGeometry(3.4 * k, 3.4 * k, 9 * k, 24, 1, true), gl(c, 0.45), 0, 6 * k, 0, b)); K.noSh(ball(2, lit(c, 0.9), 0, 6, 0, b)); [1.4, 10.6].forEach(y => add(new T.TorusGeometry(3.6 * k, 0.4 * k, 6, 26), dk, 0, y * k, 0, b).rotation.x = Math.PI / 2);
      // 바닥 화살표 고리: 위에서 볼 때 도는 방향
      const a0 = grp(K, 0, 13.4 * k, 0); [0, 1].forEach(j => { const st = j * Math.PI, ar = K.noSh(add(new T.TorusGeometry(6.4 * k, 0.75 * k, 6, 22, 2.1), lit(c, 0.95), 0, 0, 0, a0)); ar.rotation.set(-Math.PI / 2, 0, st); const e = cw ? st : st + 2.1, p = [Math.cos(e) * 6.4 * k, 0, -Math.sin(e) * 6.4 * k], d = cw ? 1 : -1, q = [p[0] + Math.sin(e) * d * 3.4 * k, 0, p[2] + Math.cos(e) * d * 3.4 * k]; K.noSh(cone(1.9, p, q, lit(c, 0.95), a0, 8)); }); anims.push(t => { a0.rotation.y = (cw ? -1 : 1) * t * 1.6; }); return { top: 17 * k, ls: 4.4 }; }

    /* ── 아테나: 창백한 여신 몸 · 검은 테두리 나비 날개 넷(푸른 보라 무늬 · 눈알 무늬) · 검보라 깃 팔날개 · 머리 위 검은 구슬과 후광 */
    if (nm === '아테나') { k = r / 8 * 1.45; const pale = soft(0xd8d4ec), bk = soft(0x1e1a2a), pur = soft(0x5a3a70), ft = soft(0x2a2038), hrM = soft(0xf0ecff), gd = soft(0xb8985a); const b = grp(K, 0, 0, 0);
      const wm = S(0x8a9ae0, { side: T.DoubleSide, flatShading: false, roughness: 0.35, emissive: 0x2a3a90, emissiveIntensity: 0.35, transparent: true, opacity: 0.93 }), wl = S(0xc8a0e8, { side: T.DoubleSide, flatShading: false, roughness: 0.35, emissive: 0x6a3a90, emissiveIntensity: 0.3, transparent: true, opacity: 0.93 }), eye1 = S(0x4060d0, { side: T.DoubleSide }), eye2 = S(0xe070b8, { side: T.DoubleSide }), grn = S(0x40b0a0, { side: T.DoubleSide });
      // 몸
      two(sx => { cyl(0.85, 0.65, V(sx * 0.9, 9.4, 0), V(sx * 1.2, 5.4, 0.8), pale, b); cyl(0.62, 0.3, V(sx * 1.2, 5.4, 0.8), V(sx * 1, 1.6, 0), bk, b); cone(0.32, V(sx * 1, 1.7, 0), V(sx * 1, 0.2, 0.7), bk, b); });
      stick(K, new T.CylinderGeometry(1.55 * k, 1.05 * k, 4.8 * k, 12), pale, V(0, 9, 0), V(0, 13.8, 0), b).scale.z = 0.72; ball(1.25, pale, 0, 9, 0, b, [1.1, 0.7, 0.8]); box(0.3, 3, 0.2, pur, 0, 11.4, 1.05, b);
      cyl(0.4, 0.36, V(0, 13.7, 0), V(0, 14.8, 0.1), pale, b); const hd = grp(K, 0, 15.7 * k, 0.2 * k, b); ball(1.05, pale, 0, 0, 0, hd, [0.85, 1.1, 0.95]); two(sx => { K.noSh(ball(0.17, eyeM(0x6a3ad0), sx * 0.36, 0.05, 0.92, hd)); K.chain([V(sx * 0.4, 0.9, 0), V(sx * 1.7, 1.3, -0.5), V(sx * 2.9, 0.4, -1.3)], 0.42 * k, 0.1 * k, hrM, hd); }); ball(1.12, hrM, 0, 0.35, -0.25, hd, [0.95, 0.95, 0.95]); K.chain([V(0, 0.2, -0.8), V(0, -2.5, -1.4), V(0, -5.5, -1.2)], 0.6 * k, 0.14 * k, hrM, hd);
      // 머리 위 구슬 + 후광
      const o0 = ball(0.95, S(0x1c1a30, { emissive: 0x3a2a90, emissiveIntensity: 0.6, roughness: 0.3 }), 0, 19.6, -0.6, b), h1 = K.noSh(add(new T.TorusGeometry(2.1 * k, 0.16 * k, 6, 30), gl(0x5a7af0, 0.95), 0, 19.6 * k, -0.6 * k, b)), h2 = K.noSh(add(new T.TorusGeometry(2.6 * k, 0.1 * k, 6, 30), gl(0xd090ff, 0.9), 0, 19.6 * k, -0.6 * k, b)); h1.rotation.x = 1.3; h2.rotation.x = 1.75;
      // 팔 + 깃 팔날개
      const arms = two(sx => { const a = grp(K, sx * 1.6 * k, 13.2 * k, 0, b); cyl(0.46, 0.4, V(0, 0, 0), V(sx * 2.6, -0.7, 0.6), pale, a); cyl(0.4, 0.3, V(sx * 2.6, -0.7, 0.6), V(sx * 4.8, 0.2, 1.8), bk, a); for (let i = 0; i < 3; i++) cone(0.16, V(sx * 4.8, 0.2, 1.8), V(sx * (5.9 - i * 0.2), 0.7 - i * 0.6, 2.4), bk, a);
        const w = grp(K, 0, -4 * k, -0.8 * k, a); K.chain([V(0, 0, 0), V(sx * 3.4, 0.7, -0.4), V(sx * 7.4, -0.8, -0.8), V(sx * 10.4, -4.2, -1)], 0.7 * k, 0.2 * k, pur, w); for (let i = 0; i < 8; i++) { const u = i / 7, x = sx * (1.4 + u * 8.6), y = 0.4 - u * u * 4; const f = stick(K, new T.ConeGeometry(0.42 * k, (3 + u * 3.2) * k, 4), i % 3 ? ft : gd, V(x + sx * 0.6, y - 2.4 - u * 3, -0.9), V(x, y, -0.7), w); f.rotateX(Math.PI); f.scale.z = 0.3; } return a; });
      // 나비 날개 넷
      const disc = (q, m, x, y, z, par) => { const o = add(new T.CircleGeometry(q * k, 22), m, x * k, y * k, z * k, par); o.castShadow = false; return o; };
      const wings = [];
      two(sx => { const up = grp(K, sx * 0.8 * k, 12.6 * k, -1.3 * k, b), lo = grp(K, sx * 0.8 * k, 10.4 * k, -1.3 * k, b);
        const U = [[0, 0], [2.4, 4.4], [6.4, 9.2], [11.2, 12.4], [14.2, 12.9], [13.8, 9.4], [11.6, 4.8], [8, 1], [3.6, -0.8]].map(p => [sx * p[0], p[1]]), L = [[0, 0], [3.4, -0.6], [7.2, -3.4], [9.2, -6.8], [8.4, -8.6], [5.6, -8], [2.4, -4.6]].map(p => [sx * p[0], p[1]]);
        plate(U, wm, up); plate(L, wl, lo); const rim = (pts, g) => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; cyl(0.24, 0.24, V(p[0], p[1], 0), V(q[0], q[1], 0), bk, g, 5); }); rim(U, up); rim(L, lo); cone(0.4, V(U[4][0], U[4][1], 0), V(sx * 17.4, 14.2, 0), bk, up); ball(0.5, bk, sx * 17.4, 14.2, 0, up); cone(0.36, V(L[3][0], L[3][1], 0), V(sx * 11.4, -9.4, 0), bk, lo); ball(0.45, bk, sx * 11.4, -9.4, 0, lo);
        [0.09, -0.09].forEach(z => { disc(2.1, eye1, sx * 8.2, 6.6, z, up); disc(1.35, eye2, sx * 8.2, 6.6, z * 2, up); disc(0.6, eye1, sx * 8.2, 6.6, z * 3, up); [[12.6, 10.6], [12.2, 8.2], [10.9, 5.8], [9.2, 3.6]].forEach(q => disc(0.5, grn, sx * q[0], q[1], z, up)); disc(1.4, eye2, sx * 5.8, -4.8, z, lo); disc(0.7, eye1, sx * 5.8, -4.8, z * 2, lo); });
        wings.push([up, sx, 1], [lo, sx, 0.7]); });
      anims.push(t => { b.position.y = (1.2 + 0.5 * Math.sin(t * 1.2 + ph)) * k; wings.forEach(([w, sx, a]) => { w.rotation.y = sx * (0.28 + a * 0.22 * Math.sin(t * 1.7 + ph)); }); arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.06 * Math.sin(t * 1.5 + ph); }); h1.rotation.z = t; h2.rotation.z = -t * 0.8; o0.rotation.y = t; });
      K.beast(); return { top: 24 * k, ls: 6 }; }

    /* ── 안트로포스 · 헤미테오스: 빛깔 옅은 사람 꼴 분신 · 작은 날개 */
    if (nm === '안트로포스' || nm === '헤미테오스') { const he = nm === '헤미테오스'; k = r / 6 * 1.05; const c = colOf(he ? 0x9a8ac0 : 0x7a86a8), m = soft(c, { roughness: 0.4, metalness: 0.2 }), dk = soft(0x2c2a3e), li = soft(0xe6e4f4), gw = lit(he ? 0xb070ff : 0x90b8ff, 0.8), b = grp(K, 0, 0, 0);
      two(sx => { cyl(0.8, 0.6, V(sx * 0.9, 7.6, 0), V(sx * 1.1, 4.2, 0.5), m, b); cyl(0.6, 0.35, V(sx * 1.1, 4.2, 0.5), V(sx * 1, 0.8, 0), dk, b); ball(0.6, dk, sx, 0.5, 0.4, b, [0.8, 0.6, 1.5]); cyl(0.55, 0.45, V(sx * 1.9, 11.6, 0), V(sx * 2.8, 8.8, 0.6), m, b); cyl(0.45, 0.35, V(sx * 2.8, 8.8, 0.6), V(sx * 2, 7.4, 2.4), dk, b); ball(0.85, li, sx * 1.9, 11.8, 0, b); });
      cyl(1.1, 1.8, V(0, 7.4, 0), V(0, 12, 0), m, b); K.noSh(ball(0.7, gw, 0, 10.4, 1.35, b)); ball(1.15, li, 0, 13.8, 0.1, b, [0.85, 1.1, 0.95]); cone(0.8, V(0, 14.4, -0.2), V(0, 17, -1.2), dk, b); two(sx => K.noSh(ball(0.18, eyeM(he ? 0x8030ff : 0x3060ff), sx * 0.38, 13.8, 1.05, b)));
      const ws = two(sx => wing(sx, 0.9, 11.4, -1, he ? 8.4 : 6.2, 0.4, li, he ? dk : m, b, 6)); anims.push(t => { b.position.y = (0.9 + 0.35 * Math.sin(t * 1.7 + ph)) * k; ws.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.2 + 0.18 * Math.sin(t * 2.2 + ph)); }); }); K.beast(); return { top: 18 * k, ls: 4.6 }; }

    /* ── 초사슬: 뭉치(엉킨 사슬 고리) · 물체 넷(초록 구슬 · 파란 고리 · 주황 가시 · 보라 별) · 날개 고리 */
    if (nm === '사슬 뭉치') { k = r / 6 * 1.5; const m = soft(0x5aa8e8, { metalness: 0.6, roughness: 0.3, emissive: 0x1a4a90, emissiveIntensity: 0.5 }), b = grp(K, 0, 12.5 * k, 0); for (let i = 0; i < 9; i++) { const q = add(new T.TorusGeometry((2.4 + (i % 3) * 0.6) * k, 0.42 * k, 6, 16), m, 0, 0, 0, b); q.rotation.set(i * 0.7, i * 1.1, i * 0.4); q.position.set(Math.sin(i * 2.1) * 0.9 * k, Math.cos(i * 1.7) * 0.9 * k, Math.sin(i * 1.3) * 0.9 * k); } K.noSh(ball(1.5, lit(0xa0e0ff, 0.9), 0, 0, 0, b)); anims.push(t => { b.rotation.y = t * 0.6; b.rotation.x = t * 0.3; }); return { top: 17 * k, ls: 4.4 }; }
    if (nm === '사슬 물체') { k = r / 5 * 1.35; const c = colOf(0x3fa86a), b = grp(K, 0, 6 * k, 0), m = lit(c, 0.8); if (fm === '고리') { const q = add(new T.TorusGeometry(3.4 * k, 1.1 * k, 10, 28), m, 0, 0, 0, b); q.rotation.x = 1.2; } else if (fm === '방사') { ball(2.2, m, 0, 0, 0, b); for (let i = 0; i < 14; i++) { const u = Math.acos(1 - 2 * (i + 0.5) / 14), v = i * 2.4, d = [Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)]; cone(0.7, V(d[0] * 1.8, d[1] * 1.8, d[2] * 1.8), V(d[0] * 4.6, d[1] * 4.6, d[2] * 4.6), m, b, 5); } } else if (fm === '분출') { [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(d => cyl(0.7, 0.7, V(d[0] * -3.8, d[1] * -3.8, d[2] * -3.8), V(d[0] * 3.8, d[1] * 3.8, d[2] * 3.8), m, b)); [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach(d => [-1, 1].forEach(e => ball(1.15, m, d[0] * 3.8 * e, d[1] * 3.8 * e, d[2] * 3.8 * e, b))); } else ball(3.4, m, 0, 0, 0, b); K.noSh(ball(4.8, gl(c, 0.2), 0, 0, 0, b)); anims.push(t => { b.rotation.y = t * 1.1; b.position.y = (6 + 0.4 * Math.sin(t * 2 + ph)) * k; }); return { top: 12 * k, ls: 4.2 }; }
    if (nm === '날개 고리') { k = r / 3; const y = { 위: 32, 가운데: 22, 아래: 12 }[fm] || 14, c = colOf(0xf0c860), a = K.noSh(add(new T.TorusGeometry(3.2 * k, 0.6 * k, 8, 28), lit(c, 0.95), 0, y, 0)), q = K.noSh(ball(1.2, lit(0xffffff, 0.95), 0, y / k, 0)); anims.push(t => { a.scale.setScalar(1 + 0.1 * Math.sin(t * 5 + ph)); q.scale.setScalar(1 + 0.2 * Math.sin(t * 5 + ph)); }); return { top: y + 4 * k, ls: 3.6 }; }

    /* ── 팔라스 아테나: 비늘 덮인 검은 아치 몸 속의 창백한 여인 · 흰 뿔 관 · 양옆으로 말려 올라간 보라 가시 촉수와 구리빛 뿔 · 갈래 손 */
    if (nm === '팔라스 아테나') { k = r / 16; const bk = soft(0x262028), sc = soft(0x7a3a4a), pk = soft(0xb86a80), pale = soft(0xe2e0ee), wh = soft(0xf4f2ea), cu = soft(0xa8683c), pu = soft(0x6a4ae0), gd = soft(0xc8b060), rb = S(0x8aa8e0, { side: T.DoubleSide, flatShading: false, roughness: 0.4, transparent: true, opacity: 0.9 }); const b = grp(K, 0, 0, 0);
      const arch = u => { const a = Math.PI * u; return [Math.cos(a) * 15, Math.sin(a) * 34, -5]; };
      for (let L = 0; L < 3; L++) { const pts = []; for (let i = 0; i <= 12; i++) { const p = arch(i / 12); pts.push(V(p[0] * (1 + L * 0.16), p[1] * (1 + L * 0.05), p[2] - L * 2.2)); } for (let i = 0; i < 12; i++) stick(K, new T.CylinderGeometry((3.4 - L * 0.5) * k, (3.4 - L * 0.5) * k, D(pts[i], pts[i + 1]) * 1.12, 9), L % 2 ? sc : bk, pts[i], pts[i + 1], b); }
      for (let i = 1; i < 24; i++) { const p = arch(i / 24); ball(1.25, i % 2 ? sc : pk, p[0], p[1], -1.6, b, [1, 1.2, 0.5]); }
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.2 + i * 0.1), p = [Math.cos(a) * 16, Math.sin(a) * 36, -6]; K.chain([V(...p), V(p[0] * 1.15, p[1] + 3.6, -6), V(p[0] * 1.15 + (i - 3) * 1.1, p[1] + 7.4, -5)], 1 * k, 0.24 * k, wh, b); } // 흰 뿔 관
      const ha = grp(K, 0, 33 * k, -11 * k, b); for (let i = 0; i < 11; i++) { const a = Math.PI * i / 10; K.noSh(stick(K, new T.ConeGeometry(0.7 * k, 9 * k, 4), gl(0xe8dca0, 0.8), V(Math.cos(a) * 18, Math.sin(a) * 16, 0), V(Math.cos(a) * 27, Math.sin(a) * 24, 0), ha)); }
      // 여인
      stick(K, new T.CylinderGeometry(2.4 * k, 3.1 * k, 11 * k, 12), pale, V(0, 7, 0), V(0, 18, 0), b).scale.z = 0.7; const sk = add(new T.ConeGeometry(6.4 * k, 11 * k, 16, 1, true), rb, 0, 5.4 * k, -0.4 * k, b); void sk;
      const hd = grp(K, 0, 20.6 * k, 0.6 * k, b); ball(1.8, pale, 0, 0, 0, hd, [0.85, 1.1, 0.95]); ball(1.95, wh, 0, 0.6, -0.5, hd); two(sx => { K.noSh(ball(0.26, eyeM(0x6030c0), sx * 0.6, 0.1, 1.6, hd)); K.chain([V(sx * 1.2, 0.8, 0), V(sx * 3, -1.6, 0), V(sx * 3.4, -6, 0.4)], 0.8 * k, 0.2 * k, wh, hd); });
      K.noSh(ball(1.4, lit(0x9a5aff, 0.95), 0, 27.6, 0, b));
      const arms = two(sx => { const a = grp(K, sx * 2.8 * k, 16.6 * k, 0.4 * k, b); cyl(1, 0.9, V(0, 0, 0), V(sx * 4.6, -3, 2.4), pale, a); cyl(0.95, 1.2, V(sx * 4.6, -3, 2.4), V(sx * 5.4, -9, 4.6), bk, a); for (let i = 0; i < 4; i++) cone(0.6, V(sx * (4.6 + i * 0.6), -8.8, 4.8), V(sx * (3.4 + i * 1.3), -14.2, 5.6), wh, a); return a; });
      // 양옆 촉수
      const tn = two(sx => { const g2 = grp(K, sx * 15 * k, 2 * k, -2 * k, b), pts = [[0, 2, 0], [8, 0.5, 2], [16, 2, 2.4], [21.5, 8, 1.6], [22.5, 16, 0]].map(p => V(sx * p[0], p[1], p[2])); K.chain(pts, 3.4 * k, 1.9 * k, bk, g2); [[4, 2.6], [8.5, 2], [13, 2.4], [17.6, 5], [20.6, 9], [21.8, 13.6]].forEach(([x, y], i) => { ball(0.9, gd, sx * x, y - 0.6, 4.4 - i * 0.25, g2, [1, 1, 0.5]); for (let j = 0; j < 2; j++) cone(0.62, V(sx * (x + j * 1.4), y + 1.4, 1.6), V(sx * (x - 2.6 + j * 1.4), y + 6.2, 2.6), pu, g2); }); K.chain([V(sx * 9, 8, -3), V(sx * 6, 18, -3), V(sx * 9.4, 26, -3), V(sx * 13.6, 31, -2.4)], 2.4 * k, 0.4 * k, cu, g2); return g2; });
      anims.push(t => { arms.forEach((a, i) => { a.rotation.x = 0.06 * Math.sin(t * 1.2 + i + ph); }); tn.forEach((g2, i) => { g2.rotation.z = (i ? 1 : -1) * 0.03 * Math.sin(t * 0.9 + ph); }); hd.rotation.x = 0.05 * Math.sin(t * 1.1 + ph); });
      K.beast(); return { top: 47 * k, ls: 8 }; }

    /* ── 원소 이데아: 불 = 빨간 삼각뿔 · 물 = 파란 이십면체 · 땅 = 노란 정육면체 / 금기 인자: 검은 점액 */
    if (/^(불|물|땅)의 개념$/.test(nm)) { k = r / 5 * 1.35; const T0 = { 불: [0xe84a3a, new T.ConeGeometry(4.4 * k, 6.4 * k, 4)], 물: [0x3a86f0, new T.IcosahedronGeometry(4 * k, 0)], 땅: [0xe8b830, new T.BoxGeometry(5.6 * k, 5.6 * k, 5.6 * k)] }[nm[0]], o = add(T0[1], lit(T0[0], 0.85), 0, 6.6 * k, 0), w = K.noSh(new T.LineSegments(new T.EdgesGeometry(T0[1]), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }))); o.add(w); anims.push(t => { o.rotation.y = t * 0.8 + ph; o.position.y = (6.6 + 0.5 * Math.sin(t * 1.8 + ph)) * k; }); return { top: 12.5 * k, ls: 4 }; }
    if (nm === '금기 인자') { k = r / 5; const m = soft(0x1c1426, { roughness: 0.2, metalness: 0.3 }), b = grp(K, 0, 0, 0), h = ball(4, m, 0, 2.6, 0, b, [1.1, 0.8, 1.1]); [0, 1, 2, 3, 4].forEach(i => ball(1.6, m, Math.cos(i * 1.26) * 3.8, 1, Math.sin(i * 1.26) * 3.8, b, [1, 0.6, 1])); two(sx => K.noSh(ball(0.6, lit(0xc050ff, 0.95), sx * 1.3, 3.8, 3.2, b))); anims.push(t => { h.scale.set(1.1 + 0.08 * Math.sin(t * 3 + ph), 0.8 - 0.08 * Math.sin(t * 3 + ph), 1.1 + 0.08 * Math.sin(t * 3 + ph)); }); return { top: 8 * k, ls: 4 }; }

    return 0;
  });
})();
