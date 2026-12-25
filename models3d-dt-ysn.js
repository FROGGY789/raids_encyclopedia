/* models3d-dt-ysn.js — 절 요성난무 모형
 * 케프카(광대) · 신들의 상 · 카오스 · 엑스데스 · 네오 엑스데스 · 블랙홀 · 보라/노랑 구슬은 있던 모형을 그대로 씀 · 여기서는 새 모습만
 *   케프카:신(2단계 — 여섯 날개) · 케프카:마신(5단계 — 뿔과 검은 날개, 붉은 옷자락) · 진위 고리(불 · 얼음 · 번개) · 진위 구슬 · 석상의 눈 · 원소 크리스탈 · 트라인(금빛 삼각형) · 큰 손 · 큰 발
 * JamMD.raid(f) · f(K, 이름) → { top, ls } 또는 0 · 이름이 똑같을 때만 붙음 · models3d-raid.js 보다 먼저 불러야 함
 * 크기 기준 = 공략 3D(폰 키 ≈ 27), 앞 = +z */
(function () {
  'use strict';
  if (!window.JamMD || !window.JamMD.raid) return;
  const NAMES = /^(케프카:(신|마신)|(불|얼음|번개) 고리:(진짜|가짜)|진위 구슬:(진짜|가짜)|석상의 눈:(노랑|보라)|(불|물|바람) 크리스탈|트라인|큰 손:(왼손|오른손)|큰 발)$/;
  window.JamMD.raid(function dtYsn(K, n) {
    if (!NAMES.test(n)) return 0;
    const { T, g, add, S, glowM, eyeM, anims, ph, r } = K, D = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 0.001;
    const grp = (x, y, z, par) => { const q = new T.Group(); q.position.set(x || 0, y || 0, z || 0); (par || g).add(q); return q; };
    const stick = (geo, m, a, b, par) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), me = new T.Mesh(geo, m); me.position.copy(A).add(B).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; (par || g).add(me); return me; };
    const cyl = (r0, r1, a, b, m, par) => stick(new T.CylinderGeometry(r1, r0, D(a, b), 10), m, a, b, par), cone = (q, a, b, m, par) => stick(new T.ConeGeometry(q, D(a, b), 7), m, a, b, par);
    const ball = (q, m, x, y, z, par, s) => { const o = add(new T.SphereGeometry(q, 18, 13), m, x, y, z, par); if (s) o.scale.set(...s); return o; };
    const iron = (c, o) => S(c, Object.assign({ metalness: 0.5, roughness: 0.36 }, o || {})), two = f => [-1, 1].map(f);
    /* 물음표: 둥근 갈고리 + 줄기 + 점 */
    const quest = (s, m, par, z) => { const q = grp(0, 0, z || 0, par), a = K.noSh(add(new T.TorusGeometry(0.5 * s, 0.15 * s, 8, 20, Math.PI * 1.35), m, 0, 0.42 * s, 0, q)); a.rotation.z = -Math.PI * 0.42; K.noSh(cyl(0.15 * s, 0.15 * s, [0.02 * s, -0.02 * s, 0], [0.02 * s, -0.42 * s, 0], m, q)); K.noSh(ball(0.19 * s, m, 0.02 * s, -0.78 * s, 0, q)); return q; };

    if (n === '케프카:신') { const o = window.JamMD.build(T, '신 케프카', r, K.col || '#8a5aa8', [0, 0]); if (!o) return 0; g.add(o.g); o.anims.forEach(f => anims.push(f)); K.beast(); return { top: o.top, ls: 8 }; }

    /* ── 5단계 케프카: 뿔 · 검은 날개 넷 · 붉은 옷자락 · 금빛 어깨 · 떠 있음 */
    if (n === '케프카:마신') { const k = Math.min(r, 20) / 14 * 1.7, rd = S(0xb8402a, { side: T.DoubleSide }), gd = iron(0xd8a840), sk = S(0xcfd6ea, { flatShading: false }), dk = S(0x2a2236, { side: T.DoubleSide }), hr = S(0x3a5a9a), bn = S(0xe6d8b8), gl = glowM(0xff6a3a, 0.95), b = grp(0, 2.4 * k, 0);
      const rb = add(new T.CylinderGeometry(2.4 * k, 6 * k, 9 * k, 14, 1, true), rd, 0, 4 * k, 0, b); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; cone(0.9 * k, [Math.cos(a) * 5.2 * k, 0.4 * k, Math.sin(a) * 5.2 * k], [Math.cos(a) * 5.8 * k, -2 * k, Math.sin(a) * 5.8 * k], i % 2 ? rd : gd, b); }
      stick(new T.CylinderGeometry(3 * k, 2 * k, 5.4 * k, 12), sk, [0, 8 * k, 0], [0, 13.4 * k, 0], b).scale.z = 0.7; add(new T.BoxGeometry(4.6 * k, 0.8 * k, 3 * k), gd, 0, 8.6 * k, 0, b); K.noSh(ball(0.7 * k, gl, 0, 11.6 * k, 1.9 * k, b));
      two(sx => { const a = grp(sx * 3.6 * k, 12.8 * k, 0, b); ball(1.7 * k, gd, 0, 0.3 * k, 0, a, [1.2, 0.9, 1.1]); cone(0.8 * k, [sx * 0.8 * k, k, 0], [sx * 3 * k, 4.4 * k, -k], bn, a); cyl(0.95 * k, 0.8 * k, [0, 0, 0], [sx * 2.6 * k, -3 * k, 1.2 * k], sk, a); cyl(0.8 * k, 0.6 * k, [sx * 2.6 * k, -3 * k, 1.2 * k], [sx * 3.6 * k, -0.6 * k, 4.2 * k], rd, a); ball(0.85 * k, sk, sx * 3.7 * k, -0.3 * k, 4.6 * k, a); const f = K.noSh(ball(0.8 * k, glowM(sx < 0 ? 0xff7a3a : 0x6ab8ff, 0.9), sx * 3.8 * k, 1.6 * k, 5 * k, a)); anims.push(t => { a.rotation.x = 0.08 * Math.sin(t * 1.2 + sx); f.scale.setScalar(1 + 0.2 * Math.sin(t * 5 + sx)); });
        [0, 1].forEach(i => K.wing(sx, sx * 1.8 * k, (15.4 - i * 4.2) * k, -1.6 * k, (13 - i * 3) * k, dk, S(0x4a3a5a), 1.2 + i * 0.3)); });
      const h = grp(0, 15.4 * k, 0.3 * k, b); ball(1.6 * k, sk, 0, 0, 0, h, [0.92, 1.12, 0.96]); two(sx => { ball(0.24 * k, eyeM(0xffd040), sx * 0.58 * k, 0.15 * k, 1.42 * k, h); K.chain([[sx * 1.1 * k, 16.4 * k, 0], [sx * 3 * k, 17.8 * k, -0.6 * k], [sx * 3.8 * k, 20 * k, -0.4 * k], [sx * 3 * k, 22 * k, 0.4 * k]].map(p => [p[0], p[1] + 2.4 * k, p[2]]), 0.7 * k, 0.12 * k, bn); });
      for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.5; cone(0.55 * k, [x * k, 0.9 * k, -0.4 * k], [x * 2.2 * k, (3.4 - Math.abs(x)) * k, -2.4 * k], hr, h); }
      const m = K.noSh(add(new T.TorusGeometry(0.7 * k, 0.14 * k, 6, 12, Math.PI), S(0xa02038), 0, -0.55 * k, 1.35 * k, h)); m.rotation.z = Math.PI; anims.push(t => { h.rotation.y = 0.12 * Math.sin(t * 0.7 + ph); b.position.y = (2.4 + 0.4 * Math.sin(t * 1.3)) * k; rb.rotation.y = 0.06 * Math.sin(t); }); K.beast(); return { top: 24 * k, ls: 9 }; }

    /* ── 보스를 두른 진위 고리: 위 = 불, 아래 = 얼음 · 번개. 가짜면 고리의 구슬에 물음표 */
    { const m = /^(불|얼음|번개) 고리:(진짜|가짜)$/.exec(n); if (m) { const f = m[2] === '가짜', c = { 불: 0xff6a2a, 얼음: 0x5ab8ff, 번개: 0xb070ff }[m[1]], R = r, y = m[1] === '얼음' ? 14 : 40, q = grp(0, y, 0), gm = S(c, { flatShading: false, emissive: c, emissiveIntensity: 0.5 });
      K.noSh(add(new T.TorusGeometry(R, 1.5, 8, 56), S(c, { flatShading: false, emissive: c, emissiveIntensity: 0.35 }), 0, 0, 0, q)).rotation.x = Math.PI / 2;
      [0, 1, 2].forEach(i => { const o = grp(0, 0, 0, q); K.noSh(ball(5.4, f ? S(0x8a1424, { flatShading: false, emissive: 0x5a0a14, emissiveIntensity: 0.7 }) : gm, 0, 0, 0, o)); if (f) { const e = quest(5, glowM(0xffe040, 1), o, 0); e.position.y = 0.6; e.children.forEach(x => { x.position.z += 5.6; }); } else K.noSh(ball(2.8, glowM(0xffffff, 1), 0, 0, 3.4, o));
        anims.push(t => { const a = t * 0.5 + i * Math.PI * 2 / 3; o.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); }); }); return { top: y + 10, ls: 5 }; } }
    { const m = /^진위 구슬:(진짜|가짜)$/.exec(n); if (m) { const f = m[1] === '가짜', q = grp(0, r * 2.4, 0); K.noSh(ball(r, f ? S(0x8a1424, { flatShading: false, emissive: 0x5a0a14, emissiveIntensity: 0.7 }) : S(0x2a6ae0, { flatShading: false, emissive: 0x2a6ae0, emissiveIntensity: 0.55 }), 0, 0, 0, q)); if (f) quest(r * 0.95, glowM(0xffe040, 1), q, r * 1.05); else { K.noSh(ball(r * 0.5, glowM(0xffffff, 1), 0, 0, r * 0.62, q)); } anims.push(t => { q.position.y = r * 2.4 + Math.sin(t * 2 + ph) * r * 0.2; }); return { top: r * 3.8, ls: 5 }; } }
    /* ── 석상의 눈: 노랑 = 봐야 함(물음표) · 보라 = 보면 안 됨 */
    { const m = /^석상의 눈:(노랑|보라)$/.exec(n); if (m) { const y = m[1] === '노랑', c = y ? 0xffd030 : 0xa040ff, q = grp(0, r * 2, 0), w = ball(r, S(0xf6f0ff, { flatShading: false }), 0, 0, 0, q, [1.35, 0.9, 0.7]); K.noSh(ball(r * 0.5, glowM(c, 1), 0, 0, r * 0.52, q, [1, 1, 0.5])); if (y) quest(r * 0.62, S(0x5a2a00), q, r * 0.86); else K.noSh(ball(r * 0.22, S(0x14081e), 0, 0, r * 0.76, q));
      two(s => { const t0 = add(new T.TorusGeometry(r * 1.3, r * 0.14, 6, 20, Math.PI), S(y ? 0xb88a20 : 0x5a2a8a), 0, 0, 0.1 * r, q); t0.scale.y = 0.75; if (s > 0) t0.rotation.z = Math.PI; }); anims.push(t => { q.position.y = r * 2 + Math.sin(t * 1.6) * r * 0.15; w.rotation.y = 0.1 * Math.sin(t); }); return { top: r * 3.4, ls: 5 }; } }
    /* ── 원소 크리스탈: 불 = 붉은 세모뿔 · 물 = 푸른 구 · 바람 = 초록 마름모 */
    { const m = /^(불|물|바람) 크리스탈$/.exec(n); if (m) { const c = { 불: 0xff4a2a, 물: 0x3a90ff, 바람: 0x3ad08a }[m[1]], q = grp(0, r * 1.5, 0), mt = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.2, flatShading: true }), o = add(m[1] === '불' ? new T.ConeGeometry(r * 0.85, r * 2, 4) : m[1] === '물' ? new T.IcosahedronGeometry(r * 0.95, 1) : new T.OctahedronGeometry(r, 0), mt, 0, 0, 0, q); if (m[1] === '바람') o.scale.y = 1.4;
      const h = K.noSh(add(new T.TorusGeometry(r * 1.25, r * 0.08, 6, 30), glowM(c, 0.8), 0, 0, 0, q)); h.rotation.x = Math.PI / 2; anims.push(t => { o.rotation.y = t * 0.8; h.position.y = Math.sin(t * 2) * r * 0.4; q.position.y = r * 1.5 + Math.sin(t * 1.5 + ph) * r * 0.12; }); return { top: r * 3.2, ls: 5 }; } }
    /* ── 트라인: 바닥 위에 뜬 금빛 삼각형(꼭짓점이 동쪽) */
    if (n === '트라인') { const q = grp(0, 3, 0), m = glowM(0xffd840, 0.9), pts = [90, 210, 330].map(a => [Math.sin(a * Math.PI / 180) * r, 0, -Math.cos(a * Math.PI / 180) * r]); pts.forEach((p, i) => K.noSh(cyl(1.1, 1.1, p, pts[(i + 1) % 3], m, q))); const sh = new T.Shape(); pts.forEach((p, i) => i ? sh.lineTo(p[0], -p[2]) : sh.moveTo(p[0], -p[2])); const f = K.noSh(add(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: 0xffd840, transparent: true, opacity: 0.34, side: T.DoubleSide, depthWrite: false }), 0, 0, 0, q)); f.rotation.x = -Math.PI / 2; anims.push(t => { q.position.y = 3 + Math.sin(t * 2 + ph) * 0.8; f.material.opacity = 0.3 + 0.12 * Math.sin(t * 4); }); return { top: 8, ls: 5 }; }
    /* ── 큰 손(따귀): 흰 장갑, 엄지가 안쪽 */
    { const m = /^큰 손:(왼손|오른손)$/.exec(n); if (m) { const s = m[1] === '왼손' ? 1 : -1, k = r / 8, w = S(0xf6f2ea, { flatShading: false }), rd = S(0xc03a4a), q = grp(0, 10 * k, 0); ball(4 * k, w, 0, 0, 0, q, [1, 1.05, 0.5]); [-1.5, -0.5, 0.5, 1.5].forEach(i => { cyl(1.05 * k, 0.85 * k, [i * 1.75 * k, 3 * k, 0], [i * 2.3 * k, (8.4 - Math.abs(i) * 0.7) * k, 0.4 * k], w, q); ball(0.9 * k, w, i * 2.3 * k, (8.5 - Math.abs(i) * 0.7) * k, 0.4 * k, q); }); cyl(1.1 * k, 0.9 * k, [s * 3 * k, -0.6 * k, 0], [s * 6 * k, 2.4 * k, 0.8 * k], w, q); ball(0.95 * k, w, s * 6 * k, 2.4 * k, 0.8 * k, q); cyl(3 * k, 3.4 * k, [0, -3.4 * k, 0], [0, -6 * k, 0], rd, q); anims.push(t => { q.rotation.z = 0.16 * Math.sin(t * 5); q.position.y = (10 + 0.8 * Math.sin(t * 2.5)) * k; }); return { top: 21 * k, ls: 6 }; } }
    /* ── 큰 발(쿵쿵 발): 광대 신발 */
    if (n === '큰 발') { const k = r / 9, rd = S(0xc03a4a), yl = S(0xe8c040), gr = S(0x4a8a5a), q = grp(0, 36, 0); q.rotation.y = 1.15; ball(4 * k, rd, 0, 3 * k, 2.6 * k, q, [1, 0.72, 2.1]); ball(1.7 * k, yl, 0, 5.6 * k, 10.4 * k, q); add(new T.BoxGeometry(6.6 * k, 1.1 * k, 16 * k), S(0x4a2a1a), 0, 0.6 * k, 2.6 * k, q); cyl(2.6 * k, 3.2 * k, [0, 4 * k, -3 * k], [0, 22 * k, -3 * k], gr, q); K.noSh(add(new T.TorusGeometry(3.5 * k, 0.8 * k, 8, 20), yl, 0, 7 * k, -3 * k, q)).rotation.x = Math.PI / 2; return { top: 36 + 23 * k, ls: 5 }; }
    return 0;
  });
})();
