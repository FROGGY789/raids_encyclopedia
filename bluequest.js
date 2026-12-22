/* bluequest.js — 🔷 중요 퀘스트 (게임 속 파란 「+」 아이콘 퀘스트 · 확장팩별 · 전제 → 이 퀘스트 → 다음)
 *
 * 데이터: data/bq/bq.json (tools/bq-build.js 가 만듦)
 *   X[확장팩] · Z[지역] = [이름, 지방, 지도 번호, 크기 비율] · G{장르} · C{클래스 묶음} · T{임무 종류}
 *   Q = [id, 이름, 확장팩, 레벨, 클래스 묶음, 장르, 분류 비트, 시작 NPC, 지역, x, y, [앞 퀘스트], 앞 퀘스트 조건(1 모두 · 2 하나),
 *        [다음 퀘스트], [[종류, 임무 종류, 이름]...], [필요한 주요 퀘스트], 총사령부, 기간 한정]
 *     종류: d 열리는 임무 · v 퀘스트 중 들르는 임무 · j 클래스 · s 기능 · a 기술 · e 감정 표현 · o 해금
 *     분류 비트: 1 임무 해금 · 2 시스템·기능 · 4 직업 · 8 우호부족 · 16 그 외
 *   data/bq/chain.json (펼칠 때만 받음) P{id: [이름, 확장팩, 레벨, 종류(1 주요 · 3 우호부족 · 4 직업 · 0 그 외), [앞 퀘스트], 조건]}
 *
 * ── 붙이는 법 ──
 *   window.JamBlueQuest.mount(el, ctx) — ctx 는 비워도 됨 ({ base: './' } 로 데이터 위치를 바꿀 수 있음)
 *   window.JamBlueQuest.unmount()
 * 완료 체크: localStorage 'jamkeon.bq' 에만 저장 (이 브라우저에만)
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.bq';
  const EXS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const XCOL = ['#7fb2f0', '#7cc7e6', '#ef9aa0', '#b99ae8', '#7fd1b4', '#f0c070'];
  const CATS = [[0, '전체'], [1, '임무 해금'], [2, '시스템·기능'], [4, '직업'], [8, '우호부족'], [16, '그 외']];
  const UK = { j: '클래스', s: '기능', a: '기술', e: '감정 표현', o: '해금' };
  const KIND = { 1: ['주요', 'kms'], 3: ['우호부족', 'ktr'], 4: ['직업', 'kjb'], 0: ['부가', 'ksd'], b: ['중요', 'kbq'] };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const PAGE = 250;
  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, P = null, pP = null, pErr = null;
  let BY = new Map(), SRCH = new Map();
  const S = { exp: 0, cat: 0, q: '', und: false, open: 0, more: 0, ex: new Set() };
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let DONE = {};
  const readDone = () => { const o = rd(KEY, {}); DONE = o && typeof o.d === 'object' && o.d ? o.d : {}; };
  const saveDone = () => wr(KEY, { v: 1, d: DONE });
  const isDone = id => !!DONE[id];
  function setDone(id, on) { if (on) DONE[id] = 1; else delete DONE[id]; }
  const base = () => C.base || './';

  /* ---------- 데이터 ---------- */
  function load() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(base() + 'data/bq/bq.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; dErr = null; index(); return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  function loadChain() {
    if (P) return Promise.resolve(P);
    return pP || (pP = fetch(base() + 'data/bq/chain.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { P = j.P || {}; pErr = null; return P; }, e => { pErr = e; pP = null; throw e; }));
  }
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  function index() {
    BY = new Map(); SRCH = new Map();
    D.Q.forEach(q => {
      BY.set(q[0], q);
      const z = D.Z[q[8]] || [];
      SRCH.set(q[0], norm([q[1], q[7], z[0], z[1], D.G[q[5]], D.C[q[4]], q[16], ...q[14].map(u => u[2])].join(' ')));
    });
  }
  // 사슬 마디: 파란 퀘스트면 목록에서, 아니면 chain.json 에서
  function nodeOf(id) {
    const q = BY.get(id);
    if (q) return { id, nm: q[1], ex: q[2], lv: q[3], k: 'b', pv: q[11], jn: q[12] };
    const p = P && P[id];
    if (p) return { id, nm: p[0], ex: p[1], lv: p[2], k: p[3], pv: p[4], jn: p[5] };
    return null;
  }

  /* ---------- 거르기 ---------- */
  function visible(ignoreCat) {
    const q = norm(S.q);
    return D.Q.filter(x => (S.exp < 0 || x[2] === S.exp) && (ignoreCat || !S.cat || (x[6] & S.cat)) && (!S.und || !isDone(x[0])) && (!q || SRCH.get(x[0]).includes(q)));
  }

  /* ---------- 그리기 ---------- */
  const ctName = ct => (D.T[ct] || '임무');
  const ctCls = ct => ({ 2: 'cdn', 4: 'ctr', 5: 'crd', 21: 'cdd', 6: 'cpv' }[ct] || 'cot');
  const genericCls = n => !n || /^투사 마법사/.test(n);
  function unlockTags(q, max) {
    const o = [], L = q[14].filter(u => u[0] !== 'v');
    L.slice(0, max).forEach(u => {
      if (u[0] === 'd') o.push(`<span class="bt ${ctCls(u[1])}" title="${esc(ctName(u[1]))} 해금">${esc(ctName(u[1]))} · ${esc(u[2])}</span>`);
      else o.push(`<span class="bt cun">${esc(UK[u[0]] || '해금')} · ${esc(u[2])}</span>`);
    });
    if (L.length > max) o.push(`<span class="bt bn0 cmo">+${L.length - max}</span>`);
    return o.join('');
  }
  function catTag(q) {
    // 이미 클래스 · 기능 태그가 붙어 같은 말이 되풀이되면 분류 태그는 뺌
    const c = q[6], hasCls = !genericCls(D.C[q[4]]) || q[14].some(u => u[0] === 'j'), hasFn = q[14].some(u => 'saeo'.includes(u[0]));
    if (c & 4) return hasCls ? '' : '<span class="bt kjb">직업</span>';
    if (c & 8) return '<span class="bt ktr">우호부족</span>';
    if ((c & 2) && !(c & 1) && !hasFn) return '<span class="bt csy">시스템·기능</span>';
    return '';
  }
  const place = q => { const z = D.Z[q[8]]; return z ? `${z[0]}${q[9] ? ` ( ${q[9].toFixed(1)} , ${q[10].toFixed(1)} )` : ''}` : ''; };
  function row(q) {
    const id = q[0], dn = isDone(id), on = S.open === id, cj = D.C[q[4]];
    return `<article class="br${dn ? ' bdn' : ''}${on ? ' bop' : ''}" data-bid="${id}">
      <div class="brw"><button type="button" class="bck${dn ? ' on' : ''}" data-bqck="${id}" aria-pressed="${dn}" aria-label="${esc(q[1])} ${dn ? '완료 지우기' : '완료'}">${dn ? '✓' : ''}</button>
      <span class="blv bn0" title="필요 레벨">${q[3] || '-'}</span>
      <button type="button" class="bnm" data-bqop="${id}" aria-expanded="${on}"><b>${esc(q[1])}</b><span class="bsb">${esc(q[7] || '')}${q[7] && q[8] >= 0 ? ' · ' : ''}${esc(place(q))}</span></button>
      <span class="btg">${!genericCls(cj) ? `<span class="bt kcl">${esc(cj)}</span>` : ''}${q[16] ? `<span class="bt kgc">${esc(q[16])}</span>` : ''}${q[17] ? '<span class="bt kfe">기간 한정</span>' : ''}${catTag(q)}${unlockTags(q, 2)}</span>
      <span class="bcv" aria-hidden="true">${on ? '▾' : '▸'}</span></div>
      ${on ? detail(q) : ''}</article>`;
  }
  function kindTag(k) { const x = KIND[k] || KIND[0]; return `<span class="bt ${x[1]}">${x[0]}</span>`; }
  function chainNode(id, path, depth) {
    const n = nodeOf(id);
    if (!n) return '';
    const key = path + '>' + id, open = S.ex.has(key), has = n.pv && n.pv.length, cyc = path.split('>').includes(String(id));
    const blue = n.k === 'b', dn = blue && isDone(id);
    const nm = blue ? `<button type="button" class="bjl" data-bqjump="${id}">${esc(n.nm)}</button>` : `<span class="bcn">${esc(n.nm)}</span>`;
    let kids = '';
    if (open && has && !cyc) kids = `<ul class="bch">${n.pv.length > 1 ? `<li class="bjn">${n.jn === 2 ? '아래 가운데 하나만 마치면 돼요' : '아래를 모두 마쳐야 해요'}</li>` : ''}${n.pv.map(p => chainNode(p, key, depth + 1)).join('')}</ul>`;
    return `<li><div class="bnd${dn ? ' bndn' : ''}">${has && !cyc ? `<button type="button" class="btw" data-bqex="${esc(key)}" aria-expanded="${open}" aria-label="${esc(n.nm)}의 앞 퀘스트 ${open ? '접기' : '펼치기'}">${open ? '−' : '+'}</button>` : '<span class="btw0"></span>'}
      ${kindTag(n.k)}${nm}<span class="bmeta">${EXS[n.ex] || ''} · Lv ${n.lv || '-'}</span>${dn ? '<span class="bdk">✓</span>' : ''}</div>${kids}</li>`;
  }
  function detail(q) {
    const id = q[0], z = D.Z[q[8]], cj = D.C[q[4]];
    const need = [`<dt>레벨</dt><dd>${q[3] || '-'} 이상</dd>`];
    if (cj) need.push(`<dt>클래스</dt><dd>${esc(cj)}</dd>`);
    if (q[16]) need.push(`<dt>총사령부</dt><dd>${esc(q[16])} 소속</dd>`);
    if (q[17]) need.push('<dt>기간</dt><dd>기간 한정 이벤트 퀘스트예요</dd>');
    if (D.G[q[5]]) need.push(`<dt>분류</dt><dd>${esc(D.G[q[5]])}</dd>`);
    const un = q[14].filter(u => u[0] !== 'v'), vis = q[14].filter(u => u[0] === 'v');
    const unl = un.length ? `<ul class="bul">${un.map(u => `<li>${u[0] === 'd' ? `<span class="bt ${ctCls(u[1])}">${esc(ctName(u[1]))}</span>` : `<span class="bt cun">${esc(UK[u[0]] || '해금')}</span>`}<span>${esc(u[2])}</span></li>`).join('')}</ul>` : '<p class="bmt">게임 데이터에서 열리는 것을 찾지 못했어요.</p>';
    const visH = vis.length ? `<h5>퀘스트 중 들르는 임무</h5><ul class="bul">${vis.map(u => `<li><span class="bt ${ctCls(u[1])}">${esc(ctName(u[1]))}</span><span>${esc(u[2])}</span></li>`).join('')}</ul>` : '';
    let mp = '';
    if (z && z[2] && q[9]) {
      const px = ((q[9] - 1) * z[3] / 100 / 41 * 100).toFixed(2), py = ((q[10] - 1) * z[3] / 100 / 41 * 100).toFixed(2);
      mp = `<div class="bmp"><img src="${MAPURL(z[2])}" alt="${esc(z[0])} 지도" loading="lazy" onerror="this.parentNode.classList.add('bmpx')"><i style="left:${px}%;top:${py}%"></i></div>`;
    }
    let flow;
    if (!P) flow = `<div class="bmt">${pErr ? '전제 퀘스트를 못 불러왔어요. 다시 열어 주세요.' : '전제 퀘스트 불러오는 중…'}</div>`;
    else {
      const pv = q[11], nx = q[13];
      const msq = q[15].map(m => nodeOf(m)).filter(Boolean);
      const prev = pv.length ? `${pv.length > 1 ? `<p class="bjn">${q[12] === 2 ? '아래 가운데 하나만 마치면 돼요' : '아래를 모두 마쳐야 해요'}</p>` : ''}<ul class="btr">${pv.map(p => chainNode(p, String(id), 0)).join('')}</ul>` : '<p class="bmt">앞 퀘스트가 없어요.</p>';
      const next = nx.length ? `<ul class="btr">${nx.map(n => { const m = nodeOf(n); if (!m) return ''; const blue = m.k === 'b'; return `<li><div class="bnd${blue && isDone(n) ? ' bndn' : ''}"><span class="btw0"></span>${kindTag(m.k)}${blue ? `<button type="button" class="bjl" data-bqjump="${n}">${esc(m.nm)}</button>` : `<span class="bcn">${esc(m.nm)}</span>`}<span class="bmeta">${EXS[m.ex] || ''} · Lv ${m.lv || '-'}</span></div></li>`; }).join('')}</ul>` : '<p class="bmt">이 퀘스트를 앞 퀘스트로 두는 퀘스트가 없어요.</p>';
      flow = `${msq.length ? `<div class="bmq"><b>먼저 마칠 주요 퀘스트</b>${msq.map(m => `<span class="bt kms">${EXS[m.ex] || ''}</span><span class="bmqn">${esc(m.nm)}</span>`).join('<span class="bor">또는</span>')}</div>` : ''}
        <div class="bfl"><section class="bfc"><h5>전제 <small>＋ 를 누르면 더 앞으로 펼쳐져요</small></h5>${prev}</section>
        <div class="bfa" aria-hidden="true">→</div><section class="bfc bfm"><h5>이 퀘스트</h5><div class="bnd bme"><span class="bt kbq">중요</span><b>${esc(q[1])}</b></div></section>
        <div class="bfa" aria-hidden="true">→</div><section class="bfc"><h5>깨면 열리는 다음 퀘스트</h5>${next}</section></div>`;
    }
    return `<div class="bdt"><div class="bdg">
      <div class="bdx"><h5>받는 곳</h5><p class="bpl"><b>${esc(q[7] || '-')}</b>${z ? `<span>${esc(z[1] ? z[1] + ' · ' : '')}${esc(z[0])}${q[9] ? ` ( ${q[9].toFixed(1)} , ${q[10].toFixed(1)} )` : ''}</span>` : ''}</p>${mp}</div>
      <div class="bdx"><h5>조건</h5><dl>${need.join('')}</dl></div>
      <div class="bdx"><h5>열리는 것</h5>${unl}${visH}</div></div>${flow}</div>`;
  }
  function counts() {
    const ex = EXS.map((_, i) => [0, 0]), all = [0, 0];
    D.Q.forEach(q => { const d = isDone(q[0]) ? 1 : 0; ex[q[2]][0] += d; ex[q[2]][1]++; all[0] += d; all[1]++; });
    return { ex, all };
  }
  function listHtml() {
    const L = visible(false);
    if (!L.length) return '<div class="bem">조건에 맞는 퀘스트가 없어요</div>';
    const n = Math.min(L.length, PAGE + S.more);
    const allDn = L.every(q => isDone(q[0])), dn = L.filter(q => isDone(q[0])).length;
    return `<div class="ball"><button type="button" class="bck${allDn ? ' on' : ''}" data-bqall aria-pressed="${allDn}" aria-label="지금 보이는 ${L.length}개 ${allDn ? '완료 모두 지우기' : '모두 완료'}">${allDn ? '✓' : ''}</button><span class="ballt" data-bqall>보이는 것 모두 체크</span><span class="ballc"><b>${dn}</b> / ${L.length}</span></div>
      ${L.slice(0, n).map(row).join('')}${n < L.length ? `<button type="button" class="bmo" data-bqmore>더 보기 <span class="bn0">${L.length - n}</span></button>` : ''}`;
  }
  function draw() {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? `<div class="bem"><b>중요 퀘스트를 못 불러왔어요</b> ${esc(dErr.message)}</div>` : '<div class="bem">중요 퀘스트 불러오는 중…</div>'; return; }
    const c = counts();
    const tabs = [[-1, '전체', c.all], ...EXS.map((t, i) => [i, t, c.ex[i]])].map(([k, t, v]) => `<button type="button" class="bex${S.exp === k ? ' on' : ''}" data-bqx="${k}" style="--c:${XCOL[k] || '#9aa9c4'};--p:${v[1] ? (v[0] / v[1] * 100).toFixed(1) : 0}%" title="${esc(k < 0 ? '전체 확장팩' : D.X[k])}" aria-pressed="${S.exp === k}"><span>${t}</span><span class="bxc">${v[0]}/${v[1]}</span></button>`).join('');
    const base = visible(true);
    const chips = CATS.map(([k, t]) => { const n = k ? base.filter(q => q[6] & k).length : base.length; return `<button type="button" class="bcp${S.cat === k ? ' on' : ''}" data-bqc="${k}" aria-pressed="${S.cat === k}"${!n && k ? ' disabled' : ''}>${t}<span class="bcc">${n}</span></button>`; }).join('');
    body.innerHTML = `<div class="bhd"><h2>🔷 중요 퀘스트 <small><b>${c.all[0]}</b> / ${c.all[1]} 완료</small></h2><span class="bsp"></span><span class="bsv" title="로그인하지 않아도 쓸 수 있어요">💾 이 브라우저에만 저장돼요</span></div>
      <p class="bin">게임에서 파란 「+」 아이콘이 붙는 퀘스트예요. 기능 · 임무 · 클래스를 열어 줘요. 퀘스트를 누르면 받는 곳과 전제 · 다음 퀘스트가 보여요.</p>
      <div class="bxs" role="group" aria-label="확장팩">${tabs}</div>
      <div class="bfl2"><div class="bcs" role="group" aria-label="분류">${chips}</div>
      <button type="button" class="bcp${S.und ? ' on' : ''}" data-bqu aria-pressed="${S.und}">안 한 것만</button>
      <input type="search" class="bq" data-bqq placeholder="퀘스트 · NPC · 지역 · 열리는 것" value="${esc(S.q)}" aria-label="검색"></div>
      <div data-bqlist>${listHtml()}</div>`;
  }
  function drawList() { const el = body && body.querySelector('[data-bqlist]'); if (!el) return draw(); el.innerHTML = listHtml(); }
  function redrawKeep() { const y = host.scrollTop, wy = window.scrollY; draw(); host.scrollTop = y; if (window.scrollY !== wy) window.scrollTo(0, wy); }
  function refreshChipsAndList() {
    // 검색 칸 포커스를 지키려고 목록과 칩만 바꿈
    const base = visible(true);
    body.querySelectorAll('[data-bqc]').forEach(b => { const k = +b.dataset.bqc, n = k ? base.filter(q => q[6] & k).length : base.length; b.querySelector('.bcc').textContent = n; b.disabled = !n && !!k; });
    drawList();
  }
  function openQuest(id, far) {
    S.open = S.open === id ? 0 : id; S.ex = new Set();
    if (S.open && !P) loadChain().then(() => drawList(), () => drawList());
    drawList();
    const go = () => { const el = body && body.querySelector(`.br[data-bid="${id}"]`); if (el && S.open === id && el.scrollIntoView) el.scrollIntoView(far ? { block: 'start' } : { block: 'nearest', behavior: 'smooth' }); };
    go();
    // 멀리 뛸 때: 위쪽 줄이 그려지며 높이가 바뀌므로 한 번 더 맞춤
    if (far) { requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 250); }
  }
  function jump(id) {
    const q = BY.get(id); if (!q) return;
    S.exp = q[2]; S.cat = 0; S.q = ''; S.und = false; S.more = 0;
    const L = visible(false), i = L.indexOf(q); if (i >= PAGE) S.more = i - PAGE + 20;
    S.open = 0; draw(); openQuest(id, true);
  }
  function onClick(ev) {
    const t = ev.target;
    const x = t.closest('[data-bqx]'); if (x) { S.exp = +x.dataset.bqx; S.more = 0; S.open = 0; draw(); return; }
    const c = t.closest('[data-bqc]'); if (c) { S.cat = +c.dataset.bqc; S.more = 0; draw(); return; }
    if (t.closest('[data-bqu]')) { S.und = !S.und; S.more = 0; draw(); return; }
    if (t.closest('[data-bqmore]')) { S.more += PAGE; drawList(); return; }
    if (t.closest('[data-bqall]')) { const L = visible(false), on = !L.every(q => isDone(q[0])); L.forEach(q => setDone(q[0], on)); saveDone(); redrawKeep(); return; }
    const ck = t.closest('[data-bqck]'); if (ck) { const id = +ck.dataset.bqck; setDone(id, !isDone(id)); saveDone(); redrawKeep(); return; }
    const ex = t.closest('[data-bqex]'); if (ex) { const k = ex.dataset.bqex; if (S.ex.has(k)) S.ex.delete(k); else S.ex.add(k); drawList(); return; }
    const jp = t.closest('[data-bqjump]'); if (jp) { jump(+jp.dataset.bqjump); return; }
    const op = t.closest('[data-bqop]'); if (op) { openQuest(+op.dataset.bqop); return; }
  }
  let qT = 0;
  function onInput(ev) { if (ev.target.matches('[data-bqq]')) { S.q = ev.target.value; S.more = 0; clearTimeout(qT); qT = setTimeout(refreshChipsAndList, 120); } }
  function onStorage(ev) { if (ev.key === KEY && root && root.isConnected) { readDone(); redrawKeep(); } }

  let css = null;
  function addCss() {
    if (css || document.getElementById('jbq-css')) return; css = document.createElement('style'); css.id = 'jbq-css'; css.textContent = `
.jbq{--bg:#fff;--bg2:#f5f7fc;--ink:#1f2433;--sub:#667085;--line:#e3e8f2;--pri:#2f6fe4;--pri2:#e8f0ff;--prib:#c9daff;--ok:#16a36a;--okb:#eefaf3;--okl:#bfe7d0;--sh:0 4px 14px rgba(30,60,140,.10);color:var(--ink);font-size:14px;line-height:20px}
.jbq *{box-sizing:border-box}
.jbq .bhd{display:flex;align-items:center;gap:10px;margin:2px 0 4px;flex-wrap:wrap}.jbq .bhd h2{margin:0;font-size:19px;white-space:nowrap}.jbq .bhd h2 small{font-size:13px;color:var(--sub);font-weight:700;margin-left:6px}.jbq .bhd h2 small b{color:var(--pri)}.jbq .bsp{flex:1}
.jbq .bsv{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:999px;background:var(--bg2);color:var(--sub);font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jbq .bin{margin:0 0 12px;font-size:12.5px;color:var(--sub);line-height:1.6}
.jbq .bxs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
@property --p{syntax:'<percentage>';inherits:true;initial-value:0%}
.jbq .bex{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:7px;box-sizing:border-box;height:34px;line-height:34px;padding:1.5px 14px 0;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:inherit;font-family:inherit;font-size:13.5px;font-weight:800;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jbq .bex::before{content:'';position:absolute;left:0;bottom:0;top:0;width:var(--p);background:var(--c);opacity:.28;z-index:-1;transition:width .6s ease}
.jbq .bex .bxc{font-size:11px;color:var(--sub);font-weight:700;font-variant-numeric:tabular-nums;padding-top:0}
.jbq .bex.on{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri);color:var(--pri)}.jbq .bex.on .bxc{color:var(--pri)}
.jbq .bfl2{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px}.jbq .bcs{display:flex;flex-wrap:wrap;gap:6px}
.jbq .bcp{display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:29px;line-height:29px;padding:.5px 12px 0;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:inherit;font-family:inherit;font-size:12.5px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jbq .bcp.on{background:var(--pri2);border-color:var(--prib);color:var(--pri)}.jbq .bcp:disabled{opacity:.45;cursor:default}
.jbq .bcp .bcc{font-size:11px;color:var(--sub);font-variant-numeric:tabular-nums}.jbq .bcp.on .bcc{color:var(--pri)}
.jbq .bq{height:29px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font-family:inherit;font-size:13px;min-width:200px;flex:1;max-width:320px;background:var(--bg);color:inherit}
.jbq .ball{display:flex;align-items:center;gap:10px;padding:2px 12px 10px;white-space:nowrap}.jbq .ballt{font-size:13px;font-weight:800;cursor:pointer}.jbq .ballc{font-size:12px;color:var(--sub);font-variant-numeric:tabular-nums}.jbq .ballc b{color:var(--ok)}
.jbq .br{background:var(--bg);border:1px solid var(--line);border-radius:12px;margin-bottom:6px;overflow:hidden;content-visibility:auto;contain-intrinsic-size:auto 58px}
.jbq .br.bdn{background:var(--okb)}.jbq .br.bop{box-shadow:var(--sh);content-visibility:visible}
.jbq .brw{display:grid;grid-template-columns:26px 34px minmax(220px,1.1fr) minmax(0,1.6fr) 14px;gap:10px;align-items:center;padding:9px 12px}
.jbq .bck{width:24px;height:24px;border-radius:7px;border:1.5px solid #c9d2e4;background:var(--bg);color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:24px}.jbq .bck.on{background:var(--ok);border-color:var(--ok)}
.jbq .blv{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;min-width:30px;padding:0 6px;border-radius:999px;background:var(--pri2);color:var(--pri);font-size:11.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.jbq .bnm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:none;border:0;padding:0;font-family:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0}
.jbq .bnm b{font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jbq .bnm .bsb{font-size:12px;color:var(--sub);white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jbq .bnm:hover b{color:var(--pri)}
.jbq .btg{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;min-width:0}
.jbq .bcv{color:var(--sub);font-size:11px;text-align:center}
.jbq .bt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;background:var(--bg2);color:var(--sub);max-width:100%;overflow:hidden;text-overflow:ellipsis}
.jbq .bt.bn0,.jbq .bn0{padding-top:0}
.jbq .cdn{background:#e4f6ec;color:#11804f}.jbq .ctr{background:#fde8ea;color:#c0353f}.jbq .crd{background:#efe8fd;color:#6a43c8}.jbq .cdd{background:#e7eefb;color:#3c5d9c}.jbq .cpv{background:#fff1df;color:#a8620a}.jbq .cot{background:#eef1f6;color:#4d5a73}
.jbq .cun,.jbq .csy{background:#e6f4fb;color:#1f6f99}.jbq .cmo{background:var(--bg2);color:var(--sub)}
.jbq .kms{background:#fff4d9;color:#9a6a00}.jbq .kbq{background:var(--pri2);color:var(--pri)}.jbq .ktr{background:#fbeaf4;color:#a8387a}.jbq .kjb{background:#ecebff;color:#5446c9}.jbq .ksd{background:#f1f2f5;color:#5d6578}.jbq .kcl{background:#f3efe6;color:#7a5f2a}.jbq .kgc{background:#eef3ea;color:#4e6b33}.jbq .kfe{background:#ffe9e0;color:#b04a1d}
.jbq .bdt{padding:4px 14px 14px;animation:jbqIn .2s ease}@keyframes jbqIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.jbq .bdg{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr) minmax(0,1fr);gap:14px;margin-bottom:12px}
.jbq h5{margin:0 0 6px;font-size:12.5px;color:var(--sub);font-weight:800;white-space:nowrap}.jbq h5 small{font-weight:600;margin-left:6px;font-size:11px}
.jbq .bdx{background:var(--bg2);border-radius:10px;padding:10px 12px;min-width:0}
.jbq .bpl{margin:0 0 8px;display:flex;flex-direction:column;gap:2px}.jbq .bpl b{white-space:nowrap;word-break:keep-all}.jbq .bpl span{font-size:12.5px;color:var(--sub)}
.jbq .bmp{position:relative;width:100%;max-width:220px;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#dfe5ef}.jbq .bmp img{width:100%;height:100%;display:block;object-fit:cover}.jbq .bmp i{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--pri);border:2px solid #fff;box-shadow:0 0 0 3px rgba(47,111,228,.35)}.jbq .bmp.bmpx{display:none}
.jbq dl{display:grid;grid-template-columns:auto 1fr;gap:5px 12px;margin:0;font-size:13px}.jbq dt{color:var(--sub);white-space:nowrap}.jbq dd{margin:0;min-width:0}
.jbq .bul{list-style:none;margin:0 0 8px;padding:0;display:grid;gap:5px}.jbq .bul li{display:flex;align-items:center;gap:6px;font-size:13px;min-width:0}.jbq .bul li>span:last-child{min-width:0}
.jbq .bmt{margin:0;font-size:12.5px;color:var(--sub)}
.jbq .bmq{display:flex;flex-wrap:wrap;align-items:center;gap:6px;background:#fffaf0;border:1px solid #f3e3bd;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:13px}.jbq .bmq>b{font-size:12.5px;color:#8a5f00;margin-right:4px;white-space:nowrap}.jbq .bmqn{font-weight:700;white-space:nowrap;word-break:keep-all}.jbq .bor{font-size:11.5px;color:var(--sub)}
.jbq .bfl{display:grid;grid-template-columns:minmax(0,1.3fr) 22px minmax(0,.8fr) 22px minmax(0,1fr);gap:8px;align-items:start}
.jbq .bfa{align-self:center;text-align:center;color:var(--pri);font-weight:900;font-size:16px}
.jbq .bfc{background:var(--bg2);border-radius:10px;padding:10px 12px;min-width:0}.jbq .bfm{background:var(--pri2)}
.jbq .btr,.jbq .bch{list-style:none;margin:0;padding:0}.jbq .bch{margin-left:11px;padding-left:12px;border-left:1.5px dashed #c6d0e2}
.jbq .bnd{display:flex;align-items:center;gap:6px;min-height:30px;min-width:0}.jbq .bnd.bndn .bjl,.jbq .bnd.bndn .bcn{color:var(--ok)}
.jbq .bnd.bme b{white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}
.jbq .btw{width:22px;height:22px;flex:none;border-radius:6px;border:1px solid var(--line);background:var(--bg);color:var(--pri);font-weight:900;font-size:14px;line-height:22px;padding:0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}.jbq .btw0{width:22px;flex:none}
.jbq .bjl{background:none;border:0;padding:0;font-family:inherit;font-size:13px;font-weight:700;color:var(--pri);cursor:pointer;text-align:left;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}.jbq .bjl:hover{text-decoration:underline}
.jbq .bcn{font-size:13px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jbq .bmeta{font-size:11px;color:var(--sub);white-space:nowrap;margin-left:auto;padding-left:6px}.jbq .bdk{color:var(--ok);font-weight:900;font-size:12px}
.jbq .bjn{list-style:none;margin:2px 0 4px;font-size:11.5px;color:var(--sub)}
.jbq .bmo{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:36px;line-height:36px;padding-top:1.5px;margin-top:4px;border-radius:12px;border:1px dashed var(--line);background:var(--bg);color:var(--pri);font-family:inherit;font-size:13px;font-weight:800;cursor:pointer}
.jbq .bem{padding:30px;text-align:center;color:var(--sub)}
@media(max-width:1100px){.jbq .bfl{grid-template-columns:minmax(0,1fr)}.jbq .bfa{transform:rotate(90deg);height:16px}}
@media(max-width:900px){.jbq .bdg{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.jbq .bdg .bdx:last-child{grid-column:1/3}}
@media(max-width:760px){.jbq .bxs,.jbq .bcs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-left:-2px;padding:2px;max-width:100%}.jbq .bxs::-webkit-scrollbar,.jbq .bcs::-webkit-scrollbar{display:none}.jbq .bex,.jbq .bcp{flex:none}.jbq .brw{grid-template-columns:26px 34px minmax(0,1fr) 14px;gap:6px 8px}.jbq .btg{grid-column:3/5;grid-row:2;justify-content:flex-start}.jbq .bcv{grid-column:4;grid-row:1}.jbq .bdg{grid-template-columns:minmax(0,1fr)}.jbq .bdg .bdx:last-child{grid-column:auto}.jbq .bq{max-width:none;min-width:0;flex-basis:100%}.jbq .bex{height:33px;line-height:33px;padding:.5px 11px 0;font-size:13px}.jbq .bcs{padding-bottom:3px}.jbq .bsv{order:3}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jbq{--bg:#22232e;--bg2:#2a2c39;--ink:#e8eaf2;--sub:#a3a9bb;--line:#383b4c;--pri:#7fa8ff;--pri2:#26314d;--prib:#3b4f80;--okb:#1b3229;--sh:0 4px 14px rgba(0,0,0,.35)}
:root:not([data-theme=light]) .jbq .bck{border-color:#4a4f66}
:root:not([data-theme=light]) .jbq .cdn{background:#1d3a2b;color:#7fdcaa}:root:not([data-theme=light]) .jbq .ctr{background:#3d2226;color:#f39aa1}:root:not([data-theme=light]) .jbq .crd{background:#30264a;color:#c4aaf7}:root:not([data-theme=light]) .jbq .cdd{background:#243149;color:#9fbcf0}:root:not([data-theme=light]) .jbq .cpv{background:#3a2c18;color:#f0c27a}:root:not([data-theme=light]) .jbq .cot{background:#2c303c;color:#b6bfd2}
:root:not([data-theme=light]) .jbq .cun,:root:not([data-theme=light]) .jbq .csy{background:#1d3442;color:#8fd0f0}
:root:not([data-theme=light]) .jbq .kms{background:#3a301a;color:#f0cd78}:root:not([data-theme=light]) .jbq .ktr{background:#3b2232;color:#f0a2cf}:root:not([data-theme=light]) .jbq .kjb{background:#2b2950;color:#b7b0ff}:root:not([data-theme=light]) .jbq .ksd{background:#2c2f3a;color:#b3b9c8}:root:not([data-theme=light]) .jbq .kcl{background:#352f22;color:#dcc596}:root:not([data-theme=light]) .jbq .kgc{background:#29331f;color:#b6d39a}:root:not([data-theme=light]) .jbq .kfe{background:#3d261c;color:#f3a786}
:root:not([data-theme=light]) .jbq .bmq{background:#332b1a;border-color:#56482a}:root:not([data-theme=light]) .jbq .bmq>b{color:#f0cd78}:root:not([data-theme=light]) .jbq .bch{border-left-color:#4a4f66}:root:not([data-theme=light]) .jbq .bmp{background:#2f3342}:root:not([data-theme=light]) .jbq .bmp i{border-color:#22232e}}
:root[data-theme=dark] .jbq{--bg:#22232e;--bg2:#2a2c39;--ink:#e8eaf2;--sub:#a3a9bb;--line:#383b4c;--pri:#7fa8ff;--pri2:#26314d;--prib:#3b4f80;--okb:#1b3229;--sh:0 4px 14px rgba(0,0,0,.35)}
:root[data-theme=dark] .jbq .bck{border-color:#4a4f66}
:root[data-theme=dark] .jbq .cdn{background:#1d3a2b;color:#7fdcaa}:root[data-theme=dark] .jbq .ctr{background:#3d2226;color:#f39aa1}:root[data-theme=dark] .jbq .crd{background:#30264a;color:#c4aaf7}:root[data-theme=dark] .jbq .cdd{background:#243149;color:#9fbcf0}:root[data-theme=dark] .jbq .cpv{background:#3a2c18;color:#f0c27a}:root[data-theme=dark] .jbq .cot{background:#2c303c;color:#b6bfd2}
:root[data-theme=dark] .jbq .cun,:root[data-theme=dark] .jbq .csy{background:#1d3442;color:#8fd0f0}
:root[data-theme=dark] .jbq .kms{background:#3a301a;color:#f0cd78}:root[data-theme=dark] .jbq .ktr{background:#3b2232;color:#f0a2cf}:root[data-theme=dark] .jbq .kjb{background:#2b2950;color:#b7b0ff}:root[data-theme=dark] .jbq .ksd{background:#2c2f3a;color:#b3b9c8}:root[data-theme=dark] .jbq .kcl{background:#352f22;color:#dcc596}:root[data-theme=dark] .jbq .kgc{background:#29331f;color:#b6d39a}:root[data-theme=dark] .jbq .kfe{background:#3d261c;color:#f3a786}
:root[data-theme=dark] .jbq .bmq{background:#332b1a;border-color:#56482a}:root[data-theme=dark] .jbq .bmq>b{color:#f0cd78}:root[data-theme=dark] .jbq .bch{border-left-color:#4a4f66}:root[data-theme=dark] .jbq .bmp{background:#2f3342}:root[data-theme=dark] .jbq .bmp i{border-color:#22232e}
/* 알약 글씨 가운데: 줄 높이 = 알약 높이 · 위 0.5px (Pretendard 로 80·90·100·125% 에서 잉크를 재서 정함 — 1.5px 은 1.2~1.6px 아래로 처짐) */
.jbq .bt.bt,.jbq .bsv.bsv{padding-top:.5px;padding-bottom:0}.jbq .bt.bn0.bn0,.jbq .blv.blv{padding-top:0}.jbq .bex.bex{padding-top:.5px}
`; document.head.appendChild(css);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readDone(); addCss(); host = el;
    host.innerHTML = '<div class="jbq"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    removeEventListener('storage', onStorage); addEventListener('storage', onStorage);
    draw();
    if (!D) load().then(() => draw(), () => draw());
  }
  function unmount() { removeEventListener('storage', onStorage); clearTimeout(qT); if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); } root = body = null; }
  window.JamBlueQuest = { mount, unmount, load, _data: () => D };
})();
