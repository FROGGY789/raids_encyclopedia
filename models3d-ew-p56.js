/* models3d-ew-p56.js — 효월 레이드 판데모니움 연옥편 1 · 2 보스 · 물건 모형 (프로토 카벙클 · 헤게모네 · 토파즈 스톤 …)
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function ewP56(K, n) {
    if (!/^(프로토 카벙클(:독)?|토파즈 스톤|독 스톤|팔팔한 먹이|붉은 이빨|표식 \d|헤게모네|십자 표식|엑스 표식|꽉 찬 표식)$/.test(n)) return 0;
    const { T, add, S, glowM, eyeM, anims, ph, r } = K, V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), 10), m, a, b, par);
    const cone = (q, a, b, m, par) => stick(K, new T.ConeGeometry(q * k, D(a, b), 8), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 13), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.65 }, o || {}));
    const lit = (c, i) => S(c, { emissive: c, emissiveIntensity: i == null ? 0.6 : i, roughness: 0.3, flatShading: true });
    const two = f => [-1, 1].map(f);
    let k = r / 14;

    /* ── 프로토 카벙클: 웅크린 큰 짐승 · 이마에서 앞위로 뻗은 큰 붉은 뿔 · 뒤로 굽은 주름진 귀뿔(끝이 붉음) · 이빨 난 큰 입 · 긴 팔과 발톱 */
    if (/^프로토 카벙클/.test(n)) { const dk = /독/.test(n); k *= 1.5; const m = soft(dk ? 0x7a6438 : 0x2f6f70), d = soft(dk ? 0x4a3c24 : 0x1f4648), be = soft(dk ? 0x9a9478 : 0x5a7a68), red = lit(0xff3a34, 0.55), cl = soft(0x2a2a24, { roughness: 0.4 }), th = soft(0xf0e8d0), b = grp(K, 0, 0, 0);
      // 다리 (쪼그려 앉음)
      two(sx => { const hp = V(sx * 2.4, 8.4, -2), kn = V(sx * 4.8, 6, 1.6), an = V(sx * 4.2, 2, -0.6), ft = V(sx * 4.4, 0.7, 1.4); ball(2.2, m, sx * 2.6, 8.2, -1.8, b); cyl(2, 1.4, hp, kn, m, b); ball(1.4, m, sx * 4.8, 6, 1.6, b); cyl(1.2, 0.8, kn, an, be, b); cyl(0.8, 0.9, an, ft, be, b); [-0.9, 0, 0.9].forEach(o => cone(0.45, V(sx * 4.4 + o, 0.6, 1.6), V(sx * 4.4 + o * 1.7, 0.3, 4.2), cl, b)); });
      // 몸통 (앞으로 숙임)
      const u = grp(K, 0, 8.6 * k, -1.6 * k, b); u.rotation.x = 0.5; ball(3.1, d, 0, 0.4, 0, u, [1.1, 1, 1]); const ch = ball(4.1, m, 0, 5.4, 0, u, [1.18, 1.05, 0.95]); void ch; ball(3.3, be, 0, 4.4, 1.5, u, [1.05, 1.25, 0.8]);
      for (let i = 0; i < 6; i++) cone(0.6, V(0, 8 - i * 1.7, -2.6 - (i < 3 ? i * 0.4 : (5 - i) * 0.4)), V(0, 9.2 - i * 1.7, -5 - (i < 3 ? i * 0.4 : (5 - i) * 0.4)), d, u);
      two(sx => { cone(0.9, V(sx * 3, 8.2, -1.2), V(sx * 4, 10.8, -2.2), red, u); cone(0.7, V(sx * 3.2, 4.4, 2), V(sx * 4.4, 3.8, 3.8), red, u); });
      // 팔: 굵은 팔뚝 · 가시 털 · 긴 발톱
      const arms = two(sx => { const A = grp(K, sx * 4.4 * k, 13.2 * k, 1.8 * k, b), e = V(sx * 3.4, -4.6, 0.8), h = V(sx * 2.6, -9.8, 3.8); ball(2.1, m, 0, 0, 0, A); cyl(1.6, 1.3, V(0, 0, 0), e, m, A); ball(1.5, m, sx * 3.4, -4.6, 0.8, A); cyl(1.3, 1.6, e, h, m, A);
        for (let i = 0; i < 4; i++) cone(0.5, V(sx * (3.9 - i * 0.12), -5 - i * 1.2, 0.8 + i * 0.7), V(sx * (6 - i * 0.2), -4 - i * 1.2, -0.6 + i * 0.7), d, A); ball(1.5, m, sx * 2.6, -10, 4, A, [1, 0.8, 1.1]);
        [-1.1, -0.35, 0.4, 1.1].forEach(o => { const p = V(sx * 2.6 + o, -10.6, 5.2); cyl(0.42, 0.36, V(sx * 2.6 + o * 0.7, -10, 4.4), p, m, A); cone(0.36, p, V(sx * 2.6 + o * 1.3, -12.4, 6.4), cl, A); }); return A; });
      // 머리: 큰 주둥이 · 이빨 · 귀뿔 · 붉은 뿔
      const hd = grp(K, 0, 15.2 * k, 5 * k, b); hd.rotation.x = 0.12; ball(2.5, m, 0, 0, 0, hd, [1, 0.88, 1.1]); const up = ball(1.9, m, 0, -0.5, 3, hd, [0.95, 0.6, 1.5]); void up; const jw = grp(K, 0, -1.6 * k, 0.8 * k, hd); ball(1.7, d, 0, -0.9, 1.9, jw, [0.95, 0.42, 1.55]); cone(0.6, V(0, -1.2, 3.6), V(0, -3, 4.4), m, jw);
      for (let i = 0; i < 6; i++) two(sx => { const z = 1.6 + i * 0.72, x = sx * (1.55 - i * 0.16); cone(0.2, V(x, -1.1, z), V(x, -2.1, z + 0.1), th, hd); cone(0.2, V(x * 0.95, -0.7, z - 0.6), V(x * 0.95, 0.35, z - 0.5), th, jw); });
      two(sx => { K.noSh(ball(0.3, eyeM(0xffb040), sx * 1.5, 0.45, 2, hd)); cone(0.7, V(sx * 2, -0.4, 0), V(sx * 4.6, -0.6, -1.6), m, hd);
        K.chain([V(sx * 1.4, 1.4, -0.8), V(sx * 2.6, 4.2, -2.4), V(sx * 3.4, 6, -5), V(sx * 3.6, 6.2, -7.4)], 1.5 * k, 0.75 * k, m, hd); for (let i = 0; i < 4; i++) { const w = add(new T.TorusGeometry((1.5 - i * 0.17) * k, 0.24 * k, 6, 16), d, sx * (1.9 + i * 0.5) * k, (2.6 + i * 1.15) * k, (-1.4 - i * 1.05) * k, hd); w.rotation.x = 1.1; }
        cone(0.8, V(sx * 3.6, 6.2, -7.2), V(sx * 3.7, 5.6, -10.4), red, hd); });
      K.chain([V(0, 1.2, 1.8), V(0, 3.4, 4.2), V(0, 6.8, 6.6)], 1.05 * k, 0.72 * k, red, hd); cone(0.74, V(0, 6.6, 6.5), V(0, 13, 8.6), red, hd); const hg = K.noSh(ball(1.5, glowM(0xff5040, 0.22), 0, 4, 4.4, hd));
      // 꼬리
      const tl = grp(K, 0, 8 * k, -4 * k, b); K.chain([V(0, 0, 0), V(1, 0.6, -4), V(3, 3, -7.4), V(3.4, 6, -9.6)], 1.2 * k, 0.4 * k, m, tl); for (let i = 0; i < 4; i++) cone(0.45, V(0.8 + i * 0.7, 0.8 + i * 1.3, -3 - i * 1.8), V(0.8 + i * 0.7, 2.8 + i * 1.3, -4 - i * 1.8), d, tl);
      anims.push(t => { const s = Math.sin(t * 1.5 + ph); u.scale.setScalar(1 + 0.018 * s); hd.position.y = (15.2 + 0.25 * s) * k; hd.rotation.y = 0.1 * Math.sin(t * 0.6 + ph); jw.rotation.x = 0.08 + 0.07 * Math.sin(t * 1.5 + ph); arms.forEach((a, i) => { a.rotation.x = 0.05 * Math.sin(t * 1.2 + i * 2 + ph); }); tl.rotation.y = 0.25 * Math.sin(t * 1.1 + ph); hg.scale.setScalar(1 + 0.12 * Math.sin(t * 3)); });
      K.beast(); return { top: 26.5 * k, ls: 6 }; }

    /* ── 토파즈 스톤(노랑) · 독 스톤(초록): 각진 결정 돌 */
    if (/^(토파즈|독) 스톤$/.test(n)) { k = r / 4 * 1.15; const pz = /독/.test(n), c = pz ? 0x46c83a : 0xffa818, m = S(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.25, flatShading: true }), b = grp(K, 0, 0, 0);
      const o = add(new T.OctahedronGeometry(4 * k, 0), m, 0, 5.4 * k, 0, b); o.scale.set(0.8, 1.35, 0.8); [[3, 0.6], [-2.6, 1.6], [0.6, -3]].forEach(([x, z], i) => { const q = add(new T.OctahedronGeometry(1.9 * k, 0), m, x * k, 1.8 * k, z * k, b); q.scale.y = 1.4; q.rotation.z = -x * 0.14; q.rotation.y = i; });
      const hl = K.noSh(add(new T.CircleGeometry(5 * k, 24), glowM(c, 0.34), 0, 0.6 * k, 0, b)); hl.rotation.x = -Math.PI / 2; if (pz) for (let i = 0; i < 4; i++) { const g = K.noSh(ball(0.8, glowM(0x8aff6a, 0.6), 0, 0, 0, b)); anims.push(t => { const u = (t * 0.4 + i / 4 + ph) % 1, a = i * 1.7; g.position.set(Math.sin(a) * 3 * k, (1 + u * 9) * k, Math.cos(a) * 3 * k); g.scale.setScalar(1.1 - u); }); }
      anims.push(t => { o.rotation.y = 0.5 * t + ph; hl.material.opacity = 0.26 + 0.12 * Math.sin(t * 3 + ph); }); return { top: 12 * k, ls: 4 }; }

    /* ── 팔팔한 먹이: 독에서 나온 통통한 식충 꼴 (초록 몸 · 벌린 입 · 짧은 다리) */
    if (n === '팔팔한 먹이') { k = r / 6 * 1.25; const m = soft(0x8aa84a), d = soft(0x566a2a), be = soft(0xd8c890), b = grp(K, 0, 0, 0); ball(4, m, 0, 5, 0, b, [1, 0.95, 1.1]); ball(3, be, 0, 4, 1.7, b, [0.95, 0.9, 0.95]); ball(1.7, eyeM(0x3a1a18), 0, 5.4, 3.5, b, [1.2, 0.6, 0.6]);
      for (let i = 0; i < 4; i++) cone(0.35, V(-1.4 + i * 0.95, 6.3, 4), V(-1.4 + i * 0.95, 5.3, 4.5), soft(0xf4ecd8), b); two(sx => { K.noSh(ball(0.6, eyeM(0xffe060), sx * 1.9, 7.4, 2.9, b)); cone(0.8, V(sx * 2, 8.2, -0.4), V(sx * 3.4, 11, -1.6), d, b); cyl(1, 0.8, V(sx * 2, 2.4, 0.6), V(sx * 2.6, 0.5, 1.4), d, b); cyl(0.7, 0.5, V(sx * 3.6, 5, 0.8), V(sx * 5.4, 3.6, 2.4), d, b); });
      K.noSh(ball(5.6, glowM(0x6ae04a, 0.12), 0, 5, 0, b)); anims.push(t => { const s = Math.abs(Math.sin(t * 3 + ph)); b.position.y = s * 0.9 * k; b.scale.set(1 + 0.05 * (1 - s), 1 - 0.06 * (1 - s), 1); }); K.beast(); return { top: 11.5 * k, ls: 4 }; }

    /* ── 파란 표식(보스가 내려올 자리) · 붉은 이빨(지나가는 순서) */
    if (/^표식 \d$/.test(n)) { k = r / 3.4; const c = 0x3a9aff, b = grp(K, 0, 0, 0), a = []; for (let i = 0; i < 3; i++) { const o = K.noSh(add(new T.ConeGeometry((3.4 - i * 0.5) * k, 5 * k, 4), S(c, { emissive: c, emissiveIntensity: 0.65, transparent: true, opacity: 0.85, flatShading: true }), 0, (4 + i * 5) * k, 0, b)); o.rotation.x = Math.PI; a.push(o); }
      const hl = K.noSh(add(new T.RingGeometry(3.6 * k, 5 * k, 28), glowM(c, 0.6), 0, 0.6 * k, 0, b)); hl.rotation.x = -Math.PI / 2; anims.push(t => { a.forEach((o, i) => { o.position.y = (4 + i * 5 + 0.8 * Math.sin(t * 3 - i * 0.7)) * k; o.rotation.y = t * 0.8; }); }); return { top: 18 * k, ls: 4 }; }
    if (n === '붉은 이빨') { k = r / 3.6 * 1.1; const m = S(0xff3a34, { emissive: 0xff2a20, emissiveIntensity: 0.6, flatShading: true }), b = grp(K, 0, 22 * k, 0); [1, -1].forEach(sy => { const j = grp(K, 0, 0, 0, b); const h = add(new T.TorusGeometry(4 * k, 0.7 * k, 8, 20, Math.PI), m, 0, sy * 1.6 * k, 0, j); h.rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI; cone(0.6, V(Math.cos(a) * 4, sy * 1.6, Math.sin(a) * 4), V(Math.cos(a) * 3.9, -sy * 0.7, Math.sin(a) * 3.9), m, j); } anims.push(t => { j.position.y = sy * (1.2 + 1.2 * Math.abs(Math.sin(t * 4))) * k; }); });
      return { top: 28 * k, ls: 4 }; }
    /* ── 헤게모네: 분홍 단발 · 창백한 얼굴 · 검은 긴 코트 · 가슴의 흰 해골 · 붉은 허리띠 · 떠 있음 · 오른팔 = 큰 초록 뱀(이빨 난 입) · 왼팔 = 큰 초록 갑각 낫날개 */
    if (n === '헤게모네') { k = r / 16 * 1.12; const bk = soft(0x26222c), bk2 = soft(0x3a3342), sk = soft(0xe8d8d4), hr = soft(0xe87aa8), rd = soft(0xb02a3a), wt = soft(0xeee8da), gn = soft(0x4a8a4e), gd = soft(0x2f5e38), gl = soft(0xa8c890), th = soft(0xf4eed8), b = grp(K, 0, 6 * k, 0);
      // 코트 자락 (땅에 안 닿고 떠 있음)
      const sk1 = add(new T.CylinderGeometry(2.1 * k, 5.4 * k, 11 * k, 14, 1, true), new T.MeshStandardMaterial({ color: 0x26222c, roughness: 0.75, side: T.DoubleSide }), 0, 6 * k, 0, b); void sk1; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cone(1.3, V(Math.sin(a) * 4.9, 1, Math.cos(a) * 4.9), V(Math.sin(a) * 5.9, -4, Math.cos(a) * 5.9), i % 2 ? bk2 : bk, b); }
      cone(1.3, V(0.9, 8, 0.6), V(1.1, -3, 1.2), sk, b); cone(1.3, V(-0.9, 8, 0.6), V(-1.2, -2.4, 0.4), bk2, b);
      // 몸통 · 허리띠 · 가슴 해골
      const wb = add(new T.TorusGeometry(2.2 * k, 0.55 * k, 8, 22), rd, 0, 11.6 * k, 0, b); wb.rotation.x = Math.PI / 2; cone(0.8, V(0.6, 11.4, 2.2), V(1.8, 6.4, 3.8), rd, b); cone(0.7, V(-0.4, 11.4, 2.2), V(-1.4, 7.4, 3.6), rd, b);
      ball(2.7, bk, 0, 15.2, 0, b, [1.05, 1.3, 0.8]); ball(1.3, wt, 0, 15.8, 1.9, b, [1, 1.05, 0.7]); two(sx => K.noSh(ball(0.36, eyeM(0x201018), sx * 0.5, 15.9, 2.75, b))); for (let i = -1; i < 2; i++) cone(0.16, V(i * 0.4, 14.9, 2.6), V(i * 0.4, 14.1, 2.6), wt, b);
      two(sx => { ball(1.6, bk2, sx * 3, 17.6, 0, b, [1.2, 0.9, 1]); cone(0.7, V(sx * 3.6, 18, -0.2), V(sx * 6, 20.2, -1.4), bk2, b); }); const cl = add(new T.CylinderGeometry(2.2 * k, 1.4 * k, 1.8 * k, 14, 1, true), new T.MeshStandardMaterial({ color: 0x3a3342, side: T.DoubleSide }), 0, 18.8 * k, -0.2 * k, b); void cl;
      // 머리 · 분홍 단발
      cyl(0.7, 0.7, V(0, 18, 0), V(0, 20, 0.1), sk, b); const hd = grp(K, 0, 21.6 * k, 0.2 * k, b); ball(1.85, sk, 0, 0, 0, hd, [0.92, 1.08, 0.95]); ball(2.25, hr, 0, 0.55, -0.45, hd, [1, 1, 1]); two(sx => { ball(1.1, hr, sx * 1.65, -0.9, -0.1, hd, [0.6, 1.5, 0.95]); K.noSh(ball(0.26, eyeM(0xff4060), sx * 0.62, 0.05, 1.72, hd)); cone(0.6, V(sx * 1, 2, 0.6), V(sx * 0.4, 0.7, 1.9), hr, hd); }); cone(0.8, V(0, 2.4, 0.6), V(-0.3, 0.7, 2), hr, hd);
      // 오른쪽(-x) 뱀: 어깨에서 뻗은 굵은 목 · 벌린 입 · 이빨
      const sn = grp(K, -3 * k, 17 * k, 0, b), sc = [V(0, 0, 0), V(-4, 0.6, 1), V(-7.6, -2.6, 2.6), V(-10, 0.6, 4.4), V(-10.6, 5, 5.4)]; K.chain(sc, 1.5 * k, 2.1 * k, gn, sn); for (let i = 0; i < 6; i++) { const q = [[-2.4, 0.5, 0.8], [-4.6, 0, 1.4], [-6.6, -1.8, 2.2], [-8.4, -1.6, 3], [-9.6, 0.6, 4], [-10.3, 3, 5]][i]; ball(1.55 + i * 0.07, gl, q[0], q[1] - 0.6, q[2] + 0.8, sn, [0.9, 0.7, 0.75]); }
      const sh = grp(K, -10.6 * k, 6.4 * k, 5.8 * k, sn); sh.rotation.set(0.15, -0.25, 0); ball(2.7, gn, 0, 0.4, 0, sh, [1.05, 0.8, 1.15]); ball(2.1, gn, 0, 0.5, 2.8, sh, [0.95, 0.55, 1.4]); const sj = grp(K, 0, -0.9 * k, 0, sh); ball(1.9, gd, 0, -0.7, 2.3, sj, [0.95, 0.4, 1.5]); ball(1.5, eyeM(0x7a1a28), 0, -0.5, 2.2, sh, [0.9, 0.4, 1.4]); K.chain([V(0, -0.6, 3), V(0.2, -1, 5.6), V(0.7, -0.6, 7.4)], 0.32 * k, 0.12 * k, rd, sj);
      two(sx => { K.noSh(ball(0.48, eyeM(0xffd040), sx * 1.7, 1.3, 1.7, sh)); cone(0.42, V(sx * 1.1, -0.1, 5.2), V(sx * 1, -2.4, 5.6), th, sh); for (let i = 0; i < 4; i++) { cone(0.24, V(sx * (1.7 - i * 0.12), -0.1, 1.4 + i), V(sx * (1.6 - i * 0.12), -1.2, 1.5 + i), th, sh); cone(0.24, V(sx * (1.5 - i * 0.12), -0.6, 1.6 + i), V(sx * (1.5 - i * 0.12), 0.4, 1.7 + i), th, sj); } }); for (let i = 0; i < 4; i++) cone(0.55, V(0, 2.1 - i * 0.2, 1 - i * 1.3), V(0, 4 - i * 0.3, -0.6 - i * 1.5), gd, sh);
      // 왼쪽(+x) 갑각 낫날개: 어깨에서 위로 꺾여 크게 휘어 내려오는 날 셋
      const wg = grp(K, 3 * k, 17 * k, 0, b); K.chain([V(0, 0, 0), V(4, 2.4, -0.6), V(7.6, 7.4, 0)], 1.4 * k, 1.1 * k, gd, wg); ball(1.8, gn, 7.6, 7.4, 0, wg); ball(1.5, gn, 4, 2.4, -0.6, wg);
      const blade = (pts, w, m) => { const sh2 = new T.Shape(); sh2.moveTo(0, 0); sh2.quadraticCurveTo(pts[0] * k, pts[1] * k, pts[2] * k, pts[3] * k); sh2.quadraticCurveTo((pts[0] - w) * k, (pts[1] - w * 0.6) * k, -w * 0.5 * k, -w * 0.9 * k); const o = new T.Mesh(new T.ExtrudeGeometry(sh2, { depth: 0.7 * k, bevelEnabled: true, bevelThickness: 0.2 * k, bevelSize: 0.25 * k, bevelSegments: 1, curveSegments: 12 }), m); o.castShadow = true; return o; };
      [[[8, 3, 8.6, -14], 3.4, gn, 0.1, 0], [[6.4, 1, 5.4, -11], 2.6, gd, -0.25, -1.6], [[4.6, 5.4, 9.6, 5.6], 2, gn, 0.2, -0.8]].forEach(([p, w, m, ry, z]) => { const o = blade(p, w, m); o.position.set(7.4 * k, 7.6 * k, z * k); o.rotation.y = -ry; wg.add(o); }); for (let i = 0; i < 4; i++) cone(0.5, V(9.6 + i * 1.3, 9.6 - i * 0.9, 0.4), V(10.6 + i * 1.7, 12 - i * 1.1, 0), gl, wg);
      const au = K.noSh(add(new T.RingGeometry(5.6 * k, 7.4 * k, 32), glowM(0xb05ad8, 0.35), 0, 0.5 * k, 0)); au.rotation.x = -Math.PI / 2;
      anims.push(t => { const s = Math.sin(t * 1.3 + ph); b.position.y = (6 + 0.7 * s) * k; sn.rotation.y = 0.12 * Math.sin(t * 0.9 + ph); sn.rotation.z = 0.06 * Math.sin(t * 1.2); sj.rotation.x = 0.16 + 0.12 * Math.sin(t * 1.6 + ph); wg.rotation.z = 0.07 * Math.sin(t * 1.1 + ph); hd.rotation.y = 0.12 * Math.sin(t * 0.7); au.material.opacity = 0.28 + 0.12 * Math.sin(t * 2.2); });
      K.beast(); return { top: 32 * k, ls: 6 }; }

    /* ── 바닥 표식: 어두운 판 위에 빛나는 무늬 (십자 · 엑스 · 꽉 찬 네모) */
    if (/표식$/.test(n)) { k = r / 13; const c = n[0] === '엑' ? 0xff5ad0 : n[0] === '꽉' ? 0xff5a4a : 0x9a6aff, b = grp(K, 0, 0, 0), L = 17 * k, pl = add(new T.BoxGeometry(L * 1.12, 0.7 * k, L * 1.12), S(0x2a1a44, { roughness: 0.6 }), 0, 0.6 * k, 0, b); pl.castShadow = false; const m = S(c, { emissive: c, emissiveIntensity: 0.85, roughness: 0.4 }), g = grp(K, 0, 1.4 * k, 0, b);
      const bar = (w, d, ry) => { const o = add(new T.BoxGeometry(w, 1.1 * k, d), m, 0, 0, 0, g); o.rotation.y = ry || 0; o.castShadow = false; }; if (n[0] === '꽉') bar(L * 0.86, L * 0.86); else { const ry = n[0] === '엑' ? Math.PI / 4 : 0; bar(L * 0.96, L * 0.26, ry); bar(L * 0.26, L * 0.96, ry); }
      const hl = K.noSh(add(new T.PlaneGeometry(L * 1.3, L * 1.3), glowM(c, 0.25), 0, 0.35 * k, 0, b)); hl.rotation.x = -Math.PI / 2; anims.push(t => { m.emissiveIntensity = 0.7 + 0.35 * Math.sin(t * 3 + ph); hl.material.opacity = 0.2 + 0.1 * Math.sin(t * 3 + ph); }); return { top: 4 * k, ls: 4 }; }
    return 0;
  });
})();
