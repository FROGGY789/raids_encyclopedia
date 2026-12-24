/* models3d-dt-ar12.js — 아르카디아 선수권: 라이트헤비급 1 · 2 모형
 *   블랙 캣 · 카피 캣 · 그림자 영혼 / 허니 B. 러블리 · 러블리 꿀벌 · 러블리 하트 · 독 덩어리
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(형태는 이름:형태)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function dtAr12(K, n) {
    if (!/^(블랙 캣|카피 캣|그림자 영혼|허니 B. 러블리|러블리 꿀벌|러블리 하트|독 덩어리)(:|$)/.test(n)) return 0;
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

    /* ── 블랙 캣: 분홍 머리와 귀 · 흰 털 깃 · 붉은 몸옷 · 잿빛 털 팔과 큰 손 · 털 장화 · 흰 꼬리 / 카피 캣 = 보랏빛 · 그림자 영혼 = 어두운 그림자 */
    if (nm === '블랙 캣' || nm === '카피 캣' || nm === '그림자 영혼') { const cp = nm === '카피 캣', sh = nm === '그림자 영혼', main = !cp && !sh; k = r / 8 * (main ? 1.95 : 2.05);
      const gm = (c, e, o) => S(c, { flatShading: false, roughness: 0.6, transparent: true, opacity: o, emissive: e, emissiveIntensity: 0.55 });
      const skin = main ? soft(0x3e4352) : cp ? gm(0x5a50a8, 0x3a2a90, 0.86) : gm(0x2a1c34, 0x5a1a50, 0.82), fur = main ? soft(0x5c5e6a) : cp ? gm(0x7a70d0, 0x4a3ab0, 0.86) : gm(0x38243e, 0x6a2058, 0.82), red = main ? soft(0xb02048) : cp ? gm(0x8a5ae0, 0x5a30c0, 0.88) : gm(0x6a1c4c, 0xa03070, 0.84);
      const wh = main ? soft(0xf4f4f8, { roughness: 0.9 }) : cp ? gm(0xd8d0ff, 0x7a6ae0, 0.88) : gm(0x8a5a86, 0xa04a90, 0.8), hrM = main ? soft(0xf0a0c8) : cp ? gm(0xc0b0ff, 0x6a5ae0, 0.9) : gm(0xb04a8a, 0xc04090, 0.86), dkB = main ? soft(0x2c2e38) : skin, blu = main ? soft(0xbfe4f4) : wh, eye = main ? 0x60d8d0 : cp ? 0xc0a0ff : 0xff70c0;
      const b = grp(K, 0, 0, 0);
      // 다리 + 털 장화
      two(sx => { cyl(1.0, 0.8, V(sx * 0.95, 7.4, 0), V(sx * 1.3, 4.3, 0.5), sx < 0 ? fur : red, b); cyl(0.78, 0.6, V(sx * 1.3, 4.3, 0.5), V(sx * 1.35, 2.6, 0), sx < 0 ? fur : red, b); for (let i = 0; i < 7; i++) { const a = i * 0.9; ball(0.42, wh, sx * 1.35 + Math.cos(a) * 0.72, 2.9, Math.sin(a) * 0.72, b); } cyl(0.72, 0.62, V(sx * 1.35, 2.7, 0), V(sx * 1.35, 0.5, 0), dkB, b); ball(0.72, dkB, sx * 1.35, 0.45, 0.5, b, [0.9, 0.6, 1.5]); });
      // 몸
      stick(K, new T.CylinderGeometry(1.5 * k, 1.15 * k, 3.4 * k, 12), red, V(0, 7.4, 0), V(0, 10.8, 0), b).scale.z = 0.74; ball(1.3, red, 0, 7.4, 0, b, [1.1, 0.75, 0.85]); two(sx => ball(0.62, red, sx * 0.62, 10.1, 0.95, b));
      // 털 깃
      const fc = grp(K, 0, 11.4 * k, -0.1 * k, b); for (let i = 0; i < 15; i++) { const a = i / 15 * Math.PI * 2, q = 2.15 + (i % 2) * 0.25; ball(0.92, wh, Math.cos(a) * q, (i % 3) * 0.22 - 0.1, Math.sin(a) * q * 0.72, fc, [1, 0.85, 1]); cone(0.34, V(Math.cos(a) * (q + 0.3), 0, Math.sin(a) * (q * 0.72 + 0.3)), V(Math.cos(a) * (q + 1.5), -0.65, Math.sin(a) * (q * 0.72 + 1.3)), wh, fc, 5); }
      // 머리 + 귀 + 뻗친 머리카락
      const hd = grp(K, 0, 13.5 * k, 0.35 * k, b); ball(1.08, skin, 0, 0, 0, hd, [0.86, 1.08, 0.95]); two(sx => { K.noSh(ball(0.17, eyeM(eye), sx * 0.38, 0.08, 0.96, hd)); cone(0.52, V(sx * 0.72, 0.75, -0.1), V(sx * 1.12, 2.15, -0.1), hrM, hd, 4); cone(0.28, V(sx * 0.72, 0.85, 0.12), V(sx * 1.06, 1.85, 0.12), red, hd, 4); }); ball(1.2, hrM, 0, 0.38, -0.3, hd, [0.95, 0.86, 0.98]);
      for (let i = 0; i < 9; i++) { const a = -1.7 + i * 0.42; cone(0.36, V(Math.sin(a) * 0.7, 0.75, 0.3 - Math.abs(a) * 0.35), V(Math.sin(a) * 1.55, 0.55 + 0.75 * Math.cos(a), 0.75 - Math.abs(a) * 0.85), hrM, hd, 5); }
      // 팔: 잿빛 털 팔뚝 · 큰 손 · 분홍 손톱
      const arms = two(sx => { const a = grp(K, sx * 2 * k, 10.9 * k, 0.1 * k, b); cyl(0.78, 0.72, V(0, 0, 0), V(sx * 1.7, -2.2, 0.2), fur, a); ball(0.86, fur, sx * 0.7, -0.9, 0.1, a); cyl(0.8, 1.05, V(sx * 1.7, -2.2, 0.2), V(sx * 2.1, -4.7, 1.7), fur, a); ball(1.35, fur, sx * 2.15, -5.1, 2, a, [1, 0.95, 1.1]); for (let i = 0; i < 4; i++) { const x = sx * 2.15 + (i - 1.5) * 0.62; ball(0.46, dkB, x, -5.5, 3, a); cone(0.22, V(x, -5.5, 3.3), V(x, -6.2, 4.7), lit(main ? 0xff4a90 : eye, 0.9), a, 5); } for (let i = 0; i < 5; i++) { const t = i * 1.26; ball(0.36, wh, sx * 1.75 + Math.cos(t) * 0.72, -2.4, 0.3 + Math.sin(t) * 0.72, a); } return a; });
      // 허리띠 끈 · 꼬리
      two(sx => K.chain([V(sx * 0.8, 7.9, -1), V(sx * 1.8, 6, -1.9), V(sx * 1.6, 3.6, -2.3)], 0.36 * k, 0.12 * k, blu, b)); const tl = grp(K, 0, 7.2 * k, -0.9 * k, b); K.chain([V(0, 0, 0), V(-1.4, -1.8, -1.8), V(-3.8, -2.5, -2.4), V(-5.6, -1.1, -2.2), V(-6.2, 1.2, -1.8)], 0.46 * k, 0.24 * k, wh, tl);
      anims.push(t => { b.position.y = Math.abs(Math.sin(t * 2.2 + ph)) * 0.18 * k; arms.forEach((a, i) => { a.rotation.x = 0.1 * Math.sin(t * 2.2 + ph + i * 1.6); a.rotation.z = (i ? 1 : -1) * (0.06 + 0.05 * Math.sin(t * 2.2 + ph)); }); hd.rotation.y = 0.12 * Math.sin(t * 0.9 + ph); tl.rotation.y = 0.3 * Math.sin(t * 1.5 + ph); tl.rotation.z = 0.12 * Math.sin(t * 1.9 + ph); });
      if (main) K.beast(); return { top: 17 * k, ls: main ? 5.4 : 4.6 }; }

    /* ── 허니 B. 러블리: 노란 앞치마 원피스 · 금발 양갈래와 검은 리본 · 맑은 꿀벌 날개 넷 · 독침 꼬리가 달린 흰 천 · 긴 독침 창 · 줄무늬 다리 */
    if (nm === '허니 B. 러블리') { k = r / 8 * 1.95; const skin = soft(0xb98360), ye = soft(0xf0b428), bk = soft(0x1e1a1c), wh = soft(0xf8f6f2), gd = soft(0xf4d890), pk = lit(0xff5a9a, 0.8), wm = S(0xf2c878, { side: T.DoubleSide, flatShading: false, transparent: true, opacity: 0.62, roughness: 0.2, emissive: 0xb07820, emissiveIntensity: 0.25 }); const b = grp(K, 0, 0, 0);
      // 줄무늬 다리(발끝이 뾰족함)
      two(sx => { const n = 7; for (let i = 0; i < n; i++) { const y = (q) => 7.2 - q * 5.4 / n; cyl(0.62 - i * 0.045, 0.6 - i * 0.05, V(sx * 0.72, y(i), 0), V(sx * 0.7, y(i + 1), 0), i % 2 ? ye : bk, b); } cone(0.34, V(sx * 0.7, 1.9, 0), V(sx * 0.66, 0.1, 0.35), bk, b); cone(0.2, V(sx * 0.9, 3.2, -0.2), V(sx * 1.6, 3.9, -0.9), bk, b, 5); });
      // 치마 층 + 앞치마 + 몸
      const sk = (y, r0, r1, h, m) => stick(K, new T.CylinderGeometry(r0 * k, r1 * k, h * k, 20, 1), m, V(0, y, 0), V(0, y + h, 0), b); sk(6.2, 1.6, 3.5, 1.5, bk); sk(6.7, 1.3, 3.1, 1.6, ye); sk(7.4, 1.1, 2.4, 1.1, wh); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ball(0.5, bk, Math.cos(a) * 3.3, 6.2, Math.sin(a) * 3.3, b, [1, 0.7, 1]); }
      stick(K, new T.CylinderGeometry(1.3 * k, 0.85 * k, 2.9 * k, 12), ye, V(0, 8.4, 0), V(0, 11.3, 0), b).scale.z = 0.78; box(1.1, 2.1, 0.2, wh, 0, 9.9, 1, b); two(sx => cone(0.3, V(0, 11.2, 1.1), V(sx * 1.05, 11.4, 1.15), bk, b, 4)); ball(0.2, pk, 0, 11.2, 1.25, b);
      // 머리: 금발 앞머리 · 양갈래 · 검은 리본 · 분홍 머리띠
      const hd = grp(K, 0, 13 * k, 0.15 * k, b); ball(1.02, skin, 0, 0, 0, hd, [0.86, 1.05, 0.95]); ball(1.16, gd, 0, 0.28, -0.22, hd, [0.98, 1, 0.98]); box(1.5, 0.62, 0.3, gd, 0, 0.55, 0.92, hd); two(sx => { K.noSh(ball(0.16, eyeM(0xe0407a), sx * 0.36, 0.02, 0.95, hd)); K.chain([V(sx * 1, 0.3, -0.1), V(sx * 1.5, -0.6, 0), V(sx * 1.45, -2, 0.1)], 0.55 * k, 0.3 * k, gd, hd); ball(0.5, bk, sx * 1.15, 0.95, -0.1, hd, [1, 0.6, 0.5]); K.chain([V(sx * 0.4, 1.1, 0), V(sx * 0.9, 2.3, 0.4), V(sx * 1.5, 3, 0.9)], 0.13 * k, 0.1 * k, bk, hd); ball(0.34, ye, sx * 1.5, 3.05, 0.95, hd); }); ball(0.3, pk, 0, 1.22, 0.45, hd, [2.2, 0.7, 0.8]);
      // 팔: 부푼 노란 소매 → 흰 소매 → 오른손 독침 창
      const arms = two(sx => { const a = grp(K, sx * 1.35 * k, 11 * k, 0, b); ball(0.85, ye, sx * 0.35, -0.1, 0, a); cyl(0.42, 0.5, V(sx * 0.5, -0.4, 0), V(sx * 1.6, -2.3, 0.6), wh, a); cyl(0.5, 0.78, V(sx * 1.6, -2.3, 0.6), V(sx * 2.3, -3.8, 1.4), wh, a); ball(0.36, skin, sx * 2.4, -4.05, 1.5, a); if (sx < 0) { const L = [V(-0.6, -3.2, 0.4), V(-6.2, -5, 3.8)]; cyl(0.2, 0.2, L[0], L[1], bk, a); cone(0.62, V(-5.4, -4.75, 3.3), V(-10, -6.2, 6), ye, a, 6); cone(0.66, V(-5.8, -4.9, 3.5), V(-6.8, -3.4, 3.4), bk, a, 5); cone(0.5, V(-5.8, -4.9, 3.5), V(-6.6, -6.4, 3.8), bk, a, 5); } return a; });
      // 흰 천 + 줄무늬 리본 + 독침
      const cl = two(sx => { const g2 = grp(K, sx * 0.9 * k, 9.4 * k, -1.2 * k, b); K.chain([V(0, 0, 0), V(sx * 3, -0.9, -0.6), V(sx * 5.2, 1.4, -0.4), V(sx * 6.6, 3.4, 0), V(sx * 7.8, 2.3, 0.2), V(sx * 8, 0.6, 0.2)], 0.62 * k, 0.9 * k, wh, g2); [-1, 1].forEach(q => cone(0.8, V(sx * 8 + q * 0.1, 0.1, 0.4), V(sx * 8 + q * 1.8, 0.1 + 0.3, 0.6), q > 0 ? ye : bk, g2, 4)); for (let i = 0; i < 4; i++) ball(0.72 - i * 0.08, i % 2 ? ye : bk, sx * (8 + i * 0.12), -0.4 - i * 0.95, 0.2, g2); cone(0.6, V(sx * 8.4, -3.6, 0.2), V(sx * 8.1, -7, 0.4), bk, g2, 6); cone(0.26, V(sx * 8.4, -4.4, 0.2), V(sx * 9.4, -3.6, 0.2), bk, g2, 5); return g2; });
      // 꿀벌 날개 넷
      const ws = []; two(sx => { const up = grp(K, sx * 0.5 * k, 11.2 * k, -1.1 * k, b), lo = grp(K, sx * 0.5 * k, 10.4 * k, -1.1 * k, b); const U = [[0, 0], [2.6, 2.6], [6, 5.6], [9, 7], [9.8, 6.2], [8.8, 4], [5.6, 1.4], [2, -0.1]].map(p => [sx * p[0], p[1]]), L2 = [[0, 0], [3, 1.1], [6.4, 1.6], [7.6, 0.8], [6.6, -0.6], [3, -0.9]].map(p => [sx * p[0], p[1]]); plate(U, wm, up); plate(L2, wm, lo); const rim = (pts, g) => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; cyl(0.09, 0.09, V(p[0], p[1], 0), V(q[0], q[1], 0), bk, g, 5); }); rim(U, up); rim(L2, lo); [[2, 5], [3, 4], [1, 6]].forEach(([i, j]) => cyl(0.05, 0.05, V(U[i][0], U[i][1], 0), V(U[j][0], U[j][1], 0), bk, up, 4)); ws.push([up, sx], [lo, sx]); });
      anims.push(t => { b.position.y = (0.9 + 0.4 * Math.sin(t * 1.6 + ph)) * k; ws.forEach(([w, sx], i) => { w.rotation.y = sx * (0.2 + 0.24 * Math.sin(t * 9 + i)); }); arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.07 * Math.sin(t * 1.6 + ph); }); cl.forEach((g2, i) => { g2.rotation.z = (i ? 1 : -1) * 0.06 * Math.sin(t * 1.3 + ph); }); hd.rotation.z = 0.06 * Math.sin(t * 1.6 + ph); });
      K.beast(); return { top: 17.5 * k, ls: 5.4 }; }

    /* ── 러블리 꿀벌: 동그란 큰 눈의 응원 꿀벌 */
    if (nm === '러블리 꿀벌') { k = r / 6 * 1.5; const ye = soft(0xf4bc30), bk = soft(0x2a2420), wh = soft(0xffffff), wm = gl(0xfff0c8, 0.7), b = grp(K, 0, 9 * k, 0); [0, 1, 2, 3].forEach(i => ball(3 - i * 0.45, i % 2 ? bk : ye, 0, 0, -i * 1.3, b)); cone(0.6, V(0, -0.2, -5), V(0, -0.8, -7.6), bk, b); two(sx => { ball(1.15, wh, sx * 1.15, 0.7, 2.3, b); K.noSh(ball(0.5, soft(0x20181c), sx * 1.1, 0.7, 3.3, b)); K.chain([V(sx * 0.8, 2.4, 0.8), V(sx * 1.4, 4.2, 1.2)], 0.2 * k, 0.16 * k, bk, b); ball(0.5, ye, sx * 1.45, 4.5, 1.25, b); });
      const ws = two(sx => { const w = grp(K, sx * 1.2 * k, 2.3 * k, -1 * k, b), q = K.noSh(ball(2.1, wm, sx * 2.1, 1.2, 0, w, [1.2, 0.75, 0.12])); void q; return w; }); anims.push(t => { ws.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.5 * Math.sin(t * 34); }); b.position.y = (9 + 0.6 * Math.sin(t * 3 + ph)) * k; }); return { top: 15.5 * k, ls: 4 }; }

    /* ── 러블리 하트: 떠다니는 분홍 하트 */
    if (nm === '러블리 하트') { k = r / 5 * 1.3; const s = new T.Shape(); s.moveTo(0, -3.6 * k); s.bezierCurveTo(-5.6 * k, 0.4 * k, -4 * k, 4.6 * k, 0, 2.2 * k); s.bezierCurveTo(4 * k, 4.6 * k, 5.6 * k, 0.4 * k, 0, -3.6 * k); const c = colOf(0xff5a9a), m = lit(c, 0.85), g2 = new T.ExtrudeGeometry(s, { depth: 1.5 * k, bevelEnabled: true, bevelSize: 0.5 * k, bevelThickness: 0.5 * k, bevelSegments: 2, curveSegments: 10 }); g2.translate(0, 0, -0.75 * k); const o = add(g2, m, 0, 7.4 * k, 0), h = K.noSh(ball(4.8, gl(c, 0.16), 0, 7.4, 0)); anims.push(t => { o.rotation.y = t * 1.2 + ph; const q = 1 + 0.07 * Math.sin(t * 5 + ph); o.scale.setScalar(q); h.scale.setScalar(q); o.position.y = (7.4 + 0.4 * Math.sin(t * 2 + ph)) * k; }); return { top: 13 * k, ls: 3.8 }; }

    /* ── 독 덩어리: 바닥에서 부글거리는 보랏빛 독 */
    if (nm === '독 덩어리') { k = r / 5; const c = colOf(0x9a4ad0), m = soft(c, { roughness: 0.15, transparent: true, opacity: 0.92, emissive: 0x4a1a80, emissiveIntensity: 0.5 }), b = grp(K, 0, 0, 0), h = ball(3.4, m, 0, 2.4, 0, b, [1.15, 0.85, 1.15]); [0, 1, 2, 3, 4].forEach(i => ball(1.3, m, Math.cos(i * 1.26) * 3.4, 0.8, Math.sin(i * 1.26) * 3.4, b, [1, 0.6, 1])); const bb = [0, 1, 2].map(i => K.noSh(ball(0.55, gl(0xe0a0ff, 0.8), Math.cos(i * 2.1) * 1.7, 4, Math.sin(i * 2.1) * 1.7, b))); anims.push(t => { h.scale.set(1.15 + 0.06 * Math.sin(t * 3 + ph), 0.85 - 0.06 * Math.sin(t * 3 + ph), 1.15 + 0.06 * Math.sin(t * 3 + ph)); bb.forEach((q, i) => { const u = (t * 0.6 + i * 0.33) % 1; q.position.y = (4 + u * 4) * k; q.material.opacity = 0.8 * (1 - u); }); }); return { top: 8.5 * k, ls: 3.8 }; }

    return 0;
  });
})();
