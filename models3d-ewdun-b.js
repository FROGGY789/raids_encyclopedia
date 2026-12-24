/* models3d-ewdun-b.js — 효월 4인 던전(아이티온 별현미경 · 잔해별 · 스마일턴 · 스티그마-4 · 알자달 해저 유적) 보스 · 물건 모형
 * models3d.js 의 JamMD.raid(f) 로 등록 (models3d-raid.js 와 같은 방식) · f(K, 이름) → { top, ls } 또는 0
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z · 실루엣만 닮게 단순하게 */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const cyl = (K, r0, r1, a, b, m, par) => stick(K, new K.T.CylinderGeometry(r1, r0, D(a, b), 9), m, a, b, par);
  const cone = (K, r, a, b, m, par) => stick(K, new K.T.ConeGeometry(r, D(a, b), 7), m, a, b, par);
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };
  const tor = (K, R, t, m, x, y, z, par, rx) => { const o = K.add(new K.T.TorusGeometry(R, t, 8, 36), m, x, y, z, par); o.rotation.x = rx == null ? Math.PI / 2 : rx; return o; };
  const sph = (K, R, m, x, y, z, par, s) => { const o = K.add(new K.T.SphereGeometry(R, 18, 12), m, x, y, z, par); if (s) o.scale.set(...s); return o; };
  const box = (K, w, h, d, m, x, y, z, par) => K.add(new K.T.BoxGeometry(w, h, d), m, x, y, z, par);

  // ═════════ 아이티온 별현미경 ═════════
  window.JamMD.raid(function aitiascope(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, k = r / 10, V = (x, y, z) => [x * k, y * k, z * k];
    if (/^애집의 리위아/.test(n)) {
      const m = S(0x8fb6d8, { metalness: 0.25, roughness: 0.4 }), d = S(0x5a7a9a, { roughness: 0.5 }), hr = S(0xbfdcf0, { emissive: 0x4a80b0, emissiveIntensity: 0.35 }), pk = glowM(0xff70b0, 0.8);
      const b = grp(K, 0, 0, 0); sph(K, 4 * k, m, 0, 11 * k, 0, b, [1, 1.35, 0.8]); sph(K, 3 * k, d, 0, 6.4 * k, 0, b, [1.1, 0.7, 0.9]); sph(K, 2.3 * k, m, 0, 17.4 * k, 0.8 * k, b, [1, 1.1, 1]);
      [-1, 1].forEach(s => { cyl(K, 1.7 * k, 1 * k, V(s * 2, 6, 0), V(s * 3.2, 0.4, 1.4), d, b); K.noSh(sph(K, 0.45 * k, eyeM(0xffe0a0), s * 0.9 * k, 17.6 * k, 2.9 * k, b)); K.noSh(sph(K, 1 * k, pk, s * 2.2 * k, 5.4 * k, 1.8 * k, b)); });
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36; cone(K, 1 * k, V(Math.sin(a) * 2, 18.4, -0.4), V(Math.sin(a) * 9, 18 + Math.cos(a) * 9.4, -2.4), hr, b); }
      const arms = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => { const g = grp(K, s * 3.6 * k, (f > 0 ? 12.4 : 9) * k, f * 0.8 * k, b), e = V(s * 7, f > 0 ? 2.6 : -3, f * 4.6); cyl(K, 1.1 * k, 0.8 * k, [0, 0, 0], e, m, g); sph(K, 1.3 * k, d, ...e, g); cone(K, 0.9 * k, e, V(s * 16, f > 0 ? 8 : -3.4, f * 11), S(0xc89ab0, { metalness: 0.4 }), g); return g; });
      anims.push(t => arms.forEach((a, i) => { a.rotation.z = 0.05 * Math.sin(t * 1.3 + i); })); K.beast(); return { top: 29 * k, ls: 5 };
    }
    if (/^숙집의 리트아틴/.test(n)) {
      const m = S(0x7a6a9a, { roughness: 0.6 }), d = S(0x4a3f6a), hr = S(0x9a5a8a, { emissive: 0x5a2050, emissiveIntensity: 0.35 }), ic = new T.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x4aa8e0, emissiveIntensity: 0.4, transparent: true, opacity: 0.62, roughness: 0.15, side: T.DoubleSide });
      sph(K, 5 * k, m, 0, 10 * k, -1 * k, null, [1.25, 1, 1.05]); const h = grp(K, 0, 11 * k, 5 * k); sph(K, 2.4 * k, m, 0, 0, 0, h, [1, 0.95, 1.1]); box(K, 2.4 * k, 1.2 * k, 2 * k, d, 0, -1.2 * k, 1.6 * k, h);
      [-1, 1].forEach(s => { K.noSh(sph(K, 0.4 * k, eyeM(0xffc0e0), s * 0.9 * k, 0.4 * k, 2.2 * k, h)); cone(K, 0.7 * k, V(s * 1.6, 1, 0), V(s * 4.4, 3.4, 1.6), hr, h); cyl(K, 2 * k, 1.5 * k, V(s * 2.8, 7.4, 0), V(s * 3.8, 0.6, 1), d); cyl(K, 2 * k, 1.3 * k, V(s * 5, 11.6, 0.6), V(s * 8.4, 6.4, 3.6), m);
        const sh = grp(K, s * 9.6 * k, 9.6 * k, 4.4 * k); const q = add(new T.OctahedronGeometry(5 * k, 0), ic, 0, 0, 0, sh); q.scale.set(1, 1.9, 0.22); sh.rotation.y = s * 0.3; tor(K, 4.4 * k, 0.24 * k, lit(0xbfe8ff, 0.7), 0, 0, 0, sh, 0).scale.set(0.9, 1.75, 1); });
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3; cone(K, 1.3 * k, V(Math.sin(a) * 4, 13, -2), V(Math.sin(a) * 9, 14 + Math.cos(a) * 10, -7), hr); } K.beast(); return { top: 24 * k, ls: 5 };
    }
    if (/^이집의 아몬/.test(n)) {
      const m = new T.MeshStandardMaterial({ color: 0x8a5ac8, emissive: 0x5a2a9a, emissiveIntensity: 0.45, roughness: 0.4, transparent: true, opacity: 0.88 }), rd = S(0xb04a6a, { emissive: 0x6a1a3a, emissiveIntensity: 0.4 }), g0 = glowM(0xff60e0, 0.55);
      sph(K, 7 * k, m, 0, 5 * k, 0, null, [1.5, 0.9, 0.7]); K.noSh(sph(K, 3 * k, g0, 0, 6 * k, 3.4 * k));
      const h = grp(K, 0, 13 * k, 1.6 * k); sph(K, 3.4 * k, rd, 0, 0, 0, h, [1.05, 1.1, 0.9]); sph(K, 2.4 * k, S(0xe0b0c8), 0, 6 * k, -0.4 * k, h, [0.95, 1.25, 0.95]); [-1, 1].forEach(s => K.noSh(sph(K, 0.5 * k, eyeM(0xffe0ff), s * 1.3 * k, 0.6 * k, 2.8 * k, h))); box(K, 3.2 * k, 1.6 * k, 0.6 * k, S(0x3a1040), 0, -1.6 * k, 2.6 * k, h);
      for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, j = i >> 1; cone(K, 0.9 * k, V(s * (2 + j * 0.4), 3 - j * 1.5, 0), V(s * (6.4 + j * 0.8), 4.4 - j * 1.6, 0.6), rd, h); }
      [-1, 1].forEach(s => { K.chain([V(s * 8, 6.4, 0), V(s * 13, 6, 2), V(s * 17, 3.4, 5)], 2.6 * k, 1.8 * k, m); for (let i = 0; i < 4; i++) cone(K, 0.6 * k, V(s * (16 + i * 0.7), 3, 5), V(s * (17.4 + i * 1.2), 1 + i * 0.6, 9 - i * 1.2), rd); for (let i = 0; i < 3; i++) cone(K, 1 * k, V(s * (8 + i * 2), 8, 0), V(s * (9.4 + i * 2.4), 12.4 - i, -1), rd); });
      anims.push(t => { h.position.y = (13 + 0.4 * Math.sin(t * 1.2 + ph)) * k; }); K.beast(); return { top: 24 * k, ls: 5 };
    }
    if (/^(누운|선) 큰 원반$/.test(n)) { const up = /^선/.test(n), R = Math.max(r, 12), q = grp(K, 0, up ? R + 2 : 5, 0), gd = S(0xd8b050, { metalness: 0.6, roughness: 0.3 }), w = grp(K, 0, 0, 0, q); const c = add(new T.CylinderGeometry(R, R, 2, 36), gd, 0, 0, 0, w); if (up) w.rotation.x = Math.PI / 2; [0.55, 0.85].forEach(f => [-1, 1].forEach(s => { tor(K, R * f, 0.7, lit(0xffe0a0, 0.6), 0, s * 1.1, 0, w); })); anims.push(t => { c.rotation.y = t * 0.6; }); return { top: up ? R * 2 + 4 : 11 }; }
    if (/^보호 얼음$/.test(n)) { const ic = new T.MeshStandardMaterial({ color: 0xa8e0ff, emissive: 0x4aa0d8, emissiveIntensity: 0.4, transparent: true, opacity: 0.8, roughness: 0.1, flatShading: true }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, R = i ? r * 0.55 : 0; const c = add(new T.ConeGeometry(r * (i ? 0.38 : 0.62), i ? 26 + (i % 3) * 7 : 52, 6), ic, Math.cos(a) * R, i ? 13 + (i % 3) * 3.5 : 26, Math.sin(a) * R); c.rotation.z = i ? -Math.cos(a) * 0.25 : 0; c.rotation.x = i ? Math.sin(a) * 0.25 : 0; } return { top: 54 }; }
    if (/^별바다 결정/.test(n)) { const ic = new T.MeshStandardMaterial({ color: K.C, emissive: K.C, emissiveIntensity: 0.45, transparent: true, opacity: 0.85, roughness: 0.15, flatShading: true }); [[0, 0, 1], [-0.6, 0.2, 0.6], [0.6, -0.1, 0.7]].forEach(([x, z, s]) => { const o = add(new T.OctahedronGeometry(r * 0.62 * s, 0), ic, x * r, 15 * s, z * r); o.scale.y = 15 * s / (r * 0.62 * s) ; }); return { top: 31 }; }
    if (/^이젤의 영혼$/.test(n)) { const m = new T.MeshStandardMaterial({ color: 0xc8e8ff, emissive: 0x6ab0e8, emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }); cone(K, 4.4, [0, 0, 0], [0, 17, 0], m); sph(K, 2.4, m, 0, 20, 0); [-1, 1].forEach(s => cyl(K, 0.8, 0.6, [s * 1.6, 15, 0], [s * 4.6, 10, 2], m)); K.noSh(sph(K, 7, glowM(0x90d0ff, 0.16), 0, 12, 0)); return { top: 25 }; }
    return 0;
  });

  // ═════════ 잔해별 ═════════
  window.JamMD.raid(function deadends(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, k = r / 10, V = (x, y, z) => [x * k, y * k, z * k];
    if (/^에테르탄/.test(n)) { K.noSh(sph(K, r, lit(0xffe080, 0.95), 0, 12, 0)); K.noSh(sph(K, r * 1.8, glowM(0xffd060, 0.25), 0, 12, 0)); return { top: 20 }; }
    if (/^부식된 그레불로프/.test(n)) {
      const m = S(0x5a3a52, { roughness: 0.55 }), d = S(0x3a2630), b = S(0x7a4a6a, { roughness: 0.3, metalness: 0.15 }), rg = S(0x7a5040);
      [-1, 1].forEach(s => { cyl(K, 1 * k, 1.5 * k, V(s * 4.4, 0.4, 1.4), V(s * 2.6, 5, 0), d); cyl(K, 1.5 * k, 1.8 * k, V(s * 2.6, 5, 0), V(s * 1.4, 8, 0), d); });
      sph(K, 2.8 * k, d, 0, 8.6 * k, 0, null, [1.1, 1, 0.9]); const h = grp(K, 0, 15 * k, 0.6 * k);
      [[0, 0, 0, 3.6], [-2.6, 0.6, 1, 2.6], [2.6, 0.8, 1, 2.6], [0, 2.8, 0.4, 2.8], [-1.4, 3.4, 1.6, 1.8], [1.6, 3, 1.8, 1.9], [0, -1.4, 2.6, 2.4], [-3.4, -1.6, 0, 2], [3.4, -1.4, 0, 2]].forEach(([x, y, z, q]) => sph(K, q * k, b, x * k, y * k, z * k, h)); tor(K, 3.6 * k, 0.4 * k, rg, 0, 1.4 * k, 0, h, 1.2);
      cyl(K, 1.7 * k, 1.5 * k, V(-4, 13.4, 0), V(-8, 8.4, 2), m); sph(K, 4 * k, b, -9 * k, 4.6 * k, 3.4 * k, null, [1, 1.05, 1]); tor(K, 3.9 * k, 0.4 * k, rg, -9 * k, 4.6 * k, 3.4 * k, null, 0.9);
      cyl(K, 1.7 * k, 1.1 * k, V(4, 13.4, 0), V(7.6, 8, 1.6), m); cyl(K, 1.1 * k, 0.9 * k, V(7.6, 8, 1.6), V(8.4, 3.6, 4), m); for (let i = 0; i < 4; i++) cone(K, 0.4 * k, V(8 + i * 0.4, 3.6, 4), V(7.4 + i * 0.8, 1.2, 5.2), d);
      anims.push(t => { h.position.y = (15 + 0.25 * Math.sin(t * 1.4 + ph)) * k; }); K.beast(); return { top: 22 * k, ls: 5 };
    }
    if (/^평화수호자/.test(n)) {
      const m = S(0x3a3a42, { metalness: 0.55, roughness: 0.45 }), d = S(0x26262c, { metalness: 0.5 }), l = S(0x5c5c66, { metalness: 0.6, roughness: 0.35 });
      box(K, 10 * k, 6 * k, 8 * k, m, 0, 11 * k, 0); cone(K, 2.6 * k, V(0, 13.6, 4), V(0, 10.4, 7), l); K.noSh(sph(K, 0.9 * k, lit(0xffd8a0, 1), 0, 10.4 * k, 4.6 * k));
      [-1, 1].forEach(s => { cyl(K, 3.6 * k, 4.2 * k, V(s * 5, 12, 0), V(s * 10.4, 12.6, 0), l); box(K, 4.6 * k, 6 * k, 6 * k, m, s * 9.4 * k, 8.4 * k, 0.6 * k); for (let i = 0; i < 3; i++) cone(K, 0.8 * k, V(s * 11.4, 12 - i * 2.2, 1), V(s * 14, 12.4 - i * 2.4, 1), d); cyl(K, 0.9 * k, 0.9 * k, V(s * 9.4, 7, 2), V(s * 9.4, 6, 7.4), d);
        cyl(K, 1.8 * k, 2.2 * k, V(s * 3.4, 0.6, 1), V(s * 3, 8, 0), d); box(K, 3.4 * k, 1.4 * k, 5 * k, l, s * 3.6 * k, 0.7 * k, 1.2 * k); cyl(K, 0.8 * k, 0.8 * k, V(s * 6.6, 15, -1), V(s * 6.8, 19.4, -1), l); });
      [-1.6, 0, 1.6].forEach(x => cyl(K, 0.6 * k, 0.6 * k, V(x, 14, -2), V(x, 22, -2), d)); K.beast(); return { top: 24 * k, ls: 5 };
    }
    if (/^라라$/.test(n)) {
      const g = S(0xc88a3a, { roughness: 0.6 }), d = S(0x3a4a44), mn = S(0xe8dcb8, { roughness: 0.8 }), hn = S(0x4a4a58), wg = S(0xb89a6a, { roughness: 0.75, side: T.DoubleSide }), sk = S(0xe0b890);
      sph(K, 4 * k, g, 0, 8.4 * k, -2.6 * k, null, [0.95, 0.95, 1.5]); [[-2.4, 2], [2.4, 2], [-2.4, -6.4], [2.4, -6.4]].forEach(([x, z]) => { cyl(K, 1.2 * k, 1.6 * k, V(x, 0.6, z), V(x * 0.9, 7, z), d); });
      sph(K, 3.4 * k, mn, 0, 10.6 * k, 2.6 * k, null, [1.05, 1.3, 0.9]); const h = grp(K, 0, 15.6 * k, 4 * k); sph(K, 1.9 * k, sk, 0, 0, 0, h, [0.9, 1.15, 0.9]); sph(K, 2.4 * k, mn, 0, 0.6 * k, -1.2 * k, h, [1.1, 1.2, 0.8]); sph(K, 1.3 * k, S(0xf0b850, { emissive: 0xa07020, emissiveIntensity: 0.5 }), 0, 2.8 * k, 0.6 * k, h);
      [-1, 1].forEach(s => { K.noSh(sph(K, 0.28 * k, eyeM(0xffe090), s * 0.7 * k, 0.1 * k, 1.6 * k, h)); cone(K, 0.8 * k, V(s * 1.6, 1.6, -0.4), V(s * 3.4, 5.6, -1.4), hn, h); cone(K, 0.6 * k, V(s * 3.2, 5, -1.2), V(s * 2.2, 8.4, 0), hn, h); });
      const ws = [-1, 1].map(s => { const w = grp(K, s * 3 * k, 13 * k, -1.6 * k); for (let i = 0; i < 6; i++) { const f = cone(K, 1.3 * k, [0, 0, 0], V(s * (12.6 - i * 1.4), 7.4 - i * 2.5, -3 - i * 0.5), wg, w); f.scale.z = 0.4; } return w; });
      K.chain([V(0, 8, -8), V(0, 7, -11.4), V(0, 9, -14.6), V(0, 13, -16)], 1.7 * k, 0.6 * k, g); sph(K, 1.2 * k, wg, 0, 13.4 * k, -16 * k);
      anims.push(t => ws.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.07 * Math.sin(t * 1.5); })); K.beast(); return { top: 25 * k, ls: 5 };
    }
    if (/^부패 독소/.test(n)) { K.noSh(sph(K, r, new T.MeshStandardMaterial({ color: 0x9a50a8, emissive: 0x6a2080, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }), 0, 13, 0)); K.noSh(sph(K, r * 1.6, glowM(0xb060d0, 0.22), 0, 13, 0)); [0, 1, 2].forEach(i => sph(K, r * 0.4, S(0x5a2a6a), Math.cos(i * 2.1) * r * 0.8, 13 + (i - 1) * 3, Math.sin(i * 2.1) * r * 0.8)); return { top: 24 }; }
    if (/^자동살상병기/.test(n)) { const m = S(0x5c5c68, { metalness: 0.6, roughness: 0.35 }), q = grp(K, 0, 14, 0), c = add(new T.ConeGeometry(r * 1.1, r * 2.2, 3), m, 0, 0, 0, q); c.rotation.x = Math.PI / 2; K.noSh(sph(K, r * 0.4, lit(0xff7050, 1), 0, 0, r * 1.2, q)); anims.push(t => { q.position.y = 14 + Math.sin(t * 2 + ph); }); return { top: 24 }; }
    if (/^황금나비/.test(n)) { const m = new T.MeshStandardMaterial({ color: 0xffcc50, emissive: 0xd09020, emissiveIntensity: 0.6, side: T.DoubleSide, roughness: 0.5 }), q = grp(K, 0, 12, 0); cyl(K, 0.7, 0.4, [0, 0, 5], [0, 0, -5], S(0x6a4a20), q); const w = [-1, 1].map(s => { const g = grp(K, 0, 0, 0, q); [[6.4, 2.4, 1], [4.4, -3.4, 0.7]].forEach(([x, z, f]) => { const o = add(new T.CircleGeometry(4.6 * f, 14), m, s * x * 0.8, 0, z, g); o.rotation.x = -Math.PI / 2; o.scale.set(1.1, 1, 1); }); return g; }); [-1, 1].forEach(s => cyl(K, 0.2, 0.2, [0, 0, 5], [s * 2, 1.6, 8.4], S(0x6a4a20), q)); anims.push(t => { const a = 0.35 + 0.4 * Math.sin(t * 5 + ph); w[0].rotation.z = -a; w[1].rotation.z = a; }); return { top: 22 }; }
    return 0;
  });

  // ═════════ 스마일턴 ═════════
  window.JamMD.raid(function smileton(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, k = r / 10, V = (x, y, z) => [x * k, y * k, z * k];
    if (/^얼굴$/.test(n)) {
      const m = S(0xa02828, { metalness: 0.35, roughness: 0.4 }), d = S(0x4a3a3a, { metalness: 0.4 }), dk = S(0x3a3f4a), gd = S(0xd8b060, { metalness: 0.6 }), ey = lit(0xffb0a0, 1);
      box(K, 13 * k, 22 * k, 6 * k, dk, 0, 11 * k, -2 * k); const h = sph(K, 6.2 * k, m, 0, 12 * k, 0.4 * k, null, [1, 1.75, 0.75]); box(K, 2 * k, 9 * k, 2.4 * k, d, 0, 12.4 * k, 4.6 * k); box(K, 11 * k, 1.4 * k, 2 * k, d, 0, 17 * k, 4.2 * k);
      [-1, 1].forEach(s => { K.noSh(sph(K, 1.3 * k, ey, s * 3 * k, 14.8 * k, 4.6 * k, null, [1.3, 0.7, 0.6])); K.noSh(sph(K, 2.4 * k, glowM(0xff6050, 0.35), s * 3 * k, 14.8 * k, 4.8 * k)); const j = box(K, 5 * k, 1.1 * k, 1.6 * k, d, s * 2 * k, 7 * k, 5 * k); j.rotation.z = -s * 0.45; box(K, 0.7 * k, 13 * k, 1 * k, d, s * 5.2 * k, 11 * k, 2.8 * k); });
      box(K, 6 * k, 2.6 * k, 2 * k, m, 0, 3.4 * k, 4.4 * k); cone(K, 2.4 * k, V(0, 19, 2.6), V(0, 24, 1), gd); [-1, 1].forEach(s => cone(K, 1.2 * k, V(s * 1.6, 19.4, 2.6), V(s * 4.6, 22.6, 1), gd)); return { top: 25 * k, ls: 5 };
    }
    if (/^작은 얼굴/.test(n)) { const blue = (K.C & 0xff) > 0xa0, m = S(K.C, { metalness: 0.25, roughness: 0.45 }), q = grp(K, 0, 0, 0); box(K, r * 1.5, 26, 6, S(0x3a3f4a), 0, 13, -2, q); sph(K, r * 0.82, m, 0, 15, 0.6, q, [1, 1.35, 0.6]); [-1, 1].forEach(s => { K.noSh(sph(K, r * 0.17, lit(0xffffff, 1), s * r * 0.32, 18, r * 0.5, q)); const a = box(K, r * 0.5, r * 0.15, r * 0.2, lit(0xffffff, 0.9), s * r * 0.24, 10, r * 0.46, q); a.rotation.z = (blue ? 1 : -1) * s * 0.55; }); return { top: 28 }; }
    if (/^(프레임워커|출력된 워커)/.test(n)) {
      const pr = /^출/.test(n), m = pr ? new T.MeshStandardMaterial({ color: 0x9ab8d8, emissive: 0x3a70a0, emissiveIntensity: 0.4, transparent: true, opacity: 0.8 }) : S(0xb8b8b0, { metalness: 0.5, roughness: 0.35 }), d = pr ? m : S(0x5a5a60, { metalness: 0.5 }), g = pr ? m : S(0xd8a040, { emissive: 0x805010, emissiveIntensity: 0.3 });
      [-1, 1].forEach(s => { cyl(K, 1.1 * k, 1.3 * k, V(s * 2.6, 0.4, s), V(s * 1.6, 9, 0), m); box(K, 2 * k, 1 * k, 3.4 * k, d, s * 2.6 * k, 0.5 * k, (s + 0.6) * k); }); sph(K, 2.8 * k, m, 0, 13 * k, 0, null, [1, 1.35, 0.75]); cyl(K, 2 * k, 1.8 * k, V(0, 8.6, 0), V(0, 11, 0), d);
      sph(K, 1.7 * k, m, 0, 18.6 * k, 0.2 * k); for (let i = 0; i < 4; i++) cone(K, 0.7 * k, V((i - 1.5) * 0.6, 19.4, -0.2), V((i - 1.5) * 1, 23.4 - Math.abs(i - 1.5), -1.4), g); [-1, 1].forEach(s => sph(K, 1.5 * k, m, s * 3.4 * k, 15.4 * k, 0));
      cyl(K, 0.8 * k, 0.8 * k, V(-3.6, 15, 0), V(-5.6, 9.4, 3), m); cone(K, 0.9 * k, V(-5.6, 9.4, 3), V(-6.6, 12, 14.5), S(0xe0e4ec, { metalness: 0.8, roughness: 0.2 })).scale.x = 0.5; cyl(K, 0.8 * k, 0.8 * k, V(3.6, 15, 0), V(5, 11.4, 3.4), m); const sh = sph(K, 4 * k, S(0xd8d4c8, { metalness: 0.45 }), 5.4 * k, 11 * k, 4.4 * k, null, [0.85, 1.35, 0.25]); return { top: 24 * k, ls: 5 };
    }
    if (/^웃는 도우미/.test(n)) { const m = S(0x6a7078, { metalness: 0.5 }), e = lit(0x60f0e0, 0.95), q = grp(K, 0, 16, 0); sph(K, r * 0.6, m, 0, 0, 0, q); cone(K, r * 0.4, [0, -r * 0.4, 0], [0, -r * 1.5, 0], m, q); [-1, 1].forEach(s => { K.noSh(cone(K, r * 0.2, [s * r * 0.2, r * 0.4, 0], [s * r * 0.5, r * 1.5, 0], e, q)); cyl(K, r * 0.12, r * 0.12, [s * r * 0.5, 0, 0], [s * r * 1.3, -r * 0.5, r * 0.4], m, q); }); K.noSh(sph(K, r * 0.2, e, 0, 0, r * 0.55, q)); anims.push(t => { q.position.y = 16 + Math.sin(t * 2 + ph) * 1.2; }); return { top: 30 }; }
    if (/^빅치즈$/.test(n)) {
      const m = S(0x2e2e36, { metalness: 0.6, roughness: 0.3 }), l = S(0x6a6a74, { metalness: 0.6, roughness: 0.35 }), gd = S(0xb89a5a, { metalness: 0.6 }), e = lit(0x50f0e8, 1), q = grp(K, 0, 0, 0);
      cyl(K, 9 * k, 9 * k, [0, 0, 0], V(0, 1.6, 0), l); cyl(K, 2.4 * k, 2 * k, V(0, 1.6, 0), V(0, 5, 0), gd); sph(K, 5.2 * k, m, 0, 10 * k, 0, q, [1, 1.1, 1]); tor(K, 5.3 * k, 0.4 * k, gd, 0, 10 * k, 0, q); tor(K, 4.2 * k, 0.3 * k, gd, 0, 13.4 * k, 0, q); cyl(K, 2.6 * k, 2 * k, V(0, 15, 0), V(0, 18, 0), l, q); sph(K, 2 * k, m, 0, 18.6 * k, 0, q);
      [-1, 1].forEach(s => { K.noSh(cone(K, 0.7 * k, V(s * 0.8, 19.4, 0.4), V(s * 1.7, 24.6, 0), e, q)); K.noSh(sph(K, 0.4 * k, e, s * 0.8 * k, 18.6 * k, 1.8 * k, q)); [[11, 3], [7.4, 1.6]].forEach(([y, z], i) => { sph(K, 2 * k, m, s * 6.4 * k, y * k, z * k, q); const el = V(s * (11 + i), y + 2.4 - i * 3, z + 1); cyl(K, 0.8 * k, 0.7 * k, V(s * 6.8, y, z), el, l, q); cyl(K, 0.6 * k, 0.5 * k, el, V(s * (13.4 + i), y - 4 - i, z + 4), l, q); cone(K, 0.9 * k, V(s * (13.4 + i), y - 4 - i, z + 4), V(s * (14 + i), y - 6 - i, z + 6), gd, q); }); });
      tor(K, 6.4 * k, 0.5 * k, m, 0, 22 * k, -1 * k); anims.push(t => { q.rotation.y = 0.08 * Math.sin(t * 1.3); }); K.beast(); return { top: 26 * k, ls: 5 };
    }
    if (/^컨베이어 폭탄/.test(n)) { const m = S(0xb04a30, { metalness: 0.35 }), d = S(0x3a3a40); cyl(K, r * 0.9, r * 0.9, [-r, r, 0], [r, r, 0], m); [-0.6, 0.6].forEach(x => cyl(K, r * 0.96, r * 0.96, [r * x - 0.8, r, 0], [r * x + 0.8, r, 0], d)); [-1, 1].forEach(s => K.noSh(sph(K, r * 0.3, lit(0xfff080, 1), s * r * 0.45, r * 1.2, r * 0.8))); return { top: r * 2 + 4 }; }
    if (/^채굴 폭탄/.test(n)) { const m = S(0x8a7a3a, { metalness: 0.45 }), li = lit(0xff5040, 1); cyl(K, r, r * 0.7, [0, 0, 0], [0, 5, 0], m); const q = K.noSh(sph(K, r * 0.4, li, 0, 6.6, 0)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; cone(K, 1.2, [Math.cos(a) * r * 0.8, 2, Math.sin(a) * r * 0.8], [Math.cos(a) * r * 1.5, 0.4, Math.sin(a) * r * 1.5], m); } anims.push(t => { (q || {}).visible !== undefined && (q.visible = Math.sin(t * 6 + ph) > -0.3); }); return { top: 12 }; }
    return 0;
  });

  // ═════════ 스티그마-4 ═════════
  window.JamMD.raid(function stigma(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, k = r / 10, V = (x, y, z) => [x * k, y * k, z * k];
    if (/^프로토 오메가$/.test(n)) {
      const m = S(0x8a9698, { metalness: 0.55, roughness: 0.38 }), d = S(0x4a5456, { metalness: 0.5 }), l = S(0xb0bab8, { metalness: 0.55, roughness: 0.32 });
      sph(K, 5.4 * k, m, 0, 10.4 * k, 0, null, [1.15, 0.85, 1.1]); box(K, 7 * k, 2 * k, 6 * k, d, 0, 14.4 * k, -1 * k); box(K, 5 * k, 0.9 * k, 1 * k, d, 0, 10.4 * k, 5.4 * k); K.noSh(box(K, 4 * k, 0.4 * k, 0.6 * k, lit(0xffb030, 1), 0, 10.4 * k, 5.9 * k));
      K.noSh(sph(K, 0.9 * k, lit(0xff5040, 0.95), 0, 14.8 * k, 2.6 * k));
      [-1, 1].forEach(s => { box(K, 4.4 * k, 3.4 * k, 4 * k, l, s * 7.6 * k, 14.2 * k, 1 * k); [-1, 1].forEach(j => cyl(K, 0.8 * k, 0.9 * k, V(s * 7.6 + j * 1.2, 14.4, 2.6), V(s * 8 + j * 1.2, 15.2, 6.4), d));
        [1, -1].forEach(f => { const a = V(s * 5.4, 9.6, f * 2.4), b = V(s * 10.4, 10.6, f * 5), c = V(s * 11.6, 0.8, f * 7); cyl(K, 1.3 * k, 1.2 * k, a, b, d); cyl(K, 1.3 * k, 1 * k, b, c, m); sph(K, 1.5 * k, l, ...b); for (let i = -1; i < 2; i++) cone(K, 0.6 * k, c, V(s * 11.6 + i * 1.5, 0.3, f * 7 + f * 2), d); }); });
      K.beast(); return { top: 18 * k, ls: 5 };
    }
    if (/^유도 미사일 II$/.test(n)) { const m = S(0xc8ccd0, { metalness: 0.5 }), rd = S(0xc04a30), q = grp(K, 0, 13, 0); cyl(K, r * 0.42, r * 0.42, [0, 0, -r], [0, 0, r * 0.7], m, q); cone(K, r * 0.42, [0, 0, r * 0.7], [0, 0, r * 1.5], rd, q); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + 0.78; const f = box(K, r * 0.12, r * 0.7, r * 0.6, rd, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, -r * 0.8, q); f.rotation.z = a - Math.PI / 2; }); const fl = K.noSh(cone(K, r * 0.34, [0, 0, -r], [0, 0, -r * 2], glowM(0xffa040, 0.85), q)); anims.push(t => { q.position.y = 13 + Math.sin(t * 2 + ph) * 0.8; fl.scale.y = 1 + 0.25 * Math.sin(t * 14); }); return { top: 22 }; }
    if (/^아치 람다$/.test(n)) {
      const m = S(0x4a3c44, { roughness: 0.45, metalness: 0.2 }), d = S(0x2c2328), l = S(0x7a5a58, { roughness: 0.5 }), y = lit(0xffc030, 1);
      sph(K, 6.4 * k, m, 0, 13 * k, -1 * k, null, [1.05, 1.15, 1]); for (let i = 0; i < 4; i++) tor(K, (6.3 - i * 0.7) * k, 0.4 * k, d, 0, (15 + i * 1.3) * k, -1 * k); K.noSh(sph(K, 0.9 * k, lit(0x60f0f0, 1), 0, 21 * k, 0));
      [[-3.6, 13.6, 0, 11.6], [3.6, 13.6, 0, 11.6]].forEach(([x, y0, x1, y1]) => K.noSh(cyl(K, 0.28 * k, 0.28 * k, V(x, y0, 5.2), V(x1, y1, 6), y))); [-1, 1].forEach(s => { K.noSh(sph(K, 0.45 * k, y, s * 1.8 * k, 15.4 * k, 5 * k)); cone(K, 0.8 * k, V(s * 2.4, 18, 3), V(s * 4.4, 21.4, 3.4), d);
        cyl(K, 2 * k, 2.4 * k, V(s * 5, 14, 1), V(s * 9.4, 11.6, 2.4), m); sph(K, 2.8 * k, l, s * 9.4 * k, 11.4 * k, 2.6 * k); cyl(K, 2.6 * k, 1.8 * k, V(s * 9.4, 11.4, 2.6), V(s * 8, 2.6, 5), m); for (let i = 0; i < 3; i++) { box(K, 3.6 * k, 0.5 * k, 2.8 * k, l, s * (9.2 - i * 0.5) * k, (9 - i * 2.2) * k, (3.4 + i * 0.7) * k); cone(K, 0.6 * k, V(s * (6.8 + i * 1.2), 2.6, 5), V(s * (6.6 + i * 1.4), 0.2, 6.6), d); }
        cyl(K, 1.6 * k, 1.3 * k, V(s * 4, 9, -4), V(s * 6, 0.6, -6), d); });
      cone(K, 2 * k, V(0, 7, 3), V(0, 1.4, 4), l); K.beast(); return { top: 23 * k, ls: 5 };
    }
    if (/^구슬 (하나|둘|셋|넷)$/.test(n)) { const c = { 하나: 1, 둘: 2, 셋: 3, 넷: 4 }[n.slice(3)], m = lit(0x70dcff, 1), P4 = [[[0, 0]], [[-5, 0], [5, 0]], [[-6, 4], [6, 4], [0, -5]], [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]][c - 1]; P4.forEach(([x, z]) => { K.noSh(sph(K, 3.6, m, x, 8, z)); K.noSh(sph(K, 5, glowM(0x60d0ff, 0.25), x, 8, z)); }); return { top: 15 }; }
    if (/^스티그마-4$/.test(n)) {
      const c = K.C.getHex ? K.C.getHex() : K.C, l = lit(0x50f0e8, 0.95), w = lit(0xd8ffff, 1), q = grp(K, 0, 19, 0), R = Math.max(r * 1.15, 13), bs = S(0x2a3238, { metalness: 0.5 });
      cyl(K, r * 0.9, r * 0.7, [0, 0, 0], [0, 3, 0], bs); tor(K, r * 0.8, 0.5, l, 0, 3.2, 0);
      if (c === 0x50a0ff) { const pt = [0, 1].map(j => Array.from({ length: 15 }, (_, i) => { const a = i * 0.62 + j * Math.PI; return [Math.cos(a) * R * 0.62, (i - 7) * 1.9, Math.sin(a) * R * 0.62]; })); pt.forEach(p => { for (let i = 1; i < p.length; i++) K.noSh(cyl(K, 0.8, 0.8, p[i - 1], p[i], l, q)); p.forEach(v => K.noSh(sph(K, 1.3, w, ...v, q))); }); pt[0].forEach((v, i) => { if (i % 2 === 0) K.noSh(cyl(K, 0.35, 0.35, v, pt[1][i], w, q)); }); anims.push(t => { q.rotation.y = t * 0.8; }); return { top: 38, ls: 5 }; }
      if (c === 0xffb040) { q.position.y = 15; K.noSh(tor(K, R, 2.6, l, 0, 0, 0, q)); K.noSh(tor(K, R, 3.6, glowM(0x50f0e8, 0.2), 0, 0, 0, q)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; K.noSh(sph(K, 1.2, w, Math.cos(a) * R, 2.6, Math.sin(a) * R, q)); } K.noSh(sph(K, 3.4, w, 0, 0, 0, q)); anims.push(t => { q.rotation.y = t * 0.5; }); return { top: 24, ls: 5 }; }
      const cg = add(new T.IcosahedronGeometry(R, 2), new T.MeshBasicMaterial({ color: 0x50f0e8, wireframe: true, transparent: true, opacity: 0.75 }), 0, 0, 0, q); K.noSh(cg); K.noSh(sph(K, R * 0.9, new T.MeshStandardMaterial({ color: 0x062c34, transparent: true, opacity: 0.55 }), 0, 0, 0, q)); K.noSh(sph(K, R * 0.42, w, 0, 0, 0, q)); [0.6, 0.72].forEach((f, i) => K.noSh(tor(K, R * f, 0.5, l, 0, 0, 0, q, i ? 0 : Math.PI / 2))); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.noSh(cyl(K, 0.5, 0.5, [Math.cos(a) * R * 0.44, Math.sin(a) * R * 0.44, 0], [Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74, 0], w, q)); }
      anims.push(t => { cg.rotation.y = t * 0.4; q.position.y = 19 + Math.sin(t * 1.3) * 0.8; }); return { top: 20 + R + 3, ls: 5 };
    }
    if (/^오메가 프레임$/.test(n)) {
      const m = S(0x3a4248, { metalness: 0.55, roughness: 0.4 }), d = S(0x22282c, { metalness: 0.5 }), l = S(0x707a80, { metalness: 0.55 });
      sph(K, 4.4 * k, m, 0, 9 * k, 0.6 * k, null, [1.05, 0.95, 1.05]); tor(K, 3.4 * k, 0.6 * k, l, 0, 10.4 * k, 1 * k, null, 1.2); for (let i = 0; i < 5; i++) tor(K, 1.1 * k, 0.3 * k, l, (i - 2) * 1.4 * k, (12.4 - Math.abs(i - 2) * 0.8) * k, 2.4 * k, null, 0.4);
      [[-3, 9.2, 0, 7.8], [3, 9.2, 0, 7.8]].forEach(([x, y0, x1, y1]) => K.noSh(cyl(K, 0.25 * k, 0.25 * k, V(x, y0, 4.6), V(x1, y1, 5.4), lit(0xffc830, 1))));
      [-1, 1].forEach(s => [1, -1].forEach(f => { const a = V(s * 3.6, 9, f * 2), b = V(s * 9, 14, f * 4), c = V(s * 11.4, 6, f * 6), e = V(s * 12, 0.6, f * 7); cyl(K, 1.2 * k, 1.1 * k, a, b, d); sph(K, 1.9 * k, l, ...b); cyl(K, 1.3 * k, 1 * k, b, c, m); cyl(K, 1 * k, 0.8 * k, c, e, d); for (let i = -1; i < 2; i++) cone(K, 0.5 * k, e, V(s * 12 + i * 1.6, 0.2, f * 9.4), l); }));
      K.beast(); return { top: 18 * k, ls: 5 };
    }
    if (/^혼종 드래곤$/.test(n)) {
      const m = S(0x6a4460, { roughness: 0.55 }), d = S(0x3e2a3c), mt = S(0x9aa4aa, { metalness: 0.6, roughness: 0.35 }), wg = S(0x8a5a70, { side: T.DoubleSide, roughness: 0.7 });
      sph(K, 3.8 * k, m, 0, 8 * k, -1 * k, null, [1, 1, 1.4]); K.chain([V(0, 9.6, 3), V(0, 13, 5), V(0, 14.6, 7.6)], 2 * k, 1.4 * k, m); const h = grp(K, 0, 15 * k, 8.4 * k); sph(K, 1.8 * k, m, 0, 0, 0, h, [0.95, 0.85, 1.2]); cone(K, 1.3 * k, V(0, -0.2, 1), V(0, -0.8, 4.4), m, h); box(K, 2.4 * k, 0.7 * k, 2 * k, mt, 0, 1.3 * k, 0, h);
      [-1, 1].forEach(s => { K.noSh(sph(K, 0.4 * k, eyeM(0x60f0ff), s * 1.1 * k, 0.4 * k, 1.2 * k, h)); cone(K, 0.6 * k, V(s * 1, 1, -0.6), V(s * 2.4, 4, -3), mt, h); cyl(K, 1.3 * k, 1 * k, V(s * 2.4, 7, 2), V(s * 3.6, 0.6, 3.4), d); cyl(K, 1.6 * k, 1.1 * k, V(s * 2.4, 7, -4), V(s * 4, 0.6, -4), d); sph(K, 1.7 * k, mt, s * 3 * k, 9.4 * k, 0.6 * k); });
      const ws = [-1, 1].map(s => { const w = grp(K, s * 2.6 * k, 11 * k, -1 * k); for (let i = 0; i < 4; i++) { const f = cone(K, 1.8 * k, [0, 0, 0], V(s * (12 - i * 1.8), 7.6 - i * 3.4, -2 - i * 1.6), i ? wg : mt, w); f.scale.z = 0.3; } return w; });
      K.chain([V(0, 7, -6), V(0, 5, -10), V(0, 4, -14)], 1.8 * k, 0.5 * k, m); anims.push(t => ws.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.1 * Math.sin(t * 1.8 + ph); })); K.beast(); return { top: 20 * k, ls: 5 };
    }
    if (/^프로토 로켓 주먹$/.test(n)) { const m = S(0x9aa4aa, { metalness: 0.6, roughness: 0.35 }), d = S(0x4a5458, { metalness: 0.5 }), q = grp(K, 0, 13, 0); cyl(K, r * 0.6, r * 0.75, [0, 0, -r * 1.3], [0, 0, 0], d, q); box(K, r * 1.5, r * 1.2, r * 0.9, m, 0, 0, r * 0.4, q); for (let i = 0; i < 4; i++) box(K, r * 0.32, r * 0.5, r * 0.5, m, (i - 1.5) * r * 0.38, r * 0.2, r * 1, q); box(K, r * 0.4, r * 0.4, r * 0.8, m, r * 0.9, -r * 0.2, r * 0.6, q); const fl = K.noSh(cone(K, r * 0.5, [0, 0, -r * 1.3], [0, 0, -r * 2.5], glowM(0x60c0ff, 0.8), q)); anims.push(t => { fl.scale.y = 1 + 0.25 * Math.sin(t * 13 + ph); }); return { top: 22 }; }
    return 0;
  });

  // ═════════ 알자달 해저 유적 ═════════
  window.JamMD.raid(function alzadaal(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, k = r / 10, V = (x, y, z) => [x * k, y * k, z * k];
    if (/^암부잠$/.test(n)) {
      const dome = new T.MeshStandardMaterial({ color: 0xbfe0f4, emissive: 0x5a90c8, emissiveIntensity: 0.35, transparent: true, opacity: 0.78, roughness: 0.2 }), core = glowM(0xff90b0, 0.6), arm = S(0xb8dcdc, { emissive: 0x4a8a90, emissiveIntensity: 0.25, roughness: 0.4 }), tip = S(0x3a4048);
      const b = grp(K, 0, 0, 0); sph(K, 6.4 * k, dome, 0, 6.6 * k, -0.6 * k, b, [1.1, 0.95, 1]); K.noSh(sph(K, 4 * k, core, 0, 6.4 * k, 0, b)); [[-3.4, 11.6], [2.6, 12.2], [4.6, 10.4]].forEach(([x, y]) => sph(K, 1.1 * k, dome, x * k, y * k, 0, b, [1, 0.7, 1])); tor(K, 6.6 * k, 0.6 * k, S(0x6a8aa8), 0, 3.4 * k, -0.6 * k, b);
      const arms = [[-5.4, 4, 10], [-2, 6, 9], [2.2, 6, 8], [5.4, 4, 11]].map(([x, z, h], i) => { const g = grp(K, x * k, 0, z * k); const s = i % 2 ? 1 : -1; K.chain([V(0, 0, 0), V(s * 0.8, h * 0.35, 1), V(s * 0.4, h * 0.7, 0.4), V(-s * 0.8, h * 0.92, 0)].map(p => [p[0] + x * k, p[1], p[2] + z * k]), 1 * k, 0.55 * k, arm); cone(K, 0.6 * k, V(-s * 0.8, h * 0.9, 0), V(-s * 1.8, h + 1.4, 0.4), tip, g); return g; });
      anims.push(t => { b.position.y = 0.3 * k * Math.sin(t * 1.2 + ph); }); K.beast(); return { top: 14 * k, ls: 5 };
    }
    if (/^(붉은|푸른) 촉수$/.test(n)) { const red = /^붉/.test(n), m = new T.MeshStandardMaterial({ color: red ? 0xff9a5a : 0x60d8f0, emissive: red ? 0xd05820 : 0x20a0c0, emissiveIntensity: 0.5, transparent: true, opacity: 0.92, roughness: 0.35 }), q = grp(K, 0, 0, 0); cyl(K, r * 0.42, r * 0.36, [0, 0, 0], [0, 13, 2], m, q); cyl(K, r * 0.36, r * 0.5, [0, 13, 2], [0, 20, 7], m, q); const f = sph(K, r * 0.8, m, 0, 21, 9, q, red ? [0.55, 0.5, 1.2] : [1, 0.6, 1.1]); if (red) [-1, 1].forEach(s => cone(K, r * 0.2, [s * 2, 22, 9], [s * 5, 25, 14], m, q)); [1, 1.7].forEach(s => { const w = K.noSh(tor(K, r * s, 0.45, lit(red ? 0xffb080 : 0x90f0ff, 0.6), 0, 0.8, 0)); anims.push(t => { const u = (t * 0.5 + s) % 1; w.scale.set(0.8 + u * 0.5, 0.8 + u * 0.5, 1); }); }); anims.push(t => { q.rotation.z = 0.12 * Math.sin(t * 1.7 + ph); }); return { top: 28 }; }
    if (/^무장 전차$/.test(n)) {
      const m = S(0x6a5040, { metalness: 0.55, roughness: 0.35 }), l = S(0xa88a68, { metalness: 0.6, roughness: 0.3 }), d = S(0x3a2c24, { metalness: 0.5 }), e = lit(0xfff0c0, 1);
      cyl(K, 9 * k, 7.6 * k, V(0, 0.8, 0), V(0, 4, 0), l); [-1, 1].forEach(s => { sph(K, 4 * k, m, s * 5.4 * k, 3 * k, 0, null, [1.1, 0.6, 1.1]); cyl(K, 0.8 * k, 0.8 * k, V(s * 5.4, 4.6, 0), V(s * 5.4, 5.8, 0), l); }); tor(K, 8.8 * k, 0.4 * k, d, 0, 2.4 * k, 0);
      box(K, 3.6 * k, 3 * k, 3 * k, m, 0, 5.6 * k, 0); [7.6, 9.4, 11.2].forEach((y, i) => box(K, (4.6 + i * 1.1) * k, 1.3 * k, 3.4 * k, i % 2 ? l : m, 0, y * k, 0)); K.noSh(sph(K, 0.6 * k, e, 0, 9.4 * k, 1.9 * k)); K.noSh(sph(K, 1 * k, e, 0, 17.6 * k, 0)); K.noSh(sph(K, 2 * k, glowM(0xffe0a0, 0.3), 0, 17.6 * k, 0));
      [-1, 1].forEach(s => { cyl(K, 1.6 * k, 2 * k, V(s * 2.6, 12, 0), V(s * 6.4, 16.6, 0), l); cyl(K, 2.4 * k, 2.2 * k, V(s * 5, 15.2, 0), V(s * 9, 19, 0), m); const p = box(K, 2.6 * k, 12 * k, 4 * k, m, s * 12 * k, 13.4 * k, 0.6 * k); p.rotation.z = s * 0.35; const p2 = box(K, 0.6 * k, 12.6 * k, 4.4 * k, l, s * 13.4 * k, 13.8 * k, 0.6 * k); p2.rotation.z = s * 0.35; cyl(K, 0.5 * k, 0.5 * k, V(s * 8, 15, 1.4), V(s * 7.4, 9.4, 3), l); [-1, 1].forEach(j => cone(K, 0.4 * k, V(s * 7.4 + j * 0.6, 9.4, 3), V(s * 7.2 + j * 1.1, 6.6, 4), l)); });
      K.beast(); return { top: 21 * k, ls: 5 };
    }
    if (/^무장 노예$/.test(n)) { const m = S(0x8a6a48, { metalness: 0.55, roughness: 0.35 }), l = S(0xc0a070, { metalness: 0.6 }), q = grp(K, 0, 13, 0); cyl(K, r * 0.55, r * 0.7, [0, 0, -r * 0.7], [0, 0, r * 0.3], m, q); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + 0.78, x = Math.cos(a), y = Math.sin(a); cyl(K, r * 0.16, r * 0.14, [x * r * 0.6, y * r * 0.6, r * 0.2], [x * r * 0.95, y * r * 0.95, r * 0.9], l, q); cone(K, r * 0.18, [x * r * 0.95, y * r * 0.95, r * 0.9], [x * r * 0.35, y * r * 0.35, r * 1.7], l, q); }); K.noSh(sph(K, r * 0.32, lit(0xd070ff, 1), 0, 0, r * 0.6, q)); anims.push(t => { q.position.y = 13 + Math.sin(t * 1.8 + ph); }); return { top: 24 }; }
    if (/^카프쿨루$/.test(n)) {
      const g = S(0x2f8a50, { roughness: 0.6 }), c = S(0x60b8a8, { roughness: 0.6 }), y = S(0xd8a838, { roughness: 0.55 }), w = S(0xd8cdb8, { roughness: 0.75 }), mt = S(0x6a6460, { metalness: 0.6, roughness: 0.35 }), bl = S(0x4a88b8, { roughness: 0.7, side: T.DoubleSide }), rd = S(0xb83a58, { roughness: 0.7, side: T.DoubleSide });
      [-1, 1].forEach(s => { box(K, 2.6 * k, 1.2 * k, 4 * k, mt, s * 3.4 * k, 0.6 * k, 0.6 * k); cyl(K, 1.3 * k, 1.8 * k, V(s * 3.4, 1, 0), V(s * 2.4, 7.6, 0), c); tor(K, 1.7 * k, 0.5 * k, y, s * 3 * k, 4 * k, 0); });
      cyl(K, 4.6 * k, 3 * k, V(0, 5.4, 0), V(0, 9, 0), y); box(K, 3 * k, 5 * k, 0.6 * k, w, 0, 6 * k, 3.6 * k); box(K, 2 * k, 4 * k, 0.8 * k, rd, 0, 6 * k, 3.7 * k); sph(K, 3.6 * k, mt, 0, 12 * k, 0, null, [1.1, 1.1, 0.85]); [10, 11.6, 13.2].forEach((h, i) => tor(K, 3.8 * k, 0.5 * k, i % 2 ? c : g, 0, h * k, 0, null, 1.35));
      const h = grp(K, 0, 17.6 * k, 1 * k); sph(K, 2.9 * k, g, 0, 0, 0, h, [1, 1.1, 1]); [-0.6, 0.6].forEach(a => { const o = tor(K, 2.9 * k, 0.45 * k, w, 0, 0, 0, h, 0); o.rotation.y = Math.PI / 2 + a; }); K.noSh(sph(K, 0.9 * k, S(0x20101a), 0, 0.2 * k, 2.5 * k, h)); cone(K, 0.9 * k, V(0, 2.8, 0), V(0, 6.2, 0), c, h); [[-1, rd], [1, bl]].forEach(([s, m]) => { const o = tor(K, 3.6 * k, 0.7 * k, m, s * 1.6 * k, 2 * k, -1.6 * k, h, 0.2); o.scale.z = 0.4; });
      [-1, 1].forEach(s => { sph(K, 2.1 * k, mt, s * 4.8 * k, 14.6 * k, 0); sph(K, 0.8 * k, mt, s * 6 * k, 16.6 * k, 0); cyl(K, 1.4 * k, 1.3 * k, V(s * 5, 14.4, 0), V(s * 8.4, 10.4, 1), c); tor(K, 1.5 * k, 0.45 * k, y, s * 7 * k, 12 * k, 0.6 * k, null, 1); cyl(K, 1.4 * k, 1.2 * k, V(s * 8.4, 10.4, 1), V(s * 9.6, 7, 4), y); sph(K, 1.3 * k, g, s * 9.6 * k, 6.8 * k, 4.2 * k); });
      const b = grp(K, -9.6 * k, 7 * k, 4.4 * k); cyl(K, 0.4 * k, 0.4 * k, V(0, -1.4, 0), V(0, 1.4, 0), mt, b); box(K, 3 * k, 0.6 * k, 0.8 * k, y, 0, 1.4 * k, 0, b); K.chain([V(-9.6, 8.6, 4.4), V(-10.2, 12, 5.4), V(-9.4, 15.4, 6.6), V(-10.6, 19, 8)], 0.9 * k, 0.4 * k, S(0xb8b0a0, { metalness: 0.75, roughness: 0.25 }));
      K.beast(); return { top: 25 * k, ls: 5 };
    }
    if (/^(초록|노란) 마력천$/.test(n)) { const c = K.C, m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, side: T.DoubleSide, roughness: 0.7 }), q = grp(K, 0, 0, 0), W = r * 0.9; for (let i = 0; i < 6; i++) { const o = box(K, W, 7, 0.8, m, 0, 11 + i * 6.6, Math.sin(i * 1.1) * 1.6, q); o.rotation.x = Math.cos(i * 1.1) * 0.22; } K.noSh(tor(K, r, 0.6, lit(c, 0.7), 0, 0.8, 0)); anims.push(t => { q.rotation.y = 0.35 * Math.sin(t * 0.9 + ph); }); return { top: 50 }; }
    return 0;
  });
})();
