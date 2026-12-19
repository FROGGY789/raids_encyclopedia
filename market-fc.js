/* 장터 · 🏠 우리 부대 (함께 팔기)
 * 관리자가 묶은 부대원끼리 「누가 무엇을 팔고 있는지」 서로 보여 줌 (겹치는 장사 피하기).
 * - 각자 설정에서 집사 이름 + 서버만 적으면 됨. 매물은 거래소 매물 목록에서 자동으로 찾음.
 * - 찾아보는 템 = 부대원 모두의 ⭐ 즐겨찾기 · 📈 트래킹 · 🛒 장바구니 템 (각자 목록을 계정 서버에 올려 둠).
 * - 화면엔 집사 이름 대신 부대원 닉네임만 보여 줌. 부대 밖 판매자는 이름을 아예 안 다룸.
 * 계정 서버: GET /api/fc · PUT /api/fc/me { ret, items } (JamAuth.fcGet / fcSave)
 * 다른 탭(시세 검색 · 제작 수익)은 window.JamMarketFC.who / sellers / fetch 로 배지를 붙임. */
(function () {
  'use strict';
  const UNI = 'https://universalis.app/api/v2', HQ_OFF = 10000000, TTL = 5 * 60e3, UKEY = 'jamkeon.mkt.fcUi';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const gil = n => n == null ? '–' : Math.round(n).toLocaleString('ko-KR');
  const AU = () => window.JamAuth && window.JamAuth.active ? window.JamAuth : null;
  let A = null, st = null, stAt = 0, stP = null, map = new Map();
  const cache = new Map(); // 템 번호 → { t, L: [{ w, wn, p, q, hq, fc }] }
  const key = (n, w) => String(n || '').trim().toLowerCase() + '@' + String(w || '');

  /* ---------- 부대 정보 ---------- */
  function build() {
    map = new Map();
    const F = st && st.fc;
    (F && F.members || []).forEach(m => (m.ret || []).forEach(r => map.set(key(r.n, r.w), { nick: m.nick, me: !!m.me })));
    const me = AU() && AU().user;
    (st && st.ret || []).forEach(r => map.set(key(r.n, r.w), { nick: me ? me.nick : '나', me: true }));
  }
  function load(force) {
    const au = AU();
    if (!au || !au.ready || !au.fcGet) { st = { fc: null, off: true }; build(); return Promise.resolve(st); }
    if (!force && st && Date.now() - stAt < TTL) return Promise.resolve(st);
    return stP || (stP = au.fcGet().then(r => { st = r || { fc: null }; stAt = Date.now(); build(); return st; }, () => { st = st || { fc: null, off: true }; build(); return st; }).finally(() => { stP = null; }));
  }
  const on = () => !!(st && st.fc && !st.off);
  const canW = () => { const au = AU(); return !!au && au.can('market.fc') === 'w'; };
  // 집사 이름 · 서버 → { nick, me } (부대 사람이 아니면 null)
  const who = (n, wn) => map.get(key(n, wn)) || null;

  /* ---------- 내 목록 (즐겨찾기 · 트래킹 · 장바구니) → 계정 서버 ---------- */
  const rd = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  function myIds() {
    const s = new Set();
    rd('jamkeon.mkt.track').forEach(o => { if (+o.id) s.add(+o.id % HQ_OFF); });
    rd('jamkeon.mkt.fav').forEach(o => { const i = o.rid != null ? +o.item : +o.id; if (i) s.add(i % HQ_OFF); });
    rd('jamkeon.mkt.cart').forEach(o => { const i = +o.item || +o.id; if (i) s.add(i % HQ_OFF); });
    (st && st.sell || []).forEach(i => s.add(+i));
    return [...s].slice(0, 300);
  }
  let syT = 0;
  function syncItems() {
    clearTimeout(syT);
    syT = setTimeout(() => {
      if (!on() || !canW()) return;
      const ids = myIds(), old = (st.items || []).slice().sort((a, b) => a - b).join();
      if (ids.slice().sort((a, b) => a - b).join() === old) return;
      AU().fcSave({ items: ids }).then(r => { st.items = r.items || ids; const m = (st.fc.members || []).find(x => x.me); if (m) m.items = st.items; }).catch(() => {});
    }, 2500);
  }
  addEventListener('jam:mkt-track', syncItems);
  addEventListener('jam:mkt-cart', syncItems);

  /* ---------- 매물 받기 (100개씩 · 5분 보관) ---------- */
  function wname(o) {
    const S = (A && A.meta() || {}).servers || [], s = S.find(x => x.key === String(o.worldID));
    return s ? s.name : (o.worldName || '?');
  }
  async function fetchL(ids) {
    const need = [...new Set(ids.map(i => +i % HQ_OFF).filter(Boolean))].filter(i => { const c = cache.get(i); return !c || Date.now() - c.t > TTL; });
    if (need.length) {
      const dc = encodeURIComponent((A && A.meta() || {}).dc || '한국');
      for (let i = 0; i < need.length; i += 100) {
        const part = need.slice(i, i + 100);
        const r = await fetch(`${UNI}/${dc}/${part.join(',')}?listings=100&entries=0`).then(x => x.status === 404 ? {} : x.ok ? x.json() : Promise.reject(new Error('시세 서버 응답 ' + x.status)));
        const items = part.length === 1 ? { [part[0]]: r } : (r.items || {});
        part.forEach(id => {
          const it = items[id] || {};
          // 판매자 이름은 여기서 부대원 닉네임으로만 바꾸고 버림
          const L = (it.listings || []).map(o => { const wn = wname(o); return { w: String(o.worldID), wn, p: o.pricePerUnit, q: o.quantity, hq: !!o.hq, fc: who(o.retainerName, wn) }; }).sort((a, b) => a.p - b.p);
          cache.set(id, { t: Date.now(), L });
        });
      }
    }
    return ids.map(i => cache.get(+i % HQ_OFF));
  }
  // 받아 둔 매물로 부대 판매 현황 (안 받았으면 null)
  function sellers(id) {
    const c = cache.get(+id % HQ_OFF); if (!c) return null;
    const mine = c.L.filter(o => o.fc && o.fc.me), mates = c.L.filter(o => o.fc && !o.fc.me);
    const reg = regOf(id), nicks = [...new Set(mates.map(o => o.fc.nick).concat(reg))];
    return { L: c.L, low: c.L[0] || null, mine, mates, nicks, reg, meReg: isSell(id) };
  }

  /* ---------- 🏠 내가 파는 템 (직접 등록 · 부대원에게 공유) ---------- */
  const isSell = id => !!(st && (st.sell || []).includes(+id % HQ_OFF));
  // 부대원(나 빼고)이 「판매 중」으로 등록한 템 → 닉네임들
  const regOf = id => ((st && st.fc && st.fc.members) || []).filter(m => !m.me && (m.sell || []).includes(+id % HQ_OFF)).map(m => m.nick);
  function sellBtn(id) {
    id = +id % HQ_OFF; if (!id || !on() || !canW()) return '';
    const v = isSell(id);
    return `<button type="button" class="fsb${v ? ' on' : ''}" data-fsell="${id}" aria-pressed="${v}" title="부대원에게 「내가 파는 템」으로 보여요">🏠 ${v ? '판매 등록됨' : '내가 파는 템'}</button>`;
  }
  let sellBusy = false;
  async function toggleSell(id) {
    if (sellBusy || !on() || !canW()) return; sellBusy = true;
    const cur = (st.sell || []).slice(), v = !cur.includes(id), next = v ? cur.concat(id) : cur.filter(x => x !== id);
    st.sell = next; paintSell(id);
    try {
      const r = await AU().fcSave({ sell: next }); st.sell = r.sell || next;
      const m = (st.fc.members || []).find(x => x.me); if (m) m.sell = st.sell;
      if (A) A.toast(v ? '🏠 내가 파는 템으로 등록했어요 · 부대원에게 보여요' : '🏠 판매 등록을 뺐어요');
    } catch (e) { st.sell = cur; if (A) A.toast(e.message); }
    sellBusy = false; paintSell(id);
  }
  function paintSell(id) { document.querySelectorAll(`[data-fsell="${id}"]`).forEach(b => { const v = isSell(id); b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); b.textContent = '🏠 ' + (v ? '판매 등록됨' : '내가 파는 템'); }); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fsell]'); if (!b) return; e.preventDefault(); e.stopPropagation(); toggleSell(+b.dataset.fsell); }, true);

  /* ---------- 배지 (다른 탭에서도 씀) ---------- */
  function badge(s) {
    if (!s || (!s.mine.length && !s.meReg && !s.nicks.length)) return '';
    if ((s.mine.length || s.meReg) && !s.nicks.length) return '<span class="fcb me">🏠 내 매물</span>';
    if (s.nicks.length === 1) return `<span class="fcb">🏠 ${esc(s.nicks[0])} 판매 중</span>`;
    return `<span class="fcb">🏠 부대원 ${s.nicks.length}명 판매 중</span>`;
  }
  const CSS_ID = 'mkfc-css';
  function css() {
    if (document.getElementById(CSS_ID)) return;
    const el = document.createElement('style'); el.id = CSS_ID;
    el.textContent = `
.fcb{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;padding:1.5px 9px 0;border-radius:999px;background:#7c5cff;color:#fff;font-size:11.5px;font-weight:800;line-height:1;white-space:nowrap;word-break:keep-all;vertical-align:middle}
.fcb.me{background:#efeaff;color:#5b3fd9;box-shadow:inset 0 0 0 1px #d6cbff}
.fsb{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:1.5px 12px 0;border-radius:999px;border:1px solid #d6cbff;background:#f6f3ff;color:#5b3fd9;font-size:13px;font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;flex:none}
.fsb:hover{background:#ece6ff}.fsb.on{background:#7c5cff;border-color:#7c5cff;color:#fff}.fsb:focus-visible{outline:2px solid #4b3bd6;outline-offset:1px}
.fcw{display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;background:#f1edff;color:#3d2d9c;font-size:13px;font-weight:700;line-height:1.45;margin:0 0 10px}
.fcw i{font-style:normal;font-size:16px;flex:none}
.mkf{--fc:#7c5cff;--fcb:#f1edff;--line:#e7e4ef;--sub:#6f6c78;--up:#1f9d55;--dn:#e5484d}
.mkf .card{padding:18px 20px}
.mkf h3{margin:0 0 4px;font-size:17px}.mkf .s{color:var(--sub);font-size:12.5px;margin:0 0 14px;line-height:1.5}
.mkf .g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start;margin-bottom:16px}
.mkf .fch{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:var(--fcb)}
.mkf .fch b{font-size:15px;white-space:nowrap}.mkf .fch small{color:var(--sub);font-size:12px}
.mkf .mem{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.mkf .mem span{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:26px;padding:1.5px 10px 0;border-radius:999px;background:#fff;border:1px solid #ddd5ff;font-size:12.5px;font-weight:700;line-height:1;white-space:nowrap}
.mkf .mem span.no{color:#a6a1b5;border-style:dashed}
.mkf .rrow{display:grid;grid-template-columns:minmax(0,1fr) 120px 38px;gap:8px;margin-bottom:8px}
.mkf .rrow input,.mkf .rrow select{height:38px;border:1px solid var(--line);border-radius:10px;padding:0 12px;font:inherit;font-size:14px;background:#fbfaff;color:inherit;min-width:0;box-sizing:border-box}
.mkf .rrow button{height:38px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--sub);cursor:pointer;font-size:14px;display:inline-flex;align-items:center;justify-content:center;padding:0}
.mkf .rbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mkf .rbar button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:34px;padding:1.5px 14px 0;border-radius:10px;font:inherit;font-size:13px;font-weight:700;line-height:1;cursor:pointer;white-space:nowrap}
.mkf .rbar .add{border:1px dashed #c9c2e6;background:none;color:#5b4bdb}
.mkf .rbar .sv{border:0;background:#221d3d;color:#fff}.mkf .rbar .sv:disabled{opacity:.5;cursor:default}
.mkf .rbar small{color:var(--sub);font-size:12px}
.mkf .sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:14px}
.mkf .sum div{border-radius:14px;background:#f8f7fc;padding:12px 14px}.mkf .sum b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.mkf .sum small{color:var(--sub);font-size:12px;white-space:nowrap}
.mkf .sum .lo b{color:var(--up)}.mkf .sum .un b{color:var(--dn)}
.mkf .fil{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}
.mkf .fil button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:30px;padding:1.5px 12px 0;border-radius:999px;font:inherit;font-size:12.5px;font-weight:700;line-height:1;border:1px solid var(--line);color:var(--sub);background:none;cursor:pointer;white-space:nowrap}
.mkf .fil button.on{border-color:var(--fc);color:var(--fc);background:var(--fcb)}
.mkf .st{display:grid;grid-template-columns:40px minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:10px 4px;border-bottom:1px solid #f1eff6;cursor:pointer}
.mkf .st:hover{background:#faf9fd}
.mkf .st .ic{width:40px;height:40px;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#f3f1f8;font-size:20px}
.mkf .st .ic img{width:40px;height:40px;display:block}
.mkf .st .nm{min-width:0}.mkf .st .nm b{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.mkf .st .nm small{display:block;color:var(--sub);font-size:12px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkf .st .pr{text-align:right;font-weight:800;font-size:14.5px;white-space:nowrap;font-variant-numeric:tabular-nums}.mkf .st .pr small{display:block;font-weight:500;color:var(--sub);font-size:11.5px}
.mkf .st .ps{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}
.mkf .pill{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;padding:1.5px 10px 0;border-radius:999px;font-size:12px;font-weight:800;line-height:1;white-space:nowrap}
.mkf .pill.reg{background:#efeaff;color:#5b3fd9}.mkf .pill.lo{background:#e3f6eb;color:var(--up)}.mkf .pill.un{background:#fde7e7;color:var(--dn)}.mkf .pill.dup{background:#fff1d6;color:#a06a00}
.mkf .empty{padding:18px;text-align:center;color:var(--sub);font-size:13.5px;line-height:1.6}
.mkf .note{font-size:12px;color:var(--sub);margin:12px 0 0;line-height:1.55}
@media(max-width:760px){.mkf .g2{grid-template-columns:1fr}.mkf .st{grid-template-columns:36px minmax(0,1fr) auto}.mkf .st .ps{grid-column:2/-1;justify-content:flex-start}.mkf .st .ic,.mkf .st .ic img{width:36px;height:36px}}
@media(prefers-color-scheme:dark){.fsb{background:#262040;border-color:#4a3d8a;color:#cfc3ff}.fsb:hover{background:#2f2850}.fsb.on{background:#7c5cff;color:#fff}.mkf .pill.reg{background:#2c2550;color:#cfc3ff}.fcb.me{background:#2c2550;color:#cfc3ff;box-shadow:inset 0 0 0 1px #4a3d8a}.fcw{background:#262040;color:#cfc3ff}
.mkf{--fcb:#262040;--line:#34303f;--sub:#a29db0}.mkf .fch{background:var(--fcb)}.mkf .mem span{background:#1d1b24;border-color:#4a3d8a}.mkf .rrow input,.mkf .rrow select{background:#1d1b24}.mkf .rrow button{background:#1d1b24}.mkf .rbar .sv{background:#7c5cff}
.mkf .sum div{background:#211f29}.mkf .st{border-color:#2b2834}.mkf .st:hover{background:#221f2b}.mkf .st .ic{background:#2a2733}.mkf .pill.lo{background:#173826}.mkf .pill.un{background:#3d1f22}.mkf .pill.dup{background:#3a2e14;color:#e8b64a}}
/* 글씨 가운데: 줄 높이 = 알약 높이. padding-top 은 배율 80·90·100·125% 에서 픽셀로 재어 고름 (기본 1.5px · 잰 결과 짝수 높이 작은 글씨는 0 이 맞음) */
.fcb.fcb{line-height:22px;padding-top:0;padding-bottom:0}.fsb.fsb{line-height:30px;padding-top:0;padding-bottom:0}.mkf .mem.mem span{line-height:26px;padding-top:0;padding-bottom:0}
.mkf .rbar.rbar button{line-height:34px;padding-bottom:0}.mkf .fil.fil button{line-height:30px;padding-top:0;padding-bottom:0}.mkf .pill.pill{line-height:24px;padding-top:0;padding-bottom:0}
`;
    document.head.appendChild(el);
  }

  /* ---------- 🏠 우리 부대 탭 ---------- */
  let names = null;
  const loadNames = () => names ? Promise.resolve(names) : Promise.all([A.getJSON('track/items.json'), A.getJSON('track/more.json').catch(() => [])]).then(([a, b]) => (names = new Map(a.concat(b || []).map(([id, n]) => [+id, n]))));
  let ui = (() => { try { return Object.assign({ f: 'all' }, JSON.parse(localStorage.getItem(UKEY)) || {}); } catch (e) { return { f: 'all' }; } })();
  const saveUi = () => { try { localStorage.setItem(UKEY, JSON.stringify(ui)); } catch (e) {} };

  function retHtml() {
    const S = ((A.meta() || {}).servers || []).filter(s => s.key !== 'dc').map(s => s.name);
    const me = AU() && AU().user, R = (st.ret || []).length ? st.ret : [{ n: '', w: (me && me.server) || S[0] }], W = canW();
    return `<div class="card"><h3>내 집사</h3><p class="s">게임 안 집사 이름 그대로 적어 주세요. 부대원 화면엔 집사 이름 대신 내 닉네임이 보여요.</p>
      <div class="rlist">${R.map(r => `<div class="rrow"><input type="text" maxlength="20" autocomplete="off" spellcheck="false" aria-label="집사 이름" placeholder="집사 이름" value="${esc(r.n)}"${W ? '' : ' disabled'}><select aria-label="서버"${W ? '' : ' disabled'}>${S.map(n => `<option${n === r.w ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><button type="button" data-rx aria-label="이 집사 빼기"${W ? '' : ' disabled'}>✕</button></div>`).join('')}</div>
      <div class="rbar">${W ? '<button type="button" class="add" data-ra>+ 집사 추가</button><button type="button" class="sv" data-rs>저장</button>' : '<small>집사를 등록할 권한이 없어요</small>'}<small class="rst" aria-live="polite"></small></div>
      <p class="note">매물을 올린 뒤 다른 사람이 거래소 매물을 받아 와야 화면에 잡혀요 (보통 몇 분~몇 시간).</p></div>`;
  }
  function wireRet(el) {
    const list = el.querySelector('.rlist'), S = ((A.meta() || {}).servers || []).filter(s => s.key !== 'dc').map(s => s.name);
    const me = AU() && AU().user;
    const add = el.querySelector('[data-ra]');
    if (add) add.addEventListener('click', () => {
      if (list.children.length >= 10) return A.toast('집사는 10명까지예요');
      const d = document.createElement('div'); d.className = 'rrow';
      d.innerHTML = `<input type="text" maxlength="20" autocomplete="off" spellcheck="false" aria-label="집사 이름" placeholder="집사 이름"><select aria-label="서버">${S.map(n => `<option${n === ((me && me.server) || S[0]) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select><button type="button" data-rx aria-label="이 집사 빼기">✕</button>`;
      list.appendChild(d); d.querySelector('input').focus();
    });
    list.addEventListener('click', e => { const x = e.target.closest('[data-rx]'); if (!x) return; const row = x.closest('.rrow'); if (list.children.length > 1) row.remove(); else row.querySelector('input').value = ''; });
    const sv = el.querySelector('[data-rs]'), msg = el.querySelector('.rst');
    if (sv) sv.addEventListener('click', async () => {
      const ret = [...list.querySelectorAll('.rrow')].map(r => ({ n: r.querySelector('input').value.trim(), w: r.querySelector('select').value })).filter(r => r.n);
      sv.disabled = true; msg.textContent = '저장하는 중…';
      try {
        const r = await AU().fcSave({ ret, items: myIds() }); st.ret = r.ret || []; st.items = r.items || st.items;
        const m = (st.fc.members || []).find(x => x.me); if (m) { m.ret = st.ret; m.items = st.items; }
        build(); cache.clear();
        msg.textContent = st.ret.length < ret.length ? `저장했어요 · ${ret.length - st.ret.length}개는 이름이 짧거나 겹쳐서 뺐어요` : '저장했어요';
        draw();
      } catch (e) { msg.textContent = e.message; sv.disabled = false; }
    });
  }

  let host = null, seq = 0;
  async function draw() {
    if (!host || !host.isConnected) return;
    const my = ++seq;
    if (!on()) {
      host.innerHTML = `<div class="mkf"><div class="card"><div class="empty">아직 부대에 들어가 있지 않아요.<br>관리자에게 「장터 · 우리 부대」에 넣어 달라고 말해 주세요.</div></div></div>`;
      return;
    }
    const F = st.fc, members = F.members || [];
    const ids = [...new Set([].concat(myIds(), ...members.map(m => (m.items || []).concat(m.sell || []))))];
    host.innerHTML = `<div class="mkf"><div class="g2">
      <div class="card"><h3>우리 부대</h3><p class="s">같은 부대 사람끼리 누가 무엇을 팔고 있는지 서로 보여요.</p>
        <div class="fch"><span aria-hidden="true">🏠</span><div><b>${esc(F.name)}</b><br><small>부대원 ${members.length}명 · 찾아보는 템 ${ids.length}개</small></div></div>
        <div class="mem">${members.map(m => `<span class="${(m.ret || []).length ? '' : 'no'}" title="${(m.ret || []).length ? '집사 ' + m.ret.length + '명' : '집사 등록 전'}">${esc(m.nick)}${m.me ? ' (나)' : ''}</span>`).join('')}</div>
        <p class="note">찾아보는 템 = 부대원 모두의 ⭐ 즐겨찾기 · 📈 트래킹 · 🛒 장바구니 템이에요.</p></div>
      ${retHtml()}</div>
      <div class="card"><h3>부대 매장</h3><p class="s">부대원이 지금 올려 둔 매물 · 내 매물이 최저가인지 · 부대원끼리 겹치는지.</p><div class="sto"><div class="empty">매물 받는 중…</div></div></div></div>`;
    wireRet(host);
    const box = host.querySelector('.sto');
    if (!ids.length) { box.innerHTML = '<div class="empty">찾아볼 템이 없어요.<br>⭐ 즐겨찾기 · 📈 트래킹 · 🛒 장바구니에 템을 담으면 여기서 확인해요.</div>'; return; }
    try { await Promise.all([fetchL(ids), loadNames(), A.icons()]); } catch (e) { if (my === seq && box.isConnected) box.innerHTML = `<div class="empty">매물을 못 받았어요 · ${esc(e.message)}</div>`; return; }
    if (my !== seq || !box.isConnected) return;
    drawStore(box, ids);
  }
  function drawStore(box, ids) {
    const rows = ids.map(id => { const s = sellers(id); return s && (s.mine.length || s.mates.length || s.reg.length || s.meReg) ? { id, s } : null; }).filter(Boolean).map(({ id, s }) => {
      const myMin = s.mine.length ? s.mine[0].p : null, low = s.low ? s.low.p : null;
      return { id, s, myMin, low, lowest: myMin != null && low != null && myMin <= low, under: myMin != null ? myMin - low : 0, dup: s.mine.length > 0 && s.nicks.length > 0, n: names.get(id) || '#' + id };
    });
    const nMine = rows.filter(r => r.myMin != null), cnt = { lo: nMine.filter(r => r.lowest).length, un: nMine.filter(r => !r.lowest).length, dup: rows.filter(r => r.dup || r.s.nicks.length > 1).length };
    const F = { all: () => true, un: r => r.myMin != null && !r.lowest, dup: r => r.dup || r.s.nicks.length > 1, me: r => r.myMin != null };
    const list = rows.filter(F[ui.f] || F.all).sort((a, b) => (b.myMin != null) - (a.myMin != null) || (a.lowest - b.lowest) || a.n.localeCompare(b.n, 'ko'));
    const pills = r => [r.myMin != null ? (r.lowest ? '<span class="pill lo">최저가</span>' : `<span class="pill un">${gil(r.under)}길 밀림</span>`) : '', (r.dup || r.s.nicks.length > 1) ? '<span class="pill dup">부대원끼리 겹침</span>' : '', r.myMin == null && r.s.meReg ? '<span class="pill reg">🏠 판매 등록 · 매물 아직 안 잡힘</span>' : '', r.s.nicks.length ? badge({ mine: [], nicks: r.s.nicks }) : ''].join('');
    const sub = r => { const by = new Map(); r.s.mine.concat(r.s.mates).forEach(o => { const k = (o.fc.me ? '나' : o.fc.nick) + ' · ' + o.wn; by.set(k, (by.get(k) || 0) + o.q); }); const seen = new Set(r.s.mates.map(o => o.fc.nick)); return [...by].map(([k, q]) => `${k} ${gil(q)}개`).concat(r.s.reg.filter(n => !seen.has(n)).map(n => `${n} 판매 등록`)).join(' · ') || '판매 등록 · 매물 아직 안 잡힘'; };
    box.innerHTML = `<div class="sum"><div><b>${nMine.length}</b><small>내가 파는 템</small></div><div class="lo"><b>${cnt.lo}</b><small>최저가</small></div><div class="un"><b>${cnt.un}</b><small>밀림</small></div></div>
      <div class="fil" role="group" aria-label="보기">${[['all', '전체'], ['un', '밀린 것만'], ['dup', '부대원끼리 겹침'], ['me', '내 것만']].map(([k, t]) => `<button type="button" data-ff="${k}" class="${ui.f === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      ${list.map(r => `<div class="st" data-fid="${r.id}" role="button" tabindex="0"><span class="ic">${A.icon(r.id, '📦')}</span><span class="nm"><b>${esc(r.n)}</b><small>${esc(sub(r))}</small></span><span class="pr">${gil(r.myMin != null ? r.myMin : r.s.mates.length ? r.s.mates[0].p : null)}<small>최저 ${gil(r.low)}</small></span><span class="ps">${pills(r)}</span></div>`).join('') || `<div class="empty">${rows.length ? '이 보기에 맞는 템이 없어요' : '지금 부대원이 올려 둔 매물이 없어요'}</div>`}
      <p class="note">아무도 안 파는 템 ${ids.length - rows.length}개는 숨겼어요. 줄을 누르면 시세 검색으로 가요. 매물은 5분마다 새로 받아요.</p>`;
    box.querySelectorAll('[data-ff]').forEach(b => b.addEventListener('click', () => { ui.f = b.dataset.ff; saveUi(); drawStore(box, ids); }));
    const open = el => A.go('price', { id: +el.dataset.fid, n: names.get(+el.dataset.fid) || '' });
    box.querySelectorAll('[data-fid]').forEach(el => { el.addEventListener('click', () => open(el)); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(el); } }); });
  }

  window.JamMarketFC = {
    init(api) { A = api; css(); return load(!on()).then(s => { if (on()) syncItems(); return s; }); },
    load, on, who, sellers, badge, fetch: fetchL, canW, sellBtn, isSell,
    mount(el, api) { A = api; css(); host = el; el.innerHTML = '<div class="card msg">부대 정보 받는 중…</div>'; load(true).then(draw); }
  };
})();
