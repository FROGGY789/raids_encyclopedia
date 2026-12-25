/* models3d-raid.js — 레이드 보스 · 쫄 모형 (신생: 대미궁 바하무트 해후 · 침공 · 진성 + 절 바하무트)
 * models3d.js 의 JamMD.raid(f) 로 등록 → JamMD.build 가 다른 이름보다 먼저 검사.
 * f(K, 이름) → { top, ls } 또는 0.  K = models3d.js kit() 의 도구 상자 (T · g · add · S · glowM · ghostM · lit · eyeM · wing · chain · bob · beast · alias …)
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
  // 두 점 사이에 놓는 막대 · 뿔 (원뿔은 b 쪽이 끝)
  function stick(K, geo, m, a, b, par) { const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || K.g).add(me); return me; }
  const cyl = (K, r0, r1, a, b, m, par) => stick(K, new K.T.CylinderGeometry(r1, r0, D(a, b), 9), m, a, b, par);
  const cone = (K, r, a, b, m, par) => stick(K, new K.T.ConeGeometry(r, D(a, b), 7), m, a, b, par);
  const grp = (K, x, y, z, par) => { const q = new K.T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || K.g).add(q); return q; };
  const ring = (K, R, t, m, x, y, z, par, rx) => { const o = K.add(new K.T.TorusGeometry(R, t, 8, 36), m, x, y, z, par); o.rotation.x = rx == null ? Math.PI / 2 : rx; o.castShadow = false; return o; };
  const flick = (K, list, sp, base, amp) => K.anims.push(t => list.forEach((o, i) => { const s = base + amp * Math.sin(t * sp + K.ph * 3 + i * 1.7); o.scale.setScalar(s); }));
  const sc = (k, a) => a.map(v => v * k);
  const MINR = 12; // 폭탄 · 폭뢰 · 지뢰 · 구슬 모형의 최소 크기(r) — r 8 이하는 말 옆에서 점처럼 보였음

  // ───────── 서양 용 (트윈타니아 · 넬 · 바하무트 프라임 · 화염뿔 · 얼음발톱 · 번개날개 · 메라시디아 용들)
  // o: k, m 몸, bel 배, hm 뿔·발톱, wm 날개막, bm 날개뼈, eye, span 날개폭, biped(앞발 없음=와이번), ghost, core(가슴 빛), fire(불 뿔), ice(얼음 결정), bolt(번개), halo(달무리), armor(구속구), mane
  function wyrm(K, o) {
    const { T, add, S, glowM, eyeM, anims, ph } = K, k = o.k, m = o.m, bel = o.bel || m, hm = o.hm || S(0xd8d0c0, { roughness: 0.4 }), P = a => sc(k, a);
    // 몸통 · 배
    const tor = add(new T.SphereGeometry(5 * k, 18, 12), m, 0, 11 * k, -1 * k); tor.scale.set(0.95, 0.85, 1.5);
    const be = add(new T.SphereGeometry(4.4 * k, 16, 10), bel, 0, 9.8 * k, 0.4 * k); be.scale.set(0.82, 0.7, 1.38);
    // 배 비늘 띠
    for (let i = 0; i < 5; i++) { const bz = 4.2 - i * 1.7, b = add(new T.TorusGeometry(3.3 * k * (1 - Math.abs(bz - 0.5) * 0.07), 0.18 * k, 5, 20, Math.PI), bel, 0, 9.6 * k, bz * k); b.rotation.set(0, 0, Math.PI); b.castShadow = false; }
    // 목
    K.chain([P([0, 13, 4.5]), P([0, 16.5, 7]), P([0, 20, 8.6])], 2.6 * k, 1.7 * k, m);
    for (let i = 0; i < 4; i++) cone(K, 0.35 * k, P([0, 15 + i * 1.6, 5.4 + i * 1.1]), P([0, 16.4 + i * 1.6, 4.6 + i * 1.1]), hm);
    // 머리 (끄덕임) · 턱 (벌림)
    const hd = grp(K, 0, 21 * k, 9.6 * k), sk = add(new T.SphereGeometry(2.1 * k, 14, 10), m, 0, 0, 0, hd); sk.scale.set(0.95, 0.85, 1.2);
    const sn = add(new T.BoxGeometry(2.3 * k, 1.5 * k, 4.4 * k), m, 0, -0.1 * k, 2.8 * k, hd); sn.rotation.x = 0.08;
    add(new T.BoxGeometry(2.5 * k, 0.5 * k, 2.4 * k), m, 0, 0.7 * k, 1 * k, hd); // 눈두덩
    const jw = grp(K, 0, -0.9 * k, 0.6 * k, hd); add(new T.BoxGeometry(2 * k, 0.6 * k, 4 * k), bel, 0, -0.3 * k, 2 * k, jw);
    const th = S(0xf4f0e4, { roughness: 0.3 });
    [-1, 1].forEach(sx => {
      for (let i = 0; i < 4; i++) { cone(K, 0.14 * k, [sx * 0.85 * k, -0.1 * k, (1 + i * 0.85) * k], [sx * 0.85 * k, 0.45 * k, (1 + i * 0.85) * k], th, jw); cone(K, 0.14 * k, [sx * 1 * k, -0.8 * k, (1.4 + i * 0.85) * k], [sx * 1 * k, -1.3 * k, (1.4 + i * 0.85) * k], th, hd); }
      add(new T.SphereGeometry(0.4 * k, 10, 8), eyeM(o.eye || 0xffd04a), sx * 1.05 * k, 0.4 * k, 1.5 * k, hd);
      add(new T.SphereGeometry(0.16 * k, 6, 5), eyeM(0x1a0a0a), sx * 0.55 * k, 0.1 * k, 5 * k, hd); // 콧구멍
      const h1 = cone(K, 0.55 * k, [sx * 1 * k, 1 * k, -0.6 * k], [sx * 1.9 * k, 2.6 * k, -(o.hornL || 4.8) * k], hm, hd);
      cone(K, 0.3 * k, [sx * 1.6 * k, 0 * k, -0.6 * k], [sx * 2.6 * k, 0.2 * k, -2.6 * k], hm, hd); // 볼 가시
      if (o.fire) { const f = K.noSh(add(new T.ConeGeometry(0.7 * k, 2.2 * k, 8), glowM(0xff7a20, 0.75), sx * 1.9 * k, 3.1 * k, -(o.hornL || 4.8) * k, hd)); flick(K, [f], 9, 1, 0.22); }
      if (o.ice) { const ic = add(new T.OctahedronGeometry(0.7 * k, 0), o.ice, sx * 1.9 * k, 2.8 * k, -(o.hornL || 4.8) * k, hd); ic.scale.y = 2; }
      void h1;
    });
    if (o.mane) for (let i = 0; i < 5; i++) cone(K, 0.5 * k, [0, 1.6 * k, (-0.4 - i * 0.6) * k], [0, (3 - i * 0.2) * k, (-1.6 - i * 0.7) * k], o.mane, hd);
    anims.push(t => { hd.rotation.x = 0.07 * Math.sin(t * 1.2 + ph); hd.rotation.y = 0.12 * Math.sin(t * 0.55 + ph); jw.rotation.x = 0.06 + 0.16 * Math.max(0, Math.sin(t * 0.8 + ph)); });
    // 다리 (앞발 · 뒷발 · 발톱)
    const leg = (sx, hip, kn, an, ft, r0) => { cyl(K, r0 * k, 1.1 * k, hip, kn, m); cyl(K, 1.1 * k, 0.8 * k, kn, an, m); if (an !== ft) cyl(K, 0.8 * k, 0.7 * k, an, ft, m);
      const f = add(new T.SphereGeometry(1 * k, 10, 8), m, ft[0], ft[1], ft[2] + 0.4 * k); f.scale.set(1.1, 0.55, 1.4);
      [-0.55, 0, 0.55].forEach(d => cone(K, 0.22 * k, [ft[0] + d * k, ft[1], ft[2] + 1.1 * k], [ft[0] + d * 1.2 * k, 0.05 * k, ft[2] + 2.1 * k], hm)); };
    [-1, 1].forEach(sx => {
      if (!o.biped) leg(sx, P([sx * 3.2, 10, 3]), P([sx * 3.9, 5.2, 4.3]), P([sx * 3.8, 1.1, 3.8]), P([sx * 3.8, 1.1, 3.8]), 1.5);
      leg(sx, P([sx * 3.4, 10.5, -5]), P([sx * 4.1, 6.4, -2.6]), P([sx * 3.9, 2.6, -5.6]), P([sx * 3.9, 0.9, -4.6]), 2.1);
    });
    // 날개 (뼈 · 막, 퍼덕임)
    const span = (o.span || 17) * k;
    [-1, 1].forEach(sx => { const w = K.wing(sx, sx * 2.8 * k, 15.5 * k, -0.5 * k, span, o.wm, o.bm || m, o.ghost ? 1.4 : 2.1);
      cone(K, 0.4 * k, [sx * span, span * 0.42, -span * 0.1], [sx * span * 1.1, span * 0.48, -span * 0.08], hm, w); // 날개 끝 갈고리
      if (o.bolt) { const sp = [1, 2, 3].map(i => K.noSh(add(new T.SphereGeometry(0.55 * k, 8, 6), glowM(o.bolt, 0.9), sx * span * (0.3 + i * 0.2), span * (0.2 - i * 0.12), -span * 0.2 * i, w))); K.anims.push(t => sp.forEach((s, i) => { s.visible = Math.sin(t * 13 + i * 2.1 + ph * 5) > 0.1; s.scale.setScalar(0.7 + 0.6 * Math.abs(Math.sin(t * 21 + i))); })); }
    });
    // 꼬리 (흔들림)
    const tg = grp(K, 0, 10 * k, -7.5 * k);
    K.chain([[0, 0, 0], P([0, -3, -4.5]), P([1.5, -6, -9]), P([4, -8.5, -12.5]), P([6.2, -9.2, -14.6])], 2.5 * k, 0.35 * k, m, tg);
    cone(K, 0.9 * k, P([6.2, -9.2, -14.6]), P([7.8, -9.2, -16.8]), hm, tg);
    for (let i = 0; i < 4; i++) cone(K, 0.35 * k, P([i * 0.6, 1.8 - i * 2.4, -1.5 - i * 2.6]), P([i * 0.6, 3 - i * 2.4, -2.4 - i * 2.6]), hm, tg);
    anims.push(t => { tg.rotation.y = 0.22 * Math.sin(t * 0.9 + ph); });
    // 등 가시
    for (let i = 0; i < 6; i++) { const z = 4.5 - i * 2.1, y = 11 + 4.2 * Math.sqrt(Math.max(0, 1 - Math.pow((z + 1) / 7.6, 2))); cone(K, 0.55 * k, P([0, y - 0.4, z]), P([0, y + 1.5, z - 0.9]), o.ice || hm); }
    if (o.ice) for (let i = 0; i < 6; i++) { const ic = add(new T.OctahedronGeometry(0.9 * k, 0), o.ice, (i % 2 ? 1 : -1) * 2.6 * k, (13 + (i % 3) * 0.4) * k, (3 - i * 1.6) * k); ic.scale.y = 2.2; ic.rotation.z = (i % 2 ? -1 : 1) * 0.5; }
    // 가슴 빛 (바하무트 프라임 · 넬 등)
    if (o.core) { const c = add(new T.SphereGeometry(1.3 * k, 14, 10), K.lit(o.core, 1.4), 0, 11.4 * k, 5.6 * k), h = K.noSh(add(new T.SphereGeometry(2.6 * k, 14, 10), glowM(o.core, 0.28), 0, 11.4 * k, 5.6 * k));
      anims.push(t => { const q = 1 + 0.18 * Math.sin(t * 2.4 + ph); h.scale.setScalar(q); c.scale.setScalar(0.9 + 0.1 * q); }); }
    if (o.halo) { const h = ring(K, 6 * k, 0.35 * k, glowM(o.halo, 0.7), 0, 23 * k, 6 * k, null, 0.15); const h2 = K.noSh(add(new T.CircleGeometry(5.8 * k, 40), glowM(o.halo, 0.12), 0, 23 * k, 5.9 * k)); h2.rotation.x = 0.15; anims.push(t => { h.rotation.z = t * 0.3; }); }
    if (o.armor) { const am = S(0x5a5e68, { metalness: 0.7, roughness: 0.3 }); [[0, 14.5, 5.6, 2.9, -0.95], [0, 11, 1.8, 4.6, 0], [0, 11, -3.6, 4.4, 0]].forEach(([x, y, z, R, rx]) => { const b = ring(K, R * k, 0.45 * k, am, x * k, y * k, z * k, null, rx); b.castShadow = true;
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.3 * k, 8, 6), glowM(0xff3a3a, 0.95), sx * R * k * 0.98, y * k, z * k))); }); }
    if (o.ghost) K.bob(0.8 * k, 1.5); else K.beast();
    return { top: (o.halo ? 29 : 25) * k, ls: o.ls };
  }

  // ───────── 사람 꼴 (르노 · 드레드나이트 · 태엽 기사/병사/하인 · 라미아 윗몸 · 발리언트 · 아바타 머리 위 …)
  function humanoid(K, o) {
    const { T, add } = K, k = o.k, m = o.m, sk = o.sk || m, tr = o.tr || m, y = o.y || 0, P = a => [a[0] * k, y + a[1] * k, a[2] * k];
    if (o.robe) { const rb = add(new T.CylinderGeometry(1.9 * k, 3.4 * k, 9.4 * k, 14, 1, true), o.robe, 0, y + 4.7 * k, 0); rb.material.side = T.DoubleSide; add(new T.TorusGeometry(3.3 * k, 0.25 * k, 6, 24), tr, 0, y + 0.3 * k, 0).rotation.x = Math.PI / 2; }
    else if (!o.noLegs) [-1, 1].forEach(sx => { cyl(K, 1.05 * k, 0.85 * k, P([sx * 1.1, 9, 0]), P([sx * 1.25, 4.6, 0.35]), m); cyl(K, 0.85 * k, 0.65 * k, P([sx * 1.25, 4.6, 0.35]), P([sx * 1.25, 0.9, 0]), m);
      add(new T.SphereGeometry(0.75 * k, 8, 6), tr, sx * 1.25 * k, y + 4.6 * k, 0.6 * k); add(new T.BoxGeometry(1.3 * k, 0.9 * k, 2.2 * k), tr, sx * 1.25 * k, y + 0.45 * k, 0.45 * k); });
    cyl(K, 1.7 * k, 2.3 * k, P([0, 8.6, 0]), P([0, 14.4, 0]), o.chest || m);
    add(new T.CylinderGeometry(1.9 * k, 1.75 * k, 0.7 * k, 12), tr, 0, y + 9.4 * k, 0); // 허리띠
    const sh = [-1, 1].map(sx => { const s = add(new T.SphereGeometry((o.pad || 1.15) * k, 10, 8), tr, sx * 2.5 * k, y + 14.1 * k, 0); s.scale.y = 0.8; return s; });
    const hands = [-1, 1].map(sx => { const el = P([sx * 3, 11, 0.6]), hn = P([sx * 2.7, 8.4, 2.1]); cyl(K, 0.78 * k, 0.62 * k, P([sx * 2.6, 14, 0]), el, m); cyl(K, 0.62 * k, 0.5 * k, el, hn, o.arm || m); add(new T.SphereGeometry(0.55 * k, 8, 6), o.hand || sk, ...hn); return hn; });
    cyl(K, 0.6 * k, 0.55 * k, P([0, 14.4, 0]), P([0, 15.4, 0]), sk);
    const head = P([0, 16.7, 0.2]); add(new T.SphereGeometry(1.4 * k, 14, 10), sk, ...head);
    void sh; return { top: y + 18.3 * k, hands, head };
  }

  // ───────── 네 발 짐승 몸통 (키마이라 · 임두구드)
  function quad(K, o) {
    const { T, add } = K, k = o.k, m = o.m;
    const t = add(new T.SphereGeometry(4 * k, 16, 12), m, 0, 9 * k, -1 * k); t.scale.set(0.9, 0.85, 1.6);
    if (o.bel) { const b = add(new T.SphereGeometry(3.4 * k, 14, 10), o.bel, 0, 8 * k, -0.6 * k); b.scale.set(0.8, 0.7, 1.5); }
    [[3.4, 1], [-5, 1.3]].forEach(([z, s]) => [-1, 1].forEach(sx => { const hip = [sx * 2.6 * k, 9 * k, z * k], kn = [sx * 2.9 * k, 4.8 * k, (z + (z > 0 ? 0.6 : -1.1)) * k], ft = [sx * 2.9 * k, 0.8 * k, (z + 0.5) * k];
      cyl(K, 1.3 * s * k, 0.9 * k, hip, kn, m); cyl(K, 0.9 * k, 0.7 * k, kn, ft, m); const pw = add(new T.SphereGeometry(1 * k, 10, 8), m, ft[0], 0.6 * k, ft[2] + 0.5 * k); pw.scale.set(1, 0.6, 1.3);
      [-0.5, 0, 0.5].forEach(d => cone(K, 0.2 * k, [ft[0] + d * k, 0.5 * k, ft[2] + 1.2 * k], [ft[0] + d * k, 0.1 * k, ft[2] + 2.1 * k], o.hm || m)); }));
    return { neck: [0, 11.5 * k, 4.6 * k], rump: [0, 10 * k, -7 * k] };
  }

  // ───────── 뱀 (똬리 + 들린 목 + 머리) — 코브라 · 아스클레피오스 · 히기에이아 · 칼리야 목
  function serpent(K, o) {
    const { T, add, eyeM, anims, ph } = K, k = o.k, m = o.m, P = a => sc(k, a);
    const coil = []; for (let i = 0; i <= 14; i++) { const a = i * 0.62, rr = 5.4 - i * 0.18; coil.push(P([Math.cos(a) * rr, 1.4 + i * 0.12, Math.sin(a) * rr])); }
    K.chain(coil, 0.6 * k, 1.9 * k, m);
    const ng = grp(K, ...coil[coil.length - 1]);
    const nk = [[0, 0, 0], P([-0.6, 4, 0.4]), P([0, 8, 1.6]), P([0, 10.6, 3.4])]; K.chain(nk, 1.9 * k, 1.3 * k, m, ng);
    if (o.bel) for (let i = 1; i < 6; i++) { const q = add(new T.SphereGeometry(1.05 * k, 8, 6), o.bel, -0.2 * k, (i * 1.8) * k, (0.9 + i * 0.35) * k, ng); q.scale.set(1, 0.5, 0.6); }
    if (o.hood) { const hd = add(new T.SphereGeometry(3 * k, 14, 8), o.hood, 0, 9 * k, 1.6 * k, ng); hd.scale.set(1, 1.3, 0.25); }
    const h = grp(K, 0, 10.8 * k, 3.8 * k, ng), sk = add(new T.SphereGeometry(1.5 * k, 12, 9), m, 0, 0, 0, h); sk.scale.set(1, 0.75, 1.35);
    add(new T.BoxGeometry(1.6 * k, 0.8 * k, 2 * k), m, 0, -0.2 * k, 1.6 * k, h);
    [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.3 * k, 8, 6), eyeM(o.eye || 0xffe040), sx * 0.75 * k, 0.4 * k, 1 * k, h); cone(K, 0.12 * k, [sx * 0.4 * k, -0.6 * k, 2.2 * k], [sx * 0.4 * k, -1.3 * k, 2.3 * k], K.S(0xffffff), h); });
    const tq = cone(K, 0.08 * k, [0, -0.5 * k, 2.5 * k], [0, -0.6 * k, 3.8 * k], K.eyeM(0xc02040), h);
    anims.push(t => { ng.rotation.y = 0.25 * Math.sin(t * 0.8 + ph); ng.rotation.z = 0.06 * Math.sin(t * 1.3 + ph); h.rotation.x = 0.1 * Math.sin(t * 1.7 + ph); tq.visible = Math.sin(t * 3 + ph) > 0.3; });
    K.beast(); return { top: 13 * k };
  }

  // ───────── 골렘 (달 골렘 · 초록/빨강/파랑 골렘 · 암흑물질 달 골렘)
  function golem(K, o) {
    const { T, add, S, glowM, anims, ph } = K, k = o.k, st = o.m, P = a => sc(k, a), cr = K.lit(o.cr, 0.9);
    const tor = add(new T.DodecahedronGeometry(4.6 * k, 0), st, 0, 12 * k, 0); tor.scale.set(1.15, 1, 0.8);
    add(new T.DodecahedronGeometry(3 * k, 0), st, 0, 7.4 * k, -0.3 * k).scale.set(1.1, 0.7, 0.85);
    const hd = add(new T.BoxGeometry(2.6 * k, 2.2 * k, 2.4 * k), st, 0, 17 * k, 1.4 * k); hd.rotation.y = 0.785; hd.scale.set(1, 1, 0.8);
    const ey = K.noSh(add(new T.SphereGeometry(0.55 * k, 10, 8), glowM(o.eye || o.cr, 0.95), 0, 17.2 * k, 2.9 * k)); ey.scale.set(1.6, 0.6, 0.5);
    const arms = [-1, 1].map(sx => { const a = grp(K, sx * 5 * k, 14.5 * k, 0); add(new T.DodecahedronGeometry(1.9 * k, 0), st, 0, 0, 0, a);
      cyl(K, 1.3 * k, 1.1 * k, [sx * 0.5 * k, -1 * k, 0], [sx * 1.3 * k, -5.5 * k, 0.6 * k], st, a); const f = add(new T.DodecahedronGeometry(2.1 * k, 0), st, sx * 1.4 * k, -8 * k, 1 * k, a); f.scale.y = 1.2;
      const c = add(new T.OctahedronGeometry(1 * k, 0), cr, sx * 0.4 * k, 1.8 * k, -0.3 * k, a); c.scale.y = 2; c.rotation.z = -sx * 0.4; return a; });
    [-1, 1].forEach(sx => { cyl(K, 1.6 * k, 1.3 * k, P([sx * 2, 6.5, 0]), P([sx * 2.4, 1.6, 0.2]), st); add(new T.BoxGeometry(2.6 * k, 1.4 * k, 3.2 * k), st, sx * 2.4 * k, 0.7 * k, 0.5 * k); });
    for (let i = 0; i < 3; i++) { const c = add(new T.OctahedronGeometry(0.8 * k, 0), cr, (i - 1) * 2.2 * k, (15.6 + (i % 2) * 0.6) * k, -2.8 * k); c.scale.y = 2.3; c.rotation.x = -0.5; }
    if (o.moon) { const mo = K.noSh(add(new T.TorusGeometry(1.6 * k, 0.45 * k, 8, 24, Math.PI * 1.25), glowM(0xfff0b0, 0.9), 0, 12.5 * k, 3.75 * k)); mo.rotation.z = 0.9; }
    if (o.vein) { const v = add(new T.DodecahedronGeometry(4.65 * k, 0), new T.MeshBasicMaterial({ color: o.vein, wireframe: true, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false }), 0, 12 * k, 0); v.scale.copy(tor.scale); v.castShadow = false; }
    anims.push(t => arms.forEach((a, i) => { a.rotation.x = 0.25 * Math.sin(t * 1.1 + ph + i * Math.PI); }));
    K.beast(); return { top: 19 * k };
  }

  // ───────── 알라그 방어 장치 (○○ 시스템): 떠 있는 팔면체 몸 + 도는 고리 + 매달린 다리 판 + 외눈
  function sysNode(K, o) {
    const { T, add, S, glowM, anims, ph } = K, k = o.k, c = o.c, mt = S(0x6a7078, { metalness: 0.75, roughness: 0.3 }), dk = S(0x2e3238, { metalness: 0.6, roughness: 0.4 }), gl = glowM(c, 0.9);
    const b = grp(K, 0, 0, 0), y = 11 * k;
    const bd = add(new T.OctahedronGeometry(3.2 * k, 0), mt, 0, y, 0, b); bd.scale.set(1, 1.35, 1);
    const ln = add(new T.OctahedronGeometry(3.25 * k, 0), new T.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }), 0, y, 0, b); ln.scale.copy(bd.scale); ln.castShadow = false;
    add(new T.CylinderGeometry(3.4 * k, 3.4 * k, 0.8 * k, 8), dk, 0, y, 0, b);
    const ey = K.noSh(add(new T.SphereGeometry(0.9 * k, 12, 9), gl, 0, y + 0.4 * k, 2.9 * k, b)); add(new T.TorusGeometry(1 * k, 0.25 * k, 6, 16), dk, 0, y + 0.4 * k, 2.8 * k, b);
    const rg = grp(K, 0, y, 0, b); ring(K, 5 * k, 0.28 * k, mt, 0, 0, 0, rg); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2; K.noSh(add(new T.BoxGeometry(0.9 * k, 0.9 * k, 0.9 * k), gl, Math.cos(a) * 5 * k, 0, Math.sin(a) * 5 * k, rg)); });
    const legs = [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + Math.PI / 4, l = grp(K, Math.cos(a) * 2.4 * k, y - 2 * k, Math.sin(a) * 2.4 * k, b); l.rotation.y = -a + Math.PI / 2;
      const p1 = add(new T.BoxGeometry(0.5 * k, 5 * k, 1.6 * k), mt, 0, -2.4 * k, 0, l); p1.rotation.x = 0; l.rotation.z = 0; const tip = add(new T.ConeGeometry(0.6 * k, 2.2 * k, 4), dk, 0, -5.8 * k, 0, l); tip.rotation.x = Math.PI; return l; });
    if (o.big) { [-1, 1].forEach(sx => { const pn = add(new T.BoxGeometry(0.4 * k, 6 * k, 4 * k), mt, sx * 4.4 * k, y + 1 * k, 0, b); pn.rotation.z = sx * 0.3; K.noSh(add(new T.BoxGeometry(0.45 * k, 4 * k, 0.4 * k), gl, sx * 4.5 * k, y + 1 * k, 1.2 * k, b)).rotation.z = sx * 0.3; });
      const sp = cone(K, 0.8 * k, [0, y + 4 * k, 0], [0, y + 8 * k, 0], mt, b); void sp; K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), gl, 0, y + 8.3 * k, 0, b)); }
    if (o.gun) [-1, 1].forEach(sx => cyl(K, 0.45 * k, 0.35 * k, [sx * 1.6 * k, y - 1 * k, 1.5 * k], [sx * 1.6 * k, y - 1.2 * k, 5.5 * k], dk, b));
    const beam = K.noSh(add(new T.ConeGeometry(2.6 * k, y - 3 * k, 16, 1, true), glowM(c, 0.1), 0, (y - 3 * k) / 2, 0, b));
    anims.push(t => { rg.rotation.y = t * 1.2 + ph; rg.rotation.x = 0.25 * Math.sin(t * 0.7 + ph); b.position.y = Math.sin(t * 1.6 + ph) * 0.6 * k; legs.forEach((l, i) => { l.rotation.x = 0.18 + 0.12 * Math.sin(t * 2 + i + ph); }); ey.scale.setScalar(0.85 + 0.2 * Math.sin(t * 4 + ph)); beam.material.opacity = 0.06 + 0.05 * Math.sin(t * 3 + ph); });
    return { top: (o.big ? 21 : 16) * k };
  }

  // ───────── 태엽 장치 (알라그 태엽벌레 · 기사 · 병사 · 하인 · 거미)
  function clock(K, o) {
    const { T, add, S, glowM, anims, ph } = K, k = o.k, br = S(0xb48a3c, { metalness: 0.7, roughness: 0.3 }), dk = S(0x3a3a42, { metalness: 0.6, roughness: 0.35 }), gl = glowM(0x5ad0ff, 0.95);
    const gear = (R, x, y, z, par, sp) => { const gg = grp(K, x, y, z, par); ring(K, R, R * 0.18, br, 0, 0, 0, gg, 0); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; add(new T.BoxGeometry(R * 0.3, R * 0.3, R * 0.25), br, Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12, 0, gg).rotation.z = a; }
      add(new T.CylinderGeometry(R * 0.3, R * 0.3, R * 0.3, 8), dk, 0, 0, 0, gg).rotation.x = Math.PI / 2; anims.push(t => { gg.rotation.z = t * (sp || 1.5); }); return gg; };
    if (o.t === 'bug' || o.t === 'spider') { const spider = o.t === 'spider', bd = add(new T.SphereGeometry(3 * k, 14, 10), br, 0, 5 * k, 0); bd.scale.set(1, 0.65, 1.2);
      if (spider) { const ab = add(new T.SphereGeometry(3.4 * k, 14, 10), dk, 0, 6 * k, -4.4 * k); ab.scale.set(1, 0.8, 1.15); gear(1.6 * k, 0, 8.4 * k, -4.4 * k, null, 2).rotation.x = -Math.PI / 2; }
      else gear(1.8 * k, 0, 7 * k, -0.4 * k, null, 2).rotation.x = -Math.PI / 2;
      const hd = add(new T.SphereGeometry(1.5 * k, 10, 8), dk, 0, 5 * k, 3.4 * k); hd.scale.z = 0.8;
      (spider ? [-0.6, 0, 0.6] : [0]).forEach(x => K.noSh(add(new T.SphereGeometry(0.45 * k, 8, 6), gl, x * k, 5.5 * k, 4.4 * k)));
      const n = spider ? 4 : 3, legs = [];
      [-1, 1].forEach(sx => { for (let i = 0; i < n; i++) { const z = (2 - i * (spider ? 1.4 : 1.8)) * k, l = grp(K, sx * 2.2 * k, 5 * k, z); cyl(K, 0.35 * k, 0.3 * k, [0, 0, 0], [sx * 3 * k, 2 * k, 0], br, l); cyl(K, 0.3 * k, 0.15 * k, [sx * 3 * k, 2 * k, 0], [sx * (spider ? 5.4 : 4.4) * k, -5 * k, 0.4 * k], dk, l); legs.push(l); } });
      if (!spider) [-1, 1].forEach(sx => cyl(K, 0.08 * k, 0.05 * k, [sx * 0.6 * k, 6 * k, 4 * k], [sx * 1.6 * k, 8.4 * k, 6 * k], dk));
      anims.push(t => legs.forEach((l, i) => { l.rotation.x = 0.2 * Math.sin(t * 6 + i * 1.3 + ph); }));
      K.beast(); return { top: (spider ? 11 : 9) * k }; }
    // 사람 꼴 태엽 (기사 · 병사 · 하인)
    const sv = o.t === 'servant', H = humanoid(K, { k, m: sv ? br : dk, tr: br, sk: br, chest: br, pad: sv ? 0.8 : 1.35 });
    const vz = H.head; K.noSh(add(new T.BoxGeometry(1.8 * k, 0.32 * k, 0.4 * k), gl, vz[0], vz[1], vz[2] + 1.25 * k));
    if (!sv) { const hm = add(new T.CylinderGeometry(1.5 * k, 1.6 * k, 2.4 * k, 10), dk, vz[0], vz[1] + 0.4 * k, vz[2]); void hm; cone(K, 0.3 * k, [0, vz[1] + 1.6 * k, 0], [0, vz[1] + 3.2 * k, -0.6 * k], br); }
    gear(2 * k, 0, 13 * k, -2.4 * k, null, 1.2);
    K.noSh(add(new T.SphereGeometry(0.7 * k, 10, 8), gl, 0, 12.6 * k, 2 * k));
    const [hl, hr] = H.hands;
    if (o.t === 'knight') { stick(K, new T.BoxGeometry(0.7 * k, 8 * k, 0.2 * k), S(0xdfe4ec, { metalness: 0.8, roughness: 0.2 }), hr, [hr[0] + 0.4 * k, hr[1] + 8 * k, hr[2] + 2 * k]); add(new T.BoxGeometry(2.4 * k, 0.4 * k, 0.5 * k), br, hr[0], hr[1] + 0.6 * k, hr[2] + 0.2 * k);
      const sh = add(new T.CylinderGeometry(2.6 * k, 2.6 * k, 0.4 * k, 12), br, hl[0] - 0.6 * k, hl[1] + 1 * k, hl[2] + 0.4 * k); sh.rotation.z = Math.PI / 2; sh.rotation.y = 0.4; }
    if (o.t === 'soldier') { cyl(K, 0.22 * k, 0.22 * k, [hr[0], 0.5 * k, hr[2] - 1 * k], [hr[0], hr[1] + 9 * k, hr[2] + 1.5 * k], dk); cone(K, 0.5 * k, [hr[0], hr[1] + 9 * k, hr[2] + 1.5 * k], [hr[0], hr[1] + 11.5 * k, hr[2] + 1.9 * k], br); }
    K.beast(); return { top: H.top + 1.5 * k };
  }

  // ───────── 둥근 구슬 · 불꽃 · 에테르 (칠흑의 불꽃 · 홍련의 불꽃 · 어둠의 에테르 · 구슬)
  function orb(K, o) {
    const { T, add, glowM, anims, ph } = K, R = o.R, y = o.y || R * 2.2, c = o.c;
    const core = add(new T.SphereGeometry(R * 0.7, 16, 12), o.dark ? new T.MeshStandardMaterial({ color: 0x0a0610, emissive: c, emissiveIntensity: 0.25, roughness: 0.2 }) : K.lit(c, 1.2), 0, y, 0);
    const h = K.noSh(add(new T.SphereGeometry(R * 1.15, 16, 12), glowM(c, 0.25), 0, y, 0));
    const fl = o.flame ? [0, 1, 2, 3, 4].map(i => { const a = i * 1.257, f = K.noSh(add(new T.ConeGeometry(R * 0.32, R * 1.4, 8), glowM(c, 0.55), Math.cos(a) * R * 0.45, y + R * 0.6, Math.sin(a) * R * 0.45)); return f; }) : [];
    const rg = o.ring ? ring(K, R * 1.4, R * 0.06, glowM(c, 0.8), 0, y, 0, null, 1.2) : null;
    anims.push(t => { const q = 1 + 0.12 * Math.sin(t * 3 + ph); h.scale.setScalar(q); fl.forEach((f, i) => f.scale.set(1, 0.7 + 0.4 * Math.abs(Math.sin(t * 7 + i * 1.3 + ph)), 1)); if (rg) rg.rotation.z = t * 2; core.rotation.y = t; });
    K.bob(R * 0.15, 2); return { top: y + R * 1.4 };
  }

  // ═════════ 이름 → 모형
  window.JamMD.raid(function arr(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r, C } = K, B = r / 14 * 1.9; // B = 보스 기준 배율
    const ice = () => new T.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x3a9ad8, emissiveIntensity: 0.35, roughness: 0.08, flatShading: true, transparent: true, opacity: 0.9 });
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.55, flatShading: true });
    const dmM = () => S(0x2e2238, { roughness: 0.5 }), dmV = 0xb05aff; // 암흑물질
    // 침공 3 — 생체탑(동서남북 탑): 받침 · 다섯 마디 금속 기둥(마디 하나 = 탑 칸 하나) · 파란 빛 띠/줄 · 꼭대기 관 + 떠 있는 수정. 이름 = 탑 이름표(notes-arr-c3.js TOWER) → 드레드노트 · 지뢰 모형보다 먼저
    //   「… · 칸 n」 = 켜진 칸: n번째 마디를 감싸는 주황 빛 마디(다섯째는 빨강) · 「… 3/5」 · 「… 발동」 = 모형 없이 이름표만(탑 꼭대기 높이)
    if (/^(북|동|남|서) (탑 )?· |^탑 [A-D] · /.test(n)) { const k = r / 6, y0 = 3 * k, sh = 3.6 * k, N = 5, yT = y0 + N * sh, cy = 0x3ad0ff, ns = K.noSh;
      const cm = n.match(/ · 칸 ([1-5])$/);
      // 칸 · 이름표 유닛은 탑 몸과 같은 자리라, 작은 유닛이면 가림 풀기(arena3d OCC)가 「탑 몸이 이것을 가린다」고 보고 탑을 반투명하게 만듦 → 보이지 않는 키 큰 상자로 큰 유닛 취급
      const tall = () => add(new T.CylinderGeometry(4 * k, 4 * k, yT + 8 * k, 8), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), 0, (yT + 8 * k) / 2, 0).castShadow = false;
      if (cm) { const i = +cm[1] - 1, y = y0 + i * sh, hh = sh - 0.7 * k, col = i === 4 ? 0xff4a36 : 0xffa81e;
        const core = add(new T.CylinderGeometry(4.2 * k, 4.2 * k, hh, 16), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.35 }), 0, y + hh / 2, 0);
        const sh1 = ns(add(new T.CylinderGeometry(4.9 * k, 4.9 * k, hh + 0.3 * k, 20, 1, true), glowM(col, 0.4), 0, y + hh / 2, 0)); sh1.material.side = T.DoubleSide;
        const rims = [y + 0.05 * k, y + hh - 0.05 * k].map(yy => ring(K, 4.45 * k, 0.22 * k, glowM(0xfff2c0, 0.9), 0, yy, 0)); void core;
        anims.push(t => { const q = (Math.sin(t * 2.6 - i * 0.7 + ph) + 1) / 2; sh1.material.opacity = 0.25 + 0.3 * q; rims.forEach(o => { o.material.opacity = 0.6 + 0.4 * q; }); });
        tall(); return { top: yT + 8 * k, ls: 7 }; }
      if (/ (\d\/5|발동)$/.test(n)) { tall(); return { top: yT + 8 * k, ls: 7 }; }
      const mt = S(0x9ea4b0, { metalness: 0.4, roughness: 0.4 }), dk = S(0x444852, { metalness: 0.35, roughness: 0.45 }), lt = S(0xc2c8d2, { metalness: 0.45, roughness: 0.35 });
      add(new T.CylinderGeometry(6.2 * k, 6.9 * k, 1.6 * k, 8), dk, 0, 0.8 * k, 0); add(new T.CylinderGeometry(5.2 * k, 5.9 * k, 1.4 * k, 8), mt, 0, 2.3 * k, 0);
      const base = ring(K, 5.75 * k, 0.16 * k, glowM(cy, 0.8), 0, 1.7 * k, 0), bands = [];
      for (let i = 0; i < N; i++) { const y = y0 + i * sh; add(new T.CylinderGeometry(3.7 * k, 4 * k, sh - 0.7 * k, 8), i % 2 ? mt : lt, 0, y + (sh - 0.7 * k) / 2, 0);
        add(new T.CylinderGeometry(4.35 * k, 4.35 * k, 0.7 * k, 8), dk, 0, y + sh - 0.35 * k, 0); bands.push(ns(add(new T.CylinderGeometry(4.42 * k, 4.42 * k, 0.28 * k, 8, 1, true), glowM(cy, 0.5), 0, y + sh - 0.35 * k, 0))); }
      for (let j = 0; j < 8; j++) { const a = Math.PI / 8 + j * Math.PI / 4, q = j % 2 ? ns(add(new T.BoxGeometry(0.55 * k, N * sh - 0.8 * k, 0.15 * k), glowM(cy, 0.4), Math.sin(a) * 3.75 * k, y0 + N * sh / 2, Math.cos(a) * 3.75 * k)) : add(new T.BoxGeometry(0.3 * k, N * sh - 0.8 * k, 0.2 * k), dk, Math.sin(a) * 3.7 * k, y0 + N * sh / 2, Math.cos(a) * 3.7 * k); q.rotation.y = a; }
      add(new T.CylinderGeometry(5 * k, 3.9 * k, 1.6 * k, 8), mt, 0, yT + 0.8 * k, 0); add(new T.CylinderGeometry(5.2 * k, 5.2 * k, 0.5 * k, 8), dk, 0, yT + 1.85 * k, 0);
      for (let j = 0; j < 4; j++) { const a = Math.PI / 4 + j * Math.PI / 2, f = grp(K, Math.sin(a) * 3.9 * k, yT + 2.1 * k, Math.cos(a) * 3.9 * k); f.rotation.y = a; add(new T.BoxGeometry(0.7 * k, 3.6 * k, 1.6 * k), lt, 0, 1.6 * k, 0, f).rotation.x = 0.3; }
      const cr = add(new T.OctahedronGeometry(1.7 * k, 0), new T.MeshStandardMaterial({ color: 0x9aeaff, emissive: cy, emissiveIntensity: 0.8, roughness: 0.15, metalness: 0.1 }), 0, yT + 5.6 * k, 0); cr.scale.y = 1.7;
      const hl = ns(add(new T.SphereGeometry(2.6 * k, 14, 10), glowM(cy, 0.18), 0, yT + 5.6 * k, 0)), hr = ring(K, 3 * k, 0.12 * k, glowM(cy, 0.7), 0, yT + 5.6 * k, 0);
      // 마디 사이 파란 띠는 옅게(켜진 칸의 주황 빛과 헷갈리지 않게)
      anims.push(t => { bands.forEach((b, i) => { b.material.opacity = 0.25 + 0.3 * Math.max(0, Math.sin(t * 3 - i * 1.1 + ph)); }); base.material.opacity = 0.5 + 0.3 * Math.sin(t * 2 + ph);
        cr.rotation.y = t * 0.9 + ph; cr.position.y = yT + 5.6 * k + Math.sin(t * 1.8 + ph) * 0.4 * k; hl.scale.setScalar(1 + 0.12 * Math.sin(t * 3.5 + ph)); hr.rotation.x = Math.PI / 2 + 0.25 * Math.sin(t * 1.2 + ph); hr.position.y = cr.position.y; });
      return { top: yT + 8 * k, ls: 7 }; }
    // 침공 3 — 탄도 미사일 원 강조(notes-arr-c3.js BLINK): 바닥에서 조금 뜬 굵은 빛 고리가 깜빡임 · 반지름 = r(장판 원 크기 그대로) · 색 = c · 그 원을 설명하는 단계에만 나옴
    if (/^탄도 미사일 · (작은|큰) 원 · 강조$/.test(n)) { const col = C.getHex(), m1 = new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2, roughness: 0.3, transparent: true, opacity: 1 }), g1 = glowM(col, 0.6), g2 = glowM(0xffffff, 0.5);
      const t1 = ring(K, r, 0.8, m1, 0, 2.6, 0), t2 = ring(K, r, 1.7, g1, 0, 2.6, 0), t3 = K.noSh(add(new T.RingGeometry(Math.max(0.5, r - 1.4), r + 1.4, 48), g2, 0, 0.9, 0)); t3.rotation.x = -Math.PI / 2; g2.side = T.DoubleSide;
      anims.push(t => { const q = (Math.sin(t * 7) + 1) / 2, s = 1 + 0.05 * q; m1.opacity = 0.35 + 0.65 * q; m1.emissiveIntensity = 0.4 + 1.1 * q; g1.opacity = 0.08 + 0.6 * q; g2.opacity = 0.05 + 0.55 * q; [t1, t2, t3].forEach(o => o.scale.set(s, s, s)); });
      return { top: 5, ls: 5 }; }
    // 절 · 진성의 용들
    if (/바하무트 프라임|bahamut prime/i.test(n)) return wyrm(K, { k: Math.min(r, 16) / 14 * 2.15, m: S(0x1c2436, { roughness: 0.35, metalness: 0.3 }), bel: S(0x2c3a56, { roughness: 0.35, metalness: 0.4 }), hm: S(0x9ab8d8, { metalness: 0.6, roughness: 0.25 }), wm: mem(0x24304e), bm: lit(0x6ad0ff, 0.8), eye: 0x8af0ff, core: 0x6ad0ff, span: 20, hornL: 6, mane: lit(0x6ad0ff, 0.5), ls: 7 });
    if (/^트윈타니아|twintania/i.test(n)) return wyrm(K, { k: Math.min(r, 16) / 14 * 1.85, m: S(0x3e5274, { roughness: 0.45 }), bel: S(0x9aa8b8, { roughness: 0.5 }), wm: mem(0x5a3a4e), eye: 0xff5040, armor: 1, biped: 1, span: 19, ls: 7 });
    if (/^넬 데우스|nael/i.test(n)) return wyrm(K, { k: Math.min(r, 16) / 14 * 1.95, m: S(0x7a1a2c, { roughness: 0.4 }), bel: S(0x3a1020, { roughness: 0.45 }), hm: S(0xe8e0f0, { metalness: 0.5, roughness: 0.25 }), wm: mem(0x4a0c1e), eye: 0xfff0a0, halo: 0xfff0c0, core: 0xff4060, ls: 7 });
    if (/화염뿔|firehorn/i.test(n)) return wyrm(K, { k: B * 0.8, m: S(0xa02818, { roughness: 0.45 }), bel: S(0xe8a050), hm: S(0x2a1a14), wm: mem(0x6a1a10), eye: 0xffe060, fire: 1, core: 0xff7020 });
    if (/얼음발톱|iceclaw/i.test(n)) { const im = ice(); return wyrm(K, { k: B * 0.8, m: S(0x5a8ac0, { roughness: 0.3 }), bel: S(0xd8ecff), hm: im, wm: mem(0x8ab8e0), eye: 0xe0ffff, ice: im }); }
    if (/번개날개|thunderwing/i.test(n)) return wyrm(K, { k: B * 0.8, m: S(0x4a3a7a, { roughness: 0.4 }), bel: S(0xc8b8f0), hm: S(0xf0e080, { metalness: 0.5 }), wm: mem(0x3a2a6a), bm: lit(0xffe060, 0.9), eye: 0xffffa0, bolt: 0xe0d0ff });
    if (/어둠의 꼬리|tail of darkness/i.test(n)) return wyrm(K, { k: B * 0.75, m: S(0x1a1820, { roughness: 0.4 }), bel: S(0x3a3048), wm: mem(0x2a1a3a), eye: 0xb060ff, core: 0x8a3aff, biped: 1 });
    if (/빛의 송곳니|fang of light/i.test(n)) return wyrm(K, { k: B * 0.75, m: S(0xf0e8d0, { roughness: 0.35 }), bel: S(0xfff8e8), hm: S(0xe0b84a, { metalness: 0.7 }), wm: mem(0xfff0c8), eye: 0x60c0ff, core: 0xfff0a0, biped: 1 });
    if (/메라시디아/.test(n)) { // 와이번 · 유령 · 그림자/폭풍/선혈/고통/돌풍/원죄
      const tint = /그림자/.test(n) ? 0x2a2a3a : /폭풍/.test(n) ? 0x5ac8e0 : /선혈/.test(n) ? 0xc02030 : /고통/.test(n) ? 0x8a3ac0 : /돌풍/.test(n) ? 0x5ac070 : /원죄/.test(n) ? 0x6a1020 : /유령/.test(n) ? 0x5a6aa8 : 0x4a6a3a;
      const gh = /유령|그림자|폭풍|선혈|고통|돌풍|원죄/.test(n), m = gh ? ghostM(tint) : S(tint, { roughness: 0.5 }); if (gh) { m.opacity = 0.82; m.emissiveIntensity = 0.55; } // 밝은 바닥 위에서도 보이게 (0.55면 거의 투명)
      return wyrm(K, { k: B * (/유령/.test(n) ? 1.25 : gh ? 0.7 : 0.78), m, bel: gh ? m : S(0xc8b888), hm: gh ? ghostM(0xe8e8ff) : undefined, wm: gh ? ghostM(tint) : mem(0x6a5a3a), bm: gh ? m : undefined, eye: gh ? 0xffffff : 0xffb020, biped: 1, ghost: gh, span: 15 });
    }
    if (/날개도마뱀/.test(n)) { const m = /암흑물질/.test(n) ? dmM() : S(C.getHex()); return wyrm(K, { k: B * 0.5, m, wm: mem(0x3a2a4a), eye: 0xd080ff, biped: 1, span: 13 }); }

    // 해후 1 — 카두케우스: 바닥 구멍에서 솟은 거대한 점액 뱀 (마디마다 반투명 젤리)
    if (/카두케우스|caduceus/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.8, sl = new T.MeshStandardMaterial({ color: 0x6ab848, emissive: 0x1a4a10, emissiveIntensity: 0.3, roughness: 0.15, transparent: true, opacity: 0.82, flatShading: false }), cr = lit(0xc8ff60, 0.9), P = a => sc(k, a);
      const pool = K.noSh(add(new T.CircleGeometry(9 * k, 32), glowM(0x6ac040, 0.35), 0, 0.4, 0)); pool.rotation.x = -Math.PI / 2;
      const bd = grp(K, 0, 0, 0), pts = [P([0, 0, -3]), P([0, 5, -2.4]), P([0, 10, -0.6]), P([0, 14.5, 1]), P([0, 18, 3.2]), P([0, 20, 6])], seg = K.chain(pts, 4.2 * k, 2.6 * k, sl, bd);
      seg.forEach((s, i) => { if (i % 3 === 0) K.noSh(add(new T.SphereGeometry(0.9 * k, 8, 6), cr, s.position.x, s.position.y, s.position.z - 2.8 * k + i * 0.05 * k, bd)); });
      const h = grp(K, 0, 20.5 * k, 7.5 * k, bd), hs = add(new T.SphereGeometry(3 * k, 16, 12), sl, 0, 0, 0, h); hs.scale.set(1.1, 0.8, 1.3);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.5 * k, 8, 6), eyeM(0xfff060), sx * 1.6 * k, 0.9 * k, 2.2 * k, h); const fn = add(new T.ConeGeometry(1 * k, 4 * k, 4), sl, sx * 2.8 * k, 1.4 * k, -1 * k, h); fn.rotation.set(-1.2, 0, -sx * 0.9); });
      add(new T.TorusGeometry(1.4 * k, 0.35 * k, 6, 16), S(0x2a4a1a), 0, -0.6 * k, 3.6 * k, h);
      for (let i = 0; i < 6; i++) { const d = K.noSh(add(new T.SphereGeometry(0.5 * k, 6, 5), sl, Math.cos(i) * 6 * k, 0.6 * k, Math.sin(i) * 6 * k)); d.scale.y = 0.4; }
      anims.push(t => { bd.rotation.z = 0.06 * Math.sin(t * 0.9 + ph); bd.rotation.x = 0.05 * Math.sin(t * 0.7 + ph); seg.forEach((s, i) => s.scale.setScalar(1 + 0.06 * Math.sin(t * 3 - i * 0.6))); h.rotation.x = 0.1 * Math.sin(t * 1.1 + ph); });
      K.beast(); return { top: 25 * k, ls: 7 }; }
    if (/슬라임|^암흑물질 덩어리|^덩어리$/.test(n)) { const k = r / 8, dm = /암흑물질/.test(n), m = new T.MeshStandardMaterial({ color: dm ? 0x3a2a5a : 0x6ab848, emissive: dm ? 0x5a1a8a : 0x1a4a10, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.85 });
      const b = add(new T.SphereGeometry(4 * k, 18, 12), m, 0, 3.2 * k, 0); const c = K.noSh(add(new T.SphereGeometry(1.2 * k, 10, 8), glowM(dm ? dmV : 0xc8ff60, 0.8), 0, 3.4 * k, 0));
      anims.push(t => { const q = Math.sin(t * 3 + ph); b.scale.set(1 + 0.08 * q, 0.75 - 0.08 * q, 1 + 0.08 * q); c.position.y = 3.4 * k + q * 0.4 * k; }); K.beast(); return { top: 7 * k }; }
    // 해후 · 진성 — 알라그 방어 장치들
    if (/시스템$|system$/i.test(n)) { const c = /감시/.test(n) ? 0x5ab0ff : /정화/.test(n) ? 0x6aff9a : /방어/.test(n) ? 0xffd04a : /요격/.test(n) ? 0xff5a4a : /소각/.test(n) ? 0xff8a2a : /방역/.test(n) ? 0x4affe0 : /제어/.test(n) ? 0xc06aff : /순찰/.test(n) ? 0x6ac8ff : /호위/.test(n) ? 0xe8f0ff : /뇌격/.test(n) ? 0xfff06a : /포격/.test(n) ? 0xff6a3a : /중력/.test(n) ? 0x9a6aff : 0x6ad0ff;
      const big = /제어/.test(n); return sysNode(K, { k: big ? Math.min(r, 14) / 14 * 1.8 : r / 8 * 0.95, c, big, gun: /요격|포격|뇌격|소각/.test(n) }); }
    if (/터미널|terminal/i.test(n)) { const k = r / 8, mt = S(0x5a6068, { metalness: 0.7, roughness: 0.3 }), gl = glowM(0x5ad0ff, 0.9);
      add(new T.CylinderGeometry(2.4 * k, 3 * k, 1 * k, 8), mt, 0, 0.5 * k, 0); add(new T.BoxGeometry(2.4 * k, 7 * k, 2.4 * k), mt, 0, 4.5 * k, 0); const sc2 = add(new T.BoxGeometry(3.6 * k, 2.4 * k, 0.3 * k), S(0x1a2a3a), 0, 8.6 * k, 1 * k); sc2.rotation.x = -0.4;
      const sf = K.noSh(add(new T.PlaneGeometry(3.2 * k, 2 * k), gl, 0, 8.65 * k, 1.17 * k)); sf.rotation.x = -0.4; [0, 1, 2].forEach(i => K.noSh(add(new T.BoxGeometry(2.5 * k, 0.15 * k, 0.1 * k), gl, 0, (2 + i * 1.6) * k, 1.22 * k)));
      const hol = K.noSh(add(new T.OctahedronGeometry(1 * k, 0), glowM(0x5ad0ff, 0.6), 0, 12 * k, 0)); anims.push(t => { hol.rotation.y = t * 1.5; hol.position.y = 12 * k + Math.sin(t * 2 + ph) * 0.5 * k; sf.material.opacity = 0.65 + 0.3 * Math.sin(t * 5 + ph); }); return { top: 13 * k }; }

    // 해후 1 · 침공 — 암흑물질 쫄
    if (/사마귀|mantis/i.test(n)) { const k = r / 8 * 0.9, m = /암흑물질/.test(n) ? dmM() : S(0x5a8a3a), gl = glowM(dmV, 0.85);
      const ab = add(new T.SphereGeometry(2.4 * k, 12, 9), m, 0, 5 * k, -3 * k); ab.scale.set(0.8, 0.7, 1.7); cyl(K, 0.9 * k, 0.8 * k, [0, 5 * k, 0], [0, 10 * k, 1.6 * k], m);
      const h = add(new T.ConeGeometry(1.3 * k, 1.8 * k, 3), m, 0, 11 * k, 2.4 * k); h.rotation.x = Math.PI / 2 + 0.4; [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.55 * k, 8, 6), gl, sx * 0.9 * k, 11.4 * k, 2 * k));
        for (let i = 0; i < 2; i++) cyl(K, 0.25 * k, 0.2 * k, [sx * 0.8 * k, 5 * k, (-1 - i * 1.6) * k], [sx * 3.4 * k, 0.1 * k, (-0.6 - i * 2.4) * k], m);
        const a = grp(K, sx * 1 * k, 9 * k, 1.6 * k); cyl(K, 0.35 * k, 0.3 * k, [0, 0, 0], [sx * 0.6 * k, 1.5 * k, 2.6 * k], m, a); const bl = cone(K, 0.4 * k, [sx * 0.6 * k, 1.5 * k, 2.6 * k], [sx * 0.7 * k, -2.6 * k, 4.2 * k], S(0xd0d8e0, { metalness: 0.6 }), a);
        void bl; anims.push(t => { a.rotation.x = -0.3 * Math.max(0, Math.sin(t * 2.4 + ph + sx)); }); });
      K.beast(); return { top: 13 * k }; }
    if (/사다새|pelican/i.test(n)) { const k = r / 8 * 0.9, m = /암흑물질/.test(n) ? dmM() : S(0xe8e4dc), bk = S(0xe0a040), P = a => sc(k, a);
      const b = add(new T.SphereGeometry(3 * k, 14, 10), m, 0, 6 * k, 0); b.scale.set(0.9, 0.85, 1.3); cyl(K, 0.8 * k, 0.6 * k, P([0, 8, 2]), P([0, 11, 2.6]), m); add(new T.SphereGeometry(1.1 * k, 10, 8), m, 0, 11.6 * k, 2.8 * k);
      cyl(K, 0.5 * k, 0.2 * k, P([0, 11.4, 3.4]), P([0, 10.6, 8]), bk); const pu = add(new T.SphereGeometry(1.4 * k, 10, 8), S(0xf0b860), 0, 9.6 * k, 5.6 * k); pu.scale.set(0.6, 0.8, 1.6);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.3 * k, 6, 5), eyeM(/암흑물질/.test(n) ? dmV : 0x101010), sx * 0.75 * k, 12 * k, 3.3 * k); cyl(K, 0.25 * k, 0.2 * k, P([sx * 1, 4, 0]), P([sx * 1, 0.2, 0.4]), bk); K.wing(sx, sx * 2 * k, 7.5 * k, -0.5 * k, 6 * k, mem(/암흑물질/.test(n) ? 0x3a2a4a : 0xf0ece4), m, 3); });
      K.beast(); return { top: 13 * k }; }
    if (/민달팽이|slug/i.test(n)) { const big = /큰/.test(n), k = r / 8 * (big ? 1.2 : 0.9), dm = /암흑물질/.test(n), m = new T.MeshStandardMaterial({ color: dm ? 0x3a2a4a : 0x8a7a4a, emissive: dm ? 0x3a0a5a : 0, emissiveIntensity: 0.3, roughness: 0.2, flatShading: false }), P = a => sc(k, a);
      const sg = K.chain([P([0, 1.4, -5]), P([0, 1.8, -2]), P([0, 2.4, 1]), P([0, 3.6, 3.4])], 1.2 * k, 2.4 * k, m); const fo = add(new T.SphereGeometry(2.6 * k, 14, 8), m, 0, 0.5 * k, -0.8 * k); fo.scale.set(1, 0.25, 2.3);
      [-1, 1].forEach(sx => { cyl(K, 0.2 * k, 0.15 * k, P([sx * 0.8, 5, 3.8]), P([sx * 1.4, 8, 4.6]), m); add(new T.SphereGeometry(0.4 * k, 8, 6), eyeM(dm ? dmV : 0x202020), sx * 1.4 * k, 8.2 * k, 4.7 * k); });
      const tr = K.noSh(add(new T.PlaneGeometry(4 * k, 8 * k), glowM(dm ? dmV : 0xd0c880, 0.25), 0, 0.2, -8 * k)); tr.rotation.x = -Math.PI / 2;
      anims.push(t => sg.forEach((s, i) => { s.scale.set(1, 1 + 0.12 * Math.sin(t * 2.5 - i), 1); })); K.beast(); return { top: 9 * k }; }
    if (/달 골렘|moon golem/i.test(n)) { const dm = /암흑물질/.test(n); return golem(K, { k: r / 8 * 1.05, m: S(dm ? 0x3a3448 : 0x8a8898, { roughness: 0.9 }), cr: dm ? dmV : 0xfff0b0, moon: 1, vein: dm ? dmV : 0 }); }
    if (/골렘|golem/i.test(n)) { const c = /초록/.test(n) ? 0x5aff7a : /빨강/.test(n) ? 0xff4a3a : /파랑/.test(n) ? 0x4a9aff : C.getHex(); return golem(K, { k: r / 8 * 1.05, m: S(new T.Color(c).lerp(new T.Color(0x6a6458), 0.75).getHex(), { roughness: 0.9 }), cr: c, vein: c }); }

    // 해후 4 · 침공 3 — 드레드노트: 알라그 중장갑 전투 기계 (짧은 네 다리 위 장갑 차체 · 앞 경사 장갑판 + 노란 감지기 · 등 포탑의 긴 주포가 앞(+z)을 겨눔)
    if (/드레드노트|dreadnaught/i.test(n)) { const k = Math.min(r, 14) / 14 * 1.7, mt = S(0x8e8a98, { metalness: 0.4, roughness: 0.4 }), dk = S(0x3e3c48, { metalness: 0.35, roughness: 0.45 }), ac = S(0x6a4a7a, { metalness: 0.35, roughness: 0.4 }), gl = glowM(0xffc040, 0.95), rd = glowM(0xff4a2a, 0.9);
      const bd = grp(K, 0, 0, 0);
      // 차체: 아래 몸 + 윗 갑판 + 옆 치마 장갑 + 앞 경사 장갑판(앞이 한눈에)
      add(new T.BoxGeometry(8.4 * k, 3.4 * k, 10.4 * k), dk, 0, 6.6 * k, 0, bd); add(new T.BoxGeometry(9.2 * k, 2.2 * k, 9 * k), mt, 0, 9.2 * k, -0.6 * k, bd);
      [-1, 1].forEach(sx => { const sk = add(new T.BoxGeometry(0.7 * k, 3.4 * k, 10 * k), ac, sx * 4.8 * k, 7.4 * k, -0.2 * k, bd); sk.rotation.z = -sx * 0.12; K.noSh(add(new T.BoxGeometry(0.2 * k, 0.4 * k, 8 * k), rd, sx * 5.2 * k, 8.4 * k, -0.2 * k, bd)); });
      const gp = add(new T.BoxGeometry(8.8 * k, 5 * k, 0.9 * k), ac, 0, 7.6 * k, 5.6 * k, bd); gp.rotation.x = -0.55;
      add(new T.BoxGeometry(6 * k, 0.5 * k, 0.4 * k), dk, 0, 7.2 * k, 6.25 * k, bd).rotation.x = -0.55;
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.35 * k, 8, 6), gl, sx * 3 * k, 8.6 * k, 5.6 * k, bd)));
      // 등 포탑 + 긴 주포 (포구에 붉은 빛)
      const tu = grp(K, 0, 10.3 * k, -0.6 * k, bd); add(new T.CylinderGeometry(3.2 * k, 3.8 * k, 1.8 * k, 10), mt, 0, 0.9 * k, 0, tu); add(new T.BoxGeometry(4.4 * k, 1.6 * k, 4.6 * k), dk, 0, 2.4 * k, 0.4 * k, tu);
      const br = grp(K, 0, 2.2 * k, 2.4 * k, tu); cyl(K, 1.15 * k, 0.9 * k, [0, 0, 0], [0, 0, 9 * k], mt, br); add(new T.BoxGeometry(2.6 * k, 1.8 * k, 1.8 * k), dk, 0, 0, 9.4 * k, br);
      ring(K, 0.7 * k, 0.2 * k, rd, 0, 0, 10.35 * k, br, 0); K.noSh(add(new T.CircleGeometry(0.7 * k, 12), rd, 0, 0, 10.32 * k, br));
      [-1, 1].forEach(sx => cyl(K, 0.4 * k, 0.4 * k, [sx * 1.8 * k, 2.6 * k, 1 * k], [sx * 1.8 * k, 2.6 * k, 4.6 * k], dk, tu));
      // 뒤 기관: 배기통 둘 + 보라 빛 통풍구
      [-1, 1].forEach(sx => cyl(K, 0.7 * k, 0.55 * k, [sx * 2.4 * k, 9 * k, -5 * k], [sx * 2.4 * k, 12.4 * k, -5.6 * k], dk, bd)); K.noSh(add(new T.BoxGeometry(5 * k, 1.2 * k, 0.2 * k), glowM(0xb06aff, 0.8), 0, 7.6 * k, -5.3 * k, bd));
      // 짧고 굵은 다리 넷
      const legs = []; [-1, 1].forEach(sx => [-1, 1].forEach(sz => { const l = grp(K, sx * 4.2 * k, 6 * k, sz * 3.6 * k), kn = [sx * 2.4 * k, -1.6 * k, sz * 0.8 * k], ft = [sx * 2.8 * k, -6 * k, sz * 1.4 * k];
        add(new T.SphereGeometry(1.4 * k, 10, 8), mt, 0, 0, 0, l); cyl(K, 1.2 * k, 1 * k, [0, 0, 0], kn, ac, l); add(new T.SphereGeometry(1.1 * k, 10, 8), dk, kn[0], kn[1], kn[2], l); cyl(K, 1 * k, 0.8 * k, kn, ft, dk, l);
        add(new T.CylinderGeometry(1.1 * k, 1.5 * k, 0.8 * k, 8), mt, ft[0], ft[1] + 0.4 * k, ft[2], l); legs.push(l); }));
      anims.push(t => { bd.position.y = 0.15 * k * Math.sin(t * 1.4 + ph); tu.rotation.y = 0.25 * Math.sin(t * 0.6 + ph); const rc = Math.max(0, Math.sin(t * 0.9 + ph)); br.position.z = 2.4 * k - Math.pow(rc, 8) * 0.8 * k;
        legs.forEach((l, i) => { l.rotation.x = 0.04 * Math.sin(t * 1.4 + i * 1.6 + ph); }); });
      K.beast(); return { top: 15 * k, ls: 7 }; }
    if (/보루형 회전전차|회전전차/.test(n)) { const k = r / 8, mt = S(0x6a6460, { metalness: 0.6, roughness: 0.35 }), sp = S(0xc0c4cc, { metalness: 0.8, roughness: 0.2 }), dr = grp(K, 0, 4 * k, 0);
      const cy = add(new T.CylinderGeometry(3.6 * k, 3.6 * k, 6 * k, 14), mt, 0, 0, 0, dr); cy.rotation.z = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; [-1.8, 0, 1.8].forEach(x => cone(K, 0.5 * k, [x * k, Math.cos(a) * 3.4 * k, Math.sin(a) * 3.4 * k], [x * k, Math.cos(a) * 5.4 * k, Math.sin(a) * 5.4 * k], sp, dr)); }
      add(new T.BoxGeometry(2 * k, 3 * k, 2.4 * k), mt, 0, 9 * k, -1 * k); K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), glowM(0xff4040, 0.95), 0, 10 * k, 0.3 * k));
      anims.push(t => { dr.rotation.x = t * 3; }); K.beast(); return { top: 11 * k }; }
    if (/^드레드나이트|dreadknight/i.test(n)) { const k = r / 8 * 1.05, ar = S(0x1e1e26, { metalness: 0.6, roughness: 0.35 }), tr = S(0x5a1a1a, { metalness: 0.5 }), H = humanoid(K, { k, m: ar, tr, sk: ar, pad: 1.5 });
      const h = H.head; add(new T.ConeGeometry(1.6 * k, 3 * k, 8), ar, h[0], h[1] + 0.8 * k, h[2]); [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.25 * k, 6, 5), glowM(0xff3020, 1), sx * 0.5 * k, h[1] + 0.1 * k, h[2] + 1.3 * k)); cone(K, 0.35 * k, [sx * 1 * k, h[1] + 0.6 * k, h[2]], [sx * 2.4 * k, h[1] + 2.6 * k, h[2] - 0.6 * k], ar); });
      const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.9 * k, 10 * k, 0.25 * k), S(0x3a3a44, { metalness: 0.8, roughness: 0.2 }), hr, [hr[0] + 0.6 * k, hr[1] + 10 * k, hr[2] + 2.4 * k]);
      const cp = add(new T.PlaneGeometry(5 * k, 10 * k), mem(0x3a0a10), 0, 9.6 * k, -1.8 * k); cp.rotation.x = 0.12; K.beast(); return { top: H.top + 2 * k }; }
    // 해후 5 — 아스클레피오스 · 히기에이아 (지팡이 뱀) / 침공 2 — 알라그 코브라
    if (/아스클레피오스|asclepius/i.test(n)) return serpent(K, { k: Math.min(r, 14) / 14 * 1.4, m: S(0x3a7a5a, { roughness: 0.4 }), bel: S(0xe8dca0), eye: 0xffe040 });
    if (/히기에이아|hygieia/i.test(n)) return serpent(K, { k: r / 8 * 1.2, m: S(0xd8d0b8, { roughness: 0.4 }), bel: S(0xa0c0a0), eye: 0x60ff90 });
    if (/코브라|cobra/i.test(n)) return serpent(K, { k: r / 8 * 0.75, m: S(0x7a6a3a, { metalness: 0.4, roughness: 0.4 }), bel: S(0xe0c880), hood: S(0x4a3a20, { side: T.DoubleSide }), eye: 0xff4040 });
    if (/불보라|firestorm/i.test(n)) { const k = r / 8, sw = [0, 1, 2].map(i => K.noSh(add(new T.ConeGeometry(6.4 * k * (1 - i * 0.22), 14 * k, 24, 1, true).rotateX(Math.PI), new T.MeshBasicMaterial({ color: [0xff4a10, 0xff8a20, 0xffd040][i], transparent: true, opacity: 0.55 - i * 0.1, depthWrite: false, side: T.DoubleSide }), 0, 7 * k + i * 0.3 * k, 0))); // 밝은 바닥에서도 보이게 일반 섞기 · 갇힌 사람을 감쌀 만큼 크게
      const em = [0, 1, 2, 3, 4, 5].map(i => K.noSh(add(new T.SphereGeometry(0.35 * k, 6, 5), glowM(0xffc040, 0.9), 0, 0, 0)));
      anims.push(t => { sw.forEach((s, i) => { s.rotation.y = t * (3 + i); }); em.forEach((e, i) => { const a = t * 3 + i * 1.05, h = ((t * 0.5 + i / 6) % 1); e.position.set(Math.cos(a) * 6 * k * (0.4 + h), h * 14 * k, Math.sin(a) * 6 * k * (0.4 + h)); }); }); return { top: 15 * k }; }

    // 침공 1 — 라플레시아: 붉은 꽃잎 다섯 장, 이빨 난 꽃 입 · 덩굴 촉수 · 위로 솟은 꽃봉오리 머리
    if (/라플레시아|rafflesia/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.8, pt = S(0xb02a2a, { roughness: 0.6, side: T.DoubleSide, flatShading: false }), sp = S(0xf0e0c0), vn = S(0x3a6a2a, { roughness: 0.7 }), P = a => sc(k, a);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, pe = add(new T.SphereGeometry(5.5 * k, 16, 8), pt, Math.cos(a) * 7.5 * k, 1.4 * k, Math.sin(a) * 7.5 * k); pe.scale.set(1.15, 0.22, 0.85); pe.rotation.y = -a; pe.rotation.z = 0;
        for (let j = 0; j < 5; j++) { const sp2 = add(new T.SphereGeometry(0.5 * k, 6, 5), sp, Math.cos(a + (j - 2) * 0.22) * (6 + j % 3 * 1.4) * k, 2.5 * k, Math.sin(a + (j - 2) * 0.22) * (6 + j % 3 * 1.4) * k); sp2.scale.set(1.4, 0.3, 1.4); } }
      const well = add(new T.CylinderGeometry(4 * k, 5.4 * k, 3 * k, 18, 1, true), S(0x8a1a2a, { side: T.DoubleSide }), 0, 2.6 * k, 0); void well; add(new T.CircleGeometry(4 * k, 18), eyeM(0x1a0408), 0, 2 * k, 0).rotation.x = -Math.PI / 2;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone(K, 0.35 * k, [Math.cos(a) * 4 * k, 4 * k, Math.sin(a) * 4 * k], [Math.cos(a) * 3.2 * k, 3 * k, Math.sin(a) * 3.2 * k], S(0xf0e8d0)); }
      const st = grp(K, 0, 2 * k, 0); K.chain([[0, 0, 0], P([0.6, 4, 0.4]), P([-0.4, 8, 1]), P([0, 10.5, 2])], 2.4 * k, 1.6 * k, vn, st);
      const bu = grp(K, 0, 13 * k, 2.4 * k, st); [0, 1, 2, 3, 4].forEach(i => { const a = i / 5 * Math.PI * 2, pl = add(new T.SphereGeometry(3.2 * k, 10, 8), pt, Math.cos(a) * 1.8 * k, 0, Math.sin(a) * 1.8 * k, bu); pl.scale.set(0.55, 1.2, 0.55); pl.rotation.z = Math.cos(a) * 0.4; pl.rotation.x = -Math.sin(a) * 0.4; });
      const ey = K.noSh(add(new T.SphereGeometry(1 * k, 10, 8), glowM(0xffe040, 0.95), 0, 0.6 * k, 1.6 * k, bu));
      const vines = [0, 1, 2, 3].map(i => { const a = i / 4 * Math.PI * 2 + 0.4, tg = grp(K, Math.cos(a) * 4 * k, 1.5 * k, Math.sin(a) * 4 * k); K.chain([[0, 0, 0], [Math.cos(a) * 3 * k, 5 * k, Math.sin(a) * 3 * k], [Math.cos(a) * 6 * k, 8 * k, Math.sin(a) * 6 * k], [Math.cos(a) * 8 * k, 6 * k, Math.sin(a) * 8 * k]], 1 * k, 0.35 * k, vn, tg); return tg; });
      anims.push(t => { st.rotation.z = 0.08 * Math.sin(t * 0.9 + ph); st.rotation.x = 0.06 * Math.sin(t * 0.7 + ph); bu.scale.setScalar(1 + 0.08 * Math.sin(t * 2 + ph)); ey.scale.setScalar(0.8 + 0.25 * Math.sin(t * 4)); vines.forEach((v, i) => { v.rotation.x = 0.2 * Math.sin(t * 1.4 + i); v.rotation.z = 0.2 * Math.cos(t * 1.2 + i * 2); }); });
      return { top: 18 * k, ls: 7 }; }
    if (/구근|bulb/i.test(n)) { const k = r / 8 * 0.9, m = S(0xa0582a, { flatShading: false }), lf = S(0x4a8a2a, { side: T.DoubleSide });
      const b = add(new T.SphereGeometry(3 * k, 14, 10), m, 0, 3 * k, 0); b.scale.y = 1.1; add(new T.ConeGeometry(1.2 * k, 3 * k, 8), m, 0, 7 * k, 0);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, l = add(new T.PlaneGeometry(1.4 * k, 5 * k), lf, Math.cos(a) * 0.8 * k, 9.5 * k, Math.sin(a) * 0.8 * k); l.rotation.set(Math.sin(a) * 0.6, -a, Math.cos(a) * 0.6); }
      anims.push(t => b.scale.set(1 + 0.06 * Math.sin(t * 2.5 + ph), 1.1 - 0.06 * Math.sin(t * 2.5 + ph), 1 + 0.06 * Math.sin(t * 2.5 + ph))); return { top: 12 * k }; }
    if (/말벌|hornet|wasp/i.test(n)) { const k = r / 8 * 1.6, yl = S(0xe8b020), bk = S(0x1a1a1a), wm = glowM(0xd8f0ff, 0.45), bd = grp(K, 0, 9 * k, 0);
      [0, 1, 2].forEach(i => add(new T.SphereGeometry(1.6 * k * (1 - i * 0.12), 10, 8), i % 2 ? bk : yl, 0, -i * 0.4 * k, -(2 + i * 1.6) * k, bd));
      cone(K, 0.3 * k, [0, -1 * k, -5.6 * k], [0, -1.6 * k, -7.6 * k], bk, bd); add(new T.SphereGeometry(1.3 * k, 10, 8), bk, 0, 0, 0, bd); add(new T.SphereGeometry(1 * k, 10, 8), yl, 0, 0.2 * k, 1.6 * k, bd);
      const ws = [-1, 1].map(sx => { const w = K.noSh(add(new T.PlaneGeometry(4 * k, 1.6 * k), wm, sx * 2.2 * k, 0.8 * k, -0.4 * k, bd)); w.rotation.x = -Math.PI / 2; return w; });
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.45 * k, 6, 5), eyeM(0xc02020), sx * 0.6 * k, 0.5 * k, 2.2 * k, bd); for (let i = 0; i < 3; i++) cyl(K, 0.12 * k, 0.1 * k, [sx * 0.6 * k, -0.6 * k, (0.4 - i * 0.6) * k], [sx * 1.6 * k, -3 * k, (0.8 - i * 0.6) * k], bk, bd); });
      anims.push(t => { ws.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 0.6 * Math.sin(t * 40); }); bd.position.y = 9 * k + Math.sin(t * 3 + ph) * 0.8 * k; }); return { top: 12 * k }; }
    if (/산성 벌꿀|벌꿀|honey/i.test(n)) { const k = r / 8, pd = K.noSh(add(new T.CircleGeometry(4 * k, 28), new T.MeshStandardMaterial({ color: 0xd8c020, emissive: 0x6a8a10, emissiveIntensity: 0.5, transparent: true, opacity: 0.8, roughness: 0.05 }), 0, 0.3, 0)); pd.rotation.x = -Math.PI / 2;
      const bb = [0, 1, 2, 3].map(i => K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0xe0ff60, 0.6), Math.cos(i * 1.6) * 2 * k, 0.3, Math.sin(i * 1.6) * 2 * k))); anims.push(t => bb.forEach((b, i) => { const q = (t * 0.7 + i * 0.25) % 1; b.position.y = 0.3 + q * 2 * k; b.material.opacity = 0.7 * (1 - q); })); return { top: 3 * k }; }

    // 침공 2 — 멜뤼진 (뱀 꼬리 + 여인 윗몸 + 뱀 머리카락) · 라미아들
    if (/멜뤼진|melusine|라미아|lamia/i.test(n)) { const main = /멜뤼진|melusine/i.test(n), k = main ? Math.min(r, 16) / 14 * 1.7 : r / 8 * 0.8, sc0 = main ? 0x5a7a4a : /죽음무용수/.test(n) ? 0x6a3a6a : /숙명거래자/.test(n) ? 0x3a5a7a : 0x5a4a3a;
      const m = S(sc0, { roughness: 0.4, flatShading: false }), sk = S(main ? 0xb8d0a8 : 0xd8c8b8, { flatShading: false }), hr = S(main ? 0x2a4a2a : 0x2a1a2a, { flatShading: false }), P = a => sc(k, a);
      const tail = [P([-5, 1.2, -3]), P([-6.4, 1.4, 1.6]), P([-2.6, 1.6, 6]), P([2.6, 1.6, 5.6]), P([5.4, 1.8, 1]), P([3.6, 2.6, -3.4]), P([0.4, 4.6, -3]), P([0, 8, -0.8]), P([0, 10.4, 0])];
      const tc = K.chain(tail, 0.5 * k, 2.2 * k, m); tc.forEach((s, i) => { if (i % 2) { const b = add(new T.SphereGeometry(s.geometry.parameters.radius * 0.7, 8, 6), S(0xe0d8a0), s.position.x, s.position.y - 0.25 * s.geometry.parameters.radius, s.position.z); b.scale.y = 0.6; } });
      const H = humanoid(K, { k, m: sk, sk, tr: S(0xc8a040, { metalness: 0.6 }), chest: sk, noLegs: 1, y: 1.6 * k, pad: 0.85 }), h = H.head;
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; cyl(K, 0.45 * k, 0.15 * k, [h[0] + Math.sin(a) * 1.1 * k, h[1] + 0.6 * k, h[2] - 0.8 * k], [h[0] + Math.sin(a) * 2 * k, h[1] - 6 * k, h[2] - 2 * k], hr); }
      [-1, 1].forEach(sx => add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(main ? 0xffe040 : 0xff60a0), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.25 * k));
      if (main) { const sn = [0, 1, 2, 3, 4].map(i => { const a = (i - 2) * 0.55, sg = grp(K, h[0] + Math.sin(a) * 1.2 * k, h[1] + 1 * k, h[2] - 0.4 * k); K.chain([[0, 0, 0], [Math.sin(a) * 1.5 * k, 1.6 * k, -0.6 * k], [Math.sin(a) * 2.6 * k, 2.4 * k, 0.6 * k]], 0.45 * k, 0.3 * k, m, sg); add(new T.SphereGeometry(0.5 * k, 8, 6), m, Math.sin(a) * 2.8 * k, 2.5 * k, 1.1 * k, sg); return sg; });
        anims.push(t => sn.forEach((s, i) => { s.rotation.x = 0.25 * Math.sin(t * 2 + i); s.rotation.z = 0.2 * Math.cos(t * 1.7 + i * 2); }));
        const cr = add(new T.TorusGeometry(1.4 * k, 0.15 * k, 6, 16), S(0xc8a040, { metalness: 0.7 }), h[0], h[1] + 1.1 * k, h[2]); cr.rotation.x = Math.PI / 2; }
      const hl = H.hands[0]; if (/숙명거래자/.test(n)) K.noSh(add(new T.OctahedronGeometry(0.9 * k, 0), glowM(0x6ab0ff, 0.9), hl[0], hl[1] + 1 * k, hl[2]));
      if (/죽음무용수/.test(n)) H.hands.forEach(hh => stick(K, new T.BoxGeometry(0.3 * k, 3.4 * k, 0.1 * k), S(0xe0e4ec, { metalness: 0.8 }), hh, [hh[0], hh[1] + 3.4 * k, hh[2] + 0.8 * k]));
      if (/시체해부자/.test(n)) K.noSh(add(new T.SphereGeometry(1 * k, 10, 8), glowM(0x9aff6a, 0.8), hl[0], hl[1] + 1 * k, hl[2]));
      anims.push(t => { tc.forEach((s, i) => { if (i < 6) s.position.y = tail[i][1] + Math.sin(t * 2 + i * 0.8 + ph) * 0.25 * k; }); });
      K.beast(); return { top: H.top + (main ? 4 : 1) * k, ls: main ? 7 : undefined }; }
    // 침공 2 — 키마이라: 사자 · 염소 · 용 머리 셋 + 뱀 꼬리 + 작은 박쥐 날개
    if (/키마이라|chimera/i.test(n)) { const k = r / 8 * 1.05, m = S(0x9a7a4a, { flatShading: false, roughness: 0.6 }), mn = S(0x5a3a1a, { roughness: 0.9 }), Q = quad(K, { k, m, bel: S(0xc8b080), hm: S(0x2a2420) }), P = a => sc(k, a);
      const heads = [[-2.4, 0, '염소'], [0, 1, '사자'], [2.4, 0, '용']].map(([x, up, t]) => { const hg = grp(K, x * k, (12.4 + up) * k, (5 + up * 0.4) * k); cyl(K, 1.1 * k, 0.9 * k, [-x * 0.5 * k, -1.6 * k, -1.4 * k], [0, 0, 0], m, hg);
        if (t === '사자') { add(new T.SphereGeometry(2.5 * k, 12, 9), mn, 0, 0.3 * k, -0.4 * k, hg); add(new T.SphereGeometry(1.5 * k, 12, 9), m, 0, 0.2 * k, 1 * k, hg); add(new T.BoxGeometry(1.3 * k, 0.9 * k, 1.6 * k), m, 0, -0.2 * k, 2.2 * k, hg); }
        else if (t === '염소') { const gm = S(0xd8d0c0, { flatShading: false }); add(new T.SphereGeometry(1.2 * k, 10, 8), gm, 0, 0, 0.6 * k, hg); add(new T.BoxGeometry(0.9 * k, 1 * k, 1.8 * k), gm, 0, -0.3 * k, 1.8 * k, hg);
          [-1, 1].forEach(sx => { const hn = add(new T.TorusGeometry(0.9 * k, 0.25 * k, 6, 12, Math.PI * 1.4), S(0x4a3a2a), sx * 0.9 * k, 1 * k, 0, hg); hn.rotation.y = Math.PI / 2; }); }
        else { const dg = S(0x3a6a4a); add(new T.SphereGeometry(1.2 * k, 10, 8), dg, 0, 0, 0.4 * k, hg); add(new T.BoxGeometry(1 * k, 0.8 * k, 2.4 * k), dg, 0, -0.2 * k, 2 * k, hg); [-1, 1].forEach(sx => cone(K, 0.25 * k, [sx * 0.5 * k, 0.8 * k, 0], [sx * 0.9 * k, 1.6 * k, -1.6 * k], S(0xd8d0c0), hg)); }
        [-1, 1].forEach(sx => add(new T.SphereGeometry(0.22 * k, 6, 5), eyeM(t === '용' ? 0xff4040 : 0xffd040), sx * 0.55 * k, 0.5 * k, (t === '사자' ? 1.9 : 1.4) * k, hg)); return hg; });
      anims.push(t => heads.forEach((h, i) => { h.rotation.y = 0.25 * Math.sin(t * 1.2 + i * 2 + ph); h.rotation.x = 0.1 * Math.sin(t * 1.6 + i); }));
      const tg = grp(K, ...Q.rump); const tl = K.chain([[0, 0, 0], P([0, 2, -3]), P([1, 5, -4]), P([1.6, 7, -2.6])], 0.8 * k, 0.5 * k, S(0x3a6a4a), tg); void tl; add(new T.SphereGeometry(0.8 * k, 8, 6), S(0x3a6a4a), 1.7 * k, 7.4 * k, -1.8 * k, tg); anims.push(t => { tg.rotation.y = 0.3 * Math.sin(t * 1.5 + ph); });
      [-1, 1].forEach(sx => K.wing(sx, sx * 2 * k, 12 * k, -1 * k, 7 * k, mem(0x4a2a2a), mn, 2.6));
      K.beast(); return { top: 17 * k }; }
    // 침공 2 — 르노 / 돌 르노
    if (/르노|renaud/i.test(n)) { const stone = /돌/.test(n), k = r / 8 * 0.9, rb = stone ? S(0x9a968c, { roughness: 0.95 }) : S(0x3a4a6a, { flatShading: false, roughness: 0.8 }), sk = stone ? rb : S(0xe0c8a8, { flatShading: false });
      const H = humanoid(K, { k, m: rb, sk, tr: stone ? rb : S(0xc8a040, { metalness: 0.6 }), robe: rb }); const h = H.head; add(new T.SphereGeometry(1.45 * k, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), stone ? rb : S(0x5a3a20), h[0], h[1] + 0.1 * k, h[2] - 0.1 * k);
      if (stone) { for (let i = 0; i < 5; i++) K.noSh(add(new T.BoxGeometry(0.1 * k, 3 * k, 0.05 * k), S(0x4a4640), Math.cos(i * 1.3) * 2 * k, (4 + i * 2.4) * k, Math.sin(i * 1.3) * 2 * k + 1.8 * k)).rotation.z = i * 0.7; return { top: H.top }; }
      [-1, 1].forEach(sx => add(new T.SphereGeometry(0.18 * k, 6, 5), eyeM(0x203040), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.25 * k)); K.beast(); return { top: H.top }; }

    // 침공 3 — 아바타 (공식 그림 기준, 덜 징그럽게 단순화): 둥근 짙은 보라 장갑 몸통 + 하늘색 빛줄 · 위에 금색 돔 다섯(하늘색 띠) · 앞으로 뻗은 굵은 팔 둘(집게) · 아래 짧은 다리 넷
    if (/아바타|avatar/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.75, ar = S(0x3a3448, { metalness: 0.45, roughness: 0.35 }), ar2 = S(0x524a62, { metalness: 0.45, roughness: 0.35 }), au = S(0xc89a3c, { metalness: 0.7, roughness: 0.28 }), cy = glowM(0x45e6ff, 0.95), cy2 = glowM(0x45e6ff, 0.55);
      const bd = grp(K, 0, 0, 0);
      // 몸통: 둥근 구 (앞뒤로 살짝 납작) + 앞판
      const core = add(new T.SphereGeometry(6 * k, 24, 16), ar, 0, 10 * k, 0, bd); core.scale.set(1, 0.95, 0.85);
      { const fp = add(new T.SphereGeometry(3.4 * k, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), ar2, 0, 9.2 * k, 3.6 * k, bd); fp.rotation.x = Math.PI / 2; fp.scale.set(1, 0.55, 1.15); }
      // 하늘색 빛줄: 몸통 둘레 두 줄 + 앞판 동그라미 셋
      const bands = [8.2, 11.6].map(y => { const R = 6 * k * Math.sqrt(Math.max(0.1, 1 - Math.pow((y * k - 10 * k) / (5.7 * k), 2))); const o = K.noSh(add(new T.TorusGeometry(R * 1.01, 0.16 * k, 6, 40), cy2, 0, y * k, 0, bd)); o.rotation.x = Math.PI / 2; o.scale.y = 0.86; return o; });
      const dots = [-1, 0, 1].map(i => K.noSh(add(new T.TorusGeometry(0.42 * k, 0.12 * k, 6, 16), cy, i * 1.05 * k, 8.8 * k, 5.65 * k, bd)));
      // 위 금색 돔 다섯 + 하늘색 띠
      const domes = [[0, 1.6], [-3.2, 0.6], [3.2, 0.6], [-1.8, -2.6], [1.8, -2.6]].map(([x, z], i) => { const h = 10 + Math.sqrt(Math.max(1, 34 - x * x - z * z * 1.3)) + 1.4;
        add(new T.CylinderGeometry(1.5 * k, 1.75 * k, 2.4 * k, 16), ar2, x * k, (h - 1.6) * k, z * k, bd);
        add(new T.SphereGeometry(1.6 * k, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), au, x * k, (h - 0.4) * k, z * k, bd).scale.y = 1.15;
        const b = K.noSh(add(new T.TorusGeometry(1.62 * k, 0.18 * k, 6, 22), cy, x * k, (h - 0.2) * k, z * k, bd)); b.rotation.x = Math.PI / 2; return b; });
      // 팔 둘: 어깨에서 옆으로 나갔다가 앞으로 굽어 집게 (굵고 매끈하게)
      const arms = [];
      [-1, 1].forEach(sx => { const a = grp(K, sx * 5.6 * k, 11 * k, 0.5 * k, bd);
        add(new T.SphereGeometry(1.7 * k, 14, 10), ar2, 0, 0, 0, a);
        const el = [sx * 4.2 * k, 0.6 * k, 3.6 * k], wr = [sx * 2.6 * k, -3.2 * k, 9.4 * k];
        cyl(K, 1.15 * k, 1 * k, [0, 0, 0], el, ar, a); add(new T.SphereGeometry(1.1 * k, 12, 9), ar2, el[0], el[1], el[2], a);
        cyl(K, 1 * k, 0.8 * k, el, wr, ar, a); K.noSh(cyl(K, 0.14 * k, 0.14 * k, [el[0], el[1] + 0.95 * k, el[2]], [wr[0], wr[1] + 0.8 * k, wr[2]], cy, a));
        add(new T.SphereGeometry(0.95 * k, 12, 9), ar2, wr[0], wr[1], wr[2], a); [-0.6, 0.6].forEach(d => cone(K, 0.42 * k, [wr[0] + d * k, wr[1], wr[2]], [wr[0] + d * 1.5 * k, wr[1] - 0.8 * k, wr[2] + 2.2 * k], ar2, a));
        arms.push([a, sx]); });
      // 다리 넷: 몸통 아래 짧게
      const legs = [];
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => { const l = grp(K, sx * 2.6 * k, 5.6 * k, sz * 2.2 * k, bd);
        cyl(K, 0.75 * k, 0.6 * k, [0, 0, 0], [sx * 1.6 * k, -2.6 * k, sz * 1.2 * k], ar, l);
        cyl(K, 0.6 * k, 0.35 * k, [sx * 1.6 * k, -2.6 * k, sz * 1.2 * k], [sx * 1.9 * k, -5.4 * k, sz * 1.6 * k], ar2, l);
        legs.push([l, i]); });
      anims.push(t => { bd.position.y = 0.22 * k * Math.sin(t * 1.4 + ph);
        arms.forEach(([a, sx], i) => { a.rotation.x = 0.07 * Math.sin(t * 1.1 + ph + i * 1.7); a.rotation.z = sx * 0.04 * Math.sin(t * 0.8 + ph + i); });
        legs.forEach(([l, i]) => { l.rotation.x = 0.05 * Math.sin(t * 1.4 + ph + i * 1.6); });
        domes.forEach((b, i) => { b.material.opacity = 0.65 + 0.3 * Math.abs(Math.sin(t * 2 + ph + i * 0.7)); });
        bands.forEach(b => { b.material.opacity = 0.4 + 0.25 * Math.abs(Math.sin(t * 1.5 + ph)); }); dots.forEach((d, i) => { d.material.opacity = 0.6 + 0.4 * Math.sin(t * 3 + i); }); });
      K.beast(); return { top: 16 * k, ls: 7, parts: { F: grp(K, 0, 9.2 * k, 6 * k, bd) } }; } // parts.F = 앞판 가운데(광선이 나오는 자리)
    if (/지뢰|mine/i.test(n)) { const k = Math.max(r, MINR) / 8 * 0.8, mt = S(0x4a4e56, { metalness: 0.7, roughness: 0.3 }); add(new T.SphereGeometry(2 * k, 14, 10), mt, 0, 2 * k, 0);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cone(K, 0.3 * k, [Math.cos(a) * 1.8 * k, 2 * k, Math.sin(a) * 1.8 * k], [Math.cos(a) * 3 * k, 2 * k, Math.sin(a) * 3 * k], mt); }
      const l = K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0xff2a2a, 1), 0, 4.1 * k, 0)); anims.push(t => { l.visible = Math.sin(t * 8 + ph) > 0; }); return { top: 5 * k }; }
    if (/^알라그 태엽|태엽|clockwork/i.test(n)) { const t = /벌레|bug/.test(n) ? 'bug' : /거미|spider/.test(n) ? 'spider' : /기사|knight/.test(n) ? 'knight' : /병사|soldier/.test(n) ? 'soldier' : 'servant'; return clock(K, { k: r / 8 * (t === 'spider' ? 1 : 0.95), t }); }
    if (/^발리언트|valiant/i.test(n)) return clock(K, { k: r / 8 * 1.2, t: 'knight' });

    // 극 토르당 — 성스러운 별조각 · 별똥별 문양: 떠 있는 보라 수정 + 바닥 문양 고리 (침공 4 바위와 구분)
    if (/성스러운 별조각 문양|성스러운 별똥별 문양/.test(n)) { const big = /별똥별/.test(n), k = r / (big ? 5 : 3.5), b = grp(K, 0, 0, 0);
      const cr = add(new T.OctahedronGeometry(2 * k, 0), new T.MeshStandardMaterial({ color: 0xb898ff, emissive: 0xc0a0ff, emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.1 }), 0, 5 * k, 0, b); cr.scale.y = 1.7;
      const h = K.noSh(add(new T.SphereGeometry(2.8 * k, 14, 10), glowM(0xc0a0ff, 0.2), 0, 5 * k, 0, b));
      ring(K, (big ? 5 : 3.4) * k, 0.16 * k, glowM(0xd0b8ff, 0.85), 0, 0.25, 0, b); ring(K, (big ? 3.6 : 2.4) * k, 0.1 * k, glowM(0xd0b8ff, 0.6), 0, 0.25, 0, b);
      anims.push(t => { cr.rotation.y = t * 0.8; cr.position.y = 5 * k + Math.sin(t * 2 + ph) * 0.4 * k; h.scale.setScalar(1 + 0.12 * Math.sin(t * 4 + ph)); }); return { top: 9 * k }; }
    // 침공 4 — 별조각 · 블랙홀
    if (/별조각|stardust|별똥/.test(n)) { const k = r / 8 * 5, rk = add(new T.DodecahedronGeometry(2.4 * k, 0), new T.MeshStandardMaterial({ color: new T.Color(0x4a3a30).lerp(C, 0.65), emissive: C, emissiveIntensity: 0.45, roughness: 0.85, flatShading: true }), 0, 4 * k, 0), lv = add(new T.DodecahedronGeometry(2.45 * k, 0), new T.MeshBasicMaterial({ color: C.clone().lerp(new T.Color(0xffffff), 0.25), wireframe: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }), 0, 4 * k, 0);
      const h = K.noSh(add(new T.SphereGeometry(3.6 * k, 14, 10), glowM(C.getHex(), 0.4), 0, 4 * k, 0)); lv.castShadow = false; anims.push(t => { rk.rotation.y = lv.rotation.y = t; rk.rotation.x = lv.rotation.x = t * 0.7; h.scale.setScalar(1 + 0.15 * Math.sin(t * 5 + ph)); }); return { top: 8 * k }; }
    if (/블랙홀|black hole/i.test(n)) {
      // 바닥에 뚫린 검은 소용돌이: 가운데 검은 구 + 바닥 나선 원반(여러 겹이 다른 속도로 돎) + 보라 사건의 지평선 + 빨려 드는 빛 알갱이
      const k = Math.max(r, 5) / 8 * 2.6, y = 2.4 * k;
      const core = add(new T.SphereGeometry(1.7 * k, 24, 16), new T.MeshBasicMaterial({ color: 0x000000 }), 0, y, 0);
      const rim = K.noSh(add(new T.SphereGeometry(1.95 * k, 24, 16), new T.MeshBasicMaterial({ color: 0xb070ff, transparent: true, opacity: 0.35, side: T.BackSide, blending: T.AdditiveBlending, depthWrite: false }), 0, y, 0));
      // 바닥 원반: 안쪽은 새까맣게, 바깥으로 보라 → 투명
      const pit = K.noSh(add(new T.CircleGeometry(4.2 * k, 48), new T.MeshBasicMaterial({ color: 0x07020f, transparent: true, opacity: 0.9, depthWrite: false }), 0, 0.15, 0)); pit.rotation.x = -Math.PI / 2;
      const disk = [0, 1, 2, 3].map(i => { const R = (2.2 + i * 1.05) * k, o = ring(K, R, (0.32 - i * 0.05) * k, glowM([0xe0b0ff, 0xa060ff, 0x6a3aff, 0x3a1a8a][i], 0.85 - i * 0.17), 0, 0.3 + i * 0.05, 0, null, Math.PI / 2); return o; });
      // 비스듬한 강착 원반(빛 고리)
      const acc = ring(K, 2.9 * k, 0.22 * k, glowM(0xffc6ff, 0.9), 0, y, 0, null, Math.PI / 2 + 0.35);
      const acc2 = ring(K, 3.5 * k, 0.12 * k, glowM(0x9a6aff, 0.6), 0, y, 0, null, Math.PI / 2 + 0.35);
      // 빨려 드는 빛 알갱이 14개: 바깥에서 나선으로 돌며 가운데로
      const pm = glowM(0xd8a8ff, 0.95), parts = Array.from({ length: 14 }, (_, i) => ({ m: K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 4), pm, 0, 0, 0)), o: i / 14 }));
      anims.push(t => {
        disk.forEach((d, i) => { d.rotation.z = t * (2.4 - i * 0.45) * (i % 2 ? -1 : 1); d.scale.setScalar(1 + 0.04 * Math.sin(t * 3 + i)); });
        acc.rotation.z = t * 3; acc2.rotation.z = -t * 2;
        rim.scale.setScalar(1 + 0.08 * Math.sin(t * 5 + ph)); core.scale.setScalar(1 + 0.03 * Math.sin(t * 7));
        parts.forEach(p => { const f = (t * 0.35 + p.o) % 1, R = (5 - 4.2 * f) * k, A = p.o * 6.283 + f * 9; p.m.position.set(Math.cos(A) * R, 0.6 * k + (y - 0.6 * k) * f * f, Math.sin(A) * R); p.m.scale.setScalar(1 - 0.7 * f); });
      });
      return { top: y + 3 * k }; }

    // 진성 1 — 임두구드 (독수리 머리 사자 · 번개) · 아들/딸
    if (/임두구드|imdugud/i.test(n)) { const main = !/아들|딸/.test(n), k = main ? Math.min(r, 16) / 14 * 1.55 : r / 8 * 0.85, c = main ? 0x6a4a8a : /아들/.test(n) ? 0x8a4a3a : 0x3a5a8a;
      const m = S(c, { roughness: 0.6, flatShading: false }), fe = S(new T.Color(c).offsetHSL(0, 0, 0.15).getHex(), { side: T.DoubleSide }), Q = quad(K, { k, m, bel: S(0xd8c8a8), hm: S(0x2a2420) }), bk = S(0xe8b030, { metalness: 0.3 });
      const hd = grp(K, 0, 14 * k, 6.4 * k); cyl(K, 1.6 * k, 1.2 * k, [0, -3 * k, -2 * k], [0, 0, 0], fe, hd); add(new T.SphereGeometry(1.8 * k, 12, 9), S(0xece4d4, { flatShading: false }), 0, 0.4 * k, 0.4 * k, hd);
      cone(K, 0.8 * k, [0, 0.3 * k, 1.8 * k], [0, -0.8 * k, 3.6 * k], bk, hd); [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.3 * k, 6, 5), eyeM(0xffe040), sx * 0.9 * k, 0.9 * k, 1.4 * k, hd); for (let i = 0; i < 3; i++) cone(K, 0.3 * k, [sx * 0.6 * k, 1.6 * k, (-0.2 - i * 0.5) * k], [sx * (1 + i * 0.4) * k, (3 - i * 0.3) * k, (-1.6 - i * 0.6) * k], fe, hd); });
      [-1, 1].forEach(sx => K.wing(sx, sx * 2.4 * k, 13 * k, -0.5 * k, (main ? 15 : 10) * k, fe, m, 1.8));
      const tg = grp(K, ...Q.rump); for (let i = 0; i < 5; i++) { const f = add(new T.BoxGeometry(0.6 * k, 0.2 * k, 6 * k), fe, (i - 2) * 0.7 * k, -1 * k, -3 * k, tg); f.rotation.y = (i - 2) * 0.2; f.rotation.x = 0.4; } anims.push(t => { tg.rotation.x = 0.1 * Math.sin(t * 1.3 + ph); hd.rotation.y = 0.2 * Math.sin(t * 0.7 + ph); });
      if (main) { const bolts = [0, 1, 2, 3, 4, 5].map(i => K.noSh(add(new T.BoxGeometry(0.2 * k, 4 * k, 0.2 * k), glowM(0xd8b0ff, 0.95), 0, 0, 0))); anims.push(t => bolts.forEach((b, i) => { const a = i * 1.05 + Math.floor(t * 6) * 0.9; b.position.set(Math.cos(a) * 6 * k, (8 + (i % 3) * 3) * k, Math.sin(a) * 6 * k - 1 * k); b.rotation.z = Math.sin(a * 3) * 0.8; b.visible = Math.sin(t * 17 + i * 2.3) > 0.2; })); }
      K.beast(); return { top: 18 * k, ls: main ? 7 : undefined }; }
    // 진성 2 — 칼리야: 기계 몸통에서 솟은 머리 셋 (용 · 뱀 머리)
    if (/칼리야|kaliya/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.65, mt = S(0x4a6a5a, { metalness: 0.6, roughness: 0.35 }), dk = S(0x2a3430, { metalness: 0.6 }), gl = glowM(0x6affc0, 0.9), P = a => sc(k, a);
      const bd = add(new T.SphereGeometry(6 * k, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mt, 0, 2 * k, -2 * k); bd.scale.set(1, 0.9, 1.3); add(new T.CylinderGeometry(6.2 * k, 6.6 * k, 2 * k, 18), dk, 0, 1 * k, -2 * k).scale.z = 1.3;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.noSh(add(new T.BoxGeometry(0.4 * k, 0.4 * k, 2 * k), gl, Math.cos(a) * 6.3 * k, 1.4 * k, Math.sin(a) * 7.8 * k - 2 * k)).rotation.y = -a; }
      const core = K.noSh(add(new T.SphereGeometry(1.6 * k, 12, 9), gl, 0, 6 * k, 3.4 * k));
      const heads = {}; // 머리 셋: 칼리야 자신 기준 L(왼) · C(가운데) · R(오른) → 공략 3D part · beam 이 씀
      const nk = [-1, 0, 1].map(i => { const ng = grp(K, i * 3 * k, 6 * k, 1 * k); const pts = [[0, 0, 0], P([i * 1.6, 5, 1]), P([i * 2.6, 9.5, 2.4]), P([i * 2.6, 12.5, 4.4])]; const sg = K.chain(pts, 1.6 * k, 1 * k, mt, ng);
        sg.forEach((s, j) => { if (j % 2 === 0) { const rr = add(new T.TorusGeometry(s.geometry.parameters.radius * 1.05, 0.15 * k, 5, 12), dk, s.position.x, s.position.y, s.position.z, ng); rr.rotation.x = Math.PI / 2; } });
        const h = grp(K, i * 2.6 * k, 13 * k, 5.6 * k, ng); heads[i < 0 ? 'R' : i > 0 ? 'L' : 'C'] = grp(K, 0, 0, 2 * k, h); add(new T.BoxGeometry(2.2 * k, 1.5 * k, 3.4 * k), mt, 0, 0, 0, h); add(new T.BoxGeometry(1.8 * k, 0.6 * k, 3 * k), dk, 0, -1 * k, 0.4 * k, h);
        [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.3 * k, 6, 5), gl, sx * 0.8 * k, 0.4 * k, 1.4 * k, h)); cone(K, 0.3 * k, [sx * 0.7 * k, 0.6 * k, -1 * k], [sx * 1.4 * k, 1.8 * k, -2.8 * k], dk, h); }); return ng; });
      anims.push(t => { nk.forEach((ng, i) => { ng.rotation.z = 0.12 * Math.sin(t * 1.1 + i * 2.1 + ph); ng.rotation.x = 0.1 * Math.sin(t * 0.9 + i * 1.3 + ph); }); core.scale.setScalar(0.85 + 0.2 * Math.sin(t * 3)); });
      K.beast(); return { top: 22 * k, ls: 7, parts: heads }; }
    // 진성 3 — 벤누 · 피닉스 에기 (피닉스 모형을 빌려 작게) · 칠흑/홍련의 불꽃
    if (/^피닉스$|^phoenix$/i.test(n)) return K.alias('피닉스', r, 0xd8401a);
    if (/벤누|bennu/i.test(n)) return K.alias('피닉스', r * 0.75, 0xff8a2a);
    if (/피닉스 에기|phoenix-egi/i.test(n)) return K.alias('피닉스', r * 0.6, 0xff6a3a);
    if (/칠흑의 불꽃|blackfire/i.test(n)) return orb(K, { R: r * 0.55, c: 0x8a3aff, dark: 1, flame: 1 });
    if (/홍련의 불꽃|redfire/i.test(n)) return orb(K, { R: r * 0.55, c: 0xff5a20, flame: 1 });
    // 진성 4 — 어둠의 에테르
    if (/어둠의 에테르|dark aether/i.test(n)) return orb(K, { R: r * 0.5, c: 0x7a3aff, dark: 1, ring: 1 });
    // 절 바하무트 — 구슬 · 기둥
    if (/^구슬$|^빛의 구슬|^어둠의 구슬/.test(n)) return orb(K, { R: r * 0.5, c: /어둠/.test(n) ? 0x7a3aff : 0xfff0a0, ring: 1 });
    if (/^기둥$/.test(n)) { const k = r / 8, st = S(0x6a6a78, { roughness: 0.8 }), h = 14 * k; add(new T.CylinderGeometry(1.8 * k, 2.2 * k, h, 8), st, 0, h / 2, 0); add(new T.CylinderGeometry(2.6 * k, 2.6 * k, 1 * k, 8), st, 0, 0.5 * k, 0); add(new T.CylinderGeometry(2.4 * k, 1.9 * k, 1 * k, 8), st, 0, h, 0);
      const rn = [0, 1, 2].map(i => K.noSh(add(new T.TorusGeometry(2.05 * k, 0.12 * k, 5, 16), glowM(0x6ad0ff, 0.8), 0, (3 + i * 4) * k, 0))); rn.forEach(q => { q.rotation.x = Math.PI / 2; }); anims.push(t => rn.forEach((q, i) => { q.material.opacity = 0.4 + 0.4 * Math.sin(t * 3 - i + ph); })); return { top: h + 1 * k }; }
    return 0;
  });

  // ═════════ 크리스탈 타워 (고대인의 미궁 · 시르쿠스 탑 · 어둠의 세계)
  window.JamMD.raid(function ct(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.55, flatShading: true });
    // 여러 머리 용 · 개 머리 공용: 목 사슬 + 머리
    const heads = (list, m, k, eye, kind) => list.map(([x, y, z, a]) => { const ng = grp(K, x * k, y * k, z * k);
      K.chain([[0, 0, 0], [Math.sin(a) * 1.6 * k, 3 * k, 1.4 * k], [Math.sin(a) * 2.6 * k, 5.6 * k, 3.2 * k]], (kind === 'dog' ? 1.6 : 1.3) * k, (kind === 'dog' ? 1.4 : 0.9) * k, m, ng);
      const h = grp(K, Math.sin(a) * 2.8 * k, 6.2 * k, 4 * k, ng), sk = add(new T.SphereGeometry(1.6 * k, 12, 9), m, 0, 0, 0, h); sk.scale.set(1, 0.85, 1.15);
      add(new T.BoxGeometry(1.4 * k, (kind === 'dog' ? 1.2 : 0.9) * k, 2.6 * k), m, 0, -0.3 * k, 1.8 * k, h); const jw = add(new T.BoxGeometry(1.2 * k, 0.4 * k, 2.2 * k), m, 0, -1.1 * k, 1.6 * k, h); jw.rotation.x = 0.25;
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.28 * k, 6, 5), eyeM(eye), sx * 0.75 * k, 0.4 * k, 1.1 * k, h);
        if (kind === 'dog') { const e = add(new T.ConeGeometry(0.5 * k, 1.6 * k, 4), m, sx * 0.9 * k, 1.4 * k, -0.2 * k, h); e.rotation.z = -sx * 0.3; } else cone(K, 0.3 * k, [sx * 0.7 * k, 0.8 * k, -0.6 * k], [sx * 1.2 * k, 1.6 * k, -2.6 * k], S(0xd8d0c0), h);
        for (let i = 0; i < 3; i++) cone(K, 0.1 * k, [sx * 0.5 * k, -0.7 * k, (2.2 + i * 0.4) * k], [sx * 0.5 * k, -1.1 * k, (2.2 + i * 0.4) * k], S(0xf4f0e4), h); });
      anims.push(t => { ng.rotation.z = 0.12 * Math.sin(t * 1.1 + a * 3 + ph); ng.rotation.x = 0.1 * Math.sin(t * 0.9 + a * 2 + ph); jw.rotation.x = 0.2 + 0.2 * Math.max(0, Math.sin(t * 1.6 + a * 4)); }); return ng; });

    // 고대인의 미궁 — 해골 드래곤: 뼈만 남은 용 (갈비뼈 · 찢어진 날개막 · 보라 눈빛)
    if (/해골 드래곤|bone dragon/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.8, bn = S(0xd8d0b8, { roughness: 0.7 }), out = wyrm(K, { k, m: bn, bel: S(0x3a3040), hm: S(0x8a8070), wm: ghostM(0x6a5a7a), bm: bn, eye: 0xb070ff, core: 0x8a3aff, span: 16 });
      for (let i = 0; i < 6; i++) { const z = 3.8 - i * 1.5, R = (4.6 - Math.abs(z + 0.5) * 0.25) * k; const rb = K.add(new T.TorusGeometry(R, 0.28 * k, 5, 16, Math.PI * 1.15), bn, 0, 10.6 * k, z * k); rb.rotation.set(0, Math.PI / 2, Math.PI * 0.43); rb.scale.set(1, 0.9, 1); }
      const mist = K.noSh(add(new T.CircleGeometry(10 * k, 32), glowM(0x6a3a9a, 0.25), 0, 0.3, 0)); mist.rotation.x = -Math.PI / 2; return out; }
    if (/플래티널|platinal/i.test(n)) { const k = r / 8 * 1.7, bn = S(0xe0d8c4, { roughness: 0.6 }), b = grp(K, 0, 6 * k, 0);
      const sk = add(new T.SphereGeometry(2 * k, 14, 10), bn, 0, 0, 0, b); sk.scale.set(1, 0.9, 1.2); add(new T.BoxGeometry(1.8 * k, 1 * k, 2 * k), bn, 0, -1.2 * k, 1.2 * k, b);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.55 * k, 8, 6), eyeM(0x100810), sx * 0.75 * k, 0.2 * k, 1.85 * k, b); K.noSh(add(new T.SphereGeometry(0.25 * k, 6, 5), glowM(0xb070ff, 1), sx * 0.75 * k, 0.2 * k, 2.2 * k, b)); cone(K, 0.35 * k, [sx * 1.2 * k, 1 * k, -0.4 * k], [sx * 2.2 * k, 2.6 * k, -1.6 * k], bn, b); });
      for (let i = 0; i < 4; i++) add(new T.SphereGeometry(0.6 * k * (1 - i * 0.15), 8, 6), bn, 0, -1.2 * k - i * 0.9 * k, -1.2 * k - i * 0.7 * k, b); // 등뼈 꼬리
      const fl = K.noSh(add(new T.ConeGeometry(1.6 * k, 4 * k, 12, 1, true), glowM(0x8a4aff, 0.25), 0, -2.4 * k, 0, b)); fl.rotation.x = Math.PI;
      anims.push(t => { b.position.y = 6 * k + Math.sin(t * 2 + ph) * 0.8 * k; b.rotation.y = 0.3 * Math.sin(t * 0.8 + ph); }); K.beast(1); return { top: 10 * k }; }
    // 타나토스: 가면 쓴 두건 망령 · 휘날리는 망토 · 손에 낫
    if (/타나토스|thanatos/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.7, cl = ghostM(0x2a1a3a), dk = S(0x1a1020, { side: T.DoubleSide, flatShading: false }), mk = S(0xe8e0d0, { roughness: 0.3 }), b = grp(K, 0, 0, 0);
      const rb = add(new T.ConeGeometry(5 * k, 14 * k, 16, 1, true), dk, 0, 11 * k, 0, b); rb.rotation.x = Math.PI; void rb;
      const tat = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, q = add(new T.ConeGeometry(1.1 * k, 4 * k, 4), cl, Math.cos(a) * 4.4 * k, 3 * k, Math.sin(a) * 4.4 * k, b); q.rotation.x = Math.PI; tat.push(q); }
      const hd = add(new T.SphereGeometry(3 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), dk, 0, 19 * k, -0.4 * k, b); hd.rotation.x = 0.3;
      const ms = add(new T.SphereGeometry(1.8 * k, 14, 10, 0, Math.PI), mk, 0, 18.4 * k, 1 * k, b); ms.rotation.y = -Math.PI / 2; ms.scale.set(0.5, 1.25, 1);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0xff3040, 1), sx * 0.7 * k, 18.8 * k, 1.95 * k, b)); const ar = grp(K, sx * 3.4 * k, 15 * k, 0, b); const sl = add(new T.ConeGeometry(1.2 * k, 6 * k, 8, 1, true), dk, 0, -2.4 * k, 1 * k, ar); sl.rotation.x = -0.4; void sl;
        add(new T.SphereGeometry(0.6 * k, 8, 6), S(0xc8c0d8), 0, -5.4 * k, 2.4 * k, ar); anims.push(t => { ar.rotation.x = -0.3 + 0.2 * Math.sin(t * 1.3 + sx + ph); }); });
      const sy = grp(K, 3.4 * k, 9.6 * k, 2.4 * k, b); cyl(K, 0.25 * k, 0.25 * k, [0, -6 * k, 0], [0, 12 * k, 0], S(0x3a2a20), sy); const bl = add(new T.TorusGeometry(4 * k, 0.4 * k, 4, 18, Math.PI * 0.6), S(0xd0d4e0, { metalness: 0.8, roughness: 0.2 }), -3 * k, 10 * k, 0, sy); bl.scale.y = 0.6;
      anims.push(t => { b.position.y = Math.sin(t * 1.4 + ph) * 0.8 * k; tat.forEach((q, i) => { q.rotation.z = 0.3 * Math.sin(t * 2.2 + i); }); });
      K.beast(1); return { top: 23 * k, ls: 7 }; }
    if (/마법 항아리|magic pot/i.test(n)) { const k = r / 8 * 1.7, cr = S(0xc8b48a, { flatShading: false, roughness: 0.5 }), b = grp(K, 0, 0, 0);
      const jar = add(new T.SphereGeometry(3.4 * k, 18, 12), cr, 0, 3.6 * k, 0, b); jar.scale.y = 1.05; add(new T.CylinderGeometry(1.8 * k, 2.2 * k, 2 * k, 16), cr, 0, 7.2 * k, 0, b); add(new T.TorusGeometry(1.9 * k, 0.4 * k, 8, 18), cr, 0, 8.2 * k, 0, b).rotation.x = Math.PI / 2;
      [0, 1].forEach(i => K.noSh(add(new T.TorusGeometry(3.3 * k, 0.12 * k, 5, 24), S(0x8a4a2a), 0, (2.4 + i * 2.4) * k, 0, b)).rotation.x = Math.PI / 2);
      add(new T.CircleGeometry(1.7 * k, 16), eyeM(0x0a0806), 0, 8.4 * k, 0, b).rotation.x = -Math.PI / 2;
      const ey = [-1, 1].map(sx => { const e = add(new T.SphereGeometry(0.5 * k, 8, 6), eyeM(0xfff0a0), sx * 0.6 * k, 8.6 * k, 0.4 * k, b); return e; });
      anims.push(t => { const q = Math.sin(t * 3 + ph); b.rotation.z = 0.08 * q; ey.forEach(e => { e.position.y = 8.2 * k + Math.max(0, Math.sin(t * 1.2 + ph)) * 0.9 * k; }); }); return { top: 10 * k }; }
    // 대왕 베히모스: 보라 거구 · 말린 큰 뿔 · 갈기 · 긴 꼬리
    if (/베히모스|behemoth/i.test(n)) { const k = Math.min(r, 18) / 14 * 1.8, m = S(0x5a3a7a, { roughness: 0.6, flatShading: false }), mn = S(0x2a1a3a, { roughness: 0.9 }), hn = S(0xe0d4b8, { roughness: 0.4 });
      const Q = quad(K, { k, m, bel: S(0x8a6aa0), hm: S(0x2a2420) });
      for (let i = 0; i < 7; i++) cone(K, 0.9 * k, [0, (12.2 - i * 0.2) * k, (3 - i * 1.4) * k], [0, (14.6 - i * 0.3) * k, (2.2 - i * 1.4) * k], mn);
      const hd = grp(K, 0, 11.5 * k, 6.4 * k); add(new T.SphereGeometry(2.4 * k, 12, 9), mn, 0, 0.5 * k, -0.8 * k, hd); add(new T.SphereGeometry(1.8 * k, 12, 9), m, 0, 0, 0.6 * k, hd); add(new T.BoxGeometry(2.2 * k, 1.4 * k, 2.4 * k), m, 0, -0.5 * k, 2 * k, hd);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.3 * k, 6, 5), eyeM(0xff4040), sx * 0.9 * k, 0.5 * k, 2 * k, hd); const h = add(new T.TorusGeometry(1.8 * k, 0.5 * k, 8, 16, Math.PI * 1.3), hn, sx * 1.7 * k, 1.4 * k, -0.6 * k, hd); h.rotation.set(0, sx * Math.PI / 2, -Math.PI * 0.2);
        cone(K, 0.3 * k, [sx * 0.7 * k, -1.2 * k, 3 * k], [sx * 0.9 * k, 0.2 * k, 3.4 * k], hn, hd); });
      const tg = grp(K, ...Q.rump); K.chain([[0, 0, 0], sc(k, [0, -1, -3]), sc(k, [1, -3, -6]), sc(k, [2, -4, -9])], 1.1 * k, 0.5 * k, m, tg); add(new T.SphereGeometry(1.2 * k, 8, 6), mn, 2 * k, -4 * k, -9.4 * k, tg);
      anims.push(t => { hd.rotation.x = 0.08 * Math.sin(t * 1.2 + ph); tg.rotation.y = 0.3 * Math.sin(t * 0.8 + ph); });
      K.beast(); return { top: 16 * k, ls: 7 }; }
    if (/혜성|comet|meteor/i.test(n) && !(n === '혜성' && K.col === '#7a7480')) { const k = r / 8 * (/혜성/.test(n) ? 2.2 : 1), y = 6 * k / (/혜성/.test(n) ? 1.8 : 1), rk = add(new T.DodecahedronGeometry(2.2 * k, 0), S(0x4a4860, { roughness: 0.9 }), 0, y, 0), lv = add(new T.DodecahedronGeometry(2.25 * k, 0), new T.MeshBasicMaterial({ color: 0x6ab0ff, wireframe: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }), 0, y, 0);
      const tr = K.noSh(add(new T.ConeGeometry(2.4 * k, 9 * k, 14, 1, true), glowM(0x8ac8ff, 0.3), 0, y + 5 * k, 0)); const h = K.noSh(add(new T.SphereGeometry(3.2 * k, 14, 10), glowM(0xa0d8ff, 0.25), 0, y, 0)); lv.castShadow = false;
      anims.push(t => { rk.rotation.y = lv.rotation.y = t * 1.5; rk.rotation.x = lv.rotation.x = t; h.scale.setScalar(1 + 0.15 * Math.sin(t * 6 + ph)); tr.material.opacity = 0.2 + 0.1 * Math.sin(t * 8); }); return { top: y + 9 * k }; }
    // 티탄 (아틀라스 거인): 하늘을 떠받친 갑옷 거인
    if (/^티탄|atlas/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.45, st = S(0x7a7468, { roughness: 0.85 }), gd = S(0xc8a050, { metalness: 0.6, roughness: 0.35 });
      const H = humanoid(K, { k, m: st, tr: gd, sk: st, chest: st, pad: 1.6 }), h = H.head;
      add(new T.CylinderGeometry(1.6 * k, 1.5 * k, 2.6 * k, 8), gd, h[0], h[1] + 0.3 * k, h[2]); K.noSh(add(new T.BoxGeometry(1.8 * k, 0.3 * k, 0.3 * k), glowM(0x6ad0ff, 0.95), h[0], h[1], h[2] + 1.45 * k));
      for (let i = 0; i < 4; i++) K.noSh(add(new T.BoxGeometry(0.3 * k, 3 * k, 0.1 * k), glowM(0x6ad0ff, 0.7), (i - 1.5) * 1 * k, 12 * k, 2.2 * k));
      K.beast(); return { top: H.top + 1 * k, ls: 7 }; }

    // 시르쿠스 탑 — 요염한 스킬라: 떠 있는 마녀 · 지팡이 · 발밑 마법진
    if (/스킬라|scylla/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.5, dr = S(0x6a1a3a, { flatShading: false, side: T.DoubleSide }), sk = S(0xf0dcd0, { flatShading: false }), gd = S(0xe0b84a, { metalness: 0.7, roughness: 0.3 }), b = grp(K, 0, 2 * k, 0);
      const H = humanoid(K, { k, m: dr, sk, tr: gd, chest: dr, robe: dr, pad: 0.8, arm: sk }); void H; const h = H.head;
      for (let i = 0; i < 6; i++) cyl(K, 0.4 * k, 0.15 * k, [h[0] + (i - 2.5) * 0.4 * k, h[1] + 0.8 * k, h[2] - 0.6 * k], [h[0] + (i - 2.5) * 0.8 * k, h[1] - 7 * k, h[2] - 1.6 * k], S(0xe8d8a0, { flatShading: false }));
      const hr = H.hands[1]; cyl(K, 0.2 * k, 0.2 * k, [hr[0], 0.2 * k, hr[2]], [hr[0], hr[1] + 6 * k, hr[2]], gd); const gm = K.noSh(add(new T.OctahedronGeometry(0.9 * k, 0), glowM(0xff5aa0, 0.95), hr[0], hr[1] + 7 * k, hr[2]));
      const mc = K.noSh(add(new T.RingGeometry(5 * k, 5.6 * k, 6), glowM(0xff6ab0, 0.7), 0, 0.4, 0)); mc.rotation.x = -Math.PI / 2; const mc2 = K.noSh(add(new T.RingGeometry(3.4 * k, 3.7 * k, 48), glowM(0xff6ab0, 0.6), 0, 0.45, 0)); mc2.rotation.x = -Math.PI / 2;
      void b; anims.push(t => { mc.rotation.z = t * 0.6; gm.rotation.y = t * 2; gm.scale.setScalar(0.85 + 0.25 * Math.sin(t * 4 + ph)); }); K.beast(); return { top: H.top + 1 * k, ls: 7 }; }
    if (/번개 기둥/.test(n)) { const k = r / 8, cr = add(new T.CylinderGeometry(1 * k, 1.4 * k, 12 * k, 6), lit(0xb08aff, 0.8), 0, 6 * k, 0), h = K.noSh(add(new T.CylinderGeometry(2.2 * k, 2.2 * k, 13 * k, 12, 1, true), glowM(0xd0b0ff, 0.2), 0, 6.5 * k, 0));
      const bz = [0, 1, 2, 3].map(i => K.noSh(add(new T.BoxGeometry(0.15 * k, 3 * k, 0.15 * k), glowM(0xffffff, 0.95), 0, 0, 0))); void cr;
      anims.push(t => { h.material.opacity = 0.12 + 0.12 * Math.abs(Math.sin(t * 9)); bz.forEach((z, i) => { const a = Math.floor(t * 8) * 1.7 + i * 1.57; z.position.set(Math.cos(a) * 1.8 * k, (2 + ((i * 3.1 + Math.floor(t * 8)) % 9)) * k, Math.sin(a) * 1.8 * k); z.rotation.z = Math.sin(a * 5); z.visible = Math.sin(t * 23 + i * 2) > 0; }); }); return { top: 13 * k }; }
    // 불괴의 수호자 (글라시아 라볼라스): 알라그 기계 짐승 · 붉은 눈 · 등 톱니 · 꼬리 포신
    if (/불괴의 수호자|glasya/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.55, mt = S(0x6a6e78, { metalness: 0.75, roughness: 0.3 }), dk = S(0x2e3036, { metalness: 0.6 }), gl = glowM(0xff3a2a, 0.95), bl = glowM(0x5ad0ff, 0.8);
      const Q = quad(K, { k, m: mt, bel: dk, hm: dk }); for (let i = 0; i < 4; i++) K.noSh(add(new T.BoxGeometry(5.2 * k, 0.2 * k, 0.3 * k), bl, 0, 8 * k, (2 - i * 2) * k));
      const hd = grp(K, 0, 12 * k, 6.6 * k); add(new T.BoxGeometry(3.2 * k, 2.4 * k, 3.6 * k), mt, 0, 0, 0, hd); add(new T.BoxGeometry(2.6 * k, 0.8 * k, 3 * k), dk, 0, -1.4 * k, 0.6 * k, hd);
      [-1, 1].forEach(sx => { K.noSh(add(new T.BoxGeometry(0.8 * k, 0.35 * k, 0.3 * k), gl, sx * 0.9 * k, 0.4 * k, 1.85 * k, hd)); cone(K, 0.4 * k, [sx * 1.2 * k, 1.2 * k, -0.6 * k], [sx * 1.8 * k, 3.4 * k, -2 * k], dk, hd); });
      cyl(K, 1.3 * k, 1 * k, [0, 10.5 * k, 3.6 * k], [0, 12 * k, 5.4 * k], dk);
      const gg = grp(K, 0, 13.6 * k, -1.5 * k); ring(K, 2.6 * k, 0.5 * k, mt, 0, 0, 0, gg, 0); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(new T.BoxGeometry(0.8 * k, 0.8 * k, 0.6 * k), mt, Math.cos(a) * 3.1 * k, Math.sin(a) * 3.1 * k, 0, gg).rotation.z = a; } gg.rotation.y = Math.PI / 2;
      const tg = grp(K, ...Q.rump); cyl(K, 0.9 * k, 0.7 * k, [0, 0, 0], [0, 4 * k, -4 * k], mt, tg); cyl(K, 1 * k, 1 * k, [0, 4 * k, -4 * k], [0, 6.5 * k, -1.5 * k], dk, tg); K.noSh(add(new T.CircleGeometry(0.7 * k, 12), gl, 0, 6.6 * k, -1.3 * k, tg)).rotation.x = -0.8;
      anims.push(t => { gg.children.forEach(() => 0); gg.rotation.x = t * 1.2; hd.rotation.y = 0.2 * Math.sin(t * 0.7 + ph); tg.rotation.y = 0.25 * Math.sin(t * 0.9 + ph); });
      K.beast(); return { top: 17 * k, ls: 7 }; }
    // 천재 아몬: 높은 모자 · 지팡이 · 둘레 마법 구슬
    if (/아몬|amon/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.4, rb = S(0x3a2a5a, { flatShading: false, side: T.DoubleSide }), gd = S(0xe0b84a, { metalness: 0.7, roughness: 0.3 }), sk = S(0xd8c0a8, { flatShading: false });
      const H = humanoid(K, { k, m: rb, sk, tr: gd, robe: rb, pad: 1.1 }), h = H.head; const hat = add(new T.ConeGeometry(1.8 * k, 6 * k, 10), rb, h[0], h[1] + 3.4 * k, h[2] - 0.4 * k); hat.rotation.x = -0.25; add(new T.CylinderGeometry(3 * k, 3 * k, 0.25 * k, 16), rb, h[0], h[1] + 0.6 * k, h[2]);
      add(new T.ConeGeometry(1 * k, 2.6 * k, 8), S(0xe8e8e8), h[0], h[1] - 1.6 * k, h[2] + 1 * k).rotation.x = Math.PI + 0.3; // 수염
      const hr = H.hands[1]; cyl(K, 0.22 * k, 0.18 * k, [hr[0], 0.2 * k, hr[2]], [hr[0], hr[1] + 7 * k, hr[2]], S(0x5a3a20)); ring(K, 0.9 * k, 0.2 * k, gd, hr[0], hr[1] + 7.6 * k, hr[2], null, 0);
      const os = [0, 1, 2].map(i => K.noSh(add(new T.SphereGeometry(0.7 * k, 10, 8), glowM([0xff6a3a, 0x6ad0ff, 0xb08aff][i], 0.9), 0, 0, 0)));
      anims.push(t => os.forEach((o, i) => { const a = t * 1.5 + i * 2.09; o.position.set(Math.cos(a) * 5 * k, (12 + Math.sin(t * 2 + i) * 1.2) * k, Math.sin(a) * 5 * k); })); K.beast(); return { top: H.top + 6 * k, ls: 7 }; }
    // 시황제 잔데: 거대한 알라그 황제 · 가면 투구 · 망토 · 빛나는 가슴 무늬
    if (/잔데|xande/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.75, ar = S(0x2e2a3a, { metalness: 0.55, roughness: 0.35 }), gd = S(0xd0a848, { metalness: 0.75, roughness: 0.25 }), gl = glowM(0xff6a4a, 0.9);
      const H = humanoid(K, { k, m: ar, tr: gd, sk: gd, chest: ar, pad: 1.8 }), h = H.head;
      add(new T.CylinderGeometry(1.5 * k, 1.7 * k, 2.6 * k, 10), gd, h[0], h[1], h[2]); for (let i = 0; i < 5; i++) cone(K, 0.3 * k, [(i - 2) * 0.6 * k, h[1] + 1.2 * k, h[2] - 0.3 * k], [(i - 2) * 1.2 * k, h[1] + (3.6 - Math.abs(i - 2) * 0.6) * k, h[2] - 1 * k], gd);
      [-1, 1].forEach(sx => K.noSh(add(new T.BoxGeometry(0.5 * k, 0.2 * k, 0.2 * k), gl, sx * 0.55 * k, h[1] + 0.1 * k, h[2] + 1.5 * k)));
      const sg = K.noSh(add(new T.RingGeometry(1 * k, 1.5 * k, 3), gl, 0, 12.4 * k, 2.15 * k)); const cp = add(new T.PlaneGeometry(7 * k, 13 * k), mem(0x7a1020), 0, 8.4 * k, -2 * k); cp.rotation.x = 0.1;
      [-1, 1].forEach(sx => { const pd = add(new T.ConeGeometry(1.8 * k, 2.4 * k, 6), gd, sx * 2.9 * k, 15.2 * k, 0); pd.rotation.z = -sx * 0.9; });
      const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.9 * k, 11 * k, 0.25 * k), S(0xe8ecf4, { metalness: 0.8, roughness: 0.15 }), hr, [hr[0] + 0.5 * k, hr[1] + 11 * k, hr[2] + 2.2 * k]);
      anims.push(t => { sg.rotation.z = t; cp.rotation.x = 0.1 + 0.06 * Math.sin(t * 1.3 + ph); }); K.beast(); return { top: H.top + 3 * k, ls: 7 }; }

    // 어둠의 세계 — 앙그라 마이뉴: 떠 있는 거대한 얼굴 덩어리 · 눈 여럿
    if (/앙그라 마이뉴|angra/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.7, fl = S(0x4a3a5a, { roughness: 0.5, flatShading: false }), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(7 * k, 20, 14), fl, 0, 14 * k, 0, b); bd.scale.set(1.1, 0.95, 0.85);
      const mo = add(new T.TorusGeometry(2.6 * k, 0.7 * k, 8, 20, Math.PI), S(0x2a1020), 0, 11 * k, 5.4 * k, b); mo.rotation.z = Math.PI; add(new T.SphereGeometry(2.4 * k, 12, 8), eyeM(0x0a0408), 0, 10.4 * k, 5 * k, b).scale.set(1, 0.4, 0.4);
      const eyes = [[-2.6, 15.8, 5.4, 1.3], [2.6, 15.8, 5.4, 1.3], [0, 18.6, 4.4, 0.9], [-4.8, 13, 3.6, 0.7], [4.8, 13, 3.6, 0.7], [-3, 19.4, 2.6, 0.6], [3.2, 19, 2.6, 0.6]].map(([x, y, z, rr]) => { add(new T.SphereGeometry(rr * k, 10, 8), S(0xf0e8d0), x * k, y * k, z * k, b); return add(new T.SphereGeometry(rr * 0.5 * k, 8, 6), eyeM(0xff2a2a), x * k, y * k, (z + rr * 0.7) * k, b); });
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; cone(K, 0.8 * k, [Math.cos(a) * 6 * k, (8 + Math.sin(a * 2)) * k, Math.sin(a) * 5 * k], [Math.cos(a) * 9 * k, (4 + Math.sin(a * 2)) * k, Math.sin(a) * 7 * k], fl, b); }
      const au = K.noSh(add(new T.SphereGeometry(8.6 * k, 16, 12), glowM(0x6a2a8a, 0.12), 0, 14 * k, 0, b));
      anims.push(t => { b.position.y = Math.sin(t * 1.2 + ph) * 1 * k; eyes.forEach((e, i) => { e.position.x += Math.sin(t * 2 + i) * 0.004 * k; e.visible = Math.sin(t * 0.7 + i * 1.9) > -0.9; }); au.scale.setScalar(1 + 0.05 * Math.sin(t * 2)); });
      K.beast(); return { top: 22 * k, ls: 7 }; }
    // 다섯머리 드래곤 (티아마트형): 큰 몸통 + 머리 다섯
    if (/다섯머리|five-headed/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.6, cols = [0xc03020, 0x3a7ac0, 0x3a9a4a, 0xe0c040, 0x3a3a4a], m = S(0x5a4a3a, { roughness: 0.55 });
      const tor = add(new T.SphereGeometry(6 * k, 18, 12), m, 0, 9 * k, -2 * k); tor.scale.set(1.1, 0.8, 1.35);
      [-1, 1].forEach(sx => [3, -6].forEach(z => { cyl(K, 1.6 * k, 1.2 * k, [sx * 4.4 * k, 8 * k, z * k], [sx * 5 * k, 1 * k, (z + 0.6) * k], m); add(new T.SphereGeometry(1.4 * k, 8, 6), m, sx * 5 * k, 0.7 * k, (z + 1.2) * k).scale.set(1, 0.5, 1.4); }));
      [-1, 1].forEach(sx => K.wing(sx, sx * 4 * k, 13 * k, -2 * k, 14 * k, mem(0x3a2a24), m, 1.6));
      const tg = grp(K, 0, 8 * k, -9 * k); K.chain([[0, 0, 0], sc(k, [0, -3, -5]), sc(k, [3, -6, -9])], 2.2 * k, 0.4 * k, m, tg); anims.push(t => { tg.rotation.y = 0.25 * Math.sin(t * 0.8 + ph); });
      const hk = k * 1.55, hs = heads([[-3.6, 11, 3, -0.9], [-1.8, 12.5, 4, -0.4], [0, 13, 4.4, 0], [1.8, 12.5, 4, 0.4], [3.6, 11, 3, 0.9]].map(([x, y, z, a]) => [x * k / hk * 1.9, y * k / hk, z * k / hk, a * 1.2]), m, hk, 0xffe040);
      hs.forEach((h, i) => h.traverse(x => { if (x.isMesh && x.material === m) x.material = S(cols[i], { roughness: 0.5 }); }));
      K.beast(); return { top: 28 * k, ls: 7 }; }
    // 케르베로스: 머리 셋 달린 거대한 개 · 쇠사슬 목줄
    if (/케르베로스|cerberus/i.test(n)) { const k = Math.min(r, 18) / 14 * 1.7, m = S(0x3a2a2a, { roughness: 0.7, flatShading: false }), Q = quad(K, { k, m, bel: S(0x5a3a30), hm: S(0x1a1414) });
      heads([[-2.2, 10.5, 4, -0.6], [0, 11.5, 4.8, 0], [2.2, 10.5, 4, 0.6]], m, k, 0xff6a20, 'dog');
      const ch = S(0x8a8a96, { metalness: 0.8, roughness: 0.3 }); for (let i = 0; i < 3; i++) ring(K, 1.9 * k, 0.3 * k, ch, (i - 1) * 2.2 * k, (11.2 + (i === 1 ? 1 : 0)) * k, (4.6 + (i === 1 ? 0.8 : 0)) * k, null, Math.PI / 2 - 0.5);
      for (let i = 0; i < 6; i++) cone(K, 0.6 * k, [0, 12 * k, (1 - i * 1.3) * k], [0, 14 * k, (0.4 - i * 1.3) * k], S(0x1a1010));
      const tg = grp(K, ...Q.rump); K.chain([[0, 0, 0], sc(k, [0, 2, -3]), sc(k, [0, 4, -4])], 0.9 * k, 0.4 * k, m, tg); const fl = K.noSh(add(new T.ConeGeometry(1 * k, 3 * k, 8), glowM(0xff6a20, 0.7), 0, 5.2 * k, -4.2 * k, tg));
      anims.push(t => { tg.rotation.z = 0.3 * Math.sin(t * 3 + ph); fl.scale.set(1, 0.8 + 0.3 * Math.sin(t * 9), 1); });
      K.beast(); return { top: 19 * k, ls: 7 }; }
    if (/위액|gastric/i.test(n)) { const k = r / 8, pd = K.noSh(add(new T.CircleGeometry(4 * k, 28), new T.MeshStandardMaterial({ color: 0x8ac020, emissive: 0x4a8a10, emissiveIntensity: 0.6, transparent: true, opacity: 0.8, roughness: 0.05 }), 0, 0.3, 0)); pd.rotation.x = -Math.PI / 2;
      const bb = [0, 1, 2, 3, 4].map(i => K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), glowM(0xc0ff40, 0.6), Math.cos(i * 1.3) * 2.2 * k, 0.3, Math.sin(i * 1.3) * 2.2 * k))); anims.push(t => bb.forEach((b, i) => { const q = (t * 0.8 + i * 0.2) % 1; b.scale.setScalar(0.4 + q); b.material.opacity = 0.7 * (1 - q); })); return { top: 3 * k }; }
    if (/^사슬$|chain/i.test(n)) { const k = r / 5, ch = S(0x8a8a96, { metalness: 0.8, roughness: 0.3 }), out = []; for (let i = 0; i < 9; i++) { const l = add(new T.TorusGeometry(0.7 * k, 0.18 * k, 6, 14), ch, 0, (0.6 + i * 1.1) * k, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.scale.y = 1.4; out.push(l); }
      K.noSh(add(new T.CircleGeometry(1.6 * k, 16), glowM(0x9a6aff, 0.4), 0, 0.3, 0)).rotation.x = -Math.PI / 2; anims.push(t => out.forEach((l, i) => { l.position.x = Math.sin(t * 1.5 + i * 0.4 + ph) * 0.06 * i * k; })); return { top: 10.5 * k }; }
    // 어둠의 구름: 검은 구름 몸 위의 여인 · 양팔 대신 긴 채찍 촉수
    if (/어둠의 구름|cloud of darkness/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.6, cm = S(0x1e1a28, { flatShading: false, roughness: 0.9 }), sk = S(0x8a7a9a, { flatShading: false }), hr = S(0x2a2a3a, { flatShading: false }), b = grp(K, 0, 0, 0);
      const puffs = []; for (let i = 0; i < 12; i++) { const a = i * 2.4, rr = 3 + (i % 4) * 1.2; puffs.push(add(new T.SphereGeometry((2.2 + (i % 3) * 0.8) * k, 12, 9), cm, Math.cos(a) * rr * k * 0.7, (3 + (i % 5) * 1.6) * k, Math.sin(a) * rr * k * 0.6, b)); }
      const H = humanoid(K, { k: k * 1.3, m: sk, sk, tr: hr, chest: sk, noLegs: 1, y: 2 * k, pad: 0.85 }); const h = H.head;
      for (let i = 0; i < 7; i++) cyl(K, 0.5 * k, 0.2 * k, [h[0] + (i - 3) * 0.35 * k, h[1] + 0.8 * k, h[2] - 0.6 * k], [h[0] + (i - 3) * 1.2 * k, h[1] - 6 * k, h[2] - 3 * k], hr);
      [-1, 1].forEach(sx => add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(0xff4060), sx * 0.45 * k, h[1] + 0.1 * k, h[2] + 1.15 * k));
      const ten = [-1, 1].map(sx => { const tg = grp(K, sx * 4 * k, 9 * k, 0); const pts = [[0, 0, 0], [sx * 3 * k, 3 * k, 2 * k], [sx * 7 * k, 4 * k, 5 * k], [sx * 9 * k, 1.5 * k, 8 * k], [sx * 10 * k, -2 * k, 10 * k]]; K.chain(pts, 1.4 * k, 0.4 * k, cm, tg);
        add(new T.ConeGeometry(1.2 * k, 2.6 * k, 6), S(0x6a2a4a), sx * 10.3 * k, -3.2 * k, 10.6 * k, tg).rotation.x = Math.PI; return tg; });
      const au = K.noSh(add(new T.SphereGeometry(10 * k, 16, 12), glowM(0x4a2a6a, 0.12), 0, 8 * k, 0));
      anims.push(t => { puffs.forEach((p, i) => p.scale.setScalar(1 + 0.08 * Math.sin(t * 1.5 + i))); ten.forEach((q, i) => { q.rotation.y = 0.3 * Math.sin(t * 0.9 + i * 2 + ph); q.rotation.x = 0.15 * Math.sin(t * 1.3 + i); }); au.scale.setScalar(1 + 0.05 * Math.sin(t * 2)); });
      K.beast(); return { top: H.top + 2 * k, ls: 7 }; }
    return 0;
  });

  // ═════════ 창천 레이드: 기공성 알렉산더 — 기동편 (+영웅)
  // 고블린 머리 (조종석에 앉은 고블린): 초록 피부 · 큰 귀 · 고글 · 가면 코
  function goblin(K, x, y, z, k, par) { const { T, add, S, eyeM } = K, sk = S(0x7aa05a, { flatShading: false }), h = grp(K, x, y, z, par);
    add(new T.SphereGeometry(1 * k, 12, 9), sk, 0, 0, 0, h); add(new T.SphereGeometry(1.05 * k, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2.2), S(0x6a4a2a), 0, 0.15 * k, -0.05 * k, h);
    [-1, 1].forEach(sx => { const e = add(new T.ConeGeometry(0.35 * k, 1.6 * k, 5), sk, sx * 1.2 * k, 0.2 * k, -0.2 * k, h); e.rotation.z = sx * 1.3; ring(K, 0.32 * k, 0.1 * k, S(0x8a7a5a, { metalness: 0.6 }), sx * 0.38 * k, 0.25 * k, 0.88 * k, h, 0); add(new T.CircleGeometry(0.26 * k, 10), eyeM(0x9ae0ff), sx * 0.38 * k, 0.25 * k, 0.9 * k, h); });
    const ms = add(new T.CylinderGeometry(0.25 * k, 0.4 * k, 0.6 * k, 8), S(0x8a8a90, { metalness: 0.6 }), 0, -0.35 * k, 0.9 * k, h); ms.rotation.x = Math.PI / 2; return h; }
  // 둥근 폭탄 (얼굴 · 심지 불꽃)
  function bomb(K, k, big) { const { T, add, S, glowM, eyeM, anims, ph } = K, b = grp(K, 0, 0, 0), m = S(big ? 0x3a3a44 : 0x4a4a52, { metalness: 0.5, roughness: 0.4, flatShading: false });
    add(new T.SphereGeometry(2.4 * k, 16, 12), m, 0, 3 * k, 0, b); add(new T.CylinderGeometry(0.6 * k, 0.7 * k, 0.8 * k, 10), S(0x8a7a5a, { metalness: 0.6 }), 0, 5.5 * k, 0, b);
    cyl(K, 0.08 * k, 0.08 * k, [0, 5.8 * k, 0], [0.4 * k, 7 * k, 0.2 * k], S(0x8a6a3a), b); const sp = K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0xffc040, 1), 0.4 * k, 7.1 * k, 0.2 * k, b));
    [-1, 1].forEach(sx => add(new T.SphereGeometry(0.32 * k, 8, 6), eyeM(big ? 0xff3030 : 0xfff0a0), sx * 0.8 * k, 3.6 * k, 2.1 * k, b)); add(new T.TorusGeometry(0.6 * k, 0.12 * k, 5, 12, Math.PI), eyeM(0x101010), 0, 2.6 * k, 2.25 * k, b).rotation.z = Math.PI;
    if (big) for (let i = 0; i < 3; i++) ring(K, 2.45 * k, 0.15 * k, S(0xc0a040, { metalness: 0.7 }), 0, (2 + i) * k, 0, b);
    anims.push(t => { sp.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(t * 13 + ph))); b.scale.setScalar(1 + 0.04 * Math.sin(t * 5 + ph)); }); K.beast(); return { top: 8 * k }; }
  // 알렉산더 인형 병사 (폭기병 · 수렵병 · 기갑병 · 기총병 · 고르디우스 · 미다스 · 용병 …)
  function doll(K, k, o) { const { T, add, S, glowM } = K, mt = S(o.c || 0x8a7a5a, { metalness: 0.65, roughness: 0.35 }), dk = S(0x34343c, { metalness: 0.6 }), gl = glowM(o.eye || 0x6ad0ff, 0.95);
    const H = humanoid(K, { k, m: dk, tr: mt, sk: mt, chest: mt, pad: o.pad || 1.2 }), h = H.head, [hl, hr] = H.hands;
    if (o.helm) { add(new T.SphereGeometry(2.2 * k, 12, 9), mt, h[0], h[1] + 0.6 * k, h[2]).scale.set(1, 0.85, 1.1); K.noSh(add(new T.BoxGeometry(2.6 * k, 0.35 * k, 0.4 * k), gl, h[0], h[1] + 0.2 * k, h[2] + 2 * k)); }
    else if (o.brain) { add(new T.SphereGeometry(1.9 * k, 14, 10), new T.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35, roughness: 0.05 }), h[0], h[1] + 0.8 * k, h[2]); add(new T.SphereGeometry(1.2 * k, 12, 9), K.lit(0xff8ab0, 0.4), h[0], h[1] + 0.8 * k, h[2]); }
    else { add(new T.BoxGeometry(2 * k, 1.8 * k, 2 * k), mt, h[0], h[1] + 0.2 * k, h[2]); K.noSh(add(new T.BoxGeometry(1.6 * k, 0.3 * k, 0.2 * k), gl, h[0], h[1] + 0.2 * k, h[2] + 1.05 * k)); }
    if (o.w === 'bomb') add(new T.SphereGeometry(1.1 * k, 10, 8), S(0x3a3a44, { metalness: 0.5 }), hr[0], hr[1] + 0.8 * k, hr[2]);
    if (o.w === 'bow') { const bw = add(new T.TorusGeometry(2.4 * k, 0.15 * k, 5, 16, Math.PI), S(0x6a4a2a), hl[0], hl[1] + 1 * k, hl[2] + 0.4 * k); bw.rotation.set(0, Math.PI / 2, Math.PI / 2); }
    if (o.w === 'shield') { const sh = add(new T.BoxGeometry(0.5 * k, 6 * k, 3.6 * k), mt, hl[0] - 0.5 * k, hl[1] + 1.4 * k, hl[2] + 0.4 * k); sh.rotation.y = 0.3; }
    if (o.w === 'gun' || o.w === 'rifle') cyl(K, 0.4 * k, 0.3 * k, [hr[0], hr[1], hr[2] - 1 * k], [hr[0], hr[1] + 0.4 * k, hr[2] + (o.w === 'rifle' ? 6 : 3.5) * k], dk);
    if (o.w === 'sword') stick(K, new T.BoxGeometry(0.6 * k, 7 * k, 0.15 * k), S(0xdfe4ec, { metalness: 0.8, roughness: 0.2 }), hr, [hr[0] + 0.3 * k, hr[1] + 7 * k, hr[2] + 1.6 * k]);
    if (o.w === 'axe') { cyl(K, 0.2 * k, 0.2 * k, [hr[0], hr[1] - 1 * k, hr[2]], [hr[0], hr[1] + 6 * k, hr[2] + 1 * k], S(0x5a3a20)); add(new T.CylinderGeometry(2 * k, 2 * k, 0.3 * k, 12, 1, false, 0, Math.PI), S(0xc8ccd4, { metalness: 0.8 }), hr[0], hr[1] + 5.4 * k, hr[2] + 1 * k).rotation.z = Math.PI / 2; }
    K.beast(); return { top: H.top + (o.helm ? 2 : 1) * k }; }

  window.JamMD.raid(function alexA(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K;
    const iron = (c, o) => S(c, Object.assign({ metalness: 0.7, roughness: 0.32 }, o || {})), dk = () => iron(0x2e3036);
    if (/^(초고성능 )?폭탄$|^폭뢰$/.test(n)) return bomb(K, Math.max(r, MINR) / 8 * (/초고성능/.test(n) ? 1.3 : 0.9), /초고성능/.test(n));
    // 파우스트: 쪼그만 강철 인형 · 집게 팔 · 굵은 다리 · 외눈 바이저 (최종형 · 완전무장 · 네오 = 더 크고 무장)
    if (/파우스트|faust/i.test(n)) { const big = /최종형|완전무장|네오/.test(n), k = r / 10 * (big ? 1.35 : 1.15), m = iron(/최종형/.test(n) ? 0x8a2a2a : /완전무장/.test(n) ? 0x5a6a8a : 0xa04a2a), d = dk(), gl = glowM(0xffe040, 0.95);
      const bd = add(new T.SphereGeometry(4 * k, 16, 12), m, 0, 9 * k, 0); bd.scale.set(1.1, 1, 0.9); add(new T.CylinderGeometry(4.3 * k, 4.3 * k, 0.8 * k, 16), d, 0, 8.4 * k, 0);
      K.noSh(add(new T.BoxGeometry(3 * k, 0.6 * k, 0.6 * k), gl, 0, 10.4 * k, 3.4 * k)); cyl(K, 0.12 * k, 0.1 * k, [1 * k, 12.6 * k, 0], [1.6 * k, 15.4 * k, -0.6 * k], d); K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0xff4040, 1), 1.6 * k, 15.6 * k, -0.6 * k));
      [-1, 1].forEach(sx => { cyl(K, 1 * k, 0.8 * k, [sx * 2 * k, 6 * k, 0], [sx * 2.4 * k, 1.4 * k, 0.4 * k], d); add(new T.BoxGeometry(2.4 * k, 1.2 * k, 3.4 * k), m, sx * 2.4 * k, 0.6 * k, 0.6 * k);
        const ar = grp(K, sx * 4.4 * k, 10 * k, 0); add(new T.SphereGeometry(1.2 * k, 10, 8), d, 0, 0, 0, ar); cyl(K, 0.7 * k, 0.6 * k, [0, 0, 0], [sx * 1 * k, -4 * k, 1.6 * k], m, ar);
        [-1, 1].forEach(c => cone(K, 0.45 * k, [sx * 1 * k, -4 * k, 1.6 * k], [sx * 1 * k + c * 0.6 * k, -5.4 * k, 3 * k], d, ar)); anims.push(t => { ar.rotation.x = -0.25 * Math.max(0, Math.sin(t * 2 + sx + ph)); }); });
      if (big) { [-1, 1].forEach(sx => { const pd = add(new T.SphereGeometry(1.8 * k, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m, sx * 4.4 * k, 11 * k, 0); pd.rotation.z = -sx * 0.4; cone(K, 0.5 * k, [sx * 4.8 * k, 12 * k, 0], [sx * 6 * k, 14.4 * k, 0], d); }); cyl(K, 0.8 * k, 0.8 * k, [0, 12 * k, -2 * k], [0, 13 * k, -5 * k], d); }
      K.beast(); return { top: 13.5 * k }; }
    if (/인형 (폭기병|수렵병|기갑병|기총병)/.test(n)) { const w = /폭기병/.test(n) ? 'bomb' : /수렵병/.test(n) ? 'bow' : /기갑병/.test(n) ? 'shield' : 'gun'; return doll(K, r / 8 * 0.9, { c: /폐기된/.test(n) ? 0x5a5048 : 0xb0905a, w, pad: w === 'shield' ? 1.6 : 1.1 }); }
    if (/고르디우스|미다스/.test(n)) { const mid = /미다스/.test(n), c = mid ? 0xd0a840 : 0x8a8a96; return doll(K, r / 8 * (/강화/.test(n) ? 1.1 : 0.9), { c, w: /저격수/.test(n) ? 'rifle' : /병사/.test(n) ? 'axe' : 'gun', helm: /강화투구/.test(n), brain: /강화두뇌/.test(n), eye: mid ? 0xffc040 : 0x6ad0ff, pad: /강화/.test(n) ? 1.5 : 1.1 }); }
    // 억압자: 거대한 황동 기계 상체 · 떠 있는 받침 · 톱니 굵은 팔 (미완성 = 장갑 덜 붙은 골격)
    if (/억압자|oppressor/i.test(n)) { const raw = /미완성/.test(n), k = Math.min(r, 14) / 14 * 1.75, m = iron(raw ? 0x5a5650 : 0xc09a48), d = dk(), gl = glowM(raw ? 0xff8a3a : 0x6ad0ff, 0.9), b = grp(K, 0, 0, 0);
      const base = add(new T.CylinderGeometry(3 * k, 4.4 * k, 3 * k, 8), d, 0, 3 * k, 0, b); void base; K.noSh(add(new T.ConeGeometry(4 * k, 3 * k, 16, 1, true), glowM(0xffa040, 0.25), 0, 0.8 * k, 0, b)).rotation.x = Math.PI;
      cyl(K, 2.6 * k, 3.4 * k, [0, 4.5 * k, 0], [0, 9 * k, 0], d, b); const ch = add(new T.CylinderGeometry(6 * k, 4.4 * k, 7 * k, 8), raw ? d : m, 0, 12.5 * k, 0, b); ch.scale.z = 0.75;
      if (raw) for (let i = 0; i < 5; i++) ring(K, (5 - i * 0.3) * k, 0.25 * k, m, 0, (10 + i * 1.4) * k, 0, b); else K.noSh(add(new T.CircleGeometry(1.6 * k, 6), gl, 0, 12.5 * k, 3.5 * k, b));
      const hd = add(new T.BoxGeometry(3.4 * k, 2.6 * k, 3 * k), m, 0, 17.4 * k, 0.6 * k, b); void hd; K.noSh(add(new T.BoxGeometry(2.4 * k, 0.4 * k, 0.3 * k), gl, 0, 17.6 * k, 2.2 * k, b)); cone(K, 0.5 * k, [0, 18.7 * k, 0], [0, 21 * k, -1.4 * k], m, b);
      [-1, 1].forEach(sx => { const a = grp(K, sx * 7 * k, 15 * k, 0, b); add(new T.SphereGeometry(2.4 * k, 10, 8), m, 0, 0, 0, a); cyl(K, 1.3 * k, 1.1 * k, [0, -1 * k, 0], [sx * 0.6 * k, -6 * k, 1.6 * k], d, a); const g2 = grp(K, sx * 0.6 * k, -6 * k, 1.6 * k, a); ring(K, 1.6 * k, 0.5 * k, m, 0, 0, 0, g2);
        cyl(K, 1.4 * k, 1.6 * k, [sx * 0.6 * k, -6 * k, 1.6 * k], [sx * 0.8 * k, -9 * k, 4.6 * k], m, a); add(new T.BoxGeometry(3 * k, 2.6 * k, 3 * k), raw ? d : m, sx * 0.8 * k, -9.6 * k, 5.4 * k, a);
        anims.push(t => { a.rotation.x = -0.15 + 0.2 * Math.sin(t * 1.1 + sx * 1.5 + ph); g2.rotation.y = t * 2; }); });
      anims.push(t => { b.position.y = Math.sin(t * 1.3 + ph) * 0.5 * k; }); K.beast(); return { top: 21 * k, ls: 7 }; }
    if (/경보기|alarm/i.test(n)) { const k = r / 6, d = dk(); add(new T.CylinderGeometry(1.8 * k, 2.6 * k, 6 * k, 10), d, 0, 3 * k, 0); const lt = add(new T.CylinderGeometry(2 * k, 2 * k, 2 * k, 14), new T.MeshStandardMaterial({ color: 0xff3030, emissive: 0xff1010, emissiveIntensity: 1, transparent: true, opacity: 0.85 }), 0, 6.8 * k, 0);
      const bm = K.noSh(add(new T.ConeGeometry(2.4 * k, 8 * k, 12, 1, true), glowM(0xff3030, 0.18), 5.5 * k, 6.8 * k, 0)); bm.rotation.z = Math.PI / 2; const pv = grp(K, 0, 0, 0); pv.add(bm); anims.push(t => { pv.rotation.y = t * 4; lt.material.emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(t * 8)); }); return { top: 8 * k }; }
    // 고블린워커: 고블린이 탄 두 발 기계 (B형 = 등 포대 · L형 = 크고 집게)
    if (/고블린워커|goblin walker/i.test(n)) { const L = /L형/.test(n), k = r / 10 * (L ? 1.3 : 1.1), m = iron(L ? 0x6a7a5a : 0xa07a4a), d = dk(), b = grp(K, 0, 0, 0);
      [-1, 1].forEach(sx => { const lg = grp(K, sx * 2.4 * k, 9 * k, 0, b); cyl(K, 0.9 * k, 0.8 * k, [0, 0, 0], [0, -4 * k, 2 * k], d, lg); cyl(K, 0.8 * k, 0.7 * k, [0, -4 * k, 2 * k], [0, -8.4 * k, -0.4 * k], m, lg); add(new T.BoxGeometry(2 * k, 0.8 * k, 3.4 * k), d, 0, -8.6 * k, 0.4 * k, lg); anims.push(t => { lg.rotation.x = 0.2 * Math.sin(t * 3 + sx * 1.6 + ph); }); });
      const cab = add(new T.BoxGeometry(5.4 * k, 4 * k, 5 * k), m, 0, 11 * k, 0, b); void cab; add(new T.BoxGeometry(5.6 * k, 0.6 * k, 5.2 * k), d, 0, 13.2 * k, 0, b); goblin(K, 0, 14.6 * k, 0.6 * k, k, b);
      [-1, 1].forEach(sx => { cyl(K, 0.6 * k, 0.5 * k, [sx * 3 * k, 11.5 * k, 0], [sx * 3.6 * k, 8 * k, 3 * k], d, b); if (L) [-1, 1].forEach(c => cone(K, 0.4 * k, [sx * 3.6 * k, 8 * k, 3 * k], [sx * 3.6 * k + c * 0.6 * k, 7 * k, 5 * k], m, b)); else add(new T.SphereGeometry(0.8 * k, 8, 6), d, sx * 3.6 * k, 8 * k, 3 * k, b); });
      if (/B형/.test(n)) { cyl(K, 0.7 * k, 0.6 * k, [0, 13.5 * k, -2 * k], [0, 15 * k, 3 * k], d, b); }
      cyl(K, 0.4 * k, 0.4 * k, [-1.6 * k, 13 * k, -2.4 * k], [-1.6 * k, 16 * k, -2.6 * k], d, b); const sm = K.noSh(add(new T.SphereGeometry(0.8 * k, 8, 6), glowM(0xd0d0d0, 0.35), -1.6 * k, 17 * k, -2.6 * k, b));
      anims.push(t => { b.position.y = Math.abs(Math.sin(t * 3 + ph)) * 0.4 * k; const q = (t * 0.8) % 1; sm.position.y = (16.6 + q * 3) * k; sm.scale.setScalar(0.6 + q * 1.4); sm.material.opacity = 0.4 * (1 - q); });
      K.beast(); return { top: 17 * k }; }
    // IX호 고블린거미 · 고블린롤러 · 고블린탱크 · 고블린첨병
    if (/고블린거미/.test(n)) { const out = clock(K, { k: r / 8 * 0.9, t: 'spider' }); goblin(K, 0, 8 * r / 8 * 0.9, 2 * r / 8 * 0.9, r / 8 * 1.1); return out; }
    if (/고블린롤러|고블린탱크|고블린첨병/.test(n)) { const roll = /롤러/.test(n), k = r / 10 * (roll ? 1.3 : 0.9), m = iron(/폐기된/.test(n) ? 0x5a5048 : 0x7a6a4a), d = dk(), b = grp(K, 0, 0, 0);
      add(new T.BoxGeometry(7 * k, 3 * k, 9 * k), m, 0, 4 * k, 0, b); const drums = [-1, 1].map(z => { const dr = add(new T.CylinderGeometry(2.4 * k, 2.4 * k, 8 * k, 14), d, 0, 2.4 * k, z * 3.6 * k, b); dr.rotation.z = Math.PI / 2; return dr; });
      if (roll) for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone(K, 0.4 * k, [3 * k, 2.4 * k + Math.cos(a) * 2.3 * k, 3.6 * k + Math.sin(a) * 2.3 * k], [3 * k, 2.4 * k + Math.cos(a) * 3.6 * k, 3.6 * k + Math.sin(a) * 3.6 * k], S(0xc0c4cc, { metalness: 0.8 }), b); }
      add(new T.BoxGeometry(4 * k, 2.4 * k, 4 * k), m, 0, 6.8 * k, -1 * k, b); goblin(K, 0, 8.8 * k, -0.6 * k, k * 0.9, b); cyl(K, 0.6 * k, 0.5 * k, [0, 6.8 * k, 1 * k], [0, 7.4 * k, 6 * k], d, b);
      anims.push(t => { drums.forEach(dr => { dr.rotation.x = t * 3; }); }); K.beast(); return { top: 11 * k }; }
    // 기동편 3 — 살아있는 액체의 다른 모양(공략 3D form):  '살아있는 액체:손' = 물웅덩이에서 솟은 큰 물 손 · '살아있는 액체:회오리' = 물기둥 회오리(가운데 빛나는 핵)
    if (/^살아있는 액체:손$/.test(n)) { const k = Math.min(r, 14) / 14 * 1.7, wm = new T.MeshStandardMaterial({ color: 0x4aa8e0, emissive: 0x1a5a9a, emissiveIntensity: 0.4, transparent: true, opacity: 0.78, roughness: 0.05, flatShading: false }), h = grp(K, 0, 0, 0);
      K.noSh(add(new T.CircleGeometry(7.5 * k, 32), glowM(0x4aa8e0, 0.35), 0, 0.3, 0)).rotation.x = -Math.PI / 2; ring(K, 6.2 * k, 0.35 * k, glowM(0xdff4ff, 0.45), 0, 0.5, 0);
      cyl(K, 3.1 * k, 2.3 * k, [0, -0.5 * k, 0], [0, 10 * k, 0.6 * k], wm, h); add(new T.SphereGeometry(2.4 * k, 14, 10), wm, 0, 10.6 * k, 0.8 * k, h);
      const palm = add(new T.SphereGeometry(3.3 * k, 18, 12), wm, 0, 14 * k, 1.2 * k, h); palm.scale.set(1.12, 1.2, 0.56); palm.rotation.x = -0.2;
      const fing = [-1.8, -0.6, 0.6, 1.8].map((x, i) => { const f = grp(K, x * k, 17 * k, 1.5 * k, h), L = (i === 0 || i === 3 ? 3.6 : 4.4) * k;
        cyl(K, 0.95 * k, 0.82 * k, [0, 0, 0], [x * 0.12 * k, L, 0.6 * k], wm, f); add(new T.SphereGeometry(0.82 * k, 10, 8), wm, x * 0.12 * k, L, 0.6 * k, f); cyl(K, 0.82 * k, 0.68 * k, [x * 0.12 * k, L, 0.6 * k], [x * 0.18 * k, L * 1.7, 1.8 * k], wm, f); add(new T.SphereGeometry(0.7 * k, 10, 8), wm, x * 0.18 * k, L * 1.7, 1.8 * k, f); return f; });
      const th = grp(K, -3 * k, 13.4 * k, 1.6 * k, h); cyl(K, 1.05 * k, 0.85 * k, [0, 0, 0], [-1.9 * k, 2.4 * k, 1.4 * k], wm, th); cyl(K, 0.85 * k, 0.7 * k, [-1.9 * k, 2.4 * k, 1.4 * k], [-2.3 * k, 4.6 * k, 2.6 * k], wm, th);
      const dr = [0, 1, 2, 3].map(() => K.noSh(add(new T.SphereGeometry(0.4 * k, 6, 5), wm, 0, 0, 0)));
      anims.push(t => { h.rotation.z = 0.1 * Math.sin(t * 0.9 + ph); h.rotation.x = 0.06 * Math.sin(t * 1.3 + ph); fing.forEach((f, i) => { f.rotation.x = 0.15 + 0.22 * Math.sin(t * 1.7 + i * 0.6 + ph); }); th.rotation.z = 0.15 * Math.sin(t * 1.7 + ph);
        dr.forEach((d, i) => { const q = (t * 0.55 + i * 0.25) % 1; d.position.set(Math.cos(i * 1.7) * 3.2 * k, (16 - q * 16) * k, 1 + Math.sin(i * 1.7) * 2 * k); }); });
      K.beast(); return { top: 24 * k, ls: 7 }; }
    if (/^살아있는 액체:회오리$|용오름|waterspout/i.test(n)) { const k = Math.min(r, 14) / 14 * 1.7, segs = [], N = 5, Ht = 20 * k;
      K.noSh(add(new T.CircleGeometry(8 * k, 32), glowM(0x4aa8e0, 0.35), 0, 0.3, 0)).rotation.x = -Math.PI / 2; const foam = ring(K, 4 * k, 0.5 * k, glowM(0xf2fbff, 0.55), 0, 0.6, 0);
      for (let j = 0; j < N; j++) { const rb = (1.3 + j * 1.15) * k, rt = (1.3 + (j + 1) * 1.15) * k, hh = Ht / N + 0.4, m = new T.MeshStandardMaterial({ color: j % 2 ? 0x3a9ae0 : 0x2a7ac8, emissive: 0x123e7a, emissiveIntensity: 0.3, transparent: true, opacity: 0.82 - j * 0.05, roughness: 0.05, side: T.DoubleSide, depthWrite: false, flatShading: false });
        const s = K.noSh(add(new T.CylinderGeometry(rt, rb, hh, 22, 1, true), m, 0, j * Ht / N + hh / 2, 0)); segs.push(s); }
      const bands = [0, 1, 2, 3].map(j => { const b = ring(K, (2.2 + j * 1.25) * k, 0.2 * k, new T.MeshBasicMaterial({ color: 0xe8f8ff, transparent: true, opacity: 0.85 }), 0, (3.4 + j * 4.4) * k, 0); b.userData.y0 = b.position.y; return b; });
      const core = add(new T.SphereGeometry(1.5 * k, 16, 12), lit(0xbfe8ff, 1.1), 0, 10 * k, 0); const halo = K.noSh(add(new T.SphereGeometry(2.6 * k, 14, 10), glowM(0x9ad8ff, 0.25), 0, 10 * k, 0));
      const sp = [0, 1, 2, 3, 4, 5].map(() => K.noSh(add(new T.SphereGeometry(0.45 * k, 6, 5), glowM(0xf2fbff, 0.8), 0, 0, 0)));
      anims.push(t => { segs.forEach((s, j) => { s.rotation.y = t * (2.4 + j * 0.5) * (j % 2 ? -1 : 1); s.scale.set(1 + 0.05 * Math.sin(t * 5 + j), 1, 1 + 0.05 * Math.cos(t * 5 + j)); s.position.x = Math.sin(t * 1.5 + j * 0.8) * 0.5 * k * j / N; s.position.z = Math.cos(t * 1.3 + j * 0.8) * 0.4 * k * j / N; });
        bands.forEach((b, j) => { b.rotation.z = t * 3 + j; b.rotation.x = Math.PI / 2 + 0.25 * Math.sin(t * 2 + j); b.position.y = b.userData.y0 + Math.sin(t * 2.2 + j) * 0.8 * k; });
        foam.scale.setScalar(1 + 0.12 * Math.sin(t * 4)); core.position.y = halo.position.y = 10 * k + Math.sin(t * 1.6) * 0.8 * k; halo.scale.setScalar(1 + 0.15 * Math.sin(t * 3));
        sp.forEach((d, i) => { const a = t * 3 + i * 1.05, q = (t * 0.4 + i / 6) % 1; d.position.set(Math.cos(a) * (5.5 + q * 2) * k, (12 + q * 8) * k, Math.sin(a) * (5.5 + q * 2) * k); d.material.opacity = 0.8 * (1 - q); }); });
      return { top: Ht + 1 * k, ls: 7 }; }
    // 기동편 3 — 살아있는 액체 (물 거인 상체) · 액체 손 · 윤활유 · 응고체 · 찰흙발톱
    if (/살아있는 액체|living liquid/i.test(n)) { const k = Math.min(r, 14) / 14 * 1.7, wm = new T.MeshStandardMaterial({ color: 0x4aa8e0, emissive: 0x1a5a9a, emissiveIntensity: 0.35, transparent: true, opacity: 0.72, roughness: 0.05, flatShading: false }), b = grp(K, 0, 0, 0);
      const pool = K.noSh(add(new T.CircleGeometry(7 * k, 32), glowM(0x4aa8e0, 0.35), 0, 0.3, 0)); pool.rotation.x = -Math.PI / 2;
      const col = add(new T.CylinderGeometry(3 * k, 5 * k, 8 * k, 16), wm, 0, 4 * k, 0, b); void col; const ch = add(new T.SphereGeometry(4 * k, 16, 12), wm, 0, 11 * k, 0, b); ch.scale.set(1.2, 1, 0.85);
      const hd = add(new T.SphereGeometry(2 * k, 14, 10), wm, 0, 16.4 * k, 0.6 * k, b); hd.scale.y = 1.15; [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0xffffff, 0.95), sx * 0.7 * k, 16.8 * k, 2.3 * k, b)));
      const arms = [-1, 1].map(sx => { const a = grp(K, sx * 4.4 * k, 13 * k, 0, b); K.chain([[0, 0, 0], [sx * 2 * k, -3 * k, 1.4 * k], [sx * 2.6 * k, -6.5 * k, 3 * k]], 1.6 * k, 1.1 * k, wm, a); add(new T.SphereGeometry(1.6 * k, 10, 8), wm, sx * 2.8 * k, -7.4 * k, 3.4 * k, a); return a; });
      const dr = [0, 1, 2, 3, 4].map(i => K.noSh(add(new T.SphereGeometry(0.4 * k, 6, 5), wm, 0, 0, 0)));
      anims.push(t => { ch.scale.set(1.2 + 0.04 * Math.sin(t * 2), 1 + 0.04 * Math.sin(t * 2 + 1), 0.85); b.rotation.y = 0.15 * Math.sin(t * 0.6 + ph); arms.forEach((a, i) => { a.rotation.x = 0.2 * Math.sin(t * 1.4 + i * 2); }); dr.forEach((d, i) => { const q = (t * 0.6 + i * 0.2) % 1; d.position.set(Math.cos(i * 1.3) * 4 * k, (12 - q * 12) * k, Math.sin(i * 1.3) * 3 * k); }); });
      K.beast(); return { top: 19 * k, ls: 7 }; }
    if (/액체 손|liquid hand/i.test(n)) { const k = r / 12 * 1.3, wm = new T.MeshStandardMaterial({ color: 0x4aa8e0, emissive: 0x1a5a9a, emissiveIntensity: 0.55, transparent: true, opacity: 0.88, roughness: 0.05, flatShading: false }), h = grp(K, 0, 0, 0);
      cyl(K, 2.4 * k, 1.8 * k, [0, 0, 0], [0, 7 * k, 0], wm, h); const pm = add(new T.BoxGeometry(4.2 * k, 4.4 * k, 1.6 * k), wm, 0, 9 * k, 0, h); void pm;
      [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => cyl(K, 0.55 * k, 0.45 * k, [x * k, 11 * k, 0], [x * 1.1 * k, (14.4 - Math.abs(x) * 0.6) * k, 0.6 * k], wm, h)); cyl(K, 0.6 * k, 0.5 * k, [2 * k, 8.4 * k, 0], [3.8 * k, 10.6 * k, 0.8 * k], wm, h);
      K.noSh(add(new T.CircleGeometry(4 * k, 24), glowM(0x4aa8e0, 0.3), 0, 0.3, 0)).rotation.x = -Math.PI / 2; anims.push(t => { h.rotation.z = 0.12 * Math.sin(t * 1.2 + ph); h.rotation.x = 0.1 * Math.sin(t * 0.9 + ph); }); return { top: 15 * k }; }
    if (/윤활유|oil/i.test(n)) { const k = r / 6, pis = /피스톤/.test(n), m = new T.MeshStandardMaterial({ color: pis ? 0x9a8a48 : 0x5a4a2a, roughness: 0.05, metalness: 0.4, emissive: pis ? 0x3a3010 : 0x000000, flatShading: false });
      const b = add(new T.SphereGeometry(2.4 * k, 16, 10), m, 0, 1.6 * k, 0); const pd = add(new T.CircleGeometry(3.6 * k, 24), m, 0, 0.3, 0); pd.rotation.x = -Math.PI / 2;
      const hl = K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0xfff0c0, 0.6), 0.8 * k, 3 * k, 1.2 * k)); void hl; anims.push(t => b.scale.set(1 + 0.08 * Math.sin(t * 2.4 + ph), 0.6 - 0.06 * Math.sin(t * 2.4 + ph), 1 + 0.08 * Math.sin(t * 2.4 + ph))); return { top: 3.5 * k }; }
    if (/응고체/.test(n)) { const k = r / 5, m = new T.MeshStandardMaterial({ color: 0x5ab0e0, transparent: true, opacity: 0.8, roughness: 0.1, emissive: 0x1a4a7a, emissiveIntensity: 0.3 }); const c = add(new T.SphereGeometry(2.6 * k, 18, 14), m, 0, 2.8 * k, 0); K.noSh(add(new T.SphereGeometry(0.7 * k, 8, 6), glowM(0xffffff, 0.8), 0.9 * k, 4.2 * k, 1.2 * k)); anims.push(t => { c.scale.setScalar(1 + 0.06 * Math.sin(t * 3)); }); return { top: 5.6 * k }; }
    if (/찰흙발톱|clay claw/i.test(n)) { const k = r / 9 * 1.1, m = S(0x8a6a4a, { roughness: 0.95 }), h = grp(K, 0, 0, 0);
      cyl(K, 2.6 * k, 2 * k, [0, 0, 0], [0, 6 * k, 0.8 * k], m, h); add(new T.SphereGeometry(2.6 * k, 10, 8), m, 0, 7 * k, 1 * k, h);
      [-1.4, 0, 1.4].forEach(x => { cyl(K, 0.6 * k, 0.5 * k, [x * k, 8 * k, 1.6 * k], [x * 1.3 * k, 11 * k, 3 * k], m, h); cone(K, 0.45 * k, [x * 1.3 * k, 11 * k, 3 * k], [x * 1.4 * k, 12 * k, 5 * k], S(0x3a2a1a), h); });
      for (let i = 0; i < 6; i++) add(new T.DodecahedronGeometry(0.8 * k, 0), m, Math.cos(i) * 3 * k, 0.4 * k, Math.sin(i) * 3 * k); anims.push(t => { h.rotation.x = -0.15 * Math.max(0, Math.sin(t * 1.6 + ph)); }); K.beast(); return { top: 13 * k }; }
    // 기동편 4 — 조종자 (알렉산더 다리를 조종하는 거대 기계 머리) · 다리 네 개
    if (/조종자|manipulator/i.test(n)) { const k = Math.min(r, 20) / 14 * 1.4, m = iron(0xb09040), d = dk(), gl = glowM(0xff4a3a, 0.95), bl = glowM(0x6ad0ff, 0.85), b = grp(K, 0, 0, 0);
      const dm = add(new T.SphereGeometry(7 * k, 20, 12, 0, Math.PI * 2, 0, Math.PI / 1.8), m, 0, 9 * k, 0, b); dm.scale.y = 0.8; add(new T.CylinderGeometry(7.2 * k, 6 * k, 3 * k, 20), d, 0, 8 * k, 0, b);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; K.noSh(add(new T.BoxGeometry(0.5 * k, 0.5 * k, 1.6 * k), bl, Math.cos(a) * 6.9 * k, 8 * k, Math.sin(a) * 6.9 * k, b)).rotation.y = -a; }
      const fc = add(new T.BoxGeometry(5 * k, 3 * k, 2 * k), d, 0, 12 * k, 5.4 * k, b); fc.rotation.x = -0.4; [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.8 * k, 10, 8), gl, sx * 1.4 * k, 12.4 * k, 6.4 * k, b)));
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5, tg = grp(K, Math.cos(a) * 5 * k, 7 * k, Math.sin(a) * 5 * k, b); K.chain([[0, 0, 0], [Math.cos(a) * 2 * k, -2.5 * k, Math.sin(a) * 2 * k], [Math.cos(a) * 2.6 * k, -6 * k, Math.sin(a) * 2.6 * k]], 0.6 * k, 0.4 * k, d, tg); anims.push(t => { tg.rotation.x = 0.2 * Math.sin(t * 1.5 + i); tg.rotation.z = 0.2 * Math.cos(t * 1.2 + i); }); }
      cyl(K, 0.6 * k, 0.4 * k, [0, 14 * k, -1 * k], [0, 18 * k, -2 * k], d, b); K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), gl, 0, 18.3 * k, -2 * k, b));
      anims.push(t => { b.position.y = Math.sin(t * 1.1 + ph) * 0.6 * k; dm.rotation.y = t * 0.2; }); K.beast(); return { top: 19 * k, ls: 7 }; }
    if (/(오른쪽|왼쪽) (앞|뒷)다리/.test(n)) { const k = r / 9 * 1.2, m = iron(0xb09040), d = dk(), gl = glowM(0x6ad0ff, 0.85);
      add(new T.BoxGeometry(4.4 * k, 1.4 * k, 6 * k), d, 0, 0.7 * k, 0.6 * k); cyl(K, 1.8 * k, 1.5 * k, [0, 1 * k, 0], [0, 8 * k, -1 * k], m); add(new T.SphereGeometry(2 * k, 12, 9), d, 0, 8 * k, -1 * k);
      cyl(K, 1.6 * k, 1.8 * k, [0, 8 * k, -1 * k], [0, 15 * k, 0.6 * k], m); for (let i = 0; i < 3; i++) ring(K, 1.75 * k, 0.2 * k, d, 0, (2.5 + i * 2) * k, -0.3 * k * i);
      K.noSh(add(new T.BoxGeometry(0.4 * k, 4 * k, 0.4 * k), gl, 0, 11.5 * k, 1.8 * k)); for (let i = 0; i < 3; i++) cone(K, 0.5 * k, [(i - 1) * 1.4 * k, 0.6 * k, 3.4 * k], [(i - 1) * 1.6 * k, 0.2 * k, 5 * k], d); return { top: 15.5 * k }; }
    if (/증기 개스킷|gasket/i.test(n)) { const k = r / 4 * 1.3, m = glowM(0xffd040, 0.9), d = dk(); K.noSh(add(new T.SphereGeometry(2.2 * k, 16, 12), S(0xffc020, { emissive: 0xffa000, emissiveIntensity: 0.6, roughness: 0.4 }), 0, 2.4 * k, 0)); const rg = ring(K, 1.6 * k, 0.45 * k, m, 0, 2 * k, 0, null, 0); add(new T.CylinderGeometry(0.8 * k, 0.8 * k, 0.6 * k, 10), d, 0, 2 * k, 0).rotation.x = Math.PI / 2;
      const st = [0, 1, 2].map(i => K.noSh(add(new T.SphereGeometry(0.8 * k, 8, 6), glowM(0xffffff, 0.35), 0, 0, 0))); anims.push(t => { rg.rotation.z = t; st.forEach((s, i) => { const q = (t * 0.7 + i / 3) % 1; s.position.set(Math.sin(i * 2) * 0.6 * k, (3 + q * 4) * k, 0); s.scale.setScalar(0.5 + q * 1.5); s.material.opacity = 0.4 * (1 - q); }); }); return { top: 4 * k }; }
    if (/증기 펌프|steam pump/i.test(n)) { const k = r / 10 * 1.1, bl = S(0x1a1a1a, { metalness: 0.4, roughness: 0.35 }), b = add(new T.SphereGeometry(5 * k, 20, 14), bl, 0, 5.4 * k, 0); const gw = K.noSh(add(new T.SphereGeometry(5.4 * k, 20, 14), glowM(0xff3a2a, 0.18), 0, 5.4 * k, 0)); anims.push(t => { const q = 1 + 0.05 * Math.sin(t * 4 + ph); b.scale.setScalar(q); gw.scale.setScalar(q * (1 + 0.04 * Math.sin(t * 6))); }); return { top: 11 * k }; }
    if (/증기 감독/.test(n)) { const out = doll(K, r / 6 * 0.75, { c: /α/.test(n) ? 0xc06a3a : 0x3a7ac0, w: 'gun', helm: 1 }); return out; }
    if (/증기 차크람|chakram|회전톱|buzzsaw/i.test(n)) { const k = r / 6, saw = /회전톱/.test(n), dg = grp(K, 0, 3 * k, 0), bl = iron(0xc8ccd4, { roughness: 0.15 });
      add(new T.CylinderGeometry(2.6 * k, 2.6 * k, 0.25 * k, 24), bl, 0, 0, 0, dg); add(new T.CylinderGeometry(0.8 * k, 0.8 * k, 0.5 * k, 12), dk(), 0, 0, 0, dg); for (let i = 0; i < (saw ? 16 : 6); i++) { const a = i / (saw ? 16 : 6) * Math.PI * 2; const tth = add(new T.ConeGeometry(0.4 * k, 1.2 * k, 3), bl, Math.cos(a) * 2.9 * k, 0, Math.sin(a) * 2.9 * k, dg); tth.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); tth.rotation.order = 'YXZ'; tth.rotation.y = -a - Math.PI / 2; tth.rotation.x = Math.PI / 2; }
      if (!saw) K.noSh(add(new T.TorusGeometry(2.8 * k, 0.3 * k, 6, 24), glowM(0xffffff, 0.3), 0, 0, 0, dg)).rotation.x = Math.PI / 2; else dg.rotation.x = Math.PI / 2;
      anims.push(t => { if (saw) dg.rotation.z = t * 8; else dg.rotation.y = t * 8; }); return { top: 6 * k }; }
    return 0;
  });

  // ═════════ 기공성 알렉산더 — 율동편 · 천동편 (+영웅)
  // 큰 알렉산더 기계 (폭파자 · 폭격자 · 조작자 · 교반자 · 맹습자 · 포악한 심판자 · 재생자 · 매복자)
  function mech(K, k, o) { const { T, add, S, glowM, anims, ph } = K, m = S(o.c, { metalness: 0.7, roughness: 0.3 }), d = S(0x2e3036, { metalness: 0.6 }), gl = glowM(o.eye || 0x6ad0ff, 0.95), tr = S(o.tr || 0xc8a048, { metalness: 0.75, roughness: 0.25 }), b = grp(K, 0, 0, 0);
    if (o.ghost) { m.transparent = true; m.opacity = 0.45; m.depthWrite = false; d.transparent = true; d.opacity = 0.45; }
    if (o.hover) { add(new T.CylinderGeometry(2.6 * k, 4 * k, 2.4 * k, 8), d, 0, 3.6 * k, 0, b); K.noSh(add(new T.ConeGeometry(3.6 * k, 3 * k, 16, 1, true), glowM(o.eye || 0x6ad0ff, 0.22), 0, 1.4 * k, 0, b)).rotation.x = Math.PI; }
    else [-1, 1].forEach(sx => { cyl(K, 1.5 * k, 1.2 * k, [sx * 2.2 * k, 8.6 * k, 0], [sx * 2.8 * k, 4.4 * k, 1.4 * k], m, b); cyl(K, 1.2 * k, 1 * k, [sx * 2.8 * k, 4.4 * k, 1.4 * k], [sx * 2.8 * k, 1 * k, 0], d, b); add(new T.SphereGeometry(1.2 * k, 8, 6), tr, sx * 2.8 * k, 4.4 * k, 1.6 * k, b); add(new T.BoxGeometry(2.6 * k, 1 * k, 4 * k), m, sx * 2.8 * k, 0.5 * k, 0.4 * k, b); });
    add(new T.BoxGeometry(5.4 * k, 2 * k, 3.6 * k), d, 0, 9 * k, 0, b);
    const ch = add(new T.CylinderGeometry((o.wide || 5) * k, 3.4 * k, 6.4 * k, 8), m, 0, 13 * k, 0, b); ch.scale.z = 0.72; ch.rotation.y = Math.PI / 8;
    K.noSh(add(new T.CircleGeometry(1.3 * k, 8), gl, 0, 13.4 * k, 2.95 * k, b)); add(new T.BoxGeometry(((o.wide || 5) * 2 + 1) * k, 0.6 * k, 3 * k), tr, 0, 16 * k, 0, b);
    const hd = grp(K, 0, 17.6 * k, 0.4 * k, b); add(new T.BoxGeometry(2.8 * k, 2.2 * k, 2.6 * k), m, 0, 0, 0, hd); K.noSh(add(new T.BoxGeometry(2.2 * k, 0.35 * k, 0.3 * k), gl, 0, 0.1 * k, 1.35 * k, hd)); if (o.crest) cone(K, 0.5 * k, [0, 1 * k, 0], [0, 3.4 * k, -1.2 * k], tr, hd);
    const sw = o.wide || 5, arms = [-1, 1].map(sx => { const a = grp(K, sx * (sw + 1.4) * k, 15 * k, 0, b); add(new T.SphereGeometry(1.9 * k, 10, 8), tr, 0, 0, 0, a); cyl(K, 1 * k, 0.9 * k, [0, -1 * k, 0], [sx * 0.5 * k, -5 * k, 1.4 * k], d, a);
      const e = [sx * 0.5 * k, -5 * k, 1.4 * k];
      if (o.arm === 'fist') add(new T.BoxGeometry(3.6 * k, 3.6 * k, 3.6 * k), m, e[0], e[1] - 2 * k, e[2] + 1 * k, a);
      else if (o.arm === 'cannon') { cyl(K, 1.4 * k, 1.1 * k, e, [e[0], e[1] - 1 * k, e[2] + 6 * k], m, a); K.noSh(add(new T.CircleGeometry(0.9 * k, 12), gl, e[0], e[1] - 1 * k, e[2] + 6.05 * k, a)); }
      else if (o.arm === 'gatling') { cyl(K, 1.5 * k, 1.5 * k, e, [e[0], e[1], e[2] + 6 * k], d, a); for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2; cyl(K, 0.25 * k, 0.25 * k, [e[0] + Math.cos(q) * 0.9 * k, e[1] + Math.sin(q) * 0.9 * k, e[2] + 5 * k], [e[0] + Math.cos(q) * 0.9 * k, e[1] + Math.sin(q) * 0.9 * k, e[2] + 8 * k], m, a); } }
      else if (o.arm === 'blade') stick(K, new T.BoxGeometry(0.8 * k, 8 * k, 0.2 * k), S(0xe0e8f4, { metalness: 0.85, roughness: 0.15 }), e, [e[0] + sx * 0.4 * k, e[1] - 2 * k, e[2] + 7.6 * k], a);
      else if (o.arm === 'claw') [-1, 0, 1].forEach(c => cone(K, 0.4 * k, e, [e[0] + c * 1 * k, e[1] - 3 * k, e[2] + 2 * k], m, a));
      else if (o.arm === 'fan') { const f = grp(K, e[0], e[1] - 1 * k, e[2] + 1 * k, a); for (let i = 0; i < 4; i++) add(new T.BoxGeometry(0.4 * k, 4 * k, 1 * k), m, 0, 0, 0, f).rotation.x = i * Math.PI / 4; anims.push(t => { f.rotation.x = t * 10; }); }
      return a; });
    if (o.extra) [-1, 1].forEach(sx => { const a2 = grp(K, sx * (sw - 0.6) * k, 11.4 * k, 1 * k, b); cyl(K, 0.6 * k, 0.5 * k, [0, 0, 0], [sx * 1.4 * k, -3 * k, 2.6 * k], d, a2); cone(K, 0.4 * k, [sx * 1.4 * k, -3 * k, 2.6 * k], [sx * 1.6 * k, -4.4 * k, 4.6 * k], tr, a2); anims.push(t => { a2.rotation.x = 0.3 * Math.sin(t * 2.4 + sx + ph); }); });
    if (o.wings) [-1, 1].forEach(sx => { const w = add(new T.BoxGeometry(0.4 * k, 10 * k, 3 * k), m, sx * 3.6 * k, 18 * k, -3 * k, b); w.rotation.set(-0.3, 0, sx * 0.6); K.noSh(add(new T.BoxGeometry(0.45 * k, 8 * k, 0.4 * k), gl, sx * 3.7 * k, 18 * k, -2 * k, b)).rotation.set(-0.3, 0, sx * 0.6);
      K.noSh(add(new T.ConeGeometry(1 * k, 4 * k, 10, 1, true), glowM(0xffa040, 0.5), sx * 2 * k, 11 * k, -3.6 * k, b)).rotation.x = Math.PI; });
    anims.push(t => { arms.forEach((a, i) => { a.rotation.x = -0.1 + 0.18 * Math.sin(t * 1.2 + i * Math.PI + ph); }); hd.rotation.y = 0.2 * Math.sin(t * 0.6 + ph); if (o.hover) b.position.y = Math.sin(t * 1.4 + ph) * 0.5 * k; });
    if (o.ghost) K.bob(0.5 * k, 1.5); else K.beast(); return { top: (o.crest ? 21 : 19.5) * k, ls: o.ls }; }

  window.JamMD.raid(function alexB(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K;
    const iron = (c, o) => S(c, Object.assign({ metalness: 0.7, roughness: 0.32 }, o || {})), B = Math.min(r, 16) / 14;
    if (/폭파자의 환영/.test(n)) return mech(K, r / 12 * 1.1, { c: 0x6a5aa0, arm: 'cannon', ghost: 1, eye: 0xc0a0ff });
    if (/^폭파자|blaster/i.test(n)) return mech(K, B * 1.25, { c: 0x5a5aa0, arm: 'cannon', eye: 0xc0a0ff, crest: 1, ls: 7 });
    if (/^폭격자|brawler/i.test(n)) return mech(K, B * 1.25, { c: 0xa03a2a, arm: 'fist', eye: 0xffc040, wide: 6, ls: 7 });
    if (/^조작자|swindler/i.test(n)) return mech(K, B * 1.25, { c: 0x3a7a5a, arm: 'claw', extra: 1, eye: 0x7affa0, wide: 4, hover: 1, ls: 7 });
    if (/^교반자|vortexer/i.test(n)) return mech(K, B * 1.25, { c: 0x3a6aa0, arm: 'fan', eye: 0x6ad0ff, hover: 1, ls: 7 });
    if (/맹습자|onslaughter/i.test(n)) return mech(K, B * 1.4, { c: 0x7a7e8a, arm: 'gatling', eye: 0xff4a3a, crest: 1, wide: 6, ls: 7 });
    if (/포악한 심판자|brute justice/i.test(n)) return mech(K, B * 1.55, { c: 0xc0c4d0, tr: 0xd04a3a, arm: 'fist', eye: 0xffe040, crest: 1, wings: 1, wide: 6, ls: 7 });
    if (/재생자|refurbisher/i.test(n)) return mech(K, B * 1.4, { c: 0x8a6a4a, arm: 'claw', extra: 1, eye: 0xff8a3a, wide: 6, hover: 1, ls: 7 });
    if (/매복자|ambusher/i.test(n)) return mech(K, r / 12 * 1.2, { c: 0x4a5a4a, arm: 'blade', eye: 0xff3a3a });
    if (/용오름|waterspout/i.test(n)) return K.alias('회오리', r);
    if (/파워 플라스마/.test(n)) return orb(K, { R: r * 0.55, c: /α/.test(n) ? 0x6ad0ff : /β/.test(n) ? 0xb08aff : 0xff6ab0, ring: 1 });
    // 율동편 1 — 재주꾼 랫핑크스 (등에 기계를 짊어진 고블린 발명가) · 약물 괴수들
    if (/랫핑크스|ratfinx/i.test(n)) { const k = r / 10 * 1.2, cl = S(0x6a4a2a), m = iron(0xa08040), sk = S(0x7aa05a, { flatShading: false });
      const H = humanoid(K, { k: k * 0.7, m: cl, sk, tr: m, chest: cl, pad: 0.9 }); goblin(K, H.head[0], H.head[1] + 0.2 * k, H.head[2], k * 1.1);
      add(new T.BoxGeometry(4 * k, 5 * k, 2.6 * k), m, 0, 9 * k, -2.4 * k); for (let i = 0; i < 3; i++) cyl(K, 0.3 * k, 0.3 * k, [(i - 1) * 1.2 * k, 11.5 * k, -2.4 * k], [(i - 1) * 1.4 * k, 15 * k, -3 * k], iron(0x3a3a40));
      const gr = grp(K, 2.6 * k, 10 * k, -2.4 * k); ring(K, 1.2 * k, 0.3 * k, m, 0, 0, 0, gr, 0); anims.push(t => { gr.rotation.z = t * 3; }); const hr = H.hands[1]; add(new T.BoxGeometry(0.4 * k, 2 * k, 0.4 * k), iron(0x8a8a96), hr[0], hr[1] + 1 * k, hr[2]); add(new T.BoxGeometry(1.4 * k, 0.6 * k, 0.6 * k), iron(0x8a8a96), hr[0], hr[1] + 2.2 * k, hr[2]);
      K.beast(); return { top: 16 * k }; }
    if (/미노타우로스|minotaur/i.test(n)) { const k = r / 14 * 1.5, sk = S(0x7a4a3a, { flatShading: false }), H = humanoid(K, { k, m: sk, sk, tr: S(0x3a2a1a), chest: sk, pad: 1.6 }), h = H.head;
      add(new T.BoxGeometry(1.8 * k, 1.4 * k, 2 * k), sk, h[0], h[1] - 0.4 * k, h[2] + 1.2 * k); [-1, 1].forEach(sx => { cone(K, 0.5 * k, [sx * 1.1 * k, h[1] + 0.8 * k, h[2]], [sx * 3 * k, h[1] + 2.6 * k, h[2] + 0.6 * k], S(0xe8dcc0)); add(new T.SphereGeometry(0.25 * k, 6, 5), eyeM(0xff3a3a), sx * 0.6 * k, h[1] + 0.3 * k, h[2] + 1.3 * k); });
      ring(K, 0.5 * k, 0.12 * k, iron(0xc0a040), h[0], h[1] - 0.6 * k, h[2] + 2.3 * k, null, 0); const hr = H.hands[1]; cyl(K, 0.3 * k, 0.3 * k, [hr[0], hr[1] - 2 * k, hr[2]], [hr[0], hr[1] + 7 * k, hr[2] + 1 * k], S(0x5a3a20));
      [-1, 1].forEach(sx => add(new T.CylinderGeometry(2.4 * k, 2.4 * k, 0.4 * k, 12, 1, false, 0, Math.PI), iron(0xb0b4bc), hr[0] + sx * 1.4 * k, hr[1] + 6 * k, hr[2] + 1 * k).rotation.z = Math.PI / 2);
      K.noSh(add(new T.SphereGeometry(5 * k, 12, 9), glowM(0x9aff3a, 0.08), 0, 10 * k, 0)); K.beast(); return { top: H.top + 2.6 * k }; }
    if (/샤브티|shabti/i.test(n)) { const k = r / 11 * 1.2, st = S(0xb8a070, { roughness: 0.8 }), gd = iron(0xd0a040), H = humanoid(K, { k, m: st, sk: st, tr: gd, chest: st, pad: 1.3 }), h = H.head;
      const hd = add(new T.ConeGeometry(2 * k, 3 * k, 4), S(0x2a4a8a), h[0], h[1] + 0.2 * k, h[2] - 0.6 * k); hd.rotation.y = Math.PI / 4; [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 5), glowM(0x9aff3a, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)));
      const hr = H.hands[1]; cyl(K, 0.25 * k, 0.25 * k, [hr[0], 0.3 * k, hr[2]], [hr[0], hr[1] + 6 * k, hr[2]], gd); add(new T.TorusGeometry(0.8 * k, 0.2 * k, 6, 12), gd, hr[0], hr[1] + 6.8 * k, hr[2]); K.beast(); return { top: H.top + 1.5 * k }; }
    if (/고블주시자|주시자|ahriman/i.test(n)) { const k = r / 10, m = S(0x5a6a3a, { flatShading: false }), b = grp(K, 0, 9 * k, 0);
      const e = add(new T.SphereGeometry(3 * k, 16, 12), m, 0, 0, 0, b); void e; add(new T.SphereGeometry(1.6 * k, 12, 9), S(0xf4f0e0, { flatShading: false }), 0, 0.3 * k, 2.2 * k, b); add(new T.SphereGeometry(0.7 * k, 10, 8), eyeM(0xc02020), 0, 0.3 * k, 3.4 * k, b);
      [-1, 1].forEach(sx => K.wing(sx, sx * 2 * k, 0.6 * k, -1 * k, 5 * k, new T.MeshStandardMaterial({ color: 0x3a4a2a, side: T.DoubleSide }), m, 3, b)); K.chain([[0, -2 * k, -2 * k], [0, -4 * k, -4 * k], [1 * k, -5 * k, -6 * k]], 0.8 * k, 0.2 * k, m, b);
      goblin(K, 0, 3.4 * k, -0.4 * k, k * 0.8, b); anims.push(t => { b.position.y = 9 * k + Math.sin(t * 2 + ph) * 0.8 * k; }); return { top: 14 * k }; }
    if (/모르모트|guinea/i.test(n)) { const k = r / 4 * 0.7, m = S(0xc89a6a, { flatShading: false }), b = add(new T.SphereGeometry(1.6 * k, 12, 9), m, 0, 1.4 * k, 0); b.scale.set(0.9, 0.8, 1.3);
      add(new T.SphereGeometry(0.9 * k, 10, 8), S(0xf0e8e0, { flatShading: false }), 0, 1.6 * k, 1.6 * k); [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.15 * k, 6, 5), eyeM(0x101010), sx * 0.45 * k, 1.9 * k, 2.3 * k); add(new T.SphereGeometry(0.3 * k, 6, 5), S(0xe0a0a0), sx * 0.6 * k, 2.5 * k, 1.4 * k); });
      anims.push(t => { b.scale.y = 0.8 + 0.05 * Math.sin(t * 8 + ph); }); K.beast(); return { top: 3 * k }; }
    // 율동편 3 — 만능의 퀵싱크스 (거대 기계 장갑팔 고블린) · 자물쇠 · 샤노아 · 진심 · 쇠구슬
    if (/퀵싱크스|quickthinx/i.test(n)) { const k = B * 1.3, m = iron(0xc09040), d = iron(0x3a3a40), b = grp(K, 0, 0, 0);
      [-1, 1].forEach(sx => { cyl(K, 1.2 * k, 1 * k, [sx * 2 * k, 7 * k, 0], [sx * 2.6 * k, 1 * k, 0.6 * k], d, b); add(new T.BoxGeometry(2.4 * k, 1 * k, 3.6 * k), m, sx * 2.6 * k, 0.5 * k, 0.8 * k, b); });
      add(new T.SphereGeometry(4 * k, 14, 10), m, 0, 9.5 * k, 0, b).scale.set(1.1, 0.8, 0.9); const pod = add(new T.SphereGeometry(2.2 * k, 14, 10), new T.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.35, roughness: 0.05 }), 0, 13 * k, 0.6 * k, b); void pod; goblin(K, 0, 12.6 * k, 0.6 * k, k * 1.2, b);
      const big = grp(K, 5 * k, 11 * k, 0, b); add(new T.SphereGeometry(2 * k, 10, 8), m, 0, 0, 0, big); cyl(K, 1.4 * k, 1.6 * k, [0, 0, 0], [1.4 * k, -5 * k, 3 * k], d, big); add(new T.BoxGeometry(4.6 * k, 4 * k, 4.6 * k), m, 1.6 * k, -7 * k, 4 * k, big);
      for (let i = 0; i < 4; i++) cyl(K, 0.5 * k, 0.4 * k, [(0 + i * 1.1) * k, -8 * k, 6 * k], [(0 + i * 1.1) * k, -10 * k, 7 * k], d, big);
      const sm = grp(K, -4 * k, 11 * k, 0, b); cyl(K, 0.6 * k, 0.5 * k, [0, 0, 0], [-1 * k, -4 * k, 1.6 * k], d, sm); add(new T.SphereGeometry(0.9 * k, 8, 6), m, -1 * k, -4.6 * k, 1.8 * k, sm);
      anims.push(t => { big.rotation.x = -0.25 * Math.max(0, Math.sin(t * 1.4 + ph)); b.rotation.y = 0.1 * Math.sin(t * 0.7); }); K.beast(); return { top: 16 * k, ls: 7 }; }
    if (/자물쇠|padlock/i.test(n)) { const k = r / 5 * 0.9, m = iron(0xd0a840), b = add(new T.BoxGeometry(3 * k, 2.6 * k, 1.2 * k), m, 0, 2.6 * k, 0); void b; add(new T.TorusGeometry(1 * k, 0.25 * k, 8, 16, Math.PI), iron(0xb0b4bc), 0, 3.9 * k, 0); add(new T.CylinderGeometry(0.3 * k, 0.3 * k, 0.3 * k, 8), iron(0x2a2a30), 0, 2.4 * k, 0.65 * k).rotation.x = Math.PI / 2;
      const gl = K.noSh(add(new T.SphereGeometry(2.6 * k, 12, 9), glowM(0xffe060, 0.15), 0, 3 * k, 0)); anims.push(t => gl.scale.setScalar(1 + 0.1 * Math.sin(t * 3 + ph))); return { top: 5.4 * k }; }
    if (/샤노아/.test(n)) { const k = r / 5 * 0.6, m = S(0x3a3a48, { flatShading: false }), b = add(new T.SphereGeometry(1.4 * k, 12, 9), m, 0, 2 * k, 0); b.scale.set(0.9, 0.9, 1.3); add(new T.SphereGeometry(1 * k, 10, 8), m, 0, 3.2 * k, 1.6 * k);
      [-1, 1].forEach(sx => { add(new T.ConeGeometry(0.35 * k, 0.8 * k, 4), m, sx * 0.55 * k, 4.1 * k, 1.5 * k); add(new T.SphereGeometry(0.18 * k, 6, 5), eyeM(0xffe040), sx * 0.4 * k, 3.4 * k, 2.4 * k); [0.9, -0.9].forEach(z => cyl(K, 0.25 * k, 0.2 * k, [sx * 0.6 * k, 1.4 * k, z * k], [sx * 0.6 * k, 0, z * k], m)); });
      const tl = K.chain([[0, 2.2 * k, -1.6 * k], [0, 3.4 * k, -2.4 * k], [0.4 * k, 4.4 * k, -2 * k]], 0.25 * k, 0.15 * k, m); void tl; K.beast(); return { top: 5 * k }; }
    if (/^진심$/.test(n)) { const k = r / 5, hm = lit(0xff5a8a, 1), b = grp(K, 0, 3.5 * k, 0); [-1, 1].forEach(sx => add(new T.SphereGeometry(1 * k, 12, 9), hm, sx * 0.7 * k, 0.4 * k, 0, b)); const c = add(new T.ConeGeometry(1.55 * k, 2.2 * k, 16), hm, 0, -1.2 * k, 0, b); c.rotation.x = Math.PI;
      K.noSh(add(new T.SphereGeometry(2.4 * k, 12, 9), glowM(0xff6a9a, 0.2), 0, 0, 0, b)); anims.push(t => { b.scale.setScalar(1 + 0.12 * Math.max(0, Math.sin(t * 5 + ph))); b.rotation.y = t; }); return { top: 6.5 * k }; }
    if (/쇠구슬|wrecking ball/i.test(n)) { const k = r / 10, m = iron(0x3a3a42, { roughness: 0.25 }); add(new T.SphereGeometry(6 * k, 24, 16), m, 0, 6 * k, 0); add(new T.CylinderGeometry(1.2 * k, 1.6 * k, 1.2 * k, 12), iron(0x6a6a74), 0, 12.3 * k, 0); for (let i = 0; i < 3; i++) { const l = add(new T.TorusGeometry(0.7 * k, 0.2 * k, 6, 12), iron(0x8a8a96), 0, (13.6 + i * 1.1) * k, 0); l.rotation.y = i % 2 ? Math.PI / 2 : 0; l.scale.y = 1.4; } return { top: 16 * k }; }
    // 천동편 1 — 활공사 · 발전기 · 암철 덩어리
    if (/활공사|glider/i.test(n)) { const k = r / 6 * 0.8, m = iron(0xc0c4d0), b = grp(K, 0, 8 * k, 0); add(new T.ConeGeometry(1 * k, 5 * k, 8), m, 0, 0, 0, b).rotation.x = Math.PI / 2; [-1, 1].forEach(sx => { const w = add(new T.BoxGeometry(5 * k, 0.2 * k, 2 * k), m, sx * 2.6 * k, 0, -0.6 * k, b); w.rotation.y = -sx * 0.3; });
      K.noSh(add(new T.ConeGeometry(0.6 * k, 2.4 * k, 8, 1, true), glowM(0x6ad0ff, 0.6), 0, 0, -3.2 * k, b)).rotation.x = -Math.PI / 2; K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0xff4040, 1), 0, 0.4 * k, 1.8 * k, b));
      anims.push(t => { b.rotation.z = 0.3 * Math.sin(t * 1.5 + ph); b.position.y = 8 * k + Math.sin(t * 2 + ph) * 0.6 * k; }); return { top: 10 * k }; }
    if (/발전기|generator|전자 코일|coil|무인 가동기/i.test(n)) { const k = r / 4 * (/코일/.test(n) ? 0.45 : 0.8), m = iron(0x8a7a5a), d = iron(0x2e3036); add(new T.CylinderGeometry(1.6 * k, 2 * k, 1 * k, 10), d, 0, 0.5 * k, 0); cyl(K, 0.6 * k, 0.6 * k, [0, 1 * k, 0], [0, 6 * k, 0], d);
      for (let i = 0; i < 5; i++) ring(K, 1.1 * k, 0.25 * k, m, 0, (1.8 + i) * k, 0); const tp = add(new T.SphereGeometry(1.2 * k, 12, 9), lit(0x6ad0ff, 1), 0, 6.8 * k, 0);
      const bz = [0, 1, 2].map(i => K.noSh(add(new T.BoxGeometry(0.1 * k, 2.4 * k, 0.1 * k), glowM(0xe0f4ff, 1), 0, 0, 0))); anims.push(t => { tp.material.emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(t * 9)); bz.forEach((z, i) => { const a = Math.floor(t * 10) * 2.1 + i * 2; z.position.set(Math.cos(a) * 1.6 * k, 6.8 * k, Math.sin(a) * 1.6 * k); z.rotation.set(Math.sin(a), 0, Math.cos(a)); z.visible = Math.sin(t * 27 + i) > 0; }); }); return { top: 8.2 * k }; }
    if (/암철 덩어리|scrap/i.test(n)) { const k = r / 7, m = iron(0x5a5048, { roughness: 0.7 }); add(new T.DodecahedronGeometry(4 * k, 0), m, 0, 2.2 * k, 0).scale.set(1.1, 0.8, 1); // 숨을 수 있는 큰 더미 몸통 + 위에 삐죽한 고철
      for (let i = 0; i < 9; i++) { const q = add(i % 2 ? new T.BoxGeometry(2.4 * k, 1.4 * k, 3 * k) : new T.CylinderGeometry(0.5 * k, 0.5 * k, 4 * k, 6), i % 3 ? m : iron(0x8a6a4a), Math.cos(i * 2.3) * 2.6 * k, (2.4 + (i % 4) * 1.1) * k, Math.sin(i * 2.3) * 2.6 * k); q.rotation.set(i, i * 1.7, i * 0.6); } return { top: 7.5 * k }; }
    // 천동편 2 — 용병 레임브릭스 (갑옷 입은 고블린 대장) · 용병들
    if (/레임[브프]릭스|lamebrix/i.test(n)) { const fake = /가짜/.test(n), k = r / 12 * 1.25, out = doll(K, k, { c: fake ? 0x6a6a70 : 0xb06a2a, w: 'gun', pad: 1.5 }); const hd = K.g.children.length; void hd;
      goblin(K, 0, 16.9 * k, 0.3 * k, k * 1.35); K.add(new T.ConeGeometry(1 * k, 1.6 * k, 6), S(fake ? 0x6a6a70 : 0xd04a2a), 0, 18.8 * k, 0); if (fake) K.bob(0.3 * k, 2); return out; }
    if (/용병 (전사|나이트)/.test(n)) return doll(K, r / 8 * 0.95, { c: /나이트/.test(n) ? 0x8a8a96 : 0x8a5a3a, w: /나이트/.test(n) ? 'sword' : 'axe', pad: 1.4 });
    // 천동편 3 — 순항추격기 (날렵한 흰 기계 인형 · 칼팔 · 등 추진기) · E.D.D. · 청금석 · 방어막 …
    if (/순항추격기|cruise chaser/i.test(n)) { const k = B * 1.4, w = iron(0xe8ecf4, { roughness: 0.25 }), bl = glowM(0x4ab0ff, 0.95), d = iron(0x2a3a5a), H = humanoid(K, { k, m: d, sk: w, tr: w, chest: w, arm: w, pad: 1.2 }), h = H.head;
      add(new T.ConeGeometry(1.4 * k, 3 * k, 6), w, h[0], h[1] + 0.4 * k, h[2] - 0.6 * k).rotation.x = -1.2; K.noSh(add(new T.BoxGeometry(1.8 * k, 0.3 * k, 0.3 * k), bl, h[0], h[1] + 0.1 * k, h[2] + 1.4 * k));
      H.hands.forEach((hh, i) => stick(K, new T.BoxGeometry(0.6 * k, 7 * k, 0.12 * k), bl, hh, [hh[0] + (i ? 0.6 : -0.6) * k, hh[1] - 1 * k, hh[2] + 7 * k]));
      [-1, 1].forEach(sx => { const th = add(new T.BoxGeometry(1 * k, 6 * k, 2 * k), w, sx * 2 * k, 14 * k, -2.6 * k); th.rotation.set(-0.4, 0, sx * 0.4); K.noSh(add(new T.ConeGeometry(0.8 * k, 3 * k, 8, 1, true), glowM(0x6ad0ff, 0.5), sx * 2.8 * k, 10.6 * k, -3.6 * k)).rotation.x = Math.PI; });
      for (let i = 0; i < 4; i++) K.noSh(add(new T.BoxGeometry(0.2 * k, 3 * k, 0.1 * k), bl, (i - 1.5) * 0.8 * k, 12 * k, 2.1 * k)); K.beast(); return { top: H.top + 1.5 * k, ls: 7 }; }
    if (/E\.D\.D|^클래스터|cluster/i.test(n)) { const k = r / 8 * 1.6, m = iron(0xc0c4d0), b = grp(K, 0, 7 * k, 0); add(new T.OctahedronGeometry(2 * k, 0), m, 0, 0, 0, b); ring(K, 2.8 * k, 0.2 * k, glowM(0x6ad0ff, 0.9), 0, 0, 0, b); K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), glowM(0xff4040, 1), 0, 0, 1.8 * k, b));
      anims.push(t => { b.rotation.y = t * 1.5; b.position.y = 7 * k + Math.sin(t * 2.5 + ph) * 0.6 * k; }); return { top: 10 * k }; }
    if (/청금석|lapis|심판의 결정체/i.test(n)) { const k = r / 8, c = /청금석/.test(n) ? 0x2a4ac0 : 0xffd060, cr = add(new T.OctahedronGeometry(2.4 * k, 0), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.9 }), 0, 5 * k, 0); cr.scale.y = 1.8;
      const h = K.noSh(add(new T.SphereGeometry(3.4 * k, 14, 10), glowM(c, 0.15), 0, 5 * k, 0)); anims.push(t => { cr.rotation.y = t; h.scale.setScalar(1 + 0.1 * Math.sin(t * 3 + ph)); }); return { top: 10 * k }; }
    if (/적층과학 필드/.test(n)) { const k = r / 8, m = iron(0x5a4a9a, { roughness: 0.4 }), gl = glowM(0xb08aff, 0.95); add(new T.CylinderGeometry(3.6 * k, 4.2 * k, 1.2 * k, 20), iron(0x2a2440), 0, 0.6 * k, 0); add(new T.CylinderGeometry(3 * k, 3.3 * k, 13 * k, 20), m, 0, 7.5 * k, 0);
      [3.5, 7.5, 11.5].forEach(y => ring(K, 3.3 * k, 0.28 * k, gl, 0, y * k, 0)); K.noSh(add(new T.CylinderGeometry(2.2 * k, 3 * k, 1 * k, 20), gl, 0, 14.4 * k, 0)); return { top: 16 * k }; }   // 기둥(불투명 · 보라 띠)
    if (/불꽃 구슬/.test(n)) return orb(K, { R: r * 0.8, c: 0xff6a2a, flame: 1 });   // 델타편 1 알테 로이테
    if (/^조준 구슬/.test(n)) return orb(K, { R: r * 0.5, c: 0x6ad0ff, ring: 1 });
    if (/플라스마 방어막|적층과학 필드|방어막/.test(n)) { const k = r / 8, c = /적층/.test(n) ? 0xb08aff : 0x6ad0ff, d = K.noSh(add(new T.SphereGeometry(4 * k, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide }), 0, 0, 0));
      const w = K.noSh(add(new T.SphereGeometry(4.02 * k, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: c, wireframe: true, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false }), 0, 0, 0)); anims.push(t => { w.rotation.y = t * 0.4; d.material.opacity = 0.22 + 0.08 * Math.sin(t * 3); }); return { top: 4.5 * k }; }
    if (/에테르 폭뢰|aether mine/i.test(n)) return orb(K, { R: r * 0.8, c: 0xff6a3a, ring: 1 });   // 0.45 는 절 알테마 구슬이 점처럼 작아 보여 키움
    if (/견갑부/.test(n)) { const k = r / 6, m = iron(0xe8ecf4), b = grp(K, 0, 5 * k, 0); add(new T.SphereGeometry(2.4 * k, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0, 0, b).scale.set(1.2, 0.8, 1); K.noSh(add(new T.BoxGeometry(3 * k, 0.3 * k, 0.3 * k), glowM(0x4ab0ff, 0.95), 0, 0.4 * k, 2 * k, b));
      K.noSh(add(new T.ConeGeometry(0.8 * k, 2.4 * k, 8, 1, true), glowM(0x6ad0ff, 0.5), 0, -1.4 * k, 0, b)).rotation.x = Math.PI; anims.push(t => { b.position.y = 5 * k + Math.sin(t * 2 + ph) * 0.5 * k; }); return { top: 8 * k }; }
    // 천동편 4 — 알렉산더 프라임 (흰 금 갑옷 · 왕관 후광 · 망토) · 아리다이오스 · 거대 알렉산더
    if (/알렉산더 프라임|완전체 알렉산더|alexander prime|perfect alexander/i.test(n)) { const k = B * 1.6, w = iron(0xf0ece0, { roughness: 0.25 }), gd = iron(0xd8b048, { roughness: 0.2 }), gl = glowM(0xffe8a0, 0.9), H = humanoid(K, { k, m: gd, sk: w, tr: gd, chest: w, arm: w, pad: 1.6 }), h = H.head;
      add(new T.CylinderGeometry(1.4 * k, 1.6 * k, 2.4 * k, 10), w, h[0], h[1], h[2]); K.noSh(add(new T.BoxGeometry(1.8 * k, 0.3 * k, 0.3 * k), glowM(0x6ad0ff, 0.95), h[0], h[1] + 0.1 * k, h[2] + 1.4 * k));
      for (let i = 0; i < 7; i++) cone(K, 0.25 * k, [(i - 3) * 0.45 * k, h[1] + 1.1 * k, h[2]], [(i - 3) * 0.7 * k, h[1] + (2.8 - Math.abs(i - 3) * 0.3) * k, h[2] - 0.4 * k], gd);
      const hl = ring(K, 3.6 * k, 0.25 * k, gl, h[0], h[1] + 1 * k, h[2] - 2 * k, null, 0); const hl2 = ring(K, 5.2 * k, 0.12 * k, gl, h[0], h[1] + 1 * k, h[2] - 2.2 * k, null, 0);
      const cp = add(new T.PlaneGeometry(7 * k, 14 * k), new T.MeshStandardMaterial({ color: 0x3a5ab0, side: T.DoubleSide, roughness: 0.5 }), 0, 9 * k, -2 * k); cp.rotation.x = 0.1;
      K.noSh(add(new T.CircleGeometry(1.2 * k, 12), glowM(0x6ad0ff, 0.95), 0, 12.6 * k, 2.2 * k)); const hr = H.hands[1]; stick(K, new T.BoxGeometry(1 * k, 12 * k, 0.25 * k), S(0xe8f0ff, { metalness: 0.85, roughness: 0.1 }), hr, [hr[0] + 0.4 * k, hr[1] + 12 * k, hr[2] + 2 * k]);
      anims.push(t => { hl.rotation.z = t * 0.5; hl2.rotation.z = -t * 0.3; cp.rotation.x = 0.1 + 0.05 * Math.sin(t * 1.3); }); K.beast(); return { top: H.top + 4 * k, ls: 7 }; }
    if (/아리다이오스의 날개/.test(n)) { const k = r / 7, w = new T.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb830, emissiveIntensity: 0.55, side: T.DoubleSide, roughness: 0.4 }), b = grp(K, 0, 6 * k, 0);
      [-1, 1].forEach(sx => { for (let i = 0; i < 5; i++) { const f = add(new T.BoxGeometry(0.5 * k, 4.5 * k - i * 0.5 * k, 1.8 * k), w, sx * (1 + i * 1) * k, (1 + i * 0.3) * k, 0, b); f.rotation.z = sx * (0.6 + i * 0.18); } }); K.noSh(add(new T.SphereGeometry(1.5 * k, 10, 8), glowM(0xffc850, 0.95), 0, 0, 0, b));
      anims.push(t => { b.rotation.y = t * 0.6; b.position.y = 6 * k + Math.sin(t * 2 + ph) * 0.5 * k; }); return { top: 10 * k }; }
    if (/아리다이오스/.test(n)) { const c = /권력/.test(n) ? 0xff6a3a : /시간/.test(n) ? 0x6ad0ff : 0xffe8a0; return orb(K, { R: r * 0.5, c, ring: 1 }); }
    if (/^알렉산더$|^alexander$/i.test(n)) { const k = Math.min(r, 26) / 26 * 3, gd = iron(0xc8a048, { roughness: 0.3 }), w = iron(0xe8e4d8), gl = glowM(0x6ad0ff, 0.9), b = grp(K, 0, 0, 0);
      const ch = add(new T.CylinderGeometry(7 * k, 5 * k, 10 * k, 8), gd, 0, 5 * k, 0, b); ch.scale.z = 0.7; add(new T.BoxGeometry(18 * k, 2 * k, 6 * k), gd, 0, 10 * k, 0, b);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(3.2 * k, 12, 9), w, sx * 9 * k, 10 * k, 0, b); cyl(K, 2 * k, 1.8 * k, [sx * 9.4 * k, 8 * k, 0], [sx * 10 * k, 0, 2 * k], gd, b); });
      add(new T.BoxGeometry(5 * k, 5 * k, 4.6 * k), w, 0, 14 * k, 0.4 * k, b); K.noSh(add(new T.BoxGeometry(4 * k, 0.6 * k, 0.4 * k), gl, 0, 14.4 * k, 2.8 * k, b)); for (let i = 0; i < 5; i++) cone(K, 0.6 * k, [(i - 2) * 1 * k, 16.4 * k, 0], [(i - 2) * 1.6 * k, (20 - Math.abs(i - 2) * 1) * k, -1 * k], gd, b);
      const co = K.noSh(add(new T.SphereGeometry(2 * k, 14, 10), gl, 0, 6 * k, 3.6 * k, b)); for (let i = 0; i < 6; i++) K.noSh(add(new T.BoxGeometry(0.3 * k, 6 * k, 0.3 * k), gl, (i - 2.5) * 2 * k, 4 * k, 3.4 * k, b));
      const hl = ring(K, 8 * k, 0.35 * k, glowM(0xffe8a0, 0.7), 0, 14 * k, -3 * k, b, 0); anims.push(t => { co.scale.setScalar(0.85 + 0.2 * Math.sin(t * 2)); hl.rotation.z = t * 0.2; });
      return { top: 21 * k, ls: 8 }; }
    return 0;
  });

  // ═════════ 창천 연합 레이드: 보이드의 방주 · 금기도시 마하 · 둔 스카
  window.JamMD.raid(function hwAlly(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.55, flatShading: true });
    // 뱀 꼬리 + 여인 윗몸 (에키드나 · 아라크네 윗몸 공용)
    const lady = (k, sk, y, hairC, eyeC) => { const H = humanoid(K, { k, m: sk, sk, tr: S(0xc8a040, { metalness: 0.6 }), chest: sk, noLegs: 1, y, pad: 0.85 }), h = H.head;
      for (let i = 0; i < 7; i++) cyl(K, 0.45 * k, 0.15 * k, [h[0] + (i - 3) * 0.35 * k, h[1] + 0.7 * k, h[2] - 0.7 * k], [h[0] + (i - 3) * 0.8 * k, h[1] - 6 * k, h[2] - 2.2 * k], S(hairC, { flatShading: false }));
      [-1, 1].forEach(sx => add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(eyeC), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.25 * k)); return H; };

    // 보이드의 방주 — 케투스: 하늘을 헤엄치는 거대한 마수 · 넓은 입 · 지느러미 · 촉수 꼬리
    if (/케투스|cetus/i.test(n)) { const k = B * 1.6, m = S(0x3a4a6a, { roughness: 0.45, flatShading: false }), bel = S(0xc8c0a8, { flatShading: false }), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(5 * k, 18, 12), m, 0, 12 * k, 0, b); bd.scale.set(1, 0.8, 1.8); const bl = add(new T.SphereGeometry(4.4 * k, 16, 10), bel, 0, 10.6 * k, 1 * k, b); bl.scale.set(0.9, 0.6, 1.7);
      const jw = grp(K, 0, 10.4 * k, 7 * k, b); add(new T.BoxGeometry(6 * k, 1.2 * k, 4 * k), bel, 0, 0, 1 * k, jw); for (let i = 0; i < 8; i++) cone(K, 0.3 * k, [(i - 3.5) * 0.75 * k, 0.6 * k, 2.8 * k], [(i - 3.5) * 0.75 * k, 1.8 * k, 2.8 * k], S(0xf0ece0), jw);
      for (let i = 0; i < 8; i++) cone(K, 0.3 * k, [(i - 3.5) * 0.75 * k, 11.8 * k, 9.6 * k], [(i - 3.5) * 0.75 * k, 10.8 * k, 9.6 * k], S(0xf0ece0), b);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.6 * k, 8, 6), eyeM(0xff6a2a), sx * 3.4 * k, 13.6 * k, 6 * k, b); const fn = K.wing(sx, sx * 4 * k, 11 * k, 1 * k, 8 * k, mem(0x5a6a8a), m, 1.3, b); void fn; });
      cone(K, 1.6 * k, [0, 15.6 * k, -1 * k], [0, 20 * k, -4 * k], m, b);
      const tl = [0, 1, 2].map(i => { const tg = grp(K, (i - 1) * 1.6 * k, 11 * k, -8 * k, b); K.chain([[0, 0, 0], [(i - 1) * 1.6 * k, -2 * k, -4 * k], [(i - 1) * 3 * k, -5 * k, -7 * k], [(i - 1) * 3.6 * k, -9 * k, -8 * k]], 1.3 * k, 0.3 * k, m, tg); return tg; });
      anims.push(t => { b.position.y = Math.sin(t * 0.9 + ph) * 0.8 * k; jw.rotation.x = 0.1 + 0.2 * Math.max(0, Math.sin(t * 1.1 + ph)); tl.forEach((q, i) => { q.rotation.x = 0.25 * Math.sin(t * 1.4 + i); q.rotation.y = 0.2 * Math.sin(t * 1.1 + i * 2); }); });
      K.beast(); return { top: 21 * k, ls: 7 }; }
    if (/히보두스|hybodus/i.test(n)) { const k = r / 8 * 1.05, m = S(0x5a6a7a, { flatShading: false }), bel = S(0xe0dcd0, { flatShading: false }); const Q = quad(K, { k: k * 0.8, m, bel, hm: S(0x2a2a2a) });
      const hd = add(new T.SphereGeometry(2.6 * k, 14, 10), m, 0, 9.6 * k, 4.4 * k); hd.scale.set(0.9, 0.75, 1.5); add(new T.BoxGeometry(3 * k, 0.4 * k, 2 * k), eyeM(0x2a0a0a), 0, 8.6 * k, 7.6 * k);
      for (let i = 0; i < 6; i++) cone(K, 0.15 * k, [(i - 2.5) * 0.45 * k, 8.4 * k, 7.9 * k], [(i - 2.5) * 0.45 * k, 9 * k, 7.9 * k], S(0xffffff)); [-1, 1].forEach(sx => add(new T.SphereGeometry(0.3 * k, 6, 5), eyeM(0xffe040), sx * 1.6 * k, 10.2 * k, 5.8 * k));
      cone(K, 1.2 * k, [0, 10.5 * k, -1 * k], [0, 15 * k, -3.4 * k], m); const tg = grp(K, ...Q.rump); add(new T.ConeGeometry(2 * k, 4 * k, 3), m, 0, 0.6 * k, -2 * k, tg).rotation.x = -1.3; anims.push(t => { tg.rotation.y = 0.35 * Math.sin(t * 2 + ph); });
      K.beast(); return { top: 15 * k }; }
    // 이르민술: 공허에 물든 거대한 나무 · 뿌리 · 줄기의 눈
    if (/이르민술|irminsul/i.test(n)) { const k = B * 1.4, bk = S(0x4a3a30, { roughness: 0.95 }), lf = S(0x3a5a3a, { roughness: 0.9, flatShading: false }), vd = glowM(0xb05aff, 0.9);
      cyl(K, 4 * k, 2.6 * k, [0, 0, 0], [0, 16 * k, 0], bk); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; K.chain([[Math.cos(a) * 2.6 * k, 3 * k, Math.sin(a) * 2.6 * k], [Math.cos(a) * 6 * k, 1 * k, Math.sin(a) * 6 * k], [Math.cos(a) * 9 * k, 0.4 * k, Math.sin(a) * 9 * k]], 1.4 * k, 0.4 * k, bk); }
      [[-1, 13, 0.6], [1, 14.5, -0.4], [0, 12, -1]].forEach(([sx, y, z]) => cyl(K, 1.4 * k, 0.6 * k, [0, y * k, 0], [sx * 7 * k, (y + 5) * k, z * 3 * k], bk));
      const cn = []; [[0, 21, 0, 7], [-6, 19, 1, 5], [6, 19.5, -1, 5], [-3, 23, -2, 5], [3, 23, 2, 5]].forEach(([x, y, z, rr]) => cn.push(add(new T.SphereGeometry(rr * k, 12, 9), lf, x * k, y * k, z * k)));
      const ey = K.noSh(add(new T.SphereGeometry(1.2 * k, 12, 9), vd, 0, 9 * k, 3.2 * k)); ey.scale.set(1.4, 0.8, 0.5); add(new T.TorusGeometry(1.6 * k, 0.4 * k, 6, 16), bk, 0, 9 * k, 3.1 * k).scale.set(1.2, 0.8, 1);
      const sp = [0, 1, 2, 3, 4, 5].map(i => K.noSh(add(new T.SphereGeometry(0.4 * k, 6, 5), glowM(0xc08aff, 0.8), 0, 0, 0)));
      anims.push(t => { cn.forEach((c, i) => c.scale.setScalar(1 + 0.03 * Math.sin(t * 1.2 + i))); ey.scale.set(1.4, 0.8 * (0.6 + 0.4 * Math.abs(Math.sin(t * 0.8))), 0.5); sp.forEach((q, i) => { const u = (t * 0.3 + i / 6) % 1, a = i * 1.05 + t * 0.4; q.position.set(Math.cos(a) * 8 * k, (2 + u * 22) * k, Math.sin(a) * 8 * k); q.material.opacity = 0.8 * (1 - u); }); });
      return { top: 28 * k, ls: 7 }; }
    // 톱날이빨: 땅에서 솟은 거대한 벌레 · 둥근 입 안 가득 톱니
    if (/톱날이빨|sawtooth/i.test(n)) { const k = B * 1.5, m = S(0x8a6a5a, { roughness: 0.5, flatShading: false }), th = S(0xe8e0d0), bd = grp(K, 0, 0, 0);
      const ho = K.noSh(add(new T.CircleGeometry(6 * k, 24), eyeM(0x1a120c), 0, 0.3, 0)); ho.rotation.x = -Math.PI / 2; for (let i = 0; i < 10; i++) add(new T.DodecahedronGeometry(1 * k, 0), S(0x6a5a48, { roughness: 1 }), Math.cos(i * 0.63) * 6 * k, 0.5 * k, Math.sin(i * 0.63) * 6 * k);
      const sg = K.chain([[0, 0, 0], [0, 6 * k, 0.4 * k], [0, 11 * k, 2 * k], [0, 14.5 * k, 4.6 * k]], 3.6 * k, 3.2 * k, m, bd); sg.forEach((q, i) => { if (i % 2) { const rr = add(new T.TorusGeometry(q.geometry.parameters.radius * 1.02, 0.25 * k, 5, 16), S(0x5a4038), q.position.x, q.position.y, q.position.z, bd); rr.rotation.x = Math.PI / 2; } });
      const mo = grp(K, 0, 15.6 * k, 6.6 * k, bd); mo.rotation.x = 0.9; add(new T.CircleGeometry(2.8 * k, 18), eyeM(0x3a0810), 0, 0, 0.1 * k, mo); for (let j = 0; j < 2; j++) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + j * 0.26, R1 = (3.3 - j * 1) * k; cone(K, 0.35 * k, [Math.cos(a) * R1, Math.sin(a) * R1, 0.2 * k], [Math.cos(a) * (R1 - 1.2 * k), Math.sin(a) * (R1 - 1.2 * k), 1 * k], th, mo); }
      anims.push(t => { bd.rotation.z = 0.08 * Math.sin(t * 1.3 + ph); bd.rotation.x = 0.06 * Math.sin(t * 0.9 + ph); mo.rotation.z = t * 0.8; }); K.beast(); return { top: 19 * k, ls: 7 }; }
    // 쿠훌린: 떠다니는 살덩이 마수 · 큰 입 · 눈 자루 · 촉수
    if (/쿠훌린|cuchulainn/i.test(n)) { const k = B * 1.45, fl = S(0xb06a8a, { roughness: 0.35, flatShading: false }), dk = S(0x5a1a3a, { flatShading: false }), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(6 * k, 20, 14), fl, 0, 13 * k, 0, b); bd.scale.set(1.15, 0.9, 1);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, bp = add(new T.SphereGeometry(1.6 * k, 10, 8), dk, Math.cos(a) * 5.6 * k, (15 + (i % 3)) * k, Math.sin(a) * 5 * k, b); bp.scale.y = 0.6; }
      const mo = add(new T.SphereGeometry(3 * k, 14, 10), eyeM(0x2a0612), 0, 11 * k, 4.6 * k, b); mo.scale.set(1.2, 0.7, 0.5); for (let i = 0; i < 10; i++) { const a = Math.PI + i / 9 * Math.PI; cone(K, 0.3 * k, [Math.cos(a) * 3.4 * k, 11 * k + Math.sin(a) * 2 * k * -1, 5.6 * k], [Math.cos(a) * 2.6 * k, 11 * k - Math.sin(a) * 1.2 * k, 6 * k], S(0xf0e8d8), b); }
      const st = [-2, 0, 2].map((x, i) => { const sg = grp(K, x * k, 18 * k, 2 * k, b); cyl(K, 0.4 * k, 0.3 * k, [0, 0, 0], [x * 0.4 * k, 3 * k, 1 * k], fl, sg); add(new T.SphereGeometry(0.8 * k, 10, 8), S(0xf0f0e0), x * 0.4 * k, 3.4 * k, 1.2 * k, sg); add(new T.SphereGeometry(0.4 * k, 8, 6), eyeM(0xffe040), x * 0.4 * k, 3.4 * k, 1.9 * k, sg); return sg; });
      const tn = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, tg = grp(K, Math.cos(a) * 4 * k, 8 * k, Math.sin(a) * 4 * k, b); K.chain([[0, 0, 0], [Math.cos(a) * 2 * k, -3 * k, Math.sin(a) * 2 * k], [Math.cos(a) * 3 * k, -6.5 * k, Math.sin(a) * 3 * k]], 1.1 * k, 0.3 * k, fl, tg); tn.push(tg); }
      anims.push(t => { b.position.y = Math.sin(t * 1.1 + ph) * 0.8 * k; bd.scale.set(1.15 + 0.04 * Math.sin(t * 2), 0.9, 1); st.forEach((q, i) => { q.rotation.z = 0.3 * Math.sin(t * 1.6 + i * 2); }); tn.forEach((q, i) => { q.rotation.x = 0.3 * Math.sin(t * 1.7 + i); q.rotation.z = 0.3 * Math.cos(t * 1.4 + i); }); });
      K.beast(); return { top: 22 * k, ls: 7 }; }
    // 에키드나: 뱀 꼬리 여인 · 어깨 위 뱀 머리 둘
    if (/에키드나|echidna/i.test(n)) { const k = B * 1.5, m = S(0x4a3a5a, { roughness: 0.4, flatShading: false }), sk = S(0xd8c4c8, { flatShading: false }), P = a => sc(k, a);
      const tail = [P([-5, 1.2, -3]), P([-6.4, 1.4, 1.6]), P([-2.6, 1.6, 6]), P([2.6, 1.6, 5.6]), P([5.4, 1.8, 1]), P([3.6, 2.6, -3.4]), P([0.4, 4.6, -3]), P([0, 8, -0.8]), P([0, 10.4, 0])]; K.chain(tail, 0.5 * k, 2.3 * k, m);
      const H = lady(k, sk, 1.6 * k, 0x1a1a2a, 0xff4060), h = H.head;
      const sn = [-1, 1].map(sx => { const sg = grp(K, sx * 2.4 * k, 15 * k, -0.6 * k); K.chain([[0, 0, 0], [sx * 1.6 * k, 2.6 * k, 0.4 * k], [sx * 2 * k, 4.6 * k, 2 * k]], 0.9 * k, 0.6 * k, m, sg); add(new T.SphereGeometry(1.1 * k, 10, 8), m, sx * 2.1 * k, 5 * k, 2.8 * k, sg).scale.z = 1.4; add(new T.SphereGeometry(0.22 * k, 6, 5), eyeM(0xffe040), sx * 2.5 * k, 5.4 * k, 3.6 * k, sg); return sg; });
      const cr = add(new T.TorusGeometry(1.4 * k, 0.15 * k, 6, 16), S(0xc8a040, { metalness: 0.7 }), h[0], h[1] + 1.1 * k, h[2]); cr.rotation.x = Math.PI / 2;
      anims.push(t => sn.forEach((s, i) => { s.rotation.x = 0.25 * Math.sin(t * 1.8 + i * 2 + ph); s.rotation.z = 0.15 * Math.cos(t * 1.4 + i); })); K.beast(); return { top: H.top + 3 * k, ls: 7 }; }

    // 금기도시 마하 — 아라크네: 거미 몸 위의 여인 · 다리 여덟
    if (/아라크네|arachne/i.test(n)) { const k = B * 1.45, m = S(0x2a2030, { roughness: 0.4 }), mk = S(0xc02a3a), sk = S(0xd8c0d0, { flatShading: false });
      const ab = add(new T.SphereGeometry(5 * k, 16, 12), m, 0, 7 * k, -6 * k); ab.scale.set(1, 0.85, 1.2); const hm = add(new T.SphereGeometry(1.6 * k, 10, 8), mk, 0, 10.4 * k, -6.4 * k); hm.scale.set(1, 0.3, 1.4);
      const th = add(new T.SphereGeometry(3 * k, 14, 10), m, 0, 6.6 * k, 0); th.scale.set(1, 0.7, 1.1); const legs = [];
      [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) { const z = (1.6 - i * 1.1) * k, l = grp(K, sx * 2.4 * k, 6.6 * k, z); cyl(K, 0.45 * k, 0.35 * k, [0, 0, 0], [sx * 4.4 * k, 4 * k, (1.4 - i * 0.9) * k], m, l); cyl(K, 0.35 * k, 0.12 * k, [sx * 4.4 * k, 4 * k, (1.4 - i * 0.9) * k], [sx * 7.4 * k, -6.4 * k, (2 - i * 1.4) * k], m, l); legs.push(l); } });
      const H = lady(k * 0.8, sk, 2.2 * k, 0xe8e0f0, 0xff3050); void H; anims.push(t => legs.forEach((l, i) => { l.rotation.x = 0.1 * Math.sin(t * 3 + i * 1.3 + ph); })); K.beast(); return { top: 19 * k, ls: 7 }; }
    // 포르갈: 거대한 망령 마도사 · 해골 얼굴 · 너덜한 로브 · 지팡이
    if (/포르갈|forgall/i.test(n)) { const k = B * 1.5, rb = S(0x3a2a4a, { flatShading: false, side: T.DoubleSide }), bn = S(0xd8d0b8, { roughness: 0.6 }), b = grp(K, 0, 0, 0);
      const H = humanoid(K, { k, m: rb, sk: bn, tr: S(0x6a5a2a, { metalness: 0.5 }), robe: rb, arm: rb, hand: bn, pad: 1.5 }), h = H.head;
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.35 * k, 8, 6), glowM(0x7aff9a, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.2 * k))); add(new T.BoxGeometry(1 * k, 0.5 * k, 0.6 * k), bn, h[0], h[1] - 1.1 * k, h[2] + 0.9 * k);
      add(new T.SphereGeometry(2 * k, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), rb, h[0], h[1] + 0.2 * k, h[2] - 0.3 * k); for (let i = 0; i < 4; i++) cone(K, 0.4 * k, [(i - 1.5) * 0.7 * k, h[1] + 1.2 * k, h[2]], [(i - 1.5) * 1.4 * k, h[1] + 3.4 * k, h[2] - 0.8 * k], bn);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, q = add(new T.ConeGeometry(0.9 * k, 3 * k, 4), ghostM(0x3a2a4a), Math.cos(a) * 3.2 * k, 0.6 * k, Math.sin(a) * 3.2 * k); q.rotation.x = Math.PI; }
      const hr = H.hands[1]; cyl(K, 0.3 * k, 0.25 * k, [hr[0], 0.2 * k, hr[2]], [hr[0], hr[1] + 9 * k, hr[2]], S(0x2a2018)); const gm = K.noSh(add(new T.SphereGeometry(1 * k, 10, 8), glowM(0x7aff9a, 0.9), hr[0], hr[1] + 9.8 * k, hr[2]));
      K.noSh(add(new T.CircleGeometry(7 * k, 32), glowM(0x4aff8a, 0.15), 0, 0.3, 0)).rotation.x = -Math.PI / 2; void b; anims.push(t => { gm.scale.setScalar(0.85 + 0.25 * Math.sin(t * 3 + ph)); }); K.beast(); return { top: H.top + 3.6 * k, ls: 7 }; }
    if (/독안개|poison mist/i.test(n)) { const k = r / 6, ps = []; for (let i = 0; i < 7; i++) ps.push(K.noSh(add(new T.SphereGeometry((1.6 + (i % 3) * 0.6) * k, 12, 9), glowM(i % 2 ? 0x8aff4a : 0xa05aff, 0.25), Math.cos(i * 0.9) * 1.8 * k, (1.6 + (i % 3) * 0.9) * k, Math.sin(i * 0.9) * 1.8 * k)));
      anims.push(t => ps.forEach((q, i) => { q.scale.setScalar(1 + 0.15 * Math.sin(t * 1.5 + i)); q.position.y = (1.6 + (i % 3) * 0.9) * k + Math.sin(t + i) * 0.4 * k; })); return { top: 5 * k }; }
    // 오즈마: 검은 구 · 금빛 무늬 · 둘레를 도는 피라미드 · 정육면체 · 별 (형태 바꾸는 고대 병기)
    if (/오즈마|ozma/i.test(n)) { const k = B * 1.5, bl = new T.MeshStandardMaterial({ color: 0x0c0a14, roughness: 0.15, metalness: 0.6 }), gd = glowM(0xffd060, 0.9), y = 14 * k;
      const core = add(new T.SphereGeometry(6 * k, 24, 16), bl, 0, y, 0); const ln = add(new T.IcosahedronGeometry(6.05 * k, 1), new T.MeshBasicMaterial({ color: 0xffd060, wireframe: true, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }), 0, y, 0); ln.castShadow = false;
      const rg = grp(K, 0, y, 0); ring(K, 9 * k, 0.3 * k, gd, 0, 0, 0, rg, Math.PI / 2 + 0.3); const sh = [new T.ConeGeometry(1.6 * k, 2.6 * k, 4), new T.BoxGeometry(2.2 * k, 2.2 * k, 2.2 * k), new T.OctahedronGeometry(1.6 * k, 0)].map((geo, i) => { const a = i / 3 * Math.PI * 2; return add(geo, bl, Math.cos(a) * 9 * k, 0, Math.sin(a) * 9 * k, rg); });
      const ey = K.noSh(add(new T.SphereGeometry(1.4 * k, 12, 9), glowM(0xffe8a0, 0.95), 0, y, 5.8 * k)); K.noSh(add(new T.SphereGeometry(8 * k, 16, 12), glowM(0x6a4aaa, 0.1), 0, y, 0));
      anims.push(t => { rg.rotation.y = t * 0.6; ln.rotation.y = -t * 0.2; core.rotation.y = t * 0.2; sh.forEach((q, i) => { q.rotation.set(t * (1 + i * 0.3), t, 0); }); ey.scale.setScalar(0.8 + 0.25 * Math.sin(t * 2.4)); }); K.bob(0.6 * k, 1); return { top: y + 8 * k, ls: 7 }; }
    // 칼로피스테리: 살아 움직이는 긴 머리카락 끝이 칼날 · 마녀
    if (/칼로피스테리|calofisteri/i.test(n)) { const k = B * 1.5, sk = S(0xe0d0d8, { flatShading: false }), dr = S(0x5a1a3a, { flatShading: false, side: T.DoubleSide }), hr = S(0xd04a6a, { flatShading: false, roughness: 0.4 }), b = grp(K, 0, 2 * k, 0);
      const H = humanoid(K, { k, m: dr, sk, tr: S(0xc8a040, { metalness: 0.6 }), robe: dr, arm: sk, pad: 0.8 }), h = H.head;
      const locks = []; for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.55, lg = grp(K, h[0], h[1] + 0.4 * k, h[2] - 0.6 * k); const pts = [[0, 0, 0], [Math.sin(a) * 3 * k, 2 * k, -2 * k], [Math.sin(a) * 6 * k, 1 * k, -3 * k], [Math.sin(a) * 9 * k, -2 * k, -1 * k], [Math.sin(a) * 10 * k, -4 * k, 2 * k]];
        K.chain(pts, 0.8 * k, 0.35 * k, hr, lg); cone(K, 0.6 * k, pts[4], [Math.sin(a) * 10.4 * k, -6.4 * k, 3.4 * k], S(0xe0e4ec, { metalness: 0.8, roughness: 0.2 }), lg); locks.push(lg); }
      [-1, 1].forEach(sx => add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(0xff3a6a), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.25 * k)); void b;
      anims.push(t => locks.forEach((l, i) => { l.rotation.x = 0.2 * Math.sin(t * 1.3 + i); l.rotation.y = 0.2 * Math.sin(t * 0.9 + i * 1.7 + ph); })); K.beast(); return { top: H.top + 3 * k, ls: 7 }; }
    if (/^보석$|gem/i.test(n)) { const k = r / 6, c = 0xff4a8a, cr = add(new T.OctahedronGeometry(1.8 * k, 0), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.9 }), 0, 3.4 * k, 0); cr.scale.y = 1.5;
      anims.push(t => { cr.rotation.y = t * 1.2; }); K.bob(0.3 * k, 2); return { top: 6.5 * k }; }

    // 둔 스카 — 저승파수꾼(뼈 용) · 프로토 알테마(기계 용) · 디아볼로스(날개 악마) · 페르디아(광대) · 스카하크 · 콘라 · 아토모스 · 마력의 문
    if (/저승파수꾼|deathgaze/i.test(n)) { const k = B * 1.6, bn = S(0xcfc8b0, { roughness: 0.7 }); const out = wyrm(K, { k, m: bn, bel: S(0x2a2a34), hm: S(0x6a6050), wm: ghostM(0x3a3a6a), bm: bn, eye: 0x6ad0ff, core: 0x4a8aff, span: 19, biped: 1 });
      for (let i = 0; i < 5; i++) { const z = 3.4 - i * 1.6, R0 = (4.4 - Math.abs(z + 0.5) * 0.25) * k, rb = K.add(new T.TorusGeometry(R0, 0.28 * k, 5, 16, Math.PI * 1.15), bn, 0, 10.6 * k, z * k); rb.rotation.set(0, Math.PI / 2, Math.PI * 0.43); }
      K.noSh(add(new T.CircleGeometry(10 * k, 32), glowM(0x3a4a8a, 0.22), 0, 0.3, 0)).rotation.x = -Math.PI / 2; return out; }
    if (/프로토 알테마|proto ultima/i.test(n)) return wyrm(K, { k: B * 1.75, m: S(0xb8bcc8, { metalness: 0.7, roughness: 0.25 }), bel: S(0x3a3e4a, { metalness: 0.6 }), hm: S(0xd04a3a, { metalness: 0.6 }), wm: mem(0x8a2a2a), bm: lit(0xff4a3a, 0.7), eye: 0xff3a3a, core: 0xff4a3a, armor: 1, span: 17, ls: 7 });
    if (/디아볼로스|diabolos/i.test(n)) { const k = B * 1.6, sk = S(0x2a2238, { flatShading: false }), gl = glowM(0xb06aff, 0.95), H = humanoid(K, { k, m: sk, sk, tr: S(0x4a3a6a), chest: sk, pad: 1.4 }), h = H.head;
      [-1, 1].forEach(sx => { cone(K, 0.5 * k, [sx * 0.9 * k, h[1] + 0.8 * k, h[2]], [sx * 2.6 * k, h[1] + 3 * k, h[2] - 1.6 * k], S(0x1a1420)); K.noSh(add(new T.SphereGeometry(0.28 * k, 6, 5), gl, sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)); K.wing(sx, sx * 1.6 * k, 14 * k, -1.6 * k, 13 * k, mem(0x3a2a5a), sk, 1.4);
        H.hands.forEach(hh => [-1, 0, 1].forEach(c => cone(K, 0.15 * k, hh, [hh[0] + c * 0.4 * k, hh[1] - 1.2 * k, hh[2] + 1 * k], S(0xe0d8f0)))); });
      K.chain([[0, 9 * k, -1.4 * k], [0, 6 * k, -4 * k], [1.6 * k, 3 * k, -7 * k]], 0.8 * k, 0.2 * k, sk); const au = K.noSh(add(new T.SphereGeometry(9 * k, 14, 10), glowM(0x6a2aaa, 0.1), 0, 10 * k, 0));
      anims.push(t => au.scale.setScalar(1 + 0.06 * Math.sin(t * 2))); K.bob(0.6 * k, 1.2); return { top: H.top + 3 * k, ls: 7 }; }
    if (/페르디아|ferdiad/i.test(n)) { const k = B * 1.25, dr = S(0x3a2a5a, { flatShading: false, side: T.DoubleSide }), pt = S(0xd04a6a, { flatShading: false }), H = humanoid(K, { k, m: dr, sk: S(0xf0ece8), tr: pt, chest: dr, pad: 0.9 }), h = H.head;
      add(new T.SphereGeometry(1.45 * k, 12, 9, 0, Math.PI), S(0xf8f4f0), h[0], h[1], h[2] + 0.05 * k).rotation.y = -Math.PI / 2; [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(0x101010), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.35 * k);
        const hp = cone(K, 0.6 * k, [sx * 0.6 * k, h[1] + 1 * k, h[2]], [sx * 2.6 * k, h[1] + 2.4 * k, h[2] - 0.8 * k], sx > 0 ? pt : dr); void hp; add(new T.SphereGeometry(0.3 * k, 6, 5), S(0xe0b84a, { metalness: 0.7 }), sx * 2.7 * k, h[1] + 2.5 * k, h[2] - 0.9 * k); });
      const ck = H.hands.map(hh => { const c = ring(K, 1.6 * k, 0.15 * k, glowM(0xb06aff, 0.9), hh[0], hh[1] + 0.4 * k, hh[2] + 1 * k, null, 0); return c; });
      K.noSh(add(new T.ConeGeometry(3 * k, 4 * k, 10, 1, true), ghostM(0x3a2a5a), 0, 2 * k, 0)).rotation.x = Math.PI; anims.push(t => ck.forEach((c, i) => { c.rotation.z = t * (i ? 6 : -6); })); K.bob(0.5 * k, 1.6); return { top: H.top + 3 * k, ls: 6 }; }
    if (/스카하크|scathach/i.test(n)) { const k = B * 1.5, ar = S(0x2a2a3a, { metalness: 0.5, roughness: 0.35 }), sk = S(0x9a9ab0, { flatShading: false }), H = humanoid(K, { k, m: ar, sk, tr: S(0x6a5aa0, { metalness: 0.6 }), chest: ar, pad: 1.1 }), h = H.head;
      for (let i = 0; i < 6; i++) cyl(K, 0.4 * k, 0.15 * k, [h[0] + (i - 2.5) * 0.35 * k, h[1] + 0.7 * k, h[2] - 0.7 * k], [h[0] + (i - 2.5) * 0.9 * k, h[1] - 7 * k, h[2] - 2.6 * k], S(0x1a1a24, { flatShading: false }));
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 5), glowM(0xff3a6a, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)));
      const hr = H.hands[1]; cyl(K, 0.2 * k, 0.2 * k, [hr[0], hr[1] - 4 * k, hr[2] - 3 * k], [hr[0], hr[1] + 6 * k, hr[2] + 4 * k], S(0x3a2a4a)); cone(K, 0.6 * k, [hr[0], hr[1] + 6 * k, hr[2] + 4 * k], [hr[0], hr[1] + 8.4 * k, hr[2] + 5.8 * k], S(0xd04a6a, { metalness: 0.7 }));
      const au = K.noSh(add(new T.SphereGeometry(7 * k, 14, 10), glowM(0x4a2a6a, 0.12), 0, 10 * k, 0)); anims.push(t => au.scale.setScalar(1 + 0.06 * Math.sin(t * 2 + ph))); K.beast(); return { top: H.top + 1 * k, ls: 7 }; }
    if (/^콘라|connla/i.test(n)) { const k = r / 8 * 1.2, gm = S(0x4a3a6a), H = humanoid(K, { k, m: gm, sk: gm, tr: gm, chest: gm }), h = H.head; [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 5), glowM(0xff3a6a, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)));
      const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.5 * k, 6 * k, 0.12 * k), ghostM(0xc0b0ff), hr, [hr[0] + 0.3 * k, hr[1] + 6 * k, hr[2] + 1.4 * k]); K.bob(0.3 * k, 2); return { top: H.top }; }
    if (/아토모스|atomos/i.test(n)) { const k = r / 8 * 1.2, y = 5 * k, mt = S(0x4a3a5a, { roughness: 0.6 }), rg = grp(K, 0, y, 0); ring(K, 4 * k, 1 * k, mt, 0, 0, 0, rg, 0); add(new T.CircleGeometry(3.2 * k, 24), eyeM(0x0a0612), 0, 0, 0, rg);
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cone(K, 0.35 * k, [Math.cos(a) * 3.4 * k, Math.sin(a) * 3.4 * k, 0.3 * k], [Math.cos(a) * 2.4 * k, Math.sin(a) * 2.4 * k, 0.5 * k], S(0xf0e8d8), rg); }
      const sw = K.noSh(add(new T.RingGeometry(0.5 * k, 3 * k, 24, 1, 0, Math.PI * 1.4), glowM(0x8a5aff, 0.45), 0, 0, 0.1 * k, rg)); anims.push(t => { sw.rotation.z = -t * 3; rg.position.y = y + Math.sin(t * 1.5 + ph) * 0.4 * k; }); K.beast(); return { top: y + 5.5 * k }; }
    if (/마력의 문|gate/i.test(n)) { const k = r / 8, st = S(0x5a5a68, { roughness: 0.85 }); [-1, 1].forEach(sx => add(new T.BoxGeometry(1.4 * k, 9 * k, 1.4 * k), st, sx * 3 * k, 4.5 * k, 0)); const ar = add(new T.TorusGeometry(3 * k, 0.7 * k, 6, 16, Math.PI), st, 0, 9 * k, 0); void ar;
      const pt = K.noSh(add(new T.PlaneGeometry(4.6 * k, 9 * k), glowM(0x8a5aff, 0.45), 0, 4.8 * k, 0)); const pc = K.noSh(add(new T.CircleGeometry(2.3 * k, 20), glowM(0x8a5aff, 0.45), 0, 9 * k, 0)); anims.push(t => { pt.material.opacity = 0.3 + 0.2 * Math.sin(t * 3 + ph); pc.material.opacity = pt.material.opacity; }); return { top: 13 * k }; }
    return 0;
  });
  // ═════════ 홍련 레이드: 차원의 틈 오메가 — 델타편 · 시그마편
  window.JamMD.raid(function omegaDS(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const iron = (c, o) => S(c, Object.assign({ metalness: 0.7, roughness: 0.32 }, o || {})), mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.55, flatShading: true });
    const eyes = (h, c, k, w, z, par) => [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 5), glowM(c, 1), sx * (w || 0.5) * k, h[1] + 0.2 * k, h[2] + (z || 1.3) * k, par)));
    const aura = (R, y, c, o) => { const a = K.noSh(add(new T.SphereGeometry(R, 14, 10), glowM(c, o || 0.1), 0, y, 0)); anims.push(t => a.scale.setScalar(1 + 0.06 * Math.sin(t * 2 + ph))); return a; };
    const tent = (k, x, z, m, tipC, len) => { const tg = grp(K, x, 0, z), L = len || 10, pts = []; for (let i = 0; i <= 6; i++) pts.push([0, i * L / 6 * k, 0]);
      const segs = []; let par = tg; for (let i = 0; i < 6; i++) { const s = grp(K, 0, i ? L / 6 * k : 0, 0, par); cyl(K, (1.4 - i * 0.2) * k, (1.2 - i * 0.2) * k, [0, 0, 0], [0, L / 6 * k, 0], m, s); segs.push(s); par = s; }
      cone(K, 0.25 * k, [0, L / 6 * k, 0], [0, L / 6 * k + 1.6 * k, 0], tipC || m, par); for (let i = 1; i < 6; i++) add(new T.SphereGeometry(0.3 * k, 6, 5), S(0xe8c0d0), 0, (i * 0.25) * k, 1 * k * (1 - i * 0.12), segs[i]);
      anims.push(t => segs.forEach((s, i) => { s.rotation.z = 0.22 * Math.sin(t * 1.6 + i * 0.6 + ph + x); s.rotation.x = 0.12 * Math.cos(t * 1.2 + i * 0.5 + ph); })); return tg; };
    const pic = (k, w, h, frameC) => { const fr = iron(frameC || 0xc8a040, { roughness: 0.35 }), y = h / 2 + 1 * k; add(new T.BoxGeometry(w + 1.2 * k, 0.8 * k, 0.8 * k), fr, 0, y + h / 2 + 0.4 * k, 0); add(new T.BoxGeometry(w + 1.2 * k, 0.8 * k, 0.8 * k), fr, 0, y - h / 2 - 0.4 * k, 0);
      [-1, 1].forEach(sx => add(new T.BoxGeometry(0.8 * k, h + 1.6 * k, 0.8 * k), fr, sx * (w / 2 + 0.2 * k), y, 0)); for (let i = 0; i < 6; i++) add(new T.SphereGeometry(0.4 * k, 6, 5), fr, (i % 2 ? 1 : -1) * (w / 2 + 0.2 * k), y + (Math.floor(i / 2) - 1) * h * 0.45, 0.4 * k); return y; };

    // 델타편 1 — 알테 로이테: 하얀 뼈 갑각 · 긴 목 · 부리 머리 · 등 날개 지느러미 · 가슴의 푸른 핵
    if (/알테 로이테|alte roite/i.test(n)) { const k = B * 1.55, m = S(0xd8d0c0, { roughness: 0.55 }), dk = S(0x5a4a6a), bl = 0x4ad0ff, Q = quad(K, { k, m, bel: S(0x8a7a9a), hm: dk }), nk = Q.neck;
      K.chain([nk, [0, nk[1] + 4 * k, nk[2] + 2.4 * k], [0, nk[1] + 7 * k, nk[2] + 3.2 * k]], 1.8 * k, 1.2 * k, m); const hd = grp(K, 0, nk[1] + 7.6 * k, nk[2] + 4 * k);
      const sk = add(new T.SphereGeometry(1.7 * k, 12, 9), m, 0, 0, 0, hd); sk.scale.set(1, 0.9, 1.2); cone(K, 1 * k, [0, -0.2 * k, 1.2 * k], [0, -1.4 * k, 5 * k], dk, hd); cone(K, 0.7 * k, [0, -0.9 * k, 1 * k], [0, -1.8 * k, 3.6 * k], m, hd);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.32 * k, 8, 6), glowM(bl, 1), sx * 0.9 * k, 0.3 * k, 1.1 * k, hd)); cone(K, 0.45 * k, [sx * 0.8 * k, 0.9 * k, -0.4 * k], [sx * 2 * k, 3.6 * k, -3 * k], dk, hd); cone(K, 0.3 * k, [sx * 1.2 * k, 0.2 * k, -0.6 * k], [sx * 3 * k, 0.8 * k, -2.6 * k], dk, hd);
        const w = K.wing(sx, sx * 2.4 * k, 12.5 * k, -1 * k, 11 * k, mem(0x6a8ac0), m, 1.6); void w; });
      for (let i = 0; i < 6; i++) cone(K, 0.55 * k, [0, (12.6 - i * 0.3) * k, (2 - i * 1.6) * k], [0, (15 - i * 0.4) * k, (1.2 - i * 1.7) * k], dk);
      const tg = grp(K, ...Q.rump); K.chain([[0, 0, 0], [0, -2 * k, -4 * k], [2 * k, -4 * k, -8 * k], [4 * k, -6 * k, -11 * k]], 1.6 * k, 0.4 * k, m, tg); const bd = add(new T.BoxGeometry(3 * k, 0.3 * k, 3 * k), dk, 4.6 * k, -6.4 * k, -12 * k, tg); bd.rotation.y = 0.785;
      const c = add(new T.SphereGeometry(1.2 * k, 12, 9), lit(bl, 1.3), 0, 9.6 * k, 4.4 * k); const ch = K.noSh(add(new T.SphereGeometry(2.2 * k, 12, 9), glowM(bl, 0.25), 0, 9.6 * k, 4.4 * k));
      anims.push(t => { hd.rotation.x = 0.1 * Math.sin(t * 1.1 + ph); hd.rotation.y = 0.15 * Math.sin(t * 0.6 + ph); tg.rotation.y = 0.25 * Math.sin(t * 0.9 + ph); ch.scale.setScalar(1 + 0.18 * Math.sin(t * 2.5)); c.rotation.y = t; }); K.beast(); return { top: nk[1] + 10 * k, ls: 7 }; }
    // 델타편 2 — 카타스트로피: 땅에서 솟은 바위 거인 · 두 팔 · 보라 눈 · 중력 고리 / 촉수
    if (/카타스트로피|catastrophe/i.test(n)) { const k = B * 1.6, st = S(0x5a4a5a, { roughness: 0.85 }), vn = glowM(0xc06aff, 0.9), b = grp(K, 0, 0, 0);
      const bd = add(new T.DodecahedronGeometry(5 * k, 1), st, 0, 8 * k, 0, b); bd.scale.set(1.3, 1.1, 0.9); const hd = add(new T.DodecahedronGeometry(2.6 * k, 0), st, 0, 15.4 * k, 1.4 * k, b); hd.scale.set(1.1, 0.9, 1);
      [-1, 1].forEach(sx => { const e = K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), vn, sx * 1 * k, 15.6 * k, 3.6 * k, b)); e.scale.set(1.5, 0.6, 0.5); cone(K, 0.8 * k, [sx * 1.6 * k, 16.6 * k, 0.6 * k], [sx * 3.6 * k, 19.6 * k, -1.4 * k], st, b); });
      const mo = K.noSh(add(new T.BoxGeometry(2 * k, 0.4 * k, 0.4 * k), vn, 0, 14.2 * k, 3.6 * k, b)); void mo;
      const arms = [-1, 1].map(sx => { const a = grp(K, sx * 6 * k, 11 * k, 0, b); add(new T.DodecahedronGeometry(2.4 * k, 0), st, 0, 0, 0, a); cyl(K, 1.6 * k, 1.3 * k, [0, 0, 0], [sx * 2 * k, -5 * k, 2.4 * k], st, a); const f = add(new T.DodecahedronGeometry(2.6 * k, 0), st, sx * 2.4 * k, -7.4 * k, 3 * k, a); f.scale.y = 1.2;
        for (let i = 0; i < 3; i++) cone(K, 0.4 * k, [sx * (1.6 + i * 0.6) * k, -8.6 * k, 4.4 * k], [sx * (1.8 + i * 0.7) * k, -10.4 * k, 5.4 * k], st, a); return a; });
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; K.noSh(add(new T.BoxGeometry(0.25 * k, 3 * k, 0.25 * k), vn, Math.cos(a) * 4 * k, 8 * k + Math.sin(i * 2) * 2 * k, Math.sin(a) * 3 * k, b)).rotation.z = a; }
      const rs = [0, 1, 2].map(i => ring(K, (7 + i * 2.4) * k, 0.18 * k, glowM(0xa04aff, 0.55 - i * 0.12), 0, 0.4 * k + i * 0.3 * k, 0));
      const rk = [0, 1, 2, 3, 4].map(i => add(new T.DodecahedronGeometry((0.7 + (i % 3) * 0.3) * k, 0), st, 0, 0, 0));
      anims.push(t => { arms.forEach((a, i) => { a.rotation.x = -0.2 + 0.25 * Math.sin(t * 1.1 + i * Math.PI + ph); }); rs.forEach((g, i) => { g.scale.setScalar(1 + 0.05 * Math.sin(t * 2 - i)); });
        rk.forEach((q, i) => { const a = t * 0.5 + i * 1.257; q.position.set(Math.cos(a) * 9 * k, (4 + i * 1.6 + Math.sin(t * 1.5 + i)) * k, Math.sin(a) * 9 * k); q.rotation.set(t + i, t * 0.7, 0); }); });
      K.beast(); return { top: 20 * k, ls: 8 }; }
    if (/^촉수$|^문어발$|tentacle/i.test(n)) { const k = r / 6 * 0.8, oct = /문어발/.test(n), m = S(oct ? 0x8a4a9a : 0x6a3a5a, { flatShading: false, roughness: 0.4 }); tent(k, 0, 0, m, null, 12); const hl = K.noSh(add(new T.CircleGeometry(2.2 * k, 20), glowM(oct ? 0x2a1a3a : 0x3a1a2a, 0.5), 0, 0.15, 0)); hl.rotation.x = -Math.PI / 2; return { top: 14 * k }; }
    // 델타편 3 — 할리카르나소스 (가면 쓴 투기장 주인 · 높은 머리장식 · 긴 옷 · 마법 지팡이) · 투기장 몬스터들
    if (/할리카르나소스|halicarnassus/i.test(n)) { const k = B * 1.4, rb = S(0xe8e0f0, { side: T.DoubleSide, flatShading: false }), pk = S(0xd04a8a), gd = iron(0xd8b048), H = humanoid(K, { k, m: rb, sk: S(0xf4ece4, { flatShading: false }), tr: gd, chest: pk, robe: rb, pad: 1 }), h = H.head;
      add(new T.SphereGeometry(1.45 * k, 12, 9, 0, Math.PI), S(0xf8f4f0), h[0], h[1], h[2] + 0.05 * k).rotation.y = -Math.PI / 2; eyes(h, 0xff4aa0, k);
      const hp = add(new T.ConeGeometry(2.6 * k, 7 * k, 6, 1, true), mem(0xd04a8a), h[0], h[1] + 3.6 * k, h[2] - 0.6 * k); hp.rotation.x = -0.2; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(K, 0.25 * k, [Math.cos(a) * 2.2 * k, h[1] + 1 * k, h[2] - 0.6 * k + Math.sin(a) * 2.2 * k], [Math.cos(a) * 4 * k, h[1] + 4 * k, h[2] - 0.6 * k + Math.sin(a) * 3 * k], gd); }
      const hr = H.hands[1]; cyl(K, 0.2 * k, 0.2 * k, [hr[0], 0.4 * k, hr[2]], [hr[0], hr[1] + 8 * k, hr[2]], gd); const go = K.noSh(add(new T.OctahedronGeometry(0.9 * k, 0), glowM(0xff6ac0, 0.95), hr[0], hr[1] + 9 * k, hr[2]));
      const bk = [0, 1, 2].map(i => add(new T.BoxGeometry(1.6 * k, 0.4 * k, 2 * k), S([0xa03a3a, 0x3a5aa0, 0x3a8a4a][i]), 0, 0, 0)); anims.push(t => { go.rotation.y = t * 2; bk.forEach((q, i) => { const a = t * 0.8 + i * 2.09; q.position.set(Math.cos(a) * 5 * k, (12 + Math.sin(t * 2 + i) * 0.6) * k, Math.sin(a) * 5 * k); q.rotation.y = -a; }); });
      K.beast(); return { top: h[1] + 8 * k, ls: 7 }; }
    if (/영혼 수확자|soul ?reaper/i.test(n)) { const k = r / 8, gm = ghostM(0x3a2a5a), b = grp(K, 0, 0, 0), H = humanoid(K, { k, m: gm, sk: S(0xe8e4d8), tr: gm, chest: gm, robe: gm }), h = H.head; eyes(h, 0x9aff6a, k);
      add(new T.SphereGeometry(1.9 * k, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), S(0x1a1424, { side: T.DoubleSide }), h[0], h[1] + 0.2 * k, h[2] - 0.2 * k); const hr = H.hands[1]; cyl(K, 0.18 * k, 0.18 * k, [hr[0], hr[1] - 3 * k, hr[2]], [hr[0], hr[1] + 8 * k, hr[2]], S(0x3a2a1a));
      const bl = add(new T.TorusGeometry(3 * k, 0.25 * k, 4, 12, Math.PI * 0.7), iron(0xd8dce8), hr[0] + 3 * k, hr[1] + 8 * k, hr[2]); bl.scale.y = 0.6; void b; K.bob(0.5 * k, 1.5); return { top: H.top + 1 * k }; }
    if (/거대 드래곤/.test(n)) return wyrm(K, { k: r / 14 * 0.9, m: S(0x3a6a4a), bel: S(0xc8b880), hm: S(0xe0d8c0), wm: mem(0x6a3a2a), eye: 0xffd040 });
    if (/하얀 불꽃|white flame/i.test(n)) { const out = orb(K, { R: r * 0.7, c: 0x7aa8ff, flame: 1 }); return out; }
    if (/아판다|apanda/i.test(n)) { const k = r / 9, wd = S(0x6a4a2a, { roughness: 0.9 }), lf = S(0x5a9a3a), b = grp(K, 0, 0, 0); cyl(K, 2.6 * k, 1.6 * k, [0, 0, 0], [0, 10 * k, 0], wd, b);
      add(new T.SphereGeometry(4.4 * k, 12, 9), lf, 0, 12.5 * k, 0, b).scale.set(1, 0.8, 1); for (let i = 0; i < 5; i++) { const a = i * 1.257; add(new T.SphereGeometry(2.2 * k, 10, 8), lf, Math.cos(a) * 3.4 * k, 11.5 * k + (i % 2) * k, Math.sin(a) * 3.4 * k, b); }
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.45 * k, 8, 6), glowM(0xffe040, 1), sx * 0.9 * k, 7 * k, 1.7 * k, b)); cyl(K, 0.6 * k, 0.3 * k, [sx * 1.6 * k, 6 * k, 0], [sx * 5 * k, 4 * k, 2 * k], wd, b); }); add(new T.BoxGeometry(1.8 * k, 0.4 * k, 0.4 * k), eyeM(0x1a0a0a), 0, 5.2 * k, 2 * k, b);
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.6; cyl(K, 0.7 * k, 0.3 * k, [0, 0.8 * k, 0], [Math.cos(a) * 4 * k, 0.2 * k, Math.sin(a) * 4 * k], wd, b); } anims.push(t => { b.rotation.z = 0.05 * Math.sin(t * 1.3 + ph); }); return { top: 17 * k }; }
    if (/철거인|demolisher/i.test(n)) { const k = r / 10 * 1.15, sk = S(0x8a6a5a, { flatShading: false }), H = humanoid(K, { k, m: S(0x4a3a2a), sk, tr: iron(0x6a6a72), chest: sk, pad: 1.7 }), h = H.head; eyes(h, 0xff4a3a, k);
      const hr = H.hands[1]; cyl(K, 0.3 * k, 0.3 * k, [hr[0], hr[1] - 1 * k, hr[2]], [hr[0] + 3 * k, hr[1] + 6 * k, hr[2] - 0.6 * k], S(0x4a3a2a)); add(new T.BoxGeometry(2.4 * k, 3.4 * k, 2.4 * k), iron(0x5a5a62), hr[0] + 3.2 * k, hr[1] + 6.6 * k, hr[2] - 0.7 * k).rotation.z = Math.PI / 2; K.beast(); return { top: H.top + 1 * k }; }
    if (/^닌자$|ninja/i.test(n)) { const k = r / 5 * 0.5, c = S(0x2a2a3a), H = humanoid(K, { k, m: c, sk: c, tr: S(0x6a2a2a), chest: c, pad: 0.8 }), h = H.head; eyes(h, 0xffffff, k, 0.4); const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.3 * k, 4 * k, 0.1 * k), iron(0xd8dce8), hr, [hr[0], hr[1] + 4 * k, hr[2] + 1 * k]); K.beast(); return { top: H.top }; }
    // 델타편 4 — 엑스데스 (푸른 갑옷 · 뿔 투구 · 망토 · 검) · 무의 구체 · 네오 엑스데스 (괴물 덩어리)
    if (/네오 엑스데스|neo exdeath/i.test(n)) { const k = Math.min(r, 26) / 20 * 1.6, fl = S(0x6a7a4a, { flatShading: false, roughness: 0.6 }), pu = S(0x6a3a7a, { flatShading: false }), gd = iron(0xc8a040), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(6 * k, 16, 12), fl, 0, 9 * k, -1 * k, b); bd.scale.set(1.4, 1, 1); for (let i = 0; i < 6; i++) { const a = i * 1.05; add(new T.SphereGeometry(2.6 * k, 10, 8), i % 2 ? pu : fl, Math.cos(a) * 6 * k, 6 * k + (i % 3) * 2 * k, Math.sin(a) * 4 * k - 1 * k, b); }
      const mk = (x, y, z, s, c) => { const h = grp(K, x, y, z, b); add(new T.SphereGeometry(1.8 * s, 10, 8), c, 0, 0, 0, h).scale.z = 1.3; [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.3 * s, 6, 5), glowM(0xffe040, 1), sx * 0.7 * s, 0.4 * s, 2 * s, h)); cone(K, 0.4 * s, [sx * 0.8 * s, 1 * s, 0], [sx * 1.8 * s, 3 * s, -1 * s], gd, h); }); return h; };
      const hs = [mk(0, 18 * k, 2 * k, 1.4 * k, S(0x3a4a8a, { metalness: 0.5 })), mk(-6 * k, 14 * k, 1 * k, 1.1 * k, fl), mk(6 * k, 14.5 * k, 1 * k, 1.1 * k, pu), mk(-3 * k, 10 * k, 5 * k, 0.9 * k, S(0xc8b880))];
      K.chain([[0, 12 * k, 1 * k], [0, 15 * k, 2 * k], [0, 17 * k, 2 * k]], 1.6 * k, 1.1 * k, S(0x3a4a8a, { metalness: 0.5 }), b); [-1, 1].forEach(sx => K.wing(sx, sx * 3 * k, 15 * k, -4 * k, 12 * k, mem(0x5a3a6a), fl, 1.2, b));
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + Math.PI / 8; K.chain([[Math.cos(a) * 5 * k, 3 * k, Math.sin(a) * 4 * k + 2 * k], [Math.cos(a) * 8 * k, 2 * k, Math.sin(a) * 6 * k + 3 * k], [Math.cos(a) * 10 * k, 0.4 * k, Math.sin(a) * 7 * k + 4 * k]], 1 * k, 0.3 * k, pu, b); }
      anims.push(t => hs.forEach((h, i) => { h.rotation.y = 0.25 * Math.sin(t * 0.8 + i * 1.7 + ph); h.rotation.x = 0.1 * Math.sin(t * 1.3 + i); })); aura(13 * k, 10 * k, 0x6a3aaa, 0.08); K.beast(); return { top: 23 * k, ls: 9 }; }
    if (/엑스데스|exdeath/i.test(n)) { const k = B * 1.5, ar = iron(0x3a5aa0, { roughness: 0.3 }), gd = iron(0xd8b048), dk = S(0x1a1a2a), H = humanoid(K, { k, m: ar, sk: ar, tr: gd, chest: ar, arm: ar, robe: S(0x2a3a6a, { side: T.DoubleSide }), pad: 1.7 }), h = H.head;
      add(new T.CylinderGeometry(1.5 * k, 1.6 * k, 2.6 * k, 10), ar, h[0], h[1] + 0.2 * k, h[2]); add(new T.BoxGeometry(2 * k, 0.4 * k, 0.4 * k), eyeM(0x0a0a10), h[0], h[1] + 0.1 * k, h[2] + 1.45 * k); eyes(h, 0xff3a3a, k, 0.45, 1.5);
      [-1, 1].forEach(sx => { K.chain([[sx * 1.2 * k, h[1] + 1 * k, h[2]], [sx * 2.8 * k, h[1] + 2.4 * k, h[2] - 0.6 * k], [sx * 3.4 * k, h[1] + 4.6 * k, h[2] - 1.6 * k]], 0.5 * k, 0.15 * k, gd); const sp = add(new T.SphereGeometry(1.2 * k, 10, 8), gd, sx * 3 * k, 14.4 * k, 0); sp.scale.y = 0.7; cone(K, 0.5 * k, [sx * 3 * k, 15 * k, 0], [sx * 4.6 * k, 17 * k, -0.6 * k], gd); });
      add(new T.CylinderGeometry(0.3 * k, 0.3 * k, 0.4 * k, 8), gd, 0, 12.4 * k, 2.2 * k).rotation.x = Math.PI / 2; const cp = add(new T.PlaneGeometry(7 * k, 13 * k), mem(0x6a2a4a), 0, 8 * k, -2.2 * k); cp.rotation.x = 0.1;
      const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.9 * k, 9 * k, 0.2 * k), iron(0xc0c8d8), hr, [hr[0] + 0.6 * k, hr[1] + 9 * k, hr[2] + 2 * k]); add(new T.BoxGeometry(2.4 * k, 0.4 * k, 0.5 * k), gd, hr[0], hr[1] + 0.6 * k, hr[2] + 0.2 * k);
      const lf = [0, 1, 2, 3, 4, 5].map(i => add(new T.SphereGeometry(0.5 * k, 6, 5), S(0x5a8a3a), 0, 0, 0)); anims.push(t => { cp.rotation.x = 0.1 + 0.05 * Math.sin(t * 1.3); lf.forEach((q, i) => { const a = t * 0.6 + i * 1.05; q.position.set(Math.cos(a) * 6 * k, (2 + ((t * 2 + i * 3) % 14)) * k, Math.sin(a) * 6 * k); }); });
      K.beast(); return { top: H.top + 4 * k, ls: 7 }; }
    if (/무의 구체|신비로운 구체/.test(n)) return orb(K, { R: r * 0.45, c: /무의/.test(n) ? 0x8a4aff : 0x6ad0ff, dark: /무의/.test(n), ring: 1 });
    // 시그마편 1 — 마열차: 해골 얼굴 기관차 · 굴뚝 연기 · 바퀴 / 유령 · 좀비 승객 · 굴뚝
    if (/^마열차$|phantom train/i.test(n)) { const k = Math.min(r, 18) / 16 * 1.6, bk = iron(0x2a2a30, { roughness: 0.4 }), rd = iron(0x6a1a1a), gd = iron(0xb08a3a), gl = glowM(0x9aff6a, 0.95), b = grp(K, 0, 0, 0);
      const bo = add(new T.CylinderGeometry(4 * k, 4 * k, 14 * k, 18), bk, 0, 7 * k, -2 * k, b); bo.rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) ring(K, 4.1 * k, 0.25 * k, gd, 0, 7 * k, (-7 + i * 3.4) * k, b, 0);
      add(new T.BoxGeometry(10 * k, 1 * k, 18 * k), rd, 0, 2.6 * k, -2.6 * k, b); add(new T.BoxGeometry(9 * k, 9 * k, 6 * k), bk, 0, 8 * k, -10 * k, b); add(new T.BoxGeometry(10 * k, 0.8 * k, 7 * k), rd, 0, 13 * k, -10 * k, b);
      const fc = grp(K, 0, 7 * k, 5.1 * k, b); add(new T.CircleGeometry(3.9 * k, 20), S(0xd8d0c0), 0, 0, 0, fc); [-1, 1].forEach(sx => { add(new T.CircleGeometry(1.1 * k, 12), eyeM(0x0a0a0a), sx * 1.4 * k, 0.8 * k, 0.05 * k, fc); K.noSh(add(new T.SphereGeometry(0.45 * k, 8, 6), gl, sx * 1.4 * k, 0.8 * k, 0.3 * k, fc)); });
      add(new T.ConeGeometry(0.6 * k, 1.2 * k, 3), eyeM(0x0a0a0a), 0, -0.4 * k, 0.05 * k, fc).rotation.z = Math.PI; for (let i = 0; i < 7; i++) add(new T.BoxGeometry(0.4 * k, 0.8 * k, 0.2 * k), S(0xf0e8d8), (i - 3) * 0.55 * k, -1.8 * k, 0.1 * k, fc);
      const cw = add(new T.ConeGeometry(4.4 * k, 4 * k, 4, 1, true), iron(0x5a5a62), 0, 2.4 * k, 7 * k, b); cw.rotation.x = Math.PI / 2 + 0.7; cw.rotation.y = Math.PI / 4;
      const ch = cyl(K, 1.2 * k, 1.8 * k, [0, 10 * k, 1 * k], [0, 15 * k, 1 * k], bk, b); void ch; const sm = [0, 1, 2, 3].map(i => K.noSh(add(new T.SphereGeometry(1.6 * k, 10, 8), ghostM(0x6a8a6a), 0, 0, 0, b)));
      const wh = []; [-1, 1].forEach(sx => [3, -1.5, -6, -10.5].forEach((z, i) => { const w = add(new T.CylinderGeometry((i ? 2.2 : 1.6) * k, (i ? 2.2 : 1.6) * k, 0.6 * k, 16), rd, sx * 5.2 * k, (i ? 2.2 : 1.6) * k, z * k, b); w.rotation.z = Math.PI / 2; wh.push(w); }));
      cyl(K, 0.3 * k, 0.3 * k, [5.6 * k, 2.2 * k, -1.5 * k], [5.6 * k, 2.2 * k, -10.5 * k], gd, b); cyl(K, 0.3 * k, 0.3 * k, [-5.6 * k, 2.2 * k, -1.5 * k], [-5.6 * k, 2.2 * k, -10.5 * k], gd, b);
      anims.push(t => { wh.forEach(w => { w.rotation.x = t * 3; }); sm.forEach((s, i) => { const q = ((t * 0.7 + i / 4) % 1); s.position.set(Math.sin(t + i) * 0.6 * k, (15 + q * 8) * k, (1 - q * 4) * k); s.scale.setScalar(0.6 + q * 1.4); s.material.opacity = 0.5 * (1 - q); }); b.position.y = Math.abs(Math.sin(t * 6)) * 0.1 * k; });
      return { top: 17 * k, ls: 8 }; }
    if (/마열차 굴뚝|chimney/i.test(n)) { const k = r / 9, bk = iron(0x2a2a30); cyl(K, 1.6 * k, 2.4 * k, [0, 0, 0], [0, 8 * k, 0], bk); ring(K, 2 * k, 0.3 * k, iron(0xb08a3a), 0, 8 * k, 0); const sm = [0, 1, 2].map(i => K.noSh(add(new T.SphereGeometry(1.4 * k, 10, 8), ghostM(0x6a8a6a), 0, 0, 0)));
      anims.push(t => sm.forEach((s, i) => { const q = ((t * 0.6 + i / 3) % 1); s.position.set(0, (8.5 + q * 6) * k, 0); s.scale.setScalar(0.6 + q * 1.4); s.material.opacity = 0.5 * (1 - q); })); return { top: 10 * k }; }
    if (/유령|폴터가이스트|ghost|poltergeist/i.test(n)) { const k = r / 7 * 0.9, c = /검은 망토/.test(n) ? 0x2a2a3a : /보라 망토/.test(n) ? 0x8a4ac0 : /격노/.test(n) ? 0xc04a4a : /폴터/.test(n) ? 0x8a6aff : 0x6aa0c0, gm = ghostM(c), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(2.6 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), gm, 0, 7 * k, 0, b); void bd; const sk = add(new T.ConeGeometry(2.6 * k, 5 * k, 14, 1, true), gm, 0, 4.6 * k, 0, b); sk.rotation.x = Math.PI;
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.5 * k, 8, 6), eyeM(0x0a0a10), sx * 0.9 * k, 7.6 * k, 2.2 * k, b); K.noSh(add(new T.SphereGeometry(0.2 * k, 6, 5), glowM(0xffffff, 1), sx * 0.9 * k, 7.6 * k, 2.6 * k, b)); cyl(K, 0.5 * k, 0.25 * k, [sx * 2.2 * k, 6.4 * k, 0.4 * k], [sx * 3.8 * k, 5 * k, 1.8 * k], gm, b); });
      add(new T.SphereGeometry(0.6 * k, 8, 6), eyeM(0x0a0a10), 0, 6.2 * k, 2.4 * k, b).scale.y = 1.4; anims.push(t => { b.position.y = Math.sin(t * 2 + ph) * 0.8 * k; b.rotation.y = 0.2 * Math.sin(t + ph); }); return { top: 10.5 * k }; }
    if (/좀비 승객|zombie/i.test(n)) { const k = r / 7 * 0.75, sk = S(0x7a9a6a, { flatShading: false }), cl = S(0x4a3a5a), H = humanoid(K, { k, m: cl, sk, tr: S(0x3a2a2a), chest: cl, arm: sk, pad: 0.9 }), h = H.head; eyes(h, 0xffe040, k);
      add(new T.CylinderGeometry(1.1 * k, 1.3 * k, 1 * k, 10), S(0x2a2a2a), h[0], h[1] + 1.4 * k, h[2]); const hd = K.g.children[K.g.children.length - 1]; void hd; K.beast(); return { top: H.top + 1 * k }; }
    // 시그마편 2 — 차다르누크: 액자 속 악령 · 액자 속 여신 / 바윗덩이 · 극풍 · 그림자 · 세이렌
    if (/차다르누크 (악령|여신)|chadarnook/i.test(n)) { const k = B * 1.3, god = /여신/.test(n), y = pic(k, 9 * k, 12 * k), cv = add(new T.PlaneGeometry(9 * k, 12 * k), S(god ? 0xe8d8b8 : 0x2a1a2a), 0, y, -0.1 * k); void cv;
      if (god) { const H = humanoid(K, { k: k * 0.55, m: S(0xf0e8f0), sk: S(0xf4e4d4, { flatShading: false }), tr: iron(0xd8b048), robe: S(0xf0e8f0, { side: T.DoubleSide }), y: y - 6 * k }); const h = H.head;
        for (let i = 0; i < 6; i++) cyl(K, 0.3 * k, 0.1 * k, [(i - 2.5) * 0.25 * k, h[1] + 0.4 * k, h[2] - 0.5 * k], [(i - 2.5) * 0.5 * k, h[1] - 4 * k, h[2] - 1 * k], S(0xe8c060)); aura(5 * k, y, 0xffe8a0, 0.14); }
      else { const dm = S(0x6a2a3a, { flatShading: false }), hd = grp(K, 0, y + 1.6 * k, 1.6 * k); add(new T.SphereGeometry(2.6 * k, 12, 9), dm, 0, 0, 0, hd).scale.z = 0.8; eyes([0, 0.2 * k, 0.2 * k], 0xffe040, k * 1.8, 0.45, 1.1, hd); add(new T.BoxGeometry(2.4 * k, 0.5 * k, 0.5 * k), eyeM(0x0a0a0a), 0, -1 * k, 2 * k, hd);
        [-1, 1].forEach(sx => { cone(K, 0.6 * k, [sx * 1.6 * k, 1.6 * k, 0], [sx * 3.6 * k, 4 * k, -1 * k], S(0x2a1a1a), hd); const a = grp(K, sx * 3.6 * k, y - 1 * k, 2 * k); cyl(K, 0.9 * k, 0.6 * k, [0, 0, 0], [sx * 3 * k, -2 * k, 3 * k], dm, a); [-1, 0, 1].forEach(c => cone(K, 0.2 * k, [sx * 3 * k, -2 * k, 3 * k], [sx * (3.6 + c * 0.4) * k, -2.6 * k, 4.6 * k], S(0xe8e0d0), a)); anims.push(t => { a.rotation.x = 0.2 * Math.sin(t * 1.6 + sx); }); });
        anims.push(t => { hd.position.z = (1.6 + 0.6 * Math.sin(t * 1.2 + ph)) * k; }); aura(6 * k, y, 0x8a2a4a, 0.12); }
      return { top: y + 7 * k, ls: 7 }; }
    if (/바윗덩이|boulder/i.test(n)) { const k = r / 6, m = S(0x7a6a5a, { roughness: 0.9 }), rk = add(new T.DodecahedronGeometry(3 * k, 1), m, 0, 3 * k, 0); anims.push(t => { rk.rotation.x = t * 1.5; }); return { top: 6.2 * k }; }
    if (/^극풍$/.test(n)) return K.alias('회오리', r);
    if (/악령의 그림자/.test(n)) { const k = r / 9, gm = ghostM(0x1a0a2a), b = grp(K, 0, 0, 0); const bd = add(new T.ConeGeometry(3.4 * k, 12 * k, 12, 1, true), gm, 0, 6 * k, 0, b); bd.rotation.x = Math.PI; add(new T.SphereGeometry(2.2 * k, 10, 8), gm, 0, 12.6 * k, 0, b);
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.35 * k, 6, 5), glowM(0xffe040, 1), sx * 0.8 * k, 12.8 * k, 1.9 * k, b))); anims.push(t => { b.position.y = Math.sin(t * 1.4 + ph) * 0.5 * k; }); return { top: 15 * k }; }
    if (/세이렌|siren/i.test(n)) { const k = r / 7 * 0.8, sk = S(0xf0d8c8, { flatShading: false }), H = humanoid(K, { k, m: sk, sk, tr: S(0x6ab0d0), chest: S(0x6ab0d0), noLegs: 1, y: 3 * k }), h = H.head;
      K.chain([[0, 11 * k, 0], [0, 6 * k, -0.6 * k], [0, 3 * k, -2 * k], [0, 1 * k, -5 * k]], 1.8 * k, 0.4 * k, S(0x4a9ab0, { flatShading: false })); for (let i = 0; i < 7; i++) cyl(K, 0.35 * k, 0.1 * k, [(i - 3) * 0.3 * k, h[1] + 0.6 * k, h[2] - 0.6 * k], [(i - 3) * 0.7 * k, h[1] - 6 * k, h[2] - 2 * k], S(0x3a8aa0));
      [-1, 1].forEach(sx => K.wing(sx, sx * 1.6 * k, 15 * k, -1 * k, 6 * k, mem(0xe8f0f8), sk, 1.8)); const hp = add(new T.TorusGeometry(1.6 * k, 0.2 * k, 6, 16, Math.PI * 1.3), iron(0xd8b048), H.hands[0][0], H.hands[0][1] + 1.5 * k, H.hands[0][2] + 1 * k); hp.rotation.y = Math.PI / 2; K.bob(0.4 * k, 1.6); return { top: H.top + 1 * k }; }
    // 시그마편 3 — 가디언 (무한궤도 위의 거대 방어 기계) · 다다루마 · 오르트로스 · 비블리오타프 · 에어포스
    if (/가디언|guardian/i.test(n)) { const k = B * 1.45, m = iron(0x8a8e96), d = iron(0x2e3036), rd = glowM(0xff3a3a, 0.95), b = grp(K, 0, 0, 0);
      [-1, 1].forEach(sx => { add(new T.BoxGeometry(3 * k, 3.6 * k, 14 * k), d, sx * 5.4 * k, 1.8 * k, 0, b); for (let i = 0; i < 5; i++) add(new T.CylinderGeometry(1.4 * k, 1.4 * k, 3.2 * k, 12), m, sx * 5.4 * k, 1.8 * k, (-5.6 + i * 2.8) * k, b).rotation.z = Math.PI / 2; });
      add(new T.BoxGeometry(9 * k, 4 * k, 12 * k), m, 0, 5 * k, -0.5 * k, b); const tw = grp(K, 0, 7 * k, 0, b); add(new T.CylinderGeometry(4.6 * k, 5.4 * k, 6 * k, 8), m, 0, 3 * k, 0, tw);
      const hd = add(new T.SphereGeometry(3.4 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 6 * k, 0, tw); void hd; K.noSh(add(new T.BoxGeometry(4 * k, 0.6 * k, 0.4 * k), rd, 0, 7.4 * k, 3.2 * k, tw)); K.noSh(add(new T.SphereGeometry(0.8 * k, 10, 8), rd, 0, 4 * k, 4.6 * k, tw));
      [-1, 1].forEach(sx => { const a = grp(K, sx * 5.6 * k, 4.6 * k, 0, tw); add(new T.SphereGeometry(1.6 * k, 10, 8), d, 0, 0, 0, a); cyl(K, 1.2 * k, 1 * k, [0, 0, 0], [sx * 1 * k, -1 * k, 5 * k], m, a); cyl(K, 1.3 * k, 0.9 * k, [sx * 1 * k, -1 * k, 5 * k], [sx * 1 * k, -0.6 * k, 9.6 * k], d, a); K.noSh(add(new T.CircleGeometry(0.8 * k, 10), rd, sx * 1 * k, -0.6 * k, 9.65 * k, a)); anims.push(t => { a.rotation.x = 0.12 * Math.sin(t * 1.5 + sx); }); });
      cyl(K, 0.15 * k, 0.15 * k, [2 * k, 9 * k, -2 * k], [2.6 * k, 14 * k, -3 * k], d, tw); K.noSh(add(new T.SphereGeometry(0.35 * k, 6, 5), rd, 2.6 * k, 14.2 * k, -3 * k, tw)); anims.push(t => { tw.rotation.y = 0.35 * Math.sin(t * 0.6 + ph); });
      return { top: 16 * k, ls: 8 }; }
    if (/다다루마|dadaluma/i.test(n)) { const k = r / 9 * 1.1, sk = S(0xc88a6a, { flatShading: false }), H = humanoid(K, { k, m: S(0x3a3a6a), sk, tr: S(0xd04a3a), chest: sk, arm: sk, pad: 1.6 }), h = H.head; eyes(h, 0x101010, k);
      add(new T.SphereGeometry(1.5 * k, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), S(0x1a1a1a), h[0], h[1] + 0.2 * k, h[2]); H.hands.forEach(hh => add(new T.SphereGeometry(1 * k, 8, 6), sk, ...hh)); K.beast(); return { top: H.top + 0.5 * k }; }
    if (/오르트로스|orthros|ultros/i.test(n)) { const k = r / 10 * 1.1, m = S(0xa05ab0, { flatShading: false, roughness: 0.35 }), b = grp(K, 0, 0, 0); const hd = add(new T.SphereGeometry(4 * k, 16, 12), m, 0, 9 * k, -1 * k, b); hd.scale.set(1, 1.15, 0.95);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(1 * k, 10, 8), S(0xf4f0e0, { flatShading: false }), sx * 1.6 * k, 9 * k, 2.4 * k, b); add(new T.SphereGeometry(0.5 * k, 8, 6), eyeM(0x101010), sx * 1.6 * k, 9 * k, 3.3 * k, b); }); add(new T.TorusGeometry(1 * k, 0.3 * k, 6, 12, Math.PI), S(0x4a1a4a), 0, 6.6 * k, 2.6 * k, b).rotation.z = Math.PI;
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, t0 = grp(K, Math.cos(a) * 2.4 * k, 5 * k, Math.sin(a) * 2.4 * k, b), tt = tent(k * 0.55, 0, 0, m, null, 9); t0.add(tt); tt.rotation.set(Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9); tt.position.set(0, 0, 0); }
      anims.push(t => { b.position.y = Math.sin(t * 1.4 + ph) * 0.4 * k; }); return { top: 14 * k, ls: 7 }; }
    if (/비블리오타프|bibliotaph/i.test(n)) { const k = r / 9, cv = S(0x6a2a2a), pg = S(0xf0e8d8), b = grp(K, 0, 8 * k, 0); [-1, 1].forEach(sx => { const c = add(new T.BoxGeometry(5 * k, 7 * k, 0.4 * k), cv, sx * 2.4 * k, 0, 0, b); c.rotation.y = sx * 0.4; const p = add(new T.BoxGeometry(4.6 * k, 6.6 * k, 0.6 * k), pg, sx * 2.2 * k, 0, 0.4 * k, b); p.rotation.y = sx * 0.4; });
      const ey = K.noSh(add(new T.SphereGeometry(1.2 * k, 12, 9), glowM(0xffe040, 1), 0, 0, 2 * k, b)); add(new T.SphereGeometry(0.5 * k, 8, 6), eyeM(0x101010), 0, 0, 3 * k, b); for (let i = 0; i < 6; i++) cone(K, 0.25 * k, [(i - 2.5) * 0.7 * k, -3.2 * k, 1 * k], [(i - 2.5) * 0.7 * k, -4.4 * k, 1.6 * k], S(0xf0e8d8), b);
      const pp = [0, 1, 2].map(i => add(new T.PlaneGeometry(1.4 * k, 1.8 * k), S(0xf0e8d8, { side: T.DoubleSide }), 0, 0, 0)); anims.push(t => { b.position.y = 8 * k + Math.sin(t * 1.6 + ph) * 0.6 * k; ey.scale.setScalar(1 + 0.1 * Math.sin(t * 4)); pp.forEach((q, i) => { const a = t + i * 2.09; q.position.set(Math.cos(a) * 5 * k, (8 + Math.sin(t * 2 + i) * 2) * k, Math.sin(a) * 5 * k); q.rotation.set(t * 2 + i, a, 0); }); }); return { top: 13 * k }; }
    if (/에어포스|air ?force/i.test(n)) { const k = r / 9, m = iron(0x8a96a8), rd = iron(0xc03a3a), b = grp(K, 0, 8 * k, 0); add(new T.CylinderGeometry(1.4 * k, 1.6 * k, 8 * k, 10), m, 0, 0, 0, b).rotation.x = Math.PI / 2; add(new T.ConeGeometry(1.4 * k, 2.4 * k, 10), rd, 0, 0, 5.2 * k, b).rotation.x = Math.PI / 2;
      [-1, 1].forEach(sx => { add(new T.BoxGeometry(7 * k, 0.3 * k, 2.4 * k), m, sx * 4 * k, 0, 0, b); const pr = grp(K, sx * 5 * k, 0, 1.6 * k, b); [0, 1, 2].forEach(i => add(new T.BoxGeometry(0.3 * k, 2.6 * k, 0.1 * k), S(0x2a2a2a), 0, 0, 0, pr).rotation.z = i * 2.09); anims.push(t => { pr.rotation.z = t * 18; }); });
      add(new T.BoxGeometry(0.3 * k, 2 * k, 1.6 * k), m, 0, 1 * k, -3.6 * k, b); add(new T.SphereGeometry(0.9 * k, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: 0x6ad0ff, transparent: true, opacity: 0.5 }), 0, 1 * k, 2 * k, b);
      anims.push(t => { b.rotation.z = 0.2 * Math.sin(t * 1.3 + ph); b.position.y = 8 * k + Math.sin(t * 2 + ph) * 0.6 * k; }); return { top: 11 * k }; }
    // 시그마편 4 — 케프카 (광대 옷 · 깃털 머리) · 신들의 상 · 구슬 · 신 케프카 (여섯 날개) · 광인의 머리
    if (/신 케프카|god kefka/i.test(n)) { const k = B * 1.6, sk = S(0x9a6ab0, { flatShading: false }), H = humanoid(K, { k, m: sk, sk, tr: iron(0xd8b048), chest: sk, noLegs: 1, y: 4 * k, pad: 1 }), h = H.head; eyes(h, 0xffe040, k);
      K.chain([[0, 12.6 * k, 0], [0, 8 * k, 0], [0, 4 * k, -1 * k], [0, 1 * k, -4 * k]], 2 * k, 0.5 * k, S(0x6a2a4a, { flatShading: false })); for (let i = 0; i < 6; i++) cone(K, 0.6 * k, [(i - 2.5) * 0.4 * k, h[1] + 0.8 * k, h[2] - 0.4 * k], [(i - 2.5) * 1.1 * k, h[1] + 4 * k, h[2] - 1.6 * k], S(0xe8c040));
      [-1, 1].forEach(sx => [0, 1, 2].forEach(i => K.wing(sx, sx * 1.6 * k, (19 - i * 3.4) * k, -1.4 * k, (12 - i * 2) * k, mem([0xf0e8f8, 0x2a1a3a, 0xc04a6a][i]), sk, 1.2 + i * 0.3)));
      const hl = ring(K, 4 * k, 0.22 * k, glowM(0xffe8a0, 0.85), h[0], h[1] + 1 * k, h[2] - 2.6 * k, null, 0); anims.push(t => { hl.rotation.z = t * 0.6; }); aura(10 * k, 12 * k, 0xc06aff, 0.08); K.bob(0.6 * k, 1.2); return { top: H.top + 5 * k, ls: 8 }; }
    if (/광인의 머리/.test(n)) { const k = r / 5, sk = S(0xf0e0d0, { flatShading: false }), hd = grp(K, 0, 5 * k, 0); add(new T.SphereGeometry(2 * k, 14, 10), sk, 0, 0, 0, hd); eyes([0, 0, 0], 0x101010, k * 1.4, 0.5, 1.42, hd);
      for (let i = 0; i < 5; i++) cone(K, 0.5 * k, [(i - 2) * 0.4 * k, 1.4 * k, -0.4 * k], [(i - 2) * 1 * k, 4 * k, -1.2 * k], S(0xe8c040), hd); add(new T.TorusGeometry(0.8 * k, 0.2 * k, 6, 12, Math.PI), S(0xc02040), 0, -0.8 * k, 1.7 * k, hd).rotation.z = Math.PI;
      anims.push(t => { hd.rotation.y = 0.4 * Math.sin(t * 2 + ph); hd.position.y = 5 * k + Math.sin(t * 3 + ph) * 0.5 * k; }); return { top: 10 * k }; }
    if (/케프카|kefka/i.test(n)) { const k = B * 2, rd = S(0xc03a4a), yl = S(0xe8c040), gr = S(0x4a8a5a), sk = S(0xf4ece4, { flatShading: false }), H = humanoid(K, { k, m: gr, sk, tr: yl, chest: rd, arm: yl, pad: 1.1 }), h = H.head; eyes(h, 0x101010, k);
      add(new T.TorusGeometry(0.7 * k, 0.15 * k, 6, 12, Math.PI), S(0xc02040), h[0], h[1] - 0.5 * k, h[2] + 1.3 * k).rotation.z = Math.PI; for (let i = 0; i < 5; i++) cone(K, 0.35 * k, [h[0] + (i - 2) * 0.3 * k, h[1] + 1.2 * k, h[2] - 0.2 * k], [h[0] + (i - 2) * 0.6 * k, h[1] + 4.2 * k, h[2] - 1.6 * k], [rd, yl, S(0xf0f0f0), yl, rd][i]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(K, 0.5 * k, [Math.cos(a) * 1.4 * k, 14.4 * k, Math.sin(a) * 1.2 * k], [Math.cos(a) * 3 * k, 13.6 * k, Math.sin(a) * 2.4 * k], i % 2 ? rd : yl); }
      const cp = add(new T.PlaneGeometry(5 * k, 11 * k), mem(0x6a2a8a), 0, 8.4 * k, -1.8 * k); cp.rotation.x = 0.12; const or = [0, 1, 2].map(i => K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), glowM([0xff4a4a, 0x6ad0ff, 0xffe040][i], 0.95), 0, 0, 0)));
      anims.push(t => { cp.rotation.x = 0.12 + 0.06 * Math.sin(t * 2); or.forEach((o, i) => { const a = t * 1.6 + i * 2.09; o.position.set(Math.cos(a) * 4 * k, (14 + Math.sin(t * 3 + i) * 0.6) * k, Math.sin(a) * 4 * k); }); }); K.beast(); return { top: H.top + 4 * k, ls: 7 }; }
    if (/신들의 상|statue/i.test(n)) { const k = Math.min(r, 30) / 16 * 1.4, st = S(0xb8b0a0, { roughness: 0.85 }), b = grp(K, 0, 0, 0); add(new T.CylinderGeometry(9 * k, 10 * k, 3 * k, 10), st, 0, 1.5 * k, 0, b);
      [[0, 0, 1.25, 0x6a5aa0], [-5.6, -1.6, 1, 0xa04a4a], [5.6, -1.6, 1, 0x4a8a5a]].forEach(([x, z, s, c]) => { const q = grp(K, x * k, 3 * k, z * k, b), n0 = K.g.children.length, H = humanoid(K, { k: k * 0.55 * s, m: st, sk: st, tr: st, chest: st, robe: st }), hh = H.head;
        cone(K, 0.5 * k * s, [0, hh[1] + 0.8 * k * s, 0], [0, hh[1] + 2.4 * k * s, -0.4 * k], st); [-1, 1].forEach(sx => K.wing(sx, sx * 1.4 * k * s, 7.6 * k * s, -0.8 * k, 5 * k * s, st, st, 0.3));
        K.noSh(add(new T.SphereGeometry(0.45 * k * s, 8, 6), glowM(c, 0.95), 0, 7 * k * s, 1.4 * k * s)); K.g.children.slice(n0).forEach(o => q.add(o)); });
      return { top: 16 * k, ls: 8 }; }
    if (/(파란|보라|노랑|빨강) (구슬|\?\?)/.test(n)) { const c = /파란/.test(n) ? 0x4a8aff : /보라/.test(n) ? 0xb06aff : /노랑/.test(n) ? 0xffe040 : 0xff4a4a; return orb(K, { R: r * 0.45, c, ring: 1 }); }
    return 0;
  });

  // ═════════ 홍련 레이드: 차원의 틈 오메가 — 알파편
  window.JamMD.raid(function omegaA(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const iron = (c, o) => S(c, Object.assign({ metalness: 0.5, roughness: 0.38 }, o || {})), mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.55, flatShading: true });
    // 알파편 1 — 카오스: 푸른 피부 거대 악마 · 큰 뿔 · 날개 · 네 원소 (불·물·바람·땅) / 추격 구슬 · 흑수정
    if (/^카오스$|^chaos$/i.test(n)) { const k = B * 1.6, sk = S(0x3a6a8a, { flatShading: false, roughness: 0.5 }), dk = S(0x1a2a3a), gd = iron(0xc8a040), H = humanoid(K, { k, m: sk, sk, tr: gd, chest: sk, arm: sk, pad: 1.8 }), h = H.head;
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.28 * k, 6, 5), glowM(0xff4a3a, 1), sx * 0.55 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)); K.chain([[sx * 1.1 * k, h[1] + 0.8 * k, h[2]], [sx * 3 * k, h[1] + 2 * k, h[2] - 0.6 * k], [sx * 4 * k, h[1] + 4.6 * k, h[2] - 0.4 * k], [sx * 3.4 * k, h[1] + 6.6 * k, h[2] + 0.6 * k]], 0.8 * k, 0.12 * k, S(0xe8dcc0));
        K.wing(sx, sx * 2.4 * k, 15 * k, -1.6 * k, 15 * k, mem(0x2a3a5a), dk, 1.3); H.hands.forEach(hh => [-1, 0, 1].forEach(c => cone(K, 0.15 * k, hh, [hh[0] + c * 0.4 * k, hh[1] - 1.2 * k, hh[2] + 1 * k], S(0xe8dcc0)))); });
      add(new T.BoxGeometry(1.8 * k, 1.2 * k, 1 * k), sk, h[0], h[1] - 0.6 * k, h[2] + 1.2 * k); for (let i = 0; i < 4; i++) cone(K, 0.4 * k, [0, (14 - i * 1.6) * k, -2.2 * k], [0, (14.4 - i * 1.6) * k, -4 * k], gd);
      K.chain([[0, 9 * k, -1.4 * k], [0, 6 * k, -4 * k], [2 * k, 3 * k, -7 * k], [4 * k, 1 * k, -8 * k]], 1.2 * k, 0.2 * k, sk);
      const el = [0xff6a2a, 0x4a9aff, 0x9aff6a, 0xc8a060].map((c, i) => K.noSh(add(new T.SphereGeometry(0.9 * k, 10, 8), glowM(c, 0.95), 0, 0, 0))); anims.push(t => el.forEach((o, i) => { const a = t * 0.9 + i * Math.PI / 2; o.position.set(Math.cos(a) * 7 * k, (12 + Math.sin(t * 2 + i) * 1.2) * k, Math.sin(a) * 7 * k); o.scale.setScalar(1 + 0.15 * Math.sin(t * 5 + i)); }));
      K.beast(); return { top: H.top + 6 * k, ls: 8 }; }
    if (/추격 구슬/.test(n)) return orb(K, { R: r * 0.8, c: 0xff6a3a, dark: 1, ring: 1 });
    if (/흑수정|dark crystal/i.test(n)) { const k = r / 8, c = add(new T.OctahedronGeometry(2.4 * k, 0), new T.MeshStandardMaterial({ color: 0x1a0a2a, emissive: 0x6a2aaa, emissiveIntensity: 0.4, metalness: 0.4, roughness: 0.1 }), 0, 5 * k, 0); c.scale.y = 1.9;
      const h = K.noSh(add(new T.SphereGeometry(3.2 * k, 14, 10), glowM(0x8a4aff, 0.12), 0, 5 * k, 0)); anims.push(t => { c.rotation.y = t; h.scale.setScalar(1 + 0.1 * Math.sin(t * 3 + ph)); }); return { top: 10 * k }; }
    // 알파편 2 — 미드가르드오름 (청록 비늘 · 흰 갈기 · 긴 몸) · 고룡 · 용의 말뚝 · 불덩이
    if (/미드가르드오름|midgardsormr/i.test(n)) return wyrm(K, { k: B * 1.75, m: S(0x3a7a8a, { roughness: 0.4 }), bel: S(0xd8d0b0), hm: S(0xe8e0d0), wm: mem(0x2a5a7a), bm: S(0x2a4a5a), eye: 0x8affff, core: 0x6affe0, mane: S(0xf0f0f0, { flatShading: false }), span: 20, hornL: 6, ls: 8 });
    if (/고룡|ancient dragon/i.test(n)) return wyrm(K, { k: r / 14 * 1.1, m: S(0x6a4a3a), bel: S(0xc8a870), hm: S(0xd8c8a0), wm: mem(0x8a3a2a), eye: 0xffa040, span: 16 });
    if (/용의 말뚝/.test(n)) { const k = r / 4 * 1.1, m = S(0x8a7a6a, { roughness: 0.7 }); const s = add(new T.CylinderGeometry(0.6 * k, 1.4 * k, 7 * k, 6), m, 0, 3.5 * k, 0); void s; cone(K, 0.6 * k, [0, 7 * k, 0], [0, 9 * k, 0], m); const rn = K.noSh(add(new T.TorusGeometry(1.3 * k, 0.15 * k, 6, 16), glowM(0x6affe0, 0.8), 0, 4 * k, 0)); rn.rotation.x = Math.PI / 2;
      anims.push(t => { rn.position.y = (2 + ((t * 2 + ph) % 5)) * k; }); return { top: 9.5 * k }; }
    if (/불덩이/.test(n)) return orb(K, { R: r * 0.9, c: 0xff6a2a, flame: 1 });
    // 알파편 3 — 오메가 (네 다리 거대 전투 기계 · 위 몸통 · 팔 · 붉은 외눈) · 로켓 주먹 · 레벨 측정기 · 뇌력 투사 지점
    if (/^오메가$|^omega$/i.test(n)) { const k = B * 1.6, m = iron(0xb8bec8), d = iron(0x2e3036), gd = iron(0xc8a048), rd = glowM(0xff3a3a, 0.95), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(5 * k, 16, 10), m, 0, 9 * k, 0, b); bd.scale.set(1.3, 0.55, 1.5); add(new T.CylinderGeometry(5.6 * k, 5.6 * k, 0.8 * k, 16), gd, 0, 9 * k, 0, b);
      const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => { const l = grp(K, sx * 4 * k, 9 * k, sz * 4 * k, b); add(new T.SphereGeometry(1.4 * k, 10, 8), gd, 0, 0, 0, l); cyl(K, 1.1 * k, 0.9 * k, [0, 0, 0], [sx * 4 * k, 3 * k, sz * 3 * k], m, l); cyl(K, 0.9 * k, 0.6 * k, [sx * 4 * k, 3 * k, sz * 3 * k], [sx * 5.6 * k, -9 * k, sz * 4.6 * k], d, l);
        add(new T.SphereGeometry(0.9 * k, 8, 6), gd, sx * 4 * k, 3 * k, sz * 3 * k, l); cone(K, 0.7 * k, [sx * 5.6 * k, -8 * k, sz * 4.6 * k], [sx * 5.8 * k, -9 * k, sz * 4.8 * k], gd, l); return l; });
      const tor = grp(K, 0, 11 * k, 0, b); add(new T.CylinderGeometry(2.6 * k, 3.4 * k, 6 * k, 8), m, 0, 3 * k, 0, tor); add(new T.BoxGeometry(9 * k, 1.6 * k, 3 * k), gd, 0, 5.6 * k, 0, tor);
      const hd = add(new T.SphereGeometry(2 * k, 12, 9), m, 0, 7.6 * k, 0.6 * k, tor); hd.scale.set(1, 0.8, 1.2); const ey = K.noSh(add(new T.SphereGeometry(0.8 * k, 10, 8), rd, 0, 7.6 * k, 2.8 * k, tor)); cone(K, 0.4 * k, [0, 8.8 * k, 0], [0, 11 * k, -1.6 * k], gd, tor);
      [-1, 1].forEach(sx => { const a = grp(K, sx * 4.6 * k, 5.4 * k, 0, tor); add(new T.SphereGeometry(1.4 * k, 10, 8), d, 0, 0, 0, a); cyl(K, 0.9 * k, 0.8 * k, [0, 0, 0], [sx * 1.4 * k, -3 * k, 3 * k], m, a); cyl(K, 1.2 * k, 1 * k, [sx * 1.4 * k, -3 * k, 3 * k], [sx * 1.4 * k, -3.4 * k, 8 * k], d, a); K.noSh(add(new T.CircleGeometry(0.8 * k, 10), rd, sx * 1.4 * k, -3.4 * k, 8.05 * k, a)); anims.push(t => { a.rotation.x = 0.15 * Math.sin(t * 1.2 + sx + ph); }); });
      for (let i = 0; i < 8; i++) K.noSh(add(new T.BoxGeometry(0.4 * k, 0.3 * k, 0.4 * k), rd, Math.cos(i * 0.785) * 5.7 * k, 9.1 * k, Math.sin(i * 0.785) * 5.7 * k, b));
      anims.push(t => { tor.rotation.y = 0.3 * Math.sin(t * 0.5 + ph); ey.scale.setScalar(0.85 + 0.2 * Math.sin(t * 4)); legs.forEach((l, i) => { l.rotation.x = 0.04 * Math.sin(t * 2 + i * 1.6); }); b.position.y = 0.2 * k * Math.sin(t * 2); }); return { top: 22 * k, ls: 8 }; }
    if (/로켓 주먹|^주먹$/.test(n)) { const sm = /^주먹$/.test(n) && K.C, fc = sm ? K.C.getHex() : 0, k = r / 6 * (sm ? 1.2 : 0.8), m = sm ? S(fc, { metalness: 0.35, roughness: 0.4, emissive: fc, emissiveIntensity: 0.45 }) : iron(0xb8bec8), d = iron(0x2e3036), y0 = sm ? 28 + 2 * k : 6 * k, b = grp(K, 0, y0, 0); if (sm) b.rotation.x = Math.PI / 2; add(new T.BoxGeometry(3 * k, 3 * k, 3.4 * k), m, 0, 0, 0, b); for (let i = 0; i < 4; i++) add(new T.BoxGeometry(0.6 * k, 0.7 * k, 1 * k), d, (i - 1.5) * 0.75 * k, 0.9 * k, 1.9 * k, b);
      cyl(K, 1.2 * k, 1 * k, [0, 0, -1.6 * k], [0, 0, -4 * k], d, b); const fl = K.noSh(add(new T.ConeGeometry(1 * k, 3 * k, 10, 1, true), glowM(0xffa040, 0.6), 0, 0, -5.4 * k, b)); fl.rotation.x = -Math.PI / 2; anims.push(t => { fl.scale.y = 0.7 + 0.4 * Math.abs(Math.sin(t * 13)); b.position.y = y0 + Math.sin(t * 2 + ph) * 0.5 * k; }); return { top: sm ? y0 + 3 * k : 9 * k }; }
    if (/레벨 측정기/.test(n)) { const k = r / 8, m = iron(0xb8bec8), d = iron(0x2e3036); add(new T.BoxGeometry(3 * k, 9 * k, 3 * k), d, 0, 4.5 * k, 0); const bars = []; for (let i = 0; i < 6; i++) bars.push(K.noSh(add(new T.BoxGeometry(2.2 * k, 0.9 * k, 0.2 * k), glowM(i < 2 ? 0x6aff6a : i < 4 ? 0xffe040 : 0xff3a3a, 0.95), 0, (1.4 + i * 1.3) * k, 1.6 * k)));
      add(new T.BoxGeometry(3.6 * k, 0.6 * k, 3.6 * k), m, 0, 9.2 * k, 0); anims.push(t => { const lv = Math.floor(((t * 1.2 + ph) % 7)); bars.forEach((q, i) => { q.visible = i < lv; }); }); return { top: 10 * k }; }
    if (/뇌력 투사/.test(n)) { const k = r / 5, rg = K.noSh(add(new T.RingGeometry(1.6 * k, 2.2 * k, 24), glowM(0xb06aff, 0.7), 0, 0.2, 0)); rg.rotation.x = -Math.PI / 2; const bm = K.noSh(add(new T.CylinderGeometry(0.4 * k, 1.6 * k, 8 * k, 12, 1, true), glowM(0xb06aff, 0.45), 0, 4 * k, 0));
      anims.push(t => { rg.scale.setScalar(1 + 0.15 * Math.sin(t * 4 + ph)); bm.material.opacity = 0.38 + 0.12 * Math.sin(t * 5); }); return { top: 8 * k }; }
    // 알파편 4 — 오메가 M (검은 은빛 기사 · 검 · 방패) · 오메가 F (흰 여성형 · 칼날 다리 · 원반 날) · 광학 유닛 · 팔 유닛
    if (/오메가 M|omega-?m/i.test(n)) { const k = B * 1.45, m = iron(0x4a5262), sv = iron(0xd0d4dc, { roughness: 0.2 }), gl = glowM(0xff4a3a, 0.95), H = humanoid(K, { k, m, sk: sv, tr: sv, chest: m, arm: m, pad: 1.7 }), h = H.head;
      add(new T.CylinderGeometry(1.4 * k, 1.6 * k, 2.6 * k, 8), m, h[0], h[1] + 0.2 * k, h[2]); K.noSh(add(new T.BoxGeometry(1.8 * k, 0.3 * k, 0.3 * k), gl, h[0], h[1] + 0.2 * k, h[2] + 1.45 * k)); cone(K, 0.5 * k, [0, h[1] + 1.4 * k, 0], [0, h[1] + 4 * k, -1.6 * k], sv);
      [-1, 1].forEach(sx => { cone(K, 0.7 * k, [sx * 2.5 * k, 14.8 * k, 0], [sx * 4.2 * k, 17 * k, -0.6 * k], sv); K.noSh(add(new T.BoxGeometry(0.2 * k, 4 * k, 0.2 * k), gl, sx * 0.8 * k, 11.6 * k, 2.2 * k)); });
      const [hl, hr] = H.hands; stick(K, new T.BoxGeometry(1 * k, 12 * k, 0.25 * k), sv, hr, [hr[0] + 0.4 * k, hr[1] + 12 * k, hr[2] + 2 * k]); add(new T.BoxGeometry(3 * k, 0.5 * k, 0.6 * k), m, hr[0], hr[1] + 0.6 * k, hr[2] + 0.2 * k);
      const sh = add(new T.BoxGeometry(0.6 * k, 7 * k, 4.4 * k), sv, hl[0] - 0.8 * k, hl[1] + 1.4 * k, hl[2] + 0.6 * k); sh.rotation.y = 0.3; K.noSh(add(new T.BoxGeometry(0.62 * k, 4 * k, 0.4 * k), gl, hl[0] - 0.8 * k, hl[1] + 1.4 * k, hl[2] + 0.6 * k)).rotation.y = 0.3;
      K.beast(); return { top: H.top + 3.5 * k, ls: 7 }; }
    if (/오메가 F|omega-?f/i.test(n)) { const k = B * 1.4, w = iron(0xe8ecf4, { roughness: 0.2 }), d = iron(0x3a3e4a), gl = glowM(0x6ad0ff, 0.95), H = humanoid(K, { k, m: d, sk: w, tr: w, chest: w, arm: w, noLegs: 1, y: 2 * k, pad: 1 }), h = H.head;
      [-1, 1].forEach(sx => { stick(K, new T.BoxGeometry(0.6 * k, 11 * k, 1.6 * k), w, [sx * 1.2 * k, 11 * k, 0], [sx * 1.6 * k, 0.3 * k, 1 * k]); K.noSh(add(new T.BoxGeometry(0.3 * k, 0.3 * k, 0.3 * k), gl, sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.35 * k));
        cone(K, 0.4 * k, [sx * 0.8 * k, h[1] + 0.6 * k, h[2] - 0.4 * k], [sx * 2.8 * k, h[1] + 2.8 * k, h[2] - 2.6 * k], w); const th = add(new T.BoxGeometry(0.6 * k, 6 * k, 1.6 * k), w, sx * 2.4 * k, 15 * k, -2.4 * k); th.rotation.set(-0.4, 0, sx * 0.5); });
      const dk = H.hands.map((hh, i) => { const dd = grp(K, hh[0] + (i ? 1 : -1) * 1.2 * k, hh[1] + 0.4 * k, hh[2] + 1 * k); ring(K, 2 * k, 0.15 * k, gl, 0, 0, 0, dd, 0); for (let j = 0; j < 6; j++) { const a = j * 1.047; cone(K, 0.3 * k, [Math.cos(a) * 1.8 * k, Math.sin(a) * 1.8 * k, 0], [Math.cos(a + 0.4) * 2.8 * k, Math.sin(a + 0.4) * 2.8 * k, 0], w, dd); } return dd; });
      for (let i = 0; i < 5; i++) cyl(K, 0.3 * k, 0.1 * k, [(i - 2) * 0.3 * k, h[1] + 0.6 * k, h[2] - 0.6 * k], [(i - 2) * 0.6 * k, h[1] - 4 * k, h[2] - 2 * k], S(0x8a90a0, { metalness: 0.6 }));
      anims.push(t => dk.forEach((dd, i) => { dd.rotation.z = t * (i ? 4 : -4); })); K.beast(); return { top: H.top + 2 * k, ls: 7 }; }
    if (/광학 유닛|optical/i.test(n)) { const k = r / 8, m = iron(0xb8bec8), b = grp(K, 0, 8 * k, 0); add(new T.SphereGeometry(2.4 * k, 14, 10), m, 0, 0, 0, b); add(new T.CylinderGeometry(1.6 * k, 1.6 * k, 1.2 * k, 16), iron(0x2e3036), 0, 0, 2 * k, b).rotation.x = Math.PI / 2;
      const ey = K.noSh(add(new T.CircleGeometry(1.2 * k, 16), glowM(0xff3a3a, 0.95), 0, 0, 2.65 * k, b)); ring(K, 3.4 * k, 0.2 * k, glowM(0xff6a3a, 0.7), 0, 0, 0, b, 0); anims.push(t => { b.position.y = 8 * k + Math.sin(t * 2 + ph) * 0.6 * k; b.rotation.y = 0.4 * Math.sin(t * 0.8 + ph); ey.scale.setScalar(0.8 + 0.25 * Math.sin(t * 5)); }); return { top: 11 * k }; }
    if (/팔 유닛|arm unit/i.test(n)) { const k = r / 6 * 1.8, m = iron(0xb8bec8), d = iron(0x2e3036), b = grp(K, 0, 7 * k, 0); add(new T.SphereGeometry(1.4 * k, 10, 8), d, 0, 0, 0, b); cyl(K, 0.9 * k, 0.8 * k, [0, 0, 0], [0, -3 * k, 2 * k], m, b); cyl(K, 1.1 * k, 0.9 * k, [0, -3 * k, 2 * k], [0, -3.4 * k, 6 * k], d, b);
      K.noSh(add(new T.CircleGeometry(0.7 * k, 10), glowM(0xff3a3a, 0.95), 0, -3.4 * k, 6.05 * k, b)); anims.push(t => { b.rotation.y = t * 0.8 + ph; b.position.y = 7 * k + Math.sin(t * 2 + ph) * 0.4 * k; }); return { top: 9 * k }; }
    return 0;
  });
  // ═════════ 절 알테마 (+ 극 토벌전 공용): 가루다 · 수파르나 · 치라다 · 이프리트 · 타이탄 · 라하브레아 · 알테마 웨폰 · 마도 비트
  window.JamMD.raid(function uwu(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.55, flatShading: true });
    // 가루다 자매 — 깃털 머리 · 큰 날개 · 새 발톱 다리 (가루다 = 초록, 수파르나 = 청록, 치라다 = 분홍)
    const bird = (k, c, fc) => { const sk = S(c.s, { flatShading: false }), fe = S(c.f), H = humanoid(K, { k, m: fe, sk, tr: fe, chest: sk, arm: sk, noLegs: 1, y: 2 * k, pad: 0.8 }), h = H.head;
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(0xffe040), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.25 * k);
        cyl(K, 0.9 * k, 0.5 * k, [sx * 1 * k, 10.6 * k, 0], [sx * 1.3 * k, 5.4 * k, 1 * k], fe); cyl(K, 0.5 * k, 0.3 * k, [sx * 1.3 * k, 5.4 * k, 1 * k], [sx * 1.3 * k, 1 * k, -0.4 * k], S(0xd8b048));
        [-0.5, 0, 0.5].forEach(d => cone(K, 0.18 * k, [sx * 1.3 * k, 1 * k, -0.4 * k], [sx * 1.3 * k + d * k, 0.1, 1 * k], S(0x2a2a2a)));
        const w = K.wing(sx, sx * 1.8 * k, 15 * k, -1 * k, 11 * k, mem(c.w), fe, 1.6); void w; });
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.28; cone(K, 0.4 * k, [h[0] + Math.sin(a) * 1 * k, h[1] + 0.8 * k, h[2] - 0.4 * k], [h[0] + Math.sin(a) * 3.4 * k, h[1] + 2.6 * k - Math.abs(i - 4) * 0.4 * k, h[2] - 3.4 * k], S(fc)); }
      add(new T.ConeGeometry(2.6 * k, 4.4 * k, 12, 1, true), mem(c.f), 0, 9.6 * k, 0).rotation.x = Math.PI; // 깃털 치마
      for (let i = 0; i < 5; i++) cone(K, 0.5 * k, [(i - 2) * 0.6 * k, 9 * k, -1 * k], [(i - 2) * 1 * k, 3 * k, -4.6 * k], S(c.w));
      K.bob(0.5 * k, 1.4); return H; };
    // 가루다 · 수파르나 · 치라다는 models3d.js 의 동글동글한 병아리 새 모델을 씀 (극 가루다 · 절 알테마 공용)
    // 이프리트 — 근육질 붉은 짐승 · 크게 휜 뿔 · 불 갈기 · 발굽 · 가슴 불꽃
    if (/^이프리트$|^ifrit$/i.test(n)) { const k = B * 1.55, sk = S(0x8a2a1a, { flatShading: false, roughness: 0.55 }), dk = S(0x3a1a14), hn = S(0x2a2420, { roughness: 0.4 }), H = humanoid(K, { k, m: sk, sk, tr: dk, chest: sk, arm: sk, pad: 1.8 }), h = H.head;
      add(new T.BoxGeometry(1.6 * k, 1.3 * k, 1.8 * k), sk, h[0], h[1] - 0.5 * k, h[2] + 1.2 * k); [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.28 * k, 6, 5), glowM(0xffe040, 1), sx * 0.55 * k, h[1] + 0.2 * k, h[2] + 1.3 * k));
        K.chain([[sx * 1.1 * k, h[1] + 0.8 * k, h[2]], [sx * 3.2 * k, h[1] + 1.2 * k, h[2] - 1.4 * k], [sx * 4.6 * k, h[1] + 3.6 * k, h[2] - 1 * k], [sx * 4 * k, h[1] + 6 * k, h[2] + 1.4 * k], [sx * 3 * k, h[1] + 6.6 * k, h[2] + 3 * k]], 0.9 * k, 0.12 * k, hn);
        H.hands.forEach(hh => [-1, 0, 1].forEach(c => cone(K, 0.15 * k, hh, [hh[0] + c * 0.4 * k, hh[1] - 1.1 * k, hh[2] + 1 * k], hn))); add(new T.BoxGeometry(1.4 * k, 1 * k, 1.8 * k), hn, sx * 1.25 * k, 0.5 * k, 0.4 * k); });
      const mn = []; for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.3, f = K.noSh(add(new T.ConeGeometry(0.8 * k, 3.4 * k, 8), glowM(i % 2 ? 0xff7a20 : 0xffc040, 0.75), Math.sin(a) * 1.8 * k, h[1] + 1 * k - Math.abs(i - 4) * 0.8 * k, h[2] - 1.2 * k - Math.cos(a) * 0.6 * k)); f.rotation.x = -0.6; mn.push(f); }
      for (let i = 0; i < 6; i++) { const f = K.noSh(add(new T.ConeGeometry(0.6 * k, 2.4 * k, 8), glowM(0xff6a20, 0.7), (i % 2 ? 1 : -1) * 2.6 * k, (14.6 + (i % 3) * 0.3) * k, (-0.6 - Math.floor(i / 2) * 0.4) * k)); mn.push(f); }
      const ch = add(new T.SphereGeometry(1.2 * k, 12, 9), lit(0xff8a20, 1.4), 0, 12.4 * k, 1.9 * k); const tl = grp(K, 0, 9 * k, -1.6 * k); K.chain([[0, 0, 0], [0, -2 * k, -3 * k], [1 * k, -4 * k, -6 * k], [2.4 * k, -4.6 * k, -8 * k]], 0.8 * k, 0.25 * k, sk, tl);
      const tf = K.noSh(add(new T.ConeGeometry(0.7 * k, 2.4 * k, 8), glowM(0xff8a20, 0.8), 2.6 * k, -4 * k, -8.4 * k, tl)); mn.push(tf); flick(K, mn, 8, 1, 0.2); anims.push(t => { tl.rotation.y = 0.3 * Math.sin(t * 1.1 + ph); ch.material.emissiveIntensity = 1 + 0.4 * Math.sin(t * 4); });
      K.beast(); return { top: H.top + 6 * k, ls: 7 }; }
    // 타이탄 — 바위 거인 · 넓은 어깨 바위 · 바위 관 · 주황 용암 틈
    if (/^타이탄$|^titan$/i.test(n)) { const k = B * 1.5, st = S(0x7a6a58, { roughness: 0.9 }), dk = S(0x4a4038, { roughness: 0.9 }), lv = 0xff8a30, b = grp(K, 0, 0, 0);
      const tor = add(new T.DodecahedronGeometry(5.4 * k, 1), st, 0, 12 * k, 0, b); tor.scale.set(1.2, 1.05, 0.85); add(new T.DodecahedronGeometry(3.6 * k, 0), dk, 0, 6.6 * k, 0, b).scale.set(1.2, 0.8, 0.9);
      const hd = grp(K, 0, 18 * k, 1.4 * k, b); add(new T.DodecahedronGeometry(2.2 * k, 0), st, 0, 0, 0, hd).scale.set(1, 0.9, 1); [-1, 1].forEach(sx => { const e = K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(lv, 1), sx * 0.8 * k, 0.2 * k, 1.8 * k, hd)); e.scale.set(1.5, 0.6, 0.5); });
      add(new T.BoxGeometry(2.6 * k, 0.8 * k, 1 * k), dk, 0, -1.2 * k, 1.6 * k, hd); for (let i = 0; i < 5; i++) cone(K, 0.6 * k, [(i - 2) * 0.8 * k, 1.4 * k, -0.2 * k], [(i - 2) * 1.3 * k, (3.6 - Math.abs(i - 2) * 0.5) * k, -0.8 * k], dk, hd);
      const arms = [-1, 1].map(sx => { const a = grp(K, sx * 6.6 * k, 15 * k, 0, b); const sh = add(new T.DodecahedronGeometry(3 * k, 0), dk, 0, 0.6 * k, 0, a); sh.scale.set(1.2, 0.9, 1.1); cyl(K, 1.8 * k, 1.5 * k, [0, -1 * k, 0], [sx * 0.6 * k, -6 * k, 1 * k], st, a);
        const f = add(new T.DodecahedronGeometry(2.4 * k, 0), st, sx * 0.8 * k, -8.4 * k, 1.6 * k, a); f.scale.y = 1.2; K.noSh(add(new T.BoxGeometry(0.25 * k, 3 * k, 0.25 * k), glowM(lv, 0.9), sx * 1.6 * k, -4 * k, 1.4 * k, a)); return a; });
      [-1, 1].forEach(sx => { cyl(K, 2 * k, 1.7 * k, [sx * 2.4 * k, 6 * k, 0], [sx * 2.8 * k, 1.4 * k, 0.3 * k], st, b); add(new T.BoxGeometry(3.2 * k, 1.6 * k, 4 * k), dk, sx * 2.8 * k, 0.8 * k, 0.6 * k, b); });
      [[0, 13, 4.4, 0.3], [-2.6, 11, 4, -0.5], [2.4, 10.4, 4, 0.6], [-3.4, 14.5, 3, 0.2]].forEach(([x, y, z, rz]) => K.noSh(add(new T.BoxGeometry(0.3 * k, 3.4 * k, 0.3 * k), glowM(lv, 0.9), x * k, y * k, z * k, b)).rotation.z = rz);
      anims.push(t => { arms.forEach((a, i) => { a.rotation.x = 0.2 * Math.sin(t * 0.9 + i * Math.PI + ph); }); hd.rotation.y = 0.15 * Math.sin(t * 0.5 + ph); }); K.beast(); return { top: 22 * k, ls: 8 }; }
    // 라하브레아 — 아씨엔: 검은 두건 망토 · 붉은 가면 · 손에 어둠 구슬
    if (/라하브레아|lahabrea/i.test(n)) { const k = B * 1.25, bk = S(0x1a1a22, { side: T.DoubleSide, roughness: 0.6 }), H = humanoid(K, { k, m: bk, sk: S(0xd8ccc0, { flatShading: false }), tr: S(0x6a1a1a), chest: bk, arm: bk, robe: bk, pad: 1 }), h = H.head;
      add(new T.SphereGeometry(1.9 * k, 12, 9, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.62), bk, h[0], h[1] + 0.1 * k, h[2] - 0.3 * k); const mk = add(new T.SphereGeometry(1.45 * k, 12, 9, 0, Math.PI), S(0xb02020, { roughness: 0.3 }), h[0], h[1], h[2] + 0.05 * k); mk.scale.z = 1.08;
      [-1, 1].forEach(sx => add(new T.BoxGeometry(0.55 * k, 0.16 * k, 0.1 * k), eyeM(0x0a0a0a), sx * 0.5 * k, h[1] + 0.25 * k, h[2] + 1.5 * k)); add(new T.BoxGeometry(0.12 * k, 1.4 * k, 0.1 * k), eyeM(0x0a0a0a), 0, h[1] - 0.3 * k, h[2] + 1.55 * k);
      const hr = H.hands[1], ob = add(new T.SphereGeometry(0.9 * k, 12, 9), new T.MeshStandardMaterial({ color: 0x1a0a2a, emissive: 0x8a2aff, emissiveIntensity: 0.5 }), hr[0], hr[1] + 1.4 * k, hr[2] + 0.6 * k); const oh = K.noSh(add(new T.SphereGeometry(1.5 * k, 12, 9), glowM(0x8a2aff, 0.25), hr[0], hr[1] + 1.4 * k, hr[2] + 0.6 * k));
      const sm = [0, 1, 2, 3].map(() => K.noSh(add(new T.SphereGeometry(1.4 * k, 8, 6), glowM(0x3a1a4a, 0.25), 0, 0, 0))); anims.push(t => { oh.scale.setScalar(1 + 0.2 * Math.sin(t * 4)); ob.rotation.y = t; sm.forEach((s, i) => { const q = (t * 0.4 + i / 4) % 1; s.position.set(Math.cos(i * 1.57 + t) * 3 * k, q * 6 * k, Math.sin(i * 1.57 + t) * 3 * k); s.material.opacity = 0.25 * (1 - q); }); });
      K.bob(0.3 * k, 1.4); return { top: H.top + 1 * k, ls: 7 }; }
    // 알테마 웨폰 — 거대 마도 병기: 초록 회색 장갑 · 금빛 테 · 어깨 큰 장갑 · 등 날개판 · 칼날 팔 · 가슴 노란 빛
    if (/알테마 웨폰|ultima weapon/i.test(n)) { const k = B * 1.55, out = mech(K, k, { c: 0x6a7a72, tr: 0xc8a048, arm: 'blade', wings: 1, crest: 1, eye: 0xffc040, wide: 6, ls: 8 });
      [-1, 1].forEach(sx => { const pd = add(new T.BoxGeometry(4 * k, 1 * k, 5 * k), K.S(0x5a6a62, { metalness: 0.6, roughness: 0.35 }), sx * 7.6 * k, 17.4 * k, 0); pd.rotation.z = sx * 0.35; for (let i = 0; i < 3; i++) cone(K, 0.4 * k, [sx * (6.4 + i * 1.2) * k, (18 + i * 0.4) * k, 0], [sx * (6.8 + i * 1.4) * k, (20 + i * 0.4) * k, -0.6 * k], K.S(0xc8a048, { metalness: 0.7 })); });
      const co = K.noSh(add(new T.SphereGeometry(1.6 * k, 12, 9), glowM(0xffd040, 0.95), 0, 13.4 * k, 3 * k)); const ah = K.noSh(add(new T.SphereGeometry(3.4 * k, 12, 9), glowM(0xffd040, 0.18), 0, 13.4 * k, 3 * k));
      for (let i = 0; i < 3; i++) cyl(K, (1.6 - i * 0.3) * k, (1.3 - i * 0.3) * k, [0, (8 - i * 2.4) * k, (-2 - i * 1.4) * k], [0, (5.6 - i * 2.4) * k, (-3.4 - i * 1.4) * k], K.S(0x5a6a62, { metalness: 0.6 }));
      anims.push(t => { ah.scale.setScalar(1 + 0.2 * Math.sin(t * 2.4)); co.scale.setScalar(0.9 + 0.1 * Math.sin(t * 2.4)); }); return out; }
    if (/마도 비트|magitek bit/i.test(n)) { const k = r / 6 * 0.7, m = K.S(0x8a9098, { metalness: 0.6, roughness: 0.3 }), b = grp(K, 0, 7 * k, 0); const bd = add(new T.ConeGeometry(1.4 * k, 4 * k, 4), m, 0, 0, 0, b); bd.rotation.x = Math.PI / 2;
      [-1, 1].forEach(sx => { const f = add(new T.BoxGeometry(2.4 * k, 0.2 * k, 1.4 * k), m, sx * 1.4 * k, 0, -0.8 * k, b); f.rotation.z = sx * 0.3; }); K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0xffc040, 1), 0, 0, 2 * k, b));
      K.noSh(add(new T.ConeGeometry(0.6 * k, 2 * k, 8, 1, true), glowM(0x6ad0ff, 0.5), 0, 0, -2.8 * k, b)).rotation.x = -Math.PI / 2; anims.push(t => { b.position.y = 7 * k + Math.sin(t * 2.4 + ph) * 0.6 * k; b.rotation.y = 0.3 * Math.sin(t * 1.2 + ph); }); return { top: 9.5 * k }; }
    return 0;
  });
  // ═════════ 신생 극 토벌전: 리바이어선 · 라무 · 극왕 모그루 모그 · 시바 (+ 쫄)
  // 여인 꼴 공용 (시바 · 소피아 · 락슈미 · 츠쿠요미 …): 머리칼 가닥 · 눈 · 드레스 치마
  function woman(K, o) { const { T, add, S, eyeM } = K, k = o.k, sk = o.sk, H = humanoid(K, { k, m: o.m || sk, sk, tr: o.tr || sk, chest: o.chest || sk, arm: o.arm || sk, robe: o.robe, noLegs: o.noLegs, y: o.y, pad: o.pad || 0.85 }), h = H.head;
    const hc = S(o.hair, { flatShading: false }); add(new T.SphereGeometry(1.5 * k, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.55), hc, h[0], h[1] + 0.1 * k, h[2] - 0.1 * k);
    for (let i = 0; i < (o.strands || 9); i++) { const a = (i / ((o.strands || 9) - 1) - 0.5) * 2.6; cyl(K, 0.42 * k, 0.12 * k, [h[0] + Math.sin(a) * 1.1 * k, h[1] + 0.3 * k, h[2] - Math.cos(a) * 0.9 * k], [h[0] + Math.sin(a) * 1.7 * k, h[1] - (o.hairL || 7) * k, h[2] - Math.cos(a) * 1.6 * k - 0.8 * k], hc); }
    [-1, 1].forEach(sx => add(new T.SphereGeometry(0.2 * k, 6, 5), eyeM(o.eye || 0x2a2a3a), sx * 0.5 * k, h[1] + 0.15 * k, h[2] + 1.28 * k)); return H; }

  window.JamMD.raid(function exArr(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.45, flatShading: true });
    const water = (R, y) => { const w = K.noSh(add(new T.RingGeometry(R * 0.4, R, 32), new T.MeshStandardMaterial({ color: 0x6ac0ff, emissive: 0x2a7ad0, emissiveIntensity: 0.4, transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide }), 0, y || 0.2, 0)); w.rotation.x = -Math.PI / 2; anims.push(t => { w.scale.setScalar(1 + 0.06 * Math.sin(t * 2 + ph)); w.material.opacity = 0.45 + 0.15 * Math.sin(t * 2 + ph); }); return w; };
    // 리바이어선 — 물에서 솟은 짙푸른 바다뱀: 머리 지느러미 볏 · 옆 지느러미 · 수염 · 물 밖으로 굽이치는 몸
    if (/^리바이어선$|^leviathan$/i.test(n)) { const k = B * 1.9, m = S(0x1e4a8a, { roughness: 0.3, metalness: 0.2, flatShading: false }), bel = S(0xd8e8f0, { flatShading: false }), fn = mem(0x4ab0e0), tq = S(0x7ae0ff, { roughness: 0.2 });
      const ng = grp(K, 0, 0, 0), sp = [[0, -1, -2], [0, 6, -1], [0, 13, 1.4], [0, 18.6, 4.4], [0, 21.4, 7.6]].map(p => p.map(v => v * k)); K.chain(sp, 3.2 * k, 2 * k, m, ng);
      for (let i = 0; i < 6; i++) { const q = add(new T.SphereGeometry(1.5 * k, 10, 8), bel, 0, (2 + i * 3.2) * k, (0.4 + i * 1 + (i > 3 ? 1 : 0)) * k + 1.8 * k, ng); q.scale.set(1.1, 0.5, 0.5); }
      for (let i = 0; i < 7; i++) { const y = (3 + i * 2.6) * k, z = (-2.2 + i * 0.9) * k; const f = add(new T.ConeGeometry(1.2 * k, 3.4 * k, 3), fn, 0, y + 0.6 * k, z - 2 * k, ng); f.rotation.x = -0.9; f.scale.z = 0.2; }
      const hd = grp(K, 0, 22 * k, 9 * k, ng), sk = add(new T.SphereGeometry(2.4 * k, 14, 10), m, 0, 0, 0, hd); sk.scale.set(1, 0.85, 1.2); const sn = add(new T.BoxGeometry(2.6 * k, 1.5 * k, 4.6 * k), m, 0, -0.3 * k, 3 * k, hd); sn.rotation.x = 0.12;
      const jw = grp(K, 0, -1.1 * k, 0.8 * k, hd); add(new T.BoxGeometry(2.2 * k, 0.6 * k, 4.2 * k), bel, 0, -0.2 * k, 2.2 * k, jw); const th = S(0xf8f4ec);
      [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) cone(K, 0.15 * k, [sx * 0.9 * k, -0.9 * k, (1.6 + i * 0.9) * k], [sx * 0.9 * k, -1.5 * k, (1.6 + i * 0.9) * k], th, hd);
        K.noSh(add(new T.SphereGeometry(0.42 * k, 10, 8), glowM(0xfff060, 1), sx * 1.2 * k, 0.5 * k, 1.6 * k, hd));
        const cf = add(new T.ConeGeometry(2.2 * k, 5.4 * k, 3), fn, sx * 2.6 * k, 0.4 * k, -1.6 * k, hd); cf.rotation.set(-1.2, 0, sx * 1.1); cf.scale.z = 0.25; // 볼 지느러미
        K.chain([[sx * 1.2 * k, -0.8 * k, 4.4 * k], [sx * 2.4 * k, -1.8 * k, 5.6 * k], [sx * 3 * k, -3.6 * k, 5.4 * k]], 0.15 * k, 0.05 * k, tq, hd); // 수염
        const sf = grp(K, sx * 3 * k, 15 * k, 3 * k, ng); const w = add(new T.ConeGeometry(3 * k, 8 * k, 3), fn, sx * 3.4 * k, 0, -1 * k, sf); w.rotation.set(0.3, 0, -sx * 1.25); w.scale.z = 0.22; anims.push(t => { sf.rotation.z = sx * 0.2 * Math.sin(t * 1.8 + ph); }); });
      const cr = add(new T.ConeGeometry(2.6 * k, 7 * k, 3), fn, 0, 2.8 * k, -2.4 * k, hd); cr.rotation.x = -1.1; cr.scale.z = 0.2; // 머리 볏
      [[-14, -6], [12, -10], [-6, -16]].forEach(([x, z], i) => { const ar = add(new T.TorusGeometry(4 * k * (1 - i * 0.15), 1.9 * k * (1 - i * 0.2), 8, 16, Math.PI), m, x * k, 0, z * k); ar.rotation.y = 0.6 + i; const fi = add(new T.ConeGeometry(1 * k, 3 * k, 3), fn, x * k, 4.8 * k * (1 - i * 0.15) + 1.4 * k, z * k); fi.rotation.y = 0.6 + i; fi.scale.z = 0.25; });
      water(9 * k); anims.push(t => { ng.rotation.z = 0.05 * Math.sin(t * 0.9 + ph); ng.rotation.x = 0.04 * Math.sin(t * 0.7 + ph); hd.rotation.x = 0.08 * Math.sin(t * 1.2 + ph); jw.rotation.x = 0.1 + 0.18 * Math.max(0, Math.sin(t * 0.8 + ph)); });
      return { top: 26 * k, ls: 8 }; }
    if (/리바이어선 꼬리|leviathan.*tail/i.test(n)) { const k = r / 10 * 1.2, m = S(0x1e4a8a, { roughness: 0.3, metalness: 0.2, flatShading: false }), fn = mem(0x4ab0e0), tg = grp(K, 0, 0, 0);
      K.chain([[0, -1 * k, 0], [0, 5 * k, 0.6 * k], [0, 9 * k, 2.4 * k], [0, 11 * k, 5 * k]], 2.4 * k, 0.8 * k, m, tg); [-1, 1].forEach(sx => { const f = add(new T.ConeGeometry(3 * k, 6 * k, 3), fn, sx * 2.4 * k, 12 * k, 6.4 * k, tg); f.rotation.set(0.4, 0, -sx * 1.2); f.scale.z = 0.2; });
      water(5 * k); anims.push(t => { tg.rotation.z = 0.15 * Math.sin(t * 1.5 + ph); }); return { top: 14 * k }; }
    // 사하긴: 그냥 물고기 몸통에 다리 두 개가 띡 달린 모양 (뒤뚱뒤뚱 걸음)
    if (/사하긴|sahagin/i.test(n)) { const tooth = /이빨/.test(n), k = r / 8 * 1.4, m = S(tooth ? 0x2a8a7a : 0x3a7ac0, { flatShading: false, roughness: 0.35 }), bel = S(0xe8e4c8, { flatShading: false }), fn = S(tooth ? 0xe05a5a : 0xf0a838, { flatShading: false, side: T.DoubleSide }), lg = S(0xe8b060, { flatShading: false });
      const g = K.g, body = new T.Group(); body.position.y = 6.2 * k; g.add(body); const bAdd = (geo, mat, x, y, z) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; body.add(o); return o; };
      bAdd(new T.SphereGeometry(3 * k, 22, 16), m, 0, 0, 0).scale.set(0.8, 0.95, 1.45);   // 몸통 (앞뒤로 긴 물고기)
      bAdd(new T.SphereGeometry(2.5 * k, 18, 12), bel, 0, -0.9 * k, 0.4 * k).scale.set(0.7, 0.6, 1.3);   // 흰 배
      const tl = bAdd(new T.ConeGeometry(2.2 * k, 3 * k, 4), fn, 0, 0.2 * k, -5.2 * k); tl.rotation.x = -Math.PI / 2; tl.scale.x = 0.18;   // 꼬리지느러미
      const ds = bAdd(new T.ConeGeometry(1.6 * k, 2.6 * k, 4), fn, 0, 3 * k, -0.6 * k); ds.scale.z = 1.6; ds.scale.x = 0.15;   // 등지느러미
      const pf = [-1, 1].map(sx => { const f = bAdd(new T.ConeGeometry(0.9 * k, 2 * k, 4), fn, sx * 2.3 * k, -0.4 * k, 1 * k); f.rotation.z = sx * 1.9; f.scale.z = 0.2; return f; });   // 옆지느러미
      [-1, 1].forEach(sx => { bAdd(new T.SphereGeometry(0.85 * k, 12, 10), S(0xffffff, { flatShading: false }), sx * 1.4 * k, 1.1 * k, 3 * k); bAdd(new T.SphereGeometry(0.45 * k, 10, 8), eyeM(0x101010), sx * 1.6 * k, 1.2 * k, 3.6 * k); });   // 왕눈
      bAdd(new T.TorusGeometry(0.7 * k, 0.22 * k, 8, 14, Math.PI), S(0x8a2a3a, { flatShading: false }), 0, -0.6 * k, 4.2 * k).rotation.x = Math.PI;   // 입
      const legs = [-1, 1].map(sx => { const p = new T.Group(); p.position.set(sx * 1.1 * k, 3.6 * k, 0); g.add(p); const t = new T.Mesh(new T.CylinderGeometry(0.28 * k, 0.28 * k, 3.4 * k, 8), lg); t.position.y = -1.7 * k; t.castShadow = true; p.add(t);
        const ft = new T.Mesh(new T.BoxGeometry(1.2 * k, 0.35 * k, 1.8 * k), lg); ft.position.set(0, -3.4 * k, 0.5 * k); ft.castShadow = true; p.add(ft); return p; });   // 다리 두 개 + 납작 발
      anims.push(t => { const w = Math.sin(t * 7 + ph); legs[0].rotation.x = w * 0.45; legs[1].rotation.x = -w * 0.45; body.rotation.z = w * 0.1; body.position.y = 6.2 * k + Math.abs(w) * 0.35 * k; tl.rotation.y = Math.sin(t * 9 + ph) * 0.4; pf.forEach((f, j) => { f.rotation.x = Math.sin(t * 8 + j) * 0.4; }); });
      K.beast(); return { top: 10 * k }; }
    if (/물거품|bubble/i.test(n) && !/^기분 나쁜/.test(n)) { const k = r / 6 * 1.8, wv = /파도치는|wave/i.test(n), b = K.noSh(add(new T.SphereGeometry(2.4 * k, 18, 12), new T.MeshStandardMaterial({ color: wv ? 0x4a9fe8 : 0xf0d040, emissive: wv ? 0x2a6ad0 : 0xc09020, emissiveIntensity: 0.35, transparent: true, opacity: 0.75, roughness: 0.05, depthWrite: false }), 0, 3.4 * k, 0));
      const hl = K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0xffffff, 0.8), -0.9 * k, 4.6 * k, 1.6 * k)); void hl; anims.push(t => { b.scale.set(1 + 0.05 * Math.sin(t * 3 + ph), 1 - 0.05 * Math.sin(t * 3 + ph), 1); }); K.bob(0.3 * k, 1.6); return { top: 6.4 * k }; }
    if (/마법 장벽 발동기/.test(n)) { const k = r / 5 * 0.8, st = S(0x6a6a72, { metalness: 0.5 }); add(new T.CylinderGeometry(1.4 * k, 1.8 * k, 1.2 * k, 8), st, 0, 0.6 * k, 0); add(new T.CylinderGeometry(0.5 * k, 0.7 * k, 5 * k, 8), st, 0, 3.5 * k, 0);
      const cr = add(new T.OctahedronGeometry(1 * k, 0), lit(0x6ad0ff, 1), 0, 7 * k, 0); cr.scale.y = 1.6; const sh = K.noSh(add(new T.SphereGeometry(2.2 * k, 12, 9), glowM(0x6ad0ff, 0.15), 0, 7 * k, 0)); anims.push(t => { cr.rotation.y = t * 1.5; sh.scale.setScalar(1 + 0.12 * Math.sin(t * 3 + ph)); }); return { top: 9 * k }; }
    // 라무 — 흰 수염 현자: 푸른 망토 · 금빛 깃 · 뾰족 모자 · 번개 지팡이 · 번개 기운 / 잿빛 중재자
    if (/^라무$|^ramuh$/i.test(n)) { const k = B * 1.95, rb = S(0x2a3a7a, { side: T.DoubleSide, flatShading: false }), gd = S(0xd8b048, { metalness: 0.6, roughness: 0.3 }), sk = S(0xe8d4c0, { flatShading: false }), wh = S(0xf4f4f0, { flatShading: false });
      const H = humanoid(K, { k, m: rb, sk, tr: gd, chest: rb, arm: rb, robe: rb, pad: 1.1 }), h = H.head; [-1, 1].forEach(sx => add(new T.SphereGeometry(0.18 * k, 6, 5), eyeM(0x6ad0ff), sx * 0.5 * k, h[1] + 0.25 * k, h[2] + 1.25 * k));
      const bd = add(new T.ConeGeometry(1.4 * k, 6.4 * k, 10), wh, h[0], h[1] - 3.6 * k, h[2] + 1.3 * k); bd.rotation.x = Math.PI + 0.12; [-1, 1].forEach(sx => cone(K, 0.25 * k, [sx * 0.4 * k, h[1] - 0.4 * k, h[2] + 1.3 * k], [sx * 1.6 * k, h[1] - 1.4 * k, h[2] + 1.6 * k], wh));
      for (let i = 0; i < 7; i++) cyl(K, 0.35 * k, 0.1 * k, [h[0] + (i - 3) * 0.35 * k, h[1] + 0.2 * k, h[2] - 0.8 * k], [h[0] + (i - 3) * 0.6 * k, h[1] - 6 * k, h[2] - 1.6 * k], wh);
      const hat = add(new T.ConeGeometry(1.7 * k, 2.6 * k, 10), rb, h[0], h[1] + 1.8 * k, h[2] - 0.2 * k); hat.rotation.x = -0.25; ring(K, 1.6 * k, 0.18 * k, gd, h[0], h[1] + 0.8 * k, h[2] - 0.1 * k);
      for (let i = 0; i < 6; i++) { const a = (i / 5 - 0.5) * 2.4; cone(K, 0.5 * k, [Math.sin(a) * 2 * k, 14.2 * k, -Math.cos(a) * 0.8 * k], [Math.sin(a) * 3.4 * k, 16.4 * k, -Math.cos(a) * 1.8 * k], gd); }
      const cp = add(new T.PlaneGeometry(6.4 * k, 13 * k), mem(0x3a5aa0), 0, 8 * k, -2 * k); cp.rotation.x = 0.08; const hr = H.hands[1]; cyl(K, 0.25 * k, 0.22 * k, [hr[0], 0.3 * k, hr[2]], [hr[0], hr[1] + 9 * k, hr[2]], S(0x6a4a2a));
      ring(K, 1.2 * k, 0.2 * k, gd, hr[0], hr[1] + 9.8 * k, hr[2], null, 0); const ob = add(new T.SphereGeometry(0.8 * k, 12, 9), lit(0xa0e0ff, 1.4), hr[0], hr[1] + 9.8 * k, hr[2]);
      const bz = [0, 1, 2, 3, 4].map(() => K.noSh(add(new T.BoxGeometry(0.12 * k, 3 * k, 0.12 * k), glowM(0xe0f4ff, 1), 0, 0, 0))); const au = K.noSh(add(new T.SphereGeometry(8 * k, 14, 10), glowM(0x6aa0ff, 0.07), 0, 9 * k, 0));
      anims.push(t => { ob.material.emissiveIntensity = 0.9 + 0.6 * Math.abs(Math.sin(t * 7)); cp.rotation.x = 0.08 + 0.04 * Math.sin(t * 1.3); au.scale.setScalar(1 + 0.05 * Math.sin(t * 2));
        bz.forEach((z, i) => { const a = Math.floor(t * 8) * 1.9 + i * 1.3; z.position.set(Math.cos(a) * 5 * k, (4 + (i * 3 + Math.floor(t * 8)) % 12) * k, Math.sin(a) * 5 * k); z.rotation.set(Math.sin(a + i), 0, Math.cos(a)); z.visible = Math.sin(t * 23 + i * 2) > 0; }); });
      K.bob(0.2 * k, 1); K.beast(); return { top: H.top + 4 * k, ls: 7 }; }
    if (/잿빛 중재자|arbiter/i.test(n)) { const k = r / 8 * 1.3, gm = S(0x8a8f9e), H = humanoid(K, { k, m: gm, sk: gm, tr: gm, chest: gm, robe: gm }), h = H.head;
      add(new T.SphereGeometry(1.8 * k, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), S(0x4a4e5a, { side: T.DoubleSide }), h[0], h[1] + 0.2 * k, h[2] - 0.2 * k); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 5), glowM(0x9ad0ff, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)));
      const hr = H.hands[1]; cyl(K, 0.18 * k, 0.18 * k, [hr[0], 0.3 * k, hr[2]], [hr[0], hr[1] + 7 * k, hr[2]], S(0x5a5a62)); K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), glowM(0xa0e0ff, 0.9), hr[0], hr[1] + 7.6 * k, hr[2])); K.bob(0.4 * k, 1.5); return { top: H.top + 1 * k }; }
    if (/번개 구체/.test(n)) return orb(K, { R: r * 0.6, c: 0xa0e0ff, ring: 1 });
    // 극왕 모그루 모그 XII세 · 모그리 — 흰 털 · 붉은 방울 · 보라 박쥐 날개 · (왕) 왕관 · 망토 · 홀
    if (/모그|쿠뿌|뿌쿠|moogle/i.test(n)) { const king = /왕|king/i.test(n), k = king ? B * 2.1 : r / 7 * 0.9, w = S(0xf8f4ec, { flatShading: false, roughness: 0.8 }), JOBC = { '쿠뿌디 쿠뿌': 0x5ac8ff, '쿠뿌타 카빠': 0xe03a3a, '뿌쿠라 뿌키': 0x9a4ae0, '쿠뿌로 키뿌': 0xffffff, '쿠뿌쿠 코기': 0x3ab04a, '뿌쿠나 빠코': 0xf0c020, '뿌쿠시 삐코': 0x2a5ae0 }, jn = Object.keys(JOBC).find(x => n.includes(x)), jc = jn ? JOBC[jn] : null,
        pc = jc != null ? jc : [0xd03a3a, 0xff8a2a, 0xe0c040, 0x4ab04a, 0x4a8aff, 0xa04aff, 0xff6ab0][Math.abs(n.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 7];
      const b = grp(K, 0, 0, 0), bd = add(new T.SphereGeometry(3 * k, 16, 12), w, 0, 3.4 * k, 0, b); bd.scale.set(1, 1.05, 0.95); const hd = add(new T.SphereGeometry(3.3 * k, 16, 12), w, 0, 8.6 * k, 0.3 * k, b); hd.scale.set(1.1, 0.95, 1);
      add(new T.SphereGeometry(0.75 * k, 10, 8), S(0xff8a9a, { flatShading: false }), 0, 8 * k, 3.75 * k, b); [-1, 1].forEach(sx => { const ey = add(new T.TorusGeometry(0.45 * k, 0.12 * k, 5, 10, Math.PI), eyeM(0x1a1a1a), sx * 1.3 * k, 9 * k, 3.45 * k, b); ey.rotation.y = sx * 0.3;
        cone(K, 0.9 * k, [sx * 2 * k, 10.8 * k, 0], [sx * 2.8 * k, 12.6 * k, -0.4 * k], w, b); cyl(K, 0.6 * k, 0.5 * k, [sx * 2.6 * k, 4.6 * k, 0.6 * k], [sx * 3.4 * k, 2.6 * k, 1.8 * k], w, b); add(new T.SphereGeometry(0.75 * k, 8, 6), w, sx * 1.4 * k, 0.6 * k, 0.6 * k, b).scale.set(1, 0.6, 1.3);
        K.wing(sx, sx * 1.4 * k, 5.6 * k, -2.4 * k, 3.6 * k, mem(0x8a4ab0), S(0x5a2a7a), 6, b); });
      cyl(K, 0.08 * k, 0.08 * k, [0, 11.4 * k, 0], [0.4 * k, 14.4 * k, -0.4 * k], S(0x2a2a2a), b); const pm = add(new T.SphereGeometry((jc != null ? 1.4 : 1) * k, 12, 9), lit(pc, 0.4), 0.45 * k, 15.2 * k, -0.45 * k, b); void pm;
      // 가신 모그리: 직업 색 옷(망토 두른 조끼 + 두건 테) — 색으로 구분하라는 공략 그대로 멀리서도 보이게
      if (jc != null && !king) { const cm = S(jc, { flatShading: false, roughness: 0.55, side: T.DoubleSide }), tr = S(jc === 0xffffff ? 0xd02a3a : 0xffffff, { flatShading: false });
        add(new T.CylinderGeometry(3.05 * k, 3.35 * k, 4.6 * k, 18, 1, true), cm, 0, 3.4 * k, 0, b); add(new T.TorusGeometry(3.25 * k, 0.32 * k, 6, 22), tr, 0, 1.15 * k, 0, b).rotation.x = Math.PI / 2;
        add(new T.TorusGeometry(3.05 * k, 0.45 * k, 6, 22), cm, 0, 5.7 * k, 0, b).rotation.x = Math.PI / 2; const hood = add(new T.SphereGeometry(3.45 * k, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), cm, 0, 8.9 * k, -0.2 * k, b); hood.rotation.x = -0.35; }
      if (king) { const gd = S(0xe0b840, { metalness: 0.7, roughness: 0.25 }); ring(K, 2.2 * k, 0.3 * k, gd, 0, 11.4 * k, 0.2 * k, b); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(K, 0.35 * k, [Math.cos(a) * 2.2 * k, 11.5 * k, Math.sin(a) * 2.2 * k + 0.2 * k], [Math.cos(a) * 2.3 * k, 13 * k, Math.sin(a) * 2.3 * k + 0.2 * k], gd, b); K.noSh(add(new T.SphereGeometry(0.25 * k, 6, 5), glowM([0xff4a4a, 0x4a8aff, 0x6aff6a][i % 3], 0.95), Math.cos(a) * 2.25 * k, 11.5 * k, Math.sin(a) * 2.25 * k + 0.2 * k, b)); }
        const cp = add(new T.CylinderGeometry(2.4 * k, 4 * k, 7 * k, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), new T.MeshStandardMaterial({ color: 0xc02a3a, side: T.DoubleSide, roughness: 0.6 }), 0, 3.8 * k, -0.4 * k, b); void cp; ring(K, 2.5 * k, 0.4 * k, w, 0, 7 * k, 0, b);
        cyl(K, 0.2 * k, 0.2 * k, [3.6 * k, 1 * k, 2 * k], [3.8 * k, 9 * k, 2.6 * k], gd, b); add(new T.SphereGeometry(0.7 * k, 10, 8), lit(0xff6ab0, 0.7), 3.8 * k, 9.6 * k, 2.6 * k, b); }
      anims.push(t => { b.position.y = Math.abs(Math.sin(t * 2.4 + ph)) * 0.6 * k; b.rotation.z = 0.06 * Math.sin(t * 2.4 + ph); }); return { top: 16.5 * k, ls: king ? 7 : undefined }; }
    // 시바 — 얼음 여신: 푸른 피부 · 남색 긴 머리 · 얼음 왕관 · 얼음 드레스 · 등 얼음 날개 결정 · 얼음 지팡이
    if (/^시바$|^shiva$/i.test(n)) { const k = B * 1.95, sk = S(0x9ac0e0, { flatShading: false, roughness: 0.4 }), ice = new T.MeshStandardMaterial({ color: 0xd8f4ff, emissive: 0x4aa8e0, emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }), dk = S(0x2a3a7a, { flatShading: false });
      const H = woman(K, { k, sk, m: dk, tr: ice, chest: S(0x3a5aa0), hair: 0x2a3a7a, robe: ice, eye: 0x6ad0ff, hairL: 9, strands: 11 }), h = H.head;
      for (let i = 0; i < 7; i++) { const c = add(new T.ConeGeometry(0.3 * k, (i === 3 ? 3 : 1.4 + (3 - Math.abs(i - 3)) * 0.3) * k, 4), ice, h[0] + (i - 3) * 0.45 * k, h[1] + 1.8 * k + (3 - Math.abs(i - 3)) * 0.2 * k, h[2] - 0.2 * k); c.rotation.z = -(i - 3) * 0.15; }
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = add(new T.OctahedronGeometry(0.8 * k, 0), ice, Math.cos(a) * 3.2 * k, (1 + (i % 2) * 0.6) * k, Math.sin(a) * 3.2 * k); c.scale.y = 2.4; c.rotation.z = Math.cos(a) * 0.4; }
      [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) { const c = add(new T.OctahedronGeometry(0.9 * k, 0), ice, sx * (2.4 + i * 1.4) * k, (15 + i * 0.6) * k, (-2 - i * 0.4) * k); c.scale.set(0.5, 3 - i * 0.4, 0.5); c.rotation.z = -sx * (0.5 + i * 0.25); } });
      // 무기 셋(지팡이 · 검 · 활): 얼어붙은 ○○ 시전 때 엔진이 setForm 으로 갈아 끼움 (떠올라 한 바퀴 돌며)
      const hr = H.hands[1], W = {}; ["지팡이", "검", "활"].forEach(n => { const w = new T.Group(); w.visible = false; K.g.add(w); W[n] = w; });
      cyl(K, 0.18 * k, 0.18 * k, [hr[0], 0.3 * k, hr[2] + 0.4 * k], [hr[0], hr[1] + 8 * k, hr[2] + 0.4 * k], ice, W["지팡이"]); const tp = add(new T.OctahedronGeometry(1 * k, 0), ice, hr[0], hr[1] + 9 * k, hr[2] + 0.4 * k, W["지팡이"]); tp.scale.y = 1.8;
      { const w = W["검"], hb = [hr[0], hr[1] - 0.6 * k, hr[2] + 0.9 * k]; stick(K, new T.BoxGeometry(1.1 * k, 11 * k, 0.28 * k), ice, [hb[0], hb[1] + 1.2 * k, hb[2]], [hb[0], hb[1] + 12.2 * k, hb[2] + 1.2 * k], w);
        const tip = add(new T.ConeGeometry(0.62 * k, 1.8 * k, 4), ice, hb[0], hb[1] + 13 * k, hb[2] + 1.3 * k, w); tip.scale.z = 0.3; add(new T.BoxGeometry(3.4 * k, 0.45 * k, 0.6 * k), ice, hb[0], hb[1] + 1.1 * k, hb[2], w);
        add(new T.CylinderGeometry(0.22 * k, 0.22 * k, 1.6 * k, 8), dk, hb[0], hb[1] + 0.2 * k, hb[2], w); K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0x8ad8ff, 0.9), hb[0], hb[1] - 0.7 * k, hb[2], w)); }
      { const w = W["활"], R0 = 5.6 * k, A0 = Math.PI * 0.36, sx = Math.sign(hr[0]) || 1, bc = [hr[0] + sx * 0.8 * k - sx * R0 * Math.cos(A0), hr[1] + 1.2 * k, hr[2] + 1.4 * k], arc = add(new T.TorusGeometry(R0, 0.38 * k, 6, 28, A0 * 2), ice, bc[0], bc[1], bc[2], w); arc.rotation.z = sx > 0 ? -A0 : Math.PI - A0;
        const xs = bc[0] + sx * R0 * Math.cos(A0), ey = R0 * Math.sin(A0); cyl(K, 0.07 * k, 0.07 * k, [xs, bc[1] - ey, bc[2]], [xs, bc[1] + ey, bc[2]], glowM(0xe0f8ff, 0.95), w);
        [-1, 1].forEach(sy => { const c = add(new T.OctahedronGeometry(0.8 * k, 0), ice, xs, bc[1] + sy * ey * 1.04, bc[2], w); c.scale.y = 2.2; }); K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0x8ad8ff, 0.9), bc[0] + sx * R0, bc[1], bc[2], w)); }
      K.g.userData.setForm = n => { Object.keys(W).forEach(x => { W[x].visible = x === n; }); K.g.userData.form = n; }; K.g.userData.forms = /얼어붙은 (검|지팡이|활)/; K.g.userData.setForm("지팡이");
      const sn = [0, 1, 2, 3, 4, 5].map(() => K.noSh(add(new T.OctahedronGeometry(0.25 * k, 0), glowM(0xe0f8ff, 0.9), 0, 0, 0))); const au = K.noSh(add(new T.SphereGeometry(8 * k, 14, 10), glowM(0x8ad0ff, 0.07), 0, 9 * k, 0));
      anims.push(t => { tp.rotation.y = t * 1.5; au.scale.setScalar(1 + 0.05 * Math.sin(t * 2)); sn.forEach((s, i) => { const a = t * 0.7 + i * 1.05; s.position.set(Math.cos(a) * 6 * k, (16 - ((t * 2 + i * 2.6) % 15)) * k, Math.sin(a) * 6 * k); s.rotation.set(t * 2, t, 0); }); });
      K.bob(0.15 * k, 1); K.beast(); return { top: H.top + 4 * k, ls: 7 }; }
    // 얼음 병사 — 뚱뚱한 얼음 골렘: 둥근 바위 몸통 · 어깨에 파묻힌 작은 머리 · 굵은 팔과 큰 주먹 · 짧은 다리
    if (/얼음 병사/.test(n)) { const k = r / 8 * 1.6, ice = new T.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x3a8ad0, emissiveIntensity: 0.3, roughness: 0.15, flatShading: true, transparent: true, opacity: 0.9 }), dk = new T.MeshStandardMaterial({ color: 0x7fbde6, emissive: 0x245a9a, emissiveIntensity: 0.3, roughness: 0.3, flatShading: true });
      const body = add(new T.IcosahedronGeometry(4.6 * k, 1), ice, 0, 7.4 * k, 0); body.scale.set(1.25, 1, 1.05);
      const belly = add(new T.IcosahedronGeometry(3.4 * k, 1), dk, 0, 6.2 * k, 1.6 * k); belly.scale.set(1.1, 0.85, 0.7);
      const head = add(new T.IcosahedronGeometry(1.7 * k, 0), ice, 0, 12.2 * k, 0.8 * k); head.scale.set(1.2, 0.85, 1);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.32 * k, 8, 6), glowM(0x6ad0ff, 1), sx * 0.65 * k, 12.3 * k, 2.2 * k));
        const sh = add(new T.IcosahedronGeometry(2 * k, 0), dk, sx * 5.2 * k, 10.2 * k, 0); sh.scale.set(1, 0.8, 1);
        cyl(K, 1.1 * k, 1.3 * k, [sx * 5.8 * k, 9.4 * k, 0.2 * k], [sx * 6.6 * k, 4.6 * k, 0.9 * k], ice);
        const fist = add(new T.IcosahedronGeometry(1.9 * k, 0), dk, sx * 6.7 * k, 3.4 * k, 1.1 * k); fist.scale.set(1, 1.1, 1);
        cyl(K, 1.2 * k, 1.4 * k, [sx * 2 * k, 3.6 * k, 0], [sx * 2.2 * k, 0.6 * k, 0], ice); const ft = add(new T.BoxGeometry(2.6 * k, 0.9 * k, 3.2 * k), dk, sx * 2.2 * k, 0.45 * k, 0.4 * k);
        for (let q = 0; q < 2; q++) { const c = add(new T.OctahedronGeometry(0.7 * k, 0), ice, sx * (2.4 + q * 1.6) * k, (11.4 + q * 0.2) * k, -1.6 * k); c.scale.y = 2.2; c.rotation.z = -sx * 0.4; } });
      for (let q = 0; q < 3; q++) { const c = add(new T.OctahedronGeometry(0.8 * k, 0), ice, (q - 1) * 1.8 * k, 10.8 * k, -2.6 * k); c.scale.y = 2.6; c.rotation.x = -0.4; }
      K.beast(); return { top: 14 * k }; }
    if (/^얼음 덩어리$/.test(n)) { const k = r / 6, ice = new T.MeshStandardMaterial({ color: 0xd8f4ff, emissive: 0x3a9ad8, emissiveIntensity: 0.3, roughness: 0.08, transparent: true, opacity: 0.8 });
      for (let i = 0; i < 6; i++) { const c = add(new T.OctahedronGeometry((2 + (i % 2) * 0.8) * k, 0), ice, Math.cos(i * 1.05) * 2.4 * k, (2 + (i % 3) * 0.7) * k, Math.sin(i * 1.05) * 2.4 * k); c.scale.y = 1.8 + (i % 2); c.rotation.set(i * 0.3, i, i * 0.2); } return { top: 8 * k }; }
    return 0;
  });
  // ═════════ 창천 극 토벌전: 라바나 · 토르당과 성기사 · 세피로트 · 소피아 · 주르반 (+ 쫄)
  window.JamMD.raid(function exHw(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.45, flatShading: true }), met = (c, o) => S(c, Object.assign({ metalness: 0.65, roughness: 0.3 }, o || {}));
    const blade = (K2, a, b, c) => stick(K, new T.BoxGeometry(0.7 * (c || 1), D(a, b), 0.18), met(0xe0e8f4, { metalness: 0.85, roughness: 0.15 }), a, b);
    // 라바나 — 사마귀 무신: 붉은 갑각 · 네 팔에 칼 · 등에 나비 날개 · 뿔 투구 · 노란 눈
    if (/^라바나$|^ravana$/i.test(n)) { const k = B * 1.85, m = met(0x8a1a1a, { metalness: 0.4, roughness: 0.4 }), dk = S(0x2a1a14), gd = met(0xd8a040), b = grp(K, 0, 0, 0);
      const ab = add(new T.SphereGeometry(3 * k, 14, 10), m, 0, 8 * k, -4 * k, b); ab.scale.set(0.9, 0.8, 1.6); for (let i = 0; i < 4; i++) ring(K, (2.4 - i * 0.3) * k, 0.2 * k, dk, 0, 8 * k, (-2.6 - i * 1.5) * k, b, 0);
      const th = add(new T.SphereGeometry(2.4 * k, 12, 9), m, 0, 12 * k, 0.6 * k, b); th.scale.set(1, 1.5, 0.9); add(new T.BoxGeometry(5 * k, 1.2 * k, 3 * k), gd, 0, 15 * k, 0.6 * k, b);
      [-1, 1].forEach(sx => [[-0.8, 3.6], [0.8, 1.6], [2.4, -0.4]].forEach(([z, s], i) => { cyl(K, 0.6 * k, 0.4 * k, [sx * 1.6 * k, 7.6 * k, z * k], [sx * (4 + i * 0.4) * k, 6 * k, (z + 1) * k], m, b); cyl(K, 0.4 * k, 0.25 * k, [sx * (4 + i * 0.4) * k, 6 * k, (z + 1) * k], [sx * (4.6 + i * 0.6) * k, 0.2, (z - 0.4) * k], dk, b); void s; }));
      const hd = grp(K, 0, 17.4 * k, 1.6 * k, b); const hm = add(new T.SphereGeometry(1.8 * k, 12, 9), m, 0, 0, 0, hd); hm.scale.set(1.1, 1, 1.2); add(new T.BoxGeometry(2.6 * k, 0.5 * k, 0.6 * k), gd, 0, 0.3 * k, 1.6 * k, hd);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.5 * k, 8, 6), glowM(0xffe040, 1), sx * 0.9 * k, -0.1 * k, 1.5 * k, hd)); cone(K, 0.4 * k, [sx * 1 * k, 1.2 * k, -0.4 * k], [sx * 2.6 * k, 4.6 * k, -1.4 * k], gd, hd); cone(K, 0.25 * k, [sx * 0.6 * k, -1 * k, 1.6 * k], [sx * 0.3 * k, -2.4 * k, 2.4 * k], dk, hd); });
      cone(K, 0.5 * k, [0, 1.6 * k, 0], [0, 4 * k, -1.6 * k], gd, hd); const arms = [];
      [-1, 1].forEach(sx => [0, 1].forEach(j => { const a = grp(K, sx * 2.6 * k, (14.6 - j * 2.2) * k, 0.6 * k, b); cyl(K, 0.7 * k, 0.5 * k, [0, 0, 0], [sx * 3 * k, (j ? -2 : 1) * k, 2 * k], m, a); cyl(K, 0.5 * k, 0.4 * k, [sx * 3 * k, (j ? -2 : 1) * k, 2 * k], [sx * 4 * k, (j ? -1 : 3) * k, 4.4 * k], m, a);
        const e = [sx * 4 * k, (j ? -1 : 3) * k, 4.4 * k], tip = [e[0] + sx * (j ? 3 : 1) * k, e[1] + (j ? -1 : 7) * k, e[2] + (j ? 6 : 3) * k]; stick(K, new T.BoxGeometry(0.8 * k, D(e, tip), 0.2 * k), met(0xe8eef8, { metalness: 0.85, roughness: 0.12 }), e, tip, a); add(new T.BoxGeometry(2 * k, 0.4 * k, 0.5 * k), gd, e[0], e[1], e[2], a); arms.push(a); }));
      [-1, 1].forEach(sx => [0, 1].forEach(j => { const w = grp(K, sx * 1.2 * k, 14 * k, -1.6 * k, b), wg = add(new T.CircleGeometry((j ? 5 : 7.4) * k, 16, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: j ? 0x3a8a6a : 0x6ad0a0, emissive: 0x1a6a4a, emissiveIntensity: 0.35, side: T.DoubleSide, transparent: true, opacity: 0.75 }), 0, 0, 0, w);
        wg.rotation.set(0, sx > 0 ? -0.5 : Math.PI + 0.5, sx > 0 ? (j ? -0.9 : 0) : (j ? 0.9 : 0)); wg.position.y = j ? -1 * k : 0; anims.push(t => { w.rotation.y = sx * (0.15 + 0.12 * Math.sin(t * 3 + ph + j)); }); }));
      anims.push(t => arms.forEach((a, i) => { a.rotation.x = 0.15 * Math.sin(t * 1.6 + i * 1.1 + ph); })); K.beast(); return { top: 23 * k, ls: 8 }; }
    // 니드호그 인간 모습(공략 3D form '니드호그:인간') — 검은 용 갑옷 기사: 용머리 투구 · 붉은 눈 · 등에 막 날개 · 붉은 창 (판금 토르당과 같은 단순한 결)
    if (/^니드호그:인간$/.test(n)) { const k = B * 2.5, ar = met(0x3a3650, { metalness: 0.45, roughness: 0.4 }), tr = met(0x8a2232, { metalness: 0.4, roughness: 0.4 }), ed = met(0x5a5670, { metalness: 0.5, roughness: 0.35 }), red = new T.MeshBasicMaterial({ color: 0xff2a2a });
      const H = humanoid(K, { k, m: ar, sk: ar, tr, chest: ed, arm: ar, pad: 1.45 }), h = H.head;
      const sk2 = add(new T.CylinderGeometry(2.2 * k, 2.9 * k, 3.2 * k, 10, 1, true), met(0x4a1826, { metalness: 0.4, roughness: 0.45 }), 0, 7.6 * k, 0); sk2.material.side = T.DoubleSide; // 허리 갑옷 자락
      const helm = add(new T.SphereGeometry(1.6 * k, 14, 10), ar, h[0], h[1] + 0.15 * k, h[2]); helm.scale.set(1, 1.05, 1.15);
      const snout = add(new T.ConeGeometry(0.95 * k, 2.6 * k, 6).rotateX(Math.PI / 2), ar, h[0], h[1] - 0.2 * k, h[2] + 1.9 * k); snout.scale.y = 0.75;
      add(new T.BoxGeometry(2.2 * k, 0.35 * k, 1.4 * k), tr, h[0], h[1] + 0.55 * k, h[2] + 1.15 * k); // 눈두덩(붉은 띠)
      const eyes = [-1, 1].map(sx => K.noSh(add(new T.SphereGeometry(0.3 * k, 10, 8), red, sx * 0.62 * k, h[1] + 0.28 * k, h[2] + 1.42 * k)));
      const glow = [-1, 1].map(sx => K.noSh(add(new T.SphereGeometry(0.42 * k, 10, 8), glowM(0xff3030, 0.22), sx * 0.62 * k, h[1] + 0.28 * k, h[2] + 1.42 * k)));
      [-1, 1].forEach(sx => { cone(K, 0.42 * k, [sx * 0.9 * k, h[1] + 0.9 * k, h[2] - 0.2 * k], [sx * 1.9 * k, h[1] + 3.3 * k, h[2] - 2.6 * k], ed); // 뒤로 휜 뿔
        cone(K, 0.38 * k, [sx * 2.7 * k, 14.5 * k, 0], [sx * 4.3 * k, 16.6 * k, -0.6 * k], tr); // 어깨 가시
        cone(K, 0.3 * k, [sx * 3 * k, 10.6 * k, 0.6 * k], [sx * 4 * k, 11.4 * k, -0.4 * k], tr); });
      for (let i = 0; i < 3; i++) cone(K, 0.28 * k, [0, h[1] + 1.2 * k - i * 0.5 * k, h[2] - 0.6 * k - i * 0.5 * k], [0, h[1] + 2.3 * k - i * 0.5 * k, h[2] - 1.5 * k - i * 0.6 * k], tr); // 투구 등 갈기
      K.noSh(add(new T.SphereGeometry(0.5 * k, 10, 8), lit(0xff3a3a, 1), 0, 12.6 * k, 2.1 * k)); // 가슴의 붉은 빛
      const memM = mem(0x3a1622); memM.transparent = true; memM.opacity = 0.95; [-1, 1].forEach(sx => K.wing(sx, sx * 1.3 * k, 13.6 * k, -1.5 * k, 11 * k, memM, ed, 1.5));
      const cp = add(new T.PlaneGeometry(4.6 * k, 8.4 * k), mem(0x4a1824), 0, 8.6 * k, -1.8 * k); cp.rotation.x = 0.1;
      const [hl, hr] = H.hands; void hl; const tip = [hr[0] + 0.5 * k, hr[1] + 14 * k, hr[2] + 0.6 * k]; cyl(K, 0.24 * k, 0.22 * k, [hr[0] - 0.2 * k, hr[1] - 6 * k, hr[2] - 0.3 * k], tip, ed);
      cone(K, 0.7 * k, tip, [tip[0] + 0.1 * k, tip[1] + 3.6 * k, tip[2] + 0.15 * k], lit(0xc02a3a, 0.45)); [-1, 1].forEach(sx => cone(K, 0.25 * k, [tip[0], tip[1] + 0.3 * k, tip[2]], [tip[0] + sx * 1.3 * k, tip[1] - 0.6 * k, tip[2]], tr));
      anims.push(t => { const q = 0.75 + 0.25 * Math.sin(t * 3 + ph); glow.forEach(g2 => g2.scale.setScalar(0.9 + 0.3 * q)); void eyes; cp.rotation.x = 0.1 + 0.06 * Math.sin(t * 1.8 + ph); });
      K.beast(); return { top: 24 * k, ls: 8 }; }
    // 기사신 토르당 · 성기사 — 은빛 판금 · 망토 · 성검 · 방패 · 푸른 신성
    if (/토르당|thordan|성기사|knight/i.test(n)) { const main = /토르당|thordan/i.test(n), nm = n.replace(/^성기사 /, ''), pal = { 샤리베르: 0xb04a4a, 에르메노: 0x6a5aa0, 제피랭: 0xd0b050, 벨긴: 0x8a6a4a, 폴르크랭: 0x5a7aa0, 이냐스: 0x3a3a48, 아델펠: 0x6aa0d0, 장르누: 0xd0d0e0, 그리노: 0x4a8a5a }[nm] || 0x3a5aa0;
      const k = main ? B * 1.8 : r / 9 * 1.1, ar = met(main ? 0xd8dce8 : 0xb0b4bc), tc = met(pal, { metalness: 0.4 }), gd = met(0xd8b048), H = humanoid(K, { k, m: ar, sk: ar, tr: main ? gd : tc, chest: ar, arm: ar, pad: 1.5 }), h = H.head;
      add(new T.CylinderGeometry(1.4 * k, 1.6 * k, 2.6 * k, 10), ar, h[0], h[1] + 0.2 * k, h[2]); K.noSh(add(new T.BoxGeometry(1.7 * k, 0.25 * k, 0.3 * k), glowM(0x6ad0ff, 0.95), h[0], h[1] + 0.2 * k, h[2] + 1.45 * k));
      for (let i = 0; i < (main ? 7 : 3); i++) cone(K, 0.25 * k, [(i - (main ? 3 : 1)) * 0.4 * k, h[1] + 1.4 * k, h[2] - 0.2 * k], [(i - (main ? 3 : 1)) * 0.6 * k, h[1] + (main ? 3.6 - Math.abs(i - 3) * 0.3 : 2.8) * k, h[2] - 0.8 * k], main ? gd : tc);
      const cp = add(new T.PlaneGeometry(6 * k, 12 * k), mem(main ? 0x2a4ab0 : pal), 0, 8.4 * k, -1.8 * k); cp.rotation.x = 0.1; add(new T.BoxGeometry(3 * k, 4 * k, 0.4 * k), main ? gd : tc, 0, 12 * k, 2.2 * k);
      const [hl, hr] = H.hands; const sw = [hr[0] + 0.4 * k, hr[1] + (main ? 12 : 9) * k, hr[2] + 2 * k]; stick(K, new T.BoxGeometry((main ? 1.1 : 0.8) * k, D(hr, sw), 0.22 * k), met(0xe8f0ff, { metalness: 0.85, roughness: 0.1 }), hr, sw); add(new T.BoxGeometry(2.6 * k, 0.4 * k, 0.5 * k), gd, hr[0], hr[1] + 0.6 * k, hr[2] + 0.2 * k);
      if (main) { K.noSh(add(new T.BoxGeometry(0.4 * k, 11 * k, 0.1 * k), glowM(0x8ae0ff, 0.6), (hr[0] + sw[0]) / 2, (hr[1] + sw[1]) / 2, (hr[2] + sw[2]) / 2 + 0.2 * k)).rotation.x = -0.17; const hl2 = ring(K, 3.4 * k, 0.2 * k, glowM(0xffe8a0, 0.8), h[0], h[1] + 1 * k, h[2] - 2 * k, null, 0); anims.push(t => { hl2.rotation.z = t * 0.5; }); }
      const sh = add(new T.CylinderGeometry(2.6 * k, 2.6 * k, 0.4 * k, 6), main ? gd : tc, hl[0] - 0.6 * k, hl[1] + 1 * k, hl[2] + 0.6 * k); sh.rotation.z = Math.PI / 2; sh.rotation.y = 0.35; add(new T.BoxGeometry(0.5 * k, 3 * k, 0.5 * k), ar, hl[0] - 0.85 * k, hl[1] + 1 * k, hl[2] + 0.7 * k).rotation.y = 0.35;
      anims.push(t => { cp.rotation.x = 0.1 + 0.05 * Math.sin(t * 1.4 + ph); }); K.beast(); return { top: H.top + (main ? 4 : 2.5) * k, ls: main ? 7 : undefined }; }
    if (/성검 아스칼론/.test(n)) { const k = r / 5, b = grp(K, 0, 0, 0); stick(K, new T.BoxGeometry(0.9 * k, 9 * k, 0.2 * k), met(0xe8f0ff, { metalness: 0.85, roughness: 0.1 }), [0, 0.5 * k, 0], [0, 9.5 * k, 0], b); add(new T.BoxGeometry(3 * k, 0.5 * k, 0.6 * k), met(0xd8b048), 0, 8 * k, 0, b); add(new T.SphereGeometry(0.5 * k, 8, 6), lit(0x6ad0ff, 1), 0, 8 * k, 0.4 * k, b);
      const g = K.noSh(add(new T.CylinderGeometry(0.6 * k, 1.4 * k, 10 * k, 10, 1, true), glowM(0x8ae0ff, 0.2), 0, 5 * k, 0, b)); anims.push(t => { g.material.opacity = 0.12 + 0.1 * Math.sin(t * 4); }); return { top: 10 * k }; }
    if (/마력이 담긴 용의 눈|용의 눈/.test(n)) { const k = r / 4, b = grp(K, 0, 6 * k, 0); add(new T.SphereGeometry(2.4 * k, 20, 14), new T.MeshStandardMaterial({ color: 0xb02020, emissive: 0xff3030, emissiveIntensity: 0.7, roughness: 0.15 }), 0, 0, 0, b); const p = add(new T.BoxGeometry(0.7 * k, 3.6 * k, 0.4 * k), eyeM(0x1a0a0a), 0, 0, 2.3 * k, b); void p;
      K.noSh(add(new T.SphereGeometry(3.2 * k, 16, 12), glowM(0xff4030, 0.18), 0, 0, 0, b)); ring(K, 3.2 * k, 0.2 * k, glowM(0xffa040, 0.7), 0, 0, 0, b, 0); anims.push(t => { b.position.y = 6 * k + Math.sin(t * 1.5 + ph) * 0.5 * k; b.rotation.y = 0.3 * Math.sin(t * 0.8); }); return { top: 9.5 * k }; }
    // 세피로트 — 나무의 마신: 뒤틀린 줄기 몸 · 가지 왕관 · 가면 같은 얼굴 · 뿌리 · 몸에 박힌 세피라 보석 10개
    if (/^세피로트$|^sephirot$/i.test(n)) { const k = B * 1.6, bk = S(0x4a3a50, { roughness: 0.8 }), lt = S(0x7a6a8a, { roughness: 0.7 }), b = grp(K, 0, 0, 0);
      K.chain([[0, 0, 0], [0.6 * k, 6 * k, 0], [-0.4 * k, 12 * k, 0.4 * k], [0, 17 * k, 0]], 3.4 * k, 2 * k, bk, b); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; K.chain([[Math.cos(a) * 1.4 * k, 4 * k, Math.sin(a) * 1.4 * k], [Math.cos(a) * 4.6 * k, 1.4 * k, Math.sin(a) * 4.6 * k], [Math.cos(a) * 7 * k, 0.2, Math.sin(a) * 7 * k]], 1.1 * k, 0.3 * k, bk, b); }
      const hd = grp(K, 0, 19 * k, 1 * k, b); add(new T.SphereGeometry(2.2 * k, 12, 9), lt, 0, 0, 0, hd).scale.set(0.9, 1.15, 0.85); const mk = add(new T.SphereGeometry(1.7 * k, 12, 9, 0, Math.PI), S(0xe8e0d0, { roughness: 0.4 }), 0, -0.1 * k, 0.6 * k, hd); mk.scale.z = 0.8;
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.3 * k, 8, 6), glowM(0xc06aff, 1), sx * 0.6 * k, 0.2 * k, 2 * k, hd)); for (let i = 0; i < 3; i++) K.chain([[sx * (0.6 + i * 0.4) * k, 1.4 * k, -0.4 * k], [sx * (2 + i * 1.4) * k, (4 + i) * k, -1 * k], [sx * (3.4 + i * 2.2) * k, (6.4 + i * 0.4) * k, (-1.6 + i * 0.6) * k]], 0.4 * k, 0.08 * k, bk, hd); });
      const arms = [-1, 1].map(sx => { const a = grp(K, sx * 2.4 * k, 15 * k, 0, b); K.chain([[0, 0, 0], [sx * 3.4 * k, -2 * k, 1.4 * k], [sx * 5 * k, -5 * k, 3 * k]], 1.2 * k, 0.6 * k, bk, a); [-1, 0, 1].forEach(c => K.chain([[sx * 5 * k, -5 * k, 3 * k], [sx * (5.6 + c * 0.6) * k, -6.6 * k, 4.4 * k], [sx * (6 + c * 1.2) * k, -7.6 * k, 4.6 * k]], 0.3 * k, 0.08 * k, bk, a)); return a; });
      const sf = [[0, 21.8, 1.6], [-1.2, 17.6, 2.2], [1.2, 17.6, 2.2], [0, 15.8, 2.6], [-1.4, 13.4, 2.6], [1.4, 13.4, 2.6], [0, 11.6, 2.6], [-1.2, 9, 2.4], [1.2, 9, 2.4], [0, 6.6, 2.4]].map(([x, y, z], i) => K.noSh(add(new T.OctahedronGeometry(0.5 * k, 0), glowM([0xffffff, 0x9ad0ff, 0x4a4a6a, 0x6aa0ff, 0xff4a4a, 0xffe040, 0x6aff6a, 0xff9a3a, 0xc06aff, 0xb08a5a][i], 0.95), x * k, y * k, z * k, b)));
      anims.push(t => { arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.1 * Math.sin(t * 1.2 + ph); }); sf.forEach((s, i) => s.scale.setScalar(0.8 + 0.3 * Math.abs(Math.sin(t * 2 + i)))); hd.rotation.y = 0.15 * Math.sin(t * 0.6 + ph); });
      const au = K.noSh(add(new T.SphereGeometry(9 * k, 14, 10), glowM(0x8a4aff, 0.06), 0, 12 * k, 0)); void au; return { top: 27 * k, ls: 8 }; }
    if (/호크마|chokhmah/i.test(n)) { const k = r / 10, b = grp(K, 0, 8 * k, 0); add(new T.IcosahedronGeometry(3 * k, 0), new T.MeshStandardMaterial({ color: 0x9ad0ff, emissive: 0x4a8ae0, emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.8 }), 0, 0, 0, b);
      for (let i = 0; i < 3; i++) ring(K, (4.4 + i * 0.6) * k, 0.12 * k, glowM(0xc0e8ff, 0.7), 0, 0, 0, b, i * 1.05); anims.push(t => { b.rotation.y = t * 0.6; b.rotation.x = t * 0.3; b.position.y = 8 * k + Math.sin(t * 1.4 + ph) * 0.6 * k; }); return { top: 13 * k }; }
    if (/^비나$|binah/i.test(n)) { const k = r / 7, b = grp(K, 0, 7 * k, 0); add(new T.IcosahedronGeometry(3.6 * k, 0), new T.MeshStandardMaterial({ color: 0x8a90b0, emissive: 0x4a4a8a, emissiveIntensity: 0.5, roughness: 0.2 }), 0, 0, 0, b); for (let i = 0; i < 6; i++) { const a = i * 1.047; cone(K, 0.7 * k, [Math.cos(a) * 3 * k, Math.sin(a) * 3 * k, 0], [Math.cos(a) * 6 * k, Math.sin(a) * 6 * k, 0], S(0x3a3a5a), b); }
      anims.push(t => { b.rotation.z = t * 0.8; b.position.y = 7 * k + Math.sin(t * 1.6 + ph) * 0.5 * k; }); return { top: 12 * k }; }
    // 소피아 — 균형의 여신: 흰 피부 · 금빛 큰 머리장식 · 흰 옷자락 · 뒤에 거대한 황금 저울 고리 / 아이온 소피아 · 바르벨로(검은 쌍둥이) · 신도
    if (/^소피아$|^sophia$|아이온 소피아/i.test(n)) { const aion = /아이온/.test(n), k = aion ? r / 9 * 1.1 : B * 1.85, sk = S(0xf0e8e8, { flatShading: false }), gd = met(0xd8b048, { roughness: 0.25 }), wh = new T.MeshStandardMaterial({ color: 0xf8f4f0, side: T.DoubleSide, roughness: 0.5 });
      const H = woman(K, { k, sk, m: wh, tr: gd, chest: S(0xf0ece4), robe: wh, hair: 0xe8e0d0, eye: 0xd0a040, hairL: 8, strands: 11 }), h = H.head;
      const hd = add(new T.TorusGeometry(2.4 * k, 0.4 * k, 8, 20, Math.PI), gd, h[0], h[1] + 1 * k, h[2] - 0.6 * k); void hd; for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; cone(K, 0.3 * k, [Math.cos(a) * 2.4 * k, h[1] + 1 * k + Math.sin(a) * 2.4 * k, h[2] - 0.6 * k], [Math.cos(a) * 4 * k, h[1] + 1 * k + Math.sin(a) * 4 * k, h[2] - 1 * k], gd); }
      add(new T.SphereGeometry(0.35 * k, 8, 6), lit(0x6ad0ff, 1), h[0], h[1] + 0.9 * k, h[2] + 1.3 * k);
      const sc = grp(K, 0, 12 * k, -3.6 * k); ring(K, 7 * k, 0.3 * k, gd, 0, 0, 0, sc, 0); cyl(K, 0.25 * k, 0.25 * k, [-7 * k, 0, 0], [7 * k, 0, 0], gd, sc); [-1, 1].forEach(sx => { K.chain([[sx * 6 * k, 0, 0], [sx * 6 * k, -4 * k, 0]], 0.08 * k, 0.08 * k, gd, sc); add(new T.CylinderGeometry(1.6 * k, 0.8 * k, 0.6 * k, 12), gd, sx * 6 * k, -4.2 * k, 0, sc); });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; K.noSh(add(new T.SphereGeometry(0.28 * k, 6, 5), glowM(0x6ad0ff, 0.9), Math.cos(a) * 7 * k, Math.sin(a) * 7 * k, 0.2 * k, sc)); }
      if (!aion) { const hr = H.hands[1]; cyl(K, 0.15 * k, 0.15 * k, [hr[0], hr[1] - 2 * k, hr[2]], [hr[0], hr[1] + 7 * k, hr[2]], gd); add(new T.TorusGeometry(0.8 * k, 0.15 * k, 6, 14), gd, hr[0], hr[1] + 7.8 * k, hr[2]); }
      anims.push(t => { sc.rotation.z = 0.08 * Math.sin(t * 0.7 + ph); }); K.bob(0.2 * k, 1); return { top: H.top + 5 * k, ls: aion ? undefined : 7 }; }
    if (/바르벨로|barbelo/i.test(n)) { const k = r / 8 * 1.1, sk = S(0x3a2a4a, { flatShading: false }), bk = new T.MeshStandardMaterial({ color: 0x1a1424, side: T.DoubleSide, roughness: 0.5 }), H = woman(K, { k, sk, m: bk, tr: met(0x6a4a8a), chest: bk, robe: bk, hair: 0x1a1424, eye: 0xff4a6a, hairL: 7 }), h = H.head;
      ring(K, 2.2 * k, 0.25 * k, glowM(0xb04aff, 0.7), h[0], h[1] + 1 * k, h[2] - 1 * k, null, 0); K.bob(0.3 * k, 1.4); return { top: H.top + 2 * k }; }
    if (/제[123]신도/.test(n)) { const i = +n.match(/제(\d)/)[1], k = r / 8 * 1.05, c = [0xd0b050, 0x6a8ad0, 0xc05a5a][i - 1], rb = new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.5 }), H = humanoid(K, { k, m: rb, sk: S(0xe8e0d8, { flatShading: false }), tr: met(0xd8b048), chest: rb, robe: rb }), h = H.head;
      add(new T.SphereGeometry(1.45 * k, 12, 9, 0, Math.PI), S(0xf8f4f0), h[0], h[1], h[2] + 0.05 * k).rotation.y = -Math.PI / 2; K.noSh(add(new T.CircleGeometry(0.4 * k, 10), glowM(c, 1), 0, h[1] + 0.3 * k, h[2] + 1.42 * k)); ring(K, 1.8 * k, 0.12 * k, met(0xd8b048), h[0], h[1] + 1.6 * k, h[2], null, Math.PI / 2);
      K.bob(0.3 * k, 1.5); return { top: H.top + 1.5 * k }; }
    // 주르반 — 귀신: 근육질 붉은 몸 · 숫양 뿔 · 흰 수염 · 네 팔(칼 · 창 · 활 · 불꽃) · 호랑이 하체 · 금 장신구
    if (/^주르반( 분신)?$|^zurvan$/i.test(n)) { const k = B * 1.75, sk = S(0x9a3a2a, { flatShading: false, roughness: 0.55 }), dk = S(0x2a1a1a), gd = met(0xd8b048), wh = S(0xf0ece4, { flatShading: false });
      const Q = quad(K, { k: k * 0.9, m: S(0xd8a040, { flatShading: false }), bel: S(0xf0e0c0), hm: dk }); for (let i = 0; i < 6; i++) add(new T.BoxGeometry(0.3 * k, 2.4 * k, 0.2 * k), dk, (i % 2 ? 1 : -1) * 3.4 * k * 0.9, 9 * k * 0.9, (2 - i * 1.4) * k * 0.9).rotation.z = (i % 2 ? -1 : 1) * 0.2;
      const by = Q.neck[1] - 1 * k, bz = Q.neck[2] - 1 * k; const bb = grp(K, 0, by, bz); const tor = add(new T.CylinderGeometry(3.2 * k, 2.4 * k, 7 * k, 12), sk, 0, 3.5 * k, 0, bb); tor.scale.z = 0.75; add(new T.CylinderGeometry(2.6 * k, 2.6 * k, 0.8 * k, 12), gd, 0, 0.4 * k, 0, bb);
      const hd = grp(K, 0, 8.6 * k, 0.6 * k, bb); add(new T.SphereGeometry(1.6 * k, 12, 9), sk, 0, 0, 0, hd); add(new T.ConeGeometry(1.2 * k, 3.6 * k, 10), wh, 0, -2.2 * k, 1 * k, hd).rotation.x = Math.PI + 0.2;
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.28 * k, 6, 5), glowM(0xffe040, 1), sx * 0.55 * k, 0.2 * k, 1.4 * k, hd)); K.chain([[sx * 1.2 * k, 0.8 * k, -0.4 * k], [sx * 2.8 * k, 1.8 * k, -1.4 * k], [sx * 3.6 * k, 0.4 * k, -0.6 * k], [sx * 3 * k, -0.8 * k, 0.6 * k]], 0.6 * k, 0.15 * k, S(0xd8ccb0), hd); });
      for (let i = 0; i < 5; i++) cone(K, 0.3 * k, [(i - 2) * 0.4 * k, 1.4 * k, -0.2 * k], [(i - 2) * 0.6 * k, 2.6 * k, -0.6 * k], gd, hd);
      const W = [['sword', 1, 0], ['spear', -1, 0], ['bow', -1, 1], ['fire', 1, 1]], arms = W.map(([w, sx, lo]) => { const a = grp(K, sx * 3.2 * k, (6.6 - lo * 2) * k, 0, bb); add(new T.SphereGeometry(1.2 * k, 8, 6), gd, 0, 0, 0, a); cyl(K, 0.8 * k, 0.6 * k, [0, 0, 0], [sx * 3 * k, (lo ? -1.6 : 1) * k, 2 * k], sk, a);
        const e = [sx * 3 * k, (lo ? -1.6 : 1) * k, 2 * k], f = [sx * 3.6 * k, (lo ? -2 : 3) * k, 4 * k]; cyl(K, 0.6 * k, 0.5 * k, e, f, sk, a); ring(K, 0.6 * k, 0.18 * k, gd, f[0], f[1], f[2] - 0.6 * k, a, 0);
        if (w === 'sword') stick(K, new T.BoxGeometry(0.9 * k, 9 * k, 0.2 * k), met(0xe8eef8, { metalness: 0.85, roughness: 0.12 }), f, [f[0] + sx * 1 * k, f[1] + 8.5 * k, f[2] + 2 * k], a);
        if (w === 'spear') { cyl(K, 0.2 * k, 0.2 * k, [f[0], f[1] - 5 * k, f[2] - 1 * k], [f[0], f[1] + 8 * k, f[2] + 1.6 * k], dk, a); cone(K, 0.6 * k, [f[0], f[1] + 8 * k, f[2] + 1.6 * k], [f[0], f[1] + 10.6 * k, f[2] + 2 * k], met(0xe8eef8), a); }
        if (w === 'bow') { const bw = add(new T.TorusGeometry(3.4 * k, 0.2 * k, 5, 16, Math.PI * 0.9), met(0x6a4a2a, { metalness: 0.2 }), f[0], f[1], f[2] + 0.6 * k, a); bw.rotation.set(0, Math.PI / 2, Math.PI * 0.55); }
        if (w === 'fire') { const fl = K.noSh(add(new T.ConeGeometry(0.9 * k, 3 * k, 8), glowM(0xff7a20, 0.8), f[0], f[1] + 1.6 * k, f[2], a)); flick(K, [fl], 9, 1, 0.25); } return a; });
      const fl = []; for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; fl.push(K.noSh(add(new T.ConeGeometry(0.7 * k, 2.8 * k, 8), glowM(i % 2 ? 0xff7a20 : 0xffc040, 0.7), Math.sin(a) * 3.2 * k, 7.4 * k - Math.abs(a) * 0.6 * k, -2 * k - Math.cos(a) * 0.6 * k, bb))); } flick(K, fl, 7, 1, 0.2);
      const tg = grp(K, ...Q.rump); K.chain([[0, 0, 0], [0, 2 * k, -3 * k], [0, 5 * k, -4 * k], [0, 7 * k, -3 * k]], 0.8 * k, 0.3 * k, S(0xd8a040, { flatShading: false }), tg); anims.push(t => { tg.rotation.y = 0.3 * Math.sin(t + ph); arms.forEach((a, i) => { a.rotation.x = 0.15 * Math.sin(t * 1.3 + i * 1.6 + ph); }); hd.rotation.y = 0.15 * Math.sin(t * 0.7 + ph); });
      K.beast(); return { top: by + 13 * k, ls: 8 }; }
    if (/(의지|완력|지혜|책략)의 신도/.test(n)) { const w = n.match(/(의지|완력|지혜|책략)/)[1], k = r / 8 * 1.05, c = { 의지: 0xc04a3a, 완력: 0x8a5a3a, 지혜: 0x4a6ac0, 책략: 0x5a3a7a }[w], sk = S(0x9a3a2a, { flatShading: false }), H = humanoid(K, { k, m: S(c), sk, tr: met(0xd8b048), chest: sk, arm: sk, robe: /지혜|책략/.test(w) ? new T.MeshStandardMaterial({ color: c, side: T.DoubleSide }) : null, pad: w === '완력' ? 1.6 : 1.1 }), h = H.head;
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.22 * k, 6, 5), glowM(0xffe040, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)); cone(K, 0.35 * k, [sx * 0.9 * k, h[1] + 0.8 * k, h[2]], [sx * 2 * k, h[1] + 2.4 * k, h[2] - 0.6 * k], S(0xd8ccb0)); }); const hr = H.hands[1];
      if (w === '완력') add(new T.BoxGeometry(2.4 * k, 2.4 * k, 2.4 * k), met(0x5a5a62), hr[0], hr[1] + 0.4 * k, hr[2] + 0.6 * k); else if (w === '의지') stick(K, new T.BoxGeometry(0.7 * k, 7 * k, 0.2 * k), met(0xe8eef8), hr, [hr[0], hr[1] + 7 * k, hr[2] + 2 * k]); else K.noSh(add(new T.SphereGeometry(0.8 * k, 10, 8), glowM(w === '지혜' ? 0x6ad0ff : 0xb06aff, 0.9), hr[0], hr[1] + 1.4 * k, hr[2] + 0.6 * k));
      K.beast(); return { top: H.top + 2 * k }; }
    return 0;
  });
  // ═════════ 홍련 극 토벌전: 스사노오 · 락슈미 · 신룡 · 백호 · 리오레우스 · 츠쿠요미 · 주작 · 청룡 (+ 쫄)
  window.JamMD.raid(function exSb(K, n) {
    const { T, add, S, glowM, ghostM, lit, eyeM, anims, ph, r } = K, B = Math.min(r, 18) / 14;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.45, flatShading: true }), met = (c, o) => S(c, Object.assign({ metalness: 0.65, roughness: 0.3 }, o || {}));
    const tiger = (k, c, stripe, flame, big) => { const m = S(c, { flatShading: false, roughness: 0.6 }), st = S(stripe), Q = quad(K, { k, m, bel: S(0xf4f0e8, { flatShading: false }), hm: S(0x2a2a2a) });
      for (let i = 0; i < 7; i++) { const z = (3.4 - i * 1.5) * k, R = 3.55 * k * Math.sqrt(Math.max(0.2, 1 - Math.pow((z + 1 * k) / (6.6 * k), 2))), s = add(new T.TorusGeometry(R, 0.2 * k, 5, 14, Math.PI * 0.75), st, 0, 9 * k, z); s.rotation.z = Math.PI * 0.125; s.scale.y = 0.95; s.castShadow = false; }
      const nk = Q.neck, hd = grp(K, 0, nk[1] + 1.6 * k, nk[2] + 1.4 * k); add(new T.SphereGeometry(2.4 * k, 14, 10), m, 0, 0, 0, hd).scale.set(1.15, 0.95, 1); const mz = add(new T.SphereGeometry(1.3 * k, 10, 8), S(0xf4f0e8, { flatShading: false }), 0, -0.6 * k, 2 * k, hd); mz.scale.set(1.2, 0.8, 0.8);
      add(new T.SphereGeometry(0.3 * k, 6, 5), S(0x3a2a2a), 0, -0.2 * k, 2.9 * k, hd); [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.35 * k, 8, 6), glowM(flame, 1), sx * 0.9 * k, 0.5 * k, 2 * k, hd)); cone(K, 0.7 * k, [sx * 1.4 * k, 1.6 * k, -0.2 * k], [sx * 1.8 * k, 3 * k, -0.4 * k], m, hd); cone(K, 0.2 * k, [sx * 0.5 * k, -1.2 * k, 2.4 * k], [sx * 0.5 * k, -2.4 * k, 2.6 * k], S(0xf8f4ec), hd);
        for (let i = 0; i < 3; i++) add(new T.BoxGeometry(0.2 * k, 1.4 * k, 0.3 * k), st, sx * (0.6 + i * 0.4) * k, 1.6 * k, (0.4 - i * 0.2) * k, hd).rotation.z = sx * 0.4; });
      const tg = grp(K, ...Q.rump); K.chain([[0, 0, 0], [0, 2 * k, -3 * k], [0, 4.6 * k, -4 * k], [0, 6.6 * k, -3 * k]], 0.8 * k, 0.4 * k, m, tg); const tf = K.noSh(add(new T.ConeGeometry(1 * k, 3 * k, 8), glowM(flame, 0.7), 0, 8 * k, -3 * k, tg)); flick(K, [tf], 8, 1, 0.2);
      const fl = [-1, 1].map(sx => K.noSh(add(new T.ConeGeometry(0.8 * k, 2.4 * k, 8), glowM(flame, 0.55), sx * 3.6 * k, 12.6 * k, 0))); flick(K, fl, 7, 1, 0.25);
      anims.push(t => { hd.rotation.y = 0.2 * Math.sin(t * 0.7 + ph); tg.rotation.y = 0.3 * Math.sin(t * 1.2 + ph); }); K.beast(); return { top: nk[1] + 5 * k, ls: big ? 8 : 7 }; };
    // 스사노오 — 폭풍의 신: 회청색 피부 · 묶어 올린 흰 머리 · 수염 · 붉은 갑옷 · 큰 칼 아메노무라쿠모 · 등의 번개 고리
    if (/^스사노오$|^susano$/i.test(n)) { const k = B * 1.8, sk = S(0x7a8aa8, { flatShading: false }), rd = met(0xa02a2a, { metalness: 0.4 }), gd = met(0xd8b048), wh = S(0xf0f0f0, { flatShading: false });
      const H = humanoid(K, { k, m: S(0x2a2a3a), sk, tr: rd, chest: rd, arm: sk, pad: 1.9 }), h = H.head; [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.25 * k, 6, 5), glowM(0xffe040, 1), sx * 0.5 * k, h[1] + 0.2 * k, h[2] + 1.3 * k)); add(new T.BoxGeometry(0.7 * k, 0.2 * k, 0.2 * k), S(0x1a1a1a), sx * 0.55 * k, h[1] + 0.6 * k, h[2] + 1.3 * k).rotation.z = sx * 0.3; });
      add(new T.SphereGeometry(1.5 * k, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.5), wh, h[0], h[1] + 0.1 * k, h[2] - 0.1 * k); add(new T.SphereGeometry(0.9 * k, 10, 8), wh, h[0], h[1] + 1.8 * k, h[2] - 0.8 * k); for (let i = 0; i < 7; i++) cyl(K, 0.4 * k, 0.1 * k, [(i - 3) * 0.3 * k, h[1] + 0.4 * k, h[2] - 0.9 * k], [(i - 3) * 0.7 * k, h[1] - 5 * k, h[2] - 2.4 * k], wh);
      add(new T.ConeGeometry(1.1 * k, 3.4 * k, 10), wh, h[0], h[1] - 2.1 * k, h[2] + 1.1 * k).rotation.x = Math.PI + 0.15; [-1, 1].forEach(sx => { const pd = add(new T.BoxGeometry(3 * k, 0.5 * k, 3 * k), rd, sx * 3.4 * k, 15 * k, 0); pd.rotation.z = sx * 0.4; add(new T.BoxGeometry(3.2 * k, 0.2 * k, 3.2 * k), gd, sx * 3.4 * k, 15.3 * k, 0).rotation.z = sx * 0.4; });
      for (let i = 0; i < 4; i++) add(new T.BoxGeometry(4.4 * k, 1 * k, 0.4 * k), i % 2 ? gd : rd, 0, (13.6 - i * 1.1) * k, 2.1 * k); add(new T.CylinderGeometry(2.6 * k, 3.4 * k, 4 * k, 10, 1, true), new T.MeshStandardMaterial({ color: 0x8a1a1a, side: T.DoubleSide }), 0, 7 * k, 0);
      const hr = H.hands[1], tip = [hr[0] + 1 * k, hr[1] + 15 * k, hr[2] + 4 * k]; stick(K, new T.BoxGeometry(1.4 * k, D(hr, tip), 0.25 * k), met(0xe8eef8, { metalness: 0.85, roughness: 0.12 }), hr, tip); add(new T.BoxGeometry(3 * k, 0.6 * k, 0.8 * k), gd, hr[0], hr[1] + 0.6 * k, hr[2] + 0.2 * k);
      const rg = grp(K, 0, 15 * k, -3 * k); ring(K, 6 * k, 0.3 * k, met(0x3a3a4a), 0, 0, 0, rg, 0); const dr = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(new T.CylinderGeometry(1 * k, 1 * k, 0.6 * k, 12), gd, Math.cos(a) * 6 * k, Math.sin(a) * 6 * k, 0, rg).rotation.x = Math.PI / 2; dr.push(K.noSh(add(new T.BoxGeometry(0.15 * k, 2.4 * k, 0.15 * k), glowM(0xe0f0ff, 1), Math.cos(a) * 6 * k, Math.sin(a) * 6 * k, 0.5 * k, rg))); }
      anims.push(t => { rg.rotation.z = t * 0.3; dr.forEach((z, i) => { z.visible = Math.sin(t * 17 + i * 2) > 0.3; z.rotation.z = t * 9 + i; }); }); K.beast(); return { top: H.top + 5 * k, ls: 8 }; }
    if (/^번개구름|thundercloud/i.test(n)) { const k = r / 8, b = grp(K, 0, 9 * k, 0); for (let i = 0; i < 6; i++) add(new T.SphereGeometry((1.6 + (i % 3) * 0.5) * k, 10, 8), S(0x4a5068, { flatShading: false }), Math.cos(i) * 2.4 * k, Math.sin(i * 2) * 0.6 * k, Math.sin(i) * 2.4 * k, b);
      const bz = K.noSh(add(new T.BoxGeometry(0.25 * k, 8 * k, 0.25 * k), glowM(0xe0f0ff, 1), 0, -4.4 * k, 0, b)); anims.push(t => { bz.visible = Math.sin(t * 11 + ph * 5) > 0.5; bz.rotation.z = Math.sin(t * 31) * 0.2; }); return { top: 12 * k }; }
    if (/아메노무라쿠모/.test(n)) { const k = r / 6, b = grp(K, 0, 0, 0); stick(K, new T.BoxGeometry(1.2 * k, 12 * k, 0.25 * k), met(0xe8eef8, { metalness: 0.85, roughness: 0.12 }), [0, 0.5 * k, 0], [0, 12.5 * k, 0], b); add(new T.BoxGeometry(3 * k, 0.6 * k, 0.8 * k), met(0xd8b048), 0, 10.5 * k, 0, b); return { top: 13 * k }; }
    if (/신의 바위/.test(n)) { const k = r / 7, rk = add(new T.DodecahedronGeometry(3.4 * k, 1), S(0x7a7068, { roughness: 0.9 }), 0, 3.4 * k, 0); rk.scale.set(1, 1.2, 1); ring(K, 3.6 * k, 0.4 * k, S(0xf0ece0), 0, 4.4 * k, 0); for (let i = 0; i < 4; i++) add(new T.BoxGeometry(0.6 * k, 1.4 * k, 0.1 * k), S(0xf8f4ec), Math.cos(i * 1.57) * 3.9 * k, 3.4 * k, Math.sin(i * 1.57) * 3.9 * k).rotation.y = -i * 1.57; return { top: 8 * k }; }
    // 락슈미 — 아름다움의 여신: 네 팔 · 연꽃 위에 앉은 하체 · 큰 금 왕관 · 분홍과 금 옷 · 연꽃 · 원반
    if (/^락슈미$|^lakshmi$/i.test(n)) { const k = B * 1.85, sk = S(0xe8d0e0, { flatShading: false }), pk = S(0xd04a8a, { flatShading: false }), gd = met(0xd8b048, { roughness: 0.2 }), y = 4 * k;
      const H = woman(K, { k, sk, m: pk, tr: gd, chest: pk, hair: 0x2a1a3a, eye: 0xd04a8a, noLegs: 1, y, hairL: 8 }), h = H.head;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, p = add(new T.SphereGeometry(2.4 * k, 10, 8), mem(i % 2 ? 0xf08ab0 : 0xffb0d0), Math.cos(a) * 3.6 * k, y + 7.4 * k, Math.sin(a) * 3.6 * k); p.scale.set(0.5, 0.35, 1.1); p.rotation.y = -a + Math.PI / 2; p.rotation.x = 0.4; }
      add(new T.CylinderGeometry(3 * k, 2 * k, 2 * k, 14), pk, 0, y + 8 * k, 0); add(new T.CylinderGeometry(1.6 * k, 0.5 * k, y + 7 * k, 10), S(0x4a8a5a), 0, (y + 7 * k) / 2, 0); for (let i = 0; i < 5; i++) { const lf = add(new T.CircleGeometry(2.2 * k, 12), mem(0x3a8a4a), Math.cos(i * 1.257) * 3.4 * k, 0.3, Math.sin(i * 1.257) * 3.4 * k); lf.rotation.x = -Math.PI / 2; }
      const cr = add(new T.ConeGeometry(1.4 * k, 4 * k, 8), gd, h[0], h[1] + 2.6 * k, h[2]); void cr; ring(K, 1.5 * k, 0.3 * k, gd, h[0], h[1] + 0.9 * k, h[2]); const hl = ring(K, 4.6 * k, 0.25 * k, glowM(0xffd0e0, 0.8), h[0], h[1] + 1 * k, h[2] - 2 * k, null, 0);
      const arms = [-1, 1].map(sx => { const a = grp(K, sx * 2.6 * k, y + 13.4 * k, 0); cyl(K, 0.6 * k, 0.45 * k, [0, 0, 0], [sx * 3.4 * k, 2.4 * k, 1 * k], sk, a); add(new T.SphereGeometry(0.5 * k, 8, 6), sk, sx * 3.4 * k, 2.4 * k, 1 * k, a);
        const ch = grp(K, sx * 3.6 * k, 4.4 * k, 1 * k, a); ring(K, 1.4 * k, 0.2 * k, gd, 0, 0, 0, ch, 0); for (let i = 0; i < 8; i++) cone(K, 0.15 * k, [Math.cos(i * 0.785) * 1.4 * k, Math.sin(i * 0.785) * 1.4 * k, 0], [Math.cos(i * 0.785) * 2.1 * k, Math.sin(i * 0.785) * 2.1 * k, 0], gd, ch); anims.push(t => { ch.rotation.z = t * 3 * sx; }); return a; });
      const lt = H.hands[0]; for (let i = 0; i < 6; i++) { const p = add(new T.SphereGeometry(0.7 * k, 8, 6), mem(0xffa0c8), lt[0] + Math.cos(i) * 0.6 * k, lt[1] + 1 * k, lt[2] + Math.sin(i) * 0.6 * k); p.scale.set(0.5, 1.3, 0.5); p.rotation.z = Math.cos(i) * 0.6; }
      const pt = [0, 1, 2, 3, 4].map(() => add(new T.SphereGeometry(0.3 * k, 6, 5), mem(0xffb0d0), 0, 0, 0)); anims.push(t => { hl.rotation.z = t * 0.4; arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.1 * Math.sin(t * 1.2 + ph); }); pt.forEach((p, i) => { const a = t * 0.6 + i * 1.257; p.position.set(Math.cos(a) * 7 * k, ((t * 1.5 + i * 3) % 18) * k, Math.sin(a) * 7 * k); }); });
      K.bob(0.3 * k, 1.1); return { top: H.top + 5 * k, ls: 7 }; }
    if (/신도화된 (크샤트리아|브라만|수드라)/.test(n)) { const w = n.match(/(크샤트리아|브라만|수드라)/)[1], k = r / 8 * 1.05, c = { 크샤트리아: 0xc04a4a, 브라만: 0xe0c060, 수드라: 0x6a6a8a }[w], sk = S(0xd8b0a0, { flatShading: false }), H = humanoid(K, { k, m: S(c), sk, tr: met(0xd8b048), chest: S(c), arm: sk, robe: w === '브라만' ? new T.MeshStandardMaterial({ color: c, side: T.DoubleSide }) : null, pad: w === '크샤트리아' ? 1.4 : 1 }), h = H.head;
      add(new T.SphereGeometry(1.5 * k, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), S(c), h[0], h[1] + 0.2 * k, h[2]); K.noSh(add(new T.SphereGeometry(0.3 * k, 6, 5), glowM(0xff6ab0, 1), 0, h[1] + 0.6 * k, h[2] + 1.3 * k)); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.2 * k, 6, 5), glowM(0xff6ab0, 1), sx * 0.5 * k, h[1], h[2] + 1.3 * k)));
      const hr = H.hands[1]; if (w === '크샤트리아') stick(K, new T.BoxGeometry(0.8 * k, 7 * k, 0.2 * k), met(0xe8eef8), hr, [hr[0], hr[1] + 7 * k, hr[2] + 2 * k]); else K.noSh(add(new T.SphereGeometry(0.7 * k, 8, 6), glowM(0xff8ac0, 0.9), hr[0], hr[1] + 1.2 * k, hr[2] + 0.5 * k)); K.beast(); return { top: H.top + 1.5 * k }; }
    // 신룡 — 거대한 흰 신룡: 금 갑각 · 긴 뿔 · 금 갈기 · 가슴 심핵 / 날개 · 심핵 · 영룡 · 분출구
    if (/^신룡$|^shinryu$/i.test(n)) return wyrm(K, { k: Math.min(r, 18) / 14 * 1.7, m: S(0xe8e8f0, { roughness: 0.35 }), bel: S(0xd8c8a0), hm: met(0xd8b048), wm: mem(0xc8d8f0), bm: met(0xd8b048), eye: 0x6ad0ff, core: 0x6ad0ff, mane: met(0xd8b048), span: 21, hornL: 6.4, halo: 0xffe8a0, ls: 9 });
    if (/^(왼쪽|오른쪽) 날개$/.test(n)) { const sx = /왼쪽/.test(n) ? -1 : 1, k = r / 9 * 1.1; const w = K.wing(sx, 0, 6 * k, 0, 12 * k, mem(0xc8d8f0), met(0xd8b048), 1.4); void w; K.noSh(add(new T.SphereGeometry(1 * k, 10, 8), glowM(0x6ad0ff, 0.9), 0, 6 * k, 0)); return { top: 12 * k }; }
    if (/신룡의 심핵/.test(n)) return orb(K, { R: r * 0.55, c: 0x6ad0ff, ring: 1 });
    if (/^영룡$/.test(n)) return wyrm(K, { k: r / 14 * 1.5, m: S(0x8a5ad0), bel: S(0xb898f0), hm: met(0xd8b048), wm: mem(0x6a3ab0), eye: 0xf0d0ff, ghost: 1 }); // 보라 용머리(줄로 이어진 딜러 옆에 뜸)
    if (/^분출구$/.test(n)) { const k = r / 7, m = S(0x5a5048, { roughness: 0.9 }); add(new T.CylinderGeometry(2 * k, 3 * k, 1.6 * k, 10), m, 0, 0.8 * k, 0); const j = K.noSh(add(new T.CylinderGeometry(0.8 * k, 1.6 * k, 8 * k, 12, 1, true), glowM(0x9ad0ff, 0.35), 0, 5.6 * k, 0)); anims.push(t => { j.scale.y = 0.6 + 0.4 * Math.abs(Math.sin(t * 2 + ph)); j.position.y = 1.6 * k + 4 * k * j.scale.y; }); return { top: 10 * k }; }
    // 백호 — 흰 호랑이: 검은 줄무늬 · 푸른 기운 꼬리 / 하얀 제왕 (거대 호랑이)
    if (/^백호$|^byakko$/i.test(n)) return tiger(B * 1.6, 0xf0ece4, 0x2a2a34, 0x6ad0ff);
    if (/하얀 제왕|hakutei/i.test(n)) return tiger(r / 12 * 1.9, 0xf8f4ec, 0x3a3a48, 0xb0e8ff, 1);
    // 리오레우스 — 붉은 비룡: 앞발 없는 와이번 · 큰 날개 · 꼬리 가시 · 불 입김 / 가루라
    if (/리오레우스|rathalos/i.test(n)) { const out = wyrm(K, { k: Math.min(r, 18) / 14 * 1.35, m: S(0xb02a1a, { roughness: 0.5 }), bel: S(0xd8b890), hm: S(0x2a2420), wm: mem(0x8a1a14), bm: S(0x3a1a14), eye: 0xffe040, span: 19, biped: 1, fire: 1, ls: 8 }); return out; }
    if (/가루라/.test(n)) { const k = r / 13 * 1.5, Q = quad(K, { k, m: S(0x6a5a4a, { flatShading: false, roughness: 0.8 }), bel: S(0x8a7a6a), hm: S(0xe8dcc0) }), nk = Q.neck; const hd = add(new T.SphereGeometry(2.6 * k, 12, 9), S(0x5a4a3a), 0, nk[1], nk[2] + 1.6 * k); hd.scale.set(1, 0.9, 1.3);
      [-1, 1].forEach(sx => { cone(K, 0.6 * k, [sx * 1.6 * k, nk[1] - 0.6 * k, nk[2] + 3 * k], [sx * 3 * k, nk[1] + 1.4 * k, nk[2] + 5.4 * k], S(0xf0e8d0)); add(new T.SphereGeometry(0.3 * k, 6, 5), eyeM(0xff4a3a), sx * 1.4 * k, nk[1] + 0.6 * k, nk[2] + 3 * k); });
      for (let i = 0; i < 6; i++) add(new T.SphereGeometry(1.4 * k, 8, 6), S(0x4a3a2a, { roughness: 1 }), 0, 12 * k, (3 - i * 1.6) * k).scale.set(1.4, 0.6, 1); K.beast(); return { top: 15 * k, ls: 7 }; }
    // 커얼: 큰 고양이 (네발 몸 + 머리 + 수염 촉수 두 가닥) — 작은 공 모양이라 안 보이던 것을 가루라처럼 네발 짐승으로
    if (/커얼/.test(n)) { const k = r / 12 * 1.1, m = S(0x8a7a5a, { flatShading: false }), Q = quad(K, { k, m, bel: S(0xb0a080) }), nk = Q.neck; const hd = add(new T.SphereGeometry(2.4 * k, 12, 9), m, 0, nk[1], nk[2] + 1.4 * k); hd.scale.set(1.1, 0.9, 1.1);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.35 * k, 6, 5), eyeM(0x40e0ff), sx * 0.9 * k, nk[1] + 0.5 * k, nk[2] + 3.2 * k); cone(K, 0.5 * k, [sx * 1.4 * k, nk[1] + 1.6 * k, nk[2] + 1 * k], [sx * 1.8 * k, nk[1] + 3.4 * k, nk[2] + 0.6 * k], m);
        cyl(K, 0.4 * k, 0.15 * k, [sx * 1.6 * k, nk[1] + 0.2 * k, nk[2] + 1.2 * k], [sx * 6 * k, nk[1] + 3 * k, nk[2] - 4 * k], S(0x5a7ad0)); });
      cyl(K, 0.8 * k, 0.3 * k, Q.rump, [0, 13 * k, -12 * k], m); K.beast(); return { top: 14 * k }; }
    // 츠쿠요미 — 달의 신: 흰 긴 머리 · 흑백 기모노 · 등 뒤 초승달 · 칼 · 붉은 눈 / 요츠유 · 환영들
    if (/^츠쿠요미$|^tsukuyomi$/i.test(n)) { const k = B * 1.85, sk = S(0xf4ece8, { flatShading: false }), bk = new T.MeshStandardMaterial({ color: 0x1a1a24, side: T.DoubleSide, roughness: 0.5 }), wh = new T.MeshStandardMaterial({ color: 0xf0ecf0, side: T.DoubleSide, roughness: 0.5 });
      const H = woman(K, { k, sk, m: bk, tr: S(0xb02a3a), chest: S(0xf0ecf0), arm: bk, robe: bk, hair: 0xe8e4f0, eye: 0xd02a3a, hairL: 11, strands: 13 }), h = H.head; const half = add(new T.CylinderGeometry(1.95 * k, 3.45 * k, 9.4 * k, 14, 1, true, 0, Math.PI), wh, 0, 4.7 * k, 0.02 * k); void half;
      [-1, 1].forEach(sx => { const sl = add(new T.ConeGeometry(1.6 * k, 5 * k, 10, 1, true), sx > 0 ? wh : bk, sx * 3.4 * k, 9.4 * k, 0.6 * k); sl.rotation.z = sx * 0.2; }); add(new T.CylinderGeometry(1.9 * k, 1.9 * k, 1 * k, 12), S(0xb02a3a), 0, 9.4 * k, 0);
      const mn = add(new T.TorusGeometry(6 * k, 1.1 * k, 8, 30, Math.PI * 1.25), new T.MeshStandardMaterial({ color: 0xf8f0d0, emissive: 0xe0d090, emissiveIntensity: 0.6 }), 0, 15 * k, -3.4 * k); mn.rotation.z = -0.3; const mh = K.noSh(add(new T.CircleGeometry(7 * k, 30), glowM(0xfff0c0, 0.08), 0, 15 * k, -3.6 * k));
      const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.6 * k, 9 * k, 0.15 * k), met(0xe8eef8, { metalness: 0.85, roughness: 0.12 }), hr, [hr[0] + 1 * k, hr[1] + 8 * k, hr[2] + 3 * k]);
      const pt = [0, 1, 2, 3, 4, 5].map(i => add(new T.SphereGeometry(0.3 * k, 6, 5), mem(i % 2 ? 0xffb0c8 : 0xf8f0f4), 0, 0, 0)); anims.push(t => { mn.rotation.z = -0.3 + 0.05 * Math.sin(t * 0.5); mh.material.opacity = 0.06 + 0.04 * Math.sin(t * 2); pt.forEach((p, i) => { const a = t * 0.5 + i * 1.05; p.position.set(Math.cos(a) * 7 * k, (18 - ((t * 1.4 + i * 3) % 18)) * k, Math.sin(a) * 7 * k); }); });
      K.bob(0.2 * k, 1); return { top: H.top + 5 * k, ls: 7 }; }
    if (/^요츠유$|yotsuyu/i.test(n)) { const k = r / 9 * 1.1, sk = S(0xf4ece8, { flatShading: false }), kim = new T.MeshStandardMaterial({ color: 0x3a2a5a, side: T.DoubleSide }), H = woman(K, { k, sk, m: kim, tr: S(0xd04a6a), chest: kim, arm: kim, robe: kim, hair: 0x2a2a34, eye: 0xd02a3a, hairL: 4 }), h = H.head;
      add(new T.SphereGeometry(1 * k, 10, 8), S(0x2a2a34), h[0], h[1] + 1.3 * k, h[2] - 0.6 * k); cyl(K, 0.08 * k, 0.08 * k, [h[0] - 1 * k, h[1] + 1.6 * k, h[2] - 0.6 * k], [h[0] + 1.4 * k, h[1] + 2 * k, h[2] - 0.6 * k], S(0xd8b048));
      const hr = H.hands[1]; cyl(K, 0.1 * k, 0.1 * k, hr, [hr[0], hr[1] + 6 * k, hr[2]], S(0x3a2a1a)); add(new T.ConeGeometry(4 * k, 1.6 * k, 16, 1, true), new T.MeshStandardMaterial({ color: 0xd04a6a, side: T.DoubleSide }), hr[0], hr[1] + 6 * k, hr[2]); K.beast(); return { top: H.top + 3 * k }; }
    if (/의 환영$/.test(n) && !/^골베자/.test(n)) { const k = r / 7 * 0.85, zen = /제노스/.test(n), c = zen ? 0x3a2a3a : /아사히/.test(n) ? 0x8a8a96 : /제국 병사/.test(n) ? 0x6a6a72 : 0x8a7a8a, gm = ghostM(c), H = humanoid(K, { k: zen ? k * 1.35 : k, m: gm, sk: gm, tr: zen ? S(0xb02a2a) : gm, chest: gm, robe: /어머니|도마인/.test(n) ? gm : null, pad: zen ? 1.4 : 1 }), h = H.head;
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.22 * (zen ? 1.35 : 1) * k, 6, 5), glowM(0xff3a4a, 1), sx * 0.5 * (zen ? 1.35 : 1) * k, h[1] + 0.2 * k, h[2] + 1.3 * (zen ? 1.35 : 1) * k)));
      if (zen) { const hr = H.hands[1]; stick(K, new T.BoxGeometry(0.5 * k, 9 * k, 0.12 * k), met(0xe8eef8), hr, [hr[0] + 1 * k, hr[1] + 9 * k, hr[2] + 2 * k]); } K.bob(0.3 * k, 1.5); return { top: H.top + 1 * k }; }
    // 주작 — 불사조: 붉은 금 깃 · 활짝 편 날개 · 긴 꼬리깃 · 불꽃 왕관 / 꽁지깃 · 깃털 · 화염조
    if (/^주작$|^suzaku$/i.test(n)) { const k = B * 1.75, rd = S(0xd02a1a, { flatShading: false }), gd = met(0xffb030, { metalness: 0.4 }), b = grp(K, 0, 0, 0), y = 9 * k;
      const bd = add(new T.SphereGeometry(3 * k, 14, 10), rd, 0, y, 0, b); bd.scale.set(0.9, 1.3, 1); add(new T.SphereGeometry(2.4 * k, 12, 9), gd, 0, y - 0.6 * k, 1.2 * k, b).scale.set(0.8, 1.1, 0.7);
      K.chain([[0, y + 3 * k, 0.6 * k], [0, y + 5.6 * k, 1.4 * k], [0, y + 7 * k, 2.2 * k]], 1.3 * k, 1 * k, rd, b); const hd = grp(K, 0, y + 7.8 * k, 2.6 * k, b); add(new T.SphereGeometry(1.4 * k, 12, 9), rd, 0, 0, 0, hd); cone(K, 0.5 * k, [0, -0.2 * k, 1.2 * k], [0, -0.8 * k, 3 * k], gd, hd);
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.28 * k, 6, 5), glowM(0xffe040, 1), sx * 0.7 * k, 0.3 * k, 1 * k, hd))); const cr = []; for (let i = 0; i < 5; i++) cr.push(K.noSh(add(new T.ConeGeometry(0.4 * k, (2 + (2 - Math.abs(i - 2)) * 0.6) * k, 6), glowM(i % 2 ? 0xffc040 : 0xff6a20, 0.85), (i - 2) * 0.4 * k, 1.8 * k, -0.4 * k - Math.abs(i - 2) * 0.2 * k, hd))); flick(K, cr, 9, 1, 0.2);
      [-1, 1].forEach(sx => { const wg = grp(K, sx * 2.2 * k, y + 2 * k, -0.6 * k, b); for (let i = 0; i < 7; i++) { const a = 0.2 + i * 0.16, f = add(new T.BoxGeometry((9 - i * 0.6) * k, 0.3 * k, 1.6 * k), mem(i % 2 ? 0xd02a1a : 0xff8a20), sx * Math.cos(a) * (4.5 - i * 0.3) * k, Math.sin(a) * (4.5 - i * 0.3) * k + i * 0.3 * k, -i * 0.2 * k, wg); f.rotation.z = sx * a; }
        anims.push(t => { wg.rotation.z = sx * 0.2 * Math.sin(t * 2.4 + ph); }); });
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.22, tl = add(new T.BoxGeometry(1 * k, 0.2 * k, 12 * k), mem(i % 2 ? 0xffb030 : 0xd02a1a), Math.sin(a) * 4 * k, y - 4 * k, -6 * k, b); tl.rotation.set(-0.55, a, 0); K.noSh(add(new T.SphereGeometry(0.6 * k, 8, 6), glowM(0x4ad0ff, 0.9), Math.sin(a) * 7.6 * k, y - 7.2 * k, -11 * k, b)); }
      const fl = K.noSh(add(new T.SphereGeometry(7 * k, 14, 10), glowM(0xff6a20, 0.08), 0, y, 0, b)); anims.push(t => { b.position.y = Math.sin(t * 1.4 + ph) * 0.6 * k; fl.scale.setScalar(1 + 0.06 * Math.sin(t * 3)); hd.rotation.y = 0.2 * Math.sin(t * 0.8 + ph); });
      return { top: y + 11 * k, ls: 8 }; }
    if (/주작의 꽁지깃|주작의 깃털/.test(n)) { const k = r / 6 * 1.8, tail = /꽁지/.test(n), b = grp(K, 0, 5 * k, 0); const f = add(new T.BoxGeometry(2 * k, 0.6 * k, (tail ? 8 : 4) * k), mem(0xd02a1a), 0, 0, 0, b); f.rotation.x = -0.4; K.noSh(add(new T.SphereGeometry(1.2 * k, 8, 6), glowM(tail ? 0x4ad0ff : 0xffc040, 0.9), 0, -1.4 * k, -(tail ? 3.6 : 1.8) * k, b));
      anims.push(t => { b.rotation.y = t * 0.8 + ph; b.position.y = 5 * k + Math.sin(t * 2 + ph) * 0.5 * k; }); return { top: 8 * k }; }
    if (/화염조/.test(n)) { const k = r / 4 * 1.4, b = grp(K, 0, 2.5 * k, 0); add(new T.SphereGeometry(1.2 * k, 10, 8), S(0xd02a1a), 0, 0, 0, b); [-1, 1].forEach(sx => { const w = add(new T.BoxGeometry(3 * k, 0.2 * k, 1.4 * k), mem(0xff8a20), sx * 1.8 * k, 0, 0, b); anims.push(t => { w.rotation.z = sx * 0.5 * Math.sin(t * 9 + ph); }); });
      const fl = K.noSh(add(new T.SphereGeometry(2 * k, 10, 8), glowM(0xff6a20, 0.25), 0, 0, 0, b)); void fl; return { top: 7 * k }; }
    // 청룡 — 동방의 청룡: 길게 굽이치는 청록 몸 · 금 갈기 · 사슴뿔 · 수염 · 구슬 / 사역귀들
    if (/^청룡$|^seiryu$/i.test(n)) { const k = B * 1.6, m = S(0x2a7a8a, { roughness: 0.35, metalness: 0.2, flatShading: false }), bel = S(0xe0d8a0, { flatShading: false }), gd = met(0xd8b048), b = grp(K, 0, 0, 0);
      const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([Math.sin(t * 9) * (6 - t * 4) * k, (1.2 + t * 18) * k, Math.cos(t * 9) * (6 - t * 4) * k - 1 * k]); } pts.reverse(); K.chain(pts, 1.2 * k, 2.4 * k, m, b);
      for (let i = 2; i < 16; i++) { const p = pts[i]; cone(K, 0.4 * k, [p[0], p[1] + 1.6 * k, p[2]], [p[0], p[1] + 3 * k, p[2] - 0.6 * k], gd, b); }
      const top = pts[0], hd = grp(K, top[0], top[1] + 1.4 * k, top[2] + 1.4 * k, b); add(new T.SphereGeometry(2.2 * k, 12, 9), m, 0, 0, 0, hd).scale.set(1, 0.85, 1.3); add(new T.BoxGeometry(2.4 * k, 1.4 * k, 3.6 * k), m, 0, -0.4 * k, 2.6 * k, hd); add(new T.BoxGeometry(2 * k, 0.6 * k, 3.4 * k), bel, 0, -1.3 * k, 2.4 * k, hd);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), glowM(0xffe040, 1), sx * 1 * k, 0.4 * k, 1.8 * k, hd)); K.chain([[sx * 0.8 * k, 1.2 * k, -0.4 * k], [sx * 1.6 * k, 3.4 * k, -1.6 * k], [sx * 2.8 * k, 4.6 * k, -2 * k]], 0.3 * k, 0.12 * k, gd, hd); cone(K, 0.15 * k, [sx * 1.6 * k, 3.4 * k, -1.6 * k], [sx * 2.4 * k, 3.6 * k, -0.6 * k], gd, hd);
        K.chain([[sx * 1 * k, -0.6 * k, 4 * k], [sx * 3 * k, -1 * k, 5 * k], [sx * 4.4 * k, -2.6 * k, 4 * k]], 0.15 * k, 0.05 * k, gd, hd); for (let i = 0; i < 4; i++) cone(K, 0.4 * k, [sx * 1.4 * k, (0.6 - i * 0.5) * k, (-1 - i * 0.5) * k], [sx * 2.8 * k, (0.4 - i * 0.6) * k, (-2.6 - i * 0.6) * k], gd, hd); });
      const pe = add(new T.SphereGeometry(1.2 * k, 14, 10), lit(0x6ad0ff, 1.2), 4 * k, 12 * k, 4 * k); anims.push(t => { hd.rotation.y = 0.25 * Math.sin(t * 0.7 + ph); hd.rotation.x = 0.1 * Math.sin(t * 1.1 + ph); const a = t * 0.8; pe.position.set(Math.cos(a) * 6 * k, (12 + Math.sin(t * 1.6) * 2) * k, Math.sin(a) * 6 * k); b.rotation.y = 0.1 * Math.sin(t * 0.5); });
      K.beast(); return { top: top[1] + 6 * k, ls: 8 }; }
    if (/^뱀 떼/.test(n)) return serpent(K, { k: r / 8 * 0.75, m: S(0x3a7a5a, { roughness: 0.5 }), bel: S(0xd8d0a0), eye: 0xffd040 });
    if (/사역귀/.test(n)) { const mount = /산 사역귀/.test(n), k = mount ? r / 16 * 2.2 : r / 7 * 2.4, c = /붉은/.test(n) ? 0xd04a3a : /푸른/.test(n) ? 0x4a7ad0 : /바위/.test(n) ? 0x7a7068 : /진흙/.test(n) ? 0x6a5a3a : 0x5a6a5a;
      if (/바위|산/.test(n)) { const g = golem(K, { k: k * (mount ? 1 : 0.6), m: S(c, { roughness: 0.9 }), cr: 0x6ad0ff }); const pp = add(new T.PlaneGeometry(2 * k * (mount ? 1 : 0.6), 3 * k * (mount ? 1 : 0.6)), S(0xf8f4ec, { side: T.DoubleSide }), 0, 13 * k * (mount ? 1 : 0.6), 3.4 * k * (mount ? 1 : 0.6)); void pp; return mount ? Object.assign(g, { ls: 8 }) : g; }
      const gm = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, transparent: true, opacity: 0.75, side: T.DoubleSide }), b = grp(K, 0, 0, 0); const bd = add(new T.ConeGeometry(2.4 * k, 7 * k, 12, 1, true), gm, 0, 4.5 * k, 0, b); bd.rotation.x = Math.PI; add(new T.SphereGeometry(1.8 * k, 12, 9), gm, 0, 8.6 * k, 0, b);
      add(new T.PlaneGeometry(1.6 * k, 3.6 * k), S(0xf8f4ec, { side: T.DoubleSide }), 0, 8 * k, 1.85 * k, b); add(new T.BoxGeometry(0.2 * k, 2 * k, 0.05 * k), S(0xb02020), 0, 8 * k, 1.9 * k, b); anims.push(t => { b.position.y = Math.sin(t * 2 + ph) * 0.5 * k; }); return { top: 11 * k }; }
    return 0;
  });
  // ═════════ 전장 물체 공용 모양 (신생·창천·홍련 모든 던전·토벌전·레이드 조사 → 이름표 OBJ)
  // 위 레이드별 모형에 안 걸린 이름만 여기서 정확히(^이름$) 잡음. s = 플레이어 키 기준 배수, c = 색
  function objShape(K, a, c, s, o) {
    const { T, add, S, glowM, anims, ph, noSh, lit, eyeM } = K, k = (a === 'orb' || a === 'bomb' ? Math.max(K.r, MINR) : K.r) / 8 * s, op = o || {}; // 구슬 · 폭탄은 r 이 작아도 점처럼 안 보이게 최소 크기
    const H = 8 * k, b = grp(K, 0, 0, 0), spin = (q, v) => anims.push(t => { q.rotation.y = t * v + ph; }), hov = (q, y0, amp, sp) => anims.push(t => { q.position.y = y0 + Math.sin(t * (sp || 2) + ph) * amp; });
    const glass = (cc, opa) => new T.MeshStandardMaterial({ color: cc, emissive: cc, emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.2, transparent: true, opacity: opa == null ? 0.85 : opa, depthWrite: (opa == null ? 0.85 : opa) > 0.7 });
    const disc = (R, cc, opa, y) => { const d = noSh(add(new T.CircleGeometry(R, 32), glowM(cc, opa), 0, y || 0.3, 0)); d.rotation.x = -Math.PI / 2; return d; };
    switch (a) {
      case 'orb': return orb(K, { R: H * 0.32, y: H * 0.7, c, dark: op.dark, flame: op.flame, ring: op.ring });
      case 'crystal': { const q = grp(K, 0, H * 0.6, 0), m = glass(c); const cr = add(new T.OctahedronGeometry(H * 0.28, 0), m, 0, 0, 0, q); cr.scale.y = 1.9;
        for (let i = 0; i < (op.cluster ? 4 : 0); i++) { const sm = add(new T.OctahedronGeometry(H * 0.13, 0), m, Math.cos(i * 1.6) * H * 0.3, -H * 0.35, Math.sin(i * 1.6) * H * 0.3, q); sm.scale.y = 2; sm.rotation.z = Math.cos(i * 1.6) * 0.5; }
        const h = noSh(add(new T.SphereGeometry(H * 0.42, 14, 10), glowM(c, 0.14), 0, 0, 0, q)); spin(q, 0.6); if (!op.ground) hov(q, H * 0.6, H * 0.05); anims.push(t => h.scale.setScalar(1 + 0.1 * Math.sin(t * 3 + ph))); disc(H * 0.35, c, 0.25); return { top: H * 1.2 }; }
      case 'bomb': { const m = S(c, { roughness: 0.4, flatShading: false }), R = H * 0.34, bd = add(new T.SphereGeometry(R, 16, 12), m, 0, R * 1.1, 0, b);
        if (op.spiky) for (let i = 0; i < 10; i++) { const u = i * 2.4, v = Math.acos(1 - 2 * (i + 0.5) / 10); cone(K, R * 0.18, [Math.sin(v) * Math.cos(u) * R * 0.9, R * 1.1 + Math.cos(v) * R * 0.9, Math.sin(v) * Math.sin(u) * R * 0.9], [Math.sin(v) * Math.cos(u) * R * 1.45, R * 1.1 + Math.cos(v) * R * 1.45, Math.sin(v) * Math.sin(u) * R * 1.45], m, b); }
        [-1, 1].forEach(sx => noSh(add(new T.SphereGeometry(R * 0.13, 8, 6), eyeM(op.eye || 0xfff0a0), sx * R * 0.35, R * 1.25, R * 0.9, b)));
        const mo = noSh(add(new T.TorusGeometry(R * 0.28, R * 0.05, 5, 12, Math.PI), eyeM(0x1a0a08), 0, R * 0.95, R * 0.92, b)); mo.rotation.z = Math.PI;
        add(new T.CylinderGeometry(R * 0.2, R * 0.24, R * 0.25, 10), S(0x8a7a5a, { metalness: 0.6 }), 0, R * 2.15, 0, b); cyl(K, R * 0.05, R * 0.05, [0, R * 2.25, 0], [R * 0.15, R * 2.6, 0], S(0x3a2a1a), b);
        const fl = [0, 1].map(i => noSh(add(new T.SphereGeometry(R * (0.16 - i * 0.06), 8, 6), glowM(i ? 0xffffff : (op.fire || 0xffa040), 0.9), R * 0.17, R * 2.65, 0, b)));
        anims.push(t => { const q = 1 + 0.06 * Math.sin(t * 6 + ph); bd.scale.setScalar(q); fl.forEach((f, i) => f.scale.setScalar(0.7 + 0.6 * Math.abs(Math.sin(t * 14 + i + ph)))); }); hov(b, 0, H * 0.06); return { top: R * 3 }; }
      case 'slime': { const R = H * 0.4, m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.1, transparent: true, opacity: 0.78 }), bd = add(new T.SphereGeometry(R, 18, 12), m, 0, R * 0.7, 0, b);
        add(new T.SphereGeometry(R * 0.5, 12, 9), lit(c, 0.6), 0, R * 0.7, 0, b); [-1, 1].forEach(sx => noSh(add(new T.SphereGeometry(R * 0.1, 8, 6), eyeM(0x101010), sx * R * 0.3, R * 1.0, R * 0.85, b)));
        anims.push(t => { const q = Math.sin(t * 3 + ph); bd.scale.set(1 + 0.08 * q, 0.8 - 0.08 * q, 1 + 0.08 * q); }); return { top: R * 1.5 }; }
      case 'whirl': { const rs = []; for (let i = 0; i < 7; i++) { const R = H * (0.12 + i * 0.07), o2 = ring(K, R, H * 0.025, glowM(c, 0.55 - i * 0.04), 0, H * 0.15 + i * H * 0.17, 0, b); rs.push(o2); }
        const cn = noSh(add(new T.ConeGeometry(H * 0.55, H * 1.3, 16, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, H * 0.7, 0, b)); cn.rotation.x = Math.PI;
        anims.push(t => { cn.rotation.y = t * 5; rs.forEach((q, i) => { q.position.x = Math.sin(t * 4 + i * 0.7 + ph) * H * 0.05; q.rotation.z = t * (3 + i); }); }); return { top: H * 1.4 }; }
      case 'cloud': { const m = new T.MeshStandardMaterial({ color: c, roughness: 0.9, transparent: true, opacity: 0.85 }), ps = []; for (let i = 0; i < 7; i++) ps.push(add(new T.SphereGeometry(H * (0.22 + (i % 3) * 0.06), 10, 8), m, Math.cos(i * 0.9) * H * 0.35, H * 1.0 + Math.sin(i * 2.1) * H * 0.1, Math.sin(i * 0.9) * H * 0.25, b));
        const bolt = op.bolt ? noSh(add(new T.BoxGeometry(H * 0.04, H * 0.9, H * 0.04), glowM(op.bolt, 1), 0, H * 0.5, 0, b)) : null;
        anims.push(t => { ps.forEach((q, i) => q.scale.setScalar(1 + 0.08 * Math.sin(t * 1.5 + i))); if (bolt) { bolt.visible = Math.sin(t * 7 + ph) > 0.75; bolt.rotation.z = Math.sin(t * 13) * 0.3; } }); hov(b, 0, H * 0.06, 1); return { top: H * 1.3 }; }
      case 'pillar': { const m = S(c, { roughness: 0.85 }), R = H * (op.thin ? 0.14 : 0.22), hh = H * (op.h || 1.8); add(new T.CylinderGeometry(R, R * 1.15, hh, op.round ? 14 : 6), m, 0, hh / 2, 0, b); add(new T.BoxGeometry(R * 2.8, R * 0.5, R * 2.8), m, 0, R * 0.25, 0, b); add(new T.BoxGeometry(R * 2.6, R * 0.45, R * 2.6), m, 0, hh, 0, b);
        if (op.glow) { const gl = noSh(add(new T.CylinderGeometry(R * 1.02, R * 1.02, hh * 0.15, 6, 1, true), glowM(op.glow, 0.7), 0, hh * 0.7, 0, b)); anims.push(t => { gl.material.opacity = 0.4 + 0.35 * Math.abs(Math.sin(t * 2 + ph)); }); }
        if (op.head) { const hd = add(new T.SphereGeometry(R * 1.1, 10, 8), m, 0, hh + R * 1.2, 0, b); hd.scale.set(1, 1.2, 0.9); [-1, 1].forEach(sx => noSh(add(new T.SphereGeometry(R * 0.15, 6, 5), glowM(op.eye || 0xff4040, 1), sx * R * 0.4, hh + R * 1.3, R * 0.95, b))); return { top: hh + R * 2.6 }; }
        return { top: hh + R }; }
      case 'tower': { const R = H * (op.R || 0.7), cl = noSh(add(new T.CylinderGeometry(R, R, H * 2.4, 28, 1, true), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, H * 1.2, 0, b));
        ring(K, R, H * 0.04, glowM(c, 0.9), 0, 0.4, 0, b); disc(R, c, 0.2); anims.push(t => { cl.material.opacity = 0.15 + 0.12 * Math.abs(Math.sin(t * 2.5 + ph)); cl.scale.y = 0.9 + 0.1 * Math.sin(t * 3); }); return { top: H * 2.4, ls: 4 }; }
      case 'totem': { const m = S(c, { roughness: 0.8 }), n = op.n || 3; for (let i = 0; i < n; i++) { add(new T.BoxGeometry(H * 0.42, H * 0.36, H * 0.42), m, 0, H * (0.2 + i * 0.38), 0, b).rotation.y = i * 0.3; [-1, 1].forEach(sx => noSh(add(new T.BoxGeometry(H * 0.08, H * 0.05, H * 0.02), glowM(op.eye || 0xffd060, 0.95), sx * H * 0.1, H * (0.25 + i * 0.38), H * 0.22, b))); }
        if (op.wing) [-1, 1].forEach(sx => add(new T.BoxGeometry(H * 0.5, H * 0.06, H * 0.2), m, sx * H * 0.42, H * (0.2 + (n - 1) * 0.38), 0, b).rotation.z = sx * 0.3); return { top: H * (0.4 + n * 0.38) }; }
      case 'turret': { const m = S(c, { metalness: 0.6, roughness: 0.35 }), d = S(0x2e3036, { metalness: 0.6 }); add(new T.CylinderGeometry(H * 0.35, H * 0.45, H * 0.3, 10), d, 0, H * 0.15, 0, b); const hd = grp(K, 0, H * 0.5, 0, b); add(new T.SphereGeometry(H * 0.32, 14, 10), m, 0, 0, 0, hd);
        cyl(K, H * 0.07, H * 0.07, [0, 0, 0], [0, H * 0.05, H * 0.6], d, hd); if (op.twin) cyl(K, H * 0.07, H * 0.07, [H * 0.15, 0, 0], [H * 0.15, H * 0.05, H * 0.6], d, hd); noSh(add(new T.SphereGeometry(H * 0.06, 8, 6), glowM(op.eye || 0xff4040, 1), 0, H * 0.12, H * 0.3, hd));
        if (op.balloon) { add(new T.SphereGeometry(H * 0.5, 14, 10), S(op.balloon, { flatShading: false }), 0, H * 1.6, 0, b).scale.y = 1.2; [-1, 1].forEach(sx => cyl(K, H * 0.01, H * 0.01, [sx * H * 0.3, H * 0.6, 0], [sx * H * 0.3, H * 1.2, 0], d, b)); hov(b, H * 0.4, H * 0.1); }
        anims.push(t => { hd.rotation.y = Math.sin(t * 0.8 + ph) * 0.8; }); return { top: op.balloon ? H * 2.6 : H * 0.9 }; }
      case 'bit': { const q = grp(K, 0, H * 0.9, 0, b), m = S(c, { metalness: 0.7, roughness: 0.3 }); add(new T.OctahedronGeometry(H * 0.2, 0), m, 0, 0, 0, q).scale.set(1, 0.6, 1.6); ring(K, H * 0.26, H * 0.025, glowM(op.eye || 0x6ad0ff, 0.85), 0, 0, 0, q);
        noSh(add(new T.SphereGeometry(H * 0.05, 8, 6), glowM(op.eye || 0x6ad0ff, 1), 0, 0, H * 0.3, q)); if (op.ground) { q.position.y = H * 0.4; add(new T.CylinderGeometry(H * 0.08, H * 0.25, H * 0.3, 8), m, 0, H * 0.15, 0, b); } else hov(q, H * 0.9, H * 0.08, 3); spin(q, op.ground ? 0.4 : 1.2); return { top: H * 1.2 }; }
      case 'portal': { const q = grp(K, 0, H * 1.1, 0, b), rg = ring(K, H * 0.8, H * 0.08, lit(c, 1), 0, 0, 0, q, 0); const dk = noSh(add(new T.CircleGeometry(H * 0.78, 32), new T.MeshBasicMaterial({ color: 0x0a0414, side: T.DoubleSide }), 0, 0, 0, q));
        const sw = noSh(add(new T.RingGeometry(H * 0.15, H * 0.7, 24, 1, 0, Math.PI * 1.4), glowM(c, 0.45), 0, 0, 0.05, q)); sw.material.side = T.DoubleSide; void dk; void rg;
        if (op.gate) { const m = S(0x3a3040, { roughness: 0.8 }); [-1, 1].forEach(sx => add(new T.BoxGeometry(H * 0.25, H * 2.2, H * 0.3), m, sx * H * 0.95, H * 1.1, 0, b)); add(new T.BoxGeometry(H * 2.3, H * 0.3, H * 0.35), m, 0, H * 2.2, 0, b); }
        anims.push(t => { sw.rotation.z = -t * 2; }); return { top: H * 2.2 }; }
      case 'eye': { const q = grp(K, 0, H * 0.9, 0, b); add(new T.SphereGeometry(H * 0.4, 18, 14), S(0xf0ece0, { flatShading: false, roughness: 0.3 }), 0, 0, 0, q); const ir = noSh(add(new T.SphereGeometry(H * 0.2, 14, 10), lit(c, 0.8), 0, 0, H * 0.33, q)); ir.scale.z = 0.4; noSh(add(new T.SphereGeometry(H * 0.09, 10, 8), eyeM(0x050505), 0, 0, H * 0.4, q)).scale.z = 0.4;
        for (let i = 0; i < 6; i++) { const v = add(new T.CylinderGeometry(H * 0.012, H * 0.012, H * 0.3, 4), eyeM(0xc02020), Math.cos(i) * H * 0.33, Math.sin(i * 1.7) * H * 0.2, -H * 0.15, q); v.rotation.set(i, i * 2, 0); }
        anims.push(t => { q.rotation.y = Math.sin(t * 0.7 + ph) * 0.6; q.rotation.x = Math.sin(t * 0.5 + ph) * 0.2; }); hov(q, H * 0.9, H * 0.08); return { top: H * 1.4 }; }
      case 'plant': { const st = S(0x4a7a3a), bl = S(c, { flatShading: false, roughness: 0.5 }); cyl(K, H * 0.05, H * 0.07, [0, 0, 0], [0, H * 0.6, 0], st, b); const bu = add(new T.SphereGeometry(H * 0.28, 14, 10), bl, 0, H * 0.75, 0, b); bu.scale.y = op.bud ? 1.5 : 1;
        if (op.bud) for (let i = 0; i < 4; i++) { const pe = add(new T.SphereGeometry(H * 0.16, 8, 6), bl, Math.cos(i * 1.57) * H * 0.15, H * 0.95, Math.sin(i * 1.57) * H * 0.15, b); pe.scale.set(0.6, 1.4, 0.4); pe.rotation.y = -i * 1.57; }
        for (let i = 0; i < 4; i++) { const lf = add(new T.SphereGeometry(H * 0.2, 8, 6), st, Math.cos(i * 1.57 + 0.7) * H * 0.25, H * 0.06, Math.sin(i * 1.57 + 0.7) * H * 0.25, b); lf.scale.set(1, 0.15, 0.45); lf.rotation.y = -(i * 1.57 + 0.7); }
        if (op.spore) { const sp = [0, 1, 2, 3, 4].map(i => noSh(add(new T.SphereGeometry(H * 0.03, 6, 4), glowM(op.spore, 0.8), 0, H, 0, b))); anims.push(t => sp.forEach((x, i) => { const u = ((t * 0.4 + i * 0.2) % 1); x.position.set(Math.cos(i * 1.3) * u * H * 0.5, H * (0.9 + u * 0.8), Math.sin(i * 1.3) * u * H * 0.5); x.material.opacity = 0.8 * (1 - u); })); }
        anims.push(t => { bu.scale.x = bu.scale.z = 1 + 0.06 * Math.sin(t * 2.5 + ph); }); return { top: H * 1.2 }; }
      case 'page': { const q = grp(K, 0, H * 0.9, 0, b), pg = add(new T.BoxGeometry(H * 0.55, H * 0.75, H * 0.02), S(0xe8dcc0, { side: T.DoubleSide }), 0, 0, 0, q); void pg; for (let i = 0; i < 4; i++) noSh(add(new T.BoxGeometry(H * 0.4, H * 0.02, H * 0.01), glowM(c, 0.9), 0, H * (0.2 - i * 0.12), H * 0.015, q));
        noSh(add(new T.RingGeometry(H * 0.12, H * 0.16, 16), glowM(c, 0.9), 0, -H * 0.05, H * 0.02, q)); anims.push(t => { q.rotation.y = Math.sin(t * 1.3 + ph) * 0.9; q.rotation.z = Math.sin(t * 2 + ph) * 0.15; }); hov(q, H * 0.9, H * 0.1); return { top: H * 1.3 }; }
      case 'doll': return doll(K, k * 0.6, { c, eye: op.eye || 0xff6a6a, pad: 1.3 });
      case 'blade': { const m = S(c, { metalness: 0.8, roughness: 0.2 }), hh = H * (op.h || 2.4); const bl = add(new T.BoxGeometry(H * (op.spear ? 0.08 : 0.3), hh, H * 0.06), m, 0, hh / 2, 0, b); if (!op.spear) { const tip = add(new T.ConeGeometry(H * 0.21, H * 0.3, 4), m, 0, -0.01, 0, b); tip.rotation.x = Math.PI; tip.scale.z = 0.3; }
        else { add(new T.ConeGeometry(H * 0.15, H * 0.6, 4), m, 0, hh + H * 0.3, 0, b); bl.material = S(0x5a4a3a); }
        add(new T.BoxGeometry(H * (op.spear ? 0.3 : 0.8), H * 0.08, H * 0.12), S(0xd8b048, { metalness: 0.7 }), 0, op.spear ? hh * 0.85 : hh, 0, b); if (!op.spear) add(new T.CylinderGeometry(H * 0.05, H * 0.05, H * 0.45, 6), S(0x3a2a20), 0, hh + H * 0.25, 0, b);
        b.rotation.z = 0.08; noSh(disc(H * 0.5, op.glow || c, 0.25)); return { top: hh + H * 0.6 }; }
      case 'rubble': { const m = S(c, { roughness: 0.95 }); for (let i = 0; i < 9; i++) { const q = add(i % 3 ? new T.DodecahedronGeometry(H * (0.14 + (i % 4) * 0.05), 0) : new T.BoxGeometry(H * 0.4, H * 0.15, H * 0.25), i % 4 ? m : S(new T.Color(c).offsetHSL(0, 0, -0.1).getHex()), Math.cos(i * 2.3) * H * 0.35 * (i % 3 ? 1 : 0.5), H * (0.12 + (i > 5 ? 0.25 : 0)), Math.sin(i * 2.3) * H * 0.35, b); q.rotation.set(i, i * 1.7, i * 0.6); } return { top: H * 0.7 }; }
      case 'barrel': { const big = op.tank, m = S(c, { metalness: big ? 0.6 : 0.1, roughness: big ? 0.35 : 0.8 }), R = H * (big ? 0.38 : 0.25), hh = H * (big ? 1.1 : 0.6); add(new T.CylinderGeometry(R, R, hh, 14), m, 0, hh / 2, 0, b);
        [0.15, 0.85].forEach(f => ring(K, R * 1.01, R * 0.05, S(0x3a3a3a, { metalness: 0.7 }), 0, hh * f, 0, b)); if (big) { add(new T.SphereGeometry(R, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, hh, 0, b); const gl = noSh(add(new T.BoxGeometry(R * 0.4, hh * 0.6, R * 0.1), glowM(op.glow || 0x4ab0ff, 0.8), 0, hh * 0.5, R * 1.0, b)); anims.push(t => { gl.material.opacity = 0.5 + 0.3 * Math.sin(t * 3 + ph); }); }
        if (op.fuse) noSh(add(new T.SphereGeometry(R * 0.15, 6, 5), glowM(0xffa040, 1), 0, hh + R * 0.1, 0, b)); return { top: hh + R * (big ? 1 : 0.3) }; }
      case 'tree': { const tr = S(0x5a3a22, { roughness: 0.9 }), lf = S(c, { roughness: 0.8 }); cyl(K, H * 0.18, H * 0.12, [0, 0, 0], [0, H * 1.4, 0], tr, b); [[0.5, 0.55], [-0.45, 0.4]].forEach(([dx, y]) => cyl(K, H * 0.07, H * 0.04, [0, H * y + H * 0.5, 0], [dx * H, H * (y + 0.9), 0], tr, b));
        const fo = [[0, 1.7, 0, 0.7], [0.5, 1.45, 0.2, 0.5], [-0.5, 1.4, -0.1, 0.5], [0.1, 2.15, -0.1, 0.45]].map(([x, y, z, rr]) => add(new T.DodecahedronGeometry(H * rr, 1), lf, x * H, y * H, z * H, b));
        for (let i = 0; i < 4; i++) { const rt = cyl(K, H * 0.07, H * 0.02, [0, H * 0.1, 0], [Math.cos(i * 1.6) * H * 0.5, 0, Math.sin(i * 1.6) * H * 0.5], tr, b); void rt; }
        anims.push(t => fo.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.2 + i + ph) * 0.04; })); return { top: H * 2.6 }; }
      case 'paint': { const fr = S(0x8a6a2a, { metalness: 0.5, roughness: 0.4 }), w = H * 1.4, h = H * 1.0; add(new T.BoxGeometry(w + H * 0.12, h + H * 0.12, H * 0.08), fr, 0, H * 0.4 + h / 2, 0, b);
        add(new T.PlaneGeometry(w, h), lit(c, 0.35), 0, H * 0.4 + h / 2, H * 0.045, b); const sw = noSh(add(new T.RingGeometry(h * 0.15, h * 0.38, 20, 1, 0, Math.PI * 1.5), glowM(0xffffff, 0.35), 0, H * 0.4 + h / 2, H * 0.05, b)); sw.material.side = T.DoubleSide;
        [-1, 1].forEach(sx => cyl(K, H * 0.04, H * 0.04, [sx * w * 0.3, 0, -H * 0.3], [sx * w * 0.3, H * 0.6, 0], fr, b)); anims.push(t => { sw.rotation.z = -t * 0.8; }); return { top: H * 0.4 + h + H * 0.1 }; }
      case 'fan': { const R = H * 1.1, q = grp(K, 0, H * 0.2, 0, b), cl = add(new T.CircleGeometry(R, 24, Math.PI * 0.15, Math.PI * 0.7), S(c, { side: T.DoubleSide, flatShading: false }), 0, 0, 0, q); void cl;
        for (let i = 0; i <= 8; i++) { const a2 = Math.PI * (0.15 + 0.7 * i / 8); cyl(K, H * 0.02, H * 0.02, [0, 0, 0.02], [Math.cos(a2) * R, Math.sin(a2) * R, 0.02], S(0x3a2a1a), q); }
        noSh(add(new T.CircleGeometry(R * 0.3, 12, Math.PI * 0.15, Math.PI * 0.7), S(0xf0e0b0, { side: T.DoubleSide }), 0, R * 0.25, 0.03, q)); q.rotation.z = 0; anims.push(t => { q.rotation.y = Math.sin(t * 0.8 + ph) * 0.3; }); return { top: H * 0.2 + R }; }
      case 'wall': { const wd = H * (op.w || 2.4), m = op.glass ? new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.5, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false }) : S(c, { roughness: 0.85 }); const w = add(new T.BoxGeometry(wd, H * 1.4, H * (op.glass ? 0.04 : 0.15)), m, 0, H * 0.7, 0, b);
        if (!op.glass) for (let i = -2; i <= 2; i++) add(new T.BoxGeometry(H * 0.1, H * 1.6, H * 0.2), S(0x4a3420), i * wd / 4.5, H * 0.8, 0, b); else { if (op.glass) noSh(w); anims.push(t => { m.opacity = 0.25 + 0.12 * Math.sin(t * 2 + ph); }); } return { top: H * 1.6 }; }
      case 'hand': { const m = op.ghost ? K.ghostM(c) : S(c, { roughness: 0.7 }); cyl(K, H * 0.16, H * 0.2, [0, 0, 0], [0, H * 0.9, 0], m, b); const pa = add(new T.BoxGeometry(H * 0.45, H * 0.4, H * 0.15), m, 0, H * 1.05, 0, b); void pa;
        const fs = [-1.5, -0.5, 0.5, 1.5].map(i => cone(K, H * 0.05, [i * H * 0.1, H * 1.2, 0], [i * H * 0.14, H * 1.6, H * 0.12], m, b)); cone(K, H * 0.06, [H * 0.22, H * 1.0, 0], [H * 0.4, H * 1.25, H * 0.1], m, b); void fs;
        disc(H * 0.45, op.pool || 0x200a30, 0.6); anims.push(t => { b.rotation.y = Math.sin(t * 0.9 + ph) * 0.4; b.rotation.z = Math.sin(t * 1.3 + ph) * 0.08; }); return { top: H * 1.7 }; }
      case 'tendril': { const m = S(c, { roughness: 0.6, flatShading: false }), n = op.n || 1, sl = H * (op.h || 0.4), R0 = H * (op.R || 0.12), chains = [];
        for (let j = 0; j < n; j++) { let par = grp(K, (j - (n - 1) / 2) * H * 0.45, 0, 0, b); const segs = []; par.rotation.y = j * 2.1;
          for (let i = 0; i < 6; i++) { const r1 = R0 * (1 - i * 0.15), r2 = R0 * (1 - (i + 1) * 0.15); add(new T.CylinderGeometry(Math.max(r2, H * 0.015), r1, sl, 9), m, 0, sl / 2, 0, par); add(new T.SphereGeometry(r1, 9, 7), m, 0, 0, 0, par);
            if (op.suckers) noSh(add(new T.SphereGeometry(r1 * 0.35, 6, 4), S(0xf0c0b0), 0, sl * 0.5, r1 * 0.85, par)); const nx = grp(K, 0, sl, 0, par); segs.push(par); par = nx; }
          chains.push(segs); }
        anims.push(t => chains.forEach((sg, j) => sg.forEach((q, i) => { if (i) q.rotation.z = Math.sin(t * 1.8 + i * 0.6 + j * 1.3 + ph) * 0.22; q.rotation.x = Math.cos(t * 1.3 + i * 0.5 + j + ph) * (i ? 0.12 : 0.05); })));
        disc(H * 0.4, 0x101020, 0.5); return { top: sl * 5.5 }; }
      case 'chakram': { const q = grp(K, 0, H * 0.7, 0, b), m = S(c, { metalness: 0.8, roughness: 0.2 }); ring(K, H * 0.35, H * 0.05, m, 0, 0, 0, q); for (let i = 0; i < 6; i++) { const a2 = i * Math.PI / 3; const bl = add(new T.ConeGeometry(H * 0.08, H * 0.3, 4), m, Math.cos(a2) * H * 0.45, 0, Math.sin(a2) * H * 0.45, q); bl.rotation.set(0, -a2, -Math.PI / 2); bl.scale.z = 0.3; }
        ring(K, H * 0.5, H * 0.02, glowM(op.glow || c, 0.6), 0, 0, 0, q); q.rotation.x = Math.PI / 2; anims.push(t => { q.rotation.y = t * 8; }); hov(q, H * 0.7, H * 0.06, 3); return { top: H * 1.3 }; }
      case 'missile': { const q = grp(K, 0, H * 1.6, 0, b), m = S(c, { metalness: 0.6, roughness: 0.3 }); add(new T.CylinderGeometry(H * 0.25, H * 0.25, H * 1.4, 12), m, 0, 0, 0, q); const nz = add(new T.ConeGeometry(H * 0.25, H * 0.5, 12), S(0xc03020), 0, -H * 0.95, 0, q); nz.rotation.x = Math.PI;
        for (let i = 0; i < 4; i++) { const f = add(new T.BoxGeometry(H * 0.02, H * 0.35, H * 0.3), m, Math.cos(i * 1.57) * H * 0.3, H * 0.55, Math.sin(i * 1.57) * H * 0.3, q); f.rotation.y = -i * 1.57; }
        const ex = noSh(add(new T.ConeGeometry(H * 0.2, H * 0.8, 10, 1, true), glowM(op.glow || 0xd0e8ff, 0.55), 0, H * 1.1, 0, q)); disc(H * 0.6, 0xff4030, 0.3); anims.push(t => { ex.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 12)); }); hov(q, H * 1.6, H * 0.1); return { top: H * 2.6 }; }
      case 'rock': { const q = grp(K, 0, op.float ? H * 1.0 : H * 0.45, 0, b), r0 = add(new T.DodecahedronGeometry(H * 0.45, 0), S(c, { roughness: 0.95 }), 0, 0, 0, q); r0.scale.set(1, 0.85, 1.1);
        const vn = noSh(add(new T.DodecahedronGeometry(H * 0.46, 0), new T.MeshBasicMaterial({ color: op.glow || 0xff6a1a, wireframe: true, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false }), 0, 0, 0, q)); vn.scale.copy(r0.scale);
        anims.push(t => { vn.material.opacity = 0.35 + 0.35 * Math.abs(Math.sin(t * 2.5 + ph)); if (op.float) q.rotation.y = t * 0.5; }); if (op.float) hov(q, H * 1.0, H * 0.08); return { top: op.float ? H * 1.5 : H * 0.9 }; }
      case 'egg': { const m = S(c, { flatShading: false, roughness: 0.5 }), e = add(new T.SphereGeometry(H * 0.32, 18, 14), m, 0, H * 0.42, 0, b); e.scale.y = 1.35;
        if (op.spots) for (let i = 0; i < 9; i++) { const v = Math.acos(1 - 2 * (i + 0.5) / 9), u = i * 2.4, sp = noSh(add(new T.SphereGeometry(H * 0.06, 6, 5), S(op.spots), Math.sin(v) * Math.cos(u) * H * 0.31, H * 0.42 + Math.cos(v) * H * 0.42, Math.sin(v) * Math.sin(u) * H * 0.31, b)); sp.scale.set(1, 1, 0.3); sp.lookAt(0, H * 0.42, 0); }
        if (op.web) for (let i = 0; i < 5; i++) ring(K, H * 0.33, H * 0.008, S(0xe8e8d8), 0, H * 0.42, 0, b, i * 0.6);
        if (op.glow) disc(H * 0.45, op.glow, 0.3); anims.push(t => { e.rotation.z = 0.06 * Math.sin(t * (op.shake ? 9 : 2) + ph); }); return { top: H * 0.9 }; }
      case 'pool': { const R = H * (op.R || 0.9), d = disc(R, c, op.op || 0.45, 0.25); ring(K, R, H * 0.025, glowM(c, 0.85), 0, 0.35, 0, b);
        if (op.flame) { const fl = [0, 1, 2, 3, 4, 5].map(i => noSh(add(new T.ConeGeometry(H * 0.12, H * 0.6, 7), glowM(op.flame, 0.6), Math.cos(i) * R * 0.5, H * 0.3, Math.sin(i) * R * 0.5, b))); anims.push(t => fl.forEach((f, i) => f.scale.y = 0.6 + 0.6 * Math.abs(Math.sin(t * 6 + i)))); }
        if (op.rune) { const rn = ring(K, R * 0.7, H * 0.015, glowM(c, 0.9), 0, 0.4, 0, b); for (let i = 0; i < 6; i++) noSh(add(new T.BoxGeometry(H * 0.04, H * 0.01, R * 0.55), glowM(c, 0.8), 0, 0.42, 0, b)).rotation.y = i * Math.PI / 3; anims.push(t => { rn.rotation.z = t; }); }
        anims.push(t => { d.material.opacity = (op.op || 0.45) * (0.75 + 0.25 * Math.sin(t * 2.5 + ph)); }); return { top: H * 0.5, ls: 3.5 }; }
      case 'machine': { const m = S(c, { metalness: 0.6, roughness: 0.35 }), d = S(0x2e3036, { metalness: 0.6 }); add(new T.BoxGeometry(H * 0.9, H * 0.25, H * 0.9), d, 0, H * 0.12, 0, b); add(new T.BoxGeometry(H * 0.6, H * 0.9, H * 0.6), m, 0, H * 0.7, 0, b);
        [-1, 1].forEach(sx => cyl(K, H * 0.06, H * 0.06, [sx * H * 0.35, H * 0.2, H * 0.2], [sx * H * 0.35, H * 1.2, -H * 0.1], d, b)); const cr = add(new T.SphereGeometry(H * 0.2, 12, 9), lit(op.glow || 0x6ad0ff, 1), 0, H * 1.35, 0, b); ring(K, H * 0.32, H * 0.03, glowM(op.glow || 0x6ad0ff, 0.8), 0, H * 1.35, 0, b);
        anims.push(t => { cr.material.emissiveIntensity = 0.6 + 0.6 * Math.abs(Math.sin(t * 4 + ph)); }); return { top: H * 1.6 }; }
      case 'flag': { cyl(K, H * 0.04, H * 0.04, [0, 0, 0], [0, H * 2, 0], S(0x5a4a3a), b); const fl = add(new T.PlaneGeometry(H * 0.8, H * 0.55, 6, 1), S(c, { side: T.DoubleSide }), H * 0.42, H * 1.65, 0, b);
        noSh(add(new T.CircleGeometry(H * 0.12, 12), S(0xf0e0a0, { side: T.DoubleSide }), H * 0.42, H * 1.65, 0.02, b)); anims.push(t => { fl.rotation.y = Math.sin(t * 2.5 + ph) * 0.25; }); disc(H * 0.5, c, 0.2); return { top: H * 2.1 }; }
      case 'geyser': { const cl = noSh(add(new T.CylinderGeometry(H * 0.2, H * 0.35, H * 1.8, 14, 1, true), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.3, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }), 0, H * 0.9, 0, b));
        const sp = [0, 1, 2, 3, 4, 5].map(i => noSh(add(new T.SphereGeometry(H * 0.07, 6, 5), glowM(0xeaf6ff, 0.8), 0, H * 1.8, 0, b))); disc(H * 0.5, c, 0.35); add(new T.TorusGeometry(H * 0.4, H * 0.08, 6, 14), S(0x6a6058), 0, 0.2, 0, b).rotation.x = Math.PI / 2;
        anims.push(t => { cl.scale.y = 0.85 + 0.15 * Math.sin(t * 6 + ph); sp.forEach((x, i) => { const u = (t * 0.9 + i / 6) % 1; x.position.set(Math.cos(i) * u * H * 0.5, H * (1.8 + u * 0.3 - u * u * 0.8), Math.sin(i) * u * H * 0.5); }); }); return { top: H * 2 }; }
      case 'hourglass': { const q = grp(K, 0, H * 0.9, 0, b), gm = new T.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.35, roughness: 0.05 }), fr = S(0xb08a3a, { metalness: 0.7 });
        [1, -1].forEach(sy => { const cn = add(new T.ConeGeometry(H * 0.3, H * 0.5, 14, 1, true), gm, 0, sy * H * 0.25, 0, q); cn.rotation.x = sy > 0 ? Math.PI : 0; add(new T.CylinderGeometry(H * 0.36, H * 0.36, H * 0.06, 14), fr, 0, sy * H * 0.52, 0, q); });
        for (let i = 0; i < 3; i++) cyl(K, H * 0.025, H * 0.025, [Math.cos(i * 2.1) * H * 0.33, -H * 0.5, Math.sin(i * 2.1) * H * 0.33], [Math.cos(i * 2.1) * H * 0.33, H * 0.5, Math.sin(i * 2.1) * H * 0.33], fr, q);
        const sd = add(new T.ConeGeometry(H * 0.22, H * 0.25, 14), lit(c, 0.6), 0, -H * 0.38, 0, q); void sd; anims.push(t => { q.rotation.y = t * 0.5; }); hov(q, H * 0.9, H * 0.06); return { top: H * 1.5 }; }
      case 'claw': { const m = S(c, { metalness: 0.7, roughness: 0.3 }), q = grp(K, 0, H * 2, 0, b); cyl(K, H * 0.05, H * 0.05, [0, H * 1.5, 0], [0, 0, 0], S(0x3a3a3a), q); add(new T.CylinderGeometry(H * 0.3, H * 0.3, H * 0.25, 10), m, 0, 0, 0, q);
        const fs = [0, 1, 2].map(i => { const f = grp(K, Math.cos(i * 2.1) * H * 0.25, -H * 0.1, Math.sin(i * 2.1) * H * 0.25, q); cyl(K, H * 0.05, H * 0.04, [0, 0, 0], [Math.cos(i * 2.1) * H * 0.2, -H * 0.6, Math.sin(i * 2.1) * H * 0.2], m, f); return f; });
        anims.push(t => { const o2 = 0.3 + 0.3 * Math.sin(t * 1.5 + ph); fs.forEach((f, i) => { f.rotation.set(Math.sin(i * 2.1) * o2, 0, -Math.cos(i * 2.1) * o2); }); q.position.y = H * 2 + Math.sin(t * 0.8 + ph) * H * 0.2; }); disc(H * 0.5, 0xff4030, 0.25); return { top: H * 3.5 }; }
      case 'mortar': { const m = S(c, { metalness: 0.6, roughness: 0.35 }); add(new T.CylinderGeometry(H * 0.5, H * 0.6, H * 0.3, 10), S(0x3a3a3a), 0, H * 0.15, 0, b); cyl(K, H * 0.25, H * 0.2, [0, H * 0.3, 0], [0, H * 1.3, H * 0.5], m, b); ring(K, H * 0.22, H * 0.05, m, 0, H * 1.2, H * 0.45, b, 1.15); return { top: H * 1.4 }; }
      case 'gem': { const q = grp(K, 0, H * 0.6, 0, b), m = glass(c, 0.9), g0 = add(new T.IcosahedronGeometry(H * 0.25, 0), m, 0, 0, 0, q); g0.scale.y = 1.3; noSh(add(new T.SphereGeometry(H * 0.36, 12, 9), glowM(c, 0.18), 0, 0, 0, q)); spin(q, 1.2); hov(q, H * 0.6, H * 0.08); return { top: H * 1 }; }
      case 'balloon': { const R = H * 0.32, m = S(c, { flatShading: false, roughness: 0.4 }); add(new T.SphereGeometry(R, 16, 12), m, 0, H * 1.0, 0, b).scale.y = 1.15; add(new T.ConeGeometry(R * 0.2, R * 0.3, 8), m, 0, H * 1.0 - R * 1.2, 0, b).rotation.x = Math.PI;
        [-1, 1].forEach(sx => noSh(add(new T.SphereGeometry(R * 0.12, 8, 6), eyeM(0x101010), sx * R * 0.35, H * 1.05, R * 0.95, b))); hov(b, 0, H * 0.1, 1.5); return { top: H * 1.4 }; }
      case 'cage': { const m = S(c, { metalness: 0.7, roughness: 0.3 }); for (let i = 0; i < 8; i++) { const a2 = i * Math.PI / 4; cyl(K, H * 0.03, H * 0.03, [Math.cos(a2) * H * 0.45, 0, Math.sin(a2) * H * 0.45], [Math.cos(a2) * H * 0.45, H * 1.2, Math.sin(a2) * H * 0.45], m, b); }
        [0.05, 1.2].forEach(y => ring(K, H * 0.45, H * 0.04, m, 0, H * y, 0, b)); if (op.glow) disc(H * 0.45, op.glow, 0.35); return { top: H * 1.3 }; }
    }
    return 0;
  }
  // [이름 정규식, 모양, 색, 크기(플레이어 키 배수), 옵션]
  const OBJ = [
    // ── 구슬 · 혼 · 에테르
    [/^(진홍빛 구슬|아라미타마 탄환|임계 중력|홍염)$/, 'orb', 0xff3a3a, 0.9],
    [/^(칠흑빛 구슬|검은 가래침|마력 압축체|중력구슬|한의 음색|부정한 혼)$/, 'orb', 0x8a4aff, 0.9, { dark: 1 }],
    [/^(성화|옥월광|순수한 혼|환상의 빛구슬)$/, 'orb', 0xfff4d0, 0.8, { ring: 1 }],
    [/^(무도의 기백|이름 없는 정신|압축차원|번갯불|전류)$/, 'orb', 0xb06aff, 0.8, { ring: 1 }],
    [/^(폭군의 눈동자|땅의 에테르|아라미타마|물 구슬|소금물 구슬|액화 핵)$/, 'orb', 0x4ab0ff, 0.8],
    [/^(대지의 에테르)$/, 'orb', 0x9a5aff, 0.8],
    [/^(타오르는 별|화염 작렬|화염의 영혼|텐구불|용의 화염|불꽃의 시)$/, 'orb', 0xff7a1a, 0.8, { flame: 1 }],
    [/^(보이드의 불)$/, 'orb', 0x6a2aff, 0.9, { flame: 1, dark: 1 }],
    [/^(방전의 영혼)$/, 'orb', 0xffe04a, 0.8, { ring: 1 }],
    [/^(빙결의 영혼)$/, 'orb', 0x9fe6ff, 0.9, { ring: 1 }],
    [/^(마과학 폭뢰)$/, 'orb', 0xffd040, 0.8, { ring: 1 }],
    [/^(사랑의 음색)$/, 'orb', 0xff6aa8, 0.7],
    [/^(불협화음)$/, 'orb', 0xc06aff, 0.7, { ring: 1 }],
    [/^(모래공)$/, 'orb', 0xd8b070, 1.2],
    [/^(물덩어리|암흑의 빗물)$/, 'slime', 0x3a7ad8, 0.9],
    [/^(풍단)$/, 'orb', 0x7aff9a, 1.6, { ring: 1 }],
    [/^(뇌절)$/, 'orb', 0xc08aff, 1.6, { ring: 1 }],
    // ── 결정 · 보석
    [/^(허무의 결정)$/, 'crystal', 0x7a6aa8, 1],
    [/^(결정석|편속성 크리스탈)$/, 'crystal', 0xd87aff, 1.6, { ground: 1, cluster: 1 }],
    [/^(빛바랜 크리스탈)$/, 'crystal', 0xe8eef4, 1.8, { ground: 1, cluster: 1 }],
    [/^(성석 덩어리)$/, 'crystal', 0x6ad0ff, 2.4, { ground: 1, cluster: 1 }],
    [/^(보이드의 결정)$/, 'crystal', 0x4a2a7a, 1.4],
    [/^(얼음 감옥)$/, 'crystal', 0xbfe6ff, 2.4, { ground: 1, cluster: 1 }],
    [/^(플라스마 구체)$/, 'orb', 0x7ad0ff, 1.8, { ring: 1 }],
    [/^(마수정)$/, 'gem', 0xb06aff, 0.8],
    [/^(큰 마수정)$/, 'gem', 0xb06aff, 1.6],
    [/^(바람의 보주)$/, 'gem', 0x6aff9a, 0.9],
    // ── 폭탄
    [/^(고통의 봄|굴삭용 폭탄)$/, 'bomb', 0x5a5a62, 1],
    [/^(용암 봄|알라그 네이팜)$/, 'bomb', 0xd04a1a, 1, { fire: 0xff6a1a }],
    [/^(치유의 봄)$/, 'bomb', 0x4a8ad8, 1, { fire: 0x8ad0ff }],
    [/^(서리 봄)$/, 'bomb', 0x9fd8f0, 0.9, { fire: 0xd8f6ff }],
    [/^(알라그 봄|대형 폭탄)$/, 'bomb', 0xe0702a, 2.4],
    [/^(알라그 벌룬)$/, 'balloon', 0xd04a3a, 0.7],
    [/^(사면 폭탄 \(테트라밤\)|사면 폭탄|특수 폭탄)$/, 'bomb', 0x6a6a7a, 0.9, { spiky: 1 }],
    [/^(리어가드 폭뢰)$/, 'bomb', 0xe08a2a, 0.7],
    [/^(바위폭탄)$/, 'rock', 0x7a5a3a, 1.2],
    [/^(시한 봄)$/, 'bomb', 0x4a4a52, 2.4, { fire: 0xff4a3a }],
    [/^(차원 폭탄)$/, 'bomb', 0x3a3a52, 1.5, { spiky: 1, fire: 0xff4a8a }],
    [/^(자폭 코자)$/, 'bomb', 0xa07a4a, 0.7],
    [/^(화약통)$/, 'barrel', 0x8a5a2a, 1, { fuse: 1 }],
    // ── 슬라임 · 액체
    [/^(산의 유미즙)$/, 'slime', 0x7ae08a, 1.5],
    [/^(산의 피)$/, 'slime', 0xd03a3a, 0.7],
    [/^(산의 진물)$/, 'slime', 0x3a7ad8, 0.7],
    [/^(오염된 젤)$/, 'slime', 0x8a3ad0, 1],
    [/^(점액 방울)$/, 'slime', 0xd8f0c0, 0.9],
    [/^(화농)$/, 'slime', 0xc8d06a, 1.4],
    [/^(분노한 액체)$/, 'whirl', 0x4ab0ff, 2],
    [/^(액체 핵)$/, 'orb', 0x4ab0ff, 2, { ring: 1 }],
    // ── 회오리 · 바람
    [/^(진공 칼날|신역의 선풍|선풍|선풍 정령|진공파)$/, 'whirl', 0x7aff9a, 1.2],
    [/^(질풍)$/, 'whirl', 0xf0e8d0, 1.5],
    // ── 구름 · 연기
    [/^(고래 기름)$/, 'cloud', 0x3a342a, 1.4],
    [/^(독소 비늘가루)$/, 'cloud', 0x9a5ad0, 1.4],
    [/^(밤의 연기)$/, 'cloud', 0x4a2a6a, 1.4],
    [/^(암운)$/, 'cloud', 0x2a2a34, 1, { bolt: 0xc08aff }],
    [/^(대암운)$/, 'cloud', 0x2a2a34, 2, { bolt: 0xc08aff }],
    [/^(파동운)$/, 'cloud', 0x5a6a8a, 1.4, { bolt: 0x9ad0ff }],
    [/^(오염물질)$/, 'orb', 0x5a3a7a, 0.9, { dark: 1 }],
    // ── 기둥 · 탑 · 석상
    [/^(고대의 조각상)$/, 'pillar', 0x4a4a52, 1.5, { h: 2.2, head: 1 }],
    [/^(석탑)$/, 'pillar', 0x8a8478, 1.6, { h: 2.2 }],
    [/^(백마법 석탑)$/, 'pillar', 0xf0ece0, 1.2, { h: 2, glow: 0xfff4c0 }],
    [/^(달라가브의 잔해)$/, 'pillar', 0x5a4a5a, 3, { h: 3, glow: 0xff6a3a }],
    [/^(통제의 탑)$/, 'pillar', 0x9a9488, 2, { h: 2.2, glow: 0x6ad0ff }],
    [/^(지배의 탑)$/, 'pillar', 0x9a9488, 3, { h: 2.4, glow: 0xffd060 }],
    [/^(복종의 탑)$/, 'pillar', 0x9a9488, 1.6, { h: 2, glow: 0xff6a6a }],
    [/^(부정한 탑)$/, 'pillar', 0x8a3a4a, 1.4, { h: 1.6, round: 1, glow: 0xff4a6a }],
    [/^(에테르 변환기)$/, 'pillar', 0x6a6a7a, 1.6, { h: 2, round: 1, glow: 0xb06aff }],
    [/^(블리자가 기둥)$/, 'crystal', 0x9fe6ff, 2, { ground: 1, cluster: 1 }],
    [/^(거미줄 매듭)$/, 'pillar', 0xe8e8d8, 1.2, { h: 1.8, thin: 1, round: 1 }],
    // ── 밟는 탑 (장판형 기둥)
    [/^(신념|참회의 방|파동 방사)$/, 'tower', 0xb08aff, 1],
    [/^(자비의 기둥 \/ 탑|자비의 기둥)$/, 'tower', 0xff4a4a, 1],
    [/^(응징의 빛줄기)$/, 'tower', 0x9a4aff, 1],
    [/^(정화의 빛)$/, 'tower', 0xfff4c0, 1],
    [/^(번개 기둥)$/, 'tower', 0xc08aff, 1],
    [/^(북염)$/, 'tower', 0xff6a1a, 1],
    // ── 바닥 장판형 물체
    [/^(알라그 구속장치)$/, 'pool', 0x4ab0ff, 1.2, { rune: 1 }],
    [/^(압력 필드)$/, 'pool', 0xb06aff, 1.6, { rune: 1 }],
    [/^(영검의 불꽃)$/, 'pool', 0xff6a1a, 1.4, { flame: 0xffa040 }],
    [/^(청린 연료)$/, 'pool', 0x2a6ad8, 1.2, { op: 0.6 }],
    [/^(아인 소프)$/, 'pool', 0x6aff8a, 1.6, { op: 0.35 }],
    [/^(알라그 중력)$/, 'pool', 0x1a0a2a, 1.2, { op: 0.75 }],
    [/^(낙하지점)$/, 'pool', 0x3a1a0a, 2, { op: 0.55 }],
    [/^(입체마법진)$/, 'orb', 0x9a6aff, 1.8, { ring: 1 }],
    [/^(모조 성역)$/, 'cage', 0xffd060, 1.2, { glow: 0xfff0a0 }],
    [/^(구속 장치|쇠사슬)$/, 'cage', 0x6a6a72, 0.9],
    [/^(현무 결계)$/, 'pool', 0x4ad0a0, 2, { rune: 1 }],
    // ── 문 · 차원 틈
    [/^(차원의 틈새|보이드의 틈)$/, 'portal', 0xb06aff, 1.2],
    [/^(이계의 문|금단의 문)$/, 'portal', 0x8a4aff, 1.4, { gate: 1 }],
    [/^(소환의 문)$/, 'portal', 0x4a2a6a, 1.4, { gate: 1 }],
    // ── 기계 · 포탑 · 비트
    [/^(마도 포탑 I|마도 포탑 II)$/, 'turret', 0x8a8a96, 1, { twin: 0 }],
    [/^(기구 포탑)$/, 'turret', 0x8a6a4a, 1, { balloon: 0xd8c080 }],
    [/^(고대 기공병기)$/, 'turret', 0xa08a5a, 1.4, { twin: 1 }],
    [/^(XLIII식 박격포)$/, 'mortar', 0x6a6a72, 1.4],
    [/^(증기 비트|프로토 비트|실험형 비트)$/, 'bit', 0x9a9aa8, 0.6],
    [/^(리어가드 비트|헥사롤러 비트)$/, 'bit', 0x8a8a96, 0.9, { eye: 0xff4a3a }],
    [/^(경보)$/, 'bit', 0x6a6a72, 0.5, { eye: 0xb06aff, ground: 1 }],
    [/^(연금술 엔진)$/, 'machine', 0x6a4a8a, 1.4, { glow: 0xb06aff }],
    [/^(에테르 집적기)$/, 'machine', 0x6a6a7a, 1.4, { glow: 0x6ad0ff }],
    [/^(마도 필드 변압기)$/, 'machine', 0x7a7a6a, 1.6, { glow: 0x6ad0ff }],
    [/^(마도 강화 포드)$/, 'machine', 0x8a8a96, 2.2, { glow: 0xff6a3a }],
    [/^(신형 폭파장치)$/, 'machine', 0x7a5a3a, 1.2, { glow: 0xff4a3a }],
    [/^(무인 채굴기)$/, 'machine', 0xc09a3a, 1.2, { glow: 0xffd060 }],
    [/^(청린수 탱크)$/, 'barrel', 0x6a7a8a, 1.4, { tank: 1 }],
    [/^(대용량 청린수 탱크)$/, 'barrel', 0x6a7a8a, 2.2, { tank: 1 }],
    [/^(마도 죽음손아귀)$/, 'claw', 0x8a8a96, 1.2],
    [/^(증기 미사일)$/, 'missile', 0x8a8a96, 2.4],
    [/^(미사일|노동 미사일)$/, 'missile', 0x8a8a96, 0.8],
    [/^(에테르 차크람)$/, 'chakram', 0x9ad0ff, 1, { glow: 0x6ad0ff }],
    [/^(마도 차크람|암석 절단날)$/, 'chakram', 0x8a8a96, 1.4, { glow: 0xff8a3a }],
    [/^(노동 톱니바퀴)$/, 'chakram', 0xb08a4a, 2],
    // ── 바위 · 잔해 · 메테오
    [/^(잔해더미|고물)$/, 'rubble', 0x7a6a5a, 1.8],
    [/^(메테오|달조각|별의 파편|퀘이사)$/, 'rock', 0x5a4a40, 1.8, { float: 1 }],
    [/^(압축된 덩어리)$/, 'rock', 0x3a2a4a, 1, { glow: 0xb06aff }],
    [/^(압축세계의 잔향|압축세계의 흔적|압축세계의 파문)$/, 'rock', 0x3a2a4a, 1.1, { float: 1, glow: 0xb06aff }],
    // ── 알 · 고치
    [/^(즈의 알|소르 카이 안즈 알|소르 카이 알)$/, 'egg', 0xe8dcc0, 1.2, { spots: 0x8a6a4a, shake: 1 }],
    [/^(코츄 고치)$/, 'egg', 0x8ac06a, 1.1, { web: 1 }],
    [/^(빛의 고치)$/, 'egg', 0xfff4d0, 1.8, { glow: 0xfff4c0 }],
    [/^(커다란 빛의 고치)$/, 'egg', 0xfff4d0, 2.8, { glow: 0xfff4c0 }],
    // ── 식물
    [/^(포자 주머니)$/, 'plant', 0xb0a06a, 1, { spore: 0xd8e08a }],
    [/^(작은 포자 주머니)$/, 'plant', 0xb0a06a, 0.6, { spore: 0xd8e08a }],
    [/^(장미 봉오리)$/, 'plant', 0xd03a5a, 0.7, { bud: 1 }],
    [/^(장미 열매)$/, 'plant', 0xe05a3a, 0.8],
    [/^(몰볼 열매)$/, 'plant', 0x6aa04a, 0.6, { spore: 0xa0d06a }],
    [/^(커다란 몰볼 열매)$/, 'plant', 0x6aa04a, 1, { spore: 0xa0d06a }],
    [/^(영목 덩굴)$/, 'tendril', 0x4a6a3a, 1, { n: 3, h: 0.35 }],
    // ── 촉수 · 머리카락 · 손
    [/^(크라켄의 촉수)$/, 'tendril', 0xa04a5a, 1.2, { suckers: 1 }],
    [/^(크라켄의 다리)$/, 'tendril', 0xa04a5a, 2.4, { suckers: 1, R: 0.18 }],
    [/^(아미키리 다리)$/, 'tendril', 0xc05a3a, 1.8, { R: 0.16 }],
    [/^(원한의 머리카락)$/, 'tendril', 0x1a1a22, 1],
    [/^(머리카락 포박)$/, 'tendril', 0x1a1a22, 1.2, { n: 3 }],
    [/^(그림자 손)$/, 'hand', 0x2a1a3a, 1.2, { ghost: 1 }],
    // ── 눈 · 머리
    [/^(부릅뜬 눈알)$/, 'eye', 0xd03a3a, 1.4],
    [/^(용머리|안개 머리)$/, 'orb', 0x9fe6ff, 1.6, { ring: 1 }],
    // ── 책 · 그림 · 인형
    [/^(128페이지|256페이지|고대의 책)$/, 'page', 0xb06aff, 1],
    [/^(불의 그림|불 그림)$/, 'paint', 0xd04a2a, 1.6],
    [/^(바람의 그림|바람 그림)$/, 'paint', 0x4ab06a, 1.6],
    [/^(물의 그림|물 그림|폭포 그림)$/, 'paint', 0x3a7ad8, 1.6],
    [/^(땅의 그림|땅 그림)$/, 'paint', 0x9a7a4a, 1.6],
    [/^(칼카)$/, 'doll', 0xc03a3a, 1.5],
    [/^(브리나)$/, 'doll', 0x3a6ad0, 1.5],
    [/^(누더기 키메라)$/, 'doll', 0x8a6a5a, 1],
    [/^(마과학물질 99번|마과학물질 66번|마과학물질 33번)$/, 'orb', 0x6aff9a, 1, { ring: 1 }],
    // ── 칼 · 창 · 기타
    [/^(찬드라하스)$/, 'blade', 0xc8d0d8, 1.6, { glow: 0x6ad0ff }],
    [/^(요도 아메노하바키리)$/, 'blade', 0x8a2a3a, 2, { glow: 0xff3a4a }],
    [/^(투창 궁니르|투척창)$/, 'blade', 0xd8d0b0, 1.6, { spear: 1, h: 2.6 }],
    [/^(춤추는 부채)$/, 'fan', 0xd04a5a, 1.6],
    [/^(방풍벽)$/, 'wall', 0x8a6a4a, 1.4],
    [/^(제1 마법 장벽)$/, 'wall', 0x6ad0ff, 2, { glass: 1, w: 3 }],
    [/^(카누바누 우상)$/, 'totem', 0x8a6a3a, 1.4, { wing: 1 }],
    [/^(몰라쟈쟈의 제기)$/, 'totem', 0x9a7a4a, 1, { n: 2 }],
    [/^(빛나는 비늘 전투단 깃발)$/, 'flag', 0x3a6ad0, 1.2],
    [/^(간헐천)$/, 'geyser', 0x6ab0e8, 1.2],
    [/^(죽음의 모래시계)$/, 'hourglass', 0xd8b070, 1.4],
    [/^(암운의 물병)$/, 'barrel', 0x3a2a4a, 1.2],
    [/^(사룡의 발톱)$/, 'blade', 0xb02a2a, 1.4, { glow: 0xff3a3a }],
    [/^(사룡의 이빨)$/, 'blade', 0x3a6ad0, 1.4, { spear: 1, h: 2.6, glow: 0x6ad0ff }],
    [/^니드호그의 눈/, 'eye', 0xd03a2a, 3],
    [/^(얼음불 문장)$/, 'tower', 0x9a6aff, 1],
    [/^(빛 구슬)$/, 'orb', 0xf0e080, 0.8, { ring: 1 }],
    [/^(투기탄)$/, 'orb', 0xff7a3a, 0.9, { flame: 1 }],
    [/^(마도 필드 발생기)$/, 'machine', 0x8a8a96, 1.4, { glow: 0x6ad0ff }],
    [/^(나무)$/, 'tree', 0x3a7a3a, 1.4],
    [/^(보이드 정령)$/, 'orb', 0x4a2a8a, 0.9, { flame: 1, dark: 1 }],
    [/^(그림자 죄수)$/, 'doll', 0x1a1a22, 1, { eye: 0xb06aff }],
    [/^(내 분신)$/, 'doll', 0xc8d4ff, 3, { eye: 0x7a9aff }],
    [/^(그림자 다하카)$/, 'doll', 0x4a2a7a, 2, { eye: 0xff4ad0 }],
    [/^(도미니온)$/, 'doll', 0xd8c8a0, 2],
    [/^(타락의 증거)$/, 'crystal', 0x6a3a8a, 2.4],
  ];
  window.JamMD.raid(function objs(K, n) {
    for (const e of OBJ) if (e[0].test(n)) { const o = objShape(K, e[1], e[2], e[3] || 1, e[4]); if (o) return Object.assign({ ls: 4 }, o); }
    return 0;
  });

  // ═════════ 칠흑 연합 레이드 요르하: 다크 아포칼립스 (복제된 공장 폐허 · 인형들의 군사 기지 · 희망의 포대: '탑')
  window.JamMD.raid(function yorha(K, n) {
    const { T, add, S, glowM, eyeM, lit, anims, ph, r } = K, k = r / 8;
    const met = (c, ro) => S(c, { metalness: 0.45, roughness: ro == null ? 0.5 : ro, flatShading: false }), RUST = 0x9a8468, RED = 0xff3a3a;
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const ball = (R, m, x, y, z, par) => add(new T.SphereGeometry(R * k, 18, 12), m, x * k, y * k, z * k, par);
    const V = (x, y, z) => [x * k, y * k, z * k];
    const eyes = (x, y, z, c, R, par) => [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry((R || 0.5) * k, 10, 8), eyeM(c), sx * x * k, y * k, z * k, par)));
    // 기계생명체: 통 몸 + 둥근 머리(두 눈) + 막대 팔다리
    const stubby = (o) => { const m = met(o.c || RUST), d = met(0x4a4440), legs = o.legs == null ? 2 : o.legs, y = legs ? 3 : 1;
      add(new T.CylinderGeometry(2.6 * k, 2.9 * k, 6 * k, 16), m, 0, (y + 3) * k, 0); ball(2.9, m, 0, y + 7.6, 0); eyes(1.1, y + 7.9, 2.5, o.eye || 0xffe070, 0.55);
      if (legs) [-1, 1].forEach(sx => { cyl(K, 0.5 * k, 0.45 * k, V(sx * 1.2, y, 0), V(sx * 1.3, 0.6, 0.2), d); box(1.5, 0.7, 2.2, d, sx * 1.3, 0.35, 0.5); });
      [-1, 1].forEach(sx => { cyl(K, 0.45 * k, 0.4 * k, V(sx * 2.7, y + 4.6, 0), V(sx * 4, y + 2.4, 1.4), d); ball(0.7, d, sx * 4, y + 2.2, 1.5); });
      if (o.bomb) { const b = ball(1.6, lit(0xff5030, 0.7), 0, y + 3, 2.4); anims.push(t => b.scale.setScalar(0.9 + 0.2 * Math.sin(t * 6 + ph))); }
      return { top: (y + 10.6) * k }; };
    // 날아다니는 요르하 기체: 뾰족한 몸통 + 큰 날개 넷 + 팔
    const flyer = (o) => { const w = met(o.c, 0.35), d = met(o.d || 0x2a2a30), h0 = o.h == null ? 5 : o.h, b = grp(K, 0, h0 * k, 0), q = o.q || 1;
      const f = add(new T.ConeGeometry(2 * k * q, 12 * k * q, 8), w, 0, 7 * k, 0, b); f.rotation.x = Math.PI; add(new T.SphereGeometry(2.1 * k * q, 14, 10), w, 0, 13 * k, 0, b); K.noSh(add(new T.SphereGeometry(0.9 * k, 10, 8), glowM(o.eye || 0xffb050, 0.95), 0, 12 * k, 1.9 * k, b));
      const ws = []; [-1, 1].forEach(sx => [0, 1].forEach(i => { const g = grp(K, sx * 1.6 * k, (12.4 - i * 2.6) * k, -0.6 * k, b), L = (12 - i * 3) * q; const p = add(new T.BoxGeometry(L * k, 0.5 * k, (2.6 - i * 0.5) * k), w, sx * L / 2 * k, 0, 0, g); void p; cone(K, 1.3 * k, [sx * L * k, 0, 0], [sx * (L + 3) * k, -0.6 * k, 0.8 * k], d, g); g.rotation.z = sx * (i ? -0.3 : 0.32); g.rotation.y = sx * -0.18; ws.push([g, sx, i]); }));
      if (o.sword) { const bl = K.noSh(add(new T.BoxGeometry(0.7 * k, 0.25 * k, 13 * k), glowM(o.sword, 0.85), 3.2 * k, 6.6 * k, 7 * k, b)); void bl; }
      if (o.ring) { const rg = ring(K, 13 * k, 0.35 * k, glowM(0xffe890, 0.55), 0, 9 * k, 0, b); anims.push(t => { rg.rotation.z = t * 0.3; }); }
      anims.push(t => { b.position.y = h0 * k + Math.sin(t * 1.4 + ph) * 0.6 * k; ws.forEach(([g, sx, i]) => { g.rotation.z = sx * ((i ? -0.3 : 0.32) + 0.05 * Math.sin(t * 2 + ph)); }); }); K.beast(); return { top: (o.top || 21) * k, ls: o.ls || 5 }; };
    // 안드로이드: 짧은 머리 · 눈가리개 · 치마(또는 반바지) · 대검
    const droid = (o) => { const kk = k * (o.s || 1.3), sk = S(o.sk || 0xf0dcd0, { flatShading: false }), cl = S(o.cl, { flatShading: false, side: T.DoubleSide }), hr = S(o.hr || 0xf4f4f6, { flatShading: false });
      const H = humanoid(K, { k: kk, m: o.leg != null ? S(o.leg, { flatShading: false }) : cl, sk, tr: cl, chest: cl, arm: cl, pad: 0.9 }), h = H.head;
      const sq = add(new T.CylinderGeometry(1.7 * kk, 3.2 * kk, 3 * kk, 16, 1, true), cl, 0, 7.6 * kk, 0); void sq;
      const hh = add(new T.SphereGeometry(1.62 * kk, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hr, h[0], h[1] + 0.2 * kk, h[2] - 0.25 * kk); void hh; [-1, 1].forEach(sx => { const c = add(new T.SphereGeometry(0.6 * kk, 8, 6), hr, sx * 1.35 * kk, h[1] - 0.6 * kk, h[2] + 0.1 * kk); c.scale.y = 2; });
      if (o.long) K.chain([[0, h[1], h[2] - 1.2 * kk], [0, h[1] - 4 * kk, h[2] - 2.4 * kk], [0, h[1] - 9 * kk, h[2] - 3 * kk]], 1.4 * kk, 0.5 * kk, hr);
      if (o.mask != null) add(new T.BoxGeometry(2.1 * kk, 0.6 * kk, 0.4 * kk), S(o.mask), h[0], h[1] + 0.15 * kk, h[2] + 1.3 * kk); else [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.24 * kk, 8, 6), eyeM(o.eye || RED), sx * 0.5 * kk, h[1] + 0.15 * kk, h[2] + 1.3 * kk)));
      if (o.sword) { const hn = H.hands[1]; cyl(K, 0.22 * kk, 0.22 * kk, [hn[0], hn[1] - 0.8 * kk, hn[2]], [hn[0], hn[1] + 1.6 * kk, hn[2]], S(0x2a2a30)); const b = add(new T.BoxGeometry(0.9 * kk, 11 * kk, 0.25 * kk), S(o.sword, { metalness: 0.7, roughness: 0.25 }), hn[0], hn[1] + 7 * kk, hn[2]); void b; }
      K.beast(); return { top: H.top, kk, H }; };

    // ── 복제된 공장 폐허
    if (/^다관절형/.test(n)) { const big = /사령기/.test(n), m = met(big ? 0xa8a090 : 0x8f969c), d = met(0x4a4a50); const seg = grp(K, 0, 0, 0), N = big ? 5 : 4;
      add(new T.CylinderGeometry(2.6 * k, 3.6 * k, 2.4 * k, 14), d, 0, 1.2 * k, 0, seg); for (let i = 0; i < N; i++) { const y = 3.6 + i * 3.1; add(new T.CylinderGeometry(2.3 * k, 2.3 * k, 2.3 * k, 14), m, 0, y * k, 0, seg); if (i < N - 1) [-1, 1].forEach(sx => { cyl(K, 0.42 * k, 0.38 * k, V(sx * 2.2, y + 0.3, 0), V(sx * 5.4, y + 1.6 - i * 0.5, 1.4), d, seg); box(1.5, 0.9, 2.4, m, sx * 5.8, y + 1.7 - i * 0.5, 2, seg); }); }
      const hy = 3.6 + N * 3.1; const hd = grp(K, 0, hy * k, 0, seg); add(new T.SphereGeometry(2.8 * k, 18, 12), m, 0, 0.6 * k, 0, hd); eyes(1.1, 0.8, 2.4, big ? RED : 0xffe070, 0.6, hd); if (big) cone(K, 0.6 * k, V(0, 3, 0), V(0, 5.6, 0), d, hd);
      anims.push(t => { seg.rotation.y = 0.12 * Math.sin(t * 0.9 + ph); hd.rotation.y = 0.3 * Math.sin(t * 0.7 + ph); }); K.beast(); return { top: (hy + 4.4 + (big ? 2 : 0)) * k, ls: 5 }; }
    if (/^소형 비행체$/.test(n)) { const m = met(RUST), b = grp(K, 0, 8 * k, 0); add(new T.SphereGeometry(3.2 * k, 16, 12), m, 0, 0, 0, b); eyes(1.2, 0.2, 2.8, 0xffe070, 0.6, b); const rt = grp(K, 0, 4 * k, 0, b); box(11, 0.3, 1, met(0x5a5a60), 0, 0, 0, rt); box(1, 0.3, 11, met(0x5a5a60), 0, 0, 0, rt); anims.push(t => { rt.rotation.y = t * 9; b.position.y = 8 * k + Math.sin(t * 2 + ph) * 0.6 * k; }); return { top: 14 * k }; }
    if (/^소형 (이족|단족)$/.test(n)) return stubby({ legs: /이족/.test(n) ? 2 : 0 });
    if (/^(소형|중형) 자폭$/.test(n)) return stubby({ c: 0xa86a50, eye: RED, bomb: 1 });
    if (/^홉스$/.test(n)) { const m = met(0xb8a078), d = met(0x5a5048), b = grp(K, 0, 0, 0); add(new T.CylinderGeometry(5.6 * k, 7 * k, 9 * k, 20), m, 0, 4.5 * k, 0, b); const hd = grp(K, 0, 13 * k, 0, b); add(new T.SphereGeometry(5.6 * k, 22, 14), m, 0, 0, 0, hd); eyes(2.2, 0.6, 4.9, RED, 1.05, hd); ring(K, 7.4 * k, 0.5 * k, d, 0, -0.6 * k, 0, hd); const ln = K.noSh(add(new T.CylinderGeometry(0.4 * k, 1.2 * k, 6 * k, 12), glowM(0xff5a5a, 0.35), 0, -2 * k, 6 * k, hd)); ln.rotation.x = Math.PI / 2;
      [-1, 1].forEach(sx => { cyl(K, 0.8 * k, 0.7 * k, V(sx * 6, 7, 0), V(sx * 10, 10, 2), d, b); box(3, 1.4, 4, m, sx * 11, 10.6, 3, b); }); anims.push(t => { hd.rotation.y = 0.35 * Math.sin(t * 0.7 + ph); }); K.beast(); return { top: 20 * k, ls: 5 }; }
    if (/^오른팔$/.test(n)) { const m = met(0xb0a090), d = met(0x5a5048), g = grp(K, 0, 9 * k, 0); add(new T.CylinderGeometry(2.2 * k, 2.2 * k, 2 * k, 14), d, 0, 0, 0, g); [0, 1, 2].forEach(i => { const a = i * Math.PI * 2 / 3; cyl(K, 0.8 * k, 0.5 * k, [0, 0, 0], [Math.sin(a) * 9 * k, -1 * k, -Math.cos(a) * 9 * k], m, g); cone(K, 0.9 * k, [Math.sin(a) * 9 * k, -1 * k, -Math.cos(a) * 9 * k], [Math.sin(a) * 10 * k, -7 * k, -Math.cos(a) * 10 * k], i ? S(0xd8dce4, { metalness: 0.8 }) : lit(0x60a0ff, 0.6), g); }); cyl(K, 1 * k, 1 * k, V(0, 9, 0), V(0, 24, 0), d); return { top: 16 * k }; }
    if (/^(화염|꺼진) 방사기$/.test(n)) { const d = met(0x5a5048); box(9, 6, 7, d, 0, 3, 0); [-1, 0, 1].forEach(i => cyl(K, 0.9 * k, 0.8 * k, V(i * 2.6, 5, 0), V(i * 2.6, 9, 0), met(0x8a7a60))); if (/화염/.test(n)) { const f = [-1, 0, 1].map(i => K.noSh(add(new T.ConeGeometry(1.4 * k, 7 * k, 10), glowM(i ? 0xff6a20 : 0xffc060, 0.85), i * 2.6 * k, 12 * k, 0))); flick(K, f, 11, 1, 0.18); return { top: 17 * k }; } return { top: 11 * k }; }
    if (/^화물 상자$/.test(n)) { box(12, 11, 12, S(0x9a6a40), 0, 5.5, 0); [-1, 1].forEach(sx => [-1, 1].forEach(sz => box(1, 11.4, 1, met(0x5a5048), sx * 5.8, 5.6, sz * 5.8))); return { top: 12 * k }; }
    if (/^대형 전차$/.test(n)) { const m = met(0x8a7a60), d = met(0x3a3630); [-1, 1].forEach(sx => { box(2.6, 4, 13, d, sx * 4.8, 2.2, 0); for (let i = 0; i < 4; i++) { const w = add(new T.CylinderGeometry(1.5 * k, 1.5 * k, 2.9 * k, 12), m, sx * 4.8 * k, 1.7 * k, (-4.6 + i * 3) * k); w.rotation.z = Math.PI / 2; } }); box(7.6, 4, 11, m, 0, 5, 0); add(new T.SphereGeometry(3.6 * k, 18, 12), m, 0, 9 * k, -0.6 * k); eyes(1.4, 9.6, 2.6, RED, 0.6); cyl(K, 0.9 * k, 0.8 * k, V(0, 8, 2), V(0, 8.4, 12), d); K.beast(); return { top: 14 * k, ls: 5 }; }
    if (/^엥겔스$/.test(n)) { const m = met(0xa89878), d = met(0x5a4e40), b = grp(K, 0, 0, 0); add(new T.CylinderGeometry(5.4 * k, 6.6 * k, 12 * k, 20), m, 0, 6 * k, 0, b); const hd = grp(K, 0, 13.4 * k, 1 * k, b); add(new T.SphereGeometry(5 * k, 22, 14), m, 0, 0, 0, hd); eyes(2, 0.6, 4.4, RED, 1, hd); const c = K.noSh(add(new T.SphereGeometry(1.8 * k, 14, 10), glowM(0xff6a6a, 0.7), 0, 7 * k, 6 * k, b)); void c;
      const arms = [-1, 1].map(sx => { const a = grp(K, sx * 5.6 * k, 11 * k, 0, b); cyl(K, 1.5 * k, 1.3 * k, [0, 0, 0], [sx * 5 * k, 3 * k, 1 * k], d, a); const w = add(new T.CylinderGeometry(3 * k, 3 * k, 5 * k, 14), m, sx * 7 * k, 3 * k, 2 * k, a); w.rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; cone(K, 0.6 * k, [(sx * 7 + Math.cos(q) * 2.8) * k, (3 + Math.sin(q) * 2.8) * k, 3.6 * k], [(sx * 7 + Math.cos(q) * 4.4) * k, (3 + Math.sin(q) * 4.4) * k, 3.6 * k], d, a); } return a; });
      anims.push(t => { hd.rotation.y = 0.2 * Math.sin(t * 0.6 + ph); arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.1 * Math.sin(t * 0.9 + ph + i); }); }); K.beast(); return { top: 19.5 * k, ls: 5 }; }
    if (/^마르크스( 왼쪽| 오른쪽)?$/.test(n)) { const m = met(0xa89878), d = met(0x5a4e40), g = grp(K, 0, 5.4 * k, 0), rl = grp(K, 0, 0, 0, g); const c = add(new T.CylinderGeometry(4 * k, 4 * k, 9 * k, 18), m, 0, 0, 0, rl); c.rotation.x = Math.PI / 2; [-3, 0, 3].forEach(z => { for (let i = 0; i < 9; i++) { const q = i / 9 * Math.PI * 2; cone(K, 0.8 * k, V(Math.cos(q) * 3.8, Math.sin(q) * 3.8, z), V(Math.cos(q) * 5.6, Math.sin(q) * 5.6, z), d, rl); } }); box(1.6, 5, 11, d, 0, 4, 0, g); anims.push(t => { rl.rotation.z = t * 5; }); return { top: 14 * k }; }
    if (/^대형 역관절$/.test(n)) { const m = met(0xa08c70), d = met(0x4a4238); add(new T.SphereGeometry(4.6 * k, 20, 14), m, 0, 13 * k, 0); eyes(1.8, 13.6, 4, RED, 0.9); [-1, 1].forEach(sx => { cyl(K, 1 * k, 0.8 * k, V(sx * 2.6, 10.4, 0), V(sx * 3.4, 6.4, -4), d); cyl(K, 0.8 * k, 0.7 * k, V(sx * 3.4, 6.4, -4), V(sx * 3.2, 1, 0.4), d); box(2.6, 1, 4.4, m, sx * 3.2, 0.5, 1); cyl(K, 0.9 * k, 0.8 * k, V(sx * 4.4, 13, 0), V(sx * 7.4, 10.6, 3), d); cyl(K, 1.2 * k, 1.2 * k, V(sx * 7.4, 10.6, 2.4), V(sx * 7.4, 10.4, 7), m); }); K.beast(); return { top: 19 * k, ls: 5 }; }
    if (/^(9S: 다각전차 종속|905P: 중장 육지전 유닛 장비|중장 육지전 유닛|순자|맹자)$/.test(n)) { const nn = /^9S/.test(n), ps = /905P|중장/.test(n), m = met(nn ? 0xb8ac94 : ps ? 0x3a3a42 : 0xc8bca0), d = met(nn ? 0x5a5044 : ps ? 0x6a6a74 : 0x6a5e4c), b = grp(K, 0, 0, 0);
      add(new T.SphereGeometry(4.6 * k, 20, 14), m, 0, 8.4 * k, 0, b).scale.set(1.15, 0.8, 1.15); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { cyl(K, 1.1 * k, 0.9 * k, V(sx * 3.4, 8.6, sz * 3), V(sx * 7.4, 11.4, sz * 6), m, b); cyl(K, 0.9 * k, 0.6 * k, V(sx * 7.4, 11.4, sz * 6), V(sx * 9, 0.6, sz * 7.4), d, b); });
      cyl(K, 0.8 * k, 0.8 * k, V(0, 7.6, 4), V(0, 7.6, 10), d, b); K.noSh(add(new T.SphereGeometry(1 * k, 12, 9), glowM(nn ? RED : 0xffb050, 0.95), 0, 9.6 * k, 4.6 * k, b));
      if (nn) { [-1, 1].forEach(sx => { const w = box(7, 0.4, 2.4, met(0x2a2a30), sx * 4.6, 16, -1, b); w.rotation.z = sx * 0.4; }); add(new T.CylinderGeometry(1.2 * k, 1.5 * k, 4.4 * k, 12), S(0x20202a), 0, 13.6 * k, 0.4 * k, b); add(new T.SphereGeometry(1.3 * k, 14, 10), S(0xf0f0f4, { flatShading: false }), 0, 16.8 * k, 0.4 * k, b); }
      else if (ps) { [-1, 1].forEach(sx => cyl(K, 1.1 * k, 1.1 * k, V(sx * 3.6, 12.6, -2), V(sx * 3.6, 14, 6), d, b)); add(new T.SphereGeometry(1.2 * k, 14, 10), S(0xf0f0f4, { flatShading: false }), 0, 13.4 * k, 0, b); }
      else { add(new T.SphereGeometry(3 * k, 18, 12), m, 0, 13 * k, 0, b); eyes(1.2, 13.4, 2.7, RED, 0.6, b); }
      anims.push(t => { b.position.y = Math.sin(t * 1.3 + ph) * 0.25 * k; }); K.beast(); return { top: (nn ? 19.5 : ps ? 16.5 : 17.5) * k, ls: 5 }; }

    // ── 요르하 기체 · 안드로이드
    if (/^813P/.test(n)) return flyer({ c: 0x22222a, d: 0x4a4a54, q: 1.15, ring: 1, top: 19, h: 0.6 });
    if (/^(724P|767P|772P)/.test(n)) return flyer({ c: /724P/.test(n) ? 0x40404a : /767P/.test(n) ? 0x5a5a66 : 0x34343c, d: 0x9a9aa4, sword: 0x8ad8ff, eye: /724P/.test(n) ? 0xff6a6a : /767P/.test(n) ? 0x6ad0ff : 0xffd060, ls: 3.8 });
    if (/^(비행 유닛|9S: 비행 유닛 장비|2P: 비행 유닛 장비|돌격 비행 유닛)$/.test(n)) return flyer({ c: 0xb8bcc4, d: 0x4a4a54, sword: /^비행 유닛$/.test(n) ? 0xffa860 : 0 });
    if (/^2P$/.test(n)) return droid({ cl: 0xf0eef2, sk: 0x8a6a5a, leg: 0xe8e6ea, mask: 0x1a1a1a, sword: 0x2a2a30 });
    if (/^2B$/.test(n)) return droid({ cl: 0x1c1c22, mask: 0x101010, sword: 0xf0f0f4 });
    if (/^9S$/.test(n)) return droid({ cl: 0x1c1c22, mask: 0x101010, sword: 0xd8c070 });
    if (/^2P: (융합체|분열체)$/.test(n)) { const sp = /분열체/.test(n), q = droid({ cl: sp ? 0xb8b8c4 : 0xdcdce4, sk: sp ? 0xb0b0bc : 0xe8e8ee, leg: sp ? 0xb0b0bc : 0xe0e0e6, eye: 0xff4a4a, sword: 0xffffff, s: 1.5 }); return { top: q.top, ls: 5 }; }
    if (/^요르하: /.test(n)) return droid({ cl: 0x26262e, mask: 0x101010, sword: 0xb0b0b8 });
    if (/^경장 육지전 유닛$/.test(n)) { const m = met(0x3a3a44), d = met(0x8a8a94); add(new T.SphereGeometry(3.6 * k, 18, 12), m, 0, 8 * k, 0).scale.y = 0.8; [-1, 1].forEach(sx => { cyl(K, 0.8 * k, 0.7 * k, V(sx * 2.4, 7, 0), V(sx * 3.4, 4, -2.4), d); cyl(K, 0.7 * k, 0.5 * k, V(sx * 3.4, 4, -2.4), V(sx * 3.2, 0.5, 0.6), d); }); cyl(K, 0.7 * k, 0.6 * k, V(0, 8, 2.6), V(0, 8, 9), d); K.noSh(add(new T.SphereGeometry(0.7 * k, 10, 8), glowM(0xffb050, 0.95), 0, 9.6 * k, 2.8 * k)); K.beast(); return { top: 12.6 * k }; }
    if (/^포드(: 융합체)?$/.test(n)) { const w = /융합/.test(n), m = met(w ? 0xe0e0e8 : 0x3a3a44), b = grp(K, 0, 7 * k, 0); add(new T.BoxGeometry(6 * k, 5 * k, 8 * k), m, 0, 2 * k, 0, b); [-1, 1].forEach(sx => cyl(K, 0.6 * k, 0.5 * k, V(sx * 3, 1, 1), V(sx * 5, -2.4, 3), m, b)); K.noSh(add(new T.SphereGeometry(0.9 * k, 10, 8), glowM(w ? 0xff6a6a : 0xffb050, 0.95), 0, 2.4 * k, 4.2 * k, b)); anims.push(t => { b.position.y = 7 * k + Math.sin(t * 1.8 + ph) * 0.6 * k; }); return { top: 14 * k }; }
    if (/^21Ｏ: 자아 데이터$/.test(n)) { const m = K.ghostM(0xffe0a0), q = K.noSh(add(new T.SphereGeometry(3.6 * k, 20, 14), glowM(0xffd880, 0.5), 0, 12 * k, 0)); const c = add(new T.IcosahedronGeometry(3 * k, 0), m, 0, 12 * k, 0); ring(K, 5 * k, 0.25 * k, glowM(0xffe8b0, 0.8), 0, 12 * k, 0); anims.push(t => { c.rotation.set(t * 0.5, t, 0); q.scale.setScalar(1 + 0.08 * Math.sin(t * 2)); }); return { top: 18 * k }; }
    if (/^(융합한 인형들|분열된 인형들|구체)$/.test(n)) { const m = S(/구체/.test(n) ? 0x2a2024 : 0x9a98b4, { roughness: 0.8 }), g = grp(K, 0, 9 * k, 0), half = /분열/.test(n); add(half ? new T.SphereGeometry(8 * k, 24, 16, 0, Math.PI) : new T.SphereGeometry(8 * k, 26, 18), m, 0, 0, 0, g); m.side = T.DoubleSide; if (half) K.noSh(add(new T.CircleGeometry(7.4 * k, 30), glowM(0xff4040, 0.7), 0, 0, 0.1 * k, g));
      for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - (i + 0.5) / 13, q = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.sin(a) * q; if (half && z < 0.1) continue; const u = [Math.cos(a) * q, y, z], A = u.map(v => v * 7.7 * k), Bx = [u[0] * 9 * k + Math.cos(i) * 2 * k, u[1] * 9 * k + Math.sin(i * 1.3) * 2 * k, u[2] * 9 * k]; cyl(K, 0.75 * k, 0.4 * k, A, Bx, m, g); } if (!half) anims.push(t => { g.rotation.y = t * 0.25; }); K.beast(); return { top: 19 * k, ls: 5 }; }

    // ── 희망의 포대: '탑'
    if (/^(복제된 )?잭$/.test(n)) { const bk = S(0x26222a, { roughness: 0.55 }), wh = S(0xe8e4dc, { roughness: 0.6 }), gl = lit(RED, 0.8), b = grp(K, 0, 0, 0); // 네모 덩어리로 이루어진 거대한 상체 · 큰 입
      [[0, 4, 0, 9, 8, 7], [0, 10.4, 0, 11, 6, 7.4], [-7.4, 11, 0, 4.4, 5, 5], [7.4, 11, 0, 4.4, 5, 5], [-8.6, 5.6, 1.6, 3.6, 6, 3.8], [8.6, 5.6, 1.6, 3.6, 6, 3.8]].forEach(([x, y, z, w, h, d], i) => box(w, h, d, i % 2 ? wh : bk, x, y, z, b)); const hd = grp(K, 0, 16.6 * k, 0.6 * k, b); box(7, 6, 6.4, wh, 0, 0, 0, hd); box(5, 1.8, 0.6, bk, 0, -1.4, 3.3, hd); eyes(1.8, 1, 3.3, RED, 0.7, hd); [-1, 1].forEach(sx => box(1.4, 4, 1.4, bk, sx * 2.6, 4.4, 0, hd)); box(2.4, 2.4, 0.5, gl, 0, 10.6, 3.8, b);
      [-1, 1].forEach(sx => ball(2.4, bk, sx * 8.8, 2.2, 2.6, b)); anims.push(t => { hd.rotation.y = 0.16 * Math.sin(t * 0.8 + ph); b.position.y = Math.sin(t * 1.1 + ph) * 0.2 * k; }); K.beast(); return { top: 23.5 * k, ls: 5 }; }
    if (/^(헨젤|그레텔)$/.test(n)) { const h2 = /헨젤/.test(n), st = S(h2 ? 0xb8b0a0 : 0x8a8490, { roughness: 0.85 }), gd = S(h2 ? 0xc8a050 : 0xa07a9a, { metalness: 0.5 }), H = humanoid(K, { k: 1.35 * k, m: st, sk: st, tr: gd, chest: st, pad: 1.9 }), h = H.head, q = 1.35 * k; add(new T.CylinderGeometry(1.5 * q, 1.8 * q, 2.6 * q, 8), gd, h[0], h[1] + 0.6 * q, h[2]); cone(K, 1 * q, [h[0], h[1] + 1.8 * q, h[2]], [h[0], h[1] + 4.6 * q, h[2]], gd);
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.3 * q, 8, 6), eyeM(RED), sx * 0.55 * q, h[1] + 0.3 * q, h[2] + 1.6 * q))); const a = H.hands[1], c = H.hands[0]; cyl(K, 0.4 * q, 0.35 * q, [a[0], 0.4 * q, a[2]], [a[0], 20 * q, a[2]], S(0x4a4450)); cone(K, 1.1 * q, [a[0], 20 * q, a[2]], [a[0], 25 * q, a[2]], S(0xd8d8e0, { metalness: 0.7 })); const sh = add(new T.CylinderGeometry(4.4 * q, 4.4 * q, 0.7 * q, 8), gd, c[0] - 0.8 * q, c[1] + 1.4 * q, c[2] + 0.8 * q); sh.rotation.x = Math.PI / 2; K.beast(); return { top: 25.5 * q, ls: 5 }; }
    if (/^마력의 흐름$/.test(n)) { const g = grp(K, 0, 5 * k, 0); ring(K, 5 * k, 1 * k, lit(0xff5a4a, 0.8), 0, 0, 0, g); K.noSh(add(new T.SphereGeometry(2.2 * k, 14, 10), glowM(0xff8a6a, 0.8), 0, 0, 0, g)); anims.push(t => { g.rotation.y = t * 4; }); return { top: 10 * k }; }
    if (/^붉은 소녀$/.test(n)) { const q = droid({ cl: 0xb01828, sk: 0xe8dcd8, leg: 0x1a1a1e, hr: 0x1a1418, long: 1, eye: 0xff3030, s: 1.25 }); K.noSh(add(new T.CircleGeometry(5 * k, 30), glowM(0xff3030, 0.22), 0, 0.3, 0)).rotation.x = -Math.PI / 2; return { top: q.top, ls: 5 }; }
    if (/^위조된 신$/.test(n)) { const w = S(0xece8e4, { flatShading: false }), bk = S(0x1c1418), H = humanoid(K, { k: 1.5 * k, m: bk, sk: w, tr: bk, robe: S(0x2a1418, { side: T.DoubleSide }), chest: bk, arm: bk, hand: bk, pad: 1 }), h = H.head, q = 1.5 * k, hr = S(0xf4f2f0, { flatShading: false });
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.5; K.chain([[h[0], h[1] + 0.8 * q, h[2] - 0.6 * q], [Math.sin(a) * 4 * q, h[1] - 1 * q, -2.6 * q], [Math.sin(a) * 7 * q, h[1] - 6 * q, -4 * q], [Math.sin(a) * 9 * q, h[1] - 11 * q, -3 * q]], 0.9 * q, 0.3 * q, hr); } add(new T.SphereGeometry(1.7 * q, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), hr, h[0], h[1] + 0.2 * q, h[2] - 0.2 * q); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.24 * q, 8, 6), eyeM(RED), sx * 0.5 * q, h[1], h[2] + 1.3 * q)));
      const f = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; f.push(add(new T.BoxGeometry(1 * q, 1 * q, 1 * q), lit(0xc02020, 0.6), Math.cos(a) * 5 * q, (2 + (i % 3) * 3) * q, Math.sin(a) * 5 * q)); } anims.push(t => f.forEach((e, i) => { e.rotation.set(t + i, t * 0.7, 0); e.position.y = (2 + (i % 3) * 3 + Math.sin(t * 1.3 + i) * 0.6) * q; })); K.beast(); return { top: 19 * q, ls: 5 }; }
    if (/^꽃피운 신$/.test(n)) { const m = S(0x8a7a4a, { roughness: 0.75 }), l = S(0xb8a45a, { roughness: 0.7 }), b = grp(K, 0, 0, 0); const bd = add(new T.SphereGeometry(5.4 * k, 22, 16), m, 0, 9 * k, 0, b); bd.scale.set(1, 1.3, 0.95); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(K, 0.35 * k, 0.25 * k, V(Math.cos(a) * 4.6, 3.6, Math.sin(a) * 4.6), V(Math.cos(a) * 3, 15.4, Math.sin(a) * 3), l, b); } add(new T.SphereGeometry(3 * k, 18, 12), m, 0, 17 * k, 0.4 * k, b); K.noSh(add(new T.SphereGeometry(1 * k, 12, 9), glowM(0xffe890, 0.95), 0, 17.2 * k, 3.2 * k, b));
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; K.chain([V(Math.cos(a) * 1.6, 18.6, Math.sin(a) * 1.6), V(Math.cos(a) * 4.4, 22, Math.sin(a) * 4.4), V(Math.cos(a) * 7, 21, Math.sin(a) * 7), V(Math.cos(a) * 7.6, 18.6, Math.sin(a) * 7.6)], 0.8 * k, 0.3 * k, l, b); } const arms = [-1, 1].map(sx => { const a = grp(K, sx * 4.6 * k, 12.6 * k, 0, b); K.chain([[0, 0, 0], V(sx * 5, 2, 1), V(sx * 8.6, -3, 2.4), V(sx * 9.4, -9.6, 3.4)], 2 * k, 1.3 * k, m, a); return a; });
      anims.push(t => arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.08 * Math.sin(t * 1 + ph); })); K.beast(); return { top: 24 * k, ls: 5 }; }
    if (/^(하얀|검은) (벽|기둥|창)$|^붉은 공$/.test(n)) { const wh = /하얀/.test(n), m = S(/붉은/.test(n) ? 0xd02020 : wh ? 0xf4f2ee : 0x1c1a20, { roughness: 0.5 }); if (/벽/.test(n)) { const L = r * 2 / 4; for (let i = 0; i < 4; i++) add(new T.BoxGeometry(L * 0.94, 11, 11), m, (i - 1.5) * L, 5.5, 0); return { top: 13 }; } if (/기둥/.test(n)) { box(6, 18, 6, m, 0, 9, 0); return { top: 19 * k }; } if (/창/.test(n)) { const q = grp(K, 0, 6 * k, 0); const c = add(new T.ConeGeometry(2 * k, 12 * k, 6), m, 0, 0, 0, q); c.rotation.x = Math.PI / 2; return { top: 11 * k }; } const g = K.noSh(ball(5, lit(0xe02020, 0.8), 0, 7, 0)); anims.push(t => { g.scale.setScalar(1 + 0.05 * Math.sin(t * 3)); }); return { top: 13 * k }; }
    if (/^열차$/.test(n)) { const m = met(0xd8d8dc), d = met(0x3a3a44); [-14, 0, 14].forEach(z => { box(8, 9, 12.6, m, 0, 5.6, z); [-1, 1].forEach(sx => box(0.3, 3, 10, glowM(0xfff0b0, 0.8), sx * 4.1, 7, z)); box(6, 1.4, 11, d, 0, 0.7, z); }); return { top: 11 * k }; }
    if (/^(전송|가짜) 고리$/.test(n)) { const go = /전송/.test(n), c = go ? 0xffd860 : 0x8a8a94, a = ring(K, 7 * k, 0.6 * k, glowM(c, 0.9), 0, 0.8 * k, 0), b = ring(K, 4.6 * k, 0.35 * k, glowM(c, 0.7), 0, 0.8 * k, 0); if (go) { const o = K.noSh(add(new T.SphereGeometry(1 * k, 12, 9), glowM(0xfff0b0, 0.95), 0, 4 * k, 0)); anims.push(t => { a.scale.setScalar(1 + 0.06 * Math.sin(t * 3)); o.position.y = (4 + Math.sin(t * 2.4)) * k; void b; }); } return { top: 6 * k }; }
    if (/^응축 탑$/.test(n)) { K.noSh(add(new T.CylinderGeometry(3 * k, 4 * k, 12 * k, 18, 1, true), glowM(0x8ad8ff, 0.35), 0, 6 * k, 0)); const o = K.noSh(add(new T.IcosahedronGeometry(2.4 * k, 0), lit(0x8ad8ff, 0.8), 0, 8 * k, 0)); anims.push(t => { o.rotation.y = t * 1.4; }); return { top: 13 * k }; }
    if (/^화면$/.test(n)) { box(12, 8, 0.8, met(0x2a2a30), 0, 6, 0); K.noSh(box(11, 7, 0.3, lit(0xffd860, 0.7), 0, 6, 0.5)); return { top: 11 * k }; }
    if (/^하얀 상자$/.test(n)) { add(new T.BoxGeometry(r * 1.96, 14, r * 1.96), S(0xe8e4dc, { roughness: 0.6 }), 0, 7, 0); return { top: 16 }; }
    if (/^화염 구슬$/.test(n)) { const c = K.noSh(ball(4.4, lit(0xff7a30, 0.95), 0, 6, 0)), h = K.noSh(ball(6, glowM(0xffb060, 0.25), 0, 6, 0)); anims.push(t => { h.scale.setScalar(1 + 0.12 * Math.sin(t * 5 + ph)); void c; }); return { top: 13 * k }; }
    if (/^큰 기둥$/.test(n)) { const m = S(0x8a8494, { roughness: 0.8 }); add(new T.BoxGeometry(r * 1.5, 52, r * 1.5), m, 0, 26, 0); [10, 24, 38].forEach(y => add(new T.BoxGeometry(r * 1.62, 2.4, r * 1.62), S(0x5a5464), 0, y, 0)); return { top: 55 }; }
    if (/^(빨간 |초록 )?신호등$/.test(n)) { const go = /초록/.test(n); box(1, 14, 1, met(0x4a4a54), 0, 7, 0); box(4, 7, 2, met(0x2a2a30), 0, 15, 0); K.noSh(ball(1.6, lit(go ? 0x5a2020 : 0xff3030, go ? 0.2 : 1), 0, 16.8, 1)); K.noSh(ball(1.6, lit(go ? 0x30e070 : 0x2a4a30, go ? 1 : 0.2), 0, 13.4, 1)); return { top: 19 * k }; }
    if (/^에너지(탄| 폭탄)$/.test(n)) { const c = 0xff4aa8, R = Math.max(r, 7) * 0.9, a = add(new T.SphereGeometry(R, 16, 12), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, roughness: 0.2, transparent: true, opacity: 0.85 }), 0, R + 2, 0), h = K.noSh(add(new T.SphereGeometry(R * 1.35, 14, 10), glowM(0xff8ad0, 0.25), 0, R + 2, 0)); anims.push(t => { h.scale.setScalar(1 + 0.1 * Math.sin(t * 5 + ph)); void a; }); return { top: R * 2 + 4 }; }
    return 0;
  });

  // ═════════ 효월 4인 던전 1차 (조트 탑 · 바브일 탑 · 바나스파티 · 휘페르보레아 조물원)
  window.JamMD.raid(function ewDunA(K, n) {
    const { T, add, S, glowM, eyeM, lit, anims, ph, r } = K, k = r / 6.6;
    const sm = (c, o) => S(c, Object.assign({ flatShading: false }, o || {})), met = (c, ro) => S(c, { metalness: 0.5, roughness: ro == null ? 0.45 : ro, flatShading: false });
    const V = (x, y, z) => [x * k, y * k, z * k];
    const ball = (R, m, x, y, z, par) => add(new T.SphereGeometry(R * k, 18, 12), m, x * k, y * k, z * k, par);
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const eyes = (x, y, z, c, R, par) => [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(R * k, 10, 8), eyeM(c), sx * x * k, y * k, z * k, par)));
    // 메이거스 세 자매: 큰 탈을 쓴 사람 꼴
    if (/^라그$/.test(n)) { // 붉은 옷 · 큰 도깨비 탈 · 두 자루 굽은 칼
      const rd = sm(0xc0303a), nv = sm(0x26305a), gd = met(0xe0b040), sk = sm(0xe8d8d0), H = humanoid(K, { k, m: nv, sk, tr: gd, chest: rd, arm: sm(0x4a5ab0), hand: sk, pad: 1.2 }), h = H.head;
      add(new T.CylinderGeometry(2 * k, 3 * k, 3 * k, 14, 1, true), sm(0xc0303a, { side: T.DoubleSide }), 0, 8.2 * k, 0);
      const mk = add(new T.SphereGeometry(2.5 * k, 18, 14), sm(0x3a3440), h[0], h[1] + 0.3 * k, h[2] + 0.3 * k); mk.scale.set(1.05, 1.1, 0.95);
      for (let i = 0; i < 5; i++) ball(0.45, i % 2 ? gd : lit(0xd02a3a, 0.4), (i - 2) * 0.95, 18.8 - Math.abs(i - 2) * 0.5, 2.2); eyes(0.95, 17.1, 2.6, 0xffe08a, 0.42);
      box(2, 0.7, 0.6, sm(0xf0e8d8), 0, 15.5, 2.6); for (let i = 0; i < 5; i++) cone(K, 0.5 * k, V((i - 2) * 0.7, 19, 0), V((i - 2) * 1.2, 21.6 - Math.abs(i - 2) * 0.4, -0.6), sm(0xb09a94));
      H.hands.forEach((q, i) => { const sx = i ? 1 : -1; K.chain([[q[0], q[1], q[2]], [q[0] + sx * 1.2 * k, q[1] + 3 * k, q[2] + 1.4 * k], [q[0] + sx * 3.2 * k, q[1] + 5.6 * k, q[2] + 1.6 * k]], 0.32 * k, 0.14 * k, met(0xd8dce8, 0.25)); }); K.beast(); return { top: 23 * k, ls: 5 }; }
    if (/^도그$/.test(n)) { // 초록 옷 · 키 큰 몸 · 긴 창
      const gr = sm(0x2a9a78), pu = sm(0x4a3a7a), gd = met(0xe6b830), sk = sm(0xe8d8d0), H = humanoid(K, { k, m: gr, sk, tr: gd, chest: pu, arm: gr, hand: sk, pad: 0.95, y: 2 * k }), h = H.head;
      [-1, 1].forEach(sx => cyl(K, 0.75 * k, 0.55 * k, V(sx * 1.25, 2.8, 0), V(sx * 1.25, 0.2, 0.3), gd)); add(new T.CylinderGeometry(1.9 * k, 3 * k, 3 * k, 14, 1, true), sm(0x2a9a78, { side: T.DoubleSide }), 0, 10.2 * k, 0);
      const mk = add(new T.SphereGeometry(1.8 * k, 16, 12), sm(0xd8304a), h[0], h[1] + 0.2 * k, h[2] + 0.4 * k); mk.scale.set(0.9, 1.25, 0.9); eyes(0.65, 19.3, 2.2, 0xf8f0d0, 0.32); [-1, 1].forEach(sx => ball(0.7, gd, sx * 1.8, 18.6, 0.4));
      for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; cone(K, 0.45 * k, V(Math.cos(a) * 1.2, 20.4, -0.3), V(Math.cos(a) * 2.4, 21 + Math.sin(a) * 1.8, -0.5), sm(i % 2 ? 0x6a7ac0 : 0x3a8a6a)); }
      const q = H.hands[1]; cyl(K, 0.24 * k, 0.24 * k, [q[0], q[1] - 8 * k, q[2] + 2 * k], [q[0], q[1] + 9 * k, q[2] - 1 * k], sm(0x9a4a3a)); cone(K, 0.7 * k, [q[0], q[1] + 9 * k, q[2] - 1 * k], [q[0], q[1] + 13 * k, q[2] - 1.9 * k], met(0xd8dce8, 0.25)); K.beast(); return { top: 24 * k, ls: 5 }; }
    if (/^마그$/.test(n)) { // 노란 옷 · 둥근 몸 · 보라 탈 · 큰 낫
      const ye = sm(0xd8bc3a), gr = sm(0x3a9a6a), sk = sm(0xe8d8d0), gd = met(0xc89a30), q = k * 0.95, b = add(new T.SphereGeometry(5 * q, 24, 16), ye, 0, 8 * q, 0); b.scale.set(1.05, 1.15, 0.95);
      [-1, 1].forEach(sx => { cyl(K, 1.9 * q, 1.6 * q, [sx * 2.2 * q, 4.4 * q, 0], [sx * 2.4 * q, 1 * q, 0.3 * q], ye); add(new T.BoxGeometry(1.9 * q, 1 * q, 2.8 * q), gr, sx * 2.4 * q, 0.5 * q, 0.6 * q); cyl(K, 1.3 * q, 1 * q, [sx * 4.2 * q, 12 * q, 0], [sx * 5.4 * q, 8.6 * q, 2.4 * q], ye); add(new T.SphereGeometry(0.8 * q, 10, 8), sk, sx * 5.4 * q, 8.2 * q, 2.8 * q); });
      add(new T.TorusGeometry(3.2 * q, 0.5 * q, 8, 24), gd, 0, 13 * q, 0).rotation.x = Math.PI / 2; const mk = add(new T.SphereGeometry(2.6 * q, 18, 14), sm(0x6a34b8), 0, 16 * q, 0.6 * q); mk.scale.set(0.95, 1.2, 0.95);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.5 * q, 10, 8), eyeM(0xe03a5a), sx * 1.1 * q, 16.6 * q, 2.8 * q)); add(new T.SphereGeometry(0.8 * q, 10, 8), sm(0x6a34b8), sx * 2.7 * q, 15.6 * q, 0.4 * q); const br = grp(K, sx * 3 * q, 17.6 * q, -0.4 * q); K.chain([[0, 0, 0], [sx * 1.6 * q, 0.6 * q, 0], [sx * 2 * q, -2.6 * q, 0]], 0.9 * q, 0.5 * q, sm(0xe0d050), br); }); for (let i = 0; i < 3; i++) add(new T.SphereGeometry(0.42 * q, 8, 6), gd, 0, (18.4 - i * 1.3) * q, 2.6 * q + i * 0.3 * q);
      for (let i = 0; i < 3; i++) add(new T.SphereGeometry(1.1 * q, 10, 8), sm(i === 1 ? 0xe8a08a : 0xd8d0b8), (i - 1) * 1.7 * q, 19.6 * q, 0);
      cyl(K, 0.3 * q, 0.3 * q, [6 * q, 3 * q, 3.4 * q], [4.4 * q, 22 * q, 1.6 * q], sm(0x8a4a2a)); K.chain([[4.4 * q, 22 * q, 1.6 * q], [7.4 * q, 22.6 * q, 2.4 * q], [10 * q, 19.4 * q, 3.2 * q]], 0.7 * q, 0.15 * q, met(0xd8dce8, 0.25)); K.beast(); return { top: 24 * q, ls: 5 }; }
    if (/^광폭화 구체$/.test(n)) { const R = Math.max(r, 12) * 0.62, c = K.noSh(add(new T.SphereGeometry(R, 20, 14), lit(0xc02a3a, 0.9), 0, R * 1.9, 0)), h = K.noSh(add(new T.SphereGeometry(R * 1.35, 16, 12), glowM(0xff4a5a, 0.25), 0, R * 1.9, 0)), g1 = add(new T.TorusGeometry(R * 1.5, R * 0.07, 6, 30), glowM(0xffa0a0, 0.8), 0, R * 1.9, 0); anims.push(t => { h.scale.setScalar(1 + 0.12 * Math.sin(t * 4 + ph)); g1.rotation.set(t * 0.9, t * 0.6, 0); void c; }); return { top: R * 3.6, ls: 4 }; }
    { const e = { '블리자가 구슬': 0x90d8ff, '선더가 구슬': 0xb890ff, '파이가 구슬': 0xff7a30 }[n]; if (e) { const R = Math.max(r, 11) * 0.6, y = R * 1.7, c = K.noSh(add(e === 0x90d8ff ? new T.IcosahedronGeometry(R, 0) : new T.SphereGeometry(R, 20, 14), lit(e, 0.8), 0, y, 0)), h = K.noSh(add(new T.SphereGeometry(R * 1.4, 16, 12), glowM(e, 0.26), 0, y, 0)); anims.push(t => { c.rotation.y = t; h.scale.setScalar(1 + 0.12 * Math.sin(t * 5 + ph)); }); return { top: R * 3.3, ls: 4 }; } }
    if (/^매료된 제국 병사$/.test(n)) { const q = r / 7.4, d = met(0x4a4a56), H = humanoid(K, { k: q, m: d, sk: d, tr: met(0x8a2a30), chest: met(0x5a5a68), pad: 1.4 }), h = H.head; add(new T.SphereGeometry(1.7 * q, 14, 10), met(0x3a3a46), ...h); K.noSh(add(new T.BoxGeometry(2 * q, 0.4 * q, 0.4 * q), eyeM(0xc070ff), h[0], h[1], h[2] + 1.6 * q)); cyl(K, 0.3 * q, 0.2 * q, H.hands[1], [H.hands[1][0], H.hands[1][1] + 1 * q, H.hands[1][2] + 9 * q], met(0xb8bcc8, 0.3)); K.beast(); return { top: 19 * q }; }
    if (/^조트 (무장 마귀)$/.test(n)) { const q = r / 7.4, m = sm(0x6a4a7a), H = humanoid(K, { k: q, m, sk: m, tr: met(0x5a5a66), chest: met(0x7a6a50), pad: 1.7 }), h = H.head; [-1, 1].forEach(sx => { cone(K, 0.5 * q, [h[0] + sx * 1 * q, h[1] + 0.8 * q, h[2]], [h[0] + sx * 2.8 * q, h[1] + 3.4 * q, h[2] - 0.4 * q], sm(0xe0d8c8)); K.wing(sx, sx * 1.4 * q, 13 * q, -1.6 * q, 8 * q, sm(0x4a3058, { side: T.DoubleSide }), m, 2.4); K.noSh(add(new T.SphereGeometry(0.28 * q, 8, 6), eyeM(0xffd040), h[0] + sx * 0.55 * q, h[1] + 0.2 * q, h[2] + 1.3 * q)); }); K.beast(); return { top: 21 * q }; }
    if (/^(조트|바브일) (스카이아머|건십)$/.test(n)) { const q = r / 7, m = met(0x7a8496), d = met(0x3a3e4a), b = grp(K, 0, 9 * q, 0), h = add(new T.SphereGeometry(3.4 * q, 18, 12), m, 0, 0, 0, b); h.scale.set(0.9, 0.8, 1.5); K.noSh(add(new T.SphereGeometry(1.5 * q, 12, 9), lit(0xff6a3a, 0.6), 0, 0.3 * q, 4 * q, b)); const rt = [-1, 1].map(sx => { const w = add(new T.BoxGeometry(5 * q, 0.5 * q, 2.4 * q), d, sx * 4.6 * q, 0.8 * q, 0, b); void w; add(new T.TorusGeometry(2.4 * q, 0.35 * q, 8, 24), d, sx * 7.6 * q, 1 * q, 0, b).rotation.x = Math.PI / 2; const f = add(new T.BoxGeometry(4.4 * q, 0.15 * q, 0.6 * q), m, sx * 7.6 * q, 1 * q, 0, b); cyl(K, 0.4 * q, 0.35 * q, [sx * 1.6 * q, -2 * q, 1 * q], [sx * 1.6 * q, -2 * q, 6 * q], d, b); return f; }); anims.push(t => { b.position.y = (9 + Math.sin(t * 1.8 + ph) * 0.5) * q; rt.forEach(f => { f.rotation.y = t * 14; }); }); return { top: 15 * q }; }
    if (/^조트 죽음손아귀$/.test(n)) { const q = r / 7, m = met(0x6a6a76), d = met(0x34343e), b = grp(K, 0, 7 * q, 0); add(new T.CylinderGeometry(2.6 * q, 3.2 * q, 4 * q, 10), m, 0, 0, 0, b); K.noSh(add(new T.SphereGeometry(1.1 * q, 12, 9), eyeM(0xff3a3a), 0, 0.6 * q, 2.8 * q, b)); for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2, c = Math.sin(a), s = Math.cos(a); cyl(K, 0.6 * q, 0.5 * q, [c * 2.6 * q, 0, s * 2.6 * q], [c * 6 * q, 2 * q, s * 6 * q], d, b); cone(K, 0.6 * q, [c * 6 * q, 2 * q, s * 6 * q], [c * 6.6 * q, -6.8 * q, s * 6.6 * q], m, b); } anims.push(t => { b.rotation.y = 0.15 * Math.sin(t * 1.4 + ph); }); return { top: 11.5 * q }; }
    if (/^빙산$/.test(n)) { const ic = new T.MeshStandardMaterial({ color: 0xa8e0fa, emissive: 0x3a8ac0, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.88, flatShading: true }); [[0, 0, 26, 6], [-6, 3, 17, 4.4], [6, 2, 19, 4.6], [1, -6, 15, 4.2], [-2, 7, 11, 3.6]].forEach(([x, z, h, w], i) => { const c = add(new T.ConeGeometry(w * r / 14, h * r / 14, 5), ic, x * r / 14, h / 2 * r / 14, z * r / 14); c.rotation.set((i % 3 - 1) * 0.1, i, (i % 2 ? 0.12 : -0.12) * (i ? 1 : 0)); }); return { top: 28 * r / 14, ls: 4.5 }; }
    // ── 바브일 탑
    if (/^바르나바$/.test(n)) { // 거대한 인조인간: 아주 넓은 어깨 · 굵은 팔 · 놋쇠 손 · 작은 머리
      const q = r / 8.2, w = met(0x9aa2ae), d = met(0x4a505c), br = met(0xb05a3a), ye = met(0xd8b040), P = (x, y, z) => [x * q, y * q, z * q];
      const to = add(new T.SphereGeometry(6.6 * q, 22, 14), w, 0, 13.6 * q, 0); to.scale.set(1.25, 0.95, 0.85); const be = add(new T.CylinderGeometry(4.6 * q, 3.8 * q, 5 * q, 16), d, 0, 8.4 * q, 0); void be;
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(3.6 * q, 16, 12), w, sx * 8.2 * q, 16.6 * q, 0); add(new T.TorusGeometry(3.3 * q, 0.5 * q, 8, 22), ye, sx * 8.4 * q, 16.4 * q, 0).rotation.y = Math.PI / 2; const a = grp(K, sx * 9 * q, 15 * q, 0);
        cyl(K, 2 * q, 1.8 * q, [0, 0, 0], [sx * 1.4 * q, -5 * q, 1 * q], d, a); cyl(K, 2.6 * q, 3 * q, [sx * 1.4 * q, -5 * q, 1 * q], [sx * 1.2 * q, -9.6 * q, 3 * q], w, a); add(new T.SphereGeometry(2.6 * q, 12, 10), br, sx * 1.2 * q, -11 * q, 3.6 * q, a); for (let i = 0; i < 3; i++) cyl(K, 0.7 * q, 0.6 * q, [sx * 1.2 * q + (i - 1) * 1.3 * q, -11.4 * q, 5 * q], [sx * 1.2 * q + (i - 1) * 1.3 * q, -13 * q, 5 * q], br, a); anims.push(t => { a.rotation.x = 0.12 * Math.sin(t * 1.1 + ph + sx); });
        cyl(K, 2.4 * q, 1.9 * q, P(sx * 2.6, 6.6, 0), P(sx * 3.8, 3.4, 0.8), d); cyl(K, 2 * q, 1.8 * q, P(sx * 3.8, 3.4, 0.8), P(sx * 3.8, 0.8, 0), w); add(new T.BoxGeometry(3.4 * q, 1.4 * q, 4.6 * q), d, sx * 3.8 * q, 0.7 * q, 0.8 * q); });
      const h = grp(K, 0, 19.4 * q, 2.6 * q); add(new T.SphereGeometry(2.3 * q, 16, 12), w, 0, 0, 0, h); add(new T.SphereGeometry(2.4 * q, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), sm(0xd8c050), 0, 0.3 * q, -0.1 * q, h); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.36 * q, 8, 6), eyeM(0xf0f8ff), sx * 0.85 * q, 0, 2 * q, h))); add(new T.BoxGeometry(1.8 * q, 0.4 * q, 0.4 * q), d, 0, -1.2 * q, 1.9 * q, h);
      [0xc03a3a, 0x3a9a5a, 0x3a5ab0].forEach((c, i) => K.chain([P(-3 + i * 2.4, 19.4, -1.4), P(-1.4 + i * 1.4, 23 + i * 0.4, -2.4), P(1.2 + i * 1.6, 19.6, -2)], 0.35 * q, 0.35 * q, sm(c))); K.beast(); return { top: 24.5 * q, ls: 5 }; }
    if (/^루게이에$/.test(n)) { // 해골 얼굴 기계 몸: 놋쇠 통 몸 · 태엽 열쇠 · 등에 미사일 · 가는 다리
      const q = r / 7.4, br = met(0xb08a3a), st = met(0xa8acb4), dk = met(0x6a5038), P = (x, y, z) => [x * q, y * q, z * q]; add(new T.SphereGeometry(4.4 * q, 20, 14), dk, 0, 13 * q, 0).scale.set(1.05, 1.05, 0.95); add(new T.TorusGeometry(3.6 * q, 0.8 * q, 10, 26), br, 0, 15.6 * q, 0).rotation.x = Math.PI / 2; add(new T.CylinderGeometry(2 * q, 1.6 * q, 2.6 * q, 12), br, 0, 8 * q, 0);
      add(new T.SphereGeometry(2 * q, 18, 14), st, 0, 18.4 * q, 0.6 * q); add(new T.BoxGeometry(2.2 * q, 1.2 * q, 1.4 * q), st, 0, 16.9 * q, 1.4 * q); for (let i = 0; i < 5; i++) add(new T.BoxGeometry(0.28 * q, 0.6 * q, 0.2 * q), sm(0xf4f0e4), (i - 2) * 0.42 * q, 17.1 * q, 2.2 * q); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.5 * q, 10, 8), eyeM(0xff6a4a), sx * 0.8 * q, 18.6 * q, 2.2 * q)));
      [-1, 1].forEach(sx => { const ky = grp(K, sx * 4.6 * q, 17.4 * q, 0.4 * q); [-1, 1].forEach(sy => add(new T.TorusGeometry(0.9 * q, 0.35 * q, 8, 18), br, sx * 0.9 * q, sy * 0.95 * q, 0, ky)); anims.push(t => { ky.rotation.x = t * 1.6; });
        [0, 1].forEach(i => { const x = sx * (4.4 + i * 2.6), a = P(x, 13 - i, -3), b = P(x + sx * 0.8, 20 - i * 1.4, -3.6); cyl(K, 1.2 * q, 1.2 * q, a, b, met(0x5a6a4a)); cone(K, 1.2 * q, b, P(x + sx * 1.2, 23.4 - i * 1.4, -3.9), met(0x7a3a2a)); });
        cyl(K, 0.8 * q, 0.7 * q, P(sx * 4, 12.6, 0.6), P(sx * 6.6, 9.4, 1.4), st); cyl(K, 0.8 * q, 0.6 * q, P(sx * 6.6, 9.4, 1.4), P(sx * 5, 7, 5), br); cone(K, 0.5 * q, P(sx * 5, 7, 5), P(sx * 3.6, 6.4, 6.8), st); cone(K, 0.5 * q, P(sx * 5, 7, 5), P(sx * 5.4, 6, 7), st);
        cyl(K, 0.9 * q, 0.7 * q, P(sx * 1.4, 7, 0), P(sx * 2.8, 4, 1), st); cyl(K, 0.7 * q, 0.5 * q, P(sx * 2.8, 4, 1), P(sx * 2.6, 0.8, 0), st); add(new T.BoxGeometry(1.8 * q, 1.2 * q, 2.6 * q), br, sx * 2.6 * q, 0.6 * q, 0.5 * q); }); K.beast(); return { top: 24 * q, ls: 5 }; }
    if (/^아니마$/.test(n)) { // 벽에 묶인 야만신: 가면 머리 · 판에 묶인 팔 · 양옆 가시 틀 · 뒤에 부챗살
      const q = r / 16.5, sk = sm(0x9a4a24), dk = S(0x241c22, { roughness: 0.7 }), mk = sm(0xe0b478), st = met(0x5a5450), P = (x, y, z) => [x * q, y * q, z * q]; add(new T.SphereGeometry(5.4 * q, 20, 14), sk, 0, 17 * q, 0).scale.set(1.15, 1, 0.8); add(new T.CylinderGeometry(4 * q, 6.4 * q, 10 * q, 14), S(0x8a3a1a), 0, 8 * q, 0); add(new T.BoxGeometry(17 * q, 1.4 * q, 4.4 * q), st, 0, 16 * q, 3.6 * q);
      [-1, 1].forEach(sx => { cyl(K, 1.6 * q, 1.3 * q, P(sx * 5, 19.4, 0), P(sx * 7.2, 17.6, 3), sk); cyl(K, 1.3 * q, 1 * q, P(sx * 7.2, 17.6, 3), P(sx * 4.8, 20.6, 4.8), sk); for (let i = 0; i < 3; i++) cone(K, 0.4 * q, P(sx * 4.8, 20.6, 4.8), P(sx * (4 + i * 0.9), 22.8, 5.6), dk);
        const pts = [P(sx * 6, 2, 1), P(sx * 12, 8, 0), P(sx * 13.6, 18, -1), P(sx * 10.4, 27, -1)]; K.chain(pts, 1.8 * q, 0.9 * q, dk); for (let i = 0; i < 9; i++) { const u = i / 8, x = 6 + 8 * Math.sin(u * 2.1), y = 2 + u * 25; cone(K, 0.7 * q, P(sx * (x + 0.6), y, 0), P(sx * (x + 3.6), y + 2.4, 0.4), dk); } for (let i = 0; i < 6; i++) cyl(K, 0.5 * q, 0.15 * q, P(sx * 2, 14 + i, -3), P(sx * (12 - i * 0.7), 12 + i * 3, -4), lit(0xc04a14, 0.25)); cone(K, 0.9 * q, P(sx * 5, 1, 5), P(sx * 7, 5, 8), dk); });
      const h = grp(K, 0, 23 * q, 1.4 * q); add(new T.SphereGeometry(2.6 * q, 18, 14), mk, 0, 0, 0, h).scale.set(0.9, 1.2, 1); add(new T.BoxGeometry(2.4 * q, 1.8 * q, 1.4 * q), S(0x2a1210), 0, -1.9 * q, 1.9 * q, h); for (let i = 0; i < 5; i++) { cone(K, 0.22 * q, [(i - 2) * 0.5 * q, -1 * q, 2.6 * q], [(i - 2) * 0.5 * q, -1.9 * q, 2.7 * q], sm(0xf4ecd8), h); cone(K, 0.22 * q, [(i - 2) * 0.5 * q, -2.9 * q, 2.6 * q], [(i - 2) * 0.5 * q, -2.1 * q, 2.7 * q], sm(0xf4ecd8), h); } K.noSh(add(new T.SphereGeometry(0.42 * q, 10, 8), eyeM(0xffd040), 1 * q, 0.6 * q, 2.4 * q, h)); for (let i = 0; i < 9; i++) cone(K, 0.5 * q, [0, 2.2 * q, (-1.4 + i * 0.4) * q], [((i % 3) - 1) * 1.4 * q, (5.4 + (i % 2)) * q, (-2.6 + i * 0.3) * q], S(0x2a3040), h); anims.push(t => { h.rotation.x = 0.1 * Math.sin(t * 0.9 + ph); h.rotation.y = 0.1 * Math.sin(t * 0.6); }); K.beast(); return { top: 31 * q, ls: 6 }; }
    if (/^미니멈$/.test(n)) { const m = sm(0xb07ae0), u = 0.62; add(new T.CylinderGeometry(1.2 * u, 3 * u, 6 * u, 14), m, 0, 3 * u, 0); add(new T.SphereGeometry(2.1 * u, 16, 12), m, 0, 7.4 * u, 0); add(new T.CylinderGeometry(3.4 * u, 3.6 * u, 0.9 * u, 18), m, 0, 0.45 * u, 0); const o = K.noSh(add(new T.TorusGeometry(5.4 * u, 0.35 * u, 8, 26), lit(0xc89aff, 0.7), 0, 0.4, 0)); o.rotation.x = Math.PI / 2; return { top: 10 * u, ls: 3 }; }
    if (/^마도 차크람$/.test(n)) { const R = Math.max(r, 12), y = R * 1.1, m = met(0xb8c0cc, 0.25), g = grp(K, 0, y, 0), w = grp(K, 0, 0, 0, g); add(new T.TorusGeometry(R * 0.8, R * 0.16, 8, 34), m, 0, 0, 0, w); add(new T.TorusGeometry(R * 0.4, R * 0.08, 8, 26), met(0xb08a3a), 0, 0, 0, w); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone(K, R * 0.14, [Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88, 0], [Math.cos(a + 0.24) * R * 1.24, Math.sin(a + 0.24) * R * 1.24, 0], m, w); } K.noSh(add(new T.CircleGeometry(R * 0.72, 30), glowM(0x7ab8ff, 0.22), 0, 0, 0, w)); anims.push(t => { w.rotation.z = t * 6; }); return { top: R * 2.4, ls: 4 }; }
    if (/^마도 폭탄$/.test(n)) { const R = Math.max(r, 12) * 0.72, m = met(0x3a3440), y = R * 1.35, b = grp(K, 0, y, 0); add(new T.SphereGeometry(R, 20, 14), m, 0, 0, 0, b); for (let i = 0; i < 14; i++) { const u = Math.acos(1 - 2 * (i + 0.5) / 14), v = i * 2.4, d = [Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(u) * Math.sin(v)]; cone(K, R * 0.18, d.map(x => x * R * 0.92), d.map(x => x * R * 1.42), met(0x8a8a94), b); } const g = K.noSh(add(new T.TorusGeometry(R * 1.02, R * 0.09, 8, 30), glowM(0xff6a3a, 0.9), 0, 0, 0, b)); g.rotation.x = Math.PI / 2; anims.push(t => { g.scale.setScalar(1 + 0.04 * Math.sin(t * 7 + ph)); }); return { top: R * 2.9, ls: 4 }; }
    if (/^기괴한 말뚝$/.test(n)) { const q = Math.max(r, 7) / 7, m = S(0x3a2430, { roughness: 0.7 }), y = 15 * q; cone(K, 2.2 * q, [0, y, 0], [0, 0, 0], m); add(new T.CylinderGeometry(3.4 * q, 2.2 * q, 2 * q, 8), m, 0, y + 0.8 * q, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; cone(K, 0.7 * q, [Math.cos(a) * 2.6 * q, y + 1 * q, Math.sin(a) * 2.6 * q], [Math.cos(a) * 5 * q, y + 4 * q, Math.sin(a) * 5 * q], m); } K.noSh(add(new T.SphereGeometry(1.4 * q, 12, 9), lit(0xa040d0, 1), 0, y + 2.6 * q, 0)); return { top: 20 * q, ls: 4 }; }
    if (/^메가 그래비톤$/.test(n)) { const R = Math.max(r, 11) * 0.7, y = R * 1.8, c = add(new T.SphereGeometry(R, 22, 16), new T.MeshStandardMaterial({ color: 0x1a0a34, emissive: 0x3a1080, emissiveIntensity: 0.7, roughness: 0.3 }), 0, y, 0), h = K.noSh(add(new T.SphereGeometry(R * 1.3, 18, 12), glowM(0x8a4aff, 0.28), 0, y, 0)), a = add(new T.TorusGeometry(R * 1.55, R * 0.08, 6, 34), glowM(0xb890ff, 0.8), 0, y, 0); a.castShadow = false; anims.push(t => { h.scale.setScalar(1 + 0.1 * Math.sin(t * 3 + ph)); a.rotation.set(1.2 + 0.2 * Math.sin(t), t * 0.8, 0); void c; }); return { top: R * 3.6, ls: 4 }; }
    if (/^아니마의 발톱$/.test(n)) { const q = Math.max(r, 9) / 9, m = S(0x3a1c1c, { roughness: 0.6 }), b = S(0xc8b8a0, { roughness: 0.4 }); [-1, 0, 1].forEach(i => { K.chain([[i * 3 * q, 0, -3 * q], [i * 3.6 * q, 8 * q, -2 * q], [i * 3.2 * q, 12 * q, 2 * q]], 1.6 * q, 1 * q, m); cone(K, 1.2 * q, [i * 3.2 * q, 12 * q, 2 * q], [i * 2.4 * q, 8 * q, 7.4 * q], b); }); return { top: 15 * q, ls: 4 }; }
    if (/^바브일 군견$/.test(n)) { const q = r / 9, m = met(0x5a4a40), B0 = quad(K, { k: q, m, hm: S(0xe0d8c8) }), h = grp(K, 0, 12.4 * q, 6.6 * q); void B0; cyl(K, 2 * q, 1.5 * q, [0, 10.4 * q, 3.4 * q], [0, 12.6 * q, 6 * q], m); add(new T.SphereGeometry(1.9 * q, 12, 9), m, 0, 0, 0, h); add(new T.BoxGeometry(1.7 * q, 1.3 * q, 3 * q), met(0x8a2a30), 0, -0.4 * q, 2 * q, h); [-1, 1].forEach(sx => { cone(K, 0.7 * q, [sx * 1 * q, 1.2 * q, -0.4 * q], [sx * 1.4 * q, 3.4 * q, -0.8 * q], m, h); K.noSh(add(new T.SphereGeometry(0.3 * q, 8, 6), eyeM(0xff5a3a), sx * 0.8 * q, 0.5 * q, 1.5 * q, h)); }); K.beast(); return { top: 17 * q }; }
    if (/^바브일 (슬래셔|니므롯|콜로서스)$/.test(n)) { const big = /콜로서스/.test(n), q = r / 8, m = met(big ? 0x6a7686 : /슬래셔/.test(n) ? 0x8a94a4 : 0x8a7a62), d = met(0x343842); add(new T.BoxGeometry(6 * q, 6 * q, 4.6 * q), m, 0, 11.6 * q, 0); add(new T.SphereGeometry(1.9 * q, 14, 10), d, 0, 15.6 * q, 0.8 * q); K.noSh(add(new T.BoxGeometry(2.2 * q, 0.5 * q, 0.4 * q), eyeM(0xff5a3a), 0, 15.7 * q, 2.6 * q));
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(2 * q, 12, 9), m, sx * 4.2 * q, 13.6 * q, 0); cyl(K, 1 * q, 0.9 * q, [sx * 4.4 * q, 13 * q, 0], [sx * 5.2 * q, 8.6 * q, 1.4 * q], d); const e = [sx * 5.2 * q, 8.6 * q, 1.4 * q]; if (/슬래셔/.test(n)) { const bl = add(new T.BoxGeometry(0.4 * q, 2 * q, 9 * q), met(0xd8dce8, 0.2), e[0], e[1], e[2] + 4.6 * q); void bl; } else if (big) add(new T.SphereGeometry(1.8 * q, 12, 9), m, ...e); else cyl(K, 1 * q, 0.9 * q, e, [e[0], e[1], e[2] + 6 * q], d); cyl(K, 1.2 * q, 1 * q, [sx * 1.8 * q, 8.6 * q, 0], [sx * 2.4 * q, 4.6 * q, 0.8 * q], d); cyl(K, 1.2 * q, 1.2 * q, [sx * 2.4 * q, 4.6 * q, 0.8 * q], [sx * 2.4 * q, 1 * q, 0], m); add(new T.BoxGeometry(2.4 * q, 1.2 * q, 3.6 * q), d, sx * 2.4 * q, 0.6 * q, 0.6 * q); }); K.beast(); return { top: 18 * q }; }
    // ── 바나스파티
    if (/^종말의 강탈자$/.test(n)) { // 검붉은 큰 사람 꼴: 목 없는 머리에 큰 입과 혀 · 부푼 어깨 · 무릎까지 오는 긴 팔 · 가는 다리
      const q = r / 7, m = sm(0x7a3038), d = sm(0x4a2430), bl = sm(0x3a3a5a), P = (x, y, z) => [x * q, y * q, z * q];
      add(new T.SphereGeometry(4.2 * q, 20, 14), m, 0, 17 * q, 0.4 * q).scale.set(1.2, 0.95, 0.85); cyl(K, 2.6 * q, 1.4 * q, P(0, 15, 0.2), P(0, 10.4, 0), bl); add(new T.SphereGeometry(1.9 * q, 14, 10), d, 0, 9.8 * q, 0);
      const h = grp(K, 0, 20 * q, 1.8 * q); add(new T.SphereGeometry(2.6 * q, 18, 14), m, 0, 0, 0, h).scale.set(1.15, 0.8, 1.05); add(new T.SphereGeometry(1.7 * q, 14, 10), S(0x1a0a10), 0, -1 * q, 1.5 * q, h).scale.set(1.1, 0.7, 0.8);
      for (let i = 0; i < 7; i++) cone(K, 0.2 * q, [(i - 3) * 0.5 * q, -0.5 * q, 2.9 * q], [(i - 3) * 0.48 * q, -1.2 * q, 3 * q], sm(0xe8dcc8), h); K.chain([[0, -1.2 * q, 2.4 * q], [0, -2.4 * q, 3.4 * q], [0.2 * q, -4 * q, 3.2 * q]], 0.6 * q, 0.2 * q, sm(0xb060a0), h);
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(2.7 * q, 14, 10), m, sx * 4.9 * q, 18 * q, 0); cyl(K, 1.7 * q, 1.2 * q, P(sx * 5.4, 17, 0), P(sx * 6.9, 11.6, 0.4), m); add(new T.SphereGeometry(1.5 * q, 12, 9), d, sx * 6.9 * q, 11.4 * q, 0.4 * q); cyl(K, 1.3 * q, 0.9 * q, P(sx * 6.9, 11.4, 0.4), P(sx * 6.7, 5.8, 2), d);
        for (let i = 0; i < 4; i++) cone(K, 0.35 * q, P(sx * (6.1 + i * 0.4), 5.8, 2 + (i % 2) * 0.4), P(sx * (5.9 + i * 0.55), 2.4, 3.2), sm(0x2a161c)); cyl(K, 1.5 * q, 0.9 * q, P(sx * 1.4, 9.4, 0), P(sx * 2.4, 5, 0.9), m); cyl(K, 0.9 * q, 0.6 * q, P(sx * 2.4, 5, 0.9), P(sx * 2.8, 0.8, -0.2), d); add(new T.BoxGeometry(1.6 * q, 0.8 * q, 3 * q), d, sx * 2.9 * q, 0.4 * q, 0.6 * q); });
      anims.push(t => { h.rotation.x = Math.sin(t * 1.6) * 0.08; }); K.beast(); return { top: 23 * q, ls: 5 }; }
    if (/^종말의 파괴자$/.test(n)) { // 넓게 벌어진 날개 같은 살막 · 테두리 뿔 · 위아래 두 입 · 발톱 다리 넷
      const q = r / 9, m = sm(0x7a2e28, { side: T.DoubleSide }), d = sm(0x3a2a30), bo = sm(0xd8c0a0), P = (x, y, z) => [x * q, y * q, z * q]; add(new T.SphereGeometry(4.6 * q, 20, 14), m, 0, 9.4 * q, 0).scale.set(0.95, 1.4, 0.8); add(new T.SphereGeometry(2.4 * q, 16, 12), m, 0, 15.6 * q, 1.4 * q).scale.set(1.1, 0.85, 1);
      [[14.4, 3.3, 1.5], [7.4, 3.5, 1.9]].forEach(([y, z, w]) => { add(new T.SphereGeometry(w * q, 14, 10), S(0x1a0a0c), 0, y * q, z * q).scale.set(1, 0.6, 0.4); for (let i = 0; i < 7; i++) { const x = (i - 3) * w * 0.27; cone(K, 0.2 * q, P(x, y + 0.7, z + 0.5), P(x, y, z + 0.7), bo); cone(K, 0.2 * q, P(x, y - 0.8, z + 0.5), P(x, y - 0.15, z + 0.7), bo); } });
      [-1, 1].forEach(sx => { const g = new T.BufferGeometry(), e = [[2, 13, 0], [5, 17.5, -0.6], [9, 20.6, -1.2], [11.6, 17.4, -0.8], [12, 13.4, -0.4], [9.6, 9.6, 0.4], [4, 7, 0.6]], v = []; for (let i = 1; i < e.length - 1; i++) [e[0], e[i], e[i + 1]].forEach(c => v.push(sx * c[0] * q, c[1] * q, c[2] * q)); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); add(g, m, 0, 0, 0);
        [[5, 17.5], [7.4, 19.4], [9, 20.6], [10.6, 18.8], [11.6, 17.4], [12, 14.4]].forEach(([x, y], i) => cone(K, 0.5 * q, P(sx * x, y, -0.8), P(sx * (x + 0.6 + i * 0.5), y + 3.4 - i * 0.6, 0.4), bo));
        [0, 1].forEach(i => { const a = P(sx * (3 + i * 1.4), 8 - i, i ? -1.6 : 1.6), b = P(sx * (6 + i * 2.4), 9 - i * 0.6, i ? -2.6 : 2.8), c = P(sx * (6.6 + i * 3), 4, i ? -3 : 3.6); cyl(K, 1 * q, 0.8 * q, a, b, d); cyl(K, 0.9 * q, 0.7 * q, b, c, d); cone(K, 0.75 * q, c, P(sx * (6.2 + i * 2.8), 0, i ? -2.6 : 4.4), bo); }); }); K.beast(); return { top: 21.5 * q, ls: 6 }; }
    if (/^스바르바누$/.test(n)) { // 눈이 여럿인 주황빛 큰 용: 큰 턱 · 뿔 · 붉은 날개 · 긴 똬리 몸
      const q = r / 11, m = sm(0xb0622a), d = sm(0x7a3a1c), wg = sm(0x8a1e22, { side: T.DoubleSide }), bo = sm(0xe0c090), P = (x, y, z) => [x * q, y * q, z * q], pts = []; for (let i = 0; i <= 26; i++) { const a = i * 0.42, R = 8.4 - i * 0.12; pts.push(P(Math.sin(a) * R, 2.2 + i * 0.14, -Math.cos(a) * R)); }
      K.chain(pts, 1.1 * q, 2.4 * q, m); K.chain([pts[26], P(1, 9, -2.4), P(0, 14, -1.2), P(0, 18.4, 1)], 2.4 * q, 2.6 * q, m);
      const h = grp(K, 0, 19.4 * q, 2 * q); add(new T.SphereGeometry(3 * q, 18, 14), m, 0, 0.6 * q, 0, h).scale.set(1.15, 0.9, 1.15); const up = add(new T.BoxGeometry(3.6 * q, 1.5 * q, 4.6 * q), m, 0, 0.2 * q, 3.6 * q, h); void up; const jw = grp(K, 0, -1.2 * q, 1.2 * q, h); add(new T.BoxGeometry(3.2 * q, 0.9 * q, 4.4 * q), d, 0, -0.9 * q, 2 * q, jw); jw.rotation.x = 0.35;
      for (let i = 0; i < 5; i++) [-1, 1].forEach(sx => { cone(K, 0.25 * q, [sx * 1.5 * q, -0.5 * q, (1.8 + i * 0.9) * q], [sx * 1.5 * q, -1.5 * q, (1.8 + i * 0.9) * q], bo, h); cone(K, 0.22 * q, [sx * 1.3 * q, -0.5 * q, (0.4 + i * 0.8) * q], [sx * 1.3 * q, 0.4 * q, (0.4 + i * 0.8) * q], bo, jw); });
      [[1.6, 1.8, 2], [2.5, 1, 1.6], [2.2, 2.4, 0.9]].forEach(([x, y, z], i) => [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry((0.5 - i * 0.08) * q, 10, 8), eyeM(0xff3040), sx * x * q, y * q, z * q, h)))); K.noSh(add(new T.SphereGeometry(0.5 * q, 10, 8), eyeM(0xff3040), 0, 2.5 * q, 2 * q, h));
      [-1, 1].forEach(sx => { K.chain([[sx * 1.4 * q, 2.8 * q, -0.4 * q], [sx * 2.6 * q, 5.4 * q, -1.6 * q], [sx * 2.2 * q, 8 * q, -1.4 * q]], 0.7 * q, 0.15 * q, bo, h); const w = grp(K, sx * 1.6 * q, 15 * q, -1.4 * q), v = [], e = [[0, 0], [4, 7], [10, 9.4], [15.4, 6.4], [13, 2.4], [9.6, 1.6], [6.4, -1.4], [3, -1.6]]; for (let i = 1; i < e.length - 1; i++) [e[0], e[i], e[i + 1]].forEach(c => v.push(sx * c[0] * q, c[1] * q, -c[0] * 0.18 * q)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); add(g, wg, 0, 0, 0, w); K.chain([[0, 0, 0], [sx * 4 * q, 7 * q, -0.7 * q], [sx * 10 * q, 9.4 * q, -1.8 * q], [sx * 15.4 * q, 6.4 * q, -2.8 * q]], 0.6 * q, 0.2 * q, d, w); anims.push(t => { w.rotation.z = sx * Math.sin(t * 1.4) * 0.12; }); });
      K.beast(); return { top: 28 * q, ls: 6 }; }
    if (/^(열린|닫힌) 입$/.test(n)) { const q = Math.max(r, 9) / 9, op = /열린/.test(n), li = sm(op ? 0xb03048 : 0x8a7a88), g = grp(K, 0, 1.2 * q, 0); add(new T.CylinderGeometry(8.6 * q, 9.4 * q, 1.4 * q, 26), sm(op ? 0x5a2430 : 0x4a4452), 0, -0.6 * q, 0, g).scale.set(1, 1, 0.72);
      if (op) { add(new T.CylinderGeometry(6.4 * q, 6.4 * q, 0.5 * q, 24), S(0x14060a), 0, 0.3 * q, 0, g).scale.set(1, 1, 0.62); const l = add(new T.TorusGeometry(6.8 * q, 1.2 * q, 10, 32), li, 0, 0.6 * q, 0, g); l.rotation.x = Math.PI / 2; l.scale.set(1, 0.66, 1); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a) * 0.66; cone(K, 0.7 * q, [x * 6 * q, 0.9 * q, z * 6 * q], [x * 4.6 * q, 3.2 * q, z * 4.6 * q], sm(0xf0e6d4), g); } const to = add(new T.SphereGeometry(2.6 * q, 14, 10), lit(0xe0508a, 0.35), 0, 0.8 * q, 1.2 * q, g); to.scale.set(1, 0.5, 1.2); anims.push(t => { to.position.y = (0.8 + Math.abs(Math.sin(t * 5)) * 1.2) * q; }); }
      else { [-1, 1].forEach(sz => { const l = add(new T.SphereGeometry(6.6 * q, 20, 10), li, 0, 0.5 * q, sz * 1.3 * q, g); l.scale.set(1, 0.24, 0.28); }); add(new T.BoxGeometry(12 * q, 0.3 * q, 0.4 * q), S(0x2a2430), 0, 1.7 * q, 0, g); }
      return { top: 4.5 * q, ls: 4 }; }
    if (/^기분 나쁜 물거품$/.test(n)) { const R = Math.max(r, 11) * 0.95, w = new T.MeshStandardMaterial({ color: 0x58b0f0, emissive: 0x1a60b0, emissiveIntensity: 0.4, roughness: 0.1, transparent: true, opacity: 0.38, depthWrite: false }), b = K.noSh(add(new T.SphereGeometry(R, 24, 16), w, 0, R * 1.0, 0)); [0, 1, 2, 3].forEach(i => K.noSh(add(new T.SphereGeometry(R * 0.13, 8, 6), lit(0xc8ecff, 0.5), Math.cos(i * 1.7) * R * 0.6, R * (0.6 + i * 0.28), Math.sin(i * 1.7) * R * 0.6))); anims.push(t => { b.scale.set(1 + Math.sin(t * 2 + ph) * 0.04, 1 - Math.sin(t * 2 + ph) * 0.04, 1); }); return { top: R * 2.1, ls: 4 }; }
    if (/^날아오는 유성$/.test(n)) { const R = Math.max(r, 12) * 0.62, y = R * 1.25, g = grp(K, 0, y, 0); add(new T.IcosahedronGeometry(R, 1), S(0x5a4038, { roughness: 0.9 }), 0, 0, 0, g); add(new T.IcosahedronGeometry(R * 0.6, 0), S(0x7a4a34, { roughness: 0.9 }), R * 0.4, R * 0.4, R * 0.3, g); K.noSh(add(new T.SphereGeometry(R * 1.25, 16, 12), glowM(0xff7a30, 0.32), 0, 0, 0, g)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.noSh(cone(K, R * 0.3, [R * 0.7, y + Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6], [R * 2.6, y + Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9], glowM(0xffa040, 0.55))); } anims.push(t => { g.rotation.x = t * 2; }); return { top: y + R * 1.5, ls: 4 }; }
    if (/^종말의 (유린자|전율자)$/.test(n)) { // 네발 큰 야수
      const q = r / 9, m = sm(/유린자/.test(n) ? 0x7a3a34 : 0x54404e), bo = sm(0xd8c0a0), B0 = quad(K, { k: q, m, hm: bo }), h = grp(K, 0, 12.4 * q, 6.8 * q); void B0; cyl(K, 2.4 * q, 1.9 * q, [0, 10.4 * q, 3.4 * q], [0, 12.6 * q, 6 * q], m); add(new T.SphereGeometry(2.6 * q, 16, 12), m, 0, 0, 0.6 * q, h).scale.set(1.1, 0.95, 1.2); add(new T.SphereGeometry(1.7 * q, 12, 9), S(0x1a0a0c), 0, -0.8 * q, 2.8 * q, h).scale.set(1.1, 0.6, 0.7);
      for (let i = 0; i < 5; i++) cone(K, 0.22 * q, [(i - 2) * 0.6 * q, -0.1 * q, 3.6 * q], [(i - 2) * 0.6 * q, -1 * q, 3.8 * q], bo, h); [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.4 * q, 8, 6), eyeM(0xff4030), sx * 1.4 * q, 1 * q, 2.4 * q, h)); K.chain([[sx * 1.6 * q, 1.4 * q, 0], [sx * 3.6 * q, 3 * q, 0.6 * q], [sx * 3.8 * q, 5 * q, 2 * q]], 0.7 * q, 0.15 * q, bo, h); }); for (let i = 0; i < 4; i++) cone(K, 0.6 * q, [0, 12 * q, (3 - i * 2.4) * q], [0, 14.6 * q, (2 - i * 2.4) * q], bo); K.beast(); return { top: 18 * q, ls: 4 }; }
    if (/^종말의 (고해자|추격자|질주자)$/.test(n)) { // 두 발로 선 야수
      const q = r / 7.4, c = { '고해자': 0x8a4a5e, '추격자': 0x5a4656, '질주자': 0x8a3a36 }[n.slice(4)], m = sm(c), H = humanoid(K, { k: q, m, sk: m, tr: sm(0x3a2028), chest: sm(0x5a2a30), pad: 1.5 }), h = H.head; add(new T.SphereGeometry(1.9 * q, 14, 10), m, ...h).scale.set(1.2, 0.9, 1.1); add(new T.SphereGeometry(1.2 * q, 12, 9), S(0x1a0a0c), h[0], h[1] - 0.6 * q, h[2] + 1.4 * q).scale.set(1.1, 0.6, 0.6);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.32 * q, 8, 6), eyeM(0xff4030), h[0] + sx * 0.9 * q, h[1] + 0.6 * q, h[2] + 1.6 * q)); cone(K, 0.5 * q, [h[0] + sx * 1.4 * q, h[1] + 1 * q, h[2]], [h[0] + sx * 2.8 * q, h[1] + 3.4 * q, h[2] - 0.6 * q], sm(0xd8c0a0)); }); H.hands.forEach(e => [-1, 0, 1].forEach(i => cone(K, 0.28 * q, [e[0] + i * 0.4 * q, e[1], e[2] + 0.2 * q], [e[0] + i * 0.7 * q, e[1] - 1.8 * q, e[2] + 1.2 * q], sm(0xd8c0a0)))); K.beast(); return { top: h[1] + 4 * q, ls: 4 }; }
    // ── 휘페르보레아 조물원
    if (/^뤼사$/.test(n)) { // 잿빛 털 야수 거인: 갈기 · 어깨 가시털 · 초승달 큰 도끼
      const q = r / 7.4, m = sm(0x8a909a), fu = sm(0xc4ccd6), d = sm(0x4a4e58), P = (x, y, z) => [x * q, y * q, z * q]; add(new T.SphereGeometry(4.6 * q, 20, 14), m, 0, 13.4 * q, 0).scale.set(1.15, 1, 0.9); cyl(K, 3.2 * q, 2.8 * q, P(0, 12, 0), P(0, 7.6, 0), m); add(new T.CylinderGeometry(3 * q, 3.4 * q, 2 * q, 14), d, 0, 7.4 * q, 0);
      const h = grp(K, 0, 17.4 * q, 2.6 * q); add(new T.SphereGeometry(2.4 * q, 16, 12), m, 0, 0, 0, h); add(new T.BoxGeometry(2 * q, 1.3 * q, 2 * q), m, 0, -0.6 * q, 2 * q, h); for (let i = 0; i < 4; i++) cone(K, 0.18 * q, [(i - 1.5) * 0.5 * q, -0.8 * q, 3 * q], [(i - 1.5) * 0.5 * q, -1.6 * q, 3.1 * q], sm(0xf0ece0), h); [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.34 * q, 8, 6), eyeM(0x9adcff), sx * 1 * q, 0.6 * q, 2 * q, h)); cone(K, 0.6 * q, [sx * 1.4 * q, 1.6 * q, 0], [sx * 2.2 * q, 3.8 * q, -0.4 * q], fu, h); });
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cone(K, 0.8 * q, [Math.cos(a) * 1.8 * q, Math.sin(a) * 1.8 * q, -0.3 * q], [Math.cos(a) * 4 * q, Math.sin(a) * 4 * q, -1.2 * q], fu, h); }
      [-1, 1].forEach(sx => { add(new T.SphereGeometry(2.6 * q, 14, 10), m, sx * 5.4 * q, 15.6 * q, 0); for (let i = 0; i < 6; i++) cone(K, 0.8 * q, P(sx * (4.4 + i * 0.5), 16.8, (i - 2.5) * 0.7), P(sx * (6 + i * 0.7), 21 - i * 0.7, (i - 2.5) * 1.1), fu); const hd = P(sx * 6.6, 6.6, 3.4); cyl(K, 1.8 * q, 1.5 * q, P(sx * 5.8, 15, 0), P(sx * 6.8, 10.6, 0.8), m); cyl(K, 1.7 * q, 1.5 * q, P(sx * 6.8, 10.6, 0.8), hd, fu); add(new T.SphereGeometry(1.6 * q, 12, 9), d, ...hd); cyl(K, 2 * q, 1.4 * q, P(sx * 2, 7, 0), P(sx * 3.2, 3.6, 1.2), m); cyl(K, 1.3 * q, 1.1 * q, P(sx * 3.2, 3.6, 1.2), P(sx * 3.2, 0.8, -0.2), m); add(new T.BoxGeometry(2.4 * q, 1 * q, 3.4 * q), d, sx * 3.2 * q, 0.5 * q, 0.7 * q); });
      const ax = grp(K, 6.6 * q, 6.6 * q, 3.4 * q); cyl(K, 0.4 * q, 0.4 * q, [0, 3 * q, -2 * q], [1 * q, -4 * q, 5.6 * q], sm(0x3a3a44), ax); const bl = add(new T.TorusGeometry(3.4 * q, 1.1 * q, 6, 22, Math.PI * 1.25), met(0x5a6070, 0.3), 1.2 * q, -3.2 * q, 6.4 * q, ax); bl.scale.z = 0.35; bl.rotation.set(0.5, 0.8, 2.6); K.beast(); return { top: 22.5 * q, ls: 5 }; }
    if (/^라돈 왕$/.test(n)) { // 목이 긴 머리 셋 · 누런 비늘 · 두 다리 · 붉은 입
      const q = r / 7.6, m = sm(0x9a8a44), be = sm(0xc8b878), d = sm(0x5a4a34), rd = sm(0xd8603a), P = (x, y, z) => [x * q, y * q, z * q]; add(new T.SphereGeometry(4.4 * q, 20, 14), m, 0, 10.8 * q, 0).scale.set(1.1, 1.05, 0.85); add(new T.SphereGeometry(3.6 * q, 16, 12), be, 0, 10.4 * q, 1.2 * q).scale.set(0.95, 1.05, 0.8);
      [[-1, -7.4, 19, 2.6], [0, 0, 23, 1.6], [1, 7.4, 19, 2.6]].forEach(([sx, hx, hy, hz], j) => { const h = grp(K, hx * q, hy * q, hz * q); K.chain([P(sx * 2.4, 13.4, 0), P(sx * 4.8, 15.6, -0.6), P(hx * 0.95, hy - 3, 0), P(hx, hy, hz)], 1.9 * q, 1.4 * q, m); add(new T.SphereGeometry(1.9 * q, 16, 12), m, 0, 0.2 * q, 0, h).scale.set(1.05, 0.85, 1.2); add(new T.SphereGeometry(1.35 * q, 14, 10), rd, 0, 0, 1.6 * q, h).scale.set(1.15, 0.7, 0.9); K.noSh(add(new T.SphereGeometry(0.7 * q, 10, 8), lit(0xff8030, 0.8), 0, 0, 2.3 * q, h)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(K, 0.2 * q, [Math.cos(a) * 1.3 * q, Math.sin(a) * 0.8 * q, 2.4 * q], [Math.cos(a) * 1 * q, Math.sin(a) * 0.55 * q, 3.4 * q], sm(0xf0e8d0), h); } h.rotation.y = sx * 0.35; anims.push(t => { h.rotation.x = Math.sin(t * 1.7 + j * 2) * 0.12; }); });
      [-1, 1].forEach(sx => { const hd = P(sx * 6, 6, 3.4); cyl(K, 1.5 * q, 1.2 * q, P(sx * 4, 11.6, 0.4), P(sx * 6.4, 8.8, 0.6), m); cyl(K, 1.2 * q, 0.9 * q, P(sx * 6.4, 8.8, 0.6), hd, d); for (let i = 0; i < 3; i++) cone(K, 0.35 * q, hd, P(sx * (5.2 + i * 0.7), 3.4, 4.8), sm(0x2a2420)); cyl(K, 2 * q, 1.4 * q, P(sx * 2, 8, 0), P(sx * 3.4, 4.2, 1.4), m); cyl(K, 1.2 * q, 0.9 * q, P(sx * 3.4, 4.2, 1.4), P(sx * 3, 0.8, -0.4), m); for (let i = 0; i < 3; i++) cone(K, 0.5 * q, P(sx * 3, 0.7, 0.2), P(sx * (2.2 + i * 0.9), 0.2, 3), d); });
      K.chain([P(0, 8.4, -2.6), P(1.4, 4.6, -6), P(4.4, 3, -8.4), P(6.4, 5, -9.4)], 1.4 * q, 0.5 * q, m); K.beast(); return { top: 26.5 * q, ls: 6 }; }
    if (/^헤르메스$/.test(n)) { // 큰 관을 쓴 떠 있는 옷자락: 금빛 탈 · 뱀 감긴 지팡이 · 푸른 날개깃 · 초록 덩굴 · 긴 등뼈 팔 둘
      const q = r / 7.2, ro = sm(0x24384a), te = sm(0x3a8a8a), gd = met(0xd0a848), gr = sm(0x5ac0a0), bo = sm(0xb8d8d0), P = (x, y, z) => [x * q, y * q, z * q], g = grp(K, 0, 1.4 * q, 0);
      add(new T.CylinderGeometry(1.8 * q, 5 * q, 9.4 * q, 18), ro, 0, 6.4 * q, 0, g); add(new T.CylinderGeometry(1.6 * q, 3.4 * q, 7 * q, 14, 1, true), sm(0xd8b85a, { side: T.DoubleSide }), 0, 6.8 * q, 0.9 * q, g).scale.set(0.9, 1, 1); add(new T.SphereGeometry(2.6 * q, 18, 14), ro, 0, 12.6 * q, 0, g).scale.set(1.3, 1, 0.9); add(new T.TorusGeometry(2.4 * q, 0.5 * q, 8, 24), gd, 0, 14 * q, 0, g).rotation.x = Math.PI / 2;
      add(new T.SphereGeometry(1.7 * q, 16, 12), gd, 0, 16.2 * q, 0.6 * q, g).scale.set(0.9, 1.15, 0.95); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.3 * q, 8, 6), eyeM(0x7affe0), sx * 0.65 * q, 16.5 * q, 2.1 * q, g))); for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; cone(K, 0.55 * q, [u * 2 * q, 17.4 * q, -0.4 * q], [u * 4.2 * q, (22.6 - Math.abs(u) * 3) * q, -1 * q], i % 2 ? gd : sm(0x3a6ab0), g); }
      [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) { const w = cone(K, 1 * q, [sx * 2.6 * q, (13 - i * 0.5) * q, -1.2 * q], [sx * (6.4 - i * 0.7) * q, (16.4 - i * 3) * q, -3 * q], sm(i % 2 ? 0x2a4a80 : 0x3a6ab0), g); w.scale.z = 0.4; }
        const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([sx * (2.4 + 8.6 * Math.sin(u * 2.2)) * q, (14 - 11.4 * u + 2 * Math.sin(u * 3)) * q, (1 + u * 3) * q]); } K.chain(pts, 0.35 * q, 0.18 * q, bo, g); pts.forEach((e, i) => { if (i) cone(K, 0.3 * q, e, [e[0] + sx * 1.1 * q, e[1] + 0.5 * q, e[2]], bo, g); }); });
      for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.8; K.chain([[x * 0.6 * q, 12 * q, 2.2 * q], [(x * 1.6 + Math.sin(i * 2) * 0.8) * q, 8 * q, 3.4 * q], [(x * 1.2 - Math.sin(i * 2) * 0.9) * q, 4 * q, 3.8 * q], [x * 0.8 * q, 0.4 * q, 3 * q]], 0.18 * q, 0.1 * q, gr, g); }
      const s0 = [-7.4 * q, 1 * q, 3 * q], s1 = [-5.8 * q, 23.4 * q, 1.6 * q]; cyl(K, 0.3 * q, 0.3 * q, s0, s1, met(0x4a6ac0), g); for (let i = 0; i < 2; i++) { const pts = []; for (let j = 0; j <= 14; j++) { const u = j / 14, a = u * 9 + i * Math.PI; pts.push([(-6.4 + u * 0.5 + Math.cos(a) * 0.8) * q, (14.6 + u * 7.4) * q, (2.2 - u * 0.5 + Math.sin(a) * 0.8) * q]); } K.chain(pts, 0.24 * q, 0.2 * q, gd, g); } [-1, 1].forEach(sx => { const w = cone(K, 0.9 * q, [-5.8 * q, 23 * q, 1.6 * q], [(-5.8 + sx * 3.4) * q, 24.6 * q, 1.2 * q], te, g); w.scale.z = 0.4; });
      anims.push(t => { g.position.y = (1.4 + Math.sin(t * 1.4) * 0.5) * q; }); K.beast(); return { top: 27 * q, ls: 5 }; }
    if (/^눈 구덩이$/.test(n)) { const R = Math.max(r, 10), w = sm(0xe8f2fa), t0 = add(new T.TorusGeometry(R * 0.95, R * 0.24, 10, 30), w, 0, R * 0.08, 0); t0.rotation.x = Math.PI / 2; add(new T.CylinderGeometry(R * 0.85, R * 0.85, 0.3, 26), sm(0x6a88a0), 0, 0.3, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new T.SphereGeometry(R * 0.2, 10, 8), w, Math.cos(a) * R, R * 0.14, Math.sin(a) * R); } return { top: R * 0.6, ls: 4 }; }
    if (/^얼음기둥$/.test(n)) { const q = Math.max(r, 9) / 9, ic = new T.MeshStandardMaterial({ color: 0xa8e0fa, emissive: 0x3a8ac0, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.9, flatShading: true }); add(new T.ConeGeometry(3.6 * q, 20 * q, 6), ic, 0, 10 * q, 0); [[-3, 1, 9, 1.8], [3, -1, 11, 2], [0.6, 3, 7, 1.6]].forEach(([x, z, h, w]) => add(new T.ConeGeometry(w * q, h * q, 5), ic, x * q, h / 2 * q, z * q)); return { top: 21 * q, ls: 4 }; }
    if (/^연소 구체$/.test(n)) { const R = Math.max(r, 9) * 0.75, y = R * 1.9, c = K.noSh(add(new T.SphereGeometry(R, 20, 14), lit(0xff6a20, 0.9), 0, y, 0)), h = K.noSh(add(new T.SphereGeometry(R * 1.4, 16, 12), glowM(0xffa040, 0.28), 0, y, 0)); void c; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.noSh(cone(K, R * 0.3, [Math.cos(a) * R * 0.7, y + R * 0.4, Math.sin(a) * R * 0.7], [Math.cos(a) * R * 0.4, y + R * 2, Math.sin(a) * R * 0.4], glowM(0xffb050, 0.6))); } anims.push(t => { h.scale.setScalar(1 + Math.sin(t * 4 + ph) * 0.08); }); return { top: y + R * 2.2, ls: 4 }; }
    if (/^케뤼케이온$/.test(n)) { const R = Math.max(r, 10) * 1.15, y = R * 1.35, g = grp(K, 0, y, 0), c = 0x4affb0; [0, Math.PI / 2].forEach(a => { const p = grp(K, 0, 0, 0, g); p.rotation.y = a; K.noSh(add(new T.PlaneGeometry(R * 1.7, R * 1.7), new T.MeshBasicMaterial({ color: 0x2ad090, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, p)); K.noSh(add(new T.TorusGeometry(R * 0.72, R * 0.07, 8, 28), lit(c, 0.8), 0, 0, 0, p)); K.noSh(add(new T.TorusGeometry(R * 0.36, R * 0.05, 8, 20), lit(c, 0.8), 0, 0, 0, p)); [-1, 1].forEach(s => { K.noSh(add(new T.BoxGeometry(R * 1.7, R * 0.07, R * 0.07), lit(c, 0.8), 0, s * R * 0.85, 0, p)); K.noSh(add(new T.BoxGeometry(R * 0.07, R * 1.7, R * 0.07), lit(c, 0.8), s * R * 0.85, 0, 0, p)); }); }); anims.push(t => { g.position.y = y + Math.sin(t * 2 + ph) * R * 0.08; }); return { top: y + R * 1.1, ls: 4 }; }
    if (/^(금 간|멀쩡한) 메테오$/.test(n)) { const R = Math.max(r, 12) * 1.05, br = /금/.test(n), g = grp(K, 0, R * 0.8, 0); add(new T.IcosahedronGeometry(R, 1), S(br ? 0x5a4a44 : 0x7a7280, { roughness: 0.92 }), 0, 0, 0, g).scale.set(1, 1.15, 1); add(new T.IcosahedronGeometry(R * 0.6, 0), S(br ? 0x4a3c38 : 0x686070, { roughness: 0.92 }), R * 0.5, -R * 0.3, R * 0.5, g); if (br) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, pts = [0, 1, 2, 3].map(j => { const u = -0.7 + j * 0.45, b = a + (j % 2 ? 0.22 : -0.12), c = Math.cos(u) * R * 1.04; return [Math.cos(b) * c, Math.sin(u) * R * 1.2, Math.sin(b) * c]; }); K.noSh(K.chain(pts, R * 0.06, R * 0.04, lit(0xffc030, 1), g) || g); } return { top: R * 2.1, ls: 4 }; }
    if (/^조물원 (사자|이리|표범|그륍스)$/.test(n)) { // 네발 창조 생물
      const w = n.slice(4), q = r / 9, c = { '사자': 0xc09a5a, '이리': 0x7a808c, '표범': 0x8a7250, '그륍스': 0xa87844 }[w], m = sm(c), B0 = quad(K, { k: q, m, hm: sm(0xe0d8c8) }), h = grp(K, 0, 13 * q, 6.8 * q); void B0; cyl(K, 2 * q, 1.6 * q, [0, 10.4 * q, 3.4 * q], [0, 13 * q, 6 * q], m); add(new T.SphereGeometry(2.1 * q, 16, 12), m, 0, 0, 0.4 * q, h); if (w === '그륍스') { cone(K, 1 * q, [0, -0.2 * q, 1.8 * q], [0, -1 * q, 4.6 * q], sm(0xe8b040), h); [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) { const f = cone(K, 1.3 * q, [sx * 2 * q, 11.6 * q, (1 - i) * q], [sx * (8.6 - i) * q, (18 - i * 2) * q, (-1 - i * 1.6) * q], sm(i % 2 ? 0xe8dcc0 : 0xc8a070)); f.scale.z = 0.35; } }); } else { add(new T.BoxGeometry(1.7 * q, 1.2 * q, 2.2 * q), m, 0, -0.5 * q, 2.4 * q, h); add(new T.SphereGeometry(0.4 * q, 8, 6), sm(0x2a2020), 0, -0.1 * q, 3.6 * q, h); }
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.32 * q, 8, 6), eyeM(0xffe070), sx * 1.1 * q, 0.5 * q, 1.9 * q, h)); cone(K, 0.6 * q, [sx * 1.2 * q, 1.4 * q, 0], [sx * 1.6 * q, 3.4 * q, -0.2 * q], m, h); }); if (w === '사자') for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cone(K, 0.8 * q, [Math.cos(a) * 1.6 * q, Math.sin(a) * 1.6 * q, -0.2 * q], [Math.cos(a) * 3.8 * q, Math.sin(a) * 3.8 * q, -1.2 * q], sm(0x8a4a2a), h); }
      if (w === '표범') for (let i = 0; i < 8; i++) add(new T.SphereGeometry(0.5 * q, 8, 6), sm(0x3a2c20), (i % 2 ? 1 : -1) * 2.3 * q, (9.6 + (i % 3)) * q, (3 - i * 0.9) * q); K.beast(); return { top: 18 * q, ls: 4 }; }
    return 0;
  });

  // ═════════ 효월 레이드 판데모니움 변옥편 3 · 4 (페넥스 · 양염조 · 화령조 · 염령조 · 헤스페로스 …)
  window.JamMD.raid(function pdn34(K, n) {
    const { T, add, S, glowM, eyeM, lit, anims, ph, r } = K, k = r / 8;
    const V = (x, y, z, q = 1) => [x * k * q, y * k * q, z * k * q];
    const mem = c => S(c, { side: T.DoubleSide, flatShading: false, roughness: 0.6 }), smooth = (c, ro) => S(c, { flatShading: false, roughness: ro == null ? 0.6 : ro });
    // 깃 날개: 검은 뼈대 + 붉은 깃(끝이 뾰족한 삼각 깃이 부채꼴로)
    const featherWing = (par, sx, x, y, z, L, up, fm, bm, q, n0) => { const w = grp(K, sx * x * k * q, y * k * q, z * k * q, par), tip = [sx * L * k * q, L * up * k * q, -L * 0.28 * k * q], mid = [sx * L * 0.52 * k * q, (L * up * 0.8 + 1.2) * k * q, -L * 0.06 * k * q];
      cyl(K, 0.62 * k * q, 0.45 * k * q, [0, 0, 0], mid, bm, w); cone(K, 0.45 * k * q, mid, tip, bm, w); cone(K, 0.22 * k * q, mid, [mid[0] - sx * 0.4 * k * q, mid[1] + 2 * k * q, mid[2] + 0.4 * k * q], bm, w);
      for (let i = 0; i < n0; i++) { const u = (i + 0.6) / n0, a = u < 0.52 ? [mid[0] * u / 0.52, mid[1] * u / 0.52, mid[2] * u / 0.52] : [mid[0] + (tip[0] - mid[0]) * (u - 0.52) / 0.48, mid[1] + (tip[1] - mid[1]) * (u - 0.52) / 0.48, mid[2] + (tip[2] - mid[2]) * (u - 0.52) / 0.48];
        const len = (L * 0.5 + L * 0.28 * Math.sin(u * 3)) * k * q, dx = sx * (0.12 + u * 0.72), dy = -(0.92 - u * 0.5), dl = Math.hypot(dx, dy); const b = [a[0] + dx / dl * len, a[1] + dy / dl * len, a[2] - len * 0.18];
        const f = stick(K, new T.ConeGeometry(L * 0.075 * k * q, D(a, b), 4), fm, a, b, w); f.scale.z = 0.25; f.castShadow = i % 2 === 0; }
      return w; };
    const fireM = (c, o) => { const m = glowM(c, o); m.blending = T.NormalBlending; return m; }; // 밝은 바닥에서도 보이게(더하기 섞기 안 씀)
    const flameOrb = (c, c2, R, y) => { const o = K.noSh(add(new T.SphereGeometry(R, 16, 12), lit(c, 0.95), 0, y, 0)), h = K.noSh(add(new T.SphereGeometry(R * 1.45, 16, 12), fireM(c2, 0.3), 0, y, 0)), t = K.noSh(add(new T.ConeGeometry(R * 0.75, R * 2, 9), fireM(c2, 0.7), 0, y + R * 1.3, 0)); anims.push(x => { const q = 1 + 0.12 * Math.sin(x * 7 + ph * 9); h.scale.setScalar(q); t.scale.set(1, q, 1); void o; }); return { top: y + R * 2.4 }; };
    const flames = (c, c2, R, H, m) => { const L = []; for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2, d = i ? R * 0.55 : 0, h = H * (i ? 0.62 + 0.12 * (i % 3) : 1); L.push(K.noSh(add(new T.ConeGeometry(R * (i ? 0.42 : 0.62), h, 9), fireM(i % 2 ? c2 : c, 0.78), Math.cos(a) * d, h / 2, Math.sin(a) * d))); } anims.push(t => L.forEach((f, i) => { const q = 1 + 0.18 * Math.sin(t * 8 + i * 1.9 + ph); f.scale.set(1, q, 1); f.position.y = f.geometry.parameters.height * q / 2; })); };

    // ── 변옥편 3: 페넥스 — 검은 몸 · 붉은 깃 날개 넷 · 머리 셋 · 긴 꼬리
    if (/^페넥스$/.test(n)) { const q = 1.75, bk = smooth(0x2a2024, 0.55), rd = mem(0xe02a22), dk = mem(0xa01418), gl = lit(0xff5a30, 0.9), b = grp(K, 0, 0, 0);
      const bd = add(new T.SphereGeometry(2.6 * k * q, 18, 12), bk, 0, 8.2 * k * q, 0, b); bd.scale.set(0.95, 1.05, 1.45); K.noSh(add(new T.SphereGeometry(0.8 * k * q, 12, 9), gl, 0, 7.6 * k * q, 3.4 * k * q, b));
      const hs = []; [[0, 0], [-1, 0.9], [1, 0.9]].forEach(([sx, o]) => { const h = grp(K, sx * 0.9 * k * q, 9.4 * k * q, 2 * k * q, b), e = [sx * 2.1, 3 - o, 4.4 - o * 0.5].map(v => v * k * q); K.chain([[0, 0, 0], [e[0] * 0.5, e[1] * 0.75, e[2] * 0.45], e], 1.05 * k * q, 0.75 * k * q, bk, h);
        const sk = add(new T.SphereGeometry(0.95 * k * q, 12, 9), bk, e[0], e[1], e[2] + 0.3 * k * q, h); sk.scale.set(0.8, 0.8, 1.2); cone(K, 0.5 * k * q, [e[0], e[1] - 0.05 * k * q, e[2] + 1 * k * q], [e[0], e[1] - 0.7 * k * q, e[2] + 3 * k * q], bk, h);
        [-1, 1].forEach(s2 => K.noSh(add(new T.SphereGeometry(0.2 * k * q, 6, 5), eyeM(0xff4030), e[0] + s2 * 0.55 * k * q, e[1] + 0.25 * k * q, e[2] + 0.95 * k * q, h)));
        for (let i = 0; i < 4; i++) cone(K, 0.24 * k * q, [e[0] * (0.4 + i * 0.17), e[1] * (0.55 + i * 0.14) + 0.6 * k * q, e[2] * (0.3 + i * 0.18)], [e[0] * (0.4 + i * 0.17), e[1] * (0.55 + i * 0.14) + 2 * k * q, e[2] * (0.3 + i * 0.18) - 1.4 * k * q], i % 2 ? bk : rd, h);
        for (let i = 0; i < 3; i++) { const f = add(new T.ConeGeometry(0.5 * k * q, 1.9 * k * q, 5), rd, e[0] * (0.45 + i * 0.2), e[1] * (0.6 + i * 0.12) - 1.2 * k * q, e[2] * (0.35 + i * 0.2), h); f.rotation.x = Math.PI; } hs.push([h, sx]); });
      const ws = []; [-1, 1].forEach(sx => { ws.push([featherWing(b, sx, 1.7, 9.6, -0.2, 9.6, 0.52, rd, bk, q, 11), sx, 0]); ws.push([featherWing(b, sx, 1.8, 8.2, -1.6, 7.6, 0.14, dk, bk, q, 9), sx, 1]); });
      [-1, 1].forEach(sx => { const hp = V(sx * 1.4, 6.6, -0.6, q), kn = V(sx * 1.9, 4, 0.8, q), ft = V(sx * 1.8, 0.7, 0.4, q); cyl(K, 0.9 * k * q, 0.5 * k * q, hp, kn, bk, b); cyl(K, 0.5 * k * q, 0.35 * k * q, kn, ft, bk, b); [-0.5, 0, 0.5].forEach(d => cone(K, 0.2 * k * q, [ft[0], ft[1], ft[2]], [ft[0] + d * 1.4 * k * q, 0.1 * k * q, ft[2] + 1.8 * k * q], bk, b)); });
      const tl = [-1, 0, 1].map(i => { const t = grp(K, 0, 7.6 * k * q, -3 * k * q, b); K.chain([[0, 0, 0], [i * 1.2 * k * q, -2.4 * k * q, -4 * k * q], [i * 2.6 * k * q, -3.6 * k * q, -8.6 * k * q]], 0.55 * k * q, 0.18 * k * q, bk, t); const f = add(new T.ConeGeometry(0.8 * k * q, 3 * k * q, 5), rd, i * 2.9 * k * q, -3.8 * k * q, -9.8 * k * q, t); f.rotation.x = -1.45; f.scale.z = 0.35; return t; });
      anims.push(t => { b.position.y = Math.sin(t * 1.4 + ph) * 0.35 * k; ws.forEach(([w, sx, i]) => { w.rotation.z = sx * (0.16 * Math.sin(t * 2 + ph + i * 0.7)); }); hs.forEach(([h, sx], i) => { h.rotation.y = 0.14 * Math.sin(t * 0.9 + i * 1.7 + ph); void sx; }); tl.forEach((x, i) => { x.rotation.y = 0.12 * Math.sin(t * 1.1 + i); }); });
      K.beast(); return { top: 17.5 * k * q, ls: 6 }; }
    // 양염조 — 불타는 새 / 염령조 — 보랏빛 그림자 새
    if (/^(양염조|염령조)$/.test(n)) { const sh = /염령조/.test(n), q = sh ? 2.6 : 1.65, bm = sh ? K.ghostM(0x7a4ae0) : smooth(0x6a1a10), fm = sh ? K.ghostM(0x9a6aff) : mem(0xff7a20), b = grp(K, 0, 6 * k * q, 0);
      const bd = add(new T.SphereGeometry(1.9 * k * q, 14, 10), bm, 0, 0, 0, b); bd.scale.set(0.85, 0.95, 1.5); K.chain([V(0, 0.8, 2, q), V(0, 2, 3, q), V(0, 2.8, 4, q)], 0.8 * k * q, 0.6 * k * q, bm, b); add(new T.SphereGeometry(0.85 * k * q, 12, 9), bm, 0, 3 * k * q, 4.3 * k * q, b); cone(K, 0.36 * k * q, V(0, 2.9, 5, q), V(0, 2.4, 6.7, q), smooth(sh ? 0xd0b0ff : 0xffc040), b);
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.2 * k * q, 6, 5), eyeM(sh ? 0xffffff : 0xffe060), sx * 0.5 * k * q, 3.3 * k * q, 4.8 * k * q, b)); const w = featherWing(b, sx, 1.1, 0.8, 0.2, 7, 0.45, fm, bm, q, 7); anims.push(t => { w.rotation.z = sx * 0.34 * Math.sin(t * 4 + ph); }); });
      for (let i = 0; i < 3; i++) { const f = stick(K, new T.ConeGeometry(0.55 * k * q, 6 * k * q, 5), fm, V((i - 1) * 0.4, 0, -2, q), V((i - 1) * 2, -1.4, -7.6, q), b); f.scale.z = 0.35; }
      const fl = K.noSh(add(new T.SphereGeometry(4 * k * q, 12, 9), fireM(sh ? 0x6a3aff : 0xff7a20, 0.12), 0, 0.4 * k * q, 0, b)); anims.push(t => { b.position.y = (6 + 0.5 * Math.sin(t * 2.2 + ph)) * k * q; fl.scale.setScalar(1 + 0.08 * Math.sin(t * 5)); }); K.beast(); return { top: 12.6 * k * q, ls: 4.6 }; }
    // 화령조 — 검은 구슬 몸 · 앞의 외눈 · 붉은 깃 다발 (보는 방향 = 눈)
    if (/^화령조$/.test(n)) { const q = 2.3, bk = smooth(0x241a20, 0.4), b = grp(K, 0, 7 * k * q, 0); const bd = add(new T.SphereGeometry(2.9 * k * q, 20, 14), bk, 0, 0, 0, b); bd.scale.set(1, 1.1, 1);
      const ey = K.noSh(add(new T.SphereGeometry(1.5 * k * q, 16, 12), lit(0xffb040, 1), 0, 0.2 * k * q, 1.9 * k * q, b)); add(new T.SphereGeometry(0.62 * k * q, 10, 8), eyeM(0x3a0808), 0, 0.2 * k * q, 3.1 * k * q, b); const L = [];
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, f = stick(K, new T.ConeGeometry(0.5 * k * q, 4.6 * k * q, 5), mem(i % 2 ? 0xff6a2a : 0xd02a20), [Math.cos(a) * 1.3 * k * q, -2 * k * q, Math.sin(a) * 1.3 * k * q], [Math.cos(a) * 1.9 * k * q, -6 * k * q, Math.sin(a) * 1.9 * k * q], b); L.push(f); }
      [-1, 0, 1].forEach(i => cone(K, 0.4 * k * q, [i * 1 * k * q, 2.4 * k * q, 0], [i * 2 * k * q, 5.2 * k * q, -1.6 * k * q], mem(0xd02a20), b)); anims.push(t => { b.position.y = (7 + 0.4 * Math.sin(t * 2 + ph)) * k * q; ey.scale.setScalar(1 + 0.06 * Math.sin(t * 4)); }); return { top: 13 * k * q, ls: 4.6 }; }
    if (/^어둠의 불꽃$/.test(n)) { flames(0x7a4aff, 0x3a1a8a, 4 * k * 2, 12 * k * 2, 6); K.noSh(add(new T.SphereGeometry(2.2 * k * 2, 14, 10), lit(0x2a1050, 0.8), 0, 3 * k * 2, 0)); return { top: 14 * k * 2, ls: 4.6 }; }
    if (/^영검의 불꽃$/.test(n)) { flames(0xffb040, 0xff6a1a, 4 * k * 3.2, 9 * k * 3.2, 7); return { top: 10 * k * 3.2, ls: 4.6 }; }
    if (/^어둠불꽃 회오리$/.test(n)) { const c = new T.Color(K.col == null ? 0xff6a3a : K.col).getHex(), H = 30, seg = []; for (let i = 0; i < 7; i++) { const u = i / 6, o = K.noSh(add(new T.TorusGeometry((1.4 + u * 5.4) * k, (0.55 + u * 0.35) * k, 7, 26), fireM(i % 2 ? 0xffb050 : 0xff5a20, 0.7), 0, (1.5 + u * H * 0.8) * 1, 0)); o.rotation.x = Math.PI / 2; seg.push(o); }
      const co = K.noSh(add(new T.CylinderGeometry(6.4 * k, 1.2 * k, H * 0.86, 18, 1, true), K.ghostM(0x6a2a20), 0, H * 0.43, 0)); anims.push(t => { seg.forEach((o, i) => { o.position.x = Math.sin(t * 3 + i * 0.9) * 0.6 * k; o.position.z = Math.cos(t * 3 + i * 0.9) * 0.6 * k; o.rotation.z = t * 4; }); co.rotation.y = t * 3; void c; }); return { top: H, ls: 4.6 }; }
    if (/^(작은|큰) 불꽃$/.test(n)) return flameOrb(0xff7a20, 0xffb050, r * (/큰/.test(n) ? 1.35 : 1.1), 14 + r);
    // ── 변옥편 4 전반: 헤스페로스 — 창백한 얼굴 · 뒤로 넘긴 흰 머리 · 금장 검은 코트 · 높은 붉은 깃 · 큰 붉은 망토 · 가는 붉은 칼
    if (/^헤스페로스$/.test(n)) { const q = 1.35, kq = k * q, bk = smooth(0x1c181c, 0.55), gd = S(0xc89040, { metalness: 0.55, roughness: 0.35, flatShading: false }), rd = mem(0xa0141c), sk = smooth(0xe4dde0, 0.7), wh = smooth(0xf2eee8, 0.7), red = lit(0xff3040, 0.9);
      const H = humanoid(K, { k: kq, m: bk, sk, tr: bk, chest: bk, hand: bk, pad: 1.2 }), h = H.head;
      const hair = add(new T.SphereGeometry(1.52 * kq, 16, 12), wh, h[0], h[1] + 0.22 * kq, h[2] - 0.32 * kq); hair.scale.set(0.98, 1, 1); [-1, 1].forEach(sx => { cone(K, 0.5 * kq, [sx * 1.05 * kq, h[1] + 0.5 * kq, h[2]], [sx * 1.5 * kq, h[1] - 3 * kq, h[2] + 0.5 * kq], wh); K.noSh(add(new T.SphereGeometry(0.17 * kq, 6, 5), eyeM(0xc02030), sx * 0.45 * kq, h[1] + 0.05 * kq, h[2] + 1.33 * kq)); });
      add(new T.ConeGeometry(0.95 * kq, 2 * kq, 6), wh, 0, 14.2 * kq, 1.7 * kq).rotation.x = Math.PI; // 흰 목 장식
      // 코트 자락 (앞이 트임 · 금 테두리)
      [-1, 1].forEach(sx => { for (let i = 0; i < 4; i++) { const a = sx * (0.42 + i * 0.72), t0 = [Math.sin(a) * 1.8 * kq, 9.2 * kq, Math.cos(a) * 1.8 * kq], t1 = [Math.sin(a) * 4 * kq, 1.8 * kq, Math.cos(a) * 3.7 * kq]; const p = stick(K, new T.CylinderGeometry(0.9 * kq, 1.75 * kq, D(t0, t1), 7), i === 0 ? bk : bk, t1, t0); p.scale.z = 0.3; p.rotateY(a); cone(K, 0.3 * kq, t1, [t1[0] * 1.12, t1[1] - 1.1 * kq, t1[2] * 1.12], gd); if (!i) cyl(K, 0.13 * kq, 0.13 * kq, [t0[0] * 0.75, t0[1], t0[2] * 1.12], [t1[0] * 0.75, t1[1], t1[2] * 1.12], gd); } });
      for (let i = 0; i < 4; i++) [-1, 1].forEach(sx => cyl(K, 0.12 * kq, 0.12 * kq, [sx * 0.2 * kq, (13.4 - i * 1.2) * kq, (2.3 - i * 0.08) * kq], [sx * 1.1 * kq, (13.7 - i * 1.2) * kq, 1.95 * kq], gd));
      // 어깨: 왼쪽 큰 금 견갑(뾰족) · 검은 깃털
      [-1, 1].forEach(sx => { const x = sx * 2.7 * kq; for (let i = 0; i < 3; i++) cone(K, (0.62 - i * 0.1) * kq, [x - sx * 0.3 * kq, (14.2 - i * 0.9) * kq, (0.4 - i * 0.3) * kq], [x + sx * (2.2 - i * 0.2) * kq, (17 - i * 1.7) * kq, (-0.2 - i * 0.3) * kq], gd); for (let i = 0; i < 6; i++) cone(K, 0.38 * kq, [sx * (1.2 + i * 0.3) * kq, 14.8 * kq, (-0.6 + (i % 2) * 0.7) * kq], [sx * (1.9 + i * 0.45) * kq, (16.4 - i * 0.2) * kq, (-1.4 + (i % 2) * 0.9) * kq], bk); });
      // 높은 깃 · 망토
      const cg = new T.CylinderGeometry(3.5 * kq, 1.9 * kq, 4.4 * kq, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76); add(cg, rd, 0, 16.4 * kq, -0.1 * kq);
      const cp = grp(K, 0, 14.6 * kq, -1.5 * kq), CG = new T.PlaneGeometry(14 * kq, 13.6 * kq, 12, 8), ps = CG.attributes.position; for (let i = 0; i < ps.count; i++) { const v = 0.5 - ps.getY(i) / (13.6 * kq), u = ps.getX(i) / (7 * kq); ps.setXYZ(i, u * (2.4 + v * 6.4) * kq, -v * 13 * kq * (1 - 0.18 * Math.abs(u) * v) - (Math.abs(Math.sin(u * 9)) * 0.9 * v * v) * kq, (-v * 5 + Math.abs(u) * v * 2.4 + Math.sin(u * 11) * 0.4 * v) * kq); } CG.computeVertexNormals(); add(CG, rd, 0, 0, 0, cp); anims.push(t => { cp.rotation.x = 0.06 * Math.sin(t * 1.3 + ph); cp.rotation.y = 0.05 * Math.sin(t * 0.8 + ph); });
      // 가는 붉은 칼
      const hd = H.hands[0], tp = [hd[0] - 6 * kq, 1.2 * kq, hd[2] + 6.4 * kq]; const bl = cyl(K, 0.26 * kq, 0.06 * kq, hd, tp, red); K.noSh(bl); cyl(K, 0.24 * kq, 0.24 * kq, hd, [hd[0] + 1.4 * kq, hd[1] + 1.6 * kq, hd[2] - 1.5 * kq], bk); cone(K, 0.3 * kq, [hd[0] - 1.1 * kq, hd[1], hd[2] - 0.5 * kq], [hd[0] + 1 * kq, hd[1] + 0.2 * kq, hd[2] + 1 * kq], gd);
      K.beast(); return { top: 20.5 * kq, ls: 6 }; }
    // ── 변옥편 4 후반: 헤스페로스 — 회색 근육 몸 · 검붉은 갑각 · 큰 깃 날개 넷 · 긴 발톱 · 흰 머리
    if (/^헤스페로스:후반$/.test(n)) { const q = 1.3, kq = k * q, gr = smooth(0x8c8890, 0.7), dk = smooth(0x3a1a1c, 0.5), rd = mem(0x9c1c20), tn = mem(0x8a6a48), wh = smooth(0xe8e4e0, 0.7), gl = lit(0xff3a3a, 0.9), b = grp(K, 0, 0, 0);
      const ch = add(new T.SphereGeometry(2.7 * kq, 16, 12), gr, 0, 13.2 * kq, 0.3 * kq, b); ch.scale.set(1.12, 0.95, 0.82); cyl(K, 2 * kq, 1.6 * kq, [0, 12.4 * kq, 0.2 * kq], [0, 8.6 * kq, 0], gr, b); const hp = add(new T.SphereGeometry(1.9 * kq, 12, 9), dk, 0, 8.4 * kq, 0, b); hp.scale.set(1.1, 0.8, 0.9);
      [-1, 1].forEach(sx => { const pc = add(new T.SphereGeometry(1.15 * kq, 10, 8), gr, sx * 1.15 * kq, 13.8 * kq, 2 * kq, b); pc.scale.set(1, 0.7, 0.5); for (let i = 0; i < 3; i++) cone(K, 0.4 * kq, [sx * (2.2 - i * 0.2) * kq, (12.8 - i * 1.5) * kq, 1.3 * kq], [sx * (0.7) * kq, (11.6 - i * 1.4) * kq, 2.1 * kq], dk, b); });
      K.noSh(add(new T.OctahedronGeometry(0.6 * kq, 0), gl, 0, 12.4 * kq, 2.3 * kq, b));
      // 머리 · 흰 머리 · 뿔
      cyl(K, 0.8 * kq, 0.7 * kq, [0, 15 * kq, 0.3 * kq], [0, 16.4 * kq, 0.7 * kq], gr, b); const hd = add(new T.SphereGeometry(1.3 * kq, 14, 10), gr, 0, 17.4 * kq, 1 * kq, b); hd.scale.set(0.85, 1.05, 1); for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.42; cone(K, 0.42 * kq, [Math.sin(a) * 0.8 * kq, 18 * kq, 0.4 * kq], [Math.sin(a) * 2.6 * kq, (17.6 + Math.cos(a) * 1.6) * kq, -2.6 * kq], wh, b); }
      [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.2 * kq, 6, 5), eyeM(0xffd040), sx * 0.45 * kq, 17.5 * kq, 2.2 * kq, b)); cone(K, 0.35 * kq, [sx * 0.9 * kq, 18 * kq, 0.8 * kq], [sx * 2 * kq, 20.4 * kq, 0 * kq], dk, b); });
      // 팔 · 긴 발톱
      [-1, 1].forEach(sx => { const A = grp(K, sx * 2.9 * kq, 14 * kq, 0.2 * kq, b); const s0 = add(new T.SphereGeometry(1.35 * kq, 10, 8), dk, 0, 0, 0, A); s0.scale.set(1.1, 0.9, 1); cone(K, 0.5 * kq, [sx * 0.6 * kq, 0.6 * kq, 0], [sx * 2 * kq, 2.4 * kq, -0.6 * kq], rd, A); const e = [sx * 1.9 * kq, -3.6 * kq, 0.4 * kq], w = [sx * 2.4 * kq, -6.8 * kq, 2.4 * kq]; cyl(K, 0.95 * kq, 0.7 * kq, [0, 0, 0], e, gr, A); cyl(K, 0.75 * kq, 0.95 * kq, e, w, dk, A); add(new T.SphereGeometry(0.95 * kq, 8, 6), dk, ...w, A); [-0.8, -0.27, 0.27, 0.8].forEach(d => cone(K, 0.26 * kq, [w[0] + d * kq, w[1] - 0.4 * kq, w[2] + 0.5 * kq], [w[0] + d * 1.5 * kq, w[1] - 3 * kq, w[2] + 1.9 * kq], rd, A)); anims.push(t => { A.rotation.x = 0.08 * Math.sin(t * 1.3 + sx + ph); A.rotation.z = sx * 0.05 * Math.sin(t * 1.1 + ph); }); });
      // 다리 (갑각 · 발톱)
      [-1, 1].forEach(sx => { const a = [sx * 1.4 * kq, 8 * kq, 0], kn = [sx * 1.9 * kq, 4.8 * kq, 1.4 * kq], an = [sx * 1.8 * kq, 1.8 * kq, -0.4 * kq], ft = [sx * 1.9 * kq, 0.6 * kq, 0.8 * kq]; cyl(K, 1.2 * kq, 0.85 * kq, a, kn, gr, b); add(new T.SphereGeometry(0.95 * kq, 8, 6), dk, ...kn, b); cyl(K, 0.85 * kq, 0.55 * kq, kn, an, dk, b); cyl(K, 0.6 * kq, 0.7 * kq, an, ft, dk, b); [-0.6, 0, 0.6].forEach(d => cone(K, 0.26 * kq, [ft[0] + d * kq, 0.55 * kq, ft[2] + 0.2 * kq], [ft[0] + d * 1.4 * kq, 0.1 * kq, ft[2] + 1.9 * kq], rd, b)); });
      // 날개 넷
      const ws = []; [-1, 1].forEach(sx => { ws.push([featherWing(b, sx, 1.4, 14.6, -1.2, 13, 0.42, rd, dk, q, 12), sx, 0]); ws.push([featherWing(b, sx, 1.4, 12.6, -1.5, 11.4, 0.02, tn, dk, q, 10), sx, 1]); });
      anims.push(t => { b.position.y = (0.6 + 0.35 * Math.sin(t * 1.3 + ph)) * k; ws.forEach(([w, sx, i]) => { w.rotation.z = sx * 0.12 * Math.sin(t * 1.7 + ph + i * 0.8); }); }); K.beast(); return { top: 21.5 * kq, ls: 6 }; }
    // 폭발 에테르 — 역할 색 구슬 (파랑 탱커 · 초록 힐러 · 빨강 딜러) + 도는 고리
    if (/^폭발 에테르$/.test(n)) { const c = new T.Color(K.col == null ? 0x6fc06a : K.col).getHex(), R = r * 1.25, y = 6 + R, o = K.noSh(add(new T.SphereGeometry(R, 18, 14), lit(c, 0.75), 0, y, 0)), g = K.noSh(add(new T.SphereGeometry(R * 1.35, 16, 12), fireM(c, 0.28), 0, y, 0)), h = K.noSh(add(new T.TorusGeometry(R * 1.6, R * 0.09, 6, 30), fireM(0xffffff, 0.8), 0, y, 0)); h.rotation.x = 1.2; anims.push(t => { g.scale.setScalar(1 + 0.1 * Math.sin(t * 5 + ph)); h.rotation.z = t * 1.6; o.position.y = y + Math.sin(t * 2 + ph) * 0.5; }); return { top: y + R * 1.5, ls: 4.4 }; }
    // 에테르 가시 — 바닥에서 솟은 검붉은 가시 덩굴
    if (/^에테르 가시$/.test(n)) { const kk = r / 3.2, c = new T.Color(K.col == null ? 0xc84a78 : K.col).getHex(), dk = smooth(0x2c1620, 0.5), gm = lit(c, 0.85); [[0, 0, 0, 13, 1.5], [1.7, 0.6, 3.2, 8.6, 1], [-1.6, 0.9, -3.4, 8, 1], [0.4, -1.8, 0.8, 7, 0.9]].forEach(([x, z, lx, h, w], j) => { cone(K, w * kk, [x * kk, 0, z * kk], [(x + lx * 0.7) * kk, h * kk, z * 1.6 * kk], dk); for (let i = 0; i < 3; i++) { const u = 0.25 + i * 0.22, p = [(x + lx * 0.7 * u) * kk, h * u * kk, z * (1 + 0.6 * u) * kk], a = i * 2.2 + j; cone(K, 0.28 * kk, p, [p[0] + Math.cos(a) * 1.9 * kk, p[1] + 1.1 * kk, p[2] + Math.sin(a) * 1.9 * kk], gm); } });
      const hl = K.noSh(add(new T.CircleGeometry(3.6 * kk, 24), fireM(c, 0.34), 0, 0.5, 0)); hl.rotation.x = -Math.PI / 2; const hh = K.noSh(add(new T.SphereGeometry(1 * kk, 10, 8), fireM(c, 0.6), 0.3 * kk, 12.6 * kk, 0)); anims.push(t => { hh.scale.setScalar(1 + 0.25 * Math.sin(t * 4 + ph)); }); return { top: 13.5 * kk, ls: 4.2 }; }
    return 0;
  });

  // ───────── 마의 전당 판데모니움: 변옥편 1 (에리크토니오스 · 결정 탑 · 감옥 바닥)
  // 모양(form): 에리크토니오스:오른낫+왼철퇴·빛 처럼 이어 적음 = 손에 든 무기(낫 · 철퇴 · 고리) · 떠도는 구슬(불 · 빛) · 손높 / 손낮(침식 집행)
  window.JamMD.raid(function pdnA(K, n) {
    if (!/^(에리크토니오스|결정 탑|감옥 바닥)(:|$)/.test(n)) return 0;
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K, f = (n.split(':')[1] || '');
    if (/^결정 탑/.test(n)) { // 아래 → 위 차례로 쌓인 결정: 빨(불) · 파(얼음) · 보(파멸) · x(이미 터진 자리)
      const CC = { 빨: 0xff6a3a, 파: 0x4ab8ff, 보: 0xa050e0 }, q = Math.max(6, r); add(new T.CylinderGeometry(q * 0.95, q * 1.1, 1.4, 6), S(0x3a3644, { metalness: 0.4 }), 0, 0.7, 0);
      [...(f || '빨보빨')].forEach((c, i) => { const y = 6 + i * 10.5; if (!CC[c]) return; const m = new T.MeshStandardMaterial({ color: CC[c], emissive: CC[c], emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.1 });
        const g = c === '파' ? new T.BoxGeometry(q * 1.2, q * 1.2, q * 1.2) : c === '빨' ? new T.OctahedronGeometry(q * 0.95) : new T.CylinderGeometry(q * 0.72, q * 0.72, q * 1.3, 8), o = add(g, m, 0, y, 0);
        anims.push(t => { o.rotation.y = t * 0.5 + i; o.position.y = y + Math.sin(t * 1.6 + i + ph) * 0.4; }); });
      return { top: 4 + 10.5 * (f || '빨보빨').length, ls: 5 }; }
    if (/^감옥 바닥/.test(n)) { // 8조각 × 안 · 밖(경계 60 · 바깥 100). 북쪽 = −z, 시계 방향 각도
      const IN = { 불: [22.5, 112.5, 202.5, 292.5], 빛: [67.5, 157.5, 247.5, 337.5] }, OUT = { 불: IN.빛, 빛: IN.불 }, LX = { 불: 0xe8703a, 빛: 0xf6f4d8 }, seg = 10;
      const sect = (a, r0, r1, m, y, h) => { const P = (ang, R) => { const q = ang * Math.PI / 180; return [Math.sin(q) * R, -Math.cos(q) * R]; }, v = [], ix = [];
        for (let i = 0; i <= seg; i++) { const g = a - 21.9 + 43.8 * i / seg, p = P(g, r0), u = P(g, r1); v.push(p[0], y, p[1], u[0], y, u[1]); if (i < seg) { const b = i * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
        const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); G.setIndex(ix); G.computeVertexNormals(); const o = K.noSh(add(G, m, 0, 0, 0)); o.renderOrder = 1;
        if (h) { const w = [], wi = [], pts = []; for (let i = 0; i <= seg; i++) pts.push(P(a - 21.9 + 43.8 * i / seg, r0)); for (let i = seg; i >= 0; i--) pts.push(P(a - 21.9 + 43.8 * i / seg, r1)); pts.push(pts[0]);
          pts.forEach(p => w.push(p[0], y, p[1], p[0], y + h, p[1])); for (let i = 0; i < pts.length - 1; i++) { const b = i * 2; wi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
          const W = new T.BufferGeometry(); W.setAttribute('position', new T.BufferAttribute(new Float32Array(w), 3)); W.setIndex(wi); const wo = K.noSh(add(W, new T.MeshBasicMaterial({ color: h > 6 ? 0xc8281e : 0xcd7d14, transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false }), 0, 0, 0)); wo.renderOrder = 3; }
        return o; };
      const boom = /불/.test(f) ? '불' : /빛/.test(f) ? '빛' : '', pre = /예고/.test(f), flash = [];
      ['불', '빛'].forEach(k => [[IN[k], 4, 59.4], [OUT[k], 60.6, 99.4]].forEach(([as, r0, r1]) => as.forEach(a => { sect(a, r0, r1, new T.MeshBasicMaterial({ color: LX[k], transparent: true, opacity: k === '불' ? (boom === '빛' && !pre ? 0.18 : 0.42) : 0.75, side: T.DoubleSide, depthWrite: false }), 0.14);
        if (boom === k) flash.push(sect(a, r0, r1, new T.MeshBasicMaterial({ color: pre ? 0xf0a028 : 0xe24034, transparent: true, opacity: pre ? 0.38 : 0.72, side: T.DoubleSide, depthWrite: false }), 0.2, pre ? 4 : 10)); })));
      if (pre) anims.push(t => flash.forEach(o => { o.material.opacity = 0.3 + 0.14 * Math.sin(t * 5); }));
      return { top: 1, ls: 0.01 }; }

    // 에리크토니오스: 금빛 부채 투구 · 사슬 갑옷 팔뚝 · 앞자락 · 등에서 뻗는 사슬 여섯
    const k = r / 13 * 1.6, V = (x, y, z) => [x * k, y * k, z * k], dk = S(0x2c2c3c, { roughness: 0.5, metalness: 0.35 }), gd = S(0xc09a38, { metalness: 0.75, roughness: 0.32 }), mail = S(0x8e8e9c, { metalness: 0.6, roughness: 0.5 }), cl = S(0x9a8030, { metalness: 0.35, roughness: 0.6, side: T.DoubleSide }), rd = lit(0xc0203a, 0.6), ir = S(0x6e7288, { metalness: 0.7, roughness: 0.35 });
    const ball = (R, m, x, y, z, par) => add(new T.SphereGeometry(R * k, 16, 12), m, x * k, y * k, z * k, par), hi = /손높/.test(f), lo = /손낮/.test(f), up = grp(K, 0, 0, 0);
    [-1, 1].forEach(sx => { cyl(K, 1.35 * k, 1.05 * k, V(sx * 1.4, 9.2, 0), V(sx * 2.1, 5, 0.9), dk); cyl(K, 1.05 * k, 0.7 * k, V(sx * 2.1, 5, 0.9), V(sx * 2.4, 1, -0.2), ir); ball(0.95, gd, sx * 2.1, 5, 1.3); const ft = ball(1, dk, sx * 2.4, 0.6, 0.6); ft.scale.set(0.9, 0.6, 1.8); });
    const sk = add(new T.BoxGeometry(3.4 * k, 9.2 * k, 0.35 * k), cl, 0, 4.9 * k, 2.1 * k); sk.rotation.x = -0.14; const sb = add(new T.BoxGeometry(4.2 * k, 8 * k, 0.3 * k), cl, 0, 5.4 * k, -2 * k); sb.rotation.x = 0.16; // 앞 · 뒤 자락
    for (let i = 0; i < 4; i++) { const d = add(new T.TorusGeometry(0.9 * k, 0.16 * k, 4, 4), gd, 0, (2.2 + i * 1.9) * k, (2.72 - i * 0.24) * k); d.castShadow = false; }
    add(new T.CylinderGeometry(2.3 * k, 2.1 * k, 1.1 * k, 14), gd, 0, 9.6 * k, 0);
    cyl(K, 1.9 * k, 2.9 * k, V(0, 9.8, 0), V(0, 15.2, 0), dk, up); [[0, 13.6], [0, 11.8]].forEach(([x, y], i) => [-1, 1].forEach(sx => { const p = ball(1 - i * 0.2, i ? dk : gd, x + sx * (1.1 - i * 0.3), y, 1.9 - i * 0.2, up); p.scale.z = 0.5; }));
    ball(0.7, rd, 0, 13.2, 2.55, up);
    const hd = grp(K, 0, 17 * k, 0.8 * k, up); add(new T.SphereGeometry(1.5 * k, 16, 12), dk, 0, 0, 0, hd); add(new T.ConeGeometry(1.1 * k, 2.6 * k, 7), gd, 0, -1.5 * k, 1 * k, hd).rotation.x = Math.PI - 0.25; // 수염 장식
    add(new T.CylinderGeometry(1.2 * k, 1.65 * k, 1.4 * k, 10), gd, 0, 1.4 * k, 0, hd); add(new T.SphereGeometry(0.55 * k, 12, 9), rd, 0, 1.7 * k, 1.3 * k, hd); cone(K, 0.5 * k, V(0, 2, 0), V(0, 4, -0.3), gd, hd);
    [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.28 * k, 8, 6), eyeM(0xffb050), sx * 0.6 * k, 0.15 * k, 1.35 * k, hd));
      for (let i = 0; i < 5; i++) K.chain([V(sx * 1.1, 1 - i * 0.5, -0.1), V(sx * (2.9 - i * 0.15), 1.4 - i * 0.7, 0), V(sx * (4.1 - i * 0.25), 3.6 - i * 1, 0)], 0.5 * k, 0.28 * k, gd, hd); // 부채꼴 투구 날개
      const pd = add(new T.SphereGeometry(2 * k, 16, 12), gd, sx * 3.5 * k, 15 * k, 0, up); pd.scale.set(1, 0.95, 1.05); add(new T.CylinderGeometry(0.8 * k, 1 * k, 1.8 * k, 10), dk, sx * 3.7 * k, 16.9 * k, -0.3 * k, up); add(new T.TorusGeometry(0.85 * k, 0.2 * k, 6, 16), rd, sx * 3.7 * k, 17.7 * k, -0.3 * k, up).rotation.x = Math.PI / 2;
      const el = hi ? V(sx * 5.4, 17, 0.8) : V(sx * 5, 11.6, 0.4), hn = hi ? V(sx * 4.6, 22, 1.6) : lo ? V(sx * 4.4, 5.4, 3.4) : V(sx * 5.6, 8.6, 2.6); cyl(K, 1.2 * k, 1.1 * k, V(sx * 3.6, 14.6, 0), el, dk, up); cyl(K, 1.55 * k, 1.35 * k, el, hn, mail, up);
      const cf = add(new T.TorusGeometry(1.35 * k, 0.35 * k, 6, 18), gd, hn[0], hn[1], hn[2], up); cf.rotation.set(1.2, 0, 0); const pm = add(new T.SphereGeometry(1.05 * k, 10, 8), dk, hn[0], hn[1] + (hi ? 1.1 : -0.9) * k, hn[2] + 0.5 * k, up); void pm;
      [-0.7, 0, 0.7].forEach(d => cone(K, 0.24 * k, [hn[0] + d * k, hn[1] + (hi ? 1.6 : -1.4) * k, hn[2] + 1.1 * k], [hn[0] + d * 1.3 * k, hn[1] + (hi ? 3.2 : -3) * k, hn[2] + 1.8 * k], gd, up));
      if (hi || lo) K.noSh(add(new T.SphereGeometry(1.9 * k, 14, 10), glowM(0xc080ff, 0.45), hn[0], hn[1] + (hi ? 1.6 : -1.4) * k, hn[2] + 0.8 * k, up)); });
    // 사슬: 고리 링크가 이어진 줄
    const links = (pts, par, s = 1) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0] * k, p[1] * k, p[2] * k))), L = cv.getLength(), m = Math.max(5, Math.round(L / (1.15 * k * s))); for (let i = 0; i <= m; i++) { const u = i / m, p = cv.getPoint(u), t = cv.getTangent(u), o = add(new T.TorusGeometry(0.42 * k * s, 0.15 * k * s, 4, 8), ir, p.x, p.y, p.z, par); o.scale.y = 1.5; o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), t); if (i % 2) o.rotateY(Math.PI / 2); o.castShadow = false; } return cv.getPoint(1); };
    const has = sx => new RegExp((sx < 0 ? '오른' : '왼') + '(낫|철퇴|고리)').exec(f); // 앞 = +z → 오른손 = −x
    [[1, 5, 21, 7, 25], [1, 7.6, 17, 11, 21], [1, 7, 10, 10.6, 6]].forEach(([, x1, y1, x2, y2], i) => [-1, 1].forEach(sx => { if (i === 2 && has(sx)) return; const g = grp(K, 0, 0, 0, up), e = links([[sx * 2, 14, -2], [sx * x1, y1, -4], [sx * x2, y2, -3 + i]], g); const c = add(new T.TorusGeometry(0.8 * k, 0.35 * k, 6, 14), dk, e.x, e.y, e.z, g); c.rotation.y = 0.6; anims.push(t => { g.rotation.z = sx * 0.05 * Math.sin(t * 1.1 + i * 1.7 + ph); g.rotation.y = 0.05 * Math.sin(t * 0.8 + i + ph); }); }));
    // 손에 든 무기: 낫(갈고리) · 철퇴 · 고리
    [-1, 1].forEach(sx => { const h = has(sx); if (!h) return; const g = grp(K, sx * 10.5 * k, 11 * k, 2 * k, up), st = S(0x565a70, { metalness: 0.8, roughness: 0.25, side: T.DoubleSide }), gl = h[1] === '낫' ? 0xb070ff : h[1] === '철퇴' ? 0xff5a6a : 0x60e0ff;
      links([[-sx * 5, -2.4, 0.4], [-sx * 2.6, -3.4, 0], [0, -0.4, 0]], g, 0.9);
      if (h[1] === '낫') { const s = new T.Shape(); s.moveTo(-0.8, 6); s.quadraticCurveTo(6.6, 6.4, 6.6, -2.6); s.quadraticCurveTo(4.4, 3.4, -0.8, 3.6); s.lineTo(-0.8, 6); const G = new T.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 1 }); G.scale(k * sx, k, k); const b = add(G, st, 0, -2 * k, -0.3 * k, g); b.material.side = T.DoubleSide; cyl(K, 0.5 * k, 0.4 * k, V(0, -4, 0), V(0, 4.4, 0), dk, g); add(new T.SphereGeometry(0.9 * k, 10, 8), lit(gl, 0.8), 0, 2.8 * k, 0, g); }
      else if (h[1] === '철퇴') { add(new T.SphereGeometry(3.1 * k, 18, 14), st, 0, 0, 0, g); for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 7, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, u = [Math.cos(a) * q, y, Math.sin(a) * q]; cone(K, 0.7 * k, u.map(v => v * 2.8 * k), u.map(v => v * 4.7 * k), gd, g); } }
      else { const a = add(new T.TorusGeometry(3.5 * k, 0.75 * k, 8, 30), st, 0, 0, 0, g); void a; for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; cone(K, 0.55 * k, [Math.cos(q) * 3.9 * k, Math.sin(q) * 3.9 * k, 0], [Math.cos(q + 0.3) * 5.6 * k, Math.sin(q + 0.3) * 5.6 * k, 0], gd, g); } }
      const hl = K.noSh(add(new T.SphereGeometry(5.6 * k, 18, 12), glowM(gl, 0.13), 0, 0, 0, g)); anims.push(t => { hl.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + ph)); if (h[1] === '고리') g.rotation.z = t * 1.5; else g.position.y = (11 + 0.5 * Math.sin(t * 1.6 + ph)) * k; }); });
    // 떠도는 구슬: 불 · 빛 (폭쇄가 터뜨릴 칸의 색)
    const orb = /불/.test(f) ? 0xff6a2a : /빛/.test(f) ? 0xfffce0 : 0; if (orb) { const og = grp(K, 0, 13 * k, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.5; K.noSh(add(new T.SphereGeometry(1.5 * k, 14, 10), lit(orb, 1), Math.cos(a) * 9 * k, (i % 2 ? 1.4 : -1.4) * k, Math.sin(a) * 9 * k, og)); K.noSh(add(new T.SphereGeometry(2.6 * k, 14, 10), glowM(orb, 0.35), Math.cos(a) * 9 * k, (i % 2 ? 1.4 : -1.4) * k, Math.sin(a) * 9 * k, og)); } anims.push(t => { og.rotation.y = t * 0.8; }); }
    anims.push(t => { hd.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); up.position.y = Math.sin(t * 1.3 + ph) * 0.18 * k; }); K.beast();
    return { top: (hi ? 25 : 22.5) * k, ls: 6 };
  });

  // ───────── 마의 전당 판데모니움: 변옥편 2 (히포캄포스 · 떨어져 나온 머리 · 하수구 바닥 · 방향 고리)
  window.JamMD.raid(function pdnB(K, n) {
    if (!/^(히포캄포스|하수구 바닥|방향 고리)(의 머리)?(:|$)/.test(n)) return 0;
    const { T, add, S, glowM, eyeM, anims, ph, r } = K, f = (n.split(':')[1] || '');
    if (/^하수구 바닥/.test(n)) { // 35m × 45m 방 · 발판 넷(가운데 ±47.5 · 한 변 45) + 발판 사이 수문 격자. 모양 '침수' = 발판 밖이 물 · '침수·북동' = 그 발판도 물에 잠김
      const W = 87.5, HH = 112.5, c = 47.5, h = 22.5, PL = { 북서: [-c, -c], 북동: [c, -c], 남동: [c, c], 남서: [-c, c] }, GR = [[0, -c, 50, 20], [0, c, 50, 20], [-c, 0, 20, 50], [c, 0, 20, 50]];
      const wet = /침수/.test(f), bad = Object.keys(PL).find(k => f.includes(k)), flat = (w, d, m, x, y, z) => { const o = K.noSh(add(new T.PlaneGeometry(w, d), m, x, y, z)); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; return o; };
      const st = S(0xb8b4a6, { roughness: 0.9 }), gr = S(0x8a8478, { roughness: 0.7 }), ln = new T.MeshBasicMaterial({ color: 0x5a564c });
      Object.entries(PL).forEach(([k, [x, z]]) => { if (k === bad) return; flat(45, 45, st, x, 0.16, z); [[0, -h], [0, h]].forEach(([a, b]) => flat(45, 1, ln, x + a, 0.2, z + b)); [[-h, 0], [h, 0]].forEach(([a, b]) => flat(1, 45, ln, x + a, 0.2, z + b)); });
      GR.forEach(([x, z, w, d]) => { flat(w, d, gr, x, 0.15, z); const lo = w > d; for (let i = 0; i < 9; i++) { const u = -22 + i * 5.5; lo ? flat(0.8, d, ln, x + u, 0.19, z) : flat(w, 0.8, ln, x, 0.19, z + u); } });
      if (wet) { const wm = new T.MeshBasicMaterial({ color: 0x2f7fb8, transparent: true, opacity: 0.62, depthWrite: false, side: T.DoubleSide }), sh = new T.Shape(); sh.moveTo(-W, -HH); sh.lineTo(W, -HH); sh.lineTo(W, HH); sh.lineTo(-W, HH); sh.lineTo(-W, -HH);
        const hole = (x, z, w, d) => { const p = new T.Path(), y = -z; p.moveTo(x - w / 2, y - d / 2); p.lineTo(x - w / 2, y + d / 2); p.lineTo(x + w / 2, y + d / 2); p.lineTo(x + w / 2, y - d / 2); p.lineTo(x - w / 2, y - d / 2); sh.holes.push(p); };
        Object.entries(PL).forEach(([k, [x, z]]) => { if (k !== bad) hole(x, z, 45, 45); }); GR.forEach(([x, z, w, d]) => hole(x, z, w > d ? w - 0.2 : w, w > d ? d : d - 0.2));
        const o = K.noSh(add(new T.ShapeGeometry(sh), wm, 0, 0.21, 0)); o.rotation.x = -Math.PI / 2; anims.push(t => { wm.opacity = 0.58 + 0.07 * Math.sin(t * 1.5); });
        for (let i = 0; i < 14; i++) { const x = -78 + (i * 53) % 156, z = -102 + (i * 71) % 204, q = K.noSh(add(new T.RingGeometry(2.4, 3, 24), glowM(0xc8ecff, 0.5), x, 0.24, z)); if (Math.abs(Math.abs(x) - c) < 26 && Math.abs(Math.abs(z) - c) < 26) q.visible = false; q.rotation.x = -Math.PI / 2; anims.push(t => { const u = (t * 0.4 + i * 0.17) % 1; q.scale.setScalar(0.5 + u * 1.6); q.material.opacity = 0.5 * (1 - u); }); }
        if (bad) { const [x, z] = PL[bad], g = flat(44, 44, new T.MeshBasicMaterial({ color: 0x58d8ff, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide }), x, 0.23, z); anims.push(t => { g.material.opacity = 0.42 + 0.16 * Math.sin(t * 3); }); for (let i = 0; i < 3; i++) { const q = K.noSh(add(new T.TorusGeometry(6 + i * 5, 0.5, 6, 30), glowM(0xc8f4ff, 0.7), x, 1.2, z)); q.rotation.x = Math.PI / 2; anims.push(t => { q.rotation.z = t * (1 - i * 0.25); q.position.y = 1 + Math.sin(t * 2 + i) * 0.6; }); } } }
      return { top: 1, ls: 0.01 }; }
    if (/^방향 고리/.test(n)) { // 보스 둘레 고리: 빨강 = 머리가 향한 쪽(화살 하나) · 노랑 = 몸통(양쪽 화살). 예: '머리북·몸통세로'
      const D = { 북: 0, 동: 90, 남: 180, 서: 270 }, hd = D[(/머리(.)/.exec(f) || [])[1]], bd = /세로/.test(f) ? [0, 180] : /가로/.test(f) ? [90, 270] : [], mk = (R, t, c, as) => { const m = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 }), g = grp(K, 0, 1.2, 0); const o = K.noSh(add(new T.TorusGeometry(R, t, 8, 60), m, 0, 0, 0, g)); o.rotation.x = Math.PI / 2; as.forEach(a => { const q = a * Math.PI / 180, x = Math.sin(q), z = -Math.cos(q), e = K.noSh(add(new T.ConeGeometry(t * 4.6, t * 8, 4), m, x * (R + t * 5), 0, z * (R + t * 5), g)); e.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, 0, z)); }); anims.push(t2 => { m.opacity = 0.75 + 0.2 * Math.sin(t2 * 4); }); };
      if (hd != null) mk(19.5, 0.9, 0xd8302a, [hd]); if (bd.length) mk(23.5, 0.9, 0xe8b820, bd); return { top: 4, ls: 0.01 }; }
    // 히포캄포스: 용 머리 · 갈기 · 물갈퀴 날개 · 말 몸통 · 붉은 갈고리 꼬리 ('몸통' = 머리가 떨어진 모습, '히포캄포스의 머리' = 떨어져 나온 머리)
    const hOnly = /의 머리/.test(n), k = r / 14 * (hOnly ? 2 : 1.45), V = (x, y, z) => [x * k, y * k, z * k], bl = S(0x2c4a92, { roughness: 0.5, metalness: 0.15 }), dk = S(0x182448, { roughness: 0.55 }), rd = S(0xb2382e, { roughness: 0.5 }), mn = S(0x7486a8, { roughness: 0.75 }), hf = S(0x10182c, { roughness: 0.4 });
    const head = (g, x, y, z) => { const h = grp(K, x * k, y * k, z * k, g), ty = /머리왼/.test(f) ? 1.35 : /머리오/.test(f) ? -1.35 : 0; h.rotation.y = ty; const sk = add(new T.SphereGeometry(1.9 * k, 16, 12), bl, 0, 0, 0, h); sk.scale.set(0.85, 0.9, 1.3); const sn = add(new T.CylinderGeometry(0.75 * k, 1.35 * k, 4.4 * k, 9), bl, 0, 0.05 * k, 3.2 * k, h); sn.rotation.x = Math.PI / 2; const jw = grp(K, 0, -0.9 * k, 0.9 * k, h), jb = add(new T.CylinderGeometry(0.4 * k, 0.85 * k, 4 * k, 8), rd, 0, -0.4 * k, 1.9 * k, jw); jb.rotation.x = Math.PI / 2;
      [-1, 1].forEach(sx => { cone(K, 0.45 * k, V(sx * 1, 1.2, -0.4), V(sx * 1.7, 3.6, -1.6), dk, h); K.noSh(add(new T.SphereGeometry(0.34 * k, 10, 8), eyeM(0xffb040), sx * 1.2 * k, 0.55 * k, 1.3 * k, h)); for (let i = 0; i < 4; i++) cone(K, 0.14 * k, V(sx * 0.6, -0.6, 2.4 + i * 0.75), V(sx * 0.6, -1.3, 2.5 + i * 0.75), S(0xf0ece0), h); cone(K, 0.4 * k, V(sx * 1.2, -0.6, 0), V(sx * 2.6, -1.2, -2), rd, h); });
      for (let i = 0; i < 7; i++) [-1, 1].forEach(sx => K.chain([V(sx * 0.5, 1.5 - i * 0.1, -0.4 - i * 0.7), V(sx * (1.8 + (i % 3) * 0.5), 0.6 - i * 0.3, -1.8 - i * 0.8), V(sx * (2.3 + (i % 2)), -2.4 - i * 0.35, -3 - i * 0.8)], 0.75 * k, 0.24 * k, mn, h)); // 갈기
      anims.push(t => { h.rotation.y = ty + 0.1 * Math.sin(t * 0.7 + ph); jw.rotation.x = 0.1 + 0.16 * Math.max(0, Math.sin(t * 1.1 + ph)); }); return h; };
    if (hOnly) { const g = grp(K, 0, 0, 0), h = head(g, 0, 7, 0); K.chain([V(0, 7, -1), V(0, 7.6, -4), V(0, 6.4, -7)], 2.1 * k, 0.7 * k, bl, g); void h; const w = K.noSh(add(new T.SphereGeometry(4.6 * k, 16, 12), glowM(0x4ab0ff, 0.12), 0, 6.6 * k, -1 * k, g)); anims.push(t => { g.position.y = 0.5 * k * Math.sin(t * 1.8 + ph); void w; }); K.beast(); return { top: 13 * k, ls: 6 }; }
    const b = grp(K, 0, 0, 0), t1 = add(new T.SphereGeometry(4 * k, 18, 14), bl, 0, 9.4 * k, 2 * k, b); t1.scale.set(0.95, 1, 1.15); const t2 = add(new T.SphereGeometry(3.8 * k, 18, 14), bl, 0, 9 * k, -4 * k, b); t2.scale.set(0.95, 0.95, 1.3); const bel = add(new T.SphereGeometry(3 * k, 14, 10), rd, 0, 7.4 * k, -0.6 * k, b); bel.scale.set(0.8, 0.7, 1.9);
    [[4.2, 1], [-5.8, 1.1]].forEach(([z, s]) => [-1, 1].forEach(sx => { const kn = V(sx * 2.9, 4.8, z + (z > 0 ? 1.1 : -1.2)), an = V(sx * 2.8, 1.8, z + 0.2); cyl(K, 1.6 * s * k, 0.95 * k, V(sx * 2.4, 9, z), kn, bl, b); cyl(K, 0.95 * k, 0.65 * k, kn, an, dk, b); add(new T.CylinderGeometry(0.75 * k, 1.15 * k, 1.8 * k, 9), hf, an[0], 0.9 * k, an[2] + 0.2 * k, b); cone(K, 0.45 * k, kn, [kn[0] + sx * 1.6 * k, kn[1] + 0.8 * k, kn[2] - 1.8 * k], rd, b); }));
    if (!/몸통/.test(f)) { K.chain([V(0, 11.4, 4.6), V(0, 14.4, 7), V(0, 16, 9)], 2.6 * k, 1.8 * k, bl, b); head(b, 0, 16.4, 9.8); for (let i = 0; i < 6; i++) [-1, 1].forEach(sx => K.chain([V(sx * 0.6, 15.6 - i * 0.8, 7.6 - i * 0.9), V(sx * 2.7, 13.6 - i * 0.7, 6.4 - i * 0.8), V(sx * (3.4 + (i % 2) * 0.6), 10 - i * 0.4, 5.6 - i * 0.7)], 0.85 * k, 0.28 * k, mn, b)); }
    else { const nk = K.noSh(add(new T.SphereGeometry(2.3 * k, 14, 10), glowM(0x4ab0ff, 0.6), 0, 12.6 * k, 5.4 * k, b)); anims.push(t => { nk.scale.setScalar(1 + 0.12 * Math.sin(t * 4)); }); }
    const wm = S(0xa03a34, { side: T.DoubleSide, roughness: 0.6 }); [-1, 1].forEach(sx => { K.wing(sx, sx * 2.6 * k, 12.4 * k, 1 * k, 12.5 * k, wm, bl, 1.5, b); [0, 1, 2].forEach(i => cone(K, 0.5 * k, V(sx * (2.8 + i * 0.4), 12 - i * 0.7, 0 - i * 1.4), V(sx * (8.6 - i * 1.6), 17.6 - i * 2.2, -4.4 - i * 1.4), dk, b)); });
    for (let i = 0; i < 6; i++) cone(K, 0.5 * k, V(0, 12.6 - i * 0.1, 0.4 - i * 1.6), V(0, 15 - i * 0.25, -1 - i * 1.7), i % 2 ? rd : dk, b);
    const tg = grp(K, 0, 9.6 * k, -8 * k, b); K.chain([[0, 0, 0], V(0, -0.6, -3.6), V(0.8, 1, -7.4), V(1.4, 5, -9.6), V(1.2, 9, -9)], 1.9 * k, 0.6 * k, bl, tg); for (let i = 0; i < 6; i++) cone(K, 0.38 * k, V(1.2 - i * 0.05, 8.6 + i * 0.35, -9.2 + i * 0.9), V(1 - i * 0.05, 11.6 + i * 0.2, -8.8 + i * 1), rd, tg); K.chain([V(1.2, 8.6, -9.4), V(1.1, 9.6, -7), V(1, 9.8, -4)], 0.7 * k, 0.25 * k, rd, tg); anims.push(t => { tg.rotation.y = 0.2 * Math.sin(t * 0.9 + ph); b.position.y = Math.sin(t * 1.4 + ph) * 0.2 * k; });
    K.beast(); return { top: (/몸통/.test(f) ? 19 : 22) * k, ls: 6 };
  });

  // ═════════ 효월 극 토벌전 2차: 바르바리차 · 루비칸테 · 골베자 · 제로무스 (+ 물체)
  window.JamMD.raid(function exEwB(K, n) {
    const { T, add, S, glowM, eyeM, lit, anims, ph, r } = K, k = r / 8;
    const sm = (c, o) => S(c, Object.assign({ flatShading: false }, o || {}));
    // 바르바리차 — 연두빛 창백한 피부 · 사방으로 굽이치는 아주 긴 연두 금발 · 잎사귀 갑옷 · 푸른 깃 장식 · 잎 모양 큰 검
    if (/^바르바리차$/.test(n)) { const q = Math.min(r, 18) / 14 * 1.95, sk = sm(0xc8dcc0, { roughness: 0.5 }), lf = sm(0x6a9a3a, { roughness: 0.45 }), hr = sm(0xb8d068, { roughness: 0.55 }), hr2 = sm(0x7ab060, { roughness: 0.55 }), sv = sm(0xdce8d0, { metalness: 0.3, roughness: 0.35 });
      const H = woman(K, { k: q, sk, m: sk, tr: sv, chest: lf, hair: 0xc8dc78, eye: 0x3a5a20, hairL: 6, strands: 11, pad: 0.8 }), h = H.head, locks = [];
      [-1, 1].forEach(sx => { for (let i = 0; i < 6; i++) { const g = grp(K, h[0], h[1] + 0.4 * q, h[2] - 0.7 * q); // 등 뒤로 발밑까지 굽이치며 퍼지는 머리칼
        K.chain([[sx * 0.5 * q, 0.6 * q, -0.4 * q], [sx * (1.1 + i * 0.35) * q, -1.2 * q, (-1.7 - (i % 2) * 0.5) * q], [sx * (1.2 + i * 1.05) * q, (-5.5 + i * 0.35) * q, (-3 - (i % 3) * 0.7) * q], [sx * (0.9 + i * 1.75) * q, (-10.5 + i * 0.9) * q, (-3.6 - (i % 2) * 1.1) * q], [sx * (1.8 + i * 2.05) * q, (-14.6 + i * 1.5) * q, (-4.6 - (i % 3) * 0.7) * q]], 0.95 * q, 0.2 * q, i % 3 === 1 ? hr2 : hr, g); locks.push([g, i + (sx > 0 ? 7 : 0)]); } });
      anims.push(t => locks.forEach(([g, i]) => { g.rotation.z = 0.07 * Math.sin(t * 1.3 + i * 0.9 + ph); g.rotation.x = 0.06 * Math.sin(t * 1.1 + i * 1.7 + ph); }));
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.55; cone(K, 0.5 * q, [Math.sin(a) * 1.6 * q, 12.2 * q, Math.cos(a) * 1.5 * q], [Math.sin(a) * 2.3 * q, 14.6 * q, Math.cos(a) * 2.1 * q], sv); }
      const bl = sm(0x4a78b0); for (let i = 0; i < 5; i++) cone(K, 0.75 * q, [1.6 * q, 9.4 * q, -0.6 * q], [(3 + i * 0.6) * q, (3.6 + i * 0.9) * q, (-3.2 - i * 0.5) * q], i % 2 ? bl : lf);
      const hd = H.hands[1], sw = [hd[0] + 0.6 * q, hd[1], hd[2] + 0.4 * q]; cyl(K, 0.22 * q, 0.22 * q, [sw[0] - 0.6 * q, sw[1] + 1.8 * q, sw[2] - 1 * q], [sw[0] + 0.6 * q, sw[1] - 1.8 * q, sw[2] + 1 * q], lf);
      K.chain([[sw[0] + 0.6 * q, sw[1] - 1.8 * q, sw[2] + 1 * q], [sw[0] + 2 * q, sw[1] - 4 * q, sw[2] + 2.8 * q], [sw[0] + 4 * q, sw[1] - 6 * q, sw[2] + 4.2 * q], [sw[0] + 7 * q, sw[1] - 7 * q, sw[2] + 5 * q]], 1.15 * q, 0.3 * q, sv);
      for (let i = 0; i < 4; i++) cone(K, 0.5 * q, [sw[0] + (1.4 + i * 1.2) * q, sw[1] - (3 + i * 1) * q, sw[2] + (2 + i * 0.7) * q], [sw[0] + (1.2 + i * 1.4) * q, sw[1] - (0.8 + i * 1.1) * q, sw[2] + (2.4 + i * 0.7) * q], lf);
      K.beast(); return { top: 20.5 * q, ls: 6 }; }
    if (/^던진 검$/.test(n)) { const q = Math.max(r, 7) / 7, sv = sm(0xe0ecd4, { metalness: 0.3, roughness: 0.3 }), lf = sm(0x6a9a3a); const bl = stick(K, new T.BoxGeometry(4.4 * q, 22 * q, 0.9 * q), sv, [0, 0, 0], [2.4 * q, 22 * q, 0]); void bl;
      [-1, 1].forEach(sx => [6, 11, 16].forEach(y => cone(K, 1 * q, [sx * 1.6 * q + y * 0.11 * q, y * q, 0], [sx * 4.6 * q + y * 0.11 * q, (y + 3.4) * q, 0], lf))); cyl(K, 0.8 * q, 0.7 * q, [2.4 * q, 22 * q, 0], [3.3 * q, 30 * q, 0], lf); const rg = ring(K, 6 * q, 0.4 * q, glowM(0xc8ff90, 0.7), 0, 0.5, 0); anims.push(t => rg.scale.setScalar(1 + 0.12 * Math.sin(t * 4 + ph))); return { top: 32 * q }; }
    if (/^요술 머리털$/.test(n)) { const q = Math.max(r, 6) / 6, a1 = sm(0xb8d068, { roughness: 0.55 }), a2 = sm(0x7ab060, { roughness: 0.55 }), gs = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), g = grp(K, c * 1.6 * q, 0, s * 1.6 * q);
        K.chain([[0, 0, 0], [c * 2 * q, 4 * q, s * 2 * q], [c * 0.6 * q, 9 * q, s * 0.6 * q], [c * 3.4 * q, (12.5 + (i % 3)) * q, s * 3.4 * q], [c * 6 * q, (10.6 + (i % 3)) * q, s * 6 * q]], 1 * q, 0.22 * q, i % 2 ? a1 : a2, g); gs.push([g, i]); }
      anims.push(t => gs.forEach(([g, i]) => { g.rotation.z = 0.12 * Math.sin(t * 2 + i + ph); g.rotation.x = 0.12 * Math.cos(t * 1.7 + i * 1.3 + ph); })); return { top: 16 * q }; }
    if (/^바람타래$/.test(n)) { const q = Math.max(r, 5) / 6, g = grp(K, 0, 0, 0), rs = []; for (let i = 0; i < 5; i++) rs.push(ring(K, (1.6 + i * 0.95) * q, 0.34 * q, glowM(i % 2 ? 0xd8ffe0 : 0x70e0a0, 0.75), Math.sin(i * 1.4) * 0.5 * q, (1 + i * 2) * q, Math.cos(i * 1.4) * 0.5 * q, g)); K.noSh(add(new T.ConeGeometry(4.6 * q, 10 * q, 16, 1, true), glowM(0x90f0b8, 0.22), 0, 5 * q, 0, g)).rotation.x = Math.PI; anims.push(t => { g.rotation.y = t * 5; rs.forEach((o, i) => { o.position.x = Math.sin(t * 3 + i * 1.4) * 0.6 * q; }); }); return { top: 11 * q }; }
    const dsd = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, side: T.DoubleSide, roughness: 0.6 }, o || {}));
    const sheet = (rows, m, par) => { const g = new T.BufferGeometry(), v = [], ix = [], w = rows[0].length; rows.forEach(R => R.forEach(p => v.push(...p))); for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < w - 1; b++) { const o = a * w + b; ix.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = new T.Mesh(g, m); o.castShadow = true; if (par) par.add(o); else add(g, m, 0, 0, 0); return o; };
    // 루비칸테 — 붉은 투구 머리 · 위로 굽은 두 뿔 · 한쪽 어깨를 덮고 바닥까지 늘어진 붉은 망토 · 푸른 잿빛 팔다리 · 붉게 타는 아랫단
    if (/^루비칸테$/.test(n)) { const q = Math.min(r, 18) / 14 * 1.75, rd = sm(0xb8202a, { roughness: 0.55 }), sk = sm(0xa8a4b4, { roughness: 0.5 }), dk = sm(0x3a3048), ds = dsd(0xb01c26);
      const H = humanoid(K, { k: q, m: sk, sk, tr: dk, chest: sk, pad: 0.9 }), h = H.head;
      const hm = add(new T.SphereGeometry(1.55 * q, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), rd, h[0], h[1] + 0.12 * q, h[2] - 0.12 * q); hm.scale.z = 1.05; add(new T.SphereGeometry(1.45 * q, 12, 8), dk, h[0], h[1] - 0.1 * q, h[2] + 0.05 * q);
      [-1, 1].forEach(sx => { K.chain([[sx * 1.2 * q, h[1] - 0.6 * q, 0], [sx * 3.1 * q, h[1] - 0.4 * q, 0], [sx * 3.7 * q, h[1] + 2.2 * q, 0], [sx * 2.9 * q, h[1] + 4.6 * q, 0.4 * q]], 0.5 * q, 0.1 * q, rd); [0, 1, 2].forEach(i => cone(K, 0.36 * q, [sx * 1.2 * q, h[1] + (0.6 - i * 0.7) * q, -0.4 * q], [sx * (2.7 - i * 0.2) * q, h[1] + (1.2 - i * 0.9) * q, -1.2 * q], rd)); add(new T.SphereGeometry(0.22 * q, 6, 5), glowM(0xffffff, 1), sx * 0.52 * q, h[1] + 0.12 * q, h[2] + 1.36 * q); });
      for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6; cone(K, 1.25 * q, [Math.sin(a) * 1.7 * q, 14.6 * q, -Math.cos(a) * 0.9 * q], [Math.sin(a) * 4.4 * q, 15.5 * q, -Math.cos(a) * 2 * q], rd); } // 목둘레 깃
      const cape = grp(K, 0, 0, 0), rows = []; for (let u = 0; u <= 8; u++) { const f = u / 8, R = []; for (let b = 0; b <= 14; b++) { const a = -2.35 + b / 14 * 3.7, w = 3.1 + 1.5 * f + 0.35 * Math.sin(b * 2.3) * f, rag = u === 8 ? (b % 3) * 0.9 : 0; R.push([Math.sin(a) * w * q, (15 - 14.4 * f + rag) * q, (-Math.cos(a) * w * 0.85 - f * f * 1.6) * q]); } rows.push(R); } sheet(rows, ds, cape);
      for (let i = 0; i < 5; i++) { const a = -1.9 + i * 0.75, o = add(new T.SphereGeometry(0.62 * q, 8, 6), dk, Math.sin(a) * 3.5 * q, 13 * q, -Math.cos(a) * 3 * q, cape); o.scale.set(1, 1.5, 0.5); } // 망토 어깨의 짙은 무늬
      const fl = []; for (let i = 0; i < 6; i++) { const a = -2.1 + i * 0.6, o = K.noSh(add(new T.ConeGeometry(0.6 * q, 2.6 * q, 7), glowM(i % 2 ? 0xffb040 : 0xff6a2a, 0.6), Math.sin(a) * 4.7 * q, 1.3 * q, (-Math.cos(a) * 4 - 1.4) * q)); fl.push([o, i]); }
      anims.push(t => { cape.rotation.x = 0.03 * Math.sin(t * 1.4 + ph); cape.rotation.z = 0.025 * Math.sin(t * 1.1 + ph); fl.forEach(([o, i]) => o.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 5 + i * 1.7 + ph))); }); K.beast(); return { top: 23 * q, ls: 6 }; }
    // 연옥 마법진 — 바깥 고리에 선 세모(파랑) · 네모(주황) 무늬
    if (/^(파란|주황) 마법진$/.test(n)) { const q = Math.max(r, 4) / 5, b = n[0] === '파', c = b ? 0x3a9aff : 0xff8a2a, g = grp(K, 0, 0, 0), R = 5 * q; K.noSh(add(new T.CircleGeometry(R, 24), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false }), 0, R + 1 * q, 0, g)); K.noSh(add(new T.TorusGeometry(R, 0.4 * q, 6, 30), glowM(c, 0.95), 0, R + 1 * q, 0, g));
      const nn = b ? 3 : 4, pt = i => { const a = Math.PI / 2 + i / nn * Math.PI * 2 + (b ? 0 : Math.PI / 4); return [Math.cos(a) * R * 0.78, R + 1 * q + Math.sin(a) * R * 0.78, 0]; }; for (let i = 0; i < nn; i++) { const A = pt(i), B = pt(i + 1); const o = new T.Mesh(new T.CylinderGeometry(0.55 * q, 0.55 * q, Math.hypot(A[0] - B[0], A[1] - B[1]) + 0.9 * q, 6), new T.MeshBasicMaterial({ color: b ? 0x1a6ae8 : 0xe86a10 })); o.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0); o.rotation.z = Math.atan2(B[1] - A[1], B[0] - A[0]) - Math.PI / 2; g.add(o); }
      anims.push(t => { g.scale.setScalar(1 + 0.03 * Math.sin(t * 3 + ph)); }); return { top: 11.5 * q }; }
    if (/^불덩이$/.test(n)) { const q = Math.max(r, 4) / 4.5, g = grp(K, 0, 0, 0); add(new T.SphereGeometry(2.6 * q, 12, 9), lit(0xffc850, 0.50), 0, 3.6 * q, 0, g); const fs = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, o = K.noSh(add(new T.ConeGeometry(1.1 * q, 4.6 * q, 7), glowM(i % 2 ? 0xffa030 : 0xff5a1a, 0.65), Math.cos(a) * 1.7 * q, 5 * q, Math.sin(a) * 1.7 * q, g)); fs.push([o, i]); } anims.push(t => { g.rotation.y = t * 2; fs.forEach(([o, i]) => o.scale.y = 0.8 + 0.4 * Math.abs(Math.sin(t * 7 + i + ph))); }); return { top: 8 * q }; }
    // 불꽃 요마 · 업화의 요마 — 붉은 살갗에 불꽃을 두른 작은 마인
    if (/^(불꽃 요마|업화의 요마)$/.test(n)) { const big = n[0] === '업', q = Math.max(r, 7) / 13 * (big ? 1.25 : 1.35), bd = sm(big ? 0x7a2018 : 0xa8482a), tr = sm(0x4a2a28), H = humanoid(K, { k: q, m: bd, sk: bd, tr, chest: bd }), h = H.head, fs = [];
      for (let i = 0; i < (big ? 9 : 6); i++) { const a = i / (big ? 9 : 6) * 6.283, o = K.noSh(add(new T.ConeGeometry(0.95 * q, (big ? 5.4 : 4.2) * q, 7), glowM(i % 2 ? 0xffc040 : 0xff6a20, 0.7), Math.cos(a) * 1 * q, h[1] + 2.2 * q, Math.sin(a) * 1 * q)); o.rotation.z = -Math.cos(a) * 0.3; o.rotation.x = Math.sin(a) * 0.3; fs.push([o, i]); }
      H.hands.forEach((d, i) => { const o = K.noSh(add(new T.ConeGeometry(1 * q, 4 * q, 7), glowM(0xff8a30, 0.7), d[0], d[1] + 1.6 * q, d[2])); fs.push([o, i + 9]); }); [-1, 1].forEach(sx => { cone(K, 0.5 * q, [sx * 2.5 * q, 14.3 * q, 0], [sx * 4.6 * q, 17 * q, -0.4 * q], tr); add(new T.SphereGeometry(0.24 * q, 6, 5), glowM(0xffe080, 1), sx * 0.5 * q, h[1] + 0.1 * q, h[2] + 1.3 * q); });
      anims.push(t => fs.forEach(([o, i]) => o.scale.y = 0.75 + 0.45 * Math.abs(Math.sin(t * 5 + i * 1.3 + ph)))); K.beast(); return { top: 21 * q }; }
    // 골베자 — 금테 두른 검은 갑옷 · 뿔 솟은 큰 어깨 · 사슴뿔 투구 · 남색 망토 · 어깨 뒤로 솟은 검은 용 · 큰 검
    if (/^골베자(의 환영)?$/.test(n)) { const gh = /환영/.test(n), q = Math.min(r, 18) / 14 * 1.85, bk = gh ? K.ghostM(0x5a4a90, 0.5) : sm(0x23222c, { metalness: 0.45, roughness: 0.4 }), gd = gh ? K.ghostM(0x9a80e0, 0.6) : sm(0x8a6a42, { metalness: 0.5, roughness: 0.35 }), cp = gh ? new T.MeshBasicMaterial({ color: 0x4a48a0, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false }) : dsd(0x2a3078), st = gh ? K.ghostM(0xc0b0ff, 0.6) : sm(0xc8c4cc, { metalness: 0.6, roughness: 0.25 });
      const H = humanoid(K, { k: q, m: bk, sk: bk, tr: gd, chest: bk, pad: 1.9 }), h = H.head;
      [-1, 1].forEach(sx => { const sh = add(new T.SphereGeometry(2.3 * q, 12, 9), bk, sx * 3.3 * q, 14.5 * q, 0); sh.scale.set(1.1, 0.8, 1); [0, 1].forEach(i => { const o = add(new T.TorusGeometry((2.2 - i * 0.5) * q, 0.2 * q, 5, 18), gd, sx * (3.4 + i * 0.7) * q, (14.7 + i * 0.4) * q, 0); o.rotation.y = Math.PI / 2; }); cone(K, 0.6 * q, [sx * 4.4 * q, 15.6 * q, 0], [sx * 5.6 * q, 18.8 * q, 0], gd);
        K.chain([[sx * 0.9 * q, h[1] + 0.9 * q, 0], [sx * 2.2 * q, h[1] + 2.2 * q, -0.2 * q], [sx * 2.3 * q, h[1] + 4.4 * q, 0]], 0.34 * q, 0.09 * q, gd); cone(K, 0.2 * q, [sx * 2.2 * q, h[1] + 2.4 * q, 0], [sx * 3.5 * q, h[1] + 3.6 * q, 0], gd); add(new T.SphereGeometry(0.2 * q, 6, 5), glowM(0xff5a4a, 1), sx * 0.5 * q, h[1] + 0.05 * q, h[2] + 1.36 * q); });
      cone(K, 1.4 * q, [0, h[1] + 0.7 * q, h[2]], [0, h[1] + 3 * q, h[2] - 0.2 * q], bk); stick(K, new T.BoxGeometry(0.3 * q, 2.4 * q, 0.4 * q), gd, [0, h[1] - 1 * q, h[2] + 1.35 * q], [0, h[1] + 1.4 * q, h[2] + 1.2 * q]);
      const rows = []; for (let u = 0; u <= 6; u++) { const f = u / 6, R = []; for (let b = 0; b <= 8; b++) { const x = (b / 8 - 0.5) * 2; R.push([x * (2.8 + 2.4 * f) * q, (14.6 - 14 * f) * q, (-1.7 - 2.4 * f + 0.4 * Math.sin(b * 2) * f) * q]); } rows.push(R); } const cg = grp(K, 0, 0, 0); sheet(rows, cp, cg);
      const dg = grp(K, 0, 13 * q, -1.6 * q), dr = gh ? bk : sm(0x3a3a4c, { metalness: 0.3, roughness: 0.4 }); K.chain([[-1 * q, 0, 0], [-1.8 * q, 5 * q, -1.4 * q], [1.4 * q, 9.4 * q, -1 * q], [5.2 * q, 8.8 * q, 0.6 * q], [7.2 * q, 6 * q, 2.4 * q]], 0.95 * q, 0.75 * q, dr, dg);
      for (let i = 0; i < 7; i++) { const f = i / 6, x = -1.6 + f * 7, y = 4 + Math.sin(f * 2.6) * 6; cone(K, 0.36 * q, [x * q, (y + 0.2) * q, -0.7 * q], [(x - 0.9 + f * 1.4) * q, (y + 2.3) * q, -1.4 * q], gh ? gd : bk, dg); }
      const hdD = add(new T.ConeGeometry(1.35 * q, 4.2 * q, 6), dr, 8 * q, 4.8 * q, 3.6 * q, dg); hdD.rotation.set(1.9, 0, -0.6); [-1, 1].forEach(sx => { cone(K, 0.34 * q, [(7.2 + sx * 0.6) * q, 6.2 * q, 2.6 * q], [(6.6 + sx * 1.9) * q, 8.8 * q, 1 * q], gh ? gd : bk, dg); add(new T.SphereGeometry(0.26 * q, 6, 5), glowM(0x9a80ff, 1), (7.9 + sx * 0.8) * q, 5.6 * q, 3.7 * q, dg); });
      const hd = H.hands[0]; cyl(K, 0.34 * q, 0.34 * q, [hd[0] + 1.4 * q, hd[1] + 1.4 * q, hd[2] - 0.6 * q], [hd[0] - 1 * q, hd[1] - 0.9 * q, hd[2] + 0.4 * q], gd); stick(K, new T.BoxGeometry(4 * q, 0.7 * q, 0.7 * q), gd, [hd[0] - 1 * q, hd[1] - 1.1 * q, hd[2] + 0.4 * q], [hd[0] - 1.3 * q, hd[1] - 1.5 * q, hd[2] + 0.6 * q]);
      stick(K, new T.BoxGeometry(1.9 * q, 11.5 * q, 0.5 * q), st, [hd[0] - 1.2 * q, hd[1] - 1.2 * q, hd[2] + 0.6 * q], [hd[0] - 8.6 * q, 0.9 * q, hd[2] + 6 * q]); cone(K, 0.95 * q, [hd[0] - 8.4 * q, 1 * q, hd[2] + 5.9 * q], [hd[0] - 10 * q, 0.4 * q, hd[2] + 7.1 * q], st);
      anims.push(t => { dg.rotation.z = 0.05 * Math.sin(t * 1.2 + ph); dg.rotation.y = 0.1 * Math.sin(t * 0.9 + ph); cg.rotation.x = 0.03 * Math.sin(t * 1.5 + ph); }); if (!gh) K.beast(); return { top: 24 * q, ls: 6 }; }
    // 바람 구체 — 소용돌이치는 연푸른 공
    if (/^바람 구체$/.test(n)) { const q = Math.max(r, 3.5) / 4, g = grp(K, 0, 4 * q, 0); K.noSh(add(new T.SphereGeometry(2.6 * q, 14, 10), new T.MeshStandardMaterial({ color: 0x58b8e0, transparent: true, opacity: 0.6, roughness: 0.25, depthWrite: false }), 0, 0, 0, g)); [0, 1, 2].forEach(i => { const o = K.noSh(add(new T.TorusGeometry(3.2 * q, 0.22 * q, 5, 26, 4.6), sm(0x3a88c0, { roughness: 0.4 }), 0, 0, 0, g)); o.rotation.set(i * 1.05, i * 0.8, 0); }); anims.push(t => { g.rotation.y = t * 3 + ph; g.rotation.x = 0.4 * Math.sin(t + ph); }); return { top: 8.5 * q }; }
    // 흑룡(골베자가 부르는 검은 용) — 길게 굽은 검은 몸 · 등 가시 · 큰 날개 · 보랏빛 눈
    if (/^흑룡$/.test(n)) { const q = Math.min(Math.max(r, 7), 18) / 12, m = sm(0x2c2c3c, { metalness: 0.3, roughness: 0.4 }), sp = sm(0x5a5480), mb = dsd(0x3a2c60), g = grp(K, 0, 0, 0);
      K.chain([[0, 9 * q, -14 * q], [0, 5 * q, -9 * q], [0, 8 * q, -3 * q], [0, 11 * q, 3 * q], [0, 13 * q, 8 * q]], 0.7 * q, 1.7 * q, m, g); for (let i = 0; i < 8; i++) { const z = -11 + i * 2.5, y = [6.4, 6.4, 7, 8.4, 10, 11.4, 12.6, 13.6][i]; cone(K, 0.5 * q, [0, (y + 0.6) * q, z * q], [0, (y + 3.4) * q, (z - 1.6) * q], sp, g); }
      const hh = add(new T.ConeGeometry(2 * q, 6 * q, 6), m, 0, 12.6 * q, 11 * q, g); hh.rotation.x = 1.85; [-1, 1].forEach(sx => { cone(K, 0.5 * q, [sx * 1 * q, 14 * q, 8.6 * q], [sx * 2.8 * q, 17 * q, 5 * q], sp, g); add(new T.SphereGeometry(0.36 * q, 6, 5), glowM(0xb080ff, 1), sx * 1.1 * q, 13.6 * q, 10.4 * q, g);
        const w = grp(K, sx * 1.4 * q, 10.5 * q, 0); g.add(w); sheet([[[0, 0, 2 * q], [sx * 5 * q, 6 * q, 1 * q], [sx * 12 * q, 8 * q, -1 * q]], [[0, 0, 0], [sx * 5 * q, 3.4 * q, -2 * q], [sx * 12.6 * q, 3 * q, -4 * q]], [[0, 0, -2 * q], [sx * 4 * q, 0.6 * q, -5 * q], [sx * 9 * q, -1 * q, -7 * q]]], mb, w); [[5, 6, 1], [12, 8, -1]].forEach((e, i) => cyl(K, 0.4 * q, 0.2 * q, i ? [sx * 5 * q, 6 * q, 1 * q] : [0, 0, 2 * q], [sx * e[0] * q, e[1] * q, e[2] * q], m, w)); anims.push(t => { w.rotation.z = sx * 0.18 * Math.sin(t * 2.2 + ph); }); });
      K.beast(); return { top: 20 * q, ls: 6 }; }
    // 혜성(제로무스가 떨어뜨린 돌) — 모난 잿빛 바위 · 붉은 금
    if (/^혜성$/.test(n)) { const q = Math.max(r, 5) / 7, m = K.S(0x7a7480, { flatShading: true, roughness: 0.85 }), g = grp(K, 0, 0, 0); add(new T.IcosahedronGeometry(5.4 * q, 0), m, 0, 4.4 * q, 0, g); add(new T.IcosahedronGeometry(3.2 * q, 0), m, 3.6 * q, 2.6 * q, 1.4 * q, g); add(new T.IcosahedronGeometry(2.7 * q, 0), m, -3.6 * q, 2 * q, -1.6 * q, g); [0, 1, 2].forEach(i => { const o = K.noSh(add(new T.OctahedronGeometry(1 * q), glowM(0xff6a50, 0.8), Math.cos(i * 2.1) * 4.6 * q, (5 + i * 0.9) * q, Math.sin(i * 2.1) * 4.6 * q, g)); o.scale.set(0.5, 1.5, 0.5); }); g.rotation.y = ph * 3; return { top: 11 * q, ls: 4 }; }
    // 독성 거품 — 떠다니는 초록 방울
    if (/^독성 거품$/.test(n)) { const q = Math.max(r, 4) / 5, g = grp(K, 0, 0, 0); K.noSh(add(new T.SphereGeometry(4 * q, 14, 10), new T.MeshStandardMaterial({ color: 0x8ad040, transparent: true, opacity: 0.5, roughness: 0.2, depthWrite: false }), 0, 5.4 * q, 0, g)); add(new T.SphereGeometry(1.7 * q, 10, 8), lit(0x6a9a30, 0.33), 0, 5 * q, 0, g); K.noSh(add(new T.SphereGeometry(0.8 * q, 8, 6), glowM(0xf0ffd0, 0.9), -1.6 * q, 7 * q, 2.2 * q, g)); anims.push(t => { g.position.y = 0.8 * q * Math.sin(t * 2.4 + ph * 5); }); return { top: 10.5 * q, ls: 4 }; }
    // 제로무스 — 불룩한 큰 머리(붉은 눈구멍 · 푸른 수정 셋) · 벌린 턱과 어금니 · 굵은 두 팔 · 푸른 박쥐 날개 · 갈비뼈 꼬리
    if (/^제로무스$/.test(n)) { const q = Math.min(r, 24) / 14 * 1.5, m = sm(0x8a8494, { roughness: 0.55 }), dk = sm(0x4a4458), rd = sm(0x8a2a34), bl = lit(0x2a9af0, 0.44), mb = dsd(0x3a6aa8, { roughness: 0.5 }), bn = sm(0xc8c0b8);
      const hd = add(new T.SphereGeometry(4.8 * q, 18, 14), m, 0, 14 * q, 1 * q); hd.scale.set(1.2, 0.95, 1.05); [-1, 1].forEach(sx => { const e = add(new T.SphereGeometry(1.5 * q, 10, 8), rd, sx * 2.6 * q, 14.8 * q, 4.6 * q); e.scale.set(1.2, 0.7, 0.7); const c = add(new T.OctahedronGeometry(1 * q), bl, sx * 5 * q, 12.8 * q, 3.4 * q); c.scale.y = 1.5;
        K.chain([[sx * 3.4 * q, 11.4 * q, 4.4 * q], [sx * 4.4 * q, 8.6 * q, 6 * q], [sx * 3 * q, 6.4 * q, 6.6 * q]], 0.6 * q, 0.14 * q, bn); K.chain([[sx * 5 * q, 16 * q, 0], [sx * 7.6 * q, 17 * q, -0.6 * q], [sx * 8.6 * q, 20.4 * q, 0]], 0.8 * q, 0.14 * q, m);
        K.chain([[sx * 5 * q, 11.5 * q, 0], [sx * 9.6 * q, 10.6 * q, 1.6 * q], [sx * 11 * q, 6.6 * q, 5 * q], [sx * 9.8 * q, 4.6 * q, 7.6 * q]], 1.8 * q, 1 * q, m); for (let i = 0; i < 4; i++) cone(K, 0.45 * q, [sx * (9.2 + i * 0.5) * q, 4.4 * q, 7.8 * q], [sx * (8.2 + i * 1.1) * q, 2 * q, 10 * q], bn);
        const w = grp(K, sx * 4 * q, 16 * q, -2 * q), tip = [[5, 7, -1], [13, 8, -2], [20, 4, -3]], low = [[3, -1, -1], [8, 0, -2], [13, -1.5, -3], [18, 0.5, -3]]; tip.forEach((p, i) => cyl(K, (0.7 - i * 0.18) * q, (0.5 - i * 0.15) * q, i ? tip[i - 1].map((v, a) => (a ? v : sx * v) * q) : [0, 0, 0], [sx * p[0] * q, p[1] * q, p[2] * q], m, w));
        const top = [[0, 0, 0], [5, 7, -1], [13, 8, -2], [20, 4, -3]]; sheet([top.map(p => [sx * p[0] * q, p[1] * q, p[2] * q]), [[0, -1, 0], ...low.slice(1)].map(p => [sx * p[0] * q, p[1] * q, p[2] * q])], mb, w); low.forEach((p, i) => cyl(K, 0.28 * q, 0.1 * q, [sx * tip[Math.min(i >> 1, 2)][0] * q, tip[Math.min(i >> 1, 2)][1] * q, tip[Math.min(i >> 1, 2)][2] * q], [sx * p[0] * q, p[1] * q, p[2] * q], bn, w)); anims.push(t => { w.rotation.z = sx * 0.1 * Math.sin(t * 1.3 + ph); }); });
      const jc = add(new T.OctahedronGeometry(1.1 * q), bl, 0, 12.2 * q, 6.2 * q); jc.scale.y = 1.7; const mo = add(new T.SphereGeometry(2 * q, 12, 8), lit(0x5a0a18, 0.33), 0, 9.6 * q, 3.6 * q); mo.scale.set(1.1, 0.8, 0.8); for (let i = 0; i < 6; i++) cone(K, 0.3 * q, [(i - 2.5) * 0.7 * q, 10.8 * q, 5 * q], [(i - 2.5) * 0.7 * q, 9 * q, 5.4 * q], bn);
      for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; cone(K, 0.7 * q, [Math.sin(a) * 4.6 * q, 17.4 * q, -0.6 * q], [Math.sin(a) * 6 * q, (20.6 - Math.abs(a) * 1.2) * q, -2.4 * q], dk); }
      K.chain([[0, 11 * q, 0], [0, 6 * q, -0.6 * q], [0, 2.6 * q, 0.6 * q], [1.6 * q, 0.6 * q, 2.6 * q]], 2.6 * q, 0.5 * q, rd); for (let i = 0; i < 5; i++) { const o = add(new T.TorusGeometry((2.9 - i * 0.35) * q, 0.24 * q, 5, 18, Math.PI * 1.5), bn, 0, (9 - i * 1.5) * q, -0.2 * q); o.rotation.x = Math.PI / 2; o.rotation.z = 2.35; }
      anims.push(t => { hd.scale.y = 0.95 + 0.012 * Math.sin(t * 1.6 + ph); }); K.beast(); return { top: 23 * q, ls: 6 }; }
    return 0;
  });

  // ═════════ 홍련 연합 레이드 리턴 투 이발리스 (왕도 라바나스터 · 대등대 리도르아나 · 오본느 수도원)
  window.JamMD.raid(function ivalice(K, n) {
    const { T, add, S, glowM, eyeM, lit, anims, ph, r } = K, k = r / 8;
    const V = (x, y, z) => [x * k, y * k, z * k], met = (c, ro) => S(c, { metalness: 0.5, roughness: ro == null ? 0.4 : ro }), sm = (c, ro) => S(c, { flatShading: false, roughness: ro == null ? 0.7 : ro }), ds = c => S(c, { side: T.DoubleSide, roughness: 0.75 });
    const box = (w, h, d, m, x, y, z, par) => add(new T.BoxGeometry(w * k, h * k, d * k), m, x * k, y * k, z * k, par);
    const ball = (R, m, x, y, z, par) => add(new T.SphereGeometry(R * k, 18, 12), m, x * k, y * k, z * k, par);
    const eyes = (x, y, z, c, R, par) => [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry((R || 0.4) * k, 8, 6), eyeM(c), sx * x * k, y * k, z * k, par)));
    // 긴 무기(창 · 검): 손 h 에서 위로
    const blade = (q, h, L, w, m, hm) => { cyl(K, 0.22 * q, 0.22 * q, [h[0], h[1] - 1 * q, h[2]], [h[0], h[1] + 1.2 * q, h[2]], hm); add(new T.BoxGeometry(2.6 * q, 0.4 * q, 0.5 * q), hm, h[0], h[1] + 1.3 * q, h[2]); add(new T.BoxGeometry(w * q, L * q, 0.28 * q), m, h[0], h[1] + (1.4 + L / 2) * q, h[2]); cone(K, w * 0.6 * q, [h[0], h[1] + (1.4 + L) * q, h[2]], [h[0], h[1] + (3 + L) * q, h[2]], m); };
    const lance = (q, h, L, m, tip) => { cyl(K, 0.3 * q, 0.3 * q, [h[0], 0.4 * q, h[2]], [h[0], L * q, h[2]], m); cone(K, 0.9 * q, [h[0], L * q, h[2]], [h[0], (L + 4.4) * q, h[2]], tip); };
    const cape = (q, m, w, y0) => { const c = add(new T.CylinderGeometry(1.8 * q, (w || 4) * q, (y0 || 13) * q, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76), m, 0, (y0 || 13) / 2 * q + 0.6 * q, -0.4 * q); return c; };
    const crystal = (c, H, N) => { const m = S(c, { transparent: true, opacity: 0.82, roughness: 0.12, emissive: c, emissiveIntensity: 0.25 }); add(new T.CylinderGeometry(2.2 * k, 3.6 * k, H * k, 6), m, 0, H / 2 * k, 0); cone(K, 2.2 * k, V(0, H, 0), V(0, H + 4, 0), m); for (let i = 0; i < (N || 5); i++) { const a = i / (N || 5) * 6.28 + ph; cone(K, 1.3 * k, V(Math.cos(a) * 3, 0, Math.sin(a) * 3), V(Math.cos(a) * 5.4, H * (0.5 + 0.12 * (i % 3)), Math.sin(a) * 5.4), m); } return { top: (H + 5) * k }; };
    const tower = (c, H, w, gl) => { const m = S(c, { roughness: 0.85 }), d = S(0x5a5048, { roughness: 0.9 }); add(new T.CylinderGeometry(w * 0.8 * k, w * k, H * k, 8), m, 0, H / 2 * k, 0); for (let i = 1; i < 4; i++) add(new T.CylinderGeometry(w * 0.98 * k, w * 1.04 * k, 1 * k, 8), d, 0, H * i / 4 * k, 0); cone(K, w * 0.8 * k, V(0, H, 0), V(0, H + w, 0), d); if (gl) K.noSh(add(new T.CylinderGeometry(w * 0.84 * k, w * 0.94 * k, 0.6 * k, 8), glowM(gl, 0.85), 0, H * 0.62 * k, 0)); return { top: (H + w + 1) * k }; };
    const orb = (c, R, y) => { const a = add(new T.SphereGeometry(R * k, 20, 14), S(c, { transparent: true, opacity: 0.82, roughness: 0.2, emissive: c, emissiveIntensity: 0.45, flatShading: false }), 0, y * k, 0), h = K.noSh(add(new T.SphereGeometry(R * 1.3 * k, 14, 10), glowM(c, 0.2), 0, y * k, 0)); anims.push(t => { h.scale.setScalar(1 + 0.08 * Math.sin(t * 3 + ph)); a.position.y = (y + Math.sin(t * 1.6 + ph) * 0.4) * k; }); return { top: (y + R + 1.6) * k }; };

    // ── 왕도 라바나스터
    if (/^배덕의 황제 마티우스$/.test(n)) { const q = 1.35 * k, sk = sm(0x8fb8d8), bl = sm(0x2a4a86, 0.45), gd = met(0xc8a860), ice = S(0xbfeaff, { transparent: true, opacity: 0.8, roughness: 0.15, emissive: 0x70c0f0, emissiveIntensity: 0.3 }); // 푸른 몸 · 뿔관 · 삼지창 · 등 뒤 얼음 날개 · 앞에 안긴 얼음의 여신
      const H = humanoid(K, { k: q, m: bl, sk, tr: gd, robe: ds(0x24508c), chest: sk, pad: 1.5 }), h = H.head; for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42; cone(K, 0.4 * q, [Math.sin(a) * 1.2 * q, h[1] + 0.8 * q, h[2]], [Math.sin(a) * 3.6 * q, h[1] + (4.6 - Math.abs(i - 2) * 0.7) * q, h[2] - 0.6 * q], gd); } eyes(0.7, 1.35 * 16.9, 2, 0xffe080, 0.32);
      [-1, 1].forEach(sx => [0, 1, 2].forEach(i => cone(K, 1 * q, [sx * 1.8 * q, (13.4 - i) * q, -1.4 * q], [sx * (9 - i * 1.4) * q, (19 - i * 5.2) * q, -4 * q], ice))); const a = H.hands[1]; lance(q, a, 17, gd, ice); [-1, 1].forEach(sx => cone(K, 0.5 * q, [a[0] + sx * 0.6 * q, 16 * q, a[2]], [a[0] + sx * 2 * q, 20.4 * q, a[2]], ice));
      const w = sm(0xf0faff, 0.35); ball(1.5, w, 0, 16.4, 4.2); add(new T.CylinderGeometry(0.9 * k, 1.8 * k, 8 * k, 12), w, 0, 11 * k, 4 * k); K.beast(); return { top: 24.4 * q, ls: 5 }; }
    if (/^얼음의 여신$/.test(n)) { const w = S(0xe4f6ff, { transparent: true, opacity: 0.9, roughness: 0.15, emissive: 0x90d0f0, emissiveIntensity: 0.3, flatShading: false }); const H = humanoid(K, { k: 1.1 * k, m: w, sk: w, tr: w, robe: S(0xcfeeff, { side: T.DoubleSide, transparent: true, opacity: 0.8 }), pad: 0.8 }), h = H.head; K.chain([[0, h[1] + 0.8 * k, -0.8 * k], [0, h[1] - 3 * k, -3 * k], [0, h[1] - 9 * k, -3.6 * k]], 1.4 * k, 0.4 * k, w); anims.push(t => { K.g.rotation.y += 0; void t; }); K.beast(); return { top: H.top + 1 * k }; }
    if (/^(얼음 원소|얼음의 하인)$/.test(n)) { const m = S(0xa8e4ff, { transparent: true, opacity: 0.88, roughness: 0.15, emissive: 0x60b0e0, emissiveIntensity: 0.35 }), g = grp(K, 0, 6 * k, 0); add(new T.OctahedronGeometry(3.6 * k, 0), m, 0, 0, 0, g).scale.y = 1.3; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; cone(K, 0.9 * k, V(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4), V(Math.cos(a) * 6, 1.6, Math.sin(a) * 6), m, g); } eyes(1, 0.6, 2.9, 0xffffff, 0.5, g); anims.push(t => { g.position.y = (6 + Math.sin(t * 2 + ph) * 0.6) * k; }); return { top: 12.4 * k }; }
    if (/^(블리자가 기둥|블리자드 기둥)$/.test(n)) return crystal(0x9fe0ff, /가 기둥/.test(n) ? 14 : 9, 6);
    if (/^기포$/.test(n)) { const m = S(0x3aa0e0, { transparent: true, opacity: 0.42, roughness: 0.08, emissive: 0x2080d0, emissiveIntensity: 0.3, flatShading: false, depthWrite: false }), b = ball(6.4, m, 0, 7, 0); K.noSh(ball(1.1, S(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), -2.2, 9.6, 4.6)); anims.push(t => { b.scale.setScalar(1 + 0.05 * Math.sin(t * 2 + ph)); }); return 15 * k; }
    if (/^물 구체$|^물거품$/.test(n)) return orb(0x4aa0f0, 5, 6);
    if (/^수로 두꺼비$/.test(n)) { const m = sm(0x6a9a5a, 0.5), b = sm(0xd8d0a0); ball(5, m, 0, 5, 0).scale.set(1.15, 0.8, 1.1); ball(3.8, b, 0, 3.8, 2.2).scale.set(1.1, 0.7, 1); [-1, 1].forEach(sx => { ball(1.4, m, sx * 2.8, 8.4, 2.6); K.noSh(ball(0.75, eyeM(0xffd040), sx * 3, 8.7, 3.6)); ball(2, m, sx * 4.6, 1.6, -1.8).scale.set(0.8, 0.8, 1.5); ball(1.1, m, sx * 4, 0.9, 4.2).scale.z = 1.5; }); K.beast(); return { top: 11 * k }; }
    if (/^푸른 파수꾼$/.test(n)) { const m = sm(0x3a68b8, 0.4), l = sm(0xb8d4f0), f = ds(0x5a90e0), g = grp(K, 0, 8 * k, 0); ball(4, m, 0, 0, 0, g).scale.set(0.8, 1, 1.9); ball(3, l, 0, -1.4, 1, g).scale.set(0.8, 0.7, 1.7); cone(K, 2.4 * k, V(0, 0.2, 6), V(0, -0.6, 10.6), m, g); eyes(1.8, 1, 6.6, 0xff5a4a, 0.55, g); [-1, 1].forEach(sx => { const w = add(new T.BoxGeometry(7 * k, 0.4 * k, 4 * k), f, sx * 5.4 * k, -0.4 * k, 0.6 * k, g); w.rotation.z = sx * -0.4; w.rotation.y = sx * 0.3; }); cone(K, 1.2 * k, V(0, 3, 0), V(0, 7.6, -2.6), f, g); cone(K, 1.8 * k, V(0, 0, -6), V(0, 3.4, -12), f, g); anims.push(t => { g.position.y = (8 + Math.sin(t * 1.6 + ph) * 0.7) * k; g.rotation.z = 0.06 * Math.sin(t * 1.2); }); K.beast(); return { top: 17.5 * k, ls: 4.4 }; }
    if (/^(붉은|검은) 초코보$/.test(n)) { const c = /붉은/.test(n) ? 0xc83a34 : 0x3c3848, m = sm(c), o = met(0xe0a040, 0.6); ball(4, m, 0, 8, -0.6).scale.set(0.85, 0.95, 1.25); K.chain([V(0, 10, 2.6), V(0, 14, 4.4), V(0, 17, 4)], 1.8 * k, 1.3 * k, m); ball(2, m, 0, 18, 4.4); cone(K, 0.9 * k, V(0, 17.8, 5.8), V(0, 17.2, 9), o); eyes(1.3, 18.6, 5.6, 0xffffff, 0.35); [0, 1, 2].forEach(i => cone(K, 0.5 * k, V(0, 19.4, 3.8 - i), V(0, 22.6 - i * 0.6, 1.6 - i * 1.6), m)); [-1, 1].forEach(sx => { ball(2.6, m, sx * 3.4, 8.4, -0.8).scale.set(0.4, 0.9, 1.4); cyl(K, 0.6 * k, 0.45 * k, V(sx * 1.8, 5.4, 0), V(sx * 1.9, 0.6, 0.4), o); box(1.6, 0.6, 3, o, sx * 1.9, 0.3, 1.2); }); [-1, 0, 1].forEach(i => cone(K, 1 * k, V(i * 1.2, 9, -5), V(i * 3, 12.6, -9.6), m)); K.beast(); return { top: 23 * k }; }
    if (/시크족 도적$/.test(n)) { const m = sm(0xb0886a), cl = sm(0x6a4a34, 0.9), st = met(0x9a9aa2); const H = humanoid(K, { k: 1.05 * k, m, sk: m, tr: cl, chest: m, pad: 1.7 }), h = H.head; ball(4.4, m, 0, 12, 0.6); add(new T.CylinderGeometry(4 * k, 4.4 * k, 2.4 * k, 16), cl, 0, 8.8 * k, 0.4 * k); ball(1, sm(0xd0a088), 0, h[1] / k - 0.2, h[2] / k + 1.7).scale.z = 0.6; eyes(0.7, h[1] / k + 0.5, 1.7, 0xffe0a0, 0.25); [-1, 1].forEach(sx => cone(K, 0.7 * k, [sx * 1.1 * k, h[1] + 0.8 * k, h[2]], [sx * 2.4 * k, h[1] + 1.9 * k, h[2] - 0.2 * k], m)); const a = H.hands[1]; cyl(K, 0.4 * k, 0.5 * k, [a[0], a[1] - 2 * k, a[2]], [a[0], a[1] + 7 * k, a[2]], cl); ball(1.9, st, a[0] / k, a[1] / k + 7.6, a[2] / k); K.beast(); return { top: H.top + 2 * k }; }
    if (/^통제자 하쉬말림$|^데미하쉬말림$/.test(n)) { const q = 1.3 * k, m = S(0x8a6a48, { roughness: 0.6 }), gd = met(0xd8a840), dk = S(0x3c2c24, { roughness: 0.8 }), mn = S(0xe8b850, { roughness: 0.7 }); // 사자 갈기 · 넓은 어깨 · 두 팔이 칼날
      const H = humanoid(K, { k: q, m: dk, sk: m, tr: gd, chest: m, arm: gd, hand: dk, pad: 2.4 }), h = H.head; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; cone(K, 1 * q, [Math.cos(a) * 1.2 * q, h[1] + Math.sin(a) * 1.2 * q, h[2] - 0.4 * q], [Math.cos(a) * 4.4 * q, h[1] + Math.sin(a) * 4.4 * q, h[2] - 1.8 * q], mn); } const sn = add(new T.BoxGeometry(1.5 * q, 1.1 * q, 1.4 * q), m, h[0], h[1] - 0.4 * q, h[2] + 1.4 * q); void sn; [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.28 * q, 8, 6), eyeM(0xff8030), sx * 0.6 * q, h[1] + 0.4 * q, h[2] + 1.3 * q)));
      H.hands.forEach((a, i) => { const b = add(new T.BoxGeometry(0.5 * q, 2 * q, 9 * q), i ? lit(0xff7a30, 0.55) : gd, a[0] + (i ? 1 : -1) * 0.7 * q, a[1] - 0.4 * q, a[2] + 3.4 * q); void b; cone(K, 1 * q, [a[0] + (i ? 1 : -1) * 0.7 * q, a[1] - 0.4 * q, a[2] + 7.8 * q], [a[0] + (i ? 1 : -1) * 0.7 * q, a[1] - 0.4 * q, a[2] + 11 * q], gd); }); [-1, 1].forEach(sx => cone(K, 1.1 * q, [sx * 3 * q, 14.6 * q, 0], [sx * 5.6 * q, 19 * q, -1 * q], gd)); K.beast(); return { top: 22.4 * q, ls: 5 }; }
    if (/^(통제|지배|복종)의 탑$/.test(n)) return tower(0xb8a888, /지배/.test(n) ? 20 : 22, /지배/.test(n) ? 7 : 5, 0xffb040);
    if (/^망치$/.test(n)) { const m = S(0xa88860, { roughness: 0.9 }), g = grp(K, 0, 16 * k, 0); box(9, 7, 7, m, 0, 0, 0, g); cyl(K, 1 * k, 1 * k, V(0, 3, 0), V(0, 12, 0), S(0x6a5040), g); anims.push(t => { g.position.y = (15 + Math.sin(t * 2) * 1.4) * k; }); return { top: 30 * k }; }
    if (/^모래공$/.test(n)) { const m = S(0xd8bc80, { roughness: 1 }), g = grp(K, 0, 6.6 * k, 0); add(new T.IcosahedronGeometry(5.6 * k, 1), m, 0, 0, 0, g); ring(K, 7.4 * k, 0.4 * k, glowM(0xf0d090, 0.6), 0, 0, 0, g); anims.push(t => { g.rotation.y = t * 1.4; }); return { top: 14 * k }; }
    if (/^페넌트 골렘$/.test(n)) { const m = S(0x9a8468, { roughness: 0.95 }), d = S(0x6a5844, { roughness: 1 }), gl = eyeM(0xffa040); box(8, 7, 6, m, 0, 10, 0); box(4, 3.6, 4, d, 0, 15.4, 0.6); eyes(1, 15.6, 2.7, 0xffa040, 0.5); void gl; [-1, 1].forEach(sx => { box(3.6, 4, 4, d, sx * 6, 12, 0); box(3.2, 6, 3.4, m, sx * 6.8, 6.6, 1); box(4, 3, 4.4, d, sx * 7, 2.8, 1.6); box(3, 6.6, 3.6, d, sx * 2.4, 3.3, 0); }); K.beast(); return { top: 18.6 * k }; }
    if (/^원시 키마이라$/.test(n)) { const fur = sm(0xb87848, 0.85), wool = sm(0xe8e0d0, 0.95), dr = sm(0x5a7a58, 0.6), hn = met(0x4a4038); const Q = quad(K, { k, m: fur, hm: hn }), nk = Q.neck; [[0, fur, 0xffb040], [-1, wool, 0x90d8ff], [1, dr, 0xffe050]].forEach(([sx, m, e]) => { const x = sx * 3.8, y = 14 - Math.abs(sx) * 0.8, z = 6.6; cyl(K, 1.7 * k, 1.4 * k, nk, V(x, y, z), m); ball(sx ? 2 : 2.7, m, x, y + 1, z + 0.8); if (!sx) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; cone(K, 0.9 * k, V(Math.cos(a) * 1.8, y + 1 + Math.sin(a) * 1.8, z - 0.4), V(Math.cos(a) * 4.2, y + 1 + Math.sin(a) * 4.2, z - 1.6), sm(0x7a4428)); } box(1.4, 1.1, 1.6, m, x, y + 0.4, z + 3); [-1, 1].forEach(e2 => { K.noSh(ball(0.35, eyeM(e), x + e2 * 0.8, y + 1.6, z + 2.6)); if (sx) cone(K, 0.5 * k, V(x + e2 * 0.9, y + 2.6, z), V(x + e2 * 2.6, y + (sx < 0 ? 2 : 5.4), z - 1.8), hn); }); }); K.chain([Q.rump, V(0, 12, -12), V(1.6, 16, -14)], 1 * k, 0.6 * k, dr); K.beast(); return { top: 20.4 * k, ls: 5 }; }
    if (/^인마왕 로포칼레$|^로포칼레 분신$/.test(n)) { const sh = /분신/.test(n), gh = sh ? K.ghostM(0x7a5aa8) : null, hs = gh || met(0x8c98a8, 0.35), dk = gh || S(0x4a5464, { roughness: 0.6 }), gn = gh || met(0x2c6a44), gd = gh || met(0xd89038), sv = gh || met(0xc8d4e4, 0.25); // 은빛 용마 전차: 날개 투구를 쓴 말 + 양옆 방패 바퀴 + 휘어 오른 긴 꼬리 + 초록 갑옷 기사와 긴 칼
      ball(4.2, hs, 0, 9.4, -2.4).scale.set(0.9, 0.9, 1.7); K.chain([V(0, 11, 2.6), V(0, 15.4, 5.6), V(0, 19, 6.2)], 2.5 * k, 1.7 * k, hs); const hd = ball(2, hs, 0, 20, 7.6); hd.scale.set(0.8, 0.9, 1.5); cone(K, 1.5 * k, V(0, 19.8, 9.4), V(0, 18.4, 12.4), dk); add(new T.SphereGeometry(2.6 * k, 16, 8, 0, Math.PI), sv, 0, 22.4 * k, 6.2 * k).scale.set(0.3, 1.2, 1.1);
      [-1, 1].forEach(sx => { [0, 1, 2].forEach(i => cone(K, 0.7 * k, V(sx * 1.2, 21, 6.4), V(sx * (6.6 - i * 1.6), 24.4 - i * 0.6 + (i === 0 ? 1.4 : 0), 4.4 - i * 1.6), sv)); K.noSh(ball(0.35, eyeM(0x80d8ff), sx * 1.1, 20.4, 9)); [[2.8, 2.6], [1, 5.4]].forEach(([z, u], i) => { cyl(K, 1.1 * k, 0.8 * k, V(sx * 2.2, 8, z), V(sx * 2.6, 5 + i * 1.6, z + u), hs); cyl(K, 0.8 * k, 0.6 * k, V(sx * 2.6, 5 + i * 1.6, z + u), V(sx * 2.6, 0.8 + i * 2.6, z + u - 0.8), dk); box(1.6, 1.4, 1.8, sv, sx * 2.6, 0.7 + i * 2.6, z + u - 0.6); });
        const w = grp(K, sx * 4.8 * k, 4.6 * k, -6 * k); const d = add(new T.CylinderGeometry(4.6 * k, 4.6 * k, 0.8 * k, 24), dk, 0, 0, 0, w); d.rotation.z = Math.PI / 2; const rm = add(new T.TorusGeometry(4.4 * k, 0.5 * k, 8, 28), sv, sx * 0.4 * k, 0, 0, w); rm.rotation.y = Math.PI / 2; cone(K, 1.5 * k, V(sx * 0.4, 0, 0), V(sx * 4, 0, 0), sv, w); });
      K.chain([V(0, 9.6, -8), V(0, 12, -13), V(0, 18, -15), V(0, 24, -12.6), V(0, 25.4, -9.6)], 1.7 * k, 0.6 * k, hs);
      cyl(K, 1.7 * k, 2.2 * k, V(0, 12.4, -3.6), V(0, 18, -3.6), gn); ball(1.5, gh || S(0x1c1c20), 0, 20, -3.4); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; cone(K, 0.45 * k, V(Math.sin(a) * 1, 20.8, -3.2), V(Math.sin(a) * 3.2, 24.2 - Math.abs(i - 2) * 0.7, -3.4), gd); } [-1, 1].forEach(sx => { ball(1.7, gn, sx * 2.8, 17.8, -3.4); cyl(K, 0.8 * k, 0.6 * k, V(sx * 2.9, 17.4, -3.2), V(sx * 4.6, 13.8, -1.6), gn); K.noSh(ball(0.25, eyeM(0xffb040), sx * 0.5, 20.2, -2)); });
      const bl = add(new T.BoxGeometry(0.5 * k, 1 * k, 13 * k), gh || S(0xe0ecff, { metalness: 0.7, roughness: 0.2, emissive: 0x5070a0, emissiveIntensity: 0.3 }), 5.6 * k, 12.4 * k, 5.4 * k); bl.rotation.x = 0.18; K.beast(); return { top: 28 * k, ls: 5 }; }
    if (/^원시 악마$/.test(n)) { const m = sm(0x5a4068, 0.6), w = ds(0x8a4a6a), hn = met(0xc8b8a0); const H = humanoid(K, { k: 1.15 * k, m, sk: m, tr: hn, pad: 1.5 }), h = H.head; [-1, 1].forEach(sx => { K.chain([[sx * 1 * k, h[1] + 0.8 * k, h[2]], [sx * 3.4 * k, h[1] + 2.6 * k, h[2]], [sx * 3 * k, h[1] + 5.4 * k, h[2] + 0.4 * k]], 0.6 * k, 0.2 * k, hn); K.noSh(add(new T.SphereGeometry(0.3 * k, 8, 6), eyeM(0xffd040), sx * 0.6 * k, h[1] + 0.2 * k, h[2] + 1.4 * k)); const g = grp(K, sx * 1.4 * k, 15 * k, -1.4 * k), sp = new T.Shape(); sp.moveTo(0, 0); sp.lineTo(sx * 10 * k, 7 * k); sp.lineTo(sx * 9 * k, -1 * k); sp.lineTo(sx * 6 * k, -3 * k); sp.lineTo(sx * 5 * k, -7 * k); sp.lineTo(0, -5 * k); add(new T.ShapeGeometry(sp), w, 0, 0, 0, g); anims.push(t => { g.rotation.y = sx * (0.35 + 0.2 * Math.sin(t * 2 + ph)); }); }); K.beast(); return { top: 26 * k, ls: 4.6 }; }
    if (/^냉혈검 아르가스$|^아르가스의 분신$/.test(n)) { const sh = /분신/.test(n), q = 1.3 * k, ar = sh ? K.ghostM(0x7a4a70) : met(0x4a4a5a), gd = sh ? ar : met(0xb89040), rd = sh ? ar : ds(0x8a2430), bn = sh ? ar : sm(0xd8d0c0); // 해골 기사: 뿔 투구 · 붉은 망토 · 큰 검 · 가슴의 두 얼굴
      const H = humanoid(K, { k: q, m: ar, sk: bn, tr: gd, chest: ar, pad: 2 }), h = H.head; cape(q, rd, 5.4, 14.4); add(new T.SphereGeometry(1.7 * q, 14, 10, 0, 6.29, 0, 1.7), ar, h[0], h[1] + 0.3 * q, h[2] - 0.1 * q); [-1, 1].forEach(sx => { K.chain([[sx * 1.3 * q, h[1] + 0.8 * q, h[2]], [sx * 3.4 * q, h[1] + 1.8 * q, h[2]], [sx * 4 * q, h[1] + 5 * q, h[2]]], 0.6 * q, 0.2 * q, gd); K.noSh(add(new T.SphereGeometry(0.28 * q, 8, 6), eyeM(0x70c8ff), sx * 0.55 * q, h[1] + 0.1 * q, h[2] + 1.3 * q)); }); if (!sh) { add(new T.SphereGeometry(1.2 * q, 14, 10), sm(0xf4f2ec), 0, 12.6 * q, 2 * q).scale.set(0.9, 1.2, 0.5); [-1, 1].forEach(sx => add(new T.SphereGeometry(0.22 * q, 6, 6), S(0x201018), sx * 0.45 * q, 12.8 * q, 2.6 * q)); } blade(q, H.hands[1], 11, 1.5, sh ? ar : S(0x9ad0f0, { metalness: 0.6, roughness: 0.2, emissive: 0x3070a0, emissiveIntensity: 0.4 }), gd); K.beast(); return { top: 23 * q, ls: 5 }; }
    if (/^허무의 결정$/.test(n)) return crystal(0xb070e0, 8, 6);
    if (/^냉혈검$/.test(n)) { const m = S(0x6ac0ff, { metalness: 0.6, roughness: 0.2, emissive: 0x3080d0, emissiveIntensity: 0.6 }), g = grp(K, 0, 0, 0); box(2, 16, 0.6, m, 0, 9, 0, g); box(7, 1, 1, met(0xc0c8d8), 0, 17.4, 0, g); box(1, 5, 1, met(0x505868), 0, 20.4, 0, g); return { top: 24 * k }; }

    // ── 대등대 리도르아나
    if (/^암흑의 구름 팜프리트$|^데미팜프리트$/.test(n)) { const q = 1.3 * k, ar = met(0x2c3a5a, 0.45), gd = met(0xb89850), dk = S(0x1c2436, { roughness: 0.7 }), wt = lit(0x4aa0ff, 0.7); // 검푸른 갑옷 거한 · 뿔 투구 · 등에 멘 커다란 항아리(물)
      const H = humanoid(K, { k: q, m: ar, sk: dk, tr: gd, chest: ar, robe: ds(0x26324e), pad: 2.8 }), h = H.head; add(new T.SphereGeometry(1.8 * q, 14, 10, 0, 6.29, 0, 1.8), ar, h[0], h[1] + 0.3 * q, h[2]); [-1, 1].forEach(sx => { K.chain([[sx * 1.4 * q, h[1] + 0.8 * q, h[2]], [sx * 3.6 * q, h[1] + 1.4 * q, h[2]], [sx * 4.4 * q, h[1] + 4 * q, h[2] + 0.4 * q]], 0.7 * q, 0.2 * q, gd); cone(K, 1 * q, [sx * 4 * q, 13.4 * q, 0], [sx * 6.4 * q, 17 * q, -0.6 * q], gd); }); eyes(0.8, h[1] / k + 0.1, 2.2, 0x70c0ff, 0.4);
      const j = grp(K, 0, 15.6 * q, -4.4 * q); add(new T.SphereGeometry(4.2 * q, 20, 14), met(0x3c4c74, 0.35), 0, 0, 0, j).scale.set(1, 1.15, 1); add(new T.CylinderGeometry(2 * q, 1.6 * q, 2.6 * q, 18), gd, 0, 5.4 * q, 0, j); add(new T.CylinderGeometry(1.6 * q, 1.6 * q, 0.4 * q, 18), wt, 0, 6.8 * q, 0, j); ring(K, 4.3 * q, 0.35 * q, gd, 0, 0, 0, j); K.beast(); return { top: 25 * q, ls: 5 }; }
    if (/^암운의 물병$/.test(n)) { const g = grp(K, 0, 9 * k, 0), m = met(0x4a5a8a, 0.35), gd = met(0xb89850); ball(4.6, m, 0, 0, 0, g).scale.set(1, 1.2, 1); add(new T.CylinderGeometry(2.6 * k, 1.8 * k, 3 * k, 16), gd, 0, 6.2 * k, 0, g); [-1, 1].forEach(sx => K.chain([V(sx * 2, 6.6, 0), V(sx * 6, 5.4, 0), V(sx * 4.4, 0.6, 0)], 0.6 * k, 0.6 * k, gd, g)); g.rotation.x = 0.5; const w = K.noSh(add(new T.CylinderGeometry(1.4 * k, 2.8 * k, 9 * k, 12), glowM(0x5ab0ff, 0.45), 0, 4 * k, 6.4 * k)); anims.push(t => { g.position.y = (9 + Math.sin(t * 2) * 0.8) * k; w.scale.x = w.scale.z = 1 + 0.1 * Math.sin(t * 6); }); return { top: 19 * k }; }
    if (/^암흑의 빗물$/.test(n)) { const m = S(0x3a3a8a, { transparent: true, opacity: 0.88, roughness: 0.15, emissive: 0x3a40b0, emissiveIntensity: 0.35, flatShading: false }), g = grp(K, 0, 0, 0); ball(6, m, 0, 4.4, 0, g).scale.set(1.15, 0.85, 1.1); ball(3.6, m, 1.4, 9, 0.4, g); ball(1.6, m, -3.4, 9.4, 1, g); eyes(1.5, 9.6, 3.6, 0xd0e0ff, 0.7, g); anims.push(t => { const s = 1 + 0.05 * Math.sin(t * 3 + ph); g.scale.set(1 / s, s, 1 / s); }); return { top: 14 * k }; }
    if (/^마인 벨리아스$|^벨리아스의 분신$|^데미벨리아스$/.test(n)) { const q = 1.3 * k, sk = sm(0xa85038, 0.6), fur = S(0xd87830, { roughness: 0.9 }), gd = met(0xd8a840), dk = sm(0x5a2820), or = S(0xffb040, { emissive: 0xff8a20, emissiveIntensity: 0.8, roughness: 0.2, flatShading: false }); // 붉은 짐승 하체 넷 · 갈기 어깨 · 굽은 뿔 · 긴 지팡이 · 빛나는 구슬
      ball(4.4, sk, 0, 8.4, -2.4).scale.set(1.3 * 1.1, 1.2, 2); [[4, 3.4], [4, -7.4]].forEach(([x, z]) => [-1, 1].forEach(sx => { cyl(K, 1.7 * q, 1.1 * q, V(sx * x * 1.2, 9, z), V(sx * x * 1.5, 3.4, z + 0.6), sk); cyl(K, 1.1 * q, 1.4 * q, V(sx * x * 1.5, 3.4, z + 0.6), V(sx * x * 1.5, 0.4, z + 1.2), dk); ring(K, 1.5 * q, 0.35 * q, gd, sx * x * 1.5 * k, 3 * k, (z + 0.6) * k); }));
      cyl(K, 3.4 * q, 2.6 * q, V(0, 11, 1.4), V(0, 19, 2.4), sk); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; cone(K, 1.1 * q, V(Math.cos(a) * 3, 20.4, 2 + Math.sin(a) * 2.4), V(Math.cos(a) * 6.4, 17.4, 2 + Math.sin(a) * 5), fur); } ball(2.2, sk, 0, 24, 4.2); ball(1.2, dk, 0, 23.2, 6); eyes(0.95, 24.6, 6, 0xffe060, 0.4); [-1, 1].forEach(sx => { K.chain([V(sx * 1.6, 25.4, 4), V(sx * 5, 27.4, 3), V(sx * 6.4, 24.6, 4), V(sx * 5, 22.8, 6)], 1.1 * k, 0.3 * k, met(0xe0d0a8)); cyl(K, 1.6 * q, 1.2 * q, V(sx * 4.4, 20, 2.4), V(sx * 8, 15.4, 5), sk); cyl(K, 1.2 * q, 0.9 * q, V(sx * 8, 15.4, 5), V(sx * 8.4, 12, 9), sk); ball(1.3, dk, sx * 8.4, 11.8, 9.4); K.noSh(ball(1.8, or, sx * 4.6, 22, 0.6)); });
      cyl(K, 0.4 * q, 0.4 * q, V(8.4, 1, 9.4), V(8.4, 27, 9.4), gd); ring(K, 2.6 * q, 0.4 * q, gd, 8.4 * k, 29.6 * k, 9.4 * k, null, 0); K.noSh(ball(1.6, or, 8.4, 29.6, 9.4)); K.beast(); return { top: 30 * k, ls: 5 }; }
    if (/^마인병$/.test(n)) { const m = sm(0xa04a34, 0.6), hn = met(0xd8c8a0), gd = met(0xc89038); const H = humanoid(K, { k: 1.15 * k, m, sk: m, tr: gd, chest: m, pad: 2.2 }), h = H.head; [-1, 1].forEach(sx => K.chain([[sx * 1.2 * k, h[1] + 0.6 * k, h[2]], [sx * 3.8 * k, h[1] + 1.6 * k, h[2]], [sx * 4 * k, h[1] + 4.4 * k, h[2] + 0.6 * k]], 0.8 * k, 0.2 * k, hn)); eyes(0.8, h[1] / k + 0.2, h[2] / k + 1.7, 0xffd040, 0.35); const a = H.hands[1]; cyl(K, 0.4 * k, 0.4 * k, [a[0], a[1] - 6 * k, a[2]], [a[0], a[1] + 9 * k, a[2]], gd); [-1, 1].forEach(sx => cone(K, 1.8 * k, [a[0], a[1] + 8 * k, a[2]], [a[0] + sx * 4.4 * k, a[1] + 8.6 * k, a[2]], met(0x9a9aa2))); const sh = K.noSh(add(new T.SphereGeometry(9 * k, 18, 12), glowM(0xffa050, 0.13), 0, 8 * k, 0)); anims.push(t => sh.scale.setScalar(1 + 0.04 * Math.sin(t * 3))); K.beast(); return { top: H.top + 5 * k }; }
    if (/^시간의 말뚝$/.test(n)) { const m = met(0xc8a040), d = met(0x5a4a38); cone(K, 2.4 * k, V(0, 10, 0), V(0, 0, 0), m); add(new T.CylinderGeometry(3.6 * k, 2.6 * k, 2 * k, 12), d, 0, 11 * k, 0); ring(K, 4.6 * k, 0.4 * k, lit(0xffd060, 0.8), 0, 13 * k, 0); return { top: 15 * k }; }
    if (/^시한 시계$/.test(n)) { const gd = met(0xc89840), g = grp(K, 0, 9 * k, 0); add(new T.CylinderGeometry(6 * k, 6 * k, 1 * k, 28), S(0xf0e0c0, { roughness: 0.6 }), 0, 0, 0, g).rotation.x = Math.PI / 2; ring(K, 6 * k, 0.7 * k, gd, 0, 0, 0, g, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; box(0.5, 1.2, 0.5, gd, Math.sin(a) * 4.9, Math.cos(a) * 4.9, 0.8, g).rotation.z = -a; } const hd = grp(K, 0, 0, 0.9 * k, g); box(0.9, 4.6, 0.4, S(0xb03020), 0, 2, 0, hd); anims.push(t => { hd.rotation.z = -t * 1.6; }); return { top: 17 * k }; }
    if (/^(개량형 )?노동 7호$/.test(n)) { const nw = /개량/.test(n), m = met(nw ? 0xa89868 : 0x5a6472, 0.5), d = met(nw ? 0x5a5038 : 0x323a46, 0.55), gd = met(0xc09848), ey = nw ? 0x60d0ff : 0xff5040; // 둥근 어깨 · 넓은 가슴 · 큰 손 · 짧은 다리의 강철 일꾼
      add(new T.CylinderGeometry(6.4 * k, 3.4 * k, 9 * k, 14), m, 0, 15 * k, 0).scale.z = 0.72; add(new T.CylinderGeometry(6.4 * k, 6.4 * k, 1 * k, 14), d, 0, 19.6 * k, 0).scale.z = 0.74; ball(3, d, 0, 9.8, 0); K.noSh(ball(1.1, eyeM(ey), 0, 15.4, 4.4)); ball(2.3, m, 0, 21.4, 0.8); cone(K, 0.8 * k, V(0, 23, 0.6), V(0, 26.4, 0.2), gd); [-1, 1].forEach(sx => cone(K, 0.6 * k, V(sx * 1.6, 22.4, 0.6), V(sx * 3.6, 24.8, 0.2), gd)); eyes(0.9, 21.4, 2.9, ey, 0.42);
      [-1, 1].forEach(sx => { ball(3.4, m, sx * 8, 18, 0); ring(K, 3.4 * k, 0.4 * k, gd, sx * 8 * k, 18 * k, 0); cyl(K, 1.5 * k, 1.7 * k, V(sx * 8.8, 16, 0), V(sx * 10, 11.4, 1.2), d); cyl(K, 2 * k, 2.9 * k, V(sx * 10, 11.6, 1.2), V(sx * 10.2, 7, 3), m); ball(2.2, d, sx * 10.2, 5.8, 3.4); for (let i = -1; i < 2; i++) cyl(K, 0.6 * k, 0.5 * k, V(sx * 10.2 + i * 1.2, 5, 4), V(sx * 10.2 + i * 1.3, 2.6, 4.8), d); cyl(K, 1.8 * k, 1.6 * k, V(sx * 2.6, 9, 0), V(sx * 3.4, 4.6, 0.6), d); cyl(K, 1.8 * k, 2.6 * k, V(sx * 3.4, 4.8, 0.6), V(sx * 3.6, 0.6, 0.8), m); box(4, 1.4, 5.4, d, sx * 3.6, 0.7, 1.6); }); K.beast(); return { top: 27 * k, ls: 4 }; }
    if (/^노동 톱니바퀴$/.test(n)) { const m = met(0xb08848), g = grp(K, 0, 7 * k, 0); add(new T.TorusGeometry(5.4 * k, 1.4 * k, 8, 28), m, 0, 0, 0, g); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, b = box(2, 2.4, 2.2, m, Math.cos(a) * 7.2, Math.sin(a) * 7.2, 0, g); b.rotation.z = a + Math.PI / 2; } [0, 1].forEach(i => { box(10.4, 1.4, 1.2, met(0x7a5c30), 0, 0, 0, g).rotation.z = i * Math.PI / 2; }); ball(1.8, met(0x5a4424), 0, 0, 0, g); g.scale.setScalar(0.8); anims.push(t => { g.rotation.z = t * 2; }); return { top: 15 * k }; }
    if (/^노동 미사일$/.test(n)) { const m = met(0xb85040), g = grp(K, 0, 7 * k, 0), b = add(new T.CylinderGeometry(2.4 * k, 2.4 * k, 9 * k, 14), m, 0, 0, 0, g); b.rotation.x = Math.PI / 2; cone(K, 2.4 * k, V(0, 0, 4.4), V(0, 0, 8.6), met(0xe0e0e0), g); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + 0.78; box(0.4, 3.4, 2.6, met(0x505060), Math.cos(a) * 2.8, Math.sin(a) * 2.8, -4, g).rotation.z = a - Math.PI / 2; }); const f = K.noSh(add(new T.ConeGeometry(1.8 * k, 5 * k, 10), glowM(0xffa040, 0.7), 0, 0, -7 * k, g)); f.rotation.x = -Math.PI / 2; anims.push(t => f.scale.y = 1 + 0.25 * Math.sin(t * 20)); return { top: 12 * k }; }
    if (/^귀룡 야즈마트$/.test(n)) return wyrm(K, { k: r / 14 * 1.15, m: S(0x6a7a58, { roughness: 0.7 }), bel: S(0xc8c0a0), hm: met(0xd8c8a0), wm: ds(0x3a5a48), eye: 0xff4030, span: 15, core: 0xe04060 });
    if (/^야즈마트의 심핵$/.test(n)) { const m = S(0xe03a5a, { emissive: 0xc01838, emissiveIntensity: 0.7, roughness: 0.25, flatShading: false }), v = sm(0x7a2030), g = grp(K, 0, 9 * k, 0); ball(5, m, -1.4, 1.6, 0, g); ball(5, m, 1.4, 1.6, 0, g); cone(K, 5.4 * k, V(0, 0.6, 0), V(0, -7.4, 0), m, g); [[-2, 1.4], [1.8, -0.6]].forEach(([x, z]) => cyl(K, 1.2 * k, 0.8 * k, V(x, 5, z), V(x * 1.7, 10, z), v, g)); const h = K.noSh(ball(7.6, glowM(0xff4060, 0.22), 0, 0, 0, g)); anims.push(t => { const s = 1 + 0.07 * Math.pow(Math.abs(Math.sin(t * 3)), 4); g.scale.setScalar(s); h.scale.setScalar(1 + 0.05 * Math.sin(t * 6)); }); return { top: 21 * k }; }
    if (/^바람 원소$/.test(n)) { const m = S(0x8ae0b0, { transparent: true, opacity: 0.88, roughness: 0.15, emissive: 0x40b080, emissiveIntensity: 0.4 }), g = grp(K, 0, 7 * k, 0); add(new T.OctahedronGeometry(3.6 * k, 0), m, 0, 0, 0, g).scale.y = 1.3; [0, 1, 2].forEach(i => { const o = ring(K, (5 + i) * k, 0.3 * k, glowM(0xb0ffd0, 0.6), 0, (i - 1) * 2.4 * k, 0, g); void o; }); anims.push(t => { g.rotation.y = t * 3; g.position.y = (7 + Math.sin(t * 2 + ph)) * k; }); return { top: 14 * k }; }
    if (/^회오리 기둥$/.test(n)) { const g = grp(K, 0, 0, 0); for (let i = 0; i < 8; i++) K.noSh(add(new T.TorusGeometry((1.6 + i * 0.75) * k, 0.55 * k, 6, 24), glowM(i % 2 ? 0xa0f0c8 : 0xe0fff0, 0.5), Math.sin(i) * 0.5 * k, (1 + i * 2.2) * k, Math.cos(i) * 0.5 * k, g)).rotation.x = Math.PI / 2; anims.push(t => { g.rotation.y = -t * 6; }); return { top: 19 * k }; }

    // ── 오본느 수도원
    const plume = (q, m, n0, R, y, z, len, up) => [-1, 1].map(sx => { const g = grp(K, sx * 1.6 * q, y * q, z * q); for (let i = 0; i < n0; i++) { const a = up - i * (up + 0.7) / (n0 - 1), L = len * (1 - i * 0.07) * q; const f = add(new T.ConeGeometry(R * q, L, 4), m, sx * Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5, -i * 0.25 * q, g); f.scale.z = 0.22; f.rotation.z = -sx * (Math.PI / 2 - a); } anims.push(t => { g.rotation.y = sx * (0.22 + 0.12 * Math.sin(t * 1.6 + ph)); }); return g; });
    if (/^기공사 무스타디오$/.test(n)) { const q = 1.25 * k, coat = sm(0x3a6a8a), lt = sm(0x8a5a34), sk = sm(0xf0c8a0), hr = sm(0xe8c060), gm = met(0x8a94a0, 0.3), br = met(0xc89040); // 금발 꽁지머리 · 푸른 겉옷 · 가죽 앞치마 · 양손 큰 총
      const H = humanoid(K, { k: q, m: sm(0x5a4634), sk, tr: br, chest: coat, arm: coat, hand: lt, pad: 1.7 }), h = H.head; add(new T.SphereGeometry(1.6 * q, 14, 10, 0, 6.29, 0, 1.75), hr, h[0], h[1] + 0.3 * q, h[2] - 0.3 * q); K.chain([[h[0], h[1] + 0.4 * q, h[2] - 1.5 * q], [h[0], h[1] - 1.4 * q, h[2] - 3 * q], [h[0], h[1] - 4 * q, h[2] - 3 * q]], 0.7 * q, 0.2 * q, hr); [-1, 0, 1].forEach(i => cone(K, 0.5 * q, [h[0] + i * 0.7 * q, h[1] + 1.2 * q, h[2] + 0.8 * q], [h[0] + i * 1.2 * q, h[1] + 0.3 * q, h[2] + 1.7 * q], hr));
      [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.2 * q, 8, 6), eyeM(0x3a80d0), h[0] + sx * 0.5 * q, h[1], h[2] + 1.35 * q))); add(new T.CylinderGeometry(2 * q, 3.4 * q, 6 * q, 14, 1, true), ds(0x3a6a8a), 0, 6.8 * q, -0.2 * q); add(new T.BoxGeometry(2.6 * q, 5 * q, 0.4 * q), lt, 0, 6.6 * q, 2.3 * q);
      H.hands.forEach((a, i) => { const L = i ? 9 : 6.4; add(new T.BoxGeometry(1.3 * q, 1.7 * q, 3.4 * q), br, a[0], a[1] + 0.3 * q, a[2] + 1 * q); cyl(K, 0.62 * q, 0.5 * q, [a[0], a[1] + 0.6 * q, a[2] + 2 * q], [a[0], a[1] + 0.6 * q, a[2] + L * q], gm); cyl(K, 0.34 * q, 0.34 * q, [a[0], a[1] - 0.3 * q, a[2] + 2 * q], [a[0], a[1] - 0.3 * q, a[2] + (L - 1.6) * q], gm); ring(K, 0.7 * q, 0.16 * q, br, a[0], a[1] + 0.6 * q, a[2] + (L - 0.4) * q, null, 0); }); K.beast(); return H.top + 2 * q; }
    if (/^고대 기공병기$/.test(n)) { const m = met(0x7a8a98, 0.45), d = met(0x3a424e), gd = met(0xb89048), g = grp(K, 0, 9 * k, 0); add(new T.CylinderGeometry(5 * k, 7 * k, 3 * k, 8), d, 0, 1.5 * k, 0); add(new T.CylinderGeometry(3 * k, 4 * k, 4 * k, 10), m, 0, 4.6 * k, 0); add(new T.SphereGeometry(4.6 * k, 16, 12), m, 0, 0, 0, g); ring(K, 4.8 * k, 0.5 * k, gd, 0, 0, 0, g); K.noSh(add(new T.SphereGeometry(1.4 * k, 12, 8), eyeM(0x50b8ff), 0, 1 * k, 4 * k, g)); [-1, 1].forEach(sx => { cyl(K, 1 * k, 0.8 * k, [sx * 4.6 * k, 0, 0], [sx * 4.6 * k, 0.6 * k, 8.4 * k], d, g); ring(K, 1 * k, 0.25 * k, gd, sx * 4.6 * k, 0.6 * k, 8 * k, g, 0); }); cyl(K, 0.3 * k, 0.2 * k, [0, 4 * k, 0], [0, 9 * k, 0], gd, g); anims.push(t => { g.rotation.y = 0.25 * Math.sin(t * 0.9 + ph); }); return 19 * k; }
    if (/^노동형 철거인$/.test(n)) { const m = met(0x8a7a68, 0.7), d = met(0x4a4038, 0.7), ey = eyeM(0xffb040); add(new T.CylinderGeometry(6 * k, 4 * k, 8 * k, 8), m, 0, 13 * k, 0).scale.z = 0.8; add(new T.CylinderGeometry(6.2 * k, 6.2 * k, 1 * k, 8), d, 0, 17 * k, 0).scale.z = 0.8; box(3.6, 3, 3.4, m, 0, 19.4, 0.8); K.noSh(add(new T.BoxGeometry(2.4 * k, 0.6 * k, 0.4 * k), ey, 0, 19.6 * k, 2.6 * k)); [-1, 1].forEach(sx => { cyl(K, 1.7 * k, 1.4 * k, V(sx * 6.6, 16, 0), V(sx * 8.4, 9.6, 1.6), d); box(4.4, 5, 4.4, m, sx * 8.6, 7, 2.2); cyl(K, 1.9 * k, 1.6 * k, V(sx * 2.8, 9.4, 0), V(sx * 3.2, 3, 0), d); box(4, 2.4, 5, m, sx * 3.2, 1.2, 0.6); }); K.beast(); return 22 * k; }
    if (/^성기사 아그리아스$|^환영 성기사$/.test(n)) { const gh = /환영/.test(n) ? K.ghostM(0x8ab8ff) : null, q = 1.25 * k, ar = gh || met(0x2f5aa0, 0.35), wh = gh || sm(0xe8ecf4), gd = gh || met(0xe0b850), sk = gh || sm(0xf4d4b4), hr = gh || sm(0xf0d078), sv = gh || S(0xe8f0ff, { metalness: 0.75, roughness: 0.18, emissive: 0x4070b0, emissiveIntensity: 0.25 }); // 땋은 금발 · 푸른 갑옷 · 흰 옷자락 · 긴 검과 방패
      const H = humanoid(K, { k: q, m: ar, sk, tr: gd, chest: ar, arm: ar, pad: 1.9 }), h = H.head; cape(q, gh || ds(0x2a4a90), 4.8, 13.6); add(new T.CylinderGeometry(2 * q, 3.6 * q, 5.4 * q, 14, 1, true, 0.5, 5.3), gh || ds(0xe8ecf4), 0, 6.8 * q, 0); void wh; add(new T.SphereGeometry(1.62 * q, 14, 10, 0, 6.29, 0, 1.8), hr, h[0], h[1] + 0.25 * q, h[2] - 0.35 * q); K.chain([[h[0], h[1] - 0.4 * q, h[2] - 1.6 * q], [h[0] + 0.4 * q, h[1] - 3.4 * q, h[2] - 2.4 * q], [h[0], h[1] - 6.4 * q, h[2] - 2.6 * q], [h[0] + 0.3 * q, h[1] - 9 * q, h[2] - 2.4 * q]], 0.75 * q, 0.35 * q, hr); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.2 * q, 8, 6), eyeM(0x4a90ff), h[0] + sx * 0.5 * q, h[1], h[2] + 1.35 * q))); blade(q, H.hands[1], 9.6, 1.2, sv, gd);
      const a = H.hands[0], s = grp(K, a[0] - 0.6 * q, a[1] + 0.6 * q, a[2] + 1 * q); add(new T.CylinderGeometry(2.7 * q, 2.7 * q, 0.6 * q, 6), ar, 0, 0, 0, s).rotation.x = Math.PI / 2; add(new T.BoxGeometry(0.7 * q, 4.4 * q, 0.9 * q), gd, 0, 0, 0.1 * q, s); add(new T.BoxGeometry(3.6 * q, 0.7 * q, 0.9 * q), gd, 0, 0.4 * q, 0.1 * q, s); K.beast(); return H.top + 1.6 * q; }
    if (/^(검|방패)의 기사$/.test(n)) { const sw = n[0] === '검', q = 1.2 * k, ar = met(sw ? 0xc8ccd8 : 0x8a98b0, 0.3), gd = met(0xd8b050), H = humanoid(K, { k: q, m: ar, sk: met(0x3a4050), tr: gd, chest: ar, pad: 2.2 }), h = H.head; cape(q, ds(sw ? 0x7a2a3a : 0x2a4a90), 4.8, 13.6); add(new T.SphereGeometry(1.75 * q, 14, 10), ar, h[0], h[1] + 0.1 * q, h[2] - 0.1 * q); K.noSh(add(new T.BoxGeometry(1.8 * q, 0.3 * q, 0.4 * q), eyeM(sw ? 0xff6050 : 0x60c0ff), h[0], h[1] + 0.1 * q, h[2] + 1.6 * q)); cone(K, 0.5 * q, [h[0], h[1] + 1.4 * q, h[2]], [h[0], h[1] + 4 * q, h[2] - 2 * q], S(sw ? 0xc03040 : 0x3060c0));
      if (sw) blade(q, H.hands[1], 12, 1.7, met(0xe8ecf4, 0.2), gd); else { const a = H.hands[0], s = grp(K, a[0], a[1] + 0.6 * q, a[2] + 1.4 * q); add(new T.BoxGeometry(5.4 * q, 8 * q, 0.7 * q), ar, 0, 0, 0, s); add(new T.BoxGeometry(6 * q, 0.7 * q, 0.9 * q), gd, 0, 3.8 * q, 0, s); add(new T.BoxGeometry(0.8 * q, 7 * q, 0.9 * q), gd, 0, 0, 0.1 * q, s); } K.beast(); return H.top + 3.6 * q; }
    if (/^찬란한 방패$/.test(n)) { const g = grp(K, 0, 9 * k, 0), m = lit(0xffd860, 0.55), w = met(0xf4f0e0, 0.25); const s = add(new T.CylinderGeometry(5.4 * k, 5.4 * k, 0.9 * k, 6), w, 0, 0, 0, g); s.rotation.x = Math.PI / 2; s.scale.z = 1.25; box(1, 11, 1.4, m, 0, 0, 0.2, g); box(8, 1, 1.4, m, 0, 1, 0.2, g); K.noSh(ring(K, 6.6 * k, 0.3 * k, glowM(0xffe890, 0.7), 0, 0, 0, g, 0)); anims.push(t => { g.position.y = (9 + Math.sin(t * 1.6 + ph)) * k; g.rotation.y = 0.35 * Math.sin(t * 0.8 + ph); }); return 18 * k; }
    if (/^모조 성역$/.test(n)) { const m = S(0xffe8a0, { transparent: true, opacity: 0.42, roughness: 0.1, emissive: 0xffd060, emissiveIntensity: 0.45, depthWrite: false }), ln = lit(0xffd860, 0.8); add(new T.CylinderGeometry(6 * k, 6 * k, 16 * k, 6), m, 0, 8 * k, 0); add(new T.ConeGeometry(6 * k, 6 * k, 6), m, 0, 19 * k, 0); [0, 8, 16].forEach(y => ring(K, 6 * k, 0.35 * k, ln, 0, (y + 0.3) * k, 0)); const g = grp(K, 0, 9 * k, 0); add(new T.OctahedronGeometry(2.2 * k, 0), ln, 0, 0, 0, g).scale.y = 1.6; anims.push(t => { g.rotation.y = t * 1.2; }); return 23 * k; }
    if (/^(순수한|부정한) 혼$/.test(n)) { const pure = n[0] === '순', c = pure ? 0xf0f4ff : 0x5a2a8a, g = grp(K, 0, 8 * k, 0); ball(3.6, S(c, { transparent: true, opacity: 0.9, emissive: pure ? 0xa0c0ff : 0x7a30c0, emissiveIntensity: 0.55, roughness: 0.3 }), 0, 0, 0, g); K.noSh(ball(5.2, glowM(pure ? 0xd0e4ff : 0x7a30c0, 0.25), 0, 0, 0, g)); [-1, 1].forEach(sx => K.noSh(ball(0.6, eyeM(pure ? 0x4080e0 : 0xff4080), sx * 1.3, 0.4, 3.3, g))); cone(K, 2.8 * k, V(0, -2, 0), V(0, -7, -1.6), S(c, { transparent: true, opacity: 0.7, emissive: pure ? 0xa0c0ff : 0x7a30c0, emissiveIntensity: 0.4 }), g); anims.push(t => { g.position.y = (8 + 0.9 * Math.sin(t * 2 + ph)) * k; }); K.beast(); return 15 * k; }
    if (/^암흑 성전사$/.test(n)) { const q = 1.25 * k, ar = met(0x2a2438, 0.4), pr = met(0x7a5aa8), rb = ds(0x3a2450), H = humanoid(K, { k: q, m: ar, sk: sm(0x1c1826), tr: pr, chest: ar, robe: rb, pad: 2 }), h = H.head; cape(q, ds(0x241834), 5, 14); add(new T.ConeGeometry(2.4 * q, 4.4 * q, 14, 1, true), rb, h[0], h[1] + 0.6 * q, h[2] - 0.2 * q); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.26 * q, 8, 6), eyeM(0xc060ff), h[0] + sx * 0.5 * q, h[1], h[2] + 1.4 * q))); const a = H.hands[1]; cyl(K, 0.3 * q, 0.3 * q, [a[0], 0.4 * q, a[2]], [a[0], 18 * q, a[2]], ar); K.noSh(add(new T.OctahedronGeometry(1.4 * q, 0), lit(0xa050f0, 0.8), a[0], 19.4 * q, a[2])); K.beast(); return H.top + 2.6 * q; }
    if (/^뇌신 시드$/.test(n)) { const q = 1.35 * k, rb = ds(0x5a4030), dk = sm(0x3a2c24), gd = met(0xd0a040), wh = sm(0xe8e4dc), sk = sm(0xd8a880), bl = S(0xfff0c0, { metalness: 0.5, roughness: 0.2, emissive: 0xffc040, emissiveIntensity: 0.55 }); // 두건 · 흰 수염 · 갈색 긴 겉옷 · 빛나는 검
      const H = humanoid(K, { k: q, m: dk, sk, tr: gd, chest: sm(0x6a4a34), arm: dk, robe: rb, pad: 1.9 }), h = H.head; cape(q, ds(0x4a3428), 5.6, 14.4); add(new T.SphereGeometry(2 * q, 16, 12, 0, 6.29, 0, 1.9), rb, h[0], h[1] + 0.3 * q, h[2] - 0.6 * q); cone(K, 1.7 * q, [h[0], h[1] + 0.6 * q, h[2] - 1.4 * q], [h[0], h[1] - 0.6 * q, h[2] - 4 * q], rb); const bd = cone(K, 1.15 * q, [h[0], h[1] - 0.5 * q, h[2] + 0.8 * q], [h[0], h[1] - 4 * q, h[2] + 1.7 * q], wh); void bd; [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.18 * q, 8, 6), eyeM(0x3a3020), h[0] + sx * 0.5 * q, h[1] + 0.1 * q, h[2] + 1.35 * q)); add(new T.BoxGeometry(0.8 * q, 0.25 * q, 0.3 * q), wh, h[0] + sx * 0.55 * q, h[1] + 0.55 * q, h[2] + 1.3 * q); }); blade(q, H.hands[1], 11, 1.3, bl, gd);
      const rg = K.noSh(ring(K, 6.4 * q, 0.22 * q, glowM(0xffd060, 0.55), 0, 1 * q, 0)); anims.push(t => { rg.scale.setScalar(1 + 0.06 * Math.sin(t * 2.4)); }); K.beast(); return H.top + 2 * q; }
    if (/^환영 기사$/.test(n)) { const q = 1.2 * k, m = K.ghostM(0xa8b0ff), H = humanoid(K, { k: q, m, sk: m, tr: m, chest: m, pad: 2.1 }), h = H.head; cape(q, m, 5, 13.8); cone(K, 1.7 * q, [h[0], h[1] + 0.4 * q, h[2]], [h[0], h[1] + 3.8 * q, h[2] - 1 * q], m); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.28 * q, 8, 6), eyeM(0xffe070), h[0] + sx * 0.5 * q, h[1] + 0.1 * q, h[2] + 1.4 * q))); blade(q, H.hands[1], 10.4, 1.4, lit(0xfff0b0, 0.6), m); K.beast(); return H.top + 3 * q; }
    if (/^빙랑$/.test(n)) { const m = S(0xa8e4ff, { roughness: 0.2, metalness: 0.1, emissive: 0x4aa8e0, emissiveIntensity: 0.28 }), ic = S(0xe8faff, { roughness: 0.1, emissive: 0x80d0ff, emissiveIntensity: 0.4 }), Q = quad(K, { k, m, hm: ic }), a = Q.neck; cyl(K, 2.6 * k, 2 * k, [a[0], a[1] - 1.4 * k, a[2] - 1.4 * k], [a[0], a[1] + 2.4 * k, a[2] + 1.6 * k], m); const hd = add(new T.SphereGeometry(2.3 * k, 14, 10), m, a[0], a[1] + 3.4 * k, a[2] + 2.6 * k); hd.scale.z = 1.15; cone(K, 1.3 * k, [a[0], a[1] + 3 * k, a[2] + 4 * k], [a[0], a[1] + 2.4 * k, a[2] + 7.2 * k], m); [-1, 1].forEach(sx => { cone(K, 0.8 * k, [a[0] + sx * 1.3 * k, a[1] + 5 * k, a[2] + 2 * k], [a[0] + sx * 1.7 * k, a[1] + 8.4 * k, a[2] + 1.4 * k], m); K.noSh(add(new T.SphereGeometry(0.4 * k, 8, 6), eyeM(0x2060ff), a[0] + sx * 1.05 * k, a[1] + 3.8 * k, a[2] + 4.7 * k)); }); for (let i = 0; i < 5; i++) cone(K, 1 * k, V(0, 12, 2.4 - i * 2.2), V(0, 16.4 - i * 0.5, 0.8 - i * 2.4), ic); K.chain([Q.rump, [0, 12.6 * k, -10.6 * k], [0, 16 * k, -12 * k]], 1.6 * k, 0.4 * k, m); K.beast(); return 21 * k; }
    if (/^성천사 알테마$/.test(n)) { const q = 1.2 * k, sk = sm(0xf6dcd0), wh = S(0xfff4f8, { flatShading: false, roughness: 0.4, emissive: 0xffc8e0, emissiveIntensity: 0.16 }), pk = sm(0xe080a8, 0.45), gd = met(0xe8c060, 0.28), fe = S(0xffffff, { side: T.DoubleSide, roughness: 0.5, emissive: 0xffd0e8, emissiveIntensity: 0.22 }), rs = S(0xf0a0c8, { side: T.DoubleSide, roughness: 0.5, emissive: 0xc04080, emissiveIntensity: 0.2 }); // 여섯 날개 · 금빛 후광 · 흰 드레스
      const b = 2.6; plume(q, fe, 7, 1.5, 13 + b, -1.6, 15, 1.15); plume(q, rs, 5, 1.1, 10 + b, -2.2, 10.5, 0.35); const H = humanoid(K, { k: q, y: b * q, m: wh, sk, tr: gd, chest: wh, arm: sk, robe: ds(0xfff0f6), pad: 1.3 }), h = H.head; add(new T.CylinderGeometry(2.6 * q, 4.4 * q, 5 * q, 16, 1, true), ds(0xf0b0cc), 0, (b + 3) * q, 0); add(new T.SphereGeometry(1.66 * q, 14, 10, 0, 6.29, 0, 1.9), pk, h[0], h[1] + 0.25 * q, h[2] - 0.35 * q); [-1, 1].forEach(sx => { K.chain([[h[0] + sx * 1 * q, h[1], h[2] - 1 * q], [h[0] + sx * 2.2 * q, h[1] - 4 * q, h[2] - 2 * q], [h[0] + sx * 1.8 * q, h[1] - 8.4 * q, h[2] - 2.6 * q]], 0.8 * q, 0.2 * q, pk); K.noSh(add(new T.SphereGeometry(0.2 * q, 8, 6), eyeM(0xc04080), h[0] + sx * 0.5 * q, h[1], h[2] + 1.35 * q)); cone(K, 0.34 * q, [h[0] + sx * 0.8 * q, h[1] + 1.3 * q, h[2]], [h[0] + sx * 1.8 * q, h[1] + 3.6 * q, h[2]], gd); }); cone(K, 0.5 * q, [h[0], h[1] + 1.4 * q, h[2] + 0.4 * q], [h[0], h[1] + 4.4 * q, h[2] + 0.2 * q], gd);
      const hl = ring(K, 4 * q, 0.3 * q, lit(0xffe080, 0.8), h[0], h[1] + 0.6 * q, h[2] - 2.6 * q, null, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; cone(K, 0.3 * q, [h[0] + Math.cos(a) * 4 * q, h[1] + (0.6 + Math.sin(a) * 4) * q, h[2] - 2.6 * q], [h[0] + Math.cos(a) * 5.6 * q, h[1] + (0.6 + Math.sin(a) * 5.6) * q, h[2] - 2.6 * q], gd); } void hl; K.beast(); return h[1] + 6.6 * q; }
    if (/^타락의 증거$/.test(n)) { const m = S(0x3a1a4a, { roughness: 0.3, emissive: 0x8020c0, emissiveIntensity: 0.45 }), g = grp(K, 0, 11 * k, 0); add(new T.OctahedronGeometry(5 * k, 0), m, 0, 0, 0, g).scale.y = 1.7; K.noSh(ball(2.4, eyeM(0xff60c0), 0, 0, 2.6, g)); const o = grp(K, 0, 0, 0, g); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(new T.OctahedronGeometry(1.2 * k, 0), m, Math.cos(a) * 7.6 * k, 0, Math.sin(a) * 7.6 * k, o).scale.y = 2; } anims.push(t => { o.rotation.y = t * 0.9; g.position.y = (11 + 0.6 * Math.sin(t * 1.7)) * k; }); return 22 * k; }
    if (/^성석 덩어리$/.test(n)) return crystal(0xe0a0e8, 13, 6);
    if (/^도미니온$/.test(n)) { const q = 1.15 * k, wh = met(0xf0ecdc, 0.35), gd = met(0xe0b850), fe = S(0xffffff, { side: T.DoubleSide, roughness: 0.5, emissive: 0xffe8a0, emissiveIntensity: 0.2 }), b = 2; plume(q, fe, 6, 1.4, 13 + b, -1.4, 12, 1.0); const H = humanoid(K, { k: q, y: b * q, m: wh, sk: gd, tr: gd, chest: wh, pad: 1.8 }), h = H.head; add(new T.SphereGeometry(1.65 * q, 14, 10), wh, h[0], h[1] + 0.1 * q, h[2] - 0.15 * q); K.noSh(add(new T.BoxGeometry(1.7 * q, 0.3 * q, 0.4 * q), eyeM(0xffd040), h[0], h[1], h[2] + 1.5 * q)); ring(K, 2.2 * q, 0.2 * q, lit(0xffe080, 0.8), h[0], h[1] + 2.4 * q, h[2]); blade(q, H.hands[1], 9, 1.2, lit(0xfff0c0, 0.45), gd); K.beast(); return h[1] + 4 * q; }
    if (/^하피$/.test(n)) { const q = 1.1 * k, sk = sm(0xf0c8a4), fe = sm(0x9a5a34), fd = S(0xb87040, { side: T.DoubleSide, roughness: 0.7 }), gd = met(0xd8a840), b = 3.4; plume(q, fd, 6, 1.5, 13 + b, -0.6, 13, 0.85); const H = humanoid(K, { k: q, y: b * q, m: fe, sk, tr: gd, chest: sk, arm: fe, pad: 1.1 }), h = H.head; add(new T.SphereGeometry(1.65 * q, 14, 10, 0, 6.29, 0, 1.9), sm(0x6a3020), h[0], h[1] + 0.25 * q, h[2] - 0.35 * q); [-1, 0, 1].forEach(i => cone(K, 0.5 * q, [h[0] + i * 0.8 * q, h[1] + 1.2 * q, h[2] - 0.4 * q], [h[0] + i * 1.6 * q, h[1] + 3.6 * q, h[2] - 1.8 * q], fd)); [-1, 1].forEach(sx => { K.noSh(add(new T.SphereGeometry(0.2 * q, 8, 6), eyeM(0xffb020), h[0] + sx * 0.5 * q, h[1], h[2] + 1.35 * q)); [-0.5, 0, 0.5].forEach(d => cone(K, 0.3 * q, [sx * 1.25 * q + d * q, (b + 0.6) * q, 1 * q], [sx * 1.25 * q + d * 1.6 * q, (b - 1.4) * q, 2.4 * q], gd)); }); K.beast(); return h[1] + 4 * q; }
    if (/^오본느 유령$/.test(n)) { const m = K.ghostM(0xb8d0f0), g = grp(K, 0, 3 * k, 0), sh = add(new T.ConeGeometry(4.6 * k, 13 * k, 16, 1, true), m, 0, 6 * k, 0, g); void sh; ball(3, m, 0, 12.4, 0, g); [-1, 1].forEach(sx => { K.noSh(ball(0.5, eyeM(0x4090ff), sx * 1.1, 12.8, 2.7, g)); K.chain([V(sx * 2.4, 9.6, 0), V(sx * 5.4, 9, 2), V(sx * 6.6, 7, 4.4)], 1 * k, 0.4 * k, m, g); }); anims.push(t => { g.position.y = (3 + Math.sin(t * 1.8 + ph)) * k; }); K.beast(); return 20 * k; }
    if (/^오본느 해골$/.test(n)) { const q = 1.05 * k, bn = sm(0xdcd4bc), rb = ds(0x5a4a3a), ir = met(0x7a7468, 0.7), H = humanoid(K, { k: q, m: bn, sk: bn, tr: ir, chest: bn, pad: 1 }), h = H.head; cape(q, rb, 4, 13); add(new T.ConeGeometry(2.3 * q, 3.8 * q, 12, 1, true), rb, h[0], h[1] + 0.7 * q, h[2] - 0.3 * q); [-1, 1].forEach(sx => K.noSh(add(new T.SphereGeometry(0.38 * q, 8, 6), eyeM(0xff7040), h[0] + sx * 0.5 * q, h[1] + 0.1 * q, h[2] + 1.2 * q))); [11.2, 12.4, 13.6].forEach(y => ring(K, 2.1 * q, 0.22 * q, ir, 0, y * q, 0)); blade(q, H.hands[1], 7, 0.9, ir, ir); K.beast(); return H.top + 2 * q; }
    if (/^밤의 추적자$/.test(n)) { const m = sm(0x3a3060, 0.7), w = ds(0x5a4a90), g = grp(K, 0, 9 * k, 0); ball(3.4, m, 0, 0, 0, g).scale.set(0.9, 1, 1.2); ball(2.4, m, 0, 2.6, 2.6, g); [-1, 1].forEach(sx => { cone(K, 0.9 * k, V(sx * 1.4, 4.4, 2.4), V(sx * 2.2, 7.4, 2), m, g); K.noSh(ball(0.45, eyeM(0xff4060), sx * 0.9, 3, 4.7, g)); const a = grp(K, sx * 2.6 * k, 1 * k, 0, g); K.wing(sx, 0, 0, 0, 11 * k, w, m, 1, a); anims.push(t => { a.rotation.z = sx * 0.35 * Math.sin(t * 5 + ph); }); }); anims.push(t => { g.position.y = (9 + 0.8 * Math.sin(t * 2.5 + ph)) * k; }); K.beast(); return 18 * k; }
    if (/^유적 악마$/.test(n)) { const m = sm(0x7a4048, 0.6), hn = met(0xc8b898), H = humanoid(K, { k: 1.1 * k, m, sk: m, tr: hn, chest: m, pad: 1.8 }), h = H.head; [-1, 1].forEach(sx => { K.chain([[sx * 1 * k, h[1] + 0.8 * k, h[2]], [sx * 3 * k, h[1] + 2.4 * k, h[2]], [sx * 3.2 * k, h[1] + 4.6 * k, h[2] + 0.8 * k]], 0.6 * k, 0.15 * k, hn); K.wing(sx, sx * 2 * k, 14.6 * k, -1.6 * k, 9 * k, ds(0x5a2a38), hn, 1); }); eyes(0.5, h[1] / k, h[2] / k + 1.4, 0xffc040, 0.26); K.beast(); return H.top + 5 * k; }
    return 0;
  });
  // ═════════ 효월 극 토벌전 1차: 조디아크 · 하이델린 · 종언을 노래하는 자 (+ 소환수 · 비문 · 구슬)
  window.JamMD.raid(function ewExA(K, n) {
    const { T, add, S, glowM, lit, eyeM, anims, ph, r } = K;
    const mem = c => new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: 0.6, flatShading: true });
    // 조디아크: 발판 밖에 솟은 검은 상반신 · 휘어 늘어진 큰 뿔 넷 · X 무늬 가면 · 검붉은 깃 날개 · 하늘빛 마법 고리 · 비늘 허리
    if (/^조디아크$/.test(n)) { const k = r / 26 * 1.85, P = a => sc(k, a), m = S(0x3a3444, { roughness: 0.55, metalness: 0.25, flatShading: false }), pl = S(0x57506a, { roughness: 0.45, metalness: 0.3, flatShading: false }), hn = S(0x6a5a5e, { roughness: 0.5, flatShading: false }), sc2 = S(0x4a2c3c, { roughness: 0.7 }), cl = S(0xc8b878, { roughness: 0.4 }), cy = 0x38e0e8;
      cyl(K, 4.6 * k, 3.6 * k, P([0, 0, 0]), P([0, 9, 0]), sc2); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.7; K.chain([P([Math.sin(a) * 3.8, 7, Math.cos(a) * 2.8]), P([Math.sin(a) * 5.4, 3.4, Math.cos(a) * 4]), P([Math.sin(a) * 6.6, 0.2, Math.cos(a) * 5.4])], 0.95 * k, 0.4 * k, sc2); }
      cyl(K, 3.2 * k, 5 * k, P([0, 9, 0]), P([0, 17, 0.2]), m); const ch = add(new T.SphereGeometry(5.2 * k, 20, 14), m, 0, 16.4 * k, 0.4 * k); ch.scale.set(1.15, 0.62, 0.72);
      for (let i = 0; i < 4; i++) [-1, 1].forEach(sx => K.chain([P([sx * 0.4, 13 + i * 1.5, 3.2 + i * 0.25]), P([sx * 2.6, 13.8 + i * 1.5, 3.3 + i * 0.1]), P([sx * 4.6, 13.2 + i * 1.4, 1.8])], 0.55 * k, 0.35 * k, pl));
      [-1, 1].forEach(sx => { const s = add(new T.SphereGeometry(2.5 * k, 14, 10), pl, sx * 6.2 * k, 17.6 * k, 0); s.scale.y = 0.85; const el = P([sx * 9.6, 12.6, 2.4]), hd = P([sx * 9.4, 17.4, 6.6]); cyl(K, 1.7 * k, 1.35 * k, P([sx * 6.6, 17, 0.2]), el, m); cyl(K, 1.35 * k, 1.05 * k, el, hd, m); add(new T.SphereGeometry(1.35 * k, 12, 9), m, ...hd);
        for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.42, b = [hd[0] + Math.sin(a) * 2 * k, hd[1] + 1.6 * k, hd[2] + 1.1 * k]; cyl(K, 0.42 * k, 0.32 * k, hd, b, m); cone(K, 0.32 * k, b, [b[0] + Math.sin(a) * 0.7 * k, b[1] + 0.9 * k, b[2] + 1.3 * k], cl); }
        const d = grp(K, sx * 7.6 * k, 15.4 * k, 1.4 * k); ring(K, 2 * k, 0.16 * k, glowM(cy, 0.9), 0, 0, 0, d, 0.9); ring(K, 1.2 * k, 0.12 * k, glowM(cy, 0.7), 0, 0, 0, d, 0.9); anims.push(t => { d.rotation.y = t * 0.8 * sx; });
        // 뿔: 관자놀이에서 옆으로 뻗어 아래로 처지는 큰 뿔 + 위로 말린 작은 뿔
        K.chain([P([sx * 1.1, 20.6, 0.6]), P([sx * 4.4, 21.6, 1.6]), P([sx * 8, 20.4, 3]), P([sx * 10.6, 17.8, 4.4]), P([sx * 12.6, 18.2, 5.6])], 1.15 * k, 0.32 * k, hn); K.chain([P([sx * 1, 21.6, 0]), P([sx * 2.6, 24, -0.4]), P([sx * 2.8, 26.6, 0.4]), P([sx * 1.7, 28, 1.2])], 0.95 * k, 0.28 * k, hn);
        K.wing(sx, sx * 4.4 * k, 17 * k, -2.4 * k, 17 * k, mem(sx < 0 ? 0x4a2434 : 0x3a2440), S(0x2a2230), 0.9); });
      cyl(K, 1.7 * k, 1.4 * k, P([0, 17.6, 0.6]), P([0, 19.6, 1]), m); const hd = add(new T.SphereGeometry(1.7 * k, 16, 12), S(0x1c1a24, { roughness: 0.35 }), 0, 20.8 * k, 1.2 * k); hd.scale.set(0.95, 1.25, 1);
      [[0xffe040, 1], [0xb050ff, 1]].forEach(([c], i) => [-1, 1].forEach(sx => K.noSh(cyl(K, 0.14 * k, 0.14 * k, i ? P([0, 21, 2.95]) : P([sx * 1.1, 22, 2.55]), i ? P([sx * 1.25, 22.4, 2.3]) : P([sx * 0.42, 20.9, 2.95]), glowM(c, 1))))); [-1, 1].forEach(sx => { K.noSh(cyl(K, 0.13 * k, 0.13 * k, P([sx * 0.42, 20.7, 2.95]), P([sx * 1.05, 19.9, 2.6]), glowM(0xffe040, 1))); K.noSh(cyl(K, 0.13 * k, 0.13 * k, P([0, 20.9, 2.95]), P([sx * 0.9, 19.4, 2.5]), glowM(0xb050ff, 1))); });
      const hl = ring(K, 4.6 * k, 0.3 * k, glowM(0xd8dcff, 0.85), 0, 23.4 * k, -1.6 * k, null, 0), w1 = ring(K, 5.4 * k, 0.2 * k, glowM(cy, 0.85), 0, 9.6 * k, 0), w2 = ring(K, 4.2 * k, 0.14 * k, glowM(cy, 0.7), 0, 9.8 * k, 0); anims.push(t => { hl.rotation.z = t * 0.15; w1.scale.setScalar(1 + 0.03 * Math.sin(t * 2 + ph)); w2.rotation.z = -t; }); K.g.children.forEach(c => { c.position.y -= 8.5 * k; }); K.beast(); return { top: 21 * k, ls: 6 }; }
    // 케찰코아틀: 공중에 뜬 깃털 뱀 — 청록 비늘 · 붉은 볏 · 큰 날개 (밑에 사람이 들어갈 수 있게 높이 띄움)
    if (/^케찰코아틀$/.test(n)) { const k = Math.max(r, 7) / 8 * 1.05, y = 34, m = S(0x3a9a8a, { roughness: 0.45, flatShading: false }), bel = S(0xd8e8c8, { flatShading: false }), cr = S(0xd05a3a), b = grp(K, 0, y, 0), P = a => sc(k, a);
      K.chain([P([0, -9, 3]), P([2.6, -6, 0]), P([-1.6, -3, -2]), P([0, 1, 0]), P([0, 4.6, 2.4])], 0.5 * k, 1.7 * k, m, b); K.chain([P([0, 0.4, 1.4]), P([0, 4, 3.3])], 1.1 * k, 1.1 * k, bel, b); const h = add(new T.SphereGeometry(1.7 * k, 14, 10), m, 0, 6 * k, 3.6 * k, b); h.scale.set(0.85, 0.8, 1.3); cone(K, 0.8 * k, P([0, 5.8, 5.2]), P([0, 5.1, 8]), S(0xe0c060), b);
      for (let i = 0; i < 5; i++) cone(K, 0.35 * k, P([(i - 2) * 0.5, 6.8, 2.8]), P([(i - 2) * 1.3, 9.6, 0.4]), cr, b); [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.28 * k, 8, 6), eyeM(0xffe040), sx * 1 * k, 6.3 * k, 4.8 * k, b); const w = K.wing(sx, sx * 1.2 * k, 2.4 * k, 0, 11 * k, mem(0x5ac8a8), m, 2.4); b.add(w); });
      anims.push(t => { b.position.y = y + Math.sin(t * 1.6 + ph) * 1.4; }); return { top: y + 12 * k }; }
    // 퓌톤: 발판 밖에서 머리를 든 굵은 보랏빛 뱀
    if (/^퓌톤$/.test(n)) return serpent(K, { k: Math.max(r, 8) / 9 * 2.4, m: S(0x7a58a8, { roughness: 0.45, flatShading: false }), bel: S(0xd8c8a0, { flatShading: false }), eye: 0xff5040 });
    // 비문: 세워진 빛 무늬 판 (세모 파랑 · 네모 분홍 · 마름모 초록)
    if (/^(세모|네모|마름모) 비문$/.test(n)) { const tri = /세모/.test(n), dia = /마름모/.test(n), c = tri ? 0x4a9cff : dia ? 0x40e080 : 0xff6ab8, R = Math.max(r, 9) * 1.15, g = grp(K, 0, R * 1.2, 0), mk = (q, t, a) => { const o = add(new T.TorusGeometry(q, t, 6, tri ? 3 : 4), glowM(c, a), 0, 0, 0, g); o.rotation.z = tri ? Math.PI / 2 : dia ? 0 : Math.PI / 4; if (dia) o.scale.x = 0.62; o.castShadow = false; return o; };
      mk(R, R * 0.09, 1); mk(R * 0.68, R * 0.05, 0.8); const f = K.noSh(add(new T.CircleGeometry(R * 0.96, tri ? 3 : 4), glowM(c, 0.22), 0, 0, 0, g)); f.rotation.z = tri ? Math.PI / 2 : dia ? 0 : Math.PI / 4; if (dia) f.scale.x = 0.62; f.material.side = T.DoubleSide; K.noSh(add(new T.OctahedronGeometry(R * 0.2, 0), lit(c, 1), 0, 0, 0, g)); anims.push(t => { g.position.y = R * 1.2 + Math.sin(t * 2 + ph) * 0.8; }); return { top: R * 2.5 }; }
    // 어둠의 급류: 소용돌이치는 검보라 구슬
    if (/^어둠의 급류$/.test(n)) return orb(K, { R: Math.max(r, 9) * 0.75, c: 0x9a50ff, dark: 1, flame: 1, ring: 1, y: Math.max(r, 9) * 1.3 });
    // 하이델린 · 투영체: 푸른 무늬가 도는 흰 피부 · 길게 늘어진 흰 머리 · 큰 흰 깃 날개 · 흰 옷자락과 높은 깃 · 빛나는 창
    if (/^하이델린( 투영체)?$/.test(n)) { const e = /투영체/.test(n), k = r / 14 * 1.55, y = 1.2 * k, sk = S(e ? 0xbfe4ff : 0xeaf2f6, { roughness: 0.35, flatShading: false }), wh = new T.MeshStandardMaterial({ color: e ? 0xa8d8ff : 0xf4f6fa, emissive: 0x4a90d0, emissiveIntensity: e ? 0.45 : 0.1, roughness: 0.45, side: T.DoubleSide, transparent: true, opacity: e ? 0.75 : 0.96 }), bl = S(0x3a78c0, { roughness: 0.3, flatShading: false }), fe = mem(e ? 0x9ad0ff : 0xf2f4f8);
      const H = woman(K, { k, sk, m: sk, tr: bl, chest: sk, arm: sk, hair: e ? 0xc8e8ff : 0xf0f4f8, robe: wh, eye: 0x4ac0ff, hairL: 9.5, strands: 11, y }), h = H.head;
      // 몸을 타고 도는 푸른 무늬 · 이마 장식 · 뒤로 선 깃
      [-1, 1].forEach(sx => { for (let i = 0; i < 3; i++) K.noSh(cyl(K, 0.16 * k, 0.1 * k, [sx * (0.7 + i * 0.3) * k, y + (10.4 + i * 1.3) * k, (2 - i * 0.1) * k], [sx * (1.7 + i * 0.15) * k, y + (11.4 + i * 1.2) * k, (1.45 - i * 0.2) * k], bl)); K.chain([[sx * 1.4 * k, y + 14.2 * k, -1.4 * k], [sx * 2.8 * k, y + 16.6 * k, -2 * k], [sx * 3 * k, y + 19.4 * k, -1.8 * k]], 0.9 * k, 0.12 * k, wh); });
      const cr = add(new T.OctahedronGeometry(0.5 * k, 0), lit(0x6ad8ff, 1), 0, h[1] + 1.3 * k, h[2] + 1.1 * k); cr.scale.y = 1.6;
      // 날개 두 쌍
      [-1, 1].forEach(sx => { K.wing(sx, sx * 1.4 * k, y + 13.6 * k, -1.8 * k, 11 * k, fe, S(0xd8e0ea), 0.8); K.wing(sx, sx * 1.2 * k, y + 11 * k, -2 * k, 7.5 * k, fe, S(0xd8e0ea), 1); });
      // 창: 흰 자루 · 푸른 날
      const hr = H.hands[1], a = [hr[0], 0.6 * k, hr[2] + 0.5 * k], b = [hr[0], hr[1] + 10 * k, hr[2] + 0.5 * k]; cyl(K, 0.2 * k, 0.2 * k, a, b, S(0xe8e0c8, { metalness: 0.5 })); const bd = add(new T.OctahedronGeometry(0.9 * k, 0), lit(0x8ae0ff, 0.9), b[0], b[1] + 1.6 * k, b[2]); bd.scale.set(0.5, 2.6, 0.35);
      const hl = ring(K, 3.4 * k, 0.1 * k, glowM(0xbfe8ff, 0.8), 0, h[1] + 0.6 * k, h[2] - 2.2 * k, null, 0); anims.push(t => { hl.rotation.z = t * 0.2; hl.scale.setScalar(1 + 0.03 * Math.sin(t * 2 + ph)); }); K.beast(); return { top: y + 20.6 * k, ls: 6 }; }
    // 빛의 크리스탈: 받침 위에 곧게 선 금빛 큰 결정
    if (/^빛의 크리스탈$/.test(n)) { const k = Math.max(r, 5) / 6, m = new T.MeshStandardMaterial({ color: 0xffe9a0, emissive: 0xe0a020, emissiveIntensity: 0.55, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.92, flatShading: true }), q = grp(K, 0, 0, 0);
      const c = add(new T.OctahedronGeometry(4.6 * k, 0), m, 0, 10.5 * k, 0, q); c.scale.set(0.8, 2.2, 0.8); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.5, d = add(new T.OctahedronGeometry(1.9 * k, 0), m, Math.cos(a) * 3.4 * k, 3.2 * k, Math.sin(a) * 3.4 * k, q); d.scale.y = 1.9; d.rotation.z = Math.cos(a) * -0.35; d.rotation.x = Math.sin(a) * 0.35; }
      const g = K.noSh(add(new T.CylinderGeometry(3 * k, 3 * k, 26 * k, 12, 1, true), glowM(0xffe890, 0.16), 0, 13 * k, 0)); g.material.side = T.DoubleSide; anims.push(t => { m.emissiveIntensity = 0.5 + 0.2 * Math.sin(t * 2.2 + ph); }); return { top: 22 * k }; }
    // 빛의 파도: 너비 16m 로 밀려오는 빛의 물결 (앞쪽이 +z)
    if (/^빛의 파도$/.test(n)) { const w = 78, m = new T.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffc830, emissiveIntensity: 0.45, roughness: 0.25, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide }), rows = [];
      for (let i = 0; i < 3; i++) { const h = 17 - i * 4.5, q = grp(K, 0, 0, 4 - i * 9), g = K.noSh(add(new T.CylinderGeometry(h * 0.62, h * 0.62, w, 18, 1, true, 0, Math.PI * 1.15), m, 0, h * 0.3, 0, q)); g.rotation.z = Math.PI / 2; g.scale.x = 1.5; for (let u = 0; u < 7; u++) { const d = K.noSh(add(new T.SphereGeometry(1.5, 8, 6), glowM(0xffffff, 0.75), (u - 3) * w / 7, h * 1.15, 1.5, q)); void d; } rows.push(q); }
      anims.push(t => rows.forEach((q, i) => { q.position.y = 0.9 * Math.sin(t * 2.4 + i * 1.3 + ph); })); return { top: 25 }; }
    // 무리해: 바닥 끝에 멈춰 도는 붉은 차크람
    if (/^무리해$/.test(n)) { const q = grp(K, 0, 9, 0), R = Math.max(r, 5) * 1.15, m = S(0xe8c070, { metalness: 0.7, roughness: 0.25 }); ring(K, R, R * 0.13, m, 0, 0, 0, q, 0); ring(K, R * 0.62, R * 0.08, glowM(0xff5a4a, 0.95), 0, 0, 0, q, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cone(K, R * 0.18, [Math.cos(a) * R, Math.sin(a) * R, 0], [Math.cos(a + 0.35) * R * 1.45, Math.sin(a + 0.35) * R * 1.45, 0], m, q); } anims.push(t => { q.rotation.z = t * 5; }); return { top: 17 }; }
    // 환상빛: 줄 끝에 맺힌 초록빛 구슬
    if (/^환상빛$/.test(n)) return orb(K, { R: Math.max(r, 5) * 0.62, c: 0x50e090, ring: 1, y: 8 });
    // 하이델린 둘레를 도는 무기 표식 (붉은 차크람 · 초록 지팡이 · 푸른 검) · 크리스탈화 기운 (물방울 · 얼음 · 흙)
    if (/^(붉은 차크람|초록 지팡이|푸른 검) 표식$|^(물방울|얼음 결정|흙 결정)$/.test(n)) { const el = /물방울|결정$/.test(n), c = /차크람/.test(n) ? 0xff4a40 : /지팡이/.test(n) ? 0x30d060 : /검/.test(n) ? 0x3a7aff : /물/.test(n) ? 0x4ab8ff : /얼음/.test(n) ? 0xb8f0ff : 0xb07838, m = el ? new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: /흙/.test(n) ? 0.12 : 0.35, roughness: 0.2, transparent: true, opacity: 0.88, flatShading: !/물/.test(n) }) : glowM(c, 1), q = grp(K, 0, el ? 17 : 29, 0), N = el ? 9 : 4, R = el ? 23 : 25;
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, u = grp(K, Math.cos(a) * R, el ? (i % 3 - 1) * 6 : 0, Math.sin(a) * R, q); u.rotation.y = -a + Math.PI / 2;
        if (/물/.test(n)) add(new T.SphereGeometry(1.9 + i % 3 * 0.8, 12, 9), m, 0, 0, 0, u); else if (/얼음/.test(n)) { const d = add(new T.OctahedronGeometry(2.6 + i % 3 * 0.6, 0), m, 0, 0, 0, u); d.scale.y = 1.9; } else if (/흙/.test(n)) add(new T.DodecahedronGeometry(2.4 + i % 3 * 0.8, 0), m, 0, 0, 0, u);
        else if (/차크람/.test(n)) { ring(K, 4.6, 0.75, m, 0, 0, 0, u, 0); ring(K, 2.2, 0.4, m, 0, 0, 0, u, 0); } else if (/지팡이/.test(n)) { K.noSh(cyl(K, 0.6, 0.6, [0, -6, 0], [0, 3, 0], m, u)); ring(K, 2.6, 0.6, m, 0, 5.4, 0, u, 0); } else { K.noSh(cyl(K, 0.9, 0.25, [0, -1.5, 0], [0, 8, 0], m, u)); K.noSh(cyl(K, 0.55, 0.55, [-2.8, -1.5, 0], [2.8, -1.5, 0], m, u)); K.noSh(cyl(K, 0.5, 0.5, [0, -5, 0], [0, -1.5, 0], m, u)); } }
      anims.push(t => { q.rotation.y = t * (el ? 0.5 : 0.8); }); return { top: 1 }; }
    // 종언을 노래하는 자: 발판 북쪽 밖에 솟은 거대한 상반신 — 창백한 얼굴 · 떠다니는 검푸른 긴 머리 · 머리 뒤 금빛 고리 · 머리 옆 작은 날개 · 금 목걸이 · 앞으로 감싼 희푸른 큰 날개
    if (/^종언을 노래하는 자$/.test(n)) { const k = r / 26 * 1.75, P = a => sc(k, a), sk = S(0xe6e2ee, { roughness: 0.5, flatShading: false }), hr = S(0x1c2036, { roughness: 0.55, flatShading: false }), hb = S(0x34508a, { roughness: 0.5, flatShading: false }), gd = S(0xd8b050, { metalness: 0.6, roughness: 0.3 }), fe = mem(0xdfe8f6), fb = mem(0x8fb0dc);
      const bd = add(new T.SphereGeometry(5 * k, 20, 14), S(0x2a2c4a, { flatShading: false }), 0, 4.4 * k, -0.6 * k); bd.scale.set(1.15, 1, 0.8); cyl(K, 1.5 * k, 1.2 * k, P([0, 8, 0]), P([0, 11, 0.3]), sk); ring(K, 2.7 * k, 0.5 * k, gd, 0, 9 * k, 0.3 * k); ring(K, 3.6 * k, 0.28 * k, gd, 0, 8.2 * k, 0.3 * k);
      const hd = add(new T.SphereGeometry(3.1 * k, 22, 16), sk, 0, 14 * k, 0.6 * k); hd.scale.set(0.92, 1.12, 0.95);
      [-1, 1].forEach(sx => { const ey = add(new T.SphereGeometry(0.42 * k, 10, 8), eyeM(0x5a8cff), sx * 1.05 * k, 14.2 * k, 3.25 * k); ey.scale.set(1.25, 0.8, 0.5); K.noSh(cyl(K, 0.13 * k, 0.05 * k, P([sx * 1.05, 13.7, 3.35]), P([sx * 1.1, 12.2, 3.1]), glowM(0x9ac8ff, 0.7)));
        K.chain([P([sx * 0.5, 17, 1.8]), P([sx * 2.5, 16.2, 2.2]), P([sx * 3, 13.4, 1.8])], 0.95 * k, 0.4 * k, hr);
        K.wing(sx, sx * 2.6 * k, 15.4 * k, -0.4 * k, 5 * k, fb, S(0x5a78a8), 1.4); K.wing(sx, sx * 3.6 * k, 7.4 * k, -2.4 * k, 15 * k, fe, S(0xb8c8e0), 0.6);
        for (let i = 0; i < 6; i++) { const y = 6.6 - i * 1.15, f = cone(K, 1.25 * k, P([sx * (6.2 - i * 0.35), y, 2.6 + i * 0.25]), P([sx * (0.7 + i * 0.35), y - 3, 4.6 + i * 0.1]), i % 2 ? S(0x9fbce4, { flatShading: true }) : S(0xe6eefa, { flatShading: true })); f.scale.z = 0.5; } });
      const cap = add(new T.SphereGeometry(3.35 * k, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hr, 0, 14.4 * k, 0.1 * k); cap.scale.set(1, 1.12, 1);
      const st = []; for (let i = 0; i < 15; i++) { const a = (i / 14 - 0.5) * 3.7, sx = Math.sin(a), up = Math.cos(a), g = grp(K, sx * 2.6 * k, 15 * k, -1.2 * k); K.chain([[0, 0, 0], [sx * 3.4 * k, (up * 2.4 - 0.4) * k, -1 * k], [sx * 6.4 * k, (up * 3.8 - 2.6) * k, -1.8 * k], [sx * (8.6 + i % 3) * k, (up * 4.4 - 5.6 - i % 2 * 1.6) * k, -1.4 * k]], 1.05 * k, 0.12 * k, i % 3 === 1 ? hb : hr, g); st.push([g, i]); }
      const hl = ring(K, 6 * k, 0.32 * k, glowM(0xffd860, 0.95), 0, 16.4 * k, -2.6 * k, null, 0), hs = grp(K, 0, 16.4 * k, -2.6 * k); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cone(K, 0.38 * k, [Math.cos(a) * 6.2 * k, Math.sin(a) * 6.2 * k, 0], [Math.cos(a) * 7.8 * k, Math.sin(a) * 7.8 * k, 0], gd, hs); }
      anims.push(t => { hs.rotation.z = t * 0.12; hl.scale.setScalar(1 + 0.02 * Math.sin(t * 2 + ph)); st.forEach(([g, i]) => { g.rotation.z = 0.07 * Math.sin(t * 0.9 + i * 0.8 + ph); }); }); K.beast(); return { top: 25 * k, ls: 6 }; }
    // 머리: 공중에 뜬 작은 얼굴 · 검푸른 머리칼 (보는 쪽 = +z)
    if (/^머리$/.test(n)) { const k = Math.max(r, 8) / 10 * 1.15, y = 15 * k, b = grp(K, 0, y, 0), hr = S(0x1c2036, { flatShading: false }), hb = S(0x3a5a9a, { flatShading: false }); const f = add(new T.SphereGeometry(4.6 * k, 18, 13), S(0xe6e2ee, { flatShading: false, roughness: 0.5 }), 0, 0, 0, b); f.scale.set(0.92, 1.1, 0.95);
      const c = add(new T.SphereGeometry(5 * k, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hr, 0, 0.7 * k, -0.7 * k, b); c.scale.set(1, 1.1, 1); [-1, 1].forEach(sx => { const e = add(new T.SphereGeometry(0.75 * k, 8, 6), eyeM(0x5a8cff), sx * 1.6 * k, 0.3 * k, 4 * k, b); e.scale.set(1.2, 0.9, 0.5); });
      const m = add(new T.SphereGeometry(0.8 * k, 8, 6), S(0x1a1020), 0, -2.3 * k, 3.9 * k, b); m.scale.set(1, 1.2, 0.4); for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 3.8, sx = Math.sin(a), up = Math.cos(a); K.chain([sc(k, [sx * 3.6, up * 2.6 + 1, -2]), sc(k, [sx * 6.4, up * 3.4 - 0.8, -3.6]), sc(k, [sx * 8, up * 3 - 5, -3.4])], 1.25 * k, 0.15 * k, i % 3 === 1 ? hb : hr, b); }
      anims.push(t => { b.position.y = y + Math.sin(t * 1.5 + ph) * 0.9; }); return { top: y + 8 * k }; }
    // 종언을 노래하는 자의 표정: 두 눈에서 흐르는 눈물 · 크게 벌려 기운을 빨아들이는 입 (얼굴 자리에 겹쳐 그림)
    if (/^(눈물|벌린 입)$/.test(n)) { const k = 1.75, q = grp(K, 0, 0, 0);
      if (/눈물/.test(n)) { [-1, 1].forEach(sx => { const c = K.noSh(cyl(K, 0.42 * k, 0.26 * k, sc(k, [sx * 1.1, 14, 3.9]), sc(k, [sx * 1.25, 8.6, 4.6]), glowM(0x58b8ff, 1), q)); void c; const d = [0, 1, 2].map(i => K.noSh(add(new T.SphereGeometry(0.6 * k, 10, 8), glowM(0xc8ecff, 1), sx * 1.2 * k, 12 * k, 4.4 * k, q))); anims.push(t => d.forEach((o, i) => { const u = (t * 0.5 + i / 3) % 1; o.position.y = (13.6 - u * 6) * k; })); }); }
      else { const m = add(new T.SphereGeometry(1.25 * k, 16, 12), S(0x12060e), 0, 12.3 * k, 3.35 * k, q); m.scale.set(0.85, 1.25, 0.6); const g = K.noSh(add(new T.TorusGeometry(1.3 * k, 0.26 * k, 8, 24), glowM(0xff4a6a, 1), 0, 12.3 * k, 4 * k, q)); g.scale.y = 1.35; const rs = [0, 1, 2].map(() => ring(K, 2.6 * k, 0.16 * k, glowM(0xff90a8, 0.8), 0, 12.3 * k, 6 * k, q, 0)); anims.push(t => rs.forEach((o, i) => { const u = (t * 0.6 + i / 3) % 1; o.position.z = (9 - u * 5) * k; o.scale.setScalar(1.3 - u * 0.8); })); }
      return { top: 1 }; }
    // 황금 고리(운명론 · 바닥) · 빛나는 고리(돌림노래 · 날아감) · 고리 1~3개(신학적 운명론 · 둘레에 층층이)
    if (/^황금 고리$/.test(n)) { const R = Math.max(r, 8), m = glowM(0xffcc40, 0.95), a = ring(K, R * 1.25, R * 0.11, m, 0, 2.5, 0), b = ring(K, R * 0.85, R * 0.07, m, 0, 3.5, 0); anims.push(t => { a.rotation.z = t * 1.4; b.scale.setScalar(1 + 0.12 * Math.sin(t * 3 + ph)); }); return { top: 12 }; }
    if (/^빛나는 고리$/.test(n)) { const R = Math.max(r, 6), q = grp(K, 0, 15, 0), a = ring(K, R, R * 0.16, glowM(0xffd050, 1), 0, 0, 0, q); ring(K, R * 0.7, R * 0.07, glowM(0xfff0b0, 0.9), 0, 0, 0, q); anims.push(t => { q.rotation.x = 0.25 * Math.sin(t * 2 + ph); q.rotation.y = t * 2; void a; }); return { top: 22 }; }
    { const q = /^고리 ([123])개$/.exec(n); if (q) { const N = +q[1], big = r > 9, R = big ? r * 1.05 : 8.5, y0 = big ? (N < 3 ? 17 : 10) : 6, st = big ? 9 : 6; for (let i = 0; i < N; i++) { const o = ring(K, R, R * 0.09, glowM(0xffc830, 1), 0, y0 + i * st, 0); if (o.isMesh) o.renderOrder = 9; anims.push(t => { o.scale.setScalar(1 + 0.04 * Math.sin(t * 3 + i)); }); } return { top: 1 }; } }
    // 적색천체 · 청색천체
    if (/^(적|청)색천체$/.test(n)) { const red = /적/.test(n), R = Math.max(r, 8) * 0.95, y = R * 1.5, m = new T.MeshStandardMaterial({ color: red ? 0xd8622a : 0x3a78d8, emissive: red ? 0xa02808 : 0x1040a0, emissiveIntensity: 0.55, roughness: 0.7, flatShading: true }), p = add(new T.IcosahedronGeometry(R, 2), m, 0, y, 0), a = K.noSh(add(new T.SphereGeometry(R * 1.22, 18, 13), glowM(red ? 0xff8a40 : 0x60b0ff, 0.25), 0, y, 0)); ring(K, R * 1.55, R * 0.06, glowM(red ? 0xffb060 : 0x9ad0ff, 0.8), 0, y, 0, null, 1.25); anims.push(t => { p.rotation.y = t * 0.6; a.scale.setScalar(1 + 0.05 * Math.sin(t * 3 + ph)); }); return { top: y + R * 1.5 }; }
    return 0;
  });
})();
