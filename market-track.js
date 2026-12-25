/* market-track.js — 💰 장터 「📈 재료 트래킹」 (5단계)
 *
 * market.js 가 트래킹 탭을 처음 열 때 받음. 화면 틀(.mkc 카드 · 목록 · 상세 · 폰 아래 시트)은 market-craft.js 것을 같이 씀.
 *   📦 개별 품목: 아무 템이나 담아 두고 🟢 살 때 · 🟡 보통 · 🔴 기다려, 보통 가격대, 🛒 구매 계획(싼 매물부터), 서버별 매물, 어디에 쓰이나
 *   ⭐ 완성품 기준: 즐겨찾은 완성품마다 1차 · 2차 재료를 모아서 재료마다 신호 + 다 사면 얼마
 * 판단 계산은 원본(don_duruwa web/main.js analyzeTrack · withLive · refreshTrackLive)과 같은 식.
 * 데이터: data/track/t{0..63}.json (재료별 서버 매물 10개 + 날마다 [판매 중앙값, 팔린 수, 건수] + 그날 최저 매물)
 *         data/track/items.json (매시간 기록하는 재료 이름) + data/track/more.json (기록 없는 템 → 볼 때 바로 받음)
 *         data/jtree.json (레시피 → 재료 트리) · 제작 시세표(market-craft.js 가 받아 둔 것)
 * 담은 목록은 market.js API.track (localStorage jamkeon.mkt.track · jamkeon.mkt.fav).
 * 판매자 · 구매자 이름은 받아도 화면에 안 씀 (가격 · 수량 · HQ 만 남김).
 */
