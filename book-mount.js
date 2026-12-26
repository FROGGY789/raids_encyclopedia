/* book-mount.js — 🐎 🐣 수집 도감 「탈것」 · 「꼬마 친구」 화면 (수첩 → 수집 도감 · book-coll.js 가 그 탭을 처음 열 때 받아 부름)
 *   어느 쪽인지는 X.kd ('mount' | 'minion') — 자료 · 그림 폴더 · 글이 그것만 따라 바뀜 (아래 글은 탈것 기준)
 *   위: 다음에 모을 탈것 한 마리씩 추천 (옆으로 넘기기) + 자세히 · 가운데: 묶음 → 누르면 모으는 길이 그 자리에서 펼쳐짐 · 아래: 전체 목록 (누르면 자세히 창)
 *
 * 데이터: data/coll/mount.json · mount-lore.json · where.json (book-coll.js 가 받아 X 로 넘김) · data/coll/mount-more.json (여기서 받음 · 없어도 화면은 됨)
 *   mount-more.json: S = 묶음 [{ k, c 갈래, n 이름, x 확장팩, m [탈것 번호…], r 다 모으면 받는 탈것 | 0, q 받는 퀘스트 }] · M = { 번호: { a 지금 얻을 수 있는지 y|e|p|n, t 장터 거래 1, f [먼저 모을 것] } } · N = 큰 그림이 없는 번호 (빈 칸으로 둠)
 *     그 밖의 칸(M.s · h · o · w · S.o · C)의 뜻은 tools/mount-more.js 머리말
 * 그림: assets/mount/<번호>.webp · 조그만 줄은 s/<번호>.webp (없으면 게임 속 작은 아이콘) — 보일 때만 받음
 * 저장: 가진 것 · 내 목표는 book-coll.js 가 맡음 (X.set · X.setGoal)
 * CSS 이름: .jmq 안의 .mq-* 만 씀 (알약 .cpl · 지도 .cmap 은 수집 도감 것을 같이 씀)
 *
 * ── 붙이는 법 ── window.JamBookMount.mount(el, X) · unmount() · refresh() 가진 것이 밖에서 바뀜 · openId(번호) 그 탈것 자세히
 */
