/* 📜 퀘스트 — 입구 「퀘스트」 아이콘 페이지 (S1)
 *   window.JamQuest.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름
 *   탭: ⚔️ 고대무기 (지금) · 🗡️ 절 무기 · 🤝 우호부족 · 🔓 콘텐츠 해금 · 🛠️ 채집·제작 퀘스트 = quest-dol.js
 *   채집 제작 전설도구 = 고대무기와 같은 틀 · 자료만 data/quest/tool.json (tools/doltool-build.py · 착용 모습 tools/doltool-photos.py → assets/tool) · 탭을 처음 열 때만 받음
 *     직업마다 다른 칸: jm = 직업별 재료 [번호, 개수] (이름 · 얻는 곳은 맨 위 M 에 한 번만) · qj = 직업별 퀘스트 · hj = 직업별 순서 · how/tips/nm 의 c·g·f = 제작 · 채집 · 낚시
 *     우주 도구: 재료 대신 rs = 단계까지 쌓아야 하는 연구 점수(1~7번 데이터) · rt = 직업별 데이터 이름 · 아이콘
 *     저장은 고대무기와 같은 칸 r · 서버 모양에서는 시리즈 순번에 100 을 더함 · 고른 직업 · 보기는 tjob · tview (고대무기와 따로) · 권한 quest.tool
 *   절 무기 화면 = 절 고르기 알약(나온 순서) → 소개(확장팩 · 패치 · 동기화 레벨 · 얻는 방법 · 교환 NPC) → 직업 아이콘 줄 → 직업마다 무기 카드(착용 모습)
 *     데이터: data/quest/ult.json (tools/ult-build.js — 한섭 게임 데이터 번호로 이름 맞춤) · 사진 assets/ult/<번호>.webp · 탭을 처음 열 때만 받음
 *     권한: quest.ult (보기 전용 · 저장 없음)
 *   👕 잡룩 = quest-jobgear.js (직업 전용 방어구 · 확장팩별) · 권한 quest.jobgear
 *   고대무기 화면 = 무기 카드(입구) → 보기 탭 3개 (미끄러지는 알약)
 *     단계별   = 한 단계씩 큰 카드 · ‹ › / 단계 번호 / ←→ 키 / 휴대폰 밀기로 넘김 (지금 할 단계부터)
 *                재료(체크 = 다 모음) · 얻는 곳 · 교환처 + 좌표 있는 곳은 지도(가까운 에테라이트 → 점선 길)
 *                남은 재료 합계: 누르면 어디서 · 얼마에 바꾸는지 한 줄씩 · 장터에서 사고팔 수 있으면 「장터」 태그 (relic.json mb — tools/relic/market.py)
 *     표로 보기 = 직업 × 단계 표
 *     재료별   = 단계마다 그 단계 재료 × 아직 그 단계를 못 마친 직업 수 → 총 개수 · 얻는 곳 · 교환처(지도) · 재화 합계
 *   데이터: data/quest/relic.json (tools/relic-build.js — 한섭 게임 데이터 번호로 이름 맞춤)
 *           data/quest/places.json (tools/relic/places.py — 지역 → 지도 번호 · 크기 비율 · 에테라이트, 저장소 지도 자료에서)
 *   지도: 틀 data-pz + 판 data-pz-layer → mapzoom.js 가 확대 · 이동 (열쇠가 같으면 다시 그려도 확대 상태 그대로)
 *   저장: 로그인 + quest.sync 면 계정(/api/quest · 본인 것만), 아니면 이 브라우저(localStorage)
 *     재료 체크: m[재료 번호] = 모은 개수 (체크 = 그 단계 필요 개수 · 해제 = 0 → 예전 숫자 저장과 같은 모양)
 *     「✓ N단계 마쳤어요」를 누르면 그 단계 재료를 쓴 것으로 보고 모은 개수에서 뺌
 *   권한: quest(입구) · quest.relic(고대무기 탭) · quest.sync(계정 저장) — 새 저장 기능 없음 (보기 탭 · 지도는 고대무기 권한 안)
 */
