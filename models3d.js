/* models3d.js — 이름으로 보스·기믹 물건을 실제 모습에 가깝게 (공략 3D arena3d.js · 리플레이 3D replay3d.js 공용)
 * JamMD.build(T, 이름, r, 색, [x, y]) → { g: THREE.Group, top: 머리 높이, ls: 이름표 크기, anims: [t => …], beast: {ghost} | undefined } 또는 null
 * 크기 기준 = 공략 3D(폰 키 ≈ 27). 리플레이는 g.scale 로 줄여서 씀. 앞 = +z */
(function () {
  'use strict';
  function build(T, name, r, col, p) {
    const g = new T.Group(), animators = [], track = o => o;
    const out = special(String(name || ''), r, col, p || [0, 0], g);
    if (!out) return null;
    return { g, top: out.top, ls: out.ls, anims: animators, beast: g.userData.beast };
    // 이름으로 실제 모습에 가깝게: 이프리트(뿔 달린 짐승) · 분신(반투명 불꽃) · 말뚝(용암 금이 빛나는 검은 가시) — 리플레이 3D와 같은 생김새
    function special(n, r, col, p, g) {
      const S = (c, o) => track(new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, flatShading: true }, o || {})));
      const add = (geo, m, x, y, z) => { const me = new T.Mesh(track(geo), m); me.position.set(x || 0, y || 0, z || 0); me.castShadow = true; g.add(me); return me; };
      if (/말뚝/.test(n)) {
        const big = /대형/.test(n), R = big ? r * 0.55 : r * 0.75, H = big ? r * 3.4 : r * 3.6, ph = (+p[0] || 0) * 0.13;
        const rock = S(0x241612, { roughness: 0.9 }), lava = track(new T.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false }));
        const sp = add(new T.ConeGeometry(R, H, 6, 3), rock, 0, H / 2, 0); sp.rotation.y = ph;
        const vein = add(new T.ConeGeometry(R * 1.04, H * 1.01, 6, 3), track(new T.MeshBasicMaterial({ color: 0xff7a1a, wireframe: true, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })), 0, H / 2, 0); vein.rotation.y = ph; vein.castShadow = false;
        for (let k = 0; k < 4; k++) { const sh = add(new T.ConeGeometry(R * 0.38, H * 0.42, 5), rock, Math.sin(k * 1.7 + ph) * R * 0.9, H * 0.16, Math.cos(k * 1.7 + ph) * R * 0.9); sh.rotation.set(Math.cos(k * 1.7 + ph) * 0.45, 0, -Math.sin(k * 1.7 + ph) * 0.45); }
        const glow = add(new T.CircleGeometry(R * 1.9, 32), lava, 0, 0.45, 0); glow.rotation.x = -Math.PI / 2; glow.castShadow = false;
        animators.push(t => { const q = 0.55 + 0.45 * Math.sin(t * 3 + ph * 7); vein.material.opacity = 0.45 + q * 0.5; lava.opacity = 0.3 + q * 0.35; });
        return { top: H, ls: 5 };
      }
      if (/이프리트|ifrit|분신/i.test(n)) {
        const ghost = /분신/.test(n), k = r / 14 * 1.9;
        const fur = ghost ? track(new T.MeshStandardMaterial({ color: 0xff6a2a, emissive: 0xff4a10, emissiveIntensity: 0.9, transparent: true, opacity: 0.55, roughness: 0.4, depthWrite: false })) : S(0x8e2a18, { roughness: 0.55 });
        const horn = ghost ? fur : S(0x2a201c, { roughness: 0.4 }), eye = track(new T.MeshBasicMaterial({ color: 0xffe066 }));
        const body = add(new T.SphereGeometry(6 * k, 18, 12), fur, 0, 10 * k, -1 * k); body.scale.set(1, 0.85, 1.55);
        const chest = add(new T.SphereGeometry(5 * k, 16, 12), fur, 0, 12.5 * k, 5 * k);
        const head = add(new T.SphereGeometry(3.6 * k, 16, 12), fur, 0, 16 * k, 9.5 * k); head.scale.set(1, 0.9, 1.15);
        const snout = add(new T.ConeGeometry(2 * k, 4 * k, 8).rotateX(Math.PI / 2), fur, 0, 15 * k, 13.5 * k);
        [-1, 1].forEach(sx => {
          add(new T.SphereGeometry(0.6 * k, 8, 6), eye, sx * 1.5 * k, 17 * k, 12.2 * k);
          // 뿔: 머리 옆에서 뒤로 휘어 올라감 (두 마디)
          const h1 = add(new T.CylinderGeometry(0.9 * k, 1.5 * k, 6 * k, 8), horn, sx * 3.6 * k, 20 * k, 8 * k); h1.rotation.set(-0.5, 0, -sx * 0.75);
          const h2 = add(new T.CylinderGeometry(0.5 * k, 0.9 * k, 6 * k, 8), horn, sx * 6.4 * k, 23.6 * k, 5.8 * k); h2.rotation.set(-1.0, 0, -sx * 0.3);
          const h3 = add(new T.ConeGeometry(0.5 * k, 5 * k, 8), horn, sx * 7.2 * k, 27 * k, 2.6 * k); h3.rotation.set(-1.6, 0, sx * 0.2);
          [4, -6].forEach(zz => { const lg = add(new T.CylinderGeometry(1.4 * k, 1.1 * k, 8 * k, 8), fur, sx * 3.6 * k, 4 * k, zz * k); lg.rotation.x = zz > 0 ? -0.1 : 0.1; });
        });
        // 불꽃 갈기 · 꼬리: 등 위에서 일렁임
        const fm = track(new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false })), fl = [];
        for (let i = 0; i < 7; i++) { const f = add(new T.ConeGeometry(1.5 * k, 5 * k, 7), fm, (i % 2 ? 1 : -1) * (i % 3) * 0.9 * k, 17 * k + (i < 3 ? 0 : -3 * k), (9 - i * 2.6) * k); f.castShadow = false; f.userData.y0 = f.position.y; fl.push(f); }
        const tail = add(new T.ConeGeometry(1.6 * k, 8 * k, 8), fm, 0, 12 * k, -11 * k); tail.rotation.x = -2.2; tail.castShadow = false;
        animators.push(t => { fl.forEach((f, i) => { const q = 1 + 0.25 * Math.sin(t * 9 + i * 1.3); f.scale.set(1, q, 1); f.position.y = f.userData.y0 + (q - 1) * 2.5 * k; }); fm.opacity = 0.6 + 0.2 * Math.sin(t * 13); if (ghost) fur.opacity = 0.45 + 0.15 * Math.sin(t * 5); });
        g.userData.beast = { ghost };
        return { top: 29 * k };
      }
      return special2(n, r, col, p, g, add, S);
    }
    // 신생 극 나머지: 가루다 · 타이탄 · 리바이어선 · 라무 · 시바 · 모그 + 그 기믹 물건들
    function special2(n, r, col, p, g, add, S) {
      const C = new T.Color(col), glowM = (c, op) => track(new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 0.8 : op, blending: T.AdditiveBlending, depthWrite: false })), ph = ((+p[0] || 0) + (+p[1] || 0)) * 0.05;
      const noSh = m => { m.castShadow = false; return m; }, beast = () => { g.userData.beast = { ghost: false }; };
      const ghostM = c => track(new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, transparent: true, opacity: 0.55, roughness: 0.5, depthWrite: false }));
      // ── 가루다 · 치라다 · 수파르나: 녹색 하피 (날개 퍼덕임)
      if (/가루다|garuda|치라다|수파르나|chirada|suparna/i.test(n)) {
        const main = /가루다|garuda/i.test(n), k = r / 14 * (main ? 1.9 : 1.5), body = S(C.getHex(), { roughness: 0.5 }), skin = S(0xe9d2b4, { roughness: 0.5 }), feat = S(C.clone().offsetHSL(0.03, 0, 0.12).getHex(), { side: T.DoubleSide });
        const tor = add(new T.SphereGeometry(3.4 * k, 16, 12), skin, 0, 15 * k, 0); tor.scale.set(0.9, 1.45, 0.75);
        add(new T.SphereGeometry(2.3 * k, 16, 12), skin, 0, 21.5 * k, 0.4 * k);
        add(new T.SphereGeometry(4 * k, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), body, 0, 9.5 * k, 0).scale.set(1.1, 0.8, 0.9); // 깃털 치마
        for (let i = 0; i < 5; i++) { const c = add(new T.ConeGeometry(0.8 * k, 5.5 * k, 5), feat, (i - 2) * 0.9 * k, 24 * k, -1.2 * k); c.rotation.set(-0.9, 0, (i - 2) * 0.25); } // 머리 깃
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.4 * k, 8, 6), track(new T.MeshBasicMaterial({ color: 0xff3a3a })), sx * 0.8 * k, 22 * k, 2.4 * k);
          const lg = add(new T.CylinderGeometry(0.7 * k, 0.45 * k, 8 * k, 8), body, sx * 1.6 * k, 5 * k, 0); lg.rotation.z = sx * 0.08;
          for (let t = 0; t < 3; t++) { const tl = add(new T.ConeGeometry(0.3 * k, 1.8 * k, 5), S(0x2a2420), sx * 1.6 * k + (t - 1) * 0.5 * k, 0.6 * k, 1 * k); tl.rotation.x = Math.PI / 2; }
          const wing = new T.Group(); wing.position.set(sx * 2.4 * k, 18 * k, -1 * k); g.add(wing);
          for (let f = 0; f < 5; f++) { const fe = new T.Mesh(track(new T.ConeGeometry(1.5 * k, (13 - f * 1.6) * k, 4)), f % 2 ? body : feat); fe.scale.z = 0.22; fe.rotation.z = -sx * (1.0 + f * 0.32); fe.position.set(sx * (5.2 - f * 0.5) * k * Math.sin(1 + f * 0.32), 0, -f * 0.3 * k); fe.position.y = (5.2 - f * 0.5) * k * Math.cos(1 + f * 0.32) * -1 + 3 * k; fe.castShadow = true; wing.add(fe); }
          animators.push(t => { wing.rotation.z = sx * (0.35 * Math.sin(t * 3.2 + ph) - 0.1); wing.rotation.y = -sx * 0.25; }); });
        animators.push(t => { g.children.forEach(m => { if (m.userData.hov == null) m.userData.hov = m.position.y; m.position.y = m.userData.hov + Math.sin(t * 1.6 + ph) * 0.8 * k; }); });
        beast(); return { top: 27 * k };
      }
      if (/깃털|feather/i.test(n)) { // 바닥에 꽂힌 큰 깃털 (가시돋힌 = 뾰족 · 부드러운 = 둥글)
        const spiny = /가시|날카|예리/.test(n), m = S(C.getHex(), { side: T.DoubleSide }), h = r * 3.2;
        const q = add(new T.CylinderGeometry(0.25, 0.4, h, 6), S(0xf2eee2), 0, h / 2, 0); q.rotation.z = 0.25;
        const v = add(new T.SphereGeometry(r * 0.75, 12, 8), m, Math.sin(0.25) * -h * 0.55, h * 0.6, 0); v.scale.set(0.55, h / (r * 1.6), 0.12); v.rotation.z = 0.25;
        if (spiny) for (let i = 0; i < 7; i++) { const sp = add(new T.ConeGeometry(0.5, r * 0.9, 4), S(0x3a4a3a), Math.sin(0.25) * -h * (0.25 + i * 0.09) + (i % 2 ? 1 : -1) * r * 0.5, h * (0.3 + i * 0.09), 0); sp.rotation.z = (i % 2 ? -1.2 : 1.2); }
        const gl = noSh(add(new T.CircleGeometry(r * 0.9, 24), glowM(C.getHex(), 0.35), 0, 0.4, 0)); gl.rotation.x = -Math.PI / 2;
        animators.push(t => { v.rotation.x = Math.sin(t * 2 + ph) * 0.08; }); return { top: h, ls: 4.5 };
      }
      if (/돌기둥|바위 기둥|석주/.test(n)) { const st = S(0x8a8274, { roughness: 0.95 }); let y = 0;
        [[1.0, 0.36], [0.92, 0.3], [0.85, 0.26], [0.7, 0.18]].forEach(([w, hh], i) => { const h = r * 3.4 * hh, m = add(new T.CylinderGeometry(r * w * 0.8, r * w * 0.9, h, 7), st, (i % 2 ? 0.3 : -0.3), y + h / 2, 0); m.rotation.y = i * 0.6; y += h; });
        return { top: y, ls: 4.5 }; }
      // ── 타이탄 · 화강암 간수: 바위 거인
      if (/타이탄의 심장|심장/.test(n)) { const hm = track(new T.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2010, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true }));
        const h = add(new T.OctahedronGeometry(r * 0.85, 0), hm, 0, r * 1.8, 0); h.scale.y = 1.4; const halo = noSh(add(new T.SphereGeometry(r * 1.2, 16, 12), glowM(0xff5030, 0.18), 0, r * 1.8, 0));
        for (let i = 0; i < 6; i++) add(new T.DodecahedronGeometry(r * 0.35, 0), S(0x6a5640), Math.cos(i) * r * 0.9, r * 0.25, Math.sin(i) * r * 0.9);
        animators.push(t => { const q = 1 + 0.12 * Math.sin(t * 5); h.scale.set(q, q * 1.4, q); h.rotation.y = t * 0.7; halo.scale.setScalar(q * 1.05); hm.emissiveIntensity = 0.7 + 0.4 * Math.sin(t * 5); }); return { top: r * 3.2, ls: 5 }; }
      if (/타이탄|titan|간수|gaoler/i.test(n)) {
        const main = /타이탄|titan/i.test(n), k = r / 14 * (main ? 1.9 : 1.1), st = S(C.getHex(), { roughness: 0.95 }), dk = S(C.clone().offsetHSL(0, -0.1, -0.15).getHex(), { roughness: 0.95 });
        const tor = add(new T.DodecahedronGeometry(6 * k, 0), st, 0, 15 * k, 0); tor.scale.set(1.25, 1, 0.9);
        add(new T.BoxGeometry(3 * k, 2.6 * k, 2.6 * k), dk, 0, 22 * k, 2.6 * k);
        const em = track(new T.MeshBasicMaterial({ color: 0xffa030 })); [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.4 * k, 8, 6), em, sx * 0.8 * k, 22.3 * k, 3.95 * k);
          add(new T.DodecahedronGeometry(3.6 * k, 0), dk, sx * 7.4 * k, 20 * k, 0);
          const arm = add(new T.CylinderGeometry(2.4 * k, 1.8 * k, 11 * k, 7), st, sx * 8.6 * k, 12.5 * k, 0.5 * k); arm.rotation.z = sx * 0.12;
          add(new T.DodecahedronGeometry(3 * k, 0), dk, sx * 9.4 * k, 6 * k, 1 * k);
          add(new T.BoxGeometry(3.4 * k, 7 * k, 3.4 * k), dk, sx * 3.4 * k, 3.5 * k, 0); });
        if (main) beast(); return { top: 26 * k };
      }
      if (/감옥|gaol/i.test(n)) { const rk = add(new T.DodecahedronGeometry(r * 0.95, 1), S(0x8d7a66, { roughness: 0.95 }), 0, r * 0.95, 0); rk.scale.y = 1.25;
        for (let i = 0; i < 5; i++) { const c = add(new T.BoxGeometry(0.4, r * 1.4, 0.4), track(new T.MeshBasicMaterial({ color: 0xffb060 })), Math.cos(i * 1.26) * r * 0.86, r * 1.1, Math.sin(i * 1.26) * r * 0.86); c.rotation.z = 0.3 * (i % 2 ? 1 : -1); c.castShadow = false; }
        return { top: r * 2.4, ls: 4.5 }; }
      if (/바위$|boulder/.test(n)) { const b = add(new T.IcosahedronGeometry(r * 0.95, 1), S(C.clone().lerp(new T.Color(0x6b5a48), 0.5).getHex(), { roughness: 0.95 }), 0, r * 0.95, 0); b.rotation.set(ph, ph * 2, 0); return { top: r * 2, ls: 4.5 }; }
      // ── 리바이어선: 물에서 솟은 바다뱀 목 + 머리 · 꼬리
      if (/꼬리|tail/i.test(n)) { const k = r / 14 * 1.6, m = S(C.getHex(), { roughness: 0.35, flatShading: false });
        const cv = new T.CatmullRomCurve3([new T.Vector3(-9 * k, -4 * k, 0), new T.Vector3(-4 * k, 10 * k, 0), new T.Vector3(3 * k, 14 * k, 0), new T.Vector3(8 * k, 9 * k, 0)]);
        add(new T.TubeGeometry(cv, 24, 2.2 * k, 10), m); const fin = add(new T.ConeGeometry(4 * k, 7 * k, 3), S(C.clone().offsetHSL(0, 0, 0.15).getHex(), { side: T.DoubleSide }), 10 * k, 7 * k, 0); fin.scale.z = 0.2; fin.rotation.z = -2.2;
        animators.push(t => { g.rotation.z = 0; g.children.forEach(c => { if (c.userData.y0 == null) c.userData.y0 = c.position.y; c.position.y = c.userData.y0 + Math.sin(t * 1.4 + ph) * 1.2 * k; }); }); return { top: 16 * k }; }
      if (/리바이어선|leviathan/i.test(n)) { const k = r / 14 * 1.9, m = S(C.getHex(), { roughness: 0.3, flatShading: false }), belly = S(0xcfe6e0, { roughness: 0.4 }), fm = S(C.clone().offsetHSL(0.02, 0, 0.18).getHex(), { side: T.DoubleSide });
        const cv = new T.CatmullRomCurve3([new T.Vector3(0, -6 * k, -12 * k), new T.Vector3(0, 8 * k, -9 * k), new T.Vector3(0, 19 * k, -3 * k), new T.Vector3(0, 23 * k, 3 * k)]);
        const neck = add(new T.TubeGeometry(cv, 30, 2.8 * k, 12), m);
        const head = add(new T.SphereGeometry(3.4 * k, 18, 12), m, 0, 23 * k, 4 * k); head.scale.set(0.9, 0.7, 1.5);
        const jaw = add(new T.ConeGeometry(2.2 * k, 6 * k, 10).rotateX(Math.PI / 2), belly, 0, 21.6 * k, 8.5 * k); jaw.scale.y = 0.55;
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.55 * k, 8, 6), track(new T.MeshBasicMaterial({ color: 0xfff27a })), sx * 1.9 * k, 24.2 * k, 6.4 * k);
          const f = add(new T.ConeGeometry(2.6 * k, 7 * k, 3), fm, sx * 3.2 * k, 25 * k, 1.5 * k); f.scale.z = 0.2; f.rotation.set(-0.8, 0, -sx * 0.9); });
        for (let i = 0; i < 6; i++) { const pt = cv.getPoint(0.15 + i * 0.14), f = add(new T.ConeGeometry(1.6 * k, 4.5 * k, 3), fm, pt.x, pt.y + 2.4 * k, pt.z - 0.8 * k); f.scale.z = 0.25; f.rotation.x = -0.5; }
        const foam = noSh(add(new T.RingGeometry(2.5 * k, 6 * k, 32), glowM(0xdff6ff, 0.5), 0, 0.5, -10 * k)); foam.rotation.x = -Math.PI / 2;
        animators.push(t => { const sw = Math.sin(t * 1.1 + ph); g.children.forEach(c => { if (c === foam) return; if (c.userData.x0 == null) { c.userData.x0 = c.position.x; c.userData.y0 = c.position.y; } c.position.x = c.userData.x0 + sw * 0.9 * k * (c.userData.y0 / (24 * k)); c.position.y = c.userData.y0 + Math.sin(t * 1.6 + ph) * 0.6 * k; }); foam.scale.setScalar(1 + 0.12 * Math.sin(t * 3)); });
        beast(); return { top: 28 * k }; }
      if (/사하긴|sahagin/i.test(n)) { const k = r / 8, m = S(C.getHex(), { roughness: 0.5 });
        const b = add(new T.CylinderGeometry(2 * k, 2.6 * k, 8 * k, 10), m, 0, 4.5 * k, 0); add(new T.ConeGeometry(2.1 * k, 4.5 * k, 10).rotateX(Math.PI / 2), m, 0, 9.5 * k, 1.5 * k);
        const fin = add(new T.ConeGeometry(2 * k, 5 * k, 3), S(0xe07a50, { side: T.DoubleSide }), 0, 10 * k, -1.2 * k); fin.scale.z = 0.2; fin.rotation.x = -0.4;
        [-1, 1].forEach(sx => add(new T.SphereGeometry(0.45 * k, 8, 6), track(new T.MeshBasicMaterial({ color: 0xffef6a })), sx * 1.2 * k, 10.3 * k, 3 * k));
        const sp = add(new T.CylinderGeometry(0.2 * k, 0.2 * k, 13 * k, 6), S(0x7a6a52), 3 * k, 6.5 * k, 0.5 * k); add(new T.ConeGeometry(0.6 * k, 2 * k, 4), S(0xcfd6dc), 3 * k, 14 * k, 0.5 * k); return { top: 13 * k, ls: 4.5 }; }
      if (/물기둥|spout|geyser/i.test(n)) { const wm = track(new T.MeshStandardMaterial({ color: 0x5ab8ff, emissive: 0x1a6ad0, emissiveIntensity: 0.4, transparent: true, opacity: 0.6, roughness: 0.2, depthWrite: false, side: T.DoubleSide })), h = r * 4.2;
        const c1 = noSh(add(new T.CylinderGeometry(r * 0.55, r * 0.85, h, 20, 1, true), wm, 0, h / 2, 0)), c2 = noSh(add(new T.CylinderGeometry(r * 0.3, r * 0.5, h * 1.08, 14, 1, true), glowM(0xdff4ff, 0.45), 0, h * 0.54, 0)), cap = noSh(add(new T.SphereGeometry(r * 0.75, 14, 10), wm, 0, h, 0));
        animators.push(t => { c1.rotation.y = t * 3; c2.rotation.y = -t * 5; cap.scale.set(1, 0.6 + 0.2 * Math.sin(t * 6 + ph), 1); }); return { top: h + r, ls: 4.5 }; }
      // ── 라무 · 잿빛 중재자: 흰 수염 노인 + 번개 지팡이
      if (/라무|ramuh|중재자|arbiter/i.test(n)) { const main = /라무|ramuh/i.test(n), k = r / 14 * (main ? 1.9 : 1.4), robe = main ? S(C.getHex(), { roughness: 0.75, flatShading: false }) : ghostM(0x9a98a8), wh = main ? S(0xf4f1ea, { roughness: 0.8 }) : ghostM(0xe6e4ee);
        add(new T.ConeGeometry(5.5 * k, 17 * k, 20, 1, true), robe, 0, 8.5 * k, 0).material.side = T.DoubleSide;
        add(new T.SphereGeometry(3.4 * k, 16, 10), robe, 0, 16 * k, 0).scale.set(1.2, 0.7, 1);
        add(new T.SphereGeometry(2.3 * k, 16, 12), main ? S(0xe6c6a4, { flatShading: false }) : ghostM(0xc8c4d4), 0, 19.5 * k, 0.3 * k);
        const bd = add(new T.ConeGeometry(2 * k, 8 * k, 12), wh, 0, 15 * k, 1.8 * k); bd.rotation.x = Math.PI + 0.12; // 수염
        add(new T.SphereGeometry(2.5 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), wh, 0, 20 * k, -0.2 * k); // 머리칼
        [-1, 1].forEach(sx => add(new T.BoxGeometry(1.2 * k, 0.4 * k, 0.4 * k), wh, sx * 0.9 * k, 20.6 * k, 2.2 * k));
        const sf = add(new T.CylinderGeometry(0.3 * k, 0.4 * k, 24 * k, 6), S(0x6a4a2a), 6 * k, 12 * k, 1.5 * k);
        const om = track(new T.MeshStandardMaterial({ color: 0xb8a4ff, emissive: 0x8a6cff, emissiveIntensity: 1.1, roughness: 0.2 })), orb = add(new T.SphereGeometry(1.4 * k, 14, 10), om, 6 * k, 24.6 * k, 1.5 * k), oh = noSh(add(new T.SphereGeometry(2.4 * k, 14, 10), glowM(0xb48cff, 0.25), 6 * k, 24.6 * k, 1.5 * k));
        animators.push(t => { const q = 1 + 0.18 * Math.sin(t * 7 + ph) + (Math.sin(t * 23) > 0.92 ? 0.4 : 0); oh.scale.setScalar(q); om.emissiveIntensity = 0.8 + 0.5 * q; });
        if (main) beast(); return { top: 26 * k }; }
      if (/구체|orb/i.test(n)) { const oc = /번개|thunder/.test(n) ? 0xb48cff : C.getHex(), o = add(new T.SphereGeometry(r * 0.9, 18, 12), track(new T.MeshStandardMaterial({ color: oc, emissive: oc, emissiveIntensity: 1.1, roughness: 0.2 })), 0, r * 2.4, 0), h = noSh(add(new T.SphereGeometry(r * 1.5, 16, 12), glowM(oc, 0.25), 0, r * 2.4, 0));
        const arcs = Array.from({ length: 3 }, (_, i) => { const a = noSh(add(new T.TorusGeometry(r * 1.2, 0.12, 4, 24, 4), glowM(0xf0e6ff, 0.8), 0, r * 2.4, 0)); a.rotation.set(i, i * 2, 0); return a; });
        animators.push(t => { const y = r * 2.4 + Math.sin(t * 2.4 + ph) * 0.8; o.position.y = h.position.y = y; h.scale.setScalar(1 + 0.15 * Math.sin(t * 9)); arcs.forEach((a, i) => { a.position.y = y; a.rotation.y = t * (3 + i); a.visible = Math.sin(t * 11 + i * 2) > -0.3; }); }); return { top: r * 3.8, ls: 4.5 }; }
      // ── 시바 · 얼음 병사 · 얼음 덩어리
      if (/시바|shiva/i.test(n)) { const k = r / 14 * 1.9, ice = track(new T.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x4aa8e0, emissiveIntensity: 0.25, transparent: true, opacity: 0.88, roughness: 0.15, metalness: 0.1, side: T.DoubleSide })), skin = S(0xe4f2ff, { flatShading: false }), hair = S(0x24497e, { flatShading: false });
        add(new T.ConeGeometry(5.5 * k, 15 * k, 24, 1, true), ice, 0, 7.5 * k, 0);
        add(new T.CylinderGeometry(1.4 * k, 2.2 * k, 6 * k, 14), skin, 0, 17 * k, 0); add(new T.SphereGeometry(2.6 * k, 14, 10), ice, 0, 15.3 * k, 0).scale.set(1.1, 0.5, 0.9);
        add(new T.SphereGeometry(1.9 * k, 16, 12), skin, 0, 21.6 * k, 0.2 * k);
        const hr = add(new T.ConeGeometry(2.4 * k, 12 * k, 12), hair, 0, 17 * k, -1.4 * k); hr.rotation.x = 0.12; add(new T.SphereGeometry(2.05 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), hair, 0, 21.9 * k, -0.2 * k);
        for (let i = 0; i < 5; i++) { const c = add(new T.ConeGeometry(0.35 * k, (i === 2 ? 3.2 : 2) * k, 4), ice, (i - 2) * 0.8 * k, 24 * k, 0.6 * k); c.rotation.z = -(i - 2) * 0.25; } // 얼음 관
        [-1, 1].forEach(sx => { const ar = add(new T.CylinderGeometry(0.45 * k, 0.35 * k, 6 * k, 8), skin, sx * 2.6 * k, 17 * k, 0.6 * k); ar.rotation.z = sx * 0.5; });
        const sh = Array.from({ length: 6 }, (_, i) => add(new T.OctahedronGeometry(0.9 * k, 0), ice, 0, 0, 0)); sh.forEach(m => m.scale.y = 1.8);
        animators.push(t => sh.forEach((m, i) => { const a = t * 0.8 + i * Math.PI / 3; m.position.set(Math.cos(a) * 7 * k, (12 + Math.sin(t * 2 + i) * 2) * k, Math.sin(a) * 7 * k); m.rotation.y = t * 2; }));
        beast(); return { top: 26 * k }; }
      if (/얼음 병사|병사|soldier/.test(n) && /얼음|ice/.test(n)) { const k = r / 8, ice = track(new T.MeshStandardMaterial({ color: 0xbfe8ff, emissive: 0x3a9ad8, emissiveIntensity: 0.3, roughness: 0.1, flatShading: true, transparent: true, opacity: 0.9 }));
        add(new T.OctahedronGeometry(3 * k, 0), ice, 0, 8 * k, 0).scale.set(0.8, 1.4, 0.6); add(new T.OctahedronGeometry(1.6 * k, 0), ice, 0, 14 * k, 0);
        [-1, 1].forEach(sx => { add(new T.BoxGeometry(1.2 * k, 6 * k, 1.2 * k), ice, sx * 1.4 * k, 3 * k, 0); const ar = add(new T.ConeGeometry(0.8 * k, 7 * k, 4), ice, sx * 3.4 * k, 8 * k, 0); ar.rotation.z = Math.PI + sx * 0.3; });
        add(new T.ConeGeometry(0.5 * k, 9 * k, 4), ice, 4.5 * k, 5 * k, 1 * k).rotation.x = 0.3; return { top: 16 * k, ls: 4.5 }; }
      if (/얼음|ice|고드름/i.test(n)) { const ice = track(new T.MeshStandardMaterial({ color: 0xd2f0ff, emissive: 0x3a9ad8, emissiveIntensity: 0.3, roughness: 0.08, flatShading: true, transparent: true, opacity: 0.88 }));
        for (let i = 0; i < 7; i++) { const h = r * (1.4 + ((i * 37) % 10) / 6), c = add(new T.ConeGeometry(r * 0.35, h, 5), ice, i ? Math.cos(i * 1.1) * r * 0.55 : 0, h / 2, i ? Math.sin(i * 1.1) * r * 0.55 : 0); c.rotation.set(i ? Math.sin(i * 1.1) * 0.4 : 0, 0, i ? -Math.cos(i * 1.1) * 0.4 : 0); }
        return { top: r * 3.2, ls: 4.5 }; }
      // ── 모그리 · 극왕 모그루 모그: 흰 털 · 방울 · 작은 날개 (왕은 왕관 · 망토)
      if (/모그|쿠뿌|뿌쿠|moogle/i.test(n)) { const king = /왕|king/i.test(n), k = r / 10 * (king ? 2.2 : 1.9), w = S(0xf8f4ec, { flatShading: false, roughness: 0.9 }), pc = king ? 0xff3a5a : C.getHex();
        add(new T.SphereGeometry(3 * k, 18, 14), w, 0, 3.4 * k, 0).scale.set(1, 1.05, 0.95); add(new T.SphereGeometry(2.7 * k, 18, 14), w, 0, 7.6 * k, 0.2 * k);
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.35 * k, 8, 6), track(new T.MeshBasicMaterial({ color: 0x1a1a1a })), sx * 0.9 * k, 7.9 * k, 2.6 * k); const e = add(new T.ConeGeometry(0.7 * k, 1.4 * k, 8), w, sx * 1.8 * k, 10 * k, 0); e.rotation.z = -sx * 0.4;
          const wg = add(new T.ConeGeometry(1 * k, 2.8 * k, 4), S(0x9a6cd8, { side: T.DoubleSide }), sx * 2.4 * k, 5 * k, -2.2 * k); wg.scale.z = 0.3; wg.rotation.z = -sx * 1.2; wg.userData.sx = sx; });
        add(new T.SphereGeometry(0.75 * k, 10, 8), S(0xffa0a0, { flatShading: false }), 0, 7.3 * k, 2.7 * k); // 코
        add(new T.CylinderGeometry(0.08 * k, 0.08 * k, 2.2 * k, 6), S(0x333333), 0, 11.2 * k, 0);
        const pom = add(new T.SphereGeometry(0.9 * k, 14, 10), track(new T.MeshStandardMaterial({ color: pc, emissive: pc, emissiveIntensity: 0.45, roughness: 0.4 })), 0, 12.6 * k, 0);
        if (king) { const gm = S(0xe8c04a, { metalness: 0.6, roughness: 0.3 }); add(new T.CylinderGeometry(2 * k, 2.1 * k, 1.2 * k, 16, 1, true), gm, 0, 10.2 * k, 0).material.side = T.DoubleSide; for (let i = 0; i < 6; i++) add(new T.ConeGeometry(0.4 * k, 1.2 * k, 4), gm, Math.cos(i * 1.05) * 2 * k, 11.3 * k, Math.sin(i * 1.05) * 2 * k);
          add(new T.CylinderGeometry(3.1 * k, 3.9 * k, 5.5 * k, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7), S(0xb02a3a, { side: T.DoubleSide, flatShading: false }), 0, 3.6 * k, -0.4 * k); beast(); }
        animators.push(t => { const b = Math.abs(Math.sin(t * 3 + ph)); pom.position.y = 12.6 * k + b * 0.5 * k; g.children.forEach(c => { if (c.userData.sx) c.rotation.z = -c.userData.sx * (1.1 + 0.4 * Math.sin(t * 14 + ph)); }); });
        return { top: 14 * k }; }
      return 0;
    }
  }
  window.JamMD = { build };
})();
