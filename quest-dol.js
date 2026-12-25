/* 🛠️ 채집·제작 퀘스트 — 퀘스트 페이지의 한 탭 (직업과 레벨 구간을 고르면 낼 물건을 도시 순서대로 장보기)
 *   window.JamQuestDol.mount(el, ctx) / unmount() — quest.js 가 탭을 처음 누를 때 이 파일을 받아 부름 (XM)
 *   화면: 직업 11개(여러 개) · 레벨 막대 → 낼 물건 수(살 것 · 캘 것 · 만들 것) → 정거장(상점 도시 → 장터 → 채집지 → 제작대 → 크리스탈 → 받은 뒤에) │ 예상 비용
 *     「살 수 있으면 사기 ↔ 직접 캐고 만들기」로 목록과 비용이 함께 바뀜
 *   상점은 그 퀘스트 레벨에 갈 수 있는 지역만 (자료 v 의 다섯째 칸) — 없으면 장터로
 *   시세: 장터 탭과 같은 주소 · 같은 「기준 서버」 설정 · 100개씩 · 10분 보관 · HQ 로 내는 물건은 HQ 값만 · 화면에 시세 사이트 이름은 쓰지 않음
 *   데이터: data/quest/dol.json (tools/jobquest/build.py → join.py — 한섭 게임 데이터 번호로 이름 맞춤)
 *   저장: 고른 직업 · 레벨 · 챙긴 물건은 이 브라우저에만 (localStorage 'jamkeon.dol.v1' · dn[물건] = 챙긴 개수 → 필요한 수가 늘면 다시 안 챙긴 것으로)
 *   권한: quest.dol (quest.js 탭 목록이 거름 · 보기 전용)
 */
