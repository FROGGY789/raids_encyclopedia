/* book-coll.js — 🎒 수집 도감: 탈것 · 꼬마 친구 · 오케스트리온
 *
 * 데이터: data/coll/{mount,minion,orch}.json (tools/coll-build.js 가 만듦) · 펼쳐 볼 때만 *-lore.json
 *   E 한 줄 = [id, 이름, 아이콘, 짧은 설명, 해금 아이템 [id, 이름, 아이콘] | 0, 얻는 법 [...], 덤, 이벤트]
 *   얻는 법 = ['g', 길] · ['s', 화폐 id, 개수, (화폐 id, 개수)...] · ['r', 제작 종류 번호, 레벨]
 *   덤: 탈것 = 함께 타는 인원 · 오케스트리온 = [분류 번호, 게임 속 얻는 곳 글]
 *   이벤트: 0 | [이벤트 이름, 근거(q 퀘스트 보상 · s 이벤트 교환 상점 · o 악보 분류/안내)] — 게임 데이터에서 나온 것만 (tools/coll-build.js)
 *   꼬마 친구의 감정 표현 반응은 게임 데이터(Companion 시트)에 이름 붙은 칸이 없어 넣지 않음.
 *
 * ── 붙이는 법 ──
 *   window.JamBookColl.mount(el, ctx) — ctx 는 없어도 됨 ({ base: 데이터 폴더 주소 } 정도만 받음)
 *   window.JamBookColl.unmount()
 *
 * 가진 것 체크: localStorage 'jamkeon.coll' = { m: {id: 1}, c: {...}, o: {...} } · 로그인하면 계정에도 (book.js 의 JamBookSync · 묶음 cm · cc · co)
 * 확장팩 나누기는 게임 데이터(탈것·꼬마 친구·악보 시트)에 확장팩·패치 칸이 없어 넣지 않음.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const KEY = 'jamkeon.coll', UKEY = 'jamkeon.coll.ui';
  const TABS = [['m', 'mount', '🐎', '탈것'], ['c', 'minion', '🐣', '꼬마 친구'], ['o', 'orch', '🎵', '오케스트리온']];
  const SRC = [['', '전체'], ['g', '길 상점'], ['s', '교환'], ['r', '제작'], ['e', '이벤트'], ['-', '안내 없음']];
  const EVG = '기간 한정 이벤트', EVW = { q: '이벤트 퀘스트 보상', s: '이벤트 교환 상점', o: '게임 속 분류 · 안내 글' };
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OWN = [['', '모두'], ['y', '가진 것'], ['n', '안 가진 것']];
  const CHUNK = 80;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const num = n => Number(n).toLocaleString('ko-KR');
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');

  let C = {}, host = null, root = null, body = null, io = null;
  const D = {}, DP = {}, DE = {}, LORE = {}, LP = {};
  let S = { t: 'm', src: '', own: '', g: -1, q: '', open: 0 };
  let OWNED = { m: {}, c: {}, o: {} };
  let shown = 0, cur = [], ownT = 0;

  function readS() {
    const u = rd(UKEY, {}); if (TABS.some(t => t[0] === u.t)) S.t = u.t;
    const o = rd(KEY, {}); OWNED = { m: o.m || {}, c: o.c || {}, o: o.o || {} };
  }
  const saveUI = () => wr(UKEY, { t: S.t });
  let SY = null; const KS = { cm: 'm', cc: 'c', co: 'o' };
  const saveOwn = () => { wr(KEY, OWNED); if (SY) SY.save(); };
  const syTxt = () => SY ? SY.text() : '💾 이 브라우저에만 저장돼요', syNote = () => { const e = body && body.querySelector('[data-sy]'); if (e) e.textContent = syTxt(); };
  const base = () => (C.base || './data/coll/').replace(/\/?$/, '/');
  const tabOf = k => TABS.find(t => t[0] === k);

  /* ---------- 데이터 ---------- */
  function load(k) {
    if (D[k]) return Promise.resolve(D[k]);
    return DP[k] || (DP[k] = fetch(base() + tabOf(k)[1] + '.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { j.E.forEach(e => { e.q = norm([e[1], e[3], e[4] ? e[4][1] : '', k === 'o' ? e[6][1] : '', e[5].map(h => hTxt(j, h)).join(' '), e[7] ? '이벤트 ' + e[7][0] : ''].join(' ')); e.k = srcKinds(e); }); D[k] = j; DE[k] = null; return j; },
        e => { DE[k] = e; DP[k] = null; throw e; }));
  }
  function loadLore(k) {
    if (k === 'o') return Promise.resolve({});
    if (LORE[k]) return Promise.resolve(LORE[k]);
    return LP[k] || (LP[k] = fetch(base() + tabOf(k)[1] + '-lore.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { LORE[k] = j; return j; }, e => { LP[k] = null; throw e; }));
  }
  const srcKinds = e => { const s = new Set(e[5].map(h => h[0])); if (e[7]) s.add('e'); if (!s.size) s.add('-'); return s; };
  const evTitle = v => EVG + (v[0] !== EVG ? ' · ' + v[0] : '');
  function hTxt(j, h) {
    if (h[0] === 'g') return '길 상점 ' + h[1] + '길';
    if (h[0] === 'r') return '제작 ' + (j.J[h[1]] || '');
    const o = []; for (let i = 1; i < h.length; i += 2) o.push((j.C[h[i]] || [''])[0]); return '교환 ' + o.join(' ');
  }

  /* ---------- 그리기 ---------- */
  function filtered() {
    const j = D[S.t]; if (!j) return [];
    const own = OWNED[S.t], q = norm(S.q);
    return j.E.filter(e => (!S.src || e.k.has(S.src)) && (!S.own || (S.own === 'y') === !!own[e[0]]) && (S.t !== 'o' || S.g < 0 || e[6][0] === S.g) && (!q || e.q.includes(q)));
  }
  function howHtml(j, e) {
    if (!e[5].length) return '';
    return e[5].map(h => {
      if (h[0] === 'g') return `<span class="cpl cgl" title="길 상점에서 사요"><b>길 상점</b>${num(h[1])}길</span>`;
      if (h[0] === 'r') return `<span class="cpl crc" title="제작으로 만들어요"><b>제작</b>${esc(j.J[h[1]] || '')}${h[2] ? ' Lv.' + h[2] : ''}</span>`;
      const o = []; for (let i = 1; i < h.length; i += 2) { const c = j.C[h[i]] || ['', 0]; o.push(`<span class="ccu">${c[1] ? `<img loading="lazy" decoding="async" src="${ICO(c[1])}" alt="">` : ''}${esc(c[0])} ×${num(h[i + 1])}</span>`); }
      return `<span class="cpl csp" title="교환 상점에서 바꿔요"><b>교환</b>${o.join('<i>+</i>')}</span>`;
    }).join('');
  }
  function extraHtml(j, e) {
    if (S.t === 'm' && e[6] > 0) return `<span class="cpl cst">${e[6] + 1}인승</span>`;
    if (S.t === 'o') return `<span class="cpl cgp">${esc(j.G[e[6][0]] || '')}</span>`;
    return '';
  }
  const evHtml = e => e[7] ? `<span class="cpl cev" title="${esc(evTitle(e[7]))}">이벤트</span>` : '';
  const ckLabel = (e, own) => `${e[1]} ${own ? '가진 것 표시 지우기' : '가졌어요'}`;
  function row(j, e) {
    const own = !!OWNED[S.t][e[0]], on = S.open === e[0];
    const sub = S.t === 'o' ? e[6][1] : e[3];
    return `<article class="cr${own ? ' cdn' : ''}${on ? ' cop' : ''}" data-cid="${e[0]}">
      <div class="crw"><button type="button" class="cck${own ? ' con' : ''}" data-cck="${e[0]}" aria-pressed="${own}" aria-label="${esc(ckLabel(e, own))}">${own ? '✓' : ''}</button>
      <span class="cic">${e[2] ? `<img loading="lazy" decoding="async" src="${ICO(e[2])}" alt="" width="40" height="40">` : ''}</span>
      <button type="button" class="cnm" data-cop="${e[0]}" aria-expanded="${on}"><span class="cn1"><b title="${esc(e[1])}">${esc(e[1])}</b>${extraHtml(j, e)}${evHtml(e)}</span>${sub ? `<span class="cds">${esc(sub)}</span>` : ''}</button>
      <span class="chw">${howHtml(j, e)}</span></div>
      ${on ? detail(j, e) : ''}</article>`;
  }
  function detail(j, e) {
    const L = LORE[S.t], lo = L && L[e[0]];
    const un = e[4] ? `<div class="cun"><img loading="lazy" decoding="async" src="${ICO(e[4][2])}" alt="" width="28" height="28"><span><small>얻으면 쓰는 아이템</small><b>${esc(e[4][1])}</b></span></div>` : '';
    let txt = '';
    if (S.t === 'o') txt = e[6][1] ? `<p class="clo"><small>게임 속 안내</small>${esc(e[6][1])}</p>` : '';
    else if (lo) txt = `${lo[0] ? `<p class="clo">${esc(lo[0])}</p>` : ''}${lo[1] ? `<p class="ctt">“${esc(lo[1])}”</p>` : ''}`;
    else if (!L) txt = '<p class="clo cmu">설명 불러오는 중…</p>';
    const ev = e[7] ? `<p class="clo cevp"><small>${EVG}</small>${e[7][0] !== EVG ? `<b>${esc(e[7][0])}</b> · ` : ''}${esc(e[7][1].split('').map(w => EVW[w]).filter(Boolean).join(' · '))}</p>` : '';
    const no = e[5].length || e[7] ? '' : '<p class="clo cmu">얻는 법은 게임 데이터로 이어지지 않아 비워 두었어요.</p>';
    return `<div class="cdt">${un}${ev}${txt}${no}</div>`;
  }
  function chips(list, cur, attr) { return list.map(([k, t]) => `<button type="button" class="cfp${cur === k ? ' con' : ''}" data-${attr}="${k}" aria-pressed="${cur === k}">${t}</button>`).join(''); }
  function head() {
    const tabs = TABS.map(([k, , ic, t]) => { const j = D[k], n = j ? j.E.filter(e => OWNED[k][e[0]]).length : 0; return `<button type="button" class="ctb${S.t === k ? ' con' : ''}" data-ctab="${k}" aria-pressed="${S.t === k}"><span>${ic}</span>${t}${j ? `<span class="ctn">${n} / ${j.E.length}</span>` : ''}</button>`; }).join('');
    return `<div class="chd"><h2>🎒 수집 도감</h2><span class="csp0"></span><span class="cnt" data-sy>${syTxt()}</span></div><div class="ctbs" role="tablist" aria-label="수집 종류">${tabs}</div>`;
  }
  function filters() {
    const j = D[S.t];
    const g = S.t === 'o' && j ? `<div class="cfl cfg"><span class="cfk">분류</span>${chips([['-1', '전체'], ...j.G.map((t, i) => [String(i), t])], String(S.g), 'cg')}</div>` : '';
    return `<div class="cfr"><div class="cfl"><span class="cfk">얻는 법</span>${chips(SRC, S.src, 'csrc')}</div><div class="cfl"><span class="cfk">상태</span>${chips(OWN, S.own, 'cown')}</div></div>${g}
      <div class="cfl"><input type="search" class="cq" data-cq placeholder="이름 · 설명 · 아이템 · 화폐로 찾기" value="${esc(S.q)}" aria-label="찾기"><span class="csm" data-csum></span></div>`;
  }
  function sumHtml(L) {
    const j = D[S.t], own = OWNED[S.t], n = j.E.filter(e => own[e[0]]).length;
    return `<b>${n} / ${j.E.length}</b> 가졌어요 · 지금 보이는 ${L.length}개`;
  }
  function draw() {
    if (!body) return;
    const k = S.t;
    if (!D[k]) {
      body.innerHTML = head() + (DE[k] ? `<div class="cem"><b>도감을 못 불러왔어요</b> ${esc(DE[k].message)}</div>` : '<div class="cem">도감 불러오는 중…</div>');
      if (!DE[k]) load(k).then(draw, draw);
      return;
    }
    body.innerHTML = head() + filters() + '<div class="cls" data-clist></div><div class="csn" data-csent></div>';
    const gc = body.querySelector('.cfg .cfp.con'); // 좁은 화면에서 옆으로 밀리는 분류 줄: 고른 칸이 보이게
    if (gc && gc.parentElement.scrollWidth > gc.parentElement.clientWidth) { const p = gc.parentElement; p.scrollLeft += gc.getBoundingClientRect().left - p.getBoundingClientRect().left - 60; }
    drawList();
  }
  function drawList() {
    const el = body && body.querySelector('[data-clist]'); if (!el) return;
    cur = filtered(); shown = 0; el.innerHTML = cur.length ? '' : '<div class="cem">조건에 맞는 것이 없어요</div>';
    const sm = body.querySelector('[data-csum]'); if (sm) sm.innerHTML = sumHtml(cur);
    more();
    watch();
  }
  function more() {
    const el = body && body.querySelector('[data-clist]'); if (!el || shown >= cur.length) return;
    const j = D[S.t], end = Math.min(cur.length, shown + CHUNK);
    el.insertAdjacentHTML('beforeend', cur.slice(shown, end).map(e => row(j, e)).join(''));
    shown = end;
  }
  function watch() {
    if (io) io.disconnect();
    const s = body && body.querySelector('[data-csent]'); if (!s) return;
    if (!('IntersectionObserver' in window)) { while (shown < cur.length) more(); return; }
    io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { more(); if (shown >= cur.length) io.disconnect(); } }, { rootMargin: '600px 0px' });
    io.observe(s);
  }
  function redrawRow(id) {
    const a = body.querySelector(`.cr[data-cid="${id}"]`), j = D[S.t], e = j && j.E.find(x => x[0] === id);
    if (a && e) a.outerHTML = row(j, e);
  }
  function setOwnRow(id, own) {
    const a = body.querySelector(`.cr[data-cid="${id}"]`), j = D[S.t], e = j && j.E.find(x => x[0] === id); if (!a || !e) return;
    a.classList.toggle('cdn', own);
    const b = a.querySelector('[data-cck]'); if (!b) return;
    b.classList.toggle('con', own); b.setAttribute('aria-pressed', own); b.setAttribute('aria-label', ckLabel(e, own)); b.textContent = own ? '✓' : '';
  }
  function refreshCounts() {
    const tb = body.querySelector('.ctbs'); if (tb) tb.outerHTML = head().replace(/^[\s\S]*?(<div class="ctbs")/, '$1');
    const sm = body.querySelector('[data-csum]'); if (sm) sm.innerHTML = sumHtml(cur);
  }

  /* ---------- 손 ---------- */
  function onClick(ev) {
    const t = ev.target;
    const tb = t.closest('[data-ctab]'); if (tb) { if (S.t !== tb.dataset.ctab) { S.t = tb.dataset.ctab; S.g = -1; S.open = 0; saveUI(); draw(); } return; }
    const sr = t.closest('[data-csrc]'); if (sr) { S.src = sr.dataset.csrc; draw(); return; }
    const ow = t.closest('[data-cown]'); if (ow) { S.own = ow.dataset.cown; draw(); return; }
    const g = t.closest('[data-cg]'); if (g) { S.g = +g.dataset.cg; draw(); return; }
    const ck = t.closest('[data-cck]'); if (ck) {
      const id = +ck.dataset.cck, m = OWNED[S.t]; if (m[id]) delete m[id]; else m[id] = 1; saveOwn();
      setOwnRow(id, !!m[id]); // 그 줄만 바꿔서 취소선이 그어지는 게 보이게 (다시 그리지 않음)
      if (S.own) { clearTimeout(ownT); ownT = setTimeout(() => { if (!body) return; const y = host.scrollTop; drawList(); host.scrollTop = y; }, RM() ? 0 : 450); } // 「가진 것/안 가진 것」 보기: 선이 다 그어진 뒤 목록에서 빼기
      refreshCounts(); return;
    }
    const op = t.closest('[data-cop]'); if (op) {
      const id = +op.dataset.cop, prev = S.open; S.open = prev === id ? 0 : id;
      if (prev && prev !== id) redrawRow(prev);
      redrawRow(id);
      if (S.open) { const k = S.t; loadLore(k).then(() => { if (S.t === k && S.open === id) redrawRow(id); }, () => { if (S.t === k && S.open === id) { LORE[k] = LORE[k] || {}; redrawRow(id); } }); }
      return;
    }
  }
  function onInput(ev) { if (ev.target.matches('[data-cq]')) { S.q = ev.target.value; drawList(); } }
  addEventListener('storage', ev => { if (ev.key === KEY && root && root.isConnected) { readS(); draw(); } });

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jcol-css'; css.textContent = `
.jcol{--pri:#6d4fe0;--ac2:#efedff;--acb:#d6cffc;--line:#e7e3f3;--card:#fff;--soft:#f6f5f8;--ok:#16a36a;--okb:#effaf4;--cs:var(--sub,#6f6c78);color:var(--ink,#16151a);font-size:14px}
.jcol *{box-sizing:border-box}
.jcol .chd{display:flex;align-items:center;gap:10px;margin:2px 0 10px}.jcol .chd h2{margin:0;font-size:19px;white-space:nowrap}.jcol .csp0{flex:1}
.jcol .cnt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 9px 0;border-radius:999px;font-size:11.5px;font-weight:700;color:var(--cs);background:var(--soft);white-space:nowrap;word-break:keep-all}
.jcol .ctbs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.jcol .ctb{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:36px;padding:1.5px 14px 0;line-height:34px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:14px;font-weight:800;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jcol .ctb.con{background:var(--ac2);border-color:var(--acb);color:var(--pri)}
.jcol .ctn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:800;background:var(--soft);color:var(--cs);font-variant-numeric:tabular-nums;white-space:nowrap}
.jcol .ctb.con .ctn{background:var(--card);color:var(--pri)}
.jcol .cfl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px}
.jcol .cfk{font-size:12px;font-weight:800;color:var(--cs);white-space:nowrap;margin-right:2px}
.jcol .cfp{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:1.5px 12px 0;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:12.5px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jcol .cfp.con{background:var(--ac2);border-color:var(--acb);color:var(--pri)}
.jcol .cq{height:34px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font:inherit;font-size:13px;flex:1;min-width:200px;max-width:360px;background:var(--card);color:inherit}
.jcol .csm{font-size:12.5px;color:var(--cs);white-space:nowrap}.jcol .csm b{color:inherit;font-variant-numeric:tabular-nums}
.jcol .cfr{display:flex;flex-wrap:wrap;column-gap:18px}.jcol .cls{margin-top:6px;display:grid;grid-template-columns:minmax(0,1fr);column-gap:8px;align-items:start}@media(min-width:1200px){.jcol .cls{grid-template-columns:repeat(2,minmax(0,1fr))}.jcol .cls>.cem{grid-column:1/-1}}
.jcol .cr{background:var(--card);border:1px solid var(--line);border-radius:12px;margin-bottom:6px;overflow:hidden;content-visibility:auto;contain-intrinsic-size:auto 62px}
.jcol .cr.cdn{background:var(--okb)}.jcol .cr.cop{box-shadow:0 4px 14px rgba(60,40,140,.12)}
.jcol .crw{display:grid;grid-template-columns:26px 40px minmax(0,1fr) minmax(0,auto);gap:10px;align-items:center;padding:9px 12px}
.jcol .cck{width:24px;height:24px;border-radius:7px;border:1.5px solid #cfc9e4;background:var(--card);color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:1}.jcol .cck.con{background:var(--ok);border-color:var(--ok)}
.jcol .cic{width:40px;height:40px;border-radius:9px;background:var(--soft);overflow:hidden;display:block}.jcol .cic img{display:block;width:40px;height:40px}
.jcol .cnm{display:flex;flex-direction:column;align-items:flex-start;gap:3px;background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0;width:100%}
.jcol .cn1{display:flex;align-items:center;gap:6px;min-width:0;max-width:100%}
.jcol .cn1 b{font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0;background:linear-gradient(currentColor,currentColor) no-repeat left 0 top 56%/0% 1.5px;transition:background-size .35s ease,color .35s ease}.jcol .cnm:hover .cn1 b{color:var(--pri)}
.jcol .cr.cdn .cn1 b{background-size:100% 1.5px;color:var(--cs)} /* 가진 것: 왼쪽에서 오른쪽으로 그어지는 취소선 (지우면 거꾸로) */
.jcol .cds{font-size:12px;color:var(--cs);line-height:1.45;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden;word-break:keep-all}
.jcol .chw{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;align-items:center;max-width:460px}
.jcol .cpl{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;background:var(--soft);color:var(--cs)}
.jcol .cpl b{font-weight:800}
.jcol .cpl.cgl{background:#fff6e3;color:#8a5a00}.jcol .cpl.csp{background:#eef4ff;color:#2a56a8}.jcol .cpl.crc{background:#ecf8f1;color:#1f7a4c}.jcol .cpl.cno{background:transparent;color:var(--cs);font-weight:600}
.jcol .cpl.cst{background:var(--ac2);color:var(--pri);flex:none}.jcol .cpl.cev{background:#fdecf4;color:#b02a68;flex:none}
.jcol .clo.cevp b{font-weight:800;color:#b02a68}.jcol .cpl.cgp{background:var(--soft);color:var(--cs);flex:none}
.jcol .ccu{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.jcol .ccu img{width:16px;height:16px;margin-top:-1.5px}.jcol .cpl i{font-style:normal;opacity:.6;margin:0 1px}
.jcol .cdt{display:flex;flex-direction:column;gap:8px;padding:2px 14px 14px 88px;animation:jcolIn .2s ease}@keyframes jcolIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.jcol .cun{display:flex;align-items:center;gap:8px}.jcol .cun img{border-radius:6px}.jcol .cun span{display:flex;flex-direction:column}.jcol .cun small{font-size:11px;color:var(--cs)}.jcol .cun b{font-size:13px;white-space:nowrap}
.jcol .clo{margin:0;font-size:13px;line-height:1.65;word-break:keep-all}.jcol .clo small{display:block;font-size:11px;color:var(--cs);margin-bottom:2px}.jcol .clo.cmu{color:var(--cs)}
.jcol .ctt{margin:0;font-size:12.5px;color:var(--cs);font-style:italic}
.jcol .cem{padding:30px;text-align:center;color:var(--cs)}
.jcol .csn{height:1px}
@media(max-width:760px){.jcol .ctbs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.jcol .ctb.ctb{flex-direction:column;height:56px;line-height:20px;gap:2px;padding:1.5px 4px 0}.jcol .ctb>span:first-child{display:none}.jcol .cfg{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-16px;padding-right:16px}.jcol .cfg::-webkit-scrollbar{display:none}.jcol .crw{grid-template-columns:26px 40px minmax(0,1fr);gap:6px 10px}.jcol .chw{grid-column:2/4;justify-content:flex-start;max-width:none}.jcol .cdt{padding-left:14px}.jcol .cq{max-width:none}.jcol .chd{flex-wrap:wrap}.jcol .ctb{padding:1.5px 10px 0;font-size:13px}}
@media(prefers-reduced-motion:reduce){.jcol .cdt{animation:none}.jcol .cn1 b{transition:none}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jcol{--line:#3a3550;--card:#24212f;--soft:#2d2a3a;--ac2:#2c2750;--acb:#4a3f8a;--pri:#b9a8ff;--okb:#1d3329;--cs:var(--sub,#a9a4b8);color:var(--ink,#ece9f5)}:root:not([data-theme=light]) .jcol .cpl.cgl{background:#3a2f17;color:#f0c46a}:root:not([data-theme=light]) .jcol .cpl.csp{background:#1f2a44;color:#9cbcff}:root:not([data-theme=light]) .jcol .cpl.crc{background:#1b3328;color:#8fdcb2}:root:not([data-theme=light]) .jcol .cpl.cno{background:transparent}:root:not([data-theme=light]) .jcol .cck{border-color:#4d4766}:root:not([data-theme=light]) .jcol .cpl.cev{background:#3a1f2d;color:#f5a6c8}:root:not([data-theme=light]) .jcol .clo.cevp b{color:#f5a6c8}}
:root[data-theme=dark] .jcol{--line:#3a3550;--card:#24212f;--soft:#2d2a3a;--ac2:#2c2750;--acb:#4a3f8a;--pri:#b9a8ff;--okb:#1d3329;--cs:var(--sub,#a9a4b8);color:var(--ink,#ece9f5)}:root[data-theme=dark] .jcol .cpl.cgl{background:#3a2f17;color:#f0c46a}:root[data-theme=dark] .jcol .cpl.csp{background:#1f2a44;color:#9cbcff}:root[data-theme=dark] .jcol .cpl.crc{background:#1b3328;color:#8fdcb2}:root[data-theme=dark] .jcol .cpl.cno{background:transparent}:root[data-theme=dark] .jcol .cck{border-color:#4d4766}:root[data-theme=dark] .jcol .cpl.cev{background:#3a1f2d;color:#f5a6c8}:root[data-theme=dark] .jcol .clo.cevp b{color:#f5a6c8}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 + 위 1.5px (숫자만 든 알약은 0) — 공통 규칙이 덮지 않게 선택자를 세게 */
.jcol .cpl.cpl,.jcol .cnt.cnt{height:22px;line-height:22px;padding-top:.5px;padding-bottom:0}.jcol .cfp.cfp{padding-top:.5px;padding-bottom:0} /* 80·90·100·125% 잉크 측정 */.jcol .ctn.ctn{height:22px;line-height:22px;padding-top:0;padding-bottom:0}
`; document.head.appendChild(css);
  }

  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readS(); addCss(); host = el;
    host.innerHTML = '<div class="jcol"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    draw();
    SY = window.JamBookSync ? window.JamBookSync('coll', Object.keys(KS), () => Object.fromEntries(Object.entries(KS).map(([k, t]) => [k, Object.keys(OWNED[t])])), o => { Object.entries(KS).forEach(([k, t]) => { OWNED[t] = Object.fromEntries((o[k] || []).map(i => [i, 1])); }); wr(KEY, OWNED); if (body) { const y = host.scrollTop, q = document.activeElement && document.activeElement.matches('[data-cq]'); if (q) { drawList(); refreshCounts(); } else draw(); host.scrollTop = y; } }, syNote) : null; syNote();
    TABS.forEach(([k]) => { if (k !== S.t) load(k).then(() => { if (root && root.isConnected) refreshCounts(); }, () => {}); }); // 다른 탭 개수도 보이게
  }
  function unmount() { if (SY) SY.stop(); SY = null; clearTimeout(ownT); if (io) io.disconnect(); io = null; if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); } root = body = null; }
  window.JamBookColl = { mount, unmount, load, _data: k => D[k] };
})();
