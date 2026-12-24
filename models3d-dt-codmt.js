/* models3d-dt-codmt.js — 멸 어둠의 구름 격투전 · 상인 이야기 모형
 *   어둠의 구름(형태 거신 + 서 · 동 · 양 · 얼굴 · 아래 · 바람 · 어둠 · 십자 · 원 · 분산 · 응축 · 선회) — 형태 이름이 「거신」으로 시작할 때만 붙음(다른 공략의 어둠의 구름은 그대로)
 *   어둠에서 나타난 자(형태 구슬좌 · 구슬우 · 구슬둘 · 모임) · 영혼 손아귀 · 어둠의 가시덤불 · 어둠의 조각구름 · 어둠 구체 · 바람 구체 · 마안 · A/B/C파티 무리 · 「A파티 T2」 같은 다른 파티 말
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(형태는 이름:형태)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z (앞에서 볼 때 화면 오른쪽 = +x) */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  // 모형 도구: 길이는 모두 k 배
  const kit = (K, k) => { const { T, add, S, glowM } = K;
    const V = (x, y, z) => [x * k, y * k, z * k], grp = (x, y, z, par) => { const q = new T.Group(); q.position.set((x || 0) * k, (y || 0) * k, (z || 0) * k); (par || K.g).add(q); return q; };
    const cyl = (r0, r1, a, b, m, par, sg) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), sg || 10), m, a, b, par);
    const cone = (q, a, b, m, par, sg) => stick(K, new T.ConeGeometry(q * k, D(a, b), sg || 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 14), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const tor = (R, q, m, x, y, z, par, arc) => add(new T.TorusGeometry(R * k, q * k, 8, 36, arc || Math.PI * 2), m, x * k, y * k, z * k, par);
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.6 }, o || {})), lit = (c, i, o) => soft(c, Object.assign({ emissive: c, emissiveIntensity: i == null ? 0.7 : i }, o || {}));
    const gl = (c, o) => { const m = glowM(c, o); m.blending = T.NormalBlending; return m; }, chain = (ps, a, b, m, par) => K.chain(ps, a * k, b * k, m, par), two = f => [-1, 1].map(f);
    return { V, grp, cyl, cone, ball, box, tor, soft, lit, gl, chain, two, k }; };
  const PAWN = (K, Q, c, x, z, s, par) => { const { grp, cyl, ball, soft, V } = Q, g = grp(x, 0, z, par), mt = soft(c, { roughness: 0.45 }); g.scale.setScalar(s); cyl(5.6, 5.2, V(0, 0, 0), V(0, 1.6, 0), mt, g, 24); cyl(4.2, 2.6, V(0, 1.6, 0), V(0, 10.5, 0), mt, g, 18); ball(3.3, mt, 0, 13, 0, g); return g; };

  /* ================= 멸 어둠의 구름 격투전 ================= */
  window.JamMD.raid(function dtCod(K, n) {
    if (!/^(어둠의 구름:거신.*|어둠에서 나타난 자(:.*)?|영혼 손아귀|어둠의 가시덤불|어둠의 조각구름|어둠 구체|바람 구체|마안|[ABC]파티|[ABC]파티 [THD][1-4])$/.test(n)) return 0;
    const { T, anims, ph, r, eyeM } = K, nm = n.split(':')[0], fm = n.split(':')[1] || '';

    /* ── 다른 파티: 무리(작은 말 다섯) · 한 사람 */
    if (/^[ABC]파티$/.test(nm)) { const k = r / 10, Q = kit(K, k), c = { A: 0xe8485a, B: 0xffa030, C: 0x4aa8f0 }[nm[0]], g = Q.grp(0, 0, 0);
      [[0, -5], [-6, -1], [6, -1], [-3.6, 5.4], [3.6, 5.4]].forEach(([x, z], i) => PAWN(K, Q, [0x2f6fe4, 0x2e9e55, 0xd24545, 0xd24545, 0xd24545][i], x, z, 0.62, g)); const t = Q.tor(10.5, 0.5, Q.lit(c, 0.6), 0, 0.6, 0, g); t.rotation.x = Math.PI / 2; return { top: 14 * k, ls: 5 }; }
    if (/^[ABC]파티 /.test(nm)) { const k = r / 5, Q = kit(K, k), c = { A: 0xe8485a, B: 0xffa030, C: 0x4aa8f0 }[nm[0]], rc = { T: 0x7fa2e8, H: 0x7cc496, D: 0xe08c8c }[nm[4]]; PAWN(K, Q, rc, 0, 0, 0.9); const t = Q.tor(5.6, 0.7, Q.lit(c, 0.6), 0, 0.7, 0); t.rotation.x = Math.PI / 2; return { top: 17 * k, ls: 3.6 }; }

    /* ── 어둠의 구름: 풀빛 피부의 거대한 상반신 · 뒤로 뻗친 긴 은록 머리와 촉수 · 허리 아래는 소용돌이치는 어둠
       서 / 동 = 그쪽 손을 바닥에 댐 · 양 = 두 손을 듦 · 얼굴 = 손을 얼굴 앞에 · 아래 = 손을 늘어뜨림 */
    if (nm === '어둠의 구름') { const k = r / 8 * 0.98, Q = kit(K, k), { V, grp, cyl, cone, ball, box, tor, soft, lit, gl, chain, two } = Q;
      const sk = soft(0x6f9a78, { roughness: 0.45 }), sk2 = soft(0x3f6650, { roughness: 0.5 }), hr = soft(0xb8c8b4, { roughness: 0.5 }), hr2 = soft(0x6a8a72), cl = soft(0x201830, { roughness: 0.9 }), cl2 = soft(0x3a2858, { emissive: 0x2a1048, emissiveIntensity: 0.5 }), gd = soft(0xc0a050, { metalness: 0.4, roughness: 0.4 }), eye = eyeM(0xffe060), vio = lit(0x9a50f0, 0.8);
      const b = grp(0, 0, 0), low = /서|동/.test(fm.slice(2, 3));
      // 어둠의 소용돌이(하반신)
      const sw = [0, 1, 2, 3].map(i => { const g = grp(0, 0.8 + i * 1.25, 0, b); for (let j = 0; j < 8 - i; j++) { const a = j / (8 - i) * Math.PI * 2 + i * 0.5, q = 5.6 - i * 1.15; ball(1.9 - i * 0.18, (i + j) % 2 ? cl : cl2, Math.cos(a) * q, Math.sin(a * 3) * 0.25, Math.sin(a) * q * 0.85, g, [1.15, 0.7, 1]); } return g; }); ball(4.6, cl, 0, 2, 0, b, [1.1, 0.75, 1]);
      const up = grp(0, 5.2, 0, b); if (low) up.rotation.z = fm[2] === '서' ? 0.16 : -0.16;
      // 몸통 · 어두운 옷 · 금 장식
      cyl(1.7, 1.35, V(0, 0, 0), V(0, 2.6, 0.1), cl, up, 16); cyl(1.35, 2.15, V(0, 2.6, 0.1), V(0, 5.4, 0.1), cl, up, 16).scale.z = 0.72; ball(2.2, cl2, 0, 5.1, 0.1, up, [1, 0.62, 0.74]); two(s => { ball(1.05, sk, s * 2.35, 5.9, 0, up); box(0.28, 3.4, 0.24, gd, s * 0.8, 3.7, 1.42, up).rotation.z = s * 0.16; });
      cyl(0.62, 0.56, V(0, 5.8, 0.1), V(0, 7.1, 0.2), sk, up, 10); tor(0.75, 0.16, gd, 0, 6.3, 0.15, up).rotation.x = Math.PI / 2;
      // 머리 · 빛나는 눈 · 뒤로 뻗친 머리카락과 촉수
      const hd = grp(0, 8.1, 0.35, up); ball(1.28, sk, 0, 0, 0, hd, [0.9, 1.08, 0.95]); two(s => { K.noSh(ball(0.2, eye, s * 0.46, 0.08, 1.1, hd, [1.5, 0.7, 0.6])); chain([V(s * 0.5, 0.85, 0.5), V(s * 1.5, 1.7, 0.1), V(s * 2.2, 3.1, -0.4), V(s * 1.8, 4.3, -0.6)], 0.34, 0.1, sk2, hd); });
      const locks = []; for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 2.7, g = grp(0, 0.4, -0.3, hd), L = 5.6 + (i % 3) * 1.3; chain([V(Math.sin(a) * 0.8, 0.7, 0), V(Math.sin(a) * 2.6, 1.6 - Math.abs(a) * 0.8, -1.2), V(Math.sin(a) * (L * 0.72), 0.6 - Math.abs(a) * 1.5, -2.4), V(Math.sin(a) * L, 1.2 - Math.abs(a) * 1.9 + (i % 2), -2.6)], 0.62, 0.16, i % 2 ? hr : hr2, g); locks.push(g); } ball(1.35, hr, 0, 0.35, -0.3, hd, [1, 1, 1]);
      // 팔: 형태마다 손 자리
      const pose = { 서: [[-7.2, -4.4, 3.4], [4.6, 3.2, 1.6]], 동: [[-4.6, 3.2, 1.6], [7.2, -4.4, 3.4]], 양: [[-4.4, 10.2, 1.2], [4.4, 10.2, 1.2]], 얼: [[-1.2, 7.4, 2.9], [1.2, 7.0, 3.1]], 아: [[-4.0, -0.6, 2.2], [4.0, -0.6, 2.2]] }[fm[2]] || [[-4.6, 2.2, 2.2], [4.6, 2.2, 2.2]];
      const hands = two((s, i) => { const h = pose[i], sh = [s * 2.35, 5.9, 0], e = [(sh[0] + h[0]) / 2 + s * 1.1, (sh[1] + h[1]) / 2 - (h[1] > 6 ? -0.4 : 0.7), (sh[2] + h[2]) / 2 + 0.2]; cyl(0.72, 0.58, V(...sh), V(...e), sk, up, 10); ball(0.62, sk, ...e, up); cyl(0.6, 0.42, V(...e), V(...h), sk2, up, 10); ball(0.8, sk, ...h, up, [1, 0.8, 1]); [-0.6, -0.2, 0.2, 0.6].forEach(q => cone(0.2, V(h[0] + q * 0.8, h[1], h[2] + 0.3), V(h[0] + q * 1.3, h[1] - (h[1] > 6 ? -1.6 : 1.1), h[2] + 1.0), sk2, up, 5)); return h; });
      const gH = (i, c) => { K.noSh(ball(2.1, gl(c, 0.34), ...hands[i], up)); K.noSh(ball(1.3, gl(c, 0.4), ...hands[i], up)); };
      if (low) { gH(fm[2] === '서' ? 0 : 1, 0x60e0a0); } if (fm[2] === '양') { gH(0, 0xff6070); gH(1, 0xff6070); } if (fm[2] === '얼') { gH(0, 0xb060ff); gH(1, 0xb060ff); } if (fm[2] === '아') { gH(0, 0xffa040); gH(1, 0xffa040); }
      const halo = /바람/.test(fm) ? 0x40e090 : /어둠$/.test(fm) ? 0x8040e0 : 0; const spin = []; if (halo) [0, 1].forEach(i => { const t = tor(4.4 + i * 1.1, 0.24, lit(halo, 0.9), 0, 4.6 + i * 2, 0, up, 5); t.rotation.x = 1.45 + i * 0.2; spin.push(t); });
      // 머리 위 표시: 십자 · 원 · 구슬들 · 도는 화살
      const sg = grp(0, 19.4, 0, b), bad = lit(0xffa040, 0.9);
      if (fm === '거신십자') { box(7.4, 0.5, 1.9, bad, 0, 0, 0, sg); box(1.9, 0.5, 7.4, bad, 0, 0, 0, sg); }
      if (fm === '거신원') { const t = tor(3.0, 0.75, bad, 0, 0, 0, sg); t.rotation.x = Math.PI / 2; }
      if (fm === '거신분산') for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ball(0.75, vio, Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6, sg); }
      if (fm === '거신응축') { ball(1.9, vio, 0, 0, 0, sg); K.noSh(ball(2.8, gl(0xa060ff, 0.3), 0, 0, 0, sg)); }
      if (fm === '거신선회') two(s => { const t = tor(3.4, 0.45, bad, 0, 0, 0, sg, 2.2); t.rotation.x = Math.PI / 2; t.rotation.z = s > 0 ? 0 : Math.PI; const a = s > 0 ? 0 : Math.PI; cone(1.1, V(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4 + s * 0.6), V(Math.cos(a) * 3.4, 0, Math.sin(a) * 3.4 - s * 1.6), bad, sg, 8); });
      anims.push(t => { sw.forEach((g, i) => { g.rotation.y = t * (0.35 + i * 0.12) * (i % 2 ? -1 : 1) + ph; }); up.position.y = (5.2 + 0.14 * Math.sin(t * 1.3 + ph)) * k; locks.forEach((g, i) => { g.rotation.x = 0.07 * Math.sin(t * 1.1 + i * 0.8 + ph); g.rotation.z = 0.05 * Math.sin(t * 0.9 + i * 1.3 + ph); }); spin.forEach((x, i) => { x.rotation.z = t * (1.4 + i * 0.5); }); if (fm === '거신분산') sg.rotation.y = t * 0.9; if (fm === '거신선회') sg.rotation.y = -t * 1.2; });
      K.beast(); return { top: 21 * k, ls: r < 14 ? 5.4 : 7 }; }

    /* ── 어둠에서 나타난 자: 창백한 여인 모습의 그림자 · 긴 머리 · 양옆에 떠 있는 붉은 덩굴 촉수 · 구슬 형태 = 다음 공격 쪽 */
    if (nm === '어둠에서 나타난 자') { const k = r / 8 * 1.22, Q = kit(K, k), { V, grp, cyl, cone, ball, tor, soft, lit, gl, chain, two } = Q;
      const pl = soft(0xc8bcd8, { roughness: 0.5 }), dk = soft(0x2a1c40, { roughness: 0.7 }), hr = soft(0xd8d8e8), rd = soft(0x8a2a4a, { emissive: 0x4a0820, emissiveIntensity: 0.5 }), eye = eyeM(0xffd040), b = grp(0, 0, 0);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cone(1.0, V(Math.cos(a) * 1.2, 5.6, Math.sin(a) * 1.0), V(Math.cos(a) * 2.7, 0.5, Math.sin(a) * 2.4), dk, b, 5); } cyl(1.3, 0.85, V(0, 4.6, 0), V(0, 7.2, 0), dk, b, 14); cyl(0.85, 1.35, V(0, 7.2, 0), V(0, 9.4, 0), dk, b, 14).scale.z = 0.72;
      cyl(0.4, 0.36, V(0, 9.4, 0), V(0, 10.3, 0.05), pl, b); ball(0.92, pl, 0, 11.1, 0.1, b, [0.92, 1.1, 0.95]); two(s => { K.noSh(ball(0.15, eye, s * 0.33, 11.15, 0.95, b, [1.5, 0.7, 0.6])); cyl(0.4, 0.3, V(s * 1.45, 9.1, 0), V(s * 2.5, 7.0, 0.7), pl, b); cyl(0.3, 0.22, V(s * 2.5, 7.0, 0.7), V(s * 2.9, 5.4, 1.8), pl, b); ball(0.34, pl, s * 2.9, 5.3, 1.9, b); });
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; chain([V(Math.sin(a) * 0.6, 11.9, -0.3), V(Math.sin(a) * 1.5, 10.6, -1.0), V(Math.sin(a) * 1.9, 7.6, -1.3), V(Math.sin(a) * 2.4, 4.6, -1.4)], 0.42, 0.14, hr, b); }
      const tn = two(s => { const g = grp(s * 1.3, 8.6, -0.9, b); chain([V(0, 0, 0), V(s * 2.6, 2.4, -0.6), V(s * 4.6, 1.2, 0.4), V(s * 5.0, -1.8, 1.4)], 0.5, 0.16, rd, g); cone(0.45, V(s * 5.0, -1.6, 1.3), V(s * 5.1, -3.2, 2.0), rd, g, 6); return g; });
      // 앞 = +z 를 보고 섬 → 왼손 쪽 = +x, 오른손 쪽 = −x
      const orb = x => { K.noSh(ball(2.0, gl(0xb060ff, 0.36), x, 7.4, 1.2, b)); ball(1.2, lit(0xd8a0ff, 0.9), x, 7.4, 1.2, b); };
      if (fm === '구슬좌') orb(5.2); if (fm === '구슬우') orb(-5.2); if (fm === '구슬둘') { [5.2, -5.2].forEach(x => { K.noSh(ball(1.8, gl(0xff9040, 0.36), x, 7.4, 1.2, b)); ball(1.05, lit(0xffb060, 0.9), x, 7.4, 1.2, b); }); }
      const ry = []; if (fm === '모임') for (let i = 0; i < 6; i++) { const g = grp(0, 7.6, 0.4, b); g.rotation.y = i / 6 * Math.PI * 2; cone(0.4, V(0, 0, 5.4), V(0, 0, 1.6), lit(0xff60b0, 0.9), g, 6); ry.push(g); }
      anims.push(t => { b.position.y = 0.3 * k * (1 + Math.sin(t * 1.6 + ph)); tn.forEach((g, i) => { g.rotation.z = 0.12 * Math.sin(t * 1.4 + i * 1.6 + ph); }); ry.forEach((g, i) => { g.scale.setScalar(0.85 + 0.2 * Math.sin(t * 4 + i)); }); });
      K.beast(); return { top: 14 * k, ls: 5.2 }; }

    /* ── 영혼 손아귀: 땅에서 솟은 큰 보랏빛 손 */
    if (nm === '영혼 손아귀') { const k = r / 8 * 1.1, Q = kit(K, k), { V, grp, cyl, cone, ball, soft, chain } = Q, m1 = soft(0x5a34a0, { emissive: 0x2a1060, emissiveIntensity: 0.5 }), m2 = soft(0x8a60d8, { emissive: 0x4020a0, emissiveIntensity: 0.4 }), b = grp(0, 0, 0); ball(3.4, m1, 0, 0.2, 0, b, [1, 0.3, 1]); cyl(1.7, 1.3, V(0, 0, 0), V(0, 5, 0), m1, b, 12); ball(2.1, m2, 0, 6.4, 0, b, [1.15, 1, 0.6]);
      [-1.7, -0.6, 0.5, 1.6].forEach((x, i) => { chain([V(x, 7.4, 0), V(x * 1.35, 9.4 + (i % 2) * 0.4, 0.4), V(x * 1.5, 10.6 + (i % 2) * 0.4, 1.7)], 0.56, 0.4, m2, b); cone(0.36, V(x * 1.5, 10.5 + (i % 2) * 0.4, 1.6), V(x * 1.5, 10.1, 3.0), m1, b, 6); }); chain([V(-2.2, 5.8, 0.2), V(-3.8, 6.8, 0.8), V(-4.0, 8.0, 1.8)], 0.6, 0.36, m2, b); anims.push(t => { b.rotation.x = 0.1 * Math.sin(t * 2.4 + ph); }); return { top: 12 * k, ls: 5 }; }

    /* ── 어둠의 가시덤불: 가시 돋친 보랏빛 덩굴이 얽힌 덤불 */
    if (nm === '어둠의 가시덤불') { const k = r / 7, Q = kit(K, k), { V, grp, cone, ball, soft, lit, chain } = Q, m1 = soft(0x4a2068, { roughness: 0.8 }), m2 = soft(0x7a38a8, { emissive: 0x3a1060, emissiveIntensity: 0.4 }), b = grp(0, 0, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = 3.2 + (i % 3) * 0.9, h = 4 + (i % 4) * 1.1; chain([V(Math.cos(a) * 0.6, 0.3, Math.sin(a) * 0.6), V(Math.cos(a + 0.3) * q * 0.6, h * 0.7, Math.sin(a + 0.3) * q * 0.6), V(Math.cos(a + 0.7) * q, h, Math.sin(a + 0.7) * q), V(Math.cos(a + 1.1) * (q + 1.4), h * 0.35, Math.sin(a + 1.1) * (q + 1.4))], 0.5, 0.2, i % 2 ? m1 : m2, b); cone(0.3, V(Math.cos(a + 0.7) * q, h, Math.sin(a + 0.7) * q), V(Math.cos(a + 0.7) * (q + 0.7), h + 1.5, Math.sin(a + 0.7) * (q + 0.7)), m2, b, 5); } K.noSh(ball(1.3, lit(0xd070ff, 0.9), 0, 3.2, 0, b)); anims.push(t => { b.rotation.y = 0.08 * Math.sin(t * 1.2 + ph); }); return { top: 8 * k, ls: 4.6 }; }

    /* ── 어둠의 조각구름: 떠 있는 어두운 구름 덩이 · 가운데 보랏빛 눈부신 틈 */
    if (nm === '어둠의 조각구름') { const k = r / 8, Q = kit(K, k), { grp, ball, soft, lit } = Q, m1 = soft(0x2a2040, { roughness: 0.95 }), m2 = soft(0x4a3a78, { roughness: 0.9 }), b = grp(0, 7, 0); [[0, 0, 0, 3.6], [-3.2, -0.4, 0.4, 2.6], [3.2, -0.2, 0.2, 2.7], [-1.4, 1.9, -0.6, 2.4], [1.8, 1.7, 0.4, 2.2], [0.4, -1.8, 0.9, 2.2]].forEach(([x, y, z, q], i) => ball(q, i % 2 ? m2 : m1, x, y, z, b, [1.15, 0.85, 1])); K.noSh(ball(1.5, lit(0xc080ff, 1), 0, 0, 3.0, b, [1.6, 0.6, 0.6])); anims.push(t => { b.position.y = (7 + 0.5 * Math.sin(t * 1.5 + ph)) * k; }); return { top: 12 * k, ls: 5 }; }

    /* ── 어둠 구체 · 바람 구체 */
    if (nm === '어둠 구체' || nm === '바람 구체') { const k = r / 8, Q = kit(K, k), { grp, ball, tor, soft, lit, gl } = Q, w = nm === '바람 구체', b = grp(0, 7.5, 0); ball(4.2, w ? lit(0x58d8a0, 0.5) : soft(0x140c24, { roughness: 0.3, emissive: 0x2a1060, emissiveIntensity: 0.7 }), 0, 0, 0, b); K.noSh(ball(5.4, gl(w ? 0x80f0c0 : 0x8040e0, 0.24), 0, 0, 0, b)); const rs = [0, 1, 2].map(i => { const t = tor(5.6 + i * 0.5, 0.26, lit(w ? 0xc0ffe0 : 0xa060ff, 0.8), 0, 0, 0, b, w ? 4.2 : 5.6); t.rotation.set(1.1 + i * 0.5, i * 1.2, 0); return t; }); anims.push(t => { rs.forEach((x, i) => { x.rotation.z = t * (w ? 2.4 : -1.1) * (1 + i * 0.3); }); b.position.y = (7.5 + 0.4 * Math.sin(t * 1.8 + ph)) * k; }); return { top: 14 * k, ls: 5 }; }

    /* ── 마안: 떠 있는 커다란 눈 */
    if (nm === '마안') { const k = r / 8, Q = kit(K, k), { grp, ball, soft, lit, tor } = Q, b = grp(0, 7, 0); ball(4.4, soft(0x5a1828, { roughness: 0.7 }), 0, 0, -0.6, b); ball(3.7, soft(0xf0e8e0, { roughness: 0.3 }), 0, 0, 0.9, b); ball(1.9, lit(0xe02838, 0.8), 0, 0, 3.4, b, [1, 1, 0.6]); K.noSh(ball(0.8, soft(0x100408), 0, 0, 4.4, b, [0.6, 1.5, 0.5])); const t0 = tor(4.7, 0.5, soft(0x3a0c18), 0, 0, 0.6, b); anims.push(t => { b.position.y = (7 + 0.4 * Math.sin(t * 1.4 + ph)) * k; t0.scale.y = 1 - 0.05 * Math.sin(t * 2 + ph); }); return { top: 13 * k, ls: 5 }; }
    return 0;
  });
})();
