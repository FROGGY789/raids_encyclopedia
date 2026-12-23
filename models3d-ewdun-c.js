/* models3d-ewdun-c.js — 효월 4인 던전 3차 보스 모형 (트로이아 궁정 · 라피스 마날리스 · 함 섬 · 달의 지하계곡)
 * models3d-raid.js 와 같은 방법: JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };

  window.JamMD.raid(function ewdunC(K, n) {
    if (!/^(몽마|베아트리체|스카르밀리오네|스카르밀리오네의 하인|알비온|갈라테아 마그나|카냐초|링기바크|아르카스|옥토매머드|옥토매머드 촉수|다크 엘프|어둠의 지팡이|담시안 개미귀신|두란테|돌기둥|마력 구체|얼음 수정|크리스탈|수마의 쐐기|보이드의 문)$/.test(n)) return 0;
    const { T, g, add, S, glowM, eyeM, anims, ph, r } = K, V = (x, y, z) => [x * k, y * k, z * k];
    const cyl = (r0, r1, a, b, m, par) => stick(K, new T.CylinderGeometry(r1 * k, r0 * k, D(a, b), 9), m, a, b, par);
    const cone = (q, a, b, m, par) => stick(K, new T.ConeGeometry(q * k, D(a, b), 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q * k, 18, 13), m, x * k, y * k, z * k, par); if (s) o.scale.set(...s); return o; };
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const soft = (c, o) => S(c, Object.assign({ flatShading: false, roughness: 0.65 }, o || {}));
    const two = f => [-1, 1].map(f);
    let k = Math.min(r, 20) / 14;

    /* ── 몽마: 떠 있는 뿔 달린 큰 얼굴 · 벌린 입 · 촉수 */
    if (n === '몽마') { k = Math.max(r, 8) / 14 * 1.35; const m = soft(0xc8a8b4), d = soft(0x7a4a86), dk = eyeM(0x240a18), b = grp(K, 0, 9 * k, 0);
      ball(6, m, 0, 0, 0, b, [1, 1.08, 0.92]); ball(3.4, m, 0, -4.6, 2.2, b, [1, 0.6, 0.8]); // 턱
      ball(3, dk, 0, -2.6, 4, b, [1, 0.72, 0.6]);
      const th = S(0xf4ead8); for (let i = 0; i < 5; i++) { cone(0.4, V(i * 1.05 - 2.1, -0.7, 5.6), V(i * 1.05 - 2.1, -2, 5.8), th, b); cone(0.4, V(i * 1.05 - 2.1, -4.4, 5.2), V(i * 1.05 - 2.1, -3.2, 5.5), th, b); }
      two(sx => { ball(1.1, eyeM(0xff4a3a), sx * 2.3, 1.7, 4.6, b, [1.2, 0.55, 0.6]); cone(1, V(sx * 1.6, 5, 1), V(sx * 2.4, 11, 0.4), m, b); cone(1.2, V(sx * 4, 3.4, 0), V(sx * 8, 8.4, 0), m, b);
        K.chain([V(sx * 5, -1, 0), V(sx * 8.6, -2, 0.6), V(sx * 10.6, 1, 1.6), V(sx * 13, 0.4, 2.6)], 0.95 * k, 0.25 * k, d, b); });
      ball(1, soft(0xb88a98), 0, 0.4, 5.6, b); K.noSh(ball(7.6, glowM(0xd060ff, 0.09), 0, 0, 0, b));
      anims.push(t => { b.position.y = (9 + Math.sin(t * 1.6 + ph) * 0.7) * k; b.rotation.z = 0.05 * Math.sin(t * 1.1 + ph); }); K.beast(); return { top: 22 * k, ls: 4 }; }

    // 사람 꼴: 다리 · 몸통 · 팔 · 머리 (o: m 옷 · sk 살 · ar 팔 · lean 앞으로 숙임 · wide 어깨)
    const man = o => { const w = o.wide || 1, sk = o.sk || o.m, b = grp(K, 0, 0, 0); two(sx => { cyl(1, 0.85, V(sx * 1.2, 9, 0), V(sx * 1.7, 4.8, 0.7), o.leg || o.m, b); cyl(0.85, 0.6, V(sx * 1.7, 4.8, 0.7), V(sx * 1.8, 0.8, 0), o.leg || o.m, b); ball(0.95, o.leg || o.m, sx * 1.8, 0.6, 0.6, b, [0.9, 0.6, 1.5]); });
      const u = grp(K, 0, 9 * k, 0, b); u.rotation.x = o.lean || 0; stick(K, new T.CylinderGeometry(2.4 * w * k, 1.5 * k, 6.4 * k, 12), o.m, V(0, 0, 0), V(0, 6.4, 0), u).scale.z = 0.72;
      const hands = two(sx => { const s = V(sx * 2.7 * w, 5.8, 0), e = V(sx * (3.6 * w + 0.4), 2.6, 0.8), h = V(sx * (3.7 * w + 0.3), -0.6, 2.2); ball(1.1 * w, o.pad || o.ar || o.m, sx * 2.7 * w, 5.9, 0, u); cyl(0.85, 0.7, s, e, o.ar || sk, u); cyl(0.7, 0.5, e, h, o.ar || sk, u); ball(0.75, sk, h[0] / k, h[1] / k, h[2] / k, u); return h; });
      cyl(0.6, 0.6, V(0, 6.2, 0), V(0, 7.6, 0.1), sk, u); const hd = grp(K, 0, 8.6 * k, 0.2 * k, u); ball(1.45, sk, 0, 0, 0, hd, [0.9, 1.08, 0.95]); two(sx => ball(0.24, eyeM(o.eye || 0x2a2a3a), sx * 0.5, 0.15, 1.25, hd));
      anims.push(t => { u.rotation.z = 0.025 * Math.sin(t * 1.3 + ph); hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); }); return { b, u, hd, hands }; };

    /* ── 베아트리체: 보랏빛 마른 몸 · 초승달 머리 장식 · 긴 창 · 뒤로 끌리는 꼬리와 치맛자락 */
    if (n === '베아트리체') { k *= 1.75; const m = soft(0x5a4a86), lt = soft(0x9a88c4), cl = soft(0x4a2466, { side: T.DoubleSide }), H = man({ m, sk: lt, ar: m, eye: 0xff70ff, lean: 0.12 });
      const cr = add(new T.TorusGeometry(2.5 * k, 0.5 * k, 8, 24, Math.PI * 1.25), lt, 0, 0.9 * k, -0.3 * k, H.hd); cr.rotation.z = -Math.PI * 0.125; two(sx => cone(0.5, V(sx * 2.2, 1.8, -0.3), V(sx * 3.4, 4.8, -0.5), lt, H.hd));
      for (let i = 0; i < 6; i++) { const a = (i / 6 + 1 / 12) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); const p = cone(1.2, V(x * 4.6, 1.2, z * 4 - 0.8), V(x * 1.2, 9.4, z), cl, H.b); p.scale.z = 0.35; }
      K.chain([V(0, 8.4, -1), V(1, 6.4, -4), V(4, 6, -6), V(7, 8, -6.5), V(9, 7.2, -6)], 0.6 * k, 0.2 * k, lt, H.b);
      const h = H.hands[1], st = grp(K, h[0], h[1], h[2], H.u); st.rotation.z = -0.5; cyl(0.25, 0.25, V(0, -7, 0), V(0, 10, 0), soft(0x2a2236), st); cone(0.8, V(0, 10, 0), V(0, 13, 0), S(0xe0782a, { metalness: 0.4 }), st); K.noSh(ball(0.8, glowM(0xff8a3a, 0.8), 0, -7.4, 0, st));
      K.beast(); return { top: 23 * k, ls: 6 }; }

    /* ── 스카르밀리오네: 웅크린 거구 · 주황 두건 천 · 어깨에서 휘어 오른 큰 뿔 둘 · 굵은 비늘 꼬리 */
    if (n === '스카르밀리오네') { k *= 1.65; const m = soft(0x3a2a34), sk = soft(0x5a4058), hn = soft(0x8a7a70), cl = soft(0xd0782a, { side: T.DoubleSide, roughness: 0.8 }), b = grp(K, 0, 0, 0);
      ball(4.4, m, 0, 6.6, -1.6, b, [1.15, 0.9, 1.1]); ball(3.4, sk, 0, 7.4, 1, b, [1.2, 0.85, 0.8]);
      two(sx => { cyl(1.7, 1.2, V(sx * 3, 5.4, -2), V(sx * 5.6, 4.6, 0.6), m, b); cyl(1.2, 0.8, V(sx * 5.6, 4.6, 0.6), V(sx * 5, 0.8, -0.6), m, b); ball(1.2, m, sx * 5, 0.7, 0.2, b, [0.9, 0.5, 1.6]);
        cyl(1.3, 0.9, V(sx * 4, 8.8, 0.4), V(sx * 6.4, 5, 3), sk, b); cyl(0.9, 0.6, V(sx * 6.4, 5, 3), V(sx * 5.4, 1, 5.4), sk, b); ball(0.9, sk, sx * 5.4, 0.8, 5.8, b); [-0.6, 0, 0.6].forEach(d => cone(0.28, V(sx * 5.4 + d, 0.8, 6.2), V(sx * 5.4 + d * 1.6, 0.2, 7.8), hn, b));
        K.chain([V(sx * 3.4, 9.4, -1), V(sx * 8, 8.4, -1.4), V(sx * 11.4, 11, -1), V(sx * 11.2, 15.6, 0), V(sx * 9.2, 18.6, 0.8)], 1.7 * k, 0.55 * k, hn, b);
        K.chain([V(sx * 2.4, 5, -4), V(sx * 7, 2.4, -6), V(sx * 12, 2.2, -6), V(sx * 16, 3.6, -4)], 1.9 * k, 0.8 * k, m, b); for (let i = 0; i < 6; i++) cone(0.5, V(sx * (6.4 + i * 1.7), 3.6, -6), V(sx * (6.8 + i * 1.7), 6, -7.2), hn, b); });
      const hd = grp(K, 0, 10.4 * k, 2.8 * k, b); ball(1.7, sk, 0, -0.4, 0.6, hd, [0.9, 1.2, 0.95]); two(sx => K.noSh(ball(0.42, eyeM(0xffffff), sx * 0.65, 0, 2.05, hd)));
      const hood = add(new T.SphereGeometry(3.2 * k, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), cl, 0, 0.3 * k, -0.5 * k, hd); hood.scale.set(1.45, 0.95, 1.25); two(sx => { const f = add(new T.SphereGeometry(2 * k, 12, 8), cl, sx * 3.7 * k, 0.4 * k, -0.4 * k, hd); f.scale.set(1.3, 0.35, 1.2); f.rotation.z = -sx * 0.3; cyl(0.2, 0.2, V(sx * 1.3, -1, 1.8), V(sx * 1.2, -4.4, 2.4), soft(0x9a2a24), hd); });
      anims.push(t => { hd.rotation.x = 0.06 * Math.sin(t * 1.2 + ph); hd.rotation.y = 0.12 * Math.sin(t * 0.6 + ph); b.scale.y = 1 + 0.015 * Math.sin(t * 1.5 + ph); }); K.beast(); return { top: 20 * k, ls: 7 }; }
    if (n === '스카르밀리오네의 하인') { k = Math.max(r, 7) / 14 * 1.9; const m = soft(0x5a5a44), sk = soft(0x8a9a6a); const H = man({ m, sk, leg: m, lean: 0.45, eye: 0xd8ff60 }); H.hd.rotation.z = 0.35; box(2.6, 1.6, 1.2, m, 0, 0.6, 0, H.u); K.beast(); return { top: 19 * k, ls: 4 }; }

    /* ── 얼음 수정 · 수마의 쐐기 · 보이드의 문 (물체) */
    if (n === '얼음 수정' || n === '크리스탈' || n === '수마의 쐐기') { k = r / 10; const ic = n === '얼음 수정', kr = n === '크리스탈', c = S(ic ? 0x9ad8f4 : kr ? 0x9088e8 : 0x3a78b0, { roughness: 0.15, metalness: 0.2, emissive: ic ? 0x2a6a90 : kr ? 0x3a2a90 : 0x124a80, emissiveIntensity: 0.35 }); [[0, 0, 5, 22, 0, 0], [5, 2, 3.2, 14, 0.3, 0.1], [-5, 1, 3.4, 15, -0.32, 0], [1, 5, 3, 12, 0, 0.35], [-1, -5, 3, 13, 0, -0.3]].forEach(([x, z, w, h, rz, rx]) => { const q = add(new T.CylinderGeometry(w * 0.55 * k, w * k, h * k, 6), c, x * k, h * 0.45 * k, z * k); q.rotation.z = -rz; q.rotation.x = rx; const tp = add(new T.ConeGeometry(w * 0.55 * k, w * k, 6), c, 0, (h / 2 + w / 2) * k, 0, q); void tp; }); return { top: 26 * k, ls: 5 }; }
    if (n === '보이드의 문') { k = r / 6; const q = grp(K, 0, 12 * k, 0); K.noSh(add(new T.TorusGeometry(6 * k, 0.8 * k, 8, 28), glowM(0xb060ff, 0.85), 0, 0, 0, q)); const d = K.noSh(add(new T.CircleGeometry(5.6 * k, 24), new T.MeshBasicMaterial({ color: 0x1a0830, side: T.DoubleSide }), 0, 0, 0, q)); void d; anims.push(t => { q.rotation.y = 0.5 * Math.sin(t * 0.8 + ph); q.position.y = (12 + Math.sin(t * 1.7 + ph) * 0.6) * k; }); return { top: 21 * k, ls: 4 }; }

    /* ── 알비온: 흰 털 거대 원숭이 · 어두운 얼굴 · 땅을 짚은 굵은 팔 */
    if (n === '알비온') { k *= 1.6; const m = soft(0xe8ecf0, { roughness: 0.95 }), sh = soft(0xb8c4d0, { roughness: 0.95 }), fc = soft(0x4a4650), b = grp(K, 0, 0, 0);
      ball(5.4, m, 0, 9.4, -1.4, b, [1.15, 1, 0.95]); ball(4, sh, 0, 5.6, -2, b); ball(4.2, m, 0, 13.6, -1.6, b, [1, 0.8, 0.9]);
      const arms = two(sx => { const a = grp(K, sx * 5 * k, 12 * k, 0, b); ball(3, m, 0, 0, 0, a); cyl(2.2, 1.9, V(0, 0, 0), V(sx * 2.6, -5.4, 1.4), m, a); cyl(2.1, 2.7, V(sx * 2.6, -5.4, 1.4), V(sx * 2, -10, 3), m, a); ball(1.9, fc, sx * 2, -10.6, 3.6, a, [1, 0.7, 1.1]); for (let i = 0; i < 5; i++) cone(0.8, V(sx * (2 + Math.sin(i * 1.26) * 1.6), -8, 2.6 + Math.cos(i * 1.26) * 1.6), V(sx * (2.4 + Math.sin(i * 1.26) * 2.6), -10.6, 3 + Math.cos(i * 1.26) * 2.6), sh, a); return a; });
      two(sx => { cyl(1.9, 1.5, V(sx * 2.4, 5, -2), V(sx * 3.2, 1, -0.6), sh, b); ball(1.6, fc, sx * 3.2, 0.7, 0.2, b, [1, 0.5, 1.4]); });
      const hd = grp(K, 0, 12.4 * k, 3.6 * k, b); ball(2.6, fc, 0, 0, 0.6, hd, [0.95, 1.1, 0.8]); ball(1.5, eyeM(0x1a0c14), 0, -1.2, 2.3, hd, [1.1, 0.8, 0.5]); two(sx => { ball(0.36, eyeM(0x8a5aff), sx * 0.95, 0.9, 2.5, hd); cone(0.34, V(sx * 0.8, -2.2, 2.8), V(sx * 0.8, -0.9, 3), S(0xfff6e8), hd); cone(0.34, V(sx * 0.9, -0.3, 2.8), V(sx * 0.9, -1.6, 3), S(0xfff6e8), hd); });
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cone(1.1, V(Math.sin(a) * 2.5, Math.cos(a) * 2.6, 0.2), V(Math.sin(a) * 4.7, Math.cos(a) * 4.7, -0.4), i % 2 ? m : sh, hd); }
      anims.push(t => { arms.forEach((a, i) => { a.rotation.x = 0.06 * Math.sin(t * 1.4 + ph + i * 1.5); }); hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); }); K.beast(); return { top: 21 * k, ls: 7 }; }

    /* ── 갈라테아 마그나: 흰 머리 인형 · 검은 옷과 긴 양말 · 몸보다 큰 낫 */
    if (n === '갈라테아 마그나') { k *= 1.7; const wh = soft(0xf0ecf4), bk = soft(0x24202c), hr = soft(0xe4e0f0), H = man({ m: bk, sk: wh, ar: wh, leg: bk, eye: 0x8a3aff });
      const sk = add(new T.CylinderGeometry(1.6 * k, 3 * k, 2 * k, 14, 1, true), soft(0x18141e, { side: T.DoubleSide }), 0, 8.8 * k, 0, H.b); void sk;
      const cap = add(new T.SphereGeometry(1.75 * k, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hr, 0, 0.2 * k, -0.25 * k, H.hd); void cap; two(sx => K.chain([V(sx * 1.2, 0.4, -0.2), V(sx * 1.7, -2, 0), V(sx * 1.7, -5, 0.4)], 0.6 * k, 0.3 * k, hr, H.hd)); for (let i = 0; i < 5; i++) cone(0.2, V((i - 2) * 0.6, 1.5, 0), V((i - 2) * 0.9, 3.2 - Math.abs(i - 2) * 0.4, 0), bk, H.hd);
      const h = H.hands[1], sc = grp(K, h[0], h[1], h[2], H.u); sc.rotation.z = 1.15; cyl(0.3, 0.3, V(0, -9, 0), V(0, 9, 0), bk, sc);
      const bl = add(new T.TorusGeometry(5.6 * k, 0.75 * k, 6, 22, Math.PI * 0.62), S(0x4a4658, { metalness: 0.7, roughness: 0.3 }), -5.2 * k, 8 * k, 0, sc); bl.scale.z = 0.4; bl.rotation.z = 0.1;
      const au = K.noSh(add(new T.TorusGeometry(3.6 * k, 0.12 * k, 6, 36), glowM(0xa060ff, 0.7), 0, 0.5 * k, 0)); au.rotation.x = Math.PI / 2; anims.push(t => { sc.rotation.x = 0.06 * Math.sin(t * 1.2 + ph); au.scale.setScalar(1 + 0.12 * Math.sin(t * 2)); }); K.beast(); return { top: 21 * k, ls: 5 }; }

    /* ── 카냐초: 검푸른 거북 요마 · 가시 등딱지 · 금빛 긴 발톱 · 하얀 눈 */
    if (n === '카냐초') { k *= 1.6; const m = soft(0x26344e), sh = S(0x1c2438, { roughness: 0.5 }), rim = soft(0x3a5a92), gd = S(0xe0982a, { metalness: 0.55, roughness: 0.3 }), b = grp(K, 0, 0, 0);
      ball(5.6, m, 0, 8, 0, b, [1.05, 0.95, 0.95]); const shl = ball(6.6, sh, 0, 9.8, -2.4, b, [1.1, 0.95, 0.85]); void shl; const rg = add(new T.TorusGeometry(6.2 * k, 0.7 * k, 8, 30), rim, 0, 9.4 * k, -0.2 * k, b); rg.rotation.x = -0.12;
      for (let i = 0; i < 5; i++) for (let j = -1; j <= 1; j++) cone(0.75, V(j * 3.4, 15.2 - i * 1.3 - Math.abs(j) * 1.2, -3.2 - i * 1.1), V(j * 4.4, 18 - i * 1.6 - Math.abs(j) * 1.6, -5 - i * 1.6), sh, b);
      const arms = two(sx => { const a = grp(K, sx * 5.4 * k, 11 * k, 0.6 * k, b); ball(2.2, sh, 0, 0, 0, a); cyl(1.6, 1.3, V(0, 0, 0), V(sx * 4, -3, 1), m, a); cyl(1.3, 1.7, V(sx * 4, -3, 1), V(sx * 5, -6.6, 4), m, a); [-0.9, 0, 0.9].forEach(d => K.chain([V(sx * 5 + d, -6.8, 4.4), V(sx * 5.2 + d * 1.4, -7.6, 7), V(sx * 5 + d * 1.5, -9.6, 8.6)], 0.5 * k, 0.16 * k, gd, a)); return a; });
      two(sx => { cyl(2, 1.6, V(sx * 2.8, 5, -0.4), V(sx * 4, 1, 0.6), m, b); ball(1.8, m, sx * 4, 0.8, 1.2, b, [1, 0.55, 1.4]); [-0.7, 0, 0.7].forEach(d => cone(0.35, V(sx * 4 + d, 0.6, 2.8), V(sx * 4 + d * 1.4, 0.2, 4.4), gd, b)); });
      const hd = grp(K, 0, 10.6 * k, 4.8 * k, b); ball(2.7, m, 0, 0, 0, hd, [1.1, 1, 0.95]); two(sx => { K.noSh(ball(0.5, eyeM(0xffffff), sx * 1.05, 0.7, 2.2, hd)); cone(0.8, V(sx * 1.6, 1.6, 0), V(sx * 3.6, 4.4, -1), rim, hd); }); ball(1.8, eyeM(0x0c0a14), 0, -1, 1.7, hd, [1.1, 0.5, 0.5]); for (let i = 0; i < 6; i++) cone(0.2, V(i * 0.5 - 1.25, -0.4, 2.6), V(i * 0.5 - 1.25, -1.1, 2.7), S(0xf4ead0), hd);
      anims.push(t => { arms.forEach((a, i) => { a.rotation.x = -0.1 + 0.1 * Math.sin(t * 1.2 + ph + i * 2); }); hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); }); K.beast(); return { top: 19 * k, ls: 7 }; }

    /* ── 링기바크: 희고 분홍빛 도는 물고기 도마뱀 · 등지느러미 돛 · 긴 목 · 물고기 꼬리 */
    if (n === '링기바크') { k *= 1.55; const m = soft(0xdcd2d0, { roughness: 0.35 }), pk = soft(0xb05a68, { roughness: 0.4 }), fn = soft(0x6a4a34, { side: T.DoubleSide }), b = grp(K, 0, 0, 0);
      ball(4.2, m, 0, 6.2, -1, b, [0.95, 0.95, 1.75]); ball(3.4, m, 0, 4.6, 1.6, b, [0.95, 0.85, 1.3]); K.chain([V(0, 8, 4), V(0, 11, 7), V(0, 12.4, 10)], 2.6 * k, 1.9 * k, m, b);
      two(sx => { cyl(1.4, 0.8, V(sx * 3, 5.4, 3.6), V(sx * 4.6, 1, 4.6), pk, b); cyl(1.5, 0.8, V(sx * 3, 5.4, -5), V(sx * 4.4, 1, -4), pk, b); [4.6, -4].forEach(z => ball(1.2, pk, sx * 4.6, 0.6, z + 0.8, b, [1, 0.4, 1.4])); });
      for (let i = 0; i < 6; i++) { const p = cone(1.3, V(0, 9.4, 3.4 - i * 1.7), V(0, 14.4 - Math.abs(i - 2) * 1.1, 1.2 - i * 1.9), fn, b); p.scale.x = 0.25; }
      const tg = grp(K, 0, 6 * k, -7 * k, b); K.chain([V(0, 0, 0), V(0.6, -1.4, -4), V(0, -1.8, -8)], 2 * k, 0.7 * k, m, tg); two(sx => { const f = cone(1.2, V(0, -1.8, -7.6), V(sx * 3.4, -0.6, -12), fn, tg); f.scale.y = 1; });
      const hd = grp(K, 0, 12.8 * k, 10.6 * k, b); ball(2.4, m, 0, 0.5, 1.4, hd, [0.95, 0.75, 1.7]); const jw = grp(K, 0, -0.6 * k, 0, hd); ball(2, pk, 0, -0.5, 1.6, jw, [0.9, 0.45, 1.6]); two(sx => { ball(0.4, eyeM(0x1a1018), sx * 1.9, 1.1, 2, hd); for (let i = 0; i < 4; i++) cone(0.16, V(sx * 1.2, 0, 1.6 + i * 0.9), V(sx * 1.2, -0.9, 1.7 + i * 0.9), S(0xf8f4ea), hd); });
      anims.push(t => { jw.rotation.x = 0.12 + 0.12 * Math.sin(t * 1.2 + ph); tg.rotation.y = 0.2 * Math.sin(t * 0.9 + ph); hd.rotation.y = 0.1 * Math.sin(t * 0.6 + ph); }); K.beast(); return { top: 17 * k, ls: 7 }; }

    /* ── 아르카스: 두 발로 선 흰 곰 · 등과 다리에 보라 수정 · 줄무늬 */
    if (n === '아르카스') { k *= 1.6; const m = soft(0xece6d8, { roughness: 0.9 }), cr = S(0x7a5ae0, { roughness: 0.2, metalness: 0.25, emissive: 0x3a20a0, emissiveIntensity: 0.35 }), st = soft(0x8a90b8), b = grp(K, 0, 0, 0);
      ball(4.8, m, 0, 9.4, 0, b, [1, 1.3, 0.85]); ball(4, m, 0, 6, 0.4, b); [[-1, 13.4], [0, 11.6], [1, 9.8]].forEach(([, y]) => { const s = add(new T.TorusGeometry(4.3 * k, 0.24 * k, 6, 24), st, 0, y * k, 0, b); s.rotation.x = Math.PI / 2; s.scale.y = 0.86; });
      const arms = two(sx => { const a = grp(K, sx * 4.2 * k, 13.4 * k, 0.6 * k, b); ball(2.3, m, 0, 0, 0, a); cyl(1.9, 1.6, V(0, 0, 0), V(sx * 4.4, -1.6, 1.8), m, a); cyl(1.6, 1.8, V(sx * 4.4, -1.6, 1.8), V(sx * 7, -3.8, 4), m, a); ball(1.9, m, sx * 7.2, -4, 4.4, a); [-0.8, 0, 0.8].forEach(d => cone(0.3, V(sx * 7.2 + d, -4.4, 5.8), V(sx * 7.2 + d, -5.4, 7), S(0x3a3a4a), a)); [0.3, 0.6].forEach(f => cone(0.9, V(sx * 4.4 * f, 0.8, 0), V(sx * (4.4 * f + 1), 4, -1.6), cr, a)); return a; });
      two(sx => { cyl(2.3, 1.8, V(sx * 2.6, 5.4, 0), V(sx * 3.4, 1, 0.4), m, b); ball(1.9, m, sx * 3.4, 0.8, 1, b, [1, 0.5, 1.5]); for (let i = 0; i < 3; i++) cone(0.8, V(sx * 4, 5 - i * 1.4, -0.6), V(sx * 6.2, 3.6 - i * 1.4, -1.6), cr, b); });
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36; cone(1.2 - Math.abs(i - 4) * 0.08, V(Math.sin(a) * 3.4, 12 + Math.cos(a) * 2, -2.4), V(Math.sin(a) * 9, 13 + Math.cos(a) * 9 - 2, -5.4), cr, b); }
      const hd = grp(K, 0, 17 * k, 1.6 * k, b); ball(2.6, m, 0, 0, 0, hd); ball(1.5, m, 0, -0.7, 2.4, hd, [0.95, 0.8, 1.1]); ball(0.5, eyeM(0x1a1a22), 0, -0.2, 3.9, hd); ball(1, eyeM(0x4a1420), 0, -1.7, 2.7, hd, [1, 0.4, 0.9]); two(sx => { ball(0.9, m, sx * 1.9, 2.1, -0.4, hd); ball(0.32, eyeM(0x2a2a3a), sx * 0.95, 0.5, 2.3, hd); });
      anims.push(t => { arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.1 * Math.sin(t * 1.2 + ph); }); hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); }); K.beast(); return { top: 24 * k, ls: 7 }; }

    /* ── 옥토매머드: 물에서 솟은 가시 돋친 긴 머리 · 촉수 */
    if (n === '옥토매머드') { k *= 1.9; const m = soft(0x3a3450), am = S(0xa8703a, { roughness: 0.45 }), b = grp(K, 0, 0, 0);
      K.chain([V(0, 0, -1), V(0, 6, -0.6), V(0, 12, -1), V(0, 17, -2), V(0, 20.4, -2.6)], 5 * k, 0.9 * k, m, b);
      for (let y = 0; y < 6; y++) two(sx => { cone(0.9, V(sx * (3.6 - y * 0.42), 5 + y * 2.6, 0), V(sx * (6.8 - y * 0.6), 7.4 + y * 2.7, -0.6), am, b); cone(0.7, V(sx * (1.6 - y * 0.18), 5.4 + y * 2.5, 3.6 - y * 0.6), V(sx * (2 - y * 0.2), 7.6 + y * 2.6, 5.4 - y * 0.8), am, b); });
      two(sx => { K.noSh(ball(0.7, eyeM(0x5ae8ff), sx * 2.3, 6, 3.9, b, [1.2, 0.6, 0.6])); K.chain([V(sx * 4, 2, 0), V(sx * 8, 7, 1), V(sx * 12, 6, 2), V(sx * 14, 0.4, 3)], 1.3 * k, 0.6 * k, m, b); }); ball(2.2, eyeM(0x120818), 0, 2.6, 3.8, b, [1.1, 0.7, 0.5]); for (let i = 0; i < 6; i++) cone(0.3, V(i * 0.8 - 2, 3.8, 4.8), V(i * 0.8 - 2, 2.4, 5), S(0xf0e4c8), b);
      K.noSh(ball(5.6, glowM(0x3ad0ff, 0.07), 0, 6, 0, b)); anims.push(t => { b.rotation.z = 0.03 * Math.sin(t * 0.9 + ph); b.position.y = 0.4 * k * Math.sin(t * 1.3 + ph); }); K.beast(); return { top: 23 * k, ls: 8 }; }
    if (n === '옥토매머드 촉수') { k = Math.max(r, 7) / 14 * 1.9; const m = soft(0x3a3450), am = S(0xb88040, { roughness: 0.45 }), b = grp(K, 0, 0, 0); K.chain([V(0, 0, -1), V(0, 6, -2.4), V(0, 11, -1), V(0, 13.4, 2.6), V(0, 11.6, 5.6)], 2 * k, 0.6 * k, m, b); for (let i = 0; i < 6; i++) cone(0.6, V(0, 3 + i * 1.8, -2.4 + i * 0.3), V(0, 4.4 + i * 1.9, -5 + i * 0.4), am, b);
      anims.push(t => { b.rotation.x = 0.07 * Math.sin(t * 1.4 + ph); b.rotation.z = 0.06 * Math.sin(t * 1.1 + ph * 2); }); K.beast(); return { top: 16 * k, ls: 5 }; }

    /* ── 다크 엘프: 잿빛 요마 · 흰 갈기 머리 · 보라 외뿔 · 긴 혀 · 땅에 닿는 팔 */
    if (n === '다크 엘프') { k *= 1.7; const m = soft(0x6a6e78), hr = soft(0xe8e6ec, { roughness: 0.85 }), gd = S(0xc89a3a, { metalness: 0.7, roughness: 0.3 }), b = grp(K, 0, 0, 0);
      const bo = stick(K, new T.CylinderGeometry(3.2 * k, 1.9 * k, 6.4 * k, 12), m, V(0, 6.4, -1), V(0, 12, 1), b); bo.scale.z = 0.8;
      two(sx => { cyl(1.4, 1, V(sx * 1.6, 7, -1), V(sx * 4, 4.6, 1.4), m, b); cyl(1, 0.7, V(sx * 4, 4.6, 1.4), V(sx * 3.4, 0.8, -0.6), m, b); ball(1.1, m, sx * 3.4, 0.6, 0.4, b, [0.9, 0.5, 1.7]);
        cyl(1.1, 0.8, V(sx * 3.2, 11.6, 1), V(sx * 6.4, 7.4, 2.4), m, b); cyl(0.8, 0.7, V(sx * 6.4, 7.4, 2.4), V(sx * 6.2, 2.8, 5), m, b); K.chain([V(sx * 6.4, 7.6, 1.8), V(sx * 8, 9.6, 0.6), V(sx * 8.4, 12, 0.4)], 0.6 * k, 0.15 * k, hr, b); ball(1.1, soft(0xc4c8d0), sx * 6.2, 2.2, 5.4, b); [-0.6, 0, 0.6].forEach(d => cone(0.25, V(sx * 6.2 + d, 2, 6), V(sx * 6.2 + d * 1.5, 0.3, 7), S(0x2a2030), b)); });
      const br = add(new T.TorusGeometry(1.2 * k, 0.5 * k, 8, 20), gd, -6.3 * k, 5 * k, 3.7 * k, b); br.rotation.x = Math.PI / 2 - 0.4; ball(0.9, S(0xe8dcc0), -6.2, 1.4, 6.8, b);
      const hd = grp(K, 0, 13.6 * k, 2.4 * k, b); ball(1.9, m, 0, 0, 0.6, hd, [0.95, 1.15, 0.9]); two(sx => ball(0.34, eyeM(0xffd84a), sx * 0.75, 0.3, 2.1, hd)); K.chain([V(0, -1.2, 2), V(0, -2.4, 3), V(0.2, -4, 3.2)], 0.42 * k, 0.2 * k, soft(0xc03a50), hd); K.noSh(cone(0.75, V(0, 1.6, 1.2), V(0, 6.6, 2.4), S(0xb040e0, { emissive: 0x7a20b0, emissiveIntensity: 0.6 }), hd)); const rg = add(new T.TorusGeometry(0.8 * k, 0.22 * k, 8, 16), gd, 0, 2 * k, 1.3 * k, hd); rg.rotation.x = Math.PI / 2;
      for (let i = 0; i < 15; i++) { const a = (i - 7) * 0.3; cone(0.85, V(Math.sin(a) * 1.6, 0.6 + Math.cos(a) * 1.3, -0.4), V(Math.sin(a) * 5.2, 0.4 + Math.cos(a) * 4.4 - (i % 2) * 0.8, -2.2), hr, hd); } K.chain([V(0, 0, -1.4), V(0, -4, -3.4), V(0, -8, -3)], 1.8 * k, 0.6 * k, hr, hd);
      anims.push(t => { hd.rotation.y = 0.14 * Math.sin(t * 0.8 + ph); hd.rotation.x = 0.06 * Math.sin(t * 1.4 + ph); }); K.beast(); return { top: 21 * k, ls: 6 }; }
    if (n === '어둠의 지팡이') { k = Math.max(r, 6) / 14 * 1.9; const m = soft(0x3a3048), gm = K.noSh(add(new T.OctahedronGeometry(1.6 * k, 0), new T.MeshStandardMaterial({ color: 0xb050ff, emissive: 0x9030e0, emissiveIntensity: 0.9 }), 0, 13 * k, 0)); cyl(0.7, 0.45, V(0, 0, 0), V(0, 11, 0), m); two(sx => K.chain([V(0, 10.4, 0), V(sx * 2.6, 12, 0), V(sx * 1.6, 15.4, 0)], 0.6 * k, 0.2 * k, m)); const h = K.noSh(ball(2.8, glowM(0xb060ff, 0.25), 0, 13, 0)); anims.push(t => { gm.rotation.y = t * 1.6; h.scale.setScalar(1 + 0.14 * Math.sin(t * 3 + ph)); }); return { top: 18 * k, ls: 4 }; }

    /* ── 담시안 개미귀신: 주황 등딱지 벌레 · 이빨이 둘러난 큰 입 · 낫 모양 앞턱 · 굽은 다리 */
    if (n === '담시안 개미귀신') { k *= 1.65; const m = S(0xc8742e, { roughness: 0.5 }), dk = S(0x3a3a5a, { roughness: 0.6 }), iv = S(0xe8dcc4, { roughness: 0.4 }), b = grp(K, 0, 0, 0);
      ball(6, m, 0, 6.6, -2.6, b, [1.15, 0.68, 1.1]); ball(4.6, dk, 0, 5.8, 1.4, b, [1.15, 0.8, 0.8]); const mo = ball(3.2, eyeM(0x4a1a1c), 0, 5.8, 4.2, b, [1.2, 0.72, 0.4]); void mo; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cone(0.36, V(Math.cos(a) * 3.6, 5.8 + Math.sin(a) * 2.2, 5), V(Math.cos(a) * 2.2, 5.8 + Math.sin(a) * 1.2, 5.8), iv, b); }
      two(sx => { ball(1.1, m, sx * 2.4, 10, 1.4, b); K.chain([V(sx * 4, 4.6, 3.6), V(sx * 5.8, 3.6, 7), V(sx * 4, 1.8, 10), V(sx * 1.6, 1, 11)], 1.1 * k, 0.25 * k, iv, b); [[3, 0], [-1, 1], [-5, 2]].forEach(([z, i]) => { const kn = V(sx * (10 - i * 0.6), 9 - i * 0.4, z + (i - 1) * -1.6), ft = V(sx * (12.6 - i * 0.8), 0.2, z + (i - 1) * -3.4); cyl(1.1, 1, V(sx * 4.6, 6, z - 1), kn, m, b); cyl(1, 0.3, kn, ft, i % 2 ? m : dk, b); ball(1.15, m, kn[0] / k, kn[1] / k, kn[2] / k, b); }); });
      anims.push(t => { b.position.y = 0.3 * k * Math.sin(t * 2 + ph); b.rotation.y = 0.05 * Math.sin(t * 0.9 + ph); }); K.beast(); return { top: 13 * k, ls: 7 }; }

    /* ── 두란테: 금발 기사 · 어두운 갑옷과 망토 · 큰 검 · 보랏빛 수정 날개 */
    if (n === '두란테') { k *= 1.75; const m = S(0x3a3040, { metalness: 0.4, roughness: 0.45 }), lt = S(0x8a7a5a, { metalness: 0.5, roughness: 0.35 }), sk = soft(0xe0b898), hr = soft(0xd8a850), cr = S(0xa868e0, { emissive: 0x6a2ab0, emissiveIntensity: 0.45, roughness: 0.25 }), H = man({ m, sk, ar: m, pad: lt, leg: soft(0x5a5048), wide: 1.12 });
      add(new T.SphereGeometry(1.6 * k, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), hr, 0, 0.25 * k, -0.2 * k, H.hd); const cp = add(new T.PlaneGeometry(5.4 * k, 11 * k), soft(0x2a2228, { side: T.DoubleSide }), 0, 1.2 * k, -2 * k, H.u); cp.rotation.x = 0.12;
      const h = H.hands[1], sw = grp(K, h[0], h[1], h[2], H.u); sw.rotation.set(0.9, 0, -0.3); box(0.5, 2.6, 0.5, lt, 0, -0.6, 0, sw); box(3, 0.6, 0.8, lt, 0, 0.9, 0, sw); box(1.5, 11, 0.35, S(0xc8ccd8, { metalness: 0.8, roughness: 0.2 }), 0, 6.8, 0, sw); cone(0.75, V(0, 12.3, 0), V(0, 14.2, 0), S(0xc8ccd8, { metalness: 0.8, roughness: 0.2 }), sw);
      const w = two(sx => { const a = grp(K, sx * 1.6 * k, 5.4 * k, -2 * k, H.u); K.chain([V(0, 0, 0), V(sx * 4, 4.4, -0.6), V(sx * 9, 5, -1.4)], 0.8 * k, 0.4 * k, m, a); ball(1, cr, sx * 4, 3.8, 0, a); for (let i = 0; i < 6; i++) { const q = cone(0.95, V(sx * (2.4 + i * 1.3), 3.6 + i * 0.2, -0.8), V(sx * (4.6 + i * 1.9), -3.4 + i * 1.3, -1.6), cr, a); q.scale.z = 0.4; } return a; });
      anims.push(t => { w.forEach((a, i) => { a.rotation.y = (i ? -1 : 1) * (0.12 + 0.1 * Math.sin(t * 1.4 + ph)); }); cp.rotation.x = 0.12 + 0.05 * Math.sin(t * 1.3 + ph); }); K.beast(); return { top: 21 * k, ls: 6 }; }
    /* ── 돌기둥: 층층이 쌓인 바위 기둥 */
    if (n === '돌기둥') { k = r / 10; const m = soft(0x8e8678), d = soft(0x6e675c); box(9, 2, 9, d, 0, 1, 0); [[3.6, 3.3, 5.4], [3.3, 3.5, 11], [3.5, 3, 16.6]].forEach(([a, b, y], i) => { cyl(a, b, V(0, y - 3.2, 0), V(0, y + 2.2, 0), i % 2 ? d : m); }); box(8, 1.8, 8, d, 0, 19.8, 0); return { top: 23 * k, ls: 4 }; }
    /* ── 마력 구체: 보랏빛 어둠 구슬 · 도는 고리 */
    if (n === '마력 구체') { k = r / 6; const c = K.noSh(ball(3.4, S(0x3a1a60, { emissive: 0x6a20c0, emissiveIntensity: 0.8, roughness: 0.2 }), 0, 6.5, 0)), h = K.noSh(ball(5, glowM(0xa050ff, 0.22), 0, 6.5, 0)), q = K.noSh(add(new T.TorusGeometry(5 * k, 0.3 * k, 6, 28), glowM(0xc890ff, 0.7), 0, 6.5 * k, 0)); q.rotation.x = 1.2; anims.push(t => { q.rotation.z = t * 1.4 + ph; h.scale.setScalar(1 + 0.12 * Math.sin(t * 3 + ph)); c.rotation.y = t; }); return { top: 14 * k, ls: 4 }; }
    void g; return 0;
  });
})();