(() => {
  'use strict';
  if (window.JamQuestDol) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.dol.v1', UNI = 'https://universalis.app/api/v2', PTTL = 600e3;
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('ko-KR');
  const JOB = { 8: '목수', 9: '대장장이', 10: '갑주제작사', 11: '보석공예가', 12: '가죽공예가', 13: '재봉사', 14: '연금술사', 15: '요리사', 16: '광부', 17: '원예가', 18: '어부' };
  const GATH = new Set([173, 174, 175, 202, 203, 208, 209, 214, 215]); // 채집 직업 퀘스트 묶음
  let D = null, dP = null, root = null, ctx = {}, S = null, css = null, ROWS = [], G = {}, cur = null, prT = 0, prBusy = false, prFail = false;

  /* ---------- 저장 · 자료 ---------- */
  function load() {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const lv = (v, d) => v >= 1 && v <= 100 ? Math.round(v) : d; o = o && typeof o === 'object' ? o : {};
    const jobs = (Array.isArray(o.jobs) ? o.jobs : []).filter(j => JOB[j]); let a = lv(o.a, 1), b = lv(o.b, 50); if (a > b) [a, b] = [b, a];
    return { jobs: new Set(jobs.length ? jobs : [8]), a, b, self: o.self ? 1 : 0, dn: o.dn && typeof o.dn === 'object' ? o.dn : {} };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ jobs: [...S.jobs], a: S.a, b: S.b, self: S.self, dn: S.dn })); } catch (e) {} }
  function data() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(BASE + 'data/quest/dol.json?v=' + VER).then(r => { if (!r.ok) throw new Error('채집·제작 퀘스트 자료를 못 받았어요'); return r.json(); }).then(j => {
      D = j; D.G.forEach(g => { G[g[0]] = g[2]; }); const Q = {}; D.Q.forEach(q => { Q[q.id] = q; });
      // 한 줄 = 낼 물건 하나
      D.Q.forEach(q => (q.need || []).forEach(n => ROWS.push({ g: q.g, lv: q.lv, i: n.i, n: n.n, hq: n.hq, c: n.c, m: n.m, gv: n.g, ck: n.ck })));
      D.D.forEach(d => ROWS.push({ g: d.g, lv: d.lv, i: d.i, n: d.n }));
      ROWS.sort((x, y) => x.lv - y.lv);
      return D;
    }).catch(e => { dP = null; throw e; }));
  }
  const it = i => D.I[i];
  const shop = (o, lv) => (o.v || []).find(p => p[4] <= lv); // 그 레벨에 갈 수 있는 상점

  /* ---------- 어떻게 마련하나 ---------- */
  // npc 상점 · mkt 장터 · give 받은 재료로 만들기 · make 만들기 · dig 캐기 · fish 낚기
  function way(r) {
    const o = it(r.i), g = GATH.has(r.g), self = S.self;
    if (r.gv) return 'give';
    if (self && g) return o.fa ? 'fish' : 'dig';
    if (self && o.r) return 'make';
    if (!r.hq && !r.c && shop(o, r.lv)) return 'npc';
    if (o.mk) return 'mkt';
    if (o.r) return 'make';
    return o.fa ? 'fish' : 'dig';
  }
  const key = (i, hq) => i + (hq ? 'h' : '');
  function add(m, i, n, r, hq) { const k = key(i, hq), x = m[k] || (m[k] = { i, n: 0, f: [], hq: hq ? 1 : 0, lv: r.lv }); x.n += n; x.lv = Math.min(x.lv, r.lv); if (!x.f.includes(r)) x.f.push(r); }
  // 직업에 맞는 재료 (크리스탈만 직업마다 다름)
  function ings(o) {
    if (!o.cx) return o.ing; const j = [...S.jobs].find(x => o.cx[x]), a = [];
    for (let k = 0; k < o.ing.length; k += 2) if (!it(o.ing[k]).cr) a.push(o.ing[k], o.ing[k + 1]);
    return a.concat(o.cx[j] || Object.values(o.cx)[0] || []);
  }
  // 만들 것 → 기본 재료까지 풀기 (상점에서 파는 재료는 사는 것으로)
  function leaf(i, n, A, r) {
    const o = it(i), self = S.self; if (o.cr) return add(A.cr, i, n, r);
    if (shop(o, r.lv) && !(self && o.at)) return add(A.npc, i, n, r);
    if (o.S && (self || !o.mk)) { const t = Math.ceil(n / o.S[3]); for (let k = 4; k < o.S.length; k += 2) leaf(o.S[k], o.S[k + 1] * t, A, r); return; }
    if ((self || !o.mk) && o.at) return add(A.dig, i, n, r);
    if ((self || !o.mk) && o.fa) return add(A.fish, i, n, r);
    add(A.mkt, i, n, r);
  }
  function plan() {
    const rows = ROWS.filter(r => r.lv >= S.a && r.lv <= S.b && G[r.g].some(j => S.jobs.has(j))), A = { npc: {}, mkt: {}, dig: {}, fish: {}, make: {}, cr: {}, after: {} }, kind = {};
    rows.forEach(r => {
      const w = way(r), o = it(r.i); kind[key(r.i, r.hq)] = w;
      (r.m || []).forEach(m => { if (m) add(A.mkt, m, 1, r); });
      if (r.gv || o.qo) { // 퀘스트를 받아야 시작되는 것
        add(A.after, r.i, r.n, r, r.hq); if (w === 'give' && o.ing) { const g = ings(o); for (let k = 0; k < g.length; k += 2) if (it(g[k]).cr) add(A.cr, g[k], g[k + 1] * Math.ceil(r.n / o.r[0][4]), r); }
        return;
      }
      if (w !== 'make') return add(A[w], r.i, r.n, r, w === 'mkt' && r.hq);
      add(A.make, r.i, r.n, r, r.hq); const t = Math.ceil(r.n / o.r[0][4]), g = ings(o); for (let k = 0; k < g.length; k += 2) leaf(g[k], g[k + 1] * t, A, r);
    });
    for (const k in A) A[k] = Object.values(A[k]);
    const c = f => Object.values(kind).filter(w => f.includes(w)).length;
    return { A, all: Object.keys(kind).length, buy: c(['npc', 'mkt']), dig: c(['dig', 'fish']), make: c(['make', 'give']) };
  }

  /* ---------- 장터 시세 ---------- */
  const PC = new Map();
  const scope = () => { let s = null; try { s = JSON.parse(localStorage.getItem('jamkeon.mkt.set') || 'null'); } catch (e) {} const M = window.JamMarket && window.JamMarket.meta && window.JamMarket.meta(); return s && s.server && s.server !== 'dc' ? String(s.server) : (M && M.dc) || '한국'; };
  const pk = x => scope() + '|' + key(x.i, x.hq);
  const pOf = x => { const c = PC.get(pk(x)); return c && Date.now() - c.t < PTTL ? c : null; };
  function avg(L, hq) {
    const p = (L || []).filter(l => !hq || l.hq).map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null;
    const md = p[p.length >> 1], k = p.filter(v => v <= md * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length);
  }
  async function getPrices(L) {
    const sc = scope(), jobs = [];
    for (const hq of [0, 1]) { const w = [...new Set(L.filter(x => x.hq === hq && !pOf(x)).map(x => x.i))]; for (let i = 0; i < w.length; i += 100) jobs.push([hq, w.slice(i, i + 100)]); }
    await Promise.all(jobs.map(async ([hq, part]) => {
      const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
      try {
        const r = await fetch(`${UNI}/${encodeURIComponent(sc)}/${part.join(',')}?listings=20&entries=20${hq ? '&hq=true' : ''}`, { signal: ac.signal });
        const j = r.status === 404 ? {} : r.ok ? await r.json() : await Promise.reject(new Error('시세 ' + r.status)), I = part.length === 1 ? { [part[0]]: j } : j.items || {};
        part.forEach(i => { const x = I[i] || {}; PC.set(sc + '|' + key(i, hq), { t: Date.now(), v: avg(x.recentHistory, hq) ?? avg(x.listings, hq) }); });
      } finally { clearTimeout(to); }
    }));
  }
  function wantPrices() {
    clearTimeout(prT); if (prBusy || !cur || cur.A.mkt.every(pOf)) return;
    prT = setTimeout(() => {
      if (!root || !cur) return; prBusy = true; prFail = false; paint();
      getPrices(cur.A.mkt).catch(() => { prFail = true; }).then(() => { prBusy = false; if (!root) return; paint(); if (!prFail) wantPrices(); });
    }, 250);
  }
  const ptx = x => { const c = pOf(x); return c ? c.v == null ? '매물 없음' : num(c.v) + '길' : prFail ? '시세 없음' : '시세 불러오는 중'; };
  function mkSum(L) { let v = 0, miss = 0; L.forEach(x => { const c = pOf(x); if (c && c.v != null) v += c.v * x.n; else miss++; }); return { v, miss }; }

  /* ---------- 그리기 ---------- */
  const at = (x, y) => `(${(+x).toFixed(1)}, ${(+y).toFixed(1)})`;
  const HQ = '<i class="qd-hq">HQ</i>';
  const cond = r => [r.c ? `소장 가치 ${num(r.c[0])} 이상` : '', r.m ? r.m[0] ? `${esc(it(r.m[0]).t)} 장착` : '마테리아 아무거나 1개 장착' : '', r.ck ? '1벌일 수도 있음' : ''].filter(Boolean).join(' · ');
  function lvs(f) { const j = [...new Set(f.map(r => { const L = G[r.g].filter(x => S.jobs.has(x)); return L.length > 2 ? '공통' : L.map(x => JOB[x]).join('·'); }))], l = [...new Set(f.map(r => r.lv))]; return `${j.slice(0, 2).join(' · ')}${j.length > 2 ? ' 외' : ''} ${l.slice(0, 3).join(' · ')}${l.length > 3 ? ' …' : ''}레벨`; }
  function li(x, extra, tag) {
    const o = it(x.i), k = key(x.i, x.hq) + (tag || ''), on = S.dn[k] >= x.n, c = x.f.map(cond).find(Boolean), mat = x.f.some(r => r.m && r.m.includes(x.i));
    return `<button type="button" class="qd-li${on ? ' dn' : ''}" data-k="${k}" data-n="${x.n}" aria-pressed="${on}"><span class="qd-ck"></span><img src="${ICO(o.ic)}" alt="" loading="lazy" decoding="async"><span class="qd-tx"><span class="qd-nm"><span>${esc(o.t)}</span>${x.hq ? HQ : ''}</span><span class="qd-mt">${[mat ? '장착할 것' : c && `<span class="qd-cn">${c}</span>`, extra, lvs(x.f)].filter(Boolean).join(' · ')}</span></span><span class="qd-q">${num(x.n)}</span></button>`;
  }
  const its = h => `<div class="qd-its">${h}</div>`;
  // 정거장 목록 [{t, sub, rows:[[x, extra]], tag, r, mk}]
  function stops(P) {
    const A = P.A, out = [], by = {}, zg = {};
    A.npc.forEach(x => { const v = shop(it(x.i), x.lv); (by[v[1]] = by[v[1]] || []).push([x, v]); });
    Object.entries(by).sort((a, b) => b[1].length - a[1].length).forEach(([z, L]) => {
      const N = [...new Set(L.map(l => l[1][0]))], vv = v => `${esc(v[0])} ${at(v[2], v[3])}`; L.sort((a, b) => N.indexOf(a[1][0]) - N.indexOf(b[1][0]));
      out.push({ t: z, sub: N.length === 1 ? vv(L[0][1]) : `상점 ${N.length}곳`, rows: L.map(([x, v]) => [x, N.length === 1 ? '' : vv(v), `${v[0]} ${at(v[2], v[3])}`]), r: num(L.reduce((s, [x]) => s + it(x.i).s * x.n, 0)) + '길' });
    });
    if (A.mkt.length) { const s = mkSum(A.mkt); out.push({ t: '장터 게시판', sub: '아무 도시에서', mk: 1, rows: A.mkt.slice().sort((a, b) => b.hq - a.hq || a.lv - b.lv).map(x => [x, ptx(x)]), r: s.miss === A.mkt.length ? prFail ? '시세 없음' : '시세 불러오는 중' : '약 ' + num(s.v) + '길' }); }
    [...A.dig, ...A.fish].forEach(x => {
      const o = it(x.i), p = o.at && !(o.fa && x.f.some(r => G[r.g].includes(18) && !G[r.g].includes(16))) ? o.at.find(a => S.jobs.has(a[0])) || o.at[0] : null, f = !p && o.fa ? o.fa[0] : null, z = p ? p[1] : f ? f[0] : '그 밖';
      (zg[z] = zg[z] || []).push([x, p ? `${esc(p[4] || JOB[p[0]])} ${at(p[2], p[3])}${p[5] ? ' · ' + p[5] : ''}` : f ? `${esc(f[3])} ${at(f[1], f[2])}${f[4] && f[4][0] ? ' · ' + esc(f[4][0]) : ''}` : '']);
    });
    Object.entries(zg).sort((a, b) => b[1].length - a[1].length).forEach(([z, L]) => out.push({ t: z, sub: '캐기 · 낚기', rows: L }));
    if (A.make.length) out.push({ t: '제작대', sub: '재료가 모이면', tag: 'm', rows: A.make.map(x => [x, '']) });
    if (A.cr.length) out.push({ t: '샤드 · 크리스탈', sub: '제작에 들어가는 만큼', cr: A.cr.slice().sort((a, b) => a.i - b.i) });
    if (A.after.length) out.push({ t: '퀘스트를 받은 뒤에', sub: '미리 준비할 수 없어요', tag: 'l', rows: A.after.map(x => [x, x.f.some(r => r.gv) ? '재료는 받아요' : '']) });
    return out;
  }
  function paint() {
    if (!root || !D) return; const P = cur = plan(), ST = stops(P), $ = s => root.querySelector(s), J = [...S.jobs].sort((a, b) => a - b).map(j => JOB[j]);
    root.querySelectorAll('[data-j]').forEach(b => { const on = S.jobs.has(+b.dataset.j); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    root.querySelectorAll('.qd-opt [data-s]').forEach(b => { const on = +b.dataset.s === S.self; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('.qd-ra').value = S.a; $('.qd-rb').value = S.b; $('.qd-bar i').style.cssText = `left:${(S.a - 1) / .99}%;right:${100 - (S.b - 1) / .99}%`;
    $('.qd-sum').innerHTML = `<h2><small>${J.length > 3 ? J.slice(0, 3).join(' · ') + ` 외 ${J.length - 3}` : J.join(' · ')} · ${S.a} → ${S.b}레벨</small>퀘스트에 낼 물건 ${P.all}가지</h2><div class="qd-3"><div class="k1"><em>${P.buy}</em><span>살 것</span></div><div class="k2"><em>${P.dig}</em><span>캘 것</span></div><div class="k3"><em>${P.make}</em><span>만들 것</span></div></div>`;
    $('.qd-rt').innerHTML = ST.length ? ST.map((s, i) => `<section class="qd-st"><span class="qd-no">${i + 1}</span><header><h3>${esc(s.t)}</h3><span>${s.sub}</span>${s.r ? `<span class="r">${s.r}</span>` : ''}</header>${s.cr ? its(`<div class="qd-cr">${s.cr.map(x => `<span><img src="${ICO(it(x.i).ic)}" alt="" loading="lazy">${esc(it(x.i).t)} <b>${num(x.n)}</b></span>`).join('')}</div>`) : its(s.rows.map(([x, e]) => li(x, e, s.tag)).join(''))}</section>`).join('') : '<p class="qd-no0">이 구간에는 낼 물건이 없어요.</p>';
    const sell = P.A.npc.reduce((s, x) => s + it(x.i).s * x.n, 0), mk = mkSum(P.A.mkt), wait = P.A.mkt.length && mk.miss === P.A.mkt.length, all = root.querySelectorAll('.qd-li').length, dn = root.querySelectorAll('.qd-li.dn').length;
    const mt = !P.A.mkt.length ? '0길' : wait ? prFail ? '시세 없음' : '불러오는 중' : num(mk.v) + '길';
    $('.qd-rc').innerHTML = `<h4>예상 비용</h4><p><span>상점</span><span>${num(sell)}길</span></p><p><span>장터</span><span>${mt}</span></p><p class="t"><span>합계</span><b>${num(sell + mk.v)}길</b></p>${P.A.mkt.length ? `<small>장터 값은 최근 거래 평균이에요${!wait && mk.miss && !prBusy ? `<br>값을 모르는 ${mk.miss}가지는 뺐어요` : ''}</small>` : ''}`;
    $('[data-copy]').hidden = !(P.A.npc.length + P.A.mkt.length); $('.qd-pg').textContent = all ? `${all}줄 가운데 ${dn}줄 챙김 · 이 브라우저에만 저장` : '';
    root.stops = ST;
  }
  const draw = () => { save(); paint(); wantPrices(); };
  async function copy() {
    const T = root.stops.filter(s => s.mk || s.rows && s.rows[0] && s.rows[0][2]).map(s => `[${s.t}]\n` + s.rows.map(([x, , v]) => `- ${it(x.i).t}${x.hq ? ' HQ' : ''} x${x.n}${v ? ` (${v})` : ''}`).join('\n')).join('\n\n');
    let ok = false; try { await navigator.clipboard.writeText(T); ok = true; } catch (e) { const a = document.createElement('textarea'); a.value = T; a.style.cssText = 'position:fixed;opacity:0'; root.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (e2) {} a.remove(); }
    if (ctx.toast) ctx.toast(ok ? '살 것 목록을 복사했어요' : '복사하지 못했어요');
  }
  function onClick(e) {
    const j = e.target.closest('[data-j]'), s = e.target.closest('[data-s]'), k = e.target.closest('[data-k]');
    if (e.target.closest('[data-copy]')) return copy();
    if (j) { const n = +j.dataset.j; if (!S.jobs.has(n)) S.jobs.add(n); else if (S.jobs.size > 1) S.jobs.delete(n); }
    else if (s) S.self = +s.dataset.s;
    else if (k) { const id = k.dataset.k, n = +k.dataset.n; if (S.dn[id] >= n) delete S.dn[id]; else S.dn[id] = n; const on = S.dn[id] >= n; k.classList.toggle('dn', on); k.setAttribute('aria-pressed', on); save(); const A = root.querySelectorAll('.qd-li').length; root.querySelector('.qd-pg').textContent = `${A}줄 가운데 ${root.querySelectorAll('.qd-li.dn').length}줄 챙김 · 이 브라우저에만 저장`; return; }
    else return;
    draw();
  }
  function onInput(e) {
    if (e.target.matches('.qd-ra')) S.a = Math.min(+e.target.value, S.b); else if (e.target.matches('.qd-rb')) S.b = Math.max(+e.target.value, S.a); else return;
    draw();
  }

  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif', DK = ':root:not([data-theme="light"]) .qdl';
  const CSS = `
.qdl{--qi:#1d1a2b;--qf:#fff;--qb:#fff;--ql:#e3dfec;--qk:#bdb6cf;--qm:#a86a00;--qd:#1f78a8;--qc:#b0472f;--qw:#a3331a;color:var(--tx);font:500 14px/1.45 ${F}}
.qdl *,.qdl *::before,.qdl *::after{box-sizing:border-box}.qdl button{font:inherit;color:inherit;border:0;background:none;margin:0;padding:0;cursor:pointer;text-align:left}.qdl :focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.qdl .qd-pk{display:flex;align-items:center;gap:26px;flex-wrap:wrap;margin-bottom:22px}
.qdl .qd-jb{display:flex;gap:2px;background:var(--qb);border:1px solid var(--ql);border-radius:12px;padding:4px}
.qdl .qd-jb button{width:67px;height:64px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11.5px;line-height:18px;white-space:nowrap;word-break:keep-all;color:var(--sub);letter-spacing:-.03em;transition:background .2s,color .2s}
.qdl .qd-jb img{display:block;width:30px;height:30px;filter:grayscale(1) opacity(.65);transition:filter .2s}
.qdl .qd-jb button.on{background:var(--qi);color:var(--qf)}.qdl .qd-jb button.on img{filter:none}
.qdl .qd-rg{flex:1;min-width:300px}.qdl .qd-lb{position:relative;height:18px;font-size:12px;line-height:18px;color:var(--sub);margin:4px 12px 0}.qdl .qd-lb span{position:absolute;transform:translateX(-50%)}
.qdl .qd-bar{position:relative;height:34px}.qdl .qd-bar>span{position:absolute;left:12px;right:12px;top:15px;height:4px;border-radius:2px;background:var(--ql)}.qdl .qd-bar i{position:absolute;top:0;height:4px;background:var(--qi)}
.qdl .qd-bar input{position:absolute;left:0;top:0;width:100%;height:34px;margin:0;-webkit-appearance:none;appearance:none;background:none;pointer-events:none}
.qdl .qd-bar input::-webkit-slider-thumb{-webkit-appearance:none;pointer-events:auto;width:24px;height:24px;border-radius:50%;background:var(--qb);border:3px solid var(--qi);cursor:grab}
.qdl .qd-bar input::-moz-range-thumb{pointer-events:auto;width:18px;height:18px;border-radius:50%;background:var(--qb);border:3px solid var(--qi);cursor:grab}
.qdl .qd-sum{border-top:2px solid var(--qi);padding:18px 0 22px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 40px;align-items:end}
.qdl .qd-sum h2{margin:0;font-size:42px;line-height:1.15;letter-spacing:-.035em;font-weight:750;word-break:keep-all;color:var(--tx)}.qdl .qd-sum small{display:block;font-size:16px;font-weight:500;letter-spacing:0;color:var(--sub);margin-bottom:6px;line-height:1.4}
.qdl .qd-3{display:flex;gap:32px}.qdl .qd-3 div{white-space:nowrap}.qdl .qd-3 em{font-style:normal;font-size:42px;line-height:1;font-weight:750;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.qdl .qd-3 span{font-size:15px;color:var(--sub);margin-left:5px}.qdl .qd-3 .k1 em{color:var(--qm)}.qdl .qd-3 .k2 em{color:var(--qd)}.qdl .qd-3 .k3 em{color:var(--qc)}
.qdl .qd-co{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:34px;align-items:start}
.qdl .qd-st{position:relative;padding:0 0 26px 62px}.qdl .qd-st::before{content:"";position:absolute;left:19px;top:20px;bottom:-20px;width:2px;background:repeating-linear-gradient(var(--qk) 0 5px,transparent 5px 11px)}.qdl .qd-st:last-child::before{display:none}
.qdl .qd-no{position:absolute;left:0;top:0;width:40px;height:40px;border-radius:50%;background:var(--qi);color:var(--qf);font-size:17px;line-height:40px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums;z-index:1}
.qdl .qd-st>header{display:flex;align-items:baseline;gap:10px;min-height:40px;padding-top:7px;flex-wrap:wrap}.qdl .qd-st h3{margin:0;font-size:20px;line-height:26px;letter-spacing:-.02em;font-weight:700;white-space:nowrap;color:var(--tx)}.qdl .qd-st header span{color:var(--sub);font-size:14px;white-space:nowrap}.qdl .qd-st header .r{margin-left:auto;font-variant-numeric:tabular-nums}
.qdl .qd-its{background:var(--qb);border:1px solid var(--ql);border-radius:12px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1px;background-color:var(--ql);overflow:hidden}
.qdl .qd-li{display:grid;grid-template-columns:22px 40px minmax(0,1fr) auto;gap:11px;align-items:center;padding:9px 14px;min-height:60px;background:var(--qb);min-width:0}.qdl .qd-li:last-child:nth-child(odd){grid-column:1/-1}.qdl .qd-li:focus-visible{outline-offset:-3px}
.qdl .qd-ck{width:22px;height:22px;border:1.5px solid var(--qk);border-radius:6px;display:flex;align-items:center;justify-content:center;transition:background .2s,border-color .2s}.qdl .qd-ck::after{content:"";flex:none;width:22px;height:22px;background:var(--qf);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;transform:scale(0);transition:transform .2s}
.qdl .dn .qd-ck{background:var(--qi);border-color:var(--qi)}.qdl .dn .qd-ck::after{transform:scale(1)}
.qdl .qd-li img{display:block;width:40px;height:40px;border-radius:7px;background:#2b2e3b}.qdl .qd-tx{min-width:0}
.qdl .qd-nm{display:flex;gap:6px;align-items:center;font-size:15px;line-height:22px;font-weight:600;white-space:nowrap}.qdl .qd-nm>span{overflow:hidden;text-overflow:ellipsis;background:linear-gradient(currentColor,currentColor) 0 54%/0 1.5px no-repeat;transition:background-size .3s}.qdl .dn .qd-nm>span{background-size:100% 1.5px}
.qdl .qd-li.dn .qd-nm,.qdl .qd-li.dn .qd-q{color:var(--sub)}.qdl .qd-li.dn img{opacity:.55}
.qdl .qd-mt{display:block;font-size:12.5px;line-height:18px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.qdl .qd-cn{color:var(--qw);font-weight:600}.qdl .qd-mt:has(.qd-cn){white-space:normal;word-break:keep-all}
.qdl .qd-q{font-size:21px;line-height:26px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.qdl .qd-hq{font-style:normal;font-weight:700;font-size:11px;height:20px;line-height:20px;padding:.5px 5px 0;border-radius:4px;background:#1d1a2b;color:#ffd97a;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;letter-spacing:.02em;flex:none}
.qdl .qd-cr{grid-column:1/-1;display:flex;gap:10px 18px;flex-wrap:wrap;font-size:14px;padding:12px 14px;background:var(--qb)}.qdl .qd-cr span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.qdl .qd-cr img{width:24px;height:24px}
.qdl .qd-sd{position:sticky;top:92px}
.qdl .qd-opt{display:flex;border:1px solid var(--ql);border-radius:11px;background:var(--qb);padding:3px;margin-bottom:14px}.qdl .qd-opt button{flex:1;display:flex;align-items:center;justify-content:center;height:40px;line-height:40px;padding:0;border-radius:8px;font-size:13.5px;font-weight:600;color:var(--sub);white-space:nowrap;word-break:keep-all;transition:background .2s,color .2s}.qdl .qd-opt button.on{background:var(--qi);color:var(--qf)}
.qdl .qd-rc{background:var(--qb);padding:20px 20px 24px;--z:7px;-webkit-mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/calc(2*var(--z)) 100%;mask:conic-gradient(from -45deg at bottom,#0000,#000 1deg 89deg,#0000 90deg) 50%/calc(2*var(--z)) 100%}
.qdl .qd-rc h4{margin:0 0 12px;font-size:15px;line-height:22px;font-weight:700;color:var(--tx)}.qdl .qd-rc p{margin:0;display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:14px;white-space:nowrap}.qdl .qd-rc p span:last-child{font-variant-numeric:tabular-nums}
.qdl .qd-rc .t{border-top:1.5px dashed var(--qk);margin-top:8px;padding-top:12px;font-size:15px;align-items:baseline}.qdl .qd-rc .t b{font-size:26px;line-height:32px;letter-spacing:-.02em;font-weight:750;font-variant-numeric:tabular-nums}.qdl .qd-rc small{display:block;color:var(--sub);font-size:12.5px;line-height:19px;margin-top:6px}
.qdl .qd-go{display:flex;width:100%;height:50px;line-height:50px;padding:.5px 0 0;align-items:center;justify-content:center;background:var(--qi);color:var(--qf);border-radius:11px;font-weight:650;font-size:15px;margin-top:14px;white-space:nowrap;word-break:keep-all}@media(min-resolution:1.9dppx){.qdl .qd-go{padding-top:0}}.qdl .qd-go[hidden]{display:none}
.qdl .qd-pg{margin:12px 2px 0;color:var(--sub);font-size:13px;line-height:20px;word-break:keep-all}.qdl .qd-no0{margin:0;padding:40px 0;color:var(--sub);font-size:15px}
@media(max-width:1000px){.qdl .qd-co{grid-template-columns:minmax(0,1fr);gap:22px}.qdl .qd-sd{position:static;order:-1}}
@media(max-width:700px){.qdl .qd-pk{gap:14px}.qdl .qd-jb{overflow-x:auto;max-width:100%;scrollbar-width:none}.qdl .qd-jb::-webkit-scrollbar{display:none}.qdl .qd-jb button{flex:0 0 63px}.qdl .qd-rg{flex-basis:100%;min-width:0}.qdl .qd-sum{grid-template-columns:minmax(0,1fr);gap:16px}.qdl .qd-sum h2{font-size:30px}.qdl .qd-3{gap:22px}.qdl .qd-3 em{font-size:34px}.qdl .qd-its{grid-template-columns:minmax(0,1fr)}
.qdl .qd-st{padding-left:0}.qdl .qd-st::before{display:none}.qdl .qd-no{width:30px;height:30px;line-height:30px;font-size:14px;top:5px}.qdl .qd-st>header{padding-left:40px;padding-bottom:6px;gap:0 8px}.qdl .qd-st h3{font-size:18px}.qdl .qd-st header .r{margin-left:0}.qdl .qd-mt{white-space:normal;word-break:keep-all}}
@media(prefers-reduced-motion:reduce){.qdl *,.qdl *::after{transition:none!important}}
@media(prefers-color-scheme:dark){${DK}{--qi:#eceaf3;--qf:#1d1a2b;--qb:#25232f;--ql:#383547;--qk:#6a6580;--qm:#e6b450;--qd:#6cbce6;--qc:#ee8a70;--qw:#f29a82}${DK} .qd-hq{background:#0f0d17}${DK} .qd-jb img{filter:grayscale(1) opacity(.8)}${DK} .qd-jb button.on img{filter:brightness(.45)}}
`;
  function mount(el, c) {
    ctx = c || {}; S = load(); cur = null;
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="qdl"><p class="qd-no0">불러오는 중…</p></div>'; const me = root = el.firstChild;
    data().then(() => {
      if (root !== me) return;
      me.innerHTML = `<div class="qd-pk"><div class="qd-jb" role="group" aria-label="직업">${Object.keys(JOB).map(j => `<button type="button" data-j="${j}"><img src="${BASE}assets/jobs/dol/${j}.webp" alt="">${JOB[j]}</button>`).join('')}</div>
<div class="qd-rg"><div class="qd-bar"><span><i></i></span><input class="qd-ra" type="range" min="1" max="100" aria-label="지금 레벨"><input class="qd-rb" type="range" min="1" max="100" aria-label="올릴 레벨"></div><div class="qd-lb">${[1, 25, 50, 75, 100].map(v => `<span style="left:${(v - 1) / .99}%">${v}</span>`).join('')}</div></div></div>
<div class="qd-sum"></div><div class="qd-co"><div class="qd-rt"></div><aside class="qd-sd"><div class="qd-opt" role="group" aria-label="마련하는 방법"><button type="button" data-s="0">살 수 있으면 사기</button><button type="button" data-s="1">직접 캐고 만들기</button></div><div class="qd-rc"></div><button type="button" class="qd-go" data-copy>살 것 목록 복사</button><p class="qd-pg"></p></aside></div>`;
      me.addEventListener('click', onClick); me.addEventListener('input', onInput); draw(); openAt();
    }).catch(e => { if (root === me) me.innerHTML = `<p class="qd-no0">${esc(e.message)} — 새로고침 해 주세요.</p>`; });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  // 그 퀘스트의 직업 · 레벨만 골라서 낼 물건을 보여 줌 (저장된 레벨 칸은 직접 누를 때까지 안 바꿈)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab !== 'dol' || !D || !root || !root.querySelector('.qd-ra')) return; window.JamOpenAt = null;
    const q = o.q && D.Q.find(x => x.id === +o.q), j = o.job && Object.keys(JOB).find(k => JOB[k] === o.job); if (j) S.jobs = new Set([+j]); if (!q) { if (j) { paint(); wantPrices(); } return; }
    const L = G[q.g] || []; if (!L.some(x => S.jobs.has(x)) && L.length) S.jobs = new Set([L[0]]); S.a = S.b = Math.max(1, Math.min(100, q.lv)); paint(); wantPrices();
    const n = (q.need || [])[0], e = n && root.querySelector(`[data-k^="${n.i}"]`); if (e) window.JamHub.flash(e);
  }
  addEventListener('jam:openat', openAt);
  function unmount() { clearTimeout(prT); root = null; cur = null; }
  window.JamQuestDol = { mount, unmount };
})();
