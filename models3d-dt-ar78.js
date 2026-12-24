/* models3d-dt-ar78.js — 아르카디아 선수권: 크루저급 3 · 4 모형
 *   브루트 어보미네이터(형태 몽둥이 · 날붙이 · 쌍격 · 쌍격몽 · 쌍격날 · 팔오른 · 팔왼) · 새싹 어보미네이터(형태 쓰러짐) · 포자 주머니
 *   하울링 블레이드(형태 바람 · 땅 · 오른 · 왼) · 하울링 블레이드의 환영(형태 오른 · 왼) · 빛송곳니 · 바람의 늑대머리 · 땅의 늑대머리 · 바람의 에테르 덩어리 · 땅의 에테르 덩어리
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(형태는 이름:형태)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function dtAr78(K, n) {
    if (!/^(브루트 어보미네이터|새싹 어보미네이터|포자 주머니|하울링 블레이드|하울링 블레이드의 환영|빛송곳니|바람의 늑대머리|땅의 늑대머리|바람의 에테르 덩어리|땅의 에테르 덩어리)(:|$)/.test(n)) return 0;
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
    // 불꽃 다발: 뾰족한 불길 몇 개가 일렁임
    const fire = (x, y, z, q, par, cnt) => { const g = grp(K, x * k, y * k, z * k, par), fs = []; for (let i = 0; i < (cnt || 6); i++) { const a = i / (cnt || 6) * Math.PI * 2, c = i % 2 ? 0xffc040 : 0xff6a1a; fs.push(K.noSh(cone(q * 0.42, V(Math.cos(a) * q * 0.5, -q * 0.3, Math.sin(a) * q * 0.5), V(Math.cos(a) * q * 0.75, q * (1.5 + (i % 3) * 0.3), Math.sin(a) * q * 0.75), gl(c, 0.82), g, 6))); } anims.push(t => { g.scale.y = 1 + 0.22 * Math.sin(t * 9 + ph + x); g.rotation.y = 0.25 * Math.sin(t * 5 + ph); }); return g; };

    /* ── 브루트 어보미네이터: 외눈 · 붉은 갈기 · 뿔 둘 · 잿빛 상체에 붉은 끈 · 덩굴로 된 하체(발끝은 붉은 꽃봉오리) · 등의 보랏빛 큰 잎(주황 테두리)과 굵은 덩굴손 넷
       몽둥이 = 오른손 나무 몽둥이 · 날붙이 = 왼손 칼 · 쌍격 = 둘 다(쌍격몽 / 쌍격날 = 그 무기만 빛남) · 팔오른 / 팔왼 = 그 팔이 빛나고 다른 손 무기만 남음 (앞 = +z 라서 오른팔 = -x) */
    if (nm === '브루트 어보미네이터') { k = r / 8 * 1.75;
      const gn = soft(0x3a5236, { roughness: 0.8 }), gn2 = soft(0x26382a, { roughness: 0.85 }), gy = soft(0x9a9c9a), gy2 = soft(0x55585a), rd = soft(0xc02a22, { emissive: 0x4a0806, emissiveIntensity: 0.4 }), lf = soft(0x4a4660, { roughness: 0.45 }), or = soft(0xf07a28, { emissive: 0x7a2c08, emissiveIntensity: 0.5 }), wh = soft(0xf0e8dc), dk = soft(0x1a1214), wood = soft(0x7a5a34, { roughness: 0.9 }), stn = soft(0x8a8a80, { roughness: 0.9 }), bl = soft(0xb0a8a0, { metalness: 0.3, roughness: 0.4 });
      const b = grp(K, 0, 0, 0), club = /몽둥이|쌍격|팔왼/.test(fm), blade = /날붙이|쌍격|팔오른/.test(fm), gC = fm === '쌍격몽', gB = fm === '쌍격날', gA = fm === '팔오른' ? -1 : fm === '팔왼' ? 1 : 0;
      // 덩굴 다리 다섯 + 붉은 발끝
      [20, 88, 150, 210, 272, 340].forEach((d, i) => { const a = d * Math.PI / 180, x = Math.sin(a), z = Math.cos(a), q = i % 2 ? 1 : 1.08; K.chain([V(x * 0.9, 5.2, z * 0.9), V(x * 3.4 * q, 5.4, z * 3.0 * q), V(x * 4.7 * q, 3.0, z * 4.1 * q), V(x * 4.9 * q, 0.7, z * 4.4 * q)], 1.15 * k, 0.6 * k, i % 2 ? gn : gn2, b); ball(0.62, rd, x * 5.1 * q, 0.45, z * 4.7 * q, b, [1, 0.7, 1]); [-1, 0, 1].forEach(s => cone(0.24, V(x * 5.1 * q + s * z * 0.35, 0.4, z * 4.7 * q - s * x * 0.35), V(x * 6.1 * q + s * z * 0.7, 0.1, z * 5.7 * q - s * x * 0.7), rd, b, 5)); });
      cyl(1.9, 1.3, V(0, 4.4, 0), V(0, 7.4, 0.1), gn, b, 14); [0, 1, 2, 3, 4, 5].forEach(i => { const a = i / 6 * Math.PI * 2; K.chain([V(Math.sin(a) * 1.3, 7.4, Math.cos(a) * 1.2), V(Math.sin(a) * 1.75, 5.8, Math.cos(a) * 1.7), V(Math.sin(a) * 1.5, 4.0, Math.cos(a) * 1.5)], 0.42 * k, 0.24 * k, gn2, b); });
      // 상체: 앞으로 굽은 넓은 등 · 잿빛 가슴 · 붉은 무늬
      stick(K, new T.CylinderGeometry(3.3 * k, 1.6 * k, 3.8 * k, 16), gy2, V(0, 7.2, 0), V(0, 10.9, 0.5), b).scale.z = 0.72; two(sx => ball(1.7, gy, sx * 1.35, 10.1, 1.5, b, [1.05, 0.78, 0.62])); two(sx => K.noSh(box(0.28, 1.7, 0.2, rd, sx * 0.55, 8.9, 1.95, b)));
      // 등의 큰 잎: 주황 테두리 + 보랏빛 면
      const leaf = (x, y, z, tx, ty, w, h) => { const g = grp(K, x * k, y * k, z * k, b); g.rotation.set(tx, 0, ty); const o = ball(1, or, 0, h * 0.5, 0, g, [w * 1.12, h * 0.62, 0.14]); const i = ball(1, lf, 0, h * 0.5, 0.09, g, [w, h * 0.55, 0.16]); cone(w * 0.5, V(0, h * 0.95, 0), V(0, h * 1.32, 0), or, g, 4).scale.z = 0.3; o.castShadow = i.castShadow = true; return g; };
      [-1.25, -0.8, -0.38, 0, 0.38, 0.8, 1.25].forEach((q, i) => leaf(-Math.sin(q) * 1.5, 11.0 + Math.cos(q) * 0.7, -1.5, -0.35, q, 1.25, 3.7 + (i % 2) * 0.5)); [-0.95, -0.3, 0.3, 0.95].forEach(q => leaf(-Math.sin(q) * 0.9, 11.3, -0.9, -0.15, q, 0.8, 2.4));
      two(sx => [[sx * 0.9, 12.3, -0.5], [sx * 1.9, 12.0, -0.6]].forEach(p => ball(0.62, gy2, ...p, b)));
      // 등에서 뻗은 굵은 덩굴손 넷
      const tn = [-1, 1].flatMap(sx => [[9.6, 4.6, 15.6, -4.2], [8.4, 6.2, 10.4, -4.6]].map(([y0, x1, y1, z1], i) => { const g = grp(K, sx * 1.4 * k, y0 * k, -1.2 * k, b); K.chain([V(0, 0, 0), V(sx * x1 * 0.55, (y1 - y0) * 0.45, z1 * 0.6), V(sx * x1, (y1 - y0) * 0.9, z1), V(sx * (x1 + 2.6), (y1 - y0) * (i ? 0.4 : 1.05), z1 - 0.6)], (i ? 0.85 : 1.1) * k, 0.3 * k, i ? gn2 : gn, g); return g; }));
      // 머리: 외눈 · 뿔 · 붉은 갈기 · 송곳니 난 입
      const hd = grp(K, 0, 12.1 * k, 2.5 * k, b); ball(1.75, gn, 0, 0, 0, hd, [1, 1.02, 0.95]); K.noSh(ball(0.86, wh, 0, 0.32, 1.15, hd, [1.1, 0.95, 0.6])); K.noSh(ball(0.5, eyeM(0xff3a20), 0, 0.32, 1.52, hd)); K.noSh(ball(0.2, dk, 0, 0.32, 1.98, hd)); box(2.1, 0.4, 0.5, gn2, 0, 1.05, 1.4, hd);
      K.noSh(box(1.7, 0.7, 0.6, dk, 0, -0.85, 1.25, hd)); two(sx => { cone(0.22, V(sx * 0.62, -1.2, 1.5), V(sx * 0.7, -0.1, 1.75), wh, hd, 5); cone(0.14, V(sx * 0.25, -0.5, 1.6), V(sx * 0.25, -1.0, 1.65), wh, hd, 4); K.chain([V(sx * 1.2, 0.9, 0.5), V(sx * 2.6, 1.0, 1.0), V(sx * 3.1, 1.9, 1.8), V(sx * 2.9, 2.6, 2.4)], 0.46 * k, 0.12 * k, soft(0xb08070), hd); });
      for (let i = 0; i < 17; i++) { const a = i / 17 * Math.PI * 2, q = 1.25; cone(0.55, V(Math.cos(a) * q * 0.8, 0.9 + Math.sin(a) * q * 0.35, -0.3), V(Math.cos(a) * 1.9, 1.7 + Math.sin(a) * 1.0 - (i % 2) * 0.5, -1.7 - (i % 3) * 0.4), rd, hd, 5); } ball(1.35, rd, 0, 0.95, -0.35, hd, [1.05, 0.7, 1.05]);
      // 팔: 큰 어깨 · 붉은 끈 · 무기
      const arms = two(sx => { const a = grp(K, sx * 3.1 * k, 10.6 * k, 0.5 * k, b), e = [sx * 2.0, -2.0, 0.6], h = [sx * 2.3, -3.4, 3.0]; ball(1.95, gy, 0, 0.1, 0, a, [1.05, 1, 1]); cyl(1.4, 1.15, V(sx * 0.4, -0.2, 0), V(...e), gy, a, 11); two(q => cyl(1.36, 1.3, V(sx * (1.0 + q * 0.28), -1.0 - q * 0.3, 0.3), V(sx * (1.22 + q * 0.28), -1.24 - q * 0.3, 0.35), rd, a, 11)); cyl(1.2, 1.0, V(...e), V(...h), gy2, a, 11); ball(1.2, gy2, ...h, a); [0, 1, 2].forEach(i => cone(0.24, V(h[0] + (i - 1) * 0.55, h[1] - 0.1, h[2] + 0.9), V(h[0] + (i - 1) * 0.7, h[1] - 0.8, h[2] + 1.7), dk, a, 4));
        if (sx < 0 && club) { const w = grp(K, h[0] * k, h[1] * k, h[2] * k, a); w.rotation.set(0.5, 0, 0.55); const m1 = gC ? soft(0xffc060, { emissive: 0xff8a20, emissiveIntensity: 1.1 }) : wood; cyl(0.5, 0.75, V(0, -1.5, 0), V(0, 3.4, 0), m1, w, 9); cyl(0.95, 2.0, V(0, 3.0, 0), V(0, 7.6, 0), m1, w, 11); ball(2.0, gC ? m1 : stn, 0, 7.7, 0, w, [1, 0.6, 1]); for (let i = 0; i < 9; i++) { const q = i * 2.2; cone(0.4, V(Math.cos(q) * 1.5, 4.6 + (i % 3) * 1.2, Math.sin(q) * 1.5), V(Math.cos(q) * 2.9, 5.0 + (i % 3) * 1.2, Math.sin(q) * 2.9), stn, w, 5); } if (gC) K.noSh(ball(3.2, gl(0xffa040, 0.26), 0, 5.6, 0, w, [1, 1.3, 1])); }
        if (sx > 0 && blade) { const w = grp(K, h[0] * k, h[1] * k, h[2] * k, a); w.rotation.set(0.5, 0, -0.55); const m1 = gB ? soft(0xffc8f0, { emissive: 0xff60c8, emissiveIntensity: 1.0 }) : bl; cyl(0.42, 0.42, V(0, -1.5, 0), V(0, 1.4, 0), wood, w, 8); box(2.6, 0.5, 0.8, stn, 0, 1.5, 0, w); box(1.9, 6.4, 0.42, m1, 0, 4.9, 0, w); cone(1.35, V(0, 8.1, 0), V(0, 10.6, 0), m1, w, 4).scale.z = 0.3; [0, 1, 2, 3].forEach(i => cone(0.4, V(0.8, 3 + i * 1.4, 0), V(1.9, 3.6 + i * 1.4, 0), m1, w, 4)); if (gB) K.noSh(ball(3.0, gl(0xff80d0, 0.26), 0, 5.6, 0, w, [0.9, 1.6, 0.9])); }
        if (gA === sx) { K.noSh(ball(2.7, gl(0xffa040, 0.32), ...h, a)); K.noSh(ball(2.3, gl(0xffc060, 0.3), ...e, a)); fire(h[0], h[1], h[2], 1.7, a, 8); }
        return a; });
      anims.push(t => { b.position.y = Math.sin(t * 1.6 + ph) * 0.12 * k; tn.forEach((g, i) => { g.rotation.z = 0.08 * Math.sin(t * 1.3 + ph + i * 1.4); g.rotation.x = 0.07 * Math.cos(t * 1.1 + ph + i); }); arms.forEach((a, i) => { a.rotation.x = 0.07 * Math.sin(t * 1.5 + ph + i * 1.8); }); hd.rotation.y = 0.12 * Math.sin(t * 0.8 + ph); });
      K.beast(); return { top: 16.5 * k, ls: 6.4 }; }

    /* ── 새싹 어보미네이터: 보랏빛 꽃잎이 겹겹인 식물 · 아래로 숙인 꽃머리 / 쓰러짐 = 시들어 누움 */
    if (nm === '새싹 어보미네이터') { k = r / 6.5 * 1.15; const dn = /쓰러짐/.test(fm), pu = soft(dn ? 0x5a5460 : 0x6a4a9a, { emissive: dn ? 0 : 0x2a1450, emissiveIntensity: 0.35 }), pu2 = soft(dn ? 0x4a4650 : 0x3a3f86), gn = soft(dn ? 0x4a4c40 : 0x3c5a34), ye = eyeM(0xffc040); const b = grp(K, 0, 0, 0);
      [0, 1].forEach(l => { for (let i = 0; i < 7; i++) { const a = (i + l * 0.5) / 7 * Math.PI * 2, g = grp(K, 0, (0.8 + l * 0.8) * k, 0, b); g.rotation.y = a; const p = ball(1, l ? pu : pu2, 0, 0.35, 2.6 - l * 0.5, g, [1.15, 0.28, 2.3 - l * 0.4]); p.rotation.x = -0.22 - l * 0.3; cone(0.55, V(0, 0.8 + l * 0.6, 4.4 - l * 0.8), V(0, 1.6 + l * 0.9, 6.2 - l), l ? pu : pu2, g, 5); } });
      const st = grp(K, 0, 1.2 * k, 0, b); if (dn) st.rotation.x = 1.15; K.chain([V(0, 0, 0), V(0, 3.4, -0.7), V(0, 6.4, -0.3), V(0, 8.0, 1.4)], 0.85 * k, 0.55 * k, gn, st); const h = grp(K, 0, 7.9 * k, 1.9 * k, st); h.rotation.x = 0.55; ball(1.35, gn, 0, 0.2, 0, h); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(0.95, V(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.6), V(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 2.0), i % 2 ? pu : pu2, h, 5); } if (!dn) K.noSh(ball(0.75, ye, 0, 0, 1.2, h));
      two(sx => { const v = grp(K, sx * 0.8 * k, 2.2 * k, 0, st); K.chain([V(0, 0, 0), V(sx * 2.4, 2.4, 0.6), V(sx * 4.2, 1.8, 1.8), V(sx * 4.8, 0.2, 2.8)], 0.42 * k, 0.16 * k, gn, v); });
      anims.push(t => { if (!dn) { st.rotation.z = 0.09 * Math.sin(t * 1.7 + ph); h.rotation.y = 0.16 * Math.sin(t * 1.1 + ph); } }); return { top: (dn ? 6 : 14) * k, ls: 4 }; }

    /* ── 포자 주머니: 바닥에서 부푼 갈색 봉오리 */
    if (nm === '포자 주머니') { k = r / 5 * 1.0; const br = soft(0x8a5a30), br2 = soft(0x5a3a20), gn = soft(0x4a7a3a), b = grp(K, 0, 0, 0); ball(3.0, br, 0, 3.0, 0, b, [1, 1.15, 1]); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.chain([V(Math.cos(a) * 2.2, 0.6, Math.sin(a) * 2.2), V(Math.cos(a) * 3.05, 3, Math.sin(a) * 3.05), V(Math.cos(a) * 1.2, 6.1, Math.sin(a) * 1.2)], 0.42 * k, 0.26 * k, br2, b); cone(0.6, V(Math.cos(a) * 2.6, 0.2, Math.sin(a) * 2.6), V(Math.cos(a) * 5, 0.9, Math.sin(a) * 5), gn, b, 4); } cone(1.0, V(0, 5.6, 0), V(0, 8.2, 0), gn, b, 6);
      anims.push(t => b.scale.setScalar(1 + 0.05 * Math.sin(t * 3 + ph))); return { top: 9 * k, ls: 2.6 }; }
    /* ── 하울링 블레이드: 금빛 늑대 갈기 투구 · 검은 갑옷에 흰 어깨 · 보랏빛 허리 천 · 금빛 꼬리 · 푸른 기운의 대검 · 떠 있는 송곳니 넷
       형태 바람 / 땅 = 검 기운 색 · 오른 / 왼 = 검을 그쪽으로 뻗음 (앞 = +z 라서 오른팔 = -x) · 환영 = 어두운 남색에 푸른 빛 */
    if (nm === '하울링 블레이드' || nm === '하울링 블레이드의 환영') { const gh = nm !== '하울링 블레이드'; k = r / 8 * (gh ? 1.12 : 1.18);
      const bk = soft(gh ? 0x1c2440 : 0x2a2c36, { roughness: 0.4, metalness: 0.35 }), sv = soft(gh ? 0x3a4a78 : 0xaab0bc, { roughness: 0.35, metalness: 0.35 }), wh = soft(gh ? 0x5a70a8 : 0xf0eee8, { roughness: 0.4 }), gd = soft(gh ? 0x4a68b0 : 0xe8b440, { roughness: 0.4, emissive: gh ? 0x10204a : 0x5a3a08, emissiveIntensity: 0.5 }), vi = soft(gh ? 0x2a3a78 : 0x4a3a98, { side: T.DoubleSide });
      const ec = fm === '바람' ? 0x4ae08a : fm === '땅' ? 0xf0a030 : 0x3a90ff, en = soft(ec, { emissive: ec, emissiveIntensity: 0.9 }), eg = gl(ec, 0.3), eye = eyeM(gh ? 0x7ac0ff : 0xff4030), b = grp(K, 0, 0, 0);
      // 다리 · 허리 천 · 꼬리
      two(sx => { cyl(0.72, 0.95, V(sx * 1.35, 0.8, 0.3), V(sx * 1.0, 3.6, 0.15), bk, b, 9); cyl(0.95, 1.05, V(sx * 1.0, 3.6, 0.15), V(sx * 0.75, 6.2, 0), bk, b, 9); box(1.25, 0.75, 2.3, sv, sx * 1.4, 0.4, 0.6, b); box(1.0, 2.0, 0.5, sv, sx * 1.25, 2.4, 0.95, b); ball(0.62, gd, sx * 1.05, 3.75, 0.85, b); });
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 4.1, g = grp(K, 0, 6.5 * k, 0, b); g.rotation.y = Math.PI + a; const c = box(1.15, 3.6, 0.12, vi, 0, -1.7, 1.55, g); c.rotation.x = -0.2; box(1.15, 0.24, 0.16, gd, 0, -3.35, 1.88, g).rotation.x = -0.2; }
      const tl = grp(K, 0, 6.2 * k, -1.2 * k, b); K.chain([V(0, 0, 0), V(0.3, -0.6, -2.2), V(0.9, 0.4, -4.0), V(0.7, 2.0, -5.0)], 0.62 * k, 0.2 * k, gd, tl); ball(0.75, gd, 0.55, -0.1, -3.0, tl, [0.9, 0.9, 1.5]);
      // 몸통 · 어깨
      stick(K, new T.CylinderGeometry(2.05 * k, 1.35 * k, 4.2 * k, 14), bk, V(0, 6.1, 0), V(0, 10.3, 0.1), b).scale.z = 0.72; two(sx => { ball(1.15, sv, sx * 0.95, 9.4, 0.85, b, [1, 0.85, 0.6]); box(0.28, 2.6, 0.3, gd, sx * 0.4, 7.9, 1.25, b); }); K.noSh(ball(0.55, en, 0, 9.0, 1.45, b));
      two(sx => { const s = grp(K, sx * 2.75 * k, 10.4 * k, 0, b); s.rotation.z = -sx * 0.35; ball(1.55, wh, 0, 0.1, 0, s, [1.15, 0.78, 1.05]); box(2.3, 0.35, 2.4, gd, sx * 0.25, -0.65, 0, s); cone(0.55, V(sx * 0.7, 0.5, -0.2), V(sx * 2.7, 1.8, -0.9), wh, s, 5); cone(0.4, V(sx * 0.6, 0.3, 0.6), V(sx * 2.2, 0.9, 1.2), wh, s, 5); });
      // 머리: 늑대 투구 + 금빛 갈기
      const hd = grp(K, 0, 12.1 * k, 0.3 * k, b); ball(1.2, bk, 0, 0, 0, hd, [0.95, 1.05, 1]); cone(0.75, V(0, -0.15, 0.7), V(0, -0.35, 2.4), sv, hd, 6); two(sx => { K.noSh(ball(0.2, eye, sx * 0.45, 0.2, 1.05, hd)); cone(0.42, V(sx * 0.65, 0.8, 0), V(sx * 1.05, 2.5, -0.35), gd, hd, 4); });
      for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * 3.7; cone(0.42, V(Math.sin(a) * 0.9, 0.35 + Math.cos(a) * 0.7, -0.35), V(Math.sin(a) * 1.9, 0.5 + Math.cos(a) * 1.75, -1.7 - (i % 2) * 0.8), gd, hd, 5); } K.chain([V(0, 0.8, -0.8), V(0, 0.4, -2.2), V(0, -1.4, -2.8), V(0, -3.0, -2.6)], 0.6 * k, 0.16 * k, gd, hd);
      // 팔 + 대검
      const sd = fm === '왼' ? 1 : -1, out = fm === '왼' || fm === '오른';
      const arms = two(sx => { const a = grp(K, sx * 2.7 * k, 9.9 * k, 0, b), hold = sx === sd, e = hold && out ? [sx * 2.0, 0.6, 0.6] : [sx * 0.9, -1.9, 0.3], h = hold && out ? [sx * 3.7, 1.7, 1.2] : hold ? [sx * 1.6, -3.0, 1.9] : [sx * 0.8, -3.7, 1.0];
        cyl(0.72, 0.62, V(0, 0, 0), V(...e), bk, a, 9); cyl(0.7, 0.55, V(...e), V(...h), sv, a, 9); ball(0.62, bk, ...h, a);
        if (hold) { const w = grp(K, h[0] * k, h[1] * k, h[2] * k, a); w.rotation.set(out ? 0.25 : 0.95, 0, out ? -sx * 0.95 : -sx * 0.75); cyl(0.28, 0.28, V(0, -1.6, 0), V(0, 1.2, 0), bk, w, 7); box(2.5, 0.6, 0.8, wh, 0, 1.4, 0, w); box(1.5, 2.4, 0.62, bk, 0, 2.8, 0, w); two(q => box(0.3, 2.6, 0.75, gd, q * 0.75, 2.8, 0, w));
          const B = grp(K, 0, 3.9 * k, 0, w); box(1.35, 6.2, 0.32, en, 0, 3.1, 0, B); cone(0.92, V(0, 6.1, 0), V(0, 9.3, 0), en, B, 4).scale.z = 0.32; K.noSh(ball(1, eg, 0, 4.4, 0, B, [1.7, 5.4, 0.9])); }
        return a; });
      // 떠 있는 송곳니 넷
      const fl = gh ? [] : [[-1, 13.2, 4.6], [1, 13.2, 4.6], [-1, 7.6, 4.4], [1, 7.6, 4.4]].map(([sx, y, x], i) => { const g = grp(K, sx * x * k, y * k, -1.6 * k, b); g.rotation.z = -sx * (i < 2 ? 0.85 : 1.9); box(0.95, 1.5, 0.4, wh, 0, 0, 0, g); cone(0.68, V(0, 0.7, 0), V(0, 2.3, 0), wh, g, 4).scale.z = 0.45; box(1.05, 0.35, 0.5, vi, 0, 0.1, 0, g); K.noSh(cone(0.34, V(0, -0.7, 0), V(0, -1.9, 0), en, g, 4)); return g; });
      anims.push(t => { b.position.y = Math.sin(t * 1.7 + ph) * 0.08 * k; tl.rotation.y = 0.22 * Math.sin(t * 1.4 + ph); arms.forEach((a, i) => { a.rotation.x = 0.05 * Math.sin(t * 1.6 + ph + i); }); fl.forEach((g, i) => { g.position.y = ([13.2, 13.2, 7.6, 7.6][i] + 0.4 * Math.sin(t * 2 + i * 1.5)) * k; }); });
      K.beast(); return { top: 15.6 * k, ls: 5.6 }; }

    /* ── 빛송곳니: 흰 판 네 장이 겹친 떠 있는 단검 · 보랏빛 띠 · 금빛 테두리 · 앞뒤로 푸른 빛 */
    if (nm === '빛송곳니') { k = r / 6 * 1.15; const wh = soft(0xe8e6f0, { roughness: 0.4 }), pu = soft(0x5a3a9a), gd = soft(0xe0a840), en = soft(0x5a9aff, { emissive: 0x3a7aff, emissiveIntensity: 1 }), b = grp(K, 0, 4.6 * k, 0);
      [1, -1].forEach(q => { two(sx => { const g = grp(K, sx * 0.75 * k, 0, q * 0.4 * k, b); g.rotation.y = q < 0 ? Math.PI : 0; g.rotation.z = sx * 0.12; box(1.15, 0.5, 2.6, wh, 0, 0, 1.6, g); const c = cone(0.85, V(0, 0, 2.8), V(0, 0, 5.4), wh, g, 4); c.scale.y = 1; box(1.25, 0.56, 0.5, pu, 0, 0.02, 1.2, g); box(0.16, 0.6, 3.6, gd, sx * q * 0.6, 0, 2.3, g); }); K.noSh(cone(0.4, V(0, 0, q * 1.5), V(0, 0, q * 7.4), en, b, 5)); });
      K.noSh(ball(1.05, en, 0, 0, 0, b)); anims.push(t => { b.position.y = (4.6 + 0.35 * Math.sin(t * 2.4 + ph)) * k; b.rotation.z = 0.12 * Math.sin(t * 1.7 + ph); }); return { top: 8 * k, ls: 3 }; }

    /* ── 바람 / 땅의 늑대머리: 기운으로 된 큰 늑대 머리 (초록 바람 / 누런 흙) */
    if (nm === '바람의 늑대머리' || nm === '땅의 늑대머리') { k = r / 7 * 1.25; const w = nm[0] === '바', c = w ? 0x5ad08a : 0xc8923a, c2 = w ? 0xa8f0c0 : 0xf0c870, m = soft(c, { emissive: w ? 0x1a7a40 : 0x6a3a08, emissiveIntensity: 0.6, roughness: 0.7 }), m2 = soft(c2, { emissive: w ? 0x2a9a58 : 0x8a5a10, emissiveIntensity: 0.6 }), dk = soft(w ? 0x1c4a30 : 0x4a2c10), b = grp(K, 0, 5.6 * k, -1.2 * k);
      ball(2.7, m, 0, 0.4, 0, b, [0.95, 0.9, 1.05]); const up = stick(K, new T.CylinderGeometry(0.85 * k, 1.85 * k, 3.9 * k, 8), m, V(0, 0.2, 1.6), V(0, -0.25, 5.4), b); up.scale.x = 0.85; ball(0.5, dk, 0, 0.3, 5.5, b); const jw = grp(K, 0, -1.2 * k, 1.0 * k, b); stick(K, new T.CylinderGeometry(0.6 * k, 1.35 * k, 3.6 * k, 8), m, V(0, -0.3, 0.2), V(0, -1.3, 3.7), jw); box(1.5, 0.5, 2.8, dk, 0, 0.3, 1.9, jw);
      two(sx => { K.noSh(ball(0.4, eyeM(w ? 0xf0ffe0 : 0xfff0a0), sx * 1.25, 1.15, 1.95, b)); cone(0.95, V(sx * 1.5, 2.0, -0.4), V(sx * 2.3, 5.0, -1.2), m, b, 4); cone(0.5, V(sx * 1.5, 2.2, -0.1), V(sx * 2.1, 4.2, -0.7), dk, b, 4); [2.6, 4.2].forEach(z => { cone(0.26, V(sx * 0.8, -0.6, z), V(sx * 0.8, -1.7, z + 0.1), m2, b, 4); cone(0.2, V(sx * 0.6, -0.8, z - 1.0), V(sx * 0.6, 0.2, z - 0.9), m2, jw, 4); }); });
      const mn = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; mn.push(cone(0.85, V(Math.cos(a) * 1.9, 0.4 + Math.sin(a) * 1.8, -0.7), V(Math.cos(a) * 3.5, 0.6 + Math.sin(a) * 3.3, -4.2 - (i % 3) * 1.1), i % 2 ? m : m2, b, 5)); }
      anims.push(t => { jw.rotation.x = 0.16 + 0.14 * Math.sin(t * 2 + ph); b.position.y = (5.6 + 0.3 * Math.sin(t * 1.6 + ph)) * k; mn.forEach((q, i) => { q.scale.y = 1 + 0.14 * Math.sin(t * 4 + i); }); }); return { top: 11.5 * k, ls: 3.6 }; }

    /* ── 에테르 덩어리: 바람 = 초록 공(소용돌이 고리) · 땅 = 누런 육면체 */
    if (nm === '바람의 에테르 덩어리' || nm === '땅의 에테르 덩어리') { k = r / 6 * 1.1; const w = nm[0] === '바', b = grp(K, 0, 5 * k, 0), m = soft(w ? 0x3ac070 : 0xd8902a, { emissive: w ? 0x1a8a48 : 0x8a4a08, emissiveIntensity: 0.7 }), m2 = soft(w ? 0xb0f8d0 : 0xffd070, { emissive: w ? 0x40c080 : 0xc07818, emissiveIntensity: 0.8 });
      if (w) { ball(2.7, m, 0, 0, 0, b); [0, 1, 2].forEach(i => { const q = add(new T.TorusGeometry((3.1 + i * 0.35) * k, 0.22 * k, 6, 28, 4.6), m2, 0, 0, 0, b); q.rotation.set(1.2 + i * 0.5, i * 1.1, 0); }); } else { const c = box(4.4, 4.4, 4.4, m, 0, 0, 0, b); c.rotation.set(0.6, 0.6, 0); const e = new T.LineSegments(new T.EdgesGeometry(c.geometry), new T.LineBasicMaterial({ color: 0xffe090 })); e.rotation.copy(c.rotation); b.add(e); box(2.0, 2.0, 2.0, m2, 0, 3.6, 0, b).rotation.set(0.4, 0.9, 0.3); }
      anims.push(t => { b.rotation.y = t * 0.9 + ph; b.position.y = (5 + 0.4 * Math.sin(t * 2 + ph)) * k; }); return { top: 10 * k, ls: 3 }; }
    return 0;
  });
})();
