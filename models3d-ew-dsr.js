/* models3d-ew-dsr.js — 절 용시전쟁 모형 (성기사 · 기사신 토르당 · 니드호그 · 흐레스벨그 · 사룡의 눈 · 기룡신 토르당 · 구슬과 물건)
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0
 * 다른 공략의 같은 이름(토르당 · 니드호그 · 흐레스벨그 …)을 건드리지 않게 이름 뒤에 「:절」이 붙은 것(공략 항목의 md: '절' · 사람 모습 니드호그는 '절인간')만 맡음
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };
  // 성기사: [무기, 망토 · 띠 색, 갑옷 색]
  const KNIGHT = {
    아델펠: ['sword', 0x5aa8d8, 0xd8dce6], 장르누: ['sword', 0xe8e0c0, 0xc0c4cc], 그리노: ['axe', 0x3a8a5a, 0x8a929c], 샤리베르: ['staff', 0xb03a3a, 0x3a3038], 제피랭: ['great', 0xd8b048, 0xd0d4de],
    벨긴: ['spear', 0x8a6a4a, 0x7a828c], 폴르크랭: ['spear', 0x4a78b0, 0x7a828c], 이냐스: ['spear', 0x6a4a8a, 0x6a727c], 게리크: ['axe', 0xa86a3a, 0x8a8078], 에르메노: ['axe', 0x6a5ab0, 0x808490], 누데네: ['staff', 0x5a3a8a, 0x343040], 오메리크: ['staff', 0x4aa0c8, 0x38404c]
  };
  window.JamMD.raid(function dsr(K, name) {
    const mm = /^(.+):절(인간)?$/.exec(name); if (!mm) return 0;
    const n = mm[1].replace(/#\d+$/, '').replace(/^성기사 /, '') + (mm[2] ? ' 인간' : ''), { T, add, S, glowM, eyeM, lit, anims, ph, r } = K; let k = 1;
    const V = (x, y, z) => [x * k, y * k, z * k], two = f => [-1, 1].map(f);
    const cyl = (r0, r1, a, b, m, par) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), 10), m, a, b, par);
    const cone = (q, a, b, m, par) => stick(K, new T.ConeGeometry(q * k, D(a, b), 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 13), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.6 }, o || {})), met = (c, o) => S(c, Object.assign({ metalness: 0.6, roughness: 0.32 }, o || {}));
    const cloth = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.75 });

    // 사람 꼴: 다리 · 몸통 · 어깨 · 팔 · 머리 (키 ≈ 18k)
    const man = o => { const b = grp(K, 0, 0, 0), sk = o.sk || o.m, w = o.wide || 1; two(sx => { cyl(1, 0.85, V(sx * 1.3, 8.4, 0), V(sx * 1.6, 4.4, 0.4), o.leg || o.m, b); cyl(0.95, 0.75, V(sx * 1.6, 4.4, 0.4), V(sx * 1.8, 0.8, 0), o.leg || o.m, b); ball(1.05, o.leg || o.m, sx * 1.8, 0.6, 0.6, b, [0.9, 0.6, 1.5]); });
      const u = grp(K, 0, 8.4 * k, 0, b); stick(K, new T.CylinderGeometry(2.7 * w * k, 1.8 * k, 5.8 * k, 12), o.chest || o.m, V(0, 0, 0), V(0, 5.8, 0), u).scale.z = 0.74;
      const hands = two(sx => { const s = V(sx * 2.9 * w, 5.2, 0), e = V(sx * (3.7 * w + 0.3), 2.2, 0.8), h = V(sx * (3.7 * w + 0.4), -0.2, 2.6); ball((o.pad || 1.3) * w, o.padM || o.m, sx * 3 * w, 5.5, 0, u, [1.1, 0.85, 1]); cyl(0.9, 0.75, s, e, o.arm || o.m, u); cyl(0.75, 0.6, e, h, o.arm || o.m, u); ball(0.75, sk, h[0] / k, h[1] / k, h[2] / k, u); return h; });
      cyl(0.65, 0.65, V(0, 5.6, 0), V(0, 7, 0.1), sk, u); const hd = grp(K, 0, 7.9 * k, 0.2 * k, u); anims.push(t => { u.rotation.z = 0.02 * Math.sin(t * 1.3 + ph); hd.rotation.y = 0.1 * Math.sin(t * 0.7 + ph); }); return { b, u, hd, hands }; };
    const cape = (c, w, h, H) => { const q = add(new T.PlaneGeometry(w * k, h * k, 4, 4), cloth(c), 0, 1.2 * k, -2 * k, H.u); q.rotation.x = 0.13; anims.push(t => { q.rotation.x = 0.13 + 0.05 * Math.sin(t * 1.5 + ph); }); return q; };
    const helm = (m, tr, H, eye, crest) => { add(new T.CylinderGeometry(1.45 * k, 1.6 * k, 2.6 * k, 10), m, 0, 0.1 * k, 0, H.hd); ball(1.45, m, 0, 1.3, 0, H.hd, [1, 0.7, 1]); K.noSh(box(1.8, 0.26, 0.3, eyeM(eye || 0x9adfff), 0, 0.2, 1.45, H.hd)); for (let i = 0; i < (crest || 3); i++) { const q = i - ((crest || 3) - 1) / 2; cone(0.26, V(q * 0.6, 1.5, -0.2), V(q * 0.95, 3.4 - Math.abs(q) * 0.5, -0.9), tr, H.hd); } };
    const swd = (g0, L, w, m, hm) => { cyl(0.22, 0.22, V(0, -1.6, 0), V(0, 0.6, 0), hm, g0); box(2.4, 0.4, 0.5, hm, 0, 0.7, 0, g0); box(w, L, 0.22, m, 0, 0.8 + L / 2, 0, g0); cone(w * 0.62, V(0, 0.8 + L, 0), V(0, 2 + L, 0), m, g0).scale.z = 0.3; };

    // 용: 몸통 · 긴 목 · 뿔 머리 · 날개 · 꼬리 (키 ≈ 24k)
    const wyrm = o => { const b = grp(K, 0, 0, 0), m = o.m, bel = o.bel, hm = o.hm; ball(5, m, 0, 11, -1, b, [0.95, 0.88, 1.5]); ball(4.4, bel, 0, 9.7, 0.5, b, [0.82, 0.72, 1.36]);
      K.chain([V(0, 12.6, 4.4), V(0, 16.6, 7.4), V(0, 20.4, 8.4)], 2.7 * k, 1.7 * k, m, b); for (let i = 0; i < 5; i++) cone(0.4, V(0, 14.8 + i * 1.5, 4.6 + i * 0.7), V(0, 16.6 + i * 1.5, 3 + i * 0.7), hm, b);
      const hd = grp(K, 0, 21.4 * k, 9.4 * k, b); ball(2.2, m, 0, 0, 0, hd, [0.95, 0.85, 1.2]); const sn = box(2.3, 1.4, 4.6, m, 0, -0.1, 2.9, hd); sn.rotation.x = 0.08; const jw = grp(K, 0, -0.9 * k, 0.6 * k, hd); box(1.9, 0.6, 4, bel, 0, -0.3, 2, jw);
      two(sx => { K.noSh(ball(0.46, eyeM(o.eye), sx * 1.05, 0.45, 1.7, hd)); for (let i = 0; i < 4; i++) cone(0.15, V(sx * 0.95, -0.8, 1.6 + i * 0.85), V(sx * 0.95, -1.5, 1.6 + i * 0.85), S(0xf4f0e4), hd);
        K.chain([V(sx * 1, 1, -0.6), V(sx * 2, 2.6, -2.8), V(sx * 1.7, 4.4, -5.6)], 0.62 * k, 0.16 * k, hm, hd); cone(0.34, V(sx * 1.6, -0.2, -0.4), V(sx * 3, 0.4, -2.6), hm, hd);
        if (o.feather) for (let i = 0; i < 4; i++) { const f = cone(0.55, V(sx * (1.3 + i * 0.1), 0.6 - i * 0.7, -0.8), V(sx * (3.6 + i * 0.5), 1.8 - i * 1.5, -3.8), o.feather, hd); f.scale.z = 0.35; } });
      two(sx => { [[3.2, 10, 3, 3.9, 5.2, 4.3, 3.8, 0.9, 3.8, 1.5], [3.4, 10.5, -5, 4.2, 5.6, -2.8, 3.9, 0.9, -4.6, 2.1]].forEach(L => { cyl(L[9], 1.15, V(sx * L[0], L[1], L[2]), V(sx * L[3], L[4], L[5]), m, b); cyl(1.15, 0.8, V(sx * L[3], L[4], L[5]), V(sx * L[6], L[7], L[8]), m, b); ball(1.05, m, sx * L[6], 0.7, L[8] + 0.5, b, [1.1, 0.55, 1.4]); [-0.6, 0, 0.6].forEach(d => cone(0.24, V(sx * L[6] + d, 0.8, L[8] + 1.2), V(sx * L[6] + d * 1.3, 0.1, L[8] + 2.4), hm, b)); });
        K.wing(sx, sx * 2.8 * k, 15 * k, -0.6 * k, (o.span || 17) * k, o.wm, o.bm || m, o.spd || 1.8, b); });
      K.chain([V(0, 10.4, -6.6), V(0.8, 7.4, -12), V(3, 4.6, -16), V(6.4, 5.2, -18.6)], 2.6 * k, 0.5 * k, m, b); cone(0.9, V(6.4, 5.2, -18.6), V(8.8, 6.6, -20), hm, b); for (let i = 0; i < 5; i++) cone(0.4, V(0, 15 - i * 0.5, 1 - i * 2), V(0, 16.8 - i * 0.5, -0.6 - i * 2), hm, b);
      if (o.aura) K.noSh(ball(9, glowM(o.aura, 0.07), 0, 12, 0, b));
      anims.push(t => { hd.rotation.x = 0.07 * Math.sin(t * 1.2 + ph); hd.rotation.y = 0.12 * Math.sin(t * 0.55 + ph); jw.rotation.x = 0.06 + 0.16 * Math.max(0, Math.sin(t * 0.8 + ph)); }); return b; };

    /* ── 성기사 */
    if (KNIGHT[n]) { const [wp, tr, ar] = KNIGHT[n]; k = Math.max(r, 7) / 8 * 1.42; const m = met(ar), c = met(tr, { metalness: 0.35 }), gd = met(0xd8b048), robe = wp === 'staff', H = man({ m, chest: m, padM: c, pad: 1.55, arm: m, leg: robe ? c : m });
      if (robe) { const q = add(new T.CylinderGeometry(1.9 * k, 3.4 * k, 8 * k, 14, 1, true), cloth(tr), 0, 4.6 * k, 0, H.b); void q; } else { box(2.6, 4.6, 0.3, c, 0, -2.2, 1.9, H.u); }
      helm(m, c, H, 0x9adfff, 3); cape(tr, 6, 11.5, H); const [hl, hr] = H.hands, w = grp(K, hr[0], hr[1], hr[2], H.u), st = met(0xe8f0ff, { metalness: 0.8, roughness: 0.12 }), sh = met(0x4a4450);
      if (wp === 'sword' || wp === 'great') { w.rotation.x = 0.35; w.rotation.z = -0.12; swd(w, wp === 'great' ? 12 : 8, wp === 'great' ? 1.5 : 0.95, st, gd); }
      else if (wp === 'spear') { w.rotation.x = 0.12; cyl(0.28, 0.24, V(0, -6, 0), V(0, 11, 0), sh, w); cone(0.85, V(0, 11, 0), V(0, 15.4, 0), st, w); two(sx => cone(0.32, V(0, 11.4, 0), V(sx * 1.7, 13, 0), c, w)); }
      else if (wp === 'axe') { w.rotation.x = 0.2; cyl(0.32, 0.28, V(0, -5, 0), V(0, 9, 0), sh, w); two(sx => { const a = add(new T.CylinderGeometry(3.2 * k, 3.2 * k, 0.4 * k, 14, 1, false, -0.75, 1.5), st, sx * 0.3 * k, 7.6 * k, 0, w); a.rotation.set(Math.PI / 2, sx > 0 ? -Math.PI / 2 + Math.PI : -Math.PI / 2, 0, 'YXZ'); a.rotation.set(Math.PI / 2, 0, sx > 0 ? -Math.PI / 2 : Math.PI / 2); }); cone(0.4, V(0, 9, 0), V(0, 11, 0), c, w); }
      else { w.rotation.x = 0.1; cyl(0.28, 0.24, V(0, -6, 0), V(0, 9, 0), sh, w); K.noSh(ball(1.1, lit(tr, 0.9), 0, 10, 0, w)); two(sx => K.chain([V(0, 8.6, 0), V(sx * 1.9, 9.6, 0), V(sx * 1.4, 11.8, 0)], 0.32 * k, 0.12 * k, gd, w)); }
      if (wp === 'sword') { const s = add(new T.CylinderGeometry(2.7 * k, 2.7 * k, 0.45 * k, 6), c, hl[0] - 0.7 * k, hl[1] + 1 * k, hl[2] + 0.5 * k, H.u); s.rotation.z = Math.PI / 2; s.rotation.y = 0.3; const s2 = add(new T.CylinderGeometry(1.4 * k, 1.4 * k, 0.6 * k, 6), gd, hl[0] - 0.8 * k, hl[1] + 1 * k, hl[2] + 0.55 * k, H.u); s2.rotation.copy(s.rotation); }
      K.beast(); return { top: 21 * k, ls: 4.4 }; }

    /* ── 기사신 토르당: 은빛 큰 갑옷 왕 · 검은 망토 · 금관 · 아스칼론 */
    if (n === '기사신 토르당') { k = Math.min(r, 18) / 14 * 2.05; const m = met(0xc4c9d8), gd = met(0xd8b048), dk = met(0x343848), H = man({ m, chest: m, padM: gd, pad: 2, arm: m, leg: dk, wide: 1.2 }); helm(m, gd, H, 0x6ad0ff, 7); cape(0x1c2036, 8.4, 13.4, H); two(sx => { cone(0.7, V(sx * 3.6, 6, 0), V(sx * 6, 8.6, -0.8), gd, H.u); cone(0.5, V(sx * 3.2, 6, 0.6), V(sx * 4.8, 8.8, 0), gd, H.u); }); box(2.8, 5, 0.4, cloth(0x2a4ab0), 0, -2.4, 2, H.u); K.noSh(ball(0.8, lit(0x6ad0ff, 1), 0, 3.6, 2.2, H.u));
      const h = H.hands[1], w = grp(K, h[0], h[1], h[2], H.u); w.rotation.x = 0.4; w.rotation.z = -0.1; swd(w, 12, 1.4, met(0xeaf2ff, { metalness: 0.85, roughness: 0.1 }), gd); K.noSh(box(0.5, 11, 0.12, glowM(0x8ae0ff, 0.6), 0, 6.8, 0.16, w));
      const hl = K.noSh(add(new T.TorusGeometry(3.2 * k, 0.2 * k, 8, 36), glowM(0xffe8a0, 0.8), 0, 1 * k, -2 * k, H.hd)); anims.push(t => { hl.rotation.z = t * 0.5; }); K.beast(); return { top: 22 * k, ls: 7 }; }

    /* ── 니드호그(인간 모습): 검은 용 갑옷 · 붉은 눈 · 막 날개 · 붉은 창 */
    if (n === '니드호그 인간') { k = Math.min(r, 18) / 14 * 1.95; const m = met(0x2c2a42, { metalness: 0.45 }), tr = met(0x9a2434), ed = met(0x55526e), H = man({ m, chest: ed, padM: tr, pad: 1.8, arm: m, leg: m, wide: 1.12 }); ball(1.6, m, 0, 0.2, 0, H.hd, [1, 1.05, 1.15]); cone(1, V(0, 0, 1), V(0, -0.6, 4), m, H.hd); box(2.2, 0.35, 1.3, tr, 0, 0.6, 1.1, H.hd); two(sx => { K.noSh(ball(0.34, eyeM(0xff2a2a), sx * 0.65, 0.25, 1.6, H.hd)); K.chain([V(sx * 0.9, 1, -0.2), V(sx * 1.9, 2.6, -1.4), V(sx * 1.7, 4.6, -3)], 0.45 * k, 0.12 * k, ed, H.hd); cone(0.45, V(sx * 3.2, 6, 0), V(sx * 5, 8.4, -0.6), tr, H.u); K.wing(sx, sx * 1.4 * k, 5 * k, -1.6 * k, 10.5 * k, cloth(0x4a1826), ed, 1.6, H.u); });
      K.chain([V(0, 8, -1.6), V(0.6, 4.4, -4.4), V(2.6, 2.4, -7), V(5.4, 3.4, -8.6)], 0.8 * k, 0.2 * k, m, H.b); const h = H.hands[1], w = grp(K, h[0], h[1], h[2], H.u); w.rotation.x = 0.15; cyl(0.26, 0.24, V(0, -6, 0), V(0, 12, 0), ed, w); cone(0.8, V(0, 12, 0), V(0, 16.6, 0), lit(0xd02a3a, 0.5), w); two(sx => cone(0.35, V(0, 12.4, 0), V(sx * 2, 11, 0), tr, w)); K.noSh(ball(0.6, lit(0xff3a3a, 1), 0, 3.4, 2, H.u)); K.beast(); return { top: 21 * k, ls: 6 }; }

    /* ── 용들 */
    const WY = { 니드호그: { m: 0x2a2640, bel: 0x5a2a3c, hm: 0x8a7a90, wm: 0x54182c, eye: 0xff2a2a, aura: 0xff2040, s: 1.8 }, 흐레스벨그: { m: 0xdfe6ee, bel: 0xb8cde0, hm: 0xd8c890, wm: 0x86b4dc, eye: 0x4ad0ff, aura: 0x80d0ff, fe: 0xf4f8ff, s: 1.8 },
      베드르폴니르: { m: 0x5a7a9a, bel: 0xa8b8c4, hm: 0xd8d0c0, wm: 0x3a5a7a, eye: 0xffd040, s: 1.45 }, 검은미늘: { m: 0x32343e, bel: 0x4a4a58, hm: 0xa8a090, wm: 0x202028, eye: 0xff8a30, s: 1.4 }, 비도프니르: { m: 0x5a9a7a, bel: 0xc0d0b0, hm: 0xe0d8c0, wm: 0x3a7a5a, eye: 0xffe060, s: 1.4 } };
    if (WY[n]) { const o = WY[n]; k = Math.min(Math.max(r, 10), 20) / 14 * (o.s / 1.35); const sf = c => soft(c, { roughness: 0.5 }), wm = cloth(o.wm); wyrm({ m: sf(o.m), bel: sf(o.bel), hm: soft(o.hm), wm, eye: o.eye, aura: o.aura, feather: o.fe ? soft(o.fe, { side: T.DoubleSide }) : 0, span: 16 }); K.beast(); return { top: 26 * k, ls: 7 }; }

    /* ── 기룡신 토르당: 흰 금 갑옷의 거대한 용왕 · 여섯 날개 · 뿔 · 두 칼(왼손 불 · 오른손 얼음) · 굵은 꼬리 */
    if (n === '기룡신 토르당') { k = Math.min(r, 22) / 14 * 1.75; const m = met(0xe6e4ea, { metalness: 0.4 }), gd = met(0xd8ac48), dk = met(0x5a5468), H = man({ m, chest: m, padM: gd, pad: 2.2, arm: dk, leg: dk, wide: 1.35, sk: dk });
      ball(1.7, m, 0, 0.4, 0, H.hd, [1, 1.05, 1.1]); cone(1.1, V(0, 0.1, 1), V(0, -0.6, 4.4), m, H.hd); two(sx => { K.noSh(ball(0.36, eyeM(0xffc040), sx * 0.7, 0.5, 1.7, H.hd)); K.chain([V(sx * 1, 1.2, -0.2), V(sx * 2.8, 3, -1), V(sx * 3.2, 5.8, -1.6)], 0.6 * k, 0.16 * k, gd, H.hd); cone(0.4, V(sx * 1.2, 0, -0.4), V(sx * 3, 0.4, -1.8), gd, H.hd);
        const wm = new T.MeshStandardMaterial({ color: 0xf0d890, emissive: 0x6a4a10, emissiveIntensity: 0.35, side: T.DoubleSide, transparent: true, opacity: 0.9 }); [[6.6, 13], [4.4, 10.5], [2, 7.5]].forEach(([y, sp], i) => K.wing(sx, sx * 1.6 * k, y * k, (-1.8 - i * 0.3) * k, sp * k, wm, gd, 1.3 + i * 0.2, H.u)); });
      for (let i = 0; i < 3; i++) cone(0.4, V(0, 1.6, -0.4 - i * 0.6), V(0, 4 - i * 0.5, -1.6 - i * 0.9), gd, H.hd); box(3, 5, 0.5, gd, 0, -2.3, 2.3, H.u); K.noSh(ball(1, lit(0xffd870, 1), 0, 3.4, 2.5, H.u));
      K.chain([V(0, 8, -2), V(-0.8, 4.4, -6), V(0, 2.2, -10), V(1.6, 2.4, -14)], 1.9 * k, 0.5 * k, dk, H.b); cone(0.9, V(1.6, 2.4, -14), V(2.4, 3.4, -16.4), gd, H.b);
      two(sx => { const h = H.hands[sx > 0 ? 1 : 0], w = grp(K, h[0], h[1], h[2], H.u); w.rotation.x = 0.55; w.rotation.z = -sx * 0.3; swd(w, 11, 1.3, sx > 0 ? lit(0xff6a30, 0.7) : lit(0x5ab8ff, 0.7), gd); K.noSh(ball(1.6, glowM(sx > 0 ? 0xff7a30 : 0x6ac8ff, 0.35), 0, 7, 0, w, [0.8, 3.4, 0.8])); });
      const hl = K.noSh(add(new T.TorusGeometry(4.2 * k, 0.24 * k, 8, 40), glowM(0xffe8a0, 0.8), 0, 1 * k, -2.6 * k, H.hd)); anims.push(t => { hl.rotation.z = t * 0.4; }); K.beast(); return { top: 22 * k, ls: 8 }; }

    /* ── 사람들: 오르슈팡 · 이젤 · 에스티니앙 */
    if (n === '오르슈팡') { k = r / 6 * 1.25; const m = met(0xb8c0cc), c = met(0x4a78b8), H = man({ m, chest: c, padM: m, pad: 1.4, sk: soft(0xf0d8c4) }); ball(1.4, soft(0xf0d8c4), 0, 0, 0, H.hd, [0.9, 1.1, 0.95]); ball(1.55, soft(0xc8ccd8), 0, 0.5, -0.3, H.hd); cape(0x2a4a88, 5, 10, H); const h = H.hands[0], s = add(new T.CylinderGeometry(3.4 * k, 3.4 * k, 0.5 * k, 6), m, h[0], h[1] + 1 * k, h[2] + 0.8 * k, H.u); s.rotation.x = Math.PI / 2; box(1, 4.4, 0.4, c, h[0] / k, h[1] / k + 1, h[2] / k + 1.2, H.u); return { top: 20 * k, ls: 4 }; }
    if (n === '이젤') { k = r / 6 * 1.2; const c = soft(0xd8ecf8), H = man({ m: c, chest: soft(0x4a88c0), sk: soft(0xf4dcd0), arm: soft(0xf4dcd0), pad: 0.9 }); ball(1.4, soft(0xf4dcd0), 0, 0, 0, H.hd, [0.9, 1.1, 0.95]); ball(1.6, soft(0xe8f0f8), 0, 0.45, -0.35, H.hd); K.chain([V(0, 0, -1.4), V(0, -3, -1.8), V(0, -6, -1.4)], 1 * k, 0.4 * k, soft(0xe8f0f8), H.hd); add(new T.CylinderGeometry(1.8 * k, 3.6 * k, 8 * k, 14, 1, true), cloth(0xa8d4f0), 0, 4.4 * k, 0, H.b); return { top: 19 * k, ls: 4 }; }
    if (n === '에스티니앙') { k = r / 6 * 1.2; const m = met(0x303650), H = man({ m, chest: met(0x3a4470), padM: met(0x8a2434), pad: 1.5, sk: m }); helm(m, met(0x8a2434), H, 0xff5a4a, 3); two(sx => cone(0.35, V(sx * 1, 1.2, -0.4), V(sx * 1.8, 3, -2.6), m, H.hd)); const h = H.hands[1], w = grp(K, h[0], h[1], h[2], H.u); cyl(0.25, 0.25, V(0, -6, 0), V(0, 10, 0), met(0x55526e), w); cone(0.7, V(0, 10, 0), V(0, 14, 0), met(0xb02a3a), w); return { top: 20 * k, ls: 4 }; }

    /* ── 사룡의 눈: 왼눈 빨강 · 오른눈 파랑 */
    if (n === '사룡의 왼눈' || n === '사룡의 오른눈') { k = r / 12 * 1.35; const L = n === '사룡의 왼눈', c = L ? 0xc82028 : 0x2a5ad8, b = grp(K, 0, 12 * k, 0), q = grp(K, 0, 0, 0, b); add(new T.SphereGeometry(6 * k, 26, 18), new T.MeshStandardMaterial({ color: 0xeadfd6, roughness: 0.25 }), 0, 0, 0, q); ball(3.6, S(c, { emissive: c, emissiveIntensity: 0.7, roughness: 0.15, flatShading: false }), 0, 0, 3.2, q, [1, 1, 0.9]); ball(1.6, eyeM(0x12060a), 0, 0, 6, q, [0.38, 1.5, 0.5]);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; K.chain([V(Math.cos(a) * 4.6, Math.sin(a) * 4.6, -3), V(Math.cos(a + 0.4) * 5.6, Math.sin(a + 0.4) * 5.6, -6.6), V(Math.cos(a + 0.9) * 3, Math.sin(a + 0.9) * 3, -10)], 0.55 * k, 0.12 * k, soft(L ? 0x7a1a28 : 0x22307a), q); } K.noSh(ball(8, glowM(c, 0.14), 0, 0, 0, b)); anims.push(t => { b.position.y = (12 + Math.sin(t * 1.4 + ph) * 0.8) * k; q.rotation.y = 0.25 * Math.sin(t * 0.7 + ph); q.rotation.x = 0.12 * Math.sin(t * 0.9); }); K.beast(); return { top: 21 * k, ls: 6 }; }
    if (n === '용의 눈') { k = r / 9 * 1.5; const b = grp(K, 0, 11 * k, 0); ball(5, S(0x7a1430, { emissive: 0xb01030, emissiveIntensity: 0.55, flatShading: false }), 0, 0, 0, b); ball(2.6, lit(0xff4a3a, 0.9), 0, 0, 3.4, b); ball(1.2, eyeM(0x12040a), 0, 0, 5.4, b, [0.4, 1.7, 0.5]); const q = K.noSh(add(new T.TorusGeometry(6.6 * k, 0.3 * k, 8, 36), glowM(0xff5a7a, 0.7), 0, 0, 0, b)); anims.push(t => { q.scale.setScalar(1 + 0.08 * Math.sin(t * 3)); b.position.y = (11 + Math.sin(t * 1.5) * 0.6) * k; }); return { top: 18 * k, ls: 5 }; }

    /* ── 구슬 · 물건 */
    const ORB = { '빛의 구체': [0xfff2c0, 0xffe090], '황금 구슬': [0xf0b820, 0xffd040], '창천 구슬': [0x2a6ae0, 0x5aa8ff], '진홍빛 구슬': [0xc02818, 0xff5a30] };
    if (ORB[n]) { k = r / 7; const [c, gl] = ORB[n], b = grp(K, 0, 7.6 * k, 0); ball(5, S(c, { emissive: c, emissiveIntensity: 0.65, roughness: 0.2, flatShading: false }), 0, 0, 0, b); K.noSh(ball(6.8, glowM(gl, 0.26), 0, 0, 0, b)); const q = K.noSh(add(new T.TorusGeometry(6.6 * k, 0.3 * k, 6, 30), glowM(gl, 0.8), 0, 0, 0, b)); anims.push(t => { q.rotation.x = t * 0.9; q.rotation.y = t * 0.6; b.position.y = (7.6 + Math.sin(t * 1.7 + ph) * 0.6) * k; }); return { top: 15 * k, ls: 4 }; }
    if (n === '차원의 틈새') { k = r / 9; const b = grp(K, 0, 9 * k, 0); ball(5.6, eyeM(0x0c0414), 0, 0, 0, b); const L = [0, 1, 2].map(i => { const q = K.noSh(add(new T.TorusGeometry((6.8 + i * 1.3) * k, 0.45 * k, 8, 36), glowM(i % 2 ? 0x7a3ae0 : 0xb060ff, 0.65), 0, 0, 0, b)); q.rotation.x = 1.2 + i * 0.35; return q; }); K.noSh(ball(8.4, glowM(0x6a20c0, 0.2), 0, 0, 0, b)); anims.push(t => L.forEach((q, i) => { q.rotation.z = t * (1.2 + i * 0.5); })); return { top: 18 * k, ls: 4 }; }
    if (n === '할로네의 창') { k = r / 10 * 1.4; const b = grp(K, 0, 13 * k, 0), gd = met(0xd8b048), bl = lit(0x6ac8ff, 0.6); b.rotation.x = -1.35; cyl(0.8, 0.8, V(0, 11, 0), V(0, -5, 0), gd, b); cone(2.2, V(0, -5, 0), V(0, -15, 0), bl, b); two(sx => { cone(1, V(0, -4.4, 0), V(sx * 5, -8, 0), gd, b); cone(0.8, V(0, -2.4, 0), V(sx * 4.4, 1, 0), gd, b); }); K.noSh(ball(4, glowM(0x8ad8ff, 0.3), 0, -9, 0, b, [0.8, 2.2, 0.8])); anims.push(t => { b.position.y = (13 + Math.sin(t * 1.3) * 0.5) * k; }); return { top: 19 * k, ls: 5 }; }
    if (n === '신성한 혜성') { k = r / 9 * 1.2; const b = grp(K, 0, 5.4 * k, 0), m = S(0x8a6a54, { roughness: 0.85 }); add(new T.IcosahedronGeometry(5.4 * k, 1), m, 0, 0, 0, b); for (let i = 0; i < 6; i++) { const a = i * 1.047; add(new T.IcosahedronGeometry(1.8 * k, 0), i % 2 ? lit(0xffb040, 0.7) : m, Math.cos(a) * 4.4 * k, Math.sin(i * 2.1) * 2.6 * k, Math.sin(a) * 4.4 * k, b); } K.noSh(ball(6.6, glowM(0xffa030, 0.22), 0, 0, 0, b)); return { top: 12 * k, ls: 4 }; }
    if (n === '성스러운 별똥별 문양') { k = r / 7 * 1.3; const gm = glowM(0xffb040, 0.75), q = grp(K, 0, 0.5 * k, 0); [5.4, 3.6].forEach((R, i) => { const o = K.noSh(add(new T.TorusGeometry(R * k, 0.28 * k, 6, 40), gm, 0, 0, 0, q)); o.rotation.x = Math.PI / 2; }); for (let i = 0; i < 6; i++) { const a = i * 1.047; K.noSh(ball(0.55, gm, Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5, q)); }
      const b = grp(K, 0, 11 * k, 0), m = S(0x8a5a40, { roughness: 0.85, emissive: 0x5a1c08, emissiveIntensity: 0.6 }); add(new T.IcosahedronGeometry(3.2 * k, 1), m, 0, 0, 0, b); K.noSh(ball(4.2, glowM(0xff8a30, 0.28), 0, 0, 0, b)); K.noSh(cone(2.6, V(0, 1.6, 0), V(0, 10, 0), glowM(0xffa040, 0.3), b)); anims.push(t => { q.rotation.y = t * 0.6; b.position.y = (11 + Math.sin(t * 1.4) * 0.5) * k; }); return { top: 22 * k, ls: 5 }; }
    if (n === '회오리') { k = r / 6 * 1.3; const L = [0, 1, 2, 3].map(i => K.noSh(add(new T.TorusGeometry((1.4 + i * 1.1) * k, 0.5 * k, 6, 24), new T.MeshStandardMaterial({ color: 0xc8f0dc, emissive: 0x3a9a78, emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }), 0, (1 + i * 2.6) * k, 0))); L.forEach((q, i) => { q.rotation.x = Math.PI / 2 + (i % 2 ? 0.2 : -0.2); }); anims.push(t => L.forEach((q, i) => { q.position.x = Math.sin(t * 4 + i) * 0.5 * k; q.rotation.z = t * 5; })); return { top: 11 * k, ls: 4 }; }
    return 0;
  });
})();
