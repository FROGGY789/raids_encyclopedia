/* elfx.js — 기술 속성별 실감 효과 (리플레이 2D · 리플레이 3D · 공략 3D 공용)
 * 기술 이름으로 속성을 고름: 불(불기둥·불티) · 번개(하늘에서 내리꽂힘) · 얼음(가시 솟음) · 물(물기둥·물방울) · 바람(회오리) · 땅(바위 솟음·돌 튐)
 * 2D: draw2D(ctx, x, y, R픽셀, el, age, seed) — 맞은 순간부터 약 0.9초
 * 3D: make3D(T, scene) → { set(x, y, z, r, el, age, hu), hide() } — age(ms)만으로 그려서 되감기·멈춤에도 그대로 · hu = 높이 배율
 *     burst3D(T, scene, x, y, z, r, el, hu) — 한 번 터지고 스스로 사라짐(공략 3D용) */
(function () {
  'use strict';
  const RX = [
    ['thunder', /뇌신|번개|벼락|낙뢰|천둥|전격|뇌전|뇌격|썬더|thunder|bolt|lightning|electr|shock|judgment/i],
    ['fire', /뜨거운 바람|진홍|염옥|홍염|화염|불기둥|불꽃|불길|업화|작열|소각|분화|용암|화산|플레어|열풍|지옥|불|fire|flame|flare|plume|erupt|burn|hellfire|blaze|incinerat|magma|lava|inferno|crimson|vulcan/i],
    ['ice', /우박|얼어|얼음|빙결|빙하|냉기|서리|눈보라|블리자|다이아몬드|아이시클|고드름|ice|frost|blizzard|glaci|diamond|icicle|freez|hail/i],
    ['water', /침몰의 폭풍|공포의 폭풍|강우|물장구|해일|파도|조수|간헐|소용돌이|물기둥|물보라|수류|물|water|tidal|wave|geyser|flood|aqua|tsunami|whirlpool|riptide/i],
    ['wind', /바람|회오리|돌풍|폭풍|태풍|선풍|깃털|에어로|wind|cyclone|gust|aero|tornado|feather|gale|twister|squall/i],
    ['earth', /격진|산 쪼개기|바위|암석|돌덩이|돌기둥|대지|지진|산사태|화강암|earth|rock|stone|geocrush|landslide|bury|granite|quake|mountain|tumult/i]
  ];
  const EL = n => { if (!n) return null; const s = String(n); for (const [k, r] of RX) if (r.test(s)) return k; return null; };
  // 장판 색(맞는 순간): 빨강 대신 속성 색
  const COL = {
    fire: { f: 'rgba(255,104,24,.58)', s: '#ffc069', h: 0xff6a1a },
    thunder: { f: 'rgba(160,110,255,.55)', s: '#efe4ff', h: 0xa77bff },
    ice: { f: 'rgba(110,215,255,.5)', s: '#e2f8ff', h: 0x7fdcff },
    water: { f: 'rgba(50,130,255,.5)', s: '#c4e2ff', h: 0x3c8cff },
    wind: { f: 'rgba(80,220,150,.45)', s: '#d4ffe9', h: 0x5fe0a0 },
    earth: { f: 'rgba(160,110,60,.58)', s: '#ecc99a', h: 0xa8763f }
  };
  const rng = s => { let a = (s | 0) + 0x6d2b79f5; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const cl = v => Math.max(0, Math.min(1, v)), eo = v => 1 - Math.pow(1 - cl(v), 3);

  /* ---------------- 2D ---------------- */
  function draw2D(ctx, x, y, R, el, a, seed) {
    if (!el || a < 0 || a > 950 || R < 2) return;
    const rnd = rng(seed), k = a / 950; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (el === 'fire') { // 불기둥: 가운데에서 불꽃 혀가 솟고 불티가 위로 날림
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.7 + k * 0.4)); g.addColorStop(0, `rgba(255,230,140,${0.85 * (1 - k)})`); g.addColorStop(.45, `rgba(255,120,20,${0.6 * (1 - k)})`); g.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * (0.7 + k * 0.4), 0, 7); ctx.fill();
      const n = 9; for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2 + rnd() * 0.5, d = R * (0.15 + rnd() * 0.45), px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * 0.6, hh = R * (0.5 + rnd() * 0.6) * eo(a / 160) * (1 - k * 0.8), ww = R * 0.16 * (1 - k * 0.5), fl = Math.sin(a / 45 + i) * ww * 0.3;
        const lg = ctx.createLinearGradient(px, py, px, py - hh); lg.addColorStop(0, `rgba(255,140,30,${0.8 * (1 - k)})`); lg.addColorStop(.6, `rgba(255,210,90,${0.55 * (1 - k)})`); lg.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(px - ww, py); ctx.quadraticCurveTo(px - ww * 0.6 + fl, py - hh * 0.6, px + fl * 2, py - hh); ctx.quadraticCurveTo(px + ww * 0.6 + fl, py - hh * 0.6, px + ww, py); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 14; i++) { const ang = rnd() * Math.PI * 2, d = R * rnd() * 0.8, sp = 0.6 + rnd(), px = x + Math.cos(ang) * d + Math.sin(a / 90 + i) * 3, py = y + Math.sin(ang) * d * 0.6 - R * 1.3 * k * sp;
        ctx.fillStyle = `rgba(255,${180 + (rnd() * 60 | 0)},80,${(1 - k) * 0.9})`; ctx.beginPath(); ctx.arc(px, py, 1.2 + rnd() * 1.8, 0, 7); ctx.fill(); }
    } else if (el === 'thunder') { // 낙뢰: 위에서 지그재그 번개 + 섬광
      if (a < 420 && ((a / 55) | 0) % 3 !== 2) { ctx.globalCompositeOperation = 'lighter';
        for (let b = 0; b < 2; b++) { let px = x + (rnd() - .5) * R * 0.6, py = y - R * 5; ctx.beginPath(); ctx.moveTo(px, py); const st = 7; for (let i = 1; i <= st; i++) { const q = i / st; px = x + (px - x) * 0.55 + (rnd() - .5) * R * 0.9 * (1 - q); py = y - R * 5 * (1 - q); ctx.lineTo(i === st ? x : px, i === st ? y : py); }
          ctx.strokeStyle = 'rgba(190,150,255,.55)'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.6; ctx.stroke(); } }
      const g = ctx.createRadialGradient(x, y, 0, x, y, R * (0.4 + k)); g.addColorStop(0, `rgba(240,230,255,${0.9 * (1 - k)})`); g.addColorStop(1, 'rgba(160,110,255,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R * (0.4 + k), 0, 7); ctx.fill();
      ctx.strokeStyle = `rgba(220,200,255,${0.8 * (1 - k)})`; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const ang = rnd() * Math.PI * 2; let px = x, py = y; ctx.beginPath(); ctx.moveTo(px, py); for (let j = 1; j <= 3; j++) { px = x + Math.cos(ang + (rnd() - .5) * .8) * R * j / 3 * (0.5 + k * 0.6); py = y + Math.sin(ang + (rnd() - .5) * .8) * R * j / 3 * (0.5 + k * 0.6); ctx.lineTo(px, py); } ctx.stroke(); }
    } else if (el === 'ice') { // 얼음 가시가 바닥에서 솟음 → 부서짐
      const gr = eo(a / 140), fade = a > 650 ? 1 - (a - 650) / 300 : 1, n = 9;
      for (let i = 0; i < n; i++) { const ang = i / n * Math.PI * 2 + rnd() * 0.6, d = R * (0.1 + rnd() * 0.6), px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * 0.7, hh = R * (0.45 + rnd() * 0.55) * gr, ww = R * (0.08 + rnd() * 0.07), tilt = Math.cos(ang) * ww * 1.2;
        ctx.globalAlpha = fade; const lg = ctx.createLinearGradient(px - ww, 0, px + ww, 0); lg.addColorStop(0, '#9fe6ff'); lg.addColorStop(.5, '#f4fdff'); lg.addColorStop(1, '#5cc4ef');
        ctx.fillStyle = lg; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px - ww, py); ctx.lineTo(px + tilt, py - hh); ctx.lineTo(px + ww, py); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.globalAlpha = 1; if (a > 620) { const s = (a - 620) / 330; for (let i = 0; i < 12; i++) { const ang = rnd() * Math.PI * 2, d = R * (0.2 + s * 0.9 * rnd()); ctx.fillStyle = `rgba(220,248,255,${1 - s})`; ctx.beginPath(); ctx.arc(x + Math.cos(ang) * d, y + Math.sin(ang) * d * 0.7 - 8 * s, 1.5 + rnd() * 1.5, 0, 7); ctx.fill(); } }
      ctx.strokeStyle = `rgba(230,250,255,${0.8 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R * (0.5 + k * 0.6), 0, 7); ctx.stroke();
    } else if (el === 'water') { // 물기둥 + 퍼지는 물결 + 물방울
      ctx.globalAlpha = 1 - k; const hh = R * 1.3 * (a < 380 ? eo(a / 220) : 1 - (a - 380) / 570);
      const lg = ctx.createLinearGradient(0, y, 0, y - hh); lg.addColorStop(0, 'rgba(90,170,255,.75)'); lg.addColorStop(.7, 'rgba(190,230,255,.6)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(x, y, R * 0.45, R * 0.18, 0, 0, Math.PI); ctx.lineTo(x - R * 0.3, y - hh); ctx.lineTo(x + R * 0.3, y - hh); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 3; i++) { const w = cl(k * 1.4 - i * 0.18); if (w <= 0) continue; ctx.strokeStyle = `rgba(170,215,255,${0.9 * (1 - w)})`; ctx.lineWidth = 2.5 - i * 0.5; ctx.beginPath(); ctx.ellipse(x, y, R * (0.3 + w), R * (0.3 + w) * 0.75, 0, 0, 7); ctx.stroke(); }
      for (let i = 0; i < 12; i++) { const ang = rnd() * Math.PI * 2, sp = 0.5 + rnd(), tt = a / 1000, d = R * sp * tt * 1.6, py = y + Math.sin(ang) * d * 0.6 - (R * 1.6 * sp * tt - R * 2.6 * tt * tt); ctx.fillStyle = 'rgba(200,235,255,.9)'; ctx.beginPath(); ctx.arc(x + Math.cos(ang) * d, py, 1.6 + rnd() * 1.4, 0, 7); ctx.fill(); }
    } else if (el === 'wind') { // 회오리: 돌아가는 바람 결
      const rot = a / 110, op = Math.min(1, a / 120) * (a > 650 ? 1 - (a - 650) / 300 : 1);
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(${i % 2 ? '210,255,235' : '120,235,180'},${0.85 * op})`; ctx.lineWidth = 3 - i * 0.4; ctx.beginPath();
        for (let j = 0; j <= 24; j++) { const q = j / 24, ang = rot + i * Math.PI / 2 + q * Math.PI * 1.6, rr = R * (0.15 + q * 0.85) * (0.9 + k * 0.3); const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr * 0.7 - (1 - q) * R * 0.5; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
      for (let i = 0; i < 8; i++) { const ang = rot * 1.4 + i * 0.8, rr = R * (0.3 + rnd() * 0.6); ctx.fillStyle = `rgba(230,255,240,${0.7 * op})`; ctx.beginPath(); ctx.ellipse(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.7 - rnd() * R * 0.6, 3, 1.2, ang, 0, 7); ctx.fill(); }
    } else if (el === 'earth') { // 바위가 솟고 금이 감
      const gr = eo(a / 150), fade = a > 650 ? 1 - (a - 650) / 300 : 1;
      ctx.strokeStyle = `rgba(60,36,18,${0.85 * fade})`; ctx.lineWidth = 2.2; for (let i = 0; i < 7; i++) { const ang = rnd() * Math.PI * 2; let px = x, py = y; ctx.beginPath(); ctx.moveTo(px, py); for (let j = 1; j <= 3; j++) { px = x + Math.cos(ang + (rnd() - .5) * .7) * R * j / 3 * gr; py = y + Math.sin(ang + (rnd() - .5) * .7) * R * j / 3 * gr * 0.75; ctx.lineTo(px, py); } ctx.stroke(); }
      for (let i = 0; i < 6; i++) { const ang = rnd() * Math.PI * 2, d = R * rnd() * 0.5, px = x + Math.cos(ang) * d, py = y + Math.sin(ang) * d * 0.7, hh = R * (0.35 + rnd() * 0.4) * gr, ww = R * (0.12 + rnd() * 0.08);
        ctx.globalAlpha = fade; ctx.fillStyle = i % 2 ? '#8a6440' : '#6e4c2e'; ctx.strokeStyle = '#3a2412'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px - ww, py); ctx.lineTo(px - ww * 0.4, py - hh); ctx.lineTo(px + ww * 0.3, py - hh * 0.85); ctx.lineTo(px + ww, py); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.globalAlpha = 1; for (let i = 0; i < 10; i++) { const ang = rnd() * Math.PI * 2, sp = 0.6 + rnd(), tt = a / 1000, d = R * sp * tt * 1.4, py = y + Math.sin(ang) * d * 0.6 - (R * 1.4 * sp * tt - R * 3 * tt * tt); if (py > y + R) continue; ctx.fillStyle = `rgba(120,86,54,${1 - k})`; ctx.fillRect(x + Math.cos(ang) * d - 2, py - 2, 3.5, 3.5); }
    }
    ctx.restore();
  }

  /* ---------------- 3D ---------------- */
  const TEX = {};
  function gradTex(T, kind) { if (TEX[kind]) return TEX[kind]; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    if (kind === 'stripe') { x.fillStyle = 'rgba(0,0,0,0)'; x.fillRect(0, 0, 64, 256); for (let i = -8; i < 24; i++) { x.strokeStyle = `rgba(255,255,255,${i % 2 ? .25 : .85})`; x.lineWidth = 7; x.beginPath(); x.moveTo(0, i * 16); x.lineTo(64, i * 16 + 40); x.stroke(); } const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 64, 256); }
    else { const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .35})`; x.fillRect(Math.random() * 64, Math.random() * 256, 2 + Math.random() * 4, 20 + Math.random() * 60); } }
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; TEX[kind] = t; return t; }
  function make3D(T, scene) {
    const add = (m, ro) => { m.visible = false; m.renderOrder = ro || 6; m.frustumCulled = false; scene.add(m); return m; };
    const AB = (col, map) => new T.MeshBasicMaterial({ color: col, map: map || null, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    const pil = add(new T.Mesh(new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, .5, 0), AB(0xff8030, gradTex(T, 'grad'))));
    const core = add(new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, .5, 0), AB(0xfff0b0, gradTex(T, 'grad'))));
    const sw1 = add(new T.Mesh(new T.CylinderGeometry(1, .25, 1, 32, 1, true).translate(0, .5, 0), AB(0x9fffd0, gradTex(T, 'stripe'))));
    const sw2 = add(new T.Mesh(new T.CylinderGeometry(.7, .15, 1, 32, 1, true).translate(0, .5, 0), AB(0xe8fff4, gradTex(T, 'stripe'))));
    const ring = add(new T.Mesh(new T.RingGeometry(.86, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: T.DoubleSide })), 5);
    const spk = []; for (let i = 0; i < 9; i++) spk.push(add(new T.Mesh(new T.ConeGeometry(1, 1, 6).translate(0, .5, 0), new T.MeshStandardMaterial({ color: 0xbfefff, emissive: 0x2a7fa8, emissiveIntensity: .5, roughness: .15, metalness: .1, transparent: true, flatShading: true }))));
    const bolt = []; for (let i = 0; i < 8; i++) bolt.push(add(new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6).translate(0, .5, 0), AB(0xf2eaff))));
    const glow = []; for (let i = 0; i < 8; i++) glow.push(add(new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6).translate(0, .5, 0), AB(0x9a6bff))));
    const bits = []; for (let i = 0; i < 14; i++) bits.push(add(new T.Mesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, depthWrite: false }))));
    const all = [pil, core, sw1, sw2, ring, ...spk, ...bolt, ...glow, ...bits];
    const hide = () => all.forEach(m => { m.visible = false; });
    const V = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    function seg(m, a, b, rad) { V.subVectors(b, a); const L = V.length(); m.position.copy(a); m.quaternion.setFromUnitVectors(up, V.normalize()); m.scale.set(rad, L, rad); m.visible = true; }
    function set(x, y, z, r, el, a, hu) {
      hide(); if (!el || a < 0 || a > 1100) return false; hu = hu || 1; const rnd = rng(Math.round(x * 13 + z * 7)), k = a / 1100;
      const R2 = (m, col, op) => { m.material.color.setHex(col); m.material.opacity = op; };
      ring.visible = a < 800; if (ring.visible) { const w = a / 800; ring.position.set(x, y + .06 * hu, z); ring.scale.setScalar(r * (0.5 + w * 1.1)); R2(ring, { fire: 0xffc070, thunder: 0xe4d6ff, ice: 0xe6fbff, water: 0xbfe2ff, wind: 0xd6ffe9, earth: 0xd8b58a }[el], 0.9 * (1 - w)); }
      if (el === 'fire' || el === 'water') {
        const fire = el === 'fire', H = fire ? hu * 4 + r * 0.9 : hu * 5 + r * 0.8, h = H * (fire ? eo(a / 170) : a < 420 ? eo(a / 250) : Math.max(0.05, 1 - (a - 420) / 680)), op = fire ? 0.95 * Math.pow(1 - k, 1.1) : 0.8 * (1 - k);
        pil.visible = core.visible = h > 0.01; const fl = 1 + Math.sin(a / 28) * 0.07;
        pil.position.set(x, y, z); pil.scale.set(r * 0.72 * fl * (1 + k * 0.3), h, r * 0.72 * fl * (1 + k * 0.3)); R2(pil, fire ? 0xff6a14 : 0x3c8cff, op); pil.material.map.offset.y = -a / 900;
        core.position.set(x, y, z); core.scale.set(r * 0.36, h * 1.08, r * 0.36); R2(core, fire ? 0xffe9a0 : 0xe8f6ff, op);
        bits.forEach((m, i) => { const ang = rnd() * Math.PI * 2, sp = .4 + rnd(), tt = a / 1000; m.visible = true; m.material.color.setHex(fire ? (i % 3 ? 0xffa040 : 0xffe08a) : 0xd8f0ff); m.material.opacity = 1 - k;
          if (fire) { const d = r * (0.2 + rnd() * 0.6); m.position.set(x + Math.sin(ang) * d + Math.sin(a / 120 + i) * .3, y + hu * (0.5 + tt * (5 + sp * 6)), z + Math.cos(ang) * d); m.scale.setScalar(hu * 0.12 * (1 - k * 0.6)); }
          else { const d = r * (0.2 + sp * tt * 1.4), yy = hu * (sp * 9 * tt - 14 * tt * tt) + hu * 2; m.position.set(x + Math.sin(ang) * d, y + Math.max(0.05, yy), z + Math.cos(ang) * d); m.scale.setScalar(hu * 0.16); } });
      } else if (el === 'wind') {
        const H = (hu * 5 + r * 0.6), op = Math.min(1, a / 140) * (a > 700 ? 1 - (a - 700) / 400 : 1);
        sw1.visible = sw2.visible = true; sw1.position.set(x, y, z); sw1.scale.set(r * (0.9 + k * 0.2), H, r * (0.9 + k * 0.2)); sw1.rotation.y = a / 90; R2(sw1, 0x7fffc0, 0.75 * op);
        sw2.position.set(x, y, z); sw2.scale.set(r * 0.8, H * 1.1, r * 0.8); sw2.rotation.y = -a / 70; R2(sw2, 0xeafff5, 0.6 * op);
        bits.forEach((m, i) => { const ang = a / 160 * (1 + (i % 3) * .3) + i, d = r * (0.3 + (i % 5) * 0.15); m.visible = true; m.material.color.setHex(0xe6fff2); m.material.opacity = op * 0.9; m.position.set(x + Math.sin(ang) * d, y + hu * (0.5 + (i * 7 % 10) / 10 * 5) , z + Math.cos(ang) * d); m.scale.set(hu * .25, hu * .06, hu * .06); m.rotation.y = ang; });
      } else if (el === 'ice' || el === 'earth') {
        const ice = el === 'ice', gr = a < 160 ? eo(a / 160) * 1.08 : a < 220 ? 1.08 - (a - 160) / 60 * .08 : 1, out = a > 720 ? (a - 720) / 380 : 0;
        spk.forEach((m, i) => { const ang = i / spk.length * Math.PI * 2 + rnd() * .6, d = r * (i === 0 ? 0 : 0.2 + rnd() * 0.5), hh = (ice ? hu * 2.2 + r * .3 : hu * 1.6 + r * .22) * (0.55 + rnd() * 0.5) * (i === 0 ? 1.3 : 1), w = r * (ice ? .14 : .2) * (0.7 + rnd() * .5);
          m.visible = true; m.position.set(x + Math.sin(ang) * d, y - out * hh * .6, z + Math.cos(ang) * d); m.scale.set(w, hh * gr * (1 - out * .4), w); m.rotation.set(Math.cos(ang) * .25 * (d / r + .2), ang, -Math.sin(ang) * .25 * (d / r + .2));
          m.material.color.setHex(ice ? 0xc8f2ff : (i % 2 ? 0x7a5634 : 0x5e4028)); m.material.emissive.setHex(ice ? 0x2a7fa8 : 0x1a0e04); m.material.opacity = 1 - out; });
        bits.forEach((m, i) => { const ang = rnd() * Math.PI * 2, sp = .5 + rnd(), tt = a / 1000, d = r * (0.2 + sp * tt * 1.2), yy = hu * (sp * 8 * tt - 16 * tt * tt) + hu; m.visible = yy > 0 && a < 900; if (!m.visible) return;
          m.material.color.setHex(ice ? 0xeafaff : 0x8a6440); m.material.opacity = 1 - k; m.position.set(x + Math.sin(ang) * d, y + yy, z + Math.cos(ang) * d); m.scale.setScalar(hu * (ice ? .1 : .16)); m.rotation.set(tt * 9 + i, tt * 6, 0); });
      } else if (el === 'thunder') {
        const on = a < 420 && ((a / 55) | 0) % 3 !== 2; if (on) { const top = hu * 34; let px = x + (rnd() - .5) * r * .6, pz = z + (rnd() - .5) * r * .6, py = y + top; const P = [new T.Vector3(px, py, pz)];
          for (let i = 1; i <= 8; i++) { const q = i / 8; px = x + (px - x) * .55 + (rnd() - .5) * r * .8 * (1 - q); pz = z + (pz - z) * .55 + (rnd() - .5) * r * .8 * (1 - q); py = y + top * (1 - q); P.push(new T.Vector3(i === 8 ? x : px, py, i === 8 ? z : pz)); }
          for (let i = 0; i < 8; i++) { seg(bolt[i], P[i], P[i + 1], hu * .09); bolt[i].material.opacity = 1; seg(glow[i], P[i], P[i + 1], hu * .4); glow[i].material.opacity = .45; } }
        pil.visible = a < 600; if (pil.visible) { pil.position.set(x, y, z); pil.scale.set(r * .5 * (1 + k), hu * 5 * (1 - a / 600), r * .5 * (1 + k)); R2(pil, 0xb08cff, .8 * (1 - a / 600)); }
        bits.forEach((m, i) => { const ang = i / bits.length * Math.PI * 2, d = r * (0.3 + k * 0.9) * (0.6 + (i % 3) * .2); m.visible = a < 700; m.material.color.setHex(0xf0e6ff); m.material.opacity = 1 - a / 700; m.position.set(x + Math.sin(ang) * d, y + hu * (.3 + (i % 4) * .3), z + Math.cos(ang) * d); m.scale.set(hu * .06, hu * .06, hu * .3); m.rotation.y = ang; });
      }
      return true;
    }
    return { set, hide, all };
  }
  function burst3D(T, scene, x, y, z, r, el, hu) {
    if (!el) return; const f = make3D(T, scene), t0 = performance.now();
    const step = () => { const a = performance.now() - t0; if (a > 1100) { f.all.forEach(m => { scene.remove(m); m.geometry.dispose(); if (m.material.map) m.material.map = null; m.material.dispose(); }); return; } f.set(x, y, z, r, el, a, hu); requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  window.JamEL = { EL, COL, draw2D, make3D, burst3D };
})();
