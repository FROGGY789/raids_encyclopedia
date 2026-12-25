/* replay3d.js — 다시보기(replay.js)를 3D 로 보기
 *
 * replay.js 가 매 장면마다 만드는 장면 데이터(SC)를 받아 Three.js 로 그림.
 *   SC.pl  파티원 {id, x, y, h, role, slot, name, dd(쓰러짐), jl(감옥), hit, me, fo}
 *   SC.en  적 {id, x, y, h, n, k: boss|bomb|gaol|add, jailed, lbl}
 *   SC.z   바닥 장판 {sh, x, y, h, kind: cast|tgt|hit, u(진행 0~1), later, a(투명도), n, label}
 *   SC.wm  필드 마커 {i, x, y} · SC.te 선 {a, b, f} · SC.mk 머리 위 징 {id, s} · SC.casts 보스 시전 {n, s, e, cnt}
 * 좌표: 게임 (x, y) → 3D (x - cx, 0, y - cy). 북쪽 = -z. 방향 h: 앞 = (sin h, cos h)
 */
(function () {
  'use strict';
  if (window.JamReplay3D) return;
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';
  const ORBIT_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm';
  let libs = null;
  const load = () => libs || (libs = Promise.all([import(THREE_URL), import(ORBIT_URL)]).then(([T, O]) => ({ T, OC: O.OrbitControls })));
  const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
  const WMC = ['#ff5d6c', '#ffd23f', '#5aa9ff', '#c77dff'], WML = ['A', 'B', 'C', 'D', '1', '2', '3', '4'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LB = n => (window.JamNoteLink && window.JamNoteLink.label ? window.JamNoteLink.label(n) : n);
  const FONT = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const css = `
.r3{position:absolute;inset:0;overflow:hidden;font-family:${FONT}}
.r3 canvas{display:block;width:100%;height:100%;cursor:grab}.r3 canvas:active{cursor:grabbing}
.r3 .ov{position:absolute;inset:0;pointer-events:none}
.r3 .lb{position:absolute;left:0;top:0;transform:translate(-50%,-100%);white-space:nowrap;will-change:transform}
.r3 .pn{background:rgba(12,10,18,.8);color:#fff;font-size:13.5px;font-weight:800;padding:2px 8px;border-radius:999px;display:flex;gap:5px;align-items:center}
.r3 .pn i{font-style:normal;font-size:12.5px;font-weight:900;border-radius:999px;padding:0 5px;color:#fff}
.r3 .pn.dd{background:rgba(80,78,90,.85);color:#c9c6d4}.r3 .pn.me{outline:2px solid #8ab4ff}
.r3 .dbs{display:flex;gap:3px;margin-bottom:3px}.r3 .db{display:inline-flex;align-items:center;gap:4px;height:18px;padding:0 4px 0 7px;border-radius:999px;background:#5b2a8ee6;color:#fff;font-size:11px;font-weight:800;line-height:1;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.35)}.r3 .db b{display:inline-flex;align-items:center;justify-content:center;min-width:14px;height:14px;padding:0 3px;box-sizing:border-box;border-radius:999px;background:#fff;color:#5b2a8e;font-size:10px;font-weight:900;font-variant-numeric:tabular-nums}
.r3 .jl{background:#e4e1f2;color:#1c1a24;font-size:11.5px;font-weight:900;padding:1px 7px;border-radius:999px;margin-bottom:3px;text-align:center}
.r3 .ag{color:#ffd23f;font-size:22px;line-height:1;text-shadow:0 0 3px #3a2a00,0 0 2px #3a2a00;margin-bottom:1px;animation:r3ag .45s ease-out}.r3 .ag.sub{font-size:17px;animation:none}.r3 .ag.fly{font-size:32px;animation:none;filter:drop-shadow(0 0 6px #ffd23f)}@keyframes r3ag{from{transform:translateY(-14px) scale(1.6);opacity:.2}}
.r3 .cis{display:flex;flex-direction:column-reverse;align-items:center}.r3 .ci.fo{background:rgba(30,60,140,.94);color:#fff;font-size:13px;box-shadow:0 0 0 1.5px #8ab4ff;animation:r3ag .3s ease-out}.r3 .ci.fo img{width:22px;height:22px}.r3 .ci{display:flex;align-items:center;gap:4px;background:rgba(12,10,18,.82);color:#cfe3ff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:7px;margin-bottom:3px;justify-content:center;text-align:center;line-height:1.25;white-space:nowrap}.r3 .ci:has(img){padding:2px 9px 2px 2px;gap:5px}.r3 .ci span{display:block}.r3 .ci img{width:22px;height:22px;border-radius:5px;display:block}
.r3 .mk{background:#ffd23f;color:#2a1600;font-size:15px;font-weight:900;padding:3px 10px;white-space:nowrap;box-shadow:0 0 0 2px rgba(42,22,0,.6),0 4px 12px rgba(0,0,0,.4);border-radius:999px;margin-bottom:3px;text-align:center}
.r3 .mk.mx{background:#ff4d5e;color:#fff;box-shadow:0 0 0 2px rgba(80,0,10,.6),0 4px 12px rgba(0,0,0,.4)}
.r3 .bs{display:flex;flex-direction:column;align-items:center;gap:2px}
.r3 .bn{color:#fff;font-weight:900;font-size:15px;text-shadow:0 0 4px #000,0 0 2px #000}
.r3 .r3c{position:relative;box-sizing:border-box;min-width:170px;height:30px;background:rgba(14,12,20,.92);border:2px solid #ff9a3d;border-radius:8px;padding:0 10px;color:#fff;font-weight:900;font-size:16px;line-height:26px;display:flex;gap:10px;overflow:hidden;margin-bottom:3px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.4)}
.r3 .r3c u{position:absolute;left:0;top:0;bottom:0;background:rgba(255,154,61,.45)}.r3 .r3c span{position:relative}.r3 .r3c em{position:relative;margin-left:auto;font-style:normal;color:#ffd7a8}
.r3 .el{color:#ffe0bd;font-size:12px;font-weight:800;text-shadow:0 0 3px #000,0 0 2px #000}
.r3 .zl{color:#fff3e0;font-size:12.5px;font-weight:900;text-shadow:0 0 4px #000,0 0 2px #000;transform:translate(-50%,-50%)}
.r3 .cp{font-size:16px;font-weight:900;text-shadow:0 0 4px #000;transform:translate(-50%,-50%)}.r3.lt .cp{text-shadow:0 0 4px #fff,0 0 2px #fff}.r3.lt .hint{color:rgba(40,36,60,.5)}.r3.lt .vw button,.r3.lt .vw select{background:rgba(255,255,255,.92);color:#16151a;border-color:#dddbe2}.r3.lt .vw button[aria-pressed=true]{background:#2a6fd0;color:#fff;border-color:#2a6fd0}
.r3 .wl{font-size:15px;font-weight:900;text-shadow:0 0 3px #000;transform:translate(-50%,-50%)}
.r3 .vw{position:absolute;right:10px;top:10px;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:70%;pointer-events:auto}
.r3 .vw button,.r3 .vw select{font:inherit;font-size:12px;font-weight:800;border:1px solid rgba(255,255,255,.25);background:rgba(20,18,28,.85);color:#fff;border-radius:999px;padding:5px 11px;cursor:pointer}
.r3 .vw button{padding:6px 11px 5px;line-height:1.3}
.r3 .vw button[aria-pressed=true]{background:#2a6fd0;border-color:#2a6fd0}
.r3 .hint{position:absolute;left:10px;bottom:8px;color:rgba(255,255,255,.55);font-size:11.5px;pointer-events:none}
`;
  let cssOn = false;

  async function mount(el, o) {
    const { T, OC } = await load();
    if (!cssOn) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); cssOn = true; }
    const R = o.R, AR = o.ar && o.ar.k === 'rect' ? o.ar : null, HW = AR ? AR.hw : R, HH = AR ? AR.hh : R, cx = o.cx, cy = o.cy, P3 = (x, y, h) => new T.Vector3(x - cx, h || 0, y - cy);
    const root = document.createElement('div'); root.className = 'r3'; el.appendChild(root);
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
    root.appendChild(renderer.domElement);
    const ov = document.createElement('div'); ov.className = 'ov'; root.appendChild(ov);
    root.insertAdjacentHTML('beforeend', `<div class="vw"><button type="button" data-v="free" aria-pressed="true">비스듬히</button><button type="button" data-v="top">위에서</button><button type="button" data-v="low">낮게</button><select class="fol" title="이 사람을 따라가며 보기"><option value="">따라가기 없음</option>${(o.players || []).map(p => `<option value="${esc(p.id)}">${esc(p.slot ? p.slot + ' ' : '')}${esc(p.name)}</option>`).join('')}</select></div><div class="hint">끌기 = 돌리기 · 오른쪽 끌기 = 옮기기 · 휠 = 확대</div>`);
    const scene = new T.Scene();
    const BADI = window.__jamBadSet || (window.__jamBadSet = new Set()), ALTU = window.__jamAltMap || (window.__jamAltMap = new Map()); // 못 불러온 아이콘: 예비 서버 → 그래도 안 되면 글자만
    window.__jamBadIco = im => { const o = im.dataset.o, a = window.JamIconAlt && JamIconAlt(o); if (a && !ALTU.has(o)) { ALTU.set(o, a); im.src = a; return; } BADI.add(o); im.remove(); };
    const cam = new T.PerspectiveCamera(42, 1, 0.1, 800);
    const ctl = new OC(cam, renderer.domElement); ctl.enableDamping = true; ctl.dampingFactor = 0.12; ctl.maxPolarAngle = Math.PI * 0.49; ctl.minDistance = 6; ctl.maxDistance = R * 6;
    // 시점: 판 전체(+방위 글자)가 화면 비율에 맞게 꼭 들어오도록 거리를 계산
    let curView = 'free', moved = false, fitR = R, fitT = R; const fcT = [0, 0], fcC = [0, 0]; // fcT = 확대해서 볼 가운데(판 가운데 기준 m) — focus()
    const FT = o.arT && o.arT.segs && o.arT.segs.length ? o.arT : null, vC = new T.Vector3(); let vHW = HW, vHH = HH; // 바뀌는 판: 지금 판 가운데 · 크기 (update 에서 바꿈)
    const view = v => { curView = v; moved = false; const vC0 = vC; { const vC = fcC[0] || fcC[1] ? vC0.clone().add(new T.Vector3(fcC[0], 0, fcC[1])) : vC0; ctl.target.copy(vC);
      const asp = Math.max(0.3, cam.aspect || 1), half = Math.tan(cam.fov * Math.PI / 360), need = FT ? Math.max((vHH + 3) / half, (vHW + 3) / half / asp) : AR ? Math.max((HH * fitR / R + 3) / half, (HW * fitR / R + 3) / half / asp) : (fitR + 3) / half / Math.min(1, asp);
      const dir = v === 'top' ? [0, 1, 0.0001] : v === 'low' ? [0, 0.28, 1] : [0, 0.78, 0.82], L = Math.hypot(...dir), k = v === 'top' ? need : need * (v === 'low' ? 0.95 : 1.05);
      cam.position.set(vC.x + dir[0] / L * k, dir[1] / L * k, vC.z + dir[2] / L * k); cam.lookAt(vC); } };
    ctl.addEventListener('start', () => { moved = true; });
    // 빛
    scene.add(new T.HemisphereLight(0xffffff, 0x3a3550, 1.15));
    const sun = new T.DirectionalLight(0xffffff, 1.6); sun.position.set(R * 0.6, R * 2, R * 0.9); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -R * 1.3, right: R * 1.3, top: R * 1.3, bottom: -R * 1.3, near: 1, far: R * 6 }); scene.add(sun);
    // 바닥: 원판 + 테두리 + 동심원·십자
    // 보스 대표색 (바닥 석판·테두리에 씀)
    const BC = [[/타이탄|titan/i, 0xb07a3a], [/이프리트|ifrit/i, 0xd2452a], [/가루다|garuda/i, 0x3fae6a], [/리바이어선|leviathan/i, 0x2a7fd0], [/라무|ramuh/i, 0x8a5fd0], [/시바|shiva/i, 0x6ec3e8], [/모그|mog/i, 0xe06aa0], [/비스마르크|bismarck/i, 0x4aa8c8], [/라바나|ravana/i, 0xc04a8a], [/토르당|thordan/i, 0x5a7ad8], [/세피로트|sephirot/i, 0x7fb04a], [/니드호그|nidhogg/i, 0x9a2a3a], [/소피아|sophia/i, 0xd8c060], [/주르반|zurvan/i, 0xd06a2a], [/알테마|ultima/i, 0x6a5ad0]];
    const bossCol = new T.Color((BC.find(b => b[0].test((o.boss || '') + ' ' + (o.zone || ''))) || [0, 0x7b72a8])[1]);
    const floorTex = lt => { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), m = N / 2, col = bossCol.clone();
      const mix = (k, to) => '#' + col.clone().lerp(new T.Color(to), k).getHexString();
      const g = x.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, mix(lt ? .9 : .78, lt ? 0xffffff : 0x26232e)); g.addColorStop(.6, mix(lt ? .84 : .74, lt ? 0xf6f3ee : 0x221f2a)); g.addColorStop(1, mix(lt ? .7 : .66, lt ? 0xebe5dc : 0x1b1922)); x.fillStyle = g; x.fillRect(0, 0, N, N);
      const tx = new T.CanvasTexture(c); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx; };
    const floorSide = new T.MeshStandardMaterial({ roughness: 0.9 }), floorTop = new T.MeshStandardMaterial({ roughness: 0.92 });
    // 네모난 판(공략 카드 arena:'rect'): 같은 재질의 네모 석판 + 네모 테두리·빛 + 네모 격자
    const rectSh = (w, h) => { const s = new T.Shape(); s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, h); s.lineTo(-w, h); s.closePath(); return s; };
    const floor = AR ? new T.Mesh(new T.BoxGeometry(HW * 2, 7, HH * 2), [floorSide, floorSide, floorTop, floorSide, floorSide, floorSide]) : new T.Mesh(new T.CylinderGeometry(R, R * 0.97, 7, 128, 1), [floorSide, floorTop, floorSide]);
    floor.position.y = -3.5; floor.receiveShadow = true; scene.add(floor);
    const rimMat = new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.55 });
    const rim = AR ? (() => { const g = new T.Group(), t = 0.64; [[0, -HH, HW * 2 + t, t], [0, HH, HW * 2 + t, t], [-HW, 0, t, HH * 2 + t], [HW, 0, t, HH * 2 + t]].forEach(([x, z, w, d]) => { const m = new T.Mesh(new T.BoxGeometry(w, t, d), rimMat); m.position.set(x, 0, z); g.add(m); }); g.material = rimMat; return g; })() : new T.Mesh(new T.TorusGeometry(R, 0.32, 10, 160).rotateX(Math.PI / 2), rimMat); rim.position.y = 0.02; scene.add(rim);
    const glowG = AR ? (() => { const s = rectSh(HW + 2.6, HH + 2.6); s.holes.push(rectSh(HW + 0.3, HH + 0.3)); return new T.ShapeGeometry(s).rotateX(Math.PI / 2); })() : new T.RingGeometry(R + 0.3, R + 2.6, 128).rotateX(-Math.PI / 2);
    const glow = new T.Mesh(glowG, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.22, side: AR ? T.DoubleSide : T.FrontSide })); glow.position.y = -0.05; scene.add(glow);
    { const pts = [], V = (x, z) => new T.Vector3(x, 0.012, z);
      if (AR) [0.25, 0.5, 0.75].forEach(f => { const a = HW * f, b = HH * f; pts.push(V(-a, -b), V(a, -b), V(a, -b), V(a, b), V(a, b), V(-a, b), V(-a, b), V(-a, -b)); });
      else [0.25, 0.5, 0.75].forEach(f => { for (let i = 0; i < 96; i++) { const a1 = i / 96 * Math.PI * 2, a2 = (i + 1) / 96 * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a1) * R * f, 0.012, Math.sin(a1) * R * f), new T.Vector3(Math.cos(a2) * R * f, 0.012, Math.sin(a2) * R * f)); } });
      pts.push(new T.Vector3(-HW, 0.012, 0), new T.Vector3(HW, 0.012, 0), new T.Vector3(0, 0.012, -HH), new T.Vector3(0, 0.012, HH));
      var gridL = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ transparent: true })); scene.add(gridL); }
    // 바뀌는 판(극 신룡 등): 판마다 제자리(게임 좌표)에 따로 만들고, 지금 판만 보임 · 칸(바둑판)은 칸마다 따로(금 · 떨어짐)
    const tileEdgeM = new T.LineBasicMaterial({ transparent: true }), crackM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false }), bridgeM = new T.MeshStandardMaterial({ roughness: 0.8, transparent: true });
    const FLG = FT ? FT.segs.map(s => { const g = new T.Group(); g.position.set(s.cx - cx, 0, s.cy - cy); g.visible = false; scene.add(g); const u = { tiles: [] };
      if (!s.ar) { const m = new T.Mesh(new T.CylinderGeometry(s.R, s.R * 0.97, 7, 128, 1), [floorSide, floorTop, floorSide]); m.position.y = -3.5; m.receiveShadow = true; const rm = new T.Mesh(new T.TorusGeometry(s.R, 0.32, 10, 160).rotateX(Math.PI / 2), rimMat); rm.position.y = 0.02; g.add(m, rm); }
      else if (s.n > 1) { const N = s.n, sx = s.hw * 2 / N, sz = s.hh * 2 / N, gp = Math.min(sx, sz) * 0.035, w = sx - gp * 2, d = sz - gp * 2;
        if (!crackM.map) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineJoin = 'round'; x.beginPath();
          for (let b = 0; b < 6; b++) { const an = b / 6 * Math.PI * 2 + rn() * 0.7; let px = 128, py = 128; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += Math.cos(an + (rn() - 0.5) * 1.1) * 24; py += Math.sin(an + (rn() - 0.5) * 1.1) * 24; x.lineTo(Math.max(4, Math.min(252, px)), Math.max(4, Math.min(252, py))); } } x.stroke(); crackM.map = new T.CanvasTexture(c); }
        for (let i = 0; i < N * N; i++) { const tg = new T.Group(); tg.position.set(-s.hw + sx * (i % N + 0.5), 0, -s.hh + sz * (Math.floor(i / N) + 0.5));
          const m = new T.Mesh(new T.BoxGeometry(w, 7, d), [floorSide, floorSide, floorTop, floorSide, floorSide, floorSide]); m.position.y = -3.5; m.receiveShadow = true;
          const e = new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), tileEdgeM); e.position.y = 0.03;
          const ck = new T.Mesh(new T.PlaneGeometry(w * 0.9, d * 0.9).rotateX(-Math.PI / 2), crackM); ck.position.y = 0.025; ck.rotation.y = i * 1.7; ck.visible = false;
          tg.add(m, e, ck); g.add(tg); u.tiles.push({ g: tg, ck }); } }
      else { const m = new T.Mesh(new T.BoxGeometry(s.hw * 2, 7, s.hh * 2), [floorSide, floorSide, floorTop, floorSide, floorSide, floorSide]); m.position.y = -3.5; m.receiveShadow = true; g.add(m); const t0 = 0.64;
        [[0, -s.hh, s.hw * 2 + t0, t0], [0, s.hh, s.hw * 2 + t0, t0], [-s.hw, 0, t0, s.hh * 2 + t0], [s.hw, 0, t0, s.hh * 2 + t0]].forEach(([x, z, w, d]) => { const r0 = new T.Mesh(new T.BoxGeometry(w, t0, d), rimMat); r0.position.set(x, 0.02, z); g.add(r0); });
        const pts = [], V = (x, z) => new T.Vector3(x, 0.012, z); [0.25, 0.5, 0.75].forEach(f => { const a = s.hw * f, b = s.hh * f; pts.push(V(-a, -b), V(a, -b), V(a, -b), V(a, b), V(a, b), V(-a, b), V(-a, b), V(-a, -b)); }); pts.push(V(-s.hw, 0), V(s.hw, 0), V(0, -s.hh), V(0, s.hh));
        g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), gridL.material));
        const gs = rectSh(s.hw + 2.6, s.hh + 2.6); gs.holes.push(rectSh(s.hw + 0.3, s.hh + 0.3)); const gl = new T.Mesh(new T.ShapeGeometry(gs).rotateX(Math.PI / 2), glow.material); gl.position.y = -0.05; g.add(gl); }
      g.userData = u; return g; }) : null;
    const BRG = FT ? FT.segs.map((s, k) => { if (!s.br || !k) return null; const a = FT.segs[k - 1], dx = s.cx - a.cx, dz = s.cy - a.cy, L = Math.hypot(dx, dz); const m = new T.Mesh(new T.BoxGeometry(L, 1.2, s.br.w), bridgeM); m.position.set((a.cx + s.cx) / 2 - cx, -0.62, (a.cy + s.cy) / 2 - cy); m.rotation.y = -Math.atan2(dz, dx); m.receiveShadow = true; m.visible = false; scene.add(m); return m; }) : null;
    if (FT) { floor.visible = rim.visible = glow.visible = gridL.visible = false; glow.material.side = T.DoubleSide; scene.add(sun.target); }
    // 배경·판 색: 2D 와 같은 테마(하얀 배경 / 어두운 배경)
    let lightOn = !!o.light, RW = 1, RH = 1;
    const theme = lt => { lightOn = lt; scene.background = new T.Color(lt ? 0xf4f3f8 : 0x17161f); if (floorTop.map) floorTop.map.dispose(); floorTop.map = floorTex(lt); floorTop.needsUpdate = true; floorSide.color.copy(bossCol).lerp(new T.Color(lt ? 0x6a6050 : 0x0c0b10), lt ? .45 : .62);
      rim.material.color.copy(bossCol).lerp(new T.Color(lt ? 0x3a3020 : 0xffffff), lt ? .2 : .15); rim.material.emissive = bossCol.clone().multiplyScalar(lt ? 0 : 0.25); glow.material.color.copy(bossCol); glow.material.opacity = lt ? 0.16 : 0.28;
      gridL.material.color.set(lt ? 0x5a4a38 : 0xd2cdeb); gridL.material.opacity = lt ? 0.12 : 0.1; root.classList.toggle('lt', lt);
      tileEdgeM.color.copy(rim.material.color); tileEdgeM.opacity = lt ? 0.75 : 0.6; crackM.color.set(lt ? 0x46341f : 0x050408); crackM.opacity = lt ? 0.8 : 0.85; bridgeM.color.copy(bossCol).lerp(new T.Color(lt ? 0xffffff : 0x26232e), lt ? .55 : .6);
      fixedLbl.forEach(L => { L.html = `<span style="color:${L.key === 'cp북' ? (lt ? '#b07800' : '#ffd23f') : lt ? '#4a4660' : '#e6e2f5'}">${L.key.slice(2)}</span>`; }); };

    // 글자(화면에 띄우는 이름표): 매 화면마다 3D 위치를 화면 좌표로 바꿔서 옮김
    const LBL = new Map(); let lblList = [];
    const label = (key, pos, cls, html, g) => lblList.push({ key, pos, cls, html, g });
    const fixedLbl = [['북', 0, -1, '#ffd23f'], ['동', 1, 0, '#e6e2f5'], ['남', 0, 1, '#e6e2f5'], ['서', -1, 0, '#e6e2f5']].map(([s, dx, dz, c]) => ({ key: 'cp' + s, pos: new T.Vector3(dx * (HW + 1.8), 0.1, dz * (HH + 1.8)), cls: 'cp', html: `<span style="color:${c}">${s}</span>` }));
    theme(lightOn);
    const v = new T.Vector3();
    // 이름판 겹침 풀기: 화면에서 아래(가까운) 사람부터 자리를 잡고, 겹치면 위로 한 칸씩 올림
    const pv = new T.Vector3(), pv2 = new T.Vector3();
    function layoutPlates() {
      const w = root.clientWidth, h = root.clientHeight, items = [];
      PL.forEach(g => { const u = g.userData; if (!g.visible || !u.plate.visible || !u.ar) return; const sc = g.scale.y, hw = 0.78 * sc;
        pv.set(g.position.x, g.position.y + u.base0 * sc, g.position.z).project(cam); pv2.set(g.position.x, g.position.y + u.base0 * sc + hw, g.position.z).project(cam);
        const cy = (1 - pv.y) / 2 * h, hp = Math.abs(pv2.y - pv.y) / 2 * h; if (!(hp > 0) || pv.z > 1) { u.plate.position.y = u.base0; return; }
        items.push({ u, sc, hw, cx: (pv.x + 1) / 2 * w, cy, hp, wp: hp * u.ar, d: pv.z }); });
      items.sort((a, b) => b.cy - a.cy); const placed = [];
      items.forEach(it => { let y = it.cy;
        for (let n = 0; n < 12; n++) { const hit = placed.find(q => Math.abs(q.cx - it.cx) < (q.wp + it.wp) / 2 + 2 && Math.abs(q.y - y) < (q.hp + it.hp) / 2 + 2); if (!hit) break; y = hit.y - (hit.hp + it.hp) / 2 - 3; }
        placed.push({ cx: it.cx, y, wp: it.wp, hp: it.hp }); it.u.plate.position.y = it.u.base0 + (it.cy - y) / it.hp * it.hw / it.sc; });
    }
    // 마우스를 올리면 2D와 같은 설명(장판·폭탄·감옥·사람)
    const rc3 = new T.Raycaster(), m2 = new T.Vector2(), gPlane = new T.Plane(new T.Vector3(0, 1, 0), 0), gHit = new T.Vector3(); let dragging = false;
    ctl.addEventListener('start', () => { dragging = true; if (o.tip) o.tip(null, null, null, 0, 0, 1, 1); }); ctl.addEventListener('end', () => { dragging = false; });
    renderer.domElement.addEventListener('mousemove', ev => { if (!o.tip || dragging || !last) return; const r = renderer.domElement.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top;
      m2.set(mx / r.width * 2 - 1, -(my / r.height) * 2 + 1); rc3.setFromCamera(m2, cam);
      const objs = []; PL.forEach(g => { if (g.visible) objs.push(g); }); EN.forEach(g => { if (g.visible) objs.push(g); });
      let pick = null; const hit = rc3.intersectObjects(objs, true).find(h => h.object.visible && !(h.object.isSprite)); if (hit) { let q = hit.object; while (q && !q.userData.pick) q = q.parent; pick = q && q.userData.pick; }
      let gx = null, gy = null; if (rc3.ray.intersectPlane(gPlane, gHit) && (AR ? Math.abs(gHit.x) <= HW + 1 && Math.abs(gHit.z) <= HH + 1 : Math.hypot(gHit.x, gHit.z) <= R + 1)) { gx = gHit.x + cx; gy = gHit.z + cy; }
      o.tip(gx, gy, pick, mx, my, r.width, r.height); });
    renderer.domElement.addEventListener('mouseleave', () => { if (o.tip) o.tip(null, null, null, 0, 0, 1, 1); });
    function placeLabels() {
      const w = RW, h = RH, seen = new Set();
      for (const L of fixedLbl.concat(lblList)) {
                let d = LBL.get(L.key); if (!d) { d = document.createElement('div'); ov.appendChild(d); LBL.set(L.key, d); }
        if (d._c !== L.cls) { d.className = 'lb ' + L.cls; d._c = L.cls; } if (d._h !== L.html) { d.innerHTML = L.html; d._h = L.html; }
        v.copy(L.pos).project(cam); const vis = v.z < 1 && v.z > -1;
        d.style.display = vis ? '' : 'none'; if (vis) d.style.transform = `translate(${(v.x + 1) / 2 * w}px,${(1 - v.y) / 2 * h}px) translate(-50%,${/cp|zl|wl/.test(L.cls) ? '-50%' : '-100%'})`;
        seen.add(L.key);
      }
      LBL.forEach((d, k) => { if (!seen.has(k)) { d.remove(); LBL.delete(k); } });
    }

    // 말·적·장판은 id 별로 만들어 두고 다시 씀
    const PL = new Map(), EN = new Map(), ZP = [], WM = new Map(), TE = [], AN = {}, FRG = [], PUD = [];
    const GEO = new Map();
    function zoneGeo(sh) {
      const k = JSON.stringify(sh); let g = GEO.get(k); if (g) return g;
      const half = (sh.deg || 90) * Math.PI / 360;
      if (sh.k === 'c' || sh.k === 'tgt') g = new T.CircleGeometry(sh.r, 64);
      else if (sh.k === 'donut') g = new T.RingGeometry(sh.ri, sh.ro, 64);
      else if (sh.k === 'line') g = new T.PlaneGeometry(sh.w, sh.l).translate(0, -sh.l / 2, 0);
      else if (sh.k === 'line2') g = new T.PlaneGeometry(sh.w, sh.l * 2);
      else if (sh.k === 'tri') { const s = new T.Shape(), R = sh.r; s.moveTo(0, R); s.lineTo(R * 0.866, -R / 2); s.lineTo(-R * 0.866, -R / 2); s.closePath(); g = new T.ShapeGeometry(s); }
      else if (sh.k === 'cone') g = new T.CircleGeometry(sh.r, 48, -Math.PI / 2 - half, half * 2);
      else if (sh.k === 'cross') { const a = sh.w / 2, l = sh.l, s = new T.Shape(); [[-a, -l], [a, -l], [a, -a], [l, -a], [l, a], [a, a], [a, l], [-a, l], [-a, a], [-l, a], [-l, -a], [-a, -a]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); g = new T.ShapeGeometry(s); }
      else return null;
      g.rotateX(-Math.PI / 2); GEO.set(k, g); return g;
    }
    const zoneMat = () => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide });
    function zoneMesh(i) { let m = ZP[i]; if (!m) { m = new T.Mesh(undefined, zoneMat()); m.renderOrder = 2; scene.add(m); ZP[i] = m; const e = new T.LineSegments(undefined, new T.LineBasicMaterial({ transparent: true, depthWrite: false })); e.renderOrder = 3; scene.add(e); m._e = e; } return m; }
    const EDG = new Map(); const edgeOf = g => { let e = EDG.get(g); if (!e) { e = new T.EdgesGeometry(g, 1); EDG.set(g, e); } return e; };

    function playerMesh(p) {
      let g = PL.get(p.id); if (g) return g;
      g = new T.Group(); const col = new T.Color(RC[p.role] || '#888');
      const mat = new T.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.05, emissive: 0x000000 });
      const body = new T.Mesh(new T.CapsuleGeometry(0.42, 0.85, 4, 14), mat); body.position.y = 0.85; body.castShadow = true; g.add(body);
      const nose = new T.Mesh(new T.ConeGeometry(0.22, 0.5, 12).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })); nose.position.set(0, 1.05, 0.5); g.add(nose);
      const base = new T.Mesh(new T.RingGeometry(0.55, 0.72, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); base.position.y = 0.03; g.add(base);
      const cage = new T.Mesh(new T.BoxGeometry(1.9, 2.5, 1.9), new T.MeshStandardMaterial({ color: 0xa9a6b8, transparent: true, opacity: 0.55, roughness: 0.9 })); cage.position.y = 1.25; cage.castShadow = true; cage.visible = false; g.add(cage);
      const plate = new T.Sprite(new T.SpriteMaterial({ depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false })); plate.center.set(0.5, 1.25); plate.renderOrder = 5; g.add(plate);
      // 눈 (주둥이랑 같이 보면 오리 같아서 귀여움)
      const eyeW = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), eyeB = new T.MeshBasicMaterial({ color: 0x111111 });
      [-1, 1].forEach(sx => { const ew = new T.Mesh(new T.SphereGeometry(0.13, 14, 10), eyeW); ew.position.set(sx * 0.17, 0.42, 0.33); body.add(ew); const pu = new T.Mesh(new T.SphereGeometry(0.065, 10, 8), eyeB); pu.position.set(sx * 0.17, 0.43, 0.44); body.add(pu); });
      nose.material.color.set(0xffa928);
      g.scale.setScalar(1.5); g.userData = { mat, body, nose, base, cage, col, plate, pk: '' }; scene.add(g); g.userData.pick = { k: 'pl', id: p.id }; PL.set(p.id, g); return g;
    }
    // 필드 기물·쫄: 이름으로 실제 모습에 가깝게 (골렘 · 심핵 · 물거품/회오리 · 불/물 구체 · 모그 · 촉수 · 꼬리 · 사하긴 …)
    const SM = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.8 }, o || {}));
    function objModel(n) {
      const G = new T.Group(); let anim = null;
      if (/말뚝|nail/i.test(n)) { const rock = SM(0x241612, { roughness: 0.9, flatShading: true }), sp = new T.Mesh(new T.ConeGeometry(0.9, 4.2, 6, 3), rock); sp.position.y = 2.1; // 염옥의 말뚝: 용암 금이 빛나는 검은 가시
        const vein = new T.Mesh(new T.ConeGeometry(0.94, 4.24, 6, 3), new T.MeshBasicMaterial({ color: 0xff7a1a, wireframe: true, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); vein.position.y = 2.1;
        const glow = new T.Mesh(new T.CircleGeometry(1.8, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })); glow.position.y = 0.04; G.add(sp, vein, glow);
        anim = t => { const q = 0.55 + 0.45 * Math.sin(t * 3); vein.material.opacity = 0.45 + q * 0.5; glow.material.opacity = 0.25 + q * 0.35; }; }
      else if (/골렘|golem/i.test(n)) { const st = SM(0x7d6e5c, { flatShading: true });
        const body = new T.Mesh(new T.BoxGeometry(2.2, 2.2, 1.5), st); body.position.y = 2.2; const head = new T.Mesh(new T.DodecahedronGeometry(0.75, 0), st); head.position.y = 3.8;
        const eye = new T.Mesh(new T.SphereGeometry(0.16, 10, 8), new T.MeshBasicMaterial({ color: 0xffb040 })); eye.position.set(0, 3.85, 0.62);
        [-1, 1].forEach(sx => { const arm = new T.Mesh(new T.BoxGeometry(0.7, 2.1, 0.7), st); arm.position.set(sx * 1.5, 1.9, 0); G.add(arm); const leg = new T.Mesh(new T.BoxGeometry(0.8, 1.2, 0.8), st); leg.position.set(sx * 0.6, 0.6, 0); G.add(leg); });
        G.add(body, head, eye); G.scale.setScalar(1.4); }
      else if (/심핵|heart|코어|core/i.test(n)) { const h = new T.Mesh(new T.OctahedronGeometry(2.6, 0), SM(0xff3a4a, { emissive: 0xff1030, emissiveIntensity: 0.8, roughness: 0.3, flatShading: true })); h.position.y = 3.4; h.scale.y = 1.3; G.add(h);
        anim = t => { const k = 1 + 0.12 * Math.sin(t * 6); h.scale.set(k, k * 1.3, k); h.rotation.y = t * 0.8; }; }
      else if (/물거품|소용돌이|회오리|토네이도|tornado|plume|whirl|cyclone|돌풍/i.test(n)) { const water = /물|수|wave|water/.test(n), col = water ? 0x4fb3ff : 0x7fe3a0;
        const c1 = new T.Mesh(new T.ConeGeometry(1.6, 4.2, 24, 4, true).rotateX(Math.PI), new T.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, emissive: col, emissiveIntensity: 0.3 })); c1.position.y = 2.1;
        const c2 = c1.clone(); c2.scale.setScalar(0.6); c2.position.y = 2.4; G.add(c1, c2); anim = t => { c1.rotation.y = t * 4; c2.rotation.y = -t * 6; }; }
      else if (/구체|orb|sphere|불꽃|화염|불덩이|fire|flame/i.test(n)) { const fire = /화염|불|fire|flame/i.test(n), col = fire ? 0xff7a1a : /얼음|ice/i.test(n) ? 0x9fe3ff : /번개|雷|thunder/i.test(n) ? 0xb48cff : 0xffd166;
        const o = new T.Mesh(new T.SphereGeometry(1.1, 24, 18), new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.3 })); o.position.y = 2;
        const halo = new T.Mesh(new T.SphereGeometry(1.6, 20, 14), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.22, depthWrite: false })); halo.position.y = 2; G.add(o, halo);
        anim = t => { const y = 2 + 0.3 * Math.sin(t * 2.5); o.position.y = halo.position.y = y; halo.scale.setScalar(1 + 0.12 * Math.sin(t * 5)); }; }
      else if (/모그|쿠뿌|뿌쿠|moogle|kupo/i.test(n)) { const w = SM(0xf6f2ea), body = new T.Mesh(new T.SphereGeometry(0.85, 20, 16), w); body.position.y = 1; const head = new T.Mesh(new T.SphereGeometry(0.7, 20, 16), w); head.position.y = 2.1;
        const pom = new T.Mesh(new T.SphereGeometry(0.28, 14, 10), SM(0xff4f8a, { emissive: 0x661030 })); pom.position.y = 3.25; const st = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.5, 6), SM(0x333333)); st.position.y = 2.9;
        [-1, 1].forEach(sx => { const wg = new T.Mesh(new T.ConeGeometry(0.35, 0.8, 4).rotateZ(sx * Math.PI / 2), SM(0xb48cff)); wg.position.set(sx * 0.95, 1.3, -0.3); G.add(wg); });
        G.add(body, head, pom, st); anim = t => { pom.position.y = 3.25 + 0.08 * Math.sin(t * 6); }; }
      else if (/촉수|tentacle/i.test(n)) { const c = SM(0x8a4fb0), seg = []; for (let k = 0; k < 5; k++) { const m = new T.Mesh(new T.CylinderGeometry(0.55 - k * 0.09, 0.65 - k * 0.09, 1.1, 12), c); m.position.y = 0.55 + k * 1.05; G.add(m); seg.push(m); }
        anim = t => seg.forEach((m, k) => { m.position.x = Math.sin(t * 2 + k * 0.6) * k * 0.18; }); }
      else if (/꼬리|tail/i.test(n)) { const c = SM(0x3c7fb0, { roughness: 0.5 }); for (let k = 0; k < 4; k++) { const m = new T.Mesh(new T.SphereGeometry(0.9 - k * 0.15, 16, 12), c); m.position.set(0, 0.8 + k * 0.9, -k * 0.4); G.add(m); } const fin = new T.Mesh(new T.ConeGeometry(0.6, 1.4, 4), c); fin.position.set(0, 4.3, -1.6); G.add(fin); }
      else if (/사하긴|sahagin|어인/i.test(n)) { const c = SM(0x3d8f8a), b = new T.Mesh(new T.CylinderGeometry(0.55, 0.7, 1.7, 14), c); b.position.y = 0.95; const h = new T.Mesh(new T.ConeGeometry(0.55, 0.9, 12).rotateX(Math.PI / 2), c); h.position.set(0, 2.05, 0.2); const sp = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.6, 6), SM(0xd8c08a)); sp.position.set(0.7, 1.4, 0.2); G.add(b, h, sp); }
      else if (/드래곤|dragon|용$/i.test(n)) { const c = SM(0x5a3d7a), b = new T.Mesh(new T.SphereGeometry(1.1, 18, 14), c); b.scale.set(1, 0.8, 1.5); b.position.y = 1.6; const h = new T.Mesh(new T.ConeGeometry(0.5, 1.4, 10).rotateX(Math.PI / 2), c); h.position.set(0, 2.2, 1.8);
        [-1, 1].forEach(sx => { const w = new T.Mesh(new T.ConeGeometry(1.2, 2.4, 3).rotateZ(sx * Math.PI / 2), SM(0x7a5aa0, { side: T.DoubleSide })); w.position.set(sx * 1.8, 2.2, 0); G.add(w); }); G.add(b, h); }
      else return null;
      G.traverse(x => { if (x.isMesh) x.castShadow = true; }); return { m: G, anim };
    }
    function enemyMesh(e) {
      let g = EN.get(e.id); if (g) return g;
      g = new T.Group(); let m;
      // 이름으로 실제 모습(가루다 · 타이탄 · 리바이어선 · 라무 · 시바 · 모그 · 이프리트 · 말뚝 · 간수 · 사하긴 …) — 공략 3D와 같은 모형(models3d.js)
      const md = window.JamMD && e.k !== 'bomb' && e.k !== 'gaol' ? JamMD.build(T, String(e.n || ''), e.k === 'boss' ? 14 : 8, (BC.find(b => b[0].test(String(e.n || ''))) || [0, 0x9a6a5a])[1], [(parseInt(e.id, 16) || 0) % 97, 0]) : null;
      if (md) { m = new T.Group(); m.add(md.g); md.g.scale.setScalar((e.k === 'boss' ? 7.5 : 3.4) / md.top); if (e.k === 'boss') md.g.position.y = -2.1;
        md.g.traverse(x => { if (x.isMesh && !(x.material && x.material.blending === T.AdditiveBlending)) x.castShadow = true; }); if (md.anims.length) g.userData.anim = t => md.anims.forEach(f => f(t)); }
      else if (e.k === 'boss') {
        m = new T.Mesh(new T.CylinderGeometry(1.5, 1.8, 3.6, 32), new T.MeshStandardMaterial({ color: 0xb0283a, roughness: 0.6 })); m.position.y = 2.1;
        const top = new T.Mesh(new T.ConeGeometry(1.2, 1.6, 4).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xffb3b8 })); top.position.set(0, 3.2, 1.9); // 얼굴이 정면을 보여 주니 뾰족이는 뺌
        // 머리통 + 화난 눈 (사납게 째려봄)
        const head = new T.Mesh(new T.SphereGeometry(1.35, 28, 20), new T.MeshStandardMaterial({ color: 0x9e1f30, roughness: 0.55 })); head.position.y = 4.95; head.castShadow = true; g.add(head);
        const wM = new T.MeshStandardMaterial({ color: 0xfff4d6, roughness: 0.3, emissive: 0x332200 }), bM = new T.MeshBasicMaterial({ color: 0x0b0b0b });
        [-1, 1].forEach(sx => {
          const ew = new T.Mesh(new T.SphereGeometry(0.36, 16, 12), wM); ew.scale.set(1, 0.72, 0.6); ew.position.set(sx * 0.5, 5.05, 1.2); g.add(ew);
          const pu = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), bM); pu.position.set(sx * 0.42, 5.0, 1.42); g.add(pu);
          const br = new T.Mesh(new T.BoxGeometry(0.85, 0.2, 0.22), bM); br.position.set(sx * 0.5, 5.5, 1.22); br.rotation.z = sx * 0.5; br.rotation.y = sx * 0.25; g.add(br); });
        const mo = new T.Mesh(new T.TorusGeometry(0.38, 0.07, 8, 20, Math.PI), bM); mo.position.set(0, 4.42, 1.25); g.add(mo); // 입꼬리 내려간 입
        if (/이프리트|ifrit/i.test(e.n || '')) { const hm = new T.MeshStandardMaterial({ color: 0x2a201c, roughness: 0.4, flatShading: true }); // 이프리트: 머리 옆에서 뒤로 휘는 큰 뿔
          [-1, 1].forEach(sx => { const a1 = new T.Mesh(new T.CylinderGeometry(0.28, 0.45, 1.6, 8), hm); a1.position.set(sx * 1.25, 5.9, 0.2); a1.rotation.set(-0.4, 0, -sx * 0.8); g.add(a1);
            const a2 = new T.Mesh(new T.ConeGeometry(0.28, 1.8, 8), hm); a2.position.set(sx * 2.0, 6.9, -0.4); a2.rotation.set(-1.0, 0, -sx * 0.2); g.add(a2); }); }
        const fc = new T.Mesh(new T.CircleGeometry(5, 32, -Math.PI / 2 - 0.5, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xe5484d, transparent: true, opacity: 0.25, depthWrite: false })); fc.position.y = 0.02; g.add(fc);
      } else if (e.k === 'bomb') {
        m = new T.Mesh(new T.IcosahedronGeometry(0.95, 1), new T.MeshStandardMaterial({ color: 0xff9a3d, roughness: 0.7, flatShading: true })); m.position.y = 0.95;
        const ring = new T.Mesh(new T.RingGeometry(5.8, 6, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffaa3c, transparent: true, opacity: 0.6, depthWrite: false })); ring.position.y = 0.025; ring.visible = false; g.add(ring); g.userData.ring = ring; // 폭발 범위는 시전(대폭발) 장판으로 보여 줌
      } else if (e.k === 'gaol') { m = new T.Mesh(new T.BoxGeometry(1.8, 2.4, 1.8), new T.MeshStandardMaterial({ color: 0xa9a6b8, roughness: 0.9 })); m.position.y = 1.2; }
      else if (/감옥|gaol/i.test(e.n)) { m = new T.Mesh(new T.DodecahedronGeometry(1.15, 0), new T.MeshStandardMaterial({ color: 0x8d7a66, roughness: 0.85, flatShading: true })); m.position.y = 1.15; } // 걸어다니는 쫄(감옥 간수)
      else { const o = objModel(String(e.n || '')); if (o) { m = o.m; if (o.anim) g.userData.anim = o.anim; } else { // 모형 없는 쫄: 보스처럼 눈 달린 작은 몸통(바라보는 쪽 = 앞)
          m = new T.Group(); const bm = new T.MeshStandardMaterial({ color: 0xb0637a, roughness: 0.55 }), wM = new T.MeshStandardMaterial({ color: 0xfff4d6, roughness: 0.3, emissive: 0x332200 }), kM = new T.MeshBasicMaterial({ color: 0x0b0b0b });
          const b = new T.Mesh(new T.SphereGeometry(1, 22, 16), bm); b.scale.set(1, 0.9, 0.95); b.position.y = 1.05; b.castShadow = true; m.add(b);
          [-1, 1].forEach(sx => { const ew = new T.Mesh(new T.SphereGeometry(0.3, 14, 10), wM); ew.scale.set(1, 0.8, 0.6); ew.position.set(sx * 0.36, 1.3, 0.82); m.add(ew);
            const pu = new T.Mesh(new T.SphereGeometry(0.13, 10, 8), kM); pu.position.set(sx * 0.32, 1.27, 1.0); m.add(pu);
            const br = new T.Mesh(new T.BoxGeometry(0.5, 0.11, 0.12), kM); br.position.set(sx * 0.36, 1.62, 0.86); br.rotation.z = sx * 0.45; m.add(br); }); } }
      m.castShadow = true; g.add(m); g.userData.m = m; scene.add(g); g.userData.pick = { k: 'en', id: e.id }; EN.set(e.id, g); return g;
    }

    // 이름표: 말 머리 위에 붙는 판(3D 물체라 앞사람이 뒷사람 이름표를 자연스럽게 가림 → 글자끼리 뒤엉키지 않음)
    const plateTex = (slot, name, role, dd) => { const c = document.createElement('canvas'), H = 96, ctx = c.getContext('2d'); ctx.font = `900 54px ${FONT}`; const sw = slot ? ctx.measureText(slot).width + 34 : 0; ctx.font = `800 58px ${FONT}`; const nw = ctx.measureText(name).width;
      const W = Math.ceil(sw + nw + 44); c.width = W; c.height = H; ctx.fillStyle = dd ? 'rgba(80,78,90,.9)' : 'rgba(14,12,20,.96)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(2, 6, W - 4, H - 12, 40) : ctx.rect(2, 6, W - 4, H - 12); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = dd ? '#8c8999' : (RC[role] || '#888'); ctx.stroke();
      ctx.textBaseline = 'middle'; let x = 18; if (slot) { ctx.fillStyle = dd ? '#6d6a78' : (RC[role] || '#888'); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 4, 16, sw - 8, H - 32, 30) : ctx.rect(x - 4, 16, sw - 8, H - 32); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 54px ${FONT}`; ctx.fillText(slot, x + 9, H / 2 + 2); x += sw; }
      ctx.fillStyle = dd ? '#d0cdd8' : '#fff'; ctx.font = `800 58px ${FONT}`; ctx.fillText(name, x, H / 2 + 2); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return { tx, ar: W / H }; };
    let fol = '', last = null, shake = 0; const GC = {};
    const isFallFx = n => { const M = window.JAM_MECH; if (M && M.fallKind) { const k = M.fallKind(o.zone || '', n); return k === 'sky' || k === 'swoop' || k === 'dive' || (k === 'leap' && LEAPN.test(n)); } return FALL.test(n); }; // 흉조 말고 다른 내려찍기는 장판 그대로 보여줌
    const SWOOP0 = /유성 폭풍|meteor stream/i, SWOOP = { test: n => SWOOP0.test(n) || !!(window.JAM_MECH && window.JAM_MECH.fallKind && window.JAM_MECH.fallKind(o.zone || '', n) === 'swoop') }, LEAPN = /흉조의 강하|raven dive/i, DDIVE = /달라가브 강하|dalamud dive/i, FALL = /운석|낙하|강하|붕괴|천지|플레어|유성|떨어|추락|낙석|별조각|혜성|메테오|meteor|dive|comet|flare|plummet|fall|crash|impact/i, FIRE = /플레어|화염|불|태양|flare|fire|blaze|sun/i, FXN = 24, FX = [];
    const RUSH = new Map();
    function rushObj(nm, clone) { const key = nm + (clone ? '#c' : ''); if (RUSH.has(key)) return RUSH.get(key); let R = null;
      const md = nm && window.JamMD ? JamMD.build(T, nm, 14, (BC.find(b => b[0].test(nm)) || [0, 0x8a5a6a])[1], [7, 0]) : null;
      let mg = md && md.g; if (mg) { mg.scale.setScalar(7.5 / md.top); mg.position.y = -2.1; }
      else { mg = new T.Group(); const bm = new T.MeshStandardMaterial({ color: 0xb0283a, roughness: 0.6 }); const b = new T.Mesh(new T.CylinderGeometry(1.5, 1.8, 3.6, 24), bm); b.position.y = 1.8; const h = new T.Mesh(new T.SphereGeometry(1.35, 20, 14), bm); h.position.y = 4.6; mg.add(b, h); } // 모형이 없는 보스: 기본 몸통 잔상
      if (mg) { const g = new T.Group(), mats = []; g.add(mg);
        mg.traverse(x => { if (!x.material) return; const ms = [].concat(x.material).map(m => { const q = m.clone(); q.transparent = true; q.depthWrite = false; q.userData.op = (clone ? 0.5 : 0.85) * (m.opacity == null ? 1 : m.opacity); if (q.emissive) { q.emissive.setHex(0xff4a2a); q.emissiveIntensity = 0.35; } mats.push(q); return q; }); x.material = Array.isArray(x.material) ? ms : ms[0]; });
        const st = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, -0.5, 0).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }));
        g.visible = st.visible = false; scene.add(g, st); R = { g, st, mats, anim: md && md.anims.length ? t => md.anims.forEach(f => f(t)) : null }; }
      RUSH.set(key, R); return R; }
    let RWM = null;
    function fxObj(i) { let g = FX[i];
      if (!g) { g = new T.Group(); scene.add(g); FX[i] = g;
        const add = (m, ro) => { m.renderOrder = ro || 5; m.visible = false; scene.add(m); return m; };
        g.rock = add(new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: 0x6b4a36, emissive: 0xff6a1a, roughness: 0.9, flatShading: true })));
        g.trail = add(new T.Mesh(new T.ConeGeometry(1, 1, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })));
        g.dot = add(new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false })), 3);
        g.flash = add(new T.Mesh(new T.CylinderGeometry(0.25, 1, 1, 40, 1, true).translate(0, 0.5, 0), new T.MeshBasicMaterial({ color: 0xffb070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })));
        g.wave = add(new T.Mesh(new T.RingGeometry(0.9, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd7a8, transparent: true, depthWrite: false, side: T.DoubleSide })), 4);
        g.crater = add(new T.Mesh(new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x1a1210, transparent: true, depthWrite: false })), 3);
        g.deb = []; for (let k = 0; k < 10; k++) g.deb.push(add(new T.Mesh(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: 0x7a5a42, roughness: 1, flatShading: true }))));
        { const b = new T.Group(), bm = new T.MeshStandardMaterial({ color: 0x8a5cf0, emissive: 0x5a2fd0, emissiveIntensity: 0.6, roughness: 0.6, side: T.DoubleSide });
          const body = new T.Mesh(new T.SphereGeometry(0.5, 14, 10), bm); body.scale.set(0.8, 0.7, 1.5); b.add(body);
          const head = new T.Mesh(new T.SphereGeometry(0.34, 12, 8), bm); head.position.set(0, 0.18, 0.78); b.add(head);
          const beak = new T.Mesh(new T.ConeGeometry(0.12, 0.42, 8).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: 0xffc23f, emissive: 0xaa6a00, roughness: 0.5 })); beak.position.set(0, 0.14, 1.18); b.add(beak);
          const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.45, 0, 0, -0.45, 1.9, 0, -0.75], 3)); wg.computeVertexNormals();
          b.wl = new T.Mesh(wg, bm); b.wr = new T.Mesh(wg, bm); b.wr.scale.x = -1; b.add(b.wl, b.wr);
          const tail = new T.Mesh(new T.ConeGeometry(0.35, 0.8, 3).rotateX(-Math.PI / 2), bm); tail.position.set(0, 0, -0.95); b.add(tail);
          b.mat = bm; g.bird = add(b); }
        g.all = [g.rock, g.trail, g.dot, g.flash, g.wave, g.crater, g.bird, ...g.deb];
        Object.defineProperty(g, 'visible', { set(v) { if (!v) { g.all.forEach(m => { m.visible = false; }); if (g.el && g.elOn) { g.el.hide(); g.elOn = 0; } } }, get() { return true; } }); }
      if (g._bm) { g._bm = 0; g.dot.material.color.set(0x000000); g.flash.material.color.set(0xffb070); g.wave.material.color.set(0xffd7a8); } // 빔 쉐어가 바꾼 색 되돌림
      g.all.forEach(m => { m.visible = false; }); if (g.el && g.elOn) { g.el.hide(); g.elOn = 0; } return g; }
    function update(S) {
      last = S; lblList = []; shake = 0; if (S.vr) fitT = Math.min(R, S.vr);
      if (FT && S.fl) { const F = S.fl; FLG.forEach(g => { g.visible = false; }); BRG.forEach(m => { if (m) m.visible = false; });
        F.vis.forEach(V => { const g = FLG[V.i]; if (!g) return; g.visible = true; g.position.y = V.y; const sc = 0.92 + 0.08 * V.a; g.scale.set(sc, 1, sc);
          if (V.st) g.userData.tiles.forEach((tl, k) => { const st = V.st[k], fq = V.fall[k]; tl.ck.visible = st >= 1;
            if (st === 2 && fq == null) { tl.g.visible = false; return; } tl.g.visible = true; tl.g.position.y = fq != null ? -fq * fq * 16 : 0; tl.g.rotation.set(fq != null ? fq * 0.5 * (k % 2 ? 1 : -1) : 0, 0, fq != null ? fq * 0.3 : 0); if (fq != null && fq < 0.5) shake = Math.max(shake, 0.1); if (fq != null && fq < 0.8) { const wp = new T.Vector3(); tl.g.getWorldPosition(wp); label('flf' + V.i + '_' + k, new T.Vector3(wp.x, 2.2, wp.z), 'zl', '칸 부서짐!'); } }); });
        if (F.br && BRG[F.br.k]) { const m = BRG[F.br.k]; m.visible = true; bridgeM.opacity = F.br.al; if (F.br.n) label('flbr', P3((F.br.a[0] + F.br.b[0]) / 2, (F.br.a[1] + F.br.b[1]) / 2, 1.2), 'zl', esc(F.br.n)); }
        const nx = F.v.cx - cx, nz = F.v.cy - cy, ch = Math.abs(nx - vC.x) + Math.abs(nz - vC.z) + Math.abs(F.v.hw - vHW) + Math.abs(F.v.hh - vHH) > 0.05;
        vC.set(nx, 0, nz); vHW = F.v.hw; vHH = F.v.hh;
        if (ch) { fixedLbl.forEach(L => { const dx = L.key === 'cp동' ? 1 : L.key === 'cp서' ? -1 : 0, dz = L.key === 'cp남' ? 1 : L.key === 'cp북' ? -1 : 0; L.pos.set(nx + dx * (vHW + 1.8), 0.1, nz + dz * (vHH + 1.8)); });
          sun.position.set(nx + R * 0.6, R * 2, nz + R * 0.9); sun.target.position.copy(vC); sun.target.updateMatrixWorld(); if (!moved && !fol) view(curView); } }
      // 대지 붕괴: 낭떠러지(판 가장자리 없어짐) · 무너질 때 조각이 떨어짐 · 시전 중 범위
      { const G = S.gc; if (!GC.abyss) { GC.abyss = new T.Mesh(new T.RingGeometry(0.98, 1.08, 128).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x07060b })); GC.abyss.position.y = 0.035; scene.add(GC.abyss);
          GC.edge = new T.Mesh(new T.RingGeometry(0.985, 1, 128).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x6b4a2e })); GC.edge.position.y = 0.04; scene.add(GC.edge);
          const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(229,40,60,.75)'); gr.addColorStop(.35, 'rgba(229,72,77,.35)'); gr.addColorStop(1, 'rgba(229,72,77,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
          GC.prox = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); GC.prox.position.y = 0.045; scene.add(GC.prox);
          GC.warn = new T.Mesh(new T.RingGeometry(0.5, 1, 128).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff8c28, transparent: true, opacity: 0.35, depthWrite: false })); GC.warn.position.y = 0.05; scene.add(GC.warn);
          GC.chunks = []; const N = 36; for (let i = 0; i < N; i++) { const m = new T.Mesh(new T.RingGeometry(0.5, 1, 4, 1, i / N * Math.PI * 2 + 0.01, Math.PI * 2 / N - 0.02).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x5a4636, transparent: true, side: T.DoubleSide })); m.visible = false; scene.add(m); GC.chunks.push(m); } }
        GC.abyss.material.color.set(lightOn ? 0xcfccd8 : 0x07060b);
        const show = !!(G && G.r < R - 0.5); GC.abyss.visible = GC.edge.visible = show;
        if (show && GC._r !== G.r) { GC._r = G.r; GC.abyss.scale.setScalar(1); GC.abyss.geometry.dispose(); GC.abyss.geometry = new T.RingGeometry(G.r, R * 1.03, 128).rotateX(-Math.PI / 2); GC.edge.geometry.dispose(); GC.edge.geometry = new T.RingGeometry(G.r - 0.25, G.r, 128).rotateX(-Math.PI / 2); }
        const cr = G && G.cr; GC.chunks.forEach((m, i) => { if (!cr) { m.visible = false; return; } const dl = ((i * 37) % 11) / 11 * .35, qq = Math.max(0, Math.min(1, (cr.q - dl) / .55)); m.visible = qq < 1;
          if (m.userData.r0 !== cr.r0) { m.geometry.dispose(); m.geometry = new T.RingGeometry(cr.r1, cr.r0, 4, 1, i / GC.chunks.length * Math.PI * 2 + 0.01, Math.PI * 2 / GC.chunks.length - 0.02).rotateX(-Math.PI / 2); m.userData.r0 = cr.r0; }
          m.position.y = 0.06 - qq * qq * 9; m.rotation.x = qq * 0.4 * (i % 2 ? 1 : -1); m.material.opacity = 1 - qq; m.material.color.set(qq > 0 ? 0x5a4636 : (lightOn ? 0xffffff : 0x34323f)); });
        if (cr && cr.q < .6) shake = Math.max(shake, 0.12);
        const w = G && G.warn; GC.prox.visible = GC.warn.visible = !!w;
        if (w) { GC.prox.position.x = w.x - cx; GC.prox.position.z = w.y - cy; GC.prox.scale.set(R * 1.1, 1, R * 1.1); GC.prox.material.opacity = 0.7 + 0.3 * w.q;
          GC.warn.visible = w.r1 < w.r0 - 0.5; if (GC.warn.visible) { const wk = w.r1.toFixed(1) + ':' + w.r0.toFixed(1); if (GC._wk !== wk) { GC._wk = wk; GC.warn.geometry.dispose(); GC.warn.geometry = new T.RingGeometry(w.r1, w.r0, 128).rotateX(-Math.PI / 2); } GC.warn.material.opacity = 0.25 + 0.15 * Math.sin(performance.now() / 150);
            label('gcw', P3(cx, cy + (w.r1 + w.r0) / 2, 0.3), 'zl', '여기 무너짐'); } } }
      // 필드 마커
      const wmSeen = new Set();
      (S.wm || []).forEach(m => { const k = 'w' + m.i; wmSeen.add(k); let g = WM.get(k); const col = new T.Color(WMC[m.i % 4]);
        if (!g) { g = new T.Mesh(m.i < 4 ? new T.RingGeometry(1.05, 1.35, 40).rotateX(-Math.PI / 2) : new T.PlaneGeometry(2.4, 2.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: m.i < 4 ? 0.9 : 0.35, depthWrite: false })); scene.add(g); WM.set(k, g); }
        g.position.copy(P3(m.x, m.y, 0.03)); g.visible = true; label(k, P3(m.x, m.y, 0.05), 'wl', `<span style="color:${WMC[m.i % 4]}">${WML[m.i] || '?'}</span>`); });
      WM.forEach((g, k) => { if (!wmSeen.has(k)) g.visible = false; });
      // 장판
      let zi = 0;
      (S.z || []).forEach(z => { const g = zoneGeo(z.sh); if (!g) return; const m = zoneMesh(zi), e = m._e; zi++;
        m.geometry = g; e.geometry = edgeOf(g); m.visible = !z.later; e.visible = true;
        const p = P3(z.x, z.y, 0.04 + zi * 0.004); m.position.copy(p); e.position.copy(p); const ry = z.sh.k === 'tgt' ? 0 : (z.h || 0); m.rotation.y = ry; e.rotation.y = ry;
        const a = z.a == null ? 1 : z.a;
        if (z.kind === 'hit') { const el = window.JamEL && JamEL.EL(z.n), C = el && JamEL.COL[el]; m.material.color.set(C ? C.h : 0xff3b30); m.material.opacity = 0.55 * a; e.material.color.set(C ? C.s : 0xffd0c8); e.material.opacity = a; }
        else if (z.kind === 'tgt') { m.material.color.set(0xffc23f); m.material.opacity = (0.2 + 0.3 * (z.u || 0)) * a; e.material.color.set(0xffd23f); e.material.opacity = 0.9 * a; }
        else { m.material.color.set(0xff7a1a); m.material.opacity = (0.16 + 0.34 * (z.u || 0)) * a; e.material.color.set(z.later ? 0xffb070 : 0xffa040); e.material.opacity = (z.later ? 0.7 : 0.95) * a; }
        if (z.label) { const f = z.sh.k === 'line' ? z.sh.l * 0.35 : z.sh.k === 'cone' ? z.sh.r * 0.55 : 0, hh = z.h || 0; label('z' + zi, P3(z.x + Math.sin(hh) * f, z.y + Math.cos(hh) * f, 0.1), 'zl', esc(z.label)); } });
      for (let i = zi; i < ZP.length; i++) { ZP[i].visible = false; ZP[i]._e.visible = false; }
      // 실감 효과: 하늘에서 떨어지는 공격(운석·별조각·메가플레어·강하…) = 시전 끝 1초 동안 위에서 떨어지고, 터지면 섬광·충격파·파편·패인 자국·화면 흔들림
      { let fi = 0; const seen = new Set();
        // 침공편 4 천지붕괴 기둥: 꽂힌 뒤 열전자 폭발이 끝날 때까지 서 있음 — 맨 먼저 그려서 늘 같은 효과 칸(0번)을 씀 (다른 효과가 많아 칸이 모자라면 깜빡이던 문제)
        (S.pil || []).forEach(z => { if (fi >= FXN) return; const f = fxObj(fi++); f.rock.visible = true; f.trail.visible = false; f.rock.material.color.set(0xe8e2ff); f.rock.material.emissive.set(0x9a7cff); f.rock.material.emissiveIntensity = 1.0;
          f.rock.material.transparent = true; f.rock.material.opacity = z.fade; f.rock.position.copy(P3(z.x, z.y, 9)); f.rock.scale.set(1.1, 9, 1.1); f.rock.rotation.set(0, 0, 0);
          f.dot.visible = true; f.dot.position.copy(P3(z.x, z.y, 0.07)); f.dot.scale.setScalar(3); f.dot.material.opacity = 0.45 * z.fade; });
        // 빔 쉐어(열전자 광선): 하늘에서 가는 빛줄기가 내려와 머리에 닿고 → 꽝 하고 굵은 빛기둥 + 둘레 섬광 + 고리
        (S.beam || []).forEach(z => { if (fi >= FXN) return; const f = fxObj(fi++), H = 26; f._bm = 1;
          f.flash.visible = true; f.flash.material.color.set(0xbff3ff); f.flash.position.copy(P3(z.x, z.y, 0));
          f.dot.visible = true; f.dot.position.copy(P3(z.x, z.y, 0.08)); f.dot.material.color.set(0x7fe3ff); f.dot.scale.setScalar(z.r);
          if (z.pre) { const w = 0.12 + 0.35 * z.u, h = H * (0.35 + 0.65 * z.u); f.flash.position.copy(P3(z.x, z.y, H - h)); f.flash.scale.set(w, h, w); f.flash.material.opacity = 0.35 + 0.5 * z.u; f.dot.material.opacity = 0.1 + 0.25 * z.u;
            label('bm' + fi, P3(z.x + z.r * 0.9, z.y, 3), 'zl', '<span style="display:inline-block;padding:2px 9px;border-radius:999px;background:#0a6a8a;color:#fff">빔 쉐어</span>'); }
          else { const a = z.age, w = a / 900; f.flash.scale.set(z.r * 0.45 * (1 - w * 0.5), H, z.r * 0.45 * (1 - w * 0.5)); f.flash.material.opacity = a < 500 ? 0.95 * (1 - a / 500) + 0.1 : 0.1 * (1 - w); f.dot.material.opacity = 0.55 * (1 - w);
            if (w < 1) { f.wave.visible = true; f.wave.material.color.set(0xbff3ff); f.wave.position.copy(P3(z.x, z.y, 0.1)); f.wave.rotation.x = 0; f.wave.scale.setScalar(z.r * (1 + w * 0.7)); f.wave.material.opacity = 1 - w; }
            if (a < 900) label('bm' + fi, P3(z.x + z.r * 0.9, z.y, 3), 'zl', `<span style="display:inline-block;font-size:14px;padding:2px 10px;border-radius:999px;background:${z.n >= 2 ? '#0a6a8a' : '#d0283a'};color:#fff">${z.n >= 2 ? z.n + '명이 나눠 맞음' : '혼자 맞음!'}</span>`);
            if (a < 260) shake = Math.max(shake, 0.35 * (1 - a / 260)); } });
        // 날아와서 머리를 치고 가는 공격(침공편 4 「유성 폭풍」 = 분신 새): 바깥에서 낮게 날아와 머리를 툭 → 반대쪽으로 날아감
        const bird = (f, z, u) => { const dx = z.x - cx, dy = z.y - cy, L = Math.hypot(dx, dy), ux = L > 1 ? dx / L : 0.6, uy = L > 1 ? dy / L : -0.8, D0 = 20;
          const x = z.x + ux * D0 * u, y = z.y + uy * D0 * u, h = 2.3 + Math.abs(u) * Math.abs(u) * 7; f.bird.visible = true; f.bird.mat.color.set(0x8a5cf0); f.bird.mat.emissive.set(0x5a2fd0); f.bird.position.copy(P3(x, y, h)); f.bird.scale.setScalar(1.35);
          f.bird.rotation.set(u > 0 ? 0.35 * Math.min(1, u * 3) : -0.45 * Math.min(1, -u * 3), Math.atan2(-ux, -uy), 0); const fl = Math.sin(performance.now() / 55) * 0.7; f.bird.wl.rotation.z = fl; f.bird.wr.rotation.z = -fl; };
        (S.fall || []).forEach(z => { if (fi >= FXN || !SWOOP.test(z.n)) return; const f = fxObj(fi++), q = z.rem / 1100; bird(f, z, q);
          f.dot.visible = true; f.dot.position.copy(P3(z.x, z.y, 0.07)); f.dot.scale.setScalar(0.9 + (1 - q) * 0.5); f.dot.material.opacity = 0.2 + (1 - q) * 0.35; });
        (S.imp || []).forEach(z => { if (fi >= FXN || !SWOOP.test(z.n) || z.age > 1100) return; const f = fxObj(fi++), a = z.age; bird(f, z, -a / 1100);
          if (a < 300) { f.wave.visible = true; f.wave.position.copy(P3(z.x, z.y, 2.2)); f.wave.rotation.x = 0; f.wave.scale.setScalar(0.6 + a / 300 * 1.6); f.wave.material.opacity = (1 - a / 300) * 0.95; label('sw' + fi, P3(z.x, z.y, 4.6), 'zl', '<span style="font-size:15px;color:#ffe14d">툭!</span>'); } });
        // 달라가브 강하: 용이 된 넬이 하늘에서 수직으로 꽂힘(운석 아님) → 착지 충격파만
        const dragon = (f, z, h, al) => { f.bird.visible = true; f.bird.mat.color.set(0x9b1b30); f.bird.mat.emissive.set(0x4a0010); f.bird.position.copy(P3(z.x, z.y, h)); f.bird.scale.setScalar(3.4); f.bird.rotation.set(1.25, 0, 0); const fl = Math.sin(performance.now() / 90) * 0.35 + 0.5; f.bird.wl.rotation.z = fl; f.bird.wr.rotation.z = -fl; };
        (S.fall || []).forEach(z => { if (fi >= FXN || !DDIVE.test(z.n)) return; const f = fxObj(fi++), q = z.rem / 1100; dragon(f, z, 2 + Math.pow(q, 1.3) * 26);
          f.dot.visible = true; f.dot.position.copy(P3(z.x, z.y, 0.07)); f.dot.scale.setScalar(2 + (1 - q) * 3); f.dot.material.opacity = 0.2 + (1 - q) * 0.45; });
        (S.imp || []).forEach(z => { if (fi >= FXN || !DDIVE.test(z.n) || z.age > 1100) return; const f = fxObj(fi++), a = z.age, w = a / 750; if (a < 500) dragon(f, z, 2 + Math.pow(a / 500, 2) * 20);
          if (w < 1) { f.wave.visible = true; f.wave.position.copy(P3(z.x, z.y, 0.09)); f.wave.rotation.x = 0; f.wave.scale.setScalar(2 + w * 9); f.wave.material.opacity = (1 - w) * 0.9; }
          if (a < 380) shake = Math.max(shake, 0.5 * (1 - a / 380)); });
        // 돌진(고속 돌진 · 진홍 회오리 · 분신 돌진 …): 직선 장판이 터지는 순간 시전자 모형(반투명 잔상)이 줄을 따라 한 번에 내달림 + 꼬리 빛 — 공략 3D와 같은 분류표('charge')
        RUSH.forEach(R => { if (R) R.g.visible = R.st.visible = false; });
        (S.rush || []).forEach(z => { const R = rushObj(z.who, z.clone); if (!R || R.g.visible) return; const yaw = Math.atan2(z.ux, z.uy);
          const k = Math.min(1, z.age / 520), w = k * k * (3 - 2 * k), x = z.x0 + z.ux * z.L * w, y = z.y0 + z.uy * z.L * w, fade = z.age < 520 ? 1 : 1 - (z.age - 520) / 380;
          R.g.visible = true; R.g.position.copy(P3(x, y, z.fly ? 2.6 : Math.abs(Math.sin(z.age / 45)) * 0.15)); R.g.rotation.set(0, yaw, 0); R.mats.forEach(m => { m.opacity = m.userData.op * fade; }); R.anim && R.anim(z.age / 1000);
          R.st.visible = true; R.st.position.copy(P3(x, y, 0.12)); R.st.rotation.set(0, yaw, 0); R.st.scale.set(Math.max(1.5, z.w * 0.5), 1, Math.max(0.1, z.L * w)); R.st.material.opacity = 0.55 * fade;
          if (z.age < 200) shake = Math.max(shake, 0.2); });
        (S.fall || []).forEach(z => { if (fi >= FXN || SWOOP.test(z.n) || DDIVE.test(z.n) || LEAPN.test(z.n)) return; const f = fxObj(fi++), q = z.rem / 1100, hgt = Math.pow(q, 1.5) * 24, sz = Math.max(0.7, Math.min(3.2, z.r * 0.32)), fire = FIRE.test(z.n);
          f.rock.visible = f.trail.visible = true; f.rock.material.transparent = false; f.rock.material.opacity = 1; const LK = window.JAM_MECH && JAM_MECH.fallLook ? JAM_MECH.fallLook(o.zone || '', z.n) : { k: 'rock', body: 0x6b4a36, glow: 0xff6a1a, trail: 0xffa040 }; f.rock.material.color.set(LK.body); f.rock.material.emissive.set(LK.glow); f.trail.material.color.set(LK.trail); f.rock.material.emissiveIntensity = LK.k === 'fire' ? 1.4 : LK.k === 'rock' ? 0.55 + (1 - q) * 0.6 : 0.9 + (1 - q) * 0.5;
          if (/천지\s?붕괴|heavensfall/i.test(z.n)) { f.trail.visible = false; f.rock.material.color.set(0xe8e2ff); f.rock.material.emissive.set(0x9a7cff); f.rock.material.emissiveIntensity = 1.1 + (1 - q) * 0.8; // 정가운데로 곧게 꽂히는 막대
            f.rock.position.copy(P3(z.x, z.y, hgt + 9)); f.rock.scale.set(1.1, 9, 1.1); f.rock.rotation.set(0, q * 3, 0); f.dot.visible = true; f.dot.position.copy(P3(z.x, z.y, 0.07)); f.dot.scale.setScalar(2.4 * (1.6 - q * 0.9)); f.dot.material.opacity = 0.3 + (1 - q) * 0.5; return; }
          const ox = q * 6; f.rock.position.copy(P3(z.x + ox, z.y - ox * .3, hgt + sz)); f.rock.scale.setScalar(sz); f.rock.rotation.set(q * 7, q * 5, 0); f.trail.position.copy(P3(z.x + ox + sz * .5, z.y - ox * .3, hgt + sz + sz * 2.2)); f.trail.scale.set(sz * 0.95, sz * 4.5, sz * 0.95); f.trail.rotation.z = -0.25;
          f.dot.visible = true; f.dot.position.copy(P3(z.x, z.y, 0.07)); f.dot.scale.setScalar(sz * (1.6 - q * 0.9)); f.dot.material.opacity = 0.25 + (1 - q) * 0.45; });
        const zs = (S.imp || []).filter(q => !SWOOP.test(q.n) && !DDIVE.test(q.n) && !LEAPN.test(q.n)).map(q => ({ n: q.n, x: q.x, y: q.y, kind: 'hit', age: q.age, sh: { k: 'c', r: q.r }, imp: 1 })).concat((S.z || []).filter(z => z.n && !isFallFx(z.n)));
        zs.forEach(z => { if (fi >= FXN || z.later) return; const k = z.sh.k, r = k === 'c' || k === 'tgt' ? z.sh.r : k === 'donut' ? z.sh.ri : 0; if (!r) return;
          const fall = !!z.imp, key = Math.round(z.x / 2) + ':' + Math.round(z.y / 2) + ':' + z.kind; if (seen.has(key)) return; seen.add(key);
          const el = !fall && window.JamEL ? JamEL.EL(z.n) : null;
          if (el && z.kind === 'hit' && z.age != null && z.age < 1100) { const f = fxObj(fi++); if (!f.el) f.el = JamEL.make3D(T, scene); const p = P3(z.x, z.y, 0); f.el.set(p.x, p.y, p.z, r, el, z.age, 1); f.elOn = 1; if (el === 'thunder' && z.age < 200) shake = Math.max(shake, 0.25); if ((el === 'earth' || el === 'ice') && z.age < 200) shake = Math.max(shake, 0.18); return; }
          if (z.kind === 'hit' && z.age != null && z.age < 1100) { const f = fxObj(fi++), a = z.age, big = fall || r >= 8, fire = FIRE.test(z.n);
            f.flash.visible = a < 380; if (f.flash.visible) { f.flash.position.copy(P3(z.x, z.y, 0)); f.flash.scale.set(r * (0.35 + a / 420), (fall ? 7 : 3.5) * (1 - a / 380) + 0.2, r * (0.35 + a / 420)); f.flash.material.color.set(fire ? 0xffd27a : fall ? 0xffb070 : 0xff7a5a); f.flash.material.opacity = 0.85 * (1 - a / 380); }
            f.wave.visible = a < 750; if (f.wave.visible) { const w = a / 750; f.wave.position.copy(P3(z.x, z.y, 0.09)); f.wave.scale.setScalar(r * (0.6 + w * (big ? 1.4 : 0.8))); f.wave.material.opacity = (1 - w) * 0.9; }
            if (fall) { f.crater.visible = true; f.crater.position.copy(P3(z.x, z.y, 0.06)); f.crater.scale.setScalar(Math.max(1, r * 0.55)); f.crater.material.opacity = 0.75 * Math.min(1, (1100 - a) / 400);
              f.deb.forEach((m, i) => { const tt = a / 1000, ang = i / f.deb.length * Math.PI * 2 + (i % 3) * 0.4, sp = 5 + (i * 7 % 5) * 1.6, vy = 7 + (i * 5 % 4) * 2, y = vy * tt - 14 * tt * tt; m.visible = y > -0.1 && a < 1000; if (!m.visible) return;
                const d0 = r * 0.25 + sp * tt; m.position.copy(P3(z.x + Math.sin(ang) * d0, z.y + Math.cos(ang) * d0, Math.max(0.1, y))); m.rotation.set(tt * 9 + i, tt * 7, i); m.scale.setScalar(Math.max(0.25, Math.min(0.8, r * 0.07))); m.material.color.set(fall && window.JAM_MECH && JAM_MECH.fallLook ? (L2 => L2.k === 'rock' ? 0x7a5a42 : L2.k === 'fire' ? 0xffa040 : L2.body)(JAM_MECH.fallLook(o.zone || '', z.n)) : fire ? 0xffa040 : window.JamEL && JamEL.EL(z.n) === 'ice' ? 0xcff2ff : 0x7a5a42); });
              if (a < 380 && !/천지\s?붕괴|heavensfall/i.test(z.n)) shake = Math.max(shake, 0.45 * (1 - a / 380) * Math.min(1, r / 6)); else if (a < 160) shake = Math.max(shake, 0.1); } } }); // 천지붕괴 기둥은 짧게 한 번만 쿵 (덜덜 떨면 기둥이 흔들려 보임)
        for (let i = fi; i < FX.length; i++) FX[i].visible = false; }
      // 전체 공격: 시전 중 판 테두리가 붉게 차오르고, 맞는 순간 판 전체가 번쩍 + 가운데서 고리가 퍼짐 (replay.js SC.rw · SC.rwc)
      { if (!RWM) { const tintG = AR ? new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2) : new T.CircleGeometry(1, 72).rotateX(-Math.PI / 2);
          RWM = { tint: new T.Mesh(tintG, new T.MeshBasicMaterial({ color: 0xff5a3c, transparent: true, opacity: 0, depthWrite: false })),
            ring: new T.Mesh(new T.RingGeometry(0.9, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe2c2, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })),
            edge: AR ? new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), new T.LineBasicMaterial({ color: 0xff603f, transparent: true, opacity: 0, depthWrite: false })) : new T.Mesh(new T.RingGeometry(0.93, 1, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff603f, transparent: true, opacity: 0, depthWrite: false })) };
          [RWM.tint, RWM.ring, RWM.edge].forEach((m, i) => { m.renderOrder = 5 + i; scene.add(m); }); }
        const hw = vHW || HW, hh = vHH || HH, big = Math.max(hw, hh), e = (S.rw || [])[(S.rw || []).length - 1], c = S.rwc;
        [RWM.tint, RWM.ring, RWM.edge].forEach(m => { m.position.set(vC.x, 0.13, vC.z); m.visible = false; });
        if (c) { const u = c.u, pu = 0.6 + 0.4 * Math.sin(performance.now() / 110); RWM.edge.visible = true; RWM.edge.scale.set(hw, 1, AR ? hh : hw); RWM.edge.material.opacity = (0.2 + 0.6 * u) * pu; }
        if (e) { const a = e.age / 1100, w = Math.min(1, e.age / 650); RWM.tint.visible = true; RWM.tint.scale.set(hw, 1, AR ? hh : hw); RWM.tint.material.opacity = 0.38 * (1 - a) * (1 - a);
          RWM.ring.visible = w < 1; RWM.ring.scale.setScalar(Math.max(0.3, big * (0.08 + 1.3 * w))); RWM.ring.material.opacity = 0.9 * (1 - w);
          if (e.age < 950) label('rw', P3(vC.x + cx, vC.z + cy - Math.min(hh, big) * 0.55, 1.5), 'zl', esc('전체 공격 · ' + (window.JamNoteLink && JamNoteLink.label ? JamNoteLink.label(e.n) : e.n)));
          if (e.age < 200) shake = Math.max(shake, 0.3 * (1 - e.age / 200)); } }
      // 적
      const enSeen = new Set(), jailed = new Set();
      let bossLbl = false; (S.en || []).forEach(e => { enSeen.add(e.id); const g = enemyMesh(e); g.visible = true; g.position.copy(P3(e.x, e.y, 0)); if (e.h != null && (e.k === 'boss' || e.k === 'add')) g.rotation.y = e.h;
        if (e.gc) { const u = g.userData; if (!u.gr) { u.gr = new T.Mesh(new T.RingGeometry(2.1, 2.7, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false })); u.gr.position.y = 0.06; g.add(u.gr);
            u.gd = new T.Mesh(new T.CircleGeometry(2.1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false })); u.gd.position.y = 0.05; g.add(u.gd); }
          if (u.gk !== e.gk) { u.gk = e.gk; u.gr.material.color.set(e.gc); u.gd.material.color.set(e.gc); u.gSw = performance.now(); }
          const k = u.gSw ? Math.max(0, 1 - (performance.now() - u.gSw) / 900) : 0; u.gr.scale.setScalar(1 + k * 0.6); u.gd.material.opacity = 0.28 + k * 0.4; } // 골렘 색: 발밑 고리 · 색이 바뀌는 순간 고리가 한 번 퍼짐
        if (e.k === 'boss') { const u = g.userData; u.m.position.y = 2.1; g.scale.setScalar(1); if (!u.sw) { u.sw = new T.Mesh(new T.RingGeometry(0.85, 1, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, depthWrite: false })); u.sw.position.y = 0.05; g.add(u.sw); } u.sw.visible = false; u.sw.position.y = 0.05;
          if (e.gone) { const q = Math.min(1, (e.evA || 0) / 600); if (q >= 1) { g.visible = false; enSeen.delete(e.id); return; } g.position.y = q * q * 14; }
          else if (e.leap && e.leap.lA == null) { const q = e.leap.q; g.position.y = Math.sin(Math.PI * q) * Math.min(10, 2.5 + e.leap.d * 0.35); u.sw.visible = q > 0.05; u.sw.scale.setScalar(1.2 + (1 - Math.sin(Math.PI * q)) * 1.5); u.sw.material.opacity = 0.35; u.sw.position.y = 0.05 - g.position.y; }
          else if (e.land) { const a = e.evA || 0, d0 = e.lpLand ? 1 : Math.min(1, a / 220); g.position.y = (1 - d0) * (1 - d0) * 14; u.sw.position.y = 0.05; if (a > 180) { const w = (a - 180) / 720; u.sw.visible = true; u.sw.scale.setScalar(2 + w * 10); u.sw.material.opacity = Math.max(0, 1 - w); }
            if (a > 180 && a < 420) shake = (420 - a) / 240 * 0.35; } }
        if (e.k === 'gaol' && e.jailed) { jailed.add(e.jailed); g.visible = false; return; }
        if (e.k === 'boss') { const cs = (S.casts || []).slice(0, 2).map(b => { const u = b.e ? Math.min(1, (S.t - b.s) / Math.max(1, b.e - b.s)) : 1; return `<div class="r3c"><u style="width:${(u * 100).toFixed(1)}%"></u><span>${esc(LB(b.n))}${b.cnt > 1 ? ' ×' + b.cnt : ''}</span>${b.e ? `<em>${((b.e - S.t) / 1000).toFixed(1)}초</em>` : ''}</div>`; }).join('');
          bossLbl = true; label('e' + e.id, P3(e.x, e.y, 8.8), 'bs', `${cs}<div class="bn">${esc(e.n)}</div>`); }
        else if (e.lbl) label('e' + e.id, P3(e.x, e.y, e.k === 'bomb' ? 2.2 : 2.8), 'el', esc(e.lbl)); });
      // 보스가 날아올라 안 보일 때(달라가브 강하 등)도 시전바는 전장 위쪽에 띄움
      if (!bossLbl && (S.casts || []).length) { const cs = S.casts.slice(0, 2).map(b => { const u = b.e ? Math.min(1, (S.t - b.s) / Math.max(1, b.e - b.s)) : 1; return `<div class="r3c"><u style="width:${(u * 100).toFixed(1)}%"></u><span>${esc(LB(b.n))}${b.cnt > 1 ? ' ×' + b.cnt : ''}</span>${b.e ? `<em>${((b.e - S.t) / 1000).toFixed(1)}초</em>` : ''}</div>`; }).join('');
        label('castfb', P3(o.cx, o.cy - o.R * 0.55, 8.8), 'bs', cs); }
      EN.forEach((g, k) => { if (!enSeen.has(k)) g.visible = false; });
      // 사람
      const mkC = new Map((S.mk || []).filter(q => !q.mx).map(q => [q.id, q.c || '#ffd23f'])), mkF = { '#ff4d5e': '#fff', '#b06bff': '#fff' }, mk = new Map((S.mk || []).filter(q => !q.mx).map(q => [q.id, q.s])), mx = new Map((S.mk || []).filter(q => q.mx).map(q => [q.id, q.s]));
      const plSeen = new Set();
      const anyFo = (S.pl || []).some(q => q.fo);
      (S.pl || []).forEach(p => { plSeen.add(p.id); const g = playerMesh(p), u = g.userData; g.visible = true;
        { const dim = anyFo && !p.fo; if (u.dim !== dim) { u.dim = dim; g.traverse(o => { if (o.material && o !== u.plate) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { if (m._o0 == null) { m._o0 = m.opacity; m._t0 = m.transparent; } m.transparent = dim ? true : m._t0; m.opacity = dim ? m._o0 * 0.28 : m._o0; m.needsUpdate = true; }); } }); u.plate.material.opacity = dim ? 0.35 : 1; }
          g.scale.setScalar(p.fo ? 1.85 : 1.5); }
        g.position.copy(P3(p.x, p.y, 0)); if (p.h != null && !p.dd) g.rotation.y = p.h;
        u.body.rotation.x = p.dd ? Math.PI / 2 : 0; u.body.position.y = p.dd ? 0.45 : 0.85; u.nose.visible = !p.dd;
        u.mat.color.set(p.dd ? 0x6d6a78 : u.col); u.mat.emissive.set(p.hit && !p.dd ? 0xff2030 : 0x000000); u.mat.emissiveIntensity = p.hit ? 0.9 : 0;
        const mkd = mk.has(p.id) && !p.dd; u.base.material.color.set(mkd ? mkC.get(p.id) : p.fo ? 0x8ab4ff : p.dd ? 0x6d6a78 : u.col); u.base.scale.setScalar(mkd ? 1.7 + 0.15 * Math.sin(performance.now() / 140) : p.fo ? 1.6 : 1);
        u.cage.visible = !!p.jl;
        // 영혼: 죽으면 몸에서 빠져나가 위로 둥실, 부활하면 위에서 내려와 몸으로 쏙
        { const sd = p.sd, sr = p.sr, on = (sd != null && sd < 2200) || (sr != null && sr < 1300);
          if (on && !u.soul) { const sg = new T.Group(), sm = new T.MeshBasicMaterial({ color: 0xeaf4ff, transparent: true, depthWrite: false }); const hd = new T.Mesh(new T.SphereGeometry(0.38, 16, 12), sm); hd.position.y = 0.45; const tl = new T.Mesh(new T.ConeGeometry(0.38, 0.9, 16, 1, true).rotateX(Math.PI), sm); sg.add(hd, tl);
            const em = new T.MeshBasicMaterial({ color: 0x223, transparent: true, depthWrite: false }); [-0.13, 0.13].forEach(x => { const e = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), em); e.position.set(x, 0.5, 0.34); sg.add(e); }); sg.renderOrder = 6; g.add(sg); u.soul = sg; u.soulM = [sm, em]; }
          if (u.soul) { u.soul.visible = on; if (on) { let y, a, sc = 1; const now = performance.now() / 1000;
              if (sd != null) { const q = sd / 2200; y = 0.6 + q * 4.2; a = q < .15 ? q / .15 : 1 - Math.max(0, (q - .55) / .45); sc = 0.6 + Math.min(1, q * 3) * 0.4; u.soul.position.x = Math.sin(now * 5 + q * 6) * 0.35 * q; }
              else { const q = sr / 1300, e = 1 - Math.pow(1 - q, 2); y = 4.6 - e * 3.9; a = q < .2 ? q / .2 : q > .85 ? (1 - q) / .15 : 1; sc = 1 - q * 0.35; u.soul.position.x = Math.sin(now * 6) * 0.2 * (1 - q); }
              u.soul.position.y = y; u.soul.scale.setScalar(sc); u.soul.rotation.y = -g.rotation.y; u.soulM[0].opacity = 0.75 * a; u.soulM[1].opacity = 0.9 * a; } } }
        const dbs = p.db && p.db.length && !p.dd ? `<div class="dbs">${p.db.map(d => `<span class="db">${esc(d.n)}${d.r === '' || d.r == null ? '' : `<b>${d.r}</b>`}</span>`).join('')}</div>` : '';
        const top = (p.jl ? `<div class="jl">🔒 감옥</div>` : '') + (mx.has(p.id) ? `<div class="mk mx">${esc(mx.get(p.id))}</div>` : '') + (mk.has(p.id) ? `<div class="mk" style="background:${mkC.get(p.id)};color:${mkF[mkC.get(p.id)] || '#1a1200'}">${esc(mk.get(p.id))}</div>` : '');
        const pk = [p.slot || p.job, p.name, p.role, !!p.dd, !!p.fo].join('|'); if (u.pk !== pk) { u.pk = pk; const o = plateTex(p.dd ? '✕' : (p.slot || p.job), p.fo ? p.name : (Array.from(String(p.name || ''))[0] || ''), p.role, p.dd); if (u.plate.material.map) u.plate.material.map.dispose(); u.plate.material.map = o.tx; u.plate.material.needsUpdate = true; u.plate.scale.set(0.0145 * o.ar, 0.0145, 1); u.ar = o.ar; }
        u.base0 = 0.02; u.plate.position.y = 0.02; u.plate.visible = S.nm !== false || p.fo;
        const agx = p.dd ? [] : (S.agX || []).filter(q => q.id === p.id), star = (S.ag === p.id && !p.dd && !(S.agP && S.agMs < 1100) ? '<span class="ag">★</span>' : '') + agx.map(q => `<span class="ag sub" style="color:${esc(q.col)}" title="${esc(q.n)}">★</span>`).join('');
        const ca = p.cas && p.cas.length && !p.dd ? `<div class="cis">${p.cas.map((c, k) => `<div class="ci${k ? '' : ' fo'}" style="opacity:${(Math.max(0, Math.min(1, (4000 - c.a) / 900)) * (k ? .8 : 1)).toFixed(2)}">${c.u && !BADI.has(c.u) ? `<img src="${esc(ALTU.get(c.u) || c.u)}" data-o="${esc(c.u)}" alt="" onerror="window.__jamBadIco&&window.__jamBadIco(this)">` : ''}<span>${esc(c.n.slice(0, 12))}</span></div>`).join('')}</div>` : p.ca && !p.dd ? `<div class="ci" style="opacity:${Math.max(0.2, 1 - p.ca.a / 1400).toFixed(2)}">${p.ca.u && !BADI.has(p.ca.u) ? `<img src="${esc(ALTU.get(p.ca.u) || p.ca.u)}" data-o="${esc(p.ca.u)}" alt="" onerror="window.__jamBadIco&&window.__jamBadIco(this)">` : ''}<span>${esc(p.ca.n.slice(0, 10))}</span></div>` : '';
        if (top || star || ca || dbs) label('p' + p.id, P3(p.x, p.y, p.dd ? 1.8 : p.fo ? 4.3 : 3.6), '', `<div style="display:flex;flex-direction:column;align-items:center">${ca}${dbs}${top}${star ? `<div style="display:flex;gap:1px;align-items:flex-end">${star}</div>` : ''}</div>`, g); });
      PL.forEach((g, k) => { if (!plSeen.has(k)) g.visible = false; });
      // 탱교: 별이 이전 탱커 머리 위에서 포물선으로 새 탱커에게 날아감
      if (S.agP && S.agMs < 1100) { const A = (S.pl || []).find(q => q.id === S.agP), B = (S.pl || []).find(q => q.id === S.ag);
        if (A && B) { const q = Math.max(0, (S.agMs - 300) / 800), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, d = Math.hypot(B.x - A.x, B.y - A.y), hop = S.agMs < 300 ? Math.sin(S.agMs / 300 * Math.PI / 2) * 1.2 : 1.2;
          label('agf', P3(A.x + (B.x - A.x) * e, A.y + (B.y - A.y) * e, 5 + hop + Math.sin(e * Math.PI) * Math.max(3, d * .5)), '', `<div class="ag fly" style="transform:rotate(${Math.round(e * 360)}deg)">★</div>`); } }
      // 선(테더)
      (S.te || []).forEach((q, i) => { let l = TE[i]; if (!l) { l = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffe14d, transparent: true })); scene.add(l); TE[i] = l; }
        l.geometry.setFromPoints([P3(q.a[0], q.a[1], 1.2), P3(q.b[0], q.b[1], 1.2)]); l.material.opacity = q.f; l.visible = true; });
      for (let i = (S.te || []).length; i < TE.length; i++) TE[i].visible = false;
      // 바닥에 남은 별조각(골렘이 먹을 때까지): 빛나는 돌
      { const L = S.frag || []; L.forEach((f, i) => { let m = FRG[i]; if (!m) { m = new T.Mesh(new T.IcosahedronGeometry(1.25, 0), new T.MeshStandardMaterial({ color: 0x7a5236, emissive: 0xff6a1a, emissiveIntensity: 0.4, roughness: 0.85, flatShading: true, transparent: true }));
          m.glow = new T.Mesh(new T.CircleGeometry(2.2, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xff9a3d, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending })); scene.add(m, m.glow); FRG[i] = m; }
          const bl = f.end ? 0.5 + 0.5 * Math.sin(performance.now() / 60) : 1; m.visible = m.glow.visible = true; m.position.copy(P3(f.x, f.y, 0.95)); m.rotation.set(i * 0.7, i * 1.3 + S.t / 4000, i * 0.4); m.material.opacity = f.a * bl; m.scale.setScalar(f.sc || 1); m.glow.scale.setScalar(f.sc || 1);
          m.material.color.set(f.gm ? 0x3f8f52 : 0x7a5236); m.material.emissive.set(f.gm ? 0x2ad060 : 0xff6a1a); m.glow.material.color.set(f.gm ? 0x5adc78 : 0xff9a3d); m.glow.position.copy(P3(f.x, f.y, 0.05)); m.glow.material.opacity = 0.35 * f.a * bl; });
        for (let i = L.length; i < FRG.length; i++) FRG[i].visible = FRG[i].glow.visible = false; }
      // 메라시디아의 유령이 남긴 흰 장판
      { const L = S.pud || []; L.forEach((f, i) => { let m = PUD[i]; if (!m) { m = new T.Mesh(new T.CircleGeometry(3, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(m); PUD[i] = m; }
          m.visible = true; m.position.copy(P3(f.x, f.y, 0.06)); m.scale.setScalar((f.r || 3) / 3); m.material.opacity = 0.75 * f.a; });
        for (let i = L.length; i < PUD.length; i++) PUD[i].visible = false; }
      // 정답 자리: 초록 점선 고리 + 내 자리에서 바닥을 따라가는 화살표 (2D와 같은 뜻)
      { const q = S.ans; if (!AN.ring) { const gm = new T.MeshBasicMaterial({ color: 0x2e9e55, transparent: true, opacity: 0.95, depthWrite: false });
          AN.ring = new T.Mesh(new T.RingGeometry(1.55, 1.9, 48).rotateX(-Math.PI / 2), gm); AN.fill = new T.Mesh(new T.CircleGeometry(1.55, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2e9e55, transparent: true, opacity: 0.18, depthWrite: false }));
          const dg = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); AN.dash = Array.from({ length: 24 }, () => new T.Mesh(dg, gm)); AN.head = new T.Mesh(new T.ConeGeometry(0.75, 1.6, 14), gm);
          [AN.ring, AN.fill, AN.head, ...AN.dash].forEach(m => { m.renderOrder = 5; m.visible = false; scene.add(m); }); }
        const on = !!q; [AN.ring, AN.fill].forEach(m => { m.visible = on; if (on) m.position.copy(P3(q.x, q.y, 0.08)); });
        const far = on && !q.ok && Math.hypot(q.x - q.px, q.y - q.py) > 3.6; AN.head.visible = far; let di = 0;
        if (far) { const L = Math.hypot(q.x - q.px, q.y - q.py), ux = (q.x - q.px) / L, uy = (q.y - q.py) / L, a = P3(q.px + ux * 1.6, q.py + uy * 1.6, 0.15), b = P3(q.x - ux * 2.5, q.y - uy * 2.5, 0.15);
          const len = a.distanceTo(b), ry = Math.atan2(ux, uy); for (let d = 0; d + 0.4 < len && di < AN.dash.length; d += 1.6) { const m = AN.dash[di++], l = Math.min(1, len - d); m.visible = true; m.scale.set(0.42, 1, l); m.rotation.y = ry; m.position.copy(a).addScaledVector(new T.Vector3(ux, 0, uy), d + l / 2); } AN.head.position.copy(P3(q.x - ux * 2.2, q.y - uy * 2.2, 0.3)); AN.head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(ux, 0, uy)); }
        for (let i = di; i < AN.dash.length; i++) AN.dash[i].visible = false;
        if (on) label('ans', P3(q.x, q.y, 0.1), 'zl', `<span style="display:inline-block;transform:translateY(26px);background:#2e9e55;color:#fff;border-radius:999px;padding:2px 9px;text-shadow:none;font-size:12px">${q.ok ? '✓ 정답 자리' : '정답 자리 · ' + q.m + 'm'}</span>`); }
    }

    // 시점 버튼 · 따라가기
    const vbs = [...root.querySelectorAll('.vw [data-v]')];
    vbs.forEach(b => b.addEventListener('click', () => { vbs.forEach(x => x.setAttribute('aria-pressed', String(x === b))); fol = ''; root.querySelector('.fol').value = ''; view(b.dataset.v); }));
    root.querySelector('.fol').addEventListener('change', e => { fol = e.target.value; });
    const ctr = new T.Vector3();
    let raf = 0;
    const fit = () => { const w = root.clientWidth || 1, h = root.clientHeight || 1; RW = w; RH = h; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!moved && !fol) view(curView); };
    const ro = new ResizeObserver(fit); ro.observe(root); fit();
    function frame() {
      raf = requestAnimationFrame(frame);
      if (fol && last) { const p = (last.pl || []).find(q => q.id === fol); if (p) { ctr.copy(P3(p.x, p.y, 0)); const d = ctr.clone().sub(ctl.target).multiplyScalar(0.15); ctl.target.add(d); cam.position.add(d); } }
      if (Math.abs(fitT - fitR) > 0.02 || Math.abs(fcT[0] - fcC[0]) + Math.abs(fcT[1] - fcC[1]) > 0.02) { fitR += (fitT - fitR) * 0.08; fcC[0] += (fcT[0] - fcC[0]) * 0.08; fcC[1] += (fcT[1] - fcC[1]) * 0.08; if (!moved && !fol) view(curView); }
      { const tt = performance.now() / 1000; EN.forEach(g => { if (g.visible && g.userData.anim) g.userData.anim(tt); }); }
      ctl.update(); const cp0 = shake ? cam.position.clone() : null; if (shake) { cam.position.x += (Math.random() - .5) * shake; cam.position.y += (Math.random() - .5) * shake; } renderer.render(scene, cam); if (cp0) cam.position.copy(cp0); placeLabels();
    }
    frame();
    return {
      update, setTheme: theme,
      // 심화 피드백(중계 화면): 한 곳을 확대해 보기 · 바닥 자리(게임 좌표)를 화면 점으로
      focus(x, y, r, now) { fitT = Math.min(R * 1.5, r || R); fcT[0] = x || 0; fcT[1] = y || 0; if (now) { fitR = fitT; fcC[0] = fcT[0]; fcC[1] = fcT[1]; view(curView); } },
      project(x, y, h) { const q = P3(x, y, h || 0).project(cam); return [(q.x + 1) / 2 * root.clientWidth, (1 - q.y) / 2 * root.clientHeight, q.z]; },
      dispose() { cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); renderer.dispose(); root.remove(); scene.traverse(x => { try { if (x.geometry) x.geometry.dispose(); [].concat(x.material || []).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } catch (e) {} }); }
    };
  }
  window.JamReplay3D = { mount, preload: load };
})();
