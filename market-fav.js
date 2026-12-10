/* market-fav.js — 💰 장터 「⭐ 즐겨찾기」 (7단계 · 예전 📒 제작 일지 자리)
 *
 * market.js 가 즐겨찾기 탭을 처음 열 때 받음. 화면 틀(.mkc 카드 · 꼬리표 · 버튼)은 market-craft.js 것을 같이 씀.
 *   완성품(레시피): 판매 예상가 · 원가 · 개당 남음 · 어제보다 · 재료 🟢🟡🔴 (📈 재료 트래킹 판단 그대로)
 *   그냥 템(⛏️ 채집물 · 🪙 교환템 · 🔎 시세 검색): 지금 최저가 · 평소 · 평소보다 몇 % · 「팔 때 🟢」
 *   줄을 누르면 재료(1회) · 메모 (메모는 이 브라우저에만, jamkeon.mkt.favMemo)
 * 담은 목록은 market.js API.track.fav (localStorage jamkeon.mkt.fav · all / toggle / toggleItem / saveAll).
 * 「어제보다」 = 📈 재료 트래킹이 쓰는 매시간 기록(data/track/t{n}.json)의 어제 판매 중앙값 (없으면 제작 상세 날짜별 가격, 그것도 없으면 안 보여 줌).
 * 판매자 · 구매자 이름은 안 씀 (가격 · 수량만).
 */
