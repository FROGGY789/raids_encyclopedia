/* review-deep.js — 「🔬 심화 피드백」 (📈 공대 발전노트 안의 두 번째 보기)
 *   여러 날 같은 곳에서 막힐 때: 그 벽 구간만 떼어 우리 트라이 기록으로 다시 세고(사망 시각 · 원인 · 화염구 같은 핵심 점검),
 *   deep-data.js 에 적은 택틱(초 단위 흐름 · 롤별 자리 · 무늬별 자리)과 함께 페이지 + PPT 로 보여 줌.
 *   레이드를 늘릴 때는 deep-data.js 에 존 하나만 더 적으면 됨. 화면에는 이름을 쓰지 않음(롤만). */
(() => {
  const VER = 1, LS = 'jamkeon.deep.v' + VER;
  const MEM = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { const ks = Object.keys(MEM); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete MEM[k]); localStorage.setItem(LS, JSON.stringify(MEM)); } catch (e) {} };
  const ROLE = j => /^(PLD|WAR|DRK|GNB|GLA|MRD)$/.test(j) ? '탱' : /^(WHM|SCH|AST|SGE|CNJ)$/.test(j) ? '힐' : /^(MNK|DRG|NIN|SAM|RPR|VPR|PGL|LNC|ROG)$/.test(j) ? '근딜' : j ? '원딜' : '?';
  const KN = n => (window.JamKoName ? window.JamKoName(n) : n);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const sec = t => (t < 0 ? '−' : '+') + (Math.round(Math.abs(t) * 10) / 10) + '초';
  const cfgOf = z => (window.JAM_DEEP || {})[z] || null;
  const STATE = new Map();

  /* ---------- 판 하나 세기 ---------- */
  function one(sum, C) {
    const a = (sum.ec || []).find(c => c[1] === C.anchor) || (sum.er || []).find(r => r[1] === C.anchor);
    const dur = (sum.dur || 0) / 1000;
    if (!a) return { r: 0, dur, pct: sum.bossPct };
    const T0 = a[0], J = {}; (sum.players || []).forEach(p => { J[String(p.id)] = p.job; });
    const de = (sum.deaths || []).filter(x => x.t >= T0 + C.win[0] * 1000 && x.t <= T0 + C.win[1] * 1000)
      .map(x => ({ rt: Math.round((x.t - T0) / 100) / 10, by: KN(x.by || '') || '?', ro: ROLE(J[String(x.id)]) }));
    let ck = null; try { ck = C.check ? C.check.call(C, sum, T0) : null; } catch (e) { console.warn('[deep check]', e); }
    return { r: 1, T0s: Math.round(T0 / 100) / 10, dur, last: dur - T0 / 1000, pct: sum.bossPct, de, ck, n8: (sum.players || []).length };
  }
  function load(S, api) {
    const P = S.opt.pick, C = cfgOf(P.zone), key = P.R.map(g => g.list.map(x => x.id).join(',')).join('|');
    let st = STATE.get(key); if (st) return st;
    const all = P.R.flatMap((g, ri) => g.list.map(x => Object.assign({}, x, { ri, day: g.day })));
    st = { all, k: 0, n: all.length, res: {}, done: 0 }; STATE.set(key, st);
    if (!window.JamLive || !window.JamLive.getSum) { st.done = 1; st.err = 1; return st; }
    const Q = all.slice(), mk = x => `${x.id}|${C.v}`;
    const work = async () => { for (;;) { const x = Q.shift(); if (!x) return;
      if (MEM[mk(x)]) { st.res[x.id] = MEM[mk(x)]; st.k++; continue; }
      try { const sum = await window.JamLive.getSum(x.id, x.m); if (sum) { const r = one(sum, C); st.res[x.id] = r; MEM[mk(x)] = r; } } catch (e) { console.warn('[deep]', x.id, e && e.message); }
      st.k++; document.querySelectorAll('.jdp-prog').forEach(n => { n.textContent = `트라이 기록 읽는 중 ${st.k} / ${st.n}…`; }); } };
    st.p = Promise.all([work(), work(), work(), work()]).then(() => { save(); st.done = 1;
      const s = STATE.cur; if (s && s.el && s.el.isConnected && s._pgSub === 'deep' && s._api) s._api.render(s); });
    return st;
  }

  /* ---------- 숫자 모으기 ---------- */
  function model(S, st) {
    const C = cfgOf(S.opt.pick.zone), T = st.all.map(x => Object.assign({}, x, st.res[x.id] || {})).filter(t => t.n8 == null || t.n8 >= 8);
    const R = T.filter(t => t.r), best = R.length ? Math.min(...R.map(t => t.pct).filter(v => v != null)) : null;
    const D = R.flatMap(t => (t.de || []).map(d => Object.assign({ ti: t }, d)));
    const by = new Map(); D.forEach(d => { const g = by.get(d.by) || by.set(d.by, { k: d.by, L: [] }).get(d.by); g.L.push(d); });
    const causes = [...by.values()].sort((a, b) => b.L.length - a.L.length);
    const ice = R.reduce((a, t) => { const c = t.ck && t.ck.ice; if (c) { a.need += c.need; a.took += c.took; } return a; }, { need: 0, took: 0 });
    const pat = {}; R.forEach(t => { const p = t.ck && t.ck.pat; if (p) pat[p] = (pat[p] || 0) + 1; });
    const cau = R.filter(t => t.ck && t.ck.cau).length;
    const t0s = R.map(t => t.T0s).filter(Boolean).sort((a, b) => a - b), t0m = t0s.length ? t0s[Math.floor(t0s.length / 2)] : null;
    // 판마다 「첫 사망」이 벽 구간 몇 초에서 났나 → 어디가 진짜 벽인지
    const fst = R.map(t => (t.de || []).filter(d => d.rt > 0).sort((a, b) => a.rt - b.rt)[0]).filter(Boolean);
    return { C, T, R, best, D, causes, ice, pat, cau, t0m, fst };
  }

  /* ---------- 그림: 무늬별 경기장 ---------- */
  const clk = (h, r) => { const a = h / 12 * 2 * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  function arena(C, p, big) {
    const R = C.arena || 20, W = C.way || {}, f = v => (+v).toFixed(1);
    const band = (h, g, col, dl) => { const d = clk(h, 29), ux = g[0] - d[0], uy = g[1] - d[1], L = Math.hypot(ux, uy) || 1, u = [ux / L, uy / L], n = [-u[1], u[0]], w = 5, len = 64;
      const pts = [[d[0] + n[0] * w, d[1] + n[1] * w], [d[0] + u[0] * len + n[0] * w, d[1] + u[1] * len + n[1] * w], [d[0] + u[0] * len - n[0] * w, d[1] + u[1] * len - n[1] * w], [d[0] - n[0] * w, d[1] - n[1] * w]];
      return `<polygon class="bd" style="animation-delay:${dl}ms" points="${pts.map(q => f(q[0]) + ',' + f(q[1])).join(' ')}" fill="${col}" fill-opacity=".34" stroke="${col}" stroke-opacity=".7" stroke-width=".4" clip-path="url(#jdpc${p.n})"/>`; };
    const wm = Object.entries(W).map(([k, v]) => `<g class="wm"><circle cx="${f(v[0])}" cy="${f(v[1])}" r="1.9" fill="none" stroke="#8b86a8" stroke-width=".35"/><text x="${f(v[0])}" y="${f(v[1]) * 1 + .9}" text-anchor="middle" font-size="2.4" font-weight="800" fill="#8b86a8">${k}</text></g>`).join('');
    const drg = p.dr.map(h => { const d = clk(h, 29), k = p.first.includes(h) ? (p.first.indexOf(h) ? '②' : '①') : '③'; const lab = k === '③' ? '마지막' : '먼저';
      return `<g><circle cx="${f(d[0])}" cy="${f(d[1])}" r="3.1" fill="${k === '③' ? '#e0a020' : '#e0602c'}"/><text x="${f(d[0])}" y="${f(d[1] + 1.2)}" text-anchor="middle" font-size="3.4" font-weight="900" fill="#fff">${k}</text><text x="${f(d[0])}" y="${f(d[1] + (d[1] > 0 ? 5.6 : -4.2))}" text-anchor="middle" font-size="2.3" font-weight="800" fill="#6b6480">${h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시'} · ${lab}</text></g>`; }).join('');
    const spot = (v, t, c, r) => `<g><circle cx="${f(v[0])}" cy="${f(v[1])}" r="${r}" fill="${c}"/><text x="${f(v[0])}" y="${f(v[1] + .9)}" text-anchor="middle" font-size="2.3" font-weight="900" fill="#fff">${t}</text></g>`;
    return `<svg class="ar${big ? ' big' : ''}" viewBox="-36 -36 72 72" role="img" aria-label="${esc(p.name)} 자리 그림"><defs><clipPath id="jdpc${p.n}"><circle r="${R + .5}"/></clipPath></defs>
      <circle r="${R}" fill="#f4f2fb" stroke="#c9c3e0" stroke-width=".6"/><text y="${-R - 1.4}" text-anchor="middle" font-size="2.6" font-weight="800" fill="#9a95b5">북</text>
      ${p.first.map((h, i) => band(h, p.g1, '#e0602c', i * 120)).join('')}${band(p.last, p.g2, '#e0a020', 360)}
      ${wm}<circle r="2.6" fill="#3b2e5a"/><text y="-3.6" text-anchor="middle" font-size="2.2" font-weight="800" fill="#3b2e5a">보스</text>
      ${p.pur.map(v => spot(v, '보라', '#8a5cd6', 2.4)).join('')}${spot(p.grp, '무리', '#d0547a', 3.4)}${spot(p.g1, '초록1', '#1f9d55', 3)}${spot(p.g2, '초록2', '#1f9d55', 3)}${drg}</svg>`;
  }

  /* ---------- 화면 ---------- */
  let cssOn = false;
  function addCss() {
    if (cssOn) return; cssOn = true;
    const st = document.createElement('style'); st.textContent = `
.jf .jdp{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
.jf .jdp>section{border-radius:26px;background:#ffffffe6;border:1px solid #fff;box-shadow:0 18px 40px -28px #2a2a6a88;padding:20px 22px;min-width:0}
.jf .jdp h3{display:block!important;margin:0 0 12px;font-size:18px;font-weight:900;letter-spacing:-.02em}.jf .jdp h3 small{font-size:12.5px;font-weight:600;color:#6f6c78;margin-left:6px;letter-spacing:0}
.jf .jdp .hero{background:linear-gradient(120deg,#1f1a3a,#3a2a5a);color:#fff;display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center}
.jf .jdp .hero .k{font-size:12px;font-weight:800;letter-spacing:.14em;opacity:.7}
.jf .jdp .hero .big{font-size:25px;font-weight:900;letter-spacing:-.03em;line-height:1.3;margin-top:2px}
.jf .jdp .hero .sub{font-size:14px;font-weight:600;opacity:.82;margin-top:6px;line-height:1.6;word-break:keep-all}
.jf .jdp .hero .nums{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.jf .jdp .hero .nums span{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 13px;border-radius:999px;background:#ffffff1c;border:1px solid #ffffff30;font-size:13px;font-weight:700;white-space:nowrap;box-sizing:border-box}
.jf .jdp .hero .nums b{font-weight:900;color:#ffd84d}
.jf .jdp .pptb{margin-left:auto;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 20px;border-radius:999px;border:0;background:#fff;color:#221d3d;font:inherit;font-size:15px;font-weight:900;cursor:pointer;white-space:nowrap;box-sizing:border-box;box-shadow:0 10px 24px -12px #000a}
.jf .jdp .pptb:hover{transform:translateY(-1px)}
.jf .jdp .prog{font-size:13px;font-weight:800;color:#ffd84d}
.jf .jdp .keys{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.jf .jdp .keys>div{border-radius:18px;background:#f7f5fd;padding:14px 16px;display:grid;grid-template-columns:34px 1fr;gap:4px 10px;align-items:start}
.jf .jdp .keys i{font-style:normal;font-size:26px;line-height:1;grid-row:span 2}
.jf .jdp .keys b{font-size:15px;font-weight:900;letter-spacing:-.02em;line-height:1.35;word-break:keep-all}
.jf .jdp .keys small{font-size:12.5px;color:#5f5a72;line-height:1.5;word-break:keep-all}
.jf .jdp .strip{position:relative;height:118px;margin:4px 6px 30px;border-radius:14px;background:linear-gradient(#f7f5fd,#f7f5fd) padding-box}
.jf .jdp .strip .ax{position:absolute;left:0;right:0;bottom:-22px;height:20px}
.jf .jdp .strip .ax span{position:absolute;transform:translateX(-50%);font-size:11px;font-weight:700;color:#8a8f9c;white-space:nowrap}
.jf .jdp .strip .hz{position:absolute;top:0;bottom:0;border-radius:10px;background:#e5484d14;border:1px dashed #e5484d55}
.jf .jdp .strip .hz b{position:absolute;top:4px;left:6px;font-size:11px;font-weight:900;color:#c0304d;white-space:nowrap}
.jf .jdp .strip .dt{position:absolute;width:11px;height:11px;margin:-5.5px 0 0 -5.5px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px #0003}
.jf .jdp .cz{display:flex;flex-wrap:wrap;gap:8px}
.jf .jdp .cz span{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 12px 0 9px;border-radius:999px;background:#f3f1f8;font-size:13px;font-weight:800;white-space:nowrap;box-sizing:border-box}
.jf .jdp .cz i{width:11px;height:11px;border-radius:50%;flex:none}
.jf .jdp .cz small{font-weight:600;color:#6f6c78}
.jf .jdp .ck{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;align-items:center}
.jf .jdp .ck .rg{font-size:40px;font-weight:900;letter-spacing:-.04em;color:#c0304d;font-variant-numeric:tabular-nums;white-space:nowrap}
.jf .jdp .ck .rg small{font-size:14px;color:#6f6c78;margin-left:4px;letter-spacing:0}
.jf .jdp .ck p{margin:0;font-size:14px;line-height:1.65;color:#3b3550;word-break:keep-all}
.jf .jdp .tw{overflow-x:auto;margin:0 -6px;padding:0 6px}
.jf .jdp table{border-collapse:separate;border-spacing:0;width:100%;min-width:980px;font-size:13px}
.jf .jdp th{position:sticky;top:0;background:#f3f1f8;font-size:12px;font-weight:900;color:#5b5670;text-align:left;padding:8px 10px;white-space:nowrap}
.jf .jdp th:first-child{border-radius:12px 0 0 12px}.jf .jdp th:last-child{border-radius:0 12px 12px 0}
.jf .jdp td{padding:10px;border-bottom:1px solid #eeebf6;vertical-align:top;line-height:1.55;word-break:keep-all}
.jf .jdp td.t{white-space:nowrap;font-weight:900;font-variant-numeric:tabular-nums;color:#4b3bd6;width:62px}
.jf .jdp td.t small{display:block;font-weight:700;color:#8a8f9c;font-size:11px}
.jf .jdp td.w b{display:block;font-size:14px;font-weight:900;letter-spacing:-.01em}
.jf .jdp td.w .nw{display:block;color:#7a5ab0;font-weight:700;font-size:12.5px;margin-top:2px}
.jf .jdp td.w .nx{display:block;color:#2f7bb6;font-weight:700;font-size:12.5px;margin-top:2px}
.jf .jdp td.all{min-width:220px}
.jf .jdp td.rl{min-width:96px;color:#3b3550}
.jf .jdp tr.hot td{background:#fff4f5}.jf .jdp tr.hot td.t{color:#c0304d}
.jf .jdp .tip{display:block;margin-top:5px;font-size:12px;font-weight:700;color:#c0304d}
.jf .jdp .dc{display:inline-flex;align-items:center;justify-content:center;height:20px;line-height:20px;padding:0 7px;margin-left:6px;border-radius:999px;background:#e5484d;color:#fff;font-size:11px;font-weight:900;white-space:nowrap;box-sizing:border-box;vertical-align:1px}
.jf .jdp .pats{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
.jf .jdp .pat{border-radius:20px;background:#faf9fe;border:1px solid #eeebf6;padding:14px}
.jf .jdp .pat h4{margin:0 0 6px;font-size:16px;font-weight:900;display:flex;align-items:center;gap:8px;white-space:nowrap}
.jf .jdp .pat h4 small{font-size:12px;font-weight:700;color:#6f6c78}
.jf .jdp .ar{display:block;width:100%;max-width:330px;margin:0 auto}
.jf .jdp .ar .bd{animation:jdpB .6s cubic-bezier(.2,.8,.3,1) both}
@keyframes jdpB{from{opacity:0}to{opacity:1}}
.jf .jdp .pat dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:8px 0 0;font-size:13px}
.jf .jdp .pat dt{font-weight:900;white-space:nowrap}.jf .jdp .pat dd{margin:0;color:#3b3550;word-break:keep-all}
.jf .jdp .note{font-size:12.5px;color:#6f6c78;margin:10px 0 0;line-height:1.6;word-break:keep-all}
.jf .jdp .brief{margin:0;padding:0;list-style:none;display:grid;gap:8px;counter-reset:b}
.jf .jdp .brief li{counter-increment:b;display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:center;font-size:15px;font-weight:800;word-break:keep-all}
.jf .jdp .brief li::before{content:counter(b);display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#4b3bd6;color:#fff;font-size:14px;font-weight:900}
.jf .jdp .emp{color:#6f6c78;font-size:14px}
@media (prefers-color-scheme:dark){.jf .jdp .pat{background:#ffffff08}}
/* PPT */
.jdpp{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(70% 60% at 10% 0%,#3a2f7a,transparent 70%),radial-gradient(60% 60% at 100% 100%,#5a2340,transparent 70%),#120f22;color:#fff;--u:min(1vw,1.78vh);opacity:0;transition:opacity .3s;font-family:inherit}
.jdpp.on{opacity:1}
.jdpp>.stage{position:relative;width:calc(100*var(--u));height:calc(56.25*var(--u))}
.jdpp .sl{position:absolute;inset:0;padding:calc(3.6*var(--u)) calc(5*var(--u));box-sizing:border-box;display:flex;flex-direction:column;opacity:0;transform:translateX(3%);transition:opacity .45s,transform .45s cubic-bezier(.2,.8,.3,1);pointer-events:none}
.jdpp .sl.cur{opacity:1;transform:none;pointer-events:auto}.jdpp .sl.past{transform:translateX(-3%)}
.jdpp .kk{font-size:calc(1.3*var(--u));font-weight:800;letter-spacing:.14em;opacity:.65}
.jdpp h1{margin:calc(1*var(--u)) 0 0;font-size:calc(4.4*var(--u));line-height:1.18;font-weight:900;letter-spacing:-.03em}
.jdpp h2{margin:calc(.5*var(--u)) 0 calc(1.4*var(--u));font-size:calc(2.8*var(--u));line-height:1.25;font-weight:900;letter-spacing:-.02em}
.jdpp .sub{font-size:calc(1.6*var(--u));opacity:.82;margin-top:calc(1.2*var(--u));line-height:1.6;word-break:keep-all}
.jdpp .gl{border-radius:calc(1.6*var(--u));background:#ffffff12;border:1px solid #ffffff24;padding:calc(1.4*var(--u)) calc(1.8*var(--u))}
.jdpp .kg{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.4*var(--u));flex:1;min-height:0}
.jdpp .kg>div{display:grid;grid-template-columns:calc(4.6*var(--u)) 1fr;gap:calc(.4*var(--u)) calc(1.2*var(--u));align-content:center}
.jdpp .kg i{font-style:normal;font-size:calc(4*var(--u));line-height:1;grid-row:span 2}
.jdpp .kg b{font-size:calc(2.1*var(--u));font-weight:900;line-height:1.3;word-break:keep-all}
.jdpp .kg small{font-size:calc(1.45*var(--u));opacity:.8;line-height:1.5;word-break:keep-all}
.jdpp .rows{display:grid;gap:calc(.75*var(--u));flex:1;min-height:0;align-content:start}
.jdpp .row{display:grid;grid-template-columns:calc(8.2*var(--u)) 1fr;gap:calc(1.4*var(--u));align-items:start;padding:calc(.8*var(--u)) calc(1.2*var(--u));border-radius:calc(1.1*var(--u));background:#ffffff0d;border:1px solid #ffffff1a}
.jdpp .row.hot{background:#ff4d6d22;border-color:#ff8aa055}
.jdpp .row .t{font-size:calc(2.1*var(--u));font-weight:900;color:#ffd84d;white-space:nowrap;font-variant-numeric:tabular-nums}
.jdpp .row .t small{display:block;font-size:calc(1.1*var(--u));opacity:.7;font-weight:700;color:#fff}
.jdpp .row b{display:block;font-size:calc(1.75*var(--u));font-weight:900;line-height:1.3;word-break:keep-all}
.jdpp .row p{margin:calc(.3*var(--u)) 0 0;font-size:calc(1.35*var(--u));line-height:1.5;opacity:.88;word-break:keep-all}
.jdpp .row .nw{color:#c4b5ff}.jdpp .row .nx{color:#7fd3ff}.jdpp .row .tp{color:#ff9fb0;font-weight:800}
.jdpp .pg2{display:grid;grid-template-columns:calc(30*var(--u)) 1fr;gap:calc(3*var(--u));align-items:center;flex:1;min-height:0}
.jdpp .pg2 .ar{width:100%;height:auto;background:#fff;border-radius:calc(2*var(--u));padding:calc(.6*var(--u));box-sizing:border-box}
.jdpp .pg2 dl{display:grid;grid-template-columns:auto 1fr;gap:calc(.9*var(--u)) calc(1.6*var(--u));margin:0;font-size:calc(1.8*var(--u))}
.jdpp .pg2 dt{font-weight:900;white-space:nowrap;color:#ffd84d}.jdpp .pg2 dd{margin:0;word-break:keep-all;line-height:1.45}
.jdpp .bars{display:grid;gap:calc(.9*var(--u));flex:1;align-content:center}
.jdpp .bars>div{display:grid;grid-template-columns:calc(16*var(--u)) 1fr calc(8*var(--u));gap:calc(1.2*var(--u));align-items:center;font-size:calc(1.7*var(--u));font-weight:800}
.jdpp .bars>div>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.jdpp .bars i{display:block;height:calc(2.2*var(--u));border-radius:999px;background:linear-gradient(90deg,#ff8aa0,#e5484d);transform-origin:left;animation:jdpG .8s cubic-bezier(.2,.8,.3,1) both}
@keyframes jdpG{from{transform:scaleX(0)}}
.jdpp .bars small{font-size:calc(1.3*var(--u));opacity:.75;white-space:nowrap}
.jdpp .bl{margin:0;padding:0;list-style:none;display:grid;gap:calc(1.1*var(--u));counter-reset:b;font-size:calc(2*var(--u));font-weight:800}
.jdpp .bl li{counter-increment:b;display:grid;grid-template-columns:calc(3.6*var(--u)) 1fr;gap:calc(1.2*var(--u));align-items:center;word-break:keep-all}
.jdpp .bl li::before{content:counter(b);display:inline-flex;align-items:center;justify-content:center;width:calc(3.4*var(--u));height:calc(3.4*var(--u));border-radius:50%;background:#7c6cff;font-weight:900;font-size:calc(1.7*var(--u))}
.jdpp .bar{position:fixed;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:10px 16px;font-size:13px;opacity:.55;transition:opacity .3s}
.jdpp .bar:hover{opacity:1}
.jdpp .bar button{display:inline-flex;align-items:center;justify-content:center;height:34px;min-width:34px;padding:0 12px;border-radius:999px;border:1px solid #ffffff40;background:#ffffff14;color:#fff;font:inherit;font-weight:800;cursor:pointer;box-sizing:border-box;white-space:nowrap}
.jdpp .dots{display:flex;gap:6px;flex-wrap:wrap}.jdpp .dots i{width:8px;height:8px;border-radius:50%;background:#ffffff40;cursor:pointer}.jdpp .dots i.on{background:#fff}
.jdpp .pg{margin-left:auto;font-variant-numeric:tabular-nums;white-space:nowrap}
@media (prefers-reduced-motion:reduce){.jdpp .sl,.jdpp .bars i,.jf .jdp .ar .bd{transition:none;animation:none}}
`;
    document.head.appendChild(st);
  }
  const COL = ['#e5484d', '#f08a24', '#7c6cff', '#2f9bd6', '#c9a400', '#d0547a', '#1f9d55', '#8a8f9c'];
  const ROLEC = { '탱': '#3d8fe0', '힐': '#1f9d55', '근딜': '#d24545', '원딜': '#c0602c', '?': '#888' };
  function steps(C) { return C.steps.slice().sort((a, b) => a.t - b.t); }
  function dcount(M, a, b) { return M.D.filter(d => d.rt >= a && d.rt < b).length; }

  function view(S, api) {
    addCss(); STATE.cur = S; S._api = api;
    const C = cfgOf(S.opt.pick.zone); if (!C) return '<div class="jdp"><section><p class="emp">이 던전은 아직 심화 피드백이 없어.</p></section></div>';
    const st = load(S, api), M = model(S, st), wait = !st.done;
    const hot = M.causes.slice(0, 7), cc = k => { const i = hot.findIndex(g => g.k === k); return i >= 0 ? COL[i] : '#a3a8b4'; };
    const hero = `<section class="hero"><div style="min-width:0;flex:1 1 320px"><div class="k">🔬 심화 피드백 · ${esc(C.title)}</div>
      <div class="big">${esc(S.opt.pick.zone)}</div><div class="sub">${esc(C.wall)}</div>
      <div class="nums"><span>벽까지 간 판 <b>${M.R.length}</b> / ${M.T.length}</span>${M.cau ? `<span>인두질까지 <b>${M.cau}</b>판</span>` : ''}${M.t0m ? `<span>우리 판 가호 시각 <b>${mmss(M.t0m)}</b>쯤</span>` : ''}${M.best != null ? `<span>최고 <b>${Math.round(M.best * 10) / 10}%</b></span>` : ''}${wait ? `<span class="jdp-prog prog">트라이 기록 읽는 중 ${st.k} / ${st.n}…</span>` : ''}</div></div>
      <button type="button" class="pptb" data-dpp="1">🎞 PPT로 보기</button></section>`;
    const keys = `<section><h3>딱 네 가지 <small>이것만 지키면 벽을 넘음</small></h3><div class="keys">${C.keys.map(k => `<div><i>${k.ic}</i><b>${esc(k.h)}</b><small>${esc(k.s)}</small></div>`).join('')}</div></section>`;
    // 쓰러진 시각 띠
    const x = t => ((t - C.win[0]) / (C.win[1] - C.win[0]) * 100).toFixed(2);
    const zones = steps(C).filter(s => s.hot).map(s => { const a = Math.max(C.win[0], s.t - 4), b = Math.min(C.win[1], s.t + 9); return `<div class="hz" style="left:${x(a)}%;width:${(x(b) - x(a)).toFixed(2)}%"><b>${esc(s.w.split(' ')[0])}</b></div>`; }).join('');
    const lanes = {}; const dots = M.D.map(d => { const k = Math.round(d.rt); lanes[k] = (lanes[k] || 0) + 1; return `<i class="dt" title="${esc(sec(d.rt))} · ${esc(d.by)} · ${esc(d.ro)}" style="left:${x(d.rt)}%;top:${Math.min(92, 22 + (lanes[k] - 1) * 12)}%;background:${cc(d.by)}"></i>`; }).join('');
    const axis = []; for (let t = 0; t <= C.win[1]; t += 10) axis.push(`<span style="left:${x(t)}%">${t ? '+' + t + '초' : '가호'}</span>`);
    const strip = `<section><h3>벽에서 언제 · 무엇에 쓰러졌나 <small>점 하나 = 한 명 · 가로 = 「${esc(C.anchor)}」 시전부터 지난 초 · 우리 기록 ${M.R.length}판</small></h3>
      ${M.D.length ? `<div class="strip">${zones}${dots}<div class="ax">${axis.join('')}</div></div><div class="cz">${hot.map(g => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<span><i style="background:${cc(g.k)}"></i>${esc(g.k)} ${g.L.length}<small>+${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></span>`; }).join('')}</div>` : `<p class="emp">${wait ? '기록 읽는 중…' : '벽 구간까지 간 판이 아직 없어.'}</p>`}</section>`;
    // 화염구 점검
    const ice = M.ice.need ? `<section><h3>화염구 점검 <small>불이 터질 때 얼음발톱을 가진 사람 중 같이 맞은 비율</small></h3><div class="ck"><div class="rg">${Math.round(M.ice.took / M.ice.need * 100)}%<small>${M.ice.took} / ${M.ice.need}명</small></div>
      <p>얼음발톱은 약 25초 · 얼음구는 같은 사람에게 24.8초마다 옴 → <b>얼음을 받은 뒤 다음 불 한 번</b>을 꼭 맞아야 지워짐. 지금은 얼음 가진 사람 대부분이 불을 비켜 서 있어서 두 번째 얼음구(+34.8초~)에 차례로 쓰러짐. 목표 = 100%.</p></div></section>` : '';
    // 초 단위 택틱표
    const SS = steps(C), rows = SS.map((s, i) => { const nx = SS[i + 1] ? SS[i + 1].t : C.win[1], n = dcount(M, s.t, nx);
      return `<tr class="${s.hot ? 'hot' : ''}"><td class="t">${esc(sec(s.t))}${s.c != null ? `<small>시전 ${esc(sec(s.c))}</small>` : ''}</td>
        <td class="w"><b>${esc(s.w)}${n ? `<span class="dc" title="이 칸 시간대에 쓰러진 수 (우리 기록)">💀 ${n}</span>` : ''}</b>${s.now ? `<span class="nw">＋ 동시에: ${esc(s.now)}</span>` : ''}${s.next ? `<span class="nx">→ 직후: ${esc(s.next)}</span>` : ''}</td>
        <td class="all">${esc(s.all || '')}${s.tip ? `<span class="tip">⚠ ${esc(s.tip)}</span>` : ''}</td>${C.roles.map((r, k) => `<td class="rl">${esc((s.do || [])[k] || '')}</td>`).join('')}</tr>`; }).join('');
    const table = `<section><h3>초 단위 택틱 <small>「${esc(C.anchor)}」 시전 시작 = 0초 · 빨간 줄 = 우리가 쓰러지는 곳 · 💀 = 그 시간대 사망 수</small></h3><div class="tw"><table>
      <tr><th>시각</th><th>무엇이 오나</th><th>모두</th>${C.roles.map(r => `<th title="${esc(r[1])}">${esc(r[0])}</th>`).join('')}</tr>${rows}</table></div></section>`;
    const pats = C.pats ? `<section><h3>인두질 무늬별 자리 <small>${esc(C.patNote)}</small></h3><div class="pats">${C.pats.map(p => `<div class="pat"><h4>${esc(p.name)}<small>우리 판 ${M.pat[p.n] || 0}번</small></h4>${arena(C, p)}
      <dl><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>`).join('')}</div></section>` : '';
    const brief = `<section><h3>다음 트라이 전에 공대장이 말할 것</h3><ol class="brief">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol></section>`;
    return `<div class="jdp">${hero}${keys}${strip}${ice}${table}${pats}${brief}</div>`;
  }

  /* ---------- PPT ---------- */
  function slides(S, M) {
    const C = M.C, SS = steps(C), L = [];
    L.push(`<div class="kk">🔬 심화 피드백</div><h1>${esc(S.opt.pick.zone)}<br>${esc(C.title)}</h1><div class="sub">${esc(C.wall)}</div><div class="sub">벽까지 간 판 ${M.R.length} / ${M.T.length}${M.best != null ? ` · 최고 ${Math.round(M.best * 10) / 10}%` : ''}${M.t0m ? ` · 가호는 우리 판 ${mmss(M.t0m)}쯤` : ''}</div>`);
    L.push(`<div class="kk">한 줄씩</div><h2>딱 네 가지</h2><div class="kg">${C.keys.map(k => `<div class="gl"><i>${k.ic}</i><b>${esc(k.h)}</b><small>${esc(k.s)}</small></div>`).join('')}</div>`);
    if (M.causes.length) { const mx = M.causes[0].L.length;
      L.push(`<div class="kk">우리 기록 ${M.R.length}판</div><h2>벽에서 무엇에 쓰러졌나</h2><div class="bars">${M.causes.slice(0, 7).map((g, i) => { const ts = g.L.map(d => d.rt).sort((a, b) => a - b); return `<div><span>${esc(g.k)}</span><i style="width:${(g.L.length / mx * 100).toFixed(1)}%;animation-delay:${i * 90}ms"></i><small>${g.L.length}명 · +${Math.round(ts[0])}~${Math.round(ts[ts.length - 1])}초</small></div>`; }).join('')}</div>`); }
    if (M.ice.need) L.push(`<div class="kk">화염구 점검</div><h2>얼음 가진 사람이 불을 같이 맞은 비율 <span style="color:#ffd84d">${Math.round(M.ice.took / M.ice.need * 100)}%</span></h2><div class="gl sub" style="font-size:calc(2*var(--u))">🧊 얼음 아이콘 = 다음 불 <b>무조건</b><br>🔥 불 아이콘 = 다음 불 <b>빠지기</b><br>아무것도 없음 = 맞아도 됨 (그러면 다음 불은 빠짐)</div>`);
    // 흐름: 5~6줄씩
    const per = 5; for (let i = 0; i < SS.length; i += per) { const part = SS.slice(i, i + per);
      L.push(`<div class="kk">초 단위 흐름 ${Math.floor(i / per) + 1} / ${Math.ceil(SS.length / per)}</div><h2>${esc(sec(part[0].t))} ~ ${esc(sec(part[part.length - 1].t))}</h2><div class="rows">${part.map(s => `<div class="row${s.hot ? ' hot' : ''}"><div class="t">${esc(sec(s.t))}${s.c != null ? `<small>시전 ${esc(sec(s.c))}</small>` : ''}</div><div><b>${esc(s.w)}</b><p>${s.now ? `<span class="nw">＋ ${esc(s.now)}</span><br>` : ''}${esc(s.all || '')}${s.next ? `<br><span class="nx">→ ${esc(s.next)}</span>` : ''}${s.tip ? `<br><span class="tp">⚠ ${esc(s.tip)}</span>` : ''}</p></div></div>`).join('')}</div>`); }
    (C.pats || []).forEach(p => L.push(`<div class="kk">인두질 · 우리 판 ${M.pat[p.n] || 0}번</div><h2>${esc(p.name)} — 용 ${p.dr.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')}</h2><div class="pg2">${arena(C, p, 1)}<dl><dt>먼저 두 마리</dt><dd>${p.first.map(h => h % 1 ? Math.floor(h) + '시 반' : (h || 12) + '시').join(' · ')} → 초록1</dd><dt>초록1</dt><dd>${esc(p.g1t)}</dd><dt>초록2</dt><dd>${esc(p.g2t)}</dd><dt>무리</dt><dd>${esc(p.grpt)}</dd><dt>보라 4명</dt><dd>${esc(p.purt)}</dd></dl></div>`));
    L.push(`<div class="kk">다음 트라이 전에</div><h2>공대장 브리핑</h2><ol class="bl">${C.brief.map(b => `<li>${esc(b)}</li>`).join('')}</ol>`);
    return L;
  }
  function ppt(S, api) {
    addCss();
    const st = load(S, api), M = model(S, st), L = slides(S, M);
    const host = (S.el && S.el.closest('dialog')) || document.body;
    const ov = document.createElement('div'); ov.className = 'jdpp'; ov.tabIndex = -1;
    ov.innerHTML = `<div class="stage">${L.map(h => `<div class="sl">${h}</div>`).join('')}</div><div class="bar"><button type="button" class="x" aria-label="닫기" title="닫기 (Esc)">✕</button><div class="dots">${L.map((_, k) => `<i data-k="${k}"></i>`).join('')}</div><button type="button" class="fs" title="전체 화면 (F)">⛶ 전체 화면</button><span class="pg"></span></div>`;
    host.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on')); ov.focus();
    let cur = -1; const N = L.length, sl = ov.querySelectorAll('.sl');
    const go = i => { const n = Math.max(0, Math.min(N - 1, i)); if (n === cur) return; cur = n; sl.forEach((s, k) => { s.classList.toggle('cur', k === cur); s.classList.toggle('past', k < cur); }); ov.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === cur)); ov.querySelector('.pg').textContent = `${cur + 1} / ${N}`; };
    const close = () => { document.removeEventListener('keydown', key, true); if (document.fullscreenElement === ov) document.exitFullscreen().catch(() => {}); ov.classList.remove('on'); setTimeout(() => ov.remove(), 320); };
    const fs = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (ov.requestFullscreen) ov.requestFullscreen().catch(() => {}); };
    const key = e => { if (!ov.isConnected) return; const k = e.key;
      if (k === 'Escape') { if (document.fullscreenElement) return; e.preventDefault(); e.stopPropagation(); close(); }
      else if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { e.preventDefault(); e.stopPropagation(); go(cur + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); e.stopPropagation(); go(cur - 1); }
      else if (k === 'Home') { e.preventDefault(); go(0); } else if (k === 'End') { e.preventDefault(); go(N - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); fs(); } };
    document.addEventListener('keydown', key, true);
    if (host.tagName === 'DIALOG') host.addEventListener('cancel', e => { if (ov.isConnected) e.preventDefault(); }, { once: true });
    ov.querySelector('.x').addEventListener('click', close); ov.querySelector('.fs').addEventListener('click', fs);
    ov.querySelectorAll('.dots i').forEach(d => d.addEventListener('click', ev => { ev.stopPropagation(); go(+d.dataset.k); }));
    ov.querySelector('.stage').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); go(e.clientX < r.left + r.width / 3 ? cur - 1 : cur + 1); });
    go(0);
  }
  function bind(S) {
    S.el.querySelectorAll('.jdp [data-dpp]').forEach(b => b.addEventListener('click', () => ppt(S, S._api)));
  }
  window.JamDeep = { has: z => !!cfgOf(z), view, bind, ppt, _one: one };
})();
