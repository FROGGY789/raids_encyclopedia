/* review-fb.js — 회초리 「🏫 파티 피드백」: 그 릴(연달아 트라이한 묶음) 전체를 모아서
 *   🌟 칭찬스티커: 멤버 한 명 한 명 잘한 점 (생존 · 기믹 · 손 · 시너지 · 탱버 · 성장 · 동선)
 *   📝 오답노트: 파티 전체의 문제만 (개인 지적 없음) — 반복되는 기믹 피격과 그때의 자리, 경감·외생기 배분, 시너지, 회복, 딜
 *   🎞 종합 피드백: 위 내용을 발표용 슬라이드로 (←/→ · 전체 화면) */
(() => {
  const FB_KEY = 'jamkeon.fb.d1', DV = 27; // 24: 외생기(ext · extTb · tbAll) · // 23: 확실한 기믹 실수만 센 수(mistS) · // 22: 시너지 창을 직접 연 횟수(synLead) · // 20: 큰 공격마다 파티 경감을 깐 사람(by) · // 16: 새 점수 체계(실행 60% + 기믹 40%, 힐러 파티 지원) // 15: 점수 한 길로 통일(전멸 연쇄·기믹 사건 수·분석 순서 영향 없앰) // 14: 부활 같은 긴 시전을 GCD 사용으로 셈 // 7: 기술 성격표 판정(mech-rules.js)으로 바뀜 → 예전 판 요약 다시 계산
  let AL = {}; // 공략 카드에 없는 공격 이름 → 같은 시간대 카드 공격 이름 (digest.al 모음)
  // 판 요약 저장: 브라우저 저장소(localStorage)는 5MB라 13판쯤 담으면 꽉 차서 저장이 조용히 실패 → 들어갈 때마다 다시 계산했음
  //   → IndexedDB(용량 넉넉)에 저장 · 처음 한 번 예전 localStorage 것도 옮겨 담음 · IndexedDB를 못 쓰는 브라우저만 예전 방식
  let MEM = {}, FDB = null;
  const lsOld = () => { try { return JSON.parse(localStorage.getItem(FB_KEY) || '{}'); } catch (e) { return {}; } };
  const RDY = (async () => {
    try {
      FDB = await new Promise(res => { try { const q = indexedDB.open('jamkeon-fb', 1); q.onupgradeneeded = () => q.result.createObjectStore('d'); q.onsuccess = () => res(q.result); q.onerror = () => res(null); } catch (e) { res(null); } });
      if (!FDB) { MEM = lsOld(); return; }
      const all = await new Promise(res => { const out = {}; try { const cur = FDB.transaction('d').objectStore('d').openCursor(); cur.onsuccess = () => { const c = cur.result; if (!c) return res(out); out[c.key] = c.value; c.continue(); }; cur.onerror = () => res(out); } catch (e) { res(out); } });
      Object.assign(MEM, all);
      const old = lsOld(), ks = Object.keys(old);
      if (ks.length) { try { const st = FDB.transaction('d', 'readwrite').objectStore('d'); ks.forEach(k => { if (old[k] && old[k].v === DV && !(MEM[k] && MEM[k].v === DV)) { MEM[k] = old[k]; st.put(old[k], k); } }); } catch (e) {} try { localStorage.removeItem(FB_KEY); } catch (e) {} }
    } catch (e) { MEM = lsOld(); FDB = null; }
  })();
  const lsGet = () => MEM;
  const lsPut = (id, d) => { let c; try { c = JSON.parse(JSON.stringify(d)); } catch (e) { return; } c.v = DV; MEM[id] = c; // 요약 쪽 버전(v: 6)과 여기 버전(DV)이 달라 저장해도 매번 버려졌음 → 저장할 때 DV로 찍음
    if (FDB) { try { const st = FDB.transaction('d', 'readwrite').objectStore('d'); st.put(c, id); } catch (e) {} return; }
    try { const ks = Object.keys(MEM); if (ks.length > 160) ks.slice(0, ks.length - 160).forEach(k => delete MEM[k]); localStorage.setItem(FB_KEY, JSON.stringify(MEM)); } catch (e) {} };
  const JOp = w => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? '은' : '는'; };
  // 칭찬·오답노트 강조: 숫자(점·번·%) 굵게, 「기술」 굵게, ' — ' 뒤 핵심 문장은 형광펜
  const hi = t => { let h = esc(t).replace(/&lt;(\/?)(b|em)&gt;/g, '<$1$2>');
    if (!/<b>/.test(h)) h = h.replace(/(?<![#\w.])(\d+(?:\.\d+)?)(\s?(?:%|점|번|트|명|초|개))?/g, m => `<b>${m}</b>`);
    h = h.replace(/「([^」<]+)」/g, '<b class="k">「$1」</b>');
    if (!/<em>/.test(h)) h = h.replace(/ — (.+)$/, ' — <em>$1</em>');
    return h; };
  // 대표 칭찬: ' — ' 앞 = 크게 한 줄, 뒤 = 작게 아랫줄
  const hd = t => { const i = String(t).indexOf(' — '); return i < 0 ? `<span class="h1">${hi(t)}</span>` : `<span class="h1">${hi(String(t).slice(0, i))}</span><span class="h2">${hi(String(t).slice(i + 3)).replace(/<\/?em>/g, '')}</span>`; };
  const KN = n => (window.JamKoName ? window.JamKoName(n) : n);
  const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const r1 = v => Math.round(v * 10) / 10;
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : null; };

  let css = false;
  function addCss() {
    if (css) return; css = true;
    const st = document.createElement('style'); st.textContent = `
.jf .fbhd{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}
.jf .fbhd h3{margin:0!important}
.jf .fbtl{display:flex;gap:6px;align-items:flex-end;height:58px;margin:12px 0 4px;padding:0 2px}
.jf .fbtl i{flex:1;max-width:44px;border-radius:8px 8px 3px 3px;background:linear-gradient(180deg,#ff8aa0,#e5484d);position:relative;min-height:5px}
.jf .fbtl i.k{background:linear-gradient(180deg,#5fe0a0,#1f9d55)}
.jf .fbtl i b{position:absolute;left:50%;bottom:-18px;transform:translateX(-50%);font-size:10.5px;font-style:normal;color:#7d6f80;white-space:nowrap}
.jf .fbtrend{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:26px}@media(max-width:800px){.jf .fbtrend{grid-template-columns:1fr}}
.jf .fbtrend>div{border-radius:18px;padding:12px 16px}.jf .fbtrend .g{background:#e6f7ee;color:#14532d}.jf .fbtrend .b{background:#fdecef;color:#5b1220}
.jf .fbtrend b{font-size:14px}.jf .fbtrend ul{margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.7}
.jf .fbprog{font-weight:800;color:#6b6480}
/* 🏆 시상대 (시안 A) */
.jf .pdm,.fbppt .pdm{position:relative;border-radius:22px;overflow:hidden;color:#fff;background:radial-gradient(120% 90% at 50% 0%,#3b2a7a 0%,#15122e 55%,#0b0a1a 100%);height:430px;margin:8px 0 14px}
/* 칭찬스티커 B: 가로 명함 2열 */
.fbppt .stb2{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:calc(1.1*var(--u)) calc(1.5*var(--u));min-height:0}
.fbppt .sbc{display:flex;border-radius:calc(1.5*var(--u));overflow:hidden;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.09);min-width:0;opacity:0;transform:translateY(calc(1*var(--u)));transition:opacity .45s ease,transform .45s ease}
.fbppt .sl.cur .sbc{opacity:1;transform:none}
.fbppt .sl.cur .sbc:nth-child(2){transition-delay:.06s}.fbppt .sl.cur .sbc:nth-child(3){transition-delay:.12s}.fbppt .sl.cur .sbc:nth-child(4){transition-delay:.18s}.fbppt .sl.cur .sbc:nth-child(5){transition-delay:.24s}.fbppt .sl.cur .sbc:nth-child(6){transition-delay:.3s}.fbppt .sl.cur .sbc:nth-child(7){transition-delay:.36s}.fbppt .sl.cur .sbc:nth-child(8){transition-delay:.42s}
.fbppt .sbs{flex:none;width:calc(11*var(--u));background:linear-gradient(160deg,var(--c1),var(--c2));display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(.4*var(--u))}
.fbppt .sbs span{font-size:calc(3.6*var(--u));line-height:1}.fbppt .sbs em{font-style:normal;font-size:calc(1.2*var(--u));font-weight:900;text-shadow:0 1px 2px #0005}
.fbppt .sbd{padding:calc(1*var(--u)) calc(1.6*var(--u));display:flex;flex-direction:column;justify-content:center;gap:calc(.6*var(--u));min-width:0}
.fbppt .sbn{display:flex;align-items:center;gap:calc(.7*var(--u));min-width:0}.fbppt .sbn b{font-size:calc(2*var(--u));font-weight:900;overflow:hidden;text-overflow:ellipsis}
.fbppt .sbd p{margin:0;font-size:calc(1.45*var(--u));line-height:1.45;opacity:.92;word-break:keep-all}
@media (max-width:760px){.fbppt .stb2{grid-template-columns:1fr}}
/* 이름 공개: 가운데 크게 */
.fbppt .rvl{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(1.2*var(--u));text-align:center}
.fbppt .rvm{width:calc(12*var(--u));height:calc(12*var(--u));border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff,var(--c1) 48%,var(--c2));box-shadow:0 0 0 calc(.7*var(--u)) rgba(255,255,255,.16),0 0 calc(6*var(--u)) calc(1*var(--u)) var(--c1);animation:rvB 1.6s ease-in-out infinite}
.fbppt .rvm span{font-size:calc(6.4*var(--u));line-height:1}
.fbppt .rvt{font-size:calc(2.4*var(--u));font-weight:900;letter-spacing:.04em;white-space:nowrap;color:var(--c1)}
.fbppt .rvd{font-size:calc(1.8*var(--u));font-weight:800;opacity:.7;letter-spacing:.2em;animation:rvD .5s steps(2) infinite;white-space:nowrap}
.fbppt .rvl:has(.nmh.on) .rvd{visibility:hidden;animation:none}
.fbppt .rvl .nmw{font-size:calc(8.5*var(--u));font-weight:900;gap:.25em;line-height:1.1}
.fbppt .rvl .nmw .job{font-size:.22em}.fbppt .rvl .nmh{white-space:nowrap}
.fbppt .rvl .nmh.on{text-shadow:0 0 .25em var(--c1),0 .05em 0 #0006}
@keyframes rvB{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
@keyframes rvD{50%{opacity:.25}}
.fbppt .cf.pt{background:none!important;width:auto!important;height:auto!important;line-height:1}
/* 특별 부문 · 감초상 시상대 */
.pdm.hw .pdr3{right:26%}
.pdm .pdsx{position:absolute;right:0;top:0;bottom:0;width:26%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 2.5%;border-left:2px dashed rgba(255,255,255,.14);background:radial-gradient(90% 60% at 50% 100%,rgba(94,234,212,.16),transparent 70%)}
.pdm .pdsh{position:absolute;top:16px;display:inline-flex;align-items:center;justify-content:center;height:26px;line-height:26px;padding:1.5px 12px 0;border-radius:13px;box-sizing:border-box;font-size:13px;font-weight:900;background:linear-gradient(135deg,#5eead4,#0f9f8a);color:#05332d;box-shadow:0 4px 16px rgba(94,234,212,.35)}
.pdm .pdsx .pdp{flex:none;width:100%;max-width:240px}
.pdm .pdsh{left:12px;top:12px}.pdm .pd-w .pdb{height:128px;border-radius:50% 50% 0 0/22px 22px 0 0}
.pdm .pd-w .pdb{animation-delay:1.6s}.pdm .pd-w .pdw,.pdm .pd-w .pdc{animation-delay:2s}
.fbppt .pdm.hw .pdr3{right:calc(28*var(--u));padding:0 calc(1.5*var(--u))}
.fbppt .pdm .pdsx{width:calc(28*var(--u))}.fbppt .pdm .pdsh{top:calc(2*var(--u));height:calc(3.2*var(--u));line-height:calc(3.2*var(--u));padding:1.5px calc(1.4*var(--u)) 0;border-radius:calc(1.6*var(--u));font-size:calc(1.5*var(--u))}
.fbppt .pdm .pd-w .pdb{height:calc(11*var(--u))}.fbppt .pdm .pdsx .pdp{flex:none}.fbppt .pdm .pdsh{left:calc(1.4*var(--u));top:calc(1.4*var(--u))}.fbppt .pdm .pdsx .pdp{max-width:none}
@media (max-width:760px){.pdm.hw .pdr3{right:30%}.pdm .pdsx{width:30%}.pdm .pdsh{font-size:11px;padding:1.5px 8px 0}}
.fbppt .pdm{flex:1;height:auto;min-height:0;margin:calc(1*var(--u)) 0 0}
.pdm .pds{position:absolute;top:-8%;width:30%;height:100%;background:linear-gradient(180deg,rgba(255,240,180,.32),rgba(255,240,180,0));clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);filter:blur(6px);opacity:0}
.pdm .pds.a{left:35%}.pdm .pds.b{left:8%;opacity:0}.pdm .pds.c{left:62%}
.pdm .pdr3{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:center;align-items:flex-end;gap:12px;padding:0 3%}
.pdm .pdp{flex:0 1 28%;max-width:300px;display:flex;flex-direction:column;align-items:center;min-width:0}
.pdm .pdw{display:flex;flex-direction:column;align-items:center;gap:5px;margin-bottom:10px;min-width:0;max-width:100%}
.pdm .pdw b{font-size:20px;font-weight:900;max-width:100%;overflow:hidden;text-overflow:ellipsis}.pdm .pd-g .pdw b{font-size:25px}
.pdc{width:72px;height:72px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#fff,var(--c1) 48%,var(--c2));box-shadow:0 0 0 5px rgba(255,255,255,.16),0 10px 26px rgba(0,0,0,.4)}
.pdc span{font-size:38px;line-height:1}.pdm .pd-g .pdc{width:94px;height:94px;box-shadow:0 0 0 6px rgba(255,220,120,.35),0 0 50px 8px rgba(255,200,60,.5)}.pdm .pd-g .pdc span{font-size:50px}
.pdc.sm{width:58px;height:58px;flex:none}.pdc.sm span{font-size:30px}
.pdm .pdb{width:100%;border-radius:14px 14px 0 0;position:relative;background:linear-gradient(180deg,var(--c1),var(--c2));display:flex;flex-direction:column;align-items:center;padding:8px 10px 0;transform-origin:bottom}
.pdm .pd-g .pdb{height:200px}.pdm .pd-s .pdb{height:155px}.pdm .pd-b .pdb{height:125px}
.pdm .pdn{font-size:48px;font-weight:900;opacity:.32;line-height:1}
.pdm .pdr{display:none!important}.jf .mvsp{position:relative}.jf .mvsp-in{transition:filter .6s ease,opacity .6s ease}.jf .mvsp:not(.open) .mvsp-in{filter:blur(16px) saturate(.6);opacity:.55;pointer-events:none;user-select:none}.jf .mvsp-b{position:absolute;left:50%;top:180px;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 26px;border-radius:18px;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 14px 34px -14px rgba(30,20,70,.55);cursor:pointer;color:#2a2440;white-space:nowrap;transition:transform .2s ease,opacity .4s ease}.jf .mvsp-b:hover{transform:translate(-50%,-50%) scale(1.04)}.jf .mvsp-b b{font-size:17px}.jf .mvsp-b small{font-size:12px;opacity:.7}.jf .mvsp.open .mvsp-b{opacity:0;pointer-events:none}.jf .mvfun{margin:2px 0 10px;font-size:14px;line-height:1.6;opacity:.85}.jf .mvfine{margin:6px 0 0;font-size:10.5px;line-height:1.4;opacity:.45;text-align:left}.fbppt .mvfine{position:absolute;left:calc(2.4*var(--u));bottom:calc(.9*var(--u));font-size:calc(.85*var(--u));opacity:.42;z-index:5;text-align:left;margin:0}.pdm .pdb{overflow:hidden;box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -14px 24px -12px rgba(0,0,0,.25)}.pdm .pdb::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.38),rgba(255,255,255,.08) 38%,transparent 60%);pointer-events:none}.pdm .pdb::after{content:'';position:absolute;top:-20%;bottom:-20%;left:-60%;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.08) 30%,rgba(255,255,255,.55) 50%,rgba(255,255,255,.08) 70%,transparent);transform:skewX(-18deg);animation:pdShine 3.2s ease-in-out infinite;pointer-events:none}.pdm .pd-s .pdb::after{animation-delay:.4s}.pdm .pd-b .pdb::after{animation-delay:.8s}.pdm .pd-w .pdb::after{animation-delay:1.2s}.pdm .pd-hid .pdb::after{display:none}@keyframes pdShine{0%{left:-60%}55%,100%{left:130%}}@media (prefers-reduced-motion:reduce){.pdm .pdb::after{animation:none;display:none}}.pdm .pdr{position:absolute;top:10px;bottom:10px;left:9px;right:9px;display:flex;flex-direction:column;justify-content:space-evenly;gap:5px}
.pdm .pdr div{white-space:nowrap;background:rgba(15,10,40,.55);border-radius:9px;padding:5px 8px;font-size:12.5px;line-height:1.35;overflow:hidden;text-overflow:ellipsis}.pdm .pdr i{font-style:normal;margin-right:5px}

.pdm .pdx{position:absolute;right:16px;top:16px;width:220px;background:linear-gradient(135deg,var(--c1),var(--c2));border-radius:16px;padding:12px 13px;box-shadow:0 10px 30px rgba(232,69,124,.4);display:flex;flex-direction:column;align-items:flex-start;gap:5px}
.pdm .pdx h5{margin:0;font-size:14px;font-weight:900}.pdm .pdx b{font-size:18px;font-weight:900;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pdm .pdx p{margin:0;font-size:12.5px;line-height:1.4;background:rgba(0,0,0,.18);border-radius:8px;padding:5px 8px;width:100%}.pdm .pdx p i{font-style:normal;margin-right:4px}
.pdm .pd-empty{visibility:hidden}
/* 올라오는 연출: 은 → 동 → 금, 메달 튀어 오르며 회전 */
.pdm .pdb{animation:pdUp .7s cubic-bezier(.2,1.3,.4,1) both}.pdm .pdw{animation:pdPop .7s cubic-bezier(.2,1.6,.4,1) both}.pdm .pdc{animation:pdSpin 1.1s ease-out both}
.pdm .pd-s .pdb{animation-delay:.15s}.pdm .pd-s .pdw,.pdm .pd-s .pdc{animation-delay:.55s}
.pdm .pd-b .pdb{animation-delay:.5s}.pdm .pd-b .pdw,.pdm .pd-b .pdc{animation-delay:.9s}
.pdm .pd-g .pdb{animation-delay:1s}.pdm .pd-g .pdw,.pdm .pd-g .pdc{animation-delay:1.5s}
.pdm .pds{animation:pdLight 1s ease 1.4s both}.pdm .pds.a{animation-delay:1.5s}.pdm .pdx{animation:pdPop .6s cubic-bezier(.2,1.6,.4,1) 2.1s both}
.fbppt .pdm:not(.go) .pdb,.fbppt .pdm:not(.go) .pdw,.fbppt .pdm:not(.go) .pdx{animation:none;opacity:0}
@keyframes pdUp{from{transform:scaleY(0)}to{transform:none}}
@keyframes pdPop{0%{opacity:0;transform:translateY(40px) scale(.6)}100%{opacity:1;transform:none}}
@keyframes pdSpin{0%{transform:rotateY(0)}100%{transform:rotateY(720deg)}}
@keyframes pdLight{from{opacity:0}to{opacity:1}}
.pdm .pds.b,.pdm .pds.c{animation-name:pdLight2}@keyframes pdLight2{from{opacity:0}to{opacity:.5}}
@media (prefers-reduced-motion:reduce){.pdm *{animation:none!important;opacity:1!important}}
/* 사람별 칭찬 상세 */
.jf .mvds{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px;margin-bottom:8px}
.mvd{border-radius:20px;background:#fff;box-shadow:0 18px 40px -28px #2a2a5a66;padding:16px 18px;border-top:6px solid var(--c1);display:flex;flex-direction:column;gap:12px;min-width:0}
.mvd .mvdh{display:flex;align-items:center;gap:12px;min-width:0}.mvd .mvdk{font-size:13px;font-weight:800;color:var(--c2)}
.mvd h4{margin:2px 0 0;display:flex;align-items:center;gap:6px;font-size:19px;font-weight:900;min-width:0}
.mvb{display:grid;gap:7px}.fbj{width:1.15em;height:1.15em;box-sizing:border-box;border:2px solid var(--rc,#888);border-radius:50%;object-fit:cover;display:inline-block;vertical-align:-.2em;margin-right:.32em;background:#1f1d28}.mvb{display:grid;grid-template-columns:max-content minmax(60px,1fr) max-content;column-gap:10px}.mbr{display:grid;grid-column:1/-1;grid-template-columns:subgrid;grid-template-rows:auto auto;column-gap:10px;align-items:center;font-size:13px;font-weight:700}
.mbr u{display:block;height:9px;border-radius:5px;background:#0000000f;overflow:hidden}.mbr u i{display:block;height:100%;width:var(--w);border-radius:5px;background:linear-gradient(90deg,var(--c2),var(--c1))}
.mbr em{font-style:normal;font-size:12px;color:#666}.mbr.na em,.mbr.na span{opacity:.55}.mbr.hi em{color:var(--c2);font-weight:900}
.mbr small{grid-column:2/4;font-size:11.5px;font-weight:500;color:#888;margin-top:1px}
.mvb.go .mbr u i{animation:mbGrow .9s cubic-bezier(.2,.9,.3,1) both}.mvb.go .mbr:nth-child(2) u i{animation-delay:.1s}.mvb.go .mbr:nth-child(3) u i{animation-delay:.2s}.mvb.go .mbr:nth-child(4) u i{animation-delay:.3s}.mvb.go .mbr:nth-child(5) u i{animation-delay:.4s}
@keyframes mbGrow{from{width:0}to{width:var(--w)}}
.mvd .mvdl b{font-size:14px;font-weight:900}.mvd ul{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:6px}.mvd li{display:grid;grid-template-columns:20px 1fr;gap:6px;font-size:13.5px;line-height:1.5;word-break:keep-all}.mvd li i{font-style:normal}
.fbppt .mvd{flex:1;background:rgba(255,255,255,.07);box-shadow:none;color:#fff;border-radius:calc(1.6*var(--u));padding:calc(1.8*var(--u)) calc(2.2*var(--u));display:grid;grid-template-columns:1fr 1.15fr;grid-template-rows:auto 1fr;gap:calc(1.4*var(--u)) calc(2.6*var(--u));margin-top:calc(.8*var(--u))}
.fbppt .mvd .mvdh{grid-column:1/-1}.fbppt .mvd h4{font-size:calc(3.2*var(--u))}.fbppt .mvd .mvdk{font-size:calc(1.7*var(--u));color:var(--c1)}
.fbppt .pdc.sm{width:calc(7*var(--u));height:calc(7*var(--u))}.fbppt .pdc.sm span{font-size:calc(3.8*var(--u))}
.fbppt .mvb{gap:calc(1.1*var(--u));align-content:center}.fbppt .mbr{grid-template-columns:subgrid;font-size:calc(1.7*var(--u))}.fbppt .mbr u{height:calc(1.1*var(--u));background:rgba(255,255,255,.12)}
.fbppt .mbr em{font-size:calc(1.5*var(--u));color:rgba(255,255,255,.7)}.fbppt .mbr.hi em{color:var(--c1)}.fbppt .mbr small{font-size:calc(1.35*var(--u));color:rgba(255,255,255,.55)}
.fbppt .mvd .mvdl{align-self:center}.fbppt .mvd .mvdl b{font-size:calc(2*var(--u))}.fbppt .mvd li{font-size:calc(1.75*var(--u));grid-template-columns:calc(2.6*var(--u)) 1fr;gap:calc(.6*var(--u))}.fbppt .mvd ul{gap:calc(.9*var(--u))}
.fbppt .pdm .pdw b{font-size:calc(2.6*var(--u))}.fbppt .pdm .pd-g .pdw b{font-size:calc(3.2*var(--u))}.fbppt .pdm .pdr div{font-size:calc(1.3*var(--u))}.fbppt .pdm .pdr3{padding-right:calc(27*var(--u))}.fbppt .pdm .pdx{width:calc(23*var(--u))}
.fbppt .pdm .pd-g .pdb{height:calc(20*var(--u))}.fbppt .pdm .pd-s .pdb{height:calc(15.5*var(--u))}.fbppt .pdm .pd-b .pdb{height:calc(12*var(--u))}.fbppt .pdm .pdr3{padding:0 calc(30*var(--u)) 0 calc(2*var(--u))}.fbppt .pdm .pdp{flex:1 1 0;max-width:none}.fbppt .pdm .pdx{top:auto;bottom:calc(3*var(--u));right:calc(2*var(--u))}.fbppt .pdc{width:calc(8*var(--u));height:calc(8*var(--u))}.fbppt .pdc span{font-size:calc(4.2*var(--u))}.fbppt .pdm .pd-g .pdc{width:calc(10.5*var(--u));height:calc(10.5*var(--u))}.fbppt .pdm .pd-g .pdc span{font-size:calc(5.6*var(--u))}.fbppt .pdm .pdn{font-size:calc(5.5*var(--u))}.fbppt .pdm .pdr{top:calc(1.2*var(--u));bottom:calc(1.2*var(--u))}
.fbppt .pdm .pdx{width:calc(26*var(--u))}.fbppt .pdm .pdx p{font-size:calc(1.4*var(--u))}
@media (max-width:760px){.jf .pdm{height:400px}.pdm .pdr div{font-size:11px}.pdm .pdx{position:static;width:auto;margin:10px}.pdm .pdr3{gap:6px}.jf .pdm .pdw b{font-size:15px}}
@media (max-aspect-ratio:1/1){.fbppt .mvd{grid-template-columns:1fr}}
.pdm .pd-hid .pdc{background:radial-gradient(circle at 35% 30%,#6b6488,#3b355a);box-shadow:0 0 0 5px rgba(255,255,255,.08)}.pdm .pd-hid .pdc span{font-size:30px;color:#cfc8ff;font-weight:900}.pdm .pd-hid .pdw b{font-size:15px;opacity:.55}.pdm .pd-hid .pdb{filter:saturate(.35) brightness(.7)}
.fbppt .pdm.step .pdp:not(.pd-new) *,.fbppt .pdm.step .pdx:not(.pd-new),.fbppt .pdm.step .pds{animation:none!important;opacity:1}
.fbppt .pdm.step .pds.b,.fbppt .pdm.step .pds.c{opacity:.5}.fbppt .pdm.first .pds{animation:none;opacity:.25}
.fbppt .pdm.step:not(.go) .pd-new *,.fbppt .pdm.step:not(.go) .pdx.pd-new{opacity:0}
.fbppt .pdm.step.go .pd-new .pdw,.fbppt .pdm.step.go .pd-new .pdc,.fbppt .pdm.step.go .pdx.pd-new{animation-delay:.15s}.fbppt .pdm.step.go .pd-new .pdb{animation:pdGlow 1.2s ease .1s both}
@keyframes pdGlow{0%{filter:brightness(1)}35%{filter:brightness(1.7)}100%{filter:brightness(1)}}
.fbppt .pdm .pd-hid .pdc span{font-size:calc(3.6*var(--u))}.fbppt .pdm .pd-hid .pdw b{font-size:calc(1.8*var(--u))}
.jf .mvp{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}
.jf .mv{position:relative;border-radius:22px;background:#fff;box-shadow:0 18px 40px -28px #2a2a5a66;overflow:hidden;padding:0 0 12px}
.jf .mv .mvm{display:flex;align-items:center;gap:10px;padding:12px 16px;background:linear-gradient(135deg,var(--c1),var(--c2));color:#fff}
.jf .mv .mvm i{font-style:normal;font-size:30px;line-height:1}.jf .mv .mvm b{font-size:17px;font-weight:900;text-shadow:0 1px 2px #0003}
.jf .mv h4{display:flex;align-items:center;gap:6px;margin:12px 16px 6px;font-size:17px;font-weight:900}
.jf .mv ul{list-style:none;margin:0;padding:0 16px;display:grid;gap:6px}.jf .mv li{display:grid;grid-template-columns:20px 1fr;gap:6px;font-size:13.5px;line-height:1.5;word-break:keep-all}.jf .mv li i{font-style:normal}
.jf .mv-g{box-shadow:0 0 0 2px #f7c94899,0 18px 40px -24px #d99a0688}
html.dark .jf .mv,.dark .jf .mv{background:#1e1d2b}
.jf .stk{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:16px}
.jf .stc{position:relative;border-radius:26px;background:#fff;border:1px solid #fff;box-shadow:0 18px 40px -28px #2a2a6a88;overflow:visible;display:flex;flex-direction:column}
.stc:hover,.stc:focus-within{z-index:5}
.jf .stc .sth{position:relative;display:flex;align-items:center;gap:14px;padding:18px 18px 16px 20px;border-bottom:1px solid #00000008}
.jf .stc .sth::before{content:"";position:absolute;inset:0;border-radius:25px 25px 0 0;background:linear-gradient(120deg,var(--c1),var(--c2));opacity:.16;pointer-events:none}
.jf .stc .stn{position:relative;flex:1;min-width:0}
.jf .stc .st{position:relative;flex:none;width:70px;height:70px;border-radius:50%;display:grid;place-items:center;text-align:center;font-weight:900;font-size:11.5px;line-height:1.15;color:#fff;background:radial-gradient(circle at 35% 30%,#ffffff55,transparent 45%),linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 10px 22px -10px var(--c2),inset 0 0 0 4px #ffffff55;transform:rotate(-10deg)}
.jf .stc .st span{font-size:22px;display:block;line-height:1;margin-bottom:2px}
.jf .stc h4{margin:0 0 4px;font-size:20px;font-weight:900;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jf .stc .meta{font-size:13px;font-weight:700;color:#6b6480}
.jf .stc .stb{padding:14px 20px 18px}
.jf .awr,.fbppt .awr{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}.jf .aw,.fbppt .aw{display:inline-flex;align-items:baseline;gap:5px;border-radius:999px;padding:4px 11px 5px 8px;font-size:13px;font-weight:900;color:var(--ac);background:color-mix(in srgb,var(--ac) 13%,#fff);border:1px solid color-mix(in srgb,var(--ac) 40%,#fff)}.jf .aw.aw{box-sizing:border-box;height:33.5px;line-height:33.5px;padding:0 11px 0 8px;align-items:center;white-space:nowrap}.jf .aw i,.fbppt .aw i{font-style:normal;font-size:15px}.jf .aw small,.fbppt .aw small{font-size:11px;font-weight:700;color:#6b6480}.fbppt .awr.p{margin-bottom:calc(1.2*var(--u))}.fbppt .awr.p .aw{font-size:calc(1.35*var(--u));padding:.3em .9em .35em .6em}.fbppt .awr.p .aw i{font-size:1.2em}.fbppt .awr.p .aw small{font-size:.75em}
.jf .stc .hl{margin:0 0 10px;font-size:15px;font-weight:800;color:#3b2e40;line-height:1.5}
.jf .stc ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.jf .stc li{display:grid;grid-template-columns:26px 1fr;gap:6px;font-size:14px;line-height:1.55;color:#2b2433}
.jf .stc .stb b{font-weight:900;color:var(--c2)}.jf .stc .stb em,.jf .on em,.fbppt em{font-style:normal;font-weight:800;background:linear-gradient(transparent 58%,#ffe48a 58%);border-radius:2px;padding:0 1px}
.fbppt em{background:none!important;color:#ffd84d!important;font-weight:800}.fbppt b.k{color:#c4b5ff!important}.fbppt .sl>.opt .glass li b{color:#ff9fb0!important}.fbppt .sl>.opt .f li b{color:#8ff0b5!important}
.jf .on .pt li b,.fbppt .sl>.opt .glass li b{font-weight:900;color:#c0304d}.jf .on .pt .f li b,.fbppt .sl>.opt .f li b{color:#1f8a55}.jf .on b.k,.fbppt b.k{color:#4b3bd6}.jf .stc b.k{color:#4b3bd6}
.jf .stc .hl{display:grid;grid-template-columns:30px 1fr;gap:6px;align-items:start}.jf .stc .hl>i{font-style:normal;font-size:22px;line-height:1.2}.jf .stc .hl .h1{display:block;font-size:16.5px;font-weight:900;letter-spacing:-.02em;line-height:1.35}.jf .stc .hl .h2{display:block;margin-top:2px;font-size:13.5px;font-weight:700;color:var(--c2);line-height:1.45}
.fbppt .hlp{display:grid;grid-template-columns:calc(4.4*var(--u)) 1fr;gap:calc(1*var(--u));align-items:start;margin-bottom:calc(1.2*var(--u))}.fbppt .hlp>i{font-style:normal;font-size:calc(3.4*var(--u));line-height:1.1}.fbppt .hlp .h1{display:block;font-size:calc(3.2*var(--u));font-weight:900;letter-spacing:-.03em;line-height:1.2}.fbppt .hlp .h2{display:block;margin-top:calc(.6*var(--u));font-size:calc(1.9*var(--u));font-weight:700;color:#ffd84d;line-height:1.4}.fbppt .hlp .h2 b{color:inherit}
.jf .on .pt,.fbppt .sl>.opt,.jf .stc{word-break:keep-all;overflow-wrap:break-word;text-wrap:pretty}
.bl{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:5px}.bl li{position:relative;padding-left:14px;line-height:1.5}.bl li::before{content:"";position:absolute;left:2px;top:.62em;width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.45}.bl li.nb{padding-left:0}.bl li.nb::before{display:none}
.jf .on .pt b small,.fbppt .sl>.opt b small{font-weight:700;opacity:.65;font-size:.85em;margin-left:4px}
.fbppt .sl>.opt .bl{gap:calc(.7*var(--u));margin-top:calc(.8*var(--u))}.fbppt .sl>.opt .bl li{padding-left:calc(1.6*var(--u))}.fbppt .sl>.opt .bl li::before{width:calc(.6*var(--u));height:calc(.6*var(--u))}.fbppt .sl>.opt .bl li.nb{padding-left:0}
.jf .stc li>i{font-style:normal;font-size:17px;line-height:1.3}
.jf .onote{display:grid;gap:16px}
.jf .on{position:relative;display:grid;grid-template-columns:86px 1fr;gap:4px 18px;border-radius:26px;padding:22px 22px 20px;background:#ffffffe6;border:1px solid #fff;box-shadow:0 18px 40px -28px #2a2a6a88}
.jf .on .no{grid-row:1/span 3;font:900 62px/1 "Pretendard Variable",Pretendard,system-ui,sans-serif;letter-spacing:-.05em;color:var(--oc);text-align:center}
.jf .on .no small{display:block;margin-top:8px;font-size:11.5px;line-height:normal;letter-spacing:0;font-weight:900;color:#fff;background:var(--oc);border-radius:999px;padding:2px 0}
.jf .on h4{margin:4px 0 6px;font-size:22px;line-height:1.35;font-weight:900;letter-spacing:-.02em}
.jf .on .ch{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}.jf .on .ch span{border-radius:999px;padding:4px 11px;font-size:12.5px;font-weight:800;background:#f3f1f8;color:#3b2e40}.jf .on .ch span.r{background:#ffe4e8;color:#b4123a}
.jf .on .pt{display:grid;gap:10px}
.jf .on .pt>div{border-radius:14px;padding:10px 14px;background:#f8f7fc;font-size:15px;line-height:1.7}
.jf .on .pt>div>b{display:block;font-size:12.5px;letter-spacing:.02em;margin-bottom:2px}
.jf .on .pt .w>b{color:#6b6480}.jf .on .pt .s>b{color:#7b4fd6}.jf .on .pt .f{background:#eefaf3}.jf .on .pt .f>b{color:#1f8a55}
.jf .on .pt div div{margin:2px 0}
@media(max-width:640px){.jf .on{grid-template-columns:1fr}.jf .on .no{grid-row:auto;text-align:left;font-size:44px}.jf .on .no small{display:inline-block;padding:3px 10px;margin:0 0 0 8px;vertical-align:10px}}
/* 발표용 슬라이드 */
.fbppt{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(70% 60% at 10% 0%,#3a2f7a,transparent 70%),radial-gradient(60% 60% at 100% 100%,#6a1f4f,transparent 70%),#120f24;color:#fff;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;--u:min(1vw,1.7778vh);opacity:0;transition:opacity .35s}
.fbppt.on{opacity:1}
.fbppt>.stage{position:relative;width:calc(100*var(--u));height:calc(56.25*var(--u))}
.fbppt .sl{position:absolute;inset:0;padding:calc(4.2*var(--u)) calc(5.5*var(--u));box-sizing:border-box;display:flex;flex-direction:column;opacity:0;transform:translateX(3%) scale(.985);filter:blur(6px);transition:opacity .55s cubic-bezier(.2,.8,.2,1),transform .55s cubic-bezier(.2,.8,.2,1),filter .55s;pointer-events:none}
.fbppt .sl.cur{opacity:1;transform:none;filter:none;pointer-events:auto}
.fbppt .sl.past{transform:translateX(-3%) scale(.985)}
.fbppt .kk{font-size:calc(1.35*var(--u));font-weight:800;letter-spacing:.14em;opacity:.65}
.fbppt h1{margin:calc(1*var(--u)) 0 0;font-size:calc(4.6*var(--u));line-height:1.18;font-weight:900;letter-spacing:-.03em}
.fbppt h2{margin:calc(.6*var(--u)) 0 calc(1.6*var(--u));font-size:calc(3.1*var(--u));line-height:1.25;font-weight:900;letter-spacing:-.02em}
.fbppt .sub{font-size:calc(1.7*var(--u));opacity:.8;margin-top:calc(1.2*var(--u))}
.fbppt .chips{display:flex;flex-wrap:wrap;gap:calc(.8*var(--u));margin-top:calc(2*var(--u))}
.fbppt .chips span{border-radius:999px;padding:calc(.6*var(--u)) calc(1.4*var(--u));font-size:calc(1.5*var(--u));font-weight:800;background:#ffffff1f;border:1px solid #ffffff2e;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.fbppt .glass{border-radius:calc(2*var(--u));background:#ffffff14;border:1px solid #ffffff26;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);padding:calc(1.6*var(--u)) calc(2*var(--u))}
.fbppt .two{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.6*var(--u));flex:1;min-height:0}
.fbppt ul{margin:0;padding-left:calc(2*var(--u));font-size:calc(1.75*var(--u));line-height:1.6}
.fbppt li{margin:calc(.4*var(--u)) 0}
.fbppt .bars{display:flex;gap:calc(.7*var(--u));align-items:flex-end;height:calc(13*var(--u));margin:calc(.6*var(--u)) 0 calc(2.8*var(--u))}
.fbppt .bars i{flex:1;max-width:calc(5*var(--u));border-radius:calc(.8*var(--u)) calc(.8*var(--u)) calc(.3*var(--u)) calc(.3*var(--u));background:linear-gradient(180deg,#ff8aa0,#e5484d);position:relative;min-height:calc(.5*var(--u))}
.fbppt .bars i.k{background:linear-gradient(180deg,#7cf0b8,#1f9d55)}
.fbppt .bars i b{position:absolute;left:50%;bottom:calc(-2.3*var(--u));transform:translateX(-50%);font-size:calc(1.2*var(--u));font-style:normal;opacity:.75;white-space:nowrap}
.fbppt .stkl{display:grid;grid-template-columns:1fr calc(22*var(--u));gap:calc(3*var(--u));align-items:center;flex:1}
.fbppt .stkl ul{list-style:none;padding:0;font-size:calc(2*var(--u))}
.fbppt .stkl li{display:grid;grid-template-columns:calc(3.2*var(--u)) 1fr;gap:calc(.6*var(--u));margin:calc(1*var(--u)) 0}
.fbppt .stkl li i{font-style:normal}
.fbppt .bigst{width:calc(20*var(--u));height:calc(20*var(--u));border-radius:50%;display:grid;place-items:center;text-align:center;font-weight:900;font-size:calc(2.3*var(--u));line-height:1.15;background:radial-gradient(circle at 35% 30%,#ffffff66,transparent 45%),linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 calc(2*var(--u)) calc(5*var(--u)) calc(-2*var(--u)) var(--c2),inset 0 0 0 calc(.6*var(--u)) #ffffff55;transform:rotate(-10deg)}
.fbppt .bigst span{display:block;font-size:calc(6*var(--u));line-height:1}
.fbppt .stg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:calc(1.2*var(--u));flex:1;align-content:center}
.fbppt .sgc{padding:calc(1.2*var(--u)) calc(1.4*var(--u));display:flex;flex-direction:column;gap:calc(.7*var(--u));min-width:0}
.fbppt .sgh{display:flex;align-items:center;gap:calc(1*var(--u))}
.fbppt .sgs{flex:none;width:calc(5*var(--u));height:calc(5*var(--u));border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:calc(2.6*var(--u));background:radial-gradient(circle at 35% 30%,var(--c1),var(--c2))}
.fbppt .sgn{min-width:0;display:flex;flex-direction:column;gap:.15em}.fbppt .sgn,.fbppt .sgn *{white-space:nowrap;word-break:keep-all}.fbppt .sgj{display:flex;font-size:calc(1.15*var(--u))}.fbppt .sgn b{display:block;font-size:calc(1.9*var(--u));overflow:hidden;text-overflow:ellipsis}.fbppt .sgn small{display:block;font-size:calc(1.3*var(--u));opacity:.75}
.fbppt .mvh{display:flex;align-items:center;gap:.4em;font-size:calc(2.6*var(--u));font-weight:900;margin-bottom:calc(1*var(--u))}.fbppt .mvh i{font-style:normal;font-size:1.4em}
.fbppt .sgc p{margin:0;font-size:calc(1.45*var(--u));line-height:1.5;word-break:keep-all}
@media (max-aspect-ratio:1/1){.fbppt .stg{grid-template-columns:repeat(2,minmax(0,1fr))}}
.fbppt .job{display:inline-block;font-size:calc(1.4*var(--u));font-weight:900;border-radius:calc(.6*var(--u));padding:calc(.2*var(--u)) calc(.8*var(--u));margin-right:calc(1*var(--u));vertical-align:calc(.7*var(--u))}
.fbppt .onum{display:flex;gap:calc(2.4*var(--u));align-items:flex-start}
.fbppt .onum>b{font-size:calc(11*var(--u));line-height:.9;font-weight:900;letter-spacing:-.06em;color:var(--oc)}
.fbppt .sl>.opt{display:grid;grid-template-columns:1fr 1fr 1fr;gap:calc(1.2*var(--u));margin-top:calc(1*var(--u));flex:1;min-height:0}
.fbppt .sl>.opt>div{font-size:calc(1.5*var(--u));line-height:1.6;overflow:hidden}
.fbppt .sl>.opt>div>b{display:block;font-size:calc(1.25*var(--u));letter-spacing:.1em;opacity:.7;margin-bottom:calc(.4*var(--u))}
.fbppt .sl>.opt>div.f{background:#1f9d5530;border-color:#5fe0a055}
.fbppt .bar{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:10px 16px;font-size:13px;opacity:.55;transition:opacity .3s}
.fbppt .bar:hover{opacity:1}
.fbrpb{display:inline-flex;align-items:center;gap:4px;border:0;border-radius:999px;padding:4px 11px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;background:#221d3d;color:#fff;box-shadow:0 6px 14px -8px #221d3d;transition:transform .2s}.fbrpb:hover{transform:translateY(-1px)}
.fbppt .fbrpb.big{font-size:calc(1.5*var(--u));padding:calc(.6*var(--u)) calc(1.6*var(--u));background:#fff;color:#221d3d}
.fbrp{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:#0d0b1ae8;opacity:0;transition:opacity .3s}.fbrp.on{opacity:1}
.fbrp-open .fbppt *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation-play-state:paused!important}
.fbrp .rh .jrp{width:min(94vw,calc(94vh - 225px),1100px);min-width:min(94vw,560px);grid-template-columns:minmax(0,1fr)!important;max-width:none!important}.fbrp .rh .jrp>div:first-child{min-width:0}
.fbrp .box{width:fit-content;max-width:96vw;max-height:96vh;overflow:hidden;border-radius:20px;background:#f4f3fa;color:#16151a;box-shadow:0 30px 80px -30px #000;padding:12px 14px 14px}
.fbrp .hd{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:14px}.fbrp .hd .m{color:#6f6c78;font-size:13px}
.fbrp .fbx{margin-left:auto;width:32px;height:32px;border:0;border-radius:50%;background:#221d3d14;color:#221d3d;font:inherit;font-size:15px;font-weight:800;cursor:pointer;display:grid;place-items:center;padding:0}
.jf .on .ch{align-items:center}
.jf .on .ch .fbrpi,.jf .on .ch .fb3d{box-sizing:border-box;height:30px;margin:0;display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:0 13px!important;font:inherit;font-size:12.5px!important;line-height:30px!important;justify-content:center;font-weight:800;cursor:pointer;white-space:nowrap;width:auto;transition:background .2s,color .2s,box-shadow .2s}
.jf .on .ch .fbrpi{border:1px solid #221d3d!important;background:#221d3d!important;color:#fff!important;box-shadow:0 6px 14px -8px #221d3d}
.jf .on .ch .fbrpi.act{background:#fff!important;color:#221d3d!important;border-color:#221d3d!important;box-shadow:none}
.jf .on .ch .fb3d{border:1px solid #d6d0ee!important;background:#fff!important;color:#4b3bd6!important}.jf .on .ch .fb3d:hover{background:#f3f0ff!important}
.jf .on .ch .pl{font-size:10.5px}
.jf .fbrpi .pl,.fbrpi .pl{display:inline-flex!important;align-items:center;justify-content:center;width:18px;height:18px;padding:0 0 0 1px!important;margin:0;box-sizing:border-box;border:0!important;border-radius:50%;background:#ffffff2e!important;color:inherit!important;font-size:8.5px!important;line-height:normal!important;gap:0;cursor:inherit}
.jf .fbrpi.act .pl,.fbrpi.act .pl{background:#221d3d14!important}
.jf .on .ch>span{height:30px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;line-height:30px;padding:0 12px!important}
.jf .on.split{grid-template-columns:70px minmax(0,1fr) minmax(0,1.35fr);align-items:start}
.jf .on.split>.onx{grid-column:3;grid-row:1/span 4;position:sticky;top:8px;margin-top:0}
.jf .on.split>.ogx{grid-column:2}.jf .on.split>.ogx .og{grid-template-columns:1fr}
.jf .on.split .no{font-size:48px}
.jf .on.split .jrp{grid-template-columns:minmax(0,1fr)!important;max-width:min(100%,calc(100vh - 170px))}
@media(max-width:1100px){.jf .on.split{grid-template-columns:86px 1fr}.jf .on.split>.onx{grid-column:1/-1;grid-row:auto;position:static}.jf .on.split>.ogx{grid-column:1/-1}}
.jf .on .onx{grid-column:1/-1;overflow:hidden;max-height:0;opacity:0;transition:max-height .45s cubic-bezier(.2,.8,.2,1),opacity .35s;margin-top:4px}.jf .on .onx.open{max-height:2400px;opacity:1}
.onx .m,.fbrp .m{color:#6f6c78;font-size:12.5px;margin:10px 0 6px}
.og{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin:8px 0 4px}.og>div{border-radius:14px;padding:12px 14px;background:#f8f7fc;font-size:14px;line-height:1.6}.og>div>b,.og2>div>b{display:block;font-size:12.5px;color:#4b3bd6;margin-bottom:4px}
.og ol{margin:0;padding-left:20px}.og li{margin:4px 0}.og li span{font-weight:700}.og li small{display:block;color:#6f6c78;font-size:12.5px;line-height:1.55}
.og2{display:grid;gap:10px;align-content:start;background:transparent!important;padding:0!important}.og2>div{border-radius:14px;padding:12px 14px;background:#f8f7fc}
.og .fx{margin:4px 0;font-size:13.5px}.og .fx i{font-style:normal;font-size:11px;font-weight:800;background:#ede9fb;color:#4b3bd6;border-radius:999px;padding:1px 7px;margin-right:5px}.og .fx span{color:#6f6c78;font-size:12.5px}.og .fx em{font-style:normal;color:#1f8a55;font-weight:700}
.og .mt{margin:6px 0;font-size:13.5px;font-weight:700}.og .mt .tm{font-family:"JetBrains Mono",monospace;font-size:11.5px;color:#6f6c78;font-weight:600}.og .mt div{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.og .mt .u{font-size:12px;font-weight:700;background:#fff;border:1px solid #e6e3f0;border-radius:999px;padding:1px 8px}.og .mt em{font-size:12px;color:#6f6c78;font-style:normal}
.fbrp .og{margin:0 0 10px}
.fbrp .rh{position:relative}
.onx .rh{position:relative}
.fbrp .fbstop{all:unset;box-sizing:border-box;position:absolute;left:50%;bottom:150px;transform:translate(-50%,6px);opacity:0;z-index:5;display:flex;align-items:center;gap:8px;height:36px;padding:1.5px 14px 0;border-radius:999px;background:rgba(255,255,255,.78);-webkit-backdrop-filter:blur(12px) saturate(1.4);backdrop-filter:blur(12px) saturate(1.4);box-shadow:0 0 0 2px #e5484d,0 10px 28px -10px rgba(229,72,77,.6);font-size:13.5px;line-height:36px;color:#221d3d;cursor:pointer;white-space:nowrap;transition:opacity .25s,transform .25s;max-width:92%}
.fbrp .fbstop.on{opacity:1;transform:translate(-50%,0);animation:fbstopP 1.4s ease-in-out 2}
.fbrp .fbstop b{color:#e5484d;font-variant-numeric:tabular-nums}
.fbrp .fbstop span{overflow:hidden;text-overflow:ellipsis}
.fbrp .fbstop em{font-style:normal;font-size:12px;color:#6f6c78;padding-left:8px;border-left:1px solid #221d3d22}
@keyframes fbstopP{50%{box-shadow:0 0 0 5px #e5484d55,0 10px 28px -10px rgba(229,72,77,.6)}}
@media(max-width:760px){.og{grid-template-columns:1fr}}
.fbtip{position:relative;cursor:help;text-decoration:underline dotted 2px;text-underline-offset:5px}
.fbtip::after{content:attr(data-tip);position:absolute;left:0;top:calc(100% + 10px);z-index:50;width:max-content;max-width:min(460px,80vw);white-space:normal;font-size:14px;line-height:1.6;font-weight:600;letter-spacing:0;text-align:left;padding:10px 14px;border-radius:14px;background:#221d3df2;color:#fff;box-shadow:0 18px 40px -16px #000;opacity:0;transform:translateY(-4px);pointer-events:none;transition:opacity .2s,transform .2s}
.fbtip:hover::after,.fbtip:focus::after{opacity:1;transform:none}
.fbppt .fbtip::after{font-size:calc(1.5*var(--u));max-width:calc(50*var(--u));background:#fffffff2;color:#16151a}
.fb3d{display:inline-flex;align-items:center;gap:4px;border:1px solid #d6d0ee;border-radius:999px;padding:4px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;background:#fff;color:#4b3bd6}
.fbppt .fb3d.big{font-size:calc(1.5*var(--u));padding:calc(.6*var(--u)) calc(1.6*var(--u));background:#ffffff1f;color:#fff;border-color:#ffffff40}
.fbppt .glass .pt1{font-weight:900;font-size:1.08em}.fbppt .glass .pcap{opacity:.75;font-size:.9em;margin-bottom:.3em}
.jf .on .pt .f .pat{font-weight:800;color:#1f6b45;margin-bottom:4px}
.fbppt .bar .fbx{width:34px;height:34px;padding:0!important;display:grid;place-items:center;font-size:15px!important;line-height:1}
.fbppt .curt{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none;display:none;transition:opacity .7s}.fbppt .curt.on{display:block}.fbppt .curt.fade{opacity:0}
.fbppt .jbh{background:#55506a;transition:background .2s}.fbppt .jbh.on{animation:nmS .55s cubic-bezier(.2,1.6,.4,1)}.fbppt .jbh.on.un{animation:nmS .42s reverse forwards}
.fbppt .sl,.jf .stc,.jf .fbtrend{word-break:keep-all;overflow-wrap:anywhere}.fbppt .sl h1,.fbppt .sl h2,.fbppt .hlp,.fbppt .stkl li,.fbppt .glass li,.jf .stc .hl{text-wrap:balance}
.fbppt .nmh.on.still{animation:none;transform:rotate(-5deg)}
.fbppt .nmw{display:inline-flex;align-items:center;gap:.25em;vertical-align:middle;transform-origin:50% 60%}
.fbppt .nmw .jbh{margin-right:0;vertical-align:0}
.fbppt h2 .nmw{font-size:1.5em;gap:.3em}
.fbppt .nmw .job{font-size:calc(2.3*var(--u));padding:calc(.35*var(--u)) calc(1*var(--u));border-radius:calc(.8*var(--u))}
.fbppt .nmw.on{animation:nmS .55s cubic-bezier(.2,1.6,.4,1) forwards}.fbppt .nmw.on.still{animation:none;transform:rotate(-5deg)}.fbppt .nmw.un{animation:nmS .42s cubic-bezier(.6,0,.8,.4) reverse forwards}
.fbppt .nmw .nmh.on,.fbppt .nmw .nmh.on.still,.fbppt .nmw .nmh.un,.fbppt .nmw .jbh.on,.fbppt .nmw .jbh.on.un{animation:none;transform:none;opacity:1}
.fbppt .nmh.un{animation:nmS .42s cubic-bezier(.6,0,.8,.4) reverse forwards}
.fbppt .sl .bigst.unslam{animation:stS .38s cubic-bezier(.6,0,.8,.4) reverse forwards}
.fbppt .spot{position:absolute;inset:0;z-index:5;pointer-events:none;background:radial-gradient(ellipse 38% 60% at 50% 45%,#fff3 0,transparent 70%);opacity:0;transition:opacity 1s}.fbppt .spot.on{opacity:1}
.fbppt .cf{position:absolute;top:-4%;z-index:7;width:12px;height:18px;border-radius:2px;pointer-events:none;animation:cfF var(--d) cubic-bezier(.3,.6,.6,1) forwards}
@keyframes cfF{0%{transform:translate(0,0) rotate(0)}100%{transform:translate(var(--x),110vh) rotate(var(--r))}}
.fbppt .nmh{display:inline-block;cursor:pointer;padding:0 .5em;border-radius:.3em;border:.08em dashed #ffffff80;background:#ffffff14;letter-spacing:.2em;animation:nmP 1.4s ease-in-out infinite;position:relative}
.fbppt .nmh small{font-size:.32em;letter-spacing:0;opacity:.7;vertical-align:middle;margin-left:.6em}
@keyframes nmP{50%{box-shadow:0 0 0 .15em #ffd23f55,0 0 30px #ffd23f55}}
.fbppt .nmh.on{animation:nmS .55s cubic-bezier(.2,1.6,.4,1) forwards;cursor:default;letter-spacing:.04em;color:#ff4258;background:#fff0;border:.1em solid #ff4258;padding:0 .35em;text-shadow:0 0 1px #ff4258;box-shadow:inset 0 0 0 .05em #ff425866}
@keyframes nmS{0%{transform:scale(3.2) rotate(-16deg);opacity:0}55%{transform:scale(.9) rotate(-5deg);opacity:1}78%{transform:scale(1.05) rotate(-5deg)}100%{transform:scale(1) rotate(-5deg);opacity:1}}
.fbppt .sl .bigst.hide{opacity:0;transform:scale(2.6) rotate(-30deg)}
.fbppt .sl .bigst.slam{animation:stS .5s cubic-bezier(.2,1.5,.4,1) forwards}
@keyframes stS{0%{opacity:0;transform:scale(2.6) rotate(-30deg)}60%{opacity:1;transform:scale(.92) rotate(-8deg)}100%{opacity:1;transform:scale(1) rotate(-10deg)}}
.fbppt.shk>.stage{animation:shk .35s}
@keyframes shk{20%{transform:translate(-6px,4px)}40%{transform:translate(5px,-3px)}60%{transform:translate(-3px,2px)}80%{transform:translate(2px,-1px)}}
.fbppt .bar .vol{display:flex;align-items:center;gap:6px;color:#fff;font-weight:800;flex:none}
.fbppt .bar .vol button{width:30px;height:30px;padding:0!important;display:grid;place-items:center;font-size:14px!important}
.fbppt .bar .vol input{width:90px;accent-color:#ffd23f}
.fbppt .bar button{flex:none;white-space:nowrap;border:1px solid #ffffff40;background:#ffffff14;color:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-weight:800;cursor:pointer}
.fbppt .dots{flex:1;display:flex;gap:4px;justify-content:center}.fbppt .dots{align-items:center}.fbppt .dots i{cursor:pointer;position:relative;width:7px;height:7px;border-radius:50%;background:#ffffff40;transition:all .3s}.fbppt .dots i::after{content:"";position:absolute;inset:-7px -3px}.fbppt .dots i:hover{background:#ffffffaa}.fbppt .dots i.on{background:#fff;width:20px;border-radius:4px}
.fbppt .ld{font-size:20px;font-weight:800;opacity:.85}
`;
    document.head.appendChild(st);
  }

  /* ---------- 릴 트라이 불러와서 한 판씩 요약 ---------- */
  function rilOf(S) {
    const R = S.opt.ril && S.opt.ril.list && S.opt.ril.list.length ? S.opt.ril : null;
    return R || { zone: '', n: 1, of: 1, list: [{ id: S.code, m: null, n: 1, start: S.R ? S.R.startTime + (S.fight.startTime || 0) : Date.now(), kill: !!S.fight.kill, pct: S.fight.fightPercentage }], one: 1 };
  }
  // 한 판 요약: 저장된 것 → 지금 계산 중인 것(공격대 카드 미리 계산 등) 같이 기다림 → 새로 계산
  //   예전엔 파티 피드백 열기와 미리 계산이 같은 트라이를 따로 두 번 계산했음 · 기록 다듬기(JamUnk.fix)는 getSum 안에서 이미 함
  const PEND = new Map(), SUMP = new Map(), cachedD = id => { const d = MEM[id]; return d && d.v === DV ? d : null; };
  function digOf(x, sumP, dg) {
    const c = cachedD(x.id); if (c) return Promise.resolve(c);
    if (PEND.has(x.id)) return PEND.get(x.id);
    const p = (async () => {
      const sum = await (sumP || SUMP.get(x.id) || window.JamLive.getSum(x.id, x.m)); if (!sum) throw new Error('no sum');
      const d = await (dg || window.JamFight.digest)({ code: sum.id, gql: window.JamActFight.build(sum), cfg: { name: '' }, replay: sum });
      if (d) lsPut(x.id, d); return d;
    })();
    const fin = () => { PEND.delete(x.id); SUMP.delete(x.id); }; PEND.set(x.id, p); p.then(fin, fin); return p;
  }
  // 아직 요약이 없는 트라이 기록을 몇 개씩 같이 받아 둠 (한 판씩 받고 → 계산하고 → 다음 판 받던 것: 13판이면 받는 시간만 13번 줄 섬)
  function prefetch(list, n) {
    const M = new Map(), Q = list.slice();
    list.forEach(x => { let a, b; const p = new Promise((r, j) => { a = r; b = j; }); p.catch(() => {}); M.set(x.id, { p, a, b, x }); SUMP.set(x.id, p); }); // SUMP: 미리 계산(wLoop)도 같은 받기를 씀
    const pump = () => { const x = Q.shift(); if (!x) return; const e = M.get(x.id); let q; try { q = Promise.resolve(window.JamLive.getSum(x.id, x.m)); } catch (err) { q = Promise.reject(err); } q.then(e.a, e.b).then(pump); };
    for (let k = 0; k < Math.min(n, Q.length); k++) pump();
    return id => (M.get(id) || {}).p || null;
  }
  const tick = () => new Promise(r => setTimeout(r, 0));
  function load(S, api) {
    if (S.fb && S.fb.p) return S.fb.p;
    const R = rilOf(S), F = S.fb = { R, D: [], k: 0, n: R.list.length, err: 0 };
    F.p = (async () => {
      // 전부 미리 계산돼 있으면 곧바로 끝나는데, 그게 화면 그리는 도중이면 '불러오는 중'에 멈춤 → 한 박자 쉬고 시작
      await tick(); await RDY;
      const ff = R.one && S.opt.src !== 'act', own = R.one && S.opt.replay;
      const sp = ff || own ? () => null : prefetch(R.list.filter(x => !cachedD(x.id) && !PEND.has(x.id)), 4);
      for (const x of R.list) {
        F.k++; const pr = S.el && S.el.querySelector('.fbprog'); if (pr) pr.textContent = `릴 트라이 분석 중 ${F.k} / ${F.n}…`;
        const pp = document.querySelector('.fbppt .ld'); if (pp) pp.textContent = `릴 트라이 분석 중 ${F.k} / ${F.n}…`;
        let d = cachedD(x.id);
        if (!d) {
          try {
            if (ff) d = await api.digest({ code: S.code, fid: S.fid, gql: S.opt.gql, cfg: S.opt.cfg, src: 'ff' });
            else if (own) { const sum = S.opt.replay; d = await api.digest({ code: sum.id, gql: window.JamActFight.build(sum), cfg: { name: '' }, replay: sum }); if (d) lsPut(x.id, d); }
            else d = await digOf(x, sp(x.id), api.digest);
          } catch (e) { F.err++; d = null; console.error('[fb] digest', x.id, e && e.message); }
          await tick(); // 한 판 계산마다 화면에 숨 돌릴 틈 (진행 글자 · 스크롤이 계산 내내 멈추지 않게)
        }
        if (d) F.D.push(Object.assign({}, d, { n: x.n, start: x.start }));
      }
      try { F.A = agg(F.D, R, api); } catch (e) { console.error('[fb] agg', e); F.A = { N: 0, D: [], R, err: e.message }; } F.done = 1;
      if (S.mode === 'fb' && S.el && S.el.isConnected) { S._anim = 1; api.render(S); }
      return F;
    })();
    return F.p;
  }
  // 릴 트라이 요약이 전부 저장돼 있으면: '불러오는 중'을 한 번 그렸다가 다시 통째로 그리지 않고 처음부터 결과를 그림
  let rdy = false; RDY.then(() => { rdy = true; });
  function quick(S, api) {
    if (S.fb || !rdy) return;
    const R = rilOf(S); if (!R.list.every(x => cachedD(x.id))) return;
    const F = S.fb = { R, D: R.list.map(x => Object.assign({}, cachedD(x.id), { n: x.n, start: x.start })), k: R.list.length, n: R.list.length, err: 0 };
    try { F.A = agg(F.D, R, api); } catch (e) { console.error('[fb] agg', e); F.A = { N: 0, D: [], R, err: e.message }; }
    F.done = 1; F.p = Promise.resolve(F);
  }

  /* ---------- 모으기 ---------- */
  const PART_PRAISE = { 'GCD 적용': '이동 중에도 글쿨을 안 놓침', '재사용 기술': '쿨 돌아오면 바로바로, 버리는 쿨이 없음', '기믹 처리': '장판을 읽는 눈이 좋음', '생존': '목숨 관리가 안정적', '기믹': '기믹을 실수 없이 처리함', '탱버 생존기': '탱버마다 생존기를 빠짐없이 챙김', '파티 지원': '피해가 몰릴 때 회복이 늦지 않음', '딜사이클': '스킬 순서가 깔끔함', '시너지 맞추기': '버스트 타이밍 감각이 좋음', '오버힐': '힐을 낭비 없이 딱 필요한 만큼', '도트 유지': '도트 관리가 꼼꼼함' };
  const STAMP = [['참 잘했어요', '🌸', '#ff8a5b', '#e8457c'], ['최고예요', '🏅', '#ffb347', '#e07b12'], ['훌륭해요', '🌟', '#7c6cff', '#4b3bd6'], ['멋져요', '✨', '#3bc9a6', '#1f8a6a'], ['든든해요', '🛡️', '#5f9bff', '#2f6fe4'], ['성장왕', '🚀', '#58d68d', '#1f9d55'], ['수호천사', '👼', '#ffc94d', '#f08a24'], ['기믹 장인', '🧘', '#6cc7ff', '#2a7fd6'], ['쉼 없는 손', '⌨️', '#9b8cff', '#5b45d6'], ['타이밍 장인', '⏱️', '#ffa3c7', '#d6457f'], ['딜 장인', '⚔️', '#ff8f6b', '#d1432a'], ['동선 장인', '🧭', '#5fd4c4', '#178a7c'], ['완성형', '🎯', '#8fd16a', '#3f8f22'], ['경감 장인', '🧱', '#7fb0ff', '#3b5fd6'], ['꿋꿋해요', '🫡', '#c3a6ff', '#7a4fd6']];
  /* 🏅 종합 메달 (금·은·동) + 🌿 감초상 (특별 부문)
   * 다섯 과목을 실제 숫자 기준 0~1(절대평가)로 바꿔 더함: 가동(생존×GCD) 40 · 기믹 30 · 팀 기여 20 · 성장 10
   * 손(GCD) · 팀 기여(경감·부활·시너지·탱버)는 역할마다 하는 일이 달라 같은 역할끼리만 비교 · 기믹 · 생존 · 성장은 모두 함께
   * 참여 3트 이상 · 릴 절반 이상만 · 한 사람 상 하나 · 감초상 = 메달 못 받은 사람 중, 점수엔 잘 안 드러나도 클리어의 버팀목이 된 사람
   *   벽 기믹 35 (이 릴에서 파티를 제일 많이 무너뜨린 기술 3개 — 남들이 쓰러질 때 안 쓰러진 판 수)
   *   끝까지 버팀 25 (전멸한 판에서 파티 마지막 2명 안에 남아 있던 판 수)
   *   위기 구조 20 (부활 · 전체 공격 파티 경감 — 쓰러진 사람을 일으키고 전멸을 막아 줌)
   *   진도 판 15 (제일 멀리 간 판 3개에서 먼저 쓰러지지 않은 판 수) · 기본기 5 (피해야 할 기믹 적게)
   *   4트 이상 참여 · 점수는 파티 안 순위로 · 근거 문장은 숫자로 */
  const MEDAL = { g: ['🥇', '금메달', '#f7c948', '#d99a06'], s: ['🥈', '은메달', '#cfd8e3', '#8593a3'], b: ['🥉', '동메달', '#eba26b', '#b8692e'], w: ['🌿', '감초상', '#5eead4', '#0f9f8a'] };
  function medalsOf(mem, N, D) {
    if (N < 3) return [];
    const E = mem.filter(m => m.tr >= Math.max(3, Math.ceil(N / 2)));
    if (E.length < 3) return [];
    const pr = (L, f) => { const v = L.map(f); return m => { const x = f(m), n = L.length; if (n < 2) return .5; let lo = 0, eq = 0; v.forEach(y => { if (y < x) lo++; else if (y === x) eq++; }); return (lo + (eq - 1) / 2) / (n - 1); }; };
    E.forEach(m => { const r = m.rows, k = Math.max(1, Math.floor(r.length / 3)); m.g3 = [Math.round(av(r.slice(0, k).map(x => x.score))), Math.round(av(r.slice(-k).map(x => x.score)))]; m.grow = m.g3[1] - m.g3[0];
      // 팀 기여는 그 역할이면 누구나 가진 기술만: 파티 경감(모두) · 부활(힐러만 — 적마·소환은 직업 차이라 뺌) · 탱버 생존기(탱커만). 시너지는 직업마다 달라서 뺌
      m.extPM = m.aliveMin ? m.ext / m.aliveMin : 0;
      m.teamV = (m.pmT ? m.pmN / m.pmT : 0) + (m.role === 'H' ? Math.min(1, m.rz / m.tr) * .5 : 0) + (m.role === 'T' && m.tb ? m.tbOk / m.tb : 0)
        + (m.role !== 'D' && m.tbAll ? .5 * m.extTb / m.tbAll : 0) + (m.role !== 'D' ? .3 * Math.min(1, m.extPM / .8) : 0); });
    const byRole = f => { const P = {}; ['T', 'H', 'D'].forEach(r => { const L = E.filter(m => m.role === r); if (L.length) P[r] = pr(L, f); }); return m => P[m.role] ? P[m.role](m) : .5; };
    // 같은 역할이 2명뿐이면 순위가 0 아니면 1로 갈려서, 역할 평균과의 차이로 부드럽게 (팀 기여만 · GCD는 파티 전체 순위)
    const soft = (f, sc) => { const mu = {}; ['T', 'H', 'D'].forEach(r => { const L = E.filter(m => m.role === r).map(f); if (L.length) mu[r] = av(L); }); return m => Math.max(0, Math.min(1, .5 + (f(m) - (mu[m.role] != null ? mu[m.role] : f(m))) / (2 * sc(mu[m.role] || 0)))); };
    const PA = { mist: av(E.map(m => m.mist || 0)), own: av(E.map(m => m.ownD || 0)), up: {}, upAll: (L => L.length ? av(L) : null)(E.filter(m => m.up != null).map(m => m.up)) }; ['T', 'H', 'D'].forEach(r => { const L = E.filter(m => m.role === r && m.up != null); if (L.length >= 2) PA.up[r] = av(L.map(m => m.up)); });
    const pG = pr(E, m => -((m.mpm || 0) + (m.spl ? m.spl / m.aliveMin : 0))), pL = pr(E, m => -m.ownD / m.tr), pW = pr(E, m => m.grow), pH = pr(E, m => m.up == null ? 0 : m.up), pT = soft(m => m.teamV, mu => Math.max(.15, mu / 2));
    // 절대평가 (파티 순위 아님): 실제 숫자를 0~1로 · 팀 기여는 그 직업이 그 레벨에서 쓸 수 있던 팀 경감기 기준, 쓸 기술이 없으면 빼고 나머지로 나눔
    const cl = v => Math.max(0, Math.min(1, v)), WT = { act: .4, gim: .3, team: .2, grow: .1 };
    const GAV = E.length ? E.reduce((a, m) => a + (m.grow || 0), 0) / E.length : 0; // 성장: 파티 평균 변화량보다 얼마나 더 올랐나(덜 떨어졌나)
    E.forEach(m => { const x = (m.mpm || 0) + (m.spl ? m.spl / m.aliveMin : 0), late = m.g3 ? m.g3[1] : 0;
      m.alive = m.durMin ? cl(m.aliveMin / m.durMin) : 1; m.act = m.alive * (m.up != null ? m.up : .75);
      m.dim = { act: m.act, gim: m.avoid != null ? m.avoid : cl(1 - x),
        team: m.tmC ? cl(.7 * m.tmU / m.tmC + .3 * (m.role === 'H' ? Math.min(1, m.rz / Math.max(1, m.tr * .5)) : m.role === 'T' && m.tb ? m.tbOk / m.tb : m.tmU / m.tmC)) : null,
        grow: cl(.6 + ((m.grow || 0) - GAV) / 20) };
      let a = 0, w = 0; for (const k in WT) if (m.dim[k] != null) { a += WT[k] * m.dim[k]; w += WT[k]; } m.comp = w ? a / w : 0; });
    const TX = {
      gim: m => m.avoid != null ? { ic: '🕺', p: `기믹 ${Math.round(m.avoid * 100)}% 피함`, t: `${m.tr}판 동안 맞을 수 있던 기믹 ${m.mexp}번 중 ${m.mexp - Math.min(m.mist, m.mexp)}번을 피함 (${Math.round(m.avoid * 100)}%)` } : ({ ic: '🕺', p: m.mist === 0 ? '기믹 피격 0번' : `기믹 피격 ${m.mist}번`, t: m.mist === 0 ? `${m.tr}판 동안 피해야 할 기믹을 단 한 번도 안 맞음` : `${m.tr}판 동안 피해야 할 기믹 ${m.mist}번 — 파티 평균 ${PA.mist.toFixed(1)}번보다 ${Math.max(0, PA.mist - m.mist).toFixed(1)}번 적게 맞음` }),
      act: m => ({ ic: '⚙️', p: `가동 ${Math.round(m.act * 100)}%`, t: `살아 있던 시간 ${Math.round(m.alive * 100)}% × GCD ${m.up != null ? (m.up * 100).toFixed(1) + '%' : '—'} — 전투 시간 중 ${Math.round(m.act * 100)}% 동안 쉬지 않고 일함` }),
      live: m => ({ ic: '🪶', p: `${m.tr - m.ownD}/${m.tr}트 끝까지 버팀`, t: m.ownD === 0 ? `${m.tr}트 내내 한 번도 먼저 쓰러지지 않음 (파티 평균은 ${PA.own.toFixed(1)}번)` : `${m.tr}트 중 ${m.tr - m.ownD}트는 끝까지 버팀 — 먼저 쓰러진 건 ${m.ownD}번 (파티 평균 ${PA.own.toFixed(1)}번)` }),
      hand: m => { if (m.up == null) return { ic: '⌨️', p: 'GCD 꾸준', t: 'GCD를 꾸준히 굴림' }; const mu = PA.upAll, d = mu != null ? (m.up - mu) * 100 : 0;
        return { ic: '⌨️', p: `GCD ${(m.up * 100).toFixed(1)}%${mu != null && d >= .1 ? ` (+${d.toFixed(1)}%p)` : ''}`, t: `GCD 적용 ${(m.up * 100).toFixed(1)}% — ${mu != null && Math.abs(d) >= .1 ? `파티 평균 ${(mu * 100).toFixed(1)}%보다 ${d >= 0 ? '+' : ''}${d.toFixed(1)}%p` : '기믹 사이에도 손이 안 쉼'}` }; },
      team: m => { const L = [m.tmC ? `쓸 수 있던 팀 경감 ${m.tmC}번 중 ${m.tmU}번 사용${m.tmSk[0] ? `(「${m.tmSk[0]}」${m.tmSk[1] ? `·「${m.tmSk[1]}」` : ''})` : ''}` : '', m.pmT && m.pmN ? `전체 공격 ${m.pmT}번 중 ${m.pmN}번 파티 경감${m.pmSk && m.pmSk[0] ? `(「${m.pmSk[0]}」${m.pmSk[1] ? `·「${m.pmSk[1]}」` : ''})` : ''}` : '', m.role === 'H' && m.rz ? `쓰러진 사람 ${m.rz}번 일으킴` : '', m.role === 'T' && m.tb ? `탱버 ${m.tb}번 중 ${m.tbOk}번 생존기 켜고 받음` : '', m.role !== 'D' && m.tbAll && m.extTb ? `탱버 ${m.tbAll}번 중 ${m.extTb}번 미리 외생기${m.extSk[0] ? `(「${m.extSk[0]}」)` : ''}` : '', m.role !== 'D' && m.ext ? `외생기 ${m.ext}번 · 1분당 ${m.extPM.toFixed(1)}번` : ''].filter(Boolean).slice(0, 2); return { ic: '🧱', p: [m.pmT && m.pmN ? `경감 ${m.pmN}/${m.pmT}` : '', m.role === 'H' && m.rz ? `부활 ${m.rz}` : '', m.role === 'T' && m.tb ? `탱버 ${m.tbOk}/${m.tb}` : '', m.role !== 'D' && m.ext ? `외생기 ${m.ext}` : ''].filter(Boolean).slice(0, 2).join(' · ') || '파티 받쳐 줌', t: L.length ? L.join(' · ') : '파티를 뒤에서 받쳐 줌' }; },
      grow: m => { const g = m.grow || 0, b = m.bestR || {}; const w = g >= 3 ? '향상' : g > -3 ? '꾸준히 유지' : '소폭 하락'; return { ic: '🚀', p: `실력 ${w}`, t: g >= 3 ? `트라이를 거듭할수록 눈에 띄게 좋아짐${b.n ? ` · ${b.n}트가 인생 트라이` : ''}` : g > -3 ? `긴 릴 내내 흔들림 없이 같은 실력을 유지${b.n ? ` · ${b.n}트가 가장 빛났음` : ''}` : `후반에 살짝 지쳤지만 끝까지 함께 버팀${b.n ? ` · ${b.n}트가 가장 빛났음` : ''}`, ns: g >= 3 ? '릴 뒤로 갈수록 눈에 띄게 좋아짐' : '긴 릴 내내 꾸준함' }; } };
    const why = m => { const L = Object.entries(m.dim).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]).filter(x => x[1] >= .5).slice(0, 3).map(x => TX[x[0]](m));
      // 구체적인 장면 한 줄 더 (기술 이름 · 횟수)
      const c = (m.C || []).find(c => c.cat === 12 || c.cat === 14 || c.cat === 13); if (c) { const t = c.t.replace(/<[^>]+>/g, ''), q = (t.match(/「[^」]+」/) || [''])[0]; L.push({ ic: c.ic, t, ns: c.ns ? c.ns.replace(/<[^>]+>/g, '') : null, p: q ? (c.cat === 12 ? `${q} 무피격` : c.cat === 14 ? `${q} 안 쓰러짐` : null) : null }); }
      // 최소 3줄: 모자라면 나머지 과목 중 높은 것부터 채움 (빈 「파티 받쳐 줌」은 빼고)
      if (L.length < 3) Object.entries(m.dim).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]).forEach(([k]) => { if (L.length >= 3 || L.some(w => w.ic === TX[k](m).ic)) return; const w = TX[k](m); if (w && w.p !== '파티 받쳐 줌') L.push(w); });
      return L; };
    // 과목별 순위: 기믹·생존·GCD·성장은 파티 전체, 팀 기여만 같은 역할 안에서
    ['act', 'gim', 'grow', 'team'].forEach(k => { const role = k === 'team'; E.forEach(m => { const L = E.filter(x => !role || x.role === m.role); m.rk = m.rk || {}; m.rk[k] = [1 + L.filter(x => x.dim[k] > m.dim[k] + 1e-9).length, L.length, role]; }); });
    const S = E.slice().sort((a, b) => b.comp - a.comp || b.avg - a.avg); S.forEach((m, i) => { m.crk = i + 1; }); E.N = E.length;
    const out = ['g', 's', 'b'].map((k, i) => S[i] && { k, m: S[i], why: why(S[i]).length ? why(S[i]) : [TX.live(S[i])] }).filter(Boolean);
    const got = new Set(out.map(o => o.m.name));
    const w = gamcho(E, got, D || []); if (w) out.push(w);
    return out;
  }

  // 🌿 감초상: 점수엔 잘 안 드러나는 버팀목 (벽 기믹 · 끝까지 버팀 · 위기 구조 · 진도 판 · 기본기)
  function gamcho(E, got, D) {
    const C = E.filter(m => !got.has(m.name) && m.tr >= 4); if (!C.length || !D.length) return null;
    const ok = sk => sk && !/^(이름 없는 기술|unknown|공격|attack)/i.test(sk);
    // 벽 기믹: 전멸을 시작한 기술 ×3 + 쓰러뜨린 횟수 → 상위 3개
    const W = new Map(); D.forEach(d => { (d.deaths || []).forEach(x => { if (!ok(x.sk)) return; const g = W.get(x.sk) || W.set(x.sk, { n: x.sk, v: 0, tot: 0 }).get(x.sk); g.v++; g.tot++; }); if (d.wipe && ok(d.wipe.sk) && W.has(d.wipe.sk)) W.get(d.wipe.sk).v += 3; });
    const WALL = [...W.values()].filter(g => g.tot >= 3).sort((a, b) => b.v - a.v).slice(0, 3), WN = new Set(WALL.map(g => g.n));
    const best = D.map((d, i) => ({ i, k: d.kill ? -1 : (d.pct != null ? d.pct : 100) })).sort((a, b) => a.k - b.k).slice(0, 3).map(x => x.i);
    C.forEach(m => { const G = { wall: 0, wallSk: {}, last: 0, wipes: 0, bestOk: 0, bestN: 0 };
      m.rows.forEach(x => { const d = D[x.i]; if (!d) return; const ds = (d.deaths || []).slice().sort((a, b) => a.t - b.t), mine = ds.find(q => q.name === m.name);
        // 벽 기믹: 그 판에서 벽 기술에 다른 사람이 쓰러졌는데 나는 안 쓰러짐
        const wk = ds.filter(q => WN.has(q.sk) && q.name !== m.name).map(q => q.sk); if (wk.length && !ds.some(q => q.name === m.name && WN.has(q.sk))) { G.wall++; wk.forEach(k => { G.wallSk[k] = (G.wallSk[k] || 0) + 1; }); }
        // 끝까지 버팀: 전멸한 판에서 안 쓰러졌거나 마지막 2명 안
        if (!d.kill && ds.length) { G.wipes++; const order = [...new Set(ds.map(q => q.name))]; if (!mine || order.indexOf(m.name) >= Math.max(0, (d.size || 8) - 2)) G.last++; }
        if (best.includes(x.i)) { G.bestN++; if (!mine || (d.wipe && mine.t >= d.wipe.t)) G.bestOk++; } });
      G.save = (m.rz || 0) + (m.pmN || 0) * .25; m.G = G; });
    const A = E.filter(m => m.G); if (!A.length) return null;
    const pr = f => { const v = A.map(f); return m => { const x = f(m); if (v.length < 2) return .5; let lo = 0, eq = 0; v.forEach(y => { if (y < x) lo++; else if (y === x) eq++; }); return (lo + (eq - 1) / 2) / (v.length - 1); }; };
    // 포지션: 산개·쉐어 자리 실수가 적고(1분당) · 같은 역할 평균보다 덜 돌아다님(효율적인 동선)
    const MVR = {}; ['T', 'H', 'D'].forEach(r => { const L = A.filter(m => m.role === r && m.mv != null).map(m => m.mv); if (L.length) MVR[r] = L.reduce((a, b) => a + b, 0) / L.length; });
    const splR = m => (m.spl || 0) / Math.max(1, m.aliveMin || 1), mvR = m => m.mv != null && MVR[m.role] ? m.mv / MVR[m.role] - 1 : 0, PSA = A.reduce((a, m) => a + (m.spl || 0), 0) / A.length;
    const fP = pr(m => -3 * splR(m) - .5 * mvR(m));
    const fW = pr(m => m.G.wall / m.tr), fL = pr(m => m.G.wipes ? m.G.last / m.G.wipes : 0), fS = pr(m => m.G.save / m.tr), fB = pr(m => m.G.bestN ? m.G.bestOk / m.G.bestN : 0), fM = pr(m => -(m.mpm || 0));
    A.forEach(m => { m.gk = { wall: fW(m), last: fL(m), save: fS(m), pos: fP(m), best: fB(m), base: fM(m) }; m.gs = .3 * m.gk.wall + .2 * m.gk.last + .2 * m.gk.save + .15 * m.gk.pos + .1 * m.gk.best + .05 * m.gk.base; });
    const w = A.slice().sort((a, b) => b.gs - a.gs)[0]; if (!w || w.gs < .45) return null;
    const G = w.G, top = Object.entries(G.wallSk).sort((a, b) => b[1] - a[1])[0], wg = top && WALL.find(g => g.n === top[0]);
    const TX = {
      wall: () => G.wall && wg ? { ic: '🧱', p: `「${wg.n}」 혼자 버팀 ${G.wall}판`, t: `「${wg.n}」 — 이 릴에서 파티를 ${wg.tot}번 쓰러뜨린 벽 기믹인데, 남들이 쓰러진 ${G.wall}판에서 혼자 안 쓰러짐` } : null,
      last: () => G.last ? { ic: '🫡', p: `마지막까지 생존 ${G.last}판`, t: `전멸한 ${G.wipes}판 중 ${G.last}판은 마지막까지 남아 보스를 붙잡음` } : null,
      save: () => (w.rz || w.pmN) ? { ic: '🚑', p: [w.rz ? `부활 ${w.rz}` : '', w.pmN ? `경감 ${w.pmN}/${w.pmT}` : ''].filter(Boolean).join(' · '), t: [w.rz ? `쓰러진 사람을 ${w.rz}번 일으켜 세움` : '', w.pmN ? `전체 공격 ${w.pmT}번 중 ${w.pmN}번 파티 경감` : ''].filter(Boolean).join(' · ') } : null,
      pos: () => { const sp = w.spl || 0, d = mvR(w); return { ic: '🧭', p: `자리 실수 ${sp}번${w.mv != null && d < -.03 ? ` · 동선 ${Math.round(-d * 100)}% 짧음` : ''}`, t: `산개·쉐어 자리 실수 ${sp}번 (파티 평균 ${PSA.toFixed(1)}번)${w.mv != null && MVR[w.role] ? ` · 1분당 ${Math.round(w.mv)}m 움직여 같은 역할 평균보다 ${d <= 0 ? Math.round(-d * 100) + '% 짧은 동선' : Math.round(d * 100) + '% 더 움직임'}` : ''}` }; },
      best: () => G.bestOk ? { ic: '🏔️', p: `진도 판 ${G.bestOk}/${G.bestN} 생존`, t: `제일 멀리 간 판 ${G.bestN}개 중 ${G.bestOk}개에서 먼저 쓰러지지 않음 — 진도를 끌어올린 판에 늘 있었음` } : null,
      base: () => ({ ic: '🕺', p: `기믹 피격 ${w.mist}번`, t: w.mist === 0 ? '피해야 할 기믹을 한 번도 안 맞음' : `피해야 할 기믹 ${w.mist}번 — 기본기가 탄탄함` }) };
    const why = Object.entries(w.gk).sort((a, b) => b[1] - a[1]).map(x => TX[x[0]]()).filter(Boolean).slice(0, 3);
    return { k: 'w', m: w, why: why.length ? why : [TX.base()] };
  }
  function agg(D, R, api) {
    AL = {}; D.forEach(d => Object.entries((d && d.al) || {}).forEach(([k, v]) => { if (!AL[k]) AL[k] = v; }));
    D = D.slice().sort((a, b) => (a.n || 0) - (b.n || 0));
    const N = D.length, out = { N, D, R };
    if (!N) return out;
    out.kills = D.filter(d => d.kill).length;
    out.best = out.kills ? 0 : Math.min(...D.map(d => d.pct != null ? d.pct : 100));
    out.deathsPer = av(D.map(d => d.deaths.length));
    // ---- 멤버 ----
    const M = new Map();
    D.forEach((d, i) => d.players.forEach(p => { const q = M.get(p.name) || M.set(p.name, { name: p.name, job: p.job, jc: p.jc, role: p.role, rows: [] }).get(p.name); q.rows.push(Object.assign({ i, n: d.n }, p)); q.job = p.job; q.jc = p.jc; q.role = p.role; }));
    const mem = [...M.values()].filter(m => m.rows.length >= Math.max(1, Math.ceil(N / 2)));
    mem.forEach(m => { const r = m.rows; m.tr = r.length; m.avg = av(r.map(x => x.score)); m.first = r[0].score; m.last = r[r.length - 1].score; m.bestR = r.slice().sort((a, b) => b.score - a.score)[0];
      m.dead = r.reduce((a, x) => a + x.deaths, 0); m.alive = r.filter(x => !x.deaths).length; m.mpt = av(r.map(x => x.mist)); m.up = av(r.filter(x => x.up != null).map(x => x.up));
      m.rz = r.reduce((a, x) => a + (x.rz || 0), 0);
      m.tmU = r.reduce((a, x) => a + (x.tmU || 0), 0); m.tmC = r.reduce((a, x) => a + (x.tmC || 0), 0); { const sk = {}; r.forEach(x => (x.tmSk || []).forEach(k => { sk[k] = (sk[k] || 0) + 1; })); m.tmSk = Object.entries(sk).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2); }
      m.ext = r.reduce((a, x) => a + (x.ext || 0), 0); m.tbAll = r.reduce((a, x) => a + (x.tbAll || 0), 0); m.extTb = r.reduce((a, x) => a + (x.extTb || 0), 0);
      { const sk = {}; r.forEach(x => (x.extSk || []).forEach(k => { sk[k] = (sk[k] || 0) + 1; })); m.extSk = Object.entries(sk).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2); }
      m.syn = r.reduce((a, x) => a + (x.syn || 0), 0); m.synOk = r.reduce((a, x) => a + (x.synOk || 0), 0); m.synLead = r.reduce((a, x) => a + (x.synLead || 0), 0); // 창을 연 사람은 「맞춤」이 아니라 「열어 줌」
      m.synF = m.syn - m.synLead; m.synFOk = m.synOk - m.synLead; m.tb = r.reduce((a, x) => a + (x.tb || 0), 0); m.tbOk = r.reduce((a, x) => a + (x.tbOk || 0), 0);
      const mv = r.map(x => x.mv).filter(v => v != null); m.mv = mv.length ? av(mv) : null; const dp = r.map(x => x.dps).filter(v => v != null); m.dps = dp.length ? av(dp) : null;
      const pa = {}; r.forEach(x => (x.parts || []).forEach(p => (pa[p.k] = pa[p.k] || []).push(p.v))); m.parts = Object.entries(pa).map(([k, v]) => ({ k, v: Math.round(av(v)) })).sort((a, b) => b.v - a.v); });
    const rank = (f, asc) => { const L = mem.filter(m => f(m) != null).slice().sort((a, b) => asc ? f(a) - f(b) : f(b) - f(a)); return m => L.indexOf(m) + 1; };
    const rAvg = rank(m => m.avg), rMist = rank(m => m.mpt, 1), rUp = rank(m => m.up), rMv = rank(m => m.mv, 1);
    const pMist = av(mem.map(m => m.mpt));
    // 기믹별로 누가 맞았나 (그날 트라이 전체 · 탱버 제외) → 「이 기믹은 한 번도 안 맞음」 칭찬
    const MG = new Map(), TBN = new Set(); D.forEach(d => (d.big || []).forEach(b => { if (!b.raid) TBN.add(b.n); }));
    D.forEach(d => (d.pain || []).forEach(p => { if (!p.who || TBN.has(p.n) || /^(이름 없는 기술|unknown)/i.test(p.n || '')) return;
      const g = MG.get(p.n) || MG.set(p.n, { n: p.n, tot: 0, tr: 0, who: {} }).get(p.n); g.tr++; for (const k in p.who) { g.tot += p.who[k]; g.who[k] = 1; } }));
    MG.forEach((g, k) => { if (Object.keys(g.who).length < 2) MG.delete(k); });
    // 전체 공격마다 파티 경감을 깐 사람 · 기술별로 누가 쓰러졌나 → 「경감 잘 넣음」 · 「이 기술엔 안 쓰러짐」 칭찬
    const RW = D.map(d => (d.big || []).filter(b => b.raid));
    const DK = new Map(); D.forEach(d => (d.deaths || []).forEach(x => { if (!x.sk || /^(이름 없는 기술|unknown|공격|attack)/i.test(x.sk)) return; const g = DK.get(x.sk) || DK.set(x.sk, { n: x.sk, tot: 0, who: {} }).get(x.sk); g.tot++; g.who[x.name] = 1; }));
    const RWN = new Set(); D.forEach(d => (d.big || []).forEach(b => RWN.add(b.n)));
    const AVN = new Set(); D.forEach(d => (d.pain || []).forEach(p => { if (p.n && !RWN.has(p.n) && !/^(이름 없는 기술|unknown)/i.test(p.n)) AVN.add(p.n); }));
    mem.forEach(m => {
      const C = [];
      { let tot = 0, mine = 0; const sk = {}, gid = {}; m.rows.forEach(r => (RW[r.i] || []).forEach(b => { tot++; const my = (b.by || []).filter(x => x[0] === m.name); if (my.length) { mine++; my.forEach(x => { sk[x[1]] = (sk[x[1]] || 0) + 1; if (x[2] && !gid[x[1]]) gid[x[1]] = x[2]; }); } }));
        m.skG = gid;
        m.pmN = mine; m.pmT = tot; m.pmSk = Object.entries(sk).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
      const add = (w, ic, t, cat, ns) => C.push({ w, ic, t, cat, ns }); // ns: 점수 숫자를 뺀 글 (점수를 못 보는 공대원 화면용)
      if (m.alive === m.tr) add(10, '🪶', `${m.tr}트 내내 한 번도 안 쓰러짐 — 파티가 기댈 수 있는 기둥`, 1);
      else if (m.alive / m.tr >= .6) add(6 + m.alive / m.tr * 2, '🪶', `${m.tr}트 중 ${m.alive}트를 끝까지 버팀`, 1);
      // 부활: 쓰러진 사람 일으켜 세운 횟수 — 이건 진짜 고생한 거라 크게
      if (m.rz >= 1) { const pt = r1(m.rz / m.tr); add(m.rz >= 8 ? 13 : m.rz >= 4 ? 11 : 8, '🪽', m.rz >= 8 ? `부활 ${m.rz}번 — 공대의 수호천사 👼 쓰러진 사람 전부 주워 담음` : m.rz >= 4 ? `부활 ${m.rz}번 — 손이 몇 개야 🙌 누운 사람 하나도 안 버림` : `부활 ${m.rz}번 — 위기 때마다 바로 일으켜 세움 🙏`, 11); }
      // 자기에게 찍힌 장판을 파티 쪽에 떨어뜨린(스플뎀) 판이 있으면 '기믹 잘 피함' 칭찬은 안 줌
      m.spl = 0; D.forEach(d => (d.spl || []).forEach(q => { if ((q.c || []).includes(m.name)) m.spl++; }));
      // 공정한 생존·기믹: 전멸이 시작된 뒤(파티 절반이 쓰러진 뒤) 쓰러진 건 내 탓으로 안 침 · 실수는 살아 있던 시간으로 나눔
      m.ownD = 0; m.aliveMin = 0; m.durMin = 0; m.mist = 0; m.mexp = 0; m.rows.forEach(x => { const d = D[x.i]; if (!d) return; const my = (d.deaths || []).filter(q => q.name === m.name).sort((a, b) => a.t - b.t);
        { const dt = my.length ? my[0].t : Infinity; (d.mc || []).forEach(([n, ts]) => { if (AVN.has(n)) m.mexp += ts.filter(t => t < dt).length; }); }
        const cut = d.wipe && d.wipe.t != null ? d.wipe.t : Infinity; if (my.length && my[0].t < cut) m.ownD++;
        m.aliveMin += Math.max(.5, (my.length ? my[0].t : (d.dur || 0)) / 60000); m.durMin += Math.max(.5, (d.dur || 0) / 60000); m.mist += x.mistS != null ? x.mistS : (x.mist || 0); }); // 무조건 맞는 공격(대상 지정 · 탱버 · 전체기 · 정석 디버프)과 추정 피격은 뺀 「확실한 실수」만
      m.mpm = m.aliveMin ? m.mist / m.aliveMin : 0; m.avoid = m.mexp >= 5 ? Math.max(0, Math.min(1, 1 - m.mist / m.mexp)) : null;
      if (m.spl) { /* 칭찬 생략 */ }
      else if (m.mpt === 0) add(10, '🕺', '피해야 할 기믹은 단 한 번도 안 맞음 — 스텝이 교과서', 2);
      else if (m.mpt <= .5 && !m.spl) add(9, '🕺', `피할 기믹 피격이 판당 ${r1(m.mpt)}번뿐 — 장판을 읽는 눈이 좋음`, 2);
      else if (m.mpt <= 1 && !m.spl) add(6, '🕺', `피할 기믹 피격 판당 ${r1(m.mpt)}번 — 스텝이 안정적`, 2);
      { let bg = null; MG.forEach(g => { if (g.who[m.name] || !(g.tr >= 2 && g.tot >= 3)) return; if (!bg || g.tot > bg.tot) bg = g; });
        if (bg) add(bg.tot >= 6 && bg.tr >= 3 ? 10.5 : 8.5, '🧘', `「${KN(bg.n)}」 — 파티가 ${bg.tot}번 맞는 동안 ${bg.tr}판 내내 한 번도 안 맞음`, 12); }
      // 파티 경감: 전체 공격에 내 경감·보호막이 깔려 있던 횟수 + 주로 쓴 기술
      if (m.pmT >= 3 && m.pmN >= 3 && m.pmN / m.pmT >= .4) { const s2 = m.pmSk.slice(0, 2).map(k => `「${KN(k)}」`).join('·');
        add(m.pmN / m.pmT >= .7 ? 10.5 : 9, '🧱', `전체 공격 ${m.pmT}번 중 ${m.pmN}번 파티 경감을 깔아 줌 — ${s2}${m.pmN / m.pmT >= .7 ? ' · 경감 타이밍 장인' : ''}`, 13, `전체 공격마다 파티 경감을 깔아 줌 — ${s2}`); }
      // 파티가 여러 번 쓰러진 기술인데 나는 한 번도 안 쓰러짐
      { let bk = null; DK.forEach(g => { if (g.who[m.name] || g.tot < 3 || Object.keys(g.who).length < 2) return; if (!bk || g.tot > bk.tot) bk = g; });
        if (bk) add(bk.tot >= 6 ? 9.5 : 8, '🫡', `「${KN(bk.n)}」 — 파티가 ${bk.tot}번 쓰러진 기술인데 한 번도 안 쓰러짐`, 14); }
      if (m.up >= .9) add(8 + (rUp(m) === 1 ? 1 : 0), '⌨️', `GCD 적용 ${(m.up * 100).toFixed(1)}% — 기믹 도는 중에도 손이 안 쉼`, 3);
      else if (m.up >= .8) add(7, '⌨️', `GCD 적용 ${(m.up * 100).toFixed(1)}% — 손이 꾸준히 돌아감`, 3);
      if (m.synLead >= 2 && m.synLead >= m.syn / 2) add(8, '⏱️', `시너지 창 ${m.synLead}번을 직접 열어 파티 버스트를 시작함`, 4);
      else if (m.synF >= 2 && m.synFOk / m.synF >= .9) add(8, '⏱️', `시너지 ${m.synF}번을 ${m.synFOk === m.synF ? '전부' : m.synFOk + '번'} 파티 버스트에 딱 맞춤`, 4);
      if (m.role === 'T' && m.tb >= 1 && m.tbOk / m.tb >= .8) add(9, '🛡️', `탱버 ${m.tb}번 중 ${m.tbOk}번을 생존기 켜고 받음 — 힐러가 편했던 이유`, 5);
      if (m.tr >= 3 && m.last - m.first >= 5) add(8 + Math.min(3, (m.last - m.first) / 6), '🚀', m.last >= 80 ? `첫 트 ${m.first}점 → 마지막 ${m.last}점, 릴 안에서 +${m.last - m.first}점 성장` : '첫 트보다 마지막 트가 훨씬 좋아짐 — 릴 안에서 쑥쑥 성장', 6, '첫 트보다 마지막 트가 훨씬 좋아짐 — 릴 안에서 쑥쑥 성장');
      if (m.avg >= 85) add(9, '👑', `평균 ${Math.round(m.avg)}점 — 트라이마다 안정적으로 잘함`, 7, '트라이마다 안정적으로 잘함');
      else if (m.avg >= 80) add(5, '👑', `평균 ${Math.round(m.avg)}점 — 기본기가 탄탄함`, 7, '기본기가 탄탄함');
      { const P0 = m.parts.find(x => !(m.spl && /기믹|생존/.test(x.k))); if (P0 && P0.v >= 80) add(6 + (P0.v - 80) / 10, '🎯', `「${P0.k}」 ${P0.v}점 — ${PART_PRAISE[P0.k] || '이 부분은 이미 완성형'}`, 8, `「${P0.k}」 — ${PART_PRAISE[P0.k] || '이 부분은 이미 완성형'}`); }
      { const dc = (m.parts.find(x => x.k === '딜사이클') || {}).v, ds = m.dps != null ? ` (DPS ${Math.round(m.dps).toLocaleString()})` : '';
        if (m.role === 'D' && dc >= 80) add(8, '⚔️', `딜을 잘 넣었음 — 딜사이클 ${dc}점${ds}`, 9, `딜을 잘 넣었음 — 딜사이클이 깔끔함${ds}`);
        else if (m.role !== 'D' && m.up >= .85 && m.dps != null) add(6, '⚔️', m.role === 'H' ? `힐 챙기면서 딜도 잘 넣었음${ds}` : `탱킹하면서 딜도 잘 넣었음${ds}`, 9); }
      if (m.mv != null && rMv(m) === 1 && m.mpt <= .5) add(7, '🧭', '동선이 군더더기 없이 깔끔 — 꼭 필요한 만큼만 움직이고 기믹 처리', 10);
      add(4, '🎬', m.bestR.score >= 80 ? `인생 트라이: ${m.bestR.n}트 ${m.bestR.score}점` : `인생 트라이: ${m.bestR.n}트 — 이 판의 흐름을 기억하기`, 12, `인생 트라이: ${m.bestR.n}트`);
      if (m.parts[1] && m.parts[1].v >= 80) add(4, '✅', `「${m.parts[1].k}」도 ${m.parts[1].v}점으로 탄탄`, 8, `「${m.parts[1].k}」도 탄탄`);
      // 칭찬이 4줄보다 적으면 쥐어짜서라도 채움 (보는 사람 민망하지 않게) — 가중치가 낮아서 진짜 칭찬 뒤에 붙음
      { const F = [], pct = v => (v * 100).toFixed(1) + '%', P = m.parts.filter(x => !(m.spl && /기믹|생존/.test(x.k)));
        if (m.up != null && m.up >= .6) F.push(['⌨️', `GCD 적용 ${pct(m.up)} — 기믹 사이사이 손을 놓지 않음`, 3]);
        if (P[1] && P[1].v >= 55) F.push(['✅', P[1].v >= 80 ? `「${P[1].k}」 ${P[1].v}점 — 이 부분은 믿고 맡겨도 됨` : `「${P[1].k}」 — 이 부분은 믿고 맡겨도 됨`, 21, `「${P[1].k}」 — 이 부분은 믿고 맡겨도 됨`]);
        if (P[2] && P[2].v >= 55) F.push(['🧩', P[2].v >= 80 ? `「${P[2].k}」 ${P[2].v}점 — 기본은 확실히 챙김` : `「${P[2].k}」 — 기본은 확실히 챙김`, 22, `「${P[2].k}」 — 기본은 확실히 챙김`]);
        if (m.syn >= 1) F.push(['⏱️', m.synLead >= m.syn / 2 ? `시너지 창 ${m.synLead}번 직접 열어 줌 — 파티 버스트의 시작` : `시너지 ${m.syn}번 — 버스트 타이밍 챙겨서 파티 딜에 보탬`, 4]);
        if (m.role === 'T' && m.tb >= 1) F.push(['🛡️', `탱버 ${m.tb}번 정면으로 받아냄 — 앞에서 버텨 준 몫`, 5]);
        if (m.dps != null) F.push(['⚔️', `평균 DPS ${Math.round(m.dps).toLocaleString()} — 매 트라이 딜 기여 꾸준`, 9]);
        if (m.alive >= 1 && m.alive < m.tr) F.push(['🪶', `${m.alive}트는 끝까지 살아남아 진도에 기여`, 1]);
        if (m.mv != null) F.push(['🧭', '기믹마다 부지런히 움직임 — 발이 멈추지 않음', 10]);
        if (m.last >= m.first && m.tr >= 2) F.push(['📈', m.last >= 80 ? `마지막 트라이까지 점수 유지 (${m.first} → ${m.last}점) — 집중력 안 무너짐` : '마지막 트라이까지 집중력 안 무너짐', 6, '마지막 트라이까지 점수 유지 — 집중력 안 무너짐']);
        F.push(['🔥', `${m.tr}트 동안 한 번도 안 꺾이고 다시 들어감 — 이 끈기가 결국 클리어 만듦`, 30]);
        F.forEach((f, k) => add(1 - k * .01, f[0], f[1], f[2], f[3])); }
      C.sort((a, b) => b.w - a.w);
      const seen = new Set(); m.praise = C.filter(c => !seen.has(c.cat) && seen.add(c.cat)).slice(0, 5);
      const top = m.praise[0] ? m.praise[0].cat : 0;
      m.stamp = STAMP[top === 12 ? 7 : top === 11 ? 6 : top === 6 ? 5 : top === 5 ? 4 : top === 7 ? 1 : top === 1 ? 0 : top === 2 ? 3 : 2]; m.C = C;
    });
    // 도장 고르기: 각자 「파티 안에서 제일 돋보이는 것」 — 같은 도장이 몰리지 않게 (이미 받은 도장은 점수를 깎음)
    { const SI = { 12: 7, 11: 6, 6: 5, 5: 4, 7: 1, 1: 0, 2: 3, 3: 8, 4: 9, 9: 10, 10: 11, 8: 12, 13: 13, 14: 14 }, best = {}, cnt = {};
      mem.forEach(m => { m.cw = {}; m.C.forEach(c => { if (SI[c.cat] == null || c.w < 6 || (c.cat === 11 && m.rz < 4)) return; m.cw[c.cat] = Math.max(m.cw[c.cat] || 0, c.w); }); for (const k in m.cw) best[k] = Math.max(best[k] || 0, m.cw[k]); });
      const top = m => Math.max(0, ...Object.values(m.cw));
      mem.slice().sort((a, b) => top(b) - top(a)).forEach(m => {
        let pick = null, ps = -1e9;
        for (const k in m.cw) { const w = m.cw[k], sc = w + (w >= best[k] ? 2 : 0) - (cnt[k] || 0) * 3; if (sc > ps) { ps = sc; pick = +k; } }
        if (pick == null) return; cnt[pick] = (cnt[pick] || 0) + 1; m.stamp = STAMP[SI[pick]];
        const i = m.praise.findIndex(c => c.cat === pick);
        if (i > 0) m.praise.unshift(m.praise.splice(i, 1)[0]);
        else if (i < 0) { const c = m.C.filter(c => c.cat === pick).sort((a, b) => b.w - a.w)[0]; if (c) m.praise = [c].concat(m.praise).slice(0, 5); }
      }); }
    try { out.medal = medalsOf(mem, N, D); } catch (e) { out.medal = []; console.warn('[fb medal]', e); }
    const RO = { T: 0, H: 1, D: 2 };
    out.mem = mem.sort((a, b) => (RO[a.role] - RO[b.role]) || a.name.localeCompare(b.name));
    // ---- 오답노트 (파티 전체 · 이름 없음) ----
    const I = [];
    const hz = Math.ceil(N / 2), H1 = D.slice(0, hz), H2 = D.slice(hz);
    // ① 반복되는 기믹 피격·사망
    const G = new Map();
    const AUTO = /^(공격|사격|attack|shot|auto-?attack|평타|unknown_.*|빛의 치유|요정의 속삭임|빛의 순환|요정의 빛|embrace|whispering dawn|fey illumination)$/i; // 끝 몇 개 = 학자 요정(펫) 힐이 맞은 것처럼 잡히는 경우
    D.forEach((d, i) => { d.pain.forEach(p => { if (AUTO.test(String(p.n || '').trim())) return; const g = G.get(p.n) || G.set(p.n, { n: p.n, hits: 0, deaths: 0, far: 0, pack: 0, tr: new Set(), ts: [], wipes: 0, h1: 0, h2: 0 }).get(p.n); g.hits += p.hits; g.deaths += p.deaths; g.far += p.far; g.pack += p.pack; if (p.hits || p.deaths) { g.tr.add(i); if (p.t != null && p.hits + p.deaths >= (g.exv || 0)) { g.exv = p.hits + p.deaths; g.ex = { id: d.id, n: d.n, t: p.t }; } } if (p.t != null) g.ts.push(p.t); if (i < hz) g.h1 += p.hits + p.deaths; else g.h2 += p.hits + p.deaths; });
      if (d.wipe) { const g = G.get(d.wipe.sk); if (g) g.wipes++; } });
    const SPN = new Set(); D.forEach(d => (d.spl || []).forEach(q => SPN.add(q.n)));
    const tbN = new Set(); D.forEach(d => d.big.forEach(b => { if (!b.raid) tbN.add(b.n); }));
    G.forEach(g => {
      if (tbN.has(g.n)) return; // 탱버는 아래 ③에서
      if (SPN.has(g.n)) return; // 대상자 장판 휘말림은 아래 ⑥에서
      const tr = g.tr.size, sev = g.wipes * 6 + g.deaths * 3 + g.hits + tr; if (sev < 3 && tr < 2) return;
      const T = med(g.ts), pf = g.far + g.pack, nm = /^(이름 없는 기술|unknown)/i.test(g.n) && T != null ? `${api.mmss(T)}쯤 오는 이름 모를 공격` : KN(g.n);
      const what = [`${N}트 중 ${tr}트에서 사고`, `사망 ${g.deaths}번 · 피격 ${g.hits}번`];
      if (g.wipes) what.push(`전멸 시작 ${g.wipes}번 — 여기만 넘기면 진도 쭉`);
      if (T != null) what.push(`첫 등장 ${api.mmss(T)}쯤`);
      const seen = [], seenG = [];
      if (pf >= 2) { const fr = g.far / pf; seen.push(`맞은 자리: 무리 밖 ${g.far}번 · 무리 안 ${g.pack}번`);
        seenG.push(fr >= .6 ? '혼자 떨어진 자리에서 맞음 — 안전지대·방향 착각' : fr <= .4 ? '무리 안에서 맞음 — 흩어질 타이밍을 놓침' : '자리보다 "언제 움직이나"가 아직 안 맞음'); }
      if (N >= 3) seen.push(`전반 ${g.h1} → 후반 ${g.h2}번 ${g.h2 < g.h1 * .6 ? '— 감 잡는 중 👍' : g.h2 > g.h1 ? '— 오히려 늘어남' : ''}`.trim());
      const fix = [];
      if (pf >= 2 && g.far / pf >= .6) fix.push('필드 마커 기준으로 "어디서 몇 걸음"을 다시 맞추고 시작하기.', '방향 기믹이면 콜 담당 한 명이 "시계!" 처럼 짧게 외치기.');
      else if (pf >= 2 && g.pack / pf >= .6) fix.push('흩어지는 자리(산개 위치)를 미리 정해 두고, 콜이 나오면 바로 자기 자리로.', '장판 예고가 보이면 무리째로 한 칸 옮기는 연습.');
      else fix.push('공략 카드의 처리 순서를 한 번 같이 읽고 다음 트라이 들어가기.', '이 기믹 직전에 콜 한 번 ("다음 ○○!") 넣기.');
      if (g.deaths >= 2) fix.push('사망까지 이어진 기믹이라 맞은 사람이 나와도 바로 부활·경감으로 이어 받는 순서도 정해 두기.');
      I.push({ sev, ic: '🎯', t: g.deaths || g.wipes ? `「${nm}」에서 계속 무너짐` : `「${nm}」 피격이 반복됨`, ch: [`${tr}/${N}트`, g.deaths ? `사망 ${g.deaths}` : null, g.hits ? `피격 ${g.hits}` : null, g.wipes ? ['r', `전멸 시작 ${g.wipes}번`] : null].filter(Boolean), what, seen, seenG, fix, nl: g.n, rp: g.ex, kd: 'pain', cnt: g.hits + g.deaths, far: g.far, pack: g.pack, trN: tr, dth: g.deaths, wp: g.wipes });
    });
    // ② 전체 공격 경감 (안 씀 · 몰아 씀)
    const B = new Map(), TB = new Map();
    D.forEach(d => d.big.forEach(b => {
      if (b.raid) { const q = B.get(b.n) || B.set(b.n, { n: b.n, c: 0, none: 0, dead: 0, k: [], thin: 0 }).get(b.n); q.c++; const k = (b.party || []).length + (b.en || []).length; q.k.push(k); if (!k) { q.none++; if (b.t != null) q.ex = { id: d.id, n: d.n, t: b.t }; } q.dead += b.dead; if (b.shield != null && b.shield < .5) q.thin++; }
      else if (b.tankNoMit) { const q = TB.get(b.n) || TB.set(b.n, { n: b.n, c: 0, none: 0, dead: 0 }).get(b.n); q.c++; q.none += 1; q.dead += b.dead; if (b.t != null) q.ex = { id: d.id, n: d.n, t: b.t }; }
    }));
    const BL = [...B.values()].map(q => Object.assign(q, { avg: av(q.k) }));
    const heavy = BL.filter(q => q.avg >= 4 && q.c >= 2).sort((a, b) => b.avg - a.avg);
    BL.filter(q => q.none >= 1 && q.none / q.c >= .3).forEach(q => {
      const nm = KN(q.n), o = heavy.find(h => h !== q);
      const what = [`전체 공격 「${nm}」${api.JO(nm, '은')} 이 릴에서 ${q.c}번 맞았고(여러 번 때리는 공격은 한 대씩 셈), 그중 ${q.none}번은 파티 경감도 적 약화(리프라이절·애디·견제 같은)도 없이 맞았어요.`];
      if (q.dead) what.push(`이 공격에 쓰러진 사람이 ${q.dead}명 — 경감만 있었으면 살았을 확률이 높아요.`);
      const seen = q.k.some(v => v) ? [`경감이 켜져 있던 때는 평균 ${r1(av(q.k.filter(v => v)))}개였어요 — 쓸 줄은 아는데 이 타이밍에 배정이 빠져 있는 것.`] : ['이 공격에는 한 번도 경감이 들어가지 않았어요 — 쿨표에 아예 없는 공격.'];
      if (q.thin && q.thin < q.c) seen.push(`보호막이 맞은 사람 절반 미만에게만 걸려 있던 게 ${q.thin}번.`);
      const fix = ['쿨표(외생기 표)에 이 공격을 한 줄 넣고, 「탱커 리프라이절 + 캐스터 애디 + 파티 경감 1개」처럼 2~3개를 미리 배정하기.'];
      if (o) fix.push(`대신 「${KN(o.n)}」에는 경감이 평균 ${r1(o.avg)}개나 몰려 있었어요 — 거기서 하나를 빼서 여기로 옮기면 딱 맞습니다.`);
      fix.push('힐러는 이 공격 10초 전 보호막(전개·성스러운 장막 류)을 미리.');
      I.push({ sev: q.none * 2 + q.dead * 4, ic: '🛡️', t: `전체 공격 「${nm}」 — 경감 없이 맞은 게 ${q.none}번`, ch: [`${q.c}번 중 ${q.none}번 맨몸`, q.dead ? ['r', `사망 ${q.dead}`] : null].filter(Boolean), what, seen, fix, nl: q.n, rp: q.ex, kd: 'raid', cnt: q.none, all: q.c, dth: q.dead });
    });
    heavy.filter(h => !BL.some(q => q.none >= 1 && q.none / q.c >= .3) || h.avg >= 5).slice(0, 1).forEach(h => {
      const nm = KN(h.n);
      I.push({ sev: 3 + Math.min(3, h.c / 2), ic: '🧮', t: `「${nm}」에 경감이 몰림 (평균 ${r1(h.avg)}개)`, ch: [`${h.c}번 나옴`, `평균 경감 ${r1(h.avg)}개`],
        what: [`「${nm}」 때마다 경감·적 약화가 평균 ${r1(h.avg)}개 겹쳐 켜져 있었어요.`, '피해를 줄이는 효과는 겹칠수록 체감이 줄어서, 4개를 넘기면 한두 개는 사실상 남는 쿨입니다.'],
        seen: ['겹친 쿨이 다음 큰 공격 때 아직 돌아오지 않으면, 그 공격을 맨몸으로 맞게 돼요.'],
        fix: ['여기엔 2~3개만 쓰고, 나머지는 다음 전체 공격용으로 아껴 두기.', '「누가 어떤 공격에 무엇을」 쿨표를 한 장 만들어 공유하면 겹침·빈칸이 한 번에 사라져요.'], nl: h.n, kd: 'heavy', cnt: h.c, avg: h.avg });
    });
    // ③ 탱버
    [...TB.values()].filter(q => q.none >= 2 || q.dead).forEach(q => {
      const nm = KN(q.n);
      I.push({ sev: q.none * 2 + q.dead * 4, ic: '🪨', t: `탱버 「${nm}」 생존기 없이 받음 ${q.none}번`, ch: [`${q.none}번`, q.dead ? ['r', `사망 ${q.dead}`] : null].filter(Boolean),
        what: [`큰 탱버 「${nm}」${api.JO(nm, '를')} 생존기·경감 없이 받은 게 ${q.none}번이에요.`, q.dead ? `그중 사망으로 이어진 게 ${q.dead}번.` : '다행히 버텼지만 힐러 쪽 부담이 크게 튀는 구간이에요.'],
        seen: ['탱커 혼자의 문제가 아니라 파티 쿨표 문제예요 — 생존기 순서가 정해져 있지 않으면 쿨이 엇갈립니다.'],
        fix: ['탱버마다 「탱커 생존기 하나 + 힐러 단일 외생기 하나」를 짝지어 쿨표에 넣기.', '탱버 직전 콜: "탱버 3초!"'], nl: q.n, rp: q.ex, kd: 'tb', cnt: q.none, dth: q.dead });
    });
    // ⑥ 대상자 장판 휘말림: 한 사람에게 찍힌 공격이 곁에 있던 사람까지 맞힘 (누가 맞았나만 세던 예전 방식으로는 '피할 기믹'으로만 보였음)
    { const SP = new Map(); D.forEach(d => (d.spl || []).forEach(q => { const g = SP.get(q.n) || SP.set(q.n, { n: q.n, c: 0, x: 0, dead: 0, tr: new Set(), h1: 0, h2: 0 }).get(q.n); g.c++; g.x += q.x.length; g.dead += (q.d || []).length; g.tr.add(d.id); if (H1.includes(d)) g.h1++; else g.h2++;
        const sc = q.x.length + (q.d || []).length * 3; if (!g.ex || sc > g.exS) { g.ex = { id: d.id, n: d.n, t: q.t }; g.exS = sc; } }));
      SP.forEach(g => { const nm = KN(g.n), tr = g.tr.size;
        const what = [`한 사람에게 찍히는 공격 — 곁에 있던 사람까지 맞음 ${g.c}번`, `휘말린 사람 ${g.x}명${g.dead ? ` · 사망 ${g.dead}명` : ''}`];
        if (g.dead) what.push('맞은 사람 잘못 아님 — 대상자가 어디로 들고 갔나의 문제');
        const seen = [g.c >= 2 ? `${tr}트에 걸쳐 반복 — 빠지는 방향·타이밍 미정` : '한 번 나온 실수 — 늦게 빠졌거나 무리 쪽으로 빠짐'];
        if (N >= 3 && g.c >= 2) seen.push(g.h2 < g.h1 ? `후반엔 ${g.h1} → ${g.h2}번으로 줄어드는 중 👍` : g.h2 > g.h1 ? `후반에 ${g.h1} → ${g.h2}번으로 늘었어요.` : `전반·후반 둘 다 ${g.h1}번.`);
        const fix = ['대상자: 징 뜨는 즉시 정해 둔 바깥 자리로 혼자', '나머지: 대상자 쪽 금지 · 정해진 자리 유지', '탱커: 대상 아니면 보스 끌고 거리 두기'];
        I.push({ sev: g.c * 2 + g.dead * 5 + tr, ic: '💥', t: `「${nm}」 대상자 곁에서 같이 맞음${g.dead ? ' → 사망까지' : ''}`, ch: [`${tr}/${N}트`, `${g.c}번`, `휘말림 ${g.x}명`, g.dead ? ['r', `사망 ${g.dead}`] : null].filter(Boolean), what, seen, fix, nl: g.n, rp: g.ex, kd: 'spl', cnt: g.c, dth: g.dead, xN: g.x }); }); }
    // ④ 회복 늦음
    const hd = D.reduce((a, d) => a + d.healDeaths, 0);
    if (hd >= 2) I.push({ sev: hd * 2, ic: '💚', t: '맞기 전 HP가 낮아서 쓰러짐', ch: [`${hd}번`],
      what: [`HP 덜 찬 채로 다음 공격 맞고 사망 ${hd}번`],
      seen: ['주로 큰 공격 직후 연타·장판 구간', '회복이 한 박자 늦음'],
      fix: ['전체 공격 직후 → 범위 회복 먼저', '다음 큰 공격 전 HP 90% 이상 채우기', '딜러도 자기 회복기(내실·이차 바람)를 이 구간에'], kd: 'heal', cnt: hd });
    // ⑤ 시너지
    const bn = D.reduce((a, d) => a + d.burst.n, 0), bs = D.reduce((a, d) => a + d.burst.synced, 0), bl = D.reduce((a, d) => a + d.burst.late, 0), bm = D.reduce((a, d) => a + d.burst.miss, 0);
    if (bn >= 2 && bs / bn < .7 && bl + bm >= 3) I.push({ sev: Math.min(8, bn - bs), ic: '⏱️', t: '시너지(2분 버스트)가 따로 놀았음', ch: [`${bn}번 중 ${bn - bs}번 어긋남`],
      what: [`버스트 구간 ${bn}번 중 ${bn - bs}번은 시너지가 4초 넘게 어긋나거나 빠졌어요 (늦음 ${bl}번 · 안 씀 ${bm}번).`],
      seen: ['기믹 이동과 겹치는 버스트에서 특히 흩어져요 — 시너지는 겹칠 때만 곱해져서 따로 쓰면 손해가 큽니다.'],
      fix: ['버스트 직전 "시너지 3·2·1" 콜로 맞추기.', '기믹 때문에 늦어질 버스트는 모두 같이 몇 초 미루기로 정해 두기.'], kd: 'burst', cnt: bn - bs, all: bn });
    // ⑥ 연쇄 붕괴
    const cas = D.filter(d => d.wipe && d.wipe.chain >= 4);
    if (cas.length >= 2) I.push({ sev: cas.length * 2, ic: '🧱', t: '한 명 쓰러지면 줄줄이 무너짐', ch: [`${cas.length}판`],
      what: [`전멸한 판 중 ${cas.length}판은 첫 사망 뒤 몇 초 만에 4명 넘게 연달아 쓰러졌어요.`],
      seen: ['쉐어 인원이 모자라거나, 쓰러진 사람의 역할(탱·힐)이 비면서 바로 다음 기믹이 터지는 패턴.'],
      fix: ['첫 사망이 나오면 콜: 누가 부활하는지, 쉐어는 누가 대신 들어가는지 미리 정해 두기.', '리밋 브레이크 3단(탱/힐)을 "몇 명 쓰러지면 쓴다"로 약속.'], kd: 'chain', cnt: cas.length });
    // ⑦ 시간 초과
    const to = D.filter(d => d.timeout).length;
    if (to) I.push({ sev: to * 4, ic: '⌛', t: '다 쓰러지지 않았는데 끝난 판', ch: [`${to}판`],
      what: [`사람이 절반도 안 쓰러졌는데 끝난 판이 ${to}번 — 시간 초과(딜 체크)이거나 중간에 포기한 판이에요.`],
      seen: ['딜 체크라면 버스트 맞추기 · 사망 줄이기만으로도 몇 퍼센트는 바로 당겨져요.'],
      fix: ['버스트(시너지) 정렬과 기믹 중 GCD 이어 가기부터.', '탱커·힐러도 남는 GCD를 딜로.'], kd: 'to', cnt: to });
    I.sort((a, b) => b.sev - a.sev);
    out.notes = I.slice(0, 9);
    // ---- 나아진 것 / 부족한 것 (전반 vs 후반) ----
    const better = [], worse = [];
    if (N >= 2) {
      const bp = A => A.some(d => d.kill) ? 0 : Math.min(...A.map(d => d.pct != null ? d.pct : 100));
      const c = (lbl, a, b, fmt, good, min) => { if (a == null || b == null || Math.abs(a - b) < (min || 1e-9)) return; ((b > a) === good ? better : worse).push(`${lbl} ${fmt(a)} → ${fmt(b)}`); };
      c('최고 진도(보스 남은 HP)', bp(H1), bp(H2), v => v === 0 ? '클리어' : r1(v) + '%', false, .05);
      c('트라이당 사망', av(H1.map(d => d.deaths.length)), av(H2.map(d => d.deaths.length)), v => r1(v) + '번', false, .3);
      c('트라이당 피할 기믹 피격', av(H1.map(d => d.pain.reduce((a, p) => a + p.hits, 0))), av(H2.map(d => d.pain.reduce((a, p) => a + p.hits, 0))), v => r1(v) + '번', false, .3);
      c('경감 없이 맞은 전체 공격', av(H1.map(d => d.big.filter(b => b.raid && !(b.party || []).length && !(b.en || []).length).length)), av(H2.map(d => d.big.filter(b => b.raid && !(b.party || []).length && !(b.en || []).length).length)), v => r1(v) + '번', false, .3);
      c('파티 평균 점수', av(H1.map(d => av(d.players.map(p => p.score)))), av(H2.map(d => av(d.players.map(p => p.score)))), v => Math.round(v) + '점', true, 1);
      c('전투 시간(버틴 시간)', av(H1.map(d => d.dur)), av(H2.map(d => d.dur)), v => api.mmss(v), true, 5000);
    }
    out.better = better; out.worse = worse; out.H = [H1.length, H2.length];
    return out;
  }

  /* ---------- 화면 ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SEVC = i => i < 2 ? ['#e5484d', '최우선'] : i < 4 ? ['#e07b12', '중요'] : ['#7b4fd6', '다듬기'];
  const dayTxt = R => { const t = R && R.list && R.list[0] && R.list[0].start; return t ? new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' }) : ''; };
  function headHtml(S, api, A) {
    const R = A.R, zn = String(api.zoneOf(S) || R.zone || '').replace(/\s*(토벌전|섬멸전|파괴작전|수렵전|공략전)$/, '');
    const bars = A.D.map(d => { const h = d.kill ? 100 : Math.max(4, 100 - (d.pct != null ? d.pct : 100)); return `<i class="${d.kill ? 'k' : ''}" style="height:${h}%" title="${d.n}트 · ${d.kill ? '클리어' : (d.pct != null ? r1(d.pct) + '% 남김' : '')}"><b>${d.n}트</b></i>`; }).join('');
    return `<section><div class="fbhd"><h3>🏫 파티 피드백 <small>${esc(zn)} · ${R.one ? '이 트라이만' : R.unit ? `${esc(R.unit)}${R.reels >= 2 ? ' (' + esc(R.rl) + ')' : ''}` : `${R.n}릴`} ${esc(dayTxt(R))} · ${A.N}트 기준</small></h3>
      <span class="meta">클리어 <b>${A.kills}</b>번 · ${A.kills ? '' : `최고 <b>${r1(A.best)}%</b> 남김 · `}트라이당 사망 <b>${r1(A.deathsPer)}</b>번</span></div>
      ${A.N >= 2 ? `<div class="fbtl" aria-label="트라이별 진도(막대가 길수록 보스를 많이 깎음)">${bars}</div>
      <div class="fbtrend"><div class="g"><b>🌱 이 릴에서 나아진 것 <small style="font-weight:700;opacity:.7">전반 ${A.H[0]}트 → 후반 ${A.H[1]}트</small></b>${A.better.length ? '<ul>' + A.better.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p style="margin:6px 0 0">눈에 띄게 달라진 건 아직 없음</p>'}</div>
      <div class="b"><b>🔧 아직 부족한 것</b>${A.worse.length ? '<ul>' + A.worse.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p style="margin:6px 0 0">전반보다 나빠진 건 없음 👍</p>'}</div></div>` : ''}
      ${R.one ? '<p class="meta" style="margin:10px 0 0">「내 기록」이나 「공격대」에서 트라이를 열면, 그 릴(같은 날 연달아 한 트라이) 전체를 모아서 봐요.</p>' : ''}</section>`;
  }
  // 어워드(트라이 비교 탭과 같은 상)를 사람별로: 이름 → [{ic, t, v, c}]
  function awOf(A) {
    if (A._aw) return A._aw; const M = new Map(); A._aw = M;
    try { const RV = window.JamReview; if (!RV || !RV.awardList || !A.D || A.D.length < 2) return M;
      const rows = A.D.map(d => { const fd = (d.deaths || []).slice().sort((x, y) => x.t - y.t)[0];
        return { i: d.n, s: { party: (d.players || []).map(p => ({ name: p.name, job: p.job, role: p.role, score: p.score, deaths: p.deaths || 0, mist: p.mist || 0, up: p.up })), firstDeath: fd ? { who: fd.name } : null, pain: d.pain || [] } }; });
      const R = RV.awardList(rows); if (R && R.A) R.A.forEach(a => { const L = M.get(a.q.n) || M.set(a.q.n, []).get(a.q.n); L.push({ ic: a.ic, t: a.t, v: a.v, c: a.c }); }); } catch (e) {}
    return M; }
  const awH = (A, name, ppt) => { const L = awOf(A).get(name) || []; return L.length ? `<div class="awr${ppt ? ' p' : ''}">${L.map(a => `<span class="aw" style="--ac:${a.c}" title="${esc(a.v)}"><i>${a.ic}</i>${esc(a.t)}<small>${esc(a.v)}</small></span>`).join('')}</div>` : ''; };
  /* 계정 모드 점수 가리기: 점수를 못 보는 사람(공대원이 보는 다른 파티원)은 칭찬 글에서 점수 숫자를 뺀 글 · 평균 점수 안 보임 (내용은 그대로) */
  const seeSc = name => !(window.JamAuth && window.JamAuth.active) || window.JamAuth.seeScore(name);
  const praiseOf = m => seeSc(m.name) ? (m.praise || []) : (m.praise || []).map(c => Object.assign({}, c, { t: c.ns || c.t }));
  const memMeta = m => `${m.tr}트 함께${seeSc(m.name) ? ` · 평균 ${Math.round(m.avg)}점` : ''}`;
  // 칭찬 속 「기술 이름」: 보스 기술 = 공략 카드 설명 · 내 기술(경감) = 게임 설명문 → 밑줄 + 말풍선
  const descTx = v => String(v || '').replace(/<[^>]+>/g, ' ').replace(/F201F[0-9A-F](?:F201F[0-9A-F])?/g, '').replace(/0101(?=[을를이가와과의에은는로,.\s:)]|$)/g, '').replace(/\d{6,}(?=\s?(?:초|%|m|분))/g, m => m.slice(-2)).replace(/\s+/g, ' ').trim();
  function skDesc(n, gid) {
    if (gid) { if (!window.JAM_DESC_A && !document.querySelector('script[data-kodesc]')) { const sc = document.createElement('script'); sc.src = './ko-desc.js?v=20261207a'; sc.dataset.kodesc = '1'; sc.onload = () => { document.querySelectorAll('[data-skg]').forEach(x => { const t = skDesc(x.dataset.skn, x.dataset.skg); if (t) { x.setAttribute('data-tip', t); x.classList.add('fbtip'); } }); }; document.head.appendChild(sc); }
      const D = gid[0] === 's' ? window.JAM_DESC_S : window.JAM_DESC_A, v = D && D[gid.slice(1)];
      if (v) { let t = descTx(v).split(/(?<=[.。])\s/).slice(0, 2).join(' '); return t.length > 110 ? t.slice(0, 110) + '…' : t; } return ''; }
    return '';
  }
  function tipAll(t, zone, m) {
    return t.replace(/「([^」<]+)」/g, (all, n) => { const ci = cardInfo(zone, n), gid = m && m.skG && m.skG[n];
      if (ci && ci.tip) return `「<span class="fbtip" tabindex="0" data-tip="${esc(ci.tip)}">${n}</span>」`;
      const md = ((window.JAM_MECH_DB || {})[zone] || {})[n]; if (md && md[2]) { const t = String(md[2]).split(/(?<=[.다요음함])\s/)[0]; return `「<span class="fbtip" tabindex="0" data-tip="${esc(t.length > 110 ? t.slice(0, 110) + '…' : t)}">${n}</span>」`; }
      if (gid) { const d = skDesc(n, gid); return `「<span class="${d ? 'fbtip' : ''}" tabindex="0" data-skn="${esc(n)}" data-skg="${gid}"${d ? ` data-tip="${esc(d)}"` : ''}>${n}</span>」`; }
      return all; });
  }
  const mvTx = (m, w) => seeSc(m.name) ? w.t : (w.ns || w.t);
  // 과목 막대 (시상 상세): 순위 막대 + 실제 숫자
  const DIMS = [['act', '⚙️', '가동'], ['gim', '🕺', '기믹'], ['team', '🧱', '팀 기여'], ['grow', '🚀', '성장']];
  const RN = { T: '탱', H: '힐', D: '딜' };
  function dimVal(m, k) {
    if (k === 'gim') return m.avoid != null ? `${Math.round(m.avoid * 100)}% 피함` : m.mist === 0 ? '피격 0번' : `피격 ${m.mist}번`;
    if (k === 'act') return `가동 ${Math.round(m.act * 100)}%`;
    if (k === 'live') return `먼저 쓰러짐 ${m.ownD}/${m.tr}`;
    if (k === 'hand') return m.up != null ? `GCD ${(m.up * 100).toFixed(1)}%` : '—';
    if (k === 'team') { const L = [m.tmC ? `팀 경감 ${m.tmU}/${m.tmC}` : '', m.role === 'H' && m.rz ? `부활 ${m.rz}` : '', m.role === 'T' && m.tb ? `탱버 ${m.tbOk}/${m.tb}` : '', m.role !== 'D' && m.ext ? `외생기 ${m.ext}${m.tbAll ? ` (탱버 전 ${m.extTb}/${m.tbAll})` : ''}` : ''].filter(Boolean); return L.join(' · ') || '—'; }
    if (k === 'grow') return growW(m);
    return '';
  }
  const dimRk = (m, k) => { const r = m.rk && m.rk[k]; if (!r) return '';
    if (r[2] && r[1] < 3) { const v = m.dim[k]; return r[1] < 2 ? `${RN[m.role]} 혼자` : v >= .58 ? `${RN[m.role]} 평균보다 높음` : v <= .42 ? `${RN[m.role]} 평균보다 낮음` : `${RN[m.role]} 평균과 비슷`; }
    return (r[2] ? RN[m.role] + ' ' : '') + `${r[1]}명 중 ${r[0]}등`; };
  const growW = m => (m.grow || 0) >= 3 ? '향상' : (m.grow || 0) > -3 ? '꾸준히 유지' : '소폭 하락';
  const dimNA = (m, k) => m.dim[k] == null;
  const dimBars = m => `<div class="mvb">${DIMS.map(([k, ic, nm]) => dimNA(m, k) ? `<div class="mbr na"><span class="nw">${ic} ${nm}</span><u><i style="--w:0%"></i></u><em class="nw">쓸 팀 경감기 없음</em></div>` : `<div class="mbr${m.dim[k] >= .75 ? ' hi' : ''}"><span class="nw">${ic} ${nm}</span><u><i style="--w:${Math.round(Math.max(.04, m.dim[k]) * 100)}%"></i></u><em class="nw">${esc(dimVal(m, k))}</em></div>`).join('')}</div>`;
  // 사람별 칭찬 상세: MVP 근거 + 칭찬스티커 문장
  const mvPraise = (m, o, zone) => { const seen = new Set(), key = t => { const x = String(t).replace(/<[^>]+>/g, ''), q = x.match(/「[^」]+」/); return q ? q[0] : x.replace(/[^가-힣0-9]/g, '').slice(0, 8); };
    const L = []; o.why.forEach(w => { const t = mvTx(m, w), k = key(t); if (seen.has(k)) return; seen.add(k); L.push({ ic: w.ic, h: tipAll(hi(t), zone, m) }); });
    praiseOf(m).slice(0, 5).forEach(c => { const k = key(c.t); if (seen.has(k) || /끝까지/.test(c.t) && L.some(x => /끝까지/.test(x.h)) || /피해야 할 기믹/.test(c.t) && L.some(x => /피해야 할 기믹/.test(x.h))) return; seen.add(k); L.push({ ic: c.ic, h: tipAll(hi(c.t), zone, m) }); });
    return L.slice(0, 4); };
  function podium(L, api, ppt, show, nk) { // show: 공개된 상(없으면 전부) · nk: 방금 공개된 상(그 자리만 튀어 오름)
    const on = k => !show || show.has(k), by = k => L.find(o => o.k === k), W = null;
    const sh = t => String(t).replace(/\s*\(살아 있던 시간 기준\)/, '');
    const pt = (m, w) => w.p ? (seeSc(m.name) || !w.pn ? w.p : w.pn) : sh(mvTx(m, w));
    const pod = k => { const o = by(k); if (!o) return `<div class="pdp pd-${k} pd-empty"></div>`; const M = MEDAL[k], m = o.m;
      if (!on(k)) return `<div class="pdp pd-${k} pd-hid" style="--c1:${M[2]};--c2:${M[3]}"><div class="pdw"><div class="pdc"><span>？</span></div><b class="nw">${M[1]}</b></div><div class="pdb"></div></div>`;
      return `<div class="pdp pd-${k}${nk === k ? ' pd-new' : ''}" style="--c1:${M[2]};--c2:${M[3]}"><div class="pdw"><div class="pdc"><span>${M[0]}</span></div><b class="nw">${(api.jobIc ? api.jobIc(m.jc).replace('class="jic"', 'class="fbj"') : api.jobTag(m.jc))}${esc(m.name)}</b></div>
        <div class="pdb"><div class="pdr">${o.why.slice(0, k === 'g' ? 4 : 3).map(w => `<div class="nw"><i>${w.ic}</i>${esc(pt(m, w))}</div>`).join('')}</div></div></div>`; };
    const hw = !!by('w');
    return `<div class="pdm${ppt ? ' pp' : ''}${hw ? ' hw' : ''}${show ? (show.size ? ' step' : ' first') : ''}"><i class="pds a"></i><i class="pds b"></i><i class="pds c"></i><div class="pdr3">${pod('s')}${pod('g')}${pod('b')}</div>
      ${hw ? `<div class="pdsx"><div class="pdsh nw">✨ 특별 부문</div>${pod('w')}</div>` : ''}</div>`;
  }
  function mvDetail(o, api, zone) { const M = MEDAL[o.k], m = o.m;
    return `<div class="mvd" style="--c1:${M[2]};--c2:${M[3]}"><div class="mvdh"><div class="pdc sm"><span>${M[0]}</span></div><div><div class="mvdk">${M[1]}</div><h4><span class="nw">${(api.jobIc ? api.jobIc(m.jc).replace('class="jic"', 'class="fbj"') : api.jobTag(m.jc))}${esc(m.name)}</span></h4></div></div>
      ${dimBars(m)}<div class="mvdl"><b>이래서 받았어요</b><ul>${mvPraise(m, o, zone).map(x => `<li><i>${x.ic}</i><span>${x.h}</span></li>`).join('')}</ul></div></div>`; }
  function medalsH(A, api, zone) {
    const L = A.medal || []; if (!L.length) return '';
    return `<section><h3>🏅 오늘의 MVP</h3><p class="mvfun">🏅 금·은·동 — 끝까지 살아서 손을 안 쉬고, 장판은 요리조리 피하고, 팀 경감까지 챙긴 사람<br>🌿 감초상 — 점수엔 티가 덜 나도, 다들 쓰러지는 기믹에서 버티며 파티를 살려낸 숨은 공신</p><div class="mvsp"><div class="mvsp-in">${podium(L, api)}<p class="mvfine">※ 금·은·동: 가동(생존×GCD) 40 · 기믹 회피 30 · 팀 기여 20 · 성장 10 &nbsp;|&nbsp; 감초상: 벽 기믹 30 · 끝까지 버팀 20 · 위기 구조 20 · 포지션 15 · 진도 판 10 · 기본기 5</p>
      <div class="mvds">${['g', 's', 'b', 'w'].map(k => L.find(o => o.k === k)).filter(Boolean).map(o => mvDetail(o, api, zone)).join('')}</div></div><button type="button" class="mvsp-b" onclick="this.parentNode.classList.add('open')"><b>🥁 눌러서 결과 보기</b><small>발표 전에 스포 안 되게 가려 뒀어요</small></button></div></section>`;
  }
  function stickers(A, api, zone) {
    if (!A.mem.length) return '<p class="empty">함께한 멤버 기록이 부족해요.</p>';
    return `<div class="stk">${A.mem.map(m => { const st = m.stamp, PR = praiseOf(m), p0 = PR[0];
      return `<div class="stc" style="--c1:${st[2]};--c2:${st[3]}"><div class="sth"><div class="stn"><h4><span class="nw">${(api.jobIc ? api.jobIc(m.jc).replace('class="jic"', 'class="fbj"') : api.jobTag(m.jc))}${esc(m.name)}</span></h4><div class="meta">${memMeta(m)}</div></div><div class="st"><div><span>${st[1]}</span>${st[0]}</div></div></div>
        <div class="stb">${awH(A, m.name)}${p0 ? `<p class="hl"><i>${p0.ic}</i><span>${tipAll(hd(p0.t), zone, m)}</span></p>` : ''}
        <ul>${PR.slice(1).map(c => `<li><i>${c.ic}</i><span>${tipAll(hi(c.t), zone, m)}</span></li>`).join('')}</ul></div></div>`; }).join('')}</div>`;
  }
  /* ---------- 그 장면 리플레이: 문제 기믹이 나온 트라이를 그 몇 초 전부터 자동 재생 ---------- */
  const rpBtn = (x, big) => x.rp ? `<button type="button" class="fbrpb${big ? ' big' : ''}" data-fr="${esc(x.rp.id)}" data-ft="${x.rp.t}" data-ab="${esc(x.nl || '')}">▶ ${x.rp.n ? x.rp.n + '트 ' : ''}${mmT(x.rp.t)} 장면 보기</button>` : '';
  const mmT = t => { const s0 = Math.max(0, Math.round(t / 1000)); return Math.floor(s0 / 60) + ':' + String(s0 % 60).padStart(2, '0'); };
  const tx = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return d.textContent.replace(/\s+/g, ' ').trim(); };
  // 공략 카드 찾기 + 그 카드로 만든 "이 패턴은 / 이렇게 고치기"
  function cardInfo(zone, ab) {
    const NL = window.JamNoteLink; if (!NL || !ab) return null;
    const r = NL.raidOf(zone); let f = r && NL.cardOf(r, ab), via = ''; if (!f && r && AL[ab]) { f = NL.cardOf(r, AL[ab]); via = AL[ab]; } if (!f) return null;
    const ph = f.ph.id, ci = f.ci, c = f.card;
    const st = (c.steps || []).map((h, i) => ({ h: tx(h), ex: window.JamEx ? tx(window.JamEx(c, ph, ci, i)) : '' })).filter(x => x.h);
    const pc = (f.ph.cards || [])[ci - 1], nc = (f.ph.cards || [])[ci + 1];
    const short = t => { t = String(t || '').replace(/^\[[^\]]+\]\s*/, ''); return t.length > 70 ? t.slice(0, 70) + '…' : t; };
    const prevT = pc ? tx(pc.h) : '', prevLast = pc && (pc.steps || []).length ? short(tx(pc.steps[pc.steps.length - 1])) : '';
    // 툴팁: 그 기술이 뭔지만 한 줄 (카드 요약에서 「이름 = 설명」 부분, → 뒤 처리법은 빼고)
    const abNm = String(via || ab || ''), segs0 = tx(c.cap).split(/\s·\s/), sg = segs0.find(t => abNm && t.includes(abNm) && t.includes('=')) || segs0.find(t => abNm && t.includes(abNm));
    let tipTxt = sg ? sg.split(/\s*→\s*/)[0].trim() : ((st[0] && (st[0].ex || st[0].h)) || '').split(/[.。!?]\s/)[0];
    if (via && tipTxt) tipTxt = `「${ab}」 — 「${via}」 패턴 중에 나오는 공격 · ` + tipTxt;
    const flow = [];
    if (prevT) flow.push(`직전 패턴 「${prevT}」${prevLast ? `(${prevLast})` : ''} 끝나면 → 곧바로 ${short(st[0] ? st[0].h : f.title)}`);
    st.slice(0, 4).forEach((x, i) => flow.push(`${i + 1}. ${x.h}`));
    if (c.tip) flow.push('💡 ' + tx(c.tip));
    if (nc) flow.push(`이거 넘기면 다음은 「${tx(nc.h)}」 — 처리 끝난 자리에서 바로 준비`);
    // 앞뒤 패턴: 페이즈 설명의 「흐름: A → B → C」에서 이 기술 앞뒤 → 없으면 앞뒤 카드. 각각 그 카드의 「끝 자리」 · 「첫 움직임」
    const nb0 = t => String(t || '').replace(/^\[[^\]]+\]\s*/, ''), cut = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n) + '…' : t; };
    const own = (c.steps || []).map(tx).filter(Boolean), tagIs = (t, n) => { const m = String(t).match(/^\[([^\]]+)\]/); return m && n && (m[1].includes(n) || n.includes(m[1])); };
    // 그 패턴의 처리: 같은 카드 안이면 그 단계, 다른 카드면 그 카드 단계들
    const stepsOf = n => { if (!n) return null; const mine = own.filter(t => tagIs(t, n)); if (mine.length) return mine; const g = NL.cardOf(r, n); return g && g.card !== c ? (g.card.steps || []).map(tx).filter(Boolean) : null; };
    let ctx = null; try {
      const fl = String(tx(f.ph.wake || '')).match(/흐름[^:：]*[:：]\s*([^.。]+)/), key = [abNm, tx(c.cast || '')].filter(Boolean);
      if (fl) { const it = fl[1].split(/\s*→\s*/).map(z => z.trim()).filter(Boolean), cl = z => z.replace(/\([^)]*\)/g, '').replace(/\s*[×x]\s*\d+.*$/, '').trim();
        const hit = q => it.findIndex(z => cl(z).includes(q) || (q.includes(cl(z)) && cl(z).length > 1));
        let k = hit(key[0]); if (k < 0 && key[1]) k = hit(key[1]);
        const same = z => z && cl(z).includes(key[0] || "\u0000");
        if (k >= 0) { const pn = same(it[k - 1]) ? '' : it[k - 1] || '', nn = same(it[k + 1]) ? '' : it[k + 1] || '', ps = stepsOf(cl(pn)), ns = stepsOf(cl(nn));
          ctx = { pv: pn, pvEnd: ps ? nb0(ps[ps.length - 1]) : '', nx: nn, nxGo: ns ? nb0(ns[0]) : '' }; } }
      if (!ctx || (!ctx.pv && !ctx.nx)) ctx = { pv: prevT ? prevT.split(/\s*[=→·]\s*/)[0] : '', pvEnd: prevLast, nx: nc ? tx(nc.h).split(/\s*[=→·]\s*/)[0] : '', nxGo: nc && (nc.steps || []).length ? nb0(tx(nc.steps[0])) : '' };
    } catch (e) {}
    let mit = [], fx = []; try { const M = window.JamMit, key = ph + ':' + ci; fx = M ? M.fx(key) : []; const set = M && M.setOfPhase(ph), P = set && M.plan(set); if (P) mit = P.rows.filter(rw => rw.ph === ph && rw.ci === ci); } catch (e) {}
    return { ab: via || ab, via, ctx, mit, fx, prevT, nextT: nc ? tx(nc.h) : '', r, f, title: f.title, cap: tx(c.cap), st, tip: tipTxt.length > 90 ? tipTxt.slice(0, 90) + '…' : tipTxt, flow, has3d: !!(c.d && window.Arena3D) };
  }
  // 실전 피드백: 공략 카드(처리 순서·직전/다음 패턴·경감 계획·징)를 붙여서 무슨 일이 / 리플레이로 보면 / 이렇게 고치기
  function prac(x, zone, c) { // c = PPT용 압축 (칸 안에 딱 끝나게)
    const ci = x.nl ? cardInfo(zone, x.nl) : null;
    if (!ci) return { ci, what: x.what.slice(0, c ? 3 : 9), seen: x.seen.concat(x.seenG || []).slice(0, c ? 3 : 9), fix: x.fix.slice(0, c ? 4 : 9) };
    const short = (t, n) => { t = String(t || '').trim(); if (t.length <= n) return t; // 문장 중간에서 자르지 않음: 그 안의 마지막 「: · → (」 경계까지, 없으면 통째로
      const L = Math.max(n, 60), cut = Math.max(t.lastIndexOf(' · ', L), t.lastIndexOf(' → ', L), t.lastIndexOf('(', L)); return cut >= Math.min(n, 24) ? t.slice(0, cut).trim() : t; };
    const nmA = String(ci.ab || x.nl || ''), segs = String(ci.cap || '').split(/\s·\s/), seg = segs.find(t => t.includes(nmA)) || segs[0] || (ci.st[0] && ci.st[0].h) || '';
    const allTxt = ci.st.map(q => q.h).join(' ') + ' ' + seg, stackP = /모임|모여|붙기|붙어|발밑|뭉치/.test(allTxt), spreadP = /산개|흩어|퍼지/.test(allTxt);
    const m = (x.seen[0] || '').match(/무리 밖 (\d+)번 · 무리 안 (\d+)번/), far = m ? +m[1] : 0, pack = m ? +m[2] : 0;
    const seen = (ci.via ? [`「${x.nl}」 = 「${ci.via}」 패턴 중에 나오는 공격`] : []).concat([`정답: ${short(seg, c ? 34 : 80)}`]).concat(x.seen.slice(0, c ? (ci.via ? 0 : 1) : 9));
    if (m && pack > far && stackP) seen.push(c ? '모인 건 OK — 자리가 안전지대 밖' : '모인 건 공략대로 — 문제는 모인 자리가 안전지대에서 벗어난 것 (더 바짝·정확히)');
    else if (m && pack > far && spreadP) seen.push(c ? '산개 때 무리에 남음 — 징 확인 늦음' : '흩어져야 할 때 무리에 남아 있었음 — 징 확인 늦음');
    else if (m && far > pack && stackP) seen.push(c ? '집합 때 혼자 떨어짐 — 타이밍 늦음' : '모여야 할 때 혼자 떨어져 있었음 — 집합 타이밍 늦음');
    else if (m && far > pack) seen.push(c ? '산개는 OK — 자기 자리 아님' : '흩어진 건 맞는데 자기 자리가 아님 — 산개 위치 다시 맞추기');
    const fix = [];
    // 한 카드에 기믹이 여러 개 이어지면(달의 원동력 → 유성 폭풍 → …) 이 공격이 나오는 단계부터: 바로 앞 단계가 「직전」
    const nb = t => String(t || '').replace(/^\[[^\]]+\]\s*/, ''), i0 = Math.max(0, ci.st.findIndex(q => q.h.includes(nmA)));
    const pv = i0 > 0 ? (ci.st[i0 - 1].h.match(/^\[([^\]]+)\]/) || [])[1] || nb(ci.st[i0 - 1].h) : ci.prevT ? nb(ci.prevT).split(/\s*→\s*/)[0] : '';
    const S0 = ci.st.slice(i0);
    const X = ci.ctx || {}, now = nb(S0[0] ? S0[0].h : ci.title), here = short(nmA, c ? 10 : 20);
    if (X.pv) fix.push(`⏮ 직전 「${short(X.pv, c ? 12 : 24)}」${X.pvEnd ? ` 처리하고 서 있던 자리: ${short(X.pvEnd, c ? 22 : 70)}` : ''}`);
    else if (pv) fix.push(`⏮ 직전 「${short(pv, c ? 12 : 24)}」 끝나면`);
    fix.push(`▶ 그 자리에서 이번 「${here}」: ${short(now, c ? 26 : 70)}`);
    S0.slice(1, c ? 1 : 4).forEach((q, k) => fix.push(`${k + 2}. ${short(c ? nb(q.h) : q.h, c ? 40 : 70)}`));
    ci.fx.slice(0, c ? 0 : 2).forEach(q => fix.push(`🎯 ${q[1]} → ${short(q[2], 40)}`));
    ci.mit.slice(0, c ? 0 : 2).forEach(rw => { const u = rw.use.map(v => v.txt ? v.txt : `${v.who} ${v.name}`).join(' · '); if (u) fix.push(`🛡️ ${c ? '' : rw.name + ': '}${short(u, c ? 30 : 60)}`); });
    if (X.nx) fix.push(`⏭ 끝나면 바로 다음 「${short(X.nx, c ? 12 : 24)}」${X.nxGo ? `: ${short(X.nxGo, c ? 22 : 70)}` : ' — 끝난 자리에서 바로 준비'}`);
    else if (ci.nextT && !c) fix.push(`⏭ 다음 「${short(ci.nextT.replace(/^\[[^\]]+\]\s*/, ''), 24)}」 — 처리 끝난 자리에서 바로 준비`);
    if (x.fix.some(t => /부활/.test(t)) && !c) fix.push('사망 나오면 바로 부활 → 경감으로 이어 받기');
    return { ci, what: x.what.slice(0, c ? 3 : 9), seen, fix, tt: short(ci.title.split(/\s*→\s*/)[0], 18) };
  }
  const bl = L => `<ul class="bl">${L.filter(Boolean).map(t => `<li${/^(\d+\.|➡|↪|⏮|▶|⏭|🎯|🛡|💡)/u.test(t) ? ' class="nb"' : ''}>${hi(t)}</li>`).join('')}</ul>`;
  // 「기술 이름」에 마우스를 올리면 무슨 기술인지
  const tipName = (t, zone, ab) => { const ci = cardInfo(zone, ab); const h = esc(t); if (!ci || !ci.tip) return h; return h.replace(/「([^」]+)」/, (m, n) => `「<span class="fbtip" tabindex="0" data-tip="${esc(ci.tip)}">${n}</span>」`); };
  const g3dBtn = (x, zone, cls) => { if (!x.nl) return ''; const ci = cardInfo(zone, x.nl); return ci ? `<button type="button" class="fb3d ${cls || ''}" data-ab="${esc(ci.ab)}" title="「${esc(ci.title)}」 공략">📖 공략 보기</button>` : ''; };
  const g3dBind = (root, zone) => root.querySelectorAll('.fb3d').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); const ci = cardInfo(zone, b.dataset.ab); if (!ci) return; if (ci.has3d) window.JamNoteLink.open3d(ci.f); else window.JamNoteLink.popup(zone, b.dataset.ab, b); }));
  // 그 기믹의 공략 카드: 처리 순서 · 징/디버프 · 외생기 추천 (공략일지 데이터)
  function guideHtml(zone, ab) {
    const NL = window.JamNoteLink; if (!NL || !ab) return '';
    const r = NL.raidOf(zone), f = r && NL.cardOf(r, ab); if (!f) return '';
    const ph = f.ph.id, ci = f.ci, M = window.JamMit, key = ph + ':' + ci;
    const steps = (f.card.steps || []).map((h, i) => { const ex = window.JamEx ? tx(window.JamEx(f.card, ph, ci, i)) : ''; return { h: tx(h), ex }; }).filter(x => x.h).slice(0, 6);
    const fx = M ? M.fx(key) : [];
    let mit = [];
    try { const set = M && M.setOfPhase(ph), P = set && M.plan(set); if (P) mit = P.rows.filter(rw => rw.ph === ph && rw.ci === ci); } catch (e) {}
    const FXN = { d: '디버프', b: '버프', e: '보스 강화', m: '징·표식' };
    return `<div class="og"><div class="og1"><b>📖 「${esc(f.title)}」 처리 순서</b><ol>${steps.map(x => `<li><span>${esc(x.h)}</span>${x.ex ? `<small>${esc(x.ex.length > 160 ? x.ex.slice(0, 160) + '…' : x.ex)}</small>` : ''}</li>`).join('')}</ol></div>
      <div class="og2">${fx.length ? `<div><b>🎯 징 · 버프 · 디버프</b>${fx.map(q => `<div class="fx"><i>${esc(FXN[q[0]] || '')}</i><strong>${esc(q[1])}</strong> → ${esc(q[2])}<br><span>${esc(q[3])}${q[4] ? ' · <em>' + esc(q[4]) + '</em>' : ''}</span></div>`).join('')}</div>` : ''}
      ${mit.length ? `<div><b>🛡️ 외생기 추천</b>${mit.map(rw => `<div class="mt"><span class="tm">약 ${mmT(rw.t * 1000)}</span> ${esc(rw.name)}<div>${rw.use.map(u => u.txt ? `<em>${esc(u.txt)}</em>` : `<span class="u">${esc(u.who)} ${esc(u.name)}</span>`).join('')}</div></div>`).join('')}</div>` : ''}
      </div></div>`;
  }
  async function rpMount(rh, mEl, R, id, t, zone, sum0, ex) {
    const it = sum0 ? {} : (R.list || []).find(x => x.id === id) || {};
    const sum = sum0 || await window.JamLive.getSum(id, it.m); if (!sum) throw new Error('기록 없음');
    if (window.JamUnk) await window.JamUnk.fix(sum);
    if (!rh.isConnected) return null;
    if (mEl) mEl.textContent = `${it.n ? it.n + '트 · ' : ''}${mmT(t)} 조금 전부터 재생`;
    // ex.stopAt: 그 사람만 밝게(focus) 보여 주다가 실수 순간에 멈추고 강조 → 클릭으로 이어 보기
    let stopped = !(ex && ex.stopAt != null);
    const pill = () => { let h = rh.querySelector('.fbstop'); if (!h) { h = document.createElement('button'); h.type = 'button'; h.className = 'fbstop'; h.innerHTML = `<span class="d">💥</span><b>${mmT(ex.stopAt)}</b><span>${esc(ex.note || '여기서 맞음')}</span><em>클릭하면 계속</em>`; h.addEventListener('click', e => { e.stopPropagation(); h.classList.remove('on'); const pp = rh.querySelector('.pp'); if (pp && pp.textContent.trim() === '▶') pp.click(); }); rh.appendChild(h); } requestAnimationFrame(() => h.classList.add('on')); };
    const onTime = ex && ex.stopAt != null ? t1 => { if (!stopped && t1 >= ex.stopAt) { stopped = true; const pp = rh.querySelector('.pp'); if (pp && pp.textContent.trim() !== '▶') pp.click(); pill(); } } : undefined;
    const off = window.JamReplay.mount(rh, sum, { zone: zone || (sum.zone && sum.zone.name) || '', t0: Math.max(0, t - 4000), mini: 1, pauseDeath: 1, focus: ex && ex.focus, ans: ex && ex.ans, onTime });
    setTimeout(() => { const pp = rh.querySelector('.pp'); if (pp && pp.textContent.trim() === '▶') pp.click(); }, 400);
    return off;
  }
  async function rpOpen(host, R, id, t, zone, ab, sum0, ex) {
    addCss();
    const ov = document.createElement('div'); ov.className = 'fbrp';
    ov.innerHTML = `<div class="box"><div class="hd"><b>리플레이</b><span class="m">불러오는 중…</span><button type="button" class="fbx" title="닫기 (Esc)" aria-label="닫기"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" style="display:block"><path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="rh"></div></div>`; // 장면 보기 = 리플레이(판+재생바)만
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); document.documentElement.classList.add('fbrp-open');
    let off = null;
    const close = () => { document.removeEventListener('keydown', key, true); if (off) off(); if (document.querySelectorAll('.fbrp').length <= 1) document.documentElement.classList.remove('fbrp-open'); ov.classList.remove('on'); setTimeout(() => ov.remove(), 300); };
    const key = e => { const sp = ov.querySelector('.fbstop.on'); if (sp && (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight')) { e.preventDefault(); e.stopPropagation(); sp.click(); return; } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (/^Arrow|^ $|^Enter$|^[fF]$/.test(e.key)) e.stopPropagation(); };
    document.addEventListener('keydown', key, true);
    ov.querySelector('.fbx').addEventListener('click', close);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    try { off = await rpMount(ov.querySelector('.rh'), ov.querySelector('.m'), R, id, t, zone, sum0, ex); } catch (e) { ov.querySelector('.m').textContent = '리플레이를 못 불러왔어요 (' + (e.message || e) + ')'; }
  }
  // 장면 보기: 그 순간에서 멈추고 무엇을 맞았는지 강조 → 클릭/Space로 이어 보기
  const stopEx = b => ({ stopAt: +b.dataset.ft, note: b.dataset.ab ? `「${b.dataset.ab}」 여기서` : '이 순간' });
  const rpBind = (root, S, api, host) => root.querySelectorAll('.fbrpb').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); rpOpen(document.fullscreenElement || (host && host.closest && host.closest('dialog')) || [...document.querySelectorAll('dialog[open]')].pop() || document.body, (S.fb && S.fb.R) || {}, b.dataset.fr, +b.dataset.ft, api.zoneOf(S), b.dataset.ab, null, stopEx(b)); }));
  // 오답노트 탭: 항목 바로 아래에 펼쳐서 (페이지 이동 없이) 공략 + 그 장면 리플레이
  const inBtn = x => (x.rp || x.nl) ? `<button type="button" class="fbrpi" data-ab="${esc(x.nl || '')}"${x.rp ? ` data-fr="${esc(x.rp.id)}" data-ft="${x.rp.t}"` : ''}>${x.rp ? `<span class="pl">▶</span> ${x.rp.n ? x.rp.n + '트 ' : ''}${mmT(x.rp.t)} 장면 보기` : '📖 공략 펼치기'}</button>` : '';
  function inBind(root, S, api) {
    root.querySelectorAll('.fbrpi').forEach(b => b.addEventListener('click', async ev => {
      ev.stopPropagation(); const on = b.closest('.on'); let px = on.querySelector('.onx');
      if (px) { if (px._off) px._off(); px.classList.remove('open'); b.classList.remove('act'); if (b.dataset.lb) b.innerHTML = b.dataset.lb; const og = on.querySelector('.ogx'); if (og) og.remove(); setTimeout(() => { px.remove(); on.classList.remove('split'); }, 280); return; }
      const zone = api.zoneOf(S), g = guideHtml(zone, b.dataset.ab);
      px = document.createElement('div'); px.className = 'onx';
      // 리플레이가 있으면: 왼쪽 = 설명(+공략), 오른쪽 = 리플레이(스크롤해도 따라옴) → 읽으면서 같이 봄
      if (b.dataset.fr) {
        on.classList.add('split');
        px.innerHTML = '<div class="m">리플레이 불러오는 중…</div><div class="rh"></div>';
        if (g) { const og = document.createElement('div'); og.className = 'ogx'; og.innerHTML = g; on.appendChild(og); }
      } else px.innerHTML = g || '<div class="m">이 기믹은 공략 카드가 아직 없어요.</div>';
      on.appendChild(px); b.classList.add('act'); b.dataset.lb = b.innerHTML; b.textContent = b.dataset.fr ? '✕ 장면 닫기' : '✕ 접기'; requestAnimationFrame(() => px.classList.add('open'));
      if (b.dataset.fr) { try { px._off = await rpMount(px.querySelector('.rh'), px.querySelector('.m'), (S.fb && S.fb.R) || {}, b.dataset.fr, +b.dataset.ft, zone, null, stopEx(b)); } catch (e) { px.querySelector('.m').textContent = '리플레이를 못 불러왔어요 (' + (e.message || e) + ')'; } }
    }));
  }
  function notes(S, A, api) {
    if (!A.notes.length) return '<section><h3>📝 오답노트</h3><p class="empty" style="font-size:16px">이 릴에서는 파티 전체가 반복해서 틀린 게 없어요. 다음은 딜·버스트 다듬기 👍</p></section>';
    return `<p class="meta" style="margin:0 0 12px;font-size:13.5px">클리어에 가장 방해된 3가지만 골랐어요. 누가 맞았는지는 적지 않아요 — 사람별은 「개인 코칭」에서.</p><div class="onote">${A.notes.slice(0, 3).map((x, i) => { const sc = SEVC(i);
      return `<div class="on" style="--oc:${sc[0]}"><div class="no">${i + 1}<small>${sc[1]}</small></div>
        <div><h4>${x.ic} ${tipName(x.t, api.zoneOf(S), x.nl)}</h4><div class="ch">${x.ch.map(c => Array.isArray(c) ? `<span class="r">${esc(c[1])}</span>` : `<span>${esc(c)}</span>`).join('')}${inBtn(x)}${g3dBtn(x, api.zoneOf(S))}</div></div>
        ${(() => { const P = prac(x, api.zoneOf(S)); return `<div class="pt"><div class="w"><b>무슨 일이</b>${bl(P.what)}</div><div class="s"><b>${P.ci ? '📖 공략 vs 리플레이' : '리플레이로 보면'}</b>${bl(P.seen)}</div><div class="f"><b>이렇게 고치기${P.ci ? ` <small>「${esc(P.tt)}」 공략 기준</small>` : ''}</b>${bl(P.fix)}</div></div>`; })()}</div>`; }).join('')}</div>`;
  }
  function view(S, api) {
    addCss();
    quick(S, api);
    if (!S.fb || !S.fb.done) { load(S, api); return `<section><h3>🏫 파티 피드백</h3><p class="fbprog">릴 트라이 불러오는 중…</p><p class="meta">같은 날 연달아 한 트라이를 전부 모아서 분석해요. 트라이당 몇 초.</p></section>`; }
    const A = S.fb.A;
    if (!A.N) return '<section><h3>🏫 파티 피드백</h3><p class="err">트라이 기록을 못 읽었어요.</p></section>';
    return headHtml(S, api, A) + (S.tab === 'fbn' ? notes(S, A, api) : medalsH(A, api, api.zoneOf(S)) + `<section><h3>🌟 칭찬스티커 · 🏆 어워드 <small>멤버마다 이 릴에서 제일 빛났던 점 + 받은 상</small></h3>${stickers(A, api, api.zoneOf(S))}</section>`);
  }
  function bind(S, api) { if (S.el) { inBind(S.el, S, api); g3dBind(S.el, api.zoneOf(S)); } }

  /* ---------- 발표용 슬라이드 ---------- */
  function slides(S, A, api) {
    const R = A.R, zn = String(api.zoneOf(S) || R.zone || '').replace(/\s*(토벌전|섬멸전|파괴작전|수렵전|공략전)$/, ''), out = [];
    out.push(`<div class="kk">OUR STATIC · ${esc(dayTxt(R))}</div><h1 style="margin-top:auto">🏫 오늘의 공격대 일지</h1><div class="sub">${esc(zn)} · ${R.one ? '1트' : R.unit ? `${esc(R.unit)} · ${esc(R.reels >= 2 ? R.rl : A.N + '트')}` : `${R.n}릴 · ${A.N}트`}</div>
      <div class="chips" style="margin-bottom:auto"><span>클리어 ${A.kills}번</span>${A.kills ? '' : `<span>최고 ${r1(A.best)}% 남김</span>`}<span>트라이당 사망 ${r1(A.deathsPer)}번</span><span>칭찬스티커 ${A.mem.length}장</span><span>오답노트 ${Math.min(3, A.notes.length)}개</span></div>`);
    if (A.N >= 2) out.push(`<div class="kk">TODAY'S FLOW</div><h2>오늘의 흐름</h2><div class="bars">${A.D.map(d => `<i class="${d.kill ? 'k' : ''}" style="height:${d.kill ? 100 : Math.max(4, 100 - (d.pct != null ? d.pct : 100))}%"><b>${d.n}트</b></i>`).join('')}</div>
      <div class="two"><div class="glass"><b style="font-size:calc(1.7*var(--u))">🌱 나아진 것</b><ul>${(A.better.length ? A.better : ['눈에 띄게 달라진 건 아직 없음']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div class="glass"><b style="font-size:calc(1.7*var(--u))">🔧 아직 부족한 것</b><ul>${(A.worse.length ? A.worse : ['전반보다 나빠진 건 없음 👍']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`);
    out.push(`<i class="fx-curt" hidden></i><div class="kk" style="margin-top:auto">PART 1</div><h1 style="margin-bottom:auto">🌟 칭찬스티커 · 🏅 MVP 시상<div class="sub">모두의 칭찬스티커를 한 장에 보고, 오늘의 MVP를 뽑아요</div></h1>`);
    // 칭찬스티커: 한 장에 모두 (사람마다 도장 + 제일 빛난 한 줄)
    out.push(`<div class="kk">칭찬스티커 · ${A.mem.length}명</div><h2>🌟 오늘의 칭찬스티커</h2><div class="stb2">${A.mem.map(m => { const st = m.stamp, p0 = praiseOf(m)[0];
      return `<div class="sbc" style="--c1:${st[2]};--c2:${st[3]}"><div class="sbs"><span>${st[1]}</span><em class="nw">${esc(st[0])}</em></div><div class="sbd"><div class="sbn"><b class="nw">${(api.jobIc ? api.jobIc(m.jc).replace('class="jic"', 'class="fbj"') : api.jobTag(m.jc))}${esc(m.name)}</b></div>${p0 ? `<p>${tipAll(hi(p0.t), api.zoneOf(S), m)}</p>` : ''}</div></div>`; }).join('')}</div>`);
    // MVP 시상: 빈 시상대 → (드럼롤 · 이름 공개 → 해설 → 그 자리가 채워진 시상대) × 감초상 → 동 → 은 → 금
    const ML = A.medal || [];
    if (ML.length) {
      out.push(`<div class="kk">🏆 MVP 시상대</div><h2 style="margin-bottom:0">오늘의 시상대<div class="sub">🏅 금·은·동 — 끝까지 살아서 손을 안 쉬고, 장판은 요리조리 피하고, 팀 경감까지 챙긴 사람<br>🌿 감초상 — 점수엔 티가 덜 나도, 다들 쓰러지는 기믹에서 버티며 파티를 살려낸 숨은 공신</div></h2>${podium(ML, api, 1, new Set())}<div class="mvfine">※ 금·은·동: 가동(생존×GCD) 40 · 기믹 회피 30 · 팀 기여 20 · 성장 10 &nbsp;|&nbsp; 감초상: 벽 기믹 30 · 끝까지 버팀 20 · 위기 구조 20 · 포지션 15 · 진도 판 10 · 기본기 5</div>`);
      const shown = new Set();
      ['w', 'b', 's', 'g'].map(k => ML.find(o => o.k === k)).filter(Boolean).forEach(o => { const M = MEDAL[o.k], m = o.m;
        out.push(`<i class="fx-curt" hidden></i><div class="kk">🏅 MVP 시상 · ${M[1]}</div><div class="rvl" style="--c1:${M[2]};--c2:${M[3]}"><div class="rvm"><span>${M[0]}</span></div><div class="rvt">${o.k === 'w' ? '✨ 특별 부문 · 감초상' : `오늘의 ${M[1]}`}</div><div class="rvd">두구두구두구…</div><div class="nmw"><span class="job jbh" data-j="${esc(m.job)}" data-bg="${api.ROLE_C[m.role] || '#888'}">？</span><span class="nmh" data-n="${esc(m.name)}" title="클릭하면 공개">？？？<small>클릭!</small></span></div></div>`);
        out.push(`<div class="kk">🌟 ${M[1]} · 이래서 받았어요</div>${mvDetail(o, api, api.zoneOf(S))}`);
        shown.add(o.k);
        out.push(`<div class="kk">🏆 MVP 시상대 · ${M[1]} 자리</div><h2 style="margin-bottom:0">오늘의 시상대</h2>${podium(ML, api, 1, new Set(shown), o.k)}`); });
    }
    out.push(`<div class="kk" style="margin-top:auto">PART 2</div><h1 style="margin-bottom:auto">📝 오답노트<div class="sub">클리어에 가장 방해된 3가지</div></h1>`);
    const ZN = api.zoneOf(S);
    A.notes.slice(0, 3).forEach((x, i) => { const sc = SEVC(i), ci = x.nl ? cardInfo(ZN, x.nl) : null;
      const P = prac(x, ZN, 1);
      out.push(`<div class="onum" style="--oc:${sc[0]}"><b>${i + 1}</b><div><div class="kk">오답노트 · ${sc[1]}</div><h2 style="margin-bottom:calc(.8*var(--u))">${x.ic} ${tipName(x.t, ZN, x.nl)}</h2><div class="chips" style="margin:0">${x.ch.map(c => `<span>${esc(Array.isArray(c) ? c[1] : c)}</span>`).join('')}${rpBtn(x, 1)}${g3dBtn(x, ZN, 'big')}</div></div></div>
        <div class="opt"><div class="glass"><b>무슨 일이</b>${bl(P.what)}</div><div class="glass"><b>${P.ci ? '📖 공략 vs 리플레이' : '리플레이로 보면'}</b>${bl(P.seen)}</div><div class="glass f"><b>이렇게 고치기${P.ci ? ` <small>「${esc(P.tt)}」 기준</small>` : ''}</b>${bl(P.fix)}</div></div>`); });
    if (!A.notes.length) out.push(`<h2 style="margin:auto 0">반복해서 틀린 게 없어요 👍<div class="sub">다음은 딜·버스트 다듬기</div></h2>`);
    out.push(`<div class="kk">NEXT TRY</div><h2>다음 트라이 체크리스트</h2><div class="glass" style="flex:1"><ul style="font-size:calc(2.2*var(--u));list-style:none;padding:0">${(A.notes.length ? A.notes.slice(0, 3) : [{ t: '버스트 맞추기', fix: ['시너지 3·2·1 콜'] }]).map((x, i) => `<li style="margin:calc(1.2*var(--u)) 0"><b>${i + 1}.</b> ${esc(x.t)}<div style="font-size:calc(1.6*var(--u));opacity:.8;margin-top:calc(.3*var(--u))">✔ ${esc(x.fix[0])}</div></li>`).join('')}</ul></div>
      <div style="text-align:right;font-size:calc(2.4*var(--u));font-weight:900;margin-top:calc(1.4*var(--u))">수고했어요 👏</div>`);
    return out;
  }
  /* ---------- 시상식 효과음 (파일 없이 Web Audio로 합성) ---------- */
  const SFX = (() => {
    let C = null, M = null, NB = null, vol = (() => { try { const v = localStorage.getItem('jamkeon.fb.vol'); return v == null ? .6 : +v; } catch (e) { return .6; } })();
    const ok = () => { if (vol <= 0) return false; try { if (!C) { C = new (window.AudioContext || window.webkitAudioContext)(); M = C.createGain(); M.connect(C.destination); const n = C.sampleRate * 2; NB = C.createBuffer(1, n, C.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } if (C.state === 'suspended') C.resume(); M.gain.value = vol * vol; return true; } catch (e) { return false; } };
    const noise = (t, dur, type, f, g, q) => { const s = C.createBufferSource(); s.buffer = NB; const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q; const a = C.createGain(); s.connect(fl); fl.connect(a); a.connect(M); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + dur); s.start(t, Math.random()); s.stop(t + dur + .05); return { fl, a }; };
    const brass = (t, f, dur, g) => { const a = C.createGain(), fl = C.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(f * 6, t + .06); fl.frequency.exponentialRampToValueAtTime(f * 3, t + dur);
      fl.connect(a); a.connect(M); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .03); a.gain.setValueAtTime(g * .8, t + Math.max(.05, dur - .08)); a.gain.linearRampToValueAtTime(0, t + dur);
      [-6, 6].forEach(dt => { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; const v = C.createOscillator(), vg = C.createGain(); v.frequency.value = 5.5; vg.gain.value = dur > .3 ? 6 : 0; v.connect(vg); vg.connect(o.detune); o.connect(fl); o.start(t); o.stop(t + dur + .05); v.start(t); v.stop(t + dur + .05); }); };
    const boom = (t, f0, g) => { const o = C.createOscillator(), a = C.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); o.connect(a); a.connect(M); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + .45); o.start(t); o.stop(t + .5); };
    const N = { G4: 392, C5: 523.3, E5: 659.3, G5: 784, C4: 261.6, E4: 329.6, G3: 196, C6: 1046.5 };
    return {
      get vol() { return vol; }, set vol(v) { vol = v; try { localStorage.setItem('jamkeon.fb.vol', String(v)); } catch (e) {} if (M) M.gain.value = v * v; },
      roll(dur) { if (!ok()) return; const t0 = C.currentTime; for (let x = 0; x < dur; x += .045) noise(t0 + x, .06, 'highpass', 1500, .12 + .35 * (x / dur), 0); noise(t0 + dur, 1.6, 'highpass', 4500, .45); boom(t0 + dur, 110, .8); },
      swish(dur) { if (!ok()) return; const t = C.currentTime, s = C.createBufferSource(); s.buffer = NB; s.loop = true; const fl = C.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 1.2; fl.frequency.setValueAtTime(600, t); fl.frequency.exponentialRampToValueAtTime(3500, t + dur * .6); fl.frequency.exponentialRampToValueAtTime(1200, t + dur);
        const a = C.createGain(), tr = C.createOscillator(), tg = C.createGain(); tr.frequency.value = 22; tg.gain.value = .12; tr.connect(tg); tg.connect(a.gain); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.3, t + .25); a.gain.linearRampToValueAtTime(.22, t + dur * .7); a.gain.linearRampToValueAtTime(0, t + dur);
        s.connect(fl); fl.connect(a); a.connect(M); s.start(t); s.stop(t + dur + .05); tr.start(t); tr.stop(t + dur + .05); },
      // 우레 같은 박수 + 휘파람 「휘~익」 + 「호호이~ 훠우~」 환호 (이름이 꽝 찍힐 때)
      cheer() { if (!ok()) return; const t0 = C.currentTime + .02, D = 4.2;
        for (let i = 0; i < 520; i++) { const x = Math.pow(Math.random(), 1.35) * D, fade = 1 - x / D; noise(t0 + x, .035 + Math.random() * .03, 'bandpass', 900 + Math.random() * 2200, (.05 + Math.random() * .07) * (.35 + .65 * fade), 1.1); }
        noise(t0, D, 'lowpass', 1400, .1);
        const whistle = (t, a, b, c, dur) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur * .45); o.frequency.exponentialRampToValueAtTime(c, t + dur); o.connect(g); g.connect(M); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .04); g.gain.setValueAtTime(.08, t + dur - .06); g.gain.linearRampToValueAtTime(0, t + dur); o.start(t); o.stop(t + dur + .02); };
        whistle(t0 + .15, 1300, 2600, 2500, .38); whistle(t0 + .65, 1500, 2700, 1700, .55); whistle(t0 + 1.9, 1400, 2800, 2600, .4); whistle(t0 + 2.4, 1600, 2600, 1500, .6);
        const whoop = (t, f0, f1, dur, g0) => { const o = C.createOscillator(), fl = C.createBiquadFilter(), g = C.createGain(), v = C.createOscillator(), vg = C.createGain(); o.type = 'sawtooth'; fl.type = 'bandpass'; fl.Q.value = 3; fl.frequency.setValueAtTime(700, t); fl.frequency.linearRampToValueAtTime(1100, t + dur);
          o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * .7); o.frequency.exponentialRampToValueAtTime(f1 * .85, t + dur); v.frequency.value = 6; vg.gain.value = 8; v.connect(vg); vg.connect(o.frequency);
          o.connect(fl); fl.connect(g); g.connect(M); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(g0, t + .08); g.gain.setValueAtTime(g0 * .8, t + dur - .12); g.gain.linearRampToValueAtTime(0, t + dur); o.start(t); o.stop(t + dur + .02); v.start(t); v.stop(t + dur + .02); };
        whoop(t0 + .3, 260, 520, .5, .07); whoop(t0 + .85, 300, 600, .7, .06); whoop(t0 + 1.3, 220, 480, .9, .06); whoop(t0 + 2.1, 280, 560, .8, .05); },
      fanfare() { if (!ok()) return; const t = C.currentTime + .05, g = .16;
        [[N.G4, 0, .12], [N.G4, .15, .12], [N.G4, .3, .12], [N.C5, .45, .5], [N.G4, .98, .16], [N.C5, 1.16, .16]].forEach(([f, d, l]) => brass(t + d, f, l, g));
        [N.E5, N.C5, N.G4, N.C4].forEach((f, i) => brass(t + 1.34, f, 1.4, g * (i ? .7 : 1))); brass(t + 1.34, N.C6 / 2 * 1.5, 1.4, g * .5);
        boom(t + .45, 95, .7); boom(t + 1.34, 95, .9); noise(t + 1.34, 2, 'highpass', 5000, .35); },
      stamp() { if (!ok()) return; const t = C.currentTime; boom(t, 160, 1.1); noise(t, .08, 'lowpass', 1400, .9); noise(t + .01, .25, 'bandpass', 300, .4, 1); },
      tada() { if (!ok()) return; const t = C.currentTime + .12; brass(t, N.C5, .12, .13); brass(t + .13, N.G5, .45, .13); brass(t + .13, N.E5, .45, .09); brass(t + .13, N.C5, .45, .09); }
    };
  })();
  /* 무대 막: 벨벳 천을 캔버스로 직접 그림 — 주름 음영·광택·위아래 시간차로 출렁이며 양옆으로 모임·금색 술 */
  function curtain(cv, HOLD, OPEN) {
    const ctx = cv.getContext('2d'); let W = 0, H = 0, raf = 0, dead = false; const T0 = performance.now();
    const nz = document.createElement('canvas'); nz.width = nz.height = 128; { const c = nz.getContext('2d'), im = c.createImageData(128, 128); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); }
    let pat = null;
    const size = () => { const d = 1, /* 천 무늬라 고해상도 필요 없음 · 큰 화면 렉 줄이기 */ w = cv.clientWidth, h = cv.clientHeight; if (w === W && h === H) return; W = w; H = h; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); pat = ctx.createPattern(nz, 'repeat'); };
    const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    // 아래쪽은 늦게 따라오고(천의 무게), 끝에서 살짝 되튐
    const prog = (tt, yf) => { const x = (tt - HOLD - yf * yf * 380) / OPEN; if (x <= 0) return 0; if (x >= 1.25) return 1; const e = ease(Math.min(1, x)); return x < 1 ? e : 1 + Math.sin((x - 1) / .25 * Math.PI) * .025 * (1 - (x - 1) / .25); };
    const K = 9, NS = K * 5;
    function side(tt, s) {
      const half = W / 2 + 1, minW = Math.max(46, W * .085), bh = H > 700 ? 7 : 5;
      for (let y = 0; y < H; y += bh) {
        const yf = y / H, p = prog(tt, yf), v = (prog(tt + 16, yf) - p) * 60, edge = half - (half - minW) * Math.min(1.02, p), c = (edge - minW) / (half - minW);
        const A = .3 + .38 * (1 - Math.min(1, c)), ph = Math.sin(tt / 900 + yf * 2.2) * .18 + v * Math.sin(yf * 5 - tt / 140) * 1.4 + (1 - c) * yf * .6;
        const x0 = s < 0 ? 0 : W, x1 = s < 0 ? edge : W - edge, g = ctx.createLinearGradient(x0, 0, x1, 0);
        for (let i = 0; i <= NS; i++) { const u = i / NS, a = Math.PI * 2 * K * u + ph * (.4 + u), cs = Math.cos(a);
          let b = .6 + A * cs + .14 * u - .1 * (1 - u); if (u > .985) b -= .35; b = Math.max(.12, Math.min(1.15, b));
          const sh = Math.max(0, b - .86) * 2.4, sp = Math.pow(Math.max(0, cs), 18) * .35 * (.5 + u);
          g.addColorStop(u, `rgb(${Math.min(255, 150 * b + 110 * sh + 120 * sp) | 0},${Math.min(255, 14 * b + 40 * sh + 60 * sp) | 0},${Math.min(255, 30 * b + 52 * sh + 70 * sp) | 0})`); }
        ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), y, Math.abs(x1 - x0), bh + .6);
        const sg = ctx.createLinearGradient(x1, 0, x1 - s * 60, 0); sg.addColorStop(0, `rgba(0,0,0,${.45 * Math.min(1, p * 3)})`); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(Math.min(x1, x1 - s * 60), y, 60, bh + .6);
      }
    }
    function hem(tt, s) { // 밑단 금색 띠 + 술
      const p = prog(tt, 1), half = W / 2 + 1, minW = Math.max(46, W * .085), edge = half - (half - minW) * Math.min(1.02, p), v = (prog(tt + 16, 1) - p) * 60, y0 = H - 26;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + 9); g.addColorStop(0, '#7a5208'); g.addColorStop(.45, '#ffe08a'); g.addColorStop(1, '#a8740e');
      ctx.fillStyle = g; ctx.fillRect(s < 0 ? 0 : W - edge, y0, edge, 9);
      for (let x = 2; x < edge; x += 4) { const X = s < 0 ? x : W - x, sw = Math.sin(x * .7 + tt / 160) * 1.2 + v * 30 * -s;
        ctx.strokeStyle = (x / 4 | 0) % 3 ? '#d9a531' : '#f7d27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, y0 + 9); ctx.quadraticCurveTo(X + sw * .4, H - 10, X + sw, H - 1); ctx.stroke(); }
    }
    function valance(tt) { // 위쪽 휘장(스웨그) — 막이 거의 열리면 위로 올라감
      const q = ease((tt - HOLD - OPEN * .6) / 1000), Hv = Math.max(60, H * .14), off = -q * (Hv + 40);
      ctx.save(); ctx.translate(0, off);
      const g = ctx.createLinearGradient(0, 0, 0, Hv * .55); g.addColorStop(0, '#3a0309'); g.addColorStop(1, '#8d1124'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hv * .55);
      for (let x = 0; x < W; x += 14) { ctx.fillStyle = `rgba(255,120,140,${.05 + .05 * Math.sin(x * .45)})`; ctx.fillRect(x, 0, 6, Hv * .55); }
      const n = Math.max(4, Math.round(W / 260)), sw = W / n;
      for (let i = 0; i < n; i++) { const xa = i * sw, xb = xa + sw, cx = xa + sw / 2, yTop = Hv * .3, yBot = Hv;
        const gg = ctx.createLinearGradient(0, yTop, 0, yBot); gg.addColorStop(0, '#6e0a19'); gg.addColorStop(.55, '#c42a40'); gg.addColorStop(.8, '#e04a5e'); gg.addColorStop(1, '#7d0d1d');
        ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(xa, yTop); ctx.quadraticCurveTo(cx, yBot + Hv * .35, xb, yTop); ctx.lineTo(xb, yTop - 6); ctx.quadraticCurveTo(cx, yTop + Hv * .2, xa, yTop - 6); ctx.closePath(); ctx.fill();
        for (let k = 1; k <= 3; k++) { ctx.strokeStyle = `rgba(60,0,10,${.25 + k * .05})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa + 6, yTop + k * 4); ctx.quadraticCurveTo(cx, yTop + (yBot + Hv * .35 - yTop) * (.25 + k * .17), xb - 6, yTop + k * 4); ctx.stroke(); }
        ctx.strokeStyle = '#f2c25a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(xa, yTop); ctx.quadraticCurveTo(cx, yBot + Hv * .35, xb, yTop); ctx.stroke();
        const tx = xb, ty = yTop + 4, tg = ctx.createLinearGradient(tx - 6, ty, tx + 6, ty); tg.addColorStop(0, '#9b6a0c'); tg.addColorStop(.5, '#ffe3a0'); tg.addColorStop(1, '#9b6a0c');
        if (i < n - 1) { ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(tx, ty, 6, 8, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(tx - 7, ty + 26); ctx.quadraticCurveTo(tx, ty + 2, tx + 7, ty + 26); ctx.closePath(); ctx.fill(); } }
      ctx.fillStyle = '#d9a531'; ctx.fillRect(0, Hv * .55 - 3, W, 3); ctx.restore();
    }
    function frame(now) {
      if (dead) return; raf = requestAnimationFrame(frame); size(); const tt = now - T0;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; side(tt, -1); side(tt, 1);
      ctx.globalCompositeOperation = 'source-atop';
      const vg = ctx.createLinearGradient(0, 0, 0, H); vg.addColorStop(0, 'rgba(0,0,0,.55)'); vg.addColorStop(.22, 'rgba(0,0,0,0)'); vg.addColorStop(.75, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      const op = ease((tt - HOLD) / OPEN), rg = ctx.createRadialGradient(W / 2, H * .55, 0, W / 2, H * .55, W * .55); rg.addColorStop(0, `rgba(255,210,150,${.22 * (1 - op)})`); rg.addColorStop(1, 'rgba(255,210,150,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = .07; ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over'; hem(tt, -1); hem(tt, 1); valance(tt);
      if (tt > HOLD + OPEN + 500 && !cv.classList.contains('fade')) cv.classList.add('fade');
      if (tt > HOLD + OPEN + 1300) stop();
    }
    function stop() { dead = true; cancelAnimationFrame(raf); cv.classList.remove('on', 'fade'); }
    cv.classList.remove('fade'); cv.classList.add('on'); raf = requestAnimationFrame(frame);
    return stop;
  }
  function petals(ov, n, now) { const P = ['🌸', '🌼', '🌷', '💮', '✨']; for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'cf pt'; const d = 3.2 + Math.random() * 2.6; e.textContent = P[i % P.length];
      e.style.cssText = `left:${Math.random() * 100}%;--d:${d}s;--x:${(Math.random() - .5) * 200}px;--r:${(Math.random() - .5) * 720}deg;animation-delay:${Math.random() * (now ? .25 : 1.2)}s;font-size:${18 + Math.random() * 18}px`;
      ov.appendChild(e); setTimeout(() => e.remove(), (d + 1.6) * 1000); } }
  function confetti(ov, n, x0) { const C = ['#ffd23f', '#ff4d6d', '#5ad1ff', '#7cf0b8', '#c58bff', '#fff']; for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'cf'; const d = 2.2 + Math.random() * 2.2;
      e.style.cssText = `left:${x0 != null ? x0 + (Math.random() - .5) * 30 : Math.random() * 100}%;background:${C[i % C.length]};--d:${d}s;--x:${(Math.random() - .5) * 260}px;--r:${(Math.random() - .5) * 1440}deg;animation-delay:${Math.random() * .5}s;width:${6 + Math.random() * 8}px;height:${8 + Math.random() * 12}px`;
      ov.appendChild(e); setTimeout(() => e.remove(), (d + .6) * 1000); } }
  function ppt(S, api) {
    addCss();
    const host = (S.el && S.el.closest('dialog')) || document.body;
    const ov = document.createElement('div'); ov.className = 'fbppt'; ov.tabIndex = -1;
    ov.innerHTML = '<div class="stage"><div class="sl cur" style="justify-content:center;align-items:center"><div class="ld">릴 트라이 불러오는 중…</div></div></div><div class="bar"><button type="button" class="fbx" title="닫기 (Esc)" aria-label="닫기"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" style="display:block"><path d="M2 2L10 10M10 2L2 10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><div class="dots"></div><span class="pg"></span><label class="vol" title="효과음 볼륨"><button type="button" class="vm" aria-label="소리 끄기/켜기">🔊</button><input type="range" min="0" max="100" step="5" aria-label="효과음 볼륨"></label><button type="button" class="fs">⛶ 전체 화면 (F)</button></div><canvas class="curt" aria-hidden="true"></canvas><div class="spot"></div>';
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); ov.focus();
    let cur = 0, N = 0;
    const stage = ov.querySelector('.stage');
    const fit = sl => { if (!sl) return; sl.querySelectorAll(':scope>.opt>div').forEach(d => { const U = d.querySelectorAll('ul'); U.forEach(u => u.style.fontSize = ''); let k = 1; while (d.scrollHeight > d.clientHeight + 2 && k > .62) { k -= .05; U.forEach(u => u.style.fontSize = `calc(${(1.75 * k).toFixed(2)}*var(--u))`); } }); }; // 칸이 넘치면 글자를 줄여 다 보이게
    addEventListener('resize', () => fit(stage.querySelector('.sl.cur')));
    const go = i => { if (!N) return; const prv = cur; cur = Math.max(0, Math.min(N - 1, i)); if (cur !== prv) nmSet(stage.querySelectorAll('.sl')[cur], cur < prv); stage.querySelectorAll('.sl').forEach((s, k) => { s.classList.toggle('cur', k === cur); s.classList.toggle('past', k < cur); }); ov.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === cur)); ov.querySelector('.pg').textContent = `${cur + 1} / ${N}`; requestAnimationFrame(() => fit(stage.querySelectorAll('.sl')[cur])); fx(stage.querySelectorAll('.sl')[cur]); };
    // 시상식 연출: PART 1 = 막이 열리고 팡파레 · 사람 슬라이드 = 이름 클릭 → 꽝 도장
    let fxPrev = -1, fxT = [];
    const curt = ov.querySelector('.curt'), spot = ov.querySelector('.spot'); let stopC = null, curtSeen = false;
    const fx = sl => { if (!sl || fxPrev === cur) return; const fwd = cur > fxPrev; fxPrev = cur; fxT.forEach(clearTimeout); fxT = []; spot.classList.toggle('on', !!sl.querySelector('.nmh'));
      const pdm = sl.querySelector('.pdm'); if (pdm) { pdm.classList.remove('go'); void pdm.offsetWidth; pdm.classList.add('go'); if (fwd && pdm.querySelector('.pd-new')) fxT.push(setTimeout(() => { SFX.fanfare(); confetti(ov, pdm.querySelector('.pd-g.pd-new') ? 200 : 110); }, 700)); }
      sl.querySelectorAll('.mvb').forEach(b => { b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); });
      if (stopC) { stopC(); stopC = null; }
      if (sl.querySelector('.fx-curt') && fwd) { const first = !curtSeen; curtSeen = true; const HOLD = first ? 1300 : 350, OPEN = first ? 2600 : 900; stopC = curtain(curt, HOLD, OPEN); SFX.roll(1.2);
        fxT.push(setTimeout(() => SFX.swish(first ? 2.6 : .9), HOLD - 50), ...(sl.querySelector('.rvl') ? [] : [setTimeout(() => { SFX.fanfare(); confetti(ov, 130); }, HOLD + (first ? 1500 : 500))])); } };
    // PPT처럼: 앞으로 들어오면 가려진 처음 상태, 뒤로 돌아오면 다 공개된 끝 상태
    const jobSet = (sl, open) => sl && sl.querySelectorAll('.jbh').forEach(j => { j.textContent = open ? j.dataset.j : '？'; j.style.background = open ? j.dataset.bg : '#55506a'; j.classList.toggle('on', !!open); j.classList.remove('un'); });
    const wSet = (el, add, rm) => { const w = el && el.closest('.nmw'); if (!w) return; (rm || []).forEach(c => w.classList.remove(c)); (add || []).forEach(c => w.classList.add(c)); };
    const nmSet = (sl, open) => { if (!sl) return; jobSet(sl, open); sl.querySelectorAll('.nmw').forEach(w => { w.classList.remove('on', 'still', 'un'); if (open) w.classList.add('on', 'still'); }); sl.querySelectorAll('.nmh').forEach(el => { el.classList.remove('on', 'still', 'un'); if (open) { el.classList.add('on', 'still'); el.textContent = el.dataset.n; } else el.innerHTML = '？？？<small>클릭!</small>'; });
      sl.querySelectorAll('.bigst').forEach(b => { b.classList.remove('slam', 'unslam'); b.classList.toggle('hide', !open); }); };
    const unreveal = el => { if (!el || el.classList.contains('un')) return false; const sl = el.closest('.sl'), bs = sl && sl.querySelector('.bigst:not(.hide)');
      fxT.forEach(clearTimeout); fxT = []; SFX.swish(.45);
      if (bs) { bs.classList.remove('slam'); bs.classList.add('unslam'); }
      fxT.push(setTimeout(() => { el.classList.remove('still'); el.classList.add('un'); wSet(el, ['un'], ['still']); const j = sl && sl.querySelector('.jbh.on'); if (j) j.classList.add('un'); }, bs ? 220 : 0), setTimeout(() => nmSet(sl, false), (bs ? 220 : 0) + 430)); return true; };
    const revealed = () => { const sl = stage.querySelectorAll('.sl')[cur]; return sl && sl.querySelector('.nmh.on:not(.un)'); };
    const reveal = el => { if (!el || el.classList.contains('on')) return false; el.classList.remove('un', 'still'); el.classList.add('on'); el.textContent = el.dataset.n; jobSet(el.closest('.sl'), 1); wSet(el, ['on'], ['un', 'still']); SFX.stamp(); ov.classList.remove('shk'); void ov.offsetWidth; ov.classList.add('shk');
      const sl = el.closest('.sl'), bs = sl && sl.querySelector('.bigst.hide');
      if (sl && sl.querySelector('.rvl')) { SFX.fanfare(); SFX.cheer(); confetti(ov, 170); petals(ov, 50, 1); } fxT.push(setTimeout(() => { if (bs) { bs.classList.remove('hide'); bs.classList.add('slam'); SFX.stamp(); } SFX.tada(); if (!(sl && sl.querySelector('.rvl'))) { const r = ov.getBoundingClientRect(), q = el.getBoundingClientRect(); confetti(ov, 40, (q.left + q.width / 2 - r.left) / r.width * 100); } }, 380)); return true; };
    const unrevealed = () => { const sl = stage.querySelectorAll('.sl')[cur]; return sl && sl.querySelector('.nmh:not(.on)'); };
    { const vr = ov.querySelector('.vol input'), vm = ov.querySelector('.vm'); let last = SFX.vol || .6; const sh = () => { vr.value = Math.round(SFX.vol * 100); vm.textContent = SFX.vol > 0 ? (SFX.vol > .5 ? '🔊' : '🔉') : '🔇'; }; sh();
      vr.addEventListener('input', () => { SFX.vol = vr.value / 100; if (SFX.vol > 0) last = SFX.vol; sh(); }); vr.addEventListener('change', () => SFX.stamp());
      vm.addEventListener('click', e => { e.stopPropagation(); SFX.vol = SFX.vol > 0 ? 0 : last; sh(); }); ov.querySelector('.vol').addEventListener('click', e => e.stopPropagation()); }
    const close = () => { fxT.forEach(clearTimeout); if (stopC) stopC(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.remove('on'); setTimeout(() => ov.remove(), 350); };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const key = e => { if (!ov.isConnected || document.querySelector('.fbrp, dialog.a3d[open], #jnl-pop')) return; /* 리플레이·3D 공략·공략 창이 떠 있으면 키는 그쪽으로 */ { const dl = e.target && e.target.closest && e.target.closest('dialog'); if (dl && !dl.contains(ov)) return; } const k = e.key;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!reveal(unrevealed())) go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); if (!unreveal(revealed())) go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); } };
    document.addEventListener('keydown', key, true);
    // 다이얼로그가 Esc 로 같이 닫히지 않게
    if (host.tagName === 'DIALOG') { const cc = e => { if (ov.isConnected) e.preventDefault(); }; host.addEventListener('cancel', cc, { once: true }); }
    ov.querySelector('.fbx').addEventListener('click', close); ov.querySelector('.fs').addEventListener('click', fs);
    stage.addEventListener('click', e => { if (e.target.closest('a,button')) return; { const nm = e.target.closest('.nmh'); if (nm) { reveal(nm); return; } } const r = stage.getBoundingClientRect(); if (e.clientX < r.left + r.width / 3) { if (!unreveal(revealed())) go(cur - 1); } else if (!reveal(unrevealed())) go(cur + 1); });
    load(S, api).then(F => {
      if (!ov.isConnected) return;
      const L = F.A && F.A.N ? slides(S, F.A, api) : ['<h2 style="margin:auto">트라이 기록을 못 읽었어요</h2>'];
      N = L.length; stage.innerHTML = L.map(h => `<div class="sl">${h}</div>`).join('');
      ov.querySelector('.dots').innerHTML = L.map((_, k) => `<i data-k="${k}"></i>`).join(''); ov.querySelectorAll('.dots i').forEach(d => d.addEventListener('click', ev => { ev.stopPropagation(); go(+d.dataset.k); }));
      rpBind(stage, S, api, ov); g3dBind(stage, api.zoneOf(S));
      requestAnimationFrame(() => go(0));
    });
  }
  /* 미리 계산: 공격대 카드에 담긴 트라이를 화면이 놀 때 하나씩 분석해 두면, 파티 피드백을 눌렀을 때 바로 뜸 */
  const WQ = [], WS = new Set(); let wRun = false;
  const has = id => { const d = lsGet()[id]; return !!(d && d.v === DV); };
  const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 1500 }) : setTimeout(r, 200)));
  async function wLoop() {
    if (wRun) return; wRun = true;
    try {
      await RDY;
      while (WQ.length) {
        const x = WQ.shift(); WS.delete(x.id);
        if (!has(x.id)) {
          await idle();
          try {
            await digOf(x);
          } catch (e) { x.err = 1; console.warn('[fb warm]', x.id, e && e.message); }
        }
        if (x.cb) try { x.cb(); } catch (e) {}
      }
    } finally { wRun = false; }
  }
  // list: [{id, m}], cb(done, total) 진행 알림
  function warm(list, cb) {
    if (!window.JamFight || !window.JamFight.digest || !window.JamActFight || !window.JamLive || !window.JamLive.getSum) return;
    const L = (list || []).filter(x => x && x.id), n = L.length; let k = 0;
    const tick = () => { k = L.filter(x => has(x.id) || x.err).length; if (cb) cb(k, n); };
    L.forEach(x => { if (!has(x.id) && !WS.has(x.id)) { WS.add(x.id); WQ.push({ id: x.id, m: x.m, cb: tick }); } });
    tick(); wLoop();
  }
  // 다른 탭(사망·전멸 등)에서 그 장면만 팝업 리플레이로: 이미 가진 기록(sum)으로 바로 띄움
  const popReplay = (sum, t, zone, ex) => rpOpen(document.fullscreenElement || [...document.querySelectorAll('dialog[open]')].pop() || document.body, {}, '', t, zone, '', sum, ex);
  // 공대 일지: 트라이 묶음([{id, m, start}])의 어워드(누가 무슨 상) → [{n, job, role, ic, t, v, c}] · 요약이 없으면 먼저 계산(prog(k, n))
  function awardsFor(list, prog) {
    const L = (list || []).filter(x => x && x.id);
    return new Promise(res => {
      const fin = () => { try {
        const C = lsGet(), D = L.slice().sort((a, b) => (a.start || 0) - (b.start || 0)).map((x, i) => C[x.id] && C[x.id].v === DV ? Object.assign({}, C[x.id], { n: x.n || i + 1 }) : null).filter(Boolean);
        const RV = window.JamReview; if (!RV || !RV.awardList || D.length < 2) return res([]);
        const rows = D.map(d => { const fd = (d.deaths || []).slice().sort((x, y) => x.t - y.t)[0];
          return { i: d.n, s: { party: (d.players || []).map(p => ({ name: p.name, job: p.job, role: p.role, score: p.score, deaths: p.deaths || 0, mist: p.mist || 0, up: p.up })), firstDeath: fd ? { who: fd.name } : null, pain: d.pain || [] } }; });
        let md = []; const AL0 = AL; try { const A2 = agg(D, { list: [] }, { mmss: x => String(x), JO: () => '은', zoneOf: () => '', ROLE_C: {} }); md = (A2.medal || []).map(o => ({ n: o.m.name, job: o.m.job || '', role: o.m.role || '', ic: MEDAL[o.k][0], t: MEDAL[o.k][1], v: o.why.map(w => w.t).join(' · '), ns: o.why.map(w => w.ns || w.t).join(' · '), c: MEDAL[o.k][3], md: o.k })); } catch (e) { console.warn('[fb medal]', e); } AL = AL0;
        const R = RV.awardList(rows); res(md.concat(R && R.A ? R.A.map(a => ({ n: a.q.n, job: a.q.job || '', role: a.q.role || '', ic: a.ic, t: a.t, v: a.v, ns: a.ns, c: a.c })) : [])); // ns: 점수 숫자를 뺀 글 (공대 일지에 같이 저장 → 공대원 화면용)
      } catch (e) { console.warn('[fb awards]', e); res([]); } };
      if (!L.length) return res([]);
      RDY.then(() => {
      if (L.every(x => has(x.id)) || !window.JamFight || !window.JamFight.digest) return fin();
      // 실패한 트라이는 진행 수에 안 잡혀서, 줄이 다 비면(분석이 다 끝나면) 그걸로 마무리
      let over = false; const end = () => { if (over) return; over = true; clearInterval(iv); fin(); };
      const iv = setInterval(() => { if (prog) prog(L.filter(x => has(x.id)).length, L.length); if (!wRun && !WQ.length) end(); }, 1000);  // 이미 다른 곳(공격대 카드)에서 줄 선 트라이도 진행 수가 보이게
      warm(L, (k, n) => { if (prog) prog(k, n); if (k >= n) end(); });
      });
    });
  }
  // 공유 페이지(review-share.js)용: 공략 카드에서 그 공격을 처리하는 한 줄 · 사람별 어워드 · 기술 이름(한국어)
  function shareFix(zone, ab) {
    try { const ci = cardInfo(zone, ab); if (!ci) return ''; const nm = String(ci.ab || ab || ''), nb = t => String(t || '').replace(/^\[[^\]]+\]\s*/, '').trim();
      const st = ci.st.find(q => nm && q.h.includes(nm)) || ci.st[0]; let t = nb(st ? st.h : '');
      if (!t) { const segs = String(ci.cap || '').split(/\s·\s/), sg = segs.find(x => nm && x.includes(nm)); t = sg ? (sg.split(/\s*→\s*/).slice(1).join(' → ') || sg) : ''; }
      return t.length > 110 ? t.slice(0, 110).replace(/\s+\S*$/, '') + '…' : t; } catch (e) { return ''; }
  }
  window.JamFB = { praiseOf, seeSc, view, bind, ppt, agg, warm, popReplay, awardsFor, shareFix, awardsOf: A => awOf(A), kn: KN, ready: id => has(id), cached: id => { const d = MEM[id]; return d && d.v === DV ? d : null; }, whenReady: () => RDY, _load: load };
})();
