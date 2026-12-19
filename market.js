/* market.js — 💰 장터 (원본: 에오르제아에서 장사꾼으로 살아남기)
 *
 * 입구 4번째 카드를 처음 누를 때만 받는 코드 (hub.js loadMarket).
 * 시세 계산 결과는 원본 저장소(don_duruwa)의 GitHub Actions 가 매시간 만들어서 Cloudflare 「데이터 창고」에 올림.
 * 여기선 그 data/*.json 을 로그인 없이 받아 와서 보여주기만 함. 내 설정·트래킹·장바구니·즐겨찾기는 이 브라우저(localStorage)에만 저장.
 *
 * 1단계: 탭 틀 · 데이터 상태 · 내 설정 · 6단계: 🛒 장바구니 (market-cart.js) · 7단계: ⭐ 즐겨찾기 (market-fav.js)
 */
(function () {
  'use strict';
  const BASE = 'https://don-duruwa.pages.dev/data/';
  const SKEY = 'jamkeon.mkt.set';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TABS = [
    { k: 'price', t: '🔎 시세 검색' },
    { k: 'craft', t: '⚒️ 제작 수익', step: 2, d: '만들 수 있는 템마다 「판매가 − 재료비 − 세금 = 남는 돈」 순위. 재료는 사기 · 만들기 · 채집 중 제일 싼 길로 계산하고, 누르면 서버별 판매가 · 가격 추이 · 재료 구하는 법까지.' },
    { k: 'gather', t: '⛏️ 채집', d: '캐서 바로 팔면 얼마인지, 하루에 얼마나 벌 수 있는지 순위.' },
    { k: 'exchange', t: '🪙 교환', d: '군표 · 화폐 · 석판으로 바꿔서 팔면 화폐 1개당 몇 길인지, 교환 재료로 뭘 만들면 제일 남는지.' },
    { k: 'track', t: '📈 재료 트래킹', d: '지켜볼 재료의 14일 가격 이력과 🟢 살 때 · 🟡 보통 · 🔴 기다려 신호, 어느 서버에서 몇 개 사면 제일 싼지.' },
    { k: 'cart', t: '🛒 장바구니', d: '만들 걸 담고 횟수를 바꾸면 예상 수익 합계와 서버별 장보기 목록.' },
    { k: 'fav', t: '⭐ 즐겨찾기', d: '즐겨찾은 완성품 · 채집물 · 교환템을 한곳에서 남는 돈 · 시세 변화 · 재료 상태로.' },
    { k: 'fc', t: '🏠 우리 부대', d: '같은 부대 사람끼리 누가 무엇을 팔고 있는지 · 내 매물이 최저가인지 · 부대원끼리 겹치는지.' },
    { k: 'set', t: '⚙️ 내 설정' }
  ];
  // 🏠 우리 부대 탭은 부대에 들어간 사람만 (market-fc.js 가 계정 서버에서 확인)
  let fcOn = false;
  const tabVis = t => t.k !== 'fc' || fcOn || tab === 'fc';
  const QUAL = ['NQ', 'HQ', '통합'];
  const css = `
.jb.jmk-host.in{animation-fill-mode:backwards}
.jmk-host{background:radial-gradient(60% 50% at 0% 0%,#efe9ff,transparent 70%),radial-gradient(50% 50% at 100% 10%,#ffeede,transparent 70%),radial-gradient(60% 60% at 50% 100%,#e2f4ff,transparent 70%),#f7f6fb!important}
.jmk{--ink:#16151a;--sub:#6f6c78;--line:#e7e4ef;--ac:#221d3d;--up:#1f9d55;--dn:#e5484d;--gold:#d99a00;--card:#ffffffe8;color:var(--ink);max-width:1560px;margin:0 auto;padding:78px clamp(16px,3vw,40px) 70px;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}
.jmk *{box-sizing:border-box}
.jmk .jmk-cr{margin:36px 0 0;text-align:center;font-size:10.5px;line-height:1.6;color:#9a96aa;font-weight:500;letter-spacing:-.01em}
.jmk .top{display:flex;align-items:flex-end;gap:12px 18px;flex-wrap:wrap;margin-bottom:14px;min-width:0}
.jmk h1{margin:0;font:700 clamp(34px,4vw,50px)/1 'Gowun Batang',serif;letter-spacing:-.04em}
.jmk .lead{margin:8px 0 0;color:var(--sub);font-size:13.5px;line-height:1.6;max-width:620px}
.jmk .upd{margin-left:auto;font-size:12.5px;font-weight:500;color:var(--sub);display:flex;align-items:center;gap:7px;white-space:nowrap}
.jmk .upd i{width:8px;height:8px;border-radius:50%;background:var(--up);box-shadow:0 0 0 4px #1f9d5522;animation:jmkP 2s infinite}
.jmk .upd.old i{background:var(--gold);box-shadow:0 0 0 4px #d99a0022}.jmk .upd.bad i{background:var(--dn);box-shadow:0 0 0 4px #e5484d22;animation:none}
@keyframes jmkP{50%{box-shadow:0 0 0 7px #1f9d5500}}
.jmk .seg{display:flex;width:max-content;max-width:100%;overflow-x:auto;scrollbar-width:none;gap:3px;padding:4px;border-radius:999px;background:#ffffff80;border:1px solid #fff;box-shadow:0 10px 30px -22px #2a2a6a;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);margin:0 0 16px}
.jmk .seg::-webkit-scrollbar{display:none}
.jmk .seg button{all:unset;display:inline-flex;align-items:center;justify-content:center;gap:5px;line-height:1.2;border-radius:999px;padding:8px 15px;font-size:13.5px;font-weight:600;color:#4b4760;cursor:pointer;white-space:nowrap}
.jmk .seg button:focus-visible{outline:2px solid #4b3bd6;outline-offset:1px}
.jmk .seg button.on{background:var(--ac);color:#fff;box-shadow:0 8px 18px -10px var(--ac)}
.jmk .seg{position:relative}.jmk .seg .ind{position:absolute;left:0;top:4px;bottom:4px;border-radius:999px;background:var(--ac);box-shadow:0 8px 18px -10px var(--ac);transition:transform .32s cubic-bezier(.3,.9,.3,1),width .32s cubic-bezier(.3,.9,.3,1);pointer-events:none}
.jmk .seg.ind-on button{position:relative;z-index:1;transition:color .25s}.jmk .seg.ind-on button.on{background:transparent;box-shadow:none}
.jmk .mk-in{animation:jmkIn .28s cubic-bezier(.2,.8,.2,1) both}@keyframes jmkIn{from{opacity:0;transform:translateY(8px)}}
@media(prefers-reduced-motion:reduce){.jmk *{animation:none!important;transition:none!important}}
.jmk .card{background:var(--card);border:1px solid #fff;border-radius:24px;box-shadow:0 18px 44px -30px #2a2a6a88}
.jmk .soon{padding:34px 28px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px 22px;align-items:center}
.jmk .soon .big{font-size:46px;line-height:1}
.jmk .soon h2{margin:0 0 6px;font-size:21px;font-weight:700;letter-spacing:-.03em}
.jmk .soon p{margin:0;color:#4b4760;font-size:14px;line-height:1.65}
.jmk .soon .st{display:inline-block;margin-top:12px;font-size:12px;font-weight:600;color:#5a4fb0;background:#efecff;border-radius:999px;padding:5px 11px}
.jmk .stat{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:14px}
.jmk .stat>div{padding:16px 18px}
.jmk .k{font-size:12px;font-weight:600;color:var(--sub)}
.jmk .v{font-size:22px;font-weight:700;letter-spacing:-.03em;margin-top:4px;font-variant-numeric:tabular-nums}
.jmk .v small{font-size:12.5px;font-weight:600;color:var(--sub);margin-left:3px}
.jmk .msg{padding:26px;text-align:center;color:var(--sub);font-size:14px;line-height:1.6}
.jmk .msg button,.jmk .btn{all:unset;cursor:pointer;display:inline-block;margin-top:10px;padding:9px 16px;border-radius:999px;background:var(--ac);color:#fff;font-size:13px;font-weight:600}
.jmk .btn.ghost{background:#fff;color:var(--ac);box-shadow:inset 0 0 0 1px var(--line)}
/* 설정 */
.jmk .sets{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.jmk .sets>section{padding:20px 22px}
.jmk .sets h3{margin:0 0 4px;font-size:16px;font-weight:700;letter-spacing:-.02em}
.jmk .sets .hint{margin:0 0 14px;color:var(--sub);font-size:12.5px;line-height:1.55}
.jmk .fld{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #f0eef5;font-size:13.5px;font-weight:500}
.jmk .fld:first-of-type{border-top:0}
.jmk .fld small{display:block;color:var(--sub);font-weight:500;font-size:11.5px;margin-top:2px}
.jmk .mini{display:inline-flex;gap:2px;padding:3px;border-radius:12px;background:#ece9f4}
.jmk .mini button{all:unset;cursor:pointer;border-radius:9px;padding:6px 11px;font-size:12.5px;font-weight:600;color:#4b4760}
.jmk .mini button.on{background:#fff;color:var(--ac);box-shadow:0 2px 8px -4px #2a2a6a66}
.jmk select,.jmk input[type=number]{font:inherit;font-size:13.5px;font-weight:600;color:var(--ink);padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:#fff;max-width:200px}
.jmk input[type=number]{width:74px;text-align:right;font-variant-numeric:tabular-nums}
.jmk .rng{display:inline-flex;align-items:center;gap:6px;color:var(--sub);font-weight:600}
.jmk .jobs{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px;margin-top:6px}
.jmk .jobs label{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 6px 6px 11px;border-radius:12px;background:#f6f4fb;font-size:12.5px;font-weight:600}
.jmk .jobs input{width:58px;padding:5px 7px}
.jmk .jobs-all{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.jmk .jobs-all button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;height:25px;font-size:12px;line-height:normal;font-weight:600;color:#5a4fb0;background:#efecff;border-radius:999px;padding:1px 11px 0 11px;font-variant-numeric:tabular-nums}
.jobs-all button:hover{background:#e2dcff;color:#3a2bb8}
.jmk .rate{font-size:12px;font-weight:600;color:var(--up);margin-left:8px}
.jmk .toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:var(--ac);color:#fff;font-size:13px;font-weight:600;padding:10px 16px;border-radius:999px;transition:.3s;z-index:80}
.jmk .toast.on{opacity:1;transform:translate(-50%,0)}
.jmk .toast{z-index:95}.jmk .toast.lk{pointer-events:auto;display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:4px 10px;width:max-content;max-width:calc(100vw - 32px);text-align:center;border-radius:18px}.jmk .toast:not(.on){pointer-events:none}
.jmk .toast button{all:unset;cursor:pointer;color:#cdb8ff;text-decoration:underline;text-underline-offset:3px;font-weight:700}
.jmk .seg .tcnt{display:inline-flex;align-items:center;justify-content:center;height:18px;box-sizing:border-box;line-height:1;min-width:18px;padding:.5px 6.5px 0 5.5px;transform:translateY(.25px);border-radius:999px;background:#efecff;color:#4b3bd6;font-size:11px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums}
.jmk .seg button.on .tcnt{background:#ffffff33;color:#fff}
.jmk img.ii{width:100%;height:100%;object-fit:contain;border-radius:inherit;display:block}
.jmk .foot{margin-top:16px;font-size:12px;color:var(--sub);line-height:1.6}
/* ❓ 사용법 둘러보기 (market-tour.js) */
.jmk .segw{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;margin:0 0 16px;min-width:0}.jmk .segw .seg{margin:0}
.jmk .tabq{all:unset;cursor:pointer;font-size:12px;font-weight:700;color:#5a4fb0;padding:5px 9px;border-radius:999px;white-space:nowrap;opacity:.8;transition:opacity .2s,background .2s}
.jmk .tabq:hover{opacity:1;background:#efecff}.jmk .tabq:focus-visible,.jmk .tourq:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.jmk .tourq{all:unset;box-sizing:border-box;position:fixed;right:20px;bottom:20px;z-index:60;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;cursor:pointer;font-size:19px;line-height:1;background:#ffffffb3;border:1px solid #fff;box-shadow:0 12px 30px -14px #2a2a6a99,inset 0 1px 0 #fff;-webkit-backdrop-filter:blur(12px) saturate(1.3);backdrop-filter:blur(12px) saturate(1.3);transition:transform .2s,box-shadow .2s}
.jmk .tourq:hover{transform:translateY(-2px);box-shadow:0 16px 34px -14px #4b3bd6aa,inset 0 1px 0 #fff}
@media(max-width:820px){.jmk .sets{grid-template-columns:minmax(0,1fr)}.jmk .stat{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.jmk{position:relative}.jmk .tourq{position:absolute;right:16px;top:74px;bottom:auto;width:36px;height:36px;font-size:16px}.jmk .top{padding-right:44px}.jmk .tabq{padding:2px 4px;font-size:11.5px}}
@media(max-width:560px){.jmk{padding-top:70px}.jmk .upd{margin-left:0}.jmk .soon{grid-template-columns:minmax(0,1fr);padding:24px 20px}.jmk .soon .big{font-size:38px}.jmk .seg button{padding:8px 12px;font-size:13px}}
@media(prefers-color-scheme:dark){
.jmk-host{background:radial-gradient(60% 50% at 0% 0%,#2a2347,transparent 70%),radial-gradient(50% 50% at 100% 10%,#3a2a24,transparent 70%),#15141b!important}
.jmk{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--ac:#cfc6ff;--card:#1f1d28e8}
.jmk .card,.jmk .seg{border-color:#2e2b3a}.jmk .seg{background:#1f1d2880}.jmk .seg button{color:#c9c5d8}.jmk .seg button.on{color:#16151a}
.jmk .soon p{color:#c9c5d8}.jmk .soon .st,.jmk .jobs-all button{background:#2e2950;color:#cfc6ff}
.jmk .fld{border-color:#2a2734}.jmk .mini{background:#2a2734}.jmk .mini button{color:#c9c5d8}.jmk .mini button.on{background:#3a3650;color:#fff}
.jmk select,.jmk input[type=number]{background:#15141b;color:var(--ink)}.jmk .jobs label{background:#262330}
.jmk .msg button,.jmk .btn{color:#16151a}.jmk .btn.ghost{background:#1f1d28;color:var(--ac)}.jmk .toast{color:#16151a}.jmk .toast button{color:#4b3bd6}
.jmk .seg .tcnt{background:#2e2950;color:#cfc6ff}.jmk .seg button.on .tcnt{background:#16151a33;color:#16151a}
.jmk .tabq{color:#cfc6ff}.jmk .tabq:hover{background:#2e2950}.jmk .tourq{background:#1f1d28b3;border-color:#3a3650;box-shadow:0 12px 30px -14px #000c}}
/* 글씨 가운데: 줄 높이 = 알약 높이. padding-top 은 배율 80·90·100·125% 에서 픽셀로 재어 고름 (기본 1.5px · 잰 결과 짝수 높이 작은 글씨는 0 이 맞음) */
.jmk .seg .tcnt.tcnt{line-height:18px;padding-top:1.5px;padding-bottom:0;transform:none}
.jmk .jobs-all.jobs-all button{line-height:25px;padding-top:1.5px;padding-bottom:0}
`;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let drawnTab = null;
  let st = null, meta = null, metaErr = null, metaAt = 0, loading = null, host = null, tab = 'craft';
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }
  try { tab = JSON.parse(localStorage.getItem('jamkeon.mkt.tab')) || 'craft'; } catch (e) {}
  if (!TABS.some(t => t.k === tab)) tab = 'craft';

  /* ---------- 데이터 ---------- */
  async function getJSON(path) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
    try {
      const r = await fetch(BASE + path, { cache: 'no-cache', signal: ac.signal });
      if (!r.ok) throw new Error(r.status === 401 ? '데이터 창고가 아직 잠겨 있어요' : `데이터 창고 응답 ${r.status}`);
      return await r.json();
    } catch (e) { throw e.name === 'AbortError' ? new Error('데이터 창고가 응답이 없어요') : e; }
    finally { clearTimeout(to); }
  }
  // meta.json: 갱신 시각 · 서버 목록 · 세율 · 직업 · 기본값 (10분 지나면 다시 받음)
  function loadMeta(force) {
    if (!force && meta && Date.now() - metaAt < 600e3) return Promise.resolve(meta);
    return loading || (loading = getJSON('meta.json').then(m => { meta = m; metaErr = null; metaAt = Date.now(); return m; })
      .catch(e => { metaErr = e; throw e; }).finally(() => { loading = null; }));
  }

  /* ---------- 내 설정 (이 브라우저에만) ---------- */
  function defaults(m) {
    const D = (m && m.defaults) || {}, C = D.craft || {}, G = D.gather || {}, CF = C.filters || {}, GF = G.filters || {}, XF = (D.exchange || {}).filters || {}, XCF = (D.exchangeCraft || {}).filters || {};
    const num0 = (v, d) => (v == null || !isFinite(+v) ? d : +v), SORT = { '순수익': 'net', '개당 순수익': 'net', '수익률': 'margin', '수익률(%)': 'margin', '하루 잠재 이익': 'daily' };
    return {
      server: 'dc', quality: QUAL.includes(D.quality) ? D.quality : 'NQ',
      taxCity: (m && m.defaultTaxCity) || 'min', staleHours: ((C.filters || {}).stale_hours) || 72,
      craft: { levelMin: C.levelMin || 1, levelMax: C.levelMax || 100, jobLevels: Object.assign({}, C.jobLevels || {}),
        minSales: num0(CF.min_sales, 3), minProfit: num0(CF.min_profit, 0), minMargin: num0(CF.min_margin_pct, 0), maxListings: num0(CF.max_listings, 100),
        maxDays: num0(CF.max_sell_days, 0), matRatio: num0(CF.material_ratio, 0), sort: SORT[C.sort] || 'net' },
      gather: { levelMin: G.levelMin || 1, levelMax: G.levelMax || 100, jobLevels: Object.assign({}, G.jobLevels || {}),
        minSales: num0(GF.min_sales, 3), minProfit: num0(GF.min_profit, 0), maxListings: num0(GF.max_listings, 100), maxDays: num0(GF.max_sell_days, 0), sort: 'net' },
      // 교환: 레벨 없음(만들기는 제작 레벨을 씀) · 기본 정렬 = 화폐 1개당
      exchange: { jobLevels: {}, minSales: num0(XF.min_sales, 3), minProfit: num0(XF.min_profit, 0), maxListings: num0(XF.max_listings, 100), maxDays: num0(XF.max_sell_days, 0), sort: 'perCur' },
      exchangeCraft: { jobLevels: {}, minSales: num0(XCF.min_sales, 3), minProfit: num0(XCF.min_profit, 0), maxListings: num0(XCF.max_listings, 100), maxDays: num0(XCF.max_sell_days, 0), sort: 'perCur' }
    };
  }
  function readSet() { try { return JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { return {}; } }
  function settings() {
    const d = defaults(meta), s = readSet();
    const page = k => Object.assign({}, d[k], s[k] || {}, { jobLevels: Object.assign({}, d[k].jobLevels, (s[k] || {}).jobLevels || {}) });
    const out = Object.assign({}, d, s, { craft: page('craft'), gather: page('gather'), exchange: page('exchange'), exchangeCraft: page('exchangeCraft') });
    if (meta && !(meta.servers || []).some(x => x.key === out.server)) out.server = 'dc';
    return out;
  }
  function saveSet(S, quiet) { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) {} if (!quiet) toast('저장했어요 · 이 브라우저에만'); dispatchEvent(new CustomEvent('jam:mkt-settings', { detail: S })); }
  function taxRate(S) {
    const R = (meta && meta.taxRates) || {}, dflt = meta ? meta.defaultTaxRate : 0.05;
    if (S.taxCity === 'min') { const v = Object.values(R); return v.length ? Math.min(...v) : dflt; }
    return R[S.taxCity] != null ? R[S.taxCity] : dflt;
  }
  let tt = 0;
  // link = { t: '트래킹에서 보기 →', go: 'track', data } 이면 누를 수 있는 글자도 같이 (조금 더 오래 떠 있음)
  function toast(t, link) {
    const el = host && host.querySelector('.toast'); if (!el) return;
    el.textContent = t; el.classList.toggle('lk', !!link);
    if (link) { const b = document.createElement('button'); b.type = 'button'; b.textContent = link.t; b.onclick = () => { el.classList.remove('on'); go(link.go, link.data); }; el.appendChild(b); }
    el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), link ? 3600 : 1600);
  }

  /* ---------- 📈 트래킹 · ⭐ 즐겨찾기 (이 브라우저에만) ----------
   * jamkeon.mkt.track = [{ id: 템 아이디, n: 이름, qty: 필요 수량, from: '⚒️ 크림 수프'(어디서 담았나), at }]  (배열 순서 = 담은 순 · ⬆ 맨 위로)
   * jamkeon.mkt.fav   = [{ rid: 레시피 아이디, item, n: 이름, times: 만들 횟수, at }]            ← 완성품(레시피)
   *                   + [{ id: 템 아이디, item, k: 'gather'|'exchange'|'item', n, at, …표시용 정보 }] ← 그냥 템 (7단계)
   *   fav.list / has / toggle / save 는 예전처럼 완성품(레시피)만 다룸 (⭐ 완성품 기준 · 장바구니 칩)
   *   fav.all / hasItem / toggleItem / saveAll 은 그냥 템까지 전부 (⭐ 즐겨찾기 탭)
   * 어느 탭에서든 API.track 으로 담고, 바뀌면 'jam:mkt-track' 이벤트 + 탭 이름 옆 개수 배지 */
  const TKEY = 'jamkeon.mkt.track', FKEY = 'jamkeon.mkt.fav';
  const isRcp = o => o && o.rid != null && isFinite(o.rid);
  const favToast = n => toast(`⭐ 즐겨찾기 · ${n || ''}`, tab === 'fav' ? null : { t: '즐겨찾기 보기 →', go: 'fav' });
  const rdList = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v.filter(o => o && isFinite(o.id != null ? o.id : o.rid)) : []; } catch (e) { return []; } };
  const wrList = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} badge(); dispatchEvent(new CustomEvent('jam:mkt-track')); };
  const track = {
    list: () => rdList(TKEY),
    has: id => rdList(TKEY).some(o => o.id === +id),
    save: l => wrList(TKEY, l),
    // 담기 (이미 있으면 그대로) · quiet 아니면 「담았어요 · 트래킹에서 보기 →」
    add(o, quiet) {
      const l = rdList(TKEY), id = +o.id; if (!id) return false;
      if (l.some(x => x.id === id)) { if (!quiet) toast('이미 트래킹 중이에요', tab === 'track' ? null : { t: '트래킹에서 보기 →', go: 'track', data: { sel: id } }); return false; }
      l.push({ id, n: o.n || '', qty: Math.max(1, Math.min(99999, Math.round(+o.qty || 1))), from: o.from || '', at: Date.now() });
      wrList(TKEY, l);
      if (!quiet) toast(`담았어요${o.n ? ' · ' + o.n : ''}`, tab === 'track' ? null : { t: '트래킹에서 보기 →', go: 'track', data: { sel: id } });
      return true;
    },
    remove(id) { wrList(TKEY, rdList(TKEY).filter(o => o.id !== +id)); },
    fav: {
      list: () => rdList(FKEY).filter(isRcp),
      has: rid => rdList(FKEY).some(o => isRcp(o) && o.rid === +rid),
      // 완성품만 고친 목록을 받아도 그냥 템은 그대로 남김
      save: l => wrList(FKEY, rdList(FKEY).filter(o => !isRcp(o)).concat((l || []).filter(isRcp))),
      toggle(o, quiet) {
        const l = rdList(FKEY), rid = +o.rid, i = l.findIndex(x => isRcp(x) && x.rid === rid);
        if (i >= 0) { l.splice(i, 1); wrList(FKEY, l); if (!quiet) toast('즐겨찾기에서 뺐어요'); return false; }
        l.push({ rid, item: +o.item || 0, n: o.n || '', times: 1, at: Date.now() }); wrList(FKEY, l);
        if (!quiet) favToast(o.n);
        return true;
      },
      all: () => rdList(FKEY),
      saveAll: l => wrList(FKEY, Array.isArray(l) ? l : []),
      // 그냥 템(채집물 · 교환템 · 시세 검색): 같은 템이 이미 있으면 (완성품으로 담긴 것 포함) 담긴 걸로 봄
      hasItem: id => rdList(FKEY).some(o => isRcp(o) ? o.item === +id : o.id === +id),
      toggleItem(o, quiet) {
        const l = rdList(FKEY), id = +o.id; if (!id) return false;
        const i = l.findIndex(x => !isRcp(x) && x.id === id);
        if (i >= 0) { const x = l.splice(i, 1)[0]; wrList(FKEY, l); if (!quiet) toast(`즐겨찾기에서 뺐어요 · ${x.n || ''}`); return false; }
        if (l.some(x => isRcp(x) && x.item === id)) { if (!quiet) toast('완성품으로 이미 즐겨찾기에 있어요', tab === 'fav' ? null : { t: '즐겨찾기 보기 →', go: 'fav' }); return true; }
        const e = { id, item: id, k: ['gather', 'exchange', 'item'].includes(o.k) ? o.k : 'item', n: o.n || '', at: Date.now() };
        ['job', 'lv', 'cur', 'den', 'ra', 'cost', 'mk'].forEach(k => { if (o[k] != null && o[k] !== '') e[k] = o[k]; });
        l.push(e); wrList(FKEY, l);
        if (!quiet) favToast(o.n);
        return true;
      }
    }
  };
  /* ---------- 🛒 장바구니 (이 브라우저에만) ----------
   * jamkeon.mkt.cart = [{ id: 순위표 줄 아이디(HQ면 +10000000), rid: 레시피 아이디, item, n: 이름, times: 만들 횟수, at }]
   * 바뀌면 'jam:mkt-cart' 이벤트 + 탭 이름 옆 개수 배지 (체크 · 고친 수량 · 저장 목록은 market-cart.js 가 따로 저장) */
  const CKEY = 'jamkeon.mkt.cart';
  const wrCart = v => { try { localStorage.setItem(CKEY, JSON.stringify(v)); } catch (e) {} badge(); dispatchEvent(new CustomEvent('jam:mkt-cart')); };
  const clampT = v => Math.max(1, Math.min(999, Math.round(+v) || 1));
  const cart = {
    list: () => rdList(CKEY),
    get: id => rdList(CKEY).find(o => o.id === +id) || null,
    has: id => rdList(CKEY).some(o => o.id === +id),
    save: l => wrCart(l),
    // 담기 · 이미 있으면 횟수만 바꿈 · quiet 아니면 「담았어요 · 장바구니 보기 →」
    set(o, times, quiet) {
      const l = rdList(CKEY), id = +o.id; if (!id) return false;
      const t = clampT(times), x = l.find(v => v.id === id);
      if (x) x.times = t; else l.push({ id, rid: +o.rid || id % 10000000, item: +o.item || 0, n: o.n || '', times: t, at: Date.now() });
      wrCart(l);
      if (!quiet) toast(x ? `${t}회로 고쳤어요${o.n ? ' · ' + o.n : ''}` : `담았어요${o.n ? ' · ' + o.n + ' ' + t + '회' : ''}`, tab === 'cart' ? null : { t: '장바구니 보기 →', go: 'cart' });
      return true;
    },
    remove(id, quiet) { const l = rdList(CKEY), x = l.find(v => v.id === +id); wrCart(l.filter(v => v.id !== +id)); if (!quiet && x) toast(`장바구니에서 뺐어요 · ${x.n || ''}`); }
  };
  // 탭 이름 옆 개수 배지만 고침 (화면 전체를 다시 그리지 않음)
  const tcnt = n => n ? `<b class="tcnt">${n}</b>` : '';
  const tabLabel = T => esc(T.t) + (T.k === 'track' ? tcnt(rdList(TKEY).length + rdList(FKEY).filter(isRcp).length) : T.k === 'cart' ? tcnt(rdList(CKEY).length) : T.k === 'fav' ? tcnt(rdList(FKEY).length) : '');
  function badge() {
    if (!host) return;
    ['track', 'cart', 'fav'].forEach(k => { const b = host.querySelector(`.seg [data-tab="${k}"]`); if (b) b.innerHTML = tabLabel(TABS.find(t => t.k === k)); });
    const ind = host.querySelector('.seg .ind'), on = host.querySelector('.seg .on');
    if (ind && on) { ind.style.transform = `translateX(${on.offsetLeft}px)`; ind.style.width = on.offsetWidth + 'px'; }
  }

  /* ---------- 화면 ---------- */
  const two = n => String(n).padStart(2, '0');
  function when(ts) { if (!ts) return '기록 없음'; const t = new Date(ts * 1000); return `${t.getMonth() + 1}/${t.getDate()} ${two(t.getHours())}:${two(t.getMinutes())}`; }
  function ago(ts) { if (!ts) return ''; const s = Math.max(0, Date.now() / 1000 - ts); return s < 3600 ? `${Math.max(1, Math.floor(s / 60))}분 전` : s < 86400 ? `${Math.floor(s / 3600)}시간 전` : `${Math.floor(s / 86400)}일 전`; }
  function updHtml() {
    if (metaErr) return `<div class="upd bad"><i></i>시세 못 받음</div>`;
    if (!meta) return `<div class="upd"><i></i>시세 받는 중…</div>`;
    const old = Date.now() / 1000 - (meta.updatedAt || 0) > 3 * 3600;
    return `<div class="upd${old ? ' old' : ''}" title="매시간 새 시세 · 마지막 ${esc(when(meta.updatedAt))} · 🔎 시세 검색에서 ⟳ 새로를 누르면 그 템만 바로 새 시세를 받아요"><i></i>${esc(ago(meta.updatedAt))} 시세 · 매시간 갱신</div>`;
  }
  function statHtml(S) {
    if (!meta) return '';
    const srv = (meta.servers || []).find(x => x.key === S.server) || { name: '통합' };
    return `<div class="stat">
      <div class="card"><div class="k">기준 서버</div><div class="v">${esc(srv.name)}<small>${esc(meta.dc || '')}</small></div></div>
      <div class="card"><div class="k">판매 품질</div><div class="v">${esc(S.quality)}</div></div>
      <div class="card"><div class="k">판매세</div><div class="v">${Math.round(taxRate(S) * 100)}<small>%</small></div></div>
      <div class="card"><div class="k">시세 기간</div><div class="v">${meta.hours % 24 === 0 ? meta.hours / 24 + '<small>일</small>' : meta.hours + '<small>시간</small>'}</div></div></div>`;
  }
  function soonHtml(T) {
    return `<div class="card soon"><div class="big">${T.t.split(' ')[0]}</div><div><h2>${esc(T.t.slice(T.t.indexOf(' ') + 1))}</h2><p>${esc(T.d)}</p><span class="st">${T.step}단계에서 열려요 · 지금은 ⚙️ 내 설정만 먼저</span></div></div>`;
  }
  const mini = (path, opts, val) => `<span class="mini" data-mini="${path}">${opts.map(([v, t]) => `<button type="button" data-v="${esc(v)}" class="${String(v) === String(val) ? 'on' : ''}">${esc(t)}</button>`).join('')}</span>`;
  const num = (path, v, lo, hi) => `<input type="number" data-num="${path}" min="${lo}" max="${hi}" value="${esc(v)}" aria-label="${esc(path)}">`;
  function setHtml(S) {
    if (!meta) return '';
    const cities = ['min'].concat(Object.keys(meta.taxCities || {}));
    const R = meta.taxRates || {};
    const jobs = (k, list) => `<div class="jobs">${(list || []).map(j => `<label>${esc(j)}${num(k + '.jobLevels.' + j, S[k].jobLevels[j] != null ? S[k].jobLevels[j] : 100, 1, 100)}</label>`).join('')}</div>
      <div class="jobs-all">${[40, 50, 60, 70, 80, 90, 100].map(lv => `<button type="button" data-all="${k}" data-lv="${lv}">전부 ${lv}</button>`).join('')}</div>`;
    return `<div class="sets">
      <section class="card"><h3>💱 판매 기준</h3><p class="hint">순위 · 남는 돈 계산에 쓰는 기본값이에요. 로그인 없이 이 브라우저에만 저장돼요 (다른 기기엔 따로).</p>
        <div class="fld"><span>기준 서버<small>통합 = 데이터센터 전체에서 제일 좋은 값</small></span><select data-sel="server">${(meta.servers || []).map(x => `<option value="${esc(x.key)}"${x.key === S.server ? ' selected' : ''}>${esc(x.name)}${x.home ? ' (기본)' : ''}</option>`).join('')}</select></div>
        <div class="fld"><span>판매 품질<small>HQ = HQ로 만들 수 있는 템만 · 통합 = NQ·HQ 한 순위</small></span>${mini('quality', QUAL.map(q => [q, q]), S.quality)}</div>
        <div class="fld"><span>판매 도시<small>도시마다 판매세가 달라요</small></span><span><select data-sel="taxCity">${cities.map(c => `<option value="${esc(c)}"${c === S.taxCity ? ' selected' : ''}>${c === 'min' ? '세금 제일 싼 곳' : esc(meta.taxCities[c])}${c !== 'min' && R[c] != null ? ` · ${Math.round(R[c] * 100)}%` : ''}</option>`).join('')}</select><span class="rate">${Math.round(taxRate(S) * 100)}%</span></span></div>
        <div class="fld"><span>오래된 시세 표시<small>이 시간보다 오래된 시세엔 ⚠ 표시</small></span><span class="rng">${num('staleHours', S.staleHours, 1, 720)}시간</span></div>
      </section>
      <section class="card"><h3>⚒️ 제작 직업 레벨</h3><p class="hint">이 레벨보다 높은 레시피는 순위에서 빼요.</p>
        <div class="fld"><span>레시피 레벨</span><span class="rng">${num('craft.levelMin', S.craft.levelMin, 1, 100)} ~ ${num('craft.levelMax', S.craft.levelMax, 1, 100)}</span></div>
        ${jobs('craft', meta.jobs)}
      </section>
      <section class="card"><h3>⛏️ 채집 직업 레벨</h3><p class="hint">채집 순위에서 내가 못 캐는 건 빼요.</p>
        <div class="fld"><span>채집 레벨</span><span class="rng">${num('gather.levelMin', S.gather.levelMin, 1, 100)} ~ ${num('gather.levelMax', S.gather.levelMax, 1, 100)}</span></div>
        ${jobs('gather', meta.gatherJobs)}
      </section>
      <section class="card"><h3>🧹 되돌리기</h3><p class="hint">설정을 처음 값으로 돌려요. 장바구니 · 트래킹 · 즐겨찾기는 그대로 남아요.</p>
        <button type="button" class="btn ghost" data-reset="1">기본값으로 되돌리기</button>
        <div class="foot">원본 계산: 에오르제아에서 장사꾼으로 살아남기</div>
      </section></div>`;
  }
  function render() {
    if (!host) return;
    if (window.JamAuth && window.JamAuth.active) tab = window.JamAuth.fixTab('market', tab); // 계정 모드: 숨긴 탭이면 볼 수 있는 탭으로
    const S = settings(), T = TABS.find(t => t.k === tab) || TABS[0];
    let body;
    if (metaErr) body = `<div class="card msg">장터 데이터를 못 불러왔어요.<br><small>${esc(metaErr.message)}</small><br><button type="button" data-retry="1">다시 시도</button></div>`;
    else if (!meta) body = `<div class="card msg">시세 받는 중…</div>`;
    else if (MODS[T.k]) body = `<div class="mk-mod" data-mod="${T.k}"></div>`;
    else body = statHtml(S) + (T.k === 'set' ? setHtml(S) : soonHtml(T));
    const prevOn = host.querySelector('.seg .on'), from = prevOn ? [prevOn.offsetLeft, prevOn.offsetWidth] : null, swapped = drawnTab !== tab; drawnTab = tab;
    host.innerHTML = `<div class="jmk"><div class="top"><div><h1>장터</h1><p class="lead">한국 서버 거래소 시세로 뭘 만들어 팔면 남는지 알려 줘요. 시세는 매시간 새로 받아요.</p></div>${updHtml()}</div>
      <div class="segw"><nav class="seg ind-on" aria-label="장터 메뉴"><i class="ind" aria-hidden="true"></i>${TABS.filter(tabVis).map(t => `<button type="button" data-tab="${t.k}" class="${t.k === tab ? 'on' : ''}"${t.k === tab ? ' aria-current="page"' : ''}>${tabLabel(t)}</button>`).join('')}</nav></div>
      <div class="jmk-body${swapped && from ? ' mk-in' : ''}">${body}</div><p class="jmk-cr">FINAL FANTASY XIV 의 아이템 이름 · 아이콘 등 게임 이미지와 데이터의 저작권은 SQUARE ENIX 에 있어요. © SQUARE ENIX CO., LTD. All Rights Reserved.</p><div class="toast" role="status" aria-live="polite"></div><button type="button" class="tourq" data-tour="welcome" title="튜토리얼" data-jsm aria-label="튜토리얼 · 장터 사용법 둘러보기">❓</button></div>`;
    // 탭 밑 동그란 표시가 이전 탭 자리에서 새 탭으로 미끄러짐
    const ind = host.querySelector('.seg .ind'), nb = host.querySelector('.seg .on');
    if (ind && nb) { const to = [nb.offsetLeft, nb.offsetWidth], put = a => { ind.style.transform = `translateX(${a[0]}px)`; ind.style.width = a[1] + 'px'; };
      if (from && swapped && !RM) { ind.style.transition = 'none'; put(from); void ind.offsetWidth; ind.style.transition = ''; requestAnimationFrame(() => put(to)); } else put(to); }
    const seg = host.querySelector('.seg'), on = host.querySelector('.seg .on'); if (seg && on) seg.scrollLeft = Math.max(0, on.offsetLeft - 40);
    const mod = host.querySelector('.mk-mod');
    if (mod) loadMod(mod.dataset.mod).then(M => { if (mod.isConnected) M.mount(mod, API); }, e => { mod.innerHTML = `<div class="card msg">화면 코드를 못 받았어요.<br><small>${esc(e.message)}</small><br><button type="button" data-retry="1">다시 시도</button></div>`; });
  }
  // 탭 화면 코드는 처음 열 때만 받음 (market-craft.js …)
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const MODS = { price: ['market-price.js', 'JamMarketPrice'], craft: ['market-craft.js', 'JamMarketCraft'], gather: ['market-craft.js', 'JamMarketGather'], exchange: ['market-craft.js', 'JamMarketExchange'], track: ['market-track.js', 'JamMarketTrack'], cart: ['market-cart.js', 'JamMarketCart'], fav: ['market-fav.js', 'JamMarketFav'], fc: ['market-fc.js', 'JamMarketFC'], tour: ['market-tour.js', 'JamMarketTour'] }, modP = {};

  /* ---------- 🖼 실물 템 아이콘 (XIVAPI) ----------
   * market-icons.json = [아이디 차이값[], 아이콘 번호[]] (거래 가능한 템 전부, 압축 약 28KB, 장터 처음 열 때 한 번)
   * 그림은 화면에 보이는 것만 XIVAPI 에서 받음 (40px 약 3KB, 브라우저가 7일 보관). 못 받으면 원래 이모지. */
  const ICO_BASE = 'https://v2.xivapi.com/api/asset?format=png&path=';
  let icoMap = null, icoP = null;
  function loadIcons() {
    return icoP || (icoP = fetch('./market-icons.json?v=' + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(([d, ic]) => {
      const m = new Map(); let id = 0; d.forEach((x, i) => { id += x; m.set(id, ic[i]); }); return (icoMap = m);
    }).catch(() => (icoMap = new Map())));
  }
  function iconUrl(itemId, big) {
    const n = icoMap && icoMap.get(+itemId); if (!n) return null;
    const s = String(n).padStart(6, '0'); return `${ICO_BASE}ui/icon/${s.slice(0, 3)}000/${s}${big ? '_hr1' : ''}.tex`;
  }
  // <img> 한 장 · 실패하면 fb(이모지)로 바뀜
  function icon(itemId, fb, big) {
    const u = iconUrl(itemId, big); if (!u) return fb == null ? '' : esc(fb);
    return `<img class="ii" src="${u}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-f="${esc(fb || '')}" onerror="this.replaceWith(this.dataset.f)">`;
  }
  let pend = {};
  function go(k, data) { if (!TABS.some(t => t.k === k)) return; pend[k] = data || null; tab = k; try { localStorage.setItem('jamkeon.mkt.tab', JSON.stringify(tab)); } catch (x) {} render(); }
  function pending(k) { const v = pend[k]; delete pend[k]; return v; }
  function loadMod(k) {
    const [file, g] = MODS[k]; if (window[g]) return Promise.resolve(window[g]);
    return modP[k] || (modP[k] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = './' + file + '?v=' + VER; s.onload = () => window[g] ? ok(window[g]) : no(new Error(file)); s.onerror = () => { delete modP[k]; no(new Error(file + ' 못 받음')); }; document.head.appendChild(s); }));
  }
  function setBody() { const b = host && host.querySelector('.jmk-body'); if (!b || tab !== 'set' || !meta) { render(); return; } b.classList.remove('mk-in'); b.innerHTML = statHtml(settings()) + setHtml(settings()); }
  function setPath(S, path, v) { const ks = path.split('.'); let o = S; ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); o[ks[ks.length - 1]] = v; }
  let numT = 0;
  // 직업 레벨을 바꾸면 위 「레시피 · 채집 레벨」 최대값도 가장 높은 직업 레벨로 맞춤
  function fitMax(S, k) { const P = S[k]; if (!P || !P.jobLevels) return; const js = (k === 'craft' ? meta.jobs : meta.gatherJobs) || Object.keys(P.jobLevels); const top = Math.max(1, ...js.map(j => P.jobLevels[j] != null ? +P.jobLevels[j] : 100)); P.levelMax = top; if (P.levelMin > top) P.levelMin = top; }
  function syncRange(S, k) { const a = host.querySelector(`[data-num="${k}.levelMin"]`), z = host.querySelector(`[data-num="${k}.levelMax"]`); if (a) a.value = S[k].levelMin; if (z) z.value = S[k].levelMax; }
  function bind() {
    host.addEventListener('click', e => {
      const tq = e.target.closest('[data-tour]'); if (tq) { tour(tq.dataset.tour); return; }
      const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; try { localStorage.setItem('jamkeon.mkt.tab', JSON.stringify(tab)); } catch (x) {} render(); return; }
      if (e.target.closest('[data-retry]')) { metaErr = null; render(); loadMeta(true).then(render, render); return; }
      const m = e.target.closest('[data-mini] [data-v]'); if (m) { const S = settings(); setPath(S, m.closest('[data-mini]').dataset.mini, m.dataset.v); saveSet(S); setBody(); return; }
      const a = e.target.closest('[data-all]'); if (a) { const S = settings(), k = a.dataset.all, lv = +a.dataset.lv; Object.keys(S[k].jobLevels).forEach(j => { S[k].jobLevels[j] = lv; }); ((k === 'craft' ? meta.jobs : meta.gatherJobs) || []).forEach(j => { S[k].jobLevels[j] = lv; }); fitMax(S, k); saveSet(S); host.querySelectorAll(`[data-num^="${k}.jobLevels."]`).forEach(i => { i.value = lv; }); syncRange(S, k); return; }
      if (e.target.closest('[data-reset]')) { try { localStorage.removeItem(SKEY); } catch (x) {} toast('기본값으로 되돌렸어요'); render(); }
    });
    host.addEventListener('change', e => {
      const sel = e.target.closest('[data-sel]'); if (sel) { const S = settings(); S[sel.dataset.sel] = sel.value; saveSet(S); setBody(); return; }
      const n = e.target.closest('[data-num]'); if (n) {
        const lo = +n.min, hi = +n.max, v = Math.round(+n.value);
        if (!isFinite(v)) { n.value = n.defaultValue; return; }
        const S = settings(), p = n.dataset.num; setPath(S, p, Math.max(lo, Math.min(hi, v)));
        const pg = p.split('.')[0]; if (/\.jobLevels\./.test(p)) fitMax(S, pg);
        if (S[pg] && S[pg].levelMin > S[pg].levelMax) { if (/levelMin$/.test(p)) S[pg].levelMax = S[pg].levelMin; else S[pg].levelMin = S[pg].levelMax; }
        saveSet(S, true); // 칸 값만 바로 고치고 화면 전체는 다시 그리지 않음 (탭 줄 흔들림 · 포커스 끊김 방지)
        n.value = Math.max(lo, Math.min(hi, v)); if (S[pg] && S[pg].levelMin != null) { const a = host.querySelector(`[data-num="${pg}.levelMin"]`), z = host.querySelector(`[data-num="${pg}.levelMax"]`); if (a && a !== n) a.value = S[pg].levelMin; if (z && z !== n) z.value = S[pg].levelMax; }
        clearTimeout(numT); numT = setTimeout(() => toast('저장했어요 · 이 브라우저에만'), 500);
      }
    });
  }
  function mount(el) {
    addCss();
    if (host !== el) { host = el; bind(); }
    render();
    loadMeta().then(render, render);
    loadIcons();
    autoTour();
    fcInit();
  }
  // 부대 확인되면 탭 버튼만 끼워 넣음 (화면 전체를 다시 그리지 않음 · 검색 중 입력 안 날아가게)
  addEventListener('jam:auth', () => { if (host && host.isConnected) fcInit(); }); // 로그인 정보가 늦게 오면 다시 확인
  function fcInit() {
    if (!(window.JamAuth && window.JamAuth.active && window.JamAuth.ready)) return;
    loadMod('fc').then(M => M.init(API).then(() => {
      const v = M.on(); if (v === fcOn) return; fcOn = v;
      const seg = host && host.querySelector('.seg'), set = seg && seg.querySelector('[data-tab="set"]');
      if (!seg || (v && seg.querySelector('[data-tab="fc"]'))) return;
      if (v && set) { set.insertAdjacentHTML('beforebegin', `<button type="button" data-tab="fc">${tabLabel(TABS.find(t => t.k === 'fc'))}</button>`); if (window.JamAuth.apply) window.JamAuth.apply(); }
      else if (!v && tab !== 'fc') { const b = seg.querySelector('[data-tab="fc"]'); if (b) b.remove(); }
    })).catch(() => {});
  }
  /* ---------- ❓ 사용법 둘러보기 (market-tour.js · 누를 때 · 이 브라우저에서 처음 한 번) ---------- */
  const TOURKEY = 'jamkeon.mkt.tourSeen';
  let tourTried = false;
  function tour(mode) { loadMod('tour').then(M => { if (host && !host.hidden && host.isConnected) M.open(API, mode); }, e => toast('둘러보기를 못 받았어요 · ' + e.message)); }
  function autoTour() {
    if (tourTried) return; tourTried = true; // 저장이 막힌 브라우저에서도 한 번 연 동안엔 한 번만
    let seen = true;
    try { seen = !!localStorage.getItem(TOURKEY); if (!seen) localStorage.setItem(TOURKEY, String(Date.now())); } catch (e) { seen = true; }
    if (seen) return;
    setTimeout(() => { if (host && !host.hidden && host.isConnected && !(window.JamMarketTour && window.JamMarketTour.isOpen())) tour('welcome'); }, 700);
  }
  const API = { settings, saveSet, defaults: () => defaults(meta), meta: () => meta, getJSON, taxRate: S => taxRate(S || settings()), toast, BASE,
    icons: loadIcons, icon, iconUrl, iconsReady: () => !!icoMap, go, pending, mod: loadMod, track, cart, tab: () => tab, host: () => host };
  window.JamMarket = Object.assign({ mount, loadMeta }, API);
})();
