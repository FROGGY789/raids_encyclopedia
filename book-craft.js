/* book-craft.js — 📒 수첩 「제작수첩」 도우미 (따로 붙이는 모듈 · 탭 연결은 나중에)
 *
 * 데이터: data/craft/ (tools/craft-build.js 가 한국 서버 게임 데이터로 만듦)
 *   index.json  { J:[[직업 id, 이름]×8], B:[구간 이름], N:[직업][구간] = 레시피 수 }
 *   items.json  { I:{아이템: [이름, 아이콘, 상점 가격, 채집(16 광부 · 17 원예가 · 1 직업 모름), 채집 레벨, 별, 낚시 레벨(1000+ = 작살), 크리스탈]},
 *                 S:{만들 수 있는 재료: [직업 0~7, 레벨, 별, 개수, 재료, 개수, …]} }
 *   r-<0..7>.json { R:[[레시피, 구간, 결과 아이템, 레벨, 별, 개수, 재료, 개수, …]] }  ← 직업을 고를 때 받음
 *
 * ── 붙이는 법 ──
 *   window.JamBookCraft.mount(el, ctx) — ctx 는 없어도 됨 ({ base: './data/craft/', toast(t) })
 *   window.JamBookCraft.unmount()
 *
 * 화면: 직업 → 수첩 구간(1~5 …) → 레시피 목록(체크) + 안 한 레시피를 한 번씩 만들 때 드는 재료 모아 보기
 *   재료는 중간 재료(아무 제작 직업이나 만드는 것)를 끝까지 풀어서 셈 · 「살 수 있는 중간 재료는 사기」를 켜면 상점에서 사는 것으로 셈
 *   같은 구간에서 만드는 결과물이 다른 레시피의 재료이면 그걸로 먼저 채움
 *   구매 = 상점(GilShopItem) · 가격 = Item.Price{Mid} / 채집 = GatheringItem (광부·원예가 · 채집 레벨) / 낚시 = FishParameter · 작살 / 나머지는 「그 외」
 * 체크: localStorage 'jamkeon.book.craft' 에만 (계정 저장 · 권한은 나중에 붙임)
 *   체크하면 그 줄만 바꿔(다시 그리지 않음) 이름에 취소선이 왼쪽→오른쪽으로 그어짐 · 「안 한 것/한 것」 보기는 선이 다 그어진 뒤 목록을 다시 그림
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };
  const KEY = 'jamkeon.book.craft', CH = 60;
  const GJ = { 16: '광부', 17: '원예가', 1: '채집' };
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const num = n => Number(n).toLocaleString('ko-KR');

  let host = null, root = null, body = null, C = {}, io = null;
  let IDX = null, IT = null; const RJ = {}; const P = {};
  let err = null, ckT = 0;
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 저장: done = {레시피: 직업 0~7} · j 직업 · b 구간 · f 보기 · buy 중간 재료 사기
  let S = { j: 0, b: 0, f: 'all', buy: false, q: '', tab: 'list', done: {} };
  function readS() { const o = rd(KEY, {}); S.j = o.j >= 0 && o.j < 8 ? o.j : 0; S.b = o.b >= 0 ? o.b : 0; S.f = ['all', 'todo', 'done'].includes(o.f) ? o.f : 'all'; S.buy = !!o.buy; S.done = o.done && typeof o.done === 'object' ? o.done : {}; }
  const saveS = () => wr(KEY, { j: S.j, b: S.b, f: S.f, buy: S.buy, done: S.done });

  /* ---------- 데이터 ---------- */
  const base = () => (C.base || './data/craft/').replace(/\/?$/, '/');
  function getJ(f) { return P[f] || (P[f] = fetch(base() + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete P[f]; throw e; })); }
  function need(j) {
    return Promise.all([getJ('index.json'), getJ('items.json'), getJ(`r-${j}.json`)]).then(([a, b, c]) => { IDX = a; IT = b; RJ[j] = c.R; err = null; }, e => { err = e; });
  }
  const it = id => (IT && IT.I[id]) || ['?', 0];
  const img = (id, cls) => { const r = it(id); return r[1] ? `<img class="${cls}" src="${ICO(r[1])}" alt="" loading="lazy" decoding="async">` : `<span class="${cls} ib"></span>`; };

  /* ---------- 재료 셈 ---------- */
  // 안 한 레시피를 한 번씩 만들 때 드는 기본 재료 (중간 재료는 끝까지 풀어서)
  function calc(list) {
    const I = IT.I, SR = IT.S, needQ = new Map(), sup = new Map(), mid = new Map();
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    list.forEach(r => { for (let k = 6; k < r.length; k += 2) add(needQ, r[k], r[k + 1]); add(sup, r[2], r[5]); });
    const useRec = id => SR[id] && !(S.buy && I[id] && I[id][2] > 0);
    // 높이(재료 깊이)가 큰 것부터 풀면 위에서 내려오는 양이 다 모인 뒤 셈 → 개수 올림이 한 번만
    const H = new Map(), vis = new Set();
    const h = id => { if (H.has(id)) return H.get(id); if (!useRec(id) || vis.has(id)) return 0; vis.add(id); let m = 0; const s = SR[id]; for (let k = 4; k < s.length; k += 2) m = Math.max(m, h(s[k])); vis.delete(id); H.set(id, m + 1); return m + 1; };
    const done = new Set();
    for (;;) {
      let pick = null, ph = 0;
      for (const id of needQ.keys()) { if (done.has(id) || !useRec(id)) continue; const v = h(id); if (v > ph) { ph = v; pick = id; } }
      if (pick == null) break;
      done.add(pick);
      let q = needQ.get(pick); needQ.delete(pick);
      const have = sup.get(pick) || 0, use = Math.min(have, q); q -= use; // 이 구간에서 만드는 것으로 먼저 채움
      if (use) sup.set(pick, have - use);
      if (q <= 0) continue;
      const s = SR[pick], n = Math.ceil(q / (s[3] || 1));
      const o = mid.get(pick) || { id: pick, n: 0, q: 0, ct: s[0], lv: s[1], st: s[2] }; o.n += n; o.q += q; mid.set(pick, o);
      for (let k = 4; k < s.length; k += 2) add(needQ, s[k], s[k + 1] * n);
    }
    // 묶기
    const G = { cry: [], buy: [], g16: [], g17: [], g1: [], fish: [], etc: [] };
    let gil = 0;
    for (const [id, q] of needQ) {
      const r = I[id] || ['?', 0];
      const o = { id, q, r };
      if (r[7]) G.cry.push(o);
      else if (r[2] > 0) { G.buy.push(o); gil += r[2] * q; }
      else if (r[3]) G['g' + r[3]].push(o);
      else if (r[6]) G.fish.push(o);
      else G.etc.push(o);
    }
    const byName = (a, b) => a.r[0].localeCompare(b.r[0], 'ko');
    G.cry.sort((a, b) => a.id - b.id); G.buy.sort(byName); G.etc.sort(byName);
    ['g16', 'g17', 'g1'].forEach(k => G[k].sort((a, b) => (a.r[4] || 0) - (b.r[4] || 0) || byName(a, b)));
    G.fish.sort((a, b) => (a.r[6] % 1000) - (b.r[6] % 1000) || byName(a, b));
    const M = [...mid.values()].sort((a, b) => a.lv - b.lv || a.ct - b.ct || a.id - b.id);
    return { G, gil, M };
  }

  /* ---------- 그리기 ---------- */
  const jobName = ct => (IDX ? IDX.J[ct][1] : '');
  const bandName = b => (IDX ? IDX.B[b] : '');
  const isDone = id => S.done[id] != null;
  const stars = n => n ? `<span class="st" aria-label="별 ${n}개">${'★'.repeat(n)}</span>` : '';
  function rowsOf() {
    const R = RJ[S.j] || [], q = S.q.trim();
    let L = q ? R.filter(r => it(r[2])[0].includes(q)) : R.filter(r => r[1] === S.b);
    if (S.f === 'todo') L = L.filter(r => !isDone(r[0])); else if (S.f === 'done') L = L.filter(r => isDone(r[0]));
    return L;
  }
  function recRow(r) {
    const d = isDone(r[0]), nm = it(r[2])[0];
    const ings = []; for (let k = 6; k < r.length; k += 2) { const x = it(r[k]); ings.push(`<span class="ii${x[7] ? ' cr' : ''}" title="${esc(x[0])} ×${r[k + 1]}">${img(r[k], 'iic')}<em>${r[k + 1]}</em></span>`); }
    return `<div class="rw${d ? ' dn' : ''}" data-rid="${r[0]}">
      <button type="button" class="ck${d ? ' on' : ''}" data-ck="${r[0]}" aria-pressed="${d}" aria-label="${esc(nm)} ${d ? '체크 지우기' : '만들었어요'}"></button>
      ${img(r[2], 'ic')}
      <div class="nm"><b title="${esc(nm)}">${esc(nm)}</b><span class="igs">${ings.join('')}</span></div>
      <span class="lvw">${S.q.trim() ? `<span class="pl bd">${esc(bandName(r[1]))}</span>` : ''}<span class="lv">Lv ${r[3]}</span>${stars(r[4])}${r[5] > 1 ? `<span class="pl nmb yd" title="한 번에 ${r[5]}개">×${r[5]}</span>` : ''}</span></div>`;
  }
  function matRow(o) {
    const r = o.r, tags = [];
    if (r[2] > 0) tags.push(`<span class="pl tb" title="개당 ${num(r[2])}길">${num(r[2] * o.q)}길</span>`);
    if (r[3]) tags.push(`<span class="pl tg g${r[3]}">${GJ[r[3]]}${r[4] ? ' Lv ' + r[4] : ''}${r[5] ? ' ' + '★'.repeat(r[5]) : ''}</span>`);
    if (r[6]) tags.push(`<span class="pl tf">${r[6] >= 1000 ? '작살' : '낚시'}${r[6] % 1000 ? ' Lv ' + (r[6] % 1000) : ''}</span>`);
    return `<div class="mr${tags.length ? '' : ' nt'}">${img(o.id, 'mic')}<span class="mn" title="${esc(r[0])}">${esc(r[0])}</span><span class="mq">×${num(o.q)}</span>${tags.length ? `<span class="tgs">${tags.join('')}</span>` : ''}</div>`;
  }
  function side() {
    const R = RJ[S.j] || [], band = R.filter(r => r[1] === S.b), todo = band.filter(r => !isDone(r[0]));
    const head = `<div class="sbx sum"><div class="sh"><h4>재료 모아 보기</h4><span class="pl bd">${esc(jobName(S.j))} ${esc(bandName(S.b))}</span></div>
      <p class="smt">안 한 레시피 <b>${todo.length}</b>개를 한 번씩 만들 때 드는 재료예요. 중간 재료는 끝까지 풀어서 셌어요.</p>
      <label class="tgl"><input type="checkbox" data-buy${S.buy ? ' checked' : ''}><span class="sw" aria-hidden="true"></span><span>살 수 있는 중간 재료는 사기</span></label></div>`;
    if (!todo.length) return head + `<div class="sbx"><p class="smt">${band.length ? '이 구간은 모두 만들었어요. 수고하셨어요!' : '이 구간에는 레시피가 없어요.'}</p></div>`;
    const { G, gil, M } = calc(todo);
    const sec = (key, title, L, extra, note) => L.length ? `<div class="sbx mg mg-${key}"><div class="sh"><h4>${title}</h4><span class="pl nmb cnt">${L.length}</span>${extra || ''}</div>${note ? `<p class="smt sn">${note}</p>` : ''}${L.map(matRow).join('')}</div>` : '';
    const mids = M.length ? `<div class="sbx mg mg-mid"><div class="sh"><h4>직접 만들 중간 재료</h4><span class="pl nmb cnt">${M.length}</span></div>
      ${M.map(o => `<div class="mr">${img(o.id, 'mic')}<span class="mn" title="${esc(it(o.id)[0])}">${esc(it(o.id)[0])}</span><span class="mq" title="${o.q}개 필요">×${num(o.n)}</span><span class="tgs"><span class="pl tm">${esc(jobName(o.ct))} Lv ${o.lv}</span>${it(o.id)[2] > 0 ? '<span class="pl tb2">살 수도 있어요</span>' : ''}</span></div>`).join('')}
      <p class="smt sn">숫자는 만드는 횟수예요.</p></div>` : '';
    return head
      + sec('buy', '상점에서 사기', G.buy, `<span class="gil">합계 <b>${num(gil)}</b>길</span>`)
      + sec('g16', '광부로 채집', G.g16) + sec('g17', '원예가로 채집', G.g17) + sec('g1', '채집', G.g1)
      + sec('fish', '낚시', G.fish)
      + sec('etc', '그 외', G.etc, '', '상점 · 채집 · 낚시 정보가 없는 재료예요.')
      + mids
      + sec('cry', '크리스탈', G.cry);
  }
  function chipsJob() {
    return IDX.J.map(([, nm], ct) => {
      const tot = IDX.N[ct].reduce((a, b) => a + b, 0), dn = Object.values(S.done).filter(v => v === ct).length;
      return `<button type="button" class="cp${S.j === ct ? ' on' : ''}" data-j="${ct}" aria-pressed="${S.j === ct}" style="--p:${tot ? (dn / tot * 100).toFixed(1) : 0}%">${esc(nm)}${dn ? `<span class="cn">${dn}</span>` : ''}</button>`;
    }).join('');
  }
  function chipsBand() {
    const R = RJ[S.j] || [], dn = IDX.B.map(() => 0);
    R.forEach(r => { if (isDone(r[0])) dn[r[1]]++; });
    return IDX.B.map((nm, b) => { const n = IDX.N[S.j][b]; if (!n) return ''; const all = dn[b] >= n;
      return `<button type="button" class="cp bp${S.b === b && !S.q.trim() ? ' on' : ''}${all ? ' full' : ''}" data-b="${b}" aria-pressed="${S.b === b}" style="--p:${(dn[b] / n * 100).toFixed(1)}%">${esc(nm)}<span class="cn">${all ? '✓' : dn[b] + '/' + n}</span></button>`; }).join('');
  }
  function listHtml(L) {
    if (!L.length) return `<div class="em">${S.q.trim() ? '찾는 레시피가 없어요' : S.f === 'done' ? '아직 체크한 레시피가 없어요' : S.f === 'todo' ? '이 구간은 모두 만들었어요' : '레시피가 없어요'}</div>`;
    return L.slice(0, CH).map(recRow).join('') + (L.length > CH ? '<div class="more" data-more="' + CH + '">더 불러오는 중…</div>' : '');
  }
  let curL = [];
  function wireMore() {
    if (io) { io.disconnect(); io = null; }
    const m = body && body.querySelector('[data-more]'); if (!m) return;
    const go = () => { const at = +m.dataset.more, nx = curL.slice(at, at + CH); m.insertAdjacentHTML('beforebegin', nx.map(recRow).join('')); if (at + CH >= curL.length) { m.remove(); if (io) io.disconnect(); io = null; } else m.dataset.more = at + CH; };
    if ('IntersectionObserver' in window) { io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) go(); }, { rootMargin: '600px' }); io.observe(m); }
    else m.addEventListener('click', go);
  }
  function listBlock() {
    const L = rowsOf(); curL = L;
    const all = L.length && L.every(r => isDone(r[0])), q = S.q.trim();
    return `<div class="lh"><button type="button" class="ck${all ? ' on' : ''}" data-all aria-pressed="${!!all}" aria-label="지금 보이는 ${L.length}개 ${all ? '체크 모두 지우기' : '모두 체크'}"${L.length ? '' : ' disabled'}></button><span class="lt" data-all>전체 체크</span><span class="lc">${q ? `${esc(jobName(S.j))} 모든 구간에서 ${L.length}개 찾았어요` : `지금 보이는 ${L.length}개`}</span></div>
      <div class="ls" data-list>${listHtml(L)}</div>`;
  }
  function draw() {
    if (!body) return;
    if (!IDX || !IT || !RJ[S.j]) { body.innerHTML = err ? `<div class="em"><b>제작수첩을 못 불러왔어요</b><br>${esc(err.message)}</div>` : '<div class="em">제작수첩 불러오는 중…</div>'; return; }
    if (!IDX.N[S.j][S.b]) { const b = IDX.N[S.j].findIndex(n => n > 0); S.b = b < 0 ? 0 : b; }
    const tot = IDX.N[S.j].reduce((a, b) => a + b, 0), dn = Object.values(S.done).filter(v => v === S.j).length;
    const R = RJ[S.j], bandTodo = R.filter(r => r[1] === S.b && !isDone(r[0])).length;
    body.innerHTML = `<div class="hd"><h2>🔨 제작수첩 <small>${esc(jobName(S.j))} ${dn}/${tot}</small></h2><span class="sp"></span><span class="loc" title="로그인 저장은 아직 없어요">💾 이 브라우저에만 저장돼요</span></div>
      <div class="rowc jobs" role="group" aria-label="제작 직업">${chipsJob()}</div>
      <div class="rowc bands" role="group" aria-label="수첩 구간">${chipsBand()}</div>
      <div class="fl"><div class="seg" role="group" aria-label="보기">${[['all', '전체'], ['todo', '안 한 것'], ['done', '한 것']].map(([k, t]) => `<button type="button" class="cp sm${S.f === k ? ' on' : ''}" data-f="${k}" aria-pressed="${S.f === k}">${t}</button>`).join('')}</div>
        <input type="search" class="qi" data-q placeholder="레시피 이름 찾기 (모든 구간)" value="${esc(S.q)}" aria-label="레시피 이름 찾기"></div>
      <div class="tabs" role="tablist"><button type="button" role="tab" class="cp sm${S.tab === 'list' ? ' on' : ''}" data-tab="list" aria-selected="${S.tab === 'list'}">레시피</button><button type="button" role="tab" class="cp sm${S.tab === 'mat' ? ' on' : ''}" data-tab="mat" aria-selected="${S.tab === 'mat'}">재료 모아 보기<span class="cn">${bandTodo}</span></button></div>
      <div class="gr t-${S.tab}"><div class="mn2" data-main>${listBlock()}</div><aside class="sd" data-side>${side()}</aside></div>`;
    wireMore();
  }
  function redrawList() {
    const m = body && body.querySelector('[data-main]'); if (!m) return draw();
    m.innerHTML = listBlock(); wireMore();
    const bs = body.querySelector('.bands'); if (bs) bs.innerHTML = chipsBand();
  }
  function refresh() { // 체크 뒤: 스크롤 지키며 다시 그림
    const y = host ? host.scrollTop : 0, wy = scrollY; draw(); if (host) host.scrollTop = y; if (scrollY !== wy) scrollTo(0, wy);
  }
  // 바뀐 칸만 고치기 (속성 · 안쪽 글) — 진행 막대(--p)가 새로 그려지지 않고 이어서 차오르게
  function patch(el, html) {
    if (!el) return; const t = document.createElement('div'); t.innerHTML = html;
    const a = el.children, b = t.children; if (a.length !== b.length) { el.innerHTML = html; return; }
    for (let i = 0; i < b.length; i++) {
      const x = a[i], y = b[i]; if (x.outerHTML === y.outerHTML) continue;
      if (x.tagName !== y.tagName) { el.innerHTML = html; return; }
      [...x.attributes].forEach(at => { if (!y.hasAttribute(at.name)) x.removeAttribute(at.name); });
      [...y.attributes].forEach(at => { if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value); });
      if (x.innerHTML !== y.innerHTML) x.innerHTML = y.innerHTML;
    }
  }
  function afterCheck() { // 체크 뒤: 줄 · 개수 · 칩 · 재료만 그 자리에서 고침 (취소선 애니메이션이 보이게)
    if (!body || !IDX || !RJ[S.j]) return refresh();
    body.querySelectorAll('.rw[data-rid]').forEach(w => {
      const d = isDone(+w.dataset.rid); if (w.classList.contains('dn') === d) return;
      w.classList.toggle('dn', d); const b = w.querySelector('[data-ck]'), n = w.querySelector('.nm b');
      if (b) { b.classList.toggle('on', d); b.setAttribute('aria-pressed', d); b.setAttribute('aria-label', `${n ? n.title : ''} ${d ? '체크 지우기' : '만들었어요'}`); }
    });
    const tot = IDX.N[S.j].reduce((a, b) => a + b, 0), dn = Object.values(S.done).filter(v => v === S.j).length;
    const sm = body.querySelector('.hd h2 small'); if (sm) sm.textContent = `${jobName(S.j)} ${dn}/${tot}`;
    patch(body.querySelector('.jobs'), chipsJob()); patch(body.querySelector('.bands'), chipsBand());
    const all = curL.length && curL.every(r => isDone(r[0])), ab = body.querySelector('button[data-all]');
    if (ab) { ab.classList.toggle('on', !!all); ab.setAttribute('aria-pressed', !!all); ab.setAttribute('aria-label', `지금 보이는 ${curL.length}개 ${all ? '체크 모두 지우기' : '모두 체크'}`); }
    const mc = body.querySelector('[data-tab="mat"] .cn'); if (mc) mc.textContent = (RJ[S.j] || []).filter(r => r[1] === S.b && !isDone(r[0])).length;
    const sd = body.querySelector('[data-side]'); if (sd) { const y = sd.scrollTop; sd.innerHTML = side(); sd.scrollTop = y; }
    if (S.f !== 'all') { clearTimeout(ckT); ckT = setTimeout(() => { if (body) refresh(); }, RM() ? 0 : 450); } // 「안 한 것/한 것」: 선이 다 그어진 뒤 빼기
  }
  function pickJob(j) {
    S.j = j; S.q = ''; saveS();
    if (RJ[j]) { S.b = Math.min(S.b, IDX.B.length - 1); draw(); return; }
    draw(); need(j).then(draw);
  }
  function onClick(ev) {
    const t = ev.target;
    const j = t.closest('[data-j]'); if (j) { pickJob(+j.dataset.j); return; }
    const b = t.closest('[data-b]'); if (b) { S.b = +b.dataset.b; S.q = ''; saveS(); draw(); return; }
    const f = t.closest('[data-f]'); if (f) { S.f = f.dataset.f; saveS(); refresh(); return; }
    const tb = t.closest('[data-tab]'); if (tb) { S.tab = tb.dataset.tab; refresh(); return; }
    const ck = t.closest('[data-ck]'); if (ck) { const id = +ck.dataset.ck; if (isDone(id)) delete S.done[id]; else S.done[id] = S.j; saveS(); afterCheck(); return; }
    if (t.closest('[data-all]')) { const L = curL; if (!L.length) return; const on = !L.every(r => isDone(r[0])); L.forEach(r => { if (on) S.done[r[0]] = S.j; else delete S.done[r[0]]; }); saveS(); afterCheck(); return; }
  }
  function onInput(ev) {
    if (ev.type === 'input' && ev.target.matches('[data-q]')) { S.q = ev.target.value; redrawList(); }
    else if (ev.type === 'change' && ev.target.matches('[data-buy]')) { S.buy = ev.target.checked; saveS(); const s = body.querySelector('[data-side]'); if (s) s.innerHTML = side(); }
  }

  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jbc-css'; css.textContent = `
