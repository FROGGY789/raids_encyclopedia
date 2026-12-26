/* 💬 상용구 사전 (기타 게시판의 탭) — 게임 안 상용구(자동 번역 낱말) 가운데 웃긴 것 모음 + 이어 붙이는 자석판
 *   window.JamEtcPhr.mount(el) / unmount() — etc.js 가 탭을 처음 누를 때 이 파일을 받아 부름 · 권한 etc.phr
 *   자료: data/etc/phr.json (고른 것 · 조합) · data/etc/phr-all.json (전체 이름 · 찾기 칸에 글을 넣을 때만 받음) · 그림 assets/phr — tools/phrase-build.py
 *   저장: 「내 상용구」 ☆ = 이 브라우저(jamkeon.etc.phr) + 로그인하고 권한 etc.sync 가 「쓰기」면 계정(/api/phr · 나중에 고친 것이 이김)
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now()), KEY = 'jamkeon.etc.phr', MAX = 8, RM = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let D = null, A = null, aP = null, BY = null, SEN = [], NAM = [], root = null, g = '', qs = '', now = null, L = [], seq = 0, lastC = -1, sT = 0;
  // 문장 끝에 붙이기 좋은 말 = 마침표 · 물음표 · 느낌표로 끝나는 것
  const isS = t => /[.?!]$/.test(t);
  // 게임에서 치는 글자: 첫 낱말 (한 글자뿐이면 다음 낱말까지)
  const key = t => { const w = t.split(' '); return w[0].replace(/[!?.,]+$/, '').length < 2 && w[1] ? w[0] + ' ' + w[1] : w[0]; };
  const img = (r, s) => r && r[3] ? `<img src="./assets/phr/${r[3]}.webp?v=${VER}" width="${s}" height="${s}" alt="" loading="lazy" decoding="async" draggable="false">` : `<i class="em" style="width:${s}px;height:${s}px;font-size:${Math.round(s * .5)}px" aria-hidden="true">${r && r.e || '💬'}</i>`;
  const chat = t => `<span class="aq">${esc(t)}</span>`;
  /* ---------- 내 상용구 저장 ---------- */
  const AU = () => window.JamAuth, uid = () => { const a = AU(), u = a && a.active && a.ready && a.user; return u && a.phrGet && a.can('etc.sync') === 'w' ? String(u.id) : ''; };
  const okS = o => ({ l: Array.isArray(o && o.l) ? [...new Set(o.l.filter(x => typeof x === 'string' && /^[A-Za-z]{1,20}\d{1,7}$/.test(x)))].slice(0, 300) : [], u: +(o && o.u) || 0 });
  let st = okS({}), acc = '', srv = 0, sv = '', pT = 0, busy = false, again = 0;
  const lk = () => acc ? KEY + '.u' + acc : KEY, rd = () => { try { return JSON.parse(localStorage.getItem(lk())) || {}; } catch (e) { return {}; } }, wr = () => { try { localStorage.setItem(lk(), JSON.stringify(st)); } catch (e) {} };
  const svTx = () => { const e = root && root.querySelector('.ph-sv'); if (e) e.textContent = acc ? sv === 'er' ? '계정에 못 넣었어요 · 이 브라우저에는 있어요' : sv === 'ok' ? '☆ 내 상용구는 내 계정에 저장돼요' : '계정에 저장하는 중이에요' : '☆ 내 상용구는 이 브라우저에만 저장돼요'; };
  function save() { st.u = Date.now(); wr(); if (acc) { sv = 'wt'; svTx(); clearTimeout(pT); pT = setTimeout(push, 600); } }
  async function push() {
    if (!acc) return; if (busy) { again = 1; return; } busy = true; const id = acc, sent = JSON.stringify(st); let more = 0;
    try { const r = await AU().phrSave({ d: st, s: srv }); if (acc === id) { srv = r.t || 0; if (r.x) { const f = okS(r.d); st = okS({ l: [...st.l, ...f.l], u: Date.now() }); wr(); wall(); more = 1; } else { sv = 'ok'; if (JSON.stringify(st) !== sent) more = 1; } } }
    catch (e) { if (acc === id) { if (e.status === 404 || e.status === 403) { const o = st; acc = ''; sv = ''; st = o; wr(); } else sv = 'er'; } }
    busy = false; svTx(); if (acc && (more || again)) { again = 0; clearTimeout(pT); pT = setTimeout(push, 300); }
  }
  function loadSt() {
    acc = ''; const loc = okS(rd()); acc = uid(); const own = okS(rd()); st = own.u >= loc.u ? own : loc; srv = 0; sv = ''; if (!acc) return; const id = acc; sv = 'wt';
    AU().phrGet().then(r => { if (acc !== id) return; srv = r.t || 0; const f = okS(r.d); if (f.u > st.u) { st = f; wr(); wall(); } else if (st.u > f.u) push(); sv = 'ok'; svTx(); }, e => { if (acc !== id) return; if (e.status === 404 || e.status === 403) { acc = ''; sv = ''; } else sv = 'er'; svTx(); });
  }
  const fav = r => r && st.l.includes(r[4]);
  /* ---------- 자료 ---------- */
  const load = () => D ? Promise.resolve() : fetch('./data/etc/phr.json?v=' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    D = j; BY = new Map(); j.G.forEach(([n, e, l]) => l.forEach(r => { r.e = e; r.g = n; BY.set(r[0], r); })); j.X.forEach(r => { r.e = '💬'; r.g = ''; BY.set(r[0], r); });
    const all = [...BY.values()]; SEN = all.filter(r => isS(r[0])); NAM = all.filter(r => !isS(r[0]));
  });
  const loadAll = () => A ? Promise.resolve() : (aP = aP || fetch('./data/etc/phr-all.json?v=' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { A = []; j.G.forEach(([n, l]) => l.forEach(t => A.push([t, n]))); }, e => { aP = null; throw e; }));
  const rnd = a => a[Math.random() * a.length | 0];
  const today = () => { const d = Math.floor((Date.now() + 9 * 36e5) / 864e5), l = D.G.flatMap(x => x[2]).filter(r => r[3]); return l[(d * 7919) % l.length]; }; // 날마다 하나 (한국 자정에 바뀜)
  const say = m => { const e = root && root.querySelector('.ph-say'); if (!e) return; e.textContent = m; e.classList.add('on'); clearTimeout(sT); sT = setTimeout(() => e.classList.remove('on'), 1800); };
  /* ---------- 그리기 ---------- */
  const STAR = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 2.6l2.3 4.7 5.200.8-3.700 3.600.9 5.200-4.700-2.500-4.700 2.500.9-5.200L2.500 8.100l5.200-.8z" fill="var(--sf,none)" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></svg>';
  function shell() {
    root.innerHTML = `<div class="ph-top"><section class="ph-hero" aria-live="polite"></section><section class="ph-cb"><h2>이어 붙이면 더 웃겨요</h2><div class="cl"></div><button type="button" class="ph-t" data-a="more">다른 조합 보기</button></section></div>
      <section class="ph-bd"><div class="h"><h2>상용구 자석판</h2><p>아래 스티커를 누르면 여기에 붙어요. 끌어서 순서를 바꾸고, 누르면 떨어져요.</p></div><div class="ln" role="list" aria-label="자석판"></div><div class="cv"><span>채팅에서는</span><p></p></div>
      <div class="ft"><button type="button" class="ph-b" data-a="mix">🎲 아무렇게나 붙이기</button><button type="button" class="ph-b o" data-a="copy">글로 복사</button><button type="button" class="ph-b o" data-a="clr">비우기</button><p class="tp"></p></div></section>
      <div class="ph-fl"><label class="ph-q"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="8.700" cy="8.700" r="5.700"/><path d="M13 13l4 4"/></svg><input type="search" placeholder="전체 상용구 ${D.n.toLocaleString('ko-KR')}개에서 찾기" aria-label="상용구 찾기" autocomplete="off" maxlength="30"></label><div class="ch" role="group" aria-label="언제 쓰는 말"></div></div>
      <div class="ph-w"></div><p class="ph-sv"></p><div class="ph-say" role="status"></div>`;
    root.querySelector('.ph-q input').value = qs; hero(now || today(), 1); combos(); chips(); wall(1); board(); svTx();
  }
  function hero(r, first) {
    now = r; const e = root.querySelector('.ph-hero'), f = fav(r), t = r === today();
    e.innerHTML = `<div class="pc">${img(r, 170)}</div><div class="tx"><small>${t ? '오늘의 상용구' : '뽑은 상용구'}</small><h2 class="${r[0].length > 12 ? 's2' : r[0].length > 8 ? 's1' : ''}">${esc(r[0])}</h2><p>${esc(r[2])}<span>·</span><kbd>${esc(key(r[0]))}</kbd> 치고 <kbd>Tab</kbd></p><div class="bt"><button type="button" data-a="pick">🎲 아무거나 뽑기</button><button type="button" class="o" data-a="add">자석판에 붙이기</button><button type="button" class="o st${f ? ' on' : ''}" data-fv="${r[4]}" aria-pressed="${f}" aria-label="내 상용구에 넣기" data-jtip="내 상용구">${STAR}</button></div></div>`;
    if (!first && !RM.matches) { e.querySelector('.pc').animate([{ transform: 'rotate(-40deg) scale(.4)', opacity: 0 }, { transform: 'rotate(4deg) scale(1.08)', opacity: 1, offset: .65 }, { transform: 'rotate(-6deg)' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); e.querySelector('h2').animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' }); }
  }
  let cAt = 0;
  function combos(mv) {
    const e = root.querySelector('.cl'), n = 5, l = Array.from({ length: n }, (_, i) => (cAt + i) % D.C.length);
    e.innerHTML = l.map(i => { const [w, t] = D.C[i]; return `<button type="button" data-cb="${i}">${img(BY.get(w[0]), 38)}<span><small>${esc(t)}</small><b>${w.map(x => `<i>${esc(x)}</i>`).join(' ')}</b></span></button>`; }).join('');
    if (mv && !RM.matches) [...e.children].forEach((c, i) => c.animate([{ transform: 'translateX(18px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 35, easing: 'ease-out', fill: 'backwards' }));
  }
  function chips() {
    const n = D.G.reduce((a, x) => a + x[2].length, 0), c = root.querySelector('.ch');
    c.innerHTML = [['', '전체', n], ['*', '☆ 내 상용구', st.l.length], ...D.G.map(x => [x[0], x[1] + ' ' + x[0], 0])].map(([k, t, m]) => `<button type="button" data-g="${esc(k)}" class="${k === g ? 'on' : ''}" aria-pressed="${k === g}">${esc(t)}${m ? `<small>${m}</small>` : ''}</button>`).join('');
  }
  const TN = ['#ffe3e3', '#e3f3ff', '#e6f8e2', '#fff1cf', '#efe6ff', '#ffe6f4', '#dcf6f2'];
  const stk = (r, i, sub) => `<div class="sk" style="--b:var(--t${i * 3 % 7})"><button type="button" class="p" data-add="${esc(r[0])}">${img(r, 84)}<b class="${r[0].length > 13 ? 'l2' : r[0].length > 8 ? 'l1' : ''}">${esc(r[0])}</b><small>${esc(sub)}</small></button>${r[4] ? `<button type="button" class="st${fav(r) ? ' on' : ''}" data-fv="${r[4]}" aria-pressed="${fav(r)}" aria-label="${esc(r[0])} 내 상용구에 넣기">${STAR}</button>` : ''}</div>`;
  let lim = 60, ob = null;
  // 전체 보기: 묶음을 섞어서 (날마다 같은 차례)
  const mixed = () => { const o = [], m = Math.max(...D.G.map(x => x[2].length)); for (let i = 0; i < m; i++) D.G.forEach(x => { if (x[2][i]) o.push(x[2][i]); }); return o; };
  function wall(first) {
    if (!root || !D) return; const w = root.querySelector('.ph-w'); if (!w) return; if (ob) { ob.disconnect(); ob = null; }
    const nq = qs.replace(/\s+/g, '').toLowerCase(); let l, plain = [], msg = '';
    if (nq) {
      const hit = t => t.replace(/\s+/g, '').toLowerCase().includes(nq); l = [...BY.values()].filter(r => hit(r[0]));
      if (A) { const s = new Set(l.map(r => r[0])), u = new Set(); plain = A.filter(([t]) => hit(t) && !s.has(t) && !u.has(t) && u.add(t)); if (!l.length && !plain.length) msg = `「${esc(qs)}」 상용구를 찾지 못했어요.`; }
      else { msg = l.length ? '' : '찾는 중이에요…'; loadAll().then(() => wall(1), () => { if (root) { const e = root.querySelector('.ph-w .em0'); if (e) e.textContent = '전체 상용구를 불러오지 못했어요. 잠시 뒤에 다시 찾아 주세요.'; } }); }
    } else if (g === '*') { l = st.l.map(k => [...BY.values()].find(r => r[4] === k)).filter(Boolean); if (!l.length) msg = '스티커 오른쪽 위 ☆ 을 누르면 여기에 모여요.'; }
    else l = g ? (D.G.find(x => x[0] === g) || [0, 0, []])[2] : mixed();
    const n = l.length; w.innerHTML = (l.length ? `<div class="gr">${l.slice(0, lim).map((r, i) => stk(r, i, nq || g ? r[2] : r.g || r[2])).join('')}</div>` : '') + (plain.length ? `<h3 class="ph-ot">그 밖의 상용구 <small>${plain.length}</small></h3><div class="pl">${plain.slice(0, lim * 2).map(([t, k]) => `<button type="button" data-add="${esc(t)}"><b>${esc(t)}</b><small>${esc(k)}</small></button>`).join('')}</div>` : '') + (msg ? `<p class="em0">${msg}</p>` : '') + (n > lim || plain.length > lim * 2 ? '<i class="end"></i>' : '');
    const end = w.querySelector('.end'); if (end) { ob = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { lim += 60; wall(1); } }, { rootMargin: '600px' }); ob.observe(end); }
    if (!first && !RM.matches) [...w.querySelectorAll('.sk')].slice(0, 24).forEach((c, i) => c.animate([{ transform: 'translateY(14px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 12, easing: 'ease-out', fill: 'backwards' }));
  }
  /* ---------- 자석판 ---------- */
  const rows = t => BY.get(t) || [t, '', '', 0, ''], TILT = [-1.6, 1.2, -.6, 2, -1, .8];
  // 자리가 바뀌면 원래 있던 곳에서 미끄러져 옴
  function board(fromEl) {
    const e = root.querySelector('.ln'), was = new Map([...e.querySelectorAll('.mg')].map(x => [x.dataset.i, x.getBoundingClientRect()])), src = fromEl && fromEl.getBoundingClientRect();
    e.innerHTML = L.length ? L.map(m => { const r = rows(m.t); return `<button type="button" role="listitem" class="mg${r[3] ? '' : ' n'}" data-i="${m.i}" style="--r:${TILT[m.i % 6]}deg" aria-label="${esc(m.t)} 떼기">${r[3] ? img(r, 44) : ''}${esc(m.t)}</button>`; }).join('') : '<p class="e0">아직 비어 있어요</p>';
    if (!RM.matches) e.querySelectorAll('.mg').forEach(x => {
      const b = x.getBoundingClientRect(), a = was.get(x.dataset.i), r = getComputedStyle(x).getPropertyValue('--r') || '0deg';
      if (a) { if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) > 1) x.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) rotate(${r})` }, { transform: `rotate(${r})` }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
      else x.animate(src && src.bottom > 0 && src.top < innerHeight && b.top > -80 ? [{ transform: `translate(${src.left - b.left}px,${src.top - b.top}px) scale(1.06)`, opacity: .4 }, { transform: `rotate(${r})`, opacity: 1 }] : [{ transform: 'translateY(-26px) rotate(8deg)', opacity: 0 }, { transform: `rotate(${r})`, opacity: 1 }], { duration: src ? 380 : 300, easing: 'cubic-bezier(.2,.9,.3,1.1)' });
    });
    root.querySelector('.cv p').innerHTML = L.length ? L.map(m => chat(m.t)).join(' ') : '…'; root.querySelector('.tp').innerHTML = L.length ? `게임에서는 ${L.slice(0, 3).map(m => `<span><kbd>${esc(key(m.t))}</kbd><kbd>Tab</kbd></span>`).join('')}${L.length > 3 ? '…' : ''} 차례로 눌러요` : '';
    root.querySelectorAll('[data-a="copy"],[data-a="clr"]').forEach(b => { b.disabled = !L.length; });
  }
  function add(t, el) { if (L.length >= MAX) { say(`자석판에는 ${MAX}개까지 붙어요`); return; } L.push({ t, i: ++seq }); board(el); const b = root.querySelector('.ph-bd').getBoundingClientRect(); if (b.bottom < 60 || b.top > innerHeight - 60) say(`자석판에 붙였어요 · ${L.length}개`); }
  const put = w => { L = w.map(t => ({ t, i: ++seq })); board(); };
  function mix() {
    const r = Math.random(); if (r < .3) { let i; do { i = Math.random() * D.C.length | 0; } while (i === lastC); lastC = i; put(D.C[i][0]); return; }
    const a = rnd(NAM)[0]; let b; do { b = rnd(NAM)[0]; } while (b === a); const s = rnd(SEN)[0]; put(r < .7 ? [a, s] : r < .9 ? [a, b, s] : [s, a, rnd(SEN.filter(x => x[0] !== s))[0]]);
  }
  /* ---------- 누르기 · 끌기 ---------- */
  let drag = null, skip = 0;
  function down(e) { const m = e.target.closest('.mg'); if (!m || e.button) return; drag = { i: m.dataset.i, x: e.clientX, y: e.clientY, on: 0, id: e.pointerId }; }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 7) return; drag.on = 1; }
    e.preventDefault(); const ln = root.querySelector('.ln'), el = ln.querySelector(`[data-i="${drag.i}"]`); if (!el) { drag = null; return; }
    const o = [...ln.querySelectorAll('.mg')].find(x => { if (x === el) return false; const b = x.getBoundingClientRect(); const mid = b.left + b.width / 2, after = el.compareDocumentPosition(x) & 4; return e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom && (after ? e.clientX > mid - 4 : e.clientX < mid + 4); }); // 반을 넘어가야 자리를 바꿈 (왔다 갔다 하지 않게)
    if (o) { const f = L.findIndex(m => m.i === +drag.i), t = L.findIndex(m => m.i === +o.dataset.i), [m] = L.splice(f, 1); L.splice(t, 0, m); el.style.transform = ''; board(); const n = ln.querySelector(`[data-i="${drag.i}"]`), b = n.getBoundingClientRect(); n.getAnimations().forEach(a => a.cancel()); drag.x = b.left + b.width / 2; drag.y = b.top + b.height / 2; }
    const n = ln.querySelector(`[data-i="${drag.i}"]`); n.classList.add('dg'); n.style.transform = `translate(${e.clientX - drag.x}px,${e.clientY - drag.y}px) rotate(2deg)`;
  }
  function up() { if (!drag) return; if (drag.on) { skip = Date.now(); const n = root.querySelector(`.mg[data-i="${drag.i}"]`); if (n) { n.classList.remove('dg'); n.style.transform = ''; } } drag = null; }
  async function copy() { const t = L.map(m => m.t).join(' '); try { await navigator.clipboard.writeText(t); say('복사했어요'); } catch (e) { say('복사하지 못했어요'); } }
  function click(e) {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return; const d = b.dataset;
    if (d.i) { if (Date.now() - skip < 250) return; L = L.filter(m => m.i !== +d.i); board(); return; }
    if (d.add !== undefined) { add(d.add, b); return; }
    if (d.fv) { const on = !st.l.includes(d.fv); st.l = on ? [d.fv, ...st.l].slice(0, 300) : st.l.filter(x => x !== d.fv); save(); root.querySelectorAll(`[data-fv="${d.fv}"]`).forEach(x => { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); if (on && !RM.matches) b.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 280 }); chips(); if (g === '*' && !qs) wall(1); return; }
    if (d.cb) { put(D.C[+d.cb][0]); const x = root.querySelector('.ph-bd'); if (x.getBoundingClientRect().bottom > innerHeight) x.scrollIntoView({ block: 'nearest', behavior: RM.matches ? 'auto' : 'smooth' }); return; }
    if (d.g !== undefined) { g = d.g; qs = ''; root.querySelector('.ph-q input').value = ''; lim = 60; root.querySelectorAll('[data-g]').forEach(x => { x.classList.toggle('on', x.dataset.g === g); x.setAttribute('aria-pressed', x.dataset.g === g); }); wall(); return; }
    if (d.a === 'pick') { let r; do { r = rnd(D.G)[2]; r = rnd(r); } while (r === now); hero(r); } else if (d.a === 'add') add(now[0], root.querySelector('.ph-hero .pc')); else if (d.a === 'more') { cAt = (cAt + 5) % D.C.length; combos(1); } else if (d.a === 'mix') mix(); else if (d.a === 'clr') { L = []; board(); } else if (d.a === 'copy') copy(); else if (d.a === 're') start();
  }
  let qT = 0; function input(e) { if (!e.target.matches('.ph-q input')) return; clearTimeout(qT); qT = setTimeout(() => { qs = e.target.value.trim(); lim = 60; wall(1); }, 140); }
  // 바로 가기 (검색에서): JamHub.open('etc', { tab: 'phr', g: '놀릴 때' } 또는 { q: '글' })
  function openAt() { const o = window.JamOpenAt; if (!o || o.k !== 'etc' || o.tab !== 'phr' || !D || !root) return; window.JamOpenAt = null; if (o.q) { const r = BY.get(o.q); if (r) hero(r); else { qs = o.q; root.querySelector('.ph-q input').value = qs; wall(1); } } else if (o.g && D.G.some(x => x[0] === o.g)) { g = o.g; chips(); wall(); } }
  const reAu = () => { if (root && D && uid() !== acc) { loadSt(); chips(); wall(1); svTx(); } };
  function start() { root.innerHTML = '<div class="ph-w"><p class="em0">불러오는 중이에요…</p></div>'; load().then(() => { if (!root) return; loadSt(); if (!L.length) L = D.C[Math.floor(Date.now() / 864e5) % D.C.length][0].map(t => ({ t, i: ++seq })); shell(); openAt(); }, () => { if (root) root.innerHTML = '<div class="ph-w"><p class="em0">불러오지 못했어요.<br><button type="button" class="ph-b" data-a="re">다시 받기</button></p></div>'; }); }
  function css() {
    if (document.getElementById('jph-css')) return; const s = document.createElement('style'); s.id = 'jph-css';
    s.textContent = `@import url('https://fonts.googleapis.com/css2?family=Jua&display=swap');
.jph{--ink:#221d3d;--sub:#6b6585;--ln:#e4e0ef;--cd:#ffffffe0;--bt:#fff;--pri:#6d4fe0;${TN.map((c, i) => `--t${i}:${c}`).join(';')};color:var(--ink);font-size:15px;line-height:22px;word-break:keep-all;letter-spacing:-.01em}.jph *{box-sizing:border-box}.jph h2,.jph h3,.jph p{margin:0}.jph button{all:unset;box-sizing:border-box;cursor:pointer}.jph button:focus-visible{outline:2.5px solid var(--pri);outline-offset:2px}.jph img{display:block;user-select:none}.jph [disabled]{opacity:.4;cursor:default}
.jph kbd{display:inline-block;height:23px;line-height:22px;padding:0 8px;border-radius:7px;border:1px solid var(--ln);background:var(--bt);color:var(--ink);font:inherit;font-size:13px;line-height:22px;font-weight:700;white-space:nowrap;box-shadow:0 2px 0 var(--ln)}.jph .em{display:grid;place-items:center;border-radius:24%;background:#ffffffb8;font-style:normal;line-height:1}
.jph .ph-top{display:grid;grid-template-columns:minmax(0,1fr) 430px;gap:18px}.jph .ph-hero{position:relative;overflow:hidden;display:grid;grid-template-columns:170px minmax(0,1fr);gap:34px;align-items:center;min-height:286px;padding:30px 40px;border-radius:30px;background:linear-gradient(120deg,#ffe36e,#ffb84d);color:#3a2200}.jph .ph-hero .pc{transform:rotate(-6deg);width:170px;height:170px}.jph .ph-hero .pc>*{border-radius:34px;box-shadow:0 18px 30px -14px #a45a00a0}.jph .ph-hero small{font-size:16px;font-weight:700;color:#7a4b00}
.jph .ph-hero h2{margin:8px 0 12px;font:400 60px/1.12 Jua,"Pretendard Variable",Pretendard,sans-serif;letter-spacing:-.03em}.jph .ph-hero h2.s1{font-size:44px}.jph .ph-hero h2.s2{font-size:32px}.jph .ph-hero p{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:16px;font-weight:650;color:#5e3a00;white-space:nowrap}.jph .ph-hero kbd{background:#fff;color:#3a2200;border-color:#e4b14e;box-shadow:0 2px 0 #e4b14e}
.jph .ph-hero .bt{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}.jph .ph-hero .bt button{display:inline-flex;align-items:center;justify-content:center;height:42px;line-height:42px;padding:1px 19px 0;border-radius:99px;background:#3a2200;color:#ffe9a8;font-size:15px;font-weight:700;white-space:nowrap}.jph .ph-hero .bt .o{background:#ffffffa8;color:#3a2200}.jph .ph-hero .bt .st{width:42px;padding:0}.jph .st.on{--sf:currentColor}
.jph .ph-cb{padding:22px 16px 14px;border-radius:30px;background:var(--cd);box-shadow:0 22px 50px -36px #2a2a6a}.jph .ph-cb h2{padding:0 10px 8px;font-size:19px;letter-spacing:-.02em}.jph .cl{display:grid;gap:1px}.jph .cl button{display:grid;grid-template-columns:38px minmax(0,1fr);gap:12px;align-items:center;padding:5px 10px;border-radius:14px;transition:background .18s}.jph .cl button:hover{background:#6d4fe014}.jph .cl img{border-radius:10px}.jph .cl small{display:block;font-size:13px;line-height:17px;color:var(--sub)}.jph .cl b i{font-style:normal;white-space:nowrap}.jph .cl b{display:block;overflow:hidden;text-overflow:ellipsis;font-size:15.5px;line-height:21px;white-space:nowrap}.jph .ph-t{display:block;margin:6px auto 0;padding:0 14px;height:32px;line-height:32px;border-radius:99px;font-size:14px;font-weight:700;color:var(--pri);white-space:nowrap}
.jph .ph-bd{margin-top:18px;padding:24px 28px 22px;border-radius:30px;border:1px solid #fff;background:linear-gradient(160deg,#eef2f6,#d9e1ea);box-shadow:inset 0 2px 0 #fff,0 24px 50px -36px #223}.jph .ph-bd .h{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px}.jph .ph-bd h2{font-size:22px;line-height:30px;letter-spacing:-.02em;white-space:nowrap}.jph .ph-bd .h p{font-size:14.5px;color:var(--sub)}
.jph .ln{display:flex;flex-wrap:wrap;align-items:center;gap:12px 10px;min-height:104px;margin:14px 0 12px;padding:17px 18px 21px;border-radius:20px;border:2px dashed #b3bfce;background:#ffffff9c}.jph .e0{width:100%;text-align:center;color:var(--sub);font-size:15px}.jph .mg{display:inline-flex;align-items:center;gap:10px;height:60px;max-width:100%;padding:0 19px 0 8px;border-radius:10px;background:var(--bt);box-shadow:0 5px 0 #c0cad7,0 12px 16px -8px #0004;font-size:22px;line-height:60px;font-weight:750;letter-spacing:-.02em;white-space:nowrap;transform:rotate(var(--r,0));touch-action:none;user-select:none}.jph .mg.n{padding-left:19px}.jph .mg img{border-radius:9px}.jph .mg:hover{filter:brightness(1.03)}.jph .mg.dg{z-index:5;cursor:grabbing;box-shadow:0 5px 0 #c0cad7,0 24px 26px -10px #0005}
.jph .cv{display:flex;align-items:baseline;gap:12px;padding:11px 18px;border-radius:14px;background:#17151f;color:#e9e6f5;font-size:15.5px;line-height:25px}.jph .cv>span{flex:none;font-size:13.5px;color:#9d98b5}.jph .aq{white-space:nowrap}.jph .aq::before,.jph .aq::after{content:'';display:inline-block;border-style:solid;vertical-align:.05em}.jph .aq::before{margin-right:.28em;border-width:.32em 0 .32em .42em;border-color:transparent transparent transparent #25b36b}.jph .aq::after{margin-left:.28em;border-width:.32em .42em .32em 0;border-color:transparent #ea4d5a transparent transparent}
.jph .ft{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px}.jph .ph-b{display:inline-flex;align-items:center;justify-content:center;height:44px;line-height:44px;padding:.5px 20px 0;border-radius:99px;background:var(--ink);color:#fff;font-size:15px;font-weight:700;white-space:nowrap}.jph .ph-b.o{background:var(--bt);color:var(--ink)}.jph .tp{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-left:auto;font-size:14px;color:var(--sub)}.jph .tp span{display:inline-flex;gap:3px}
.jph .ph-fl{margin:26px 0 16px}.jph .ph-q{display:flex;align-items:center;gap:10px;width:min(440px,100%);height:48px;padding:0 18px;border-radius:99px;background:var(--bt);box-shadow:0 0 0 1px var(--ln);color:var(--sub)}.jph .ph-q:focus-within{box-shadow:0 0 0 2px var(--pri)}.jph .ph-q input{all:unset;flex:1;min-width:0;height:48px;font-size:16px;color:var(--ink)}.jph .ph-q input::placeholder{color:var(--sub)}.jph .ch{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.jph .ch button{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;line-height:40px;padding:0 16px;border-radius:99px;background:var(--bt);font-size:15px;font-weight:650;white-space:nowrap;transition:background .2s,color .2s}.jph .ch small{font-size:13px;font-weight:650;opacity:.65}.jph .ch .on{background:var(--ink);color:#fff}
.jph .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:14px}.jph .sk{position:relative;border-radius:24px;background:var(--b);transition:transform .2s}.jph .sk:hover{transform:translateY(-4px)}.jph .sk .p{display:flex;flex-direction:column;align-items:center;width:100%;height:100%;min-height:172px;padding:18px 8px 14px;border-radius:24px;text-align:center}.jph .sk .p>:first-child{margin-bottom:9px;border-radius:20px;border:4px solid #fff;box-shadow:0 8px 16px -8px #0005;transition:transform .25s}.jph .sk:nth-child(3n) .p>:first-child{transform:rotate(4deg)}.jph .sk:nth-child(4n+1) .p>:first-child{transform:rotate(-4deg)}.jph .sk:hover .p>:first-child{transform:rotate(0) scale(1.06)}.jph .sk b{font:400 21px/26px Jua,"Pretendard Variable",Pretendard,sans-serif;letter-spacing:-.03em;color:#221d3d}.jph .sk b.l1{font-size:18px}.jph .sk b.l2{font-size:16px;line-height:21px}.jph .sk small{margin-top:2px;font-size:13.5px;line-height:18px;font-weight:600;color:#4a4560;white-space:nowrap}
.jph .sk .st{position:absolute;right:6px;top:6px;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;color:#221d3d8a}.jph .sk .st:hover{background:#ffffffa0;color:#221d3d}.jph .sk .st.on{color:#e08a00}
.jph .ph-ot{margin:24px 0 10px;font-size:17px}.jph .ph-ot small{color:var(--sub);font-size:14px}.jph .pl{display:flex;flex-wrap:wrap;gap:8px}.jph .pl button{display:inline-flex;align-items:center;gap:8px;min-height:42px;max-width:100%;padding:6px 15px;border-radius:12px;background:var(--bt);box-shadow:0 3px 0 var(--ln);font-size:15.5px}.jph .pl small{font-size:13px;color:var(--sub);white-space:nowrap}
.jph .em0{padding:46px 20px;text-align:center;color:var(--sub);font-size:15.5px;line-height:26px}.jph .end{display:block;height:1px}.jph .ph-sv{margin-top:18px;font-size:14px;color:var(--sub)}.jph .ph-say{position:fixed;left:50%;bottom:28px;z-index:60;padding:0 20px;height:44px;line-height:44px;border-radius:99px;background:#221d3d;color:#fff;font-size:15px;font-weight:650;white-space:nowrap;opacity:0;pointer-events:none;transform:translate(-50%,14px);transition:opacity .2s,transform .2s}.jph .ph-say.on{opacity:1;transform:translate(-50%,0)}
@media(max-width:1100px){.jph .ph-top{grid-template-columns:minmax(0,1fr)}.jph .cl{grid-template-columns:repeat(2,minmax(0,1fr))}.jph .cl button:nth-child(5){display:none}}
@media(max-width:700px){.jph .ph-top{gap:12px}.jph .ph-hero{grid-template-columns:88px minmax(0,1fr);gap:18px;min-height:0;padding:20px 18px;border-radius:24px}.jph .ph-hero .pc .em{font-size:46px!important}.jph .ph-hero .pc,.jph .ph-hero .pc>*{width:88px!important;height:88px!important;border-radius:22px}.jph .ph-hero small{font-size:14px}.jph .ph-hero h2{margin:3px 0 7px;font-size:32px}.jph .ph-hero h2.s1{font-size:25px}.jph .ph-hero h2.s2{font-size:20px}.jph .ph-hero p{font-size:14.5px}.jph .ph-hero .tx{display:contents}.jph .ph-hero .pc{grid-row:1/4;align-self:center}.jph .ph-hero{row-gap:0}.jph .ph-hero .bt{grid-column:1/-1;margin:16px 0 0;gap:6px}.jph .ph-hero .bt button{height:42px;padding:1px 14px 0;font-size:14.5px}.jph .ph-hero .bt .st{padding:0}
.jph .ph-cb{padding:16px 8px 10px;border-radius:24px}.jph .cl{grid-template-columns:minmax(0,1fr)}.jph .cl b{white-space:normal}.jph .cl button:nth-child(n+4){display:none}.jph .ph-bd{margin-top:12px;padding:18px 14px 16px;border-radius:24px}.jph .ln{min-height:92px;padding:14px 12px 18px;gap:11px 8px}.jph .mg{height:50px;line-height:50px;font-size:17.5px;padding-right:14px;gap:8px}.jph .mg.n{padding-left:14px}.jph .mg img{width:36px;height:36px}.jph .cv{display:block;padding:10px 14px}.jph .ph-b{padding:1px 15px 0}.jph .tp{margin:2px 0 0;width:100%}.jph .ch{flex-wrap:nowrap;overflow-x:auto;margin:12px -16px 0;padding:0 16px;scrollbar-width:none}.jph .ch::-webkit-scrollbar{display:none}.jph .ch button{flex:none}.jph .ph-q{width:100%}.jph .gr{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.jph .sk b{font-size:19px}.jph .sk b.l1{font-size:16.5px}.jph .sk b.l2{font-size:15px}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jph{--ink:#eceaf3;--sub:#a39fb8;--ln:#3a3648;--cd:#ffffff10;--bt:#2a2736;--pri:#b3a3ff;--t0:#4a2b30;--t1:#22384a;--t2:#263f2a;--t3:#463b1e;--t4:#382d52;--t5:#472b40;--t6:#1f403c}:root:not([data-theme="light"]) .jph .ph-bd{border-color:#ffffff14;background:linear-gradient(160deg,#2a2f38,#1f242c);box-shadow:none}:root:not([data-theme="light"]) .jph .ln{background:#00000030;border-color:#56606e}:root:not([data-theme="light"]) .jph .mg{box-shadow:0 5px 0 #15181d}:root:not([data-theme="light"]) .jph .sk b{color:#fff}:root:not([data-theme="light"]) .jph .sk small{color:#d5d0e6}:root:not([data-theme="light"]) .jph .sk .st{color:#ffffff90}:root:not([data-theme="light"]) .jph .sk .st.on{color:#ffc14d}:root:not([data-theme="light"]) .jph .ch .on,:root:not([data-theme="light"]) .jph .ph-b:not(.o){color:#15141b}}
@media(prefers-reduced-motion:reduce){.jph *{transition:none!important}}`; document.head.appendChild(s);
  }
  function mount(el) { css(); el.innerHTML = '<div class="jph"></div>'; root = el.firstChild; root.addEventListener('click', click); root.addEventListener('input', input); root.addEventListener('pointerdown', down); addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('jam:auth', reAu); addEventListener('jam:openat', openAt); start(); }
  function unmount() { if (ob) { ob.disconnect(); ob = null; } clearTimeout(qT); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('jam:auth', reAu); removeEventListener('jam:openat', openAt); if (acc && pT) { clearTimeout(pT); if (sv === 'wt') push(); } drag = null; if (root && root.parentNode) root.parentNode.innerHTML = ''; root = null; }
  window.JamEtcPhr = { mount, unmount };
})();
