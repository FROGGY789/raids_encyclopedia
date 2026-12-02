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
.jrp .dban{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);max-width:92%;background:#e5484d;color:#fff;font-size:13.5px;padding:8px 14px;border-radius:14px;box-shadow:0 10px 26px -10px #e5484daa;pointer-events:none;transition:opacity .2s;text-align:center}
.jrp .dban small{display:block;font-size:12px;font-weight:600;opacity:.92;margin-top:2px}
.jrp .bar i.dm{height:16px;width:4px;border-radius:2px;background:#e5484d;top:-3px;pointer-events:auto;cursor:pointer;transform:translateX(-2px)}
.jrp .djump{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px;font-size:12px}.jrp .djump span{color:var(--sub,#6f6c78);font-weight:700}
.jrp .djump button{font:inherit;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;border:0;background:#ffe7e9;color:#c0283a;cursor:pointer}
.jrp .side .ev .evd{background:#ffe7e9;border-radius:8px;padding:4px 8px;margin:2px 0;color:#8a1c2b}.jrp .side .ev .evd em{font-style:normal;font-weight:800}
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
    const casts = (sum.bossCasts || []).filter(c => c[2] === 'begin').map(c => ({ t: c[0], n: c[1] })).filter((c, i, A) => !A.slice(Math.max(0, i - 8), i).some(x => x.n === c.n && c.t - x.t < 1500)); // 쫄 여럿이 같은 기술 → 한 번만
    return { pos, PL, EN, boss, cx, cy, R, deaths, casts, dur: sum.dur };
  }
  // 1초 간격(빈 곳 있음) 기록을 시간으로 보간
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
      if (o.p && (o.xy || o.at)) roles[o.p] = o.xy ? o.xy : P(o.at[0], o.at[1]);
      else if (o.z && (o.xy || o.at || o.z === 'band')) zones.push(Object.assign({}, o, { c: o.z === 'band' ? null : (o.xy ? pt(o.xy) : P(o.at[0], o.at[1])), a: o.a && pt(o.a), b: o.z === 'band' ? pt(o.b) : o.b }));
    });
    return Object.keys(roles).length || zones.length ? { title: f.title, roles, zones } : null;
  }

  function mount(el, sum, opt) {
    opt = opt || {};
    if (!cssOn) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); cssOn = true; }
    const D = prep(sum);
    if (!D) { el.innerHTML = '<p class="empty">이 기록에는 위치 정보가 없어서 리플레이를 못 함. 위치 기록을 시작한 뒤(ACT 실시간) 한 전투부터 볼 수 있음.</p>'; return () => {}; }
    // 사망 원인(분석 결과가 있으면)
    const CZ = opt.causes || [];
    D.deaths.forEach(d => { const c = CZ.find(x => (x.id === d.id || x.name === d.name) && Math.abs(x.t - d.t) < 2500); if (c) { d.why = c.why; if (c.sk) d.by = c.sk; } });
    let t = Math.min(opt.t0 || 0, D.dur), play = false, speed = 2, ghost = true, zonesOn = true, stopAtDeath = true, last = 0, raf = 0, holdUntil = 0, lastSide = -1, evKey = '';
    el.innerHTML = `<div class="jrp"><div><div class="stage"><canvas></canvas><div class="cast" style="opacity:0"></div><div class="dban" style="opacity:0"></div></div>
      <div class="ctl"><button type="button" class="pp">▶ 재생</button>${[1, 2, 4, 8].map(v => `<button type="button" class="sp" data-v="${v}" aria-pressed="${v === speed}">${v}x</button>`).join('')}
        <label><input type="checkbox" class="gh" checked> 공략 위치</label><label><input type="checkbox" class="zn" checked> 바닥 기믹</label><label><input type="checkbox" class="sd" checked> 사망 때 잠깐 멈춤</label><span class="tm" style="margin-left:auto;font-weight:800;font-variant-numeric:tabular-nums"></span>
        <div class="bar"><input type="range" min="0" max="${D.dur}" step="100" value="${t}" aria-label="시간">${D.deaths.map(d => `<i class="dm" data-t="${d.t}" style="left:${d.t / D.dur * 100}%" title="${mmss(d.t)} ${esc(d.name)} 사망 · ${esc(d.why || d.by)}"></i>`).join('')}</div></div>
      ${D.deaths.length ? `<div class="djump"><span>사망 바로 가기</span>${D.deaths.map(d => `<button type="button" data-t="${d.t}">${mmss(d.t)} ${esc(d.name)}${d.by ? ` · ${esc(d.by)}` : ''}</button>`).join('')}</div>` : ''}
      <p class="ghostnote"></p></div>
      <div class="side"><div class="rpl">${D.PL.map(p => `<div class="p" data-id="${p.id}"><i style="background:${RC[p._role]}">${esc(JOBK[p.job] || '?')}</i><span>${esc(p.name)}${p._slot ? ` <small style="color:var(--sub,#6f6c78)">${p._slot}</small>` : ''}</span><span class="hp"><u></u></span></div>`).join('')}</div><div class="ev"></div></div></div>`;
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), castEl = el.querySelector('.cast'), banEl = el.querySelector('.dban'), rng = el.querySelector('input[type=range]'), tmEl = el.querySelector('.tm'), evEl = el.querySelector('.ev'), gnEl = el.querySelector('.ghostnote');
    const rows = new Map([...el.querySelectorAll('.rpl .p')].map(r => [r.dataset.id, { r, u: r.querySelector('u'), dead: null, hp: -1 }]));
    const ppB = el.querySelector('.pp');
    let cw = 0; // 판 크기는 바뀔 때만 잼 (매 프레임 재면 버벅임)
    const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cw = r.width; cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); draw(true); };
    const toS = (x, y) => { const s = cw / 2 / (D.R * 1.08); return [cw / 2 + (x - D.cx) * s, cw / 2 + (y - D.cy) * s]; };
    const noteS = q => { const s = cw / 2 / 108; return [cw / 2 + q[0] * s, cw / 2 + q[1] * s]; }; // 노트 반지름 100 = 판 반지름
    const nS = cw0 => cw0 / 2 / 108;
    let ghostCache = { k: null, g: null };
    function curCast() { let c = null; for (const x of D.casts) { if (x.t <= t) c = x; else break; } return c; }
    // 공략 카드의 장판(반투명 빨강 / 안전 = 초록)
    function drawZones(g, fade) {
      const k = nS(cw);
      g.zones.forEach(z => {
        const safe = /buf|safe|ok/.test(String(z.k || '')); ctx.globalAlpha = .22 * fade; ctx.fillStyle = safe ? '#2e9e55' : '#e5484d'; ctx.strokeStyle = safe ? '#2e9e55' : '#e5484d'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        if (z.z === 'c' && z.c) { const [x, y] = noteS(z.c); ctx.arc(x, y, (z.r || 10) * k, 0, Math.PI * 2); }
        else if (z.z === 'donut' && z.c) { const [x, y] = noteS(z.c); ctx.arc(x, y, (z.r2 || 100) * k, 0, Math.PI * 2); ctx.arc(x, y, (z.r1 || 0) * k, 0, Math.PI * 2, true); }
        else if (z.z === 'cone' && z.c) { const [x, y] = noteS(z.c), w = (z.w || 90) * Math.PI / 180, d = ((z.dir || 0) - 90) * Math.PI / 180; ctx.moveTo(x, y); ctx.arc(x, y, (z.len || 100) * k, d - w / 2, d + w / 2); ctx.closePath(); }
        else if (z.z === 'band' && z.a && z.b) { const [ax, ay] = noteS(z.a), [bx, by] = noteS(z.b), L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L * (z.w || 10) * k / 2, ny = (bx - ax) / L * (z.w || 10) * k / 2; ctx.moveTo(ax + nx, ay + ny); ctx.lineTo(bx + nx, by + ny); ctx.lineTo(bx - nx, by - ny); ctx.lineTo(ax - nx, ay - ny); ctx.closePath(); }
        else return;
        ctx.fill('evenodd'); ctx.globalAlpha = .5 * fade; ctx.stroke(); ctx.globalAlpha = 1;
      });
    }
    function draw(force) {
      const w = cw; if (!w) return;
      ctx.clearRect(0, 0, w, w);
      // 판
      const [ox, oy] = toS(D.cx, D.cy), rr = w / 2 / 1.08;
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(ox, oy, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,110,150,.55)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.setLineDash([4, 6]); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, rr / 2, 0, Math.PI * 2); ctx.moveTo(ox - rr, oy); ctx.lineTo(ox + rr, oy); ctx.moveTo(ox, oy - rr); ctx.lineTo(ox, oy + rr); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(80,70,110,.6)'; ctx.font = '700 12px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('북', ox, oy - rr + 14);
      // 보스 시전 → 공략 카드 (장판 + 서야 할 자리)
      const c = curCast(), live = c && t - c.t < 12000 ? c : null;
      castEl.style.opacity = c && t - c.t < 4000 ? 1 : 0; if (c && castEl.textContent !== c.n) castEl.textContent = c.n;
      if ((ghost || zonesOn) && live) {
        if (ghostCache.k !== live.n) ghostCache = { k: live.n, g: ghostOf(opt.zone, live.n) };
        const g = ghostCache.g, fade = Math.max(0.25, 1 - (t - live.t) / 12000);
        const note = g ? `「${g.title}」 카드 기준 · ${zonesOn && g.zones.length ? '빨강 = 맞으면 안 되는 바닥 · ' : ''}${ghost ? '반투명 원 = 서야 할 자리' : ''}` : '';
        if (gnEl.textContent !== note) gnEl.textContent = note;
        if (g && zonesOn) drawZones(g, fade);
        if (g && ghost) Object.entries(g.roles).forEach(([role, q]) => { const [x, y] = noteS(q); ctx.globalAlpha = .28; ctx.fillStyle = RC[role[0]] || '#888'; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .7; ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui,sans-serif'; ctx.fillText(role, x, y + 3.5); ctx.globalAlpha = 1; });
      } else if (gnEl.textContent) gnEl.textContent = '';
      // 적
      D.EN.forEach(e => { const P = D.pos[e.id], big = e === D.boss; if (!big && (t / 1000 < P[0][0] - 0.5 || t / 1000 > P[P.length - 1][0] + 1.5)) return; // 쫄은 나타난 동안만(죽거나 터지면 사라짐)
        const a = at(P, t); if (a[4] === 0) return; const [x, y] = toS(a[1], a[2]);
        const nm = String(e.name || ''), gaol = /감옥|牢獄|gaol/i.test(nm), bomb = /폭탄|bomb/i.test(nm);
        ctx.fillStyle = big ? '#b3263a' : gaol ? '#8a8796' : bomb ? '#e07b1a' : '#7a3b4a';
        if (gaol) { ctx.fillRect(x - 9, y - 9, 18, 18); } else { ctx.beginPath(); ctx.arc(x, y, big ? 15 : 8, 0, Math.PI * 2); ctx.fill(); }
        if (!big) { const lb = gaol ? '감옥' : bomb ? '폭탄' : nm.replace(/^타이탄의 /, '').slice(0, 4); ctx.fillStyle = '#3b2a30'; ctx.font = '700 10px system-ui,sans-serif'; ctx.fillText(lb, x, y + 20); }
        if (big) { ctx.fillStyle = '#5a1f2b'; ctx.font = '800 11px system-ui,sans-serif'; ctx.fillText(String(e.name || '').slice(0, 8), x, y - 20); } });
      // 사람
      const dead = new Set(D.deaths.filter(d => d.t <= t).map(d => d.id)), side = Math.floor(t / 150) !== lastSide || force;
      D.PL.forEach(p => {
        const a = at(D.pos[p.id], t), [x, y] = toS(a[1], a[2]), dd = dead.has(p.id), col = RC[p._role];
        if (ghost && ghostCache.g && live && p._slot && ghostCache.g.roles[p._slot]) { const [gx, gy] = noteS(ghostCache.g.roles[p._slot]); ctx.strokeStyle = col; ctx.globalAlpha = .35; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(gx, gy); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        ctx.fillStyle = dd ? '#9a97a3' : col; ctx.beginPath(); ctx.arc(x, y, p.me ? 10 : 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = p.me ? 3 : 2; ctx.stroke();
        if (!dd && a[3] != null) { const hx = x + Math.sin(a[3]) * 13, hy = y + Math.cos(a[3]) * 13; /* 게임 방향: 0 = 남쪽 */ ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(hx, hy); ctx.stroke(); }
        ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui,sans-serif'; ctx.fillText(dd ? '✕' : (p._slot || JOBK[p.job] || ''), x, y + 3.5);
        if (side) { const R0 = rows.get(String(p.id)); if (R0) { const hp = dd ? 0 : Math.round(a[4] != null ? a[4] : 100); if (R0.dead !== dd) { R0.r.classList.toggle('dead', dd); R0.dead = dd; } if (R0.hp !== hp) { R0.u.style.width = Math.max(0, Math.min(100, hp)) + '%'; R0.u.style.background = hp < 30 ? '#d6113f' : hp < 60 ? '#e58a00' : '#2e9e55'; R0.hp = hp; } } }
      });
      // 사망 강조: 쓰러진 자리에 퍼지는 빨간 고리 + 이름·원인 (5초)
      let ban = null;
      D.deaths.forEach(d => {
        const age = t - d.t; if (age < 0 || age > 5000) return;
        const p = D.PL.find(q => q.id === d.id); if (!p) return;
        const a = at(D.pos[p.id], d.t), [x, y] = toS(a[1], a[2]), k = age / 5000;
        for (let i = 0; i < 2; i++) { const kk = (k * 2 + i * 0.5) % 1; ctx.globalAlpha = (1 - kk) * 0.8; ctx.strokeStyle = '#e5484d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 12 + kk * 34, 0, Math.PI * 2); ctx.stroke(); }
        ctx.globalAlpha = 1; ctx.font = '900 13px system-ui,sans-serif'; const label = `✕ ${d.name}`, tw = ctx.measureText(label).width + 14;
        ctx.fillStyle = '#e5484d'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - tw / 2, y - 38, tw, 20, 10) : ctx.rect(x - tw / 2, y - 38, tw, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(label, x, y - 23.5);
        ban = d;
      });
      const bt = ban ? `✕ ${mmss(ban.t)} ${ban.name} — 「${ban.by}」${ban.why ? `<small>${esc(ban.why)}</small>` : ''}` : '';
      if (banEl._k !== bt) { banEl._k = bt; banEl.innerHTML = ban ? `<b>✕ ${mmss(ban.t)} ${esc(ban.name)}</b> 「${esc(ban.by)}」${ban.why ? `<small>${esc(ban.why)}</small>` : ''}` : ''; banEl.style.opacity = ban ? 1 : 0; }
      if (side) {
        lastSide = Math.floor(t / 150);
        const tm = `${mmss(t)} / ${mmss(D.dur)}`; if (tmEl.textContent !== tm) tmEl.textContent = tm;
        if (document.activeElement !== rng) rng.value = t;
        const evs = D.deaths.filter(d => d.t <= t && t - d.t < 20000).map(d => `<div class="evd"><b>${mmss(d.t)} ${esc(d.name)} 사망</b> ← 「${esc(d.by)}」</div>`).concat(D.casts.filter(x => x.t <= t && t - x.t < 15000).slice(-5).reverse().map(x => `<div>${mmss(x.t)} 보스 시전 「${esc(x.n)}」</div>`));
        const k2 = evs.join(''); if (k2 !== evKey) { evKey = k2; evEl.innerHTML = k2 || '<div>-</div>'; }
        if (opt.onTime) opt.onTime(t);
      }
    }
    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (!play) { last = now; return; }
      const dt = Math.min(100, now - (last || now)); last = now; // 탭이 멈췄다 돌아와도 한 번에 튀지 않게
      if (now < holdUntil) { draw(); return; }
      const t1 = Math.min(D.dur, t + dt * speed);
      // 사망 순간에 1.2초 멈춤
      if (stopAtDeath) { const d = D.deaths.find(x => x.t > t && x.t <= t1); if (d) { t = d.t; holdUntil = now + 1200; draw(true); return; } }
      t = t1;
      if (t >= D.dur) { play = false; ppB.textContent = '▶ 재생'; }
      draw();
    }
    ppB.addEventListener('click', () => { play = !play; if (t >= D.dur) t = 0; ppB.textContent = play ? '❚❚ 멈춤' : '▶ 재생'; });
    el.querySelectorAll('.sp').forEach(b => b.addEventListener('click', () => { speed = +b.dataset.v; el.querySelectorAll('.sp').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }));
    el.querySelector('.gh').addEventListener('change', e => { ghost = e.target.checked; draw(true); });
    el.querySelector('.zn').addEventListener('change', e => { zonesOn = e.target.checked; draw(true); });
    el.querySelector('.sd').addEventListener('change', e => { stopAtDeath = e.target.checked; });
    rng.addEventListener('input', () => { t = +rng.value; draw(true); });
    el.querySelectorAll('.djump button, .bar i.dm').forEach(b => b.addEventListener('click', () => { t = Math.max(0, +b.dataset.t - 3000); draw(true); }));
    const ro = new ResizeObserver(fit); ro.observe(cv);
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }
  window.JamReplay = { mount, prep };
})();
