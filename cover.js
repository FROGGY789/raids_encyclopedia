/* 3D 요약 표지 (장면 띠) — 공략을 열면 맨 위에 나오는 화면. index.html 의 .jk-cv 자리에 JamCover.mount() 으로 붙음
 * · 장면은 새로 그리지 않음: 공략 카드의 3D 를 arena3d.js 의 Arena3D.sceneOf() 로 그대로 꺼내 씀
 * · 먼저 멈춘 그림(assets/cover/<열쇠>.webp 띠 · <열쇠>-p.webp 첫 장면)만 띄우고, 3D 는 공략 글이 뜬 뒤 한가할 때(PC) 또는 눌렀을 때(폰 · 데이터 절약) 준비
 * · 화면 밖 · 가려진 탭 · 다른 화면이 덮었을 때는 3D 를 멈춤. 공략을 나가면 3D 를 모두 버림
 * · 그림은 node tools/cover-build.js 가 만듦. 그림이 없는 공략은 표지 없이 예전 모습 그대로 */
(function () {
  'use strict';
  if (window.JamCover) return;
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || '';
  const RM = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'jamkeon.cover';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  const TW = 256, TH = 144, COLS = 8, AR = 16 / 9; // 띠 그림 한 칸 · 한 줄에 몇 칸 · 장면 틀 비율 (tools/cover-build.js 와 같은 값)

  /* ---------- 색 ---------- */
  const rgb = h => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(h).trim()), x = m ? (m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1]) : '8a7bd0'; return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16) / 255); };
  const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), gam = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  const mix = (a, b, t) => { const A = rgb(a).map(lin), B = rgb(b).map(lin); return '#' + A.map((v, i) => Math.round(gam(v + (B[i] - v) * t) * 255).toString(16).padStart(2, '0')).join(''); };
  const lum = h => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const onC = h => (lum(h) + 0.05) / 0.055 > 4.6 && lum(h) > 0.2 ? '#17110d' : '#fffaf3';
  const pal = c => ({ floor: mix('#faf7f1', c, 0.05), rim: mix('#d8d0c4', c, 0.3), card: c });

  /* ---------- 글 ---------- */
  const dec = document.createElement('textarea'), plain = h => { let t = String(h == null ? '' : h).replace(/<[^>]+>/g, ''); if (t.includes('&')) { dec.innerHTML = t; t = dec.value; } return t.replace(/\*\*|!!/g, '').trim(); };
  // 카드 제목 → 짧은 기믹 이름: 괄호 설명 · 「→」「—」 뒤를 빼고, 그래도 길면 「:」 → 「 · 」 → 「 + 」 앞까지만
  const short = h => { let t = plain(h).replace(/\([^)]*\)/g, '').split(/→|—/)[0].replace(/\s+/g, ' ').trim() || plain(h);
    { const q = t.split(' · '); while (q.length > 1 && /^(탱커 외|탱커|힐러|딜러|쫄|전원|(\d인 )?기본 자리)( =.*)?$/.test(q[0].trim()) && !/^(탱커|힐러|딜러)/.test(q[1].trim())) q.shift(); t = q.join(' · '); } // 혼자서는 뜻이 없는 첫 말은 건너뜀
    if (t.length > 13 && t.includes(' = ')) t = t.split(' = ')[0].trim();
    if (t.length > 13) { const q = t.split(' · '); t = (q[0].trim().length > 2 ? q[0] : q.slice(0, 2).join(' · ')).trim(); } // 「준비」처럼 두 글자면 다음 말까지
    if (t.length > 16) { const q = t.split(/:\s/)[0].trim(); if (q.length > 1) t = q; }
    if (t.length > 22) { const q = t.split(/ \+ |, /)[0].trim(); if (q.length > 2) t = q; }
    return t.replace(/[:·,]\s*$/, '').trim(); };
  // 페이즈 이름: 「 · 」 로 이어진 것을 뒤에서부터 덜어 n 자 안쪽으로
  const cut = (name, n) => { const p = String(name).split(' · '); while (p.length > 1 && p.join(' · ').length > n) p.pop(); const t = p.join(' · '); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };

  /* ---------- 공략 자료 읽기 (있는 것만) ---------- */
  // 「준비 · …」 칸: 준비 · 자리 카드만 빼고, 같이 든 진짜 기믹(던전 1넴 · 레이드 앞부분)은 남김 — 던전은 1넴이 통째로 빠지지 않게 준비 카드뿐이어도 남김
  const PRE = /^준비/, fightCards = (set, ph) => { const C = (ph.cards || []).filter(c => c.d && c.d.length); if (!PRE.test(plain(ph.name))) return C; const F = C.filter(c => !/^(준비|추천 바닥징)/.test(plain(c.h))); return F.length || !/^dun-/.test(set.key) ? F : C; };
  const phName = n => plain(n).replace(/^준비( · 추천 징)?( · )?/, '') || '시작', cardH = h => { const t = plain(h).replace(/^준비 · /, '').replace(/^(\d인 )?기본 자리 · /, ''); return t === plain(h) ? h : t; };
  function load(set) {
    const EV = (window.JamMit && window.JamMit._EV && window.JamMit._EV[set.key]) || null;
    const row = (ph, C) => ({ id: ph.id, name: phName(ph.name), color: '#' + rgb(ph.color || '#8a7bd0').map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''),
      cards: C.map(c => { const ci = ph.cards.indexOf(c), name = short(cardH(c.h)), ev = EV ? EV.ev.filter(e => e[0] === ph.id && e[5] === ci && !e[7] && e[1] != null) : [], seen = new Set();
        return { name, d: c.d, steps: c.steps || [], t: (ev.find(e => e[2] && name.includes(e[2])) || [])[1], // 이름이 같은 공격의 시각만. 없으면 비움(지어내지 않음)
          ev: ev.filter(e => !seen.has(e[2]) && seen.add(e[2])).slice(0, 3).map(e => [mmss(e[1]), e[2]]) }; }) });
    const has = set.PH.filter(p => p.cards && p.cards.length), fight = has.map(p => row(p, fightCards(set, p))).filter(p => p.cards.length), P = fight.length ? fight : has.map(p => row(p, p.cards.filter(c => c.d && c.d.length))).filter(p => p.cards.length);
    const L = P.flatMap((p, i) => p.cards.map((c, j) => ({ p, i, c, j })));
    return { key: set.key, P, L, k: L.length >= 12 ? 1 : Math.min(6, Math.ceil(12 / Math.max(1, L.length))), sig: P.map(p => p.cards.length).join() }; // k = 기믹이 적은 공략은 한 기믹을 여러 칸으로
  }

  const SH = [[-14, 30, 610, 2], [26, 36, 600, -2], [-30, 38, 640, 2], [8, 46, 690, 8], [36, 27, 590, 4], [-6, 22, 570, 8]]; // 카드마다 다른 자리 [각도, 높이, 거리, 보는 높이]

  /* ---------- 카드 하나 → 움직이는 장면. p(0~1) = 카드 처음 → 끝 ---------- */
  async function clip(card, color, n = 0) { // n = 몇 번째 기믹(카메라 자리)
    const { T } = await window.Arena3D.libs(), S = await window.Arena3D.sceneOf(card.d, { pal: pal(color) });
    S.LBL.forEach(l => { l.material.visible = false; });
    S.G.floor.children.forEach(m => { const q = m.geometry && m.geometry.parameters; if (q && q.width === 900) m.visible = false; }); // 아주 넓은 바닥 판은 뺌
    const st = S.STEPS, from = st.length > 1 ? 1 : 0, du = st.slice(from).map(x => clamp(x.dur || 1, 0.7, 1.6) + 0.55), total = du.reduce((a, b) => a + b, 0);
    let last = -1;
    const C = { S, group: S.scene, step: 0, u: 0,
      seek(p) { let q = clamp(p) * total, k = 0; while (k < du.length - 1 && q > du[k]) { q -= du[k]; k++; } const i = from + k, u = clamp(q / (du[k] - 0.55));
        if (i !== last) { if (i > 0) S.renderStep(i - 1, 1); last = i; } S.renderStep(i, u); C.step = i; C.u = u; },
      // 장판이 가장 많이 보이는 순간. first = 장판이 처음 나오는 순간
      peak(first) { let b = [0, 0.5], acc = 0; du.forEach((d, k) => { S.renderStep(from + k, 0.8); let n = 0; S.ENT.forEach(e => { const z = e.kind === 'zone' && e.g.visible && e.g.userData.z; if (z && z.fill.material.opacity > 0.12) n++; });
          if (n && n >= b[0] && !(first && b[0])) b = [n, (acc + (d - 0.55) * 0.8) / total]; acc += d; }); last = -1; return b[1]; },
      line() { return Math.max(0, S.lineOnAt(C.step)); },
      dispose() { if (S.scene.parent) S.scene.parent.remove(S.scene); S.dispose(); } };
    // 틀 맞추기: 보스 · 몹이 화면에서 차지하는 위쪽 높이를 재서, 작은 보스면 가까이 · 낮게, 큰 보스면 조금 멀리 · 높게 봄
    let top = 62; const B = new T.Box3(); [0.3, 0.95].forEach(q => { C.seek(q); S.scene.updateMatrixWorld(true);
      S.ENT.forEach(e => { if (e.kind === 'unit' && !e.env && e.g.visible) e.g.traverse(o => { if (!o.isMesh || !o.visible || o.material.visible === false) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (g.boundingBox.isEmpty()) return; B.copy(g.boundingBox).applyMatrix4(o.matrixWorld); const v = B.max.y * 0.87 - B.min.z * 0.5; if (v < 220) top = Math.max(top, v); }); }); });
    // 네모 경기장은 비스듬히 보면 넓어지므로, 바닥이 옆으로 안 잘릴 만큼은 물러남
    const [sa, se, sd] = SH[n % SH.length], cs = Math.cos(sa * Math.PI / 180), sn = Math.sin(sa * Math.PI / 180), ce = Math.cos(se * Math.PI / 180), V = new T.Vector3(); let wide = 0;
    S.G.floor.traverse(o => { const P = o.isMesh && o.visible && o.geometry.attributes.position; if (!P) return; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (Math.abs(V.x) < 170 && Math.abs(V.z) < 170) wide = Math.max(wide, Math.abs(V.x * cs - V.z * sn) * sd / (sd - (V.x * sn + V.z * cs) * ce)); } });
    C.fit = [clamp(Math.max((top + 70) / 204, wide / 148), 0.82, 1.12), clamp(14 + (top - 134) * 0.56, -16, 22)];
    C.seek(0); S.settle();
    return C;
  }

  /* ---------- 무대: 빛 · 그림자 받는 바닥 · 카메라 ---------- */
  function world(T, canvas, keep) {
    const rn = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!keep }); rn.setClearColor(0, 0); rn.shadowMap.enabled = true; rn.shadowMap.type = T.PCFSoftShadowMap;
    const sc = new T.Scene(), sun = new T.DirectionalLight(0xfff3e2, 2), gd = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.ShadowMaterial({ opacity: 0.2 })), cam = new T.PerspectiveCamera(22, AR, 10, 3000);
    sc.add(new T.HemisphereLight(0xffffff, 0xc9bfb4, 1.5)); sun.position.set(-170, 330, 190); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 230, bottom: -230, near: 20, far: 900 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5; sc.add(sun);
    gd.rotation.x = -Math.PI / 2; gd.position.y = -46; gd.receiveShadow = true; sc.add(gd);
    return { rn, sc, sun, cam,
      aim(n, p, fit, sx = 0, sy = 0) { const s = SH[n % SH.length], a = (s[0] + (RM.matches ? 0 : (p - 0.5) * 9 * (s[0] < 0 ? 1 : -1))) * Math.PI / 180, e = s[1] * Math.PI / 180, d = s[2] * fit[0] * (RM.matches ? 1 : 1.03 - p * 0.05);
        cam.position.set(Math.sin(a) * Math.cos(e) * d + sx, Math.sin(e) * d + sy, Math.cos(a) * Math.cos(e) * d); cam.lookAt(0, s[3] + fit[1], -24); },
      free() { sun.shadow.map && sun.shadow.map.dispose(); gd.geometry.dispose(); gd.material.dispose(); rn.dispose(); rn.forceContextLoss && rn.forceContextLoss(); } };
  }

  /* ---------- 그림 목록 ---------- */
  let idxP = null;
  const index = () => idxP || (idxP = fetch('./assets/cover/index.json' + (VER ? '?v=' + VER : '')).then(r => r.ok ? r.json() : {}).catch(() => { idxP = null; return {}; }));

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.textContent = `
.jcv{--ci:var(--ink,#19171d);--cs:var(--sub,#5a5764);height:100vh;min-height:600px;display:grid;grid-template-rows:minmax(0,1fr) auto;color:var(--ci);word-break:keep-all;position:relative;overflow:hidden;contain:layout paint}
.jcv .st{position:relative;overflow:hidden;background:var(--c0);color:var(--on);min-height:0;transition:color .3s;isolation:isolate}
.jcv .wp{position:absolute;inset:0;background:var(--c1);transform:translateX(101%)}.jcv .wp.go{transform:none;transition:transform .55s cubic-bezier(.7,0,.2,1)}
.jcv .bg{position:absolute;inset:0;background-size:cover;background-position:center;opacity:0;transition:opacity .4s}.jcv .bg::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(12,10,20,.74),rgba(12,10,20,.42) 38%,rgba(12,10,20,.2) 70%),color-mix(in srgb,var(--c0) 20%,transparent);transition:background-color .5s}
.jcv.pho .bg{opacity:1}.jcv.pho .st{color:#fff;background:#16131f}.jcv.pho .wp{display:none}.jcv.pho .tt,.jcv.pho .cp{text-shadow:0 1px 14px rgba(8,6,16,.55)}
.jcv .ps{position:absolute;background-repeat:no-repeat;opacity:0;transition:opacity .35s}.jcv .ps.on{opacity:1}
.jcv .ps.tl{-webkit-mask:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent),linear-gradient(transparent,#000 9%,#000 91%,transparent);mask:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent),linear-gradient(transparent,#000 9%,#000 91%,transparent);-webkit-mask-composite:source-in;mask-composite:intersect;transition:none}
.jcv canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .35s}.jcv canvas.on{opacity:1}
.jcv .tt{position:absolute;left:48px;top:38px;margin:0;font:700 26px/1.3 'Gowun Batang',serif;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jcv .cp{position:absolute;left:48px;bottom:40px;width:min(420px,31%)}
.jcv .cp h2{margin:0 0 12px;font:700 50px/1.16 'Gowun Batang',serif;letter-spacing:-.03em;text-wrap:balance;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;overflow-wrap:anywhere;padding-bottom:.06em}.jcv .cp h2.l{font-size:40px}.jcv .cp h2.xl{font-size:32px}
.jcv .cp .ph{display:flex;gap:12px;font-size:17px;font-weight:700;line-height:26px;white-space:nowrap;margin-bottom:8px;font-variant-numeric:tabular-nums}.jcv .cp .ph span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.jcv .cp p{margin:0;font-size:17px;line-height:28px;height:84px;font-weight:500;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}.jcv .cp p em{font-style:normal;font-weight:800}
.jcv .dk{padding:0 48px 56px;position:relative;min-width:0}
.jcv .rl{position:relative;margin-top:-1px;touch-action:pan-y;cursor:pointer;outline:0;user-select:none;-webkit-user-select:none}
.jcv .fr{display:flex;height:112px}
.jcv .f{flex:1 1 0;min-width:0;height:112px;background:var(--pc);position:relative;display:flex;overflow:hidden;filter:saturate(.45) brightness(1.02);transition:filter .25s}.jcv .f i{flex:1 1 0;min-width:0;background-repeat:no-repeat}
.jcv .f::after{content:'';position:absolute;inset:0 auto 0 0;width:1px;background:rgba(255,255,255,.55)}.jcv .f.a:first-child::after{content:none}.jcv .f.done{filter:none}
.jcv .hd{position:absolute;top:-10px;left:0;width:3px;height:132px;background:var(--ci);will-change:transform;pointer-events:none;margin-left:-1.5px}.jcv .hd::before{content:'';position:absolute;left:50%;top:-7px;width:15px;height:15px;transform:translateX(-50%) rotate(45deg);background:var(--ci)}
.jcv .nm{position:relative;margin-top:12px;height:30px}.jcv .nm button{all:unset;cursor:pointer;position:absolute;left:0;top:0;height:30px;font-size:15px;line-height:30px;white-space:nowrap;color:var(--cs);box-sizing:border-box;display:flex;align-items:center;gap:8px;font-weight:600;transition:opacity .2s}
.jcv .nm button i{flex:none;width:9px;height:9px;transform:rotate(45deg);background:var(--pc);margin:-1.5px 2px 0 2px}.jcv .nm button[aria-current=true]{color:var(--ci);font-weight:800}.jcv .nm button.o span{display:none}.jcv .nm button.x{opacity:0;pointer-events:none}
.jcv .pv{position:absolute;bottom:calc(100% + 16px);left:0;width:264px;background:#fff;color:#19171d;opacity:0;pointer-events:none;transition:opacity .15s;box-shadow:0 10px 30px rgba(25,23,29,.28);z-index:4}.jcv .pv.on{opacity:1}
.jcv .pv div{height:149px;background-repeat:no-repeat}.jcv .pv b{display:block;padding:10px 14px 1px;font-size:15px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jcv .pv ul{list-style:none;margin:0;padding:0 14px 11px;font-size:13.5px;line-height:1.55;color:#5a5764;font-variant-numeric:tabular-nums}.jcv .pv li{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jcv .bt{display:flex;gap:10px;margin-top:20px;align-items:center}.jcv .bt .sp{flex:1}
.jcv .bt button{font:700 16px/50px "Pretendard Variable",Pretendard,system-ui,sans-serif;height:50px;padding:1.5px 26px 0;border-radius:25px;border:0;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;background:var(--ci);color:var(--bg,#fff);transition:transform .15s}
.jcv .bt button.q{background:transparent;color:var(--ci);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ci) 40%,transparent)}.jcv .bt button:hover{transform:translateY(-1px)}.jcv .bt button:active{transform:translateY(1px)}
.jcv .bt .r{width:50px;flex:none;padding:0}.jcv .bt .r svg{display:block}
.jcv .bt .ld{animation:jcvld 1s ease-in-out infinite alternate}@keyframes jcvld{to{opacity:.4}}
.jcv .bt small{font-size:14px;color:var(--cs);white-space:nowrap}
.jcv button:focus-visible,.jcv .rl:focus-visible,.jcv-open:focus-visible{outline:3px solid #6a4fe0!important;outline-offset:3px}
.jcv.low .fr,.jcv.low .f{height:80px}.jcv.low .hd{height:98px}.jcv.low .cp h2{font-size:38px}.jcv.low .cp h2.l{font-size:32px}.jcv.low .cp h2.xl{font-size:26px}.jcv.low .cp{bottom:26px}.jcv.low .bt{margin-top:12px}
.jcv.m{height:clamp(690px,calc(100svh - 84px),800px);min-height:0}
.jcv.m .tt{display:none}.jcv.m .cp{left:20px;right:20px;width:auto;bottom:20px}.jcv.m .cp h2{font-size:32px;margin-bottom:8px;-webkit-line-clamp:2}.jcv.m .cp h2.l{font-size:28px}.jcv.m .cp h2.xl{font-size:24px}.jcv.m .cp .ph{font-size:15px;margin-bottom:4px}.jcv.m .cp p{font-size:15px;line-height:24px;height:72px}
.jcv.m .dk{padding:0 0 20px;overflow:hidden}.jcv.m .fr{height:84px;width:max-content;will-change:transform}.jcv.m .f{flex:none;width:calc(58px*var(--k,1));height:84px}.jcv.m .hd{left:50%;height:100px;top:-8px;transform:none!important}
.jcv.m .nm{height:44px;margin-top:14px;padding:0 20px;overflow-x:auto;scrollbar-width:none;gap:18px;display:flex}.jcv.m .nm::-webkit-scrollbar{display:none}.jcv.m .nm button{position:static;flex:none;transform:none!important;height:44px;line-height:44px}.jcv.m .pv{display:none}
.jcv.m .bt{padding:0 20px;margin-top:8px}.jcv.m .bt small,.jcv.m .bt .sp{display:none}.jcv.m .bt button:not(.r){flex:1;padding:1.5px 10px 0}
.jcv-open{border:0;cursor:pointer;height:35px;line-height:35px;padding:.8px 14px 0 12px;border-radius:18px;background:var(--card,#ececef);color:var(--ink,#16151a);font-size:13px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box}
@media (prefers-reduced-motion:reduce){.jcv *{transition:none!important;animation:none!important}}`; document.head.appendChild(css);
  }
  const svg = (d, w = 16) => `<svg width="${w}" height="${w}" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${d}</svg>`;
  const IC = { p: svg('<rect x="3" y="2" width="3.6" height="12" rx="1"/><rect x="9.4" y="2" width="3.6" height="12" rx="1"/>'), r: svg('<path d="M4 2.2v11.6a.6.6 0 0 0 .9.5l9-5.8a.6.6 0 0 0 0-1l-9-5.8a.6.6 0 0 0-.9.5z"/>'),
    up: svg('<path d="M3.5 10.2 8 5.8l4.5 4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'), dn: svg('<path d="M3.5 5.8 8 10.2l4.5-4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 14) };
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };

  /* ---------- 붙이기 · 떼기 ---------- */
  let now = null; // 지금 떠 있는 표지 { el, stop }
  const folded = () => { try { return localStorage.getItem(KEY) === '0'; } catch (e) { return false; } };
  const setFold = v => { try { if (v) localStorage.setItem(KEY, '0'); else localStorage.removeItem(KEY); } catch (e) {} };
  function unmount() { const n = now; now = null; if (n && n.stop) n.stop(); }
  function none(el) { el.textContent = ''; el.style.display = 'none'; }
  async function mount(el, o) {
    unmount(); addCss(); const me = now = { el, stop: null };
    try {
      if (!o.set) return none(el);
      el.textContent = ''; el.classList.toggle('off', folded()); index();
      // 공략 글이 먼저 그려지게 한 번 쉬고 시작. 그동안은 무대 색만
      const c0 = (o.set.PH.find(p => fightCards(o.set, p).length) || o.set.PH[0] || {}).color; el.style.background = folded() ? '' : `linear-gradient(${c0} calc(100% - ${innerWidth <= 760 ? 219 : 279}px),transparent 0)`;
      await new Promise(r => requestAnimationFrame(() => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 250 }) : r(), 20))); if (now !== me) return; const D = load(o.set); if (!D.L.length) return none(el);
      if (folded()) { const b = mk('button', 'jcv-open', IC.dn + '3D 요약 표지 펼치기'); b.type = 'button'; b.onclick = () => { setFold(false); mount(el, o); }; el.appendChild(b); }
      else { const v = view(el, D, o, () => { setFold(true); mount(el, o); }); me.stop = v.stop; el.style.background = ''; const I = (await index())[D.key]; if (now !== me) return; if (!I) { v.stop(); me.stop = null; return none(el); } v.pics(I); return; }
      if (!(await index())[D.key] && now === me) none(el);
    } catch (e) { console.error(e); if (me.stop) me.stop(); me.stop = null; if (now === me) none(el); }
  }

  /* ---------- 화면 ---------- */
  function view(host, D, o, onFold) {
    const { P, L, k: K } = D, M = L.length, root = mk('section', 'jcv'); root.setAttribute('aria-label', '3D 요약 표지'); root.style.setProperty('--k', K);
    root.innerHTML = `<div class="st"><div class="bg"></div><div class="wp"></div><div class="ps"></div><div class="ps tl"></div><canvas aria-hidden="true"></canvas><div class="tt"></div><div class="cp"><div class="ph"><span></span><time></time></div><h2></h2><p></p></div></div>
<div class="dk"><div class="rl" tabindex="0" role="slider" aria-label="장면 넘기기" aria-valuemin="1"><div class="fr"></div><div class="hd"></div><div class="pv"><div></div><b></b><ul></ul></div></div><div class="nm"></div>
<div class="bt"><button type="button" class="q r pl"></button><small></small><span class="sp"></span><button type="button" class="q r fd" aria-label="표지 접기">${IC.up}</button><button type="button" class="q al">전체 재생</button><button type="button" class="gv">공략 보기</button></div></div>`;
    const $ = s => root.querySelector(s), st = $('.st'), wp = $('.wp'), ps = $('.ps'), tl = $('.tl'), cv = $('canvas'), rl = $('.rl'), fr = $('.fr'), hd = $('.hd'), nm = $('.nm'), pv = $('.pv'), pl = $('.pl'), tt = $('.tt');
    const raws = L.map(x => Math.max(3.4, (x.c.steps.length || 3) * 0.85)), sum = raws.reduce((a, b) => a + b, 0), secs = raws.map(s => sum > 105 ? Math.max(1.8, s * 100 / sum) : s); // 약 100초 안에 훑기 (기믹이 아주 많으면 한 장면 1.8초까지만 줄임)
    const brief = P.map(p => { const q = p.name.split(' · '), same = P.filter(x => x.name.split(' · ')[0] === q[0]).length > 1; return q[same && q[1] ? 1 : 0]; }); // 자리가 좁을 때 쓰는 짧은 이름 (앞말이 같은 페이즈가 여럿이면 둘째 말)
    let I = null, SRC = '', dead = false, W3 = null, no3d = false, waking = null, live = null, cur = -1, want = -1, pos = 0, play = false, tm = 0, w = 0, h = 0, m = false, drag = null, shake = 0, hit = '', lnK = '', touched = false, seen = true, Hs = 1, G = [], raf = 0, tmo = 0, brk = -1, t0 = 0, act = 0;
    const cache = new Map(), PK = new Map();
    const get = (n, pre) => { if (cache.has(n)) { const v = cache.get(n); cache.delete(n); cache.set(n, v); return v; }
      const pr = clip(L[n].c, L[n].p.color, n).then(async c => { c.n = n; if (pre && W3 && !dead) { W3.rn.compile(c.group, W3.cam, W3.sc); await new Promise(r => setTimeout(r, 200)); } if (dead) c.dispose(); return c; }); // 다음 장면은 셰이더까지 미리 준비해 두면 바뀔 때 안 끊김
      cache.set(n, pr); pr.catch(() => cache.delete(n));
      for (const [k, v] of cache) { if (cache.size <= 6) break; if (k === cur || k === n) continue; cache.delete(k); v.then(c => c.dispose(), () => {}); } return pr; };

    // 띠 칸 · 페이즈 이름
    const fs = L.map((x, n) => { const d = mk('div', 'f' + (x.j ? '' : ' a')); d.style.setProperty('--pc', x.p.color); for (let j = 0; j < K; j++) d.appendChild(mk('i')); fr.appendChild(d); return d; });
    const pb = P.map((p, i) => { const b = mk('button', '', '<i></i><span></span>'); b.type = 'button'; b.style.setProperty('--pc', p.color); b.setAttribute('aria-label', p.name); b.onclick = () => { touched = true; pos = L.findIndex(x => x.i === i) + 0.001; wake(); sync(); kick(); }; nm.appendChild(b); return b; });
    tt.textContent = o.title || ''; $('small').textContent = '주요 기믹을 간단히 보여드려요';
    host.appendChild(root);
    // 뒤에 까는 배경: 그곳의 실제 화면을 흐리게 (tools/cover-bg.js 가 만든 작은 그림 · 못 받으면 페이즈 색 그대로)
    const BG = `./assets/cover/bg/${D.key}.webp${VER ? '?v=' + VER : ''}`; { const im = new Image(); im.onload = () => { if (dead) return; $('.bg').style.backgroundImage = `url("${BG}")`; root.classList.add('pho'); }; im.src = BG; }

    const xOf = q => { const n = clamp(Math.floor(q), 0, M - 1); return G[n][0] + G[n][1] * clamp(q - n); }, qOf = x => { for (let n = 0; n < M; n++) if (x < G[n][0] + G[n][1] || n === M - 1) return n + clamp((x - G[n][0]) / Math.max(1, G[n][1]), 0, 0.999); return 0; };
    // 띠 그림 한 칸을 cw×ch 안에 꽉 차게
    const tile = (e, n, cw, ch, z = 1) => { if (!SRC) return; const s = Math.max(ch * z / TH, cw / TW), c = n % COLS, r = Math.floor(n / COLS); e.style.backgroundImage = SRC; e.style.backgroundSize = COLS * TW * s + 'px auto'; e.style.backgroundPosition = `${-(c * TW * s) - (TW * s - cw) * 0.46}px ${-(r * TH * s) - (TH * s - ch) * 0.4}px`; };
    function size() {
      const W = host.clientWidth; if (!W) return; m = W <= 700; root.classList.toggle('m', m); root.classList.toggle('low', !m && innerHeight <= 760);
      w = st.clientWidth; h = st.clientHeight; let cx, cy;
      if (m) { Hs = Math.min(h / 1.08, w / 0.98); cx = w / 2; cy = h * 0.38 - Hs * 0.034; } else { Hs = Math.min(h, w / 1.75); cx = w * 0.655; cy = h * 0.49; }
      [ps, tl].forEach(e => { Object.assign(e.style, { width: Hs * AR + 'px', height: Hs + 'px', left: cx - Hs * AR / 2 + 'px', top: cy - Hs / 2 + 'px' }); }); ps.style.backgroundSize = '100% 100%';
      if (W3) { W3.rn.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt([3.2e6, 2e6, 1.1e6, 0.6e6][Q] / (w * h)))); W3.rn.setSize(w, h, false); W3.cam.setViewOffset(Hs * AR, Hs, Hs * AR / 2 - cx, Hs / 2 - cy, w, h); }
      G = fs.map(f => [f.offsetLeft, f.offsetWidth]);
      const ch = m ? 84 : fr.clientHeight; fs.forEach((f, n) => [...f.children].forEach((e, j) => tile(e, n * K + j, G[n][1] / K, ch, 1.26)));
      // 제목: 위쪽 가운데 메뉴와 안 겹치게 줄이고, 그래도 길면 말줄임
      let mw = m ? w - 40 : innerWidth / 2 - 100 - st.getBoundingClientRect().left - 48; const fz = m ? 22 : 26, dn = !m && mw < 280; if (dn) mw = w - 96; tt.style.top = dn ? '64px' : ''; tt.style.maxWidth = mw + 'px'; tt.style.fontSize = ''; if (tt.scrollWidth > mw) tt.style.fontSize = Math.max(m ? 17 : 19, Math.floor(fz * mw / tt.scrollWidth * 10) / 10) + 'px';
      names(); if (want >= 0) still(want);
    }
    // 페이즈 이름 자리: 자기 칸 안에 들어가면 이름 전체 → 앞부분 → 마름모만. 지금 페이즈 이름은 늘 다 보이고, 그 자리에 걸리는 이웃만 잠깐 숨김
    function names() {
      if (!G.length) return;
      const c = want < 0 ? 0 : L[want].i;
      if (m) { pb.forEach((b, i) => { b.className = ''; b.lastChild.textContent = cut(P[i].name, 16); }); return; }
      const W = fr.offsetWidth, S = P.map((p, i) => G[L.findIndex(x => x.i === i)][0]), wid = pb.map((b, i) => { if (b._w && b._w[0] === (i === c)) return b._w; b.className = ''; const s = b.lastChild; const r = [i === c]; [cut(P[i].name, 24), brief[i]].forEach(t => { s.textContent = t; r.push([t, b.offsetWidth]); }); return b._w = r; });
      const cl = Math.max(0, Math.min(S[c], W - wid[c][1][1])), cr = cl + wid[c][1][1] + 12;
      pb.forEach((b, i) => { const s = b.lastChild; if (i === c) { s.textContent = wid[i][1][0]; b.className = ''; b.style.transform = `translateX(${cl}px)`; return; }
        const x = S[i], end = i < c ? Math.min(S[i + 1], cl) : i + 1 < P.length ? S[i + 1] : W, fit = [1, 2].find(j => x + wid[i][j][1] + (end === W ? 0 : 12) <= end); s.textContent = wid[i][fit || 2][0]; b.style.transform = `translateX(${Math.min(x, W - 13)}px)`;
        b.className = (i > c && x < cr) || (i < c && x + 14 > cl) ? 'x' : fit ? '' : 'o'; });
    }
    let colP = -1, colT = 0;
    function color(i, quick) { if (i === colP) return; const c = P[i].color, f = colP < 0; colP = i; st.style.setProperty('--on', onC(c)); clearTimeout(colT);
      if (f || RM.matches || quick) { st.style.setProperty('--c0', c); wp.className = 'wp'; return; }
      wp.className = 'wp'; st.style.setProperty('--c1', c); void wp.offsetWidth; wp.className = 'wp go'; colT = setTimeout(() => { st.style.setProperty('--c0', c); wp.className = 'wp'; }, 560); }
    const say = (n, k) => { const t = plain(L[n].c.steps[k]), q = t.match(/^\[([^\]]+)\]\s*([\s\S]*)$/), key = n + '|' + k; if (key === lnK) return; lnK = key; const e = $('.cp p'); e.textContent = ''; if (q) { const b = mk('em'); b.textContent = q[1]; e.append(b, '  ', q[2]); } else e.append(t); };
    const lineOf = n => I && I.l ? parseInt(I.l[n] || '0', 36) || 0 : 0;
    // 멈춘 그림: 첫 기믹은 큰 그림, 나머지는 띠 그림을 키워서 (3D 가 오기 전 · 3D 를 못 쓰는 기기)
    function still(n) { if (!I) return; ps.classList.toggle('on', !live && n === 0); const t = !live && n > 0 && !!SRC; tl.classList.toggle('on', t); if (t) tile(tl, n * K + (K >> 1), Hs * AR, Hs); }
    async function sync() {
      const n = clamp(Math.floor(pos), 0, M - 1); if (n === want && (!W3 || (live && live.n === n))) return; const fresh = n !== want; want = n; const x = L[n];
      if (fresh) { color(x.i); $('.ph span').textContent = cut(x.p.name, 24); $('.ph time').textContent = x.c.t != null ? mmss(x.c.t) : ''; const t = $('h2'); t.textContent = x.c.name; t.className = x.c.name.length > 24 ? 'xl' : x.c.name.length > 15 ? 'l' : '';
        pb.forEach((b, i) => b.setAttribute('aria-current', i === x.i)); names(); if (m) { const b = pb[x.i]; nm.scrollTo({ left: b.offsetLeft - w / 2 + b.offsetWidth / 2, behavior: RM.matches ? 'auto' : 'smooth' }); }
        fs.forEach((f, k) => f.classList.toggle('done', k <= n)); rl.setAttribute('aria-valuemax', M); rl.setAttribute('aria-valuenow', n + 1); rl.setAttribute('aria-valuetext', x.p.name + ' ' + x.c.name); still(n); if (!live) say(n, lineOf(n)); }
      if (!W3) return;
      let c; try { c = await get(n); } catch (e) { console.error(e); if (want === n && !dead) { brk = n; if (live) { W3.sc.remove(live.group); live = null; cv.classList.remove('on'); } lnK = ''; say(n, lineOf(n)); still(n); } return; } // 이 장면만 못 만들면 멈춘 그림으로 넘어감
      if (dead || want !== n) return; if (live) W3.sc.remove(live.group); live = c; cur = n; lnK = ''; W3.sc.add(c.group); c.seek(clamp(pos - n)); c.S.settle();
      if (play && n + 1 < M) (window.requestIdleCallback || setTimeout)(() => { if (!dead && want === n && !quiet()) get(n + 1, 1).catch(() => {}); }, { timeout: 700 });
    }
    const fail = () => { no3d = true; if (live) { live = null; cv.classList.remove('on'); } if (want >= 0) still(want); pl.classList.remove('ld'); };
    function paint(dt) {
      if (!G.length) return; tm += dt; const n = clamp(Math.floor(pos), 0, M - 1), x = xOf(pos);
      if (m) fr.style.transform = `translateX(${(w / 2 - x).toFixed(1)}px)`; else { fr.style.transform = ''; hd.style.transform = `translateX(${x.toFixed(1)}px)`; }
      if (!live || !W3) return; const p = clamp(pos - live.n);
      live.seek(p); live.S.tick(tm, dt || 1 / 60); const sp = live.S.STEPS[live.step], hk = live.n + ':' + live.step; if (sp && sp.tint && live.u > 0.45 && hit !== hk) { hit = hk; shake = RM.matches ? 0 : 1; }
      shake = Math.max(0, shake - dt * 3); W3.aim(live.n, p, live.fit, Math.sin(tm * 70) * shake * 1.6, Math.cos(tm * 83) * shake * 1.6); if (live.n === want) say(live.n, live.line());
      W3.rn.render(W3.sc, W3.cam); if (!cv.classList.contains('on')) { cv.classList.add('on'); ps.classList.remove('on'); tl.classList.remove('on'); pl.classList.remove('ld'); }
    }

    /* 3D 준비: 한 번만. 받기에 실패하면 멈춘 그림으로 계속 */
    const wake = force => { if (W3 || no3d || dead || (SAVE && !force)) return Promise.resolve(); return waking || (waking = (async () => { if (play) pl.classList.add('ld');
      try { const lib = await window.Arena3D.libs(); if (dead) return; W3 = world(lib.T, cv); size(); await sync(); kick(); } catch (e) { console.warn('표지 3D', e); if (!dead) fail(); } })()); };
    const SAVE = !!(navigator.connection && navigator.connection.saveData);

    /* 멈춰 있어야 할 때: 화면 밖 · 탭 가려짐 · 재생창이나 다른 화면이 덮음 */
    const covered = () => { const r = st.getBoundingClientRect(), a = Math.max(0, r.top), b = Math.min(innerHeight, r.bottom), e = b > a && document.elementFromPoint(r.left + r.width * 0.42, (a + b) / 2); return !!e && !root.contains(e); };
    const quiet = () => dead || document.hidden || !seen || (window.Arena3D.isOpen && window.Arena3D.isOpen());
    let Q = 0, fN = 0, fT = 0, cvT = 0, cvd = false;
    function loop(t) { raf = 0; if (dead) return;
      if (t - cvT > 500) { cvT = t; cvd = covered(); }
      if (quiet() || cvd) { t0 = 0; fN = 0; cvT = 0; clearTimeout(tmo); if (!document.hidden && seen) tmo = setTimeout(() => { if (!raf && !dead) raf = requestAnimationFrame(loop); }, 400); return; }
      const dt = t0 ? Math.min(0.05, (t - t0) / 1000) : 1 / 60, real = t0 ? t - t0 : 0; t0 = t;
      if (play && (no3d || brk === Math.floor(pos) || (live && live.n === Math.floor(pos)))) { pos += dt / secs[Math.floor(pos)]; if (pos >= M) { pos = M - 0.001; setPlay(false); } sync(); }
      paint(dt);
      // 끊기면 화질을 한 단계씩 내리고, 그래도 아주 느리면 저절로 넘기기를 멈춤
      if (live && real) { fT += real; if (++fN === 45) { const av = fT / fN; fN = fT = 0; if (av > 30 && Q < 3) { Q++; if (W3.rn.shadowMap.enabled) { W3.rn.shadowMap.enabled = false; W3.sun.castShadow = false; W3.sc.traverse(e => { [].concat(e.material || []).forEach(q => { q.needsUpdate = true; }); }); cache.forEach(v => v.then(c => c.group.traverse(e => { [].concat(e.material || []).forEach(q => { q.needsUpdate = true; }); }), () => {})); } size(); } else if (av > 160 && Q === 3 && play) setPlay(false); } }
      if (play || drag || t - act < (live ? 6000 : 1500)) raf = requestAnimationFrame(loop); else t0 = 0; } // 멈춘 채 6초가 지나면 그리기도 쉼
    const kick = () => { act = performance.now(); if (!raf && !dead) { clearTimeout(tmo); raf = requestAnimationFrame(loop); } };
    const setPlay = v => { play = v; act = performance.now(); pl.innerHTML = v ? IC.p : IC.r; pl.setAttribute('aria-label', v ? '멈춤' : '이어 보기'); if (!v) pl.classList.remove('ld'); };

    /* 누르기 */
    pl.onclick = () => { if (pos >= M - 0.01) pos = 0; setPlay(!play); if (play) { wake(true); sync(); } kick(); };
    st.onclick = () => { if (m) pl.click(); }; // 폰: 장면을 눌러도 이어 보기 · 멈춤
    $('.al').onclick = () => { try { window.Arena3D.playAll(P[0].id); } catch (e) { console.error(e); } };
    $('.gv').onclick = () => { if (o.pick) o.pick(touched ? L[clamp(want, 0, M - 1)].p.id : null); requestAnimationFrame(() => scrollTo({ top: scrollY + host.getBoundingClientRect().bottom, behavior: RM.matches ? 'auto' : 'smooth' })); };
    $('.fd').onclick = onFold;
    const px = e => e.clientX - fr.getBoundingClientRect().left;
    rl.addEventListener('pointerdown', e => { if (e.button) return; touched = true; drag = { x: e.clientX, p: pos, pl: play }; play = false; rl.setPointerCapture(e.pointerId); wake(); if (!m) { pos = qOf(px(e)); sync(); } kick(); });
    rl.addEventListener('pointermove', e => {
      if (m) { if (drag) { pos = clamp(drag.p - (e.clientX - drag.x) / 58 / K, 0, M - 0.001); sync(); } return; }
      const q = qOf(px(e)), n = Math.floor(q), x = L[n], j = clamp(Math.floor((q - n) * K), 0, K - 1), id = n * K + j;
      if (pv._n !== id) { pv._n = id; const [a, b, u] = pv.children; a.style.backgroundColor = x.p.color; tile(a, id, 264, 149); b.textContent = x.c.name; u.textContent = ''; (x.c.ev.length ? x.c.ev.map(v => v.join(' ')) : [x.p.name]).forEach(t => { const li = mk('li'); li.textContent = t; u.appendChild(li); }); }
      pv.style.left = clamp(xOf(n + (j + 0.5) / K) - 132, 0, Math.max(0, fr.offsetWidth - 264)) + 'px'; pv.classList.toggle('on', e.pointerType === 'mouse'); if (drag) { pos = q; sync(); } });
    const up = () => { if (drag) { play = drag.pl; drag = null; } }; ['pointerup', 'pointercancel'].forEach(t => rl.addEventListener(t, up)); rl.addEventListener('pointerleave', () => pv.classList.remove('on'));
    rl.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); touched = true; pos = clamp(Math.floor(pos) + d, 0, M - 1) + 0.001; wake(); sync(); kick(); });

    const ro = new ResizeObserver(() => { cancelAnimationFrame(ro.r); ro.r = requestAnimationFrame(() => { if (!dead) { size(); kick(); } }); }), io = new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) kick(); }), vis = () => { if (!document.hidden) kick(); };
    size(); setPlay(false); sync(); ro.observe(st); io.observe(st); document.addEventListener('visibilitychange', vis); if (document.fonts) document.fonts.ready.then(() => { if (!dead) { pb.forEach(b => { b._w = null; }); size(); } });
    paint(0);

    return {
      // 그림 목록이 왔을 때: [페이즈별 카드 수, 바뀐 표시, 첫 그림의 자리(0~1), 카드마다 글 줄 번호]
      pics(a) {
        I = { l: a[3] }; const u = (f, r) => `url("./assets/cover/${D.key}${f}.webp?r=${r}")`, same = a[0] === D.sig; if (!same) I.l = '';
        ps.style.backgroundImage = u('-p', a[1]); if (same) SRC = u('', a[1]); if (!touched && !drag) pos = clamp(+a[2] || 0, 0, 0.98); lnK = ''; size(); say(want, live ? live.line() : lineOf(want)); still(want); paint(0);
        // PC 는 공략 글이 뜨고 한가해진 뒤 저절로. 폰 · 데이터 절약은 누를 때까지 멈춘 그림
        if (!m && !SAVE && !matchMedia('(pointer:coarse)').matches) setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { if (dead) return; const go = () => { if (dead) return; if (quiet() || covered()) { setTimeout(go, 700); return; } if (!RM.matches && !drag && !play) setPlay(true); wake(); }; go(); }, { timeout: 3000 }), 900);
      },
      stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); clearTimeout(tmo); clearTimeout(colT); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); cache.forEach(v => v.then(c => c.dispose(), () => {})); cache.clear(); if (W3) { W3.free(); W3 = null; } root.remove(); }
    };
  }

  window.JamCover = { mount, unmount, _k: { load, clip, world, SH, TW, TH, COLS, AR } };
})();