(function () {
  'use strict';
  const HQ_OFF = 10000000, UKEY = 'jamkeon.mkt.favUi', MKEY = 'jamkeon.mkt.favMemo';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gil = v => v == null || !isFinite(v) ? '-' : Math.round(v).toLocaleString('ko-KR');
  const sgn = v => v == null || !isFinite(v) ? '-' : (v > 0 ? '+' : v < 0 ? '−' : '') + gil(Math.abs(v));
  const perTxt = v => v == null || !isFinite(v) ? '-' : (v < 0 ? '−' : '') + (Math.abs(v) >= 100 ? gil(Math.abs(v)) : Math.abs(v) >= 10 ? Math.abs(v).toFixed(1) : Math.abs(v).toFixed(2));
  const dayTxt = v => v == null || !isFinite(v) ? '-' : v >= 10 ? gil(v) : v >= 1 ? v.toFixed(1) : v > 0 ? v.toFixed(2) : '0';
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const two = n => String(n).padStart(2, '0');
  const stamp = ms => { const t = new Date(ms); return `${t.getMonth() + 1}/${t.getDate()} ${two(t.getHours())}:${two(t.getMinutes())}`; };
  const curShort = c => String(c || '').replace(/용 화폐: /, ' ').replace(/^알라그 석판: (.+)$/, '석판($1)');
  const SIGI = { buy: '🟢', ok: '🟡', wait: '🔴', none: '⚪' };
  const KIND = { rcp: ['⚒️', '완성품'], gather: ['⛏️', '채집물'], exchange: ['🪙', '교환템'], item: ['🔎', '그 밖'] };
  const GROUPS = [['job', '직업별'], ['kind', '종류별'], ['none', '안 묶기']];
  const SORTS = [['net', '남는 돈 큰 순'], ['sell', '잘 팔리는 순'], ['added', '담은 순'], ['name', '이름']];
  const isRcp = f => f && f.rid != null && isFinite(f.rid);
  const fkey = f => isRcp(f) ? 'r' + f.rid : 'i' + f.id;
  const kindOf = f => isRcp(f) ? 'rcp' : KIND[f.k] ? f.k : 'item';

  const css = `
.mfav .fk4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}
.mfav .fk4>div{padding:16px 18px;min-width:0}.mfav .fk4 .k{font-size:12.5px;font-weight:600;color:var(--sub)}
.mfav .fk4 .v{font-size:24px;font-weight:750;letter-spacing:-.03em;margin-top:5px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mfav .fk4 .v small{font-size:13px;font-weight:600;color:var(--sub);margin-left:2px}.mfav .fk4 .v.p{color:var(--good)}.mfav .fk4 .v.m{color:var(--bad)}
.mfav .fk4 .d{font-size:12px;color:var(--sub);font-weight:500;margin-top:4px;line-height:1.45}
.mfav .fl{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 6px}
.mfav .fl .sp{flex:1}
.mfav .fsel{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--sub);border:1px solid var(--line);background:#fff;border-radius:999px;padding:3px 4px 3px 12px}
.mfav .fsel select{border:0;background:transparent;padding:5px 6px;font-size:13px;font-weight:700;max-width:140px;cursor:pointer}
.mfav .gh{font-size:13px;font-weight:800;color:#4b4760;margin:16px 4px 7px;display:flex;gap:8px;align-items:baseline}
.mfav .gh small{color:var(--sub);font-weight:600;font-size:12px}
.mfav .fcard{padding:0;overflow:hidden}
.mfav .fr{display:grid;grid-template-columns:40px minmax(0,1.4fr) 104px 104px 132px 104px auto;gap:10px 12px;align-items:center;padding:12px 14px;border-top:1px solid #f0eef5;font-size:13px;cursor:pointer;transition:background .15s}
.mfav .fcard>.fr:first-child{border-top:0}.mfav .fr:hover{background:#faf9fd}.mfav .fr.open{background:#f7f5ff}
.mfav .fr:focus-visible{outline:2px solid #4b3bd6;outline-offset:-2px}
.mfav .fr .ic{width:40px;height:40px;border-radius:12px;font-size:19px}
.mfav .fn{min-width:0}
.mfav .fn .ttl{display:flex;flex-wrap:wrap;align-items:center;gap:3px 6px}
.mfav .fn .ttl b{font-size:15px;font-weight:700;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}
.mfav .fn .tg{white-space:nowrap;font-size:11px;padding:0 7px;height:20px}
.mfav .tg.hot{background:var(--goodbg);color:#17703e}
.mfav .fn .k2{display:block;font-size:12px;color:var(--sub);font-weight:500;margin-top:3px}
.mfav .fn .mm{display:block;font-size:11.5px;color:#9a96aa;font-weight:500;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mfav .cv{min-width:0}.mfav .cv .k{display:block;font-size:11px;color:var(--sub);font-weight:600}
.mfav .cv .v{display:block;font-size:14.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;margin-top:1px}
.mfav .cv .v.p{color:var(--good)}.mfav .cv .v.m{color:var(--bad)}
.mfav .chg{display:block;font-size:11.5px;font-weight:800;white-space:nowrap;margin-top:1px}.mfav .chg.up{color:var(--good)}.mfav .chg.dn{color:var(--bad)}.mfav .chg.eq{color:var(--sub)}
.mfav .mats{display:inline-flex;gap:5px;white-space:nowrap;font-size:11.5px;font-weight:800;padding:4px 9px;border-radius:999px;background:#f4f2fa;font-variant-numeric:tabular-nums}
.mfav .acts{display:flex;gap:5px;justify-content:flex-end}
.mfav .ib{all:unset;box-sizing:border-box;cursor:pointer;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:#f3f1f8;font-size:14px;flex:none;transition:background .15s,transform .15s}
.mfav .ib:hover{background:#e9e5f6;transform:translateY(-1px)}.mfav .ib.cart{background:#eeebff}.mfav .ib.cart.on{background:#dff6e8}.mfav .ib.star{color:#d99a00;font-size:16px;background:#fff8e1}
.mfav .ib:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mfav .exp{background:#faf9fd;padding:12px 16px 14px 66px;border-top:1px dashed #e7e4ef;font-size:12.5px;animation:mfIn .2s ease both}
@keyframes mfIn{from{opacity:0;transform:translateY(-4px)}}
.mfav .exp h4{margin:0 0 6px;font-size:12.5px;font-weight:800}
.mfav .xm{display:grid;grid-template-columns:minmax(0,1fr) 64px 110px 120px;gap:8px;align-items:center;padding:5px 0;border-top:1px solid #f0eef5;color:#4b4760}
.mfav .xm:first-of-type{border-top:0}.mfav .xm>span{min-width:0}
.mfav .xm .xn{display:flex;align-items:center;gap:6px}.mfav .xm .xn b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mfav .xm .mi{width:20px;height:20px;border-radius:6px;flex:none;overflow:hidden;display:inline-block}
.mfav .xm.d1 .xn{padding-left:18px}.mfav .xm.d2 .xn{padding-left:34px}.mfav .xm.d1 .xn::before,.mfav .xm.d2 .xn::before{content:'└';color:#b4afc6}
.mfav .xm .qq{font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}.mfav .xm .u{white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:600}.mfav .xm .w{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--sub)}
.mfav .xf{display:flex;flex-wrap:wrap;gap:6px 16px;color:#4b4760}.mfav .xf b{font-variant-numeric:tabular-nums}
.mfav .memo{display:block;width:100%;margin-top:10px;min-height:54px;resize:vertical;font:inherit;font-size:13px;line-height:1.5;padding:9px 11px;border-radius:12px;border:1px dashed #d9d3ee;background:#fff;color:var(--ink)}
.mfav .memo:focus{outline:none;border-style:solid;border-color:#b9adff}
.mfav .memo-h{font-size:11.5px;color:var(--sub);font-weight:500;margin-top:4px}
.mfav .btns{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}
.mfav .bt{all:unset;box-sizing:border-box;cursor:pointer;font-size:12.5px;font-weight:700;padding:9px 13px;border-radius:12px;background:#f3f1f8;color:#3b3752;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.mfav .bt:hover{background:#e9e5f6}.mfav .bt.pr{background:var(--ac);color:#fff}.mfav .bt:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mfav .emp{text-align:center;padding:38px 20px}.mfav .emp .e{font-size:40px}.mfav .emp h3{margin:6px 0;font-size:19px;letter-spacing:-.02em}.mfav .emp p{margin:0 auto 12px;color:var(--sub);font-size:13.5px;line-height:1.7;max-width:560px}
.mfav .fchips{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:8px 0 0}
.mfav .fchips button{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;padding:6px 12px 6px 6px;border-radius:999px;background:#fff;border:1px solid var(--line);display:inline-flex;align-items:center;gap:6px;max-width:100%}
.mfav .fchips button:hover{border-color:#f1d47a;background:#fffbea}.mfav .fchips .ic{width:24px;height:24px;border-radius:999px;font-size:12px}
.mfav .fchips button span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mfav .fchips small{color:var(--good);font-weight:800}
.mfav .note2{font-size:12px;color:var(--sub);font-weight:500;margin:4px 4px 0;line-height:1.55}
@media(max-width:1180px){.mfav .fr{grid-template-columns:40px minmax(0,1.3fr) 96px 96px 124px 90px auto}}
@media(max-width:980px){
  .mfav .fk4{grid-template-columns:repeat(2,minmax(0,1fr))}
  .mfav .fr{grid-template-columns:40px minmax(0,1fr) auto;gap:6px 10px}
  .mfav .fr .fn{grid-column:2;grid-row:1}.mfav .fr .acts{grid-column:3;grid-row:1;align-self:start}
  .mfav .fr .cv{grid-column:2/4;display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px}
  .mfav .cv .k{display:inline;font-size:12px}.mfav .cv .v,.mfav .chg{display:inline}
  .mfav .fr .c6{grid-column:2/4}.mfav .fr .c6:empty{display:none}
  .mfav .exp{padding-left:16px}
}
@media(max-width:560px){
  .mfav .fk4 .v{font-size:19px}.mfav .fk4>div{padding:13px 14px}.mfav .fk4{gap:8px}
  .mfav .fr{padding:12px 10px;grid-template-columns:36px minmax(0,1fr) auto}.mfav .fr .ic{width:36px;height:36px}
  .mfav .acts{gap:4px}.mfav .ib{width:31px;height:31px;font-size:13px}
  .mfav .fl .sp{display:none}
  .mfav .xm{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px}.mfav .xm .xn{flex:1 1 100%}.mfav .xm .w{font-size:11.5px;margin-left:auto}
  .mfav .exp{padding:12px 12px 14px}
}
@media(prefers-color-scheme:dark){
  .mfav .fr{border-color:#2a2734}.mfav .fr:hover{background:#232130}.mfav .fr.open{background:#2a2540}
  .mfav .mats{background:#2a2734}.mfav .ib,.mfav .bt{background:#2a2734;color:#d6d2e4}.mfav .ib.cart{background:#2e2950}.mfav .ib.cart.on{background:#173826}.mfav .ib.star{background:#3b3214;color:#f2d27a}
  .mfav .bt.pr{background:#cfc6ff;color:#16151a}
  .mfav .exp{background:#1c1a26;border-color:#34313f}.mfav .xm{border-color:#2a2734;color:#c9c5d8}.mfav .xf{color:#c9c5d8}
  .mfav .memo{background:#15141b;border-color:#4a4378}.mfav .fsel,.mfav .fchips button{background:#1f1d28;border-color:#34313f}
  .mfav .gh{color:#c9c5d8}
}`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  let A = null, host = null, CR = null, TR = null, trP = null, undo = null;
  const UI = Object.assign({ f: 'all', g: 'job', sort: 'net', open: {} }, load(UKEY, {}));
  if (!UI.open || typeof UI.open !== 'object') UI.open = {};
  const saveUi = () => save(UKEY, { f: UI.f, g: UI.g, sort: UI.sort, open: UI.open });
  let MEMO = load(MKEY, {}); if (!MEMO || typeof MEMO !== 'object') MEMO = {};
  let memoT = 0; const saveMemo = () => { clearTimeout(memoT); memoT = 0; save(MKEY, MEMO); };

  /* ---------- 데이터 ---------- */
  let ds = null, dsP = null, dsQ = null, dsErr = null;
  const detErr = {}, liveTried = new Set();
  function loadDs() {
    const q = A.settings().quality;
    if (dsQ === q && (ds || dsP || dsErr)) return;
    dsQ = q; ds = null; dsErr = null;
    dsP = CR.data(A).then(d => { if (dsQ !== q) return; ds = d; dsP = null; soon(); }, e => { if (dsQ !== q) return; dsErr = e; dsP = null; soon(); });
  }
  function rowOf(rid) {
    if (!ds || !ds.rows) return null;
    if (!ds._fid) { ds._fid = new Map(); ds.rows.forEach(r => { const k = r.id % HQ_OFF, o = ds._fid.get(k); if (!o || (r.id < HQ_OFF && o.id >= HQ_OFF)) ds._fid.set(k, r); }); }
    return ds._fid.get(+rid) || null;
  }
  function needDetail(r) { if (ds.details[r.id] || detErr[r.id]) return; CR.loadDetail(ds, r.id).then(soon, e => { detErr[r.id] = e; soon(); }); }
  let soonT = 0; function soon() { if (!soonT) soonT = requestAnimationFrame(() => { soonT = 0; draw(); }); }
  // 📈 재료 트래킹 기록 (undefined = 받는 중 · null = 기록 없음)
  function tdata(id) { if (!TR) return undefined; return TR.data(id); }
  function sigOf(id, qty) { const d = tdata(id); if (d === undefined) return undefined; return d ? TR.analyze(d, Math.max(1, Math.round(qty) || 1)) : null; }
  // 매시간 기록이 없는 템(완성품 · 교환템 일부)은 처음 볼 때 한 번 바로 받아 옴 (트래킹 화면과 같은 방식)
  function wantLive(ids) {
    if (!TR) return;
    const need = ids.filter(id => tdata(id) === null && !liveTried.has(id) && !TR.liveOf(id));
    if (!need.length || TR.liveState().busy) return;
    need.forEach(id => liveTried.add(id)); setTimeout(() => TR.refreshLive(need), 0);
  }
  // 어제 판매 중앙값: 매시간 기록(한국 전체) → 없으면 제작 상세 날짜별 가격(지금 서버)
  const ydKey = sep => { const t = new Date(Date.now() + 9 * 3600e3 - 86400e3).toISOString(); return t.slice(5, 7) + sep + t.slice(8, 10); };
  function yesterday(itemId, trend) {
    const d = tdata(itemId);
    if (d && d.h) { const e = d.h.find(h => h[0] === ydKey('-')); if (e && e[1] && e[1].dc && e[1].dc[0] != null) return e[1].dc[0]; }
    if (trend && trend.d && trend.m) { const i = trend.d.indexOf(ydKey('/')); if (i >= 0 && trend.m[i] != null) return trend.m[i]; }
    return null;
  }

  /* ---------- 줄마다 숫자 ---------- */
  // 「팔 때 🟢」: 트래킹 판단이 🔴(지금 매물이 보통 가격대 위 · p75↑ 또는 +15%↑)이고 평소보다 5% 넘게 비쌀 때
  const hotOf = a => !!(a && a.signal.kind === 'wait' && a.diff != null && a.diff >= 5);
  function model(f, C) {
    const k = kindOf(f), memo = MEMO[fkey(f)] || '';
    if (k === 'rcp') {
      const r = rowOf(f.rid), o = { f, k, key: fkey(f), memo, n: (r && r.name) || f.n || '#' + f.rid, item: (r && r.item) || f.item, r };
      if (!r) return Object.assign(o, { miss: !!ds });
      const v = CR.view(ds, r, C.key), ra = r.resultAmount || 1;
      if (!ds.details[r.id]) needDetail(r);
      const m = ds.details[r.id] ? CR.detailOf(ds, r) : null, cost = m && m.changed && m.cost != null ? m.cost : r.cost;
      const net = v.sell != null && cost != null ? v.sell * (1 - C.tax) - cost : null;
      const sig = { buy: 0, ok: 0, wait: 0, none: 0, wait4: 0 };
      if (m) m.materials.forEach(x => { if (x.source !== '거래소' || !x.id) return; const a = sigOf(x.id, x.need || x.amount); if (a === undefined) sig.wait4++; else sig[a ? a.signal.kind : 'none']++; });
      const d = m && m.d, tr = d && d.views && d.views[C.key] && d.views[C.key].trend, yd = yesterday(r.item, tr);
      const pa = sigOf(r.item, 1);
      return Object.assign(o, { v, ra, m, cost, net, sell: v.sell, perDay: (v.soldQty || 0) / C.days, sig, loading: !m && !detErr[r.id], err: detErr[r.id],
        chg: v.sell != null && yd != null ? (v.sell - yd) * (1 - C.tax) : null, hot: hotOf(pa), sortNet: net, job: r.job });
    }
    const a = sigOf(f.id, 99), cur = a ? a.cur : null;
    const o = { f, k, key: fkey(f), memo, n: f.n || '#' + f.id, item: f.id, a, cur, wait: a === undefined, ref: a ? a.ref : null, diff: a ? a.diff : null,
      perDay: a ? a.sold7 / 7 : null, hot: hotOf(a), job: f.job };
    const unit = cur != null ? cur * (1 - C.tax) : null;
    if (k === 'gather') { o.v99 = unit != null ? unit * 99 : null; o.sortNet = unit; }
    else if (k === 'exchange') { const one = unit != null ? unit - (+f.cost || 0) : null; o.perCur = one != null && f.den ? one * (f.ra || 1) / f.den : null; o.sortNet = one; }
    else o.sortNet = unit;
    return o;
  }
  function calc() {
    const S = A.settings(), meta = A.meta(), C = { S, tax: A.taxRate(S), key: S.server, days: (meta.hours || 24) / 24 };
    const all = A.track.fav.all().map((f, i) => Object.assign(model(f, C), { i }));
    wantLive(all.map(o => o.item).filter(Boolean));
    return { all, C };
  }
  function sortList(L) {
    const by = UI.sort, nv = v => v == null || !isFinite(v) ? -Infinity : v;
    if (by === 'added') return L.slice().sort((p, q) => (p.f.at || 0) - (q.f.at || 0) || p.i - q.i);
    if (by === 'name') return L.slice().sort((p, q) => p.n.localeCompare(q.n, 'ko'));
    if (by === 'sell') return L.slice().sort((p, q) => nv(q.perDay) - nv(p.perDay) || p.i - q.i);
    return L.slice().sort((p, q) => nv(q.sortNet) - nv(p.sortNet) || p.i - q.i);
  }
  function groupOf(o) {
    if (UI.g === 'none') return ['all', ''];
    if (UI.g === 'job' && o.k === 'rcp') return ['j:' + (o.job || '?'), `⚒️ ${o.job || '완성품'}`];
    const K = KIND[o.k];
    return ['k:' + o.k, `${K[0]} ${K[1]}`];
  }

  /* ---------- 그리기 ---------- */
  const ico = (id, big) => A.icon ? A.icon(id, '📦', big) : '📦';
  const sigLine = o => {
    if (o.loading) return '<span class="mats" title="재료 받는 중"><span class="spin" style="width:11px;height:11px;border-width:2px;margin:0"></span></span>';
    if (!o.m) return '';
    const s = o.sig, parts = ['buy', 'ok', 'wait'].filter(k => s[k]).map(k => `${SIGI[k]}${s[k]}`);
    if (!parts.length) return s.wait4 ? '<span class="mats" title="재료 시세 기록 받는 중">⋯</span>' : '';
    return `<span class="mats" title="재료 신호 · 📈 재료 트래킹 판단 (🟢 살 때 · 🟡 보통 · 🔴 기다려)">${parts.join(' ')}</span>`;
  };
  const chgTxt = (v, unit) => v == null || !isFinite(v) ? '' : Math.abs(v) < (unit === '%' ? 0.5 : 1) ? `<span class="chg eq">${unit === '%' ? '평소랑 같아요' : '어제랑 같아요'}</span>`
    : `<span class="chg ${v > 0 ? 'up' : 'dn'}">${v > 0 ? '▲' : '▼'} ${unit === '%' ? `평소보다 ${Math.abs(v).toFixed(0)}%` : `어제보다 ${gil(Math.abs(v))}`}</span>`;
  const cv = (k, v, cls, extra) => `<div class="cv"><span class="k">${k}</span><span class="v${cls ? ' ' + cls : ''}">${v}</span>${extra || ''}</div>`;
  function tagOf(o) {
    const f = o.f;
    if (o.k === 'rcp') return o.r ? `<i class="tg info">⚒️ ${esc(o.r.job)} Lv ${o.r.level}</i>${o.r.id >= HQ_OFF ? '<i class="tg hq">✨ HQ</i>' : ''}` : '<i class="tg">⚒️ 완성품</i>';
    if (o.k === 'gather') return `<i class="tg good">⛏️ ${f.job ? esc(f.job) + (f.lv ? ' Lv ' + f.lv : '') : '채집물'}</i>`;
    if (o.k === 'exchange') return `<i class="tg book">${f.mk ? '🧪' : '🪙'} ${esc(curShort(f.cur) || '교환')}${f.den ? ' ' + gil(f.den) : ''}</i>`;
    return '<i class="tg">🔎 시세 검색</i>';
  }
  function rowHtml(o) {
    const open = !!UI.open[o.key], f = o.f, memo1 = (o.memo || '').split('\n')[0].trim();
    const head = `<span class="ic" aria-hidden="true">${ico(o.item)}</span><div class="fn"><span class="ttl"><b>${esc(o.n)}</b>${tagOf(o)}${o.hot ? '<i class="tg hot" title="지금 매물이 평소 가격대보다 비싸요 · 팔기 좋은 때">팔 때 🟢</i>' : ''}</span>
      <span class="k2">${o.miss ? '지금 시세표에 없어요 · ⚙️ 품질 설정을 확인해 보세요' : o.wait ? '<span class="spin" style="width:11px;height:11px;border-width:2px"></span>시세 기록 받는 중…' : o.perDay != null ? `하루 ${dayTxt(o.perDay)}개 팔림` : '판매 기록 없음'}</span>${memo1 && !open ? `<span class="mm">📝 ${esc(memo1)}</span>` : ''}</div>`;
    let cols;
    if (o.k === 'rcp') {
      const inC = o.r && A.cart.has(o.r.id);
      cols = o.r ? cv('판매 예상가', gil(o.sell)) + cv('원가', o.loading && o.cost == null ? '…' : gil(o.cost)) + cv('개당 남음', sgn(o.net), o.net == null ? '' : o.net >= 0 ? 'p' : 'm', chgTxt(o.chg, 'gil')) + `<div class="c6">${sigLine(o)}</div>` : '<div class="cv"></div><div class="cv"></div><div class="cv"></div><div class="c6"></div>';
      cols += `<div class="acts">${o.r ? `<button type="button" class="ib cart${inC ? ' on' : ''}" data-fcart="${esc(o.key)}" title="${inC ? '🛒 장바구니에 있어요 · 1회 더 담기' : '🛒 장바구니에 1회 담기'}" aria-label="${esc(o.n)} 장바구니에 담기">🛒</button>` : ''}<button type="button" class="ib" data-ftrk="${esc(o.key)}" title="📈 재료 트래킹 「완성품 기준」에서 보기" aria-label="재료 트래킹에서 보기">📈</button><button type="button" class="ib star" data-fdel="${esc(o.key)}" title="즐겨찾기에서 빼기" aria-label="${esc(o.n)} 즐겨찾기에서 빼기">★</button></div>`;
    } else {
      const lo = cv('지금 최저가', o.wait ? '…' : gil(o.cur)), usual = (extra) => cv('평소', o.wait ? '…' : gil(o.ref), '', extra);
      if (o.k === 'gather') cols = lo + usual() + cv('99개 팔면', o.v99 == null ? '-' : sgn(o.v99), o.v99 == null ? '' : 'p', chgTxt(o.diff, '%'));
      else if (o.k === 'exchange') cols = lo + cv('화폐 1개당', o.perCur == null ? '-' : perTxt(o.perCur) + '길', o.perCur == null ? '' : o.perCur >= 0 ? '' : 'm') + usual(chgTxt(o.diff, '%'));
      else cols = lo + cv('매물', o.a ? gil(o.a.cnt) + '건' : o.wait ? '…' : '-') + usual(chgTxt(o.diff, '%'));
      cols += `<div class="c6"></div><div class="acts"><button type="button" class="ib" data-fprice="${esc(o.key)}" title="🔎 시세 검색에서 보기" aria-label="시세 검색에서 보기">🔎</button><button type="button" class="ib" data-ftrk="${esc(o.key)}" title="📈 재료 트래킹 「개별 품목」에서 보기" aria-label="재료 트래킹에서 보기">📈</button><button type="button" class="ib star" data-fdel="${esc(o.key)}" title="즐겨찾기에서 빼기" aria-label="${esc(o.n)} 즐겨찾기에서 빼기">★</button></div>`;
    }
    return `<div class="fr${open ? ' open' : ''}" data-fopen="${esc(o.key)}" role="button" tabindex="0" aria-expanded="${open}">${head}${cols}</div>${open ? expHtml(o) : ''}`;
  }
  function srcTxt(x) {
    if (x.source === '거래소') return x.world && !String(x.world).startsWith('매물 없음') ? String(x.world).split(/\s*[,(]/)[0].trim() : '매물 없음';
    if (x.source === 'NPC') return '🏪 NPC 상점';
    if (x.source === '직접 제작') return '🔨 직접 제작';
    if (x.source === '교환') return '🪙 교환' + (x.world ? ' · ' + x.world : '');
    if (/채집/.test(x.source || '')) return '⛏ ' + x.source;
    return x.source || '-';
  }
  function expHtml(o) {
    let body = '';
    if (o.k === 'rcp') {
      if (!o.r) body = '<p class="note2" style="margin:0">지금 품질 시세표에 이 레시피가 없어요.</p>';
      else if (o.err) body = `<p class="note2" style="margin:0">재료 목록을 못 받았어요 (${esc(o.err.message)}) <button type="button" class="bt" data-fdet="${o.r.id}">다시</button></p>`;
      else if (!o.m) body = '<p class="note2" style="margin:0"><span class="spin"></span>재료 목록 받는 중…</p>';
      else body = `<h4>재료 (1회${o.ra > 1 ? ` · ${o.ra}개 나와요` : ''})</h4>${o.m.materials.map(x => {
        const a = x.source === '거래소' && x.id ? sigOf(x.id, x.need || x.amount) : null, sg = a === undefined ? '⋯ ' : a ? SIGI[a.signal.kind] + ' ' : '';
        return `<div class="xm d${Math.min(2, x.depth || 0)}"><span class="xn"><span class="mi" aria-hidden="true">${ico(x.id)}</span><b>${esc(x.name)}</b></span><span class="qq">×${gil(x.amount)}</span><span class="u"${a ? ` title="${esc(a.signal.label)} · ${esc(a.signal.text)}"` : ''}>${sg}${gil(x.unit)}</span><span class="w">${esc(srcTxt(x))}</span></div>`;
      }).join('')}`;
    } else {
      const a = o.a;
      body = a ? `<div class="xf"><span>지금 판단 <b>${SIGI[a.signal.kind]} ${esc(a.signal.label)}</b></span><span>보통 가격대 <b>${a.p25 != null ? `${gil(a.p25)}~${gil(a.p75)}` : '-'}</b></span><span>7일 판매 <b>${gil(a.sold7)}개</b></span><span>매물 <b>${gil(a.cnt)}건</b></span>${a.best ? `<span>제일 싼 서버 <b>${esc(a.best.name)}</b></span>` : ''}</div><p class="note2" style="margin:6px 0 0">${esc(a.signal.text)}</p>`
        : o.wait ? '<p class="note2" style="margin:0"><span class="spin"></span>시세 기록 받는 중…</p>' : '<p class="note2" style="margin:0">아직 시세 기록이 없어요. 🔎 시세 검색에서 지금 매물을 볼 수 있어요.</p>';
    }
    return `<div class="exp">${body}<textarea class="memo" data-memo="${esc(o.key)}" maxlength="500" rows="2" placeholder="📝 메모 (예: 하우징 시즌에 잘 나감 · 주말엔 HQ로)" aria-label="${esc(o.n)} 메모">${esc(o.memo)}</textarea><div class="memo-h">메모는 이 브라우저에만 저장돼요.</div></div>`;
  }
  function topRecipes(n) {
    if (!ds || !ds.rows) return [];
    const S = A.settings(), tax = A.taxRate(S), F = S.craft, days = (A.meta().hours || 24) / 24, seen = new Set(), out = [];
    for (const r of ds.rows) {
      if (r.level > (F.jobLevels[r.job] != null ? F.jobLevels[r.job] : 100)) continue;
      const v = CR.view(ds, r, S.server); if (v.sell == null || r.cost == null || (v.sales || 0) < Math.max(3, F.minSales || 0) || (v.soldQty || 0) / days < 1) continue;
      const net = v.sell * (1 - tax) - r.cost; if (net <= 0) continue;
      out.push({ r, net });
    }
    out.sort((a, b) => b.net - a.net);
    return out.filter(o => { const k = o.r.id % HQ_OFF; if (seen.has(k) || A.track.fav.has(k)) return false; seen.add(k); return true; }).slice(0, n);
  }
  function emptyHtml() {
    const top = topRecipes(4);
    return `<div class="card emp"><div class="e">⭐</div><h3>아직 즐겨찾은 게 없어요</h3><p>자주 만드는 완성품이나 자주 캐서 파는 템을 어느 탭에서든 <b>☆ 즐겨찾기</b>로 담아 두면<br>여기서 한눈에 남는 돈 · 시세 변화 · 재료 상태를 볼 수 있어요.<br><small>⚒️ 제작 수익 · 🔎 시세 검색 · ⛏️ 채집 · 🪙 교환 상세에 ☆ 버튼이 있어요.</small></p>
      <p class="note2" style="font-size:12.5px;margin:4px auto 0">요즘 남는 돈 큰 완성품 · 누르면 바로 담겨요</p>
      ${top.length ? `<div class="fchips">${top.map(o => `<button type="button" data-fadd="${o.r.id % HQ_OFF}"><span class="ic" aria-hidden="true">${ico(o.r.item)}</span><span>☆ ${esc(o.r.name)} <small>${sgn(o.net)}</small></span></button>`).join('')}</div>` : dsErr ? '' : '<p class="note2"><span class="spin"></span>제작 시세표 받는 중…</p>'}
      <button type="button" class="btn2" data-gocraft="1" style="margin-top:16px">⚒️ 제작 수익 보러 가기</button></div>`;
  }
  function kpiHtml(all) {
    const R = all.filter(o => o.k === 'rcp'), n = all.length, nr = R.length;
    const priced = R.filter(o => o.net != null), sum = priced.reduce((s, o) => s + o.net * (o.ra || 1), 0), loading = R.some(o => o.loading);
    const hot = all.filter(o => o.hot).length, red = R.filter(o => o.sig && o.sig.wait).length;
    return `<div class="fk4"><div class="card"><div class="k">즐겨찾기</div><div class="v">${n}<small>개</small></div><div class="d">완성품 ${nr} · 그냥 템 ${n - nr}</div></div>
      <div class="card"><div class="k">지금 1회씩 만들어 팔면${nr ? ` (${nr}개)` : ''}</div><div class="v ${sum >= 0 ? 'p' : 'm'}">${priced.length ? sgn(sum) + '<small>길</small>' : '-'}</div><div class="d">재료 다 사는 기준${priced.length < nr ? ` · 시세 없는 것 ${nr - priced.length}개 빼고` : ''}${loading ? ' · 재료 받는 중…' : ''}</div></div>
      <div class="card"><div class="k">평소보다 비싸게 팔리는 중</div><div class="v${hot ? ' p' : ''}">${hot}<small>개</small></div><div class="d">팔 때 🟢</div></div>
      <div class="card"><div class="k">재료가 비싼 완성품</div><div class="v${red ? ' m' : ''}">${red}<small>개</small></div><div class="d">🔴 기다려 재료 있음</div></div></div>`;
  }
  function listHtml(all) {
    const cnt = k => k === 'all' ? all.length : all.filter(o => o.k === k).length;
    const fs = [['all', '전체'], ['rcp', '⚒️ 완성품'], ['gather', '⛏️ 채집물'], ['exchange', '🪙 교환템']].concat(cnt('item') ? [['item', '🔎 그 밖']] : []);
    if (!fs.some(x => x[0] === UI.f)) UI.f = 'all';
    const L = sortList(all.filter(o => UI.f === 'all' || o.k === UI.f)), groups = [];
    L.forEach(o => { const [gk, gt] = groupOf(o); let g = groups.find(x => x.gk === gk); if (!g) groups.push((g = { gk, gt, rows: [] })); g.rows.push(o); });
    const sel = (k, opts, v, lb) => `<label class="fsel">${lb}<select data-fsel="${k}" aria-label="${lb}">${opts.map(([x, t]) => `<option value="${x}"${x === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
    const chips = `<div class="fl">${fs.map(([k, t]) => `<button type="button" class="chip${UI.f === k ? ' on' : ''}" data-ff="${k}">${t} <b>${cnt(k)}</b></button>`).join('')}<span class="sp"></span>${sel('g', GROUPS, UI.g, '묶기')}${sel('sort', SORTS, UI.sort, '정렬')}</div>`;
    const sub = g => {return `${g.rows.length}개${g.gk === 'k:gather' ? ' · 내가 캐서 파는 것' : ''}`; };
    const body = groups.length ? groups.map(g => `${g.gt ? `<div class="gh">${esc(g.gt)} <small>${sub(g)}</small></div>` : '<div style="height:8px"></div>'}<div class="card fcard">${g.rows.map(rowHtml).join('')}</div>`).join('')
      : `<div class="card empty">이 종류로 즐겨찾은 게 없어요.<br><button type="button" class="btn2 ghost" data-ff="all" style="margin-top:8px">전체 보기</button></div>`;
    const nr = all.filter(o => o.k === 'rcp' && o.r).length;
    return chips + body + `<div class="btns">${nr ? `<button type="button" class="bt pr" data-fallcart="1">🛒 완성품 전부 장바구니에 (1회씩)</button>` : ''}<button type="button" class="bt" data-fgotrk="1">📈 재료 트래킹에서 보기</button><button type="button" class="bt" data-fdl="1">⬇ 목록 텍스트로 받기</button></div>
      <p class="note2">줄을 누르면 재료 · 메모가 펼쳐져요. 「어제보다」는 어제 판매 중앙값과 비교한 개당 남는 돈 변화 · 「평소」는 📈 재료 트래킹의 보통 가격 기준이에요.</p>`;
  }
  function draw() {
    if (!host || !host.isConnected || !CR || !A.meta()) return;
    loadDs();
    if (!TR && !trP) trP = A.mod('track').then(M => { TR = M; TR.use(A); soon(); }, () => { trP = null; });
    const favs = A.track.fav.all();
    let html;
    if (!favs.length) html = emptyHtml();
    else if (dsErr) html = `<div class="card empty">제작 시세표를 못 받았어요.<br><small>${esc(dsErr.message)}</small><br><button type="button" class="btn2" data-dsretry="1" style="margin-top:10px">다시 시도</button></div>`;
    else if (!ds) html = `<div class="card loading"><span class="spin"></span>${esc(A.settings().quality)} 제작 시세표 받는 중… (처음 한 번)</div>`;
    else { const { all } = calc(); html = kpiHtml(all) + listHtml(all); }
    // 메모를 쓰는 중이면 다시 그린 뒤에도 커서 그대로
    const f = document.activeElement, mk = f && host.contains(f) && f.matches('[data-memo]') ? [f.dataset.memo, f.selectionStart, f.selectionEnd] : null;
    host.innerHTML = `<div class="mkc mfav">${html}</div>`;
    if (mk) { const t = host.querySelector(`[data-memo="${CSS.escape(mk[0])}"]`); if (t) { t.focus(); try { t.setSelectionRange(mk[1], mk[2]); } catch (e) {} } }
  }

  /* ---------- 글로 뽑기 ---------- */
  function favText() {
    const { all, C } = calc(), L = sortList(all), out = [`⭐ 즐겨찾기 (${stamp(Date.now())}) · 판매세 ${Math.round(C.tax * 100)}%`];
    ['rcp', 'gather', 'exchange', 'item'].forEach(k => {
      const rows = L.filter(o => o.k === k); if (!rows.length) return;
      out.push('', `== ${KIND[k][0]} ${KIND[k][1]} ==`);
      rows.forEach(o => {
        if (k === 'rcp') out.push(`- ${o.n}${o.r ? ` (${o.r.job} Lv${o.r.level})` : ''} · 판매 예상가 ${gil(o.sell)} · 원가 ${gil(o.cost)} · 개당 남음 ${sgn(o.net)}${o.chg != null ? ` (어제보다 ${sgn(o.chg)})` : ''} · 하루 ${dayTxt(o.perDay)}개${o.m ? ` · 재료 🟢${o.sig.buy} 🟡${o.sig.ok} 🔴${o.sig.wait}` : ''}`);
        else out.push(`- ${o.n} · 지금 최저가 ${gil(o.cur)} · 평소 ${gil(o.ref)}${o.diff != null ? ` (${o.diff >= 0 ? '+' : '−'}${Math.abs(o.diff).toFixed(0)}%)` : ''}${o.k === 'gather' && o.v99 != null ? ` · 99개 팔면 ${sgn(o.v99)}` : ''}${o.k === 'exchange' && o.perCur != null ? ` · 화폐 1개당 ${perTxt(o.perCur)}길` : ''}${o.hot ? ' · 팔 때 🟢' : ''}`);
        if (o.memo) out.push(...o.memo.split('\n').filter(Boolean).map(l => `    📝 ${l}`));
      });
    });
    return out.join('\n');
  }

  /* ---------- 이벤트 ---------- */
  const byKey = k => A.track.fav.all().find(f => fkey(f) === k) || null;
  function removeFav(k) {
    const f = byKey(k); if (!f) return;
    undo = A.track.fav.all();
    if (isRcp(f)) A.track.fav.toggle({ rid: f.rid }, true); else A.track.fav.toggleItem({ id: f.id }, true);
    delete UI.open[k]; saveUi();
    A.toast(`즐겨찾기에서 뺐어요 · ${f.n || ''}`, { t: '되돌리기', go: 'fav', data: { undo: 1 } });
  }
  function addCart(o, quiet) { const r = o.r; if (!r) return false; const inC = A.cart.get(r.id); A.cart.set({ id: r.id, rid: r.id % HQ_OFF, item: r.item, n: r.name }, inC ? inC.times + 1 : 1, quiet); return true; }
  function bind() {
    host.addEventListener('click', e => {
      const t = e.target;
      const fc = t.closest('[data-fcart]'); if (fc) { const o = calc().all.find(x => x.key === fc.dataset.fcart); if (o) addCart(o); return; }
      const ft = t.closest('[data-ftrk]'); if (ft) {
        const f = byKey(ft.dataset.ftrk); if (!f) return;
        if (isRcp(f)) A.go('track', { view: 'fav' });
        else { A.track.add({ id: f.id, n: f.n, qty: 99, from: '⭐ 즐겨찾기' }, true); A.go('track', { sel: f.id }); }
        return;
      }
      const fp = t.closest('[data-fprice]'); if (fp) { const f = byKey(fp.dataset.fprice); if (f) A.go('price', { id: f.id, n: f.n }); return; }
      const fd = t.closest('[data-fdel]'); if (fd) { removeFav(fd.dataset.fdel); return; }
      const dt = t.closest('[data-fdet]'); if (dt) { delete detErr[+dt.dataset.fdet]; draw(); return; }
      if (t.closest('[data-memo]')) return;
      const fo = t.closest('[data-fopen]'); if (fo) { const k = fo.dataset.fopen; if (UI.open[k]) delete UI.open[k]; else UI.open[k] = 1; saveUi(); if (memoT) saveMemo(); draw(); return; }
      const ff = t.closest('[data-ff]'); if (ff) { UI.f = ff.dataset.ff; saveUi(); draw(); return; }
      const fa = t.closest('[data-fadd]'); if (fa) { const r = rowOf(+fa.dataset.fadd); if (r) A.track.fav.toggle({ rid: r.id % HQ_OFF, item: r.item, n: r.name }, true); A.toast(`⭐ 즐겨찾기 · ${r ? r.name : ''}`); return; }
      if (t.closest('[data-fallcart]')) {
        let n = 0, had = 0;
        calc().all.filter(o => o.k === 'rcp' && o.r).forEach(o => { if (A.cart.has(o.r.id)) had++; else { A.cart.set({ id: o.r.id, rid: o.r.id % HQ_OFF, item: o.r.item, n: o.r.name }, 1, true); n++; } });
        A.toast(n ? `🛒 ${n}개 담았어요 (1회씩)${had ? ` · ${had}개는 이미 있어요` : ''}` : '이미 다 장바구니에 있어요', { t: '장바구니 보기 →', go: 'cart' });
        return;
      }
      if (t.closest('[data-fgotrk]')) { A.go('track', { view: 'fav' }); return; }
      if (t.closest('[data-fdl]')) {
        try { const url = URL.createObjectURL(new Blob([favText()], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a'), d = new Date();
          a.href = url; a.download = `jamkeon-fav-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.txt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); A.toast('텍스트 파일로 받았어요'); } catch (x) { A.toast('파일을 못 만들었어요'); }
        return;
      }
      if (t.closest('[data-gocraft]')) { A.go('craft'); return; }
      if (t.closest('[data-dsretry]')) { dsErr = null; dsQ = null; draw(); }
    });
    host.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-fopen]')) { e.preventDefault(); e.target.click(); } });
    host.addEventListener('change', e => { const s = e.target.closest('[data-fsel]'); if (s) { UI[s.dataset.fsel] = s.value; saveUi(); draw(); } });
    host.addEventListener('input', e => {
      const m = e.target.closest('[data-memo]'); if (!m) return;
      const v = m.value.slice(0, 500); if (v.trim()) MEMO[m.dataset.memo] = v; else delete MEMO[m.dataset.memo];
      clearTimeout(memoT); memoT = setTimeout(saveMemo, 400);
    });
    host.addEventListener('focusout', e => { if (e.target.matches('[data-memo]') && memoT) saveMemo(); });
  }
  addEventListener('pagehide', () => { if (memoT) saveMemo(); });
  // 다른 탭에서 담거나 · 시세 기록이 오거나 · 설정이 바뀌면 다시 그림
  ['jam:mkt-track', 'jam:mkt-tdata', 'jam:mkt-cart', 'jam:mkt-make', 'jam:mkt-settings'].forEach(k => addEventListener(k, () => { if (host && host.isConnected) soon(); }));

  function mount(el, api) {
    A = api;
    if (host !== el) { host = el; bind(); }
    const p = A.pending && A.pending('fav');
    if (p && p.undo && undo) { const u = undo; undo = null; A.track.fav.saveAll(u); }
    if (!CR) host.innerHTML = '<div class="card msg">즐겨찾기 준비 중…</div>';
    A.mod('craft').then(M => { CR = window.JamMarketCraft || M; if (CR.css) CR.css(); addCss(); draw(); }, e => { host.innerHTML = `<div class="card msg">화면 코드를 못 받았어요.<br><small>${esc(e.message)}</small></div>`; });
    if (A.icons && !A.iconsReady()) A.icons().then(() => draw());
  }
  window.JamMarketFav = { mount };
})();
