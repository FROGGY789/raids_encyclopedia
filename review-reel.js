/* review-reel.js — 1:1 과외 「장기집중반」: 그 릴(같은 날 연달아 한 트라이) 전체를 한 사람 기준으로 보고 코칭
 * 데이터: 파티 피드백이 릴 트라이마다 만드는 요약(digest)의 players[].tu (1:1 과외 결과를 짧게 줄인 것)
 * 1) 릴 성적표: 트라이별 4과목 흐름 + 진도 + 베스트 트라이
 * 2) 릴 숙제 TOP3: 여러 판에서 반복된 것 우선
 * 3) 초반 vs 후반: 나아진 것 / 그대로 / 나빠진 것
 * 4) 다음 릴 숙제 체크 */
(() => {
  let U = null;
  const CAT = { mech: ['① 기믹', '#d6113f'], mit: ['② 외생기', '#2f7bf0'], rot: ['③ 딜사이클', '#7b4fd6'], live: ['④ 생존', '#e58a00'] };
  const GRADE = v => v == null ? '-' : v >= 90 ? 'S' : v >= 80 ? 'A' : v >= 65 ? 'B' : v >= 50 ? 'C' : 'D';
  const GC = v => v == null ? '#a3a0b5' : v >= 90 ? '#1f8a55' : v >= 80 ? '#2f7bf0' : v >= 65 ? '#c58a00' : '#d6113f';
  const nmK = s => String(s || '').replace(/\s+/g, '').toLowerCase();
  const sec = ms => `${Math.round(ms / 1000)}초`;
  const LSK = 'jamkeon.reel.ck';
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(LSK) || '{}'); } catch (e) { return {}; } };
  const lsPut = o => { try { localStorage.setItem(LSK, JSON.stringify(o)); } catch (e) {} };
  const CSS = `.rl-hd{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;margin:0 0 6px}.rl-hd h3{margin:0}.rl-note{color:var(--sub,#8a8796);font-size:13px;margin:4px 0 14px}
  .rl-sec{background:var(--card,#fff);border:1px solid var(--line,#ecebf1);border-radius:14px;padding:16px 18px;margin:0 0 14px}.rl-sec>h4{margin:0 0 10px;font-size:16px}.rl-sec>h4 small{font-weight:600;color:var(--sub,#8a8796);font-size:12px;margin-left:6px}
  .rl-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:0 0 12px}.rl-kpi>div{background:var(--soft,#f6f4fb);border-radius:12px;padding:10px 12px}.rl-kpi b{display:block;font-size:22px;font-weight:900}.rl-kpi span{font-size:12px;color:var(--sub,#8a8796);font-weight:700}
  .rl-ch{width:100%;max-width:820px;height:auto;display:block;margin:0 auto}.rl-lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;font-weight:700;margin:6px 0 0}.rl-lg i{display:inline-block;width:12px;height:3px;border-radius:2px;background:var(--c);vertical-align:middle;margin-right:4px}
  .rl-tb{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}.rl-tb th{font-size:11px;color:var(--sub,#8a8796);text-align:center;padding:4px;font-weight:800}.rl-tb td{text-align:center;padding:5px 4px;border-top:1px solid var(--line,#ecebf1)}.rl-tb td:first-child,.rl-tb th:first-child{text-align:left}
  .rl-tb tr.best td{background:rgba(31,138,85,.08)}.rl-tb .gd{display:inline-block;min-width:22px;font-weight:900;color:var(--gc)}.rl-tb .bst{font-size:11px;font-weight:800;color:#1f8a55;margin-left:4px}
  .rl-hw{display:grid;gap:10px}.rl-hw>div{border-left:5px solid var(--c);background:var(--soft,#f6f4fb);border-radius:10px;padding:10px 14px}.rl-hw b.n{color:var(--c);font-size:20px;font-weight:900;margin-right:8px}.rl-hw .t{font-weight:800;font-size:15px}.rl-hw p{margin:4px 0 0;font-size:13px;color:var(--sub2,#5d5a6a)}
  .rl-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.rl-chips button{font:inherit;font-size:12px;font-weight:700;border:1px solid var(--line,#dcd8e8);background:var(--card,#fff);color:inherit;border-radius:99px;padding:1px 9px;cursor:pointer}.rl-chips button:hover{border-color:var(--c);color:var(--c)}.rl-chips span{font-size:12px;font-weight:700;color:var(--sub,#8a8796);padding:1px 6px}
  .rl-tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.rl-tr>div{border-radius:12px;padding:10px 12px;background:var(--soft,#f6f4fb)}.rl-tr h5{margin:0 0 6px;font-size:14px}.rl-tr ul{margin:0;padding-left:18px;font-size:13px}.rl-tr li{margin:2px 0}
  .rl-ck label{display:flex;gap:8px;align-items:flex-start;padding:6px 0;font-size:14px;cursor:pointer}.rl-ck input{margin-top:3px}
  @media (max-width:700px){.rl-tr{grid-template-columns:1fr}}
  @media (prefers-color-scheme:dark){:root:not([data-theme=light]) .rl-sec{--card:#1d1a26;--line:#2e2a3a;--soft:#262233;--sub2:#b7b3c6}}
  :root[data-theme=dark] .rl-sec{--card:#1d1a26;--line:#2e2a3a;--soft:#262233;--sub2:#b7b3c6}`;

  /* ---------- 릴 데이터: 이 사람 기준으로 트라이마다 한 줄 ---------- */
  function rows(S, F) {
    const me = nmK(U.tname(S));
    return (F.D || []).slice().sort((a, b) => (a.start || 0) - (b.start || 0)).map((d, i) => {
      const p = (d.players || []).find(x => nmK(x.name) === me);
      return { i, n: d.n || i + 1, id: d.id, start: d.start, kill: d.kill, pct: d.kill ? 0 : d.pct, dur: d.dur, p, tu: p && p.tu };
    }).filter(r => r.p);
  }
  // 반복된 숙제: 같은 key가 몇 판에서 나왔나
  function repeats(L) {
    const M = new Map();
    L.forEach(r => { if (!r.tu) return; const seen = new Set();
      const put = (key, cat, title, t, w) => { if (seen.has(key)) return; seen.add(key); const m = M.get(key) || M.set(key, { key, cat, title, w: 0, tries: [] }).get(key); m.w += w; m.tries.push({ n: r.n, id: r.id, t }); };
      r.tu.live.filter(l => l.early).forEach(l => put('death:' + l.sk, 'live', `「${l.sk}」에 쓰러짐`, l.t, 10 + (l.first ? 4 : 0)));
      r.tu.mech.forEach(m => put((m.k === 'vuln' ? 'vuln:' : 'hit:') + m.n, 'mech', m.k === 'vuln' ? `실수 디버프 「${m.n}」` : m.k === 'spl' ? `「${m.n}」 장판에 휘말림` : `「${m.n}」 맞음 (피할 수 있던 것)`, m.t, 6));
      r.tu.mit.no.forEach(x => put('mit:' + x.n, 'mit', `「${x.n}」 아무도 안 막음${x.rd ? ` — 내 「${x.rd}」 쓸 수 있었음` : ''}`, x.t, x.rd ? 5 : 2));
      const X = r.tu.rot;
      if (X.idle > 8000) put('gap', 'rot', 'GCD를 오래 비움 (아무것도 안 누른 시간)', X.gapT, Math.min(6, X.idle / 5000));
      if (X.cb) put('combo', 'rot', '콤보 중간에 끊김', X.cbT, Math.min(5, X.cb * 1.5));
      if (X.cdx) X.cdx.forEach(c => put('cd:' + c.n, 'rot', `「${c.n}」 쿨 돌았는데 바로 안 씀 → 덜 씀`, c.t, Math.min(5, c.lost * 2)));
      else if (X.cdl) put('cd', 'rot', '쿨기 놀려서 덜 씀', null, Math.min(5, X.cdl * 2));
      if (X.bx) X.bx.forEach(b => b.miss.length ? b.miss.forEach(n => put('bm:' + n, 'rot', `버스트(시너지) 때 「${n}」 빠짐`, b.t, 2.5)) : put('bgcd', 'rot', '버스트 때 GCD를 덜 넣음', b.t, 2));
      else if (X.bb) put('burst', 'rot', '버스트에서 빠진 기술', null, Math.min(5, X.bb * 2));
    });
    return [...M.values()].map(m => Object.assign(m, { c: m.tries.length, score: m.w * (m.tries.length >= 2 ? 1.6 : 1) })).sort((a, b) => b.score - a.score);
  }
  const avg = a => { const v = a.filter(x => x != null); return v.length ? Math.round(v.reduce((x, y) => x + y, 0) / v.length) : null; };
  const oa = g => avg(['mech', 'mit', 'rot', 'live'].map(k => g[k]));

  function chart(L) {
    const W = 640, H = 200, px = 36, py = 14, n = L.length, X = i => n < 2 ? W / 2 : px + i * (W - px * 2) / (n - 1), Y = v => py + (100 - v) * (H - py * 2 - 16) / 100;
    const line = k => { const P = L.map((r, i) => r.tu && r.tu.g[k] != null ? [X(i), Y(r.tu.g[k])] : null).filter(Boolean); return P.length ? `<polyline fill="none" stroke="${CAT[k][1]}" stroke-width="2.5" stroke-linejoin="round" points="${P.map(p => p.join(',')).join(' ')}"/>${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="${CAT[k][1]}"/>`).join('')}` : ''; };
    // 진도(보스에게 남긴 HP) — 회색 막대, 낮을수록(많이 깎을수록) 길게
    const bars = L.map((r, i) => { const v = r.pct == null ? null : 100 - r.pct; return v == null ? '' : `<rect x="${X(i) - 7}" y="${Y(v)}" width="14" height="${Y(0) - Y(v)}" rx="3" fill="${r.kill ? '#1f8a55' : '#c9c4d8'}" opacity=".55"><title>${r.n}트 · ${r.kill ? '클리어' : `보스 ${r.pct.toFixed(1)}% 남음`}</title></rect>`; }).join('');
    const grid = [0, 50, 100].map(v => `<line x1="${px}" x2="${W - px}" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".12"/><text x="${px - 6}" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="currentColor" opacity=".5">${v}</text>`).join('');
    const xl = L.map((r, i) => `<text x="${X(i)}" y="${H - 2}" font-size="10" text-anchor="middle" fill="currentColor" opacity=".6">${r.n}트</text>`).join('');
    return `<svg class="rl-ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="트라이별 과목 점수 흐름">${grid}${bars}${['mech', 'mit', 'rot', 'live'].map(line).join('')}${xl}</svg>
      <div class="rl-lg">${Object.values(CAT).map(c => `<span><i style="--c:${c[1]}"></i>${c[0]}</span>`).join('')}<span><i style="--c:#c9c4d8;height:9px;width:9px"></i>진도(보스 깎은 정도)</span></div>`;
  }

  function trend(L) {
    if (L.length < 4) return '<p class="meta">트라이가 4판 이상이면 초반·후반을 나눠서 비교해 줄게.</p>';
    const h = Math.floor(L.length / 2), A = L.slice(0, h), B = L.slice(L.length - h);
    const m = (G, f) => avg(G.map(f)), up = [], same = [], dn = [];
    const put = (nm, a, b, hi, unit = '') => { if (a == null || b == null) return; const d = b - a, txt = `${nm} ${a}${unit} → ${b}${unit}`; if (Math.abs(d) < (unit === '점' ? 5 : 0.5)) same.push(txt); else if ((d > 0) === hi) up.push(txt); else dn.push(txt); };
    Object.entries(CAT).forEach(([k, c]) => put(c[0].slice(2), m(A, r => r.tu && r.tu.g[k]), m(B, r => r.tu && r.tu.g[k]), true, '점'));
    put('보스 남은 HP', m(A, r => r.pct == null ? null : Math.round(r.pct)), m(B, r => r.pct == null ? null : Math.round(r.pct)), false, '%');
    put('사망(판당)', +(A.reduce((a, r) => a + (r.tu ? r.tu.live.filter(l => l.early).length : 0), 0) / A.length).toFixed(1), +(B.reduce((a, r) => a + (r.tu ? r.tu.live.filter(l => l.early).length : 0), 0) / B.length).toFixed(1), false, '번');
    put('GCD 공백(판당)', Math.round(A.reduce((a, r) => a + (r.tu ? r.tu.rot.idle : 0), 0) / A.length / 1000), Math.round(B.reduce((a, r) => a + (r.tu ? r.tu.rot.idle : 0), 0) / B.length / 1000), false, '초');
    const col = (t, c, L2) => `<div style="background:${c}"><h5>${t}</h5>${L2.length ? `<ul>${L2.map(x => `<li>${U.esc(x)}</li>`).join('')}</ul>` : '<p class="meta" style="margin:0">없음</p>'}</div>`;
    return `<p class="meta" style="margin:0 0 8px">초반 ${h}판(${A[0].n}~${A[h - 1].n}트) 평균 vs 후반 ${h}판(${B[0].n}~${B[h - 1].n}트) 평균</p><div class="rl-tr">${col('🌱 나아진 것', 'rgba(31,138,85,.10)', up)}${col('➖ 그대로', 'rgba(120,120,140,.10)', same)}${col('⚠ 나빠진 것', 'rgba(214,17,63,.08)', dn)}</div>`;
  }

  function view(S, api) {
    U = api;
    if (!document.getElementById('rl-css')) { const st = document.createElement('style'); st.id = 'rl-css'; st.textContent = CSS; document.head.appendChild(st); }
    const ril = S.opt.ril && S.opt.ril.list;
    if (!ril || ril.length < 2) return '<section><h3>📚 장기집중반</h3><p class="empty">이 트라이 하나만 열려 있어서 릴로 묶을 게 없어. 「내 기록」에서 그날 트라이를 열면 그 릴(같은 날 연달아 한 트라이) 전체로 봐 줄게.</p></section>';
    if (!window.JamFB || !window.JamFB._load) return '<p class="err">릴 불러오기 기능이 없음</p>';
    const F = S.fb;
    if (!F || !F.done) { window.JamFB._load(S, window.JamFight.fbApi).then(() => { if (S.tab === 'tutor' && S.tuSub === 'long') U.render(S); }); return `<section><h3>📚 장기집중반</h3><p class="fbprog">릴 트라이 불러오는 중…${F && F.n ? ` (${F.k} / ${F.n})` : ''}</p><p class="meta">처음 한 번만 오래 걸리고, 다음부터는 저장된 걸 씀.</p></section>`; }
    const L = rows(S, F), me = U.esc(U.tname(S)), job = U.esc(U.jobKo(U.tjob(S)));
    if (!L.length) return `<section><h3>📚 장기집중반</h3><p class="empty">이 릴에서 ${me}의 기록을 못 찾음.</p></section>`;
    if (!L.some(r => r.tu)) return `<section><h3>📚 장기집중반</h3><p class="empty">저장된 요약이 옛날 형식이라 과외 내용이 없어. 새로고침(Ctrl+F5) 후 다시 열어 줘.</p></section>`;
    const best = L.filter(r => r.tu).slice().sort((a, b) => (oa(b.tu.g) || 0) - (oa(a.tu.g) || 0))[0];
    const far = L.filter(r => r.pct != null).slice().sort((a, b) => a.pct - b.pct)[0];
    const dsum = L.reduce((a, r) => a + (r.tu ? r.tu.live.filter(l => l.early).length : 0), 0);
    const HW = repeats(L).slice(0, 3), zone = U.esc(U.zoneOf(S));
    const day = new Date(L[0].start || Date.now()).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
    const ck = lsGet(), ckK = `${U.zoneOf(S)}|${U.tname(S)}|${day}`, done = new Set(ck[ckK] || []);
    return `<section><div class="rl-hd"><h3>📚 장기집중반 <small>${me} · ${job}</small></h3><span class="meta">${zone} · ${U.esc(day)} · ${L.length}트</span></div>
      <p class="rl-note">이 트라이 한 판이 아니라, 이 릴 전체 ${L.length}판을 ${me} 기준으로 모아서 봄. 이 한 판만 자세히 보는 건 옆 「⚡ 단기속성반」.</p>
      <div class="rl-sec"><h4>📈 릴 성적표<small>트라이마다 과목 점수 · 회색 막대 = 보스를 깎은 정도</small></h4>
        <div class="rl-kpi"><div><b style="color:${GC(oa(best.tu.g))}">${best.n}트</b><span>베스트 트라이 (종합 ${oa(best.tu.g)}점)</span></div><div><b>${far ? (far.kill ? '클리어' : far.pct.toFixed(1) + '%') : '-'}</b><span>최고 진도${far ? ` · ${far.n}트` : ''}</span></div><div><b>${dsum}</b><span>전멸 전 사망 (릴 합계)</span></div><div><b>${L.length}</b><span>트라이</span></div></div>
        ${chart(L)}
        <table class="rl-tb"><thead><tr><th>트라이</th><th>보스 남은 HP</th>${Object.values(CAT).map(c => `<th>${c[0].slice(2)}</th>`).join('')}<th>종합</th><th>전멸 전 사망</th></tr></thead><tbody>${L.map(r => { const g = r.tu ? r.tu.g : {}; return `<tr class="${r === best ? 'best' : ''}"><td><b>${r.n}트</b>${r === best ? '<span class="bst">베스트</span>' : ''}</td><td>${r.kill ? '클리어' : r.pct != null ? r.pct.toFixed(1) + '%' : '-'}</td>${Object.keys(CAT).map(k => `<td><span class="gd" style="--gc:${GC(g[k])}">${GRADE(g[k])}</span></td>`).join('')}<td><b style="color:${GC(oa(g))}">${oa(g) == null ? '-' : oa(g)}</b></td><td>${r.tu ? r.tu.live.filter(l => l.early).map(l => U.esc(l.sk)).join(', ') || '-' : '-'}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="rl-sec"><h4>📝 이 릴 숙제 TOP ${HW.length}<small>여러 판에서 반복된 것 먼저 · 판 번호 누르면 그 장면 다시보기</small></h4>
        ${HW.length ? `<div class="rl-hw">${HW.map((h, i) => `<div style="--c:${CAT[h.cat][1]}"><span><b class="n">${i + 1}</b><span class="t">${U.esc(h.title)}</span></span><p>${CAT[h.cat][0]} · ${L.length}판 중 <b>${h.c}판</b>에서 나옴${h.c >= 3 ? ' — 습관이 된 실수라 제일 먼저 고칠 것' : h.c === 2 ? ' — 두 번 반복' : ''}</p><div class="rl-chips">${h.tries.map(q => q.t == null ? `<span>${q.n}트</span>` : `<button type="button" data-rlp="${U.esc(q.id)}" data-t="${q.t}" title="그 장면 다시보기">${q.n}트 ${U.mmss(q.t)}</button>`).join('')}</div></div>`).join('')}</div>` : '<p class="meta">반복된 실수가 없음. 이대로 👏</p>'}</div>
      <div class="rl-sec"><h4>🔁 초반 vs 후반<small>이 릴 안에서 나아졌나</small></h4>${trend(L)}</div>
      <div class="rl-sec rl-ck" data-ck="${U.esc(ckK)}"><h4>✅ 다음 릴 숙제<small>체크하면 이 기기에 저장</small></h4>${HW.length ? HW.map(h => `<label><input type="checkbox" data-k="${U.esc(h.key)}"${done.has(h.key) ? ' checked' : ''}><span>${U.esc(h.title)} <span class="meta">(${h.c}판)</span></span></label>`).join('') : '<p class="meta">없음</p>'}</div>
    </section>`;
  }

  function bind(S, api) {
    U = api; const el = S.el; if (!el) return;
    el.querySelectorAll('[data-rlp]').forEach(b => b.addEventListener('click', async () => {
      const id = b.dataset.rlp, t = b.dataset.t === '' ? null : +b.dataset.t, x = (S.opt.ril.list || []).find(q => String(q.id) === id); if (!x || !window.JamFB || !window.JamFB.popReplay) return;
      const old = b.textContent; b.textContent = '여는 중…'; b.disabled = true;
      try { let sum = S.opt.replay && String(S.opt.replay.id) === id ? S.opt.replay : await window.JamLive.getSum(x.id, x.m); if (window.JamUnk && sum !== S.opt.replay) await window.JamUnk.fix(sum); window.JamFB.popReplay(sum, t == null ? 0 : t, U.zoneOf(S)); }
      catch (e) { console.error('[reel] replay', e); } finally { b.textContent = old; b.disabled = false; }
    }));
    const ck = el.querySelector('.rl-ck'); if (ck) ck.querySelectorAll('input[data-k]').forEach(c => c.addEventListener('change', () => { const o = lsGet(); o[ck.dataset.ck] = [...ck.querySelectorAll('input[data-k]:checked')].map(x => x.dataset.k); lsPut(o); }));
  }
  window.JamReel = { view, bind };
})();
