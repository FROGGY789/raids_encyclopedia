/* models3d-dt-ex-b.js — 황금 극 토벌전 2차 모형
 *   젤레니아 · 젤레니아의 환영 · 클라임 해저드 · 장미 바닥(빨간 칸이 켜지는 열여섯 칸) · 입체마법진은 models3d-ew-p1112.js 것을 색만 바꿔 씀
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
    const quill = (w, a, b, m, par) => { const f = stick(K, new T.SphereGeometry(0.5, 8, 10), m, a, b, par); f.scale.set(w * k, D(a, b), w * 0.22 * k); return f; };
    return { V, cyl, cone, ball, box, soft, gl, lit, quill, two: f => [-1, 1].map(f) }; };

  /* ══ 극 젤레니아 ══ */
  window.JamMD.raid(function dtExB1(K, n) {
    if (!/^(젤레니아(:모임|:벌림)?|젤레니아의 환영(:오른검|:왼검)?|클라임 해저드|장미 바닥(:.*)?)$/.test(n)) return 0;
    const { T, add, anims, ph, r } = K; let k;

    /* ── 장미 바닥: 45도씩 여덟 칸 × 안쪽(8m) · 바깥(16m) 두 겹. 형태 글자 = i0~i7 안쪽 · o0~o7 바깥(북북동부터 시계 방향) 빨간 칸, x 를 붙이면 터지는 칸, g 를 붙이면 쉐어를 나누는 칸 */
    if (/^장미 바닥/.test(n)) { const g = grp(K, 0, 0, 0); g.userData.floor = 1; const code = (n.split(':')[1] || '').split(',').filter(Boolean), A = d => d * Math.PI / 180, X = (d, q) => [Math.sin(A(d)) * q, Math.cos(A(d)) * -q];
      const flat = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide });
      const line = flat(0x4a3a30, 0.75), red = flat(0xa81c30, 0.72), hot = flat(0xff5a28, 0.85), gd = flat(0xf0b030, 0.75), ros = flat(0xff98a8, 0.9), rim = flat(0xff7088, 0.95);
      const sect = (a0, a1, q0, q1, m, y, par) => { const s = new T.Shape(), N = 12; for (let i = 0; i <= N; i++) { const p = X(a0 + (a1 - a0) * i / N, q1); i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1]); } for (let i = N; i >= 0; i--) { const p = X(a0 + (a1 - a0) * i / N, q0); s.lineTo(p[0], -p[1]); } const me = K.noSh(add(new T.ShapeGeometry(s), m, 0, y, 0, par)); me.rotation.x = -Math.PI / 2; me.renderOrder = 1; return me; };
      for (let i = 0; i < 8; i++) sect(i * 45 - 0.35, i * 45 + 0.35, 12.5, 100, line, 0.22, g);
      sect(0, 180, 49.4, 50.6, line, 0.22, g); sect(180, 360, 49.4, 50.6, line, 0.22, g);
      const pud = K.noSh(add(new T.CircleGeometry(12.5, 40), flat(0x9a1030, 0.7), 0, 0.3, 0, g)); pud.rotation.x = -Math.PI / 2;
      const hs = [];
      code.forEach(c => { const inn = c[0] === 'i', i = +c[1], x = c[2] || '', a0 = i * 45 + 0.8, a1 = i * 45 + 44.2, q0 = inn ? 13.5 : 51.2, q1 = inn ? 48.8 : 99, m = x === 'x' ? hot : x === 'g' ? gd : red; const t = sect(a0, a1, q0, q1, m, 0.26, g); if (x) hs.push(t);
        [[a0, a1, q0, q0 + 1.2], [a0, a1, q1 - 1.2, q1], [a0, a0 + 1.4, q0, q1], [a1 - 1.4, a1, q0, q1]].forEach(v => sect(...v, rim, 0.3, g));
        // 장미 한 송이 + 덩굴
        const c0 = X(i * 45 + 22.5, inn ? 34 : 77), R = inn ? 5 : 8; for (let j = 0; j < 5; j++) { const p = K.noSh(add(new T.CircleGeometry(R * 0.55, 12), ros, c0[0] + Math.sin(j * 1.257) * R * 0.62, 0.34, c0[1] + Math.cos(j * 1.257) * R * 0.62, g)); p.rotation.x = -Math.PI / 2; } const h = K.noSh(add(new T.CircleGeometry(R * 0.36, 12), red, c0[0], 0.4, c0[1], g)); h.rotation.x = -Math.PI / 2; });
      if (hs.length) anims.push(t => { hot.opacity = 0.7 + 0.25 * Math.sin(t * 7); gd.opacity = 0.62 + 0.2 * Math.sin(t * 5); });
      return { top: 1, ls: 0.01 }; }

    /* ── 젤레니아 · 환영: 흰 은빛 갑옷의 여기사 · 구릿빛 투구와 긴 머리 · 머리 뒤 구릿빛 반쪽 톱니 고리 · 허리에서 뻗은 거대한 검은 대검(붉은 보석) · 뒤로 늘어진 흰 옷자락. 환영은 검푸른 반투명, 검 든 쪽이 빛남(오른쪽 = -x)
       모임 / 벌림 = 머리 위 마름모 셋: 분홍 셋이 붙음(가까운 넷) / 보라 셋이 떨어짐(먼 넷) */
    if (/^젤레니아/.test(n)) { const sh = /환영/.test(n); k = r / 13; const q = kit(K, k), { V, cyl, cone, ball, box, soft, gl, lit, quill, two } = q;
      const tr = sh ? { transparent: true, opacity: 0.8, emissive: 0x2a1850, emissiveIntensity: 0.5 } : {}, c = (a, b) => sh ? b : a;
      const wt = soft(c(0xe6e8ee, 0x6a5a98), Object.assign({ metalness: 0.35, roughness: 0.35 }, tr)), sv = soft(c(0x9aa2b0, 0x4a3f78), Object.assign({ metalness: 0.5, roughness: 0.35 }, tr)), cp = soft(c(0xb06a3c, 0x7a4a80), Object.assign({ metalness: 0.6, roughness: 0.32 }, tr)), rd = soft(c(0x8a2028, 0x5a2050), tr), bk = soft(c(0x26282e, 0x241c40), Object.assign({ metalness: 0.45, roughness: 0.4 }, tr)), fc = soft(c(0x5a5468, 0x3a3060), tr), cy = lit(0x58c8f0, 0.9), gem = lit(0xf03030, 0.8);
      const b = grp(K, 0, 0, 0), up = grp(K, 0, 17 * k, 0, b), left = /왼검/.test(n), sd = left ? 1 : -1;
      two(s => { K.chain([V(s * 1.8, 17, 0), V(s * 3.4, 10.5, 1.2), V(s * 3.8, 5.6, -0.6), V(s * 4.3, 1, 0.4)], 1.7 * k, 0.9 * k, wt, b); K.chain([V(s * 2.2, 15.6, 0.9), V(s * 3.7, 10.6, 2.1)], 1.2 * k, 0.8 * k, rd, b); cone(1.1, V(s * 4.3, 0.8, -0.4), V(s * 4.6, 0.5, 4), rd, b, 5); cone(1, V(s * 3.4, 10.6, 1.8), V(s * 4.4, 13.8, 3.6), sv, b, 5); });
      // 옷자락
      const cape = [-1, 0, 1].map(j => { const e = quill(5.2, V(j * 1.6, 17, -1.6), V(j * 7.5, 3.4, -11 + Math.abs(j) * 2), wt, b); return e; }); void cape; quill(4, V(0, 17.4, 1), V(0, 9.4, 3), rd, b);
      // 허리 · 가슴 · 어깨
      cyl(1.7, 2.5, V(0, 0, 0), V(0, 6, 0), sv, up); ball(3.1, wt, 0, 7.4, 0.2, up, [1.15, 0.95, 0.85]); two(s => { ball(1.5, wt, s * 1.35, 7.6, 1.9, up); ball(0.55, cy, s * 3.6, 9, 1.4, up); [0, 1, 2].forEach(i => quill(2.2, V(s * 3.2, 9.4 - i * 0.7, 0), V(s * (8.4 + i * 0.4), 9 - i * 2.1, -2 - i), i === 1 ? cp : sv, up)); ball(1.9, bk, s * 3.8, 10, -0.2, up); });
      // 머리: 구릿빛 투구 · 가려진 눈 · 긴 머리
      const hd = grp(K, 0, 13.2 * k, 0.4 * k, up); cyl(0.8, 0.8, V(0, -2.4, 0), V(0, 0, 0), fc, hd); ball(1.9, fc, 0, 0.2, 0.3, hd, [0.85, 1.15, 0.95]); ball(2.3, cp, 0, 1.1, -0.3, hd, [0.95, 0.95, 1.1]); cone(1.3, V(0, 1.5, 1), V(0, 0.5, 2.6), cp, hd, 5); two(s => { K.noSh(ball(0.34, gem, s * 1.6, 1, 1.1, hd)); K.chain([V(s * 1.2, 0.6, -1.4), V(s * 3, -4, -3.4), V(s * 4.4, -10, -5)], 1.5 * k, 0.5 * k, cp, hd); }); K.chain([V(0, 0.6, -1.8), V(0, -5, -3.6), V(0, -12, -5.4)], 1.7 * k, 0.5 * k, rd, hd);
      // 반쪽 톱니 고리
      const ha = grp(K, 0, 14.6 * k, -2.6 * k, up); add(new T.TorusGeometry(6 * k, 0.62 * k, 8, 30, Math.PI), cp, 0, 0, 0, ha); for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; const o = box(0.9, 1.9, 0.9, cp, Math.cos(a) * 7.4, Math.sin(a) * 7.4, 0, ha); o.rotation.z = a - Math.PI / 2; } two(s => { cyl(1.1, 0.8, V(s * 6, -0.2, 0.2), V(s * 4.9, -1.6, 1), bk, ha); K.noSh(ball(0.72, cy, s * 4.7, -1.9, 1.2, ha)); });
      // 두 손 + 대검: 검 든 쪽 어깨 앞에서 옆으로 길게
      two(s => K.chain([V(s * 3.8, 8.8, 0.6), V(s * 4.4, 4.6, 2.2), V(sd * 1.6, 2.6, 4)], 1.05 * k, 0.8 * k, s === sd ? wt : sv, up));
      const glow = /검$/.test(n), sm = glow ? lit(0xc060ff, 1) : bk, sw = grp(K, sd * 2.2 * k, 2.8 * k, 4 * k, up); cyl(1.3, 1.3, V(-sd * 1.4, -0.4, 0), V(sd * 1.6, 0.5, 0.2), cp, sw); const bl = stick(K, new T.CylinderGeometry(0.4 * k, 2.4 * k, D(V(0, 0, 0), V(sd * 24, 5.4, 3)), 4), sm, V(sd * 1.6, 0.4, 0.2), V(sd * 25.6, 5.8, 3.2), sw); bl.scale.z = 0.36; [[4.6, 1.1], [8.2, 0.9], [11.6, 0.7]].forEach(([x, z]) => K.noSh(ball(z, gem, sd * x, x * 0.225, 1.1, sw, [1.3, 0.8, 0.5]))); if (glow) K.noSh(ball(1, gl(0xd080ff, 0.25), sd * 13.6, 3.1, 1.6, sw, [14, 3.6, 3.4]));
      // 클라임 크로스 표시
      const mk = n.split(':')[1]; if (mk === '모임' || mk === '벌림') { const near = mk === '모임', m = lit(near ? 0xff6ab8 : 0x7a50ff, 0.95), w = grp(K, 0, 46 * k, 0, b); [-1, 0, 1].forEach(j => { const o = K.noSh(add(new T.OctahedronGeometry((j ? 2.4 : 3.6) * k), m, j * (near ? 3.6 : 9.5) * k, 0, 0, w)); o.scale.set(1, 1.35, 0.4); }); if (!near) two(s => K.noSh(cyl(0.22, 0.22, V(s * 3, 0, 0), V(s * 7.6, 0, 0), m, w))); anims.push(t => { w.position.y = (46 + 0.8 * Math.sin(t * 2.4)) * k; }); }
      anims.push(t => { up.rotation.x = 0.03 * Math.sin(t * 1.2 + ph); up.position.y = (17 + 0.25 * Math.sin(t * 1.3 + ph)) * k; hd.rotation.y = 0.1 * Math.sin(t * 0.7 + ph); ha.rotation.z = 0.05 * Math.sin(t * 0.9 + ph); sw.rotation.x = 0.04 * Math.sin(t * 1.1 + ph); });
      K.beast(); return { top: (mk === '모임' || mk === '벌림' ? 52 : 40) * k, ls: sh ? 5 : 6 }; }

    /* ── 클라임 해저드: 바깥에 솟은 가시 고리(직선을 쏘는 곳) */
    { k = r / 7; const { V, cone, soft, lit } = kit(K, k), g = grp(K, 0, 11 * k, 0), m = soft(0x3a2030, { metalness: 0.4 }), cp = soft(0xb87848, { metalness: 0.6, roughness: 0.3 }), w = grp(K, 0, 0, 0, g); add(new T.TorusGeometry(5.4 * k, 1.1 * k, 8, 28), cp, 0, 0, 0, w); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone(1.3, V(Math.cos(a) * 5.6, Math.sin(a) * 5.6, 0), V(Math.cos(a + 0.3) * 9.4, Math.sin(a + 0.3) * 9.4, 0), m, w, 5); } K.noSh(add(new T.CircleGeometry(4.4 * k, 24), new T.MeshBasicMaterial({ color: 0xff6a30, transparent: true, opacity: 0.7, side: T.DoubleSide }), 0, 0, 0, g)); void lit; anims.push(t => { w.rotation.z = t * 2.6; }); return { top: 22 * k, ls: 4.4 }; }
  });
})();
