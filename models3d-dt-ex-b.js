/* models3d-dt-ex-b.js — 황금 극 토벌전 2차 모형
 *   젤레니아 · 젤레니아의 환영 · 클라임 해저드 · 장미 바닥(빨간 칸이 켜지는 열여섯 칸) · 입체마법진은 models3d-ew-p1112.js 것을 색만 바꿔 씀
 *   수호룡 알슈베르도 · 흰 수정 · 큰 흰 수정
 *   영원한 어둠 · 푸른 영혼 덩어리(모양 넷) · 죽음을 부르는 손 · 죽음으로 이끄는 손 · 거대한 어둠의 팔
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

  /* ══ 극 수호룡 알슈베르도 ══ 형태: 왼들기 · 오른들기(사슬날을 치켜든 앞다리) · 왼당김 · 오른당김(뒤로 당긴 앞다리) · 꼬리들기 · 꼬리왼 · 꼬리오른(꼬리가 휘어진 쪽) */
  window.JamMD.raid(function dtExB2(K, n) {
    if (!/^(수호룡 알슈베르도(:왼들기|:오른들기|:왼당김|:오른당김|:꼬리들기|:꼬리왼|:꼬리오른)?|흰 수정|큰 흰 수정)$/.test(n)) return 0;
    const { T, add, anims, ph, r } = K; let k;
    /* ── 흰 수정: 탑 자리에 남는 하얀 수정 다발 */
    if (/수정$/.test(n)) { const big = n[0] === '큰'; k = r / 8; const { V, cone, soft, lit } = kit(K, k), g = grp(K, 0, 0, 0), a = soft(0xe8ecf8, { emissive: 0x8090c0, emissiveIntensity: 0.35, roughness: 0.25 }), c = lit(0xc8d8ff, 0.9), N = big ? 9 : 6;
      for (let i = 0; i < N; i++) { const t = i * 2.4, q = i ? 4.2 : 0, h = i ? 8 + (i % 3) * 3 : 17; cone(i ? 1.7 : 2.6, V(Math.sin(t) * q * 0.6, 0, Math.cos(t) * q * 0.6), V(Math.sin(t) * q * 1.5, h, Math.cos(t) * q * 1.5), i % 3 === 1 ? c : a, g, 5); }
      anims.push(t => { a.emissiveIntensity = 0.3 + 0.25 * Math.sin(t * 3 + ph); }); return { top: 18 * k, ls: 0.01 }; }
    /* ── 알슈베르도: 잿빛 바위 비늘의 웅크린 비룡 · 낮게 숙인 머리와 긴 턱 · 등과 꼬리의 흰 갈기 · 두 앞다리에서 뻗은 사슬날(칼날 조각이 꿰인 긴 사슬) */
    k = r / 24; const q = kit(K, k), { V, cone, ball, soft, lit, quill, two } = q, f = n.split(':')[1] || '';
    const sc = soft(0x8a8894, { roughness: 0.7 }), dk = soft(0x55526a, { roughness: 0.75 }), bl = soft(0xbcbac6, { roughness: 0.45, metalness: 0.15 }), pl = soft(0xa09eac, { roughness: 0.55, metalness: 0.1 }), mn = soft(0xeceef4, { roughness: 0.9 }), pu = lit(0x9a78ff, 0.55), ho = lit(0xfff0b0, 1), rd = lit(0xff5040, 0.8);
    const shard = (w, a, b2, m, par) => { const f = cone(w / 2, a, b2, m, par, 5); f.scale.z = 0.55; return f; }; // 뾰족한 바위 비늘
    const b = grp(K, 0, 0, 0);
    // 몸통: 어깨가 높고 엉덩이가 낮음
    K.chain([V(0, 21, 9), V(0, 25, 1), V(0, 20, -10), V(0, 15, -20)], 10 * k, 6.5 * k, sc, b); ball(8.5, dk, 0, 17, 6, b, [1, 0.9, 1.1]);
    for (let i = 0; i < 9; i++) { const z = 15 - i * 4.1, R = 10.6 - Math.abs(i - 2) * 0.55, y = 22.5 - Math.abs(i - 2) * 0.95; [-1.9, -1.25, -0.62, 0, 0.62, 1.25, 1.9].forEach((t, j) => { const c = Math.sin(t), h = Math.cos(t); shard(8.6, V(c * (R - 2.4), y + h * (R - 2.4) * 0.92, z + 3), V(c * (R + 4.6), y + h * (R + 4.6) * 0.92, z - 7.5), (i + j) % 3 ? pl : bl, b); }); if (i < 8) cone(2.6, V(0, y + R - 2, z), V(0, y + R + 7 - i * 0.3, z - 6), bl, b, 5); }
    // 머리: 낮게 숙인 긴 턱 · 이마 뿔
    const hd = grp(K, 0, 19 * k, 15 * k, b); K.chain([V(0, 4, -6), V(0, 1.5, 1), V(0, -4, 8)], 6 * k, 4 * k, sc, hd); cone(4, V(0, -3, 6), V(0, -11, 17), sc, hd, 6); cone(2.6, V(0, -6, 5), V(0, -13.5, 13), dk, hd, 6); cone(2.4, V(0, 3, 4), V(0, 14.5, 1), bl, hd, 5); shard(6.4, V(0, 0.6, 9), V(0, 7.4, -3), pl, hd); two(s => shard(5, V(s * 2.6, -2, 7), V(s * 5.4, 3.4, -4), bl, hd));
    two(s => { K.noSh(ball(0.8, f ? rd : ho, s * 3.3, -2.4, 8.4, hd)); quill(4.6, V(s * 3, 0, 4), V(s * 7.5, -9, 9), dk, hd); quill(3.4, V(s * 3.4, 2, 0), V(s * 9, -6, 2), pu, hd); cone(1.6, V(s * 3.6, 3, 0), V(s * 8.5, 7.5, -7), bl, hd, 5); });
    // 갈기: 등과 엉덩이의 흰 털
    for (let i = 0; i < 16; i++) { const a = (i % 8 - 3.5) * 0.3, z = i < 8 ? -4 : -14; quill(3.6, V(Math.sin(a) * 6, 24 - (i < 8 ? 0 : 5), z), V(Math.sin(a) * 19, 35 - Math.abs(a) * 9 - (i < 8 ? 0 : 7), z - 11), mn, b); }
    // 꼬리
    const tl = grp(K, 0, 15 * k, -20 * k, b), tx = f === '꼬리왼' ? 1 : f === '꼬리오른' ? -1 : 0, up = f === '꼬리들기' ? 1 : 0, tp = [V(0, 0, 0), V(tx * 6, -3 + up * 14, -13), V(tx * 17, -7 + up * 30, -22 + up * 4), V(tx * 30, -8 + up * 44, -24 + up * 12)];
    K.chain(tp, 5 * k, 1.8 * k, sc, tl); for (let i = 0; i < 12; i++) { const u = i / 11 * 2.99, j = Math.floor(u), w = u - j, p = tp[j].map((v, c) => (v + (tp[j + 1][c] - v) * w) / k), s = i % 2 ? 1 : -1; quill(4, V(p[0], p[1] + 2, p[2]), V(p[0] + s * 7, p[1] + 6, p[2] - 7), mn, tl); } cone(2.2, tp[3], [tp[3][0] + tx * 7 * k, tp[3][1] + up * 7 * k, tp[3][2] - (up ? 0 : 6) * k], bl, tl, 5);
    // 뒷다리
    two(s => { K.chain([V(s * 6, 16, -14), V(s * 11, 10, -9), V(s * 11, 5, -16), V(s * 12, 1, -11)], 4.4 * k, 2 * k, sc, b); [-1, 0, 1].forEach(i => cone(1.1, V(s * 12 + i * 2, 1.4, -10), V(s * 12 + i * 3, 0.2, -5.5), dk, b)); });
    // 앞다리 + 사슬날 (왼쪽 = +x : 앞(+z)을 볼 때의 왼쪽)
    const arms = two(s => { const nm = s > 0 ? '왼' : '오른', hi = f === nm + '들기', bk = f === nm + '당김', a = grp(K, s * 8 * k, 23 * k, 5 * k, b), el = hi ? [s * 12, 10, 3] : bk ? [s * 11, -3, -8] : [s * 9, -9, 3], ha = hi ? [s * 15, 24, 9] : bk ? [s * 17, -9, -18] : [s * 9, -21, 12];
      K.chain([V(0, 0, 0), V(...el), V(...ha)], 5.6 * k, 2.7 * k, sc, a); for (let i = 0; i < 9; i++) { const u = i / 8, p = [0, 1, 2].map(c => u < 0.5 ? el[c] * u * 2 : el[c] + (ha[c] - el[c]) * (u - 0.5) * 2), R = 5.6 - u * 2.6; [-0.8, 0.1, 1].forEach((t, j) => shard(6.4 - u * 2, V(p[0] + s * Math.cos(t) * R * 0.55, p[1] + Math.sin(t) * R + 1, p[2] + (j - 1) * 2 + 1.6), V(p[0] + s * (Math.cos(t) * R + 3.4), p[1] + Math.sin(t) * R + (hi ? -3 : 3.4), p[2] + (j - 1) * 3 - 3), (i + j) % 3 ? pl : bl, a)); }
      [-1, 0, 1].forEach(i => cone(1.3, V(ha[0] + i * 2.2, ha[1] + 0.6, ha[2]), V(ha[0] + i * 3.2, ha[1] - (hi ? -5 : 1), ha[2] + 6), dk, a));
      const P = hi ? [[13, 20, 4], [24, 32, -2], [28, 46, 4], [20, 58, 14], [8, 62, 24]] : bk ? [[14, -8, -12], [26, -6, -24], [32, 2, -36], [28, 10, -46], [18, 14, -52]] : [[8, -10, 5], [20, -4, 2], [31, -6, 8], [38, -13, 19], [38, -19, 32]], pts = P.map(p => V(s * p[0], p[1], p[2]));
      K.chain(pts, 1.5 * k, 1 * k, hi || bk ? pu : dk, a); for (let i = 0; i < 13; i++) { const u = i / 12 * 3.99, j = Math.floor(u), w = u - j, p = [0, 1, 2].map(c => P[j][c] + (P[j + 1][c] - P[j][c]) * w), t = i % 2 ? 1 : -1; const o = cone(2.9 + i * 0.12, V(s * p[0], p[1], p[2]), V(s * (p[0] + 3), p[1] + t * 5.2, p[2] + 4), bl, a, 4); void o; }
      return a; });
    anims.push(t => { b.position.y = 0.5 * k * Math.sin(t * 1.3 + ph); hd.rotation.x = 0.06 * Math.sin(t * 1.1 + ph); tl.rotation.y = 0.07 * Math.sin(t * 0.9 + ph); arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.03 * Math.sin(t * 1.3 + i + ph); }); });
    K.beast(); return { top: 46 * k, ls: 8 };
  });

  /* ══ 극 영원한 어둠 ══ */
  window.JamMD.raid(function dtExB3(K, n) {
    if (!/^(영원한 어둠(:흑동|:흑서)?|푸른 영혼 덩어리(:가운데|:양옆|:원|:고리)?|죽음을 부르는 손|죽음으로 이끄는 손|거대한 어둠의 팔)$/.test(n)) return 0;
    const { T, add, anims, ph, r } = K; let k; const f = n.split(':')[1] || '';
    // 굵기가 바뀌는 팔 · 손가락: pts 를 잇는 둥근 관 하나(끝은 공으로 막음) — rad = 점마다 굵기
    const tube = (kt, pts, rad, m, par, q) => { const cv = new T.CatmullRomCurve3(pts.map(x => new T.Vector3(...x))), n = (pts.length - 1) * 3, geo = new T.TubeGeometry(cv, n, 1, q || 9, false), at = geo.attributes.position, c = new T.Vector3(); for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, c); const u = i / n * (rad.length - 1), a = Math.min(rad.length - 2, Math.floor(u)), R = (rad[a] + (rad[a + 1] - rad[a]) * (u - a)) * k; for (let j = 0; j <= (q || 9); j++) { const o = i * ((q || 9) + 1) + j; at.setXYZ(o, c.x + (at.getX(o) - c.x) * R, c.y + (at.getY(o) - c.y) * R, c.z + (at.getZ(o) - c.z) * R); } } geo.computeVertexNormals(); const e = pts[pts.length - 1], b = new T.Mesh(new T.SphereGeometry(rad[rad.length - 1] * k, 9, 7), m); b.position.set(...e); b.castShadow = true; par.add(b); return add(geo, m, 0, 0, 0, par); };
    // 손 하나: 손목 위로 뻗은 손(두툼한 손바닥 · 마디진 손가락 넷과 엄지 · 앞으로 굽은 손톱). q 크기, m 재질, t 손톱 · 마디 재질, cv 굽힘
    const hand = (kt, m, t, q, cv, par) => { const { V, ball } = kt, g = grp(K, 0, 0, 0, par), v = (x, y, z) => V(x * q, y * q, z * q);
      tube(kt, [v(0, -0.6, 0), v(0, 1.4, 0.1), v(0, 3.2, 0.2)], [1.6 * q, 2.3 * q, 2 * q], m, g, 10).scale.z = 0.72;
      [[-1.95, 0.95], [-0.68, 1.15], [0.62, 1.1], [1.85, 0.88]].forEach(([x, l]) => { const y0 = 3.4 - Math.abs(x) * 0.3, o = x * 0.3; tube(kt, [v(x * 0.9, y0 - 0.6, 0.1), v(x + o, y0 + 2 * l, 0.1 + cv * 0.5), v(x + o * 1.5, y0 + 3.7 * l, 0.7 + cv * 2), v(x + o * 1.4, y0 + 4.5 * l, 1.8 + cv * 3.4)], [0.82 * q, 0.74 * q, 0.66 * q, 0.46 * q], m, g, 7); ball(0.84 * q, m, (x + o) * q, (y0 + 2 * l) * q, (0.1 + cv * 0.5) * q, g); kt.cone(0.5 * q, v(x + o * 1.4, y0 + 4.4 * l, 1.7 + cv * 3.3), v(x + o * 1.2, y0 + 4.4 * l, 3.6 + cv * 4.6), t, g, 6); });
      tube(kt, [v(1.5, 0.6, 0.2), v(3.5, 2, 0.9 + cv * 0.6), v(4.1, 3.8, 1.8 + cv * 1.4)], [0.95 * q, 0.8 * q, 0.5 * q], m, g, 7); kt.cone(0.5 * q, v(4.1, 3.7, 1.7 + cv * 1.4), v(3.8, 5, 3.4 + cv * 2), t, g, 6); return g; };

    /* ── 푸른 영혼 덩어리: 푸른 불꽃 구슬. 모양이 붙으면 곧 터질 자리를 작은 판으로 띄움(가운데 직선 · 양옆 직선 · 보스 둘레 원 · 고리) */
    if (/^푸른 영혼/.test(n)) { k = r / 8; const kt = kit(K, k), { V, ball, box, soft, gl, lit, cone } = kt, g = grp(K, 0, 0, 0), y = f ? 13 : 8;
      const b = lit(0x3a9af0, 0.85), w = lit(0xb8e8ff, 0.95), h = gl(0x58b8ff, 0.35), core = grp(K, 0, y * k, 0, g);
      if (!f) { ball(4.2, b, 0, 0, 0, core); ball(5.4, h, 0, 0, 0, core); for (let i = 0; i < 7; i++) { const a = i * 0.9; cone(1.2, V(Math.sin(a) * 3.2, 1, Math.cos(a) * 3.2), V(Math.sin(a) * 4.6, 6.5 + i % 3, Math.cos(a) * 4.6), i % 2 ? w : h, core, 5); } }
      else { const dk = soft(0x18284a, { roughness: 0.5 }), rim = lit(0x8ad8ff, 0.9), fr = new T.Mesh(new T.TorusGeometry(7.6 * k, 0.55 * k, 8, 40), rim); core.add(fr); core.rotation.x = -0.55;
        const pl = new T.Mesh(new T.CylinderGeometry(7.3 * k, 7.3 * k, 0.5 * k, 36), dk); pl.rotation.x = Math.PI / 2; core.add(pl);
        if (f === '가운데') box(4.4, 13.2, 0.7, b, 0, 0, 0.3, core);
        else if (f === '양옆') kt.two(s => box(3.4, 10.4, 0.7, b, s * 4.4, 0, 0.3, core));
        else if (f === '원') { const c = new T.Mesh(new T.CylinderGeometry(5 * k, 5 * k, 0.7 * k, 30), b); c.rotation.x = Math.PI / 2; c.position.z = 0.3 * k; core.add(c); }
        else { const c = new T.Mesh(new T.RingGeometry(3 * k, 7 * k, 36), b); c.position.z = 0.6 * k; core.add(c); } }
      anims.push(t => { core.position.y = (y + 0.7 * Math.sin(t * 1.8 + ph)) * k; if (!f) core.rotation.y = t * 0.8; }); return { top: (y + 9) * k, ls: 0.01 }; }

    /* ── 죽음을 부르는 손 · 죽음으로 이끄는 손: 늪에서 솟은 푸른 보랏빛 팔 */
    if (/손$/.test(n)) { const big = /이끄는/.test(n); k = r / (big ? 10 : 8); const kt = kit(K, k); kt.kk = k; const g = grp(K, 0, 0, 0), m = kt.soft(big ? 0x3c3a78 : 0x5a62c8, { emissive: big ? 0x201850 : 0x2830a0, emissiveIntensity: 0.45 }), t = kt.soft(big ? 0x9a90d0 : 0xb0b8f8), a = grp(K, 0, 0, 0, g);
      const mud = K.noSh(add(new T.CircleGeometry(7 * k, 30), new T.MeshBasicMaterial({ color: 0x2a1048, transparent: true, opacity: 0.7, depthWrite: false }), 0, 0.3, 0, g)); mud.rotation.x = -Math.PI / 2;
      tube(kt, [kt.V(0, -1, -2.6), kt.V(0.6, 4, -2.8), kt.V(0.4, 8.4, -1.4), kt.V(0, 11.6, 0)], [3.2, 2.6, 2.3, 1.7], m, a, 11); [[-1.5, 0.6], [1.6, 0.3], [0, -1.2]].forEach(([x, z]) => tube(kt, [kt.V(x * 1.4, 1, -2.6 + z * 3), kt.V(x * 1.3, 5, -2.4 + z * 2.4), kt.V(x * 0.7, 9.4, -0.9 + z * 1.6)], [0.3, 0.55, 0.2], t, a, 5)); const h = hand(kt, m, t, 1.2, 0.6, a); h.position.y = 11.6 * k;
      if (big) [3.4, 6, 8.6].forEach((y, i) => { const o = new T.Mesh(new T.TorusGeometry((2.85 - i * 0.2) * k, 0.36 * k, 6, 18), t); o.rotation.x = Math.PI / 2 - 0.1 * i; o.position.set(0.5 * k, y * k, (-2.8 + i * 0.6) * k); a.add(o); });
      anims.push(q => { a.rotation.x = 0.1 * Math.sin(q * 1.6 + ph); a.rotation.z = 0.08 * Math.sin(q * 1.1 + ph); }); return { top: 21 * k, ls: 8 }; }

    /* ── 거대한 어둠의 팔: 벽 너머에서 앞(+z)으로 길게 뻗은 시커먼 팔 */
    if (/팔$/.test(n)) { k = r / 10; const kt = kit(K, k); kt.kk = k; const g = grp(K, 0, 9 * k, 0), m = kt.soft(0x2c2448, { emissive: 0x3a1070, emissiveIntensity: 0.4 }), t = kt.lit(0x9a60f0, 0.8);
      tube(kt, [kt.V(0, 5, -16), kt.V(1.6, 3.4, -9), kt.V(0, 0.6, -2), kt.V(0, 0, 4)], [4.8, 4, 3.4, 2.4], m, g, 12); const h = hand(kt, m, t, 1.5, 0.5, g); h.position.set(0, 0, 3 * k); h.rotation.x = Math.PI / 2 - 0.15;
      [[-12, 0.9, 4.4, 4.6], [-7, 1.4, 2.7, 4], [-2, 0.1, 0.6, 3.6]].forEach(([z, x, y, R]) => { const o = new T.Mesh(new T.TorusGeometry(R * k, 0.4 * k, 6, 20), t); o.position.set(x * k, y * k, z * k); g.add(o); });
      anims.push(q => { g.position.z = 0.9 * k * Math.sin(q * 1.5 + ph); }); return { top: 22 * k, ls: 8 }; }

    /* ── 영원한 어둠: 팔짱을 낀 푸른 거인 · 소용돌이 무늬의 거대한 어깨 · 가슴 앞의 큰 청록 고리와 머리 뒤 눈금 고리 · 흐트러진 네모 조각으로 가려진 눈. 형태 = 양쪽에 떠오른 두 손 가운데 검은 손이 있는 쪽(흑동 = 동 · 흑서 = 서), 나머지는 흰 손 */
    k = r / 26; const kt = kit(K, k); kt.kk = k; const { V, ball, box, soft, gl, lit, cyl, cone, quill, two } = kt;
    const sk = soft(0x5a62b8, { emissive: 0x181c60, emissiveIntensity: 0.3 }), dp = soft(0x2c3488, { emissive: 0x10145a, emissiveIntensity: 0.35 }), hl = soft(0x7880d8), br = soft(0x3a2c2c, { roughness: 0.4, metalness: 0.3 }), gd = soft(0x4a3a2c, { metalness: 0.6, roughness: 0.35 }), cy = lit(0x58f0f0, 0.95), pal = lit(0xc8fff8, 0.95);
    const b = grp(K, 0, 0, 0);
    K.chain([V(0, 2, -3), V(0, 12, -1.5), V(0, 21, -1)], 7.5 * k, 8.6 * k, dp, b); ball(8.6, sk, 0, 24, 0.4, b, [1.25, 0.85, 0.8]); two(s => ball(4.6, sk, s * 4.4, 23.4, 4.2, b, [1.05, 0.75, 0.62]));
    for (let i = 0; i < 5; i++) K.chain([V(-5 + i * 2.5, 2, 4), V(-3.6 + i * 1.8, 9, 5.6), V(-4.4 + i * 2.2, 18, 5.4)], 0.9 * k, 0.55 * k, br, b);
    // 어깨: 겹겹이 말린 푸른 깃 덩어리
    two(s => { for (let j = 0; j < 7; j++) { const a = j / 6, h = quill(8 - a * 2, V(s * (8 + a * 3), 27 - a * 10, -3), V(s * (24 + 6 * Math.sin(a * 3)), 42 - a * 24, -8 - a * 3), j % 2 ? dp : sk, b); h.scale.z *= 2.4; }
      K.chain([V(s * 9, 30, -2), V(s * 18, 38, -4), V(s * 26, 38, -5), V(s * 29, 32, -3), V(s * 25, 29, -1)], 2.6 * k, 0.9 * k, hl, b); K.chain([V(s * 10, 24, -1), V(s * 19, 25, -2), V(s * 24, 19, 0), V(s * 20, 14, 2)], 3 * k, 1.1 * k, hl, b);
      K.chain([V(s * 10, 14, -4), V(s * 19, 12, -4), V(s * 22, 2, -2)], 5 * k, 3.6 * k, br, b); });
    // 팔짱
    two(s => K.chain([V(s * 10.5, 26, 1), V(s * 13.5, 19.5, 5), V(s * 2, 19 + s * 1.3, 10 + s * 0.6), V(-s * 6.5, 20.5 + s * 1.2, 9)], 3.2 * k, 2.1 * k, sk, b));
    // 머리
    const hd = grp(K, 0, 35.5 * k, 2.4 * k, b); cyl(2.2, 2, V(0, -5, -1), V(0, -1.5, -0.6), sk, hd); ball(3.2, sk, 0, 0.6, 0, hd, [0.86, 1.15, 0.95]); ball(3.5, br, 0, 1.6, -0.9, hd, [0.95, 1.05, 0.95]); two(s => K.chain([V(s * 2.4, 2, 0), V(s * 3.4, -2, -0.4), V(s * 3.6, -7, 0.6)], 1 * k, 0.5 * k, br, hd));
    const px = []; for (let i = 0; i < 9; i++) px.push(box(1.3 + (i % 3) * 0.5, 1 + (i % 2) * 0.7, 0.5, i % 3 ? cy : pal, (i * 1.37 % 6) - 3, 0.4 + (i * 0.83 % 2.4), 3.1 + (i % 4) * 0.25, hd));
    const ring = (R, w, m, x, y, z, par, arc) => { const o = new T.Mesh(new T.TorusGeometry(R * k, w * k, 10, 60, arc || Math.PI * 2), m); o.position.set(x * k, y * k, z * k); (par || b).add(o); return o; };
    const halo = grp(K, 0, 37.5 * k, -3 * k, b); ring(7.4, 0.35, gd, 0, 0, 0, halo); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, o = box(0.42, 1.7, 0.4, cy, Math.sin(a) * 6.1, Math.cos(a) * 6.1, 0, halo); o.rotation.z = -a; } for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cone(0.5, V(Math.sin(a) * 7.6, Math.cos(a) * 7.6, 0), V(Math.sin(a) * 11, Math.cos(a) * 11, 0), gd, halo, 4); }
    const big = grp(K, 0, 13.5 * k, 12.5 * k, b); ring(15.5, 1.05, gd, 0, 0, 0, big); ring(14.1, 0.55, cy, 0, 0, 0.3, big);
    // 두 손
    const hs = f ? two(s => { const bk = (f === '흑동') === (s > 0), m = bk ? soft(0x14101e, { emissive: 0x2a0850, emissiveIntensity: 0.6 }) : soft(0xf4f4ff, { emissive: 0xa0b0ff, emissiveIntensity: 0.5 }), t = bk ? lit(0x9040e0, 0.9) : lit(0xffffff, 0.95), g = grp(K, s * 34 * k, 12 * k, 8 * k, b); hand(kt, m, t, 1.75, 0.35, g); ball(8.5, gl(bk ? 0x7030c0 : 0xffffff, 0.2), 0, 7, 0, g); return g; }) : [];
    anims.push(t => { b.position.y = 0.6 * k * Math.sin(t * 1.1 + ph); halo.rotation.z = t * 0.25; big.rotation.z = -t * 0.12; px.forEach((o, i) => { o.visible = Math.sin(t * 5 + i * 1.9) > -0.6; }); hs.forEach((h, i) => { h.position.y = (12 + Math.sin(t * 1.6 + i)) * k; }); });
    return { top: 44 * k, ls: 8 };
  });
})();
