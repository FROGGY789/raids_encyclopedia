/* book-coll.js — 🎒 수집 도감: 탈것 · 꼬마 친구 · 오케스트리온
 *
 * 데이터: data/coll/{mount,minion,orch}.json (tools/coll-build.js 가 만듦) · 펼쳐 볼 때만 *-lore.json
 *   E 한 줄 = [id, 이름, 아이콘, 짧은 설명, 해금 아이템 [id, 이름, 아이콘] | 0, 얻는 법 [...], 덤, 이벤트]
 *   얻는 법 = ['g', 길] · ['s', 화폐 id, 개수, (화폐 id, 개수)...] · ['r', 제작 종류 번호, 레벨]
 *   덤: 탈것 = 함께 타는 인원 · 오케스트리온 = [분류 번호, 게임 속 얻는 곳 글]
 *   이벤트: 0 | [이벤트 이름, 근거(q 퀘스트 보상 · s 이벤트 교환 상점 · o 악보 분류/안내)] — 게임 데이터에서 나온 것만 (tools/coll-build.js)
 *     k = 한국 서버에서 열린 콜라보 이벤트
 *   얻는 법에는 tools/coll-src.js 가 [갈래, 글 번호…] 도 더함 (글 = j.T · 갈래 = 아래 KD) — 임무 · 퀘스트 · 업적 · 상자 · 탐험 · 크리스탈샵 …
 *   E[8] 우호부족 = [부족, 등급 번호 | 0, 등급 이름 | 맹우 퀘스트 이름]
 * 위치: data/coll/where.json (줄을 펼칠 때 한 번만) — 얻는 법 순번마다 [자리 번호, 더 있는 곳 수] · [[퀘스트마다 자리 번호]] · '덧말'
 *   꼬마 친구의 감정 표현 반응은 게임 데이터(Companion 시트)에 이름 붙은 칸이 없어 넣지 않음.
 *
 * ── 붙이는 법 ──
 *   window.JamBookColl.mount(el, ctx) — ctx 는 없어도 됨 ({ base: 데이터 폴더 주소 } 정도만 받음)
 *   window.JamBookColl.unmount()
 *
 * 가진 것 체크: localStorage 'jamkeon.coll' = { m: {id: 1}, c: {...}, o: {...} } · 로그인하면 계정에도 (book.js 의 JamBookSync · 묶음 cm · cc · co)
 * 「내 목표」: 탈것 localStorage 'jamkeon.coll.goal' · 꼬마 친구 'jamkeon.coll.goal.c' = [번호] · 계정 묶음 cg · cf (서버가 알 때만 보냄 — 모르면 이 브라우저에만)
 * 탈것 · 꼬마 친구 화면은 book-mount.js (그 탭을 열 때 받음 · 못 받으면 아래 목록으로 보여 줌)
 * 확장팩 나누기는 게임 데이터(탈것·꼬마 친구·악보 시트)에 확장팩·패치 칸이 없어 넣지 않음.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const KEY = 'jamkeon.coll', UKEY = 'jamkeon.coll.ui', GKEY = { m: 'jamkeon.coll.goal', c: 'jamkeon.coll.goal.c' }, GSY = { cg: 'm', cf: 'c' };
  const TABS = [['m', 'mount', '🐎', '탈것'], ['c', 'minion', '🐣', '꼬마 친구'], ['o', 'orch', '🎵', '오케스트리온']];
  const SRC = [['', '전체'], ['g', '길 상점'], ['s', '교환'], ['t', '우호부족'], ['r', '제작'], ['D', '던전 · 토벌'], ['q', '퀘스트'], ['a', '업적'], ['X', '탐험 · 상자'], ['v', 'PvP'], ['P', '유료 · 특전'], ['e', '이벤트'], ['-', '안내 없음']];
  // 얻는 법 갈래 → [라벨, 거르기 묶음(= 알약 색)]
  const KD = { id: ['던전', 'D'], it: ['토벌전', 'D'], ir: ['레이드', 'D'], io: ['임무', 'D'], dd: ['딥 던전', 'D'], q: ['퀘스트', 'q'], a: ['업적', 'a'], fo: ['특수 필드', 'X'], tm: ['보물지도', 'X'], ve: ['집사 탐험', 'X'], vo: ['잠수함 탐사', 'X'],
    ga: ['채집', 'X'], fa: ['돌발 임무', 'X'], is: ['무인도', 'X'], co: ['우주 개척', 'X'], sk: ['창천 거리', 'X'], bx: ['상자', 'X'], pv: ['PvP', 'v'], sh: ['유료', 'P'], pc: ['PC방', 'P'], pe: ['행사', 'e'], sp: ['특전', 'P'], py: ['유료 · 이벤트', 'P'], wt: ['함께 얻음', 'X'] };
  const EVG = '기간 한정 이벤트', EVW = { q: '이벤트 퀘스트 보상', s: '이벤트 교환 상점', o: '게임 속 분류 · 안내 글', k: '한국 서버에서 열린 행사' };
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const OWN = [['', '모두'], ['y', '가진 것'], ['n', '안 가진 것']];
  const CHUNK = 80;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const num = n => Number(n).toLocaleString('ko-KR');
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');

  let C = {}, host = null, root = null, body = null, io = null;
  const D = {}, DP = {}, DE = {}, LORE = {}, LP = {}; let WH = null, whP = null; // WH = 위치 표 (펼칠 때 받음)
  let whBad = false;
  let S = { t: 'm', src: '', own: '', g: -1, q: '', open: 0, pl: 0 }; // pl = 펼친 줄에서 지도에 보이는 자리
  let OWNED = { m: {}, c: {}, o: {} }, GOAL = { m: {}, c: {} };
  let shown = 0, cur = [], ownT = 0;

  function readS() {
    const u = rd(UKEY, {}); if (TABS.some(t => t[0] === u.t)) S.t = u.t;
    const o = rd(KEY, {}); OWNED = { m: o.m || {}, c: o.c || {}, o: o.o || {} };
    for (const k in GKEY) { const g = rd(GKEY[k], []); GOAL[k] = Object.fromEntries((Array.isArray(g) ? g : []).filter(i => Number.isInteger(i) && i > 0).map(i => [i, 1])); }
  }
  const saveUI = () => wr(UKEY, { t: S.t });
  let SY = null; const KS = { cm: 'm', cc: 'c', co: 'o' };
  const saveOwn = () => { wr(KEY, OWNED); if (SY) SY.save(); };
  const wrGoal = k => wr(GKEY[k], Object.keys(GOAL[k]).map(Number));
  const syTxt = () => SY ? SY.text() : '💾 이 브라우저에만 저장돼요', syNote = () => { const e = body && body.querySelector('[data-sy]'); if (e) e.textContent = syTxt(); };
  const base = () => (C.base || './data/coll/').replace(/\/?$/, '/');
  const tabOf = k => TABS.find(t => t[0] === k);

  /* ---------- 데이터 ---------- */
  function load(k) {
    if (D[k]) return Promise.resolve(D[k]);
    return DP[k] || (DP[k] = fetch(base() + tabOf(k)[1] + '.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { j.E.forEach(e => { e.q = norm([e[1], e[3], e[4] ? e[4][1] : '', k === 'o' ? e[6][1] : '', e[5].map(h => hTxt(j, h)).join(' '), e[7] ? '이벤트 ' + e[7][0] : '', e[8] ? '우호부족 ' + trTxt(e[8]) : ''].join(' ')); e.k = srcKinds(e); }); D[k] = j; DE[k] = null; return j; },
        e => { DE[k] = e; DP[k] = null; throw e; }));
  }
  function loadLore(k) {
    if (k === 'o') return Promise.resolve({});
    if (LORE[k]) return Promise.resolve(LORE[k]);
    return LP[k] || (LP[k] = fetch(base() + tabOf(k)[1] + '-lore.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => { LORE[k] = j; return j; }, e => { LP[k] = null; throw e; }));
  }
  function loadWhere() { return WH ? Promise.resolve(WH) : whP || (whP = fetch(base() + 'where.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(j => (WH = j), e => { whP = null; throw e; })); }
  const srcKinds = e => { const s = new Set(e[5].map(h => KD[h[0]] ? KD[h[0]][1] : h[0])); if (e[7]) s.add('e'); if (e[8]) s.add('t'); if (!s.size) s.add('-'); return s; };
  const evTitle = v => EVG + (v[0] !== EVG ? ' · ' + v[0] : '');
  const trTxt = t => { const n = t[0] + (/족$/.test(t[0]) ? '' : '족'); return t[1] ? `${n} 우호도 ${t[2] === '맹우' ? '' : t[1] + '단계 '}「${t[2]}」부터` : t[2] ? `${n} 맹우 퀘스트 「${t[2]}」 뒤` : `${n} 상점`; };
  const names = (j, h) => h.slice(1).map(i => j.T[i]);
  function hTxt(j, h) {
    if (KD[h[0]]) return KD[h[0]][0] + ' ' + names(j, h).join(' ');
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
  function pill(j, h, full) {
    if (h[0] === 'g') return `<span class="cpl cgl" title="길 상점에서 사요"><b>길 상점</b><span class="cpt">${num(h[1])}길</span></span>`;
    if (h[0] === 'r') return `<span class="cpl crc" title="제작으로 만들어요"><b>제작</b><span class="cpt">${esc(j.J[h[1]] || '')}${h[2] ? ' Lv.' + h[2] : ''}</span></span>`;
    if (KD[h[0]]) {
      const [t, g] = KD[h[0]], L = names(j, h);
      return `<span class="cpl k${g}"${L.length ? ` title="${esc(t + ' · ' + L.join(' · '))}"` : ''}><b>${t}</b>${L.length && !full ? `<span class="cpt">${esc(L[0])}</span>${L.length > 1 ? `<span class="cpn">외 ${L.length - 1}</span>` : ''}` : ''}</span>`;
    }
    const o = []; for (let i = 1; i < h.length; i += 2) { const c = j.C[h[i]] || ['', 0]; o.push(`<span class="ccu">${c[1] ? `<img loading="lazy" decoding="async" src="${ICO(c[1])}" alt="">` : ''}<span class="cpt">${esc(c[0])}</span> ×${num(h[i + 1])}</span>`); }
    return `<span class="cpl csp" title="교환 상점에서 바꿔요"><b>교환</b>${o.join('<i>+</i>')}</span>`;
  }
  const trHtml = e => e[8] ? `<span class="cpl cfr0" title="우호부족 상점에서 살 수 있어요">🤝 <span class="cpt">${esc(trTxt(e[8]))}</span></span>` : '';
  const MAXP = 3; // 목록 줄에는 셋까지 · 나머지는 펼친 곳에
  function howHtml(j, e) {
    const n = e[5].length, m = MAXP - (e[8] ? 1 : 0), L = n > m ? e[5].slice(0, m) : e[5];
    return trHtml(e) + L.map(h => pill(j, h)).join('') + (n > m ? `<span class="cpl cmo" title="줄을 누르면 모두 볼 수 있어요">+${n - m}</span>` : '');
  }
  /* 펼친 곳: 얻는 법마다 한 줄 + 위치가 있으면 📍 단추 → 아래 지도 */
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m, pc = (v, sf) => (v - 1) * sf / 100 / 41 * 100;
  function mapHtml(p, ar) {
    const z = WH.Z[p[1]], AR = ar || (matchMedia('(max-width:760px)').matches ? 1.35 : 2.1), sx = 62, sy = sx / AR, cl = (v, hi) => Math.min(Math.max(v, 0), hi), f = v => v.toFixed(2) + '%';
    const x = pc(p[2], z[2]), y = pc(p[3], z[2]), x0 = cl(x - sx / 2, 100 - sx), y0 = cl(y - sy / 2, 100 - sy), v = [x0, y0, sx, sy].map(n => n.toFixed(3)).join(','), k = 'coll|' + z[1] + '|' + v, MZ = window.JamMapZoom;
    return `<div class="cmap jmz${MZ ? MZ.cls(k) : ''}" data-k="${esc(k)}" data-v="${v}" style="aspect-ratio:${AR}"><div class="jmz-l" style="${MZ ? MZ.sty(k) : ''}"><img src="${MAPURL(z[1])}" alt="${esc(z[0])} 지도" decoding="async" style="width:${f(1e4 / sx)};left:${f(-x0 / sx * 100)};top:${f(-y0 / sy * 100)}"><span class="cpin" style="left:${f((x - x0) / sx * 100)};top:${f((y - y0) / sy * 100)}"><i></i><b>${esc(p[0])}</b></span></div><span class="cmz">${esc(z[0])}</span><button type="button" class="jmz-0">원래 크기</button></div>`;
  }
  function howFull(j, e) {
    if (!e[5].length && !e[8]) return '';
    const w = (WH && WH[S.t][e[0]]) || {}, pl = [], at = (p, more, pre) => { const a = WH.P[p], i = pl.push(a) - 1; return `<button type="button" class="cwb${S.pl === i ? ' con' : ''}" data-cpl="${i}" aria-pressed="${S.pl === i}">📍 <span>${pre ? esc(pre) + ' · ' : ''}<b>${esc(a[0])}</b> · ${esc(WH.Z[a[1]][0])} <em>X ${a[2]} · Y ${a[3]}</em>${more ? ` · 외 ${more}곳` : ''}${a[4] ? ' · 행사 때만' : ''}</span></button>`; };
    const rows = e[5].map((h, i) => {
      const x = w[i], L = KD[h[0]] ? names(j, h) : []; let sub = '';
      if (typeof x === 'string') sub = `<span class="cwn">${KD[h[0]] ? esc(x).replace(/\n/g, '<br>') : '📍 ' + esc(x)}</span>`;
      else if (x && Array.isArray(x[0])) sub = x[0].map((p, q) => p >= 0 ? at(p, 0, h[0] === 'q' && L.length > 1 ? L[q] : '') : '').join('');
      else if (x) sub = at(x[0], x[1]);
      return `<li>${pill(j, h, 1)}${L.length ? `<span class="cwt">${esc(L.join(' · '))}</span>` : ''}${sub}</li>`;
    }).join('');
    const p = pl[S.pl] || pl[0];
    return `<div class="chf"><small>얻는 법</small><ul>${e[8] ? `<li>${trHtml(e)}</li>` : ''}${rows}</ul>${!WH ? (WH === null && !whBad ? '<p class="clo cmu">위치 불러오는 중…</p>' : '') : ''}</div>${WH && p ? mapHtml(p) : ''}`;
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
    const no = e[5].length || e[7] ? '' : '<p class="clo cmu">얻는 법을 아직 확인하지 못했어요.</p>';
    const h = howFull(j, e), mp = h.includes('class="cmap'), tx = txt || no ? `<div class="cdx">${txt}${no}</div>` : '';
    return `<div class="cdt${mp ? ' cdm' : ''}">${un}${ev}${h}${tx}</div>`; // 지도가 있으면 넓은 화면에서 왼쪽 글 · 오른쪽 지도
  }
  function chips(list, cur, attr) { return list.map(([k, t]) => `<button type="button" class="cfp${cur === k ? ' con' : ''}" data-${attr}="${k}" aria-pressed="${cur === k}">${t}</button>`).join(''); }
  function head() {
    const tabs = TABS.map(([k, , ic, t]) => { const j = D[k], n = j ? j.E.filter(e => OWNED[k][e[0]]).length : 0; return `<button type="button" class="ctb${S.t === k ? ' con' : ''}" data-ctab="${k}" aria-pressed="${S.t === k}"><span>${ic}</span>${t}${j ? `<span class="ctn">${n} / ${j.E.length}</span>` : ''}</button>`; }).join('');
    return `<div class="chd"><h2>🎒 수집 도감</h2><span class="csp0"></span><span class="cnt" data-sy>${syTxt()}</span></div><div class="ctbs" role="tablist" aria-label="수집 종류">${tabs}</div>`;
  }
  function filters() {
    const j = D[S.t];
    const g = S.t === 'o' && j ? `<div class="cfl cfg"><span class="cfk">분류</span>${chips([['-1', '전체'], ...j.G.map((t, i) => [String(i), t])], String(S.g), 'cg')}</div>` : '';
    return `<div class="cfr"><div class="cfl cfg"><span class="cfk">얻는 법</span>${chips(SRC.filter(x => !x[0] || !j || x[0] === S.src || j.E.some(e => e.k.has(x[0]))), S.src, 'csrc')}</div><div class="cfl"><span class="cfk">상태</span>${chips(OWN, S.own, 'cown')}</div></div>${g}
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
    if (openAt()) return;
    const big = GKEY[k] && !MTX; body.setAttribute('aria-live', big ? 'off' : 'polite');
    if (big) { drawMt(k); return; }
    offMt(); body.innerHTML = head() + filters() + '<div class="cls" data-clist></div><div class="csn" data-csent></div>';
    for (const gc of body.querySelectorAll('.cfg .cfp.con')) // 좁은 화면에서 옆으로 밀리는 줄: 고른 칸이 보이게
    if (gc.parentElement.scrollWidth > gc.parentElement.clientWidth) { const p = gc.parentElement; p.scrollLeft += gc.getBoundingClientRect().left - p.getBoundingClientRect().left - 60; }
    drawList();
  }
  /* 탈것 · 꼬마 친구: 따로 받은 화면(book-mount.js)에 맡김 — 못 받으면 MTX = 1 → 예전 목록 */
  let MTX = 0, mtP = null, mtOn = ''; // mtOn = 지금 떠 있는 종류
  const mtFile = () => window.JamBookMount ? Promise.resolve() : mtP || (mtP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book-mount.js?v=' + VER; s.onload = () => window.JamBookMount ? ok() : no(); s.onerror = no; document.head.appendChild(s); }).catch(e => { mtP = null; throw e; }));
  const offMt = () => { if (mtOn) { mtOn = ''; window.JamBookMount.unmount(); } };
  const mtX = k => ({ kd: tabOf(k)[1], j: D[k], VER, base, ICO, esc, num, norm, RM, KD, SRC, OWN, EVW, evTitle, trTxt, names, mapHtml, loadLore: () => loadLore(k), loadWhere, lore: () => LORE[k], where: () => WH && { Z: WH.Z, P: WH.P, m: WH[k] }, own: () => OWNED[k], goal: () => GOAL[k],
    set: (id, on) => { if (on) OWNED[k][id] = 1; else delete OWNED[k][id]; saveOwn(); refreshCounts(); },
    setGoal: (id, on) => { if (on) GOAL[k][id] = 1; else delete GOAL[k][id]; wrGoal(k); if (SY) SY.save(); },
    goalTxt: () => SY && SY.state() !== 'lo' && !SY.knows(k === 'm' ? 'cg' : 'cf') ? '목표는 이 브라우저에만 저장돼요' : '' });
  function drawMt(k, id) {
    if (mtOn && mtOn !== k) offMt(); if (mtOn && body.querySelector('[data-cmt]')) { refreshCounts(); window.JamBookMount.refresh(); if (id) window.JamBookMount.openId(id); return; }
    body.innerHTML = head() + '<div data-cmt><div class="cem">도감 불러오는 중…</div></div>'; const el = body.querySelector('[data-cmt]');
    mtFile().then(() => { if (!body || !el.isConnected) return; mtOn = k; return window.JamBookMount.mount(el, mtX(k)).then(() => { if (id && el.isConnected) window.JamBookMount.openId(id); }); }).catch(() => { if (!body || !el.isConnected) return; mtOn = ''; MTX = 1; draw(); });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'book' || o.tab !== 'coll' || !body) return false; window.JamOpenAt = null;
    if (TABS.some(t => t[0] === o.t)) S.t = o.t; if (!o.id) { draw(); return true; }
    const k = S.t, id = +o.id; Object.assign(S, { src: '', own: '', g: -1, q: '', open: 0, pl: 0 });
    load(k).then(() => { if (!body || S.t !== k) return; if (GKEY[k] && !MTX) { body.setAttribute('aria-live', 'off'); drawMt(k, id); return; } draw(); let e; while (!(e = body.querySelector(`[data-cop="${id}"]`)) && shown < cur.length) more(); if (e) { e.click(); const r = body.querySelector(`.cr[data-cid="${id}"]`); if (r) window.JamHub.flash(r); } }, () => draw());
    return true;
  }
  addEventListener('jam:openat', openAt);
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
    if (!body) return; const tb = body.querySelector('.ctbs'); if (tb) tb.outerHTML = head().replace(/^[\s\S]*?(<div class="ctbs")/, '$1');
    const sm = body.querySelector('[data-csum]'); if (sm) sm.innerHTML = sumHtml(cur);
  }

  /* ---------- 손 ---------- */
  function onClick(ev) {
    const t = ev.target;
    const tb = t.closest('[data-ctab]'); if (!tb && t.closest('.jmq')) return; if (tb) { if (S.t !== tb.dataset.ctab) { offMt(); S.t = tb.dataset.ctab; S.g = -1; S.open = 0; saveUI(); draw(); } return; }
    const sr = t.closest('[data-csrc]'); if (sr) { S.src = sr.dataset.csrc; draw(); return; }
    const ow = t.closest('[data-cown]'); if (ow) { S.own = ow.dataset.cown; draw(); return; }
    const g = t.closest('[data-cg]'); if (g) { S.g = +g.dataset.cg; draw(); return; }
    const ck = t.closest('[data-cck]'); if (ck) {
      const id = +ck.dataset.cck, m = OWNED[S.t]; if (m[id]) delete m[id]; else m[id] = 1; saveOwn();
      setOwnRow(id, !!m[id]); // 그 줄만 바꿔서 취소선이 그어지는 게 보이게 (다시 그리지 않음)
      if (S.own) { clearTimeout(ownT); ownT = setTimeout(() => { if (!body) return; const y = host.scrollTop; drawList(); host.scrollTop = y; }, RM() ? 0 : 450); } // 「가진 것/안 가진 것」 보기: 선이 다 그어진 뒤 목록에서 빼기
      refreshCounts(); return;
    }
    const wb = t.closest('[data-cpl]'); if (wb) { S.pl = +wb.dataset.cpl; redrawRow(S.open); const b = body.querySelector(`[data-cpl="${S.pl}"]`); if (b) b.focus({ preventScroll: true }); return; }
    const op = t.closest('[data-cop]'); if (op) {
      const id = +op.dataset.cop, prev = S.open; S.open = prev === id ? 0 : id; S.pl = 0;
      if (prev && prev !== id) redrawRow(prev);
      redrawRow(id);
      if (S.open) { const k = S.t; loadLore(k).then(() => { if (S.t === k && S.open === id) redrawRow(id); }, () => { if (S.t === k && S.open === id) { LORE[k] = LORE[k] || {}; redrawRow(id); } });
        if (!WH) loadWhere().then(() => { whBad = false; }, () => { whBad = true; }).then(() => { if (S.t === k && S.open === id) redrawRow(id); }); }
      return;
    }
  }
  function onInput(ev) { if (ev.target.matches('[data-cq]')) { S.q = ev.target.value; drawList(); } }
  addEventListener('storage', ev => { if ((ev.key === KEY || ev.key === GKEY) && root && root.isConnected) { readS(); draw(); } });

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jcol-css'; css.textContent = `
.jcol{--pri:#6d4fe0;--ac2:#efedff;--acb:#d6cffc;--line:#e7e3f3;--card:#fff;--soft:#f6f5f8;--ok:#16a36a;--okb:#effaf4;--cs:var(--sub,#6f6c78);color:var(--ink,#16151a);font-size:14px}
.jcol *{box-sizing:border-box}
.jcol .chd{display:flex;align-items:center;gap:10px;margin:2px 0 10px}.jcol .chd h2{margin:0;font-size:19px;white-space:nowrap}.jcol .csp0{flex:1}
.jcol .cnt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:var(--cs);background:var(--soft);white-space:nowrap;word-break:keep-all}
.jcol .ctbs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.jcol .ctb{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:36px;padding:0 14px;line-height:34px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:14px;font-weight:800;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jcol .ctb.con{background:var(--ac2);border-color:var(--acb);color:var(--pri)}
.jcol .ctn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:800;background:var(--soft);color:var(--cs);font-variant-numeric:tabular-nums;white-space:nowrap}
.jcol .ctb.con .ctn{background:var(--card);color:var(--pri)}
.jcol .cfl{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px}
.jcol .cfk{font-size:12px;font-weight:800;color:var(--cs);white-space:nowrap;margin-right:2px}
.jcol .cfp{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:12.5px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jcol .cfp.con{background:var(--ac2);border-color:var(--acb);color:var(--pri)}
.jcol .cq{height:34px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font:inherit;font-size:13px;flex:1;min-width:200px;max-width:360px;background:var(--card);color:inherit}
.jcol .csm{font-size:12.5px;color:var(--cs);white-space:nowrap}.jcol .csm b{color:inherit;font-variant-numeric:tabular-nums}
.jcol .cfr{display:flex;flex-wrap:wrap;column-gap:18px}.jcol .cls{margin-top:6px;display:grid;grid-template-columns:minmax(0,1fr);column-gap:8px;align-items:start}@media(min-width:1200px){.jcol .cls{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row dense}.jcol .cr.cop{grid-column:1/-1} /* 펼친 줄은 두 칸을 다 써서 옆이 비지 않게 */.jcol .cdt.cdm{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);grid-template-rows:repeat(3,auto) 1fr;column-gap:20px;align-items:start}.jcol .cdm>*{grid-column:1}.jcol .cdm>.cmap{grid-column:2;grid-row:1/span 4}.jcol .cls>.cem{grid-column:1/-1}}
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
.jcol .cpl{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;background:var(--soft);color:var(--cs)}
.jcol .cpl b{font-weight:800}
.jcol .cpl.cgl{background:#fff6e3;color:#8a5a00}.jcol .cpl.csp{background:#eef4ff;color:#2a56a8}.jcol .cpl.crc{background:#ecf8f1;color:#1f7a4c}.jcol .cpl.cno{background:transparent;color:var(--cs);font-weight:600}
.jcol .cpl.cst{background:var(--ac2);color:var(--pri);flex:none}.jcol .cpl.cev{background:#fdecf4;color:#b02a68;flex:none}
.jcol .clo.cevp b{font-weight:800;color:#b02a68}.jcol .cpl.cgp{background:var(--soft);color:var(--cs);flex:none}
.jcol .ccu{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.jcol .ccu img{width:16px;height:16px;margin-top:-1.5px}.jcol .cpl i{font-style:normal;opacity:.6;margin:0 1px}
.jcol .cdt{display:flex;flex-direction:column;gap:8px;padding:2px 14px 14px 88px;animation:jcolIn .2s ease}@keyframes jcolIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.jcol .cun{display:flex;align-items:center;gap:8px}.jcol .cun img{border-radius:6px}.jcol .cun span{display:flex;flex-direction:column}.jcol .cun small{font-size:11px;color:var(--cs)}.jcol .cun b{font-size:13px;white-space:nowrap}
.jcol .clo{margin:0;font-size:13px;line-height:1.65;word-break:keep-all}.jcol .clo small{display:block;font-size:11px;color:var(--cs);margin-bottom:2px}.jcol .clo.cmu{color:var(--cs)}
.jcol .ctt{margin:0;font-size:12.5px;color:var(--cs);font-style:italic}
.jcol .cpl.kD{background:#efedff;color:#5438c4}.jcol .cpl.kq{background:#e6f3fb;color:#17618f}.jcol .cpl.ka{background:#fbf1d9;color:#7d5a08}.jcol .cpl.kX{background:#eaf3ea;color:#35683c}.jcol .cpl.kv{background:#fdeceb;color:#a83a34}.jcol .cpl.kP{background:#f3eef8;color:#6b4a8c}.jcol .cpl.ke{background:#fdecf4;color:#b02a68}.jcol .cpl.cfr0{background:#dff3ee;color:#0b655a}
.jcol .chw .cpl{max-width:100%;min-width:0;overflow:hidden}.jcol .cpl>b,.jcol .cpn,.jcol .cpl>i,.jcol .ccu img{flex:none}.jcol .cpt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jcol .ccu{min-width:0}.jcol .cpn{opacity:.8}
.jcol .cdx{display:flex;flex-direction:column;gap:6px}
.jcol .chf{display:flex;flex-direction:column;gap:7px}.jcol .chf>small{font-size:11px;color:var(--cs)}.jcol .chf ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}.jcol .chf li{display:flex;flex-wrap:wrap;align-items:center;gap:5px 8px;min-width:0}
.jcol .cwt{font-size:13px;line-height:22px;word-break:keep-all;min-width:0}.jcol .cwn{font-size:12.5px;line-height:20px;color:var(--cs);word-break:keep-all}
.jcol .cwb{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:5px;max-width:100%;min-height:28px;padding:2.5px 11px 3.5px;border-radius:14px;border:1px solid var(--line);background:var(--card);font-size:12.5px;line-height:20px;cursor:pointer;word-break:keep-all}.jcol .cwb b{font-weight:800}.jcol .cwb em{font-style:normal;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--cs)}.jcol .cwb.con{border-color:var(--acb);background:var(--ac2)}.jcol .cwb:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jcol .cmap{position:relative;width:100%;min-height:230px;border-radius:12px;overflow:hidden;background:#e9e3d4;margin-top:3px}.jcol .cmap img{position:absolute;max-width:none;height:auto}
.jcol .cpin{position:absolute;width:0;height:0;scale:calc(1/var(--z,1));z-index:2;pointer-events:none}.jcol .cpin i{position:absolute;left:-10px;top:-10px;width:20px;height:20px;box-sizing:border-box;border-radius:50%;background:#e0442f;border:3px solid #fff;box-shadow:0 0 0 6px #e0442f40,0 2px 6px #0006}
.jcol .cpin b{position:absolute;top:18px;left:0;transform:translateX(-50%);display:block;box-sizing:border-box;height:22px;line-height:22px;padding:0 9px;border-radius:999px;background:#221d3d;color:#fff;font-size:11.5px;font-weight:800;white-space:nowrap}
.jcol .cmz.cmz{position:absolute;left:8px;top:8px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:.5px 9px 0;border-radius:999px;background:#fff;color:#221d3d;font-size:11.5px;font-weight:800;white-space:nowrap;box-shadow:0 1px 4px #0003}
.jcol .cem{padding:30px;text-align:center;color:var(--cs)}
.jcol .csn{height:1px}
@media(max-width:760px){.jcol .ctbs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.jcol .ctb.ctb{flex-direction:column;height:56px;line-height:20px;gap:2px;padding:1.5px 4px 0}.jcol .ctb>span:first-child{display:none}.jcol .cfg{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-16px;padding-right:16px}.jcol .cfg::-webkit-scrollbar{display:none}.jcol .crw{grid-template-columns:26px 40px minmax(0,1fr);gap:6px 10px}.jcol .chw{grid-column:2/4;justify-content:flex-start;max-width:none}.jcol .cdt{padding-left:14px}.jcol .cq{max-width:none}.jcol .chd{flex-wrap:wrap}.jcol .ctb{padding:1.5px 10px 0;font-size:13px}}
@media(prefers-reduced-motion:reduce){.jcol .cdt{animation:none}.jcol .cn1 b{transition:none}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jcol{--line:#3a3550;--card:#24212f;--soft:#2d2a3a;--ac2:#2c2750;--acb:#4a3f8a;--pri:#b9a8ff;--okb:#1d3329;--cs:var(--sub,#a9a4b8);color:var(--ink,#ece9f5)}:root:not([data-theme=light]) .jcol .cpl.cgl{background:#3a2f17;color:#f0c46a}:root:not([data-theme=light]) .jcol .cpl.csp{background:#1f2a44;color:#9cbcff}:root:not([data-theme=light]) .jcol .cpl.crc{background:#1b3328;color:#8fdcb2}:root:not([data-theme=light]) .jcol .cpl.cno{background:transparent}:root:not([data-theme=light]) .jcol .cck{border-color:#4d4766}:root:not([data-theme=light]) .jcol .cpl.cev{background:#3a1f2d;color:#f5a6c8}:root:not([data-theme=light]) .jcol .clo.cevp b{color:#f5a6c8}:root:not([data-theme=light]) .jcol .cpl.kD{background:#2c2750;color:#c3b5ff}:root:not([data-theme=light]) .jcol .cpl.kq{background:#17303f;color:#8fcdf0}:root:not([data-theme=light]) .jcol .cpl.ka{background:#3a2f17;color:#f0c46a}:root:not([data-theme=light]) .jcol .cpl.kX{background:#20321f;color:#a3d6a6}:root:not([data-theme=light]) .jcol .cpl.kv{background:#3d2220;color:#f5aaa4}:root:not([data-theme=light]) .jcol .cpl.kP{background:#32273f;color:#d2b4ee}:root:not([data-theme=light]) .jcol .cpl.ke{background:#3a1f2d;color:#f5a6c8}:root:not([data-theme=light]) .jcol .cpl.cfr0{background:#17332f;color:#7fd6c8}}
:root[data-theme=dark] .jcol{--line:#3a3550;--card:#24212f;--soft:#2d2a3a;--ac2:#2c2750;--acb:#4a3f8a;--pri:#b9a8ff;--okb:#1d3329;--cs:var(--sub,#a9a4b8);color:var(--ink,#ece9f5)}:root[data-theme=dark] .jcol .cpl.cgl{background:#3a2f17;color:#f0c46a}:root[data-theme=dark] .jcol .cpl.csp{background:#1f2a44;color:#9cbcff}:root[data-theme=dark] .jcol .cpl.crc{background:#1b3328;color:#8fdcb2}:root[data-theme=dark] .jcol .cpl.cno{background:transparent}:root[data-theme=dark] .jcol .cck{border-color:#4d4766}:root[data-theme=dark] .jcol .cpl.cev{background:#3a1f2d;color:#f5a6c8}:root[data-theme=dark] .jcol .clo.cevp b{color:#f5a6c8}:root[data-theme=dark] .jcol .cpl.kD{background:#2c2750;color:#c3b5ff}:root[data-theme=dark] .jcol .cpl.kq{background:#17303f;color:#8fcdf0}:root[data-theme=dark] .jcol .cpl.ka{background:#3a2f17;color:#f0c46a}:root[data-theme=dark] .jcol .cpl.kX{background:#20321f;color:#a3d6a6}:root[data-theme=dark] .jcol .cpl.kv{background:#3d2220;color:#f5aaa4}:root[data-theme=dark] .jcol .cpl.kP{background:#32273f;color:#d2b4ee}:root[data-theme=dark] .jcol .cpl.ke{background:#3a1f2d;color:#f5a6c8}:root[data-theme=dark] .jcol .cpl.cfr0{background:#17332f;color:#7fd6c8}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 + 위 1.5px (숫자만 든 알약은 0) — 공통 규칙이 덮지 않게 선택자를 세게 */
.jcol .cpl.cpl,.jcol .cnt.cnt{height:22px;line-height:22px;padding-top:0;padding-bottom:0}.jcol .cfp.cfp{padding-top:0;padding-bottom:0} /* 80·90·100·125% 잉크 측정 */@media(max-resolution:.95dppx){.jcol .cpl.kD.kD,.jcol .cpl.kq.kq,.jcol .cpl.ka.ka,.jcol .cpl.kv.kv,.jcol .cpl.ke.ke{padding-top:.7px}}.jcol .cpl.cfr0.cfr0{padding-top:0}.jcol .ctn.ctn{height:22px;line-height:22px;padding-top:0;padding-bottom:0}
`; document.head.appendChild(css);
  }

  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readS(); addCss(); host = el;
    host.innerHTML = '<div class="jcol"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); if (window.JamMapZoom) window.JamMapZoom.on(root);
    if (GKEY[S.t]) mtFile().catch(() => {}); draw();
    SY = window.JamBookSync ? window.JamBookSync('coll', [...Object.keys(KS), ...Object.keys(GSY)], () => Object.assign(Object.fromEntries(Object.entries(KS).map(([k, t]) => [k, Object.keys(OWNED[t])])), Object.fromEntries(Object.entries(GSY).map(([k, t]) => [k, Object.keys(GOAL[t])]))), o => { Object.entries(GSY).forEach(([k, t]) => { GOAL[t] = Object.fromEntries((o[k] || []).map(i => [i, 1])); wrGoal(t); }); Object.entries(KS).forEach(([k, t]) => { OWNED[t] = Object.fromEntries((o[k] || []).map(i => [i, 1])); }); wr(KEY, OWNED); if (body) { const y = host.scrollTop, q = document.activeElement && document.activeElement.matches('[data-cq]'); if (q) { drawList(); refreshCounts(); } else draw(); host.scrollTop = y; } }, syNote, Object.keys(GSY)) : null; syNote();
    TABS.forEach(([k]) => { if (k !== S.t) load(k).then(() => { if (root && root.isConnected) refreshCounts(); }, () => {}); }); // 다른 탭 개수도 보이게
  }
  function unmount() { offMt(); if (SY) SY.stop(); SY = null; clearTimeout(ownT); if (io) io.disconnect(); io = null; if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); } root = body = null; }
  window.JamBookColl = { mount, unmount, load, _data: k => D[k] };
})();
