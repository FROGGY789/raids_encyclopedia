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
  const JOBK = { PLD: '나', WAR: '전', DRK: '암', GNB: '건', WHM: '백', SCH: '학', AST: '점', SGE: '현', MNK: '몽', DRG: '용', NIN: '닌', SAM: '사', RPR: '리', VPR: '바', BRD: '음', MCH: '기', DNC: '무', BLM: '흑', SMN: '소', RDM: '적', PCT: '픽' };
  const ROLE = j => ['PLD', 'WAR', 'DRK', 'GNB'].includes(j) ? 'T' : ['WHM', 'SCH', 'AST', 'SGE'].includes(j) ? 'H' : 'D';
  const RC = { T: '#2f6fe4', H: '#2e9e55', D: '#d24545' };
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = (a, d) => { const r = a * Math.PI / 180; return [Math.sin(r) * d, -Math.cos(r) * d]; };
  const median = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
  const css = `
.jrp{display:grid;grid-template-columns:minmax(0,min(72vh,760px)) 280px;gap:14px;align-items:start}
@media(max-width:900px){.jrp{grid-template-columns:1fr}}
.jrp .stage{position:relative;background:var(--card,#ececef);border-radius:18px;overflow:hidden;aspect-ratio:1;max-height:72vh}
.jrp canvas{display:block;width:100%;height:100%}
.jrp .cast{position:absolute;left:50%;top:12px;transform:translateX(-50%);background:rgba(20,18,26,.82);color:#fff;font-weight:800;font-size:13px;padding:5px 12px;border-radius:999px;white-space:nowrap;pointer-events:none;transition:opacity .2s}
.jrp .ctl{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
.jrp .ctl button{font:inherit;font-size:13px;font-weight:800;padding:6px 12px;border-radius:999px;border:1px solid var(--line,#dddbe2);background:var(--bg,#fff);cursor:pointer;color:inherit}
.jrp .ctl button[aria-pressed=true]{background:var(--ink,#16151a);color:var(--bg,#fff)}
.jrp .bar{position:relative;flex:1 1 100%;height:30px}
.jrp .bar input{width:100%;margin:0}
.jrp .bar i{position:absolute;top:0;width:2px;height:10px;transform:translateX(-1px);pointer-events:none}
.jrp .side{font-size:13px;display:flex;flex-direction:column;gap:6px}
.jrp .side .p{display:grid;grid-template-columns:22px minmax(0,1fr) 46px;gap:6px;align-items:center;padding:4px 6px;border-radius:8px}
.jrp .side .p.dead{opacity:.45;text-decoration:line-through}
.jrp .side .p i{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;color:#fff;font-style:normal;font-size:11px;font-weight:800}
.jrp .side .hp{height:6px;border-radius:3px;background:color-mix(in srgb,var(--line,#dddbe2) 70%,transparent);overflow:hidden}.jrp .side .hp u{display:block;height:100%;background:#2e9e55}
.jrp .side .ev{font-size:12px;color:var(--sub,#6f6c78);line-height:1.5;max-height:240px;overflow:auto;border-top:1px solid var(--line,#dddbe2);padding-top:6px}
.jrp .side .ev b{color:var(--ink,#16151a)}
.jrp label{font-size:13px;display:inline-flex;gap:6px;align-items:center;cursor:pointer}
.jrp .ghostnote{font-size:12px;color:var(--sub,#6f6c78)}
`;
  let cssOn = false;

  function prep(sum) {
    const pos = sum.pos || {}, PL = (sum.players || []).filter(p => pos[p.id] && pos[p.id].length);
    if (!PL.length) return null;
    const EN = (sum.enemies || []).filter(e => pos[e.id] && pos[e.id].length);
    const boss = EN.find(e => e.boss) || EN.sort((a, b) => (b.max || 0) - (a.max || 0))[0];
    // 판 가운데: 보스가 서 있던 자리(중앙값) 또는 파티 평균
    const pts = boss ? pos[boss.id] : PL.flatMap(p => pos[p.id]);
    const cx = median(pts.map(q => q[1])), cy = median(pts.map(q => q[2]));
    const dists = PL.flatMap(p => pos[p.id].map(q => Math.hypot(q[1] - cx, q[2] - cy))).sort((a, b) => a - b);
    const R = Math.max(12, Math.min(50, (dists[Math.floor(dists.length * 0.96)] || 20) * 1.12));
    // 역할 칸: T1 T2 H1 H2 D1~D4 (직업 순서대로)
    const used = { T: 0, H: 0, D: 0 }, SL = { T: ['T1', 'T2'], H: ['H1', 'H2'], D: ['D1', 'D2', 'D3', 'D4'] };
    PL.forEach(p => { const r = ROLE(p.job); p._slot = SL[r][used[r]++] || null; p._role = r; });
    const deaths = (sum.deaths || []).map(d => ({ t: d.t, id: d.id, name: d.name, by: d.by })).sort((a, b) => a.t - b.t);
    const casts = (sum.bossCasts || []).filter(c => c[2] === 'begin').map(c => ({ t: c[0], n: c[1] }));
    return { pos, PL, EN, boss, cx, cy, R, deaths, casts, dur: sum.dur };
  }
  // 1초 간격(빈 곳 있음) 기록을 시간으로 보간
  function at(arr, t) {
    const s = t / 1000; let lo = 0, hi = arr.length - 1;
    if (s <= arr[0][0]) return arr[0]; if (s >= arr[hi][0]) return arr[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m][0] <= s) lo = m; else hi = m; }
    const a = arr[lo], b = arr[hi], u = (s - a[0]) / Math.max(1e-6, b[0] - a[0]);
    if (b[0] - a[0] > 6) return a; // 오래 기록이 없으면 그 자리에 있던 걸로
    return [s, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, b[3], a[4] != null && b[4] != null ? a[4] + (b[4] - a[4]) * u : (b[4] != null ? b[4] : a[4])];
  }
  // 공략 카드의 역할 위치 (노트 좌표: 반지름 100, 북쪽 = -y)
  function ghostOf(zone, castName) {
    const L = window.JamNoteLink; if (!L || !castName) return null;
    const r = L.raidOf(zone); if (!r) return null;
    const f = L.cardOf(r, castName); if (!f || !f.card || !f.card.d) return null;
    const roles = {};
    f.card.d.forEach(o => { if (o && o.p && (o.xy || o.at)) roles[o.p] = o.xy ? o.xy : P(o.at[0], o.at[1]); });
    return Object.keys(roles).length ? { title: f.title, roles } : null;
  }

  function mount(el, sum, opt) {
    opt = opt || {};
    if (!cssOn) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); cssOn = true; }
    const D = prep(sum);
    if (!D) { el.innerHTML = '<p class="empty">이 기록에는 위치 정보가 없어서 리플레이를 못 함. 위치 기록을 시작한 뒤(ACT 실시간) 한 전투부터 볼 수 있음.</p>'; return () => {}; }
    let t = Math.min(opt.t0 || 0, D.dur), play = false, speed = 2, ghost = true, last = 0, raf = 0;
    el.innerHTML = `<div class="jrp"><div><div class="stage"><canvas></canvas><div class="cast" style="opacity:0"></div></div>
      <div class="ctl"><button type="button" class="pp">▶ 재생</button>${[1, 2, 4, 8].map(v => `<button type="button" class="sp" data-v="${v}" aria-pressed="${v === speed}">${v}x</button>`).join('')}
        <label><input type="checkbox" class="gh" checked> 공략 위치 겹치기</label><span class="tm" style="margin-left:auto;font-weight:800;font-variant-numeric:tabular-nums"></span>
        <div class="bar"><input type="range" min="0" max="${D.dur}" step="100" value="${t}" aria-label="시간">${D.deaths.map(d => `<i style="left:${d.t / D.dur * 100}%;background:#d6113f" title="${mmss(d.t)} ${esc(d.name)} 사망"></i>`).join('')}</div></div>
      <p class="ghostnote"></p></div>
      <div class="side"><div class="rpl"></div><div class="ev"></div></div></div>`;
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), castEl = el.querySelector('.cast'), rng = el.querySelector('input[type=range]'), tmEl = el.querySelector('.tm'), plEl = el.querySelector('.rpl'), evEl = el.querySelector('.ev'), gnEl = el.querySelector('.ghostnote');
    const ppB = el.querySelector('.pp');
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(); };
    const W = () => cv.getBoundingClientRect().width;
    const toS = (x, y) => { const w = W(), s = w / 2 / (D.R * 1.08); return [w / 2 + (x - D.cx) * s, w / 2 + (y - D.cy) * s]; };
    const noteS = q => { const w = W(), s = w / 2 / 108; return [w / 2 + q[0] * s, w / 2 + q[1] * s]; }; // 노트 반지름 100 = 판 반지름
    let ghostCache = { k: null, g: null };
    function curCast() { let c = null; for (const x of D.casts) { if (x.t <= t) c = x; else break; } return c; }
    function draw() {
      const w = W(); if (!w) return;
      ctx.clearRect(0, 0, w, w);
      // 판
      const [ox, oy] = toS(D.cx, D.cy), rr = w / 2 / 1.08;
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,110,150,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.setLineDash([4, 6]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, rr / 2, 0, Math.PI * 2); ctx.moveTo(ox - rr, oy); ctx.lineTo(ox + rr, oy); ctx.moveTo(ox, oy - rr); ctx.lineTo(ox, oy + rr); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(80,70,110,.6)'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('북', ox, oy - rr + 14);
      // 공략 위치 (반투명)
      const c = curCast(), live = c && t - c.t < 12000 ? c : null;
      castEl.style.opacity = c && t - c.t < 4000 ? 1 : 0; if (c) castEl.textContent = c.n;
      if (ghost && live) {
        if (ghostCache.k !== live.n) ghostCache = { k: live.n, g: ghostOf(opt.zone, live.n) };
        const g = ghostCache.g;
        gnEl.textContent = g ? `공략 위치: 「${g.title}」 카드 (반투명 = 공략에서 서야 할 자리)` : '';
        if (g) Object.entries(g.roles).forEach(([role, q]) => { const [x, y] = noteS(q); ctx.globalAlpha = .28; ctx.fillStyle = RC[role[0]] || '#888'; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .7; ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui,sans-serif'; ctx.fillText(role, x, y + 3.5); ctx.globalAlpha = 1; });
      } else gnEl.textContent = '';
      // 적
      D.EN.forEach(e => { const a = at(D.pos[e.id], t); if (a[4] === 0) return; const [x, y] = toS(a[1], a[2]), big = e === D.boss; ctx.fillStyle = big ? '#b3263a' : '#7a3b4a'; ctx.beginPath(); ctx.arc(x, y, big ? 15 : 8, 0, Math.PI * 2); ctx.fill(); if (big) { ctx.fillStyle = '#5a1f2b'; ctx.font = '800 11px system-ui,sans-serif'; ctx.fillText(String(e.name || '').slice(0, 8), x, y - 20); } });
      // 사람
      const dead = new Set(D.deaths.filter(d => d.t <= t).map(d => d.id));
      plEl.innerHTML = '';
      D.PL.forEach(p => {
        const a = at(D.pos[p.id], t), [x, y] = toS(a[1], a[2]), dd = dead.has(p.id), col = RC[p._role];
        // 공략 자리와 이어 주는 점선
        if (ghost && ghostCache.g && live && p._slot && ghostCache.g.roles[p._slot]) { const [gx, gy] = noteS(ghostCache.g.roles[p._slot]); ctx.strokeStyle = col; ctx.globalAlpha = .35; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(gx, gy); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        ctx.fillStyle = dd ? '#9a97a3' : col; ctx.beginPath(); ctx.arc(x, y, p.me ? 10 : 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = p.me ? 3 : 2; ctx.stroke();
        if (!dd && a[3] != null) { const hx = x + Math.sin(a[3]) * 13, hy = y + Math.cos(a[3]) * 13; /* 게임 방향: 0 = 남쪽 */ ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(hx, hy); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui,sans-serif'; ctx.fillText(dd ? '✕' : (p._slot || JOBK[p.job] || ''), x, y + 3.5);
        const hp = dd ? 0 : (a[4] != null ? a[4] : 100);
        plEl.insertAdjacentHTML('beforeend', `<div class="p${dd ? ' dead' : ''}"><i style="background:${col}">${esc(JOBK[p.job] || '?')}</i><span>${esc(p.name)}${p._slot ? ` <small style="color:var(--sub,#6f6c78)">${p._slot}</small>` : ''}</span><span class="hp"><u style="width:${Math.max(0, Math.min(100, hp))}%;background:${hp < 30 ? '#d6113f' : hp < 60 ? '#e58a00' : '#2e9e55'}"></u></span></div>`);
      });
      tmEl.textContent = `${mmss(t)} / ${mmss(D.dur)}`;
      rng.value = t;
      const recent = D.deaths.filter(d => d.t <= t && t - d.t < 20000).map(d => `<div><b>${mmss(d.t)} ${esc(d.name)}</b> 사망 ← ${esc(d.by)}</div>`).concat(D.casts.filter(x => x.t <= t && t - x.t < 15000).slice(-5).reverse().map(x => `<div>${mmss(x.t)} 보스 시전 「${esc(x.n)}」</div>`));
      evEl.innerHTML = recent.join('') || '<div>-</div>';
      if (opt.onTime) opt.onTime(t);
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!play) { last = now; return; }
      t = Math.min(D.dur, t + (now - (last || now)) * speed); last = now;
      if (t >= D.dur) { play = false; ppB.textContent = '▶ 재생'; }
      draw();
    }
    ppB.addEventListener('click', () => { play = !play; if (t >= D.dur) t = 0; ppB.textContent = play ? '❚❚ 멈춤' : '▶ 재생'; });
    el.querySelectorAll('.sp').forEach(b => b.addEventListener('click', () => { speed = +b.dataset.v; el.querySelectorAll('.sp').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
    el.querySelector('.gh').addEventListener('change', e => { ghost = e.target.checked; draw(); });
    rng.addEventListener('input', () => { t = +rng.value; draw(); });
    const ro = new ResizeObserver(fit); ro.observe(cv);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }
  window.JamReplay = { mount, prep };
})();
