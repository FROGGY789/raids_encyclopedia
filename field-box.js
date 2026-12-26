/* 🎁 특수필드 · 상자 확률 — 에우레카 · 보즈야 · 초승달 안의 「상자 확률」 탭. field.js 가 처음 열 때만 받아 부름
 *   window.JamFieldBox.mount(el, 'eu' | 'bz' | 'cr', { S, save, esc, BASE, VER })
 *   왼쪽 상자 고르기 · 오른쪽 확률표(귀한 순 · 잘 나오는 순 · 비싼 순 · 종류별) · 줄을 누르면 「몇 개 까면 나오는지」 계산이 그 아래 펼쳐짐
 *   자료: data/field/boxes.json (tools/box-build.py) — 여러 사람이 깐 기록을 모은 집계. 게임이 공개한 확률이 아니라서 화면에 밝힘
 *   확률 = 그 템이 나온 횟수 ÷ 깐 상자 수 · N개 까서 하나 이상 = 1 − (1 − p)^N
 *   저장: S.bxs = { eu, bz, cr: 고른 상자, o: 순서 } (이 브라우저에만) · 권한: 각 탭(field.eureka · bz · cr)을 그대로 따름
 */
(() => {
  'use strict';
  if (window.JamFieldBox) return;
  let C = null, el = null, K = 'eu', D = null, dP = null, err = 0, css = null;
  let kd = -1, more = false, open = 0, N = 0; // 종류(-1 전부) · 끝까지 펼침 · 계산을 연 템 · 깔 개수
  const E = s => C.esc(s), fmt = n => Math.round(n).toLocaleString('ko-KR');
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const st = () => { const S = C.S(); if (!S.bxs || typeof S.bxs !== 'object') S.bxs = {}; return S.bxs; };
  const box = () => D.b[K].find(b => b.k === st()[K]) || D.b[K][0];
  const it = i => D.it[i];

  /* ---------- 숫자 ---------- */
  const pct = p => { const v = p * 100; return (v >= 99.5 && v < 100 ? '99.9' : v >= 10 ? v.toFixed(1) : v >= .01 ? v.toFixed(2) : v.toFixed(3)) + '%'; };
  const one = p => p >= .9 ? '거의 매번' : p >= .6 ? '세 번에 두 번' : `${fmt(1 / p)}개에 1개`;
  const pN = (p, n) => 1 - Math.pow(1 - Math.min(p, .9999), n);
  const need = (p, q) => Math.max(1, Math.ceil(Math.log(1 - q) / Math.log(1 - Math.min(p, .9999))));
  const nice = n => { const k = Math.pow(10, Math.floor(Math.log10(n))); return [1, 2, 3, 4, 5, 6, 8, 10].map(m => m * k).find(m => m >= n); };
  const big = q => q >= .999 ? '99.9%' : q >= .1 ? Math.round(q * 100) + '%' : pct(q);

  /* ---------- 장터 값 (최근 거래 평균 · 장터에서 고른 서버) ---------- */
  const PC = new Map(); let prName = '';
  const scope = () => { let t = {}; try { t = JSON.parse(localStorage.getItem('jamkeon.mkt.set')) || {}; } catch (e) {} const M = window.JamMarket && window.JamMarket.meta && window.JamMarket.meta(); return t.server && t.server !== 'dc' ? String(t.server) : (M && M.dc) || '한국'; };
  const pOf = i => { const c = PC.get(scope() + '|' + i); return c && Date.now() - c.t < 600e3 ? c : null; };
  const avg = L => { const p = (L || []).map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null; const k = p.filter(v => v <= p[p.length >> 1] * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length); };
  let prBusy = '', prBad = '';
  const prT = i => { if (!it(i)[3]) return '장터 거래 불가'; const c = pOf(i); return c ? c.v == null ? '장터 매물 없음' : `<b>${fmt(c.v)}</b>길` : prBad === box().k ? '값을 못 받음' : '<i class="ld"></i>'; };
  async function prices() {
    const b = box(), sc = scope(), want = b.L.map(x => x[0]).filter(i => it(i)[3] && !pOf(i)); if (!want.length || prBusy === b.k + sc) return;
    prBusy = b.k + sc; prBad = ''; const P = []; for (let k = 0; k < want.length; k += 100) P.push(want.slice(k, k + 100));
    try {
      await Promise.all(P.map(async L => {
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
        try {
          const r = await fetch(`https://universalis.app/api/v2/${encodeURIComponent(sc)}/${L.join(',')}?listings=20&entries=20`, { signal: ac.signal });
          const j = r.status === 404 ? {} : r.ok ? await r.json() : Promise.reject(new Error(r.status)), I = L.length === 1 ? { [L[0]]: j } : j.items || {};
          if (j.worldName) prName = j.worldName;
          L.forEach(i => { const x = I[i] || {}, h = avg(x.recentHistory); PC.set(sc + '|' + i, { t: Date.now(), v: h == null ? avg(x.listings) : h }); });
        } finally { clearTimeout(to); }
      }));
    } catch (e) { prBad = b.k; }
    prBusy = ''; if (!el || !el.isConnected || !D || box() !== b) return;
    if (st().o === 'g') list(); else el.querySelectorAll('[data-xp]').forEach(e => { e.innerHTML = prT(e.dataset.xp); });
    foot();
  }

  /* ---------- 그리기 ---------- */
  const CH = { g: ['#f3c94f', '#c98f12', '#8a5a00'], s: ['#dfe5ee', '#9aa6b8', '#5d6778'], b: ['#dfa076', '#a9653a', '#6b3a1b'] };
  const chest = c => { const [a, b, d] = CH[c]; return `<svg class="ic" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#3b3548"/><path d="M9 22c0-7 5-11 11-11h8c6 0 11 4 11 11z" fill="${a}"/><path d="M9 24h30v12a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z" fill="${b}"/><path d="M9 21.5h30v3.4H9zM14 11.9h3.4V38H14zM30.6 11.9h3.4V38h-3.4z" fill="${d}" opacity=".55"/><rect x="20.5" y="19.5" width="7" height="9" rx="1.8" fill="#fff4cf"/><circle cx="24" cy="23.3" r="1.5" fill="${d}"/><path d="M23.3 23.5h1.4l.5 3h-2.4z" fill="${d}"/></svg>`; };
  const pic = b => b.c ? chest(b.c) : `<img class="ic" src="${ICO(b.ic)}" alt="" loading="lazy" decoding="async">`;
  const man = n => n >= 1e4 ? `${(n / 1e4).toFixed(n < 1e5 ? 1 : 0)}만` : fmt(n);
  function side() {
    const G = [...new Set(D.b[K].map(b => b.g))], c = box();
    return G.map(g => `<h4>${E(g)}</h4>${D.b[K].filter(b => b.g === g).map(b => `<button type="button" class="bx${b === c ? ' on' : ''}" data-xb="${b.k}" aria-pressed="${b === c}">${pic(b)}<span><b>${E(b.s)}</b><small>${b.L.length}가지</small></span></button>`).join('')}`).join('');
  }
  const ORD = [['r', '귀한 순'], ['c', '잘 나오는 순'], ['g', '비싼 순']];
  function rows() {
    const b = box(), o = st().o || 'r', L = b.L.filter(x => kd < 0 || it(x[0])[2] === kd);
    if (o === 'c') L.reverse(); if (o === 'g') { const v = x => { const c = it(x[0])[3] && pOf(x[0]); return c && c.v != null ? c.v : it(x[0])[3] ? -1 : -2; }; L.sort((x, y) => v(y) - v(x) || x[1] - y[1]); }
    return L;
  }
  const split = n => { const m = n.match(/^(오케스트리온 악보|헤어카탈로그|스타일카탈로그|연기 교본|염료|카드|마법의 프리즘|미감정 로고스 샤드): (.+)$/); return m ? [m[2], m[1]] : [n, '']; };
  function row(x) {
    const b = box(), [i, n, a, z] = x, p = n / b.T, I = it(i), [nm, tag] = split(I[0]), hot = gold().includes(i);
    const w = Math.max(3, 100 * (1 - Math.log(p) / Math.log(b.L[0][1] / b.T * .8))), q = z > 1 ? (a === z ? ` · ${fmt(a)}개씩` : ` · ${fmt(a)}~${fmt(z)}개`) : '';
    return `<li class="${hot ? 'hot' : ''}${open === i ? ' op' : ''}" data-id="${i}"><button type="button" class="r" data-xi="${i}" aria-expanded="${open === i}"><img class="ic" src="${ICO(I[1])}" alt="" loading="lazy" decoding="async"><span class="n"><b>${E(nm)}</b><small>${E(tag || D.k[I[2]])}${q}</small></span><span class="b" aria-hidden="true"><i style="width:${w.toFixed(1)}%"></i></span><b class="pc">${pct(p)}</b><span class="o1">${one(p)}</span><span class="g" data-xp="${i}">${prT(i)}</span><svg class="cv" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button><div class="cw"><div>${open === i ? calc(x) : ''}</div></div></li>`;
  }
  const gold = () => { const b = box(); return b.L.filter(x => x[1] / b.T < .003 && D.k[it(x[0])[2]] !== '장비').slice(0, 5).map(x => x[0]); }; // 가장 귀한 것 다섯 (장비 빼고)
  const FOLD = 40;
  function listHtml() { const L = rows(), cut = !more && L.length > FOLD + 8; return `<ul class="ls${st().o === 'g' ? ' og' : ''}">${(cut ? L.slice(0, FOLD) : L).map(row).join('')}</ul>${cut ? `<button type="button" class="mo" data-xm>나머지 ${L.length - FOLD}가지 더 보기</button>` : ''}`; }
  function chips() {
    const b = box(), M = new Map(); b.L.forEach(x => { const k = it(x[0])[2], m = M.get(k) || [0, 0]; m[0]++; m[1] += x[1]; M.set(k, m); }); if (M.size < 3) return '';
    return `<div class="ks" role="group" aria-label="종류"><button type="button" class="k${kd < 0 ? ' on' : ''}" data-xk="-1">전체</button>${[...M].sort((x, y) => x[1][1] - y[1][1]).map(([k, m]) => `<button type="button" class="k${kd === k ? ' on' : ''}" data-xk="${k}">${E(D.k[k])}<i>${m[0]}</i></button>`).join('')}</div>`;
  }
  function headTx(b) { const s = b.L.reduce((a, x) => a + x[1], 0) / b.T; return s < 1.03 ? `하나를 까면 아래 ${b.L.length}가지 가운데 한 가지가 나와요` : `하나를 까면 평균 ${Math.abs(s - Math.round(s)) < .05 ? Math.round(s) : s.toFixed(1)}가지가 같이 나와요`; }
  const footTx = b => `<b>${fmt(b.T)}개</b>를 까 본 기록을 모은 숫자예요. 게임이 공개한 확률은 아니고, 글로벌 서버 기록이에요.${b.T < 12000 ? ' 이 상자는 기록이 적어서 조금 다를 수 있어요.' : ''} 장터 값은 최근 거래 평균 · ${E(prName || '모든 서버')} 기준이에요.`;
  function foot() { const f = el.querySelector('.ft'); if (f) f.innerHTML = footTx(box()); }
  function list() { const w = el.querySelector('.lw'); if (w) w.innerHTML = listHtml(); }
  function main() { const b = box(), o = st().o || 'r'; return `<div class="hd">${pic(b)}<div class="ht"><h3>${E(b.n)}</h3><p>${headTx(b)}</p></div><div class="os" role="group" aria-label="순서">${ORD.map(x => `<button type="button" class="${o === x[0] ? 'on' : ''}" data-xo="${x[0]}" aria-pressed="${o === x[0]}">${x[1]}</button>`).join('')}</div></div>${chips()}<p class="xt">줄을 누르면 몇 개를 까야 나오는지 계산해 줘요.</p><div class="lw">${listHtml()}</div><p class="ft">${footTx(b)}</p>`; }
  function draw() {
    if (!el) return;
    if (!D) { el.innerHTML = `<div class="card"><div class="none">${err ? '상자 자료를 못 받았어요 <button type="button" class="bt gh" data-xr>다시 받기</button>' : '상자 자료 받는 중…'}</div></div>`; load(); return; }
    el.innerHTML = `<div class="jbx"><div class="card bs">${side()}</div><div class="card mn">${main()}</div></div>`; sld(); chipIn(); prices();
  }
  function chipIn() { const s = el.querySelector('.bs'), o = s && s.querySelector('.on'); if (o && s.scrollWidth > s.clientWidth + 2) s.scrollLeft = o.offsetLeft < 160 ? 0 : o.offsetLeft - 40; }
  let last = null; // 순서 단추: 눌린 자리로 미끄러짐
  function sld() { const g = el.querySelector('.os'), b = g && g.querySelector('.on'); if (!b) return; const k = document.createElement('i'); k.className = 'sl'; g.prepend(k); const put = p => { k.style.transform = `translateX(${p[0]}px)`; k.style.width = p[1] + 'px'; }, to = [b.offsetLeft, b.offsetWidth]; if (last && !matchMedia('(prefers-reduced-motion:reduce)').matches) { put(last); void k.offsetWidth; k.style.transition = 'transform .26s cubic-bezier(.3,.8,.3,1),width .26s'; } put(to); last = to; }
  function load() {
    if (dP || err) return;
    dP = fetch(`${C.BASE}data/field/boxes.json?v=${C.VER}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => { D = j; }).catch(() => { err = 1; }).then(() => { dP = null; if (el && el.isConnected) draw(); });
  }

  /* ---------- 몇 개 까면 ---------- */
  const CW = 640, CHH = 150;
  const cur = () => { const x = box().L.find(x => x[0] === open); return x && { x, p: x[1] / box().T }; };
  const top = p => Math.max(5, nice(need(p, .95)));
  function calc(x) {
    const p = x[1] / box().T, M = top(p), P = []; for (let k = 0; k <= 60; k++) P.push(`${(k / 60 * CW).toFixed(1)} ${(CHH - pN(p, k / 60 * M) * CHH).toFixed(1)}`);
    const go = q => `<button type="button" data-xn="${need(p, q)}">`;
    return `<div class="cc"><div class="c1"><p class="cq"><b class="cn"></b>를 까면</p><p class="xq"></p><p class="cs">확률로 하나 이상 나와요</p></div><div class="c2"><div class="cg"><svg viewBox="0 0 ${CW} ${CHH}" preserveAspectRatio="none" aria-hidden="true"><path class="ar" d="M0 ${CHH}L${P.join('L')}L${CW} ${CHH}Z"/><path class="ln" d="M${P.join('L')}"/></svg><i class="vl"></i><i class="dt"></i><span style="bottom:50%">50%</span></div><input type="range" class="rg" min="1" max="${M}" step="1" aria-label="깔 상자 수" data-xg><div class="ax"><span>1개</span><span>${fmt(M / 2)}개</span><span>${fmt(M)}개</span></div></div><div class="c3">${go(.5)}<small>반반이 되려면</small><b>${fmt(need(p, .5))}개</b></button>${go(.9)}<small>열에 아홉은</small><b>${fmt(need(p, .9))}개</b></button>${go(.99)}<small>백에 아흔아홉은</small><b>${fmt(need(p, .99))}개</b></button></div></div>`;
  }
  function setN(n, fromRange) {
    const c = cur(), w = el.querySelector('li.op .cc'); if (!c || !w) return; N = Math.max(1, Math.round(n)); const q = pN(c.p, N), r = w.querySelector('.rg'), M = +r.max, f = Math.min(1, N / M);
    w.querySelector('.cn').textContent = `상자 ${fmt(N)}개`; w.querySelector('.xq').textContent = big(q); if (!fromRange) r.value = Math.min(M, N);
    r.style.setProperty('--v', `${((Math.min(N, M) - 1) / (M - 1) * 100).toFixed(2)}%`); r.setAttribute('aria-valuetext', `상자 ${fmt(N)}개 · ${big(q)}`);
    w.querySelector('.vl').style.left = w.querySelector('.dt').style.left = (f * 100).toFixed(2) + '%'; w.querySelector('.dt').style.bottom = w.querySelector('.vl').style.height = (q * 100).toFixed(2) + '%';
    w.querySelectorAll('[data-xn]').forEach(b => b.classList.toggle('on', +b.dataset.xn === N));
  }
  function toggle(i) {
    const li = el.querySelector(`li[data-id="${i}"]`), old = el.querySelector('li.op'); if (!li) return;
    if (old) { old.classList.remove('op'); old.querySelector('.r').setAttribute('aria-expanded', 'false'); const d = old.querySelector('.cw>div'); setTimeout(() => { if (!old.classList.contains('op')) d.textContent = ''; }, 300); }
    if (old === li) { open = 0; return; }
    open = i; const c = cur(); li.querySelector('.cw>div').innerHTML = calc(c.x); void li.offsetHeight; li.classList.add('op'); li.querySelector('.r').setAttribute('aria-expanded', 'true');
    setN(need(c.p, .5));
  }
  function onClick(e) {
    const t = e.target.closest('button'); if (!t || !el.contains(t)) return; const d = t.dataset;
    if (d.xr != null) { err = 0; draw(); } else if (d.xi) toggle(+d.xi); else if (d.xn) setN(+d.xn);
    else if (d.xm != null) { more = true; list(); again(); }
    else if (d.xk != null) { kd = +d.xk; more = false; open = 0; const y = keep(); part(); y(); }
    else if (d.xo) { st().o = d.xo; C.save(); more = false; open = 0; part(); }
    else if (d.xb) { if (d.xb === box().k) return; st()[K] = d.xb; C.save(); kd = -1; more = false; open = 0; const s = el.querySelector('.bs'), sl = s.scrollLeft; draw(); const s2 = el.querySelector('.bs'), to = s2.scrollLeft; s2.scrollLeft = sl; s2.scrollTo({ left: to, behavior: 'smooth' }); }
    else return;
    e.stopPropagation();
  }
  const again = () => { if (open && cur()) setN(N || need(cur().p, .5)); };
  const keep = () => { const k = el.querySelector('.ks'), x = k ? k.scrollLeft : 0; return () => { const q = el.querySelector('.ks'); if (q) q.scrollLeft = x; }; };
  function part() { el.querySelector('.mn').innerHTML = main(); sld(); prices(); }
  const onInput = e => { if (e.target.dataset && e.target.dataset.xg != null) { e.stopPropagation(); setN(+e.target.value, true); } };

  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const CSS = `
.jbx{display:grid;grid-template-columns:232px minmax(0,1fr);gap:14px;align-items:start}.jbx.jbx :is(h3,h4,p,ul){margin:0;padding:0}.jbx.jbx button{all:unset;box-sizing:border-box;cursor:pointer;font-family:${F}}.jbx.jbx .ic{display:block;flex:none;border-radius:9px}
.jbx.jbx .bs{padding:12px;position:sticky;top:14px;max-height:calc(100vh - 28px);overflow-y:auto;overscroll-behavior:auto;scrollbar-width:thin}.jbx.jbx .bs h4{font-size:13px;line-height:20px;font-weight:700;color:var(--sub);padding:12px 8px 5px;white-space:nowrap}.jbx.jbx .bs h4:first-child{padding-top:2px}
.jbx.jbx .bx{display:flex;align-items:center;gap:11px;width:100%;padding:7px 8px;border-radius:13px;transition:background .18s}.jbx.jbx .bx .ic{width:38px;height:38px}.jbx.jbx .bx b{display:block;font-size:14.5px;line-height:21px;white-space:nowrap}.jbx.jbx .bx small{display:block;font-size:12.5px;line-height:18px;color:var(--sub)}.jbx.jbx .bx:hover{background:var(--soft)}.jbx.jbx .bx.on{background:var(--acb)}.jbx.jbx .bx.on b{color:var(--act)}
.jbx.jbx .hd{display:flex;align-items:center;gap:14px;flex-wrap:wrap}.jbx.jbx .hd>.ic{width:52px;height:52px;border-radius:12px}.jbx.jbx .ht{min-width:0}.jbx.jbx .hd h3{font-size:21px;line-height:30px;font-weight:800;white-space:nowrap}.jbx.jbx .hd p{font-size:14px;line-height:22px;color:var(--sub);word-break:keep-all}
.jbx.jbx .os{position:relative;display:flex;margin-left:auto;padding:3px;border-radius:12px;background:var(--soft)}.jbx.jbx .os .sl{position:absolute;left:0;top:3px;height:34px;border-radius:9px;background:var(--in);box-shadow:0 1px 0 var(--ln),0 3px 10px rgba(40,30,80,.1)}.jbx.jbx .os button{position:relative;height:34px;line-height:33px;padding:0 13px;font-size:13.5px;font-weight:700;color:var(--sub);white-space:nowrap}.jbx.jbx .os .on{color:var(--tx)}
.jbx.jbx .ks{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}.jbx.jbx .k{height:30px;line-height:30px;padding:.5px 12px 0;border-radius:15px;background:var(--soft);font-size:13px;font-weight:650;color:var(--sub);white-space:nowrap;flex:none}.jbx.jbx .k i{font-style:normal;margin-left:5px;opacity:.6;font-variant-numeric:tabular-nums}.jbx.jbx .k.on{background:var(--tx);color:var(--bg)}
.jbx.jbx .xt{margin:14px 0 6px!important;font-size:13.5px;line-height:21px;color:var(--sub)}
.jbx.jbx .ls{list-style:none}.jbx.jbx li{border-top:1px solid var(--ln)}.jbx.jbx li:first-child{border-top:0}
.jbx.jbx .r{display:grid;width:100%;grid-template-columns:40px minmax(150px,1.3fr) minmax(60px,1fr) 78px 104px 122px 16px;gap:14px;align-items:center;padding:9px 10px;border-radius:12px;transition:background .18s}.jbx.jbx .r:hover{background:var(--soft)}.jbx.jbx .r .ic{width:40px;height:40px}
.jbx.jbx .n{min-width:0}.jbx.jbx .n b{display:block;font-size:15px;line-height:22px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jbx.jbx .n small{display:block;font-size:13px;line-height:19px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbx.jbx .b{height:8px;border-radius:5px;background:var(--soft);overflow:hidden}.jbx.jbx .r:hover .b{background:var(--ln)}.jbx.jbx .b i{display:block;height:8px;border-radius:5px;background:#a595ec}
.jbx.jbx :is(.pc,.o1,.g){text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.jbx.jbx .pc{font-size:17px;font-weight:800}.jbx.jbx .o1{font-size:13.5px;color:var(--sub)}.jbx.jbx .g{font-size:13px;color:var(--sub)}.jbx.jbx .g b{font-size:14.5px;color:var(--tx);font-weight:700}.jbx.jbx .ld{display:inline-block;width:54px;height:10px;border-radius:5px;background:var(--soft);vertical-align:middle}
.jbx.jbx .cv{width:16px;height:16px;fill:none;stroke:var(--sub);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .26s}.jbx.jbx .op .cv{transform:rotate(180deg)}
.jbx.jbx .hot .r{background:linear-gradient(90deg,#fff3cf,#fffaeb 60%,transparent)}.jbx.jbx .hot .r:hover{background:linear-gradient(90deg,#ffedb8,#fff6dc 60%,#fffaf0)}.jbx.jbx .hot .b{background:#f4e6bd}.jbx.jbx .hot .b i{background:#dc9c17}.jbx.jbx .hot .pc{color:#8f5c00}
.jbx.jbx .cw{display:grid;grid-template-rows:0fr;transition:grid-template-rows .28s cubic-bezier(.3,.8,.3,1)}.jbx.jbx .op .cw{grid-template-rows:1fr}.jbx.jbx .cw>div{overflow:hidden;min-height:0}
.jbx.jbx .cc{display:grid;grid-template-columns:172px minmax(0,1fr) 168px;gap:24px;align-items:center;margin:4px 0 14px;padding:20px 22px;border-radius:16px;background:var(--in);border:1px solid var(--ln)}
.jbx.jbx .c1 p{white-space:nowrap}.jbx.jbx .cq{font-size:14.5px;line-height:22px;color:var(--sub)}.jbx.jbx .cq b{color:var(--tx);font-variant-numeric:tabular-nums}.jbx.jbx .xq{font-size:44px;line-height:54px;font-weight:850;letter-spacing:-.02em;color:var(--act);font-variant-numeric:tabular-nums}.jbx.jbx .cs{font-size:14px;line-height:22px;color:var(--sub)}
.jbx.jbx .cg{position:relative;height:112px;margin:8px 0 0;border-bottom:1px solid var(--ln)}.jbx.jbx .cg svg{display:block;width:100%;height:100%;overflow:visible}.jbx.jbx .ar{fill:var(--ac);opacity:.13}.jbx.jbx .ln{fill:none;stroke:var(--ac);stroke-width:2.5;vector-effect:non-scaling-stroke}.jbx.jbx .cg:before{content:"";position:absolute;left:0;right:0;bottom:50%;border-top:1px dashed var(--ln)}.jbx.jbx .cg span{position:absolute;right:0;font-size:12px;line-height:18px;color:var(--sub)}
.jbx.jbx .vl{position:absolute;bottom:0;width:0;border-left:2px dotted var(--ac);opacity:.55}.jbx.jbx .dt{position:absolute;width:13px;height:13px;margin:0 0 -7px -7px;border-radius:50%;background:var(--in);border:3px solid var(--ac);box-sizing:border-box}
.jbx.jbx .rg{-webkit-appearance:none;appearance:none;display:block;width:100%;height:30px;margin:4px 0 0;background:transparent;cursor:pointer;touch-action:pan-y}.jbx.jbx .rg::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#6d4fe0 var(--v),var(--soft) var(--v))}.jbx.jbx .rg::-moz-range-track{height:8px;border-radius:4px;background:linear-gradient(90deg,#6d4fe0 var(--v),var(--soft) var(--v))}.jbx.jbx .rg::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#fff;border:3px solid #6d4fe0;box-shadow:0 2px 6px rgba(20,14,50,.3);box-sizing:border-box}.jbx.jbx .rg::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid #6d4fe0;box-sizing:border-box}
.jbx.jbx .ax{display:flex;justify-content:space-between;font-size:12.5px;line-height:18px;color:var(--sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.jbx.jbx .c3{display:grid;gap:7px}.jbx.jbx .c3 button{display:flex;align-items:center;justify-content:space-between;gap:8px;height:40px;padding:0 13px;border-radius:12px;background:var(--soft);white-space:nowrap;transition:background .18s}.jbx.jbx .c3 small{font-size:13px;line-height:40px;padding-top:.5px;color:var(--sub)}.jbx.jbx .c3 b{font-size:15px;line-height:40px;font-variant-numeric:tabular-nums}.jbx.jbx .c3 button.on{background:var(--acb)}.jbx.jbx .c3 .on b{color:var(--act)}
.jbx.jbx .mo{display:flex;align-items:center;justify-content:center;width:100%;height:44px;line-height:44px;margin-top:8px;border-radius:13px;background:var(--soft);font-size:14px;font-weight:700}.jbx.jbx .ft{margin-top:16px!important;font-size:13px;line-height:21px;color:var(--sub);word-break:keep-all}.jbx.jbx .ft b{color:var(--tx)}
.jbx.jbx button:focus-visible,.jbx.jbx .rg:focus-visible{outline:2px solid var(--ac);outline-offset:1px}
@media(max-width:1180px){.jbx{grid-template-columns:200px minmax(0,1fr)}.jbx.jbx .r{grid-template-columns:40px minmax(130px,1fr) 78px 104px 122px 16px}.jbx.jbx .b{display:none}.jbx.jbx .cc{grid-template-columns:minmax(0,1fr)}.jbx.jbx .c3{grid-template-columns:repeat(3,minmax(0,1fr))}.jbx.jbx .c1{display:grid;grid-template-columns:auto 1fr;gap:0 18px;align-items:center}.jbx.jbx .xq{grid-row:1/3}.jbx.jbx .cq{grid-column:2;align-self:end}.jbx.jbx .cs{align-self:start}}
@media(max-width:860px){.jbx{grid-template-columns:minmax(0,1fr);gap:10px}.jbx.jbx .bs{position:relative;top:0;max-height:none;display:flex;align-items:center;gap:6px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;padding:9px}.jbx.jbx .bs::-webkit-scrollbar{display:none}.jbx.jbx .bs h4,.jbx.jbx .bs h4:first-child{padding:0 4px 0 8px;flex:none}.jbx.jbx .bx{width:auto;flex:none;padding:6px 12px 6px 6px;gap:9px}.jbx.jbx .bx .ic{width:34px;height:34px}}
@media(max-width:620px){.jbx.jbx .hd{gap:12px}.jbx.jbx .hd>.ic{width:46px;height:46px}.jbx.jbx .ht{flex:1}.jbx.jbx .hd h3{font-size:18px;line-height:26px}.jbx.jbx .hd p{font-size:13.5px;line-height:20px}.jbx.jbx .os{width:100%;margin:0}.jbx.jbx .os button{flex:1;text-align:center;padding-left:0;padding-right:0}
  .jbx.jbx .ks{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-right:-14px;padding-right:14px}.jbx.jbx .ks::-webkit-scrollbar{display:none}
  .jbx.jbx .n b{white-space:normal;word-break:keep-all}.jbx.jbx .r{grid-template-columns:40px minmax(0,1fr) auto;gap:0 11px;padding:9px 6px}.jbx.jbx .r .ic{grid-row:1/3}.jbx.jbx .n{display:contents}.jbx.jbx .n b{grid-column:2;grid-row:1}.jbx.jbx .n small{grid-column:2;grid-row:2;line-height:20px}.jbx.jbx .pc{grid-column:3;grid-row:1;font-size:16px;line-height:22px}.jbx.jbx .o1{grid-column:3;grid-row:2;font-size:13px;line-height:20px}.jbx.jbx .g{display:none}.jbx.jbx .og .o1{display:none}.jbx.jbx .og .g{display:block;grid-column:3;grid-row:2;line-height:20px}.jbx.jbx .r .cv{display:none}
  .jbx.jbx .cc{padding:16px 14px;gap:14px}.jbx.jbx .xq{font-size:38px;line-height:48px}.jbx.jbx .c1{gap:0 14px}.jbx.jbx .c3 button{flex-direction:column;justify-content:center;gap:0;height:56px;padding:0 4px}.jbx.jbx .c3 small{line-height:19px;padding:0;font-size:12.5px}.jbx.jbx .c3 b{line-height:23px;padding:0}}
${['@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) ', ':root[data-theme="dark"] '].map((q, i) => `${q}.jbx.jbx .hot .r{background:linear-gradient(90deg,#3f3318,#2f2920 60%,transparent)}${i ? q : ':root:not([data-theme="light"]) '}.jbx.jbx .hot .r:hover{background:linear-gradient(90deg,#4b3c1a,#373023 60%,#2b2733)}${i ? q : ':root:not([data-theme="light"]) '}.jbx.jbx .hot .b{background:#4d4022}${i ? q : ':root:not([data-theme="light"]) '}.jbx.jbx .hot .pc{color:#f3c768}${i ? '' : '}'}`).join('\n')}
@media(prefers-reduced-motion:reduce){.jbx.jbx *{transition:none!important}}`;

  function mount(x, k, c) {
    C = c; if (k !== K) { kd = -1; more = false; open = 0; last = null; } K = k;
    if (el !== x) { el = x; el.addEventListener('click', onClick); el.addEventListener('input', onInput); }
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    draw(); again();
  }
  window.JamFieldBox = { mount };
})();
