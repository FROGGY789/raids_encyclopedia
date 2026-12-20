/* ✅ 숙제 — 입구 「숙제」 아이콘 페이지
 *   window.JamHw.mount(el) / unmount() — hub.js 가 처음 누를 때 이 파일을 받아 부름 (quest.js 와 같은 구조)
 *   데이터: data/hw/tasks.json (R: 초기화 시각 · C: 분류 · T: 숙제 목록 · 시각은 모두 한국 시간)
 *   처음 들어오면 전체 목록에서 「내 숙제」를 고름 → 다음부터는 고른 것만, 초기화 시각별로 묶어 보여 줌
 *   저장: 로그인 + hw.sync 면 계정(/api/hw · 본인 것만), 아니면 이 브라우저(localStorage 'jamkeon.hw')
 *     서버 모양: p = 고른 id 쉼표 · d = 'id:분:횟수' 쉼표 (분 = 2020-01-01 UTC 부터 지난 분 · 36진수)
 */
(() => {
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.hw', EP = Date.UTC(2020, 0, 1), KST = 9 * 3600e3;
  const AU = () => !!(window.JamAuth && window.JamAuth.active);
  const sync = () => AU() && window.JamAuth.ready && window.JamAuth.user && window.JamAuth.can('hw.sync') === 'w';
  let host = null, root = null, cssEl = null, D = null, dLoad = null, S = null, tab = 'mine', pick = null, pk = 'd', addK = 'd', ask = null, tick = 0, saveT = 0, open = null, dirty = false;

  /* ---------- 저장 ---------- */
  function load() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') return { p: Array.isArray(o.p) ? o.p : null, d: o.d && typeof o.d === 'object' ? o.d : {}, c: cOk(o.c) }; } catch (e) {} return { p: null, d: {}, c: [] }; }
  // 내가 넣은 숙제: [id, 종류(d 일일 · w 주간 · t 타이머), 이름] — 서버도 같은 모양만 받음
  const cOk = c => Array.isArray(c) ? c.filter(x => Array.isArray(x) && /^u_[a-z0-9]{1,10}$/.test(x[0]) && ['d', 'w', 't'].includes(x[1]) && typeof x[2] === 'string' && x[2].trim() && x[2].length <= 30 && !/[<>]/.test(x[2])).slice(0, 40) : [];
  const UHRS = [1, 2, 4, 8, 12, 18, 24, 48];
  function mergeC() { if (!D) return; D.B = D.B || D.T; D.T = D.B.concat(S.c.map(([id, k, n]) => Object.assign({ id, n, r: k === 'w' ? 'w' : k === 't' ? 'tv' : 'd', c: 'my', u: k }, k === 't' ? { hrs: UHRS } : {}))); }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  const tok = () => { try { return (JSON.parse(localStorage.getItem('jamkeon.auth') || 'null') || {}).t || ''; } catch (e) { return ''; } };
  function call(method, path, data) {
    const t = tok();
    return fetch(String(window.JAM_AUTH_URL || '') + path, { method, headers: Object.assign({}, data ? { 'Content-Type': 'application/json' } : {}, t ? { Authorization: 'Bearer ' + t } : {}), body: data ? JSON.stringify(data) : undefined, cache: 'no-store' })
      .then(r => r.json().catch(() => ({})).then(j => { if (!r.ok) { const e = new Error((j && j.message) || '서버 응답 ' + r.status); e.status = r.status; throw e; } return j; }));
  }
  const enc = () => ({ p: (S.p || []).join(','), d: Object.keys(S.d).filter(id => /^[a-z0-9_]{1,24}$/.test(id) && valid(id)).map(id => `${id}:${S.d[id][0].toString(36)}:${Math.min(1295, S.d[id][1] || 1).toString(36)}`).join(','), c: S.c });
  function save() { keep(); badge(); if (!sync()) return; dirty = true; clearTimeout(saveT); saveT = setTimeout(() => { saveT = 0; call('PUT', '/api/hw', enc()).then(() => { dirty = false; badge(); }).catch(() => badge('저장 실패 — 이 브라우저에는 남아 있어요')); }, 700); }
  function pull() {
    if (!sync()) { badge(); return; }
    call('GET', '/api/hw').then(o => {
      if (!o) return;
      // 아직 서버에 못 올린 체크가 있으면 서버 것으로 덮지 않고 내 것을 다시 올림
      if (dirty || saveT) { save(); return; }
      if (typeof o.p === 'string') S.p = o.p ? o.p.split(',') : [];
      if (Array.isArray(o.c)) S.c = cOk(o.c);
      if (typeof o.d === 'string') { const d = {}; for (const t of o.d ? o.d.split(',') : []) { const [id, m, n] = t.split(':'); d[id] = [parseInt(m, 36), parseInt(n, 36)]; } S.d = d; }
      keep(); draw(); badge();
    }).catch(() => badge());
  }
  function badge(err) {
    const b = root && root.querySelector('.jhw .sv'); if (!b) return;
    if (err) { b.className = 'sv pl warn'; b.textContent = err; return; }
    b.className = 'sv pl ' + (sync() ? 'ok' : 'lo'); b.textContent = sync() ? '☁️ 계정에 저장' : '💾 이 브라우저에만 저장';
  }

  /* ---------- 초기화 시각 (한국 시간) ---------- */
  // 지금 기준 마지막 초기화 시각(ms) · 다음 초기화 시각(ms)
  // 타이머형(k:'t' · 집사 수행 임무 · 지도 채집): 체크한 때부터 hr 시간 동안만 완료로 침
  const KD = t => D.R[t.r].k === 'w' ? 'w' : 'd';
  function lastReset(rk, now) {
    const R = D.R[rk]; if (!R) return 0;
    if (R.k === 't') return now - R.hr * 3600e3;
    const k = new Date(now + KST); // 한국 시간을 UTC 칸에 넣어 계산
    let t = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), R.h, R.m || 0) - KST;
    if (R.k === 'w') { const dow = new Date(t + KST).getUTCDay(); t -= ((dow - R.dow + 7) % 7) * 864e5; if (t > now) t -= 7 * 864e5; }
    else if (t > now) t -= 864e5;
    return t;
  }
  const nextReset = (rk, now) => { const R = D.R[rk]; if (R && R.k === 't') { const ts = D.T.filter(t => t.r === rk && valid(t.id)).map(endAt); return ts.length ? Math.min(...ts) : now + R.hr * 3600e3; } return lastReset(rk, now) + (R && R.k === 'w' ? 7 : 1) * 864e5; };
  // 끝나는 시간을 직접 고르는 숙제(t.hrs · 텃밭 · 잠수함): d = [시작 분, 몇 시간]
  const endAt = t => { const R = D.R[t.r], v = S.d[t.id]; return v ? EP + v[0] * 60e3 + (t.hrs ? v[1] : R.hr) * 3600e3 : 0; };
  const tLeft = (t, now) => { const R = D.R[t.r]; return R && R.k === 't' && valid(t.id) ? endAt(t) - now : 0; };
  const valid = id => { const t = D && D.T.find(x => x.id === id), v = S.d[id]; if (!t || !v) return false; if (t.hrs) return endAt(t) > Date.now(); return EP + v[0] * 60e3 >= lastReset(t.r, Date.now()); };
  const doneN = t => valid(t.id) ? (t.hrs ? 1 : S.d[t.id][1] || 1) : 0;
  const isDone = t => doneN(t) >= (t.cnt || 1);
  function left(ms) {
    const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    if (d) return `${d}일 ${h}시간`; if (h) return `${h}시간 ${m}분`; return `${m}분 ${String(x).padStart(2, '0')}초`;
  }
  const hhmm = R => R.k === 't' ? `한 뒤 ${R.hr}시간마다` : `${R.k === 'w' ? '일월화수목금토'[R.dow] + '요일 ' : '매일 '}${R.h < 12 ? '오전' : '오후'} ${R.h % 12 || 12}시${R.m ? ' ' + R.m + '분' : ''}`;

  /* ---------- 그리기 ---------- */
  const mine = () => D.T.filter(t => S.p && S.p.includes(t.id));
  function where(t) {
    if (t.menu) return `📋 ${esc(t.menu)}`;
    if (!t.w) return '';
    return `📍 ${esc(t.w.z || '')}${t.w.npc ? ' · ' + esc(t.w.npc) : ''}${t.w.x != null ? ` <span class="xy">X ${t.w.x} Y ${t.w.y}</span>` : ''}`;
  }
  function ring(p) { return `<span class="ring" style="--hwp:${(p * 100).toFixed(1)}%"><b>${Math.round(p * 100)}%</b></span>`; }
  function head() {
    const M = mine(), now = Date.now();
    const dl = M.filter(t => D.R[t.r] && KD(t) === 'd'), wk = M.filter(t => D.R[t.r] && D.R[t.r].k === 'w');
    const dd = dl.filter(isDone).length, wd = wk.filter(isDone).length, p = dl.length ? dd / dl.length : 0;
    return `<div class="hd"><div><h1>숙제</h1><p>내가 할 일일·주간 숙제만 골라 두고 체크해요. 초기화 시각이 지나면 체크가 저절로 풀려요.</p></div><span class="sv pl"></span></div>
      ${S.p && S.p.length ? `<div class="sum">${ring(p)}<div class="st"><b>오늘 숙제 ${dl.length}개 중 ${dd}개</b><span>이번 주 ${wk.length}개 중 ${wd}개</span></div></div>` : ''}
      <div class="seg" role="tablist" aria-label="숙제 보기"><button type="button" data-tab="mine" class="${tab === 'mine' ? 'on' : ''}" role="tab" aria-selected="${tab === 'mine'}"><span>✅</span>내 숙제</button><button type="button" data-tab="pick" class="${tab === 'pick' ? 'on' : ''}" role="tab" aria-selected="${tab === 'pick'}"><span>📝</span>숙제 고르기</button></div>`;
  }
  function row(t) {
    const n = doneN(t), c = t.cnt || 1, dn = n >= c, op = open === t.id;
    return `<div class="it${dn ? ' d' : ''}${op ? ' op' : ''}" data-id="${esc(t.id)}">
      <button type="button" class="ck" data-ck="${esc(t.id)}" aria-pressed="${dn}" aria-label="${esc(t.n)} ${dn ? '완료 취소' : '완료'}"><i></i></button>
      ${t.ic ? `<img class="ic" src="${ICO(t.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="ic${t.u ? ' ui' : ''}">${t.u ? '⭐' : ''}</span>`}
      <button type="button" class="nm" data-op="${esc(t.id)}" aria-expanded="${op}"><b>${esc(t.n)}</b><small>${tLeft(t, Date.now()) > 0 ? `<span class="tl" data-tl="${esc(t.id)}">⏳ ${left(tLeft(t, Date.now()))} 뒤 다시</span>` : (t.u ? '⭐ 내가 넣은 숙제' : where(t) || esc(t.g || ''))}</small></button>
      ${c > 1 ? `<button type="button" class="pl cn${dn ? ' ok' : ''}" data-inc="${esc(t.id)}" aria-label="${esc(t.n)} ${n}/${c}번 · 한 번 더">${n}/${c}</button>` : ''}
      <div class="mo"><div>${t.lv ? `<p><b>조건</b>${esc(t.lv)}</p>` : ''}${t.g ? `<p><b>보상</b>${esc(t.g)}</p>` : ''}${t.tip ? `<p><b>요령</b>${esc(t.tip)}</p>` : ''}${c > 1 && n ? `<p><button type="button" class="lnk" data-rs="${esc(t.id)}">체크 지우기</button></p>` : ''}</div></div>
      ${ask === t.id ? `<div class="ask"><b>몇 시간 뒤에 끝나요?</b><div>${t.hrs.map(h => `<button type="button" class="hb" data-hr="${h}">${h >= 24 && h % 24 === 0 ? h / 24 + '일' : h + '시간'}</button>`).join('')}<label><input type="number" min="1" max="999" inputmode="numeric" placeholder="직접" aria-label="직접 넣기 (시간)">시간</label><button type="button" class="hb ok" data-hr="0">확인</button><button type="button" class="lnk" data-ask0="1">취소</button></div></div>` : ''}</div>`;
  }
  function mineView() {
    const M = mine(), now = Date.now();
    if (!M.length) return `<div class="card emp"><b>아직 고른 숙제가 없어요</b><p>「숙제 고르기」에서 내가 매일·매주 할 것만 골라 주세요.</p><button type="button" class="bt pri" data-tab="pick">숙제 고르러 가기</button></div>`;
    const G = {}; for (const t of M) (G[t.r] = G[t.r] || []).push(t);
    const ks = Object.keys(G).sort((a, b) => nextReset(a, now) - nextReset(b, now));
    return `<div class="grid">${ks.map(rk => { const R = D.R[rk], L = G[rk], dn = L.filter(isDone).length;
      return `<section class="card grp ${R.k === 'w' ? 'wk' : 'dl'}"><div class="gh"><span class="pl tg">${R.k === 'w' ? '주간' : '일일'}</span><b>${esc(R.t)}</b><small>${hhmm(R)}</small>${R.k === 't' ? `<span class="cd tm">${L.length - dn ? `지금 ${L.length - dn}개 할 수 있어요` : `${left(nextReset(rk, now) - now)} 뒤`}</span>` : `<span class="cd" data-rk="${esc(rk)}">${left(nextReset(rk, now) - now)}</span>`}</div>
        <div class="gp"><i style="width:${L.length ? dn / L.length * 100 : 0}%"></i></div>${L.map(row).join('')}</section>`; }).join('')}</div>`;
  }
  // 분류 색 (퀘스트판 카드 띠 · 넣은 카드 테두리 · 버튼)
  const CC = { my: '#0ea5e9', rl: '#6366f1', qs: '#f59e0b', gs: '#ec4899', hu: '#ef4444', wk: '#10b981', rd: '#8b5cf6' };
  function pcard(t, on) {
    const c = D.C.find(x => x[0] === t.c) || ['', '', ''], R = D.R[t.r];
    const rw = (t.g || '').split(/\s*·\s*/).filter(Boolean);
    return `<div class="cc${on ? ' on' : ''}" style="--c:${CC[t.c] || '#6366f1'}">
      <div class="top"><span>${esc(c[2])} ${esc(c[1])}</span><span class="pl ${R.k === 'w' ? 'wkp' : 'dlp'}">${R.k === 'w' ? '주간' : '일일'}</span></div>
      <div class="mid">${t.ic ? `<img src="${ICO(t.ic)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<span class="noi">📋</span>'}<div><b>${esc(t.n)}</b><small>${t.u ? `⭐ 내가 넣은 숙제 · ${t.u === 't' ? '끝나는 시간을 골라요' : hhmm(R)}` : where(t)}</small></div></div>
      <div class="tg2">${t.cnt > 1 ? `<span class="pl n">${R.k === 'w' ? '주' : '하루'} ${t.cnt}번</span>` : ''}${t.def ? '<span class="pl rc">추천</span>' : ''}${t.lv ? `<span class="lv">🔓 ${esc(t.lv)}</span>` : ''}</div>
      ${rw.length ? `<div class="rw"><em>보상</em>${rw.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      ${t.tip ? `<p class="tip">💡 ${esc(t.tip)}</p>` : ''}
      <button type="button" class="put" data-pk="${esc(t.id)}" aria-pressed="${on}">${on ? '✓ 내 숙제에 넣음' : '+ 내 숙제에 넣기'}</button>${t.u ? `<button type="button" class="del" data-del="${esc(t.id)}">지우기</button>` : ''}</div>`;
  }
  function pickView() {
    const sel = new Set(pick), L = D.T.filter(t => D.R[t.r] && KD(t) === pk);
    const nD = D.T.filter(t => D.R[t.r] && KD(t) === 'd'), nW = D.T.filter(t => D.R[t.r] && D.R[t.r].k === 'w');
    const cnt = A => A.filter(t => sel.has(t.id)).length;
    const cats = D.C.filter(c => c[0] === 'my' || L.some(t => t.c === c[0]));
    const kk = pk === 'w' ? 'w' : addK === 't' ? 't' : 'd';
    const addCard = `<div class="cc add" style="--c:${CC.my}"><div class="top"><span>✏️ 직접 넣기</span><span class="pl ${pk === 'w' ? 'wkp' : 'dlp'}">${pk === 'w' ? '주간' : '일일'}</span></div>
      <div class="af"><input type="text" maxlength="30" placeholder="${pk === 'w' ? '예: 친구들이랑 영식 돌기' : '예: 부대 상자 정리'}" aria-label="숙제 이름">
      ${pk === 'w' ? '<p class="ak">매주 화요일 오후 5시에 체크가 풀려요.</p>' : `<div class="ak" role="radiogroup" aria-label="언제 풀릴지"><button type="button" data-ak="d" role="radio" aria-checked="${kk === 'd'}" class="${kk === 'd' ? 'on' : ''}">매일 0시에 풀림</button><button type="button" data-ak="t" role="radio" aria-checked="${kk === 't'}" class="${kk === 't' ? 'on' : ''}">끝나는 시간 고르기</button></div>`}
      ${S.c.length >= 40 ? '<p class="ak">40개까지 넣을 수 있어요.</p>' : ''}</div>
      <button type="button" class="put mk" data-add="${kk}"${S.c.length >= 40 ? ' disabled' : ''}>+ 만들어서 넣기</button></div>`;
    return `<div class="pk"><div class="pkh"><div><b>내 숙제 고르기</b><p>카드마다 하는 곳 · 보상 · 요령이 있어요. 매일·매주 할 것만 「내 숙제에 넣기」를 눌러 주세요.</p></div>
      <div class="pkb"><button type="button" class="bt" data-pa="def">추천만</button><button type="button" class="bt" data-pa="all">이 탭 전부</button><button type="button" class="bt" data-pa="none">이 탭 모두 빼기</button></div></div>
      <div class="seg sub" role="tablist" aria-label="일일 · 주간"><button type="button" data-pt="d" class="${pk === 'd' ? 'on' : ''}" role="tab" aria-selected="${pk === 'd'}"><span>📅</span>일일 숙제 <i class="pl c">${cnt(nD)}/${nD.length}</i></button><button type="button" data-pt="w" class="${pk === 'w' ? 'on' : ''}" role="tab" aria-selected="${pk === 'w'}"><span>🗓️</span>주간 숙제 <i class="pl c">${cnt(nW)}/${nW.length}</i></button></div>
      ${cats.map(c => { const C = L.filter(t => t.c === c[0]);
        return `<div class="cat"><div class="ch">${esc(c[2] || '')} ${esc(c[1])} <small>${cnt(C)}/${C.length}</small></div><div class="gc">${c[0] === 'my' ? addCard : ''}${C.map(t => pcard(t, sel.has(t.id))).join('')}</div></div>`; }).join('')}
      <div class="pkf"><span>일일 ${cnt(nD)}개 · 주간 ${cnt(nW)}개 골랐어요</span><button type="button" class="bt pri" data-pa="ok">다 골랐어요</button></div></div>`;
  }
  function draw() {
    if (!root) return;
    if (!D) { root.innerHTML = '<div class="jhw"><div class="card emp">숙제 목록 받는 중…</div></div>'; return; }
    mergeC();
    if (S.p == null) tab = 'pick';
    if (tab === 'pick' && !pick) pick = S.p == null ? D.T.filter(t => t.def).map(t => t.id) : S.p.slice();
    root.innerHTML = `<div class="jhw">${head()}${tab === 'pick' ? pickView() : mineView()}</div>`;
    badge();
  }
  function tickCd() {
    if (!root || !D) return; const now = Date.now(); let reset = false;
    root.querySelectorAll('.cd[data-rk]').forEach(e => { const ms = nextReset(e.dataset.rk, now) - now; if (ms <= 1000) reset = true; e.textContent = left(ms); });
    root.querySelectorAll('.tl[data-tl]').forEach(e => { const t = D.T.find(x => x.id === e.dataset.tl), ms = t ? tLeft(t, now) : 0; if (ms <= 0) reset = true; else e.textContent = `⏳ ${left(ms)} 뒤 다시`; });
    if (reset) setTimeout(draw, 1500);
  }

  /* ---------- 누르기 ---------- */
  function onClick(ev) {
    const b = ev.target.closest('button'); if (!b || !root.contains(b)) return;
    if (b.dataset.tab) { tab = b.dataset.tab; pick = null; open = null; pk = 'd'; draw(); return; }
    if (b.dataset.hr) { const t = D.T.find(x => x.id === ask); if (t) { const h = Math.max(1, Math.min(1295, Math.round(+b.dataset.hr || +(root.querySelector('.ask input') || {}).value || 0))); if (h) { S.d[t.id] = [Math.floor((Date.now() - EP) / 60e3), h]; save(); } } ask = null; draw(); return; }
    if (b.dataset.ask0) { ask = null; draw(); return; }
    if (b.dataset.ck) { const t = D.T.find(x => x.id === b.dataset.ck); if (!t) return; const n = doneN(t), c = t.cnt || 1;
      if (t.hrs && !n) { ask = ask === t.id ? null : t.id; draw(); return; }
      if (n >= c) delete S.d[t.id]; else S.d[t.id] = [Math.floor((Date.now() - EP) / 60e3), c];
      save(); soft(t); return; }
    if (b.dataset.inc) { const t = D.T.find(x => x.id === b.dataset.inc); if (!t) return; const n = doneN(t), c = t.cnt || 1;
      if (n >= c) delete S.d[t.id]; else S.d[t.id] = [valid(t.id) ? S.d[t.id][0] : Math.floor((Date.now() - EP) / 60e3), n + 1];
      save(); soft(t); return; }
    if (b.dataset.rs) { delete S.d[b.dataset.rs]; save(); draw(); return; }
    if (b.dataset.op) { open = open === b.dataset.op ? null : b.dataset.op; root.querySelectorAll('.it').forEach(e => { const on = e.dataset.id === open; e.classList.toggle('op', on); const nm = e.querySelector('.nm'); if (nm) nm.setAttribute('aria-expanded', on); }); return; }
    if (b.dataset.pt) { pk = b.dataset.pt; draw(); return; }
    if (b.dataset.ak) { addK = b.dataset.ak; const v = (root.querySelector('.cc.add input') || {}).value || ''; draw(); const i = root.querySelector('.cc.add input'); if (i) { i.value = v; i.focus(); } return; }
    if (b.dataset.add) { addTask(b.dataset.add); return; }
    if (b.dataset.del) { const id = b.dataset.del; S.c = S.c.filter(x => x[0] !== id); delete S.d[id]; if (S.p) S.p = S.p.filter(x => x !== id); if (pick) pick = pick.filter(x => x !== id); save(); draw(); return; }
    if (b.dataset.pk) { const id = b.dataset.pk, on = !pick.includes(id); pick = pick.filter(x => x !== id); if (on) pick.push(id);
      const card = b.closest('.cc'); card.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.textContent = on ? '✓ 내 숙제에 넣음' : '+ 내 숙제에 넣기'; counts(); return; }
    if (b.dataset.pa) { const a = b.dataset.pa, inTab = t => D.R[t.r] && KD(t) === pk;
      if (a === 'def') pick = D.T.filter(t => t.def).map(t => t.id); else if (a === 'all') pick = [...new Set(pick.concat(D.T.filter(inTab).map(t => t.id)))]; else if (a === 'none') pick = pick.filter(id => { const t = D.T.find(x => x.id === id); return t && !inTab(t); });
      else if (a === 'ok') { S.p = D.T.filter(t => pick.includes(t.id)).map(t => t.id); pick = null; tab = 'mine'; save(); }
      draw(); }
  }
  // 체크만 바뀐 경우: 화면을 다시 그리지 않고 고칠 곳만 바꿈 (취소선·퍼센트 원이 부드럽게 움직이게)
  function soft(t) {
    const el = root.querySelector(`.it[data-id="${t.id}"]`);
    if (!el || D.R[t.r].k === 't' || ask) { draw(); return; }
    const n = doneN(t), c = t.cnt || 1, dn = n >= c;
    el.classList.toggle('d', dn);
    const ck = el.querySelector('.ck'); ck.setAttribute('aria-pressed', dn); ck.setAttribute('aria-label', `${t.n} ${dn ? '완료 취소' : '완료'}`);
    const cn = el.querySelector('.cn'); if (cn) { cn.textContent = `${n}/${c}`; cn.classList.toggle('ok', dn); cn.setAttribute('aria-label', `${t.n} ${n}/${c}번 · 한 번 더`); }
    const g = el.closest('.grp'); if (g) { const L = [...g.querySelectorAll('.it')].map(e => D.T.find(x => x.id === e.dataset.id)).filter(Boolean); const k = L.filter(isDone).length, bar = g.querySelector('.gp i'); if (bar) bar.style.width = (L.length ? k / L.length * 100 : 0) + '%'; }
    const M = mine(), dl = M.filter(x => D.R[x.r] && KD(x) === 'd'), wk = M.filter(x => D.R[x.r] && D.R[x.r].k === 'w'), dd = dl.filter(isDone).length, wd = wk.filter(isDone).length, p = dl.length ? dd / dl.length : 0;
    const rg = root.querySelector('.ring'); if (rg) { rg.style.setProperty('--hwp', (p * 100).toFixed(1) + '%'); rg.querySelector('b').textContent = Math.round(p * 100) + '%'; }
    const st = root.querySelector('.sum .st'); if (st) { st.querySelector('b').textContent = `오늘 숙제 ${dl.length}개 중 ${dd}개`; st.querySelector('span').textContent = `이번 주 ${wk.length}개 중 ${wd}개`; }
  }
  function addTask(k) {
    const i = root.querySelector('.cc.add input'), n = ((i && i.value) || '').replace(/[<>]/g, '').trim().slice(0, 30);
    if (!n) { if (i) { i.focus(); i.classList.add('er'); } return; }
    if (S.c.length >= 40 || !['d', 'w', 't'].includes(k)) return;
    let id; do { id = 'u_' + (Date.now() % 2176782336).toString(36) + Math.floor(Math.random() * 1296).toString(36); id = id.slice(0, 12); } while (S.c.some(x => x[0] === id));
    S.c.push([id, k, n]); if (pick && !pick.includes(id)) pick.push(id); if (S.p && !S.p.includes(id)) S.p.push(id);
    save(); draw();
  }
  function counts() {
    const sel = new Set(pick), c = k => { const A = D.T.filter(t => D.R[t.r] && KD(t) === k); return [A.filter(t => sel.has(t.id)).length, A.length]; };
    const d = c('d'), w = c('w'), tb = root.querySelectorAll('.seg.sub .c');
    if (tb[0]) tb[0].textContent = d[0] + '/' + d[1]; if (tb[1]) tb[1].textContent = w[0] + '/' + w[1];
    root.querySelectorAll('.pk .cat').forEach(ct => { const n = ct.querySelectorAll('.cc').length, on = ct.querySelectorAll('.cc.on').length, sm = ct.querySelector('.ch small'); if (sm) sm.textContent = on + '/' + n; });
    const f = root.querySelector('.pkf span'); if (f) f.textContent = `일일 ${d[0]}개 · 주간 ${w[0]}개 골랐어요`;
  }

  function data() { return dLoad || (dLoad = fetch('./data/hw/tasks.json?v=' + VER).then(r => { if (!r.ok) throw new Error('숙제 목록을 못 받았어요'); return r.json(); }).then(j => { D = j; return j; }).catch(e => { dLoad = null; throw e; })); }

  const CSS = `
.jhw-host{background:radial-gradient(60% 50% at 0% 0%,#fff1d6,transparent 70%),radial-gradient(50% 50% at 100% 10%,#e3f1ff,transparent 70%),#f6f5f8!important}
.jhw{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#e08a12;--card:#ffffffd6;--row:#f7f6fb;--ok:#16a36a;--okb:#e3f6ec;--dl:#b45309;--dlb:#fef3c7;--wk:#4338ca;--wkb:#e0e7ff;color:var(--ink);max-width:1480px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jhw .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 16px;flex-wrap:wrap;margin-bottom:16px}
.jhw h1{margin:0;font:700 50px/1 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jhw .hd p{margin:10px 0 0;color:var(--sub);font-size:14px}
.jhw.jhw .pl{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:1.5px 10px 0;border-radius:11px;font-size:12px;font-weight:700;white-space:nowrap;word-break:keep-all;flex:none}
.jhw .sv{background:#ffffffb0;border:1px solid var(--line);color:var(--sub);height:26px!important;line-height:26px!important;padding:1.5px 12px 0!important;border-radius:13px!important}
.jhw .sv.ok{color:var(--ok)}.jhw .sv.warn{color:#c2410c}
.jhw .sum{display:flex;align-items:center;gap:14px;margin:0 0 14px}
@property --hwp{syntax:'<percentage>';inherits:false;initial-value:0%}
.jhw .ring{width:62px;height:62px;border-radius:50%;background:conic-gradient(var(--pri) var(--hwp),#e9e6f1 0);display:inline-flex;align-items:center;justify-content:center;flex:none;transition:--hwp .8s cubic-bezier(.3,.7,.2,1)}
.jhw .ring b{width:48px;height:48px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:14px;font-variant-numeric:tabular-nums}
.jhw .st{display:flex;flex-direction:column;gap:2px;white-space:nowrap}.jhw .st b{font-size:17px}.jhw .st span{color:var(--sub);font-size:13px}
.jhw .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin-bottom:16px}
.jhw .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;box-sizing:border-box;padding:1px 16px 0;line-height:34px;border-radius:999px;font-size:13.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap;transition:background .25s,color .25s}
.jhw .seg button.on{background:var(--ink);color:#fff;box-shadow:0 8px 18px -10px var(--ink)}
.jhw .seg button:focus-visible,.jhw button:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jhw .card{background:var(--card);border:1px solid #fff;border-radius:18px;box-shadow:0 14px 40px -30px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.jhw .emp{padding:34px 20px;text-align:center;color:var(--sub)}.jhw .emp b{display:block;color:var(--ink);font-size:16px;margin-bottom:6px}.jhw .emp p{margin:0 0 14px}
.jhw .bt{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:34px;line-height:34px;padding:1.5px 14px 0;border-radius:10px;background:#fff;border:1px solid var(--line);font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.jhw .bt.pri{background:var(--ink);border-color:var(--ink);color:#fff}
.jhw .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:14px;align-items:start}
.jhw .grp{padding:12px 12px 6px}
.jhw .gh{display:flex;align-items:center;gap:8px;padding:2px 4px 8px;white-space:nowrap;min-width:0}
.jhw .gh b{font-size:15px}.jhw .gh small{color:var(--sub);font-size:12px;overflow:hidden;text-overflow:ellipsis}
.jhw .gh .cd{margin-left:auto;font-weight:800;font-variant-numeric:tabular-nums}.jhw .gh .cd.tm{font-size:12.5px}.jhw .tl{color:var(--dl);font-weight:700;font-variant-numeric:tabular-nums}
.jhw .dl .tg{background:var(--dlb);color:var(--dl)}.jhw .dl .cd{color:var(--dl)}
.jhw .wk .tg{background:var(--wkb);color:var(--wk)}.jhw .wk .cd{color:var(--wk)}
.jhw .gp{height:4px;border-radius:2px;background:#ece9f4;margin:0 4px 6px;overflow:hidden}.jhw .gp i{display:block;height:100%;border-radius:2px;background:var(--ok);transition:width .5s cubic-bezier(.3,.7,.2,1)}
.jhw .it{display:grid;grid-template-columns:32px 30px minmax(0,1fr) auto;align-items:center;gap:8px;padding:7px 4px;border-top:1px solid var(--line)}
.jhw .ck{all:unset;width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:50%}
.jhw .ck i{width:20px;height:20px;border-radius:50%;border:2px solid #c9c4d8;box-sizing:border-box;position:relative;transition:background .25s,border-color .25s,transform .25s}
.jhw .d .ck i{animation:hwpop .35s ease}@keyframes hwpop{50%{transform:scale(1.2)}}
.jhw .d .ck i{background:var(--ok);border-color:var(--ok)}
.jhw .ck i::after{content:"";position:absolute;left:5px;top:2px;width:5px;height:9px;border:solid #fff;border-width:0 2.4px 2.4px 0;transform:rotate(45deg) scale(0);transition:transform .25s .05s}.jhw .d .ck i::after{transform:rotate(45deg) scale(1)}
.jhw .ic{width:30px;height:30px;border-radius:7px;object-fit:contain;display:block}
.jhw .nm{all:unset;display:flex;flex-direction:column;gap:1px;min-width:0;cursor:pointer}
.jhw .nm b{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;align-self:flex-start;max-width:100%;background:linear-gradient(#b8b4c6,#b8b4c6) 0 56%/0% 1.6px no-repeat;transition:background-size .45s cubic-bezier(.4,0,.2,1),color .35s}
.jhw .nm small{color:var(--sub);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jhw .ic.ui{display:inline-flex;align-items:center;justify-content:center;font-size:17px;background:#e0f2fe}
.jhw .xy{font-variant-numeric:tabular-nums}
.jhw .d .nm b{color:#9a96aa;background-size:100% 1.6px}
.jhw.jhw .cn{border:0;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;line-height:22px;padding:0 10px;border-radius:11px;font-size:12px;font-weight:700;white-space:nowrap;background:#f0eef6;color:var(--sub);font-variant-numeric:tabular-nums;cursor:pointer;transition:background .2s}.jhw .cn:hover{background:#e4e0ef}.jhw .cn.ok{background:var(--okb);color:var(--ok)}
.jhw .mo{grid-column:3/-1;display:grid;grid-template-rows:0fr;transition:grid-template-rows .3s ease}
.jhw .mo>div{overflow:hidden;min-height:0}
.jhw .op .mo{grid-template-rows:1fr}
.jhw .mo p{margin:4px 0;font-size:13px;line-height:19px;color:#4b4760}.jhw .mo p b{display:inline-block;min-width:38px;color:var(--ink);margin-right:6px}
.jhw .ask{grid-column:2/-1;margin:4px 0 4px;padding:10px 12px;border-radius:12px;background:#fff7e6;border:1px solid #fde3a7}
.jhw .ask b{display:block;font-size:13px;margin-bottom:6px}.jhw .ask>div{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.jhw .hb{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:27px;padding:1.5px 11px 0;border-radius:9px;background:#fff;border:1px solid #f3d38a;font-weight:700;font-size:12.5px;cursor:pointer;white-space:nowrap}
.jhw .hb.ok{background:var(--ink);border-color:var(--ink);color:#fff}
.jhw .ask label{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;font-weight:700;white-space:nowrap}.jhw .ask input{width:62px;height:30px;box-sizing:border-box;border:1px solid #f3d38a;border-radius:9px;padding:0 8px;font:inherit}
.jhw .lnk{all:unset;color:var(--pri);font-weight:700;cursor:pointer;font-size:12.5px}
.jhw .pk{padding:4px 0}
.jhw .pkh{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:12px}.jhw .pkh b{font-size:19px}.jhw .pkh p{margin:5px 0 0;color:var(--sub)}
.jhw .pkb{display:flex;gap:6px;flex-wrap:wrap}
.jhw .seg.sub{margin-bottom:10px}.jhw .seg.sub button{height:40px;line-height:40px;font-size:14.5px;padding:1px 18px 0}
.jhw .seg.sub .c{font-style:normal;background:#0000000f;color:inherit;height:22px!important;padding:0 8px!important;font-variant-numeric:tabular-nums}
.jhw .seg.sub button.on .c{background:#ffffff2e}
.jhw .cat{margin:14px 0 4px}.jhw .ch{font-size:15px;font-weight:800;margin:0 0 8px;white-space:nowrap}.jhw .ch small{color:var(--sub);font-weight:600;font-size:13px;margin-left:4px}
.jhw .gc{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px;align-items:stretch}
.jhw .cc{background:#fff;border-radius:16px;overflow:hidden;border:2px solid #ebe8f3;display:flex;flex-direction:column;transition:border-color .25s,box-shadow .25s,transform .25s}
.jhw .cc:hover{transform:translateY(-2px)}
.jhw .cc.on{border-color:var(--c);box-shadow:0 12px 26px -18px var(--c)}
.jhw .cc .top{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;background:color-mix(in srgb,var(--c) 13%,#fff);font-size:12.5px;font-weight:800;color:color-mix(in srgb,var(--c) 70%,#000);white-space:nowrap}
.jhw .dlp{background:var(--dlb);color:var(--dl)}.jhw .wkp{background:var(--wkb);color:var(--wk)}
.jhw .cc .mid{display:flex;gap:12px;align-items:center;padding:14px 12px 8px;min-width:0}
.jhw .cc .mid img,.jhw .cc .noi{width:56px;height:56px;flex:none;object-fit:contain}.jhw .cc .noi{display:flex;align-items:center;justify-content:center;font-size:30px;background:#f6f4fb;border-radius:12px}
.jhw .cc .mid>div{min-width:0}.jhw .cc .mid b{font-size:16.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:22px}
.jhw .cc .mid small{font-size:12.5px;color:var(--sub);display:block;margin-top:3px;line-height:17px}
.jhw .cc .tg2{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:0 12px 8px}
.jhw .n{background:#f0eef6;color:var(--sub)}.jhw .rc{background:#dcfce7;color:#15803d}.jhw .cc .lv{font-size:12px;color:var(--sub)}
.jhw .cc .rw{display:flex;flex-wrap:wrap;gap:4px;padding:0 12px 8px;align-items:center}.jhw .cc .rw em{font-style:normal;font-size:12px;font-weight:800;color:var(--sub);margin-right:2px}
.jhw .cc .rw span{background:#f6f4fb;border-radius:8px;height:24px;line-height:24px;padding:1.5px 8px 0;box-sizing:border-box;display:inline-flex;align-items:center;font-size:12.5px;font-weight:650;white-space:nowrap}
.jhw .cc .tip{font-size:13px;color:#4b4760;padding:0 12px 10px;margin:0;line-height:19px}
.jhw .cc .put{all:unset;box-sizing:border-box;margin:auto 12px 12px;height:38px;line-height:32px;padding-top:1.5px;border-radius:11px;border:1.5px dashed #cfc9de;background:#fff;font-weight:800;font-size:13.5px;color:var(--sub);text-align:center;cursor:pointer;transition:background .25s,color .25s,border-color .25s}
.jhw .cc.on .put{border:1.5px solid var(--c);background:var(--c);color:#fff}
.jhw .cc.add{border-style:dashed;border-color:color-mix(in srgb,var(--c) 45%,#fff)}
.jhw .af{padding:14px 12px 8px;display:flex;flex-direction:column;gap:8px}
.jhw .af input{height:40px;box-sizing:border-box;border:1.5px solid var(--line);border-radius:11px;padding:0 12px;font:inherit;font-size:14.5px;background:#fff;color:var(--ink);outline:none}
.jhw .af input:focus{border-color:var(--c)}.jhw .af input.er{border-color:#ef4444}
.jhw .ak{display:flex;gap:6px;flex-wrap:wrap;margin:0;font-size:12.5px;color:var(--sub)}
.jhw .ak button{all:unset;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;line-height:28px;padding:0 11px;border-radius:9px;border:1px solid var(--line);background:#fff;font-weight:700;font-size:12.5px;color:var(--sub);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,border-color .2s}
.jhw .ak button.on{background:var(--c);border-color:var(--c);color:#fff}
.jhw .cc .put.mk{border:1.5px solid var(--c);background:var(--c);color:#fff;line-height:35px;padding-top:0}.jhw .cc .put.mk[disabled]{opacity:.5;cursor:default}
.jhw .cc .del{all:unset;align-self:center;margin:-4px 0 10px;font-size:12.5px;font-weight:700;color:var(--sub);cursor:pointer}.jhw .cc .del:hover{color:#ef4444}
.jhw .pkf{position:sticky;bottom:12px;display:flex;align-items:center;justify-content:flex-end;gap:12px;margin-top:14px;padding:10px 12px;border-radius:14px;background:#ffffffe8;border:1px solid var(--line);box-shadow:0 10px 30px -20px #2a2a6a}
.jhw .pkf span{font-weight:700;color:var(--sub);white-space:nowrap}
@media(max-width:760px){.jhw{padding:70px 16px 60px}.jhw h1{font-size:38px}.jhw .grid{grid-template-columns:1fr}.jhw .gh small{display:none}.jhw .gc{grid-template-columns:1fr}.jhw .seg.sub button{padding:1px 11px 0;font-size:13.5px;gap:4px}}
@media(prefers-reduced-motion:reduce){.jhw *{transition:none!important}}
@media(prefers-color-scheme:dark){
.jhw-host{background:radial-gradient(60% 50% at 0% 0%,#3a2a12,transparent 70%),radial-gradient(50% 50% at 100% 10%,#1d2d3f,transparent 70%),#15141b!important}
.jhw{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--row:#1d1b26;--okb:#173a28;--ok:#4ade80;--dl:#fbbf24;--dlb:#3a2e12;--wk:#a5b4fc;--wkb:#24264a}
.jhw .seg{background:#1f1d2880;border-color:#34313f}.jhw .seg button{color:#c9c5d8}.jhw .seg button.on{background:#eceaf3;color:#15141b}
.jhw .card{border-color:#34313f}.jhw .sv{background:#1f1d28b0}
.jhw .ring{background:conic-gradient(var(--pri) var(--hwp),#34313f 0)}.jhw .ring b{background:#1f1d28}
.jhw .gp{background:#2c2a36}.jhw .ck i{border-color:#5a566a}.jhw .d .nm b{color:#77738a}.jhw .nm b{background-image:linear-gradient(#77738a,#77738a)}
.jhw .cn{background:#2a2734}.jhw .mo p{color:#c9c5d8}
.jhw .bt{background:#2a2734;border-color:#3a3650;color:var(--ink)}.jhw .bt.pri{background:#eceaf3;color:#15141b}
.jhw .cc{background:#1f1d28;border-color:#34313f}.jhw .cc .top{background:color-mix(in srgb,var(--c) 22%,#1f1d28);color:color-mix(in srgb,var(--c) 55%,#fff)}.jhw .cc .rw span,.jhw .cc .noi{background:#2a2734}.jhw .cc .tip{color:#c9c5d8}.jhw .cc .put{background:#1f1d28;border-color:#4a4660}.jhw .n{background:#2a2734}.jhw .rc{background:#173a28;color:#4ade80}.jhw .seg.sub .c{background:#ffffff1a}
.jhw .pkf{background:#1f1d28f0}
.jhw .af input,.jhw .ak button{background:#1f1d28;border-color:#3a3650;color:var(--ink)}.jhw .cc.add{border-color:color-mix(in srgb,var(--c) 40%,#1f1d28)}
.jhw .ask{background:#2e2614;border-color:#5a4a1e}.jhw .hb,.jhw .ask input{background:#1f1d28;border-color:#5a4a1e;color:var(--ink)}.jhw .hb.ok{background:#eceaf3;color:#15141b}
}`;

  function mount(el) {
    host = el; S = load(); tab = S.p == null ? 'pick' : 'mine'; pick = null; open = null;
    if (!cssEl) { cssEl = document.createElement('style'); cssEl.id = 'jhw-css'; cssEl.textContent = CSS; document.head.appendChild(cssEl); }
    el.innerHTML = '<div class="jb-in jhw-root"></div>'; root = el.firstChild;
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('.cc.add input')) { ev.preventDefault(); const b = root.querySelector('[data-add]'); if (b) addTask(b.dataset.add); } });
    root.addEventListener('input', ev => { if (ev.target.matches('.cc.add input')) ev.target.classList.remove('er'); });
    draw();
    data().then(() => { draw(); pull(); }).catch(e => { root.innerHTML = `<div class="jhw"><div class="card emp">${esc(e.message)} — 새로고침 해 주세요.</div></div>`; });
    clearInterval(tick); tick = setInterval(tickCd, 1000);
    addEventListener('jam:auth', onAuth);
  }
  function onAuth() { if (root) pull(); }
  function unmount() { clearInterval(tick); tick = 0; removeEventListener('jam:auth', onAuth); if (saveT) { clearTimeout(saveT); saveT = 0; if (sync()) call('PUT', '/api/hw', enc()).catch(() => {}); } }
  window.JamHw = { mount, unmount, open: mount, hide: unmount, left: () => { if (!D || !S || !S.p) return 0; return mine().filter(t => !isDone(t)).length; } };
})();
