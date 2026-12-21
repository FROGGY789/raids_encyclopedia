/* review-prog.js — 회초리 「📈 공대 발전노트」 (개인 코칭 오른쪽 탭)
 *   한 던전을 여러 릴에 걸쳐 갈 때 얼마나 늘었는지:
 *   ① 이번 릴 vs 지난 릴  ② 진도 그래프(트라이마다 남은 HP · 최고 기록 선)  ③ 릴별 성적표
 *   ④ 벽 지도(릴마다 어디서 전멸했나)  ⑤ 기믹 졸업표  ⑥ 처음 해낸 순간
 *   트라이 요약은 파티 피드백이 만들어 둔 것(review-fb.js)을 그대로 씀 → 미리 계산돼 있으면 바로 뜸 */
(() => {
  const CACHE = new Map();
  const KN = n => (window.JamKoName ? window.JamKoName(n) : n);
  const av = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const r1 = v => Math.round(v * 10) / 10;
  const hpCol = d => d >= 1 ? '#1f9d55' : d >= .8 ? '#5cb85c' : d >= .6 ? '#c9b400' : d >= .4 ? '#e88a1a' : '#d6113f';
  const WC = ['#e5484d', '#f08a24', '#c9a400', '#7c6cff', '#2f9bd6', '#d0547a'];
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let cssOn = false;
  function addCss() {
    if (cssOn) return; cssOn = true;
    const st = document.createElement('style'); st.textContent = `
.jf .jprg{display:grid;gap:22px;grid-template-columns:minmax(0,1fr)}
@media(max-width:600px){.jf .jprg{gap:16px}.jf .jprg>section{padding:18px 16px}}
.jf .pgsub{display:inline-flex;gap:4px;padding:4px;margin:0 0 14px;border-radius:999px;background:#ffffffcc;border:1px solid #fff;box-shadow:0 10px 24px -18px #2a2a6a88}
.jf .pgsub button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:36px;line-height:36px;padding:0 18px;border-radius:999px;border:0;background:transparent;font:inherit;font-size:14px;font-weight:800;color:#5b5670;cursor:pointer;white-space:nowrap;transition:background .25s,color .25s}
.jf .pgsub button[aria-pressed="true"]{background:#221d3d;color:#fff}
.jf .jprg>section{border-radius:26px;background:#ffffffe6;border:1px solid #fff;box-shadow:0 18px 40px -28px #2a2a6a88;padding:26px 30px;min-width:0}
.jf .jprg h3{display:block!important;margin:0 0 10px;font-size:18px;font-weight:900;letter-spacing:-.02em}.jf .jprg h3 small{font-size:12.5px;font-weight:600;color:#6f6c78;margin-left:6px;letter-spacing:0}
.jf .jprg .pgprog{font-size:13px;font-weight:800;color:#6b6480}
.jf .jprg .hero{display:flex;flex-wrap:wrap;gap:14px 26px;align-items:center;background:linear-gradient(120deg,#f3f0ff,#fff4ec)}
.jf .jprg .hero .big{font-size:26px;font-weight:900;letter-spacing:-.03em;line-height:1.3}.jf .jprg .hero .big b{color:#4b3bd6}.jf .jprg .hero .big b.k{color:#1f9d55}
.jf .jprg .hero .sub{font-size:14px;font-weight:700;color:#5b5670;margin-top:10px;line-height:1.6}
.jf .jprg .cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.jf .jprg .cmp>div{border-radius:16px;background:#f8f7fc;padding:10px 14px}
.jf .jprg .cmp small{display:block;font-size:11.5px;font-weight:800;color:#8a8f9c}
.jf .jprg .cmp b{font-size:18px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.jf .jprg .cmp .ar{display:block;font-size:12.5px;font-weight:800;margin-top:2px}.jf .jprg .cmp .up{color:#1f9d55}.jf .jprg .cmp .dn{color:#d6113f}.jf .jprg .cmp .eq{color:#8a8f9c}
.jf .jprg .gr{width:100%;height:auto;display:block;overflow:visible}
.jf .jprg .gr .dot{cursor:pointer;transition:r .15s}.jf .jprg .gr .dot:hover{stroke:#221d3d;stroke-width:2.5}
.jf .jprg .gr text{font-family:inherit}
.jf .jprg .lg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;font-weight:700;color:#6f6c78;margin-top:6px}.jf .jprg .lg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px;vertical-align:-1px}
.jf .jprg table{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}
.jf .jprg th{font-size:11.5px;font-weight:800;color:#8a8f9c;text-align:right;padding:4px 8px;white-space:nowrap}.jf .jprg th:first-child,.jf .jprg td:first-child{text-align:left}
.jf .jprg td{padding:8px;border-top:1px solid #00000010;text-align:right;white-space:nowrap}
.jf .jprg td.rl{font-weight:900}.jf .jprg td.rl small{font-weight:700;color:#8a8f9c;margin-left:6px}
.jf .jprg .tw{overflow-x:auto}
.jf .jprg .wall{display:grid;gap:8px}
.jf .jprg .whos{display:flex;flex-wrap:wrap;gap:6px;margin:-4px 0 12px}
.jf .jprg .whos button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:30px;padding:.5px 13px 0;border-radius:999px;background:#f1eff8;color:#4d4766;font-size:12.5px;font-weight:800;line-height:30px;cursor:pointer;transition:background .2s,color .2s,transform .15s}
.jf .jprg .whos button:hover{background:#e6e2f4}
.jf .jprg .whos button:active{transform:scale(.96)}
.jf .jprg .whos button.on{background:#221d3d;color:#fff}
.jf .jprg .wr{display:grid;grid-template-columns:118px minmax(0,1fr);gap:10px;align-items:center}
.jf .jprg .wr>b{font-size:13.5px;font-weight:900}.jf .jprg .wr>b small{display:block;white-space:nowrap;font-size:11px;color:#8a8f9c;font-weight:700}
.jf .jprg .wb{display:flex;height:30px;border-radius:10px;overflow:hidden;background:#f1eff6}
.jf .jprg .wb>span{display:flex;align-items:center;justify-content:center;line-height:normal;min-width:0;color:#fff;font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px;box-shadow:inset -1px 0 0 #ffffff80;transform-origin:left;animation:pgW .6s cubic-bezier(.22,.8,.3,1) both}
@keyframes pgW{from{transform:scaleX(0)}}
.jf .jprg .wmv{margin:10px 0 0;font-size:14px;font-weight:700;color:#3b2e40;line-height:1.6}
.jf .jprg .mt td.nm{white-space:normal;font-weight:800;min-width:140px}
.jf .jprg .mt td.c{text-align:center;font-weight:900;border-radius:8px}
.jf .jprg .mt td.c small{display:block;font-size:10.5px;font-weight:700;opacity:.8}
.jf .jprg .tag{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:900}
.jf .jprg .tag.g{background:#e6f7ee;color:#14532d}.jf .jprg .tag.d{background:#eef4ff;color:#1e4fae}.jf .jprg .tag.h{background:#fdecef;color:#9b1230}.jf .jprg .tag.n{background:#f3f0ff;color:#4b3bd6}
.jf .jprg .ms{list-style:none;margin:0;padding:0;display:grid;gap:0;position:relative}
.jf .jprg .ms li{display:grid;grid-template-columns:28px 1fr auto;gap:10px;align-items:center;padding:8px 0;position:relative}
.jf .jprg .ms li::before{content:"";position:absolute;left:13px;top:0;bottom:0;width:2px;background:#e6e3f0}.jf .jprg .ms li:first-child::before{top:50%}.jf .jprg .ms li:last-child::before{bottom:50%}
.jf .jprg .ms li>i{position:relative;z-index:1;font-style:normal;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#fff;box-shadow:0 0 0 2px #e6e3f0;font-size:15px}
.jf .jprg .ms li b{font-size:14.5px}.jf .jprg .ms li small{display:block;font-size:12px;font-weight:700;color:#8a8f9c}
.jf .jprg .ms button,.jf .jprg .gob{border:1px solid #221d3d;background:#fff;color:#221d3d;border-radius:999px;padding:4px 12px;font:inherit;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}.jf .jprg .ms button:hover,.jf .jprg .gob:hover{background:#221d3d;color:#fff}
.jf .jprg .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}@media(max-width:900px){.jf .jprg .two{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.jf .jprg>section,.jf .jprg .two>section{padding:16px 14px;border-radius:20px}.jf .jprg .hero .big{font-size:21px}.jf .jprg h3 small{display:block;margin:3px 0 0}.jf .jprg .ms li{grid-template-columns:28px 1fr}.jf .jprg .ms li button{grid-column:2;justify-self:start}}
.jf .jprg .two>section{border-radius:26px;background:#ffffffe6;border:1px solid #fff;box-shadow:0 18px 40px -28px #2a2a6a88;padding:20px 22px;min-width:0}
.jf .jprg .emp{font-size:13.5px;color:#8a8f9c;font-weight:700;margin:4px 0}
.jf .jprg .lad{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center}@media(max-width:600px){.jf .jprg .lad{grid-template-columns:minmax(0,1fr)}}
.jf .jprg .lad .rg{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:800;color:#6b6480}
.jf .jprg .steps{display:flex;align-items:flex-end;justify-content:center;gap:14px;height:150px;overflow-x:auto;padding-top:22px}
.jf .jprg .steps>div{flex:0 1 96px;min-width:64px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:6px}
.jf .jprg .steps i{display:block;width:100%;border-radius:12px 12px 6px 6px;position:relative;transform-origin:bottom;animation:pgU .6s cubic-bezier(.22,.8,.3,1) both}
.jf .jprg .steps i b{position:absolute;left:0;right:0;top:-20px;text-align:center;font-size:12.5px;font-weight:900;color:#221d3d;font-style:normal}
.jf .jprg .steps small{font-size:11.5px;font-weight:800;color:#6b6480;white-space:nowrap;line-height:1.3;text-align:center}
@keyframes pgU{from{transform:scaleY(0)}}
.jf .jprg .ins{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.jf .jprg .ins span{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:1.5px 10px 0;border-radius:999px;font-size:12px;font-weight:800;line-height:26px;background:#f3f0ff;color:#4b3bd6}
.jf .jprg .ins span.g{background:#e6f7ee;color:#14532d}.jf .jprg .ins span.r{background:#fdecef;color:#9b1230}
.jf .jprg .gsum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:12px}
.jf .jprg .gsum>div{border-radius:16px;padding:10px 14px}.jf .jprg .gsum small{display:block;font-size:12px;font-weight:800}.jf .jprg .gsum b{font-size:22px;font-weight:900}
.jf .jprg .gsum .g{background:#e6f7ee;color:#14532d}.jf .jprg .gsum .d{background:#eef4ff;color:#1e4fae}.jf .jprg .gsum .h{background:#fdecef;color:#9b1230}

`;
    document.head.appendChild(st);
  }

  /* ---------- 트라이 요약 모으기 (파티 피드백과 같은 요약 · 같은 저장소) ---------- */
  const keyOf = P => P.R.map(g => g.list.map(x => x.id).join(',')).join('|');
  function load(S, api) {
    const P = S.opt.pick, key = keyOf(P);
    let st = CACHE.get(key); if (st) return st;
    const all = P.R.flatMap((g, ri) => g.list.map(x => Object.assign({}, x, { ri })));
    const S2 = { opt: { ril: { list: all }, src: 'act' }, el: null, mode: '' };
    st = { all, n: all.length, S2, done: 0 }; CACHE.set(key, st);
    if (!window.JamFB || !window.JamFB._load) { st.done = 1; st.err = 1; return st; }
    const tick = setInterval(() => { const k = S2.fb ? S2.fb.k : 0; document.querySelectorAll('.jf .jprgprog').forEach(n => { n.textContent = `트라이 분석 중 ${k} / ${st.n}…`; }); }, 300);
    st.p = window.JamFB._load(S2, api).then(F => { st.F = F; }).catch(e => { st.err = 1; console.error('[prog]', e); }).finally(() => {
      clearInterval(tick); st.done = 1;
      const s = CACHE.cur; if (s && s.mode === 'prog' && s.el && s.el.isConnected && keyOf(s.opt.pick) === key) { s._anim = 1; api.render(s); }
    });
    return st;
  }

  /* ---------- 숫자 만들기 ---------- */
  function model(S, st) {
    const P = S.opt.pick, DM = new Map();
    if (st.F) st.F.D.forEach(d => DM.set(d.n + '|' + d.start, d));
    const T = st.all.map((x, i) => { const d = DM.get(x.n + '|' + x.start) || null; return Object.assign({}, x, { i, d, pct: x.kill ? 0 : x.pct != null ? x.pct : d && d.pct != null ? d.pct : null, dur: x.dur || (d && d.dur) || 0 }); });
    const cause = t => { if (t.kill) return null; const d = t.d; if (!d) return null; if (d.wipe && d.wipe.sk) return /^(공격|attack|auto-?attack|평타)$/i.test(String(d.wipe.sk).trim()) ? '보스 평타(탱 쓰러짐)' : KN(d.wipe.sk); if (d.timeout) return '딜 부족 · 시간 초과'; return '기타'; };
    T.forEach(t => { t.cause = cause(t); });
    // 공략 N일차: 앞 트라이 끝나고 4시간 넘게 쉬면 다음 일차
    { let dn = 0, pv = null; T.slice().sort((a, b) => (a.start || 0) - (b.start || 0)).forEach(t => { if (!pv || !t.start || !pv.start || t.start - (pv.start + (pv.dur || 0)) > 4 * 3600e3) dn++; t.dn = dn; pv = t; }); }
    T.forEach(t => { const v = t.d && t.d.players ? t.d.players.map(p => p.score).filter(x => x != null) : []; t.psc = v.length ? av(v) : null; });
    const RL = P.R.map((g, ri) => { const L = T.filter(t => t.ri === ri), Dd = L.filter(t => t.d), pc = L.map(t => t.pct).filter(v => v != null);
      return { ri, day: g.day, L, n: L.length, kills: L.filter(t => t.kill).length, best: pc.length ? Math.min(...pc) : null, avg: av(pc), half: pc.length ? pc.filter(v => v <= 50).length / pc.length : null,
        deaths: Dd.length ? av(Dd.map(t => t.d.deaths.length)) : null, mist: Dd.length ? av(Dd.map(t => t.d.players.reduce((a, p) => a + (p.mist || 0), 0))) : null,
        dur: av(L.filter(t => t.dur).map(t => t.dur)), nd: Dd.length }; });
    const DL = []; T.forEach(t => { const g = DL[t.dn - 1] || (DL[t.dn - 1] = { dn: t.dn, L: [] }); g.L.push(t); });
    DL.forEach(g => { if (!g) return; const pc = g.L.map(t => t.kill ? 0 : t.pct).filter(v => v != null); g.best = pc.length ? Math.min(...pc) : null; g.kill = g.L.some(t => t.kill); g.t0 = Math.min(...g.L.map(t => t.start || Infinity)); g.date = isFinite(g.t0) ? (d => `${d.getMonth() + 1}/${d.getDate()}`)(new Date(g.t0)) : ''; });
    return { T, RL, DL: DL.filter(Boolean) };
  }

  /* ---------- 화면 ---------- */
  const pctTxt = v => v == null ? '-' : v === 0 ? '클리어' : r1(v) + '%';
  // 📈 성장 흐름 | 🔬 심화 피드백 (그 던전 심화 피드백 데이터가 있을 때만)
  const subBar = S => window.JamDeep && window.JamDeep.has(S.opt.pick.zone) ? `<div class="pgsub" role="group" aria-label="발전노트 보기"><button type="button" data-pgsub="grow" aria-pressed="${S._pgSub !== 'deep'}">📈 성장 흐름</button><button type="button" data-pgsub="deep" aria-pressed="${S._pgSub === 'deep'}">🔬 심화 피드백</button></div>` : '';
  function view(S, api) {
    addCss(); CACHE.cur = S; S._api = api;
    if (S._pgSub === 'deep' && window.JamDeep && window.JamDeep.has(S.opt.pick.zone)) return window.JamDeep.view(S, api);
    return view0(S, api);
  }
  function view0(S, api) {
    const { esc, mmss } = api, P = S.opt.pick, st = load(S, api), { T, RL, DL } = model(S, st), wait = !st.done;
    const prog = wait ? `<span class="pgprog">트라이 분석 중 ${st.S2.fb ? st.S2.fb.k : 0} / ${st.n}…</span>` : '';
    const L1 = RL[0], LN = RL[RL.length - 1], LP = RL.length >= 2 ? RL[RL.length - 2] : null, kill = T.find(t => t.kill);
    // ① 한 줄 요약
    const hero = `<section class="hero"><div><div class="big">${esc(P.zone || '')} · <b>${RL.length}릴</b> · ${T.length}트</div>
      <div class="sub">${RL.length >= 2 ? `첫 릴 최고 <b>${pctTxt(L1.best)}</b> → ${LN.kills ? '<b class="k">클리어!</b>' : `지금 최고 <b>${pctTxt(LN.best)}</b>`}` : `이 릴 최고 ${pctTxt(LN.best)}`}${kill ? ` · 첫 클리어 ${kill.ri + 1}릴 ${kill.n}트째` : ''}${P.sqGn ? ` · ⭐ ${esc(P.sqGn)}` : ''}</div></div>${prog ? `<div style="margin-left:auto">${prog}</div>` : ''}</section>`;
    // ② 이번 릴 vs 지난 릴
    const cmpRow = (lab, a, b, fmt, lowGood) => { if (b == null) return ''; let ar = ''; if (a != null && b != null) { const dv = b - a, good = lowGood ? dv < 0 : dv > 0; ar = Math.abs(dv) < 1e-9 ? '<span class="ar eq">그대로</span>' : `<span class="ar ${good ? 'up' : 'dn'}">${good ? '▲ 좋아짐' : '▼ 아쉬움'} · 지난 릴 ${fmt(a)}</span>`; }
      return `<div><small>${lab}</small><b>${fmt(b)}</b>${ar}</div>`; };
    const cmp = LP ? `<section><h3>${LN.ri + 1}릴 vs ${LP.ri + 1}릴 <small>이번 릴이 지난 릴보다 나아졌나</small></h3><div class="cmp">
      ${cmpRow('최고 기록 (남은 HP)', LP.kills ? 0 : LP.best, LN.kills ? 0 : LN.best, pctTxt, 1)}
      ${cmpRow('평균 남은 HP', LP.avg, LN.avg, v => r1(v) + '%', 1)}
      ${cmpRow('절반 넘게 깎은 판', LP.half, LN.half, v => Math.round(v * 100) + '%')}
      ${cmpRow('평균 버틴 시간', LP.dur, LN.dur, v => mmss(v))}
      ${cmpRow('판당 사망', LP.deaths, LN.deaths, v => r1(v) + '명', 1)}
      ${cmpRow('판당 기믹 피격', LP.mist, LN.mist, v => r1(v) + '번', 1)}</div></section>` : '';
    // ①-2 공략 일차 사다리: 일차마다 최고 기록이 얼마나 올라갔나
    const ladder = (() => { if (!DL.length) return '';
      const best = Math.min(...DL.map(g => g.kill ? 0 : g.best == null ? 100 : g.best)), done = Math.round(100 - best), C = 2 * Math.PI * 44;
      const ring = `<div class="rg"><svg width="118" height="118" viewBox="0 0 110 110"><circle cx="55" cy="55" r="44" fill="none" stroke="#eeebf6" stroke-width="11"/><circle cx="55" cy="55" r="44" fill="none" stroke="${best === 0 ? '#1f9d55' : '#4b3bd6'}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - done / 100)).toFixed(1)}" transform="rotate(-90 55 55)"/><text x="55" y="61" text-anchor="middle" font-size="${best === 0 ? 18 : 22}" font-weight="900" fill="#221d3d">${best === 0 ? '클리어' : done + '%'}</text></svg>${best === 0 ? '공략 완료' : '보스를 깎은 최고 기록'}</div>`;
      const bars = DL.map((g, i) => { const v = g.kill ? 100 : g.best == null ? 0 : 100 - g.best; return `<div><i style="height:${Math.max(6, v)}%;background:${g.kill ? '#1f9d55' : hpCol(v / 100)};animation-delay:${i * 80}ms"><b>${g.kill ? '클리어' : g.best == null ? '-' : r1(g.best) + '%'}</b></i><small>${g.dn}일차<br>${esc(g.date)} · ${g.L.length}트</small></div>`; }).join('');
      return `<section><h3>공략 일차 사다리 <small>막대 = 그날 최고 기록(남은 HP) · 높을수록 많이 깎음</small></h3><div class="lad">${ring}<div class="steps">${bars}</div></div></section>`; })();
    // ③-2 집중력 곡선: 그날 시작하고 지난 시간에 따라 파티 평균 점수가 어떻게 바뀌나
    const focus = (() => { if (!st.F) return wait ? `<section><h3>집중력 곡선</h3><p class="emp">점수 모으는 중… <span class="pgprog"></span></p></section>` : '';
      const G = DL.map(g => ({ g, P: g.L.filter(t => t.psc != null && t.start).map(t => ({ t, m: (t.start - g.t0) / 60000, v: t.psc })) })).filter(x => x.P.length >= 2); if (!G.length) return '';
      const W2 = Math.max(330, Math.min(900, ((S.el && S.el.clientWidth) || 900) - 50)), H2 = 210, pl = 40, pr = 12, pt = 18, pb = 26;
      const maxM = Math.max(10, ...G.flatMap(x => x.P.map(p => p.m))) * 1.04, all = G.flatMap(x => x.P.map(p => p.v)), lo = Math.max(0, Math.floor((Math.min(...all) - 5) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...all) + 5) / 10) * 10);
      const X2 = m => pl + (W2 - pl - pr) * (m / maxM), Y2 = v => pt + (H2 - pt - pb) * (1 - (v - lo) / Math.max(1, hi - lo)), DC = ['#7c6cff', '#f08a24', '#2f9bd6', '#d0547a', '#1f9d55', '#c9a400'];
      const grid2 = [lo, (lo + hi) / 2, hi].map(v => `<line x1="${pl}" x2="${W2 - pr}" y1="${Y2(v)}" y2="${Y2(v)}" stroke="#0000000f"/><text x="${pl - 6}" y="${Y2(v) + 4}" text-anchor="end" font-size="11" fill="#8a8f9c">${Math.round(v)}</text>`).join('');
      const stp = maxM <= 30 ? 5 : maxM <= 90 ? 15 : maxM <= 240 ? 30 : 60, hrs = []; for (let h = stp; h <= maxM; h += stp) hrs.push(`<text x="${X2(h)}" y="${H2 - 6}" text-anchor="middle" font-size="11" fill="#8a8f9c">${h % 60 ? (h > 60 ? Math.floor(h / 60) + '시간 ' : '') + (h % 60) + '분' : h / 60 + '시간'}</text>`);
      let brk = ''; const lines = G.map((x, k) => { const c = DC[k % DC.length]; x.P.forEach((p, i) => { if (i && p.t.start - (x.P[i - 1].t.start + (x.P[i - 1].t.dur || 0)) > 20 * 60000) brk += `<text x="${X2(p.m)}" y="${pt - 2}" text-anchor="middle" font-size="13">☕</text>`; });
        return `<path d="${x.P.map((p, i) => (i ? 'L' : 'M') + X2(p.m).toFixed(1) + ' ' + Y2(p.v).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>${x.P.map(p => `<circle class="dot" data-pgo="${p.t.i}" cx="${X2(p.m).toFixed(1)}" cy="${Y2(p.v).toFixed(1)}" r="4" fill="${c}"><title>${x.g.dn}일차 ${Math.round(p.m)}분째 · 파티 평균 ${Math.round(p.v)}점 (누르면 그 판)</title></circle>`).join('')}`; }).join('');
      const ins = [], A = G.flatMap(x => x.P), early = A.filter(p => p.m < 120).map(p => p.v), late = A.filter(p => p.m >= 120).map(p => p.v);
      if (early.length >= 3 && late.length >= 3) { const dv = av(late) - av(early); ins.push(`<span class="${dv < -1 ? 'r' : dv > 1 ? 'g' : ''}">2시간 지나면 평균 ${dv >= 0 ? '+' : ''}${r1(dv)}점</span>`); }
      const aft = []; G.forEach(x => x.P.forEach((p, i) => { if (i >= 2 && p.t.start - (x.P[i - 1].t.start + (x.P[i - 1].t.dur || 0)) > 20 * 60000) aft.push(p.v - av(x.P.slice(Math.max(0, i - 3), i).map(q => q.v))); }));
      if (aft.length) { const dv = av(aft); ins.push(`<span class="${dv > 1 ? 'g' : dv < -1 ? 'r' : ''}">쉬고 온 첫 판 ${dv >= 0 ? '+' : ''}${r1(dv)}점</span>`); }
      return `<section><h3>집중력 곡선 <small>가로 = 그날 시작하고 지난 시간 · 세로 = 파티 평균 점수 · ☕ = 20분 넘게 쉼</small></h3>
        <svg class="gr" viewBox="0 0 ${W2} ${H2}" role="img" aria-label="시간에 따른 파티 평균 점수">${grid2}${hrs.join('')}${brk}${lines}</svg>
        <div class="lg">${G.map((x, k) => `<span><i style="background:${DC[k % DC.length]}"></i>${x.g.dn}일차 ${esc(x.g.date)}</span>`).join('')}</div>${ins.length ? `<div class="ins">${ins.join('')}</div>` : ''}</section>`; })();
    // ③ 진도 그래프: 가로 = 트라이(릴마다 띄움), 세로 = 남은 HP (위가 0% = 클리어)
    const W = Math.max(330, Math.min(900, ((S.el && S.el.clientWidth) || 900) - 50)), H = W < 600 ? 220 : 250, padL = 44, padR = 10, padT = 26, padB = 24, gap = 2.2, units = T.length + gap * (RL.length - 1), ux = (W - padL - padR) / Math.max(1, units);
    let u = 0; const X = T.map((t, i) => { if (i && t.ri !== T[i - 1].ri) u += gap; const x = padL + (u + .5) * ux; u++; return x; });
    const Y = v => padT + (H - padT - padB) * (v / 100);
    let best = 100; const bl = []; T.forEach((t, i) => { if (t.pct != null && t.pct < best) best = t.pct; bl.push([X[i], Y(best)]); });
    const bands = RL.map(r => { const xs = r.L.map(t => X[t.i]); if (!xs.length) return ''; const a = Math.min(...xs) - ux * .6, b = Math.max(...xs) + ux * .6;
      return `<rect x="${a}" y="${padT - 4}" width="${b - a}" height="${H - padT - padB + 8}" rx="10" fill="${r.ri % 2 ? '#f3f0ff' : '#fff4ec'}"/><text x="${(a + b) / 2}" y="${padT - 10}" text-anchor="middle" font-size="12" font-weight="900" fill="#3b2e40">${r.ri + 1}릴<tspan font-weight="600" fill="#8a8f9c"> ${esc(r.day)}</tspan></text>`; }).join('');
    const grid = [0, 25, 50, 75, 100].map(v => `<line x1="${padL}" x2="${W - padR}" y1="${Y(v)}" y2="${Y(v)}" stroke="#0000000f"/><text x="${padL - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#8a8f9c">${v ? v + '%' : '클리어'}</text>`).join('');
    const rr = Math.max(3, Math.min(7, ux * .36));
    const dots = T.map((t, i) => t.pct == null ? '' : `<circle class="dot" data-pgo="${i}" cx="${X[i]}" cy="${Y(t.pct)}" r="${t.kill ? rr + 2 : rr}" fill="${hpCol(1 - t.pct / 100)}" stroke="${t.kill ? '#fff' : 'none'}" stroke-width="2"><title>${t.ri + 1}릴 ${esc(String(t.n))}트 · ${t.kill ? '클리어' : '남은 HP ' + r1(t.pct) + '%'}${t.dur ? ' · ' + mmss(t.dur) : ''}${t.cause ? ' · 전멸 시작: ' + esc(t.cause) : ''} (누르면 그 판)</title></circle>`).join('');
    const line = bl.length ? `<path d="${bl.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="#4b3bd6" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="5 4" opacity=".7"/>` : '';
    const graph = `<section><h3>진도 그래프 <small>점 하나 = 트라이 하나 · 위로 갈수록 보스를 많이 깎음 · 점선 = 지금까지 최고 기록 · 점을 누르면 그 판</small></h3>
      <svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="트라이별 남은 보스 HP">${bands}${grid}${line}${dots}</svg>
      <div class="lg"><span><i style="background:#d6113f"></i>거의 못 깎음</span><span><i style="background:#e88a1a"></i>절반쯤</span><span><i style="background:#5cb85c"></i>거의 다 깎음</span><span><i style="background:#1f9d55"></i>클리어</span></div></section>`;
    // ④ 릴별 성적표
    const table = `<section><h3>릴별 성적표 <small>베스트 한 판보다 '평균'과 '절반 넘게 깎은 판'이 진짜 실력</small></h3><div class="tw"><table>
      <tr><th>릴</th><th>트라이</th><th>최고</th><th>평균 남은 HP</th><th>절반 넘게 깎은 판</th><th>평균 버틴 시간</th><th>판당 사망</th><th>판당 기믹 피격</th><th>클리어</th></tr>
      ${RL.map(r => `<tr><td class="rl">${r.ri + 1}릴<small>${esc(r.day)}</small></td><td>${r.n}트</td><td style="color:${r.best != null ? hpCol(1 - r.best / 100) : 'inherit'};font-weight:900">${pctTxt(r.kills ? 0 : r.best)}</td><td>${r.avg != null ? r1(r.avg) + '%' : '-'}</td><td>${r.half != null ? Math.round(r.half * 100) + '%' : '-'}</td><td>${r.dur ? mmss(r.dur) : '-'}</td><td>${r.deaths != null ? r1(r.deaths) + '명' : wait ? '…' : '-'}</td><td>${r.mist != null ? r1(r.mist) + '번' : wait ? '…' : '-'}</td><td>${r.kills ? `<b style="color:#1f9d55">${r.kills}번</b>` : '-'}</td></tr>`).join('')}</table></div></section>`;
    // ⑤ 벽 지도: 릴마다 전멸이 어디서 시작됐나
    const CN = new Map(); T.forEach(t => { if (t.cause) CN.set(t.cause, (CN.get(t.cause) || 0) + 1); });
    const top = [...CN].sort((a, b) => b[1] - a[1]).slice(0, WC.length).map(x => x[0]), col = c => { const i = top.indexOf(c); return i >= 0 ? WC[i] : '#a3a8b4'; };
    const wall = wait && !st.F ? `<p class="emp">전멸 원인 모으는 중… <span class="pgprog"></span></p>` : !CN.size && !kill ? '<p class="emp">전멸 원인을 아직 못 읽었어.</p>' : `<div class="wall">${RL.map(r => {
        const M = new Map(); r.L.forEach(t => { const k = t.kill ? '✓ 클리어' : t.cause || '모름'; M.set(k, (M.get(k) || 0) + 1); });
        const seg = [...M].sort((a, b) => (a[0] === '✓ 클리어') - (b[0] === '✓ 클리어') || b[1] - a[1]);
        return `<div class="wr"><b>${r.ri + 1}릴<small>${esc(r.day)} · ${r.n}트</small></b><div class="wb">${seg.map(([k, n], j) => `<span style="flex:${n};background:${k === '✓ 클리어' ? '#1f9d55' : k === '모름' ? '#d4d1dc' : col(k)};animation-delay:${j * 60}ms" title="${esc(k)} · ${n}판">${n / r.n >= .14 ? esc(k) + ' ' + n : ''}</span>`).join('')}</div></div>`; }).join('')}</div>
        <div class="lg">${top.map(c => `<span><i style="background:${col(c)}"></i>${esc(c)}</span>`).join('')}${kill ? '<span><i style="background:#1f9d55"></i>클리어</span>' : ''}</div>
        ${(() => { const mv = RL.map(r => { const M = new Map(); r.L.forEach(t => { if (t.cause) M.set(t.cause, (M.get(t.cause) || 0) + 1); }); const b = [...M].sort((a, c) => c[1] - a[1])[0]; return r.kills ? `${r.ri + 1}릴 <b style="color:#1f9d55">클리어</b>` : b ? `${r.ri + 1}릴 「${esc(b[0])}」` : null; }).filter(Boolean);
          return RL.length >= 2 && mv.length >= 2 ? `<p class="wmv">🧱 벽이 옮겨간 길: ${mv.join(' → ')}</p>` : ''; })()}`;
    const wallS = `<section><h3>벽 지도 <small>릴마다 전멸이 어떤 기술에서 시작됐나 · 벽이 뒤로 갈수록 발전</small></h3>${wall}</section>`;
    // ⑥ 기믹 졸업표
    const mech = (() => {
      if (!st.F) return `<p class="emp">기믹 피격 모으는 중… <span class="pgprog"></span></p>`;
      const G = new Map(); T.forEach(t => { if (!t.d) return; (t.d.pain || []).forEach(p => { if (!p.n) return; const k = KN(p.n); if (/이름 없는|^unknown/i.test(k)) return; const g = G.get(k) || G.set(k, { k, tot: 0, R: RL.map(() => ({ h: 0, dd: 0 })) }).get(k); g.R[t.ri].h += p.hits || 0; g.R[t.ri].dd += p.deaths || 0; g.tot += (p.hits || 0) + 3 * (p.deaths || 0); }); });
      const rows = [...G.values()].sort((a, b) => b.tot - a.tot).slice(0, 10); if (!rows.length) return '<p class="emp">피할 기믹에 맞은 기록이 없어. 완벽!</p>';
      const per = (g, ri) => RL[ri].nd ? (g.R[ri].h + g.R[ri].dd) / RL[ri].nd : null;
      const tag = g => { const v = RL.map((r, i) => per(g, i)), seen = v.map(x => x != null), first = v.findIndex(x => x), lastI = v.length - 1;
        if (v[lastI] === 0 && lastI >= 1 && v[lastI - 1] === 0 && first >= 0 && first < lastI - 1) return '<span class="tag g">🎓 졸업</span>';
        if (v[lastI] === 0 && first >= 0 && first < lastI) return '<span class="tag g">👍 지난 릴 0번</span>';
        if (first === lastI && RL.length >= 2) return '<span class="tag n">🆕 새로 만난 기믹</span>';
        if (first >= 0 && v[lastI] != null && v[first] > 0 && v[lastI] <= v[first] * .6) return '<span class="tag d">📉 줄어드는 중</span>';
        return seen[lastI] ? '<span class="tag h">📌 숙제</span>' : ''; };
      const cell = v => { if (v == null) return '<td class="c" style="color:#c3c0cc">-</td>'; if (v === 0) return '<td class="c" style="background:#e6f7ee;color:#1f8a55">0</td>'; const a = Math.min(1, v / 3); return `<td class="c" style="background:rgba(229,72,77,${(.12 + a * .55).toFixed(2)});color:${a > .5 ? '#fff' : '#9b1230'}">${r1(v)}<small>판당</small></td>`; };
      const tg = rows.map(tag), nG = tg.filter(x => /졸업|0번/.test(x)).length, nD = tg.filter(x => /줄어드는/.test(x)).length, nH = tg.filter(x => /숙제/.test(x)).length;
      const gsum = `<div class="gsum"><div class="g"><small>🎓 졸업 · 지난 릴 0번</small><b>${nG}</b></div><div class="d"><small>📉 줄어드는 중</small><b>${nD}</b></div><div class="h"><small>📌 아직 숙제</small><b>${nH}</b></div></div>`;
      return gsum + `<div class="tw"><table class="mt"><tr><th>기믹 (많이 맞은 순)</th>${RL.map(r => `<th style="text-align:center">${r.ri + 1}릴</th>`).join('')}<th style="text-align:left">상태</th></tr>
        ${rows.map(g => `<tr><td class="nm">${esc(g.k)}</td>${RL.map((r, i) => cell(per(g, i))).join('')}<td style="text-align:left">${tag(g)}</td></tr>`).join('')}</table></div>
        <div class="lg"><span>칸 = 그 릴에서 판당 맞은(또는 그걸로 쓰러진) 횟수</span><span>🎓 졸업 = 마지막 두 릴 연속 0번</span></div>`; })();
    const mechS = `<section><h3>기믹 졸업표 <small>피할 수 있던 기믹에 몇 번 맞았나 · 빨간 칸이 줄어들면 발전</small></h3>${mech}</section>`;
    // ⑦ 처음 해낸 순간
    const MS = []; const once = new Set(), add = (k, ic, t, x) => { if (once.has(k)) return; once.add(k); MS.push({ ic, t, x }); };
    if (T.length) add('s', '🚩', '첫 도전', T[0]);
    T.forEach(t => { if (t.pct == null) return; [75, 50, 25, 10].forEach(v => { if (!t.kill && t.pct <= v) add('p' + v, v <= 10 ? '🔥' : v <= 25 ? '⚡' : '💪', `처음으로 보스 HP ${v}% 아래까지`, t); });
      if (t.kill) { add('k', '🏆', '첫 클리어!', t); if (t.d && !t.d.deaths.length) add('kp', '✨', '아무도 안 쓰러진 클리어', t); } });
    T.forEach((t, i) => { if (!t.dur || t.kill) return; const prev = T.slice(0, i).filter(q => q.dur).map(q => q.dur); const m = prev.length ? Math.max(...prev) : 0; [3, 5, 7, 9].forEach(mn => { if (t.dur >= mn * 60e3 && m < mn * 60e3) add('d' + mn, '⏱️', `처음으로 ${mn}분 넘게 버팀`, t); }); });
    MS.sort((a, b) => a.x.i - b.x.i);
    // 같은 판에서 여러 개 해냈으면 한 줄로
    for (let i = MS.length - 1; i > 0; i--) if (MS[i].x.i === MS[i - 1].x.i) { MS[i - 1].t += ' · ' + MS[i].t.replace(/^처음으로 /, ''); if (MS[i].ic === '🏆') MS[i - 1].ic = '🏆'; MS.splice(i, 1); }
    const msS = `<section><h3>처음 해낸 순간 <small>누르면 그 판으로</small></h3>${MS.length ? `<ul class="ms">${MS.map(m => `<li><i>${m.ic}</i><div><b>${esc(m.t)}</b><small>${m.x.ri + 1}릴 · ${esc(String(m.x.n))}트 · ${esc(RL[m.x.ri].day)}${m.x.pct != null && !m.x.kill ? ' · 남은 HP ' + r1(m.x.pct) + '%' : ''}</small></div><button type="button" data-pgo="${m.x.i}">그 판 보기 →</button></li>`).join('')}</ul>` : '<p class="emp">아직 없음</p>'}</section>`;
    // ⑧ 내 발전: 볼 수 있는 사람만 (공대원 = 본인만 · 주인/공대장 = 골라 보기)
    const mineS = (() => { if (!st.F) return '';
      const A = window.JamAuth, act = !!(A && A.active), ok = n => !act || A.seeScore(n), names = new Set(); T.forEach(t => t.d && (t.d.players || []).forEach(p => { if (p.name && ok(p.name)) names.add(p.name); }));
      if (!names.size) return ''; const me = act ? [...names].find(n => A.isMe(n)) : null, many = names.size > 1;
      const who = S._pgWho && names.has(S._pgWho) ? S._pgWho : me || [...names][0]; S._pgWho = who;
      const P = T.map(t => ({ t, p: t.d && (t.d.players || []).find(q => q.name === who) })).filter(x => x.p && x.p.score != null); if (P.length < 2) return '';
      const byDay = DL.map(g => P.filter(x => x.t.dn === g.dn)).filter(a => a.length), f = byDay[0], l = byDay[byDay.length - 1], sc = a => av(a.map(x => x.p.score)), de = a => av(a.map(x => x.p.deaths || 0)), mi = a => av(a.map(x => x.p.mist || 0));
      const kp = (lab, a, b, fmt, low) => { const dv = b - a, good = low ? dv < 0 : dv > 0, same = Math.abs(dv) < 1e-9; return `<div><small>${lab}</small><b>${fmt(b)}</b>${byDay.length >= 2 ? `<span class="ar ${same ? 'eq' : good ? 'up' : 'dn'}">${same ? '그대로' : (good ? '▲ ' : '▼ ') + '1일차 ' + fmt(a)}</span>` : ''}</div>`; };
      const W3 = Math.max(330, Math.min(900, ((S.el && S.el.clientWidth) || 900) - 50)), H3 = 150, pl = 34, pr = 10, pt = 12, pb = 18, vs = P.map(x => x.p.score), lo = Math.max(0, Math.floor((Math.min(...vs) - 5) / 10) * 10), hi = Math.min(100, Math.ceil((Math.max(...vs) + 5) / 10) * 10);
      const X3 = i => pl + (W3 - pl - pr) * (i / (P.length - 1)), Y3 = v => pt + (H3 - pt - pb) * (1 - (v - lo) / Math.max(1, hi - lo));
      const svg = `<svg class="gr" viewBox="0 0 ${W3} ${H3}" role="img" aria-label="점수 흐름">${[lo, hi].map(v => `<line x1="${pl}" x2="${W3 - pr}" y1="${Y3(v)}" y2="${Y3(v)}" stroke="#0000000f"/><text x="${pl - 6}" y="${Y3(v) + 4}" text-anchor="end" font-size="11" fill="#8a8f9c">${v}</text>`).join('')}<path d="${P.map((x, i) => (i ? 'L' : 'M') + X3(i).toFixed(1) + ' ' + Y3(x.p.score).toFixed(1)).join(' ')}" fill="none" stroke="#9d8ff0" stroke-width="2.4" stroke-linejoin="round"/>${P.map((x, i) => `<circle class="dot" data-pgo="${x.t.i}" cx="${X3(i).toFixed(1)}" cy="${Y3(x.p.score).toFixed(1)}" r="3.5" fill="#4b3bd6"><title>${x.t.dn}일차 · ${esc(String(x.t.n))}트 · ${Math.round(x.p.score)}점 (누르면 그 판)</title></circle>`).join('')}</svg>`;
      const sel = many ? `<div class="whos" role="group" aria-label="사람 고르기">${[...names].map(n => `<button type="button" data-pgwho="${esc(n)}" class="${n === who ? 'on' : ''}">${esc(n)}</button>`).join('')}</div>` : '';
      return `<section class="mine"><h3>${me && who === me ? '내 발전' : '사람별 발전'} <small>${many ? '점 하나 = 트라이 하나' : '본인 기록만 보여요'}</small></h3>${sel}
        <div class="cmp">${kp('평균 점수', sc(f), sc(l), v => Math.round(v) + '점')}${kp('판당 쓰러짐', de(f), de(l), v => r1(v) + '번', 1)}${kp('판당 기믹 피격', mi(f), mi(l), v => r1(v) + '번', 1)}</div>${svg}</section>`; })();
    return `<div class="jprg">${hero}${ladder}${cmp}${graph}${focus}${table}<div class="two">${wallS}${msS}</div>${mechS}${mineS}</div>`;
  }
  function bind(S) {
    S.el.querySelectorAll('.pgsub [data-pgsub]').forEach(b => b.addEventListener('click', () => { const v = b.dataset.pgsub; if ((S._pgSub === 'deep') === (v === 'deep')) return; S._pgSub = v; if (S._api) S._api.render(S); }));
    if (S._pgSub === 'deep' && window.JamDeep) { window.JamDeep.bind(S); return; }
    const P = S.opt.pick, st = CACHE.get(keyOf(P)); if (!st) return;
    const go = i => { const t = st.all[+i]; if (t) P.go(t.id, t.m, 'party'); };
    S.el.querySelectorAll('.jprg [data-pgo]').forEach(b => b.addEventListener('click', () => go(b.dataset.pgo)));
    S.el.querySelectorAll('.jprg [data-pgwho]').forEach(b => b.addEventListener('click', () => { if (b.classList.contains('on')) return; S._pgWho = b.dataset.pgwho; const y = S.el.scrollTop; if (S._api) S._api.render(S); S.el.scrollTop = y; }));
    // 점이 차례로 톡톡 찍힘 (처음 그릴 때만)
    if (!still() && !st.shown) { st.shown = 1; S.el.querySelectorAll('.jprg .gr .dot').forEach((c, i) => c.animate && c.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(900, i * 18), easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' })); }
  }
  window.JamProg = { view, bind, subBar, loadFor: (S, api) => (S.opt && S.opt.pick ? load(S, api) : null) };
})();