(function () {
  'use strict';
  const UNI = 'https://universalis.app/api/v2', SHARDS = 64, HQ_OFF = 10000000, UKEY = 'jamkeon.mkt.trackUi', CHART_DAYS = 14;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gil = v => v == null || !isFinite(v) ? '-' : Math.round(v).toLocaleString('ko-KR');
  const sgn = v => v == null || !isFinite(v) ? '-' : (v > 0 ? '+' : v < 0 ? '−' : '') + gil(Math.abs(v));
  const man = v => v == null ? '-' : v >= 1e8 ? (v / 1e8).toFixed(v >= 1e9 ? 0 : 1) + '<small>억 길</small>' : v >= 1e4 ? (v / 1e4).toFixed(v >= 1e6 ? 0 : 1) + '<small>만 길</small>' : gil(v) + '<small>길</small>';
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const choKey = k => { let o = ''; for (const ch of k) { const c = ch.charCodeAt(0); o += c >= 0xac00 && c <= 0xd7a3 ? CHO[((c - 0xac00) / 588) | 0] : ch; } return o; };
  const JJ = { 'ㄳ': 'ㄱㅅ', 'ㄵ': 'ㄴㅈ', 'ㄶ': 'ㄴㅎ', 'ㄺ': 'ㄹㄱ', 'ㄻ': 'ㄹㅁ', 'ㄼ': 'ㄹㅂ', 'ㄽ': 'ㄹㅅ', 'ㄾ': 'ㄹㅌ', 'ㄿ': 'ㄹㅍ', 'ㅀ': 'ㄹㅎ', 'ㅄ': 'ㅂㅅ' };
  const skey = s => String(s).toLowerCase().replace(/\s/g, '').replace(/[ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ]/g, c => JJ[c]);
  const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const quantile = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };
  const ago = t => { if (!t) return ''; const s = Math.max(0, Date.now() / 1000 - t); return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
  const two = n => String(n).padStart(2, '0');
  const hhmm = ms => { const t = new Date(ms); return `${two(t.getHours())}:${two(t.getMinutes())}`; };
  const md = s => String(s || '').replace('-', '/');
  const SIG = { buy: ['🟢', '지금 살 때'], ok: ['🟡', '보통'], wait: ['🔴', '기다려'], none: ['⚪', '판단 보류'] };
  const FILTERS = [['all', '✦ 전체'], ['buy', '🟢 살 때'], ['ok', '🟡 보통'], ['wait', '🔴 기다려'], ['none', '⚪ 보류']];
  const SORTS = [['buy', '🟢 살 때부터'], ['added', '➕ 담은 순'], ['cost', '💸 비용 큰 순']];
  // 비어 있을 때 추천 칩: 최근(레벨 90↑) 레시피에 제일 많이 들어가는 재료
  const REC = [[44001, '흑철 주괴'], [44012, '흑성옥'], [46246, '보라번개 에테르 모래'], [44033, '선더야드 비단'], [44000, '티타늄금 덩어리'], [44058, '은빛이리 가죽']];

  const css = `
.mkt .vw{position:relative;display:inline-flex;align-items:center;gap:3px;padding:4px;border-radius:999px;background:#ffffffb0;border:1px solid #fff;margin:0 0 12px;max-width:100%;box-shadow:0 10px 30px -24px #2a2a6a}
.mkt .vw .vi{position:absolute;left:0;top:4px;bottom:4px;width:0;border-radius:999px;background:var(--ac);box-shadow:0 8px 18px -10px var(--ac);transition:transform .32s cubic-bezier(.3,.9,.3,1),width .32s cubic-bezier(.3,.9,.3,1);pointer-events:none}
.vw button{all:unset;position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;line-height:1.2;cursor:pointer;padding:8.75px 16px 7.25px;border-radius:999px;font-size:13.5px;font-weight:700;color:#5d5870;white-space:nowrap;transition:background .2s,color .2s}
.mkt .vw button:focus-visible{outline:2px solid #4b3bd6;outline-offset:1px}
.mkt .vw button.on{color:#fff}.mkt .vw b{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:1px 5px 0;box-sizing:border-box;border-radius:999px;background:#0000000f;font-size:11px;font-weight:800;line-height:normal;font-variant-numeric:tabular-nums}.vw button.on b{background:#ffffff2e}
.mkt .sg{display:inline-flex;align-items:center;gap:5px;font-style:normal;font-size:12px;font-weight:800;border-radius:999px;padding:4px 10px;white-space:nowrap}
.mkt .sg.buy{background:#dff6e8;color:#147a43}.mkt .sg.ok{background:#fff3cf;color:#8a6200}.mkt .sg.wait{background:#ffe3e6;color:#b4233c}.mkt .sg.none{background:#eeedf3;color:#6f6c78}
.mkt .rhead.tr,.mkt .row.tr{grid-template-columns:34px 44px minmax(0,1fr) 112px 118px 112px}
.mkt .row.tr .sgw{justify-self:end}
.mkt .vs{display:block;font-size:11.5px;font-weight:700;margin-top:2px;white-space:nowrap}.mkt .vs.dn{color:#147a43}.mkt .vs.up{color:#b4233c}
.mkt .need{font-size:11.5px;color:var(--sub);font-weight:600;line-height:1.5}
.mkt .c-need b{display:block;color:var(--ink);font-size:13px;font-variant-numeric:tabular-nums}
.mkt .tools .t-live{flex:1 1 220px;min-width:0}
.mkt .tools .acw{flex:1 1 100%;min-width:0}.mkt .tools .acw:empty{display:none}
.mkt .ac{border-radius:16px;background:#fff;border:1px solid var(--line);box-shadow:0 18px 40px -24px #2a2a6a88;overflow:hidden;animation:mktIn .16s ease-out both}
.mkt .acr{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 12px;border-bottom:1px solid var(--line);font-size:13.5px;cursor:pointer}
.mkt .acr:last-of-type{border-bottom:0}.mkt .acr.hi,.mkt .acr:hover{background:#f4f1ff}
.mkt .acr .ic{width:34px;height:34px;border-radius:10px;font-size:16px}.mkt .acr b{display:block;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkt .acr small{display:block;font-size:11.5px;color:var(--sub);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mkt .acr mark{background:#ffe9b8;border-radius:4px;padding:0 1px;color:inherit}
.mkt .em{all:unset;box-sizing:border-box;font-size:11.5px;font-weight:800;color:#5b34b0;background:#efe6ff;border-radius:999px;padding:4px 10px;white-space:nowrap}
.mkt button.em{cursor:pointer}.mkt button.em:hover{background:#e4d8ff}.mkt .em.in{color:#147a43;background:#dff6e8}.mkt .em.fv{color:#8a6200;background:#fff3cf}
.mkt .ac .hint{padding:8px 12px;font-size:12px;color:var(--sub);font-weight:500}
.mkt .peek{margin:0 0 12px;border:2px dashed #c9bcff;border-radius:22px;padding:16px 18px;background:#fbfaffee;animation:mktIn .22s ease-out both}
.mkt .peek .top2{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.mkt .peek h3{margin:0;font-size:18px;letter-spacing:-.02em;min-width:0;display:flex;align-items:center;gap:10px}
.mkt .peek h3 .ic{width:38px;height:38px;border-radius:11px;font-size:18px}
.mkt .tag2{font-size:11.5px;font-weight:800;color:#5b34b0;background:#efe6ff;border-radius:999px;padding:0 9px;height:22px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;line-height:normal;white-space:nowrap}
.mkt .peek .pg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:8px 18px;align-items:start;margin-top:10px}
.mkt .peek .pg>*{min-width:0}
.mkt .row3{display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap;font-size:13.5px;font-weight:700}
.mkt .row3 input,.mkt .rowedit input,.mkt .pq input{font:inherit;font-weight:700;width:84px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums}
.mkt .btnp{all:unset;cursor:pointer;background:linear-gradient(135deg,#2b2350,#4b3bd6);color:#fff;font-weight:800;font-size:13.5px;padding:9px 16px;border-radius:12px;white-space:nowrap}
.mkt .btnp:focus-visible{outline:2px solid #4b3bd6;outline-offset:2px}
.mkt .rowedit{display:flex;gap:8px;align-items:center;margin:12px 0 0;font-size:13px;color:var(--sub);font-weight:700;flex-wrap:wrap}
.mkt .rowedit .sp{flex:1}.mkt .btn2.sm{padding:7px 12px;font-size:12.5px}
.mkt .sigbox{display:flex;gap:12px;align-items:flex-start;margin:12px 0 0;padding:14px 16px;border-radius:18px;background:#ecf9f1}
.mkt .sigbox.ok{background:#fff8e3}.mkt .sigbox.wait{background:#fff0f2}.mkt .sigbox.none{background:var(--soft)}
.mkt .sigbox .e{font-size:26px;line-height:1}.mkt .sigbox b{display:block;font-size:17px;color:#147a43;letter-spacing:-.02em}
.mkt .sigbox.ok b{color:#8a6200}.mkt .sigbox.wait b{color:#b4233c}.mkt .sigbox.none b{color:var(--sub)}
.mkt .sigbox p{margin:3px 0 0;font-size:13px;line-height:1.55;color:#3b3650}
.mkt .tr2{display:inline-block;margin-top:6px;font-size:12px;font-weight:800;border-radius:999px;padding:2.25px 9px 1.75px;background:#fff}.mkt .tr2.up{color:#b4233c}.mkt .tr2.dn{color:#147a43}
.mkt .tch{position:relative}.mkt .tools input::-webkit-search-cancel-button{-webkit-appearance:none;display:none}.mkt .facts b{white-space:normal;line-height:1.25}.mkt .vs{color:var(--sub)}
.mkt .legend2{display:flex;gap:6px 12px;flex-wrap:wrap;font-size:11.5px;color:var(--sub);font-weight:600;margin-top:6px}.mkt .legend2 i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px}
.mkt .plan{display:grid;gap:6px}
.mkt .plan .sum{display:flex;align-items:baseline;gap:8px;padding:12px 14px;border-radius:14px;background:var(--soft);flex-wrap:wrap}.mkt .plan .sum b{font-size:24px;font-weight:900;letter-spacing:-.03em;font-variant-numeric:tabular-nums}.mkt .plan .sum small{font-size:12.5px;color:var(--sub);font-weight:600}
.mkt .plan ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}.mkt .plan li{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:7px 11px;border-radius:10px;background:#fff;border:1px solid var(--line);font-variant-numeric:tabular-nums}.mkt .plan li span{color:var(--sub);font-weight:600;text-align:right}
.mkt .tsrv{display:grid;gap:2px}
.mkt .tsrv>div{display:grid;grid-template-columns:minmax(0,1fr) 96px 52px 88px;gap:4px 8px;align-items:center;padding:8px 8px;border-radius:12px;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums}
.mkt .tsrv>div.h{font-size:11.5px;color:var(--sub);padding:0 8px 2px}.mkt .tsrv>div.top{background:#f0faf4}
.mkt .tsrv b{text-align:right;white-space:nowrap}.mkt .tsrv b small{font-size:11px;color:var(--sub);font-weight:600;margin-left:2px}.mkt .tsrv .hm{font-size:10.5px;color:var(--sub);margin-left:4px;font-weight:600}
.mkt .lots{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px}.mkt .lots i{font-style:normal;font-size:11.5px;font-weight:700;padding:2px 7px;border-radius:7px;background:var(--soft);font-variant-numeric:tabular-nums}
.mkt .lots i.bait{text-decoration:line-through;color:#b4233c;background:#ffe9ec}.mkt .lots i.hq{background:#fff1c2;color:#7a5700}
.mkt .uses{display:flex;flex-wrap:wrap;gap:6px}
.mkt .uc{all:unset;box-sizing:border-box;cursor:pointer;font-size:12px;font-weight:700;padding:5px 10px;border-radius:999px;background:#fff;border:1px solid var(--line);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mkt .uc:hover{border-color:#b9adff}.mkt .uc.mine{background:#efe6ff;border-color:#d9c9ff;color:#5b34b0}.mkt .uc small{color:var(--sub);font-weight:600;margin-left:4px}
.mkt .uh{font-size:12px;font-weight:700;color:var(--sub);margin:8px 0 6px}
.mkt .shops{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,480px),1fr));gap:14px;align-items:start}
.mkt .prod{padding:16px 18px;min-width:0}
.mkt .prod h3{display:flex;align-items:center;gap:10px;margin:0 0 4px;font-size:17px;letter-spacing:-.02em;min-width:0}
.mkt .prod h3 .ic{width:36px;height:36px;border-radius:10px;font-size:18px}.mkt .prod h3 .pn{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mkt .prod .x2{all:unset;cursor:pointer;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line);font-size:13px;color:var(--sub);flex:none}
.mkt .prod .meta{margin:0 0 10px;font-size:12.5px;color:var(--sub);font-weight:600;line-height:1.5}.mkt .prod .meta b.p{color:#147a43}.mkt .prod .meta b.m{color:#b4233c}
.mkt .pq{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;margin:0 0 10px;padding:8px 10px;border-radius:14px;background:var(--soft);font-size:13px;font-weight:700}.mkt .pq .cnts{margin-left:auto}
.mkt .ml{display:grid;gap:4px}
.mkt .mr{display:grid;grid-template-columns:minmax(0,1fr) 64px 92px 104px;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:#fff;border:1px solid var(--line);font-size:13px;cursor:pointer;transition:border-color .15s}
.mkt .mr:hover{border-color:#b9adff}.mkt .mr.d1{margin-left:22px;background:#fbfaff}
.mkt .mr .mn{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:flex;align-items:center;gap:6px}
.mkt .mr.d1 .mn::before{content:'└';color:#b3aec4;font-weight:500}
.mkt .mr .mi{width:22px;height:22px;border-radius:6px;flex:none;overflow:hidden;display:inline-block}
.mkt .mr .n{text-align:right;font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}.mkt .mr small{color:var(--sub);font-weight:600}.mkt .mr .c4{justify-self:end}
.mkt .foot2{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;font-size:13px;font-weight:700}.mkt .foot2 b{font-size:19px;font-variant-numeric:tabular-nums;white-space:nowrap}.mkt .foot2 small{display:block;font-size:11.5px;color:var(--sub);font-weight:600}
.mkt .pbtns{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.mkt .emp{text-align:center;padding:30px 18px}.mkt .emp .e{font-size:38px}.mkt .emp h3{margin:6px 0 6px;font-size:19px;letter-spacing:-.02em}.mkt .emp p{margin:0 0 14px;color:var(--sub);font-size:13.5px;line-height:1.65}
.mkt .emp .sg2{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.mkt .emp .sg2 button{all:unset;cursor:pointer;font-size:12.5px;font-weight:700;padding:6px 11px 6px 6px;border-radius:999px;background:#fff;border:1px solid var(--line);display:inline-flex;align-items:center;gap:6px}
.mkt .emp .sg2 button:hover{border-color:#b9adff}.mkt .emp .sg2 .ic{width:22px;height:22px;border-radius:999px;font-size:12px}
.mkt .best .v.dn{color:#8ff0b5}.mkt .hero .v.up{color:var(--bad)}
@keyframes mktIn{from{opacity:0;transform:translateY(-4px)}}
@media(prefers-reduced-motion:reduce){.mkt *{animation:none!important;transition:none!important}}
@media(max-width:1100px){.mkt .rhead.tr,.mkt .row.tr{grid-template-columns:30px 40px minmax(0,1fr) 112px 108px}.mkt .row.tr .c-need,.mkt .rhead.tr .c-need{display:none}}
@media(max-width:700px){.mkt .peek .pg{grid-template-columns:minmax(0,1fr)}}
@media(max-width:560px){
  .mkt .row.tr{grid-template-columns:24px 38px minmax(0,1fr) auto}
  .mkt .row.tr .sgw{grid-column:4;grid-row:1/3}.mkt .row.tr .pr .vs{display:inline;margin:0}
  .mkt .row.tr .sg{padding:4px 8px;font-size:11.5px}
  .mkt .vw button{padding:8.5px 12px 7.5px;font-size:13px}@media(min-resolution:1.9dppx){.mkt .vw button{padding:8px 12px}}
  .mkt .tsrv>div{grid-template-columns:minmax(0,1fr) 82px 40px 64px;gap:4px 6px;padding:8px 4px;font-size:12.5px}
  .mkt .mr{grid-template-columns:minmax(0,1fr) 46px 64px auto;gap:6px;padding:8px}.mkt .mr.d1{margin-left:12px}
  .mkt .mr .c4 .sg span{display:none}.mkt .mr .c4 .sg{padding:4px 6px}
  .mkt .prod{padding:14px 12px}.mkt .pq .cnts{margin-left:0}
  .mkt .acr{grid-template-columns:30px minmax(0,1fr) auto;gap:8px;padding:8px 10px}
  .mkt .peek{padding:14px 12px}
}
@media(prefers-color-scheme:dark){
  .mkt .vw{background:#1f1d28b0;border-color:#2e2b3a}.mkt .vw button{color:#c9c5d8}.mkt .vw button.on{color:#16151a}
  .mkt .sg.buy{background:#173826;color:#8fe0b1}.mkt .sg.ok{background:#3b3214;color:#f2d27a}.mkt .sg.wait{background:#3d1d22;color:#ff9ea2}.mkt .sg.none{background:#2a2734;color:#a09cb0}
  .mkt .vs.dn{color:#8fe0b1}.mkt .vs.up{color:#ff9ea2}
  .mkt .ac,.mkt .acr{background:#1f1d28;border-color:#34313f}.mkt .acr.hi,.mkt .acr:hover{background:#2e2950}.mkt .em{background:#2f2450;color:#cdb8ff}.mkt .em.in{background:#173826;color:#8fe0b1}.mkt .em.fv{background:#3b3214;color:#f2d27a}
  .mkt .peek{background:#1c1a26ee;border-color:#4a4378}
  .mkt .row3 input,.mkt .rowedit input,.mkt .pq input{background:#15141b}
  .mkt .sigbox{background:#173826}.mkt .sigbox.ok{background:#3b3214}.mkt .sigbox.wait{background:#3d1d22}.mkt .sigbox p{color:#d6d2e4}.mkt .sigbox b{color:#8fe0b1}.mkt .sigbox.ok b{color:#f2d27a}.mkt .sigbox.wait b{color:#ff9ea2}.mkt .tr2{background:#15141b}
  .mkt .plan li,.mkt .uc,.mkt .mr,.mkt .emp .sg2 button{background:#1f1d28;border-color:#34313f}.mkt .mr.d1{background:#1c1a26}.mkt .tsrv>div.top{background:#173826}
  .mkt .uc.mine{background:#2f2450;color:#cdb8ff;border-color:#4a4378}.mkt .lots i.bait{background:#3d1d22;color:#ff9ea2}.mkt .lots i.hq{background:#3b3214;color:#f2d27a}
}
/* 글씨 가운데: 줄 높이 = 알약 높이. padding-top 은 배율 80·90·100·125% 에서 픽셀로 재어 고름 (기본 1.5px · 잰 결과 짝수 높이 작은 글씨는 0 이 맞음) */
.mkt .vw.vw b{line-height:18px;padding-top:1px;padding-bottom:0}
.mkt .prod .x2.x2{box-sizing:border-box;width:34px;height:34px;padding-top:1px}
`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  let A = null, host = null, CR = null;
  const UI = Object.assign({ view: 'mat', f: 'all', sort: 'buy' }, load(UKEY, {}));
  const saveUi = () => save(UKEY, { view: UI.view, f: UI.f, sort: UI.sort });
  let sel = null, sheet = false, anim = {}, peek = null, qv = '', acOpen = false, acList = [], acHi = 0;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 데이터 받기 ---------- */
  // 템 이름: items.json = 매시간 기록하는 재료, more.json = 기록 없는 템(완성품 · 교환템 …)
  let names = null, mats = null, more = null, idx = null, namesP = null, namesErr = null;
  function loadNames() {
    return namesP || (namesP = Promise.all([A.getJSON('track/items.json'), A.getJSON('track/more.json').catch(() => [])]).then(([a, b]) => {
      names = new Map(a); mats = new Set(a.map(x => x[0])); more = new Set();
      b.forEach(([id, n]) => { if (!names.has(id)) names.set(id, n); more.add(id); });
      idx = [...names].map(([id, n]) => { const k = skey(n); return [id, n, k, choKey(k)]; });
      namesErr = null; draw(); return names;
    }).catch(e => { namesP = null; namesErr = e; throw e; }));
  }
  // 재료 기록 조각 (아이디 % 64)
  const shardP = {}, shardD = {}, shardE = {};
  function shard(id) {
    const n = id % SHARDS;
    return shardP[n] || (shardP[n] = A.getJSON(`track/t${n}.json`).then(o => { shardD[n] = o; delete shardE[n]; tdata(); return o; }, e => { delete shardP[n]; shardE[n] = e; tdata(); throw e; }));
  }
  // undefined = 받는 중 · null = 기록 없음
  function dataOf(id) {
    const n = id % SHARDS;
    if (!shardD[n]) { if (shardE[n]) return withLive(id, null); shard(id).then(soon, soon); return undefined; }
    return withLive(id, shardD[n][id] || null);
  }
  // 다른 탭(🛒 장바구니)도 신호를 씀 → 기록 조각 · 지금 시세가 오면 알림
  let tdT = 0; function tdata() { if (!tdT) tdT = setTimeout(() => { tdT = 0; dispatchEvent(new CustomEvent('jam:mkt-tdata')); }, 30); }
  let soonT = 0; function soon() { if (!soonT) soonT = requestAnimationFrame(() => { soonT = 0; draw(); }); }
  // 제작 시세표 (market-craft.js 가 받아 둔 것 같이 씀) · 아이템 → 레시피 줄
  let cds = null, cdsP = null, cdsQ = null, byItem = new Map(), byRid = new Map(), cdsErr = null;
  function loadCraft() {
    const q = A.settings().quality;
    if (cdsP && cdsQ === q) return cdsP;
    cdsQ = q;
    return (cdsP = CR.data(A).then(ds => {
      cds = ds; byItem = new Map(); byRid = new Map();
      ds.rows.forEach(r => { if (!byItem.has(r.item)) byItem.set(r.item, r); const k = r.id % HQ_OFF; if (!byRid.has(k)) byRid.set(k, r); });
      cdsErr = null; soon(); return ds;
    }).catch(e => { cdsP = null; cdsErr = e; soon(); throw e; }));
  }
  let jt = null, jtP = null, jtErr = null;
  // asMat = 어떤 레시피에든 재료로 들어가는 템 (완성품 · 중간재료 가르기)
  let asMat = null;
  function loadJt() { return jtP || (jtP = A.getJSON('jtree.json').then(t => { const m = new Set(); for (const a of Object.values(t.r)) for (let i = 1; i + 2 < a.length; i += 3) m.add(a[i]); asMat = m; jt = t; jtErr = null; soon(); drawAc(); return t; }).catch(e => { jtP = null; jtErr = e; soon(); throw e; })); }

  /* ---------- ⚡ 지금 시세 (원본 refreshTrackLive · withLive · liveHistory) ---------- */
  const live = {}, liveTried = new Set();
  let liveBusy = false, liveMsg = '';
  function liveHistory(entries, w) {
    const day = t => new Date(t * 1000 + 9 * 3600000).toISOString().slice(0, 10); // 한국 날짜
    const days = {};
    for (const e of entries) { const d = days[day(e.timestamp)] || (days[day(e.timestamp)] = {}); for (const k of ['dc', String(e.worldID)]) (d[k] || (d[k] = [])).push(e); }
    const h = Object.keys(days).sort().map(d => [d, Object.fromEntries(Object.entries(days[d]).map(([k, es]) => [k, [median(es.map(e => e.pricePerUnit)), es.reduce((a, e) => a + e.quantity, 0), es.length]]))]);
    const today = day(Date.now() / 1000); let last = h[h.length - 1];
    if (!last || last[0] !== today) h.push((last = [today, {}]));
    last[2] = {}; for (const [wid, x] of Object.entries(w)) if (x.lst.length) last[2][wid] = x.lst[0][0];
    return h.map(x => [x[0].slice(5), x[1], x[2] || {}]);
  }
  const noRecord = id => { const sh = shardD[id % SHARDS]; return !sh || !sh[id]; };
  async function fetchJ(url) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
    try { const r = await fetch(url, { signal: ac.signal }); if (r.status === 404) return {}; if (!r.ok) throw new Error('시세 서버 응답 ' + r.status); return await r.json(); }
    catch (e) { throw e.name === 'AbortError' ? new Error('시세 서버가 응답이 없어요') : e; } finally { clearTimeout(to); }
  }
  async function refreshLive(ids) {
    ids = [...new Set(ids)].filter(Boolean);
    if (liveBusy || !ids.length) return;
    liveBusy = true; liveMsg = ''; draw(); tdata();
    const dc = encodeURIComponent((A.meta() || {}).dc || '한국');
    try {
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const data = await fetchJ(`${UNI}/${dc}/${chunk.join(',')}?listings=100&entries=0`), items = chunk.length === 1 ? { [chunk[0]]: data } : data.items || {};
        for (const id of chunk) {
          const w = {};
          // 가격 · 수량 · HQ 만 남김 (판매자 이름은 버림)
          for (const l of ((items[id] || {}).listings || []).slice().sort((a, b) => a.pricePerUnit - b.pricePerUnit)) {
            const x = w[String(l.worldID)] || (w[String(l.worldID)] = { lst: [], cnt: 0 });
            x.cnt += 1; if (x.lst.length < 10) x.lst.push([l.pricePerUnit, l.quantity, l.hq ? 1 : 0, 0]);
          }
          live[id] = { w, at: Date.now() };
        }
        // 매시간 기록이 없는 템은 최근 14일 거래도 같이
        const extra = chunk.filter(noRecord);
        if (extra.length) {
          const hd = await fetchJ(`${UNI}/history/${dc}/${extra.join(',')}?entriesWithin=1209600&entriesToReturn=999`).catch(() => ({})), hi = extra.length === 1 ? { [extra[0]]: hd } : hd.items || {};
          for (const id of extra) live[id].h = liveHistory((hi[id] || {}).entries || [], live[id].w);
        }
      }
    } catch (e) { liveMsg = e.message || '오류'; }
    liveBusy = false; draw(); tdata();
  }
  // 받아 둔 기록 위에 방금 받은 매물을 덮음 · 미끼(그 서버 최근 판매 중앙값의 절반도 안 됨)는 다시 표시
  function withLive(id, d) {
    const L = live[id]; if (!L) return d;
    if (!d) { if (!L.h) return d; d = { w: {}, h: L.h, upd: L.at / 1000, liveOnly: true }; }
    const w = {};
    for (const [wid, x] of Object.entries(L.w)) {
      const mid = median(d.h.slice(-14).map(h => (h[1][wid] || [])[0]).filter(v => v != null));
      w[wid] = { cnt: x.cnt, lst: x.lst.map(l => [l[0], l[1], l[2], mid && l[0] < mid * 0.5 ? 1 : 0]) };
    }
    return Object.assign({}, d, { w, upd: L.at / 1000, live: true });
  }

  /* ---------- 판단 (원본 analyzeTrack 그대로 · 말투만 ~요) ---------- */
  const acache = new WeakMap();
  function analyze(d, qty) {
    let byQ = acache.get(d); if (byQ && byQ[qty]) return byQ[qty];
    const meta = A.meta(), servers = (meta.servers || []).filter(s => s.key !== 'dc'), H = d.h || [];
    const worlds = servers.map(sv => {
      const w = (d.w || {})[sv.key] || { lst: [], cnt: 0 }, real = w.lst.filter(l => !l[3]), min = real.length ? real[0][0] : null;
      const recent = H.slice(-7).map(h => (h[1][sv.key] || [])[0]).filter(x => x != null);
      return { key: sv.key, name: sv.name, home: !!sv.home, lst: w.lst, cnt: w.cnt || 0, min, minQty: min == null ? 0 : real.filter(l => l[0] === min).reduce((a, l) => a + l[1], 0),
        med7: median(recent), sold7: H.slice(-7).reduce((a, h) => a + ((h[1][sv.key] || [])[1] || 0), 0) };
    });
    const listed = worlds.filter(w => w.min != null).sort((a, b) => a.min - b.min), bestW = listed[0] || null, cur = bestW ? bestW.min : null;
    const days = H.map(h => { const m = Object.values(h[2] || {}); return { date: h[0], med: (h[1].dc || [])[0] != null ? h[1].dc[0] : null, units: (h[1].dc || [])[1] || 0, min: m.length ? Math.min(...m) : null }; });
    // 판단 기준: 그날 최저 매물 기록이 5일치 넘으면 그것끼리, 아니면 제일 싼 서버의 하루 판매 중앙값
    const today = days.length ? days[days.length - 1].date : null;
    const pastMins = days.slice(-29).filter(x => x.date !== today).map(x => x.min).filter(x => x != null);
    let refs, basis;
    if (pastMins.length >= 5) { refs = pastMins; basis = `최근 ${refs.length}일 그날 최저 매물 보통값`; }
    else { refs = bestW ? H.slice(-28).map(h => (h[1][bestW.key] || [])[0]).filter(x => x != null) : []; basis = bestW ? `${bestW.name} 최근 ${refs.length}일 판매 중앙값` : ''; }
    const ref = median(refs), p25 = quantile(refs, 0.25), p75 = quantile(refs, 0.75);
    const r3 = median(days.slice(-3).map(x => x.med).filter(x => x != null)), before = median(days.slice(-10, -3).map(x => x.med).filter(x => x != null));
    const trend = r3 && before ? (r3 / before - 1) * 100 : null;
    let signal, diff = null;
    if (cur == null) signal = { kind: 'none', label: '매물 없음', text: '지금 올라온 매물이 없어요. 조금 있다가 다시 보세요.' };
    else if (refs.length < 3) signal = { kind: 'none', label: '판단 보류', text: `비교할 기록이 ${refs.length}일치밖에 없어서 아직 판단을 못 해요. 며칠 쌓이면 알려 드려요.` };
    else {
      diff = (cur / ref - 1) * 100;
      const base = `지금 최저 ${gil(cur)}길 (${bestW.name}) — ${basis} ${gil(ref)}길${Math.abs(diff) < 0.5 ? '이랑 거의 같아요.' : `보다 ${Math.abs(diff).toFixed(0)}% ${diff < 0 ? '싸요' : '비싸요'}.`}`;
      if (cur <= p25 || diff <= -10) signal = { kind: 'buy', label: '지금 살 때', text: `${base} 쌀 때 사 두세요.` };
      else if (cur >= p75 || diff >= 15) signal = { kind: 'wait', label: '기다려', text: `${base} 급한 거 아니면 며칠 기다려 보세요.` };
      else signal = { kind: 'ok', label: '보통', text: `${base} 평소 가격대예요.` };
    }
    signal.icon = SIG[signal.kind][0];
    if (trend != null && Math.abs(trend) >= 10) signal.trend = `최근 3일 ${trend > 0 ? '📈 +' : '📉 −'}${Math.abs(trend).toFixed(0)}% ${trend > 0 ? '오르는 중' : '내리는 중'}`;
    // 🛒 구매 계획: 모든 서버의 싼 매물부터 필요한 만큼 (미끼는 빼고)
    const pool = worlds.flatMap(w => w.lst.filter(l => !l[3]).map(l => ({ w: w.name, price: l[0], qty: l[1] }))).sort((a, b) => a.price - b.price);
    const plan = {}; let got = 0, spend = 0;
    for (const l of pool) { if (got >= qty) break; const take = Math.min(l.qty, qty - got); got += take; spend += take * l.price; const p = plan[l.w] || (plan[l.w] = { qty: 0, spend: 0, lots: 0 }); p.qty += take; p.spend += take * l.price; p.lots += 1; }
    // 그래프: 판단에 쓴 서버의 판매 중앙값도 (보통 가격대 띠와 같은 기준)
    const wname = bestW && pastMins.length < 5 ? bestW.name : null;
    if (wname) H.forEach((h, i) => { days[i].wmed = (h[1][bestW.key] || [])[0] != null ? h[1][bestW.key][0] : null; });
    const a = { worlds, cur, ref, p25, p75, days, signal, diff, trend, plan, got, spend, best: bestW, wname, basis, refDays: refs.length,
      sold7: H.slice(-7).reduce((s, h) => s + ((h[1].dc || [])[1] || 0), 0), cnt: worlds.reduce((s, w) => s + w.cnt, 0),
      uses: d.u || [], usesN: d.un || 0, finals: d.f || [], finalsN: d.fn || 0 };
    if (!byQ) acache.set(d, (byQ = {})); byQ[qty] = a;
    return a;
  }

  /* ---------- 그래프 (제작 수익 그래프와 같은 틀 + 보통 가격대 띠 · 그날 최저 매물) ---------- */
  const CH = {}, CW = {};
  function chartSvg(slot) {
    const c = CH[slot]; if (!c) return '';
    const a = c.a, pts = a.days.slice(-CHART_DAYS).filter(x => x.med != null || x.min != null || x.wmed != null);
    if (pts.length < 2) return '<div class="empty" style="padding:16px">기록이 쌓이면 그래프가 나와요.</div>';
    const W = CW[slot] || 360, H = 182, pl = 44, pr = 12, pt = 14, pb = 26;
    const vals = pts.flatMap(x => [x.med, x.min, x.wmed]).concat([a.p25, a.p75, a.cur]).filter(v => v != null);
    let lo = Math.min(...vals), hi = Math.max(...vals); if (lo === hi) { lo *= 0.9; hi *= 1.1; } if (lo === hi) hi = lo + 1;
    const n = pts.length, X = i => pl + (W - pl - pr) * (i / (n - 1)), Y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
    // 거래 없는 날은 건너뛰고 이어 그림 (점은 거래 있는 날만)
    const line = k => { let s = '', on = false; pts.forEach((p, i) => { if (p[k] == null) return; s += `${on ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p[k]).toFixed(1)}`; on = true; }); return s; };
    const band = a.p25 != null && a.p75 != null ? `<rect x="${pl}" y="${Y(a.p75).toFixed(1)}" width="${W - pl - pr}" height="${Math.max(1, Y(a.p25) - Y(a.p75)).toFixed(1)}" fill="#7c6cf0" opacity=".12" rx="4"/>` : '';
    const grid = [hi, (lo + hi) / 2, lo].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="#eeecf3"/><text x="${pl - 6}" y="${(Y(v) + 3.5).toFixed(1)}" font-size="10" font-weight="500" text-anchor="end" fill="#8d89a0">${gil(v)}</text>`).join('');
    const mid = n >> 1, dl = i => `<text x="${X(i).toFixed(1)}" y="${H - 6}" font-size="10" font-weight="500" fill="#8d89a0" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(md(pts[i].date))}</text>`;
    const dots = pts.map((p, i) => p.med != null ? `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.med).toFixed(1)}" r="2.2" fill="#5b4be0"/>` : '').join('');
    const now = a.cur != null ? `<circle cx="${X(n - 1).toFixed(1)}" cy="${Y(a.cur).toFixed(1)}" r="4.6" fill="#1f9d55" stroke="#fff" stroke-width="2"/><text x="${(X(n - 1) - 6).toFixed(1)}" y="${(Y(a.cur) + (Y(a.cur) > H - pb - 14 ? -9 : 16)).toFixed(1)}" font-size="10.5" font-weight="800" text-anchor="end" fill="#147a43">지금 ${gil(a.cur)}</text>` : '';
    c.geo = { W, pl, pr, pt, pb, H, n, X, Y, pts };
    return `<svg class="chart" data-slot="${slot}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="날짜별 가격 추이">${band}${grid}
      <path d="${line('min')}" fill="none" stroke="#1f9d55" stroke-width="2" stroke-dasharray="4 3" stroke-linejoin="round"/>${a.wname ? `<path d="${line('wmed')}" fill="none" stroke="#f0a35e" stroke-width="1.8" stroke-linejoin="round"/>` : ''}
      <path d="${line('med')}" fill="none" stroke="#5b4be0" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${dots}${now}${dl(0)}${n > 4 ? dl(mid) : ''}${dl(n - 1)}
      <g class="hov" style="display:none;pointer-events:none"><line x1="0" x2="0" y1="${pt}" y2="${H - pb}" stroke="#5b4be0" stroke-opacity=".35" stroke-dasharray="3 3"/><circle r="5" fill="#fff" stroke="#5b4be0" stroke-width="2.4"/></g></svg>`;
  }
  function chart(slot, a) {
    CH[slot] = { a };
    return `<div class="tch">${chartSvg(slot)}</div><div class="legend2"><span><i style="background:#5b4be0"></i>판매 중앙값 (한국 전체)</span>${a.wname ? `<span><i style="background:#f0a35e"></i>${esc(a.wname)} 판매 중앙값</span>` : ''}<span><i style="background:#1f9d55"></i>그날 최저 매물</span>${a.p25 != null ? `<span><i style="background:#7c6cf033;height:9px"></i>보통 가격대 (판단 기준 ${gil(a.p25)}~${gil(a.p75)})</span>` : ''}</div>`;
  }
  function fitCharts() {
    if (!host || !host.isConnected) return;
    host.querySelectorAll('svg.chart[data-slot]').forEach(sv => {
      const slot = sv.dataset.slot, pe = sv.parentElement, w = Math.floor(pe.clientWidth);
      if (w > 120 && Math.abs(w - (CW[slot] || 360)) > 4) { CW[slot] = w; sv.outerHTML = chartSvg(slot); }
    });
    host.querySelectorAll('svg.chart[data-slot]').forEach(bindChart);
  }
  // 마우스 대면(폰은 누르면) 그날 판매 중앙값 · 팔린 개수 · 최저 매물 말풍선
  function bindChart(sv) {
    const c = CH[sv.dataset.slot]; if (sv._hov || !c || !c.geo) return; sv._hov = 1;
    const G = c.geo, pe = sv.parentElement, a = c.a;
    let tip = pe.querySelector(':scope > .ctip'); if (!tip) { tip = document.createElement('div'); tip.className = 'ctip'; pe.appendChild(tip); } tip.hidden = true;
    const hg = sv.querySelector('.hov'), hl = hg.querySelector('line'), hc = hg.querySelector('circle');
    const hide = () => { tip.hidden = true; hg.style.display = 'none'; };
    const show = e => {
      const r = sv.getBoundingClientRect(); if (!r.width) return;
      const k = r.width / G.W, x = (e.clientX - r.left) / k, i = Math.max(0, Math.min(G.n - 1, Math.round((x - G.pl) / (G.W - G.pl - G.pr) * (G.n - 1))));
      const p = G.pts[i], v = p.med != null ? p.med : p.wmed != null ? p.wmed : p.min, cx = G.X(i), cy = v == null ? null : G.Y(v);
      hg.style.display = ''; hl.setAttribute('x1', cx); hl.setAttribute('x2', cx);
      if (cy == null) hc.style.display = 'none'; else { hc.style.display = ''; hc.setAttribute('cx', cx); hc.setAttribute('cy', cy); }
      tip.innerHTML = `${esc(md(p.date))} · ${p.med != null ? `판매 중앙값 ${gil(p.med)}길` : '한국 전체 거래 없음'}<small>${p.med != null ? `${gil(p.units)}개 팔림` : ''}${p.wmed != null ? `${p.med != null ? ' · ' : ''}${esc(a.wname)} ${gil(p.wmed)}길` : ''}${p.min != null ? `${p.med != null || p.wmed != null ? ' · ' : ''}그날 최저 매물 ${gil(p.min)}길` : ''}</small>`;
      tip.hidden = false;
      const pr = pe.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight, ax = r.left - pr.left + cx * k, ay = r.top - pr.top + (cy == null ? G.pt : cy) * k;
      const lx = Math.max(4, Math.min(pe.clientWidth - tw - 4, ax - tw / 2)); let ty = ay - th - 10; if (ty < 0) ty = ay + 12;
      tip.style.transform = `translate(${lx}px,${ty}px)`;
    };
    sv.addEventListener('pointermove', show); sv.addEventListener('pointerdown', show);
    sv.addEventListener('pointerleave', hide); sv.addEventListener('pointercancel', hide);
  }
  let rzT = 0; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(fitCharts, 150); });

  /* ---------- 그리기 도우미 ---------- */
  const ico = (id, big) => A.icon ? A.icon(id, '📦', big) : '📦';
  const nameOf = (id, fb) => (names && names.get(id)) || (jt && jt.n[id]) || fb || '#' + id;
  const sgPill = a => { const k = a ? a.signal.kind : 'none'; return `<i class="sg ${k}">${SIG[k][0]} <span>${esc(a ? a.signal.label : '기록 없음')}</span></i>`; };
  const vsTxt = a => a && a.diff != null ? Math.abs(a.diff) < 0.5 ? '<span class="vs">보통이랑 같음</span>' : `<span class="vs ${a.diff < 0 ? 'dn' : 'up'}">보통보다 ${Math.abs(a.diff).toFixed(0)}% ${a.diff < 0 ? '쌈' : '비쌈'}</span>` : '';
  const trendTag = a => a && a.trend != null && Math.abs(a.trend) >= 10 ? `<i class="tg ${a.trend > 0 ? 'warn' : 'info'}">${a.trend > 0 ? '📈 3일 +' : '📉 3일 −'}${Math.abs(a.trend).toFixed(0)}%</i>` : '';
  const finRow = id => byItem.get(id) || null;              // 레시피가 있는 템
  const usedAsMat = id => asMat ? asMat.has(id) : !(more && more.has(id)) && !finRow(id);
  const isFinished = id => !!finRow(id) && !usedAsMat(id); // 레시피가 있고 다른 데 재료로 안 쓰이는 완성품
  const kindTxt = id => finRow(id) ? (!asMat ? '제작템' : usedAsMat(id) ? '중간재료' : '완성품') : usedAsMat(id) ? '재료' : more && more.has(id) ? '기타 템' : '거래 템';

  // 지금 담긴 것 + 각 판단
  function rowsNow() {
    return A.track.list().map((t, i) => { const d = dataOf(t.id), a = d ? analyze(d, t.qty) : null; return { t, d, a, i, kind: a ? a.signal.kind : 'none' }; });
  }
  function heroHtml(rows) {
    const ok = rows.filter(x => x.a), cnt = k => rows.filter(x => x.kind === k).length;
    const buys = ok.filter(x => x.kind === 'buy').sort((p, q) => (p.a.diff == null ? 0 : p.a.diff) - (q.a.diff == null ? 0 : q.a.diff)), top = buys[0];
    const total = ok.reduce((s, x) => s + (x.a.spend || 0), 0), short = ok.filter(x => x.a.got < x.t.qty).length;
    const up = ok.filter(x => x.a.diff != null && x.a.diff > 0).sort((p, q) => q.a.diff - p.a.diff)[0];
    const nm = x => esc(x.t.n || nameOf(x.t.id));
    return `<div class="hero">
      <div class="card best"${top ? ` data-sel="${top.t.id}" role="button" tabindex="0"` : ''}><div class="k">🟢 지금 사두면 좋은 재료</div>${top ? `<div class="nm"><span class="ic">${ico(top.t.id, true)}</span><span>${nm(top)}</span></div><div class="v dn">${top.a.diff != null ? '−' + Math.abs(top.a.diff).toFixed(0) + '<small style="color:#d9d3ff">% 쌈</small>' : gil(top.a.cur) + '<small style="color:#d9d3ff">길</small>'}</div><div class="d">${buys.length > 1 ? `외 ${buys.length - 1}개 · ${nm(buys[1])} ${buys[1].a.diff != null ? '−' + Math.abs(buys[1].a.diff).toFixed(0) + '%' : ''}` : '보통 가격대보다 싸게 올라와 있어요'}</div>` : `<div class="d" style="margin-top:10px">지금 🟢 살 때인 재료가 없어요.<br>매시간 새 시세로 다시 봐요.</div>`}</div>
      <div class="card"><div class="k">📈 트래킹 중</div><div class="v">${rows.length}<small>개</small></div><div class="d">🟢 ${cnt('buy')} · 🟡 ${cnt('ok')} · 🔴 ${cnt('wait')} · ⚪ ${cnt('none')}</div></div>
      <div class="card"><div class="k">🛒 필요한 만큼 다 사면</div><div class="v">${man(total)}</div><div class="d">지금 매물 기준 · 싼 서버부터${short ? ` · 매물 모자란 것 ${short}개` : ''}</div></div>
      <div class="card"><div class="k">🔴 제일 비싸게 올라온 재료</div>${up ? `<div class="v up" style="font-size:22px">+${up.a.diff.toFixed(0)}<small>%</small></div><div class="d">${nm(up)}${up.a.trend != null && Math.abs(up.a.trend) >= 10 ? ` · 3일 ${up.a.trend > 0 ? '+' : '−'}${Math.abs(up.a.trend).toFixed(0)}%` : ''} · 보통보다</div>` : '<div class="v" style="font-size:22px">-</div><div class="d">보통보다 비싼 재료가 없어요</div>'}</div></div>`;
  }
  function vwHtml() {
    const nt = A.track.list().length, nf = A.track.fav.list().length;
    return `<div class="vw" role="tablist"><i class="vi" aria-hidden="true"></i><button type="button" role="tab" data-vw="mat" class="${UI.view === 'mat' ? 'on' : ''}" aria-selected="${UI.view === 'mat'}">📦 개별 품목<b>${nt}</b></button><button type="button" role="tab" data-vw="fav" class="${UI.view === 'fav' ? 'on' : ''}" aria-selected="${UI.view === 'fav'}">⭐ 완성품 기준<b>${nf}</b></button></div>`;
  }
  function rowHtml(x, i) {
    const t = x.t, a = x.a, on = sel === t.id;
    return `<div class="row tr${on ? ' sel' : ''}" data-sel="${t.id}" tabindex="0" role="button" aria-label="${esc(t.n || nameOf(t.id))}">
      <div class="no">${i + 1}</div><div class="ic" aria-hidden="true">${ico(t.id)}</div>
      <div class="nm"><b>${esc(t.n || nameOf(t.id))}</b><span class="tags">${trendTag(a)}${a && a.best ? `<i class="tg">최저 ${esc(a.best.name)}</i>` : ''}${t.from ? `<i class="tg book">${esc(t.from)}에서 담음</i>` : ''}</span></div>
      <div class="c-need need">${gil(t.qty)}개 필요<b>${a && a.got ? gil(a.spend) + '길' : '-'}</b></div>
      <div class="pr">${x.d === undefined ? '<small><span class="spin"></span>받는 중</small>' : a && a.cur != null ? `<b>${gil(a.cur)}<small style="display:inline;margin-left:2px">길</small></b>${vsTxt(a)}` : `<b>-</b><small>${a ? '매물 없음' : '기록 없음'}</small>`}</div>
      <div class="sgw">${x.d === undefined ? '' : sgPill(a)}</div></div>`;
  }
  function sortRows(rows) {
    const o = { buy: 0, ok: 1, wait: 2, none: 3 }, dv = x => x.a && x.a.diff != null ? x.a.diff : 1e9;
    if (UI.sort === 'added') return rows;
    if (UI.sort === 'cost') return rows.slice().sort((p, q) => (q.a && q.a.got ? q.a.spend : -1) - (p.a && p.a.got ? p.a.spend : -1) || p.i - q.i);
    return rows.slice().sort((p, q) => o[p.kind] - o[q.kind] || dv(p) - dv(q) || p.i - q.i);
  }
  function srvHtml(a) {
    const best = a.best, bait = a.worlds.some(w => w.lst.some(l => l[3]));
    return `<div class="tsrv"><div class="h"><span>서버</span><b>최저 ×개수</b><b>매물</b><b>7일 중앙값</b></div>
      ${a.worlds.map(w => `<div class="${best && w.key === best.key ? 'top' : ''}"><span>${best && w.key === best.key ? '👑 ' : ''}${esc(w.name)}${w.home ? '<span class="hm">기본</span>' : ''}</span><b>${w.min == null ? '-' : `${gil(w.min)}<small>×${gil(w.minQty)}</small>`}</b><b>${gil(w.cnt)}</b><b>${gil(w.med7)}</b>
        ${w.lst.length ? `<span class="lots">${w.lst.slice(0, 6).map(l => `<i class="${l[3] ? 'bait' : ''}${l[2] ? ' hq' : ''}"${l[3] ? ' title="미끼 매물 · 그 서버 보통값의 절반도 안 돼요"' : ''}>${gil(l[0])}×${gil(l[1])}${l[2] ? ' HQ' : ''}</i>`).join('')}</span>` : ''}</div>`).join('')}</div>
      <div class="legend2">${bait ? '<span>줄 그은 건 미끼 매물 (그 서버 보통값의 절반도 안 돼요) — 판단 · 구매 계획에서 뺐어요.</span>' : ''}<span>판매자 이름은 안 보여줘요 · 서버마다 싼 매물 10개까지 봐요</span></div>`;
  }
  function planHtml(a, qty) {
    if (!a.got) return '<p class="need" style="margin:0">지금 살 수 있는 매물이 없어요.</p>';
    const L = Object.entries(a.plan).sort((x, y) => y[1].qty - x[1].qty);
    return `<div class="plan"><div class="sum"><b>${gil(a.spend)}</b>길 <small>${gil(qty)}개 · 개당 평균 ${gil(a.spend / a.got)}길 · 싼 매물부터${a.got < qty ? ` · 지금 매물로는 ${gil(a.got)}개까지만` : ''}</small></div>
      <ul>${L.map(([w, p]) => `<li><b>${esc(w)}</b><span>${gil(p.qty)}개 · 평균 ${gil(p.spend / p.qty)}길 · 매물 ${p.lots}개</span></li>`).join('')}</ul></div>`;
  }
  function usesHtml(a, id, name) {
    if (/(샤드|크리스탈|클러스터)$/.test(name || '')) return '';
    const favs = A.track.fav.list(), favN = new Set(favs.map(f => f.n));
    // ⭐ 즐겨찾은 완성품 중 이 템이 들어가는 것 (재료 트리를 받아 뒀을 때만)
    const inFav = jt ? favs.filter(f => { const t = jt.r[f.rid]; if (!t) return false; for (let i = 1; i + 2 < t.length; i += 3) if (t[i] === id) return true; return false; }) : [];
    const u = (a.uses || []).map(x => `<button type="button" class="uc${favN.has(x[0]) ? ' mine' : ''}" data-craftq="${esc(x[0])}" title="⚒️ 제작 수익에서 열기">${favN.has(x[0]) ? '⭐ ' : ''}${esc(x[0])}<small>${esc(x[1])} Lv${x[2]} · 1회 ${x[3]}개${x[4] != null ? ` · 개당 ${sgn(x[4])}` : ''}</small></button>`).join('');
    const f = (a.finals || []).map(x => `<button type="button" class="uc" data-craftq="${esc(x[0])}" title="⚒️ 제작 수익에서 열기">${esc(x[0])}<small>${esc(x[1])} Lv${x[2]}${x[3] != null ? ` · 개당 ${sgn(x[3])}` : ''} · ${esc([].concat(x[4] || []).join(' → '))} 거쳐서</small></button>`).join('');
    if (!u && !f && !inFav.length) return '';
    return `<div class="sec">어디에 쓰이나 <small>누르면 ⚒️ 제작 수익에서 열려요</small></div>
      ${inFav.length ? `<div class="uses">${inFav.map(x => `<button type="button" class="uc mine" data-vw="fav">⭐ 완성품 기준 · ${esc(x.n)} ×${x.times || 1}회</button>`).join('')}</div>` : ''}
      ${u ? `<div class="uh">🔨 바로 들어가는 곳 ${Math.max(a.usesN, a.uses.length)}개 <small style="font-weight:500">(수익 높은 순)</small></div><div class="uses">${u}${a.usesN > a.uses.length ? `<span class="need" style="align-self:center">외 ${a.usesN - a.uses.length}개</span>` : ''}</div>` : ''}
      ${f ? `<div class="uh">🏁 중간재료 거쳐서 ${Math.max(a.finalsN, a.finals.length)}개</div><div class="uses">${f}${a.finalsN > a.finals.length ? `<span class="need" style="align-self:center">외 ${a.finalsN - a.finals.length}개</span>` : ''}</div>` : ''}`;
  }
  const liveAt = ids => { const t = ids.map(id => live[id] && live[id].at).filter(Boolean); return t.length ? Math.min(...t) : null; };
  function liveLine(ids) {
    if (liveBusy) return '<span class="spin"></span>지금 시세 받는 중…';
    const at = liveAt(ids), meta = A.meta();
    return (at ? `⚡ ${hhmm(at)}에 다시 받은 매물이에요 · 판단 · 구매 계획도 이걸로 다시 했어요` : `${esc(ago(meta && meta.updatedAt))} 매시간 시세 · 사러 가기 전에 눌러요`) + (liveMsg ? ` · ⚠ 못 받았어요 (${esc(liveMsg)})` : '');
  }
  function detHtml(x) {
    if (!x) return '<div class="empty">왼쪽 목록에서 품목을 누르면<br>판단 · 가격 추이 · 구매 계획 · 서버별 매물이 여기 나와요.</div>';
    const t = x.t, d = x.d, a = x.a, nm = t.n || nameOf(t.id);
    const src = d === undefined ? '받는 중' : d && d.live ? `⚡ ${hhmm(d.upd * 1000)}에 받은 매물` : d ? `${ago(d.upd)} 시세` : '기록 없음';
    const head = `<div class="x"><button type="button" data-close="1">닫기</button></div>
      <div class="dh"><h2><span class="ic" aria-hidden="true">${ico(t.id, true)}</span><span>${esc(nm)}</span></h2>${d === undefined ? '' : sgPill(a)}</div>
      <p class="meta">${esc(kindTxt(t.id))} · ${mats && !mats.has(t.id) ? '매시간 기록 없는 템 (최근 14일 거래로 봐요)' : '매시간 기록'} · ${esc(src)}${t.from ? ` · ${esc(t.from)}에서 담음` : ''}</p>
      <div class="rowedit"><label>필요 수량 <input type="number" min="1" max="99999" value="${t.qty}" data-tq="${t.id}" aria-label="필요 수량"> 개</label><span class="sp"></span><button type="button" class="btn2 ghost sm" data-ttop="${t.id}">⬆ 맨 위로</button><button type="button" class="btn2 ghost sm" data-trm="${t.id}">🗑 빼기</button></div>`;
    const liveBtn = `<div class="row3" style="margin-top:10px"><button type="button" class="btn2 ghost" data-tlive1="${t.id}"${liveBusy ? ' disabled' : ''}>${liveBusy ? '<span class="spin"></span>받는 중…' : '⚡ 지금 시세로 다시 받기'}</button><span class="need">${live[t.id] ? `⚡ ${hhmm(live[t.id].at)}에 받음` : '매시간 시세 대신 지금 매물로'}${liveMsg ? ` · ⚠ ${esc(liveMsg)}` : ''}</span></div>`;
    if (d === undefined) return head + '<div class="loading"><span class="spin"></span>시세 기록 받는 중…</div>';
    if (!a) return head + `<div class="sigbox none"><span class="e">⚪</span><div><b>기록이 없어요</b><p>${mats && mats.has(t.id) ? '이 재료는 아직 매시간 기록이 없어요.' : '매시간 기록하지 않는 템이에요. 지금 시세를 받으면 최근 14일 거래로 판단해요.'}</p></div></div>${liveBtn}`;
    const k = a.signal.kind;
    return head + `<div class="sigbox ${k}"><span class="e">${SIG[k][0]}</span><div><b>${esc(a.signal.label)}</b><p>${esc(a.signal.text)}</p>${a.signal.trend ? `<span class="tr2 ${a.trend > 0 ? 'up' : 'dn'}">${esc(a.signal.trend)}</span>` : ''}</div></div>
      <div class="facts"><div><span>지금 최저</span><b>${gil(a.cur)}</b></div><div><span>보통 가격대</span><b>${a.p25 != null ? `${gil(a.p25)}~<wbr>${gil(a.p75)}` : '-'}</b></div><div><span>7일 판매</span><b>${gil(a.sold7)}개</b></div><div><span>매물</span><b>${gil(a.cnt)}건</b></div></div>
      <div class="sec">가격 추이 <small>${CHART_DAYS}일 · 판단은 ${esc(a.basis || '-')}</small></div>${chart('det', a)}
      <div class="sec">🛒 구매 계획 <small>미끼 매물 빼고 싼 것부터</small></div>${planHtml(a, t.qty)}${liveBtn}
      <div class="sec">서버별 매물 <small>${esc(src)}</small></div>${srvHtml(a)}
      ${usesHtml(a, t.id, nm)}`;
  }
  function emptyHtml() {
    return `<div class="card emp"><div class="e">📈</div><h3>아직 담은 품목이 없어요</h3><p>위에서 검색하거나, ⚒️ 제작 수익 · 🔎 시세 검색 · ⛏️ 채집 · 🪙 교환 상세의<br>「📈 담기」로 담으면 여기서 쌀 때를 알려 줘요.</p>
      <div class="sg2">${REC.map(([id, n]) => `<button type="button" data-rec="${id}" data-recn="${esc(n)}"><span class="ic">${ico(id)}</span>+ ${esc(n)}</button>`).join('')}</div>
      <p class="need" style="margin:12px 0 0">칩 = 요즘 레시피에 제일 많이 들어가는 재료예요 (누르면 바로 담겨요)</p></div>`;
  }
  function matMain() {
    const rows = rowsNow();
    if (!rows.length) return { top: vwHtml(), main: emptyHtml() };
    const cnt = k => k === 'all' ? rows.length : rows.filter(x => x.kind === k).length;
    if (!FILTERS.some(f => f[0] === UI.f)) UI.f = 'all';
    const list = sortRows(rows.filter(x => UI.f === 'all' || x.kind === UI.f));
    if (sel == null || !rows.some(x => x.t.id === sel)) sel = (list[0] || rows[0]).t.id;
    const selX = rows.find(x => x.t.id === sel) || null;
    const main = `<div class="chips">${FILTERS.map(([k, t]) => `<button type="button" class="chip${UI.f === k ? ' on' : ''}" data-tf="${k}">${t} <b>${cnt(k)}</b></button>`).join('')}
        <span class="sw fbtn" data-ts="1">${SORTS.map(([k, t]) => `<button type="button" data-v="${k}" class="${UI.sort === k ? 'on' : ''}">${t}</button>`).join('')}</span></div>
      <div class="grid"><div class="card list"><div class="rhead tr"><span>#</span><span></span><span>품목</span><span class="c-need">필요 · 비용</span><span class="r">지금 최저</span><span class="r">판단</span></div>
        ${list.map(rowHtml).join('') || `<div class="empty">이 신호인 품목이 없어요.<br><button type="button" class="btn2 ghost" data-tf="all" style="margin-top:8px">전체 보기</button></div>`}</div>
      <div class="card det${sheet && !anim.sheet ? ' open' : ''}" aria-live="polite">${detHtml(selX)}</div></div>`;
    return { top: heroHtml(rows) + vwHtml(), main };
  }

  /* ---------- ⭐ 완성품 기준 ---------- */
  // 레시피 트리에서 1차 재료(깊이 0)와 그 밑 2차 재료(깊이 1) · 만들 횟수에 맞춰 수량
  function treeRows(f) {
    const t = jt && jt.r[f.rid]; if (!t) return null;
    const out = []; let par = null;
    for (let i = 1; i + 2 < t.length; i += 3) {
      const id = t[i], amt = t[i + 1], dep = t[i + 2];
      if (dep === 0) { par = { id, amt, depth: 0, qty: amt * f.times, kids: 0 }; out.push(par); }
      else if (dep === 1 && par) { const ra = (finRow(par.id) || {}).resultAmount || 1; par.kids++; out.push({ id, amt, depth: 1, qty: amt * Math.ceil(par.qty / ra) }); }
    }
    return out;
  }
  function favCard(f) {
    const rows = treeRows(f), pid = jt && jt.r[f.rid] ? jt.r[f.rid][0] : f.item, row = byRid.get(f.rid), name = (row && row.name) || f.n || nameOf(pid);
    const S = A.settings(), tax = A.taxRate(S), v = row && CR.view ? CR.view(cds, row, S.server) : null, net = v && v.sell != null && row.cost != null ? v.sell * (1 - tax) - row.cost : null;
    if (!rows) return `<div class="card prod"><h3><span class="ic">${ico(pid)}</span><span class="pn">${esc(name)}</span><button type="button" class="x2" data-fdel="${f.rid}" aria-label="빼기">✕</button></h3><p class="meta">레시피 정보를 못 찾았어요.</p></div>`;
    const ra = (row && row.resultAmount) || 1, c = { buy: 0, ok: 0, wait: 0 };
    let total = 0, miss = 0, wait = 0;
    const body = rows.map(r => {
      const d = dataOf(r.id), a = d ? analyze(d, r.qty) : null;
      if (d === undefined) wait++;
      if (a && c[a.signal.kind] != null) c[a.signal.kind]++;
      if (r.depth === 0) { if (a && a.got) total += a.spend * (a.got < r.qty ? r.qty / a.got : 1); else if (d !== undefined) miss++; }
      return `<div class="mr d${r.depth}" data-mpeek="${r.id}" data-mq="${r.qty}" role="button" tabindex="0" title="누르면 🔍 미리 보기" data-jsm><span class="mn"><span class="mi" aria-hidden="true">${ico(r.id)}</span>${esc(nameOf(r.id))}${r.kids ? ' <small>🔨</small>' : ''}</span><span class="n">${gil(r.qty)}개</span><span class="n">${d === undefined ? '<span class="spin"></span>' : a && a.cur != null ? gil(a.cur) + '<small>길</small>' : '-'}</span><span class="c4">${d === undefined ? '' : sgPill(a)}</span></div>`;
    }).join('');
    return `<div class="card prod" data-rid="${f.rid}"><h3><span class="ic" aria-hidden="true">${ico(pid, true)}</span><span class="pn">${esc(name)}</span><button type="button" class="x2" data-fdel="${f.rid}" aria-label="즐겨찾기에서 빼기" title="즐겨찾기에서 빼기">✕</button></h3>
      <p class="meta">${row ? `${esc(row.job)} Lv${row.level} · ` : ''}${gil(f.times)}회${ra > 1 ? ` (${gil(f.times * ra)}개)` : ''} · 재료 ${rows.length}종 (1차·2차)${net != null ? ` · 지금 팔면 개당 <b class="${net >= 0 ? 'p' : 'm'}">${sgn(net)}길</b>` : ''}</p>
      <div class="pq"><label>만들 횟수 <input type="number" min="1" max="9999" value="${f.times}" data-ft="${f.rid}" aria-label="만들 횟수"> 회</label><span class="need cnts">🟢 ${c.buy} · 🟡 ${c.ok} · 🔴 ${c.wait}</span></div>
      <div class="ml">${body}</div>
      <div class="foot2"><span>재료 다 사면<small>1차 재료를 지금 매물로 · 싼 서버부터${miss ? ` · 매물 없는 재료 ${miss}개 빼고` : ''}${wait ? ' · 받는 중…' : ''}</small></span><b>${gil(total)}길</b></div>
      <div class="pbtns"><button type="button" class="btn2 ghost" data-fmats="${f.rid}">📦 재료를 개별 품목에도 담기</button><button type="button" class="btn2 ghost" data-craftq="${esc(name)}">⚒️ 제작 수익에서 보기</button></div></div>`;
  }
  function favMain() {
    const favs = A.track.fav.list(), top = vwHtml();
    const intro = '<p class="need" style="margin:0 0 12px">⭐ 즐겨찾은 완성품마다 들어가는 1차·2차 재료를 모아서, 재료마다 지금 살 때인지 · 다 사면 얼마인지 보여 줘요. 만들 횟수를 바꾸면 수량 · 비용이 같이 바뀌어요. 재료 줄을 누르면 미리 보기가 떠요.</p>';
    if (!favs.length) return { top, main: `<div class="card emp"><div class="e">⭐</div><h3>아직 즐겨찾은 완성품이 없어요</h3><p>위에서 완성품 이름으로 찾거나, ⚒️ 제작 수익 상세의 「☆ 즐겨찾기」를 누르면<br>여기서 재료마다 살 때인지 한 번에 보여 줘요.</p></div>` };
    if (!jt || !cds) {
      if (!jt && !jtErr) loadJt().catch(() => {}); if (!cds && !cdsErr) loadCraft().catch(() => {});
      const err = jtErr || cdsErr;
      return { top, main: err ? `<div class="card empty">레시피 정보를 못 받았어요.<br><small>${esc(err.message)}</small><br><button type="button" class="btn2" data-reload="1" style="margin-top:10px">다시 시도</button></div>` : '<div class="card loading"><span class="spin"></span>레시피 · 제작 시세 받는 중… (처음 한 번, 약 2.5MB)</div>' };
    }
    return { top, main: intro + `<div class="shops">${favs.map(favCard).join('')}</div>` };
  }
  const favIds = () => { if (!jt) return []; const s = new Set(); A.track.fav.list().forEach(f => (treeRows(f) || []).forEach(r => s.add(r.id))); return [...s]; };

  /* ---------- 🔍 미리 보기 ---------- */
  function peekHtml() {
    if (!peek) return '';
    const id = peek.id, d = dataOf(id), a = d ? analyze(d, peek.qty) : null, on = A.track.has(id), fr = finRow(id), favOn = fr && A.track.fav.has(fr.id % HQ_OFF);
    return `<div class="peek" id="mkt-peek"><div class="top2"><span class="tag2">🔍 미리 보기</span><h3><span class="ic" aria-hidden="true">${ico(id, true)}</span><span>${esc(peek.n || nameOf(id))}</span></h3><span style="margin-left:auto">${d === undefined || (liveBusy && !a) ? '<span class="spin"></span>' : sgPill(a)}</span></div>
      <p class="need" style="margin:6px 0 0">${esc(kindTxt(id))}${fr ? ` · ${esc(fr.job)} Lv${fr.level}` : ''} · ${d && d.live ? `⚡ ${hhmm(d.upd * 1000)}에 받은 매물` : d ? `${ago(d.upd)} 시세` : liveBusy ? '지금 시세 받는 중…' : '기록 없음'}</p>
      ${a ? `<div class="pg"><div><p class="need" style="margin:0;font-size:13px;color:var(--ink);font-weight:500">${esc(a.signal.text)}${a.signal.trend ? ` · ${esc(a.signal.trend)}` : ''}</p>
        <div class="facts" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><span>지금 최저</span><b>${gil(a.cur)}</b></div><div><span>보통 가격대</span><b>${a.p25 != null ? `${gil(a.p25)}~<wbr>${gil(a.p75)}` : '-'}</b></div></div>
        <p class="need" style="margin:6px 0 0">${a.got ? `${gil(peek.qty)}개 사면 <b style="color:var(--ink)">${gil(a.spend)}길</b> (개당 평균 ${gil(a.spend / a.got)}길${a.got < peek.qty ? ` · 지금 매물로는 ${gil(a.got)}개까지만` : ''})` : '지금 살 수 있는 매물이 없어요.'}</p></div>
        <div>${chart('peek', a)}</div></div>` : d === undefined || liveBusy ? '' : `<p class="need" style="margin:8px 0 0">시세 기록이 없어요. 지금 올라온 매물도 없을 수 있어요.</p>`}
      <div class="row3"><label>필요 수량 <input type="number" min="1" max="99999" value="${peek.qty}" data-pq="1" aria-label="필요 수량"> 개</label>
        ${on ? '<button type="button" class="btnp" data-pgo="1">✓ 담겨 있어요 · 보기</button>' : '<button type="button" class="btnp" data-padd="1">+ 트래킹에 담기</button>'}
        ${fr && isFinished(id) ? `<button type="button" class="star${favOn ? ' on' : ''}" data-pfav="${fr.id % HQ_OFF}">${favOn ? '★ 완성품 기준에 있어요' : '☆ 완성품 기준에도'}</button>` : ''}
        <button type="button" class="btn2 ghost" data-pclose="1">닫기</button></div></div>`;
  }
  function openPeek(id, qty, n) {
    peek = { id, qty: Math.max(1, Math.round(qty || 99)), n: n || nameOf(id) }; acOpen = false; qv = '';
    const i = host.querySelector('.tools input'); if (i) { i.value = ''; i.blur(); } syncX();
    // 미리 보기는 바로 지금 시세로 (원본처럼)
    if (!live[id]) refreshLive([id]); else draw();
    requestAnimationFrame(() => { const p = host && host.querySelector('#mkt-peek'); if (p && p.scrollIntoView) p.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); });
  }

  /* ---------- 🔍 찾기 ---------- */
  function hl(name, q) {
    const k = skey(q); if (!k || /^[ㄱ-ㅎ]+$/.test(k)) return esc(name);
    const map = []; let flat = '';
    for (let i = 0; i < name.length; i++) if (!/\s/.test(name[i])) { map.push(i); flat += name[i].toLowerCase(); }
    const at = flat.indexOf(k); if (at < 0) return esc(name);
    const s = map[at], e = map[at + k.length - 1] + 1;
    return esc(name.slice(0, s)) + '<mark>' + esc(name.slice(s, e)) + '</mark>' + esc(name.slice(e));
  }
  function searchMat(q) {
    const k = skey(q); if (!k || !idx) return [];
    const cho = /^[ㄱ-ㅎ]+$/.test(k), out = [];
    for (const o of idx) { const hay = cho ? o[3] : o[2], i = hay.indexOf(k); if (i < 0) continue; out.push([o, (hay === k ? 0 : i === 0 ? 1 : 2) + (more.has(o[0]) ? 0.5 : 0)]); }
    out.sort((a, b) => a[1] - b[1] || a[0][1].length - b[0][1].length || a[0][1].localeCompare(b[0][1], 'ko'));
    return out.slice(0, 12).map(x => ({ id: x[0][0], n: x[0][1] }));
  }
  function searchFav(q) {
    const k = skey(q); if (!k || !cds) return [];
    const cho = /^[ㄱ-ㅎ]+$/.test(k), seen = new Set(), out = [];
    for (const r of cds.rows) { if (seen.has(r.name)) continue; const hay = cho ? r._c : r._k, i = hay.indexOf(k); if (i < 0) continue; seen.add(r.name); out.push([r, hay === k ? 0 : i === 0 ? 1 : 2]); }
    out.sort((a, b) => a[1] - b[1] || a[0].name.length - b[0].name.length || a[0].name.localeCompare(b[0].name, 'ko'));
    return out.slice(0, 12).map(x => x[0]);
  }
  function acHtml() {
    if (!acOpen || !qv) return '';
    if (UI.view === 'fav') {
      if (!cds) return `<div class="ac"><div class="hint">${cdsErr ? '제작 시세표를 못 받았어요 · ' + esc(cdsErr.message) : '<span class="spin"></span>완성품 목록 받는 중… (처음 한 번)'}</div></div>`;
      if (!acList.length) return `<div class="ac"><div class="hint">「${esc(qv)}」 이름으로 만들 수 있는 레시피가 없어요.</div></div>`;
      return `<div class="ac" role="listbox">${acList.map((r, i) => { const on = A.track.fav.has(r.id % HQ_OFF); return `<div class="acr${i === acHi ? ' hi' : ''}" role="option" aria-selected="${i === acHi}" data-favadd="${r.id % HQ_OFF}"><span class="ic" aria-hidden="true">${ico(r.item)}</span><span><b>${hl(r.name, qv)}</b><small>${esc(r.job)} Lv${r.level}${r.cat ? ' · ' + esc(r.cat) : ''}</small></span><span class="em${on ? ' in' : ' fv'}">${on ? '⭐ 담김' : '☆ 즐겨찾기'}</span></div>`; }).join('')}<div class="hint">↑↓ 로 고르고 Enter · 초성으로도 찾아요</div></div>`;
    }
    if (!idx) return `<div class="ac"><div class="hint">${namesErr ? '템 이름 목록을 못 받았어요 · ' + esc(namesErr.message) : '<span class="spin"></span>템 이름 목록 받는 중… (처음 한 번)'}</div></div>`;
    if (!acList.length) return `<div class="ac"><div class="hint">「${esc(qv)}」 이름의 거래 가능한 템이 없어요.</div></div>`;
    return `<div class="ac" role="listbox">${acList.map((o, i) => {
      const on = A.track.has(o.id), fr = finRow(o.id), fin = isFinished(o.id), fav = fin && A.track.fav.has(fr.id % HQ_OFF);
      const sub = `${kindTxt(o.id)}${fr ? ` · ${fr.job} Lv${fr.level}` : ''}${more.has(o.id) ? ' · ⚡ 누르면 지금 시세로 봐요' : ''}`;
      const em = on ? '<span class="em in">✓ 담김</span>' : fin ? (fav ? '<span class="em in">⭐ 완성품 기준</span>' : `<button type="button" class="em fv" data-acfav="${fr.id % HQ_OFF}" data-acn="${esc(fr.name)}" data-aci="${o.id}">⭐ 완성품으로</button>`) : '<span class="em">+ 담기</span>';
      return `<div class="acr${i === acHi ? ' hi' : ''}" role="option" aria-selected="${i === acHi}" data-peek="${o.id}"><span class="ic" aria-hidden="true">${ico(o.id)}</span><span><b>${hl(o.n, qv)}</b><small>${esc(sub)}</small></span>${em}</div>`;
    }).join('')}<div class="hint">누르면 담기 전에 🔍 미리 보기부터 · ↑↓ Enter · 초성(ㅎㅊㅈㄱ)으로도 찾아요</div></div>`;
  }
  function runSearch() { acList = UI.view === 'fav' ? searchFav(qv) : searchMat(qv); acHi = 0; drawAc(); }
  function drawAc() { const w = host && host.querySelector('.tools .acw'); if (w) w.innerHTML = acHtml(); }
  function syncX() { const x = host && host.querySelector('.tools [data-qx]'); if (x) x.style.display = qv ? '' : 'none'; }
  function toolsHtml() {
    const mat = UI.view === 'mat';
    return `<label class="q"><span aria-hidden="true">🔍</span><input type="search" autocomplete="off" enterkeyhint="search" placeholder="${mat ? '아무 아이템이나 이름 · 초성으로 찾아서 추가 (재료 · 완성품 · 교환템 다 돼요)' : '즐겨찾는 완성품 이름으로 추가 (예: 크림 수프) · ⚒️ 제작 수익 상세의 ☆로도 담겨요'}" aria-label="${mat ? '트래킹할 템 찾기' : '즐겨찾을 완성품 찾기'}"><button type="button" data-qx="1" aria-label="지우기" style="display:none">✕</button></label>
      <button type="button" class="btn2" data-tlive="1">⚡ 지금 시세로 다시 받기</button><span class="need t-live"></span><div class="acw"></div>`;
  }

  /* ---------- 화면 ---------- */
  // 📦 개별 품목 | ⭐ 완성품 기준: 어두운 알약이 옆으로 미끄러져 감
  let vwFrom = null;
  function placeVi(root) {
    const vi = root.querySelector('.vw .vi'), on = root.querySelector('.vw .on'); if (!vi || !on) return;
    const put = a => { vi.style.transform = `translateX(${a[0]}px)`; vi.style.width = a[1] + 'px'; }, to = [on.offsetLeft, on.offsetWidth];
    if (vwFrom && !RM) { vi.style.transition = 'none'; put(vwFrom); void vi.offsetWidth; vi.style.transition = ''; requestAnimationFrame(() => put(to)); } else put(to);
    vwFrom = null;
  }
  function draw() {
    if (!host || !host.isConnected || !CR || !A.meta()) return;
    let root = host.querySelector(':scope>.mkt');
    if (!root || root.dataset.view !== UI.view) {
      host.innerHTML = `<div class="mkc mkt" data-view="${UI.view}"><div class="t-top"></div><div class="card tools">${toolsHtml()}</div><div class="t-peek"></div><div class="t-main"></div><div class="shade" data-close="1"></div></div>`;
      root = host.firstElementChild; acOpen = false; qv = '';
    }
    const ids = UI.view === 'mat' ? A.track.list().map(t => t.id) : favIds();
    // 매시간 기록이 없는 템은 처음 볼 때 한 번 바로 받아 옴
    const need = ids.concat(peek ? [peek.id] : []).filter(id => { const sh = shardD[id % SHARDS]; return (sh || shardE[id % SHARDS]) && noRecord(id) && !live[id] && !liveTried.has(id); });
    if (need.length && !liveBusy) { need.forEach(id => liveTried.add(id)); setTimeout(() => refreshLive(need), 0); }
    const V = UI.view === 'mat' ? matMain() : favMain();
    const oldDet = root.querySelector('.det'), scroll = oldDet && !anim.det ? oldDet.scrollTop : 0;
    root.querySelector('.t-top').innerHTML = V.top;
    placeVi(root);
    const lb = root.querySelector('[data-tlive]'); lb.disabled = liveBusy || !ids.length; lb.innerHTML = liveBusy ? '<span class="spin"></span>받는 중…' : '⚡ 지금 시세로 다시 받기';
    lb.style.display = ids.length ? '' : 'none'; root.querySelector('.t-live').innerHTML = ids.length ? liveLine(ids) : '';
    root.querySelector('.t-peek').innerHTML = peekHtml();
    root.querySelector('.t-main').innerHTML = V.main;
    const det = root.querySelector('.det'); if (det && scroll) det.scrollTop = scroll;
    const sh = root.querySelector('.shade'); sh.classList.toggle('on', UI.view === 'mat' && sheet && !anim.sheet);
    if (!RM && anim.det && det) det.classList.add('swap');
    if (!RM && anim.list) { const l = root.querySelector('.list'); if (l) l.classList.add('swap'); }
    if (anim.sheet) requestAnimationFrame(() => requestAnimationFrame(() => { const d2 = root.querySelector('.det'); if (d2) d2.classList.add('open'); sh.classList.add('on'); }));
    anim = {};
    syncX(); drawAc();
    fitCharts();
  }

  /* ---------- 이벤트 ---------- */
  const clampQ = (v, hi) => Math.max(1, Math.min(hi || 99999, Math.round(+v) || 1));
  function pickSel(id) { const was = sel; sel = id; const wasSheet = sheet; sheet = matchMedia('(max-width:960px)').matches; anim.det = was !== sel || (sheet && !wasSheet); anim.sheet = sheet && !wasSheet; draw(); const d = host.querySelector('.det'); if (d) d.scrollTop = 0; }
  let qT = 0, enterAfter = false;
  function enter() {
    clearTimeout(qT); if (!qv) return;
    runSearch(); const o = acList[acHi] || acList[0]; if (!o) return;
    if (UI.view === 'fav') { A.track.fav.toggle({ rid: o.id % HQ_OFF, item: o.item, n: o.name }, true); A.toast('⭐ 완성품 기준에 담았어요'); acOpen = false; qv = ''; const i = host.querySelector('.tools input'); if (i) i.value = ''; draw(); }
    else if (A.track.has(o.id)) { acOpen = false; UI.f = 'all'; pickSel(o.id); } else openPeek(o.id, 99, o.n);
  }
  function bind() {
    host.addEventListener('click', e => {
      const t = e.target;
      const vw = t.closest('[data-vw]'); if (vw) { if (UI.view !== vw.dataset.vw) { { const nb = host.querySelector(`.vw [data-vw="${vw.dataset.vw}"]`), vi = host.querySelector('.vw .vi'); vwFrom = null; if (nb && vi) { vwFrom = [nb.offsetLeft, nb.offsetWidth]; vi.style.transform = `translateX(${vwFrom[0]}px)`; vi.style.width = vwFrom[1] + 'px'; host.querySelectorAll('.vw button').forEach(x => x.classList.toggle('on', x === nb)); } } UI.view = vw.dataset.vw; saveUi(); sheet = false; const vi0 = host.querySelector('.vw .vi'), go = () => { if (vi0 && vi0.isConnected && vwFrom) { const r = vi0.getBoundingClientRect(), pr = vi0.parentNode.getBoundingClientRect(); vwFrom = [r.left - pr.left, r.width]; } draw(); }; go(); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); } return; }
      const cq = t.closest('[data-craftq]'); if (cq) { A.go('craft', { q: cq.dataset.craftq }); return; }
      const af = t.closest('[data-acfav]'); if (af) { e.stopPropagation(); A.track.fav.toggle({ rid: +af.dataset.acfav, item: +af.dataset.aci, n: af.dataset.acn }, true); A.toast('⭐ 완성품 기준에 담았어요'); drawAc(); draw(); return; }
      const fa = t.closest('[data-favadd]'); if (fa) { const r = acList.find(x => x.id % HQ_OFF === +fa.dataset.favadd); A.track.fav.toggle({ rid: +fa.dataset.favadd, item: r && r.item, n: r && r.name }, true); A.toast(A.track.fav.has(+fa.dataset.favadd) ? '⭐ 완성품 기준에 담았어요' : '즐겨찾기에서 뺐어요'); acOpen = false; qv = ''; const i = host.querySelector('.tools input'); if (i) i.value = ''; draw(); return; }
      const pk = t.closest('[data-peek]'); if (pk) { const id = +pk.dataset.peek; if (A.track.has(id)) { acOpen = false; qv = ''; const i = host.querySelector('.tools input'); if (i) i.value = ''; UI.f = 'all'; pickSel(id); } else openPeek(id, 99, nameOf(id)); return; }
      const mp = t.closest('[data-mpeek]'); if (mp) { openPeek(+mp.dataset.mpeek, +mp.dataset.mq); return; }
      if (t.closest('[data-padd]') && peek) { const inp = host.querySelector('[data-pq]'); const q = inp ? clampQ(inp.value) : peek.qty, id = peek.id; A.track.add({ id, n: peek.n, qty: q, from: UI.view === 'fav' ? '⭐ 완성품 기준' : '' }, true); A.toast(`담았어요 · ${peek.n}`); peek = null; UI.view = 'mat'; UI.f = 'all'; saveUi(); sel = id; draw(); return; }
      if (t.closest('[data-pgo]') && peek) { const id = peek.id; peek = null; UI.view = 'mat'; UI.f = 'all'; saveUi(); pickSel(id); return; }
      const pf = t.closest('[data-pfav]'); if (pf && peek) { A.track.fav.toggle({ rid: +pf.dataset.pfav, item: peek.id, n: peek.n }, true); A.toast(A.track.fav.has(+pf.dataset.pfav) ? '⭐ 완성품 기준에 담았어요' : '즐겨찾기에서 뺐어요'); draw(); return; }
      if (t.closest('[data-pclose]')) { peek = null; draw(); return; }
      const rc = t.closest('[data-rec]'); if (rc) { A.track.add({ id: +rc.dataset.rec, n: rc.dataset.recn, qty: 99, from: '' }, true); A.toast(`담았어요 · ${rc.dataset.recn}`); sel = +rc.dataset.rec; draw(); return; }
      const sr = t.closest('[data-sel]'); if (sr && !t.closest('button')) { pickSel(+sr.dataset.sel); return; }
      if (t.closest('[data-close]')) { sheet = false; const d = host.querySelector('.det'), s = host.querySelector('.shade'); if (d) d.classList.remove('open'); if (s) s.classList.remove('on'); return; }
      const tf = t.closest('[data-tf]'); if (tf) { anim.list = true; UI.f = tf.dataset.tf; saveUi(); draw(); return; }
      const ts = t.closest('[data-ts] [data-v]'); if (ts) { anim.list = true; UI.sort = ts.dataset.v; saveUi(); draw(); return; }
      const rm = t.closest('[data-trm]'); if (rm) { const id = +rm.dataset.trm, o = A.track.list().find(x => x.id === id); A.track.remove(id); A.toast(`뺐어요${o && o.n ? ' · ' + o.n : ''}`); if (sel === id) { sel = null; sheet = false; } draw(); return; }
      const tp = t.closest('[data-ttop]'); if (tp) { const id = +tp.dataset.ttop, l = A.track.list(), i = l.findIndex(x => x.id === id); if (i > 0) { l.unshift(l.splice(i, 1)[0]); A.track.save(l); } UI.sort = 'added'; saveUi(); anim.list = true; A.toast('맨 위로 올렸어요 · 담은 순으로 보여요'); draw(); return; }
      if (t.closest('[data-tlive]')) { refreshLive(UI.view === 'mat' ? A.track.list().map(x => x.id) : favIds()); return; }
      const l1 = t.closest('[data-tlive1]'); if (l1) { refreshLive([+l1.dataset.tlive1]); return; }
      const fd = t.closest('[data-fdel]'); if (fd) { const f = A.track.fav.list().find(x => x.rid === +fd.dataset.fdel); A.track.fav.toggle({ rid: +fd.dataset.fdel }, true); A.toast(`즐겨찾기에서 뺐어요${f && f.n ? ' · ' + f.n : ''}`); draw(); return; }
      const fm = t.closest('[data-fmats]'); if (fm) {
        const f = A.track.fav.list().find(x => x.rid === +fm.dataset.fmats), rows = f ? (treeRows(f) || []).filter(r => r.depth === 0) : [], pname = f ? (byRid.get(f.rid) || {}).name || f.n : '';
        let n = 0; rows.forEach(r => { if (A.track.add({ id: r.id, n: nameOf(r.id), qty: r.qty, from: '⭐ ' + pname }, true)) n++; });
        A.toast(n ? `1차 재료 ${n}개를 개별 품목에 담았어요${rows.length - n ? ` · ${rows.length - n}개는 이미 있어요` : ''}` : '1차 재료가 다 이미 담겨 있어요'); draw(); return;
      }
      if (t.closest('[data-qx]')) { qv = ''; acOpen = false; const i = host.querySelector('.tools input'); if (i) { i.value = ''; i.focus(); } syncX(); drawAc(); return; }
      if (t.closest('[data-reload]')) { jtErr = null; cdsErr = null; draw(); }
    });
    host.addEventListener('keydown', e => {
      if (e.target.matches('.tools input')) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!acList.length) return; e.preventDefault(); acOpen = true; acHi = (acHi + (e.key === 'ArrowDown' ? 1 : -1) + acList.length) % acList.length; drawAc(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (e.isComposing || e.keyCode === 229) { enterAfter = true; return; } enter(); }
        else if (e.key === 'Escape') { acOpen = false; drawAc(); }
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-sel],[data-mpeek]')) { e.preventDefault(); e.target.click(); }
      if (e.key === 'Escape' && sheet) { sheet = false; draw(); }
    });
    host.addEventListener('compositionend', e => { if (enterAfter && e.target.matches('.tools input')) { enterAfter = false; setTimeout(() => { qv = e.target.value.trim(); enter(); }, 0); } });
    host.addEventListener('input', e => {
      if (!e.target.matches('.tools input')) return;
      qv = e.target.value.trim(); acOpen = true; syncX();
      const ready = UI.view === 'fav' ? cds : idx;
      if (!ready) { drawAc(); (UI.view === 'fav' ? loadCraft() : loadNames()).then(runSearch, drawAc); return; }
      clearTimeout(qT); qT = setTimeout(runSearch, 90);
    });
    host.addEventListener('focusin', e => { if (e.target.matches('.tools input')) { loadNames().catch(() => {}); loadCraft().then(drawAc, () => {}); loadJt().catch(() => {}); if (qv) { acOpen = true; drawAc(); } } });
    host.addEventListener('change', e => {
      const q = e.target.closest('[data-tq]'); if (q) { const l = A.track.list(), o = l.find(x => x.id === +q.dataset.tq); if (o) { o.qty = clampQ(q.value); A.track.save(l); } draw(); return; }
      const ft = e.target.closest('[data-ft]'); if (ft) { const l = A.track.fav.list(), o = l.find(x => x.rid === +ft.dataset.ft); if (o) { o.times = clampQ(ft.value, 9999); A.track.fav.save(l); } draw(); return; }
      const pq = e.target.closest('[data-pq]'); if (pq && peek) { peek.qty = clampQ(pq.value); draw(); }
    });
  }
  // 다른 탭에서 담거나 뺐을 때 (이 화면이 떠 있으면) 다시 그림
  addEventListener('jam:mkt-track', () => { if (host && host.isConnected) soon(); });
  document.addEventListener('click', e => { if (acOpen && host && host.isConnected && !e.target.closest('.mkt .tools')) { acOpen = false; drawAc(); } });

  function mount(el, api) {
    A = api;
    if (host !== el) { host = el; bind(); }
    const p = A.pending && A.pending('track');
    if (p) { if (p.view) UI.view = p.view; if (p.sel) { UI.view = 'mat'; UI.f = 'all'; sel = +p.sel; } saveUi(); }
    if (!CR) host.innerHTML = '<div class="card msg">트래킹 화면 준비 중…</div>';
    A.mod('craft').then(M => {
      CR = window.JamMarketCraft || M; if (CR.css) CR.css(); addCss(); // 제작 화면 틀 CSS 뒤에 붙여야 덮어씀
      draw();
      loadNames().catch(() => {});
      if (UI.view === 'fav' || A.track.fav.list().length) { loadCraft().catch(() => {}); }
    }, e => { host.innerHTML = `<div class="card msg">화면 코드를 못 받았어요.<br><small>${esc(e.message)}</small></div>`; });
    if (A.icons && !A.iconsReady()) A.icons().then(() => draw());
  }
  // 🛒 장바구니가 같이 쓰는 것: 재료 기록(data: undefined = 받는 중) · 판단(analyze) · ⚡ 지금 시세(refreshLive)
  window.JamMarketTrack = { mount, use(api) { if (!A) A = api; }, data: id => A ? dataOf(+id) : undefined, analyze, refreshLive, SIG,
    liveState: () => ({ busy: liveBusy, msg: liveMsg }), liveOf: id => live[id] || null,
    ready: ids => Promise.all(ids.map(id => shard(+id).catch(() => null))) };
})();
