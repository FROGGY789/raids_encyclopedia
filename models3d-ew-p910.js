/* models3d-ew-p910.js — 효월 레이드 판데모니움 천옥편 1 · 2 모형 (코퀴토스 · 혜성 · 구체 · 융기 벽 · 판데모니움 · 마의 전당 탑 · 입체마법진 …)
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(흔한 이름은 색까지 같을 때만)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function pdn910(K, n) {
    const col = String(K.col || '').toLowerCase();
    const own = /^코퀴토스(의 환영)?(:|$)/.test(n) || (/^혜성(:금)?$/.test(n) && (col === '#8a7a6a' || col === '#6a5a50')) || /^(불|얼음) 구체$/.test(n) || (n === '번개 구체' && col === '#9a6af0') || (n === '융기' && col === '#9aa8b8') || (n === '대소용돌이' && col === '#4a9a8a')
      || (/^판데모니움(:(서|동))?$/.test(n) && col === '#6a5a72') || (/^마의 전당 탑(:(투옥|산탄포|포탑))?$/.test(n) && col === '#7a7068') || (n === '입체마법진' && col === '#58c890') || (/^(독 늪|거미줄 말뚝|거미줄 다리|거미줄 벽|날개 지팡이|거미줄 고치)$/.test(n));
    if (!own) return 0;
    const { T, g, add, S, glowM, eyeM, anims, ph, r } = K; let k = r / 10;
    const V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), 10), m, a, b, par);
    const cone = (q, a, b, m, par) => stick(K, new T.ConeGeometry(q * k, D(a, b), 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 13), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.65 }, o || {}));
    const two = f => [-1, 1].map(f);

    /* ── 코퀴토스: 잿빛 힘줄 몸 · 눈을 덮은 관(위로 솟은 가는 뿔 여섯) · 뾰족한 어깨. 삼킨 영혼에 따라 몸의 빛과 두른 것이 바뀜 */
    if (/^코퀴토스/.test(n)) { k *= 2.05; const f = n.split(':')[1] || '', gh = /환영/.test(n);
      const base = { '마법사': 0xa8c0dc, '격투가': 0xc49a94, '야수': 0x9ab8a0, '혼합': 0xb8a8cc }[f] || 0xb8bac4, glow = { '마법사': 0x4a9aff, '격투가': 0xff4a2a, '야수': 0x3ad880, '혼합': 0xb060ff }[f] || 0x9ab0e0;
      const m = gh ? K.ghostM(0x7ab0f0) : soft(base, { roughness: 0.55 }), dk = gh ? K.ghostM(0x5a80c0) : soft(new T.Color(base).multiplyScalar(0.62).getHex()), mt = gh ? K.ghostM(0x90b0e0) : S(0x8e94a6, { metalness: 0.5, roughness: 0.35, flatShading: false }), b = grp(K, 0, 0, 0), beast = f === '야수';
      two(sx => { cyl(1.25, 1, V(sx * 1.2, 9.4, 0), V(sx * 1.75, 5, 0.8), m, b); ball(1, dk, sx * 1.75, 5, 0.9, b); cyl(0.95, 0.6, V(sx * 1.75, 5, 0.8), V(sx * 1.8, 0.9, -0.1), m, b); ball(1, dk, sx * 1.85, 0.6, 0.6, b, [0.85, 0.6, 1.6]); cone(0.35, V(sx * 1.75, 5.2, 1.6), V(sx * 1.8, 6.6, 2.1), mt, b); });
      ball(1.75, dk, 0, 9.6, 0, b, [1.1, 0.8, 0.85]);
      const u = grp(K, 0, 9.6 * k, 0, b); if (beast) u.rotation.x = 0.42; else if (f === '격투가') u.rotation.x = 0.16;
      stick(K, new T.CylinderGeometry(2.7 * k, 1.35 * k, 6.2 * k, 14), m, V(0, 0, 0), V(0, 6.2, 0), u).scale.z = 0.7; ball(2.55, m, 0, 5.4, 0.1, u, [1.15, 0.85, 0.8]);
      for (let i = 0; i < 4; i++) two(sx => cyl(0.24, 0.12, V(sx * 0.15, 4.4 - i * 0.95, 1.75 - i * 0.12), V(sx * (2.1 - i * 0.28), 4.9 - i * 0.95, 1.05 - i * 0.05), dk, u)); // 갈비 힘줄
      const core = K.noSh(ball(0.75, glowM(glow, 0.9), 0, 4.6, 1.9, u)); anims.push(t => core.scale.setScalar(1 + 0.18 * Math.sin(t * 3 + ph)));
      const hands = two(sx => { ball(1.35, dk, sx * 3.05, 5.9, 0, u); cone(0.75, V(sx * 2.9, 6.3, 0), V(sx * 4.9, 8.8, -0.3), mt, u); const e = V(sx * 4.4, 2.6, beast ? 1.4 : 0.6), h = f === '격투가' ? V(sx * 2.6, 4, 3.6) : f === '마법사' ? V(sx * 4.6, 5, 2.6) : V(sx * 4.6, -1, beast ? 3 : 1.4);
        cyl(1, 0.8, V(sx * 3.05, 5.8, 0), e, m, u); ball(0.85, dk, sx * 4.4, 2.6, beast ? 1.4 : 0.6, u); cyl(0.85, 0.55, e, h, m, u); ball(0.8, dk, h[0] / k, h[1] / k, h[2] / k, u);
        if (f !== '격투가') for (let i = 0; i < 3; i++) cone(0.2, h, [h[0] + (i - 1) * 0.6 * k, h[1] + (f === '마법사' ? 1.5 : -1.5) * k, h[2] + 0.5 * k], mt, u); return h; });
      cyl(0.75, 0.65, V(0, 6.6, 0), V(0, 8, 0.2), m, u); const hd = grp(K, 0, 9 * k, 0.3 * k, u); if (beast) hd.rotation.x = -0.35;
      ball(1.25, m, 0, -0.1, 0, hd, [0.85, 1.15, 0.95]); cone(0.7, V(0, -0.8, 0.5), V(0, -2, 0.9), m, hd);
      stick(K, new T.CylinderGeometry(1.32 * k, 1.22 * k, 1.5 * k, 14), mt, V(0, 0.1, 0), V(0, 1.6, -0.05), hd); two(sx => K.noSh(ball(0.2, glowM(glow, 0.95), sx * 0.45, -0.35, 1.08, hd)));
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.42, x = Math.sin(a) * 1.2, z = Math.cos(a) * 1.05; cone(0.17, V(x, 1.4, z), V(x * 1.15, 4.6 - Math.abs(i - 2.5) * 0.35, z * 0.7), mt, hd); } // 위로 솟은 관
      if (gh) { K.beast(); return { top: 24 * k, ls: 6 }; }
      // 삼킨 영혼
      if (f === '마법사' || f === '혼합') { hands.forEach((h, i) => { const c = i ? 0xff8a3a : 0x5ac8ff, o = K.noSh(ball(1.05, glowM(c, 0.9), h[0] / k, h[1] / k + 1.9, h[2] / k + 0.4, u)), o2 = K.noSh(ball(1.6, glowM(c, 0.25), h[0] / k, h[1] / k + 1.9, h[2] / k + 0.4, u)); anims.push(t => { const q = 1 + 0.12 * Math.sin(t * 3 + i * 2); o.scale.setScalar(q); o2.scale.setScalar(q); }); }); }
      if (f === '마법사') { const rg = K.noSh(add(new T.TorusGeometry(4.6 * k, 0.14 * k, 6, 40), glowM(0x6ab4ff, 0.8), 0, 5.4 * k, -2.4 * k, u)), r2 = K.noSh(add(new T.TorusGeometry(3.4 * k, 0.1 * k, 6, 6), glowM(0x9ad0ff, 0.8), 0, 5.4 * k, -2.4 * k, u)); anims.push(t => { rg.rotation.z = t * 0.4; r2.rotation.z = -t * 0.6; }); }
      if (f === '격투가' || f === '혼합') hands.forEach((h, i) => { if (f === '혼합' && i === 0) return; const o = K.noSh(ball(1.5, glowM(0xff4a1a, 0.45), h[0] / k, h[1] / k, h[2] / k, u)); two(sx => cone(0.45, V(h[0] / k + sx * 0.5, h[1] / k + 0.6, h[2] / k), V(h[0] / k + sx * 0.9, h[1] / k + 2.8, h[2] / k - 1), glowM(0xff7a2a, 0.75), u)); anims.push(t => o.scale.setScalar(1 + 0.15 * Math.sin(t * 5 + i))); });
      if (beast) { const hn = soft(0x4a5a50); two(sx => { K.chain([V(sx * 1.1, 0.6, 0), V(sx * 3, 1.4, 0.2), V(sx * 4.2, 3.2, 1.2), V(sx * 3.7, 4.6, 2.8)], 0.62 * k, 0.16 * k, hn, hd); }); // 휘어 오른 뿔
        for (let i = 0; i < 7; i++) cone(0.6 - i * 0.04, V(0, 7.6 - i * 1.1, -1.2 - i * 0.12), V(0, 9.2 - i * 1.05, -3.6 - i * 0.12), hn, u); K.chain([V(0, 9.6, -1.4), V(0.6, 7, -4), V(1.6, 4, -6.4), V(3, 3.2, -8.6)], 0.8 * k, 0.25 * k, dk, b); }
      const au = K.noSh(add(new T.RingGeometry(3.6 * k, 4.6 * k, 40), glowM(glow, 0.4), 0, 0.35, 0, b)); au.rotation.x = -Math.PI / 2;
      anims.push(t => { u.rotation.z = 0.022 * Math.sin(t * 1.2 + ph); hd.rotation.y = 0.1 * Math.sin(t * 0.7 + ph); au.scale.setScalar(1 + 0.06 * Math.sin(t * 2 + ph)); });
      K.beast(); return { top: (beast ? 21.5 : 24.5) * k, ls: 6 }; }

    /* ── 혜성: 모난 바위(멀쩡함) / 금이 간 바위(주황 금 · 조각) */
    if (/^혜성/.test(n)) { k = r / 9; const cr = /금/.test(n), m = S(cr ? 0x6a5a50 : 0x8a7a6a, { flatShading: true, roughness: 0.9 }), o = grp(K, 0, 0, 0); const a = add(new T.DodecahedronGeometry(8.6 * k, 0), m, 0, 8.6 * k, 0, o); a.scale.set(1, 1.5, 0.95); a.rotation.set(0.2, 0.5, 0.1); const c = add(new T.DodecahedronGeometry(5.4 * k, 0), m, 4.6 * k, 4 * k, 2.6 * k, o); c.rotation.y = 1; add(new T.DodecahedronGeometry(4.8 * k, 0), m, -5 * k, 3.6 * k, 1.6 * k, o);
      if (cr) { const gl = glowM(0xff8a3a, 0.95); gl.blending = T.NormalBlending; [[[-3, 17, 7.4], [1, 12, 9.4]], [[1, 12, 9.4], [-2, 7, 10]], [[-2, 7, 10], [2, 2, 9.6]], [[1, 12, 9.4], [6, 10, 7.6]], [[-2, 7, 10], [-7, 6, 7.4]]].forEach(([p, q]) => K.noSh(cyl(0.42, 0.42, V(...p), V(...q), gl, o))); [[-10, 1.4, 6], [9, 1.2, 8], [11, 1.4, -3]].forEach(p => add(new T.DodecahedronGeometry(1.9 * k, 0), m, p[0] * k, p[1] * k, p[2] * k, o)); }
      return { top: 24 * k, ls: 5 }; }

    /* ── 불 구체 · 얼음 구체 · 번개 구체 */
    if (n === '불 구체') { k = r / 7; const y = 11; ball(5.4, S(0xb0401a, { flatShading: true, roughness: 0.7, emissive: 0xff5a10, emissiveIntensity: 0.7 }), 0, y, 0); const h = glowM(0xff8a2a, 0.35); h.blending = T.NormalBlending; const o = K.noSh(ball(7.4, h, 0, y, 0)); const f = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; const fm = glowM(0xffa03a, 0.75); fm.blending = T.NormalBlending; f.push(K.noSh(cone(1.8, V(Math.cos(a) * 3, y + 3, Math.sin(a) * 3), V(Math.cos(a) * 2, y + 11, Math.sin(a) * 2), fm))); } anims.push(t => { o.scale.setScalar(1 + 0.08 * Math.sin(t * 4 + ph)); f.forEach((x, i) => { x.scale.y = 1 + 0.25 * Math.sin(t * 6 + i * 1.7); }); }); return { top: 24 * k, ls: 4.8 }; }
    if (n === '얼음 구체') { k = r / 7; const ic = S(0x8adcf8, { flatShading: true, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9 }); const o = grp(K, 0, 11 * k, 0); add(new T.IcosahedronGeometry(5.2 * k, 0), ic, 0, 0, 0, o); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = (i / 8 - 0.5) * 1.7, q = Math.sqrt(Math.max(0, 1 - y * y)); cone(1.4, V(Math.cos(a) * q * 4, y * 4, Math.sin(a) * q * 4), V(Math.cos(a) * q * 9, y * 9, Math.sin(a) * q * 9), ic, o); } const h = glowM(0x7ad8ff, 0.22); h.blending = T.NormalBlending; K.noSh(ball(8, h, 0, 0, 0, o)); anims.push(t => { o.rotation.y = t * 0.5 + ph; }); return { top: 23 * k, ls: 4.8 }; }
    if (n === '번개 구체') { k = r / 7; const y = 11; K.noSh(ball(4.6, S(0xc8a0ff, { flatShading: false, emissive: 0x8a4aff, emissiveIntensity: 0.9 }), 0, y, 0)); const h = glowM(0x9a5aff, 0.28); h.blending = T.NormalBlending; const o = K.noSh(ball(7, h, 0, y, 0)), L = []; for (let i = 0; i < 3; i++) { const lm = glowM(0x7a3af0, 0.9); lm.blending = T.NormalBlending; const t = K.noSh(add(new T.TorusGeometry(6.6 * k, 0.32 * k, 5, 9), lm, 0, y * k, 0)); t.rotation.set(i * 1.1, i * 0.8, 0); L.push(t); } anims.push(t => { o.scale.setScalar(1 + 0.1 * Math.sin(t * 7 + ph)); L.forEach((x, i) => { x.rotation.z = t * (2 + i); }); }); return { top: 20 * k, ls: 4.8 }; }

    /* ── 융기: 가장자리에 솟은 돌벽(가운데를 봄) */
    if (n === '융기') { const m = S(0x9aa8b8, { flatShading: true, roughness: 0.85 }), w = grp(K, 0, 0, 0), at = (K.at || [0, 0]); void at; k = r / 9; for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 9.6, h = 15 + (i * 7 % 5) * 1.8; const q = add(new T.BoxGeometry(9.8 * k, h * k, 9 * k), m, x * k, h / 2 * k, 0, w); q.rotation.y = (i % 3 - 1) * 0.06; } return { top: 24 * k, ls: 5 }; }
    /* ── 대소용돌이: 바닥에 도는 물바람 소용돌이 */
    if (n === '대소용돌이') { k = r / 4; const L = []; for (let i = 0; i < 5; i++) { const lm = glowM(i % 2 ? 0x7ad0c0 : 0x3a8a9a, 0.55); lm.blending = T.NormalBlending; const o = K.noSh(add(new T.TorusGeometry((5 + i * 4.6) * k, (1.5 - i * 0.12) * k, 6, 34, Math.PI * 1.45), lm, 0, (9 - i * 1.7) * k, 0)); o.rotation.x = Math.PI / 2; L.push(o); } anims.push(t => L.forEach((o, i) => { o.rotation.z = -t * (3 - i * 0.35) + i; })); return { top: 14 * k, ls: 4.4 }; }
    /* ── 판데모니움: 여덟 다리로 선 거대한 거미 성채 · 반은 흰 가면 반은 금빛 얼굴(한쪽 눈 붉음) · 말굽 모양 금빛 깃 · 다리와 등에 얹힌 성탑 · 등 뒤 주황 덩어리 · 뾰족한 금빛 고리 */
    if (/^판데모니움/.test(n)) { k = r / 10; const f = n.split(':')[1] || '', b = grp(K, 0, 0, 0);
      const dk = soft(0x2a2430, { roughness: 0.5 }), st = S(0x7a7684, { roughness: 0.8 }), wl = S(0x6a5670, { roughness: 0.85 }), gd = S(0xc89a3a, { metalness: 0.6, roughness: 0.35 }), wh = soft(0xe8e6ea, { roughness: 0.4 }), rd = glowM(0xff3a4a, 0.95), og = S(0xe08a2a, { flatShading: false, roughness: 0.45, emissive: 0xa04a08, emissiveIntensity: 0.4 }); rd.blending = T.NormalBlending;
      ball(7.4, dk, 0, 15, -3, b, [1.05, 0.9, 1.15]); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ball(2, og, Math.sin(a) * 3.4, 8.6 + Math.cos(a) * 0.8, -2 + Math.cos(a) * 3.2, b); } // 배 아래 주황 덩어리
      // 성탑: 성벽 + 난간 + 붉은 창 + 첨탑
      const tower = (x, y, z, w, h, sp, par, tilt) => { const q = grp(K, x * k, y * k, z * k, par || b); q.rotation.z = tilt || 0; add(new T.BoxGeometry(w * k, h * k, w * 0.8 * k), wl, 0, h / 2 * k, 0, q); add(new T.BoxGeometry(w * 1.12 * k, 0.8 * k, w * 0.92 * k), gd, 0, h * k, 0, q);
        for (let i = -2; i <= 2; i++) { cone(0.16, V(i * w * 0.26, h, w * 0.44), V(i * w * 0.26, h + 2.2, w * 0.44), gd, q); cyl(0.12, 0.12, V(i * w * 0.24, 0.2, w * 0.42), V(i * w * 0.24, h, w * 0.42), gd, q); }
        (sp || []).forEach(([sx, sw, sh]) => { add(new T.BoxGeometry(sw * k, sh * k, sw * k), st, sx * k, (h + sh / 2) * k, 0, q); stick(K, new T.ConeGeometry(sw * 0.72 * k, sh * 1.05 * k, 6), dk, V(sx, h + sh, 0), V(sx, h + sh * 2.05, 0), q); K.noSh(add(new T.BoxGeometry(sw * 0.42 * k, sh * 0.62 * k, sw * 1.08 * k), rd, sx * k, (h + sh * 0.52) * k, 0, q)); }); return q; };
      tower(0, 20, -5, 6, 3.4, [[-1.9, 1.5, 3.4], [0, 1.9, 5], [1.9, 1.5, 3.8]]);
      two(sx => { tower(sx * 7.2, 16.5, -0.5, 5, 6, [], b, -sx * 0.06); });
      ball(3.6, og, -4.6, 24, -5, b, [1.1, 0.9, 1]); ball(2.2, og, -7, 23, -4, b); ball(2, og, -3.4, 26.4, -5.4, b); // 등 뒤 덩어리
      // 다리 여덟: 검은 근육 + 잿빛 갑옷 끝 · 앞다리에는 성벽
      two(sx => { [[1.35, 7, 0.9], [0.55, 10, 1.05], [-0.3, 9.4, 1], [-1.15, 7.6, 0.95]].forEach(([a, h, q], i) => { const L = 13.5 * q, kx = sx * (5 + Math.cos(a * 0.75) * L * 0.62), kz = Math.sin(a) * L * 0.62 - 2, fx = sx * (5 + Math.cos(a * 0.75) * L), fz = Math.sin(a) * L - 2;
        K.chain([V(sx * 4.6, 14.5, -2 + Math.sin(a) * 3), V(kx * 0.8, h + 9.5, kz * 0.8), V(kx, h + 7.2, kz)], 1.7 * k, 1.35 * k, dk, b); cyl(1.4, 1, V(kx, h + 7.4, kz), V((kx + fx) / 2, h * 0.95, (kz + fz) / 2), dk, b);
        cone(1.75, V((kx + fx) / 2, h + 1.2, (kz + fz) / 2), V(fx, 0, fz), st, b); ball(1.9, st, kx, h + 7.6, kz, b, [1.15, 0.8, 1.05]);
        if (i === 1 || i === 2) tower(kx, h + 7.4, kz, 4.6, 3, [[sx * 1, 1.2, 2.6]], b, -sx * 0.08); }); });
      // 얼굴
      const hd = grp(K, 0, 12.6 * k, 6.4 * k, b); hd.rotation.y = f === '서' ? -0.95 : f === '동' ? 0.95 : 0; b.rotation.y = f === '서' ? -0.28 : f === '동' ? 0.28 : 0; hd.rotation.x = 0.12;
      ball(2.7, wh, 0, 0, 0, hd, [0.82, 1.28, 0.86]); const hf = add(new T.SphereGeometry(2.76 * k, 18, 14, -Math.PI / 2, Math.PI, 0, Math.PI * 0.62), gd, 0, 0, 0, hd); hf.scale.set(0.82, 1.28, 0.86); hf.rotation.y = Math.PI / 2; ball(2.4, dk, -0.9, 1.6, -0.5, hd, [0.7, 0.95, 0.8]);
      ball(0.42, eyeM(0x2a2434), -0.85, 0.25, 2.05, hd, [1.2, 0.8, 0.5]); K.noSh(ball(0.5, eyeM(0xff2a2a), 0.9, 0.25, 2.05, hd, [1.1, 0.9, 0.6])); cone(0.32, V(0, 0.5, 2.1), V(0, -1, 2.9), wh, hd); const mo = ball(0.8, dk, 0, -1.75, 1.72, hd, [1, 0.16, 0.4]); void mo; cone(0.75, V(0, -3, 1), V(0, -5.2, 1.3), gd, hd);
      const cl = add(new T.TorusGeometry(4.9 * k, 0.85 * k, 8, 30, Math.PI * 1.55), gd, 0, 12.4 * k, 5 * k, b); cl.rotation.z = Math.PI * 1.5 - Math.PI * 0.775; cl.scale.set(1, 1.12, 1.5); for (let i = 0; i < 9; i++) { const a = Math.PI * (1.12 + i * 0.095); cone(0.42, V(Math.cos(a) * 4.8, 12.4 + Math.sin(a) * 5.4, 5.6), V(Math.cos(a) * 3.3, 12.4 + Math.sin(a) * 3.9, 6.2), gd, b); } // 말굽 깃 · 이빨
      const hl = grp(K, 0, 30.5 * k, -4 * k, b), ha = add(new T.TorusGeometry(8.6 * k, 0.24 * k, 6, 60), gd, 0, 0, 0, hl); ha.rotation.x = Math.PI / 2; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, q = i % 3 ? 1.4 : 3; cone(0.2, V(Math.sin(a) * 8.6, 0, Math.cos(a) * 8.6), V(Math.sin(a) * (8.6 + q), 0, Math.cos(a) * (8.6 + q)), gd, hl); }
      anims.push(t => { hl.rotation.y = t * 0.12; hd.rotation.z = 0.04 * Math.sin(t * 0.8 + ph); b.position.y = 0.35 * k * Math.sin(t * 0.9 + ph); });
      K.beast(); return { top: 21 * k, ls: 8 }; }

    /* ── 마의 전당 탑: 성탑 받침 + 위에 뜬 것 (투옥 = 가시관과 철창 · 산탄포 = 고리와 보랏빛 포 · 포탑 = 앞이 트인 포) */
    if (/^마의 전당 탑/.test(n)) { k = r / 6; const f = n.split(':')[1] || '', wl = S(0x6a5670, { roughness: 0.85 }), st = S(0x7a7684), gd = S(0xc89a3a, { metalness: 0.6, roughness: 0.35 }), dk = soft(0x2a2430), rd = glowM(0xff3a4a, 0.95); rd.blending = T.NormalBlending;
      if (!f) { add(new T.CylinderGeometry(4 * k, 4.8 * k, 8 * k, 8), wl, 0, 4 * k, 0); add(new T.CylinderGeometry(4.6 * k, 4.6 * k, 0.9 * k, 8), gd, 0, 8 * k, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cone(0.3, V(Math.sin(a) * 4.3, 8, Math.cos(a) * 4.3), V(Math.sin(a) * 4.3, 10.6, Math.cos(a) * 4.3), gd); }
        add(new T.CylinderGeometry(1.5 * k, 1.8 * k, 5 * k, 6), st, 0, 10.6 * k, 0); stick(K, new T.ConeGeometry(1.9 * k, 5 * k, 6), dk, V(0, 13, 0), V(0, 18, 0)); K.noSh(add(new T.BoxGeometry(0.9 * k, 2.6 * k, 3.7 * k), rd, 0, 10.8 * k, 0)); return { top: 18 * k, ls: 4 }; }
      const o = grp(K, 0, 15 * k, 0), og = S(0xd8902a, { flatShading: false, roughness: 0.4, emissive: 0x8a4208, emissiveIntensity: 0.45 }); add(new T.CylinderGeometry(3.4 * k, 4 * k, 2.4 * k, 8), wl, 0, 1.2 * k, 0); ball(3, og, 0, 0, 0, o, [0.9, 1.15, 0.9]); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.chain([V(0, 3.6, 0), V(Math.sin(a) * 3, 1.6, Math.cos(a) * 3), V(Math.sin(a) * 2.7, -2, Math.cos(a) * 2.7), V(Math.sin(a) * 1, -3.8, Math.cos(a) * 1)], 0.32 * k, 0.22 * k, dk, o); }
      if (f === '투옥') { const cr = add(new T.TorusGeometry(2.6 * k, 0.4 * k, 6, 20), dk, 0, 4.6 * k, 0, o); cr.rotation.x = Math.PI / 2; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone(0.4, V(Math.sin(a) * 2.6, 4.6, Math.cos(a) * 2.6), V(Math.sin(a) * 3.8, 7.6, Math.cos(a) * 3.8), dk, o); }
        const cg = grp(K, 0, 0, 0), RR = 10; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cyl(0.22, 0.22, V(Math.sin(a) * RR, 0, Math.cos(a) * RR), V(Math.sin(a) * RR, 9, Math.cos(a) * RR), dk, cg); cone(0.4, V(Math.sin(a) * RR, 9, Math.cos(a) * RR), V(Math.sin(a) * RR, 11.4, Math.cos(a) * RR), dk, cg); } [3, 7.5].forEach(y => { const q = add(new T.TorusGeometry(RR * k, 0.2 * k, 5, 40), dk, 0, y * k, 0, cg); q.rotation.x = Math.PI / 2; }); }
      if (f === '산탄포') { const hl = grp(K, 0, 5 * k, 0, o), ha = add(new T.TorusGeometry(3.4 * k, 0.3 * k, 6, 30), gd, 0, 0, 0, hl); ha.rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone(0.22, V(Math.sin(a) * 3.4, 0, Math.cos(a) * 3.4), V(Math.sin(a) * 5, 0, Math.cos(a) * 5), gd, hl); }
        const pm = glowM(0xb060ff, 0.55); pm.blending = T.NormalBlending; const ls = grp(K, 0, 0, 0, o); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.noSh(cyl(0.25, 0.25, V(Math.sin(a) * 1.4, -2.6, Math.cos(a) * 1.4), V(Math.sin(a) * 12.5, -14.4, Math.cos(a) * 12.5), pm, ls)); } anims.push(t => { ls.rotation.y = t * 0.6; hl.rotation.y = -t * 0.5; }); }
      if (f === '포탑') { stick(K, new T.CylinderGeometry(1.5 * k, 1.9 * k, 4.4 * k, 10), dk, V(0, 0, 1.6), V(0, 0, 6), o); const q = add(new T.TorusGeometry(1.7 * k, 0.35 * k, 6, 20), gd, 0, 0, 6 * k, o); K.noSh(ball(1.1, glowM(0xff9a3a, 0.9), 0, 0, 5.8, o)); void q; }
      anims.push(t => { o.position.y = (15 + 0.6 * Math.sin(t * 1.7 + ph)) * k; }); return { top: 22 * k, ls: 4 }; }

    /* ── 입체마법진: 초록빛 구슬 + 겹친 고리 */
    if (n === '입체마법진') { k = r / 4; const gl = glowM(0x58f0a0, 0.9); gl.blending = T.NormalBlending; const o = grp(K, 0, 6 * k, 0); K.noSh(ball(1.6, gl, 0, 0, 0, o)); const rs = [0, 1, 2].map(i => { const q = K.noSh(add(new T.TorusGeometry((2.6 + i * 0.5) * k, 0.16 * k, 5, 28), S(0x2a9a68, { emissive: 0x1a7a48, emissiveIntensity: 0.6 }), 0, 0, 0, o)); q.rotation.set(i * 1.05, i * 0.8, 0); return q; }); anims.push(t => rs.forEach((q, i) => { q.rotation.x = i * 1.05 + t * (0.7 + i * 0.25); q.rotation.y = i * 0.8 + t * 0.5; })); return { top: 10 * k, ls: 3 }; }

    /* ── 바닥 둘레: 초록 독 늪 · 금빛 말뚝 · 거미줄 다리(가로) · 거미줄 벽(가로) */
    if (n === '독 늪') { const m = S(0x36704a, { roughness: 0.4, flatShading: false, emissive: 0x0c3018, emissiveIntensity: 0.35 }), q = K.noSh(add(new T.CircleGeometry(430, 60), m, 0, -7.2, 0)); q.rotation.x = -Math.PI / 2; for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 120 + (i * 53) % 150, w = K.noSh(add(new T.CircleGeometry(7 + (i * 7) % 13, 18), S(i % 2 ? 0x4a9258 : 0x2a5a3a, { roughness: 0.5 }), Math.sin(a) * d, -7.05, Math.cos(a) * d)); w.rotation.x = -Math.PI / 2; w.scale.y = 0.45; } return { top: 1, ls: 1 }; }
    if (n === '거미줄 말뚝') { k = r / 3; const gd = S(0xc89a3a, { metalness: 0.55, roughness: 0.4 }), wh = S(0xe8e0d0); add(new T.CylinderGeometry(1.5 * k, 1.8 * k, 9 * k, 8), wh, 0, 4.5 * k, 0); add(new T.CylinderGeometry(1.9 * k, 1.9 * k, 1.8 * k, 8), gd, 0, 9 * k, 0); add(new T.CylinderGeometry(2 * k, 2 * k, 1.2 * k, 8), gd, 0, 1 * k, 0); return { top: 10 * k, ls: 3 }; }
    if (n === '거미줄 다리' || n === '거미줄 벽') { const br = n === '거미줄 다리', L = br ? r * 2 : r * 2, wm = S(br ? 0xf4f2ff : 0xffd8ec, { flatShading: false, roughness: 0.5, transparent: true, opacity: 0.92 }), o = grp(K, 0, 0, 0), H2 = br ? 4 : 17;
      const at = br ? (x, v) => [x, 0.9 - 1.2 * (1 - (2 * x / L) ** 2) * 0.6, v] : (x, v) => [x, v, 0]; const seg = (a, b, q) => stick(K, new T.CylinderGeometry(q, q, D(a, b), 6), wm, a, b, o);
      const rows = br ? [-4, -2, 0, 2, 4] : [1, 5, 9, 13, 17]; rows.forEach((v, i) => { for (let j = 0; j < 8; j++) seg(at(-L / 2 + j * L / 8, v), at(-L / 2 + (j + 1) * L / 8, v), i === 0 || i === 4 ? 0.7 : 0.45); });
      for (let j = 0; j <= 8; j++) { const x = -L / 2 + j * L / 8; seg(at(x, rows[0]), at(x, rows[4]), 0.4); if (j < 8) { seg(at(x, rows[0]), at(x + L / 8, rows[2]), 0.3); seg(at(x, rows[4]), at(x + L / 8, rows[2]), 0.3); } }
      if (br) { const pl = add(new T.BoxGeometry(L, 0.5, 8), S(0xe6e2f6, { transparent: true, opacity: 0.75, flatShading: false }), 0, 0, 0, o); pl.receiveShadow = true; } void H2; return { top: br ? 3 : 18, ls: 3 }; }

    /* ── 날개 지팡이: 가는 막대 + 접힌 날개 한 쌍 (날개 분리 · 깃털 분리) */
    if (n === '날개 지팡이') { k = r / 5; const gd = S(0xc89a3a, { metalness: 0.55, roughness: 0.4 }), fe = soft(0xb8bccc, { side: T.DoubleSide }), o = grp(K, 0, 0, 0); cyl(0.5, 0.35, V(0, 0, 0), V(0, 16, 0), gd, o); ball(1.2, soft(0x3a3044), 0, 16.6, 0, o); two(sx => { for (let i = 0; i < 6; i++) { const q = cone(0.9, V(sx * 0.4, 14.5 - i * 1.1, 0), V(sx * (8.6 - i * 0.7), 17 - i * 2.4, -0.6), fe, o); q.scale.z = 0.3; } }); K.noSh(ball(0.9, glowM(0xffe08a, 0.9), 0, 18, 0, o)); anims.push(t => { o.position.y = (0.8 + 0.5 * Math.sin(t * 1.6 + ph)) * k; }); return { top: 19 * k, ls: 4 }; }
    /* ── 거미줄 고치: 줄에 묶인 사람 둘레 하얀 실 */
    if (n === '거미줄 고치') { k = r / 6; const wm = S(0xf4f2ff, { transparent: true, opacity: 0.8, flatShading: false }); for (let i = 0; i < 6; i++) { const q = add(new T.TorusGeometry((5.6 - i * 0.45) * k, 0.3 * k, 5, 22), wm, 0, (1.4 + i * 2.2) * k, 0); q.rotation.x = Math.PI / 2 + (i % 2 ? 0.25 : -0.25); } return { top: 14 * k, ls: 3 }; }
    return 0;
  });
})();
