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
  // 릴 숙제 체크: 관리자는 공격대 데이터에도 저장(모든 PC·방문자) · 화면엔 이 기기 체크 + 공격대에 저장된 체크를 합쳐서
  const ckShared = () => !!(window.JamLive && window.JamLive.canShare && window.JamLive.canShare());
  const ckDone = k => new Set((lsGet()[k] || []).concat(window.JamLive && window.JamLive.ckGet ? window.JamLive.ckGet('rl|' + k) : []).map(String));
  const ckPush = (k, on) => { if (ckShared()) window.JamLive.ckSet('rl|' + k, on); };
  const CSS = `.rl-hd{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;margin:0 0 6px}.rl-hd h3{margin:0}.rl-note{color:var(--sub,#8a8796);font-size:13px;margin:4px 0 14px}
  .rl-sec{background:var(--card,#fff);border:1px solid var(--line,#ecebf1);border-radius:14px;padding:16px 18px;margin:0 0 14px}.rl-sec>h4{margin:0 0 10px;font-size:16px}.rl-sec>h4 small{font-weight:600;color:var(--sub,#8a8796);font-size:12px;margin-left:6px}
  .rl-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:0 0 12px}.rl-kpi>div{background:var(--soft,#f6f4fb);border-radius:12px;padding:10px 12px}.rl-kpi b{display:block;font-size:22px;font-weight:900}.rl-kpi span{font-size:12px;color:var(--sub,#8a8796);font-weight:700}
  .rl-ch{width:100%;max-width:820px;height:auto;display:block;margin:0 auto}.rl-lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;font-weight:700;margin:6px 0 0}.rl-lg i{display:inline-block;width:12px;height:3px;border-radius:2px;background:var(--c);vertical-align:middle;margin-right:4px}
  .rl-tb{width:100%;border-collapse:collapse;font-size:13px;margin-top:10px}.rl-tb th{font-size:11px;color:var(--sub,#8a8796);text-align:center;padding:4px;font-weight:800}.rl-tb td{text-align:center;padding:5px 4px;border-top:1px solid var(--line,#ecebf1)}.rl-tb td:first-child,.rl-tb th:first-child{text-align:left}
  .rl-tb tr.best td{background:rgba(31,138,85,.08)}.rl-tb .gd{display:inline-block;min-width:22px;font-weight:900;color:var(--gc)}.rl-tb .bst{font-size:11px;font-weight:800;color:#1f8a55;margin-left:4px}
  .rl-hw{display:grid;gap:10px}.rl-hw>div{border-left:5px solid var(--c);background:var(--soft,#f6f4fb);border-radius:10px;padding:10px 14px}.rl-hw b.n{color:var(--c);font-size:20px;font-weight:900;margin-right:8px}.rl-hw .t{font-weight:800;font-size:15px}.rl-hw p{margin:4px 0 0;font-size:13px;color:var(--sub2,#5d5a6a)}
  .rl-chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.rl-chips button{font:inherit;font-size:12px;font-weight:700;border:1px solid var(--line,#dcd8e8);background:var(--card,#fff);color:inherit;border-radius:99px;padding:1px 9px;cursor:pointer}.rl-chips button:hover{border-color:var(--c);color:var(--c)}.rl-chips span{font-size:12px;font-weight:700;color:var(--sub,#8a8796);padding:1px 6px}
  .rl-tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.rl-tr>div{border-radius:12px;padding:10px 12px;background:var(--soft,#f6f4fb)}.rl-tr h5{margin:0 0 6px;font-size:14px}.rl-tr ul{margin:0;padding-left:18px;font-size:13px}.rl-tr li{margin:2px 0}
  .rl-hw .rl-how{margin-top:8px}
  .rl-nav{position:sticky;top:0;z-index:3;display:flex;flex-wrap:wrap;gap:6px;align-items:center;background:var(--bg,#fbfaff);padding:8px 2px;margin:0 0 10px}.rl-nav b{font-size:14px;margin-right:4px}.rl-nav button{font:inherit;font-size:13px;font-weight:800;border:1.5px solid var(--c);color:var(--c);background:transparent;border-radius:99px;padding:3px 11px;cursor:pointer}.rl-nav button small{font-weight:900;opacity:.75;margin-left:2px}.rl-nav button:hover{background:var(--c);color:#fff}
  .rl-asp{border-top:4px solid var(--c)}.rl-asp>h4{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px}.rl-asp>h4>span{color:var(--c)}.rl-asp>h4 small{margin:0}.rl-vd{margin-left:auto;font-style:normal;font-size:12px;font-weight:900;border-radius:99px;padding:2px 10px}.rl-vd.bad{background:rgba(214,17,63,.12);color:#d6113f}.rl-vd.mid{background:rgba(197,138,0,.14);color:#a8740a}.rl-vd.ok{background:rgba(31,138,85,.12);color:#1f8a55}
  .rl-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:0 0 12px}.rl-st>div{background:var(--soft,#f6f4fb);border-radius:10px;padding:7px 10px}.rl-st b{display:block;font-size:17px;font-weight:900}.rl-st span{font-size:11.5px;color:var(--sub,#8a8796);font-weight:700}
  .rl-its{display:grid;gap:8px}.rl-it{border:1px solid var(--line,#ecebf1);border-radius:10px;padding:9px 12px}.rl-it.rep{border-color:color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 5%,transparent)}.rl-ih{display:flex;gap:10px;align-items:center}.rl-ih b{font-size:14.5px}.rl-cnt{flex:none;min-width:42px;text-align:center;font-weight:900;font-size:16px;color:var(--c);background:var(--soft,#f6f4fb);border-radius:8px;padding:calc(2px + .14em) 6px;line-height:normal}.rl-cnt small{font-size:11px;opacity:.7}.rl-it p{margin:4px 0 0 52px;font-size:12.5px;color:var(--sub2,#5d5a6a)}.rl-it p em{color:#d6113f;font-style:normal;font-weight:800}.rl-it .rl-chips,.rl-it .rl-how{margin-left:52px}
  .rl-how summary{cursor:pointer;font-size:12.5px;font-weight:800;color:var(--c)}.rl-how ul{margin:4px 0 0;padding-left:18px;font-size:13px}.rl-how li{margin:2px 0}.rl-more{margin-top:8px}.rl-more>summary{cursor:pointer;font-size:13px;font-weight:800;color:var(--sub,#8a8796)}.rl-more>.rl-its{margin-top:8px}
  .rl-good{margin:0;padding-left:20px;font-size:14px}.rl-good li{margin:3px 0}
  @media (max-width:700px){.rl-tb{display:block;overflow-x:auto;white-space:nowrap}.rl-tr{grid-template-columns:1fr}.rl-it p,.rl-it .rl-chips,.rl-it .rl-how{margin-left:0}}
  @media (prefers-color-scheme:dark){:root:not([data-theme=light]) .rl-nav{--bg:#15131c}:root:not([data-theme=light]) .rl-sec{--card:#1d1a26;--line:#2e2a3a;--soft:#262233;--sub2:#b7b3c6}}
  :root[data-theme=dark] .rl-nav{--bg:#15131c}:root[data-theme=dark] .rl-sec{--card:#1d1a26;--line:#2e2a3a;--soft:#262233;--sub2:#b7b3c6}`;

  /* ---------- 릴 데이터: 이 사람 기준으로 트라이마다 한 줄 ---------- */
  function rows(S, F) {
    const me = nmK(U.tname(S));
    return (F.D || []).slice().sort((a, b) => (a.start || 0) - (b.start || 0)).map((d, i) => {
      const p = (d.players || []).find(x => nmK(x.name) === me);
      return { i, n: d.n || i + 1, id: d.id, start: d.start, kill: d.kill, pct: d.kill ? 0 : d.pct, dur: d.dur, p, tu: p && p.tu };
    }).filter(r => r.p);
  }
  /* ---------- 여러 측면 반복 피드백: 판마다 요약(tu)을 기술·패턴 단위로 모아 "몇 판에서 반복됐나" ---------- */
  function bag(cat) {
    const M = new Map();
    return {
      add(key, o, r, t, w, ex) { let m = M.get(key); if (!m) M.set(key, m = Object.assign({ key: cat + ':' + key, cat, tries: [], tot: 0, w: 0, _s: new Set() }, o)); m.tot++; m.w += w == null ? 1 : w; if (!m._s.has(r.n)) { m._s.add(r.n); m.tries.push({ n: r.n, id: r.id, t: t == null ? null : t }); } if (ex) ex(m); return m; },
      list(N) { return [...M.values()].map(m => { m.c = m.tries.length; m.score = m.w * (m.c >= 2 ? 1.6 : 1) * (m.c >= 3 ? 1.3 : 1); m.title = m.tf ? m.tf(m) : m.title; const sx = m.sx ? m.sx(m) : ''; m.sub = `${N}판 중 \u0001${m.c}판\u0002${m.tot > m.c ? ` · 총 ${m.tot}번` : ''}${sx ? ' · ' + sx : ''}`; return m; }).sort((a, b) => b.score - a.score); }
    };
  }
  const ckHtml = (HW, done) => HW.map((h, i) => `<label class="tu-cki"><input type="checkbox" data-k="${U.esc(h.key)}"${done.has(h.key) ? ' checked' : ''}><i class="tu-box" aria-hidden="true"></i><span><span class="tu-ckt"><b>${i + 1}.</b> ${U.esc(h.title)}</span><small><span class="tu-ckt">${U.esc((h.how || []).filter(Boolean)[0] || `${h.c}판에서 나옴`)}</span></small></span></label>`).join('');
  const RM = n => window.JamTutor && window.JamTutor.remind ? window.JamTutor.remind(n) : [];
  const pc = v => v == null ? '-' : Math.round(v * 100) + '%';
  const top1 = o => { const e = Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0]; return e ? e[0] : null; };
  function collect(S, L) {
    const T = L.filter(r => r.tu), N = T.length, role = (T[0] && T[0].tu.role) || 'D', mmss = U.mmss || (ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`);
    const card = n => { try { return (window.JamTutor && window.JamTutor.how ? window.JamTutor.how(S, n, U) : []).slice(0, 3); } catch (e) { return []; } };
    const B = { mech: bag('mech'), live: bag('live'), mit: bag('mit'), rot: bag('rot'), role: bag('role') }, st = { mech: [], live: [], mit: [], rot: [], role: [] }, good = [];
    const per = f => T.map(f), sum = a => a.reduce((x, y) => x + (y || 0), 0);
    // 릴 전체로 한 번 더: 같은 기술을 판 절반 이상에서 「같은 시간대(±3초)」에 맞았으면 역할로 정해진 대상일 수 있음 → 실수 말고 확인 필요로
    const fixedT = new Set(); { const by = new Map(); T.forEach(r => (r.tu.mech || []).filter(m => m.k === 'hit').forEach(m => (by.get(m.n) || by.set(m.n, []).get(m.n)).push([r.n, m.t])));
      by.forEach((L, n) => { if (N < 3) return; L.forEach(([, t0]) => { const tr = new Set(L.filter(([, t]) => Math.abs(t - t0) <= 3000).map(([k]) => k)); if (tr.size >= 3 && tr.size >= N * 0.5) fixedT.add(n + '@' + Math.round(t0 / 1000)); }); }); }
    const isFixed = m => m.k === 'hit' && [...fixedT].some(k => { const [n, s0] = k.split('@'); return n === m.n && Math.abs(+s0 * 1000 - m.t) <= 3000; });
    T.forEach(r => {
      const tu = r.tu, X = tu.rot || {}, x = tu.x || {};
      // 기믹 점수도 그만큼 돌려줌 (판 과외는 한 판만 봐서 몰랐던 것) — 여러 번 불려도 한 번만
      if (tu.g) { if (tu._gm0 == null) tu._gm0 = tu.g.mech; const nf = (tu.mech || []).filter(isFixed).length; tu.g.mech = tu._gm0 == null ? tu._gm0 : Math.min(100, tu._gm0 + 20 * nf); }
      (tu.mech || []).filter(isFixed).forEach(m => { tu.mq = (tu.mq || []).filter(q => !(q.n === m.n && q.t === m.t)).concat([{ n: m.n, t: m.t, why: `여러 판에서 매번 같은 시간대(${U.mmss(m.t)} 전후)에 맞음 — 역할로 정해진 대상일 수 있어 실수로 안 셈` }]); });
      /* ① 기믹 */
      (tu.mech || []).filter(m => !isFixed(m)).forEach(m => { const v = m.k === 'vuln';
        B.mech.add((v ? 'v:' : 'h:') + m.n, { n: m.n, tf: q => v ? `실수 디버프 「${m.n}」 붙음` : m.k === 'spl' ? `남에게 찍힌 「${m.n}」 장판에 같이 휘말림` : `「${m.n}」 맞음 — ${m.why || '피할 수 있던 공격'}`, sx: q => q.amt ? `받은 피해 ${U.num ? U.num(q.amt) : q.amt}` : '', how: v ? ['디버프가 붙기 직전 기믹을 리플레이로 다시 보기', '붙어 있는 동안은 다음 공격이 더 아픔 → 경감·힐 먼저 요청'] : card(m.n).concat(m.k === 'spl' ? ['장판 대상자와 겹치지 않게 처음부터 자리를 떨어뜨려 두기'] : []) }, r, m.t, 6, q => q.amt = (q.amt || 0) + (m.amt || 0)); });
      /* ④ 생존 */
      (tu.live || []).filter(l => l.early).forEach(l => {
        B.live.add('d:' + l.sk, { n: l.sk, tf: q => `「${l.sk}」에 쓰러짐`, sx: q => `맞기 전 HP 평균 ${avg(q.hp) == null ? '?' : avg(q.hp) + '%'} · 경감 켜고 맞은 건 ${q.on}/${q.tot}번`, how: card(l.sk).concat(['쓰러지기 직전 HP가 낮았다면 → 이 공격 5초 전 자힐·힐 요청']) }, r, l.t, 10 + (l.first ? 4 : 0), q => { q.hp = (q.hp || []).concat(l.hpB == null ? [] : [l.hpB]); q.on = (q.on || 0) + (l.mit.length ? 1 : 0); });
        (l.ready || []).slice(0, 2).forEach(k => B.live.add('r:' + k, { tf: q => `쓰러질 때 내 「${k}」 쿨이 남아 있었음 (안 쓰고 죽음)`, how: [`「${k}」${U.JO ? U.JO(k, '은') : '은'} 아껴 두다 죽으면 0번 쓴 것 — 위험한 공격 시전 바가 보이면 바로`, '생존기 쿨 순서를 공격 순서에 맞춰 미리 정해 두기'] }, r, l.t, 6));
        if (l.first) B.live.add('first', { tf: q => '내가 먼저 쓰러지고 파티가 연달아 무너짐 (전멸의 시작)', sx: q => `뒤따라 쓰러진 사람 합계 ${q.af}명`, how: ['이 장면이 이 릴에서 제일 비싼 실수 → 그 기믹만 따로 리플레이로 3번 보기', '내 자리를 잃으면 다른 사람 기믹이 같이 무너짐 — 자리/징 담당을 먼저 확인'] }, r, l.t, 8, q => q.af = (q.af || 0) + (l.after || 0));
        if (l.hpB != null && l.hpB < 60) B.live.add('low', { tf: q => 'HP가 덜 찬 채로 큰 공격을 맞고 쓰러짐', sx: q => `맞기 전 HP ${q.hl.join('% · ')}%`, how: ['큰 공격 5초 전 내 HP가 80% 아래면 자힐·생존기 or 힐러에게 요청', '직전에 맞은 피할 수 있던 공격(① 기믹)을 줄이면 HP가 남음'] }, r, l.t, 4, q => q.hl = (q.hl || []).concat([l.hpB]));
      });
      /* ② 외생기 */
      const M = tu.mit || {};
      (M.rows || []).forEach(w => {
        if (w.st === 'none' && (w.rd || []).length) B.mit.add('n:' + w.n, { n: w.n, tf: q => `「${w.n}」 파티 경감 0개 — 내 「${w.rd[0]}」 쿨 있었음`, sx: q => q.dd ? `이때 쓰러진 사람 ${q.dd}명` : '', how: [`「${w.n}」 시전 바가 보이면 8~1초 전 사이에 「${w.rd[0]}」`, '공략 노트 외생기 표에서 이 공격 줄 확인 · 파티와 순서 정하기'] }, r, w.t, 5 + (w.dead ? 4 : 0), q => q.dd = (q.dd || 0) + (w.dead || 0));
        if (role === 'T' && w.tb && !(w.mine || []).length) B.mit.add('tb:' + w.n, { n: w.n, tf: q => `탱버 「${w.n}」 생존기 없이 받음`, how: ['탱버는 매번 같은 시간에 옴 → 생존기 순서표(첫 탱버 = A, 둘째 = B…)를 만들어 두기', (w.rd || []).length ? `그때 「${w.rd.join('」「')}」 쿨이 있었음` : '그때 쿨이 다 돌고 있었음 → 앞쪽 생존기를 아무 데나 쓰지 말기'] }, r, w.t, 9);
      });
      (M.nv || []).forEach(k => B.mit.add('nv:' + k, { tf: q => `「${k}」 한 판 내내 한 번도 안 씀`, how: ['다음 판엔 최소 1번, 제일 아픈 전체 공격 시전 바에 맞춰 써 보기'].concat(RM(k).slice(0, 3)) }, r, null, 3));
      (M.wx || []).forEach(w => B.mit.add('w:' + w.n, { tf: q => `「${w.n}」 큰 공격 없을 때 씀 (허공 경감)`, how: ['경감은 쿨마다가 아니라 큰 공격 직전(8~1초 전)에', '허공에 쓰면 정작 큰 공격 때 쿨이 돌고 있음'] }, r, w.t, 2));
      /* ③ 딜사이클 */
      (X.gx || []).forEach(g => (g.during || []).length ? g.during.slice(0, 2).forEach(d => B.rot.add('gd:' + d, { tf: q => `「${d}」 때마다 GCD가 멈춤`, sx: q => `멈춘 시간 합계 ${sec(q.ms)}`, how: [`「${d}」 때 움직일 경로를 미리 정하고, 즉시 시전·원거리 GCD를 그때를 위해 남겨 두기`, '장판이 끝나기 1초 전 다음 자리로 미리 걸어가 있기'] }, r, g.t, g.d / 2500, q => q.ms = (q.ms || 0) + g.d)) : B.rot.add('g0', { tf: q => '기믹이 없는 구간에도 GCD를 비움', sx: q => `비운 시간 합계 ${sec(q.ms)}`, how: ['기믹 없이 비면 손/키 입력 문제 → GCD 끝나기 0.5초 전에 다음 기술 미리 누르기(큐잉)', '타깃이 풀렸는지(보스 사라짐·쫄몹) 확인'] }, r, g.t, g.d / 2500, q => q.ms = (q.ms || 0) + g.d));
      (X.cbx || []).forEach(c => B.rot.add('cb:' + c.g, { tf: q => `「${c.g}」 콤보가 중간에 끊김`, sx: q => top1(q.in) ? `주로 「${top1(q.in)}」 끼워서` : '', how: ['콤보 중간에 다른 콤보 1단계·원거리 GCD를 끼우면 끊김', top1({}) || '이동 때문이면 콤보 끝을 먼저 넣고 이동'] }, r, c.t, 2, q => { q.in = q.in || {}; (c.inter || []).forEach(i => q.in[i] = (q.in[i] || 0) + 1); if (top1(q.in)) q.how[1] = `특히 「${top1(q.in)}」${U.JO ? U.JO(top1(q.in), '은') : '은'} 콤보가 끝난 뒤로`; }));
      (X.cdx || []).forEach(c => B.rot.add('cd:' + c.n, { tf: q => `「${c.n}」 쿨 돌았는데 바로 안 씀 → 덜 씀`, sx: q => `덜 쓴 횟수 합계 ${q.lost}번 (판당 ${(q.lost / N).toFixed(1)})`, how: ['쿨이 돌아오면 바로 — 시너지까지 20초 넘게 남았으면 기다리지 말고 먼저'].concat(RM(c.n)) }, r, c.t, c.lost * 2, q => q.lost = (q.lost || 0) + c.lost));
      (X.bx || []).forEach(b => (b.miss || []).length ? b.miss.forEach(n => B.rot.add('bm:' + n, { tf: q => `버스트(시너지) 때 「${n}」 빠짐`, how: [`시너지가 켜지면 20초 안에 「${n}」 — 쿨이 몇 초 남았으면 시너지에 맞춰 아껴 두기`] }, r, b.t, 2.5)) : B.rot.add('bg', { tf: q => '버스트 20초 동안 GCD를 덜 넣음', sx: q => `모자란 GCD 합계 ${q.ms}번`, how: ['버스트 구간엔 이동을 최소로 — 기믹 이동이 겹치면 미리 자리 잡기', 'GCD 사이 능력은 2개까지 (3개 넣으면 GCD가 밀림)'] }, r, b.t, 2, q => q.ms = (q.ms || 0) + Math.max(0, (b.want || 0) - (b.got || 0))));
      (X.ix || []).forEach(i => B.rot.add('ix:' + i.g, { tf: q => `「${i.g}」 시전하다 끊김`, how: ['움직여야 하는 기믹 직전엔 시전 시작 X → 즉시 시전 기술로', '시전 바 70%쯤에서 움직이면 대부분 손해'] }, r, i.t, 1.5));
      if (X.clip >= 2) B.rot.add('clip', { tf: q => 'GCD 사이에 능력을 너무 많이 끼워 GCD가 밀림 (클리핑)', sx: q => `합계 ${q.cl}번`, how: ['GCD 한 번 사이 능력은 2개까지', '능력은 GCD를 누른 직후에'] }, r, null, X.clip * 0.6, q => q.cl = (q.cl || 0) + X.clip);
      if (x.posi && x.posi.n && x.posi.bad / x.posi.n > 0.15) B.rot.add('posi', { tf: q => '방향 기술(측면·후방) 자주 실패', sx: q => `실패 ${q.b} / ${q.nn}번`, how: ['방향 기술 한 GCD 전에 미리 자리 잡기', '기믹 때문에 못 가면 진북'] }, r, null, x.posi.bad * 0.8, q => { q.b = (q.b || 0) + x.posi.bad; q.nn = (q.nn || 0) + x.posi.n; });
      if (x.al && x.al.n && x.al.ok < x.al.n) B.rot.add('al', { tf: q => '2분 버스트가 파티 시너지와 어긋남', sx: q => `맞춘 것 ${q.ok} / ${q.nn}번`, how: ['파티 시너지(약 0:07 · 2:07 · 4:07…)가 켜지는 걸 보고 내 버스트 시작', '내 버스트 기술 쿨이 먼저 돌아와도 10초 안쪽이면 시너지에 맞추기'] }, r, null, (x.al.n - x.al.ok) * 3, q => { q.ok = (q.ok || 0) + x.al.ok; q.nn = (q.nn || 0) + x.al.n; });
      /* 역할 */
      (tu.rc || []).forEach(([k, v]) => { if (/탱버|시너지|방향/.test(k)) return; /* ③·② 쪽에서 더 자세히 봄 */ if (v != null && v < 0.6) B.role.add('rc:' + k, { tf: q => `역할 점검 「${k}」 부족`, sx: q => `그 판들 평균 ${pc(avg(q.v.map(z => z * 100)) / 100)}`, how: [k.includes('탱버') ? '탱버마다 생존기 1개 이상 — 순서표 만들기' : k.includes('앙갚음') ? '앙갚음은 1분마다 — 전체 공격 시전 바에 맞춰' : k.includes('오버힐') ? 'HP 70% 넘으면 GCD 힐 대신 공격 마법' : k.includes('부활') ? '쓰러진 사람은 바로 — 신속/즉시 부활 쿨 확인' : k.includes('시너지') ? '파티 시너지 켜질 때 내 버스트 시작' : k.includes('방향') ? '방향 기술 한 GCD 전에 자리 잡기' : '단기속성반의 그 판 「역할 점검」을 참고'] }, r, null, (0.6 - v) * 10, q => q.v = (q.v || []).concat([v])); });
    });
    /* ---------- 측면별 수치 ---------- */
    const g = k => avg(T.map(r => r.tu.g[k])), deaths = per(r => r.tu.live.filter(l => l.early).length), hits = per(r => (r.tu.mech || []).filter(m => !isFixed(m)).length);
    const ups = per(r => r.tu.x && r.tu.x.up), upA = ups.filter(v => v != null).length ? ups.filter(v => v != null).reduce((a, v) => a + v, 0) / ups.filter(v => v != null).length : null;
    const rows = per(r => (r.tu.mit.rows || []).filter(w => !w.tb)), rAll = sum(rows.map(a => a.length)), rMine = sum(rows.map(a => a.filter(w => (w.mine || []).length).length)), rNone = sum(rows.map(a => a.filter(w => w.st === 'none').length));
    st.mech = [['평균 점수', g('mech') == null ? '-' : g('mech') + '점'], ['판당 피격', (sum(hits) / N).toFixed(1) + '번'], ['피격 0번인 판', `${hits.filter(v => !v).length} / ${N}판`]];
    st.live = [['전멸 전 사망', sum(deaths) + '번'], ['죽은 판', `${deaths.filter(v => v).length} / ${N}판`], ['전멸의 시작', sum(per(r => r.tu.live.filter(l => l.early && l.first).length)) + '번'], ['누워 있던 시간', sec(sum(per(r => sum(r.tu.live.filter(l => l.early).map(l => l.down)))))]];
    st.mit = [['평균 점수', g('mit') == null ? '-' : g('mit') + '점'], ['내 경감이 들어간 큰 공격', rAll ? `${rMine} / ${rAll}번 (${pc(rMine / rAll)})` : '-'], ['아무도 안 막은 큰 공격', rNone + '번'], ['허공 경감', sum(per(r => r.tu.mit.w || 0)) + '번']];
    st.rot = [['GCD 가동률', pc(upA)], ['GCD 공백 판당', sec(sum(per(r => r.tu.rot.idle)) / N)], ['콤보 끊김 판당', (sum(per(r => r.tu.rot.cb)) / N).toFixed(1) + '번'], ['쿨 손실 판당', (sum(per(r => r.tu.rot.cdl)) / N).toFixed(1) + '번']];
    if (upA != null && upA < 0.95) { const lo = T.filter(r => r.tu.x && r.tu.x.up != null).sort((a, b) => a.tu.x.up - b.tu.x.up)[0]; B.rot.add('up', { tf: q => `GCD 가동률 평균 ${pc(upA)} — 제일 낮은 판 ${lo.n}트 ${pc(lo.tu.x.up)}`, how: ['가동률 = 전투 시간 중 GCD를 굴린 비율 · 목표 97% 이상', '아래 「멈춤」 항목들이 어디서 줄었는지 알려 줌'] }, lo, lo.tu.rot.gapT, (0.97 - upA) * 120); T.filter(r => r !== lo && r.tu.x && r.tu.x.up != null && r.tu.x.up < 0.95).forEach(r => B.rot.add('up', {}, r, r.tu.rot.gapT, 0)); }
    const rcN = {}; T.forEach(r => (r.tu.rc || []).forEach(([k, v]) => { if (v != null) (rcN[k] = rcN[k] || []).push(v); }));
    st.role = Object.entries(rcN).map(([k, v]) => [k, pc(v.reduce((a, b) => a + b, 0) / v.length)]);
    const oh = per(r => r.tu.x && r.tu.x.oh).filter(v => v != null); if (role === 'H' && oh.length) st.role.push(['오버힐 평균', pc(oh.reduce((a, b) => a + b, 0) / oh.length)]);
    /* ---------- 꾸준히 잘한 것 ---------- */
    if (hits.filter(v => !v).length >= Math.ceil(N * 0.6)) good.push(`피할 수 있는 공격을 ${N}판 중 ${hits.filter(v => !v).length}판에서 0번 맞음`);
    if (!sum(deaths)) good.push(`${N}판 동안 전멸 전에 한 번도 안 쓰러짐`); else if (deaths.filter(v => !v).length >= Math.ceil(N * 0.6)) good.push(`${N}판 중 ${deaths.filter(v => !v).length}판은 끝까지 버팀`);
    if (upA != null && upA >= 0.95) good.push(`GCD 가동률 평균 ${pc(upA)} — 손이 쉬지 않음`);
    if (rAll && rMine / rAll >= 0.5) good.push(`큰 공격 ${rAll}번 중 ${rMine}번에 내 경감을 넣음`);
    Object.entries(rcN).forEach(([k, v]) => { if (v.length >= 2 && v.every(z => z >= 0.85)) good.push(`「${k}」 매 판 잘 지킴 (${pc(v.reduce((a, b) => a + b, 0) / v.length)})`); });
    const fl = T[0], ll = T[N - 1]; if (N >= 3 && oa(ll.tu.g) - oa(fl.tu.g) >= 5) good.push(`첫 판 ${oa(fl.tu.g)}점 → 마지막 판 ${oa(ll.tu.g)}점, 이번 공략 안에서 실력이 올라감`);
    const I = {}; Object.keys(B).forEach(k => I[k] = B[k].list(N).filter(m => m.w > 0 || m.c));
    // 확인 필요(기술 성격이 애매해서 실수로 안 센 피격) — 기술별로 몇 판에서 나왔나만
    const mq = new Map(); T.forEach(r => (r.tu.mq || []).forEach(m => { const x = mq.get(m.n) || mq.set(m.n, { n: m.n, c: 0, tr: new Set(), why: m.why, ts: [] }).get(m.n); x.c++; x.tr.add(r.n); if (x.ts.length < 4) x.ts.push([r.n, r.id, m.t]); }));
    return { N, role, I, st, good, mq: [...mq.values()].sort((a, b) => b.tr.size - a.tr.size) };
  }
  // TOP3: 전체 측면에서 점수 높은 것, 한 측면은 최대 2개
  function pickTop(I) {
    const all = [].concat(...Object.values(I)).sort((a, b) => b.score - a.score), cnt = {}, out = [];
    for (const m of all) { if ((cnt[m.cat] || 0) >= 2) continue; cnt[m.cat] = (cnt[m.cat] || 0) + 1; out.push(m); if (out.length >= 3) break; }
    return out;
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

  function trendRows(L) {
    if (L.length < 4) return null;
    const h = Math.floor(L.length / 2), A = L.slice(0, h), B = L.slice(L.length - h), m = (G, f) => avg(G.map(f)), rows = [];
    const put = (nm, a, b, hi, unit = '') => { if (a == null || b == null) return; const d = b - a; rows.push({ nm, a, b, unit, d, dir: Math.abs(d) < (unit === '점' ? 5 : 0.5) ? 'same' : (d > 0) === hi ? 'up' : 'dn' }); };
    Object.entries(CAT).forEach(([k, c]) => put(c[0].slice(2), m(A, r => r.tu && r.tu.g[k]), m(B, r => r.tu && r.tu.g[k]), true, '점'));
    put('보스 남은 HP', m(A, r => r.pct == null ? null : Math.round(r.pct)), m(B, r => r.pct == null ? null : Math.round(r.pct)), false, '%');
    const dpt = G => +(G.reduce((a, r) => a + (r.tu ? r.tu.live.filter(l => l.early).length : 0), 0) / G.length).toFixed(1);
    put('사망(판당)', dpt(A), dpt(B), false, '번');
    put('GCD 공백(판당)', Math.round(A.reduce((a, r) => a + (r.tu ? r.tu.rot.idle : 0), 0) / A.length / 1000), Math.round(B.reduce((a, r) => a + (r.tu ? r.tu.rot.idle : 0), 0) / B.length / 1000), false, '초');
    return { h, A, B, rows };
  }
  function trend(L) {
    const T = trendRows(L); if (!T) return '<p class="meta">트라이가 4판 이상이면 초반과 후반을 나눠서 비교해 드려요.</p>';
    const { h, A, B, rows } = T, txt = r => `${r.nm} ${r.a}${r.unit} → ${r.b}${r.unit}`;
    const col = (t, c, k) => { const L2 = rows.filter(r => r.dir === k); return `<div style="background:${c}"><h5>${t}</h5>${L2.length ? `<ul>${L2.map(r => `<li>${U.esc(txt(r))}</li>`).join('')}</ul>` : '<p class="meta" style="margin:0">없음</p>'}</div>`; };
    return `<p class="meta" style="margin:0 0 8px">초반 ${h}판(${A[0].n}~${A[h - 1].n}트) 평균 vs 후반 ${h}판(${B[0].n}~${B[h - 1].n}트) 평균</p><div class="rl-tr">${col('🌱 나아진 것', 'rgba(31,138,85,.10)', 'up')}${col('➖ 그대로', 'rgba(120,120,140,.10)', 'same')}${col('⚠ 나빠진 것', 'rgba(214,17,63,.08)', 'dn')}</div>`;
  }
  // PPT용: 왼쪽 큰 숫자 3개 + 오른쪽 항목별 초반→후반
  function trendSlide(L) {
    const T = trendRows(L); if (!T) return '<p class="tp-line">트라이가 4판 이상이면 초반과 후반을 나눠서 비교해 드려요.</p>';
    const { h, A, B, rows } = T, K = { up: ['🌱', '나아진 것', '#1f8a55'], dn: ['⚠', '나빠진 것', '#d6113f'], same: ['➖', '그대로', '#8a8796'] };
    const ord = ['up', 'dn', 'same'], R2 = ord.flatMap(k => rows.filter(r => r.dir === k));
    const fmt = (v, u) => `${v}<small>${u}</small>`, dl = r => `${r.d > 0 ? '+' : ''}${Math.round(r.d * 10) / 10}${r.unit}`;
    return `<div class="rp-tr2"><div class="rp-trk">${ord.map(k => `<div style="--c:${K[k][2]}"><b>${rows.filter(r => r.dir === k).length}</b><span>${K[k][0]} ${K[k][1]}</span></div>`).join('')}<p>초반 ${h}판 <b>${A[0].n}~${A[h - 1].n}트</b><br>후반 ${h}판 <b>${B[0].n}~${B[h - 1].n}트</b><br>평균끼리 비교</p></div>
      <div class="rp-trr">${R2.map(r => `<div style="--c:${K[r.dir][2]}"><i>${K[r.dir][0]}</i><span>${U.esc(r.nm)}</span><em>${fmt(r.a, r.unit)}</em><u>→</u><b>${fmt(r.b, r.unit)}</b><s>${r.dir === 'same' ? '비슷' : dl(r)}</s></div>`).join('')}</div></div>`;
  }


  const SEC = { mech: ['🎯', '① 기믹', '피할 수 있던 공격 · 실수 디버프', '#d6113f'], live: ['💀', '④ 생존', '전멸 전에 쓰러진 이유', '#e58a00'], mit: ['🛡', '② 외생기', '큰 공격을 막았나 · 경감 낭비', '#2f7bf0'], rot: ['⚔', '③ 딜사이클', '손이 쉰 곳 · 빠진 기술 · 쿨 놀림', '#7b4fd6'], role: ['🧭', '⑤ 역할', '역할마다 꼭 봐야 하는 것', '#1f8a55'] };
  const subH = s => U.esc(s).replace('\u0001', '<b>').replace('\u0002', '</b>');
  const chips = tries => `<div class="rl-chips">${tries.map(q => q.t == null ? `<span>${q.n}트</span>` : `<button type="button" data-rlp="${U.esc(q.id)}" data-t="${q.t}">${q.n}트 ${U.mmss(q.t)}</button>`).join('')}</div>`;
  const howL = (m, open) => m.how && m.how.filter(Boolean).length ? `<details class="rl-how"${open ? ' open' : ''}><summary>💡 고치는 법</summary><ul>${m.how.filter(Boolean).map(x => `<li>${U.esc(x)}</li>`).join('')}</ul></details>` : '';
  const item = (m, N) => `<div class="rl-it${m.c >= 2 ? ' rep' : ''}"><div class="rl-ih"><span class="rl-cnt">${m.c}<small>/${N}</small></span><b>${U.esc(m.title)}</b></div><p>${subH(m.sub)}${m.c >= 3 ? ' — <em>습관이 된 실수</em>' : ''}</p>${chips(m.tries)}${howL(m)}</div>`;
  function aspect(k, C) {
    const s = SEC[k], L2 = C.I[k] || [], rep = L2.filter(m => m.c >= 2).length, roleNm = { T: '탱커', H: '힐러', D: '딜러' }[C.role] || '';
    if (k === 'role' && !L2.length && !C.st.role.length) return '';
    const lowR = k === 'role' && C.st.role.some(([, b]) => parseInt(b) < 60);
    const head = `<h4 style="--c:${s[3]}"><span>${s[0]} ${s[1]}${k === 'role' ? ` · ${roleNm}` : ''}</span><small>${s[2]}</small><em class="rl-vd ${L2.length ? rep ? 'bad' : 'mid' : lowR ? 'mid' : 'ok'}">${L2.length ? rep ? `반복 실수 ${rep}개` : `한 번씩 ${L2.length}개` : lowR ? '②·③에서 봄' : '깔끔'}</em></h4>`;
    const stats = (C.st[k] || []).length ? `<div class="rl-st">${C.st[k].map(([a, b]) => `<div><b>${U.esc(b)}</b><span>${U.esc(a)}</span></div>`).join('')}</div>` : '';
    const body = L2.length ? `<div class="rl-its">${L2.slice(0, 6).map(m => item(m, C.N)).join('')}</div>${L2.length > 6 ? `<details class="rl-more"><summary>나머지 ${L2.length - 6}개 더 보기</summary><div class="rl-its">${L2.slice(6).map(m => item(m, C.N)).join('')}</div></details>` : ''}` : lowR ? '<p class="meta" style="margin:0">낮은 항목(시너지·방향·탱버)은 위 ② 외생기·③ 딜사이클에서 판·시간까지 자세히 봤어요.</p>' : '<p class="meta" style="margin:0">이 릴에서 이 부분은 잡힌 실수가 없음 👏</p>';
    const q = k === 'mech' && C.mq && C.mq.length ? `<div class="tu-q"><b>🔎 같이 살펴볼 장면 <small>한 가지 실수로 단정하기 어려운 피격 · 자리와 타이밍을 함께 봐요 · 점수엔 안 들어감</small></b><ul>${C.mq.slice(0, 6).map(x => `<li>「${U.esc(x.n)}」 ${x.tr.size}판 · ${x.ts.map(([n, id, t]) => `<button type="button" class="tpl" data-rlp="${U.esc(id)}" data-t="${t}">${n}트 ${U.mmss(t)}</button>`).join(' ')} <span class="meta">— ${U.esc(x.why || '')}</span></li>`).join('')}</ul></div>` : '';
    return `<div class="rl-sec rl-asp" id="rl-${k}" style="--c:${s[3]}">${head}${stats}${body}${q}</div>`;
  }

  function view(S, api) {
    U = api;
    if (!document.getElementById('rl-css')) { const st = document.createElement('style'); st.id = 'rl-css'; st.textContent = CSS; document.head.appendChild(st); }
    const ril = S.opt.ril && S.opt.ril.list;
    if (!ril || ril.length < 2) return '<section><h3>📚 장기집중반</h3><p class="empty">이 트라이 하나만 열려 있어서 공략 일차로 묶을 기록이 없어요. 「공격대」 탭에서 그날 전투 카드를 열면 그 릴(같은 날 연달아 한 트라이) 전체를 함께 볼 수 있어요.</p></section>';
    if (!window.JamFB || !window.JamFB._load) return '<p class="err">릴 불러오기 기능이 없음</p>';
    const F = S.fb;
    if (!F || !F.done) { window.JamFB._load(S, window.JamFight.fbApi).then(() => { if (S.tab === 'tutor' && S.tuSub === 'long') U.render(S); }); return `<section><h3>📚 장기집중반</h3><p class="fbprog">릴 트라이 불러오는 중…${F && F.n ? ` (${F.k} / ${F.n})` : ''}</p><p class="meta">처음 한 번만 오래 걸리고, 다음부터는 저장된 걸 씀.</p></section>`; }
    const L = rows(S, F), me = U.esc(U.tname(S)), job = U.esc(U.jobKo(U.tjob(S)));
    if (!L.length) return `<section><h3>📚 장기집중반</h3><p class="empty">이번 공략에서 ${me}의 기록을 못 찾음.</p></section>`;
    if (!L.some(r => r.tu)) return `<section><h3>📚 장기집중반</h3><p class="empty">저장된 요약이 예전 형식이라 과외 내용이 없어요. 페이지를 새로고침(Ctrl+F5)한 뒤 다시 열어 주세요.</p></section>`;
    const best = L.filter(r => r.tu).slice().sort((a, b) => (oa(b.tu.g) || 0) - (oa(a.tu.g) || 0))[0];
    const far = L.filter(r => r.pct != null).slice().sort((a, b) => a.pct - b.pct)[0];
    const dsum = L.reduce((a, r) => a + (r.tu ? r.tu.live.filter(l => l.early).length : 0), 0);
    const C = collect(S, L), HW = pickTop(C.I), zone = U.esc(U.zoneOf(S));
    const day = new Date(L[0].start || Date.now()).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' });
    const ckK = `${U.zoneOf(S)}|${U.tname(S)}|${day}`, done = ckDone(ckK);
    S._rl = { C, L, HW, best, far, dsum, day, me, job, zone, done, ckK };
    if (window.JamTutor && window.JamTutor.css) window.JamTutor.css();
    const SK = h => window.JamTutor && window.JamTutor.skx ? window.JamTutor.skx(S, h, U) : h;
    return SK(`<section><div class="rl-hd"><h3>📚 장기집중반 <small>${me} · ${job}</small></h3><span class="meta">${zone} · ${U.esc(day)} · ${L.length}트</span></div>
      <p class="rl-note">이 트라이 한 판이 아니라, 이 릴 전체 ${L.length}판을 ${me} 기준으로 모아서 봄. 이 한 판만 자세히 보는 건 옆 「⚡ 단기속성반」.</p>
      <div class="rl-sec"><h4>📈 릴 성적표<small>트라이마다 과목 점수 · 회색 막대 = 보스를 깎은 정도</small></h4>
        <div class="rl-kpi"><div><b style="color:${GC(oa(best.tu.g))}">${best.n}트</b><span>베스트 트라이 (종합 ${oa(best.tu.g)}점)</span></div><div><b>${far ? (far.kill ? '클리어' : far.pct.toFixed(1) + '%') : '-'}</b><span>최고 진도${far ? ` · ${far.n}트` : ''}</span></div><div><b>${dsum}</b><span>전멸 전 사망 (릴 합계)</span></div><div><b>${L.length}</b><span>트라이</span></div></div>
        ${chart(L)}
        <table class="rl-tb"><thead><tr><th>트라이</th><th>보스 남은 HP</th>${Object.values(CAT).map(c => `<th>${c[0].slice(2)}</th>`).join('')}<th>종합</th><th>전멸 전 사망</th></tr></thead><tbody>${L.map(r => { const g = r.tu ? r.tu.g : {}; return `<tr class="${r === best ? 'best' : ''}"><td><b>${r.n}트</b>${r === best ? '<span class="bst">베스트</span>' : ''}</td><td>${r.kill ? '클리어' : r.pct != null ? r.pct.toFixed(1) + '%' : '-'}</td>${Object.keys(CAT).map(k => `<td><span class="gd" style="--gc:${GC(g[k])}">${GRADE(g[k])}</span></td>`).join('')}<td><b style="color:${GC(oa(g))}">${oa(g) == null ? '-' : oa(g)}</b></td><td>${r.tu ? r.tu.live.filter(l => l.early).map(l => U.esc(l.sk)).join(', ') || '-' : '-'}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="rl-sec"><h4>📝 이번 공략 숙제 TOP ${HW.length}<small>아래 다섯 측면에서 반복된 것 중 제일 큰 것 · 판 번호 누르면 그 장면 다시보기</small></h4>
        ${HW.length ? `<div class="rl-hw">${HW.map((h, i) => `<div style="--c:${SEC[h.cat][3]}"><span><b class="n">${i + 1}</b><span class="t">${U.esc(h.title)}</span></span><p>${SEC[h.cat][1]} · ${subH(h.sub)}${h.c >= 3 ? ' — 습관이 된 실수라 가장 먼저 고쳐 주세요' : h.c === 2 ? ' — 두 번 반복됐어요' : ''}</p>${chips(h.tries)}${howL(h, true)}</div>`).join('')}</div>` : '<p class="meta">반복된 실수가 없음. 이대로 👏</p>'}</div>
      <nav class="rl-nav"><b>🔍 측면별 반복 피드백</b>${['mech', 'mit', 'rot', 'live', 'role'].filter(k => k !== 'role' || (C.I.role.length || C.st.role.length)).map(k => `<button type="button" data-rlgo="${k}" style="--c:${SEC[k][3]}">${SEC[k][0]} ${SEC[k][1].slice(2)} <small>${C.I[k].length || '✓'}</small></button>`).join('')}<button type="button" data-rlgo="good" style="--c:#1f8a55">👍 잘한 점 <small>${C.good.length || '-'}</small></button></nav>
      ${['mech', 'mit', 'rot', 'live', 'role'].map(k => aspect(k, C)).join('')}
      <div class="rl-sec" id="rl-good"><h4>👍 꾸준히 잘한 것<small>이건 그대로 유지</small></h4>${C.good.length ? `<ul class="rl-good">${C.good.map(x => `<li>${U.esc(x)}</li>`).join('')}</ul>` : '<p class="meta" style="margin:0">이 릴에선 매 판 꾸준했던 강점이 아직 안 보임 — 위 숙제 하나씩 고치면 여기로 옮겨 옴</p>'}</div>
      <div class="rl-sec"><h4>🔁 초반 vs 후반<small>이번 공략 안에서 나아졌나</small></h4>${trend(L)}</div>
      <div class="rl-sec rl-ck" data-ck="${U.esc(ckK)}"><h4>✅ 다음 공략 숙제<small>${ckShared() ? '체크하면 공격대 데이터에 저장돼요 · 다른 PC와 공대원 화면에도 보여요' : '체크하면 이 기기에 저장돼요 · 관리자가 저장한 체크도 함께 보여요'}</small></h4>${HW.length ? ckHtml(HW, done) : '<p class="meta">없음</p>'}</div>
    </section>`);
  }

  /* ---------- 장기집중반 PPT: 단기속성반 슬라이드 틀(JamTutor.show)을 그대로 씀 ---------- */
  const RCSS = `.tppt .rp-cv{display:grid;grid-template-columns:38% 1fr;gap:calc(2.4*var(--u));min-height:0}.tppt .rp-kp{display:grid;grid-template-columns:1fr 1fr;gap:calc(1.2*var(--u))}.tppt .rp-kp>div,.tppt .rp-chw,.tppt .rp-tp{background:#fff;border-radius:calc(1.4*var(--u));padding:calc(1.4*var(--u)) calc(1.8*var(--u));box-shadow:0 4px 16px rgba(80,60,140,.07)}.tppt .rp-kp b{display:block;font-size:calc(4.2*var(--u));font-weight:900;line-height:1.1}.tppt .rp-kp span{font-size:calc(1.45*var(--u));font-weight:800;color:#6f6c78}
  .tppt .rp-chw .rl-ch{max-width:none}.tppt .rp-chw .rl-lg{font-size:calc(1.3*var(--u));gap:calc(.4*var(--u)) calc(1.4*var(--u))}.tppt .rp-chw .rl-lg i{display:inline-block;width:calc(1.4*var(--u));height:3px;border-radius:2px;background:var(--c);vertical-align:middle;margin-right:4px}
  .tppt .rp-tp{display:flex;flex-direction:column;gap:calc(.8*var(--u))}.tppt .rp-tp h5{margin:0;font-size:calc(1.6*var(--u));color:#6f6c78;letter-spacing:.06em}.tppt .rp-tp p{margin:0;display:flex;gap:calc(1.2*var(--u));align-items:center;font-size:calc(2.1*var(--u));font-weight:800;border-left:calc(.6*var(--u)) solid var(--c);padding-left:calc(1.2*var(--u))}.tppt .rp-tp p em{font-style:normal;color:var(--c);font-weight:900}.tppt .rp-tp p small{margin-left:auto;font-size:.72em;color:#8a8796;white-space:nowrap}
  .tppt .rp-sub{font-size:calc(2*var(--u));font-weight:800;color:#5d5a6a;margin:0 0 calc(1*var(--u))}.tppt .rp-sub b{color:var(--c,#7b4fd6)}.tppt .rp-sub em{font-style:normal;color:#d6113f}
  .tppt .rp-chips{display:flex;flex-wrap:wrap;gap:calc(.6*var(--u))}.tppt .rp-chips button,.tppt .rp-chips span{all:unset;box-sizing:border-box;font-size:calc(1.55*var(--u));font-weight:800;border:1.5px solid #dcd8e8;background:#fff;border-radius:99px;padding:calc(.25*var(--u)) calc(1.1*var(--u));cursor:pointer;color:#16151a}.tppt .rp-chips span{cursor:default;color:#8a8796;border-style:dashed}.tppt .rp-chips button:hover{border-color:var(--c,#7b4fd6);color:var(--c,#7b4fd6)}
  .tppt .rp-hw{display:grid;grid-template-columns:1fr 1fr;gap:calc(3*var(--u));height:calc(100% - 15*var(--u));min-height:0}.tppt .rp-hw>div:first-child{display:flex;flex-direction:column;justify-content:center;gap:calc(.6*var(--u))}.tppt .rp-hw .rp-how{display:flex;flex-direction:column;justify-content:center;padding:calc(3*var(--u)) calc(3.4*var(--u))}.tppt .rp-hw .rp-how .tp-k{font-size:calc(1.9*var(--u))}.tppt .rp-hw .rp-how li{margin-bottom:calc(1.4*var(--u))}.tppt .rp-ts{display:flex;gap:calc(.5*var(--u));margin:0 0 calc(.6*var(--u))}.tppt .rp-ts i{flex:1;font-style:normal;text-align:center;font-size:calc(1.4*var(--u));font-weight:900;padding:calc(1.1*var(--u)) 0;border-radius:calc(.6*var(--u));background:#efedf5;color:#b3afc4}.tppt .rp-ts i.on{background:var(--c);color:#fff}.tppt .rp-ts i.k{box-shadow:inset 0 0 0 2px #1f8a55}.tppt .rp-hw .rp-chips{gap:calc(.9*var(--u))}.tppt .rp-hw .rp-chips button,.tppt .rp-hw .rp-chips span{font-size:calc(1.9*var(--u));padding:calc(.5*var(--u)) calc(1.4*var(--u))}.tppt .rp-hw .rp-ts i{font-size:calc(2.1*var(--u));padding:calc(2.4*var(--u)) 0}.tppt .rp-hw .tp-k{font-size:calc(1.8*var(--u));margin-top:calc(2*var(--u))}.tppt .rp-how ol{font-size:calc(3*var(--u));line-height:1.45}.tppt .rp-hl{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:calc(1.2*var(--u))}.tppt .rp-hl li{position:relative;padding-left:calc(2.6*var(--u));font-size:calc(2.6*var(--u));font-weight:700;line-height:1.4;word-break:keep-all}.tppt .rp-hl li::before{content:'';position:absolute;left:calc(.4*var(--u));top:.55em;width:calc(1*var(--u));height:calc(1*var(--u));border-radius:50%;background:var(--c,#7b4fd6)}.tppt .rp-hwm{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);align-items:center}.tppt .rp-mapw{display:flex;align-items:center;justify-content:center;min-height:0;height:100%;background:#f4f3f7;border-radius:calc(1.6*var(--u));padding:calc(1.6*var(--u))}.tppt .rp-map{width:100%;height:100%;max-height:calc(46*var(--u));display:block;color:#16151a}.tppt .rp-mapw button,.tppt .rp-mapw .a3d-btn{display:none!important}.tppt .rp-sub1{margin:0 0 calc(1.6*var(--u));font-size:calc(2*var(--u));font-weight:700;color:#6b6585}.tppt .rp-sub1 b{color:var(--c)}.tppt .rp-sub1 em{font-style:normal;color:#d6113f}.tppt .rp-hw .rp-sub{font-size:calc(2.4*var(--u))}.tppt .rp-hw>div{min-height:0;overflow:hidden}.tppt .rp-how{background:#fff;border-radius:calc(1.4*var(--u));padding:calc(2*var(--u)) calc(2.4*var(--u));box-shadow:0 4px 16px rgba(80,60,140,.07);border-top:calc(.6*var(--u)) solid var(--c)}.tppt .rp-how ol{font-size:calc(2.1*var(--u))}
  .tppt .rp-it{display:grid;gap:calc(.9*var(--u))}.tppt .rp-it>div{display:grid;grid-template-columns:calc(7*var(--u)) 1fr;gap:calc(.3*var(--u)) calc(1.4*var(--u));align-items:center;background:#fff;border-radius:calc(1*var(--u));padding:calc(.9*var(--u)) calc(1.4*var(--u));box-shadow:0 3px 12px rgba(80,60,140,.06)}.tppt .rp-it>div.rep{box-shadow:inset calc(.5*var(--u)) 0 0 var(--c),0 3px 12px rgba(80,60,140,.06)}.tppt .rp-it>div>b{grid-row:1/3;text-align:center;font-size:calc(2.8*var(--u));font-weight:900;color:var(--c);line-height:1}.tppt .rp-it>div>b small{font-size:.5em;color:#a3a0b5}.tppt .rp-it>div>p{margin:0;font-size:calc(1.95*var(--u));font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tppt .rp-it .rp-chips button,.tppt .rp-it .rp-chips span{font-size:calc(1.3*var(--u))}
  .tppt .rp-st{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(1.2*var(--u));margin:0 0 calc(1.6*var(--u))}.tppt .rp-st>div{background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1*var(--u)) calc(1.4*var(--u));box-shadow:0 4px 16px rgba(80,60,140,.07)}.tppt .rp-st b{display:block;font-size:calc(3*var(--u));font-weight:900;line-height:1.15}.tppt .rp-st span{font-size:calc(1.35*var(--u));font-weight:800;color:#6f6c78}
  .tppt .rp-vd{font-style:normal;font-size:calc(1.6*var(--u));font-weight:900;border-radius:99px;padding:calc(.3*var(--u)) calc(1.4*var(--u));background:color-mix(in srgb,var(--c) 14%,#fff);color:var(--c)}
  .tppt .rp-good{list-style:none;margin:0;padding:0;display:grid;gap:calc(1.2*var(--u))}.tppt .rp-good li{font-size:calc(2.4*var(--u));font-weight:800;background:#fff;border-left:calc(.7*var(--u)) solid #1f8a55;border-radius:calc(1*var(--u));padding:calc(1.2*var(--u)) calc(2*var(--u));box-shadow:0 3px 12px rgba(80,60,140,.06)}
  .tppt .rl-tr{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(1.6*var(--u))}.tppt .rl-tr>div{border-radius:calc(1.4*var(--u));padding:calc(1.6*var(--u)) calc(2*var(--u))}.tppt .rl-tr h5{margin:0 0 calc(1*var(--u));font-size:calc(2.2*var(--u))}.tppt .rl-tr ul{font-size:calc(1.9*var(--u))}.tppt .rp-trn .meta{font-size:calc(1.6*var(--u));color:#6f6c78}
  @media (max-aspect-ratio:4/5){.tppt .rp-cv,.tppt .rp-hw{grid-template-columns:1fr;height:auto}.tppt .rp-st{grid-template-columns:1fr 1fr}.tppt .rl-tr{grid-template-columns:1fr}}
  .tppt .rp-split{display:grid;grid-template-columns:40% 1fr;gap:calc(3*var(--u));height:calc(100% - 13*var(--u));min-height:0}.tppt .rp-bst{display:flex;flex-direction:column;gap:calc(1.6*var(--u));justify-content:center}.tppt .rp-bst>div{background:#fff;border-radius:calc(1.6*var(--u));padding:calc(2.2*var(--u)) calc(2.6*var(--u));box-shadow:0 6px 22px rgba(80,60,140,.08);border-left:calc(.8*var(--u)) solid var(--c)}.tppt .rp-bst>div.lo{border-left-color:#d6113f}.tppt .rp-bst b{display:block;font-size:calc(7.5*var(--u));line-height:1;font-weight:900;letter-spacing:-.02em}.tppt .rp-bst>div.lo b{color:#d6113f}.tppt .rp-bst span{display:block;margin-top:calc(.8*var(--u));font-size:calc(2.2*var(--u));font-weight:800;color:#4a4757}.tppt .rp-bst i{display:block;height:calc(1.1*var(--u));border-radius:9px;background:#eeebf5;margin-top:calc(1.2*var(--u));overflow:hidden}.tppt .rp-bst u{display:block;height:100%;background:var(--c);border-radius:9px}.tppt .rp-bst>div.lo u{background:#d6113f}.tppt .rp-bst:has(>div:nth-child(4))>div{padding:calc(1.3*var(--u)) calc(2.4*var(--u))}.tppt .rp-bst:has(>div:nth-child(4)) b{font-size:calc(5*var(--u))}.tppt .rp-bst:has(>div:nth-child(4)) span{margin-top:calc(.4*var(--u))}.tppt .rp-bst:has(>div:nth-child(4)) i{margin-top:calc(.8*var(--u))}
  .tppt .rp-bR{display:flex;flex-direction:column;gap:calc(1.6*var(--u));justify-content:center;min-height:0}.tppt .rp-big{background:#fff;border-radius:calc(1.8*var(--u));padding:calc(2.6*var(--u)) calc(3*var(--u));box-shadow:0 6px 22px rgba(80,60,140,.08);border-top:calc(.7*var(--u)) solid var(--c)}.tppt .rp-big.rep{background:color-mix(in srgb,var(--c) 5%,#fff)}.tppt .rp-bh{display:flex;gap:calc(1.8*var(--u));align-items:center}.tppt .rp-bh b{font-size:calc(6*var(--u));font-weight:900;color:var(--c);line-height:1}.tppt .rp-bh b small{font-size:.4em;color:#a3a0b5}.tppt .rp-bh p{margin:0;font-size:calc(3*var(--u));font-weight:900;line-height:1.25}.tppt .rp-bs{font-size:calc(2*var(--u));color:#5d5a6a;font-weight:700;margin:calc(1*var(--u)) 0}.tppt .rp-bw{margin:calc(1.4*var(--u)) 0 0;font-size:calc(2.1*var(--u));font-weight:800;background:#faf6e6;border-radius:calc(1*var(--u));padding:calc(1.1*var(--u)) calc(1.6*var(--u))}.tppt .rp-bt{margin:0 0 calc(1.4*var(--u));font-size:calc(3*var(--u));font-weight:900}
  .tppt .rp-lk{display:flex;gap:calc(2*var(--u));align-items:center;padding:calc(1.2*var(--u)) 0;border-bottom:1px solid #ecebf1}.tppt .rp-lk>b{font-size:calc(5*var(--u));font-weight:900;color:#d6113f;min-width:calc(14*var(--u))}.tppt .rp-lk span{display:block;font-size:calc(2.4*var(--u));font-weight:900}.tppt .rp-lk em{display:block;font-style:normal;font-size:calc(1.8*var(--u));font-weight:700;color:#7b4fd6}
  .tppt .rp-ok{display:flex;flex-direction:column;align-items:center;text-align:center;gap:calc(2*var(--u))}
  .tppt .rp-tr2{display:grid;grid-template-columns:30% 1fr;gap:calc(3*var(--u));height:calc(100% - 13*var(--u));min-height:0}.tppt .rp-trk{display:flex;flex-direction:column;gap:calc(1.4*var(--u));justify-content:center}.tppt .rp-trk>div{display:flex;align-items:center;gap:calc(2*var(--u));background:#fff;border-radius:calc(1.6*var(--u));padding:calc(1.6*var(--u)) calc(2.4*var(--u));box-shadow:0 6px 22px rgba(80,60,140,.08);border-left:calc(.8*var(--u)) solid var(--c)}.tppt .rp-trk>div>b{font-size:calc(7*var(--u));font-weight:900;color:var(--c);line-height:1;min-width:calc(5*var(--u))}.tppt .rp-trk span{font-size:calc(2.6*var(--u));font-weight:900}.tppt .rp-trk p b{color:#16151a}.tppt .rp-trk p{margin:calc(.6*var(--u)) 0 0;font-size:calc(1.7*var(--u));color:#6f6c78;font-weight:700;line-height:1.6}
  .tppt .rp-trr{display:flex;flex-direction:column;gap:calc(1*var(--u));justify-content:center}.tppt .rp-trr>div{display:grid;grid-template-columns:calc(4*var(--u)) 1fr calc(12*var(--u)) calc(4*var(--u)) calc(12*var(--u)) calc(11*var(--u));align-items:center;gap:calc(1*var(--u));background:#fff;border-radius:calc(1.2*var(--u));padding:calc(1*var(--u)) calc(2*var(--u));box-shadow:inset calc(.6*var(--u)) 0 0 var(--c),0 3px 12px rgba(80,60,140,.06)}.tppt .rp-trr i{font-style:normal;font-size:calc(2.4*var(--u))}.tppt .rp-trr span{font-size:calc(2.3*var(--u));font-weight:900}.tppt .rp-trr em{font-style:normal;text-align:right;font-size:calc(2.6*var(--u));font-weight:800;color:#8a8796}.tppt .rp-trr u{text-decoration:none;text-align:center;font-size:calc(2.4*var(--u));color:#b3afc4}.tppt .rp-trr b{font-size:calc(3.4*var(--u));font-weight:900;color:var(--c)}.tppt .rp-trr small{font-size:.55em;margin-left:.1em}.tppt .rp-trr s{text-decoration:none;justify-self:end;font-size:calc(1.6*var(--u));font-weight:900;color:var(--c);background:color-mix(in srgb,var(--c) 12%,#fff);border-radius:99px;padding:calc(.3*var(--u)) calc(1.2*var(--u))}
.tppt .rp-ck{display:flex;flex-direction:column;justify-content:center;gap:calc(.4*var(--u));height:calc(100% - 14*var(--u))}.tppt .rp-ck .tu-ask{font-size:calc(2.4*var(--u))!important}.tppt .tp-ck.rp-ck .tu-cki{padding:calc(2.6*var(--u)) calc(3*var(--u));margin:0 0 calc(1.4*var(--u))}.tppt .tp-ck.rp-ck .tu-cki>span{font-size:calc(3.2*var(--u))}.tppt .tp-ck.rp-ck .tu-box{width:calc(4*var(--u));height:calc(4*var(--u))}
  @media (max-aspect-ratio:4/5){.tppt .rp-ck,.tppt .rp-hw{height:auto}.tppt .rp-split,.tppt .rp-tr2{grid-template-columns:1fr;height:auto}}`;
  function rdeck(S, X) {
    const { C, L, HW, best, far, dsum, day, me, job, zone, done } = X, D = [], N = C.N, esc = U.esc;
    const chipsP = (tries, max) => { const T2 = max && tries.length > max ? tries.slice(0, max) : tries; return `<div class="rp-chips">${T2.map(q => q.t == null ? `<span>${q.n}트</span>` : `<button type="button" data-rlp="${esc(q.id)}" data-t="${q.t}">▶ ${q.n}트 ${U.mmss(q.t)}</button>`).join('')}${T2.length < tries.length ? `<span>+${tries.length - T2.length}</span>` : ''}</div>`; };
    const tstrip = h => { const on = new Set(h.tries.map(q => q.n)); return `<div class="rp-ts">${L.map(r => `<i class="${on.has(r.n) ? 'on' : ''}${r.kill ? ' k' : ''}">${r.n}</i>`).join('')}</div>`; };
    const OV = avg(L.filter(r => r.tu).map(r => oa(r.tu.g))), J = window.JamTutor && window.JamTutor.jst;
    // 정보가 적은 장: 화면 반으로 — 왼쪽 큰 숫자, 오른쪽 큰 설명
    const splitBody = (k, s, I, st) => {
      const pv = b => { const v = parseFloat(b); return /%/.test(b) && !isNaN(v) ? v : null; };
      const left = st.length ? `<div class="rp-bst">${st.slice(0, 4).map(([a, b]) => { const v = pv(b); return `<div${v != null && v < 60 ? ' class="lo"' : ''}><b>${esc(b)}</b><span>${esc(a)}</span>${v != null ? `<i><u style="width:${Math.max(2, Math.min(100, v))}%"></u></i>` : ''}</div>`; }).join('')}</div>` : '';
      let right;
      if (I.length) right = I.map(m => `<div class="rp-big${m.c >= 2 ? ' rep' : ''}"><div class="rp-bh"><b>${m.c}<small>/${N}</small></b><p>${esc(m.title)}</p></div><p class="rp-bs">${subH(m.sub)}</p>${chipsP(m.tries, 10)}${(m.how || []).filter(Boolean).length ? `<p class="rp-bw">💡 ${esc(m.how.filter(Boolean)[0])}</p>` : ''}</div>`).join('');
      else if (k === 'role' && st.some(([, b]) => parseFloat(b) < 60)) {
        const link = { '버스트를 파티 시너지에': ['rot', 'rot:al'], '방향 기술(측면·후방)': ['rot', 'rot:posi'], '탱버에 생존기 켜고 받기': ['mit', null] };
        right = `<div class="rp-big"><p class="rp-bt">낮은 항목은 앞 장에서 자세히 봤어요</p>${st.filter(([, b]) => parseFloat(b) < 60).map(([a, b]) => { const L2 = link[a], it = L2 && (C.I[L2[0]] || []).find(m => !L2[1] || m.key === L2[1]); return `<div class="rp-lk"><b>${esc(b)}</b><div><span>${esc(a)}</span><em>${L2 ? `→ ${SEC[L2[0]][1]}${it ? ` 「${esc(it.title)}」 · ${N}판 중 ${it.c}판` : ''}` : ''}</em></div></div>`; }).join('')}<p class="rp-bw">💡 ${C.role === 'D' ? '파티 시너지(약 0:07 · 2:07 · 4:07…)가 켜지는 걸 보고 내 버스트 시작' : C.role === 'H' ? '큰 공격 직후 능력 힐 → 모자랄 때만 GCD 힐' : '탱버 시간표에 생존기 순서를 미리 적어 두기'}</p></div>`;
      } else right = `<div class="rp-big rp-ok">${J ? J('참 잘했어요', '이대로만!', 'big') : ''}<p class="rp-bt">이번 공략에서 ${esc(s[1].slice(2))} 실수 없음</p></div>`;
      return `<div class="rp-split" style="--c:${s[3]}">${left || '<div></div>'}<div class="rp-bR">${right}</div></div>`;
    };
    // 0. 여는 장 + 1. 표지
    if (window.JamTutor.opener) D.push(window.JamTutor.opener('long', U.tname(S), U.jobKo(U.tjob(S)), U.zoneOf(S), `${day} · ${L.length}트`));
    const c0 = D.length;
    D.push({ cls: 'tp-cover', html: `<div class="tc"><div class="tc-hd"><div><div class="tp-kick">1:1 과외 · 장기집중반 · ${zone}${S.opt.ril && S.opt.ril.unit ? ' · ' + esc(S.opt.ril.unit) : ''} · ${esc(day)}</div><h1>${me} <small>${job}</small></h1></div><div class="tc-ov" style="--gc:${GC(OV)}"><b>${GRADE(OV)}</b><span>릴 평균 ${OV == null ? '-' : OV + '점'}</span></div></div>
      <div class="rp-cv"><div class="rp-kp"><div><b style="color:${GC(oa(best.tu.g))}">${best.n}트</b><span>베스트 트라이 · ${oa(best.tu.g)}점</span></div><div><b>${far ? (far.kill ? '클리어' : far.pct.toFixed(1) + '%') : '-'}</b><span>최고 진도${far ? ` · ${far.n}트` : ''}</span></div><div><b>${dsum}</b><span>전멸 전 사망 합계</span></div><div><b>${L.length}</b><span>트라이</span></div></div><div class="rp-chw">${chart(L)}</div></div>
      ${HW.length ? `<div class="rp-tp"><h5>이번 공략 숙제 TOP ${HW.length}</h5>${HW.map((h, i) => `<p style="--c:${SEC[h.cat][3]}"><em>${i + 1}</em>${esc(h.title)}<small>${N}판 중 ${h.c}판</small></p>`).join('')}</div>` : ''}</div>` });
    // 2. 숙제 TOP3
    // 숙제 장: 공략 카드에 2D 그림이 있으면 조감도 + 짧은 고치기 · 없으면 판 위치 + 짧은 고치기
    const map2d = n => { try { const NL = window.JamNoteLink, r = n && NL && NL.raidOf(U.zoneOf(S)), f = r && NL.cardOf(r, n), c = f && f.card; return c && c.d && window.UWU && window.UWU.draw ? window.UWU.draw(c.d).replace('<svg ', '<svg class="rp-map" ') : ''; } catch (e) { return ''; } };
    const shortHow = x => { let t = String(x || '').replace(/\[[^\]]+\]\s*/g, '').replace(/\s*\([^)]*\)/g, '').trim(); const sg = t.split(/\s+·\s+/); let o = sg[0]; for (let k = 1; k < sg.length && (o + ' · ' + sg[k]).length <= 40; k++) o += ' · ' + sg[k]; if (o.length > 72) { const j = o.lastIndexOf(': '); if (j > 0 && o.length - j - 2 >= 8) { const q = /^「[^」]{1,24}」/.exec(o), tl = o.slice(j + 2); o = q && (q[0] + ' → ' + tl).length <= 72 ? q[0] + ' → ' + tl : tl; } }
      if (o.length > 72) { const c = o.slice(0, 72); let i = Math.max(c.lastIndexOf(', '), c.lastIndexOf(' · ')), cl = true; if (i < 26) { i = c.lastIndexOf(' '); cl = false; } o = (i > 20 ? c.slice(0, i) : c.slice(0, 71)).replace(/[,:·\s]+$/, '') + (cl ? '' : '…'); }
      return o; };
    const howL = h => { const L = [...new Set((h.how || []).filter(Boolean).map(shortHow).filter(Boolean))].slice(0, 3); return L.length ? `<ul class="rp-hl">${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="tp-line">리플레이로 그 순간을 다시 보고 안전 지대 확인</p>'; };
    HW.forEach((h, i) => { const mp = map2d(h.n); D.push({ g: 'hw', html: `<div class="tp-kick" style="color:${SEC[h.cat][3]}">숙제 ${i + 1} · ${SEC[h.cat][1]}</div><h2 style="--c:${SEC[h.cat][3]}"><span class="tp-num">${i + 1}</span>${esc(String(h.title).split(' — ')[0])}</h2>
      ${mp ? `<div class="rp-hw rp-hwm" style="--c:${SEC[h.cat][3]}"><div class="rp-mapw">${mp}</div><div class="rp-how"><p class="rp-sub1">${N}판 중 <b>${h.c}판</b>${h.c >= 3 ? ' · <em>습관이 된 실수</em>' : ''}</p><p class="tp-k" style="margin-top:0">이렇게 고치기</p>${howL(h)}<p class="tp-k">그 장면 다시보기</p>${chipsP(h.tries)}</div></div>`
      : `<div class="rp-hw" style="--c:${SEC[h.cat][3]}"><div><p class="rp-sub">${subH(h.sub)}${h.c >= 3 ? ' — <em>습관이 된 실수</em>' : ''}</p><p class="tp-k">${N}판 중 어디서 나왔나</p>${tstrip(h)}<p class="tp-k">어느 판 · 몇 초 (누르면 그 장면)</p>${chipsP(h.tries)}</div><div class="rp-how"><p class="tp-k" style="margin-top:0">이렇게 고치기</p>${howL(h)}</div></div>`}` }); });
    // 3. 측면별
    ['mech', 'mit', 'rot', 'live', 'role'].forEach(k => {
      const s = SEC[k], I = C.I[k] || [], st = C.st[k] || [], rep = I.filter(m => m.c >= 2).length; if (k === 'role' && !I.length && !st.length) return;
      D.push({ g: k, html: `<div class="tp-kick" style="color:${s[3]}">${s[0]} ${s[1]}${k === 'role' ? ' · ' + ({ T: '탱커', H: '힐러', D: '딜러' }[C.role] || '') : ''}</div><h2 style="--c:${s[3]}">${esc(s[2])} <em class="rp-vd">${I.length ? rep ? `반복 실수 ${rep}개` : `한 번씩 ${I.length}개` : k === 'role' && st.some(([, b]) => parseInt(b) < 60) ? '②·③에서 봄' : '깔끔'}</em></h2>
        ${I.length <= 2 ? splitBody(k, s, I, st) : `${st.length ? `<div class="rp-st">${st.slice(0, 4).map(([a, b]) => `<div><b>${esc(b)}</b><span>${esc(a)}</span></div>`).join('')}</div>` : ''}
        ${I.length ? `<div class="rp-it">${I.slice(0, 5).map(m => `<div class="${m.c >= 2 ? 'rep' : ''}" style="--c:${s[3]}"><b>${m.c}<small>/${N}</small></b><p>${esc(m.title)}</p>${chipsP(m.tries, 8)}</div>`).join('')}</div>${I.length > 5 ? `<p class="tp-line" style="opacity:.65;margin-top:calc(1*var(--u))">그 밖에 ${I.length - 5}개는 장기집중반 페이지에서</p>` : ''}` : k === 'role' && st.some(([, b]) => parseInt(b) < 60) ? `<p class="tp-line">낮은 항목은 ②외생기·③딜사이클 장에서 판·시간까지 자세히 봤어요 — 여기선 비율만</p>` : `<div class="tp-goodw">${J ? J('참 잘했어요', '이대로만!', 'big') : ''}<p class="tp-big">이번 공략에서 ${esc(s[1].slice(2))} 실수 없음</p></div>`}`}` });
    });
    // 4. 잘한 점 · 초반 vs 후반 · 체크
    D.push({ g: 'good', html: `<div class="tp-kick" style="color:#1f8a55">👍 꾸준히 잘한 것</div><h2>이건 그대로 유지</h2>${C.good.length ? `<ul class="rp-good">${C.good.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${J ? J('참 잘했어요', '이대로만!', 'corner') : ''}` : '<p class="tp-line">아직 매 판 꾸준했던 강점이 안 보임 — 숙제 하나씩 고치면 여기로 옮겨 옴</p>'}` });
    D.push({ g: 'trend', html: `<div class="tp-kick">🔁 초반 vs 후반</div><h2>이번 공략 안에서 나아졌나</h2>${trendSlide(L)}` });
    D.push({ g: 'end', cls: 'tp-end', html: `<button type="button" class="tp-esc" data-tpx><span>나가려면</span><kbd>Esc</kbd></button><div class="tp-kick">다음 공략 전에</div><h2>✅ 다음 공략 숙제</h2>${HW.length ? `<div class="tu-check tp-ck rp-ck"><p class="tu-ask">한 번씩 확인하면 체크해 주세요! ✍️</p>${ckHtml(HW, done)}</div>` : `<div class="tp-goodw">${J ? J('참 잘했어요', '이대로만!', 'big') : ''}<p class="tp-big">숙제 없음 — 다음 릴도 이대로!</p></div>`}` });
    // 순서표 (표지 바로 뒤) + 왼쪽 메뉴
    const NM = { hw: ['공략 숙제 TOP' + HW.length, '#d6113f', '여러 판에서 반복된 큰 것부터'], mech: ['① 기믹', SEC.mech[3]], mit: ['② 외생기', SEC.mit[3]], rot: ['③ 딜사이클', SEC.rot[3]], live: ['④ 생존', SEC.live[3]], role: ['⑤ 역할', SEC.role[3]], good: ['👍 잘한 점', '#1f8a55', '그대로 유지할 것'], trend: ['초반 vs 후반', '#7b4fd6', '릴 안에서 나아졌나'], end: ['다음 릴 숙제', '#7b4fd6', '체크하고 다음 릴로'] };
    const G = []; D.forEach((d, i) => { if (i <= c0) return; const last = G[G.length - 1]; if (last && last.id === d.g) { last.to = i; return; } const nm = NM[d.g]; G.push({ id: d.g, from: i, to: i, step: nm[0], c: nm[1], what: nm[2] || ((C.I[d.g] || []).length ? `${(C.I[d.g] || []).length}개 · 제일 많이: ${String(C.I[d.g][0].title).split(' — ')[0]}` : '실수 없음') }); });
    G.forEach(g => { g.sl = g.from + 2 + (g.to > g.from ? '–' + (g.to + 2) : ''); g.jump = g.from + 1; });
    D.G = G; D.side0 = c0 + 2;
    D.splice(c0 + 1, 0, { cls: 'tp-fo', html: `<div class="tp-kick">이번 공략 피드백 순서</div><h2>${G.length}단계로 같이 볼게요</h2><ol class="tp-fo2" style="--rows:${Math.ceil(G.length / 2)}">${G.map((g, k) => `<li data-jump="${g.jump}" style="--c:${g.c}" title="눌러서 바로 가기"><em>${k + 1}</em><div><b>${esc(g.step)}</b><span>${esc(g.what)}</span></div><small>${g.sl}장</small></li>`).join('')}</ol><p class="tp-sub" style="color:#8a8796;font-weight:600">다음 장부터는 왼쪽 메뉴에서 골라서 바로 갈 수 있어요 · ▶ 판 번호를 누르면 그 장면 리플레이</p>` });
    return D;
  }
  async function rlReplay(S, b) {
    const id = b.dataset.rlp, t = b.dataset.t === '' ? null : +b.dataset.t, x = (S.opt.ril.list || []).find(q => String(q.id) === id); if (!x || !window.JamFB || !window.JamFB.popReplay) return;
    const old = b.textContent; b.textContent = '여는 중…'; b.disabled = true;
    try { let sum = S.opt.replay && String(S.opt.replay.id) === id ? S.opt.replay : await window.JamLive.getSum(x.id, x.m); if (window.JamUnk && sum !== S.opt.replay) await window.JamUnk.fix(sum); window.JamFB.popReplay(sum, t == null ? 0 : t, U.zoneOf(S)); }
    catch (e) { console.error('[reel] replay', e); } finally { b.textContent = old; b.disabled = false; }
  }
  function openPpt(S) {
    const X = S._rl; if (!X || !window.JamTutor || !window.JamTutor.show) return;
    if (!document.getElementById('rp-css')) { const st = document.createElement('style'); st.id = 'rp-css'; st.textContent = RCSS; document.head.appendChild(st); }
    const ov = window.JamTutor.show(S, rdeck(S, X), U); if (!ov) return;
    ov.querySelectorAll('[data-rlp]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); rlReplay(S, b); }));
    const ck = ov.querySelector('.rp-ck'); if (ck) ck.querySelectorAll('input[data-k]').forEach(c => c.addEventListener('change', () => { const o = lsGet(), on = [...ck.querySelectorAll('input[data-k]:checked')].map(x => x.dataset.k); o[X.ckK] = on; lsPut(o); ckPush(X.ckK, on); X.done = new Set(on); const pg = S.el && S.el.querySelector('.rl-ck'); if (pg) pg.querySelectorAll('input[data-k]').forEach(y => { y.checked = on.includes(y.dataset.k); }); }));
  }

  function bind(S, api) {
    U = api; const el = S.el; if (!el) return;
    el.querySelectorAll('[data-rlp]').forEach(b => b.addEventListener('click', () => rlReplay(S, b)));
    el.querySelectorAll('[data-rlgo]').forEach(b => b.addEventListener('click', () => { const t = el.querySelector('#rl-' + b.dataset.rlgo); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    const ck = el.querySelector('.rl-ck'); if (ck) ck.querySelectorAll('input[data-k]').forEach(c => c.addEventListener('change', () => { const o = lsGet(); o[ck.dataset.ck] = [...ck.querySelectorAll('input[data-k]:checked')].map(x => x.dataset.k); lsPut(o); ckPush(ck.dataset.ck, o[ck.dataset.ck]); if (S._rl) S._rl.done = new Set(o[ck.dataset.ck]); }));
  }
  window.JamReel = { view, bind, ppt: S => openPpt(S) };
})();
