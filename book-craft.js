/* book-craft.js — 📒 수첩 「제작수첩」 도우미 (book.js 가 탭을 처음 누를 때 받아 붙임)
 *
 * 데이터: data/craft/ (tools/craft-build.js 가 한국 서버 게임 데이터로 만듦)
 *   index.json  { J:[[직업 id, 이름]×8], B:[구간 이름], N:[직업][구간] = 레시피 수 }
 *   items.json  { I:{아이템: [이름, 아이콘, 상점 가격, 채집(16 광부 · 17 원예가 · 1 직업 모름), 채집 레벨, 별, 낚시 레벨(1000+ = 작살), 크리스탈]},
 *                 S:{만들 수 있는 재료: [직업 0~7, 레벨, 별, 개수, 재료, 개수, …]},
 *                 V:{N:[NPC 이름], Z:[지역 이름], P:[[N 번호, Z 번호, x, y]], I:{상점 재료: [더 있는 곳 수, P 번호 ×1~3(편한 곳부터)]}} }  ← 상점 위치
 *   r-<0..7>.json { R:[[레시피, 구간, 결과 아이템, 레벨, 별, 개수, 재료, 개수, …]] }  ← 직업을 고를 때 받음
 *   where.json  { Z:지역, W:채집 위치, T:시간제 채집터 출현 시각, F:낚시터 }  ← 첫 화면을 그린 뒤 받음 (지도 길안내용, craft-build.js --where)
 *
 * ── 붙이는 법 ──
 *   window.JamBookCraft.mount(el, ctx) — ctx 는 없어도 됨 ({ base: './data/craft/', toast(t) })
 *   window.JamBookCraft.unmount()
 *
 * 화면 (넓으면 3단): 레시피(체크) │ 가져올 재료(시간제 알약 · 장터 평균가 · 🔔) │ 🗺️ 지도 길안내(지도 카드)
 *   재료는 중간 재료(아무 제작 직업이나 만드는 것)를 끝까지 풀어서 셈 · 「살 수 있는 중간 재료는 사기」를 켜면 상점에서 사는 것으로 셈
 *   같은 구간에서 만드는 결과물이 다른 레시피의 재료이면 그걸로 먼저 채움
 *   상점 위치: 「상점에서 사기」 재료 줄 아래 「📍 NPC · 지역 (X Y)」 + 「외 n곳」(올리는 동안 나머지가 아래에 보임 · 누르면 펼쳐 둠 — 펼친 것은 저장하지 않음)
 *     길안내 「상점에서 살 것」은 같은 상인(NPC · 지역)이 파는 재료끼리 묶음 — 남은 재료를 가장 많이 파는 곳부터 고름 · 위치를 모르는 재료는 지금처럼 이름만
 *   구매 = 상점(GilShopItem) · 가격 = Item.Price{Mid} / 채집 = GatheringItem (광부·원예가 · 채집 레벨) / 낚시 = FishParameter · 작살 / 나머지는 「그 외」
 * 체크: localStorage 'jamkeon.book.craft' · 로그인하면 계정에도 (book.js 의 JamBookSync · 묶음 cr 만든 레시피 · cs 길안내에서 뺀 재료 · cb 사기로 한 중간 재료)
 *   중간 재료의 「상점에서 살게요」 = 그 재료만 사기(bt) → 「상점에서 사기」 · 길안내 「상점에서 살 것」으로 옮겨짐 · 「직접 만들게요」로 되돌림
 * 길안내 지도: 휠 · 두 손가락으로 확대 · 축소(지도 전체까지), 끌어서 옮기기 — 목록을 굴리다 지도 위를 지날 때는 목록이 이어서 굴러감
 *   체크하면 그 줄만 바꿔(다시 그리지 않음) 이름에 취소선이 왼쪽→오른쪽으로 그어짐 · 「안 한 것/한 것」 보기는 선이 다 그어진 뒤 목록을 다시 그림
 *   재료 줄의 작은 체크 = 길안내에 넣기 (끄면 길안내에서 빠짐 · skip 에 아이템 번호로 저장)
 *
 * 시간제 = where.json W 의 종류가 미지(u) · 전설(l) · 환상(e) 이고 그 채집터 출현 시각(T)이 있는 것 (채집 도우미 nodes.json 과 같은 채집터 id)
 * 🔔 알람 = 채집 도우미와 같은 알람 엔진 (gath-alarm.js · JamHub.gathAlarm 으로 받음) · 알람 id = 채집터 id · 시간제 채집터에만 버튼
 * 장터 평균가 = 장터 탭과 같은 시세 주소(UNI/<데이터센터 또는 장터 「기준 서버」>/<아이템,…>?listings=20&entries=20)를 100개씩 · 10분 보관
 *   최근 거래 최대 20건의 개당 가격 평균 (거래가 없으면 지금 매물 최대 20건 · 중앙값의 3배가 넘는 값은 뺌) · 거래 가능 목록(market-icons.json)에 없으면 「거래 불가」
 *   못 받으면 「시세 없음」 · 받는 동안 「시세 불러오는 중」 · 화면에 시세 사이트 이름은 쓰지 않음
 * 길안내 순서: 지금 열린 시간제 → 언제든 모을 수 있는 곳(지도마다 묶음, 들를 곳 많은 지도부터) → 곧 열리는 시간제(열리는 순)
 *   언제든 재료는 같은 지도에 시간제가 있으면 그 카드에 넣어 함께 모음 · 여러 곳에서 나오면 시간제 지도 → 다른 재료와 많이 겹치는 지도 → 레벨 낮은 곳 순으로 한 곳을 고름
 *   한 지도 안: 열린 시간제 → 언제든(에테라이트에서 가까운 곳부터 차례로) → 곧 열릴 시간제
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const UNI = 'https://universalis.app/api/v2';
  const KEY = 'jamkeon.book.craft', CH = 60;
  const GJ = { 16: '광부', 17: '원예가', 1: '채집' };
  const KIND = { u: 'unspoiled', l: 'legendary', e: 'ephemeral' };
  const EM = 175000 / 60; // 에오르제아 1분 = 현실 2.9초
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const num = n => Number(n).toLocaleString('ko-KR');
  const two = n => String(n).padStart(2, '0');
  const BELL = `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/></svg>`;

  let host = null, root = null, body = null, C = {}, io = null;
  let IDX = null, IT = null, WH = null, whErr = null; const RJ = {}; const P = {};
  let err = null, ckT = 0, tickT = 0, prT = 0, MD = null, RSIG = '', HL = 0;
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 저장: done = {레시피: 직업 0~7} · j 직업 · b 구간 · f 보기 · buy 중간 재료 사기 · skip = {아이템: 1} 길안내에서 뺀 재료
  let S = { j: 0, b: 0, f: 'all', buy: false, q: '', tab: 'list', done: {}, skip: {}, bt: {} };
  function readS() { const o = rd(KEY, {}); S.j = o.j >= 0 && o.j < 8 ? o.j : 0; S.b = o.b >= 0 ? o.b : 0; S.f = ['all', 'todo', 'done'].includes(o.f) ? o.f : 'all'; S.buy = !!o.buy; S.done = o.done && typeof o.done === 'object' ? o.done : {}; S.skip = o.skip && typeof o.skip === 'object' ? o.skip : {}; S.bt = o.bt && typeof o.bt === 'object' ? o.bt : {}; }
  const putS = () => wr(KEY, { j: S.j, b: S.b, f: S.f, buy: S.buy, done: S.done, skip: S.skip, bt: S.bt });
  let SY = null; const saveS = () => { putS(); if (SY) SY.save(); };
  const syTxt = () => SY ? SY.text() : '💾 이 브라우저에만 저장돼요', syNote = () => { const e = body && body.querySelector('.loc'); if (e) e.textContent = syTxt(); };
  const toast = t => { if (C.toast) try { C.toast(t); } catch (e) {} };

  /* ---------- 데이터 ---------- */
  const base = () => (C.base || './data/craft/').replace(/\/?$/, '/');
  function getJ(f) { return P[f] || (P[f] = fetch(base() + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).catch(e => { delete P[f]; throw e; })); }
  function need(j) {
    return Promise.all([getJ('index.json'), getJ('items.json'), getJ(`r-${j}.json`)]).then(([a, b, c]) => { IDX = a; IT = b; RJ[j] = c.R; err = null; }, e => { err = e; });
  }
  function needWhere() {
    if (WH) return Promise.resolve(WH);
    return getJ('where.json').then(w => { WH = w; whErr = null; MD = null; return w; }, e => { whErr = e; throw e; });
  }
  const it = id => (IT && IT.I[id]) || ['?', 0];
  const img = (id, cls) => { const r = it(id); return r[1] ? `<img class="${cls}" src="${ICO(r[1])}" alt="" loading="lazy" decoding="async">` : `<span class="${cls} ib"></span>`; };

  /* ---------- 상점 위치 (items.json 의 V) ---------- */
  const VO = new Set(); // 「외 n곳」을 펼쳐 둔 재료 (저장하지 않음)
  const vOf = id => { const r = IT && IT.V && IT.V.I[id]; return r && r.length > 1 ? r : null; }; // [더 있는 곳 수, P 번호…]
  const vP = pi => { const V = IT.V, p = V.P[pi] || []; return { n: V.N[p[0]] || '', z: V.Z[p[1]] || '', x: p[2], y: p[3], has: p.length > 3 }; };
  const vXY = p => p.has ? `(X ${p.x.toFixed(1)} Y ${p.y.toFixed(1)})` : '';
  const vTxt = pi => { const p = vP(pi); return `${p.n} · ${p.z}${p.has ? ' ' + vXY(p) : ''}`; };
  const vHtml = pi => { const p = vP(pi); return `<span class="vn">${esc(p.n)}</span><span class="vz">· ${esc(p.z)}${p.has ? ` <span class="tn">${vXY(p)}</span>` : ''}</span>`; };
  // 우호부족 상점이면 필요한 우호도 [부족 이름, 단계 번호, 단계 이름] (V.U · tools/craft-tribe.js) — 여러 재료면 가장 높은 단계
  const vFr = (pi, ids) => { const V = IT.V; let b = null; if (V.U) ids.forEach(i => { const u = V.U[i] && V.U[i][pi]; if (u && (!b || u[1] > b[1])) b = u; }); return b && [V.B[b[0]], b[1], V.R[b[1] - 1] || '']; };
  const frTxt = f => `${f[0]} 우호도 ${f[2] === '맹우' ? '' : f[1] + '단계'}${f[2] ? ` 「${f[2]}」` : ''}부터`.replace('  ', ' ');
  const frHtml = (pi, ids) => { const f = vFr(pi, ids); return f ? `<span class="pl fr">🤝 ${esc(frTxt(f))}</span>` : ''; };
  // 재료 줄 아래: 가장 편한 곳 + 「외 n곳」(나머지는 올리는 동안 아래로 보이고, 누르면 펼쳐 둠 — 긴 글이라 말풍선(title)은 쓰지 않음)
  function vendHtml(id) {
    const v = vOf(id); if (!v) return '';
    const more = v[0], ps = v.slice(1), n = ps.length - 1 + more, open = VO.has(id);
    return `<div class="vd"><span class="vi" aria-hidden="true">📍</span>${vHtml(ps[0])}${frHtml(ps[0], [id])}${n ? `<button type="button" class="pl vm" data-vm="${id}" aria-expanded="${open}" aria-label="다른 파는 곳 ${n}곳 ${open ? '접기' : '보기'}">외 ${n}곳</button>
      <div class="vls"${open ? '' : ' hidden'}>${ps.slice(1).map(pi => `<div class="vr">${vHtml(pi)}${frHtml(pi, [id])}</div>`).join('')}${more ? `<div class="vr">이 밖에 ${more}곳에서도 팔아요.</div>` : ''}</div>` : ''}</div>`;
  }
  // 상점 재료를 파는 곳끼리 묶기: 남은 재료를 가장 많이 파는 곳부터 (같으면 재료마다 더 앞 순서 = 더 편한 곳) · no = 위치를 모르는 재료
  function shopGroups(buy) {
    const left = new Map(), no = [], G = [];
    buy.forEach(o => { const v = vOf(o.id); if (v) { const a = v.slice(1), f = a.filter(pi => !vFr(pi, [o.id])); left.set(o.id, { o, ps: f.length ? f : a }); } else no.push(o); }); // 누구나 살 수 있는 곳이 있으면 우호부족 상점은 빼고 고름
    while (left.size) {
      const sc = new Map(); // P 번호 → [가짓수, 순서 합]
      left.forEach(e => e.ps.forEach((pi, k) => { const c = sc.get(pi) || [0, 0]; c[0]++; c[1] += k; sc.set(pi, c); }));
      let b = -1, bs = null;
      sc.forEach((c, pi) => { if (!bs || c[0] > bs[0] || (c[0] === bs[0] && (c[1] < bs[1] || (c[1] === bs[1] && pi < b)))) { b = pi; bs = c; } });
      const L = []; [...left].forEach(([id, e]) => { if (e.ps.includes(b)) { L.push(e.o); left.delete(id); } });
      G.push({ pi: b, L, gil: L.reduce((a, o) => a + o.r[2] * o.q, 0) });
    }
    // 같은 지역은 붙여서 (먼저 나온 지역 순)
    const zo = new Map(); G.forEach(g => { const z = vP(g.pi).z; if (!zo.has(z)) zo.set(z, zo.size); });
    G.sort((a, b) => zo.get(vP(a.pi).z) - zo.get(vP(b.pi).z));
    return { G, no };
  }

  /* ---------- 에오르제아 시각 ---------- */
  const etMin = t => t / EM;
  const etTxt = m => `${Math.floor(m / 60) % 24}:${two(Math.floor(m % 60))}`;
  // 다음(또는 지금 열린) 창: T = [[출현 ET 시…], 유지 ET 분] → 현실 ms { s, e, open }
  function nextWin(T, now) {
    const m = etMin(now), d0 = Math.floor(m / 1440) * 1440; let b = null;
    T[0].forEach(h => { for (let k = -1; k <= 1; k++) { const s = d0 + k * 1440 + h * 60, e = s + T[1]; if (e > m && (!b || s < b[0])) b = [s, e]; } });
    return { s: b[0] * EM, e: b[1] * EM, sm: b[0], em: b[1], open: b[0] <= m };
  }
  const realLeft = ms => { const n = Math.max(1, Math.ceil(ms / 60000)); return n >= 60 ? `${Math.floor(n / 60)}시간 ${n % 60}분` : n + '분'; };
  const winTxt = (w, now) => w.open || w.s <= now ? `열려 있어요 · ${realLeft(w.e - now)} 남음` : `현실 ${realLeft(w.s - now)} 뒤`;
  const etWin = w => `ET ${etTxt(w.sm)}~${etTxt(w.em)}`;

  /* ---------- 재료 셈 ---------- */
  // 안 한 레시피를 한 번씩 만들 때 드는 기본 재료 (중간 재료는 끝까지 풀어서)
  function calc(list) {
    const I = IT.I, SR = IT.S, needQ = new Map(), sup = new Map(), mid = new Map();
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    list.forEach(r => { for (let k = 6; k < r.length; k += 2) add(needQ, r[k], r[k + 1]); add(sup, r[2], r[5]); });
    const useRec = id => SR[id] && !((S.buy || S.bt[id]) && I[id] && I[id][2] > 0);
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

  /* ---------- 어디서 모을지 (where.json) ---------- */
  // 재료마다 위치 하나: o.loc = { z, x, y, lv, nid?, spot?, bait?, et?, w? } · o.tm = 시간제 · o.rt = 길안내에 들어갈 수 있음
  function locate(c, now) {
    const all = [...c.G.g16, ...c.G.g17, ...c.G.g1, ...c.G.fish];
    all.forEach(o => { o.loc = null; o.tm = false; o.rt = false; o.cand = null; });
    if (!WH) return;
    const Z = WH.Z, T = WH.T;
    all.forEach(o => {
      const w = WH.W[o.id], f = WH.F[o.id];
      if (w) { o.cand = w[1].filter(p => Z[p[0]]).map(p => ({ z: p[0], x: p[1], y: p[2], lv: p[3], nid: p[4] })); o.tm = 'ule'.includes(w[0]) && o.cand.length > 0 && o.cand.every(p => T[p.nid]); o.kind = w[0]; }
      else if (f) o.cand = f.filter(p => Z[p[0]]).map(p => ({ z: p[0], x: p[1], y: p[2], lv: p[3], spot: p[4], bait: p[5], et: p[6] >= 0 ? [p[6], p[7]] : null, w: p[8] }));
      if (o.cand && !o.cand.length) o.cand = null;
    });
    // 시간제: 가장 먼저 열리는(또는 지금 열린) 채집터
    const tz = new Set();
    all.filter(o => o.tm).forEach(o => { let b = null; o.cand.forEach(p => { const w = nextWin(T[p.nid], now); if (!b || w.s < b.w.s) b = { p, w }; }); o.loc = b.p; tz.add(b.p.z); o.rt = true; });
    // 언제든: 시간제 지도 → 다른 재료 후보와 많이 겹치는 지도 → 목록 순(레벨 낮은 곳)
    const un = all.filter(o => !o.tm && o.cand), cnt = {};
    un.forEach(o => new Set(o.cand.map(p => p.z)).forEach(z => { cnt[z] = (cnt[z] || 0) + 1; }));
    un.forEach(o => {
      let b = o.cand.find(p => tz.has(p.z));
      if (!b) o.cand.forEach(p => { if (!b || cnt[p.z] > cnt[b.z]) b = p; });
      o.loc = b; o.rt = true;
    });
  }
  function model() {
    const R = RJ[S.j] || [], band = R.filter(r => r[1] === S.b), todo = band.filter(r => !isDone(r[0]));
    const key = [S.j, S.b, S.buy ? 1 : Object.keys(S.bt).join('.'), WH ? 1 : 0, todo.map(r => r[0]).join(',')].join('|');
    if (MD && MD.key === key) return MD;
    const c = todo.length ? calc(todo) : null;
    if (c) locate(c, Date.now());
    const mats = c ? [...c.G.g16, ...c.G.g17, ...c.G.g1, ...c.G.fish, ...c.G.buy, ...c.G.etc, ...c.G.cry] : [];
    MD = { key, band, todo, c, mats };
    return MD;
  }

  /* ---------- 길안내 ---------- */
  const zinfo = z => { const r = WH.Z[z]; return { zn: r[0], map: r[1], sf: r[2] || 100, ae: r[3] || [] }; };
  const pc = (v, sf) => (v - 1) * sf / 100 / 41 * 100; // 지도 좌표 → 지도 그림 % (오프셋 0)
  const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  function route(now) {
    if (!WH || !MD || !MD.c) return { legs: [], nol: [] };
    const el = MD.mats.filter(o => o.rt && o.loc && !S.skip[o.id]);
    const nol = MD.mats.filter(o => !o.rt && (o.r[3] || o.r[6]) && !o.r[2] && !o.r[7]);
    const st = el.map(o => ({ o, z: o.loc.z, x: o.loc.x, y: o.loc.y, tm: o.tm, w: o.tm ? nextWin(WH.T[o.loc.nid], now) : null }));
    const legs = [];
    st.filter(s => s.tm).sort((a, b) => a.w.s - b.w.s || a.o.id - b.o.id).forEach(s => {
      const l = legs.find(g => g.z === s.z && s.w.s < g.e && s.w.e > g.s);
      if (l) { l.stops.push(s); l.e = Math.max(l.e, s.w.e); l.em = Math.max(l.em, s.w.em); }
      else legs.push({ z: s.z, tm: true, s: s.w.s, e: s.w.e, sm: s.w.sm, em: s.w.em, stops: [s] });
    });
    st.filter(s => !s.tm).forEach(s => {
      const l = legs.filter(g => g.z === s.z && g.tm).sort((a, b) => a.s - b.s)[0] || legs.find(g => g.z === s.z && !g.tm);
      if (l) l.stops.push(s); else legs.push({ z: s.z, tm: false, stops: [s] });
    });
    legs.forEach(l => Object.assign(l, zinfo(l.z)));
    const kOf = l => !l.tm ? [1, 0, -l.stops.length] : l.s <= now ? [0, l.e, 0] : [2, l.s, 0];
    legs.sort((a, b) => { const p = kOf(a), q = kOf(b); for (let i = 0; i < 3; i++) if (p[i] !== q[i]) return p[i] - q[i]; return a.zn.localeCompare(b.zn, 'ko') || a.z - b.z; });
    legs.forEach(l => {
      // 에테라이트: 들를 곳 중 하나와 가장 가까운 곳
      let ae = null, bd = Infinity;
      l.ae.forEach(a => { const p = { x: a[1], y: a[2] }; l.stops.forEach(s => { const d = d2(p, s); if (d < bd) { bd = d; ae = { n: a[0], x: a[1], y: a[2] }; } }); });
      l.a = ae;
      const open = l.stops.filter(s => s.tm && s.w.s <= now).sort((a, b) => a.w.e - b.w.e);
      const later = l.stops.filter(s => s.tm && s.w.s > now).sort((a, b) => a.w.s - b.w.s);
      const free = l.stops.filter(s => !s.tm), seq = [];
      let cur = open.length ? open[open.length - 1] : ae || free[0];
      while (free.length) { let bi = 0; free.forEach((s, i) => { if (cur && d2(cur, s) < d2(cur, free[bi])) bi = i; }); cur = free.splice(bi, 1)[0]; seq.push(cur); }
      l.stops = [...open, ...seq, ...later];
    });
    return { legs, nol };
  }
  const rsig = R => R.legs.map(l => l.z + ':' + (l.tm ? l.s : 'f') + ':' + l.stops.map(s => s.o.id).join('.')).join('|');

  /* ---------- 장터 평균가 ---------- */
  const PC = new Map(), WN = {}; let TRD = null, trdP = null, prBusy = false, prFail = false;
  const PTTL = 600e3;
  function mkScope() {
    const set = rd('jamkeon.mkt.set', {}) || {}, M = window.JamMarket && window.JamMarket.meta && window.JamMarket.meta();
    const dc = (M && M.dc) || '한국', srv = set.server && set.server !== 'dc' ? String(set.server) : '';
    const sv = srv && M && (M.servers || []).find(x => String(x.key) === srv);
    return { key: srv || dc, name: srv ? (sv ? sv.name : WN[srv] || '') : '통합' };
  }
  function loadTrd() {
    if (TRD) return Promise.resolve(TRD);
    // 장터와 같은 거래 가능 목록 (장터를 먼저 열었으면 그걸 씀)
    return trdP || (trdP = fetch('./market-icons.json?v=' + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(([d]) => { const s = new Set(); let id = 0; d.forEach(x => { id += x; s.add(id); }); return (TRD = s); }).catch(() => (TRD = null)));
  }
  const tradable = id => !TRD || TRD.has(+id);
  const pKey = (sc, id) => sc.key + '|' + id;
  function pOf(id) { const sc = mkScope(), c = PC.get(pKey(sc, id)); return c && Date.now() - c.t < PTTL ? c : null; }
  function avgOf(L) {
    const p = L.map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null;
    const md = p[p.length >> 1], k = p.filter(v => v <= md * 3);
    return Math.round(k.reduce((a, v) => a + v, 0) / k.length);
  }
  async function fetchPrices(ids) {
    const sc = mkScope(), want = [...new Set(ids)].filter(id => tradable(id) && !pOf(id));
    if (!want.length) return;
    for (let i = 0; i < want.length; i += 100) {
      const part = want.slice(i, i + 100), ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
      try {
        const r = await fetch(`${UNI}/${encodeURIComponent(sc.key)}/${part.join(',')}?listings=20&entries=20`, { signal: ac.signal });
        const j = r.status === 404 ? {} : r.ok ? await r.json() : Promise.reject(new Error('시세 서버 응답 ' + r.status));
        const items = part.length === 1 ? { [part[0]]: j } : (j.items || {});
        if (j.worldName) WN[sc.key] = j.worldName;
        part.forEach(id => { const x = items[id] || {}; PC.set(pKey(sc, id), { t: Date.now(), v: avgOf(x.recentHistory || []) ?? avgOf(x.listings || []) }); });
      } finally { clearTimeout(to); }
    }
  }
  function wantPrices() {
    clearTimeout(prT);
    prT = setTimeout(() => {
      if (!body || !MD || !MD.mats.length || prBusy) return;
      const ids = MD.mats.map(o => o.id);
      if (ids.every(id => pOf(id) || (TRD && !tradable(id)))) { paintPrices(); return; }
      prBusy = true; prFail = false; paintPrices();
      loadTrd().then(() => fetchPrices(ids)).then(() => { prBusy = false; paintPrices(); }, () => { prBusy = false; prFail = true; paintPrices(); });
    }, 250);
  }
  function priceCell(o) {
    if (TRD && !tradable(o.id)) return '<span class="pu na">거래 불가</span>';
    const c = pOf(o.id);
    if (c) return c.v == null ? '<span class="pu na">매물 없음</span>' : `<span class="pu">개당 ${num(c.v)}길</span><span class="pt">${num(c.v * o.q)}길</span>`;
    return prFail ? '<span class="pu na">시세 없음</span>' : '<span class="pu na">시세 불러오는 중</span>';
  }
  // 고른 재료 장터 금액 합계 (모르는 것은 빼고 · some = 하나라도 모름)
  function mkSum(L) { let v = 0, n = 0, miss = 0; L.forEach(o => { if (TRD && !tradable(o.id)) return; const c = pOf(o.id); if (c && c.v != null) { v += c.v * o.q; n++; } else miss++; }); return { v, n, miss }; }
  const sumTxt = L => { const s = mkSum(L); if (!L.length) return '0길'; if (!s.n) return prBusy ? '시세 불러오는 중' : prFail ? '시세 없음' : '—'; return `${s.miss ? '약 ' : ''}${num(s.v)}길`; };
  function paintPrices() {
    if (!body || !MD) return;
    const by = new Map(MD.mats.map(o => [o.id, o]));
    body.querySelectorAll('[data-pr]').forEach(el => { const o = by.get(+el.dataset.pr); if (o) el.innerHTML = priceCell(o); });
    body.querySelectorAll('[data-pt]').forEach(el => { const L = secList(el.dataset.pt); if (L) el.textContent = sumTxt(L.filter(o => !S.skip[o.id])); });
    const sc = body.querySelector('[data-psrv]'); if (sc) sc.textContent = '장터 기준 ' + (mkScope().name || '고른 서버');
  }

  /* ---------- 🔔 알람 (채집 도우미와 같은 엔진) ---------- */
  let GA = window.JamGathAlarm || null, gaP = null, gaBad = false;
  function loadGA() {
    if (GA) return Promise.resolve(GA);
    const H = window.JamHub && window.JamHub.gathAlarm;
    return gaP || (gaP = (H ? H() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-alarm.js?v=' + VER; s.onload = () => window.JamGathAlarm ? ok(window.JamGathAlarm) : no(new Error('알람 코드를 못 받았어요')); s.onerror = () => no(new Error('알람 코드를 못 받았어요')); document.head.appendChild(s); }))
      .then(a => { GA = a; gaBad = false; return a; }, e => { gaP = null; gaBad = true; throw e; }));
  }
  const alOf = nid => GA ? GA.get(nid) : null;
  function bellHtml(o, small) {
    if (gaBad || !o.tm || !o.loc) return '';
    const a = alOf(o.loc.nid), on = !!a;
    return `<button type="button" class="bl${small ? ' sm' : ''}${on ? (a.on ? ' on' : ' pz') : ''}" data-bell="${o.loc.nid}" data-it="${o.id}" aria-pressed="${on}" aria-label="${esc(o.r[0])} 알람" title="${on ? '알람을 걸어 뒀어요 · 누르면 지워요' : '열리기 전에 알려 드려요'}">${BELL}</button>`;
  }
  function nodeOf(o) {
    const z = WH.Z[o.loc.z], T = WH.T[o.loc.nid];
    return { n: { id: o.loc.nid, t: T[0].slice(), up: T[1], z: o.loc.z, x: o.loc.x, y: o.loc.y, kind: KIND[o.kind] || 'unspoiled', items: [{ id: o.id, ko: o.r[0], icon: o.r[1] }] }, Z: { [o.loc.z]: { ko: z ? z[0] : '' } } };
  }
  function syncBells() {
    if (!body) return;
    body.querySelectorAll('[data-bell]').forEach(b => { const a = alOf(b.dataset.bell), on = !!a; b.classList.toggle('on', on && a.on); b.classList.toggle('pz', on && !a.on); b.setAttribute('aria-pressed', on); b.title = on ? '알람을 걸어 뒀어요 · 누르면 지워요' : '열리기 전에 알려 드려요'; });
    const ab = body.querySelector('[data-bellall]'); if (ab) { const L = timedStops(); const all = L.length && L.every(o => alOf(o.loc.nid)); ab.textContent = all ? '🔔 시간제 알람 모두 끄기' : '🔔 시간제 알람 모두 켜기'; }
    const ac = body.querySelector('[data-alc]'); if (ac) ac.textContent = MD ? new Set(MD.mats.filter(o => o.tm && o.loc && alOf(o.loc.nid)).map(o => o.loc.nid)).size : 0;
  }
  const timedStops = () => (MD ? MD.mats.filter(o => o.tm && o.loc && !S.skip[o.id]) : []);
  function bell(btn) {
    const o = MD && MD.mats.find(x => x.id === +btn.dataset.it); if (!o || !o.tm) return;
    loadGA().then(G => { const { n, Z } = nodeOf(o); const on = G.toggle(n, Z); toast(on ? '알람을 걸었어요 · 오른쪽 위 🔔 에서 바꿀 수 있어요' : '알람을 지웠어요'); syncBells(); }, () => { toast('알람을 못 불러왔어요'); redrawSide(); });
  }
  function bellAll() {
    const L = timedStops(); if (!L.length) return;
    loadGA().then(G => {
      const seen = new Set(), U = L.filter(o => !seen.has(o.loc.nid) && seen.add(o.loc.nid));
      const todo = U.filter(o => !G.has(o.loc.nid));
      if (!todo.length) { U.forEach((o, i) => G.remove(o.loc.nid, i < U.length - 1)); toast(`${U.length}곳 알람을 지웠어요`); }
      else { todo.forEach((o, i) => { const { n, Z } = nodeOf(o); G.add(n, Z, null, i < todo.length - 1); }); toast(todo.length > 1 ? `${todo.length}곳에 알람을 걸었어요` : '알람을 걸었어요'); }
      syncBells();
    }, () => toast('알람을 못 불러왔어요'));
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
  const xy = p => `<span class="tn">X${p.x.toFixed(1)} Y${p.y.toFixed(1)}</span>`;
  function whereTxt(o, now) {
    const r = o.r, p = o.loc;
    if (r[7]) return '여러 채집터에서 나와요';
    if (!p) return r[2] > 0 ? '상점에서 살 수 있어요' : (r[3] || r[6]) ? (r[6] >= 1000 ? '작살 · 위치 정보가 아직 없어요' : '위치 정보가 아직 없어요') : '상점 · 채집 · 낚시 정보가 없어요';
    const zn = esc(WH.Z[p.z][0]);
    if (o.tm) return `${etWin(nextWin(WH.T[p.nid], now))} · ${zn} · ${xy(p)}`;
    if (p.spot != null) return `${esc(p.spot)} · ${zn} · ${xy(p)}${p.bait ? ' · 미끼 ' + esc(p.bait) : ''}${p.et ? ` · ET ${p.et[0]}~${p.et[1]}시` : ''}${p.w ? ' · 날씨 조건' : ''}`;
    return `${zn} · ${xy(p)}`;
  }
  function tagsOf(o) {
    const r = o.r, t = [];
    if (o.tm) t.push('<span class="pl tt">⏰ 시간제</span>');
    else if (o.loc && o.loc.spot == null) t.push('<span class="pl ta">언제든</span>');
    if (r[2] > 0) t.push(`<span class="pl tb" title="개당 ${num(r[2])}길">상점 ${num(r[2] * o.q)}길</span>`);
    if (r[3]) t.push(`<span class="pl tg g${r[3]}">${GJ[r[3]]}${r[4] ? ' Lv ' + r[4] : ''}${r[5] ? ' ' + '★'.repeat(r[5]) : ''}</span>`);
    if (r[6]) t.push(`<span class="pl tf">${r[6] >= 1000 ? '작살' : '낚시'}${r[6] % 1000 ? ' Lv ' + (r[6] % 1000) : ''}</span>`);
    return t.join('');
  }
  function matRow(o, now) {
    const off = !!S.skip[o.id], r = o.r;
    const vd = !o.loc && r[2] > 0 && !r[7] ? vendHtml(o.id) : ''; // 상점에서 사는 재료: 파는 곳 줄
    const pick = o.rt ? `<button type="button" class="ck pk${off ? '' : ' on'}" data-pick="${o.id}" aria-pressed="${!off}" aria-label="${esc(r[0])} 길안내에 ${off ? '넣기' : '빼기'}" title="${off ? '길안내에서 뺐어요 · 누르면 다시 넣어요' : '길안내에 들어가요 · 이미 가지고 있으면 빼 주세요'}"></button>` : '<span class="ck0"></span>';
    return `<div class="mr${o.rt ? ' go' : ''}${off ? ' off' : ''}${o.tm ? ' tm' : ''}${vd ? ' hv' : ''}${HL === o.id ? ' hl' : ''}" data-mid="${o.id}">${pick}${img(o.id, 'mic')}
      <div class="mti"><div class="l1"><span class="mn" title="${esc(r[0])}">${esc(r[0])}</span><span class="mq">×${num(o.q)}</span></div>${vd ? '' : `<div class="l2">${whereTxt(o, now)}</div>`}</div>
      <div class="tgs">${tagsOf(o)}${r[2] > 0 && IT.S[o.id] ? `<button type="button" class="pl tb2 bt" data-bym="${o.id}" aria-label="${esc(r[0])} 직접 만들게요" title="누르면 「직접 만들 중간 재료」로 돌아가요">직접 만들게요</button>` : ''}</div><div class="pr" data-pr="${o.id}" title="최근 거래 최대 20건의 개당 평균이에요 (거래 기록이 없으면 지금 올라온 매물 평균)">${priceCell(o)}</div><div class="al">${bellHtml(o)}</div>${vd}</div>`;
  }
  let SEC = {};
  const secList = k => SEC[k];
  function sideHtml() {
    const m = model(), now = Date.now(), todo = m.todo;
    const head = `<div class="mh"><h3>🧺 가져올 재료</h3>${todo.length ? `<span class="pl nmb cnt">${m.mats.length}</span>` : ''}<span class="sp"></span>${m.mats.some(o => o.rt) ? '<span class="pl pri">☑ 체크한 재료만 길안내에 들어가요</span>' : ''}</div>
      <p class="smt">안 한 레시피 <b>${todo.length}</b>개를 한 번씩 만들 때 드는 재료예요. 중간 재료는 끝까지 풀어서 셌어요.</p>`;
    SEC = {};
    if (!todo.length) return head + `<div class="sbx"><p class="smt">${m.band.length ? '이 구간은 모두 만들었어요. 수고하셨어요!' : '이 구간에는 레시피가 없어요.'}</p></div>`;
    const { G, M } = m.c;
    const tmL = [...G.g16, ...G.g17, ...G.g1].filter(o => o.tm), nt = L => L.filter(o => !o.tm);
    const sec = (key, emo, title, L, extra, note, cls) => {
      if (!L.length) return ''; SEC[key] = L;
      return `<section class="sbx mg mg-${key}${cls ? ' ' + cls : ''}"><div class="sh"><h4><span class="emo" aria-hidden="true">${emo}</span>${title}</h4><span class="pl nmb cnt">${L.length}</span>${extra || ''}<span class="sp"></span><span class="shp">장터 <b data-pt="${key}">${sumTxt(L.filter(o => !S.skip[o.id]))}</b></span></div>${note ? `<p class="smt sn">${note}</p>` : ''}${L.map(o => matRow(o, now)).join('')}</section>`;
    };
    const mids = M.length ? `<section class="sbx mg mg-mid"><div class="sh"><h4><span class="emo" aria-hidden="true">🧪</span>직접 만들 중간 재료</h4><span class="pl nmb cnt">${M.length}</span><span class="sp"></span><span class="shp">숫자는 만드는 횟수예요</span></div>
      <div class="mids">${M.map(o => `<div class="md">${img(o.id, 'mic')}<span class="mn" title="${esc(it(o.id)[0])}">${esc(it(o.id)[0])}</span><span class="mq" title="${o.q}개 필요">×${num(o.n)}</span><span class="tgs"><span class="pl tm">${esc(jobName(o.ct))} Lv ${o.lv}</span>${it(o.id)[2] > 0 ? `<button type="button" class="pl tb2 bt" data-bym="${o.id}" aria-label="${esc(it(o.id)[0])} 상점에서 살게요" title="한 개 ${num(it(o.id)[2])}길 · 누르면 「상점에서 사기」로 옮겨져요">상점에서 살게요</button>` : ''}</span></div>`).join('')}</div></section>` : '';
    return head
      + (!WH && !whErr ? '<p class="smt sn">채집 위치 · 시간제를 불러오는 중이에요…</p>' : '')
      + sec('tm', '⏰', '시간제 채집', tmL, '', '정해진 에오르제아 시각에만 열리는 채집터예요. 🔔 를 켜 두면 열리기 전에 알려 드려요.', 'tsec')
      + sec('g16', '⛏️', '광부로 채집', nt(G.g16)) + sec('g17', '🌿', '원예가로 채집', nt(G.g17)) + sec('g1', '🧺', '채집', nt(G.g1))
      + sec('fish', '🎣', '낚시', G.fish)
      + sec('buy', '🛒', '상점에서 사기', G.buy, `<span class="gil">상점 합계 <b>${num(m.c.gil)}</b>길</span>`)
      + sec('etc', '📦', '그 외', G.etc, '', '상점 · 채집 · 낚시 정보가 없는 재료예요.')
      + mids
      + sec('cry', '💎', '크리스탈', G.cry);
  }
  function sumHtml() {
    const m = model();
    const tot = (RJ[S.j] || []).filter(r => r[1] === S.b).length;
    const tmn = m.mats.filter(o => o.tm).length, alc = new Set(m.mats.filter(o => o.tm && o.loc && alOf(o.loc.nid)).map(o => o.loc.nid)).size;
    const gat = m.mats.filter(o => (o.r[3] || o.r[6]) && !o.r[2] && !o.r[7] && !S.skip[o.id]);
    SEC.gat = gat;
    const x = EXP.find(e => S.b >= e[2] && S.b < e[2] + e[3]);
    return `<div class="ptt"><b>Lv ${esc(IDX.B[S.b])} 준비물</b><span>${x ? x[0] + ' · ' : ''}${S.b + 1}번째 구간</span></div><i class="vl"></i>
      <div class="k"><span>안 한 레시피</span><b>${m.todo.length}<small>/ ${tot}개</small></b><i class="pb" style="--v:${tot ? ((tot - m.todo.length) / tot * 100).toFixed(1) : 0}"></i></div><i class="vl"></i>
      <div class="k"><span>가져올 재료</span><b>${m.mats.length}<small>가지</small></b></div>
      <div class="k"><span>그중 시간제</span><b class="tmc">${tmn}<small>가지 · 알람 <span data-alc>${alc}</span></small></b></div><i class="vl"></i>
      <div class="k"><span>상점에서 살 것</span><b>${num(m.c ? m.c.gil : 0)}<small>길</small></b></div>
      <div class="k w"><span>직접 모으면 아끼는 장터 금액 <span class="pl yd" data-psrv>장터 기준 ${esc(mkScope().name || '고른 서버')}</span></span><b class="gd" data-pt="gat">${sumTxt(gat)}</b></div>
      <span class="sp"></span>
      <label class="tgl"><input type="checkbox" data-buy${S.buy ? ' checked' : ''}><span class="sw" aria-hidden="true"></span><span>살 수 있는 중간 재료는 사기</span></label>`;
  }

  /* ---------- 길안내 그리기 ---------- */
  const MW = 396, MH = 236;
  function mapView(l, li) {
    const sf = l.sf, pts = (l.a ? [l.a] : []).concat(l.stops);
    const xs = pts.map(p => pc(p.x, sf)), ys = pts.map(p => pc(p.y, sf));
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    let sx = Math.max(maxx - minx + 18, (maxy - miny + 16) * MW / MH, 30); sx = Math.min(sx, 100);
    const sy = sx * MH / MW, cl = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
    const x0 = cl((minx + maxx) / 2 - sx / 2, 0, 100 - sx), y0 = cl((miny + maxy) / 2 - sy / 2, 0, Math.max(0, 100 - sy));
    const P = p => [(pc(p.x, sf) - x0) / sx * 100, (pc(p.y, sf) - y0) / sy * 100]; // %
    const line = pts.map(p => { const [a, b] = P(p); return (a * MW / 100).toFixed(1) + ',' + (b * MH / 100).toFixed(1); }).join(' ');
    const f = v => v.toFixed(2) + '%';
    const pins = l.stops.map((s, j) => {
      const [x, y] = P(s), k = l.stops.slice(0, j).filter(t => t.x === s.x && t.y === s.y).length; // 같은 자리 핀은 오른쪽 위로 조금씩 비켜 놓음
      return `<button type="button" class="pin${s.tm ? ' t' : ''}${HL === s.o.id ? ' hl' : ''}" data-hl="${s.o.id}" style="left:${f(x)};top:${f(y)}${k ? `;margin:${-9 * k}px 0 0 ${14 * k}px` : ''}" aria-label="${j + 1}번 ${esc(s.o.r[0])}" title="${esc(s.o.r[0])}">${j + 1}</button>`;
    }).join('');
    const ae = l.a ? (() => { const [x, y] = P(l.a); return `<span class="ae" style="left:${f(x)};top:${f(y)}" aria-hidden="true">🌐</span><span class="aen" style="left:${f(x)};top:calc(${f(y)} + 13px)">${esc(l.a.n)}</span>`; })() : '';
    const v = [x0, y0, sx, sy].map(n => n.toFixed(3)).join(','), MZ = window.JamMapZoom;
    return `<div class="rmap jmz${MZ ? MZ.cls(l.map + '|' + v) : ''}" data-k="${esc(l.map + '|' + v)}" data-v="${v}"><div class="jmz-l" style="${MZ ? MZ.sty(l.map + '|' + v) : ''}"><img class="mimg" src="${MAPURL(l.map)}" alt="" loading="lazy" decoding="async" style="width:${f(100 / sx * 100)};left:${f(-x0 / sx * 100)};top:${f(-y0 / sy * 100)}">
      <svg viewBox="0 0 ${MW} ${MH}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line}" fill="none" stroke="#fff" style="stroke-width:calc(5px/var(--z,1))" stroke-linejoin="round" opacity=".8" vector-effect="non-scaling-stroke"/><polyline points="${line}" fill="none" stroke="#2a2346" style="stroke-width:calc(2.2px/var(--z,1));stroke-dasharray:calc(6px/var(--z,1)) calc(5px/var(--z,1))" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
      ${ae}${pins}</div><span class="mz">${esc(l.zn)}</span><button type="button" class="jmz-0">원래 크기</button></div>`;
  }
  function legCard(l, li, now) {
    const open = l.tm && l.s <= now;
    return `<article class="lg${l.tm ? '' : ' free'}${li === 0 ? ' cur' : ''}" data-leg="${li}">
      <header><span class="ord">${li + 1}</span><div class="lh"><b>${esc(l.zn)}</b><span>${l.a ? `🌐 ${esc(l.a.n)} 로 순간이동` : '에테라이트 정보가 없어요'}</span></div><span class="sp"></span>
        <div class="tw">${l.tm ? `<span class="pl time${open ? ' open' : ''}">⏰ ${etWin(l)}</span><span class="ti" data-ws="${l.s}" data-we="${l.e}">${winTxt(l, now)}</span>` : '<span class="pl ok">언제든</span><span class="ti">지금 바로 모을 수 있어요</span>'}</div></header>
      ${mapView(l, li)}
      <ol class="sl">${l.stops.map((s, j) => `<li class="${HL === s.o.id ? 'hl' : ''}" data-hl="${s.o.id}"><span class="pn${s.tm ? ' t' : ''}">${j + 1}</span>${img(s.o.id, 'mic')}<div class="si"><div class="l1"><b>${esc(s.o.r[0])}</b><span class="q">×${num(s.o.q)}</span></div><span class="l2">${s.o.loc.spot != null ? esc(s.o.loc.spot) + ' · ' : ''}${xy(s)}${s.tm ? ' · ' + etWin(s.w) : ''}${s.o.loc.bait ? ' · 미끼 ' + esc(s.o.loc.bait) : ''}</span></div>${bellHtml(s.o, true) || '<span></span>'}</li>`).join('')}</ol></article>`;
  }
  function stripHtml(R, now) {
    const m = etMin(now), H0 = Math.floor(m / 60), t0 = H0 * 60 * EM, span = 1440 * EM;
    const xOf = t => Math.min(100, Math.max(0, (t - t0) / span * 100)), nowX = xOf(now);
    const lanes = []; let bars = '', marks = '';
    // 지금 갈 곳(열린 시간제 · 언제든)은 「지금」 선 위 한 알약으로 (1~n)
    const nowL = R.legs.map((l, i) => i).filter(i => !R.legs[i].tm || R.legs[i].s <= now);
    R.legs.forEach((l, i) => {
      if (!l.tm) return;
      const a = xOf(l.s), b = xOf(l.e); let k = lanes.findIndex(e => e <= a); if (k < 0) { k = lanes.length < 3 ? lanes.length : 2; } lanes[k] = Math.max(lanes[k] || 0, b + 4);
      bars += `<span class="win" style="left:${a.toFixed(2)}%;width:${Math.max(1, b - a).toFixed(2)}%;top:${k * 22 + 2}px"></span>`;
      if (l.s > now) marks += `<span class="smk" style="left:${a.toFixed(2)}%;top:${k * 22}px">${i + 1}</span>`;
    });
    if (nowL.length) { const a = nowL[0] + 1, b = nowL[nowL.length - 1] + 1; marks += `<span class="smk now${R.legs.some((l, i) => !l.tm && nowL.includes(i)) ? ' f' : ''}${a === b ? '' : ' w'}" style="left:${nowX.toFixed(2)}%;top:0">${a === b ? a : a + '~' + b}</span>`; }
    let ticks = ''; for (let h = H0 + 1; h <= H0 + 24; h++) if (h % 6 === 0) ticks += `<span class="tk" style="left:${xOf(h * 60 * EM).toFixed(2)}%">${h % 24}시</span>`;
    const nl = Math.max(1, lanes.length);
    const chips = R.legs.map((l, i) => `<span class="oc${l.tm ? '' : ' f'}"><span class="on">${i + 1}</span><b>${l.tm ? (l.s <= now ? '지금' : 'ET ' + etTxt(l.sm)) : '지금'}</b><span class="oz">${esc(l.zn)}</span></span>`).join('');
    return `<div class="strip"><div class="st2" style="height:${nl * 22 + 6}px" data-t0="${t0}">${ticks}<span class="nowl" style="left:${nowX.toFixed(2)}%;height:${nl * 22 + 14}px"></span>${bars}${marks}</div><div class="ocs">${chips}</div></div>`;
  }
  function routeHtml() {
    const now = Date.now();
    const h = `<div class="rh"><h3>🗺️ 지도 길안내</h3><span class="sp"></span><span class="pl dark">지금 ET <span data-etnow>${etTxt(etMin(now))}</span></span></div>`;
    if (!MD || !MD.c) { RSIG = ''; return h + '<p class="smt">안 한 레시피가 있으면 모을 곳을 지도에 이어 드려요.</p>'; }
    if (!WH) { RSIG = ''; return h + `<div class="em sm">${whErr ? '채집 위치를 못 불러왔어요' : '길안내 불러오는 중…'}</div>`; }
    const R = route(now); RSIG = rsig(R) + '#' + Math.floor(etMin(now) / 60);
    const buy = MD.c.G.buy, tmn = R.legs.reduce((a, l) => a + l.stops.filter(s => s.tm).length, 0);
    const sg = shopGroups(buy), chip = o => `<span class="mc">${img(o.id, 'iic')}<span class="mcn">${esc(o.r[0])}</span><em>×${num(o.q)}</em></span>`;
    const shop = buy.length ? `<div class="shopbox"><div class="sbh">🛒 상점에서 살 것 <span class="pl nmb cnt">${buy.length}</span><span class="sp"></span><b>${num(MD.c.gil)}길</b></div>${sg.G.length ? `${sg.G.some(g => g.L.length > 1) ? '<p class="smt sn">같은 상인이 파는 재료끼리 묶었어요. 한 곳에서 한 번에 사시면 돼요.</p>' : ''}
      ${sg.G.map(g => `<div class="sg"><div class="sgh">${vHtml(g.pi)}<span class="pl nmb cnt">${g.L.length}</span>${frHtml(g.pi, g.L.map(o => o.id))}<b class="sgg">${num(g.gil)}길</b></div><div class="chips">${g.L.map(chip).join('')}</div></div>`).join('')}
      ${sg.no.length ? `<div class="sg"><div class="sgh"><span class="vz">파는 곳 정보가 아직 없는 재료예요</span><span class="pl nmb cnt">${sg.no.length}</span></div><div class="chips">${sg.no.map(chip).join('')}</div></div>` : ''}` : `<div class="chips">${buy.map(chip).join('')}</div>`}</div>` : '';
    const nol = R.nol.length ? `<p class="smt sn nol">지도에 없는 재료: ${R.nol.map(o => esc(o.r[0])).join(' · ')} (위치 정보가 아직 없어요)</p>` : '';
    if (!R.legs.length) return h + `<p class="smt">${MD.mats.some(o => o.rt) ? '길안내에 넣은 채집 재료가 없어요. 재료 줄의 체크를 켜 주세요.' : '이 구간 재료는 채집하지 않아도 돼요.'}</p>` + nol + shop;
    return h + `<div class="rsub">${tmn ? `<span class="pl time">⏰ 시간제 ${tmn}곳</span>` : ''}<span class="pl gray">지도 ${new Set(R.legs.map(l => l.z)).size}장 · 순간이동 ${R.legs.length}번</span><span class="pl gray">들를 곳 ${R.legs.reduce((a, l) => a + l.stops.length, 0)}곳</span></div>
      <p class="rule">순서: 지금 열린 시간제 → 언제든 모을 수 있는 곳 → 곧 열리는 시간제 순이에요. 같은 지도에 시간제가 있으면 그때 함께 모아요.</p>
      ${stripHtml(R, now)}
      <div class="lgs">${R.legs.map((l, i) => legCard(l, i, now)).join('')}</div>${nol}${shop}
      <div class="rfoot">${tmn && !gaBad ? '<button type="button" class="cp sm" data-bellall>🔔 시간제 알람 모두 켜기</button>' : ''}<button type="button" class="cp sm" data-copy>📋 길안내 복사</button></div>`;
  }
  function copyRoute() {
    const now = Date.now(), R = route(now); if (!R.legs.length) return;
    const t = R.legs.map((l, i) => `${i + 1}. ${l.zn}${l.a ? ` (🌐 ${l.a.n})` : ''}${l.tm ? ` · ${etWin(l)}` : ' · 언제든'}\n` + l.stops.map((s, j) => `   ${j + 1}) ${s.o.r[0]} ×${s.o.q} · X${s.x.toFixed(1)} Y${s.y.toFixed(1)}${s.tm ? ' · ' + etWin(s.w) : ''}`).join('\n')).join('\n');
    const sg = MD && MD.c ? shopGroups(MD.c.G.buy).G : [];
    const st = sg.length ? '\n🛒 상점에서 살 것\n' + sg.map(g => { const f = vFr(g.pi, g.L.map(o => o.id)); return `   ${vTxt(g.pi)}${f ? ` (${frTxt(f)})` : ''}: ${g.L.map(o => `${o.r[0]} ×${o.q}`).join(', ')}`; }).join('\n') : '';
    const ok = () => toast('길안내를 복사했어요'), no = () => toast('복사하지 못했어요');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t + st).then(ok, no); else no();
  }

  // 직업 선 그림 (직접 그림): 목수 · 대장장이 · 갑주제작사 · 보석공예가 · 가죽공예가 · 재봉사 · 연금술사 · 요리사
  const JIC = [
    '<path d="M3 8.2h5v6.2H3z"/><path d="M8 9l13 2v3l-1.6 1.6-1.6-1.6-1.6 1.6-1.6-1.6-1.6 1.6-1.6-1.6L9.8 15.6 8 14z"/>',
    '<path d="M13.6 3.4l6.2 6.2-2.9 2.9-6.2-6.2z"/><path d="M12.6 9.4 4 18l2 2 8.6-8.6"/>',
    '<path d="M12 3l7.5 2.8v5.4c0 4.6-3.1 8-7.5 9.8-4.4-1.8-7.5-5.2-7.5-9.8V5.8z"/><path d="M12 7.5v9M8.5 11h7"/>',
    '<path d="M7 4h10l4 5.5L12 21 3 9.5z"/><path d="M3 9.5h18M9.6 4 8 9.5 12 21l4-11.5L14.4 4"/>',
    '<path d="M7 3.5c1.6 1.2 3.2 1.6 5 1.6s3.4-.4 5-1.6l3 3.2L17.6 9c.7 2 .7 4 0 6l2.4 2.3-3 3.2c-1.6-1.2-3.2-1.6-5-1.6s-3.4.4-5 1.6l-3-3.2L6.4 15c-.7-2-.7-4 0-6L4 6.7z"/>',
    '<path d="M4.5 19.5 17.6 6.4"/><circle cx="18.6" cy="5.4" r="1.7"/><path d="M19.4 6.9c2.3 3.3.9 6.6-2.5 7.2-3.3.6-4.5 3.1-2.9 5.4"/>',
    '<path d="M9.5 3h5M10.5 3v6.2L5 18.6A1.6 1.6 0 0 0 6.4 21h11.2a1.6 1.6 0 0 0 1.4-2.4L13.5 9.2V3"/><path d="M7.7 15h8.6"/>',
    '<circle cx="9.5" cy="13.5" r="6"/><path d="M14.4 9.9 21 4.5"/><path d="M6.6 13.5a2.9 2.9 0 0 1 2.9-2.9"/>'
  ];
  const EXP = [['신생', '1~50', 0, 10], ['창천', '51~60', 10, 2], ['홍련', '61~70', 12, 2], ['칠흑', '71~80', 14, 2], ['효월', '81~90', 16, 2], ['황금', '91~100', 18, 2]];
  const jTot = ct => IDX.N[ct].reduce((a, b) => a + b, 0), jDn = ct => Object.values(S.done).filter(v => v === ct).length;
  const allTxt = () => `전체 ${num(Object.keys(S.done).length)} / ${num(IDX.N.reduce((a, r) => a + r.reduce((x, y) => x + y, 0), 0))}`;
  /* ---------- 고른 칸 바탕이 미끄러져 감 (직업 · 레벨 구간 · 전체/안 한 것/한 것) ----------
   * 묶음마다 바탕 <i class="sld"> 하나. 다시 그리기 전 자리(움직이던 중이면 그 순간의 자리)를 적어 뒀다가 거기서 새 칸으로 감 */
  const SLD = '<i class="sld" aria-hidden="true"></i>', SG = ['.jobs', '.bands', '.fseg'], SP = {};
  let slB = null, slRO = null;
  function slKeep() {
    if (!body) return;
    SG.forEach(g => { const el = body.querySelector(g), k = el && el.querySelector(':scope>.sld'); if (!k || k.style.opacity !== '1') return; const m = new DOMMatrixReadOnly(getComputedStyle(k).transform); SP[g] = [m.m41, m.m42, k.offsetWidth, k.offsetHeight]; });
    const sc = body.querySelector('.scr'); if (sc) SP.x = sc.scrollLeft;
  }
  function slGo(still) {
    if (!body) return; const rm = still || RM();
    SG.forEach(g => {
      const el = body.querySelector(g), k = el && el.querySelector(':scope>.sld'), b = el && el.querySelector(':scope>.on'); if (!k) return;
      if (!b || !b.offsetWidth) { k.style.opacity = '0'; delete SP[g]; return; }
      const to = [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight], fr = SP[g], mv = fr && !rm && fr.some((v, i) => Math.abs(v - to[i]) > .5);
      const put = p => { k.style.transform = `translate(${p[0]}px,${p[1]}px)`; k.style.width = p[2] + 'px'; k.style.height = p[3] + 'px'; };
      k.style.transition = 'none'; put(mv ? fr : to); k.style.opacity = '1'; void k.offsetWidth; k.style.transition = ''; if (mv) put(to); SP[g] = to;
      if (mv) { b.classList.remove('sgo'); void b.offsetWidth; b.classList.add('sgo'); }
    });
    const lv = body.querySelector('.lvc'); // 아래 꼭지도 같이
    if (lv) { if (slB != null && slB !== S.b && !rm) { lv.style.setProperty('--b', slB); void getComputedStyle(lv.querySelector('.sum'), '::before').left; } lv.style.setProperty('--b', S.b); slB = S.b; }
  }
  function chipsJob() {
    return SLD + IDX.J.map(([, nm], ct) => {
      const tot = jTot(ct), dn = jDn(ct), full = tot && dn >= tot, p = tot ? dn / tot * 100 : 0;
      return `<button type="button" class="jb${S.j === ct ? ' on' : ''}${full ? ' full' : ''}${dn ? '' : ' zero'}" data-j="${ct}" aria-pressed="${S.j === ct}" aria-label="${esc(nm)} ${tot}개 가운데 ${dn}개 만들었어요" style="--v:${p.toFixed(1)}"><span class="rg"><svg class="ro" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="rf" cx="22" cy="22" r="19" pathLength="100" transform="rotate(-90 22 22)"/></svg><svg class="ji" viewBox="0 0 24 24" aria-hidden="true">${full ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : JIC[ct] || ''}</svg></span><span class="tx"><span class="jn">${esc(nm)}</span><span class="ct">${full ? '모두 완료' : `${num(dn)} / ${num(tot)}`}</span></span></button>`;
    }).join('');
  }
  function bandDn() { const dn = IDX.B.map(() => 0); (RJ[S.j] || []).forEach(r => { if (isDone(r[0])) dn[r[1]]++; }); return dn; }
  function chipsBand() {
    const dn = bandDn();
    return SLD + IDX.B.map((nm, b) => { const n = IDX.N[S.j][b]; if (!n) return `<span class="bc no"><span class="bcl">${esc(nm)}</span><span class="bb"></span><span class="bn">없음</span></span>`; const all = dn[b] >= n, on = S.b === b && !S.q.trim();
      return `<button type="button" class="bc${on ? ' on' : ''}${all ? ' full' : ''}" data-b="${b}" aria-pressed="${on}" aria-label="레벨 ${esc(nm)}, ${n}개 가운데 ${dn[b]}개 만들었어요" style="--v:${(dn[b] / n * 100).toFixed(1)}"><span class="bcl">${esc(nm)}</span><span class="bb"></span><span class="bn">${all ? '✓ ' + n : dn[b] + '/' + n}</span></button>`; }).join('');
  }
  function miniBand() { // 폰: 구간 줄을 옆으로 밀어 보니까, 전체 모습을 한 줄로
    const dn = bandDn(); return IDX.B.map((nm, b) => `<i class="${S.b === b && !S.q.trim() ? 'on' : ''}" style="--v:${IDX.N[S.j][b] ? (dn[b] / IDX.N[S.j][b] * 100).toFixed(1) : 0}"></i>`).join('');
  }
  function lvHead() {
    const tot = jTot(S.j), dn = jDn(S.j);
    return `<h3>레벨 구간</h3><span class="pl nmb bd">${esc(jobName(S.j))} ${num(dn)} / ${num(tot)}</span><span class="ob" style="--v:${tot ? (dn / tot * 100).toFixed(1) : 0}"></span><span class="sp"></span><span class="lgd" aria-hidden="true"><span><i class="a"></i>다 만든 구간</span><span><i class="b"></i>지금 보는 구간</span><span><i class="c"></i>아직</span></span>`;
  }
  function segHtml() { // 전체 · 안 한 것 · 한 것 (지금 보는 구간, 찾는 중이면 찾은 것 안에서 센 개수)
    const f0 = S.f; S.f = 'all'; const L = rowsOf(); S.f = f0; const d = L.filter(r => isDone(r[0])).length;
    return SLD + [['all', '전체', L.length], ['todo', '안 한 것', L.length - d], ['done', '한 것', d]].map(([k, t, n]) => `<button type="button" class="fs${S.f === k ? ' on' : ''}" data-f="${k}" aria-pressed="${S.f === k}">${t}<span class="cn">${n}</span></button>`).join('');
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
    return `<div class="mh"><h3>📜 레시피</h3><span class="pl nmb cnt">${L.length}</span></div><div class="lh"><button type="button" class="ck${all ? ' on' : ''}" data-all aria-pressed="${!!all}" aria-label="지금 보이는 ${L.length}개 ${all ? '체크 모두 지우기' : '모두 체크'}"${L.length ? '' : ' disabled'}></button><span class="lt" data-all>전체 체크</span><span class="lc">${q ? `${esc(jobName(S.j))} 모든 구간에서 ${L.length}개 찾았어요` : `지금 보이는 ${L.length}개`}</span></div>
      <div class="ls" data-list>${listHtml(L)}</div>`;
  }
  const tabBtn = (k, t, n) => `<button type="button" role="tab" class="cp sm${S.tab === k ? ' on' : ''}" data-tab="${k}" aria-selected="${S.tab === k}">${t}${n != null ? `<span class="cn">${n}</span>` : ''}</button>`;
  function draw() {
    if (!body) return;
    if (!IDX || !IT || !RJ[S.j]) { body.innerHTML = err ? `<div class="em"><b>제작수첩을 못 불러왔어요</b><br>${esc(err.message)}</div>` : '<div class="em">제작수첩 불러오는 중…</div>'; return; }
    if (!IDX.N[S.j][S.b]) { const b = IDX.N[S.j].findIndex(n => n > 0); S.b = b < 0 ? 0 : b; }
    const R = RJ[S.j], bandTodo = R.filter(r => r[1] === S.b && !isDone(r[0])).length;
    const side = sideHtml(); slKeep();
    body.innerHTML = `<div class="hd"><h2>🔨 제작수첩</h2><span class="all" data-alln>${allTxt()}</span><span class="sp"></span><span class="loc">${syTxt()}</span></div>
      <div class="jobs" role="group" aria-label="제작 직업">${chipsJob()}</div>
      <section class="lvc" aria-label="레벨 구간" style="--b:${S.b}"><div class="lvh">${lvHead()}</div><div class="mini" aria-hidden="true">${miniBand()}</div>
        <div class="scr"><div class="scin"><div class="ex" aria-hidden="true">${EXP.map(e => `<span style="grid-column:span ${e[3]}">${e[0]} <em>${e[1]}</em></span>`).join('')}</div><div class="bands" role="group" aria-label="수첩 구간">${chipsBand()}</div></div></div>
        <div class="sum" data-sum>${sumHtml()}</div></section>
      <div class="fl"><div class="fseg" role="group" aria-label="보기">${segHtml()}</div>
        <label class="qbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" class="qi" data-q placeholder="레시피 이름 찾기 (모든 구간)" value="${esc(S.q)}" aria-label="레시피 이름 찾기"></label></div>
      <div class="tabs" role="tablist">${tabBtn('list', '레시피')}${tabBtn('mat', '재료 모아 보기', bandTodo)}${tabBtn('route', '🗺️ 길안내')}</div>
      <div class="gr t-${S.tab}"><div class="mn2" data-main>${listBlock()}</div><div class="sd" data-side>${side}</div><aside class="rt" data-route>${routeHtml()}</aside></div>`;
    slGo(); wireMore(); after(); bandSee();
    if (slRO) { slRO.disconnect(); const w = body.querySelector('.jobs'); let w0 = w.offsetWidth; slRO.observe(w); slRO.cb = () => { if (w.offsetWidth !== w0) { w0 = w.offsetWidth; slGo(true); } }; }
  }
  // 고른 구간이 가운데로 (옆으로 밀어 보는 좁은 화면)
  function bandSee() { const w = body.querySelector('.scr'), c = w && w.querySelector('.bc.on'); if (!c || w.scrollWidth <= w.clientWidth + 2) return; const x = c.offsetLeft - (w.clientWidth - c.offsetWidth) / 2; if (SP.x != null && !RM()) { w.scrollLeft = SP.x; w.scrollTo({ left: x, behavior: 'smooth' }); } else w.scrollLeft = x; }
  // 그린 뒤: 시세 · 알람 · 시계
  function after() {
    wantPrices();
    if (MD && MD.mats.some(o => o.tm) && !GA && !gaBad) loadGA().then(syncBells, () => { redrawSide(); redrawRoute(); });
    tick();
  }
  function redrawSide() {
    const sd = body && body.querySelector('[data-side]'); if (!sd) return;
    const y = sd.scrollTop; sd.innerHTML = sideHtml(); sd.scrollTop = y;
    const sm = body.querySelector('[data-sum]'); if (sm) patch(sm, sumHtml());
  }
  function redrawRoute() {
    const rt = body && body.querySelector('[data-route]'); if (!rt) return;
    const y = rt.scrollTop; rt.innerHTML = routeHtml(); rt.scrollTop = y;
  }
  function redrawList() {
    const m = body && body.querySelector('[data-main]'); if (!m) return draw();
    m.innerHTML = listBlock(); wireMore();
    redrawTop();
  }
  function refresh() { // 체크 뒤: 스크롤 지키며 다시 그림
    const y = host ? host.scrollTop : 0, wy = scrollY; draw(); if (host) host.scrollTop = y; if (scrollY !== wy) scrollTo(0, wy);
  }
  // 바뀐 곳만 고치기 (속성 · 글) — 진행 고리와 막대(--p)가 새로 그려지지 않고 이어서 차오르게
  function patch(el, html) { if (!el) return; const t = document.createElement('template'); t.innerHTML = html; morph(el, t.content); }
  function morph(x, y) {
    const a = [...x.childNodes], b = [...y.childNodes];
    if (a.length !== b.length || a.some((n, i) => n.nodeType !== b[i].nodeType || n.nodeName.toLowerCase() !== b[i].nodeName.toLowerCase())) { x.replaceChildren(...b.map(n => document.importNode(n, true))); return; }
    a.forEach((n, i) => {
      const m = b[i]; if (n.className === 'sld') return; // 미끄러지는 바탕은 자리를 스스로 정함
      if (n.nodeType !== 1) { if (n.nodeValue !== m.nodeValue) n.nodeValue = m.nodeValue; return; }
      if (n.isEqualNode(m)) return;
      [...n.attributes].forEach(at => { if (!m.hasAttribute(at.name)) n.removeAttribute(at.name); });
      [...m.attributes].forEach(at => { if (n.getAttribute(at.name) !== at.value) n.setAttribute(at.name, at.value); });
      morph(n, m);
    });
  }
  function redrawTop() { // 고리 · 구간 · 개수
    const q = x => body.querySelector(x), an = q('[data-alln]'); if (an) an.textContent = allTxt();
    slKeep(); patch(q('.jobs'), chipsJob()); patch(q('.lvh'), lvHead()); patch(q('.mini'), miniBand()); patch(q('.bands'), chipsBand()); patch(q('.fseg'), segHtml()); slGo();
  }
  function afterCheck() { // 체크 뒤: 줄 · 개수 · 칩 · 재료 · 길안내만 그 자리에서 고침 (취소선 애니메이션이 보이게)
    if (!body || !IDX || !RJ[S.j]) return refresh();
    body.querySelectorAll('.rw[data-rid]').forEach(w => {
      const d = isDone(+w.dataset.rid); if (w.classList.contains('dn') === d) return;
      w.classList.toggle('dn', d); const b = w.querySelector('[data-ck]'), n = w.querySelector('.nm b');
      if (b) { b.classList.toggle('on', d); b.setAttribute('aria-pressed', d); b.setAttribute('aria-label', `${n ? n.title : ''} ${d ? '체크 지우기' : '만들었어요'}`); }
    });
    redrawTop();
    const all = curL.length && curL.every(r => isDone(r[0])), ab = body.querySelector('button[data-all]');
    if (ab) { ab.classList.toggle('on', !!all); ab.setAttribute('aria-pressed', !!all); ab.setAttribute('aria-label', `지금 보이는 ${curL.length}개 ${all ? '체크 모두 지우기' : '모두 체크'}`); }
    const mc = body.querySelector('[data-tab="mat"] .cn'); if (mc) mc.textContent = (RJ[S.j] || []).filter(r => r[1] === S.b && !isDone(r[0])).length;
    redrawSide(); redrawRoute(); after();
    if (S.f !== 'all') { clearTimeout(ckT); ckT = setTimeout(() => { if (body) refresh(); }, RM() ? 0 : 450); } // 「안 한 것/한 것」: 선이 다 그어진 뒤 빼기
  }
  /* ---------- 시계 (1초마다: ET · 「지금」 선 · 남은 시간 · 창이 닫히거나 ET 시가 바뀌면 길안내 다시) ---------- */
  function tick() {
    clearTimeout(tickT);
    if (!body || !body.isConnected) return;
    const now = Date.now(), rt = body.querySelector('[data-route]');
    if (rt && WH && MD && MD.c) {
      const R = route(now), sg = rsig(R) + '#' + Math.floor(etMin(now) / 60);
      if (sg !== RSIG) redrawRoute();
      else {
        const e = rt.querySelector('[data-etnow]'); if (e) e.textContent = etTxt(etMin(now));
        const st = rt.querySelector('[data-t0]'), nl = st && st.querySelector('.nowl');
        if (nl) { const x = Math.min(100, Math.max(0, (now - +st.dataset.t0) / (1440 * EM) * 100)); nl.style.left = x.toFixed(2) + '%'; st.querySelectorAll('.smk.now').forEach(k => { k.style.left = x.toFixed(2) + '%'; }); }
        rt.querySelectorAll('[data-ws]').forEach(el => { el.textContent = winTxt({ s: +el.dataset.ws, e: +el.dataset.we }, now); });
      }
    } else if (rt) { const e = rt.querySelector('[data-etnow]'); if (e) e.textContent = etTxt(etMin(now)); }
    tickT = setTimeout(tick, 1000 - (now % 1000) + 5);
  }
  function setHL(id, from) {
    HL = HL === id ? 0 : id;
    body.querySelectorAll('[data-mid],[data-hl]').forEach(el => el.classList.toggle('hl', HL !== 0 && +(el.dataset.mid || el.dataset.hl) === HL));
    if (!HL) return;
    // 반대쪽 목록에서 보이게 (화면 전체는 움직이지 않고 그 칸 안에서만)
    const box = body.querySelector(from === 'route' ? '[data-side]' : '[data-route]'), el = box && box.querySelector(from === 'route' ? `[data-mid="${HL}"]` : `li[data-hl="${HL}"]`);
    if (box && el && box.scrollHeight > box.clientHeight + 4) { const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - box.clientHeight / 3; }
  }
  function pickJob(j) {
    S.j = j; S.q = ''; saveS();
    if (RJ[j]) { S.b = Math.min(S.b, IDX.B.length - 1); draw(); return; }
    // 처음 고른 직업: 받는 동안 지금 화면을 두고 바탕만 먼저 옮김
    if (body && body.querySelector('.jobs')) { slKeep(); patch(body.querySelector('.jobs'), chipsJob()); slGo(); need(j).then(() => { if (S.j === j) draw(); }); return; }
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
    const pk = t.closest('[data-pick]'); if (pk) { const id = +pk.dataset.pick; if (S.skip[id]) delete S.skip[id]; else S.skip[id] = 1; saveS(); redrawSide(); redrawRoute(); paintPrices(); syncBells(); return; }
    const bt = t.closest('[data-bym]'); if (bt) { flipBuy(+bt.dataset.bym); return; }
    const bl = t.closest('[data-bell]'); if (bl) { bell(bl); return; }
    if (t.closest('[data-bellall]')) { bellAll(); return; }
    if (t.closest('[data-copy]')) { copyRoute(); return; }
    const vm = t.closest('[data-vm]'); if (vm) { const id = +vm.dataset.vm, on = !VO.has(id); if (on) VO.add(id); else VO.delete(id); vm.setAttribute('aria-expanded', on); vm.setAttribute('aria-label', (vm.getAttribute('aria-label') || '').replace(/(보기|접기)$/, on ? '접기' : '보기')); const l = vm.parentNode.querySelector('.vls'); if (l) l.hidden = !on; return; }
    const hl = t.closest('[data-hl]'); if (hl) { setHL(+hl.dataset.hl, 'route'); return; }
    const mr = t.closest('.mr.go[data-mid]'); if (mr && !t.closest('button,a,input,label')) { setHL(+mr.dataset.mid, 'side'); return; }
  }
  // 중간 재료 하나만 사기 ↔ 만들기 (「모두 사기」가 켜져 있으면 끄고 나머지는 그대로 사는 것으로)
  function flipBuy(id) {
    const buying = S.buy || S.bt[id];
    if (S.buy) { S.buy = false; S.bt = {}; for (const k in IT.S) if (it(+k)[2] > 0) S.bt[k] = 1; }
    if (buying) delete S.bt[id]; else S.bt[id] = 1;
    saveS(); redrawSide(); redrawRoute(); after(); paintPrices(); syncBells();
    if (C.toast) C.toast(`${it(id)[0]} · ${buying ? '직접 만들 재료로 돌려놨어요' : '상점에서 살 것에 넣었어요'}`);
    const el = body.querySelector(`[data-bym="${id}"]`); if (el) el.focus({ preventScroll: true });
  }

  function onInput(ev) {
    if (ev.type === 'input' && ev.target.matches('[data-q]')) { S.q = ev.target.value; redrawList(); }
    else if (ev.type === 'change' && ev.target.matches('[data-buy]')) { S.buy = ev.target.checked; S.bt = {}; saveS(); redrawSide(); redrawRoute(); after(); }
  }
  const onAlarm = () => syncBells();
  const onMkt = () => { paintPrices(); wantPrices(); };

  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jbc-css'; css.textContent = `
.jbc{--ink:#221d3d;--sub:#6b6585;--mute:#9a94b0;--line:#e7e3f3;--pri:#6d4fe0;--ac2:#efedff;--ok:#16a36a;--okb:#effaf4;--card:#fff;--soft:#f4f2fa;--time:#d6487e;--timeb:#fdeaf1;--gold:#8a5a00;--trk:#e9e5f4;--acl:#d6cffc;--pri2:#5a3fd0;--ok2:#0e7f52;--okl:#bfe6d3;--sm1:#f6f4ff;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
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
.jbc .cp:focus-visible,.jbc .ck:focus-visible,.jbc .qi:focus-visible,.jbc .bl:focus-visible,.jbc .pin:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jbc .hd .all{font-size:12.5px;color:var(--sub);font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .jobs,.jbc .bands,.jbc .fseg{position:relative}.jbc .sld{position:absolute;left:0;top:0;z-index:1;pointer-events:none;box-sizing:border-box;opacity:0;transition:transform .28s cubic-bezier(.3,.8,.3,1),width .28s cubic-bezier(.3,.8,.3,1),height .28s cubic-bezier(.3,.8,.3,1)}.jbc .jobs>.on,.jbc .bands>.on,.jbc .fseg>.on{position:relative;z-index:2}
.jbc .jobs>.sld{border-radius:13px;background:var(--ac2);border:1px solid var(--acl)}.jbc .bands>.sld{border-radius:10px;background:var(--pri);box-shadow:0 8px 16px -8px #6d4fe0cc}.jbc .fseg>.sld{border-radius:999px;background:var(--card);box-shadow:0 1px 3px #221d3d26}
.jbc .bands>.sgo{animation:jbcSg .28s ease}.jbc .bands>.sgo .bcl,.jbc .bands>.sgo .bn{animation:jbcSi .28s ease}@keyframes jbcSg{from{border-color:var(--line)}}@keyframes jbcSi{from{color:var(--ink)}}
.jbc .jobs{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;padding:5px;margin-bottom:12px;background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:0 18px 44px -34px #2a2a6a88}
.jbc .jb{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;min-width:0;padding:7px 10px 7px 8px;border:1px solid transparent;border-radius:13px;cursor:pointer;color:var(--ink);transition:background .15s}
.jbc .rg{position:relative;width:44px;height:44px;flex:none;color:var(--sub)}.jbc .rg svg{position:absolute;inset:0;fill:none;stroke:currentColor}.jbc .ro{width:44px;height:44px;stroke-width:3.5}.jbc .ro circle{stroke:var(--trk)}.jbc .ro .rf{stroke:var(--ok);stroke-linecap:round;stroke-dasharray:var(--v) 100;transition:stroke-dasharray .5s ease,opacity .2s}.jbc .zero .rf{opacity:0}
.jbc .rg .ji{inset:12px;width:20px;height:20px;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.jbc .jb .tx{min-width:0;display:flex;flex-direction:column;gap:1px}.jbc .jn{font-size:14px;line-height:20px;font-weight:700;white-space:nowrap;word-break:keep-all}.jbc .ct{font-size:11.5px;line-height:16px;color:var(--sub);font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .jb.on{--trk:var(--acl)}.jbc .jb.on .jn,.jbc .jb.on .rg,.jbc .jb.on .ct{color:var(--pri2)}.jbc .jb.full .rg,.jbc .jb.full .ct{color:var(--ok2)}
@media(hover:hover){.jbc .jb:not(.on):hover{background:var(--soft)}.jbc .bc:not(.on):not(.no):hover{border-color:var(--pri)}}
.jbc .jb:focus-visible,.jbc .bc:focus-visible,.jbc .fs:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jbc .lvc{padding:14px 16px 0;background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:0 18px 44px -34px #2a2a6a88}
.jbc .lvh .pl.nmb{padding:0 8px 1px}.jbc .sum .k .pl.yd{padding-bottom:1px}.jbc .lvh{display:flex;align-items:center;gap:10px;margin-bottom:10px;white-space:nowrap}.jbc .lvh h3{margin:0;font-size:14.5px;line-height:22px}.jbc .lvh .sp{flex:1}
.jbc .ob,.jbc .bb,.jbc .pb{display:block;height:6px;border-radius:99px;background:var(--trk);overflow:hidden}.jbc .ob{flex:0 1 220px}
.jbc .ob::before,.jbc .bb::before,.jbc .pb::before{content:'';display:block;height:100%;width:calc(var(--v,0)*1%);border-radius:99px;background:var(--ok);transition:width .5s ease}
.jbc .lgd{display:flex;gap:12px;font-size:11.5px;color:var(--sub)}.jbc .lgd i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px;background:var(--trk)}.jbc .lgd i.a{background:var(--ok)}.jbc .lgd i.b{background:var(--pri)}
.jbc .mini{display:none}
.jbc .ex,.jbc .bands{display:grid;grid-template-columns:repeat(20,minmax(0,1fr));gap:4px}.jbc .ex{margin-bottom:5px}
.jbc .ex span{display:flex;align-items:center;gap:6px;min-width:0;font-size:11px;line-height:16px;font-weight:700;color:var(--mute);white-space:nowrap}.jbc .ex span::after{content:'';flex:1;height:1px;background:var(--line)}.jbc .ex em{font-style:normal;font-weight:600;font-variant-numeric:tabular-nums}
.jbc .bc{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:6px 4px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);cursor:pointer;transition:border-color .15s,background .2s}
.jbc .bc .bcl{font-size:11.5px;line-height:16px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}.jbc .bc .bb{width:100%}.jbc .bc .bn{font-size:11px;line-height:14px;font-weight:700;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .bc.full{background:var(--okb);border-color:var(--okl)}.jbc .bc.full .bcl,.jbc .bc.full .bn{color:var(--ok2)}.jbc .bc.no{opacity:.45;cursor:default}
.jbc .bc.on{background:transparent;border-color:transparent;transition:none}.jbc .bc.on .bcl,.jbc .bc.on .bn{color:#fff}.jbc .bc.on .bb{background:#ffffff40}.jbc .bc.on .bb::before{background:#fff}
.jbc .fl{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:14px 0 12px}.jbc .fseg{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--trk);flex:none}
.jbc .fs{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:28px;line-height:28px;padding:1px 12px 0;border-radius:999px;font-size:13px;font-weight:700;color:var(--sub);white-space:nowrap;word-break:keep-all;cursor:pointer}.jbc .fs.on{color:var(--ink)}
.jbc .fs .cn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;line-height:18px;min-width:18px;padding:1px 6px 0;margin-top:-1px;border-radius:999px;font-size:11px;font-weight:800;background:#7a72a01f;font-variant-numeric:tabular-nums}.jbc .fs.on .cn{background:var(--ac2);color:var(--pri2)}
.jbc .qbox{display:flex;align-items:center;gap:8px;height:34px;flex:1;max-width:340px;min-width:0;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mute)}.jbc .qbox:focus-within{border-color:var(--pri)}.jbc .qbox svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.jbc .qbox .qi{all:unset;flex:1;min-width:0;height:32px;font-size:13px;color:var(--ink)}.jbc .qbox .qi::placeholder{color:var(--mute)}
.jbc .tabs{display:none;gap:4px;margin-bottom:10px}
/* 요약 띠 */
.jbc .sum{position:relative;display:flex;align-items:center;gap:18px;margin:12px -16px 0;padding:12px 18px 13px;border-top:1px solid var(--line);border-radius:0 0 17px 17px;background:linear-gradient(100deg,var(--sm1),var(--card) 70%)}
.jbc .sum::before{content:'';position:absolute;top:-7px;left:calc(16px + (100% - 32px)*(var(--b) + .5)/20);width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);box-sizing:border-box;background:var(--sm1);border:1px solid var(--line);border-width:1px 0 0 1px;transition:left .28s cubic-bezier(.3,.8,.3,1)}
.jbc .ptt{display:flex;flex-direction:column;gap:3px;flex:none;white-space:nowrap}.jbc .ptt b{font-size:15px;line-height:22px}.jbc .ptt span{font-size:11.5px;line-height:16px;color:var(--sub)}
.jbc .sum .k{display:flex;flex-direction:column;gap:1px;white-space:nowrap}.jbc .sum .k>span{display:flex;align-items:center;gap:6px;height:22px;font-size:12px;color:var(--sub)}.jbc .sum .k b{font-size:19px;line-height:26px;font-variant-numeric:tabular-nums}.jbc .sum .k b small{font-size:12px;color:var(--sub);margin-left:3px;font-weight:700}
.jbc .sum .pb{width:100%;min-width:90px;height:4px;margin:2px 0 -6px}
.jbc .sum .k b.tmc{color:var(--time)}.jbc .sum .k b.gd{color:var(--gold)}.jbc .sum .sp{flex:1}.jbc .sum .vl{width:1px;align-self:stretch;background:var(--line);flex:none}.jbc .sum .tgl{margin-top:0;flex:none}
.jbc .gr{display:grid;grid-template-columns:300px minmax(0,1fr) 452px;gap:16px;align-items:start}
.jbc .mn2,.jbc .sd,.jbc .rt{min-width:0}
.jbc .sd,.jbc .rt{position:sticky;top:8px;max-height:calc(100vh - 16px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}
.jbc .sd{display:grid;gap:10px;padding-bottom:4px;align-content:start}
.jbc .mh{display:flex;align-items:center;gap:6px;margin:0 0 6px;white-space:nowrap}.jbc .mh h3{margin:0;font-size:15px;line-height:22px}.jbc .mh .sp{flex:1}
.jbc .lh{display:flex;align-items:center;gap:10px;padding:2px 12px 8px;white-space:nowrap}.jbc .lt{font-size:13.5px;font-weight:800;cursor:pointer}.jbc .lc{font-size:12px;color:var(--sub);overflow:hidden;text-overflow:ellipsis}
.jbc .ls{display:grid;gap:5px}
.jbc .rw{display:grid;grid-template-columns:24px 30px minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 10px;background:var(--card);border:1px solid var(--line);border-radius:12px;content-visibility:auto;contain-intrinsic-size:auto 50px}
.jbc .rw.dn{background:var(--okb)}.jbc .rw.dn .nm b{color:var(--sub);background-size:100% 1.5px}
.jbc .ck{width:24px;height:24px;border-radius:7px;border:1.5px solid #cfc9e4;background:var(--card);color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:24px;flex:none;position:relative}.jbc .ck.on{background:var(--ok);border-color:var(--ok)}.jbc .ck.on::after{content:'';position:absolute;inset:-1.5px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6.6 12.3l3.7 3.9 7.1-8.1' fill='none' stroke='%23fff' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% 100% no-repeat}.jbc .ck:disabled{opacity:.4;cursor:default}
.jbc .ck.pk{width:20px;height:20px;border-radius:6px}.jbc .ck.pk.on{background:var(--pri);border-color:var(--pri)}.jbc .ck0{width:20px}
.jbc .ic{width:30px;height:30px;border-radius:7px;display:block;background:var(--soft)}
.jbc .ib{display:block;background:var(--soft)}
.jbc .nm{display:flex;flex-direction:column;gap:3px;min-width:0}.jbc .nm b{font-size:13.5px;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;align-self:flex-start;max-width:100%;background:linear-gradient(currentColor,currentColor) no-repeat left 0 top 56%/0% 1.5px;transition:background-size .35s ease,color .35s ease} /* 취소선: 체크하면 왼쪽→오른쪽으로 그어짐 */
.jbc .igs{display:flex;gap:5px;flex-wrap:nowrap;overflow:hidden;min-width:0}
.jbc .ii{display:inline-flex;align-items:center;gap:2px;font-size:11px;color:var(--sub);white-space:nowrap;flex:none}.jbc .ii em{font-style:normal;font-weight:700;font-variant-numeric:tabular-nums}.jbc .iic{width:18px;height:18px;border-radius:4px;display:block;flex:none}.jbc .ii.cr{opacity:.75}
.jbc .lvw{display:flex;align-items:center;gap:4px;white-space:nowrap}
.jbc .pl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;flex:none}
.jbc .pl.nmb{padding-top:1px;font-variant-numeric:tabular-nums}
.jbc .lv{display:inline-block;min-width:40px;text-align:right;font-size:12px;font-weight:700;color:#4a3d9a;white-space:nowrap;font-variant-numeric:tabular-nums}.jbc .pl.bd{background:var(--ac2);color:var(--pri)}.jbc .pl.yd{background:#fff3df;color:#9a5b00}
.jbc .st{color:#e3a21a;font-size:11px;letter-spacing:-1px}
.jbc .em{padding:30px;text-align:center;color:var(--sub)}.jbc .em.sm{padding:20px 10px}.jbc .more{padding:14px;text-align:center;color:var(--sub);font-size:12px}
.jbc .sbx{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px 6px}.jbc .sbx h4{margin:0;font-size:13.5px;line-height:22px;white-space:nowrap;display:flex;align-items:center;gap:6px}.jbc .sbx h4 .emo{font-size:14px}
.jbc .sh{display:flex;align-items:center;gap:6px;margin-bottom:4px;white-space:nowrap}.jbc .sh .sp{flex:1}.jbc .sh .gil{font-size:12px;color:var(--sub);white-space:nowrap}.jbc .sh .gil b{color:#9a5b00;font-variant-numeric:tabular-nums}
.jbc .shp{font-size:12px;color:var(--sub);white-space:nowrap}.jbc .shp b{color:var(--gold);font-variant-numeric:tabular-nums}
.jbc .sbx.tsec{border-color:#f5c9da;background:linear-gradient(180deg,#fff7fa,var(--card) 60px)}
.jbc .smt{margin:0;font-size:12.5px;color:var(--sub);line-height:1.6}.jbc .smt.sn{margin:2px 0 4px;font-size:11.5px}.jbc .smt b{color:var(--ink)}
.jbc .pl.cnt{background:var(--soft);color:var(--sub);min-width:24px;height:20px;line-height:20px;font-size:11px}
.jbc .tgl{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}.jbc .tgl input{position:absolute;opacity:0;width:1px;height:1px}
.jbc .tgl .sw{position:relative;width:34px;height:20px;border-radius:999px;background:#d9d4ea;transition:background .2s;flex:none}.jbc .tgl .sw::after{content:'';position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0003;transition:transform .2s}
.jbc .tgl input:checked+.sw{background:var(--pri)}.jbc .tgl input:checked+.sw::after{transform:translateX(14px)}.jbc .tgl input:focus-visible+.sw{outline:2px solid var(--pri);outline-offset:2px}
/* 재료 줄: 체크 · 아이콘 · 이름/위치 · 알약 · 장터가 · 🔔 */
.jbc .mr{display:grid;grid-template-columns:20px 24px minmax(0,1fr) auto 92px 26px;column-gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}
.jbc .mr.go{cursor:pointer}.jbc .mr.off .mti,.jbc .mr.off .pr,.jbc .mr.off .mic{opacity:.5}
.jbc .mr.hl{background:linear-gradient(90deg,#f1edff,var(--card));box-shadow:inset 3px 0 0 var(--pri);margin:0 -14px;padding-left:14px;padding-right:14px}
.jbc .mic{width:24px;height:24px;border-radius:5px;display:block;flex:none}
.jbc .mti{min-width:0}.jbc .mti .l1{display:flex;align-items:baseline;gap:6px;min-width:0}.jbc .mn{font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis}.jbc .mq{font-size:13px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums;flex:none}
.jbc .mti .l2{font-size:11.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jbc .tn{font-variant-numeric:tabular-nums}
.jbc .tgs{display:flex;gap:4px;justify-content:flex-end}
/* 상점 위치 줄: 📍 NPC · 지역 (X Y) [외 n곳] — 이름 · 지역은 덩어리째 한 줄, 좁으면 덩어리 사이에서만 넘어감 */
.jbc .mr .vd{grid-column:3/-1;margin-top:2px}
.jbc .vd,.jbc .sgh{display:flex;flex-wrap:wrap;align-items:center;gap:0 5px;min-width:0;font-size:11.5px;line-height:20px;color:var(--sub)}
.jbc .vn{font-weight:700;color:var(--ink);white-space:nowrap;word-break:keep-all}.jbc .vz{white-space:nowrap;word-break:keep-all}.jbc .vi{font-size:11px;flex:none;margin-right:-2px}
.jbc .pl.vm{height:20px;font-size:11px;padding:0 7px;border:0;margin:0;font-family:inherit;background:var(--ac2);color:var(--pri);cursor:pointer}.jbc .pl.vm.vm.vm[aria-expanded=true]{background:var(--pri);color:#fff}
.jbc .pl.fr{height:20px;font-size:11px;padding:0 7px;background:#dff3ee;color:#0b655a}
.jbc .vls{flex-basis:100%;padding-bottom:2px}.jbc .vls[hidden]{display:none}@media(hover:hover){.jbc .pl.vm:hover~.vls[hidden]{display:block}}.jbc .vr{display:flex;flex-wrap:wrap;gap:0 5px;line-height:18px}
.jbc .pr{display:flex;flex-direction:column;align-items:flex-end;line-height:16px;min-width:0}.jbc .pr .pu{font-size:11px;color:var(--mute);white-space:nowrap}.jbc .pr .pu.na{font-size:11px}.jbc .pr .pt{font-size:13px;font-weight:800;color:var(--gold);white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .al{display:flex;justify-content:flex-end}
.jbc .bl{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border-radius:8px;border:1px solid var(--line);background:var(--card);color:#b4aecb;cursor:pointer;flex:none}
.jbc .bl.on{background:var(--time);border-color:var(--time);color:#fff}.jbc .bl.pz{background:var(--timeb);border-color:#f2bcd0;color:var(--time)}.jbc .bl.sm{width:24px;height:24px}
.jbc .pl.tb{background:#fff3df;color:#9a5b00}.jbc .pl.tb2{background:#fbf6ec;color:#8f6a2c}
.jbc .pl.bt{border:1px solid #ead9b5;margin:0;font-family:inherit;cursor:pointer;transition:background .15s,border-color .15s}.jbc .pl.bt:hover{background:#fff0cf;border-color:#d9b978}.jbc .pl.bt:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jbc .pl.g16{background:#fbeee3;color:#9b4e12}.jbc .pl.g17{background:#e7f6e9;color:#22773a}.jbc .pl.g1{background:#eef3e6;color:#5a6b2a}
.jbc .pl.tf{background:#e5f1fb;color:#1d6aa8}.jbc .pl.te{background:#f1f0f4;color:var(--sub)}.jbc .pl.tm{background:var(--ac2);color:var(--pri)}
.jbc .pl.tt,.jbc .pl.time{background:var(--timeb);color:var(--time)}.jbc .pl.time.open{background:var(--time);color:#fff}.jbc .pl.ta,.jbc .pl.ok{background:#e3f6ec;color:#127a4f}
.jbc .pl.pri{background:var(--ac2);color:var(--pri)}.jbc .pl.gray{background:var(--soft);color:var(--sub)}.jbc .pl.dark{background:#2a2346;color:#fff}
.jbc .mids{display:grid;grid-template-columns:1fr 1fr;column-gap:16px}
.jbc .md{display:grid;grid-template-columns:24px minmax(0,1fr) auto;grid-template-areas:"i n q" "i t t";column-gap:8px;row-gap:3px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}
.jbc .md .mic{grid-area:i;align-self:start;margin-top:1px}.jbc .md .mn{grid-area:n}.jbc .md .mq{grid-area:q}.jbc .md .tgs{grid-area:t;justify-content:flex-start;flex-wrap:wrap}
/* 길안내 */
.jbc .rt{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px 12px;box-shadow:0 18px 44px -32px #2a2a6a88}
.jbc .rh{display:flex;align-items:center;gap:6px;white-space:nowrap}.jbc .rh h3{margin:0;font-size:15px;line-height:22px}.jbc .rh .sp{flex:1}
.jbc .rsub{display:flex;gap:6px;margin:8px 0 6px;flex-wrap:wrap}
.jbc .rule{margin:0 0 10px;font-size:11.5px;line-height:17px;color:var(--sub)}
.jbc .strip{background:var(--soft);border-radius:14px;padding:10px 12px 8px;margin-bottom:12px}
.jbc .st2{position:relative;margin:18px 10px 0;border-top:2px solid #ddd7ee}
.jbc .st2 .tk{position:absolute;top:-21px;transform:translateX(-50%);font-size:10.5px;font-weight:800;color:var(--sub);white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .win{position:absolute;height:16px;border-radius:5px;background:#f6c3d6;opacity:.8;margin-top:2px}
.jbc .smk{position:absolute;transform:translateX(-50%);display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;line-height:20px;border-radius:50%;background:var(--time);color:#fff;font-size:10.5px;font-weight:800;border:2px solid #fff;box-sizing:content-box;margin-top:-1px;z-index:2;font-variant-numeric:tabular-nums}
.jbc .smk.f{background:var(--ok)}.jbc .smk.now{z-index:3;transform:translateX(-50%) translateY(-2px)}.jbc .smk.w{width:auto;min-width:20px;padding:0 6px;border-radius:999px}
.jbc .nowl{position:absolute;top:-8px;width:2px;margin-left:-1px;background:#2a2346;z-index:1}
.jbc .nowl::before{content:'지금';position:absolute;top:-14px;left:50%;transform:translateX(-50%);font-size:10px;font-weight:800;background:#2a2346;color:#fff;border-radius:999px;padding:0 5px;height:15px;line-height:15px;white-space:nowrap}
.jbc .ocs{display:grid;grid-template-columns:1fr 1fr;gap:4px 6px;margin-top:6px}
.jbc .oc{display:flex;align-items:center;gap:6px;height:26px;padding:0 8px 0 3px;border-radius:999px;background:var(--card);font-size:12px;min-width:0;white-space:nowrap}
.jbc .oc .on{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;line-height:20px;border-radius:50%;background:var(--time);color:#fff;font-size:10.5px;font-weight:800}
.jbc .oc.f .on{background:var(--ok)}.jbc .oc b{color:var(--time);font-size:12px;font-variant-numeric:tabular-nums}.jbc .oc.f b{color:var(--ok)}.jbc .oc .oz{overflow:hidden;text-overflow:ellipsis}
.jbc .lgs{display:grid;gap:12px}
.jbc .lg{border:1px solid var(--line);border-radius:16px;padding:10px;background:var(--card);min-width:0}
.jbc .lg.free{background:linear-gradient(180deg,#f2fbf6,var(--card) 70px);border-color:#c8ead8}
.jbc .lg.cur{border-color:#cfc4fb;box-shadow:0 0 0 3px #6d4fe014}
.jbc .lg header{display:flex;align-items:center;gap:9px;margin-bottom:8px;min-width:0}
.jbc .ord{display:inline-flex;align-items:center;justify-content:center;flex:none;width:26px;height:26px;line-height:26px;border-radius:8px;background:#2a2346;color:#fff;font-weight:800;font-size:13px}
.jbc .lg .lh{display:flex;flex-direction:column;align-items:flex-start;gap:0;padding:0;line-height:17px;min-width:0;white-space:nowrap}.jbc .lg .lh b{font-size:14px;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jbc .lg .lh span{font-size:11px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;max-width:100%}
.jbc .lg header .sp{flex:1}
.jbc .tw{display:flex;flex-direction:column;align-items:flex-end;gap:2px;flex:none}.jbc .ti{font-size:10.5px;color:var(--mute);white-space:nowrap}
.jbc .jmz-l .pin,.jbc .jmz-l .ae,.jbc .jmz-l .aen{scale:calc(1/var(--z))}.jbc .jmz-l .aen{transform-origin:50% -13px}
.jbc .rmap{position:relative;width:100%;aspect-ratio:${MW}/${MH};border-radius:12px;overflow:hidden;background:#e9e3d4}
.jbc .mimg{position:absolute;max-width:none;height:auto;display:block;pointer-events:none}
.jbc .rmap svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.jbc .pin{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;line-height:22px;padding:0;border-radius:50%;background:#2a2346;color:#fff;font:inherit;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 6px #0006;z-index:2;cursor:pointer;box-sizing:content-box}
.jbc .pin.t{background:var(--time)}
.jbc .pin.hl{width:30px;height:30px;line-height:30px;font-size:13px;background:var(--pri);box-shadow:0 0 0 6px #6d4fe055,0 0 0 12px #6d4fe022,0 3px 8px #0006;z-index:3}
.jbc .ae{position:absolute;transform:translate(-50%,-50%);font-size:18px;line-height:20px;filter:drop-shadow(0 1px 2px #0007);z-index:1}
.jbc .aen{position:absolute;transform:translate(-50%,0);display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;font-size:10.5px;font-weight:700;color:#fff;background:#1d5fa8;border-radius:6px;padding:0 6px;height:18px;line-height:18px;z-index:1;white-space:nowrap}
.jbc .mz{position:absolute;left:8px;top:8px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;background:#fff;color:#221d3d;border-radius:999px;font-size:11.5px;font-weight:800;height:22px;line-height:22px;padding:0 9px;box-shadow:0 1px 4px #0003;white-space:nowrap}
.jbc .sl{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:4px}
.jbc .sl li{display:grid;grid-template-columns:20px 24px minmax(0,1fr) 24px;gap:7px;align-items:center;padding:5px 7px;border-radius:10px;background:var(--soft);border:1.5px solid transparent;cursor:pointer}
.jbc .sl li.hl{background:#f1edff;border-color:var(--pri)}
.jbc .pn{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;line-height:20px;border-radius:50%;background:#2a2346;color:#fff;font-size:10.5px;font-weight:800}.jbc .pn.t{background:var(--time)}.jbc .sl li.hl .pn{background:var(--pri)}
.jbc .si{min-width:0}.jbc .si .l1{display:flex;gap:5px;align-items:baseline;min-width:0;white-space:nowrap}.jbc .si b{font-size:12.5px;overflow:hidden;text-overflow:ellipsis}.jbc .si .q{font-size:12.5px;font-weight:800;color:var(--pri);flex:none;font-variant-numeric:tabular-nums}.jbc .si .l2{display:block;font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbc .shopbox{margin-top:12px;border-top:1px dashed var(--line);padding-top:10px}.jbc .sbh{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:700;white-space:nowrap}.jbc .sbh .sp{flex:1}.jbc .sbh b{color:var(--gold)}
.jbc .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.jbc .mc{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px 0 5px;border-radius:9px;background:var(--soft);font-size:12px;white-space:nowrap;max-width:100%}.jbc .mc .mcn{overflow:hidden;text-overflow:ellipsis}.jbc .mc em{font-style:normal;font-weight:800;font-variant-numeric:tabular-nums}
.jbc .sg{margin-top:7px;padding:7px 9px 9px;border-radius:12px;background:var(--soft)}.jbc .sg .chips{margin-top:4px}.jbc .sg .mc{background:var(--card)}.jbc .sg .pl.cnt{background:var(--card)}
.jbc .sgh .vn{font-size:12.5px}.jbc .sgh .sgg{margin-left:auto;font-size:12px;color:var(--gold);white-space:nowrap;font-variant-numeric:tabular-nums}
.jbc .nol{margin-top:10px}
.jbc .rfoot{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}.jbc .rfoot .cp{flex:1}
@media(max-width:1300px){.jbc .gr{grid-template-columns:280px minmax(0,1fr)}.jbc .sd,.jbc .rt{position:static;max-height:none;overflow:visible}.jbc .rt{grid-column:1/-1}.jbc .lgs{grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr))}.jbc .strip{max-width:640px}}
@media(max-width:1260px){.jbc .sum{flex-wrap:wrap;gap:12px 18px}.jbc .sum .sp{display:none}}
@media(max-width:1080px){.jbc .jobs{grid-template-columns:repeat(4,minmax(0,1fr))}.jbc .lgd{display:none}
 .jbc .mini{display:grid;grid-template-columns:repeat(20,minmax(0,1fr));gap:2px;margin-bottom:10px}.jbc .mini i{height:8px;border-radius:3px;background:linear-gradient(var(--ok),var(--ok)) no-repeat left/calc(var(--v)*1%) 100% var(--trk)}.jbc .mini i.on{outline:2px solid var(--pri);outline-offset:1px}
 .jbc .scr{overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:2px 16px}.jbc .scr::-webkit-scrollbar{display:none}.jbc .scin{position:relative;width:1080px}.jbc .sum::before{display:none}}
@media(max-width:560px){.jbc .jobs{gap:3px;padding:4px}.jbc .jb{flex-direction:column;gap:3px;padding:7px 2px 6px}.jbc .jb .tx{align-items:center}.jbc .jn{font-size:12.5px;line-height:18px}.jbc .ct{font-size:10.5px;line-height:14px}
 .jbc .lvc{padding:12px 12px 0}.jbc .lvh{gap:8px}.jbc .scr{margin:0 -12px;padding:2px 12px}
 .jbc .sum{margin:10px -12px 0;padding:12px 14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;align-items:start}.jbc .sum .vl{display:none}.jbc .ptt{grid-column:1/-1;flex-direction:row;align-items:baseline;gap:8px}.jbc .sum .k.w{grid-column:1/-1}.jbc .sum .pb{max-width:120px;margin:3px 0 0}.jbc .sum .tgl{grid-column:1/-1;padding-top:10px;border-top:1px dashed var(--line)}
 .jbc .fseg{width:100%}.jbc .fs{flex:1}.jbc .qbox{max-width:none;flex:1 1 100%}}
@media(max-width:860px){.jbc .tabs{display:flex}.jbc .gr{grid-template-columns:minmax(0,1fr)}.jbc .sd{position:static;max-height:none;overflow:visible}.jbc .gr.t-list .sd,.jbc .gr.t-list .rt,.jbc .gr.t-mat .mn2,.jbc .gr.t-mat .rt,.jbc .gr.t-route .mn2,.jbc .gr.t-route .sd{display:none}
 .jbc .rt{padding:12px}.jbc .mids{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){.jbc .mr{grid-template-columns:20px 24px minmax(0,1fr) auto 26px;grid-template-areas:"c i m p b" "c i t t t";row-gap:4px}.jbc .mr.hv{grid-template-areas:"c i m p b" "c i t t t" "c i v v v"}.jbc .mr .vd{grid-area:v;margin-top:0}.jbc .mr.hv>.mic,.jbc .mr.hv>.ck,.jbc .mr.hv>.ck0{align-self:start}.jbc .mr>.ck,.jbc .mr>.ck0{grid-area:c}.jbc .mr>.mic{grid-area:i}.jbc .mr .mti{grid-area:m}.jbc .mr .pr{grid-area:p}.jbc .mr .al{grid-area:b}.jbc .mr .tgs{grid-area:t;justify-content:flex-start;flex-wrap:wrap}
 .jbc .ocs{grid-template-columns:minmax(0,1fr)}}
@media(max-width:520px){.jbc .rw{grid-template-columns:24px 30px minmax(0,1fr);gap:4px 8px;padding:7px 10px}.jbc .lvw{grid-column:3;grid-row:2}.jbc .lv{min-width:0;text-align:left}.jbc .rw .igs{display:none}.jbc .rw .ck{grid-row:1/3}.jbc .rw .ic{grid-row:1/3}.jbc .rw .nm{grid-column:3;grid-row:1}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jbc{--ink:#eceaf3;--sub:#a09cb0;--mute:#857f99;--line:#3a3550;--ac2:#2c2750;--okb:#1d3329;--card:#24212f;--soft:#2e2a3c;--timeb:#3d1f2c;--gold:#f0c46a;--trk:#3a3550;--acl:#4b4380;--pri2:#c9bcff;--ok2:#86d7a9;--okl:#2f5a47;--sm1:#2a2645}
 :root:not([data-theme=light]) .jbc .cp.on{border-color:#4b4380;color:#c9bcff}:root:not([data-theme=light]) .jbc .cp .cn{background:#ffffff14}
 :root:not([data-theme=light]) .jbc .lv{color:#c9bcff}:root:not([data-theme=light]) .jbc .pl.bd,:root:not([data-theme=light]) .jbc .pl.tm,:root:not([data-theme=light]) .jbc .pl.pri,:root:not([data-theme=light]) .jbc .pl.vm{color:#c9bcff}
 :root:not([data-theme=light]) .jbc .pl.yd,:root:not([data-theme=light]) .jbc .pl.tb{background:#3a2f17;color:#f0c46a}:root:not([data-theme=light]) .jbc .pl.tb2{background:#2f2a20;color:#cfb27a}:root:not([data-theme=light]) .jbc .sh .gil b{color:#f0c46a}
 :root:not([data-theme=light]) .jbc .pl.g16{background:#3b2618;color:#f2b07a}:root:not([data-theme=light]) .jbc .pl.g17{background:#1b3322;color:#86d79b}:root:not([data-theme=light]) .jbc .pl.g1{background:#2a301d;color:#c3d18c}:root:not([data-theme=light]) .jbc .pl.fr{background:#17332f;color:#7fd6c8}
 :root:not([data-theme=light]) .jbc .pl.tf{background:#182c3d;color:#8cc4f0}:root:not([data-theme=light]) .jbc .pl.te{background:#2e2a3c}:root:not([data-theme=light]) .jbc .pl.tt,:root:not([data-theme=light]) .jbc .pl.time{color:#f59ac0}:root:not([data-theme=light]) .jbc .pl.ta,:root:not([data-theme=light]) .jbc .pl.ok{background:#1d3329;color:#86d7a9}
 :root:not([data-theme=light]) .jbc .ck{border-color:#5a5373}:root:not([data-theme=light]) .jbc .tgl .sw{background:#4a4560}:root:not([data-theme=light]) .jbc .cp::before{background:linear-gradient(90deg,#2f6b55,#24493d)}
 :root:not([data-theme=light]) .jbc .sbx.tsec{border-color:#5a2c40;background:linear-gradient(180deg,#33202b,var(--card) 60px)}:root:not([data-theme=light]) .jbc .mr.hl,:root:not([data-theme=light]) .jbc .sl li.hl{background:#2f2950}
 :root:not([data-theme=light]) .jbc .lg.free{background:linear-gradient(180deg,#1d3329,var(--card) 70px);border-color:#2f5544}:root:not([data-theme=light]) .jbc .st2{border-color:#4a4560}:root:not([data-theme=light]) .jbc .nowl,:root:not([data-theme=light]) .jbc .nowl::before{background:#eceaf3;color:#16151a}}
:root[data-theme=dark] .jbc{--ink:#eceaf3;--sub:#a09cb0;--mute:#857f99;--line:#3a3550;--ac2:#2c2750;--okb:#1d3329;--card:#24212f;--soft:#2e2a3c;--timeb:#3d1f2c;--gold:#f0c46a;--trk:#3a3550;--acl:#4b4380;--pri2:#c9bcff;--ok2:#86d7a9;--okl:#2f5a47;--sm1:#2a2645}
:root[data-theme=dark] .jbc .cp.on{border-color:#4b4380;color:#c9bcff}:root[data-theme=dark] .jbc .cp .cn{background:#ffffff14}
:root[data-theme=dark] .jbc .lv{color:#c9bcff}:root[data-theme=dark] .jbc .pl.bd,:root[data-theme=dark] .jbc .pl.tm,:root[data-theme=dark] .jbc .pl.pri,:root[data-theme=dark] .jbc .pl.vm{color:#c9bcff}
:root[data-theme=dark] .jbc .pl.yd,:root[data-theme=dark] .jbc .pl.tb{background:#3a2f17;color:#f0c46a}:root[data-theme=dark] .jbc .pl.tb2{background:#2f2a20;color:#cfb27a}:root[data-theme=dark] .jbc .sh .gil b{color:#f0c46a}
:root[data-theme=dark] .jbc .pl.g16{background:#3b2618;color:#f2b07a}:root[data-theme=dark] .jbc .pl.g17{background:#1b3322;color:#86d79b}:root[data-theme=dark] .jbc .pl.g1{background:#2a301d;color:#c3d18c}:root[data-theme=dark] .jbc .pl.fr{background:#17332f;color:#7fd6c8}
:root[data-theme=dark] .jbc .pl.tf{background:#182c3d;color:#8cc4f0}:root[data-theme=dark] .jbc .pl.te{background:#2e2a3c}:root[data-theme=dark] .jbc .pl.tt,:root[data-theme=dark] .jbc .pl.time{color:#f59ac0}:root[data-theme=dark] .jbc .pl.ta,:root[data-theme=dark] .jbc .pl.ok{background:#1d3329;color:#86d7a9}
:root[data-theme=dark] .jbc .ck{border-color:#5a5373}:root[data-theme=dark] .jbc .tgl .sw{background:#4a4560}:root[data-theme=dark] .jbc .cp::before{background:linear-gradient(90deg,#2f6b55,#24493d)}
:root[data-theme=dark] .jbc .sbx.tsec{border-color:#5a2c40;background:linear-gradient(180deg,#33202b,var(--card) 60px)}:root[data-theme=dark] .jbc .mr.hl,:root[data-theme=dark] .jbc .sl li.hl{background:#2f2950}
:root[data-theme=dark] .jbc .lg.free{background:linear-gradient(180deg,#1d3329,var(--card) 70px);border-color:#2f5544}:root[data-theme=dark] .jbc .st2{border-color:#4a4560}:root[data-theme=dark] .jbc .nowl,:root[data-theme=dark] .jbc .nowl::before{background:#eceaf3;color:#16151a}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 (공통 규칙이 덮지 않게 선택자를 세게)
   위 여백은 Pretendard 로 80·90·100·125% 에서 잉크를 재서 맞춤: 글자 알약 0 · 숫자 알약 1px · 칩 1px (위아래 차이 1.2px 안) */
.jbc .pl.pl{line-height:22px}.jbc .pl.cnt.cnt,.jbc .pl.vm.vm,.jbc .pl.fr.fr{line-height:20px}.jbc .pl.fr.fr{padding-top:1.5px}.jbc .pl.vm.vm{padding-top:1.5px} /* 「외 n곳」(11px · 높이 20px): 0 이면 글자가 1px 위(위 4 · 아래 6) → 1.5px 로 반만 내림 (100% 위 5 · 아래 5) */.jbc .cp.cp{line-height:30px}.jbc .cp.sm.sm{line-height:28px}.jbc .cp .cn.cn{line-height:18px}.jbc .loc.loc,.jbc .mz.mz{line-height:22px}.jbc .aen.aen{line-height:18px;padding-top:1px}.jbc .smk.w{padding-top:1px;height:19px} /* 지도 위 에테라이트 이름 · 「지금」 알약: 잰 결과 위 1px */.jbc .pl.bt.bt{line-height:20px;padding-top:1px}
@media(prefers-reduced-motion:reduce){.jbc .rf,.jbc .bb::before,.jbc .ob::before,.jbc .pb::before,.jbc .cp::before,.jbc .tgl .sw,.jbc .tgl .sw::after,.jbc .nm b,.jbc .sld,.jbc .sum::before{transition:none}.jbc .sgo,.jbc .sgo *{animation:none!important}}
`; document.head.appendChild(css);
  }
  // 아이콘 · 지도를 못 받으면 한 번만 다시 (그림 서버가 잠깐 막을 때)
  function onImgErr(ev) {
    const m = ev.target; if (!m || m.tagName !== 'IMG' || !root || !root.contains(m)) return;
    if (m.dataset.r) { m.style.visibility = 'hidden'; return; }
    m.dataset.r = '1'; const u = m.src; setTimeout(() => { m.src = u + (u.includes('?') ? '&' : '?') + 'r=1'; }, 900);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); readS(); addCss(); host = el; MD = null; HL = 0;
    host.innerHTML = '<div class="jbc"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd');
    root.addEventListener('click', onClick); root.addEventListener('input', onInput); root.addEventListener('change', onInput); root.addEventListener('error', onImgErr, true);
    if (window.JamMapZoom) window.JamMapZoom.on(root);
    addEventListener('jam:gath-alarm', onAlarm); addEventListener('jam:mkt-settings', onMkt);
    SG.concat('x').forEach(k => { delete SP[k]; }); slB = null;
    slRO = 'ResizeObserver' in window ? new ResizeObserver(() => { if (slRO && slRO.cb) slRO.cb(); }) : null;
    draw();
    SY = window.JamBookSync ? window.JamBookSync('craft', ['cr', 'cs', 'cb'], () => ({ cr: Object.keys(S.done), cs: Object.keys(S.skip), cb: Object.keys(S.bt) }), o => { const f = (l, was) => Object.fromEntries((l || []).map(i => [i, was[i] == null ? 1 : was[i]])); S.done = f(o.cr, S.done); S.skip = f(o.cs, S.skip); S.bt = f(o.cb, S.bt); putS(); if (body && IDX && IT && RJ[S.j]) draw(); }, syNote) : null; syNote();
    need(S.j).then(() => { draw(); needWhere().then(() => { redrawSide(); redrawRoute(); after(); }, () => { redrawSide(); redrawRoute(); }); });
  }
  function unmount() {
    if (SY) SY.stop(); SY = null;
    if (slRO) { slRO.disconnect(); slRO = null; }
    clearTimeout(ckT); clearTimeout(tickT); clearTimeout(prT); if (io) { io.disconnect(); io = null; }
    removeEventListener('jam:gath-alarm', onAlarm); removeEventListener('jam:mkt-settings', onMkt);
    if (root) { root.removeEventListener('click', onClick); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); root.removeEventListener('error', onImgErr, true); }
    root = body = null;
  }
  window.JamBookCraft = { mount, unmount, _calc: list => calc(list), _state: () => S, _data: () => ({ IDX, IT, RJ, WH }), _route: () => route(Date.now()), _model: () => model() };
})();
