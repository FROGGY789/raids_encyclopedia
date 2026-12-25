/* tribe.js — 🤝 우호부족 (퀘스트 → 우호부족 탭)
 *
 * 화면: 확장팩 탭 → 맨 위 맹우 퀘스트 한 번(없는 확장팩은 칸 없음) → 큰 사진 카드 → 누르면 그 줄 아래가 펼쳐짐
 *   펼친 칸 = 우호도 단계 막대(직접 누름 · 지금 단계를 다시 누르면 한 단계 내려감) · 다음에 열리는 템 · 지금 살 수 있는 템 · 지도 핀 · 좌표
 *   작은 단추 뒤에 둔 것: 찾기(글 · 상태 거르기) · 교환품 모아 보기 · 먼저 끝낼 퀘스트 · 단계 퀘스트 보상 · 반복 퀘스트 보상 · 업적과 칭호 · 맹우 퀘스트 조건과 보상
 *
 * 데이터 (탭을 처음 열 때 받음)
 *   data/tribe/tribe.json (tools/tribe-build.js — 한섭 게임 데이터)
 *     X = 확장팩 이름 · R = 우호도 단계 [{id, n, a, q(그 단계에서 채우는 우호도)}] · G = 길 {n, ic} · U = 아이템 분류 이름 · I = 아이템 표 {id: [이름, 아이콘, 종류, U 번호]}
 *       종류: m 탈것 · p 꼬마 친구 · o 오케스트리온 · pt 초상화 · em 감정 표현 · fa 패션 소품 · tt 카드 · d 염료 · e 장비 · mt 마테리아 · h 가구 · t 재료
 *     A = 외전(맹우) 퀘스트 줄 [{g(일지 묶음 이름), x(확장팩), lv, tr[부족 id], q[{id, n, at, gc(1 = 서로 잠긴 첫 퀘스트), g 길, it[[아이템, 개수]], op, em{n, ic}, ach[{n, ti[칭호]}]}]}]
 *     T = 부족 [{id, n(공식 이름), s(짧은 이름), x(확장팩), cur{id,n,ic}, al(A 번호), first{n,lv,cj,at{npc,z,x,y,map,sf}}, pre[선행 퀘스트 · msq = 메인 퀘스트],
 *          st[{id,n,rk(받는 단계),to(끝낸 뒤 단계), g, it, op, em}] 우호도 퀘스트, ach[{rk, n, ti}] 단계 업적, dn 반복 퀘스트 수, cj[클래스], dg 반복 퀘스트 받는 곳, dgl[길 작은 값, 큰 값],
 *          dq[{r[단계 처음, 끝], rep[우호도], cur[화폐], cb[지금 단계별 화폐], tm[석판, 개수], it[{i | u+ic, c, k(1 = 일부 퀘스트만), w(클래스 묶음)}], op{u, k, c, m, n}}] 반복 퀘스트 보상, v[교환 상인]}]
 *   data/tribe/steps.json · look.json (tools/tribe-steps-build.py — 단계마다 열리는 상점템 · 룩템 사진 · 외전 조건 · 모양은 그 파일 머리말)
 *   그림: assets/tribe/<부족 id>.webp · assets/tribe/look/<사진 번호>.webp · a<템 번호>.webp (바탕 없는 도감 그림) · s<번호>.webp (한 벌로 입은 모습) — 보일 때 받음
 *
 * 저장: localStorage 'jamkeon.tribe' = { v: 2, r: { 부족 id: 단계 번호 } } (단계 번호는 steps.json 의 all · 없으면 시작 전)
 *   예전 모양 { p: { 부족 id: 1(진행 중) | 2(완료) } } 은 읽을 때 옮김: 진행 중 → 첫 단계 · 완료 → 마지막 단계
 *   로그인하면 계정에도 (book.js 의 JamBookSync · 묶음 tr = 부족 id × 16 + 단계 번호 · 권한 book.sync) · 워커가 옛것이거나 권한이 없으면 이 브라우저에만
 * 권한: quest.tribe (보기)
 * 바로 가기: window.JamOpenAt = { k: 'quest', tab: 'tribe', tribe: 부족 id } + 'jam:openat'
 *
 *   window.JamTribe.mount(el) · unmount() · load() · _data()
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const IC = n => { if (!n) return ''; const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const LOOK = n => `./assets/tribe/look/${n}.webp`;
  const KEY = 'jamkeon.tribe', EXS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const KN = { m: '탈것', p: '꼬마 친구', o: '오케스트리온', pt: '초상화', em: '감정 표현', fa: '패션 소품', tt: '카드', d: '염료', h: '가구', e: '장비', mt: '마테리아', t: '재료' };
  const KCH = [['all', '전체'], ['m', '탈것'], ['p', '꼬마 친구'], ['e', '장비'], ['h', '가구'], ['o', '오케스트리온'], ['pt', '초상화'], ['d', '염료'], ['mt', '마테리아'], ['t', '재료'], ['etc', '그 밖']];
  const KMAIN = new Set(KCH.map(k => k[0])), kindOk = (o, k) => k === 'all' || (k === 'etc' ? !KMAIN.has(o.k) : o.k === k);
  const STF = [['all', '모든 상태'], ['ing', '진행 중'], ['full', '다 채움'], ['none', '시작 전']];
  const LOOKK = new Set(['m', 'p', 'fa', 'e']); // 외형이 있는 것
  // 한 벌로 입은 모습 {대표 템: [이름, 템 번호 …]}
  const SETS = { 15453: ['바누바누 군두', 15452, 15453, 15454, 15455, 15456], 17487: ['바누바누 준두', 17486, 17487, 17488, 17489, 17618], 15458: ['그나스', 15457, 15458, 15459, 15460, 15461] };
  const SETOF = {}; Object.entries(SETS).forEach(([k, v]) => v.slice(1).forEach(i => { SETOF[i] = +k; }));
  const CHUNK = 80, GEARMAX = 6, TILEMAX = 8, TILEALL = 12;
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Number(n || 0).toLocaleString('ko-KR');
  const rng = a => !a ? '' : a[0] === a[1] ? fmt(a[0]) : fmt(a[0]) + '~' + fmt(a[1]);
  const norm = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  const jo = (w, a, b) => { const c = String(w || '').charCodeAt(String(w || '').length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };

  let D = null, SP = null, LK = null, dP = null, dErr = null, root = null, body = null, io = null, qT = 0, rzT = 0, SY = null;
  let ART = new Set(), PET = {}, R = {}; // R = { 부족 id: 단계 번호 }
  const S = { view: 'tribe', x: 0, open: null, find: false, q: '', st: 'all', kind: 'all', rx: -1 };
  const $ = (s, r) => (r || body).querySelector(s), $$ = (s, r) => [...(r || body).querySelectorAll(s)];

  /* ---------- 데이터 ---------- */
  const T = id => D.T.find(t => t.id === id), chain = x => D.A.find(a => a.x === x);
  const rk = (t, r) => (t.x > 0 ? SP.RA : SP.R)[r] || '';
  const itm = id => { const a = D.I[id] || SP.I[id] || ['', 0, '', -1]; return { i: +id, n: a[0], ic: a[1], k: a[2] || '', u: typeof a[3] === 'number' ? D.U[a[3]] || '' : a[3] || '' }; };
  function load() {
    if (D) return Promise.resolve(D);
    const get = f => fetch(`./data/tribe/${f}.json?v=${VER}`).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    return dP || (dP = Promise.all([get('tribe'), get('steps'), get('look')]).then(([d, s, l]) => { SP = s; LK = l.it; ART = new Set(l.a); PET = l.c; prep(d); D = d; dErr = null; return d; }).catch(e => { dErr = e; dP = null; throw e; }));
  }
  function prep(d) {
    D = d; const pl = (w, a) => { if (a) w.push(a.npc, a.z, a.r, a.sub); };
    const once = (w, o) => { (o.it || []).concat(o.op || []).forEach(x => w.push(itm(x[0]).n)); if (o.em) w.push(o.em.n); (o.ach || []).forEach(a => w.push(a.n, ...(a.ti || []))); };
    d.A.forEach((L, i) => { const w = [L.g, L.c]; L.q.forEach(q => { w.push(q.n); pl(w, q.at); once(w, q); }); L._q = norm(w.filter(Boolean).join('|')); L.need = SP.A[i].need; L.msq = SP.A[i].msq; });
    d.T.forEach(t => {
      const s = SP.T[t.id], w = [t.n, t.cur && t.cur.n, EXS[t.x]]; t.all = s.all; t.top = s.all[s.all.length - 1];
      const mk = (z, r) => { const o = itm(z[0]); o.t = t; o.rk = r; o.b = z[1]; o.c = z[2]; o.need = z[3] || ''; o._q = norm([o.n, o.u, KN[o.k], o.need, r ? rk(t, r) : '', t.s, ...o.c.map(c => c[1].map(v => SP.C[v[0]][0]).join('|'))].join('|')); w.push(o.n); return o; };
      const pri = o => o.k === 'm' ? 0 : o.k === 'p' ? 1 : o.k === 'fa' ? 2 : o.k === 'e' ? 3 : 4;
      const ord = a => a.map((o, i) => [o, i]).sort((x, y) => pri(x[0]) - pri(y[0]) || x[1] - y[1]).map(x => x[0]);
      t.g = {}; s.s.forEach(([r, a]) => { t.g[r] = ord(a.map(z => mk(z, r))); }); t.x0 = (s.x || []).map(z => mk(z, 0));
      t.items = [].concat(...t.all.map(r => t.g[r] || []), t.x0);
      if (t.first) { w.push(t.first.n); pl(w, t.first.at); }
      (t.pre || []).forEach(p => { w.push(p.n); pl(w, p.at); }); (t.st || []).forEach(q => { w.push(q.n); once(w, q); }); (t.ach || []).forEach(a => w.push(a.n, ...(a.ti || [])));
      (t.dq || []).forEach(q => { if (q.tm) w.push(itm(q.tm[0]).n); (q.it || []).forEach(x => w.push(x.i ? itm(x.i).n : x.u)); }); pl(w, t.dg); (t.v || []).forEach(v => pl(w, v)); w.push(...(t.cj || []));
      t._q = norm(w.filter(Boolean).join('|'));
    });
  }

  /* ---------- 저장 ---------- */
  // 그 부족에 있는 단계로 맞추기 (없는 번호면 바로 아래 단계)
  const fit = (t, r) => { let v = 0; t.all.forEach(x => { if (x <= r) v = x; }); return v; };
  function readR() {
    let o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const n = {}, src = o && typeof o === 'object' ? o : {};
    if (src.v === 2 && src.r && typeof src.r === 'object') D.T.forEach(t => { const v = fit(t, +src.r[t.id] || 0); if (v) n[t.id] = v; });
    else if (src.p && typeof src.p === 'object') { D.T.forEach(t => { const v = src.p[t.id]; if (v === 1) n[t.id] = t.all[0]; else if (v === 2) n[t.id] = t.top; }); R = n; write(); return; }
    R = n;
  }
  function write() { try { localStorage.setItem(KEY, JSON.stringify({ v: 2, r: R })); } catch (e) {} }
  function save() { write(); if (SY) SY.save(); }
  const cur = t => R[t.id] || 0, stOf = t => { const c = cur(t); return !c ? 'none' : c === t.top ? 'full' : 'ing'; };
  const first = x => (D.T.find(t => t.x === x) || {}).id || 0;
  function setRank(t, r) { const o = cur(t), i = t.all.indexOf(r), v = o === r ? (i ? t.all[i - 1] : 0) : r; if (v) R[t.id] = v; else delete R[t.id]; save(); }
  let bkP = null; const book = () => window.JamMapZoom && window.JamBookSync ? Promise.resolve() : bkP || (bkP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book.js?v=' + VER; s.onload = ok; s.onerror = () => { bkP = null; no(new Error('book')); }; document.head.appendChild(s); }));
  const svText = () => { const s = SY && SY.state(); return s === 'ok' ? '내 계정에 저장돼요' : s === 'wt' ? '계정에 저장하는 중이에요' : '이 브라우저에만 저장돼요'; };
  function badge() { const e = body && $('[data-sv]'); if (e) e.textContent = svText(); }
  function syncOn() {
    if (SY || !window.JamBookSync) return;
    SY = window.JamBookSync('tribe', ['tr'], () => ({ tr: Object.entries(R).map(([i, r]) => i * 16 + r) }), o => {
      const n = {}; (o.tr || []).forEach(v => { const t = T(v >> 4); if (t) { const r = fit(t, v & 15); if (r > (n[t.id] || 0)) n[t.id] = r; } });
      R = n; write(); if (body) draw();
    }, badge); badge();
  }

  /* ---------- 단계 막대 (연두 → 짙은 초록) ---------- */
  const G4 = [[214, 238, 170], [134, 204, 110], [63, 160, 86], [22, 112, 62]];
  const mix = p => { p = Math.max(0, Math.min(1, p)) * 3; const i = Math.min(2, Math.floor(p)), f = p - i; return G4[i].map((v, k) => Math.round(v + (G4[i + 1][k] - v) * f)).join(','); };
  const tint = t => { const i = t.all.indexOf(cur(t)); return i < 0 ? '' : `rgba(${mix((i + .7) / t.all.length)},.42)`; };
  function bar(t) {
    const s = t.all, c = cur(t), n = s.length;
    return `<div class="rb${n > 7 ? ' nine' : ''}${c === t.top ? ' full' : ''}" role="group" aria-label="${esc(t.s)} 우호도 단계">${s.map((r, i) => `<button type="button" data-rk="${t.id}:${r}" class="${r <= c ? 'f' : ''}${r === c ? ' tcur' : ''}" aria-pressed="${r === c}" style="--g:linear-gradient(90deg,rgb(${mix(i / n)}),rgb(${mix((i + 1) / n)}));--t:${i / n < .5 ? '#23471c' : '#fff'}"><span>${esc(rk(t, r))}</span></button>`).join('')}</div>`;
  }
  const mini = t => { const s = t.all, c = cur(t); return `<span class="rm">${s.map((r, i) => `<i${r <= c ? ` class="f" style="background:rgb(${mix((i + .5) / s.length)})"` : ''}></i>`).join('')}</span>`; };
  const rname = t => cur(t) ? rk(t, cur(t)) : '시작 전';
  function next(t) {
    const s = t.all, c = cur(t), to = s[s.indexOf(c) + 1]; if (!to) return `<b>${esc(rk(t, c))}</b>까지 다 채웠어요`;
    const nm = `<b>${esc(rk(t, to))}</b>`; if (!c) return `첫 퀘스트를 끝내면 ${nm}`;
    const q = (t.st || []).find(z => z.to === to); if (!q) return `다음 ${nm} · <button type="button" class="lnk" data-chain>맹우 퀘스트</button>를 끝내면 돼요`;
    const F = D.R.find(x => x.id === c);
    return `다음 ${nm}${F && F.q ? ` · 우호도 <b class="num">${fmt(F.q)}</b> 채우고` : ' ·'} 「${esc(q.n)}」`;
  }

  /* ---------- 템 ---------- */
  let IL = []; // 누르면 크게 볼 템 (그릴 때마다 새로)
  const reg = o => { const k = IL.indexOf(o); return k < 0 ? IL.push(o) - 1 : k; };
  const pic = o => LK[o.i] || 0, isLook = o => LOOKK.has(o.k) && LK[o.i] != null;
  const kd = o => o.k === 'e' ? o.u.replace(' 방어구', '') : KN[o.k] || o.u;
  const coin = v => { const c = SP.C[v[0]]; return `<img src="${IC(c[1])}" alt="${esc(c[0])}" title="${esc(c[0])}" loading="lazy" width="17" height="17">${fmt(v[1])}`; };
  const price = o => `<span class="pr">${o.c.map(c => c[1].map(coin).join('<em>+</em>') + (c[0] > 1 ? `<em>(${c[0]}개)</em>` : '')).join('<em>또는</em>')}</span>`;
  const phot = o => ART.has(o.i) ? `<span class="ph"><img src="${LOOK('a' + o.i)}" alt="${esc(o.n)}" loading="lazy" decoding="async"></span>`
    : pic(o) ? `<span class="ph tg1${o.k === 'e' ? '' : ' v'}"><img src="${LOOK(pic(o))}" alt="${esc(o.n)}" loading="lazy" decoding="async"></span>`
      : `<span class="ph no"><img src="${IC(o.ic)}" alt="" loading="lazy" decoding="async"><small>외형 그림 없음</small></span>`;
  const tile = (o, sub) => `<button type="button" class="tlk" data-it="${reg(o)}">${phot(o)}<span class="n" title="${esc(o.n)}">${esc(o.n)}</span><span class="ln"><span class="kd">${esc(kd(o))}</span>${price(o)}</span>${sub ? `<span class="ln"><span class="kd">${sub}</span></span>` : ''}</button>`;
  const setTile = k => `<button type="button" class="tlk" data-set="${k}"><span class="ph s"><img src="${LOOK('s' + k)}" alt="${SETS[k][0]} 한 벌로 입은 모습" loading="lazy" decoding="async"></span><span class="n">${SETS[k][0]} 한 벌</span><span class="ln"><span class="kd">${SETS[k].length - 1}부위를 다 입은 모습</span></span></button>`;
  // 한 단계의 템 나누기: 사진 칸(look) · 장비가 많으면 한 묶음(gear) · 나머지(rest)
  function split(a) {
    const g = a.filter(o => o.k === 'e' && isLook(o)), many = g.length > GEARMAX, look = a.filter(o => isLook(o) && !(many && o.k === 'e')), sets = [...new Set(look.map(o => SETOF[o.i]).filter(Boolean))];
    const h = look.filter(o => !SETOF[o.i]).map(o => tile(o)).concat(...sets.map(k => [setTile(k), ...look.filter(o => SETOF[o.i] === k).map(o => tile(o))]));
    return { h, look, gear: many ? g : [], rest: a.filter(o => !isLook(o)) };
  }
  const bagName = a => { const u = {}; a.forEach(o => { const n = { t: '재료', h: '가구', d: '염료', mt: '마테리아', o: '악보', pt: '초상화' }[o.k] || '그 밖'; u[n] = (u[n] || 0) + 1; }); const e = Object.entries(u).filter(x => x[0] !== '그 밖').sort((x, y) => y[1] - x[1]); const top = e.slice(0, 2), left = a.length - top.reduce((s, x) => s + x[1], 0); if (left) top.push(['그 밖', left]); return top.map(([n, c]) => `${n} ${c}`).join(' · '); };
  let BG = []; const bag = (a, title, label) => { if (!a.length) return ''; BG.push({ a, title }); return `<button type="button" class="bag" data-bag="${BG.length - 1}"><span class="is">${a.slice(0, 4).map(o => `<img src="${IC(o.ic)}" alt="" loading="lazy" width="30" height="30">`).join('')}</span><span class="tx">${label || bagName(a)}</span></button>`; };
  const bags = (s, title) => { const h = bag(s.gear, '장비 · ' + title, `장비 ${s.gear.length}`) + bag(s.rest, title); return h ? `<div class="bgs">${h}</div>` : ''; };

  /* ---------- 곳 · 지도 ---------- */
  let PL = []; const place = (a, w, nm) => { PL.push([a, w]); return `<button type="button" class="tpl" data-pl="${PL.length - 1}"><b>${esc(a.npc)}</b><span>${esc(nm || a.z)}</span><i>${a.x.toFixed(1)}, ${a.y.toFixed(1)}</i></button>`; };
  const px = (v, sf) => (v - 1) * sf / 100 / 41;
  let mapN = 0;
  function map(pts, ar, z) { // pts [{a, l}] · 가까운 핀은 하나로 · 휠 확대와 끌기는 book.js 의 JamMapZoom
    const m = pts[0].a, sf = m.sf || 100, P = [];
    pts.forEach(p => { const x = px(p.a.x, sf), y = px(p.a.y, sf), q = P.find(o => Math.hypot(o.x - x, o.y - y) < .05); if (q) q.l += ' · ' + p.l; else P.push({ x, y, l: p.l }); });
    const mm = k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))], [xa, xb] = mm('x'), [ya, yb] = mm('y'); z = Math.max(1, Math.min(z, .66 / (xb - xa || 1e-9), .6 / ar / (yb - ya || 1e-9))); // 핀이 모두 들어오게
    const cx = (xa + xb) / 2, cy = (ya + yb) / 2, L = Math.min(0, Math.max(1 - z, .5 - cx * z)), h = z * ar, Tp = Math.min(0, Math.max(1 - h, .55 - cy * h));
    const v = [-L / z, -Tp / h, 1 / z, 1 / h].map(n => (n * 100).toFixed(3)).join();
    return `<div class="mp jmz" data-m="${esc(m.map)}" data-k="tribe${++mapN}" data-v="${v}" style="aspect-ratio:${ar}"><div class="jmz-l" style="--z:1"><img src="${MAPURL(m.map)}" alt="${esc(m.z)} 지도" decoding="async" loading="lazy" draggable="false" style="width:${z * 100}%;left:${L * 100}%;top:${Tp * 100}%">${P.map(p => `<span class="pin" data-l="${esc(p.l)}" style="left:${((L + p.x * z) * 100).toFixed(2)}%;top:${((Tp + p.y * h) * 100).toFixed(2)}%"><b>${esc(p.l)}</b></span>`).join('')}</div><button type="button" class="jmz-0">원래 크기</button></div>`;
  }
  const zoomOn = el => { book().then(() => { if (el && window.JamMapZoom) window.JamMapZoom.on(el); }, () => {}); };

  // 카드 안 지도가 옆에 있으면 창을 띄우지 않고 그 칸 안에서만 움직임 (다른 지역이면 칸 크기는 그대로, 그림만 그 지역 지도로)
  function panTo(b, a, w) {
    const sec = b.closest('.ps1'); let m = sec && sec.querySelector('.mp'); if (!m) return false;
    if (m.dataset.m !== a.map) { const S = [...sec.querySelectorAll('[data-pl]')].map(e => PL[+e.dataset.pl]).filter(p => p[0].map === a.map), t = document.createElement('template'); t.innerHTML = map(S.map(([a, l]) => ({ a, l })), 1.4, 1.7); const n = t.content.firstElementChild; m.replaceWith(n); m = n; if (!matchMedia('(prefers-reduced-motion:reduce)').matches) m.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); }
    const P = [...m.querySelectorAll('.pin')], q = P.find(p => p.dataset.l.split(' · ').includes(w)) || P[0]; P.forEach(p => p.classList.toggle('on', p === q)); sec.querySelectorAll('[data-pl]').forEach(e => e.classList.toggle('on', e === b));
    book().then(() => { if (q && m.isConnected && window.JamMapZoom.to) window.JamMapZoom.to(m, parseFloat(q.style.left), parseFloat(q.style.top), 1.25); }, () => {}); return true;
  }

  /* ---------- 창 ---------- */
  let dlg = null, dIn = null;
  let BK = null; // 창 안의 목록에서 템을 눌렀을 때 돌아갈 목록 [내용, 굴린 자리]
  function show(h, s, b, sub) {
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'jtb jtb-d'; dIn = document.createElement('div'); dIn.className = 'dw'; dlg.appendChild(dIn); document.body.appendChild(dlg);
      dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-x]')) { dlg.close(); return; }
        if (e.target.closest('[data-bk]') && BK) { const k = BK; BK = null; dIn.innerHTML = k[0]; dIn.querySelector('.db').scrollTop = k[1]; paintImg(dIn); return; } onClick(e); });
      zoomOn(dIn);
    }
    const p = dIn.querySelector('.db'); BK = sub && dlg.open && p ? BK || [dIn.innerHTML, p.scrollTop] : null;
    dIn.innerHTML = `<div class="dh${BK ? ' hb' : ''}">${BK ? '<button type="button" class="bk" aria-label="목록으로" data-bk><i class="chv"></i></button>' : ''}<h3>${h}</h3><span>${s || ''}</span><button type="button" aria-label="닫기" data-x></button></div><div class="db">${b}</div>`; if (!dlg.open) dlg.showModal(); dIn.querySelector('.db').scrollTop = 0; paintImg(dIn);
  }
  function itemDlg(o) {
    const p = pic(o), src = p ? LOOK(p) : ART.has(o.i) ? LOOK('a' + o.i) : '';
    show(esc(o.n), '', `${src ? `<img class="bigp" src="${src}" alt="${esc(o.n)}">` : `<div class="bno"><img src="${IC(o.ic)}" alt="" width="80" height="80">${LOOKK.has(o.k) ? '<p>외형 그림 없음</p>' : ''}</div>`}
      <p class="cap"><span class="kd">${esc(kd(o))}</span>${o.t ? `<span>${esc(o.t.s)}${o.rk ? ' · ' + esc(rk(o.t, o.rk)) : ''}</span>` : ''}${o.c ? price(o) : ''}</p>${o.need ? `<p class="cap">「${esc(o.need)}」 퀘스트를 끝내야 살 수 있어요</p>` : ''}`, true);
  }
  const rowLi = (o, tr) => `<li${tr ? ' class="w"' : ''}><button type="button" class="tb" data-it="${reg(o)}" aria-label="${esc(o.n)} 크게 보기">${pic(o) || ART.has(o.i) ? `<img class="tth ph2" src="${LOOK(ART.has(o.i) ? 'a' + o.i : pic(o))}" alt="" loading="lazy" decoding="async">` : `<img class="tth" src="${IC(o.ic)}" alt="" loading="lazy" decoding="async">`}</button><span class="tnm"><b title="${esc(o.n)}">${esc(o.n)}</b>${tr ? `<small>${esc(o.t.s)} · ${o.rk ? esc(rk(o.t, o.rk)) : '단계 모름'}</small>` : o.need ? `<small>「${esc(o.need)}」 완료 후</small>` : ''}</span>${price(o)}</li>`;
  function bagDlg(g) { const gear = g.a.every(isLook); show(esc(g.title), `${g.a.length}가지`, gear ? `<div class="gr dg">${g.a.map(o => tile(o)).join('')}</div>` : `<ul class="il">${g.a.map(o => rowLi(o)).join('')}</ul>`); }
  // 한 번만 받는 보상
  const once = q => [...(q.it || []).map(x => `${esc(itm(x[0]).n)}${x[1] > 1 ? ` ${fmt(x[1])}개` : ''}`), q.op ? `고르는 보상 ${q.op.length}가지` : '', q.em ? `감정 표현 「${esc(q.em.n)}」` : '', ...(q.ach || []).map(a => `업적 「${esc(a.n)}」${a.ti ? ` · 칭호 「${esc(a.ti.join(' / '))}」` : ''}`)].filter(Boolean).join(' · ');
  const at = a => a ? `${esc(a.npc)}, ${esc(a.z)} ${a.x.toFixed(1)}, ${a.y.toFixed(1)}` : '';
  function preDlg(t) {
    show(esc(t.s), esc(t.n.replace(/^[^:]*:\s*/, '')), `<h4 class="tmh">먼저 끝낼 퀘스트</h4><ul class="ml">${(t.pre || []).slice().reverse().map(p => `<li><b>${esc(p.n)}</b><em>${p.msq ? '메인 퀘스트 · ' : ''}Lv ${p.lv}${p.at ? ' · ' + at(p.at) : ''}</em></li>`).join('')}</ul>
      <h4 class="tmh">단계마다 하는 우호도 퀘스트</h4><ul class="ml">${(t.st || []).map(q => `<li><u>${esc(rk(t, q.to))}</u><b>${esc(q.n)}</b>${once(q) ? `<em>${once(q)}</em>` : ''}</li>`).join('')}</ul>`);
  }
  function dayDlg(t) {
    const li = (t.dq || []).map(d => {
      const a = [];
      if (d.rep) a.push(`우호도 ${rng(d.rep)}`);
      if (d.cur && t.cur) a.push(`${esc(t.cur.n)} ${rng(d.cur)}개`);
      if (d.tm) a.push(`${esc(itm(d.tm[0]).n)} ${fmt(d.tm[1])}개`);
      (d.it || []).forEach(x => { const w = [x.w, x.k ? '일부 퀘스트' : ''].filter(Boolean).join(' · '); a.push(`${esc(x.i ? itm(x.i).n : x.u)} ${rng(x.c)}개${w ? ` (${esc(w)})` : ''}`); });
      if (d.op) a.push(`${esc(d.op.u || '아이템')} ${d.op.k}가지 가운데 하나${d.op.n ? ' (일부 퀘스트)' : ''}`);
      return `<li><u>${esc(rk(t, d.r[0]))}${d.r[1] > d.r[0] ? '~' + esc(rk(t, d.r[1])) : ''}</u><span>${a.map(x => `<i>${x}</i>`).join('')}</span></li>`;
    }).join('');
    const cb = (t.dq || []).filter(d => d.cb).map(d => { const g = []; d.cb.forEach((n, i) => { const l = g[g.length - 1]; if (l && l.n === n) l.b = i + 1; else g.push({ n, a: i + 1, b: i + 1 }); }); return `<p class="tmn">${esc(t.cur ? t.cur.n : '화폐')} 개수는 지금 단계에 따라 달라요: ${g.map(x => `${esc(rk(t, x.a))}${x.b > x.a ? '~' + esc(rk(t, x.b)) : ''} ${x.n}개`).join(' · ')}</p>`; }).join('');
    show(esc(t.s), '반복 퀘스트 보상 · 칭호', `<h4 class="tmh">반복 퀘스트 한 번마다</h4><ul class="ml dr">${li}</ul>${cb}<p class="tmn">${esc((t.cj || []).join(' · '))}${t.dn ? ` · 반복 퀘스트 ${t.dn}가지` : ''}${t.dgl ? ` · ${esc(D.G.n)} ${rng(t.dgl)}` : ''}</p>
      ${(t.ach || []).length ? `<h4 class="tmh">업적 · 칭호</h4><ul class="ml">${t.ach.map(a => `<li><u>${esc(rk(t, a.rk))}</u><b>${esc(a.n)}</b>${a.ti ? `<em>칭호 「${esc(a.ti.join(' / '))}」</em>` : ''}</li>`).join('')}</ul>` : ''}`);
  }
  function chainDlg(L) {
    const gil = L.q.filter(q => !q.gc).reduce((a, q) => a + (q.g || 0), 0) + (L.q.find(q => q.gc) || { g: 0 }).g, rw = L.q.filter(q => once(q));
    show('맹우 퀘스트', esc(L.g), `<h4 class="tmh">받는 조건</h4><ul class="ml">${L.need.map(([i, r]) => { const t = T(i), q = (t.st || []).find(z => z.to === r); return `<li><u>${esc(rk(t, r))}</u><b>${esc(t.s)}</b>${q ? `<em>「${esc(q.n)}」까지 완료</em>` : ''}</li>`; }).join('')}${L.msq ? `<li><u>메인</u><b>${esc(L.msq)}</b></li>` : ''}</ul>
      <h4 class="tmh">한 번만 받는 보상</h4><ul class="ml">${rw.map(q => `<li><b>${esc(q.n)}</b><em>${once(q)}</em></li>`).join('')}${gil ? `<li><b>퀘스트 줄 모두</b><em>${esc(D.G.n)} ${fmt(gil)}</em></li>` : ''}</ul>`);
  }

  /* ---------- 맹우 퀘스트 (확장팩마다 한 번) ---------- */
  // 총사령부마다 다른 첫 퀘스트는 한 칸으로
  function chainSteps(L) { const gc = L.q.filter(q => q.gc), o = []; if (gc.length) o.push({ n: gc[0].n.replace(/\s*\(.*\)$/, ''), alt: gc.map(q => [(q.n.match(/\((.*)\)/) || [])[1] || q.at.z, q.at]) }); L.q.filter(q => !q.gc).forEach(q => o.push({ n: q.n, at: q.at })); return o; }
  function chainHtml(x) {
    const L = chain(x); if (!L) return '';
    const cs = chainSteps(L), get = [].concat(...D.T.filter(t => L.tr.includes(t.id)).map(t => t.g[t.top] || [])).filter(o => !SETOF[o.i] || SETOF[o.i] === o.i), its = get.length ? [] : [].concat(...L.q.map(q => (q.it || []).map(i => itm(i[0]))));
    const th = o => SETOF[o.i] ? `<button type="button" data-set="${o.i}" title="${SETS[o.i][0]} 한 벌"><img src="${LOOK('s' + o.i)}" alt="${SETS[o.i][0]} 한 벌" loading="lazy" decoding="async"></button>` : `<button type="button" data-it="${reg(o)}" title="${esc(o.n)}"><img src="${o.k === 'e' && pic(o) ? LOOK(pic(o)) : IC(PET[o.i] || o.ic)}" alt="${esc(o.n)}" loading="lazy" decoding="async"></button>`;
    return `<section class="ch" data-ch="${x}"><div><h3>맹우 퀘스트</h3><p class="tg1">${esc(L.g)} · Lv ${L.lv}</p><div class="e"><p>${get.length ? '끝내면 살 수 있어요' : '끝내면 받아요'}</p>${(get.length ? get : its).map(th).join('')}</div><button type="button" class="cn" data-cond="${x}">받는 조건 · 보상</button><button type="button" class="tg" data-tg aria-expanded="false">순서 ${cs.length}개 보기<i class="chv"></i></button></div>
      <ol class="tcs${cs.length < 4 ? ' few' : ''}">${cs.map((s, i) => `<li><span class="i">${i + 1}</span><div><h4>${esc(s.n)}</h4>${s.alt ? `<div class="alt">${s.alt.map(([n, a]) => place(a, '1', n)).join('')}</div>` : place(s.at, '여기')}</div></li>`).join('')}</ol></section>`;
  }

  /* ---------- 펼친 칸 ---------- */
  function shop(t) {
    const s = t.all, c = cur(t), i = s.indexOf(c), has = r => (t.g[r] || []).length, nx = s.slice(i + 1).find(has), later = nx ? s.slice(s.indexOf(nx) + 1).filter(has) : [];
    const box = p => p.h.length ? `<div class="gr">${p.h.join('')}</div>` : '';
    const N = nx ? split(t.g[nx]) : null, now = s.slice(0, i + 1).reverse().map(r => split(t.g[r] || [])), nh = [].concat(...now.map(p => p.h)), nAll = [].concat(...now.map(p => p.look));
    const nr = { gear: [].concat(...now.map(p => p.gear)), rest: [].concat(...now.map(p => p.rest)) }, over = nh.length > TILEALL;
    const more = over ? bag(nAll, `지금 살 수 있는 것 · ${t.s}`, `사진 모두 보기 ${nAll.length}`) : '', x0 = bag(t.x0, `단계를 확인하지 못한 것 · ${t.s}`, `단계를 모르는 것 ${t.x0.length}`), rest = bag(nr.gear, `장비 · ${t.s}`, `장비 ${nr.gear.length}`) + bag(nr.rest, `지금 살 수 있는 것 · ${t.s}`) + more + x0;
    return `${N ? `<section class="nxt"><h4>${nx === s[i + 1] ? '다음 ' : ''}<em>${esc(rk(t, nx))}</em>${nx === s[i + 1] ? '에서' : '까지 가면'} 열려요</h4>${box(N)}${bags(N, `${rk(t, nx)} · ${t.s}`)}</section>` : ''}
      <section class="tnow"><h4>지금 살 수 있는 것</h4>${nh.length ? `<div class="gr">${nh.slice(0, over ? TILEMAX : nh.length).join('')}</div>` : ''}${rest ? `<div class="bgs">${rest}</div>` : ''}${c ? '' : '<p class="em0">첫 퀘스트를 끝내면 살 수 있어요</p>'}</section>
      ${later.length ? `<details class="mo"${N && !N.h.length ? ' open' : ''}><summary><i class="chv"></i>그다음 단계도 보기</summary><div class="ps">${later.map(r => { const p = split(t.g[r]); return `<div><h5>${esc(rk(t, r))}</h5>${box(p)}${bags(p, `${rk(t, r)} · ${t.s}`)}</div>`; }).join('')}</div></details>` : ''}`;
  }
  function panel(t) {
    const v = t.v[0], pts = [['시작', t.first.at], ['반복', t.dg], ['상점', v]].filter(p => p[1]), base = (t.dg || t.first.at).map;
    return `<div class="pt"><div class="bw">${bar(t)}</div><p class="nx" data-nx>${next(t)}</p></div>
      <div class="pb"><section class="ps1">${map(pts.filter(p => p[1].map === base).map(([l, a]) => ({ a, l })), 1.4, 1.7)}<ol class="tgo"><li><span class="k">시작</span><div>「${esc(t.first.n)}」 <span class="lv">Lv ${t.first.lv}</span><br>${place(t.first.at, '시작')}</div></li>${t.dg ? `<li><span class="k">반복</span>${place(t.dg, '반복')}</li>` : ''}${v ? `<li><span class="k">상점</span>${place(v, '상점')}</li>` : ''}<li class="tmb"><button type="button" data-pre="${t.id}">먼저 끝낼 퀘스트 ${(t.pre || []).length}개 · 단계 퀘스트 보상</button><button type="button" data-day="${t.id}">반복 퀘스트 보상 · 칭호</button></li></ol></section><div class="sh">${shop(t)}</div></div>`;
  }

  /* ---------- 카드 ---------- */
  const colN = n => innerWidth <= 760 ? 2 : innerWidth <= 1180 ? 3 : Math.max(3, Math.min(5, n));
  const card = t => { const b = tint(t); return `<button type="button" class="tcd${t.id === S.open ? ' on' : ''}" data-t="${t.id}" aria-expanded="${t.id === S.open}"${b ? ` style="--b:${b}"` : ''}><img class="timg" src="./assets/tribe/${t.id}.webp" alt="${esc(t.s)} 생김새" decoding="async"><span class="r"><b>${esc(t.s)}</b><em data-rn>${esc(rname(t))}</em></span><span data-mini>${mini(t)}</span></button>`; };
  const finding = () => S.find && (norm(S.q) || S.st !== 'all');
  function list() {
    IL = []; BG = []; PL = [];
    const q = norm(S.q), fd = finding(), grid = L => `<div class="gd" style="--n:${colN(L.length)}" data-n="${L.length}">${L.map(card).join('')}</div>`;
    if (!fd) return chainHtml(S.x) + grid(D.T.filter(t => t.x === S.x));
    const hit = q ? [].concat(...D.T.map(t => t.items)).filter(o => o._q.includes(q)).length : 0;
    const h = EXS.map((n, x) => { const L = D.T.filter(t => t.x === x && (S.st === 'all' || stOf(t) === S.st) && (!q || t._q.includes(q))), A = chain(x), c = q && S.st === 'all' && A && A._q.includes(q) ? chainHtml(x) : ''; return L.length || c ? `<section class="fg"><h3>${n}</h3>${c}${L.length ? grid(L) : ''}</section>` : ''; }).join('');
    return `${hit ? `<button type="button" class="hit" data-rwq>교환품에서도 ${hit}개 찾았어요 · 모아 보기</button>` : ''}${h || '<p class="tnone">조건에 맞는 부족이 없어요</p>'}`;
  }
  // 펼친 칸을 고른 카드 줄 바로 아래로
  function putPanel() {
    $$('.pn').forEach(e => e.remove()); $$('.tcd').forEach(b => { const on = +b.dataset.t === S.open; b.classList.toggle('on', on); b.setAttribute('aria-expanded', on); });
    const c = S.open && $(`.tcd[data-t="${S.open}"]`); if (!c) return;
    const g = c.parentNode, L = $$('.tcd', g), n = colN(L.length), i = L.indexOf(c), e = L[Math.min(L.length, (Math.floor(i / n) + 1) * n) - 1], p = document.createElement('article');
    p.className = 'pn'; p.style.setProperty('--ax', (i % n + .5) / n * 100 + '%'); p.innerHTML = panel(T(S.open)); e.after(p); paintImg(p);
  }

  /* ---------- 교환품 모아 보기 ---------- */
  let RL = [], RN = 0;
  function rwList() {
    IL = []; BG = []; PL = []; const q = norm(S.q); RN = 0;
    RL = [].concat(...D.T.filter(t => (S.rx < 0 || t.x === S.rx) && (S.st === 'all' || stOf(t) === S.st)).map(t => t.items)).filter(o => kindOk(o, S.kind) && (!q || o._q.includes(q)));
    return RL.length ? '<ul class="il tall" data-all></ul><p class="tnone" data-end></p>' : '<p class="tnone">조건에 맞는 교환품이 없어요</p>';
  }
  function rwMore() {
    const b = $('[data-all]'); if (!b || RN >= RL.length) return; const n = Math.min(RL.length, RN + CHUNK);
    b.insertAdjacentHTML('beforeend', RL.slice(RN, n).map(o => rowLi(o, 1)).join('')); RN = n; paintImg(b); $('[data-end]').textContent = RN < RL.length ? `${RN} / ${RL.length}` : `모두 ${RL.length}개`;
  }
  function rwWire() { if (io) { io.disconnect(); io = null; } rwMore(); const e = $('[data-end]'); if (!e) return; io = new IntersectionObserver(a => { if (a.some(x => x.isIntersecting)) rwMore(); }, { rootMargin: '700px 0px' }); io.observe(e); }

  /* ---------- 그리기 ---------- */
  // 고른 칸으로 미끄러지는 바탕 · 밑줄
  const SL = {};
  function slide(still) {
    $$('.sl').forEach(g => {
      const b = g.querySelector('.on'), k = g.querySelector(':scope>.tind'); if (!k) return; if (!b) { k.style.opacity = 0; return; }
      const to = [b.offsetLeft, b.offsetWidth], fr = SL[g.dataset.sl], put = p => { k.style.transform = `translateX(${p[0]}px)`; k.style.width = p[1] + 'px'; }; k.style.opacity = '';
      if (!still && fr && fr.join() !== to.join() && !RM()) { k.style.transition = 'none'; put(fr); void k.offsetWidth; k.style.transition = ''; put(to); } else if (!k.style.width || still) { k.style.transition = 'none'; put(to); void k.offsetWidth; k.style.transition = ''; } else put(to);
      SL[g.dataset.sl] = to;
    });
  }
  const FIND = '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.6 10.6 14 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function head() {
    const rw = S.view === 'rw', on = i => rw ? S.rx === i : !finding() && S.x === i, tabs = (rw ? [[-1, '전체']] : []).concat(EXS.map((n, i) => [i, n]));
    return `<header class="top"><h2>우호부족</h2><nav class="xt sl" data-sl="${rw ? 'rx' : 'x'}" aria-label="확장팩">${tabs.map(([i, n]) => `<button type="button" data-xp="${i}" class="${on(i) ? 'on' : ''}" aria-pressed="${on(i)}">${n}</button>`).join('')}<i class="tind"></i></nav>
      <div class="ttl"><button type="button" data-find aria-expanded="${rw || S.find}" class="${S.find && !rw ? 'on' : ''}"${rw ? ' hidden' : ''}>${FIND}찾기</button><button type="button" data-view class="${rw ? 'on' : ''}">${rw ? '부족 카드로 보기' : '교환품 모아 보기'}</button></div></header>
      ${rw || S.find ? `<div class="fd"><input type="search" data-q placeholder="${rw ? '템 이름 · 종류 · 부족' : '부족 · 퀘스트 · 사람 · 지역 · 템'}" value="${esc(S.q)}" aria-label="찾기"><div class="sg sl" data-sl="st" role="group" aria-label="상태">${STF.map(([k, n]) => `<button type="button" data-st="${k}" class="${S.st === k ? 'on' : ''}" aria-pressed="${S.st === k}">${n}<small>${k === 'all' ? D.T.length : D.T.filter(t => stOf(t) === k).length}</small></button>`).join('')}<i class="tind"></i></div></div>` : ''}
      ${rw ? `<div class="sgw"><div class="sg sl" data-sl="kd" role="group" aria-label="종류">${KCH.map(([k, n]) => `<button type="button" data-kd="${k}" class="${S.kind === k ? 'on' : ''}" aria-pressed="${S.kind === k}">${n}</button>`).join('')}<i class="tind"></i></div></div>` : ''}`;
  }
  function paintImg(r) { $$('img', r).forEach(i => { if (!i._e) { i._e = 1; i.addEventListener('error', () => { i.style.visibility = 'hidden'; }, { once: true }); } }); }
  function drawList() { const e = $('[data-ls]'); if (!e) return draw(); if (io) { io.disconnect(); io = null; } if (S.view === 'rw') { e.innerHTML = rwList(); rwWire(); } else { e.innerHTML = list(); putPanel(); paintImg(e); } }
  function draw() {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? '<p class="tnone">우호부족 정보를 못 불러왔어요 <button type="button" class="lnk" data-re>다시 시도</button></p>' : '<p class="tnone">불러오는 중이에요…</p>'; return; }
    if (S.open == null) S.open = first(S.x);
    body.innerHTML = `<div data-hd>${head()}</div><div data-ls></div><p class="sv2" data-sv>${svText()}</p>`; drawList(); slide();
  }
  function drawHead() { const h = $('[data-hd]'); if (h) { h.innerHTML = head(); slide(); } }
  // 막대 · 카드 색만 바꿔서 부드럽게 채움
  function paint(t) {
    const c = cur(t), s = t.all, k = $(`.tcd[data-t="${t.id}"]`), b = tint(t);
    $$(`.rb button[data-rk^="${t.id}:"]`).forEach(x => { const r = +x.dataset.rk.split(':')[1], f = r <= c, was = x.classList.contains('f'); x.style.setProperty('--dl', f && !was ? s.indexOf(r) * .05 + 's' : '0s'); x.classList.toggle('f', f); x.classList.toggle('tcur', r === c); x.setAttribute('aria-pressed', r === c); x.parentNode.classList.toggle('full', c === t.top); });
    if (k) { if (b) k.style.setProperty('--b', b); else k.style.removeProperty('--b'); $('[data-mini]', k).innerHTML = mini(t); $('[data-rn]', k).textContent = rname(t); }
    const n = $('[data-nx]'); if (n) n.innerHTML = next(t); const o = $('.sh'), op = o && $('.mo', o) && $('.mo', o).open; if (o) { const m = o.cloneNode(false); m.innerHTML = shop(t); o.replaceWith(m); const d = $('.mo', m); if (d && op) d.open = true; paintImg(m); }
    if (S.find) drawHeadCounts();
  }
  function drawHeadCounts() { $$('[data-st]').forEach(b => { const k = b.dataset.st, e = b.querySelector('small'); if (e) e.textContent = k === 'all' ? D.T.length : D.T.filter(t => stOf(t) === k).length; }); slide(true); }
  const scr = () => { let e = root; while (e && e !== document.body) { if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e; e = e.parentElement; } return document.scrollingElement; };
  function keepAt(sel, fn) { const a = $(sel), y = a && a.getBoundingClientRect().top; fn(); const b = $(sel); if (a && b) scr().scrollTop += b.getBoundingClientRect().top - y; }

  /* ---------- 누르기 ---------- */
  function onClick(ev) {
    const b = ev.target.closest('button'); if (!b || b.hasAttribute('data-x')) return; const d = b.dataset;
    if (d.re != null) { draw(); start(); }
    else if (d.xp != null) { const i = +d.xp; if (S.view === 'rw') { if (S.rx === i) return; S.rx = i; } else { if (S.x === i && !finding()) return; const f = finding(); S.x = i; S.open = first(i); if (f || S.find) { S.find = false; S.q = ''; S.st = 'all'; drawHead(); } }
      $$('[data-xp]').forEach(x => { const o = +x.dataset.xp === i; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); slide(); drawList(); }
    else if (d.find != null) { S.find = !S.find; if (!S.find) { const f = S.q || S.st !== 'all'; S.q = ''; S.st = 'all'; if (f) { S.open = first(S.x); drawList(); } } drawHead(); const q = $('[data-q]'); if (q) q.focus({ preventScroll: true }); }
    else if (d.view != null) { S.view = S.view === 'rw' ? 'tribe' : 'rw'; if (S.view === 'tribe') { if (!S.open) S.open = first(S.x); S.q = ''; S.st = 'all'; S.find = false; } draw(); }
    else if (d.rwq != null) { S.view = 'rw'; S.rx = -1; S.kind = 'all'; draw(); }
    else if (d.st) { S.st = d.st; $$('[data-st]').forEach(x => { const o = x === b; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); slide(); if (S.view !== 'rw') { const f = finding(); S.open = f ? 0 : first(S.x); $$('[data-xp]').forEach(x => { const o = !f && +x.dataset.xp === S.x; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); slide(); } drawList(); }
    else if (d.kd) { S.kind = d.kd; $$('[data-kd]').forEach(x => { const o = x === b; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); slide(); drawList(); }
    else if (d.tg != null) b.setAttribute('aria-expanded', b.closest('.ch').classList.toggle('op'));
    else if (d.t) { const id = +d.t; S.open = S.open === id ? 0 : id; keepAt(`.cd[data-t="${id}"]`, putPanel); }
    else if (d.rk) { const [i, r] = d.rk.split(':').map(Number), t = T(i); setRank(t, r); paint(t); }
    else if (d.it) itemDlg(IL[+d.it]);
    else if (d.set) show(SETS[d.set][0] + ' 한 벌', '', `<img class="bigp" src="${LOOK('s' + d.set)}" alt="${SETS[d.set][0]} 한 벌로 입은 모습">`);
    else if (d.bag) bagDlg(BG[+d.bag]);
    else if (d.pl) { const [a, w] = PL[+d.pl]; if (panTo(b, a, w)) return; show(esc(a.npc), `${esc(a.z)} <b class="num">${a.x.toFixed(1)}, ${a.y.toFixed(1)}</b>`, map([{ a, l: w === '1' ? '1' : w || '여기' }], 1, 1)); }
    else if (d.pre) preDlg(T(+d.pre));
    else if (d.day) dayDlg(T(+d.day));
    else if (d.cond) chainDlg(chain(+d.cond));
    else if (d.chain != null) { const t = T(S.open); if (finding()) { S.x = t.x; S.find = false; S.q = ''; S.st = 'all'; draw(); } const c = $('.ch'); if (c) { c.classList.add('op'); const g = $('.tg', c); if (g) g.setAttribute('aria-expanded', true); c.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); } }
  }
  function onInput(ev) {
    if (!ev.target.matches('[data-q]')) return; S.q = ev.target.value; clearTimeout(qT);
    qT = setTimeout(() => { if (S.view !== 'rw') { const f = finding(); S.open = f ? 0 : first(S.x); $$('[data-xp]').forEach(x => { const o = !f && +x.dataset.xp === S.x; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o); }); slide(); } drawList(); }, 140);
  }
  let lastN = 0;
  function onSize() { cancelAnimationFrame(rzT); rzT = requestAnimationFrame(() => { if (!body || !D) return; slide(true); const n = innerWidth <= 760 ? 2 : innerWidth <= 1180 ? 3 : 5; if (n === lastN) return; lastN = n; $$('.gd').forEach(g => g.style.setProperty('--n', colN(+g.dataset.n))); if (S.view === 'tribe') putPanel(); }); }
  // 다른 화면에서 바로 가기
  function goAt() {
    const a = window.JamOpenAt; if (!a || a.k !== 'quest' || a.tab !== 'tribe' || !D || !body) return; window.JamOpenAt = null;
    const t = T(+a.tribe); if (!t) return; Object.assign(S, { view: 'tribe', x: t.x, open: t.id, find: false, q: '', st: 'all' }); draw();
    requestAnimationFrame(() => { const c = $(`.tcd[data-t="${t.id}"]`); if (c) scr().scrollTop += c.getBoundingClientRect().top - 90; });
  }
  addEventListener('jam:openat', goAt);
  addEventListener('storage', e => { if (e.key === KEY && D && body && root.isConnected) { readR(); draw(); } });

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jtb-css';
    const DK = '--ink:#eceaf3;--sub:#aaa5bc;--faint:#8a849e;--line:#3a3550;--soft:#2a2638;--pri:#b3a3ff;--pbd:#54488f;--cd:#24212f;--cd0:#6d6689;--cdb:#373148;--ch:#2e2850;--chs:#b3abd0;--off:#37324a;--offt:#a39db8;--rm:#4a4460;--rmw:#ffffff2e;--ph1:#5a5474;--ph2:#38334c;--hvb:#35482b;--hvt:#b9dd9f;--pin:#6d4fe0;--dsh:0 24px 80px rgba(0,0,0,.6)';
    css.textContent = `
.jqs-root:has(.jtb){max-width:1744px}.jqs:has(.jtb){max-width:none}.jqs:has(.jtb)>.hd .sv{display:none}
.jtb{--ink:#1b1726;--sub:#716b82;--faint:#a29cb3;--line:#e8e4f2;--soft:#f7f5fc;--pri:#6d4fe0;--pbd:#cfc4fa;--cd:#fff;--cd0:#fff;--cdb:#e9e4f8;--ch:#e6defd;--chs:#6d6294;--off:#ebe8f2;--offt:#82799a;--rm:#e4e0ee;--rmw:#ffffffc0;--ph1:#fff;--ph2:#efecf8;--hvb:#dfeed0;--hvt:#4f7a3a;--pin:#6d4fe0;--dsh:0 24px 80px rgba(40,20,90,.35);
 color:var(--ink);font-family:"Pretendard Variable",Pretendard,"Noto Sans KR",system-ui,sans-serif;font-size:14.5px;line-height:1.5;word-break:keep-all}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jtb{${DK}}}:root[data-theme=dark] .jtb{${DK}}
.jtb *,.jtb *::before,.jtb *::after{box-sizing:border-box}
.jtb button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:inherit}.jtb button[hidden]{display:none}
.jtb button:focus-visible,.jtb summary:focus-visible,.jtb input:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jtb img{display:block}.jtb h2,.jtb h3,.jtb h4,.jtb h5,.jtb p,.jtb ol,.jtb ul{margin:0;padding:0}.jtb ol,.jtb ul{list-style:none}.jtb .num{font-variant-numeric:tabular-nums}
.jtb .top{display:flex;align-items:flex-end;gap:12px 36px;margin:26px 0 22px}.jtb .top h2{font:700 40px/1.1 "Gowun Batang",serif;letter-spacing:-.04em;white-space:nowrap}
.jtb .sl{position:relative}.jtb .tind{position:absolute;left:0;pointer-events:none;transition:transform .32s cubic-bezier(.3,.8,.3,1),width .32s cubic-bezier(.3,.8,.3,1),opacity .2s}
.jtb .xt{display:flex;gap:26px}.jtb .xt button{height:36px;line-height:37px;font-weight:650;font-size:16px;color:var(--faint);white-space:nowrap;transition:color .2s}.jtb .xt button:hover,.jtb .xt button.on{color:var(--ink)}.jtb .xt .tind{bottom:-1px;height:2.5px;background:var(--pri);border-radius:2px}
.jtb .ttl{display:flex;gap:18px;margin-left:auto}.jtb .ttl button{display:inline-flex;align-items:center;gap:6px;height:36px;line-height:36px;font-weight:600;font-size:14px;color:var(--sub);white-space:nowrap}.jtb .ttl button[hidden]{display:none}.jtb .ttl button:hover,.jtb .ttl button.on{color:var(--pri)}
.jtb .fd{display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap;margin-bottom:18px;animation:jtbUp .25s}.jtb .fd input{flex:0 1 380px;min-width:0;height:40px;border:1px solid var(--line);border-radius:20px;background:var(--cd);color:var(--ink);font:500 14.5px/38px inherit;font-family:inherit;padding:0 18px}.jtb .fd input::placeholder{color:var(--faint)}
.jtb .sg{display:inline-flex;gap:2px;padding:3px;border-radius:20px;background:var(--off)}.jtb .sg button{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:34px;line-height:34px;padding:0 14px;font-weight:650;font-size:13.5px;color:var(--sub);white-space:nowrap;flex:none;transition:color .2s}.jtb .sg button.on{color:var(--ink)}.jtb .sg small{font-size:12px;color:var(--faint);font-weight:600;font-variant-numeric:tabular-nums}.jtb .sg .tind{top:3px;height:34px;border-radius:17px;background:var(--cd);box-shadow:0 1px 5px rgba(60,40,130,.14)}
.jtb .sgw{margin-bottom:18px;overflow-x:auto;scrollbar-width:none}
.jtb .lnk{color:var(--pri);font-weight:650}.jtb .tnone{padding:36px 0;text-align:center;color:var(--sub)}.jtb .sv2{margin-top:26px;text-align:right;font-size:13px;color:var(--faint)}.jtb .hit{display:block;margin:0 0 16px;font-weight:650;color:var(--pri)}
.jtb .fg+.fg{margin-top:28px}.jtb .fg>h3{font:700 22px/1.3 "Gowun Batang",serif;margin-bottom:12px}
/* 맹우 퀘스트 */
.jtb .ch{display:grid;grid-template-columns:300px minmax(0,1fr);gap:40px;background:var(--ch);border-radius:26px;padding:28px 34px;margin-bottom:26px}.jtb .ch h3{font:700 27px/1.25 "Gowun Batang",serif;letter-spacing:-.03em}.jtb .ch .tg1{color:var(--chs);margin:6px 0 16px;font-size:14px;white-space:nowrap}
.jtb .ch .e{display:flex;gap:6px;flex-wrap:wrap}.jtb .ch .e p{width:100%;color:var(--chs);font-size:13px;margin-bottom:4px}.jtb .ch .e img{width:48px;height:48px;border-radius:11px;object-fit:cover;object-position:50% 12%;background:var(--cd);transition:transform .2s}.jtb .ch .e button:hover img{transform:translateY(-2px)}
.jtb .cn{display:inline-block;margin-top:14px;color:var(--chs);font-weight:600;font-size:13px;white-space:nowrap;padding-top:1px;border-bottom:1px solid var(--pbd)}.jtb .cn:hover{color:var(--pri)}.jtb .tg{display:none}
.jtb .tcs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 26px;align-content:center}.jtb .tcs.few{grid-template-columns:repeat(2,minmax(0,1fr))}.jtb .tcs li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px}.jtb .tcs .i{font-family:"Gowun Batang",serif;font-size:22px;line-height:1.1;color:var(--pri)}.jtb .tcs h4{font-weight:650;font-size:14.5px;line-height:1.4}
.jtb .tcs .tpl{display:flex;gap:7px;font-size:13px}.jtb .tcs .tpl b{display:none}.jtb .tcs .tpl span{color:var(--chs)}.jtb .tcs .tpl i{border-color:#b5a4f3}
.jtb .tpl{display:inline-flex;align-items:baseline;gap:7px;white-space:nowrap;max-width:100%}.jtb .tpl b{font-weight:650}.jtb .tpl span{color:var(--sub)}.jtb .tpl i{font-style:normal;color:var(--pri);font-weight:600;font-variant-numeric:tabular-nums;border-bottom:1px solid var(--pbd)}.jtb .tpl:hover i,.jtb .tpl.on i{border-color:var(--pri)}
/* 카드 */
.jtb .gd{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:18px}
.jtb .tcd{position:relative;border-radius:24px;padding:18px 20px 20px;background:linear-gradient(180deg,var(--cd0) 20%,var(--b,var(--cdb))) var(--cd);transition:background .4s,box-shadow .25s,transform .25s;min-width:0;overflow:hidden}.jtb .tcd:hover{transform:translateY(-3px);box-shadow:0 14px 30px rgba(80,55,150,.12)}.jtb .tcd.on{box-shadow:0 0 0 2.5px var(--pri)}
.jtb .tcd .timg{width:100%;height:240px;object-fit:contain;margin-bottom:14px;transition:transform .4s cubic-bezier(.2,.7,.3,1)}.jtb .tcd.on .timg,.jtb .tcd:hover .timg{transform:scale(1.04)}
.jtb .tcd .r{display:flex;align-items:baseline;justify-content:space-between;gap:8px;white-space:nowrap;margin-bottom:10px}.jtb .tcd .r b{font:700 25px/1.1 "Gowun Batang",serif;letter-spacing:-.03em}.jtb .tcd .r em{font-style:normal;font-weight:650;color:var(--sub);font-size:14px}
.jtb .rm{display:flex;gap:2px;width:100%}.jtb .rm i{flex:1;height:8px;background:var(--rmw);box-shadow:inset 0 0 0 1px #0000000a;border-radius:2px;transition:background .3s}.jtb .rm i.f{box-shadow:none}.jtb .rm i:first-child{border-radius:4px 2px 2px 4px}.jtb .rm i:last-child{border-radius:2px 4px 4px 2px}
/* 펼친 칸 */
.jtb .pn{grid-column:1/-1;position:relative;background:var(--cd);border-radius:26px;padding:32px 36px 30px;animation:jtbUp .35s cubic-bezier(.2,.7,.3,1);min-width:0}.jtb .pn::before{content:"";position:absolute;top:-10px;left:var(--ax);width:22px;height:22px;background:var(--cd);transform:translateX(-50%) rotate(45deg);border-radius:5px 0 0 0}
.jtb .pt{display:flex;align-items:center;gap:30px;margin-bottom:30px}.jtb .pt .bw{flex:1;min-width:0}.jtb .nx{color:var(--sub);font-size:14px;white-space:nowrap}.jtb .nx b{color:var(--ink);font-weight:650}
.jtb .rb{display:flex;gap:3px;width:100%}.jtb .rb button{position:relative;flex:1 1 0;min-width:0;height:44px;line-height:44px;padding-top:1px;box-sizing:border-box;background:var(--off);color:var(--offt);font-weight:650;font-size:15px;text-align:center;white-space:nowrap;overflow:hidden;border-radius:6px;transition:color .3s,background .2s}@media(min-resolution:1.9dppx){.jtb .rb button{padding-top:0}}
.jtb .rb button::before{content:"";position:absolute;inset:0;background:var(--g);transform:scaleX(0);transform-origin:left;transition:transform .32s cubic-bezier(.3,.7,.3,1);transition-delay:var(--dl,0s)}.jtb .rb button.f::before{transform:none}.jtb .rb button.f{color:var(--t)}.jtb .rb button span{position:relative}
.jtb .rb button:first-child{border-radius:22px 6px 6px 22px}.jtb .rb button:last-child{border-radius:6px 22px 22px 6px}.jtb .rb button:hover:not(.f){background:var(--hvb);color:var(--hvt)}.jtb .rb button.tcur{font-weight:800}
.jtb .rb.full button:last-child span{display:inline-flex;align-items:center}.jtb .rb.full button:last-child span::before{content:"";flex:none;width:21px;height:21px;margin:0 1px 0 -5px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M5.8 10.1 8.7 13 14.2 7' fill='none' stroke='%23000' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat}
.jtb .pb{display:grid;grid-template-columns:420px minmax(0,1fr);gap:40px}.jtb .ps1{min-width:0}
.jtb .tgo{margin-top:16px;display:grid;gap:9px}.jtb .tgo li{display:grid;grid-template-columns:40px minmax(0,1fr);gap:8px}.jtb .tgo .k{color:var(--pri);font-weight:700}.jtb .lv{color:var(--sub);white-space:nowrap}
.jtb .tgo .tmb{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:4px}.jtb .tmb button{color:var(--sub);font-weight:600;font-size:13.5px;white-space:nowrap;border-bottom:1px solid var(--pbd)}.jtb .tmb button:hover{color:var(--pri)}
.jtb .sh{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px 34px;align-content:start;animation:jtbFd .35s;min-width:0}.jtb .sh h4{font-size:17px;line-height:1.5;font-weight:750;margin-bottom:14px;white-space:nowrap}.jtb .sh h4 em{font-style:normal;color:var(--pri)}
.jtb .nxt{background:var(--soft);border-radius:20px;padding:20px 22px 22px}.jtb .tnow{padding:20px 0 0}.jtb .tnow:only-of-type,.jtb .mo{grid-column:1/-1}.jtb .em0{color:var(--sub)}
.jtb .gr{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:20px 16px;align-items:start}.jtb .bgs{display:flex;flex-wrap:wrap;gap:12px 30px}.jtb .gr+.bgs{margin-top:16px}
.jtb .mo summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:9px;white-space:nowrap;font-weight:650;color:var(--sub)}.jtb .mo summary::-webkit-details-marker{display:none}.jtb .ps{display:flex;flex-wrap:wrap;gap:22px 40px;padding-top:18px}.jtb .ps>div{min-width:0;max-width:100%}.jtb .ps .gr.gr{display:flex;flex-wrap:wrap}.jtb .ps .tlk{width:156px}.jtb .ps h5{font-size:14.5px;font-weight:700;margin-bottom:12px;color:var(--sub)}
.jtb .chv{display:inline-block;width:8px;height:8px;border:solid var(--faint);border-width:0 2px 2px 0;transform:rotate(45deg) translate(-2px,-2px);transition:transform .25s;flex:none}.jtb details[open]>summary .chv,.jtb [aria-expanded=true] .chv{transform:rotate(225deg) translate(-2px,-2px)}
/* 템 */
.jtb .tlk{display:block;min-width:0;width:100%;text-align:left}.jtb .ph{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:1;border-radius:14px;background:radial-gradient(circle at 50% 38%,var(--ph1),var(--ph2));overflow:hidden}.jtb .ph img{width:92%;height:92%;object-fit:contain;transition:transform .35s cubic-bezier(.2,.7,.3,1)}
.jtb .ph.tg1{background:#6f6f6d}.jtb .ph.tg1 img{width:100%;height:100%;object-fit:cover;object-position:50% 22%}.jtb .ph.v img{object-position:50% 14%}.jtb .ph.s{background:#474747}.jtb .ph.s img{width:auto;height:100%}.jtb .ph.no{flex-direction:column;gap:8px}.jtb .ph.no img{width:56px;height:56px;border-radius:12px}.jtb .ph.no small{font-size:12px;color:var(--sub);white-space:nowrap}.jtb .tlk:hover .ph img{transform:scale(1.06)}
.jtb .tlk .n{display:block;margin-top:8px;font-weight:650;font-size:14px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jtb .ln{display:flex;align-items:center;flex-wrap:wrap;gap:1px 8px}.jtb .kd{color:var(--faint);font-size:13px;white-space:nowrap}
.jtb .pr{display:inline-flex;align-items:center;gap:4px;color:var(--sub);font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}.jtb .pr img{width:17px;height:17px;object-fit:contain}.jtb .pr em{font-style:normal;color:var(--faint);margin:0 1px}
.jtb .bag{display:inline-flex;align-items:center;gap:10px;min-width:0;max-width:100%;padding-top:1px}.jtb .bag .is{display:flex}.jtb .bag .is img{width:30px;height:30px;border-radius:7px;border:1.5px solid var(--cd);margin-left:-8px;background:var(--cd)}.jtb .bag .is img:first-child{margin-left:0}.jtb .bag .tx{font-weight:600;font-size:13.5px;color:var(--sub);white-space:nowrap}.jtb .bag:hover .tx{color:var(--pri)}
/* 지도 */
.jtb .mp{position:relative;border-radius:16px;overflow:hidden;background:#d9cda4;width:100%}.jtb .mp .jmz-l{position:absolute;inset:0;transform-origin:0 0}.jtb .mp .jmz-l img{position:absolute;max-width:none}
.jtb .pin{position:absolute;transform-origin:0 0;scale:calc(1/var(--z,1));transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;filter:drop-shadow(0 2px 5px rgba(40,20,80,.35))}.jtb .pin b{height:26px;min-width:26px;line-height:27px;padding:0.5px 9px 0;border-radius:13px;background:var(--pin);color:#fff;font-size:13px;font-weight:750;text-align:center;white-space:nowrap;font-variant-numeric:tabular-nums}.jtb .pin::after{content:"";width:0;height:0;border:6px solid transparent;border-top:8px solid var(--pin);border-bottom:0;margin-top:-1px}
/* 창 */
.jtb-d{border:0;border-radius:22px;padding:0;max-width:min(860px,94vw);max-height:90vh;color:var(--ink);background:var(--cd);box-shadow:var(--dsh);overflow:hidden}.jtb-d::backdrop{background:rgba(38,28,66,.45);backdrop-filter:blur(3px)}.jtb-d[open]{animation:jtbPop .24s cubic-bezier(.2,.8,.3,1)}
.jtb .dw{display:flex;flex-direction:column;max-height:90vh}.jtb .dh{display:flex;align-items:center;gap:12px;padding:18px 20px 14px 24px;flex:none}.jtb .dh h3{font-size:18px;line-height:1.4;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jtb .dh>span{color:var(--sub);white-space:nowrap}.jtb .dh>span b{color:var(--pri)}
.jtb .dh [data-x]{margin-left:auto;width:34px;height:34px;border-radius:50%;background:var(--soft);position:relative;flex:none}.jtb .dh [data-x]::before,.jtb .dh [data-x]::after{content:"";position:absolute;left:10px;top:16px;width:14px;height:2px;background:var(--sub);transform:rotate(45deg)}.jtb .dh [data-x]::after{transform:rotate(-45deg)}
.jtb .bk{width:34px;height:34px;border-radius:50%;background:var(--soft);display:inline-flex;align-items:center;justify-content:center;flex:none;margin-left:-6px}.jtb .bk .chv{transform:rotate(135deg) translate(-2px,-2px)}
.jtb .db{padding:4px 24px 24px;overflow:auto;overscroll-behavior:contain;min-height:0}.jtb .bigp{width:min(560px,86vw);height:min(560px,86vw,66vh);object-fit:contain;border-radius:14px;margin:0 auto}.jtb .db .mp{width:min(600px,86vw,72vh)}
.jtb .bno{width:min(360px,80vw);padding:44px 0;display:grid;justify-items:center;gap:14px;color:var(--sub);background:var(--soft);border-radius:14px;margin:0 auto}.jtb .bno img{border-radius:16px}.jtb .cap{display:flex;justify-content:center;flex-wrap:wrap;gap:2px 12px;margin-top:12px;color:var(--sub)}
.jtb .dg{width:min(780px,86vw);grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}
.jtb .dg .kd{width:100%}
.jtb .il{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 28px;width:min(720px,86vw)}.jtb .il li{display:flex;align-items:center;gap:10px;padding:6px 0;min-width:0}.jtb .il .tb{flex:none}.jtb .il .tth{width:34px;height:34px;border-radius:7px}.jtb .il .tnm{flex:1;min-width:0}.jtb .il b{display:block;font-weight:600;font-size:14px;line-height:1.4;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.jtb .il small{display:block;font-size:12.5px;line-height:1.35;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jtb .il.tall{width:auto;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:4px 34px;background:var(--cd);border-radius:26px;padding:18px 28px}.jtb .il.tall .tth{width:46px;height:46px;border-radius:10px;object-fit:contain}.jtb .il.tall .ph2{object-fit:cover;object-position:50% 25%}
.jtb .tmh{font-size:14px;font-weight:700;color:var(--pri);margin:4px 0 8px}.jtb .ml{display:grid;gap:8px;width:min(620px,86vw);margin-bottom:20px}.jtb .ml li{display:flex;flex-wrap:wrap;gap:1px 12px;align-items:baseline}.jtb .ml b{font-weight:650}.jtb .ml u{text-decoration:none;color:var(--faint);font-weight:650;min-width:30px;white-space:nowrap}.jtb .ml em{font-style:normal;color:var(--sub);font-size:13.5px}
.jtb .ml.dr li{flex-wrap:nowrap}.jtb .ml.dr u{min-width:66px}.jtb .ml.dr span{display:flex;flex-wrap:wrap;gap:1px 16px}.jtb .ml.dr i{font-style:normal;white-space:nowrap}.jtb .tmn{width:min(620px,86vw);color:var(--sub);font-size:13.5px;margin:-10px 0 20px}
@keyframes jtbUp{from{opacity:0;transform:translateY(10px)}}@keyframes jtbFd{from{opacity:0}}@keyframes jtbPop{from{opacity:0;transform:translateY(10px) scale(.98)}}
@media(max-width:1180px){.jtb .ch,.jtb .pb{grid-template-columns:minmax(0,1fr);gap:22px}.jtb .tcs{grid-template-columns:repeat(2,minmax(0,1fr))}.jtb .pt{flex-direction:column;align-items:stretch;gap:12px}}
@media(max-width:760px){.jtb .top{flex-wrap:wrap;gap:12px;margin:6px 0 16px}.jtb .top h2{font-size:31px}.jtb .ttl{gap:14px;order:1}.jtb .xt{order:2;flex:0 0 100%;gap:18px;overflow-x:auto;scrollbar-width:none;padding-bottom:3px}.jtb .xt button{font-size:15px;flex:none}.jtb .xt .tind{bottom:0}
.jtb .fd input{flex:1 1 100%}.jtb .fd .sg{max-width:100%;overflow-x:auto;scrollbar-width:none}.jtb .sg button{padding:0 11px;font-size:13px}
.jtb .ch{padding:20px 18px;border-radius:22px;gap:18px;margin-bottom:16px}.jtb .ch h3{font-size:23px}.jtb .tg{display:flex;align-items:center;gap:9px;margin-top:14px;font-weight:650;color:var(--pri)}.jtb .ch:not(.op) .tcs{display:none}.jtb .ch.op .tcs li{animation:jtbUp .3s}.jtb .tcs,.jtb .tcs.few{grid-template-columns:minmax(0,1fr);gap:11px}.jtb .tcs .alt{display:grid}
.jtb .gd{gap:10px}.jtb .tcd{padding:12px 13px 14px;border-radius:20px}.jtb .tcd .timg{height:118px;margin-bottom:8px}.jtb .tcd .r{margin-bottom:8px;gap:4px}.jtb .tcd .r b{font-size:20px}.jtb .tcd .r em{font-size:12.5px}.jtb .rm i{height:6px}
.jtb .pn{padding:20px 16px;border-radius:22px}.jtb .pt{margin-bottom:20px}.jtb .rb{gap:2px}.jtb .rb button{height:38px;line-height:38px;font-size:12.5px}.jtb .rb.full button:last-child span::before{display:none}.jtb .nx{white-space:normal}
.jtb .ps{display:grid;grid-template-columns:minmax(0,1fr)}.jtb .ps .gr.gr{display:grid}.jtb .ps .tlk{width:100%}.jtb .sh{order:-1;grid-template-columns:minmax(0,1fr)}.jtb .tnow{padding-top:0}.jtb .nxt{margin:0 -4px;padding:16px 14px}.jtb .gr{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px}.jtb .tgo .tpl{flex-wrap:wrap;gap:0 7px}
.jtb .dh{padding:16px 16px 12px 20px;display:grid;grid-template-columns:minmax(0,1fr) 34px;gap:2px 10px}.jtb .dh.hb{grid-template-columns:34px minmax(0,1fr) 34px}.jtb .dh.hb .bk{grid-row:1/3}.jtb .dh.hb h3{align-self:center}.jtb .dh [data-x]{grid-column:-2;grid-row:1/3}.jtb .dh>span:empty{display:none}.jtb .db{padding:4px 20px 20px}.jtb .il{grid-template-columns:minmax(0,1fr)}.jtb .il.tall{grid-template-columns:minmax(0,1fr);padding:12px 16px;border-radius:22px}}
@media(max-width:520px){.jqs:has(.jtb){padding-left:0;padding-right:0}}
@media(max-width:420px){.jtb .rb.nine button{font-size:11.5px}}
@media(min-width:761px){.jtb .sh .gr:not(:has(.tlk:nth-child(3))){grid-template-columns:repeat(2,minmax(0,212px))}}
@media(prefers-reduced-motion:reduce){.jtb,.jtb *,.jtb *::before,.jtb *::after{animation:none!important;transition:none!important}}
`; document.head.appendChild(css);
  }

  function start() { load().then(() => { if (!body) return; readR(); draw(); goAt(); book().then(() => { if (!body) return; syncOn(); window.JamMapZoom.on(body); }, () => {}); }, () => draw()); }
  function mount(el) {
    addCss(); el.innerHTML = '<div class="jtb"><div class="tbd"></div></div>'; root = el.firstChild; body = root.firstChild;
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); addEventListener('resize', onSize); draw(); start();
  }
  function unmount() {
    if (io) { io.disconnect(); io = null; } clearTimeout(qT); cancelAnimationFrame(rzT); removeEventListener('resize', onSize); if (dlg && dlg.open) dlg.close(); if (SY) { SY.stop(); SY = null; } root = body = null;
  }
  window.JamTribe = { mount, unmount, load, _data: () => D };
})();
