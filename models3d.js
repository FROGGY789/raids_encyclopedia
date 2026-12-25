/* models3d.js — 이름으로 보스·기믹 물건을 실제 모습에 가깝게 (공략 3D arena3d.js · 리플레이 3D replay3d.js 공용)
 * JamMD.build(T, 이름, r, 색, [x, y]) → { g: THREE.Group, top: 머리 높이, ls: 이름표 크기, anims: [t => …], beast: {ghost} | undefined } 또는 null
 * 크기 기준 = 공략 3D(폰 키 ≈ 27). 리플레이는 g.scale 로 줄여서 씀. 앞 = +z */
(function () {
  'use strict';
  function build(T, name, r, col, p) {
    const g = new T.Group(), animators = [], track = o => o;
    // 레이드 모형(models3d-raid.js 등)이 먼저: 이름이 겹치는 것(얼음발톱 · 번개날개 · 메라시디아의 폭풍 …)을 레이드 쪽이 정확히 잡게
    let out = 0; if (RAID.length) { const K = kit(T, g, animators, r, col, p || [0, 0], (nm, rr, cc) => special(nm, rr || r, cc == null ? col : cc, p || [0, 0], g)); for (const f of RAID) { out = f(K, String(name || '')); if (out) break; } }
    if (!out) out = special(String(name || ''), r, col, p || [0, 0], g);
    if (!out) return null;
    if (typeof out === 'number') out = { top: out }; // 숫자만 돌려주는 모델(오본느 등): 머리 높이로 받음 — 안 그러면 이름표가 안 뜸
    return Object.assign({ g, top: out.top, ls: out.ls, anims: animators, beast: g.userData.beast }, out.parts ? { parts: out.parts } : {}); // parts = 부위 이름 → 그 부위 묶음(공략 3D part · beam 이 씀)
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
      if (/이프리트|ifrit|^분신( \d+)?$/i.test(n)) { // 이름이 「분신」 · 「분신 1」 뿐일 때만 불 분신 (다른 보스의 「○○ 분신」은 제외)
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
      // ── 가루다 · 치라다 · 수파르나: 동글동글한 병아리 새 (날개 파닥 · 통통 뜀)
      if (/가루다|garuda|치라다|수파르나|chirada|suparna/i.test(n)) {
        const main = /가루다|garuda/i.test(n), k = r / 14 * (main ? 1.75 : 1.3);
        const body = S(C.getHex(), { roughness: 0.6 }), belly = S(C.clone().offsetHSL(0, -0.1, 0.22).getHex(), { roughness: 0.7 });
        const orange = S(0xf2a03a, { roughness: 0.5 }), dark = track(new T.MeshBasicMaterial({ color: 0x1c1a22 })), white = track(new T.MeshBasicMaterial({ color: 0xffffff })), pink = track(new T.MeshBasicMaterial({ color: 0xff9db0, transparent: true, opacity: 0.8 }));
        const feat = S(C.clone().offsetHSL(0.04, 0.05, 0.12).getHex(), { roughness: 0.5 });
        const bob = new T.Group(); g.add(bob);
        const put = (geo, m, x, y, z) => { const me = new T.Mesh(track(geo), m); me.position.set(x, y, z); me.castShadow = true; bob.add(me); return me; };
        put(new T.SphereGeometry(7 * k, 24, 18), body, 0, 7.6 * k, 0).scale.set(1, 0.92, 1.05);            // 몸통
        put(new T.SphereGeometry(5.2 * k, 20, 14), belly, 0, 6.6 * k, 2.6 * k).scale.set(1, 1, 0.75);        // 배
        put(new T.SphereGeometry(4.8 * k, 22, 16), body, 0, 15.6 * k, 0.8 * k);                                // 머리
        [-1, 1].forEach(sx => {
          put(new T.SphereGeometry(0.75 * k, 10, 8), dark, sx * 1.8 * k, 16.4 * k, 4.9 * k);                  // 눈
          put(new T.SphereGeometry(0.25 * k, 6, 5), white, sx * 1.6 * k, 16.75 * k, 5.55 * k);                 // 눈 반짝
          put(new T.SphereGeometry(0.75 * k, 10, 8), pink, sx * 3.1 * k, 14.9 * k, 4 * k).scale.set(1, 0.6, 0.4); // 볼
          const ft = put(new T.ConeGeometry(0.9 * k, 2.2 * k, 6), orange, sx * 2.4 * k, 0.9 * k, 2 * k); ft.rotation.x = Math.PI / 2.4; // 발
          const wing = new T.Group(); wing.position.set(sx * 6.6 * k, 9 * k, -0.4 * k); bob.add(wing);
          const wm = new T.Mesh(track(new T.SphereGeometry(3.2 * k, 14, 10)), feat); wm.scale.set(0.35, 0.85, 1); wm.position.set(sx * 0.6 * k, -1.4 * k, 0); wm.castShadow = true; wing.add(wm);
          animators.push(t => { wing.rotation.z = sx * (0.25 + 0.35 * Math.sin(t * 5 + ph)); });
        });
        const bk = put(new T.ConeGeometry(1.2 * k, 2.6 * k, 8), orange, 0, 15.4 * k, 5.9 * k); bk.rotation.x = Math.PI / 2; // 부리
        for (let i = 0; i < 3; i++) { const c = put(new T.ConeGeometry(0.9 * k, (main ? 4 : 3) * k, 6), feat, (i - 1) * 1.2 * k, 21 * k, 0.4 * k); c.rotation.z = -(i - 1) * 0.4; } // 머리 깃
        const tl = put(new T.ConeGeometry(2 * k, 4 * k, 6), feat, 0, 9 * k, -7 * k); tl.rotation.x = -Math.PI / 2.6; // 꼬리 깃
        animators.push(t => { const h = Math.abs(Math.sin(t * 2.4 + ph)); bob.position.y = h * 1.4 * k; bob.scale.set(1 + (1 - h) * 0.04, 1 - (1 - h) * 0.04, 1 + (1 - h) * 0.04); });
        beast(); return { top: 23 * k };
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
      if (/심장|심핵/.test(n)) { const hm = track(new T.MeshStandardMaterial({ color: 0xff3a2a, emissive: 0xff2010, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true }));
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
        // 바다에서 솟구치는 물기둥: 밑동은 넓게 출렁이는 물보라 고리, 위로 갈수록 가늘고 울퉁불퉁한 물줄기 여러 겹, 꼭대기는 흩어지는 물방울
        const foamM = glowM(0xf2fbff, 0.7), segs = [], N = 6;
        for (let j = 0; j < N; j++) { const f0 = j / N, f1 = (j + 1) / N, rb = r * (1.05 - f0 * 0.62), rt = r * (1.05 - f1 * 0.62), sh = h / N + 0.6; const m = noSh(add(new T.CylinderGeometry(rt, rb, sh, 18, 1, true), wm, 0, -4 + f0 * (h + 4) + sh / 2, 0)); m.userData.ph = j * 1.7; segs.push(m); }
        const core = noSh(add(new T.CylinderGeometry(r * 0.22, r * 0.55, h + 4, 12, 1, true), glowM(0xdff4ff, 0.5), 0, (h - 4) / 2, 0));
        const base = noSh(add(new T.CylinderGeometry(r * 1.9, r * 2.2, 1.6, 28, 1, true), foamM, 0, 0.4, 0)), rip = [0, 1].map(j => { const m = noSh(add(new T.RingGeometry(r * 1.6, r * 2.0, 32), glowM(0xffffff, 0.55), 0, 0.3, 0)); m.rotation.x = -Math.PI / 2; m.userData.ph = j * 0.5; return m; });
        const drops = Array.from({ length: 14 }, (_, j) => { const m = noSh(add(new T.SphereGeometry(r * (0.16 + (j % 3) * 0.06), 8, 6), glowM(0xf2fbff, 0.7), 0, h, 0)); m.userData.a = j / 14 * Math.PI * 2; m.userData.ph = (j * 0.37) % 1; return m; });
        animators.push(t => { segs.forEach((m, j) => { const q = 1 + 0.12 * Math.sin(t * 7 + m.userData.ph + ph); m.scale.set(q, 1, 2 - q); m.rotation.y = t * (j % 2 ? -2 : 2); }); core.rotation.y = -t * 5;
          base.scale.set(1 + 0.06 * Math.sin(t * 5 + ph), 1 + 0.5 * Math.abs(Math.sin(t * 4 + ph)), 1 + 0.06 * Math.cos(t * 5 + ph));
          rip.forEach(m => { const f = (t * 0.6 + m.userData.ph) % 1; m.scale.setScalar(1 + f * 1.4); m.material.opacity = 0.55 * (1 - f); });
          drops.forEach(m => { const f = (t * 0.9 + m.userData.ph) % 1, a = m.userData.a + ph, d = r * (0.6 + f * 2.2); m.position.set(Math.cos(a) * d, h + r * 0.4 + f * r * 2.2 - f * f * r * 3.6, Math.sin(a) * d); m.material.opacity = 0.75 * (1 - f); }); }); return { top: h + r, ls: 4.5 }; }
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
      return special3(n, r, col, p, g, add, S, C, glowM, ph, noSh, beast, ghostM);
    }
    // 창천 극: 비스마르크 · 라바나 · 토르당 · 세피로트 · 니드호그 · 소피아 · 주르반 + 쫄 · 물건
    function special3(n, r, col, p, g, add, S, C, glowM, ph, noSh, beast, ghostM) {
      const lit = (c, i) => track(new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i == null ? 0.8 : i, roughness: 0.3 })), dark = C.clone().offsetHSL(0, 0, -0.12).getHex(), light = C.clone().offsetHSL(0, 0, 0.14).getHex();
      const bob = (amp, sp) => animators.push(t => g.children.forEach(c => { if (c.userData.by == null) c.userData.by = c.position.y; c.position.y = c.userData.by + Math.sin(t * sp + ph) * amp; }));
      // 하늘 고래 비스마르크: 공중에 뜬 큰 몸통 · 등딱지 · 지느러미 · 꼬리
      if (/비스마르크|bismarck/i.test(n)) { const k = r / 18 * 2.2, m = S(C.getHex(), { flatShading: false, roughness: 0.5 }), bel = S(0xe8e4d8, { flatShading: false });
        const b = add(new T.SphereGeometry(8 * k, 24, 16), m, 0, 16 * k, 0); b.scale.set(0.8, 0.6, 1.6); const be = add(new T.SphereGeometry(7.6 * k, 20, 12), bel, 0, 14.4 * k, 1 * k); be.scale.set(0.72, 0.45, 1.45);
        const sh = add(new T.SphereGeometry(6 * k, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.4), S(0xc9a14a, { roughness: 0.6 }), 0, 19 * k, -2 * k); sh.scale.set(0.9, 0.7, 1.4);
        [-1, 1].forEach(sx => { const f = add(new T.ConeGeometry(4 * k, 12 * k, 3), m, sx * 8 * k, 14 * k, 3 * k); f.scale.z = 0.18; f.rotation.set(0.3, 0, -sx * 1.9); f.userData.fs = sx;
          add(new T.SphereGeometry(0.7 * k, 8, 6), track(new T.MeshBasicMaterial({ color: 0x1a1a2a })), sx * 4.4 * k, 17 * k, 9.6 * k); });
        const tail = add(new T.ConeGeometry(4.5 * k, 9 * k, 3), m, 0, 16 * k, -15 * k); tail.scale.z = 0.2; tail.rotation.set(Math.PI / 2, Math.PI / 2, 0);
        animators.push(t => g.children.forEach(c => { if (c.userData.fs) c.rotation.z = -c.userData.fs * (1.9 + 0.25 * Math.sin(t * 1.5 + ph)); })); bob(0.8 * k, 0.9);
        beast(); return { top: 24 * k }; }
      if (/등껍질|등딱지|shell/.test(n)) { const d = add(new T.SphereGeometry(r * 1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), S(C.getHex(), { roughness: 0.5 }), 0, 0.2, 0); d.scale.y = 0.7;
        for (let i = 0; i < 6; i++) add(new T.ConeGeometry(r * 0.18, r * 0.5, 5), S(dark), Math.cos(i) * r * 0.55, r * 0.6, Math.sin(i) * r * 0.55); return { top: r * 1.2, ls: 4.5 }; }
      if (/거품|bubble/.test(n)) { const b = noSh(add(new T.SphereGeometry(r * 0.9, 20, 14), track(new T.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.4, roughness: 0.05, metalness: 0.3, depthWrite: false })), 0, r * 1.6, 0)); noSh(add(new T.SphereGeometry(r * 0.2, 8, 6), glowM(0xffffff, 0.8), r * 0.35, r * 2, r * 0.5));
        animators.push(t => { b.scale.setScalar(1 + 0.06 * Math.sin(t * 4 + ph)); }); bob(0.5, 1.8); return { top: r * 2.6, ls: 4.5 }; }
      if (/진공파|회오리|폭풍|tornado|storm/.test(n)) { const pc = /신언/.test(n) ? 0xd8c8ff : 0xbfe3ff, sw = [0, 1, 2].map(i => noSh(add(new T.ConeGeometry(r * (0.9 - i * 0.2), r * 3.6, 20, 1, true).rotateX(Math.PI), /신언/.test(n) ? track(new T.MeshStandardMaterial({ color: 0x8a6ad8, emissive: 0x4a2a9a, emissiveIntensity: 0.4, transparent: true, opacity: 0.7 - i * 0.05, side: T.DoubleSide, depthWrite: false })) : glowM(pc, 0.3 - i * 0.05), 0, r * 1.8 + i * 0.4, 0)));
        animators.push(t => sw.forEach((c, i) => { c.rotation.y = t * (3 + i * 2) * (i % 2 ? -1 : 1); })); return { top: r * 3.8, ls: 4.5 }; }
      if (/분두|vanu/i.test(n)) { const k = r / 8, m = S(C.getHex(), { roughness: 0.7 }), fe = S(0xd0503a, { side: T.DoubleSide });
        add(new T.CylinderGeometry(1.8 * k, 2.6 * k, 8 * k, 10), m, 0, 4.5 * k, 0); add(new T.SphereGeometry(1.8 * k, 12, 10), m, 0, 10 * k, 0.4 * k);
        add(new T.ConeGeometry(0.8 * k, 3 * k, 6).rotateX(Math.PI / 2), S(0xe0b040), 0, 9.6 * k, 2.6 * k);
        for (let i = 0; i < 5; i++) { const f = add(new T.ConeGeometry(0.5 * k, 4 * k, 4), fe, (i - 2) * 0.6 * k, 12.5 * k, -0.4 * k); f.scale.z = 0.3; f.rotation.z = -(i - 2) * 0.3; }
        [-1, 1].forEach(sx => { const w = add(new T.ConeGeometry(1.4 * k, 6 * k, 4), m, sx * 2.6 * k, 6.5 * k, -0.6 * k); w.scale.z = 0.25; w.rotation.z = -sx * 2.6; }); return { top: 15 * k, ls: 4.5 }; }
      if (/사누와|sanuwa/i.test(n)) { const k = r / 8, m = S(C.getHex() === 0x9a6a5a ? 0x6a8a5a : C.getHex(), { roughness: 0.6 });
        const b = add(new T.SphereGeometry(2.6 * k, 14, 10), m, 0, 8 * k, 0); b.scale.set(0.9, 0.8, 1.5); add(new T.SphereGeometry(1.4 * k, 12, 8), m, 0, 9.5 * k, 3.6 * k);
        add(new T.ConeGeometry(0.6 * k, 2.4 * k, 6).rotateX(Math.PI / 2), S(0xe0b040), 0, 9.3 * k, 5.6 * k);
        const ws = [-1, 1].map(sx => { const w = add(new T.ConeGeometry(2.2 * k, 9 * k, 3), m, sx * 4.4 * k, 8.6 * k, 0); w.scale.z = 0.15; w.rotation.z = -sx * 1.6; w.userData.sx = sx; return w; });
        animators.push(t => ws.forEach(w => { w.rotation.z = -w.userData.sx * (1.6 + 0.5 * Math.sin(t * 7 + ph)); })); bob(0.6 * k, 2.4); return { top: 12 * k, ls: 4.5 }; }
      if (/쇠뇌|ballista/i.test(n)) { const wd = S(0x7a5a3a, { roughness: 0.9 }), mt = S(0x8a8a96, { metalness: 0.5, roughness: 0.4 });
        add(new T.BoxGeometry(r * 1.4, r * 0.5, r * 2), wd, 0, r * 0.4, 0); const arm = add(new T.TorusGeometry(r * 1.3, r * 0.08, 6, 20, Math.PI), wd, 0, r * 1.1, r * 0.2); arm.rotation.x = -Math.PI / 2 + 0.2;
        const bolt = add(new T.CylinderGeometry(r * 0.08, r * 0.08, r * 3, 6), mt, 0, r * 1.05, r * 0.4); bolt.rotation.x = Math.PI / 2 - 0.2; add(new T.ConeGeometry(r * 0.2, r * 0.6, 6), mt, 0, r * 1.45, r * 1.95).rotation.x = Math.PI / 2 - 0.2;
        return { top: r * 2, ls: 4.5 }; }
      // 라바나: 칼 든 사마귀 무사 (날개)
      if (/라바나|ravana/i.test(n)) { const k = r / 13 * 1.9, m = S(C.getHex(), { roughness: 0.45 }), ch = S(0x2e4a2a, { roughness: 0.4 }), bl = S(0xd8dce6, { metalness: 0.7, roughness: 0.2 });
        const ab = add(new T.SphereGeometry(4 * k, 14, 10), ch, 0, 9 * k, -4 * k); ab.scale.set(0.8, 0.8, 1.6);
        add(new T.CylinderGeometry(2 * k, 2.8 * k, 9 * k, 10), m, 0, 15 * k, 0).rotation.x = 0.15;
        const hd = add(new T.ConeGeometry(2.4 * k, 4 * k, 3), m, 0, 21.5 * k, 1.2 * k); hd.rotation.x = Math.PI;
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(1 * k, 10, 8), track(new T.MeshBasicMaterial({ color: 0xffd24a })), sx * 1.4 * k, 22.4 * k, 1.6 * k);
          const an = add(new T.CylinderGeometry(0.1 * k, 0.15 * k, 6 * k, 5), m, sx * 1.2 * k, 25.5 * k, 0); an.rotation.z = -sx * 0.4;
          for (let j = 0; j < 2; j++) { const arm = add(new T.CylinderGeometry(0.6 * k, 0.8 * k, 7 * k, 7), m, sx * (3.4 + j * 0.6) * k, (17 - j * 3) * k, 2 * k); arm.rotation.set(-0.9, 0, -sx * (0.7 + j * 0.3));
            const sw = add(new T.BoxGeometry(0.3 * k, 12 * k, 1.2 * k), bl, sx * (6.5 + j * 1.4) * k, (19 - j * 4) * k, 6 * k); sw.rotation.set(-1.1 + j * 0.3, 0, -sx * (0.3 + j * 0.4)); }
          const lg = add(new T.CylinderGeometry(0.7 * k, 0.5 * k, 9 * k, 6), m, sx * 2.6 * k, 4.5 * k, -2 * k); lg.rotation.z = sx * 0.2;
          const wg = add(new T.SphereGeometry(5 * k, 12, 8), track(new T.MeshStandardMaterial({ color: 0x9ad0a0, transparent: true, opacity: 0.45, side: T.DoubleSide, depthWrite: false })), sx * 5 * k, 17 * k, -4 * k); wg.scale.set(0.75, 1.25, 0.08); wg.rotation.set(0.3, -sx * 0.5, -sx * 0.4); wg.castShadow = false; wg.userData.ws = sx; });
        animators.push(t => g.children.forEach(c => { if (c.userData.ws) c.rotation.y = -c.userData.ws * (0.5 + 0.15 * Math.sin(t * 9 + ph)); }));
        beast(); return { top: 27 * k }; }
      if (/나비|butterfly/.test(n)) { const wm = glowM(C.getHex() === 0x9a6a5a ? 0xc0d8f0 : C.getHex(), 0.75), ws = [];
        add(new T.CylinderGeometry(0.25, 0.25, r * 1.1, 6), S(0x3a3a5a), 0, r * 2, 0).rotation.x = Math.PI / 2;
        [-1, 1].forEach(sx => { const w = noSh(add(new T.CircleGeometry(r * 0.8, 16), wm, sx * r * 0.7, r * 2, 0)); w.material.side = T.DoubleSide; w.rotation.x = -Math.PI / 2; w.userData.sx = sx; ws.push(w); });
        animators.push(t => ws.forEach(w => { w.rotation.y = w.userData.sx * 0.9 * Math.sin(t * 10 + ph); w.position.x = w.userData.sx * r * 0.7 * Math.cos(0.9 * Math.sin(t * 10 + ph)); })); bob(0.8, 2); return { top: r * 2.8, ls: 4.5 }; }
      // 토르당 · 성기사: 갑옷 기사 (투구 깃 · 망토 · 창/검)
      if (/토르당|thordan|성기사|기사$|knight/i.test(n)) { const main = /토르당|thordan/i.test(n), k = r / 14 * (main ? 1.9 : 1.3), ar = S(main ? 0xc8ccd8 : C.getHex(), { metalness: 0.6, roughness: 0.3 }), tr = S(main ? 0x3a5aa8 : dark, { flatShading: false, side: T.DoubleSide }), gd = S(0xe0b84a, { metalness: 0.7, roughness: 0.3 });
        add(new T.CylinderGeometry(3.2 * k, 2.4 * k, 8 * k, 10), ar, 0, 14 * k, 0); add(new T.CylinderGeometry(2.4 * k, 3.4 * k, 6 * k, 10), tr, 0, 8 * k, 0);
        add(new T.SphereGeometry(2 * k, 14, 10), ar, 0, 20 * k, 0.2 * k); add(new T.BoxGeometry(2.6 * k, 0.4 * k, 0.3 * k), track(new T.MeshBasicMaterial({ color: main ? 0x7ad0ff : 0x222222 })), 0, 20 * k, 2 * k);
        const cr = add(new T.BoxGeometry(0.5 * k, 3 * k, 4 * k), gd, 0, 22.6 * k, -0.4 * k); cr.rotation.x = 0.3;
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(1.6 * k, 10, 8), ar, sx * 3.6 * k, 17.5 * k, 0); add(new T.BoxGeometry(1.4 * k, 7 * k, 1.4 * k), ar, sx * 1.5 * k, 3 * k, 0); });
        const cape = add(new T.PlaneGeometry(7 * k, 14 * k), tr, 0, 11 * k, -2.6 * k); cape.rotation.x = 0.12;
        const sp = add(new T.CylinderGeometry(0.3 * k, 0.3 * k, 26 * k, 6), gd, 4.6 * k, 13 * k, 1.2 * k); add(new T.ConeGeometry(0.9 * k, 4 * k, 4), ar, 4.6 * k, 27.5 * k, 1.2 * k);
        add(new T.BoxGeometry(0.6 * k, 6 * k, 4 * k), ar, -4.6 * k, 13 * k, 1.4 * k); // 방패
        animators.push(t => { cape.rotation.x = 0.12 + 0.06 * Math.sin(t * 2 + ph); });
        if (main) beast(); return { top: 26 * k }; }
      if (/성검|아스칼론|sword/i.test(n)) { const bl = S(0xe8ecf6, { metalness: 0.8, roughness: 0.15 }), h = r * 5;
        add(new T.BoxGeometry(r * 0.5, h, r * 0.12), bl, 0, h / 2, 0); add(new T.BoxGeometry(r * 1.8, r * 0.3, r * 0.3), S(0xe0b84a, { metalness: 0.7 }), 0, h, 0); add(new T.CylinderGeometry(r * 0.14, r * 0.14, r * 1.2, 6), S(0x5a3a2a), 0, h + r * 0.7, 0);
        const gl = noSh(add(new T.CylinderGeometry(r * 0.6, r * 0.6, h * 1.1, 12, 1, true), glowM(0xbfe0ff, 0.18), 0, h / 2, 0)); animators.push(t => { gl.material.opacity = 0.12 + 0.1 * Math.sin(t * 3); }); return { top: h + r * 1.4, ls: 4.5 }; }
      if (/용의 눈|눈$|eye/i.test(n)) { const e = add(new T.SphereGeometry(r * 0.9, 20, 14), lit(0xc02020, 0.6), 0, r * 2.2, 0), pu = add(new T.SphereGeometry(r * 0.32, 12, 8), track(new T.MeshBasicMaterial({ color: 0x120404 })), 0, r * 2.2, r * 0.66); pu.scale.set(0.45, 1.3, 0.5);
        const h = noSh(add(new T.SphereGeometry(r * 1.3, 16, 12), glowM(0xff3030, 0.2), 0, r * 2.2, 0)); animators.push(t => { h.scale.setScalar(1 + 0.1 * Math.sin(t * 4)); }); bob(0.5, 1.2); return { top: r * 3.4, ls: 4.5 }; }
      if (/문양|sigil/.test(n)) { const d = noSh(add(new T.RingGeometry(r * 0.75, r, 48), glowM(C.getHex(), 0.7), 0, 0.5, 0)); d.rotation.x = -Math.PI / 2;
        const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, rr = i % 2 ? r * 0.3 : r * 0.72; st[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rr, Math.cos(a) * rr); }
        const s2 = noSh(add(new T.ShapeGeometry(st), glowM(C.getHex(), 0.45), 0, 0.55, 0)); s2.rotation.x = -Math.PI / 2; animators.push(t => { s2.rotation.z = t * 0.4; d.material.opacity = 0.5 + 0.25 * Math.sin(t * 3); }); return { top: 6, ls: 4.5 }; }
      // 세피로트: 뿌리 내린 나무 마신 (빛나는 얼굴 · 가지)
      if (/세피로트|sephirot/i.test(n)) { const k = Math.min(r, 14) / 14 * 1.5, bk = S(0x4a3a4e, { roughness: 0.9 }), lf = S(C.getHex(), { roughness: 0.6 });
        add(new T.CylinderGeometry(3 * k, 5 * k, 18 * k, 9), bk, 0, 9 * k, 0);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, rt = add(new T.ConeGeometry(1.2 * k, 7 * k, 5), bk, Math.cos(a) * 5 * k, 1.4 * k, Math.sin(a) * 5 * k); rt.rotation.set(Math.sin(a) * 1.3, 0, -Math.cos(a) * 1.3); }
        for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3, br = add(new T.CylinderGeometry(0.5 * k, 1.2 * k, 10 * k, 6), bk, Math.cos(a) * 4 * k, 21 * k, Math.sin(a) * 4 * k); br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
          add(new T.IcosahedronGeometry(2.4 * k, 0), lf, Math.cos(a) * 7.5 * k, 24.5 * k, Math.sin(a) * 7.5 * k); }
        const face = lit(0xd090ff, 1); [-1, 1].forEach(sx => add(new T.SphereGeometry(0.7 * k, 10, 8), face, sx * 1.4 * k, 15 * k, 3.2 * k)); add(new T.BoxGeometry(2.6 * k, 0.5 * k, 0.5 * k), face, 0, 12.6 * k, 3.3 * k);
        const crown = noSh(add(new T.TorusGeometry(3 * k, 0.3 * k, 6, 24), glowM(0xd8a8ff, 0.6), 0, 27 * k, 0)); crown.rotation.x = Math.PI / 2; animators.push(t => { crown.rotation.z = t; face.emissiveIntensity = 0.7 + 0.4 * Math.sin(t * 3); });
        beast(); return { top: 29 * k }; }
      if (/호크마|비나|chokhmah|binah/i.test(n)) { const o = add(new T.IcosahedronGeometry(r * 0.8, 1), lit(C.getHex(), 0.7), 0, r * 2, 0), h = noSh(add(new T.SphereGeometry(r * 1.3, 16, 12), glowM(C.getHex(), 0.2), 0, r * 2, 0));
        animators.push(t => { o.rotation.y = t; o.rotation.x = t * 0.6; h.scale.setScalar(1 + 0.1 * Math.sin(t * 3)); }); bob(0.6, 1.4); return { top: r * 3.3, ls: 4.5 }; }
      // 니드호그 · 그림자 용 · 사룡의 이빨/발톱: 날개 큰 흑룡
      if (/니드호그|nidhogg|드래곤|브로비냐크|팔라크|사룡|dragon/i.test(n)) { const main = /니드호그|nidhogg/i.test(n), shadow = /그림자/.test(n), k = r / 14 * (main ? 2 : 1.3);
        const m = shadow ? ghostM(C.getHex()) : S(main ? 0x2c2a3e : C.getHex(), { roughness: 0.45 }), wm = shadow ? ghostM(dark) : track(new T.MeshStandardMaterial({ color: main ? 0x4a2030 : dark, side: T.DoubleSide, roughness: 0.6 })), ey = track(new T.MeshBasicMaterial({ color: main ? 0xff2a2a : 0xffd04a }));
        const b = add(new T.SphereGeometry(5 * k, 16, 12), m, 0, 11 * k, -1 * k); b.scale.set(0.9, 0.85, 1.5);
        const nk = add(new T.CylinderGeometry(1.8 * k, 3 * k, 9 * k, 10), m, 0, 16 * k, 5 * k); nk.rotation.x = 0.7;
        const hd = add(new T.ConeGeometry(2.2 * k, 7 * k, 8).rotateX(Math.PI / 2), m, 0, 19.5 * k, 10.5 * k); hd.scale.y = 0.7;
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.5 * k, 8, 6), ey, sx * 1.2 * k, 20.6 * k, 9.6 * k);
          const hn = add(new T.ConeGeometry(0.5 * k, 4.5 * k, 6), S(0xd8d0c0), sx * 1.4 * k, 22 * k, 7.4 * k); hn.rotation.set(-1.1, 0, -sx * 0.3);
          [3, -5].forEach(zz => add(new T.CylinderGeometry(1.2 * k, 0.9 * k, 7 * k, 7), m, sx * 3.6 * k, 3.5 * k, zz * k));
          const wing = new T.Group(); wing.position.set(sx * 3.5 * k, 15 * k, -1 * k); g.add(wing);
          const wgeo = new T.BufferGeometry(), pts = [0, 0, 0, sx * 18 * k, 6 * k, -2 * k, sx * 15 * k, -6 * k, -6 * k, sx * 6 * k, -5 * k, -7 * k]; wgeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); wgeo.setIndex([0, 1, 2, 0, 2, 3]); wgeo.computeVertexNormals();
          const wmesh = new T.Mesh(track(wgeo), wm); wmesh.castShadow = true; wing.add(wmesh); const bone = new T.Mesh(track(new T.CylinderGeometry(0.4 * k, 0.6 * k, 19 * k, 6)), m); bone.position.set(sx * 9 * k, 3 * k, -1 * k); bone.rotation.z = -sx * 1.25; wing.add(bone);
          animators.push(t => { wing.rotation.z = sx * 0.3 * Math.sin(t * 2 + ph); }); });
        const tail = add(new T.ConeGeometry(2 * k, 14 * k, 8), m, 0, 8 * k, -13 * k); tail.rotation.x = -1.8;
        if (!shadow) beast(); else bob(0.8 * k, 1.5); return { top: 25 * k }; }
      // 소피아 · 아이온 소피아 · 바르벨로: 후광 두른 여신상
      if (/소피아|sophia|바르벨로|barbelo/i.test(n)) { const main = /^소피아|여신 소피아/i.test(n), k = r / 14 * (main ? 1.9 : 1.35), gm = main ? S(C.getHex(), { metalness: 0.5, roughness: 0.35, flatShading: false }) : ghostM(C.getHex()), sk = main ? S(0xf2e6d0, { flatShading: false }) : ghostM(0xf0e8ff);
        add(new T.ConeGeometry(5 * k, 16 * k, 24, 1, true), gm, 0, 8 * k, 0).material.side = T.DoubleSide; add(new T.CylinderGeometry(1.6 * k, 2.4 * k, 6 * k, 14), gm, 0, 17.5 * k, 0); add(new T.SphereGeometry(1.9 * k, 16, 12), sk, 0, 22 * k, 0);
        [-1, 1].forEach(sx => { const a = add(new T.CylinderGeometry(0.4 * k, 0.5 * k, 7 * k, 8), sk, sx * 3 * k, 18 * k, 1 * k); a.rotation.set(-0.5, 0, sx * 1.0); });
        const halo = noSh(add(new T.TorusGeometry(4 * k, 0.35 * k, 8, 40), glowM(0xffe08a, 0.8), 0, 22 * k, -1.6 * k)); const hl2 = noSh(add(new T.RingGeometry(2.4 * k, 3.8 * k, 40), glowM(0xfff4c8, 0.25), 0, 22 * k, -1.7 * k));
        animators.push(t => { hl2.rotation.z = t * 0.5; halo.material.opacity = 0.6 + 0.25 * Math.sin(t * 2 + ph); });
        if (main) beast(); else bob(0.6 * k, 1.3); return { top: 27 * k }; }
      if (/저울|scale/i.test(n)) { const gd = S(0xc8a860, { metalness: 0.6, roughness: 0.3 }), h = r * 4;
        add(new T.CylinderGeometry(r * 0.15, r * 0.2, h, 8), gd, 0, h / 2, 0); add(new T.ConeGeometry(r * 0.6, r * 0.6, 8), gd, 0, r * 0.3, 0); const bm = add(new T.BoxGeometry(r * 3.6, r * 0.18, r * 0.18), gd, 0, h, 0);
        const pans = [-1, 1].map(sx => { const pn = add(new T.CylinderGeometry(r * 0.7, r * 0.5, r * 0.2, 16), gd, sx * r * 1.7, h - r * 1.4, 0); return pn; });
        animators.push(t => { const a = 0.12 * Math.sin(t * 0.9 + ph); bm.rotation.z = a; pans.forEach((pn, i) => { pn.position.y = h - r * 1.4 + (i ? 1 : -1) * Math.sin(a) * r * 1.7; }); }); return { top: h + r * 0.4, ls: 4.5 }; }
      if (/신도|demiurge/i.test(n)) { const k = r / 9 * 1.3, rb = S(C.getHex(), { flatShading: false, roughness: 0.8 });
        add(new T.ConeGeometry(3.4 * k, 12 * k, 16, 1, true), rb, 0, 6 * k, 0).material.side = T.DoubleSide; const hood = add(new T.SphereGeometry(2 * k, 14, 10), rb, 0, 13 * k, 0); hood.scale.set(1, 1.2, 1);
        add(new T.PlaneGeometry(1.8 * k, 2.2 * k), lit(0xf0e0b0, 0.6), 0, 13 * k, 1.9 * k); return { top: 16 * k, ls: 4.5 }; }
      // 주르반: 네 팔 · 뿔 달린 귀신 (불꽃)
      if (/주르반|zurvan/i.test(n)) { const k = r / 14 * 1.9, m = S(C.getHex(), { roughness: 0.5 }), hm = S(0x2a2020), fm = glowM(0xff8a30, 0.7);
        add(new T.CylinderGeometry(4.2 * k, 2.6 * k, 10 * k, 10), m, 0, 14 * k, 0); add(new T.CylinderGeometry(2.6 * k, 3.4 * k, 7 * k, 10), S(dark), 0, 6 * k, 0); add(new T.SphereGeometry(2.3 * k, 14, 10), m, 0, 21.5 * k, 0.4 * k);
        [-1, 1].forEach(sx => { const h1 = add(new T.ConeGeometry(0.8 * k, 6 * k, 8), hm, sx * 2 * k, 24.6 * k, 0); h1.rotation.z = -sx * 0.5; add(new T.SphereGeometry(0.45 * k, 8, 6), track(new T.MeshBasicMaterial({ color: 0xffd040 })), sx * 0.9 * k, 22 * k, 2.4 * k);
          [0, 1].forEach(j => { const arm = add(new T.CylinderGeometry(0.9 * k, 0.7 * k, 8 * k, 8), m, sx * (5.4 + j * 0.8) * k, (17 - j * 4.5) * k, 1 * k); arm.rotation.z = -sx * (0.9 + j * 0.5); arm.rotation.x = -0.3;
            const bl = add(new T.BoxGeometry(0.3 * k, 9 * k, 1 * k), S(j ? 0x7ad0ff : 0xff6a3a, { metalness: 0.5, roughness: 0.2, emissive: j ? 0x2a6aa0 : 0xa02a10, emissiveIntensity: 0.6 }), sx * (8.6 + j) * k, (20 - j * 6) * k, 2.6 * k); bl.rotation.z = -sx * (0.2 + j * 0.9); });
          [-1, 1].forEach(zz => add(new T.BoxGeometry(1.6 * k, 6 * k, 1.6 * k), S(dark), sx * 1.6 * k, 3 * k, zz * 0.4 * k)); });
        const fl = [0, 1, 2, 3, 4].map(i => noSh(add(new T.ConeGeometry(1 * k, 5 * k, 7), fm, (i - 2) * 1.1 * k, 25 * k, -1.6 * k)));
        animators.push(t => fl.forEach((f, i) => { f.scale.y = 1 + 0.3 * Math.sin(t * 10 + i); }));
        beast(); return { top: 28 * k }; }
      return special4(n, r, col, p, g, add, S, C, glowM, ph, noSh, beast, ghostM, lit, dark, light, bob);
    }
    // 홍련 극: 스사노오 · 락슈미 · 신룡 · 백호 · 리오레우스 · 츠쿠요미 · 주작 · 청룡 + 쫄 · 물건
    function special4(n, r, col, p, g, add, S, C, glowM, ph, noSh, beast, ghostM, lit, dark, light, bob) {
      const eyeM = c => track(new T.MeshBasicMaterial({ color: c }));
      // 동양 용(신룡 · 청룡): 구불구불 긴 몸 · 뿔 · 수염 · 갈기
      if (/신룡|청룡|shinryu|seiryu/i.test(n)) { const k = Math.min(r, 16) / 14 * 1.7, m = S(C.getHex(), { flatShading: false, roughness: 0.35 }), bel = S(/청룡/.test(n) ? 0xd8ecf0 : 0xe8dcc0, { flatShading: false }), mn = S(/청룡/.test(n) ? 0xe8f4ff : 0xf0e0b0);
        const pts = []; for (let i = 0; i <= 8; i++) pts.push(new T.Vector3(Math.sin(i * 0.9) * 6 * k, (4 + i * 2.3 + Math.sin(i * 1.3) * 2) * k, (-20 + i * 2.6) * k));
        const cv = new T.CatmullRomCurve3(pts), body = add(new T.TubeGeometry(cv, 60, 2.4 * k, 12), m);
        for (let i = 1; i < 12; i++) { const q = cv.getPoint(i / 12), f = add(new T.ConeGeometry(0.9 * k, 3 * k, 4), mn, q.x, q.y + 2.4 * k, q.z); f.rotation.x = -0.5; }
        const e = cv.getPoint(1), hd = add(new T.SphereGeometry(3 * k, 16, 12), m, e.x, e.y, e.z + 2 * k); hd.scale.set(0.9, 0.75, 1.4);
        add(new T.ConeGeometry(2 * k, 5 * k, 10).rotateX(Math.PI / 2), bel, e.x, e.y - 0.6 * k, e.z + 6 * k).scale.y = 0.6;
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.6 * k, 8, 6), eyeM(0xffe040), e.x + sx * 1.6 * k, e.y + 1 * k, e.z + 4 * k);
          const h = add(new T.ConeGeometry(0.5 * k, 7 * k, 6), S(0xf0e6d0), e.x + sx * 1.6 * k, e.y + 4 * k, e.z - 0.5 * k); h.rotation.set(-1.0, 0, -sx * 0.4);
          const w = add(new T.CylinderGeometry(0.12 * k, 0.05 * k, 9 * k, 4), mn, e.x + sx * 3.4 * k, e.y - 1 * k, e.z + 5 * k); w.rotation.set(0.4, 0, -sx * 1.2); w.userData.ws = sx; });
        animators.push(t => g.children.forEach(c => { if (c.userData.wx == null) { c.userData.wx = c.position.x; c.userData.wy = c.position.y; } c.position.y = c.userData.wy + Math.sin(t * 1.3 + ph + c.userData.wx * 0.05) * 0.8 * k; if (c.userData.ws) c.rotation.z = -c.userData.ws * (1.2 + 0.2 * Math.sin(t * 3)); }));
        beast(); return { top: 28 * k }; }
      if (/날개|wing/.test(n)) { const k = r / 9, wm = track(new T.MeshStandardMaterial({ color: C.getHex(), side: T.DoubleSide, roughness: 0.5 })), sx = /왼|left/.test(n) ? -1 : 1, wing = new T.Group(); wing.position.y = 6 * k; g.add(wing);
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, sx * 14 * k, 8 * k, 0, sx * 12 * k, -4 * k, -2 * k, sx * 4 * k, -6 * k, -1 * k], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
        const wmesh = new T.Mesh(track(geo), wm); wmesh.castShadow = true; wing.add(wmesh); const bn = new T.Mesh(track(new T.CylinderGeometry(0.4 * k, 0.8 * k, 16 * k, 6)), S(dark)); bn.position.set(sx * 7 * k, 4 * k, 0); bn.rotation.z = -sx * 1.05; wing.add(bn);
        animators.push(t => { wing.rotation.z = sx * 0.25 * Math.sin(t * 1.8 + ph); }); return { top: 16 * k, ls: 4.5 }; }
      if (/분출구|vent/.test(n)) { const ring = add(new T.TorusGeometry(r * 0.8, r * 0.22, 8, 24), S(0x4a4a52), 0, r * 0.15, 0); ring.rotation.x = Math.PI / 2;
        const st = [0, 1, 2].map(i => noSh(add(new T.SphereGeometry(r * 0.5, 10, 8), glowM(C.getHex(), 0.3), 0, r, 0))); animators.push(t => st.forEach((m, i) => { const q = (t * 0.8 + i / 3) % 1; m.position.y = r * 0.3 + q * r * 4; m.scale.setScalar(0.6 + q * 1.4); m.material.opacity = 0.35 * (1 - q); })); return { top: r * 2.5, ls: 4.5 }; }
      // 스사노오: 투구(뿔 장식) · 큰 갑옷 · 붉은 얼굴 · 큰 칼
      if (/스사노오|susano/i.test(n)) { const k = r / 13 * 1.9, ar = S(C.getHex(), { metalness: 0.4, roughness: 0.4 }), dk = S(0x2a2a3a, { metalness: 0.4 }), gd = S(0xe0b84a, { metalness: 0.7, roughness: 0.3 }), fc = S(0xc0483a, { flatShading: false });
        add(new T.CylinderGeometry(4.6 * k, 3.2 * k, 10 * k, 10), ar, 0, 14 * k, 0); add(new T.CylinderGeometry(3.4 * k, 4.8 * k, 7 * k, 12), dk, 0, 6 * k, 0); add(new T.SphereGeometry(2.4 * k, 14, 10), fc, 0, 21 * k, 0.4 * k);
        add(new T.SphereGeometry(2.8 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), dk, 0, 21.6 * k, 0); add(new T.ConeGeometry(1.6 * k, 4 * k, 10), track(new T.MeshStandardMaterial({ color: 0xf2f2f2 })), 0, 18 * k, 2 * k).rotation.x = Math.PI + 0.3;
        [-1, 1].forEach(sx => { const h = add(new T.BoxGeometry(0.4 * k, 6 * k, 1 * k), gd, sx * 2 * k, 25 * k, 1 * k); h.rotation.z = -sx * 0.5; add(new T.SphereGeometry(0.4 * k, 8, 6), eyeM(0xffe060), sx * 0.9 * k, 21.6 * k, 2.6 * k);
          add(new T.BoxGeometry(4 * k, 1.2 * k, 4 * k), ar, sx * 5.4 * k, 18.5 * k, 0).rotation.z = sx * 0.35; add(new T.CylinderGeometry(1 * k, 0.8 * k, 8 * k, 8), ar, sx * 5.4 * k, 13 * k, 0.6 * k); add(new T.BoxGeometry(2 * k, 6 * k, 2 * k), dk, sx * 2 * k, 2 * k, 0); });
        const bl = add(new T.BoxGeometry(0.5 * k, 22 * k, 1.6 * k), S(0xdfe6f0, { metalness: 0.8, roughness: 0.15 }), 6 * k, 18 * k, 4 * k); bl.rotation.set(-0.5, 0, -0.2);
        beast(); return { top: 27 * k }; }
      if (/아메노무라쿠모|murakumo/i.test(n)) { const h = r * 4.2; add(new T.BoxGeometry(r * 0.4, h, r * 0.14), S(0xdfe6f0, { metalness: 0.8, roughness: 0.15 }), 0, h / 2, 0); add(new T.CylinderGeometry(r * 0.5, r * 0.5, r * 0.15, 12), S(0xe0b84a, { metalness: 0.7 }), 0, h, 0);
        const zap = noSh(add(new T.CylinderGeometry(r * 0.5, r * 0.5, h, 10, 1, true), glowM(0xbfa8ff, 0.2), 0, h / 2, 0)); animators.push(t => { zap.material.opacity = Math.sin(t * 17) > 0.7 ? 0.45 : 0.12; }); return { top: h + r, ls: 4.5 }; }
      if (/구름|cloud/.test(n)) { const cm = S(0x5a6070, { flatShading: false, roughness: 1 }); for (let i = 0; i < 6; i++) add(new T.SphereGeometry(r * (0.5 + (i % 3) * 0.15), 12, 8), cm, Math.cos(i) * r * 0.7, r * 2.6 + (i % 2) * r * 0.3, Math.sin(i) * r * 0.5);
        const bolt = noSh(add(new T.CylinderGeometry(r * 0.08, r * 0.08, r * 2.6, 4), glowM(0xd8c8ff, 1), 0, r * 1.3, 0)); animators.push(t => { bolt.visible = Math.sin(t * 9 + ph) > 0.85; bolt.rotation.z = Math.sin(t * 30) * 0.2; }); bob(0.4, 1); return { top: r * 3.4, ls: 4.5 }; }
      // 락슈미: 네 팔 여신 · 연꽃 받침 · 후광
      if (/락슈미|lakshmi/i.test(n)) { const k = r / 12 * 1.9, sk = S(0x9ac0e8, { flatShading: false }), cl = S(C.getHex(), { flatShading: false, roughness: 0.5 }), gd = S(0xe0b84a, { metalness: 0.7, roughness: 0.3 }), pk = S(0xf0a0c0, { side: T.DoubleSide });
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, pt = add(new T.SphereGeometry(2 * k, 10, 6), pk, Math.cos(a) * 4 * k, 1.6 * k, Math.sin(a) * 4 * k); pt.scale.set(0.5, 0.35, 1.2); pt.rotation.y = -a; }
        add(new T.ConeGeometry(4.4 * k, 12 * k, 20, 1, true), cl, 0, 9 * k, 0).material.side = T.DoubleSide; add(new T.CylinderGeometry(1.6 * k, 2.4 * k, 6 * k, 14), sk, 0, 17.5 * k, 0); add(new T.SphereGeometry(1.9 * k, 16, 12), sk, 0, 22 * k, 0);
        add(new T.ConeGeometry(1.4 * k, 3 * k, 8), gd, 0, 24.8 * k, 0);
        [-1, 1].forEach(sx => [0, 1].forEach(j => { const a = add(new T.CylinderGeometry(0.35 * k, 0.45 * k, 6 * k, 8), sk, sx * (3 + j * 0.6) * k, (18.5 - j * 2.5) * k, (0.5 + j) * k); a.rotation.set(-0.3 - j * 0.4, 0, sx * (0.9 + j * 0.6)); }));
        const halo = noSh(add(new T.TorusGeometry(4.2 * k, 0.3 * k, 8, 40), glowM(0xffc8e0, 0.7), 0, 21 * k, -1.8 * k)); animators.push(t => { halo.rotation.z = t * 0.6; halo.material.opacity = 0.5 + 0.25 * Math.sin(t * 2); });
        beast(); return { top: 27 * k }; }
      // 백호 · 하얀 제왕 · 가루라 · 커얼: 네발 짐승 (호랑이는 줄무늬)
      if (/백호|하얀 제왕|byakko|hakutei|가루라|커얼|garula|호랑이/i.test(n)) { const tiger = /백호|하얀|byakko|hakutei|호랑이/i.test(n), main = /백호|byakko|가루라/.test(n) || /하얀 제왕/.test(n), k = r / 13 * (main ? 1.8 : 1.2), m = S(tiger ? 0xf2f0ea : C.getHex(), { flatShading: false, roughness: 0.6 }), st = S(0x2a2a3a);
        const b = add(new T.SphereGeometry(5 * k, 18, 12), m, 0, 10 * k, 0); b.scale.set(0.85, 0.75, 1.6);
        const hd = add(new T.SphereGeometry(3.2 * k, 16, 12), m, 0, 13 * k, 8.4 * k); hd.scale.set(1, 0.9, 1.05); add(new T.SphereGeometry(1.6 * k, 12, 8), m, 0, 11.8 * k, 11 * k).scale.set(1.1, 0.8, 0.9);
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.5 * k, 8, 6), eyeM(tiger ? 0x5ac8ff : 0xffc040), sx * 1.3 * k, 14 * k, 11 * k); const ea = add(new T.ConeGeometry(1 * k, 2 * k, 4), m, sx * 2 * k, 16.4 * k, 7.8 * k); ea.rotation.z = -sx * 0.3;
          [5, -5].forEach(zz => add(new T.CylinderGeometry(1.3 * k, 1 * k, 7 * k, 8), m, sx * 2.8 * k, 3.5 * k, zz * k));
          if (!tiger) { const tk = add(new T.ConeGeometry(0.4 * k, 3 * k, 6), S(0xf0e8d0), sx * 1.4 * k, 10.6 * k, 12 * k); tk.rotation.x = 0.8; } });
        if (tiger) for (let i = 0; i < 7; i++) { const s2 = add(new T.TorusGeometry(4.2 * k, 0.25 * k, 4, 12, Math.PI), st, 0, 10 * k, (-6 + i * 1.8) * k); s2.rotation.y = Math.PI / 2; s2.scale.set(1, 0.95, 1); }
        const tl = add(new T.CylinderGeometry(0.5 * k, 0.9 * k, 10 * k, 8), m, 0, 12 * k, -10 * k); tl.rotation.x = -0.9;
        animators.push(t => { tl.rotation.z = Math.sin(t * 2 + ph) * 0.4; });
        if (tiger) { const aur = noSh(add(new T.SphereGeometry(7 * k, 16, 10), glowM(0x9ad8ff, 0.08), 0, 10 * k, 0)); aur.scale.set(0.9, 0.8, 1.6); }
        if (main) beast(); return { top: 18 * k }; }
      // 리오레우스: 붉은 비룡 (큰 날개 · 긴 꼬리)
      if (/리오레우스|rathalos/i.test(n)) { const k = r / 15 * 1.9, m = S(C.getHex(), { roughness: 0.5 }), bel = S(0x2a2a2a), wm = track(new T.MeshStandardMaterial({ color: C.clone().offsetHSL(0, 0, -0.08).getHex(), side: T.DoubleSide, roughness: 0.6 }));
        const b = add(new T.SphereGeometry(4.6 * k, 16, 12), m, 0, 11 * k, 0); b.scale.set(0.9, 0.8, 1.5);
        const nk = add(new T.CylinderGeometry(1.6 * k, 2.6 * k, 7 * k, 10), m, 0, 15 * k, 5.5 * k); nk.rotation.x = 0.8; const hd = add(new T.ConeGeometry(2 * k, 6 * k, 8).rotateX(Math.PI / 2), m, 0, 17.4 * k, 10 * k); hd.scale.y = 0.65;
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.45 * k, 8, 6), eyeM(0xffe040), sx * 1 * k, 18 * k, 9.4 * k); const hn = add(new T.ConeGeometry(0.4 * k, 3.4 * k, 6), bel, sx * 1 * k, 19 * k, 7.8 * k); hn.rotation.x = -1.2;
          add(new T.CylinderGeometry(1.3 * k, 0.9 * k, 8 * k, 8), m, sx * 2.6 * k, 4 * k, -1 * k);
          const wing = new T.Group(); wing.position.set(sx * 3 * k, 14 * k, 1 * k); g.add(wing); const geo = new T.BufferGeometry();
          geo.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, sx * 17 * k, 5 * k, 2 * k, sx * 16 * k, -5 * k, -4 * k, sx * 7 * k, -6 * k, -6 * k], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
          const wmesh = new T.Mesh(track(geo), wm); wmesh.castShadow = true; wing.add(wmesh); animators.push(t => { wing.rotation.z = sx * 0.35 * Math.sin(t * 2.4 + ph); }); });
        const tl = add(new T.ConeGeometry(1.8 * k, 16 * k, 8), m, 0, 8 * k, -13 * k); tl.rotation.x = -1.75;
        const fire = noSh(add(new T.SphereGeometry(1 * k, 10, 8), glowM(0xffa030, 0.7), 0, 17 * k, 13.4 * k)); animators.push(t => { fire.scale.setScalar(0.6 + 0.5 * Math.abs(Math.sin(t * 3))); });
        beast(); return { top: 22 * k }; }
      // 츠쿠요미: 반은 밝고 반은 어두운 기모노 · 긴 머리 · 뒤에 초승달
      if (/츠쿠요미|tsukuyomi/i.test(n)) { const k = r / 12 * 1.9, wt = S(0xece8f4, { flatShading: false, side: T.DoubleSide }), bk = S(0x2a2238, { flatShading: false, side: T.DoubleSide }), sk = S(0xf0e4dc, { flatShading: false });
        add(new T.ConeGeometry(5 * k, 16 * k, 24, 1, true, 0, Math.PI), wt, 0, 8 * k, 0); add(new T.ConeGeometry(5 * k, 16 * k, 24, 1, true, Math.PI, Math.PI), bk, 0, 8 * k, 0);
        add(new T.CylinderGeometry(1.6 * k, 2.4 * k, 6 * k, 14), bk, 0, 17.5 * k, 0); add(new T.SphereGeometry(1.9 * k, 16, 12), sk, 0, 22 * k, 0.2 * k);
        const hr = add(new T.ConeGeometry(2.4 * k, 14 * k, 12), S(0x14101c, { flatShading: false }), 0, 16 * k, -1.6 * k); hr.rotation.x = 0.1; add(new T.SphereGeometry(2.05 * k, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), S(0x14101c), 0, 22.3 * k, -0.2 * k);
        const moon = noSh(add(new T.TorusGeometry(6 * k, 1 * k, 10, 40, Math.PI * 1.25), glowM(0xfff2c0, 0.75), 0, 21 * k, -3.2 * k)); moon.rotation.z = 0.8;
        const bl = add(new T.BoxGeometry(0.3 * k, 12 * k, 0.8 * k), S(0xdfe6f0, { metalness: 0.8, roughness: 0.15 }), 4.4 * k, 14 * k, 2 * k); bl.rotation.set(-0.3, 0, -0.5);
        animators.push(t => { moon.material.opacity = 0.55 + 0.25 * Math.sin(t * 1.5); }); bob(0.5 * k, 1.1);
        beast(); return { top: 28 * k }; }
      if (/환영|요츠유|phantom|ghost/.test(n)) { const k = r / 8, gm = ghostM(C.getHex() === 0x9a6a5a ? 0x8a8aa0 : C.getHex()), arm = /제노스/.test(n);
        add(new T.ConeGeometry(2.8 * k, 10 * k, 16, 1, true), gm, 0, 6 * k, 0).material.side = T.DoubleSide; add(new T.SphereGeometry(1.6 * k, 14, 10), gm, 0, 12.2 * k, 0);
        if (arm) { add(new T.BoxGeometry(5 * k, 1.2 * k, 2.4 * k), gm, 0, 10 * k, 0); const bl = add(new T.BoxGeometry(0.3 * k, 9 * k, 0.8 * k), ghostM(0xff6a6a), 3.2 * k, 7 * k, 1.4 * k); bl.rotation.z = -0.4; }
        bob(0.5 * k, 1.4); return { top: 14 * k, ls: 4.5 }; }
      // 주작: 불새 (불타는 날개 · 긴 꼬리깃)
      if (/주작|suzaku|phoenix|피닉스/i.test(n)) { const k = r / 13 * 1.9, m = S(C.getHex(), { roughness: 0.4, emissive: 0x801808, emissiveIntensity: 0.3 }), gd = S(0xf0c040, { emissive: 0x804000, emissiveIntensity: 0.3 }), fl = glowM(0xff8a30, 0.55);
        const b = add(new T.SphereGeometry(3.6 * k, 16, 12), m, 0, 15 * k, 0); b.scale.set(0.9, 1.2, 1.1); add(new T.SphereGeometry(2 * k, 14, 10), m, 0, 20.5 * k, 1.6 * k);
        add(new T.ConeGeometry(0.6 * k, 2.4 * k, 6).rotateX(Math.PI / 2), gd, 0, 20.2 * k, 4 * k);
        for (let i = 0; i < 4; i++) { const c = add(new T.ConeGeometry(0.5 * k, 4 * k, 4), gd, 0, 23 * k, (1 - i) * 0.9 * k); c.rotation.x = -0.6 - i * 0.25; }
        [-1, 1].forEach(sx => { add(new T.SphereGeometry(0.4 * k, 8, 6), eyeM(0xffffff), sx * 0.9 * k, 21 * k, 3.2 * k);
          const wing = new T.Group(); wing.position.set(sx * 2.6 * k, 17 * k, -0.6 * k); g.add(wing);
          for (let f = 0; f < 6; f++) { const fe = new T.Mesh(track(new T.ConeGeometry(1.6 * k, (15 - f * 1.5) * k, 4)), f % 2 ? m : gd); fe.scale.z = 0.2; fe.rotation.z = -sx * (0.9 + f * 0.28); fe.position.set(sx * (6 - f * 0.5) * k * Math.sin(0.9 + f * 0.28), -(6 - f * 0.5) * k * Math.cos(0.9 + f * 0.28) + 4 * k, -f * 0.3 * k); fe.castShadow = true; wing.add(fe);
            if (f % 2 === 0) { const fx = new T.Mesh(track(new T.ConeGeometry(1.2 * k, (12 - f) * k, 6)), fl); fx.position.copy(fe.position); fx.rotation.copy(fe.rotation); fx.position.y += 0.6 * k; wing.add(fx); } }
          animators.push(t => { wing.rotation.z = sx * (0.4 * Math.sin(t * 2.6 + ph) - 0.1); }); });
        for (let i = 0; i < 5; i++) { const tf = add(new T.ConeGeometry(0.9 * k, 14 * k, 4), i % 2 ? gd : m, (i - 2) * 1.2 * k, 9 * k, -9 * k); tf.scale.z = 0.25; tf.rotation.set(-1.9, 0, (i - 2) * 0.15); }
        bob(0.8 * k, 1.5); beast(); return { top: 26 * k }; }
      // 사역귀: 푸른 · 붉은 = 혼불, 바위 · 산 = 바위 거인
      if (/바위 사역귀|산 사역귀/.test(n)) return special2('간수', /산/.test(n) ? Math.min(r, 14) * 1.2 : r, col, p, g, add, S);
      if (/사역귀|wisp|혼불/.test(n)) { const c = C.getHex(), core = add(new T.SphereGeometry(r * 0.7, 16, 12), lit(c, 1), 0, r * 2, 0), fl = noSh(add(new T.ConeGeometry(r * 0.8, r * 2.4, 12), glowM(c, 0.45), 0, r * 3, 0)), h = noSh(add(new T.SphereGeometry(r * 1.2, 14, 10), glowM(c, 0.18), 0, r * 2, 0));
        animators.push(t => { fl.scale.set(1, 1 + 0.25 * Math.sin(t * 9 + ph), 1); h.scale.setScalar(1 + 0.1 * Math.sin(t * 5)); }); bob(0.6, 1.6); return { top: r * 4.4, ls: 4.5 }; }
      return 0;
    }
  }
  // 레이드 모형 파일이 쓰는 도구 상자
  function kit(T, g, anims, r, col, p, alias) {
    const C = new T.Color(col), ph = ((+p[0] || 0) + (+p[1] || 0)) * 0.05;
    const S = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, flatShading: true }, o || {}));
    const add = (geo, m, x, y, z, par) => { const me = new T.Mesh(geo, m); me.position.set(x || 0, y || 0, z || 0); me.castShadow = true; (par || g).add(me); return me; };
    const glowM = (c, op) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 0.8 : op, blending: T.AdditiveBlending, depthWrite: false });
    const ghostM = c => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, transparent: true, opacity: 0.5, roughness: 0.5, depthWrite: false, side: T.DoubleSide });
    const lit = (c, i) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i == null ? 0.8 : i, roughness: 0.3 });
    const eyeM = c => new T.MeshBasicMaterial({ color: c });
    const noSh = m => { m.castShadow = false; return m; };
    const bob = (amp, sp, list) => anims.push(t => (list || g.children).forEach(c => { if (c.userData.by == null) c.userData.by = c.position.y; c.position.y = c.userData.by + Math.sin(t * sp + ph) * amp; }));
    const beast = ghost => { g.userData.beast = { ghost: !!ghost }; };
    // 막 날개: 뼈 3개 + 막 (sx = -1 왼쪽, 1 오른쪽) · 퍼덕임
    const wing = (sx, x, y, z, span, m, bm, spd, par) => { const w = new T.Group(); w.position.set(x, y, z); (par || g).add(w);
      const P = [[0, 0, 0], [sx * span, span * 0.42, -span * 0.1], [sx * span * 0.92, -span * 0.12, -span * 0.32], [sx * span * 0.62, -span * 0.38, -span * 0.48], [sx * span * 0.26, -span * 0.36, -span * 0.5]];
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); geo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); geo.computeVertexNormals();
      const mem = new T.Mesh(geo, m); mem.castShadow = true; w.add(mem);
      [1, 2, 3].forEach(i => { const a = new T.Vector3(...P[0]), b = new T.Vector3(...P[i]), L = a.distanceTo(b), bn = new T.Mesh(new T.CylinderGeometry(span * 0.012, span * 0.03, L, 5), bm); bn.position.copy(a.clone().add(b).multiplyScalar(0.5)); bn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); bn.castShadow = true; w.add(bn); });
      anims.push(t => { w.rotation.z = sx * (0.32 * Math.sin(t * (spd || 2.2) + ph) - 0.05); }); return w; };
    // 사슬처럼 이어진 몸(목 · 꼬리 · 뱀): 점들을 따라 굵기가 줄어드는 구
    const chain = (pts, r0, r1, m, par) => { const cv = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(...q))), n = Math.max(8, Math.round(cv.getLength() / (Math.min(r0, r1) * 0.9)));
      const out = []; for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n), rr = r0 + (r1 - r0) * i / n, s = new T.Mesh(new T.SphereGeometry(rr, 12, 9), m); s.position.copy(q); s.castShadow = true; (par || g).add(s); out.push(s); } return out; };
    return { T, g, anims, r, col, C, p, ph, S, add, glowM, ghostM, lit, eyeM, noSh, bob, beast, wing, chain, alias };
  }
  const RAID = [];
  window.JamMD = { build, raid: f => RAID.push(f) };
})();
