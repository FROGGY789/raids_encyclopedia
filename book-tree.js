/* book-tree.js — 📒 제작수첩 「제작 나무」 (book-craft.js 가 그 보기를 처음 열 때만 받음)
 *   나무: 고른 것이 가운데 · 왼쪽은 들어가는 재료 · 오른쪽은 쓰이는 곳 · 누르면 그것이 가운데로 (폰은 접힌 나무)
 *   전체 보기: 가져올 재료 → 중간 재료 → 결과물로 흐르는 띠 (굵기 = 나뉘는 몫 · 누르면 그 줄기만)
 * 셈은 하지 않음: 재료 고르기와 같은 calc 결과(ctx.data().c 의 L · mid · edges)를 그대로 그림 → 개수가 늘 맞음
 *   사기로 정했거나 구한 중간 재료는 아래 재료 없이 「가져올 재료」 쪽에 섬 · 결과물이 다른 결과물의 재료이면 결과물에서 바로 이어짐
 *   제작 도우미(craft-helper.js)도 같이 씀: ctx.tot = 결과물을 정한 개수만큼 만드는 셈 · 결과물 줄의 j = 그 결과물의 직업
 * window.JamBookTree = { mount(el, ctx, 아이템), update(), unmount(), on() } */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg', EZ = 'cubic-bezier(.22,.8,.26,1)';
  let X = null, el = null, G = null, cur = null, tab = 'raw', view = 'tree', hist = [], last = null, raf = 0, was = null, hov = null, ht = 0, ro = null, w0 = 0, NL = [], LK = [], sig = '';
  const EXP = new Set(), SP = {}; // 「더 보기」로 펼친 것 · 미끄러지는 바탕 자리
  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], esc = s => X.esc(s), num = n => X.num(n);
  const mob = () => el.clientWidth <= 940;
  const fin = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return c >= 0 && c < 11172 ? c % 28 : 0; }, jo = (s, a, b) => s + (fin(s) ? a : b); // 은/는
  const QN = v => Math.abs(v - Math.round(v)) < .02 ? num(Math.round(v)) : '약 ' + Math.round(v * 10) / 10;
  const nm = i => X.it(i)[0], NM = id => nm(G.N.get(id).item), cry = i => !!X.it(i)[7], key = s => s[0] === 'R' ? s : +s;

  /* ---------- 이어짐 ---------- */
  function graph() {
    const D = X.data(), C = D.c; if (!C) return null; const N = new Map(), node = (id, o) => { let n = N.get(id); if (!n) { n = { id, in: [], out: [], ...o }; N.set(id, n); } return n; };
    C.list.forEach(r => node('R' + r[0], { item: r[2], t: 'res', q: r[5], lv: r[3], ct: r.j != null ? r.j : D.job }));
    C.L.forEach(o => { const m = C.mid.get(o.id), l = m && D.lv(o.id); node(o.id, { item: o.id, t: m ? 'mid' : 'raw', q: o.q, o, off: o.off, ...(m ? { make: m.make, ct: l[0], lv: l[1] } : {}) }); });
    C.cry.forEach(o => node(o.id, { item: o.id, t: 'cry', q: o.q }));
    C.edges.forEach(e => { const a = N.get(e.a), b = N.get(e.b); if (!a || !b) return; a.out.push({ to: b.id, q: e.q }); b.in.push({ from: a.id, q: e.q }); });
    // 결과물마다 몇 개씩 가는지 (비율로 나눔 · 결과물에서 멈춤)
    const memo = {}, share = id => { if (memo[id]) return memo[id]; const n = N.get(id), o = {}; memo[id] = o; if (n.t === 'res') { o[id] = 1; return o; } n.out.forEach(e => { const m = N.get(e.to); if (m.t === 'res') { o[e.to] = (o[e.to] || 0) + e.q; return; } const s = share(e.to), t = Object.values(s).reduce((a, b) => a + b, 0); for (const r in s) o[r] = (o[r] || 0) + e.q * s[r] / t; }); return o; };
    const walk = (k, f) => { const go = (id, o) => { N.get(id)[k].forEach(e => { if (!o.has(e[f])) { o.add(e[f]); go(e[f], o); } }); return o; }; return id => go(id, new Set()); };
    const all = [...N.values()], by = t => all.filter(n => n.t === t), q = (a, b) => b.q - a.q;
    return { N, share, up: walk('in', 'from'), dn: walk('out', 'to'), res: by('res'), mid: by('mid').sort(q), raw: by('raw').sort(q), D };
  }
  const subT = n => n.t === 'res' || n.t === 'mid' ? `${X.jobName(n.ct)} Lv ${n.lv}` : n.off ? '구한 재료예요' : n.o ? X.how(n.o) : '';
  // 「철 광석 99개는 …에 쓰여요」
  function sentence(id) {
    const n = G.N.get(id), b = (x, q) => `<b>${esc(x)}</b> ${QN(q)}개`, name = `<b>${esc(jo(NM(id), '은', '는'))}</b>`;
    if (n.t === 'res') { const m = n.in.filter(e => !cry(G.N.get(e.from).item)), t = m.length ? `<b>${esc(jo(NM(id), '을', '를'))}</b> ${X.tot ? num(n.q) + '개' : '한 번'} 만들려면 ${m.map(e => b(NM(e.from), e.q)).join(', ')}가 들어가요.` : `<b>${esc(jo(NM(id), '은', '는'))}</b> 크리스탈만으로 만들어요.`; return t + (n.out.length ? ` 만든 것은 ${n.out.map(e => b(NM(e.to), e.q)).join(', ')}로 다시 들어가요.` : ''); }
    const d = [...n.out].sort((a, c) => c.q - a.q); if (!d.length) return name;
    if (d.length === 1 && G.N.get(d[0].to).t === 'mid') { const m = G.N.get(d[0].to), z = Object.keys(G.share(id)).length; return `${name} ${QN(n.q)}개 모두 <b>${esc(NM(m.id))}</b> ${num(m.make)}개가 되고, 결과물 <b>${z}가지</b>에 들어가요.`; }
    if (d.length === 1) return `${name} ${QN(n.q)}개는 모두 <b>${esc(NM(d[0].to))}</b>에 쓰여요.`;
    const s = d.slice(0, 2).map(e => b(NM(e.to), e.q)).join(', '); if (d.length === 2) return `${name} ${QN(n.q)}개는 ${s}에 나뉘어 쓰여요.`;
    return `${name} ${QN(n.q)}개는 ${s}, 그 밖의 ${d.length - 2}가지에 ${QN(d.slice(2).reduce((a, e) => a + e.q, 0))}개가 쓰여요.`;
  }
  function needOf(id) { const M = new Map(), go = (k, a) => { const x = G.N.get(k); x.in.forEach(e => { if (cry(G.N.get(e.from).item)) return; const q = e.q * (x.t === 'res' ? a : a / x.q); M.set(e.from, (M.get(e.from) || 0) + q); go(e.from, G.N.get(e.from).t === 'res' ? q / G.N.get(e.from).q : q); }); }; go(id, 1); return M; }

  /* ---------- 나무 ---------- */
  // 가운데에서 양쪽으로 가지치기 · 같은 재료가 여러 번 나오면 #번호로 구분 · 가지가 많으면 「외 n가지 더」
  function build(id) {
    const occ = {}, mk = (gid, d, side, amt, link, p) => { occ[gid] = (occ[gid] || 0) + 1; return { key: gid + '#' + occ[gid], gid, d, side, amt, link, p, ch: [], chR: [] }; };
    const n = G.N.get(id), root = mk(id, 0, 0, n.q, 0, null), all = [root], mx = mob() ? 7 : 30;
    const cut = (node, L, k) => { const kk = k + node.gid; if (L.length <= mx + 1 || EXP.has(kk)) return [L, 0, kk]; return [L.slice(0, mx), L.length - mx, kk]; };
    const more = (node, c, side) => { if (!c[1]) return; const m = mk('+' + c[2], node.d + 1, side, 0, 0, node); m.more = c[1]; m.ek = c[2]; (side < 0 ? node.ch : node.chR).push(m); all.push(m); };
    const L = (node, amt) => { const x = G.N.get(node.gid); if (x.t === 'raw' || x.t === 'cry') return; const f = x.t === 'res' ? (node.d ? amt / x.q : 1) : amt / x.q, I = x.in.filter(e => !cry(G.N.get(e.from).item)), c = cut(node, I, 'L'); c[0].forEach(e => { const m = mk(e.from, node.d + 1, -1, e.q * f, e.q * f, node); node.ch.push(m); all.push(m); L(m, m.amt); }); more(node, c, -1); };
    const R = node => { const x = G.N.get(node.gid), O = [...x.out].sort((a, b) => (G.N.get(b.to).t === 'mid') - (G.N.get(a.to).t === 'mid') || b.q - a.q), c = cut(node, O, 'R'); c[0].forEach(e => { const m = mk(e.to, node.d + 1, 1, G.N.get(e.to).q, e.q, node); node.chR.push(m); all.push(m); R(m); }); more(node, c, 1); };
    L(root, n.q); R(root); return { root, all };
  }
  function layout(T) {
    const W = $('.jt-sc').clientWidth, l = T.all.filter(n => n.side < 0), r = T.all.filter(n => n.side > 0), dl = Math.max(0, ...l.map(n => n.d)), dr = Math.max(0, ...r.map(n => n.d)), P = new Map();
    if (mob()) {
      const h = 38, g = 8, ind = 26; let y = 4; const put = (n, x, hh) => { P.set(n.key, { x, y: y + hh / 2 }); y += hh + g; };
      const LL = n => n.ch.forEach(c => { LL(c); put(c, (c.d - 1) * ind, h); }); LL(T.root); if (l.length) y += 8; put(T.root, 0, 56); if (r.length) y += 8;
      const RR = n => n.chR.forEach(c => { put(c, c.d * ind, h); RR(c); }); RR(T.root); return { P, h, H: y + 4, W: Math.max(W, ...T.all.map(n => P.get(n.key).x + n.w + 2)), v: 1 };
    }
    const cnt = (n, k) => { const c = n[k]; return c.length ? c.reduce((a, x) => a + cnt(x, k), 0) : 1; }, ml = Math.max(cnt(T.root, 'ch'), cnt(T.root, 'chR'));
    const av = Math.max(520, innerHeight - 268), rh = Math.min(54, Math.max(27, av / ml)), h = 2 * Math.floor(Math.min(38, rh - (rh < 32 ? 3 : 5)) / 2), H = Math.max(200, ml * rh + 16);
    // 칸 자리: 깊이마다 가장 긴 이름에 맞춤 (겹치지 않게) · 모자라면 옆으로 밀어 봄
    const col = (L, d) => Math.max(0, ...L.filter(n => n.d === d).map(n => n.w)), wl = [...Array(dl)].map((_, i) => col(l, i + 1)), wr = [...Array(dr)].map((_, i) => col(r, i + 1)), cw = T.root.w, sw = [...wl, ...wr].reduce((a, b) => a + b, 0) + cw, k = dl + dr;
    const gap = k ? Math.max(40, Math.min(104, (W - sw - 8) / k)) : 0, tot = sw + gap * k + 4, x0 = Math.max(2, (W - tot) / 2) + wl.reduce((a, b) => a + b + gap, 0), xl = [], xr = []; let x = x0; wl.forEach((w, i) => { x -= gap + w; xl[i] = x; }); x = x0 + cw; wr.forEach((w, i) => { x += gap; xr[i] = x; x += w; });
    const RY = {}; [['ch', -1], ['chR', 1]].forEach(([c, s]) => { let y = (H - cnt(T.root, c) * rh) / 2; const go = n => { const L = n[c]; if (!L.length) { const v = y + rh / 2; y += rh; return v; } const ys = L.map(m => { const v = go(m); P.set(m.key, { x: s < 0 ? xl[m.d - 1] : xr[m.d - 1], y: v }); return v; }); return (ys[0] + ys[ys.length - 1]) / 2; }; RY[s] = go(T.root); });
    let ry = cnt(T.root, 'chR') >= cnt(T.root, 'ch') && T.root.chR.length ? RY[1] : RY[-1]; const o = ry === RY[1] ? -1 : 1, os = T.all.filter(n => n.side === o);
    if (H > av) ry = Math.min(ry, av / 2); // 나무가 화면보다 길면 가운데 칸이 첫 화면에 보이게 올림
    if (os.length) { const ys = os.map(n => P.get(n.key).y), d = Math.max(h / 2 - Math.min(...ys) + 2, Math.min(H - h / 2 - 2 - Math.max(...ys), ry - RY[o])); os.forEach(n => { P.get(n.key).y += d; }); }
    P.set(T.root.key, { x: x0, y: Math.max(34, Math.min(H - 34, ry)) }); return { P, h, H, W: Math.max(W, tot), cl: dl ? xl[dl - 1] : null, cr: dr ? xr[0] : null };
  }
  function paint(k, T, L, from) {
    const e = 1 - (1 - k) ** 3; if (k === 1) L.P.forEach(b => { b.x = Math.round(b.x); b.y = Math.round(b.y); }); // 멈춘 자리는 딱 떨어지게 (글씨가 안 흔들리게)
    T.all.forEach(n => { const b = L.P.get(n.key), a = from.get(n.key) || from.get(n.gid + '#1') || L.o; n.at = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }; n.el.style.transform = `translate(${n.at.x}px,${n.at.y}px) translateY(-50%)`; if (!from.has(n.key)) n.el.style.opacity = k < 1 ? e : ''; });
    T.all.forEach(n => {
      if (!n.p) return; const a = n.p.at, b = n.at; let d;
      if (L.v) d = n.side > 0 ? `M${a.x + 15} ${a.y + (n.p.d ? 14 : 24)}V${b.y - 9}q0 9 9 9H${b.x}` : n.p.d ? `M${b.x} ${b.y}H${a.x + 24}q-9 0 -9 9V${a.y - 15}` : `M${b.x + 15} ${b.y + 16}V${a.y - 22}`;
      else { const x1 = n.side > 0 ? a.x + n.p.w : a.x, x2 = n.side > 0 ? b.x : b.x + n.w, m = (x1 + x2) / 2; d = `M${x1} ${a.y}C${m} ${a.y} ${m} ${b.y} ${x2} ${b.y}`; }
      n.path.setAttribute('d', d);
    });
  }
  function drawTree(inst) {
    const T = build(cur), n = G.N.get(cur), nd = $('.jt-nd'), sv = $('.jt-sv'), from = new Map(), st = $('.jt-st'); if (last && !inst) last.all.forEach(x => from.set(x.key, x.at));
    nd.innerHTML = ''; sv.innerHTML = ''; st.classList.remove('hv');
    T.all.forEach(x => {
      const b = document.createElement('button'); b.type = 'button'; x.el = b;
      if (x.more) { b.className = 'n mo'; b.dataset.more = x.ek; b.innerHTML = `<span>외 ${x.more}가지 더 보기</span>`; }
      else { const g = G.N.get(x.gid); b.className = 'n ' + (x.p ? g.t : 'c') + (g.off ? ' off' : ''); b.dataset.n = x.gid; if (x.p) b.title = nm(g.item); b.innerHTML = x.p ? `${X.img(g.item, 'ni')}<span class="t">${esc(nm(g.item))}</span><span class="q">${g.t === 'res' && x.side > 0 ? QN(x.link) + '개' : '×' + QN(x.side > 0 ? g.q : x.amt)}</span>` : `${X.img(g.item, 'ni')}<span class="cx"><span class="t">${esc(nm(g.item))}</span> <span class="q">×${QN(g.q)}</span><small>${esc(subT(g))}</small></span>`; }
      nd.append(b); if (x.p) { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', x.side < 0 ? 'in' : 'ou'); p.setAttribute('stroke-width', mob() ? 2 : Math.min(9, 1.6 + Math.sqrt(x.link) * .75)); sv.append(p); x.path = p; }
    });
    st.style.setProperty('--h', '38px'); T.all.forEach(x => { x.w = x.el.offsetWidth; }); const L = layout(T); st.style.setProperty('--h', L.h + 'px'); st.style.height = L.H + 'px'; st.style.width = L.W + 'px'; T.all.forEach(x => { x.w = x.el.offsetWidth; });
    L.o = from.size && last ? last.all[0].at : L.P.get(T.root.key);
    $('.jt-cap').innerHTML = L.v ? '' : (L.cl != null ? `<span style="left:${L.cl}px">들어가는 재료</span>` : '') + (L.cr != null ? `<span style="left:${L.cr}px">쓰이는 곳</span>` : '');
    cancelAnimationFrame(raf); last = T; const sc = $('.jt-sc'); if (!L.v && L.W > sc.clientWidth + 2) sc.scrollLeft = L.P.get(T.root.key).x + T.root.w / 2 - sc.clientWidth / 2;
    if (inst || X.RM()) paint(1, T, L, new Map(T.all.map(x => [x.key, L.P.get(x.key)])));
    else { const t0 = performance.now(); paint(0, T, L, from); const f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 560)); paint(k, T, L, from); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }
    $('.jt-say').innerHTML = sentence(cur); const cr = n.in.map(e => [G.N.get(e.from), e.q]).filter(([g]) => g.t === 'cry');
    $('.jt-cr').innerHTML = cr.length ? `<span>함께 드는 크리스탈</span><span class="cl">${cr.map(([g, q]) => `<span>${X.img(g.item, 'cic')}${esc(nm(g.item))} ${num(q)}</span>`).join('')}</span>` : '';
    $('.jt-bk').disabled = !hist.length; const tm = $('[data-tomat]'); tm.hidden = n.t === 'res'; list();
  }
  const TB = [['raw', '가져올 재료'], ['mid', '중간 재료'], ['res', '결과물']];
  function list() {
    const tb = $('.jt-tb'), s = TB.map(([k, n]) => `${n} ${G[k].length}`).join(); if (tb._s !== s) { tb._s = s; tb.innerHTML = X.SLD + TB.map(([k, n]) => `<button type="button" role="tab" class="vs" data-t="${k}">${n} ${G[k].length}</button>`).join(''); }
    tb.querySelectorAll('.vs').forEach(b => { b.classList.toggle('on', b.dataset.t === tab); b.setAttribute('aria-selected', b.dataset.t === tab); }); slide(tb);
    const pl = $('.jt-pl'), w = pl._t !== tab || pl._g !== G; if (w) { pl._t = tab; pl._g = G; pl.innerHTML = G[tab].map(n => `<button type="button" class="pi${n.off ? ' off' : ''}" data-n="${n.id}">${X.img(n.item, 'ni')}<span class="t" title="${esc(nm(n.item))}">${esc(nm(n.item))}</span><em>${n.t === 'res' ? 'Lv ' + n.lv : '×' + num(n.q)}</em></button>`).join('') || '<p class="jt-no">없어요</p>'; }
    pl.querySelectorAll('.pi').forEach(e => { const on = e.dataset.n === String(cur); e.setAttribute('aria-current', on); if (on) { const v = w || X.RM() ? 'auto' : 'smooth'; if (mob()) pl.scrollTo({ left: e.offsetLeft - (pl.clientWidth - e.offsetWidth) / 2, behavior: v }); else if (e.offsetTop < pl.scrollTop || e.offsetTop + 44 > pl.scrollTop + pl.clientHeight) pl.scrollTo({ top: e.offsetTop - pl.clientHeight / 3, behavior: v }); } });
  }
  function slide(g) { // 고른 칸 바탕이 미끄러져 감
    const k = g.querySelector('.sld'), b = g.querySelector('.on'); if (!k || !b || !b.offsetWidth) return; const n = g.dataset.s, to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SP[n], put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
    k.style.transition = 'none'; put(fr && !X.RM() ? fr : to); k.style.opacity = '1'; void k.offsetWidth; k.style.transition = ''; put(to); SP[n] = to;
  }
  function go(id, back) { if (id === cur || !G.N.has(id)) return; if (!back) hist.push(cur); cur = id; tab = G.N.get(id).t === 'cry' ? tab : G.N.get(id).t; drawTree(); }

  /* ---------- 전체 보기: 흐르는 띠 ---------- */
  const HUE = ['#c98a5e', '#7fae7b', '#a98bd6', '#6fa3cf', '#d3a745', '#d47f8f', '#5fb0a6', '#9a9f5c', '#8f92d8', '#c77fbd', '#86a05b', '#d0906b', '#70a8b8', '#b59a6a', '#a87f9e', '#7c9fd4'];
  function flowLayout() {
    const ns = [...G.raw, ...G.mid, ...G.res], by = new Map(ns.map(n => [n.id, n])); ns.forEach(n => { n.L = null; });
    const lv = n => n.L != null ? n.L : (n.L = 0, n.L = n.t === 'raw' ? 0 : 1 + Math.max(0, ...n.in.filter(e => by.has(e.from)).map(e => lv(by.get(e.from))))); ns.forEach(lv);
    const nz = ns.filter(n => n.t !== 'raw' && (n.t === 'mid' || n.out.length)), end = Math.max(1, ...nz.map(n => n.L + 1)); G.res.forEach(n => { if (!n.out.length) n.L = end; }); // 다시 재료로 들어가는 결과물은 그 앞 칸에
    const cols = [...Array(end + 1)].map((_, i) => ns.filter(n => n.L === i)); LK = []; ns.forEach(n => n.out.forEach(e => { if (by.has(e.to)) LK.push({ a: n, b: by.get(e.to), q: e.q }); })); ns.forEach(n => { n.lo = LK.filter(l => l.a === n); n.li = LK.filter(l => l.b === n); });
    const W = $('.jt-st').parentNode.clientWidth, mb = mob(), row = mb ? 29 : 30, qq = n => n.t === 'res' ? 0 : Math.max(0, n.q - 1), H = Math.max(Math.max(...cols.map(c => c.length)) * row, mb ? 600 : Math.min(860, innerHeight - 250));
    const k = Math.min(...cols.map(c => { const sp = H - c.length * row, t = c.reduce((a, n) => a + qq(n), 0); return t ? sp / t : 99; }), mb ? 4 : 5); ns.forEach(n => { n.h = 6 + qq(n) * k + (mb ? 4 : 6); n.box = Math.max(row, n.h + row - (mb ? 10 : 12)); });
    const HH = Math.max(H, ...cols.map(c => c.reduce((a, n) => a + n.box, 0)));
    cols.forEach(c => { let y = 0; c.sort((a, b) => b.q - a.q).forEach(n => { n.y = y + n.box / 2; y += n.box; }); });
    const place = (c, want) => { const o = c.map(n => [n, want(n)]).sort((a, b) => a[1] - b[1]); c.splice(0, c.length, ...o.map(x => x[0])); let y = 0; const Y = o.map(([n, w]) => { const p = Math.max(y, w - n.box / 2); y = p + n.box; return p; }); let lim = HH; for (let i = Y.length - 1; i >= 0; i--) { if (Y[i] + c[i].box > lim) Y[i] = lim - c[i].box; lim = Y[i]; } lim = 0; c.forEach((n, i) => { Y[i] = Math.max(lim, Y[i]); lim = Y[i] + n.box; n.y = Y[i] + n.box / 2; }); };
    const avg = (L, f) => { let s = 0, w = 0; L.forEach(l => { const q = Math.sqrt(l.q); s += f(l).y * q; w += q; }); return w ? s / w : null; };
    for (let i = 0; i < 60; i++) { for (let c = 1; c <= end; c++) place(cols[c], n => avg(n.li, l => l.a) ?? n.y); for (let c = end - 1; c >= 0; c--) place(cols[c], n => { const o = avg(n.lo, l => l.b), p = avg(n.li, l => l.a); return o == null ? n.y : p == null ? o : (o * 2 + p) / 3; }); }
    const x0 = mb ? 30 : 190, x1 = W - (mb ? 36 : 210); ns.forEach(n => { n.x = x0 + (x1 - x0) * n.L / end; });
    G.raw.forEach((n, i) => { n.c = HUE[i % HUE.length]; }); ns.filter(n => n.t !== 'raw').sort((a, b) => a.L - b.L).forEach((n, i) => { const b = [...n.li].sort((a, c) => c.q - a.q)[0]; n.c = b ? b.a.c : HUE[i % HUE.length]; });
    ns.forEach(n => { const so = n.lo.reduce((a, l) => a + l.q, 0); let y = n.y - n.h / 2; [...n.lo].sort((a, b) => a.b.y - b.b.y).forEach(l => { l.ah = n.h * l.q / so; l.ay = y + l.ah / 2; y += l.ah; }); const si = n.li.reduce((a, l) => a + Math.sqrt(l.q), 0); y = n.y - n.h / 2; [...n.li].sort((a, b) => a.a.y - b.a.y).forEach(l => { l.bh = n.h * Math.sqrt(l.q) / si; l.by = y + l.bh / 2; y += l.bh; }); });
    NL = ns; return { W, H: HH, end, x0, x1 };
  }
  function drawFlow(anim) {
    const L = flowLayout(), mb = mob(), st = $('.jt-st'), sv = $('.jt-sv'), bw = mb ? 5 : 7; st.style.height = L.H + 'px'; st.style.width = ''; sv.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`); sv.innerHTML = '';
    [...LK].sort((a, b) => b.ah - a.ah).forEach(l => { const x1 = l.a.x + bw, x2 = l.b.x, m = (x1 + x2) / 2, a = Math.max(1.6, l.ah) / 2, b = Math.max(1.6, l.bh) / 2, p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x1} ${l.ay - a}C${m} ${l.ay - a} ${m} ${l.by - b} ${x2} ${l.by - b}V${l.by + b}C${m} ${l.by + b} ${m} ${l.ay + a} ${x1} ${l.ay + a}Z`); p.setAttribute('fill', l.a.c); p.style.opacity = .38; l.p = p; sv.append(p); });
    $('.jt-nd').innerHTML = NL.map(n => `<i class="fb" data-fb="${n.id}" style="left:${n.x}px;top:${n.y - n.h / 2}px;height:${n.h}px;background:${n.c}"></i>`).join('') + NL.map(n => { const s = n.L === 0 ? `right:${L.W - n.x + (mb ? 4 : 8)}px` : `left:${n.x + bw + (mb ? n.L < L.end ? -15 : 4 : 8)}px`; return `<button type="button" class="f${n.L === 0 ? ' lf' : ''}${n.off ? ' off' : ''}" data-n="${n.id}" aria-label="${esc(nm(n.item))}" style="${s};top:${Math.round(n.y)}px">${X.img(n.item, 'ni')}<span class="t">${esc(nm(n.item))}${n.t === 'res' ? '' : ` <span class="q">${num(n.q)}</span>`}</span></button>`; }).join('');
    const mc = L.end > 1; $('.jt-hdr').innerHTML = mb ? `<span style="left:0">가져올 재료</span>${mc ? '<span style="left:50%;transform:translateX(-50%)">중간 재료</span>' : ''}<span style="right:0">결과물</span>` : `<span style="right:${L.W - L.x0 - 7}px">가져올 재료<small>${G.raw.length}가지</small></span>${mc ? `<span style="left:${L.x0 + (L.x1 - L.x0) / L.end}px">중간 재료<small>${G.mid.length}가지</small></span>` : ''}<span style="left:${L.x1}px">결과물<small>${G.res.length}가지</small></span>`;
    if (anim && !X.RM()) sv.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 800, easing: EZ }); focus();
  }
  function focus() {
    const id = hov ?? cur, st = $('.jt-st'); st.classList.toggle('foc', id != null); $('.jt-all').hidden = cur == null; $$('.got').forEach(e => e.remove()); $$('.f').forEach(e => e.classList.toggle('on', e.dataset.n === String(id)));
    if (id == null) { $$('.lit').forEach(e => e.classList.remove('lit')); LK.forEach(l => { l.p.style.opacity = .38; l.p.setAttribute('fill', l.a.c); }); $('.jt-say').innerHTML = `가져올 재료 <b>${G.raw.length}가지</b>가 ${G.mid.length ? `중간 재료 <b>${G.mid.length}가지</b>를 거쳐 ` : ''}결과물 <b>${G.res.length}가지</b>가 돼요. 궁금한 재료를 눌러 보세요.`; side(null); return; }
    const n = G.N.get(id), up = G.up(id), dn = G.dn(id), S = new Set([id, ...up, ...dn]); LK.forEach(l => { const d = l.a.id === id || dn.has(l.a.id), on = ((l.b.id === id || up.has(l.b.id)) || d) && S.has(l.a.id) && S.has(l.b.id); l.p.style.opacity = on ? .72 : .05; l.p.setAttribute('fill', on && d ? n.c : l.a.c); });
    $$('.f,.fb').forEach(e => e.classList.toggle('lit', S.has(key(e.dataset.n || e.dataset.fb))));
    const E = n.t === 'res' ? [...needOf(id)] : Object.entries(G.share(id)); E.forEach(([k, v]) => { if (String(k) === String(id)) return; const e = $(`.f[data-n="${k}"]`); if (e) e.insertAdjacentHTML('beforeend', `<span class="got">${QN(v)}개</span>`); });
    $('.jt-say').innerHTML = sentence(id) + (mob() ? '' : `<small>검은 숫자는 ${n.t === 'res' ? (X.tot ? '만드는 데 드는 개수' : '한 번 만들 때 드는 개수') : `거기에 드는 ${esc(NM(id))} 개수`}</small>`); side(id, E);
  }
  function side(id, E) { const b = $('.jt-ls'); if (id == null || !mob()) { b.innerHTML = ''; return; } const n = G.N.get(id); b.innerHTML = `<h4>${n.t === 'res' ? '들어가는 재료' : '쓰이는 결과물'} ${E.length}가지</h4>` + E.sort((a, c) => c[1] - a[1]).map(([k, v]) => `<button type="button" data-n="${k}">${X.img(G.N.get(key(String(k))).item, 'ni')}<span class="t">${esc(NM(key(String(k))))}</span><em>${QN(v)}개</em></button>`).join(''); }

  /* ---------- 틀 ---------- */
  function frame(anim) {
    X.title(view === 'tree' ? '무엇으로, 무엇을 만드나요?' : '재료가 흘러가는 길');
    const sw = `<div class="vseg jt-vw" data-s="vw" role="tablist" aria-label="나무 모양">${X.SLD}<button type="button" role="tab" class="vs${view === 'tree' ? ' on' : ''}" data-v="tree" aria-selected="${view === 'tree'}">나무</button><button type="button" role="tab" class="vs${view === 'flow' ? ' on' : ''}" data-v="flow" aria-selected="${view === 'flow'}">전체 보기</button></div>`;
    const why = (X.tot ? '재료 고르기에서 정한 방법대로 셌어요.' : '안 한 레시피를 한 번씩 만들 때 드는 개수이고, 재료 고르기에서 정한 방법대로 셌어요.') + ' 사기로 한 중간 재료는 그 아래 재료가 빠져요.';
    el.innerHTML = view === 'tree' ? `<div class="jt jt-t"><nav class="jt-pk"><div class="vseg jt-tb" data-s="tb" role="tablist"></div><div class="jt-pl"></div></nav><section class="jt-cv"><div class="jt-top"><button type="button" class="jt-bk" aria-label="앞에 보던 것으로"><i></i></button><p class="jt-say" aria-live="polite"></p><button type="button" class="jt-btn" data-tomat>구하는 방법 고르기</button>${sw}</div><div class="cry jt-cr"></div><div class="jt-sc"><div class="jt-cap"></div><div class="jt-st"><svg class="jt-sv" aria-hidden="true"></svg><div class="jt-nd"></div></div></div><p class="foot">칸을 누르면 그것이 가운데로 와요. 결과물 옆 숫자는 ${X.tot ? '거기에 들어가는' : '그 결과물을 한 번 만들 때 드는'} 개수예요. ${why}</p></section></div>`
      : `<div class="jt jt-f"><div class="jt-top"><p class="jt-say" aria-live="polite"></p><button type="button" class="jt-btn jt-all" hidden>고른 것 풀기</button>${sw}</div><div class="jt-hdr"></div><div class="jt-fw"><div class="jt-st"><svg class="jt-sv" aria-hidden="true"></svg><div class="jt-nd"></div></div></div><section class="jt-ls"></section><p class="foot">띠의 굵기는 그 재료가 나뉘는 몫이에요. ${why} 크리스탈은 뺐어요.</p></div>`;
    slide($('.jt-vw')); last = null; hov = null; if (view === 'tree') { if (cur == null) cur = first(); tab = G.N.get(cur).t === 'cry' ? 'raw' : G.N.get(cur).t; drawTree(true); } else drawFlow(anim);
  }
  const first = () => (G.raw[0] || G.mid[0] || G.res[0]).id;
  const sg = () => { const D = X.data(), C = D.c; return C ? D.job + '|' + D.band + '|' + C.L.map(o => `${o.id}:${o.q}:${o.w}:${o.off ? 1 : 0}`).join() + '|' + C.list.length : ''; };
  function empty() { el.innerHTML = `<div class="em">${esc(X.data().empty)}</div>`; }
  function update() { // 재료 고르기 · 체크 · 시세가 바뀐 뒤: 셈이 그대로면 두고, 바뀌었으면 보던 것을 지키며 다시
    if (!el) return; const s = sg(); if (s === sig) { if (G && view === 'tree' && cur != null) { const D = X.data(), n = G.N.get(cur), o = n.o && D.c.by.get(n.id), m = $('.n.c small'); if (o && m) { n.o = o; m.textContent = subT(n); } } return; }
    sig = s; G = graph(); if (!G) { last = null; empty(); return; } hist = hist.filter(i => G.N.has(i)); if (cur != null && !G.N.has(cur)) cur = view === 'tree' ? first() : null; if (was != null && !G.N.has(was)) was = null; const on = $('.jt'); if (!on) { frame(true); return; } if (view === 'tree') drawTree(); else drawFlow();
  }
  function onClick(e) {
    const t = s => e.target.closest(s); let x;
    if (x = t('[data-v]')) { e.stopPropagation(); if (view !== x.dataset.v) { view = x.dataset.v; if (view === 'flow') { was = cur; cur = null; } else cur = cur ?? was; frame(true); } return; }
    if (x = t('[data-t]')) { tab = x.dataset.t; list(); return; }
    if (t('.jt-bk')) { if (hist.length) go(hist.pop(), true); return; }
    if (t('[data-tomat]')) { X.toMat(G.N.get(cur).item); return; }
    if (x = t('[data-more]')) { EXP.add(x.dataset.more); drawTree(); return; }
    if (view === 'tree') { if (x = t('[data-n]')) go(key(x.dataset.n)); return; }
    if (t('.jt-all')) { cur = hov = null; focus(); return; }
    if (x = t('[data-n]')) { const i = key(x.dataset.n); cur = cur === i && !t('.jt-ls') ? null : i; hov = null; focus(); return; }
    if (t('.jt-st')) { cur = hov = null; focus(); }
  }
  function onOver(e) {
    if (e.pointerType !== 'mouse') return;
    if (view === 'tree') { const st = $('.jt-st'), b = e.target.closest('.n'); $$('.lit').forEach(q => q.classList.remove('lit')); const x = b && last && last.all.find(n => n.el === b); if (!x || !x.p) { if (st) st.classList.remove('hv'); return; } st.classList.add('hv'); let p = x; while (p) { p.el.classList.add('lit'); if (p.path) p.path.classList.add('lit'); p = p.p; } const dn = n => [...n.ch, ...n.chR].forEach(c => { c.el.classList.add('lit'); c.path.classList.add('lit'); dn(c); }); dn(x); return; }
    const b = e.target.closest('.f'); clearTimeout(ht); if (b && cur == null) ht = setTimeout(() => { if (el) { hov = key(b.dataset.n); focus(); } }, 90); else if (!b && hov != null) ht = setTimeout(() => { if (el) { hov = null; focus(); } }, 120);
  }
  function onLeave() { if (view === 'tree') { const s = $('.jt-st'); if (s) s.classList.remove('hv'); } else { clearTimeout(ht); if (hov != null) { hov = null; focus(); } } }

  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jbt-css'; const dk = r => `${r} .jt .jt-sv .in{stroke:#3f7a60}${r} .jt .jt-sv .ou{stroke:#5b5096}${r} .jt .n{box-shadow:0 0 0 1px #453f5c}${r} .jt .n.raw{box-shadow:0 0 0 1px #35664f}${r} .jt .n.mid{box-shadow:0 0 0 1px #51488b}${r} .jt .n.c{background:#ece8fb;color:#1f1a35}${r} .jt .n.c small,${r} .jt .n.c .q{color:#5b5478}${r} .jt .got{background:#ece8fb;color:#1f1a35}${r} .jt .f{--hl:#17151f}`;
    css.textContent = `
.jt{--hl:#f7f6fa}.jt .t{white-space:nowrap;word-break:keep-all}.jt .ni{display:block;flex:none;border-radius:6px;width:30px;height:30px}
.jt button.n,.jt button.f,.jt .pi,.jt .jt-bk,.jt .jt-btn,.jt .jt-ls button{all:unset;box-sizing:border-box;cursor:pointer}.jt button:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jt-t{display:grid;grid-template-columns:262px minmax(0,1fr);gap:30px;align-items:start}.jt-pk{position:sticky;top:12px;min-width:0}.jt-tb{display:flex!important}.jt .jt-tb .vs{flex:1 1 auto;padding:0 2px}
.jt-pl{position:relative;margin:10px -6px 0;padding:0 6px 4px;max-height:calc(100vh - 90px);overflow:auto;scrollbar-width:thin}.jt-no{margin:14px 8px;color:var(--sub);font-size:13px}
.jt .pi{display:flex;align-items:center;gap:10px;width:100%;height:44px;padding:0 10px 0 8px;border-radius:11px;font-size:13.5px;font-weight:650;transition:background .2s;min-width:0}.jt .pi .t{overflow:hidden;text-overflow:ellipsis;min-width:0}.jt .pi em{margin-left:auto;font-style:normal;font-weight:600;font-size:12.5px;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}@media(hover:hover){.jt .pi:hover{background:var(--soft)}}.jt .pi[aria-current=true]{background:var(--card);box-shadow:0 1px 3px #221d3d1f}
.jt-cv{min-width:0}.jt-top{display:flex;align-items:center;gap:12px;min-height:44px}.jt-say{margin:0;flex:1;min-width:0;font-size:17px;line-height:27px;color:var(--sub);word-break:keep-all}.jt-say b{color:var(--ink);font-weight:750}.jt-say small{font-size:13px;color:var(--fa);margin-left:14px;white-space:nowrap}
.jt .jt-bk{width:36px;height:36px;border-radius:50%;background:var(--card);box-shadow:0 0 0 1px var(--line);flex:none;display:grid;place-items:center}.jt .jt-bk[disabled]{opacity:.35;cursor:default}.jt-bk i{width:9px;height:9px;border:solid var(--ink);border-width:0 0 2px 2px;transform:rotate(45deg) translate(1px,-1px)}
.jt .jt-btn{display:inline-flex;align-items:center;justify-content:center;height:34px;line-height:34px;padding:1px 14px 0;border-radius:10px;background:var(--card);box-shadow:0 0 0 1px var(--line);font-size:13px;font-weight:650;white-space:nowrap;flex:none}.jt .jt-btn[hidden]{display:none}@media(hover:hover){.jt .jt-btn:hover{background:var(--soft)}}
.jt .jt-cr{margin:4px 0 0 48px;min-height:20px}.jt-cap{position:relative;height:24px;margin-top:8px;font-size:12.5px;line-height:24px;font-weight:650;color:var(--sub)}.jt-cap span{position:absolute;white-space:nowrap}
.jt-sc{overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;margin:0 -2px;padding:0 2px 10px}.jt-t .jt-st{transition:height .45s ${EZ}}.jt-st{position:relative}.jt-sv{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.jt-t .jt-sv path{fill:none;stroke-linecap:round;transition:opacity .2s,stroke .2s}.jt-sv .in{stroke:#a9d5bd}.jt-sv .ou{stroke:#c8bcf0}
.jt button.n{position:absolute;left:0;top:0;display:flex;align-items:center;gap:8px;height:var(--h);padding:0 11px 0 4px;border-radius:9px;background:var(--card);color:var(--ink);box-shadow:0 0 0 1px #e4e0ef,0 1px 2px #221d3d0d;white-space:nowrap;font-size:13px;line-height:20px;font-weight:650;transition:box-shadow .2s,opacity .2s}.jt .n .ni{width:calc(var(--h) - 7px);height:calc(var(--h) - 7px)}.jbc:not(.mb) .jt .n:not(.c)>span{position:relative;top:1px}.jt .q{color:var(--fa);font-weight:600;font-size:12.5px;font-variant-numeric:tabular-nums;white-space:nowrap}
.jt button.n.raw{background:var(--wgb);box-shadow:0 0 0 1px #cfe6d9}.jt button.n.mid{background:var(--wcb);box-shadow:0 0 0 1px #dcd4f7}.jt button.n.mo{padding:0 12px;color:var(--pri2);background:none;box-shadow:0 0 0 1px var(--acl)}@media(hover:hover){.jt button.n:not(.c):hover{box-shadow:0 0 0 1.5px var(--pri),0 4px 14px #6d4fe02e;z-index:3}}
.jt button.n.c{height:62px;padding:0 18px 0 8px;border-radius:15px;background:#221d3d;color:#fff;font-size:15.5px;line-height:22px;box-shadow:0 10px 30px #221d3d47;z-index:4;gap:10px}.jt .n.c .ni{width:46px;height:46px;border-radius:10px}.jt .n.c small{display:block;font-size:12px;line-height:17px;font-weight:500;color:#c9c2e6}.jt .n.c .q{color:#d9d2f6;font-size:14px}
.jt .off .t{text-decoration:line-through;text-decoration-thickness:1.5px;opacity:.6}.jt .hv .n:not(.lit){opacity:.38}.jt .hv path:not(.lit){opacity:.2}.jt .hv path.lit{stroke:var(--pri)}
.jt-hdr{position:relative;height:28px;border-bottom:1.5px solid var(--ink);font-size:13px;line-height:26px;font-weight:700;margin-top:8px}.jt-hdr span{position:absolute;white-space:nowrap}.jt-hdr small{font-weight:600;color:var(--sub);font-size:12.5px;margin-left:5px}.jt-fw{margin-top:14px}.jt-f .jt-sv path{transition:opacity .35s}
.jt button.f{position:absolute;display:flex;align-items:center;gap:7px;white-space:nowrap;font-size:13px;line-height:20px;font-weight:650;height:26px;transform:translateY(-50%);transition:opacity .35s;color:var(--ink)}.jt .f .ni{width:26px;height:26px;border-radius:7px;transition:transform .2s,box-shadow .2s;box-shadow:0 0 0 2px var(--hl)}.jt .f .t{text-shadow:0 0 3px var(--hl),0 0 3px var(--hl),0 0 6px var(--hl),0 0 6px var(--hl)}.jt .f:hover .ni{transform:scale(1.14)}.jt button.f.lf{flex-direction:row-reverse}.jt .f.on .ni{box-shadow:0 0 0 2.5px var(--pri)}.jt .f.on .t{color:var(--pri2)}
.jt .got{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1px 8px 0;border-radius:11px;background:#221d3d;color:#fff;font-size:12px;font-weight:650;font-variant-numeric:tabular-nums}.jt .fb{position:absolute;width:7px;border-radius:4px;transition:opacity .35s}.jt .foc .f:not(.lit),.jt .foc .fb:not(.lit){opacity:.22}.jt-ls:empty{display:none}
.jbc.mb .jt-t{display:block}.jbc.mb .jt-pk{position:static}.jbc.mb .jt-pl{display:flex;overflow-x:auto;max-height:none;margin:10px -14px 0;padding:2px 14px 8px;gap:6px;scrollbar-width:none}.jbc.mb .jt .pi{width:auto;flex:none;height:46px;background:var(--card);box-shadow:0 0 0 1px var(--line);padding:0 12px 0 7px}.jbc.mb .jt .pi em{margin-left:2px}.jbc.mb .jt .pi[aria-current=true]{box-shadow:0 0 0 2px var(--pri)}
.jbc.mb .jt-cv{margin-top:12px}.jbc.mb .jt-top{flex-wrap:wrap;gap:8px 10px;align-items:center}.jbc.mb .jt-say{font-size:15px;line-height:24px;flex:1 1 60%}.jbc.mb .jt-vw{order:-1;width:100%}.jbc.mb .jt-cr{margin-left:0}.jbc.mb .jt-cap{display:none}.jbc.mb .jt-t .jt-st{margin-top:14px}.jbc.mb .jt button.n{font-size:13.5px}.jbc.mb .jt button.n.c{height:56px}.jbc.mb .jt-hdr small{display:none}
.jbc.mb .jt-f{display:flex;flex-direction:column}.jbc.mb .jt-f .jt-top{display:contents}.jbc.mb .jt-f .jt-say{flex:none;position:sticky;top:58px;z-index:6;background:var(--card);border-radius:12px;padding:8px 12px;margin:10px 0 8px;box-shadow:0 2px 12px #221d3d14}.jbc.mb .jt-f .jt-btn{align-self:flex-start;margin-bottom:8px}.jbc.mb .jt .f .t{display:none}.jbc.mb .jt .f .got{position:absolute;right:30px;height:19px;line-height:19px;padding:1px 6px 0;font-size:11px}.jbc.mb .jt .f.lf .got{right:auto;left:30px}.jbc.mb .jt .f .ni{width:25px;height:25px}.jbc.mb .jt .fb{width:5px}
.jbc.mb .jt-ls{margin-top:18px}.jt-ls h4{font-size:14px;line-height:22px;font-weight:700;margin:0 0 4px}.jt .jt-ls button{display:flex;align-items:center;gap:10px;width:100%;height:44px;border-bottom:1px solid var(--line);font-size:14px;font-weight:650}.jt .jt-ls em{margin-left:auto;font-style:normal;color:var(--sub);font-weight:600;font-size:13px;white-space:nowrap}
@media(prefers-color-scheme:dark){${dk(':root:not([data-theme=light])')}}${dk(':root[data-theme=dark]')}
@media(prefers-reduced-motion:reduce){.jt *{transition:none!important}}`; document.head.appendChild(css);
  }
  function mount(host, ctx, at) {
    X = ctx; el = host; addCss(); sig = sg(); G = graph(); w0 = el.clientWidth; delete SP.vw; delete SP.tb;
    el.addEventListener('click', onClick); el.addEventListener('pointerover', onOver); el.addEventListener('pointerleave', onLeave);
    if (at) { view = 'tree'; hist = []; cur = at; }
    if (!G) empty(); else { hist = hist.filter(i => G.N.has(i)); if (cur != null && !G.N.has(cur)) { cur = null; hist = []; } if (was != null && !G.N.has(was)) was = null; frame(true); }
    if ('ResizeObserver' in window) { ro = new ResizeObserver(() => { if (el && G && Math.abs(el.clientWidth - w0) > 1) { w0 = el.clientWidth; frame(); } }); ro.observe(el); }
  }
  function unmount() { if (!el) return; cancelAnimationFrame(raf); clearTimeout(ht); if (ro) ro.disconnect(); ro = null; el.removeEventListener('click', onClick); el.removeEventListener('pointerover', onOver); el.removeEventListener('pointerleave', onLeave); el = null; last = null; G = null; }
  window.JamBookTree = { mount, update, unmount, on: () => !!el, _g: () => G, _go: i => { if (view === 'tree') go(i); else { cur = i; focus(); } }, _need: needOf };
})();
