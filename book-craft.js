/* book-craft.js — 📒 수첩 「제작수첩」 도우미 (book.js 가 탭을 처음 누를 때 받아 붙임)
 *
 * 데이터: data/craft/ (tools/craft-build.js 가 한국 서버 게임 데이터로 만듦)
 *   index.json  { J:[[직업 id, 이름]×8], B:[구간 이름], N:[직업][구간] = 레시피 수 }
 *   items.json  { I:{아이템: [이름, 아이콘, 상점 가격, 채집(16 광부 · 17 원예가 · 1 직업 모름), 채집 레벨, 별, 낚시 레벨(1000+ = 작살), 크리스탈]},
 *                 S:{만들 수 있는 재료: [직업 0~7, 레벨, 별, 개수, 재료, 개수, …]},
 *                 V:{N:[NPC 이름], Z:[지역 이름], P:[[N 번호, Z 번호, x, y]], I:{상점 재료: [더 있는 곳 수, P 번호 ×1~3(편한 곳부터)]}} }  ← 상점 위치
 *   r-<0..7>.json { R:[[레시피, 구간, 결과 아이템, 레벨, 별, 개수, 재료, 개수, …]] }  ← 직업을 고를 때 받음
 *   where.json  { Z:지역, W:채집 위치, T:시간제 채집터 출현 시각, F:낚시터, M:상점만 있는 지역의 지도 }  ← 첫 화면을 그린 뒤 받음 (craft-build.js --where)
 *
 * ── 붙이는 법 ──
 *   window.JamBookCraft.mount(el, ctx) — ctx 는 없어도 됨 ({ base: './data/craft/', toast(t) })
 *   window.JamBookCraft.unmount()
 *   바로 가기: window.JamOpenAt = { k:'book', tab:'craft', item:<아이템 번호> } → 그 아이템이 든 직업 · 구간으로 가서 잠깐 표시
 *
 * 화면: 직업 · 레벨 구간 · 준비물 띠 아래에 보기 3개 — 레시피(체크) │ 재료 고르기(비교표) │ 제작 나무(book-tree.js · 처음 열 때 받음)
 *   레시피 · 재료 고르기 오른쪽에는 길안내(장터 · 상점 · 채집 지도 카드). 좁으면 아래에서 올라오는 판
 *
 * ── 재료 고르기 (재료가 줄 · 구하는 방법이 칸) ──
 *   방법: g 직접 모으기 · s 상점 · m 장터 · c 직접 만들기 (x = 넷 다 안 됨)
 *   한꺼번에 정하기(plan): now 상점 먼저(예전 방식) · self 되도록 직접 · cheap 안 캐고 가장 싸게 · few 들를 곳 가장 적게 · under 개당 N길까지 사기
 *   재료 하나의 방법 = 칸을 눌러 고른 것(pick) → 「살 수 있는 중간 재료는 사기」(buy) → plan 의 규칙 · 안 되는 방법이면 되는 것으로
 *   사기로 정했거나 「구했어요」로 체크한 중간 재료는 그 아래 재료를 세지 않음 · 이 구간에서 만드는 결과물로 먼저 채움
 *   「가는 길」 = 그 방법으로 구해도 들를 곳이 늘지 않음 (이미 가는 상인 · 지도 · 장터)
 *   들를 곳 = 장터 1 + 상인 수 + 채집 지도 수
 * 상점: 「상점에서 살 것」은 같은 상인(NPC · 지역)이 파는 재료끼리 묶음 — 남은 재료를 가장 많이 파는 곳부터 · 누구나 살 수 있는 곳을 우호부족 상점보다 먼저
 *
 * 저장: localStorage 'jamkeon.book.craft' { j 직업, b 구간, f 보기, tab, done 만든 레시피, skip 구한 재료(길안내 · 합계에서 빠짐), pick {아이템: 방법}, plan, N, buy, cry }
 *   예전 모양의 bt(사기로 한 중간 재료)는 pick 의 's' 로 읽음 · 되돌아가도 읽히게 bt 도 같이 적음
 *   로그인하면 계정에도 (book.js 의 JamBookSync) 묶음 cr 만든 레시피 · cs 구한 재료 · cb 구하는 방법:
 *     아이템 번호 = 상점 · +100000 모으기 · +200000 장터 · +300000 만들기 / 900000+k 한꺼번에 정하기 · 910000+N 기준 가격 · 920001 크리스탈 사기 · 920002 중간 재료 사기
 *     (번호만 쓰는 예전 묶음 모양 그대로라 워커를 다시 올리지 않아도 됨)
 *   체크하면 그 줄만 바꿔(다시 그리지 않음) 이름에 취소선이 왼쪽→오른쪽으로 그어짐 · 「안 한 것/한 것」 보기는 선이 다 그어진 뒤 목록을 다시 그림
 *
 * 시간제 = where.json W 의 종류가 미지(u) · 전설(l) · 환상(e) 이고 그 채집터 출현 시각(T)이 있는 것 (채집 도우미 nodes.json 과 같은 채집터 id)
 * 🔔 알람 = 채집 도우미와 같은 알람 엔진 (gath-alarm.js · JamHub.gathAlarm 으로 받음) · 알람 id = 채집터 id · 시간제 채집터에만 버튼
 * 장터 평균가 = 장터 탭과 같은 시세 주소를 100개씩 · 10분 보관
 *   최근 거래 최대 20건의 개당 가격 평균 (거래가 없으면 지금 매물 최대 20건 · 중앙값의 3배가 넘는 값은 뺌) · 매물 = 지금 올라온 개수 · 거래 가능 목록(market-icons.json)에 없으면 장터 칸이 빔
 *   못 받으면 「시세 없음」 · 받는 동안 「시세 불러오는 중」 · 모르는 값이 든 합계에는 「약」 · 화면에 시세 사이트 이름은 쓰지 않음
 * 채집 순서: 지금 열린 시간제 → 언제든 모을 수 있는 곳(지도마다 묶음, 들를 곳 많은 지도부터) → 곧 열리는 시간제(열리는 순)
 *   언제든 재료는 같은 지도에 시간제가 있으면 그 카드에 넣어 함께 모음 · 여러 곳에서 나오면 시간제 지도 → 다른 재료와 많이 겹치는 지도 → 레벨 낮은 곳 순으로 한 곳을 고름
 *   한 지도 안: 열린 시간제 → 언제든(에테라이트에서 가까운 곳부터 차례로) → 곧 열릴 시간제
 * 지도: 휠 · 두 손가락으로 확대 · 축소, 끌어서 옮기기 (book.js 의 JamMapZoom) — 목록을 굴리다 지도 위를 지날 때는 목록이 이어서 굴러감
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
  let err = null, ckT = 0, tickT = 0, prT = 0, MD = null, RSIG = '', HL = 0, PV = 0, TR = null, trP = null, treeAt = null;
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PLS = ['now', 'self', 'cheap', 'few', 'under'], VWS = ['list', 'mat', 'tree'], WK = ['g', 's', 'm', 'c'];
  // 저장: done = {레시피: 직업 0~7} · skip = {아이템: 1} 구한 재료 · pick = {아이템: 방법} (맨 위 설명)
  let S = { j: 0, b: 0, f: 'all', buy: false, q: '', tab: 'mat', done: {}, skip: {}, pick: {}, plan: 'now', N: 20, cry: false };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  function readS() {
    const o = obj(rd(KEY, {})); S.j = o.j >= 0 && o.j < 8 ? o.j : 0; S.b = o.b >= 0 ? o.b : 0; S.f = ['all', 'todo', 'done'].includes(o.f) ? o.f : 'all'; S.buy = !!o.buy; S.done = obj(o.done); S.skip = obj(o.skip);
    S.pick = {}; if (o.pick) Object.entries(obj(o.pick)).forEach(([i, w]) => { if (WK.includes(w)) S.pick[i] = w; }); else Object.keys(obj(o.bt)).forEach(i => { if (+i < 1e5) S.pick[i] = 's'; });
    S.plan = PLS.includes(o.plan) ? o.plan : 'now'; S.N = o.N >= 0 && o.N <= 9999 ? Math.floor(o.N) : 20; S.cry = !!o.cry;
    S.tab = VWS.includes(o.tab) ? o.tab : innerWidth <= 900 ? 'list' : 'mat';
  }
  const putS = () => wr(KEY, { j: S.j, b: S.b, f: S.f, tab: S.tab, buy: S.buy, done: S.done, skip: S.skip, pick: S.pick, plan: S.plan, N: S.N, cry: S.cry, bt: Object.fromEntries(Object.keys(S.pick).filter(i => S.pick[i] === 's').map(i => [i, 1])) });
  // 구하는 방법 ↔ 계정 묶음 cb 의 번호
  const WC = { s: 0, g: 1, m: 2, c: 3 };
  const encB = () => [...Object.entries(S.pick).map(([i, w]) => +i + WC[w] * 1e5), ...(S.plan !== 'now' ? [9e5 + PLS.indexOf(S.plan)] : []), ...(S.N !== 20 ? [91e4 + S.N] : []), ...(S.cry ? [920001] : []), ...(S.buy ? [920002] : [])];
  function decB(L) {
    const pk = {}, pl = [], ns = []; S.cry = S.buy = false;
    const was = S.pick; (L || []).forEach(n => { if (n < 4e5) { const i = n % 1e5, w = 'sgmc'[Math.floor(n / 1e5)]; if (!pk[i] || was[i] !== pk[i]) pk[i] = w; } else if (n >= 9e5 && n < 9e5 + PLS.length) pl.push(PLS[n - 9e5]); else if (n >= 91e4 && n < 92e4) ns.push(n - 91e4); else if (n === 920001) S.cry = true; else if (n === 920002) S.buy = true; });
    S.pick = pk; S.plan = !pl.length ? 'now' : pl.includes(S.plan) ? S.plan : pl[0]; S.N = !ns.length ? 20 : ns.includes(S.N) ? S.N : ns[0]; // 두 기기에서 서로 달리 골랐으면 이 기기 것
  }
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
    return getJ('where.json').then(w => { WH = w; whErr = null; return w; }, e => { whErr = e; throw e; });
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

  /* ---------- 구하는 방법 ---------- */
  const WAY = { g: '직접 모으기', s: '상점', m: '장터', c: '직접 만들기' };
  const isCry = i => !!it(i)[7], shopP = i => it(i)[7] ? 0 : it(i)[2] || 0, canG = i => !!(it(i)[3] || it(i)[6]);
  const mkP = i => { const c = pOf(i); return c && c.v != null ? c.v : 0; };
  const can = (i, w) => w === 'g' ? canG(i) : w === 's' ? shopP(i) > 0 : w === 'm' ? tradable(i) : !!IT.S[i];
  const unit = (i, w) => w === 's' ? shopP(i) : w === 'm' ? mkP(i) : 0;
  const ings = i => { const s = IT.S[i], o = []; for (let k = 4; k < s.length; k += 2) o.push([s[k], s[k + 1]]); return o; };
  const buyBest = i => { const s = shopP(i), m = mkP(i); return s && (!m || s <= m) ? 's' : m ? 'm' : null; };
  const fb = i => IT.S[i] ? 'c' : shopP(i) ? 's' : canG(i) ? 'g' : tradable(i) ? 'm' : 'x';
  // 가장 싸게 사서 구하는 값 (만들 수 있으면 재료를 사서 만드는 값과 견줌 · 크리스탈은 뺌) — 시세가 바뀌면 다시 셈
  let CM = new Map(), cmK = '';
  const craftU = i => IT.S[i] ? ings(i).filter(x => !isCry(x[0])).reduce((a, [k, q]) => a + q * cheap(k).v, 0) / (IT.S[i][3] || 1) : Infinity;
  function cheap(i) {
    const k = PV + '|' + mkScope().key; if (k !== cmK) { CM = new Map(); cmK = k; }
    if (CM.has(i)) return CM.get(i);
    CM.set(i, { v: Infinity, w: null }); // 돌고 도는 레시피 막기
    const b = buyBest(i); let v = b ? unit(i, b) : Infinity, w = b;
    if (IT.S[i]) { const c = craftU(i); if (c < v) { v = c; w = 'c'; } }
    const o = { v, w }; CM.set(i, o); return o;
  }
  const best = i => { const o = [['s', shopP(i) || Infinity], ['m', mkP(i) || Infinity], ['c', craftU(i)]].filter(x => x[1] < Infinity).sort((a, b) => a[1] - b[1]); return o.length > 1 && o[0][1] < o[1][1] ? o[0][0] : null; };
  const RULE = {
    now: fb,
    self: i => IT.S[i] ? 'c' : canG(i) ? 'g' : buyBest(i),
    cheap: i => cheap(i).w,
    few: i => tradable(i) ? 'm' : null,
    under: i => { const b = buyBest(i); return b && unit(i, b) <= S.N ? b : RULE.self(i); }
  };
  const planWay = p => i => { const w = RULE[p](i); return w && can(i, w) ? w : fb(i); };
  const wayOf = i => { const w = S.pick[i]; return w && can(i, w) ? w : S.buy && IT.S[i] && shopP(i) ? 's' : planWay(S.plan)(i); };

  /* ---------- 재료 셈 ----------
   * 안 한 레시피를 한 번씩 만들 때 드는 재료. way(i) = 구하는 방법 · 만들기로 한 것만 끝까지 풀어서 셈
   * → L 구할 것 전부 [{ id, q, r, w, off 구했음, gil, un 값 모름, n 만드는 횟수 }] · cry 크리스탈 · cov 이 구간 결과물로 다 채운 것
   *   edges 쓰이는 곳 [{ a: 아이템 또는 'R레시피', b: 아이템 또는 'R레시피', q }] (제작 나무가 씀 · 같은 셈이라 개수가 늘 맞음) */
  const DP = new Map();
  const dep = i => { if (DP.has(i)) return DP.get(i); DP.set(i, 0); const d = IT.S[i] ? 1 + Math.max(...ings(i).map(x => dep(x[0]))) : 0; DP.set(i, d); return d; };
  function calc(list, way = wayOf) {
    const need = new Map(), con = new Map(), sup = new Map(), mid = new Map(), edges = [], cov = [], L = [], cry = [];
    const use = (i, to, q) => { need.set(i, (need.get(i) || 0) + q); const c = con.get(i); if (c) c.push({ b: to, q }); else con.set(i, [{ b: to, q }]); };
    list.forEach(r => { const R = 'R' + r[0]; for (let k = 6; k < r.length; k += 2) use(r[k], R, r[k + 1]); const s = sup.get(r[2]); if (s) s.push({ a: R, q: r[5] }); else sup.set(r[2], [{ a: R, q: r[5] }]); });
    const done = new Set();
    for (;;) { // 깊은 것(재료를 많이 거치는 것)부터 풀면 위에서 내려오는 양이 다 모인 뒤 셈 → 개수 올림이 한 번만
      let p = null, ph = -1; for (const i of need.keys()) if (!done.has(i) && dep(i) > ph) { ph = dep(i); p = i; }
      if (p == null) break; done.add(p);
      let q = need.get(p); const U = con.get(p).slice().sort((a, b) => b.q - a.q).map(u => ({ ...u }));
      (sup.get(p) || []).forEach(s => { U.forEach(u => { const v = Math.min(u.q, s.q); if (v > 0 && u.b !== s.a) { edges.push({ a: s.a, b: u.b, q: v }); u.q -= v; s.q -= v; q -= v; } }); }); // 이 구간에서 만드는 것으로 먼저 채움
      if (q <= 0) { cov.push(p); continue; }
      const m = new Map(); U.forEach(u => { if (u.q > 0) m.set(u.b, (m.get(u.b) || 0) + u.q); }); m.forEach((v, b) => edges.push({ a: p, b, q: v }));
      const r = it(p); if (r[7]) { cry.push({ id: p, q, r }); continue; }
      const w = way(p), off = !!S.skip[p], o = { id: p, q, r, w, off, gil: 0, un: false };
      if (w === 'c') { const s = IT.S[p], n = Math.ceil(q / (s[3] || 1)); o.n = n; if (!off) { mid.set(p, { n, q, make: n * (s[3] || 1) }); ings(p).forEach(([c, v]) => use(c, p, v * n)); } }
      else { o.gil = unit(p, w) * q; o.un = w === 'm' && !mkP(p); }
      L.push(o);
    }
    cry.sort((a, b) => a.id - b.id);
    const on = L.filter(o => !o.off);
    return { L, by: new Map(L.map(o => [o.id, o])), cry, mid, edges, cov, list, gil: on.reduce((a, o) => a + o.gil, 0), un: on.filter(o => o.un).length };
  }
  // 들를 곳: 장터 1 + 상인 + 채집 지도 (구한 재료는 뺌)
  function stopsOf(c) {
    const on = c.L.filter(o => !o.off), g = on.filter(o => o.w === 'g'); locate(g, Date.now());
    const m = on.filter(o => o.w === 'm'), sg = shopGroups(on.filter(o => o.w === 's')); sg.G.forEach(x => x.L.forEach(o => { o.pi = x.pi; }));
    const z = new Set(g.filter(o => o.loc).map(o => o.loc.z)); return { m, sg, z, n: (m.length ? 1 : 0) + sg.G.length + z.size };
  }
  const crySum = c => mkSum(c.cry);

  /* ---------- 어디서 모을지 (where.json) ---------- */
  // 재료마다 나오는 곳: { cand: [{ z, x, y, lv, nid?, spot?, bait?, et?, w? }] | null, tm 시간제, kind }
  let CD = new Map();
  function candOf(id) {
    if (!WH) return { cand: null, tm: false }; let c = CD.get(id); if (c) return c;
    const Z = WH.Z, T = WH.T, w = WH.W[id], f = WH.F[id]; c = { cand: null, tm: false, kind: '' };
    if (w) { c.cand = w[1].filter(p => Z[p[0]]).map(p => ({ z: p[0], x: p[1], y: p[2], lv: p[3], nid: p[4] })); c.tm = 'ule'.includes(w[0]) && c.cand.length > 0 && c.cand.every(p => T[p.nid]); c.kind = w[0]; }
    else if (f) c.cand = f.filter(p => Z[p[0]]).map(p => ({ z: p[0], x: p[1], y: p[2], lv: p[3], spot: p[4], bait: p[5], et: p[6] >= 0 ? [p[6], p[7]] : null, w: p[8] }));
    if (c.cand && !c.cand.length) c.cand = null;
    CD.set(id, c); return c;
  }
  // 모으기로 한 재료마다 위치 하나: o.loc · o.tm = 시간제 · o.rt = 길안내에 들어감
  function locate(all, now) {
    all.forEach(o => { const c = candOf(o.id); o.loc = null; o.rt = false; o.cand = c.cand; o.tm = c.tm; o.kind = c.kind; });
    if (!WH) return; const T = WH.T;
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
  // 이 구간에 나올 수 있는 재료 전부 (끝까지 풀어서 · 크리스탈 빼고)
  function universe(list) { const o = new Set(), w = i => { if (o.has(i) || isCry(i)) return; o.add(i); if (IT.S[i]) ings(i).forEach(x => w(x[0])); }; list.forEach(r => { for (let k = 6; k < r.length; k += 2) w(r[k]); }); return [...o]; }
  function model() {
    const R = RJ[S.j] || [], band = R.filter(r => r[1] === S.b), todo = band.filter(r => !isDone(r[0]));
    const C2 = todo.length ? calc(todo) : null;
    MD = { band, todo, c: C2, st: C2 ? stopsOf(C2) : null, U: C2 ? universe(todo) : [] };
    RID = new Map(band.map(r => [r[0], r]));
    if (C2) { MD.usedBy = new Map(); C2.edges.forEach(e => { const l = MD.usedBy.get(e.a); if (l) l.push(e); else MD.usedBy.set(e.a, [e]); }); }
    return MD;
  }
  const onL = (...w) => MD && MD.c ? MD.c.L.filter(o => !o.off && w.includes(o.w)) : [];

  /* ---------- 길안내 ---------- */
  const zinfo = z => { const r = WH.Z[z]; return { zn: r[0], map: r[1], sf: r[2] || 100, ae: r[3] || [] }; };
  const pc = (v, sf) => (v - 1) * sf / 100 / 41 * 100; // 지도 좌표 → 지도 그림 % (오프셋 0)
  const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  function route(now) {
    if (!WH || !MD || !MD.c) return { legs: [], nol: [] };
    const g = onL('g'), el = g.filter(o => o.rt && o.loc);
    const nol = g.filter(o => !o.rt);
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
  const PC = new Map(), WN = {}; let TRD = null, trdP = null, prBusy = false, prFail = 0;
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
      const part = want.slice(i, i + 100), ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000), one = part.length === 1, F = ['recentHistory.pricePerUnit', 'listings.pricePerUnit', 'unitsForSale'].map(f => (one ? '' : 'items.') + f).join(',');
      try {
        const r = await fetch(`${UNI}/${encodeURIComponent(sc.key)}/${part.join(',')}?listings=20&entries=20&fields=${F},worldName`, { signal: ac.signal });
        const j = r.status === 404 ? {} : r.ok ? await r.json() : await Promise.reject(new Error('시세 서버 응답 ' + r.status));
        const items = one ? { [part[0]]: j } : (j.items || {});
        if (j.worldName) WN[sc.key] = j.worldName;
        part.forEach(id => { const x = items[id] || {}; PC.set(pKey(sc, id), { t: Date.now(), v: avgOf(x.recentHistory || []) ?? avgOf(x.listings || []), st: x.unitsForSale || 0 }); });
      } finally { clearTimeout(to); }
    }
  }
  function wantPrices() {
    clearTimeout(prT);
    prT = setTimeout(() => {
      if (!body || !MD || !MD.c || prBusy) return;
      const ids = [...MD.U, ...MD.c.cry.map(o => o.id)];
      if (ids.every(id => pOf(id) || (TRD && !tradable(id)))) return;
      if (prFail && Date.now() - prFail < 60e3) return; // 막 실패했으면 1분 쉬었다가 (「다시 받기」는 바로)
      prBusy = true; prFail = 0; upd();
      const end = f => { prBusy = false; prFail = f ? Date.now() : 0; PV++; upd(); };
      loadTrd().then(() => fetchPrices(ids)).then(() => end(false), () => end(true));
    }, 250);
  }
  // 고른 재료 장터 금액 합계 (거래할 수 없는 것은 빼고 · miss = 값을 모르는 것)
  function mkSum(L) { let v = 0, n = 0, miss = 0; L.forEach(o => { if (!tradable(o.id)) return; const c = pOf(o.id); if (c && c.v != null) { v += c.v * o.q; n++; } else miss++; }); return { v, n, miss }; }
  const sumTxt = L => { const s = mkSum(L); if (!L.length) return '0길'; if (!s.n) return prBusy ? '시세 불러오는 중' : prFail ? '시세 없음' : '—'; return `${s.miss ? '약 ' : ''}${num(s.v)}길`; };

  /* ---------- 🔔 알람 (채집 도우미와 같은 엔진) ---------- */
  let GA = window.JamGathAlarm || null, gaP = null, gaBad = false;
  function loadGA() {
    if (GA) return Promise.resolve(GA);
    const H = window.JamHub && window.JamHub.gathAlarm;
    return gaP || (gaP = (H ? H() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = './gath-alarm.js?v=' + VER; s.onload = () => window.JamGathAlarm ? ok(window.JamGathAlarm) : no(new Error('알람 코드를 못 받았어요')); s.onerror = () => no(new Error('알람 코드를 못 받았어요')); document.head.appendChild(s); }))
      .then(a => { GA = a; gaBad = false; return a; }, e => { gaP = null; gaBad = true; throw e; }));
  }
  const alOf = nid => GA ? GA.get(nid) : null;
  const bellTi = on => on ? '알람을 걸어 뒀어요 · 누르면 지워요' : '열리기 전에 알려 드려요';
  function bellHtml(o, small) {
    if (gaBad || !o.tm || !o.loc) return '';
    const a = alOf(o.loc.nid), on = !!a;
    return `<button type="button" class="bl${small ? ' sm' : ''}${on ? (a.on ? ' on' : ' pz') : ''}" data-bell="${o.loc.nid}" data-it="${o.id}" aria-pressed="${on}" aria-label="${esc(o.r[0])} 알람" title="${bellTi(on)}">${BELL}</button>`;
  }
  function nodeOf(o) {
    const z = WH.Z[o.loc.z], T = WH.T[o.loc.nid];
    return { n: { id: o.loc.nid, t: T[0].slice(), up: T[1], z: o.loc.z, x: o.loc.x, y: o.loc.y, kind: KIND[o.kind] || 'unspoiled', items: [{ id: o.id, ko: o.r[0], icon: o.r[1] }] }, Z: { [o.loc.z]: { ko: z ? z[0] : '' } } };
  }
  const timedOn = () => onL('g').filter(o => o.tm && o.loc);
  const alCnt = () => new Set(timedOn().filter(o => alOf(o.loc.nid)).map(o => o.loc.nid)).size;
  function syncBells() {
    if (!body) return;
    body.querySelectorAll('[data-bell]').forEach(b => { const a = alOf(b.dataset.bell), on = !!a; b.classList.toggle('on', on && a.on); b.classList.toggle('pz', on && !a.on); b.setAttribute('aria-pressed', on); b.title = bellTi(on); });
    const ab = body.querySelector('[data-bellall]'); if (ab) { const L = timedOn(); const all = L.length && L.every(o => alOf(o.loc.nid)); ab.textContent = all ? '🔔 시간제 알람 모두 끄기' : '🔔 시간제 알람 모두 켜기'; }
    const ac = body.querySelector('[data-alc]'); if (ac) ac.textContent = alCnt();
  }
  function bell(btn) {
    const o = timedOn().find(x => x.id === +btn.dataset.it); if (!o) return;
    loadGA().then(G => { const { n, Z } = nodeOf(o); const on = G.toggle(n, Z); toast(on ? '알람을 걸었어요 · 오른쪽 위 🔔 에서 바꿀 수 있어요' : '알람을 지웠어요'); syncBells(); }, () => { toast('알람을 못 불러왔어요'); upd(); });
  }
  function bellAll() {
    const L = timedOn(); if (!L.length) return;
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
  /* ---------- 재료 고르기: 비교표 ---------- */
  const PN = { now: '지금 방식 · 상점 먼저', self: '되도록 직접 구하기', cheap: '안 캐고 가장 싸게', few: '들를 곳 가장 적게' };
  const SZ = [['림사 로민사 상층 갑판', '림사 상층'], ['림사 로민사 하층 갑판', '림사 하층'], ['울다하 달 회랑', '울다하 달'], ['울다하 날 회랑', '울다하 날'], ['그리다니아 신시가지', '신시가지'], ['그리다니아 구시가지', '구시가지']];
  const sz = z => { const s = SZ.find(x => x[0] === z); return s ? s[1] : String(z).replace('검은장막 숲 ', ''); };
  const JS = n => n.replace('제작사', '').replace('공예가', '');
  const tw = (s, px) => [...String(s)].reduce((a, c) => a + (/[가-힣]/.test(c) ? .87 : /[0-9A-Za-z★×]/.test(c) ? .62 : .3), 0) * px; // 글자 폭 어림
  const gil = n => num(Math.round(n)) + '길';
  let mb = false, sh = false, cellW = 150, FIRST = true; // mb 줄이 두 층(폰) · sh 길안내가 아래 판
  const gLv = r => r[3] ? `${GJ[r[3]]}${r[4] ? ' Lv ' + r[4] : ''}${r[5] ? ' ' + '★'.repeat(r[5]) : ''}` : `${r[6] >= 1000 ? '작살' : '낚시'}${r[6] % 1000 ? ' Lv ' + (r[6] % 1000) : ''}`;
  const zn = z => WH.Z[z][0];
  // 이미 들르는 곳인지 (그 재료를 뺀 나머지로 봄)
  function onWay(o, w) {
    const st = MD.st; if (o.off) return false;
    if (w === 'm') return st.m.some(x => x.id !== o.id);
    if (w === 's') { const v = vOf(o.id); return !!v && st.sg.G.some(g => v.slice(1).includes(g.pi) && g.L.some(x => x.id !== o.id)); }
    if (w === 'g') { const c = candOf(o.id).cand; return !!c && MD.gz.some(x => x.id !== o.id && c.some(p => p.z === x.z)); }
    return false;
  }
  function cell(o, w) {
    const i = o.id, r = o.r, on = o.w === w; let a = '', u = '', b = '', tm = '', wn = '';
    if (!can(i, w)) return `<button type="button" class="ce" disabled aria-label="${WAY[w]} 안 됨">—</button>`;
    if (w === 'g') {
      const c = candOf(i), p = on && o.loc || (c.cand && c.cand[0]); a = mb ? gLv(r).replace(' ★', '★') : gLv(r); if (c.tm) tm = '<span class="t1">시간제</span>';
      b = p ? esc(mb ? sz(zn(p.z)) : sz(zn(p.z))) + (c.cand.length > 1 && !mb ? ` 외 ${c.cand.length - 1}곳` : '') : WH ? '위치 모름' : whErr ? '위치를 못 받았어요' : '위치 불러오는 중';
    } else if (w === 's') {
      a = gil(o.q * shopP(i)); u = `개당 ${num(shopP(i))}`; const v = vOf(i);
      if (!v) b = '파는 곳 모름'; else { const ps = v.slice(1), pi = on && o.pi != null ? o.pi : ps.find(x => !vFr(x, [i])) ?? ps[0], p = vP(pi), f = vFr(pi, [i]); if (f) { b = mb ? `${esc(f[0])} ${f[1]}단계` : `${esc(f[0])} 우호도 ${f[1]}단계`; wn = ' wn'; } else b = mb ? esc(sz(p.z)) : `${esc(p.n)} · ${esc(sz(p.z))}`; }
    } else if (w === 'm') {
      const c = pOf(i); if (!c) { a = prFail ? '시세 없음' : '불러오는 중'; b = prFail ? '못 받았어요' : '시세를 받고 있어요'; if (mb) b = ''; }
      else if (c.v == null) { a = '매물 없음'; b = '거래 기록도 없어요'; if (mb) b = ''; } else { a = gil(o.q * c.v); u = `개당 ${num(c.v)}`; b = c.st < o.q ? (c.st ? `매물 ${num(c.st)}개뿐` : '지금 매물 없음') : `매물 ${num(c.st)}개`; if (c.st < o.q) wn = ' wn'; }
    } else { const s = IT.S[i], v = craftU(i) * o.q; a = mb ? JS(jobName(s[0])) : `${jobName(s[0])} Lv ${s[1]}${s[2] ? ' ' + '★'.repeat(s[2]) : ''}`; b = v < Infinity ? (mb ? `재료 ${gil(v)}` : `재료 사면 ${gil(v)}`) : `재료 ${ings(i).filter(x => !isCry(x[0])).length}가지`; }
    const lo = w === best(i) ? '<span class="lo">가장 싸요</span>' : '', gw = !on && onWay(o, w) ? '<span class="gw" title="어차피 들르는 곳이에요">가는 길</span>' : '';
    const l1 = tw(a, 14.2) + (u ? 5 + tw(u, 12) : 0) + (tm ? 5 + 36 : 0), up = lo && !mb && l1 + 55 <= cellW; // 첫 줄에 자리가 모자라면 둘째 줄로
    if (u && l1 > cellW) u = '';
    const tg = (lo && !up ? lo : '') + (mb && lo ? '' : gw), long = !mb && tg && tw(b, 12) + (gw ? 40 : 0) + (lo && !up ? 52 : 0) > cellW;
    return `<button type="button" class="ce" data-cid="${i}" data-w="${w}" aria-pressed="${on}" aria-label="${esc(r[0])} · ${WAY[w]}"><b>${esc(a)}${tm}${u ? `<small>${u}</small>` : ''}${up ? lo : ''}</b><span class="c2${wn}">${tg}${mb && tg ? '' : `<span class="bt1"${long ? ` title="${b}"` : ''}>${b}</span>`}</span></button>`;
  }
  const uName = b => typeof b === 'string' ? it(RID.get(+b.slice(1))[2])[0] : it(b)[0];
  let RID = new Map();
  function useLine(o) { const U = MD.usedBy.get(o.id) || []; if (!U.length) return ''; const n = [...new Set(U.slice().sort((a, b) => b.q - a.q).map(e => uName(e.b)))]; return `<button type="button" class="ul" data-tree="${o.id}" title="${esc(n.join(' · '))}에 쓰여요 · 누르면 제작 나무에서 보여 드려요"><i aria-hidden="true"></i><span>${esc(n[0])}</span>${n.length > 1 ? `<em>외 ${n.length - 1}가지</em>` : ''}</button>`; }
  // 펼친 자리: 방법마다 자세히 (모든 위치 · 파는 곳 · 우호도 · 들어가는 재료)
  function dtHtml(o) {
    const i = o.id, r = o.r, c = candOf(i), now = Date.now(), v = vOf(i);
    const g = canG(i) ? `<b class="dh g">${esc(gLv(r))}</b>` + (c.cand ? c.cand.map(p => `<p><span class="vn">${esc(zn(p.z))}</span> ${xy(p)}${p.spot ? `<span class="vz">${esc(p.spot)}</span>` : ''}${p.nid && WH.T[p.nid] ? `<span class="vz tmx">${etWin(nextWin(WH.T[p.nid], now))}</span>` : ''}${p.et ? `<span class="vz">ET ${p.et[0]}~${p.et[1]}시</span>` : ''}${p.bait ? `<span class="vz">미끼 ${esc(p.bait)}</span>` : ''}${p.w ? '<span class="vz">날씨 조건 있어요</span>' : ''}</p>`).join('') : '<p>위치 정보가 아직 없어요.</p>') : '';
    const s = shopP(i) ? `<b class="dh s">한 개 ${gil(shopP(i))}</b>` + (v ? v.slice(1).map(pi => `<p>${vHtml(pi).replace('>· ', '>')}${frHtml(pi, [i])}</p>`).join('') + (v[0] ? `<p>이 밖에 ${v[0]}곳에서도 팔아요.</p>` : '') : '<p>파는 곳 정보가 아직 없어요.</p>') : '';
    const pr = pOf(i), m = tradable(i) ? `<b class="dh m">장터 기준 ${esc(mkScope().name || '고른 서버')}</b><p>${pr && pr.v != null ? `한 개 ${gil(pr.v)} · 지금 매물 ${num(pr.st)}개` : prFail ? '시세를 못 받았어요.' : pr ? '거래 기록과 매물이 없어요.' : '시세를 받고 있어요.'}</p><p>최근 거래 최대 20건의 개당 평균이에요.</p>` : '';
    const S1 = IT.S[i], k = S1 ? `<b class="dh c">${esc(jobName(S1[0]))} Lv ${S1[1]}${S1[2] ? ' ' + '★'.repeat(S1[2]) : ''}</b><p>${S1[3] > 1 ? `한 번에 ${S1[3]}개씩 · ` : ''}${num(Math.ceil(o.q / (S1[3] || 1)))}번 만들어요.</p><p class="dig">${ings(i).map(([x, q]) => `<span class="ii">${img(x, 'iic')}<span>${esc(it(x)[0])}</span><em>×${q}</em></span>`).join('')}</p>` : '';
    return [g, s, m, k].map(x => `<div class="dc${x ? '' : ' no'}">${x}</div>`).join('');
  }
  function row(o) {
    const i = o.id, nm = o.r[0], q = '×' + num(o.q), op = VO.has(i), long = !mb && tw(nm, 14) + tw(q, 14) + 6 > 152, u = useLine(o), d = o.off;
    return `<div class="row${d ? ' dn' : ''}${HL === i ? ' hl' : ''}${op ? ' op' : ''}" data-mid="${i}"><div class="rm"><div class="nmx"><button type="button" class="ck pk${d ? ' on' : ''}" data-pick="${i}" aria-pressed="${d}" aria-label="${esc(nm)} ${d ? '체크 지우기' : '구했어요'}" title="${d ? '구한 재료예요 · 누르면 다시 넣어요' : '구했으면 체크해 주세요 · 길안내와 합계에서 빠져요'}"></button>${img(i, 'nic')}
      <div class="ntx"><div class="n1"><b title="${esc(nm)}">${esc(nm)}</b>${long ? '' : `<span class="q">${q}</span>`}</div><div class="n2">${long ? `<span class="q">${q}</span>` : ''}${u}</div></div>${o.w === 'g' && !d ? bellHtml(o, true) : ''}<button type="button" class="xp" data-xp="${i}" aria-expanded="${op}" aria-label="${esc(nm)} 자세히 ${op ? '접기' : '보기'}" title="파는 곳 · 나오는 곳 모두 보기"><i></i></button></div>
      <div class="cells" style="--x:${Math.max(0, WK.indexOf(o.w))}"><i class="slab w-${o.w}" aria-hidden="true"></i>${WK.map(w => cell(o, w)).join('')}</div></div><div class="dt">${op ? dtHtml(o) : ''}</div></div>`;
  }
  function patchRow(e, n) {
    const q = e.querySelector('.q'), q0 = q && q.textContent; morph(e, n);
    const q2 = e.querySelector('.q'); if (q2 && q0 !== q2.textContent && !RM()) q2.animate([{ color: 'var(--pri)', transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 500 });
  }
  // 숫자가 굴러가며 바뀜
  function roll(el, to, f = num) {
    if (!el) return; const from = +(el.dataset.v || 0), was = el.dataset.on; el.dataset.v = to; el.dataset.on = 1; if (el._r) cancelAnimationFrame(el._r); el._r = 0;
    if (from === to || RM() || !was) { el.textContent = f(to); return; }
    const t0 = performance.now(), st = t => { const k = Math.min(1, (t - t0) / 520), e = 1 - (1 - k) ** 3; el.textContent = f(Math.round(from + (to - from) * e)); el._r = k < 1 ? requestAnimationFrame(st) : 0; }; el._r = requestAnimationFrame(st);
  }
  /* 이름표(k)로 맞춘 목록 바꾸기: 남는 것은 미끄러지고 · 새것은 나타나고 · 빠지는 것은 사라짐 (l.sig = 바뀜을 견줄 글) */
  const EZ = 'cubic-bezier(.22,.8,.26,1)', el1 = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  function keyed(box, list, first) {
    if (!box) return; const still = first || RM(), old = new Map([...box.children].filter(e => e.dataset.k && !e._gone).map(e => [e.dataset.k, e])), R = new Map(); if (!still) old.forEach((e, k) => R.set(k, e.getBoundingClientRect()));
    const br = box.getBoundingClientRect(), keep = new Set(list.map(l => l.k));
    old.forEach((e, k) => {
      if (keep.has(k)) return; e._gone = 1; if (still) { e.remove(); return; } const r = R.get(k);
      Object.assign(e.style, { position: 'absolute', left: r.left - br.left + 'px', top: r.top - br.top + 'px', width: r.width + 'px', margin: 0, pointerEvents: 'none', zIndex: 0 }); const an = e.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' }); an.onfinish = an.oncancel = () => e.remove();
    });
    let prev = null; const L = list.map(l => {
      let e = old.get(l.k); const isNew = !e, sig = l.sig || l.html;
      if (!e) { e = el1(l.html); e.dataset.k = l.k; }
      else if (e._h !== sig) { const n = el1(l.html); n.dataset.k = l.k; if (l.patch) l.patch(e, n); else { e.innerHTML = n.innerHTML; e.className = n.className; } if (!still && l.flash) e.animate([{ backgroundColor: 'rgba(109,79,224,.12)' }, {}], { duration: 900, easing: 'ease-out' }); }
      e._h = sig; const nx = prev ? prev.nextElementSibling : box.firstElementChild; if (nx !== e) box.insertBefore(e, nx); prev = e; return [e, isNew];
    });
    if (still) return;
    L.map(([e, isNew]) => [e, isNew, e.getBoundingClientRect()]).forEach(([e, isNew, r]) => {
      const o = R.get(e.dataset.k);
      if (isNew) e.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EZ, delay: 60, fill: 'backwards' });
      else if (o && (Math.abs(o.top - r.top) > 1 || Math.abs(o.left - r.left) > 1)) e.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: 'none' }], { duration: 380, easing: EZ });
    });
  }
  const plansHtml = () => SLD + PLS.map(k => `<div class="plan" role="button" tabindex="0" data-plan="${k}"><div class="pn">${k === 'under' ? `<span>개당</span><span class="stepn"><button type="button" data-st="-5" aria-label="5길 내리기">−</button><input data-n inputmode="numeric" value="${S.N}" aria-label="기준 가격"><button type="button" data-st="5" aria-label="5길 올리기">+</button></span><span>길까지는 사기</span>` : PN[k]}</div><div class="pv"><b><span data-pv></span>길</b><span data-pw></span></div><div class="bar">${WK.map(w => `<i class="${w}"></i>`).join('')}</div></div>`).join('');
  const abt = (un, g) => v => un && !g ? '?' : (un ? '약 ' : '') + num(v); // 아는 값이 하나도 없으면 0 대신 ?
  function plansPaint() {
    const box = body.querySelector('.plans'); if (!box) return;
    PLS.forEach(k => {
      const c = calc(MD.todo, planWay(k)), n = stopsOf(c).n, e = box.querySelector(`[data-plan="${k}"]`), on = MD.c.L.every(o => o.w === planWay(k)(o.id));
      roll(e.querySelector('[data-pv]'), c.gil, abt(c.un, c.gil)); e.querySelector('[data-pw]').textContent = `${n}곳 들르기`;
      WK.forEach(w => { const b = e.querySelector('.bar .' + w), m = c.L.filter(o => !o.off && o.w === w).length; b.style.flexGrow = m; b.style.marginRight = m ? '' : '-2px'; });
      e._on = on; e.title = c.un ? `시세를 모르는 재료 ${c.un}가지는 값에서 빠졌어요` : '';
    });
    // 지금 고른 모습과 똑같은 것 하나 (고른 규칙이 먼저)
    const E = [...box.querySelectorAll('.plan')], hit = E.find(e => e._on && e.dataset.plan === S.plan) || E.find(e => e._on);
    E.forEach(e => { e.classList.toggle('on', e === hit); e.setAttribute('aria-pressed', e === hit); });
    const n = box.querySelector('[data-n]'); if (n && document.activeElement !== n) n.value = S.N;
  }
  function matPaint(first) {
    const box = body.querySelector('.tbl'); if (!box) return; const c = MD.c;
    const pl = body.querySelector('.plans'); pl.hidden = !c; box.hidden = !c; body.querySelector('.mte').innerHTML = c ? '' : `<div class="em">${MD.band.length ? '이 구간은 모두 만들었어요. 수고하셨어요!' : '이 구간에는 레시피가 없어요.'}</div>`; if (!c) return;
    const cw = (box.clientWidth - (mb ? 16 : 32 + (sh ? 266 : 252))) / 4 - (mb ? 12 : 20); cellW = Math.max(60, cw);
    MD.gz = c.L.filter(o => !o.off && o.w === 'g' && o.loc).map(o => ({ id: o.id, z: o.loc.z }));
    plansPaint();
    const hd = WK.map(w => { const L = c.L.filter(o => !o.off && o.w === w), g = L.reduce((a, o) => a + o.gil, 0), un = L.some(o => o.un); return `<div class="hb ${w}"><b>${WAY[w]}</b><span>${L.length}가지${g ? ` · ${un ? '약 ' : ''}${gil(g)}` : ''}</span></div>`; }).join(''), offN = c.L.filter(o => o.off).length;
    patch(box.querySelector('.thd'), `<span class="h0"><b>재료 ${c.L.length}가지</b><span>${offN ? `구한 것 ${offN}가지` : '구했으면 체크'}</span></span><div class="hc">${hd}</div>`);
    box.querySelector('.pf').innerHTML = prFail && !prBusy ? '<span>시세를 못 받았어요. 장터 값은 빼고 셌어요.</span><button type="button" class="cp sm" data-prre>다시 받기</button>' : '';
    const mids = c.L.filter(o => IT.S[o.id]).sort((a, b) => MD.U.indexOf(a.id) - MD.U.indexOf(b.id)), raw = c.L.filter(o => !IT.S[o.id]).sort((a, b) => b.q - a.q || a.id - b.id);
    const R = o => ({ k: 'r' + o.id, html: row(o), patch: patchRow });
    keyed(box.querySelector('.rows'), [...(raw.length ? [{ k: 'h2', html: '<div class="grp">바탕 재료</div>' }] : []), ...raw.map(R), ...(mids.length ? [{ k: 'h1', html: '<div class="grp">만들 수도, 살 수도 있는 재료</div>' }] : []), ...mids.map(R)], first);
    const cov = c.cov.filter(i => !isCry(i)), gone = MD.U.filter(i => !c.by.has(i) && !cov.includes(i)), ch = i => `<span>${img(i, 'gic')}${esc(it(i)[0])}</span>`;
    box.querySelector('.gone').innerHTML = (gone.length ? `<div><b>이제 안 구해도 돼요</b>${gone.map(ch).join('')}</div>` : '') + (cov.length ? `<div><b>이 구간에서 만드는 것으로 채워요</b>${cov.map(ch).join('')}</div>` : '');
    box.querySelector('.foot').textContent = `상점 가격 · 상인 · 채집 위치는 게임 데이터 값이고, 장터는 ${mkScope().name || '고른 서버'} 시세(최근 거래 최대 20건의 개당 평균)예요. 안 한 레시피 ${MD.todo.length}개를 한 번씩 만들 때 드는 개수이고, 「가는 길」은 어차피 들르는 곳이라는 뜻이에요.`;
  }

  function sumHtml() {
    const m = MD, L = m.c ? m.c.L.filter(o => !o.off && o.w !== 'c') : [];
    const tot = m.band.length, tmn = L.filter(o => o.tm && o.w === 'g').length, gat = onL('g'), sg = onL('s').reduce((a, o) => a + o.gil, 0), mk = onL('m');
    const x = EXP.find(e => S.b >= e[2] && S.b < e[2] + e[3]);
    return `<div class="ptt"><b>Lv ${esc(IDX.B[S.b])} 준비물</b><span>${x ? x[0] + ' · ' : ''}${S.b + 1}번째 구간</span></div><i class="vl"></i>
      <div class="k"><span>안 한 레시피</span><b>${m.todo.length}<small>/ ${tot}개</small></b><i class="pb" style="--v:${tot ? ((tot - m.todo.length) / tot * 100).toFixed(1) : 0}"></i></div><i class="vl"></i>
      <div class="k"><span>가져올 재료</span><b>${L.length}<small>가지</small></b></div>
      <div class="k"><span>그중 시간제</span><b class="tmc">${tmn}<small>가지 · 알람 <span data-alc>${alCnt()}</span></small></b></div><i class="vl"></i>
      <div class="k"><span>상점에서 살 것</span><b>${num(sg)}<small>길</small></b></div>
      <div class="k"><span>장터에서 살 것 <span class="pl yd">장터 기준 ${esc(mkScope().name || '고른 서버')}</span></span><b>${sumTxt(mk)}</b></div>
      <div class="k"><span>직접 모으면 아끼는 장터 금액</span><b class="gd">${sumTxt(gat)}</b></div>
      <span class="sp"></span>
      <label class="tgl"><input type="checkbox" data-buy${S.buy ? ' checked' : ''}><span class="sw" aria-hidden="true"></span><span>살 수 있는 중간 재료는 사기</span></label>`;
  }

  /* ---------- 길안내 그리기 ---------- */
  const MW = 396;
  // 지도 한 장: pts = 점(좌표) · 다 들어가게 잘라 보임 (세로로 멀리 떨어져 있으면 칸을 높임) · line 순서대로 잇는 선
  function mapView(map, sf, ae, stops, pinH, mh, line) {
    const pts = (ae ? [ae] : []).concat(stops), xs = pts.map(p => pc(p.x, sf)), ys = pts.map(p => pc(p.y, sf));
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    const MH = Math.round(Math.min(MW, Math.max(mh, (maxy - miny + 18) * MW / 100)));
    let sx = Math.max(maxx - minx + 18, (maxy - miny + 18) * MW / MH, 34); sx = Math.min(sx, 100);
    const sy = sx * MH / MW, cl = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
    const x0 = cl((minx + maxx) / 2 - sx / 2, 0, 100 - sx), y0 = cl((miny + maxy) / 2 - sy / 2, 0, Math.max(0, 100 - sy));
    const P = p => [(pc(p.x, sf) - x0) / sx * 100, (pc(p.y, sf) - y0) / sy * 100]; // %
    const ln = line ? pts.map(p => { const [a, b] = P(p); return (a * MW / 100).toFixed(1) + ',' + (b * MH / 100).toFixed(1); }).join(' ') : '', f = v => v.toFixed(2) + '%';
    const pins = stops.map((s, j) => { const [x, y] = P(s), k = stops.slice(0, j).filter(t => t.x === s.x && t.y === s.y).length; return pinH(s, j, `left:${f(x)};top:${f(y)}${k ? `;margin:${-9 * k}px 0 0 ${14 * k}px` : ''}`); }).join(''); // 같은 자리 핀은 오른쪽 위로 조금씩 비켜 놓음
    const a = ae ? (() => { const [x, y] = P(ae); return `<i class="ae" style="left:${f(x)};top:${f(y)}" aria-hidden="true"></i>${line ? `<span class="aen${stops.reduce((a, s) => a + s.y, 0) / stops.length > ae.y ? ' up' : ''}" style="left:${f(x)};top:${f(y)}">${esc(ae.n)}</span>` : ''}`; })() : '';
    const v = [x0, y0, sx, sy].map(n => n.toFixed(3)).join(','), MZ = window.JamMapZoom, k = map + '|' + v;
    return `<div class="rmap jmz${MZ ? MZ.cls(k) : ''}" style="aspect-ratio:${MW}/${MH}" data-k="${esc(k)}" data-v="${v}"><div class="jmz-l" style="${MZ ? MZ.sty(k) : ''}"><img class="mimg" src="${MAPURL(map)}" alt="" loading="lazy" decoding="async" style="width:${f(100 / sx * 100)};left:${f(-x0 / sx * 100)};top:${f(-y0 / sy * 100)}">
      ${line ? `<svg viewBox="0 0 ${MW} ${MH}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${ln}" fill="none" stroke="#fff" style="stroke-width:calc(5px/var(--z,1))" stroke-linejoin="round" opacity=".8" vector-effect="non-scaling-stroke"/><polyline points="${ln}" fill="none" stroke="#2a2346" style="stroke-width:calc(2.2px/var(--z,1));stroke-dasharray:calc(6px/var(--z,1)) calc(5px/var(--z,1))" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>` : ''}
      ${a}${pins}</div><button type="button" class="jmz-0">원래 크기</button></div>`;
  }
  const liBuy = o => `<li data-hl="${o.id}"${HL === o.id ? ' class="hl"' : ''}>${img(o.id, 'mic')}<span class="n" title="${esc(o.r[0])}">${esc(o.r[0])}</span><span class="q">×${num(o.q)}</span><span class="g">${o.un ? (prBusy ? '시세 받는 중' : '시세 없음') : gil(o.gil)}</span></li>`;
  const sumG = L => { const un = L.some(o => o.un), v = L.reduce((a, o) => a + o.gil, 0); return v ? (un ? '약 ' : '') + gil(v) : ''; };
  const stpHd = (t, tag, name, g) => `<header><span class="pl w-${t}">${tag}</span><b title="${esc(name)}">${esc(name)}</b>${g ? `<em>${g}</em>` : ''}</header>`;
  // 상점이 있는 지역의 지도 (채집 지역 표 → 상점만 있는 지역 표)
  let ZN = null; const zmap = n => { if (!WH) return null; if (!ZN) { ZN = new Map(Object.entries(WH.M || {})); Object.values(WH.Z).forEach(z => ZN.set(z[0], z.slice(1))); } return ZN.get(n) || null; };
  const near = (ae, pts) => { let b = null, bd = Infinity; (ae || []).forEach(a => { const p = { x: a[1], y: a[2], n: a[0] }; pts.forEach(s => { const d = d2(p, s); if (d < bd) { bd = d; b = p; } }); }); return b; };
  function shopCard(g) {
    const p = vP(g.pi), z = p.has && zmap(p.z), f = frHtml(g.pi, g.L.map(o => o.id));
    return `<article class="stp">${z ? mapView(z[0], z[1] || 100, near(z[2], [p]), [p], (s, j, st) => `<span class="dot" style="${st}"></span>`, 116) : ''}${stpHd('s', '상점', p.n, sumG(g.L))}<p class="ps">${esc(p.z)}${p.has ? ` <span class="tn">X ${p.x.toFixed(1)} Y ${p.y.toFixed(1)}</span>` : ''}${f}</p><ul>${g.L.map(liBuy).join('')}</ul></article>`;
  }
  function legCard(l, li, now) {
    const open = l.tm && l.s <= now;
    return `<article class="stp lg${open ? ' cur' : ''}" data-leg="${li}">${mapView(l.map, l.sf, l.a, l.stops, (s, j, st) => `<button type="button" class="pin${s.tm ? ' t' : ''}${HL === s.o.id ? ' hl' : ''}" data-hl="${s.o.id}" style="${st}" aria-label="${j + 1}번 ${esc(s.o.r[0])}" title="${esc(s.o.r[0])}">${j + 1}</button>`, 150, true)}
      <header><span class="pl w-g">모으기</span><b title="${esc(l.zn)}">${esc(l.zn)}</b>${l.tm ? `<span class="pl time${open ? ' open' : ''}">⏰ ${etWin(l)}</span>` : ''}</header>
      <p class="ps">${l.a ? `에테라이트 「${esc(l.a.n)}」에서 가까워요` : l.ae.length ? '' : '도시 안에서 바로 갈 수 있어요'}${l.tm ? `<span class="ti" data-ws="${l.s}" data-we="${l.e}"></span>` : ''}</p>
      <ul>${l.stops.map((s, j) => `<li class="gl${HL === s.o.id ? ' hl' : ''}" data-hl="${s.o.id}"><span class="pn2${s.tm ? ' t' : ''}">${j + 1}</span>${img(s.o.id, 'mic')}<span class="n" title="${esc(s.o.r[0])}">${esc(s.o.r[0])}</span><span class="q">×${num(s.o.q)}</span><span class="g">${esc(gLv(s.o.r))}</span>${bellHtml(s.o, true)}<span class="l2">${s.o.loc.spot != null ? esc(s.o.loc.spot) + ' · ' : ''}${xy(s)}${s.tm ? ' · ' + etWin(s.w) : ''}${s.o.loc.et ? ` · ET ${s.o.loc.et[0]}~${s.o.loc.et[1]}시` : ''}${s.o.loc.bait ? ' · 미끼 ' + esc(s.o.loc.bait) : ''}${s.o.loc.w ? ' · 날씨 조건' : ''}</span></li>`).join('')}</ul></article>`;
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
  const sideHtml = () => `<aside class="side" data-side><button type="button" class="grab" data-grab aria-expanded="false"><span>들를 곳 <b data-nst></b>곳</span><span class="mg"><b data-ngil></b>길</span><i aria-hidden="true"></i></button>
    <div class="sb"><div class="rh"><h3>길안내</h3><span class="sp"></span><span class="pl dark">지금 ET <span data-etnow></span></span></div><p class="sum2"><span>들를 곳 <b data-nst></b>곳</span><span>드는 돈 <b data-ngil></b>길</span></p>
      <div data-strip></div><div class="stops" data-stops></div><div data-snote></div><div data-cry></div><div class="rfoot" data-rfoot></div></div></aside>`;
  function sidePaint(first) {
    const sd = body.querySelector('[data-side]'); if (!sd) return; const now = Date.now(), c = MD.c, q = x => sd.querySelector(x), R = route(now); RSIG = rsig(R) + '#' + Math.floor(etMin(now) / 60);
    const M = onL('m'), sg = c ? MD.st.sg : { G: [], no: [] }, cs = c && S.cry ? crySum(c) : { v: 0, miss: 0 }, g = c ? c.gil + cs.v : 0, un = c ? c.un + cs.miss : 0;
    const n = c ? MD.st.n + (S.cry && c.cry.length && !M.length ? 1 : 0) : 0;
    sd.querySelectorAll('[data-nst]').forEach(e => roll(e, n)); sd.querySelectorAll('[data-ngil]').forEach(e => roll(e, g, abt(un, g)));
    const tmn = R.legs.reduce((a, l) => a + l.stops.filter(s => s.tm).length, 0);
    q('[data-strip]').innerHTML = tmn ? stripHtml(R, now) : '';
    const L = [];
    if (M.length) { const h = `<article class="stp">${stpHd('m', '장터', '장터 게시판', sumG(M))}<p class="ps">가까운 도시 어디서나 · ${esc(mkScope().name || '고른 서버')} 시세</p><ul>${M.map(liBuy).join('')}</ul></article>`; L.push({ k: 'm', html: h, flash: 1 }); }
    sg.G.forEach(x => L.push({ k: 's' + x.pi, html: shopCard(x), flash: 1 }));
    if (sg.no.length) L.push({ k: 'sno', html: `<article class="stp">${stpHd('s', '상점', '파는 곳을 몰라요', sumG(sg.no))}<p class="ps">파는 곳 정보가 아직 없는 재료예요</p><ul>${sg.no.map(liBuy).join('')}</ul></article>` });
    R.legs.forEach((l, i) => L.push({ k: 'g' + l.z + (l.tm ? 't' + R.legs.slice(0, i).filter(p => p.z === l.z && p.tm).length : ''), html: legCard(l, i, now), flash: 1 }));
    keyed(q('[data-stops]'), L, first);
    const nx = c ? c.L.filter(o => !o.off && o.w === 'x') : [], nm = (t, a) => a.length ? `<p class="smt sn">${t}: ${a.map(o => esc(o.r[0])).join(' · ')}</p>` : '';
    q('[data-snote]').innerHTML = !c ? '<p class="smt">안 한 레시피가 있으면 들를 곳을 지도에 이어 드려요.</p>' : (!WH ? `<div class="em sm">${whErr ? '채집 위치를 못 불러왔어요' : '채집 위치 불러오는 중…'}</div>` : nm('위치 정보가 아직 없어요', R.nol)) + nm('구하는 곳 정보가 아직 없어요', nx);
    const cr = c && c.cry.length, cx = q('[data-cry]'), cv = cr ? crySum(c) : null;
    patch(cx, cr ? `<div class="cry"><span class="cl">${c.cry.map(o => `<span title="${esc(o.r[0])}">${img(o.id, 'cic')}${num(o.q)}</span>`).join('')}</span><label class="tgl"><input type="checkbox" data-crysw${S.cry ? ' checked' : ''}><span class="sw" aria-hidden="true"></span><span>크리스탈도 장터에서 사기</span><em>${cv.n ? '+' + (cv.miss ? '약 ' : '') + gil(cv.v) : prFail ? '시세 없음' : ''}</em></label></div>` : '');
    patch(q('[data-rfoot]'), (tmn && !gaBad ? '<button type="button" class="cp sm" data-bellall>🔔 시간제 알람 모두 켜기</button>' : '') + (n ? '<button type="button" class="cp sm" data-copy>📋 길안내 복사</button>' : ''));
    clock(now);
  }
  function copyRoute() {
    const now = Date.now(), R = route(now), M = onL('m'), sg = MD && MD.st ? MD.st.sg.G : [], out = [];
    if (M.length) out.push('🏪 장터에서 살 것\n   ' + M.map(o => `${o.r[0]} ×${o.q}`).join(', '));
    if (sg.length) out.push('🛒 상점에서 살 것\n' + sg.map(g => { const f = vFr(g.pi, g.L.map(o => o.id)); return `   ${vTxt(g.pi)}${f ? ` (${frTxt(f)})` : ''}: ${g.L.map(o => `${o.r[0]} ×${o.q}`).join(', ')}`; }).join('\n'));
    if (R.legs.length) out.push('🗺️ 모을 것\n' + R.legs.map((l, i) => `${i + 1}. ${l.zn}${l.a ? ` (에테라이트 ${l.a.n})` : ''}${l.tm ? ` · ${etWin(l)}` : ' · 언제든'}\n` + l.stops.map((s, j) => `   ${j + 1}) ${s.o.r[0]} ×${s.o.q} · X${s.x.toFixed(1)} Y${s.y.toFixed(1)}${s.tm ? ' · ' + etWin(s.w) : ''}`).join('\n')).join('\n'));
    if (!out.length) return; const ok = () => toast('길안내를 복사했어요'), no = () => toast('복사하지 못했어요');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.join('\n')).then(ok, no); else no();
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
  const SLD = '<i class="sld" aria-hidden="true"></i>', SG = ['.jobs', '.bands', '.vseg', '.fseg', '.plans'], SP = {};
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
    return `<div class="lh"><button type="button" class="ck${all ? ' on' : ''}" data-all aria-pressed="${!!all}" aria-label="지금 보이는 ${L.length}개 ${all ? '체크 모두 지우기' : '모두 체크'}"${L.length ? '' : ' disabled'}></button><span class="lt" data-all>전체 체크</span><span class="lc">${q ? `${esc(jobName(S.j))} 모든 구간에서 ${L.length}개 찾았어요` : `지금 보이는 ${L.length}개`}</span></div>
      <div class="ls" data-list>${listHtml(L)}</div>`;
  }
  const VT = { list: ['레시피', '무엇을 만들까요?'], mat: ['재료 고르기', '재료, 어떻게 구할까요?'], tree: ['제작 나무', '무엇으로, 무엇을 만드나요?'] };
  const vsegHtml = () => SLD + VWS.map(k => `<button type="button" role="tab" class="vs${S.tab === k ? ' on' : ''}" data-tab="${k}" aria-selected="${S.tab === k}">${VT[k][0]}</button>`).join('');
  function viewHtml() {
    if (S.tab === 'tree') return '<div data-tree-host></div>';
    if (S.tab === 'mat') return `<div class="mte"></div><section class="plans" aria-label="한꺼번에 정하기">${plansHtml()}</section><div class="two"><section class="tbl"><div class="thd"></div><div class="pf"></div><div class="rows"></div><div class="gone"></div><p class="foot"></p></section>${sideHtml()}</div>`;
    return `<div class="two"><div><div class="fl"><div class="fseg" role="group" aria-label="보기">${segHtml()}</div>
        <label class="qbox"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" class="qi" data-q placeholder="레시피 이름 찾기 (모든 구간)" value="${esc(S.q)}" aria-label="레시피 이름 찾기"></label></div><div data-main>${listBlock()}</div></div>${sideHtml()}</div>`;
  }
  function sizes() { const w = body.clientWidth; mb = w <= 940; sh = w <= 1320; root.classList.toggle('mb', mb); root.classList.toggle('shs', sh); root.classList.toggle('wd', w > 1260); }
  function draw(still) {
    if (!body) return;
    if (!IDX || !IT || !RJ[S.j]) { body.innerHTML = err ? `<div class="em"><b>제작수첩을 못 불러왔어요</b><br>${esc(err.message)}</div>` : '<div class="em">제작수첩 불러오는 중…</div>'; return; }
    if (!IDX.N[S.j][S.b]) { const b = IDX.N[S.j].findIndex(n => n > 0); S.b = b < 0 ? 0 : b; }
    treeOff(); slKeep(); sizes(); model();
    body.innerHTML = `<div class="hd"><h2>🔨 제작수첩</h2><span class="all" data-alln>${allTxt()}</span><span class="sp"></span><span class="loc">${syTxt()}</span></div>
      <div class="jobs" role="group" aria-label="제작 직업">${chipsJob()}</div>
      <section class="lvc" aria-label="레벨 구간" style="--b:${S.b}"><div class="lvh">${lvHead()}</div><div class="mini" aria-hidden="true">${miniBand()}</div>
        <div class="scr"><div class="scin"><div class="ex" aria-hidden="true">${EXP.map(e => `<span style="grid-column:span ${e[3]}">${e[0]} <em>${e[1]}</em></span>`).join('')}</div><div class="bands" role="group" aria-label="수첩 구간">${chipsBand()}</div></div></div>
        <div class="sum" data-sum>${sumHtml()}</div></section>
      <div class="topx"><h3 class="ttl">${VT[S.tab][1]}</h3><div class="vseg" role="tablist" aria-label="제작수첩 보기">${vsegHtml()}</div></div>
      <div class="vw">${viewHtml()}</div>`;
    upd(true); slGo(still === true); if (S.tab === 'list') wireMore(); bandSee();
    if (S.tab === 'tree') treeOn();
    if (slRO) { slRO.disconnect(); const w = body.querySelector('.jobs'); let w0 = w.offsetWidth; slRO.observe(w); slRO.cb = () => { if (w.offsetWidth !== w0) { w0 = w.offsetWidth; sizes(); upd(true); slGo(true); } }; }
  }
  // 고른 구간이 가운데로 (옆으로 밀어 보는 좁은 화면)
  function bandSee() { const w = body.querySelector('.scr'), c = w && w.querySelector('.bc.on'); if (!c || w.scrollWidth <= w.clientWidth + 2) return; const x = c.offsetLeft - (w.clientWidth - c.offsetWidth) / 2; if (SP.x != null && !RM()) { w.scrollLeft = SP.x; w.scrollTo({ left: x, behavior: 'smooth' }); } else w.scrollLeft = x; }
  // 셈을 다시 하고 바뀐 곳만 고침: 준비물 띠 · 비교표 · 길안내 · 제작 나무 · 시세 · 알람
  function upd(first) {
    if (!body || !IDX || !IT || !RJ[S.j] || !body.querySelector('[data-sum]')) return;
    model(); patch(body.querySelector('[data-sum]'), sumHtml());
    if (S.tab === 'mat') { matPaint(!!first); if (!first) slGo(); }
    if (S.tab !== 'tree') sidePaint(!!first); else if (TR && TR.on()) TR.update();
    wantPrices(); syncBells(); tick();
    if (MD.c && !GA && !gaBad && timedOn().length) loadGA().then(syncBells, () => upd());
  }
  /* ---------- 제작 나무 (book-tree.js 를 처음 열 때 받음) ---------- */
  const treeCtx = { it, img, esc, num, gil, jobName, gLv, RM, sz, SLD, data: () => ({ c: MD && MD.c, lv: x => IT.S[x] ? [IT.S[x][0], IT.S[x][1]] : null, job: S.j, band: S.b, empty: MD && !MD.c ? (MD.band.length ? '이 구간은 모두 만들었어요. 수고하셨어요!' : '이 구간에는 레시피가 없어요.') : '' }),
    how: o => o.w === 'g' ? `${gLv(o.r)}${o.loc ? ' · ' + sz(zn(o.loc.z)) : ''}` : o.w === 's' ? `상점 ${gil(o.gil)}${o.pi != null ? ' · ' + vP(o.pi).n : ''}` : o.w === 'm' ? `장터${o.gil ? ' ' + gil(o.gil) : '에서 사기'}` : '구하는 곳 정보가 없어요',
    title: t => { const e = body && body.querySelector('.ttl'); if (e) e.textContent = t; }, toMat: id => { S.tab = 'mat'; saveS(); refresh(); flash(`.row[data-mid="${id}"]`); } };
  function treeOff() { if (TR) try { TR.unmount(); } catch (e) {} }
  function treeOn() {
    const el = body.querySelector('[data-tree-host]'); if (!el) return;
    const go = () => { if (!body || S.tab !== 'tree' || !el.isConnected) return; TR = window.JamBookTree; TR.mount(el, treeCtx, treeAt); treeAt = null; if (toTop) { toTop = false; const t = body.querySelector('.topx'); requestAnimationFrame(() => { if (t.isConnected && t.getBoundingClientRect().top > 80) t.scrollIntoView({ block: 'start', behavior: RM() ? 'auto' : 'smooth' }); }); } };
    if (window.JamBookTree) { go(); return; }
    el.innerHTML = '<div class="em">제작 나무 불러오는 중…</div>';
    (trP || (trP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book-tree.js?v=' + VER; s.onload = () => window.JamBookTree ? ok() : no(); s.onerror = no; document.head.appendChild(s); }))).then(go, () => { trP = null; if (el.isConnected) el.innerHTML = '<div class="em"><b>제작 나무를 못 불러왔어요</b><br><button type="button" class="cp sm" data-tree-re>다시 시도</button></div>'; });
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
    upd();
    if (S.f !== 'all') { clearTimeout(ckT); ckT = setTimeout(() => { if (body) refresh(); }, RM() ? 0 : 450); } // 「안 한 것/한 것」: 선이 다 그어진 뒤 빼기
  }
  /* ---------- 시계 (1초마다: ET · 「지금」 선 · 남은 시간 · 창이 닫히거나 ET 시가 바뀌면 길안내 다시) ---------- */
  function clock(now) {
    const sd = body && body.querySelector('[data-side]'); if (!sd) return;
    const e = sd.querySelector('[data-etnow]'); if (e) e.textContent = etTxt(etMin(now));
    const st = sd.querySelector('[data-t0]'), nl = st && st.querySelector('.nowl');
    if (nl) { const x = Math.min(100, Math.max(0, (now - +st.dataset.t0) / (1440 * EM) * 100)); nl.style.left = x.toFixed(2) + '%'; st.querySelectorAll('.smk.now').forEach(k => { k.style.left = x.toFixed(2) + '%'; }); }
    sd.querySelectorAll('[data-ws]').forEach(el => { el.textContent = winTxt({ s: +el.dataset.ws, e: +el.dataset.we }, now); });
  }
  function tick() {
    clearTimeout(tickT);
    if (!body || !body.isConnected) return;
    const now = Date.now();
    if (body.querySelector('[data-side]')) { if (WH && MD && MD.c && rsig(route(now)) + '#' + Math.floor(etMin(now) / 60) !== RSIG) sidePaint(); else clock(now); }
    tickT = setTimeout(tick, 1000 - (now % 1000) + 5);
  }
  function setHL(id, from) {
    HL = HL === id ? 0 : id;
    body.querySelectorAll('[data-mid],[data-hl]').forEach(el => el.classList.toggle('hl', HL !== 0 && +(el.dataset.mid || el.dataset.hl) === HL));
    if (!HL) return;
    // 반대쪽에서 보이게: 표에서 누르면 길안내 칸 안에서만 굴림 · 길안내에서 누르면 표의 그 줄로
    if (from === 'side') { const box = body.querySelector('.side'), el = box && box.querySelector(`li[data-hl="${HL}"]`); if (box && el && !sh && box.scrollHeight > box.clientHeight + 4) { const b = box.getBoundingClientRect(), r = el.getBoundingClientRect(); if (r.top < b.top || r.bottom > b.bottom) box.scrollTo({ top: box.scrollTop + r.top - b.top - box.clientHeight / 2, behavior: RM() ? 'auto' : 'smooth' }); } }
    else if (!sh) { const el = body.querySelector(`.row[data-mid="${HL}"]`), r = el && el.getBoundingClientRect(); if (r && (r.top < 90 || r.bottom > innerHeight - 20)) el.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); }
  }
  function pickJob(j) {
    S.j = j; S.q = ''; saveS();
    if (RJ[j]) { S.b = Math.min(S.b, IDX.B.length - 1); draw(); return; }
    // 처음 고른 직업: 받는 동안 지금 화면을 두고 바탕만 먼저 옮김
    if (body && body.querySelector('.jobs')) { slKeep(); patch(body.querySelector('.jobs'), chipsJob()); slGo(); need(j).then(() => { if (S.j === j) draw(); }); return; }
    draw(); need(j).then(draw);
  }
  let toTop = false; // 제작 나무를 열면 나무가 다 보이게 그 자리로 굴림
  function setView(k) { if (S.tab === k) return; S.tab = k; toTop = k === 'tree'; saveS(); refresh(); if (!RM()) { const v = body.querySelector('.vw'); if (v) v.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EZ }); } }
  function setPlan(k) { S.plan = k; S.buy = false; MD.U.forEach(i => { delete S.pick[i]; }); saveS(); upd(); }
  function setN(n) { S.N = Math.min(9999, Math.max(0, n || 0)); setPlan('under'); }
  function onClick(ev) {
    const t = ev.target;
    const j = t.closest('[data-j]'); if (j) { pickJob(+j.dataset.j); return; }
    const b = t.closest('[data-b]'); if (b) { S.b = +b.dataset.b; S.q = ''; saveS(); draw(); return; }
    const f = t.closest('[data-f]'); if (f) { S.f = f.dataset.f; saveS(); refresh(); return; }
    const tb = t.closest('[data-tab]'); if (tb) { setView(tb.dataset.tab); return; }
    const ck = t.closest('[data-ck]'); if (ck) { const id = +ck.dataset.ck; if (isDone(id)) delete S.done[id]; else S.done[id] = S.j; saveS(); afterCheck(); return; }
    if (t.closest('[data-all]')) { const L = curL; if (!L.length) return; const on = !L.every(r => isDone(r[0])); L.forEach(r => { if (on) S.done[r[0]] = S.j; else delete S.done[r[0]]; }); saveS(); afterCheck(); return; }
    const st = t.closest('[data-st]'); if (st) { setN(S.N + +st.dataset.st); const n = body.querySelector('[data-n]'); if (n) n.value = S.N; return; }
    if (t.closest('[data-n]')) return;
    const ce = t.closest('.ce[data-w]'); if (ce) { const id = +ce.dataset.cid; S.pick[id] = ce.dataset.w; saveS(); upd(); return; }
    const pl = t.closest('[data-plan]'); if (pl) { setPlan(pl.dataset.plan); return; }
    const pk = t.closest('[data-pick]'); if (pk) { const id = +pk.dataset.pick; if (S.skip[id]) delete S.skip[id]; else S.skip[id] = 1; saveS(); upd(); return; }
    const bl = t.closest('[data-bell]'); if (bl) { bell(bl); return; }
    if (t.closest('[data-bellall]')) { bellAll(); return; }
    if (t.closest('[data-copy]')) { copyRoute(); return; }
    if (t.closest('[data-prre]')) { prFail = 0; wantPrices(); return; }
    if (t.closest('[data-tree-re]')) { treeOn(); return; }
    if (t.closest('[data-grab]')) { const s = body.querySelector('.side'), o = s.classList.toggle('op'); t.closest('[data-grab]').setAttribute('aria-expanded', o); return; }
    const xp = t.closest('[data-xp]'); if (xp) { const id = +xp.dataset.xp; if (VO.has(id)) VO.delete(id); else VO.add(id); matPaint(); return; }
    const tr = t.closest('[data-tree]'); if (tr) { treeAt = +tr.dataset.tree; setView('tree'); return; }
    const hl = t.closest('[data-hl]'); if (hl) { setHL(+hl.dataset.hl, 'route'); return; }
    const mr = t.closest('.nmx'); if (mr && !t.closest('button,a,input,label')) { setHL(+mr.closest('[data-mid]').dataset.mid, 'side'); return; }
  }
  function onKey(ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('.plan')) { ev.preventDefault(); ev.target.click(); } }
  let nT = 0;
  function onInput(ev) {
    const e = ev.target;
    if (ev.type === 'input' && e.matches('[data-q]')) { S.q = e.value; redrawList(); }
    else if (ev.type === 'input' && e.matches('[data-n]')) { clearTimeout(nT); nT = setTimeout(() => setN(parseInt(e.value, 10)), 250); }
    else if (ev.type === 'change' && e.matches('[data-n]')) e.value = S.N;
    else if (ev.type === 'change' && e.matches('[data-crysw]')) { S.cry = e.checked; saveS(); upd(); }
    // 「살 수 있는 중간 재료는 사기」: 켜면 직접 만들기로 골라 둔 것도 사는 것으로, 끄면 상점으로 골라 둔 중간 재료를 되돌림 (이 구간 것만)
    else if (ev.type === 'change' && e.matches('[data-buy]')) { S.buy = e.checked; MD.U.forEach(i => { if (IT.S[i] && shopP(i)) delete S.pick[i]; }); saveS(); upd(); }
  }
  // 표 머리가 위에 붙으면 화면 위 메뉴 단추에 안 가리게 그 아래에 붙이고, 위쪽은 가림
  let scR = 0; const onScroll = () => { if (!scR) scR = requestAnimationFrame(() => { scR = 0; const h = body && body.querySelector('.thd'); if (h) h.classList.toggle('stk', h.getBoundingClientRect().top <= 53); }); };
  const onAlarm = () => syncBells();
  const onMkt = () => { PV++; prFail = 0; upd(); };
  /* ---------- 바로 가기: window.JamOpenAt = { k:'book', tab:'craft', item } ---------- */
  function flash(sel) { const go = () => { const e = body && body.querySelector(sel); if (!e) return; e.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); e.classList.add('fls'); setTimeout(() => e.classList.remove('fls'), 2600); }; requestAnimationFrame(() => requestAnimationFrame(go)); }
  async function goItem(id) {
    const s = IT.S[id], O = [...new Set([S.j, ...(s ? [s[0]] : []), 0, 1, 2, 3, 4, 5, 6, 7])], me = body;
    let hit = null, use = null, all = false;
    for (const j of O) { if (!RJ[j]) await need(j); if (body !== me) return; const R = RJ[j] || []; const r = R.find(x => x[2] === id); if (r) { hit = [j, r]; break; } if (!use) { const u = R.find(x => { for (let k = 6; k < x.length; k += 2) if (x[k] === id) { all = true; return !isDone(x[0]); } return false; }); if (u) use = [j, u]; } }
    const h = hit || use; if (!h) { toast(all ? '이 재료가 드는 레시피는 모두 만들었어요' : '제작수첩에 없는 아이템이에요'); return; }
    S.j = h[0]; S.b = h[1][1]; S.q = ''; if (hit) S.f = 'all'; S.tab = hit ? 'list' : 'mat'; saveS(); draw();
    if (hit) { const n = curL.indexOf(hit[1]); const m = body.querySelector('[data-more]'); if (m && n >= CH) { m.insertAdjacentHTML('beforebegin', curL.slice(+m.dataset.more, n + 1).map(recRow).join('')); m.dataset.more = n + 1; } }
    flash(hit ? `.rw[data-rid="${hit[1][0]}"]` : `.row[data-mid="${id}"]`);
  }
  function openAt() { const A = window.JamOpenAt; if (!A || A.k !== 'book' || A.tab !== 'craft' || !IT || !IDX || !body) return; window.JamOpenAt = null; if (+A.item) goItem(+A.item); }

  // 어두운 화면 (기기 설정 · 사이트 테마 두 곳에 같은 규칙)
  const dark = r => `${r} .jbc{--ink:#eceaf3;--sub:#a09cb0;--fa:#9a95ae;--mute:#857f99;--line:#3a3550;--rl:#322e43;--ac2:#2c2750;--okb:#1d3329;--card:#24212f;--bgs:#1b1924;--soft:#2e2a3c;--timeb:#3d1f2c;--time:#f07fae;--bad:#f2937f;--gold:#f0c46a;--trk:#3a3550;--acl:#4b4380;--pri2:#c9bcff;--ok2:#86d7a9;--okl:#2f5a47;--sm1:#2a2645;--wg:#86d7a9;--wgb:#1d3329;--wgl:#35664f;--wgt:#a5e6c3;--ws:#f0c46a;--wsb:#3a2f17;--wsl:#6e5a2c;--wst:#f6d791;--wm:#8cc4f0;--wmb:#182c3d;--wml:#345c7d;--wmt:#b1d8f7;--wc:#c9bcff;--wcb:#2c2750;--wcl:#51488b;--wct:#d9d0ff}
${r} .jbc .cp.on{border-color:#4b4380;color:#c9bcff}${r} .jbc .cp .cn{background:#ffffff14}${r} .jbc .lv,${r} .jbc .pl.bd{color:#c9bcff}${r} .jbc .pl.yd{background:#3a2f17;color:#f0c46a}${r} .jbc .pl.fr{background:#17332f;color:#7fd6c8}
${r} .jbc .pl.time{color:#f59ac0}${r} .jbc .pl.time.open,${r} .jbc .pin.t,${r} .jbc .pn2.t,${r} .jbc .bl.on{background:#c23f70;color:#fff}${r} .jbc .bl.pz{border-color:#5a2c40}${r} .jbc .ck{border-color:#5a5373}${r} .jbc .tgl .sw{background:#4a4560}${r} .jbc .tgl input:checked+.sw{background:var(--pri)}${r} .jbc .cp::before{background:linear-gradient(90deg,#2f6b55,#24493d)}
${r} .jbc .st2{border-color:#4a4560}${r} .jbc .nowl,${r} .jbc .nowl::before{background:#eceaf3;color:#16151a}${r} .jbc .pn2,${r} .jbc .pl.dark{background:#4a4270}${r} .jbc .plan.on{background:#24212f}`;

  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jbc-css'; css.textContent = `
