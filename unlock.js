/* unlock.js — 🔓 콘텐츠 해금 정리 (노선도 · 거꾸로 길찾기 · 목록)
 *
 * 데이터: data/unlock/unlock.json (tools/unlock-build.js 가 한국 서버 게임 데이터로 만듦)
 *   X 확장팩 이름[] · T {콘텐츠 종류: 이름} · P 장소 이름[] · N NPC 이름[]
 *   D [CFC 번호, 이름, 묶음(0 던전 · 1 토벌전 · 2 레이드 · 3 연합 레이드 · 4 절 · 5 그 외), 종류, 레벨, 템렙, 해금 퀘스트, 아이콘, 확장팩, 정렬]
 *   Q {퀘스트: [이름, 레벨, 확장팩, NPC 칸, 장소 칸, x, y, [앞 퀘스트...], 지역 칸, 메인 퀘스트(1/0), 깊이, (2 = 앞 퀘스트 중 하나만)]}
 *   퀘스트 번호 900000 이상 = 퀘스트가 아니라 「떠돌이 시인에게 말 걸기」 같은 여는 방법 · K {퀘스트: 도움말} · H {CFC 번호: 해금 퀘스트가 없는 까닭}
 *   U {해금 퀘스트: [바로 앞 해금 퀘스트...]} · R {퀘스트: [먼저 깨야 하는 임무(CFC 번호)...]}
 *
 * 화면
 *   노선도: 확장팩마다 묶음(토벌전 · 레이드 · 연합 레이드 · 절 · 던전 · 그 외)이 한 줄. 역 = 해금 퀘스트 하나(그 퀘스트로 열리는 임무들).
 *     줄 안의 앞뒤는 U 를 거슬러 올라가 같은 줄에서 처음 만나는 역으로 정함 (데이터에 없는 순서는 그리지 않음).
 *     앞뒤가 없는 역은 「따로 열리는 곳」, 해금 퀘스트가 없는 임무는 「순서 정보 없음」 상자에 따로.
 *   거꾸로 길찾기: 임무를 고르면 그 해금 퀘스트에서 앞 퀘스트를 거슬러 올라가 1번부터 할 순서로 보여 줌. 메인 퀘스트는 한 줄로 접음.
 *   목록: 예전 화면 그대로.
 *
 * ── 붙이는 법 ──
 *   window.JamUnlock.mount(el, ctx) — ctx 는 없어도 됨 ({ toast, dataUrl } 를 주면 씀)
 *   window.JamUnlock.unmount()
 *
 *   가는 길: 「지금 할 것」 한 단계만 크게(지도 · 가장 가까운 에테라이트), 나머지는 줄로. 지도 자료 data/unlock/maps.json (tools/unlock-map.py)
 * 해금함 체크: localStorage 'jamkeon.unlock' 에만 저장 ({번호: 체크한 때} · 'q퀘스트' = 가는 길에서 여기까지 했다고 표시한 단계) · 계정 저장 · 권한은 나중에 붙임
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex&format=png`; };
  const KEY = 'jamkeon.unlock';
  const GRP = ['던전', '토벌전', '레이드', '연합 레이드', '절', '그 외'];
  const XS = ['신생', '창천', '홍련', '칠흑', '효월', '황금'];
  const LORD = [1, 2, 3, 4, 0, 5];                                        // 노선도에서 줄 순서
  const LCOL = [['#2f7de1', '#c9defa'], ['#e0563a', '#f8d3ca'], ['#7a4fe0', '#ddd2fa'], ['#0e9a8b', '#bfe9e3'], ['#b7791f', '#f0dfbf'], ['#667085', '#d8dce5']]; // 묶음별 [선 색, 아직 안 지난 선 색]
  const CHUNK = 120;
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  let host = null, root = null, body = null, C = {}, D = null, dP = null, dErr = null, io = null, qT = 0, gT = 0, saveErr = false;
  let MP = null, mP = null;
  let S = { view: 'map', mx: -1, x: -1, g: -1, todo: false, q: '', open: 0, sel: null, route: 0, hl: false, fold: {}, nq: {}, gq: '', gi: 0, past: false };
  let done = {}, items = [], shown = 0;

  /* ---------- 데이터 ---------- */
  function load() {
    if (D) return Promise.resolve(D);
    return dP || (dP = fetch(C.dataUrl || './data/unlock/unlock.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; dErr = null; index(); return j; }, e => { dErr = e; dP = null; throw e; }));
  }
  function loadMaps() { if (MP || mP) return; mP = fetch('./data/unlock/maps.json?v=' + VER).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { MP = j; if (S.route) drawRoute(); }).catch(() => { mP = null; }); } // 못 받으면 지도만 빼고 보여 줌
  // 검색용 글자 (임무 이름 · 퀘스트 이름 · NPC · 장소 · 종류) + 노선도용 찾아보기
  let HAY = null, byId = null, byQ = null, U = {}, R = {}, KN = {}, HN = {}, kids = null, LN = {}, PS = null, GO = null;
  function index() {
    HAY = new Map(); byId = new Map(); byQ = new Map(); LN = {}; PS = null; GO = null;
    U = D.U || {}; R = D.R || {}; KN = D.K || {}; HN = D.H || {};
    D.D.forEach(d => {
      const q = d[6] && D.Q[d[6]];
      HAY.set(d[0], [d[1], D.T[d[3]] || '', q ? q[0] : '', q && q[3] >= 0 ? D.N[q[3]] : '', q && q[4] >= 0 ? D.P[q[4]] : '', q && q[8] >= 0 ? D.P[q[8]] : ''].join(' ').toLowerCase());
      byId.set(d[0], d);
      if (q) { if (!byQ.has(d[6])) byQ.set(d[6], []); byQ.get(d[6]).push(d); }
    });
    kids = new Map();
    Object.keys(U).forEach(q => U[q].forEach(a => { if (!kids.has(a)) kids.set(a, []); kids.get(a).push(+q); }));
  }
  const isDone = id => !!done[id];
  function setDone(id, on) {
    if (on) done[id] = Date.now(); else delete done[id];
    PS = null; saveErr = !wr(KEY, done);
    if (saveErr && C.toast) C.toast('브라우저 저장 공간이 꽉 차서 저장하지 못했어요');
    return !saveErr;
  }

  /* ---------- 노선: 줄 하나(확장팩 × 묶음)의 역과 앞뒤 ---------- */
  function line(x, g) {
    const k = x + '.' + g; if (LN[k]) return LN[k];
    const ds = D.D.filter(d => d[8] === x && d[2] === g), stM = new Map(), noq = [];
    ds.forEach(d => {
      if (d[6] && D.Q[d[6]]) { let s = stM.get(d[6]); if (!s) stM.set(d[6], s = { q: d[6], x, g, ds: [], par: [], ko: [], pp: null, dep: D.Q[d[6]][10] || 0, lv: -1, h: -1, tf: [] }); s.ds.push(d); }
      else noq.push(d);
    });
    const all = [...stM.values()];
    // 같은 줄에서 바로 앞 역: U 를 거슬러 올라가다 이 줄의 역을 만나면 멈춤
    all.forEach(s => {
      const out = new Set(), seen = new Set(), qu = (U[s.q] || []).slice();
      while (qu.length) { const a = qu.shift(); if (seen.has(a) || a === s.q) continue; seen.add(a); if (stM.has(a)) out.add(a); else qu.push(...(U[a] || [])); }
      s.par = [...out].map(a => stM.get(a));
      s.tf = [...new Set((byQ.get(s.q) || []).map(d => d[2]))].filter(o => o !== g);
    });
    // 다른 앞 역을 거쳐서도 닿는 앞 역은 뺌 (가까운 것만)
    const anc = new Map();
    const ancOf = s => { if (anc.has(s)) return anc.get(s); const o = new Set(); anc.set(s, o); s.par.forEach(p => { o.add(p); ancOf(p).forEach(a => o.add(a)); }); o.delete(s); return o; };
    all.forEach(s => { s.par = s.par.filter(a => !s.par.some(b => b !== a && ancOf(b).has(a))); });
    const lvOf = s => { if (s.lv >= 0) return s.lv; s.lv = 0; let m = 0; s.par.forEach(p => { m = Math.max(m, lvOf(p) + 1); }); return (s.lv = m); };
    all.forEach(lvOf);
    const ord = (a, b) => a.dep - b.dep || a.ds[0][9] - b.ds[0][9] || a.q - b.q;
    all.forEach(s => { if (s.par.length) { s.pp = s.par.slice().sort((a, b) => b.lv - a.lv || b.dep - a.dep)[0]; s.pp.ko.push(s); } });
    const hOf = s => { if (s.h >= 0) return s.h; s.h = 0; let m = 0; s.ko.forEach(c => { m = Math.max(m, hOf(c) + 1); }); return (s.h = m); };
    all.forEach(hOf);
    // 가장 긴 가지가 본선(같은 줄로 이어짐 · 길이가 같으면 메인 퀘스트 쪽), 나머지는 갈라져 나감
    all.forEach(s => { s.ko.sort(ord); if (s.ko.length > 1) { const t = s.ko.slice().sort((a, b) => b.h - a.h || (D.Q[b.q][9] || 0) - (D.Q[a.q][9] || 0) || ord(a, b))[0]; s.ko = [t, ...s.ko.filter(c => c !== t)]; } });
    const roots = all.filter(s => !s.pp).sort(ord), iso = roots.filter(s => !s.ko.length), tr = roots.filter(s => s.ko.length), tree = [];
    // 넓은 화면: 왼쪽 → 오른쪽 (칸 = 앞 역 다음 칸 · 본선은 같은 줄 · 갈라진 가지는 그 칸들이 비어 있는 가장 윗줄)
    const low = [];                                                    // 칸마다 지금까지 쓴 가장 아랫줄
    const free = (c, n) => { let m = -1; for (let i = c; i <= c + n; i++) if (low[i] != null && low[i] > m) m = low[i]; return m + 1; };
    const put = (s, c, r) => {
      s.c = c; s.r = r; low[c] = r; tree.push(s);
      if (s.ko[0]) put(s.ko[0], c + 1, r);
      s.ko.slice(1).forEach(ch => { const rr = free(c, ch.h + 1); low[c] = rr; put(ch, c + 1, rr); });
    };
    tr.forEach(rt => put(rt, 0, free(0, rt.h)));
    // 좁은 화면: 위 → 아래 (갈라진 가지를 먼저 한 칸 들여 쓰고, 본선은 그 아래로 이어짐)
    let mr = 0, tk = 1;
    const putM = (s, t) => { s.mr = mr++; s.mt = t; if (t + 1 > tk) tk = t + 1; s.ko.slice(1).forEach(ch => putM(ch, t + 1)); if (s.ko[0]) putM(s.ko[0], t); };
    tr.forEach(rt => putM(rt, 0));
    return (LN[k] = { x, g, k, ds, stM, noq, iso, tree, tk, n: ds.length });
  }
  // 지나온 퀘스트: 체크한 임무의 해금 퀘스트 + 그 앞 해금 퀘스트 전부 (뒤 역을 열었으면 앞 역은 지나온 것)
  function passed() {
    if (PS) return PS;
    const P = new Set(), st = [];
    byQ.forEach((ds, q) => { if (ds.some(d => done[d[0]])) st.push(q); });
    while (st.length) { const q = st.pop(); if (P.has(q)) continue; P.add(q); (U[q] || []).forEach(a => st.push(a)); }
    return (PS = P);
  }
  const stOf = q => { const ds = byQ.get(q); return ds && ds.length ? line(ds[0][8], ds[0][2]).stM.get(q) : null; };
  const stName = s => s.ds[0][1];

  /* ---------- 노선도 그리기 ---------- */
  const lcss = g => `--lc:${LCOL[g][0]};--lcl:${LCOL[g][1]}`;
  function stState(s, P) {
    const on = s.ds.every(d => done[d[0]]), some = s.ds.some(d => done[d[0]]), ps = P.has(s.q);
    return { on, some, ps, nx: !ps && s.par.every(p => P.has(p.q)) };
  }
  const selIs = (s) => !!(S.sel && S.sel.q === s.q && S.sel.g === s.g);
  function stLabel(s, st) { return `${s.ds.length > 1 ? `${stName(s)} 외 ${s.ds.length - 1}곳` : stName(s)} · ${st.on ? '해금함' : st.ps ? '지나온 곳' : st.nx ? '다음에 할 수 있는 곳' : '아직'}`; }
  function stCell(s, P, H) {
    const st = stState(s, P), sel = selIs(s);
    const cls = `ust${st.on ? ' on' : st.some ? ' pt' : st.ps ? ' ps' : ''}${st.nx ? ' nx' : ''}${s.tf.length || s.ko.length > 1 ? ' tf' : ''}${s.ko.length > 1 ? ' br' : ''}${sel ? ' sel' : ''}${H && !H.has(s.q) ? ' dim' : ''}`;
    let e = '';
    if (s.pp) e += `<i class="ei${st.ps ? ' on' : ''}"></i><i class="em${st.ps ? ' on' : ''}${s.mt === s.pp.mt ? ' em0' : ''}" style="--dr:${s.mr - s.pp.mr};--dt:${s.mt - s.pp.mt}"></i>`;
    else if (U[s.q]) e += '<i class="ei rt"></i>';
    s.ko.forEach((ch, i) => { const cp = P.has(ch.q); e += i ? `<i class="eb${cp ? ' on' : ''}" style="--dr:${ch.r - s.r}"></i>` : `<i class="eo${cp ? ' on' : ''}"></i>`; });
    const tf = s.tf.map(o => `<i class="utf" style="background:${LCOL[o][0]}" title="${GRP[o]} 줄에도 있어요"></i>`).join('');
    return `<div class="${cls}" style="--r:${s.r + 1};--c:${s.c + 1};--mr:${s.mr + 1};--mt:${s.mt + 1}">${e}<button type="button" class="usb" data-ust="${s.g}.${s.q}" aria-pressed="${sel}" aria-label="${esc(stLabel(s, st))}"><i class="udot"></i><span class="ulb"><b class="usn">${esc(stName(s))}</b>${s.ds.length > 1 ? `<span class="upl un">+${s.ds.length - 1}</span>` : ''}${tf}${st.nx ? '<span class="upl unx">다음</span>' : ''}</span></button></div>`;
  }
  function stChip(s, P, H) {
    const st = stState(s, P), sel = selIs(s);
    return `<button type="button" class="uchp${st.on ? ' on' : st.some ? ' pt' : st.ps ? ' ps' : ''}${st.nx ? ' nx' : ''}${sel ? ' sel' : ''}${H && !H.has(s.q) ? ' dim' : ''}" data-ust="${s.g}.${s.q}" aria-pressed="${sel}" aria-label="${esc(stLabel(s, st))}"><i class="udot"></i><span class="uct">${esc(stName(s))}</span>${s.ds.length > 1 ? `<span class="uco">+${s.ds.length - 1}</span>` : ''}</button>`;
  }
  function noqChip(d, H) {
    const on = isDone(d[0]), sel = !!(S.sel && !S.sel.q && S.sel.id === d[0]);
    return `<button type="button" class="uchp nq${on ? ' on' : ''}${sel ? ' sel' : ''}${H && !(S.route === d[0]) ? ' dim' : ''}" data-ucid="${d[0]}" aria-pressed="${sel}" aria-label="${esc(d[1])} · ${on ? '해금함' : '아직'}"><i class="udot"></i><span class="uct">${esc(d[1])}</span></button>`;
  }
  function lineHtml(L, P, H) {
    const fold = S.fold[L.k] != null ? S.fold[L.k] : L.g === 5, m = L.ds.filter(d => done[d[0]]).length, nst = L.tree.length + L.iso.length;
    let h = `<section class="uln${fold ? ' ufd' : ''}" style="${lcss(L.g)}" data-uln="${L.k}"><button type="button" class="ulh" data-ufold="${L.k}" aria-expanded="${!fold}"><span class="ull">${GRP[L.g]} 줄</span><span class="ucnt">${m}/${L.n}</span><span class="uls">역 ${nst}개${L.noq.length ? ` · 순서 정보 없음 ${L.noq.length}곳` : ''}</span><span class="usp"></span><span class="ulmo">옆으로 넘겨 보세요 →</span><span class="ulf">${fold ? '펼치기' : '접기'}</span></button>`;
    if (!fold) {
      if (L.tree.length) h += `<div class="usc" data-usc="${L.k}"><div class="ugd" style="--tk:${L.tk}">${L.tree.map(s => stCell(s, P, H)).join('')}</div></div>`;
      if (L.iso.length) h += `<div class="ubx"><div class="ubh"><b>따로 열리는 곳</b><span>이 줄의 다른 곳과 앞뒤 순서가 없어요</span></div><div class="ucs">${L.iso.map(s => stChip(s, P, H)).join('')}</div></div>`;
      if (L.noq.length) {
        const op = S.nq[L.k] != null ? S.nq[L.k] : L.noq.length <= 16;
        h += `<div class="ubx unq"><div class="ubh"><b>순서 정보 없음</b><span>게임 데이터에 해금 퀘스트가 없어서 순서를 알 수 없어요</span>${L.noq.length > 16 ? `<button type="button" class="ufp usm" data-unq="${L.k}" aria-expanded="${op}">${op ? '접기' : `${L.noq.length}곳 펼치기`}</button>` : ''}</div>${op ? `<div class="ucs">${L.noq.map(d => noqChip(d, H)).join('')}</div>` : ''}</div>`;
      }
    }
    return h + '</section>';
  }
  function hlSet() { // 길찾기 강조: 목적지 해금 퀘스트 + 그 앞 해금 퀘스트 전부
    const d = byId.get(S.route), H = new Set(); if (!d) return null;
    const st = d[6] && D.Q[d[6]] ? [d[6]] : [];
    while (st.length) { const q = st.pop(); if (H.has(q)) continue; H.add(q); (U[q] || []).forEach(a => st.push(a)); }
    return H;
  }
  function mapHtml() {
    const x = S.mx, P = passed(), H = S.hl && S.route ? hlSet() : null, rd0 = H && byId.get(S.route);
    const chips = D.X.map((t, i) => `<button type="button" class="ufp${x === i ? ' uon' : ''}" data-umx="${i}" aria-pressed="${x === i}">${esc(XS[i] || t)}<span class="un2">${D.D.filter(d => d[8] === i).length}</span></button>`).join('');
    const lines = LORD.map(g => line(x, g)).filter(L => L.n).map(L => lineHtml(L, P, H)).join('');
    return `<div class="ufl" role="group" aria-label="확장팩">${chips}</div>
      <div class="ulg" aria-hidden="true"><span><i class="udot lg on"></i>해금함</span><span><i class="udot lg ps"></i>지나온 곳</span><span><i class="udot lg"></i>아직</span><span><i class="udot lg nx"></i>다음에 할 수 있는 곳</span><span><i class="udot lg tf"></i>갈림 · 환승역</span><span class="ulgh">역을 누르면 해금 퀘스트 · 시작 NPC · 장소가 나와요</span></div>
      ${H ? `<div class="uhb"><span class="uhbt">「${esc(rd0[1])}」까지 가는 길만 진하게 보여 드리고 있어요</span><button type="button" class="ufp usm" data-uhl="0">모두 보기</button></div>` : ''}
      <div class="umap${S.sel ? ' uop' : ''}"><div class="uml">${lines || '<div class="uem">이 확장팩에는 임무가 없어요</div>'}</div><aside class="uas${S.sel ? ' uop' : ''}" data-uas aria-live="polite">${asideHtml()}</aside></div>`;
  }

  /* ---------- 상세 (역을 눌렀을 때 옆 · 폰은 아래 시트) ---------- */
  const pill = (t, cls) => `<span class="upl ${cls || ''}">${t}</span>`;
  function where(q) {
    if (!q) return '';
    const o = [];
    if (q[3] >= 0) o.push(`<b>${esc(D.N[q[3]])}</b>`);
    if (q[4] >= 0) o.push(`${esc(D.P[q[4]])}${q[5] ? ` <span class="ucd">( ${q[5].toFixed(1)} , ${q[6].toFixed(1)} )</span>` : ''}`);
    else if (q[8] >= 0) o.push(esc(D.P[q[8]]));
    return o.join(' · ');
  }
  function chain(qid) {
    const L = []; let id = qid, more = false; const seen = new Set();
    while (id && !seen.has(id)) { seen.add(id); const q = D.Q[id]; if (!q) { more = true; break; } L.push([id, q]); id = q[7][0]; }
    return { L: L.reverse(), more };
  }
  function questInfo(qid) { // 해금 퀘스트 · 시작 NPC · 장소 · 지역 · 함께 필요 · 앞 퀘스트 (목록과 노선도 상세가 같이 씀)
    const q = D.Q[qid], { L, more } = chain(qid);
    const pre = L.slice(0, -1), extra = q[7].slice(1).filter(p => D.Q[p]), any = q[11] === 2, need = (R[qid] || []).map(c => byId.get(c)).filter(Boolean);
    const ch = `${more ? '<li class="umo">앞에 퀘스트가 더 있어요</li>' : ''}${pre.map(([id, p]) => `<li><span class="upl un">Lv ${p[1]}</span><span class="ucn">${esc(p[0])}</span></li>`).join('')}<li class="ucur"><span class="upl un">Lv ${q[1]}</span><span class="ucn">${esc(q[0])}</span></li>`;
    const tk = qid >= TALK; // 퀘스트가 아니라 말을 걸어 여는 곳
    return `<dl><dt>${tk ? '여는 방법' : '해금 퀘스트'}</dt><dd><b>${esc(q[0])}</b> ${pill('Lv ' + q[1], 'un')} ${pill(esc(XS[q[2]] || D.X[q[2]] || ''), 'ux')}${q[9] ? ' ' + pill('메인 퀘스트', 'um') : ''}</dd>
      ${q[3] >= 0 && !tk ? `<dt>시작 NPC</dt><dd>${esc(D.N[q[3]])}</dd>` : ''}
      ${q[4] >= 0 ? `<dt>장소</dt><dd>${esc(D.P[q[4]])}${q[5] ? ` <span class="ucd">( ${q[5].toFixed(1)} , ${q[6].toFixed(1)} )</span>` : ''}</dd>` : ''}
      ${q[8] >= 0 && q[8] !== q[4] ? `<dt>지역</dt><dd>${esc(D.P[q[8]])}</dd>` : ''}
      ${tk && q[7].length ? `<dt>먼저 할 퀘스트</dt><dd>${q[7].filter(p => D.Q[p]).map(p => esc(D.Q[p][0])).join(' · ')}</dd>` : ''}
      ${extra.length && !tk ? `<dt>${any ? '이것도 돼요' : '함께 필요'}</dt><dd>${extra.map(p => esc(D.Q[p][0])).join(' · ')}</dd>` : ''}
      ${need.length ? `<dt>먼저 깨기</dt><dd>${need.map(d => esc(d[1])).join(' · ')}</dd>` : ''}</dl>${KN[qid] ? `<p class="umt">${esc(KN[qid])}</p>` : ''}
      ${pre.length || more ? `<details class="uch"><summary>앞 퀘스트 보기 · ${pre.length}단계${more ? ' 이상' : ''}</summary><ol>${ch}</ol></details>` : ''}`;
  }
  const TALK = 900000, noq = d => HN[d[0]] || NOQ;
  const NOQ = '게임 데이터에서 이 임무를 여는 퀘스트를 찾지 못했어요. 앞 단계 임무를 마치거나 다른 조건으로 열리는 경우가 많아요.';
  function detail(d) {
    if (!(d[6] && D.Q[d[6]])) return `<div class="udt"><p class="umt">${noq(d)}</p></div>`;
    return `<div class="udt">${questInfo(d[6])}</div>`;
  }
  const lvPills = d => `${d[2] === 5 && D.T[d[3]] ? `<span class="utg">${esc(D.T[d[3]])}</span>` : pill(esc(D.T[d[3]] || GRP[d[2]]), 'ux')}${d[4] > 1 ? pill('Lv ' + d[4], 'un') : ''}${d[5] ? pill('IL ' + d[5], 'ui') : ''}`;
  function jump(q, P) { // 다른 역으로 가는 단추
    const s = stOf(q); if (!s) return '';
    const st = stState(s, P);
    return `<button type="button" class="uchp${st.on ? ' on' : st.some ? ' pt' : st.ps ? ' ps' : ''}" style="${lcss(s.g)}" data-ujump="${s.x}.${s.g}.${s.q}" title="${esc(XS[s.x])} · ${GRP[s.g]} 줄"><i class="udot"></i><span class="uct">${esc(stName(s))}</span></button>`;
  }
  function asideHtml() {
    const sel = S.sel;
    if (!sel) return '';
    const s = sel.q ? line(sel.x, sel.g).stM.get(sel.q) : null, ds = s ? s.ds : [byId.get(sel.id)].filter(Boolean);
    if (!ds.length) return '';
    const g = ds[0][2], x = ds[0][8], P = passed(), all = ds.every(d => done[d[0]]);
    let h = `<div class="uat" style="${lcss(g)}"><span class="ull">${GRP[g]} 줄</span>${pill(esc(XS[x] || ''), 'ux')}<span class="usp"></span><button type="button" class="uax" data-uclose aria-label="상세 닫기">✕</button></div>`;
    h += ds.map(d => `<div class="uac${isDone(d[0]) ? ' udn' : ''}"><button type="button" class="uck${isDone(d[0]) ? ' uon' : ''}" data-uck="${d[0]}" aria-pressed="${isDone(d[0])}" aria-label="${esc(d[1])} ${isDone(d[0]) ? '해금 표시 지우기' : '해금함'}">${isDone(d[0]) ? '✓' : ''}</button>${d[7] ? `<img class="uic" src="${ICO(d[7])}" alt="" loading="lazy" decoding="async" width="28" height="28">` : '<span class="uic"></span>'}<div class="uan"><b>${esc(d[1])}</b><span class="ulv">${lvPills(d)}</span></div></div>`).join('');
    if (ds.length > 1) h += `<div class="uab"><button type="button" class="ufp usm" data-uall="${all ? 0 : 1}">${all ? '모두 해금 표시 지우기' : `${ds.length}곳 모두 해금함`}</button></div>`;
    else h += `<div class="uab"><span class="uhint">${isDone(ds[0][0]) ? '해금함으로 표시했어요' : '왼쪽 네모를 누르면 해금함으로 표시돼요'}</span></div>`;
    if (s) {
      h += `<div class="udt">${questInfo(s.q)}</div>`;
      const pv = (U[s.q] || []).map(q => jump(q, P)).join(''), nx = (kids.get(s.q) || []).filter(q => byQ.has(q)).sort((a, b) => D.Q[a][10] - D.Q[b][10]).map(q => jump(q, P)).join('');
      const tf = s.tf.map(o => { const t = line(s.x, o).stM.get(s.q); return t ? `<button type="button" class="uchp" style="${lcss(o)}" data-ujump="${t.x}.${t.g}.${t.q}"><i class="udot"></i><span class="uct">${GRP[o]} 줄 · ${esc(stName(t))}</span></button>` : ''; }).join('');
      if (pv) h += `<div class="urel"><b>바로 앞 역</b><div class="ucs">${pv}</div></div>`;
      if (nx) h += `<div class="urel"><b>다음 역</b><div class="ucs">${nx}</div></div>`;
      if (tf) h += `<div class="urel"><b>같은 퀘스트로 열리는 다른 줄</b><div class="ucs">${tf}</div></div>`;
    } else h += `<div class="udt"><p class="umt">${noq(ds[0])}</p></div>`;
    h += `<div class="uab"><button type="button" class="ufp upr" data-ugo="${ds[0][0]}">여기까지 가는 길 보기</button></div>`;
    return h;
  }

  /* ---------- 거꾸로 길찾기 ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const choOf = ch => { const c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : ch; };
  function goIndex() { // 이름이 같은 임무(같은 퀘스트로 열리는 것)는 하나로
    if (GO) return GO; const seen = new Set(); GO = [];
    D.D.forEach(d => { const k = d[1] + '|' + d[6] + '|' + d[8]; if (seen.has(k)) return; seen.add(k); const n = d[1].replace(/\s+/g, '').toLowerCase(); GO.push({ d, n, c: [...n].map(choOf).join('') }); });
    return GO;
  }
  function goFind(text) { // 이름 일부 · 초성 (섞어 써도 됨)
    const q = text.replace(/\s+/g, '').toLowerCase(); if (!q) return [];
    const qa = [...q], out = [];
    for (const e of goIndex()) {
      const na = [...e.n], ca = [...e.c]; let at = -1;
      for (let i = 0; i + qa.length <= na.length && at < 0; i++) { let ok = true; for (let j = 0; j < qa.length; j++) if (qa[j] !== na[i + j] && qa[j] !== ca[i + j]) { ok = false; break; } if (ok) at = i; }
      if (at >= 0) out.push([at, e.d]);
    }
    return out.sort((a, b) => (a[0] ? 1 : 0) - (b[0] ? 1 : 0)).slice(0, 8).map(e => e[1]);
  }
  function route(id) {
    const d = byId.get(id), q0 = d && d[6] && D.Q[d[6]] ? d[6] : 0;
    if (!q0) return { d, steps: [], none: true };
    const order = [], seen = new Set(), dep = new Map(), alt = new Map(); let msq = 0, unk = false;
    const hit = q => { if (!msq || (D.Q[q][10] || 0) > (D.Q[msq][10] || 0)) msq = q; };
    const visit = (q, top) => {
      if (seen.has(q)) return; seen.add(q);
      const e = D.Q[q]; if (!e) { unk = true; return; }
      if (e[9] && !top) { hit(q); return; }                             // 메인 퀘스트: 그 한 줄로 접고 더 올라가지 않음
      const dp = []; dep.set(q, dp);
      if (!e[9]) {
        let ps = e[7];
        if (e[11] === 2 && ps.length > 1) {                              // 앞 퀘스트 중 하나만 하면 됨: 첫 갈래로 가고 나머지는 이름만
          const kn = ps.filter(p => D.Q[p]), pick = kn.find(p => !D.Q[p][9]) || kn.slice().sort((a, b) => (D.Q[b][10] || 0) - (D.Q[a][10] || 0))[0];
          const others = [...new Set(kn.filter(p => p !== pick).map(p => D.Q[p][0]))].filter(n => !pick || n !== D.Q[pick][0]);
          if (others.length) alt.set(q, others);
          ps = pick ? [pick] : [];
        }
        ps.forEach(p => { dp.push(p); visit(p); });
        (R[q] || []).forEach(c => { const w = byId.get(c); if (w && w[6] && w[6] !== q) { dp.push(w[6]); visit(w[6]); } });
      }
      order.push(q);
    };
    visit(q0, true);
    // 지나온 단계: 체크한 임무를 연 퀘스트와, 그 퀘스트가 거쳐 온 앞 단계
    const P = new Set();
    for (let i = order.length - 1; i >= 0; i--) { const q = order[i]; if (done['q' + q] || (byQ.get(q) || []).some(c => done[c[0]])) P.add(q); if (P.has(q)) (dep.get(q) || []).forEach(p => P.add(p)); }
    const steps = [];
    if (msq) steps.push({ q: msq, m: 1, ps: P.has(msq) || !!done['q' + msq] });
    order.forEach(q => steps.push({ q, m: D.Q[q][9] ? 1 : 0, ps: P.has(q), opens: byQ.get(q) || [], need: (R[q] || []).map(c => byId.get(c)).filter(Boolean), alt: alt.get(q) || [], first: !D.Q[q][9] && !D.Q[q][7].length }));
    steps.forEach((s, i) => { s.n = i + 1; });
    return { d, steps, unk };
  }
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? a : b; };
  const stTitle = s => { const q = D.Q[s.q]; return s.m ? `「${esc(q[0])}」까지 진행하기` : s.q >= TALK ? esc(q[0]) : `「${esc(q[0])}」`; };
  function notes(s) { // 단계에 딸린 말 (없으면 빈 글)
    const o = [];
    if ((s.need || []).length) o.push(`${s.q >= TALK ? '' : '받기 전에 '}먼저 깨야 해요 · <b>${s.need.map(c => esc(c[1])).join(' · ')}</b>`);
    if ((s.alt || []).length) o.push(`앞 단계는 ${s.alt.map(n => `「${esc(n)}」`).join(' · ')} 쪽으로 해도 돼요`);
    if (s.first) o.push('앞 퀘스트 없이 레벨만 되면 받을 수 있어요');
    if (KN[s.q]) o.push(esc(KN[s.q]));
    return o;
  }
  const opened = s => (s.opens || []).length ? `${esc(s.opens[0][1])}${s.opens.length > 1 ? ` <span class="unw1">외 ${s.opens.length - 1}곳</span>` : ''}` : '';
  // 지도: 받는 곳과 가장 가까운 에테라이트가 한 화면에 들어오게 자름 (확대 · 끌기는 mapzoom.js)
  function mapBox(qid) {
    const q = D.Q[qid], z = MP && MP.Q[qid] != null ? MP.Z[MP.Q[qid]] : null; if (!z || z[0] === 'default/00' || !q[5]) return ['', ''];
    const ph = window.matchMedia && matchMedia('(max-width:760px)').matches, r = ph ? .62 : .5, W = ph ? 340 : 640, f = v => (v - 1) * (z[1] / 100) / 41 * 100, cl = (v, a, b) => Math.max(a, Math.min(b, v)), px = f(q[5]), py = f(q[6]);
    const ae = z[2].slice().sort((a, b) => Math.hypot(a[1] - q[5], a[2] - q[6]) - Math.hypot(b[1] - q[5], b[2] - q[6]))[0], gx = ae ? f(ae[1]) : px, gy = ae ? f(ae[2]) : py, lo = z[1] >= 400 ? 25 : 0, hi = 100 - lo; // 실내 지도는 그림 가운데 절반에만 그려져 있음
    const sx = Math.min(hi - lo, Math.max(z[1] >= 400 ? 34 : z[1] >= 200 ? 40 : 46, Math.abs(gx - px) * 1.6 + 8, (Math.abs(gy - py) * 1.7 + 8) / r)), sy = sx * r, x0 = cl((px + gx) / 2 - sx / 2, lo, hi - sx), y0 = cl((py + gy) / 2 - sy / 2, lo, hi - sy);
    const X = x => (x - x0) / sx * 100, Y = y => (y - y0) / sy * 100, c = v => v.toFixed(2) + '%', ax = X(px), ay = Y(py), bx = X(gx), by = Y(gy), lb = ae ? (ae[0].length > 11 ? ae[0].replace(/\(.*$/, '') : ae[0]) : '', near = ae && Math.hypot((ax - bx) * W / 100, (ay - by) * W * r / 100) < 26;
    const al = ae && (bx > ax ? bx > 100 - (lb.length * 13 + 40) / W * 100 || bx > (lb.length * 13 + 40) / W * 100 && bx > 60 : bx > (lb.length * 13 + 40) / W * 100); // 이름은 길의 반대쪽, 좁으면 안쪽
    // 확대 단추는 핀 · 이름이 없는 구석에
    const cn = ['', 'cl', 'cb', 'cb cl'].find(k => { const L = k.includes('cl'), B = k.includes('cb'), wx = 116 / W * 100, hy = 74 / (W * r) * 100; return ![[ax, ay], ...(ae ? [[bx, by], [al ? bx - lb.length * 7 / W * 100 : bx + lb.length * 7 / W * 100, by]] : [])].some(([x, y]) => (L ? x < wx : x > 100 - wx) && (B ? y > 100 - hy * .6 : y < hy)); }) || '';
    const html = `<div class="umx ${cn}" data-pz="unlock:${qid}" style="aspect-ratio:1/${r}"><div data-pz-layer><img src="https://v2.xivapi.com/api/asset/map/${z[0]}" alt="${esc(q[4] >= 0 ? D.P[q[4]] : '')} 지도" decoding="async" draggable="false" style="width:${c(1e4 / sx)};left:${c(-x0 / sx * 100)};top:${c(-y0 / sy * 100)}" onerror="this.remove()">${ae && !near ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${['a', 'b'].map(k => `<path class="${k}" d="M${bx.toFixed(2)} ${by.toFixed(2)}L${ax.toFixed(2)} ${ay.toFixed(2)}"/>`).join('')}</svg>` : ''}${ae ? `<i class="ae${al ? ' l' : ''}" style="left:${c(bx)};top:${c(by)}">${near ? '' : `<em>${esc(lb)}</em>`}</i>` : ''}<i class="pn" style="left:${c(ax)};top:${c(ay)}"></i></div></div>`;
    return [html, ae ? `${ae[3] && ae[3] !== ae[0] ? `<b>${esc(ae[3])}</b>${josa(ae[3], '으로', '로')} 텔레포한 뒤 <b>${esc(ae[0])}</b> 에테라이트로 이동` : `<b>${esc(ae[0])}</b>${josa(ae[0], '으로', '로')} 텔레포`}` : ''];
  }
  const cdt = q => q[5] ? `<span class="ucd">${q[5].toFixed(1)}, ${q[6].toFixed(1)}</span>` : '';
  function nowHtml(s) { // 지금 할 것
    const q = D.Q[s.q], [mp, go] = mapBox(s.q), pl = q[4] >= 0 ? D.P[q[4]] : q[8] >= 0 ? D.P[q[8]] : '', op = opened(s), nt = notes(s);
    return `<div class="unw">${mp}<div class="unb"><p class="una">지금 할 것 · ${s.n}단계${s.m || q[1] < 2 ? '' : `<span>Lv ${q[1]}</span>`}</p>
      <h3>${s.m ? `「${esc(q[0])}」까지<br>메인 퀘스트 진행하기` : stTitle(s)}</h3>
      ${pl || q[3] >= 0 ? `<p class="unp">${s.m ? '<span class="unl">퀘스트 받는 곳</span>' : ''}${q[3] >= 0 ? `<b>${esc(D.N[q[3]])}</b>` : ''}<span class="unz">${esc(pl)}${cdt(q)}</span></p>` : ''}
      ${go ? `<p class="unt">${go}</p>` : ''}
      ${nt.map(t => `<p class="unk">${t}</p>`).join('')}
      ${op ? `<p class="uno">하고 나면 <b>${op}</b> 열려요</p>` : ''}
      <button type="button" class="ungo" data-uwent="${s.q}">${TICK}<span>여기까지 했어요</span></button></div></div>`;
  }
  function stepHtml(s) { // 그다음 줄 하나
    const q = D.Q[s.q], pl = q[4] >= 0 ? D.P[q[4]] : q[8] >= 0 ? D.P[q[8]] : '', op = opened(s), nt = notes(s);
    return `<li class="ukp${s.ps ? ' ps' : ''}">${s.ps ? `<span class="ugn">${TICK}</span>` : `<button type="button" class="ugn" data-uwent="${s.q}" aria-label="${s.n}단계 「${esc(q[0])}」까지 했다고 표시"><span>${s.n}</span>${TICK}</button>`}<div class="ugb"><b class="ugq">${stTitle(s)}</b>
      <p class="uk2">${q[3] >= 0 && s.q < TALK ? `<span>${esc(D.N[q[3]])}</span>` : ''}<span>${esc(pl)}${cdt(q)}</span></p>
      ${nt.map(t => `<p class="uk4">${t}</p>`).join('')}</div>${op ? `<span class="ukr">${op}<i>열림</i></span>` : ''}</li>`;
  }
  function routeHtml() {
    if (!S.route) return '';
    const r = route(S.route), d = r.d; if (!d) return ''; loadMaps();
    const past = r.steps.filter(s => s.ps), todo = r.steps.filter(s => !s.ps), n = r.steps.length;
    const head = `<div class="urh"><h3 class="urt">${esc(d[1])}</h3>${r.none ? '' : `<span class="urs">${todo.length ? `까지 ${todo.length}단계${past.length ? ' 남았어요' : ''}` : '열렸어요'}</span><span class="urb" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${past.length}" aria-label="진행"><i style="width:${Math.max(3, past.length / n * 100).toFixed(1)}%"></i></span>`}<span class="urx"><button type="button" class="umg" data-umapgo>노선도에서 보기</button><button type="button" class="umc" data-urx aria-label="가는 길 닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></span></div>`;
    if (r.none) return `<section class="urt0" aria-label="가는 길">${head}<div class="urq"><p>${noq(d)}${HN[d[0]] ? '' : '<br>그 앞 순서는 정보가 없어요.'}</p><button type="button" class="ungo${isDone(d[0]) ? ' on' : ''}" data-uck="${d[0]}" aria-pressed="${isDone(d[0])}">${TICK}<span>${isDone(d[0]) ? '해금함' : '해금했어요'}</span></button></div></section>`;
    return `<section class="urt0" aria-label="가는 길">${head}<div class="ura${todo.length === 1 ? ' one' : ''}">
      ${todo.length ? nowHtml(todo[0]) : `<div class="urf">${TICK}<h3>${esc(d[1])}</h3><p>가는 길을 모두 지나왔어요</p></div>`}
      <div class="unx">${todo.length > 1 ? `<h4>그다음<span>이미 한 단계는 번호를 누르세요</span></h4><ol class="ugl">${todo.slice(1).map(stepHtml).join('')}</ol>` : ''}
      ${r.unk ? '<p class="uk4">1단계보다 앞 순서는 정보가 없어요</p>' : ''}
      ${past.length ? `<details class="ugp"${S.past || !todo.length ? ' open' : ''}><summary>지나온 단계 ${past.length}개</summary><ol class="ugl">${past.map(stepHtml).join('')}</ol><button type="button" class="umg" data-uback="${past[past.length - 1].q}">마지막 단계 되돌리기</button></details>` : ''}</div></div>
    </section>`;
  }
  function goBoxHtml() {
    const L = S.gq.trim() ? goFind(S.gq) : [];
    if (!S.gq.trim()) return '';
    if (!L.length) return '<div class="ugx"><div class="ugz">맞는 임무가 없어요</div></div>';
    if (S.gi >= L.length) S.gi = 0;
    return `<div class="ugx" role="listbox">${L.map((d, i) => `<button type="button" class="ugi${i === S.gi ? ' on' : ''}" role="option" aria-selected="${i === S.gi}" data-upick="${d[0]}"><i class="udot" style="${lcss(d[2])}"></i><b>${esc(d[1])}</b><span>${esc(XS[d[8]] || '')} · ${GRP[d[2]]}</span></button>`).join('')}</div>`;
  }

  /* ---------- 목록 ---------- */
  function filtered() {
    const q = S.q.trim().toLowerCase(), qs = q ? q.split(/\s+/) : [];
    return D.D.filter(d => (S.x < 0 || d[8] === S.x) && (S.g < 0 || d[2] === S.g) && (!S.todo || !done[d[0]]) && (!qs.length || qs.every(w => HAY.get(d[0]).includes(w))));
  }
  function build() {
    const L = filtered(); items = [];
    let k = '', h = null;
    L.forEach(d => { const nk = d[8] + '.' + d[2]; if (nk !== k) { k = nk; h = { h: 1, x: d[8], g: d[2], n: 0, m: 0 }; items.push(h); } h.n++; if (done[d[0]]) h.m++; items.push({ d }); });
    return L;
  }
  function row(d) {
    const on = isDone(d[0]), op = S.open === d[0], q = d[6] && D.Q[d[6]];
    const tag = d[2] === 5 && D.T[d[3]] ? `<span class="utg">${esc(D.T[d[3]])}</span>` : '';
    return `<article class="ur${on ? ' udn' : ''}${op ? ' uop' : ''}" data-uid="${d[0]}">
      <div class="urw"><button type="button" class="uck${on ? ' uon' : ''}" data-uck="${d[0]}" aria-pressed="${on}" aria-label="${esc(d[1])} ${on ? '해금 표시 지우기' : '해금함'}">${on ? '✓' : ''}</button>
      ${d[7] ? `<img class="uic" src="${ICO(d[7])}" alt="" loading="lazy" decoding="async" width="28" height="28">` : '<span class="uic"></span>'}
      <button type="button" class="unm" data-uop="${d[0]}" aria-expanded="${op}"><b class="unn">${esc(d[1])}</b><span class="usb2">${q ? `${esc(q[0])}${where(q) ? ' · ' + where(q) : ''}` : '해금 퀘스트 정보 없음'}</span></button>
      <span class="ulv">${tag}${d[4] > 1 ? pill('Lv ' + d[4], 'un') : ''}${d[5] ? pill('IL ' + d[5], 'ui') : ''}</span></div>
      ${op ? detail(d) : ''}</article>`;
  }
  function head(h) { return `<h3 class="ugh" data-ugh="${h.x}.${h.g}"><span>${esc(D.X[h.x] || '')}</span><span class="ugs2">${GRP[h.g]}</span><span class="ucnt">${h.m}/${h.n}</span></h3>`; }
  function more() {
    const el = body && body.querySelector('[data-ulist]'); if (!el) return;
    const end = Math.min(items.length, shown + CHUNK); let html = '';
    for (let i = shown; i < end; i++) html += items[i].h ? head(items[i]) : row(items[i].d);
    const sen = el.querySelector('.usen'); if (sen) sen.remove();
    el.insertAdjacentHTML('beforeend', html); shown = end;
    if (shown < items.length) { el.insertAdjacentHTML('beforeend', '<div class="usen" aria-hidden="true"></div>'); watch(el.querySelector('.usen')); }
  }
  function watch(s) {
    if (!s) return;
    if (!('IntersectionObserver' in window)) { setTimeout(more, 30); return; }
    if (!io) io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) more(); }, { root: null, rootMargin: '600px 0px' });
    io.disconnect(); io.observe(s);
  }
  function drawList() {
    const el = body && body.querySelector('[data-ulist]'); if (!el) return drawView();
    const L = build(); shown = 0; el.innerHTML = L.length ? '' : '<div class="uem">조건에 맞는 임무가 없어요</div>';
    if (L.length) more();
    const c = body.querySelector('[data-ucount]'); if (c) c.textContent = `보이는 임무 ${L.length}개`;
    updHead();
  }
  function updHead() {
    if (!body || !D) return;
    const t = D.D.filter(d => done[d[0]]).length, h = body.querySelector('[data-utot]');
    if (h) h.textContent = `해금함 ${t}/${D.D.length}`;
    body.querySelectorAll('[data-ux]').forEach(b => { const k = +b.dataset.ux, L = k < 0 ? D.D : D.D.filter(d => d[8] === k); b.querySelector('.un2').textContent = L.length; });
    const w = body.querySelector('[data-uwarn]'); if (w) w.hidden = !saveErr;
  }
  function chipsX() { return [[-1, '전체'], ...D.X.map((t, i) => [i, XS[i] || t])].map(([k, t]) => `<button type="button" class="ufp${S.x === k ? ' uon' : ''}" data-ux="${k}" aria-pressed="${S.x === k}">${esc(t)}<span class="un2"></span></button>`).join(''); }
  function chipsG() { return [[-1, '전체'], ...GRP.map((t, i) => [i, t])].map(([k, t]) => `<button type="button" class="ufp${S.g === k ? ' uon' : ''}" data-ug="${k}" aria-pressed="${S.g === k}">${esc(t)}</button>`).join(''); }
  function listHtml() {
    return `<div class="ufl" role="group" aria-label="확장팩">${chipsX()}</div>
      <div class="ufl" role="group" aria-label="종류">${chipsG()}<button type="button" class="ufp${S.todo ? ' uon' : ''}" data-utodo aria-pressed="${S.todo}">안 연 것만</button></div>
      <div class="ufl"><input type="search" class="uq" data-uq placeholder="임무 · 퀘스트 · NPC · 장소" value="${esc(S.q)}" aria-label="검색"><span class="ucnt2" data-ucount></span></div>
      <div class="ulist" data-ulist></div>`;
  }

  /* ---------- 화면 짜기 ---------- */
  function keepScroll(fn) { // 줄마다 가로로 넘긴 자리를 지킴
    const pos = {}; if (body) body.querySelectorAll('[data-usc]').forEach(e => { pos[e.dataset.usc] = e.scrollLeft; });
    fn();
    if (body) body.querySelectorAll('[data-usc]').forEach(e => {
      const k = e.dataset.usc; if (pos[k] != null) { if (pos[k]) e.scrollLeft = pos[k]; return; }
      if (e.scrollWidth <= e.clientWidth + 2) return;
      const n = e.querySelector('.ust.nx'); if (n && n.offsetLeft > e.clientWidth * 0.6) e.scrollLeft = n.offsetLeft - e.clientWidth * 0.3;
    });
  }
  function drawView() {
    const v = body && body.querySelector('[data-uview]'); if (!v) return draw();
    body.querySelectorAll('[data-uvw]').forEach(b => { const on = b.dataset.uvw === S.view; b.classList.toggle('uon', on); b.setAttribute('aria-pressed', on); });
    if (S.view === 'list') { if (io) io.disconnect(); v.innerHTML = listHtml(); drawList(); }
    else { keepScroll(() => { v.innerHTML = mapHtml(); }); updHead(); over(); }
  }
  function over() { // 옆으로 넘치는 줄에만 안내 (먼저 다 재고 나서 한꺼번에 표시 — 줄마다 다시 배치하지 않게)
    if (!body) return; const L = [...body.querySelectorAll('[data-usc]')].map(e => [e.parentNode, e.scrollWidth > e.clientWidth + 2]);
    L.forEach(([p, on]) => p.classList.toggle('uov', on));
  }
  function drawRoute() { const el = body && body.querySelector('[data-uroute]'); if (el) el.innerHTML = routeHtml(); }
  function drawAside() {
    const a = body && body.querySelector('[data-uas]'); if (!a) return;
    a.innerHTML = asideHtml(); a.classList.toggle('uop', !!S.sel); a.parentNode.classList.toggle('uop', !!S.sel);
    body.querySelectorAll('.ust.sel,.uchp.sel').forEach(e => { e.classList.remove('sel'); const b = e.matches('button') ? e : e.querySelector('.usb'); if (b) b.setAttribute('aria-pressed', 'false'); });
    if (S.sel) body.querySelectorAll(S.sel.q ? `.uml [data-ust="${S.sel.g}.${S.sel.q}"]` : `.uml [data-ucid="${S.sel.id}"]`).forEach(b => { (b.closest('.ust') || b).classList.add('sel'); b.setAttribute('aria-pressed', 'true'); const sc = b.closest('.usc'); if (sc) { const r = b.getBoundingClientRect(), c = sc.getBoundingClientRect(); if (r.right > c.right - 8) sc.scrollLeft += r.right - c.right + 24; else if (r.left < c.left) sc.scrollLeft -= c.left - r.left + 24; } });
    over();
  }
  function draw() {
    if (!body) return;
    if (!D) { body.innerHTML = dErr ? `<div class="uem"><b>해금 정보를 불러오지 못했어요</b> ${esc(dErr.message)}</div>` : '<div class="uem">해금 정보를 불러오는 중이에요…</div>'; return; }
    if (S.mx < 0) { // 처음: 마지막으로 체크한 임무의 확장팩, 없으면 신생
      let last = 0, lx = 0; Object.keys(done).forEach(k => { const d = byId.get(+k); if (d && done[k] > last) { last = done[k]; lx = d[8]; } }); S.mx = lx;
    }
    body.innerHTML = `<div class="uhd"><h2>🔓 콘텐츠 해금</h2><span class="utot" data-utot></span><span class="usp"></span><span class="ulc">이 브라우저에만 저장돼요</span></div>
      <p class="uwarn" data-uwarn role="alert" hidden>브라우저 저장 공간이 꽉 차서 방금 체크한 내용을 저장하지 못했어요. 이 화면을 닫으면 사라질 수 있어요.</p>
      <div class="ugw"><b class="ugtl">🎯 가고 싶은 곳</b><div class="ugf"><input type="search" id="jul-go" class="uq" data-ugq placeholder="임무 이름 일부나 초성 (예: 극 이프리트 · ㅈㅂㅎㅁㅌ)" value="${esc(S.gq)}" autocomplete="off" aria-label="가고 싶은 곳"><div data-ugbox></div></div><div class="usg" role="group" aria-label="보기"><button type="button" class="ufp" data-uvw="map">노선도</button><button type="button" class="ufp" data-uvw="list">목록</button></div></div>
      <div data-uroute>${routeHtml()}</div>
      <div data-uview></div>
      <p class="uft">이름 · 레벨 · 퀘스트 · 장소 · 앞뒤 순서는 한국 서버 게임 데이터에서 가져왔어요. 좌표는 지도 좌표예요.</p>`;
    drawView();
  }
  function reveal(sel) { // 고른 역이 보이게 (접힌 줄 펴기 · 그 자리로 넘기기)
    requestAnimationFrame(() => { const el = body && body.querySelector(`.uml ${sel}`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); });
  }
  function select(sel, show) {
    S.sel = sel;
    if (sel && show) {
      const k = sel.x + '.' + sel.g; S.mx = sel.x; S.fold[k] = false; if (!sel.q) S.nq[k] = true; S.view = 'map';
      drawView(); reveal(sel.q ? `[data-ust="${sel.g}.${sel.q}"]` : `[data-ucid="${sel.id}"]`);
    } else drawAside();
  }
  function selOf(d) { return d[6] && D.Q[d[6]] ? { x: d[8], g: d[2], q: d[6] } : { x: d[8], g: d[2], q: 0, id: d[0] }; }
  function pickGoal(id) {
    const d = byId.get(id); if (!d) return;
    S.route = id; S.gq = ''; S.gi = 0; S.hl = false; S.past = false;
    if (S.sel && window.matchMedia && matchMedia('(max-width:760px)').matches) S.sel = null; // 폰: 아래 시트가 길을 가리지 않게 닫음
    const inp = body.querySelector('[data-ugq]'); if (inp) { inp.value = ''; inp.blur(); }
    const bx = body.querySelector('[data-ugbox]'); if (bx) bx.innerHTML = '';
    drawRoute(); if (S.view === 'map') drawView();
    const r = body.querySelector('[data-uroute]'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function refresh() { // 체크가 바뀐 뒤: 보이는 것 전부 다시
    const a = body.querySelector('[data-uas]'), top = a ? a.scrollTop : 0;
    drawRoute(); if (S.view === 'map') { drawView(); const b = body.querySelector('[data-uas]'); if (b) b.scrollTop = top; } else updHead();
  }

  /* ---------- 입력 ---------- */
  // 마우스로 바탕(역 위에서 눌러도 됨)을 누른 채 끌면 노선도가 따라 움직임 · 5px 넘게 끌었으면 누르기로 안 침 · 폰은 원래 손가락으로 밀림
  let PAN = null;
  function onDown(ev) { if (ev.pointerType !== 'mouse' || ev.button) return; const sc = ev.target.closest('.usc'); if (!sc || sc.scrollWidth <= sc.clientWidth || ev.clientY > sc.getBoundingClientRect().top + sc.clientHeight) return; PAN = { sc, x: ev.clientX, y: ev.clientY, l: sc.scrollLeft, on: 0, v: 0, t: ev.timeStamp, px: ev.clientX }; addEventListener('pointermove', onPan); addEventListener('pointerup', onUp); addEventListener('pointercancel', onUp); }
  function onPan(ev) { const p = PAN; if (!p) return; if (!p.on) { if (Math.hypot(ev.clientX - p.x, ev.clientY - p.y) < 5) return; p.on = 1; p.sc.classList.add('dg'); } p.sc.scrollLeft = p.l - (ev.clientX - p.x); const d = ev.timeStamp - p.t; if (d > 0) { p.v = p.v * .6 + (ev.clientX - p.px) / d * .4; p.t = ev.timeStamp; p.px = ev.clientX; } }
  function onUp(ev) { const p = PAN; PAN = null; removeEventListener('pointermove', onPan); removeEventListener('pointerup', onUp); removeEventListener('pointercancel', onUp); if (!p || !p.on) return; p.sc.classList.remove('dg');
    const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60);
    if (ev.timeStamp - p.t < 80 && Math.abs(p.v) > .2 && !matchMedia('(prefers-reduced-motion:reduce)').matches) { let v = p.v * 16; const go = () => { if (PAN || !p.sc.isConnected || Math.abs(v) < .4) return; p.sc.scrollLeft -= v; v *= .93; requestAnimationFrame(go); }; requestAnimationFrame(go); } }
  function onClick(ev) {
    const t = ev.target;
    const vw = t.closest('[data-uvw]'); if (vw) { if (S.view !== vw.dataset.uvw) { S.view = vw.dataset.uvw; drawView(); } return; }
    const pk = t.closest('[data-upick]'); if (pk) { pickGoal(+pk.dataset.upick); return; }
    if (t.closest('[data-urx]')) { S.route = 0; S.hl = false; drawRoute(); if (S.view === 'map') drawView(); return; }
    if (t.closest('[data-umapgo]')) { const d = byId.get(S.route); if (d) { S.hl = true; select(selOf(d), true); } return; }
    const hl = t.closest('[data-uhl]'); if (hl) { S.hl = false; drawView(); return; }
    const go = t.closest('[data-ugo]'); if (go) { pickGoal(+go.dataset.ugo); return; }
    const mx = t.closest('[data-umx]'); if (mx) { S.mx = +mx.dataset.umx; S.sel = null; drawView(); return; }
    const fd = t.closest('[data-ufold]'); if (fd) { const k = fd.dataset.ufold, cur = S.fold[k] != null ? S.fold[k] : k.split('.')[1] === '5'; S.fold[k] = !cur; drawView(); return; }
    const nq = t.closest('[data-unq]'); if (nq) { const k = nq.dataset.unq, L = line(+k.split('.')[0], +k.split('.')[1]), cur = S.nq[k] != null ? S.nq[k] : L.noq.length <= 16; S.nq[k] = !cur; drawView(); return; }
    const jp = t.closest('[data-ujump]'); if (jp) { const [x, g, q] = jp.dataset.ujump.split('.').map(Number); select({ x, g, q }, true); return; }
    const st = t.closest('[data-ust]'); if (st) { const [g, q] = st.dataset.ust.split('.').map(Number); select(S.sel && S.sel.q === q && S.sel.g === g ? null : { x: S.mx, g, q }); return; }
    const ci = t.closest('[data-ucid]'); if (ci) { const d = byId.get(+ci.dataset.ucid); select(S.sel && !S.sel.q && S.sel.id === d[0] ? null : selOf(d)); return; }
    if (t.closest('[data-uclose]')) { select(null); return; }
    const al = t.closest('[data-uall]'); if (al && S.sel && S.sel.q) {
      const s = line(S.sel.x, S.sel.g).stM.get(S.sel.q), on = al.dataset.uall === '1'; if (!s) return;
      s.ds.forEach(d => { if (on) done[d[0]] = done[d[0]] || Date.now(); else delete done[d[0]]; });
      setDone(s.ds[0][0], on); refresh(); if (C.toast && !saveErr) C.toast(on ? '모두 해금함으로 표시했어요' : '해금 표시를 지웠어요');
      return;
    }
    const x = t.closest('[data-ux]'); if (x) { S.x = +x.dataset.ux; S.open = 0; drawView(); return; }
    const g = t.closest('[data-ug]'); if (g) { S.g = +g.dataset.ug; S.open = 0; drawView(); return; }
    if (t.closest('[data-utodo]')) { S.todo = !S.todo; drawView(); return; }
    const wt = t.closest('[data-uwent]'); if (wt) { // 여기까지 했어요: 이 단계와 앞 단계 모두 지나온 것 · 이 퀘스트로 열리는 임무는 해금함
      const q = +wt.dataset.uwent, L = route(S.route).steps, i = L.findIndex(s => s.q === q); if (i < 0) return;
      L.slice(0, i + 1).forEach(s => { if (!s.ps) done['q' + s.q] = Date.now(); }); (L[i].opens || []).forEach(d => { done[d[0]] = done[d[0]] || Date.now(); });
      PS = null; saveErr = !wr(KEY, done); refresh();
      const nb = body.querySelector('.urt0 .unw,.urt0 .urf'); if (nb) { if (nb.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) nb.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); const b = nb.getBoundingClientRect(); if (b.top < 0) nb.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
      return;
    }
    const bk = t.closest('[data-uback]'); if (bk) { const q = +bk.dataset.uback; delete done['q' + q]; (byQ.get(q) || []).forEach(d => { delete done[d[0]]; }); S.past = true; PS = null; saveErr = !wr(KEY, done); refresh(); return; }
    const ck = t.closest('[data-uck]'); if (ck) {
      const id = +ck.dataset.uck, on = !isDone(id), ok = setDone(id, on), card = ck.closest('.ur');
      if (card) { // 목록: 그 줄만 고침
        card.classList.toggle('udn', on); ck.classList.toggle('uon', on); ck.setAttribute('aria-pressed', on); ck.textContent = on ? '✓' : '';
        const d = byId.get(id), it = items.find(i => i.h && i.x === d[8] && i.g === d[2]);
        if (it) { it.m += on ? 1 : -1; const h = body.querySelector(`[data-ugh="${it.x}.${it.g}"] .ucnt`); if (h) h.textContent = `${it.m}/${it.n}`; }
        drawRoute(); updHead();
      } else refresh();
      if (C.toast && ok) C.toast(on ? '해금함으로 표시했어요' : '해금 표시를 지웠어요');
      return;
    }
    const op = t.closest('[data-uop]'); if (op) {
      const id = +op.dataset.uop, prev = S.open; S.open = prev === id ? 0 : id;
      [prev, S.open].forEach(k => { if (!k) return; const el = body.querySelector(`.ur[data-uid="${k}"]`); const d = byId.get(k); if (el && d) el.outerHTML = row(d); });
      return;
    }
  }
  function drawGoBox() { const bx = body && body.querySelector('[data-ugbox]'); if (bx) bx.innerHTML = goBoxHtml(); }
  function onInput(ev) {
    if (ev.target.matches('[data-uq]')) { S.q = ev.target.value; clearTimeout(qT); qT = setTimeout(() => { S.open = 0; drawList(); }, 120); }
    else if (ev.target.matches('[data-ugq]')) { S.gq = ev.target.value; S.gi = 0; clearTimeout(gT); gT = setTimeout(drawGoBox, 80); }
  }
  function onKey(ev) {
    if (!ev.target.matches || !ev.target.matches('[data-ugq]')) return;
    const L = S.gq.trim() ? goFind(S.gq) : [];
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { if (!L.length) return; ev.preventDefault(); S.gi = (S.gi + (ev.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length; drawGoBox(); }
    else if (ev.key === 'Enter') { if (ev.isComposing) return; clearTimeout(gT); if (L.length) { ev.preventDefault(); pickGoal(L[Math.min(S.gi, L.length - 1)][0]); } }
    else if (ev.key === 'Escape') { S.gq = ''; ev.target.value = ''; drawGoBox(); }
  }
  function onToggle(ev) { if (ev.target.matches && ev.target.matches('.ugp')) S.past = ev.target.open; }
  function onDoc(ev) { if (!root || !S.gq) return; if (!ev.target.closest || !ev.target.closest('.ugf')) { const bx = body && body.querySelector('[data-ugbox]'); if (bx) bx.innerHTML = ''; } }
  let zT = 0;
  function onSize() { clearTimeout(zT); zT = setTimeout(over, 150); }
  function onFocus(ev) { if (ev.target.matches && ev.target.matches('[data-ugq]') && S.gq) drawGoBox(); }

  /* ---------- 모양 ---------- */
  let css = null;
  function addCss() {
    if (css) return; css = document.createElement('style'); css.id = 'jul-css'; css.textContent = `
.jul{--u-sub:var(--sub,#6f6c78);--u-line:#e7e3f3;--u-card:#fff;--u-soft:#f4f2fa;--u-pri:#6d4fe0;--u-ac:#efedff;--u-ok:#16a36a;--u-okb:#effaf4;--u-ink:#1d1a2b;--u-glass:rgba(255,255,255,.72);--u-okt:#177a4f}
.jul .uhd{display:flex;align-items:center;gap:8px 10px;margin:2px 0 10px;flex-wrap:wrap;line-height:28px}.jul .uhd h2{margin:0;font-size:19px;line-height:28px;white-space:nowrap}.jul .usp{flex:1}
.jul .utot{font-size:13px;font-weight:700;color:var(--u-sub);white-space:nowrap}
.jul .ulc{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 9px;border-radius:999px;background:var(--u-soft);color:var(--u-sub);font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jul .uwarn{margin:0 0 10px;padding:9px 12px;border-radius:10px;background:#fff1ee;color:#b3341c;font-size:12.5px;font-weight:700;line-height:1.5;word-break:keep-all}.jul .uwarn[hidden]{display:none}
.jul .ufl{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;align-items:center}
.jul .ufp{display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;height:31px;line-height:31px;padding:0 12px;border-radius:999px;border:1px solid var(--u-line);background:var(--u-card);color:inherit;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer}
.jul .ufp.uon{background:var(--u-ac);border-color:#d6cffc;color:var(--u-pri)}.jul .ufp .un2{font-size:11px;color:var(--u-sub);font-weight:700}.jul .ufp.uon .un2{color:var(--u-pri)}.jul .ufp .un2:empty{display:none}
.jul .ufp.upr{background:var(--u-ink);border-color:var(--u-ink);color:#fff}.jul .ufp:focus-visible,.jul .usb:focus-visible,.jul .uchp:focus-visible,.jul .ulh:focus-visible,.jul .uopn:focus-visible{outline:2px solid var(--u-pri);outline-offset:2px}
.jul .uq{height:32px;border-radius:999px;border:1px solid var(--u-line);padding:0 14px;font:inherit;font-size:13px;min-width:0;flex:1;max-width:340px;background:var(--u-card);color:inherit;box-sizing:border-box}
.jul .ucnt2{font-size:12px;color:var(--u-sub);white-space:nowrap}
.jul .ugh{display:flex;align-items:center;gap:8px;font-size:15px;margin:16px 0 8px;white-space:nowrap}.jul .ugh .ugs2{color:var(--u-pri)}
.jul .ucnt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;min-width:24px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:800;background:var(--u-soft);color:var(--u-sub);font-variant-numeric:tabular-nums;white-space:nowrap}
.jul .ur{background:var(--u-card);border:1px solid var(--u-line);border-radius:12px;margin-bottom:6px;overflow:hidden;content-visibility:auto;contain-intrinsic-size:auto 56px}.jul .ur.udn{background:var(--u-okb)}.jul .ur.uop{box-shadow:0 4px 14px rgba(60,40,140,.12)}
.jul .urw{display:grid;grid-template-columns:26px 28px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 12px}
.jul .uck{flex:none;width:24px;height:24px;border-radius:7px;border:1.5px solid #cfc9e4;background:var(--u-card);color:#fff;font-weight:900;font-size:13px;display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;line-height:1}.jul .uck.uon{background:var(--u-ok);border-color:var(--u-ok)}
.jul .uic{flex:none;width:28px;height:28px;object-fit:contain;display:block}
.jul .unm{display:flex;flex-direction:column;align-items:flex-start;gap:2px;background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;min-width:0}
.jul .unm .unn{font-size:14px;line-height:20px;white-space:nowrap;word-break:keep-all;max-width:100%;overflow:hidden;text-overflow:ellipsis}.jul .unm:hover .unn{color:var(--u-pri)}
.jul .usb2{font-size:12px;line-height:18px;color:var(--u-sub);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.jul .usb2 b{font-weight:700;color:inherit}
.jul .ulv{display:flex;gap:4px;align-items:center;justify-content:flex-end;flex-wrap:nowrap}
.jul .upl,.jul .utg{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 8px;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;font-variant-numeric:tabular-nums;flex:none}
.jul .upl.un{background:var(--u-ac);color:var(--u-pri)}.jul .upl.ui{background:#fff3e0;color:#a35b00}.jul .upl.ux{background:var(--u-soft);color:var(--u-sub)}
.jul .upl.um{background:#e8f1ff;color:#1f5fc4}.jul .upl.unx{background:var(--lc,var(--u-pri));color:#fff}.jul .upl.unow{background:var(--u-ink);color:#fff}
.jul .utg{background:var(--u-soft);color:var(--u-sub)}
.jul .ucd{font-variant-numeric:tabular-nums;white-space:nowrap}
.jul .udt{padding:2px 14px 14px 76px;animation:julIn .2s ease}@keyframes julIn{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
.jul .udt dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 8px;font-size:13px;align-items:center}.jul .udt dt{color:var(--u-sub);white-space:nowrap}.jul .udt dd{margin:0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;word-break:keep-all}
.jul .umt{margin:0;font-size:12.5px;color:var(--u-sub);line-height:1.6;word-break:keep-all}
.jul .uch summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--u-pri);white-space:nowrap;padding:4px 0}
.jul .uch ol{list-style:none;margin:6px 0 0;padding:0 0 0 4px;border-left:2px solid var(--u-line)}
.jul .uch li{display:flex;align-items:center;gap:8px;padding:4px 0 4px 12px;font-size:13px;position:relative}.jul .uch li::before{content:'';position:absolute;left:-5px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;background:var(--u-line)}
.jul .uch li.ucur{font-weight:800}.jul .uch li.ucur::before{background:var(--u-pri)}.jul .uch li.umo{color:var(--u-sub);font-size:12px}
.jul .ucn{white-space:nowrap;word-break:keep-all;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jul .uem{padding:30px;text-align:center;color:var(--u-sub)}.jul .usen{height:1px}
.jul .uft{margin:14px 2px 4px;font-size:11.5px;color:var(--u-sub)}
/* 가고 싶은 곳 · 보기 전환 */
.jul .ugw{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin-bottom:10px;padding:10px 12px;border-radius:14px;background:var(--u-glass);border:1px solid var(--u-line);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.jul .ugtl{font-size:13.5px;font-weight:800;white-space:nowrap}
.jul .ugf{position:relative;flex:1;min-width:200px;max-width:460px;display:flex}.jul .ugf .uq{max-width:none}
.jul .ugx{position:absolute;left:0;right:0;top:36px;z-index:30;background:var(--u-card);border:1px solid var(--u-line);border-radius:12px;box-shadow:0 12px 28px rgba(40,30,90,.18);padding:4px;max-height:320px;overflow:auto;min-width:max-content}
.jul .ugi{display:flex;align-items:center;gap:8px;width:100%;height:34px;padding:0 10px;border:0;border-radius:8px;background:none;font:inherit;color:inherit;font-size:13px;text-align:left;cursor:pointer;white-space:nowrap;box-sizing:border-box}.jul .ugi.on,.jul .ugi:hover{background:var(--u-ac)}.jul .ugi b{font-weight:700}.jul .ugi span{margin-left:auto;padding-left:14px;font-size:11.5px;color:var(--u-sub)}.jul .ugi .udot{position:static;flex:none;width:10px;height:10px;border-width:0;background:var(--lc)}
.jul .ugz{padding:10px;font-size:12.5px;color:var(--u-sub);white-space:nowrap}
.jul .usg{display:inline-flex;gap:4px;margin-left:auto}
/* 가는 길 */
.jul .urt0{margin-bottom:14px;border-radius:20px;background:var(--u-card);border:1px solid var(--u-line);overflow:hidden;color:var(--u-ink);word-break:keep-all;scroll-margin-top:70px}.jul .urt0 p,.jul .urt0 h3,.jul .urt0 h4{margin:0;padding:0}.jul .urt0 svg{width:22px;height:22px;flex:none;display:block}
.jul .urh{display:flex;align-items:center;gap:8px 16px;padding:20px 24px 16px}.jul .urt{font-size:24px;line-height:32px;font-weight:800;letter-spacing:-.02em}.jul .urs{font-size:16px;font-weight:600;color:var(--u-sub);white-space:nowrap;margin-left:-8px}
.jul .urb{flex:1;min-width:80px;height:8px;border-radius:9px;background:var(--u-ac);overflow:hidden}.jul .urb i{display:block;height:100%;border-radius:9px;background:var(--u-pri);transition:width .3s}
.jul .urx{display:flex;gap:8px;flex:none;margin-left:auto}.jul .umg,.jul .umc{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:38px;line-height:38px;padding:0 16px;border-radius:12px;background:var(--u-ac);color:var(--u-pri);font-size:14.5px;font-weight:700;white-space:nowrap;cursor:pointer}.jul .umc{width:38px;padding:0;background:none;color:var(--u-sub)}
.jul .umg:focus-visible,.jul .umc:focus-visible,.jul .ungo:focus-visible,.jul button.ugn:focus-visible{outline:2px solid var(--u-pri);outline-offset:2px}
.jul .ura{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:0 32px;align-items:start;padding:0 24px 24px}.jul .unw{border-radius:18px;overflow:hidden;background:var(--u-ac)}
.jul .umx{position:relative;overflow:hidden;background:#cdbf8f;isolation:isolate}.jul .umx img{position:absolute;max-width:none;display:block}.jul .umx svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.jul .umx path{fill:none;vector-effect:non-scaling-stroke;stroke-linecap:round}.jul .umx .a{stroke:#fff;stroke-width:6px;opacity:.85}.jul .umx .b{stroke:#2a2346;stroke-width:2.6px;stroke-dasharray:1px 7px}
.jul .umx i{position:absolute;width:0;height:0;font-style:normal}.jul .umx i::before{content:'';position:absolute;box-sizing:border-box}.jul .umx .ae::before{width:16px;height:16px;left:-8px;top:-8px;background:#2f8fe0;border-radius:3px;transform:rotate(45deg);box-shadow:0 0 0 2.5px #fff,0 1px 5px #0006}.jul .umx .pn{z-index:2}.jul .umx .pn::before{width:28px;height:28px;left:-14px;top:-34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#e0332f;border:4px solid #fff;box-shadow:-1px 2px 6px #0006}.jul .umx .pn::after{content:'';position:absolute;width:8px;height:8px;left:-4px;top:-24px;border-radius:50%;background:#fff}
.jul .umx.cl .pz-ct{right:auto;left:8px}.jul .umx.cb .pz-ct{top:auto;bottom:8px}.jul .unw1{white-space:nowrap}
.jul .umx em{position:absolute;left:16px;top:-14px;height:28px;line-height:28px;padding:0 10px;border-radius:8px;background:#2069b8;color:#fff;font:650 13.5px/28px "Pretendard Variable",Pretendard,system-ui,sans-serif;white-space:nowrap;box-shadow:0 1px 5px #0003}.jul .umx .l em{left:auto;right:16px}
.jul .unb{padding:20px 22px 22px}.jul .una{font-size:15px;line-height:22px;font-weight:700;color:var(--u-pri)}.jul .una span{margin-left:10px;color:var(--u-sub);font-weight:600}.jul .unb h3{margin:4px 0 10px;font-size:25px;line-height:34px;font-weight:800;letter-spacing:-.02em}
.jul .unp{display:flex;flex-wrap:wrap;gap:0 10px;font-size:17px;line-height:27px}.jul .unp b,.jul .unz{white-space:nowrap}.jul .unl{flex-basis:100%;font-size:14.5px;line-height:21px;color:var(--u-sub)}.jul .urt0 .ucd{margin-left:8px;color:var(--u-pri);font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.jul .unt{margin-top:4px;font-size:15px;line-height:23px;color:var(--u-sub)}.jul .unt b,.jul .uno b{color:var(--u-ink);white-space:nowrap}.jul .unk,.jul .uk4{font-size:14.5px;line-height:22px;color:var(--u-sub)}.jul .unk{margin-top:8px}.jul .uk4 b,.jul .unk b{color:var(--u-ink)}.jul .uno{margin-top:8px;font-size:15px;line-height:23px;color:var(--u-okt)}.jul .uno b{color:inherit}
.jul .ungo{all:unset;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:52px;margin-top:18px;border-radius:14px;background:#4a2fc0;color:#fff;font-size:17px;font-weight:700;line-height:52px;white-space:nowrap;cursor:pointer;transition:background .15s}.jul .ungo:hover{background:#3b22a6}.jul .ungo.on{background:var(--u-ok)}
.jul .unx{min-width:0}.jul .unx h4{font-size:17px;line-height:26px;font-weight:800;margin:0 0 4px}.jul .unx h4 span{margin-left:10px;font-size:13.5px;font-weight:600;color:var(--u-sub);white-space:nowrap}
.jul .ugl{list-style:none;margin:0;padding:0}.jul .ukp{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--u-line)}.jul .ukp:first-child{border-top:0}.jul .ugb{flex:1;min-width:0}.jul .ugq{display:block;font-size:16px;line-height:24px;font-weight:700}
.jul .uk2{display:flex;flex-wrap:wrap;gap:0 10px;font-size:14.5px;line-height:21px;color:var(--u-sub)}.jul .uk2>span{white-space:nowrap}
.jul .ugn{all:unset;position:relative;flex:none;box-sizing:border-box;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;font-size:16px;font-weight:700;color:var(--u-sub)}.jul button.ugn{cursor:pointer;box-shadow:inset 0 0 0 1.5px var(--u-line)}.jul .ugn>*{grid-area:1/1}.jul button.ugn svg{opacity:0;width:18px;height:18px}.jul .ukp.ps .ugn{color:var(--u-okt)}
@media(hover:hover){.jul button.ugn:hover{background:var(--u-pri);color:var(--u-card);box-shadow:none}.jul button.ugn:hover span{opacity:0}.jul button.ugn:hover svg{opacity:1}}
.jul .ukr{flex:none;max-width:44%;font-size:14.5px;line-height:20px;font-weight:700;color:var(--u-okt);text-align:right}.jul .ukr i{font-style:normal;margin-left:5px;white-space:nowrap}
.jul .ugp{margin-top:10px;border-top:1px solid var(--u-line);padding-top:10px}.jul .ugp summary{cursor:pointer;font-size:15px;line-height:24px;font-weight:700;color:var(--u-sub)}.jul .ugp .umg{margin-top:8px}
.jul .ura.one{grid-template-columns:minmax(0,1fr);max-width:720px}
.jul .urf,.jul .urq{padding:26px 24px;border-radius:18px;background:var(--u-okb);text-align:center}.jul .urf svg{width:44px;height:44px;margin:0 auto 8px;color:var(--u-okt)}.jul .urf h3{font-size:24px;line-height:32px;font-weight:800}.jul .urf p{margin-top:4px;font-size:16px;color:var(--u-sub)}.jul .urq{margin:0 24px 24px;background:var(--u-ac)}.jul .urq p{font-size:16px;line-height:25px}.jul .urq .ungo{max-width:320px;margin:16px auto 0}
.jul .uct{display:inline-block;line-height:inherit}.jul .uco{font-size:11.5px;font-weight:800;color:var(--u-sub);white-space:nowrap;font-variant-numeric:tabular-nums}
/* 노선도 */
.jul .ulg{display:flex;flex-wrap:wrap;gap:4px 14px;margin:2px 2px 10px;font-size:12px;color:var(--u-sub);--lc:var(--u-pri);--lcl:#ddd2fa}.jul .ulg span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.jul .uhb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;padding:8px 12px;border-radius:12px;background:var(--u-ac);color:var(--u-pri);font-size:12.5px;font-weight:700}.jul .uhbt{word-break:keep-all}
.jul .umap{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;align-items:start}.jul .umap.uop{grid-template-columns:minmax(0,1fr) 340px}.jul .uas{display:none}.jul .uas.uop{display:block}.jul .ulgh{margin-left:auto;color:var(--u-sub)}.jul .uml{min-width:0}
.jul .uln{margin-bottom:10px;border-radius:14px;background:var(--u-glass);border:1px solid var(--u-line);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 6px 18px -12px rgba(40,30,90,.35)}
.jul .ulh{display:flex;align-items:center;gap:8px;width:100%;padding:10px 12px;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;border-radius:14px;box-sizing:border-box}
.jul .ull{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:24px;padding:0 10px;border-radius:7px;background:var(--lc);color:#fff;font-size:11.5px;font-weight:800;white-space:nowrap;word-break:keep-all;flex:none}
.jul .uls{font-size:12px;line-height:18px;color:var(--u-sub);white-space:nowrap}.jul .ulmo{display:none;font-size:12px;line-height:18px;font-weight:700;color:var(--lc);white-space:nowrap}.jul .uov .ulmo{display:inline}.jul .ulf{font-size:12px;line-height:18px;font-weight:700;color:var(--u-sub);white-space:nowrap}
.jul .usc{overflow-x:auto;padding:4px 10px 8px;scrollbar-width:thin}@media(hover:hover){.jul .usc{cursor:grab;user-select:none;-webkit-user-select:none}.jul .usc.dg,.jul .usc.dg *{cursor:grabbing!important}}
.jul .ugd{display:grid;grid-auto-rows:48px;grid-auto-columns:max-content;width:max-content}
.jul .ust{position:relative;grid-row:var(--r);grid-column:var(--c);min-width:76px;transition:opacity .2s}
.jul .usb{position:relative;z-index:2;display:block;box-sizing:border-box;width:100%;height:100%;margin:0;padding:23px 18px 0 6px;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;border-radius:10px}
.jul .br>.usb{padding-left:24px} /* 아래로 갈라지는 역: 세로 선(13~17px)이 이름을 뚫지 않게 이름을 선 오른쪽에 */
.jul .udot{position:absolute;left:8px;top:5px;box-sizing:border-box;width:14px;height:14px;border-radius:50%;border:3px solid var(--lc);background:var(--u-card);font-style:normal}
.jul .tf .udot{left:6px;top:3px;width:18px;height:18px;border-color:var(--u-ink);box-shadow:inset 0 0 0 2px var(--u-card)}
.jul .on>.usb .udot,.jul .uchp.on .udot,.jul .udot.lg.on{background:var(--lc)}.jul .ps>.usb .udot,.jul .uchp.ps .udot,.jul .udot.lg.ps{background:var(--lcl)}
.jul .pt>.usb .udot,.jul .uchp.pt .udot{background:radial-gradient(circle,var(--lc) 0 38%,var(--u-card) 42%)}
.jul .nx>.usb .udot,.jul .uchp.nx .udot,.jul .udot.lg.nx{box-shadow:0 0 0 4px color-mix(in srgb,var(--lc) 28%,transparent)}.jul .tf.nx>.usb .udot{box-shadow:inset 0 0 0 2px var(--u-card),0 0 0 4px color-mix(in srgb,var(--lc) 28%,transparent)}
.jul .ulb{display:flex;align-items:center;gap:5px;height:22px;white-space:nowrap}.jul .usn{font-size:13px;line-height:22px;font-weight:700;white-space:nowrap;word-break:keep-all}
.jul .on>.usb .usn{color:var(--u-ink)}.jul .ust:not(.on):not(.ps):not(.nx):not(.pt) .usn{color:var(--u-sub)}.jul .usb:hover .usn{color:var(--u-pri)}
.jul .sel>.usb{background:var(--u-ac)}.jul .sel>.usb .usn{color:var(--u-pri)}
.jul .utf{flex:none;width:8px;height:8px;border-radius:2px}
.jul .ei,.jul .eo,.jul .eb,.jul .em{position:absolute;pointer-events:none;box-sizing:border-box;border:0 solid var(--lcl)}
.jul .ei{left:0;top:10px;width:15px;height:4px;background:var(--lcl)}.jul .eo{left:15px;right:0;top:10px;height:4px;background:var(--lcl)}
.jul .ei.rt{left:0;width:9px;background:none;height:0;border-top:4px dotted var(--lcl)}
.jul .eb{left:13px;top:12px;width:calc(100% - 13px);height:calc(var(--dr)*48px + 2px);border-left-width:4px;border-bottom-width:4px;border-bottom-left-radius:14px}
.jul .ei.on,.jul .eo.on{background:var(--lc)}.jul .eb.on,.jul .em.on{border-color:var(--lc);z-index:1}
.jul .em{display:none}
.jul .dim{opacity:.22}
.jul .ubx{margin:2px 12px 12px;padding:8px 10px 10px;border-radius:10px;border:1px dashed var(--u-line);background:color-mix(in srgb,var(--u-card) 60%,transparent)}
.jul .ubh{display:flex;align-items:center;gap:4px 8px;flex-wrap:wrap;margin-bottom:8px;font-size:12px;color:var(--u-sub)}.jul .ubh b{font-size:12.5px;color:var(--u-ink);white-space:nowrap}.jul .ubh span{word-break:keep-all}.jul .ubh .ufp{margin-left:auto}
.jul .ubx.unq .ubh:last-child{margin-bottom:0}
.jul .ucs{display:flex;flex-wrap:wrap;gap:6px}
.jul .uchp{display:inline-flex;align-items:center;gap:6px;box-sizing:border-box;height:30px;line-height:30px;padding:0 11px 0 8px;border-radius:999px;border:1px solid var(--u-line);background:var(--u-card);color:inherit;font:inherit;font-size:11.5px;font-weight:700;white-space:nowrap;word-break:keep-all;cursor:pointer;transition:opacity .2s}
.jul .uchp .udot{position:static;flex:none;width:12px;height:12px;border-width:2.5px}.jul .uchp.nq .udot{border-style:dotted;border-color:#9aa1b2}.jul .uchp.nq.on .udot{border-style:solid;border-color:var(--u-ok);background:var(--u-ok)}
.jul .uchp.sel{background:var(--u-ac);border-color:#cfc5fb;color:var(--u-pri)}.jul .uchp:hover{border-color:#cfc5fb}
.jul .udot.lg{position:static;flex:none}.jul .udot.lg.tf{width:16px;height:16px;border-color:var(--u-ink);box-shadow:inset 0 0 0 2px var(--u-card)}
/* 상세 */
.jul .uas{position:sticky;top:14px;max-height:calc(100vh - 28px);overflow:auto;box-sizing:border-box;padding:12px;border-radius:14px;background:var(--u-card);border:1px solid var(--u-line);box-shadow:0 8px 22px -14px rgba(40,30,90,.4)}
.jul .uat{display:flex;align-items:center;gap:6px;margin-bottom:10px}
.jul .uax{flex:none;width:28px;height:28px;border-radius:50%;border:0;background:var(--u-soft);color:var(--u-sub);font-size:12px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0}
.jul .uac{display:flex;align-items:center;gap:10px;padding:8px;border-radius:10px;border:1px solid var(--u-line);margin-bottom:6px}.jul .uac.udn{background:var(--u-okb)}
.jul .uan{display:flex;flex-direction:column;gap:4px;min-width:0;overflow-x:auto;scrollbar-width:none}.jul .uan b{font-size:14px;line-height:20px;white-space:nowrap;word-break:keep-all}.jul .uan .ulv{justify-content:flex-start}
.jul .uab{display:flex;align-items:center;gap:8px;margin:8px 0 10px}.jul .uhint{font-size:12px;color:var(--u-sub);word-break:keep-all}
.jul .uas .udt{padding:0 0 4px;animation:none}.jul .uas .udt dd b{white-space:nowrap}
.jul .urel{margin:10px 0 0}.jul .urel>b{display:block;margin-bottom:6px;font-size:12px;color:var(--u-sub)}
@media(max-width:1100px){.jul .umap.uop{grid-template-columns:minmax(0,1fr) 300px}}
@media(max-width:760px){.jul .urh{flex-wrap:wrap;padding:16px 16px 12px}.jul .urt{font-size:21px;line-height:29px}.jul .urs{margin-left:0}.jul .urb{flex:1 1 100%;order:3}.jul .urx{margin-left:auto}.jul .umc{width:30px}.jul .ura,.jul .ura.one{grid-template-columns:minmax(0,1fr);gap:18px;padding:0 16px 18px}.jul .unb{padding:16px 16px 18px}.jul .unb h3{font-size:21px;line-height:29px}.jul .urq{margin:0 16px 16px}.jul .ukp{flex-wrap:wrap;align-items:flex-start;gap:0 12px}.jul .ugb{flex:1 1 calc(100% - 60px)}.jul .ukr{flex:0 1 100%;box-sizing:border-box;max-width:none;text-align:left;padding-left:46px}.jul .urw{grid-template-columns:26px 28px minmax(0,1fr);gap:6px 10px}.jul .urw .ulv{grid-column:3;justify-content:flex-start}.jul .ur .udt{padding:2px 12px 12px 12px}.jul .ufl .uq{max-width:none}.jul .ufl[role=group]{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.jul .ufl[role=group]::-webkit-scrollbar{display:none}.jul .ufp{flex:none}
.jul .ugf{min-width:0;max-width:none;flex:1 1 100%;order:3}.jul .ugx{min-width:0}.jul .ugi span{display:none}
.jul .umap,.jul .umap.uop{display:block}.jul .ulgh{margin-left:0}
.jul .ugd{grid-template-columns:repeat(var(--tk),22px) minmax(max-content,1fr);grid-auto-rows:40px;grid-auto-columns:auto;width:auto;min-width:max-content}
.jul .ust{grid-row:var(--mr);grid-column:var(--mt)/-1;min-width:0}
.jul .usb,.jul .br>.usb{display:flex;align-items:center;gap:6px;height:40px;padding:0 10px 0 0}
.jul .ust .udot{position:static;flex:none;margin:0 4px}.jul .ust.tf .udot{margin:0 2px}
.jul .ei,.jul .eo,.jul .eb{display:none}
.jul .em{display:block;left:calc(9px - var(--dt)*22px);top:calc(20px - var(--dr)*40px);width:calc(var(--dt)*22px + 2px);height:calc(var(--dr)*40px + 2px);border-left-width:4px;border-bottom-width:4px;border-bottom-left-radius:12px}.jul .em.em0{width:4px;border-bottom-width:0;border-radius:0}
.jul .uas{position:fixed;left:0;right:0;bottom:0;top:auto;z-index:1200;max-height:60vh;border-radius:18px 18px 0 0;border-width:1px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -12px 34px rgba(30,20,70,.28)}
.jul .ubx{margin:2px 6px 10px;padding:8px 6px 10px}.jul .ucs{flex-wrap:nowrap;flex-direction:column;align-items:flex-start;overflow-x:auto}.jul .urel .ucs{flex-direction:row;flex-wrap:wrap}}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jul{--u-sub:var(--sub,#a09cb0);--u-line:#3a3550;--u-card:#24212f;--u-soft:#2e2a3d;--u-pri:#b3a3ff;--u-ac:#2c2750;--u-okb:#1d3329;--u-ink:#eceaf3;--u-glass:rgba(36,33,47,.72);--u-okt:#5fd39b}:root:not([data-theme=light]) .jul .upl.ui{background:#3a2c17;color:#f0b46a}:root:not([data-theme=light]) .jul .uck,:root:not([data-theme=light]) .jul .ubox{border-color:#4a4466}:root:not([data-theme=light]) .jul .ufp.uon{border-color:#4b4380}:root:not([data-theme=light]) .jul .ufp.upr,:root:not([data-theme=light]) .jul .upl.unow{color:#1d1a2b}:root:not([data-theme=light]) .jul .upl.um{background:#1f2f4d;color:#9cc2ff}:root:not([data-theme=light]) .jul .uwarn{background:#3d211c;color:#ffb4a3}:root:not([data-theme=light]) .jul .ei,:root:not([data-theme=light]) .jul .eo,:root:not([data-theme=light]) .jul .eb,:root:not([data-theme=light]) .jul .em{opacity:.9}}
:root[data-theme=dark] .jul{--u-sub:var(--sub,#a09cb0);--u-line:#3a3550;--u-card:#24212f;--u-soft:#2e2a3d;--u-pri:#b3a3ff;--u-ac:#2c2750;--u-okb:#1d3329;--u-ink:#eceaf3;--u-glass:rgba(36,33,47,.72);--u-okt:#5fd39b}:root[data-theme=dark] .jul .upl.ui{background:#3a2c17;color:#f0b46a}:root[data-theme=dark] .jul .uck,:root[data-theme=dark] .jul .ubox{border-color:#4a4466}:root[data-theme=dark] .jul .ufp.uon{border-color:#4b4380}:root[data-theme=dark] .jul .ufp.upr,:root[data-theme=dark] .jul .upl.unow{color:#1d1a2b}:root[data-theme=dark] .jul .upl.um{background:#1f2f4d;color:#9cc2ff}:root[data-theme=dark] .jul .uwarn{background:#3d211c;color:#ffb4a3}
/* 알약 · 버튼 글씨 가운데: 줄 높이 = 상자 높이. 이 화면의 크기 조합(22px/11.5px · 24px/11.5px · 30px/11.5px · 31px/13px · 24px/12px)은 줄 안 위아래 남는 칸이 같아서
   글자 잉크가 이미 가운데 — padding-top 을 주면 100%에서 1px, 80%에서 1~2점 아래로 내려가서 0 으로 둠 (80·90·100·125%, 화면 속 소수 위치 20가지로 잉크를 재서 고름 · 공통 규칙이 덮지 않게 선택자를 세게) */
.jul .upl.upl,.jul .utg.utg,.jul .ulc.ulc,.jul .ucnt.ucnt{line-height:22px;padding-top:0;padding-bottom:0}.jul .ufp.ufp{line-height:31px;padding-top:1px;padding-bottom:0}.jul .ufp.usm.usm{height:24px;line-height:24px;padding:0 10px;font-size:11.5px}.jul .ull.ull{line-height:24px;padding-top:0;padding-bottom:0}.jul .ugn.ugn{line-height:24px;padding:1px 0 0}
`; document.head.appendChild(css);
  }

  function mount(el, ctx) {
    C = Object.assign({}, ctx || {}); done = rd(KEY, {}); if (!done || typeof done !== 'object' || Array.isArray(done)) done = {};
    PS = null; saveErr = false;
    addCss(); host = el;
    host.innerHTML = '<div class="jul"><div class="ubd"></div></div>';
    root = host.firstChild; body = root.querySelector('.ubd');
    root.addEventListener('click', onClick); root.addEventListener('pointerdown', onDown); root.addEventListener('input', onInput); root.addEventListener('keydown', onKey); root.addEventListener('toggle', onToggle, true); root.addEventListener('focusin', onFocus);
    document.addEventListener('click', onDoc); addEventListener('resize', onSize);
    draw();
    if (!D) load().then(() => { draw(); openAt(); }, draw); else openAt();
  }
  // 통합검색 등에서 바로 올 때 (약속: hub.js 의 JamHub.open)
  function openAt() {
    const o = window.JamOpenAt; if (!o || o.k !== 'quest' || o.tab !== 'unlock' || !D || !body) return; window.JamOpenAt = null; if (+o.duty && byId.get(+o.duty)) { S.past = true; pickGoal(+o.duty); setTimeout(() => { const e = body && body.querySelector('[data-uroute]'); if (e) window.JamHub.flash(e.firstElementChild || e); }, 350); return; } const q = +o.q || 0; if (!q) return;
    const ds = byQ.get(q); if (ds && ds.length) { select(selOf(ds[0]), true); return; } // 임무를 바로 여는 퀘스트: 노선도의 그 역
    // 가는 길에 있는 퀘스트: 그 퀘스트를 지나는 가장 짧은 길을 펼치고 그 칸을 표시
    let b = null; D.D.forEach(d => { if (!d[6]) return; const s = route(d[0]).steps, i = s.findIndex(x => x.q === q); if (i >= 0 && (!b || s.length - i < b[1])) b = [d[0], s.length - i]; });
    // 메인 퀘스트는 한 줄로 접혀 있으니, 그 뒤로 가장 먼저 열리는 곳을 보여 줌
    if (!b && D.Q[q] && D.Q[q][9]) D.D.forEach(d => { if (!d[6]) return; const m = route(d[0]).steps[0], n = m && m.m ? D.Q[m.q][10] : 0; if (n >= D.Q[q][10] && (!b || n < b[1])) b = [d[0], n]; });
    if (b) { S.past = true; pickGoal(b[0]); S.past = true; drawRoute(); setTimeout(() => { const e = body && [...body.querySelectorAll('[data-uroute] .unw,[data-uroute] .ukp')].find(x => { const n = x.querySelector('.ugq,h3'); return n && n.textContent.includes('「' + D.Q[q][0] + '」'); }) || body.querySelector('[data-uroute] .unw,[data-uroute] .urf'); if (e) window.JamHub.flash(e); }, 350); }
  }
  addEventListener('jam:openat', openAt);
  function unmount() {
    if (io) { io.disconnect(); io = null; } clearTimeout(qT); clearTimeout(gT); clearTimeout(zT); document.removeEventListener('click', onDoc); removeEventListener('resize', onSize);
    if (root) { root.removeEventListener('click', onClick); root.removeEventListener('pointerdown', onDown); root.removeEventListener('input', onInput); root.removeEventListener('keydown', onKey); root.removeEventListener('toggle', onToggle, true); root.removeEventListener('focusin', onFocus); }
    root = body = null; if (host) host.innerHTML = ''; host = null;
  }
  addEventListener('storage', e => { if (e.key === KEY && root && D) { done = rd(KEY, {}); if (!done || typeof done !== 'object' || Array.isArray(done)) done = {}; PS = null; drawRoute(); drawView(); } });
  window.JamUnlock = { mount, unmount, load, _data: () => D, _line: (x, g) => line(x, g) };
})();
