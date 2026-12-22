/* unlock.js — 🔓 콘텐츠 해금 정리 (임무마다 해금 퀘스트 · 시작 NPC · 장소 · 앞 퀘스트 · 해금함 체크)
 *
 * 데이터: data/unlock/unlock.json (tools/unlock-build.js 가 한국 서버 게임 데이터로 만듦)
 *   X 확장팩 이름[] · T {콘텐츠 종류: 이름} · P 장소 이름[] · N NPC 이름[]
 *   D [CFC 번호, 이름, 묶음(0 던전 · 1 토벌전 · 2 레이드 · 3 연합 레이드 · 4 절 · 5 그 외), 종류, 레벨, 템렙, 해금 퀘스트, 아이콘, 확장팩, 정렬]
 *   Q {퀘스트: [이름, 레벨, 확장팩, NPC 칸, 장소 칸, x, y, [앞 퀘스트...], 지역 칸]}
 *
 * ── 붙이는 법 ──
 *   window.JamUnlock.mount(el, ctx) — ctx 는 없어도 됨 ({ toast, dataUrl } 를 주면 씀)
 *   window.JamUnlock.unmount()
 *
 * 해금함 체크: localStorage 'jamkeon.unlock' 에만 저장 ({번호: 체크한 때}) · 계정 저장 · 권한은 나중에 붙임
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };
  const KEY = 'jamkeon.unlock';
  const GRP = ['던전', '토벌전', '레이드', '연합 레이드', '절', '그 외'];
  const XS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const CHUNK = 120;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, io = null, qT = 0;
  let S = { x: -1, g: -1, todo: false, q: '', open: 0 };
  let done = {}, items = [], shown = 0;

  /* ---------- 데이터 ---------- */
  function load() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(C.dataUrl || './data/unlock/unlock.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; dErr = null; index(); return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  // 검색용 글자 (임무 이름 · 퀘스트 이름 · NPC · 장소 · 종류)
  let HAY = null;
  function index() {
    HAY = new Map();
    D.D.forEach(d => {
      const q = d[6] && D.Q[d[6]];
      HAY.set(d[0], [d[1], D.T[d[3]] || '', q ? q[0] : '', q && q[3] >= 0 ? D.N[q[3]] : '', q && q[4] >= 0 ? D.P[q[4]] : '', q && q[8] >= 0 ? D.P[q[8]] : ''].join(' ').toLowerCase());
    });
  }
  const isDone = id => !!done[id];
  function setDone(id, on) { if (on) done[id] = Date.now(); else delete done[id]; wr(KEY, done); }

  /* ---------- 목록 ---------- */
  function filtered() {
    const q = S.q.trim().toLowerCase(), qs = q ? q.split(/\s+/) : [];
    return D.D.filter(d => (S.x < 0 || d[8] === S.x) && (S.g < 0 || d[2] === S.g) && (!S.todo || !done[d[0]]) && (!qs.length || qs.every(w => HAY.get(d[0]).includes(w))));
  }
  function build() {
    const L = filtered(); items = [];
    let k = '', h = null;
    L.forEach(d => { const nk = d[8] + '.' + d[2]; if (nk !== k) { k = nk; h = { h: 1, x: d[8], g: d[2], n: 0, m: 0 }; items.push(h); } h.n++; if (done[d[0]]) h.m++; items.push({ d }); });
    return L;
  }
  const pill = (t, cls) => `<span class="upl ${cls || ''}">${t}</span>`;
  function where(q) {
    if (!q) return '';
    const o = [];
    if (q[3] >= 0) o.push(`<b>${esc(D.N[q[3]])}</b>`);
    if (q[4] >= 0) o.push(`${esc(D.P[q[4]])}${q[5] ? ` <span class="ucd">( ${q[5].toFixed(1)} , ${q[6].toFixed(1)} )</span>` : ''}`);
    else if (q[8] >= 0) o.push(esc(D.P[q[8]]));
    return o.join(' · ');
  }
  function chain(qid) {
    const L = []; let id = qid, more = false; const seen = new Set();
    while (id && !seen.has(id)) { seen.add(id); const q = D.Q[id]; if (!q) { more = true; break; } L.push([id, q]); id = q[7][0]; }
    return { L: L.reverse(), more };
  }
  function detail(d) {
    const q = d[6] && D.Q[d[6]];
    if (!q) return `<div class="udt"><p class="umt">게임 데이터에서 이 임무를 여는 퀘스트를 찾지 못했어요. 앞 단계 임무를 마치거나 다른 조건으로 열리는 경우가 많아요.</p></div>`;
    const { L, more } = chain(d[6]);
    const pre = L.slice(0, -1), extra = q[7].slice(1).filter(p => D.Q[p]);
    const ch = `${more ? '<li class="umo">앞에 퀘스트가 더 있어요</li>' : ''}${pre.map(([id, p]) => `<li><span class="upl un">Lv ${p[1]}</span><span class="ucn">${esc(p[0])}</span></li>`).join('')}<li class="ucur"><span class="upl un">Lv ${q[1]}</span><span class="ucn">${esc(q[0])}</span></li>`;
    return `<div class="udt">
      <dl><dt>해금 퀘스트</dt><dd><b>${esc(q[0])}</b> ${pill('Lv ' + q[1], 'un')} ${pill(esc(D.X[q[2]] || ''), 'ux')}</dd>
      ${q[3] >= 0 ? `<dt>시작 NPC</dt><dd>${esc(D.N[q[3]])}</dd>` : ''}
      ${q[4] >= 0 ? `<dt>장소</dt><dd>${esc(D.P[q[4]])}${q[5] ? ` <span class="ucd">( ${q[5].toFixed(1)} , ${q[6].toFixed(1)} )</span>` : ''}</dd>` : ''}
      ${q[8] >= 0 && q[8] !== q[4] ? `<dt>지역</dt><dd>${esc(D.P[q[8]])}</dd>` : ''}
      ${extra.length ? `<dt>함께 필요</dt><dd>${extra.map(p => esc(D.Q[p][0])).join(' · ')}</dd>` : ''}</dl>
      ${pre.length || more ? `<details class="uch"><summary>앞 퀘스트 보기 · ${pre.length}단계${more ? ' 이상' : ''}</summary><ol>${ch}</ol></details>` : ''}
    </div>`;
  }
  function row(d) {
    const on = isDone(d[0]), op = S.open === d[0], q = d[6] && D.Q[d[6]];
    const tag = d[2] === 5 && D.T[d[3]] ? `<span class="utg">${esc(D.T[d[3]])}</span>` : '';
    return `<article class="ur${on ? ' udn' : ''}${op ? ' uop' : ''}" data-uid="${d[0]}">
      <div class="urw"><button type="button" class="uck${on ? ' uon' : ''}" data-uck="${d[0]}" aria-pressed="${on}" aria-label="${esc(d[1])} ${on ? '해금 표시 지우기' : '해금함'}">${on ? '✓' : ''}</button>
      ${d[7] ? `<img class="uic" src="${ICO(d[7])}" alt="" loading="lazy" decoding="async" width="28" height="28">` : '<span class="uic"></span>'}
      <button type="button" class="unm" data-uop="${d[0]}" aria-expanded="${op}"><b class="unn">${esc(d[1])}</b><span class="usb">${q ? `${esc(q[0])}${where(q) ? ' · ' + where(q) : ''}` : '해금 퀘스트 정보 없음'}</span></button>
      <span class="ulv">${tag}${d[4] > 1 ? pill('Lv ' + d[4], 'un') : ''}${d[5] ? pill('IL ' + d[5], 'ui') : ''}</span></div>
      ${op ? detail(d) : ''}</article>`;
  }
  function head(h) { return `<h3 class="ugh" data-ugh="${h.x}.${h.g}"><span>${esc(D.X[h.x] || '')}</span><span class="ugs">${GRP[h.g]}</span><span class="ucnt">${h.m}/${h.n}</span></h3>`; }
  function more() {
    const el = body && body.querySelector('[data-ulist]'); if (!el) return;
    const end = Math.min(items.length, shown + CHUNK); let html = '';
    for (let i = shown; i < end; i++) html += items[i].h ? head(items[i]) : row(items[i].d);
    const sen = el.querySelector('.usen'); if (sen) sen.remove();
    el.insertAdjacentHTML('beforeend', html); shown = end;
    if (shown < items.length) { el.insertAdjacentHTML('beforeend', '<div class="usen" aria-hidden="true"></div>'); watch(el.querySelector('.usen')); }
  }
  function watch(s) {
    if (!s) return;
    if (!('IntersectionObserver' in window)) { setTimeout(more, 30); return; }
    if (!io) io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { root: null, rootMargin: '600px 0px' });
    io.disconnect(); io.observe(s);
  }
  function drawList() {
    const el = body && body.querySelector('[data-ulist]'); if (!el) return draw();
    const L = build(); shown = 0; el.innerHTML = L.length ? '' : '<div class="uem">조건에 맞는 임무가 없어요</div>';
    if (L.length) more();
    const c = body.querySelector('[data-ucount]'); if (c) c.textContent = `보이는 임무 ${L.length}개`;
    updHead();
  }
  function updHead() {
    const t = D.D.filter(d => done[d[0]]).length, h = body.querySelector('[data-utot]');
    if (h) h.textContent = `해금함 ${t}/${D.D.length}`;
    body.querySelectorAll('[data-ux]').forEach(b => { const k = +b.dataset.ux, L = k < 0 ? D.D : D.D.filter(d => d[8] === k); b.querySelector('.un2').textContent = L.length; });
  }
  function chipsX() { return [[-1, '전체'], ...D.X.map((t, i) => [i, XS[i] || t])].map(([k, t]) => `<button type="button" class="ufp${S.x === k ? ' uon' : ''}" data-ux="${k}" aria-pressed="${S.x === k}">${esc(t)}<span class="un2"></span></button>`).join(''); }
  function chipsG() { return [[-1, '전체'], ...GRP.map((t, i) => [i, t])].map(([k, t]) => `<button type="button" class="ufp${S.g === k ? ' uon' : ''}" data-ug="${k}" aria-pressed="${S.g === k}">${esc(t)}</button>`).join(''); }
  function draw() {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? `<div class="uem"><b>해금 정보를 불러오지 못했어요</b> ${esc(dErr.message)}</div>` : '<div class="uem">해금 정보를 불러오는 중이에요…</div>'; return; }
    body.innerHTML = `<div class="uhd"><h2>🔓 콘텐츠 해금</h2><span class="utot" data-utot></span><span class="usp"></span><span class="ulc">이 브라우저에만 저장돼요</span></div>
      <div class="ufl" role="group" aria-label="확장팩">${chipsX()}</div>
      <div class="ufl" role="group" aria-label="종류">${chipsG()}<button type="button" class="ufp${S.todo ? ' uon' : ''}" data-utodo aria-pressed="${S.todo}">안 연 것만</button></div>
      <div class="ufl"><input type="search" class="uq" data-uq placeholder="임무 · 퀘스트 · NPC · 장소" value="${esc(S.q)}" aria-label="검색"><span class="ucnt2" data-ucount></span></div>
      <div class="ulist" data-ulist></div>
      <p class="uft">이름 · 레벨 · 퀘스트 · 장소는 한국 서버 게임 데이터에서 가져왔어요. 좌표는 지도 좌표예요.</p>`;
    drawList();
  }

  /* ---------- 입력 ---------- */
  function onClick(ev) {
    const t = ev.target;
    const x = t.closest('[data-ux]'); if (x) { S.x = +x.dataset.ux; S.open = 0; draw(); return; }
    const g = t.closest('[data-ug]'); if (g) { S.g = +g.dataset.ug; S.open = 0; draw(); return; }
    if (t.closest('[data-utodo]')) { S.todo = !S.todo; draw(); return; }
    const ck = t.closest('[data-uck]'); if (ck) {
      const id = +ck.dataset.uck, on = !isDone(id); setDone(id, on);
      const card = ck.closest('.ur'); card.classList.toggle('udn', on); ck.classList.toggle('uon', on); ck.setAttribute('aria-pressed', on); ck.textContent = on ? '✓' : '';
      const d = D.D.find(e => e[0] === id), it = items.find(i => i.h && i.x === d[8] && i.g === d[2]);
      if (it) { it.m += on ? 1 : -1; const h = body.querySelector(`[data-ugh="${it.x}.${it.g}"] .ucnt`); if (h) h.textContent = `${it.m}/${it.n}`; }
      updHead(); if (C.toast) C.toast(on ? '해금함으로 표시했어요' : '해금 표시를 지웠어요');
      return;
    }
    const op = t.closest('[data-uop]'); if (op) {
      const id = +op.dataset.uop, prev = S.open; S.open = prev === id ? 0 : id;
      [prev, S.open].forEach(k => { if (!k) return; const el = body.querySelector(`.ur[data-uid="${k}"]`); const d = D.D.find(e => e[0] === k); if (el && d) el.outerHTML = row(d); });
      return;
    }
  }
  function onInput(ev) { if (ev.target.matches('[data-uq]')) { S.q = ev.target.value; clearTimeout(qT); qT = setTimeout(() => { S.open = 0; drawList(); }, 120); } }

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jul-css'; css.textContent = `
.jul{--u-sub:var(--sub,#6f6c78);--u-line:#e7e3f3;--u-card:#fff;--u-soft:#f4f2fa;--u-pri:#6d4fe0;--u-ac:#efedff;--u-ok:#16a36a;--u-okb:#effaf4;--u-ink:inherit}
.jul .uhd{display:flex;align-items:center;gap:8px 10px;margin:2px 0 10px;flex-wrap:wrap;line-height:28px}.jul .uhd h2{margin:0;font-size:19px;line-height:28px;white-space:nowrap}.jul .usp{flex:1}
.jul .utot{font-size:13px;font-weight:700;color:var(--u-sub);white-space:nowrap}
.jul .ulc{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 9px 0;border-radius:999px;background:var(--u-soft);color:var(--u-sub);font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jul .ufl{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center}
.jul .ufp{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:30px;line-height:30px;padding:1.5px 12px 0;border-radius:999px;border:1px solid var(--u-line);background:var(--u-card);color:inherit;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jul .ufp.uon{background:var(--u-ac);border-color:#d6cffc;color:var(--u-pri)}.jul .ufp .un2{font-size:11px;color:var(--u-sub);font-weight:700}.jul .ufp.uon .un2{color:var(--u-pri)}.jul .ufp .un2:empty{display:none}
.jul .uq{height:32px;border-radius:999px;border:1px solid var(--u-line);padding:0 14px;font:inherit;font-size:13px;min-width:0;flex:1;max-width:340px;background:var(--u-card);color:inherit;box-sizing:border-box}
.jul .ucnt2{font-size:12px;color:var(--u-sub);white-space:nowrap}
.jul .ugh{display:flex;align-items:center;gap:8px;font-size:15px;margin:16px 0 8px;white-space:nowrap}.jul .ugh .ugs{color:var(--u-pri)}
.jul .ucnt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;min-width:24px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:800;background:var(--u-soft);color:var(--u-sub);font-variant-numeric:tabular-nums}
.jul .ur{background:var(--u-card);border:1px solid var(--u-line);border-radius:12px;margin-bottom:6px;overflow:hidden;content-visibility:auto;contain-intrinsic-size:auto 56px}.jul .ur.udn{background:var(--u-okb)}.jul .ur.uop{box-shadow:0 4px 14px rgba(60,40,140,.12)}
.jul .urw{display:grid;grid-template-columns:26px 28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 12px}
.jul .uck{width:24px;height:24px;border-radius:7px;border:1.5px solid #cfc9e4;background:var(--u-card);color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:1}.jul .uck.uon{background:var(--u-ok);border-color:var(--u-ok)}
.jul .uic{width:28px;height:28px;object-fit:contain;display:block}
.jul .unm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0}
.jul .unm .unn{font-size:14px;line-height:20px;white-space:nowrap;word-break:keep-all;max-width:100%;overflow:hidden;text-overflow:ellipsis}.jul .unm:hover .unn{color:var(--u-pri)}
.jul .usb{font-size:12px;line-height:18px;color:var(--u-sub);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.jul .usb b{font-weight:700;color:inherit}
.jul .ulv{display:flex;gap:4px;align-items:center;justify-content:flex-end;flex-wrap:nowrap}
.jul .upl,.jul .utg{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;font-variant-numeric:tabular-nums}
.jul .upl.un{background:var(--u-ac);color:var(--u-pri)}.jul .upl.ui{background:#fff3e0;color:#a35b00}.jul .upl.ux{background:var(--u-soft);color:var(--u-sub)}
.jul .utg{background:var(--u-soft);color:var(--u-sub)}
.jul .ucd{font-variant-numeric:tabular-nums;white-space:nowrap}
.jul .udt{padding:2px 14px 14px 76px;animation:julIn .2s ease}@keyframes julIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.jul .udt dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 8px;font-size:13px;align-items:center}.jul .udt dt{color:var(--u-sub);white-space:nowrap}.jul .udt dd{margin:0;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.jul .umt{margin:0;font-size:12.5px;color:var(--u-sub);line-height:1.6}
.jul .uch summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--u-pri);white-space:nowrap;padding:4px 0}
.jul .uch ol{list-style:none;margin:6px 0 0;padding:0 0 0 4px;border-left:2px solid var(--u-line)}
.jul .uch li{display:flex;align-items:center;gap:8px;padding:4px 0 4px 12px;font-size:13px;position:relative}.jul .uch li::before{content:'';position:absolute;left:-5px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:var(--u-line)}
.jul .uch li.ucur{font-weight:800}.jul .uch li.ucur::before{background:var(--u-pri)}.jul .uch li.umo{color:var(--u-sub);font-size:12px}
.jul .ucn{white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jul .uem{padding:30px;text-align:center;color:var(--u-sub)}.jul .usen{height:1px}
.jul .uft{margin:14px 2px 4px;font-size:11.5px;color:var(--u-sub)}
@media(max-width:760px){.jul .urw{grid-template-columns:26px 28px minmax(0,1fr);gap:6px 10px}.jul .ulv{grid-column:3;justify-content:flex-start}.jul .udt{padding:2px 12px 12px 12px}.jul .uq{max-width:none}.jul .ufl[role=group]{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.jul .ufl[role=group]::-webkit-scrollbar{display:none}.jul .ufp{flex:none}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jul{--u-sub:var(--sub,#a09cb0);--u-line:#3a3550;--u-card:#24212f;--u-soft:#2e2a3d;--u-pri:#b3a3ff;--u-ac:#2c2750;--u-okb:#1d3329}:root:not([data-theme=light]) .jul .upl.ui{background:#3a2c17;color:#f0b46a}:root:not([data-theme=light]) .jul .uck{border-color:#4a4466}:root:not([data-theme=light]) .jul .ufp.uon{border-color:#4b4380}}
:root[data-theme=dark] .jul{--u-sub:var(--sub,#a09cb0);--u-line:#3a3550;--u-card:#24212f;--u-soft:#2e2a3d;--u-pri:#b3a3ff;--u-ac:#2c2750;--u-okb:#1d3329}:root[data-theme=dark] .jul .upl.ui{background:#3a2c17;color:#f0b46a}:root[data-theme=dark] .jul .uck{border-color:#4a4466}:root[data-theme=dark] .jul .ufp.uon{border-color:#4b4380}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 + 위 1.5px · 숫자만 든 알약(개수 · Lv · IL)은 0 (공통 규칙이 덮지 않게 선택자를 세게) */
.jul .upl.upl,.jul .utg.utg,.jul .ulc.ulc{line-height:22px;padding-top:1.5px;padding-bottom:0}.jul .ulc.ulc{padding-top:.5px} /* 80·90·100·125% 잉크 측정 */.jul .ucnt.ucnt,.jul .upl.un.un,.jul .upl.ui.ui{line-height:22px;padding-top:0;padding-bottom:0}.jul .ufp.ufp{line-height:30px;padding-top:1.5px;padding-bottom:0}
`; document.head.appendChild(css);
  }

  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); done = rd(KEY, {}); if (!done || typeof done !== 'object' || Array.isArray(done)) done = {};
    addCss(); host = el;
    host.innerHTML = '<div class="jul"><div class="ubd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.ubd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    draw();
    if (!D) load().then(draw, draw);
  }
  function unmount() { if (io) { io.disconnect(); io = null; } clearTimeout(qT); if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); } root = body = null; if (host) host.innerHTML = ''; host = null; }
  addEventListener('storage', e => { if (e.key === KEY && root && D) { done = rd(KEY, {}); drawList(); } });
  window.JamUnlock = { mount, unmount, load, _data: () => D };
})();