(() => {
  'use strict';
  if (window.JamQuest) return;
  const SRC = (document.currentScript && document.currentScript.src) || '';
  const VER = (SRC.match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const BASE = SRC ? SRC.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './';
  const KEY = 'jamkeon.quest.v1';
  const ICO = n => { if (!n) return ''; const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('ko-KR');
  const f1 = v => (+v).toFixed(1);
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const can = k => !AU() || !window.JamAuth.ready || window.JamAuth.can(k) !== 'h';
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('quest.sync') === 'w' && window.JamAuth.questGet;
  const TABS = [['relic', '⚔️', '고대무기'], ['tool', '<img class="qbi" src="./assets/jobs/dol/8.webp" alt="" aria-hidden="true">', '채집 제작 전설도구'], ['ult', '🗡️', '절 무기'], ['jobgear', '👕', '잡룩'], ['bq', '<img class="qbi" src="./assets/icons/bq-quest.png" alt="" aria-hidden="true">', '중요 퀘스트'], ['unlock', '🔓', '콘텐츠 해금'], ['msq', '📖', '메인퀘스트'], ['tribe', '🤝', '우호부족'], ['dol', '🛠️', '채집·제작 퀘스트']];
  // 따로 만든 탭 (처음 누를 때만 받음): 키 → [파일, 전역 이름] · 권한은 quest.<키>
  const XM = { dol: ['quest-dol.js', 'JamQuestDol'], bq: ['bluequest.js', 'JamBlueQuest'], unlock: ['unlock.js', 'JamUnlock'], msq: ['msq.js', 'JamMsq'], tribe: ['tribe.js', 'JamTribe'], jobgear: ['quest-jobgear.js', 'JamJobGear'] };
  let xHost = null, xCur = '';
  const xLoad = {};
  function xUnmount() { if (!xCur) return; const M = window[XM[xCur][1]]; try { if (M && M.unmount) M.unmount(); } catch (e) {} xCur = ''; if (xHost) xHost.innerHTML = ''; }
  function xMount(k) {
    const ph = root && root.querySelector('.xph'); if (!ph) return;
    if (!xHost) { xHost = document.createElement('div'); xHost.className = 'xhost'; }
    ph.replaceWith(xHost); if (xCur === k) return;
    xUnmount(); xCur = k; xHost.innerHTML = '<div class="card"><div class="src none">불러오는 중…</div></div>';
    const f = XM[k][0];
    (xLoad[f] = xLoad[f] || new Promise((ok, no) => { if (window[XM[k][1]]) return ok(); const sc = document.createElement('script'); sc.src = BASE + f + '?v=' + VER; sc.onload = ok; sc.onerror = () => { delete xLoad[f]; no(new Error('파일을 못 받았어요')); }; document.head.appendChild(sc); }))
      .then(() => { if (xCur !== k) return; const M = window[XM[k][1]]; xHost.innerHTML = ''; if (M) M.mount(xHost, { toast: m => window.JamUI && window.JamUI.toast && window.JamUI.toast(m), ord: ROLE_ORD }); })
      .catch(e => { if (xCur === k) xHost.innerHTML = `<div class="card"><div class="src none">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
  }
  const VIEWS = [['step', '단계별'], ['grid', '표로 보기'], ['mat', '재료별'], ['look', '착용 모습']];
  const TYPE = { duty: '콘텐츠', fate: '돌발', dungeon: '던전', trial: '토벌전', raid: '레이드', shop: '교환', quest: '퀘스트', gather: '채집', craft: '제작', market: '거래소', drop: '획득', other: '기타' };
  const ROLE = { 나이트: 't', 전사: 't', 암흑기사: 't', 건브레이커: 't', 백마도사: 'h', 학자: 'h', 점성술사: 'h', 현자: 'h', 목수: 't', 대장장이: 't', 갑주제작사: 't', 보석공예가: 't', 가죽공예가: 't', 재봉사: 't', 연금술사: 't', 요리사: 't', 광부: 'h', 원예가: 'h', 어부: 'h' }; // 전설도구: 제작 파랑 · 채집 초록
  const CK = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path pathLength="1" d="M3.4 8.4l3 3 6.2-6.8" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let D = null, P = null, dP = null, host = null, root = null, S = null, saveT = 0, srvT = 0, ckT = 0;
  const MAPO = new Set(); // 지금 펼친 지도 (이번 방문 동안만)
  const LOADED = new Set(); // 한 번 받은 지도 그림 → 다시 그릴 때 깜빡이지 않게

  /* ---------- 저장 ---------- */
  // S = { v:1, tab, ser(시리즈 key), job, view:'step'|'grid'|'mat', r:{ 'ser|job': 마친 단계 수 }, m:{ 재료 번호: 모은 개수 } }
  function load() {
    let j = null; try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    const o = Object.assign({ v: 1, tab: 'relic', ser: '', job: '', view: 'step', tjob: '', tview: 'step', r: {}, m: {}, open: {} }, j && j.v === 1 ? j : {});
    if (!VIEWS.some(v => v[0] === o.view)) o.view = 'step';
    if (!VIEWS.some(v => v[0] === o.tview)) o.tview = 'step';
    return o;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!sync()) return;
    clearTimeout(saveT); saveT = setTimeout(push, 1200);
  }
  // 채집 제작 전설도구: 순서를 바꾸면 저장한 기록이 어긋나니 새 것은 뒤에만 붙임 (자료를 안 받은 때도 저장 모양을 알아야 해서 여기에 적음)
  const TKEY = ['lucis', 'skysteel', 'resplendent', 'splendorous', 'cosmic'], TOFF = 100;
  const TJOB = ['목수', '대장장이', '갑주제작사', '보석공예가', '가죽공예가', '재봉사', '연금술사', '요리사', '광부', '원예가', '어부'];
  // 서버 모양: r = '시리즈 순번.직업 순번.단계' (36진수, 쉼표) · m = '재료 번호:개수'
  function enc() {
    const r = [], m = [];
    for (const k in S.r) { const [sk, jb] = k.split('|'); const ti = TKEY.indexOf(sk); if (ti >= 0) { const ji = TJOB.indexOf(jb); if (ji >= 0 && S.r[k]) r.push((TOFF + ti).toString(36) + '.' + ji.toString(36) + '.' + S.r[k].toString(36)); continue; } const si = D.series.findIndex(x => x.key === sk); if (si < 0) continue; const ji = D.series[si].jobs.indexOf(jb); if (ji < 0 || !S.r[k]) continue; r.push(si.toString(36) + '.' + ji.toString(36) + '.' + Math.min(35 * 36, S.r[k]).toString(36)); }
    for (const id in S.m) { const n = S.m[id] | 0; if (n > 0 && +id > 0 && +id < 36 ** 5) m.push((+id).toString(36) + ':' + Math.min(36 ** 3 - 1, n).toString(36)); }
    return { r: r.join(','), m: m.join(',') };
  }
  // 화면에 보이는 직업 순서: 탱커 → 근딜 → 원딜 → 캐스터 → 힐러 (저장 번호는 데이터 순서 그대로)
  const ROLE_ORD = ['나이트', '전사', '암흑기사', '건브레이커', '몽크', '용기사', '닌자', '사무라이', '리퍼', '바이퍼', '음유시인', '기공사', '무도가', '흑마도사', '소환사', '적마도사', '픽토맨서', '백마도사', '학자', '점성술사', '현자'];
  const ordJ = a => a.slice().sort((x, y) => (ROLE_ORD.indexOf(x) + 99) % 99 - (ROLE_ORD.indexOf(y) + 99) % 99);
  function dec(o) {
    const r = {}, m = {};
    for (const t of String(o.r || '').split(',').filter(Boolean)) { const [a, b, c] = t.split('.').map(x => parseInt(x, 36)); if (a >= TOFF) { if (TKEY[a - TOFF] && TJOB[b]) r[TKEY[a - TOFF] + '|' + TJOB[b]] = c; continue; } const se = D.series[a]; if (se && se.jobs[b]) r[se.key + '|' + se.jobs[b]] = c; }
    for (const t of String(o.m || '').split(',').filter(Boolean)) { const [a, b] = t.split(':').map(x => parseInt(x, 36)); if (a) m[a] = b; }
    return { r, m };
  }
  function push() { if (!sync()) return; window.JamAuth.questSave(enc()).then(o => { srvT = (o && o.t) || Date.now(); badge(); }).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }
  function pull() {
    if (!sync()) { badge(); return; }
    window.JamAuth.questGet().then(o => {
      if (!o) return; const x = dec(o);
      // 합치기: 단계는 큰 쪽, 재료는 서버 값이 있으면 서버 값
      for (const k in x.r) S.r[k] = Math.max(S.r[k] || 0, x.r[k]);
      for (const k in x.m) S.m[k] = x.m[k];
      srvT = o.t || 0; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      draw(); badge();
      { const e = enc(), a = s => String(s || '').split(',').filter(Boolean).sort().join(); if (a(e.r) !== a(o.r) || a(e.m) !== a(o.m)) { clearTimeout(saveT); saveT = setTimeout(push, 600); } } // 이 브라우저에만 있던 것(가입 전에 체크한 것)을 계정에도
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jqs .sv'); if (!b) return;
    if (err) { b.className = 'sv bad'; b.textContent = err; return; }
    if (sync()) { b.className = 'sv on'; b.textContent = '☁️ 계정에 저장'; }
    else { b.className = 'sv'; b.textContent = AU() && window.JamAuth.user ? '💾 이 브라우저에만 저장 (권한 없음)' : '💾 이 브라우저에만 저장'; }
  }

  /* ---------- 데이터 ---------- */
  function data() {
    if (D) return Promise.resolve(D);
    // 지도 자료는 못 받아도 길잡이는 그대로 (지도만 빠짐)
    const pl = fetch(BASE + 'data/quest/places.json?v=' + VER).then(r => r.ok ? r.json() : null).catch(() => null);
    fetch(BASE + 'data/quest/relic-look.json?v=' + VER).then(r => r.ok ? r.json() : null).then(j => { if (j) { LK = j; if (S.view === 'look' && root) draw(); } }).catch(() => {});
    return dP || (dP = Promise.all([fetch(BASE + 'data/quest/relic.json?v=' + VER).then(r => { if (!r.ok) throw new Error('고대무기 자료를 못 받았어요'); return r.json(); }), pl])
      .then(([j, p]) => { P = p && p.Z ? p : null; MB = new Set(j.mb || []); return (D = j); }).catch(e => { dP = null; throw e; }));
  }
  // 확장팩 고르기: 처음 열면 언제나 신생(첫 시리즈) · 이번 방문 동안만 고른 것을 기억 (저장값 S.ser 는 안 읽음)
  let curSer = '';
  /* ---------- 채집 제작 전설도구 (고대무기 화면을 같이 씀 · 자료와 고른 것만 따로) ---------- */
  let TD = null, tP = null, curTool = '', matJob = ''; // matJob = 재료별에서 고른 직업 ('' = 모두)
  const tool = () => !!S && S.tab === 'tool', CD = () => tool() ? TD : D, JK = () => tool() ? 'tjob' : 'job', VK = () => tool() ? 'tview' : 'view';
  function toolData() {
    if (TD) return Promise.resolve(TD);
    return tP || (tP = fetch(BASE + 'data/quest/tool.json?v=' + VER).then(r => { if (!r.ok) throw new Error('전설도구 자료를 못 받았어요'); return r.json(); }).then(j => {
      for (const se of j.series) for (const st of se.stages) if (st.jm) for (const k in st.jm) st.jm[k] = st.jm[k].map(([id, n]) => Object.assign({}, j.M[id], { id, n }));
      j.MB = new Set(j.mb || []); return (TD = j);
    }).catch(e => { tP = null; throw e; }));
  }
  const TG = j => { const i = TJOB.indexOf(j); return i < 8 ? 'c' : i < 10 ? 'g' : 'f'; };
  const byJ = (v, j) => v && typeof v === 'object' && !Array.isArray(v) ? v[TG(j)] : v; // 글이 제작 · 채집 · 낚시로 나뉘어 있으면 그 직업 것
  const matsOf = (st, j) => st.jm ? st.jm[j] || [] : st.mats || [];
  const questOf = (st, j) => (st.qj ? st.qj[j] : st.quest) || {};
  const howOf = (st, j) => (st.hj && st.hj[j]) || byJ(st.how, j);
  const ZN = pl => { const Z = tool() ? TD && TD.Z : P && P.Z; return Z && Z[pl]; };
  const ser = () => tool() ? TD.series.find(x => x.key === curTool) || TD.series[0] : D.series.find(x => x.key === curSer) || D.series[0];
  const done = (se, jb) => S.r[se.key + '|' + jb] || 0;
  const role = j => ROLE[j] || 'd';
  const jl = j => j.slice(0, 1);
  function stageMats(se, upto, from, j) { // from..upto-1 단계 재료 합계 (번호별)
    const T = new Map();
    for (let i = from; i < upto; i++) for (const m of matsOf(se.stages[i], j)) { const o = T.get(m.id) || { m, n: 0 }; o.n += m.n || 0; T.set(m.id, o); }
    return [...T.values()];
  }
  const shopsOf = m => (m.src || []).filter(s => s.shop);
  const costTxt = sh => (sh.cost || []).map(c => `${c.ko} ${fmt(c.n)}`).join(' + ');
  // 교환 값: 첫 교환처와 개수가 같은 곳은 한 묶음 (예: 총사령부 세 곳 → 군표 이름만 다름) · 나머지는 「다른 교환처」
  function costOf(m) {
    const sh = shopsOf(m).filter(s => s.shop.cost && s.shop.cost.length); if (!sh.length) return null;
    const ns = x => x.shop.cost.map(c => c.n).join(',');
    const k0 = ns(sh[0]), main = sh.filter(s => ns(s) === k0), other = sh.filter(s => ns(s) !== k0);
    const parts = sh[0].shop.cost.map((c, i) => ({ n: c.n, names: [...new Set(main.map(s => s.shop.cost[i] && s.shop.cost[i].ko).filter(Boolean))] }));
    return { parts, main, other };
  }
  const curName = p => p.names.join(' / ');
  // 재화 이름 (여럿이면 이름 사이에서만 줄바꿈)
  const curHtml = k => `<b class="cn">${k.split(' / ').map(x => `<span class="nm">${esc(x)}</span>`).join(' / ')}</b>`;

  /* ---------- 지도 ---------- */
  const pct = (v, z) => (v - 1) * z.sf / 100 / 41 * 100;
  const COL = { q: ['#6d4fe0', 'rgba(109,79,224,.3)', '#4a34b0'], s: ['#d9822b', 'rgba(217,130,43,.3)', '#8a4a0c'] };
  const near = (z, p) => (z.ae || []).reduce((a, e) => { const d = Math.hypot(e[1] - p.x, e[2] - p.y); return !a || d < a[1] ? [e, d] : a; }, null);
  // place 지역 지도 한 장 + 표시 여러 개 · pins = [{ x, y, label, k:'q'(퀘스트) | 's'(교환) }] · 지도 자료 없는 곳이면 ''
  function mapFig(place, pins, key) {
    const z = ZN(place); if (!z || !pins.length) return '';
    const K = (x, y, s) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><g class="pzk">${s}</g></g>`;
    // 에테라이트와 표시가 가까우면 이름표를 서로 반대쪽(위 · 아래)으로
    const aes = new Map(), aeDn = new Set(); pins.forEach(p => { const a = near(z, p); if (a) { p.ae = a[0]; aes.set(a[0][0], a[0]); if (Math.hypot(pct(a[0][1], z) - pct(p.x, z), pct(a[0][2], z) - pct(p.y, z)) < 9) { if (p.y < a[0][2]) { p.up = 1; aeDn.add(a[0][0]); } else p.dn = 1; } } });
    const routes = pins.filter(p => p.ae).map(p => { const ax = pct(p.ae[1], z), ay = pct(p.ae[2], z), nx = pct(p.x, z), ny = pct(p.y, z);
      return `<path d="M${ax.toFixed(2)} ${ay.toFixed(2)} L${nx.toFixed(2)} ${ny.toFixed(2)}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M${ax.toFixed(2)} ${ay.toFixed(2)} L${nx.toFixed(2)} ${ny.toFixed(2)}" stroke="#221d3d" stroke-width="1.6" fill="none" stroke-dasharray="1 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`; }).join('');
    const aeG = [...aes.values()].map(a => K(pct(a[1], z), pct(a[2], z), `<circle r="1.7" fill="#2f7fe4" stroke="#fff" stroke-width="1.6" vector-effect="non-scaling-stroke"/><text class="ae" y="${aeDn.has(a[0]) ? 5.6 : -3.2}" text-anchor="middle" fill="#1c4f9c">${esc(a[0])}</text>`)).join('');
    const pinG = pins.map((p, i) => { const c = COL[p.k] || COL.s, nx = pct(p.x, z), ny = pct(p.y, z);
      // 가까운 표시끼리는 이름표를 위 · 아래로 나눔
      const close = pins.slice(0, i).some(o => Math.hypot(pct(o.x, z) - nx, pct(o.y, z) - ny) < 9);
      const anc = nx > 68 ? 'end' : nx < 32 ? 'start' : 'middle', up = !p.dn && (p.up || close || ny > 88);
      return K(nx, ny, `<circle class="pu" r="2.6" fill="none" stroke="${c[0]}" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r="2.6" fill="${c[1]}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/><circle r=".9" fill="${c[0]}" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke"/><text y="${up ? -4.4 : 7.6}" text-anchor="${anc}" fill="${c[2]}">${esc(p.label || '')}</text>`); }).join('');
    const src = MAPURL(z.map), ok = LOADED.has(src);
    return `<figure class="qm"><div class="qmap${ok ? '' : ' ld'}" data-pz="quest:${esc(key)}"><div class="qml" data-pz-layer><img alt="${esc(place)} 지도" src="${src}" draggable="false" loading="lazy"${ok ? ' class="ok"' : ''}><svg viewBox="0 0 100 100" aria-hidden="true">${routes}${aeG}${pinG}</svg></div>${ok ? '' : '<span class="mmsg">지도 불러오는 중…</span>'}</div>
      <figcaption><b class="nm">${esc(place)}</b>${aes.size ? `<span class="nm">🔷 에테라이트</span>${[...aes.values()].map(a => `<span class="nm">${esc(a[0])}</span>`).join('')}` : ''}</figcaption></figure>`;
  }
  // 같은 지역끼리 한 장으로
  function mapsFor(pins, key) {
    const G = new Map(), seen = new Set();
    for (const p of pins) { if (!p.place || !p.x) continue; const id = p.place + '|' + p.label + '|' + p.x; if (seen.has(id)) continue; seen.add(id); if (!G.has(p.place)) G.set(p.place, []); G.get(p.place).push(p); }
    return [...G].map(([pl, ps]) => mapFig(pl, ps, key + ':' + pl)).filter(Boolean);
  }
  const hasMap = place => !!ZN(place);
  function wireMaps() {
    if (!root) return;
    root.querySelectorAll('.qmap').forEach(mp => {
      const im = mp.querySelector('img'); if (!im || im.classList.contains('ok')) return;
      const msg = mp.querySelector('.mmsg');
      const ok = () => { LOADED.add(im.getAttribute('src')); im.classList.add('ok'); mp.classList.remove('ld'); if (msg) msg.remove(); };
      if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = () => { mp.classList.remove('ld'); if (msg) msg.textContent = '지도를 못 불러왔어요'; }; }
    });
  }
  // 📍 지도 펼치기 버튼 (재료별 · 다른 교환처) — 누르면 그 자리 아래에 지도
  const mapBtn = (key, label) => `<button type="button" class="mpb${MAPO.has(key) ? ' on' : ''}" data-mp="${esc(key)}" aria-expanded="${MAPO.has(key)}">${MAPO.has(key) ? '지도 접기' : esc(label || '📍 지도')}</button>`;

  /* ---------- 그리기 ---------- */
  function pill(cls, t) { return `<span class="pl ${cls}">${esc(t)}</span>`; }
  const xy = (x, y) => x ? `<span class="xy">X ${f1(x)} Y ${f1(y)}</span>` : '';
  function where(src, key) {
    if (!src || !src.length) return '<div class="src none">얻는 곳 자료를 아직 모았어요 — 곧 채워요</div>';
    return src.map((s, i) => {
      const sh = s.shop, cost = sh && sh.cost && sh.cost.length ? sh.cost.map(c => `<b class="nm">${esc(c.ko)} ${fmt(c.n)}</b>`).join(' + ') : '';
      const parts = t => String(t || '').split(' · ').map(x => `<span class="nm">${esc(x)}</span>`).join(' · ');
      const mk = key + ':w' + i, mpl = sh && sh.x && hasMap(sh.place) ? sh.place : !sh && s.x && hasMap(s.where) ? s.where : '';
      const mp = mpl ? mapBtn(mk) : '';
      const fig = mpl && MAPO.has(mk) ? `<div class="mpw">${mapFig(mpl, [{ x: sh ? sh.x : s.x, y: sh ? sh.y : s.y, label: sh ? sh.npc : s.ko, k: 's' }], mk)}</div>` : '';
      return `<div class="src">${pill('t-' + (s.type || 'other'), TYPE[s.type] || TYPE.other)}<div class="sw"><div class="w1"><span>${parts(s.ko || s.where || '')}${s.where && s.ko ? ` <i>· ${parts(s.where)}</i>` : ''}</span>${sh ? '' : xy(s.x, s.y)}${sh ? '' : mp}</div>${sh ? `<div class="w2">🔁 <b class="nm">${esc(sh.npc || '')}</b> <span class="nm">${esc(sh.place || '')}</span>${xy(sh.x, sh.y)}${cost ? `<span>· ${cost}</span>` : ''}${mp}</div>` : ''}${s.tip ? `<div class="w3">${esc(s.tip)}</div>` : ''}${fig}</div></div>`;
    }).join('');
  }
  // 얻는 곳 한 줄 글 (짧은 것만 — 길면 null)
  function srcTxt(s) {
    const w = s.where || '';
    switch (s.type) {
      case 'fate': return w ? `${w} 돌발${s.ko ? ` · 「${s.ko}」` : ''}` : s.ko ? `돌발 「${s.ko}」` : null;
      case 'craft': return s.ko ? `${s.ko} 제작` : null;
      case 'market': return '거래소';
      case 'drop': return w || s.ko ? `${w || s.ko} 획득` : null;
      case 'gather': return s.ko ? `${tool() && w ? w + ' · ' : ''}${s.ko} 채집` : null;
      case 'duty': case 'dungeon': case 'trial': case 'raid': return s.ko || w || null;
      case 'quest': return s.ko ? `퀘스트 「${s.ko}」${w ? ` · ${w}` : ''}` : null;
      default: return s.ko || w || null;
    }
  }
  function shortSrc(m) {
    const L = m.src || []; if (!L.length || (tool() && L.some(s => !s.shop || s.give))) return null; // 전설도구: 채집 자리 · 납품 값은 펼쳐서 봄
    const sh = shopsOf(m); let t = null;
    if (sh.length === L.length) { const sig = new Set(sh.map(s => costTxt(s.shop))); if (sig.size === 1) t = `${[...new Set(sh.map(s => s.shop.npc))].join(' · ')} 교환${[...sig][0] ? ` · ${[...sig][0]}` : ''}`; }
    else if (!sh.length) { const ps = L.map(srcTxt); if (ps.every(Boolean)) t = [...new Set(ps)].join(' · ');
      else if (L.length === 1 && L[0].tip && L[0].tip.length <= 120) t = ''; } // 설명 한 줄뿐 → 줄 아래 도움말로
    return t != null && t.length <= 32 ? t : null;
  }
  function matRow(m, need, key) {
    const have = S.m[m.id] | 0, ok = need > 0 && have >= need, sh = shortSrc(m), op = sh == null && !!S.open[key];
    const ic = m.icon ? `<img class="mi" src="${ICO(m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>';
    const ck = need ? `<button type="button" class="ck${ok ? ' on' : ''}" role="checkbox" aria-checked="${ok}" data-ck="${m.id}" data-need="${need}" aria-label="${esc(m.ko)} ${fmt(need)}개 다 모음">${CK}</button>` : '<span class="ck0"></span>';
    const q = need ? `<span class="mq nm">${fmt(need)}개</span>` : '';
    if (sh != null) return `<div class="mt${ok ? ' ok' : ''}">${ck}<div class="mh">${ic}<span class="mnw"><span class="mnn"><span class="mn nm">${esc(m.ko)}</span>${mbTag(m.id)}</span>${sh ?`<span class="ms">${sh.split(' · ').map(x => `<span class="nm">${esc(x)}</span>`).join(' · ')}</span>` : ''}</span>${q}</div></div>`;
    return `<div class="mt${ok ? ' ok' : ''}${op ? ' op' : ''}">${ck}<button type="button" class="mh" data-mo="${esc(key)}" aria-expanded="${op}">${ic}<span class="mnw"><span class="mnn"><span class="mn nm">${esc(m.ko)}</span>${mbTag(m.id)}</span><span class="ms nm">얻는 곳 ${(m.src || []).length}가지</span></span>${q}<span class="ar">${op ? '▴' : '▾'}</span></button>${op ? `<div class="mw">${where(m.src, key)}</div>` : ''}</div>`;
  }
  // 한 줄로 보인 재료의 도움말은 아래에 한 번씩만 (같은 말은 하나로)
  function matNotes(mats) {
    const T = new Map();
    for (const m of mats) { if (shortSrc(m) == null) continue; for (const s of m.src || []) if (s.tip) { if (!T.has(s.tip)) T.set(s.tip, []); T.get(s.tip).push(m.ko); } }
    if (!T.size) return '';
    const one = T.size === 1;
    return `<div class="nts">${[...T].map(([t, ns]) => `<div>💡 ${one || ns.length > 2 ? '' : `<b class="nm">${ns.map(esc).join(' · ')}</b> — `}${esc(t)}</div>`).join('')}</div>`;
  }
  // 이 단계 지도에 넣을 자리: 퀘스트 주는 사람 + 재료 교환처 (한 줄 재료는 교환처 모두 · 긴 재료는 첫 교환처)
  function stagePins(st, j) {
    const L = [], q = questOf(st, j);
    if (q.x && q.place) L.push({ place: q.place, x: q.x, y: q.y, label: q.npc || q.ko, k: 'q' });
    for (const x of st.dl || []) if (x.rp && x.rp.x) L.push({ place: x.rp.place, x: x.rp.x, y: x.rp.y, label: x.rp.npc, k: 'q' });
    for (const m of matsOf(st, j)) { const sh = shopsOf(m).filter(s => s.shop.x); for (const s of shortSrc(m) != null ? sh : sh.slice(0, 1)) L.push({ place: s.shop.place, x: s.shop.x, y: s.shop.y, label: s.shop.npc, k: 's' }); }
    return L;
  }
  const JAB_K = { 나이트: 'PLD', 전사: 'WAR', 암흑기사: 'DRK', 건브레이커: 'GNB', 백마도사: 'WHM', 학자: 'SCH', 점성술사: 'AST', 현자: 'SGE', 몽크: 'MNK', 용기사: 'DRG', 닌자: 'NIN', 사무라이: 'SAM', 리퍼: 'RPR', 바이퍼: 'VPR', 음유시인: 'BRD', 기공사: 'MCH', 무도가: 'DNC', 흑마도사: 'BLM', 소환사: 'SMN', 적마도사: 'RDM', 픽토맨서: 'PCT' };
  const jImg = j => JAB_K[j] ? `./assets/jobs/r/${JAB_K[j]}.png` : TJOB.includes(j) ? `./assets/jobs/dol/${TJOB.indexOf(j) + 8}.webp` : '';
  const jIco = (j, cls) => jImg(j) ? `<img class="${cls || ''}" src="${jImg(j)}" alt="${esc(j)}" title="${esc(j)}" onerror="this.outerHTML='<i class=&quot;jic ${role(j)}&quot; title=&quot;${esc(j)}&quot;>${esc(jl(j))}</i>'">` : `<i class="jic ${role(j)}" title="${esc(j)}">${esc(jl(j))}</i>`;
  const jMark = j => tool() ? jIco(j, 'jdi') : `<i class="jic ${role(j)}">${esc(jl(j))}</i>`; // 고대무기 = 첫 글자 · 전설도구 = 직업 아이콘
  // 직업 고르기 카드: 진행 고리는 역할 색(탱커 파랑 · 힐러 초록 · 딜러 빨강) · 다시 그릴 때 전 값에서 부드럽게 참
  const RINGP = {}; // 'ser|job' → 직전에 그린 % (이번 방문 동안만)
  function viewCards(se) {
    return `<div class="cards">${ordJ(se.jobs).map(j => { const n = done(se, j), T = se.stages.length, p = Math.round(n / T * 100), k = se.key + '|' + j, p0 = RINGP[k] != null ? RINGP[k] : p; RINGP[k] = p;
      return `<button type="button" class="wc${S[JK()] === j ? ' sel' : ''}" data-job="${esc(j)}" title="${esc(j)}" aria-label="${esc(j)} ${n}/${T}"><span class="ring r-${role(j)}" style="--p:${p0}%" data-p="${p}"><span>${jImg(j) ? `<img src="${jImg(j)}" alt="" onerror="this.outerHTML='<i class=&quot;jic ${role(j)}&quot;>${esc(jl(j))}</i>'">` : `<i class="jic ${role(j)}">${esc(jl(j))}</i>`}</span></span><span class="wq r-${role(j)}${n >= T ? ' dn' : n ? ' on' : ''}">${n}/${T}</span></button>`; }).join('')}</div>`;
  }
  function ringGo() {
    if (!root) return;
    const L = [...root.querySelectorAll('.cards .ring[data-p]')].filter(r => parseFloat(r.style.getPropertyValue('--p')) !== +r.dataset.p);
    if (!L.length) return;
    const set = () => L.forEach(r => r.style.setProperty('--p', r.dataset.p + '%'));
    if (RM()) set(); else requestAnimationFrame(() => requestAnimationFrame(set));
  }

  /* ---------- 단계별: 한 단계씩 크게 · 좌우로 넘김 ---------- */
  const SI = {}; // 'ser|job' → 보고 있는 단계 (이번 방문 동안만 · 없으면 지금 할 단계)
  let shown = null; // 직전에 그린 { k, i } → 단계를 마치면 다음 단계로 미끄러짐
  let carRO = null, swipe = null;
  function stageIdx(se, j) { const T = se.stages.length, v = SI[se.key + '|' + j]; return v != null && v >= 0 && v < T ? v : Math.min(done(se, j), T - 1); }
  const undT = (i, n) => i === n - 1 ? '완료 취소' : `${i + 1}단계부터 완료 취소`; // 단계는 차례대로라 앞 단계를 풀면 뒤 단계도 같이 풀림
  function stageSlide(se, j, i, n, cur) {
    const st = se.stages[i], T = se.stages.length, q = questOf(st, j), wp = st.weapons && st.weapons[j], mats = matsOf(st, j), how = howOf(st, j);
    const cls = i < n ? 'ok' : i === n ? 'now' : 'lk';
    const maps = mapsFor(stagePins(st, j), se.key + ':' + i);
    const box = `<div class="box${maps.length === 1 ? ' hm' : maps.length ? ' hr' : ''}"><div class="bxt">
        ${q.ko ? `<div class="qq">📜 <b class="nm">${esc(q.ko)}</b>${q.npc ? ` <span class="nm">· ${esc(q.npc)}</span>` : ''}${q.place ? ` <span class="nm">· ${esc(q.place)}</span>` : ''}${xy(q.x, q.y)}</div>` : q.npc ? `<div class="qq">🔨 <b class="nm">강화하는 곳</b> <span class="nm">· ${esc(q.npc)}</span>${q.place ? ` <span class="nm">· ${esc(q.place)}</span>` : ''}${xy(q.x, q.y)}</div>` : ''}
        ${wp ? `<div class="wp">${wp.icon ? `<img class="mi" src="${ICO(wp.icon)}" alt="" loading="lazy">` : ''}<span class="nm">${esc(wp.ko)}</span></div>` : ''}
        ${mats.map(m => matRow(m, m.n || 0, i + ':' + m.id)).join('') || (st.rs ? rsRows(se, i, j) : st.dl ? '' : `<div class="src none">${esc(byJ(st.nm, j) || '이 단계는 퀘스트만 하면 돼요')}</div>`)}
        ${st.dl ? `<div class="dlh">🗡️ 순서대로 끝낼 던전 ${st.dl.length}곳</div><ol class="dl">${st.dl.map(x => `<li><span class="nm">${esc(x.ko)}</span>${x.rp ? `<small class="rp">→ ${esc(x.rp.npc)}에게 알리기 · ${esc(x.rp.place)} ${xy(x.rp.x, x.rp.y)}</small>` : ''}</li>`).join('')}</ol>` : ''}
        ${matNotes(mats)}
        ${how && how.length ? `<div class="how"><b class="hh">🧭 진행 순서${st.time ? ` <span class="ht">⏱ ${esc(st.time)}</span>` : ''}</b><ol>${how.map(h => `<li>${esc(h)}</li>`).join('')}</ol></div>` : ''}
        ${st.tip ? `<div class="tip">💡 ${esc(st.tip)}</div>` : ''}
        ${(byJ(st.tips, j) || []).map(t => `<div class="tip">💡 ${esc(t)}</div>`).join('')}
        ${lostHtml(st, j)}
        ${i === n ? `<div class="bt"><button type="button" class="go" data-adv="1">✓ ${i + 1}단계 마쳤어요</button></div>` : ''}</div>${maps.length ? `<div class="bxm">${maps.join('')}</div>` : ''}</div>`;
    return `<section class="qsl ${cls}${i === cur ? ' qon' : ''}" data-si="${i}" role="group" aria-roledescription="단계" aria-label="${i + 1}단계 / ${T}단계"${i === cur ? '' : ' aria-hidden="true" inert'}>
      <div class="slh">${i < n ? `<button type="button" class="bn" data-und="${i}" title="${undT(i, n)}" aria-label="${undT(i, n)}">${CK}</button>` : `<span class="bn">${i + 1}</span>`}<div class="slt"><h4><span class="sn nm">${i + 1}단계 · ${esc(st.ko)}</span>${st.il ? pill('p-il', 'IL ' + st.il) : ''}${i < n ? pill('p-ok', '완료') + `<button type="button" class="pl p-un" data-und="${i}">${undT(i, n)}</button>` : i === n ? pill('p-now', '지금 할 것') : pill('p-lk', '다음')}</h4>${st.sum ? `<p>${esc(st.sum)}</p>` : ''}</div></div>${box}</section>`;
  }
  // 우주 도구: 이 단계까지 쌓아야 하는 연구 점수 (데이터 번호마다 한 줄)
  const rsNeed = (se, i) => (se.stages[i] && se.stages[i].rs) || [];
  function rsRows(se, i, j) {
    const a = rsNeed(se, i), b = rsNeed(se, i - 1);
    return `<div class="rsh"><b class="nm">필요한 연구 점수</b><span class="nm">처음부터 쌓은 합계</span></div>${a.map((n, t) => n ? `<div class="mt"><div class="mh"><img class="mi" src="${ICO(se.rt[j][t][1])}" alt="" loading="lazy"><span class="mnw"><span class="mn nm">${esc(se.rt[j][t][0])}</span><span class="ms nm">${b[t] ? (n > b[t] ? `앞 단계보다 +${fmt(n - b[t])}` : '앞 단계와 같음') : i > 1 ? '이 단계부터 필요' : ''}</span></span><span class="mq nm">${fmt(n)}점</span></div></div>` : '').join('')}`;
  }
  // 📦 잃어버렸다면 (relic.json lost — tools/relic/lost.py · 게임 상점 자료)
  function lostHtml(st, j) {
    const L = st.lost && (st.lost[j] || st.lost[Object.keys(st.lost)[0]]);
    if (!L) return '';
    if (L.t) return `<div class="lost"><b class="lh">📦 잃어버렸다면</b><span>${esc(L.t)}</span></div>`; // 전설도구: 글까지 만들어 둠
    const qn = L.q ? ` · 「${esc(L.q)}」 퀘스트를 마친 뒤` : '';
    const at = L.place ? ` · <span class="nm">${esc(L.place)}</span> ${xy(L.x, L.y)}` : '';
    const body = L.k === 'buy' ? `도시의 <b class="nm">${esc(L.npc)}</b>에게 다시 살 수 있어요 · <b class="num nw">${fmtG(L.g)}길</b>${qn}`
      : L.k === 'rep' ? `이 무기는 상점에서 다시 살 수 없어요. 겉모습이 같은 <b class="nm">${esc(L.ko)}</b>는 <b class="nm">${esc(L.npc)}</b>${at}에서 <b class="num nw">${fmtG(L.g)}길</b>에 살 수 있어요${qn}`
      : '이 단계 무기는 상점에서 다시 살 수 없어요. 팔거나 버리지 않게 조심하세요.';
    return `<div class="lost"><b class="lh">📦 잃어버렸다면</b><span>${body}</span></div>`;
  }
  // 특수필드 페이지가 있는 시리즈 → 특수필드의 그 탭으로 (field.js TABS 키)
  const FIELD = { eureka: ['eureka', '🌀', '에우레카'], bozja: ['bz', '⚔️', '보즈야'], phantom: ['cr', '🌙', '초승달'] };
  const fieldGo = k => FIELD[k] && can('field') && can('field.' + FIELD[k][0]); // 특수필드 · 그 탭 권한이 숨김이면 알약도 숨김
  const fmtG = n => Number(n || 0).toLocaleString('ko-KR');
  /* ---------- 무기 외형 미리보기: 고른 직업의 단계별 무기 아이콘 ---------- */
  let LK = null; // 착용 모습 사진 { 아이템 번호: [폭, 높이] } (assets/relic/번호.webp)
  function viewLook(se) {
    const jk = JK(), j = S[jk] && se.jobs.includes(S[jk]) ? S[jk] : ordJ(se.jobs)[0]; S[jk] = j;
    const n = done(se, j), lkT = tool() ? TD.lk : LK, dir = tool() ? 'tool' : 'relic';
    const pick = `<div class="lkj" role="group" aria-label="직업">${ordJ(se.jobs).map(x => `<button type="button" class="lj${x === j ? ' on' : ''}" data-job="${esc(x)}" aria-pressed="${x === j}" aria-label="${esc(x)}" title="${esc(x)}">${jIco(x, 'lji')}</button>`).join('')}</div>`;
    const cards = se.stages.map((st, i) => {
      const keys = Object.keys(st.weapons || {}).filter(k => k === j || k === j + ' 방패');
      const ws = keys.map(k => st.weapons[k]).filter(Boolean);
      const L = st.lost && (st.lost[j] || st.lost['*']);
      return `<div class="lk ${i < n ? 'ok' : i === n ? 'now' : ''}"><div class="lkn"><span class="bn">${i < n ? '✓' : i + 1}</span><span class="nm">${esc(st.ko)}</span>${st.il ? pill('p-il', 'IL ' + st.il) : ''}</div>
        <div class="lki">${ws.length ? ws.map((w, k) => { const L2 = lkT && lkT[w.id];
          return L2 ? `<figure class="wsf${k ? ' sub' : ''}"><span class="wsb"><img class="ws" src="./assets/${dir}/${L2[2] || w.id}.webp" width="${L2[0]}" height="${L2[1]}" alt="${esc(w.ko)} 착용 모습" loading="lazy"><img class="wsi" src="${ICO(w.icon)}" alt="" loading="lazy"></span><figcaption class="nm" title="${esc(w.ko)}">${esc(w.ko)}</figcaption></figure>`
            : `<figure><img src="${ICO(w.icon)}" alt="${esc(w.ko)}" loading="lazy"><figcaption class="nm">${esc(w.ko)}</figcaption></figure>`; }).join('') : '<p class="mut">이 직업 무기 자료가 없어요</p>'}</div>
        ${L && L.k === 'rep' ? `<div class="lkr">${pill('p-lk', '모조 있음')}</div>` : L && L.k === 'buy' ? `<div class="lkr">${pill('p-ok', '다시 살 수 있음')}</div>` : L && L.k === 'free' ? `<div class="lkr">${pill('p-ok', '무료로 다시 받음')}</div>` : ''}</div>`;
    }).join('');
    return `<div class="card look">${pick}<div class="lkg">${cards}</div><p class="mut lkm">${tool() ? '도구를 든 착용 모습이에요 · 「모조 있음」은 겉모습이 같은 모조 도구를 살 수 있다는 뜻이에요' : '무기를 든 착용 모습이에요 (사진이 없는 무기는 아이콘) · 「모조 있음」은 겉모습이 같은 모조 무기를 살 수 있다는 뜻이에요'}</p></div>`;
  }
  // 우주 도구: 마지막 단계까지 더 모을 점수 (마친 단계의 점수는 이미 쌓은 것으로 봄)
  function rsLeft(se, j, n) {
    const T = se.stages.length, z = rsNeed(se, T - 1), b = rsNeed(se, n - 1);
    return n >= T ? '<div class="src none">모든 연구를 마쳤어요 🎉</div>' : z.map((v, t) => { const r = v - (b[t] || 0); return r > 0 ? `<div class="hw-r"><div class="mat rs"><img class="mi" src="${ICO(se.rt[j][t][1])}" alt="" loading="lazy"><span class="nm">${esc(se.rt[j][t][0])}</span><span class="q">${fmt(r)}점</span></div></div>` : ''; }).join('');
  }
  function viewStep(se) {
    const jk = JK(), j = S[jk] && se.jobs.includes(S[jk]) ? S[jk] : ordJ(se.jobs)[0]; S[jk] = j;
    const n = done(se, j), T = se.stages.length, cur = stageIdx(se, j);
    const dots = se.stages.map((st, i) => `<button type="button" class="cd ${i < n ? 'ok' : i === n ? 'now' : 'lk'}${i === cur ? ' on' : ''}" data-cg="${i}" aria-label="${i + 1}단계 · ${esc(st.ko)}${i < n ? ' (완료)' : i === n ? ' (지금 할 것)' : ''}"${i === cur ? ' aria-current="step"' : ''}>${i < n ? CK : i + 1}</button>`).join('');
    const arr = (d, cls) => `<button type="button" class="cav ${cls}" data-cv="${d}" aria-label="${d < 0 ? '이전' : '다음'} 단계"${(d < 0 ? cur <= 0 : cur >= T - 1) ? ' disabled' : ''}><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${d < 0 ? 'M12.5 4.5 7 10l5.5 5.5' : 'M7.5 4.5 13 10l-5.5 5.5'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
    const bArr = (d) => `<button type="button" class="cbn" data-cv="${d}"${(d < 0 ? cur <= 0 : cur >= T - 1) ? ' disabled' : ''}>${d < 0 ? '‹ 이전 단계' : '다음 단계 ›'}</button>`;
    const car = `<div class="car" data-t="${T}" data-i="${cur}" data-k="${esc(se.key + '|' + j)}">
      <div class="cnav">${arr(-1, 'pv')}<div class="cdots${T > 16 ? ' lg' : ''}" aria-label="단계 고르기">${dots}</div>${arr(1, 'nx')}</div>
      <div class="cvp"><div class="ctr" style="transform:translateX(${-cur * 100}%)">${se.stages.map((_, i) => stageSlide(se, j, i, n, cur)).join('')}</div></div>
      <div class="cbot">${bArr(-1)}<span class="cpos nm"><b>${cur + 1}</b> / ${T}</span>${bArr(1)}</div></div>`;
    const left = stageMats(se, T, n, j);
    const sum = `<div class="card sum"><h3><span class="nm">${esc(j)}</span> · ${se.rt ? '남은 연구 점수' : '남은 재료 합계'}</h3>${se.rt ? rsLeft(se, j, n) : left.length ? left.map(o => { const have = Math.min(o.n, S.m[o.m.id] | 0); return howRow(o.m, 'sum', `<span class="q">${fmt(Math.max(0, o.n - have))}${have ? ` <small>(${fmt(have)} 모음)</small>` : ''}</span>`); }).join('') : tool() && n < T ? '<div class="src none">모을 재료가 없어요</div>' : '<div class="src none">남은 재료가 없어요 🎉</div>'}
      ${se.share ? `<div class="tip">💡 ${esc(se.share)}</div>` : ''}</div>`;
    return `<div class="g A"><div class="card dr"><div class="drh"><h3>${jMark(j)}<span class="nm">${esc(j)}</span></h3><span class="meta nm">${esc(se.ko)} · ${n >= T ? '완성' : `지금 ${n + 1}단계`}</span></div>
      <div class="seg">${se.stages.map((_, i) => `<i class="${i < n ? 'ok' : i === n ? 'now' : ''}"></i>`).join('')}</div>${car}</div>${sum}</div>`;
  }
  // 보고 있는 단계 칸 높이에 맞춤 (다른 단계가 길어도 아래가 비지 않게)
  function carFit(car, anim) {
    const vp = car.querySelector('.cvp'), sl = car.querySelector('.qsl.qon'); if (!vp || !sl) return;
    if (!anim || RM()) { vp.style.transition = 'none'; vp.style.height = sl.offsetHeight + 'px'; void vp.offsetHeight; vp.style.transition = ''; }
    else vp.style.height = sl.offsetHeight + 'px';
  }
  function carGo(i, how) {
    const car = root && root.querySelector('.car'); if (!car) return;
    const T = +car.dataset.t, k = car.dataset.k; i = Math.max(0, Math.min(T - 1, i));
    const anim = how !== 'now';
    SI[k] = i; shown = { k, i }; car.dataset.i = i;
    const tr = car.querySelector('.ctr');
    if (!anim || RM()) { tr.style.transition = 'none'; tr.style.transform = `translateX(${-i * 100}%)`; void tr.offsetWidth; tr.style.transition = ''; }
    else tr.style.transform = `translateX(${-i * 100}%)`;
    car.querySelectorAll('.qsl').forEach((s, x) => { const on = x === i; s.classList.toggle('qon', on); s.toggleAttribute('inert', !on); if (on) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); });
    car.querySelectorAll('.cd').forEach((d, x) => { const on = x === i; d.classList.toggle('on', on); if (on) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    car.querySelectorAll('[data-cv]').forEach(b => { b.disabled = +b.dataset.cv < 0 ? i <= 0 : i >= T - 1; });
    const ps = car.querySelector('.cpos b'); if (ps) ps.textContent = i + 1;
    // 단계 번호 줄: 고른 칸이 보이게 가운데로
    const dw = car.querySelector('.cdots'), on = dw && dw.children[i];
    if (on && dw.scrollWidth > dw.clientWidth + 1) dw.scrollTo({ left: on.offsetLeft - (dw.clientWidth - on.offsetWidth) / 2, behavior: anim && !RM() ? 'smooth' : 'auto' });
    carFit(car, anim);
    if (carRO) { carRO.disconnect(); const sl = car.querySelector('.qsl.qon'); if (sl) carRO.observe(sl); }
  }
  function carWire() {
    const car = root && root.querySelector('.car'); if (!car) { if (carRO) carRO.disconnect(); return; }
    if (!carRO && window.ResizeObserver) carRO = new ResizeObserver(() => { const c = root && root.querySelector('.car'); if (c) carFit(c, true); });
    const k = car.dataset.k, i = +car.dataset.i;
    if (shown && shown.k === k && shown.i !== i && !RM()) { // 같은 직업에서 단계가 바뀜(마쳤어요) → 전 단계에서 미끄러져 옴
      const from = shown.i; carGo(from, 'now'); requestAnimationFrame(() => carGo(i)); return;
    }
    carGo(i, 'now');
  }
  function carStep(d) { const car = root && root.querySelector('.car'); if (car) carGo(+car.dataset.i + d); }
  function onKey(e) {
    if (!root || !S || (S.tab !== 'relic' && S.tab !== 'tool') || S[VK()] !== 'step' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!root.offsetParent && root.getClientRects().length === 0) return; // 화면에 안 보이면 그대로
    const t = e.target; if (t && t.closest && t.closest('input,textarea,select,[contenteditable],[role="slider"]')) return;
    if (!root.querySelector('.car')) return;
    e.preventDefault(); carStep(e.key === 'ArrowLeft' ? -1 : 1);
  }
  // 휴대폰: 카드를 좌우로 밀면 넘어감 (확대한 지도 위에서는 지도 이동이 먼저)
  function onTS(e) {
    const vp = e.target.closest && e.target.closest('.cvp'); swipe = null;
    if (!vp || !root.contains(vp) || e.touches.length !== 1 || e.target.closest('[data-pz].pz-on')) return;
    const t = e.touches[0]; swipe = { vp, x: t.clientX, y: t.clientY, dx: 0, ax: 0, t: performance.now() };
  }
  function onTM(e) {
    if (!swipe) return; if (e.touches.length !== 1) { swipe = null; return; }
    const t = e.touches[0], dx = t.clientX - swipe.x, dy = t.clientY - swipe.y;
    if (!swipe.ax) { if (Math.hypot(dx, dy) < 8) return; swipe.ax = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y'; if (swipe.ax === 'y') { swipe = null; return; } }
    const car = swipe.vp.closest('.car'), i = +car.dataset.i, T = +car.dataset.t, edge = (i === 0 && dx > 0) || (i === T - 1 && dx < 0);
    swipe.dx = edge ? dx / 3 : dx;
    const tr = car.querySelector('.ctr'); tr.style.transition = 'none'; tr.style.transform = `translateX(calc(${-i * 100}% + ${swipe.dx}px))`;
  }
  function onTE() {
    if (!swipe) return; const s = swipe; swipe = null; if (s.ax !== 'x') return;
    const car = s.vp.closest('.car'), w = s.vp.clientWidth || 1, v = Math.abs(s.dx) / Math.max(1, performance.now() - s.t);
    const tr = car.querySelector('.ctr'); tr.style.transition = '';
    const d = Math.abs(s.dx) > w * 0.18 || (Math.abs(s.dx) > 30 && v > 0.45) ? (s.dx < 0 ? 1 : -1) : 0;
    carGo(+car.dataset.i + d);
  }

  /* ---------- 장터 · 교환 한 줄 ---------- */
  let MB = new Set(); // 장터에서 사고팔 수 있는 재료 번호 (게임 데이터 Item: 검색 분류 있음 · 거래 가능)
  const mbs = () => tool() ? TD.MB : MB, mbTag = id => mbs().has(+id) ? '<span class="pl p-mb">장터</span>' : '';
  const SX = new Set(); // 펼친 재료 (이번 방문 동안만)
  // 얻는 방법 한 줄씩: 어디서(NPC · 지역 · 좌표) — 얼마 · 장터는 이름 옆 태그로
  function howLines(m) {
    const out = [], seen = new Set(), add = (k, h) => { if (!seen.has(k)) { seen.add(k); out.push(h); } };
    for (const s of m.src || []) {
      if (s.shop) {
        const sh = s.shop, c = s.give ? `<span class="nm">「${esc(s.give)}」 납품</span> <span class="nm">1개에 최대 ${fmt(s.max)}개</span>` : (sh.cost || []).map(c => `<span class="nm">${esc(c.ko)} ${fmt(c.n)}</span>`).join(' + ');
        add('s' + sh.npc + sh.place + costTxt(sh) + (s.give || ''), `<div class="hl"><span class="hw"><b class="nm">${esc(sh.npc || '')}</b>${sh.place ? ` · <span class="nm">${esc(sh.place)}</span>` : ''}${sh.x ? ` <span class="nm hx">X ${f1(sh.x)} Y ${f1(sh.y)}</span>` : ''}</span>${c ? `<span class="hp">${c}</span>` : ''}</div>`);
      } else if (s.type !== 'market') {
        let t = srcTxt(s); if (s.type === 'other' && s.ko && s.where) t = `${s.ko} · ${s.where}`;
        if (t) add('t' + t, `<div class="hl"><span class="hw">${t.split(' · ').map(x => `<span class="nm">${esc(x)}</span>`).join(' · ')}${s.x ? ` <span class="nm hx">X ${f1(s.x)} Y ${f1(s.y)}</span>` : ''}</span>${tool() && s.tip ? `<span class="hw ht">${esc(s.tip)}</span>` : ''}</div>`);
      }
    }
    if (!out.length) { const tp = (m.src || []).map(s => s.tip).find(Boolean); if (tp) out.push(`<div class="hl"><span class="hw ht">${esc(tp)}</span></div>`); }
    if (!out.length && mbs().has(+m.id)) out.push('<div class="hl"><span class="hw">장터에서 사요</span></div>');
    return out.join('') || '<div class="hl"><span class="hw ht">얻는 곳 자료를 아직 모으는 중이에요</span></div>';
  }
  // 합계 줄: 누르면 그 아래로 얻는 곳 한 줄씩 펼침
  function howRow(m, tag, right) {
    const k = tag + ':' + m.id, op = SX.has(k);
    const ic = m.icon ? `<img class="mi" src="${ICO(m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>';
    return `<div class="hw-r${op ? ' op' : ''}"><button type="button" class="mat" data-sx="${esc(k)}" aria-expanded="${op}">${ic}<span class="mnn"><span class="nm">${esc(m.ko)}</span>${mbTag(m.id)}</span>${right}<span class="har" aria-hidden="true"></span></button><div class="hx-w"><div class="hx-i">${howLines(m)}</div></div></div>`;
  }
  function viewGrid(se) {
    const T = se.stages.length;
    const head = `<tr><th>직업</th>${se.stages.map((st, i) => `<th title="${esc(st.ko)}">${i + 1}</th>`).join('')}<th>진행</th></tr>`;
    const rows = ordJ(se.jobs).map(j => { const n = done(se, j);
      return `<tr><td><span class="job">${jMark(j)}<span class="nm">${esc(j)}</span></span></td>${se.stages.map((st, i) => `<td><button type="button" class="c ${i < n ? 'ok' : i === n ? 'now' : ''}" data-gj="${esc(j)}" data-gi="${i}" title="${esc(st.ko)}" aria-label="${esc(j)} ${i + 1}단계">${i < n ? '✓' : i + 1}</button></td>`).join('')}<td>${n >= T ? pill('p-gd', '완성') : n ? pill('p-now', `${n}/${T}`) : pill('p-lk', '시작 전')}</td></tr>`; }).join('');
    // 진행 중인 직업들의 다음 단계 재료
    const need = new Map();
    for (const j of se.jobs) { const n = done(se, j); if (n <= 0 || n >= T) continue; for (const m of matsOf(se.stages[n], j)) { const o = need.get(m.id) || { m, n: 0, js: [] }; o.n += m.n || 0; o.js.push(j); need.set(m.id, o); } }
    const go = se.rt ? ordJ(se.jobs).filter(j => done(se, j) > 0 && done(se, j) < T) : [];
    const rsN = go.map(j => { const n = done(se, j); return `<div class="row rs">${jIco(j, 'jdi')}<span class="rsn"><b class="nm">${esc(j)}</b> <span class="nm">→ ${esc(se.stages[n].ko)}</span><span class="rsv">${rsNeed(se, n).map((v, t) => v ? `<span class="nm">${t + 1}번 ${fmt(v)}</span>` : '').join('')}</span></span></div>`; }).join('');
    return `<div class="g B"><div class="card mx"><div class="sc"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div><div class="legend"><span>칸을 누르면 그 단계까지 마친 것으로 바뀌어요 · 같은 칸을 다시 누르면 하나 전으로</span></div></div>
      <div class="card need"><h3>진행 중인 직업의 다음 단계 ${se.rt ? '연구 점수' : '재료'}</h3>${rsN ? rsN : need.size ? [...need.values()].map(o => `<div class="row">${o.m.icon ? `<img class="mi" src="${ICO(o.m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>'}<span class="mnn"><span class="nm">${esc(o.m.ko)}</span>${mbTag(o.m.id)}</span><b>${fmt(o.n)}개</b></div>`).join('') : tool() && se.jobs.some(j => done(se, j) > 0 && done(se, j) < T) ? '<div class="src none">다음 단계에 모을 재료가 없어요</div>' : '<div class="src none">진행 중인 직업이 없어요 — 표 칸을 눌러 진행을 넣어 보세요</div>'}
      <div class="tip">${tool() ? '이 전설도구가 있는 직업' : '이 고대무기 가능 직업'}: ${ordJ(se.jobs).map(esc).join(' · ')}</div></div></div>`;
  }

  /* ---------- 재료별 ---------- */
  // 단계마다: 남은 직업 = 그 단계를 아직 못 마친 직업 · 재료 총 = 한 직업당 × 남은 직업 수
  // 모은 개수(체크)는 같은 재료가 여러 단계에 나오면 앞 단계부터 채움
  function matPlan(se) {
    const used = {};
    return se.stages.map((st, i) => {
      const left = ordJ(se.jobs).filter(j => done(se, j) <= i && (!tool() || !matJob || j === matJob)), M = left.length;
      // 재료마다 그것이 드는 남은 직업 (고대무기 = 모두 같음 · 전설도구 = 직업마다 다름)
      const list = !st.jm ? (st.mats || []).map(m => ({ m, js: left })) : (() => { const G = new Map(); for (const j of left) for (const m of matsOf(st, j)) { if (!G.has(m.id)) G.set(m.id, { m, js: [] }); G.get(m.id).js.push(j); } return [...G.values()]; })();
      const mats = list.map(({ m, js }) => {
        const M = js.length, N = m.n || 0, tot = N * M, own = S.m[m.id] | 0, got = Math.max(0, Math.min(tot, own - (used[m.id] || 0)));
        used[m.id] = (used[m.id] || 0) + got;
        return { m, js, N, M, tot, got, rest: tot - got, cost: costOf(m) };
      });
      return { st, i, left, M, mats };
    });
  }
  // 우주 도구: 재료 대신 단계 × 데이터 번호 점수 표
  function viewRs(se) {
    return `<div class="card mx"><div class="sc"><table class="rst"><thead><tr><th>단계</th>${se.rt[se.jobs[0]].map((_, t) => `<th>${t + 1}번 데이터</th>`).join('')}</tr></thead><tbody>${se.stages.map((st, i) => st.rs ? `<tr><td><span class="job"><b class="rsi">${i + 1}</b><span class="nm">${esc(st.ko)}</span></span></td>${st.rs.map((v, t) => `<td class="${v && v !== (rsNeed(se, i - 1)[t] || 0) ? 'up' : ''}">${v ? fmt(v) : '–'}</td>`).join('')}</tr>` : '').join('')}</tbody></table></div>
      <div class="legend">그 단계가 되려면 처음부터 쌓아야 하는 합계예요. 모든 직업이 같은 점수를 쓰고, 데이터는 직업마다 따로 모아요 (예: ${esc(se.rt[se.jobs[0]][0][0])}).</div></div>`;
  }
  function viewMat(se) {
    if (se.rt) return viewRs(se);
    // 전설도구는 직업마다 재료가 달라서 한 직업 것만 골라 볼 수 있음 (고른 것은 이번 방문 동안만)
    const mj = tool() ? `<div class="look tmj"><div class="lkj" role="group" aria-label="직업 고르기"><button type="button" class="lj all${matJob ? '' : ' on'}" data-mj="" aria-pressed="${!matJob}">모두</button>${ordJ(se.jobs).map(x => `<button type="button" class="lj${x === matJob ? ' on' : ''}" data-mj="${esc(x)}" aria-pressed="${x === matJob}" aria-label="${esc(x)}" title="${esc(x)}">${jIco(x, 'lji')}</button>`).join('')}</div></div>` : '';
    const plan = matPlan(se), T = se.stages.length;
    // 전체 합계 (남은 단계 · 못 마친 직업 전부)
    const cur = new Map(), tot = new Map();
    let live = 0;
    for (const p of plan) { if (p.mats.some(x => x.rest > 0)) live++;
      for (const x of p.mats) { if (x.rest <= 0) continue;
        const o = tot.get(x.m.id) || { m: x.m, n: 0, st: [] }; o.n += x.rest; o.st.push(p.i + 1); tot.set(x.m.id, o);
        if (x.cost) for (const c of x.cost.parts) { const k = curName(c); cur.set(k, (cur.get(k) || 0) + c.n * x.rest); } } }
    const rep = [...tot.values()].some(o => o.st.length > 1);
    const ico = m => m.icon ? `<img class="mi" src="${ICO(m.icon)}" alt="" loading="lazy">` : '<span class="mi"></span>';
    const top = live >= 2 || rep ? `<div class="card mtot"><h3>남은 단계 전체 합계 <small class="nm">${tool() && matJob ? esc(matJob) : '못 마친 직업 모두'}</small></h3>
      ${cur.size ? `<div class="cur">${[...cur].map(([k, n]) => `<div class="cu"><span class="cn">${k.split(' / ').map(x => `<span class="nm">${esc(x)}</span>`).join(' / ')}</span><b class="nm">${fmt(n)}</b></div>`).join('')}</div>` : ''}
      <div class="tl">${[...tot.values()].map(o => howRow(o.m, 'tot', `<small class="stg">${o.st.join(' · ')}단계</small><b class="q nm">${fmt(o.n)}개</b>`)).join('') || '<div class="src none">남은 재료가 없어요 🎉</div>'}</div>
      <div class="lg">재화는 교환으로 얻는 재료만 셈 · 교환처가 여럿이면 첫 교환처 값 · 체크해 둔 재료는 뺌</div></div>` : '';
    const cards = plan.map(p => {
      const { st, i, left, M } = p;
      const h = `<div class="msh"><span class="sn nm">${i + 1}단계 · ${esc(st.ko)}</span>${M ? pill('p-now', tool() && matJob ? matJob : `남은 직업 ${M}개`) : pill('p-ok', tool() && matJob ? '완료' : '모든 직업 완료')}</div>`;
      if (!M) return `<div class="card mst dn">${h}</div>`;
      const jobs = tool() && matJob ? '' : `<div class="jl" aria-label="남은 직업">${left.map(j => jIco(j, 'ji')).join('')}</div>`;
      const tipN = new Map(); for (const x of p.mats) for (const t of new Set((x.m.src || []).filter(s => !s.shop && s.tip).map(s => s.tip))) tipN.set(t, (tipN.get(t) || 0) + 1);
      const shared = [...tipN].filter(([, n]) => n > 1).map(([t]) => t);
      const rows = p.mats.map(x => {
        const { m, N, tot, got, rest, cost, js } = x, all = rest <= 0, M = x.M;
        const one = tool() && M === 1; // 한 직업만 쓰는 재료 = 직업 아이콘 + 개수
        const calc = one ? `<div class="calc oj">${matJob ? '' : `${jIco(js[0], 'jdi')}<span class="nm">${esc(js[0])}</span>`}<span class="nm"><b class="big">${fmt(tot)}</b>개</span>${got ? `<span class="nm gt">· ${fmt(got)}개 모음 → 남은 <b>${fmt(rest)}</b>개</span>` : ''}</div>` : `<div class="calc"><span class="nm">한 직업당 <b>${fmt(N)}</b>개</span><span class="nm">· 남은 직업 <b>${fmt(M)}</b>개</span><span class="nm">→ 총 <b class="big">${fmt(tot)}</b>개</span>${got ? `<span class="nm gt">· ${fmt(got)}개 모음 → 남은 <b>${fmt(rest)}</b>개</span>` : ''}</div>`;
        const oth = (m.src || []).filter(s => !s.shop).map(srcTxt).filter(Boolean);
        const tips = [...new Set((m.src || []).filter(s => !s.shop && s.tip && !shared.includes(s.tip)).map(s => s.tip))];
        const get = oth.length ? `<div class="get">${pill('p-lk', '얻는 곳')}<span>${[...new Set(oth)].map(t => t.split(' · ').map(x => `<span class="nm">${esc(x)}</span>`).join(' · ')).join(' · ')}</span></div>` : '';
        const mk = `mm:${se.key}:${i}:${m.id}`;
        const exPins = cost ? cost.main.filter(s => s.shop.x && hasMap(s.shop.place)).map(s => ({ place: s.shop.place, x: s.shop.x, y: s.shop.y, label: s.shop.npc, k: 's' })) : [];
        const ex = cost ? `<div class="ex">${pill('t-shop', '교환')}<span class="exl">${cost.main.map(s => `<span class="nm"><b>${esc(s.shop.npc)}</b> · ${esc(s.shop.place || '')}</span>${xy(s.shop.x, s.shop.y)}`).join('<span class="or">또는</span>')}</span>${exPins.length ? mapBtn(mk) : ''}</div>` : '';
        const cs = cost ? `<div class="cs">${cost.parts.map(c => `<span class="cp">${curHtml(curName(c))}<span class="nm">${fmt(c.n)} × ${fmt(rest)} = <b class="big">${fmt(c.n * rest)}</b></span></span>`).join('')}</div>` : '';
        const ot = cost && cost.other.length ? `<div class="oth">다른 교환처: ${cost.other.map(s => `<span class="nm">${esc(s.shop.npc)} · ${esc(s.shop.place || '')}</span> <span class="nm">(${esc(costTxt(s.shop))})</span>`).join(', ')}</div>` : '';
        const gv = (m.src || []).filter(s => s.give).map(s => `<div class="ex">${pill('t-shop', '납품')}<span class="exl"><span class="nm"><b>${esc(s.shop.npc)}</b> · ${esc(s.shop.place)}</span>${xy(s.shop.x, s.shop.y)}</span></div><div class="cs"><span class="cp"><b class="nm">「${esc(s.give)}」</b><span><span class="nm">1개에 최대 ${fmt(s.max)}개</span> <span class="nm">→ 적어도 <b class="big">${fmt(Math.ceil(rest / s.max))}</b>개 납품</span></span></span></div>`).join('');
        const fig = MAPO.has(mk) && exPins.length ? `<div class="mpw">${mapsFor(exPins, mk).join('')}</div>` : '';
        return `<div class="mr${all ? ' all' : ''}">${ico(m)}<div class="mb"><div class="mrh"><span class="mn nm">${esc(m.ko)}</span>${mbTag(m.id)}${all ? pill('p-ok', '모음') : ''}</div>${calc}${gv}${get}${ex}${cs}${ot}${tips.length ? `<div class="mtp">${tips.map(esc).join('<br>')}</div>` : ''}${fig}</div></div>`;
      }).join('') || `<div class="src none">${esc(byJ(st.nm, left[0]) || '재료 없이 퀘스트만 하면 돼요')}</div>`;
      return `<div class="card mst">${h}${jobs}${rows}${shared.length ? `<div class="nts">${shared.map(t => `<div>💡 ${esc(t)}</div>`).join('')}</div>` : ''}</div>`;
    }).join('');
    const nAll = plan.filter(p => !p.M).length;
    return `${mj}${top}<div class="mlist">${cards}</div>${nAll === T ? `<div class="card"><div class="src none">${tool() && matJob ? '이 직업은' : '모든 직업이'} 모든 단계를 마쳤어요 🎉</div></div>` : ''}`;
  }

  function viewRelic() {
    if (!CD()) return '<div class="card"><div class="src none">고대무기 자료 받는 중…</div></div>';
    const se = ser(); if (tool()) curTool = se.key; else curSer = se.key;
    const exp = `<div class="exp">${CD().series.map(x => `<button type="button" class="tab${x.key === se.key ? ' on' : ''}" data-ser="${esc(x.key)}">${esc(x.tb || x.exp)} <small>${x.jobs.length}직업 · ${x.stages.length}단계</small></button>`).join('')}</div>`;
    const s0 = se.start, smap = s0 && s0.x ? mapsFor([{ place: s0.place, x: s0.x, y: s0.y, label: s0.npc || s0.quest, k: 'q' }], 'start:' + se.key) : [];
    const intro = `<div class="card in${smap.length ? ' hm' : ''}"><div class="it"><div class="ih"><h2 class="nm">${esc(se.ko)}</h2>${se.patch ? pill('p-lk', se.patch) : ''}${se.kr === false ? pill('p-warn', '한국 서버 아직 없음') : ''}</div>${s0 ? `<p>시작: <b class="nm">${esc(s0.quest || '')}</b>${s0.npc ? ` · <span class="nm">${esc(s0.npc)}</span>` : ''}${s0.place ? ` · <span class="nm">${esc(s0.place)}</span>` : ''}${s0.x ? ` ${xy(s0.x, s0.y)}` : ''}${s0.req ? ` <i>(조건: ${esc(s0.req)})</i>` : ''}</p>` : ''}${se.about ? `<p class="ab">${esc(se.about)}</p>` : ''}${se.npcs ? `<p>강화하는 곳: <b class="nm">${esc(se.npcs[0].npc)}</b> ${se.npcs.map(x => `<span class="nm">${esc(x.place)} ${xy(x.x, x.y)}</span>`).join(' · ')}</p>` : ''}${fieldGo(se.key) ? `<button type="button" class="fgo" data-fgo="${FIELD[se.key][0]}"><span class="fi" aria-hidden="true">${FIELD[se.key][1]}</span><span class="ft">${FIELD[se.key][2]} 가이드 보러 가기</span><span class="fa" aria-hidden="true">›</span></button>` : ''}</div>${smap.length ? `<div class="im">${smap[0]}</div>` : ''}</div>`;
    const v = S[VK()];
    const vw = `<div class="vw" role="tablist" aria-label="보기">${'<span class="ind" aria-hidden="true"></span>'}${VIEWS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${v === k}" class="${v === k ? 'on' : ''}" data-vw="${k}">${k === 'mat' && se.rt ? '연구 점수' : t}</button>`).join('')}</div>`;
    return exp + intro + vw + (v === 'grid' ? viewGrid(se) : v === 'mat' ? viewMat(se) : v === 'look' ? viewLook(se) : viewCards(se) + viewStep(se)) + (tool() && TD.notes && TD.notes.length ? `<div class="card tnt"><h3>같이 알아 두기</h3>${TD.notes.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : '');
  }
  function viewTool() {
    if (TD) return viewRelic();
    toolData().then(() => { if (root && tool()) { draw(); openAt(); } }).catch(e => { const w = root && root.querySelector('.toolw'); if (w) w.innerHTML = `<div class="card"><div class="src none">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
    return '<div class="toolw"><div class="card"><div class="src none">전설도구 자료 받는 중…</div></div></div>';
  }
  /* ---------- 🗡️ 절 무기 (data/quest/ult.json — tools/ult-build.js) ---------- */
  let U = null, uP = null, curUlt = '', ultJob = ''; // 고른 절 · 직업은 이번 방문 동안만
  const BAN = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}.tex`; }; // 콘텐츠 그림 (376×120)
  function ultData() {
    if (U) return Promise.resolve(U);
    return uP || (uP = fetch(BASE + 'data/quest/ult.json?v=' + VER).then(r => { if (!r.ok) throw new Error('절 무기 자료를 못 받았어요'); return r.json(); }).then(j => (U = j)).catch(e => { uP = null; throw e; }));
  }
  function viewUlt() {
    if (!U) {
      ultData().then(() => { if (root && S.tab === 'ult') draw(); }).catch(e => { const w = root && root.querySelector('.ultw'); if (w) w.innerHTML = `<div class="card"><div class="src none">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
      return '<div class="ultw"><div class="card"><div class="src none">절 무기 자료 받는 중…</div></div></div>';
    }
    const L = U.ult || [], u = L.find(x => x.key === curUlt) || L[0];
    if (!u) return '<div class="card"><div class="src none">절 무기 자료가 비어 있어요.</div></div>';
    curUlt = u.key;
    const nJob = x => new Set(x.items.map(i => i.job)).size;
    const chips = `<div class="exp ulc">${L.map(x => `<button type="button" class="tab${x.key === u.key ? ' on' : ''}" data-ult="${esc(x.key)}" aria-pressed="${x.key === u.key}">${esc(x.ko)} <small>${x.items.length ? nJob(x) + '직업' : '준비 중'}</small></button>`).join('')}</div>`;
    // 직업마다 무기 (나이트 = 검 + 방패)
    const G = new Map(); for (const it of u.items) { if (!G.has(it.job)) G.set(it.job, []); G.get(it.job).push(it); }
    const jobs = ordJ([...G.keys()]);
    if (ultJob && !G.has(ultJob)) ultJob = '';
    const main = u.items.filter(x => !x.sub);
    const all = f => main.length && main.every(f);
    const flags = [all(x => x.nt) && '거래 불가', all(x => x.un) && '고유', all(x => !x.dye) && '염색 불가', main.length && new Set(main.map(x => x.mat)).size === 1 && main[0].mat ? `마테리아 ${main[0].mat}칸` : ''].filter(Boolean);
    const tk = u.token, np = u.npc;
    const how = tk ? `<div class="ugt"><b class="hh">🔁 얻는 방법</b>
        <div class="ug1">${tk.icon ? `<img class="mi" src="${ICO(tk.icon)}" alt="" loading="lazy">` : ''}<span>클리어하면 받는 <b class="nm">「${esc(tk.ko)}」</b> 1개를 원하는 직업의 무기 1개로 바꿀 수 있어요.</span></div>
        ${np ? `<div class="ug2"><span class="nm">📍 <b>${esc(np.ko)}</b>${np.title ? ` (${esc(np.title)})` : ''}</span>${np.place ? `<span class="nm">· ${esc(np.place)}</span>` : ''}${xy(np.x, np.y)}</div>` : ''}
        ${flags.length ? `<div class="ug3">${flags.map(f => pill('p-lk', f)).join('')}${u.items.some(x => x.sub) ? '<span class="ugs nm">방패는 마테리아 칸이 없어요</span>' : ''}</div>` : ''}</div>`
      : '<div class="ugt"><b class="hh">🔁 얻는 방법</b><div class="ug1"><span>보상 무기 자료가 아직 게임 데이터에 없어요. 들어오는 대로 채울게요.</span></div></div>';
    const intro = `<div class="card in ui">${u.img ? `<img class="ubn" src="${BAN(u.img)}" width="376" height="120" alt="${esc(u.ko)}" loading="lazy">` : ''}<div class="it"><div class="ih"><h2 class="nm">${esc(u.ko)}</h2>${u.exp ? pill('p-lk', u.exp) : ''}${u.patch ? pill('p-lk', '패치 ' + u.patch) : ''}${u.lv ? pill('p-now', `Lv ${u.lv} 동기화`) : ''}${u.il ? pill('p-il', `IL ${u.il} 동기화`) : ''}</div>${u.about ? `<p class="ab">${esc(u.about)}</p>` : ''}${how}</div></div>`;
    if (!jobs.length) return chips + intro;
    const pick = `<div class="ujr" role="group" aria-label="직업">${jobs.map(j => `<button type="button" class="uj${j === ultJob ? ' on' : ''}" data-uj="${esc(j)}" aria-pressed="${j === ultJob}" aria-label="${esc(j)}" title="${esc(j)}">${jIco(j, 'uji')}</button>`).join('')}</div>`;
    const none = u.none && u.none.length ? `<div class="unone"><span class="unl nm">이 절 무기가 없는 직업</span><span class="unj">${ordJ(u.none).map(j => jIco(j, 'uni')).join('')}</span></div>` : '';
    const card = j => { const ws = G.get(j);
      const pics = ws.map(w => w.look ? `<figure class="uf${w.sub ? ' sub' : ''}"><span class="ub"><img class="ws" src="./assets/ult/${w.id}.webp" width="280" height="280" alt="${esc(w.ko)} 착용 모습" loading="lazy"><img class="wsi" src="${ICO(w.icon)}" alt="" loading="lazy"></span></figure>`
        : `<figure class="uf ic${w.sub ? ' sub' : ''}"><span class="ub"><img class="wic" src="${ICO(w.icon)}" alt="${esc(w.ko)}" loading="lazy"></span></figure>`).join('');
      return `<div class="uc${j === ultJob ? ' on' : ''}" data-ucj="${esc(j)}"><div class="ucp">${pics}</div><div class="ucb"><div class="ucj">${jIco(j, 'uji')}<span class="nm">${esc(j)}</span>${pill('p-il', 'IL ' + ws[0].il)}</div>${ws.map(w => `<div class="ucn nm" title="${esc(w.ko)}">${esc(w.ko)}</div>`).join('')}</div></div>`; };
    return chips + intro + `<div class="card ult">${pick}${none}<div class="ug">${jobs.map(card).join('')}</div><p class="mut ulm">무기를 든 착용 모습이에요 · 왼쪽 아래 작은 그림은 아이템 아이콘이에요</p></div>`;
  }
  // 보기 탭 알약: 고른 칸으로 미끄러짐 (prev = 다시 그리기 전 자리)
  function placeInd(prev) {
    const w = root && root.querySelector('.vw'), ind = w && w.querySelector('.ind'), on = w && w.querySelector('button.on'); if (!on) return;
    const x = on.offsetLeft, wd = on.offsetWidth;
    if (prev && !RM() && (prev[0] !== x || prev[1] !== wd)) { ind.style.transition = 'none'; ind.style.transform = `translateX(${prev[0]}px)`; ind.style.width = prev[1] + 'px'; void ind.offsetWidth; ind.style.transition = ''; }
    ind.style.transform = `translateX(${x}px)`; ind.style.width = wd + 'px'; ind.dataset.x = x;
  }
  function draw() {
    if (!root) return;
    const tabs = TABS.filter(t => can('quest.' + t[0]));
    if (!tabs.length) { root.innerHTML = '<div class="jqs"><div class="card"><div class="src none">볼 수 있는 퀘스트 정리가 없어요. 관리자에게 권한을 받아 주세요.</div></div></div>'; return; }
    if (!tabs.some(t => t[0] === S.tab)) S.tab = tabs[0][0];
    if (!XM[S.tab]) xUnmount();
    const body = S.tab === 'relic' ? viewRelic() : S.tab === 'tool' ? viewTool() : S.tab === 'ult' ? viewUlt() : XM[S.tab] ? '<div class="xph"></div>' : `<div class="card"><div class="src none">${esc(TABS.find(t => t[0] === S.tab)[2])} 정리는 준비 중이에요.</div></div>`;
    const y = window.scrollY, oldNeed = root.querySelector('.g.B .card.need'), oh = oldNeed ? oldNeed.offsetHeight : 0;
    const oi = root.querySelector('.vw .ind'), prev = oi && oi.dataset.x != null ? [+oi.dataset.x, parseFloat(oi.style.width) || 0] : null;
    root.innerHTML = `<div class="jqs${tool() ? ' dt' : ''}"><div class="hd"><div><h1>📜 퀘스트</h1><p class="lead">고대무기 · 전설도구 · 절 무기 · 중요 퀘스트 · 콘텐츠 해금 · 우호부족을 한곳에서 확인해요.</p></div><span class="sv"></span></div>
      <div class="tabs">${tabs.map(t => `<button type="button" class="tab${S.tab === t[0] ? ' on' : ''}" data-qt="${t[0]}">${t[1]} ${esc(t[2])}${t[0] !== 'relic' && t[0] !== 'tool' && t[0] !== 'ult' && !XM[t[0]] ? ' <small>준비 중</small>' : ''}</button>`).join('')}</div>${body}</div>`;
    if (XM[S.tab]) xMount(S.tab);
    carWire(); badge(); window.scrollTo(0, y); placeInd(prev); wireMaps(); ringGo();
    // 표로 보기: 오른쪽 재료 칸은 늘고 줄 때 부드럽게
    const nn = root.querySelector('.g.B .card.need');
    if (nn && oh && !RM()) { const nh = nn.offsetHeight; if (Math.abs(nh - oh) > 2) nn.animate([{ height: oh + 'px', overflow: 'hidden' }, { height: nh + 'px', overflow: 'hidden' }], { duration: 320, easing: 'cubic-bezier(.3,.8,.3,1)' }); }
  }
  // 다시 그려도 누르던 단추에 초점 그대로
  // (마우스로 누를 땐 초점 테두리가 안 생기게 — 키보드로 누르던 경우만)
  let kbd = false;
  function redrawKeep(sel) { const k = kbd; draw(); if (sel) { const n = root && root.querySelector(sel); if (n) { n.focus({ preventScroll: true }); if (!k) n.blur(); } } }

  /* ---------- 동작 ---------- */
  function onClick(e) {
    const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
    kbd = e.detail === 0; // 키보드(Enter · Space)로 누르면 detail 0
    const se = CD() && ser();
    if (b.dataset.qt) { S.tab = b.dataset.qt; save(); draw(); return; }
    if (b.dataset.ult) { if (curUlt === b.dataset.ult) return; curUlt = b.dataset.ult; ultJob = ''; redrawKeep(`[data-ult="${window.CSS.escape(curUlt)}"]`); return; }
    if (b.dataset.uj) { // 직업 아이콘: 그 직업 카드에 표시 + 보이게 (다시 누르면 해제)
      ultJob = ultJob === b.dataset.uj ? '' : b.dataset.uj; redrawKeep(`[data-uj="${window.CSS.escape(b.dataset.uj)}"]`);
      const c = ultJob && root.querySelector(`.uc[data-ucj="${window.CSS.escape(ultJob)}"]`); if (c) c.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'nearest' });
      return;
    }
    if (b.dataset.ser) { if (tool()) curTool = b.dataset.ser; else { curSer = S.ser = b.dataset.ser; S.job = ''; } S.open = {}; save(); draw(); return; }
    if (b.dataset.vw) { if (S[VK()] === b.dataset.vw) return; S[VK()] = b.dataset.vw; save(); redrawKeep(`[data-vw="${b.dataset.vw}"]`); return; }
    if (b.dataset.mj != null) { matJob = b.dataset.mj; redrawKeep(`[data-mj="${window.CSS.escape(matJob)}"]`); return; }
    if (b.dataset.fgo) { try { const k = 'jamkeon.field.v1', o = JSON.parse(localStorage.getItem(k) || 'null') || { v: 1 }; o.v = 1; o.tab = b.dataset.fgo; localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} if (window.JamHub) window.JamHub.go('field'); return; }
    if (b.dataset.job) { S[JK()] = b.dataset.job; S.open = {}; save(); draw(); const d = root.querySelector('.dr'); if (d && d.getBoundingClientRect().top > innerHeight * .6) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (b.dataset.cv) { carStep(+b.dataset.cv); if (b.classList.contains('cbn')) { const c = root.querySelector('.car'); if (c && c.getBoundingClientRect().top < 0) c.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); } return; }
    if (b.dataset.cg != null) { carGo(+b.dataset.cg); return; }
    if (b.dataset.sx) { // 합계 재료: 그 자리에서 펼치기 · 접기 (다시 그리지 않음)
      const k = b.dataset.sx, w = b.parentNode, op = !SX.has(k);
      if (op) SX.add(k); else SX.delete(k);
      w.classList.toggle('op', op); b.setAttribute('aria-expanded', op); return;
    }
    if (b.dataset.mp) { const k = b.dataset.mp; if (MAPO.has(k)) MAPO.delete(k); else MAPO.add(k); redrawKeep(`[data-mp="${window.CSS.escape(k)}"]`); return; }
    if (b.dataset.ck) { // 체크 = 다 모음 (모은 개수 = 그 단계 필요 개수) · 해제 = 0
      const id = b.dataset.ck, need = +b.dataset.need || 0, on = !b.classList.contains('on');
      if (on) S.m[id] = need; else delete S.m[id];
      save();
      // 같은 재료 체크를 모두 바로 바꾸고(채움 애니메이션), 합계는 조금 뒤 다시 그림
      root.querySelectorAll(`[data-ck="${id}"]`).forEach(x => { const ok = on ? (+x.dataset.need || 0) <= need : false; x.classList.toggle('on', ok); x.setAttribute('aria-checked', ok); x.closest('.mt').classList.toggle('ok', ok); });
      clearTimeout(ckT); ckT = setTimeout(() => { const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.ck; redrawKeep(f ? `[data-ck="${f}"]` : ''); }, 260);
      return;
    }
    if (b.dataset.mo) { S.open[b.dataset.mo] = S.open[b.dataset.mo] ? 0 : 1; redrawKeep(`[data-mo="${window.CSS.escape(b.dataset.mo)}"]`); return; }
    if (b.dataset.adv && se) { // 단계를 마치면 그 단계 재료는 쓴 것으로 (모은 개수에서 뺌)
      const jb = S[JK()], k = se.key + '|' + jb, i = S.r[k] || 0, st = se.stages[i];
      if (st) for (const m of matsOf(st, jb)) { const v = (S.m[m.id] | 0) - (m.n || 0); if (v > 0) S.m[m.id] = v; else delete S.m[m.id]; }
      S.r[k] = Math.min(se.stages.length, i + 1); SI[k] = Math.min(se.stages.length - 1, i + 1); S.open = {}; save(); draw(); return;
    }
    if (b.dataset.und && se) { const k = se.key + '|' + S[JK()], i = +b.dataset.und; S.r[k] = i; SI[k] = i; save(); redrawKeep('[data-adv]'); return; } // 완료 취소: 그 단계가 다시 「지금 할 것」
    if (b.dataset.gj && se) { const k = se.key + '|' + b.dataset.gj, i = +b.dataset.gi; S.r[k] = (S.r[k] || 0) === i + 1 ? i : i + 1; delete SI[k]; save(); draw(); return; }
  }
  const onResize = () => { if (root) placeInd(null); };

  /* ---------- CSS ---------- */
  const F = '"Pretendard Variable",Pretendard,system-ui,sans-serif';
  const CSS = `
.jqs .tab .qbi{width:18px;height:18px;vertical-align:-4px;margin-right:1px}
.jqs-host{--bg:#f4f2f8;--card:rgba(255,255,255,.86);--ln:rgba(40,30,80,.09);--tx:#1d1a2b;--sub:#6b6781;--ac:#3b5bdb;--gd:#c99a2e;--ok:#2f9e44;--in:#fff}
.jqs{max-width:1300px;margin:0 auto;padding:28px 16px 80px;color:var(--tx);font-family:${F}}
.jqs .nm{white-space:nowrap;word-break:keep-all}
.jqs .hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.jqs h1{font-size:40px;line-height:48px;margin:4px 0 2px;letter-spacing:-.02em}.jqs .g.B{align-items:start}
.jqs .lead{color:var(--sub);margin:10px 0 18px;font-size:14px;line-height:22px}
.jqs .sv{height:28px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1px 12px 0;border-radius:999px;font:700 12px/28px ${F};background:#efedf3;color:var(--sub);white-space:nowrap;margin-top:14px}
.jqs .sv.on{background:#e6f6ea;color:#2b7a3b}.jqs .sv.bad{background:#fde8e8;color:#b42318}
.jqs .tabs,.jqs .exp{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px}
.jqs .tab{all:unset;cursor:pointer;height:34px;display:inline-flex;align-items:center;justify-content:center;padding:.5px 14px 0;border-radius:999px;background:var(--in);border:1px solid var(--ln);font:700 13.5px/34px ${F};white-space:nowrap;box-sizing:border-box;color:var(--tx)}
.jqs .tab:hover{border-color:#c9c4da}.jqs .tab.on{background:#1d1a2b;color:#fff;border-color:#1d1a2b}
.jqs .tab small{font-weight:600;opacity:.6;margin-left:6px;font-size:11.5px}
.jqs .vw{position:relative;display:inline-flex;gap:2px;padding:3px;margin-bottom:14px;border-radius:999px;background:var(--in);border:1px solid var(--ln);box-sizing:border-box;max-width:100%}
.jqs .vw .ind{position:absolute;left:0;top:3px;height:34px;width:0;border-radius:999px;background:#1d1a2b;box-shadow:0 6px 14px -8px #1d1a2b;transition:transform .25s cubic-bezier(.3,.9,.3,1),width .25s cubic-bezier(.3,.9,.3,1);pointer-events:none}
.jqs .vw button{all:unset;position:relative;z-index:1;cursor:pointer;height:34px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1.5px 18px 0;border-radius:999px;font:700 13.5px/1 ${F};white-space:nowrap;word-break:keep-all;color:var(--sub);transition:color .25s}
.jqs .vw button:hover{color:var(--tx)}.jqs .vw button.on{color:#fff}.jqs .vw button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jqs .g{display:grid;gap:16px}.jqs .card{background:var(--card);backdrop-filter:blur(14px);border:1px solid var(--in);border-radius:22px;box-shadow:0 10px 30px rgba(40,30,80,.07);padding:18px;min-width:0}
.jqs .card.in{margin-bottom:14px}.jqs .card.in.hm{display:grid;grid-template-columns:minmax(0,1fr) 160px;gap:16px;align-items:start}.jqs .ih{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.jqs .ih h2{margin:0;font-size:20px;line-height:28px}
.jqs .in p{margin:8px 0 0;font-size:13.5px;color:var(--sub);line-height:22px}.jqs .in p .xy{vertical-align:top;margin-top:1px}.jqs .in p b{color:var(--tx)}.jqs .in .ab{word-break:keep-all}
.jqs .pl{height:22px;display:inline-flex;align-items:center;justify-content:center;padding:0 9px;border-radius:999px;font:700 11.5px/22px ${F};white-space:nowrap;box-sizing:border-box;flex:none}
.jqs .p-ok{background:#e6f6ea;color:#2b7a3b}.jqs .p-now{background:#e7edff;color:#3b5bdb}.jqs .p-lk{background:#efedf3;color:#8a86a0}.jqs .p-gd{background:#fff4d6;color:#9a6c00}.jqs .p-il{background:#f3efe2;color:#7a5a00}.jqs .p-warn{background:#fde8e8;color:#b42318}
.jqs .t-shop{background:#fff4d6;color:#9a6c00}.jqs .t-duty,.jqs .t-dungeon,.jqs .t-trial,.jqs .t-raid{background:#e7edff;color:#3b5bdb}.jqs .t-fate{background:#ffe9dc;color:#b4501d}.jqs .t-quest{background:#efe6ff;color:#6d3fd0}.jqs .t-gather,.jqs .t-craft{background:#e6f6ea;color:#2b7a3b}.jqs .t-market,.jqs .t-drop,.jqs .t-other{background:#efedf3;color:#6b6781}
.jqs .jic{width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font:800 12px/1 ${F};font-style:normal;color:#fff;padding-top:1.5px;box-sizing:border-box;flex:none}
@media(min-resolution:1.9dppx){.jqs .jic{padding-top:.5px}}.jqs .jic.t{background:#3b6fd8}.jqs .jic.h{background:#2f9e5a}.jqs .jic.d{background:#d24a4a}
.jqs .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:14px}
.jqs .cards{grid-template-columns:repeat(auto-fit,minmax(54px,1fr));gap:5px}
.jqs .cards .wc{padding:7px 1px 6px;gap:4px;border-radius:12px;min-width:0}.jqs .cards .wc.sel{padding:6px 0 5px}
.jqs .cards .ring{width:50px;height:50px}.jqs .cards .ring>span{width:40px;height:40px}.jqs .cards .ring img{width:30px;height:30px;display:block}.jqs .cards .ring .jic{width:24px;height:24px;font-size:11px}.jqs .cards .wq{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;padding:0 0;font-size:11.5px;font-weight:800;line-height:18px;color:var(--sub);white-space:nowrap}.jqs .cards .wq.on,.jqs .cards .wq.dn{color:var(--rc)}
.jqs .cards .wn{font-size:10.5px;gap:3px;white-space:nowrap;word-break:keep-all;flex-direction:column;letter-spacing:-.02em;line-height:1.15}.jqs .cards .wn .jic{width:16px;height:16px;border-radius:5px;font-size:9px}
.jqs .cards .wc>.pl{transform:scale(.78);margin:-3px -6px -2px}
.jqs .wc{all:unset;cursor:pointer;box-sizing:border-box;background:var(--in);border:1px solid var(--ln);border-radius:18px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.jqs .wc:hover{border-color:#c9c4da}.jqs .wc.sel{border:2px solid var(--ac);padding:11px 9px}
@property --p{syntax:'<percentage>';inherits:false;initial-value:0%}
.jqs .ring{--rc:#d24a4a;--rt:#eee9f6;width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:conic-gradient(var(--rc) var(--p),var(--rt) 0);transition:--p .7s cubic-bezier(.3,.8,.3,1)}
.jqs .r-t{--rc:#3b6fd8}.jqs .r-h{--rc:#2f9e5a}.jqs .r-d{--rc:#d24a4a}
.jqs .ring>span{width:50px;height:50px;border-radius:50%;background:var(--in);display:flex;align-items:center;justify-content:center;font:800 13.5px/1 ${F};padding:0;box-sizing:border-box}
.jqs .wn{display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:13.5px}.jqs .wn .jic{width:20px;height:20px;border-radius:6px;font-size:10.5px}
.jqs .A{grid-template-columns:minmax(0,1fr) 340px;align-items:start}.jqs .B{grid-template-columns:minmax(0,1fr) 320px}
.jqs .drh{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.jqs .drh h3{margin:0;font-size:18px;line-height:26px;display:inline-flex;align-items:center;gap:8px}.jqs .meta{color:var(--sub);font-size:13px;line-height:20px}
.jqs .seg{display:flex;gap:4px;margin:12px 0 18px}.jqs .seg i{flex:1;height:8px;border-radius:9px;background:#ebe8f2}.jqs .seg i.ok{background:var(--ok)}.jqs .seg i.now{background:var(--ac)}
.jqs .car{margin-top:2px}
.jqs .cnav{display:flex;align-items:center;gap:10px;margin:0 0 14px}
.jqs .cav{all:unset;cursor:pointer;flex:none;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;background:var(--in);border:1px solid var(--ln);color:var(--tx);box-shadow:0 6px 16px -10px rgba(40,30,80,.5);transition:background .2s,transform .15s,opacity .2s}
.jqs .cav:hover:not(:disabled){background:#1d1a2b;color:#fff;border-color:#1d1a2b}.jqs .cav:active:not(:disabled){transform:scale(.92)}.jqs .cav:disabled{opacity:.35;cursor:default;box-shadow:none}
.jqs .cav:focus-visible,.jqs .cd:focus-visible,.jqs .cbn:focus-visible,.jqs .mat:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jqs .cdots{flex:1;min-width:0;display:flex;gap:6px;justify-content:center;overflow-x:auto;scrollbar-width:none;padding:8px 7px;margin:-4px 0}.jqs .cdots::-webkit-scrollbar{display:none}
.jqs .cd{all:unset;cursor:pointer;flex:none;width:34px;height:34px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding-top:1px;font:800 13px/34px ${F};background:#efedf3;color:#8a86a0;transition:background .25s,color .25s,box-shadow .25s,transform .25s;padding-bottom:0}
.jqs .cd svg{margin-top:-1.5px}
.jqs .cd.ok{background:#e6f6ea;color:#2b7a3b}.jqs .cd.now{background:#e7edff;color:#3b5bdb}
.jqs .cd:hover{transform:translateY(-1px)}
.jqs .cd.on{background:#1d1a2b;color:#fff;box-shadow:0 0 0 3px var(--in),0 0 0 5px #1d1a2b}.jqs .cd.on.ok{background:var(--ok);box-shadow:0 0 0 3px var(--in),0 0 0 5px var(--ok)}.jqs .cd.on.now{background:var(--ac);box-shadow:0 0 0 3px var(--in),0 0 0 5px var(--ac)}
.jqs .cvp{overflow:hidden;overflow:clip;touch-action:pan-y;transition:height .45s cubic-bezier(.22,.8,.24,1);border-radius:18px}
.jqs .ctr{display:flex;align-items:flex-start;transition:transform .5s cubic-bezier(.22,.8,.24,1);will-change:transform}
.jqs .qsl{flex:0 0 100%;min-width:0;box-sizing:border-box;padding:0 2px 2px;container-type:inline-size;opacity:.25;transition:opacity .5s}.jqs .qsl.qon{opacity:1}
.jqs .slh{display:flex;align-items:flex-start;gap:14px;margin:0 0 14px}
.jqs .bn{flex:none;width:48px;height:48px;border-radius:16px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:.5px 0 0;font:800 21px/1 ${F};background:#efedf3;color:#8a86a0}
.jqs .qsl.ok .bn{background:var(--ok);color:#fff}.jqs .qsl.now .bn{background:var(--ac);color:#fff;box-shadow:0 8px 20px -10px var(--ac)}
.jqs .slt{min-width:0;flex:1}
.jqs .slh h4{margin:0 0 4px;font-size:22px;line-height:30px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-height:48px;letter-spacing:-.01em}.jqs .slh h4 .sn{font-weight:800}
.jqs .slh p{margin:0;color:var(--sub);font-size:14.5px;line-height:23px;word-break:keep-all}
.jqs .qsl .box{margin-top:0;border-radius:18px;padding:16px 18px;font-size:14.5px;line-height:22px}
.jqs .qsl .box.hm{grid-template-columns:minmax(0,1fr) minmax(260px,340px);gap:20px}
.jqs .qsl .box.hr .bxm{grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.jqs .qsl .mi{width:34px;height:34px;border-radius:10px}.jqs .qsl .mh{padding:10px 0}.jqs .qsl .ms{font-size:13px}.jqs .qsl .mq{font-size:14px}
.jqs .qsl .ck{width:26px;height:26px;border-radius:8px}.jqs .qsl .ck0{width:26px}
.jqs .qsl .qq,.jqs .qsl .wp{padding:4px 0 12px}.jqs .qsl .sw{font-size:13.5px;line-height:21px}.jqs .qsl .tip{font-size:13.5px;line-height:21px;padding:11px 14px}.jqs .qsl .nts{font-size:13px;line-height:20px}
.jqs .qsl .go{height:42px;padding:1.5px 22px 0;font-size:14.5px;margin-top:14px}
.jqs .qsl .qm figcaption{font-size:12.5px;line-height:18px}
.jqs .cbot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px}
.jqs .cbn{all:unset;cursor:pointer;height:36px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:1.5px 16px 0;border-radius:999px;font:700 13.5px/1 ${F};white-space:nowrap;background:#f1eff6;color:var(--tx);transition:background .2s,opacity .2s}
.jqs .p-un{cursor:pointer;border:0;margin:0;-webkit-appearance:none;appearance:none;background:transparent;box-shadow:inset 0 0 0 1px #cfcadd;color:var(--sub);letter-spacing:0}.jqs .p-un:hover{background:#efedf3;color:var(--tx)}.jqs .p-un:focus-visible{outline:2px solid var(--ac);outline-offset:2px}:root:not([data-theme="light"]) .jqs .p-un:hover{color:#1d1a2b}
.jqs button.bn svg{width:24px;height:24px;display:block}.jqs button.bn.bn{padding:0}.jqs button.bn{border:0;margin:0;cursor:pointer;-webkit-appearance:none;appearance:none;font-family:inherit;transition:filter .15s}.jqs button.bn:hover{filter:brightness(1.1)}.jqs button.bn:focus-visible{outline:2px solid var(--ac);outline-offset:3px}
.jqs .cbn:hover:not(:disabled){background:#e4e0ee}.jqs .cbn:disabled{opacity:.35;cursor:default}
.jqs .cpos{font-size:13px;color:var(--sub);font-weight:700}.jqs .cpos b{color:var(--tx);font-size:15px}
@container (max-width:620px){.jqs .qsl .box.hm{grid-template-columns:1fr}.jqs .qsl .box.hm .bxm{display:grid;grid-template-columns:1fr;max-width:420px}.jqs .qsl .box.hr .bxm{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))}}
.jqs .mnn{display:inline-flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}
.jqs .p-mb{height:18px;padding:1.5px 6px 0;font-size:10.5px;border-radius:6px;background:#e3f4f4;color:#16767a}
.jqs .hw-r{border-top:1px solid var(--ln)}
.jqs .hw-r .mat{all:unset;cursor:pointer;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;padding:8.25px 2px 7.75px;font-size:13.5px;line-height:20px;border-top:0;border-radius:10px;transition:background .2s}
.jqs .hw-r .mat:hover{background:rgba(120,110,160,.07)}
.jqs .hw-r .q{margin-left:auto;font-weight:800;white-space:nowrap}.jqs .hw-r .q small{color:var(--sub);font-weight:600}
.jqs .hw-r .stg{margin-left:auto;color:var(--sub);font-size:11.5px;font-weight:600;word-break:keep-all;line-height:15px;text-align:right}.jqs .hw-r .stg+.q{margin-left:6px}
.jqs .hw-r .har{flex:none;width:14px;height:14px;position:relative}.jqs .hw-r .har:before{content:"";position:absolute;left:3px;top:2px;width:6px;height:6px;border:solid var(--sub);border-width:0 2px 2px 0;transform:rotate(45deg);transition:transform .3s}
.jqs .hw-r.op .har:before{transform:translateY(3px) rotate(-135deg)}
.jqs .hx-w{display:grid;grid-template-rows:0fr;transition:grid-template-rows .32s cubic-bezier(.3,.8,.3,1)}.jqs .hw-r.op .hx-w{grid-template-rows:1fr}
.jqs .hx-i{overflow:hidden;min-height:0}.jqs .hw-r.op .hx-i{padding:0 0 8px 38px}
.jqs .hl{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;padding:3px 0;font-size:12.5px;line-height:19px;color:var(--sub)}.jqs .hl b{color:var(--tx)}
.jqs .hl .hx{font-size:11.5px;font-weight:700}.jqs .hl .hp{color:#7a5a00;font-weight:700}.jqs .hl .hp:before{content:"— ";color:var(--sub);font-weight:400}.jqs .hl .ht{word-break:keep-all}
.jqs .box{margin-top:8px;background:var(--in);border:1px solid var(--ln);border-radius:14px;padding:10px 12px;font-size:13px;line-height:20px}
.jqs .box.hm{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:14px;align-items:start}.jqs .bxt{min-width:0}
.jqs .bxm{display:flex;flex-direction:column;gap:10px;padding:2px 0}
.jqs .box.hr .bxm{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,210px));gap:12px;padding:12px 0 2px;margin-top:8px;border-top:1px solid var(--ln)}
.jqs .qm{margin:0;min-width:0}
.jqs .qmap{position:relative;aspect-ratio:1;border-radius:14px;overflow:hidden;background:#d9d2bd linear-gradient(110deg,#d9d2bd 30%,#e9e3d0 50%,#d9d2bd 70%) 0 0/250% 100%}
.jqs .qmap.ld{animation:jqsSh 1.4s linear infinite}@keyframes jqsSh{to{background-position:-150% 0}}
.jqs .qml img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}.jqs .qml img.ok{opacity:1}
.jqs .qml svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.jqs .qml text{font-weight:800;font-size:5px;paint-order:stroke;stroke:#fff;stroke-width:1.4px;stroke-linejoin:round;font-family:${F}}.jqs .qml text.ae{font-size:4.3px}
.jqs .qml .pu{transform-box:fill-box;transform-origin:center;animation:jqsPu 1.8s ease-out infinite}@keyframes jqsPu{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}
.jqs .mmsg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:12px;font-weight:650;color:#6b5a32;white-space:nowrap}
.jqs .qm figcaption{display:flex;flex-wrap:wrap;gap:1px 5px;padding:5px 2px 0;font-size:11.5px;line-height:16px;color:var(--sub)}.jqs .qm figcaption b{color:var(--tx)}
.jqs .mpb{all:unset;cursor:pointer;height:24px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;padding:.5px 10px 0;border-radius:999px;font:700 11.5px/1 ${F};white-space:nowrap;background:#fff1e3;color:#a3520f;flex:none}
.jqs .mpb:hover{background:#ffe6cc}.jqs .mpb.on{background:#efedf3;color:var(--sub)}.jqs .mpb:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jqs .mpw{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,220px));gap:10px;margin:8px 0 4px}
.jqs .qq,.jqs .wp{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 0 8px;border-bottom:1px solid var(--ln);margin-bottom:4px}
.jqs .xy{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:1px 7px 0;box-sizing:border-box;border-radius:6px;background:#f1eff6;color:var(--sub);font:700 11px/20px ${F};white-space:nowrap}
.jqs .mi{width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#ffe8a3,#e0a93a);flex:none;object-fit:cover}
.jqs img.mi{background:none}
.jqs .mt{display:flex;align-items:center;flex-wrap:wrap;gap:0 10px;border-top:1px solid var(--ln)}.jqs .bxt>.mt:first-of-type,.jqs .qq+.mt,.jqs .wp+.mt{border-top:0}
.jqs .mh{all:unset;display:flex;align-items:center;gap:10px;flex:1;min-width:0;box-sizing:border-box;padding:7px 0}.jqs button.mh{cursor:pointer}
.jqs button.mh:focus-visible{outline:2px solid var(--ac);outline-offset:2px;border-radius:8px}
.jqs .mnw{display:flex;align-items:baseline;flex-wrap:wrap;gap:1px 8px;min-width:0;flex:1}
.jqs .mn{font-weight:700}
.jqs .ms{font-size:12px;color:var(--sub);font-weight:600}
.jqs .mq{margin-left:auto;font-weight:800;color:var(--sub);font-size:12.5px;flex:none}
.jqs .ck{all:unset;cursor:pointer;flex:none;width:22px;height:22px;box-sizing:border-box;border-radius:7px;border:2px solid #cfc9de;background:var(--in);display:inline-flex;align-items:center;justify-content:center;color:#fff;transition:background .2s,border-color .2s,transform .12s}
.jqs .ck:hover{border-color:#a9a2c2}.jqs .ck:active{transform:scale(.92)}.jqs .ck:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jqs .ck path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .22s ease .05s}
.jqs .ck.on{background:#1fae6e;border-color:#1fae6e}.jqs .ck.on path{stroke-dashoffset:0}
.jqs .ck0{width:22px;flex:none}
.jqs .mt.ok .mn{color:var(--ok)}
.jqs .ar{color:var(--sub);width:14px;text-align:center;flex:none}
.jqs .mw{flex-basis:100%;padding:0 0 8px 70px;min-width:0}
.jqs .nts{margin-top:6px;font-size:12px;color:#7a5a00;line-height:19px;word-break:keep-all}.jqs .nts>div{padding:2px 0}
.jqs .src{display:flex;gap:8px;align-items:flex-start;padding:6px 0}.jqs .src .pl{margin-top:1px}
.jqs .src.none{display:block;color:var(--sub);font-size:13px;line-height:20px;padding:8px 0}
.jqs .sw{min-width:0;flex:1;font-size:12.5px;line-height:20px}.jqs .sw i{font-style:normal;color:var(--sub)}
.jqs .w1,.jqs .w2{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.jqs .w2{color:var(--sub)}.jqs .w2 b{color:var(--tx)}.jqs .w3{color:#7a5a00;word-break:keep-all}
.jqs .lost{display:flex;flex-direction:column;gap:4px;margin-top:10px;padding:10px 12px;border-radius:12px;background:#f1f4fb;font-size:13px;line-height:20px;word-break:keep-all}.jqs .lost .lh{font-weight:800}.jqs .lost .xy{margin-left:4px}.jqs .look .lkj{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.jqs .look .lkj .lj.lj{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;gap:0;border-radius:50%;background:var(--in);border:1px solid var(--ln);transition:transform .2s,box-shadow .2s,background .2s}.jqs .look .lkj .lj.lj:hover{transform:translateY(-2px)}.jqs .look .lkj .lj.lj.on{background:#1d1a2b;border-color:#1d1a2b;box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 45%,transparent)}.jqs .look .lkj .lji{width:32px;height:32px;margin:0}.jqs .look .lj{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:34px;padding:1px 12px 0 6px;box-sizing:border-box;border-radius:999px;background:var(--in);border:1px solid var(--ln);font:700 13px/1 inherit;line-height:34px;white-space:nowrap;transition:background .2s,border-color .2s}.jqs .look .lj:hover{border-color:#b9c1dc}.jqs .look .lj.on{background:#1d1a2b;color:#fff;border-color:#1d1a2b}.jqs .look .lj:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.jqs .look .lji{width:22px;height:22px;margin-top:-1.5px;object-fit:contain}.jqs .look .lkg{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}.jqs .look .lk{border:1px solid var(--ln);border-radius:16px;padding:12px;background:var(--in);display:flex;flex-direction:column;gap:10px}.jqs .look .lk.now{border-color:var(--ac);box-shadow:0 6px 16px -10px var(--ac)}.jqs .look .lkn{display:flex;align-items:center;gap:6px;font-weight:800;font-size:13.5px;white-space:nowrap;min-width:0}.jqs .look .lkn .nm{overflow:hidden;text-overflow:ellipsis}.jqs .look .lkn .bn{flex:none;width:24px;height:24px;font-size:12px}.jqs .look .lki{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}.jqs .look figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;max-width:100%}.jqs .look figure img{width:96px;height:96px;border-radius:14px;background:radial-gradient(circle at 50% 40%,#fff,#e9ecf5);box-shadow:inset 0 0 0 1px var(--ln)}.jqs .look figcaption{font-size:12.5px;font-weight:700;text-align:center;word-break:keep-all;max-width:150px}.jqs .look .lkr{display:flex;justify-content:center}.jqs .look .lkm{margin:12px 0 0;font-size:12px}.jqs .look .lkg:has(.wsf){grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}.jqs .look .lki:has(.wsf){flex-wrap:nowrap;align-items:flex-start}.jqs .look .wsf{flex:1 1 0;min-width:0}.jqs .look .wsf.sub{flex:0 0 38%}.jqs .look .wsb{position:relative;display:block;width:100%;aspect-ratio:3/4;border-radius:14px;overflow:hidden;background:#7a7a7a}.jqs .look .wsf img.ws{width:100%;height:100%;object-fit:cover;object-position:50% 35%;border-radius:0;background:none;box-shadow:none;display:block;transition:transform .35s ease}.jqs .look .wsb:hover img.ws{transform:scale(1.06)}.jqs .look .wsf img.wsi{position:absolute;left:8px;bottom:8px;width:34px;height:34px;border-radius:9px;box-shadow:0 2px 6px #0006;background:#2b2e3b}.jqs .look .wsf.sub img.wsi{width:26px;height:26px;left:6px;bottom:6px}.jqs .look .wsf figcaption{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jqs .lost{background:#2b2f3d}:root:not([data-theme="light"]) .jqs .look figure img{background:radial-gradient(circle at 50% 40%,#4a4f63,#2b2e3b)}}.jqs .fgo{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;box-sizing:border-box;height:36px;padding:0 14px 0 5px;margin-top:10px;border-radius:999px;background:linear-gradient(135deg,#3b6fe0,#6d55e0);color:#fff;font:800 13.5px/1 inherit;white-space:nowrap;box-shadow:0 6px 16px -8px #4b5bd8;transition:transform .15s,box-shadow .15s}.jqs .fgo .fi{flex:none;width:26px;height:26px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px;line-height:1;box-shadow:0 1px 3px rgba(0,0,0,.18)}.jqs .fgo .ft{display:inline-block;line-height:1;padding-top:2px}.jqs .fgo .fa{display:inline-block;font-size:16px;line-height:1;padding-bottom:1px;opacity:.9}.jqs .fgo:hover{transform:translateY(-1px);box-shadow:0 10px 20px -8px #4b5bd8}.jqs .fgo:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.jqs .dlh{font-weight:800;font-size:13.5px;margin:4px 0 6px}.jqs ol.dl{margin:0 0 4px;padding:0 0 0 22px;font-size:13.5px;line-height:1.5}.jqs ol.dl li{padding:3px 0;white-space:nowrap}.jqs ol.dl li::marker{font-weight:800;color:var(--sub,#6b6585)}.jqs ol.dl .rp{display:flex;flex-wrap:wrap;align-items:center;gap:6px;white-space:normal;word-break:keep-all;color:var(--sub,#6b6585);font-size:12.5px;margin:2px 0 6px}
.jqs .how{margin:12px 0 4px;padding:12px 14px 10px;border-radius:14px;background:rgba(124,92,255,.06);border:1px solid rgba(124,92,255,.16)}.jqs .how .hh{display:flex;align-items:center;gap:8px;font-size:13.5px;white-space:nowrap;margin-bottom:6px}.jqs .how .ht{display:inline-flex;align-items:center;height:22px;line-height:22px;padding:.5px 9px 0;box-sizing:border-box;border-radius:99px;background:rgba(124,92,255,.12);font-size:12px;font-weight:600;white-space:nowrap}.jqs .how ol{margin:0;padding-left:20px;display:grid;gap:5px}.jqs .how li{font-size:13.5px;line-height:1.6;word-break:keep-all}.jqs .how li::marker{color:#7c5cff;font-weight:700}.jqs .tip{word-break:keep-all;margin-top:10px;background:#fff8e6;border-radius:12px;padding:9px 12px;font-size:12.5px;color:#7a5a00;line-height:20px}
.jqs .bt{display:flex;gap:8px;flex-wrap:wrap}
.jqs .go,.jqs .more{all:unset;cursor:pointer;height:34px;display:inline-flex;align-items:center;justify-content:center;padding:1.5px 15px 0;box-sizing:border-box;border-radius:999px;font:700 13px/1 ${F};white-space:nowrap;margin-top:10px}
.jqs .go{background:#1d1a2b;color:#fff}.jqs .more{height:28px;padding:0 12px;font-size:12px;background:#f1eff6;color:var(--sub);margin-top:6px}
.jqs .sum h3,.jqs .need h3,.jqs .mtot h3{margin:0 0 8px;font-size:15px;line-height:22px}
.jqs .mat,.jqs .need .row,.jqs .mtot .row{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--ln);font-size:13.5px;line-height:20px}
.jqs .mat .q,.jqs .need .row b,.jqs .mtot .row b{margin-left:auto;font-weight:800;white-space:nowrap}.jqs .mat .q small{color:var(--sub);font-weight:600}
.jqs .mtot{margin-bottom:14px}.jqs .mtot h3 small{font-size:12px;color:var(--sub);font-weight:600;margin-left:6px}
.jqs .cur{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 10px}
.jqs .cu{display:inline-flex;align-items:center;gap:10px;min-height:36px;box-sizing:border-box;padding:0 14px;border-radius:12px;background:#fff4d6;color:#7a5a00;font-size:13px}.jqs .cu b{font-size:15px;color:#5c4300}
.jqs .tl{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));column-gap:20px;align-items:start}
.jqs .mtot .row small{color:var(--sub);font-size:11.5px;font-weight:600;min-width:0;word-break:keep-all;line-height:15px}
.jqs .lg{font-size:12px;line-height:18px;color:var(--sub);margin-top:8px;word-break:keep-all}
.jqs .mlist{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(100%,500px),1fr));align-items:start}
.jqs .mst.dn{padding:12px 18px;opacity:.6}
.jqs .msh{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.jqs .msh .sn{font-weight:800;font-size:15px;line-height:24px}
.jqs .jl{display:flex;flex-wrap:wrap;gap:4px;margin:10px 0 4px}.jqs .jl .ji{width:26px;height:26px;display:block}.jqs .jl .jic{width:26px;height:26px}
.jqs .mr{display:flex;gap:10px;align-items:flex-start;padding:12px 0 10px;border-top:1px solid var(--ln);font-size:13px;line-height:20px}.jqs .jl+.mr,.jqs .msh+.mr{border-top:0}
.jqs .mr.all{opacity:.55}.jqs .mr .mb{min-width:0;flex:1;display:flex;flex-direction:column;gap:5px;line-height:20px}
.jqs .mrh{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:24px}.jqs .mrh .mn{font-size:14px}
.jqs .calc{display:flex;flex-wrap:wrap;gap:2px 6px;color:var(--sub)}.jqs .calc b{color:var(--tx)}.jqs .calc .big,.jqs .cs .big{font-size:14.5px;color:var(--ac)}.jqs .calc .gt{color:var(--ok)}.jqs .calc .gt b{color:var(--ok)}
.jqs .get,.jqs .ex{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;min-height:24px}.jqs .exl{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px 6px}.jqs .or{color:var(--sub);font-size:12px}
.jqs .cs{display:flex;flex-wrap:wrap;gap:2px 14px;color:var(--sub)}.jqs .cs b{color:var(--tx)}.jqs .cp{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:0 6px}
.jqs .oth{font-size:12px;color:var(--sub);word-break:keep-all;line-height:19px}
.jqs .mtp{font-size:12px;color:#7a5a00;word-break:keep-all;line-height:19px}
.jqs .sc{overflow:auto}.jqs table{border-collapse:separate;border-spacing:0;width:100%;font-size:13px}
.jqs th,.jqs td{padding:7px 5px;text-align:center;border-bottom:1px solid var(--ln);white-space:nowrap}
.jqs th{font-size:11.5px;color:var(--sub);font-weight:700}.jqs td:first-child,.jqs th:first-child{text-align:left;position:sticky;left:0;background:var(--in);z-index:1}
.jqs .job{display:inline-flex;align-items:center;gap:6px}
.jqs .c{all:unset;cursor:pointer;width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font:800 12px/1 ${F};padding-top:0;box-sizing:border-box;background:#f1eff6;color:#b3afc4}
.jqs .c.ok{background:var(--ok);color:#fff}.jqs .c.now{background:var(--ac);color:#fff}.jqs .c:hover{outline:2px solid #c9c4da}
.jqs .legend{font-size:12.5px;line-height:20px;color:var(--sub);margin:10px 0 0;word-break:keep-all}
.jqs .jdi{width:26px;height:26px;display:block;flex:none;object-fit:contain;transform:translateY(1.5px)}
.jqs .cdots.lg{justify-content:safe center}
.jqs .rsh{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0 10px;padding:10px 0 6px}.jqs .rsh span{font-size:12.5px;color:var(--sub)}
.jqs .hw-r .mat.rs{cursor:default}.jqs .hw-r .mat.rs:hover{background:none}
.jqs .need .row.rs{align-items:flex-start}.jqs .need .row.rs b{margin-left:0}.jqs .rsn{min-width:0;flex:1}.jqs .rsv{display:flex;flex-wrap:wrap;gap:0 10px;color:var(--sub);font-size:12.5px}
.jqs .rst td{font-variant-numeric:tabular-nums;color:var(--sub)}.jqs .rst td.up{color:var(--tx);font-weight:700}.jqs .rst .rsi{min-width:20px;text-align:right;color:var(--sub);font-weight:700}
.jqs .calc.oj{align-items:center}.jqs .calc.oj .jdi{width:22px;height:22px}
.jqs.dt .tl .hw-r{min-width:0}
/* 폰: 전설도구 재료 이름은 길어서 단계 · 개수를 이름 아랫줄로 */
@media(max-width:520px){.jqs.dt .tl .mat{display:grid;grid-template-columns:24px minmax(0,1fr) auto 14px;gap:0 8px}.jqs.dt .tl .mat .mi{grid-row:1/3}.jqs.dt .tl .mnn{grid-column:2/4}.jqs.dt .tl .stg{grid-column:2;grid-row:2;margin:0;text-align:left;line-height:18px}.jqs.dt .tl .stg+.q{grid-column:3;grid-row:2;margin:0;line-height:18px}.jqs.dt .tl .har{grid-column:4;grid-row:1/3}
.jqs.dt .qsl .mh{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:0 8px}.jqs.dt .qsl .mh .mi{grid-area:1/1}.jqs.dt .qsl .mnw{grid-area:1/2/2/4}.jqs.dt .qsl .mh .mq{grid-area:1/3;align-self:end}.jqs.dt .qsl .mn{font-size:13.5px}.jqs.dt .qsl .ms{box-sizing:border-box;padding-right:58px}}
.jqs .tmj .lkj .lj.all{width:auto;padding:0 14px;font:700 13.5px/42px ${F};white-space:nowrap}
.jqs .tnt{margin-top:14px}.jqs .tnt h3{margin:0 0 6px;font-size:15px;line-height:22px}.jqs .tnt p{margin:4px 0 0;font-size:13px;line-height:21px;color:var(--sub);word-break:keep-all}
.jqs .ulc .tab small{white-space:nowrap}
.jqs .card.in.ui{display:grid;grid-template-columns:240px minmax(0,1fr);gap:18px;align-items:start}
.jqs .ubn{display:block;width:100%;height:auto;aspect-ratio:376/120;border-radius:14px;background:#2b2e3b;object-fit:cover}
.jqs .ui .ih{row-gap:6px}.jqs .ui .ab{white-space:pre-line}
.jqs .ugt{margin-top:12px;padding:12px 14px;border-radius:14px;background:var(--in);border:1px solid var(--ln);display:flex;flex-direction:column;gap:8px;font-size:13.5px;line-height:21px}
.jqs .ugt .hh{font-size:13.5px;white-space:nowrap}
.jqs .ug1{display:flex;align-items:center;gap:10px;word-break:keep-all}.jqs .ug1 .mi{width:32px;height:32px}
.jqs .ug2{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;line-height:20px;color:var(--sub)}.jqs .ug2 b{color:var(--tx)}
.jqs .ug3{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.jqs .ugs{font-size:12px;color:var(--sub)}
.jqs .ujr{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.jqs .uj{all:unset;cursor:pointer;width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;background:var(--in);border:1px solid var(--ln);transition:transform .2s,box-shadow .2s,background .2s}
.jqs .uj:hover{transform:translateY(-2px)}.jqs .uj.on{background:#1d1a2b;border-color:#1d1a2b;box-shadow:0 0 0 3px color-mix(in srgb,var(--ac) 45%,transparent)}.jqs .uj:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.jqs .uj .uji{width:32px;height:32px;display:block;object-fit:contain}.jqs .uj .jic{width:30px;height:30px}
.jqs .unone{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:0 0 14px;padding:8px 12px;border-radius:12px;background:rgba(120,110,160,.07);font-size:12.5px;color:var(--sub)}
.jqs .unj{display:inline-flex;flex-wrap:wrap;gap:4px}.jqs .unj .uni{width:24px;height:24px;display:block;opacity:.45;filter:grayscale(1)}.jqs .unj .jic{width:24px;height:24px;opacity:.45}
.jqs .ug{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.jqs .uc{border:1px solid var(--ln);border-radius:16px;padding:10px;background:var(--in);display:flex;flex-direction:column;gap:10px;min-width:0;scroll-margin:80px;transition:border-color .2s,box-shadow .2s}
.jqs .uc.on{border-color:var(--ac);box-shadow:0 0 0 2px var(--ac),0 8px 20px -12px var(--ac)}
.jqs .ucp{display:flex;gap:8px;align-items:flex-start}
.jqs .uf{margin:0;flex:1 1 0;min-width:0}.jqs .uf.sub{flex:0 0 38%}
.jqs .ub{position:relative;display:block;width:100%;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#7a7a7a}
.jqs .ub img.ws{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s ease}.jqs .ub:hover img.ws{transform:scale(1.06)}
.jqs .ub img.wsi{position:absolute;left:8px;bottom:8px;width:32px;height:32px;border-radius:8px;box-shadow:0 2px 6px #0006;background:#2b2e3b}.jqs .uf.sub img.wsi{width:24px;height:24px;left:5px;bottom:5px;border-radius:6px}
.jqs .uf.ic .ub{display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#fff,#e9ecf5)}.jqs .uf.ic img.wic{width:64px;height:64px;border-radius:12px}
.jqs .ucb{display:flex;flex-direction:column;gap:3px;min-width:0}
.jqs .ucj{display:flex;align-items:center;gap:6px;font-weight:800;font-size:13.5px;line-height:22px;white-space:nowrap}.jqs .ucj .uji{width:22px;height:22px;object-fit:contain;flex:none}.jqs .ucj .jic{width:22px;height:22px;font-size:10.5px}.jqs .ucj .pl{margin-left:auto}.jqs .ucj .pl.pl{padding-top:0}
.jqs .ucn{font-size:13px;font-weight:700;line-height:20px;overflow:hidden;text-overflow:ellipsis}
.jqs .ulm{margin:12px 0 0;font-size:12px;line-height:18px;color:var(--sub);word-break:keep-all}
@media(max-width:640px){.jqs .card.in.ui{grid-template-columns:1fr}.jqs .ubn{max-width:376px}}
@media(max-width:520px){.jqs .ug{grid-template-columns:1fr;gap:10px}.jqs .uc{display:grid;grid-template-columns:112px minmax(0,1fr);align-items:center;gap:12px}.jqs .ucp{flex-direction:column;gap:6px}.jqs .uf,.jqs .uf.sub{flex:none;width:100%}.jqs .uf.sub{width:56px}.jqs .ujr{gap:6px}.jqs .uj{width:40px;height:40px}.jqs .uj .uji{width:28px;height:28px}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jqs .uj.on{background:#eceaf3;border-color:#eceaf3}:root:not([data-theme="light"]) .jqs .unone{background:rgba(255,255,255,.05)}:root:not([data-theme="light"]) .jqs .uf.ic .ub{background:radial-gradient(circle at 50% 40%,#4a4f63,#2b2e3b)}}
@media(prefers-reduced-motion:reduce){.jqs .uj,.jqs .uc,.jqs .ub img.ws{transition:none}}
@media(prefers-reduced-motion:reduce){.jqs .ctr,.jqs .cvp,.jqs .qsl,.jqs .ring,.jqs .hx-w,.jqs .hw-r .har:before,.jqs .cd,.jqs .vw .ind,.jqs .vw button,.jqs .ck,.jqs .ck path,.jqs .qml img{transition:none}.jqs .qml .pu,.jqs .qmap.ld{animation:none}}
@media(max-width:900px){.jqs .A,.jqs .B{grid-template-columns:1fr}.jqs h1{font-size:32px}}
@media(max-width:640px){.jqs .box.hm,.jqs .card.in.hm{grid-template-columns:1fr}.jqs .bxm,.jqs .box.hr .bxm{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr))}.jqs .card.in .im{max-width:200px}.jqs .ms{flex-basis:100%}}
@media(max-width:520px){.jqs{padding-left:12px;padding-right:12px}.jqs .card{padding:14px}.jqs .cards{grid-template-columns:repeat(auto-fit,minmax(54px,1fr))}.jqs .box{padding:8px 9px}.jqs .mt,.jqs .mh{gap:0 7px}.jqs .mi{width:24px;height:24px;border-radius:7px}.jqs .ar{display:none}.jqs .mw{padding-left:0}.jqs .vw{display:flex}.jqs .vw button{flex:1;padding:1.5px 8px 0}@media(min-resolution:1.9dppx){.jqs .vw button{padding-top:.5px}}.jqs .mpw{grid-template-columns:1fr 1fr}.jqs .tl{grid-template-columns:1fr}
.jqs .cnav{gap:6px}.jqs .cav{width:38px;height:38px}.jqs .cd{width:30px;height:30px;font-size:12px;padding-top:1px;line-height:30px;padding-bottom:0}.jqs .cdots{justify-content:flex-start;gap:5px}
.jqs .slh{gap:10px;margin-bottom:12px}.jqs .bn{width:40px;height:40px;border-radius:13px;font-size:18px;padding:.5px 0 0}.jqs .slh h4{font-size:18px;line-height:26px;min-height:40px}.jqs .slh p{font-size:13.5px;line-height:21px}
.jqs .qsl .box{padding:12px 12px;font-size:13.5px;line-height:21px}.jqs .qsl .mi{width:28px;height:28px;border-radius:8px}.jqs .qsl .mh{padding:8px 0}.jqs .qsl .go{height:40px;padding:1.5px 18px 0}@media(min-resolution:1.9dppx){.jqs .qsl .go{padding-top:.25px}}.jqs .hw-r.op .hx-i{padding-left:34px}}
@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .jqs-host{--bg:#17151f;--card:rgba(32,30,42,.88);--ln:rgba(255,255,255,.09);--tx:#eceaf3;--sub:#a09cb0;--in:#25232f}
:root:not([data-theme="light"]) .jqs .tab.on,:root:not([data-theme="light"]) .jqs .go,:root:not([data-theme="light"]) .jqs .vw .ind{background:#eceaf3;color:#1d1a2b}:root:not([data-theme="light"]) .jqs .vw button.on{color:#1d1a2b}
:root:not([data-theme="light"]) .jqs .xy,:root:not([data-theme="light"]) .jqs .more,:root:not([data-theme="light"]) .jqs .c,:root:not([data-theme="light"]) .jqs .seg i,:root:not([data-theme="light"]) .jqs .cd,:root:not([data-theme="light"]) .jqs .bn,:root:not([data-theme="light"]) .jqs .cbn{background:#34313f}
:root:not([data-theme="light"]) .jqs .cd.ok{background:#1f3a29;color:#7fd296}:root:not([data-theme="light"]) .jqs .cd.now{background:#26304f;color:#9db4ff}
:root:not([data-theme="light"]) .jqs .cd.on{background:#eceaf3;color:#1d1a2b;box-shadow:0 0 0 3px var(--in),0 0 0 5px #eceaf3}:root:not([data-theme="light"]) .jqs .cd.on.ok{background:var(--ok);color:#fff;box-shadow:0 0 0 3px var(--in),0 0 0 5px var(--ok)}:root:not([data-theme="light"]) .jqs .cd.on.now{background:var(--ac);color:#fff;box-shadow:0 0 0 3px var(--in),0 0 0 5px var(--ac)}
:root:not([data-theme="light"]) .jqs .cav:hover:not(:disabled){background:#eceaf3;color:#1d1a2b;border-color:#eceaf3}:root:not([data-theme="light"]) .jqs .cbn:hover:not(:disabled){background:#403c4e}
:root:not([data-theme="light"]) .jqs .ring{--rt:#34313f}:root:not([data-theme="light"]) .jqs .r-t{--rc:#5b8cf0}:root:not([data-theme="light"]) .jqs .r-h{--rc:#43b871}:root:not([data-theme="light"]) .jqs .r-d{--rc:#e46262}
:root:not([data-theme="light"]) .jqs .p-mb{background:#173b3d;color:#7fd6d8}:root:not([data-theme="light"]) .jqs .hl .hp{color:#f0d79a}:root:not([data-theme="light"]) .jqs .hw-r .mat:hover{background:rgba(255,255,255,.05)}
:root:not([data-theme="light"]) .jqs .ck{border-color:#55506a}:root:not([data-theme="light"]) .jqs .ck.on{border-color:#1fae6e}
:root:not([data-theme="light"]) .jqs .mpb{background:#3d2c1c;color:#f3b77a}:root:not([data-theme="light"]) .jqs .mpb.on{background:#34313f;color:var(--sub)}
:root:not([data-theme="light"]) .jqs .cu{background:#3a3120;color:#f0d79a}:root:not([data-theme="light"]) .jqs .cu b{color:#ffe6a8}
:root:not([data-theme="light"]) .jqs .tip{background:#3a3120;color:#f0d79a}:root:not([data-theme="light"]) .jqs .w3,:root:not([data-theme="light"]) .jqs .nts,:root:not([data-theme="light"]) .jqs .mtp{color:#f0d79a}:root:not([data-theme="light"]) .jqs .calc .big,:root:not([data-theme="light"]) .jqs .cs .big{color:#9db4ff}}
`;
  let css = null;
  function mount(el) {
    let goRelic = false;
    try { const g = sessionStorage.getItem('jamkeon.quest.go'); if (g) { sessionStorage.removeItem('jamkeon.quest.go'); curSer = g; goRelic = true; } } catch (e) {}
    host = el; S = load(); if (goRelic) { S.tab = 'relic'; S.view = 'step'; } // 강의 · 특수필드에서 「내 무기」로 오면 마지막에 보던 탭 말고 고대무기를 엶
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.appendChild(css); }
    el.innerHTML = '<div class="jb-in jqs-root"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick);
    root.addEventListener('touchstart', onTS, { passive: true }); root.addEventListener('touchmove', onTM, { passive: true });
    root.addEventListener('touchend', onTE); root.addEventListener('touchcancel', () => { swipe = null; const c = root && root.querySelector('.car'); if (c) carGo(+c.dataset.i); });
    addEventListener('keydown', onKey);
    addEventListener('resize', onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
    atTribe(); draw();
    openAt(); data().then(() => { draw(); pull(); openAt(); }).catch(e => { root.innerHTML = `<div class="jqs"><div class="card"><div class="src none">${esc(e.message)} — 새로고침 해 주세요.</div></div></div>`; });
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  // 고대무기 · 전설도구 · 절 무기만 여기서 끝냄 · 나머지 탭은 그 탭 파일이 이어서 엶
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab === 'tribe' || !root) return; if (o.tab && o.tab !== S.tab) { S.tab = o.tab; save(); draw(); } if (S.tab !== o.tab) { window.JamOpenAt = null; return; }
    if (S.tab === 'relic' && D) { window.JamOpenAt = null; if (o.ser && D.series.some(x => x.key === o.ser)) { curSer = S.ser = o.ser; S.view = 'step'; S.job = ''; S.open = {}; save(); } draw(); }
    if (S.tab === 'tool' && TD) { window.JamOpenAt = null; if (o.ser && TD.series.some(x => x.key === o.ser)) { curTool = o.ser; S.tview = 'step'; S.open = {}; save(); } draw(); }
    if (S.tab === 'ult') { window.JamOpenAt = null; if (o.ult) { curUlt = o.ult; ultJob = ''; } draw(); }
  }
  addEventListener('jam:openat', openAt);
  function unmount() { xUnmount(); if (saveT) { clearTimeout(saveT); push(); } clearTimeout(ckT); removeEventListener('resize', onResize); removeEventListener('keydown', onKey); if (carRO) { carRO.disconnect(); carRO = null; } shown = null; host = null; root = null; }
  // 다른 화면에서 우호부족으로 바로 오기: 탭만 열어 주고, 어느 부족인지는 tribe.js 가 읽고 비움
  function atTribe() { const a = window.JamOpenAt; if (!a || a.k !== 'quest' || a.tab !== 'tribe' || !can('quest.tribe') || S.tab === 'tribe') return false; S.tab = 'tribe'; save(); return true; }
  addEventListener('jam:openat', () => { if (root && root.isConnected && atTribe()) draw(); });
  window.JamQuest = { mount, unmount };
})();
