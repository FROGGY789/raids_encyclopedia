/* replay.js — ACT 기록 리플레이 (위에서 내려다본 판) + 공략 정답 위치 겹치기
 *
 * ACT 로 저장한 위치(사람·적마다 1초 간격 [초, x, y, 방향, HP%])로 판을 다시 재생.
 * 게임 좌표: x 오른쪽, y 아래(남쪽) → 화면도 북쪽이 위.
 * 공략 겹치기: 그 순간 보스가 시전한 기술 이름으로 공략 카드를 찾아(JamNoteLink) 카드의 역할 위치를 반투명하게 깔아 줌.
 *
 * window.JamReplay.mount(el, sum, { zone, t0 }) → 정리 함수
 */
(function () {
  'use strict';
  const GCOLS = { r: ['#d0484a', '빨강', 'T2 담당'], g: ['#3f9a56', '초록', 'T1 담당'], b: ['#3f6fd0', '파랑', 'D1 담당'] }; // 달라가브 골렘 색 (공략: 초록=T1 · 빨강=T2 · 파랑=D1)
  const JOBK = { PLD: '나', WAR: '전', DRK: '암', GNB: '건', WHM: '백', SCH: '학', AST: '점', SGE: '현', MNK: '몽', DRG: '용', NIN: '닌', SAM: '사', RPR: '리', VPR: '바', BRD: '음', MCH: '기', DNC: '무', BLM: '흑', SMN: '소', RDM: '적', PCT: '픽' };
  const ROLE = j => ['PLD', 'WAR', 'DRK', 'GNB'].includes(j) ? 'T' : ['WHM', 'SCH', 'AST', 'SGE'].includes(j) ? 'H' : 'D';
  const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = (a, d) => { const r = a * Math.PI / 180; return [Math.sin(r) * d, -Math.cos(r) * d]; };
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const css = `
.jrp{display:grid;grid-template-columns:minmax(0,min(90vh,1100px)) minmax(300px,400px);gap:14px;align-items:start;justify-content:center}.jrp.mini{grid-template-columns:minmax(0,1fr)!important}.jrp .cban{position:absolute;top:58px;left:50%;transform:translateX(-50%);z-index:8;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 10px;max-width:80%;background:rgba(14,12,22,.82);color:#fff;border:1px solid rgba(255,140,60,.55);border-radius:16px;padding:8px 18px 10px;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,.35)}.jrp .cban b{font-size:clamp(18px,3.2vw,30px);font-weight:900;color:#ffb070;letter-spacing:-.01em}.jrp .cban b.w{color:#e8e6f0}.jrp .cban small{font-size:14px;font-weight:800;opacity:.7}.jrp .cban em{font-style:normal;font-size:clamp(14px,2vw,20px);font-weight:800;color:#ffd23f;font-variant-numeric:tabular-nums}.jrp .cban i{flex:1 1 100%;height:5px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}.jrp .cban i u{display:block;height:100%;background:#ff8a3d}.jrp .cban[hidden]{display:none}.jrp.mini>.side{display:none!important}
@media(max-width:900px){.jrp{grid-template-columns:1fr}}
.jrp .stage{position:relative;background:#17161f;border-radius:18px;overflow:hidden;aspect-ratio:1;max-height:90vh}
.jrp canvas{display:block;width:100%;height:100%}
.jrp .cast{position:absolute;left:50%;bottom:62px;transform:translateX(-50%);background:rgba(20,18,26,.82);color:#fff;font-weight:800;font-size:13px;padding:5px 12px;border-radius:999px;white-space:nowrap;pointer-events:none;transition:opacity .2s}
.jrp .ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
.jrp .ctl button{font:inherit;font-size:13px;font-weight:800;padding:6px 12px;border-radius:999px;border:1px solid var(--line,#dddbe2);background:var(--bg,#fff);cursor:pointer;color:inherit}
.jrp .ctl button[aria-pressed=true]{background:var(--ink,#16151a);color:var(--bg,#fff)}
.jrp .bar{position:relative;flex:1 1 100%;height:30px}
.jrp .bar input{width:100%;margin:0}
.jrp .bar i{position:absolute;top:0;width:2px;height:10px;transform:translateX(-1px);pointer-events:none}
.jrp .side{font-size:13px;display:flex;flex-direction:column;gap:6px}
.jrp .side .p{display:grid;grid-template-columns:22px minmax(0,1fr) 46px;gap:6px;align-items:center;padding:4px 6px;border-radius:8px}
.jrp .side .p .st{grid-column:2/4;font-style:normal;font-size:11px;font-weight:700;color:#7b4fd6;line-height:1.3;min-height:0}.jrp .side .p .st:empty{display:none}
.jrp .side .p.dead{opacity:.45;text-decoration:line-through}
.jrp .side .p i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;color:#fff;font-style:normal;font-size:11px;font-weight:800;line-height:22px}
.jrp .side .hp{height:6px;border-radius:3px;background:color-mix(in srgb,var(--line,#dddbe2) 70%,transparent);overflow:hidden}.jrp .side .hp u{display:block;height:100%;background:#2e9e55}
.jrp .side .ev{font-size:12px;color:var(--sub,#6f6c78);line-height:1.5;max-height:240px;overflow:auto;border-top:1px solid var(--line,#dddbe2);padding-top:6px}
.jrp .side .ev b{color:var(--ink,#16151a)}
.jrp .dban{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);max-width:92%;background:#e5484d;color:#fff;font-size:13.5px;padding:8px 14px;border-radius:14px;box-shadow:0 10px 26px -10px #e5484daa;pointer-events:none;transition:opacity .2s;text-align:center}
.jrp .tip{position:absolute;z-index:5;max-width:300px;background:rgba(12,10,18,.94);color:#f3f1fa;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:9px 12px;font-size:12.5px;line-height:1.55;pointer-events:none;box-shadow:0 12px 30px -10px rgba(0,0,0,.6)}.jrp .tip b{color:#fff;font-size:13.5px}.jrp .tip .k{color:#ffb86b;font-weight:800}.jrp .tip .s{color:#bdb8d0}
.jrp .dban small{display:block;font-size:12px;font-weight:600;opacity:.92;margin-top:2px}
.jrp .lane{position:relative;flex:1 1 100%;height:14px;background:rgba(120,110,150,.08);border-radius:7px;margin-top:2px}
.jrp .lane i.mk{position:absolute;top:2px;width:3px;height:10px;border-radius:2px;background:#7b6fa8;transform:translateX(-1px);cursor:pointer}.jrp .lane i.mk:hover{background:#d6113f;height:14px;top:0}
.jrp .nx{flex:1 1 100%;font-size:12.5px;color:var(--sub,#6f6c78);min-height:18px}.jrp .nx b{color:var(--ink,#16151a)}
.jrp .side .p{cursor:pointer}.jrp .side .p.fo{background:rgba(42,111,208,.12);outline:2px solid #2a6fd0}
.jrp .side .ev .fo-h{background:#eef3ff;border-radius:8px;padding:6px 8px;margin:4px 0;color:#1d3f7a;font-size:12px;line-height:1.5}
.jrp .bar i.dm{height:16px;width:4px;border-radius:2px;background:#e5484d;top:-3px;pointer-events:auto;cursor:pointer;transform:translateX(-2px)}
.jrp .djump{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px;font-size:12px}.jrp .djump span{color:var(--sub,#6f6c78);font-weight:700}
.jrp .djump button{font:inherit;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;border:0;background:#ffe7e9;color:#c0283a;cursor:pointer}
.jrp .side .ev .evd{background:#ffe7e9;border-radius:8px;padding:4px 8px;margin:2px 0;color:#8a1c2b}.jrp .side .ev .evd em{font-style:normal;font-weight:800}
.jrp .abk{font:inherit;font-size:12px;font-weight:800;border:0;border-radius:999px;padding:2px 9px;margin-left:2px;background:#c0283a;color:#fff;cursor:pointer;pointer-events:auto}.jrp .abk:hover{background:#9e1b2c}.jrp .dban .abk{background:#fff;color:#c0283a}
.jrp .hud{display:flex;flex-direction:column;gap:6px;margin-bottom:8px}
.jrp .bh{position:relative;display:flex;align-items:center;gap:10px;background:#1c1a24;color:#fff;border-radius:12px;padding:8px 14px 12px;font-weight:800;font-size:15px}
.jrp .bh .bp{margin-left:auto;font-variant-numeric:tabular-nums;font-size:16px}.jrp .bh .bg{color:#ffcf99;font-size:12.5px}
.jrp .bh[hidden]{display:none}
.jrp .mbh{display:none}.jrp.mini .mbh:not([hidden]){display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:8px;row-gap:4px;position:absolute;top:48px;right:10px;z-index:7;width:178px;box-sizing:border-box;padding:6px 10px 7px;border-radius:10px;background:rgba(18,16,26,.74);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#fff;font-size:11px;font-weight:800;line-height:14px;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.25)}.jrp.mini .mbh b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;word-break:keep-all}.jrp.mini .mbh em{font-style:normal;font-variant-numeric:tabular-nums;color:#ffd1d1}.jrp.mini .mbh i{grid-column:1/-1;height:5px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}.jrp.mini .mbh u{display:block;height:100%;background:#e5484d;transition:width .15s}
.jrp .bh i{position:absolute;left:10px;right:10px;bottom:5px;height:5px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden}.jrp .bh i u{display:block;height:100%;background:#e5484d;transition:width .15s}
.jrp .cb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;min-height:38px}
.jrp .cb div{position:relative;background:#2a2433;color:#fff;border-radius:10px;padding:6px 10px 9px;font-size:13px;font-weight:800;display:flex;gap:6px;overflow:hidden;white-space:nowrap}
.jrp .cb div span{overflow:hidden;text-overflow:ellipsis}.jrp .cb div em{margin-left:auto;font-style:normal;color:#ffcf99;font-variant-numeric:tabular-nums}
.jrp .cb div i{position:absolute;left:0;bottom:0;height:4px;background:#ff9a3d}
.jrp .cb .nocast{grid-column:1/-1;background:transparent;color:var(--sub,#6f6c78);font-weight:600;font-size:12.5px;padding:8px 2px}
.jrp.lt .stage{background:#f4f3f8;border:1px solid var(--line,#dddbe2)}
.jrp.fsm{position:fixed;inset:0;z-index:2147483000;margin:0;padding:12px 16px;box-sizing:border-box;height:100vh;overflow:hidden;grid-template-columns:auto 430px;justify-content:center;gap:20px;align-items:stretch;background:var(--bg);color:var(--ink)}
.jrp.fsm:not(.lt){--bg:#121119;--ink:#f0eef6;--sub:#a9a4ba;--line:#34323f;--card:#1c1a24}
.jrp.fsm.lt{--bg:#f4f3f8;--ink:#16151a;--sub:#6f6c78;--line:#dddbe2}
.jrp.fsm>div:first-child{display:flex;flex-direction:column;min-height:0;height:100%;align-items:center}
.jrp.fsm>div:first-child>*{width:var(--sw,100%);max-width:100%}
.jrp.fsm .stage{flex:none;max-height:none;height:var(--sw,auto)}
.jrp.fsm .ctl{margin-top:6px;gap:6px}.jrp.fsm .ctl .bar{height:22px}
.jrp.fsm .ghostnote{margin:4px 0 0;font-size:11.5px}.jrp.fsm .djump{margin-top:4px}
.jrp.fsm .side{font-size:14.5px;height:100%;overflow:auto;padding-right:4px}.jrp .side{gap:10px}.jrp .side .hud{margin:0}.jrp .side .ctl{margin:0}.jrp .side .djump{margin:0}.jrp .side .ghostnote{margin:0}.jrp .side .rpl{border-top:1px solid var(--line,#dddbe2);padding-top:8px}.jrp.fsm .side .ev{max-height:none}
.jrp.fsm:not(.lt) .side .ev .fo-h{background:#1d2a45;color:#cfe0ff}.jrp.fsm:not(.lt) .side .ev .evd{background:#3a1a22;color:#ffc9d0}
.jrp.fsm:not(.lt) .cb .nocast{color:var(--sub)}
.jrp.fsm:not(.lt) .djump button{background:#3a1a22;color:#ffb3bd}
.jrp .oldw{display:flex;flex-direction:column;gap:4px;background:#fff4e0;border:2px solid #f0a020;color:#6b3d00;border-radius:12px;padding:10px 14px;font-size:13px;line-height:1.5}.jrp .oldw b{font-size:14.5px;color:#8a4a00}.jrp .oldw button{align-self:flex-start;font:inherit;font-weight:800;border:0;border-radius:999px;padding:6px 14px;background:#e07b00;color:#fff;cursor:pointer;margin-top:2px}
.jrp .v3d{position:absolute;inset:0;z-index:3;background:#17161f}.jrp.lt .v3d{background:#f4f3f8}.jrp .dban{z-index:6}.jrp .b3d[aria-pressed=true]{background:#2a6fd0;color:#fff;border-color:#2a6fd0}
.jrp label{font-size:13px;display:inline-flex;gap:6px;align-items:center;cursor:pointer}
.jrp .ghostnote{font-size:12px;color:var(--sub,#6f6c78)}
/* ---- 새 배치: 판 + 아래 타임라인 | 오른쪽 지금 카드·파티 ---- */
.jrp{--cd:color-mix(in srgb,var(--ink,#16151a) 4.5%,transparent);--ln2:color-mix(in srgb,var(--ink,#16151a) 10%,transparent)}
.jrp .stage{background:radial-gradient(70% 70% at 50% 50%,#24212f,#17161f)}.jrp.lt .stage{background:radial-gradient(70% 70% at 50% 50%,#fff,#eeedf3)}
.jrp .stl{position:absolute;left:12px;top:12px;z-index:7;display:flex;gap:6px;align-items:center}
.jrp .stl .seg{display:flex;box-sizing:border-box;height:38px;align-items:center;background:rgba(20,18,28,.72);border:1px solid rgba(255,255,255,.12);border-radius:11px;padding:3px;backdrop-filter:blur(6px)}
.jrp .stl .seg button{font:inherit;font-size:12.5px;font-weight:900;border:0;background:transparent;color:#bdb8d0;height:30px;padding:0 12px;line-height:normal;border-radius:8px;cursor:pointer}.jrp .stl .seg button[aria-pressed=true]{background:#fff;color:#15141b}
.jrp .stl .ib{box-sizing:border-box;width:38px;height:38px;padding:0;display:grid;place-items:center;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:rgba(20,18,28,.72);color:#fff;font-size:16px;cursor:pointer;backdrop-filter:blur(6px)}.jrp .stl .ib[aria-pressed=true]{background:#2a6fd0;border-color:#2a6fd0}
.jrp.lt .stl .seg,.jrp.lt .stl .ib{background:rgba(255,255,255,.9);border-color:#dddbe2;color:#16151a}.jrp.lt .stl .seg button{color:#6f6c78}.jrp.lt .stl .seg button[aria-pressed=true]{background:#16151a;color:#fff}.jrp.lt .stl .ib[aria-pressed=true]{background:#2a6fd0;color:#fff}
.jrp .opt{position:absolute;left:0;top:44px;width:210px;background:rgba(24,22,34,.97);color:#eeecf5;border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:10px 14px;box-shadow:0 20px 40px -12px #000}.jrp .opt[hidden]{display:none}
.jrp .opt h5{margin:4px 0 4px;font-size:11.5px;color:#8d8a9c;font-weight:800}.opt h5 .oph{margin-left:6px;font-size:10.5px;font-weight:600;opacity:.8}.jrp .opt h5+label{margin-top:0}
.jrp .opt label{display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:13px;font-weight:700;width:100%}
.jrp .opt input{appearance:none;-webkit-appearance:none;width:34px;height:20px;border-radius:99px;background:#45424f;position:relative;cursor:pointer;margin:0;transition:background .15s;flex:none}.jrp .opt input:after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}.jrp .opt input:checked{background:#2a6fd0}.jrp .opt input:checked:after{left:16px}
.jrp .ctl{display:grid;grid-template-columns:150px minmax(0,1fr);gap:14px;align-items:center;margin-top:10px;background:var(--cd);border:1px solid var(--ln2);border-radius:16px;padding:10px 14px 8px}
.jrp .pc{display:flex;flex-direction:column;gap:8px}.jrp .pr1{display:flex;align-items:center;gap:10px}
.jrp .ctl .pp{width:48px;height:48px;border-radius:50%;border:0;background:var(--ink,#16151a);color:var(--bg,#fff);font-size:17px;line-height:normal;display:grid;place-items:center;padding:0;flex:none}
.jrp .ctl .tm{font-weight:900;font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
.jrp .sps{display:flex;gap:3px}.jrp .ctl .sps button{font-size:11px;padding:5px 6px 4px;line-height:normal;border-radius:7px;border:0;background:var(--ln2)}.jrp .ctl .sps button[aria-pressed=true]{background:#2a6fd0;color:#fff}
.jrp .kh{font-size:10.5px;color:var(--sub,#6f6c78)}
.jrp .tlw{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;min-width:0}
.jrp .tll{display:flex;flex-direction:column;font-size:10.5px;font-weight:800;line-height:14px;text-align:right;white-space:nowrap}.jrp .tll span{height:14px;overflow:hidden;max-width:86px;text-overflow:ellipsis}.jrp .tll .dl{color:#e5484d;height:20px;line-height:20px}
.jrp .tlw.tlc .bl{display:none}.jrp .tll .tlt{display:inline-block;color:#7b4fd6;background:rgba(123,79,214,.1);border:1px solid rgba(123,79,214,.45);border-radius:99px;padding:0 8px;cursor:pointer;height:16px;line-height:15px;font-weight:800;max-width:none;user-select:none;white-space:nowrap}.jrp .tll .tlt:hover{background:#7b4fd6;color:#fff}.jrp .trk .ln.tlt{height:16px;cursor:pointer;background:none!important}.jrp .tlm{display:none;font-style:normal;font-size:10.5px;font-weight:800;color:#7b4fd6;background:rgba(123,79,214,.1);border:1px solid rgba(123,79,214,.45);border-radius:99px;padding:0 8px;line-height:14px}@media(max-width:700px){.jrp .tlm{display:inline-block}}
.jrp .trk{position:relative;min-width:0}
.jrp .trk .ln{position:relative;height:14px}.jrp .trk .ln:nth-child(odd){background:color-mix(in srgb,var(--ink,#16151a) 3%,transparent)}
.jrp .trk i.cb2{position:absolute;top:3px;height:8px;border-radius:3px;cursor:pointer;opacity:.9}.jrp .trk i.cb2:hover{opacity:1;outline:2px solid var(--ink,#16151a)}
.jrp .trk b.mxm{color:#ff4d5e;font-size:11px;letter-spacing:0}.jrp .trk .dln{height:20px;background:none!important}.jrp .trk b.dm{position:absolute;top:1px;transform:translateX(-50%);font-size:12px;letter-spacing:-3px;cursor:pointer;line-height:18px;white-space:nowrap}
.jrp .trk .ru{position:relative;height:14px;border-top:1px solid var(--ln2)}.jrp .trk .ru span{position:absolute;top:1px;font-size:9.5px;color:var(--sub,#6f6c78);transform:translateX(-50%);font-variant-numeric:tabular-nums}.jrp .trk .ru span:first-child{transform:none}
.jrp .trk .phd{position:absolute;top:0;bottom:12px;width:2px;margin-left:-1px;background:var(--ink,#16151a);pointer-events:none;box-shadow:0 0 6px color-mix(in srgb,var(--ink,#16151a) 50%,transparent)}
.jrp .trk input[type=range]{position:absolute;left:0;right:0;bottom:-6px;width:100%;margin:0;height:18px;opacity:.9;accent-color:#2a6fd0;cursor:pointer}
.jrp .trk input[type=range]{-webkit-appearance:none;appearance:none;background:transparent;opacity:1;padding:0;border:0;box-sizing:border-box} /* 직접 그린 슬라이더: 점 16px 고정 → 흰 줄(재생 위치)과 정확히 맞음 */
.jrp .trk input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:99px;background:linear-gradient(90deg,#2a6fd0 0 var(--f,0%),rgba(150,146,170,.35) var(--f,0%) 100%)}
.jrp .trk input[type=range]::-moz-range-track{height:5px;border-radius:99px;background:rgba(150,146,170,.35)}.jrp .trk input[type=range]::-moz-range-progress{height:5px;border-radius:99px;background:#2a6fd0}
.jrp .trk input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-5.5px;border-radius:50%;background:#2a6fd0;border:2px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.35)}
.jrp .trk input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#2a6fd0;border:2px solid #fff;box-sizing:border-box}
.jrp .side .hud .bh{border-radius:14px}
.jrp .nowc{background:var(--cd);border:1px solid var(--ln2);border-radius:16px;padding:12px 14px;min-height:64px}
.jrp .nowc .k{font-size:11px;color:var(--sub,#6f6c78);font-weight:800;letter-spacing:.03em}
.jrp .nowc .nm2{font-size:21px;font-weight:900;margin:2px 0;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.jrp .nowc .nm2 em{font-style:normal;font-size:13.5px;color:#e07b00;font-variant-numeric:tabular-nums}.jrp .nowc .nm2.wait{font-size:17px}
.jrp .nowc .cbar{height:6px;border-radius:99px;background:rgba(255,138,61,.18);overflow:hidden;margin:6px 0 8px}.jrp .nowc .cbar i{display:block;height:100%;background:#ff8a3d}
.jrp .nowc .tipl{font-size:12.5px;line-height:1.5;color:var(--sub,#6f6c78)}.jrp .nowc .tipl b{color:#b07800}
.jrp .nowc .nx2{display:flex;gap:6px;margin-top:8px}.jrp .nowc .nx2 div{flex:1;min-width:0;background:var(--cd);border-radius:9px;padding:5px 8px;font-size:11px;color:var(--sub,#6f6c78)}.jrp .nowc .nx2 b{display:block;color:var(--ink,#16151a);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jrp .nowc .pbf{margin-top:7px;font-size:11.5px;color:var(--sub,#6f6c78)}.jrp .nowc .pbf b{color:#2e9e55}
.jrp .rpl{background:var(--cd);border:1px solid var(--ln2);border-radius:16px;padding:8px 10px}.jrp .side .rpl{border-top:1px solid var(--ln2);padding-top:8px}
.jrp .rpl h4{margin:0 0 4px;font-size:11px;color:var(--sub,#6f6c78);font-weight:800;display:flex;justify-content:space-between;padding:0 4px}
.jrp .side .p{grid-template-columns:26px auto minmax(0,1fr) 64px;gap:9px;padding:5px 6px 5px 8px;border-left:3px solid var(--rc,#888);border-radius:6px 10px 10px 6px;margin:2px 0}
.jrp .side .p>i{width:26px;height:26px;border-radius:8px;background:var(--rc,#888);font-size:12px}
.jrp .side .p .pn2{font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jrp .side .p .pn2 small{color:var(--sub,#6f6c78);font-weight:700;font-size:11px;margin-left:3px}
.jrp .side .hp{height:8px;border-radius:99px}.jrp .side .hp u{border-radius:99px}
.jrp .side .p .st{grid-column:2/5}.jrp .side .p .hp{grid-column:4;grid-row:1}
.jrp .side .ev{border-top:0;padding-top:0}
.jrp .nowc{flex:none!important;color:var(--ink,#16151a)}.jrp .nowc .nm2{color:var(--ink,#16151a)}
.jrp .trk{display:flex;flex-direction:column}.jrp .trk input[type=range]{position:relative;bottom:auto;order:1;height:14px;margin:2px 0 0}.jrp .trk .ru{order:2;border-top:0}.jrp .trk .phd{bottom:30px}
.jrp .side .p .bf{grid-column:3;grid-row:1;display:flex;flex-wrap:nowrap;gap:2px;justify-content:flex-end;overflow:hidden;min-width:0}.jrp .side .p .bf:empty{display:none}
.jrp .side .p .bf i{flex:none;position:relative;width:19px;height:19px;border-radius:5px;overflow:hidden;background:#2a2733;display:grid;place-items:center;cursor:help;box-shadow:0 0 0 1px rgba(46,158,85,.6)}
.jrp .side .p .bf i.bd{box-shadow:0 0 0 1.5px #b07bff}.jrp .side .p .bf img{width:100%;height:100%;object-fit:contain;display:block}.jrp .side .p .bf span{font-size:9px;font-weight:800;color:#fff}
.jrp .side .p .bf small{position:absolute;right:0;bottom:0;font-size:8.5px;font-weight:900;color:#fff;background:rgba(0,0,0,.65);padding:0 2px;border-top-left-radius:3px;line-height:1.2;font-variant-numeric:tabular-nums}
.jrp .bft{position:fixed;z-index:2147483600;max-width:280px;background:rgba(12,10,18,.96);color:#f3f1fa;border:1px solid rgba(255,255,255,.15);border-radius:10px;padding:8px 11px;font-size:12px;line-height:1.55;pointer-events:none;box-shadow:0 12px 30px -10px rgba(0,0,0,.6)}.jrp .bft[hidden]{display:none}.jrp .bft b{font-size:13px}.jrp .bft .k{color:#ffb86b;font-weight:800}.jrp .bft .s{color:#bdb8d0}
.jrp .rpl h4 .rcb{display:none}
/* ---- 전체보기 (시안 2): 판이 화면 가득 + 반투명 카드 ---- */
.jrp.fsm{display:block!important;padding:0!important}
.jrp.fsm>div:first-child{position:absolute!important;inset:0;display:block!important;height:auto!important}
.jrp.fsm>div:first-child>*{width:auto!important}
.jrp.fsm .stage{position:absolute!important;inset:0;height:auto!important;max-height:none;aspect-ratio:auto;border-radius:0;border:0!important;background:var(--bg)!important}
.jrp.fsm .stage>canvas:not(.ink){position:absolute;left:50%;top:50%;width:min(100vw,100vh);height:min(100vw,100vh);transform:translate(-50%,-50%)}
.jrp.fsm .v3d{background:var(--bg)!important}
.jrp.fsm .side{display:contents}
.jrp.fsm{--gl:rgba(18,16,26,.66);--gb:rgba(255,255,255,.09)}.jrp.fsm.lt{--gl:rgba(255,255,255,.78);--gb:rgba(20,18,30,.1)}
.jrp.fsm .hud,.jrp.fsm .nowc,.jrp.fsm .rpl,.jrp.fsm .ctl,.jrp.fsm .stl .seg,.jrp.fsm .stl .ib{background:var(--gl)!important;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--gb)!important;box-shadow:0 16px 40px -18px rgba(0,0,0,.7)}
.jrp.fsm .hud{position:absolute;z-index:8;left:20px;top:18px;width:400px;margin:0!important;border-radius:16px;padding:0;overflow:hidden}.jrp.fsm .hud .bh{background:transparent;border-radius:0;color:var(--ink)}.jrp.fsm .hud .bh i{background:var(--gb)}
.jrp.fsm .nowc{position:absolute;z-index:8;left:20px;top:76px;width:400px}
.jrp.fsm .stl{left:auto;right:20px;top:18px;flex-direction:row-reverse}.jrp.fsm .opt{left:auto;right:0}
.jrp.fsm .v3d .vw{right:auto!important;left:50%;transform:translateX(-50%)}
.jrp.fsm .rpl{position:absolute;z-index:8;right:20px;top:70px;width:300px;max-height:calc(100vh - 260px);overflow:auto;padding:8px 8px 6px}
.jrp.fsm .rpl h4 .rcb{display:inline;font:inherit;font-size:11px;font-weight:800;border:0;background:none;color:var(--sub);cursor:pointer;padding:0}.jrp.fsm .rpl h4 .hph{display:none}
.jrp.fsm .side .p{grid-template-columns:22px minmax(0,1fr) 56px;gap:7px;padding:3px 5px 3px 6px;font-size:13px}.jrp.fsm .side .p>i{width:22px;height:22px;font-size:11px}
.jrp.fsm .side .p .bf{grid-column:2/4;grid-row:2;justify-content:flex-start}.jrp.fsm .side .p .bf i{width:16px;height:16px}.jrp.fsm .side .p .hp{grid-column:3;grid-row:1}
.jrp.fsm .side .p .st{grid-column:2/4;font-size:10.5px}
.jrp .rpl .p .ji{display:none}
.jrp.fsm .stl{z-index:12}
.jrp.fsm .rpl.rc{width:auto}.jrp.fsm .rpl.rc .p{display:inline-flex!important;flex-direction:column;align-items:center;gap:3px;width:34px;margin:2px 1px;padding:3px 2px 2px;border-left-width:0;border-radius:9px;background:transparent}.jrp.fsm .rpl.rc .p>:not(.ji):not(.hp){display:none}
.jrp.fsm .rpl.rc .p .ji{display:block;width:28px;height:28px;border-radius:7px;background:color-mix(in srgb,var(--rc) 85%,#000);padding:2px;box-sizing:border-box;box-shadow:0 0 0 1.5px var(--rc)}
.jrp.fsm .rpl.rc .p .hp{display:block!important;width:28px!important;height:4px!important;grid-column:auto!important;grid-row:auto!important}
.jrp.fsm .rpl.rc .p:not(:has(.ji))>i{display:grid}
.jrp.fsm .ev,.jrp.fsm .ghostnote{display:none}
.jrp.fsm .ctl{position:absolute;z-index:8;left:20px;right:20px;bottom:16px;margin:0!important;border-radius:18px;transition:opacity .3s}
.jrp.ctlh:not(.fsm)>div{position:relative;overflow:hidden;border-radius:18px}
.jrp.ctlh:not(.fsm) .ctl{position:absolute;z-index:8;left:12px;right:12px;bottom:10px;margin:0!important;border-radius:16px;transform:translateY(calc(100% + 14px));opacity:0;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s}
.jrp.ctlh.ctlon:not(.fsm) .ctl{transform:none;opacity:1}.jrp.ctlh:not(.fsm) .ctl{background:rgba(22,20,30,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.12);box-shadow:0 16px 40px -18px rgba(0,0,0,.7);color:#f3f1fa;--ln2:rgba(255,255,255,.14);--sub:#b9b4cc;--ink:#f3f1fa}.jrp.ctlh:not(.fsm) .ctl .pp{background:#f3f1fa;color:#16151a}.jrp.lt.ctlh:not(.fsm) .ctl .pp{background:#16151a;color:#fff}.jrp.lt.ctlh:not(.fsm) .ctl{background:rgba(255,255,255,.9);border-color:rgba(0,0,0,.08);color:#16151a;--ln2:#e4e1ea;--sub:#6f6c78;--ink:#16151a}
.jrp.ctlh.fsm .ctl{transform:translateY(calc(100% + 24px));opacity:0!important;transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s}.jrp.ctlh.fsm.ctlon .ctl{transform:none;opacity:1!important} /* 전체 화면도: 마우스를 아래로 가져갈 때만 재생바가 스르륵 올라옴 */
.jrp.ctlh .dban{transition:bottom .35s cubic-bezier(.2,.8,.2,1),opacity .2s}.jrp.ctlh.ctlon:not(.fsm) .dban{bottom:calc(var(--ctlh,110px) + 20px)}
.jrp.ctlh:not(.fsm)>div::after{content:"";position:absolute;z-index:7;left:50%;bottom:7px;width:46px;height:4px;border-radius:2px;background:rgba(255,255,255,.45);box-shadow:0 0 0 1px rgba(0,0,0,.12);transform:translateX(-50%);pointer-events:none;transition:opacity .25s}
.jrp.ctlh.ctlon:not(.fsm)>div::after{opacity:0}
@media (hover:none){.jrp.ctlh:not(.fsm) .ctl{position:static;transform:none;opacity:1;margin-top:10px!important}.jrp.ctlh:not(.fsm)>div{overflow:visible}.jrp.ctlh:not(.fsm)>div::after{display:none}}
.jrp.fsm .dban{left:20px;bottom:180px;transform:none;max-width:420px;text-align:left}
.jrp.fsm .hud,.jrp.fsm .nowc,.jrp.fsm .rpl,.jrp.fsm .stl{transition:opacity .35s}
.jrp.fsm.idle .hud,.jrp.fsm.idle .nowc,.jrp.fsm.idle .rpl,.jrp.fsm.idle .stl,.jrp.fsm.idle .ctl{opacity:.28}
.jrp.fsm .nowc .k,.jrp.fsm .nowc .tipl,.jrp.fsm .nowc .pbf,.jrp.fsm .nowc .nx2 div{color:var(--sub)}
.jrp .ink{position:absolute;inset:0;width:100%;height:100%;z-index:6;pointer-events:none}
.jrp.fsm .ctl{margin-top:8px}
@media(max-width:700px){.jrp .ctl{grid-template-columns:1fr}.jrp .tll{display:none}.jrp .tlw{grid-template-columns:1fr}}
`;
  let cssOn = false;

  /* 실제 적 시전의 바닥 징: 기술 이름 → 모양 (게임 단위 m). 없으면 기본 규칙
   * c: 원(r) · line: 앞으로 뻗는 직선(w 폭, l 길이) · cone: 부채꼴(r, deg) · donut(ri, ro) · tgt: 대상 머리 위 원(r) · none: 전체 공격 등 바닥 없음 */
  const SHAPE = [
    [/산사태|landslide/i, { k: 'line', w: 6, l: 40 }], [/대폭발|bomb boulder|burst/i, { k: 'c', r: 6 }], [/대지의 무게|weight of the land/i, { k: 'c', r: 6 }],
    [/산 쪼개기|mountain buster/i, { k: 'cone', r: 16, deg: 120 }], [/화강암 감옥|바위 던지기|rock throw|granite gaol/i, { k: 'tgt', r: 3 }],
    [/대지 붕괴|geocrush|격진|대지의 분노|대지진|tumult|earthen fury|지진|화강암 무덤|granite sepulchre/i, { k: 'none' }],
    [/에어로가|aerial blast|대기 폭발|영원한 낙원|열풍|헬파이어|hellfire|다이아몬드 더스트|diamond dust|대해일|tidal wave|심판의 번개|judgment bolt|궁극|ultima$/i, { k: 'none' }],
  ];
  // 대상 쪽으로 쏘는 기술(모양표 aim:1): 같은 기술의 첫 피해 대상 쪽을 바라봄 (기록의 시전자 방향은 탱커를 보고 있을 때가 많음)
  // 대상 쪽으로 쏘는 기술: 그 한 번에 맞은 사람 모두의 평균 방향 (첫 대상만 보면 옆 사람 쪽으로 틀어짐)
  function aimH(D, n, tt, x, y, fb) { const ER = D && D.er; if (!ER) return fb; let t0 = null; const seen = new Set();
    for (const r of ER) { if (r[0] < tt - 700) continue; if (r[0] > tt + 700) break; if (r[1] === n && r[6] && (t0 == null || r[0] < t0)) t0 = r[0]; }
    if (t0 == null) return fb; let sx = 0, sy = 0;
    for (const r of ER) { if (r[0] < t0 - 50) continue; if (r[0] > t0 + 300) break; if (r[1] !== n || !r[6] || seen.has(r[6])) continue;
      if (r[3] != null && Math.hypot(r[3] - x, r[4] - y) > 3) continue; seen.add(r[6]);
      const P = D.pos && D.pos[r[6]]; if (!P || !P.length) continue; const q = at(P, r[0]); if (!q) continue; const dx = q[1] - x, dy = q[2] - y, d = Math.hypot(dx, dy); if (d < 0.3) continue; sx += dx / d; sy += dy / d; }
    return Math.hypot(sx, sy) < 0.05 ? fb : Math.atan2(sx, sy); }
  const LB = n => window.JamNoteLink && window.JamNoteLink.label ? window.JamNoteLink.label(n) : n;
  /* 게임 데이터(Action 시트)의 장판 모양·크기: CastType · EffectRange · XAxisModifier · Omen(부채꼴 각도)
   * 기술 번호마다 한 번 받아서 이 브라우저에 저장. 못 받으면 위 이름 표로 */
  const GEO_KEY = 'jamkeon.actGeo.v2'; try { localStorage.removeItem('jamkeon.actGeo.v1'); } catch (e) { } // v1: 받기 실패도 「모양 없음」으로 굳어 장판이 사라지던 저장값 → 버림
  let GEO = {}; try { GEO = JSON.parse(localStorage.getItem(GEO_KEY) || '{}') || {}; } catch (e) { GEO = {}; }
  const geoWait = new Set();
  function geoLoad(ids, done) {
    const need = [...new Set(ids.map(x => typeof x === 'number' ? x : parseInt(x, 16)).filter(x => x > 0 && !(x in GEO) && !geoWait.has(x)))]; if (!need.length) return;
    need.forEach(x => geoWait.add(x));
    const chunks = []; for (let i = 0; i < need.length; i += 80) chunks.push(need.slice(i, i + 80));
    Promise.all(chunks.map(c => fetch(`https://v2.xivapi.com/api/sheet/Action?rows=${c.join(',')}&fields=CastType,EffectRange,XAxisModifier,Omen.Path`).then(r => r.ok ? r.json() : { rows: [], bad: 1 }).catch(() => ({ rows: [], bad: 1 }))))
      .then(rs => { rs.forEach(r => (r.rows || []).forEach(x => { const f = x.fields || {}, om = (f.Omen && f.Omen.fields && f.Omen.fields.Path) || '', fan = /fan(\d{2,3})/.exec(om); GEO[x.row_id] = [f.CastType || 0, f.EffectRange || 0, f.XAxisModifier || 0, fan ? +fan[1] : 0, /sircle|donut/.test(om) ? 1 : 0]; }));
        const okAll = rs.every(r => !r.bad); need.forEach(x => { if (!(x in GEO) && okAll) GEO[x] = null; geoWait.delete(x); }); /* 받기 실패는 저장하지 않음(다음에 다시 받음) */ try { localStorage.setItem(GEO_KEY, JSON.stringify(GEO)); } catch (e) { } if (done) done(); });
  }
  function geoShape(id) {
    const g = id != null && GEO[typeof id === 'number' ? id : parseInt(id, 16)]; if (!g) return null;
    const [ct, er, xw, fan, dn] = g;
    if (er >= 30 && (ct === 2 || ct === 5 || ct === 1 || ct === 6)) return { k: 'none' }; // 전체 공격
    if (ct === 1) return er > 0 ? { k: 'tgt', r: er } : { k: 'tgt', r: 2.5, one: 1 }; // 범위 0: 그 사람 한 명만
    if (dn || ct === 10) return { k: 'donut', ri: Math.max(2, er * 0.35), ro: er + 1 };
    if (ct === 2 || ct === 7) return { k: 'c', r: er, at: 1 }; // 대상(또는 찍은 바닥) 자리에 떨어지는 원
    if (ct === 6) return er < 1 ? { k: 'tgt', r: 2 } : { k: 'c', r: er };
    if (ct === 5) return { k: 'c', r: er, self: 1 }; // 시전자 둘레 원: 게임은 시전자 몸 크기만큼 더 넓음 → 전투 기록으로 맞춤
    if (ct === 3 || ct === 13) return { k: 'cone', r: er + 1, deg: fan || 90 };
    if (ct === 4 || ct === 8) return { k: 'line', w: xw || 4, l: er + 1 };
    if (ct === 12) return { k: 'line2', w: xw || 4, l: er };
    if (ct === 11) return { k: 'cross', w: xw || 4, l: er };
    return null;
  }
  // 옛 레이드는 예고 장판(omen)이 없어 게임 데이터가 그냥 「원」으로 나옴 → 공략 카드에 「도넛」이라 적힌 기술은 도넛으로 (예: 달의 원동력)
  let CURZ = ''; const DON = new Map();
  // 지금 지역의 공략 키 (극 이프리트 토벌전 → ifex) — 모양표는 지역 이름이나 공략 키로 찾음
  let CKZ = null, CKV = ''; const curKey = () => { if (CKZ === CURZ) return CKV; CKZ = CURZ; try { const M = window.JAM_MECH; CKV = (M && M.setKeyOf && M.setKeyOf(CURZ)) || ''; } catch (e) { CKV = ''; } return CKV; };
  const cardDonut = n => { if (!n || !CURZ) return false; const k = CURZ + '|' + n; if (DON.has(k)) return DON.get(k); let v = false;
    try { const NL = window.JamNoteLink, r = NL && NL.raidOf(CURZ), f = r && NL.cardOf(r, n); if (f) { const d = document.createElement('div'); d.innerHTML = (f.card.h || '') + ' · ' + (f.card.cap || ''); const seg = d.textContent.split(/\s[·→]\s|\s*→\s*/).filter(x => x.includes(n)); v = seg.some(x => /도넛|donut/i.test(x)); } } catch (e) {}
    DON.set(k, v); return v; };
  // 같은 자리에서 동시에 여러 갈래로 쏘는 부채꼴(열전자 폭발 8갈래 등): 게임 데이터 각도(90°)보다 갈래 사이 간격이 좁으면 그 간격이 실제 폭
  let FANW = {};
  const fanW = (n, t, sh) => { if (!sh || sh.k !== 'cone') return sh; const L = FANW[n]; if (!L) return sh; let b = null; for (const q of L) if (Math.abs(q[0] - t) < 6000 && (!b || Math.abs(q[0] - t) < Math.abs(b[0] - t))) b = q; return b && b[1] < (sh.deg || 90) ? Object.assign({}, sh, { deg: b[1] }) : sh; };
  function buildFanW(list) { FANW = {}; const G = new Map(); list.forEach(c => { const k = c[1] + '|' + Math.round(c[0] / 400) + '|' + Math.round(c[4]) + ',' + Math.round(c[5]); (G.get(k) || G.set(k, []).get(k)).push(c); });
    G.forEach(A => { if (A.length < 3) return; const hs = [...new Set(A.map(c => Math.round(((c[6] * 180 / Math.PI) % 360 + 360) % 360 * 10) / 10))].sort((a, b) => a - b); if (hs.length < 3) return;
      let g = 360; for (let i = 0; i < hs.length; i++) { const d = ((hs[(i + 1) % hs.length] - hs[i]) + 360) % 360; if (d > 1 && d < g) g = d; } if (g < 80) (FANW[A[0][1]] || (FANW[A[0][1]] = [])).push([A[0][0], Math.round(g * 10) / 10]); });
    // 같은 기술이 갈래를 건너뛰어 쏘는 판(열전자 폭발: 22.5° 칸 8개를 한 칸씩 띄워 쏨)이 있으므로 그 전투에서 본 가장 좁은 간격이 실제 폭
    Object.values(FANW).forEach(L => { const m = Math.min(...L.map(q => q[1])); L.forEach(q => { q[1] = m; }); }); }
  // 기술마다 실제로 맞은 사람이 시전자에서 얼마나 떨어져 있었는지 (90%) — 시전자 몸 크기만큼 넓은 원을 맞춤
  let HITR = {}, HITD = {};
  function buildHitR(list, pos) { HITR = {}; HITD = {}; const at0 = (L, t) => { if (!L || !L.length) return null; let lo = 0, hi = L.length - 1; const s0 = t / 1000; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m][0] <= s0) lo = m; else hi = m - 1; } return L[lo]; };
    const H = {}; list.forEach(r => { if (!r[6] || !/^1/.test(String(r[6]))) return; const q = at0(pos[r[6]], r[0]); if (!q) return; (H[r[1]] || (H[r[1]] = [])).push(Math.hypot(q[1] - r[3], q[2] - r[4])); });
    Object.keys(H).forEach(n => { const A = H[n].sort((a, b) => a - b); if (A.length >= 3) HITR[n] = A[Math.floor((A.length - 1) * 0.9)] + 0.6; HITD[n] = A; }); }
  // 대상 자리 원인데 시전자 가까이 선 사람도 있을 때: 그 기술이 이 전투에서 시전자와 먼 사람을 맞힌 적이 많으면 늘 대상 자리
  const farHit = (n, r) => { const A = HITD[n]; if (!A || !A.length) return false; return A.filter(d => d > r + 1).length >= A.length * 0.3; };
  const shapeOf = (n, helper, hasTgt, id) => { const RS = window.JAM_RSHAPE, CK = curKey(), RT = RS && ((CURZ && RS[CURZ] && RS[CURZ][n] && RS[CURZ]) || (CK && RS[CK] && RS[CK][n] && RS[CK]) || (RS['*'] && RS['*'][n] && RS['*'])); if (RT) { let v = RT[n]; if (v.byId) { const hx = id == null ? '' : (typeof id === 'number' ? id.toString(16) : String(id)).toUpperCase(); v = v.byId[hx] || v.byId['*'] || { k: 'none' }; } return v.k === 'tgt' && !hasTgt ? { k: 'none' } : v; } if (cardDonut(n)) { const g0 = id != null && GEO[typeof id === 'number' ? id : parseInt(id, 16)], er = g0 && g0[1] > 0 && g0[1] < 40 ? g0[1] : 20; return { k: 'donut', ri: Math.max(4, Math.round(er * 0.3)), ro: er + 1 }; } const g = geoShape(id); if (g) { if (g.k === 'tgt' && !hasTgt) return { k: 'none' }; const cr = HITR[n]; if (cr && g.self && cr > g.r && cr < g.r + 9) return { k: 'c', r: Math.round(cr * 10) / 10, self: 1 }; return g; } for (const [re, v] of SHAPE) if (re.test(n)) return v; return hasTgt ? { k: 'tgt', r: 4 } : helper ? { k: 'c', r: 6 } : { k: 'none' }; };
  // 공략 카드에 적힌 판 모양: 이 전투에서 쓴 보스 기술의 카드들 중 많은 쪽 → 없으면 그 공략 묶음 전체에서 많은 쪽 (원 = 기본)
  const ARC = new Map();
  function arenaOf(zone, names) {
    const L = window.JamNoteLink, N = window.JamNotes; if (!zone || !L || !N || !N.forRaid) return null;
    const nm = [...new Set((names || []).filter(Boolean).map(String))], key = zone + '|' + nm.join('|');
    if (ARC.has(key)) return ARC.get(key);
    let out = null;
    try { const r = L.raidOf(zone), set = r && N.forRaid(r);
      if (set) { const arOf = c => (c && Array.isArray(c.d) ? (c.d.find(o => o && o.arena === 'rect') || 'c') : null), sig = a => (a === 'c' ? 'c' : a.w + 'x' + a.h);
        const tally = list => { const m = new Map(); let n = 0; list.forEach(a => { if (!a) return; n++; const s = sig(a), o = m.get(s); if (o) o.n++; else m.set(s, { a, n: 1 }); }); return n ? [...m.values()].sort((x, y) => y.n - x.n)[0].a : null; };
        const seen = new Set(), hit = []; nm.forEach(n => { const f = L.cardOf(r, n); if (f && f.card && !seen.has(f.card)) { seen.add(f.card); hit.push(arOf(f.card)); } });
        let a = hit.filter(Boolean).length >= 2 ? tally(hit) : null;
        if (!a) a = tally((set.PH || []).flatMap(ph => (ph.cards || []).map(arOf)));
        if (a && a !== 'c' && a.w > 0 && a.h > 0) out = a; } } catch (e) { out = null; }
    ARC.set(key, out); return out;
  }
  // ── 싸우는 중에 바뀌는 판 (극 신룡: 3×3 바둑판 → 전환 발판 → 2페이즈 발판) ──
  //  replay-shapes.js JAM_RFLOOR 에 적은 레이드 중 공략 카드의 판(arena · tiles)이 페이즈마다 다르거나 칸이 있는 곳만. 나머지는 null → 예전 그대로(판 하나)
  //  · 페이즈: 기록의 보스 시전 이름을 공략 페이즈(PH)의 카드 글에 맞춰 차례로 (앞 페이즈로는 돌아가지 않음)
  //  · 판 가운데 · 크기: 그 시간대에 파티가 다닌 범위 (게임 좌표에서 판이 다른 자리면 화면도 따라감)
  //  · 칸 부서짐: replay-shapes.js JAM_RFLOOR 규칙 (기술 이름 → 칸)
  const FL_ABN = s => String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/\s+/g, '').replace(/[「」'"]/g, '');
  const FLC = new Map();
  function floorPlan(zone) {
    if (FLC.has(zone)) return FLC.get(zone);
    let out = null;
    try { const L = window.JamNoteLink, N = window.JamNotes, r = L && N && N.forRaid && L.raidOf(zone), set = r && N.forRaid(r);
      const RF = window.JAM_RFLOOR || {}, rule = set && (RF[zone] || RF[set.key]); // 바닥 규칙(replay-shapes.js)에 적은 레이드만 — 안 적은 곳은 예전 그대로
      if (rule && (set.PH || []).length) {
        const arOf = c => (c && Array.isArray(c.d) && c.d.find(o => o && o.arena)) || null;
        const sig = a => !a || a.arena !== 'rect' ? 'c' : a.w + 'x' + a.h + (a.tiles > 1 ? '/t' + a.tiles : '') + (a.hall ? '/h' : '');
        const ph = set.PH.map(p => { const m = new Map(); (p.cards || []).forEach(c => { const a = arOf(c), s = sig(a), o = m.get(s); if (o) o.n++; else m.set(s, { a, s, n: 1 }); });
          const b = [...m.values()].sort((x, y) => y.n - x.n)[0] || { a: null, s: 'c' };
          const w = FL_ABN((p.cards || []).map(c => { const sq = c.seq || ((c.d || []).find(o => o && o.seq) || {}).seq || []; return [c.h, c.cast].concat(c.steps || [], sq.map(q => q && q.cast)).join(' '); }).join(' '));
          return { a: b.a && b.a.arena === 'rect' ? b.a : null, s: b.s, w }; });
        if (ph.some(p => p.a && p.a.tiles > 1) || new Set(ph.map(p => p.s)).size > 1) out = { ph, rule };
      } } catch (e) { out = null; }
    FLC.set(zone, out); return out;
  }
  const inSh = (sh, x0, y0, hd, px, py) => { const dx = px - x0, dy = py - y0, fx = Math.sin(hd || 0), fy = Math.cos(hd || 0), f = dx * fx + dy * fy, sd = -dx * fy + dy * fx, d = Math.hypot(dx, dy);
    if (sh.k === 'c') return d <= sh.r; if (sh.k === 'donut') return d <= sh.ro && d >= sh.ri;
    if (sh.k === 'line') return f >= 0 && f <= sh.l && Math.abs(sd) <= sh.w / 2; if (sh.k === 'line2') return Math.abs(f) <= sh.l && Math.abs(sd) <= sh.w / 2;
    if (sh.k === 'cross') return (Math.abs(f) <= sh.l && Math.abs(sd) <= sh.w / 2) || (Math.abs(sd) <= sh.l && Math.abs(f) <= sh.w / 2);
    if (sh.k === 'cone') return d <= sh.r && Math.acos(Math.max(-1, Math.min(1, f / (d || 1)))) <= (sh.deg || 90) * Math.PI / 360; return false; };
  function floorTL(zone, sum, PL, pos, ecS, erS) {
    const P = floorPlan(zone); if (!P) return null;
    const dur = sum.dur || 0, PH = P.ph, RU = P.rule;
    // 기술 이름 → 그 이름이 나오는 페이즈들
    const NM = new Map(), phOf = n => { if (NM.has(n)) return NM.get(n); const a = FL_ABN(n), v = a.length < 2 || /^(공격|attack)$/i.test(a) ? [] : PH.map((p, i) => p.w.includes(a) ? i : -1).filter(i => i >= 0); NM.set(n, v); return v; };
    const ev = []; (sum.bossCasts || []).forEach(c => { if (c[2] === 'begin') ev.push([c[0], c[1]]); }); ecS.forEach(c => ev.push([c[0], c[1]])); erS.forEach(r => ev.push([r[0], r[1]]));
    ev.sort((a, b) => a[0] - b[0]);
    const evM = ev.map(e => [e[0], phOf(e[1])]).filter(e => e[1].length);
    // 차례대로: 지금 페이즈 이름이 아닌 기술이 나오고, 다음 기술도 지금 페이즈가 아니면 넘어감 (한 번 섞여 나온 이름으로는 안 넘어감)
    const marks = []; let p = -1, lastOld = 0;
    for (let i = 0; i < evM.length; i++) { const [t, S] = evM[i];
      if (p < 0) { p = S[0]; marks.push({ t: 0, p }); lastOld = t; continue; }
      if (S.includes(p)) { lastOld = t; continue; }
      const nx = S.filter(k => k > p); if (!nx.length) continue;
      const disc = evM.slice(i + 1, i + 12).find(e => e[1].includes(p) !== e[1].some(k => k > p)); // 두 페이즈를 가르는 다음 기술
      if (disc && disc[1].includes(p)) continue;
      const q = nx[0]; marks.push({ t, p: q, tP: lastOld }); p = q; lastOld = t; }
    if (!marks.length) marks.push({ t: 0, p: 0 });
    // 파티 가운데(살아 있는 사람 평균) — 판이 바뀌는 순간 찾기 · 다리 구간
    const NS = Math.ceil(dur / 1000) + 2, CX = new Float64Array(NS), CY = new Float64Array(NS), CN = new Uint16Array(NS); // 초마다 한 번 (기록을 한 번만 훑음)
    PL.forEach(pl => { let last = -1; (pos[pl.id] || []).forEach(q => { const k = Math.round(q[0]); if (k < 0 || k >= NS || k === last || (q[4] != null && q[4] <= 0)) return; last = k; CX[k] += q[1]; CY[k] += q[2]; CN[k]++; }); });
    const cen = t => { let k = Math.round(t / 1000); if (k < 0 || k >= NS) return null; if (!CN[k]) { if (k > 0 && CN[k - 1]) k--; else if (k + 1 < NS && CN[k + 1]) k++; else return null; } return [CX[k] / CN[k], CY[k] / CN[k]]; };
    // 파티가 다 같이 빨리 움직이는 때(초당 3m 넘게 · 판을 건너는 중) = 판 크기 잴 때 뺌
    const SPD = []; for (let t = 0; t <= dur; t += 1000) { const a = cen(t - 1000), b = cen(t + 1000); SPD.push(a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 : 0); }
    const spd = t => SPD[Math.max(0, Math.min(SPD.length - 1, Math.round(t / 1000)))] || 0;
    const segs = []; marks.forEach((m, k) => { let t0 = m.t;
      if (k > 0 && m.tP != null && m.t > m.tP) { let best = -1, bt = (m.tP + m.t) / 2; for (let t = m.tP; t <= m.t; t += 1000) { const a = cen(t - 3000), b = cen(t + 3000); if (!a || !b) continue; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > best) { best = d; bt = t; } } t0 = best > 8 ? bt : (m.tP + m.t) / 2; }
      const A = PH[m.p].a; segs.push({ t0, p: m.p, s: PH[m.p].s, A }); });
    segs.forEach((s, k) => { s.t1 = k + 1 < segs.length ? segs[k + 1].t0 : dur; });
    // 판마다 가운데 · 크기 (그 시간대 위치 기록 · 바뀌는 순간 앞뒤 2초는 뺌)
    const fit = s => { const pts = []; PL.forEach(pl => (pos[pl.id] || []).forEach(q => { const tt = q[0] * 1000; if (tt >= s.t0 + 2000 && tt <= s.t1 - 2000 && (q[4] == null || q[4] > 0) && spd(tt) <= 3) pts.push(q); }));
      if (pts.length < 20) return false;
      if (s.A) { const f = fitRect(pts, s.A); Object.assign(s, { cx: f.cx, cy: f.cy, hw: f.hw, hh: f.hh, R: f.R, ar: { k: 'rect', hw: f.hw, hh: f.hh, cw: s.A.w, ch: s.A.h, hall: !!s.A.hall }, n: s.A.tiles > 1 ? s.A.tiles : 0 }); return true; }
      const qs = (f) => { const v = pts.map(f).sort((a, b) => a - b); return (v[Math.floor(v.length * 0.02)] + v[Math.floor(v.length * 0.98)]) / 2; };
      let cx = qs(q => q[1]), cy = qs(q => q[2]); const C = [[0, 0], [100, 100]].find(q => Math.hypot(q[0] - cx, q[1] - cy) < 15); if (C) { cx = C[0]; cy = C[1]; }
      const ds = pts.map(q => Math.hypot(q[1] - cx, q[2] - cy)).sort((a, b) => a - b), R = Math.max(18, Math.min(50, (ds[Math.floor(ds.length * 0.98)] || 20) * 1.08));
      Object.assign(s, { cx, cy, hw: R, hh: R, R, ar: null, n: 0 }); return true; };
    for (let k = 0; k < segs.length; k++) if (!fit(segs[k])) { if (k > 0) { const pv = segs[k - 1]; pv.t1 = segs[k].t1; segs.splice(k, 1); k--; } }
    if (!segs.length || segs[0].cx == null) return null;
    // 같은 판 · 같은 자리면 하나로 · 다른 판인데 자리가 같으면 가운데를 맞춤(흔들림 없이)
    for (let k = 1; k < segs.length; k++) { const a = segs[k - 1], b = segs[k], d = Math.hypot(a.cx - b.cx, a.cy - b.cy);
      if (d < 6 && a.s === b.s) { a.t1 = b.t1; a.hw = Math.max(a.hw, b.hw); a.hh = Math.max(a.hh, b.hh); a.R = Math.max(a.R, b.R); if (a.ar) { a.ar.hw = a.hw; a.ar.hh = a.hh; } segs.splice(k, 1); k--; }
      else if (d < 6) { b.cx = a.cx; b.cy = a.cy; } }
    if (segs.length === 1 && !segs[0].n) return null;
    segs[0].t0 = 0;
    // 칸 부서짐: 칸 번호 = 행 × N + 열 (열 0 = 서 · 행 0 = 북)
    const BR = RU.brk || {};
    segs.forEach(s => { s.ch = []; if (!s.n) return; const N = s.n, sx = s.hw * 2 / N, sy = s.hh * 2 / N, st = new Array(N * N).fill(0);
      const tc = i => [s.cx - s.hw + sx * (i % N + 0.5), s.cy - s.hh + sy * (Math.floor(i / N) + 0.5)];
      const hits = []; Object.keys(BR).forEach(n => { const rl = BR[n]; let L = erS.filter(r => r[1] === n).map(r => [r[0], r[3], r[4], r[5], r[8]]);
        if (!L.length) L = ecS.filter(c => c[1] === n).map(c => [c[0] + (c[3] || 0), c[4], c[5], c[6], c[8]]);
        if (!L.length) L = (sum.bossCasts || []).filter(c => c[1] === n && c[2] !== 'begin').map(c => [c[0]]);
        L.sort((a, b) => a[0] - b[0]).forEach(h => { if (h[0] < s.t0 || h[0] > s.t1) return; const o = hits.find(z => z.n === n && h[0] - z.t < 1500); if (o) { if (h[1] != null) o.L.push(h); return; } hits.push({ n, t: h[0], rl, L: h[1] != null ? [h] : [] }); }); });
      hits.sort((a, b) => a.t - b.t).forEach(H => { const set = new Set(), rl = H.rl;
        if (rl.tiles) rl.tiles.forEach(([c, r]) => { if (c >= 0 && c < N && r >= 0 && r < N) set.add(r * N + c); });
        else if (rl.step) H.L.forEach(h => { const sh = shapeOf(H.n, true, false, h[4]); let any = false;
          // 장판에 칸 가운데가 들어가면 그 칸 (폭은 칸 4분의 1만큼 줄여서 셈 — 가장자리에 걸친 칸은 빼려고)
          if (sh && sh.k !== 'none' && sh.k !== 'tgt') { const k2 = Math.min(sx, sy) / 4, sh2 = sh.w ? Object.assign({}, sh, { w: Math.max(1, sh.w - k2 * 2) }) : sh; for (let i = 0; i < N * N; i++) { const [px, py] = tc(i); if (inSh(sh2, h[1], h[2], h[3], px, py)) { set.add(i); any = true; } } }
          if (!any) { const c = Math.floor((h[1] - (s.cx - s.hw)) / sx), r = Math.floor((h[2] - (s.cy - s.hh)) / sy); if (c >= 0 && c < N && r >= 0 && r < N) set.add(r * N + c); } });
        set.forEach(i => { const to = rl.tiles ? (rl.to != null ? rl.to : 2) : Math.min(2, st[i] + (rl.step || 1)); if (to > st[i]) { st[i] = to; s.ch.push({ t: H.t, i, to }); } }); }); });
    // 판 가운데가 멀리 떨어져 있으면: 파티가 옛 판을 떠난 때 ~ 새 판에 닿은 때 = 건너는 길(다리) · 새 판은 닿은 때부터
    for (let k = 1; k < segs.length; k++) { const a = segs[k - 1], b = segs[k]; if (Math.hypot(a.cx - b.cx, a.cy - b.cy) < Math.max(6, Math.min(a.hw, a.hh))) continue;
      // 걸어서 건넌 구간: 바뀌는 순간 앞뒤로 파티가 계속 움직인 때 (순간이동 · 날아감은 다리 없음: 4초 안 · 초당 10m 넘음)
      let tO = b.t0, tI = b.t0; while (tO - 1000 > a.t0 && b.t0 - tO < 40000 && spd(tO - 1000) > 2) tO -= 1000; while (tI + 1000 < b.t1 && tI - b.t0 < 40000 && spd(tI + 1000) > 2) tI += 1000;
      const ca = cen(tO), cb = cen(tI), dd = ca && cb ? Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) : 0;
      if (tI - tO >= 4000 && dd / ((tI - tO) / 1000) < 10) { b.br = { t0: tO, t1: tI, w: Math.max(3, Math.min(a.hw, a.hh, b.hw, b.hh) * 0.3), n: RU.bridge || '' }; a.t1 = b.t0 = tI; } }
    return { segs: segs.map(s => ({ t0: s.t0, t1: s.t1, cx: s.cx, cy: s.cy, hw: s.hw, hh: s.hh, R: s.R, ar: s.ar, n: s.n, ch: s.ch, br: s.br || null, p: s.p })) };
  }
  // 지금(t) 판: 보는 가운데 · 보이는 판들(나타남 · 사라짐) · 칸 상태 · 다리
  function floorAt(F, t) {
    const S = F.segs; let i = 0; while (i + 1 < S.length && t >= S[i + 1].t0) i++;
    const cur = S[i], prv = S[i - 1], nxt = S[i + 1], ss = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
    const mix = (a, b, u) => { const L = (x, y) => x + (y - x) * u, hw = L(a.hw, b.hw), hh = L(a.hh, b.hh), sh = u < 0.5 ? a : b; return { cx: L(a.cx, b.cx), cy: L(a.cy, b.cy), hw, hh, R: L(a.R, b.R), ar: sh.ar ? Object.assign({}, sh.ar, { hw, hh }) : null }; };
    const SW = 1200; let v = { cx: cur.cx, cy: cur.cy, hw: cur.hw, hh: cur.hh, R: cur.R, ar: cur.ar };
    if (nxt && nxt.br && t >= nxt.br.t0) v = mix(cur, nxt, ss((t - nxt.br.t0) / Math.max(1, nxt.br.t1 - nxt.br.t0)));
    else if (prv && !cur.br && t - cur.t0 < SW) v = mix(prv, cur, ss((t - cur.t0) / SW));
    const tiles = s => { if (!s.n) return null; const st = new Array(s.n * s.n).fill(0), fall = {}; s.ch.forEach(c => { if (c.t <= t) { st[c.i] = c.to; if (c.to === 2 && t - c.t < SW) fall[c.i] = (t - c.t) / SW; } }); return { st, fall }; };
    const vis = [], add = (k, a) => { const s = S[k]; vis.push(Object.assign({ i: k, s, a, y: -(1 - a) * 12 }, tiles(s) || {})); };
    add(i, prv && t - cur.t0 < SW ? ss((t - cur.t0) / SW) : 1);
    if (prv && t - cur.t0 < SW) add(i - 1, 1 - ss((t - cur.t0) / SW));
    if (nxt && nxt.br && t >= nxt.br.t0 - 800) add(i + 1, ss((t - nxt.br.t0 + 800) / 800));
    let br = null; const bz = (a, b, B, al) => ({ a: [a.cx, a.cy], b: [b.cx, b.cy], w: B.w, n: B.n, al, k: S.indexOf(b) });
    if (nxt && nxt.br && t >= nxt.br.t0 - 800) br = bz(cur, nxt, nxt.br, ss((t - nxt.br.t0 + 800) / 800));
    else if (prv && cur.br && t - cur.t0 < SW) br = bz(prv, cur, cur.br, 1 - ss((t - cur.t0) / SW));
    return { v, vis, br, i };
  }
  // 네모 판 크기: 모양·가로세로 비율은 카드(A)에서, 크기(게임 m)는 파티가 다닌 범위(all = 위치 기록)로 → { cx, cy, hw, hh, R }
  function fitRect(all, A) {
    const XS = Float64Array.from(all, q => q[1]).sort(), YS = Float64Array.from(all, q => q[2]).sort(), pc = (v, p) => v[Math.min(v.length - 1, Math.max(0, Math.floor(v.length * p)))];
    const x0 = pc(XS, 0.01), x1 = pc(XS, 0.99), y0 = pc(YS, 0.01), y1 = pc(YS, 0.99);
    let rx = (x0 + x1) / 2, ry = (y0 + y1) / 2; const C = [[0, 0], [100, 100]].find(q => Math.hypot(q[0] - rx, q[1] - ry) < 4); if (C) { rx = C[0]; ry = C[1]; } // 네모 판은 한쪽 끝까지 쓰는 일이 많아 가까울 때만 정가운데로
    let hw = Math.max(x1 - rx, rx - x0) + 1.5, hh = Math.max(y1 - ry, ry - y0) + 1.5;
    hw = Math.max(10, Math.min(50, hw)); hh = Math.max(10, Math.min(50, hh));
    const a = A.w / A.h, k = (hw / hh) / a; if ((k > 0.92 && k < 1.087) || k < 0.75 || k > 1.33) { if (k < 1) hw = hh * a; else hh = hw / a; } // 많이 다르면(사람이 적거나 짧은 판이라 판을 다 안 씀) 카드 비율로 넓힘 // 카드 비율과 거의 같을 때만 맞춤(넓히기만) — 카드는 도식이라 실제 판 비율과 조금 다름(리바이어선 갑판 64:96 ↔ 실제 약 28:39)
    return { cx: rx, cy: ry, hw, hh, R: Math.min(Math.hypot(hw, hh), Math.max(hw, hh, 100 * Math.max(hw / A.w, hh / A.h))) }; // R: 노트 좌표(반지름 100)·화면 맞춤용
  }
  function prep(sum, zone0) {
    try { if (window.JamActFight && window.JamActFight.clean) window.JamActFight.clean(sum); } catch (e) { } // 요정·힐러 기술은 사망 원인·피격에서 뺌
    const pos = sum.pos || {}, PL = (sum.players || []).filter(p => pos[p.id] && pos[p.id].length);
    if (!PL.length) return null;
    // 모양표에 dbf 가 있는 기술(열풍처럼 디버프 받은 사람 몸에서 터지는 것): 도우미 위치가 늦게 찍히므로 그 시각 디버프 가진 사람 자리로 옮김
    try { const RZ = window.JAM_RSHAPE && sum.zone && window.JAM_RSHAPE[sum.zone.name];
      if (RZ) { const holder = (dn, t, x, y) => { let best = null, bd = 1e9; for (const p of PL) for (const d of (p.dbf || [])) if (d.n === dn && (d.b || []).some(q => q[0] - 500 <= t && t <= q[1] + 1500)) { const q = at(pos[p.id], t), dd = q && x != null ? Math.hypot(q[1] - x, q[2] - y) : 0; if (dd < bd) { bd = dd; best = p; } } return best; }; // 둘이 같이 받았으면 도우미 자리에서 가까운 사람
        (sum.er || []).forEach(r => { const sh = RZ[r[1]]; if (!sh || !sh.dbf || r._db) return; const h = holder(sh.dbf, r[0], r[3], r[4]); if (!h) return; const q = at(pos[h.id], r[0]); if (q) { r[3] = q[1]; r[4] = q[2]; r._db = 1; r._dbH = String(h.id); } });
        (sum.ec || []).forEach(c => { const sh = RZ[c[1]]; if (!sh || !sh.dbf || c._db) return; const h = holder(sh.dbf, c[0] + (c[3] || 0), c[4], c[5]); if (!h) return; c[7] = c[7] || h.id; c._db = 1; }); } } catch (e) {}
    // 바위폭탄처럼 아무도 안 때린 쫄은 적 목록에 빠져 있음 → 폭발·착지 기술을 쓴 대상이면 폭탄으로 채워 넣음
    const en0 = (sum.enemies || []).slice(), have = new Set(en0.map(e => String(e.id))), bombNm = (en0.find(e => /폭탄|bomb/i.test(e.name || '')) || {}).name || '폭탄';
    if (en0.some(e => /폭탄|bomb/i.test(e.name || ''))) [...(sum.ec || []), ...(sum.er || [])].forEach(c => { const id = String(c[2]); if (!have.has(id) && pos[id] && /폭발|충격|burst|impact/i.test(c[1] || '')) { have.add(id); en0.push({ id, name: bombNm, boss: false, max: 0 }); } });
    // 침공편 4 벽 밖 용: 적 목록·위치 기록에서 빠진 판이 있음(로그 도구가 못 잡음) → 화염구·얼음구·번개 사슬을 쓴 자리(벽 밖)로 용을 채움
    { const DRN = { '화염구': '화염뿔', '얼음구': '얼음발톱', '번개 사슬': '번개날개', 'Fireball': 'Firehorn', 'Iceball': 'Iceclaw', 'Chain Lightning': 'Thunderwing' }, add = new Map();
      [...(sum.er || []), ...(sum.ec || []).map(c => [c[0], c[1], c[2], c[4], c[5], c[6]])].forEach(r => { const nm = DRN[r[1]], id = String(r[2]); if (!nm || have.has(id) || !(Math.hypot(+r[3] || 0, +r[4] || 0) > 20)) return;
        if (!add.has(id)) add.set(id, { e: { id, name: nm, boss: false, max: 0, dmg: 0, _syn: 1 }, P: [] }); add.get(id).P.push([r[0] / 1000, +r[3], +r[4], Math.atan2(-(+r[3]), -(+r[4])), 100]); });
      add.forEach(({ e, P }, id) => { if (!(pos[id] && pos[id].length)) { P.sort((a, b) => a[0] - b[0]); pos[id] = P; } have.add(id); en0.push(e); }); }
    const EN = en0.filter(e => pos[e.id] && pos[e.id].length);
    const boss = EN.find(e => e.boss) || EN.sort((a, b) => (b.max || 0) - (a.max || 0))[0];
    // 판 가운데: 보스가 서 있던 자리(중앙값) 또는 파티 평균
    const pts = boss ? pos[boss.id] : PL.flatMap(p => pos[p.id]);
    // 판 가운데: 파티가 퍼져 다닌 범위의 한가운데 (보스 자리로 하면 보스가 늘 가운데에 박혀 보임)
    const all = PL.flatMap(p => pos[p.id]), qs = (arr, f) => { const v = arr.map(f).sort((a, b) => a - b); return v.length ? (v[Math.floor(v.length * 0.02)] + v[Math.floor(v.length * 0.98)]) / 2 : 0; };
    let cx = qs(all, q => q[1]), cy = qs(all, q => q[2]);
    if (!all.length) { cx = median(pts.map(q => q[1])); cy = median(pts.map(q => q[2])); }
    // 게임 전투판은 거의 다 (0,0) 또는 (100,100) 이 정가운데 → 가까우면 그 점으로 맞춤 (파티가 한쪽에 몰려 다녀도 판이 안 쏠리게)
    { const C = [[0, 0], [100, 100]].map(q => [q, Math.hypot(q[0] - cx, q[1] - cy)]).sort((a, b) => a[1] - b[1])[0]; if (C[1] < 15) { cx = C[0][0]; cy = C[0][1]; } }
    const dists = PL.flatMap(p => pos[p.id].map(q => Math.hypot(q[1] - cx, q[2] - cy))).sort((a, b) => a - b);
    const eR = (sum.ec || []).filter(c => c[9]).map(c => Math.hypot(c[4] - cx, c[5] - cy)).sort((a, b) => a - b), eMax = eR.length ? eR[Math.floor(eR.length * 0.98)] : 0;
    let R = Math.max(18, Math.min(50, Math.max((dists[Math.floor(dists.length * 0.98)] || 20) * 1.08, (dists[Math.floor(dists.length * 0.995)] || 0) + 1.5, eMax + 3))); // 탱커가 판 끝에 서 있어도 안 잘리게
    // 네모난 판(공략 카드 arena:'rect' — 극 리바이어선 갑판 · 네모 방 · 긴 복도): 모양·가로세로 비율은 카드에서, 크기(게임 m)는 이 전투에서 파티가 다닌 범위로
    let ar = null;
    { const A = arenaOf(zone0 != null ? zone0 : ((sum.zone && sum.zone.name) || CURZ), (sum.bossCasts || []).map(c => c[1]).concat((sum.ec || []).map(c => c[1])));
      if (A && all.length > 20) { const f = fitRect(all, A); cx = f.cx; cy = f.cy; R = f.R;
        ar = { k: 'rect', hw: f.hw, hh: f.hh, cw: A.w, ch: A.h, hall: !!A.hall }; } }
    // 역할 칸: T1 T2 H1 H2 D1~D4 (직업 순서대로)
    const used = { T: 0, H: 0, D: 0 }, SL = { T: ['T1', 'T2'], H: ['H1', 'H2'], D: ['D1', 'D2', 'D3', 'D4'] };
    // 공대에서 정한 자리표가 있으면 그대로 (공격대 머리 「⇄ 자리 정하기」) · 없는 사람은 남은 칸을 직업 순서대로
    let SM = null; try { SM = window.JamLive && window.JamLive.slotMap ? window.JamLive.slotMap(PL.map(p => String(p.name || ''))) : null; } catch (e) {}
    const taken = new Set(); PL.forEach(p => { p._role = ROLE(p.job); const k = SM && SM[String(p.name || '')]; if (k && SL[p._role].includes(k) && !taken.has(k)) { p._slot = k; taken.add(k); } else p._slot = null; });
    PL.forEach(p => { if (p._slot) return; const r = p._role; while (used[r] < SL[r].length && taken.has(SL[r][used[r]])) used[r]++; p._slot = SL[r][used[r]++] || null; if (p._slot) taken.add(p._slot); });
    { const SO = ['T1', 'T2', 'H1', 'H2', 'D1', 'D2', 'D3', 'D4']; PL.sort((a, b) => (SO.indexOf(a._slot) + 1 || 99) - (SO.indexOf(b._slot) + 1 || 99)); } // 파티창도 T1 → D4 순서
    const deaths = (sum.deaths || []).map(d => ({ t: d.t, id: d.id, name: d.name, by: d.by })).sort((a, b) => a.t - b.t);
    // 부활: 죽은 뒤 HP 가 다시 생기거나 기술을 누른 첫 시각 (그 전까지는 쓰러진 자리에 고정)
    deaths.forEach(d => { const p = PL.find(q => q.id === d.id); let rv = Infinity; if (p) { const q = (pos[p.id] || []).find(z => z[0] * 1000 > d.t + 1500 && z[4] > 0); if (q) rv = q[0] * 1000; const c = (p.casts || []).find(z => z[0] > d.t + 1500); if (c) rv = Math.min(rv, c[0]); }
      const nx = deaths.find(z => z.id === d.id && z.t > d.t); if (nx) rv = Math.min(rv, nx.t); d.rv = rv; });
    const BC = sum.bossCasts || [];
    const casts = BC.filter(c => c[2] === 'begin').map(c => { const h = BC.find(z => z[2] !== 'begin' && z[1] === c[1] && z[0] > c[0] + 300 && z[0] - c[0] < 12000); return { t: c[0], n: c[1], e: h ? h[0] : 0 }; }).filter((c, i, A) => !A.slice(Math.max(0, i - 8), i).some(x => x.n === c.n && c.t - x.t < 1500)); // 쫄 여럿이 같은 기술 → 한 번만
    // 예전 판(시전·장판 기록 없음): 파티원이 맞은 기록으로 장판을 거꾸로 복원
    //  - 직선·부채꼴(산사태 등): 보스 자리에서 맞은 사람 쪽으로 · 폭탄: 가장 가까운 폭탄 자리 · 나머지: 맞은 사람 발밑
    //  - 시전 시작(보스 시전 기록 'begin') ~ 맞은 순간을 시전 시간으로
    // 플레이어 소환수(학자 요정 · 소환사 에기 · 기공사 포탑 · 초코보 …) 기술은 보스 장판이 아님 → 적 목록에 없는 시전자가 쓴 이 이름들은 뺌
    const PET = /^(빛의 치유|빛의 속삭임|빛의 침묵|광휘의 속삭임|수호의 빛|요정의 광휘|요정의 빛|요정의 결합|요정의 달빛|요정의 서약|요정의 축복|요정의 햇빛|빛의 순환|세라핌의 보호|위안|지옥의 화염|대지의 분노|대기 폭발|에메랄드의 광휘|토파즈의 빛|역화|하강 기류|산 쪼개기|진홍 회오리|비룡파|아크 몬|불타는 일격|화염 작열|초열지옥|바람의 마검|에테르 박격포|충전 박격포|충전 포격|룩 과부하|퀸 돌격|퀸 충돌기|퀸 파일벙커|퀸 펀치|초코 .+|embrace|whispering dawn|fey .+|aerial blast|earthen fury|inferno|wyrmwave|akh morn)$/i, enIds = new Set((sum.enemies || []).map(e => String(e.id)));
    const notPet = c => !(PET.test(String(c[1] || '').trim()) && !enIds.has(String(c[2])));
    let ecS = (sum.ec || []).filter(notPet), erS = (sum.er || []).filter(notPet);
    buildHitR(erS, sum.pos || {});
    // ct: 징이 붙은 한 사람 자리에 터지는 원 (예: 극 라무 번개 폭풍) → 같은 시전자의 시전 대상을 찾아 둠 · 맞은 사람마다 원을 그리면 옆 사람 자리까지 장판이 됨
    const RZc = window.JAM_RSHAPE && sum.zone && window.JAM_RSHAPE[sum.zone.name], ecBy = {}, hasCt = v => !!v && (!!v.ct || (!!v.byId && Object.values(v.byId).some(x => x && x.ct))); if (RZc && Object.values(RZc).some(hasCt)) ecS.forEach(c => { if (c[7] && hasCt(RZc[c[1]])) (ecBy[c[2]] || (ecBy[c[2]] = [])).push(c); });
    const ctOf = r => { const L = ecBy[r[2]]; if (!L) return ''; let b = null, bd = 1500; for (const c of L) { if (c[1] !== r[1]) continue; const dd = Math.abs(c[0] + (c[3] || 0) - r[0]); if (dd < bd) { bd = dd; b = c; } } return b ? String(b[7]) : ''; };
    { const lk = {}, out = []; erS.forEach(r => { const k = r[2] + '|' + (r[8] || r[1]), o = lk[k]; if (o && r[0] - o[0] < 1500) { if (r[6] && !o.T.includes(r[6])) o.T.push(r[6]); return; } const c = r.slice(); c.T = r[6] ? [r[6]] : []; if (r._dbH) c._dbH = r._dbH; { const ct = ctOf(r); if (ct) c.ct = ct; } lk[k] = c; out.push(c); }); out._syn = erS._syn; erS = out; } // 해석기 12-10·2 부터 er 은 대상마다 한 줄 — 화면은 시전자·기술당 1.5초에 한 번 (맞은 사람 목록은 T 에)
    buildFanW(ecS);
    if (!erS.length) {
      const abn = sum.ab || {}, bid = boss && boss.id, rr = [], begins = (sum.bossCasts || []).filter(c => c[2] === 'begin');
      const ZN0 = (sum.zone && sum.zone.name) || '', raidFall = n => { const M = window.JAM_MECH; if (!M || !M.fallKind || M.fallKind(ZN0, n) !== 'sky') return false; try { return M.nature(ZN0, n, {}).k === 'raid'; } catch (e) { return false; } };
      const near = (arr, tt) => { if (!arr || !arr.length) return null; let b = arr[0]; for (const q of arr) { if (q[0] * 1000 > tt + 1000) break; b = q; } return b; };
      PL.forEach(p => (p.th || []).forEach(h => {
        const n = String(abn[h[1]] || ''); if (!n || /^(공격|attack)$|ＡＡ|\/AA/i.test(n)) return;
        const sh = shapeOf(n, true, true, h[1]); if (sh.k === 'none') return;
        const me = near(pos[p.id], h[0]); if (!me) return;
        let x = me[1], y = me[2], hd = 0, tg = p.id;
        if ((sh.k === 'line' || sh.k === 'cone') && bid) { const bp = near(pos[bid], h[0]); if (bp) { x = bp[1]; y = bp[2]; hd = Math.atan2(me[1] - bp[1], me[2] - bp[2]); tg = ''; } }
        else if (sh.k === 'c' && /폭발|폭탄|bomb|burst/i.test(n)) { let best = null, bd = 1e9, bi = ''; EN.forEach(e => { if (!/폭탄|bomb/i.test(e.name || '')) return; const q = near(pos[e.id], h[0]); if (!q || q[0] * 1000 < h[0] - 15000) return; const d = Math.hypot(q[1] - me[1], q[2] - me[2]); if (d < bd) { bd = d; best = q; bi = e.id; } }); if (best && bd < 9) { x = best[1]; y = best[2]; tg = ''; } h._bomb = best && bd < 9 ? bi : ''; }
        else if (sh.k === 'c') tg = '';
        // 전체가 맞는 낙하(초코 메테오 등): 떨어진 지점 기록이 없음 → 맞은 사람마다 그리지 않고 가장 세게 맞은 사람 자리에 하나만
        if (raidFall(n)) { const o0 = rr.find(r => r[1] === n && Math.abs(r[0] - h[0]) < 1200); if (o0) { if ((h[2] || 0) > (o0._a || 0)) { o0[3] = x; o0[4] = y; o0._a = h[2] || 0; } return; }
          const r0 = [h[0], n, '~', x, y, 0, '', 1, h[1]]; r0._a = h[2] || 0; rr.push(r0); return; }
        if (rr.some(r => r[1] === n && Math.abs(r[0] - h[0]) < 400 && (sh.k === 'line' || sh.k === 'cone' ? Math.abs(Math.atan2(Math.sin(r[5] - hd), Math.cos(r[5] - hd))) < 0.3 : Math.hypot(r[3] - x, r[4] - y) < 2.5))) return;
        rr.push([h[0], n, sh.k === 'line' || sh.k === 'cone' ? bid : h._bomb || '~', x, y, hd, tg, 1, h[1]]);
      }));
      rr.sort((a, b) => a[0] - b[0]); erS = rr;
      // 시전 중 표시: 같은 이름의 시전 시작이 8초 안에 있었으면 그때부터
      ecS = []; // 시전 시작 시각·위치는 추정하지 않음(틀린 카운트다운이 생김)
      erS._syn = 1;
    }
    // 발밑에 떨어지는 장판(대지의 무게 등): ACT 가 실제 자리를 안 남기면 보조 시전자가 모두 같은 가짜 자리(예: 0,-20)로 찍힘
    //  → 시전 시작 순간 파티원 발밑 자리로 복원 (붙어 있는 사람은 한 장판으로 묶음, 실제로 맞은 사람 쪽을 먼저)
    if (!erS._syn && ecS.length) {
      const FEET = /대지의 무게|weight of the land|깃털비|feather rain|고드름 낙하|icicle impact|용암 분출|eruption/i;
      const pAt = (id, tt) => { const P = pos[id]; if (!P || !P.length) return null; let b = null; for (const q of P) { if (q[0] * 1000 > tt) break; b = q; } return b || P[0]; };
      const out = [], used = new Set(), erDrop = new Set(), erAdd = [];
      ecS.forEach((c, i) => {
        if (used.has(i)) return; if (c[9] || !FEET.test(c[1] || '')) { out.push(c); return; }
        const B = []; for (let j = i; j < ecS.length && ecS[j][0] - c[0] < 400; j++) if (!used.has(j) && ecS[j][1] === c[1] && !ecS[j][9]) B.push(j);
        const dup = B.length >= 2 && B.some(j => B.some(k => k !== j && ecS[k][2] !== ecS[j][2] && ecS[k][4] === ecS[j][4] && ecS[k][5] === ecS[j][5]));
        if (!dup) { out.push(c); return; }
        // 가짜 자리(여럿이 같은 좌표)에 찍힌 보조 시전자만 장판 — 보스 자신의 같은 이름 시전(장판 없음)은 그대로 둠
        const fk = {}; B.forEach(j => { const k2 = ecS[j][4] + ',' + ecS[j][5]; fk[k2] = (fk[k2] || 0) + 1; });
        const fake = Object.keys(fk).sort((x, y) => fk[y] - fk[x])[0];
        B.filter(j => ecS[j][4] + ',' + ecS[j][5] !== fake).forEach(j => { used.add(j); out.push(ecS[j]); });
        for (let k2 = B.length - 1; k2 >= 0; k2--) if (ecS[B[k2]][4] + ',' + ecS[B[k2]][5] !== fake) B.splice(k2, 1);
        const BS = new Set(B.map(j => ecS[j][2]));
        B.forEach(j => used.add(j));
        const dur = Math.max(...B.map(j => ecS[j][3] || 0)), t0 = c[0], tEnd = t0 + dur + 1500;
        const hitIds = new Set(); erS.forEach((r, ri) => { if (r[1] === c[1] && BS.has(r[2]) && r[0] >= t0 && r[0] <= tEnd) { erDrop.add(ri); if (r[6]) hitIds.add(String(r[6])); } });
        const cl = []; PL.forEach(p => { const q = pAt(p.id, t0); if (!q || q[4] === 0) return; let g = cl.find(z => Math.hypot(z.x - q[1], z.y - q[2]) < 2.5); if (!g) cl.push(g = { x: 0, y: 0, n: 0, hit: 0 }); g.x = (g.x * g.n + q[1]) / (g.n + 1); g.y = (g.y * g.n + q[2]) / (g.n + 1); g.n++; if (hitIds.has(String(p.id))) g.hit++; });
        cl.sort((a, b) => b.hit - a.hit || b.n - a.n);
        const hitT = (erS.find(r => r[1] === c[1] && BS.has(r[2]) && r[0] >= t0 && r[0] <= tEnd) || [t0 + dur])[0];
        // 맞은 사람은 터질 때 장판 안에 있었음 → 그 순간 자리에서 6m 넘게 떨어졌으면 장판을 그쪽으로 당김 (위치 기록이 드문드문이라 생기는 어긋남)
        //  안 맞은 장판은 터질 때 아무도 없던 자리(대상자가 빠져나간 자리)만 고름
        const nowP = []; PL.forEach(p => { const q = pAt(p.id, hitT); if (q && q[4] !== 0) nowP.push({ id: String(p.id), x: q[1], y: q[2] }); });
        cl.forEach(g => { if (!g.hit) return; const hp = nowP.filter(q => hitIds.has(q.id) && cl.filter(h => h.hit).reduce((bst, h) => Math.hypot(q.x - h.x, q.y - h.y) < Math.hypot(q.x - bst.x, q.y - bst.y) ? h : bst, g) === g); if (!hp.length) return;
          const hx = hp.reduce((s2, q) => s2 + q.x, 0) / hp.length, hy = hp.reduce((s2, q) => s2 + q.y, 0) / hp.length, dd = Math.hypot(g.x - hx, g.y - hy); if (dd > 4.5) { g.x = hx + (g.x - hx) * 4.5 / dd; g.y = hy + (g.y - hy) * 4.5 / dd; } });
        for (let k = cl.length - 1; k >= 0; k--) { const g = cl[k]; if (!g.hit && nowP.some(q => Math.hypot(q.x - g.x, q.y - g.y) < 6.5)) cl.splice(k, 1); }
        cl.slice(0, B.length).forEach((g, k) => { const bc = ecS[B[k % B.length]], src = bc[2], aid = bc[8], x = Math.round(g.x * 10) / 10, y = Math.round(g.y * 10) / 10;
          out.push([bc[0], c[1], src, dur, x, y, 0, '', aid, 1]); erAdd.push([hitT, c[1], src, x, y, 0, '', 1, aid]); });
      });
      if (erDrop.size || erAdd.length) { ecS = out.sort((a, b) => a[0] - b[0]); erS = erS.filter((r, ri) => !erDrop.has(ri)).concat(erAdd).sort((a, b) => a[0] - b[0]); }
    }
    // 어그로: 보스 평타(「공격」)를 맞은 사람 = 그때 어그로 잡은 사람
    const abm = sum.ab || {}, agg0 = []; PL.forEach(p => (p.th || []).forEach(h => { if (/^(공격|attack)$/i.test(abm[h[1]] || '')) agg0.push([h[0], String(p.id), h[3] ? String(h[3]).toUpperCase() : '']); })); agg0.sort((a, b) => a[0] - b[0]);
    // 예전 기록(때린 몹 칸이 없음)에 몹이 여럿이면: 그 순간 맞은 사람과 가장 가까운 살아 있는 몹이 때린 것으로 봄 → 몹마다 따로 별
    if (agg0.length && agg0.every(a => !a[2]) && EN.length > 1) { const at = (arr, tt) => { let lo = 0, hi = arr.length - 1, b = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (arr[m][0] * 1000 <= tt + 500) { b = m; lo = m + 1; } else hi = m - 1; } return b < 0 ? null : arr[b]; };
      agg0.forEach(a => { const me = at(pos[a[1]] || [], a[0]); if (!me) return; let best = '', bd = 1e9; EN.forEach(e => { const L = pos[e.id], q = at(L, a[0]); if (!q || (q[4] != null && q[4] <= 0) || a[0] - q[0] * 1000 > 4000) return; const d = Math.hypot(q[1] - me[1], q[2] - me[2]); if (d < bd) { bd = d; best = String(e.id).toUpperCase(); } }); if (best && bd < 25) a[2] = best; }); }
    // 몹마다 따로: 평타를 가장 많이 친 몹(보스) = 노란 별, 나머지 몹(쫄) = 다른 색 별 (예전 기록은 몹 구분이 없어 별 하나)
    const agN = {}; agg0.forEach(a => { agN[a[2]] = (agN[a[2]] || 0) + 1; }); const agMain = Object.keys(agN).sort((a, b) => agN[b] - agN[a])[0] || '';
    const agg = agg0.filter(a => a[2] === agMain), AGC = ['#5ad1ff', '#ff7ad9', '#7dff8a', '#ff9a3d', '#c79bff', '#ffffff'];
    const aggX = Object.keys(agN).filter(k => k && k !== agMain).sort((a, b) => agN[b] - agN[a]).slice(0, 6).map((k, i) => ({ src: k, col: AGC[i], nm: ((sum.enemies || []).find(e => String(e.id).toUpperCase() === k) || {}).name || '쫄몹', L: agg0.filter(a => a[2] === k) }));
    const agMainNm = agMain ? ((sum.enemies || []).find(e => String(e.id).toUpperCase() === agMain) || {}).name || '보스' : '보스';
    const land = {}; erS.forEach(r => { if (/^충격$|^impact$/i.test(r[1])) land[r[2]] = Math.min(land[r[2]] || 1e15, r[0]); }); // 바위폭탄이 땅에 떨어진 시각
    // 대지 붕괴(점프 후 착지): 가까울수록 아픈 원 + 착지 뒤 판 가장자리가 무너져 판이 작아짐 (작아진 반지름은 그 뒤 사람들이 선 자리로 잼)
    const gc = []; { const GCR = /대지 붕괴|geocrush/i, hits = erS.filter(r => GCR.test(r[1] || '')).map(r => r[0]).filter((v, i, A) => !A.some((w, j) => j < i && Math.abs(w - v) < 1500)); let prevR = R;
      hits.forEach((ht, i) => { const nx = hits[i + 1] || sum.dur, c = ecS.find(c2 => GCR.test(c2[1] || '') && c2[0] <= ht && ht - c2[0] < 6000); let m = 0, n = 0;
        PL.forEach(p => (pos[p.id] || []).forEach(q => { const tt = q[0] * 1000; if (tt > ht + 2500 && tt < nx && (q[4] == null || q[4] > 0)) { m = Math.max(m, Math.hypot(q[1] - cx, q[2] - cy)); n++; } }));
        const r = n > 20 ? Math.ceil((m + 0.8) * 2) / 2 : prevR; gc.push({ t: ht, s: c ? c[0] : ht - 3000, e: c ? c[0] + (c[3] || 0) : ht, x: c ? c[4] : cx, y: c ? c[5] : cy, r0: prevR, r: Math.min(prevR, r) }); prevR = Math.min(prevR, r); }); }
    // 바닥에 남는 별조각(침공편 4 「운석 낙하」가 떨어진 자리): 골렘이 먹을 때(골렘이 3.5m 안에 옴)까지 계속 남음
    //  · 그 자리에서 2초 안에 골렘이 생기면 = 골렘이 나오는 초록 운석 → 골렘이 나오면 사라짐
    // 메라시디아의 유령: 쓰러진 자리에 흰 장판(밟으면 「구속 가속」이 풀림) → 쓰러진 순간부터, 그 장판 위에서 구속 가속이 풀린 마지막 순간까지
    const pud = (() => { const o = []; EN.filter(e => /메라시디아의 유령|ghost of meracydia/i.test(e.name || '')).forEach(e => { const P = pos[e.id] || [], q = P.find(z => z[4] === 0); if (!q) return;
        // 실제 게임: 쓰러진 자리 둘레에 작은 흰 원 셋(세모꼴) · 하나 밟으면 그 원은 사라짐
        const t0 = q[0] * 1000, S3 = [0, 1, 2].map(k => { const a = k * Math.PI * 2 / 3; return { x: q[1] + Math.sin(a) * 2.6, y: q[2] - Math.cos(a) * 2.6, t1: 0 }; }); let tEnd = 0;
        const uses = []; PL.forEach(p => (p.dbf || []).forEach(d => { if (!/구속 가속|accelerat/i.test(d.n || '')) return; (d.b || []).forEach(b => { const e2 = b[1]; if (e2 < t0 || e2 > t0 + 30000) return; const pp = (pos[p.id] || []).reduce((a, z) => Math.abs(z[0] * 1000 - e2) < Math.abs((a ? a[0] : -1e9) * 1000 - e2) ? z : a, null); if (pp && Math.hypot(pp[1] - q[1], pp[2] - q[2]) < 5) uses.push([e2, pp[1], pp[2]]); }); }));
        uses.sort((a, b) => a[0] - b[0]).forEach(([e2, x, y]) => { const c = S3.filter(z => !z.t1).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]; if (c) { c.t1 = e2 + 300; c.x = x; c.y = y; } tEnd = Math.max(tEnd, e2); });
        const tL = (tEnd || t0 + 15000) + 1200; S3.forEach(z => o.push({ x: z.x, y: z.y, r: 1.3, t0, t1: z.t1 || tL })); }); return o; })();
    const frag = (() => { const o = []; if (!/침공편\s*\(4\)|second coil.*turn 4/i.test(String((sum.zone && sum.zone.name) || ''))) return o;
      const G = EN.filter(e => /골렘|golem/i.test(e.name || ''));
      erS.forEach(r => { if (r[1] !== '운석 낙하' || r[3] == null) return; if (o.some(f => Math.abs(f.t0 - r[0]) < 1500 && Math.hypot(f.x - r[3], f.y - r[4]) < 1.5)) return;
        const f = { x: r[3], y: r[4], t0: r[0] + 250, t1: sum.dur };
        // 골렘이 먹는 신호: 별조각(운석을 떨어뜨린 대상)에서 골렘으로 선(000E)이 이어짐 → 그 골렘이 별조각에 닿는 순간(4.5m 안) 빨려 들어감
        const tq = (sum.te || []).find(q => String(q[1]) === String(r[2]) && q[3] === '000E' && q[0] >= r[0]);
        if (tq) { const P = pos[tq[2]] || [], q = P.find(q2 => q2[0] * 1000 >= tq[0] && Math.hypot(q2[1] - f.x, q2[2] - f.y) < 4.5), e = q ? q[0] * 1000 : tq[0] + 6000;
          f.eat = { t: e, g: String(tq[2]) }; f.t1 = Math.min(f.t1, e + 900); o.push(f); return; }
        G.forEach(g => { const P = pos[g.id]; if (!P || !P.length) return; const sp = P[0];
          if (sp[0] * 1000 >= r[0] - 500 && sp[0] * 1000 - r[0] < 4000 && Math.hypot(sp[1] - f.x, sp[2] - f.y) < 3) { f.t1 = Math.min(f.t1, sp[0] * 1000); f.golem = 1; return; }
          const q = P.find(q => q[0] * 1000 > r[0] + 1000 && Math.hypot(q[1] - f.x, q[2] - f.y) < 3.5); if (q) f.t1 = Math.min(f.t1, q[0] * 1000); });
        o.push(f); }); return o; })();
    // 달라가브 골렘(침공편 4층): 로그엔 색이 없음 → 쓴 기술로 색을 알아냄 (초록=돌머리·바위 우레·완전 파괴, 빨강=무거운 충격·심핵의 빛, 파랑=자력·대지 충격파). 색이 바뀌면 앞뒤 기술 사이 가운데에서 바뀜
    const gcl = (() => { const M = [[/돌머리|바위 우레|완전 파괴/, 'g'], [/무거운 충격|심핵의 빛/, 'r'], [/자력|대지 충격파/, 'b']];
      const ids = new Set(EN.filter(e => /골렘/.test(e.name || '') && (e.max || 0) > 0).map(e => String(e.id))); if (!ids.size) return null;
      const ev = {}; (sum.ec || []).concat(sum.er || []).forEach(c => { const id = String(c[2]); if (!ids.has(id)) return; const m = M.find(x => x[0].test(c[1] || '')); if (m) (ev[id] = ev[id] || []).push([c[0], m[1]]); });
      const o = {}; Object.keys(ev).forEach(id => { const L = ev[id].sort((a, b) => a[0] - b[0]), seg = [[-1e12, L[0][1]]]; for (let i = 1; i < L.length; i++) if (L[i][1] !== L[i - 1][1]) seg.push([(L[i - 1][0] + L[i][0]) / 2, L[i][1]]); o[id] = seg; });
      return Object.keys(o).length ? o : null; })();
    // 싸우는 중에 바뀌는 판(극 신룡 등): 시간대별 판 목록 — 없으면 null(판 하나, 예전 그대로)
    let arT = null; try { arT = floorTL(zone0 != null ? zone0 : ((sum.zone && sum.zone.name) || CURZ), sum, PL, pos, ecS, erS); } catch (e) { arT = null; }
    if (arT) { const s0 = arT.segs[0]; cx = s0.cx; cy = s0.cy; R = s0.R; ar = s0.ar; }
    return { pud, gcl, gc, agg, aggX, agMainNm, land, pos, PL, EN, boss, cx, cy, R, ar, arT, frag, deaths, casts, dur: sum.dur, ab: sum.ab || {}, tu: sum.tu || [], syn: !!erS._syn, until: (() => { const u = {}; if (erS._syn) return u; ecS.forEach(c => { u[c[2]] = Math.max(u[c[2]] || 0, c[0] + (c[3] || 0) + 300); }); erS.forEach(r => { u[r[2]] = Math.max(u[r[2]] || 0, r[0] + 300); }); return u; })(), boom: (() => { const u = {}; if (erS._syn) return u; ecS.forEach(c => { if (/폭발|burst|bomb/i.test(c[1])) u[c[2]] = Math.min(u[c[2]] || 1e12, c[0] + (c[3] || 0)); }); erS.forEach(r => { if (/폭발|burst|bomb/i.test(r[1])) u[r[2]] = Math.min(u[r[2]] || 1e12, r[0]); }); return u; })(), ec: ecS, er: erS, wm: sum.wm || [], te: (sum.te || []).map(q => { // 줄: 기록엔 이어진 때만 있음 → 줄 건 쪽의 첫 기술(화염구 등)이 떨어지면 줄도 끝 · 그 기술을 다른 사람이 받았으면(줄 넘김) 맞기 직전에 그 사람에게 이어 줌
      const h = (sum.er || []).find(r => String(r[2]) === String(q[1]) && r[0] > q[0] + 1000 && r[0] < q[0] + 10000 && !/^(공격|attack)$/i.test(r[1] || '') && PL.some(p => String(p.id) === String(r[6])));
      if (!h) return q; const o = q.slice(); o._e = h[0] + 250; o._to = String(h[6]); return o; }), mk: (sum.mk || []).map(q => { const id = String(q[1]), T0 = q[0]; let hit = null; // 징의 뜻 = 그 사람에게 몇 초 안에 날아오는 기술
      for (const c of ecS) { if (c[0] < T0 - 500) continue; if (c[0] > T0 + 9000) break; if (String(c[7] || '') === id && c[3]) { hit = { t: c[0] + c[3], n: c[1] }; break; } }
      const mkSet = new Set((sum.mk || []).filter(o => Math.abs(o[0] - T0) < 1500).map(o => String(o[1])));
      // 징 안 받은 사람도 같이 맞은 기술(전체 공격·장판)은 징의 뜻이 아님
      if (!hit) for (const r of erS) { if (r[0] <= T0) continue; if (r[0] > T0 + 9000) break; if (String(r[6] || '') !== id) continue; if (erS.some(o => o[1] === r[1] && Math.abs(o[0] - r[0]) < 300 && o[6] && !mkSet.has(String(o[6])))) continue; if (ecS.some(c => c[1] === r[1] && !c[7] && c[3] && Math.abs(c[0] + c[3] - r[0]) < 1500)) continue; hit = { t: r[0], n: r[1] }; break; }
      return [q[0], q[1], q[2], hit]; }), mx: (() => { // 기믹 실수: 회초리 분석과 같은 기준 (혼자·둘이만 맞은 공격 + 취약 디버프 · 탱커·지정 기믹·평타 제외)
      const out = [], FORCED = /화강암 감옥|岩の牢獄|granite gaol|rock throw|감옥|징표|표식|사슬|선고|낙인/i, VUL = /(받는\s*피해(량)?\s*증가|주는\s*피해(량)?\s*감소|Vulnerability Up|Damage Down)/i;
      const role = new Map(PL.map(p => [String(p.id), p._role])), pid = new Set(PL.map(p => String(p.id)));
      if (!erS._syn && PL.length >= 4) { const N = new Map(), C = new Map(); // 기술별: 파티가 맞은 총 횟수 · 사람별 횟수
        erS.forEach(r => { const id = String(r[6] || ''); if (!pid.has(id)) return; N.set(r[1], (N.get(r[1]) || 0) + 1); const k = r[1] + '|' + id; C.set(k, (C.get(k) || 0) + 1); });
        erS.forEach(r => { const id = String(r[6] || ''); if (!pid.has(id) || /^(공격|attack)$/i.test(r[1] || '') || FORCED.test(r[1] || '')) return;
          // 기술 성격표(mech-rules.js) 판정을 그대로 씀 — 과외·파티 피드백과 같은 기준 ('miss'만 실수 · 확인 필요는 표시 안 함)
          const v = window.JAM_MECH ? JAM_MECH.hitV(sum, r[1], id, r[0]) : null;
          if (v != null && v !== 'miss') return;
          if (v == null && (role.get(id) === 'T' || N.get(r[1]) > C.get(r[1] + '|' + id) + 1)) return; // 판정 기록이 없으면 예전 기준: 다른 사람도 맞은 기술 = 원래 맞는 것
          if ((sum.mk || []).some(q => String(q[1]) === id && q[0] <= r[0] && r[0] - q[0] < 9000)) return; // 징 받은 사람에게 오는 기술
          if (ecS.some(c => c[1] === r[1] && String(c[7] || '') === id && Math.abs(c[0] + (c[3] || 0) - r[0]) < 1500)) return; // 그 사람을 찍어서 쏜 기술
          out.push({ t: r[0], id, n: r[1] }); }); }
      PL.forEach(p => (p.dbf || []).forEach(d => { if (VUL.test(d.n || '')) (d.b || []).forEach(q => out.push({ t: q[0], id: String(p.id), n: d.n, db: 1 })); }));
      out.sort((a, b) => a.t - b.t); return out.filter((m, k) => !out.some((o, j) => j < k && o.id === m.id && m.t - o.t < 1500)); })(), real: !!(ecS.length || erS.length) };
  }
  // 1초 간격(빈 곳 있음) 기록을 시간으로 보간
  // 지금 걸린 디버프(회복·보호 효과처럼 잘못 들어온 것은 뺌): 이름 + 남은 초 · 최대 3개
  const DBX = /^(빛의 속삭임|요정의 광휘|수호의 빛|생명의 회복|재생|은총|활력|치유의 빛)$/;
  // 디버프 원래 지속 시간(초) — 기록에는 걸린 때 · 풀린 때만 있어서, 일찍 풀린(상쇄 · 죽음 · 다른 기믹으로 바뀜) 디버프도
  //   게임처럼 「원래 길이에서 줄어드는 초」로 보여 줌. 존마다 전투 기록에서 잰 값(tools: 기록 폴더의 풀린 길이 중 가장 긴 무더기).
  //   표에 없거나 원래 길이보다 길게 이어진 것(다시 걸림)은 예전처럼 풀릴 때까지 남은 초.
  const DBF_NAT = {"진 비스마르크 토벌전":{"715":3,"315":21,"317":20},"극 라무 토벌전":{"516":6,"227":13,"315":21,"2702":30,"317":20},"진 리바이어선 토벌전":{"315":21},"진 라무 토벌전":{"66":6,"315":21},"극 타이탄 토벌전":{"126":63},"극 리바이어선 토벌전":{"432":60,"315":21,"431":11,"433":15,"317":20},"귀신 주르반 토벌전":{"667":15,"1150":7,"625":5,"1143":32,"1144":32},"구브라 환상도서관":{"911":10,"430":15,"202":21},"진 시바 토벌전":{"487":7,"315":21},"스사노오 토벌전":{"898":20,"315":21,"317":20,"1271":12,"624":11},"투신 오딘 토벌전":{"273":19,"561":10},"극왕 모그루 모그 XII세 토벌전":{"472":60,"471":60,"402":11,"473":9,"315":21,"317":20},"차원의 틈 오메가: 델타편 (2)":{"315":21,"610":12},"차원의 틈 오메가: 델타편 (3)":{"1254":3,"1257":3,"439":10},"차원의 틈 오메가: 델타편 (4)":{"960":3,"202":50,"216":9,"3480":3},"대미궁 바하무트: 침공편 (4)":{"458":12,"2702":30,"315":21,"317":20,"216":30,"462":7,"14":5,"465":25,"466":5,"464":8,"1917":33},"진 라바나 토벌전":{"770":13,"317":20,"315":21},"도름 키마이라 토벌전":{"315":21},"극 비스마르크 토벌전":{"715":3},"차원의 틈 오메가: 시그마편(영웅) (4)":{"149":4},"차원의 틈 오메가: 알파편(영웅) (3)":{"11":7},"차원의 틈 오메가: 알파편(영웅) (4)":{"202":60,"1016":30,"697":30,"695":3,"1138":5},"극 이프리트 토벌전":{"317":20,"202":4,"376":20,"315":21}};
  const dLeft = (d, q, t) => { const n = ((DBF_NAT[CURZ] || {})[d.id] || 0) * 1000; return Math.max(0, Math.ceil(((n && q[1] - q[0] <= n + 1500) ? q[0] + n - t : q[1] - t) / 1000)); };
  function dbNow(p, t) { const o = []; (p.dbf || []).forEach(d => { if (DBX.test(d.n || '')) return; const q = (d.b || []).find(z => z[0] <= t && t <= z[1]); if (q) o.push({ n: d.n, r: dLeft(d, q, t) }); }); return o.slice(0, 3); }
  function at(arr, t) {
    const s = t / 1000; let lo = 0, hi = arr.length - 1;
    if (s <= arr[0][0]) return arr[0]; if (s >= arr[hi][0]) return arr[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m][0] <= s) lo = m; else hi = m; }
    const a = arr[lo], b = arr[hi], u = (s - a[0]) / Math.max(1e-6, b[0] - a[0]);
    if (b[0] - a[0] > 6) return a; // 오래 기록이 없으면 그 자리에 있던 걸로
    // 앞뒤 점까지 써서 곡선으로 이어 줌 (꺾이는 느낌 없이)
    const p0 = lo > 0 && a[0] - arr[lo - 1][0] <= 3 ? arr[lo - 1] : a, p3 = hi < arr.length - 1 && arr[hi + 1][0] - b[0] <= 3 ? arr[hi + 1] : b;
    const cr = k => { const u2 = u * u, u3 = u2 * u; return 0.5 * ((2 * a[k]) + (-p0[k] + b[k]) * u + (2 * p0[k] - 5 * a[k] + 4 * b[k] - p3[k]) * u2 + (-p0[k] + 3 * a[k] - 3 * b[k] + p3[k]) * u3); };
    // 방향: 짧은 쪽으로 돌기
    let h = b[3]; if (a[3] != null && b[3] != null) { let d = b[3] - a[3]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; h = a[3] + d * u; }
    return [s, cr(1), cr(2), h, a[4] != null && b[4] != null ? a[4] + (b[4] - a[4]) * u : (b[4] != null ? b[4] : a[4])];
  }
  // 공략 카드의 역할 위치 (노트 좌표: 반지름 100, 북쪽 = -y)
  function ghostOf(zone, castName) {
    const L = window.JamNoteLink; if (!L || !castName) return null;
    const r = L.raidOf(zone); if (!r) return null;
    const f = L.cardOf(r, castName); if (!f || !f.card || !f.card.d) return null;
    const roles = {}, zones = [], pt = v => (Array.isArray(v) && v.pol ? P(v[0], v[1]) : v);
    f.card.d.forEach(o => {
      if (!o) return;
      // 추천 자리(역할별 점선 원)는 사용자 요청으로 전부 끔 — roles는 항상 비워 둠
      else if (o.z && (o.xy || o.at || o.z === 'band')) zones.push(Object.assign({}, o, { c: o.z === 'band' ? null : (o.xy ? pt(o.xy) : P(o.at[0], o.at[1])), a: o.a && pt(o.a), b: o.z === 'band' ? pt(o.b) : o.b }));
    });
    return zones.length ? { title: f.title, roles, zones } : null;
  }

  function mount(el, sum, opt) {
    // 게임 데이터(장판 모양)가 아직 없는 기술이 있으면 받아 온 뒤 같은 시점에서 다시 그림
    let off = null, curT = (opt || {}).t0 || 0;
    const ids = [].concat((sum.ec || []).map(c => c[8]), (sum.er || []).map(r => r[8]), ...(sum.players || []).map(p => (p.th || []).map(h => h[1]))).filter(x => x != null && x !== '');
    const o2 = Object.assign({}, opt || {}, { onTime: tt => { curT = tt; if (opt && opt.onTime) opt.onTime(tt); } });
    off = mount0(el, sum, o2);
    geoLoad(ids, () => { if (!el.isConnected) return; if (off) off(); off = mount0(el, sum, Object.assign({}, o2, { t0: curT })); });
    return () => { if (off) off(); };
  }
  function mount0(el, sum, opt) {
    opt = opt || {};
    if (!cssOn) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); cssOn = true; }
    CURZ = opt.zone || (sum.zone && sum.zone.name) || ''; DON.clear();
    const D = prep(sum, CURZ);
    if (!D) { el.innerHTML = '<p class="empty">이 기록에는 위치 정보가 없어서 리플레이를 못 함. 위치 기록을 시작한 뒤(ACT 실시간) 한 전투부터 볼 수 있음.</p>'; return () => {}; }
    // 사망 원인(분석 결과가 있으면)
    const CZ = opt.causes || [];
    D.deaths.forEach(d => { const c = CZ.find(x => (x.id === d.id || x.name === d.name) && Math.abs(x.t - d.t) < 2500); if (c) { d.why = c.why; if (c.sk) d.by = c.sk; } });
    let skStop = false, stopAtSkill = false, stopAtMist = (() => { try { return localStorage.getItem('jamkeon.rp.mx') !== '0'; } catch (e) { return true; } })(), mxNow = null, boost = false, spDown = 0, spWas = false, spTimer = 0;
    let t = Math.min(opt.t0 || 0, D.dur), play = false, speed = 2, ghost = false, zonesOn = true, stopAtDeath = true, last = 0, raf = 0, holdUntil = 0, lastSide = -1, evKey = '', focus = opt.focus != null ? String(opt.focus) : null, namesOn = true, castsOn = false, light = false;
    try { light = localStorage.getItem('jamkeon.rp.light') === '1'; } catch (e) { }
    // 타임라인: 보스 기술을 종류별 줄로 (막대 길이 = 시전 시간)
    const TLC = (() => { const out = []; if (D.ec.length) { for (const c of D.ec) { if (/^unknown_/.test(c[1] || '')) continue; const o = out.find(x => x.n === c[1] && c[0] - x.s < 1500); if (o) continue; out.push({ n: c[1], s: c[0], d: c[3] || 1200 }); } } else D.casts.forEach(c => out.push({ n: c.n, s: c.t, d: c.e ? Math.max(600, c.e - c.t) : 1200 })); return out; })();
    const TLN = (() => { const cnt = new Map(); TLC.forEach(c => cnt.set(c.n, (cnt.get(c.n) || 0) + 1)); let ns = [...cnt.keys()]; if (ns.length > 7) { const keep = new Set([...cnt].sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0])); TLC.forEach(c => { if (!keep.has(c.n)) c.g = '기타'; }); ns = ns.filter(n => keep.has(n)).concat(['기타']); } return ns; })();
    let tlOpen = false; // 보스 기술 줄: 열 때마다 접힌 채로 시작 (펼치기를 눌러야 보임)
    const TLCOL = ['#ff8a3d', '#e5484d', '#f5b041', '#9b8cff', '#ff5fa2', '#3fb8e8', '#5cc98a', '#a3a0b5'];
    const pct = v => (v / D.dur * 100).toFixed(3) + '%';
    const dGroups = []; D.deaths.forEach(d => { const g = dGroups.find(g2 => Math.abs(g2.t - d.t) < 2500); if (g) g.a.push(d); else dGroups.push({ t: d.t, a: [d] }); });
    el.innerHTML = `<div class="jrp${light ? ' lt' : ''}"><div><div class="stage"><div class="mbh" hidden><b></b><em></em><i><u></u></i></div><canvas></canvas><div class="cast" style="opacity:0"></div><div class="dban" style="opacity:0"></div><div class="tip" hidden></div><canvas class="ink"></canvas>
        <div class="stl"><div class="seg"><button type="button" class="s2d" aria-pressed="true">2D</button><button type="button" class="b3d" aria-pressed="false" title="같은 전투를 3D로 (마우스로 돌리기·휠로 확대)">3D</button></div><button type="button" class="ib fsb" title="전체보기"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg></button><button type="button" class="ib opb" title="보기 설정"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg></button>
          <div class="opt" hidden><h5>보기 설정</h5><label><span>바닥 기믹</span><input type="checkbox" class="zn" checked></label><label><span>이름</span><input type="checkbox" class="nm" checked></label><label><span>누른 기술</span><input type="checkbox" class="cs"></label><label><span>하얀 배경</span><input type="checkbox" class="lg"${light ? ' checked' : ''}></label><h5>자동 멈춤 <small class="oph">스페이스로 이어서 재생</small></h5><label><span>사망 때 잠깐</span><input type="checkbox" class="sd" checked></label><label><span>보스 기술마다</span><input type="checkbox" class="sk"></label><label><span>기믹 실수마다</span><input type="checkbox" class="mxs"${stopAtMist ? ' checked' : ''}></label></div></div></div>
      <div class="ctl"><div class="pc"><div class="pr1"><button type="button" class="pp" title="재생/멈춤 (스페이스 · 꾹 누르면 2배)">▶</button><span class="tm"></span></div><div class="sps">${[0.5, 1, 2, 4, 8].map(v => `<button type="button" class="sp" data-v="${v}" aria-pressed="${v === speed}">${v}×</button>`).join('')}</div><div class="kh">스페이스 = 재생 · 꾹 = 2배</div></div>
        <div class="tlw${tlOpen ? '' : ' tlc'}"><div class="tll"><span class="tlt" title="보스 기술 줄 펼치기/접기">${tlOpen ? '▾ 보스 기술 접기' : `▸ 보스 기술 ${TLN.length}개 펼치기`}</span>${TLN.map((n, k) => `<span class="bl" style="color:${TLCOL[k % TLCOL.length]}">${esc(LB(n))}</span>`).join('')}${D.deaths.length ? '<span class="dl">사망</span>' : ''}${D.mx.length ? '<span class="dl" style="color:#ff4d5e">기믹 실수</span>' : ''}</div>
          <div class="trk"><div class="ln tlt" title="보스 기술 줄 펼치기/접기"><em class="tlm">${tlOpen ? '▾ 보스 기술 접기' : `▸ 보스 기술 ${TLN.length}개 펼치기`}</em></div>${TLN.map((n, k) => `<div class="ln bl">${TLC.filter(c => (c.g || c.n) === n).map(c => `<i class="cb2" data-t="${c.s}" style="left:${pct(c.s)};width:max(4px,${pct(c.d)});background:${TLCOL[k % TLCOL.length]}" title="${mmss(c.s)} ${esc(LB(c.n))} · 시전 ${(c.d / 1000).toFixed(1)}초"></i>`).join('')}</div>`).join('')}
            ${D.deaths.length ? `<div class="ln dln">${dGroups.map(g => `<b class="dm" data-t="${g.t}" style="left:${pct(g.t)}" title="${g.a.map(d => `${mmss(d.t)} ${esc(d.name)} 사망 · ${esc(LB(d.why || d.by || ''))}`).join('\n')}">${'💀'.repeat(Math.min(4, g.a.length))}</b>`).join('')}</div>` : ''}
            ${D.mx.length ? `<div class="ln dln mxl">${D.mx.map(m => `<b class="dm mxm" data-t="${m.t}" style="left:${pct(m.t)}" title="${mmss(m.t)} ${esc((D.PL.find(p => String(p.id) === m.id) || {}).name || '')} 기믹 실수 · ${esc(LB(m.n))}">⚠</b>`).join('')}</div>` : ''}
            <div class="ru">${Array.from({ length: Math.floor(D.dur / 30000) + 1 }, (_, k) => `<span style="left:${pct(k * 30000)}">${mmss(k * 30000)}</span>`).join('')}</div>
            <div class="phd"></div><input type="range" min="0" max="${D.dur}" step="100" value="${t}" aria-label="시간"></div></div></div></div>
      <div class="side"><div class="hud">${D.syn ? `<div class="oldw"><b>⚠ 이 판은 예전 해석기로 저장돼서 보스 장판 예고·대상 징·폭탄 순서 기록이 없음</b><span>지금 보이는 장판은 「누가 맞았는지」로 거꾸로 짐작한 것뿐 (맞은 사람이 없으면 안 보임). 그 날 ACT 로그 파일로 다시 읽히면 실제 예고 장판·징·폭탄 순서가 다 나옴.</span><button type="button" class="oldre">📂 로그 파일 골라 이 판 다시 해석</button></div>` : ''}<div class="bh" hidden><span class="bn"></span><span class="bg"></span><span class="bp"></span><i><u></u></i></div></div>
        <div class="nowc nx"></div>
        <div class="rpl rc"><h4><span>파티</span><button type="button" class="rcb" title="파티창 접기/펴기">펴기 ›</button><span class="hph">HP</span></h4>${D.PL.map(p => `<div class="p" data-id="${p.id}" style="--rc:${RC[p._role]}"><i>${esc(JOBK[p.job] || '?')}</i><img class="ji" alt="" src="./assets/jobs/${esc(p.job)}.png" onerror="this.remove()"><span class="pn2">${esc(p.name)}${p._slot ? ` <small>${p._slot}</small>` : ''}</span><span class="hp"><u></u></span><em class="st"></em><span class="bf"></span></div>`).join('')}</div><div class="ev"></div><p class="ghostnote"></p></div></div>`;
    const phEl = el.querySelector('.phd'), cv = el.querySelector('canvas'), ctx0 = cv.getContext('2d'), castEl = el.querySelector('.cast'), banEl = el.querySelector('.dban'), rng = el.querySelector('input[type=range]'), tmEl = el.querySelector('.tm'), evEl = el.querySelector('.ev'), nxEl = el.querySelector('.nx'), gnEl = el.querySelector('.ghostnote');
    { const tw = el.querySelector('.tlw'), tt = el.querySelectorAll('.tll .tlt,.tlm'); el.querySelectorAll('.tlt').forEach(b => b.addEventListener('click', () => { tlOpen = !tlOpen; tw.classList.toggle('tlc', !tlOpen); tt.forEach(x => { x.textContent = tlOpen ? '▾ 보스 기술 접기' : `▸ 보스 기술 ${TLN.length}개 펼치기`; }); try { localStorage.setItem('jamkeon.rp.tl', tlOpen ? '1' : '0'); } catch (e) {} })); }
    const rows = new Map([...el.querySelectorAll('.rpl .p')].map(r => [r.dataset.id, { r, u: r.querySelector('u'), st: r.querySelector('.st'), bf: r.querySelector('.bf'), bfk: '', stk: '', dead: null, hp: -1 }]));
    // 아이콘 설명(한섭 게임 데이터 설명문)은 다시보기를 열 때 한 번만 불러옴
    if (!window.JAM_DESC_S && !document.querySelector('script[data-kodesc]')) { const sc = document.createElement('script'); sc.src = './ko-desc.js?v=20261207a'; sc.dataset.kodesc = '1'; document.head.appendChild(sc); }
    const ICO = (id, st) => window.JamIcon ? window.JamIcon(id, st) : null;
    const IMGC = new Map(); const imgOf = id => { if (IMGC.has(id)) { const im = IMGC.get(id); return im.complete && im.naturalWidth ? im : null; } const u = ICO(id); const im = new Image(); IMGC.set(id, im); if (u) { im.crossOrigin = 'anonymous'; im.onerror = () => { const a = window.JamIconAlt && JamIconAlt(u); if (a && !im._f) { im._f = 1; im.src = a; } }; im.src = u; } return null; };
    // 버프·기술 아이콘에 마우스: 이름 + 효과
    const bft = document.createElement('div'); bft.className = 'bft'; bft.hidden = true; el.querySelector('.jrp').appendChild(bft);
    el.addEventListener('mouseover', e => { const ic = e.target.closest && e.target.closest('[data-st],[data-ac]'); if (!ic) return; const st = ic.dataset.st, ac = ic.dataset.ac, d = st ? (window.JAM_DESC_S || {})[st] : (window.JAM_DESC_A || {})[ac];
      bft.innerHTML = `<b>${esc(ic.dataset.n || '')}</b>${ic.dataset.k ? ` <span class="s">${esc(ic.dataset.k)}</span>` : ''}${ic.dataset.r ? `<br><span class="k">${esc(ic.dataset.r)}</span>` : ''}<br>${d ? esc((x => x.length > 60 ? x.slice(0, 58).replace(/\s\S*$/, '') + '…' : x)(String(d).replace(/[A-F0-9]{6,}.*$/, '').replace(/\s+/g, ' ').trim().split(/(?<=[.다요])\s/)[0])) : '<span class="s">설명 불러오는 중…</span>'}`;
      bft.hidden = false; const r = ic.getBoundingClientRect(), jr = el.querySelector('.jrp').getBoundingClientRect(); const w = bft.offsetWidth; bft.style.left = Math.max(4, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; bft.style.top = (r.bottom + 6) + 'px'; });
    el.addEventListener('mouseout', e => { if (e.target.closest && e.target.closest('[data-st],[data-ac]')) bft.hidden = true; });
    const ppB = el.querySelector('.pp'), tipEl = el.querySelector('.tip'), jrp = el.querySelector('.jrp');
    const mbhEl = el.querySelector('.mbh'), bhEl = el.querySelector('.bh'), bnEl = el.querySelector('.bn'), bgEl = el.querySelector('.bg'), bpEl = el.querySelector('.bp'), buEl = el.querySelector('.bh u'), cbEl = el.querySelector('.cb');
    let cbKey = null;
    let SHK = 0, castsNow = [], bossXY = null, jailNow = new Map(), SC = { z: [], en: [], pl: [], wm: [], te: [], rush: [] }, v3 = null;
    const setCasts = B => { castsNow = (B || []).filter(c => !/^unknown_/.test(c.n || '')); };
    // 감옥: 게임이 감옥을 미리 빈 자리에 만들어 두었다가 갇힌 사람 자리로 옮김 → 사람이 들어 있는 순간부터 그 자리에 고정해서 보여 줌
    function gaolInfo(e) {
      const P = D.pos[e.id], last = P[P.length - 1];
      let end = last[0] * 1000 + 800; for (const q of P) if (q[4] === 0) { end = q[0] * 1000; break; }
      for (const q of P) { const tt = q[0] * 1000; if (q[4] === 0) break;
        const who = D.PL.map(p => { const b = at(D.pos[p.id], tt); return [p, Math.hypot(b[1] - q[1], b[2] - q[2])]; }).filter(z => z[1] < 2.5).sort((a2, b2) => a2[1] - b2[1])[0];
        if (who) return { pin: [q[1], q[2]], pid: who[0].id, t0: tt - 300, t1: end }; }
      return { pin: [median(P.map(q => q[1])), median(P.map(q => q[2]))], pid: null, t0: P[0][0] * 1000, t1: end };
    }
    // 이름은 「감옥」이어도 걸어다니는 큰 놈(극 타이탄 중반 쫄 두 마리 = 감옥 간수)은 감옥이 아니라 쫄로 그림
    const gSpan = e => { if (e._gs == null) { const P = (D.pos[e.id] || []).filter(q => q[4] !== 0); e._gs = P.length ? Math.max(Math.max(...P.map(q => q[1])) - Math.min(...P.map(q => q[1])), Math.max(...P.map(q => q[2])) - Math.min(...P.map(q => q[2]))) : 0; } return e._gs; };
    const isGdr = e => /감옥|牢獄|gaol/i.test(e.name || '') && gSpan(e) > 1.5;
    // 때릴 수 없지만 판 밖에서 기믹을 쓰는 이름 있는 개체(침공편 4 바깥 용 셋 등)는 몸을 그림
    const SHOWN = /^(화염뿔|얼음발톱|번개날개|firehorn|iceclaw|thunderwing)$/i, isShown = e => SHOWN.test(String(e.name || '').trim());
    // 벽 밖 용(화염뿔·얼음발톱·번개날개)은 기술 쓸 때만 위치가 찍혀 20초 넘게 비기도 함 → 다음 같은 용이 새로 나올 때(자리 바뀜)까지, 없으면 전투 끝까지 그 자리에
    const shownEnd = e => e._se || (e._se = (() => { const P = D.pos[e.id], t0 = P[P.length - 1][0]; let nx = Infinity; D.EN.forEach(o => { if (o === e || String(o.name || '').trim() !== String(e.name || '').trim()) return; const Q = D.pos[o.id]; if (Q && Q.length && Q[0][0] > P[0][0] + 1 && Q[0][0] < nx) nx = Q[0][0]; }); return (nx < Infinity ? Math.max(t0, nx - 0.5) : Math.max(t0 + 1.5, (D.dur || 0) / 1000)) * 1000; })());
    const isGaolE = e => /감옥|牢獄|gaol/i.test(e.name || '') && !isGdr(e);
    const TH = () => light ? { bg: '#f4f3f8', a0: '#ffffff', a1: '#e8e6ef', ring: 'rgba(60,55,85,.6)', grid: 'rgba(60,55,85,.13)', cmp: 'rgba(60,55,85,.85)' } : { bg: '#17161f', a0: '#3a3848', a1: '#2a2936', ring: 'rgba(210,205,235,.55)', grid: 'rgba(210,205,235,.13)', cmp: 'rgba(230,226,245,.75)' };
    el.querySelector('.lg').addEventListener('change', e => { light = e.target.checked; jrp.classList.toggle('lt', light); if (v3 && v3.setTheme) v3.setTheme(light); try { localStorage.setItem('jamkeon.rp.light', light ? '1' : '0'); } catch (e2) { } draw(true); });
    const fsB = el.querySelector('.fsb');
    { const rb = el.querySelector('.rcb'), rp = el.querySelector('.rpl'); rb.addEventListener('click', () => { rp.classList.toggle('rc'); rb.textContent = rp.classList.contains('rc') ? '펴기 ›' : '‹ 접기'; setTimeout(() => rb.blur(), 0); }); }
    // 전체보기: 마우스를 안 움직이면 떠 있는 카드들이 흐려짐
    // 회초리 전투 화면: 재생바는 평소 아래로 숨김 · 마우스를 아래쪽으로 내리면(또는 재생바에 올리면) 올라옴
    if (jrp.closest('.jf')) { const box = jrp.firstElementChild, ctl = jrp.querySelector('.ctl'); jrp.classList.add('ctlh'); let hT = 0;
      const on = v => { clearTimeout(hT); if (v) { jrp.style.setProperty('--ctlh', ctl.offsetHeight + 'px'); jrp.classList.add('ctlon'); } else hT = setTimeout(() => { if (!ctl.matches(':hover')) jrp.classList.remove('ctlon'); }, 700); };
      box.addEventListener('mousemove', e => { const r = box.getBoundingClientRect(); on(e.clientY > r.bottom - Math.max(110, ctl.offsetHeight + 30)); });
      box.addEventListener('mouseleave', () => on(false)); ctl.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) on(true); }); // 키보드로 들어올 때만 (눌러서 생긴 포커스로는 안 열려 있게)
      on(true); on(false); }
    { let idT = 0; const wake = () => { jrp.classList.remove('idle'); clearTimeout(idT); idT = setTimeout(() => { if (jrp.classList.contains('fsm')) jrp.classList.add('idle'); }, 2500); }; jrp.addEventListener('mousemove', wake); jrp.addEventListener('pointerdown', wake); }
    { const ob = el.querySelector('.oldre'); if (ob) { const fi = () => document.querySelector('.af-re input[type=file]'); ob.addEventListener('click', () => { const f = fi(); if (isFs()) fsB.click(); if (f) f.click(); else alert('전투 화면 맨 아래 「🔁 이 판만 다시 해석」에서 그 날 ACT 로그 파일을 골라 주세요.'); }); } }
    // 3D 보기: 같은 장면 데이터(SC)를 replay3d.js 로 넘김
    const b3 = el.querySelector('.b3d');
    const s2 = el.querySelector('.s2d'); const off3 = () => { tipEl.hidden = true; if (v3) { try { v3.dispose(); } catch (e) {} v3 = null; } const d = el.querySelector('.v3d'); if (d) d.remove(); b3.setAttribute('aria-pressed', 'false'); s2.setAttribute('aria-pressed', 'true'); };
    s2.addEventListener('click', () => { if (v3 || el.querySelector('.v3d')) { off3(); draw(true); } });
    b3.addEventListener('click', () => {
      if (v3 || el.querySelector('.v3d')) return;
      if (!window.JamReplay3D) { alert('3D 보기를 불러오지 못함. 새로고침(Ctrl+F5) 후 다시 해 주세요.'); return; }
      const d = document.createElement('div'); d.className = 'v3d'; el.querySelector('.stage').appendChild(d);
      b3.setAttribute('aria-pressed', 'true'); s2.setAttribute('aria-pressed', 'false');
      window.JamReplay3D.mount(d, { R: D.R, ar: D.ar, arT: D.arT, cx: D.cx, cy: D.cy, light, boss: String((D.boss && D.boss.name) || ''), zone: String(opt.zone || ''), tip: hover3, players: D.PL.map(p => ({ id: String(p.id), name: String(p.name || '').replace(/'$/, ''), role: p._role, slot: p._slot || '', me: !!p.me })) }).then(h => { if (!d.isConnected) { h.dispose(); return; } v3 = h; draw(true); }).catch(e => { d.innerHTML = '<p style="color:#fff;padding:20px">3D 불러오기 실패: ' + esc(e.message || e) + '</p>'; });
    });
    const isFs = () => jrp.classList.contains('fsm');
    // 전체보기: 왼쪽은 판만 크게, 나머지(보스 체력·조작·시간바·사망 바로 가기)는 오른쪽 목록 쪽으로 옮김
    const LC = jrp.firstElementChild, stEl = el.querySelector('.stage'), sideEl = el.querySelector('.side'), rplEl = el.querySelector('.rpl'), evEl0 = el.querySelector('.side .ev');
    let movedEls = null;
    // 전체보기가 아니어도 같은 배치: 왼쪽은 판, 나머지(보스 체력·조작·시간바·사망 바로 가기)는 오른쪽
    const fsOn = () => { if (isFs()) return; jrp.classList.add('fsm'); };
    const fsOff = () => { if (!isFs()) return; jrp.classList.remove('fsm'); if (movedEls) { const hd0 = movedEls.find(c => c.classList.contains('hud')); if (hd0) LC.insertBefore(hd0, stEl); movedEls.filter(c => c !== hd0).forEach(c => LC.appendChild(c)); movedEls = null; } };
    // 전체보기: 판 크기를 (화면 높이 − 위·아래 정보) 와 (가로 − 오른쪽 목록) 중 작은 쪽에 맞춰 한 화면에 다 들어오게
    const fsSize = () => { jrp.style.removeProperty('--sw'); requestAnimationFrame(fit); if (true) return; const L = jrp.firstElementChild, st = el.querySelector('.stage'); let other = 0; [...L.children].forEach(c => { if (c !== st) other += c.offsetHeight + 6; });
      const cs = getComputedStyle(jrp), H = jrp.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - other - 4, W = jrp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 430 - 20; jrp.style.setProperty('--sw', Math.max(240, Math.floor(Math.min(H, W))) + 'px'); };
    window.addEventListener('resize', () => requestAnimationFrame(fsSize));
    const fsSync = () => { fsB.innerHTML = isFs() ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/></svg>' : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>'; fsB.title = isFs() ? '전체보기 끄기' : '전체보기'; };
    // ⚙ 보기 설정: 누르면 펼침, 바깥 누르면 닫힘
    { const ob = el.querySelector('.opb'), op = el.querySelector('.opt'); ob.addEventListener('click', e => { e.stopPropagation(); op.hidden = !op.hidden; ob.setAttribute('aria-pressed', String(!op.hidden)); });
      op.addEventListener('click', e => e.stopPropagation()); document.addEventListener('click', () => { if (!op.hidden) { op.hidden = true; ob.setAttribute('aria-pressed', 'false'); } }); }
    fsB.addEventListener('click', () => {
      if (isFs()) { fsOff(); if (document.fullscreenElement === jrp) document.exitFullscreen().catch(() => { }); fsSync(); fsSize(); return; }
      fsOn(); fsSync(); fsSize(); if (jrp.requestFullscreen) jrp.requestFullscreen().catch(() => { }).then(() => requestAnimationFrame(fsSize));
    });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && isFs()) { fsOff(); fsSync(); } requestAnimationFrame(fsSize); });
    el.addEventListener('keydown', e => { if (e.key === 'Escape' && isFs() && !document.fullscreenElement) { fsOff(); fsSync(); fsSize(); } });
    const HOV = [];
    // 마우스를 올린 장판·적·파티원 설명
    const SHN = sh => sh.k === 'c' ? `원 · 반지름 ${sh.r}m` : sh.k === 'tgt' ? `대상 머리 위 원 · ${sh.r}m` : sh.k === 'line' ? `직선 · 길이 ${Math.round(sh.l)}m · 폭 ${sh.w}m` : sh.k === 'line2' ? `양쪽 직선 · 폭 ${sh.w}m` : sh.k === 'cross' ? `십자 · 폭 ${sh.w}m` : sh.k === 'tri' ? `삼각형 · 꼭짓점까지 ${sh.r}m` : sh.k === 'cone' ? `부채꼴 · ${sh.deg}° · ${Math.round(sh.r)}m` : sh.k === 'donut' ? `도넛 · 안쪽 ${Math.round(sh.ri)}m 안전` : '';
    const nameOfId = id => { const p = D.PL.find(q => String(q.id) === String(id)); return p ? p.name : ''; };
    const cardTxt = n => { const L2 = window.JamNoteLink; if (!L2) return null; const r = L2.raidOf(opt.zone), f = r && L2.cardOf(r, n); if (!f) return null; const tx = h0 => { const d0 = document.createElement('div'); d0.innerHTML = h0 || ''; return d0.textContent; }, ST = (f.card.steps || []).map(tx), nm = String(n || '').trim();
      // 카드 하나에 기술이 여럿 묶이면 그 기술 이름이 나오는 줄을 보여 줌 ([이름] 머리말 > 이름이 들어간 줄 > 첫 줄)
      const pick = ST.find(x => x.includes('[' + nm + ']')) || ST.find(x => nm && x.includes(nm)) || ((f.card.more || []).find(m => m[0] === nm) || [])[1] || ST[0] || ''; const one = String(pick).replace(/<[^>]+>/g, '').replace(/^\s*\[[^\]]+\]\s*/, '').split(/(?<=[.!?。])\s(?![^(]*\))|:\s(?![^(]*\))/)[0].trim(); return { t: f.title, s: one.length > 70 ? one.slice(0, 68) + '…' : one }; };
    const inShape = (h, gx, gy) => { const sh = h.sh, dx = gx - h.x, dy = gy - h.y, fx = Math.sin(h.h || 0), fy = Math.cos(h.h || 0), f = dx * fx + dy * fy, sd = -dx * fy + dy * fx, d = Math.hypot(dx, dy);
      if (sh.k === 'c' || sh.k === 'tgt') return d <= sh.r; if (sh.k === 'donut') return d <= sh.ro && d >= sh.ri;
      if (sh.k === 'line') return f >= 0 && f <= sh.l && Math.abs(sd) <= sh.w / 2; if (sh.k === 'line2') return Math.abs(f) <= sh.l && Math.abs(sd) <= sh.w / 2;
      if (sh.k === 'tri') { const q = sh.r / 2; return f <= q && -0.5 * f + 0.866 * sd <= q && -0.5 * f - 0.866 * sd <= q; }
      if (sh.k === 'cross') return (Math.abs(f) <= sh.l && Math.abs(sd) <= sh.w / 2) || (Math.abs(sd) <= sh.l && Math.abs(f) <= sh.w / 2);
      if (sh.k === 'cone') return (sh.nr && d <= sh.nr) || d <= sh.r && Math.acos(Math.max(-1, Math.min(1, f / (d || 1)))) <= sh.deg * Math.PI / 360; return false; };
    function hover(ev) {
      const rc = cv.getBoundingClientRect(), mx = ev.clientX - rc.left, my = ev.clientY - rc.top, s0 = cw / 2 / (VR * 1.08), gx = (mx - cw / 2) / s0 + D.cx, gy = (my - cw / 2) / s0 + D.cy;
      const sr = stEl.getBoundingClientRect(); showTip(tipHtml(gx, gy, [...HOV].reverse().find(h => h.ent === 1 && Math.hypot(h.sx - mx, h.sy - my) <= h.rad)), mx + rc.left - sr.left, my + rc.top - sr.top, sr.width, sr.height);
    }
    // 3D에서도 같은 설명: 3D 쪽이 바닥 좌표(gx,gy)와 마우스로 짚은 물체(사람/적 id)를 넘겨줌
    function hover3(gx, gy, pick, mx, my, w, h) {
      let ent = pick && pick.k === 'en' ? HOV.find(q => q.ent === 1 && q.id === pick.id) : null;
      if (pick && pick.k === 'pl' && jailNow.has(pick.id)) ent = HOV.find(q => q.ent === 1 && q.id === jailNow.get(pick.id).id) || null; // 3D: 갇힌 사람(철창)을 짚으면 감옥 설명 // 마우스 설명은 기믹(장판·폭탄·감옥)만
      showTip(gx == null && !ent ? '' : tipHtml(gx, gy, ent), mx, my, w, h);
    }
    function showTip(html, mx, my, w, h) {
      if (!html) { tipEl.hidden = true; return; }
      tipEl.innerHTML = html; tipEl.hidden = false; const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
      tipEl.style.left = Math.max(6, Math.min(w - tw - 6, mx + 14)) + 'px'; tipEl.style.top = Math.max(6, Math.min(h - th - 6, my + 14)) + 'px';
    }
    function tipHtml(gx, gy, ent) {
      let html = '';
      if (ent && ent.ent === 3) html = `<b><span style="color:${ent.col || '#ffd23f'}">★</span> 어그로 · ${esc(ent.nm || '보스')}</b><br><span class="s">${ent.sub ? '이 몹 평타를 맞고 있는 사람 · 몹마다 별 색이 다름' : '보스 평타를 맞고 있는 사람 (탱교하면 별이 옮겨 감)'}</span>`;
      else if (ent && ent.ent === 2) { const p = ent.p; html = `<b>${esc(p.name)}</b> <span class="s">${esc(p._slot || '')} · ${esc(p.job || '')}</span><br>${ent.jl ? '<span class="k">🔒 감옥에 갇혀 있음 — 감옥을 부숴야 나옴</span><br>' : ''}${ent.dd ? '쓰러져 있음' : `HP ${Math.round(ent.hp != null ? ent.hp : 100)}%`}<br><span class="s">누르면(오른쪽 목록) 이 사람만 집중 보기</span>`; }
      else if (ent) html = `<b>${esc(ent.bomb ? '바위폭탄' : ent.n)}</b>${ent.boom && ent.boom >= t ? `<br><span class="k">${((ent.boom - t) / 1000).toFixed(1)}초 뒤 터짐</span>` : ''}${ent.bomb ? '<br><span class="s">터지면 주변 원형 피해 — 점선 원 = 폭발 범위</span>' : ent.gaol ? `${ent.pid ? `<br>갇힌 사람 <b>${esc(nameOfId(ent.pid))}</b>` : ''}${ent.hp != null ? ` · 감옥 HP <b>${Math.round(ent.hp)}%</b>` : ''}<br><span class="s">감옥을 부숴야 나옴 — 딜러가 빨리 쳐서 꺼내 주기</span>` : `${ent.hp != null ? `<br>HP <b>${Math.round(ent.hp)}%</b>` : ''}${ent.gdr ? '<br><span class="s">중반에 두 마리 나오는 쫄 — 탱커가 하나씩 잡아서 보스와 떨어뜨려 놓고, 딜러가 빨리 잡기. 놔두면 산사태(직선 넉백)를 씀</span>' : ''}`}`;
      else { const zs = HOV.filter(h => h.sh && inShape(h, gx, gy)), seen = new Set(), parts = [];
        zs.reverse().forEach(h => { if (seen.has(h.n)) return; seen.add(h.n); const c2 = cardTxt(h.n), tg = h.tg ? nameOfId(h.tg) : '';
          parts.push(`<b>${esc(LB(h.n))}</b> <span class="s">${esc(h.prox ? '가까울수록 아픔 · 멀리 갈수록 피해 줄어듦' : SHN(h.sh))}</span><br>${h.kind === 'hit' ? `<span class="k">방금 터짐</span>${h.syn ? ' <span class="s">(맞은 기록으로 추정한 자리)</span>' : ''}` : `<span class="k">${((h.end - t) / 1000).toFixed(1)}초 뒤 터짐</span>${h.later ? ' <span class="s">(먼저 터지는 것 다음 차례)</span>' : ''}`}${tg ? ` · 대상 <b>${esc(tg)}</b>` : ''}${c2 && c2.s ? `<br><span class="s">📖 ${esc(c2.s)}</span>` : ''}`); });
        html = parts.slice(0, 3).join('<hr style="border:0;border-top:1px solid rgba(255,255,255,.12);margin:6px 0">'); }
      return html;
    }
    cv.addEventListener('mousemove', hover); cv.addEventListener('mouseleave', () => { tipEl.hidden = true; });
    let cw = 0; // 판 크기는 바뀔 때만 잼 (매 프레임 재면 버벅임)
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cw = r.width; cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(true); };
    const toS = (x, y) => { const s = cw / 2 / (VR * 1.08); return [cw / 2 + (x - D.cx) * s, cw / 2 + (y - D.cy) * s]; };
    const noteS = q => { const s = cw / 2 / 108; return [cw / 2 + q[0] * s, cw / 2 + q[1] * s]; }; // 노트 반지름 100 = 판 반지름
    const nS = cw0 => cw0 / 2 / 108;
    let ghostCache = { k: null, g: null }; const ansG = opt.ans && opt.ans.n ? ghostOf(opt.zone, opt.ans.n) : null;
    function curCast() { let c = null; for (const x of D.casts) { if (x.t <= t) c = x; else break; } return c; }
    // 공략 카드의 장판(반투명 빨강 / 안전 = 초록)
    function drawZones(g, fade) {
      const k = nS(cw);
      g.zones.forEach(z => {
        const safe = /buf|safe|ok/.test(String(z.k || '')); ctx.globalAlpha = .22 * fade; ctx.fillStyle = safe ? '#2e9e55' : '#e5484d'; ctx.strokeStyle = safe ? '#2e9e55' : '#e5484d'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (z.z === 'c' && z.c) { const [x, y] = noteS(z.c); ctx.arc(x, y, (z.r || 10) * k, 0, Math.PI * 2); }
        else if (z.z === 'donut' && z.c) { const [x, y] = noteS(z.c); ctx.moveTo(x + (z.r2 || 100) * k, y); ctx.arc(x, y, (z.r2 || 100) * k, 0, Math.PI * 2); ctx.moveTo(x + (z.r1 || 0) * k, y); ctx.arc(x, y, (z.r1 || 0) * k, 0, Math.PI * 2, true); }
        else if (z.z === 'cone' && z.c) { const [x, y] = noteS(z.c), w = (z.w || 90) * Math.PI / 180, d = ((z.dir || 0) - 90) * Math.PI / 180; ctx.moveTo(x, y); ctx.arc(x, y, (z.len || 100) * k, d - w / 2, d + w / 2); ctx.closePath(); }
        else if (z.z === 'band' && z.a && z.b) { const [ax, ay] = noteS(z.a), [bx, by] = noteS(z.b), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * (z.w || 10) * k / 2, ny = (bx - ax) / L * (z.w || 10) * k / 2; ctx.moveTo(ax + nx, ay + ny); ctx.lineTo(bx + nx, by + ny); ctx.lineTo(bx - nx, by - ny); ctx.lineTo(ax - nx, ay - ny); ctx.closePath(); }
        else return;
        ctx.fill('evenodd'); ctx.globalAlpha = .5 * fade; ctx.stroke(); ctx.globalAlpha = 1;
      });
    }
    // 실제 시전: 바닥 징(시전 중엔 점점 진하게, 터지는 순간 번쩍) + 시전바 목록
    const posAt2 = (id, tt) => { const P = id && D.pos[id]; if (!P || !P.length) return null; const a = at(P, tt); return [a[1], a[2], a[3]]; };
    function shapePath(sh, x, y, h) {
      const k = cw / 2 / (VR * 1.08), [sx, sy] = toS(x, y), fx = Math.sin(h), fy = Math.cos(h); // 게임 방향 0 = 남쪽
      ctx.beginPath();
      if (sh.k === 'c' || sh.k === 'tgt') ctx.arc(sx, sy, sh.r * k, 0, Math.PI * 2);
      else if (sh.k === 'donut') { ctx.moveTo(sx + sh.ro * k, sy); ctx.arc(sx, sy, sh.ro * k, 0, Math.PI * 2); ctx.moveTo(sx + sh.ri * k, sy); ctx.arc(sx, sy, sh.ri * k, 0, Math.PI * 2, true); }
      else if (sh.k === 'line') { const px = -fy * sh.w / 2 * k, py = fx * sh.w / 2 * k, ex = sx + fx * sh.l * k, ey = sy + fy * sh.l * k; ctx.moveTo(sx + px, sy + py); ctx.lineTo(ex + px, ey + py); ctx.lineTo(ex - px, ey - py); ctx.lineTo(sx - px, sy - py); ctx.closePath(); }
      else if (sh.k === 'tri') { const R = sh.r * k, d = Math.atan2(fy, fx) + Math.PI; [0, 1, 2].forEach(i => { const a = d + i * Math.PI * 2 / 3; (i ? ctx.lineTo : ctx.moveTo).call(ctx, sx + Math.cos(a) * R, sy + Math.sin(a) * R); }); ctx.closePath(); }
      else if (sh.k === 'cone') { const d = Math.atan2(fy, fx), w = sh.deg * Math.PI / 360; ctx.moveTo(sx, sy); ctx.arc(sx, sy, sh.r * k, d - w, d + w); ctx.closePath(); }
      else if (sh.k === 'line2' || sh.k === 'cross') { const seg = (ax, ay) => { const px = -ay * sh.w / 2 * k, py = ax * sh.w / 2 * k, ex = ax * sh.l * k, ey = ay * sh.l * k; ctx.moveTo(sx - ex + px, sy - ey + py); ctx.lineTo(sx + ex + px, sy + ey + py); ctx.lineTo(sx + ex - px, sy + ey - py); ctx.lineTo(sx - ex - px, sy - ey - py); ctx.closePath(); }; seg(fx, fy); if (sh.k === 'cross') seg(-fy, fx); }
      else return false;
      return true;
    }
    // 이펙트 종류: 새가 날아와 머리를 침 · 보스가 직접 뛰어 내려찍음 · 보스(용)가 하늘에서 수직으로 내려찍음 — 운석처럼 떨어뜨리지 않음
    const SWOOP0 = /유성 폭풍|meteor stream/i, SWOOP2 = { test: n => SWOOP0.test(n) || !!(window.JAM_MECH && window.JAM_MECH.fallKind && window.JAM_MECH.fallKind(CURZ, n) === 'swoop') }, LEAPN = /흉조의 강하|raven dive/i, DDIVE2 = /달라가브 강하|dalamud dive/i;
    // 떨어지는 연출을 그릴 기술: mech-rules.js 분류표(sky·swoop·dive)만 — 전체 공격(천지붕괴·메가플레어 등)·점프는 제외
    const lookOf = n => window.JAM_MECH && JAM_MECH.fallLook ? JAM_MECH.fallLook(CURZ, n) : { k: FIRE2.test(n) ? 'fire' : 'rock', css: h => [FIRE2.test(n) ? '#ffcf70' : '#7a5236', '#ff8a3d', '#ffa040'][h] }; // 떨어지는 물체 색·모양
    const fallIn = n => { const M = window.JAM_MECH; if (M && M.fallKind) { const k = M.fallKind(CURZ, n); return k === 'sky' || k === 'swoop' || k === 'dive'; } return FALL2.test(n) && !LEAPN.test(n); };
    const FALL2 = /운석|낙하|강하|붕괴|천지|플레어|유성|떨어|추락|낙석|별조각|혜성|메테오|meteor|dive|comet|flare|plummet|fall|crash/i, FIRE2 = /플레어|화염|불|태양|flare|fire|blaze|sun/i;
    const isHelper = id => !D.boss || id !== D.boss.id;
    // 전체 공격 목록: 바닥 모양이 없는 기술 중 1초 안에 살아 있는 사람 대부분(60% 이상 · 3명 이상)이 같이 맞은 것
    const rwOf = () => { if (D._rw) return D._rw; const L = [], N = new Set(), G = new Map(), nP = Math.max(1, (D.PL || []).length || 8), need = Math.max(3, Math.ceil(nP * 0.6));
      const fin = g => { if (g.tg.size >= need) { L.push({ t: g.t, n: g.n }); N.add(g.n); } };
      const EID = new Set((D.EN || []).map(e => e.id)); for (const r of D.er || []) { if (!r[6] || !EID.has(r[2]) || /^unknown_/.test(r[1] || '')) continue; let sh; try { sh = shapeOf(r[1], isHelper(r[2]), true, r[8]); } catch (e) { continue; } if (!sh || sh.k !== 'none') continue;
        const TT = r.T && r.T.length ? r.T : [r[6]], g = G.get(r[1]); if (g && r[0] - g.t <= 1000) { TT.forEach(x => g.tg.add(x)); continue; } if (g) fin(g); G.set(r[1], { t: r[0], n: r[1], tg: new Set(TT) }); }
      G.forEach(fin); L.sort((a, b) => a.t - b.t); return (D._rw = { L, N }); };
    // 보이지 않는 보조 시전자가 한 자리에 모여 있으면(바닥 위치 기록 없음) 그 자리는 실제 장판 자리가 아님 → 안 그림
    const parked = (L, i, ti, xi, yi, gi) => { const c = L[i]; if (c[gi]) return false; let n = 0; for (let j = Math.max(0, i - 12); j < Math.min(L.length, i + 12); j++) { const o = L[j]; if (o !== c && Math.abs(o[ti] - c[ti]) < 300 && o[2] !== c[2] && o[xi] === c[xi] && o[yi] === c[yi]) n++; } return n >= 1; };
    // ---------- 그리기 (어두운 바닥 + 밝은 말 + 선명한 장판) ----------
    const FONT = 'system-ui,"Pretendard","Apple SD Gothic Neo",sans-serif';
    const U = () => Math.max(0.85, Math.min(1.25, cw / 600)); // 화면 크기에 맞춘 글자·말 크기 배율
    let VR = 0; // 보이는 반지름: 판이 무너져 작아지면 그만큼 확대
    const KK = () => cw / 2 / (VR * 1.08);   // 게임 1m → 화면 px
    function pill(txt, x, y, bg, fg, fs, bold) {
      ctx.font = `${bold || 800} ${fs}px ${FONT}`; const w = ctx.measureText(txt).width + fs * 0.9, h = fs * 1.55;
      ctx.fillStyle = bg; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fill();
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x, y + 0.5); ctx.textBaseline = 'alphabetic';
      return w;
    }
    function outlined(txt, x, y, fs, fill, weight, stroke) {
      ctx.font = `${weight || 800} ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, fs * 0.32); ctx.strokeStyle = stroke || 'rgba(15,14,22,.92)'; ctx.strokeText(txt, x, y); ctx.fillStyle = fill; ctx.fillText(txt, x, y);
    }
    const hpStep = (P, tt) => { let v = null; for (let i = 0; i < P.length; i++) { if (P[i][0] * 1000 > tt) break; if (P[i][4] != null) v = P[i][4]; } return v; };
    const fmtHp = v => (Math.floor(v * 100) / 100).toFixed(v % 1 ? 2 : 0).replace(/\.?0+$/, '') + '%';
    function zoneStyle(kind, u) { // kind: cast(시전 중) · hit(터짐) · tgt(대상 표시)
      if (kind === 'hit') return { f: 'rgba(255,45,61,.55)', s: '#ff4d5e', lw: 3 };
      if (kind === 'tgt') return { f: `rgba(255,196,0,${.18 + .3 * u})`, s: '#ffd23f', lw: 2.5 };
      return { f: `rgba(255,120,30,${.16 + .34 * u})`, s: '#ff9a3d', lw: 2.5 };
    }
    function fillZone(sh, x, y, h, kind, u, label, later, info) {
      if (!shapePath(sh, x, y, h)) return;
      if (info) HOV.push(Object.assign({ sh, x, y, h, kind }, info));
      SC.z.push({ sh, x, y, h, kind, u, later, a: ctx.globalAlpha, n: info && info.n, label, rem: info && info.end != null ? info.end - t : null, age: info && info.at != null ? t - info.at : null });
      const el = kind === 'hit' && info && info.n && window.JamEL ? JamEL.EL(info.n) : null, st = el ? Object.assign({ lw: 3 }, JamEL.COL[el]) : zoneStyle(kind, u);
      if (later) { ctx.setLineDash([7, 6]); ctx.strokeStyle = 'rgba(255,170,90,.75)'; ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); }
      else { ctx.fillStyle = st.f; ctx.fill('evenodd'); ctx.strokeStyle = st.s; ctx.lineWidth = st.lw; ctx.stroke(); }
      if (el && (sh.k === 'c' || sh.k === 'tgt' || sh.k === 'donut') && info.at != null) { const k = KK(), [sx, sy] = toS(x, y), ga = ctx.globalAlpha; ctx.globalAlpha = 1; JamEL.draw2D(ctx, sx, sy, (sh.k === 'donut' ? sh.ri : sh.r) * k, el, t - info.at, Math.round(x * 13 + y * 7)); ctx.globalAlpha = ga; }
      if (label) { const k = KK(), [sx, sy] = toS(x, y), fx = Math.sin(h), fy = Math.cos(h); let lx = sx, ly = sy; if (sh.k === 'line') { lx += fx * sh.l * k * 0.35; ly += fy * sh.l * k * 0.35; } else if (sh.k === 'cone') { lx += fx * sh.r * k * 0.55; ly += fy * sh.r * k * 0.55; } outlined(label, lx, ly, 12 * U(), '#fff3e0'); }
    }
    // 징 종류: 뒤따르는 기술의 성격 → 색 · 아이콘 · 이름
    const MKK = { stack: { c: '#3fd17a', fg: '#06210f', ic: '⤓', lb: '뭉치기' }, spread: { c: '#b06bff', fg: '#fff', ic: '✺', lb: '산개' }, tb: { c: '#ff4d5e', fg: '#fff', ic: '🛡', lb: '탱버' },
      tgt: { c: '#ff9a3d', fg: '#2a1200', ic: '🎯', lb: '' }, avoid: { c: '#ff9a3d', fg: '#2a1200', ic: '🎯', lb: '' }, tether: { c: '#5ac8fa', fg: '#03202c', ic: '⛓', lb: '줄' }, x: { c: '#ffd23f', fg: '#2a1600', ic: '🎯', lb: '' } };
    const mkKind = q => { if (q._k) return q._k; const h = q[3], M = window.JAM_MECH; let k = 'x';
      if (h && M && M.nature) { try { const n = M.nature(CURZ, h.n, {}); k = n.k === 'stack' ? 'stack' : n.k === 'spread' ? 'spread' : n.k === 'tb' ? 'tb' : (n.k === 'tgt' || n.k === 'single') ? 'tgt' : n.k === 'avoid' ? 'avoid' : 'x'; } catch (e) { } }
      if (k === 'x' && h) k = /쉐어|뭉치|집중|stack|share/i.test(h.n) ? 'stack' : /사슬|줄|tether|chain/i.test(h.n) ? 'tether' : 'tgt';
      if (k === 'x' && !h && q[2] && !q._in) { q._in = 1; const o = (D.mk || []).find(z => z !== q && z[2] === q[2] && z[3]); if (o) { const K0 = mkKind(o); if (K0.k !== 'x') k = K0.k; } } // 같은 번호 징이 그 판 다른 때 뜻이 있었으면 그대로
      return (q._k = Object.assign({ k }, MKK[k])); };
    // 징 둘레 그림: 뭉치기 = 네 방향에서 모이는 화살표 · 산개 = 바깥으로 퍼지는 빛살 · 탱버 = 방패 · 나머지 = 과녁 점
    const mkGlyph = (k, x, y, pr, c, t) => { const uu = U(); ctx.save(); ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 2.5 * uu;
      if (k === 'stack') { const w = (t / 300) % 1; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, r0 = pr + (12 - 6 * w) * uu; ctx.save(); ctx.translate(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.rotate(a + Math.PI); ctx.beginPath(); ctx.moveTo(6 * uu, 0); ctx.lineTo(-3 * uu, -5 * uu); ctx.lineTo(-3 * uu, 5 * uu); ctx.closePath(); ctx.fill(); ctx.restore(); } }
      else if (k === 'spread') { const w = (t / 400) % 1; ctx.globalAlpha *= 1 - w * .6; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r0 = pr + 3 * uu + w * 8 * uu; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * (r0 + 6 * uu), y + Math.sin(a) * (r0 + 6 * uu)); ctx.stroke(); } }
      else if (k === 'tb') { const r0 = pr + 2 * uu; ctx.globalAlpha *= .9; ctx.beginPath(); ctx.arc(x, y, r0 + 5 * uu, -Math.PI * .85, -Math.PI * .15); ctx.lineWidth = 4 * uu; ctx.stroke(); }
      else if (k === 'tether') { ctx.setLineDash([4 * uu, 3 * uu]); ctx.beginPath(); ctx.arc(x, y, pr + 5 * uu, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      ctx.restore(); };
    // 맞은 자리: 대상 머리 위 원 · 대상 자리에 떨어지는 원(시전자에서 반지름보다 멀면)은 맞은 사람마다(겹치면 하나) · 나머지는 시전자 자리
    function atSpots(sh, r) {
      const T = r.T && r.T.length ? r.T : r[6] ? [r[6]] : [];
      if (sh.k !== 'tgt' && !sh.at) return [[r[3], r[4], r[6]]];
      if (sh.ct && r.ct) { const p = posAt2(r.ct, r[0]); if (p) return [[p[0], p[1], r.ct]]; }
      const out = []; T.forEach(id => { const p = posAt2(id, r[0]); if (!p) return; if (sh.at && !sh.atOnly && !farHit(r[1], sh.r) && Math.hypot(p[0] - r[3], p[1] - r[4]) <= sh.r) { if (!out.some(o => o[2] === '~')) out.push([r[3], r[4], '~']); return; }
        if (out.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < (sh.r || 2) * 0.8)) return; out.push([p[0], p[1], id]); });
      return out.length ? out : sh.atOnly ? [] : [[r[3], r[4], r[6]]]; } // atOnly: 도우미 자리가 기록에 없는 장판(0,0) → 맞은 사람이 없으면 그리지 않음
    function drawReal() {
      const bars = new Map(), labeled = new Set();
      // 지금 시전 중인 것 중 가장 먼저 터지는 묶음만 진하게, 나중 것은 점선 테두리만 (무엇을 먼저 피할지 한눈에)
      let firstEnd = 1e15; for (const c of D.ec) { if (c[0] > t) break; const e2 = c[0] + (c[3] || 0); if (c[3] && t <= e2 && shapeOf(c[1], isHelper(c[2]), !!c[7], c[8]).k !== 'none') firstEnd = Math.min(firstEnd, e2); }
      for (let i = 0; i < D.ec.length; i++) {
        const c = D.ec[i]; if (c[0] > t) break; const end = c[0] + (c[3] || 0); if (t > end || !c[3]) continue;
        const u = (t - c[0]) / c[3], tg = c[7] ? posAt2(c[7], t) : null, me = c[9] ? null : posAt2(c[2], t), sh = fanW(c[1], c[0] + (c[3] || 0), shapeOf(c[1], isHelper(c[2]), !!c[7], c[8]));
        const cx0 = me || [c[4], c[5]], [x, y] = tg && (sh.k === 'tgt' || sh.dbf || sh.ct || (sh.at && Math.hypot(tg[0] - cx0[0], tg[1] - cx0[1]) > sh.r)) ? tg : cx0, hd0 = c[9] ? c[6] : me ? me[2] : c[6], hd = sh.aim && tg && Math.hypot(tg[0] - x, tg[1] - y) > 0.3 ? Math.atan2(tg[0] - x, tg[1] - y) : sh.aim ? aimH(D, c[1], end, x, y, hd0) : hd0;
        if (zonesOn && sh.k !== 'none' && !((sh.k === 'c' || sh.k === 'donut') && isHelper(c[2]) && !(sh.ct && tg) && parked(D.ec, i, 0, 4, 5, 9))) {
          const lk = c[1] + '@' + Math.round(c[0] / 400), first = !labeled.has(lk); labeled.add(lk);
          const isBombCaster = D.EN.some(e => e.id === c[2] && /폭탄|bomb/i.test(e.name || '')); fillZone(sh, x, y, sh.k === 'tgt' ? 0 : hd, sh.k === 'tgt' ? 'tgt' : 'cast', u, isBombCaster ? '' : first ? `${LB(c[1])} ${((end - t) / 1000).toFixed(1)}` : '', end - firstEnd > 400, { n: c[1], end, tg: c[7], later: end - firstEnd > 400 });
        }
        // 쫄(메라시디아의 유령 등)이 쓰는 기술은 보스 시전바에 올리지 않음 (바닥 장판·이름은 그대로)
        const addC = D.boss && c[2] !== D.boss.id && D.EN.some(e => e.id === c[2] && !e.boss && (e.max || 0) < (D.boss.max || 0) * 0.3); // 체력이 보스의 30% 미만인 쫄만 (보스 둘 전투는 그대로)
        if (!addC) { const bk = c[1] + '@' + Math.round(c[0] / 400); const b = bars.get(bk) || bars.set(bk, { n: c[1], s: c[0], e: end, cnt: 0 }).get(bk); b.cnt++; }
      }
      if (zonesOn) for (let i = 0; i < D.er.length; i++) {
        const r = D.er[i]; if (r[0] > t) break; const age = t - r[0]; if (age > 900) continue;
        if (D.land[r[2]] === r[0] && /^충격$|^impact$/i.test(r[1])) { // 폭탄 떨어짐: 피해 거의 없음 → 큰 장판 대신 작은 착지 표시만
          const [sx, sy] = toS(r[3], r[4]), k = KK(); ctx.globalAlpha = 1 - age / 900; ctx.strokeStyle = '#ffcf99'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, sy, (1.2 + age / 900 * 1.8) * k, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; continue; }
        const sh = fanW(r[1], r[0], shapeOf(r[1], isHelper(r[2]), !!r[6], r[8])); if (sh.k === 'none') continue;
        if ((sh.k === 'c' || sh.k === 'donut') && isHelper(r[2]) && !(sh.ct && r.ct) && parked(D.er, i, 0, 3, 4, 7)) continue; // ct: 도우미는 한자리에 서 있어도 터지는 자리(시전 대상)를 앎
        ctx.globalAlpha = 1 - age / 900;
        atSpots(sh, r).forEach(([x, y, tid], j) => fillZone(sh, x, y, sh.aim ? aimH(D, r[1], r[0], x, y, r[5]) : r[5], 'hit', 1, age < 500 && !j ? LB(r[1]) : '', false, { n: r[1], at: r[0], tg: tid, syn: D.syn })); ctx.globalAlpha = 1;
      }
      // 전체 공격(바닥 장판 없음 · 거의 모두가 같이 맞음): 시전 중엔 판 테두리가 차오르고, 맞는 순간 판 전체가 번쩍 + 가운데서 고리가 퍼짐
      SC.rw = []; SC.rwc = null;
      if (zonesOn) { const RW = rwOf(); 
        for (const c of D.ec) { if (c[0] > t) break; const end = c[0] + (c[3] || 0); if (!c[3] || t > end || !RW.N.has(c[1])) continue; const u = (t - c[0]) / c[3]; if (!SC.rwc || u > SC.rwc.u) SC.rwc = { n: c[1], u, rem: end - t }; }
        for (const e of RW.L) { if (e.t > t) break; const age = t - e.t; if (age <= 1100) SC.rw.push({ n: e.n, age }); }
        if (SC.rwc || SC.rw.length) { const k = KK(), [ox, oy] = toS(D.cx, D.cy), hx = (D.ar ? D.ar.hw : D.R) * k, hy = (D.ar ? D.ar.hh : D.R) * k, big = Math.max(hx, hy);
          const path = () => { ctx.beginPath(); if (D.ar) ctx.rect(ox - hx, oy - hy, hx * 2, hy * 2); else ctx.arc(ox, oy, hx, 0, Math.PI * 2); };
          if (SC.rwc) { const u = SC.rwc.u, pu = 0.6 + 0.4 * Math.sin(t / 110); ctx.save(); path(); ctx.strokeStyle = `rgba(255,96,64,${(0.25 + 0.6 * u) * pu})`; ctx.lineWidth = (3 + 6 * u) * U(); ctx.stroke();
            ctx.clip(); const g = ctx.createRadialGradient(ox, oy, big * 0.55, ox, oy, big * 1.05); g.addColorStop(0, 'rgba(255,90,60,0)'); g.addColorStop(1, `rgba(255,90,60,${0.28 * u})`); ctx.fillStyle = g; ctx.fillRect(ox - big * 1.1, oy - big * 1.1, big * 2.2, big * 2.2); ctx.restore(); }
          const e = SC.rw[SC.rw.length - 1];
          if (e) { const a = e.age / 1100, w = Math.min(1, e.age / 650); ctx.save(); path(); ctx.clip(); ctx.fillStyle = `rgba(255,80,50,${0.32 * (1 - a) * (1 - a)})`; ctx.fillRect(ox - big * 1.1, oy - big * 1.1, big * 2.2, big * 2.2);
            ctx.strokeStyle = `rgba(255,226,190,${0.95 * (1 - w)})`; ctx.lineWidth = (4 + 6 * (1 - w)) * U(); ctx.beginPath(); ctx.arc(ox, oy, big * (0.08 + 1.4 * w), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
            if (e.age < 950) { ctx.save(); ctx.globalAlpha = Math.min(1, (950 - e.age) / 250); outlined(`전체 공격 · ${LB(e.n)}`, ox, oy - Math.min(hy, big) * 0.6, 15 * U(), '#ffd6c2', 900); ctx.restore(); }
            if (e.age < 160) SHK = Math.max(SHK, 3); }
          else if (SC.rwc && SC.rwc.rem < 4000) { ctx.save(); ctx.globalAlpha = 0.85; outlined(`전체 공격 ${LB(SC.rwc.n)} ${(SC.rwc.rem / 1000).toFixed(1)}`, ox, oy - Math.min(hy, big) * 0.6, 13 * U(), '#ffb39a', 800); ctx.restore(); } } }
      // 하늘에서 떨어지는 공격: 맞기 1.1초 전부터 위에서 떨어지는 모습(그림자가 점점 커짐) — 시전바 없는 운석 낙하·유성 폭풍·강하도 포함
      SC.fall = []; SC.imp = []; SC.pil = []; SC.beam = [];
      // 바닥에 남은 별조각: 골렘이 먹을 때까지 그 자리에 돌로 남음 (2초 동안 서서히 나타남 · 먹히기 직전 깜빡임)
      SC.pud = (D.pud || []).filter(f => t >= f.t0 && t < f.t1).map(f => ({ x: f.x, y: f.y, r: f.r || 3, a: Math.min(1, (t - f.t0) / 500) * Math.min(1, (f.t1 - t) / 300) }));
      SC.pud.forEach(f => { const [sx, sy] = toS(f.x, f.y), rr = f.r * KK(); ctx.save(); ctx.globalAlpha = f.a; const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rr); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.75, 'rgba(235,240,255,.55)'); g.addColorStop(1, 'rgba(220,230,255,.15)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore(); });
      SC.frag = (D.frag || []).filter(f => t >= f.t0 && t < f.t1).map(f => { let x = f.x, y = f.y, sc = 1, end = !f.eat && f.t1 - t < 1200 && f.t1 < D.dur - 100;
        // 먹히는 중: 0.9초 동안 골렘 쪽으로 빨려 들어가며 작아짐
        if (f.eat && t >= f.eat.t) { const k = Math.min(1, (t - f.eat.t) / 900), gp = at(D.pos[f.eat.g] || [], t); if (gp) { x += (gp[1] - x) * k * k; y += (gp[2] - y) * k * k; } sc = 1 - k * 0.85; }
        return { x, y, a: Math.min(1, (t - f.t0) / 400), end, gm: !!f.golem, sc }; });
      SC.frag.forEach(f => { const [sx, sy] = toS(f.x, f.y), k = KK(), rr = 1.25 * k * (f.sc || 1); ctx.save(); ctx.globalAlpha = f.a * (f.end ? .5 + .5 * Math.sin(t / 60) : 1);
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rr * 2.4); g.addColorStop(0, f.gm ? 'rgba(90,220,120,.55)' : 'rgba(255,150,60,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, rr * 2.4, 0, 7); ctx.fill();
        ctx.fillStyle = f.gm ? '#3f8f52' : '#7a5236'; ctx.strokeStyle = f.gm ? '#8ff0a8' : '#ffb070'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, q = rr * (i % 2 ? .78 : 1); ctx[i ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * q, sy + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffd27a'; ctx.font = `900 ${10 * U()}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('★', sx, sy + 3.5 * U()); ctx.restore(); });
      if (zonesOn) { const seenF = new Set(), seenI = new Set();
        // 떨어지는 자리: 장판 모양이 있으면 그 자리, 대상이 있으면 대상 발밑, 아니면 보조 시전자(떨어지는 지점) 자리
        const spot = (n, sh, sx0, sy0, tg, th, src) => { const P = spot0(n, sh, sx0, sy0, tg, th, src); if (P && bigN(n)) P[2] = Math.max(P[2], 8); return P; }; // 전체가 맞는 낙하는 큰 덩어리
        const raidN = n => { const M = window.JAM_MECH; try { return !!(M && M.nature && M.nature(CURZ, n, {}).k === 'raid'); } catch (e) { return false; } };
        const bigN = n => { const M = window.JAM_MECH; if (!D.syn) return false; try { return !!(M && M.nature && M.nature(CURZ, n, {}).k === 'raid'); } catch (e) { return false; } };
        const spot0 = (n, sh, sx0, sy0, tg, th, src) => { if (/천지\s?붕괴|heavensfall/i.test(n) && /침공편\s*\(?4|turn 9/i.test(CURZ)) return [D.cx, D.cy, 4]; // 침공편 4 천지붕괴: 정가운데 막대 하나가 꿍
          if (sh.k === 'c' || sh.k === 'tgt') { const p = sh.k === 'tgt' && tg ? posAt2(tg, th) : null; return p ? [p[0], p[1], sh.r] : [sx0, sy0, sh.r]; }
          // 전원이 맞는 낙하(침공편 4 천지 붕괴 등): 사람마다 떨어뜨리지 않고 떨어지는 지점 한 곳에 큰 덩어리 하나
          if (tg && !(D.boss && src === D.boss.id) && raidN(n)) return [sx0, sy0, 8];
          if (tg) { const p = posAt2(tg, th); if (p) return [p[0], p[1], /강하|dive/i.test(n) ? 5 : 3]; }
          if (D.boss && src === D.boss.id) return null; return [sx0, sy0, 5]; };
        // 유성 폭풍(분신 새): 바깥에서 날아와 머리를 치고 반대쪽으로 빠짐 — u: 1(멀리) → 0(머리) → -1(지나감)
        const birdS = (x, y, u, al, op) => { op = op || {}; const dx = x - D.cx, dy = y - D.cy, L = Math.hypot(dx, dy), ux = L > 1 ? dx / L : .6, uy = L > 1 ? dy / L : -.8, [bx0, by0] = toS(x + ux * 20 * u, y + uy * 20 * u), bx = bx0, by = by0 - (op.up || 0) * U(), [tx, ty] = toS(x, y), k = U() * (op.sc || 1);
          const ang = Math.atan2(ty - by, tx - bx) + (u < 0 ? 0 : 0), fl = Math.sin(performance.now() / 60) * .5; ctx.save(); ctx.globalAlpha = Math.max(.15, Math.min(1, al + .4)); ctx.translate(bx, by); ctx.rotate(op.up != null ? Math.PI / 2 : u < 0 ? Math.atan2(by - ty, bx - tx) : ang);
          ctx.fillStyle = op.col || '#8a5cf0'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(11 * k, 0); ctx.lineTo(-2 * k, -(9 + fl * 5) * k); ctx.lineTo(-6 * k, -2 * k); ctx.lineTo(-10 * k, 0); ctx.lineTo(-6 * k, 2 * k); ctx.lineTo(-2 * k, (9 + fl * 5) * k); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffc23f'; ctx.beginPath(); ctx.moveTo(15 * k, 0); ctx.lineTo(10 * k, -2.5 * k); ctx.lineTo(10 * k, 2.5 * k); ctx.fill(); ctx.restore(); };
        const addF = (n, P0, rem) => { const [x, y, r0] = P0, kf = Math.round(x / 2) + ':' + Math.round(y / 2); if (seenF.has(kf) || SC.fall.length >= 16) return; seenF.add(kf); SC.fall.push({ n, x, y, r: r0, rem });
          if (SWOOP2.test(n)) { birdS(x, y, rem / 1100, 1 - rem / 1100); return; }
          if (DDIVE2.test(n)) { const [sx, sy] = toS(x, y), q = rem / 1100; ctx.save(); ctx.globalAlpha = .2 + (1 - q) * .5; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sx, sy, (10 + (1 - q) * 16) * U(), 0, 7); ctx.fill(); ctx.restore(); birdS(x, y, 0, 1, { up: q * q * 150, col: '#9b1b30', sc: 2.2 }); return; }
          const [sx, sy] = toS(x, y), k = KK(), q = rem / 1100, rr = Math.max(0.8, r0 * 0.3) * k; ctx.save(); ctx.globalAlpha = .25 + (1 - q) * .5; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sx, sy, rr * (1.7 - q), 0, 7); ctx.fill();
          ctx.globalAlpha = .5 + (1 - q) * .4; ctx.strokeStyle = '#ff9a3d'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(sx, sy, r0 * k, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          const hy = q * q * 140 * U(), LK = lookOf(n), fire = LK.k === 'fire'; ctx.globalAlpha = 1; const gr = ctx.createLinearGradient(sx + hy * .45 + 18 * U(), sy - hy - 60 * U(), sx + hy * .45, sy - hy); gr.addColorStop(0, LK.css(2) + '00'); gr.addColorStop(1, LK.css(2) + 'e6');
          ctx.strokeStyle = gr; ctx.lineWidth = rr * 1.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx + hy * .45 + 18 * U(), sy - hy - 60 * U()); ctx.lineTo(sx + hy * .45, sy - hy); ctx.stroke();
          ctx.fillStyle = LK.css(0); ctx.strokeStyle = LK.css(1); ctx.lineWidth = 2; ctx.beginPath(); const bx = sx + hy * .45, by = sy - hy, br = rr * .75;
          if (LK.k === 'ice' || LK.k === 'crystal') { ctx.moveTo(bx, by + br * 1.6); ctx.lineTo(bx - br * .7, by - br * .2); ctx.lineTo(bx, by - br * 1.2); ctx.lineTo(bx + br * .7, by - br * .2); ctx.closePath(); } else ctx.arc(bx, by, br, 0, 7); // 고드름·결정: 뾰족한 모양
          ctx.fill(); ctx.stroke(); void fire; ctx.restore(); };
        const addI = (n, P0, age) => { const [x, y, r0] = P0, kf = Math.round(x / 2) + ':' + Math.round(y / 2); if (seenI.has(kf) || SC.imp.length >= 16) return; seenI.add(kf); SC.imp.push({ n, x, y, r: r0, age });
          if (DDIVE2.test(n) && age > 500) return;
          if (SWOOP2.test(n)) { if (age < 900) birdS(x, y, -age / 900, 1 - age / 900); if (age < 280) { const [sx, sy] = toS(x, y); ctx.save(); ctx.globalAlpha = 1 - age / 280; ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 3 * U(); ctx.beginPath(); ctx.arc(sx, sy - 6 * U(), (8 + age / 14) * U(), 0, 7); ctx.stroke(); ctx.fillStyle = '#ffe14d'; ctx.font = `900 ${14 * U()}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('툭!', sx, sy - 22 * U()); ctx.restore(); } return; }
          const [sx, sy] = toS(x, y), k = KK(), w = age / 1100; ctx.save();
          ctx.globalAlpha = .7 * (1 - w); ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(sx, sy, Math.max(1, r0 * .55) * k, 0, 7); ctx.fill();
          if (age < 350) { ctx.globalAlpha = 1 - age / 350; ctx.fillStyle = (L0 => L0.k === 'rock' ? '#ffc080' : L0.k === 'fire' ? '#ffe0a0' : L0.css(2))(lookOf(n)); ctx.beginPath(); ctx.arc(sx, sy, r0 * k * (.4 + age / 500), 0, 7); ctx.fill(); }
          for (let m = 0; m < 2; m++) { const ww = w * 1.4 - m * .2; if (ww <= 0 || ww >= 1) continue; ctx.globalAlpha = 1 - ww; ctx.strokeStyle = m ? '#ffd7a8' : '#ff8a3d'; ctx.lineWidth = (5 - m * 2) * U(); ctx.beginPath(); ctx.arc(sx, sy, r0 * k * (.6 + ww * 1.3), 0, 7); ctx.stroke(); }
          ctx.restore(); if (age < 300) SHK = Math.max(SHK, (300 - age) / 300 * Math.min(5, 1.5 + r0 * .4) * U()); };
        // 침공편 4 천지붕괴: 정가운데 기둥이 한 번 꽂힘 → 열전자 폭발이 다 끝날 때까지 서 있다가 사라짐 (맞은 기록 두 줄 = 기둥 하나)
        const HFR = /천지\s?붕괴|heavensfall/i, T9 = /침공편\s*\(?4|turn 9/i.test(CURZ);
        if (T9 && !D._hf) { D._hf = []; for (const r of D.er) { if (!HFR.test(r[1])) continue; const g = D._hf[D._hf.length - 1]; if (g && r[0] - g.t0 < 8000) continue;
            const bs = D.er.filter(q => /열전자 폭발|thermionic burst/i.test(q[1]) && q[0] > r[0] && q[0] - r[0] < 20000).map(q => q[0]); D._hf.push({ t0: r[0], t1: (bs.length ? Math.max(...bs) : r[0] + 3000) + 500 }); } }
        const hfSkip = r => T9 && HFR.test(r[1]) && !(D._hf || []).some(g => g.t0 === r[0]);
        if (T9) (D._hf || []).forEach(g => { if (t < g.t0 || t > g.t1) return; /* 꽂히는 순간부터 바로 서 있음 (빈틈 없이) */ const fade = Math.min(1, (g.t1 - t) / 400), age = t - g.t0; SC.pil.push({ x: D.cx, y: D.cy, age, fade });
          const [sx, sy] = toS(D.cx, D.cy), k = KK(), r0 = 2.2 * k; ctx.save(); ctx.globalAlpha = .9 * fade;
          const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, r0 * 2.2); gr.addColorStop(0, 'rgba(232,226,255,.95)'); gr.addColorStop(.45, 'rgba(154,124,255,.7)'); gr.addColorStop(1, 'rgba(154,124,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy, r0 * 2.2, 0, 7); ctx.fill();
          ctx.fillStyle = '#f2eeff'; ctx.strokeStyle = '#7a5cf0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sx, sy, r0, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4a37c0'; ctx.font = `900 ${11 * U()}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('기둥', sx, sy - r0 - 6 * U()); ctx.restore(); });
        // 빔 쉐어(침공편 4 「열전자 광선」): 징 받은 사람 머리 위로 하늘에서 빛줄기가 내려와(1.6초) 꽝 → 둘레 안 사람이 나눠 맞음 · 3D도 같은 목록(SC.beam)
        const BEAMN = /열전자 광선|thermionic beam/i;
        if (!D._tb) { D._tb = []; const seenB = new Set();
          for (const r of D.er) { if (!BEAMN.test(r[1]) || seenB.has(r[0]) || D._tb.some(b => Math.abs(b.t - r[0]) < 400)) continue; seenB.add(r[0]);
            const hits = [...new Set(D.er.filter(q => Math.abs(q[0] - r[0]) < 400 && BEAMN.test(q[1])).flatMap(q => q.T && q.T.length ? q.T : [q[6]]).filter(Boolean))], M0 = (D.mk || []).filter(k => k[0] <= r[0] && r[0] - k[0] < 9000);
            const m = M0.filter(k => hits.includes(k[1])).sort((a, b) => b[0] - a[0])[0] || M0.sort((a, b) => b[0] - a[0])[0];
            const sh = shapeOf(r[1], false, true); D._tb.push({ t: r[0], tg: m ? m[1] : hits[0], n: hits.length, r: sh && sh.r ? sh.r : 6 }); } }
        (D._tb || []).forEach(b => { if (t < b.t - 1600 || t > b.t + 900) return; const p = posAt2(b.tg, Math.min(t, b.t)); if (!p) return;
          const pre = t < b.t, u = pre ? 1 - (b.t - t) / 1600 : 1, age = pre ? 0 : t - b.t; SC.beam.push({ x: p[0], y: p[1], r: b.r, u, age, pre, n: b.n });
          const [sx, sy] = toS(p[0], p[1]), k = KK(), R = b.r * k; ctx.save();
          if (pre) { // 내려오는 빛줄기 + 나눠 맞는 둘레(점점 진해짐)
            ctx.globalAlpha = .25 + .45 * u; ctx.strokeStyle = '#7fe3ff'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 4]); ctx.lineDashOffset = -t / 40; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
            ctx.globalAlpha = .12 + .2 * u; ctx.fillStyle = '#7fe3ff'; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill();
            const top = sy - 170 * U(), bot = sy - 170 * U() * (1 - u), w = (2 + 5 * u) * U(); const gr = ctx.createLinearGradient(sx, top, sx, bot); gr.addColorStop(0, 'rgba(127,227,255,0)'); gr.addColorStop(1, 'rgba(225,250,255,.95)');
            ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, bot); ctx.stroke();
            ctx.fillStyle = '#0a6a8a'; ctx.font = `900 ${11 * U()}px ${FONT}`; ctx.textAlign = 'center'; ctx.globalAlpha = .9; ctx.fillText('빔 쉐어', sx, sy + R + 13 * U());
          } else { // 꽝: 굵은 빛기둥 + 섬광 + 퍼지는 고리 · 몇 명이 나눠 맞았는지
            const w = age / 900; ctx.globalAlpha = 1 - w; const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, R); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.5, 'rgba(127,227,255,.7)'); gr.addColorStop(1, 'rgba(127,227,255,.1)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill();
            if (age < 450) { ctx.globalAlpha = 1 - age / 450; ctx.fillStyle = 'rgba(235,252,255,.95)'; ctx.fillRect(sx - R * .35, sy - 200 * U(), R * .7, 200 * U()); }
            ctx.globalAlpha = 1 - w; ctx.strokeStyle = '#bff3ff'; ctx.lineWidth = 3 * U(); ctx.beginPath(); ctx.arc(sx, sy, R * (1 + w * .6), 0, 7); ctx.stroke();
            if (age < 800) { ctx.globalAlpha = 1; ctx.font = `900 ${13 * U()}px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; const tx = b.n >= 2 ? `${b.n}명이 나눠 맞음` : '혼자 맞음!'; ctx.strokeText(tx, sx, sy - R - 8 * U()); ctx.fillStyle = b.n >= 2 ? '#0a6a8a' : '#d0283a'; ctx.fillText(tx, sx, sy - R - 8 * U()); }
            if (age < 260) SHK = Math.max(SHK, (260 - age) / 260 * 3 * U()); }
          ctx.restore(); });
        for (const c of D.ec) { if (c[0] > t) break; const end = c[0] + (c[3] || 0), rem = end - t; if (!c[3] || rem <= 0 || rem > 1100 || !fallIn(c[1])) continue; const P0 = spot(c[1], shapeOf(c[1], isHelper(c[2]), !!c[7], c[8]), c[4], c[5], c[7], end, c[2]); if (P0) addF(c[1], P0, rem); }
        // 돌진(고속 돌진 · 진홍 회오리 · 분신 돌진 …): 시전이 끝나는 순간(아무도 안 맞아도) 또는 맞는 순간, 시전자 잔상이 줄을 따라 내달리고 뒤로 빛줄기 — 3D도 같은 목록(SC.rush)을 씀
        { const M = window.JAM_MECH, seenR = [], isC = n => !!(M && M.fallKind && M.fallKind(CURZ, n) === 'charge');
          const rush = (n, sh, x, y, hd, at, src) => { const age = t - at; if (age < 0 || age > 900 || !sh || (sh.k !== 'line' && sh.k !== 'line2')) return; if (seenR.some(q => q[0] === n && Math.abs(q[1] - at) < 1500 && Math.abs(q[2] - hd) < .2)) return; seenR.push([n, at, hd]);
            const L = sh.k === 'line2' ? sh.l * 2 : sh.l, ux = Math.sin(hd || 0), uy = Math.cos(hd || 0), x0 = sh.k === 'line2' ? x - ux * sh.l : x, y0 = sh.k === 'line2' ? y - uy * sh.l : y, W = (M.chargeOf && M.chargeOf(CURZ, n)) || {};
            const en = D.EN.find(e => e.id === src), who = W.who || (en && en.name) || (D.boss && D.boss.name) || '';
            SC.rush.push({ n, who, clone: !!W.clone, fly: !!W.fly, x0, y0, ux, uy, L, w: sh.w || 6, age });
            const k = Math.min(1, age / 520), e = k * k * (3 - 2 * k), fade = age < 520 ? 1 : 1 - (age - 520) / 380, [ax, ay] = toS(x0, y0), [hx, hy] = toS(x0 + ux * L * e, y0 + uy * L * e), KS = KK(), br = Math.max(7, (sh.w || 6) * .45 * KS);
            ctx.save(); ctx.globalAlpha = .6 * fade; const gr = ctx.createLinearGradient(ax, ay, hx, hy); gr.addColorStop(0, 'rgba(255,194,122,0)'); gr.addColorStop(1, 'rgba(255,194,122,.95)'); ctx.strokeStyle = gr; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(4, (sh.w || 6) * .55 * KS); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
            ctx.globalAlpha = (W.clone ? .55 : .85) * fade; ctx.fillStyle = '#b0283a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, br, 0, 7); ctx.fill(); ctx.stroke();
            ctx.globalAlpha = fade; ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(11 * U())}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(W.fly ? '날아 가로지름' : W.clone ? '분신 돌진' : '돌진', hx, hy - br - 4 * U()); ctx.restore();
            if (age < 200) SHK = Math.max(SHK, 2 * U()); };
          SC.rush = [];
          for (const c of D.ec) { if (c[0] > t) break; const end = c[0] + (c[3] || 0); if (!c[3] || t < end || t - end > 900 || !isC(c[1])) continue;
            const sh = shapeOf(c[1], isHelper(c[2]), !!c[7], c[8]), me = c[9] ? null : posAt2(c[2], end), x = me ? me[0] : c[4], y = me ? me[1] : c[5], hd = c[9] ? c[6] : me ? me[2] : c[6]; rush(c[1], sh, x, y, hd, end, c[2]); }
          for (const r of D.er) { if (r[0] > t) break; if (t - r[0] > 900 || !isC(r[1])) continue; const sh = shapeOf(r[1], isHelper(r[2]), !!r[6], r[8]), bp = r[2] && r[2] !== '~' ? posAt2(r[2], r[0]) : null;
            rush(r[1], sh, bp ? bp[0] : r[3], bp ? bp[1] : r[4], r[5], r[0], r[2]); } }
        for (const r of D.er) { if (r[0] - t > 1100) break; if (t - r[0] > 1100 || !fallIn(r[1]) || hfSkip(r)) continue; const P0 = spot(r[1], shapeOf(r[1], isHelper(r[2]), !!r[6], r[8]), r[3], r[4], r[6], r[0], r[2]); if (!P0) continue; if (r[0] > t) addF(r[1], P0, r[0] - t); else addI(r[1], P0, t - r[0]); } }
      // 시전 기록 없이 바로 내려찍는 기술(달라가브 강하 등): 맞기 3초 전부터 시전바처럼 예고
      for (const r of D.er) { if (r[0] - t > 3000) break; if (r[0] < t || !/달라가브 강하|dalamud dive/i.test(r[1])) continue; if (D.ec.some(c => c[1] === r[1] && Math.abs(c[0] + (c[3] || 0) - r[0]) < 2000)) continue;
        const bk = r[1] + '@dive' + Math.round(r[0] / 1000); if (!bars.has(bk)) bars.set(bk, { n: r[1], s: r[0] - 3000, e: r[0], cnt: 1 }); }
      setCasts([...bars.values()].sort((a, b) => a.e - b.e).slice(0, 3));
      ctx.textAlign = 'center';
    }
    // 3D 보기 중에는 안 보이는 2D 판을 그리지 않음(장면 데이터 SC 만 만듦) → 렉 줄이기
    const NST = [], NUL = new Proxy({ globalAlpha: 1 }, { get: (o, k) => k in o ? o[k] : k === 'save' ? () => NST.push(o.globalAlpha) : k === 'restore' ? () => { if (NST.length) o.globalAlpha = NST.pop(); } : k === 'measureText' ? () => ({ width: 0 }) : /^create|^get/.test(k) ? () => ({ addColorStop() {} }) : k === 'canvas' ? cv : () => {}, set: (o, k, v) => { if (k === 'globalAlpha') o[k] = v; return true; } }); // 장판 투명도(globalAlpha)는 3D 로 넘기므로 기억
    let ctx = ctx0;
    function draw(force) {
      ctx = v3 ? NUL : ctx0;
      const w = cw; if (!w) return; const uu = U(); HOV.length = 0;
      const FL = D.arT ? floorAt(D.arT, t) : null; if (FL) { D.cx = FL.v.cx; D.cy = FL.v.cy; D.R = FL.v.R; D.ar = FL.v.ar; } // 바뀌는 판: 지금 판 가운데로 화면을 옮김
      { let rS = D.R; D.gc.forEach(g => { if (t >= g.t + 1600) rS = g.r; }); const vT = Math.min(D.R, rS < D.R - .5 ? rS + 2.5 : D.R); if (!VR || force || !play) VR = vT; else VR += (vT - VR) * 0.06; } SC = { z: [], en: [], pl: [], wm: [], te: [], t, nm: namesOn, vr: VR }; SHK = 0;
      SC.fl = FL;
      ctx.clearRect(0, 0, w, w);
      // 판: 어두운 바닥 + 방위
      const th = TH(); ctx.fillStyle = th.bg; ctx.fillRect(0, 0, w, w);
      const [ox, oy] = toS(D.cx, D.cy), rr = D.R * KK(), rc = Math.min(rr, w / 2 / 1.08);
      const gr = ctx.createRadialGradient(ox, oy, rr * .1, ox, oy, rr); gr.addColorStop(0, th.a0); gr.addColorStop(1, th.a1);
      if (FL) { // 바뀌는 판: 판마다 제자리에 · 칸(바둑판) · 금 · 부서지는 칸 · 판 사이 다리
        const k0 = KK(), crack = (x0, y0, cw2, ch2, i) => { let sd = i * 977 + 13; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; ctx.save(); ctx.strokeStyle = light ? 'rgba(70,52,34,.8)' : 'rgba(5,4,8,.85)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.beginPath();
          const mx = x0 + cw2 * (0.4 + rn() * 0.2), my = y0 + ch2 * (0.4 + rn() * 0.2); for (let b = 0; b < 5; b++) { const an = b / 5 * Math.PI * 2 + rn() * 0.8; let x = mx, y = my; ctx.moveTo(x, y); for (let sg = 0; sg < 4; sg++) { x += Math.cos(an + (rn() - 0.5) * 1.1) * cw2 * 0.13; y += Math.sin(an + (rn() - 0.5) * 1.1) * ch2 * 0.13; x = Math.max(x0 + 1, Math.min(x0 + cw2 - 1, x)); y = Math.max(y0 + 1, Math.min(y0 + ch2 - 1, y)); ctx.lineTo(x, y); } } ctx.stroke(); ctx.restore(); };
        if (FL.br) { const B = FL.br, [ax, ay] = toS(B.a[0], B.a[1]), [bx, by] = toS(B.b[0], B.b[1]), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, hw2 = B.w * k0 / 2;
          ctx.save(); ctx.globalAlpha = B.al; ctx.fillStyle = th.a1; ctx.beginPath(); ctx.moveTo(ax + nx * hw2, ay + ny * hw2); ctx.lineTo(bx + nx * hw2, by + ny * hw2); ctx.lineTo(bx - nx * hw2, by - ny * hw2); ctx.lineTo(ax - nx * hw2, ay - ny * hw2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = th.ring; ctx.lineWidth = 1.5; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.restore(); }
        let fallAt = null;
        FL.vis.slice().reverse().forEach(V => { const s = V.s, [ox, oy] = toS(s.cx, s.cy), sc = 0.9 + 0.1 * V.a, hx = s.hw * k0, hy = s.hh * k0;
          ctx.save(); ctx.globalAlpha = V.a; ctx.translate(ox, oy); ctx.scale(sc, sc);
          const g = ctx.createRadialGradient(0, 0, Math.max(hx, hy) * .1, 0, 0, Math.max(hx, hy) * 1.15); g.addColorStop(0, th.a0); g.addColorStop(1, th.a1);
          if (!s.ar) { const r0 = s.R * k0; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = th.ring; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.strokeStyle = th.grid; ctx.lineWidth = 1; ctx.beginPath(); [0.25, 0.5, 0.75].forEach(f => { ctx.moveTo(r0 * f, 0); ctx.arc(0, 0, r0 * f, 0, Math.PI * 2); }); ctx.moveTo(-r0, 0); ctx.lineTo(r0, 0); ctx.moveTo(0, -r0); ctx.lineTo(0, r0); ctx.stroke(); }
          else if (!s.n) { ctx.fillStyle = g; ctx.beginPath(); ctx.rect(-hx, -hy, hx * 2, hy * 2); ctx.fill(); ctx.strokeStyle = th.ring; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.strokeStyle = th.grid; ctx.lineWidth = 1; ctx.beginPath(); [0.25, 0.5, 0.75].forEach(f => ctx.rect(-hx * f, -hy * f, hx * f * 2, hy * f * 2)); ctx.moveTo(-hx, 0); ctx.lineTo(hx, 0); ctx.moveTo(0, -hy); ctx.lineTo(0, hy); ctx.stroke(); }
          else { const N = s.n, tx = hx * 2 / N, ty = hy * 2 / N, gp = Math.min(tx, ty) * 0.035;
            for (let i = 0; i < N * N; i++) { const x0 = -hx + tx * (i % N) + gp, y0 = -hy + ty * Math.floor(i / N) + gp, tw = tx - gp * 2, tth = ty - gp * 2, st = V.st[i], fq = V.fall[i];
              if (st === 2 && fq == null) { ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = th.grid; ctx.lineWidth = 1.2; ctx.strokeRect(x0, y0, tw, tth); ctx.restore(); continue; } // 부서진 칸: 빈자리(낭떠러지)
              ctx.save(); if (fq != null) { const pcx = x0 + tw / 2, pcy = y0 + tth / 2, s2 = 1 - fq * 0.45; ctx.globalAlpha *= 1 - fq; ctx.translate(pcx + (fq < 0.15 ? (Math.random() - .5) * 3 : 0), pcy + fq * 10 * uu); ctx.rotate(fq * 0.25 * (i % 2 ? 1 : -1)); ctx.scale(s2, s2); ctx.translate(-pcx, -pcy); if (!fallAt) fallAt = [ox + (x0 + tw / 2) * sc, oy + y0 * sc]; }
              ctx.fillStyle = g; ctx.fillRect(x0, y0, tw, tth); ctx.strokeStyle = th.ring; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, tw, tth);
              if (st >= 1) crack(x0, y0, tw, tth, i); ctx.restore(); } }
          ctx.restore(); });
        if (FL.br && FL.br.n) { const B = FL.br, [ax, ay] = toS(B.a[0], B.a[1]), [bx, by] = toS(B.b[0], B.b[1]); ctx.save(); ctx.globalAlpha = B.al; outlined(B.n, (ax + bx) / 2, (ay + by) / 2 + 5 * uu, 12 * uu, th.cmp, 800, light ? 'rgba(255,255,255,.95)' : null); ctx.restore(); }
        if (fallAt) outlined('칸 부서짐!', fallAt[0], fallAt[1] - 6 * uu, 14 * uu, '#ffb36b');
        const vx = Math.min(FL.v.hw * k0, w / 2 / 1.04), vy = Math.min(FL.v.hh * k0, w / 2 / 1.04);
        [['북', 0, -1], ['동', 1, 0], ['남', 0, 1], ['서', -1, 0]].forEach(([s2, dx, dy]) => outlined(s2, ox + dx * (vx - 16 * uu), oy + dy * (vy - 16 * uu) + 5 * uu, 14 * uu, s2 === '북' ? (light ? '#b07800' : '#ffd23f') : th.cmp, 800, light ? 'rgba(255,255,255,.95)' : null));
      } else if (D.ar) { // 네모난 판: 같은 색·테두리, 격자는 25/50/75% 네모 + 십자, 방위는 네모 가장자리 안쪽
        const k0 = KK(), hx = D.ar.hw * k0, hy = D.ar.hh * k0, cxs = Math.min(hx, w / 2 / 1.04), cys = Math.min(hy, w / 2 / 1.04);
        ctx.fillStyle = gr; ctx.beginPath(); ctx.rect(ox - hx, oy - hy, hx * 2, hy * 2); ctx.fill();
        ctx.strokeStyle = th.ring; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.strokeStyle = th.grid; ctx.lineWidth = 1; ctx.beginPath(); [0.25, 0.5, 0.75].forEach(f => ctx.rect(ox - hx * f, oy - hy * f, hx * f * 2, hy * f * 2)); ctx.moveTo(ox - hx, oy); ctx.lineTo(ox + hx, oy); ctx.moveTo(ox, oy - hy); ctx.lineTo(ox, oy + hy); ctx.stroke();
        [['북', 0, -1], ['동', 1, 0], ['남', 0, 1], ['서', -1, 0]].forEach(([s, dx, dy]) => outlined(s, ox + dx * (cxs - 16 * uu), oy + dy * (cys - 16 * uu) + 5 * uu, 14 * uu, s === '북' ? (light ? '#b07800' : '#ffd23f') : th.cmp, 800, light ? 'rgba(255,255,255,.95)' : null));
      } else {
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = th.ring; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.strokeStyle = th.grid; ctx.lineWidth = 1; ctx.beginPath(); [0.25, 0.5, 0.75].forEach(f => { ctx.moveTo(ox + rr * f, oy); ctx.arc(ox, oy, rr * f, 0, Math.PI * 2); }); ctx.moveTo(ox - rr, oy); ctx.lineTo(ox + rr, oy); ctx.moveTo(ox, oy - rr); ctx.lineTo(ox, oy + rr); ctx.stroke();
      [['북', 0, -1], ['동', 1, 0], ['남', 0, 1], ['서', -1, 0]].forEach(([s, dx, dy]) => outlined(s, ox + dx * (rc - 16 * uu), oy + dy * (rc - 16 * uu) + 5 * uu, 14 * uu, s === '북' ? (light ? '#b07800' : '#ffd23f') : th.cmp, 800, light ? 'rgba(255,255,255,.95)' : null)); }
      // 대지 붕괴: 무너진 가장자리(낭떠러지) · 무너지는 순간 조각이 떨어짐 · 시전 중엔 범위 예고
      { const k = KK(); let rNow = D.R; SC.gc = null;
        D.gc.forEach(g => { if (t >= g.t) rNow = g.r; });
        const abyss = (r0, a) => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = light ? '#cfccd8' : '#07060b'; ctx.beginPath(); ctx.arc(ox, oy, rr + 3, 0, Math.PI * 2); ctx.arc(ox, oy, r0 * k, Math.PI * 2, 0, true); ctx.fill('evenodd');
          ctx.strokeStyle = light ? '#8a6a4a' : '#6b4a2e'; ctx.lineWidth = 3; ctx.setLineDash([7, 4, 2, 4]); ctx.beginPath(); ctx.arc(ox, oy, r0 * k, 0, 7); ctx.stroke(); ctx.restore(); };
        const cr = D.gc.find(g => t >= g.t && t - g.t < 1600 && g.r < g.r0 - .5);
        if (cr) { const q = (t - cr.t) / 1600; abyss(cr.r, 1); // 무너지는 띠: 조각들이 흔들리다 꺼지며 떨어짐
          const N = 36; for (let i = 0; i < N; i++) { const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, dl = ((i * 37) % 11) / 11 * .35, qq = Math.max(0, Math.min(1, (q - dl) / .55)); if (qq >= 1) continue;
            const sc2 = 1 - qq * .35, jx = qq < .05 ? (Math.random() - .5) * 2 : 0; ctx.save(); ctx.globalAlpha = 1 - qq; ctx.translate(ox + jx, oy); ctx.scale(sc2, sc2); ctx.fillStyle = qq > 0 ? (light ? '#b7a28a' : '#5a4636') : th.a1;
            ctx.beginPath(); ctx.arc(0, 0, cr.r0 * k / sc2 * (1 - qq * .02), a0 + .01, a1 - .01); ctx.arc(0, 0, cr.r * k / sc2, a1 - .01, a0 + .01, true); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
          if (q < .8) outlined('판 가장자리 무너짐!', ox, oy - cr.r * k - 10 * uu, 14 * uu, '#ffb36b');
          SC.gc = { r: cr.r, cr: { r0: cr.r0, r1: cr.r, q } }; }
        else if (rNow < D.R - .5) { abyss(rNow, 1); SC.gc = { r: rNow }; }
        const wg = D.gc.find(g => t >= g.s - 200 && t < g.t);
        if (wg && zonesOn) { const [gx2, gy2] = toS(wg.x, wg.y), q = Math.min(1, (t - wg.s) / Math.max(1, wg.t - wg.s)), rad = rr * 1.1;
          const g2 = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, rad); g2.addColorStop(0, `rgba(229,40,60,${.55 + .2 * q})`); g2.addColorStop(.35, 'rgba(229,72,77,.28)'); g2.addColorStop(1, 'rgba(229,72,77,0)');
          ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(ox, oy, rr, 0, 7); ctx.fill();
          ctx.save(); ctx.strokeStyle = 'rgba(255,120,120,.55)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5; [6, 12, 18].forEach(m => { ctx.beginPath(); ctx.arc(gx2, gy2, m * k, 0, 7); ctx.stroke(); }); ctx.restore();
          if (wg.r < wg.r0 - .5) { ctx.save(); ctx.globalAlpha = .45 + .25 * Math.sin(t / 150); ctx.fillStyle = 'rgba(255,140,40,.35)'; ctx.beginPath(); ctx.arc(ox, oy, wg.r0 * k, 0, Math.PI * 2); ctx.arc(ox, oy, wg.r * k, Math.PI * 2, 0, true); ctx.fill('evenodd'); ctx.restore();
            ctx.save(); ctx.strokeStyle = '#ff8a3d'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(ox, oy, wg.r * k, 0, 7); ctx.stroke(); ctx.restore();
            outlined('여기 무너짐', ox, oy + (wg.r + (wg.r0 - wg.r) / 2) * k + 5 * uu, 12 * uu, '#ffcf99'); }
          outlined(`대지 붕괴 ${Math.max(0, (wg.t - t) / 1000).toFixed(1)} · 멀리 갈수록 덜 아픔`, gx2, gy2 - 6 * k - 8 * uu, 13 * uu, '#ffd0d0');
          HOV.push({ sh: { k: 'c', r: 99 }, x: wg.x, y: wg.y, h: 0, kind: 'cast', n: '대지 붕괴', end: wg.t, prox: 1 });
          SC.gc = Object.assign(SC.gc || { r: rNow }, { warn: { x: wg.x, y: wg.y, q, r0: wg.r0, r1: wg.r } }); } }
      // 필드 마커 (A B C D = 원, 1 2 3 4 = 네모)
      { const cur = {}; D.wm.forEach(m => { if (m[0] <= t) cur[m[1]] = m[2] == null ? null : m; });
        const WMC = ['#ff5d6c', '#ffd23f', '#5aa9ff', '#c77dff'], WML = ['A', 'B', 'C', 'D', '1', '2', '3', '4'];
        Object.entries(cur).forEach(([k, m]) => { if (!m) return; SC.wm.push({ i: +k, x: m[2], y: m[3] }); const i = +k, [x, y] = toS(m[2], m[3]), r = 14 * uu, col = WMC[i % 4];
          ctx.globalAlpha = .9; ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.fillStyle = col + '33'; ctx.beginPath(); if (i < 4) ctx.arc(x, y, r, 0, Math.PI * 2); else ctx.rect(x - r, y - r, r * 2, r * 2); ctx.fill(); ctx.stroke();
          ctx.font = `900 ${15 * uu}px ${FONT}`; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(WML[i] || '?', x, y + 1); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1; }); }
      // 보스 시전 → 공략 카드 (장판 + 서야 할 자리)
      const c = curCast(), live = c && t - c.t < 12000 ? c : null;
      castEl.style.opacity = 0;
      if ((ghost || zonesOn) && live) {
        if (ghostCache.k !== live.n) ghostCache = { k: live.n, g: ghostOf(opt.zone, live.n) };
        const g = ghostCache.g, fade = Math.max(0.25, 1 - (t - live.t) / 12000);
        const note = g ? `「${g.title}」 카드 기준 · ${zonesOn && g.zones.length && !D.real ? '빨강 = 맞으면 안 되는 바닥 · ' : ''}` : '';
        if (gnEl.textContent !== note) gnEl.textContent = note;
        if (g && zonesOn && !D.real) drawZones(g, fade);
        if (g && ghost) Object.entries(g.roles).forEach(([role, q]) => { const [x, y] = noteS(q); ctx.globalAlpha = .75; ctx.setLineDash([4, 4]); ctx.strokeStyle = RC[role[0]] || '#aaa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 15 * uu, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); outlined(role, x, y + 4 * uu, 11 * uu, 'rgba(255,255,255,.8)'); ctx.globalAlpha = 1; });
      } else if (gnEl.textContent) gnEl.textContent = '';
      if (D.real) drawReal(); if (!D.ec.length) setCasts(c && (c.e ? t <= c.e : t - c.t < 4000) ? [{ n: c.n, s: c.t, e: c.e, cnt: 1 }] : []); // 예전 기록: 시전 시작~맞은 시각으로 시전바
      bossXY = null; jailNow = new Map();
    const setHp = (nm, hp, gone) => { bhEl.hidden = false; if (bnEl.textContent !== nm) bnEl.textContent = nm; const gt = gone ? '사라짐(점프 중)' : ''; if (bgEl.textContent !== gt) bgEl.textContent = gt; const ht = fmtHp(hp); if (bpEl.textContent !== ht) { bpEl.textContent = ht; buEl.style.width = hp + '%'; }
            if (mbhEl && opt.mini) { mbhEl.hidden = false; const mb = mbhEl.firstChild, me = mb.nextSibling, mu = mbhEl.querySelector('u'); if (mb.textContent !== nm) mb.textContent = nm; if (me.textContent !== ht) { me.textContent = ht; mu.style.width = hp + '%'; } } };
      // 적
      const dead0 = new Set(D.deaths.filter(d => d.t <= t && t < d.rv).map(d => d.id));
      D.EN.forEach(e => { const P = D.pos[e.id], big = e === D.boss, isG = isGaolE(e), isB = /폭탄|bomb/i.test(e.name || '');
        // 기술만 쓰는 안 보이는 보조 개체(아무도 못 때림 · 보통 보스와 이름이 같음)는 몸을 안 그림. 그 개체가 쓴 장판은 따로 그려짐
        if (!big && !isG && !isB && !isGdr(e) && !isShown(e) && !(e.dmg > 0) && (e.dmg === 0 || (D.boss && e.name === D.boss.name))) return;
        if (isG && !e._gi) e._gi = gaolInfo(e);
        if (!big && (t < (isG ? e._gi.t0 : (P[0][0] - 0.5) * 1000) || t > (isG ? e._gi.t1 : isB ? D.until[e.id] || (P[P.length - 1][0] * 1000 + 10000) : isShown(e) ? shownEnd(e) : Math.max(D.until[e.id] || 0, P[P.length - 1][0] * 1000 + 1500)))) return; // 쫄은 생긴 뒤 터지거나(폭발 시각) 죽을 때까지 그 자리에
        if (isB && D.land[e.id] && t < D.land[e.id] - 150) return; // 떨어지기 전(공중)에는 안 보임
        // 잠수·사라짐: 평소엔 촘촘히 찍히던 위치 기록이 4.5초 넘게 끊긴 구간 = 몸이 안 보이는 때(리바 잠수 등) → 머리·꼬리 모두 숨김
        if (!isG && !isB && P.length > 8) { const GP = e._gp || (e._gp = (() => { const dt = []; for (let i = 1; i < P.length; i++) dt.push(P[i][0] - P[i - 1][0]); const md = dt.slice().sort((m, n) => m - n)[dt.length >> 1]; if (!(md <= 1)) return []; const o = []; for (let i = 1; i < P.length; i++) if (P[i][0] - P[i - 1][0] > 4.5) o.push([P[i - 1][0] * 1000 + 600, P[i][0] * 1000 - 300]); return o; })());
          if (GP.some(g => t > g[0] && t < g[1])) { if (big) { const hp = hpStep(P, t); if (hp != null) setHp(String(e.name || ''), hp, true); } return; } }
        let a = at(P, t); if (a[4] === 0 && !isG) return;
        // 보스 도약: 짧은 순간에 멀리 옮겨 간 구간 = 실제로는 뛰어올라 날아가 꿍 내려찍음 → 제자리에서 버티다 마지막 0.9초에 포물선으로 날아감
        let lp = null;
        if (big && P.length > 1) { const L = e._lp || (e._lp = (() => { const o = []; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], dt = B[0] - A[0], d = Math.hypot(B[1] - A[1], B[2] - A[2]); if (d > 8 && dt > 0 && dt <= 5 && d / dt > 3.5) { const j1 = B[0] * 1000, j0 = Math.max(A[0] * 1000, j1 - Math.min(1100, 450 + d * 30)); o.push({ a0: A[0] * 1000, j0, j1, x0: A[1], y0: A[2], x1: B[1], y1: B[2], d, h: B[3] }); } }
          // 보스가 직접 뛰어 내려찍는 기술(흉조의 강하 등): 위치 기록이 두세 칸에 걸쳐 옮겨 가도 한 번의 도약으로 그림
          // 다른 던전·레이드도: 분류표(mech-rules.js)에서 「직접 뛰어 찍음(leap)」인 이 보스의 기술 → 제자리면 높이 뛰었다 그 자리에 꽝
          const M = window.JAM_MECH, lpN = r => LEAPN.test(r[1]) || (M && M.fallKind && M.fallKind(CURZ, r[1]) === 'leap' && (String(r[2]) === String(e.id) || (D.syn && r[2] === '~')));
          (D.er || []).forEach(r => { if (!lpN(r)) return; const j1 = r[0]; if (o.some(l => Math.abs(l.j1 - j1) < 2500)) return; const A = at(P, j1 - 1200), B = at(P, j1 + 1800), d = Math.hypot(B[1] - A[1], B[2] - A[2]);
            if (d < 3) { if (LEAPN.test(r[1])) return; o.push({ a0: j1 - 1200, j0: j1 - 1000, j1, x0: B[1], y0: B[2], x1: B[1], y1: B[2], d: 14, h: B[3] }); return; }
            o.push({ a0: j1 - 1200, j0: j1 - 1100, j1, x0: A[1], y0: A[2], x1: B[1], y1: B[2], d, h: B[3] }); });
          return o.sort((m, n) => m.j1 - n.j1); })());
          for (const l of L) { if (t >= l.a0 && t < l.j1) { const q = Math.max(0, (t - l.j0) / (l.j1 - l.j0)), qe = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; a = [a[0], l.x0 + (l.x1 - l.x0) * qe, l.y0 + (l.y1 - l.y0) * qe, q > 0 ? Math.atan2(l.x1 - l.x0, l.y1 - l.y0) : a[3], a[4]]; lp = { q, d: l.d }; break; }
            if (t >= l.j1 && t < l.j1 + 900) { lp = { q: 1, d: l.d, lA: t - l.j1 }; break; } } }
        // 감옥·폭탄은 땅에 박혀 안 움직임 → 고정 자리에 그림
        if (isB && !e._pin) e._pin = [median(P.map(q => q[1])), median(P.map(q => q[2]))];
        if (isG) { e._pin = e._gi.pin; if (e._gi.pid) jailNow.set(String(e._gi.pid), e); }
        const [x, y] = e._pin ? toS(e._pin[0], e._pin[1]) : toS(a[1], a[2]);
        const sce = { id: e.id, x: e._pin ? e._pin[0] : a[1], y: e._pin ? e._pin[1] : a[2], h: a[3], n: String(e.name || ''), boss: big, k: big ? 'boss' : isG ? 'gaol' : isB ? 'bomb' : 'add', jailed: isG && e._gi.pid ? String(e._gi.pid) : '' }; if (lp) sce.leap = lp; { const gs = D.gcl && D.gcl[String(e.id)]; if (gs) { let c = gs[0][1]; for (const q of gs) { if (q[0] > t) break; c = q[1]; } sce.gk = c; sce.gc = GCOLS[c][0]; } } SC.en.push(sce);
        let gone = false, evT = -1e9, wasGone = false; for (const u of D.tu) { if (u[0] > t) break; if (u[1] === e.id) { wasGone = gone; gone = !u[2]; evT = u[0]; } }
        let evA = t - evT; sce.gone = gone; sce.evA = evA; sce.land = !gone && wasGone && evA < 900;
        if (lp && lp.lA != null && !sce.land) { sce.land = true; evA = 180 + lp.lA * 0.8; sce.lpLand = 1; } // 도약 착지 = 쿵 충격파
        const nm = String(e.name || ''), gaol = isG, gdr = isGdr(e), bomb = /폭탄|bomb/i.test(nm);
        if (big) {
          const hp = hpStep(P, t);
          if (hp != null) setHp(nm, hp, gone);
          const R = 26 * uu; bossXY = [x, y, R];
          // 점프: 사라질 때 위로 뛰어오르며 커지고 흐려짐 → 사라진 동안은 바닥에 그림자 점선 → 돌아올 때 위에서 쿵 떨어지며 충격파
          if (gone) { const q = Math.min(1, evA / 550);
            ctx.save(); ctx.globalAlpha = .35 + .25 * Math.sin(t / 220); ctx.setLineDash([5 * uu, 5 * uu]); ctx.strokeStyle = '#ffb3b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke(); ctx.restore();
            if (q < 1) { ctx.save(); ctx.globalAlpha = 1 - q; ctx.translate(x, y - q * 60 * uu); ctx.scale(1 + q * .9, 1 + q * .9); ctx.fillStyle = '#c0283a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.restore(); }
            else outlined('⤴ 점프 중', x, y + 5 * uu, 12 * uu, '#ffb3b8');
            bossXY = null; ctx.globalAlpha = 1; return; }
          let sc = 1, al = 1, lift = 0;
          if (lp && lp.lA == null && lp.q > 0) { const hh = Math.sin(Math.PI * lp.q); sc = 1 + hh * .9; lift = hh * Math.min(70, 20 + lp.d * 2) * uu; ctx.save(); ctx.globalAlpha = .45; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse ? ctx.ellipse(x, y, R * (1 - hh * .35), R * .7 * (1 - hh * .35), 0, 0, 7) : ctx.arc(x, y, R * .8, 0, 7); ctx.fill(); ctx.restore(); }
          if (sce.land) { const q = evA / 900, d0 = Math.min(1, evA / 220); sc = 1 + (1 - d0) * 1.2; al = d0;
            if (evA > 180) { const w = (evA - 180) / 720; for (let k = 0; k < 2; k++) { const ww = w - k * .18; if (ww <= 0) continue; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - ww) * .9; ctx.strokeStyle = k ? '#ffd7a8' : '#ff8a3d'; ctx.lineWidth = (6 - k * 2) * uu * (1 - ww) + 1; ctx.beginPath(); ctx.arc(x, y, R + ww * R * 4.5, 0, 7); ctx.stroke(); ctx.restore(); }
              if (evA < 700) { ctx.save(); ctx.globalAlpha = Math.min(1, (700 - evA) / 200); outlined('쿵!', x + R * 1.3, y - R * 1.2 - (evA - 180) / 520 * 10 * uu, 18 * uu, '#ffd23f'); ctx.restore(); } }
            const sh = evA > 180 && evA < 420 ? (420 - evA) / 240 * 4 * uu : 0; if (sh) SHK = Math.max(SHK, sh); }
          ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y - lift); ctx.scale(sc, sc); ctx.translate(-x, -y);
          // 정면 부채꼴(보스가 바라보는 쪽)
          if (a[3] != null) { const d = Math.atan2(Math.cos(a[3]), Math.sin(a[3])); ctx.fillStyle = 'rgba(229,72,77,.28)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R * 2.1, d - 0.5, d + 0.5); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = '#c0283a'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ffb3b8'; ctx.lineWidth = 3; ctx.stroke();
          outlined(nm.slice(0, 8), x, y + 5 * uu, 13 * uu, '#fff'); ctx.restore(); ctx.globalAlpha = 1; return;
        }
        ctx.globalAlpha = gone ? .3 : 1;
        if (bomb && zonesOn && D.syn) { const k = KK(); ctx.fillStyle = 'rgba(255,150,40,.12)'; ctx.beginPath(); ctx.arc(x, y, 6 * k, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,60,.75)'; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.stroke(); ctx.setLineDash([]); }
        const r = (gdr ? 15 : sce.gk ? 15 : 11) * uu; if (sce.gk && !gone) { ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = sce.gc; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, 7); ctx.fill(); ctx.globalAlpha = .9; ctx.strokeStyle = sce.gc; ctx.lineWidth = 3 * uu; ctx.stroke(); ctx.restore(); } HOV.push({ ent: 1, id: e.id, sx: x, sy: y, rad: gaol && e._gi.pid ? Math.max(r + 4, 14 * uu * 1.9) : r + 4, n: gdr ? '감옥 간수 (쫄)' : sce.gk ? GCOLS[sce.gk][1] + ' ' + nm + ' · ' + GCOLS[sce.gk][2] : nm, gdr, bomb, gaol, pid: gaol && e._gi && e._gi.pid, boom: D.boom[e.id], hp: a[4] });
        if (gaol && e._gi.pid && jailNow.get(String(e._gi.pid)) === e && !dead0.has(e._gi.pid)) { ctx.globalAlpha = 1; return; } // 갇힌 사람 쪽에서 철창으로 그림
        ctx.fillStyle = gaol ? '#a9a6b8' : bomb ? '#ff9a3d' : gdr ? '#8d7a66' : sce.gc || '#b0637a';
        if (gaol) { ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(x - r, y - r, r * 2, r * 2); } else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
        if (!gaol && !bomb) { // 쫄: 보스처럼 눈 — 바라보는 쪽으로 눈이 쏠림 · 찌푸린 눈썹
          const hd = a[3] != null ? a[3] : null, fx = hd != null ? Math.sin(hd) : 0, fy = hd != null ? Math.cos(hd) : 0, [sx0, sy0] = toS(0, 0), [sx1, sy1] = toS(fx, fy), L0 = Math.hypot(sx1 - sx0, sy1 - sy0) || 1, ox = (sx1 - sx0) / L0, oy = (sy1 - sy0) / L0, er = r * .3;
          [-1, 1].forEach(sd => { const ex = x + sd * r * .38 + ox * r * .18, ey = y - r * .12 + oy * r * .18; ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
            ctx.fillStyle = '#0b0b0b'; ctx.beginPath(); ctx.arc(ex + ox * er * .45, ey + oy * er * .45, er * .5, 0, 7); ctx.fill();
            ctx.strokeStyle = '#0b0b0b'; ctx.lineWidth = Math.max(1.5, r * .12); ctx.beginPath(); ctx.moveTo(ex - sd * er * 1.1, ey - er * 1.5); ctx.lineTo(ex + sd * er * .9, ey - er * .95); ctx.stroke(); }); }
        let lbl = gaol ? (e._gi && e._gi.pid ? '감옥 · ' + String(nameOfId(e._gi.pid)).replace(/'$/, '') : '감옥') : bomb ? '폭탄' : gdr ? '쫄 · 간수' + (a[4] != null ? ' ' + Math.round(a[4]) + '%' : '') : (sce.gk ? GCOLS[sce.gk][1] + ' 골렘' : (n0 => n0.length > 9 ? n0.slice(0, 8) + '…' : n0)(nm.replace(/^타이탄의 /, ''))) + (a[4] != null && a[4] < 100 ? ' ' + Math.round(a[4]) + '%' : '');
        if (bomb && D.boom[e.id] && D.boom[e.id] >= t) { // 터지는 순서(지금 떠 있는 폭탄 중 몇 번째) + 남은 초
          const mine2 = D.boom[e.id], order = new Set(D.EN.filter(o => /폭탄|bomb/i.test(o.name || '') && D.boom[o.id] >= t && D.boom[o.id] - t < 20000 && D.pos[o.id][0][0] * 1000 <= t + 500).map(o => Math.round(D.boom[o.id] / 700))), rank = [...order].sort((a, b) => a - b).indexOf(Math.round(mine2 / 700)) + 1;
          ctx.font = `900 ${12 * uu}px ${FONT}`; ctx.fillStyle = '#2a1600'; ctx.textBaseline = 'middle'; ctx.fillText(String(rank), x, y + 0.5); ctx.textBaseline = 'alphabetic';
          lbl = `${rank}번 · ${((mine2 - t) / 1000).toFixed(1)}초`;
        }
        sce.lbl = lbl; outlined(lbl, x, y + r + 13 * uu, 11 * uu, gaol ? '#e3e0f0' : bomb ? '#ffcf99' : '#f0c6d2');
        ctx.globalAlpha = 1; });
      // 사람
      const deadD = new Map(D.deaths.filter(d => d.t <= t && t < d.rv).map(d => [d.id, d])), dead = new Set(deadD.keys()), side = Math.floor(t / 150) !== lastSide || force;
      const PR = 18 * uu, scrPos = new Map();
      // 지금 어그로 잡은 사람 (마지막 보스 평타 대상, 10초 넘게 평타가 없으면 그대로 유지)
      let agI = -1; for (let i = 0; i < D.agg.length; i++) { if (D.agg[i][0] > t) break; agI = i; }
      let agNow = agI >= 0 ? D.agg[agI][1] : null, agPrev = null, agAt = 0; if (agI >= 0) { for (let i = agI; i >= 0; i--) if (D.agg[i][1] !== agNow) { agPrev = D.agg[i][1]; agAt = D.agg[i + 1][0]; break; } }
      D.PL.forEach(p => {
        const dd = dead.has(p.id), a = at(D.pos[p.id], dd ? deadD.get(p.id).t : t); let [x, y] = toS(a[1], a[2]); const col = RC[p._role], mine = focus === String(p.id);
        const gA = ansG && t >= opt.ans.t - 7000 && t <= opt.ans.t + 5000 ? ansG : live && ghostCache.g;
        if (ghost && mine && gA && p._slot && gA.roles[p._slot]) { // 정답 자리 화살표: 내 자리 → 공략상 내 자리
          const q = gA.roles[p._slot], [gx, gy] = noteS(q), gm = Math.hypot((a[1] - D.cx) / D.R * 100 - q[0], (a[2] - D.cy) / D.R * 100 - q[1]) / 100 * D.R, ok = gm < 2.5;
          if (!dd) SC.ans = { x: D.cx + q[0] / 100 * D.R, y: D.cy + q[1] / 100 * D.R, px: a[1], py: a[2], ok, m: Math.round(gm) };
          ctx.globalAlpha = .95; ctx.strokeStyle = '#2e9e55'; ctx.lineWidth = 2.5 * uu; ctx.setLineDash([5 * uu, 4 * uu]); ctx.beginPath(); ctx.arc(gx, gy, PR * 1.25, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          if (!ok) { const L = Math.hypot(gx - x, gy - y) || 1, ux = (gx - x) / L, uy = (gy - y) / L, sx = x + ux * PR * 2.1, sy = y + uy * PR * 2.1, ex = gx - ux * PR * 1.35, ey = gy - uy * PR * 1.35;
            if (L > PR * 3.6) { ctx.strokeStyle = '#2e9e55'; ctx.lineWidth = 3 * uu; ctx.setLineDash([7 * uu, 5 * uu]); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]); const h = 9 * uu; ctx.fillStyle = '#2e9e55'; ctx.beginPath(); ctx.moveTo(ex + ux * h * .4, ey + uy * h * .4); ctx.lineTo(ex - ux * h - uy * h * .65, ey - uy * h + ux * h * .65); ctx.lineTo(ex - ux * h + uy * h * .65, ey - uy * h - ux * h * .65); ctx.closePath(); ctx.fill(); } }
          ctx.globalAlpha = 1; pill(ok ? '✓ 정답 자리' : '정답 자리 · ' + Math.round(gm) + 'm', gx, gy + PR * 1.25 + 12 * uu, '#2e9e55', '#fff', 12 * uu, 800); }
        ctx.globalAlpha = focus && !mine ? .3 : 1;
        if (mine) { ctx.fillStyle = 'rgba(120,170,255,.22)'; ctx.beginPath(); ctx.arc(x, y, PR * 2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#8ab4ff'; ctx.lineWidth = 2.5; ctx.stroke(); }
        // 맞는 순간 빨간 테두리
        const th = p.th || []; let hitNow = false; for (let i = th.length - 1; i >= 0; i--) { const age = t - th[i][0]; if (age < 0) continue; if (age > 260) break; hitNow = true; break; }
        if (!dd && a[3] != null) { const hx = x + Math.sin(a[3]) * PR * 1.55, hy = y + Math.cos(a[3]) * PR * 1.55; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx, hy, PR * .28, 0, Math.PI * 2); ctx.fill(); }
        const jl = !dd && jailNow.get(String(p.id));
        if (jl) { [x, y] = toS(jl._gi.pin[0], jl._gi.pin[1]); // 갇힌 동안은 위치 기록이 끊겨서 감옥 자리에 고정
 const r2 = PR * 1.65; ctx.fillStyle = 'rgba(170,166,190,.35)'; ctx.fillRect(x - r2, y - r2, r2 * 2, r2 * 2); ctx.strokeStyle = '#d9d6e8'; ctx.lineWidth = 3.5; ctx.strokeRect(x - r2, y - r2, r2 * 2, r2 * 2); ctx.lineWidth = 2; ctx.beginPath(); [-0.5, 0, 0.5].forEach(f => { ctx.moveTo(x + f * r2, y - r2); ctx.lineTo(x + f * r2, y + r2); }); ctx.stroke(); const ghp = hpStep(D.pos[jl.id], t); pill('🔒 감옥' + (ghp != null ? ' ' + Math.round(ghp) + '%' : ''), x, y - r2 - 11 * uu, '#e4e1f2', '#1c1a24', 12 * uu, 900); }
        HOV.push({ ent: 2, sx: x, sy: y, rad: PR + 3, p, dd, hp: a[4], jl: !!jl });
        scrPos.set(String(p.id), [x, y]);
        SC.pl.push({ db: dd ? [] : dbNow(p, t), id: String(p.id), x: jl ? jl._gi.pin[0] : a[1], y: jl ? jl._gi.pin[1] : a[2], h: a[3], role: p._role, slot: p._slot || '', name: String(p.name || '').replace(/'$/, ''), job: JOBK[p.job] || '', dd, jl: !!jl, hit: hitNow, me: !!p.me, fo: mine, hp: a[4], sd: dd ? t - deadD.get(p.id).t : null, sr: (() => { const r = D.deaths.find(d => d.id === p.id && d.rv <= t && t - d.rv < 1600); return r ? t - r.rv : null; })() }); // sd=죽은 지 몇 ms(영혼 나감), sr=부활한 지 몇 ms(영혼 들어옴)
        ctx.fillStyle = dd ? '#6d6a78' : col; ctx.beginPath(); ctx.arc(x, y, p.me ? PR * 1.12 : PR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hitNow && !dd ? '#ff3b4d' : '#fff'; ctx.lineWidth = hitNow && !dd ? 4.5 : p.me ? 3.5 : 2.5; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${13.5 * uu}px ${FONT}`; ctx.fillStyle = dd ? '#d0cdd8' : '#fff'; ctx.fillText(dd ? '✕' : (p._slot || JOBK[p.job] || ''), x, y + 0.5);
        if (namesOn || mine) pill(mine ? String(p.name || '').replace(/'$/, '').slice(0, 7) : (Array.from(String(p.name || '').replace(/'$/, ''))[0] || ''), x, y + PR + 9 * uu, dd ? 'rgba(80,78,90,.9)' : 'rgba(12,10,18,.8)', dd ? '#bbb' : '#fff', 10.5 * uu, 800);
        ctx.textBaseline = 'alphabetic';
        if (!dd) {
          // 맞은 공격: 기술 이름·피해가 위로 떠오름 (평타는 집중 보기일 때만)
          let fl = 0;
          for (let i = th.length - 1; i >= 0; i--) {
            const h = th[i], age = t - h[0]; if (age < 0) continue; if (age > 1800) break;
            const nm = String(D.ab[h[1]] || ''), auto = !nm || /^(공격|attack)$|ＡＡ|\/AA/i.test(nm);
            if (fl > 2 || (auto && !mine) || h[2] < 1) continue;
            ctx.globalAlpha = Math.max(0, 1 - age / 1800) * (focus && !mine ? .3 : 1);
            outlined(auto ? `-${h[2]}` : `${nm} -${h[2]}`, x, y - PR - 8 * uu - age / 1800 * 26 * uu - fl * 15 * uu, (auto ? 11 : 13) * uu, auto ? '#ffb3b8' : '#ff5c6c');
            ctx.globalAlpha = focus && !mine ? .3 : 1; fl++;
          }
          // 방금 누른 기술(켰을 때만)
          if (mine) { const cs = p.casts || [], L = []; for (let i = cs.length - 1; i >= 0 && L.length < 4; i--) { if (cs[i][0] > t) continue; if (t - cs[i][0] > 4000) break; if (cs[i][2]) L.push(cs[i]); }
            const fs = 12 * uu, sz = 20 * uu, gap = 22 * uu; let yy = y + PR + (namesOn || mine ? 30 : 16) * uu;
            L.forEach((c, k) => { const age = t - c[0], im = imgOf(c[1]), nm = String(c[2]).slice(0, 12); ctx.font = `800 ${fs}px ${FONT}`; const tw = ctx.measureText(nm).width, w = tw + (im ? sz + 5 * uu : 0) + 14 * uu, x0 = x - w / 2, pop = age < 180 ? 1 + .25 * (1 - age / 180) : 1;
              ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (4000 - age) / 900)) * (k ? .78 : 1); ctx.translate(x, yy); ctx.scale(pop, pop); ctx.translate(-x, -yy);
              ctx.fillStyle = k ? 'rgba(14,12,22,.78)' : 'rgba(30,60,140,.92)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, yy - sz / 2 - 3 * uu, w, sz + 6 * uu, 7 * uu) : ctx.rect(x0, yy - sz / 2 - 3 * uu, w, sz + 6 * uu); ctx.fill();
              if (!k) { ctx.strokeStyle = '#8ab4ff'; ctx.lineWidth = 1.5; ctx.stroke(); }
              if (im) ctx.drawImage(im, x0 + 4 * uu, yy - sz / 2, sz, sz);
              ctx.fillStyle = k ? '#cfd6ea' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(nm, x0 + (im ? sz + 9 * uu : 7 * uu) + tw / 2, yy + 1); ctx.textBaseline = 'alphabetic'; ctx.restore(); yy += gap; });
            const spl = SC.pl[SC.pl.length - 1]; if (spl && L.length) { spl.cas = L.map(c => ({ id: c[1], n: String(c[2]), u: ICO(c[1]), a: t - c[0] })); spl.ca = spl.cas[0]; } }
          else if (castsOn) { const cs = p.casts || []; let lc = null; for (let i = cs.length - 1; i >= 0; i--) { if (cs[i][0] <= t) { if (t - cs[i][0] < 1400) lc = cs[i]; break; } } if (lc && lc[2]) { const yy = y + PR + (namesOn || mine ? 24 : 12) * uu, im = imgOf(lc[1]), sz = 16 * uu; ctx.font = `700 ${10.5 * uu}px ${FONT}`; const tw = ctx.measureText(String(lc[2]).slice(0, 10)).width, x0 = x - (tw + (im ? sz + 3 : 0)) / 2;
              if (im) { ctx.drawImage(im, x0, yy - sz / 2 - 3 * uu, sz, sz); } outlined(String(lc[2]).slice(0, 10), x0 + (im ? sz + 3 : 0) + tw / 2, yy + 1, 10.5 * uu, '#cfe3ff', 700);
              const spl = SC.pl[SC.pl.length - 1]; if (spl) spl.ca = { id: lc[1], n: String(lc[2]), u: ICO(lc[1]), a: t - lc[0] }; } }
          // 실수 디버프
          const db = (p.dbf || []).filter(d => !DBX.test(d.n || '') && (d.b || []).some(q => q[0] <= t && t <= q[1]));
          if (db.length) { ctx.fillStyle = '#b07bff'; ctx.beginPath(); ctx.arc(x + PR * .8, y - PR * .8, 5.5 * uu, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
          if (side) { const R0 = rows.get(String(p.id)); if (R0) { const k = (jl ? ['🔒 감옥에 갇힘'] : []).concat(db.map(d => d.n)).join(' · '); if (R0.stk !== k) { R0.stk = k; R0.st.textContent = k ? (k.startsWith('🔒') ? k : '⚠ ' + k) : ''; } } }
        } else if (side) { const R0 = rows.get(String(p.id)); if (R0 && R0.stk) { R0.stk = ''; R0.st.textContent = ''; } }
        ctx.globalAlpha = 1;
        if (side) { const R0 = rows.get(String(p.id)); if (R0) { const hp = dd ? 0 : Math.round(a[4] != null ? a[4] : 100); if (R0.dead !== dd) { R0.r.classList.toggle('dead', dd); R0.dead = dd; } if (R0.hp !== hp) { R0.u.style.width = Math.max(0, Math.min(100, hp)) + '%'; R0.u.style.background = hp < 30 ? '#d6113f' : hp < 60 ? '#e58a00' : '#2e9e55'; R0.hp = hp; } } }
      });
      // 어그로 별: 탱교하면 ① 이전 탱커 머리 위로 튀어오르고 ② 꼬리를 남기며 포물선으로 날아가 ③ 새 탱커에 '쿵' 착지 (총 1.4초)
      if (agNow && scrPos.has(agNow)) { const STAR = (cx, cy, r1, rot, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(rot); ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r1 * .45 : r1, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); };
        const off = PR * 1.0, base = 13 * uu, [nx, ny] = scrPos.get(agNow), ms = t - agAt, fly = agPrev && scrPos.has(agPrev) && ms >= 0 && ms < 1400;
        let cx2 = nx - off, cy2 = ny - off, r1 = base, rot = 0;
        if (fly) { const [px, py] = scrPos.get(agPrev), ax = px - off, ay = py - off, bx2 = nx - off, by2 = ny - off, dist = Math.hypot(bx2 - ax, by2 - ay), hgt = Math.max(40 * uu, dist * .45);
          const path = q => { const e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; return [ax + (bx2 - ax) * e, ay + (by2 - ay) * e - Math.sin(e * Math.PI) * hgt]; };
          if (ms < 300) { const q = ms / 300; cx2 = ax; cy2 = ay - Math.sin(q * Math.PI / 2) * 12 * uu; r1 = base * (1 + .35 * q); rot = q * .6;  // ① 튀어오름
            ctx.save(); ctx.globalAlpha = .5 * (1 - q); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, PR + 6 * uu * q, 0, 7); ctx.stroke(); ctx.restore(); }
          else if (ms < 1100) { const q = (ms - 300) / 800; for (let k = 6; k >= 1; k--) { const qq = q - k * .035; if (qq > 0) { const [tx, ty] = path(qq); STAR(tx, ty, base * 1.35 * (1 - k * .11), 0, .35 * (1 - k / 7)); } }  // ② 꼬리
            [cx2, cy2] = path(q); r1 = base * 1.35; rot = .6 + q * Math.PI * 2; ctx.save(); ctx.globalAlpha = .35; ctx.setLineDash([4 * uu, 5 * uu]); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k <= 24; k++) { const [tx, ty] = path(k / 24); k ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty); } ctx.stroke(); ctx.restore(); }
          else { const q = (ms - 1100) / 300; r1 = base * (1.35 - .35 * q + Math.sin(q * Math.PI) * .25);  // ③ 착지 + 퍼지는 고리
            ctx.save(); ctx.globalAlpha = .8 * (1 - q); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3 * uu * (1 - q) + 1; ctx.beginPath(); ctx.arc(nx, ny, PR + 4 * uu + 22 * uu * q, 0, 7); ctx.stroke(); ctx.restore(); }
          if (ms > 200 && ms < 1300) { ctx.save(); ctx.globalAlpha = Math.min(1, (1300 - ms) / 200); pill('🛡 탱교', (scrPos.get(agPrev)[0] + nx) / 2, Math.min(scrPos.get(agPrev)[1], ny) - hgt * .6 - 18 * uu, 'rgba(90,64,0,.92)', '#ffe48a', 13 * uu, 900); ctx.restore(); } }
        STAR(cx2, cy2, r1, rot, 1); HOV.push({ ent: 3, sx: cx2, sy: cy2, rad: r1 + 2, nm: D.agMainNm, col: '#ffd23f' }); SC.ag = agNow; SC.agP = fly ? agPrev : null; SC.agMs = ms; }
      // 쫄몹 어그로: 몹마다 색이 다른 작은 별 (최근 8초 안에 평타를 친 몹만, 같은 사람에게 여러 개면 옆으로 나란히)
      { const cnt = new Map(); if (agNow) cnt.set(agNow, 1); SC.agX = [];
        (D.aggX || []).forEach(X => { let j = -1; for (let i = 0; i < X.L.length; i++) { if (X.L[i][0] > t) break; j = i; } if (j < 0 || t - X.L[j][0] > 8000) return; const who = X.L[j][1]; if (!scrPos.has(who)) return;
          const k = cnt.get(who) || 0; cnt.set(who, k + 1); const [px, py] = scrPos.get(who), r1 = 10 * uu, sx = px - PR + k * r1 * 1.9, sy = py - PR * 1.0;
          ctx.save(); ctx.translate(sx, sy); ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r1 * .45 : r1, an = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fillStyle = X.col; ctx.fill(); ctx.strokeStyle = '#1a1a2a'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
          HOV.push({ ent: 3, sx, sy, rad: r1 + 2, nm: X.nm, col: X.col, sub: 1 }); SC.agX.push({ id: who, col: X.col, n: X.nm }); }); }
      // 보스 시전바: 보스 바로 아래 (이름 · 남은 초 · 진행 막대)
      if (bossXY && castsNow.length) { const [bx, by, bR] = bossXY, H = 28 * uu, fs = 16 * uu; ctx.globalAlpha = 1; ctx.font = `900 ${fs}px ${FONT}`; const W = Math.min(w - 12, Math.max(170 * uu, ...castsNow.slice(0, 2).map(b => ctx.measureText(LB(b.n) + (b.cnt > 1 ? ' ×' + b.cnt : '')).width + 70 * uu)));
        castsNow.slice(0, 2).forEach((b, i) => { const x0 = Math.max(6, Math.min(w - W - 6, bx - W / 2)), nB = Math.min(2, castsNow.length), up = by - bR - 30 * uu - nB * (H + 3 * uu) > 4, y0 = up ? by - bR - 30 * uu - (i + 1) * H - i * 3 * uu : by + bR + 30 * uu + i * (H + 3 * uu), u = b.e ? Math.min(1, (t - b.s) / Math.max(1, b.e - b.s)) : 1;
          ctx.fillStyle = 'rgba(14,12,20,.9)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, W, H, 8) : ctx.rect(x0, y0, W, H); ctx.fill();
          ctx.fillStyle = 'rgba(255,154,61,.45)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, W * u, H, 8) : ctx.rect(x0, y0, W * u, H); ctx.fill();
          if (i === 0) { const tx = Math.max(x0 + 12, Math.min(x0 + W - 12, bx)); ctx.fillStyle = '#ff9a3d'; ctx.beginPath(); if (up) { ctx.moveTo(tx - 7 * uu, y0 + H); ctx.lineTo(tx + 7 * uu, y0 + H); ctx.lineTo(tx, y0 + H + 8 * uu); } else { ctx.moveTo(tx - 7 * uu, y0); ctx.lineTo(tx + 7 * uu, y0); ctx.lineTo(tx, y0 - 8 * uu); } ctx.fill(); }
          ctx.strokeStyle = '#ff9a3d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, W, H, 8) : ctx.rect(x0, y0, W, H); ctx.stroke();
          ctx.font = `900 ${fs}px ${FONT}`; ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
          let nmT = LB(b.n) + (b.cnt > 1 ? ' ×' + b.cnt : ''); 
          ctx.fillText(nmT, x0 + 7 * uu, y0 + H / 2 + 1); if (b.e) { ctx.textAlign = 'right'; ctx.fillStyle = '#ffd7a8'; ctx.fillText(((b.e - t) / 1000).toFixed(1) + '초', x0 + W - 7 * uu, y0 + H / 2 + 1); }
          ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; }); ctx.globalAlpha = 1; }
      // 선(테더): 생긴 뒤 10초 동안 두 대상 사이 노란 선
      D.te.forEach(q => { const age = t - q[0], end = q._e || q[0] + 10000; if (age < 0 || t > end) return; const a = posAt2(q[1], t), b = posAt2(q._to && q._to !== String(q[2]) && t > end - 1700 ? q._to : q[2], t); if (!a || !b) return; SC.te.push({ a, b, f: Math.min(1, (end - t) / (q._e ? 400 : 1500)) }); const [ax, ay] = toS(a[0], a[1]), [bx, by] = toS(b[0], b[1]);
        ctx.globalAlpha = Math.min(1, (10000 - age) / 1500); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 4 * uu; ctx.setLineDash([10 * uu, 6 * uu]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; });
      // 머리 위 징: 6초 동안 대상 머리 위 표시
      // 머리 위 징: 뒤따르는 기술의 성격(기술 성격표)으로 색·모양을 나눔 — 뭉치기(초록·화살표 모임) · 산개(보라·퍼짐) · 탱버(빨강·방패) · 대상 지정/피하기(주황·과녁) · 모름(노랑)
      D.mk.forEach(q => { const age = t - q[0], h = q[3], end = h ? Math.max(h.t - q[0] + 600, 2500) : 6000; if (age < 0 || age > end) return; const a = posAt2(q[1], t); if (!a) return;
        const K = mkKind(q), rem = h ? (h.t - t) / 1000 : null, txt = h ? `${K.ic} ${K.lb ? K.lb + ' · ' : ''}${LB(h.n)}${rem > 0 ? ' ' + rem.toFixed(1) : ''}` : `${K.ic} 징`;
        SC.mk = SC.mk || []; SC.mk.push({ id: String(q[1]), s: txt, c: K.c, k: K.k }); const [x, y] = toS(a[0], a[1]);
        ctx.globalAlpha = Math.min(1, (end - age) / 500); const pr = PR + (6 + 3 * Math.sin(t / 140)) * uu; ctx.strokeStyle = K.c; ctx.lineWidth = 3.5 * uu; ctx.beginPath(); ctx.arc(x, y, pr, 0, 7); ctx.stroke();
        mkGlyph(K.k, x, y, pr, K.c, t);
        ctx.fillStyle = K.c; ctx.beginPath(); ctx.moveTo(x, y - PR - 8 * uu); ctx.lineTo(x - 8 * uu, y - PR - 20 * uu); ctx.lineTo(x + 8 * uu, y - PR - 20 * uu); ctx.closePath(); ctx.fill();
        pill(txt, x, y - PR - 34 * uu, K.c, K.fg, 14 * uu, 900); ctx.globalAlpha = 1; });
      // 기믹 실수: 3초 동안 머리 위 빨간 경고 (멈춤 켜면 그 순간에 멈춤)
      D.mx.forEach(m => { const age = t - m.t; if (age < 0 || age > 3000) return; const a = posAt2(m.id, t); if (!a) return;
        const txt = m.db ? `⚠ ${LB(m.n)}` : `⚠ 실수 · ${LB(m.n)}`, up = (SC.mk || []).some(o => o.id === m.id) ? 26 * uu : 0;
        SC.mk = SC.mk || []; SC.mk.push({ id: m.id, s: txt, mx: 1 }); const [x, y] = toS(a[0], a[1]);
        ctx.globalAlpha = Math.min(1, (3000 - age) / 500); const q = Math.min(1, age / 400); ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 4 * uu * (1 - q) + 2; ctx.beginPath(); ctx.arc(x, y, PR + (4 + 16 * q) * uu, 0, 7); ctx.stroke();
        pill(txt, x, y - PR - 34 * uu - up, '#ff4d5e', '#fff', 14 * uu, 900); ctx.globalAlpha = 1; });
      // 사망 강조: 쓰러진 자리에 퍼지는 빨간 고리 + 이름·기술 (5초)
      let ban = null;
      D.deaths.forEach(d => {
        const age = t - d.t; if (age < 0 || age > 5000) return;
        const p = D.PL.find(q => q.id === d.id); if (!p) return;
        const a = at(D.pos[p.id], d.t), [x, y] = toS(a[1], a[2]), k = age / 5000;
        for (let i = 0; i < 2; i++) { const kk = (k * 2 + i * 0.5) % 1; ctx.globalAlpha = (1 - kk) * 0.9; ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x, y, PR + kk * 40 * uu, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1; pill(`✕ ${d.name} · ${LB(d.by || '')}`, x, y - PR - 18 * uu, '#e5484d', '#fff', 12.5 * uu, 900);
        ban = d;
      });
      const bt = ban ? `✕ ${mmss(ban.t)} ${ban.name} — 「${ban.by}」${ban.why ? `<small>${esc(ban.why)}</small>` : ''}` : '';
      if (banEl._k !== bt) { banEl._k = bt; banEl.innerHTML = ban ? `<b>✕ ${mmss(ban.t)} ${esc(ban.name)}</b> <button type="button" class="abk" data-ab="${esc(ban.by)}" title="누르면 이 기믹 공략">${esc(LB(ban.by))} 📖</button>${ban.why ? `<small>${esc(ban.why)}</small>` : ''}` : ''; banEl.style.opacity = ban ? 1 : 0; }
      if (side) {
        lastSide = Math.floor(t / 150);
        const tm = `${mmss(t)} / ${mmss(D.dur)}`; if (tmEl.textContent !== tm) tmEl.textContent = tm;
        if (document.activeElement !== rng) rng.value = t; { const f = Math.max(0, Math.min(1, t / (D.dur || 1))); phEl.style.left = `calc(${(f * 100).toFixed(3)}% + ${((0.5 - f) * 16).toFixed(2)}px)`; rng.style.setProperty('--f', `calc(${(f * 100).toFixed(3)}% + ${((0.5 - f) * 16).toFixed(2)}px)`); } // 기본 슬라이더 점(16px)은 양 끝에서 반지름만큼 안쪽까지만 감 → 흰 줄도 똑같이
        const evs = D.deaths.filter(d => d.t <= t && t - d.t < 20000).map(d => `<div class="evd"><b>${mmss(d.t)} ${esc(d.name)} 사망</b> ← <button type="button" class="abk" data-ab="${esc(d.by)}" title="누르면 이 기믹 공략">${esc(LB(d.by))} 📖</button></div>`).concat(D.casts.filter(x => x.t <= t && t - x.t < 15000 && !/^unknown_/.test(x.n || '')).slice(-5).reverse().map(x => `<div>${mmss(x.t)} 보스 시전 「${esc(x.n)}」</div>`));
        // 파티 절반 이상에게 걸린 버프(시너지·파티 경감)
        const bc = new Map(); D.PL.forEach(p => (p.buffs || []).forEach(b => { if ((b.b || []).some(q => q[0] <= t && t <= q[1])) bc.set(b.n, (bc.get(b.n) || 0) + 1); }));
        const pb = [...bc].filter(([, n]) => n >= Math.max(3, Math.ceil(D.PL.length / 2))).map(([n]) => n);
        // 파티창: 지금 걸린 버프·디버프 아이콘 (남은 초) — 마우스 올리면 이름·효과
        D.PL.forEach(p => { const R0 = rows.get(String(p.id)); if (!R0) return; const on = [];
          [[p.buffs, 0], [p.dbf, 1]].forEach(([L, bad]) => (L || []).forEach(b => { const q = (b.b || []).find(z => z[0] <= t && t <= z[1]); if (q) on.push({ id: b.id, n: b.n, bad, s0: q[0], left: bad ? dLeft(b, q, t) : Math.ceil((q[1] - t) / 1000) }); }));
          on.sort((a, b) => b.bad - a.bad || a.s0 - b.s0 || String(a.id).localeCompare(String(b.id))); const k = on.map(o => o.id + ':' + o.s0).join(',');
          // 아이콘 줄은 버프가 새로 걸리거나 풀릴 때만 다시 만들고, 남은 초만 바뀌면 숫자만 고침 (깜빡임 방지)
          if (k === R0.bfk) { const it = R0.bf.children; on.slice(0, 12).forEach((o, j) => { const n = it[j]; if (!n) return; const sm = n.lastElementChild, tx = o.left > 99 ? '' : String(o.left); if (sm && sm.textContent !== tx) sm.textContent = tx; n.dataset.r = o.left + '초 남음'; }); }
          else { R0.bfk = k; R0.bf.innerHTML = on.slice(0, 12).map(o => { const u = o.id ? ICO(o.id, true) : null; return `<i class="${o.bad ? 'bd' : ''}" data-st="${o.id || ''}" data-n="${esc(o.n)}" data-k="${o.bad ? '디버프' : '버프'}" data-r="${o.left}초 남음">${u ? `<img src="${esc(u)}" alt="" onerror="window.JamIconErr&&JamIconErr(this)">` : `<span>${esc(String(o.n).slice(0, 2))}</span>`}<small>${o.left > 99 ? '' : o.left}</small></i>`; }).join(''); } });
        // 「지금」 카드: 시전 중인 기술 · 남은 초 · 공략 한 줄 · 다음/그다음
        const cn = castsNow[0], up = D.casts.filter(x => x.t > t && (!cn || x.n !== cn.n)).slice(0, 2), c2 = cn ? cardTxt(cn.n) : (up[0] ? cardTxt(up[0].n) : null);
        const u0 = cn && cn.e ? Math.min(1, (t - cn.s) / Math.max(1, cn.e - cn.s)) : 0;
        const nxh = (cn ? `<div class="k">지금 시전 중</div><div class="nm2">${esc(LB(cn.n))}${cn.cnt > 1 ? ` ×${cn.cnt}` : ''}${cn.e ? `<em></em>` : ''}</div><div class="cbar"><i style="width:${(u0 * 100).toFixed(2)}%"></i></div>`
            : up[0] ? `<div class="k">다음 기믹</div><div class="nm2 wait">${esc(LB(up[0].n))}<em>${((up[0].t - t) / 1000).toFixed(0)}초 뒤</em></div>` : `<div class="k">다음 기믹</div><div class="nm2 wait">—</div>`)
          + (c2 && c2.s ? `<div class="tipl">📖 ${esc(c2.s)}</div>` : '')
          + (cn && up.length ? `<div class="nx2">${up.map((x, k) => `<div>${k ? '그다음' : '다음'}<b>${esc(LB(x.n))} · ${((x.t - t) / 1000).toFixed(0)}초</b></div>`).join('')}</div>` : '')
          + (pb.length ? `<div class="pbf">파티 버프 <b>${pb.map(esc).join(' · ')}</b></div>` : '');
        if (nxEl._k !== nxh) { nxEl._k = nxh; nxEl.innerHTML = nxh; }
        // 작은 창(장면 보기 · PPT)에서는 옆 칸이 없으니 → 판 위쪽 가운데에 「지금 쓰는 기술」을 크게
        if (jrp.classList.contains('mini')) { let cb = stEl.querySelector('.cban'); if (!cb) { cb = document.createElement('div'); cb.className = 'cban'; stEl.appendChild(cb); }
          const ch = cn ? `<b>${esc(LB(cn.n))}${cn.cnt > 1 ? ` ×${cn.cnt}` : ''}</b>${cn.e ? `<em>${Math.max(0, (cn.e - t) / 1000).toFixed(1)}초</em>` : ''}<i><u style="width:${(u0 * 100).toFixed(1)}%"></u></i>`
            : up[0] && up[0].t - t < 8000 ? `<small>다음</small><b class="w">${esc(LB(up[0].n))}</b><em>${((up[0].t - t) / 1000).toFixed(0)}초 뒤</em>` : '';
          if (cb._k !== ch) { cb._k = ch; cb.innerHTML = ch; cb.hidden = !ch; } }
        if (focus) { const p = D.PL.find(q => String(q.id) === focus); if (p) {
          const hs = (p.th || []).filter(h => h[0] <= t && t - h[0] < 10000).slice(-6).reverse().map(h => `${mmss(h[0])} ${esc(D.ab[h[1]] || '공격')} <b>-${h[2]}</b>`);
          const cs = (p.casts || []).filter(c => c[0] <= t && t - c[0] < 10000).slice(-6).reverse().map(c => esc(c[2] || ''));
          const db = (p.dbf || []).filter(d => (d.b || []).some(q => q[0] <= t && t <= q[1])).map(d => esc(d.n));
          evs.unshift(`<div class="fo-h"><b>${esc(p.name)}</b> 최근 10초 · 다시 누르면 해제<br>맞음: ${hs.join(' · ') || '없음'}<br>누름: ${cs.join(' → ') || '없음'}${db.length ? `<br>디버프: ${db.join(' · ')}` : ''}</div>`);
        } }
        const k2 = evs.join(''); if (k2 !== evKey) { evKey = k2; evEl.innerHTML = k2 || '<div>-</div>'; }
        if (opt.onTime) opt.onTime(t);
      }
      // 「지금」 카드 시전 게이지는 매 프레임 부드럽게
      { const cn = castsNow[0], bar = nxEl.querySelector('.cbar i'); if (bar && cn && cn.e) { const u0 = Math.min(1, Math.max(0, (t - cn.s) / Math.max(1, cn.e - cn.s))); bar.style.width = (u0 * 100).toFixed(2) + '%'; const em = nxEl.querySelector('.nm2 em'); if (em) em.textContent = Math.max(0, (cn.e - t) / 1000).toFixed(1) + '초 뒤'; } }
      if (SHK > .3 && !v3) cv.style.transform = `translate(${(Math.random() - .5) * SHK}px,${(Math.random() - .5) * SHK}px)`; else if (cv.style.transform) cv.style.transform = '';
      if (v3) { SC.casts = castsNow; SC.t = t; v3.update(SC); }
    }
    function loop(now) {
      raf = requestAnimationFrame(loop); drawInk(now);
      if (!play) { last = now; return; }
      const dt = Math.min(100, now - (last || now)); last = now; // 탭이 멈췄다 돌아와도 한 번에 튀지 않게
      if (now < holdUntil) { draw(); return; }
      const t1 = Math.min(D.dur, t + dt * speed * (boost ? 2 : 1));
      // 보스 기술마다 멈춤 (꾹 눌러 2배로 보는 중에도 멈춤 → 손을 떼도 멈춘 채로)
      if (stopAtSkill) { const c = D.casts.find(x => x.t > t && x.t <= t1); if (c) { t = c.t; play = false; if (boost) { boost = false; spWas = false; skStop = true; } ppB.textContent = '▶'; draw(true); return; } }
      // 기믹 실수마다 멈춤 (머리 위 노란 표시와 같이)
      if (stopAtMist && D.mx.length) { const m = D.mx.find(x => x.t > t && x.t <= t1); if (m) { t = m.t; mxNow = m; play = false; if (boost) { boost = false; spWas = false; skStop = true; } ppB.textContent = '▶'; draw(true); return; } }
      // 사망 순간에 1.2초 멈춤
      if (stopAtDeath || opt.pauseDeath) { const d = D.deaths.find(x => x.t > t && x.t <= t1); if (d) { t = d.t; if (opt.pauseDeath) { play = false; if (boost) { boost = false; spWas = false; } ppB.textContent = '▶'; draw(true); return; } holdUntil = now + 1200; draw(true); return; } } // pauseDeath = 죽는 순간 완전히 멈춤(▶ 누르면 이어서)
      t = t1;
      if (t >= D.dur) { play = false; ppB.textContent = '▶'; }
      draw();
    }
    el.querySelector('.sk').addEventListener('change', e => { stopAtSkill = e.target.checked; });
    el.querySelector('.mxs').addEventListener('change', e => { stopAtMist = e.target.checked; try { localStorage.setItem('jamkeon.rp.mx', stopAtMist ? '1' : '0'); } catch (x) {} });
    ppB.addEventListener('click', () => { play = !play; if (t >= D.dur) t = 0; ppB.textContent = play ? '❚❚' : '▶'; });
    el.querySelectorAll('.sp').forEach(b => b.addEventListener('click', () => { speed = +b.dataset.v; el.querySelectorAll('.sp').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
    
    el.addEventListener('click', e => { const b = e.target.closest('.abk'); if (!b) return; e.stopPropagation(); play = false; ppB.textContent = '▶'; if (window.JamNoteLink && window.JamNoteLink.show) window.JamNoteLink.show(opt.zone, b.dataset.ab, el); });
    el.querySelector('.zn').addEventListener('change', e => { zonesOn = e.target.checked; draw(true); });
    el.querySelector('.sd').addEventListener('change', e => { stopAtDeath = e.target.checked; });
    el.querySelector('.nm').addEventListener('change', e => { namesOn = e.target.checked; draw(true); });
    el.querySelector('.cs').addEventListener('change', e => { castsOn = e.target.checked; draw(true); });
    rng.addEventListener('input', () => { t = +rng.value; draw(true); });
    if (focus) el.querySelectorAll('.rpl .p').forEach(x => x.classList.toggle('fo', x.dataset.id === focus));
    el.querySelectorAll('.rpl .p').forEach(r => r.addEventListener('click', () => { focus = focus === r.dataset.id ? null : r.dataset.id; el.querySelectorAll('.rpl .p').forEach(x => x.classList.toggle('fo', x.dataset.id === focus)); evKey = ''; draw(true); }));
    el.querySelectorAll('.trk i.cb2').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); t = Math.max(0, +b.dataset.t - 1000); draw(true); }));
    // 키보드: 스페이스 재생/멈춤 · ←→ 5초 · , . 1초
    // 키보드: 스페이스 = 재생/멈춤 (꾹 누르면 누르는 동안 2배) · ←→ 5초 · , . 1초. 옵션 버튼에 커서가 있어도 스페이스는 재생에만 씀
    const keyOk = e => { if (!el.isConnected) { off(); return false; } if (document.getElementById('jnl-pop')) return false; const a = document.activeElement || {}; if (/TEXTAREA|SELECT/.test(a.tagName || '') || (a.tagName === 'INPUT' && !/checkbox|range|radio|button/.test(a.type))) return false; if (a.isContentEditable) return false; return el.offsetParent !== null || jrp.classList.contains('fsm'); };
    const onKey = e => { if (!keyOk(e)) return;
      if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); e.stopPropagation(); if (e.repeat) return;
        spDown = performance.now(); spWas = play; clearTimeout(spTimer);
        spTimer = setTimeout(() => { boost = true; if (!play) { play = true; if (t >= D.dur) t = 0; } ppB.textContent = '⏩'; }, 280); return; }
      const k = e.key; let used = true; if (k === 'ArrowRight') t = Math.min(D.dur, t + 5000); else if (k === 'ArrowLeft') t = Math.max(0, t - 5000); else if (k === '.') t = Math.min(D.dur, t + 1000); else if (k === ',') t = Math.max(0, t - 1000); else used = false;
      if (used) { e.preventDefault(); draw(true); } };
    const onKeyUp = e => { if (!(e.key === ' ' || e.code === 'Space') || !keyOk(e)) return; e.preventDefault(); e.stopPropagation(); clearTimeout(spTimer);
      if (boost) { boost = false; play = spWas; ppB.textContent = play ? '❚❚' : '▶'; } else if (skStop) { /* 꾹 누르는 중 보스 기술에서 멈춤 → 뗄 때는 그대로 멈춤 */ } else if (spDown) ppB.click(); skStop = false; spDown = 0; };
    const off = () => { document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKeyUp, true); };
    document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKeyUp, true);
    // 옵션은 마우스로만: 누른 뒤 포커스를 빼서 스페이스가 옵션을 바꾸지 않게
    el.querySelectorAll('.opt input[type=checkbox], .ctl button, .stl button').forEach(x => x.addEventListener('click', () => setTimeout(() => x.blur(), 0)));
    el.querySelectorAll('.trk b.dm').forEach(b => b.addEventListener('click', () => { t = Math.max(0, +b.dataset.t - 3000); draw(true); }));
    // Shift + 끌기 = 강조펜 (빨간 빛 선, 손 떼면 0.7초 뒤 사라짐) · 2D·3D 둘 다
    const inkCv = el.querySelector('canvas.ink'), ictx = inkCv.getContext('2d'), strokes = []; let curStroke = null, inkW = 0, inkH = 0;
    const inkPt = e => { const r = stEl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    stEl.addEventListener('pointerdown', e => { if (!e.shiftKey || e.button > 0 || e.target.closest('.stl')) return; e.preventDefault(); e.stopImmediatePropagation(); tipEl.hidden = true;
      curStroke = { pts: [inkPt(e)], end: 0 }; strokes.push(curStroke); try { stEl.setPointerCapture(e.pointerId); } catch (e2) { } }, true);
    stEl.addEventListener('pointermove', e => { if (!curStroke) return; e.stopImmediatePropagation(); const p = inkPt(e), l = curStroke.pts[curStroke.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 1.5) curStroke.pts.push(p); }, true);
    const penUp = e => { if (!curStroke) return; e.stopImmediatePropagation(); curStroke.end = performance.now(); curStroke = null; };
    stEl.addEventListener('pointerup', penUp, true); stEl.addEventListener('pointercancel', penUp, true);
    function drawInk(now) {
      if (!strokes.length && !inkCv._d) return; const r = stEl.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      if (r.width !== inkW || r.height !== inkH) { inkW = r.width; inkH = r.height; inkCv.width = inkW * d; inkCv.height = inkH * d; }
      ictx.setTransform(d, 0, 0, d, 0, 0); ictx.clearRect(0, 0, inkW, inkH); inkCv._d = strokes.length > 0;
      for (let i = strokes.length - 1; i >= 0; i--) { const st = strokes[i], a = st.end ? 1 - (now - st.end) / 700 : 1; if (a <= 0) { strokes.splice(i, 1); continue; }
        if (st.pts.length < 2) { ictx.globalAlpha = a; ictx.fillStyle = '#ff3b30'; ictx.beginPath(); ictx.arc(st.pts[0][0], st.pts[0][1], 4, 0, 7); ictx.fill(); continue; }
        const path = () => { ictx.beginPath(); ictx.moveTo(st.pts[0][0], st.pts[0][1]); for (let k = 1; k < st.pts.length - 1; k++) ictx.quadraticCurveTo(st.pts[k][0], st.pts[k][1], (st.pts[k][0] + st.pts[k + 1][0]) / 2, (st.pts[k][1] + st.pts[k + 1][1]) / 2); const l = st.pts[st.pts.length - 1]; ictx.lineTo(l[0], l[1]); };
        ictx.lineCap = ictx.lineJoin = 'round'; ictx.globalAlpha = a * .9; ictx.shadowColor = 'rgba(255,59,48,.9)'; ictx.shadowBlur = 14; ictx.strokeStyle = '#ff3b30'; ictx.lineWidth = 6; path(); ictx.stroke();
        ictx.shadowBlur = 0; ictx.globalAlpha = a; ictx.strokeStyle = 'rgba(255,255,255,.85)'; ictx.lineWidth = 2; path(); ictx.stroke(); }
      ictx.globalAlpha = 1; ictx.shadowBlur = 0; }
    const ro = new ResizeObserver(fit); ro.observe(cv);
    raf = requestAnimationFrame(loop);
    // 기본 보기 = 3D · opt.mini = 오른쪽 패널(보스 HP·시전·파티) 숨기고 판만
    if (opt.mini) { const j = el.querySelector('.jrp'); if (j) j.classList.add('mini'); }
    // 사용자 요청: 모든 다시보기는 늘 3D로 시작 (2D는 눌러야만) · 3D가 뜨기 전 2D가 번쩍 보이지 않게 잠깐 숨김
    if (window.JamReplay3D) { cv.style.opacity = '0'; const show = () => { cv.style.opacity = ''; };
      s2.addEventListener('click', show); setTimeout(() => { if (el.isConnected && !v3) b3.click(); let k = 0; const w = setInterval(() => { if (++k > 40 || !el.isConnected || el.querySelector('.v3d canvas')) { clearInterval(w); setTimeout(show, 150); } }, 100); }, 0); }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); if (v3) { v3.dispose(); v3 = null; } off(); };
  }
  window.JamReplay = { mount, prep, ghost: ghostOf, _probe: { aimH, arena: arenaOf, farHit: (n, r) => farHit(n, r), shapeOf, fanW, at, geoLoad, geoHas: x => (typeof x === 'number' ? x : parseInt(x, 16)) in GEO, zone: z => { CURZ = z || ''; DON.clear(); } } }; // _probe: 로컬 다시보기 채점 도구(tools/replay-audit.js)용
})();
