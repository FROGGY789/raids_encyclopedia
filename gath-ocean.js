/* gath-ocean.js — 🚢 채집 도우미 7단계: 먼바다 낚시 (다음 출항 · 라운드별 고득점 규칙 · 업적 · 챙길 미끼 · 다음 배들)
 *
 * 데이터: data/gather/ocean.json (tools/ocean-build.js 가 만듦, data/gather/README.md 「먼바다 낚시」 참고)
 *
 * ── 붙이는 법 ─────────────────────────────────────────────────────────────
 *   window.JamGathOcean.mount(el, ctx)
 *     el   : 그릴 자리(빈 div). 안쪽을 통째로 바꿉니다.
 *     ctx  : (모두 선택)
 *       ICO(iconId) → 아이콘 그림 주소. 없으면 gath.js 와 같은 주소 규칙.
 *       ga() → 알람 엔진(gath-alarm.js JamGathAlarm) 또는 null. 있으면 「출항 5분 전 알림」 버튼을 그림
 *              (data-galarm · 권한으로 숨김은 auth.js). 누르는 처리는 이 파일이 함.
 *       toast(글) → 짧은 안내. 없으면 엔진의 notice.
 *       dataUrl · data : ocean.json 주소 · 이미 읽은 객체(테스트용)
 *   window.JamGathOcean.unmount()   — 1초 시계를 멈춥니다(el 이 문서에서 빠지면 저절로 멈춤).
 *   window.JamGathOcean.syncAlarm() — 알람이 바뀌었을 때 🔔 버튼만 다시 맞춥니다.
 *   window.JamGathOcean.load(url?)  — 데이터만 미리 받기(Promise).
 *
 * 시간표: 2시간 칸 slot = floor(유닉스초 / 7200), idx = (slot + 136) % 144, 항로 = P[줄][idx].
 *   칸 시작(짝수 UTC 시 = 한국 홀수 시) 정각부터 15분 동안 승선 접수 · :15 에 출항. 근해 · 원양은 같은 시각에 따로 떠남.
 *   접수 전 → 다음 배 · 접수 중 → 「지금 탈 수 있어요」 · :15 지나면 다음 칸 배.
 * 고른 항로(근해/원양) · 미끼 체크는 이 브라우저(localStorage)에만 저장합니다.
 */
