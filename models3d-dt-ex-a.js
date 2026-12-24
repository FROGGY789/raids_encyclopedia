/* models3d-dt-ex-a.js — 황금 극 토벌전 1차 모형
 *   발리가르만다 · 발리가르만다의 깃털 · 화산 · 불 · 얼음 · 번개의 상징 / 조라쟈 · 쌍송곳니 · 볼로크의 원 · 고리 · 폭발 투영 / 이터널 퀸 · 단말 · 대회오리 · 얼음기둥 · 중력 구체 · 중력 장치
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(형태는 이름:형태)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };
  const kit = (K, k) => { const { T, add, S, glowM, lit } = K; const V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par, sg) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), sg || 9), m, a, b, par);
    const cone = (q, a, b, m, par, sg) => stick(K, new T.ConeGeometry(q * k, D(a, b), sg || 6), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 16, 12), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.6 }, o || {}));
    const gl = (c, o) => { const m = glowM(c, o); m.blending = T.NormalBlending; return m; };
    // 깃 하나: 납작하고 긴 잎 모양 (a 뿌리 → b 끝)
    const quill = (w, a, b, m, par) => { const f = stick(K, new T.SphereGeometry(0.5, 8, 10), m, a, b, par); f.scale.set(w * k, D(a, b), w * 0.22 * k); return f; };
    return { V, cyl, cone, ball, box, soft, gl, lit, quill, two: f => [-1, 1].map(f) }; };

  window.JamMD.raid(function dtExA(K, n) {
    if (!/^(발리가르만다|발리가르만다의 깃털|화산|불의 상징|얼음의 상징|번개의 상징)$/.test(n)) return 0;
    const { T, add, eyeM, anims, ph, r } = K; let k;

    /* ── 발리가르만다: 붉은 배 비늘의 긴 목 · 금빛 투구 머리와 굽은 부리 · 검은 덮개깃에 붉은 깃이 달린 큰 날개 한 쌍 + 작은 날개 한 쌍 · 부챗살 꼬리깃 · 갈고리 앞발 */
    if (n === '발리가르만다') { k = r / 22; const q = kit(K, k), { V, cone, ball, soft, quill, two } = q;
      const sc = soft(0x4c4438), bl = soft(0x9c3a28), gd = soft(0xc89a48, { metalness: 0.55, roughness: 0.35 }), bk = soft(0x34302e), rd = soft(0xc23a2a), or = soft(0xe07038), tq = soft(0x4a8a80), cl = soft(0x2c2826), wt = soft(0xcfc0a4);
      const b = grp(K, 0, 0, 0);
      // 몸 · 목 (발판 아래에서 올라와 S 자로 굽음)
      const body = [V(0, -14, -34), V(0, 4, -26), V(0, 22, -16), V(0, 38, -8), V(0, 50, -5)]; K.chain(body, 9.5 * k, 6.2 * k, sc, b); K.chain(body.map(p => [p[0], p[1] - 0.6 * k, p[2] + 3.2 * k]), 7.6 * k, 4.8 * k, bl, b);
      for (let i = 0; i < 9; i++) { const t = i / 8, y = 6 + 42 * t, z = -25 + 19 * t; cone(1.7 - t * 0.6, V(0, y, z - 6.5), V(0, y + 5, z - 13 + t * 2), i % 2 ? gd : tq, b); }
      // 머리
      const hd = grp(K, 0, 53 * k, -2 * k, b); ball(5.6, sc, 0, 0, 0, hd, [0.85, 0.85, 1.25]); ball(5, gd, 0, 2.4, -0.4, hd, [0.95, 0.8, 1.4]);
      K.chain([V(0, 0.4, 5), V(0, 0, 9.5), V(0, -2.6, 13), V(0, -6, 14)], 3.6 * k, 0.6 * k, gd, hd); K.chain([V(0, -3, 4), V(0, -5.2, 8), V(0, -7, 10.5)], 2.4 * k, 0.6 * k, bk, hd); // 부리
      K.chain([V(0, 5, 2), V(0, 10.5, 1), V(0, 14.5, -4), V(0, 15, -10)], 2.6 * k, 0.5 * k, gd, hd); // 투구 볏
      two(sx => { K.noSh(ball(1, eyeM(0xffc040), sx * 4.3, 0.8, 4, hd)); for (let i = 0; i < 4; i++) quill(2.4, V(sx * 3.4, 2 - i, -3), V(sx * (11 - i), 9 - i * 4.6, -13), i % 2 ? rd : bk, hd); cone(1, V(sx * 4, 3, -2), V(sx * 7.5, 9, -7), gd, hd); });
      // 날개
      const wing = (sx, y, z, L, up, nf) => { const w = grp(K, sx * 5 * k, y * k, z * k, b), el = [sx * L * 0.42, L * up, -3], tp = [sx * L, L * up * 0.5, -5]; q.cyl(3.2 * L / 80, 2.4 * L / 80, V(0, 0, 0), V(...el), sc, w); q.cyl(2.4 * L / 80, 1 * L / 80, V(...el), V(...tp), sc, w);
        const pt = u => u < 0.42 ? el.map(v => v * u / 0.42) : el.map((v, i) => v + (tp[i] - v) * (u - 0.42) / 0.58);
        for (let i = 0; i < nf; i++) { const u = 0.08 + 0.92 * i / (nf - 1), a = pt(u), len = L * (0.3 + 0.24 * u), dx = sx * (0.1 + 0.45 * u * u), e = [a[0] + dx * len, a[1] - len, a[2] - 2]; quill(L * 0.088, V(...a), V(...e), i % 4 === 3 ? or : rd, w); quill(L * 0.1, V(a[0], a[1] + 1, a[2] + 0.6), V(a[0] + dx * len * 0.45, a[1] - len * 0.5, a[2] + 0.4), bk, w); }
        return w; };
      const w1 = two(sx => wing(sx, 34, -10, 82, 0.42, 14)), w2 = two(sx => wing(sx, 14, -20, 46, 0.12, 9)); void wt;
      // 앞발: 발판 북쪽 끝을 짚음
      const arm = two(sx => { const a = grp(K, sx * 7 * k, 20 * k, -12 * k, b); K.chain([V(0, 0, 0), V(sx * 13, -3, 6), V(sx * 16, -13, 15), V(sx * 16, -18, 20)], 3.6 * k, 1.9 * k, sc, a); for (let i = 0; i < 4; i++) cone(1.2, V(sx * (14 + i * 1.5), -17, 20), V(sx * (12 + i * 2.8), -19.5, 26 - Math.abs(i - 1.5)), cl, a); return a; });
      // 꼬리깃
      const tl = grp(K, 0, 6 * k, -36 * k, b); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.24; K.chain([V(0, 0, 0), V(Math.sin(a) * 22, 16, -10), V(Math.sin(a) * 46, 26 + Math.cos(a) * 6, -16)], 1.4 * k, 0.4 * k, bk, tl); quill(5.5, V(Math.sin(a) * 26, 18, -11), V(Math.sin(a) * 58, 31 + Math.cos(a) * 8, -18), i % 2 ? rd : or, tl); }
      anims.push(t => { b.position.y = 1.4 * k * Math.sin(t * 1.1 + ph); [w1, w2].forEach((W, j) => W.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.05 + (0.09 + j * 0.05) * Math.sin(t * 1.3 + j + ph)); w.rotation.y = (i ? -1 : 1) * 0.12; })); hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); hd.rotation.x = 0.05 * Math.sin(t * 1.2 + ph); arm.forEach((a, i) => { a.rotation.x = 0.03 * Math.sin(t * 1.1 + i + ph); }); tl.rotation.x = 0.05 * Math.sin(t * 0.9 + ph); });
      K.beast(); return { top: 74 * k, ls: 8 }; }

    /* ── 깃털: 땅에 비스듬히 꽂힌 커다란 붉은 깃 · 보랏빛 전기 */
    if (n === '발리가르만다의 깃털') { k = r / 7; const { V, cyl, soft, quill, gl } = kit(K, k), g = grp(K, 0, 0, 0), rd = soft(0xc23a2a), bk = soft(0x34302e), or = soft(0xe07038);
      cyl(0.55, 0.3, V(0, 0, 0), V(3.6, 20, -1), soft(0xd8c8a8), g, 7); quill(7, V(0.8, 4, 0), V(4.4, 23, -1.2), rd, g); quill(4.4, V(0.8, 3.4, 0.7), V(3, 14, -0.1), bk, g); [-1, 1].forEach(s => quill(2.6, V(1.6, 9, 0.6), V(3 + s * 4.6, 17, 0), or, g));
      const s = [0, 1, 2].map(i => { const o = K.noSh(add(new T.TorusGeometry((3 + i) * k, 0.16 * k, 4, 18, 2.2), gl(0xb080ff, 0.85), 1 * k, (3 + i * 4) * k, 0, g)); o.rotation.x = Math.PI / 2; return o; }); anims.push(t => s.forEach((o, i) => { o.rotation.z = t * (3 + i) + i; })); return { top: 25 * k, ls: 4 }; }

    /* ── 화산: 검은 산 + 붉은 분화구 + 연기 */
    if (n === '화산') { k = r / 20; const { V, soft, ball, lit, cyl } = kit(K, k), g = grp(K, 0, -8, 0), rk = K.S(0x3c302c, { roughness: 0.95 }), lv = lit(0xff6a20, 0.95); add(new T.CylinderGeometry(7 * k, 30 * k, 44 * k, 11, 4), rk, 0, 22 * k, 0, g); add(new T.CylinderGeometry(6.2 * k, 6.2 * k, 1 * k, 12), lv, 0, 44.2 * k, 0, g);
      [0.5, 2.4, 4.3].forEach(a => K.chain([V(Math.cos(a) * 6.6, 44, Math.sin(a) * 6.6), V(Math.cos(a + 0.2) * 14.5, 30, Math.sin(a + 0.2) * 14.5), V(Math.cos(a) * 22, 16, Math.sin(a) * 22)], 1.7 * k, 0.8 * k, lv, g)); void cyl;
      const sm = soft(0x4a4240, { transparent: true, opacity: 0.6 }), pf = []; for (let i = 0; i < 6; i++) { const o = K.noSh(ball(5 + i * 1.5, sm, 0, 50 + i * 8, 0, g)); pf.push(o); } anims.push(t => pf.forEach((o, i) => { const u = (i / 6 + t * 0.08) % 1; o.position.set(Math.sin(u * 7 + i) * 4 * k, (47 + u * 50) * k, Math.cos(u * 5 + i) * 3 * k); o.scale.setScalar(0.5 + u * 1.1); })); return { top: 60 * k, ls: 6 }; }

    /* ── 상징: 돌 받침 위에 떠 있는 빛나는 쐐기 */
    { k = r / 9; const { V, soft, cone, box, ball, gl, lit } = kit(K, k), c = n[0] === '불' ? 0xff7a30 : n[0] === '얼' ? 0x60b8ff : 0xa070ff, st = soft(0x6a5a4c), gd = soft(0xb8924c, { metalness: 0.5, roughness: 0.4 }), g = grp(K, 0, 0, 0);
      box(9, 2.4, 9, st, 0, 1.2, 0, g); box(6.6, 2, 6.6, gd, 0, 3.4, 0, g); const w = grp(K, 0, 15 * k, 0, g); cone(4.2, V(0, 0, 0), V(0, 11, 0), lit(c, 0.9), w, 4); cone(4.2, V(0, 0, 0), V(0, -9, 0), lit(c, 0.9), w, 4); [0, 1].forEach(i => { const o = add(new T.TorusGeometry(5.6 * k, 0.5 * k, 5, 4), gd, 0, (i ? 3 : -3) * k, 0, w); o.rotation.x = Math.PI / 2; });
      const h = K.noSh(ball(7.6, gl(c, 0.18), 0, 0, 0, w)); anims.push(t => { w.rotation.y = t * 0.8; w.position.y = (15 + 0.8 * Math.sin(t * 1.8 + ph)) * k; h.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + ph)); }); return { top: 29 * k, ls: 4.6 }; }
  });

  /* ══ 극 조라쟈 ══ */
  window.JamMD.raid(function dtExA2(K, n) {
    if (!/^(조라쟈(:오른검|:왼검)?|쌍송곳니|볼로크의 원|볼로크의 고리|폭발 투영)$/.test(n)) return 0;
    const { T, add, eyeM, anims, ph, r } = K; let k;

    /* ── 조라쟈: 검은 뼈 갑옷 · 금빛 가장자리 · 가슴에 빛나는 청록 심장 · 분홍 뿔 · 어깨에서 늘어진 거대한 칼날 한 쌍 · 등 뒤 두 자루 지팡이를 잇는 고리 */
    if (/^조라쟈/.test(n)) { k = r / 13; const q = kit(K, k), { V, cyl, cone, ball, soft, gl, lit, quill, two } = q;
      const bk = soft(0x34304a, { metalness: 0.35, roughness: 0.45 }), pu = soft(0x584f78, { metalness: 0.25, roughness: 0.5 }), gd = soft(0xc8a456, { metalness: 0.6, roughness: 0.32 }), pk = lit(0xc060b0, 0.45), cy = lit(0x6ff0e8, 1), rd = soft(0x6a3a3e), cl = soft(0xb08a90);
      const b = grp(K, 0, 0, 0), up = grp(K, 0, 21 * k, 0, b);
      // 다리 · 발톱
      two(s => { K.chain([V(s * 2.4, 20.5, 0), V(s * 5, 14, 3), V(s * 4.6, 8, -1.4), V(s * 5.6, 1.6, 0.6)], 2.1 * k, 0.9 * k, bk, b); K.chain([V(s * 2.6, 20, 1.2), V(s * 5.2, 14.4, 4.4)], 1.4 * k, 0.8 * k, gd, b); [-1, 0, 1].forEach(j => cone(0.6, V(s * 5.6 + j * 0.9, 1.4, 0.8), V(s * 5.8 + j * 2, 0.1, 5 - Math.abs(j)), cl, b, 5)); cone(0.7, V(s * 5, 13.6, 4), V(s * 6.4, 17.4, 7), gd, b, 5); });
      // 허리 · 가슴 · 갈비
      K.chain([V(0, 0, 0), V(0, 3.4, 0.2), V(0, 8, 0)], 2.2 * k, 2.8 * k, bk, up); const ch = ball(4.6, bk, 0, 10, 0, up, [1.35, 1, 0.85]); void ch;
      two(s => { for (let i = 0; i < 4; i++) K.chain([V(0.4 * s, 4.4 + i * 1.7, 2.7 + i * 0.25), V(s * 2.6, 5 + i * 1.8, 2.7), V(s * 4.4, 6.6 + i * 1.7, 0.4)], 0.42 * k, 0.24 * k, i % 2 ? gd : pu, up); cone(0.8, V(s * 1.6, 13, 2.8), V(s * 3.4, 16.4, 4.6), gd, up, 5); });
      K.noSh(ball(1.9, cy, 0, 9.6, 3.2, up, [1.25, 1, 0.6])); const hl = K.noSh(ball(3.6, gl(0x70f0ff, 0.22), 0, 9.6, 3.2, up));
      // 목 · 해골 머리 · 분홍 뿔
      K.chain([V(0, 13, 0), V(0, 16, 0.6), V(0, 18.4, 0.8)], 1.7 * k, 1.1 * k, pu, up); const hd = grp(K, 0, 20 * k, 1.2 * k, up);
      ball(2.1, bk, 0, 0.6, 0, hd, [0.85, 1.1, 1]); ball(1.5, pu, 0, -1.1, 1, hd, [0.85, 0.8, 1]); two(s => K.noSh(ball(0.42, eyeM(0x8ff6f0), s * 0.8, 0.5, 1.75, hd))); [-1, 0, 1].forEach(j => cone(0.24, V(j * 0.55, -0.9, 2), V(j * 0.55, -2, 2.2), gd, hd, 4)); cone(0.7, V(0, 2.4, 0.4), V(0, 10.5, -0.6), pk, hd, 7);
      // 팔 + 두 자루 검
      two(s => { K.chain([V(s * 5.2, 11.6, 0.4), V(s * 8.4, 6.4, 1.6), V(s * 9.6, 0.4, 4.4)], 1.5 * k, 0.9 * k, bk, up); ball(1.8, gd, s * 5.6, 12, 0, up); cyl(0.55, 0.45, V(s * 9, 2.6, 3.6), V(s * 11.4, -6, 6.4), rd, up); const sw = stick(K, new T.ConeGeometry(1.5 * k, 16 * k, 4), pu, V(s * 11.2, -5, 6.2), V(s * 16, -19.6, 11.4), up); sw.scale.z = 0.35;
        [0, 1].forEach(i => { const o = add(new T.TorusGeometry((1.7 + i * 0.5) * k, 0.24 * k, 6, 18), cl, s * 9.6 * k, (1.4 - i * 1.6) * k, (4.2 + i * 0.4) * k, up); o.rotation.set(1.1, 0, s * 0.4); }); });
      // 어깨 뿔 뭉치 + 늘어진 큰 칼날 (오른쪽 = -x)
      const bl = two(s => { const on = (s < 0 && /오른검/.test(n)) || (s > 0 && /왼검/.test(n)), w = grp(K, s * 9 * k, 14.6 * k, -1.6 * k, up), m = on ? lit(0x58e8ff, 1) : pu, m2 = on ? lit(0xc8fbff, 1) : bk;
        K.chain([V(s * -3, -2, 0.6), V(s * 1.6, 1, 0), V(s * 4, 0.6, 0)], 1.6 * k, 1.9 * k, bk, w); [[9, 4.4], [6.4, 8.6], [2.4, 10]].forEach(([x, y], i) => K.chain([V(s * 3, 0.6, 0), V(s * x * 0.7, y * 0.45, -0.6), V(s * x, y, -1.2)], 1.3 * k, 0.24 * k, i === 1 ? gd : bk, w));
        const rg = add(new T.TorusGeometry(1.9 * k, 0.5 * k, 7, 18), cy, s * 3.6 * k, -2.4 * k, 1.4 * k, w); K.noSh(rg);
        const f = quill(5.6, V(s * 4.4, -1, 0), V(s * 6.6, -30, 1.4), m, w); f.scale.x *= 1; quill(2.4, V(s * 5.2, -4, 0.9), V(s * 7, -28, 2.1), m2, w); for (let i = 0; i < 6; i++) cone(0.6, V(s * (6.6 + i * 0.18), -7 - i * 3.4, 0.4), V(s * (9.2 + i * 0.1), -5.6 - i * 3.4, 0.2), on ? m2 : gd, w, 4);
        if (on) K.noSh(ball(1, gl(0x60e8ff, 0.2), s * 5.6, -15, 0.8, w, [5.4, 17, 4])); return w; });
      // 등 뒤 지팡이 둘 + 고리
      two(s => { cyl(0.75, 0.75, V(s * 4, 6, -4), V(s * 7.6, 27, -6), rd, up); ball(1.3, gd, s * 7.8, 28, -6.1, up); }); const arc = add(new T.TorusGeometry(6.2 * k, 0.6 * k, 7, 28, Math.PI), gd, 0, 27.6 * k, -6.1 * k, up); void arc; [-1, 1].forEach(s => cone(0.7, V(s * 6.2, 28, -6.1), V(s * 3.4, 25.4, -6.1), gd, up, 5));
      // 꼬리
      K.chain([V(0, 21, -2), V(0, 16, -8), V(0, 8, -12), V(0, 5, -19)], 1.8 * k, 0.4 * k, bk, b);
      anims.push(t => { up.rotation.x = 0.03 * Math.sin(t * 1.2 + ph); up.position.y = (21 + 0.35 * Math.sin(t * 1.2 + ph)) * k; hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); hl.scale.setScalar(1 + 0.14 * Math.sin(t * 2.6 + ph)); bl.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.05 + 0.04 * Math.sin(t * 1.1 + i + ph)); }); });
      K.beast(); return { top: 53 * k, ls: 6 }; }

    /* ── 쌍송곳니: 땅에 꽂힌 빛나는 검 */
    if (n === '쌍송곳니') { k = r / 5; const { V, cyl, soft, gl, box, ball } = kit(K, k), g = grp(K, 0, 0, 0), sv = soft(0xd8dcea, { metalness: 0.6, roughness: 0.25 }), gd = soft(0xc8a456, { metalness: 0.6, roughness: 0.35 });
      const bld = stick(K, new T.CylinderGeometry(1.1 * k, 0.5 * k, 11 * k, 4), sv, V(0, 0, 0), V(0, 11, 0), g); bld.scale.z = 0.3; box(4.8, 0.8, 1, gd, 0, 11.2, 0, g); cyl(0.4, 0.4, V(0, 11.4, 0), V(0, 15, 0), soft(0x4a4060), g, 7); ball(0.75, gd, 0, 15.4, 0, g);
      const o = K.noSh(add(new T.TorusGeometry(3.6 * k, 0.2 * k, 5, 28), gl(0x60e0f0, 0.8), 0, 0.5 * k, 0, g)); o.rotation.x = Math.PI / 2; const h = K.noSh(ball(1.6, gl(0xffe890, 0.25), 0, 6, 0, g, [1, 3.4, 1])); anims.push(t => { h.scale.set(1 + 0.12 * Math.sin(t * 3 + ph), 3.4, 1); }); return { top: 18 * k, ls: 3.6 }; }

    /* ── 줄: 10m 간격 구체 넷 · 고리 넷 (북서—남동으로 뻗은 줄) / 폭발 투영: 서—동으로 뻗은 줄 */
    { const f = n === '폭발 투영'; k = r / 17.5; const { V, cyl, gl, lit, soft } = kit(K, k), g = grp(K, 0, 0, 0), c = f ? 0xff9a3a : n === '볼로크의 원' ? 0xf0a030 : 0xd84a70, L = f ? 78 : 74; if (!f) g.rotation.y = -Math.PI / 4;
      const ro = K.noSh(cyl(0.45, 0.45, V(-L, 7, 0), V(L, 7, 0), lit(f ? 0xffc070 : 0x60e8e0, 0.9), g, 6)); void ro; const it = [];
      (f ? [-60, -40, -20, 0, 20, 40, 60] : [-52.5, -17.5, 17.5, 52.5]).forEach(x => { let o; if (n === '볼로크의 고리') { o = add(new T.TorusGeometry(3.6 * k, 1.1 * k, 8, 22), lit(c, 0.7), x * k, 7 * k, 0, g); } else { o = add(new T.IcosahedronGeometry((f ? 3 : 4) * k, 1), lit(c, 0.75), x * k, 7 * k, 0, g); add(new T.TorusGeometry((f ? 3.6 : 4.8) * k, 0.4 * k, 5, 18), soft(0x4a3040), 0, 0, 0, o); } K.noSh(o); it.push(o); });
      if (f) { const w = K.noSh(add(new T.PlaneGeometry(2 * L * k, 12 * k), gl(0xff9a3a, 0.22), 0, 6 * k, 0, g)); w.material.side = T.DoubleSide; }
      anims.push(t => it.forEach((o, i) => { o.rotation.y = t * 1.6 + i; })); return { top: 15 * k, ls: 4 }; }
  });

  /* ══ 극 이터널 퀸 ══ */
  window.JamMD.raid(function dtExA3(K, n) {
    if (!/^(이터널 퀸(:오른손|:왼손)?|단말|대회오리|얼음기둥|중력 구체|중력 장치)$/.test(n)) return 0;
    const { T, add, eyeM, anims, ph, r } = K; let k;

    /* ── 이터널 퀸: 짙은 남회색 기계 여왕 · 노란 선이 그려진 달걀꼴 머리 · 눈이 달린 큰 관 · 양옆으로 뻗은 날개 갑판 · 등 뒤 연두빛 톱니 고리 한 쌍 · 길게 뻗은 두 손 */
    if (/^이터널 퀸/.test(n)) { k = r / 24; const { V, cyl, cone, ball, box, soft, gl, lit, quill, two } = kit(K, k);
      const nv = soft(0x3a4656, { metalness: 0.35, roughness: 0.45 }), dk = soft(0x262e3a, { metalness: 0.4, roughness: 0.45 }), st = soft(0x55647a, { metalness: 0.4, roughness: 0.4 }), br = soft(0x7a6444, { metalness: 0.5, roughness: 0.4 }), ye = lit(0xe8e83a, 0.95), lm = lit(0xa4e838, 0.9), cy = lit(0x60c8f0, 0.9), tl = lit(0x40c8a0, 0.5);
      const b = grp(K, 0, 0, 0), up = grp(K, 0, 0, 0, b);
      // 등 뒤 톱니 고리 한 쌍: 연두 테 · 노란 톱니 · 십자 살 · 가운데 푸른 별
      const gears = two(s => { const g = grp(K, s * 25 * k, 23 * k, -7 * k, up), sp = grp(K, 0, 0, 0, g); add(new T.TorusGeometry(15.5 * k, 1.5 * k, 8, 40), nv, 0, 0, 0, g); K.noSh(add(new T.TorusGeometry(13.6 * k, 0.75 * k, 6, 40), lm, 0, 0, 0.7 * k, g));
        for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, o = K.noSh(box(1.6, 3.4, 0.9, i % 3 ? ye : br, Math.sin(a) * 11.2, Math.cos(a) * 11.2, 0.3, sp)); o.rotation.z = -a; } [0, 1].forEach(j => { const o = box(3.2, 25, 1.4, br, 0, 0, -0.4, sp); o.rotation.z = j * Math.PI / 2; }); K.noSh(ball(1.5, cy, 0, 0, 0.8, sp, [1, 3, 0.5])); K.noSh(ball(1.5, cy, 0, 0, 0.8, sp, [3, 1, 0.5]));
        [0.6, 1.6, 2.6].forEach(a => { cone(1.9, V(s * Math.sin(a) * 15, Math.cos(a) * 15, 0), V(s * Math.sin(a) * 21, Math.cos(a) * 21, 0), dk, g, 4); K.noSh(ball(1.1, cy, s * Math.sin(a) * 16, Math.cos(a) * 16, 1.4, g)); }); return sp; });
      // 몸통: 가슴의 노란 얼굴 장식 · 치마처럼 내려오는 기계 기둥
      ball(6.4, nv, 0, 15, 0, up, [1.15, 1.35, 0.9]); K.noSh(ball(3.1, ye, 0, 13.4, 4.6, up, [0.9, 1.15, 0.5])); two(s => { cone(1.4, V(s * 2.6, 10.6, 5), V(s * 0.6, 7, 6), br, up, 4); cyl(2.2, 3.2, V(s * 5, 0, 1), V(s * 4, 11, 0), st, up); cyl(1.4, 2.2, V(s * 9, 0, -1), V(s * 6.6, 12, -1), dk, up); K.chain([V(s * 3, 19, 1), V(s * 8.4, 21, 0), V(s * 13, 18.6, 1)], 2.6 * k, 1.9 * k, nv, up); });
      cyl(3, 4.4, V(0, 0, 0), V(0, 10, 0), dk, up, 10);
      // 머리: 달걀꼴 투구 + 노란 선
      const hd = grp(K, 0, 26 * k, 3.4 * k, up); ball(4.6, st, 0, 0, 0, hd, [0.95, 1.3, 1]); two(s => { K.noSh(K.chain([V(0, 5, 3), V(s * 2.6, 3, 3.6), V(s * 2.2, 0, 4.4), V(0, -3.4, 4)], 0.24 * k, 0.24 * k, ye, hd)); K.noSh(K.chain([V(s * 1, -0.6, 4.7), V(s * 2, 1.4, 4.3), V(0, 2.6, 4.5)], 0.18 * k, 0.18 * k, ye, hd)); });
      cone(1.5, V(0, -4.6, 2.6), V(0, -8, 3), nv, hd, 5);
      // 관: 세로로 긴 고리 방패 안의 노란 눈 + 위 뿔
      const cr = grp(K, 0, 36 * k, 0, up), rg = add(new T.TorusGeometry(5.8 * k, 1.8 * k, 8, 26), nv, 0, 0, 0, cr); rg.scale.set(1, 1.22, 1); K.noSh(add(new T.TorusGeometry(5.8 * k, 0.32 * k, 5, 26), ye, 0, 0, 1.7 * k, cr)).scale.set(1, 1.22, 1); ball(4.6, dk, 0, 0, -0.6, cr, [1, 1.2, 0.4]); const ey = K.noSh(ball(2.2, eyeM(0xf0f04a), 0, 0.4, 1.4, cr, [1.1, 0.95, 0.5])); [[0, 7, 0, 13.4], [-3.6, 6, -6.4, 11], [3.6, 6, 6.4, 11]].forEach(([a, c, d, e]) => cone(0.9, V(a, c, 0), V(d, e, -0.6), dk, cr, 4));
      // 날개 갑판: 위 갑판(노란 눈 · 검은 깃) + 아래 갑판(노란 무늬)
      const wg = two(s => { const w = grp(K, s * 5 * k, 32 * k, -2 * k, up); quill(9, V(s * 1, 0, 0), V(s * 22, 5.4, -1), nv, w); quill(6, V(s * 13, 3.6, -0.6), V(s * 32, 15, -2), dk, w); [0, 1, 2, 3].forEach(i => quill(2.4, V(s * (18 + i * 2.2), 4 + i * 1.6, -1), V(s * (21 + i * 3), -3 + i * 2.4, -2), dk, w)); K.noSh(ball(1.5, eyeM(0xf0f04a), s * 13, 4.4, 1.6, w, [1, 1, 0.5])); K.noSh(K.chain([V(s * 6, 1, 1.6), V(s * 11, 1.6, 1.8), V(s * 17, 3, 1.4)], 0.24 * k, 0.2 * k, ye, w));
        quill(6.4, V(s * 1, -7.6, 1), V(s * 19, -6.6, 1), st, w); K.noSh(K.chain([V(s * 5, -7.2, 2.4), V(s * 11, -6.2, 2.5), V(s * 16, -6.6, 2)], 0.3 * k, 0.24 * k, ye, w)); [0, 1, 2, 3].forEach(i => quill(2, V(s * (7 + i * 2.6), -8, -0.6), V(s * (9 + i * 3), -15, -1.6), tl, w)); return w; });
      // 팔 · 손: 들어 올린 손 쪽이 먼저 벰(오른손 = -x)
      two(s => { const on = (s < 0 && /오른손/.test(n)) || (s > 0 && /왼손/.test(n)), a = on ? [V(s * 12, 18.6, 2), V(s * 21, 20, 8), V(s * 25, 31, 10)] : [V(s * 12, 18.6, 2), V(s * 20, 13, 8), V(s * 29, 8.4, 12)], e = a[2]; K.chain(a, 2 * k, 1.1 * k, nv, up); quill(4.2, a[0], a[1], st, up); K.noSh(K.chain([V(s * 13, 19.8, 3.4), V(s * 19, on ? 20.6 : 14.6, 9)], 0.26 * k, 0.26 * k, ye, up));
        const h = grp(K, 0, 0, 0, up); h.position.set(...e); ball(1.7, st, 0, 0, 0, h); [-2, -1, 0, 1, 2].forEach(i => K.chain(on ? [V(0, 0, 0), V(i * 1.1, 2.6, 0.6), V(i * 1.7, 5, 1.4)] : [V(0, 0, 0), V(s * 2.6, 0.8 - Math.abs(i) * 0.3, i * 1.1), V(s * 5, -0.8, i * 1.7)], 0.55 * k, 0.24 * k, st, h));
        if (on) { K.noSh(ball(4.4, gl(0xffe060, 0.5), 0, 9, 1, h)); K.noSh(ball(2.4, gl(0xfffbe0, 0.95), 0, 9, 1, h)); } });
      anims.push(t => { up.position.y = 0.5 * Math.sin(t * 1.1 + ph) * k; gears.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * t * 0.35; }); wg.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.03 * Math.sin(t * 1.3 + ph); }); hd.rotation.y = 0.1 * Math.sin(t * 0.8 + ph); ey.scale.y = 0.95 * (Math.sin(t * 0.9 + ph) > 0.97 ? 0.15 : 1); });
      K.beast(); return { top: 52 * k, ls: 7 }; }

    /* ── 단말: 빛나는 노란 세모 뿔 장치 (꼭짓점이 앞) */
    if (n === '단말') { k = r / 8; const { V, cone, gl, lit, soft, ball } = kit(K, k), g = grp(K, 0, 9 * k, 0), a = cone(5.6, V(0, 0, -5), V(0, 0, 8), lit(0xf0c828, 0.85), g, 4); void a; cone(6.6, V(0, 0, -7), V(0, 0, -1), soft(0x3a4656, { metalness: 0.4, roughness: 0.4 }), g, 4); const h = K.noSh(ball(8, gl(0xffe060, 0.2), 0, 0, 0, g)); K.noSh(ball(1.2, lit(0xffffff, 1), 0, 0, 8, g)); anims.push(t => { g.rotation.z = t * 0.9; g.position.y = (9 + 0.7 * Math.sin(t * 2 + ph)) * k; h.scale.setScalar(1 + 0.08 * Math.sin(t * 4 + ph)); }); return { top: 19 * k, ls: 4 }; }

    /* ── 대회오리: 위로 갈수록 넓은 초록 바람 고리 */
    if (n === '대회오리') { k = r / 10; const { gl } = kit(K, k), rs = [0, 1, 2, 3, 4, 5].map(i => { const o = K.noSh(add(new T.TorusGeometry((3 + i * 1.5) * k, 0.55 * k, 5, 26, 5.2), gl(i % 2 ? 0x8af0b8 : 0x40c888, 0.75), 0, (1.6 + i * 3.6) * k, 0)); o.rotation.x = Math.PI / 2; return o; }); anims.push(t => rs.forEach((o, i) => { o.rotation.z = t * (5 - i * 0.5) + i; o.position.x = Math.sin(t * 3 + i * 0.8) * 1.1 * k; })); return { top: 24 * k, ls: 4 }; }

    /* ── 얼음기둥: 세로로 긴 푸른 수정 */
    if (n === '얼음기둥') { k = r / 5; const { V, cone, ball, gl } = kit(K, k), ic = K.S(0x9adcff, { transparent: true, opacity: 0.88, roughness: 0.12, emissive: 0x2a78c0, emissiveIntensity: 0.35 }), g = grp(K, 0, 0, 0); cone(3, V(0, 7, 0), V(0, 22, 0), ic, g, 6); cone(3, V(0, 7, 0), V(0, 0, 0), ic, g, 6); [[2.6, 0.5, 8], [-2.4, 0.9, 7], [0.4, -2.6, 6]].forEach(([x, z, h]) => cone(1.3, V(x * 0.6, 1, z * 0.6), V(x * 1.7, h, z * 1.7), ic, g, 5)); const o = K.noSh(ball(5.6, gl(0x80d0ff, 0.16), 0, 10, 0, g, [0.8, 1.9, 0.8])); anims.push(t => o.scale.set(0.8 + 0.06 * Math.sin(t * 3 + ph), 1.9, 0.8)); return { top: 24 * k, ls: 4 }; }

    /* ── 중력 구체: 보랏빛 구 + 도는 고리 */
    if (n === '중력 구체') { k = r / 7; const { ball, gl, lit } = kit(K, k), g = grp(K, 0, 9 * k, 0); ball(4.6, K.S(0x3a2058, { roughness: 0.3, flatShading: false }), 0, 0, 0, g); K.noSh(ball(6, gl(0xa060ff, 0.3), 0, 0, 0, g)); const q = [0, 1].map(i => { const o = K.noSh(add(new T.TorusGeometry(7 * k, 0.35 * k, 5, 28), lit(0xc090ff, 0.9), 0, 0, 0, g)); o.rotation.x = 1 + i; return o; }); anims.push(t => q.forEach((o, i) => { o.rotation.y = t * (1.4 + i * 0.6); })); return { top: 18 * k, ls: 4 }; }

    /* ── 중력 장치: 밟으면 떠오르거나 내려오는 바닥 장치 */
    { k = r / 6; const { gl, lit, ball } = kit(K, k), g = grp(K, 0, 0, 0); add(new T.CylinderGeometry(5.4 * k, 6 * k, 1 * k, 20), K.S(0x3a3050, { roughness: 0.5 }), 0, 0.5 * k, 0, g); const a = K.noSh(add(new T.TorusGeometry(4.6 * k, 0.4 * k, 5, 28), lit(0xb070ff, 0.95), 0, 1.2 * k, 0, g)); a.rotation.x = Math.PI / 2; const u = [0, 1, 2].map(i => { const o = K.noSh(add(new T.TorusGeometry(3.4 * k, 0.22 * k, 5, 24), gl(0xc8a0ff, 0.7), 0, 0, 0, g)); o.rotation.x = Math.PI / 2; return o; }); void ball; anims.push(t => u.forEach((o, i) => { const f = (t * 0.5 + i / 3) % 1; o.position.y = (1.4 + f * 9) * k; o.scale.setScalar(1 - f * 0.4); })); return { top: 6 * k, ls: 3.4 }; }
  });
})();