.jbc{--ink:#221d3d;--sub:#6b6585;--mute:#9a94b0;--line:#e7e3f3;--pri:#6d4fe0;--ac2:#efedff;--ok:#16a36a;--okb:#effaf4;--card:#fff;--soft:#f4f2fa;--time:#d6487e;--timeb:#fdeaf1;--gold:#8a5a00;--trk:#e9e5f4;--acl:#d6cffc;--pri2:#5a3fd0;--ok2:#0e7f52;--okl:#bfe6d3;--sm1:#f6f4ff;--fa:#75708f;--rl:#f0eef6;--bgs:#fff;--bad:#b4452f;--wg:#1f8a5b;--wgb:#e6f4ec;--wgl:#9fd4b9;--wgt:#14724a;--ws:#96650a;--wsb:#fdf3de;--wsl:#ecca86;--wst:#83560a;--wm:#2c67b3;--wmb:#e8f1fb;--wml:#a8c9ee;--wmt:#1f5796;--wc:#6d4fe0;--wcb:#f0ecfd;--wcl:#c3b5f4;--wct:#5a3fc9;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jbc *{box-sizing:border-box}
.jbc .hd{display:flex;align-items:center;gap:10px;margin:2px 0 10px;flex-wrap:wrap}.jbc .hd h2{margin:0;font-size:19px;line-height:26px;white-space:nowrap}.jbc .hd h2 small{font-size:13px;color:var(--sub);font-weight:700;margin-left:6px}.jbc .hd .sp{flex:1}
.jbc .loc{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:var(--sub);background:var(--soft);white-space:nowrap;word-break:keep-all}
@property --p{syntax:'<percentage>';inherits:true;initial-value:0%}
.jbc .cp{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:6px;box-sizing:border-box;height:30px;line-height:30px;padding:1px 12px 0;border-radius:999px;border:1px solid var(--line);background:var(--card);color:inherit;font:inherit;font-size:13px;line-height:30px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer;flex:none}
.jbc .cp::before{content:'';position:absolute;left:0;bottom:0;top:0;width:var(--p,0%);z-index:-1;background:linear-gradient(90deg,#93dcc2,#c9f0e1);opacity:.55;pointer-events:none;transition:width .5s ease}
.jbc .cp.on{background:var(--ac2);border-color:#d6cffc;color:var(--pri)}.jbc .cp.full{border-color:#9fdcc2}
.jbc .cp .cn{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;line-height:18px;min-width:18px;padding:1px 6px 0;border-radius:999px;font-size:11px;font-weight:800;background:#0000000d;color:var(--sub);font-variant-numeric:tabular-nums}
.jbc .cp.on .cn{background:#6d4fe01f;color:var(--pri)}
.jbc .cp.sm{height:28px;line-height:28px;padding:2px 12px 0}@media(min-resolution:1.9dppx){.jbc .cp.sm{padding-top:1px}}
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
.jbc .lvh .pl.nmb{padding:0 8px}.jbc .sum .k .pl.yd{padding-top:.5px}.jbc .lvh{display:flex;align-items:center;gap:10px;margin-bottom:10px;white-space:nowrap}.jbc .lvh h3{margin:0;font-size:14.5px;line-height:22px}.jbc .lvh .sp{flex:1}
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
/* 요약 띠 */
.jbc .sum{position:relative;display:flex;align-items:center;gap:18px;margin:12px -16px 0;padding:12px 18px 13px;border-top:1px solid var(--line);border-radius:0 0 17px 17px;background:linear-gradient(100deg,var(--sm1),var(--card) 70%)}
.jbc .sum::before{content:'';position:absolute;top:-7px;left:calc(16px + (100% - 32px)*(var(--b) + .5)/20);width:12px;height:12px;margin-left:-6px;transform:rotate(45deg);box-sizing:border-box;background:var(--sm1);border:1px solid var(--line);border-width:1px 0 0 1px;transition:left .28s cubic-bezier(.3,.8,.3,1)}
.jbc .ptt{display:flex;flex-direction:column;gap:3px;flex:none;white-space:nowrap}.jbc .ptt b{font-size:15px;line-height:22px}.jbc .ptt span{font-size:11.5px;line-height:16px;color:var(--sub)}
.jbc .sum .k{display:flex;flex-direction:column;gap:1px;white-space:nowrap}.jbc .sum .k>span{display:flex;align-items:center;gap:6px;height:22px;font-size:12px;color:var(--sub)}.jbc .sum .k b{font-size:19px;line-height:26px;font-variant-numeric:tabular-nums}.jbc .sum .k b small{font-size:12px;color:var(--sub);margin-left:3px;font-weight:700}
.jbc .sum .pb{width:100%;min-width:90px;height:4px;margin:2px 0 -6px}
.jbc .sum .k b.tmc{color:var(--time)}.jbc .sum .k b.gd{color:var(--gold)}.jbc .sum .sp{flex:1}.jbc .sum .vl{width:1px;align-self:stretch;background:var(--line);flex:none}.jbc .sum .tgl{margin-top:0;flex:none}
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
.jbc .smt{margin:0;font-size:12.5px;color:var(--sub);line-height:1.6}.jbc .smt.sn{margin:2px 0 4px;font-size:11.5px}.jbc .smt b{color:var(--ink)}
.jbc .pl.cnt{background:var(--soft);color:var(--sub);min-width:24px;height:20px;line-height:20px;font-size:11px}
.jbc .tgl{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}.jbc .tgl input{position:absolute;opacity:0;width:1px;height:1px}
.jbc .tgl .sw{position:relative;width:34px;height:20px;border-radius:999px;background:#d9d4ea;transition:background .2s;flex:none}.jbc .tgl .sw::after{content:'';position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px #0003;transition:transform .2s}
.jbc .tgl input:checked+.sw{background:var(--pri)}.jbc .tgl input:checked+.sw::after{transform:translateX(14px)}.jbc .tgl input:focus-visible+.sw{outline:2px solid var(--pri);outline-offset:2px}
.jbc .mic{width:24px;height:24px;border-radius:5px;display:block;flex:none}
.jbc .vd,.jbc .sgh{display:flex;flex-wrap:wrap;align-items:center;gap:0 5px;min-width:0;font-size:11.5px;line-height:20px;color:var(--sub)}
.jbc .vn{font-weight:700;color:var(--ink);white-space:nowrap;word-break:keep-all}.jbc .vz{white-space:nowrap;word-break:keep-all}.jbc .vi{font-size:11px;flex:none;margin-right:-2px}
.jbc .pl.fr{height:20px;font-size:11px;padding:0 7px;background:#dff3ee;color:#0b655a}
.jbc .bl{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border-radius:8px;border:1px solid var(--line);background:var(--card);color:#b4aecb;cursor:pointer;flex:none}
.jbc .bl.on{background:var(--time);border-color:var(--time);color:#fff}.jbc .bl.pz{background:var(--timeb);border-color:#f2bcd0;color:var(--time)}.jbc .bl.sm{width:24px;height:24px}
.jbc .pl.tt,.jbc .pl.time{background:var(--timeb);color:var(--time)}.jbc .pl.time.open{background:var(--time);color:#fff}.jbc .pl.ta,.jbc .pl.ok{background:#e3f6ec;color:#127a4f}
.jbc .pl.pri{background:var(--ac2);color:var(--pri)}.jbc .pl.gray{background:var(--soft);color:var(--sub)}.jbc .pl.dark{background:#2a2346;color:#fff}
/* 길안내 */
.jbc .rh{display:flex;align-items:center;gap:6px;white-space:nowrap}.jbc .rh h3{margin:0;font-size:15px;line-height:22px}.jbc .rh .sp{flex:1}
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
.jbc .oc .on{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;line-height:20px;border-radius:50%;background:var(--time);color:#fff;font-size:10.5px;font-weight:800;padding-top:1px;box-sizing:border-box}
.jbc .oc.f .on{background:var(--ok)}.jbc .oc b{color:var(--time);font-size:12px;font-variant-numeric:tabular-nums}.jbc .oc.f b{color:var(--ok)}.jbc .oc .oz{overflow:hidden;text-overflow:ellipsis}
.jbc .jmz-l .pin,.jbc .jmz-l .ae,.jbc .jmz-l .aen{scale:calc(1/var(--z))}.jbc .jmz-l .aen{transform-origin:50% -11px}.jbc .jmz-l .aen.up{transform-origin:50% 29px}
.jbc .mimg{position:absolute;max-width:none;height:auto;display:block;pointer-events:none}
.jbc .rmap svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.jbc .pin{position:absolute;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;width:22px;height:21.5px;line-height:22px;padding:.5px 0 0;border-radius:50%;background:#2a2346;color:#fff;font:inherit;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 6px #0006;z-index:2;cursor:pointer;box-sizing:content-box}
.jbc .pin.t{background:var(--time)}
.jbc .pin.hl{width:30px;height:29.5px;line-height:30px;font-size:13px;background:var(--pri);box-shadow:0 0 0 6px #6d4fe055,0 0 0 12px #6d4fe022,0 3px 8px #0006;z-index:3}
.jbc .rfoot{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}.jbc .rfoot .cp{flex:1}
@media(max-width:1260px){.jbc .sum{flex-wrap:wrap;gap:12px 18px}.jbc .sum .sp{display:none}}
@media(max-width:1080px){.jbc .jobs{grid-template-columns:repeat(4,minmax(0,1fr))}.jbc .lgd{display:none}
 .jbc .mini{display:grid;grid-template-columns:repeat(20,minmax(0,1fr));gap:2px;margin-bottom:10px}.jbc .mini i{height:8px;border-radius:3px;background:linear-gradient(var(--ok),var(--ok)) no-repeat left/calc(var(--v)*1%) 100% var(--trk)}.jbc .mini i.on{outline:2px solid var(--pri);outline-offset:1px}
 .jbc .scr{overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:2px 16px}.jbc .scr::-webkit-scrollbar{display:none}.jbc .scin{position:relative;width:1080px}.jbc .sum::before{display:none}}
@media(max-width:560px){.jbc .jobs{gap:3px;padding:4px}.jbc .jb{flex-direction:column;gap:3px;padding:7px 2px 6px}.jbc .jb .tx{align-items:center}.jbc .jn{font-size:12.5px;line-height:18px}.jbc .ct{font-size:10.5px;line-height:14px}
 .jbc .lvc{padding:12px 12px 0}.jbc .lvh{gap:8px}.jbc .scr{margin:0 -12px;padding:2px 12px}
 .jbc .sum{margin:10px -12px 0;padding:12px 14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 12px;align-items:start}.jbc .sum .vl{display:none}.jbc .ptt{grid-column:1/-1;flex-direction:row;align-items:baseline;gap:8px}.jbc .sum .k.w{grid-column:1/-1}.jbc .sum .pb{max-width:120px;margin:3px 0 0}.jbc .sum .tgl{grid-column:1/-1;padding-top:10px;border-top:1px dashed var(--line)}
 .jbc .fseg{width:100%}.jbc .fs{flex:1}.jbc .qbox{max-width:none;flex:1 1 100%}}
@media(max-width:520px){.jbc .rw{grid-template-columns:24px 30px minmax(0,1fr);gap:4px 8px;padding:7px 10px}.jbc .lvw{grid-column:3;grid-row:2}.jbc .lv{min-width:0;text-align:left}.jbc .rw .igs{display:none}.jbc .rw .ck{grid-row:1/3}.jbc .rw .ic{grid-row:1/3}.jbc .rw .nm{grid-column:3;grid-row:1}}
/* ── 보기 3개 (레시피 · 재료 고르기 · 제작 나무) ── */
.jbc .topx{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 20px;flex-wrap:wrap;margin:26px 0 18px;scroll-margin-top:62px}
.jbc .ttl{margin:0;font:700 28px/38px "Gowun Batang",serif;letter-spacing:-.02em;white-space:nowrap}
.jbc .vseg{position:relative;display:inline-flex;gap:2px;padding:3px;background:var(--trk);border-radius:12px}.jbc .vseg>.sld{border-radius:9px;background:var(--card);box-shadow:0 1px 3px #221d3d1f}
.jbc .vs{all:unset;box-sizing:border-box;position:relative;z-index:2;display:inline-flex;align-items:center;justify-content:center;height:34px;line-height:34px;padding:0 16px;border-radius:9px;font-size:13.5px;font-weight:700;color:var(--sub);white-space:nowrap;word-break:keep-all;cursor:pointer;transition:color .2s}.jbc .vs.on{color:var(--ink)}
.jbc .vs:focus-visible,.jbc .ce:focus-visible,.jbc .plan:focus-visible,.jbc .ul:focus-visible,.jbc .xp:focus-visible,.jbc .grab:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jbc .two{display:grid;grid-template-columns:minmax(0,1fr) 376px;gap:26px;align-items:start}.jbc.shs .two{display:block}
.jbc .two .fl{margin-top:0}.jbc:not(.shs) .two .ls{grid-template-columns:1fr 1fr;gap:8px}.jbc .ls .em{grid-column:1/-1}
/* 한꺼번에 정하기 */
.jbc .plans{position:relative;display:grid;grid-template-columns:repeat(5,1fr);margin:0 0 24px;border-top:2px solid var(--ink);border-bottom:1px solid var(--line)}.jbc .plans[hidden],.jbc .tbl[hidden]{display:none}
.jbc .plans>.sld{background:none;z-index:3}.jbc .plans>.sld::before{content:'';position:absolute;left:0;right:0;top:-2px;height:4px;background:var(--pri);border-radius:0 0 4px 4px}
.jbc .plan{position:relative;box-sizing:border-box;padding:14px 16px 15px;border-left:1px solid var(--line);cursor:pointer;transition:background .25s;min-width:0}.jbc .plan:first-of-type{border-left:0}.jbc .plan.on{background:var(--card)}@media(hover:hover){.jbc .plan:not(.on):hover{background:var(--soft)}}
.jbc .pn{display:flex;align-items:center;gap:6px;height:26px;font-size:14px;font-weight:700;white-space:nowrap;word-break:keep-all}.jbc .pv{display:flex;align-items:baseline;gap:10px;margin-top:3px;white-space:nowrap}.jbc .pv b{font-size:21px;line-height:30px;font-weight:750;letter-spacing:-.02em}.jbc .pv>span{color:var(--sub);font-size:13px}
.jbc .bar{display:flex;gap:2px;height:5px;margin-top:9px}.jbc .bar i{border-radius:3px;transition:flex-grow .45s cubic-bezier(.22,.8,.26,1);min-width:0;flex-basis:0}.jbc .bar .g{background:#45a97b}.jbc .bar .s{background:#dba53b}.jbc .bar .m{background:#5b93d8}.jbc .bar .c{background:#a08bea}
.jbc .stepn{display:inline-flex;align-items:center;height:26px;border:1px solid var(--acl);border-radius:8px;background:var(--card);overflow:hidden}.jbc .stepn input{all:unset;box-sizing:border-box;width:42px;height:24px;line-height:24px;text-align:center;font-weight:700;font-size:14px;color:var(--ink)}.jbc .stepn input:focus-visible{box-shadow:inset 0 0 0 2px var(--pri);border-radius:4px}.jbc .stepn button{all:unset;width:24px;height:24px;line-height:24px;text-align:center;color:var(--pri);font-weight:700;cursor:pointer}.jbc .stepn button:focus-visible{box-shadow:inset 0 0 0 2px var(--pri)}
/* 비교표 */
.jbc .tbl{background:var(--card);border-radius:16px;box-shadow:0 1px 2px #221d3d0d,0 8px 28px #221d3d0d;padding:0 16px 16px;min-width:0}
.jbc{--nm:252px}.jbc.shs:not(.mb){--nm:266px}.jbc .thd,.jbc .rm{display:grid;grid-template-columns:var(--nm) minmax(0,1fr);align-items:center}
.jbc .thd{position:sticky;top:52px;background:var(--card);z-index:5;border-bottom:1.5px solid var(--ink);padding-top:4px}.jbc .thd.stk::before{content:'';position:absolute;left:-16px;right:-16px;bottom:100%;height:60px;background:var(--card)}.jbc.mb .thd.stk::before{left:-8px;right:-8px}.jbc .hc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
.jbc .h0 b{display:block;font-size:14px;line-height:22px}.jbc .h0 span{font-size:12px;line-height:18px;color:var(--sub);white-space:nowrap}.jbc .hb{padding:10px 10px 9px;min-width:0}.jbc .hb b{display:block;font-size:14px;line-height:22px;font-weight:750;white-space:nowrap}.jbc .hb span{display:block;font-size:12px;line-height:18px;color:var(--sub);white-space:nowrap}
.jbc .hb.g b,.jbc .dh.g{color:var(--wg)}.jbc .hb.s b,.jbc .dh.s{color:var(--ws)}.jbc .hb.m b,.jbc .dh.m{color:var(--wm)}.jbc .hb.c b,.jbc .dh.c{color:var(--wc)}
.jbc .pf:not(:empty){display:flex;align-items:center;gap:10px;padding:10px 0 0;font-size:13px;color:var(--time);font-weight:600}.jbc .rows{position:relative}
.jbc .grp{padding:18px 0 6px;font-size:13px;line-height:20px;font-weight:700;color:var(--sub)}
.jbc .row{border-bottom:1px solid var(--rl);background:var(--card);transition:background .25s}
.jbc .nmx{display:flex;align-items:center;gap:8px;min-width:0;padding-right:6px;cursor:pointer}.jbc .nic{width:34px;height:34px;border-radius:7px;display:block;flex:none;background:var(--soft)}
.jbc .ntx{flex:1;min-width:0}.jbc .n1{display:flex;align-items:baseline;gap:5px;min-width:0}.jbc .n1 b{font-size:14px;line-height:21px;font-weight:700;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(currentColor,currentColor) no-repeat left 0 top 54%/0% 1.5px;transition:background-size .35s ease,color .35s ease}.jbc .row .q{color:var(--sub);font-weight:700;font-size:13.5px;white-space:nowrap;flex:none;display:inline-block;font-variant-numeric:tabular-nums}
.jbc .n2{display:flex;align-items:center;gap:6px;min-width:0;height:18px}.jbc .n2 .q{font-size:12.5px;line-height:18px}
.jbc .ul{all:unset;display:flex;align-items:center;gap:4px;min-width:0;font-size:11.5px;line-height:18px;color:var(--sub);cursor:pointer;white-space:nowrap}.jbc .ul span{overflow:hidden;text-overflow:ellipsis;min-width:0}.jbc .ul em{font-style:normal;flex:none}.jbc .ul i{width:9px;height:7px;flex:none;border:solid currentColor;border-width:0 0 1.5px 1.5px;border-radius:0 0 0 3px;margin:-5px 0 0 1px;opacity:.6}@media(hover:hover){.jbc .ul:hover{color:var(--pri)}.jbc .ul:hover span{text-decoration:underline;text-underline-offset:2px}}
.jbc .xp{all:unset;box-sizing:border-box;width:22px;height:28px;display:grid;place-items:center;cursor:pointer;color:var(--mute);flex:none;border-radius:7px}.jbc .xp i{width:7px;height:7px;border:solid currentColor;border-width:0 1.8px 1.8px 0;transform:rotate(45deg) translate(-1px,-1px);transition:transform .25s}.jbc .xp[aria-expanded=true] i{transform:rotate(225deg) translate(-2px,-2px)}@media(hover:hover){.jbc .xp:hover{background:var(--soft);color:var(--ink)}}
.jbc .row.dn .n1 b{color:var(--mute);background-size:100% 1.5px}.jbc .row.dn .nic,.jbc .row.dn .cells{opacity:.45}.jbc .row.dn .q{color:var(--mute)}.jbc .row.hl{background:linear-gradient(90deg,var(--ac2),var(--card) 60%)}.jbc .row.hl .n1 b{color:var(--pri2)}
.jbc .cells{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));transition:opacity .3s}
.jbc .slab{position:absolute;top:4px;bottom:4px;left:0;width:25%;padding:0 3px;transform:translateX(calc(var(--x)*100%));transition:transform .38s cubic-bezier(.22,.8,.26,1);pointer-events:none}.jbc .slab::before{content:"";display:block;height:100%;border-radius:10px;transition:background .3s,box-shadow .3s}
.jbc .slab.w-g::before{background:var(--wgb);box-shadow:inset 0 0 0 1.5px var(--wgl)}.jbc .slab.w-s::before{background:var(--wsb);box-shadow:inset 0 0 0 1.5px var(--wsl)}.jbc .slab.w-m::before{background:var(--wmb);box-shadow:inset 0 0 0 1.5px var(--wml)}.jbc .slab.w-c::before{background:var(--wcb);box-shadow:inset 0 0 0 1.5px var(--wcl)}.jbc .slab.w-x{opacity:0}
.jbc .ce{all:unset;box-sizing:border-box;position:relative;padding:10px 10px 9px;min-width:0;border-radius:10px;min-height:60px;color:var(--sub);cursor:pointer}@media(hover:hover){.jbc .ce:not([disabled]):not([aria-pressed=true]):hover{background:#7a72a014}}
.jbc .ce b{display:flex;align-items:baseline;gap:5px;font-size:14px;line-height:22px;font-weight:650;color:var(--ink);opacity:.92;white-space:nowrap;font-variant-numeric:tabular-nums}.jbc .ce b small{font-size:12px;font-weight:550;color:var(--fa)}.jbc .c2{display:flex;align-items:center;gap:5px;min-width:0;font-size:12px;line-height:18px;white-space:nowrap}.jbc .bt1{overflow:hidden;text-overflow:ellipsis;min-width:0}
.jbc .ce[aria-pressed=true] b{font-weight:750;opacity:1}.jbc .ce[data-w=g][aria-pressed=true] b{color:var(--wgt)}.jbc .ce[data-w=s][aria-pressed=true] b{color:var(--wst)}.jbc .ce[data-w=m][aria-pressed=true] b{color:var(--wmt)}.jbc .ce[data-w=c][aria-pressed=true] b{color:var(--wct)}
.jbc .ce[disabled]{cursor:default;color:var(--mute);opacity:.7;display:flex;align-items:center}.jbc .lo{font-size:12px;color:var(--ok2);font-weight:700;flex:none}.jbc .gw{font-size:11.5px;color:var(--pri2);font-weight:700;flex:none}.jbc .t1{font-size:12px;color:var(--time);font-weight:700}.jbc .c2.wn .bt1{color:var(--bad)}
.jbc .dt:empty{display:none}.jbc .dt{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:2px 0 10px var(--nm);font-size:12px;line-height:18px;color:var(--sub)}.jbc .dc{padding:4px 10px;min-width:0}.jbc .dh{display:block;font-size:12.5px;line-height:20px;white-space:nowrap}.jbc .dt p{margin:0 0 5px;display:flex;flex-wrap:wrap;gap:0 5px}.jbc .dt .vn{font-weight:650}.jbc .tmx{color:var(--time);font-weight:650}.jbc .dig{gap:3px 8px!important}.jbc .dig .ii{font-size:12px}.jbc .dt .pl.fr{height:20px;margin-top:1px}
.jbc .gone{margin-top:14px;font-size:13px;color:var(--sub);display:grid;gap:8px}.jbc .gone:empty{display:none}.jbc .gone>div{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}.jbc .gone b{white-space:nowrap}.jbc .gone span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.jbc .gic{width:20px;height:20px;border-radius:5px;opacity:.6;filter:grayscale(.6)}
.jbc .foot{margin:16px 0 0;font-size:12px;line-height:18px;color:var(--fa)}
.jbc .fls{animation:jbcFl 1.2s ease 2}@keyframes jbcFl{0%,100%{box-shadow:0 0 0 0 #6d4fe000}35%{box-shadow:0 0 0 3px var(--pri),0 8px 26px #6d4fe044;border-radius:12px}}
/* 길안내 */
.jbc .side{position:sticky;top:12px;max-height:calc(100vh - 24px);overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;min-width:0;padding:0 2px 8px}.jbc .rh h3{font:700 21px/30px "Gowun Batang",serif;letter-spacing:-.02em}
.jbc .sum2{display:flex;gap:18px;color:var(--sub);margin:2px 0 12px;white-space:nowrap}.jbc .sum2 b,.jbc .grab b{color:var(--ink);font-size:19px;line-height:28px;font-weight:750}
.jbc .stops{position:relative;display:grid;gap:12px}.jbc .stp{background:var(--card);border-radius:14px;overflow:hidden;box-shadow:0 1px 2px #221d3d0f,0 4px 16px #221d3d0d;padding-bottom:8px;min-width:0}.jbc .stp.cur{box-shadow:0 0 0 1.5px var(--time),0 4px 16px #221d3d0d}
.jbc .stp header{display:flex;align-items:center;gap:8px;padding:12px 14px 0;min-width:0}.jbc .stp header b{font-size:15px;line-height:22px;font-weight:750;white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}.jbc .stp header em{margin-left:auto;font-style:normal;font-weight:700;color:var(--ws);white-space:nowrap;font-variant-numeric:tabular-nums}.jbc .stp header .time{margin-left:auto}
.jbc .ps{margin:2px 0 0;padding:0 14px;font-size:12.5px;line-height:20px;color:var(--sub);display:flex;flex-wrap:wrap;gap:0 6px;word-break:keep-all}.jbc .ps .tn{white-space:nowrap}.jbc .ps .pl.fr{margin:1px 0}.jbc .ti{color:var(--time);font-weight:650;white-space:nowrap}
.jbc .stp ul{list-style:none;margin:0;padding:6px 8px 0}.jbc .stp li{display:flex;align-items:center;gap:8px;min-height:30px;padding:1px 6px 0;border-radius:8px;font-size:13.5px;line-height:20px;cursor:pointer;min-width:0}.jbc .stp li.hl{background:var(--ac2)}.jbc .stp .mic{width:22px;height:22px}.jbc .stp .n{white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;font-weight:650;min-width:0}.jbc .stp .q{color:var(--sub);white-space:nowrap;flex:none}.jbc .stp .g{margin-left:auto;color:var(--sub);font-size:12.5px;white-space:nowrap;flex:none;font-variant-numeric:tabular-nums}
.jbc .stp .gl{flex-wrap:wrap;gap:0 8px;padding:4px 6px}.jbc .stp .gl .n{flex:0 1 auto;max-width:150px}.jbc .stp .l2{flex-basis:100%;padding-left:58px;font-size:11.5px;line-height:16px;color:var(--fa);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jbc .pn2{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;line-height:20px;border-radius:50%;background:#2a2346;color:#fff;font-size:10.5px;font-weight:800;padding-top:1px;box-sizing:border-box}.jbc .pn2.t{background:var(--time)}.jbc .stp li.hl .pn2{background:var(--pri)}
.jbc .rmap{position:relative;width:100%;overflow:hidden;background:#d9d2c3}
.jbc .dot{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#e2483d;box-shadow:0 0 0 3px #fff,0 2px 6px #0006;scale:calc(1/var(--z,1))}
.jbc .rmap .ae{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;background:#4aa3e8;transform:rotate(45deg);border-radius:3px;box-shadow:0 0 0 2px #fff,0 1px 4px #0006;z-index:1}
.jbc .aen{position:absolute;margin-top:11px;transform:translate(-50%,0);display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;font-size:10.5px;font-weight:700;color:#fff;background:#1d5fa8;border-radius:6px;padding:0 6px;height:18px;line-height:18px;z-index:1;white-space:nowrap}.jbc .aen.up{margin-top:-29px}
.jbc .pl.w-g{background:var(--wgb);color:var(--wg)}.jbc .pl.w-s{background:var(--wsb);color:var(--ws)}.jbc .pl.w-m{background:var(--wmb);color:var(--wm)}.jbc .pl.w-c{background:var(--wcb);color:var(--wc)}
.jbc .cry{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:12.5px;color:var(--sub);margin:14px 2px 4px}.jbc .cl{display:flex;flex-wrap:wrap;gap:4px 10px}.jbc .cl span{display:flex;align-items:center;gap:4px;font-weight:600;white-space:nowrap}.jbc .cic{width:18px;height:18px;border-radius:4px;display:block}.jbc .cry .tgl{margin:0;color:var(--ink)}.jbc .cry .tgl em{font-style:normal;color:var(--ws)}
.jbc .grab{display:none}
.jbc.shs{padding-bottom:84px}.jbc.shs .side{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:20;max-height:none;overflow:visible;background:var(--bgs);border-radius:18px 18px 0 0;box-shadow:0 -6px 30px #221d3d29;padding:0}
.jbc.shs .grab{all:unset;box-sizing:border-box;display:flex;width:100%;height:62px;align-items:center;gap:14px;padding:0 18px;font-size:14px;color:var(--sub);cursor:pointer;white-space:nowrap}.jbc.shs .grab b{font-size:18px}.jbc .grab .mg{margin-left:auto}.jbc .grab i{width:10px;height:10px;border:solid var(--sub);border-width:2px 0 0 2px;transform:rotate(45deg);margin:5px 2px 0 6px;transition:transform .3s}.jbc .side.op .grab i{transform:rotate(225deg);margin-top:-5px}
.jbc.shs .sb{height:0;visibility:hidden;overflow:auto;overscroll-behavior:contain;transition:height .4s cubic-bezier(.22,.8,.26,1),visibility 0s .4s;padding:0 16px}.jbc.shs .side.op .sb{height:66vh;visibility:visible;transition:height .4s cubic-bezier(.22,.8,.26,1)}.jbc.shs .sum2{display:none}.jbc.shs .stp{box-shadow:none;border:1px solid var(--line)}.jbc.shs .rh{padding-bottom:8px}.jbc.shs .stops{max-width:620px;margin:0 auto}
/* 폰: 재료 한 줄이 두 층 */
.jbc.mb .topx{margin:20px 0 14px}.jbc.mb .ttl{font-size:23px;line-height:32px}.jbc.mb .vseg{width:100%}.jbc.mb .vs{flex:1;padding:0 4px}
.jbc.mb .plans,.jbc.shs .plans{display:flex;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none}.jbc.mb .plans::-webkit-scrollbar,.jbc.shs .plans::-webkit-scrollbar{display:none}.jbc.shs .plan{flex:1 0 auto;scroll-snap-align:start;min-width:172px}.jbc.shs .plans>.sld::before{top:0}.jbc.mb .plan{padding:12px 14px}.jbc.mb .pv b{font-size:18px}
.jbc.mb .tbl{padding:0 8px 14px}.jbc.mb .thd,.jbc.mb .rm{display:block}.jbc.mb .thd .h0{display:none}.jbc.mb .hb{padding:9px 6px}.jbc.mb .hb b{font-size:12.5px;letter-spacing:-.02em}.jbc.mb .hb span{font-size:11px;letter-spacing:-.03em;overflow:hidden;text-overflow:ellipsis}
.jbc.mb .row{padding:12px 0 8px}.jbc.mb .nmx{padding:0 4px 6px}.jbc.mb .nic{width:30px;height:30px}.jbc.mb .ce{padding:8px 6px 7px;min-height:54px}.jbc.mb .ce b{font-size:12.5px;letter-spacing:-.03em;gap:3px;overflow:hidden}.jbc.mb .ce b small{display:none}.jbc.mb .ce .c2,.jbc.mb .lo,.jbc.mb .gw{font-size:11px;letter-spacing:-.03em}.jbc.mb .t1{font-size:10.5px}.jbc.mb .slab{padding:0 1px}
.jbc.mb .dt{display:block;margin:4px 0 4px}.jbc.mb .dc.no{display:none}
@media(prefers-color-scheme:dark){${dark(':root:not([data-theme=light])')}}
${dark(':root[data-theme=dark]')}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 (공통 규칙이 덮지 않게 선택자를 세게)
   위 여백은 Pretendard 로 80·90·100·125% 에서 잉크를 재서 맞춤: 글자 알약 0 · 숫자 알약 1px · 칩 1px (위아래 차이 1.2px 안) */
.jbc .pl.pl{line-height:22px}.jbc .pl.cnt.cnt,.jbc .pl.vm.vm,.jbc .pl.fr.fr{line-height:20px}.jbc .pl.fr.fr{padding-top:1.5px}.jbc .pl.vm.vm{padding-top:1.5px} /* 「외 n곳」(11px · 높이 20px): 0 이면 글자가 1px 위(위 4 · 아래 6) → 1.5px 로 반만 내림 (100% 위 5 · 아래 5) */.jbc .cp.cp{line-height:30px}.jbc .cp.sm.sm{line-height:28px}.jbc .cp .cn.cn{line-height:18px}.jbc .loc.loc,.jbc .mz.mz{line-height:22px}.jbc .aen.aen{line-height:18px;padding-top:1px}.jbc .smk.w{padding-top:1px;height:19px} /* 지도 위 에테라이트 이름 · 「지금」 알약: 잰 결과 위 1px */.jbc .pl.bt.bt{line-height:20px;padding-top:1px}
@media(prefers-reduced-motion:reduce){.jbc .slab,.jbc .bar i,.jbc .n1 b,.jbc.shs .sb,.jbc .xp i,.jbc .grab i{transition:none!important}.jbc .fls{animation:none!important;box-shadow:0 0 0 3px var(--pri)}.jbc .rf,.jbc .bb::before,.jbc .ob::before,.jbc .pb::before,.jbc .cp::before,.jbc .tgl .sw,.jbc .tgl .sw::after,.jbc .nm b,.jbc .sld,.jbc .sum::before{transition:none}.jbc .sgo,.jbc .sgo *{animation:none!important}}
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
    root.addEventListener('click', onClick); root.addEventListener('keydown', onKey); root.addEventListener('input', onInput); root.addEventListener('change', onInput); root.addEventListener('error', onImgErr, true);
    if (window.JamMapZoom) window.JamMapZoom.on(root);
    addEventListener('jam:gath-alarm', onAlarm); addEventListener('jam:mkt-settings', onMkt); addEventListener('jam:openat', openAt); document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    SG.concat('x').forEach(k => { delete SP[k]; }); slB = null;
    slRO = 'ResizeObserver' in window ? new ResizeObserver(() => { if (slRO && slRO.cb) slRO.cb(); }) : null;
    draw();
    SY = window.JamBookSync ? window.JamBookSync('craft', ['cr', 'cs', 'cb'], () => ({ cr: Object.keys(S.done), cs: Object.keys(S.skip), cb: encB() }), o => { const f = (l, was) => Object.fromEntries((l || []).map(i => [i, was[i] == null ? 1 : was[i]])); S.done = f(o.cr, S.done); S.skip = f(o.cs, S.skip); decB(o.cb); putS(); if (body && IDX && IT && RJ[S.j]) refresh(); }, syNote) : null; syNote();
    const me = body; loadTrd().then(() => { if (body === me && MD) { PV++; upd(); } });
    need(S.j).then(() => { if (body !== me) return; draw(); openAt(); needWhere().then(() => { CD = new Map(); if (body === me) upd(); }, () => { if (body === me) upd(); }); });
  }
  function unmount() {
    if (SY) SY.stop(); SY = null; treeOff();
    if (slRO) { slRO.disconnect(); slRO = null; }
    clearTimeout(ckT); clearTimeout(tickT); clearTimeout(prT); clearTimeout(nT); if (io) { io.disconnect(); io = null; }
    removeEventListener('jam:gath-alarm', onAlarm); removeEventListener('jam:mkt-settings', onMkt); removeEventListener('jam:openat', openAt); document.removeEventListener('scroll', onScroll, { capture: true });
    if (root) { root.removeEventListener('click', onClick); root.removeEventListener('keydown', onKey); root.removeEventListener('input', onInput); root.removeEventListener('change', onInput); root.removeEventListener('error', onImgErr, true); }
    root = body = null;
  }
  window.JamBookCraft = { mount, unmount, _calc: (list, way) => calc(list, way), _state: () => S, _data: () => ({ IDX, IT, RJ, WH }), _route: () => route(Date.now()), _model: () => MD, _t: { stopsOf, planWay, wayOf, encB, decB, need, PC, universe } };
})();