(function () {
  'use strict';
  const VER = ((document.currentScript && document.currentScript.src || '').match(/[?&]v=([0-9a-z]+)/) || [])[1] || String(Date.now());
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'jamkeon.gath.ocean';
  const H2 = 7200000, WIN = 900000, LEAD = 5, MIN = 60000, AID = 3000000, SAIL = 25 * MIN; // SAIL: 출항 뒤 항해(낚시터 3곳) 동안은 그 배를 계속 보여줌
  const TOD = [['낮', 'day', '☀'], ['해질녘', 'sun', '🌇'], ['밤', 'nit', '🌙']];
  const LN = { i: ['근해 항로', '림사 로민사'], r: ['원양 항로', '쿠가네'] };
  const ACT_S = { d: '이중', t: '삼중', l: '낚지 않음', h: '' };
  const ACT = { h: '낚아채기', d: '이중 낚아채기', t: '삼중 낚아채기', l: '낚아채지 않음' };
  const PAT = { pw: '강력한 낚아채기', pr: '섬세한 낚아채기' };
  const TUG = ['', '!', '!!', '!!!'];
  const NO = ['①', '②', '③'];
  const EMO = { octopus: '🐙', shark: '🦈', jellyfish: '🎐', seadragon: '🐉', balloon: '🐡', crab: '🦀', manta: '🐟', shellfish: '🐚', squid: '🦑', shrimp: '🦐', prehistoric: '🦕', mantis_shrimp: '🦞' };
  const defICO = n => { const s = String(n).padStart(6, '0'); return `https://v2.xivapi.com/api/asset?format=png&path=ui/icon/${s.slice(0, 3)}000/${s}_hr1.tex`; };

  const css = `
.jgo{--ink:#221d3d;--sub:#6b6585;--line:#e7e3f3;--pri:#6d4fe0;--sea:#2a7fd4;--day:#e9b100;--sun:#f08a3c;--nit:#4b4fb8;--card:#ffffffd0;--wh:#fff;color:var(--ink);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;font-size:14px;line-height:20px}
.jgo *{box-sizing:border-box}
.jgo [hidden]{display:none!important}
.jgo button{font-family:inherit}
.jgo .card{background:var(--card);border:1px solid #fff;border-radius:22px;box-shadow:0 18px 44px -30px #2a2a6a88;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.jgo h2{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;margin:0 0 12px;font-size:15.5px;line-height:22px;font-weight:750;letter-spacing:-.01em}
.jgo h2 small{font-size:12px;font-weight:600;color:var(--sub)}
.jgo .pl{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:22px;padding:1.5px 9px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:700;white-space:nowrap;flex:none;background:#eef0f6;color:#555a75}
.jgo .pl.day{background:#fff5d6;color:#946f00}.jgo .pl.sun{background:#ffe8d8;color:#b9561a}.jgo .pl.nit{background:#e5e6fb;color:#3e43a8}
.jgo .pl.blue{background:#e2efff;color:#1f66b8}.jgo .pl.u1{background:#e3f7ec;color:#178a50}.jgo .pl.u2{background:#fff1d6;color:#a06d00}.jgo .pl.u3{background:#ffe5ea;color:#c92f48}
.jgo .pl.bt{background:#faf6ef;color:#6b5434;box-shadow:inset 0 0 0 1px #efe6d6}.jgo .pl.ok{background:#e6f7ef;color:#16a36a}
.jgo .ic{flex:none;width:22px;height:22px;border-radius:6px;background:#2a2740;object-fit:cover}
/* 맨 위 */
.jgo .hero{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px}
.jgo .dep{position:relative;overflow:hidden;border-radius:22px;padding:20px 22px;color:#fff;background:linear-gradient(150deg,var(--dp1),var(--dp2) 60%,var(--dp3));box-shadow:0 18px 40px -26px var(--dp1)}
.jgo .dep::after{content:"";position:absolute;right:-30px;bottom:-40px;width:180px;height:180px;border-radius:50%;background:#ffffff14;pointer-events:none}
.jgo .dep .k{font-size:12.5px;line-height:18px;font-weight:650;opacity:.9}
.jgo .dep .k b{font-weight:800}
.jgo .dep .t{margin:6px 0 8px;font-size:44px;line-height:1;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.jgo .dep .t small{margin-left:8px;font-size:14px;font-weight:700;letter-spacing:0;opacity:.85}
.jgo .dep .cd{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0.5px 12px 0;line-height:1;border-radius:999px;background:#ffffff2b;font-size:12.5px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.jgo .dep .cd.go{background:#fff;color:#137a4c}
.jgo .dep ul{margin:14px 0 0;padding:0;list-style:none;font-size:12.5px;line-height:21px;opacity:.95}
.jgo .dep li::before{content:"· "}
.jgo .dep .dac{position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.jgo .db{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:1px 14px 0;line-height:1;border-radius:999px;background:#fff;color:#1f4f9a;font-size:12.5px;font-weight:750;cursor:pointer;white-space:nowrap;transition:transform .15s,box-shadow .15s}
.jgo .db:hover{transform:translateY(-1px);box-shadow:0 6px 16px -8px #0b2a5c}
.jgo .db.on{background:#173a6e;color:#fff;box-shadow:inset 0 0 0 1.5px #ffffff66}
.jgo .db.gh{background:#ffffff26;color:#fff}
.jgo .db:focus-visible,.jgo .ch:focus-visible,.jgo .tv:focus-visible,.jgo .ck:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.jgo .db svg{flex:none;margin-top:-1px}
.jgo .brief{padding:16px 20px;display:flex;flex-direction:column;gap:10px;min-width:0}
.jgo .rt-h{display:flex;align-items:center;flex-wrap:wrap;gap:8px 10px}
.jgo .rt-h b{font-size:18px;line-height:24px;font-weight:800;letter-spacing:-.02em}
.jgo .chs{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:#ece9f4;margin-left:auto}
.jgo .ch{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:29px;padding:1.5px 12px 0;line-height:1;border-radius:999px;font-size:12.5px;font-weight:650;color:#4b4760;cursor:pointer;white-space:nowrap}
.jgo .ch.on{background:#fff;color:var(--ink);box-shadow:0 2px 8px -3px #2a2a6a55}
.jgo .flow{display:grid;grid-template-columns:minmax(0,1fr) 18px minmax(0,1fr) 18px minmax(0,1fr);align-items:stretch;gap:6px}
.jgo .fl{border:1px solid var(--line);border-radius:16px;background:var(--wh);padding:12px 14px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0}
.jgo .fl b{font-size:15px;line-height:20px;font-weight:800}
.jgo .fl span.nm{font-size:13px;line-height:18px;color:#3e3a58}
.jgo .fl em{font-style:normal;font-weight:750;color:var(--sea);font-size:13.5px;line-height:19px}
.jgo .fa{display:flex;align-items:center;justify-content:center;color:#b5b3c9;font-size:16px}
.jgo .one{font-size:13px;line-height:20px;background:#f2f8ff;border-radius:14px;padding:10px 14px;color:#2b3a55}
.jgo .one b{font-weight:750}
/* 라운드 카드 */
.jgo .rounds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:16px;align-items:start}
.jgo .rd{padding:18px;display:flex;flex-direction:column;gap:12px;border-top:5px solid var(--day);min-width:0}
.jgo .odx{margin-top:auto;padding-top:12px;border-top:1px dashed var(--line,rgba(127,127,140,.35))}
.jgo .odx .oh{display:flex;align-items:center;justify-content:space-between;margin:0 2px 8px;font-size:12.5px;font-weight:800;color:var(--sub);white-space:nowrap}
.jgo .odx .ohr{display:inline-flex;align-items:center;gap:8px}.jgo .odx .oh b{color:var(--ink);font-variant-numeric:tabular-nums}
.jgo .odx .or{display:grid;grid-template-columns:repeat(10,minmax(0,40px));gap:5px;margin-bottom:6px}
.jgo .odx .oi{position:relative;display:block;width:100%;aspect-ratio:1;height:auto;padding:0;border:0;border-radius:10px;background:rgba(127,127,140,.12);box-shadow:inset 0 0 0 2px rgba(127,127,140,.28);cursor:pointer;transition:transform .12s}
.jgo .odx .oi:hover{transform:translateY(-2px)}.jgo .odx .oi:focus-visible{outline:2px solid var(--ac,#4f74e0);outline-offset:2px}
.jgo .odx .oi img{display:block;width:84%;height:84%;margin:8%;border-radius:7px}
.jgo .odx .oi.sp{box-shadow:inset 0 0 0 2px #a07cf5}.jgo .odx .oi.bl{box-shadow:inset 0 0 0 2px #e6a52e}
.jgo .odx .oi.off{opacity:.35}
.jgo .odx .oi.got img{filter:grayscale(1);opacity:.45}
.jgo .odx .oi.got::after{content:'✓';position:absolute;right:-3px;bottom:-3px;width:16px;height:16px;border-radius:50%;background:#2fb67c;color:#fff;font-size:10px;font-weight:900;line-height:16px;text-align:center;box-shadow:0 0 0 2px var(--card,#fff)}
.jgo .odx .og{margin:2px 2px 0;font-size:11.5px;color:var(--sub);word-break:keep-all}
.jgo .odx .og i{font-style:normal;font-weight:800}.jgo .odx .og i.sp{color:#8a5cf0}.jgo .odx .og i.bl{color:#c98a14}
.jgo .rd.sun{border-top-color:var(--sun)}.jgo .rd.nit{border-top-color:var(--nit)}
.jgo .rh{display:flex;align-items:center;gap:12px;min-width:0}
.jgo .rh .no{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding-top:1px;line-height:1;border-radius:14px;background:var(--ink);color:#fff;font-size:22px;font-weight:800}
.jgo .rh>div{min-width:0}
.jgo .rl{font-size:15px;line-height:21px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.jgo .rtg{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.jgo .focus{background:linear-gradient(120deg,#eaf3ff,#f4efff);border-radius:16px;padding:12px 14px}
.jgo .focus .fk{font-size:11.5px;line-height:16px;font-weight:700;color:#5d6a86}
.jgo .focus .fv{margin-top:2px;font-size:19px;line-height:26px;font-weight:800;letter-spacing:-.02em}
.jgo .focus .fs{margin-top:3px;font-size:12px;line-height:18px;color:#4e5a76;font-weight:600}
.jgo{--dp1:#1f4f9a;--dp2:#2a7fd4;--dp3:#57b3e8;--sp1:#173f8f;--sp2:#2465c9;--sp3:#3d8ee6;--spS:#2465c933;--pz1:#eef4fc;--pz2:#d9e6f6;--spk:#e3eeff}
.jgo.lnr{--dp1:#8f1f2e;--dp2:#cf3b3b;--dp3:#f07a52;--sp1:#7d1a2a;--sp2:#c0303a;--sp3:#e8583f;--spS:#c0303a33;--pz1:#fcf1ef;--pz2:#f4dcd6;--spk:#ffe6e0}
.jgo .goal .sp .fk,.jgo .goal .sp .fs{color:var(--spk)!important}
.jgo .goal .tjb{display:flex;flex-wrap:wrap;align-items:center;gap:5px;width:100%;margin-top:2px}
.jgo .goal .tjb .rb{height:34px}
.jgo .goal .tjb .rb .ic{width:28px;height:28px}
.jgo .tjc{border-radius:14px;padding:10px 12px;background:#fffbea;box-shadow:inset 0 0 0 2px #ffd65a;display:flex;flex-direction:column;gap:7px}
.jgo .tjc .th{display:flex;align-items:center;gap:7px;min-width:0}
.jgo .tjc .th .ic{width:30px;height:30px;border-radius:8px}
.jgo .tjc .th b{font-size:16px;line-height:22px;font-weight:850;white-space:nowrap}
.jgo .tjc .th small{font-size:12px;font-weight:700;color:#8a6a00;white-space:nowrap}
.jgo .tjc .tl{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.jgo .tjc .tk{font-size:12px;font-weight:800;color:#6b5a1e;min-width:56px;white-space:nowrap}
.jgo .tjc .if{display:inline-flex;align-items:center;gap:5px;height:30px;padding:1px 10px 0 4px;line-height:1;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px #f0dfa0;font-size:13px;font-weight:750;white-space:nowrap}
.jgo .tjc .if .ic{width:24px;height:24px;border-radius:6px;margin-top:-1px}
.jgo .tjc .if b{color:#b07800;font-weight:850}
.jgo .tjc em{font-style:normal;font-size:12.5px;font-weight:750;color:#8a6a00}
.jgo .phz.sp>.ph{display:flex;align-items:center;flex-wrap:wrap;gap:7px}
.jgo .phz.sp>.ph .rb{box-shadow:0 0 0 2px #fff}
.jgo .sw{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:1px 7px 0;line-height:1;border-radius:999px;background:#fff1d6;color:#a06d00;font-size:11px;font-weight:850;white-space:nowrap;margin-right:-2px}
.jgo .swap{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:2px 4px;font-size:13px;font-weight:800;color:#fff}
.jgo .swap .rb{height:34px}
.jgo .swap .rb .ic{width:28px;height:28px}
.jgo .zn{border-radius:16px;padding:10px 10px 12px}
.jgo .zn+.zn{margin-top:10px}
.jgo .zn.pre{background:#f4f6fb;border:1.5px dashed #c9cfe0}
.jgo .zn.sp{background:linear-gradient(160deg,var(--sp1),var(--sp2) 60%,var(--sp3));box-shadow:0 8px 20px var(--spS)}
.jgo .zt{display:flex;align-items:baseline;gap:8px;margin:0 2px 9px;white-space:nowrap}
.jgo .zt b{font-size:15px;font-weight:800;color:#2b2a40}
.jgo .zt>span:not(.zbt):not(.pz){font-size:12px;color:#7a7894;overflow:hidden;text-overflow:ellipsis}
.jgo .zn.sp .zt b{color:#fff}.jgo .zn.sp .zt>span:not(.zbt):not(.pz){color:rgba(255,255,255,.78)}
.jgo .zn.sp .steps::before{background:rgba(255,255,255,.35)}
.jgo .zn.sp .st.sp .sb{background:rgba(255,255,255,.13);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
.jgo .zn.sp .st.sp>.sn{background:#fff;color:var(--sp2)}
.jgo .zt{flex-wrap:wrap;row-gap:6px}
.jgo .zt .pz{display:inline-flex;align-items:center;justify-content:center;height:24px;padding:1.5px 10px 0;box-sizing:border-box;line-height:1;border-radius:999px;font-size:12.5px;font-weight:800;white-space:nowrap;flex:none}
.jgo .zt .pz.on{background:#2fb36a;color:#fff}
.jgo .zt .pz.mid{background:#fff0cf;color:#9a6600}
.jgo .zt .pz.off{background:#5d5a75;color:#fff}
.jgo .zn.sp .zt .pz.off{background:rgba(0,0,0,.28);color:#fff}
.jgo .zn.sp .ref{margin-top:10px;background:#fff;border-radius:12px;padding:10px 12px 6px}
.jgo .zn.sp .ref .rh{display:flex;align-items:baseline;gap:8px;margin-bottom:4px;white-space:nowrap}
.jgo .zn.sp .ref .rh b{font-size:14.5px;font-weight:800;color:#2b2a40}
.jgo .zn.sp .ref .rh span{font-size:12px;color:#8a87a0;overflow:hidden;text-overflow:ellipsis}
.jgo .st.ij{align-items:center}
.jgo .ln{display:block!important;padding:10px 12px!important}
.jgo .ln .lb{display:flex;align-items:center;gap:6px;margin-bottom:7px}
.jgo .ln .hl{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;white-space:nowrap}
.jgo .ln .tb{display:inline-flex;align-items:center;justify-content:center;min-width:40px;height:34px;padding:1px 8px 0;box-sizing:border-box;line-height:1;border-radius:10px;font-size:19px;font-weight:900;letter-spacing:-1px;color:#fff}
.jgo .ln .tb.t1{background:#2fb36a}.jgo .ln .tb.t2{background:#f0a019}.jgo .ln .tb.t3{background:#e5394f}.jgo .ln .tb.t0{background:#9a98ad}
.jgo .ln .hm{font-size:22px;font-weight:900;color:#1d1b2e;font-variant-numeric:tabular-nums;letter-spacing:-.5px}
.jgo .ln .ar{font-size:18px;font-weight:800;color:#b5b2c7}
.jgo .ln .ha{display:inline-flex;align-items:center;justify-content:center;height:34px;padding:1px 14px 0;box-sizing:border-box;line-height:1;border-radius:10px;font-size:17px;font-weight:900}
.jgo .ln .ha.h{background:#e2efff;color:#1f66b8}.jgo .ln .ha.d{background:#fff0cf;color:#9a6600}.jgo .ln .ha.t{background:#ffe2e8;color:#c92f48}.jgo .ln .ha.l{background:#f0f0f5;color:#7d7b92}
.jgo .ln .ex{display:inline-flex;align-items:center;height:20px;padding:1px 7px 0;line-height:1;border-radius:6px;background:#f0eff6;color:#8a87a0;font-size:11px;font-weight:700}
.jgo .ln .dt{display:flex;align-items:center;gap:8px;margin-top:7px;padding-top:7px;border-top:1px dashed #ecebf3;color:#5d5a75}
.jgo .ln .dt .fn{flex:1 1 auto}
.jgo .ln .dt .fn .ic{width:24px;height:24px}
.jgo .ln .dt .fn b{font-size:13.5px;font-weight:750;color:#3d3a55}
.jgo .ln .dt .fn em{font-size:12.5px}
.jgo .ln .ls{border-top:0!important;padding-top:4px!important;font-size:12px!important;color:#7a7794!important}
.jgo .btg{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 12px 0 4px;border-radius:10px;background:#fff;box-shadow:0 1px 3px #0000001f;white-space:nowrap}
.jgo .btg img,.jgo .btg .ic{width:26px;height:26px;border-radius:7px;flex:none}
.jgo .btg b{font-size:14px;font-weight:800;color:#2b2a40;padding-top:1.5px;line-height:1}
.jgo .btg.no{padding-left:12px}
.jgo .btg .mtm{display:inline-flex;align-items:center;gap:4px;margin-left:2px;font-size:12.5px;font-weight:800;color:#5d5a78;white-space:nowrap}.jgo .btg .mtm i{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:18px;min-width:20px;padding:1px 4px 0;border-radius:5px;font-style:normal;font-size:11px;font-weight:900;color:#fff;line-height:1;background:#9a98ad}.jgo .btg .mtm i.t1{background:#2fb36a}.jgo .btg .mtm i.t2{background:#f0a019}.jgo .btg .mtm i.t3{background:#e5394f}
.jgo .zt .zbt .btg{height:40px;padding:.5px 14px 0 5px;border-radius:12px}
.jgo .zt .zbt .btg img,.jgo .zt .zbt .btg .ic{width:32px;height:32px;border-radius:8px}
.jgo .zt .zbt .btg b{font-size:16px!important;color:#2b2a40!important}
/* compact */
.jgo .zn{padding:8px 8px 9px!important}.jgo .zn+.zn{margin-top:8px!important}
.jgo .zt{margin:0 2px 7px!important}.jgo .zt b{font-size:14.5px!important}
.jgo .zt .zbt .btg{height:32px!important;padding:.5px 11px 0 4px!important;border-radius:10px}
.jgo .zt .zbt .btg img,.jgo .zt .zbt .btg .ic{width:25px!important;height:25px!important;border-radius:7px}
.jgo .zt .zbt .btg b{font-size:13.5px!important}
.jgo .steps{gap:6px!important}
.jgo .st .sb{padding:7px 8px 8px!important;border-radius:11px}
.jgo .st .sh{margin-bottom:5px!important;min-height:0!important}.jgo .st .sh>b{font-size:13px!important}.jgo .st .sh .hint{font-size:11px}
.jgo .ln{padding:7px 9px!important;border-radius:9px!important;min-height:0!important}
.jgo .ln+.ln{margin-top:5px}
.jgo .ln .hl{gap:6px 7px!important}
.jgo .ln .tb{min-width:30px!important;height:26px!important;padding:1px 6px 0!important;border-radius:8px!important;font-size:14.5px!important}
.jgo .ln .hm{font-size:17px!important}
.jgo .ln .ar{font-size:14px!important}
.jgo .ln .ha{height:26px!important;padding:1px 10px 0!important;border-radius:8px!important;font-size:13.5px!important}
.jgo .ln .dt{margin-top:5px!important;padding-top:5px!important;gap:6px!important}
.jgo .ln .dt .fn .ic{width:20px!important;height:20px!important}
.jgo .ln .dt .fn b{font-size:12.5px!important}.jgo .ln .dt .pt{font-size:11.5px}
.jgo .ln .ls{padding-top:3px!important;font-size:11.5px!important;line-height:16px!important}
.jgo .ln .lb{margin-bottom:5px!important}
.jgo .btg{height:26px!important}.jgo .btg img,.jgo .btg .ic{width:21px!important;height:21px!important}.jgo .btg b{font-size:12.5px!important}
.jgo .ijb{padding:6.75px 11px 5.25px!important}.jgo .ijb b{font-size:13px!important}.jgo .ijb span{font-size:11.5px!important}
.jgo .zt .pz{height:21px!important;font-size:11.5px!important;padding:1.5px 8px 0!important}
.jgo .zn.sp .ref{padding:7px 10px 4px!important;margin-top:7px!important}
/* one-line */
.jgo .sb{flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;gap:5px 8px!important}
.jgo .sh{min-height:0!important;flex:0 0 auto}
.jgo .sb>.ln,.jgo .sb>.ijb,.jgo .sb>.ref,.jgo .sb>:not(.sh){flex:1 1 380px;min-width:0}
.jgo .ln{display:flex!important;flex-wrap:wrap!important;align-items:center!important;gap:4px 8px!important}
.jgo .ln .hl{gap:5px 6px!important}
.jgo .ln .ar{display:none!important}
.jgo .ijb span{white-space:nowrap}
.jgo .ln .lb{margin:0!important}
.jgo .ln .hl{flex:0 0 auto}
.jgo .ln .dt{flex:1 1 auto;margin:0!important;padding:0!important;border:0!important;min-width:auto}
.jgo .ln .dt .fn b{overflow:visible!important;text-overflow:clip!important}
.jgo .ln .ls{flex:1 1 100%;padding-top:0!important}
.jgo .ijb{align-items:center!important}
/* grid align */
.jgo .ln .lb{flex:1 1 100%!important}
.jgo .ln .hl{flex-wrap:nowrap!important}
.jgo .ln .tb{width:32px!important;min-width:32px!important;padding:1px 0 0!important}
.jgo .ln .hm{width:72px;flex:none;white-space:nowrap;letter-spacing:-.6px!important}
.jgo .ln .ha{min-width:72px!important;padding:1.5px 8px 0!important}
.jgo .ln .dt{gap:5px!important}
.jgo .ln .dt .fn{gap:4px!important}
.jgo .sb{padding:8px!important}
.jgo .ln{padding:7px 10px!important}
.jgo .ln .cnt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:22px;padding:1px 8px 0;line-height:1;border-radius:7px;background:#ff8a1f;color:#fff;font-size:13px;font-weight:900;white-space:nowrap;margin-left:4px}
/* tidy rows */
.jgo .ln{container:ln/inline-size}
.jgo .ln .hm{width:auto!important;min-width:0!important}
.jgo .ln .ha{min-width:0!important;padding:1.5px 10px 0!important}
.jgo .ln .dt{flex:1 1 auto;justify-content:space-between}
@container ln (max-width:460px){.jgo .ln .ha+.ex+.dt,.jgo .ln .hl:has(.ha)+.dt{flex:1 1 100%;padding-top:5px!important;border-top:1px dashed #ecebf3!important}}
/* columns */
.jgo .ln{--c1:32px;--c2:70px;--g:8px}
.jgo .ln .hl{gap:0 var(--g)!important}
.jgo .ln .tb{width:var(--c1)!important;min-width:var(--c1)!important}
.jgo .ln .hm{width:var(--c2)!important;min-width:var(--c2)!important;flex:none}
.jgo .ln{column-gap:var(--g)!important}
.jgo .ln .dt .fn .ic{width:24px!important;height:24px!important;border-radius:6px}
.jgo .ln .dt .fn b{font-size:14px!important}
.jgo .ln .dt .fn{gap:6px!important}
@container ln (max-width:460px){.jgo .ln .hl:has(.ha)+.dt{padding-left:calc(var(--c1) + var(--c2) + var(--g)*2)!important;border-top:0!important;padding-top:2px!important}}
@media(max-width:560px){.jgo .ln{--c1:28px;--c2:60px;--g:6px}.jgo .ln .dt .fn .ic{width:22px!important;height:22px!important}}
.jgo .sb>.sh{flex:1 1 100%!important}
.jgo .ln{display:grid!important;grid-template-columns:var(--c1) var(--c2) minmax(0,1fr) auto!important;align-items:center!important;column-gap:var(--g)!important;row-gap:4px!important;--r1:1;--r2:2}
.jgo .ln:has(>.lb){--r1:2;--r2:3}
.jgo .ln .hl,.jgo .ln .dt{display:contents!important}
.jgo .ln>.lb{grid-row:1;grid-column:1/-1}
.jgo .ln .tb{grid-row:var(--r1);grid-column:1}
.jgo .ln .hm{grid-row:var(--r1);grid-column:2;width:auto!important;min-width:0!important}
.jgo .ln .ha{grid-row:var(--r1);grid-column:3;justify-self:start}
.jgo .ln .ex{grid-row:var(--r1);grid-column:4;justify-self:end}
.jgo .ln .fn{grid-row:var(--r1);grid-column:3;min-width:0;display:flex!important}
.jgo .ln .pt{grid-row:var(--r1);grid-column:4;justify-self:end}
.jgo .ln:has(.ha) .fn{grid-row:var(--r2)}
.jgo .ln:has(.ha) .pt{grid-row:var(--r2)}
.jgo .ln .fn b{min-width:0;overflow:hidden!important;text-overflow:ellipsis!important}
.jgo .ln .fn .cnt,.jgo .ln .fn em,.jgo .ln .fn .ic{flex:none}
.jgo .ln>.ls{grid-column:1/-1}
@container ln (max-width:360px){.jgo .ln{--c1:28px;--c2:54px;--g:6px}.jgo .ln .tb{height:24px!important;font-size:13px!important}.jgo .ln .hm{font-size:15px!important;letter-spacing:-.8px!important}.jgo .ln .dt .fn .ic{width:20px!important;height:20px!important}.jgo .ln .dt .fn b{font-size:13px!important}.jgo .ln .dt .fn{gap:4px!important}.jgo .ln .cnt{height:18px!important;padding:1.5px 5px 0!important;font-size:11px!important;margin-left:2px!important}.jgo .ln .pt{font-size:11px!important}}
.jgo .zbt .btg{height:38px!important;padding:0 14px 0 5px!important;border-radius:11px!important}
.jgo .zbt .btg img,.jgo .zbt .btg .ic{width:30px!important;height:30px!important;border-radius:8px!important}
.jgo .zbt .btg b{font-size:16px!important}
.jgo .ln .lb .btg{height:32px!important;padding:0 12px 0 4px!important}
.jgo .ln .lb .btg img,.jgo .ln .lb .btg .ic{width:26px!important;height:26px!important}
.jgo .ln .lb .btg b{font-size:14px!important}
.jgo .sb{background:none!important;box-shadow:none!important;padding:0!important;gap:5px!important}
.jgo .sb>.sh{padding:2px 2px 0}
.jgo .steps{gap:10px!important}
.jgo .zn{padding:10px!important}
.jgo .ln .tb{height:28px!important;font-size:15px!important;border-radius:8px!important}
.jgo .ln .hm{font-size:18.5px!important;line-height:28px!important;height:28px;display:flex;align-items:center;padding-top:1px;box-sizing:border-box}
.jgo .ln .dt .fn .ic{width:26px!important;height:26px!important}
.jgo .ln .dt .fn b{font-size:15px!important;line-height:28px}
.jgo .ln .pt{font-size:13px!important}
.jgo .ln .cnt{height:22px!important;font-size:12.5px!important}
.jgo .ln{--c2:76px}
.jgo .ln .dt .fn b{flex:0 1 auto!important;min-width:0!important;overflow:hidden!important;white-space:nowrap!important;text-overflow:ellipsis!important}.jgo .ln .fn em{margin-left:3px}
.jgo .ln{grid-template-columns:var(--c1) var(--c2) auto minmax(0,1fr) auto!important;row-gap:9px!important}
.jgo .ln>.lb{grid-column:1/-1!important;padding-bottom:1px}.jgo .ln>.ls{grid-column:1/-1!important}
.jgo .ln .hx{grid-row:var(--r1);grid-column:3;display:inline-flex;align-items:center;gap:4px}
.jgo .ln .hx .ha,.jgo .ln .hx .ex{grid-row:auto!important;grid-column:auto!important}
.jgo .ln.ln .fn{grid-row:var(--r1)!important;grid-column:3/5!important;justify-self:start!important}
.jgo .ln.ln:has(.hx) .fn{grid-column:4!important}.jgo .zn.sp .ln:has(.hx){--c2:max-content;column-gap:6px!important}.jgo .zn.sp .ln:has(.hx) .hm{font-size:15.5px!important}.jgo .zn.sp .ln .hx .ha{padding:1.5px 7px 0!important}.jgo .zn.sp .ln:has(.hx) .fn{gap:4px!important}.jgo .zn.sp .ln:has(.hx) .fn em{margin-left:1px}.jgo .ln.ln:has(.hx) .fn{justify-self:stretch!important}
.jgo .ln.ln:has(.hm:empty):not(:has(.hx)) .fn{grid-column:2/5!important}
.jgo .ln.ln .pt{grid-row:var(--r1)!important;grid-column:5!important}
.jgo .ln.ln.w2:has(.hx) .fn{grid-row:var(--r2)!important;grid-column:2/5!important}.jgo .ln.ln.w2:has(.hx) .pt{grid-row:var(--r2)!important}@container ln (max-width:270px){.jgo .ln.ln:has(.hx) .fn{grid-row:var(--r2)!important;grid-column:2/5!important}.jgo .ln.ln:has(.hx) .pt{grid-row:var(--r2)!important}}
@media(min-width:900px){.jgo .hero{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)!important}.jgo .dep{padding:18px 24px!important}.jgo .dep .k{font-size:14px;line-height:20px}.jgo .dep .t{font-size:50px;margin:4px 0 8px}.jgo .dep .t small{font-size:15.5px}.jgo .dep .cd{height:31px;padding:0 14px;font-size:14px}.jgo .dep ul{font-size:14px;line-height:22px;margin-top:10px}.jgo .dep .dac{margin-top:16px}.jgo .dep::after{width:220px;height:220px}}
.jgo .brief .nbl{font-size:13px;font-weight:850;color:var(--sub);margin-top:2px}.jgo .brief .nbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.jgo .brief .nb{display:flex;align-items:center;gap:10px;height:42px;padding:0 14px 0 6px;border-radius:13px;background:#f6f5fb;border:1px solid #e6e4f0;white-space:nowrap}.jgo .brief .nb .ic{width:32px;height:32px;border-radius:9px;flex:none}.jgo .brief .nb b{font-size:15.5px;font-weight:900;padding-top:1.5px}.jgo .brief .nb small{font-size:12px;font-weight:800;color:#8d8aa6;padding-top:1.5px}
.jgo .ln{padding:11px 12px!important;border-radius:11px!important}.jgo .ijb{min-height:48px;display:flex!important;align-items:center;justify-content:center!important;text-align:center}.jgo .ijb b{display:inline-flex;align-items:center;gap:12px;font-size:18px!important;font-weight:900;letter-spacing:.32em;padding:0 0 1px;line-height:1}.jgo .ijb b i{font-style:normal;letter-spacing:0;font-size:16px!important}
.jgo .zn.sp .sh>b{color:#fff!important}.jgo .zn.sp .sh .hint{color:#ffffffd9!important}
.jgo .st.need .ln .pt{display:none!important}
@container ln (max-width:340px){.jgo .ln{--c2:62px;--g:6px}.jgo .ln .hm{font-size:16.5px!important;letter-spacing:-.6px!important}.jgo .ln .dt .fn b{font-size:14px!important}.jgo .ln .cnt{padding:1px 6px 0!important;font-size:12px!important}.jgo .ln .pt{font-size:12px!important}.jgo .ln .dt .fn{gap:4px!important}}
.jgo .ln>*,.jgo .ln .hl>*,.jgo .ln .dt>*{align-self:center!important;margin-top:0!important;margin-bottom:0!important}
@media(max-width:560px){.jgo .ln .ha{min-width:80px!important}.jgo .ln .tb{width:30px!important;min-width:30px!important}.jgo .zt{flex-wrap:wrap;row-gap:6px}.jgo .zn{padding:8px 6px 10px}.jgo .st .sb{padding:8px!important}.jgo .ln{padding:9px 10px!important}.jgo .ln .hl{gap:6px 8px}.jgo .ln .tb{min-width:34px;height:30px;font-size:16px}.jgo .ln .hm{font-size:19px}.jgo .ln .ar{display:none}.jgo .ln .ha{height:30px;font-size:15px;padding:0 11px}.jgo .zt .zbt::before{display:none}.jgo .zt>span:not(.zbt):not(.pz){display:none}}
.jgo .zt .zbt::before{content:"미끼";font-size:12px;font-weight:700;color:#8a87a0}
.jgo .zn.sp .zt .zbt::before{color:rgba(255,255,255,.8)}
.jgo .zt .zbt{position:static;font-style:normal;margin-left:auto;font-size:inherit;color:inherit;overflow:visible;display:inline-flex;align-items:center;gap:6px;flex:none}
.jgo .zt .zbt .rb{height:46px;font-size:16px;padding-right:16px}
.jgo .zt .zbt .rb .ic{width:38px;height:38px}
.jgo .zt{align-items:center!important;margin-bottom:10px!important}
.jgo .zt b{font-size:17px!important}
.jgo .steps::before{display:none}
.jgo .st{grid-template-columns:minmax(0,1fr)!important}
.jgo .st>.sn{display:none}
.jgo .st .sh>b{font-size:15.5px}
.jgo .ln .fn b{font-size:15px}
.jgo .st.ij>.sn{background:#ffc928;color:#5a3d00;font-size:16px;padding-top:0;box-shadow:0 0 0 4px rgba(255,201,40,.35)}
.jgo .ijb{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding:9px 14px;border-radius:12px;background:linear-gradient(90deg,#fff3c2,#ffe27a);color:#5a3d00}
.jgo .ijb b{font-size:15px;font-weight:800;white-space:nowrap}
.jgo .ijb span{font-size:12.5px;color:#7a5a10}
.jgo .steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;position:relative}
.jgo .steps::before{content:"";position:absolute;left:15px;top:16px;bottom:16px;width:2px;background:var(--pz2)}
.jgo .st{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr);gap:8px}
.jgo .st>.sn{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding-top:1px;line-height:1;border-radius:50%;font-size:15px;font-weight:900;background:#fff;color:var(--sp2);box-shadow:inset 0 0 0 2px var(--pz2)}
.jgo .st.sp>.sn{background:var(--sp2);color:#fff;box-shadow:none}
.jgo .st.tj>.sn{background:#ffc928;color:#5a3d00;box-shadow:none}
.jgo .sb{min-width:0;border-radius:14px;padding:9px 11px;display:flex;flex-direction:column;gap:6px;background:var(--pz1);box-shadow:inset 0 0 0 1px var(--pz2)}
.jgo .st.sp .sb{background:linear-gradient(160deg,var(--sp1),var(--sp2) 70%,var(--sp3));box-shadow:0 6px 16px var(--spS)}
.jgo .st.tj .sb{background:#fff7d6;box-shadow:inset 0 0 0 2px #ffc928}
.jgo .sh{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-height:34px}
.jgo .sh>b{font-size:15px;line-height:20px;font-weight:850;margin-right:2px;white-space:nowrap}
.jgo .st.sp .sh>b,.jgo .st.sp .sh .hint{color:#fff}
.jgo .sh .hint{font-size:12px;font-weight:700;color:var(--sub);white-space:nowrap}
.jgo .keep,.jgo .chg{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:1.5px 8px 0;line-height:1;border-radius:999px;font-size:11.5px;font-weight:850;white-space:nowrap}
.jgo .keep{background:#e5f6ea;color:#1f7a45}
.jgo .chg{background:#fff1d6;color:#a06d00}
.jgo .ln{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;background:#fff;border-radius:11px;padding:7px 10px;min-height:44px;box-shadow:0 1px 2px #0000000f}
.jgo .ln.tj{box-shadow:0 0 0 2px #ffc928}
.jgo .ln .lb{display:inline-flex;align-items:center;gap:5px}
.jgo .ln .lt{display:inline-flex;align-items:center;gap:5px;min-width:96px}
.jgo .ln .tm{font-size:14px;font-weight:800;color:#2b3a55;font-variant-numeric:tabular-nums;white-space:nowrap}
.jgo .ln .fn{display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}
.jgo .ln .fn .ic{width:28px;height:28px;border-radius:7px;flex:none}
.jgo .ln .fn b{font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .ln .fn em{font-style:normal;font-size:13px;font-weight:850;color:var(--sp2);white-space:nowrap}
.jgo .ln .pt{font-size:12.5px;font-weight:750;color:var(--sub);white-space:nowrap}
.jgo .ln .ls{flex-basis:100%;font-size:12.5px;line-height:18px;color:#4b4866;font-weight:650;border-top:1px dashed #efedf6;padding-top:5px}
.jgo .goal{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.jgo .goal .g{border-radius:14px;padding:10px 12px;min-width:0}
.jgo .goal .pre{background:var(--pz1);box-shadow:inset 0 0 0 1px var(--pz2)}
.jgo .goal .sp{background:linear-gradient(135deg,var(--sp1),var(--sp3));color:#fff}
.jgo .goal .fk{font-size:11.5px;line-height:16px;font-weight:800;color:#5d6a86;white-space:nowrap}
.jgo .goal .sp .fk{color:#e9ddff}
.jgo .goal .fv{margin-top:2px;font-size:16px;line-height:22px;font-weight:800;letter-spacing:-.02em;word-break:keep-all}
.jgo .goal .fs{margin-top:6px;display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:12px;line-height:18px;font-weight:650;color:#4e5a76}
.jgo .goal .sp .fs{color:#efe7ff}
.jgo .goal .fs em{font-style:normal;color:#5d6a86}
.jgo .phz{border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:8px}
.jgo .phz.pre{background:var(--pz1);box-shadow:inset 0 0 0 1px var(--pz2)}
.jgo .phz.sp{background:linear-gradient(160deg,var(--sp1),var(--sp2) 60%,var(--sp3));box-shadow:0 6px 18px var(--spS)}
.jgo .phz .ph{margin:0 2px}
.jgo .phz.sp .ph,.jgo .phz.sp .ph small{color:#fff}
.jgo .phz.sp .ph small{opacity:.8}
.jgo .phz.sp .rule{border-color:transparent;box-shadow:0 1px 3px #2a145a33}
.jgo .rbw{display:flex;align-items:center;gap:6px;min-width:0}
.jgo .rbw .sn{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding-top:1px;line-height:1;border-radius:50%;background:var(--spk);color:var(--sp2);font-size:11.5px;font-weight:850;flex:none}
.jgo .phz.pre .rbw .sn{background:#e3e9f3;color:#4b5a78}
.jgo .rule.blu{box-shadow:0 0 0 2px #ffd65a!important}
.jgo .tg.tj{background:#2a6fd0;color:#fff}
.jgo .intu{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 2px #ffd65a,0 4px 14px #2a145a40;display:flex;flex-direction:column;gap:6px}
.jgo .intu .ih{display:flex;align-items:center;gap:7px;min-width:0}
.jgo .intu .ih .ic{width:28px;height:28px;border-radius:7px}
.jgo .intu .ih b{font-size:15px;line-height:20px;font-weight:850;white-space:nowrap}
.jgo .intu .ih small{color:#7d58d0;font-weight:800;font-size:12px}
.jgo .intu .tj{display:inline-flex;align-items:center;justify-content:center;height:20px;padding:1px 8px 0;line-height:1;border-radius:999px;background:#2a6fd0;color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
.jgo .intu .ist{display:flex;align-items:center;gap:6px;font-size:12px;line-height:18px;font-weight:750;color:#3e3c58}
.jgo .intu .sn{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;padding-top:1px;line-height:1;border-radius:50%;background:#ece6fb;color:#6a3fd1;font-size:11px;font-weight:850;flex:none}
.jgo .intu .ifs{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding-left:24px}
.jgo .intu .if{display:inline-flex;align-items:center;gap:5px;height:26px;padding:1px 9px 0 4px;line-height:1;border-radius:999px;background:#f6f3fd;box-shadow:inset 0 0 0 1px #e6defa;font-size:12px;font-weight:700;color:#3e3c58;white-space:nowrap}
.jgo .intu .if .ic{width:18px;height:18px;border-radius:5px;margin-top:-1px}
.jgo .intu .if b{color:#6a3fd1;font-weight:850}
.jgo .gp{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:19px;color:#3e3a58}
.jgo .gp .pl{margin-top:-1px}
.jgo .ph{display:flex;align-items:baseline;gap:6px;margin-top:2px;font-size:12.5px;line-height:18px;font-weight:800;color:#3e3c58}
.jgo .ph small{font-weight:600;color:var(--sub);font-size:11.5px}
.jgo .ph.sp{color:#7442c8}
.jgo .rules{display:flex;flex-direction:column;gap:6px}
.jgo .rule{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px 8px;min-height:46px;border:1px solid var(--line);border-radius:12px;padding:6px 10px;background:var(--wh)}
.jgo .rb{display:inline-flex;align-items:center;justify-content:center;height:24px;padding:1.5px 8px 0;line-height:1;border-radius:999px;background:#faf6ef;box-shadow:inset 0 0 0 1px #efe6d6;color:#5b4630;font-weight:650;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.jgo .rb.no{background:#f3f2f8;box-shadow:none;color:var(--sub)}
.jgo .rb.mo{background:#eef6ff;box-shadow:inset 0 0 0 1px #d4e6fb;color:#1f5fa6}
.jgo .rc{min-width:0}
.jgo .rc b{display:block;font-size:13px;line-height:18px;font-weight:750;color:#2b3a55;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .rc small{display:block;font-size:11.5px;line-height:16px;color:var(--sub);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .ra{display:flex;align-items:center;justify-content:flex-end;gap:4px}
.jgo .ac{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 10px;line-height:1;border-radius:999px;font-weight:800;font-size:12px;white-space:nowrap}
.jgo .ac.h{background:#e2efff;color:#1f66b8}.jgo .ac.d{background:#fff1d6;color:#a06d00}.jgo .ac.t{background:#ffe5ea;color:#c92f48}.jgo .ac.l{background:#f0f0f5;color:#7d7b92}
.jgo .tg{display:inline-flex;align-items:center;justify-content:center;height:18px;padding:0.5px 6px 0;line-height:1;border-radius:6px;font-size:10.5px;font-weight:800;white-space:nowrap;flex:none}
.jgo .tg.ex{background:#f3f2f8;color:#77738e;box-shadow:inset 0 0 0 1px #e1deec}
.jgo .tg.pat{background:#efeaff;color:#5b3fd0}.jgo .tg.cb{background:#ffe5ea;color:#c92f48}.jgo .tg.mo{background:#e2efff;color:#1f66b8}
.jgo .rs{grid-column:1/-1;display:flex;align-items:center;gap:6px;font-size:11.5px;line-height:16px;color:#4b4866;font-weight:600;border-top:1px dashed #efedf6;padding-top:5px;min-width:0}
.jgo .rs span:last-child{min-width:0}
.jgo .nt{margin:0;padding:9px 12px 9px 24px;font-size:12px;line-height:19px;color:#5d5a78;background:#f7f8fc;border-radius:12px}
.jgo .prep{padding:14px;border-radius:14px;background:#f7f5fc;text-align:center;font-size:13px;line-height:20px;font-weight:700;color:#4b4866}
.jgo .prep small{display:block;font-weight:600;color:var(--sub);font-size:12px}
.jgo .fsh{display:flex;flex-direction:column}
.jgo .fr{display:flex;align-items:center;gap:8px;min-height:32px;border-top:1px dashed #efedf6;font-size:12.5px}
.jgo .fr:first-child{border-top:0}
.jgo .fr .nm{flex:1;min-width:0;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .fr .bt{font-size:11.5px;color:var(--sub);white-space:nowrap}
/* 아래 두 칸 */
.jgo .g2{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:16px;margin-top:16px;align-items:start}
.jgo .box{padding:18px 20px;min-width:0}
.jgo .achs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.jgo .acd{border:1px solid var(--line);border-radius:16px;padding:12px 14px;background:var(--wh);min-width:0}
.jgo .acd.hot{border-color:#b9d8ff;box-shadow:0 0 0 3px #2a7fd414}
.jgo .acd.off{background:#fbfbfd}
.jgo .ah{display:flex;align-items:center;gap:10px}
.jgo .em{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;font-size:18px;line-height:1;background:#eef5ff}
.jgo .acd.off .em{background:#f1f0f6;filter:grayscale(.6)}
.jgo .ah>div{min-width:0}
.jgo .ah b{display:block;font-size:13.5px;line-height:19px;font-weight:750}
.jgo .ah small{display:block;font-size:11.5px;line-height:16px;color:var(--sub);font-weight:600}
.jgo .fit{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
.jgo .acd ul{margin:8px 0 0;padding-left:16px;font-size:12px;line-height:19px;color:#3e3c58}
.jgo .chk{display:flex;flex-direction:column;gap:8px}
.jgo .ck{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;min-height:42px;border:1px solid var(--line);border-radius:14px;padding:6px 12px;background:var(--wh);font-size:13px;cursor:pointer;min-width:0}
.jgo .ck .bx{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:6px;border:2px solid #cfcde0;color:#fff}
.jgo .ck.on .bx{background:var(--sea);border-color:var(--sea)}
.jgo .ck.on .nm{color:var(--sub);text-decoration:line-through;text-decoration-color:#b9b6c9}
.jgo .ck .nm{font-weight:650;min-width:0}
.jgo .ck .bq{margin-left:auto;display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--sub);white-space:nowrap}
.jgo .tl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.jgo .tv{all:unset;box-sizing:border-box;display:block;border:1px solid var(--line);border-radius:14px;padding:10px;background:var(--wh);font-size:12px;cursor:pointer;min-width:0;transition:transform .15s,box-shadow .15s}
.jgo .tv:hover{transform:translateY(-1px);box-shadow:0 6px 16px -10px #2a2a6a88}
.jgo .tv.cur{border-color:var(--sea);box-shadow:0 0 0 3px #2a7fd41f}
.jgo .tv .tt{display:flex;align-items:baseline;gap:5px;font-size:16px;line-height:20px;font-weight:800;font-variant-numeric:tabular-nums}
.jgo .tv .tt small{font-size:11px;font-weight:700;color:var(--sub)}
.jgo .tv .tt small.g{color:#16a36a}
.jgo .tv .tr{color:var(--sub);font-size:11px;line-height:15px;margin:2px 0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .tv .tod{display:flex;gap:3px;margin-bottom:6px}
.jgo .tv .tod i{flex:1;height:6px;border-radius:3px;background:var(--day)}
.jgo .tv .tod i.sun{background:var(--sun)}.jgo .tv .tod i.nit{background:var(--nit)}
.jgo .tv .ae{display:flex;gap:3px;flex-wrap:wrap;min-height:18px;font-size:14px;line-height:18px}
.jgo .tv .ae .none{font-size:11px;color:#b0adc2}
.jgo .tips{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.jgo .tip{background:var(--wh);border:1px solid var(--line);border-radius:16px;padding:12px 14px;font-size:12.5px;line-height:20px}
.jgo .tip b{display:block;font-size:13.5px;margin-bottom:4px}
.jgo .tip ul{margin:0;padding-left:16px}
.jgo .src{margin:12px 4px 0;font-size:12px;line-height:19px;color:var(--sub)}
.jgo .emp{padding:40px 20px;text-align:center;color:var(--sub);font-size:13.5px;line-height:22px}
.jgo .emp b{display:block;color:var(--ink);font-size:15px;line-height:22px;margin-bottom:2px}
.jgo .bd.in{animation:jgoIn .28s cubic-bezier(.2,.8,.2,1) both}@keyframes jgoIn{from{opacity:0;transform:translateY(8px)}}
.jgo .rule{min-height:54px;padding:8px 12px}
.jgo .rule .rc b{font-size:14.5px;line-height:20px}
.jgo .rule .rc small{font-size:12.5px;line-height:18px}
.jgo .phz .ph{font-size:14px}
.jgo .phz .ph small{font-size:12px}
.jgo .ac{height:30px;padding:0 12px;font-size:13px}
.jgo .rs{font-size:12.5px;line-height:18px}
.jgo .gp{font-size:13.5px;line-height:20px}
.jgo .nt{font-size:13px;line-height:20px}
.jgo .goal .fv{font-size:17.5px;line-height:24px}
.jgo .goal .fs{font-size:13px}
.jgo .rb{gap:8px;height:40px;padding:0 13px 0 4px;font-size:14.5px;font-weight:800;color:#4a3518;background:#fff6e6;box-shadow:inset 0 0 0 1.5px #f0d9ad;justify-self:start;max-width:100%}
.jgo .rb.no{height:30px;padding:1.5px 11px 0;font-size:12px}
.jgo .rule .rc small{white-space:normal;word-break:keep-all}
.jgo .rb .ic{width:34px;height:34px;border-radius:9px;flex:none;margin-top:-1.5px;background:#2a2520;box-shadow:0 1px 3px #0003}
.jgo .rb>span{overflow:hidden;text-overflow:ellipsis}
.jgo .rd{container-type:inline-size}
@container (max-width:520px){.jgo .rule:has(.rb){grid-template-columns:auto minmax(0,1fr)}.jgo .rule:has(.rb) .ra{grid-column:2;justify-content:flex-start}}
@media(max-width:1100px){.jgo .rounds{grid-template-columns:minmax(0,1fr)}.jgo .g2{grid-template-columns:minmax(0,1fr)}}
@media(max-width:900px){.jgo .hero{grid-template-columns:minmax(0,1fr)}.jgo .achs{grid-template-columns:minmax(0,1fr)}.jgo .tips{grid-template-columns:minmax(0,1fr)}}
@media(max-width:640px){.jgo .goal{grid-template-columns:minmax(0,1fr)}.jgo .flow{grid-template-columns:minmax(0,1fr);gap:8px}.jgo .fa{display:none}.jgo .fl{flex-direction:row;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:10px 12px}.jgo .fl em{flex-basis:100%}.jgo .chs{margin-left:0}.jgo .rt-h{flex-direction:column;align-items:flex-start}
 .jgo .rule{grid-template-columns:auto minmax(0,1fr)}.jgo .rule .ra{grid-column:1/-1;justify-content:flex-start}.jgo .rb{max-width:230px}
 .jgo .dep{padding:18px}.jgo .rd,.jgo .box,.jgo .brief{padding:14px}.jgo .tl{grid-template-columns:repeat(2,minmax(0,1fr))}.jgo .ck .bq .w{display:none}}
@media(prefers-reduced-motion:reduce){.jgo *{animation:none!important;transition:none!important}}
.jgo .obait{margin-top:16px}.jgo .obait .chk{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:8px}
.jgo .ogde{display:grid;grid-template-columns:290px minmax(0,1fr);gap:16px;align-items:start}
.jgo .ogls{position:sticky;top:8px;max-height:calc(100vh - 40px);overflow:auto;padding:12px 10px;display:flex;flex-direction:column;gap:2px;scrollbar-width:thin}
.jgo .oggr{font-size:12px;font-weight:800;color:var(--sub);margin:12px 6px 4px;white-space:nowrap}.jgo .oggr:first-child{margin-top:2px}
.jgo .oggs{font-size:11.5px;font-weight:700;color:var(--sub);margin:6px 8px 2px;opacity:.8}
.jgo .ogi{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:9px;min-height:38px;padding:6px 10px;border-radius:12px;cursor:pointer;font-size:13.5px;font-weight:700}
.jgo .ogi:hover{background:#6d4fe012}.jgo .ogi.on{background:#6d4fe01c;box-shadow:inset 0 0 0 2px var(--pri)}.jgo .ogi.dn .nm{opacity:.5}
.jgo .ogi:focus-visible{outline:2px solid var(--pri);outline-offset:1px}
.jgo .ogi .em{flex:none;width:22px;text-align:center;font-size:17px;line-height:1}
.jgo .ogi .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;word-break:keep-all}
.jgo .ogcd{flex:none;font-size:12px;font-weight:800;color:var(--pri);white-space:nowrap}
.jgo .ogdt{min-height:300px}
.jgo .ogdh{display:flex;align-items:flex-start;gap:12px}.jgo .ogdh>div{flex:1;min-width:0}
.jgo .ogdh h3{margin:0;font-size:19px;line-height:26px;font-weight:800;word-break:keep-all}.jgo .ogdh p{margin:2px 0 0;font-size:13px;line-height:20px;color:var(--sub)}
.jgo .ogdn{flex:none;background:var(--wh);color:var(--pri);box-shadow:inset 0 0 0 1.5px #6d4fe055}.jgo .ogdn.on{background:#16a36a;color:#fff;box-shadow:none}
.jgo .ogsb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0 10px}
.jgo .ogsb>div{background:var(--wh);border:1px solid var(--line);border-radius:14px;padding:11px 14px;min-width:0}
.jgo .ogsb b{display:block;font-size:21px;line-height:28px;font-weight:800;color:var(--pri);white-space:nowrap}.jgo .ogsb span{display:block;font-size:12px;line-height:18px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .ogwy{font-size:12.5px;font-weight:700;color:var(--sub);margin:4px 2px 8px}
.jgo .ognx{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}
.jgo .ogv{display:flex;align-items:center;gap:4px;background:var(--wh);border:1px solid var(--line);border-radius:12px;padding:4px 6px 4px 4px;min-width:0}.jgo .ogv.on{border-color:var(--pri);box-shadow:0 0 0 1px var(--pri)}
.jgo .ogvb{all:unset;box-sizing:border-box;flex:1;min-width:0;cursor:pointer;padding:5px 8px;border-radius:9px}.jgo .ogvb:focus-visible{outline:2px solid var(--pri)}
.jgo .ogvb b{display:block;font-size:13.5px;line-height:19px;white-space:nowrap}.jgo .ogvb small{display:block;font-size:11.5px;line-height:16px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jgo .ogab{all:unset;box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;color:#8b6cf0;cursor:pointer}
.jgo .ogab:hover{background:#8b6cf01a}.jgo .ogab.on{background:#6d4fe0;color:#fff}.jgo .ogab:focus-visible{outline:2px solid var(--pri)}
.jgo .ogrt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.jgo .ogst{background:var(--wh);border:1px solid var(--line);border-radius:14px;padding:11px 12px;min-width:0}.jgo .ogst.zero{opacity:.6}
.jgo .ogrt.one{grid-template-columns:minmax(0,1fr)}.jgo .ogrt.one .ogst{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:18px;align-content:start}.jgo .ogrt.one .ogst>h4,.jgo .ogrt.one .ogst>.ognt{grid-column:1/-1}.jgo .ogoff{margin-top:8px}
@media(max-width:700px){.jgo .ogrt.one .ogst{grid-template-columns:minmax(0,1fr)}}
.jgo .ogst h4{display:flex;align-items:center;gap:6px;margin:0 0 6px;font-size:13.5px;line-height:20px;white-space:nowrap}
.jgo .ogfl{margin-top:6px;font-size:13px}.jgo .ogfl .ogfr{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.jgo .ogfl.sk{background:#f6f4ff;border-radius:10px;padding:6px 8px}.jgo .ogsk{display:flex;flex-direction:column;gap:2px;margin:5px 0 0 29px;font-size:12.5px;font-weight:700;color:#4a3d9a;line-height:1.45}.jgo .ogsk span::before{content:'▸ ';color:#8a7fd6}.jgo .pl.mo{background:#e9f7ee;color:#1f7a45}.jgo .pl.hk{background:#ffe9d6;color:#b4500f}.jgo .pl.hk.t{background:#ffe0e6;color:#b31d45}.jgo .pl.hk.l{background:#eceef3;color:#5a6070}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .jgo .ogfl.sk{background:#2a2645}:root:not([data-theme=light]) .jgo .ogsk{color:#cfc6ff}}:root[data-theme=dark] .jgo .ogfl.sk{background:#2a2645}:root[data-theme=dark] .jgo .ogsk{color:#cfc6ff}.jgo .ogfl .ic{width:24px;height:24px;border-radius:6px}
.jgo .ogfl b{white-space:nowrap;word-break:keep-all}.jgo .ogfl.got b{opacity:.55}.jgo .ogtm{font-size:12px;color:var(--sub);white-space:nowrap}
.jgo .ogck{color:#16a36a;font-weight:900}.jgo .pl.sp{background:#efe4ff;color:#6a2fb8}
.jgo .ognt{font-size:12.5px;line-height:19px;color:var(--sub)}
.jgo .ogtl{margin:14px 0 0;padding:10px 14px 10px 30px;background:#fff8e8;border-radius:12px;font-size:13px;line-height:21px}
.jgo .ogtip{margin-top:16px;background:#fff8e8;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:21px}
@media(max-width:1100px){.jgo .ognx{grid-template-columns:repeat(2,minmax(0,1fr))}.jgo .ogrt{grid-template-columns:minmax(0,1fr)}}
@media(max-width:900px){.jgo .ogde{grid-template-columns:minmax(0,1fr)}.jgo .ogls{position:static;max-height:300px}.jgo .ogsb{grid-template-columns:minmax(0,1fr)}.jgo .obait .chk{grid-template-columns:minmax(0,1fr)}}
@media(prefers-color-scheme:dark){.jgo .ogtl,.jgo .ogtip{background:#2c2620;color:#e6d3b8}.jgo .pl.sp{background:#33264a;color:#cdb4ff}

.jgo{--ink:#eceaf3;--sub:#a09cb0;--line:#34313f;--card:#1f1d28d8;--wh:#18171f}
.jgo .card{border-color:#2e2b3a}.jgo .chs{background:#2a2734}.jgo .ch{color:#c9c5d8}.jgo .ch.on{background:#3a3650;color:#fff}
.jgo .pl{background:#2e2b3a;color:#c9c5d8}.jgo .pl.bt,.jgo .rb{background:#2c2620;color:#e6d3b8;box-shadow:inset 0 0 0 1px #4a3f30}.jgo .rb.no{background:#26242f;color:var(--sub);box-shadow:none}.jgo .rb.mo{background:#1c2a3e;color:#9cc8ff;box-shadow:none}
.jgo .pl.day{background:#3a3115;color:#f2cf5b}.jgo .pl.sun{background:#3d2516;color:#f6a46a}.jgo .pl.nit{background:#25264a;color:#b8bbff}.jgo .pl.blue,.jgo .ac.h,.jgo .tg.mo{background:#1c2a3e;color:#9cc8ff}
.jgo .pl.u1{background:#173a2b;color:#6fdca6}.jgo .pl.u2,.jgo .ac.d{background:#3a2f1a;color:#f5c97a}.jgo .pl.u3,.jgo .ac.t,.jgo .tg.cb{background:#3e1d25;color:#ff9aac}.jgo .ac.l,.jgo .tg.ex{background:#2a2832;color:#a09cb0;box-shadow:none}.jgo .tg.pat{background:#2e2950;color:#cfc6ff}
.jgo .rh .no{background:#eceaf3;color:#16151a}.jgo .focus{background:linear-gradient(120deg,#1d2a3e,#272040)}.jgo .focus .fk,.jgo .focus .fs{color:#a9b5cf}
.jgo .goal .pre,.jgo .phz.pre{background:#1f2533;box-shadow:inset 0 0 0 1px #2d3548}
.jgo .goal .fk,.jgo .goal .fs{color:#a9b5cf}
.jgo .goal .sp .fk,.jgo .goal .sp .fs{color:#efe7ff}
.jgo .intu{background:#211d30}
.jgo .intu .ist,.jgo .intu .if{color:#dcd6ee}
.jgo .intu .if{background:#2b2540;box-shadow:inset 0 0 0 1px #3a3254}
.jgo .intu .sn{background:#3a3058;color:#cdb8ff}
.jgo .rc b{color:#dfe6f5}.jgo .fl span.nm,.jgo .gp,.jgo .ph,.jgo .rs,.jgo .acd ul{color:#cfcbe0}.jgo .one{background:#1c2636;color:#cfdcf2}.jgo .nt,.jgo .prep{background:#23212c;color:#bdb9cf}.jgo .acd.off{background:#1b1a22}.jgo .em{background:#1c2a3e}
.jgo .rs,.jgo .fr{border-top-color:#2e2b3a}.jgo .ck .bx{border-color:#4a4660}}
/* 알약 글씨 가운데: 줄 높이 = 상자 높이 */
.jgo .pl.pl.pl{line-height:22px;padding-top:0;padding-bottom:0}.jgo .ch.ch.ch{line-height:29px;padding-top:.5px;padding-bottom:0}.jgo .dep .cd.cd{line-height:28px;padding-top:.5px;padding-bottom:0}@media(min-width:900px){.jgo .dep .cd.cd{line-height:31px}}.jgo .db.db{line-height:32px;padding-top:1px;padding-bottom:0}.jgo .zt .pz.pz{line-height:21px}.jgo .ln .tb.tb{line-height:28px}.jgo .keep.keep,.jgo .chg.chg{line-height:22px;padding-top:0;padding-bottom:0}.jgo .ln .cnt.cnt{line-height:22px}.jgo .btg.btg .mtm i{line-height:18px;padding-top:1px;padding-bottom:0}.jgo .em.em{line-height:32px}
`;
  let stEl = null;
  function addCss() { if (stEl && stEl.isConnected) return; stEl = document.createElement('style'); stEl.textContent = css; document.head.appendChild(stEl); }

  /* ---------- 저장 (고른 항로 · 미끼 체크) ---------- */
  const S = { ln: 'i', ck: {}, sel: null, as: null, av: null, sub: 'boat' };
  const OSK = 'jamkeon.ocean.sub';
  const subOk = k => (k === 'boat' || k === 'tip' || k === 'ach') && !(k === 'ach' && window.JamAuth && window.JamAuth.can && window.JamAuth.can('gath.oach') === 'h');
  const readSub = () => { let v = 'boat'; try { v = localStorage.getItem(OSK) || 'boat'; } catch (e) {} return subOk(v) ? v : 'boat'; };
  function readS() {
    let v = {}; try { v = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { v = {}; }
    S.ln = v.ln === 'r' ? 'r' : 'i';
    S.ck = v.ck && typeof v.ck === 'object' && !Array.isArray(v.ck) ? v.ck : {};
    S.as = Number.isInteger(v.as) ? v.as : null; S.sub = readSub();
  }
  function wrS() {
    // 지나간 배의 체크는 지움
    const cut = curSlot(Date.now()) - 1;
    Object.keys(S.ck).forEach(k => { if (+k.split(':')[0] < cut || !Array.isArray(S.ck[k]) || !S.ck[k].length) delete S.ck[k]; });
    try { localStorage.setItem(KEY, JSON.stringify({ ln: S.ln, ck: S.ck, as: S.as })); } catch (e) {}
  }

  /* ---------- 데이터 ---------- */
  let D = null, dP = null, dErr = null, FS = null;
  function load(url) {
    return dP || (dP = fetch(url || './data/gather/ocean.json?v=' + VER).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(j => { D = j; FS = null; return j; }, e => { dErr = e; dP = null; throw e; }));
  }

  /* ---------- 시간표 ---------- */
  const curSlot = now => { const s = Math.floor(now / H2); return now - s * H2 < WIN + SAIL ? s : s + 1; };
  const phase = (c0, now) => now < c0 * H2 ? 0 : now < c0 * H2 + WIN ? 1 : 2;
  const routeOf = (slot, ln) => { const P = D.P[ln], i = ((slot + 136) % 144 + 144) % 144; return P[i]; };
  const two = n => String(n).padStart(2, '0');
  const hm = ms => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  const dayKey = ms => { const d = new Date(ms); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
  function dayTag(ms, now) {
    const a = new Date(now); a.setHours(0, 0, 0, 0); const b = new Date(ms); b.setHours(0, 0, 0, 0);
    const n = Math.round((b - a) / 864e5); if (n === 0) return ''; if (n === 1) return '내일'; if (n === 2) return '모레';
    return (b.getMonth() + 1) + '/' + b.getDate();
  }
  const whenTxt = (ms, now) => { const t = dayTag(ms, now); return (t ? t + ' ' : '') + hm(ms); };
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); if (s >= 3600) { const m = Math.floor(s % 3600 / 60); return `${Math.floor(s / 3600)}시간${m ? ' ' + m + '분' : ''}`; } return s >= 60 ? `${Math.floor(s / 60)}분 ${two(s % 60)}초` : `${s}초`; }
  const durM = ms => { const m = Math.max(1, Math.ceil(ms / MIN)); return m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : m + '분'; };

  /* ---------- 데이터 조각 ---------- */
  let host = null, root = null, body = null, C = {}, tick = 0, sig = '';
  const ICO = id => (C.ICO || defICO)(id);
  const F = id => D.F[id] || {};
  const img = ic => ic ? `<img class="ic" src="${esc(ICO(ic))}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">` : '';
  const baitName = id => D.B[id] ? D.B[id][0] : F(id).ko || '';
  const baitIc = id => D.B[id] ? D.B[id][1] : F(id).ic;
  const baitChip = (id, mo) => `<span class="rb${mo ? ' mo' : ''}">${img(baitIc(id))}<span>${mo ? '↻ ' : ''}${esc(mo ? F(id).ko : baitName(id))}</span></span>`;
  const baitIcon = id => D.B[id] ? D.B[id][1] : F(id).ic || 0;
  const bit = tod => 1 << tod;
  const okAt = (f, tod) => !f.tm || (f.tm & bit(tod));
  // 받침에 따라 조사 (을/를)
  const bat = w => { const c = String(w || '').trim().slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c <= 11171 ? c % 28 : -1; };
  const eul = w => bat(w) > 0 ? '을' : '를';
  const eun = w => bat(w) > 0 ? '은' : '는';
  // 물고기 → 낚시터 (평상시 · 해류)
  function fishStops() {
    if (FS) return FS; FS = {};
    for (const [k, s] of Object.entries(D.S)) { s.n.forEach(id => (FS[id] = FS[id] || []).push([k, 0])); s.s.forEach(id => (FS[id] = FS[id] || []).push([k, 1])); }
    return FS;
  }
  const blueAt = (stop, tod) => (D.S[stop] ? D.S[stop].s : []).map(id => +id).filter(id => F(id).bl && okAt(F(id), tod));
  const planOf = (stop, tod) => D.SP[stop + ':' + tod] || null;
  const ptsOf = r => r.pt || (r.f ? F(r.f).pt : 0) || 0;
  const yOf = r => r.y || (r.f ? F(r.f).y : null) || [1, 1];
  function topTarget(pl) {
    let best = null;
    for (const r of pl ? pl.s : []) if (r.f && (!best || ptsOf(r) > ptsOf(best))) best = r;
    return best;
  }
  const trigger = pl => pl ? pl.n.find(r => r.f && r.b) || null : null;
  const voyage = (slot, ln) => { const rid = routeOf(slot, ln); return { slot, ln, rid, R: D.R[rid], start: slot * H2 }; };

  // 업적: 이 항로에서 노릴 수 있는 대상 (평상시 1 · 해류 3)
  function achHits(a, rid) {
    const fs = fishStops(), R = D.R[rid], out = []; let sc = 0;
    R[3].forEach(([stop, tod], i) => a.f.forEach(id => (fs[id] || []).forEach(([k, sp]) => {
      if (k !== stop || !okAt(F(id), tod)) return;
      out.push({ i, stop, tod, id, sp }); sc += sp ? 3 : 1;
    })));
    return { sc, out };
  }
  const bestCache = new Map();
  function achBest(a) {
    if (bestCache.has(a.id)) return bestCache.get(a.id);
    let mx = 0; const sc = {};
    for (const [rid, R] of Object.entries(D.R)) if (R[0] === a.ln) { sc[rid] = achHits(a, rid).sc; mx = Math.max(mx, sc[rid]); }
    const good = new Set(Object.keys(sc).filter(k => mx && sc[k] === mx).map(Number));
    const o = { mx, good }; bestCache.set(a.id, o); return o;
  }
  function nextGood(a, fromSlot) {
    const g = achBest(a).good; if (!g.size) return null;
    for (let k = 1; k <= 144; k++) if (g.has(routeOf(fromSlot + k, a.ln))) return fromSlot + k;
    return null;
  }

  /* ---------- 그리기 조각 ---------- */
  const todPl = tod => `<span class="pl ${TOD[tod][1]}">${TOD[tod][2]} ${TOD[tod][0]}</span>`;
  const tugPl = t => t ? `<span class="pl u${t}">${TUG[t]}</span>` : '';
  const BELL = on => `<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">${on ? '<path fill="currentColor" d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6a6.2 6.2 0 0 1 4.6 6v3.9l1.7 2.3c.5.7 0 1.6-.8 1.6H4.9c-.8 0-1.3-.9-.8-1.6l1.7-2.3v-3.9a6.2 6.2 0 0 1 4.6-6v-.6A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/>' : '<path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" d="M12 3.6c.5 0 .8.4.8.8v1.1a5.6 5.6 0 0 1 4.7 5.5v4l1.6 2.2c.2.3 0 .6-.3.6H5.2c-.3 0-.5-.3-.3-.6l1.6-2.2v-4a5.6 5.6 0 0 1 4.7-5.5V4.4c0-.4.3-.8.8-.8z"/><path fill="currentColor" d="M9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z"/>'}</svg>`;
  const CHK = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // 일반 바다 터주: 조건 물고기 [id, 마리, 생미끼id(없으면 0), 아무미끼면 1] · 터주 미끼 · 입질 초
  const NT = {
    galadion: { f: 29744, n: [[28938, 3, 0, 1]], b: 29715, a: 15, z: 28 },
    south_merlthor: { f: 29745, n: [[29727, 1, 29722, 0]], b: 29716, a: 16, z: 28 },
    north_merlthor: { f: 29747, n: [[29743, 1, 29718, 0]], b: 29714, a: 16, z: 28 },
    rhotano: { f: 29746, n: [[29731, 2, 0, 0]], b: 29715, a: 11, z: 19 },
    cieldalaes: { f: 32064, n: [[32057, 3, 0, 1]], b: 29715, a: 13, z: 26 },
    bloodbrine: { f: 32084, n: [[32082, 1, 0, 0]], b: 29715, a: 8, z: 15 },
    rothlyt: { f: 32104, n: [[32096, 3, 0, 1]], b: 29714, a: 11, z: 18 },
    sirensong: { f: 40530, n: [[40527, 2, 0, 1]], b: 29716, a: 12, z: 23 },
    kugane: { f: 40550, n: [[40548, 2, 40543, 0]], b: 29714, a: 14, z: 26 },
    ruby_sea: { f: 40570, n: [[40561, 3, 0, 1]], b: 29715, a: 15, z: 27 },
    one_river: { f: 40590, n: [[40581, 3, 0, 1]], b: 29716, a: 17, z: 28 },
    unnamed_island: { f: 51218, n: [[51212, 3, 0, 1]], b: 29714, a: 10, z: 14 },
    thavnair: { f: 51238, n: [[51229, 3, 0, 1]], b: 29715, a: 13, z: 16 }
  };
  const NT_SEC = 60;
  const NBT = { 28938: [6, 11], 32089: [2, 3], 29718: [7, 14], 29722: [4, 8], 29727: [7, 14], 29731: [7, 14], 29743: [10, 17], 32057: [5, 11], 32082: [14, 22], 32096: [6, 11], 40527: [17, 29], 40543: [5, 9], 40548: [6, 12], 40561: [4, 7], 40581: [6, 10], 51212: [12, 14], 51229: [7, 9] };
  function timeTxt(r) { if (r.a != null && r.z != null) return `${r.a}~${r.z}초`; if (r.a != null) return `${r.a}초↑`; if (r.z != null) return `${r.z}초↓`; return ''; }

  function ruleHtml(r, n, X) {
    const bait = X && r.b && !r.m && +r.b === X ? '' : r.b ? (X ? '<span class="sw">교체</span>' : '') + baitChip(r.b, r.m) : X ? '' : '<span class="rb no">아무 미끼</span>';
    const l1 = [TUG[r.t || 0], timeTxt(r)].filter(Boolean).join(' · ');
    let l2 = '';
    if (r.f) { const p = ptsOf(r), y = yOf(r), n = r.k === 'd' ? y[0] : r.k === 't' ? y[1] : 1; l2 = `${esc(F(r.f).ko)}${p ? ` · ${p}점` : ''}${n > 1 ? ` × ${n}마리` : ''}${r.n ? ' · ' + esc(r.n) : ''}`; }
    const mid = l1 ? `<b>${l1}</b>${l2 || r.x ? `<small>${l2 || esc(r.x)}</small>` : ''}` : `<b>${esc(r.x || (r.f ? F(r.f).ko : '그 외 입질'))}</b>${l2 && !r.x ? `<small>${l2}</small>` : ''}`;
    const subs = [];
    if (r.p) subs.push(`<span class="tg pat">인내 중</span><span>${PAT[r.p]}</span>`);
    if (r.c) subs.push(`<span class="tg cb">콤보</span><span>이어서 한결같은 챔질 → 대물 낚시 → 삼중 낚아채기 (${yOf(r)[1]}마리)</span>`);
    if (r.f && F(r.f).bl && F(r.f).in) { const fi = F(r.f).in; subs.push(`<span class="tg tj">터주</span><span>${fi.f.map(([id, k]) => `${esc(F(id).ko)} ${k}마리`).join(' · ')} 낚으면 「어부의 직감」 → ${fi.s}초 안에 낚기</span>`); }
    if (r.m) subs.push(`<span class="tg mo">생미끼</span><span>먼저 ${esc(F(r.b).ko)}${eul(F(r.b).ko)} 낚아 생미끼 낚시로 던져요</span>`);
    return `<div class="rule${r.f && F(r.f).bl ? ' blu' : ''}"><span class="rbw">${n ? `<span class="sn">${n}</span>` : ''}${bait}</span><span class="rc">${mid}</span><span class="ra">${r.e ? '<span class="tg ex" title="이 물고기는 낚는 수를 보고 고른 동작이에요">예상</span>' : ''}<span class="ac ${r.k}">${ACT[r.k]}</span></span>${subs.map(s => `<div class="rs">${s}</div>`).join('')}</div>`;
  }

  const GP_PL = ['GP 아껴두기', 'GP 해류에 몰아쓰기', 'GP 전부 쓰기'];
  const GP_TX = [
    '시작할 때 인내 → 강력한·섬세한 낚아채기로 「월척 낚시꾼」 중첩 쌓기 · 해류 GP는 남겨 둬요',
    'GP가 가득 찼을 때만 인내로 중첩 쌓기 · 나머지 GP는 해류의 이중·삼중 낚아채기에 써요',
    '마지막 낚시터예요 · 해류에서 GP · 고성능 강장제 · 살리아크의 은총까지 전부 써요'
  ];
  function stopPlan(stop, tod, i) {
    const s = D.S[stop], bl = blueAt(stop, tod), pl = planOf(stop, tod);
    if (bl.length) return `파란 물고기 ${F(bl[0]).ko}`;
    if (!s.cov || !pl) return '규칙 준비 중 · 물고기만 봐요';
    return ['인내로 중첩 쌓고 해류 부르기', '해류 부르고 GP 몰아쓰기', '남은 GP 전부 쓰기'][i];
  }
  function fishRows(ids, tod) {
    return ids.map(Number).filter(id => okAt(F(id), tod)).map(id => { const f = F(id); return `<div class="fr">${img(f.ic)}<span class="nm">${esc(f.ko)}${f.bl ? ' ✦' : ''}</span>${f.b ? `<span class="bt">${esc(baitName(f.b))}</span>` : f.mo ? `<span class="bt">↻ ${esc(F(f.mo).ko)}</span>` : ''}${tugPl(f.t)}</div>`; }).join('');
  }
  /* 🐟 이 바다 도감: 라운드 카드 아래 아이콘 띠 (평소 · 환상 해류) — 누르면 낚시 도감 「잡았어요」와 같이 바뀜 (gath-alarm caught)
   * 권한: 도감(gath.fish) 칸을 숨기면 auth.js 가 .odx 를 숨김 */
  function dexHtml(stop, tod) {
    const G = C.ga && C.ga(), s = D.S[stop]; if (!G || !G.caughtMap || !s) return '';
    const cm = G.caughtMap(), ids = [...(s.n || []), ...(s.s || [])].map(Number), got = ids.filter(id => cm[id]).length;
    const ic = (id, sp) => { const f = F(id), on = !!cm[id], off = !okAt(f, tod);
      const nm = `${f.ko}${f.bl ? ' · 터주' : ''}${sp ? ' · 환상 해류' : ''}${off ? ' · 지금 시간엔 안 나와요' : ''}`, tip = `${nm} — ${on ? '잡은 표시 지우기' : '잡았으면 눌러 주세요'}`;
      return `<button type="button" class="oi${on ? ' got' : ''}${sp ? ' sp' : ''}${f.bl ? ' bl' : ''}${off ? ' off' : ''}" data-odx="${id}" aria-pressed="${on}" aria-label="${esc(tip)}" data-jtip="${esc(nm)}" data-j1><img src="${ICO(f.ic)}" alt="" loading="lazy" width="30" height="30"></button>`; };
    return `<div class="odx"><div class="oh"><span>🐟 이 바다 도감</span><span class="ohr">${G.syncHtml ? G.syncHtml() : ''}<b data-odxn="${stop}">${got}/${ids.length}</b></span></div><div class="or">${(s.n || []).map(id => ic(+id)).join('')}</div><div class="or">${(s.s || []).map(id => ic(+id, 1)).join('')}</div><div class="og">누르면 잡음 체크 · <i class="sp">보라</i> 환상 해류 · <i class="bl">노랑</i> 터주 · 흐림 = 지금 시간엔 안 나와요</div></div>`;
  }
  function syncDex() {
    const G = C.ga && C.ga(); if (!G || !root || !root.isConnected) return; const cm = G.caughtMap();
    root.querySelectorAll('[data-odx]').forEach(b => { const id = +b.dataset.odx, on = !!cm[id]; if (b.classList.contains('got') === on) return;
      b.classList.toggle('got', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', b.dataset.jtip + ' — ' + (on ? '잡은 표시 지우기' : '잡았으면 눌러 주세요')); });
    root.querySelectorAll('[data-odxn]').forEach(n => { const s = D.S[n.dataset.odxn]; if (!s) return; const ids = [...s.n, ...s.s].map(Number); n.textContent = ids.filter(id => cm[id]).length + '/' + ids.length; });
  }
  addEventListener('jam:gath-caught', syncDex);
  function roundHtml(stop, tod, i, ln) { return roundHtml0(stop, tod, i, ln).replace(/<\/article>\s*$/, () => dexHtml(stop, tod) + '</article>'); }
  function roundHtml0(stop, tod, i, ln) {
    const s = D.S[stop], pl0 = s.cov ? planOf(stop, tod) : null, tr0 = pl0 ? 0 : s.n.map(Number).find(id => /^(유령|환해) /.test(F(id).ko) && F(id).pt === 100), syn = !pl0 && !!tr0, pl = pl0 || (tr0 ? { n: [{ f: tr0, b: F(tr0).b, t: F(tr0).t, k: 'h' }], s: [] } : null), bl = blueAt(stop, tod), top = topTarget(pl), tr = trigger(pl);
    const g1 = tr ? `${F(tr.f).ko} 낚아 해류 부르기` : '평소 물고기 낚으며 해류 기다리기';
    const g1s = tr && pl ? `${baitChip(tr.b)}<span class="pl u${tr.t}">${TUG[tr.t] || ''}</span>${timeTxt(tr) ? `<em>${esc(timeTxt(tr))}</em>` : ''}` : '';
    const g2 = bl.length ? `터주 ${F(bl[0]).ko}` : top ? `${F(top.f).ko} 놓치지 않기` : s.cov ? '해류 물고기 다 낚기' : '고득점 규칙 준비 중';
    const g2s = top && !bl.length ? `<span>${esc(F(top.f).ko)} · ${ptsOf(top) || F(top.f).pt}점</span>` : bl.length && F(bl[0]).in ? `<span>${F(bl[0]).in.f.map(([id, k]) => `${esc(F(id).ko)} ${k}마리`).join(' · ')} 낚기 → 「어부의 직감」 ${F(bl[0]).in.s}초 안에</span><span class="tjb">${F(bl[0]).mo ? baitChip(F(bl[0]).mo, 1) : F(bl[0]).b ? baitChip(F(bl[0]).b) : ''}<span class="pl u${F(bl[0]).t}">${TUG[F(bl[0]).t]}</span><span class="ac h">낚아채기</span></span>` : '';
    const head = `<div class="rh"><span class="no" aria-hidden="true">${i + 1}</span><div><div class="rl">${i + 1}라운드 · ${esc(s.ko)}</div><div class="rtg">${todPl(tod)}<span class="pl">${GP_PL[i]}</span></div></div></div>
      <div class="goal"><div class="g pre"><div class="fk">해류 전</div><div class="fv">${esc(g1)}</div>${g1s ? `<div class="fs">${g1s}</div>` : ''}</div><div class="g sp"><div class="fk">✦ 환상 해류 중</div><div class="fv">${esc(g2)}</div>${g2s ? `<div class="fs">${g2s}</div>` : ''}</div></div>`;
    const head0 = head.split('<div class="goal">')[0];
    const tjRow = id => { const f = F(id); return f.mo ? { b: f.mo, m: 1, t: f.t, k: 'h', f: id } : { b: f.b, t: f.t, k: 'h', f: id }; };
    const tjMiss = bl.filter(id => !(pl && pl.s.some(r => +r.f === id)));
    const tjOff = (s.s || []).map(Number).filter(id => F(id).bl && !okAt(F(id), tod));
    const tjNote = [];
    if (!pl) {
      return `<article class="card rd ${TOD[tod][1]}">${head}<div class="prep">고득점 규칙은 아직 준비 중이에요<small>물고기와 미끼만 먼저 정리했어요</small></div>
        <div class="ph">평상시 물고기 <small>미끼 · 입질</small></div><div class="fsh">${fishRows(s.n, tod)}</div>
        <div class="ph sp">✦ 환상 해류 물고기 <small>${TOD[tod][0]} 해류</small></div>${tjMiss.length ? `<div class="rules">${tjMiss.map(id => ruleHtml(tjRow(id))).join('')}</div>` : ''}<div class="fsh">${fishRows(s.s, tod)}</div>${tjNote.length ? `<ul class="nt">${tjNote.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</article>`;
    }
    const nOf = r => r.k === 'd' ? yOf(r)[0] : r.k === 't' ? yOf(r)[1] : 1;
    const isTj = r => r.f && F(r.f).bl;
    const val = r => (r.c ? (yOf(r)[0] + yOf(r)[1]) * 1.3 : nOf(r)) * (r.e ? .6 : 1); // 콤보 대상 우선 · 「예상」 줄은 뒤로
    const B0 = bl.length ? F(bl[0]) : null, need = new Set(B0 && B0.in ? B0.in.f.map(([id]) => +id) : []);
    const sc = {}; pl.s.forEach(r => { if (!r.f || !r.b || r.m || isTj(r)) return; sc[r.b] = (sc[r.b] || 0) + ptsOf(r) * val(r) + (need.has(+r.f) ? 1e6 : 0); });
    let X = +(Object.entries(sc).sort((a, b) => b[1] - a[1])[0] || [0])[0];
    const tjOne = B0 ? (pl.s.find(r => isTj(r)) || tjRow(bl[0])) : null;
    const fishOf = (r, cnt) => r.f ? `<span class="fn">${img(F(r.f).ic)}<b>${esc(F(r.f).ko)}</b>${cnt ? `<span class="cnt">${cnt}마리</span>` : nOf(r) > 1 ? `<em>× ${nOf(r)}</em>` : ''}</span>` : '';
    const lnHtml = (r, opt = {}) => {
      const t = r.t || (r.f ? F(r.f).t : 0), tm = timeTxt(r), p = r.f ? ptsOf(r) : 0;
      const sub = []; if (r.p) sub.push(`인내 중이면 ${PAT[r.p]}`); if (r.c) sub.push(`이어서 한결같은 챔질 → 대물 낚시 → 삼중 낚아채기 (${yOf(r)[1]}마리)`); if (r.m) sub.push(`먼저 ${F(r.b).ko}${eul(F(r.b).ko)} 낚아 생미끼로 던져요`); if (opt.note) sub.push(opt.note);
      return `<div class="ln${opt.tj ? ' tj' : ''}">${opt.bait ? `<div class="lb">${r.m && !opt.bait.includes('class="chg"') ? '<span class="chg">생미끼</span>' : ''}${opt.bait}</div>` : ''}<div class="hl"><span class="tb t${t}">${t ? '!'.repeat(t) : '?'}</span><span class="hm">${tm ? esc(tm) : ''}</span>${(r.k || 'h') !== 'h' || r.e ? `<span class="hx">${(r.k || 'h') !== 'h' ? `<span class="ha ${r.k}">${ACT_S[r.k]}</span>` : ''}${r.e ? '<span class="ex">예상</span>' : ''}</span>` : ''}</div><div class="dt">${fishOf(r, opt.cnt)}${p ? `<span class="pt">${p}점</span>` : ''}</div>${sub.length ? `<div class="ls">${sub.map(esc).join(' · ')}</div>` : ''}</div>`;
    };
    const moT = b => { let r = null; for (const k in D.SP) for (const g of ['n', 's']) for (const x of D.SP[k][g] || []) if (+x.f === +b && (x.a != null || x.z != null) && !r) r = x; const nb = NBT[b]; const a = r ? r.a : nb && nb[0], z = r ? r.z : nb && nb[1], t = (r && r.t) || F(b).t || 0; const tm = timeTxt({ a, z }); return tm ? `<span class="mtm"><i class="t${t}">${t ? '!'.repeat(t) : '?'}</i>${esc(tm)}</span>` : ''; };
    const bChip = (b, mo) => b ? `<span class="btg${mo ? ' mo' : ''}">${img(mo ? F(b).ic : baitIc(b))}<b>${mo ? '↻ ' : ''}${esc(mo ? F(b).ko : baitName(b))}</b>${mo ? moT(b) : ''}</span>` : '<span class="btg no"><b>아무 미끼</b></span>';
    const trg = pl.n.filter(r => r.f && !r.n);
    let tb = trg[0] ? +trg[0].b : 0;
    const spT = pl.s.filter(r => r.f && !isTj(r) && !need.has(+r.f) && (r.m || +r.b === X)).map(r => [r, (F(r.f).pt || 0) * val(r)]).sort((p, q) => q[1] - p[1]).filter((p, i, A) => i === 0 || (i === 1 && p[1] >= A[0][1] * 0.85)).map(p => p[0]);
    const drop = pl.s.filter(r => r.f && !isTj(r) && !need.has(+r.f) && !(r.m || +r.b === X));
    const needR = B0 && B0.in ? B0.in.f.map(([id, n]) => { const r = pl.s.find(x => +x.f === +id) || { f: +id, b: F(id).b, t: F(id).t, k: 'h', a: (NBT[id] || [])[0], z: (NBT[id] || [])[1] }; return { r, n }; }).sort((a, b) => (+a.r.b === X ? 0 : 1) - (+b.r.b === X ? 0 : 1)) : [];
    if (!X && needR.length && !needR[0].r.m) X = +needR[0].r.b;
    if (B0 && B0.jb && tjOne && !tjOne.m && (!spT.length || X === +tjOne.b)) {
      X = +tjOne.b;
      needR.forEach(o => { const j = B0.jb[o.r.f] || B0.jb[String(o.r.f)]; if (j) o.r = Object.assign({}, o.r, { b: X, m: 0, a: j[0], z: j[1] }); });
    }
    needR.forEach(o => { if (X && +o.r.b !== X && !o.r.m) { const j = (F(o.r.f).bb || {})[X]; if (j) o.r = Object.assign({}, o.r, { b: X, a: j[0], z: j[1] }); } });
    { const ntB = NT[stop] ? +NT[stop].b : 0;
      for (const c of [ntB, X].filter(Boolean)) {
        if (c === tb) break;
        if (trg.length && trg.every(r => r.m || +r.b === c || (F(r.f).bb || {})[c])) {
          trg.forEach((r, i) => { if (!r.m && +r.b !== c) { const j = F(r.f).bb[c]; trg[i] = Object.assign({}, r, { b: c, a: j[0], z: j[1] }); } });
          tb = c; break;
        }
      } }
    const step = (no, cls, title, bait, body) => `<li class="st ${cls}"><div class="sb"><div class="sh"><b>${title}</b>${bait || ''}</div>${body}</div></li>`;
    let no = 0; const steps = [], pre = [];
    pre.push(step(++no, 'pre', '해류 부르기', '', trg.map(r => lnHtml(r, { bait: +r.b !== tb ? bChip(r.b, r.m) : '' })).join('') || '<div class="ln"><span class="fn"><b>평소 물고기 낚으며 해류 기다리기</b></span></div>'));
    const nt = NT[stop];
    if (nt) {
      let lastB = tb;
      const chgB = (b, mo) => +b !== tb ? `<span class="chg">${mo ? '생미끼' : '교체'}</span>${bChip(b, mo)}` : '';
      pre.push(step(0, 'pre need', '직감 조건 채우기', '<span class="hint">이걸 낚으면 「어부의 직감」</span>', nt.n.map(([id, c, mo, any]) => { const bb = F(id).bb || {}, u = !mo && !any && tb && bb[tb] ? bb[tb] : (!mo && !any && bb[nt.b] ? bb[nt.b] : null), ub = u ? (bb[tb] && u === bb[tb] ? tb : +nt.b) : 0; if (!any && !mo) lastB = ub || +F(id).b; return lnHtml({ f: id, b: ub || mo || F(id).b, m: mo ? 1 : 0, t: F(id).t, k: 'h', a: u ? u[0] : (NBT[id] || [])[0], z: u ? u[1] : (NBT[id] || [])[1] }, { bait: any ? '' : chgB(ub || mo || F(id).b, mo ? 1 : 0), cnt: c, note: any ? '지금 미끼 그대로 돼요' : '' }); }).join('')));
      pre.push(`<li class="st ij"><div class="ijb"><b><i>⚡</i>어부의 직감<i>⚡</i></b></div></li>`);
      pre.push(step(0, 'tj', `직감 뜨면 터주 ${esc(F(nt.f).ko)}`, `<span class="hint">${NT_SEC}초 안에</span>`, lnHtml({ f: nt.f, b: nt.b, t: F(nt.f).t || 3, k: 'h', a: nt.a, z: nt.z }, { tj: 1, bait: +lastB === +nt.b ? '' : `<span class="chg">교체</span>${bChip(nt.b)}` })));
    }
    if (spT.length) steps.push(step(++no, 'sp', '이것만 노려요', '', spT.map(r => lnHtml(r, { bait: r.m ? bChip(r.b, 1) : '' })).join('')));
    if (B0) {
      steps.push(step(++no, 'sp need', '직감 조건 채우기', `<span class="hint">이걸 낚으면 「어부의 직감」</span>`, needR.map(({ r, n }) => lnHtml(Object.assign({}, r), { bait: +r.b !== X ? `<span class="chg">${r.m ? '생미끼' : '교체'}</span>${bChip(r.b, r.m)}` : '', cnt: n })).join('')));
      steps.push(`<li class="st ij"><div class="ijb"><b><i>⚡</i>어부의 직감<i>⚡</i></b></div></li>`);
      steps.push(step(++no, 'tj', `직감 뜨면 터주 ${esc(B0.ko)}`, `<span class="hint">${B0.in ? B0.in.s + '초 안에' : ''}</span>`, lnHtml(tjOne, { tj: 1, bait: +tjOne.b !== X ? `<span class="chg">${tjOne.m ? '생미끼' : '교체'}</span>${bChip(tjOne.b, tjOne.m)}` : '' })));
    }
    const notes = [];
    if (drop.length) notes.push(`다른 미끼 물고기(${drop.map(r => F(r.f).ko).join(' · ')})는 버려요 · 미끼 바꾸는 시간이 더 손해예요`);
    if (pl.s.some(r => r.c)) notes.push('콤보에는 고성능 강장제와 살리아크의 은총이 1번 이상 필요해요');
    if (pl.s.some(r => r.e)) notes.push('「예상」은 낚는 수를 보고 고른 동작이에요');
    return `<article class="card rd ${TOD[tod][1]}">${head0}
      <div class="gp"><span class="pl">GP</span><span>${GP_TX[i]}</span></div>
      <div class="zn pre"><div class="zt"><b>해류 전</b>${['<span class="pz on">인내 켜기</span>', '<span class="pz mid">인내 · GP 가득일 때만</span>', '<span class="pz mid">인내 · GP 가득일 때만</span>'][i]}<span class="zbt">${trg.length ? bChip(tb) : ''}</span></div><ol class="steps">${pre.join('')}</ol></div>${steps.length || syn ? `<div class="zn sp"><div class="zt"><b>✨ 환상 해류 중</b><span class="pz off">인내 끄기</span>${X ? `<span class="zbt">${X !== tb ? '<span class="chg">교체</span>' : ''}${bChip(X)}</span>` : ''}</div>${steps.length ? `<ol class="steps">${steps.join('')}</ol>` : ''}${syn ? `<div class="ref"><div class="rh"><b>해류 물고기</b><span>고득점 규칙 준비 중 · 미끼·입질만</span></div><div class="fsh">${fishRows(s.s, tod)}</div></div>` : ''}</div>` : ''}
      ${notes.length ? `<ul class="nt">${notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}</article>`;
  }

  const aid = (ln, slot) => (ln === 'r' ? AID + 500000 : AID) + slot; // 근해 · 원양 배가 같은 시각에 떠서 칸을 나눔
  function alarmBtn(v, now, sm) {
    const G = C.ga && C.ga(); if (!G) return '';
    const at = v.start - LEAD * MIN; if (at <= now) return '';
    const on = !!G.get(aid(v.ln, v.slot));
    if (sm) return `<button type="button" class="ogab${on ? ' on' : ''}" data-oal="${v.slot}" data-oaln="${v.ln}" aria-pressed="${on}" aria-label="${on ? '알람 지우기' : '승선 5분 전 알람'}" data-jtip="${on ? `${hm(at)} 알람 걸림 · 누르면 지워요` : `${hm(at)}에 알려 드려요`}">${BELL(on)}</button>`;
    return `<button type="button" class="db${on ? ' on' : ''}" data-galarm="ocean" data-oal="${v.slot}" data-oaln="${v.ln}" aria-pressed="${on}" title="${on ? '알람을 걸어 뒀어요 · 누르면 지워요' : '승선 접수 5분 전에 알려 드려요'}">${BELL(on)}<span>${on ? `${hm(at)} 알람 걸림` : `${hm(at)}에 알림`}</span></button>`;
  }
  function depHtml(v, now, auto) {
    const st = v.start, open = now >= st && now < st + WIN, sail = now >= st + WIN && now < st + WIN + SAIL;
    let k, cd;
    if (sail) { k = `<b>지금 항해 중</b> · ${hm(st + WIN)} 출항`; cd = `<span class="cd go" data-ocd>${dur(st + WIN + SAIL - now)} 뒤 ${hm(st + H2)} 배로 넘어가요</span>`; }
    else if (open) { k = `<b>지금 탈 수 있어요</b> · ${durM(st + WIN - now)} 남음`; cd = `<span class="cd go" data-ocd>출항 ${hm(st + WIN)} · ${dur(st + WIN - now)} 남음</span>`; }
    else {
      const prev = st - H2;
      k = auto ? `다음 출항${now >= prev + WIN && now < st ? ` · ${new Date(prev).getHours()}시 배는 이미 떠났어요` : ''}` : `고른 배${dayTag(st, now) ? ' · ' + dayTag(st, now) : ''}`;
      cd = `<span class="cd" data-ocd>승선까지 ${dur(st - now)}</span>`;
    }
    return `<div class="dep" data-odep><div class="k" data-ok>${k}</div><div class="t">${hm(st)}${dayTag(st, now) ? `<small>${dayTag(st, now)}</small>` : ''}</div>${cd}
      <ul><li>출항지: ${LN[v.ln][1]} (${LN[v.ln][0]})</li><li>2시간마다 홀수 정각에 승선 접수 · 15분 뒤 출항</li><li>낚시터 3곳을 차례로 돌아요</li></ul>
      <div class="dac" data-oacts>${alarmBtn(v, now)}${auto ? '' : '<button type="button" class="db gh" data-onow>가장 가까운 배로</button>'}</div></div>`;
  }
  function briefHtml(v) {
    const R = v.R, stops = R[3];
    const blues = stops.map(([s, t], i) => blueAt(s, t).map(id => `<span class="pl blue">✦ 파란 물고기 ${i + 1}라 · ${esc(F(id).ko)}</span>`).join('')).join('');
    const flow = stops.map(([s, t], i) => `<div class="fl">${todPl(t)}<b>${i + 1}라</b><span class="nm">${esc(D.S[s].ko)}</span><em>${esc(stopPlan(s, t, i))}</em></div>`).join('<span class="fa" aria-hidden="true">→</span>');
    const sum = stops.map(([s, t], i) => { const pl = D.S[s].cov ? planOf(s, t) : null, bl = blueAt(s, t), top = topTarget(pl); return `${i + 1}라 ${bl.length ? F(bl[0]).ko + '(파란)' : top ? F(top.f).ko : '준비 중'}`; }).join(' → ');
    const ch = Object.entries(LN).map(([k, [t]]) => `<button type="button" class="ch${S.ln === k ? ' on' : ''}" data-oln="${k}" aria-pressed="${S.ln === k}">${t}</button>`).join('');
    return `<div class="card brief"><div class="rt-h"><b>${esc(LN[v.ln][0])} · ${esc(R[1])}행</b>${blues}<div class="chs" role="group" aria-label="항로 고르기">${ch}</div></div>
      <div class="nbl">필요 미끼</div><div class="nbs">${baitList(v).map(([id, o]) => `<span class="nb">${img(baitIcon(id))}<b>${esc(baitName(id))}</b><small>${[...o.st].sort().map(i => i + 1).join(' · ')}라</small></span>`).join('') || '<span class="nb"><b>아무 미끼</b></span>'}</div></div>`;
  }
  function baitList(v) {
    const M = new Map();
    const add = (id, i, why) => { if (!id || !D.B[id]) return; const o = M.get(id) || M.set(id, { st: new Set(), why: new Set() }).get(id); o.st.add(i); o.why.add(why); };
    v.R[3].forEach(([stop, tod], i) => {
      const pl = D.S[stop].cov ? planOf(stop, tod) : null;
      if (pl) { pl.n.forEach(r => add(r.b, i, '해류 부르기')); pl.s.forEach(r => add(r.b, i, '해류')); }
      else { [...D.S[stop].n, ...D.S[stop].s].forEach(id => { const f = F(id); if (okAt(f, tod)) add(f.b, i, '물고기'); }); }
      blueAt(stop, tod).forEach(id => add(F(id).b, i, '파란 물고기'));
    });
    return [...M.entries()].sort((a, b) => D.B[b[0]][2] - D.B[a[0]][2] || Math.min(...a[1].st) - Math.min(...b[1].st));
  }
  function chkHtml(v) {
    const L = baitList(v), on = new Set(S.ck[v.slot + ':' + v.ln] || []);
    if (!L.length) return '<div class="emp">챙길 미끼가 없어요</div>';
    return L.map(([id, o]) => { const c = on.has(id), boat = D.B[id][2]; return `<button type="button" class="ck${c ? ' on' : ''}" data-ock="${id}" aria-pressed="${c}"><span class="bx" aria-hidden="true">${c ? CHK : ''}</span>${img(baitIcon(id))}<span class="nm">${esc(baitName(id))}</span><span class="bq"><span class="w">${[...o.st].sort().map(i => NO[i]).join('')} · ${esc([...o.why].join(' · '))}</span><span class="pl${boat ? ' ok' : ' u2'}">${boat ? '배에서 팔아요' : '미리 사 두기'}</span></span></button>`; }).join('');
  }
  const TIPS = [
    ['✦ 환상 해류', ['낚시터마다 정해진 물고기를 낚으면 생겨요 (게임 안 이름 「환해류」)', '낚시터마다 한 번까지 · 남은 시간이 1분 30초쯤 안 되면 안 생겨요', '보통 2분쯤 이어지고 · 못 쓴 시간은 다음 해류에 더해져요']],
    ['🎯 높은 점수', ['점수 대부분은 해류에서 나와요 · 해류를 부르는 게 1순위', '필요 없는 입질은 낚아채지 않거나 낚싯대 거두기로 끊어요 · 놓아주기는 시간이 걸려요', '인내 중 이중 낚아채기는 40% 실패해요 (인내 2는 75%)']],
    ['🧰 출발 전 준비', ['바위털갯지렁이 · 크릴 · 굵은지렁이는 배에서도 팔아요', '파란 물고기용 미끼는 배에서 안 팔아요 · 미리 사 두기', 'GP 1000 이상이면 편해요 · 고성능 강장제는 해류용으로 남겨 둬요']]
  ];

  /* ---------- 🏆 업적 가이드 (세부 탭 ach) ---------- */
  // 업적 완료는 업적 백과와 같은 칸(jamkeon.ach)을 씀 → 업적 백과를 열면 계정에도 같이 올라감
  const ACK = 'jamkeon.ach', ACKT = 'jamkeon.ach.t', CYC = 144;
  // 승선 접수 중이면 「지금 탈 수 있어요」 · 목록은 시간 단위로만 (rough)
  const soon = (at, now, rough) => now >= at && now < at + WIN ? (rough ? '지금' : '지금 탈 수 있어요') : rough && at - now >= 3600e3 ? Math.floor((at - now) / 3600e3) + '시간 뒤' : durM(at - now) + ' 뒤';
  const achDone = () => { try { return new Set(JSON.parse(localStorage.getItem(ACK) || '[]')); } catch (e) { return new Set(); } };
  function achSetDone(id, on) {
    const s = achDone(); if (on) s.add(id); else s.delete(id);
    if (window.JamHub && window.JamHub.achMark) window.JamHub.achMark(id, on);
    try { localStorage.setItem(ACK, JSON.stringify([...s])); localStorage.setItem(ACKT, String(Date.now())); } catch (e) {}
    dispatchEvent(new CustomEvent('jam:ach-done'));
  }
  const RWN = { t: '칭호', p: '꼬마 친구', m: '탈것' };
  const AXG = [['fish', '물고기 종류 잡기'], ['dex', '낚시터 도감'], ['score', '한 배 점수'], ['total', '누적 점수'], ['etc', '기타']];
  const stopLn = st => { for (const R of Object.values(D.R)) if (R[3].some(([k]) => k === st)) return R[0]; return 'i'; };
  const axOf = id => (D.AX || []).find(x => x.id === id) || null;
  // 업적마다 「좋은 배」 점수: 항로 → 점수 (0 이면 안 좋음)
  function achRoutes(x) {
    const sc = {};
    if (x.g === 'fish') { const a = D.A.find(y => y.id === x.id); if (!a) return { ln: 'i', sc }; for (const [rid, R] of Object.entries(D.R)) if (R[0] === a.ln) sc[rid] = achHits(a, rid).sc; return { ln: a.ln, sc, a }; }
    if (x.g === 'dex') {
      const G = C.ga && C.ga(), ids = D.S[x.st][x.sp ? 's' : 'n'].map(Number), left = ids.filter(id => !(G && G.caught(id)));
      const want = left.length ? left : ids;
      for (const [rid, R] of Object.entries(D.R)) { const hit = R[3].find(([k]) => k === x.st); if (hit) sc[rid] = want.filter(id => okAt(F(id), hit[1])).length; }
      return { ln: stopLn(x.st), sc, left: left.length, all: ids.length };
    }
    if (x.g === 'score') { const ln = /원양/.test(x.ko) ? 'r' : 'i'; for (const [rid, R] of Object.entries(D.R)) if (R[0] === ln) sc[rid] = R[3].reduce((n, [s, t]) => n + blueAt(s, t).length, 0); return { ln, sc }; }
    return { ln: 'i', sc };
  }
  function achPlan(x, c0) {
    const r = achRoutes(x), mx = Math.max(0, ...Object.values(r.sc)), good = new Set(Object.keys(r.sc).filter(k => mx && r.sc[k] === mx).map(Number));
    const nx = []; let n = 0;
    if (good.size) for (let k = 0; k < CYC; k++) { const s = c0 + k; if (good.has(routeOf(s, r.ln))) { n++; if (nx.length < 4) nx.push(s); } }
    return Object.assign(r, { mx, good, n, nx });
  }
  const biteOf = f => { const bb = f.bb || {}; return bb[f.b] || Object.values(bb)[0] || null; };
  function fishLine(id, sp, extra, st, tod) {
    const f = F(id), G = C.ga && C.ga(), got = G && G.caught(id);
    const P = st != null ? planOf(st, tod) : null, r = P ? (P[sp ? 's' : 'n'] || []).find(x => +x.f === +id) : null;
    const bt = biteOf(f), t = (r && r.t) || f.t, tm = r ? timeTxt(r) : '', k = r ? r.k || 'h' : 'h';
    const bait = r && r.m ? `<span class="pl mo">생미끼 ${esc(F(r.b).ko)}</span>` : (r && r.b) || f.b ? `<span class="pl bt">${esc(baitName((r && r.b) || f.b))}</span>` : '';
    const sub = [];
    if (r && r.m) sub.push(`먼저 ${F(r.b).ko}${eul(F(r.b).ko)} 낚아 생미끼로 던져요`);
    if (r && r.c) sub.push(`이어서 한결같은 챔질 → 대물 낚시 → 삼중 낚아채기 (${yOf(r)[1]}마리)`);
    if (r && r.p) sub.push(`인내 중이면 ${PAT[r.p]}`);
    if (k === 'd' || k === 't') sub.push(`${t ? '!'.repeat(t) + ' ' : ''}${tm ? tm + ' ' : ''}입질에 ${ACT[k]}`);
    return `<div class="ogfl${got ? ' got' : ''}${sub.length ? ' sk' : ''}"><div class="ogfr">${img(f.ic)}<b>${esc(f.ko)}</b>${sp ? '<span class="pl sp">해류</span>' : ''}${bait}${tugPl(t)}${k !== 'h' ? `<span class="pl hk ${k}">${ACT_S[k]}</span>` : ''}${tm ? `<span class="ogtm">${tm}</span>` : bt ? `<span class="ogtm">${bt[0]}~${bt[1]}초</span>` : ''}${extra || ''}${got ? '<span class="ogck" aria-label="잡음">✓</span>' : ''}</div>${sub.length ? `<div class="ogsk">${sub.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}</div>`;
  }
  function stopCard(x, v, i, a) {
    const R = v.R, [st, tod] = R[3][i], head = `<h4>${NO[i]} ${esc(D.S[st].ko)} <span class="pl ${TOD[tod][1]}">${TOD[tod][2]} ${TOD[tod][0]}</span></h4>`;
    let L = [];
    if (x.g === 'fish' && a) { const seen = new Set(); achHits(a, v.rid).out.filter(h => h.i === i).forEach(h => { if (!seen.has(h.id)) { seen.add(h.id); L.push(fishLine(h.id, h.sp, '', st, tod)); } }); }
    else if (x.g === 'dex' && st === x.st) { D.S[st][x.sp ? 's' : 'n'].map(Number).filter(id => okAt(F(id), tod)).forEach(id => L.push(fishLine(id, x.sp, '', st, tod))); const tg = x.sp && trigger(planOf(st, tod)); if (tg) L.unshift(`<div class="ognt">해류 부르기: ${esc(F(tg.f).ko)}${tg.b ? ` · ${esc(baitName(tg.b))}` : ''}</div>`); }
    else if (x.g === 'score') blueAt(st, tod).forEach(id => L.push(fishLine(id, 1, '<span class="pl blue">터주</span>', st, tod)));
    return `<div class="ogst${L.length ? '' : ' zero'}">${head}${L.length ? L.join('') : `<div class="ognt">${x.g === 'dex' ? '이 업적과 상관없는 낚시터예요' : '대상 물고기 없음 · 평소대로 점수·해류 노리기'}</div>`}</div>`;
  }
  function guideList(done, c0, now) {
    const AX = D.AX || [];
    return AXG.map(([g, t]) => {
      const L = AX.filter(x => x.g === g); if (!L.length) return '';
      const sub = g === 'fish' ? [['i', '근해'], ['r', '원양']] : [[null, '']];
      return `<div class="oggr">${t}</div>` + sub.map(([ln, lt]) => {
        const M = ln ? L.filter(x => (D.A.find(y => y.id === x.id) || {}).ln === ln) : L;
        return (lt ? `<div class="oggs">${lt}</div>` : '') + M.map(x => {
          const on = S.as === x.id, dn = done.has(x.id), a = D.A.find(y => y.id === x.id);
          const em = a ? EMO[a.tt] || '🎣' : g === 'dex' ? (x.sp ? '✨' : '📘') : g === 'score' ? '🎯' : g === 'total' ? '🏅' : '🕊️';
          let r = '';
          if (dn) r = '<span class="pl ok">완료</span>';
          else if (g === 'fish' || g === 'dex' || g === 'score') { const p = achPlan(x, c0); r = p.nx.length ? `<span class="ogcd">${esc(soon(p.nx[0] * H2, now, 1))}</span>` : ''; }
          const nm = g === 'dex' ? x.ko.replace(' 먼바다의 ', ' ').replace('의 어탁왕', ' 어탁왕').replace('의 환해왕', ' 환해왕') : x.ko;
          return `<button type="button" class="ogi${on ? ' on' : ''}${dn ? ' dn' : ''}" data-oas="${x.id}" aria-pressed="${on}"><span class="em" aria-hidden="true">${em}</span><span class="nm">${esc(nm)}</span>${r}</button>`;
        }).join('');
      }).join('');
    }).join('');
  }
  function guideDetail(x, done, c0, now) {
    const dn = done.has(x.id), p = achPlan(x, c0), a = p.a;
    const head = `<div class="ogdh"><div><h3>${esc(x.ko)}</h3><p>${esc(a ? a.req : x.d)}${x.p != null ? ` · 달성 ${x.p}%` : ''}${x.rn ? ` · 보상: ${RWN[x.rw] ? RWN[x.rw] + ' ' : ''}「${esc(x.rn)}」` : ''}</p></div><button type="button" class="db ogdn${dn ? ' on' : ''}" data-oadn="${x.id}" aria-pressed="${dn}">${dn ? '✓ 완료했어요' : '완료로 표시'}</button></div>`;
    if (!(x.g === 'fish' || x.g === 'dex' || x.g === 'score')) {
      const tip = x.g === 'total' ? '배를 탈 때마다 그 배 점수가 쌓여요 · 「이번 배」 탭 규칙대로 해류와 터주를 노리면 빨리 쌓여요' : '정해진 배나 낚시터 정보가 없어요 · 먼바다 낚시를 계속 타면서 노려요';
      return head + `<div class="ogtip">💡 ${esc(tip)}</div>`;
    }
    if (!p.nx.length) return head + `<div class="ogtip">${x.g === 'dex' ? '이 낚시터는 지금 데이터로 항로를 못 찾았어요' : '이 업적에 맞는 배를 못 찾았어요'}</div>`;
    const sel = S.av != null && p.nx.includes(S.av) ? S.av : p.nx[0], v = voyage(sel, p.ln), R = v.R;
    const avg = p.n ? Math.round(CYC * 2 / p.n) : 0;
    const left = x.g === 'dex' ? `<div><b>${p.left} / ${p.all}</b><span>아직 못 잡은 물고기</span></div>` : `<div><b>${p.n}번</b><span>12일 동안 좋은 배</span></div>`;
    const stat = `<div class="ogsb">${left}<div><b data-oat="${p.nx[0] * H2}">${esc(soon(p.nx[0] * H2, now))}</b><span>다음 좋은 배 · ${esc(whenTxt(p.nx[0] * H2, now))}</span></div><div><b>${avg >= 24 && avg % 24 === 0 ? `${avg / 24}일` : `${avg}시간`}마다</b><span>평균 · 배 사이 기다림</span></div></div>`;
    const nxs = `<div class="ognx">${p.nx.map(s => { const w = voyage(s, p.ln); return `<div class="ogv${s === sel ? ' on' : ''}"><button type="button" class="ogvb" data-oav="${s}" aria-pressed="${s === sel}"><b>${esc(whenTxt(s * H2, now))}</b><small>${esc(w.R[1])}행</small></button>${alarmBtn(w, now, true)}</div>`; }).join('')}</div>`;
    const why = x.g === 'dex' ? (p.left ? '아직 못 잡은 물고기가 제일 많이 나오는 배' : '다 잡았어요 · 완료로 표시해 주세요') : x.g === 'score' ? '터주(파란 물고기)가 제일 많이 나오는 배' : `제일 좋은 배 · 대상 물고기가 나오는 곳 ${p.mx}곳 (해류는 3으로 셈)`;
    const tips = [];
    if (a) { tips.push(a.pc ? '개인 합계라 직접 낚아야 해요' : '파티 합계라 다 같이 노리면 빨라요'); const hs = achHits(a, v.rid).out, bs = new Set(hs.map(h => F(h.id).b).filter(Boolean)); if (bs.size === 1) tips.push(`미끼는 ${baitName([...bs][0])} 하나로 충분해요`); if (hs.some(h => h.sp)) tips.push('해류에서 대상이 걸리면 이중·삼중 낚아채기로 수를 늘려요'); }
    if (x.g === 'dex') tips.push(x.sp ? '환해왕은 해류가 흐를 때만 · 해류 부르기 물고기를 먼저 낚아요' : '어탁왕은 해류가 아닐 때 · 낚은 물고기는 도감 체크와 같이 표시돼요');
    if (x.g === 'score') tips.push('「이번 배」 탭에서 라운드별 고득점 규칙을 그대로 따라 하세요');
    return head + stat + `<div class="ogwy">${esc(why)} · 배를 누르면 그 배 기준 · 🔔 승선 5분 전 알림</div>` + nxs +
      (x.g === 'dex' ? (() => { const i = R[3].findIndex(([k]) => k === x.st), tod = R[3][i][1], ids = D.S[x.st][x.sp ? 's' : 'n'].map(Number), off = ids.filter(id => !okAt(F(id), tod)); return `<div class="ogrt one">${stopCard(x, v, i, a)}</div>${off.length ? `<div class="ognt ogoff">이 배(${TOD[tod][0]})에 안 나오는 물고기 ${off.length}마리: ${off.map(id => esc(F(id).ko) + ' (' + [0, 1, 2].filter(t => okAt(F(id), t)).map(t => TOD[t][0]).join('·') + ')').join(' · ')}</div>` : ''}`; })() : `<div class="ogrt">${R[3].map((_, i) => stopCard(x, v, i, a)).join('')}</div>`) + (tips.length ? `<ul class="ogtl">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
  }
  function guideHtml(now) {
    const done = achDone(), c0 = curSlot(now), AX = D.AX || [];
    if (!AX.length) return '<div class="card emp">업적 목록을 못 불러왔어요 · 새로고침 해 주세요</div>';
    if (!AX.some(x => x.id === S.as)) S.as = (AX.find(x => x.g === 'fish') || AX[0]).id;
    const x = axOf(S.as);
    return `<div class="ogde"><nav class="card ogls" aria-label="먼바다 업적 목록">${guideList(done, c0, now)}</nav><section class="card box ogdt">${guideDetail(x, done, c0, now)}</section></div>
      <p class="src">완료 표시는 업적 백과와 같이 저장돼요 · 알람은 사이트를 열어 둔 동안만 울려요 · 시각은 이 기기 시계 기준이에요</p>`;
  }
  const tipHtml = () => `<section class="card box"><h2>먼바다 낚시 요령</h2><div class="tips">${TIPS.map(([h, l]) => `<div class="tip"><b>${h}</b><ul>${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div></section>
      <p class="src">낚시꾼들이 남긴 기록 기준이에요 · 입질 시간은 패치에 따라 조금 달라질 수 있어요</p>`;

  function draw(anim) {
    if (!root) return;
    if (dErr) { body.innerHTML = `<div class="card emp"><b>먼바다 낚시 데이터를 못 불러왔어요</b>${esc(dErr.message)}<br>새로고침 해 주세요</div>`; return; }
    if (!D) { body.innerHTML = '<div class="card emp">먼바다 낚시 데이터 받는 중…</div>'; return; }
    const now = Date.now(), c0 = curSlot(now);
    if (S.sel != null && S.sel < c0) S.sel = null;
    const auto = S.sel == null, v = voyage(auto ? c0 : S.sel, S.ln);
    sig = c0 + ':' + phase(c0, now);
    body.parentElement.classList.toggle('lnr', S.ln === 'r');
    if (!subOk(S.sub)) S.sub = 'boat';
    if (S.sub !== 'boat') { body.parentElement.classList.remove('lnr'); body.innerHTML = S.sub === 'ach' ? guideHtml(now) : tipHtml(); cur = v; if (anim && !RM()) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); } return; }
    body.innerHTML = `<div class="hero">${depHtml(v, now, auto)}${briefHtml(v)}</div>
      <div class="rounds">${v.R[3].map(([s, t], i) => roundHtml(s, t, i, v.ln)).join('')}</div>
      <p class="src">낚시꾼들이 남긴 기록 기준이에요 · 입질 시간은 패치에 따라 조금 달라질 수 있어요 · 시각은 이 기기 시계 기준이에요</p>`;
    const fitLn = () => body.querySelectorAll('.zn.sp .ln').forEach(l => { l.classList.remove('w2'); if ([...l.querySelectorAll('.fn b')].some(b => b.scrollWidth > b.clientWidth + 1)) l.classList.add('w2'); });
    requestAnimationFrame(fitLn); if (!body._fitR) { body._fitR = 1; addEventListener('resize', () => requestAnimationFrame(() => body.querySelectorAll('.zn.sp .ln').length && body.querySelectorAll('.zn.sp .ln').forEach(l => { l.classList.remove('w2'); if ([...l.querySelectorAll('.fn b')].some(b => b.scrollWidth > b.clientWidth + 1)) l.classList.add('w2'); }))); }
    cur = v;
    if (anim && !RM()) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
  }
  let cur = null;
  // 1초마다: 남은 시간 글자만 · 배가 바뀌면(접수 시작 · 출항) 다시 그림
  function upd() {
    if (!root || !D || !cur) return;
    const now = Date.now(), c0 = curSlot(now), s2 = c0 + ':' + phase(c0, now);
    if (s2 !== sig) { const y = host.scrollTop; draw(false); host.scrollTop = y; return; }
    if (S.sub === 'ach') { body.querySelectorAll('[data-oat]').forEach(e => { const t = soon(+e.dataset.oat, now); if (e.textContent !== t) e.textContent = t; }); return; }
    const st = cur.start, el = body.querySelector('[data-ocd]'); if (!el) return;
    const open = now >= st && now < st + WIN, sail = now >= st + WIN && now < st + WIN + SAIL, t = sail ? `${dur(st + WIN + SAIL - now)} 뒤 ${hm(st + H2)} 배로 넘어가요` : open ? `출항 ${hm(st + WIN)} · ${dur(st + WIN - now)} 남음` : `승선까지 ${dur(st - now)}`;
    if (el.textContent !== t) el.textContent = t;
    if (open) { const k = body.querySelector('[data-ok]'), h = `<b>지금 탈 수 있어요</b> · ${durM(st + WIN - now)} 남음`; if (k && k.innerHTML !== h) k.innerHTML = h; }
    const ac = body.querySelector('[data-oacts]'); if (ac && !!ac.querySelector('[data-oal]') !== !!alarmBtn(cur, now)) syncAlarm();
  }
  function syncAlarm() {
    if (!root || !root.isConnected || !D || !cur) return;
    if (S.sub === 'ach') { redraw(); return; }
    const ac = body.querySelector('[data-oacts]'); if (!ac) return;
    const f = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-oal]');
    const old = ac.querySelector('[data-oal]'), html = alarmBtn(cur, Date.now());
    if (old) old.remove();
    if (html) { ac.insertAdjacentHTML('afterbegin', html); if (f) try { ac.querySelector('[data-oal]').focus({ preventScroll: true }); } catch (e) {} }
  }
  function say(t) { if (C.toast) C.toast(t); else { const G = C.ga && C.ga(); if (G && G.notice) G.notice(t); } }
  function toggleAlarm(slot, ln) {
    const G = C.ga && C.ga(); if (!G) return;
    ln = ln || S.ln; const id = aid(ln, slot);
    if (G.get(id)) { G.remove(id); say('출항 알람을 지웠어요'); return; }
    const v = voyage(slot, ln), pl = planOf(v.R[3][0][0], v.R[3][0][1]), top = topTarget(pl);
    const ic = top ? F(top.f).ic : F(D.S[v.R[3][0][0]].s[0]).ic || 0;
    G.add({ id, gaSnap: () => ({ r: { s: v.start, d: WIN }, nm: `먼바다 낚시 ${hm(v.start)} 배`, ic, z: LN[v.ln][1], cd: `${LN[v.ln][0]} · ${v.R[1]}행`, k: 'ocean' }), gaOpt: () => ({ lead: LEAD }) });
    say(`승선 5분 전 ${hm(v.start - LEAD * MIN)}에 알려 드려요 · 사이트를 열어 둔 동안만 울려요`);
  }
  function onClick(e) {
    const t = e.target;
    const ln = t.closest('[data-oln]');
    if (ln) { e.stopPropagation(); if (S.ln !== ln.dataset.oln) { S.ln = ln.dataset.oln; wrS(); draw(false); const f = body.querySelector(`[data-oln="${S.ln}"]`); if (f) f.focus({ preventScroll: true }); } return; }
    const vs = t.closest('[data-ovs]');
    if (vs) { e.stopPropagation(); const s = +vs.dataset.ovs; S.sel = s === curSlot(Date.now()) ? null : s; const y = host.scrollTop; draw(false); host.scrollTop = y; const f = body.querySelector(`[data-ovs="${s}"]`); if (f) f.focus({ preventScroll: true }); return; }
    if (t.closest('[data-onow]')) { e.stopPropagation(); S.sel = null; draw(true); return; }
    const al = t.closest('[data-oal]'); if (al) { e.stopPropagation(); toggleAlarm(+al.dataset.oal, al.dataset.oaln); if (S.sub === 'ach') redraw(); else syncAlarm(); return; }
    const as = t.closest('[data-oas]'); if (as) { e.stopPropagation(); S.as = +as.dataset.oas; S.av = null; wrS(); redraw(); const d = body.querySelector('.ogdt'); if (d && innerWidth < 900) d.scrollIntoView({ block: 'start', behavior: RM() ? 'auto' : 'smooth' }); return; }
    const av = t.closest('[data-oav]'); if (av) { e.stopPropagation(); S.av = +av.dataset.oav; redraw(); return; }
    const dn = t.closest('[data-oadn]'); if (dn) { e.stopPropagation(); const id = +dn.dataset.oadn, on = !achDone().has(id); achSetDone(id, on); say(on ? '완료로 표시했어요 · 업적 백과에도 같이 저장돼요' : '완료 표시를 지웠어요'); redraw(); return; }
    const dx = t.closest('[data-odx]');
    if (dx) { e.stopPropagation(); const G = C.ga && C.ga(); if (G) { const id = +dx.dataset.odx; G.caught(id, !G.caught(id)); syncDex(); } return; }
    const ck = t.closest('[data-ock]');
    if (ck && cur) {
      e.stopPropagation();
      const k = cur.slot + ':' + cur.ln, id = +ck.dataset.ock, L = new Set(S.ck[k] || []);
      if (L.has(id)) L.delete(id); else L.add(id);
      S.ck[k] = [...L]; wrS();
      const on = L.has(id); ck.classList.toggle('on', on); ck.setAttribute('aria-pressed', on); ck.querySelector('.bx').innerHTML = on ? CHK : '';
    }
  }
  function loop() {
    clearInterval(tick);
    tick = setInterval(() => { if (!host || !host.isConnected || !root || !root.isConnected) { clearInterval(tick); tick = 0; return; } upd(); }, 1000);
  }
  function mount(el, ctx) {
    C = Object.assign({}, ctx || {});
    readS(); addCss(); host = el;
    host.innerHTML = '<div class="jgo"><div class="bd" aria-live="polite"></div></div>';
    root = host.firstChild; body = root.querySelector('.bd'); root.addEventListener('click', onClick);
    if (C.data) { D = C.data; dErr = null; FS = null; }
    draw(false); loop();
    if (!D) load(C.dataUrl).then(() => draw(true), () => draw(false));
  }
  function unmount() { clearInterval(tick); tick = 0; }
  function redraw() { const y = host ? host.scrollTop : 0; draw(false); if (host) host.scrollTop = y; }
  function setSub(k) { if (!subOk(k)) return; S.sub = k; if (root && root.isConnected) draw(true); }
  addEventListener('jam:auth', () => { if (root && root.isConnected && !subOk(S.sub)) { S.sub = 'boat'; draw(false); } });
  window.JamGathOcean = { mount, unmount, load, syncAlarm, setSub };
})();
