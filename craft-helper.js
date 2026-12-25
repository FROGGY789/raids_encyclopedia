/* craft-helper.js — 🔨 제작 도우미 (채집 도우미 화면 맨 위 전환 「채집 도우미 | 제작 도우미」의 오른쪽)
 *
 *   window.JamCraftHelp.mount(el, { item }) · unmount() · ask(item) — gath.js 가 처음 고를 때만 이 파일을 받아 부름
 *   만들 물건을 리스트에 넣으면 재료를 끝까지 풀어서 상점 · 장터 · 구하기 · 직접 만들기 중에 고르고, 한 곳씩 지도로 안내함
 *   자료: data/craftall/ (tools/craftall-build.js) — 처음엔 이름 색인(index.json)만, 물건을 넣으면 그 물건과 재료 조각(p-· m-)만
 *   장터 값: 제작수첩(book-craft.js)과 같은 방법 — 최근 거래 평균(중앙값 3배 넘는 값 빼고), 없으면 지금 매물 평균 · 10분 동안 다시 안 받음
 *   저장: 이 브라우저(jamkeon.craft.help) + 권한 gath.craftsync 가 「쓰기」면 계정(/api/craftlist · 리스트마다 나중에 고친 것이 이김)
 *   지도 확대 · 옮기기는 book.js 의 JamMapZoom 을 같이 씀 (지도를 처음 열 때 받음) · 알람은 채집 도우미와 같은 엔진
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const DATA = './data/craftall/', KEY = 'jamkeon.craft.help', MAXL = 20, MAXI = 60, MAXN = 9999;
  const ICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };
  const MAPURL = m => 'https://v2.xivapi.com/api/asset/map/' + m;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Math.round(n).toLocaleString('ko-KR');
  const RMQ = matchMedia('(prefers-reduced-motion: reduce)'), RM = () => RMQ.matches;
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; if (c < 0 || c > 11171) return w + b; const k = c % 28; return w + (k === 0 || (b === '로' && k === 8) ? b : a); };
  const WAYS = ['shop', 'mkt', 'get', 'craft'], WN = { shop: '상점에서 사기', mkt: '장터에서 사기', get: '구하기', craft: '직접 만들기' }, WS = { shop: '상점', mkt: '장터', get: '구하기', craft: '만들기' };

  const css = `
.jch{--ink:#221d3d;--sub:#6b6585;--mute:#8a84a3;--line:#e7e3f3;--ln2:#f1eef8;--pri:#6d4fe0;--pri2:#5a3fd0;--ac2:#efedff;--acl:#d6cffc;--ok:#16a36a;--ok2:#0e7f52;--okb:#effaf4;--card:#fff;--soft:#f4f2fa;--time:#c93a70;--timeb:#fdeaf1;--trk:#e9e5f4;--ring:#c8c1e0;--fr:#0b655a;--pin:#221d3d;
--c-shop:#b06a00;--c-mkt:#2f6fc4;--c-get:#1c8a55;--c-craft:#6d4fe0;--b-shop:#fff3df;--b-mkt:#e6f0fc;--b-get:#e3f6ec;--b-craft:#efedff;--e:cubic-bezier(.3,.8,.3,1);
color:var(--ink);max-width:1712px;margin:0 auto;padding:16px 36px 130px;font:500 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all}
.jch *{box-sizing:border-box}.jch [hidden]{display:none!important}.jch button,.jch input{font:inherit;color:inherit}.jch button{cursor:pointer}
.jch button:focus-visible,.jch input:focus-visible,.jch [tabindex]:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jch h1,.jch h2,.jch h3,.jch p,.jch ol,.jch ul{margin:0;padding:0}.jch ol,.jch ul{list-style:none}
.jch .n{font-variant-numeric:tabular-nums}
.jch .top{display:flex;align-items:flex-end;gap:14px 24px;flex-wrap:wrap;margin-bottom:18px}
.jch h1{font:700 44px/1.05 'Gowun Batang',serif;letter-spacing:-.04em;white-space:nowrap}
.jch .note{font-size:12.5px;color:var(--sub);white-space:nowrap;margin-left:auto;display:flex;align-items:center;gap:4px 14px;flex-wrap:wrap;justify-content:flex-end}
.jch .note button{border:0;background:none;padding:0;color:var(--pri2);font-weight:700;text-decoration:underline;text-underline-offset:3px}
.jch .lts{display:flex;gap:4px;flex-wrap:wrap;min-width:0}
.jch .lt{border:0;background:none;height:36px;line-height:36px;padding:.5px 14px 0;border-radius:11px;font-size:14px;font-weight:700;color:var(--sub);white-space:nowrap;display:inline-flex;align-items:center;gap:2px;transition:background .18s,color .18s}
.jch .lt.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px #221d3d1c;padding-right:4px}.jch .lt.on>button:first-child{border:0;background:none;padding:0;height:36px;line-height:36px;font-weight:700}.jch .lt.nw{color:var(--pri2)}
.jch .lt input{width:150px;height:28px;line-height:28px;border:0;border-bottom:2px solid var(--pri);border-radius:0;background:none;outline:0;padding:0;font-weight:700;margin-right:8px}
.jch .dots{border:0;background:none;width:28px;height:28px;padding:0;border-radius:8px;display:grid;place-items:center;color:var(--mute)}.jch .dots svg{width:16px;height:16px;fill:currentColor;display:block}
.jch .lw{position:relative;display:inline-flex}.jch .lm{position:absolute;z-index:45;left:0;top:calc(100% + 6px);padding:6px;border-radius:13px;background:var(--card);border:1px solid var(--line);box-shadow:0 24px 50px -20px #2a2a6a66;animation:jchPop .16s ease-out}
.jch .lm button{display:block;width:100%;border:0;background:none;text-align:left;height:36px;line-height:36px;padding:.5px 14px 0;border-radius:9px;font-weight:650;white-space:nowrap}.jch .lm .del{color:var(--time)}
.jch .card{background:var(--card);border:1px solid var(--line);border-radius:18px;box-shadow:0 18px 44px -34px #2a2a6a88}
.jch .ic{width:32px;height:32px;border-radius:7px;display:block;flex:none;background:var(--soft)}.jch .ic.s{width:24px;height:24px;border-radius:6px}
.jch .btn{border:0;height:44px;line-height:44px;padding:.5px 20px 0;border-radius:13px;background:var(--pri);color:#fff;font-size:15px;font-weight:750;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:background .18s,transform .12s}.jch .btn:active{transform:scale(.98)}.jch .btn.g{background:var(--soft);color:var(--ink)}
.jch .btn:disabled{opacity:.45;cursor:default}
.jch .tag{display:inline-flex;align-items:center;justify-content:center;height:24px;line-height:24px;padding:1px 10px 0;border-radius:999px;font-size:12.5px;font-weight:700;white-space:nowrap;flex:none;border:0}.jch .tag.t{background:var(--timeb);color:var(--time)}.jch .tag.ok{background:var(--okb);color:var(--ok2)}.jch .tag.al{background:var(--soft);color:var(--ink);gap:5px}.jch .tag.al.on{background:var(--ac2);color:var(--pri2)}
.jch .ck{width:28px;height:28px;border-radius:9px;border:1.5px solid var(--ring);background:var(--card);padding:0;flex:none;position:relative;transition:background .18s,border-color .18s}.jch .ck::after{content:'';position:absolute;inset:-1.5px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6.6 12.3l3.7 3.9 7.1-8.1' fill='none' stroke='%23fff' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% no-repeat;transform:scale(.4);opacity:0;transition:transform .22s var(--e),opacity .15s}.jch .ck.on{background:var(--ok);border-color:var(--ok)}.jch .ck.on::after{transform:none;opacity:1}
.jch .stk{background:linear-gradient(currentColor,currentColor) no-repeat left 0 top 54%/0% 1.5px;transition:background-size .35s ease,color .3s}.jch .dn .stk{background-size:100% 1.5px;color:var(--mute)}
.jch .stp{display:inline-flex;align-items:center;height:32px;border:1px solid var(--line);border-radius:10px;background:var(--card);flex:none}.jch .stp button{border:0;background:none;width:30px;height:30px;line-height:28px;padding:0;font-size:17px;font-weight:600;color:var(--sub)}.jch .stp input{width:40px;height:30px;line-height:30px;border:0;background:none;text-align:center;padding:.5px 0 0;font-weight:750;font-variant-numeric:tabular-nums;outline-offset:-2px}
.jch .sb{position:relative;display:flex;align-items:center;gap:9px;height:44px;padding:0 14px;border-radius:13px;border:1.5px solid var(--line);background:var(--card);transition:border-color .18s,box-shadow .18s}.jch .sb:focus-within{border-color:var(--pri);box-shadow:0 0 0 4px #6d4fe018}.jch .sb>svg{width:18px;height:18px;flex:none;fill:none;stroke:var(--mute);stroke-width:2;stroke-linecap:round}.jch .sb input{flex:1;min-width:0;border:0;outline:0!important;background:none;height:40px;font-size:15px;padding:0}.jch .sb input::placeholder{color:var(--mute)}.jch .sb input::-webkit-search-cancel-button{display:none}
.jch .sr{position:absolute;z-index:40;left:-1px;right:-1px;top:calc(100% + 6px);min-width:280px;max-height:min(420px,60vh);overflow:auto;padding:6px;border-radius:14px;background:var(--card);border:1px solid var(--line);box-shadow:0 24px 50px -20px #2a2a6a66;animation:jchPop .16s ease-out}.jch .sr button{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border:0;background:none;border-radius:9px;text-align:left}.jch .sr button.on{background:var(--ac2)}.jch .sr b{flex:1;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jch .sr span{font-size:12px;color:var(--sub);white-space:nowrap}.jch .sr p{padding:8px;font-size:12.5px;color:var(--sub)}
@keyframes jchPop{from{opacity:0;transform:translateY(-4px)}}
.jch .x{border:0;background:none;width:28px;height:28px;padding:0;border-radius:8px;color:var(--mute);position:relative;flex:none}.jch .x::before,.jch .x::after{content:'';position:absolute;left:8px;right:8px;top:13px;height:2px;border-radius:2px;background:currentColor;transform:rotate(45deg)}.jch .x::after{transform:rotate(-45deg)}
.jch .toast{position:fixed;left:50%;bottom:104px;transform:translate(-50%,16px);z-index:99;max-width:calc(100vw - 32px);padding:11px 18px 10px;border-radius:13px;background:#221d3d;color:#fff;font-size:13.5px;font-weight:650;opacity:0;pointer-events:none;transition:opacity .2s,transform .28s var(--e);display:flex;gap:14px;align-items:center}.jch .toast.on{opacity:1;transform:translate(-50%,0)}.jch .toast button{border:0;background:none;color:#cbbfff;font-weight:750;padding:0;white-space:nowrap}.jch .toast.on button{pointer-events:auto}
.jch .ask{display:flex;align-items:center;gap:14px 18px;flex-wrap:wrap;padding:16px 18px;margin-bottom:18px;border-color:var(--pri);box-shadow:0 0 0 4px #6d4fe018;animation:jchPop .24s ease-out}.jch .ask .ic{width:48px;height:48px;border-radius:11px}.jch .ask .tx{flex:1 1 240px;min-width:0}.jch .ask h2{font-size:17px;line-height:25px}.jch .ask p{color:var(--sub);font-size:13.5px}.jch .ask .ac{display:flex;gap:8px;flex-wrap:wrap}
/* 고르기 */
.jch .g{display:grid;grid-template-columns:340px minmax(0,1fr);gap:20px;align-items:start}
.jch .mk{padding:18px;position:sticky;top:64px;max-height:calc(100vh - 84px);display:flex;flex-direction:column;z-index:8}.jch .mk h2,.jch .ch h2{font-size:18px;line-height:26px;white-space:nowrap;font-weight:750}.jch .mk h2{margin-bottom:12px}
.jch .its{margin:12px -6px 0;overflow:auto;scrollbar-width:thin;flex:1;min-height:0}.jch .its li{display:grid;grid-template-columns:40px minmax(0,1fr) 28px;gap:2px 11px;align-items:center;padding:10px 6px}.jch .its .ic{width:40px;height:40px;grid-row:span 2}.jch .its b{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jch .its .lo{grid-column:2/-1;display:flex;align-items:center;justify-content:space-between;color:var(--sub);font-size:12.5px;white-space:nowrap}.jch .its .nd{grid-column:2/-1;font-size:12.5px;line-height:18px;color:var(--c-shop)}.jch .its .em{display:block;color:var(--sub);padding:18px 6px}
.jch .ch{display:flex;align-items:baseline;gap:12px;margin:4px 4px 12px;white-space:nowrap}.jch .ch span{color:var(--sub);font-size:13px}
.jch .stg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:24px}
.jch .sc{text-align:left;padding:18px 20px 16px;border-radius:18px;border:1.5px solid var(--line);background:var(--card);position:relative;transition:border-color .18s,box-shadow .18s,background .18s;min-width:0}.jch .sc h3{font-size:15.5px;line-height:22px;color:var(--sub);font-weight:750;white-space:nowrap}.jch .sc .big{display:block;font-size:30px;line-height:40px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;white-space:nowrap}.jch .sc .big small{font-size:16px;margin-left:2px}.jch .sc .big.q{font-size:18px;color:var(--sub)}.jch .sc p{font-size:13.5px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jch .sc.on{border-color:var(--pri);box-shadow:0 0 0 4px #6d4fe018}.jch .sc.on h3{color:var(--pri2)}.jch .sc i{position:absolute;right:16px;top:18px;width:22px;height:22px;border-radius:50%;border:2px solid var(--ring);transition:border .18s}.jch .sc.on i{border:7px solid var(--pri)}
.jch .mt{display:flow-root;padding:0 8px 10px;clip-path:inset(0 round 17px)}.jch .hd,.jch .r{display:grid;grid-template-columns:minmax(300px,1.6fr) repeat(4,minmax(0,1fr));gap:6px;align-items:stretch}
.jch .hd{position:sticky;top:0;z-index:6;background:var(--card);padding:62px 0 8px;margin-top:-46px;border-bottom:1px solid var(--line)}.jch .hd span{font-size:13px;font-weight:750;color:var(--sub);text-align:center;white-space:nowrap}.jch .hd span:first-child{display:flex;justify-content:space-between;padding:0 10px}
.jch .r{padding:4px 0}.jch .r+.r{border-top:1px solid var(--ln2)}.jch .nm{display:flex;align-items:center;gap:11px;min-width:0;padding:4px 10px;white-space:nowrap}.jch .nm b{font-size:14.5px;font-weight:700;overflow:hidden;text-overflow:ellipsis}.jch .nm>span{color:var(--sub);font-weight:700}.jch .nm>em{font-style:normal;font-size:12.5px;color:var(--ok2);font-weight:700}
.jch .hv{margin-left:auto;display:flex;align-items:center;gap:6px;flex:none}.jch .hv span{display:none;font-size:12px;color:var(--sub)}.jch .hv input{width:52px;height:30px;line-height:30px;padding:.5px 0 0;text-align:center;border:1px solid var(--line);border-radius:9px;background:var(--card);font-weight:700;font-variant-numeric:tabular-nums}.jch .hv input::placeholder{color:var(--ring)}
.jch .ce{border:1.5px solid transparent;background:none;border-radius:11px;min-height:46px;padding:4px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;color:var(--sub);transition:background .16s,border-color .16s,color .16s}.jch .ce b{font-size:14px;line-height:19px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jch .ce em{font-style:normal;font-size:12px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.jch .ce .tm{color:var(--time)}.jch .ce .fr{color:var(--fr)}.jch .ce i{font-style:normal}.jch .smx{display:none}
.jch .ce.on{background:var(--wb);border-color:var(--w);color:var(--ink)}.jch .ce.on b{font-weight:800;color:var(--w)}.jch .ce.on.uk{background:var(--soft);border-color:var(--ring)}.jch .ce.on.uk b{color:var(--sub)}.jch .ce:disabled{cursor:default;color:var(--ring)}.jch .ce.uk:disabled{color:var(--sub)}
.jch .w-shop{--w:var(--c-shop);--wb:var(--b-shop)}.jch .w-mkt{--w:var(--c-mkt);--wb:var(--b-mkt)}.jch .w-get{--w:var(--c-get);--wb:var(--b-get)}.jch .w-craft{--w:var(--c-craft);--wb:var(--b-craft)}
.jch .hok{grid-column:2/-1;display:flex;align-items:center;justify-content:center;border-radius:11px;background:var(--okb);color:var(--ok2);font-weight:700;min-height:46px}
.jch .sec{padding:18px 12px 8px;font-size:13.5px;font-weight:750;color:var(--sub)}
.jch .dock{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:26px;padding:10px 10px 10px 24px;border-radius:20px;background:var(--card);border:1px solid var(--line);box-shadow:0 24px 50px -18px #2a2a6a80;white-space:nowrap}.jch .dock b{font-size:19px;font-weight:800;font-variant-numeric:tabular-nums}.jch .dock b small{font-size:14px;margin-left:1px}.jch .dock span.k{color:var(--sub);font-size:14px}.jch .dock .btn{height:48px;line-height:48px;padding:.5px 28px 0;font-size:16px}
.jch .emp{padding:44px 20px;text-align:center;color:var(--sub)}.jch .emp b{display:block;color:var(--ink);font-size:16px;line-height:24px;margin-bottom:4px}.jch .emp .btn{margin-top:14px}
/* 다녀오기 */
.jch .lnw{overflow-x:auto;scrollbar-width:none;margin-bottom:14px;padding:16px 12px 12px}.jch .ln{display:flex;min-width:max-content}.jch .sn{flex:1 1 0;min-width:118px;border:0;background:none;padding:0 4px;display:flex;flex-direction:column;align-items:center;position:relative;color:var(--sub)}.jch .sn::before{content:'';position:absolute;top:16px;left:-50%;width:100%;height:4px;background:var(--trk);transition:background .3s}.jch .sn:first-child::before{display:none}.jch .sn i{position:relative;z-index:1;width:36px;height:36px;line-height:31.6px;border-radius:50%;background:var(--card);border:2px solid var(--ring);font-style:normal;font-weight:800;font-size:14.5px;transition:background .25s,border-color .25s,color .25s,box-shadow .25s}.jch .sn b{margin-top:8px;font-size:13px;line-height:18px;font-weight:650;white-space:nowrap}.jch .sn em{font-style:normal;font-size:12px;line-height:16px;color:var(--time);font-weight:650;white-space:nowrap}
.jch .sn.dn i{background:var(--ok);border-color:var(--ok);color:#fff}.jch .sn.dn::before,.jch .sn.pv::before{background:#8fd6b6}.jch .sn.on i{background:var(--pri);border-color:var(--pri);color:#fff;box-shadow:0 0 0 6px #6d4fe026}.jch .sn.on b{color:var(--ink);font-weight:800}.jch .sn em.o{color:var(--ok2)}
.jch .vb{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 12px;flex-wrap:wrap}.jch .vb button{border:0;background:none;height:34px;line-height:33px;padding:.5px 12px 0;border-radius:10px;font-weight:700;color:var(--pri2);white-space:nowrap}
.jch .go{--mh:clamp(520px,calc(100vh - 385px),1000px);display:grid;grid-template-columns:minmax(0,1fr) 480px;gap:16px;align-items:stretch}.jch .bm{height:var(--mh);border-radius:18px;border:1px solid var(--line)}
.jch .pn{padding:22px;display:flex;flex-direction:column;min-height:0;max-height:var(--mh)}.jch .pn .no{font-size:14px;font-weight:750;color:var(--pri2)}.jch .pn h2{font-size:28px;line-height:38px;letter-spacing:-.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:750;flex:none}.jch .pn .ae{display:flex;align-items:center;gap:9px;color:var(--sub);font-size:14.5px;margin-top:2px}.jch .pn .ae i{width:12px;height:12px;border-radius:3px;background:#2f7fd6;transform:rotate(45deg);margin:0 2px;flex:none}.jch .pn .tg{margin-top:12px;display:flex;gap:6px;flex-wrap:wrap}
.jch .todo{margin:16px -10px;overflow:auto;flex:1;scrollbar-width:thin}.jch .sp{display:flex;align-items:center;gap:10px;padding:14px 10px 4px;font-size:14px;color:var(--sub);white-space:nowrap}.jch .sp .c{width:24px;height:24px;line-height:26px;border-radius:50%;background:var(--pin);color:#fff;font-weight:800;font-size:13px;text-align:center;flex:none}.jch .sp b{color:var(--ink);font-weight:750;overflow:hidden;text-overflow:ellipsis}.jch .sp .xy{margin-left:auto}
.jch .ti{display:grid;grid-template-columns:40px minmax(0,1fr) auto 28px;gap:12px;align-items:center;padding:8px 10px;border-radius:13px;cursor:pointer;transition:background .15s}.jch .ti .ic{width:40px;height:40px}.jch .ti b{font-size:16px;line-height:22px;font-weight:700;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jch .ti p{font-size:13px;line-height:18px;color:var(--sub)}.jch .ti p.fr{color:var(--fr)}.jch .ti .pr{font-weight:750;font-size:15px;white-space:nowrap;display:flex;align-items:center;gap:6px}.jch .ti.dn .ic,.jch .ti.dn .pr{opacity:.45}.jch .ti .q{color:var(--pri2)}
.jch .pn .btn{height:54px;line-height:54px;font-size:16.5px;border-radius:15px;width:100%;flex:none}.jch .bk{margin-top:8px;border:0;background:none;color:var(--sub);font-weight:650;height:36px;line-height:36px;padding:.5px 0 0;white-space:nowrap;flex:none}
.jch .mb{height:var(--mh);display:grid;place-items:center;background:linear-gradient(160deg,var(--b-mkt),var(--ac2));border-radius:18px;border:1px solid var(--line);text-align:center;padding:20px;align-content:center;gap:16px;color:var(--c-mkt)}.jch .wi{width:72px;height:72px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round;display:block}.jch .mb p{font-size:20px;line-height:30px;font-weight:700}
.jch .cw{height:var(--mh);overflow:auto;padding:22px 26px;scrollbar-width:thin}.jch .cw h3{font-size:18px;line-height:26px;margin-bottom:8px;font-weight:750}.jch .cw li{display:grid;grid-template-columns:30px 40px minmax(0,1fr) auto;gap:14px;align-items:center;padding:9px 0;border-top:1px solid var(--ln2)}.jch .cw li:first-child{border:0}.jch .cw .no{width:28px;height:28px;line-height:28.5px;border-radius:50%;background:var(--ac2);color:var(--pri2);text-align:center;font-weight:800}.jch .cw .ic{width:40px;height:40px}.jch .cw b{font-size:15.5px;white-space:nowrap;display:block;overflow:hidden;text-overflow:ellipsis}.jch .cw p{font-size:13px;color:var(--sub);line-height:18px}.jch .cw p.bk1{color:var(--c-shop)}.jch .cw .jn{color:var(--sub);white-space:nowrap}.jch .cw .fin{color:var(--ok2);font-weight:750}
.jch .crs{display:flex;flex-wrap:wrap;gap:8px 16px;padding:14px 10px 0}.jch .crs span{display:inline-flex;align-items:center;gap:7px;font-size:14px;white-space:nowrap}
.jch .in{animation:jchIn .34s var(--e)}@keyframes jchIn{from{opacity:0;transform:translateX(18px)}}
/* 지도 */
.jch .jm{position:relative;overflow:hidden;background:#e6ddc8}.jch .jmz-l img{position:absolute;max-width:none;display:block;pointer-events:none}.jch .jmz-l svg{position:absolute;pointer-events:none;overflow:visible}
.jch .jm{--z:1}.jch .jmz-l polyline{fill:none;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}.jch .jmz-l .a{stroke:#fff;stroke-width:calc(6px/var(--z));opacity:.85}.jch .jmz-l .b{stroke:#2a2346;stroke-width:calc(2.6px/var(--z));stroke-dasharray:calc(1px/var(--z)) calc(7px/var(--z))}
.jch .pin,.jch .aeb{position:absolute;width:0;height:0;scale:calc(1/var(--z))}.jch .pin b{position:absolute;left:-15px;top:-15px;width:30px;height:30px;line-height:26.5px;border-radius:50%;background:#221d3d;color:#fff;border:2px solid #fff;box-shadow:0 3px 8px #0006;font-size:13px;font-weight:800;text-align:center;font-variant-numeric:tabular-nums}.jch .pin.dn b{background:var(--ok)}
.jch .pin em,.jch .aeb em{position:absolute;left:50%;top:19px;transform:translateX(-50%);font-style:normal;font-size:12px;font-weight:750;height:22px;line-height:22px;padding:.4px 8px 0;border-radius:7px;background:#fffffff2;color:#221d3d;white-space:nowrap;box-shadow:0 1px 4px #0003}
.jch em.pu{top:auto;bottom:19px}.jch em.pr0{left:20px;top:-11px;transform:none}.jch em.pl0{left:auto;right:20px;top:-11px;transform:none}.jch em.pr0.u2,.jch em.pr0.d2{left:14px}.jch em.pl0.u2,.jch em.pl0.d2{right:14px}.jch em.u2{top:-36px}.jch em.d2{top:14px}.jch .aeb i{position:absolute;left:-10px;top:-10px;width:20px;height:20px;border-radius:6px;transform:rotate(45deg);background:#2f7fd6;border:2px solid #fff;box-shadow:0 2px 6px #0006}.jch .aeb em{background:#1d5fa8;color:#fff}
/* 지도 모두 펼쳐 보기 */
.jch .tr{display:grid;grid-template-columns:repeat(auto-fill,minmax(390px,1fr));gap:14px;align-items:start}
.jch .lg{padding:12px;min-width:0}.jch .lg.all{opacity:.55}.jch .lg header{display:flex;align-items:center;gap:10px;margin-bottom:10px;white-space:nowrap;min-width:0}.jch .lg header i{width:30px;height:30px;line-height:30.5px;border-radius:9px;background:var(--pin);color:#fff;font-style:normal;font-weight:800;text-align:center;flex:none}.jch .lg header div{min-width:0;flex:1}.jch .lg h3{font-size:16px;line-height:21px;overflow:hidden;text-overflow:ellipsis;font-weight:750}.jch .lg header p{font-size:12.5px;line-height:17px;color:var(--sub);overflow:hidden;text-overflow:ellipsis}
.jch .lg .jm{height:250px;border-radius:14px}.jch .lg ul{margin-top:8px}.jch .lg li{display:grid;grid-template-columns:22px 28px minmax(0,1fr) 28px;gap:0 9px;align-items:center;padding:6px 4px}.jch .lg li .no{width:22px;height:22px;line-height:22.5px;border-radius:50%;background:var(--pin);color:#fff;font-size:12px;font-weight:800;text-align:center}.jch .lg li .ic{width:28px;height:28px}.jch .lg li b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}.jch .lg li p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12.5px;line-height:17px;color:var(--sub)}
@media(hover:hover){.jch .lt:not(.on):hover{background:#ffffff90}.jch .dots:hover,.jch .lm button:hover,.jch .x:hover,.jch .ti:hover,.jch .ce:not(.on):not(:disabled):hover{background:var(--soft)}.jch .btn:not(:disabled):not(.g):hover{background:var(--pri2)}.jch .btn.g:hover{background:var(--trk)}.jch .sr button:hover,.jch .vb button:hover{background:var(--ac2)}.jch .sc:not(.on):hover{border-color:var(--acl)}}
@media(max-width:1240px){.jch .g{grid-template-columns:minmax(0,1fr)}.jch .mk{position:relative;top:0;max-height:none}.jch .its{max-height:340px}.jch .go{grid-template-columns:minmax(0,1fr) 400px}}
@media(max-width:1000px){.jch .hd,.jch .r{grid-template-columns:minmax(230px,1.3fr) repeat(4,minmax(0,1fr))}}
@media(max-width:860px){.jch{padding:12px 14px 120px}.jch h1{font-size:34px}.jch .top{gap:10px 14px;margin-bottom:12px}.jch .note{margin-left:0;justify-content:flex-start;white-space:normal}.jch .sb input{font-size:16px}.jch .lts{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px 2px;width:calc(100% + 28px)}.jch .lm{position:fixed;left:14px;right:14px;top:auto;bottom:14px;z-index:60;padding:8px}.jch .lm button{height:46px;line-height:46px;font-size:15px}
.jch .go{grid-template-columns:minmax(0,1fr)}.jch .bm,.jch .mb{height:290px}.jch .mb .wi{width:48px;height:48px}.jch .mb p{font-size:16px;line-height:24px}.jch .cw{height:auto;padding:16px}.jch .pn{max-height:none;padding:18px}.jch .cw li{grid-template-columns:28px 40px minmax(0,1fr);gap:2px 11px}.jch .cw li .no,.jch .cw li .ic{grid-row:span 2}.jch .cw .jn{grid-column:3;font-size:12.5px}.jch .pn h2{font-size:24px;line-height:32px}.jch .todo{overflow:visible}.jch .ti{gap:10px}.jch .lnw{padding:14px 6px 10px}.jch .sn{min-width:104px}.jch .tr{grid-template-columns:minmax(0,1fr)}
.jch .stg{gap:8px;grid-template-columns:minmax(0,1fr)}.jch .sc{display:grid;grid-template-columns:minmax(0,1fr) auto;padding:12px 46px 11px 16px;align-items:center;gap:0 10px}.jch .sc .big{font-size:20px;line-height:26px;grid-column:2;grid-row:1/span 2}.jch .sc .big.q{font-size:14px}.jch .sc .big small{font-size:14px}.jch .sc i{top:50%;margin-top:-11px;right:14px}
.jch .lgx{display:none}.jch .smx{display:inline}.jch .hd{display:none}.jch .mt{padding:4px 10px}.jch .r{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:10px 0}.jch .nm{grid-column:1/-1;padding:0 2px 4px}.jch .hv span{display:inline}.jch .hok{grid-column:1/-1}.jch .ce{background:var(--soft);min-height:56px;padding:5px 3px}.jch .ce::before{content:attr(data-n);font-size:11.5px;line-height:16px;font-weight:650;color:var(--sub)}.jch .ce b{font-size:13px}.jch .ce em{font-size:11px;line-height:14px}.jch .ce em.pl{display:none}.jch .ce:disabled{background:none}
.jch .dock{left:12px;right:12px;transform:none;bottom:12px;gap:12px;padding:8px 8px 8px 18px;justify-content:space-between}.jch .dock div{display:grid}.jch .dock .btn{padding:1.5px 22px 0}.jch .dock span.k{font-size:12.5px}.jch .dock b{font-size:17px}}
@media(min-width:861px){.jch .dock div{display:flex;align-items:baseline;gap:14px}}
@media(prefers-reduced-motion:reduce){.jch *,.jch *::before,.jch *::after{animation:none!important;transition:none!important}}
@media(prefers-color-scheme:dark){.jch{--ink:#eceaf3;--sub:#a9a5ba;--mute:#8f8aa3;--line:#34313f;--ln2:#2b2836;--pri:#7a5cf0;--pri2:#b9adff;--ac2:#2e2950;--acl:#4a4378;--ok2:#7fdcab;--okb:#1c3a2c;--card:#1f1d28;--soft:#2a2734;--time:#ff8fb8;--timeb:#46213a;--trk:#34313f;--ring:#55506a;--fr:#6fd3c2;--pin:#4a4378;--c-shop:#f0b455;--c-mkt:#82b4f5;--c-get:#6fd49c;--c-craft:#b9adff;--b-shop:#3a2d14;--b-mkt:#1c2c45;--b-get:#183527;--b-craft:#2e2950}.jch .btn:not(.g){color:#fff}.jch .btn:not(:disabled):not(.g):hover{background:#8a70f5}.jch .lt:not(.on):hover{background:#ffffff12}.jch .sn.dn::before,.jch .sn.pv::before{background:#2f7a55}.jch .toast{background:#3a3650}}
`;
  let stEl = null; const addCss = () => { if (!stEl) { stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); } };

  /* ---------- 자료 ---------- */
  let IDX = null, BASE = null, ixP = null; const PD = {}, MD = {}, fileP = {}, POS = new Map(); let NAMES = [], NK = [], IDS = [];
  const getJ = f => fetch(DATA + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  function loadIdx() {
    return ixP || (ixP = Promise.all([getJ('index.json'), getJ('base.json')]).then(([a, b]) => { IDX = a; BASE = b; let id = 0; IDS = a.i.map(d => id += d); NAMES = a.n.split('|'); NK = NAMES.map(n => n.replace(/\s/g, '').toLowerCase()); IDS.forEach((v, i) => POS.set(v, i)); }, e => { ixP = null; throw e; }));
  }
  const shard = (A, id) => { let a = 0, b = A.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (A[m] <= id) a = m; else b = m - 1; } return a; };
  const file = (f, to) => fileP[f] || (fileP[f] = getJ(f).then(j => { Object.assign(to, j); }, e => { delete fileP[f]; throw e; }));
  // 물건 → p 조각 → 거기 적힌 재료 조각들 (두 번이면 끝)
  async function ensure(ids) {
    await Promise.all([...new Set(ids.map(i => shard(IDX.ps, i)))].map(k => file(`p-${k}.json`, PD)));
    const S = new Set(); ids.forEach(i => PD[i] && PD[i].h.forEach(k => S.add(k))); await Promise.all([...S].map(k => file(`m-${k}.json`, MD)));
  }
  const ready = ids => ids.every(i => PD[i] && PD[i].h.every(k => MD[IDX.ms[k]]));
  const nm = id => MD[id] ? MD[id].n : POS.has(id) ? NAMES[POS.get(id)] : BASE.C[id] ? BASE.C[id][0] : '';
  const icn = id => MD[id] ? MD[id].i : POS.has(id) ? IDX.c[POS.get(id)] : BASE.C[id] ? BASE.C[id][1] : 0;
  const img = (n, c) => `<img class="ic ${c || ''}" src="${ICO(n)}" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.style.visibility='hidden'">`, ico = (id, c) => img(icn(id), c);
  const isCry = id => !!BASE.C[id], RC = id => PD[id].r, SR = id => MD[id] && MD[id].r, jobOf = r => [r.j].concat(r.a || []).map(j => IDX.J[j]).join(' · ');
  const Z = z => BASE.Z[z];

  /* ---------- 장터 값 (제작수첩과 같은 방법) ---------- */
  const UNI = 'https://universalis.app/api/v2', PC = new Map(), PTTL = 600e3; let prBusy = false, prFail = false, prT = 0, svN = {};
  function mkScope() {
    let set = {}; try { set = JSON.parse(localStorage.getItem('jamkeon.mkt.set') || 'null') || {}; } catch (e) {} const M = window.JamMarket && window.JamMarket.meta && window.JamMarket.meta();
    const srv = set.server && set.server !== 'dc' ? String(set.server) : '', dc = (M && M.dc) || '한국', sv = srv && M && (M.servers || []).find(x => String(x.key) === srv);
    return { key: srv || dc, name: srv ? (sv ? sv.name : svN[srv] || '고른 서버') : '모든 서버' };
  }
  const pOf = id => { const c = PC.get(mkScope().key + '|' + id); return c && Date.now() - c.t < PTTL ? c : null; };
  const avgOf = L => { const p = L.map(l => l.pricePerUnit).filter(v => v > 0).sort((a, b) => a - b); if (!p.length) return null; const md = p[p.length >> 1], k = p.filter(v => v <= md * 3); return Math.round(k.reduce((a, v) => a + v, 0) / k.length); };
  async function fetchPrices(ids) {
    const sc = mkScope(); let bad = null;
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100), ac = new AbortController(), to = setTimeout(() => ac.abort(), 20000);
      try {
        const r = await fetch(`${UNI}/${encodeURIComponent(sc.key)}/${part.join(',')}?listings=20&entries=20`, { signal: ac.signal }), j = r.status === 404 ? {} : r.ok ? await r.json() : Promise.reject(new Error(r.status)), items = part.length === 1 ? { [part[0]]: await j } : ((await j).items || {});
        if (j.worldName) svN[sc.key] = j.worldName;
        part.forEach(id => { const x = items[id] || {}; PC.set(sc.key + '|' + id, { t: Date.now(), v: avgOf(x.recentHistory || []) ?? avgOf(x.listings || []) }); });
      } catch (e) { bad = e; } finally { clearTimeout(to); }
    }
    if (bad) throw bad;
  }
  // 지금 리스트에 나올 수 있는 재료 전부 (방법을 바꿔도 다시 안 받게)
  function closure(L) { const S = new Set(), go = r => { for (let k = 0; k < r.i.length; k += 2) { const i = r.i[k]; if (isCry(i) || S.has(i)) continue; S.add(i); if (SR(i)) go(SR(i)); } }; L.it.forEach(([id]) => go(RC(id))); return [...S]; }
  function wantPrices(retry) {
    clearTimeout(prT); prT = setTimeout(() => {
      if (!root || !L() || prBusy || !ready(L().it.map(x => x[0]))) return; const ids = closure(L()).filter(i => !MD[i].t && !pOf(i)); if (!ids.length || (prFail && !retry)) return;
      prBusy = true; prFail = false; draw(); fetchPrices(ids).catch(() => { prFail = true; }).then(() => { prBusy = false; if (root) { draw(); wantPrices(); } });
    }, retry ? 0 : 200);
  }

  /* ---------- 리스트 · 저장 ---------- */
  const uidN = () => { let s; do s = Math.random().toString(36).slice(2, 10); while (s.length < 6); return s; };
  const newL = n => ({ i: uidN(), n, u: Date.now(), p: 'mix', it: [], w: {}, hv: {}, ck: {} });
  const fixL = l => ({ i: String(l.i), n: String(l.n || '리스트').slice(0, 20), u: +l.u || 0, p: ['save', 'mix', 'fast'].includes(l.p) ? l.p : 'mix', it: (Array.isArray(l.it) ? l.it : []).filter(x => Array.isArray(x) && x[0] > 0 && x[1] > 0).slice(0, MAXI), w: l.w || {}, hv: l.hv || {}, ck: l.ck || {} });
  let S = null;
  function rdS() {
    let s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    S = { v: 1, u: s && s.u || '', t: s && +s.t || 0, L: s && Array.isArray(s.L) ? s.L.filter(l => l && l.i).map(fixL) : [], d: s && s.d || {}, c: s && s.c || '', go: s && s.go ? 1 : 0, fz: s && s.fz || {}, at: s && s.at || '' };
    if (!S.L.length) S.L.push(Object.assign(newL('내 리스트'), { u: 0 })); if (!S.L.some(l => l.i === S.c)) S.c = S.L[0].i;
  }
  const wrS = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const L = () => S && (S.L.find(l => l.i === S.c) || S.L[0]);
  const touch = l => { (l || L()).u = Date.now(); wrS(); push(700); };
  /* 계정 저장: 리스트마다 나중에 고친 것(u)이 이김 · 지운 것은 d(리스트 → 지운 때)로 알림 */
  const AU = () => { const a = window.JamAuth; return a && a.active && a.ready && a.user && a.craftGet && a.can('gath.craftsync') === 'w' ? a : null; };
  let syS = 'lo', syT = 0, syB = false, syA = false;
  const say = s => { if (syS !== s) { syS = s; note(); } };
  const pack = () => ({ l: S.L.filter(l => l.u).map(l => ({ i: l.i, n: l.n, u: l.u, p: l.p, it: l.it, w: l.w, hv: l.hv, ck: l.ck })), d: S.d });
  const same = r => { const a = pack(), f = l => l.i + ':' + l.u; return a.l.map(f).sort().join() === (r.l || []).map(f).sort().join() && Object.keys(a.d).sort().join() === Object.keys(r.d || {}).sort().join(); };
  function merge(r) {
    const D = Object.assign({}, r.d); for (const k in S.d) D[k] = Math.max(D[k] || 0, S.d[k]); const by = new Map(S.L.filter(l => l.u).map(l => [l.i, l]));
    (r.l || []).map(fixL).forEach(l => { const o = by.get(l.i); if (!o || l.u > o.u) by.set(l.i, l); }); for (const k in D) { const o = by.get(k); if (o && o.u <= D[k]) by.delete(k); else if (o) delete D[k]; }
    const ord = S.L.map(l => l.i); S.L = [...by.values()].sort((a, b) => { const x = ord.indexOf(a.i), y = ord.indexOf(b.i); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.u - b.u; }).slice(0, MAXL);
    S.d = Object.fromEntries(Object.entries(D).sort((a, b) => b[1] - a[1]).slice(0, 40)); if (!S.L.length) S.L.push(Object.assign(newL('내 리스트'), { u: 0 })); if (!S.L.some(l => l.i === S.c)) { S.c = S.L[0].i; S.go = 0; } S.t = r.t || 0;
  }
  async function pull() {
    const a = AU(); if (!a) { say('lo'); return; } const me = String(a.user.id); say('wt');
    try { const r = await a.craftGet(); if (!root || !AU() || String(AU().user.id) !== me) return; const k = S.c + '|' + L().u; if (S.u && S.u !== me) { S.L = []; S.d = {}; } S.u = me; merge(r); wrS(); if (S.c + '|' + L().u !== k) { T = null; redraw(); } else tabs(); if (same(r)) say('ok'); else push(0); }
    catch (e) { say(e && (e.status === 404 || e.status === 403) ? 'lo' : 'er'); }
  }
  function push(ms) { if (!AU() || !S.u) return; say('wt'); clearTimeout(syT); syT = setTimeout(send, ms); }
  async function send() {
    const a = AU(); if (!a || !S || !S.u || S.u !== String(a.user.id)) return; if (syB) { syA = true; return; } syB = true; let bad = null;
    try { for (let k = 0; k < 3; k++) { const o = pack(), r = await a.craftSave(Object.assign(o, { s: S.t })); if (!r.x) { S.t = r.t; wrS(); break; } const c = S.c + '|' + L().u; merge(r); wrS(); if (root) { if (S.c + '|' + L().u !== c) { T = null; redraw(); } else tabs(); } } }
    catch (e) { bad = e; } finally { syB = false; }
    if (bad) { say(bad.status === 404 || bad.status === 403 ? 'lo' : 'er'); if (!(bad.status >= 400 && bad.status < 500)) syT = setTimeout(send, 15000); } else if (syA) { syA = false; push(300); } else say('ok');
  }
  const syTxt = () => syS === 'ok' ? '내 계정에 저장돼요' : syS === 'wt' ? '계정에 저장하는 중' : syS === 'er' ? '계정에 못 넣었어요 · 이 브라우저에는 있어요' : '이 브라우저에만 저장돼요';

  /* ---------- 에오르제아 시각 ---------- */
  const EM = 175000 / 60, two = n => String(n).padStart(2, '0'), etT = m => `${Math.floor(m / 60) % 24}:${two(Math.floor(m % 60))}`;
  function win(H, up, now) { const m = now / EM, d0 = Math.floor(m / 1440) * 1440; let b = null; H.forEach(h => { for (let k = -1; k <= 1; k++) { const s = d0 + k * 1440 + h * 60, e = s + up; if (e > m && (!b || s < b[0])) b = [s, e]; } }); return { s: b[0] * EM, e: b[1] * EM, sm: b[0], em: b[1], open: b[0] <= m }; }
  const left = ms => { const n = Math.max(1, Math.ceil(ms / 60000)); return n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ''}` : n + '분'; };
  const TM = g => g[0] === 'g' && g[8] ? [g[8], g[9]] : g[0] === 'f' && g[7] >= 0 ? [[g[7]], ((g[8] - g[7] + 24) % 24 || 24) * 60] : null;
  const twS = (t, k) => { const w = win(t[0], t[1], Date.now()); return k === 'c' ? (w.open ? '지금 열림' : left(w.s - Date.now()) + ' 뒤 열림') : k === 's' ? (w.open ? '지금 열림' : left(w.s - Date.now()) + ' 뒤') : w.open ? `지금 열려 있어요 · ${left(w.e - Date.now())} 남음` : `${left(w.s - Date.now())} 뒤에 열려요`; };
  const tw = (t, k) => `data-tw="${t[0].join('.')}|${t[1]}|${k}"`;

  /* ---------- 방법 ---------- */
  const rankT = c => Array.isArray(c) ? (c[1] ? `${c[0]} 우호도 ${c[1]}단계 「${BASE.R[c[1] - 1]}」부터` : `${c[0]} 우호부족을 열어야 해요`) : c || '';
  const pl = (a, u, k, tr) => ({ k: a.slice(0, 4).join('|'), n: a[0], z: a[1], x: a[2], y: a[3], c: a[4] || 0, u, tr });
  // 상점: 길로 파는 곳 → 없으면 화폐로 바꾸는 곳
  const SHC = {};
  function shopOf(id) {
    if (id in SHC) return SHC[id]; const m = MD[id]; let r = null; const x = m && m.x && m.x[0];
    if (m && m.s) { const ps = m.s.map(a => pl(a)), f = ps.filter(p => !p.c); r = { u: m.p, ps: f.length ? f : ps, free: f.length > 0 }; if (!r.free && x && !x[7]) r = null; }
    if (!r && x) r = { u: 0, x: { c: x[0], a: x[1], n: x[2] }, ps: [pl(x.slice(3))], free: false };
    return (SHC[id] = r);
  }
  const curN = c => BASE.K[c][0].replace('알라그 석판: ', '').replace('제작자용 화폐: ', '제작자 ').replace('채집가용 화폐: ', '채집가 '), curQ = (x, q) => Math.ceil(q / x.n) * x.a;
  const strong = g => g && g[0] !== 'o' && g[0] !== 'd', gets = id => MD[id].g || null;
  const mkt = id => { const c = pOf(id); return c ? c.v : undefined; }; // 숫자 · null 매물 없음 · undefined 모름
  const has = (id, w) => w === 'shop' ? !!shopOf(id) : w === 'mkt' ? !MD[id].t && mkt(id) !== null : w === 'get' ? !!gets(id) : !!SR(id);
  function rec(l, id) {
    const s = shopOf(id), m = has(id, 'mkt') ? mkt(id) : null, g = gets(id);
    if (s && s.free && (m == null || s.u <= m)) return 'shop'; if (SR(id)) return 'craft'; if (g && strong(g[0])) return 'get'; if (m !== null && (m === undefined || !s || !s.x || m < 5e5)) return 'mkt';
    return s && (s.x || !g) ? 'shop' : 'get';
  }
  const PRE = {
    save(l, id) {
      const g = gets(id); if (g && (strong(g[0]) || g[0][0] === 'd') && !SR(id)) return 'get'; const s = shopOf(id), m = has(id, 'mkt') ? mkt(id) : null, o = [];
      if (SR(id)) o.push([cost(l, id, 'craft'), 0, 'craft']); if (s && s.free) o.push([s.u, 1, 'shop']); if (m != null) o.push([m, 2, 'mkt']);
      if (o.length) return o.sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2]; return s ? 'shop' : g ? 'get' : m === undefined ? 'mkt' : 'get';
    },
    mix: rec, fast: (l, id) => has(id, 'mkt') ? 'mkt' : rec(l, id)
  };
  const wayOf = (l, id) => { const c = l._w || (l._w = {}); if (c[id]) return c[id]; const w = l.w[id]; return (c[id] = w && has(id, w) ? w : (PRE[l.p] || rec)(l, id)); };
  // 하나 값 (고른 방법대로) · 모르는 장터 값은 0 으로 세고 l._q 에 적음
  function cost(l, id, w) {
    if (isCry(id)) return 0; w = w || wayOf(l, id); const c = l._c || (l._c = {}), k = id + w; if (k in c) return c[k]; c[k] = 0;
    if (w === 'shop') { const s = shopOf(id); return (c[k] = s ? s.u : 0); } if (w === 'mkt') return (c[k] = mkt(id) || 0); if (w === 'get') return 0;
    const r = SR(id); let v = 0; for (let i = 0; i < r.i.length; i += 2) v += cost(l, r.i[i]) * r.i[i + 1]; return (c[k] = v / r.y);
  }
  const HM = {}, hOf = id => { if (HM[id] != null) return HM[id]; const r = SR(id); HM[id] = 0; if (!r) return 0; let m = 0; for (let k = 0; k < r.i.length; k += 2) m = Math.max(m, isCry(r.i[k]) ? 0 : hOf(r.i[k])); return (HM[id] = m + 1); };
  /* 셈: 물건 → 재료 (중간 재료는 고른 방법대로 풀거나 삼 · 가진 개수는 높은 단계부터 뺌) */
  function plan(l0) {
    const l = Object.assign({}, l0, { _w: null, _c: null }), need = new Map(), cry = new Map(), mid = [], top = [];
    const add = (i, q) => { const M = isCry(i) ? cry : need; M.set(i, (M.get(i) || 0) + q); };
    l.it.forEach(([id, q]) => { const r = RC(id), n = Math.ceil(q / r.y); top.push({ id, q, n, r }); for (let k = 0; k < r.i.length; k += 2) add(r.i[k], r.i[k + 1] * n); });
    const seen = new Set();
    for (;;) { let b = null, bh = 0; for (const i of need.keys()) if (!seen.has(i) && wayOf(l, i) === 'craft' && hOf(i) > bh) { bh = hOf(i); b = i; } if (b == null) break; seen.add(b); const r = SR(b), q0 = need.get(b), q = Math.max(0, q0 - (l.hv[b] || 0)), n = Math.ceil(q / r.y); mid.push({ id: b, q0, q, n, h: bh, r, w: 'craft' }); if (n) for (let k = 0; k < r.i.length; k += 2) add(r.i[k], r.i[k + 1] * n); }
    // 차례: 만들 것에 나온 순서대로 (방법을 바꿔도 줄이 안 튐)
    const ord = new Map(), walk = r => { for (let k = 0; k < r.i.length; k += 2) { const i = r.i[k]; if (ord.has(i)) continue; ord.set(i, ord.size); if (SR(i)) walk(SR(i)); } }; l.it.forEach(([id]) => walk(RC(id)));
    const mats = [...need.keys()].filter(i => !seen.has(i)).map(i => { const q0 = need.get(i); return { id: i, q0, q: Math.max(0, q0 - (l.hv[i] || 0)), w: wayOf(l, i) }; }).sort((a, b) => ord.get(a.id) - ord.get(b.id));
    mid.sort((a, b) => a.h - b.h || ord.get(a.id) - ord.get(b.id));
    const cu = {}; let gil = 0, miss = 0;
    mats.concat(mid).forEach(o => { o.c = cost(l, o.id, o.w) * o.q; o.ck = !!l.ck[o.id]; });
    mats.forEach(o => { if (!o.q) return; const s = o.w === 'shop' && shopOf(o.id); if (s && s.x) { o.x = [s.x.c, curQ(s.x, o.q)]; cu[s.x.c] = (cu[s.x.c] || 0) + o.x[1]; } else if (o.w === 'mkt' && mkt(o.id) === undefined) miss++; else if (o.w !== 'get') gil += o.c; });
    const P = { l, top, mats, mid, cu, gil, miss, cry: [...cry].map(([id, q]) => ({ id, q })).sort((a, b) => a.id - b.id) }; P.tr = trip(P); return P;
  }
  const OT = { 정제: ['정제하기', '정제'], 분해: ['분해하기', '분해'], 보물지도: ['보물지도 열기', '보물지도'], 상자: ['상자 열기', '상자'], 집사: ['집사 보내기', '집사'], 텃밭: ['텃밭 가꾸기', '텃밭'], 탐사: ['탐사 보내기', '탐사'], '돌발 임무': ['돌발 임무 하기', '돌발 임무'], 퀘스트: ['퀘스트로 받기', '퀘스트'], 교배: ['텃밭에서 교배하기', '교배'], '집 상인': ['집 상인에게 사기', '집 상인'], '우주 임무': ['우주 임무 하기', '우주 임무'] };
  const OD = { 정제: d => `${jo(d, '을', '를')} 정제하면 나와요`, 분해: d => `${jo(d, '을', '를')} 분해하면 나와요`, 보물지도: d => `${d}에서 나와요`, 상자: d => `${jo(d, '을', '를')} 열면 나와요`, 집사: d => d === '조달 의뢰' ? '집사에게 조달 의뢰를 맡기면 가져와요' : `집사를 「${d}」에 보내면 가져와요`, 텃밭: d => `${jo(d, '을', '를')} 심으면 거둬요`, 탐사: (d, e) => `부대 ${e || '탐사'}: ${d}`, '돌발 임무': d => `「${d}」 보상`, 퀘스트: d => `${d}에서 받아요`, 교배: (d, e) => `텃밭에 나란히 심으면 가끔 나와요: ${d}${e ? ` 또는 ${e}` : ''}`, '집 상인': (d, e) => `집에 고용한 「${d}」에게서 하나 ${num(e)}길에 사요`, '우주 임무': (d, e) => e ? `${d} 임무 안에서만 모아요 · ${e}` : '우주 제작 임무를 맡으면 저절로 받아요' };
  /* 길안내: 지역마다 묶음 — 상점은 남은 재료를 가장 많이 파는 상인부터 · 구하기는 다른 재료와 겹치는 지역부터 */
  function trip(P) {
    const M = P.mats.filter(o => o.q > 0), now = Date.now(), stops = [], legs = [], ex = [], lf = new Map();
    M.filter(o => o.w === 'shop').forEach(o => lf.set(o.id, { o, ps: shopOf(o.id).ps }));
    while (lf.size) {
      const sc = new Map(); lf.forEach(e => e.ps.forEach((p, k) => { const c = sc.get(p.k) || [0, 0, p]; c[0]++; c[1] += k; sc.set(p.k, c); })); let b = null; sc.forEach(c => { if (!b || c[0] > b[0] || (c[0] === b[0] && c[1] < b[1])) b = c; });
      const it = []; [...lf].forEach(([i, e]) => { const p = e.ps.find(p => p.k === b[2].k); if (p) { e.o.sc = p.c; it.push(e.o); lf.delete(i); } }); const p = b[2]; stops.push({ t: 'shop', z: p.z, x: p.x, y: p.y, n: p.n, it });
    }
    const G = M.filter(o => o.w === 'get'), cnt = {}, zk = g => g[0] === 'd' ? 'd' + g[1] : g[1]; G.forEach(o => new Set((gets(o.id) || []).map(zk)).forEach(z => { cnt[z] = (cnt[z] || 0) + 1; }));
    G.forEach(o => {
      const C = gets(o.id); if (!C) { ex.push({ t: 'u', k: 'u', zn: '구하는 곳 모름', o }); return; } let g = C[0]; C.forEach(c => { if (c[0] === C[0][0] && c[0] !== 'o' && !TM(c) === !TM(C[0]) && !c[11] === !C[0][11] && cnt[zk(c)] > cnt[zk(g)]) g = c; }); o.g = g;
      if (g[0] === 'd') { ex.push({ t: 'd', k: 'd' + g[1], zn: g[1], n: g[2], o, ot: C.filter(c => c[0] === 'd' && c !== g).map(c => c[1]) }); return; } if (g[0] === 'o') { ex.push({ t: 'o', k: 'o' + g[1], zn: OT[g[1]][0], o }); return; }
      const e = stops.find(s => s.t === g[0] && s.z === g[1] && s.x === g[2] && s.y === g[3] && !s.tm === !TM(g)); if (e) { e.it.push(o); return; }
      const tm = TM(g); stops.push({ t: g[0], g, z: g[1], x: g[2], y: g[3], n: g[0] === 'm' ? `「${g[5]}」 잡기` : g[0] === 'f' ? g[5] : `${g[6] ? '원예가' : '광부'} 채집터`, it: [o], tm });
    });
    stops.forEach(s => { let l = legs.find(q => q.z === s.z); if (!l) legs.push(l = { k: 'z' + s.z, z: s.z, zn: Z(s.z)[0], st: [] }); l.st.push(s); });
    legs.forEach(l => {
      l.ae = null; let bd = 1e9; Z(l.z)[3].forEach(a => l.st.forEach(s => { const d = (a[1] - s.x) ** 2 + (a[2] - s.y) ** 2; if (d < bd) { bd = d; l.ae = { n: a[0], x: a[1], y: a[2], p: a[3] }; } }));
      const seq = [], f = l.st.slice(); let c = l.ae || f[0]; while (f.length) { let b = 0; f.forEach((s, i) => { if ((s.x - c.x) ** 2 + (s.y - c.y) ** 2 < (f[b].x - c.x) ** 2 + (f[b].y - c.y) ** 2) b = i; }); c = f.splice(b, 1)[0]; seq.push(c); } l.st = seq;
      l.city = l.st.every(s => s.t === 'shop'); tmLeg(l, now);
    });
    const kk = l => l.w ? (l.w.open ? [0, l.w.e] : [2, l.w.s]) : [1, l.city ? 0 : 1, -l.st.length]; legs.sort((a, b) => { const p = kk(a), q = kk(b); for (let i = 0; i < 3; i++) if ((p[i] || 0) !== (q[i] || 0)) return (p[i] || 0) - (q[i] || 0); return a.zn.localeCompare(b.zn, 'ko'); });
    const mk = M.filter(o => o.w === 'mkt'); if (mk.length) legs.unshift({ k: 'mkt', t: 'mkt', zn: '장터 게시판', st: [{ t: 'mkt', it: mk }] });
    ex.sort((a, b) => 'dou'.indexOf(a.t) - 'dou'.indexOf(b.t)).forEach(e => { let l = legs.find(q => q.k === e.k); if (!l) legs.push(l = { k: e.k, t: e.t, zn: e.zn, st: [] }); let s = l.st.find(s => s.n === e.n); if (!s) l.st.push(s = { t: e.t, n: e.n, ot: e.ot, it: [] }); s.it.push(e.o); });
    return legs;
  }
  function tmLeg(l, now) { const T = l.st.filter(s => s.tm).map(s => ({ tm: s.tm, w: win(s.tm[0], s.tm[1], now) })).sort((a, b) => a.w.s - b.w.s)[0]; l.w = T ? T.w : null; l.tm = T ? T.tm : null; }

  /* ---------- 화면 ---------- */
  let root = null, P = null, T = null, askId = 0, askQ = 1, menu = false, ren = false, iv = 0, ldS = '';
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], sc = () => root && root.closest('.jb');
  const MAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>', DOTS = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>';
  const WI = { mkt: '<path d="M5 4h14v11H5zM8.5 8h7M8.5 11h4M9 15v5M15 15v5"/>', d: '<path d="M5 20V9l7-5 7 5v11M9.5 20v-6a2.5 2.5 0 0 1 5 0v6"/>', o: '<path d="M4 9h16v11H4zM4 9l2-4h12l2 4M10 13h4"/>', u: '<circle cx="12" cy="12" r="8"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.3 2.1c-.8.4-1.1.9-1.1 1.8M12 16.4v.1"/>' };
  const wi = k => `<svg class="wi" viewBox="0 0 24 24" aria-hidden="true">${WI[k]}</svg>`;
  let toT = 0, toFn = null; function toast(t, b, fn) { const e = root && $('.toast'); if (!e) return; toFn = fn || null; e.innerHTML = `<span>${esc(t)}</span>${b ? `<button type="button" data-undo>${b}</button>` : ''}`; e.classList.add('on'); clearTimeout(toT); toT = setTimeout(() => e.classList.remove('on'), b ? 6000 : 2200); }
  function roll(el, v) { if (!el) return; const a = +(el.dataset.v || 0); el.dataset.v = v; cancelAnimationFrame(el._r); if (RM() || a === v) { el.textContent = num(v); return; } const t0 = performance.now(), f = t => { const k = Math.min(1, Math.max(0, (t - t0) / 380)); el.textContent = num(a + (v - a) * (1 - (1 - k) ** 3)); if (k < 1) el._r = requestAnimationFrame(f); }; f(t0); }
  function flip(fn) {
    if (RM() || !$('.r')) { fn(); return; } const vh = innerHeight + 200, a = new Map(); $$('.r').forEach(e => a.set(e.dataset.k, e.getBoundingClientRect())); fn();
    const mv = []; $$('.r').forEach(e => { const n = e.getBoundingClientRect(), o = a.get(e.dataset.k); if (n.top > vh || n.bottom < -200) return; mv.push([e, o, n]); }); // 화면에 보이는 줄만
    mv.forEach(([e, o, n]) => { if (!o) e.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' }); else if (Math.abs(o.top - n.top) > 2) e.animate([{ transform: `translateY(${o.top - n.top}px)` }, { transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.3,.8,.3,1)' }); });
  }
  function shell() {
    root.innerHTML = `<div class="top"><h1>제작 도우미</h1><div class="lts" role="group" aria-label="리스트"></div><div class="note" role="status"></div></div><div class="askw"></div>
      <div class="v1"><div class="g"><section class="card mk"><h2>무엇을 만들까요</h2><div class="sb">${MAG}<input type="search" placeholder="만들 물건 이름" aria-label="만들 물건 찾기" autocomplete="off" role="combobox" aria-expanded="false"><div class="sr" hidden role="listbox"></div></div><ul class="its"></ul></section>
      <div class="ri"></div></div><div class="dock" hidden><div><b><span class="pf"></span><span class="tot">0</span><small>길</small></b><span class="k"></span></div><button type="button" class="btn" data-st>출발하기</button></div></div>
      <div class="v2" hidden></div><div class="toast" role="status" aria-live="polite"></div>`;
    search();
  }
  function tabs() {
    if (!root) return; const e = $('.lts'); e.innerHTML = S.L.map(l => l.i !== S.c ? `<button type="button" class="lt" data-l="${l.i}">${esc(l.n)}</button>` : `<span class="lw"><span class="lt on">${ren ? `<input maxlength="20" value="${esc(l.n)}" aria-label="리스트 이름" data-ren>` : `<button type="button" data-l="${l.i}" aria-current="true">${esc(l.n)}</button><button type="button" class="dots" data-mn aria-expanded="${menu}" aria-label="리스트 메뉴">${DOTS}</button>`}</span>${menu ? '<span class="lm" role="menu"><button type="button" role="menuitem" data-rn>이름 바꾸기</button><button type="button" role="menuitem" data-cp>하나 더 복사하기</button><button type="button" role="menuitem" class="del" data-dl>리스트 지우기</button></span>' : ''}</span>`).join('') + (S.L.length < MAXL ? '<button type="button" class="lt nw" data-nw>+ 새 리스트</button>' : '');
    if (ren) { const i = $('[data-ren]'); i.focus(); i.select(); }
  }
  function note() { const e = root && $('.note'); if (!e) return; const any = S && L().it.length; e.innerHTML = `${any ? `<span>${prBusy ? '장터 값을 받는 중이에요' : prFail ? '장터 값을 못 받았어요 <button type="button" data-pr>다시 받기</button>' : `장터 값은 ${esc(mkScope().name)} 최근 거래 평균이에요`}</span>` : ''}<span>${syTxt()}</span>`; }
  const ST = [['save', '돈 아끼기'], ['mix', '적당히 섞기'], ['fast', '장터에서 한 번에']];
  const bookT = b => { const o = BASE.B[b], x = o.x && o.x[0], s = o.s && o.s[0], p = x ? [[[x[0], x[1]]].concat(x[8] || []).map(c => `${curN(c[0])} ${num(c[1])}개`).join(' + '), x[3], x[4], x[5], x[6]] : s ? [`${num(o.p)}길`, s[0], s[1], s[2], s[3]] : null; return { n: o.n, t: p ? `${p[0]} · ${Z(p[2])[0]} ${p[1]} (X ${p[3].toFixed(1)} · Y ${p[4].toFixed(1)})` : '얻는 곳 모름' }; };
  const needT = r => [r.b != null ? `「${bookT(r.b).n}」 필요` : '', r.q ? `퀘스트 「${r.q}」 필요` : '', r.sp ? '전문가만 만들 수 있어요' : ''].filter(Boolean);
  function cell(o, w) {
    const id = o.id, on = o.w === w, m = MD[id]; let b = '', d = '', c = '', dt = '', uk = false;
    if (!has(id, w)) { const t = w === 'mkt' && !m.t ? '매물 없음' : w === 'get' && on ? '모름' : '–'; return `<button type="button" class="ce${t === '모름' ? ' uk on' : ''}" disabled data-n="${WS[w]}" aria-label="${WN[w]} ${t === '–' ? '안 돼요' : t}">${t === '–' ? t : `<b>${t}</b>`}</button>`; }
    if (w === 'shop') { const s = shopOf(id), k = on && P.at.get(id), p = (k && s.ps.find(x => x.z === k.z && x.x === k.x && x.y === k.y)) || s.ps[0]; b = s.x ? `<i class="lgx">${esc(curN(s.x.c).replace(/^(제.차 부흥용|찬란한 도구) /, ''))}</i><i class="smx">교환</i> ${num(curQ(s.x, o.q))}개` : num(s.u * o.q) + '길'; if (Array.isArray(p.c)) { d = p.c[1] ? `<i class="lgx">${p.c[0]} 우호도</i><i class="smx">우호</i> ${p.c[1]}단계` : `${p.c[0]} 우호부족`; c = 'fr'; } else if (p.c && /^(퀘스트|업적|지금은)/.test(p.c)) { d = p.c[0] === '지' ? '지금은 안 나와요' : '퀘스트 뒤에'; c = 'fr'; } else { d = esc(Z(p.z)[0]); c = 'pl'; } }
    if (w === 'mkt') { const v = mkt(id); if (v === undefined) { b = prBusy || !prFail ? '받는 중' : '값 모름'; uk = !on; } else b = num(v * o.q) + '길'; }
    if (w === 'get') { const g = (on && o.g) || gets(id)[0], t = TM(g); b = g[0] === 'm' ? '사냥' : g[0] === 'f' ? '낚시' : g[0] === 'g' ? (g[11] ? '정제' : g[6] ? '채집' : '캐기') : g[0] === 'd' ? '임무 보상' : OT[g[1]][1]; if (t) { d = twS(t, 'c'); c = 'tm'; dt = ' ' + tw(t, 'c'); } else { d = esc(g[0] === 'd' ? g[1] : g[0] === 'o' ? g[2] : Z(g[1])[0]); c = 'pl'; } }
    if (w === 'craft') b = `<i class="lgx">재료값</i> ${num(cost(P.l, id, 'craft') * o.q)}길`;
    return `<button type="button" class="ce w-${w}${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-n="${WS[w]}" data-id="${id}" data-w="${w}" aria-label="${esc(nm(id))} ${WN[w]}"><b class="n">${b}</b>${d && (on || c !== 'pl') ? `<em class="${c}"${dt}>${d}</em>` : ''}</button>`;
  }
  const hvI = o => `<label class="hv"><span>가진 수</span><input inputmode="numeric" maxlength="4" placeholder="0" value="${L().hv[o.id] || ''}" data-hv="${o.id}" aria-label="${esc(nm(o.id))} 가진 개수"></label>`;
  const row = o => `<div class="r" data-k="${o.id}" role="radiogroup" aria-label="${esc(nm(o.id))}"><div class="nm">${ico(o.id)}<b title="${esc(nm(o.id))}">${esc(nm(o.id))}</b><span class="n">×${num(o.q0)}</span>${o.q && o.q < o.q0 ? `<em class="n">${num(o.q)}개 더</em>` : ''}${hvI(o)}</div>${o.q ? WAYS.map(w => cell(o, w)).join('') : '<div class="hok">다 있어요</div>'}</div>`;
  const stepper = (id, q, a) => `<span class="stp"><button type="button" data-q="-1" ${a}="${id}" aria-label="하나 줄이기">−</button><input inputmode="numeric" maxlength="4" value="${q}" data-qi="${id}" ${a}="${id}" aria-label="${esc(nm(id))} 개수"><button type="button" data-q="1" ${a}="${id}" aria-label="하나 늘리기">+</button></span>`;
  function ask() {
    const e = $('.askw'); if (!askId) { e.innerHTML = ''; return; } if (!IDX) return; if (!POS.has(askId)) { e.innerHTML = '<div class="card ask"><div class="tx"><h2>만들 수 있는 물건이 아니에요</h2><p>레시피가 없는 물건은 리스트에 넣을 수 없어요.</p></div><div class="ac"><button type="button" class="btn g" data-ax>닫기</button></div></div>'; return; }
    const k = POS.get(askId), l = IDX.l[k], j = Math.floor(l / 1000), lv = l % 1000, l1 = L(), full = l1.it.length >= MAXI && !l1.it.some(x => x[0] === askId);
    e.innerHTML = `<div class="card ask" role="group" aria-label="리스트에 넣기">${ico(askId)}<div class="tx"><h2>${esc(jo(nm(askId), '을', '를'))} 리스트에 넣을까요?</h2><p>${IDX.J[j]}${lv ? ' ' + lv : ''}</p></div>${stepper(askId, askQ, 'data-ai')}<div class="ac"><button type="button" class="btn" data-ay ${full ? 'disabled' : ''}>「${esc(l1.n)}」에 넣기</button>${S.L.length < MAXL ? '<button type="button" class="btn g" data-an>새 리스트에 넣기</button>' : ''}<button type="button" class="btn g" data-ax>안 넣을래요</button></div></div>`;
  }
  const keep = fn => { const a = document.activeElement, k = a && root.contains(a) && ['data-hv', 'data-qi'].find(k => a.hasAttribute(k)), v = k && a.getAttribute(k); fn(); if (k) { const e = $(`.v1 [${k}="${v}"]`); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); e.select(); } } };
  function redraw() { tabs(); draw(); wantPrices(); }
  function draw() { if (!root || !root.isConnected) return; keep(draw0); }
  function draw0() {
    note(); ask(); const v1 = $('.v1'), v2 = $('.v2'), l = L(), ids = l.it.map(x => x[0]), ri = $('.ri'), dock = $('.dock');
    if (!IDX) { v2.hidden = true; v1.hidden = false; dock.hidden = true; ri.innerHTML = ldS === 'er' ? '<div class="card emp"><b>자료를 못 받았어요</b>인터넷 연결을 확인해 주세요<br><button type="button" class="btn" data-re>다시 받기</button></div>' : '<div class="card emp">자료를 받는 중이에요</div>'; return; }
    const ok = l.it.filter(x => POS.has(x[0])); if (ok.length !== l.it.length) { l.it = ok; wrS(); return draw0(); }
    if (!ids.length) S.go = 0;
    v1.hidden = !!S.go; v2.hidden = !S.go; $('.its').innerHTML = l.it.map(([id, q]) => { const k = POS.get(id), a = IDX.l[k], r = PD[id] && PD[id].r, lv = a % 1000, nd = r ? needT(r) : []; return `<li>${ico(id)}<b title="${esc(nm(id))}">${esc(nm(id))}</b><button type="button" class="x" data-rm="${id}" aria-label="${esc(nm(id))} 빼기"></button><div class="lo"><span>${IDX.J[Math.floor(a / 1000)]}${lv ? ' ' + lv : ''}${r && r.y > 1 ? ` · 한 번에 ${r.y}개` : ''}</span>${stepper(id, q, 'data-i')}</div>${nd.length ? `<p class="nd">${esc(nd.join(' · '))}</p>` : ''}</li>`; }).join('') || '<li class="em">이름을 찾아 넣으면 재료를 끝까지 풀어 드려요.</li>';
    if (!ids.length) { P = null; dock.hidden = true; ri.innerHTML = '<div class="card emp"><b>만들 물건을 먼저 넣어 주세요</b>재료마다 상점 · 장터 · 구하기 · 직접 만들기 중에 고르고, 들를 곳을 지도로 이어 드려요.</div>'; return; }
    if (!ready(ids)) { P = null; dock.hidden = true; const h = ldS === 'mr' ? '<div class="card emp"><b>재료 자료를 못 받았어요</b><button type="button" class="btn" data-re>다시 받기</button></div>' : '<div class="card emp">재료를 푸는 중이에요</div>'; if (S.go) v2.innerHTML = h; else ri.innerHTML = h; if (ldS !== 'mr' && ldS !== 'm') { ldS = 'm'; ensure(ids).then(() => { ldS = ''; draw(); wantPrices(); }, () => { ldS = 'mr'; draw(); }); } return; }
    ldS = ''; P = plan(S.go ? Object.assign({}, l, { w: Object.assign({}, S.fz, l.w) }) : l); P.at = new Map(); P.tr.forEach(g => g.st.forEach(s => s.it.forEach(o => P.at.set(o.id, s)))); if (S.go) return go();
    const n = Object.keys(l.w).filter(i => P.mats.concat(P.mid).some(o => o.id === +i)).length;
    if (!$('.stg')) ri.innerHTML = '<div class="ch"><h2>어떻게 구할까요</h2></div><div class="stg" role="radiogroup" aria-label="어떻게 구할까요"></div><div class="ch"><h2>하나씩 바꾸기</h2><span class="own"></span></div><div class="card"><div class="mt"></div></div>';
    $('.stg').innerHTML = ST.map(([p, t]) => { const s = p === l.p && !n ? P : plan(Object.assign({}, l, { p, w: {}, ck: {} })), tn = s.tr.filter(x => x.w).length, cu = Object.keys(s.cu).length, all = s.miss && s.miss === s.mats.filter(o => o.q && o.w === 'mkt').length, un = s.miss ? (prBusy || !prFail ? '값을 받는 중' : '값을 못 받았어요') : ''; return `<button type="button" class="sc${p === l.p ? ' on' : ''}" role="radio" aria-checked="${p === l.p}" data-p="${p}"><i></i><h3>${t}</h3>${all && !s.gil ? `<span class="big q">${un}</span>` : `<span class="big">${s.miss ? '<small>약 </small>' : ''}${num(s.gil)}<small>길</small></span>`}<p>${s.tr.length}곳 들러요${tn ? ` · 시간 맞춰 갈 곳 ${tn}곳` : ''}${cu ? ` · 화폐 ${cu}가지` : ''}</p></button>`; }).join('');
    $('.own').textContent = n ? `${n}가지를 직접 바꿨어요` : '칸을 누르면 그 재료만 바뀌어요';
    flip(() => { $('.mt').innerHTML = '<div class="hd"><span>재료<i style="font-style:normal">가진 수</i></span><span>상점에서 사기</span><span>장터에서 사기</span><span>구하기</span><span>직접 만들기</span></div>' + P.mats.map(row).join('') + (P.mid.length ? '<div class="sec">내가 만들 중간 재료</div>' + P.mid.map(row).join('') : ''); });
    dock.hidden = false; $('.pf').textContent = P.miss ? '약 ' : ''; roll($('.tot'), P.gil); $('.dock .k').textContent = P.tr.length ? `${P.tr.length}곳 들러요` : '재료가 다 있어요'; note();
  }

  /* ---------- 다녀오기: 순서는 출발할 때 정하고 안 바꿈 ---------- */
  const legIt = l => l.st.flatMap(s => s.it), dnL = l => legIt(l).every(o => L().ck[o.id]);
  let all = false, spun = '';
  function go() {
    if (!T || T.c !== S.c) { T = P.tr; T.c = S.c; }
    const v2 = $('.v2'); if (!$('.ln')) v2.innerHTML = '<div class="card lnw"><div class="ln"></div></div><div class="vb"><button type="button" data-bk>← 구하는 방법 다시 고르기</button><button type="button" data-all></button></div><div class="gob"></div>';
    $('[data-all]').textContent = all ? '한 곳씩 보기' : '지도 모두 펼쳐 보기'; $('[data-all]').hidden = !T.length; $('.lnw').hidden = all; line();
    const c = $('.sn.on'), w = $('.lnw'); if (c) w.scrollTo({ left: c.offsetLeft - w.clientWidth / 2 + c.offsetWidth / 2, behavior: RM() ? 'auto' : 'smooth' });
    if (T.some(l => l.z)) zoomer(); if (all && T.length) every(); else leg();
  }
  const atI = () => { const i = T.findIndex(l => l.k === S.at); return i < 0 ? T.length : i; };
  function line() {
    const N = T.length, at = atI(), now = Date.now(); T.forEach(l => l.tm && tmLeg(l, now));
    $('.ln').innerHTML = T.map((l, i) => `<button type="button" class="sn${dnL(l) ? ' dn' : ''}${i === at ? ' on' : ''}${i && dnL(T[i - 1]) ? ' pv' : ''}" data-at="${esc(l.k)}"${i === at ? ' aria-current="step"' : ''}><i class="n">${i + 1}</i><b>${esc(l.zn)}</b>${l.w ? `<em${l.w.open ? ' class="o"' : ''}>${twS(l.tm, 's')}</em>` : ''}</button>`).join('') + `<button type="button" class="sn${at === N ? ' on' : ''}${T.every(dnL) ? ' pv' : ''}" data-at="end"${at === N ? ' aria-current="step"' : ''}><i>★</i><b>만들기</b></button>`;
  }
  const aeT = l => { const z = l.z && Z(l.z); return !z ? '' : l.ae ? l.ae.p ? `${jo(l.ae.p, '으로', '로')} 순간이동 · 도시 내 에테라이트 「${l.ae.n.replace(/ /g, '\u00a0')}」` : `${jo(l.ae.n, '으로', '로')} 순간이동하세요` : z[4] ? `${z[4]}에서 들어가요` : /^c1/.test(z[1]) ? '우주 개척 지역이에요' : ''; };
  const xy = s => `X ${s.x.toFixed(1)} · Y ${s.y.toFixed(1)}`;
  // 재료 한 줄 설명: [윗줄, 조건 줄]
  function why(o, s) {
    const g = o.g; if (o.w === 'mkt') { const v = mkt(o.id); return [v == null ? '값을 못 받았어요' : `하나 ${num(v)}길`]; }
    if (o.w === 'shop') { const h = shopOf(o.id); return [h.x ? `${BASE.K[h.x.c][0]} ${num(h.x.a)}개로 ${h.x.n > 1 ? h.x.n + '개씩 ' : ''}바꿔요` : `하나 ${num(h.u)}길`, rankT(o.sc)]; } if (!g) return ['어디서 나오는지 아직 몰라요'];
    if (g[0] === 'g') return [`${g[6] ? '원예가' : '광부'} 레벨 ${g[4]}${g[5] ? ' ' + '★'.repeat(g[5]) : ''}${g[11] ? ` · 「${g[11]}」 소장품을 정제해요` : ''}`, g[10] ? `「${g[10]}」을 읽어야 보여요` : '']; if (g[0] === 'f') return [`어부 레벨 ${g[4]}${g[10] ? ' · 작살 낚시' : g[6] ? ` · 미끼 ${g[6]}` : ''}`, g[9] ? '날씨가 맞아야 낚여요' : ''];
    if (g[0] === 'm') return [`레벨 ${g[4] || '?'} 마물`]; if (g[0] === 'd') return [g[2] ? `${g[2]}에게서 나와요`.replace('상자에게서', '상자에서').replace('보상에게서', '보상으로') : '보상으로 나와요', s.ot && s.ot.length ? `${s.ot.slice(0, 2).join(' · ')}에서도 나와요` : '']; return [OD[g[1]](g[2], g[3])];
  }
  const pay = o => o.x ? `${img(BASE.K[o.x[0]][1], 's')}${num(o.x[1])}` : o.w === 'mkt' && mkt(o.id) == null ? '' : o.c ? num(o.c) + '길' : '';
  const ti = (o, s) => { const [a, b] = why(o, s), c = !!L().ck[o.id]; return `<div class="ti${c ? ' dn' : ''}" data-ck="${o.id}" role="checkbox" tabindex="0" aria-checked="${c}">${ico(o.id)}<div style="min-width:0"><b title="${esc(nm(o.id))}"><span class="stk">${esc(nm(o.id))}</span> <span class="q n">×${num(o.q)}</span></b><p>${esc(a)}</p>${b ? `<p class="fr">${esc(b)}</p>` : ''}</div><span class="pr n">${pay(o)}</span><span class="ck${c ? ' on' : ''}"></span></div>`; };
  const NOTE = { mkt: '가까운 도시의 장터 게시판에서<br>한 번에 사면 돼요', d: '임무 찾기로 들어가서<br>보상 상자를 확인하세요', o: '지도에서 갈 곳이 정해져 있지<br>않은 재료예요', u: '구하는 곳을 아직 모르는<br>재료예요' };
  const alB = l => { const L1 = l.st.filter(s => s.t === 'g' && s.tm); if (!L1.length) return ''; const G = window.JamGathAlarm, on = G && L1.every(s => G.has(s.g[7])); return `<button type="button" class="tag al${on ? ' on' : ''}" data-galarm="craft" aria-pressed="${!!on}">🔔 ${on ? '알람 켜짐' : '알람 켜기'}</button>`; };
  function leg() {
    const N = T.length, at = atI(), b = $('.gob'), k = S.c + '|' + S.at; if (at === N) { spun = k; return craft(b); } const l = T[at], nx = T.findIndex((x, i) => i > at && !dnL(x)), fr = T.findIndex(x => !dnL(x)), to = nx >= 0 ? nx : fr >= 0 && fr < at ? fr : N, mv = spun !== k; spun = k;
    const g = legIt(l).reduce((a, o) => a + (o.x ? 0 : o.c), 0), cu = {}; legIt(l).forEach(o => { if (o.x) cu[o.x[0]] = (cu[o.x[0]] || 0) + o.x[1]; }); const st = mv ? 0 : ($('.todo') || {}).scrollTop, sum = (g ? [num(g) + '길'] : []).concat(Object.entries(cu).map(([c, n]) => `${curN(c)} ${num(n)}개`));
    const right = `<span class="no n">${N}곳 중 ${at + 1}번째</span><h2 title="${esc(l.zn)}">${esc(l.zn)}</h2>${l.z ? aeT(l) ? `<p class="ae"><i></i>${esc(aeT(l))}</p>` : '' : ''}${l.w ? `<div class="tg"><span class="tag t n">에오르제아 ${etT(l.w.sm)}~${etT(l.w.em)}</span><span class="tag ${l.w.open ? 'ok' : 't'}" ${tw(l.tm, 'l')}>${twS(l.tm, 'l')}</span>${alB(l)}</div>` : ''}<div class="todo">${l.st.map((s, j) => `${l.z ? `<div class="sp"><span class="c n">${j + 1}</span><b>${esc(s.n)}</b><span class="n xy">${xy(s)}</span></div>` : ''}${s.it.map(o => ti(o, s)).join('')}`).join('')}</div>${sum.length ? `<div class="sp" style="padding:0 0 12px"><span>여기서 쓸 돈</span><b class="n" style="margin-left:auto">${sum.join(' · ')}</b></div>` : ''}<button type="button" class="btn" data-nx="${to === N ? 'end' : esc(T[to].k)}">${dnL(l) ? '' : '다 챙겼어요 · '}다음은 ${to === N ? '만들기' : esc(T[to].zn)}</button>`;
    const pn = $('.gob .pn'); if (!mv && pn && $('.gob .go')) { pn.innerHTML = right; const t = $('.todo'); if (t) t.scrollTop = st || 0; $$('.gob .pin').forEach((p, j) => p.classList.toggle('dn', l.st[j] && l.st[j].it.every(o => L().ck[o.id]))); return; } // 체크만 바뀜: 지도는 그대로
    b.innerHTML = `<div class="go"><div>${l.z ? mapH(l, 'bm') : `<div class="mb">${wi(l.t)}<p>${NOTE[l.t]}</p></div>`}</div><section class="card pn in">${right}</section></div>`; maps();
  }
  function craft(b) {
    const rest = T.flatMap(legIt).filter(o => !L().ck[o.id]).length, st = P.mid.filter(o => o.n).map(o => ({ id: o.id, n: o.n, r: o.r })).concat(P.top.map(t => ({ id: t.id, n: t.n, r: t.r, f: 1 })));
    b.innerHTML = `<div class="go"><div class="card cw"><h3>이 순서로 만들어요</h3><ol>${st.map((s, i) => { const k = [], bk = s.r.b != null && bookT(s.r.b), nd = [bk ? `「${bk.n}」 필요 · ${bk.t}` : '', s.r.q ? `퀘스트 「${s.r.q}」 필요` : '', s.r.sp ? '전문가만 만들 수 있어요' : ''].filter(Boolean); for (let x = 0; x < s.r.i.length; x += 2) if (!isCry(s.r.i[x])) k.push(`${nm(s.r.i[x])} ×${num(s.r.i[x + 1] * s.n)}`); return `<li><span class="no n">${i + 1}</span>${ico(s.id)}<div style="min-width:0"><b title="${esc(nm(s.id))}">${esc(nm(s.id))} ×${num(s.n * s.r.y)}</b><p>${esc(k.join(', '))}</p>${nd.map(t => `<p class="bk1">${esc(t)}</p>`).join('')}</div><span class="jn${s.f ? ' fin' : ''}">${jobOf(s.r)}${s.r.l ? ' ' + s.r.l : ''}${s.r.s ? ' ' + '★'.repeat(s.r.s) : ''}</span></li>`; }).join('')}</ol></div>
      <section class="card pn in"><span class="no">마지막</span><h2>${rest ? '아직 남은 재료가 있어요' : '재료를 다 모았어요'}</h2><p class="ae">${rest ? rest + '가지를 더 챙기면 만들 수 있어요' : '이 순서대로 만들면 돼요'}</p><div class="todo">${P.cry.length ? `<div class="sp" style="padding-left:10px"><b>크리스탈도 확인하세요</b></div><div class="crs">${P.cry.map(c => `<span>${ico(c.id, 's')}${esc(nm(c.id))} <b class="n">×${num(c.q)}</b></span>`).join('')}</div>` : ''}</div>${rest ? `<button type="button" class="btn" data-at="${esc(T[T.findIndex(x => !dnL(x))].k)}">남은 재료 챙기러 가기</button>` : '<button type="button" class="btn" data-fin>다 만들었어요</button>'}</section></div>`;
  }
  // 지도 모두 펼쳐 보기
  function every() {
    const b = $('.gob'), li = l => l.st.flatMap((s, j) => s.it.map(o => { const c = !!L().ck[o.id]; return `<li class="${c ? 'dn' : ''}"><span class="no n">${j + 1}</span>${ico(o.id)}<div style="min-width:0"><b title="${esc(nm(o.id))}"><span class="stk">${esc(nm(o.id))}</span> <span class="n">×${num(o.q)}</span></b><p>${esc([l.z && s.t !== 'g' ? s.n : why(o, s)[0], l.z ? xy(s) : '', o.x ? `${curN(o.x[0])} ${num(o.x[1])}개` : o.c ? num(o.c) + '길' : ''].filter(Boolean).join(' · '))}</p></div><button type="button" class="ck${c ? ' on' : ''}" data-ck="${o.id}" aria-pressed="${c}" aria-label="${esc(nm(o.id))} 챙겼어요"></button></li>`; })).join('');
    if ($('.gob .tr')) { T.forEach((l, i) => { const e = b.querySelector(`[data-leg="${i}"]`); e.querySelector('ul').innerHTML = li(l); e.querySelectorAll('.pin').forEach((p, j) => p.classList.toggle('dn', l.st[j].it.every(o => L().ck[o.id]))); }); return; } spun = '';
    b.innerHTML = `<div class="tr">${T.map((l, i) => `<article class="card lg" data-leg="${i}"><header><i class="n">${i + 1}</i><div><h3>${esc(l.zn)}</h3><p title="${esc(aeT(l))}">${esc(l.t === 'mkt' ? '가까운 도시에서 한 번에 사요' : l.z ? aeT(l) : l.t === 'd' ? '임무 찾기로 들어가요' : l.t === 'u' ? '아직 몰라요' : '갈 곳이 정해져 있지 않아요')}</p></div>${l.w ? `<span class="tag ${l.w.open ? 'ok' : 't'}" ${tw(l.tm, 'c')}>${twS(l.tm, 'c')}</span>` : ''}</header>${l.z ? mapH(l, '') : ''}<ul>${li(l)}</ul></article>`).join('')}</div>`; maps();
  }

  /* ---------- 지도 (book.js 의 JamMapZoom 과 같은 짜임) ---------- */
  let zmP = null;
  function zoomer() { const on = () => { if (root && window.JamMapZoom) window.JamMapZoom.on(root); }; if (window.JamMapZoom) return on(); (zmP = zmP || new Promise((ok, no) => { const s = document.createElement('script'); s.src = './book.js?v=' + VER; s.onload = ok; s.onerror = () => { zmP = null; no(); }; document.head.appendChild(s); })).then(on, () => {}); }
  const pc = (v, z) => (v - 1) * Z(z)[2] / 100 / 41 * 100, RO = window.ResizeObserver ? new ResizeObserver(E => E.forEach(e => fit(e.target))) : null;
  const mapH = (l, c) => { const ln = (l.ae ? [l.ae] : []).concat(l.st).map(p => pc(p.x, l.z).toFixed(2) + ',' + pc(p.y, l.z).toFixed(2)).join(' '); return `<div class="jm jmz ${c}" data-k="ch${l.z}${c}" data-v="0,0,100,100" data-lk="${esc(l.k)}"><div class="jmz-l"><img src="${MAPURL(Z(l.z)[1])}" alt="${esc(l.zn)} 지도" loading="lazy" draggable="false"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline class="a" points="${ln}"/><polyline class="b" points="${ln}"/></svg>${l.ae ? `<span class="aeb" data-x="${l.ae.x}" data-y="${l.ae.y}"><i></i><em>${esc(l.ae.n)}</em></span>` : ''}${l.st.map((s, j) => `<span class="pin${s.it.every(o => L().ck[o.id]) ? ' dn' : ''}" data-x="${s.x}" data-y="${s.y}"><b>${j + 1}</b><em>${esc(s.n)}</em></span>`).join('')}</div><button type="button" class="jmz-0">원래 크기</button></div>`; };
  function maps() { if (RO) RO.disconnect(); $$('.jm').forEach(e => { fit(e); if (RO) RO.observe(e); }); }
  function fit(el) {
    const w = el.clientWidth, h = el.clientHeight, l = T && T.find(x => x.k === el.dataset.lk); if (!w || !h || !l || el._s === w + 'x' + h) return; el._s = w + 'x' + h; const big = el.classList.contains('bm'), pad = big ? w > 600 ? 110 : 70 : 62, mx = big ? w > 600 ? 1.5 : 2.4 : 2.6, B = Math.max(w, h);
    const E = [...el.querySelectorAll('.pin,.aeb')], Q = E.map(e => [pc(+e.dataset.x, l.z), pc(+e.dataset.y, l.z)]), X = Q.map(q => q[0]), Y = Q.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y);
    const s = Math.max(1, Math.min(mx, (w - pad * 2) / Math.max(1, (x1 - x0) * B / 100), (h - pad * 2) / Math.max(1, (y1 - y0) * B / 100))), sx = w / (B * s) * 100, sy = h / (B * s) * 100, cl = (v, m) => Math.min(Math.max(0, v), m), vx = cl((x0 + x1) / 2 - sx / 2, 100 - sx), vy = cl((y0 + y1) / 2 - sy / 2, 100 - sy);
    el.dataset.v = [vx, vy, sx, sy].map(v => v.toFixed(3)).join(); el.querySelectorAll('.jmz-l>img,.jmz-l>svg').forEach(i => { i.style.cssText = `left:${-vx / sx * 100}%;top:${-vy / sy * 100}%;width:${1e4 / sx}%;height:${1e4 / sy}%`; });
    if (window.JamMapZoom) { el.querySelector('.jmz-l').style.cssText = window.JamMapZoom.sty(el.dataset.k); el.classList.toggle('zd', !!window.JamMapZoom.cls(el.dataset.k)); }
    const N = E.map((e, i) => { const px = (Q[i][0] - vx) / sx * 100, py = (Q[i][1] - vy) / sy * 100; e.style.left = px + '%'; e.style.top = py + '%'; return { e, x: px * w / 100, y: py * h / 100, m: e.querySelector('em') }; });
    // 이름표: 핀 · 다른 이름표와 안 겹치는 자리(아래 → 위 → 오른쪽 → 왼쪽)
    const R = N.map(n => [n.x - 16, n.y - 16, n.x + 16, n.y + 16]), ov = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    N.reverse().sort((a, b) => a.e.classList.contains('aeb') - b.e.classList.contains('aeb')).forEach(n => { const mw = n.m.offsetWidth, mh = 22; let b = null; [['', -mw / 2, 20], ['pu', -mw / 2, -20 - mh], ['pr0', 21, -mh / 2], ['pl0', -21 - mw, -mh / 2], ['pr0 u2', 14, -36], ['pl0 u2', -14 - mw, -36], ['pr0 d2', 14, 14], ['pl0 d2', -14 - mw, 14]].forEach(([c, dx, dy], i) => { const r = [n.x + dx, n.y + dy, n.x + dx + mw, n.y + dy + mh]; let p = i * 4; R.forEach(q => { p += ov(r, q); }); p += (Math.max(0, 4 - r[0]) + Math.max(0, r[2] - w + 4) + Math.max(0, 4 - r[1]) + Math.max(0, r[3] - h + 4)) * 30; if (!b || p < b.p) b = { p, c, r }; }); n.m.className = b.c; R.push(b.r); });
  }

  /* ---------- 찾기 ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join(''); let NC = null;
  function find(v) {
    v = v.replace(/\s/g, '').toLowerCase(); if (!v || !IDX) return []; const c = /^[ㄱ-ㅎ]+$/.test(v), A = c ? NC || (NC = NK.map(cho)) : NK, r = [];
    for (let i = 0; i < A.length; i++) { const k = A[i].indexOf(v); if (k >= 0) r.push([k ? 1 : 0, A[i].length, i]); } return r.sort((a, b) => a[0] - b[0] || a[1] - b[1] || b[2] - a[2]).slice(0, 40).map(x => x[2]);
  }
  function search() {
    const box = $('.sb'), q = box.querySelector('input'), r = box.querySelector('.sr'); let k = 0, F = [];
    const dr = () => { F = find(q.value); k = Math.min(k, Math.max(0, F.length - 1)); r.innerHTML = !q.value.trim() ? '<p>만들 물건 이름을 적어 주세요. 초성으로도 찾아요.</p>' : F.length ? F.map((i, n) => `<button type="button" role="option" class="${n === k ? 'on' : ''}" aria-selected="${n === k}" data-a="${IDS[i]}" tabindex="-1">${img(IDX.c[i])}<b>${esc(NAMES[i])}</b><span>${IDX.J[Math.floor(IDX.l[i] / 1000)]}${IDX.l[i] % 1000 ? ' ' + IDX.l[i] % 1000 : ''}</span></button>`).join('') : '<p>찾는 물건이 없어요.</p>'; };
    const op = o => { r.hidden = !o; q.setAttribute('aria-expanded', o); if (o) dr(); }, pick = id => { q.value = ''; op(false); addItem(id); };
    q.onfocus = () => op(true); q.oninput = () => { k = 0; op(true); r.scrollTop = 0; }; q.onblur = () => setTimeout(() => { if (root && !box.contains(document.activeElement)) op(false); }, 120);
    q.onkeydown = e => { if (e.isComposing) return; if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && F.length) { e.preventDefault(); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + F.length) % F.length; dr(); const o = r.querySelector('.on'); if (o) o.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && F.length) { e.preventDefault(); pick(IDS[F[k]]); } else if (e.key === 'Escape') { op(false); q.blur(); } };
    r.onmousedown = e => e.preventDefault(); r.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { pick(+b.dataset.a); q.blur(); } };
  }
  function addItem(id, q) { if (PD[id]) return put(id, q); ensure([id]).catch(() => {}).then(() => { if (root) put(id, q); }); }
  function put(id, q) {
    const l = L(), e = l.it.find(x => x[0] === id); if (!e && l.it.length >= MAXI) { toast(`한 리스트에는 ${MAXI}가지까지 넣을 수 있어요`); return false; } const y = PD[id] ? PD[id].r.y : 1; q = q || y;
    if (e) e[1] = Math.min(MAXN, e[1] + q); else l.it.push([id, q]); S.go = 0; T = null; touch(); draw(); wantPrices(); toast(jo(nm(id), '을', '를') + ' 넣었어요'); return true;
  }
  const top0 = () => { const s = sc(); if (s) s.scrollTo({ top: 0 }); };

  /* ---------- 누르기 ---------- */
  function bell() {
    const l = T[atI()], N = l ? l.st.filter(s => s.t === 'g' && s.tm) : [], H = window.JamHub && window.JamHub.gathAlarm; if (!N.length) return;
    (window.JamGathAlarm ? Promise.resolve(window.JamGathAlarm) : H ? H() : Promise.reject()).then(G => {
      const on = N.every(s => G.has(s.g[7])); N.forEach((s, i) => { const g = s.g, q = i < N.length - 1; if (on) G.remove(g[7], q); else if (!G.has(g[7])) G.add({ id: g[7], t: g[8].slice(), up: g[9], z: g[1], x: g[2], y: g[3], kind: g[10] ? 'legendary' : g[11] ? 'ephemeral' : 'unspoiled', items: s.it.map(o => ({ id: o.id, ko: nm(o.id), icon: icn(o.id) })) }, { [g[1]]: { ko: Z(g[1])[0] } }, null, false); });
      toast(on ? '알람을 지웠어요' : '알람을 걸었어요 · 오른쪽 위 🔔 에서 바꿀 수 있어요'); if (root && S.go) { line(); leg(); }
    }).catch(() => toast('알람을 못 불러왔어요'));
  }
  function setQ(el, v) { v = Math.min(MAXN, Math.max(1, parseInt(v, 10) || 1)); if (el.hasAttribute('data-ai')) { askQ = v; ask(); return; } const x = L().it.find(x => x[0] === +el.getAttribute('data-i')); if (!x || x[1] === v) { draw(); return; } x[1] = v; T = null; touch(); draw(); }
  function click(e) {
    const q = s => e.target.closest(s), l = L(); let b;
    if (menu && !q('.lm') && !q('[data-mn]')) { menu = false; tabs(); }
    if (q('[data-undo]')) { const f = toFn; toFn = null; $('.toast').classList.remove('on'); if (f) f(); return; }
    if (q('[data-pr]')) { prFail = false; wantPrices(true); return; } if (q('[data-re]')) { ldS = ''; start(); return; }
    if (q('[data-mn]')) { menu = !menu; tabs(); return; } if (q('[data-rn]')) { menu = false; ren = true; tabs(); return; }
    if (q('[data-cp]')) { menu = false; if (S.L.length >= MAXL) { tabs(); toast(`리스트는 ${MAXL}개까지 만들 수 있어요`); return; } const c = Object.assign(JSON.parse(JSON.stringify(l)), { i: uidN(), n: (l.n + ' 복사').slice(0, 20), ck: {} }); S.L.splice(S.L.indexOf(l) + 1, 0, c); S.c = c.i; S.go = 0; T = null; touch(c); redraw(); return; }
    if (q('[data-dl]')) { menu = false; const i = S.L.indexOf(l); S.L.splice(i, 1); if (l.u) S.d[l.i] = Date.now(); if (!S.L.length) S.L.push(Object.assign(newL('내 리스트'), { u: 0 })); S.c = S.L[Math.min(i, S.L.length - 1)].i; S.go = 0; T = null; wrS(); push(700); redraw(); toast(`「${l.n}」 리스트를 지웠어요`, '되돌리기', () => { delete S.d[l.i]; S.L = S.L.filter(x => x.u || x.it.length); S.L.splice(i, 0, l); S.c = l.i; touch(l); redraw(); }); return; }
    if (q('[data-nw]')) { let n = S.L.length + 1; while (S.L.some(x => x.n === '리스트 ' + n)) n++; const c = newL('리스트 ' + n); S.L.push(c); S.c = c.i; S.go = 0; T = null; touch(c); redraw(); return; }
    if (b = q('[data-l]')) { if (b.dataset.l !== S.c) { S.c = b.dataset.l; S.go = 0; T = null; wrS(); redraw(); } return; }
    if (q('[data-ax]')) { askId = 0; ask(); return; } if (q('[data-ay]')) { const i = askId; askId = 0; addItem(i, askQ); return; } if (q('[data-an]')) { const i = askId, c = newL(nm(i).slice(0, 20)); askId = 0; S.L.push(c); S.c = c.i; addItem(i, askQ); tabs(); return; }
    if (b = q('[data-q]')) { const i = b.parentNode.querySelector('input'); setQ(b, (+i.value || 0) + +b.dataset.q * (e.shiftKey ? 10 : 1)); return; }
    if (b = q('[data-rm]')) { l.it = l.it.filter(x => x[0] !== +b.dataset.rm); T = null; touch(); draw(); return; }
    if (b = q('[data-p]')) { l.p = b.dataset.p; l.w = {}; T = null; touch(); draw(); return; }
    if (b = q('.ce[data-w]')) { if (P && wayOf(P.l, +b.dataset.id) === b.dataset.w) return; l.w[b.dataset.id] = b.dataset.w; T = null; touch(); draw(); return; }
    if (q('[data-st]')) { S.go = 1; S.fz = Object.fromEntries(P.mats.concat(P.mid).map(o => [o.id, o.w])); // 다니는 동안 값이 바뀌어도 고른 방법은 그대로
      all = false; T = P.tr; T.c = S.c; const f = T.find(x => !dnL(x)); S.at = f ? f.k : 'end'; spun = ''; wrS(); draw(); top0(); return; }
    if (b = q('[data-at]')) { S.at = b.dataset.at; all = false; wrS(); draw(); return; }
    if (q('[data-all]')) { all = !all; draw(); return; } if (q('[data-galarm]')) { bell(); return; }
    if (b = q('[data-ck]')) { const i = b.dataset.ck, on = !l.ck[i], w = b.closest('.ti,li') || b; if (on) l.ck[i] = 1; else delete l.ck[i]; touch(); w.classList.toggle('dn', on); (b.matches('.ck') ? b : b.querySelector('.ck')).classList.toggle('on', on); clearTimeout(ckT); ckT = setTimeout(draw, RM() ? 0 : 340); return; }
    if (b = q('[data-nx]')) { const g = T[atI()]; if (g) legIt(g).forEach(o => { l.ck[o.id] = 1; }); touch(); $$('.ti').forEach(t => { t.classList.add('dn'); t.querySelector('.ck').classList.add('on'); }); const to = b.dataset.nx; clearTimeout(ckT); ckT = setTimeout(() => { S.at = to; wrS(); draw(); if (innerWidth < 861) top0(); }, RM() ? 0 : 380); return; }
    if (q('[data-bk]')) { S.go = 0; wrS(); draw(); top0(); return; }
    if (q('[data-fin]')) { l.ck = {}; l.hv = {}; S.go = 0; T = null; touch(); draw(); top0(); toast('수고하셨어요. 리스트는 그대로 남겨 뒀어요'); }
  }
  let ckT = 0;
  function change(e) {
    const t = e.target; if (t.matches('[data-qi]')) setQ(t, t.value);
    else if (t.matches('[data-hv]')) { const v = Math.min(MAXN, Math.max(0, parseInt(t.value, 10) || 0)), l = L(); if (v) l.hv[t.dataset.hv] = v; else delete l.hv[t.dataset.hv]; T = null; touch(); draw(); }
    else if (t.matches('[data-ren]')) { const l = L(), n = t.value.trim().slice(0, 20); if (n && n !== l.n) { l.n = n; touch(); } }
  }
  function key(e) {
    const t = e.target; if (t.matches('[data-ren]')) { if (e.key === 'Enter' && !e.isComposing) t.blur(); if (e.key === 'Escape') { t.value = L().n; t.blur(); } return; }
    if (t.matches('[data-hv],[data-qi]') && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); change({ target: t }); return; }
    if (t.classList.contains('ti') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); t.click(); } if (e.key === 'Escape' && menu) { menu = false; tabs(); }
  }
  function tickT() { if (!root || !root.isConnected || !root.offsetParent) return; $$('[data-tw]').forEach(e => { const [h, u, k] = e.dataset.tw.split('|'), t = twS([h.split('.').map(Number), +u], k); if (e.textContent !== t) { e.textContent = t; if (e.classList.contains('tag')) { const o = /^지금/.test(t); e.classList.toggle('ok', o); e.classList.toggle('t', !o); } } }); if (S.go && T && !all && $('.ln')) line(); }
  function start() { draw(); loadIdx().then(() => { ldS = ''; if (root) { redraw(); } }, () => { ldS = 'er'; draw(); }); }
  const onAuth = () => { if (root && (AU() ? String(AU().user.id) !== S.u || syS === 'lo' : syS !== 'lo')) pull(); }, onVis = () => { if (document.visibilityState === 'visible' && root && AU() && syS !== 'wt') pull(); };
  function mount(el, o) {
    addCss(); if (root !== el) { unmount(); root = el; rdS(); shell(); el.onclick = click; el.onchange = change; el.onkeydown = key; el.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-ren]')) { ren = false; setTimeout(() => root && tabs(), 0); } }); iv = setInterval(tickT, 20000); addEventListener('jam:auth', onAuth); document.addEventListener('visibilitychange', onVis); T = null; start(); pull(); }
    if (o && o.item) askItem(o.item);
  }
  function askItem(id) { askId = +id || 0; askQ = 1; S.go = 0; if (IDX) { draw(); if (POS.has(askId)) ensure([askId]).then(() => { if (askId === +id && askQ === 1 && PD[id].r.y > 1) { askQ = PD[id].r.y; ask(); } }, () => {}); } top0(); }
  function unmount() { if (!root) return; if (syT && syS === 'wt') { clearTimeout(syT); send(); } clearInterval(iv); clearTimeout(ckT); clearTimeout(prT); if (RO) RO.disconnect(); removeEventListener('jam:auth', onAuth); document.removeEventListener('visibilitychange', onVis); root.onclick = root.onchange = root.onkeydown = null; root.innerHTML = ''; root = null; prBusy = false; menu = ren = false; }
  window.JamCraftHelp = { mount, unmount, ask: askItem, _t: { loadIdx, ensure, plan, closure, setPrice: (id, v) => PC.set(mkScope().key + '|' + id, { t: Date.now(), v }) } };
})();