(function () {
  'use strict';
  const $ = (s, r) => (r || root).querySelector(s), $$ = (s, r) => [...(r || root).querySelectorAll(s)];
  const PH = () => matchMedia('(max-width:760px)').matches, CHUNK = 48;
  const svg = (d, w) => `<svg width="${w || 18}" height="${w || 18}" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const I = { ck: svg('M4 9.500 7.500 13 14 5.500', 15), l: svg('M11 4 6 9l5 5'), r: svg('m7 4 5 5-5 5'), x: svg('m5 5 8 8M13 5l-8 8', 17), pin: svg('M9 16s5-4.600 5-8.500a5 5 0 0 0-10 0C4 11.400 9 16 9 16z', 13), flag: svg('M5 3h8v12l-4-3-4 3z', 15), fd: svg('M8 13A5 5 0 1 0 8 3a5 5 0 0 0 0 10zM12 12l3.500 3.500', 17) };
  const STT = { y: '지금 얻을 수 있어요', e: '행사 때만', p: '유료 · 특전', n: '이제 얻을 수 없어요' };
  const MODES = [['near', '거의 다 모았어요'], ['solo', '혼자 차근차근'], ['team', '함께 도전'], ['gil', '길로 바로 사기'], ['goal', '내 목표']];

  // 묶음 갈래(자료의 c) → 화면의 큰 갈래. 처음 보는 갈래는 「퀘스트 · 업적」 쪽에
  const GRP = [['극 토벌전', ['극 토벌전', '토벌전']], ['레이드 · 던전', ['레이드', '던전', '딥 던전', '변형 던전']], ['우호부족', ['우호부족']], ['필드 · 사냥', ['특수 필드', '마물 사냥', '돌발 임무', '보물']], ['생활', ['탐사', '제작', '우주 개척', '무인도', '창천 거리', '골드 소서']], ['퀘스트 · 업적', ['퀘스트', '업적', '공상 수첩', '그 밖']], ['PvP', ['PvP']], ['행사 · 유료', ['행사', '유료', 'PC방']]];
  const grp = s => kd === 'minion' && s.c === '토벌전' ? GRP[1][0] : (GRP.find(g => g[1].includes(s.c)) || GRP[5])[0];
  // 종류마다 다른 것: 이름과 조사 · 「혼자 차근차근」에 넣을 얻는 법
  const KC = { mount: { n: '탈것', y: '이에요', e: '을', u: '은', i: '이', solo: ['q'] }, minion: { n: '꼬마 친구', y: '예요', e: '를', u: '는', i: '가', solo: ['q', 'ga', 'fa', 'is', 'co', 'sk'] } };
  const freshV = () => ({ md: '', at: 0, src: '', own: '', q: '', kind: null, set: '', pm: 0 });
  let X = null, root = null, esc = String, j = null, BY = {}, MORE = null, SOF = {}, NOPIC = new Set(), kd = 'mount', N = KC.mount;
  const moreP = {}, moreC = {}, VS = {}; // 종류마다 따로 두는 덧자료 · 보던 자리
  let V = freshV(), PL = {};
  let deck = [], cur = [], shown = 0, io = null, ro = null, dlg = null, sheetId = 0, back = null, nav = null, T = 0, swipe = null;

  const has = i => !!X.own()[i], lack = i => !has(i), goal = i => !!X.goal()[i], MM = i => (MORE && MORE.M[i]) || {};
  const cnt = s => s.m.filter(has).length, nameOf = s => s.r && BY[s.r] ? BY[s.r][1] : s.n;
  const pic = (i, c, eager) => { const e = BY[i]; return NOPIC.has(+i) || !e ? '<span class="mq-im mq-ni"></span>' : `<img class="mq-im${c ? ' ' + c : ''}" data-ic="${e[2]}" src="./assets/${kd}/${c === 's' ? 's/' : ''}${i}.webp" alt="" width="384" height="384" ${eager ? '' : 'loading="lazy" '}decoding="async" draggable="false">`; };
  const ck = i => `<button type="button" class="mq-ck" data-ck="${i}" aria-pressed="${has(i)}" aria-label="${esc(BY[i][1])} 가진 것 표시">${I.ck}</button>`;

  /* ---------- 자료 ---------- */
  function loadMore() {
    const k = kd, by = BY, use = () => { if (kd === k && moreC[k]) ({ MORE, SOF, NOPIC } = moreC[k]); };
    return (moreP[k] || (moreP[k] = fetch(X.base() + k + '-more.json?v=' + X.VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(m => {
      const S = (Array.isArray(m.S) ? m.S : []).map(s => Object.assign({}, s, { m: (s.m || []).filter(i => by[i]), r: by[s.r] ? s.r : 0, o: (s.o || []).filter(i => by[i]) })).filter(s => s.m.length), F = {};
      S.forEach(s => s.m.concat(s.r || []).forEach(i => (F[i] = F[i] || []).push(s))); moreC[k] = { MORE: { S, M: m.M || {}, C: m.C || {} }, SOF: F, NOPIC: new Set((m.N || []).map(Number)) };
    }).catch(() => { moreP[k] = null; }))).then(use);
  }
  const okW = (i, q) => { const s = MM(i).s; return !s || s[q] === 'y'; }; // 그 얻는 법이 지금 되는지
  const W1 = (e, r) => e[5].some((h, q) => r.includes(h[0]) && okW(e[0], q));
  // 행사 기간 (한국 날짜): 지금 열려 있으면 [1, '12월 31일까지'] · 곧 열리면 [0, '1월 5일부터'] · 지났으면 [0, '지난 행사 …']
  const day = (d, y) => { const [a, b, c] = d.split('-').map(Number); return `${y ? a + '년 ' : ''}${b}월 ${c}일`; };
  function when(i) {
    const W = MM(i).w; if (!W || !W.length) return null; const t = new Date(Date.now() + 324e5).toISOString().slice(0, 10), n = W.find(w => w[0] <= t && t <= w[1]), f = W.find(w => w[0] > t), y = t.slice(0, 4), l = W[W.length - 1];
    return n ? [1, day(n[1], n[1].slice(0, 4) !== y) + '까지'] : f ? [0, day(f[0], f[0].slice(0, 4) !== y) + '부터'] : [0, `지난 행사 ${day(l[0], 1)} ~ ${day(l[1], l[1].slice(0, 4) !== l[0].slice(0, 4))}`];
  }
  const end = i => { const w = MM(i).w; return w ? w[w.length - 1][1] : ''; };
  const live = i => { const w = when(i); return MM(i).a === 'e' && !!w && !!w[0]; };
  // 지금 노려 볼 만한가: 확인된 것은 그대로 · 안 된 것은 얻는 법에 유료 · 행사만 있으면 뺌
  // 금빛 초코보 깃털(12994)은 때마다 몇 개씩만 나눠 줘서 그것만으로 바꾸는 탈것은 권하지 않음
  const can = i => { const a = MM(i).a, e = BY[i]; if (e[5].length && e[5].every(h => h[0] === 's' && h[1] === 12994)) return false; return MORE ? a === 'y' || live(i) : !e[7] && e[5].some(h => !['sh', 'sp', 'pe', 'pc', 'py', 'pv'].includes(h[0])); };
  const ready = i => (MM(i).f || []).every(has);
  const gil = e => { const h = e[5].find((x, q) => x[0] === 'g' && okW(e[0], q)); return h ? h[1] : 0; };
  const open = i => lack(i) && can(i);
  function nearSets() { return MORE ? MORE.S.filter(s => s.r ? lack(s.r) : s.m.some(lack)).map(s => [s, cnt(s), s.m.filter(lack)]).filter(x => x[1] * 2 >= x[0].m.length && grp(x[0]) !== GRP[7][0] && (x[2].length ? x[2].some(can) : can(x[0].r))).sort((a, b) => a[2].length - b[2].length || !!b[0].r - !!a[0].r || b[1] - a[1]) : []; }
  function listOf(md) {
    const E = j.E, id = e => e[0], u = a => [...new Set(a)];
    if (md === 'near') return u(nearSets().flatMap(([s, , l]) => l.length ? l.filter(can) : [s.r]));
    if (md === 'goal') return Object.keys(X.goal()).map(Number).filter(i => BY[i] && lack(i));
    if (md === 'gil') return E.filter(e => gil(e) && !e[8] && open(e[0])).sort((a, b) => gil(a) - gil(b)).map(id);
    const f = md === 'team' ? e => W1(e, ['it', 'ir', 'id', 'dd']) : e => (e[8] || W1(e, N.solo) || live(e[0])) && ready(e[0]), L = E.filter(e => f(e) && open(e[0])).map(id);
    return md === 'solo' ? L.filter(live).sort((a, b) => end(a) < end(b) ? -1 : 1).concat(L.filter(i => !live(i))) : L; // 지금 열린 행사 것 먼저
  }
  const modes = () => MODES.filter(([k]) => k === 'goal' || k === V.md || listOf(k).length);
  function why(i) {
    const e = BY[i]; if (has(i)) return '가지고 있어요';
    const f = MM(i).f || [], fl = f.filter(lack).length; if (f.length) return fl ? `${fl}마리를 더 모으면 받아요` : '다 모았어요. 이제 받으러 가세요';
    const w = live(i) && when(i); if (w) return w[1] + ' 얻을 수 있어요';
    const s = (SOF[i] || []).filter(s => s.r && s.r !== i).sort((a, b) => cnt(b) - cnt(a))[0] || (V.md === 'near' && (SOF[i] || []).filter(s => !s.r && cnt(s) && grp(s) !== GRP[7][0]).sort((a, b) => cnt(b) / b.m.length - cnt(a) / a.m.length)[0]);
    if (s && lack(s.r || i)) { const l = s.m.filter(lack).length, n = s.r ? `「${BY[s.r][1]}」까지` : `「${s.n}」 완성까지`; return l === 1 ? `${n} 이 한 마리만 남았어요` : `${n} ${l}마리 남았어요`; }
    if (e[8]) return X.trTxt(e[8]) + ' 살 수 있어요'; if (gil(e)) return X.num(gil(e)) + '길이면 바로 살 수 있어요'; if (W1(e, ['q'])) return '퀘스트를 마치면 받아요';
    return e[3];
  }

  /* ---------- 자세히 (추천 옆 · 길 아래 · 창이 같이 씀) ---------- */
  function info(i, ar) {
    const e = BY[i], m = MM(i), WH = X.where(), w = (WH && WH.m[i]) || {}, L = X.lore(), lo = L && L[i], pl = [], sel = PL[i] || 0;
    const at = (p, more) => { const a = WH.P[p], n = pl.push({ a, more }) - 1; return `<button type="button" class="mq-at" data-at="${n}" data-of="${i}" aria-pressed="${n === sel}" title="${esc(a[0])}">${I.pin}<span>${esc(WH.Z[a[1]][0])}${more ? ` 외 ${more}곳` : ''}${a[4] ? ' · 행사 때만' : ''}</span></button>`; };
    const nt = t => t ? `<p class="mq-nt">${esc(t).replace(/\n/g, '<br>')}</p>` : '', wn = when(i), CC = (MORE && MORE.C) || {};
    const li = (c, t, b) => `<li><span class="cpl ${c}">${t}</span><div class="mq-wb">${b}</div></li>`;
    const rows = e[5].map((h, q) => {
      const x = w[q], K = X.KD[h[0]], N = K ? X.names(j, h) : [], a = m.s && m.s[q]; let c, t, b = '';
      const sm = nt([a && a !== 'y' && STT[a], m.h && m.h[q] && m.h[q].split(' · ').filter(z => !e[8] || !z.includes('우호도 「')).join(' · ')].filter(Boolean).join(' · ')) + (K || h[0] === 'g' || h[0] === 'r' ? '' : h.filter((_, z) => z % 2).map(z => nt(CC[z])).join(''));
      if (h[0] === 'g') { c = 'cgl'; t = '길 상점'; b = `<b>${X.num(h[1])}길</b>`; } else if (h[0] === 'r') { c = 'crc'; t = '제작'; b = `<b>${esc(j.J[h[1]] || '')}${h[2] ? ' ' + h[2] + '레벨' : ''}</b>`; }
      else if (K) { c = 'k' + K[1]; t = K[0]; } else { c = 'csp'; t = '교환'; for (let z = 1; z < h.length; z += 2) { const u = j.C[h[z]] || ['', 0]; b += `<span class="mq-cu">${u[1] ? `<img src="${X.ICO(u[1])}" alt="" width="24" height="24" loading="lazy" decoding="async">` : ''}<b>${esc(u[0])} <em>×${X.num(h[z + 1])}</em></b></span>`; } }
      if (x && Array.isArray(x) && Array.isArray(x[0])) { const A = x[0]; return li(c, t, N.map((n, z) => `<div class="mq-wl"><b>${esc(n)}</b>${A[z] >= 0 ? at(A[z], 0) : ''}</div>`).join('') + sm || A.map(p => p >= 0 ? at(p, 0) : '').join('')); }
      if (K) b = N.map(n => `<b>${esc(n)}</b>`).join('');
      return li(c, t, `<div class="mq-wl"><span class="mq-wn">${b}</span>${Array.isArray(x) ? at(x[0], x[1]) : ''}</div>${typeof x === 'string' ? nt(x) : ''}${sm}`);
    }).join('');
    const p = pl[sel] || pl[0], f = (m.f || []).filter(x => BY[x]), se = (SOF[i] || []);
    const pills = `${wn && wn[0] && m.a !== 'n' ? `<span class="cpl mq-vy">${wn[1]}</span>` : m.a && STT[m.a] ? `<span class="cpl mq-v${m.a}">${STT[m.a]}</span>` : ''}${kd === 'mount' ? `<span class="cpl">${(e[6] || 0) + 1}인승</span>` : ''}${m.t ? '<span class="cpl csp">장터 거래</span>' : ''}${e[7] ? `<span class="cpl cev" title="${esc(X.evTitle(e[7]))}">이벤트</span>` : ''}`;
    const ev = e[7] ? `<p class="mq-ev"><b>${esc(X.evTitle(e[7]))}</b> ${esc(e[7][1].split('').map(z => X.EVW[z]).filter(Boolean).join(' · '))}</p>` : '';
    return `<div class="mq-ps">${pills}</div>
      <div class="mq-i1">${e[8] ? `<ul class="mq-w">${li('cfr0', '우호부족', `<b>${esc(X.trTxt(e[8]))}</b>`)}${rows}</ul>` : rows ? `<ul class="mq-w">${rows}</ul>` : ''}${nt(m.o)}${wn && !wn[0] ? nt(wn[1]) : ''}${ev}${rows || e[7] || e[8] ? '' : '<p class="mq-nt">얻는 법을 아직 확인하지 못했어요.</p>'}
      ${f.length ? `<div class="mq-f"><p>먼저 모을 ${N.n} <em>${f.filter(has).length} / ${f.length}</em></p><div>${f.map(z => `<button type="button" data-open="${z}" class="${has(z) ? 'y' : ''}" data-m="${z}" title="${esc(BY[z][1])}" aria-label="${esc(BY[z][1])}">${pic(z, 's')}</button>`).join('')}</div></div>` : ''}</div>
      ${p ? `<div class="mq-mp">${X.mapHtml(p.a, ar)}<span class="mq-xy">X ${p.a[2]} · Y ${p.a[3]}</span></div>` : ''}
      <div class="mq-i2">${e[4] ? `<div class="mq-it"><img src="${X.ICO(e[4][2])}" alt="" width="30" height="30" loading="lazy" decoding="async"><span><small>얻으면 쓰는 아이템</small><b>${esc(e[4][1])}</b></span></div>` : ''}
      ${lo ? `${lo[0] ? `<p class="mq-lo">${esc(lo[0])}</p>` : ''}${lo[1] ? `<p class="mq-tt">“${esc(lo[1])}”</p>` : ''}` : e[3] ? `<p class="mq-lo">${esc(e[3])}</p>` : ''}
      ${se.length ? `<div class="mq-se">${se.map(s => `<button type="button" data-set="${esc(s.k)}">${esc(nameOf(s))} 묶음 <em>${cnt(s)} / ${s.m.length}</em></button>`).join('')}</div>` : ''}</div>`;
  }
  const dHtml = (i, ar, c) => `<div class="mq-d${c ? ' ' + c : ''}" data-d="${i}" data-ar="${ar}">${info(i, ar)}</div>`;
  const paintD = i => $$('.mq-d').forEach(d => { if (i && +d.dataset.d !== i) return; const a = document.activeElement, n = a && d.contains(a) && a.dataset.at, y = d.scrollTop; d.innerHTML = info(+d.dataset.d, +d.dataset.ar); d.scrollTop = y; if (n != null) { const b = $(`[data-at="${n}"]`, d); if (b) b.focus({ preventScroll: true }); } });
  const acts = i => `<div class="mq-bs"><button type="button" class="mq-bt" data-goal="${i}"></button><button type="button" class="mq-bt mq-gh" data-own="${i}"></button></div>`;

  /* ---------- 고르기 (미끄러지는 바탕) ---------- */
  const SL = {};
  const seg = (k, L, v, lb) => `<div class="mq-sw"><div class="mq-sg" role="group" aria-label="${lb}" data-sg="${k}"><i aria-hidden="true"></i>${L.map(([a, t, n]) => `<button type="button" data-${k}="${esc(a)}" aria-pressed="${a === v}">${esc(t)}${n != null ? ` <em>${n}</em>` : ''}</button>`).join('')}</div></div>`;
  function slide(anim) {
    $$('.mq-sg').forEach(g => {
      const b = $('[aria-pressed=true]', g), i = g.firstElementChild, k = g.dataset.sg; if (!b || !b.offsetWidth) { i.style.opacity = 0; return; }
      const to = [b.offsetLeft, b.offsetWidth], fr = SL[k], put = p => { i.style.transform = `translateX(${p[0]}px)`; i.style.width = p[1] + 'px'; }; i.style.opacity = 1;
      if (fr && fr.join() === to.join() && i.style.width) return;
      i.style.transition = 'none'; put(anim && fr && !X.RM() ? fr : to); void i.offsetWidth; i.style.transition = ''; put(to); SL[k] = to;
      const w = g.parentElement; if (w.scrollWidth > w.clientWidth) w.scrollTo({ left: b.offsetLeft - (w.clientWidth - b.offsetWidth) / 2, behavior: anim && !X.RM() ? 'smooth' : 'auto' });
    });
  }

  /* ---------- 추천 ---------- */
  function heroHead() { const M = modes(); $('.mq-q').hidden = j.E.every(e => has(e[0])); $('.mq-q').innerHTML = `<h3>${V.md === 'goal' ? `내 목표로 담은 ${N.n}${N.y}` : `다음은 이 ${N.n} 어떠세요?`}</h3>${seg('md', M.map(([k, t]) => [k, t, k === 'goal' ? listOf('goal').length : null]), V.md, '추천 고르기')}`; }
  function setMode(md) { V.md = md; V.at = 0; deck = listOf(md); heroHead(); hero(); slide(true); }
  function empty() {
    const all = j.E.every(e => has(e[0])), next = modes().find(([k]) => k !== V.md && k !== 'goal' && listOf(k).length), none = V.md !== 'goal';
    const t = all ? `${N.n}${N.e} 모두 모으셨어요` : none ? `여기 있는 ${N.n}${N.u} 다 모으셨어요` : '아직 담은 목표가 없어요', s = all ? `${j.E.length}마리가 모두 함께해요` : none ? '' : `마음에 드는 ${N.n}에서 「목표로 담기」를 눌러 주세요`;
    const R = (MORE ? MORE.S.filter(x => x.r && has(x.r)).map(x => x.r) : []).slice(-5);
    return `<div class="mq-em">${none && R.length ? `<div class="mq-row">${R.map(i => pic(i)).join('')}</div>` : ''}<h4>${t}</h4>${s ? `<p>${s}</p>` : ''}${next ? `<button type="button" class="mq-bt mq-gh" data-md="${next[0]}">「${next[1]}」 보기</button>` : ''}</div>`;
  }
  function hero(anim) {
    const st = $('.mq-st'), n = deck.length; st.classList.toggle('mq-no', !n);
    if (!n) { st.innerHTML = empty(); marks(); return; }
    V.at = (V.at % n + n) % n; const id = deck[V.at];
    if (!anim || !$('.mq-cs')) st.innerHTML = `<div class="mq-dk" tabindex="0" role="group" aria-label="추천 ${N.n} · 좌우 화살표로 넘기기"><i class="mq-fl"></i><div class="mq-cs"></div><div class="mq-tx"></div>${n > 1 ? `<button type="button" class="mq-ar l" data-go="-1" aria-label="앞 ${N.n}">${I.l}</button><button type="button" class="mq-ar r" data-go="1" aria-label="다음 ${N.n}">${I.r}</button>` : ''}</div><div class="mq-if"></div>`;
    const box = $('.mq-cs'), at = {}; (n > 2 ? [-2, -1, 0, 1, 2] : n > 1 ? [0, 1] : [0]).forEach(d => { const i = deck[((V.at + d) % n + n) % n]; if (!(i in at) || Math.abs(d) < Math.abs(at[i])) at[i] = d; });
    $$('.mq-cd', box).forEach(c => { if (!(c.dataset.c in at)) c.remove(); });
    Object.entries(at).forEach(([i, d]) => { let c = $(`[data-c="${i}"]`, box); if (!c) { c = document.createElement('div'); c.dataset.c = i; c.innerHTML = pic(i, '', 1); box.append(c); if (anim) { c.className = 'mq-cd p' + (d < 0 ? -2 : 2); void c.offsetWidth; } } c.className = 'mq-cd p' + d; if (d) c.dataset.go = d; else delete c.dataset.go; });
    const g = V.md === 'goal' && X.goalTxt();
    $('.mq-tx').innerHTML = `<h4>${esc(BY[id][1])}</h4><p data-why="${id}">${esc(why(id))}</p>${n > 1 ? `<small>${V.at + 1} / ${n}</small>` : ''}${g ? `<small class="mq-gt">${esc(g)}</small>` : ''}`;
    $('.mq-if').innerHTML = dHtml(id, PH() ? 1.7 : 2.3) + acts(id); if (anim && !X.RM()) $('.mq-if').firstElementChild.classList.add('mq-in');
    marks();
  }
  function go(d) { if (deck.length > 1) { V.at += d; hero(true); } }

  /* ---------- 묶음 · 길 ---------- */
  const kinds = () => { const K = GRP.map(g => g[0]).filter(g => MORE.S.some(s => grp(s) === g)); return (nearSets().length ? [['', '거의 다 모은 묶음']] : []).concat(K.map(k => [k, k])); };
  const setsOf = k => k === '' ? nearSets().slice(0, 6).map(x => x[0]) : MORE.S.filter(s => grp(s) === k);
  function sets(anim) {
    const b = $('.mq-ss'); if (!MORE || !MORE.S.length) { b.hidden = true; return; } b.hidden = false;
    const K = kinds(); if (!K.some(k => k[0] === V.kind)) V.kind = K[0][0];
    $('.mq-sh', b).innerHTML = `<h3>묶음</h3>${seg('kind', K, V.kind, '묶음 갈래')}`; tiles(); if (anim) slide(true);
  }
  function tiles() {
    if (!MORE) return; let L = setsOf(V.kind); const o = V.set && MORE.S.find(s => s.k === V.set); if (o && !L.includes(o) && V.kind === '') L = [o].concat(L).slice(0, 6); // 방금 다 모은 묶음도 펼쳐 둔 동안은 남김
    $('.mq-ts').innerHTML = L.map(s => { const n = cnt(s), m = s.m.length, f = n === m && (!s.r || has(s.r)); return `<button type="button" class="mq-t${f ? ' f' : ''}" data-set="${esc(s.k)}" aria-expanded="${V.set === s.k}">${pic(s.r || s.m.find(i => !NOPIC.has(i)) || s.m[0])}<span><span class="mq-tn"><b>${esc(nameOf(s))}</b><em>${n} / ${m}</em></span><span class="mq-mi">${(m > 7 ? s.m.filter(has).concat(s.m.filter(lack)) : s.m).slice(0, 7).map(i => `<span class="${has(i) ? 'y' : ''}">${pic(i, 's')}</span>`).join('')}</span></span></button>`; }).join('');
  }
  function openSet(k, scroll) {
    const w = $('.mq-jw'), s = MORE && MORE.S.find(x => x.k === k);
    if (!s || (V.set === k && w.classList.contains('op') && !scroll)) { V.set = ''; w.classList.remove('op'); w.inert = true; tilesOn(); return; }
    V.set = k; V.pm = s.m.find(i => lack(i) && can(i)) || s.m.find(lack) || s.r || s.m[0]; path(true); tilesOn(); w.inert = false; void w.offsetHeight; w.classList.add('op');
    const y = () => { if (!root) return; const t = $('.mq-ts'), r = t.getBoundingClientRect(), q = w.getBoundingClientRect(); if (scroll || q.top > innerHeight * .6) t.scrollIntoView({ block: r.height > innerHeight * .5 ? 'end' : 'start', behavior: X.RM() ? 'auto' : 'smooth' }); };
    setTimeout(y, X.RM() ? 0 : 120);
  }
  const tilesOn = () => $$('.mq-t').forEach(t => t.setAttribute('aria-expanded', t.dataset.set === V.set));
  const node = (i, st) => `<div class="mq-n${has(i) ? ' y' : ''}${i === V.pm ? ' on' : ''}" data-m="${i}"${st ? ` style="${st}"` : ''}><button type="button" class="mq-nb" data-pm="${i}" aria-pressed="${i === V.pm}">${pic(i)}<b${BY[i][1].length > 9 ? ' class="mq-lg"' : ''}>${esc(BY[i][1])}</b></button>${ck(i)}</div>`;
  function path(full) {
    const s = MORE && MORE.S.find(x => x.k === V.set), box = $('.mq-ji'); if (!s) { box.innerHTML = ''; return; }
    if (full || !$('.mq-pg')) box.innerHTML = `<div class="mq-pg"></div>${s.o.length ? `<div class="mq-oo"><span>같은 곳에서 나와요</span>${s.o.map(i => `<button type="button" data-pm="${i}" data-m="${i}">${pic(i, 's')}<b>${esc(BY[i][1])}</b></button>`).join('')}</div>` : ''}<div class="mq-pd"></div>`;
    const g = $('.mq-pg'), n = s.m.length, W = g.clientWidth, flat = PH() || n > 9 || W < 760, left = s.m.filter(lack).length;
    const no = left && s.m.filter(lack).every(i => MM(i).a === 'n');
    const msg = no ? `${left}마리는 이제 얻을 수 없어요` : left ? (left === 1 ? `「${BY[s.m.find(lack)][1]}」만 남았어요` : `${left}마리 남았어요`) : s.r ? (has(s.r) ? '모두 모으고 받았어요' : '다 모았어요. 이제 받으러 가세요') : '모두 모으셨어요';
    const end = s.r ? `<div class="mq-n mq-rw${has(s.r) ? ' y' : ''}${s.r === V.pm ? ' on' : ''}" data-m="${s.r}"><button type="button" class="mq-nb" data-pm="${s.r}" aria-pressed="${s.r === V.pm}">${pic(s.r)}<b>${esc(BY[s.r][1])}</b></button>${ck(s.r)}<p>${esc(msg)}</p>${s.q ? `<small>퀘스트 「${esc(s.q)}」</small>` : ''}</div>` : `<div class="mq-rt"><b>${esc(s.n)}</b><p>${esc(msg)}</p></div>`;
    const x = `<button type="button" class="mq-x" data-setx aria-label="접기">${I.x}</button>`;
    if (flat) { g.className = 'mq-pg mq-flat'; g.style.height = ''; g.innerHTML = x + end + `<div class="mq-gd">${s.m.map(i => node(i)).join('')}</div>`; }
    else {
      const RW = s.r ? Math.min(400, Math.max(250, W * .27)) : 0, pad = 14, top = s.r ? 18 : 84, use = W - RW - pad * 2, step = Math.min(use / (n + .2), 200), z = Math.min(step * 1.2, 196), x0 = pad + (s.r ? (use - step * (n - 1)) / 2 : (W - pad * 2 - step * (n - 1)) / 2), two = n > 1, y1 = top + z / 2, y2 = y1 + (two ? z + 34 : 0), H = Math.max(y2 + z / 2 + 44, s.r ? RW + 130 : 0), P = s.m.map((_, q) => [x0 + q * step, q % 2 ? y2 : y1]);
      if (s.r) P.push([W - RW / 2 - 10, H / 2 - 50]); const on = q => has(s.m[q]) && (q + 1 < n ? has(s.m[q + 1]) : !left);
      g.className = 'mq-pg'; g.style.height = Math.round(H) + 'px';
      g.innerHTML = `<svg class="mq-ln" width="${W}" height="${Math.round(H)}" fill="none" stroke-linecap="round" aria-hidden="true">${P.slice(1).map((b, q) => { const a = P[q], c = (a[0] + b[0]) / 2; return `<path class="${on(q) ? 'y' : ''}" d="M${a[0]} ${a[1]}C${c} ${a[1]} ${c} ${b[1]} ${b[0]} ${b[1]}"/>`; }).join('')}</svg>${s.m.map((i, q) => node(i, `left:${(P[q][0] - z / 2).toFixed(1)}px;top:${(P[q][1] - z / 2).toFixed(1)}px;width:${z.toFixed(1)}px`)).join('')}${end}${x}`;
      const rw = $('.mq-rw', g); if (rw) rw.style.cssText = `width:${RW}px;right:10px;top:${Math.max(6, (H - RW - 104) / 2)}px`;
    }
    pdet(); marks();
  }
  function pdet() { const d = $('.mq-pd'); if (!d) return; if (PH()) { d.innerHTML = ''; return; } const i = V.pm; d.innerHTML = `<div class="mq-pl"><h4>${esc(BY[i][1])}</h4><p>${esc(BY[i][3])}</p>${acts(i)}</div>${dHtml(i, 2, 'mq-wd')}`; }
  function pickNode(i) { V.pm = i; $$('.mq-pg .mq-n').forEach(n => { const on = +n.dataset.m === i; n.classList.toggle('on', on); $('.mq-nb', n).setAttribute('aria-pressed', on); }); if (PH()) { const s = MORE.S.find(x => x.k === V.set); sheet(i, s.m.concat(s.r || [], s.o)); } else { pdet(); marks(); } }

  /* ---------- 전체 목록 ---------- */
  function listHead() {
    const S = X.SRC.filter(x => !x[0] || x[0] === V.src || j.E.some(e => e.k.has(x[0])));
    $('.mq-ah').innerHTML = `<div class="mq-a1"><h3>모든 ${N.n}</h3>${seg('own', X.OWN.map(([k, t]) => [k, t]), V.own, '가진 것 고르기')}<label class="mq-fd">${I.fd}<input type="search" data-mq placeholder="이름 · 얻는 곳 · 화폐로 찾기" value="${esc(V.q)}" aria-label="${N.n} 찾기"></label></div>${seg('src', S, V.src, '얻는 법')}`;
  }
  const tile = e => `<div class="mq-c${has(e[0]) ? ' y' : ''}" data-m="${e[0]}"><button type="button" class="mq-cb" data-open="${e[0]}" title="${esc(e[1])}">${pic(e[0])}<b${e[1].length > 9 ? ' class="mq-lg"' : ''}>${esc(e[1])}</b></button>${ck(e[0])}</div>`;
  function list(go = true) { // go = false: 가까이 내려왔을 때 그림 (처음 열 때 큰 그림을 한꺼번에 받지 않게)
    const q = X.norm(V.q); cur = j.E.filter(e => (!V.src || e.k.has(V.src)) && (!V.own || (V.own === 'y') === has(e[0])) && (!q || e.q.includes(q) || (SOF[e[0]] || []).some(s => X.norm(nameOf(s)).includes(q))));
    shown = 0; $('.mq-gl').innerHTML = cur.length ? '' : `<div class="mq-nf"><b>찾는 ${N.n}${N.i} 없어요</b><button type="button" class="mq-bt mq-gh" data-clr>처음부터 다시 보기</button></div>`; if (go) more(); watch(go);
  }
  function more() { if (shown >= cur.length) return; $('.mq-gl').insertAdjacentHTML('beforeend', cur.slice(shown, shown += CHUNK).map(tile).join('')); }
  function watch(go) { if (io) io.disconnect(); io = new IntersectionObserver(a => { if (root && a.some(x => x.isIntersecting)) { more(); if (shown >= cur.length) io.disconnect(); else watch(true); } }, { rootMargin: go ? '700px 0px' : '0px' }); io.observe($('.mq-sn')); }

  /* ---------- 자세히 창 (넓은 화면은 오른쪽 · 폰은 아래에서) ---------- */
  function sheet(i, L) { // L = 앞뒤로 넘길 줄 (묶음에서 열었으면 그 묶음 · 아니면 전체 목록)
    if (!BY[i]) return; const was = dlg.open; sheetId = i; if (L) nav = L; else if (!was || !nav || !nav.includes(i)) nav = cur.map(e => e[0]); const k = nav.indexOf(i), a = k > 0 && nav[k - 1], b = k >= 0 && nav[k + 1];
    dlg.innerHTML = `<div class="mq-dh"><button type="button" class="mq-ib" data-open="${a || ''}"${a ? '' : ' disabled'} aria-label="앞 ${N.n}">${I.l}</button><button type="button" class="mq-ib" data-open="${b || ''}"${b ? '' : ' disabled'} aria-label="다음 ${N.n}">${I.r}</button><button type="button" class="mq-ib" data-x aria-label="닫기">${I.x}</button></div><div class="mq-db"><div class="mq-dp">${pic(i, '', 1)}</div><h4 id="mq-dt">${esc(BY[i][1])}</h4><p class="mq-ds" data-why="${i}">${esc(why(i))}</p>${acts(i)}${dHtml(i, PH() ? 1.7 : 2)}</div>`;
    if (!was) { back = document.activeElement; dlg.classList.remove('out'); dlg.showModal(); dlg.focus({ preventScroll: true }); } marks();
  }
  function close() { if (!dlg || !dlg.open || dlg.classList.contains('out')) return; const d = dlg, end = () => { d.classList.remove('out'); if (d.open) d.close(); if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }; sheetId = 0; if (X.RM()) return end(); d.classList.add('out'); setTimeout(end, 190); }

  /* ---------- 표시 맞추기 ---------- */
  function marks() {
    if (!root) return;
    $$('[data-ck]').forEach(b => b.setAttribute('aria-pressed', has(b.dataset.ck))); $$('[data-m]').forEach(b => b.classList.toggle('y', has(b.dataset.m)));
    $$('.mq-bt[data-own]').forEach(b => { const o = has(b.dataset.own); if (b.dataset.z === String(o)) return; b.dataset.z = o; b.classList.toggle('y', o); b.setAttribute('aria-pressed', o); b.innerHTML = o ? I.ck + '가지고 있어요' : '이미 있어요'; });
    $$('.mq-bt[data-goal]').forEach(b => { const o = goal(b.dataset.goal), h = has(b.dataset.goal); b.classList.toggle('y', o); b.disabled = h; b.setAttribute('aria-pressed', o); b.innerHTML = o ? I.ck + '목표에 담았어요' : I.flag + '목표로 담기'; });
    $$('[data-why]').forEach(p => { p.textContent = why(+p.dataset.why); });
  }
  function toggle(i) {
    const on = lack(i); X.set(i, on); tiles(); if (V.set) { const y = $('.mq-pd .mq-d'); const t = y && y.scrollTop; path(); const z = $('.mq-pd .mq-d'); if (z && t) z.scrollTop = t; } else marks(); paintD(); marks(); heroHead(); slide();
    const K = MORE && kinds(); if (K && $$('.mq-sh [data-kind]').length !== K.length) sets(true);
    if (V.own) { clearTimeout(T); T = setTimeout(() => { if (root) list(); }, X.RM() ? 0 : 420); }
  }
  function setGoal(i) { X.setGoal(i, !goal(i)); heroHead(); slide(); if (V.md === 'goal' && !goal(i) && !dlg.open) { deck = listOf('goal'); hero(); } marks(); }

  /* ---------- 손 ---------- */
  function onClick(ev) {
    const t = ev.target, c = s => t.closest(s); let b;
    if (t === dlg) return close();
    if (b = c('[data-ck]')) { const i = +b.dataset.ck, w = b.closest('.mq-pg'); toggle(i); if (w) { const n = $(`.mq-pg [data-ck="${i}"]`); if (n) n.focus({ preventScroll: true }); } return; }
    if (b = c('[data-own]')) { if (b.classList.contains('mq-bt')) { const i = +b.dataset.own, w = b.closest('.mq-pd'); toggle(i); if (w) { const n = $(`.mq-pd [data-own="${i}"]`); if (n) n.focus({ preventScroll: true }); } } else { V.own = b.dataset.own; press(b); list(); } return; }
    if (b = c('[data-goal]')) return setGoal(+b.dataset.goal);
    if (b = c('[data-at]')) { PL[b.dataset.of] = +b.dataset.at; paintD(+b.dataset.of); return; }
    if (b = c('[data-go]')) return go(+b.dataset.go);
    if (b = c('[data-md]')) return setMode(b.dataset.md);
    if (b = c('[data-kind]')) { V.kind = b.dataset.kind; press(b); if (V.set) openSet(V.set); tiles(); return; }
    if (b = c('[data-src]')) { V.src = b.dataset.src; press(b); list(); return; }
    if (b = c('[data-setx]')) { const k = V.set; openSet(k); const n = $$('.mq-t').find(x => x.dataset.set === k); if (n) n.focus(); return; }
    if (b = c('[data-set]')) { const k = b.dataset.set; if (b.classList.contains('mq-t')) return openSet(k); if (dlg.open) close(); const s = MORE.S.find(x => x.k === k); if (!setsOf(V.kind).includes(s)) { V.kind = grp(s); sets(true); } return openSet(k, true); }
    if (b = c('[data-pm]')) return pickNode(+b.dataset.pm);
    if (b = c('[data-open]')) { if (b.dataset.open) sheet(+b.dataset.open); return; }
    if (c('[data-clr]')) { V.src = V.own = V.q = ''; listHead(); slide(true); list(); return; }
    if (c('[data-x]')) return close();
  }
  function press(b) { $$('button', b.parentElement).forEach(x => x.setAttribute('aria-pressed', x === b)); slide(true); }
  function onKey(ev) {
    const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0, t = ev.target;
    if (ev.key === 'Escape' && !dlg.open && V.set && t.closest('.mq-jw,.mq-t')) { ev.stopPropagation(); ev.preventDefault(); const k = V.set; openSet(k); const n = $$('.mq-t').find(x => x.dataset.set === k); if (n) n.focus(); return; }
    if (!d || t.matches('input') || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (dlg.open) { const b = $(d > 0 ? '.mq-dh .mq-ib:nth-child(2)' : '.mq-dh .mq-ib:nth-child(1)', dlg); if (b && !b.disabled) { ev.preventDefault(); sheet(+b.dataset.open); dlg.focus({ preventScroll: true }); } return; }
    const g = t.closest('.mq-sg'); if (g) { const L = $$('button', g), n = L[L.indexOf(t) + d]; if (n) { ev.preventDefault(); const k = g.dataset.sg, v = n.dataset[k]; n.click(); const z = $$(`[data-sg="${k}"] button`).find(x => x.dataset[k] === v); if (z) z.focus({ preventScroll: true }); } return; }
    if (t.closest('.mq-dk')) { ev.preventDefault(); go(d); return; }
    if (t.matches('.mq-nb')) { const L = $$('.mq-pg .mq-nb'), n = L[L.indexOf(t) + d]; if (n) { ev.preventDefault(); n.focus(); if (!PH()) pickNode(+n.dataset.pm); } }
  }
  function onInput(ev) { if (ev.target.matches('[data-mq]')) { V.q = ev.target.value; clearTimeout(T); T = setTimeout(() => { if (root) list(); }, 110); } }
  function onErr(ev) { const m = ev.target; if (m.tagName === 'IMG' && m.dataset.ic) m.outerHTML = `<span class="mq-im mq-ni"><img src="${X.ICO(m.dataset.ic)}" alt="" width="40" height="40" onerror="this.remove()"></span>`; }
  function onDown(ev) { const d = ev.target.closest('.mq-dk'); swipe = d && !ev.target.closest('button') ? [ev.clientX, ev.clientY] : null; }
  function onUp(ev) { if (!swipe) return; const x = ev.clientX - swipe[0], y = ev.clientY - swipe[1]; swipe = null; if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y) * 1.4) { const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60); go(x < 0 ? 1 : -1); } }

  function draw() {
    if (!V.md || (V.md !== 'goal' && !listOf(V.md).length)) V.md = (modes().find(([k]) => k !== 'goal' && listOf(k).length) || ['solo'])[0];
    deck = listOf(V.md); heroHead(); hero(); sets(); if (V.set && MORE) { $('.mq-jw').classList.add('op'); path(true); } else { V.set = ''; $('.mq-jw').classList.remove('op'); } $('.mq-jw').inert = !V.set; slide();
  }
  function mount(el, x) {
    if (root) unmount(); const k = x.kd || 'mount'; if (k !== kd) { VS[kd] = V; kd = k; N = KC[k]; V = VS[k] || freshV(); PL = {}; MORE = null; SOF = {}; NOPIC = new Set(); deck = []; cur = []; nav = null; }
    X = x; esc = X.esc; j = X.j; BY = {}; j.E.forEach(e => { BY[e[0]] = e; }); addCss();
    el.innerHTML = `<div class="jmq${kd === 'minion' ? ' mq-sq' : ''}"><section class="mq-hero"><div class="mq-q"></div><div class="mq-st"></div></section><section class="mq-ss" hidden><div class="mq-sh"></div><div class="mq-ts"></div><div class="mq-jw"><div class="mq-ji"></div></div></section><section class="mq-al"><div class="mq-ah"></div><div class="mq-gl"></div><div class="mq-sn"></div></section><dialog class="mq-dlg" tabindex="-1" aria-labelledby="mq-dt"></dialog></div>`;
    root = el.firstChild; dlg = $('dialog'); const me = root;
    root.addEventListener('click', onClick); root.addEventListener('keydown', onKey); root.addEventListener('input', onInput); root.addEventListener('error', onErr, true); root.addEventListener('pointerdown', onDown); root.addEventListener('pointerup', onUp); root.addEventListener('pointercancel', () => { swipe = null; });
    dlg.addEventListener('cancel', ev => { ev.preventDefault(); close(); });
    listHead();
    return loadMore().then(() => {
      if (root !== me) return; draw(); list(false);
      let w = root.clientWidth; ro = new ResizeObserver(() => { if (!root || root.clientWidth === w) return; w = root.clientWidth; requestAnimationFrame(() => { if (!root) return; slide(); if (V.set) path(true); }); }); ro.observe(root);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (root === me) slide(); });
      const up = () => { if (root === me) { paintD(); marks(); } }; X.loadWhere().then(up, () => {}); X.loadLore().then(up, () => {});
    });
  }
  function unmount() { clearTimeout(T); if (io) io.disconnect(); if (ro) ro.disconnect(); io = ro = null; if (dlg && dlg.open) dlg.close(); root = dlg = null; for (const k in SL) delete SL[k]; }
  function refresh() { if (!root) return; const id = deck[V.at]; draw(); const n = deck.indexOf(id); if (n > 0) { V.at = n; hero(); } list(); if (sheetId) sheet(sheetId); }

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jmq-css';
    const DK = '--mq-tr:#2b2839;--mq-th:#46405f;--mq-off:#2a2737;--mq-txt:#bdb7d0;--mq-dot:#4d4766;--mq-fl:#302b45;--mq-on:#322c50', DP = r => `${r} .jmq{${DK}}${r} .jmq .cpl.mq-vy{background:#1b3328;color:#8fdcb2}${r} .jmq .cpl.mq-ve{background:#3a1f2d;color:#f5a6c8}${r} .jmq .cpl.mq-vp{background:#32273f;color:#d2b4ee}${r} .jmq .mq-ev b{color:#f5a6c8}${r} .jmq .mq-bt.mq-gh.y{background:#1b3328;color:#8fdcb2}${r} .jmq .mq-bt:not(.mq-gh){color:#1d1833}`;
    css.textContent = `
.jmq{--mq-tr:#e9e5f6;--mq-th:#fff;--mq-off:#ebe7f7;--mq-txt:#5d5873;--mq-dot:#d6cffc;--mq-fl:#ddd6f3;--mq-on:#f1eeff;word-break:keep-all}
.jmq h3,.jmq h4,.jmq p{margin:0}.jmq button{font:inherit;color:inherit}.jmq button:focus-visible,.jmq .mq-dk:focus-visible{outline:2px solid var(--pri);outline-offset:2px}.jmq .mq-dk:focus:not(:focus-visible){outline:none}
.jmq h3{font-size:22px;font-weight:850;letter-spacing:-.5px;line-height:1.3;white-space:nowrap}.jmq em{font-style:normal;font-variant-numeric:tabular-nums}
.jmq .mq-im{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain;user-select:none;-webkit-user-select:none}.jmq .mq-ni{display:grid;place-items:center;border-radius:22%;background:var(--mq-off);box-shadow:inset 0 0 0 1.5px var(--mq-dot)}.jmq .mq-ni img{width:42%;height:auto;aspect-ratio:1;border-radius:22%}
.jmq .mq-sw{overflow-x:auto;scrollbar-width:none;min-width:0;max-width:100%;border-radius:19px}.jmq .mq-sw::-webkit-scrollbar{display:none}
.jmq .mq-sg{position:relative;display:inline-flex;vertical-align:top;background:var(--mq-tr);border-radius:19px;padding:3px}
.jmq .mq-sg i{position:absolute;left:0;top:3px;height:32px;border-radius:16px;background:var(--mq-th);box-shadow:0 1px 4px #2b1f6a26;transition:transform .3s cubic-bezier(.3,1.15,.5,1),width .3s cubic-bezier(.3,1.15,.5,1)}
.jmq .mq-sg button{position:relative;border:0;background:none;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:32px;line-height:32px;padding:0 14px;font-size:13.5px;font-weight:700;color:var(--mq-txt);white-space:nowrap;cursor:pointer;transition:color .2s}.jmq .mq-sg button[aria-pressed=true]{color:var(--pri)}.jmq .mq-sg button:hover{color:var(--pri)}.jmq .mq-sg button:focus-visible{outline-offset:-2px}
.jmq .mq-ck{position:absolute;right:6px;top:6px;z-index:3;width:26px;height:26px;padding:0;border-radius:50%;border:1.5px solid #cbc4e4;background:var(--card);color:#cbc4e4;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:background .2s,color .2s,border-color .2s,transform .2s}.jmq .mq-ck svg{display:block}.jmq .mq-ck:hover{border-color:var(--ok);color:var(--ok)}.jmq .mq-ck[aria-pressed=true]{background:var(--ok);border-color:var(--ok);color:#fff}.jmq .mq-ck:active{transform:scale(.88)}
.jmq .mq-ck::after{content:"";position:absolute;inset:-7px}
.jmq .mq-bt{border:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;line-height:42px;padding:0 18px;border-radius:21px;font-size:14px;font-weight:800;white-space:nowrap;cursor:pointer;background:var(--pri);color:#fff;transition:background .2s,color .2s,opacity .2s}.jmq .mq-bt svg{flex:none}.jmq .mq-bt.mq-gh{background:var(--card);color:inherit;box-shadow:inset 0 0 0 1.5px var(--line)}.jmq .mq-bt.mq-gh.y{background:#e6f6ee;color:#0f7048;box-shadow:none}.jmq .mq-bt:not(.mq-gh).y{background:var(--ac2);color:var(--pri)}.jmq .mq-bt:disabled{opacity:.4;cursor:default}
.jmq .mq-bs{display:grid;grid-template-columns:1fr 1fr;gap:8px}.jmq .mq-bs .mq-bt{padding:0 8px;min-width:0}
/* 추천 */
.jmq .mq-q{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:4px}
.jmq .mq-st{display:grid;grid-template-columns:minmax(0,1fr) minmax(360px,440px);gap:22px;align-items:center;min-height:560px}.jmq .mq-st{margin-top:12px}.jmq .mq-q[hidden]{display:none}.jmq .mq-st.mq-no{display:block;min-height:0}
.jmq .mq-dk{--z:clamp(300px,27vw,400px);position:relative;height:calc(var(--z) + 146px);border-radius:28px;overflow:hidden;touch-action:pan-y}
.jmq .mq-cd{position:absolute;left:50%;top:8px;width:var(--z);margin-left:calc(var(--z) / -2);opacity:0;pointer-events:none;transition:transform .5s cubic-bezier(.25,1,.4,1),opacity .4s;will-change:transform}
.jmq .mq-cd.p0{opacity:1;z-index:3}.jmq .mq-cd.p1,.jmq .mq-cd.p-1{opacity:.5;z-index:2;pointer-events:auto;cursor:pointer}.jmq .mq-cd.p1:hover,.jmq .mq-cd.p-1:hover{opacity:.85}
.jmq .mq-cd.p1{transform:translate(80%,11%) scale(.55)}.jmq .mq-cd.p-1{transform:translate(-80%,11%) scale(.55)}.jmq .mq-cd.p2{transform:translate(125%,14%) scale(.3)}.jmq .mq-cd.p-2{transform:translate(-125%,14%) scale(.3)}
.jmq .mq-fl{position:absolute;left:50%;top:calc(var(--z) * .93);width:calc(var(--z) * 1.06);height:calc(var(--z) * .1);transform:translateX(-50%);border-radius:50%;background:var(--mq-fl)}
.jmq .mq-tx{position:absolute;left:52px;right:52px;top:calc(var(--z) + 28px);text-align:center;z-index:4}.jmq .mq-tx h4{font-size:32px;font-weight:880;letter-spacing:-1px;line-height:1.25;white-space:nowrap}.jmq .mq-tx p{font-size:15px;font-weight:750;color:var(--pri);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jmq .mq-tx small{display:block;font-size:12.5px;color:var(--cs);margin-top:4px;font-variant-numeric:tabular-nums;white-space:nowrap}
.jmq .mq-ar{position:absolute;top:calc(var(--z) + 34px);z-index:5;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:var(--card);box-shadow:0 1px 6px #2b1f6a24;display:flex;align-items:center;justify-content:center;cursor:pointer}.jmq .mq-ar.l{left:4px}.jmq .mq-ar.r{right:4px}.jmq .mq-ar:hover{color:var(--pri)}
.jmq .mq-if{background:var(--card);border-radius:26px;padding:18px 0 16px;display:flex;flex-direction:column;max-height:570px;min-height:0}.jmq .mq-if>.mq-d{overflow-y:auto;padding:0 20px 12px;scrollbar-width:thin;scrollbar-color:var(--mq-dot) transparent;min-height:0}.jmq .mq-if>.mq-bs{padding:12px 20px 0;border-top:1px solid var(--line)}
.jmq .mq-in{animation:mtIn .3s ease}@keyframes mtIn{from{opacity:0}}
.jmq .mq-em{text-align:center;padding:46px 10px 54px}.jmq .mq-em h4{font-size:26px;font-weight:850;letter-spacing:-.6px}.jmq .mq-em p{color:var(--cs);margin-top:6px;font-size:14.5px}.jmq .mq-em .mq-bt{margin-top:18px}.jmq .mq-row{display:flex;justify-content:center;margin-bottom:14px}.jmq .mq-row .mq-im{width:min(19%,210px)}
/* 자세히 */
.jmq .mq-ps{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}.jmq .cpl.mq-vy{background:#e6f6ee;color:#0f7048}.jmq .cpl.mq-ve{background:#fdecf4;color:#a82662}.jmq .cpl.mq-vp{background:#f3eef8;color:#6b4a8c}
.jmq .mq-w{list-style:none;margin:0;padding:0}.jmq .mq-w li{display:grid;grid-template-columns:62px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid var(--line)}.jmq .mq-w li:first-child{border-top:0}.jmq .mq-w .cpl{margin-top:2px;padding:0 4px}
.jmq .mq-wb{min-width:0;font-size:13.5px;line-height:26px}.jmq .mq-wb b{font-weight:750}.jmq .mq-wb em{color:var(--pri)}.jmq .mq-wl{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px;min-height:26px}.jmq .mq-wn{display:flex;flex-wrap:wrap;column-gap:10px;min-width:0}.jmq .mq-wn>b+b::before{content:"· ";color:var(--cs)}
.jmq .mq-cu{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.jmq .mq-cu img{width:24px;height:24px;border-radius:6px;flex:none}
.jmq .mq-at{margin-left:auto;border:0;background:none;padding:0 8px;height:26px;border-radius:13px;display:inline-flex;align-items:center;gap:3px;font-size:12.5px;line-height:26px;font-weight:600;color:var(--cs);white-space:nowrap;cursor:pointer}.jmq .mq-at svg{flex:none}.jmq .mq-at:hover{background:var(--soft)}.jmq .mq-at[aria-pressed=true]{color:var(--pri);background:var(--ac2)}
.jmq .mq-nt{font-size:12.5px;line-height:1.55;color:var(--cs)}.jmq .mq-ev{font-size:13px;line-height:1.55;color:var(--cs);padding:6px 0}.jmq .mq-ev b{color:#b02a68}
.jmq .mq-mp{position:relative;margin-top:8px}.jmq .mq-mp .cmap{min-height:0;margin:0;border-radius:16px}.jmq .mq-xy{position:absolute;left:8px;bottom:8px;pointer-events:none;height:22px;line-height:22px;padding:0 9px;border-radius:11px;background:#221d3dd9;color:#fff;font-size:11.5px;font-weight:750;font-variant-numeric:tabular-nums;white-space:nowrap}
.jmq .mq-f{border-top:1px solid var(--line);padding:9px 0 2px}.jmq .mq-f p{font-size:13px;font-weight:750}.jmq .mq-f em{color:var(--pri)}.jmq .mq-f div{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;margin-top:4px}.jmq .mq-f button{border:0;background:none;padding:0;cursor:pointer;opacity:.32;border-radius:10px}.jmq .mq-f button.y,.jmq .mq-f button:hover{opacity:1}
.jmq .mq-i2{display:flex;flex-direction:column;gap:7px;margin-top:12px}.jmq .mq-it{display:flex;align-items:center;gap:9px}.jmq .mq-it img{border-radius:7px;flex:none}.jmq .mq-it span{display:flex;flex-direction:column;min-width:0}.jmq .mq-it small{font-size:11.5px;color:var(--cs)}.jmq .mq-it b{font-size:13.5px;white-space:nowrap}
.jmq .mq-lo{font-size:13px;line-height:1.7}.jmq .mq-tt{font-size:12.5px;color:var(--cs)}
.jmq .mq-se{display:flex;flex-wrap:wrap;gap:6px}.jmq .mq-se button{border:0;height:28px;line-height:28px;padding:0 11px;border-radius:14px;background:var(--ac2);color:var(--pri);font-size:12.5px;font-weight:750;white-space:nowrap;cursor:pointer}
/* 묶음 */
.jmq .mq-ss{margin-top:26px}.jmq .mq-ts{scroll-margin:76px}.jmq .mq-sh{display:flex;align-items:center;gap:16px;margin-bottom:12px}
.jmq .mq-ts{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:10px}
.jmq .mq-t{border:0;display:flex;align-items:center;gap:6px;text-align:left;height:104px;padding:0 16px 0 6px;border-radius:22px;background:var(--card);cursor:pointer;min-width:0;transition:box-shadow .2s}.jmq .mq-t>.mq-im{width:96px;flex:none}.jmq .mq-t>span:last-child{flex:1;min-width:0}.jmq .mq-t:hover{box-shadow:0 6px 18px -8px #2b1f6a40}.jmq .mq-t[aria-expanded=true]{box-shadow:0 0 0 2.5px var(--pri)}
.jmq .mq-tn{display:flex;align-items:baseline;gap:8px;white-space:nowrap}.jmq .mq-tn b{font-size:15.5px;font-weight:850;overflow:hidden;text-overflow:ellipsis}.jmq .mq-tn em{margin-left:auto;font-size:13.5px;font-weight:800;color:var(--pri)}.jmq .mq-t.f .mq-tn em{color:var(--ok)}
.jmq .mq-mi{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));margin-top:4px}.jmq .mq-mi span{opacity:.24}.jmq .mq-mi span.y{opacity:1}
.jmq .mq-jw{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .42s cubic-bezier(.3,1,.4,1),margin .42s,visibility 0s .42s}.jmq .mq-jw.op{grid-template-rows:1fr;margin-top:12px;visibility:visible;transition:grid-template-rows .42s cubic-bezier(.3,1,.4,1),margin .42s}.jmq .mq-ji{overflow:hidden;min-height:0;background:var(--card);border-radius:28px}
.jmq .mq-pg{position:relative}.jmq .mq-ln{position:absolute;left:0;top:0}.jmq .mq-ln path{stroke:var(--mq-dot);stroke-width:5;stroke-dasharray:1 13}.jmq .mq-ln path.y{stroke:var(--ok);stroke-dasharray:none}
.jmq .mq-n{position:absolute}.jmq .mq-nb{position:relative;display:block;width:100%;border:0;background:none;padding:0;cursor:pointer;border-radius:26px;text-align:center}.jmq .mq-nb::before{content:"";position:absolute;left:0;top:0;width:100%;aspect-ratio:1;border-radius:50%;background:var(--mq-on);box-shadow:inset 0 0 0 3px var(--pri);opacity:0;transition:opacity .25s}.jmq .mq-n.on .mq-nb::before{opacity:1}.jmq.mq-sq .mq-nb::before{inset:-3px;width:auto;border-radius:17%}.jmq .mq-nb .mq-im{position:relative;transition:opacity .25s}.jmq .mq-nb b{display:block;font-size:13.5px;font-weight:800;line-height:22px;margin:0 -16px;white-space:nowrap;letter-spacing:-.2px}
.jmq .mq-n:not(.y) .mq-im{opacity:.55}.jmq .mq-n:not(.y) b{color:var(--cs)}.jmq .mq-n .mq-nb:hover .mq-im{opacity:1}.jmq .mq-n.on .mq-im{opacity:1}.jmq .mq-n.on b{color:var(--pri)}.jmq .mq-n .mq-ck{right:8%;top:4%}.jmq .mq-rw .mq-ck{right:17%;top:8%}
.jmq .mq-oo{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:0 22px 14px;font-size:13px;color:var(--cs);white-space:nowrap}.jmq .mq-oo button{border:0;background:none;padding:0 12px 0 4px;height:52px;border-radius:26px;display:inline-flex;align-items:center;gap:4px;cursor:pointer}.jmq .mq-oo .mq-im{width:48px;opacity:.42}.jmq .mq-oo .y .mq-im,.jmq .mq-oo button:hover .mq-im{opacity:1}.jmq .mq-oo b{font-size:13.5px;font-weight:800}
.jmq .mq-rw{text-align:center}.jmq .mq-rw .mq-nb b{font-size:30px;font-weight:880;letter-spacing:-.9px;line-height:1.3;color:inherit}.jmq .mq-rw:not(.y) .mq-im{opacity:.85}.jmq .mq-rw p,.jmq .mq-rt p{font-size:14.5px;font-weight:750;color:var(--pri)}.jmq .mq-rw small{font-size:12.5px;color:var(--cs);white-space:nowrap}
.jmq .mq-rt{padding:20px 24px 0;display:flex;align-items:baseline;gap:12px;white-space:nowrap}.jmq .mq-rt b{font-size:22px;font-weight:850;letter-spacing:-.5px}
.jmq .mq-x{position:absolute;right:12px;top:12px;z-index:6;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:var(--soft);display:flex;align-items:center;justify-content:center;cursor:pointer}
.jmq .mq-flat{display:flex;gap:10px;align-items:center;padding:20px}.jmq .mq-flat .mq-n{position:relative}.jmq .mq-flat .mq-rw{flex:0 0 280px}.jmq .mq-flat .mq-gd{flex:1;min-width:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(124px,1fr));gap:12px 6px}.jmq .mq-flat .mq-nb b{margin:0;overflow:hidden;text-overflow:ellipsis}.jmq .mq-flat .mq-rt{padding:0 40px 8px 6px;width:100%}.jmq .mq-flat:has(.mq-rt){flex-direction:column;align-items:stretch}
.jmq .mq-pd{display:grid;grid-template-columns:minmax(230px,290px) minmax(0,1fr);gap:24px;margin:0 22px;padding:20px 0 22px;border-top:1px solid var(--line)}.jmq .mq-pl h4{font-size:25px;font-weight:850;letter-spacing:-.6px;line-height:1.3}.jmq .mq-pl p{font-size:13.5px;color:var(--cs);line-height:1.6;margin:3px 0 14px}
.jmq .mq-wd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:24px;align-content:start}.jmq .mq-wd .mq-ps{grid-column:1/-1}.jmq .mq-wd .mq-i1,.jmq .mq-wd .mq-i2{grid-column:1}.jmq .mq-wd .mq-mp{grid-column:2;grid-row:2/span 2;margin:0;align-self:start}
/* 전체 */
.jmq .mq-al{margin-top:30px}.jmq .mq-ah{display:flex;flex-direction:column;align-items:flex-start;gap:10px;margin-bottom:14px}.jmq .mq-a1{display:flex;align-items:center;gap:16px;width:100%}
.jmq .mq-fd{margin-left:auto;display:flex;align-items:center;gap:8px;width:300px;height:38px;padding:0 14px;border-radius:19px;background:var(--card);border:1px solid var(--line);color:var(--cs)}.jmq .mq-fd:focus-within{border-color:var(--pri)}.jmq .mq-fd svg{flex:none}.jmq .mq-fd input{all:unset;flex:1;min-width:0;height:36px;font-size:13.5px;color:var(--ink,#16151a)}.jmq .mq-fd input::placeholder{color:var(--cs)}
.jmq .mq-gl{display:grid;grid-template-columns:repeat(auto-fill,minmax(134px,1fr));gap:10px}
.jmq .mq-c{position:relative;border-radius:18px;background:var(--mq-off);transition:background .25s,transform .2s;content-visibility:auto;contain-intrinsic-size:auto 166px}.jmq .mq-c.y{background:var(--card)}.jmq .mq-cb{display:block;width:100%;border:0;background:none;padding:4px 4px 7px;border-radius:18px;text-align:center;cursor:pointer}.jmq .mq-cb .mq-im{opacity:.55;transition:opacity .2s}.jmq .mq-c.y .mq-im,.jmq .mq-cb:hover .mq-im{opacity:1}.jmq .mq-cb b{display:block;font-size:12.5px;font-weight:750;line-height:20px;letter-spacing:-.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--mq-txt)}.jmq .mq-c.y b{color:inherit}.jmq .mq-cb b.mq-lg{font-size:11.5px;letter-spacing:-.7px}.jmq .mq-c:hover{transform:translateY(-2px)}
.jmq .mq-nf{grid-column:1/-1;text-align:center;padding:50px 0;color:var(--cs)}.jmq .mq-nf b{display:block;margin-bottom:12px;font-size:15px}.jmq .mq-sn{height:1px}
/* 자세히 창 */
.jmq .mq-dlg{position:fixed;inset:0 0 0 auto;width:min(460px,100vw);height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:0;background:var(--card);color:inherit;border-radius:28px 0 0 28px;overflow:hidden;box-shadow:-20px 0 60px #1b124a40}.jmq .mq-dlg[open]{animation:mtR .32s cubic-bezier(.25,1,.4,1)}.jmq .mq-dlg.out{transform:translateX(100%);transition:transform .19s ease-in}@keyframes mtR{from{transform:translateX(100%)}}
.jmq .mq-dlg:focus{outline:none}.jmq .mq-dlg::backdrop{background:#1b124a59;animation:mtIn .25s}.jmq .mq-dlg.out::backdrop{opacity:0;transition:opacity .19s}
.jmq .mq-db{height:100%;overflow-y:auto;padding:20px 24px 28px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--mq-dot) transparent}.jmq .mq-dh{position:absolute;left:14px;top:14px;z-index:5;display:flex;gap:6px}.jmq .mq-dh [data-x]{order:-1}.jmq .mq-ib{width:38px;height:38px;padding:0;border:0;border-radius:50%;background:var(--soft);display:flex;align-items:center;justify-content:center;cursor:pointer}.jmq .mq-ib:disabled{opacity:.35;cursor:default}
.jmq .mq-dp .mq-im{width:300px;margin:14px auto 0}.jmq .mq-db h4{text-align:center;font-size:27px;font-weight:860;letter-spacing:-.8px;line-height:1.3;white-space:nowrap}.jmq .mq-ds{text-align:center;color:var(--pri);font-weight:750;font-size:14px}.jmq .mq-db>.mq-bs{margin:14px 0 16px}
@media(max-width:1100px){.jmq .mq-st{grid-template-columns:minmax(0,1fr) 360px}.jmq .mq-dk{--z:clamp(240px,30vw,320px)}}
@media(max-width:900px){.jmq .mq-st{grid-template-columns:minmax(0,1fr);min-height:0}.jmq .mq-dk{--z:min(300px,72vw)}.jmq .mq-if{max-height:none}.jmq .mq-q,.jmq .mq-a1{flex-wrap:wrap}.jmq .mq-pd{grid-template-columns:minmax(0,1fr)}}
@media(max-width:760px){.jmq h3{font-size:20px}.jmq .mq-q{gap:9px;flex-direction:column;align-items:flex-start}.jmq .mq-sw{margin-right:-16px;max-width:calc(100% + 16px);border-radius:19px 0 0 19px}.jmq .mq-sg{margin-right:0;min-width:max-content}
.jmq .mq-dk{--z:min(270px,68vw);height:calc(var(--z) + 104px);margin:0 -16px}.jmq .mq-tx{top:calc(var(--z) + 18px);left:62px;right:62px}.jmq .mq-tx h4{font-size:25px}.jmq .mq-tx p{font-size:13.5px;white-space:normal}.jmq .mq-ar.l{left:14px}.jmq .mq-ar.r{right:14px}.jmq .mq-ar{top:calc(var(--z) + 22px)}.jmq .mq-st{gap:10px}.jmq .mq-if{border-radius:22px;padding-top:16px}.jmq .mq-if>.mq-d{padding:0 16px 12px}.jmq .mq-if>.mq-bs{padding:12px 16px 0}
.jmq .mq-sh{flex-direction:column;align-items:flex-start;gap:9px}.jmq .mq-ts{display:flex;overflow-x:auto;margin:0 -16px;padding:3px 16px;scrollbar-width:none;scroll-snap-type:x proximity;scroll-padding:16px}.jmq .mq-ts::-webkit-scrollbar{display:none}.jmq .mq-t{flex:0 0 288px;scroll-snap-align:start;height:96px}.jmq .mq-t>.mq-im{width:86px}
.jmq .mq-flat,.jmq .mq-flat:has(.mq-rt){flex-direction:column;align-items:stretch;padding:14px 10px 18px}.jmq .mq-flat .mq-rw{flex:none;width:210px;margin:0 auto}.jmq .mq-rw .mq-nb b{font-size:26px;overflow:visible}.jmq .mq-flat .mq-gd{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 2px}.jmq .mq-gd .mq-nb b{font-size:11.5px;letter-spacing:-.6px}.jmq .mq-gd .mq-ck{width:23px;height:23px;right:0;top:0}.jmq .mq-pd{display:none}
.jmq .mq-a1{gap:9px}.jmq .mq-fd{width:100%;margin:0}.jmq .mq-a1 .mq-sw{margin:0 0 0 auto;border-radius:19px;max-width:none}.jmq .mq-gl{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.jmq .mq-cb b{font-size:11.5px;letter-spacing:-.6px}.jmq .mq-c{contain-intrinsic-size:auto 145px}.jmq .mq-gd .mq-nb b.mq-lg{font-size:10px;letter-spacing:-.9px}.jmq .mq-cb b.mq-lg{font-size:10.5px;letter-spacing:-.8px}
.jmq .mq-dlg{inset:auto 0 0 0;width:100vw;height:auto;max-height:90dvh;border-radius:26px 26px 0 0}.jmq .mq-dlg[open]{animation-name:mtB}.jmq .mq-dlg.out{transform:translateY(100%)}@keyframes mtB{from{transform:translateY(100%)}}.jmq .mq-dh{left:auto;right:14px}.jmq .mq-dh [data-x]{order:0}.jmq .mq-db{height:auto;max-height:90dvh;padding:16px 18px 24px}.jmq .mq-dp .mq-im{width:206px;margin-top:6px}.jmq .mq-db h4{font-size:24px}}
@media(prefers-reduced-motion:reduce){.jmq *,.jmq .mq-dlg::backdrop{transition:none!important;animation:none!important}}
@media(prefers-color-scheme:dark){${DP(':root:not([data-theme=light])')}}${DP(':root[data-theme=dark]')}
`; document.head.appendChild(css);
  }
  window.JamBookMount = { mount, unmount, refresh, openId: i => { if (root && BY[i]) sheet(+i); } };
})();