.jbc{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--ac2:#efedff;--ok:#16a36a;--okb:#effaf4;--card:#fff;--soft:#f4f2fa;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jbc *{box-sizing:border-box}
.jbc .hd{display:flex;align-items:center;gap:10px;margin:2px 0 10px;flex-wrap:wrap}.jbc .hd h2{margin:0;font-size:19px;line-height:26px;white-space:nowrap}.jbc .hd h2 small{font-size:13px;color:var(--sub);font-weight:700;margin-left:6px}.jbc .hd .sp{flex:1}
.jbc .loc{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:var(--sub);background:var(--soft);white-space:nowrap;word-break:keep-all}
.jbc .rowc{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
@property --p{syntax:'<percentage>';inherits:true;initial-value:0%}
.jbc .cp{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:30px;line-height:30px;padding:1px 12px 0;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:13px;line-height:30px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none}
.jbc .cp::before{content:'';position:absolute;left:0;bottom:0;top:0;width:var(--p,0%);z-index:-1;background:linear-gradient(90deg,#93dcc2,#c9f0e1);opacity:.55;pointer-events:none;transition:width .5s ease}
.jbc .cp.on{background:var(--ac2);border-color:#d6cffc;color:var(--pri)}.jbc .cp.full{border-color:#9fdcc2}
.jbc .cp .cn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;line-height:18px;min-width:18px;padding:1px 6px 0;border-radius:999px;font-size:11px;font-weight:800;background:#0000000d;color:var(--sub);font-variant-numeric:tabular-nums}
.jbc .cp.on .cn{background:#6d4fe01f;color:var(--pri)}
.jbc .cp.sm{height:28px;line-height:28px;padding:1px 12px 0}
.jbc .cp:focus-visible,.jbc .ck:focus-visible,.jbc .qi:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jbc .fl{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:4px 0 12px}.jbc .seg{display:flex;gap:4px}
.jbc .qi{height:30px;border-radius:999px;border:1px solid var(--line);padding:0 14px;font:inherit;font-size:13px;min-width:180px;flex:1;max-width:320px;background:var(--card);color:inherit}
.jbc .tabs{display:none;gap:4px;margin-bottom:10px}
.jbc .gr{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:16px;align-items:start}
.jbc .sd{position:sticky;top:8px;display:grid;gap:10px;max-height:calc(100vh - 16px);overflow:auto;padding-bottom:4px;overscroll-behavior:contain}
.jbc .lh{display:flex;align-items:center;gap:10px;padding:2px 12px 8px;white-space:nowrap}.jbc .lt{font-size:13.5px;font-weight:800;cursor:pointer}.jbc .lc{font-size:12px;color:var(--sub);overflow:hidden;text-overflow:ellipsis}
.jbc .ls{display:grid;gap:5px}
.jbc .rw{display:grid;grid-template-columns:26px 34px minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 12px;background:var(--card);border:1px solid var(--line);border-radius:12px;content-visibility:auto;contain-intrinsic-size:auto 52px}
.jbc .rw.dn{background:var(--okb)}.jbc .rw.dn .nm b{color:var(--sub);background-size:100% 1.5px}
.jbc .ck{width:24px;height:24px;border-radius:7px;border:1.5px solid #cfc9e4;background:var(--card);color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:24px;flex:none;position:relative}.jbc .ck.on{background:var(--ok);border-color:var(--ok)}.jbc .ck.on::after{content:'';position:absolute;left:50%;top:50%;width:5px;height:10px;margin:-6.5px 0 0 -3px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:rotate(45deg);box-sizing:content-box}.jbc .ck:disabled{opacity:.4;cursor:default}
.jbc .ic{width:34px;height:34px;border-radius:7px;display:block;background:var(--soft)}
.jbc .ib{display:block;background:var(--soft)}
.jbc .nm{display:flex;flex-direction:column;gap:3px;min-width:0}.jbc .nm b{font-size:14px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;align-self:flex-start;max-width:100%;background:linear-gradient(currentColor,currentColor) no-repeat left 0 top 56%/0% 1.5px;transition:background-size .35s ease,color .35s ease} /* 취소선: 체크하면 왼쪽→오른쪽으로 그어짐 */
.jbc .igs{display:flex;gap:6px;flex-wrap:nowrap;overflow:hidden;min-width:0}
.jbc .ii{display:inline-flex;align-items:center;gap:2px;font-size:11px;color:var(--sub);white-space:nowrap;flex:none}.jbc .ii em{font-style:normal;font-weight:700;font-variant-numeric:tabular-nums}.jbc .iic{width:18px;height:18px;border-radius:4px;display:block}.jbc .ii.cr{opacity:.75}
.jbc .lvw{display:flex;align-items:center;gap:4px;white-space:nowrap}
.jbc .pl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;flex:none}
.jbc .pl.nmb{padding-top:1px;font-variant-numeric:tabular-nums}
.jbc .lv{display:inline-block;min-width:44px;text-align:right;font-size:12px;font-weight:700;color:#4a3d9a;white-space:nowrap;font-variant-numeric:tabular-nums}.jbc .pl.bd{background:var(--ac2);color:var(--pri)}.jbc .pl.yd{background:#fff3df;color:#9a5b00}
.jbc .st{color:#e3a21a;font-size:11px;letter-spacing:-1px}
.jbc .em{padding:30px;text-align:center;color:var(--sub)}.jbc .more{padding:14px;text-align:center;color:var(--sub);font-size:12px}
.jbc .sbx{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}.jbc .sbx h4{margin:0;font-size:13.5px;line-height:22px;white-space:nowrap}
.jbc .sh{display:flex;align-items:center;gap:6px;margin-bottom:6px}.jbc .sh .gil{margin-left:auto;font-size:12.5px;color:var(--sub);white-space:nowrap}.jbc .sh .gil b{color:#9a5b00;font-size:14px;font-variant-numeric:tabular-nums}
.jbc .sum{background:#f6f4ff}.jbc .sum .pl.bd{margin-left:auto}
.jbc .smt{margin:0;font-size:12.5px;color:var(--sub);line-height:1.6}.jbc .smt.sn{margin:2px 0 4px;font-size:11.5px}
.jbc .pl.cnt{background:var(--soft);color:var(--sub);min-width:24px;height:20px;line-height:20px;font-size:11px}
.jbc .tgl{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}.jbc .tgl input{position:absolute;opacity:0;width:1px;height:1px}
.jbc .tgl .sw{position:relative;width:34px;height:20px;border-radius:999px;background:#d9d4ea;transition:background .2s;flex:none}.jbc .tgl .sw::after{content:'';position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0003;transition:transform .2s}
.jbc .tgl input:checked+.sw{background:var(--pri)}.jbc .tgl input:checked+.sw::after{transform:translateX(14px)}.jbc .tgl input:focus-visible+.sw{outline:2px solid var(--pri);outline-offset:2px}
.jbc .mr{display:grid;grid-template-columns:24px minmax(0,1fr) auto;grid-template-areas:"i n q" "i t t";column-gap:8px;row-gap:3px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}
.jbc .mr .mic{grid-area:i;width:24px;height:24px;border-radius:5px;display:block;align-self:start;margin-top:1px}.jbc .mr .mn{grid-area:n;font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}.jbc .mr .mq{grid-area:q;font-size:13px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .mr .tgs{grid-area:t;display:flex;flex-wrap:wrap;gap:4px}
.jbc .pl.tb{background:#fff3df;color:#9a5b00}.jbc .pl.tb2{background:#fbf6ec;color:#a07a3a}
.jbc .pl.g16{background:#fbeee3;color:#9b4e12}.jbc .pl.g17{background:#e7f6e9;color:#22773a}.jbc .pl.g1{background:#eef3e6;color:#5a6b2a}
.jbc .pl.tf{background:#e5f1fb;color:#1d6aa8}.jbc .pl.te{background:#f1f0f4;color:var(--sub)}.jbc .pl.tm{background:var(--ac2);color:var(--pri)}
.jbc .mr.nt{grid-template-areas:"i n q"}.jbc .mr.nt .mic{align-self:center;margin-top:0}
@media(max-width:980px){.jbc .gr{grid-template-columns:minmax(0,1fr) 320px}}
@media(max-width:860px){.jbc .tabs{display:flex}.jbc .gr{grid-template-columns:minmax(0,1fr)}.jbc .sd{position:static;max-height:none;overflow:visible}.jbc .gr.t-list .sd,.jbc .gr.t-mat .mn2{display:none}
 .jbc .rowc{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px;margin-left:-2px;padding-left:2px}.jbc .rowc::-webkit-scrollbar{display:none}.jbc .qi{max-width:none}}
@media(max-width:520px){.jbc .rw{grid-template-columns:24px 30px minmax(0,1fr);gap:4px 8px;padding:7px 10px}.jbc .ic{width:30px;height:30px}.jbc .lvw{grid-column:3;grid-row:2}.jbc .lv{min-width:0;text-align:left}.jbc .rw .igs{display:none}.jbc .rw .ck{grid-row:1/3}.jbc .rw .ic{grid-row:1/3}.jbc .rw .nm{grid-column:3;grid-row:1}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jbc{--ink:#eceaf3;--sub:#a09cb0;--line:#3a3550;--ac2:#2c2750;--okb:#1d3329;--card:#24212f;--soft:#2e2a3c}
 :root:not([data-theme=light]) .jbc .sum{background:#2a2645}:root:not([data-theme=light]) .jbc .cp.on{border-color:#4b4380;color:#c9bcff}:root:not([data-theme=light]) .jbc .cp .cn{background:#ffffff14}
 :root:not([data-theme=light]) .jbc .lv{color:#c9bcff}:root:not([data-theme=light]) .jbc .pl.bd,:root:not([data-theme=light]) .jbc .pl.tm{color:#c9bcff}
 :root:not([data-theme=light]) .jbc .pl.yd,:root:not([data-theme=light]) .jbc .pl.tb{background:#3a2f17;color:#f0c46a}:root:not([data-theme=light]) .jbc .pl.tb2{background:#2f2a20;color:#cfb27a}:root:not([data-theme=light]) .jbc .sh .gil b{color:#f0c46a}
 :root:not([data-theme=light]) .jbc .pl.g16{background:#3b2618;color:#f2b07a}:root:not([data-theme=light]) .jbc .pl.g17{background:#1b3322;color:#86d79b}:root:not([data-theme=light]) .jbc .pl.g1{background:#2a301d;color:#c3d18c}
 :root:not([data-theme=light]) .jbc .pl.tf{background:#182c3d;color:#8cc4f0}:root:not([data-theme=light]) .jbc .pl.te{background:#2e2a3c}
 :root:not([data-theme=light]) .jbc .ck{border-color:#5a5373}:root:not([data-theme=light]) .jbc .tgl .sw{background:#4a4560}:root:not([data-theme=light]) .jbc .cp::before{background:linear-gradient(90deg,#2f6b55,#24493d)}}
:root[data-theme=dark] .jbc{--ink:#eceaf3;--sub:#a09cb0;--line:#3a3550;--ac2:#2c2750;--okb:#1d3329;--card:#24212f;--soft:#2e2a3c}
:root[data-theme=dark] .jbc .sum{background:#2a2645}:root[data-theme=dark] .jbc .cp.on{border-color:#4b4380;color:#c9bcff}:root[data-theme=dark] .jbc .cp .cn{background:#ffffff14}
:root[data-theme=dark] .jbc .lv{color:#c9bcff}:root[data-theme=dark] .jbc .pl.bd,:root[data-theme=dark] .jbc .pl.tm{color:#c9bcff}
:root[data-theme=dark] .jbc .pl.yd,:root[data-theme=dark] .jbc .pl.tb{background:#3a2f17;color:#f0c46a}:root[data-theme=dark] .jbc .pl.tb2{background:#2f2a20;color:#cfb27a}:root[data-theme=dark] .jbc .sh .gil b{color:#f0c46a}
:root[data-theme=dark] .jbc .pl.g16{background:#3b2618;color:#f2b07a}:root[data-theme=dark] .jbc .pl.g17{background:#1b3322;color:#86d79b}:root[data-theme=dark] .jbc .pl.g1{background:#2a301d;color:#c3d18c}
:root[data-theme=dark] .jbc .pl.tf{background:#182c3d;color:#8cc4f0}:root[data-theme=dark] .jbc .pl.te{background:#2e2a3c}
:root[data-theme=dark] .jbc .ck{border-color:#5a5373}:root[data-theme=dark] .jbc .tgl .sw{background:#4a4560}:root[data-theme=dark] .jbc .cp::before{background:linear-gradient(90deg,#2f6b55,#24493d)}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 (공통 규칙이 덮지 않게 선택자를 세게)
   위 여백은 Pretendard 로 80·90·100·125% 에서 잉크를 재서 맞춤: 글자 알약 0 · 숫자 알약 1px · 칩 1px (위아래 차이 1.2px 안) */
.jbc .pl.pl{line-height:22px}.jbc .pl.cnt.cnt{line-height:20px}.jbc .cp.cp{line-height:30px}.jbc .cp.sm.sm{line-height:28px}.jbc .cp .cn.cn{line-height:18px}
@media(prefers-reduced-motion:reduce){.jbc .cp::before,.jbc .tgl .sw,.jbc .tgl .sw::after,.jbc .nm b{transition:none}}
`; document.head.appendChild(css);
  }
  // 아이콘을 못 받으면 한 번만 다시 (아이콘 서버가 잠깐 막을 때)
  function onImgErr(ev) {
    const m = ev.target; if (!m || m.tagName !== 'IMG' || !root || !root.contains(m)) return;
    if (m.dataset.r) { m.style.visibility = 'hidden'; return; }
    m.dataset.r = '1'; const u = m.src; setTimeout(() => { m.src = u + '&r=1'; }, 900);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readS(); addCss(); host = el;
    host.innerHTML = '<div class="jbc"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onInput); root.addEventListener('error', onImgErr, true);
    draw();
    need(S.j).then(draw);
  }
  function unmount() { clearTimeout(ckT); if (io) { io.disconnect(); io = null; } if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); root.removeEventListener('error', onImgErr, true); } root = body = null; }
  window.JamBookCraft = { mount, unmount, _calc: list => calc(list), _state: () => S, _data: () => ({ IDX, IT, RJ }) };
})();
