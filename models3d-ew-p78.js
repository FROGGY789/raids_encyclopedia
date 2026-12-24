/* models3d-ew-p78.js — 효월 레이드 판데모니움 연옥편 3 · 4 모형 (아그디스티스와 열매에서 나온 생물 · 헤파이스토스 네 모습 · 염령조 · 염령사 · 고르곤)
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음 · 「이름:모습」 = 공략의 md
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function ewp78(K, n) {
    if (!/^(아그디스티스|덜 자란 이오|덜 자란 스팀팔로스 괴조|덜 자란 미노타우로스|생명의 열매:(이빨|눈|비늘)|헤파이스토스(:(뱀|켄타우로스|후반))?|헤파이스토스의 환영(:후반)?|염령조:불사조|염령사|고르곤(:돌)?)$/.test(n)) return 0;
    const { T, g, add, S, glowM, eyeM, anims, ph, r } = K; let k = r / 14;
    const V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), 9), m, a, b, par);
    const cone = (q, a, b, m, par) => stick(K, new T.ConeGeometry(q * k, D(a, b), 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 13), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.65 }, o || {}));
    const lit = (c, o) => K.lit(c, o), two = f => [-1, 1].map(f);
    const fire = (c, o) => { const m = glowM(c, o); m.blending = T.NormalBlending; return m; };
    const torus = (R, q, m, x, y, z, par, rx, ry) => { const o = add(new T.TorusGeometry(R * k, q * k, 7, 26), m, x * k, y * k, z * k, par); o.rotation.set(rx || 0, ry || 0, 0); return o; };
    // 깃 날개: 뼈대 + 깃 (sx 쪽 · 뿌리 자리 · 길이 L · 위로 up)
    const wing = (par, sx, x, y, z, L, up, fm, bm, N) => { const w = grp(K, sx * x * k, y * k, z * k, par), tip = [sx * L, L * up, -L * 0.28], mid = [sx * L * 0.5, L * up * 0.85 + 1.4, -L * 0.06];
      cyl(0.6, 0.42, V(0, 0, 0), V(...mid), bm, w); cone(0.42, V(...mid), V(...tip), bm, w);
      for (let i = 0; i < N; i++) { const u = (i + 0.6) / N, a = u < 0.5 ? mid.map(v => v * u / 0.5) : mid.map((v, j) => v + (tip[j] - v) * (u - 0.5) / 0.5), len = L * 0.5 + L * 0.3 * Math.sin(u * 3), dx = sx * (0.1 + u * 0.78), dy = -(0.94 - u * 0.55), dl = Math.hypot(dx, dy);
        const f = stick(K, new T.ConeGeometry(L * 0.08 * k, len * k, 4), fm, V(...a), V(a[0] + dx / dl * len, a[1] + dy / dl * len, a[2] - len * 0.18), w); f.scale.z = 0.25; f.castShadow = i % 2 === 0; } return w; };
    // 뱀 머리: 납작한 삼각 머리 · 노란 눈 · 송곳니
    const snakeHead = (par, x, y, z, q, m, ec) => { const h = grp(K, x * k, y * k, z * k, par); ball(q, m, 0, 0, 0, h, [1, 0.62, 1.25]); ball(q * 0.7, m, 0, -0.1 * q, q * 1.05, h, [0.95, 0.6, 1]); two(sx => { K.noSh(ball(q * 0.2, eyeM(ec || 0xffe040), sx * q * 0.55, q * 0.36, q * 0.85, h)); cone(q * 0.1, V(sx * q * 0.35, -q * 0.3, q * 1.5), V(sx * q * 0.33, -q * 0.95, q * 1.55), S(0xf0e8d8), h); }); return h; };

    /* ── 아그디스티스: 허공에 뜬 거대한 나무 · 붉은 눈들 · 이빨 난 입 둘 · 손 모양 가지 둘 · 늘어진 뿌리 */
    if (n === '아그디스티스') { k *= 1.15; const wd = soft(0x7a6672, { roughness: 0.85 }), dk = soft(0x56434f, { roughness: 0.9 }), pl = soft(0xa89cae, { roughness: 0.8 }), th = S(0xe8e0d4), red = lit(0xff2a30, 1), b = grp(K, 0, 0, 0);
      const lf = [0x5a7a30, 0x6f8a3a, 0x8a6a34, 0x486a2c].map(c => S(c, { roughness: 0.95 }));
      // 잎 무더기
      [[0, 52, -4, 17, 0], [-19, 47, -5, 14, 1], [19, 47, -5, 14, 1], [-33, 40, -6, 10, 0], [33, 40, -6, 10, 0], [-9, 44, 3, 10, 2], [10, 45, 3, 10, 2], [-24, 38, 1, 8, 3], [24, 38, 1, 8, 3], [0, 60, -6, 12, 3]].forEach(([x, y, z, q, c]) => { const o = add(new T.IcosahedronGeometry(q * k, 1), lf[c], x * k, y * k, z * k, b); o.scale.set(1.12, 0.74, 0.9); o.rotation.y = x; });
      // 몸통(얼굴 덩어리) · 위로 뻗은 줄기
      ball(11, wd, 0, 24, 0, b, [1.05, 1.12, 0.9]); ball(7, dk, -6, 27, 5, b, [1, 0.8, 0.9]); ball(6.4, dk, 6.4, 19, 5.4, b, [1, 0.8, 0.9]);
      [[-7, -12, 40], [-3, -4, 43], [2, 4, 43], [7, 13, 40], [-10, -22, 38], [10, 22, 38]].forEach(([x, x2, y]) => K.chain([V(x, 30, 0), V((x + x2) / 2, 35, -1), V(x2, y, -3)], 2 * k, 1 * k, wd, b));
      // 붉은 눈
      [[1.4, 30, 9.8, 1.7, 2.3], [7.6, 27.4, 8.6, 2.1, 2.2], [-4.6, 20, 10.2, 1.9, 1.4], [0.2, 23, 11, 1.3, 1.2], [9.6, 34, 6, 1.2, 1.6]].forEach(([x, y, z, w, h]) => { K.noSh(ball(1, red, x, y, z, b, [w, h, 0.8])); K.noSh(ball(0.5, eyeM(0x20060a), x, y, z + 0.75, b)); });
      // 이빨 난 입 둘
      [[-6.4, 27, 11.2, -0.65], [6.6, 18.6, 11, 0.7]].forEach(([x, y, z, a]) => { const mo = grp(K, x * k, y * k, z * k, b); mo.rotation.z = a; ball(1, eyeM(0x140810), 0, 0, -0.5, mo, [4.4, 1.25, 1]); for (let i = 0; i < 6; i++) { const q = -3.6 + i * 1.44; cone(0.55, V(q, 1.1, 0.3), V(q + 0.3, -0.35, 0.6), th, mo); cone(0.55, V(q + 0.7, -1.1, 0.3), V(q + 0.4, 0.35, 0.6), th, mo); } });
      // 가운데 사람 모습(여인)
      ball(1.05, pl, 2.4, 26.6, 11.2, b, [0.85, 1.1, 0.9]); cyl(0.9, 0.7, V(2.2, 25.6, 11), V(1.8, 23, 10.8), pl, b); two(sx => cone(0.35, V(2.4 + sx * 0.6, 27.4, 11), V(2.4 + sx * 1.7, 29.4, 10.6), pl, b));
      // 손 모양 가지 둘 (앞으로 내밂)
      const arms = two(sx => { const A = grp(K, sx * 9 * k, 25 * k, 0, b); K.chain([V(0, 0, 0), V(sx * 9, -3, 2), V(sx * 17, -5, 5), V(sx * 22, -3, 9)], 3.4 * k, 2 * k, wd, A); K.chain([V(0, 4, -1), V(sx * 10, 3, 0), V(sx * 18, 1, 4), V(sx * 22, -2, 8)], 2.2 * k, 1.4 * k, dk, A);
        ball(2.8, pl, sx * 22, -3, 9, A, [1.2, 0.9, 1]); [[-6, 15, 1], [-1.6, 18, 0], [3.4, 17, 0], [7.2, 12, 1]].forEach(([x, y, z]) => { const m0 = [sx * 22 + x * 0.55, -3 + y * 0.5, 9.6 + z]; cyl(1.3, 0.95, V(sx * 22 + x * 0.25, -2.4, 9.2), V(...m0), pl, A); cone(0.95, V(...m0), V(sx * 22 + x, -3 + y, 10 + z), pl, A); cone(0.5, V(...m0), V(m0[0] + sx * 2.6, m0[1] + 2.6, m0[2] + 1), pl, A); });
        [-1, 1].forEach(q => cone(1.1, V(sx * 22, -4, 9.6), V(sx * 22 + q * 8, -7.4, 11), pl, A)); return A; });
      // 늘어진 뿌리
      for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), L = 7 + (i % 3) * 3; K.chain([V(x * 6, 16, z * 5), V(x * 9.5, 11, z * 8), V(x * 10.5, 11 - L * 0.6, z * 9), V(x * (8 + (i % 2) * 5), 8 - L, z * (8 + (i % 2) * 3))], 1.7 * k, 0.4 * k, i % 2 ? dk : wd, b); }
      anims.push(t => { b.position.y = 0.8 * k * Math.sin(t * 0.8 + ph); arms.forEach((A, i) => { A.rotation.x = 0.07 * Math.sin(t * 0.9 + i * 1.7); A.rotation.z = (i ? 1 : -1) * 0.04 * Math.sin(t * 1.1 + ph); }); });
      K.beast(); return { top: 62 * k, ls: 7 }; }

    /* ── 생명의 열매: 노란 알 (이빨 = 미노타우로스 · 눈 = 이오 · 비늘 = 괴조) */
    if (/^생명의 열매/.test(n)) { k = Math.max(r, 5) / 14 * 1.5; const m = soft(0xe0a630, { roughness: 0.4 }), dk = soft(0xb07a1c), b = grp(K, 0, 9 * k, 0); ball(6, m, 0, 0, 0, b, [1, 1.16, 1]); cone(1.4, V(0, 6, 0), V(0.4, 10.4, 0), m, b);
      if (/이빨/.test(n)) { K.noSh(ball(1, eyeM(0x4a1c14), 0, -0.6, 5.1, b, [3.6, 1.8, 0.9])); for (let i = 0; i < 6; i++) { box(1, 1.3, 0.6, S(0xfaf6ec), -2.7 + i * 1.08, 0.2, 5.7 - Math.abs(i - 2.5) * 0.25, b); box(1, 1.3, 0.6, S(0xfaf6ec), -2.7 + i * 1.08, -1.4, 5.7 - Math.abs(i - 2.5) * 0.25, b); } }
      else if (/눈/.test(n)) { ball(2.3, S(0xfaf6ec), 0, 0.6, 4.3, b); K.noSh(ball(1.1, eyeM(0x2a1a3a), 0, 0.6, 6, b)); two(sx => { ball(1.2, S(0xfaf6ec), sx * 4.1, -1.8, 3.3, b); K.noSh(ball(0.6, eyeM(0x2a1a3a), sx * 4.6, -1.8, 4, b)); }); }
      else { for (let j = 0; j < 5; j++) { const y = -4.6 + j * 2.2, R = 6.05 * Math.sqrt(Math.max(0.05, 1 - Math.pow(y / 7, 2))); const o = add(new T.TorusGeometry(R * k, 0.42 * k, 6, 26), dk, 0, y * k, 0, b); o.rotation.x = Math.PI / 2; } }
      const h = K.noSh(ball(7.8, fire(0xffc040, 0.14), 0, 0, 0, b)); anims.push(t => { b.position.y = (9 + 0.6 * Math.sin(t * 2 + ph)) * k; b.rotation.z = 0.06 * Math.sin(t * 3 + ph); h.scale.setScalar(1 + 0.06 * Math.sin(t * 4)); }); return { top: 20 * k, ls: 4.2 }; }

    // 네발 짐승 뼈대
    const quad = (m, hm, o = {}) => { const q = o.q || 1, b = grp(K, 0, 0, 0); ball(4.2 * q, m, 0, 8.6 * q, -3 * q, b, [0.9, 0.95, 1.15]); ball(4.8 * q, m, 0, 9.4 * q, 2.6 * q, b, [0.95, 1, 1]); [[3, 3.4], [3, -5]].forEach(([x, z]) => two(sx => { cyl(1.3 * q, 0.9 * q, V(sx * x * q, 7 * q, z * q), V(sx * (x + 0.3) * q, 3.4 * q, (z - 0.4) * q), m, b); cyl(0.85 * q, 0.75 * q, V(sx * (x + 0.3) * q, 3.4 * q, (z - 0.4) * q), V(sx * x * q, 0.9 * q, (z + 0.2) * q), m, b); cyl(1 * q, 1.15 * q, V(sx * x * q, 1 * q, (z + 0.2) * q), V(sx * x * q, 0, (z + 0.3) * q), hm, b); })); return b; };
    /* ── 덜 자란 이오: 번개를 두른 암소 */
    if (n === '덜 자란 이오') { k = Math.max(r, 7) / 14 * 1.75; const m = soft(0x8a7ab0), hn = soft(0x2e2438), b = quad(m, hn), h = grp(K, 0, 12 * k, 7 * k, b), el = lit(0xc8a0ff, 0.95); ball(2.6, m, 0, 0, 0.6, h, [0.9, 0.9, 1.2]); ball(1.7, soft(0xb8a8d0), 0, -1.2, 3.4, h, [1, 0.8, 1]); two(sx => { K.noSh(ball(0.42, eyeM(0xffe070), sx * 1.6, 0.7, 2.4, h)); K.chain([V(sx * 1.4, 1.8, 0), V(sx * 4, 3, 0.4), V(sx * 4.6, 6, 1.4)], 0.8 * k, 0.2 * k, hn, h); cone(0.8, V(sx * 2, 0.8, -0.2), V(sx * 4.6, -0.2, -0.6), m, h); });
      K.chain([V(0, 10, -7.4), V(0.6, 7, -9.4), V(0, 4, -9)], 0.5 * k, 0.3 * k, hn, b); const Z = [0, 1, 2].map(i => { const p = [0, 1, 2, 3, 4].map(j => { const a = i * 2.1 + j * 0.45; return V(Math.sin(a) * 7 + (j % 2 ? 1 : -1), 6 + j * 1.9, Math.cos(a) * 7); }); return K.noSh(K.chain(p, 0.22 * k, 0.12 * k, el, b)); }); anims.push(t => { Z.forEach((o, i) => { if (o) o.visible = Math.sin(t * 9 + i * 2.4 + ph) > -0.2; }); h.rotation.x = 0.08 * Math.sin(t * 1.4 + ph); }); K.beast(); return { top: 20 * k, ls: 4.4 }; }
    /* ── 덜 자란 미노타우로스: 도끼 든 소머리 거한 */
    if (n === '덜 자란 미노타우로스') { k = Math.max(r, 7) / 14 * 1.7; const m = soft(0x8a4a3a), fur = soft(0x4a2a24), hn = soft(0xe0d0b0), b = grp(K, 0, 0, 0); two(sx => { cyl(1.8, 1.3, V(sx * 1.8, 8, 0), V(sx * 2.5, 4.2, 0.9), fur, b); cyl(1.2, 0.8, V(sx * 2.5, 4.2, 0.9), V(sx * 2.4, 0.8, -0.3), fur, b); ball(1.1, soft(0x2a1a18), sx * 2.4, 0.6, 0.5, b, [1, 0.6, 1.3]); });
      ball(4, m, 0, 12.6, 0.4, b, [1.15, 0.95, 0.8]); cyl(2.6, 2.2, V(0, 11, 0), V(0, 7.6, 0), m, b); ball(3, fur, 0, 15, -0.8, b, [1.2, 0.7, 0.8]); const h = grp(K, 0, 16.4 * k, 1.8 * k, b); ball(2, fur, 0, 0, 0, h, [0.95, 1, 1.05]); ball(1.35, m, 0, -0.8, 2, h, [1, 0.8, 0.95]); two(sx => { K.noSh(ball(0.36, eyeM(0xff4030), sx * 0.95, 0.4, 1.8, h)); K.chain([V(sx * 1.4, 1.2, 0), V(sx * 4, 1.8, 0.2), V(sx * 4.8, 4.8, 0.9)], 0.75 * k, 0.18 * k, hn, h); });
      two(sx => { ball(1.7, m, sx * 4.6, 13.8, 0, b); cyl(1.4, 1.1, V(sx * 4.6, 13.6, 0), V(sx * 6, 10, 1), m, b); cyl(1.1, 0.8, V(sx * 6, 10, 1), V(sx * 5.8, 7, 3.6), m, b); ball(1, m, sx * 5.8, 6.8, 3.8, b); });
      cyl(0.4, 0.4, V(5.8, 1.6, 5), V(5.8, 17, 3.4), soft(0x5a3a22), b); two(s => { const a = add(new T.CylinderGeometry(3.4 * k, 3.4 * k, 0.5 * k, 16, 1, false, 0, Math.PI), S(0xa0a4b0, { metalness: 0.6, roughness: 0.35 }), (5.8 + s * 0.4) * k, 15 * k, 3.6 * k, b); a.rotation.set(Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 'XYZ'); });
      anims.push(t => { h.rotation.y = 0.14 * Math.sin(t * 0.8 + ph); b.scale.y = 1 + 0.012 * Math.sin(t * 1.7 + ph); }); K.beast(); return { top: 22 * k, ls: 4.4 }; }
    /* ── 덜 자란 스팀팔로스 괴조: 쇠 깃을 단 큰 새 (부리가 가리키는 쪽으로 돌진) */
    if (n === '덜 자란 스팀팔로스 괴조') { k = Math.max(r, 7) / 14 * 1.7; const m = soft(0x3e6a6a), fm = S(0xb08a4a, { metalness: 0.5, roughness: 0.4, side: T.DoubleSide }), bk = soft(0xe0a030), b = grp(K, 0, 8 * k, 0); ball(3.6, m, 0, 0, -0.6, b, [0.9, 0.95, 1.4]); K.chain([V(0, 1.4, 3), V(0, 4, 4.8), V(0, 6, 6)], 1.7 * k, 1.1 * k, m, b); ball(1.8, m, 0, 6.6, 6.6, b, [0.9, 0.95, 1.15]); cone(0.95, V(0, 6.4, 8), V(0, 5, 12.6), bk, b); two(sx => K.noSh(ball(0.38, eyeM(0xff5030), sx * 1.05, 7.2, 7.7, b))); [0, 1, 2].forEach(i => cone(0.45, V(0, 8, 6 - i), V(0, 10.6 - i * 0.4, 3.4 - i * 1.4), fm, b));
      const W = two(sx => wing(b, sx, 2.4, 1.4, -0.4, 11, 0.42, fm, m, 9)); two(sx => { cyl(0.7, 0.5, V(sx * 1.4, -2.6, 0), V(sx * 1.7, -5.6, 1), bk, b); [-0.6, 0, 0.6].forEach(d => cone(0.28, V(sx * 1.7, -5.8, 1), V(sx * 1.7 + d * 1.6, -7.6, 3), bk, b)); }); [-1, 0, 1].forEach(i => { const f = cone(0.9, V(i * 0.6, 0, -4.6), V(i * 3, -1, -11.4), fm, b); f.scale.z = 0.35; });
      anims.push(t => { b.position.y = (8 + 0.5 * Math.sin(t * 2.4 + ph)) * k; W.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.22 * Math.sin(t * 3.2 + ph); }); }); K.beast(); return { top: 20 * k, ls: 4.4 }; }

    /* ── 헤파이스토스: 붉은 살 · 검은 갑각 다리 · 쇠사슬 · 분홍 머리 · 오른팔의 긴 뿔칼 · 찢어진 옷자락 */
    const HP = /^헤파이스토스/.test(n);
    if (HP && !/후반/.test(n)) { const gh = /환영/.test(n), sn = /:뱀/.test(n), ct = /:켄타/.test(n); k *= 1.5; const G = c => K.ghostM(c), bk = gh ? G(0x5a4aa8) : soft(0x26222c, { roughness: 0.45 }), fl = gh ? G(0x8a6ae0) : soft(0xb0625a), dkf = gh ? G(0x6a50c0) : soft(0x6a2c2c), hr = gh ? G(0xb8a0ff) : soft(0xe88a84), ch = gh ? G(0xb0b0ff) : S(0xb0aca8, { metalness: 0.65, roughness: 0.35 }), cl = gh ? G(0x7060c0) : S(0x4a4048, { side: T.DoubleSide, flatShading: false, roughness: 0.85 }), sc = gh ? G(0x6a50c0) : soft(0x3a6a3e, { roughness: 0.4 }), b = grp(K, 0, 0, 0);
      const Y = ct ? 7.4 : 0, u = grp(K, 0, Y * k, ct ? 5.2 * k : 0, b);
      if (ct) { // 켄타우로스: 검은 말 몸
        const hb = grp(K, 0, 0, 0, b); ball(5, bk, 0, 10.6, 3.6, hb, [0.95, 1.05, 1]); ball(5, bk, 0, 10.4, -6, hb, [0.95, 1, 1.05]); cyl(4.4, 4.4, V(0, 10.4, 3), V(0, 10.4, -5.6), bk, hb);
        const legs = []; [4.6, -7.4].forEach(z => two(sx => { const L = grp(K, sx * 3.4 * k, 9 * k, z * k, hb); cyl(1.9, 1.3, V(0, 0, 0), V(sx * 0.6, -4, z > 0 ? 0.6 : -0.8), bk, L); cyl(1.2, 0.9, V(sx * 0.6, -4, z > 0 ? 0.6 : -0.8), V(sx * 0.4, -7.6, 0), dkf, L); cyl(1.3, 1.7, V(sx * 0.4, -7.4, 0), V(sx * 0.4, -9, 0.3), ch, L); torus(1.5, 0.28, ch, sx * 0.5, -5, 0, L, Math.PI / 2); legs.push(L); }));
        K.chain([V(0, 12, -10.4), V(0, 10, -14), V(1, 5, -16)], 1.3 * k, 0.4 * k, hr, hb); anims.push(t => legs.forEach((L, i) => { L.rotation.x = 0.07 * Math.sin(t * 2 + i * 1.6 + ph); }));
      } else { two(sx => { cyl(1.75, 1.25, V(sx * 1.4, 8.6, 0), V(sx * 2.4, 4.8, 1.2), bk, u); cyl(1.2, 0.8, V(sx * 2.4, 4.8, 1.2), V(sx * 2.2, 1.2, -0.4), bk, u); ball(1.1, dkf, sx * 2.2, 0.8, 0.5, u, [1, 0.65, 1.5]); [-0.6, 0, 0.6].forEach(d => cone(0.3, V(sx * 2.2 + d, 0.8, 1.6), V(sx * 2.2 + d * 1.5, 0.1, 3.4), bk, u)); torus(1.5, 0.26, ch, sx * 2.35, 5, 1, u, 1.2); torus(1.1, 0.24, ch, sx * 2.3, 2.4, 0.1, u, 1.5); });
        for (let i = 0; i < 7; i++) { const a = Math.PI * (0.42 + i * 0.193), x = Math.sin(a), z = Math.cos(a), f = cone(1.7, V(x * 3.6, 1.2 + (i % 3) * 0.9, z * 3.8 - 0.4), V(x * 1.7, 9.4, z * 1.4), cl, u); f.scale.z = 0.4; } }
      // 상체
      ball(3.4, fl, 0, 13.6, 0.2, u, [1.12, 0.92, 0.78]); cyl(2.5, 2.1, V(0, 12.4, 0.1), V(0, 8.4, 0), dkf, u); two(sx => { ball(1.4, fl, sx * 1.35, 14, 2, u, [1.05, 0.75, 0.55]); for (let i = 0; i < 3; i++) cone(0.4, V(sx * 2.4, 12.2 - i * 1.2, 1.3), V(sx * 0.7, 11.2 - i * 1.2, 2.3), bk, u); });
      if (!gh) for (let i = 0; i < 3; i++) K.noSh(ball(0.5, lit(0x4a90ff, 0.9), 2.3 + i * 0.5, 14.6 - i * 0.9, 1.7 - i * 0.2, u, [1, 1.2, 0.6]));
      [8.6, 9.6].forEach((y, i) => torus(2.45, 0.3, ch, 0, y, 0, u, Math.PI / 2 + (i ? 0.14 : -0.1))); const sash = torus(3.5, 0.26, ch, 0, 12.2, 0, u, Math.PI / 2 - 0.1, 0.62); sash.scale.set(1, 0.85, 1);
      cyl(0.95, 0.85, V(0, 15.6, 0.2), V(0, 17, 0.5), fl, u); const hd = grp(K, 0, 18.2 * k, 0.7 * k, u); ball(1.5, gh ? fl : soft(0xd89a90), 0, 0, 0, hd, [0.86, 1.08, 0.95]); ball(1.62, hr, 0, 0.35, -0.4, hd, [0.98, 1, 1]); two(sx => { K.noSh(ball(0.18, eyeM(gh ? 0xffffff : 0x2a3a6a), sx * 0.5, 0.05, 1.42, hd)); cone(0.55, V(sx * 1.2, 0.8, 0.3), V(sx * 1.8, -2.4, 0.7), hr, hd); }); for (let i = 0; i < 4; i++) cone(0.5, V((i - 1.5) * 0.7, 0.8, -0.9), V((i - 1.5) * 1.3, -2.6, -1.9), hr, hd);
      // 어깨 뿔 · 팔
      const armG = two(sx => { const A = grp(K, sx * 3.7 * k, 14.6 * k, 0, u); ball(1.75, bk, 0, 0, 0, A, [1.1, 1, 1]); cone(0.7, V(sx * 0.6, 0.8, -0.4), V(sx * 1.8, 4 + (sx > 0 ? 1.4 : 0), -1.4), dkf, A);
        if (sn) { // 팔 대신 뱀 다발
          [[3, 3.4, 6, 1.1], [6.2, 0.4, 5.4, 1.25], [5, -4, 4.4, 1.05], [7.6, 4, 1.4, 1]].forEach(([x, y, z, q], i) => { const s = grp(K, 0, 0, 0, A); K.chain([V(0, 0, 0), V(sx * x * 0.45, y * 0.2 - 1.6, z * 0.35), V(sx * x * 0.85, y * 0.65, z * 0.6), V(sx * x, y, z)], 1.15 * k, 0.75 * k, sc, s); snakeHead(s, sx * x, y, z + 0.6, q, sc, 0xffe040); anims.push(t => { s.rotation.x = 0.13 * Math.sin(t * 2.1 + i * 1.7 + sx); s.rotation.y = 0.12 * Math.sin(t * 1.6 + i * 2.1 + ph); }); });
        } else { const e = [sx * 2.2, -3.8, 0.8], w = [sx * 2.6, -6.4, 3.6]; cyl(1.35, 1.1, V(0, 0, 0), V(...e), bk, A); cyl(1.15, 0.8, V(...e), V(...w), dkf, A); ball(1, fl, ...w, A); [-0.7, -0.2, 0.3, 0.8].forEach(d => cone(0.24, V(w[0] + d, w[1] - 0.3, w[2] + 0.5), V(w[0] + d * 1.5, w[1] - 2, w[2] + 2.2), bk, A)); if (sx > 0) { [0.25, 0.5, 0.75].forEach(q => torus(1.5, 0.34, ch, e[0] + (w[0] - e[0]) * q, e[1] + (w[1] - e[1]) * q, e[2] + (w[2] - e[2]) * q, A, -0.75)); K.chain([V(e[0], e[1], e[2] - 0.6), V(e[0] + 1, e[1] + 2.4, e[2] - 4.4), V(e[0] + 0.8, e[1] + 7, e[2] - 7)], 1 * k, 0.15 * k, bk, A); } }
        return A; });
      anims.push(t => { u.position.y = (Y + 0.12 * Math.sin(t * 1.5 + ph)) * k; hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); if (!sn) armG.forEach((A, i) => { A.rotation.x = 0.07 * Math.sin(t * 1.2 + i * 2 + ph); }); });
      K.beast(); return { top: (21 + Y) * k, ls: 6 }; }

    /* ── 헤파이스토스(후반): 두건 쓴 긴 붉은 얼굴 · 눈이 박힌 살 몸 · 검은 깃 날개 · 거대한 검은 손톱 */
    if (HP) { const gh = /환영/.test(n); k *= gh ? 1.35 : 1.7; const G = c => K.ghostM(c), fl = gh ? G(0x9a5ad0) : soft(0x9a3a38), dkf = gh ? G(0x6a40b0) : soft(0x5a2228), gy = gh ? G(0x8080c8) : S(0x5c5a62, { side: T.DoubleSide, flatShading: false, roughness: 0.9 }), bk = gh ? G(0x5a4aa8) : soft(0x1e1c24, { roughness: 0.4 }), fm = gh ? G(0x7060c0) : S(0x34384c, { side: T.DoubleSide, roughness: 0.7 }), gl = lit(gh ? 0xffffff : 0xff4030, 0.95), b = grp(K, 0, 0, 0);
      ball(5.6, fl, 0, 9, 0, b, [1.25, 0.95, 0.95]); ball(3.8, dkf, -5, 9.6, 1.4, b); ball(3.8, dkf, 5, 9.6, 1.4, b); [[-5.4, 10, 4.6, 1.5], [0.6, 10.6, 5, 1.2], [3, 8, 5.2, 1.1], [-1.6, 7.4, 5.3, 0.9]].forEach(([x, y, z, q]) => { ball(q, gh ? fl : S(0xe8c0b4), x, y, z, b); K.noSh(ball(q * 0.5, gl, x, y, z + q * 0.75, b)); });
      // 옷자락 · 다리
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); if (z > 0.8) continue; const f = cone(2.3, V(x * 8.6, 0.4, z * 7), V(x * 4.4, 9.6, z * 3.4), gy, b); f.scale.z = 0.45; } two(sx => { K.chain([V(sx * 2, 6, 2), V(sx * 4.4, 5, 5.4), V(sx * 3.8, 0.6, 5.6)], 1.3 * k, 0.6 * k, fl, b); });
      // 두건과 긴 얼굴
      const hd = grp(K, 0, 13 * k, 1.4 * k, b); cyl(3.6, 1.9, V(0, -1, -0.4), V(0, 7, 0), gy, hd); ball(1.95, gy, 0, 7.2, 0, hd, [1, 1.15, 1]); ball(1.2, dkf, 0, 6.8, 1.35, hd, [0.85, 1, 0.6]); K.noSh(ball(1, eyeM(0x3a0a10), 0, 3.6, 1.95, hd, [0.95, 2.7, 0.6])); two(sx => { K.noSh(ball(0.26, gl, sx * 0.5, 7.2, 2.1, hd)); cyl(0.16, 0.16, V(sx * 0.6, 5.6, 2.3), V(sx * 0.7, 1.4, 2.7), fl, hd); });
      const W = [...two(sx => [wing(b, sx, 3, 14, -2.6, 17, 0.62, fm, bk, 13), sx, 0]), ...two(sx => [wing(b, sx, 3.4, 11.6, -3, 13, 0.18, fm, bk, 10), sx, 1])];
      // 거대한 손
      const A = two(sx => { const a = grp(K, sx * 6 * k, 12 * k, 1 * k, b), w = [sx * 6.4, -3.4, 6.6]; ball(2.2, dkf, 0, 0, 0, a); K.chain([V(0, 0, 0), V(sx * 4.6, -3.6, 2), V(...w)], 1.7 * k, 1.4 * k, bk, a); ball(1.9, bk, ...w, a, [1.2, 0.8, 1.1]); [-1.9, -0.6, 0.7, 2].forEach((d, i) => { const m0 = [w[0] + d * 1.25, w[1] + 1.6 - Math.abs(i - 1.5) * 0.4, w[2] + 3]; cyl(0.75, 0.6, V(w[0] + d * 0.8, w[1], w[2] + 1), V(...m0), bk, a); cone(0.62, V(...m0), V(m0[0] + d * 0.3, m0[1] + 3.6, m0[2] + 2.2), bk, a); }); return a; });
      anims.push(t => { b.position.y = (0.6 + 0.4 * Math.sin(t * 1.1 + ph)) * k; W.forEach(([w, sx, i]) => { w.rotation.z = sx * 0.1 * Math.sin(t * 1.4 + i * 0.8 + ph); }); A.forEach((a, i) => { a.rotation.x = 0.08 * Math.sin(t * 1.2 + i * 1.8); }); hd.rotation.y = 0.1 * Math.sin(t * 0.7 + ph); });
      K.beast(); return { top: 24 * k, ls: 6 }; }

    /* ── 염령조(불사조): 불타는 새 · 염령사: 불 뱀 */
    if (n === '염령조:불사조') { k = Math.max(r, 7) / 14 * 2.4; const bm = lit(0xff8a30, 0.95), fm = fire(0xff5a20, 0.85), f2 = fire(0xffc050, 0.85), b = grp(K, 0, 9 * k, 0); ball(2.4, bm, 0, 0, 0, b, [0.85, 0.95, 1.45]); K.chain([V(0, 0.8, 2.4), V(0, 3, 3.6), V(0, 4.6, 4.6)], 1 * k, 0.7 * k, bm, b); ball(1.1, bm, 0, 5, 5, b); cone(0.5, V(0, 4.9, 5.8), V(0, 4.2, 8), S(0xfff0b0), b); two(sx => K.noSh(ball(0.26, eyeM(0xffffff), sx * 0.62, 5.4, 5.6, b))); const W = two(sx => wing(b, sx, 1.6, 1, 0, 10, 0.5, fm, f2, 9)); [-1, 0, 1].forEach(i => { const f = cone(0.8, V(i * 0.5, 0, -2.6), V(i * 2.6, -2, -10), i ? fm : f2, b); f.scale.z = 0.4; });
      const h = K.noSh(ball(6, fire(0xff8a30, 0.12), 0, 0, 0, b)); anims.push(t => { b.position.y = (9 + 0.6 * Math.sin(t * 2.4 + ph)) * k; W.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.3 * Math.sin(t * 3.6 + ph); }); h.scale.setScalar(1 + 0.08 * Math.sin(t * 5)); }); return { top: 18 * k, ls: 4.6 }; }
    if (n === '염령사') { k = Math.max(r, 7) / 14 * 2.2; const bm = lit(0xff6a24, 0.95), f2 = fire(0xffc050, 0.8), b = grp(K, 0, 0, 0); K.chain([V(-3, 0.8, -4), V(3.6, 1.2, -3), V(3, 1.6, 2.4), V(-2.6, 2.6, 2), V(-1.6, 7, -0.6), V(0, 11, 1.6)], 1.7 * k, 1 * k, bm, b); const h = snakeHead(b, 0, 11.6, 2.8, 1.8, bm, 0xffffff); for (let i = 0; i < 5; i++) K.noSh(cone(0.7, V(Math.sin(i) * 1.6, 3 + i * 1.7, -0.6), V(Math.sin(i) * 2.4, 5.6 + i * 1.8, -3.6), f2, b)); const q = K.noSh(ball(6.4, fire(0xff7a30, 0.12), 0, 6, 0, b)); anims.push(t => { b.rotation.y = 0.12 * Math.sin(t * 1.6 + ph); h.rotation.x = 0.16 * Math.sin(t * 2.2 + ph); q.scale.setScalar(1 + 0.08 * Math.sin(t * 5)); }); return { top: 16 * k, ls: 4.6 }; }
    /* ── 고르곤: 땅에서 솟은 큰 뱀 (돌 = 석화) */
    if (/^고르곤/.test(n)) { const st = /돌/.test(n); k = Math.max(r, 7) / 14 * 2; const m = st ? S(0x9a9a98, { roughness: 0.95 }) : soft(0x4a7a48, { roughness: 0.4 }), bl = st ? m : soft(0xc8b070), b = grp(K, 0, 0, 0), hs = []; K.chain([V(-3.4, 0.6, -2.4), V(0, 1.2, -4), V(3.6, 1.6, -1), V(0.8, 3, 1.6), V(-1.2, 7, -0.4), V(0, 11.4, 1.4)], 2 * k, 1.35 * k, m, b); [4, 6, 8, 10].forEach((y, i) => { const q = ball(1.1, bl, -0.8 + i * 0.25, y, 1 + i * 0.12, b); q.scale.set(1, 0.55, 0.6); }); hs.push(snakeHead(b, 0, 12.4, 2.4, 2.1, m, st ? 0x6a6a68 : 0xff4ad0));
      [[-1.8, 13.4, -0.6], [1.8, 13.4, -0.6], [-2.8, 11.6, 0], [2.8, 11.6, 0], [0, 14.6, -0.8]].forEach(([x, y, z], i) => { const s = grp(K, 0, 11.6 * k, 0.6 * k, b); K.chain([V(0, 0, 0), V(x * 0.7, (y - 11.6) * 0.7 + 0.8, z - 0.6), V(x * 1.5, (y - 11.6) * 1.4 + 0.6, z + 1.2)], 0.5 * k, 0.3 * k, m, s); hs.push(snakeHead(s, x * 1.5, (y - 11.6) * 1.4 + 0.6, z + 1.6, 0.7, m, st ? 0x6a6a68 : 0xffe040)); if (!st) anims.push(t => { s.rotation.z = 0.14 * Math.sin(t * 2.2 + i * 1.3 + ph); }); });
      if (!st) anims.push(t => { b.rotation.y = 0.1 * Math.sin(t * 1.1 + ph); hs[0].rotation.x = 0.1 * Math.sin(t * 1.8 + ph); }); K.beast(); return { top: 18.5 * k, ls: 4.8 }; }
    return 0;
  });
})();
