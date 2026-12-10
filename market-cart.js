/* market-cart.js — 💰 장터 「🛒 장바구니」 (6단계)
 *
 * market.js 가 장바구니 탭을 처음 열 때 받음. 화면 틀(.mkc 카드 · 버튼 · 구하는 법 뱃지)은 market-craft.js 것을 같이 씀.
 *   왼쪽: 담은 완성품마다 만들 횟수 · 남는 돈 · 재료 표 (🛒 사기 ↔ 🔨 만들기는 ⚒️ 제작 수익과 같은 선택을 씀)
 *   오른쪽: 🧾 장보기 목록 — 거래소 서버별(돈 많이 쓰는 서버부터 1, 2, …) · 🔨 직접 만들 것 · 🏪 NPC 상점 · ⛏️ 직접 채집
 *           체크 · 가진 만큼 수량 고치기 · 🟢🟡🔴 신호(📈 재료 트래킹 판단) · ⚡ 지금 시세 · 복사 · 텍스트 · 저장 목록
 * 계산은 원본(don_duruwa design/dashboard.js cartPlan · cartText · refreshCartLive)과 같은 식.
 * 담은 목록은 market.js API.cart (localStorage jamkeon.mkt.cart), 체크 · 고친 수량 · 저장 목록은 여기서 따로 저장.
 * 판매자 · 구매자 이름은 안 씀 (가격 · 수량만).
 */
