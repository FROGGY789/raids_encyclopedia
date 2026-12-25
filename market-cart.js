/* market-cart.js — 💰 장터 「🛒 장바구니」 (6단계)
 *
 * market.js 가 장바구니 탭을 처음 열 때 받음. 모양은 제작 도우미(craft-helper.js)와 한 식구.
 *   위 카드: 담을 물건 찾기 · 담은 물건(만들 횟수 · 남는 돈) · 합계 · 「제작 도우미로 보내기」(새 리스트로)
 *   아래 표: 살 재료 × 서버(그 개수를 다 사는 값) · 가장 싼 칸 표시 · 「안 사고」(상점 · 채집 · 직접 만들기)
 *           체크 · 가진 만큼 개수 고치기 · 지금 싸요/비싸요(재료 트래킹 판단) · 지금 시세 · 복사 · 저장한 목록
 * 계산은 원본(don_duruwa design/dashboard.js cartPlan · cartText · refreshCartLive)과 같은 식.
 * 담은 목록은 market.js API.cart (localStorage jamkeon.mkt.cart), 체크 · 고친 수량 · 저장 목록은 여기서 따로 저장.
 * 판매자 · 구매자 이름은 안 씀 (가격 · 수량만).
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const HQ_OFF = 10000000, DKEY = 'jamkeon.mkt.cartDone', QKEY = 'jamkeon.mkt.cartQty', SVKEY = 'jamkeon.mkt.cartSaved';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const gil = v => v == null || !isFinite(v) ? '-' : Math.round(v).toLocaleString('ko-KR');
  const sgn = v => v == null || !isFinite(v) ? '-' : (v > 0 ? '+' : v < 0 ? '−' : '') + gil(Math.abs(v));
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const two = n => String(n).padStart(2, '0');
  const hhmm = ms => { const t = new Date(ms); return `${two(t.getHours())}:${two(t.getMinutes())}`; };
  const stamp = ms => { const t = new Date(ms); return `${t.getMonth() + 1}/${t.getDate()} ${hhmm(ms)}`; };
  const srcKind = s => s === '거래소' ? 'mb' : s === 'NPC' ? 'npc' : s === '직접 제작' ? 'mk' : s === '교환' ? 'ex' : /채집/.test(s || '') ? 'gt' : 'no';
  const GROUP = { npc: '🏪 NPC 상점', gt: '⛏️ 직접 채집', ex: '🪙 교환', no: '❓ 시세 없음' };

  const css = `
.mcart{--ink:#221d3d;--sub:#6b6585;--mute:#8a84a3;--line:#e9e5f4;--ln2:#f1eef8;--pri:#6d4fe0;--pri2:#5a3fd0;--ac2:#efedff;--acl:#d6cffc;--ok:#16a36a;--ok2:#0e7f52;--card:#fff;--soft:#f4f2fa;--time:#c93a70;--timeb:#fdeaf1;--ring:#c8c1e0;--dk:#221d3d;--dkh:#3a3363;
--c-shop:#a86500;--c-mkt:#2f6fc4;--c-get:#1c8a55;--c-craft:#6d4fe0;--b-shop:#fff3df;--b-mkt:#e6f0fc;--b-get:#e3f6ec;--b-craft:#efedff;--l-shop:#ecc98a;--l-mkt:#a3c6f0;--l-get:#8fd3b0;--l-craft:#c9bdf6;--e:cubic-bezier(.3,.8,.3,1);
color:var(--ink);font:500 14px/20px "Pretendard Variable",Pretendard,system-ui,sans-serif;word-break:keep-all;container:mcart/inline-size}
.mcart *{box-sizing:border-box}.mcart [hidden]{display:none!important}.mcart button,.mcart input{font:inherit;color:inherit}.mcart button{cursor:pointer}
.mcart button:focus-visible,.mcart input:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.mcart p,.mcart ul,.mcart h2{margin:0;padding:0}.mcart ul{list-style:none}.mcart .n{font-variant-numeric:tabular-nums}
.mcart .card{background:var(--card);border:0;border-radius:18px;box-shadow:0 1px 2px #221d3d0f,0 18px 44px -34px #2a2a6a88}
.mcart .ic{width:36px;height:36px;border-radius:8px;display:block;flex:none;overflow:hidden;background:var(--soft)}
.mcart .cb{border:0;height:44px;line-height:44px;padding:1px 20px 0;border-radius:13px;background:var(--dk);color:#fff;font-size:15px;font-weight:750;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;transition:background .18s,transform .12s}@media(min-resolution:1.9dppx){.mcart .cb{padding-top:0}}.mcart .cb:active{transform:scale(.98)}.mcart .cb.s{height:36px;line-height:36px;padding:1px 15px 0;border-radius:11px;font-size:13.5px}.mcart .cb.g{background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.mcart .qk{border:0;height:36px;line-height:35px;padding:1px 14px 0;border-radius:11px;background:var(--b-craft);color:var(--c-craft);font-size:13.5px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;transition:background .18s,color .18s}.mcart .qk.w{background:var(--soft);color:var(--sub)}.mcart .qk.m{background:var(--b-mkt);color:var(--c-mkt)}.mcart .qk[aria-expanded=true]{background:var(--pri);color:#fff}.mcart .qk:disabled{opacity:.6;cursor:wait}
.mcart .lk{border:0;background:none;padding:0;color:var(--pri2);font-weight:700;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
.mcart .x{border:0;background:none;width:26px;height:26px;padding:0;border-radius:8px;color:var(--mute);position:relative;flex:none}.mcart .x::before,.mcart .x::after{content:'';position:absolute;left:7.5px;right:7.5px;top:12.2px;height:1.6px;border-radius:2px;background:currentColor;transform:rotate(45deg)}.mcart .x::after{transform:rotate(-45deg)}
.mcart .ck{width:24px;height:24px;border-radius:8px;border:1.5px solid var(--ring);background:var(--card);padding:0;flex:none;position:relative;transition:background .18s,border-color .18s}.mcart .ck::before{content:'';position:absolute;inset:-11px -9px}.mcart .ck::after{content:'';position:absolute;inset:-1.5px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6.6 12.3l3.7 3.9 7.1-8.1' fill='none' stroke='%23fff' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/100% no-repeat;opacity:0}.mcart .ck.on{background:var(--ok);border-color:var(--ok)}.mcart .ck.on::after{opacity:1}
.mcart .stp{display:inline-flex;align-items:center;height:32px;border:1px solid var(--line);border-radius:10px;background:var(--card);flex:none}.mcart .stp button{border:0;background:none;width:27px;height:30px;line-height:28px;padding:0;font-size:17px;font-weight:600;color:var(--sub)}.mcart .stp input{width:32px;height:30px;line-height:30px;border:0;background:none;text-align:center;padding:.5px 0 0;font-weight:750;font-variant-numeric:tabular-nums;outline-offset:-2px}
/* 위 카드: 찾기 · 담은 물건 · 합계 */
.mcart .band{padding:16px 18px 0;margin-bottom:26px;position:relative;z-index:9}.mcart .ad{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.mcart .sb{position:relative;display:flex;align-items:center;gap:9px;width:340px;height:46px;padding:0 14px;border-radius:13px;border:1.5px solid var(--line);background:var(--card);transition:border-color .18s,box-shadow .18s}.mcart .sb:focus-within{border-color:var(--pri);box-shadow:0 0 0 4px #6d4fe018}.mcart .sb>svg{width:18px;height:18px;flex:none;fill:none;stroke:var(--pri);stroke-width:2.4;stroke-linecap:round}.mcart .sb input{flex:1;min-width:0;border:0;outline:0!important;background:none;height:42px;font-size:15px;padding:0}.mcart .sb input::placeholder{color:var(--mute)}.mcart .sb input::-webkit-search-cancel-button{display:none}
.mcart .sr{position:absolute;z-index:40;left:-1px;right:-1px;top:calc(100% + 6px);max-height:min(420px,60vh);overflow:auto;padding:6px;border-radius:14px;background:var(--card);border:1px solid var(--line);box-shadow:0 24px 50px -20px #2a2a6a66}.mcart .sr button{display:flex;align-items:center;gap:10px;width:100%;padding:6px 8px;border:0;background:none;border-radius:9px;text-align:left}.mcart .sr button.on{background:var(--ac2)}.mcart .sr .ic{width:32px;height:32px}.mcart .sr b{flex:1;min-width:0;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mcart .sr span:not(.ic){font-size:12px;color:var(--sub);white-space:nowrap}.mcart .sr p{padding:8px;font-size:12.5px;color:var(--sub)}
.mcart .tl{margin-left:auto;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.mcart .er{margin-top:10px;color:var(--time);font-size:13px}
.mcart .pk{margin-top:12px;border-radius:14px;background:var(--soft);padding:14px}.mcart .svi{display:flex;gap:8px}.mcart .svi input{flex:0 1 300px;min-width:0;height:36px;line-height:36px;padding:.5px 12px 0;border:1.5px solid var(--line);border-radius:11px;background:var(--card);font-weight:600}.mcart .pk ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:6px}.mcart .svi+ul{margin-top:10px}.mcart .pk li{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:11px;padding:7px 8px 7px 13px;white-space:nowrap}.mcart .pk li>div{flex:1;min-width:0}.mcart .pk b,.mcart .pk small{display:block;overflow:hidden;text-overflow:ellipsis}.mcart .pk b{font-weight:700}.mcart .pk small{font-size:12.5px;line-height:17px;color:var(--sub)}.mcart .pk .cap{font-size:12.5px;color:var(--sub);margin-top:9px}
.mcart .its{display:flex;flex-wrap:wrap;align-items:flex-start;gap:10px;margin-top:14px}.mcart .its li{flex:1 1 318px;max-width:358px;min-width:0;display:grid;grid-template-columns:44px minmax(0,1fr) auto 26px;gap:0 9px;align-items:center;border:1.5px solid var(--line);border-radius:14px;padding:9px 7px 9px 11px;white-space:nowrap}.mcart .its .ic{width:44px;height:44px;border-radius:9px}.mcart .its .t{border:0;background:none;padding:0;text-align:left;min-width:0;border-radius:6px}.mcart .its b{display:block;font-size:15px;line-height:21px;font-weight:700;overflow:hidden;text-overflow:ellipsis}.mcart .its small{display:block;color:var(--sub);font-size:12.5px;line-height:17px;font-weight:600;overflow:hidden;text-overflow:ellipsis}.mcart .its small.p{color:var(--ok2);font-weight:700}.mcart .its small.m{color:var(--time);font-weight:700}
.mcart .its .dt{grid-column:1/-1;margin-top:8px;padding-top:8px;border-top:1px solid var(--ln2);font-size:12.5px;line-height:18px;color:var(--sub);white-space:normal}.mcart .its .dt b{font-size:13px;line-height:19px;color:var(--ink);white-space:normal}.mcart .its .dt span{white-space:nowrap}
.mcart .its .add{flex:0 0 130px;max-width:none;display:flex;padding:0;border-style:dashed}.mcart .its .add button{flex:1;height:62px;border:0;background:none;padding:0;border-radius:12px;color:var(--pri2);font-weight:700}
.mcart .smb{display:flex;align-items:center;margin:16px -18px 0;padding:13px 18px;border-top:1px solid var(--line);background:linear-gradient(90deg,var(--ac2),transparent 42%);border-radius:0 0 18px 18px}.mcart .smb>div{padding:0 24px;border-left:1px solid var(--line);white-space:nowrap}.mcart .smb>div:first-child{border:0;padding-left:0}.mcart .smb b{display:block;font-size:19px;line-height:26px;font-weight:750}.mcart .smb>div:first-child b{font-size:16px}.mcart .smb small{display:block;color:var(--sub);font-size:12.5px;line-height:18px}.mcart .smb em{font-style:normal;font-size:12.5px;font-weight:600;color:var(--sub);margin-left:2px}.mcart .smb .p{color:var(--ok2)}.mcart .smb .m{color:var(--time)}.mcart .smb .cb{margin-left:auto}.mcart .pad{height:16px}
/* 아래 표: 살 재료 × 서버 */
.mcart .tb{padding:0 18px 10px;clip-path:inset(0 -60px -80px)}.mcart .hd,.mcart .r{display:grid;grid-template-columns:minmax(270px,1.3fr) repeat(5,minmax(0,1fr)) minmax(0,1.35fr);gap:8px;align-items:center}
.mcart .hd{position:sticky;top:52px;z-index:6;background:var(--card);box-shadow:0 -60px 0 var(--card);padding:16px 0 9px;border-bottom:2px solid var(--ink);font-weight:700;white-space:nowrap;align-items:end}.mcart .hd small{display:block;font-weight:500;font-size:12.5px;line-height:17px;color:var(--sub)}.mcart .hd small .lk{font-size:12.5px;margin-left:7px}.mcart .hd>div:not(:first-child){padding-left:11px}
.mcart .r{padding:5px 0;border-bottom:1px solid var(--ln2)}.mcart .r:last-child{border:0}.mcart .nm{display:flex;align-items:center;gap:11px;min-width:0;white-space:nowrap}.mcart .nt{min-width:0;flex:1}.mcart .nt p{display:flex;align-items:center;gap:4px;height:22px;font-size:14.5px;font-weight:700}.mcart .nt p>b{font-weight:700;overflow:hidden;text-overflow:ellipsis}.mcart .nt small{display:block;font-size:12.5px;line-height:17px;color:var(--mute);overflow:hidden;text-overflow:ellipsis}.mcart .nt small::before{content:'';display:inline-block;width:6px;height:6px;border:solid var(--ring);border-width:0 0 1.5px 1.5px;margin:0 5px 4px 1px}.mcart .nt small u{text-decoration:none;font-weight:700}.mcart .nt small .buy{color:var(--ok2)}.mcart .nt small .wait{color:var(--time)}.mcart .nt small .ed{color:var(--pri2)}
.mcart .q{display:inline-flex;align-items:center;flex:none;font-variant-numeric:tabular-nums}.mcart .q input{height:22px;line-height:22px;padding:.5px 0 0;border:0;border-bottom:1.5px dotted var(--ring);border-radius:0;background:none;font-weight:700;font-variant-numeric:tabular-nums}.mcart .q input:focus{border-bottom:1.5px solid var(--pri);outline:0}.mcart .q.ed input{color:var(--pri2)}
.mcart .ce{border:1.5px solid transparent;background:none;border-radius:11px;min-height:50px;padding:6px 10px 4px;text-align:left;min-width:0;width:100%;white-space:nowrap}.mcart .ce .a{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;height:20px;overflow:hidden}.mcart .ce b{font-size:14px;line-height:20px;font-weight:700;font-variant-numeric:tabular-nums}.mcart .ce u{text-decoration:none;font-size:12px;line-height:20px;font-weight:700;color:var(--ok2)}.mcart .ce small{display:block;font-size:12.5px;line-height:17px;color:var(--sub);overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.mcart .ls .ce>b:only-child{line-height:36px}.mcart .ce small.tm{color:var(--time)}.mcart .ce.no{display:flex;align-items:center;color:var(--mute);font-size:12.5px}.mcart .ce.lo b{color:var(--c-mkt)}.mcart .ce.pt b{color:var(--mute)}
.mcart .ce.on{background:var(--wb);border-color:var(--wl)}.mcart .w-shop{--w:var(--c-shop);--wb:var(--b-shop);--wl:var(--l-shop)}.mcart .w-mkt{--w:var(--c-mkt);--wb:var(--b-mkt);--wl:var(--l-mkt)}.mcart .w-get{--w:var(--c-get);--wb:var(--b-get);--wl:var(--l-get)}.mcart .w-craft{--w:var(--c-craft);--wb:var(--b-craft);--wl:var(--l-craft)}.mcart .w-etc{--w:var(--sub);--wb:var(--soft);--wl:var(--line)}.mcart .ls .ce b,.mcart .ce.on b{color:var(--w)}.mcart .ls .ce:not(.on):not(.no){background:color-mix(in srgb,var(--wb) 55%,transparent)}
.mcart .ls{display:flex;gap:6px;min-width:0}.mcart .ls .ce{flex:1 1 0;overflow:hidden}.mcart .ls.two .ce:first-child{flex-grow:1.25}.mcart .ls .ce b{display:block;overflow:hidden;text-overflow:ellipsis}.mcart .ls button.ce{border:1.5px dashed var(--wl)}.mcart .ls button.ce.on{border-style:solid}
.mcart .r.dn .stk{text-decoration:line-through;color:var(--mute)}.mcart .r.dn .ce,.mcart .r.dn .ic,.mcart .r.z .ce{opacity:.42}
.mcart .sec{padding:20px 0 8px;font-size:13.5px;font-weight:750;color:var(--sub);border-bottom:1px solid var(--ln2)}
.mcart .wr{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding:11px 12px 11px 16px;margin-bottom:14px;border-radius:14px;background:var(--timeb);color:var(--ink)}.mcart .wr p{flex:1 1 220px}.mcart .wr b{font-weight:700;color:var(--time)}.mcart .wr .cb.g{color:var(--time);box-shadow:none}
.mcart .emp{padding:50px 20px;text-align:center;color:var(--sub)}.mcart .emp h2{color:var(--ink);font-size:17px;line-height:26px;font-weight:750;margin-bottom:4px}.mcart .emp .cb{margin-top:16px}.mcart .fav{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:10px 0 0}.mcart .fav button{display:inline-flex;align-items:center;gap:8px;max-width:100%;height:40px;padding:1.5px 14px 0 6px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:var(--ink);font-weight:700;white-space:nowrap}.mcart .fav .ic{width:28px;height:28px;border-radius:7px}.mcart .fav span:last-child{overflow:hidden;text-overflow:ellipsis;line-height:37px;padding-bottom:1px}
@media(hover:hover){.mcart .cb:hover{background:var(--dkh)}.mcart .cb.g:hover,.mcart .x:hover,.mcart .fav button:hover,.mcart .its .add button:hover{background:var(--soft)}.mcart .pk .x:hover{background:var(--soft)}.mcart .qk:not([aria-expanded=true]):not(:disabled):hover{background:var(--acl)}.mcart .qk.w:not([aria-expanded=true]):hover{background:var(--line)}.mcart .qk.m:not(:disabled):hover{background:var(--l-mkt)}.mcart .sr button:hover{background:var(--ac2)}.mcart .ls button.ce:hover{border-color:var(--w)}.mcart .its .t:hover b{color:var(--pri2)}.mcart .q input:hover{border-bottom-color:var(--pri)}}
@container mcart (max-width:1180px){.mcart .smb{flex-wrap:wrap;gap:12px 0}.mcart .hd,.mcart .r{grid-template-columns:minmax(220px,1.2fr) repeat(5,minmax(0,1fr)) minmax(0,1.5fr);gap:4px}.mcart .ce{padding:6px 7px 4px}.mcart .hd>div:not(:first-child){padding-left:8px}.mcart .ls{flex-direction:column;gap:3px}}
@container mcart (max-width:940px){.mcart .hd{position:static;box-shadow:none}.mcart .hd>div:not(:first-child){display:none}.mcart .hd,.mcart .r{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}.mcart .hd>div:first-child,.mcart .nm,.mcart .r>.ls.two{grid-column:1/-1}.mcart .nm{padding:0 0 4px}.mcart .r{padding:11px 0;align-items:stretch}.mcart .ls{flex-direction:row;gap:4px}
.mcart .ce{background:var(--soft);min-height:56px;padding:6px 4px 4px;text-align:center}.mcart .ce::before{content:attr(data-n);display:block;font-size:11.5px;line-height:16px;font-weight:650;color:var(--sub);white-space:nowrap}.mcart .ce .a{justify-content:center}.mcart .ce u{display:none}.mcart .ce.lo::before{content:attr(data-n) ' · 가장 싸요';color:var(--ok2)}.mcart .ce.no{display:block;padding-top:9px}.mcart .ce small{font-size:11.5px;line-height:15px}.mcart .ls>.ce.no{display:none}.mcart .ls .ce>b:only-child{line-height:24px}}
@container mcart (max-width:640px){.mcart .band{padding:14px 14px 0;margin-bottom:20px}.mcart .sb{width:100%}.mcart .sb input{font-size:16px}.mcart .tl{margin:0;width:100%}.mcart .tl .qk{flex:1 1 auto;line-height:36px;padding:0 10px}.mcart .fav span:last-child{line-height:38px;padding:0}.mcart .svi input{flex:1;font-size:16px}
.mcart .its li{flex:1 1 100%;max-width:none}.mcart .its .add{flex:1 1 100%}.mcart .its .add button{height:44px}
.mcart .smb{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 0;margin:14px -14px 0;padding:13px 14px 14px;background:linear-gradient(180deg,var(--ac2),transparent 60%)}.mcart .smb>div{padding:0 0 0 14px}.mcart .smb>div:first-child,.mcart .smb .cb{grid-column:1/-1}.mcart .smb>div:first-child{display:flex;align-items:baseline;gap:8px}.mcart .smb>div:nth-of-type(2n){border:0;padding:0}.mcart .smb .cb{height:48px;line-height:48px;padding-top:0.5px;font-size:16px;margin:0}
.mcart .tb{padding:0 12px 4px}.mcart .r{grid-template-columns:repeat(3,minmax(0,1fr))}.mcart .hd{padding:13px 0 9px}.mcart .wr{padding:12px 14px}}
@media(prefers-reduced-motion:reduce){.mcart *{transition:none!important}}
@media(prefers-color-scheme:dark){.mcart{--ink:#eceaf3;--sub:#a9a5ba;--mute:#8f8aa3;--line:#34313f;--ln2:#2b2836;--pri:#7a5cf0;--pri2:#b9adff;--ac2:#2e2950;--acl:#4a4378;--ok2:#7fdcab;--card:#1f1d28;--soft:#2a2734;--time:#ff8fb8;--timeb:#46213a;--ring:#55506a;--dk:#4a4378;--dkh:#5b5096;--c-shop:#f0b455;--c-mkt:#82b4f5;--c-get:#6fd49c;--c-craft:#b9adff;--b-shop:#3a2d14;--b-mkt:#1c2c45;--b-get:#183527;--b-craft:#2e2950;--l-shop:#7a5a20;--l-mkt:#33598a;--l-get:#2f7a55;--l-craft:#5b5096}}
`;
  let st = null;
  function addCss() { if (st) return; st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

  let A = null, host = null, CR = null, TR = null;
  let DONE = load(DKEY, {}), QTY = load(QKEY, {}), SAVED = load(SVKEY, []);
  if (!Array.isArray(SAVED)) SAVED = [];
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
  const $ = s => host.querySelector(s);
  const MAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const ico = id => `<span class="ic" aria-hidden="true">${A.icon ? A.icon(id, '', true) : ''}</span>`;
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const servers = () => (A.meta().servers || []).filter(s => s.key !== 'dc');

  /* 상점 · 채집 자리: 제작 도우미 자료(data/craftall)에서 장바구니에 든 재료 조각만 */
  const CA = './data/craftall/', MD = {}; let ca = null, caP = null; const mdP = {};
  const caJ = f => fetch(CA + f + '?v=' + VER).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  const mdOf = id => { let a = 0, b = ca.ms.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (ca.ms[m] <= id) a = m; else b = m - 1; } return a; };
  function needPlaces(ids) {
    if (!ca) { if (!caP) caP = Promise.all([caJ('index.json'), caJ('base.json')]).then(([i, b]) => { ca = { ms: i.ms, Z: b.Z, K: b.K }; soon(); }, () => { setTimeout(() => { caP = null; }, 30e3); }); return; }
    new Set(ids.map(mdOf)).forEach(k => { if (!mdP[k]) mdP[k] = caJ(`m-${k}.json`).then(j => { Object.assign(MD, j); soon(); }, () => { setTimeout(() => { delete mdP[k]; }, 30e3); }); });
  }
  const zn = z => ca && ca.Z[z] ? ca.Z[z][0] : '';
  const shops = id => { const s = MD[id] && MD[id].s; if (!s) return []; const f = s.filter(p => !p[4]); return f.length ? f : s; }; // [상인, 지도, x, y, 조건?]

  /* 서버마다 그 개수를 다 사는 값 (구매세 포함 · 싼 매물부터 · 미끼는 뺌). undefined 받는 중 · null 값 없음 */
  function cellsOf(id, q, world, unit) {
    const d = TR ? TR.data(id) : trBad ? null : undefined, bt = A.meta().buyerTax != null ? A.meta().buyerTax : 0.05; q = Math.max(1, q);
    if (d === undefined) return { wait: true, L: servers().map(s => ({ name: s.name })), best: null };
    const L = servers().map(s => {
      const lst = (((d && d.w) || {})[s.key] || {}).lst || []; let got = 0, sum = 0;
      for (const l of lst) { if (l[3]) continue; const t = Math.min(l[1], q - got); got += t; sum += t * l[0]; if (got >= q) break; }
      return got ? { name: s.name, got, sum: sum * (1 + bt), full: got >= q } : { name: s.name };
    });
    // 매물 기록이 없으면 시세표가 고른 서버 값만
    if (!L.some(c => c.got) && unit != null) { const c = L.find(o => o.name === world); if (c) Object.assign(c, { got: q, sum: unit * q, full: true }); }
    const has = L.filter(c => c.got), F = has.filter(c => c.full), best = F.length ? F.reduce((a, b) => b.sum < a.sum ? b : a) : has.length ? has.reduce((a, b) => b.got > a.got || (b.got === a.got && b.sum < a.sum) ? b : a) : null;
    return { L, best, many: has.length > 1 };
  }
  /* 표에서 가장 싼 서버로 묶음을 맞춤 · 금액도 그 칸 값으로 다시 셈 (재료값 · 물건별 남는 돈 · 복사한 글 = 표에서 고른 칸의 합) */
  function seat(P) {
    const by = {}, rest = [], U = {};
    P.list.forEach(g => {
      g.items.forEach(it => { it.cells = cellsOf(it.id, it.qty || it.need, g.name, it.unit); });
      if (g.k !== 'mb') { rest.push(g); return; }
      g.items.forEach(it => { const n = it.cells.best ? it.cells.best.name : g.name, G = by[n] || (by[n] = { gk: 'mb:' + n, k: 'mb', name: n, items: [], total: 0 }); it.world = n; const c = it.cells.best; if (c && c.full && it.qty > 0) { U[it.id] = it.unit = c.sum / it.qty; it.total = c.sum; } G.items.push(it); G.total += it.total; });
    });
    const mb = Object.values(by).sort((a, b) => b.total - a.total);
    mb.forEach((g, i) => { g.no = i + 1; g.items.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ko')); });
    P.list = mb.concat(rest); P.all = P.list.flatMap(g => g.items); P.cost = P.all.reduce((s, it) => s + it.total, 0); P.left = P.all.filter(it => !it.done).reduce((s, it) => s + it.total, 0);
    P.cards.forEach(c => { if (!c.rows) return; let d = 0, ok = true; c.rows.forEach(w => { if (w.made || w.k === 'gt') return; const u = w.k === 'mb' && U[w.x.id] != null ? U[w.x.id] : w.unit; if (u == null) ok = false; else d += u * w.need; }); c.cost = ok ? d / c.out : null; c.net = c.sell != null && ok ? c.sell * (1 - P.tax) - c.cost : null; }); P.worlds = mb.filter(g => g.name !== '서버 미정').length;
    // 상점에서 살 것: 한 지역에서 되도록 많이 사게 자리를 고름
    P.at = {}; const left = new Map(P.all.filter(it => it.k === 'npc' && shops(it.id).length).map(it => [it.id, shops(it.id)])), zs = new Set();
    while (left.size) { const n = {}; left.forEach(S => new Set(S.map(p => p[1])).forEach(z => { n[z] = (n[z] || 0) + 1; })); const z = +Object.keys(n).sort((a, b) => n[b] - n[a])[0]; zs.add(z); left.forEach((S, id) => { const p = S.find(p => p[1] === z); if (p) { P.at[id] = p; left.delete(id); } }); }
    P.stops = P.worlds + zs.size + new Set(P.all.filter(it => it.k === 'gt').map(it => { const g = MD[it.id] && MD[it.id].g; return g ? g[0][1] : it.id; })).size;
    return P;
  }

  const calm = m => m && String(m).length < 60 ? m : '잠시 뒤 다시 해 주세요';
  const canSend = () => window.JamHub && window.JamHub.open && !(window.JamAuth && window.JamAuth.active && window.JamAuth.can('gath.craft') === 'h');
  function itemHtml(c) {
    const e = c.e, r = c.r, nm = r ? r.name : e.n || '#' + e.id, hq = e.id >= HQ_OFF ? ' HQ' : '', ra = r ? r.resultAmount || 1 : 1, open = opened === e.id;
    const pc = ra > 1 ? `${gil(c.out)}개 · ` : '';
    let s, k = '';
    if (!ds) s = dsErr ? '값을 못 받았어요' : '값을 받는 중';
    else if (c.miss) s = '지금 시세표에 없어요';
    else if (c.loading) s = pc + '재료를 받는 중';
    else if (c.err) s = '재료를 못 받았어요';
    else if (c.net == null) s = pc + (c.sell == null ? '팔린 기록이 없어요' : '재료값을 몰라요');
    else { const v = c.net * c.out; k = v >= 0 ? 'p' : 'm'; s = pc + (v >= 0 ? `+${gil(v)}길` : `−${gil(-v)}길`) + (pc ? '' : v >= 0 ? ' 남아요' : ' 밑져요'); }
    const dt = !open ? '' : `<div class="dt"><b>${esc(nm)}${hq}</b>${r ? `<span>${esc(r.job)} Lv ${r.level}</span> · <span>한 번에 ${ra}개</span><br><span>개당 판매가 ${gil(c.sell)}길</span> · <span>개당 원가 ${c.loading ? '…' : gil(c.cost) + '길'}</span> · <span>개당 남는 돈 ${c.net == null ? '-' : sgn(c.net) + '길'}</span>` : ds ? '내 설정에서 판매 품질을 바꾸면 다시 나올 수 있어요.' : ''}${c.err ? ` <button type="button" class="lk" data-detretry="${r.id}">다시 받기</button>` : ''}</div>`;
    return `<li data-cid="${e.id}">${ico(r ? r.item : e.item)}<button type="button" class="t" data-op="${e.id}" aria-expanded="${open}" title="${esc(nm)}${hq}"><b>${esc(nm)}${hq}</b><small class="n ${k}">${s}</small></button><span class="stp"><button type="button" data-cstep2="${e.id}" data-d="-1" aria-label="${esc(nm)} 한 번 덜 만들기">−</button><input inputmode="numeric" maxlength="3" value="${e.times}" data-ctimes="${e.id}" aria-label="${esc(nm)} 만들 횟수"><button type="button" data-cstep2="${e.id}" data-d="1" aria-label="${esc(nm)} 한 번 더 만들기">+</button></span><button type="button" class="x" data-crm="${e.id}" aria-label="${esc(nm)} 빼기"></button>${dt}</li>`;
  }
  const itsHtml = cards => cards.map(itemHtml).join('') + '<li class="add"><button type="button" data-more>+ 더 담기</button></li>';
  function toolsHtml(P) {
    const sv = SAVED.length || P ? `<button type="button" class="qk" data-svopen aria-expanded="${svShown}">저장한 목록${SAVED.length ? ' ' + SAVED.length : ''}</button>` : '';
    return !P ? sv : `<button type="button" class="qk m" data-clive="1"${liveBusy ? ' disabled' : ''}>${liveBusy ? '시세 받는 중…' : '지금 시세로 다시'}</button>${sv}<button type="button" class="qk w" data-ccopy="1">복사</button><button type="button" class="qk w" data-ctrk="1">전부 트래킹에 넣기</button><button type="button" class="qk w" data-cclear="1">비우기</button>`;
  }
  function savedHtml(any) {
    const li = SAVED.map((x, i) => { const C = x.cart || []; return `<li><div><b title="${esc(x.name)}">${esc(x.name)}</b><small>${C.length}가지 · ${esc(stamp(x.at))}${C.length ? ' · ' + esc(C.slice(0, 3).map(o => o.n).join(', ')) + (C.length > 3 ? ' …' : '') : ''}</small></div><button type="button" class="cb s g" data-svload="${i}">불러오기</button><button type="button" class="x" data-svdel="${i}" aria-label="${esc(x.name)} 지우기"></button></li>`; }).join('');
    return `<div class="pk">${any ? `<div class="svi"><input type="text" maxlength="40" placeholder="목록 이름" value="${esc(saveName)}" data-svname="1" aria-label="저장할 목록 이름"><button type="button" class="cb s" data-svsave="1">지금 목록 저장</button></div>` : ''}${li ? `<ul>${li}</ul>` : ''}<p class="cap">이 브라우저에만 저장돼요.</p></div>`;
  }
  function sumHtml(P) {
    const net = P.revenue - P.cost, un = P.waiting ? '…' : P.noSell && !P.revenue ? '-' : '', em = t => `<em>${t}</em>`;
    return `<div><b>다 만들어 팔면</b><small>판매세 ${Math.round(P.tax * 100)}% 뺀 값${P.noSell ? ` · ${P.noSell}가지는 값 없음` : ''}</small></div>
      <div><small>남는 돈</small><b class="n ${un ? '' : net >= 0 ? 'p' : 'm'}">${un || sgn(net) + em('길')}</b></div><div><small>재료값${liveAt ? ` · ${hhmm(liveAt)} 시세` : ''}</small><b class="n">${P.waiting ? '…' : gil(P.cost) + em('길')}</b></div>
      <div><small>들를 서버</small><b class="n">${P.worlds}${em('곳')}</b></div><div><small>들를 곳</small><b class="n">${P.stops}${em('곳')}</b></div>${canSend() ? '<button type="button" class="cb" data-send>제작 도우미로 보내기</button>' : ''}`;
  }
  // 서버 칸
  function cellHtml(c, C, q, on) {
    if (!c.got) return `<div class="ce no" data-n="${esc(c.name)}">${C.wait ? '…' : '값 없음'}</div>`;
    const best = c === C.best;
    return `<div class="ce${best ? ' lo' : ''}${best && on ? ' on w-mkt' : ''}${c.full ? '' : ' pt'}" data-n="${esc(c.name)}"><div class="a"><b>${gil(c.sum)}</b>${best && C.many ? '<u>가장 싸요</u>' : ''}</div><small>${c.full ? `개당 ${gil(c.sum / c.got)}` : `${gil(c.got)}개까지`}</small></div>`;
  }
  const last = (k, on, b, s, tt, tm) => `<div class="ce w-${k}${on ? ' on' : ''}" data-n="안 사고"${tt ? ` title="${esc(tt)}"` : ''}><b>${esc(b)}</b>${s ? `<small${tm ? ' class="tm"' : ''}>${esc(s)}</small>` : ''}</div>`;
  // 상점이 열리는 조건: [우호부족, 단계] · 글
  const shopIf = c => Array.isArray(c) ? (c[1] ? `${c[0]} 우호도 ${c[1]}단계` : `${c[0]} 우호부족`) : c || '';
  // 안 사고: 상점 → 채집 · 낚시 → 사냥 → 화폐 교환 → 그 밖 (자료에 있는 것만)
  function altHtml(it, P) {
    const q = it.qty || it.need, m = MD[it.id] || {}, sh = P.at[it.id] || shops(it.id)[0], g = m.g && m.g[0], on = it.qty > 0;
    if (it.k === 'npc' || (it.k !== 'gt' && it.k !== 'ex' && sh && m.p)) { const u = it.k === 'npc' && it.unit != null ? it.unit : m.p; return last('shop', on && it.k === 'npc', u == null ? '상점' : `상점 ${gil(u * q)}길`, sh ? shopIf(sh[4]) || `${zn(sh[1])} · ${sh[0]}` : '', sh ? `${zn(sh[1])} · ${sh[0]} (${sh[2]}, ${sh[3]})` : '', !!(sh && sh[4])); }
    if (it.k === 'ex') return last('etc', on, '교환', it.world || '');
    if (g && g[0] === 'g') return last('get', on && it.k === 'gt', `${g[6] ? '원예가' : '광부'} Lv ${g[4]}`, zn(g[1]) + (g[8] ? ' · 정해진 시각' : ''), `${zn(g[1])} (${g[2]}, ${g[3]})`, !!g[8]);
    if (it.g) return last('get', on && it.k === 'gt', `${it.g}${it.gl ? ' Lv ' + it.gl : ''}`, it.tm ? '정해진 시각에만' : '', '', !!it.tm);
    if (g && g[0] === 'f') return last('get', on && it.k === 'gt', `낚시 Lv ${g[4]}`, `${zn(g[1])} · ${g[5]}`);
    if (g && g[0] === 'm') return last('get', on && it.k === 'gt', '사냥', `${zn(g[1])} · ${g[5]}`);
    const x = m.x && m.x[0]; if (x && ca.K[x[0]]) return last('etc', false, `${ca.K[x[0]][0]} ${gil(Math.ceil(q / x[2]) * x[1])}개`, zn(x[4]) ? `${zn(x[4])} · ${x[3]}` : x[3]);
    if (g && g[0] === 'd') return last('etc', false, '임무 보상', g[1]);
    if (g && g[0] === 'o') return last('etc', false, String(g[1]), String(g[2] || ''));
    return '';
  }
  const mkBtn = (id, to, r, on, b, s, tt) => `<button type="button" class="ce w-craft${on ? ' on' : ''}" data-n="안 사고" data-mk2="${id}" data-to="${to}" data-r="${r.id}" title="${esc(tt)}"><b>${b}</b><small>${s}</small></button>`;
  function lastCell(L) { const l = L.filter(Boolean); return `<div class="ls${l.length > 1 ? ' two' : ''}">${l.join('') || '<div class="ce no" data-n="안 사고">—</div>'}</div>`; }
  const forTx = f => esc(f[0] || '') + (f.length > 1 ? ` 외 ${f.length - 1}` : '');
  function rowHtml(it, P, X) {
    const q = it.qty || it.need, x = X[it.id], a = it.k === 'mb' && !it.done ? sigOf(it.id, it.qty) : null, o = x && x.x.other;
    const sg = a && a.signal.kind === 'buy' ? '<u class="buy">지금 싸요</u> · ' : a && a.signal.kind === 'wait' ? '<u class="wait">지금 비싸요</u> · ' : '';
    const ed = !it.edited ? '' : `<u class="ed">필요 ${gil(it.need)}${it.qty < it.need ? ` · ${gil(it.need - it.qty)}개 있음` : ` · ${gil(it.qty - it.need)}개 더`}</u> <button type="button" class="lk" data-qreset="${esc(it.key)}" aria-label="필요한 만큼으로 되돌리기">되돌리기</button>`;
    const mk = o && o.to === 'craft' && o.unit != null ? mkBtn(it.id, 'craft', x.r, false, `만들면 ${gil(o.unit * q)}길`, `누르면 만들기로${o.st ? ` · ${'★'.repeat(o.st)}` : ''}${o.bk ? ' · 비전서 필요' : ''}`, `개당 ${gil(o.unit)}길${o.bk ? ` · ${o.bk} 필요` : ''}`) : '';
    return `<div class="r${it.done ? ' dn' : ''}${it.qty ? '' : ' z'}" data-row="${esc(it.key)}"><div class="nm"><button type="button" class="ck${it.done ? ' on' : ''}" role="checkbox" aria-checked="${it.done}" data-done="${esc(it.key)}" aria-label="${esc(it.name)} ${it.k === 'gt' ? '캤어요' : '샀어요'}"></button>${ico(it.id)}<div class="nt"><p><b class="stk" title="${esc(it.name)}">${esc(it.name)}</b><span class="q${it.edited ? ' ed' : ''}">×<input inputmode="numeric" maxlength="5" value="${it.qty}" data-qty="${esc(it.key)}" style="width:${String(it.qty).length * 9 + 3}px" aria-label="${esc(it.name)} 살 개수"></span></p><small title="${esc(it.for.join(', '))}">${ed || sg + forTx(it.for)}</small></div></div>${it.cells.L.map(c => cellHtml(c, it.cells, q, it.k === 'mb' && it.qty > 0)).join('')}${lastCell([altHtml(it, P), mk])}</div>`;
  }
  function makeHtml(m, X) {
    const n = m.crafts * m.ra, x = X[m.id], o = x && x.x.other, C = cellsOf(m.id, n), can = o && o.to === 'buy' && o.unit != null;
    const c = can ? mkBtn(m.id, 'buy', x.r, true, '직접 만들기', '누르면 사기로', `사면 개당 ${gil(o.unit)}길`) : `<div class="ce on w-craft" data-n="안 사고"><b>직접 만들기</b><small>${gil(m.crafts)}번</small></div>`;
    return `<div class="r" data-row="mk|${m.id}"><div class="nm">${ico(m.id)}<div class="nt"><p><b title="${esc(m.name)}">${esc(m.name)}</b><span class="q">×${gil(n)}</span></p><small title="${esc(m.for.join(', '))}">${gil(m.crafts)}번 만들기 · ${forTx(m.for)}</small></div></div>${C.L.map(k => cellHtml(k, C, n, false)).join('')}${lastCell([c])}</div>`;
  }
  function tableHtml(P) {
    const X = {}; P.cards.forEach(c => (c.rows || []).forEach(w => { if (!X[w.x.id] || (w.x.other && !X[w.x.id].x.other)) X[w.x.id] = { x: w.x, r: c.r }; }));
    const n = P.all.length, got = P.all.filter(it => it.done).length;
    const reds = P.all.filter(it => it.k === 'mb' && !it.done && it.qty > 0).filter(it => { const a = sigOf(it.id, it.qty); return a && a.signal.kind === 'wait'; }), rn = reds.slice(0, 3).map(it => it.name).join(', ');
    const warn = reds.length ? `<div class="wr"><p><b>${esc(reds.length > 3 ? `${rn} 외 ${reds.length - 3}가지` : rn)}</b> ${reds.length > 1 ? '값이 ' : ''}지금 보통보다 비싸요. 급하지 않으면 기다려 보세요.</p><button type="button" class="cb s g" data-redtrk="${reds.map(it => it.id).join(',')}">${reds.length}개 트래킹에 넣기</button></div>` : '';
    const st = !n ? (P.waiting ? '재료를 받는 중' : '') : got ? `${n}개 중 ${got}개 샀어요 · ${got === n ? '' : `남은 값 ${gil(P.left)}길`}<button type="button" class="lk" data-cundone="1">체크 풀기</button>` : '샀으면 체크';
    return `${warn}<section class="card tb" aria-label="살 재료"><div class="hd"><div>살 재료<small class="n">${st}</small></div>${servers().map(s => `<div>${esc(s.name)}</div>`).join('')}<div>안 사고</div></div>
      ${P.all.map(it => rowHtml(it, P, X)).join('')}${!n && !P.waiting ? '<div class="sec">살 재료가 없어요.</div>' : ''}${P.make.length ? `<div class="sec">직접 만들 것</div>${P.make.map(m => makeHtml(m, X)).join('')}` : ''}</section>`;
  }
  function emptyHtml() {
    const favs = A.track ? A.track.fav.list() : [];
    return `<section class="card emp"><h2>아직 담은 물건이 없어요</h2><p>위에서 만들 물건 이름을 찾아 담으면, 재료마다 서버별 값을 비교해 드려요.</p>${favs.length ? `<div class="fav">${favs.map(f => `<button type="button" data-favc="${f.rid}">${ico(f.item)}<span>${esc(f.n)}</span></button>`).join('')}</div>` : ''}
      <button type="button" class="cb g" data-gocraft="1">제작 수익에서 고르기</button></section>`;
  }

  /* 화면 틀은 한 번만 만들고 바뀐 칸만 바꿔 넣음 (찾는 중인 글자 · 누르던 칸이 안 끊기게) */
  let svOpen = null, svShown = false, opened = 0;
  function shell() {
    host.innerHTML = `<div class="mcart"><section class="card band"><div class="ad"><div class="sb">${MAG}<input type="search" placeholder="담을 물건 이름" aria-label="담을 물건 찾기" autocomplete="off" role="combobox" aria-expanded="false"><div class="sr" hidden role="listbox"></div></div><div class="tl"></div></div><p class="er" role="status" hidden></p><div class="svw"></div><ul class="its" hidden></ul><div class="smb" hidden></div><div class="pad" hidden></div></section><div class="bd"></div></div>`;
    search();
  }
  const put = (s, h) => { const e = $(s); if (e._h !== h) { e._h = h; e.innerHTML = h; } };
  const show = (s, on) => { $(s).hidden = !on; };
  function keep(fn) {
    const a = document.activeElement, at = a && host.contains(a) && !a.closest('.sb') ? [...a.attributes].filter(t => /^data-/.test(t.name)) : [], v = a && a.tagName === 'INPUT' && a.value, ty = typing; fn();
    if (!at.length || a.isConnected) return; const e = $(a.tagName.toLowerCase() + at.map(t => `[${t.name}="${CSS.escape(t.value)}"]`).join('')); if (!e) return;
    e.focus({ preventScroll: true }); if (e.tagName === 'INPUT') { if (ty) { e.value = v; typing = true; } e.setSelectionRange(e.value.length, e.value.length); }
  }
  let typing = false; // 숫자를 적는 중 (아직 안 정함)
  function draw() { if (host && host.isConnected && CR && A.meta()) { if (!$('.mcart')) shell(); keep(draw0); } }
  function draw0() {
    loadDs();
    const list = A.cart.list(), any = list.length > 0, svo = svShown = svOpen == null ? !any && SAVED.length > 0 : svOpen;
    // 신호 · 서버별 값은 재료 트래킹 코드로 (처음 한 번 받음)
    if (any && !TR && !trP) trP = A.mod('track').then(M => { TR = M; TR.use(A); soon(); }, () => { trBad = true; soon(); setTimeout(() => { trP = null; }, 30e3); });
    const P = any && ds ? seat(plan()) : null;
    if (P) needPlaces(P.all.map(it => it.id));
    put('.tl', toolsHtml(P)); put('.svw', svo && (any || SAVED.length) ? savedHtml(any) : '');
    show('.er', !!liveMsg && !liveBusy); $('.er').textContent = liveMsg;
    show('.its', any); put('.its', any ? itsHtml(P ? P.cards : list.map(e => ({ e, out: e.times }))) : '');
    show('.smb', !!P); put('.smb', P ? sumHtml(P) : ''); show('.pad', !P);
    put('.bd', !any ? emptyHtml() : P ? tableHtml(P) : dsErr ? `<section class="card emp"><h2>제작 시세표를 못 받았어요</h2><p>${esc(calm(dsErr.message))}</p><button type="button" class="cb g" data-dsretry="1">다시 받기</button></section>` : '<section class="card emp"><p>시세표를 받는 중이에요.</p></section>');
    if ($('.sb input') === document.activeElement && srUp) srUp();
  }
  let trP = null, trBad = false, srUp = null;

  /* ---------- 담을 물건 찾기 (이름 · 초성) ---------- */
  const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', cho = s => [...s].map(c => { const k = c.charCodeAt(0) - 0xAC00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join(''), key = s => String(s).replace(/\s/g, '').toLowerCase();
  const PAIR = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
  function find(v) {
    v = key(v).replace(/[ㄳㄵㄶㄺㄻㄼㄽㄾㄿㅀㅄ]/g, c => PAIR[c]); if (!v || !ds) return [];
    if (!ds._ck) ds._ck = ds.rows.map(r => { const k = key(r.name); return [k, cho(k), r]; });
    const c = /^[ㄱ-ㅎ]+$/.test(v) ? 1 : 0, R = []; for (const x of ds._ck) { const k = x[c].indexOf(v); if (k >= 0) R.push([k ? 1 : 0, x[c].length, x[2]]); }
    return R.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].id - b[2].id).slice(0, 40).map(x => x[2]);
  }
  function addRow(r) { const e = A.cart.get(r.id), n = e ? clampT(e.times + 1) : 1; A.cart.set({ id: r.id, rid: r.id % HQ_OFF, item: r.item, n: r.name }, n, true); A.toast(e ? `${r.name} ${n}회로 늘렸어요` : jo(r.name, '을', '를') + ' 담았어요'); }
  function search() {
    const box = $('.sb'), q = box.querySelector('input'), r = box.querySelector('.sr'); let k = 0, F = [], sig = '';
    const dr = () => {
      const v = q.value.trim(), favs = v || !A.track || !ds ? [] : A.track.fav.list().map(f => rowOf({ id: f.rid, rid: f.rid })).filter(Boolean); F = v ? find(v) : favs; k = Math.min(k, Math.max(0, F.length - 1));
      const h = !ds ? `<p>${dsErr ? '시세표를 못 받았어요.' : '시세표를 받는 중이에요.'}</p>` : F.length ? (v ? '' : '<p>즐겨찾기한 물건</p>') + F.map((o, n) => `<button type="button" role="option" class="${n === k ? 'on' : ''}" aria-selected="${n === k}" data-a="${n}" tabindex="-1">${ico(o.item)}<b>${esc(o.name)}${o.id >= HQ_OFF ? ' HQ' : ''}</b><span>${A.cart.has(o.id) ? '담겨 있어요 · ' : ''}${esc(o.job)} ${o.level}</span></button>`).join('') : `<p>${v ? '찾는 물건이 없어요.' : '이름이나 초성으로 찾아요.'}</p>`;
      if (h !== sig) { sig = h; r.innerHTML = h; }
    };
    const op = o => { r.hidden = !o; q.setAttribute('aria-expanded', o); if (o) dr(); }, pick = n => { const o = F[n]; if (!o) return; q.value = ''; op(false); addRow(o); };
    srUp = () => { if (!r.hidden) dr(); };
    q.onfocus = () => op(true); q.oninput = () => { k = 0; op(true); r.scrollTop = 0; }; q.onblur = () => setTimeout(() => { if (box.isConnected && !box.contains(document.activeElement)) op(false); }, 120);
    q.onkeydown = e => { if (e.isComposing) return; if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && F.length) { e.preventDefault(); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + F.length) % F.length; dr(); const o = r.querySelector('.on'); if (o) o.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && F.length) { e.preventDefault(); pick(k); } else if (e.key === 'Escape') { op(false); q.blur(); } };
    r.onmousedown = e => e.preventDefault(); r.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { pick(+b.dataset.a); q.blur(); } };
  }

  /* ---------- 제작 도우미로 보내기 (받는 쪽 craft-helper.js 가 늘 새 리스트로 만듦) ---------- */
  function sendCraft() {
    const by = new Map(); A.cart.list().forEach(e => { const r = rowOf(e), id = r ? r.item : e.item; if (id) by.set(id, (by.get(id) || 0) + e.times * (r ? r.resultAmount || 1 : 1)); });
    if (!by.size) { A.toast('보낼 물건이 없어요'); return; }
    const t = new Date(); window.JamHub.open('craft', { list: { n: `장바구니 ${t.getMonth() + 1}/${t.getDate()}`, it: [...by] } });
  }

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
    A.toast(n ? `${n}개 트래킹에 넣었어요${had ? ` · ${had}개는 이미 있어요` : ''}` : '이미 다 트래킹 중이에요', { t: '트래킹에서 보기 →', go: 'track', data: { view: 'mat' } });
  }
  function copyText(t) {
    const ok = () => A.toast('복사했어요');
    const fb = () => { try { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0;left:0;top:0'; document.body.appendChild(ta); ta.select(); const r = document.execCommand('copy'); ta.remove(); if (r) ok(); else A.toast('복사를 못 했어요'); } catch (e) { A.toast('복사를 못 했어요'); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fb); else fb();
  }
  function bind() {
    host.addEventListener('click', e => {
      const t = e.target;
      const cs = t.closest('[data-cstep2]'); if (cs) { const e2 = A.cart.get(cs.dataset.cstep2); if (e2) setTimes(e2.id, e2.times + +cs.dataset.d); return; }
      const rm = t.closest('[data-crm]'); if (rm) { const id = +rm.dataset.crm, x = A.cart.get(id); undo = snapshot(); A.cart.remove(id, true); A.toast(`장바구니에서 뺐어요${x && x.n ? ' · ' + x.n : ''}`, { t: '되돌리기', go: 'cart', data: { undo: 1 } }); return; }
      const op = t.closest('[data-op]'); if (op) { const id = +op.dataset.op; opened = opened === id ? 0 : id; draw(); return; }
      if (t.closest('[data-more]')) { $('.sb').scrollIntoView({ block: 'nearest' }); $('.sb input').focus(); return; }
      if (t.closest('[data-send]')) { sendCraft(); return; }
      if (t.closest('[data-svopen]')) { svOpen = !svShown; draw(); return; }
      const dn = t.closest('[data-done]'); if (dn) { const k = dn.dataset.done; if (DONE[k]) delete DONE[k]; else DONE[k] = 1; save(DKEY, DONE); draw(); return; }
      const mk = t.closest('[data-mk2]'); if (mk) {
        const id = +mk.dataset.mk2, to = mk.dataset.to, d = ds && ds.details[+mk.dataset.r], base = d && (d.materials || []).find(o => o.id === id);
        CR.setMake(id, base && ((base.source === '직접 제작') === (to === 'craft')) ? null : to);
        A.toast(to === 'craft' ? '직접 만들기로 바꿨어요 · 제작 수익에도 같이 바뀌어요' : '사기로 바꿨어요 · 제작 수익에도 같이 바뀌어요'); return;
      }
      const qr = t.closest('[data-qreset]'); if (qr) { delete QTY[qr.dataset.qreset]; save(QKEY, QTY); draw(); return; }
      if (t.closest('[data-clive]')) { goLive(); return; }
      if (t.closest('[data-ccopy]')) { if (ds) copyText(cartText(seat(plan()))); return; }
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
      const sl = t.closest('[data-svload]'); if (sl) { const x = SAVED[+sl.dataset.svload]; if (!x) return; const had = A.cart.list().length; undo = snapshot(); svOpen = false; restore(x); A.toast(`「${x.name}」 불러왔어요`, had ? { t: '되돌리기', go: 'cart', data: { undo: 1 } } : null); return; }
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
      const t = e.target; typing = false;
      const ct = t.closest('[data-ctimes]'); if (ct) { setTimes(+ct.dataset.ctimes, ct.value); return; }
      const q = t.closest('[data-qty]'); if (q) {
        const k = q.dataset.qty, v = Math.round(+q.value), P = ds ? plan() : null, it = P && P.all.find(o => o.key === k);
        if (!isFinite(v) || v < 0 || q.value === '') delete QTY[k]; else if (it && v === it.need) delete QTY[k]; else QTY[k] = Math.min(99999, v);
        save(QKEY, QTY); draw();
      }
    });
    host.addEventListener('input', e => { if (e.target.matches('[data-svname]')) saveName = e.target.value; typing = e.target.matches('[data-ctimes],[data-qty]'); });
    host.addEventListener('focusin', e => { if (e.target.matches('[data-ctimes],[data-qty]')) { typing = false; e.target.select(); } });
    host.addEventListener('keydown', e => { if (e.isComposing) return; if (e.key === 'Enter' && e.target.matches('[data-ctimes],[data-qty]')) { e.preventDefault(); e.target.blur(); return; } if (e.key === 'Enter' && e.target.matches('[data-svname]')) { e.preventDefault(); const b = host.querySelector('[data-svsave]'); if (b) b.click(); } });
  }
  // 다른 탭에서 담거나 · 사기/만들기를 바꾸거나 · 신호 기록이 오면 다시 그림
  ['jam:mkt-cart', 'jam:mkt-make', 'jam:mkt-track', 'jam:mkt-tdata', 'jam:mkt-settings'].forEach(k => addEventListener(k, () => { if (host && host.isConnected) soon(); }));

  function mount(el, api) {
    A = api;
    if (host !== el) { host = el; bind(); }
    const p = A.pending && A.pending('cart');
    if (p && p.undo && undo) { const u = undo; undo = null; restore(u); }
    if (!CR) host.innerHTML = '<div class="card msg">장바구니를 여는 중…</div>';
    A.mod('craft').then(M => { CR = window.JamMarketCraft || M; addCss(); draw(); }, e => { host.innerHTML = `<div class="card msg">화면 코드를 못 받았어요.<br><small>${esc(e.message)}</small></div>`; });
    if (A.icons && !A.iconsReady()) A.icons().then(() => draw());
  }
  window.JamMarketCart = { mount };
})();
