/* tribe.js — 🤝 우호부족 정리 (어디서 시작 · 퀘스트 받는 곳 · 조건 · 우호도 단계 · 퀘스트 보상 · 맹우 퀘스트 · 교환품 전부)
 *
 * 데이터: data/tribe/tribe.json (tools/tribe-build.js 가 한섭 게임 데이터로 만듦)
 *   X = 확장팩 이름 · R = 우호도 단계 [{id, n(이름 · 신생), a(창천부터 쓰는 이름 · 8단계만 다름), q(그 단계에서 채우는 우호도)}]
 *   G = 길 {n, ic} · U = 아이템 분류 이름 목록 · I = 아이템 표 {id: [이름, 아이콘, 종류, U 번호]} · Q = 퀘스트 이름 표 {id: 이름}
 *     종류: m 탈것 · p 꼬마 친구 · o 오케스트리온 · pt 초상화 · em 감정 표현 · fa 패션 소품 · tt 카드 · d 염료 · e 장비 · mt 마테리아 · h 가구 · t 재료
 *   A = 외전(맹우) 퀘스트 줄 [{g(일지 묶음 이름), c(일지 분류 이름), x(확장팩), lv, cj, tr[부족 id], end(마지막 퀘스트 id), up(1 = 마지막 퀘스트에 우호도 상승),
 *        need[{t 부족, q 퀘스트, rk 그 퀘스트를 끝낸 단계}] 받는 조건(선행 퀘스트 칸에 적힌 것만 · 없으면 비어 있음),
 *        q[{id, n, lv, at, gc(1 = 서로 잠긴 첫 퀘스트), g 길, it[[아이템, 개수]], op, em{n, ic}, ach[{n, ti[칭호]}]}]}]
 *   T = 부족 [{id, n(공식 이름), s(짧은 이름), x(확장팩), mr(우호도 퀘스트로 닿는 단계), top(최고 단계), ic(문장 아이콘), cur{id,n,ic},
 *        tq(최고 단계가 되는 우호도 퀘스트 id) | ta(1 = 외전 퀘스트 줄을 끝내야 최고 단계), al(A 번호 · 없으면 외전 없음),
 *        first{id,n,lv,cj,at{npc,z,r,sub,x,y,map,sf}}, pre[선행 퀘스트, 가까운 것부터 · msq=메인 퀘스트],
 *        st[{id,n,rk(받는 단계),to(끝낸 뒤 단계), g, it, op, em}] 우호도 퀘스트와 한 번 보상, ach[{rk, n, ti}] 단계 업적,
 *        dn 반복 퀘스트 수, dr{단계:수}, cj[반복 퀘스트 클래스], dg 반복 퀘스트 받는 곳, dgl[길 작은 값, 큰 값],
 *        dq[{r[단계 처음, 끝], n 퀘스트 수, rep[우호도], cur[화폐 개수], cb[지금 단계별 화폐 개수], tm[석판 아이템, 개수],
 *            it[{i | u+ic, c[개수], k(1 = 일부 퀘스트만), w(클래스 묶음)}], op{u, k 고르는 가짓수, c, m 종류 수, n}}] 반복 퀘스트 보상,
 *        v[교환 상인], sh[{n 상점 이름, g(1 = 길 상점)}],
 *        rw[{i 아이템, s 상점 번호, c 값, g(1 = 길), q 개수, oc[[아이템, 개수]] 다른 값, gq 필요한 퀘스트, rk 살 수 있는 우호도 단계, al 외전 줄 번호}]}]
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
  const KN = { m: '탈것', p: '꼬마 친구', o: '오케스트리온', pt: '초상화', em: '감정 표현', fa: '패션 소품', tt: '카드', d: '염료', h: '가구', e: '장비', mt: '마테리아', t: '재료' };
  const KCH = [['all', '모든 교환품'], ['m', '탈것'], ['p', '꼬마 친구'], ['o', '오케스트리온'], ['pt', '초상화'], ['d', '염료'], ['h', '가구'], ['e', '장비'], ['t', '재료'], ['etc', '그 밖']];
  const KMAIN = new Set(['m', 'p', 'o', 'pt', 'd', 'h', 'e', 't']);
  const kindOk = (r, k) => k === 'all' || (k === 'etc' ? !KMAIN.has(r.k) : r.k === k);
  const CHUNK = 80, FOLD = 24;
  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, io = null;
  let S = { view: 'tribe', exp: -1, st: 'all', q: '', open: {}, aopen: {}, kind: 'all' };
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let P = {};
  const readP = () => { const o = rd(KEY, {}); P = o && typeof o.p === 'object' && o.p ? o.p : {}; };
  const saveP = () => wr(KEY, { p: P });
  const stOf = id => P[id] === 2 ? 2 : P[id] === 1 ? 1 : 0;
  const fmt = n => Number(n || 0).toLocaleString('ko-KR');
  const rng = a => !a ? '' : a[0] === a[1] ? fmt(a[0]) : fmt(a[0]) + '~' + fmt(a[1]);
  // 받침에 따라 조사 고르기 (맹우가 · 맹약이)
  const jo = (w, a, b) => { const c = String(w || '').charCodeAt(String(w || '').length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };
  const qn = n => `<span class="tsq" title="${esc(n)}">「${esc(n)}」</span>`;

  /* ---------- 데이터 ---------- */
  function load(url) {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(url || C.dataUrl || './data/tribe/tribe.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { prep(j); D = j; dErr = null; return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  // 8단계 이름: 신생 부족은 이름(맹우) · 창천부터는 a(맹약)
  const rkName = (j, t, rk) => { const r = j.R.find(x => x.id === rk); return !r ? '' : t.x > 0 ? r.a : r.n; };
  function prep(j) {
    j.I = j.I || {}; j.U = j.U || []; j.Q = j.Q || {}; j.A = j.A || []; j.G = j.G || { n: '길', ic: 0 };
    const item = id => { const a = j.I[id] || ['', 0, '', -1]; return { i: id, n: a[0], ic: a[1], k: a[2] || '', u: a[3] >= 0 ? j.U[a[3]] || '' : '' }; };
    j.item = item;
    const pl = (w, a) => { if (a) w.push(a.npc, a.z, a.r, a.sub); };
    const once = (w, o) => { (o.it || []).concat(o.op || []).forEach(x => w.push(item(x[0]).n)); if (o.em) w.push(o.em.n); (o.ach || []).forEach(a => w.push(a.n, (a.ti || []).join('|'))); };
    j.A.forEach(L => { const w = [L.g, L.c]; L.q.forEach(q => { w.push(q.n); pl(w, q.at); once(w, q); }); L._q = norm(w.filter(Boolean).join('|')); });
    j.T.forEach(t => {
      t.rw = t.rw || []; t.sh = t.sh || []; t.top = t.top || t.mr;
      const w = [t.n, t.s, t.cur && t.cur.n];
      if (t.first) { w.push(t.first.n); pl(w, t.first.at); }
      (t.pre || []).forEach(p => { w.push(p.n); pl(w, p.at); });
      (t.st || []).forEach(q => { w.push(q.n); once(w, q); });
      (t.ach || []).forEach(a => w.push(a.n, (a.ti || []).join('|')));
      (t.dq || []).forEach(d => { if (d.tm) w.push(item(d.tm[0]).n); (d.it || []).forEach(x => w.push(x.i ? item(x.i).n : x.u)); });
      pl(w, t.dg); (t.v || []).forEach(v => pl(w, v)); t.sh.forEach(s => w.push(s.n));
      t.rw.forEach(r => {
        const a = item(r.i); r.n = a.n; r.ic = a.ic; r.k = a.k; r.u = a.u; r._t = t;
        r.gqn = r.gq ? j.Q[r.gq] || '' : '';
        if (r.oc) r.oc = r.oc.map(x => { const b = item(x[0]); return { n: b.n, ic: b.ic, c: x[1] }; });
        r._q = norm([r.n, r.u, KN[r.k], r.gqn, r.rk ? rkName(j, t, r.rk) : '', r.g ? j.G.n : t.cur && t.cur.n].filter(Boolean).join('|'));
        w.push(r.n);
      });
      if (t.al != null && j.A[t.al]) { w.push(j.A[t.al].g); j.A[t.al].q.forEach(q => w.push(q.n)); }
      t._q = norm(w.filter(Boolean).join('|'));
      t._battle = (t.cj || []).some(c => /투사/.test(c));
    });
    j.RW = [].concat(...j.T.map(t => t.rw));
  }

  /* ---------- 작은 조각 ---------- */
  const typeOf = t => { const c = (t.cj || []).join(' '); if (/투사/.test(c)) return ['전투', 'bt']; if (/제작자/.test(c) && /채집가/.test(c)) return ['제작 · 채집', 'mx']; if (/제작자/.test(c)) return ['제작', 'cr']; if (/채집가/.test(c)) return ['채집', 'ga']; return null; };
  const rankName = (t, rk) => rkName(D, t, rk);
  const rankPill = (t, rk, cls) => `<span class="tpl ${cls || 'trk'}${rk >= t.top ? ' ttop' : ''}">${esc(rankName(t, rk))}</span>`;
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
  // 보상 알약: 아이콘 + 이름 + 개수 (+ 작은 덧말)
  const chip = (ic, name, cnt, note) => `<span class="tpl trc">${ic ? img(ic, 'tci', '') : ''}<span>${esc(name)}</span>${cnt ? `<b>×${esc(cnt)}</b>` : ''}${note ? `<small>${esc(note)}</small>` : ''}</span>`;
  const itemChip = (x, note) => { const a = D.item(x[0]); return chip(a.ic, a.n, x[1] > 1 || note ? fmt(x[1]) : '', note); };
  const gilChip = v => `<span class="tpl trc">${img(D.G.ic, 'tci', '')}<span>${esc(D.G.n)}</span><b>${esc(v)}</b></span>`;
  // 한 번 보상 (우호도 퀘스트 · 외전 퀘스트): 아이템 · 고르는 보상 · 감정 표현 · 업적 칭호
  function onceChips(o, withGil) {
    const a = [];
    if (withGil && o.g) a.push(gilChip(fmt(o.g)));
    (o.it || []).forEach(x => a.push(itemChip(x)));
    if (o.op) a.push(`<span class="tlb">하나 선택</span>` + o.op.map(x => itemChip(x)).join(''));
    if (o.em) a.push(chip(o.em.ic, o.em.n, '', KN.em));
    (o.ach || []).forEach(x => a.push(`<span class="tpl tachv">업적</span>${qn(x.n)}${x.ti ? `<span class="tpl tti">칭호</span>${qn(x.ti.join(' / '))}` : ''}`));
    return a.join('');
  }
  const hasOnce = o => !!((o.it && o.it.length) || o.op || o.em || (o.ach && o.ach.length));
  function costHtml(r) {
    const t = r._t, a = [];
    if (r.g) a.push(`${img(D.G.ic, 'tci', D.G.n)}<span class="tpl tnum">${fmt(r.c)}</span><span class="tun">${esc(D.G.n)}</span>`);
    else if (r.c) a.push(`${t.cur ? img(t.cur.ic, 'tci', t.cur.n) : ''}<span class="tpl tnum">${fmt(r.c)}</span>`);
    (r.oc || []).forEach(o => a.push(`${img(o.ic, 'tci', o.n)}<span class="tpl tnum">${fmt(o.c)}</span>`));
    return `<span class="tcost">${a.join('<span class="tplus">+</span>')}</span>`;
  }
  // 살 수 있는 조건: 우호도 단계 알약은 줄마다 꼭 보임 (데이터에 없으면 「조건 없음」)
  // 단계를 올리는 퀘스트 이름은 「우호도 단계」 칸에 있어서 여기서는 단계 알약만 · 맹우 퀘스트나 다른 퀘스트가 조건이면 이름도 적음
  function gateHtml(r) {
    const t = r._t; let p = '';
    if (r.rk) p += rankPill(t, r.rk, 'trq');
    if (r.al != null) p += `<span class="tpl tal">맹우 퀘스트</span>`;
    if (!r.rk && r.al == null) p += `<span class="tpl tno">${r.gq ? '단계 조건 없음' : '조건 없음'}</span>`;
    return `<div class="tgate"><span class="tlb">필요 단계</span>${p}${r.gqn && (!r.rk || r.al != null) ? `<span class="tgq" title="${esc('「' + r.gqn + '」 완료 후')}">「${esc(r.gqn)}」 완료 후</span>` : ''}</div>`;
  }
  function rewardCard(r, showTribe, qq) {
    const kn = KN[r.k], k = (kn ? `<span class="tpl tk-${r.k}">${kn}</span>` : '') + (r.u && r.u !== kn && (!kn || r.k === 'e' || r.k === 'h' || r.k === 't') ? `<span class="tpl tku">${esc(r.u)}</span>` : '');
    return `<div class="trw${r.k === 'm' || r.k === 'p' ? ' thi thi-' + r.k : ''}${qq && r._q.includes(qq) ? ' tqm' : ''}">${img(r.ic, 'tri', r.n)}<div class="trx"><div class="trn"><b title="${esc(r.n)}">${esc(r.n)}</b>${r.q ? `<small>×${r.q}</small>` : ''}</div>
      <div class="trm">${k}${showTribe ? `<span class="tpl ttr">${esc(r._t.s)}</span>` : ''}${costHtml(r)}</div>${gateHtml(r)}</div></div>`;
  }
  const pri = r => (r.k === 'm' ? 0 : r.k === 'p' ? 1 : 2);
  const sortRows = a => a.map((o, i) => [o, i]).sort((x, y) => pri(x[0]) - pri(y[0]) || x[1] - y[1]).map(x => x[0]);

  /* ---------- 부족 자세히 ---------- */
  function secStart(t) {
    const f = t.first, pre = (t.pre || []).slice().reverse(); if (!f) return '';
    const preHtml = pre.length ? `<details class="tpre"><summary>먼저 끝낼 퀘스트 <span class="tpl tnum">${pre.length}</span></summary><ol>
      ${pre.map(p => `<li class="${p.msq ? 'tmsq' : ''}"><div class="tqn">${p.msq ? '<span class="tpl tmq">메인 퀘스트</span>' : ''}<b>${esc(p.n)}</b>${p.lv ? `<span class="tpl tlv">Lv ${p.lv}</span>` : ''}</div>
        ${p.at ? `<div class="tqa">${esc(p.at.npc || '')}${p.at.z ? ' · ' + esc(p.at.z) : ''} ${xy(p.at)}</div>` : ''}${p.more && p.more.length ? `<div class="tqa">함께 필요: ${p.more.map(esc).join(', ')}</div>` : ''}</li>`).join('')}
      <li class="tnow"><div class="tqn"><b>${esc(f.n)}</b><span class="tpl tst0">이 부족 첫 퀘스트</span></div></li></ol></details>` : '';
    return `<section class="tbx"><h4>시작하기</h4>
      <div class="tfq"><div class="tqn"><b>「${esc(f.n)}」</b>${f.lv ? `<span class="tpl tlv">Lv ${f.lv}</span>` : ''}${f.cj ? `<span class="tpl tcj">${esc(f.cj)}</span>` : ''}</div>
      ${placeLine(f.at, '받는 곳')}</div>${mapMini(f.at)}${preHtml}</section>`;
  }
  const secDaily = t => t.dn ? `<section class="tbx"><h4>반복 퀘스트 <span class="tsub">모두 ${t.dn}개</span></h4>${placeLine(t.dg, '받는 곳')}${t.cj ? `<div class="tcjl">${t.cj.map(c => `<span class="tpl tcj">${esc(c)}</span>`).join('')}</div>` : ''}</section>` : '';
  function secLadder(t) {
    const L = t.al != null ? D.A[t.al] : null, rows = [];
    const tos = (t.st || []).map(q => q.to).filter(Boolean), start = tos.length ? Math.min(...tos) : 1; // 첫 퀘스트를 끝낸 뒤 단계부터
    for (let r = start; r <= t.top; r++) {
      const qs = (t.st || []).filter(q => q.rk === r), dn = t.dr && t.dr[r], R = D.R.find(x => x.id === r);
      if (r > t.mr && !(r === t.top && t.ta && L)) continue;
      const allied = r > t.mr ? `<span class="tpl tal">맹우 퀘스트</span>${qn(D.Q[L.end] || L.q[L.q.length - 1].n)}` : '';
      rows.push(`<li>${rankPill(t, r)}<div class="tlq">${R && R.q && r < t.mr ? `<span class="tpl tnum trep" title="이 단계에서 채우는 우호도">${fmt(R.q)}</span>` : ''}${qs.map(q => qn(q.n)).join('')}${dn ? `<span class="tdn">반복 퀘스트 ${dn}개</span>` : ''}${allied}${!qs.length && !dn && !allied ? '<span class="tdn">—</span>' : ''}</div></li>`);
    }
    return `<section class="tbx"><h4>우호도 단계 <span class="tsub">숫자는 그 단계에서 채우는 우호도</span></h4><ol class="tlad">${rows.join('')}</ol>${start > 1 ? `<div class="tnote">첫 퀘스트를 끝내면 ${esc(rankName(t, start))} 단계에서 시작해요.</div>` : ''}</section>`;
  }
  // 최대 우호도 · 맹우 조건
  function secMax(t) {
    const L = t.al != null ? D.A[t.al] : null, top = rankName(t, t.top), fq = t.tq ? (t.st || []).find(q => q.id === t.tq) : null;
    let how = '';
    if (fq) how = `${rankPill(t, fq.rk)} 단계에서 마지막 우호도 퀘스트 ${qn(fq.n)} 하나를 끝내면 ${esc(top)}${jo(top, '이', '가')} 돼요.`;
    else if (t.ta && L) how = `맹우 퀘스트(우호부족 외전)를 마지막 ${qn(L.q[L.q.length - 1].n)}까지 끝내면 ${esc(top)}${jo(top, '이', '가')} 돼요. 반복 퀘스트와 우호도 퀘스트만으로는 ${esc(rankName(t, t.mr))}에서 멈춰요.`;
    else how = '최고 단계가 되는 길은 게임 데이터에 적혀 있지 않아요.';
    const need = L && L.need ? L.need.filter(n => n.t === t.id)[0] : null;
    return `<section class="tbx"><h4>최대 우호도 · 맹우 조건</h4>
      <div class="tmx2"><span class="tlb">반복 · 우호도 퀘스트로</span>${rankPill(t, t.mr)}<span class="tpl tnum">${t.mr}</span><span class="tun">단계</span></div>
      <div class="tmx2"><span class="tlb">최고 단계</span>${rankPill(t, t.top)}<span class="tpl tnum">${t.top}</span><span class="tun">단계</span></div>
      <p class="tp">${how}</p>
      ${t.x > 0 ? `<p class="tp tmut">창천부터는 8단계 이름이 「${esc(top)}」이에요. 신생 부족의 8단계는 「${esc(D.R.find(x => x.id === t.top).n)}」예요.</p>` : ''}
      ${L ? `<p class="tp">${need ? `이 부족이 ${rankPill(t, need.rk || t.top)} 단계여야 맹우 퀘스트를 받을 수 있어요.` : '맹우 퀘스트를 받는 곳과 조건은 「맹우 퀘스트」 칸을 봐 주세요.'}</p>` : `<p class="tp tmut">${esc(EXS[t.x] || '')} 부족에는 외전(맹우) 퀘스트가 게임 데이터에 없어요.</p>`}</section>`;
  }
  // 퀘스트 보상: 반복 퀘스트 단계별 · 우호도 퀘스트 한 번 보상 · 단계 업적
  function secRewards(t) {
    const cur = t.cur, tiers = (t.dq || []).map(d => {
      const a = [];
      if (d.rep) a.push(`<span class="tpl trp">우호도 +${rng(d.rep)}</span>`);
      if (d.cur && cur) a.push(chip(cur.ic, cur.n, rng(d.cur)));
      if (d.tm) { const x = D.item(d.tm[0]); a.push(chip(x.ic, x.n, fmt(d.tm[1]))); }
      (d.it || []).forEach(x => { const o = x.i ? D.item(x.i) : { n: x.u, ic: x.ic }; a.push(chip(o.ic, o.n, rng(x.c), [x.w, x.k ? '일부 퀘스트' : ''].filter(Boolean).join(' · '))); });
      if (d.op) a.push(`<span class="tpl trc"><span>선택 보상</span><small>${esc(d.op.u || '아이템')} ${d.op.k}가지 가운데 하나${d.op.n ? ' · 일부 퀘스트' : ''}</small></span>`);
      const cb = d.cb ? (() => { const g = []; d.cb.forEach((n, i) => { const l = g[g.length - 1]; if (l && l.n === n) l.b = i + 1; else g.push({ n, a: i + 1, b: i + 1 }); }); return `<div class="tnote">${esc(cur ? cur.n : '화폐')} 개수는 지금 단계에 따라 달라요: ${g.map(x => `${esc(rankName(t, x.a))}${x.b > x.a ? '~' + esc(rankName(t, x.b)) : ''} ${x.n}개`).join(' · ')}</div>`; })() : '';
      return `<li><span class="tdr">${rankPill(t, d.r[0])}${d.r[1] > d.r[0] ? `<span class="ttil">~</span>${rankPill(t, d.r[1])}` : ''}</span><div class="tdw">${a.join('')}${cb}</div></li>`;
    }).join('');
    const once = (t.st || []).filter(hasOnce), gl = (t.st || []).map(q => q.g).filter(Boolean);
    const ach = (t.ach || []).filter(a => a.ti);
    if (!tiers && !once.length && !ach.length && !gl.length) return '';
    return `<section class="tbx twide"><h4>퀘스트 보상</h4>
      ${tiers ? `<h5>반복 퀘스트 한 번마다 <span class="tsub">퀘스트를 받는 단계별</span></h5><ul class="tdq">${tiers}</ul>${t.dgl ? `<div class="tnote">${esc(D.G.n)} ${rng(t.dgl)} (퀘스트마다 달라요)</div>` : ''}` : ''}
      ${(once.length || gl.length) ? `<h5>우호도 퀘스트 <span class="tsub">한 번만 · 알약은 끝낸 뒤 단계</span></h5>${once.length ? `<ul class="tdq">${once.map(q => `<li><span class="tdr">${rankPill(t, q.to)}</span><div class="tdw">${qn(q.n)}${onceChips(q)}</div></li>`).join('')}</ul>` : ''}${gl.length ? `<div class="tnote">우호도 퀘스트마다 ${esc(D.G.n)} ${rng([Math.min(...gl), Math.max(...gl)])}${once.length ? '' : ' · 다른 아이템 보상은 없어요'}</div>` : ''}` : ''}
      ${ach.length ? `<h5>업적 · 칭호</h5><ul class="tdq">${ach.map(a => `<li><span class="tdr">${rankPill(t, a.rk)}</span><div class="tdw"><span class="tpl tachv">업적</span>${qn(a.n)}<span class="tpl tti">칭호</span>${qn(a.ti.join(' / '))}</div></li>`).join('')}</ul>` : ''}</section>`;
  }
  // 맹우 퀘스트(우호부족 외전) 줄: 조건 · 받는 곳 · 순서
  function alliedBody(L) {
    const gc = L.q.filter(q => q.gc), first = gc.length ? gc : [L.q[0]];
    const need = L.need ? `<div class="tneed"><span class="tlb">받는 조건</span>${L.need.map(n => { const T = D.T.find(x => x.id === n.t); return T ? `<span class="tnd"><span class="tpl ttr">${esc(T.s)}</span>${rankPill(T, n.rk || T.top)}${qn(D.Q[n.q] || '')}</span>` : ''; }).join('')}</div>`
      : `<div class="tneed"><span class="tlb">받는 조건</span><span class="tdn">게임 데이터의 선행 퀘스트 칸이 비어 있어서 적지 못했어요.</span></div>`;
    let n = 0;
    const li = q => `<li><div class="tqn"><b>${esc(q.n)}</b></div>${q.at ? `<div class="tqa">${esc(q.at.npc || '')}${q.at.z ? ' · ' + esc(q.at.z) : ''} ${xy(q.at)}</div>` : ''}</li>`;
    const list = (gc.length ? `<li><div class="tqa">아래 셋 가운데 하나만 받을 수 있어요.</div><ul class="tgc">${gc.map(li).join('')}</ul></li>` : '') + L.q.filter(q => !q.gc).map(li).join('');
    return `<div class="tqn"><b>${esc(L.g)}</b>${L.lv ? `<span class="tpl tlv">Lv ${L.lv}</span>` : ''}${L.cj ? `<span class="tpl tcj">${esc(L.cj)}</span>` : ''}</div>
      ${need}${first.map(q => placeLine(q.at, n++ ? '또는' : '받는 곳')).join('')}${gc.length ? '' : mapMini(first[0].at)}
      <ol class="talq">${list}</ol>`;
  }
  const alliedN = L => L.q.length - Math.max(0, L.q.filter(q => q.gc).length - 1);
  const alliedHead = L => `<h4>맹우 퀘스트 <span class="tsub">${esc(L.c)} · 퀘스트 ${alliedN(L)}개</span></h4>`;
  const secAllied = t => { const L = t.al != null ? D.A[t.al] : null; return L ? `<section class="tbx">${alliedHead(L)}${alliedBody(L)}</section>` : ''; };
  function alliedRewards(L) {
    const gl = L.q.filter(q => !q.gc).reduce((a, q) => a + (q.g || 0), 0) + (L.q.find(q => q.gc) || { g: 0 }).g;
    const rows = L.q.filter(hasOnce).map(q => `<li><div class="tdw">${qn(q.n)}${onceChips(q)}</div></li>`).join('');
    return `${rows ? `<ul class="tdq tdq1">${rows}</ul>` : '<div class="tnote">아이템 보상은 게임 데이터에 없어요.</div>'}${gl ? `<div class="tnote">퀘스트 줄을 다 끝내면 ${esc(D.G.n)} ${fmt(gl)}</div>` : ''}`;
  }
  // 맹우 보상: 외전 퀘스트 보상 + 최고 단계가 되는 퀘스트 보상 + 최고 단계 · 외전을 끝내야 살 수 있는 것
  function secTop(t) {
    const L = t.al != null ? D.A[t.al] : null, fq = t.tq ? (t.st || []).find(q => q.id === t.tq) : null;
    const rows = sortRows(t.rw.filter(r => r.rk >= t.top || r.al != null)), tn = rankName(t, t.top);
    if (!L && !rows.length && !(fq && hasOnce(fq))) return '';
    return `<section class="tbx twide"><h4>맹우 보상 <span class="tsub">${esc(tn)}${jo(tn, '이', '가')} 되면</span></h4>
      ${fq ? `<h5>${esc(tn)}${jo(tn, '이', '가')} 되는 퀘스트 <span class="tsub">「${esc(fq.n)}」</span></h5>${hasOnce(fq) ? `<div class="tdw">${onceChips(fq, true)}</div>` : `<div class="tnote">${fq.g ? `${esc(D.G.n)} ${fmt(fq.g)} · ` : ''}아이템 보상은 없어요</div>`}` : ''}
      ${L ? `<h5>맹우 퀘스트 보상 <span class="tsub">${esc(L.g)}</span></h5>${alliedRewards(L)}` : ''}
      <h5>${esc(tn)}${jo(tn, '이', '가')} ${L ? '되거나 맹우 퀘스트를 끝내면' : '되면'} 살 수 있는 것 <span class="tsub">${rows.length}가지</span></h5>
      ${rows.length ? `<div class="trg">${rows.map(r => rewardCard(r, false)).join('')}</div>` : '<div class="tnote">그런 조건이 붙은 교환품은 게임 데이터에 없어요.</div>'}</section>`;
  }
  // 교환품 전부: 상점별 (긴 상점은 접어 둠 · 찾는 글이 있으면 펼침)
  function secShop(t) {
    if (!t.rw.length) return '';
    const qq = norm(S.q), vend = (t.v || []).map(v => placeLine(v, '교환 상인')).join('');
    const shops = t.sh.map((s, si) => {
      const rows = sortRows(t.rw.filter(r => r.s === si)); if (!rows.length) return '';
      const hit = qq ? rows.filter(r => r._q.includes(qq)).length : 0;
      const cu = s.g ? `<span class="tpl tcu">${img(D.G.ic, 'tci', '')}${esc(D.G.n)}</span>` : t.cur ? `<span class="tpl tcu">${img(t.cur.ic, 'tci', '')}${esc(t.cur.n)}</span>` : '';
      return `<details class="tshop"${rows.length <= FOLD || hit ? ' open' : ''}><summary><b>${esc(s.n)}</b>${cu}<span class="tpl tnum">${rows.length}</span>${hit ? `<span class="tpl tqh">찾은 것 ${hit}</span>` : ''}</summary><div class="trg">${rows.map(r => rewardCard(r, false, qq)).join('')}</div></details>`;
    }).join('');
    return `<section class="tbx twide"><h4>교환품 <span class="tsub">모두 ${t.rw.length}가지 · 상점 ${t.sh.length}곳</span></h4>${vend}${t.rw.some(r => !r.rk && r.al == null && !r.gq) ? '<div class="tnote">「조건 없음」은 게임 데이터에 필요한 단계가 적혀 있지 않은 교환품이에요.</div>' : ''}${shops}</section>`;
  }
  // 위 세 칸: 시작하기 | 반복 퀘스트 · 우호도 단계 · 최대 우호도 | 맹우 퀘스트 (외전이 없으면 최대 우호도가 셋째 칸)
  const detail = t => { const al = secAllied(t); return `<div class="tdt">${secStart(t)}<div class="tcol">${secDaily(t)}${secLadder(t)}${al ? secMax(t) : ''}</div>${al || secMax(t)}${secRewards(t)}${secTop(t)}${secShop(t)}</div>`; };
  const uniq = (t, k) => new Set(t.rw.filter(r => r.k === k).map(r => r.i)).size;
  function card(t) {
    const s = stOf(t.id), on = !!S.open[t.id], ty = typeOf(t), f = t.first;
    const hm = uniq(t, 'm'), hp = uniq(t, 'p');
    const qq = norm(S.q), rq = qq ? t.rw.filter(r => r._q.includes(qq)).length : 0;
    return `<article class="tc${s === 2 ? ' tdn' : s === 1 ? ' tip' : ''}${on ? ' top' : ''}" data-tid="${t.id}">
      <div class="trow">${img(t.ic, 'tem', t.s)}
        <button type="button" class="tnm" data-top="${t.id}" aria-expanded="${on}"><b>${esc(t.s)}</b><span class="tfull">${esc(t.n.replace(/^[^:]*:\s*/, ''))}</span></button>
        <span class="ttags">${ty ? `<span class="tpl tty-${ty[1]}">${ty[0]}</span>` : ''}<span class="tpl tmx">최대 ${esc(rankName(t, t.top))}</span>${t.cur ? `<span class="tpl tcu">${img(t.cur.ic, 'tci', '')}${esc(t.cur.n)}</span>` : ''}${hm ? `<span class="tpl tk-m">탈것 ${hm}</span>` : ''}${hp ? `<span class="tpl tk-p">꼬마 친구 ${hp}</span>` : ''}${t.rw.length ? `<span class="tpl tku">교환품 ${t.rw.length}</span>` : ''}${rq ? `<span class="tpl tqh">찾은 교환품 ${rq}</span>` : ''}</span>
        ${statusBtns(t)}</div>
      ${f ? `<button type="button" class="tsum" data-top="${t.id}" aria-expanded="${on}"><span class="tlb">첫 퀘스트</span><b>「${esc(f.n)}」</b>${f.lv ? `<span class="tpl tlv">Lv ${f.lv}</span>` : ''}${f.at && f.at.z ? `<span class="tzn">${esc(f.at.npc)} · ${esc(f.at.z)}</span>${xy(f.at)}` : ''}<span class="tchev" aria-hidden="true">${on ? '▴' : '▾'}</span></button>` : ''}
      ${on ? detail(t) : ''}</article>`;
  }
  // 확장팩마다 맹우 퀘스트 카드 (목록 맨 아래)
  function alliedCard(L, li) {
    const on = !!S.aopen[li], f = L.q[0], rows = sortRows(D.RW.filter(r => r.al === li));
    return `<article class="tc tac${on ? ' top' : ''}" data-lid="${li}">
      <button type="button" class="tsum tasum" data-tal="${li}" aria-expanded="${on}"><span class="tpl tal">맹우 퀘스트</span><b>${esc(L.g)}</b>${L.lv ? `<span class="tpl tlv">Lv ${L.lv}</span>` : ''}${f.at && f.at.z ? `<span class="tlb">받는 곳</span><span class="tzn">${esc(f.at.npc)} · ${esc(f.at.z)}</span>${xy(f.at)}` : ''}<span class="tchev" aria-hidden="true">${on ? '▴' : '▾'}</span></button>
      ${on ? `<div class="tdt"><section class="tbx">${alliedHead(L)}${alliedBody(L)}</section>
        <section class="tbx"><h4>맹우 퀘스트 보상</h4>${alliedRewards(L)}</section>
        ${rows.length ? `<section class="tbx twide"><h4>끝내면 살 수 있는 것 <span class="tsub">${rows.length}가지</span></h4><div class="trg">${rows.map(r => rewardCard(r, true)).join('')}</div></section>` : ''}</div>` : ''}</article>`;
  }

  /* ---------- 목록 ---------- */
  function tribeList() {
    const q = norm(S.q);
    const L = D.T.filter(t => (S.exp < 0 || t.x === S.exp) && (S.st === 'all' || (S.st === 'none' ? stOf(t.id) === 0 : stOf(t.id) === +S.st)) && (!q || t._q.includes(q)));
    const AL = D.A.map((a, i) => [a, i]).filter(([a]) => (S.exp < 0 || a.x === S.exp) && S.st === 'all' && (q ? a._q.includes(q) : true));
    if (!L.length && !AL.length) return '<div class="tem0">조건에 맞는 부족이 없어요</div>';
    return D.X.map((xn, xi) => {
      const G = L.filter(t => t.x === xi), A = AL.filter(([a]) => a.x === xi); if (!G.length && !A.length) return '';
      const none = G.length && !D.A.some(a => a.x === xi) && S.st === 'all' && !q ? `<div class="tnol"><span class="tpl tno">맹우 퀘스트 없음</span>${esc(EXS[xi] || xn)} 부족에는 외전(맹우) 퀘스트가 게임 데이터에 없어요.</div>` : '';
      return `<section class="tgp"><h3>${esc(xn)} <span class="tpl tnum tcn">${G.length}</span></h3>${G.map(card).join('')}${A.map(([a, i]) => alliedCard(a, i)).join('')}${none}</section>`;
    }).join('');
  }
  let RL = [], RN = 0;
  function rewardRows() {
    const q = norm(S.q);
    RL = D.RW.filter(r => (S.exp < 0 || r._t.x === S.exp) && kindOk(r, S.kind) && (S.st === 'all' || (S.st === 'none' ? stOf(r._t.id) === 0 : stOf(r._t.id) === +S.st)) && (!q || r._q.includes(q) || norm(r._t.s).includes(q)));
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
    const kd = S.view === 'rw' ? `<div class="tfl">${KCH.map(([k, t]) => { const n = D.RW.filter(r => kindOk(r, k)).length; return `<button type="button" class="tch${S.kind === k ? ' on' : ''}" data-tkd="${k}" aria-pressed="${S.kind === k}">${t}<span class="tcnt">${n}</span></button>`; }).join('')}</div>` : '';
    return `<div class="tfl">${ex}</div><div class="tfl">${st}<input type="search" class="tq" data-tq placeholder="부족 · 퀘스트 · NPC · 지역 · 교환품 · 보상" value="${esc(S.q)}" aria-label="검색"></div>${kd}`;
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
    const a = t.closest('[data-tal]'); if (a) { const li = +a.dataset.tal; S.aopen[li] = !S.aopen[li]; keep(() => { const c = body.querySelector(`.tc[data-lid="${li}"]`); if (c && D.A[li]) c.outerHTML = alliedCard(D.A[li], li); else drawList(); }); return; }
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
.jtb .thd{display:flex;align-items:center;gap:8px;margin:2px 0 10px;flex-wrap:wrap}.jtb .thd h2{margin:0;font-size:19px;line-height:24px;white-space:nowrap}.jtb .tsp{flex:1}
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
.jtb .tbx{background:var(--tbg2);border-radius:12px;padding:11px 13px;min-width:0}.jtb .tbx.twide{grid-column:1/-1}.jtb .tcol{display:grid;gap:10px;align-content:start;min-width:0}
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
/* ── 교환품 전부 · 퀘스트 보상 · 맹우 퀘스트 ── */
.jtb .tbx h5{display:flex;align-items:center;gap:6px;margin:12px 0 6px;font-size:12.5px;white-space:nowrap;word-break:keep-all}.jtb .tbx h4+h5{margin-top:2px}
.jtb .tp{margin:7px 0 0;font-size:12.5px;line-height:22px;word-break:keep-all}.jtb .tp.tmut,.jtb .tnote{color:var(--tsub)}.jtb .tp .tpl{vertical-align:top}
.jtb .tnote{font-size:12px;margin-top:6px;word-break:keep-all;line-height:19px}
.jtb .tun{font-size:12px;color:var(--tsub);font-weight:700;white-space:nowrap}
.jtb .tmx2{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:5px}.jtb .tmx2 .tlb{min-width:118px}
.jtb .tpl.ttop{background:var(--tm);color:var(--tmc)}
.jtb .tpl.trq{background:var(--tac);color:var(--tpri)}.jtb .tpl.trq.ttop{background:var(--tm);color:var(--tmc)}
.jtb .tpl.tal{background:var(--tpri);color:#fff}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jtb .tpl.tal{color:#16151a}}:root[data-theme=dark] .jtb .tpl.tal{color:#16151a}
.jtb .tpl.tno{background:var(--tbg2);color:var(--tsub);border:1px dashed var(--tline)}
.jtb .tpl.trp{background:var(--tokb);color:var(--tok)}
.jtb .tpl.tachv{background:var(--tipb);color:var(--tipc)}.jtb .tpl.tti{background:var(--tp);color:var(--tpc)}
.jtb .tpl.trep{background:var(--tcard);border:1px solid var(--tline);color:var(--tsub)}
.jtb .tpl.trc{background:var(--tcard);border:1px solid var(--tline);color:inherit;padding-left:5px;gap:4px}
.jtb .tpl.trc b{font-weight:800;font-variant-numeric:tabular-nums}.jtb .tpl.trc small{font-size:10.5px;color:var(--tsub);font-weight:700}
.jtb .tpl.tk-d,.jtb .tpl.tk-h,.jtb .tpl.tk-e,.jtb .tpl.tk-t,.jtb .tpl.tk-mt,.jtb .tpl.tk-em,.jtb .tpl.tk-fa,.jtb .tpl.tk-tt{background:var(--tbg2);color:var(--tsub)}
.jtb .tpl.tk-em,.jtb .tpl.tk-fa{background:var(--tp);color:var(--tpc)}
.jtb .tdq{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.jtb .tdq li{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:start}.jtb .tdq.tdq1 li{grid-template-columns:minmax(0,1fr)}
.jtb .tdr{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.jtb .ttil{font-size:11px;color:var(--tsub)}
.jtb .tdw{display:flex;flex-wrap:wrap;gap:4px 5px;align-items:center;font-size:12.5px;min-width:0}.jtb .tdw .tnote{flex-basis:100%;margin-top:0}
.jtb .tsq{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.jtb .tneed{display:flex;flex-wrap:wrap;gap:5px 8px;align-items:center;margin:7px 0 2px;font-size:12.5px}.jtb .tnd{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.jtb .talq{margin:9px 0 0;padding:0 0 0 18px;display:grid;gap:7px}.jtb .talq li{font-size:13px}.jtb .talq li::marker{color:var(--tsub);font-size:11.5px}
.jtb .tgc{list-style:disc;margin:5px 0 0;padding:0 0 0 16px;display:grid;gap:5px}
.jtb .tqn b{white-space:nowrap}
.jtb .tshop{margin-top:10px}.jtb .tshop summary{cursor:pointer;display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13px;list-style:none}
.jtb .tshop summary b{white-space:nowrap;word-break:keep-all}
.jtb .tshop summary::-webkit-details-marker{display:none}.jtb .tshop summary::before{content:'▸';color:var(--tsub);font-size:11px}.jtb .tshop[open] summary::before{content:'▾'}
.jtb .trg{grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
.jtb .trn{display:flex;align-items:baseline;gap:4px;min-width:0}.jtb .trn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.jtb .trn small{flex:none;white-space:nowrap}
.jtb .trw.tqm{border-color:var(--tipc);box-shadow:0 0 0 2px var(--tipl)}
.jtb .tgate{display:flex;align-items:center;gap:4px;min-width:0;white-space:nowrap}.jtb .tgate .tlb{font-size:11px}
.jtb .tgq{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 0}
.jtb .tac{border-style:dashed}.jtb .tsum.tasum{border-top:0;padding:10px 12px}
.jtb .tnol{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px;color:var(--tsub);padding:6px 4px 2px;word-break:keep-all}
@media(max-width:760px){.jtb .tmx2 .tlb{min-width:0}.jtb .trg{grid-template-columns:minmax(0,1fr)}}
/* 글씨 가운데: 줄 높이 = 상자 높이 · 11.5px 알약은 위 0.5px (80·90·100·125% 잉크 측정으로 맞춤) · 숫자만 든 알약은 아래 1px · 줄 높이는 정수 px 로 (소수면 알약 자리가 어긋남) */
.jtb .tpl.tpl{line-height:22px;padding-top:.5px;padding-bottom:0}.jtb .tpl.tpl.tnum{padding-top:0;padding-bottom:1px}.jtb .tsb.tsb{line-height:28px;padding-top:1.5px;padding-bottom:0}.jtb .tch.tch{line-height:30px}.jtb .tvb.tvb{line-height:30px}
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
