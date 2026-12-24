/* models3d-dt-ar34.js — 아르카디아 선수권: 라이트헤비급 3 · 4 모형
 *   브루트 봄버(형태 불 · 오른팔 · 왼팔 · 도핑 · 도핑불 · 도핑오른팔 · 도핑왼팔) · 브루트 봄버의 환영 · 불붙은 봄(형태 긴) · 마염
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음(형태는 이름:형태)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function dtAr34(K, n) {
    if (!/^(브루트 봄버|브루트 봄버의 환영|불붙은 봄|마염)(:|$)/.test(n)) return 0;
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

    /* ── 브루트 봄버: 붉은 근육질 레슬러 · 불꽃 같은 붉은 머리 · 어깨와 허벅지의 가시 · 가슴의 봄 얼굴 · 검은 팬티 · 쇠사슬 팔목 · 검은 부츠 / 환영 = 흐릿한 몸 */
    if (nm === '브루트 봄버' || nm === '브루트 봄버의 환영') { const gh = nm !== '브루트 봄버', dop = /도핑/.test(fm), arm = /오른팔/.test(fm) ? -1 : /왼팔/.test(fm) ? 1 : /불/.test(fm) ? 0 : null; // 불 = 두 팔 · 오른팔 · 왼팔 = 그 팔만 (앞 = +z 라서 오른팔 = -x) 
      k = r / 8 * (dop ? 2.25 : 1.95);
      const gm = (c, e, o) => S(c, { flatShading: false, roughness: 0.6, transparent: true, opacity: o, emissive: e, emissiveIntensity: 0.5 });
      const sk = gh ? gm(0xc05a48, 0x7a2030, 0.74) : dop ? soft(0xc2421e, { emissive: 0x7a1c08, emissiveIntensity: 0.5 }) : soft(0xa8492c), sk2 = gh ? gm(0x8a3040, 0x5a1828, 0.74) : soft(dop ? 0x8c2016 : 0x7c2a26), sp = gh ? gm(0xe05a50, 0x8a2020, 0.8) : soft(0xc8342a, { roughness: 0.4 }), hr = gh ? gm(0xff5040, 0xa02020, 0.82) : soft(0xe0261c, { emissive: 0x6a0c08, emissiveIntensity: 0.4 }), bk = gh ? gm(0x3a2c38, 0x20101c, 0.78) : soft(0x26262a), wrap = gh ? gm(0xc0a098, 0x5a3030, 0.74) : soft(0xc8b8a0, { roughness: 0.9 }), gv = gh ? gm(0x8a2830, 0x4a1018, 0.78) : soft(0x8a2420), mt = gh ? bk : S(0x9a9aa0, { metalness: 0.7, roughness: 0.35 }), yl = eyeM(0xffc82a), dk = gh ? bk : soft(0x1a0a0c);
      const b = grp(K, 0, 0, 0);
      const spike = (x, y, z, dx, dy, dz, q, par) => cone(q, V(x, y, z), V(x + dx, y + dy, z + dz), sp, par || b, 6);
      // 다리(넓게 벌린 자세) + 가시 + 부츠 + 붕대
      two(sx => { cyl(1.45, 1.05, V(sx * 1.35, 6.9, 0), V(sx * 2.5, 4.2, 0.6), sk, b, 11); ball(1.1, sk2, sx * 2.0, 5.4, 0.8, b, [0.85, 1.25, 0.7]); ball(1.02, sk, sx * 2.5, 4.1, 0.6, b); cyl(1.02, 0.85, V(sx * 2.5, 4.1, 0.6), V(sx * 2.6, 2.2, 0.1), bk, b, 11); box(0.5, 1.2, 0.2, gv, sx * 2.55, 3.4, 1.35, b); cyl(0.84, 0.8, V(sx * 2.6, 2.2, 0.1), V(sx * 2.62, 1.2, 0), wrap, b, 10); ball(0.98, bk, sx * 2.65, 0.6, 0.5, b, [0.85, 0.65, 1.5]);
        spike(sx * 2.6, 5.9, 0.1, sx * 2.0, 0.5, -0.3, 0.36); spike(sx * 3.1, 4.7, 0.2, sx * 1.8, 1.1, 0, 0.34); spike(sx * 1.6, 6.4, -1.0, sx * 0.9, 0.4, -1.4, 0.32); });
      // 허리 · 팬티 · 몸통(위가 넓은 역삼각)
      ball(1.6, bk, 0, 7.0, 0, b, [1.28, 0.72, 0.95]); cyl(1.6, 1.55, V(0, 7.2, 0), V(0, 8.8, 0.05), sk, b, 14); [0, 1, 2].forEach(i => two(sx => ball(0.52, sk2, sx * 0.52, 7.7 + i * 0.62, 1.36, b, [1, 0.62, 0.5])));
      stick(K, new T.CylinderGeometry(3.0 * k, 1.7 * k, 3.1 * k, 16), sk, V(0, 8.7, 0), V(0, 11.8, 0), b).scale.z = 0.66; two(sx => ball(1.55, sk, sx * 1.35, 11.0, 0.95, b, [1, 0.8, 0.7])); ball(2.3, sk, 0, 11.8, -0.35, b, [1.3, 0.6, 0.8]);
      // 가슴의 봄 얼굴: 노란 눈 둘 + 이가 난 검은 입
      two(sx => { K.noSh(ball(0.62, dk, sx * 1.2, 11.1, 1.72, b, [1.2, 0.8, 0.6])); K.noSh(ball(0.36, yl, sx * 1.15, 11.1, 2.06, b)); }); const mw = box(3.9, 0.82, 0.6, dk, 0, 9.85, 1.62, b); mw.castShadow = false; for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.43; cone(0.2, V(x, 10.28, 1.95), V(x, 9.86, 2.02), wrap, b, 4); cone(0.2, V(x + 0.2, 9.42, 1.95), V(x + 0.2, 9.84, 2.02), wrap, b, 4); }
      // 어깨 가시
      two(sx => { ball(1.75, sk, sx * 3.2, 11.6, 0, b, [1.05, 0.95, 0.95]); [[2.0, 12.6, 0.3, 0.2, 2.6, 0], [2.8, 12.9, -0.2, 0.5, 3.0, -0.3], [3.6, 12.8, 0.1, 1.0, 2.3, 0.1], [4.3, 12.3, 0, 1.8, 1.5, 0.1], [2.4, 12.4, -1.1, 0.4, 2.2, -1.4], [3.6, 12.2, -1.1, 1.2, 1.6, -1.3], [4.7, 11.2, 0.1, 2.2, 0.4, 0]].forEach(([x, y, z, dx, dy, dz]) => spike(sx * x, y, z, sx * dx, dy, dz, 0.36)); });
      // 머리: 위로 솟은 붉은 머리
      const hd = grp(K, 0, 13.6 * k, 0.4 * k, b); cyl(1.0, 0.85, V(0, -1.5, -0.2), V(0, -0.5, 0), sk, hd); ball(1.08, sk, 0, 0, 0, hd, [0.86, 1.08, 0.92]); two(sx => K.noSh(ball(0.14, eyeM(0xffffff), sx * 0.36, 0.12, 0.95, hd))); box(0.5, 0.14, 0.2, dk, 0, -0.5, 0.96, hd); cone(0.24, V(0, -0.8, 0.8), V(0, -1.45, 1.0), hr, hd, 5); ball(1.05, hr, 0, 0.55, -0.25, hd, [0.95, 0.85, 0.95]);
      for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2, q = 0.62; cone(0.34, V(Math.cos(a) * q, 0.7, -0.2 + Math.sin(a) * q), V(Math.cos(a) * 0.8, 2.6 + (i % 3) * 0.42, -0.3 + Math.sin(a) * 0.7), hr, hd, 5); } cone(0.5, V(0, 0.9, -0.2), V(0, 3.8, -0.4), hr, hd, 6);
      // 팔: 굵은 팔뚝 · 쇠사슬 · 붉은 장갑 주먹(왼손은 앞으로, 오른손은 위로)
      const arms = two(sx => { const a = grp(K, sx * 3.5 * k, 11.5 * k, 0.1 * k, b), up = sx < 0; const e = up ? [sx * 1.7, -1.5, 0.9] : [sx * 1.9, -2.1, 0.5], h = up ? [sx * 1.0, 1.0, 2.0] : [sx * 1.2, -3.0, 3.0]; cyl(1.2, 1.05, V(0, 0, 0), V(...e), sk, a, 11); ball(1.15, sk, e[0] * 0.55, e[1] * 0.55 + 0.25, e[2] * 0.55 + 0.25, a, [1, 1.1, 1]); ball(1.05, sk, ...e, a); cyl(1.05, 0.88, V(...e), V(...h), sk, a, 11);
        const mid = t => e.map((q, i) => q + (h[i] - q) * t); [0.5, 0.64, 0.78].forEach((t, i) => { const p = mid(t), o = add(new T.TorusGeometry(1.0 * k, 0.22 * k, 7, 16), i === 2 ? wrap : mt, p[0] * k, p[1] * k, p[2] * k, a); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize()); });
        ball(1.15, gv, ...h, a, [1, 0.95, 1.05]); for (let i = 0; i < 4; i++) ball(0.34, gv, h[0] + (i - 1.5) * 0.46, h[1] + 0.1, h[2] + 0.95, a); spike(sx * 0.9, -0.2, -0.4, sx * 2.0, 0.6, -0.5, 0.34, a);
        if (arm === 0 || arm === sx) { fire(h[0], h[1], h[2], 1.9, a, 8); fire(...mid(0.5), 1.5, a, 6); K.noSh(ball(2.3, gl(0xffb040, 0.3), ...h, a)); } return a; });
      if (dop) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.noSh(ball(0.9, gl(0xffb080, 0.28), Math.cos(a) * 2.6, 13.2 + (i % 2), Math.sin(a) * 1.6 - 0.6, b, [1.3, 0.8, 1])); }
      anims.push(t => { b.position.y = Math.abs(Math.sin(t * 2 + ph)) * 0.16 * k; arms.forEach((a, i) => { a.rotation.x = 0.1 * Math.sin(t * 2 + ph + i * 1.5); a.rotation.z = (i ? 1 : -1) * 0.05 * Math.sin(t * 2 + ph); }); hd.rotation.y = 0.12 * Math.sin(t * 0.8 + ph); });
      if (!gh) K.beast(); return { top: 18.4 * k, ls: gh ? 4.6 : 5.6 }; }

    /* ── 불붙은 봄: 심술궂은 얼굴의 둥근 폭탄 몹 · 짧은 심지 / 긴 = 길게 휘어진 심지 */
    if (nm === '불붙은 봄') { k = r / 6 * 1.05; const long = /긴/.test(fm), bd = soft(0x35304a, { roughness: 0.4 }), rim = soft(0x5a5470), dk = soft(0x120a10), wh = soft(0xf0e6d0), rp = soft(0xe8c878, { roughness: 0.9 }); const b = grp(K, 0, 5.2 * k, 0); ball(4.6, bd, 0, 0, 0, b); two(sx => { K.noSh(ball(0.95, dk, sx * 1.7, 0.9, 3.75, b, [1.2, 0.8, 0.6])); K.noSh(ball(0.5, eyeM(0xffb020), sx * 1.6, 0.85, 4.3, b)); cone(0.7, V(sx * 2.6, 3.2, 0), V(sx * 4.0, 5.2, 0), bd, b, 5); }); box(4.4, 1.1, 0.8, dk, 0, -1.3, 4.05, b); for (let i = 0; i < 6; i++) cone(0.34, V((i - 2.5) * 0.74, -0.8, 4.5), V((i - 2.5) * 0.74, -1.6, 4.5), wh, b, 4);
      cyl(1.3, 1.2, V(0, 4.2, 0), V(0, 5.5, 0), rim, b); const pts = long ? [V(0, 5.4, 0), V(0.6, 8.6, 0), V(2.6, 11.4, 0), V(5.4, 11.8, 0), V(7.2, 9.2, 0), V(7.4, 5.6, 0)] : [V(0, 5.4, 0), V(0.4, 7.6, 0)]; K.chain(pts, 0.42 * k, 0.34 * k, rp, b); const e = pts[pts.length - 1], sg = grp(K, e[0], e[1], e[2], b); [0, 1, 2, 3].forEach(i => K.noSh(ball(1.25 - i * 0.2, gl(i % 2 ? 0xffe070 : 0xff7a20, 0.9), 0, i * 0.42, 0, sg))); if (!long) { const h = K.noSh(ball(5.2, gl(0xff4020, 0.16), 0, 0, 0, b)); anims.push(t => { h.scale.setScalar(1 + 0.06 * Math.sin(t * 9 + ph)); }); }
      anims.push(t => { b.position.y = (5.2 + Math.abs(Math.sin(t * 2.6 + ph)) * 0.35) * k; sg.scale.setScalar(1 + 0.3 * Math.sin(t * 14 + ph)); }); return { top: (long ? 18 : 15) * k, ls: 4 }; }

    /* ── 마염: 심지를 타고 오는 작은 불꽃 */
    if (nm === '마염') { k = r / 5 * 1.2; const b = grp(K, 0, 2.4 * k, 0); K.noSh(ball(2.5, gl(0xff5a18, 0.85), 0, 0, 0, b)); K.noSh(ball(1.6, gl(0xffe070, 0.95), 0, -0.1, 0.4, b)); K.noSh(ball(4.2, gl(0xff8a30, 0.18), 0, 0.4, 0, b)); fire(0, 1.4, 0, 2.6, b, 7); two(sx => K.noSh(ball(0.34, soft(0x30100a), sx * 0.8, 0.3, 2.2, b))); anims.push(t => { b.position.y = (2.4 + 0.5 * Math.sin(t * 5 + ph)) * k; }); return { top: 9.5 * k, ls: 3.4 }; }

    return 0;
  });
})();
