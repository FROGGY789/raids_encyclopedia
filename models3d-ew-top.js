/* models3d-ew-top.js — 절 오메가 검증전 모형
 * 오메가(네 다리 기계)는 알파편 3층 모형을 그대로 씀 · 여기서는 새 모습만: 최종형 오메가 · 무기가 다른 오메가 M/F · 후면 유닛 · 색 주먹 · 회전 팔 유닛 · 알파 오메가 · 운석
 * JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음 · models3d-raid.js 보다 먼저 불러야 「오메가 M:방패」 같은 모양이 붙음
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };
  const NAMES = /^(오메가:최종|오메가\(1단계\)|오메가\(3단계\)|오메가 M:(검|방패|금빛)|오메가 F:(지팡이|칼날|금빛)|후면 유닛|로켓 주먹:(노랑|파랑)|(왼팔|오른팔) 유닛:(주황|파랑|기본)|알파 오메가|세계의 메테오|세계의 혜성)$/;

  window.JamMD.raid(function ewTop(K, n) {
    if (!NAMES.test(n)) return 0;
    const { T, g, add, S, glowM, eyeM, anims, ph, r } = K, V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), 10), m, a, b, par);
    const cone = (q, a, b, m, par) => stick(K, new T.ConeGeometry(q * k, D(a, b), 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 13), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const ring = (R, t, m, x, y, z, par, rx) => { const o = K.noSh(add(new T.TorusGeometry(R * k, t * k, 8, 36), m, x * k, y * k, z * k, par)); o.rotation.x = rx == null ? Math.PI / 2 : rx; return o; };
    const iron = (c, o) => S(c, Object.assign({ metalness: 0.5, roughness: 0.34 }, o || {}));
    const two = f => [-1, 1].map(f), B = Math.min(r, 18) / 14;
    let k = B;

    /* 5단계의 1단계 모습 = 네 다리 오메가 모형 그대로 */
    if (n === '오메가(1단계)') { const o = window.JamMD.build(T, '오메가', r, K.col || '#8a90a0', [0, 0]); if (!o) return 0; g.add(o.g); o.anims.forEach(f => anims.push(f)); K.beast(); return { top: o.top, ls: 6 }; }

    /* ── 최종형 오메가: 허리 아래가 기둥인 은빛 거상 · 큰 어깨 갑옷 · 늘어뜨린 굵은 팔 · 등 뒤 고리와 지느러미 */
    if (n === '오메가:최종' || n === '오메가(3단계)') { k = B * 1.7; const m = iron(0xd4d8e0), d = iron(0x2c3040), gd = iron(0xc8a048), gl = glowM(0x58c8ff, 0.95), b = grp(K, 0, 0, 0);
      add(new T.CylinderGeometry(2 * k, 4.6 * k, 5 * k, 8), d, 0, 2.6 * k, 0, b); ring(4.8, 0.35, gl, 0, 0.6, 0, b); ring(3.2, 0.25, gl, 0, 4, 0, b);
      stick(K, new T.CylinderGeometry(3.9 * k, 1.9 * k, 7 * k, 10), m, V(0, 5, 0), V(0, 12, 0), b).scale.z = 0.72; box(4.4, 1, 0.5, gd, 0, 10.6, 2.5, b); K.noSh(ball(1, gl, 0, 9, 2.4, b));
      two(sx => { const a = grp(K, sx * 5 * k, 11.4 * k, 0, b); ball(2.3, m, 0, 0.4, 0, a, [1.25, 0.95, 1.1]); cone(1, V(sx * 0.8, 1.4, 0), V(sx * 3.6, 6.4, -1.4), gd, a); cone(0.8, V(sx * 1.6, 0.6, 0), V(sx * 5.4, 3, -1), m, a);
        cyl(1, 0.9, V(0, -0.6, 0), V(sx * 1.4, -4.6, 1), d, a); cyl(1.35, 1.1, V(sx * 1.4, -4.4, 1), V(sx * 1.1, -8.4, 3.4), m, a); ball(1.3, d, sx * 1.1, -8.8, 3.8, a); [-0.8, 0, 0.8].forEach(x => cone(0.35, V(sx * 1.1 + x, -9, 4.2), V(sx * 1.1 + x * 1.3, -10.6, 5.2), gd, a)); K.noSh(box(0.4, 3, 0.2, gl, sx * 1.8, -6.2, 3.4, a));
        anims.push(t => { a.rotation.x = 0.08 * Math.sin(t * 1.1 + sx + ph); });
        for (let i = 0; i < 3; i++) { const f = add(new T.BoxGeometry(1.1 * k, (8 - i * 1.4) * k, 0.4 * k), i ? m : d, sx * (3.4 + i * 1.9) * k, (14.6 - i * 2.2) * k, -3 * k, b); f.rotation.z = -sx * (0.5 + i * 0.35); K.noSh(add(new T.BoxGeometry(0.25 * k, (6.4 - i * 1.3) * k, 0.5 * k), gl, sx * (3.4 + i * 1.9) * k, (14.6 - i * 2.2) * k, -2.9 * k, b)).rotation.z = f.rotation.z; } });
      const hd = grp(K, 0, 13.8 * k, 0.6 * k, b); ball(1.7, m, 0, 0, 0, hd, [0.9, 1.15, 1]); K.noSh(box(1.9, 0.34, 0.3, gl, 0, 0.2, 1.6, hd)); cone(0.7, V(0, 1.4, 0), V(0, 5.4, -1.6), gd, hd); two(sx => cone(0.45, V(sx * 1.2, 0.8, 0), V(sx * 3, 3.6, -1.2), gd, hd));
      const hr = ring(6.4, 0.3, gl, 0, 13, -3.6, b, 0);
      anims.push(t => { hr.rotation.z = t * 0.5; hd.rotation.y = 0.12 * Math.sin(t * 0.6 + ph); b.position.y = 0.25 * k * Math.sin(t * 1.6); }); K.beast(); return { top: 20 * k, ls: 8 }; }

    /* 사람 꼴: 다리 · 몸통 · 팔 · 머리 */
    const man = o => { const b = grp(K, 0, (o.y || 0) * k, 0); if (!o.noLegs) two(sx => { cyl(1, 0.85, V(sx * 1.15, 9, 0), V(sx * 1.4, 4.8, 0.5), o.leg || o.m, b); cyl(0.9, 0.65, V(sx * 1.4, 4.8, 0.5), V(sx * 1.5, 0.8, 0), o.leg || o.m, b); ball(0.8, o.tr, sx * 1.4, 4.8, 0.9, b); box(1.4, 0.9, 2.4, o.tr, sx * 1.5, 0.45, 0.5, b); });
      const u = grp(K, 0, 9 * k, 0, b); stick(K, new T.CylinderGeometry(2.4 * k, 1.6 * k, 5.8 * k, 12), o.m, V(0, 0, 0), V(0, 5.8, 0), u).scale.z = 0.72; box(3.2, 2, 0.5, o.tr, 0, 4, 1.7, u); K.noSh(ball(0.55, o.gl, 0, 4, 2.1, u));
      const arms = two(sx => { const a = grp(K, sx * 2.7 * k, 5.4 * k, 0, u); ball(1.35, o.tr, 0, 0.3, 0, a, [1.15, 0.9, 1]); cyl(0.75, 0.65, V(0, 0, 0), V(sx * 0.7, -3, 0.8), o.m, a); cyl(0.7, 0.55, V(sx * 0.7, -3, 0.8), V(sx * 0.6, -5.4, 3), o.tr, a); const h = grp(K, sx * 0.6 * k, -5.6 * k, 3.2 * k, a); ball(0.65, o.sk, 0, 0, 0, h); return { a, h }; });
      cyl(0.6, 0.55, V(0, 5.6, 0), V(0, 7, 0.1), o.sk, u); const hd = grp(K, 0, 8 * k, 0.2 * k, u); ball(1.4, o.sk, 0, 0, 0, hd, [0.92, 1.1, 0.96]); two(sx => ball(0.2, eyeM(o.eye), sx * 0.5, 0.1, 1.28, hd));
      anims.push(t => { u.rotation.z = 0.02 * Math.sin(t * 1.3 + ph); hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); }); return { b, u, hd, arms }; };
    const hair = (hd, m, L, w) => { ball(1.55, m, 0, 0.35, -0.25, hd, [1, 1.05, 1]); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3; cone(0.55, V(Math.sin(a) * 1.2, 0.5, -0.9), V(Math.sin(a) * w, -L + Math.abs(i - 3) * 0.6, -2.2), m, hd); } };

    /* ── 오메가 M: 검(발밑 원) · 방패(바깥 고리) · 금빛(5단계 — 뒤나미스로 빛남) */
    if (/^오메가 M:/.test(n)) { k = B * 1.6; const gold = /금빛/.test(n), sh = /방패/.test(n), m = iron(0x3c465a), tr = iron(gold ? 0xf0c860 : 0xd4d8e0, { roughness: 0.22 }), gl = glowM(gold ? 0xffd060 : 0xff5a4a, 0.95), H = man({ m, tr, sk: S(0xe8dcd4, { flatShading: false }), gl, eye: gold ? 0xffc040 : 0xff4a3a });
      hair(H.hd, iron(0xeef0f6, { metalness: 0.1 }), 2.4, 2.2); two(sx => cone(0.5, V(sx * 3.2, 15, 0), V(sx * 5.6, 18, -0.8), tr, H.b));
      if (!sh) { const s = H.arms[1].h; box(1.1, 13, 0.3, tr, 0, 7.4, 0.4, s); cone(0.75, V(0, 13.8, 0.4), V(0, 16, 0.4), tr, s); K.noSh(box(0.3, 11.6, 0.42, gl, 0, 7.4, 0.4, s)); box(3.6, 0.6, 0.9, m, 0, 0.9, 0.4, s); s.rotation.x = 0.35; }
      if (sh || gold) { const s = H.arms[0].h, q = grp(K, -0.4 * k, 1.6 * k, 1.4 * k, s); box(sh ? 6.4 : 4.4, sh ? 9.4 : 6.6, 0.6, tr, 0, 0, 0, q); box(sh ? 4.6 : 3, sh ? 7.4 : 5, 0.7, m, 0, 0, 0.1, q); const c = K.noSh(add(new T.TorusGeometry((sh ? 1.7 : 1.2) * k, 0.3 * k, 8, 28), gl, 0, 0, 0.6 * k, q)); cone(1.6, V(0, sh ? -4.4 : -3, 0), V(0, sh ? -7.4 : -5, 0), tr, q); if (sh) { H.arms[0].a.rotation.x = -0.3; anims.push(t => c.scale.setScalar(1 + 0.12 * Math.sin(t * 4))); } }
      if (gold) { const h = K.noSh(ball(9, glowM(0xffd060, 0.08), 0, 10, 0, H.b)); anims.push(t => h.scale.setScalar(1 + 0.05 * Math.sin(t * 3))); }
      K.beast(); return { top: 19.6 * k, ls: 7 }; }

    /* ── 오메가 F: 지팡이(십자) · 칼날 다리(양옆) · 금빛 */
    if (/^오메가 F:/.test(n)) { k = B * 1.55; const gold = /금빛/.test(n), bl = /칼날/.test(n), m = iron(gold ? 0xd8b058 : 0xb8c0cc), w = iron(0xf0f2f8, { roughness: 0.22 }), d = iron(0x3a3e4a), gl = glowM(gold ? 0xffd060 : 0x5ac8ff, 0.95), H = man({ m: d, tr: w, sk: S(0xf0e4dc, { flatShading: false }), gl, eye: 0x3a9aff, noLegs: bl, y: bl ? 3 : 0, leg: d });
      hair(H.hd, iron(0xf4f0fa, { metalness: 0.1 }), 7.4, 3.2); const sk = add(new T.CylinderGeometry(1.7 * k, 3.6 * k, 3.4 * k, 9, 1, true), w, 0, 7.8 * k, 0, H.b); sk.material.side = T.DoubleSide;
      if (bl) two(sx => { cyl(0.9, 0.7, V(sx * 1.1, 8.6, 0), V(sx * 1.4, 4.6, 0.6), d, H.b); const q = box(0.7, 10.6, 2.6, w, sx * 1.7, 1.8, 0.4, H.b); q.rotation.z = sx * 0.1; K.noSh(box(0.24, 9.6, 2.9, gl, sx * 2.1, 1.8, 0.4, H.b)).rotation.z = sx * 0.1; cone(1, V(sx * 1.4, 5.4, -0.6), V(sx * 3.6, 8.6, -3), m, H.b); });
      else { const s = H.arms[1].h; cyl(0.28, 0.28, V(0, -7.6, 0.3), V(0, 9, 0.3), m, s); const o = K.noSh(ball(1.1, gl, 0, 10.4, 0.3, s)); two(sx => cone(0.45, V(sx * 0.6, 8.6, 0.3), V(sx * 2.4, 12.2, 0.3), w, s)); two(sx => cone(0.4, V(sx * 0.6, 9, 0.3), V(sx * 1.2, 13.4, 0.3), m, s)); anims.push(t => o.scale.setScalar(1 + 0.16 * Math.sin(t * 4))); }
      two(sx => { const f = box(0.5, 6.4, 1.8, w, sx * 2.9, 16, -2.2, H.b); f.rotation.set(-0.4, 0, -sx * 0.55); }); if (gold) { const h = K.noSh(ball(9, glowM(0xffd060, 0.08), 0, 10, 0, H.b)); anims.push(t => h.scale.setScalar(1 + 0.05 * Math.sin(t * 3))); }
      K.beast(); return { top: (bl ? 23 : 20) * k, ls: 7 }; }

    /* ── 후면 유닛: 앞뒤로 포신이 뻗은 원통 포대 */
    if (n === '후면 유닛') { k = Math.max(r, 8) / 14 * 1.5; const m = iron(0xd4d8e0), d = iron(0x2c3040), gl = glowM(0xffa040, 0.95), b = grp(K, 0, 6 * k, 0); ball(3.4, m, 0, 0, 0, b, [1.15, 0.9, 1.15]); add(new T.CylinderGeometry(1.8 * k, 3 * k, 3.4 * k, 10), d, 0, -4 * k, 0, b); two(sz => { cyl(1.7, 1.4, V(0, 0, sz * 2), V(0, 0, sz * 8.4), d, b); ring(1.7, 0.35, gl, 0, 0, sz * 8.4, b, 0); ring(1.8, 0.4, iron(0xc8a048), 0, 0, sz * 4.6, b, 0); two(sx => cone(0.7, V(sx * 2.4, 1.6, sz * 1.4), V(sx * 5, 4.6, sz * 3), m, b)); });
      const q = ring(5.4, 0.25, gl, 0, 0, 0, b); anims.push(t => { q.rotation.z = t; q.scale.setScalar(1 + 0.05 * Math.sin(t * 5)); }); return { top: 13 * k, ls: 5 }; }

    /* ── 로켓 주먹(노랑 · 파랑): 사람 머리 위에서 내려다보는 색 주먹 */
    if (/^로켓 주먹:/.test(n)) { k = Math.max(r, 5) / 6 * 1.25; const c = /노랑/.test(n) ? 0xf4c020 : 0x2a78f0, m = S(c, { metalness: 0.3, roughness: 0.35, emissive: c, emissiveIntensity: 0.4 }), d = iron(0x2e3036), y0 = 36 * 1, b = grp(K, 0, y0, 0); b.rotation.x = Math.PI / 2; box(3.4, 3.2, 3.4, m, 0, 0, 0, b); for (let i = 0; i < 4; i++) box(0.68, 0.9, 1.3, d, (i - 1.5) * 0.84, 0.9, 1.9, b); box(0.9, 0.9, 2, m, -2, -0.4, 0.8, b); cyl(1.3, 1.1, V(0, 0, -1.6), V(0, 0, -4), d, b);
      const f = K.noSh(stick(K, new T.ConeGeometry(1 * k, 3 * k, 10, 1, true), glowM(0xffa040, 0.7), V(0, 0, -4), V(0, 0, -7), b)); anims.push(t => { f.scale.y = 0.7 + 0.4 * Math.abs(Math.sin(t * 13)); b.position.y = y0 + Math.sin(t * 2 + ph) * 1.2; }); return { top: y0 + 9 * k, ls: 4 }; }

    /* ── 팔 유닛(주황 = 시계 방향 · 파랑 = 반시계 방향 · 기본 = 화살표 없음): 떠 있는 큰 팔 + 바닥 회전 화살표 */
    if (/팔 유닛:/.test(n)) { k = Math.max(r, 7) / 7; const cw = /주황/.test(n), pl = /기본/.test(n), c = pl ? 0xff5a4a : cw ? 0xff8a2a : 0x3aa8ff, m = iron(0xd4d8e0), d = iron(0x2c3040), gl = glowM(c, 0.95), b = grp(K, 0, 9 * k, 0); ball(2.4, m, 0, 3, -1, b, [1.2, 1, 1]); cone(0.9, V(0, 4.6, -1), V(0, 9, -3), iron(0xc8a048), b); cyl(1.5, 1.2, V(0, 2, -0.6), V(0, -2.4, 1.4), d, b); cyl(1.9, 1.5, V(0, -2.2, 1.4), V(0, -4, 6), m, b); ball(1.6, d, 0, -4.2, 6.6, b); [-1, 0, 1].forEach(x => cone(0.4, V(x, -4.4, 7.4), V(x * 1.4, -5.6, 9.4), m, b)); K.noSh(ball(0.8, gl, 0, -4.2, 8, b));
      const q = grp(K, 0, 0.9, 0); for (let i = 0; i < 6 && !pl; i++) { const a = i * Math.PI / 3, o = K.noSh(add(new T.ConeGeometry(1.5 * k, 3.4 * k, 3), gl, Math.sin(a) * 6.4 * k, 0, Math.cos(a) * 6.4 * k, q)); o.rotation.set(Math.PI / 2, 0, (cw ? -a - Math.PI / 2 : -a + Math.PI / 2) + (cw ? 0 : 0)); o.scale.z = 0.3; }
      anims.push(t => { q.rotation.y = (cw ? -1 : 1) * t * 1.1; b.position.y = (9 + Math.sin(t * 2 + ph) * 0.5) * k; }); return { top: 19 * k, ls: 5 }; }

    /* ── 알파 오메가: 흰 갑옷 · 노란 깃 날개와 꼬리 · 새 볏 투구 · 큰 창 */
    if (n === '알파 오메가') { k = B * 1.75; const m = iron(0xf2f2f6, { roughness: 0.25 }), d = iron(0x3a4458), gd = iron(0xe8b840), y1 = S(0xffd84a, { side: T.DoubleSide, roughness: 0.6 }), y2 = S(0xffeaa0, { side: T.DoubleSide }), gl = glowM(0x7ae0ff, 0.95), H = man({ m: d, tr: m, sk: m, gl, eye: 0x58d0ff });
      cone(1.6, V(0, 0.6, 1), V(0, -0.3, 3), gd, H.hd); for (let i = 0; i < 5; i++) cone(0.55, V((i - 2) * 0.5, 1, -0.2), V((i - 2) * 1.3, 4.8 - Math.abs(i - 2) * 0.5, -2.4), y1, H.hd);
      two(sx => { const w = grp(K, sx * 2 * k, 14 * k, -1.4 * k, H.b); for (let i = 0; i < 8; i++) { const a = 0.35 + i * 0.27, L = 13.5 - i * 1.1; const f = cone(1.25, V(0, 0, 0), V(sx * Math.sin(a) * L, Math.cos(a) * L, -1.4 - i * 0.3), i % 2 ? y2 : y1, w); f.scale.z = 0.3; } cyl(0.7, 0.4, V(0, 0, 0), V(sx * 6, 5, -1), m, w); anims.push(t => { w.rotation.y = sx * 0.16 * Math.sin(t * 1.7 + ph); w.rotation.z = sx * 0.1 * Math.sin(t * 1.7 + ph); });
        cone(0.7, V(sx * 3.2, 15, 0), V(sx * 5.4, 17.6, -0.6), gd, H.b); });
      for (let i = 0; i < 5; i++) cone(0.8, V(0, 8.6, -1.2), V((i - 2) * 2, 3 + Math.abs(i - 2) * 0.5, -6.6), i % 2 ? y2 : y1, H.b).scale.z = 0.4;
      const s = H.arms[1].h; cyl(0.3, 0.3, V(0, -8, 0.3), V(0, 10, 0.3), gd, s); const sp = cone(1.1, V(0, 9.6, 0.3), V(0, 15.4, 0.3), m, s); sp.scale.z = 0.35; K.noSh(ball(0.8, gl, 0, 9.4, 0.3, s)); const h = K.noSh(ring(4, 0.22, glowM(0xffe89a, 0.85), 0, 20.4, -1.2, H.b, 1.2)); anims.push(t => { h.rotation.z = t * 0.6; }); K.beast(); return { top: 24 * k, ls: 8 }; }

    /* ── 세계의 메테오 · 세계의 혜성: 금 간 바위 + 안쪽 불빛 */
    const big = n === '세계의 메테오'; k = r / 10; const rk = S(big ? 0x5a4638 : 0x4a4a5a, { roughness: 0.95 }), lv = glowM(big ? 0xff7a2a : 0x7ab0ff, 0.9), y = big ? 9.4 : 7, b = grp(K, 0, y * k, 0);
    const c = add(new T.DodecahedronGeometry((big ? 8.6 : 6) * k, 1), rk, 0, 0, 0, b); c.scale.set(1, 1.12, 0.95); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, e = ((i * 37) % 10) / 10 - 0.4, R = big ? 7 : 4.8; const q = add(new T.DodecahedronGeometry((big ? 3 : 2) * k, 0), rk, Math.cos(a) * R * k, e * R * k, Math.sin(a) * R * k, b); q.rotation.set(a, e, a * 2); K.noSh(ball(big ? 1.1 : 0.7, lv, Math.cos(a + 0.45) * R * 1.12, (e + 0.2) * R, Math.sin(a + 0.45) * R * 1.12, b, [1.6, 0.5, 1.6])); }
    const h = K.noSh(ball(big ? 11 : 7.6, glowM(big ? 0xff7a2a : 0x7ab0ff, 0.12), 0, 0, 0, b)); anims.push(t => { h.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + ph)); b.rotation.y = 0.05 * Math.sin(t * 0.7 + ph); }); return { top: (big ? 21 : 15) * k, ls: 6 };
  });
})();