(function () {
  'use strict';
  const HQ_OFF = 10000000, DKEY = 'jamkeon.mkt.cartDone', QKEY = 'jamkeon.mkt.cartQty', SVKEY = 'jamkeon.mkt.cartSaved', UKEY = 'jamkeon.mkt.cartUi';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gil = v => v == null || !isFinite(v) ? '-' : Math.round(v).toLocaleString('ko-KR');
  const sgn = v => v == null || !isFinite(v) ? '-' : (v > 0 ? '+' : v < 0 ? '−' : '') + gil(Math.abs(v));
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const two = n => String(n).padStart(2, '0');
  const hhmm = ms => { const t = new Date(ms); return `${two(t.getHours())}:${two(t.getMinutes())}`; };
  const stamp = ms => { const t = new Date(ms); return `${t.getMonth() + 1}/${t.getDate()} ${hhmm(ms)}`; };
  const SIGI = { buy: '🟢', ok: '🟡', wait: '🔴', none: '⚪' };
  // 구하는 법: 뱃지 · 오른쪽 장보기 묶음
  const SRC = { mb: ['거래소', 'mb'], npc: ['NPC 상점', 'npc'], gt: ['직접 채집', 'gt'], ex: ['교환', 'ex'], mk: ['직접 제작', 'mk'], no: ['시세 없음', 'no'] };
  const srcKind = s => s === '거래소' ? 'mb' : s === 'NPC' ? 'npc' : s === '직접 제작' ? 'mk' : s === '교환' ? 'ex' : /채집/.test(s || '') ? 'gt' : 'no';
  const GROUP = { npc: '🏪 NPC 상점', gt: '⛏️ 직접 채집', ex: '🪙 교환', no: '❓ 시세 없음' };

  const css = `
.mcart .ck4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}
.mcart .ck4>div{padding:16px 18px;min-width:0}.mcart .ck4 .k{font-size:12.5px;font-weight:600;color:var(--sub)}
.mcart .ck4 .v{font-size:24px;font-weight:750;letter-spacing:-.03em;margin-top:5px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcart .ck4 .v small{font-size:13px;font-weight:600;color:var(--sub);margin-left:2px}.mcart .ck4 .v.p{color:var(--good)}.mcart .ck4 .v.m{color:var(--bad)}
.mcart .ck4 .d{font-size:12px;color:var(--sub);font-weight:500;margin-top:4px;line-height:1.45}
.mcart .cg{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:16px;align-items:start}
.mcart .cl{display:grid;gap:14px;min-width:0}
.mcart .cp{padding:16px 18px;min-width:0;container-type:inline-size}
.mcart .cp-top{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap}
.mcart .cp-top .ic{width:40px;height:40px;border-radius:12px;font-size:20px}
.mcart .cp-top h2{margin:0;flex:1 1 160px;min-width:0;font-size:17.5px;font-weight:700;letter-spacing:-.02em;line-height:1.3}
.mcart .cp-top h2 small{display:block;font-size:12px;font-weight:600;color:var(--sub);letter-spacing:0;margin-top:1px}
.mcart .cp-n{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--sub);white-space:nowrap}
.mcart .x2{all:unset;box-sizing:border-box;cursor:pointer;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#f3f1f8;color:var(--sub);font-size:13px;flex:none}
.mcart .x2:hover{background:#ffe3e6;color:#b4233c}.mcart .x2:focus-visible,.mcart .cfold:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mcart .kv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0 4px}
.mcart .kv div{background:var(--soft);border-radius:12px;padding:8px 11px;min-width:0}.mcart .kv span{display:block;font-size:11.5px;font-weight:600;color:var(--sub)}
.mcart .kv b{display:block;font-size:15.5px;font-weight:750;margin-top:2px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mcart .kv b.p{color:var(--good)}.mcart .kv b.m{color:var(--bad)}
.mcart .cfold{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;margin-top:8px;padding:8px 4px 2px;font-size:12.5px;font-weight:600;color:var(--sub)}.mcart .cfold:hover{color:var(--ac)}
/* 재료 표: 넓으면 6칸 줄, 카드가 좁으면 한 재료 = 한 덩어리 */
.mcart .mt{margin-top:8px;font-size:13px}
.mcart .mh,.mcart .mr2{display:grid;grid-template-columns:minmax(0,1fr) 92px 92px 72px 84px 66px;gap:8px;align-items:center}
.mcart .mh{padding:6px 6px;font-size:11.5px;font-weight:700;color:var(--sub);border-bottom:1px solid var(--line)}
.mcart .mr2{padding:8px 6px;border-bottom:1px solid #f0eef5;min-height:44px}
.mcart .r{text-align:right}
.mcart .mr2>div{min-width:0}
.mcart .c-n{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mcart .c-n b{font-weight:650}.mcart .c-n .mi{width:22px;height:22px;border-radius:6px;flex:none;overflow:hidden;display:inline-block}
.mcart .mr2.sub .c-n{padding-left:calc(var(--dp,1) * 20px)}.mcart .mr2.sub .c-n::before{content:'└';color:#b4afc6;font-weight:500}
.mcart .c-q b{display:block;font-variant-numeric:tabular-nums;font-weight:750}.mcart .c-q small,.mcart .faint{display:block;font-size:11px;font-weight:500;color:var(--sub);white-space:nowrap}
.mcart .c-u,.mcart .c-t{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}.mcart .c-t{font-weight:750}
.mcart .c-w{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcart .mr2.made{background:#fffbf0}.mcart .mr2.ref{color:var(--sub);background:#faf9fd}.mcart .mr2.ref .c-n b{font-weight:500}
.mcart .mr2.ref .c-x{grid-column:3/-1;font-size:12px}
.mcart .mr2.got .c-n b{text-decoration:line-through;color:var(--sub)}
.mcart .lv{font-size:11px;margin-right:2px}
.mcart .sg3{font-style:normal;font-size:12px;line-height:1;cursor:help}
.mcart .gtag{font-style:normal;font-size:11px;font-weight:600;color:#126b5e;background:#e1f5f2;border-radius:6px;padding:2px 6px;white-space:nowrap}
.mcart .msw{display:inline-flex;gap:2px;padding:2px;border-radius:9px;background:#ece9f4}
.mcart .msw button{all:unset;cursor:pointer;padding:3px 8px;border-radius:7px;font-size:11.5px;font-weight:700;color:#4b4760;white-space:nowrap}
.mcart .msw button.on{background:#fff;color:#4b3bd6;box-shadow:0 2px 6px -3px #2a2a6a66;cursor:default}.mcart .msw button:focus-visible{outline:2px solid #4b3bd6}
@container (max-width:620px){
  .mcart .mh{display:none}
  .mcart .mr2{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;padding:10px 4px}
  .mcart .mr2 .c-n{flex:1 1 100%}
  .mcart .mr2 .c-q{display:flex;align-items:baseline;gap:6px}.mcart .mr2 .c-q b{display:inline}.mcart .mr2 .c-q b::before{content:'필요 ';font-weight:600;color:var(--sub);font-size:12px}
  .mcart .mr2 .c-u:not(:empty)::before{content:'개당 ';color:var(--sub);font-weight:500;font-size:12px}
  .mcart .mr2 .c-t{margin-left:auto}
  .mcart .mr2 .c-w:not(:empty)::before{content:'· ';color:var(--sub)}
  .mcart .mr2 .r{text-align:left}
  .mcart .mr2.sub .c-n{padding-left:calc(var(--dp,1) * 12px)}.mcart .mr2.sub{padding-left:calc(var(--dp,1) * 12px + 4px)}
  .mcart .mr2 .dash{display:none}
  .mcart .mr2.ref .c-x{flex:1 1 100%}
}
/* 오른쪽 장보기 목록 */
.mcart .side{padding:18px 16px 16px;position:sticky;top:70px;max-height:calc(100vh - 86px);overflow:auto;scrollbar-width:thin;min-width:0}
.mcart .side h2{margin:0;font-size:17px;font-weight:750;letter-spacing:-.02em}
.mcart .side .lead2{margin:3px 0 0;font-size:12.5px;color:var(--sub);font-weight:500}
.mcart .prog{height:8px;border-radius:999px;background:#ece9f4;overflow:hidden;margin:12px 0 5px}.mcart .prog i{display:block;height:100%;background:linear-gradient(90deg,#6b5be6,#4b3bd6);border-radius:inherit;transition:width .3s}
.mcart .prog.full i{background:linear-gradient(90deg,#2fb36a,#1f9d55)}
.mcart .ptx{font-size:12.5px;font-weight:600;color:var(--sub)}.mcart .ptx b{color:var(--ink)}
.mcart .lvln{font-size:12px;color:var(--sub);font-weight:500;margin:8px 0 0;line-height:1.5}.mcart .lvln.bad{color:#b4233c}
.mcart .warn{display:flex;gap:8px;align-items:flex-start;background:#fff4f5;border:1px solid #f6d4d6;border-radius:14px;padding:10px 12px;font-size:12.5px;line-height:1.55;margin:10px 0 0}
.mcart .warn .tk2{all:unset;cursor:pointer;display:inline-block;margin-top:6px;font-size:12px;font-weight:700;color:#b4233c;background:#fff;border:1px solid #f1c2c6;border-radius:999px;padding:4px 10px}
.mcart .grp{border:1px solid var(--line);border-radius:14px;margin:10px 0 0;overflow:hidden;background:#fff}
.mcart .grp-h{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;background:#f7f6fb;font-size:12.5px;font-weight:600;color:var(--sub);cursor:pointer}
.mcart .grp-h b{font-size:13.5px;color:var(--ink);font-weight:750}.mcart .grp-h span{white-space:nowrap;font-variant-numeric:tabular-nums}
.mcart .grp-h:focus-visible{outline:2px solid #4b3bd6;outline-offset:-2px}
.mcart .grp.done{opacity:.66}.mcart .grp.done .grp-h span{color:var(--good)}
.mcart .grp.mk{border-style:dashed;border-color:#d9d3ee;background:transparent}.mcart .grp.mk .grp-h{background:transparent;cursor:default}
.mcart .gr{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 12px;border-top:1px solid #f0eef5;font-size:13px}
.mcart .gr input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#1f9d55;cursor:pointer}
.mcart .gr .nm{min-width:0}.mcart .gr .nm>span{font-weight:650;word-break:keep-all}.mcart .gr .nm small{display:block;color:var(--sub);font-size:11.5px;font-weight:500;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcart .gr.got .nm>span{text-decoration:line-through;color:var(--sub)}
.mcart .gr .qt{text-align:right;white-space:nowrap}.mcart .gr .qt small{display:block;font-size:11.5px;color:var(--sub);font-weight:600;font-variant-numeric:tabular-nums}
.mcart .qin{font:inherit;font-weight:800;font-size:14px;width:62px;text-align:right;padding:3px 6px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--ink);font-variant-numeric:tabular-nums;-moz-appearance:textfield}
.mcart .qin:hover{border-color:var(--line)}.mcart .qin:focus{border-color:#b9adff;background:#fff;outline:none}.mcart .qin.ed{color:#4b3bd6}
.mcart .qin::-webkit-inner-spin-button,.mcart .qin::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.mcart .rs{all:unset;cursor:pointer;color:#4b3bd6;font-weight:700;margin-left:4px}
.mcart .mkl{display:flex;justify-content:space-between;gap:8px;padding:7px 12px;border-top:1px solid #f0eef5;font-size:13px}.mcart .mkl small{color:var(--sub);font-weight:500}.mcart .mkl b{white-space:nowrap}
.mcart .btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
.mcart .bt{all:unset;box-sizing:border-box;cursor:pointer;font-size:12.5px;font-weight:700;padding:8px 11px;border-radius:10px;background:#f3f1f8;color:#3b3752;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.mcart .bt:hover{background:#e9e5f6}.mcart .bt.pr{background:var(--ac);color:#fff}.mcart .bt[disabled]{opacity:.55;cursor:wait}.mcart .bt:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mcart .bt.sm{padding:6px 10px;font-size:12px}
.mcart .sv{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}
.mcart .sv-in{display:flex;gap:6px}.mcart .sv-in input{flex:1;min-width:0;font:inherit;font-size:13px;font-weight:600;padding:8px 11px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--ink)}
.mcart .sv ul{list-style:none;margin:8px 0 0;padding:0}.mcart .sv li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-top:1px solid #f0eef5;font-size:13px}
.mcart .sv li:first-child{border-top:0}.mcart .sv li>div{min-width:0}.mcart .sv li b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mcart .sv li small{color:var(--sub);font-size:11.5px;font-weight:500}
.mcart .sv li span{display:inline-flex;gap:4px;flex:none}
.mcart .cap{font-size:11.5px;font-weight:700;color:var(--sub);margin-top:10px}
.mcart .emp{text-align:center;padding:36px 20px}.mcart .emp .e{font-size:40px}.mcart .emp h3{margin:6px 0;font-size:19px;letter-spacing:-.02em}.mcart .emp p{margin:0 auto 12px;color:var(--sub);font-size:13.5px;line-height:1.7;max-width:520px}
.mcart .fchips{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 0}
.mcart .fchips button{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;padding:6px 12px 6px 6px;border-radius:999px;background:#fff;border:1px solid var(--line);display:inline-flex;align-items:center;gap:6px;max-width:100%}
.mcart .fchips button:hover{border-color:#b9adff}.mcart .fchips .ic{width:24px;height:24px;border-radius:999px;font-size:12px}.mcart .fchips button span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mcart .emp .sv{max-width:420px;margin:18px auto 0;text-align:left}
@media(max-width:1180px){.mcart .cg{grid-template-columns:minmax(0,1fr) 360px}}
@media(max-width:980px){.mcart .cg{grid-template-columns:minmax(0,1fr)}.mcart .side{position:static;max-height:none;overflow:visible}}
@media(max-width:820px){.mcart .ck4{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){
  .mcart .ck4 .v{font-size:19px}.mcart .ck4>div{padding:13px 14px}.mcart .ck4{gap:8px}
  .mcart .kv{grid-template-columns:repeat(2,minmax(0,1fr))}
  .mcart .cp{padding:14px 12px}.mcart .side{padding:16px 12px}
  .mcart .cp-top h2{flex-basis:calc(100% - 60px)}
}
@media(prefers-color-scheme:dark){
  .mcart .x2,.mcart .bt{background:#2a2734;color:#d6d2e4}.mcart .bt.pr{background:#cfc6ff;color:#16151a}
  .mcart .mr2{border-color:#2a2734}.mcart .mh{border-color:#34313f}.mcart .mr2.made{background:#2a2414}.mcart .mr2.ref{background:#211f2a}
  .mcart .msw{background:#2a2734}.mcart .msw button{color:#c9c5d8}.mcart .msw button.on{background:#3a3650;color:#fff}
  .mcart .grp{background:#1f1d28;border-color:#34313f}.mcart .grp-h{background:#262330}.mcart .gr,.mcart .mkl,.mcart .sv li{border-color:#2a2734}.mcart .grp.mk{border-color:#4a4378}
  .mcart .qin:focus,.mcart .sv-in input{background:#15141b}.mcart .prog{background:#2a2734}
  .mcart .warn{background:#3d1d22;border-color:#6b2f37}.mcart .warn .tk2{background:#2a1418;border-color:#6b2f37;color:#ff9ea2}
  .mcart .fchips button{background:#1f1d28;border-color:#34313f}.mcart .gtag{background:#163631;color:#8fe0d2}
}`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  let A = null, host = null, CR = null, TR = null;
  let DONE = load(DKEY, {}), QTY = load(QKEY, {}), SAVED = load(SVKEY, []);
  const UI = Object.assign({ open: {}, gx: {} }, load(UKEY, {}));
  if (!Array.isArray(SAVED)) SAVED = [];
  const saveUi = () => save(UKEY, { open: UI.open, gx: UI.gx });
  let liveCart = null, liveAt = 0, liveBusy = false, liveMsg = '', saveName = '', undo = null;

  /* ---------- 데이터 ---------- */
  let ds = null, dsP = null, dsQ = null, dsErr = null;
  const detErr = {};
  function loadDs() {
    const q = A.settings().quality;
    if (dsQ === q && (ds || dsP)) return;
    dsQ = q; ds = null; dsErr = null;
    dsP = CR.data(A).then(d => { if (dsQ !== q) return; ds = d; dsP = null; soon(); }, e => { if (dsQ !== q) return; dsErr = e; dsP = null; soon(); });
  }
  // 담은 줄 → 지금 품질 시세표의 줄 (못 찾으면 같은 레시피의 다른 품질 줄)
  function rowOf(e) {
    if (!ds || !ds.rows) return null;
    if (!ds._cid) { ds._cid = new Map(); ds._crid = new Map(); ds.rows.forEach(r => { ds._cid.set(r.id, r); const k = r.id % HQ_OFF; if (!ds._crid.has(k)) ds._crid.set(k, r); }); }
    return ds._cid.get(e.id) || ds._crid.get(e.rid || e.id % HQ_OFF) || null;
  }
  function needDetail(r) {
    if (ds.details[r.id] || detErr[r.id]) return;
    CR.loadDetail(ds, r.id).then(soon, e => { detErr[r.id] = e; soon(); });
  }
  let soonT = 0; function soon() { if (!soonT) soonT = requestAnimationFrame(() => { soonT = 0; draw(); }); }
  // 🟢🟡🔴: 📈 재료 트래킹 판단 그대로 (기록 조각은 처음 볼 때 받음)
  function sigOf(id, qty) {
    if (!TR) return undefined;
    const d = TR.data(id); if (d === undefined) return undefined;
    return d ? TR.analyze(d, Math.max(1, Math.round(qty) || 1)) : null;
  }

  /* ---------- 장보기 계산 (원본 cartPlan) ---------- */
  function walk(m, n) {
    // 재료 줄마다 실제 필요 수량: 1차 = 1회 수량 × 만들 횟수, 그 밑은 1회 수량 × 위 재료를 몇 회 만드나
    const out = [], crafts = [], names = [];
    for (const x of m.materials) {
      const par = x.depth ? crafts[x.depth - 1] || 0 : n, need = x.amount * par, made = x.source === '직접 제작';
      crafts[x.depth] = made ? Math.ceil(need / (x.ra || 1) - 1e-9) : 0; names[x.depth] = x.name;
      out.push({ x, par, need, made, crafts: crafts[x.depth], parent: x.depth ? names[x.depth - 1] : null });
    }
    return out;
  }
  function plan() {
    const S = A.settings(), meta = A.meta(), tax = A.taxRate(S), key = S.server;
    const cards = [], groups = {}, makes = {};
    let revenue = 0, noSell = 0, times = 0, outN = 0, waiting = 0;
    for (const e of A.cart.list()) {
      const r = rowOf(e);
      if (!r) { cards.push({ e, miss: true }); continue; }
      const n = e.times, ra = r.resultAmount || 1, out = n * ra, v = CR.view(ds, r, key), sell = v.sell;
      times += n; outN += out;
      if (sell != null) revenue += sell * (1 - tax) * out; else noSell++;
      if (!ds.details[r.id]) { needDetail(r); if (!detErr[r.id]) waiting++; cards.push({ e, r, n, out, sell, loading: !detErr[r.id], err: detErr[r.id] }); continue; }
      const m = CR.detailOf(ds, r), rows = walk(m, n), alts = (m.d && m.d.alts) || {};
      let cost = 0, costOk = true;
      for (const w of rows) {
        const x = w.x;
        if (w.made) {
          const mk = makes[x.id] || (makes[x.id] = { id: x.id, name: x.name, crafts: 0, ra: x.ra || 1, for: [] });
          mk.crafts += w.crafts; const lb = w.parent || r.name; if (!mk.for.includes(lb)) mk.for.push(lb);
          continue;
        }
        const k = srcKind(x.source), lv = k === 'mb' && liveCart && liveCart[x.id];
        w.k = k; w.live = !!lv; w.unit = lv ? lv.unit : x.unit;
        w.world = k === 'mb' ? (lv ? lv.world : x.world && !String(x.world).startsWith('매물 없음') ? String(x.world).split(/\s*[,(]/)[0].trim() : '') : k === 'ex' ? x.world || '' : '';
        if (k !== 'gt') { if (w.unit == null) costOk = false; else cost += w.unit * w.need; }
        const gk = k === 'mb' ? 'mb:' + (w.world || '서버 미정') : k;
        const g = groups[gk] || (groups[gk] = { gk, k, name: k === 'mb' ? w.world || '서버 미정' : GROUP[k], items: {} });
        const it = g.items[x.id] || (g.items[x.id] = { id: x.id, name: x.name, k, qty: 0, spend: 0, priced: true, for: [], g: x.g, gl: x.gl, tm: x.tm, live: false, short: false });
        it.qty += w.need; if (w.unit == null) it.priced = false; else it.spend += w.unit * w.need;
        if (!it.for.includes(r.name)) it.for.push(r.name);
        if (lv) { it.live = true; it.short = it.short || lv.short; }
        // 사는 중이지만 직접 만들 수 있는 재료: 만들면 들어갈 것 (흐리게, 지금은 안 삼)
        const alt = alts[x.id];
        if (x.other && x.other.to === 'craft' && alt && alt.src === '직접 제작') {
          const c = Math.ceil(w.need / (alt.ra || 1) - 1e-9);
          w.refs = (alt.kids || []).filter(kd => !kd.depth).map(kd => ({ id: kd.id, name: kd.name, need: kd.amount * c, amount: kd.amount, c }));
        }
      }
      const unitCost = costOk ? cost / out : null, net = sell != null && unitCost != null ? sell * (1 - tax) - unitCost : null;
      cards.push({ e, r, n, out, sell, rows, cost: unitCost, net, m });
    }
    const order = { mb: 0, npc: 2, gt: 3, ex: 4, no: 5 };
    const list = Object.values(groups).map(g => {
      const items = Object.values(g.items).map(it => {
        const need = Math.max(1, Math.ceil(it.qty - 1e-9)), dk = `${g.k}|${it.id}`, fx = QTY[dk];
        const qty = fx != null ? fx : need, unit = it.priced && it.qty ? it.spend / it.qty : null;
        return Object.assign(it, { key: dk, need, qty, edited: fx != null, unit, total: unit == null ? 0 : qty * unit, done: !!DONE[dk] });
      }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko'));
      return Object.assign(g, { items, total: items.reduce((s, it) => s + it.total, 0) });
    }).sort((a, b) => order[a.k] - order[b.k] || b.total - a.total);
    let no = 0; list.forEach(g => { if (g.k === 'mb') g.no = ++no; });
    const all = list.flatMap(g => g.items), cost = all.reduce((s, it) => s + it.total, 0), left = all.filter(it => !it.done).reduce((s, it) => s + it.total, 0);
    const make = Object.values(makes).sort((a, b) => b.crafts - a.crafts);
    return { cards, list, all, make, cost, left, revenue, noSell, times, outN, waiting, tax, meta, S, worlds: no };
  }

  /* ---------- 글로 뽑기 (원본 cartText) ---------- */
  function cartText(P) {
    const out = [`🛒 장보기 목록 (${stamp(Date.now())})`, '', '만들 것'];
    P.cards.forEach(c => { if (c.r) out.push(`- ${c.r.name} ×${c.n}회 (${c.out}개)`); });
    out.push('', `재료 다 사면 ${gil(P.cost)}길 · 다 팔면(세금 뺀 값) ${gil(P.revenue)}길 · 예상 남는 돈 ${sgn(P.revenue - P.cost)}길`);
    if (P.make.length) out.push('', '🔨 직접 만들 것', ...P.make.map(m => `- ${m.name} ${m.crafts}회 (${m.crafts * m.ra}개) [${m.for.join(', ')}]`));
    P.list.forEach(g => {
      out.push('', `== ${g.k === 'mb' ? `${g.no}. ${g.name}` : g.name.replace(/^\S+ /, '')}${g.total ? ` (${gil(g.total)}길)` : ''} ==`);
      g.items.forEach(it => out.push(`[${it.done ? 'x' : ' '}] ${it.name} ×${gil(it.qty)}${it.edited ? ` (필요 ${gil(it.need)})` : ''} [${it.for.join(', ')}]${it.unit != null && g.k !== 'gt' ? ` @${gil(it.unit)} = ${gil(it.total)}` : ''}`));
    });
    return out.join('\n');
  }

  /* ---------- 그리기 ---------- */
  const ico = (id, big) => A.icon ? A.icon(id, '📦', big) : '📦';
  const sigHtml = (id, qty) => {
    const a = sigOf(id, qty);
    if (a === undefined) return TR ? '<i class="sg3" title="시세 기록 받는 중">⋯</i>' : '';
    if (!a) return '';
    return `<i class="sg3" title="${esc(a.signal.label)} · ${esc(a.signal.text)}" aria-label="${esc(a.signal.label)}">${SIGI[a.signal.kind]}</i>`;
  };
  const srcBadge = (k, extra) => `<span class="src ${SRC[k][1]}">${SRC[k][0]}${extra ? ' ' + extra : ''}</span>`;
  const gTag = x => x.g ? `<i class="gtag" title="${esc(x.g)}${x.gl ? ' Lv' + x.gl : ''}로 캘 수도 있어요">⛏ ${esc(x.g)}${x.gl ? ' ' + x.gl : ''}${x.tm ? ' ⏰' : ''}</i>` : '';
  function switchHtml(x, r) {
    if (!x.other || x.other.unit == null) return '';
    const made = x.source === '직접 제작', o = x.other, why = o.bk ? ` · 📕 ${o.bk} 가 있어야 해요` : o.st ? ` · ${'★'.repeat(o.st)} 레시피예요` : '';
    const tip = `${made ? '사면' : '만들면'} 개당 ${gil(o.unit)}길${why} · ⚒️ 제작 수익에도 같이 바뀌어요`;
    return `<span class="msw" role="group" aria-label="${esc(x.name)} 사기 또는 만들기" title="${esc(tip)}"><button type="button" class="${made ? '' : 'on'}" data-mk2="${x.id}" data-to="buy" data-r="${r.id}" aria-pressed="${!made}">🛒 사기</button><button type="button" class="${made ? 'on' : ''}" data-mk2="${x.id}" data-to="craft" data-r="${r.id}" aria-pressed="${made}">🔨 만들기</button></span>`;
  }
  function matRows(c) {
    const r = c.r;
    return c.rows.map(w => {
      const x = w.x, sub = x.depth ? ` sub" style="--dp:${x.depth}` : '';
      const per = `<small>1회 ${gil(x.amount)}개 × ${gil(w.par)}회</small>`;
      if (w.made) return `<div class="mr2 made${sub}"><div class="c-n"><span class="mi" aria-hidden="true">${ico(x.id)}</span><b>${esc(x.name)}</b>${switchHtml(x, r)}</div>
        <div class="c-q r"><b>${gil(w.need)}</b>${per}</div><div class="c-s">${srcBadge('mk', `${gil(w.crafts)}회`)}</div><div class="c-u r">${gil(x.unit)}</div><div class="c-t r"><span class="faint">↓ 재료값</span></div><div class="c-w"></div></div>`;
      const dk = `${w.k}|${x.id}`, got = !!DONE[dk];
      const main = `<div class="mr2${got ? ' got' : ''}${sub}"><div class="c-n"><span class="mi" aria-hidden="true">${ico(x.id)}</span><b>${esc(x.name)}</b>${w.k === 'mb' ? sigHtml(x.id, w.need) : ''}${switchHtml(x, r)}${w.k !== 'gt' ? gTag(x) : ''}</div>
        <div class="c-q r"><b>${gil(w.need)}</b>${per}</div><div class="c-s">${srcBadge(w.k)}</div>
        <div class="c-u r">${w.k === 'gt' ? '' : `${w.live ? '<span class="lv" title="방금 받은 시세">⚡</span>' : ''}${gil(w.unit)}`}</div><div class="c-t r">${w.k === 'gt' ? '<span class="dash">—</span>' : gil(w.unit == null ? null : w.unit * w.need)}</div><div class="c-w">${esc(w.world || '')}</div></div>`;
      const refs = (w.refs || []).map(k => `<div class="mr2 ref sub" style="--dp:${x.depth + 1}"><div class="c-n"><b>${esc(k.name)}</b><span class="faint" style="display:inline">· 만들 때만 필요</span></div><div class="c-q r"><b>${gil(k.need)}</b><small>1회 ${gil(k.amount)}개 × ${gil(k.c)}회</small></div><div class="c-x">사기로 둬서 지금은 안 사요</div></div>`).join('');
      return main + refs;
    }).join('');
  }
  function cardHtml(c, i) {
    const e = c.e, xBtn = `<button type="button" class="x2" data-crm="${e.id}" aria-label="${esc(e.n)} 장바구니에서 빼기" title="장바구니에서 빼기">✕</button>`;
    if (c.miss) return `<section class="card cp"><div class="cp-top"><span class="ic" aria-hidden="true">${ico(e.item)}</span><h2>${esc(e.n || '#' + e.id)}<small>지금 시세표에 없어요 · ⚙️ 품질 설정을 바꿨다면 다시 돌려 보세요</small></h2>${xBtn}</div></section>`;
    const r = c.r, open = UI.open[e.id] != null ? UI.open[e.id] : i === 0, ra = r.resultAmount || 1;
    const step = `<span class="cp-n"><span class="cstep"><button type="button" data-cstep2="${e.id}" data-d="-1" aria-label="한 번 덜">−</button><input type="number" min="1" max="999" value="${c.n}" data-ctimes="${e.id}" aria-label="${esc(r.name)} 만들 횟수"><button type="button" data-cstep2="${e.id}" data-d="1" aria-label="한 번 더">+</button></span>회${ra > 1 ? ` <span>(${gil(c.out)}개)</span>` : ''}</span>`;
    const kv = `<div class="kv"><div><span>판매 예상가 (개당)</span><b>${gil(c.sell)}</b></div><div><span>원가 (개당)</span><b>${c.loading ? '…' : gil(c.cost)}</b></div>
      <div><span>남는 돈 (개당)</span><b class="${c.net == null ? '' : c.net >= 0 ? 'p' : 'm'}">${c.loading ? '…' : sgn(c.net)}</b></div><div><span>남는 돈 ×${gil(c.out)}개</span><b class="${c.net == null ? '' : c.net >= 0 ? 'p' : 'm'}">${c.loading ? '…' : sgn(c.net == null ? null : c.net * c.out)}</b></div></div>`;
    let body;
    if (c.loading) body = '<div class="loading" style="padding:18px"><span class="spin"></span>재료 목록 받는 중…</div>';
    else if (c.err) body = `<div class="why" style="margin-top:8px">재료 목록을 못 받았어요 (${esc(c.err.message)}) <button type="button" class="bt sm" data-detretry="${r.id}">다시</button></div>`;
    else if (!open) body = `<button type="button" class="cfold" data-cfold="${e.id}" aria-expanded="false">재료 ${c.rows.filter(w => !w.x.depth).length}종 · 표 접힘 · 눌러서 펼치기 ▾</button>`;
    else body = `<div class="mt"><div class="mh"><span>재료</span><span class="r">필요</span><span>구하는 법</span><span class="r">개당</span><span class="r">금액</span><span>살 서버</span></div>${matRows(c)}</div>
      <button type="button" class="cfold" data-cfold="${e.id}" aria-expanded="true">표 접기 ▴</button>`;
    return `<section class="card cp" data-cid="${e.id}"><div class="cp-top"><span class="ic" aria-hidden="true">${ico(r.item, true)}</span><h2>${esc(r.name)}${r.id >= HQ_OFF ? ' <i class="tg hq">✨ HQ</i>' : ''}<small>${esc(r.job)} Lv${r.level}${ra > 1 ? ` · 1회에 ${ra}개` : ''}</small></h2>${step}${xBtn}</div>${kv}${body}</section>`;
  }
  function savedHtml(inEmpty) {
    const li = SAVED.map((x, i) => `<li><div><b>${esc(x.name)}</b><small>${(x.cart || []).length}개 · ${esc(stamp(x.at))}${(x.cart || []).length ? ' · ' + esc((x.cart || []).slice(0, 3).map(o => o.n).join(', ')) + ((x.cart || []).length > 3 ? ' …' : '') : ''}</small></div><span><button type="button" class="bt sm" data-svload="${i}">불러오기</button><button type="button" class="x2" data-svdel="${i}" aria-label="${esc(x.name)} 지우기" title="지우기" style="width:28px;height:28px">✕</button></span></li>`).join('');
    if (inEmpty) return li ? `<div class="sv"><div class="cap">💾 저장한 목록</div><ul>${li}</ul></div>` : '';
    return `<div class="sv"><div class="sv-in"><input type="text" maxlength="40" placeholder="목록 이름 (예: 금요일 장보기)" value="${esc(saveName)}" data-svname="1" aria-label="저장할 목록 이름"><button type="button" class="bt pr" data-svsave="1">💾 목록 저장</button></div>
      ${li ? `<div class="cap">저장한 목록 · 이 브라우저에만 있어요</div><ul>${li}</ul>` : ''}</div>`;
  }
  function sideHtml(P) {
    const n = P.all.length, got = P.all.filter(it => it.done).length, pct = n ? Math.round(got / n * 100) : 0;
    const reds = P.all.filter(it => it.k === 'mb' && !it.done).filter(it => { const a = sigOf(it.id, it.qty); return a && a.signal.kind === 'wait'; });
    const lstate = TR ? TR.liveState() : { busy: false, msg: '' };
    const lline = liveBusy ? '<span class="spin"></span>지금 시세 받는 중…' : liveAt ? `⚡ ${hhmm(liveAt)}에 다시 받은 값이에요 (구매세 포함 · 필요한 만큼 싼 매물부터)` : '매시간 받아 둔 시세예요. 사러 가기 전에 「⚡ 지금 시세로 다시」를 눌러요.';
    const row = (g, it) => {
      const small = g.k === 'gt' ? (it.g ? `${it.g}${it.gl ? ' Lv' + it.gl : ''} · ${it.tm ? '⏰ 정해진 시간에만' : '언제든'}` : it.for.join(' · ')) : it.for.join(' · ');
      const qsub = it.edited ? (it.qty < it.need ? `필요 ${gil(it.need)} · ${gil(it.need - it.qty)}개 있음` : it.qty > it.need ? `필요 ${gil(it.need)} · ${gil(it.qty - it.need)}개 더` : `필요 ${gil(it.need)}`) : g.k === 'gt' ? '' : it.unit == null ? '시세 없음' : `${it.live ? '⚡' : ''}${gil(it.unit)}${it.short ? ' · 매물 부족' : ''}`;
      return `<div class="gr${it.done ? ' got' : ''}"><input type="checkbox" data-done="${esc(it.key)}"${it.done ? ' checked' : ''} aria-label="${esc(it.name)} ${g.k === 'gt' ? '캤어요' : '샀어요'}">
        <div class="nm"><span>${esc(it.name)}</span> ${it.k === 'mb' ? sigHtml(it.id, it.qty) : ''}<small title="${esc(it.for.join(', '))}">${esc(small)}</small></div>
        <div class="qt"><input type="number" class="qin${it.edited ? ' ed' : ''}" min="0" max="99999" value="${it.qty}" data-qty="${esc(it.key)}" title="이미 가진 게 있으면 살 만큼만 적어요 (필요 ${gil(it.need)}개)" aria-label="${esc(it.name)} 살 수량">${it.edited ? `<button type="button" class="rs" data-qreset="${esc(it.key)}" title="필요 수량 ${gil(it.need)}개로 되돌리기" aria-label="필요 수량으로 되돌리기">↺</button>` : ''}<small>${esc(qsub)}</small></div></div>`;
    };
    const grp = g => {
      const k = g.items.filter(it => it.done).length, done = k === g.items.length, openG = !done || UI.gx[g.gk];
      const head = g.k === 'gt' ? `${done ? '✓ 다 캤어요' : `✓ ${k}/${g.items.length}`}` : `${done ? '✓ 다 샀어요' : `✓ ${k}/${g.items.length}`}${g.total ? ` · ${gil(g.total)}길` : ''}`;
      return `<div class="grp${done ? ' done' : ''}"><button type="button" class="grp-h" data-gx="${esc(g.gk)}" aria-expanded="${!!openG}"><b>${g.k === 'mb' ? `${g.no}. ${esc(g.name)}` : esc(g.name)}</b><span>${head}${done ? (openG ? ' ▴' : ' ▾') : ''}</span></button>${openG ? g.items.map(it => row(g, it)).join('') : ''}</div>`;
    };
    const mk = P.make.length ? `<div class="grp mk"><div class="grp-h"><b>🔨 직접 만들 것</b><span>${P.make.length}개</span></div>${P.make.map(m => `<div class="mkl"><span>${esc(m.name)} <small>→ ${esc(m.for.join(' · '))}</small></span><b>${gil(m.crafts)}회${m.ra > 1 ? ` <small>(${gil(m.crafts * m.ra)}개)</small>` : ''}</b></div>`).join('')}</div>` : '';
    const mb = P.list.filter(g => g.k === 'mb').map(grp).join(''), rest = P.list.filter(g => g.k !== 'mb').map(grp).join('');
    const redNames = reds.map(it => it.name), joined = redNames.slice(0, 3).join(' · ') + (redNames.length > 3 ? ` 외 ${redNames.length - 3}개` : '');
    const warn = reds.length ? `<div class="warn"><span aria-hidden="true">🔴</span><div><b>${esc(joined)}</b>${/[가-힣]$/.test(joined) && (joined.charCodeAt(joined.length - 1) - 0xac00) % 28 ? '은' : '는'} 지금 보통보다 비싸요. 급하지 않으면 📈 트래킹에 넣고 기다려요.<br><button type="button" class="tk2" data-redtrk="${reds.map(it => it.id).join(',')}">📈 ${reds.length}개 트래킹에 넣기</button></div></div>` : '';
    return `<aside class="card side" aria-label="장보기 목록"><h2>🧾 장보기 목록</h2><p class="lead2">서버별로 모았어요. 위에서부터 돌면 돼요${P.worlds ? ` · 거래소 ${P.worlds}곳` : ''}.</p>
      ${n ? `<div class="prog${got === n ? ' full' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${got}"><i style="width:${pct}%"></i></div><div class="ptx">${got === n ? '<b>다 샀어요!</b>' : `<b>${n}개 중 ${got}개</b> 샀어요 · 남은 돈 <b>${gil(P.left)}길</b>`}</div>` : ''}
      <p class="lvln${lstate.msg && !liveBusy && liveMsg ? ' bad' : ''}">${lline}${liveMsg && !liveBusy ? `<br>⚠ ${esc(liveMsg)}` : ''}</p>
      ${warn}${mb}${mk}${rest}
      ${P.waiting ? '<p class="lvln"><span class="spin"></span>재료 목록 받는 중…</p>' : ''}
      <div class="btns"><button type="button" class="bt pr" data-clive="1"${liveBusy ? ' disabled' : ''}>${liveBusy ? '<span class="spin" style="width:12px;height:12px;border-width:2px;margin-right:2px"></span>받는 중…' : '⚡ 지금 시세로 다시'}</button><button type="button" class="bt" data-ccopy="1">📋 복사</button><button type="button" class="bt" data-cdl="1">⬇ 텍스트로 받기</button><button type="button" class="bt" data-ctrk="1">📈 전부 트래킹에</button>${got ? '<button type="button" class="bt" data-cundone="1">체크 다 풀기</button>' : ''}<button type="button" class="bt" data-cclear="1">🗑 비우기</button></div>
      ${savedHtml(false)}</aside>`;
  }
  function emptyHtml() {
    const favs = A.track ? A.track.fav.list() : [];
    return `<div class="card emp"><div class="e">🛒</div><h3>아직 담은 게 없어요</h3><p>⚒️ 제작 수익 목록에서 <b>+</b>를 누르거나, 상세에서 「🛒 장바구니에 담기」를 눌러요.<br>담으면 재료를 서버별로 모아서 장보기 목록을 만들어 드려요.</p>
      ${favs.length ? `<p class="faint" style="font-size:12.5px;margin:4px 0 0">⭐ 즐겨찾기한 완성품 바로 담기 (1회)</p><div class="fchips">${favs.map(f => `<button type="button" data-favc="${f.rid}"><span class="ic" aria-hidden="true">${ico(f.item)}</span><span>+ ${esc(f.n)}</span></button>`).join('')}</div>` : '<p class="faint" style="font-size:12.5px">📈 재료 트래킹에서 ☆ 즐겨찾기한 완성품이 있으면 여기서 바로 담을 수 있어요.</p>'}
      <button type="button" class="btn2" data-gocraft="1" style="margin-top:16px">⚒️ 제작 수익 보러 가기</button>${savedHtml(true)}</div>`;
  }
  function draw() {
    if (!host || !host.isConnected || !CR || !A.meta()) return;
    loadDs();
    const list = A.cart.list();
    let html;
    if (!list.length) html = emptyHtml();
    else if (dsErr) html = `<div class="card empty">제작 시세표를 못 받았어요.<br><small>${esc(dsErr.message)}</small><br><button type="button" class="btn2" data-dsretry="1" style="margin-top:10px">다시 시도</button></div>`;
    else if (!ds) html = `<div class="card loading"><span class="spin"></span>${esc(A.settings().quality)} 제작 시세표 받는 중… (처음 한 번)</div>`;
    else {
      const P = plan(), net = P.revenue - P.cost;
      html = `<div class="ck4"><div class="card"><div class="k">담은 완성품</div><div class="v">${P.cards.length}<small>개</small> · ${gil(P.times)}<small>회</small></div><div class="d">${gil(P.outN)}개 만들어요</div></div>
        <div class="card"><div class="k">재료 다 사면</div><div class="v">${gil(P.cost)}<small>길</small></div><div class="d">${liveAt ? `⚡ ${hhmm(liveAt)} 시세` : '매시간 시세'} · 가진 만큼 뺀 값</div></div>
        <div class="card"><div class="k">다 팔면 (세금 뺀 값)</div><div class="v">${gil(P.revenue)}<small>길</small></div><div class="d">판매세 ${Math.round(P.tax * 100)}%${P.noSell ? ` · 시세 없는 것 ${P.noSell}개 빼고` : ''}</div></div>
        <div class="card"><div class="k">예상 남는 돈</div><div class="v ${net >= 0 ? 'p' : 'm'}">${sgn(net)}<small>길</small></div><div class="d">${P.waiting ? '재료 받는 중…' : '판매 예상가 기준'}</div></div></div>
        <div class="cg"><div class="cl">${P.cards.map(cardHtml).join('')}</div>${sideHtml(P)}</div>`;
      // 🟢🟡🔴 신호용 기록은 📈 재료 트래킹 코드로 (처음 한 번 받음)
      if (!TR && !trP) trP = A.mod('track').then(M => { TR = M; TR.use(A); soon(); }, () => { trP = null; });
    }
    const side = host.querySelector('.side'), sScroll = side ? side.scrollTop : 0, f = document.activeElement, fKey = f && host.contains(f) && f.matches('[data-svname]');
    host.innerHTML = `<div class="mkc mcart">${html}</div>`;
    const s2 = host.querySelector('.side'); if (s2 && sScroll) s2.scrollTop = sScroll;
    if (fKey) { const i = host.querySelector('[data-svname]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
  }
  let trP = null;

  /* ---------- ⚡ 지금 시세 (원본 refreshCartLive · 트래킹 refreshLive 같이 씀) ---------- */
  async function goLive() {
    if (liveBusy || !ds) return;
    const P = plan(), need = {};
    P.all.forEach(it => { if (it.k === 'mb') need[it.id] = (need[it.id] || 0) + Math.max(1, it.qty); });
    const ids = Object.keys(need).map(Number); if (!ids.length) { A.toast('거래소에서 살 재료가 없어요'); return; }
    liveBusy = true; liveMsg = ''; draw();
    try {
      if (!TR) { TR = await A.mod('track'); TR.use(A); }
      await TR.ready(ids);
      const t0 = Date.now();
      await TR.refreshLive(ids);
      const ls = TR.liveState(); if (ls.msg) throw new Error(ls.msg);
      const meta = A.meta(), bt = meta.buyerTax != null ? meta.buyerTax : 0.05, wn = {};
      (meta.servers || []).forEach(s => { wn[s.key] = s.name; });
      const out = {}; let n = 0;
      for (const id of ids) {
        const L = TR.liveOf(id); if (!L || L.at < t0) continue;
        const d = TR.data(id), W = d && d.live ? d.w : L.w;
        const pool = Object.entries(W || {}).flatMap(([wid, x]) => (x.lst || []).filter(l => !l[3]).map(l => ({ w: wn[wid] || wid, p: l[0], q: l[1] }))).sort((a, b) => a.p - b.p);
        if (!pool.length) continue;
        let got = 0, spent = 0; const by = {};
        for (const l of pool) { if (got >= need[id]) break; const t = Math.min(l.q, need[id] - got); got += t; spent += t * l.p; by[l.w] = (by[l.w] || 0) + t; }
        const world = Object.entries(by).sort((a, b) => b[1] - a[1])[0][0];
        out[id] = { unit: (spent / got) * (1 + bt), world, short: got < need[id] }; n++;
      }
      liveCart = out; liveAt = Date.now();
      A.toast(n ? `지금 시세로 다시 짰어요 · 재료 ${n}개` : '지금 올라온 매물이 없어서 매시간 시세 그대로예요');
    } catch (e) { liveMsg = `지금 시세를 못 받았어요 (${e.message || e}) · 매시간 시세 그대로예요`; A.toast('지금 시세를 못 받았어요'); }
    liveBusy = false; draw();
  }

  /* ---------- 이벤트 ---------- */
  const clampT = v => Math.max(1, Math.min(999, Math.round(+v) || 1));
  function setTimes(id, n) { const e = A.cart.get(id); if (e) A.cart.set(e, clampT(n), true); }
  function snapshot() { return { cart: A.cart.list(), done: Object.assign({}, DONE), qty: Object.assign({}, QTY) }; }
  function restore(x) { DONE = Object.assign({}, x.done || {}); QTY = Object.assign({}, x.qty || {}); save(DKEY, DONE); save(QKEY, QTY); liveCart = null; liveAt = 0; A.cart.save((x.cart || []).slice()); }
  function trackAll(items, from) {
    let n = 0, had = 0;
    items.forEach(it => { if (A.track.add({ id: it.id, n: it.name, qty: Math.max(1, it.qty), from }, true)) n++; else had++; });
    A.toast(n ? `📈 ${n}개 트래킹에 넣었어요${had ? ` · ${had}개는 이미 있어요` : ''}` : '이미 다 트래킹 중이에요', { t: '트래킹에서 보기 →', go: 'track', data: { view: 'mat' } });
  }
  function copyText(t) {
    const ok = () => A.toast('복사했어요 · 메모장이나 디스코드에 붙여 넣어요');
    const fb = () => { try { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0;left:0;top:0'; document.body.appendChild(ta); ta.select(); const r = document.execCommand('copy'); ta.remove(); if (r) ok(); else A.toast('복사를 못 했어요 · ⬇ 텍스트로 받기를 써 주세요'); } catch (e) { A.toast('복사를 못 했어요 · ⬇ 텍스트로 받기를 써 주세요'); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fb); else fb();
  }
  function bind() {
    host.addEventListener('click', e => {
      const t = e.target;
      const cs = t.closest('[data-cstep2]'); if (cs) { const e2 = A.cart.get(cs.dataset.cstep2); if (e2) setTimes(e2.id, e2.times + +cs.dataset.d); return; }
      const rm = t.closest('[data-crm]'); if (rm) { const id = +rm.dataset.crm, x = A.cart.get(id); undo = snapshot(); A.cart.remove(id, true); A.toast(`장바구니에서 뺐어요${x && x.n ? ' · ' + x.n : ''}`, { t: '되돌리기', go: 'cart', data: { undo: 1 } }); return; }
      const fd = t.closest('[data-cfold]'); if (fd) { const id = +fd.dataset.cfold, cards = [...host.querySelectorAll('[data-cid]')], first = cards[0] && +cards[0].dataset.cid === id, cur = UI.open[id] != null ? UI.open[id] : first; UI.open[id] = !cur; saveUi(); draw(); return; }
      const mk = t.closest('[data-mk2]'); if (mk) {
        if (mk.classList.contains('on')) return;
        const id = +mk.dataset.mk2, to = mk.dataset.to, d = ds && ds.details[+mk.dataset.r], base = d && (d.materials || []).find(o => o.id === id);
        CR.setMake(id, base && ((base.source === '직접 제작') === (to === 'craft')) ? null : to);
        A.toast(to === 'craft' ? '🔨 직접 만들기로 바꿨어요 · 모든 레시피에 같이 적용돼요' : '🛒 사기로 바꿨어요 · 모든 레시피에 같이 적용돼요'); return;
      }
      const gx = t.closest('[data-gx]'); if (gx) { const k = gx.dataset.gx; if (gx.closest('.grp.done')) { UI.gx[k] = !UI.gx[k]; saveUi(); draw(); } return; }
      const qr = t.closest('[data-qreset]'); if (qr) { delete QTY[qr.dataset.qreset]; save(QKEY, QTY); draw(); return; }
      if (t.closest('[data-clive]')) { goLive(); return; }
      if (t.closest('[data-ccopy]')) { if (ds) copyText(cartText(plan())); return; }
      if (t.closest('[data-cdl]')) {
        if (!ds) return;
        try { const url = URL.createObjectURL(new Blob([cartText(plan())], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a'), d = new Date();
          a.href = url; a.download = `장보기-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.txt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); A.toast('텍스트 파일로 받았어요'); } catch (x) { A.toast('파일을 못 만들었어요 · 📋 복사를 써 주세요'); }
        return;
      }
      if (t.closest('[data-ctrk]')) { if (ds) trackAll(plan().all.filter(it => it.k === 'mb'), '🛒 장바구니'); return; }
      const rt = t.closest('[data-redtrk]'); if (rt) { const ids = new Set(rt.dataset.redtrk.split(',').map(Number)); trackAll(plan().all.filter(it => it.k === 'mb' && ids.has(it.id)), '🛒 장바구니'); return; }
      if (t.closest('[data-cundone]')) { DONE = {}; save(DKEY, DONE); A.toast('체크를 다 풀었어요'); draw(); return; }
      if (t.closest('[data-cclear]')) { undo = snapshot(); restore({ cart: [], done: {}, qty: {} }); A.toast('장바구니를 비웠어요', { t: '되돌리기', go: 'cart', data: { undo: 1 } }); return; }
      if (t.closest('[data-svsave]')) {
        const inp = host.querySelector('[data-svname]'), name = ((inp && inp.value) || '').trim() || `${stamp(Date.now())} 장보기`;
        const x = Object.assign({ name, at: Date.now() }, snapshot()), i = SAVED.findIndex(o => o.name === name);
        if (i >= 0) SAVED.splice(i, 1);
        SAVED.unshift(x); SAVED = SAVED.slice(0, 20); save(SVKEY, SAVED); saveName = '';
        A.toast(i >= 0 ? `「${name}」 덮어썼어요` : `「${name}」 저장했어요 · 이 브라우저에만`); draw(); return;
      }
      const sl = t.closest('[data-svload]'); if (sl) { const x = SAVED[+sl.dataset.svload]; if (!x) return; const had = A.cart.list().length; undo = snapshot(); restore(x); A.toast(`「${x.name}」 불러왔어요`, had ? { t: '되돌리기', go: 'cart', data: { undo: 1 } } : null); return; }
      const sd = t.closest('[data-svdel]'); if (sd) { const i = +sd.dataset.svdel, x = SAVED[i]; if (!x) return; SAVED.splice(i, 1); save(SVKEY, SAVED); A.toast(`「${x.name}」 지웠어요`); draw(); return; }
      const fc = t.closest('[data-favc]'); if (fc) {
        const f = A.track.fav.list().find(o => o.rid === +fc.dataset.favc); if (!f) return;
        const r = rowOf({ id: f.rid, rid: f.rid });
        A.cart.set({ id: r ? r.id : f.rid, rid: f.rid, item: r ? r.item : f.item, n: r ? r.name : f.n }, f.times || 1, true); A.toast(`담았어요 · ${f.n} ${f.times || 1}회`); return;
      }
      if (t.closest('[data-gocraft]')) { A.go('craft'); return; }
      if (t.closest('[data-dsretry]')) { dsErr = null; dsQ = null; draw(); return; }
      const dr = t.closest('[data-detretry]'); if (dr) { delete detErr[+dr.dataset.detretry]; draw(); }
    });
    host.addEventListener('change', e => {
      const t = e.target;
      const ct = t.closest('[data-ctimes]'); if (ct) { setTimes(+ct.dataset.ctimes, ct.value); return; }
      const dn = t.closest('[data-done]'); if (dn) { if (dn.checked) DONE[dn.dataset.done] = 1; else delete DONE[dn.dataset.done]; save(DKEY, DONE); draw(); return; }
      const q = t.closest('[data-qty]'); if (q) {
        const k = q.dataset.qty, v = Math.round(+q.value), P = ds ? plan() : null, it = P && P.all.find(o => o.key === k);
        if (!isFinite(v) || v < 0 || q.value === '') delete QTY[k]; else if (it && v === it.need) delete QTY[k]; else QTY[k] = Math.min(99999, v);
        save(QKEY, QTY); draw();
      }
    });
    host.addEventListener('input', e => { if (e.target.matches('[data-svname]')) saveName = e.target.value; });
    host.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-svname]')) { e.preventDefault(); const b = host.querySelector('[data-svsave]'); if (b) b.click(); } });
  }
  // 다른 탭에서 담거나 · 사기/만들기를 바꾸거나 · 신호 기록이 오면 다시 그림
  ['jam:mkt-cart', 'jam:mkt-make', 'jam:mkt-track', 'jam:mkt-tdata', 'jam:mkt-settings'].forEach(k => addEventListener(k, () => { if (host && host.isConnected) soon(); }));

  function mount(el, api) {
    A = api;
    if (host !== el) { host = el; bind(); }
    const p = A.pending && A.pending('cart');
    if (p && p.undo && undo) { const u = undo; undo = null; restore(u); }
    if (!CR) host.innerHTML = '<div class="card msg">장바구니 준비 중…</div>';
    A.mod('craft').then(M => { CR = window.JamMarketCraft || M; if (CR.css) CR.css(); addCss(); draw(); }, e => { host.innerHTML = `<div class="card msg">화면 코드를 못 받았어요.<br><small>${esc(e.message)}</small></div>`; });
    if (A.icons && !A.iconsReady()) A.icons().then(() => draw());
  }
  window.JamMarketCart = { mount };
})();
