/* tribe.js — 🤝 우호부족 정리 (어디서 시작 · 퀘스트 받는 곳 · 조건 · 우호도 단계 · 교환품)
 *
 * 데이터: data/tribe/tribe.json (tools/tribe-build.js 가 한섭 게임 데이터로 만듦)
 *   X = 확장팩 이름 · R = 우호도 단계 [{id, n(이름), a(제작·채집 부족 마지막 단계 이름)}]
 *   T = 부족 [{id, n(공식 이름), s(짧은 이름), x(확장팩), mr(최대 우호도), ic(문장 아이콘), cur{id,n,ic},
 *        first{id,n,lv,cj,at{npc,z,r,sub,x,y,map,sf}}, pre[선행 퀘스트, 가까운 것부터 · msq=메인 퀘스트],
 *        st[{id,n,rk}] 우호도 퀘스트, dn 반복 퀘스트 수, dr{단계:수}, cj[반복 퀘스트 클래스], dg 반복 퀘스트 받는 곳,
 *        v[교환 상인], rw[{i,n,ic,c(값),q(개수),oc(다른 값),k(m 탈것·p 꼬마 친구·o 오케스트리온·pt 초상화),u(분류),gq(필요 퀘스트),gr(그 퀘스트 단계)}]}]
 *
 * ── 붙이는 법 ──
 *   window.JamTribe.mount(el, ctx) — ctx 는 없어도 됨. ctx.dataUrl 로 데이터 주소를 바꿀 수 있음
 *   window.JamTribe.unmount()
 *
 * 진행 체크: localStorage 'jamkeon.tribe' = { p: { 부족 id: 1(진행 중) | 2(완료) } } — 이 브라우저에만 (계정 저장 · 권한은 나중에)
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const KEY = 'jamkeon.tribe';
  const EXS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const KN = { m: '탈것', p: '꼬마 친구', o: '오케스트리온', pt: '초상화' };
  const CHUNK = 80;
  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, io = null;
  let S = { view: 'tribe', exp: -1, st: 'all', q: '', open: {}, kind: 'all' };
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let P = {};
  const readP = () => { const o = rd(KEY, {}); P = o && typeof o.p === 'object' && o.p ? o.p : {}; };
  const saveP = () => wr(KEY, { p: P });
  const stOf = id => P[id] === 2 ? 2 : P[id] === 1 ? 1 : 0;

  /* ---------- 데이터 ---------- */
  function load(url) {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(url || C.dataUrl || './data/tribe/tribe.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { prep(j); D = j; dErr = null; return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  function prep(j) {
    j.T.forEach(t => {
      const w = [t.n, t.s, t.cur && t.cur.n];
      const pl = a => { if (a) w.push(a.npc, a.z, a.r, a.sub); };
      if (t.first) { w.push(t.first.n); pl(t.first.at); }
      (t.pre || []).forEach(p => { w.push(p.n); pl(p.at); });
      (t.st || []).forEach(q => w.push(q.n));
      pl(t.dg); (t.v || []).forEach(pl);
      t.rw.forEach(r => w.push(r.n));
      t._q = norm(w.filter(Boolean).join('|'));
      t.rw.forEach(r => { r._q = norm(r.n + '|' + (r.u || '') + '|' + (r.gq || '')); r._t = t; });
      t._battle = (t.cj || []).some(c => /투사/.test(c));
    });
    j.RW = [].concat(...j.T.map(t => t.rw));
  }

  /* ---------- 작은 조각 ---------- */
  const typeOf = t => { const c = (t.cj || []).join(' '); if (/투사/.test(c)) return ['전투', 'bt']; if (/제작자/.test(c) && /채집가/.test(c)) return ['제작 · 채집', 'mx']; if (/제작자/.test(c)) return ['제작', 'cr']; if (/채집가/.test(c)) return ['채집', 'ga']; return null; };
  // 마지막 단계 이름: 전투 부족은 이름(맹우) · 제작·채집 부족은 a(맹약)
  const rankName = (t, rk) => { const r = D.R.find(x => x.id === rk); if (!r) return ''; return rk === 8 && !t._battle ? r.a : r.n; };
  const img = (ic, cls, alt) => ic ? `<img class="${cls}" src="${ICO(ic)}" alt="${esc(alt || '')}" loading="lazy" decoding="async" width="40" height="40">` : `<span class="${cls} tnoi"></span>`;
  const xy = a => a && a.x != null ? `<span class="tpl tnum">${a.x.toFixed(1)}, ${a.y.toFixed(1)}</span>` : '';
  function placeLine(a, label) {
    if (!a) return '';
    return `<div class="tpla"><span class="tlb">${esc(label)}</span><span class="tnpc">${esc(a.npc || '')}</span>${a.z ? `<span class="tzn">${esc(a.z)}${a.sub ? ' · ' + esc(a.sub) : ''}</span>${xy(a)}` : ''}</div>`;
  }
  function mapMini(a) {
    if (!a || !a.map || a.x == null) return '';
    const sf = a.sf || 100, px = v => Math.max(0, Math.min(100, (v - 1) * sf / 100 / 41 * 100));
    return `<div class="tmap" aria-label="${esc(a.z)} 지도"><img src="${MAPURL(a.map)}" alt="" loading="lazy" decoding="async"><i style="left:${px(a.x).toFixed(2)}%;top:${px(a.y).toFixed(2)}%"></i></div>`;
  }
  function statusBtns(t) {
    const s = stOf(t.id);
    return `<span class="tstb" role="group" aria-label="${esc(t.s)} 진행 상태">
      <button type="button" class="tsb${s === 1 ? ' on' : ''}" data-tst="${t.id}:1" aria-pressed="${s === 1}">진행 중</button><button type="button" class="tsb tsd${s === 2 ? ' on' : ''}" data-tst="${t.id}:2" aria-pressed="${s === 2}">${s === 2 ? '✓ ' : ''}완료</button></span>`;
  }
  function rewardCard(r, showTribe) {
    const k = r.k ? `<span class="tpl tk-${r.k}">${KN[r.k]}</span>` : (r.u ? `<span class="tpl tku">${esc(r.u)}</span>` : '');
    const cost = `<span class="tcost">${r._t.cur ? img(r._t.cur.ic, 'tci', r._t.cur.n) : ''}<span class="tpl tnum">${r.c}</span>${(r.oc || []).map(o => `<span class="tplus">+</span>${img(o.ic, 'tci', o.n)}<span class="tpl tnum" title="${esc(o.n)}">${o.c}</span>`).join('')}</span>`;
    const gate = r.gq ? `<div class="tgate" title="${r.gr ? esc(rankName(r._t, r.gr) + ' 단계에서 받는 퀘스트') : ''}">「${esc(r.gq)}」 완료 후${r.gr ? ` <span class="tgr">${esc(rankName(r._t, r.gr))} 단계 퀘스트</span>` : ''}</div>` : '';
    return `<div class="trw${r.k === 'm' || r.k === 'p' ? ' thi thi-' + r.k : ''}">${img(r.ic, 'tri', r.n)}<div class="trx"><div class="trn"><b>${esc(r.n)}${r.q ? ` <small>×${r.q}</small>` : ''}</b></div>
      <div class="trm">${k}${showTribe ? `<span class="tpl ttr">${esc(r._t.s)}</span>` : ''}${cost}</div>${gate}</div></div>`;
  }
  function detail(t) {
    const f = t.first, pre = (t.pre || []).slice().reverse();
    const preHtml = pre.length ? `<details class="tpre"><summary>먼저 끝낼 퀘스트 <span class="tpl tnum">${pre.length}</span></summary><ol>
      ${pre.map(p => `<li class="${p.msq ? 'tmsq' : ''}"><div class="tqn">${p.msq ? '<span class="tpl tmq">메인 퀘스트</span>' : ''}<b>${esc(p.n)}</b>${p.lv ? `<span class="tpl tlv">Lv ${p.lv}</span>` : ''}</div>
        ${p.at ? `<div class="tqa">${esc(p.at.npc || '')}${p.at.z ? ' · ' + esc(p.at.z) : ''} ${xy(p.at)}</div>` : ''}${p.more && p.more.length ? `<div class="tqa">함께 필요: ${p.more.map(esc).join(', ')}</div>` : ''}</li>`).join('')}
      <li class="tnow"><div class="tqn"><b>${esc(f ? f.n : '')}</b><span class="tpl tst0">이 부족 첫 퀘스트</span></div></li></ol></details>` : '';
    const start = f ? `<section class="tbx"><h4>시작하기</h4>
      <div class="tfq"><div class="tqn"><b>「${esc(f.n)}」</b>${f.lv ? `<span class="tpl tlv">Lv ${f.lv}</span>` : ''}${f.cj ? `<span class="tpl tcj">${esc(f.cj)}</span>` : ''}</div>
      ${placeLine(f.at, '받는 곳')}</div>${mapMini(f.at)}${preHtml}</section>` : '';
    const ranks = []; for (let r = 1; r <= t.mr; r++) ranks.push(r);
    const ladder = `<section class="tbx"><h4>우호도 단계 <span class="tsub">최대 ${esc(rankName(t, t.mr))}</span></h4><ol class="tlad">
      ${ranks.map(r => { const qs = (t.st || []).filter(q => q.rk === r), dn = t.dr && t.dr[r]; return `<li><span class="tpl trk">${esc(rankName(t, r))}</span><div class="tlq">${qs.map(q => `<span class="tsq">「${esc(q.n)}」</span>`).join('')}${dn ? `<span class="tdn">반복 퀘스트 ${dn}개</span>` : ''}${!qs.length && !dn ? '<span class="tdn">—</span>' : ''}</div></li>`; }).join('')}
      </ol></section>`;
    const daily = t.dn ? `<section class="tbx"><h4>반복 퀘스트 <span class="tsub">모두 ${t.dn}개</span></h4>${placeLine(t.dg, '받는 곳')}${t.cj ? `<div class="tcjl">${t.cj.map(c => `<span class="tpl tcj">${esc(c)}</span>`).join('')}</div>` : ''}</section>` : '';
    const vend = (t.v || []).map(v => placeLine(v, '교환 상인')).join('');
    const rw = t.rw.length ? `<section class="tbx twide"><h4>${t.cur ? img(t.cur.ic, 'tci', t.cur.n) : ''} ${esc(t.cur ? t.cur.n : '화폐')}로 바꾸는 것 <span class="tsub">${t.rw.length}가지</span></h4>${vend}<div class="trg">${t.rw.map(r => rewardCard(r, false)).join('')}</div></section>` : '';
    return `<div class="tdt">${start}${daily}${ladder}${rw}</div>`;
  }
  function card(t) {
    const s = stOf(t.id), on = !!S.open[t.id], ty = typeOf(t), f = t.first;
    const hm = t.rw.filter(r => r.k === 'm').length, hp = t.rw.filter(r => r.k === 'p').length;
    const qq = norm(S.q), rq = qq ? t.rw.filter(r => r._q.includes(qq)).length : 0;
    return `<article class="tc${s === 2 ? ' tdn' : s === 1 ? ' tip' : ''}${on ? ' top' : ''}" data-tid="${t.id}">
      <div class="trow">${img(t.ic, 'tem', t.s)}
        <button type="button" class="tnm" data-top="${t.id}" aria-expanded="${on}"><b>${esc(t.s)}</b><span class="tfull">${esc(t.n.replace(/^[^:]*:\s*/, ''))}</span></button>
        <span class="ttags">${ty ? `<span class="tpl tty-${ty[1]}">${ty[0]}</span>` : ''}<span class="tpl tmx">최대 ${esc(rankName(t, t.mr))}</span>${t.cur ? `<span class="tpl tcu">${img(t.cur.ic, 'tci', '')}${esc(t.cur.n)}</span>` : ''}${hm ? `<span class="tpl tk-m">탈것 ${hm}</span>` : ''}${hp ? `<span class="tpl tk-p">꼬마 친구 ${hp}</span>` : ''}${rq ? `<span class="tpl tqh">찾은 교환품 ${rq}</span>` : ''}</span>
        ${statusBtns(t)}</div>
      ${f ? `<button type="button" class="tsum" data-top="${t.id}" aria-expanded="${on}"><span class="tlb">첫 퀘스트</span><b>「${esc(f.n)}」</b>${f.lv ? `<span class="tpl tlv">Lv ${f.lv}</span>` : ''}${f.at && f.at.z ? `<span class="tzn">${esc(f.at.npc)} · ${esc(f.at.z)}</span>${xy(f.at)}` : ''}<span class="tchev" aria-hidden="true">${on ? '▴' : '▾'}</span></button>` : ''}
      ${on ? detail(t) : ''}</article>`;
  }

  /* ---------- 목록 ---------- */
  function tribeList() {
    const q = norm(S.q);
    const L = D.T.filter(t => (S.exp < 0 || t.x === S.exp) && (S.st === 'all' || (S.st === 'none' ? stOf(t.id) === 0 : stOf(t.id) === +S.st)) && (!q || t._q.includes(q)));
    if (!L.length) return '<div class="tem0">조건에 맞는 부족이 없어요</div>';
    return D.X.map((xn, xi) => { const G = L.filter(t => t.x === xi); return G.length ? `<section class="tgp"><h3>${esc(xn)} <span class="tpl tnum tcn">${G.length}</span></h3>${G.map(card).join('')}</section>` : ''; }).join('');
  }
  let RL = [], RN = 0;
  function rewardRows() {
    const q = norm(S.q);
    RL = D.RW.filter(r => (S.exp < 0 || r._t.x === S.exp) && (S.kind === 'all' || (S.kind === 'etc' ? !r.k : r.k === S.kind)) && (S.st === 'all' || (S.st === 'none' ? stOf(r._t.id) === 0 : stOf(r._t.id) === +S.st)) && (!q || r._q.includes(q) || norm(r._t.s).includes(q)));
    RN = 0;
    if (!RL.length) return '<div class="tem0">조건에 맞는 교환품이 없어요</div>';
    return `<div class="trg trall" data-trall></div><div class="tsent" data-tsent></div>`;
  }
  function moreRows() {
    const box = body && body.querySelector('[data-trall]'); if (!box || RN >= RL.length) return;
    const n = Math.min(RL.length, RN + CHUNK);
    box.insertAdjacentHTML('beforeend', RL.slice(RN, n).map(r => rewardCard(r, true)).join('')); RN = n;
    const s = body.querySelector('[data-tsent]'); if (s) s.textContent = RN < RL.length ? `${RN} / ${RL.length} · 내리면 더 보여요` : '';
  }
  function wireMore() {
    if (io) { io.disconnect(); io = null; }
    moreRows();
    const s = body && body.querySelector('[data-tsent]'); if (!s) return;
    if ('IntersectionObserver' in window) { io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) moreRows(); }, { rootMargin: '600px 0px' }); io.observe(s); }
    else while (RN < RL.length) moreRows();
  }

  /* ---------- 그리기 ---------- */
  function chips() {
    const ex = [[-1, '전체']].concat(D.X.map((x, i) => [i, EXS[i] || x])).map(([k, t]) => { const n = k < 0 ? D.T.length : D.T.filter(x => x.x === k).length; return n || k < 0 ? `<button type="button" class="tch${S.exp === k ? ' on' : ''}" data-tex="${k}" aria-pressed="${S.exp === k}">${esc(t)}<span class="tcnt">${n}</span></button>` : ''; }).join('');
    const cnt = v => D.T.filter(t => stOf(t.id) === v).length;
    const st = [['all', '모든 상태', D.T.length], ['1', '진행 중', cnt(1)], ['2', '완료', cnt(2)], ['none', '시작 전', cnt(0)]].map(([k, t, n]) => `<button type="button" class="tch${S.st === k ? ' on' : ''}" data-tss="${k}" aria-pressed="${S.st === k}">${t}<span class="tcnt">${n}</span></button>`).join('');
    const kd = S.view === 'rw' ? `<div class="tfl">${[['all', '모든 교환품'], ['m', '탈것'], ['p', '꼬마 친구'], ['o', '오케스트리온'], ['pt', '초상화'], ['etc', '그 밖']].map(([k, t]) => { const n = k === 'all' ? D.RW.length : D.RW.filter(r => k === 'etc' ? !r.k : r.k === k).length; return `<button type="button" class="tch${S.kind === k ? ' on' : ''}" data-tkd="${k}" aria-pressed="${S.kind === k}">${t}<span class="tcnt">${n}</span></button>`; }).join('')}</div>` : '';
    return `<div class="tfl">${ex}</div><div class="tfl">${st}<input type="search" class="tq" data-tq placeholder="부족 · 퀘스트 · NPC · 지역 · 교환품" value="${esc(S.q)}" aria-label="검색"></div>${kd}`;
  }
  function draw() {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? `<div class="tem0"><b>우호부족 정보를 못 불러왔어요</b> ${esc(dErr.message)}</div>` : '<div class="tem0">우호부족 정보를 불러오는 중이에요…</div>'; return; }
    const done = D.T.filter(t => stOf(t.id) === 2).length, ing = D.T.filter(t => stOf(t.id) === 1).length;
    body.innerHTML = `<div class="thd"><h2>🤝 우호부족</h2><span class="tpl tnum tprog" title="완료 / 전체">${done} / ${D.T.length}</span>${ing ? `<span class="tpl tip2">진행 중 ${ing}</span>` : ''}<span class="tsp"></span><span class="tloc">이 브라우저에만 저장돼요</span></div>
      <div class="tvw" role="tablist" aria-label="보기"><button type="button" role="tab" class="tvb${S.view === 'tribe' ? ' on' : ''}" data-tvw="tribe" aria-selected="${S.view === 'tribe'}">부족별</button><button type="button" role="tab" class="tvb${S.view === 'rw' ? ' on' : ''}" data-tvw="rw" aria-selected="${S.view === 'rw'}">교환품 모아 보기</button></div>
      ${chips()}<div data-tlist>${S.view === 'rw' ? rewardRows() : tribeList()}</div>`;
    if (S.view === 'rw') wireMore();
  }
  function drawList() {
    const el = body && body.querySelector('[data-tlist]'); if (!el) return draw();
    el.innerHTML = S.view === 'rw' ? rewardRows() : tribeList();
    if (S.view === 'rw') wireMore();
  }
  function keep(fn) { const y = host ? host.scrollTop : 0, wy = window.scrollY; fn(); if (host) host.scrollTop = y; if (window.scrollY !== wy) window.scrollTo(0, wy); }
  function onClick(ev) {
    const t = ev.target;
    const v = t.closest('[data-tvw]'); if (v) { S.view = v.dataset.tvw; draw(); return; }
    const x = t.closest('[data-tex]'); if (x) { S.exp = +x.dataset.tex; keep(draw); return; }
    const s = t.closest('[data-tss]'); if (s) { S.st = s.dataset.tss; keep(draw); return; }
    const k = t.closest('[data-tkd]'); if (k) { S.kind = k.dataset.tkd; keep(draw); return; }
    const b = t.closest('[data-tst]'); if (b) { const [id, val] = b.dataset.tst.split(':').map(Number); if (stOf(id) === val) delete P[id]; else P[id] = val; saveP(); keep(draw); return; }
    const o = t.closest('[data-top]'); if (o) { const id = +o.dataset.top; S.open[id] = !S.open[id]; keep(() => { const c = body.querySelector(`.tc[data-tid="${id}"]`), T = D.T.find(z => z.id === id); if (c && T) c.outerHTML = card(T); else drawList(); }); return; }
  }
  let qT = 0;
  function onInput(ev) { if (ev.target.matches('[data-tq]')) { S.q = ev.target.value; clearTimeout(qT); qT = setTimeout(drawList, 120); } }

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jtb-css'; css.textContent = `
.jtb{--tk:#16151a;--tsub:#6f6c78;--tcard:#fff;--tbg2:#f6f5f8;--tline:#e7e3f3;--tpri:#6d4fe0;--tac:#efedff;--tacb:#d6cffc;--tok:#16a36a;--tokb:#effaf4;--tokl:#b9e6cf;--tipb:#fff6e3;--tipc:#a86a00;--tipl:#f4e2b5;
 --tm:#fdebd3;--tmc:#a2560a;--tml:#f3c98f;--tp:#e3f3ff;--tpc:#1f6fae;--tpL:#b6dbf7;color:var(--tk)}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jtb{--tk:#eceaf3;--tsub:#a09cb0;--tcard:#24212f;--tbg2:#2b2838;--tline:#3a3550;--tac:#2c2750;--tacb:#4a3f8a;--tpri:#b3a3ff;--tokb:#1d3329;--tokl:#2f5a45;--tok:#4fd39a;--tipb:#3a2f17;--tipc:#f0c46a;--tipl:#57452a;--tm:#3d2a14;--tmc:#f5b56a;--tml:#6b4a22;--tp:#16304a;--tpc:#8cc6f5;--tpL:#2b557a}}
:root[data-theme=dark] .jtb{--tk:#eceaf3;--tsub:#a09cb0;--tcard:#24212f;--tbg2:#2b2838;--tline:#3a3550;--tac:#2c2750;--tacb:#4a3f8a;--tpri:#b3a3ff;--tokb:#1d3329;--tokl:#2f5a45;--tok:#4fd39a;--tipb:#3a2f17;--tipc:#f0c46a;--tipl:#57452a;--tm:#3d2a14;--tmc:#f5b56a;--tml:#6b4a22;--tp:#16304a;--tpc:#8cc6f5;--tpL:#2b557a}
.jtb *{box-sizing:border-box}
.jtb .thd{display:flex;align-items:center;gap:8px;margin:2px 0 10px;flex-wrap:wrap}.jtb .thd h2{margin:0;font-size:19px;white-space:nowrap}.jtb .tsp{flex:1}
.jtb .tloc{font-size:11.5px;color:var(--tsub);white-space:nowrap}
.jtb .tvw{display:inline-flex;gap:4px;padding:3px;border-radius:999px;background:var(--tbg2);margin-bottom:10px}
.jtb .tvb,.jtb .tch,.jtb .tsb,.jtb .tsum{font-family:inherit;color:inherit;cursor:pointer}
.jtb .tvb{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:30px;padding:1.5px 14px 0;border:0;border-radius:999px;background:transparent;font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all;color:var(--tsub)}
.jtb .tvb.on{background:var(--tcard);color:var(--tk);box-shadow:0 1px 4px rgba(40,30,90,.14)}
.jtb .tfl{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center}
.jtb .tch{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:30px;line-height:30px;padding:1.5px 12px 0;border-radius:999px;border:1px solid var(--tline);background:var(--tcard);font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jtb .tch.on{background:var(--tac);border-color:var(--tacb);color:var(--tpri)}
.jtb .tcnt{font-size:11px;color:var(--tsub);font-weight:700;font-variant-numeric:tabular-nums}.jtb .tch.on .tcnt{color:var(--tpri)}
.jtb .tq{height:30px;border-radius:999px;border:1px solid var(--tline);padding:0 14px;font-family:inherit;font-size:13px;min-width:200px;flex:1;max-width:320px;background:var(--tcard);color:inherit}
.jtb .tgp h3{display:flex;align-items:center;gap:8px;font-size:15px;margin:16px 0 8px;white-space:nowrap}
.jtb .tc{background:var(--tcard);border:1px solid var(--tline);border-radius:14px;margin-bottom:8px;overflow:hidden}
.jtb .tc.tdn{background:var(--tokb);border-color:var(--tokl)}.jtb .tc.tip{border-color:var(--tipl)}.jtb .tc.top{box-shadow:0 4px 14px rgba(60,40,140,.12)}
.jtb .trow{display:grid;grid-template-columns:40px minmax(130px,auto) minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 12px 6px}
.jtb .tem{width:40px;height:40px;border-radius:9px;object-fit:contain}
.jtb .tnm{display:flex;flex-direction:column;align-items:flex-start;gap:1px;background:none;border:0;padding:0;font-family:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0}
.jtb .tnm b{font-size:15px;white-space:nowrap;word-break:keep-all}.jtb .tnm:hover b{color:var(--tpri)}
.jtb .tfull{font-size:12px;color:var(--tsub);white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.jtb .ttags{display:flex;flex-wrap:wrap;gap:4px;align-items:center;min-width:0}
.jtb .tpl{display:inline-flex;align-items:center;justify-content:center;gap:3px;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 8px 0;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;background:var(--tbg2);color:var(--tsub);vertical-align:middle}
.jtb .tpl.tnum{font-variant-numeric:tabular-nums}
.jtb .tpl.tcu{background:var(--tcard);border:1px solid var(--tline);color:inherit;padding-left:4px}
.jtb .tpl.tmx{background:var(--tac);color:var(--tpri)}
.jtb .tpl.tty-bt{background:#fde8ea;color:#b4323f}.jtb .tpl.tty-cr{background:#e9f0ff;color:#3657b5}.jtb .tpl.tty-ga{background:#e6f6ec;color:#23804a}.jtb .tpl.tty-mx{background:#f2ecff;color:#6b45c9}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jtb .tpl.tty-bt{background:#47222a;color:#ff9aa6}:root:not([data-theme=light]) .jtb .tpl.tty-cr{background:#1f2c4d;color:#9fb8ff}:root:not([data-theme=light]) .jtb .tpl.tty-ga{background:#1b3a28;color:#86e0a8}:root:not([data-theme=light]) .jtb .tpl.tty-mx{background:#2e2550;color:#c4b0ff}}
:root[data-theme=dark] .jtb .tpl.tty-bt{background:#47222a;color:#ff9aa6}:root[data-theme=dark] .jtb .tpl.tty-cr{background:#1f2c4d;color:#9fb8ff}:root[data-theme=dark] .jtb .tpl.tty-ga{background:#1b3a28;color:#86e0a8}:root[data-theme=dark] .jtb .tpl.tty-mx{background:#2e2550;color:#c4b0ff}
.jtb .tpl.tk-m{background:var(--tm);color:var(--tmc)}.jtb .tpl.tk-p{background:var(--tp);color:var(--tpc)}.jtb .tpl.tk-o,.jtb .tpl.tk-pt,.jtb .tpl.tku{background:var(--tbg2);color:var(--tsub)}
.jtb .tpl.tlv{background:var(--tcard);border:1px solid var(--tline);color:inherit}.jtb .tpl.tcj{background:var(--tbg2)}
.jtb .tpl.tmq{background:var(--tac);color:var(--tpri)}.jtb .tpl.tst0{background:var(--tokb);color:var(--tok)}.jtb .tpl.trk{background:var(--tac);color:var(--tpri);min-width:52px}
.jtb .tpl.tprog{background:var(--tokb);color:var(--tok)}.jtb .tpl.tip2{background:var(--tipb);color:var(--tipc)}.jtb .tpl.tcn{background:var(--tbg2)}
.jtb .tpl.ttr{background:var(--tac);color:var(--tpri)}.jtb .tpl.tqh{background:var(--tipb);color:var(--tipc)}
.jtb .tci{width:18px;height:18px;object-fit:contain;flex:none;vertical-align:middle}
.jtb .tstb{display:inline-flex;gap:4px}
.jtb .tsb{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:28px;line-height:28px;padding:1.5px 11px 0;border-radius:999px;border:1px solid var(--tline);background:var(--tcard);font-size:12.5px;font-weight:700;white-space:nowrap;word-break:keep-all;color:var(--tsub)}
.jtb .tsb.on{background:var(--tipb);border-color:var(--tipl);color:var(--tipc)}.jtb .tsb.tsd.on{background:var(--tok);border-color:var(--tok);color:#fff}
.jtb .tsum{display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;background:none;border:0;border-top:1px dashed var(--tline);padding:7px 12px 9px 62px;font-size:13px;text-align:left}
.jtb .tsum b{white-space:nowrap;word-break:keep-all}.jtb .tsum:hover b{color:var(--tpri)}
.jtb .tlb{font-size:11.5px;color:var(--tsub);font-weight:700;white-space:nowrap}
.jtb .tzn{font-size:12.5px;color:var(--tsub);white-space:nowrap;word-break:keep-all}
.jtb .tchev{margin-left:auto;color:var(--tsub);font-size:12px}
.jtb .tdt{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:10px;padding:4px 12px 14px;animation:jtbIn .22s ease}
@keyframes jtbIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}@media(prefers-reduced-motion:reduce){.jtb .tdt{animation:none}}
.jtb .tbx{background:var(--tbg2);border-radius:12px;padding:11px 13px;min-width:0}.jtb .tbx.twide{grid-column:1/-1}
.jtb .tbx h4{display:flex;align-items:center;gap:6px;margin:0 0 8px;font-size:13.5px;white-space:nowrap}.jtb .tsub{font-size:12px;color:var(--tsub);font-weight:600}
.jtb .tqn{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.jtb .tqn b{font-size:13.5px;word-break:keep-all}
.jtb .tpla{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:6px 0 2px;font-size:13px}.jtb .tnpc{font-weight:700;white-space:nowrap;word-break:keep-all}
.jtb .tmap{position:relative;margin-top:8px;width:100%;max-width:260px;aspect-ratio:1;border-radius:10px;overflow:hidden;background:var(--tline)}
.jtb .tmap img{width:100%;height:100%;object-fit:cover;display:block}
.jtb .tmap i{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#ff4d6a;border:2px solid #fff;box-shadow:0 0 0 3px rgba(255,77,106,.35)}
.jtb .tpre{margin-top:10px}.jtb .tpre summary{cursor:pointer;display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;white-space:nowrap;list-style:none}
.jtb .tpre summary::-webkit-details-marker{display:none}.jtb .tpre summary::before{content:'▸';color:var(--tsub);font-size:11px}.jtb .tpre[open] summary::before{content:'▾'}
.jtb .tpre ol{margin:8px 0 0;padding:0 0 0 18px;display:grid;gap:7px}.jtb .tpre li{font-size:13px}.jtb .tpre li::marker{color:var(--tsub);font-size:11.5px}
.jtb .tqa{font-size:12px;color:var(--tsub);margin-top:2px;display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.jtb .tlad{list-style:none;margin:0;padding:0;display:grid;gap:6px}.jtb .tlad li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:start}
.jtb .tlq{display:flex;flex-wrap:wrap;gap:4px 8px;font-size:12.5px;padding-top:3px}.jtb .tsq{word-break:keep-all}.jtb .tdn{color:var(--tsub)}
.jtb .tcjl{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.jtb .trg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px;margin-top:8px}
.jtb .trw{display:grid;grid-template-columns:40px minmax(0,1fr);gap:9px;align-items:start;background:var(--tcard);border:1px solid var(--tline);border-radius:11px;padding:8px 10px}
.jtb .trw.thi-m{border-color:var(--tml);box-shadow:inset 3px 0 0 var(--tmc)}.jtb .trw.thi-p{border-color:var(--tpL);box-shadow:inset 3px 0 0 var(--tpc)}
.jtb .tri{width:40px;height:40px;border-radius:8px;object-fit:contain}.jtb .tnoi{display:inline-block;background:var(--tline)}
.jtb .trn b{font-size:13px;word-break:keep-all}.jtb .trn small{font-size:11.5px;color:var(--tsub)}
.jtb .trm{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:4px}
.jtb .tcost{display:inline-flex;align-items:center;gap:3px}.jtb .tplus{font-size:11px;color:var(--tsub)}
.jtb .tgate{font-size:11.5px;color:var(--tsub);margin-top:4px;word-break:keep-all}.jtb .tgr{color:var(--tpri);font-weight:700;white-space:nowrap}
.jtb .tsent{padding:14px;text-align:center;font-size:12px;color:var(--tsub)}
.jtb .tem0{padding:30px;text-align:center;color:var(--tsub)}
@media(max-width:760px){.jtb .trow{grid-template-columns:40px minmax(0,1fr) auto;gap:6px 10px}.jtb .ttags{grid-column:1/-1;grid-row:2}.jtb .tsum{padding-left:12px}.jtb .tq{max-width:none;min-width:0;flex-basis:100%}.jtb .tdt{grid-template-columns:minmax(0,1fr)}.jtb .tfull{max-width:150px}}
/* 글씨 가운데: 줄 높이 = 상자 높이 · 11.5px 알약은 위 0.5px (80·90·100·125% 잉크 측정으로 맞춤) · 숫자만 든 알약은 아래 1px */
.jtb .tpl.tpl{line-height:22px;padding-top:.5px;padding-bottom:0}.jtb .tpl.tpl.tnum{padding-top:0;padding-bottom:1px}.jtb .tsb.tsb{line-height:28px;padding-top:.5px;padding-bottom:0}.jtb .tch.tch{line-height:30px}.jtb .tvb.tvb{line-height:30px}
`; document.head.appendChild(css);
  }

  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readP(); addCss(); host = el;
    host.innerHTML = '<div class="jtb"><div class="tbd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.tbd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    draw();
    if (!D) load().then(() => draw(), () => draw());
  }
  function unmount() { if (io) { io.disconnect(); io = null; } clearTimeout(qT); if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); } root = body = null; }
  addEventListener('storage', e => { if (e.key === KEY && root && root.isConnected) { readP(); draw(); } });
  window.JamTribe = { mount, unmount, load, _data: () => D };
})();
