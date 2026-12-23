/* review-pos.js — 근딜 측후방(방향 기술) 판정과 개인 코칭 칸 (방위판 + 시간 띠)
 *  새 기록(해석기 12-23부터): 플레이어 ps = [[시각, 기술, 추가 위력 %, 맞은 적], …] → 게임 데이터 위력표와 맞춰 성공 · 놓침을 정확히 가름
 *  옛 기록: ps 가 없음 → review-fight.js 가 하던 대로 위치로 어림(점수 항목은 따로 안 만듦)
 *  window.JamPos = { judge, exact, html }
 *  T: 기술 → [방향 s 측면 · r 후방, 직업, [[이 레벨부터, 놓침일 때 값, 성공일 때 값, 방향으로 더 세지는 %], …]]  (tools/positional-build.py 가 만듦) */
(function () {
  'use strict';
  const T = /*T*/{"56":["s","MNK",[[1,[0],[20],26],[30,[0,39],[13,20,47],16],[84,[0,35],[12,18,43],14]]],"66":["r","MNK",[[1,[0],[17],21],[84,[0],[15],19],[94,[0],[14],17]]],"36947":["s","MNK",[[1,[0,32],[11,16,40],13]]],"88":["r","DRG",[[1,[0,54],[15,28,61],18]]],"25772":["r","DRG",[[1,[0,61],[13,28,66],15],[94,[0,53],[11,22,58],13]]],"3554":["s","DRG",[[1,[0,61],[13,28,66],15],[94,[0,53],[11,22,58],13]]],"3556":["r","DRG",[[1,[0,61],[13,28,66],15],[94,[0,53],[11,22,58],13]]],"2255":["r","NIN",[[1,[0,64],[17,37,70],21],[74,[0,56],[15,30,63],19],[94,[0,45],[13,21,52],15]]],"3563":["s","NIN",[[1,[0,66],[16,37,72],20],[74,[0,58],[15,30,65],18],[94,[0,45],[12,20,52],14]]],"7481":["r","SAM",[[1,[0,67],[13,33,72],16],[84,[0,65],[13,31,70],16],[94,[0,56],[11,23,61],14]]],"7482":["s","SAM",[[1,[0,67],[13,33,72],16],[84,[0,65],[13,31,70],16],[94,[0,56],[11,23,61],14]]],"24382":["s","RPR",[[1,[0,13],[11,13,23],13],[94,[0,10],[9,10,19],11]]],"24383":["r","RPR",[[1,[0,13],[11,13,23],13],[94,[0,10],[9,10,19],11]]],"36970":["s","RPR",[[1,[0,7],[7,14],8]]],"36971":["r","RPR",[[1,[0,7],[7,14],8]]],"34610":["s","VPR",[[1,[0,23],[12,15,33],14],[84,[0,22],[12,15,32],14]]],"34611":["s","VPR",[[1,[0,23],[12,15,33],14],[84,[0,22],[12,15,32],14]]],"34612":["r","VPR",[[1,[0,23],[12,15,33],14],[84,[0,22],[12,15,32],14]]],"34613":["r","VPR",[[1,[0,23],[12,15,33],14],[84,[0,22],[12,15,32],14]]],"34621":["s","VPR",[[1,[0],[7],8]]],"34622":["r","VPR",[[1,[0],[7],8]]]}/*T*/;
  const ENH = { 24382: '효수형 효과 향상', 36970: '효수형 효과 향상', 24383: '교수형 효과 향상', 36971: '교수형 효과 향상' }; // 강화만 됐을 때와 방향만 맞췄을 때 값이 같은 기술
  const DOT = { 88: .45, 25772: .48 }; // 기술별 피해에 같은 이름의 지속 피해가 섞인 기술: 직접 피해 몫(대략)
  const TN = 7546, TN_CD = 45000, TN_MAX = 2, MIN_N = 10;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mmss = t => { const s = Math.max(0, Math.floor(t / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const EUN = w => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? '은' : '는'; };
  const rowOf = (g, lv) => { const t = T[g]; if (!t) return null; let r = t[2][0]; t[2].forEach(x => { if (!lv || lv >= x[0]) r = x; }); return r; };
  // 추가 위력 % 하나 → true 성공 · false 놓침 · null 모름 (enh = 리퍼 강화가 켜져 있었나)
  function judge(g, bp, lv, enh) {
    const t = T[g]; if (!t) return null; const R = lv ? [rowOf(g, lv)] : t[2];
    const m = R.some(r => r[1].includes(bp)), h = R.some(r => r[2].includes(bp));
    if (m && h) return enh == null ? null : !enh;
    if (m || h) return h;
    return lv ? judge(g, bp, 0, enh) : null; // 레벨을 잘못 알았으면 모든 레벨 값에서 찾음
  }
  // 적과 나의 자리 → 정면에서 몇 도 · 거리 (보스가 보는 쪽이 0도 · 오른쪽 +)
  function spot(pos, me, t, ids) {
    const at = (A, s) => { if (!A || !A.length) return null; let lo = 0, hi = A.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (A[m][0] <= s) lo = m; else hi = m - 1; } const a = A[lo], b = A[lo + 1]; if (a[0] > s + 1 || s - a[0] > 4) return null;
      if (b && b[0] - a[0] <= 1.5) { const k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, k < .5 ? a[3] : b[3]]; } return [a[1], a[2], a[3]]; };
    const s = t / 1000, p = at(pos[me], s); if (!p) return null; let best = null;
    ids.forEach(id => { const b = at(pos[id], s); if (!b) return; const d = Math.hypot(p[0] - b[0], p[1] - b[1]); if (d < 16 && (!best || d < best.d)) best = { d, a: Math.atan2(p[0] - b[0], p[1] - b[1]) - (b[2] || 0) }; });
    if (!best) return null; best.a = Math.atan2(Math.sin(best.a), Math.cos(best.a)); const q = Math.abs(best.a) * 180 / Math.PI; best.side = q > 135 ? 'r' : q > 45 ? 'f' : 'front'; best.q = q; return best;
  }
  const within = (L, t, a, b) => (L || []).some(x => t >= x[0] - a && t <= x[1] + b);
  /* o: { raw 내 기록, rp 이 판 저장본, lv, tn 진북 켜진 구간, enh(이름) → 구간, dc, zone, acts } */
  function exact(o) {
    const raw = o.raw; if (!raw || !raw.ps || !raw.ps.length) return null;
    const rp = o.rp, pos = rp.pos || {}, en = (rp.enemies || []).filter(e => pos[e.id]).map(e => e.id);
    const free = (rp.ea || []).filter(e => e.id === 3808).flatMap(e => e.b || []); // 「방향 지정 해제」: 어디서 때려도 성공하는 적
    let rows = raw.ps.map(x => { const t = x[0], g = x[1], ok = judge(g, x[2], o.lv, ENH[g] ? within(o.enh(ENH[g]), t, 0, 250) : null); if (ok == null || (ok && within(free, t, 0, 300))) return null;
      const sp = spot(pos, raw.id, t, x[3] && pos[x[3]] ? [x[3]] : en), need = T[g][0] === 'r' ? 'r' : 'f';
      return { a: { t, g }, ok, need, sp, side: sp ? sp.side : '', tnOn: within(o.tn, t, 300, 300) }; }).filter(Boolean);
    if (!rows.length) return free.length ? { none: 1 } : null;
    // 놓친 게 없고, 진북 없이 정면에서도 여러 번 성공 = 방향이 없는 적
    if (rows.every(r => r.ok) && rows.filter(r => !r.tnOn && r.sp && r.sp.q < 30).length >= 4) return { none: 1 };
    // 자리를 옮겨야 하는 기믹이 떨어지는 때 (전체 공격 · 탱버 · 평타 · 성격을 모르는 기술은 빼고)
    const M = window.JAM_MECH, K = new Map(), mv = [];
    ((o.dc && o.dc.CL) || []).forEach(c => { const n = String(c.n || '').trim(); if (!n || !M || !M.nature) return; if (!K.has(n)) { let k = ''; try { k = M.nature(o.zone, n, { sum: rp }).k; } catch (e) {} K.set(n, k); }
      if (/^(stack|spread|tgt|single|avoid|carrier)$/.test(K.get(n))) { const l = mv[mv.length - 1]; if (l && l.n === n && c.t - l.e < 3000) l.e = c.t; else mv.push({ n, s: c.t, e: c.t }); } });
    // 진북: 두 번까지 쌓이고 45초마다 하나씩 돌아옴
    const tnU = (o.acts || []).filter(a => a.g === TN).map(a => a.t).sort((x, y) => x - y);
    const tnReady = t => { if (o.lv && o.lv < 50) return false; let c = TN_MAX, nx = 0; for (const u of tnU) { if (u > t) break; while (c < TN_MAX && nx <= u) { c++; nx += TN_CD; } if (c === TN_MAX) nx = u + TN_CD; c = Math.max(0, c - 1); } while (c < TN_MAX && nx <= t) { c++; nx += TN_CD; } return c > 0; };
    rows.forEach(r => { if (r.ok) return; r.mech = mv.find(m => r.a.t >= m.s - 3500 && r.a.t <= m.e + 1500) || null; r.half = !!r.mech; r.tnFree = tnReady(r.a.t); });
    const bad = rows.filter(r => !r.ok), n = rows.length, sv = 1 - bad.reduce((s, r) => s + (r.half ? .5 : 1), 0) / n;
    // 놓친 만큼의 딜 (기술 평균 피해로 어림)
    let loss = 0; const G = new Map(); rows.forEach(r => { const x = G.get(r.a.g) || { n: 0, m: 0 }; x.n++; if (!r.ok) x.m++; G.set(r.a.g, x); });
    G.forEach((x, g) => { const d = (raw.dab || {})[g], q = rowOf(g, o.lv); if (!d || !x.m || !q) return; const k = q[3] / 100; loss += x.m * k * (d[0] * (DOT[g] || 1)) / ((x.n - x.m) * (1 + k) + x.m); });
    return { exact: 1, n, bad, rows, v: 1 - bad.length / n, sv, use: n >= MIN_N, mv, loss: raw.dmg ? loss / raw.dmg : 0 };
  }

  /* ---------- 화면 ---------- */
  const CSS = `
.jf .psx .g{display:grid;grid-template-columns:minmax(300px,410px) minmax(0,1fr);gap:26px;align-items:center}
.jf .psx .bd{display:block;width:100%;max-width:410px;margin:0 auto;height:auto}
.jf .psx .bd text{font-family:inherit;text-anchor:middle;font-weight:700;font-size:17px}.jf .psx .bd .s{font-size:13px;font-weight:500}
.jf .psx .lg{display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:center;margin-top:10px;font-size:14px;color:#4a4458}
.jf .psx .lg span{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}.jf .psx .lg svg{width:16px;height:16px;flex:none}
.jf .psx .big{display:flex;align-items:center;gap:22px;padding-bottom:16px;border-bottom:1px solid #e6e1ef}
.jf .psx .big>b{font-size:62px;line-height:64px;letter-spacing:-2px;font-weight:700;color:#1b1420;white-space:nowrap}.jf .psx .big>b i{font-style:normal;font-size:28px;letter-spacing:0}
.jf .psx .big p{margin:0;font-size:15px;line-height:24px;color:#2b2438;word-break:keep-all}
.jf .psx .sk{display:grid;grid-template-columns:36px 176px minmax(40px,1fr) 62px;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #e6e1ef;font-size:15px}
.jf .psx .sk>img{width:36px;height:36px;border-radius:7px;display:block}.jf .psx .sk .nm{display:flex;align-items:center;gap:8px;white-space:nowrap;font-weight:600}
.jf .psx .sk u{height:9px;border-radius:9px;background:#e9e5f0;overflow:hidden;text-decoration:none}.jf .psx .sk u i{display:block;height:100%;border-radius:9px;background:#17a673}
.jf .psx .sk strong{text-align:right;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.jf .psx .pt.pt{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;height:24px;line-height:24px;padding:2px 10px 0;border-radius:99px;font-size:13px;font-weight:600;white-space:nowrap}
.jf .psx .pt.r{background:#ffe9cc;color:#855000}.jf .psx .pt.f{background:#dfe9fb;color:#23509c}.jf .psx .pt.w{background:#ffe3da;color:#a8300d}.jf .psx .pt.h{background:#ebe8f1;color:#575068}
.jf .psx .tip{background:#f3efff;border-radius:14px;padding:12px 16px 13px;margin-top:16px;font-size:15px;line-height:24px;color:#2b2438;word-break:keep-all}.jf .psx .tip b{display:block;color:#5537cc;font-weight:700}
.jf .psx h4{margin:28px 0 10px;font-size:17px;font-weight:700;color:#1b1420}.jf .psx h4 small{font-size:14px;font-weight:500;color:#6a6378;margin-left:6px}
.jf .psx .pslw{overflow-x:auto}.jf .psx .pslt{position:relative;min-width:620px;padding-bottom:26px}
.jf .psx .ln{display:grid;grid-template-columns:58px minmax(0,1fr);align-items:center;height:42px;position:relative;z-index:1;font-size:15px;font-weight:600}.jf .psx .ln.m{height:30px;font-size:14px;color:#575068}
.jf .psx .ln>div{position:relative;height:100%}.jf .psx .ln.d>div::before{content:"";position:absolute;left:0;right:0;top:20px;height:2px;background:#e1dcea}
.jf .psx .ln i{position:absolute;top:13px;width:16px;height:16px;margin-left:-8px}.jf .psx .ln i svg{display:block;width:16px;height:16px;overflow:visible}
.jf .psx .ln q{quotes:none;position:absolute;top:4px;transform:translateX(-50%);white-space:nowrap;font-weight:600}
.jf .psx .ln.n b{position:absolute;top:14px;height:14px;border-radius:14px;background:#6d4fe0;min-width:6px}
.jf .psx .bn{position:absolute;top:30px;bottom:26px;border-radius:8px;background:#eee9f8}
.jf .psx .ax{position:absolute;left:58px;right:0;bottom:0;height:20px;font-size:13px;color:#6a6378}.jf .psx .ax span{position:absolute;transform:translateX(-50%);font-variant-numeric:tabular-nums}.jf .psx .ax span:first-child{transform:none}
.jf .psx .mv{display:grid;grid-template-columns:50px minmax(0,1fr) auto 42px 88px;gap:14px;align-items:center;padding:11px 0;border-top:1px solid #e6e1ef;font-size:15px}
.jf .psx .mv time{font-weight:700;font-variant-numeric:tabular-nums}.jf .psx .mv .tx{word-break:keep-all}.jf .psx .mv .tx b{font-weight:600;margin-right:10px;white-space:nowrap}.jf .psx .mv .tx span{color:#575068}
.jf .psx .mv .tg{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.jf .psx .mv strong{text-align:right;font-weight:600;white-space:nowrap}
.jf .psx .mv button.mb{height:32px;line-height:32px;padding:0;border:0;border-radius:10px;background:#221d3d;color:#fff;font-family:inherit;font-size:14px;font-weight:600;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}
.jf .psx .mv button.mb:hover{background:#3a3170}.jf .psx .mv button.mb:focus-visible{outline:3px solid #6d4fe0;outline-offset:2px}
.jf .psx .nt{margin:16px 0 0;font-size:14px;line-height:22px;color:#575068;word-break:keep-all}
@media(max-width:860px){.jf .psx .g{grid-template-columns:minmax(0,1fr);gap:16px}}
@media(max-width:600px){.jf .psx .big{gap:14px}.jf .psx .big>b{font-size:48px;line-height:52px}.jf .psx .sk{grid-template-columns:32px minmax(0,1fr) 58px}.jf .psx .sk>img{width:32px;height:32px}.jf .psx .sk u{grid-column:2/4;grid-row:2}
.jf .psx .mv{grid-template-columns:44px minmax(0,1fr) 84px;gap:6px 10px}.jf .psx .mv .tg{grid-column:2;grid-row:2;justify-content:flex-start}.jf .psx .mv strong{display:none}.jf .psx .mv button.mb{grid-column:3;grid-row:1/3}}`;
  const DOTS = { o: '<circle cx="8" cy="8" r="7" fill="#17a673" stroke="#fff" stroke-width="2"/>', n: '<circle cx="8" cy="8" r="6" fill="#fff" stroke="#6d4fe0" stroke-width="3.4"/>', x: '<path d="M3 3L13 13M13 3L3 13" stroke="#fff" stroke-width="7.5" stroke-linecap="round"/><path d="M3 3L13 13M13 3L3 13" stroke="#d4380d" stroke-width="3.8" stroke-linecap="round"/>' };
  const kindOf = r => r.ok ? r.tnOn ? 'n' : 'o' : 'x', sv = k => `<svg viewBox="0 0 16 16" aria-hidden="true">${DOTS[k]}</svg>`;
  const SN = { r: '후방', f: '측면' }, IN = { r: '뒤에서', f: '옆에서', front: '앞에서' };
  function board(rows) {
    const C = 210, P = (a, r) => [C + Math.sin(a) * r, C + Math.cos(a) * r], f = v => v.toFixed(1), q = Math.PI / 4;
    const sec = (a0, a1, c) => { const [x0, y0] = P(a0, 196), [x1, y1] = P(a1, 196), [x2, y2] = P(a1, 72), [x3, y3] = P(a0, 72); return `<path d="M${f(x0)} ${f(y0)}A196 196 0 0 0 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A72 72 0 0 1 ${f(x3)} ${f(y3)}Z" fill="${c}"/>`; };
    const L = rows.filter(r => r.sp), ds = L.map(r => r.sp.d).sort((a, b) => a - b), lo = ds[Math.floor(ds.length * .05)] || 0, hi = Math.max(lo + 1.5, ds[Math.floor(ds.length * .95)] || 0), z = L.length > 70 ? .8 : 1;
    const dot = r => { const [x, y] = P(r.sp.a, 92 + Math.max(0, Math.min(1, (r.sp.d - lo) / (hi - lo))) * 64); return `<g transform="translate(${f(x - 8 * z)} ${f(y - 8 * z)}) scale(${z})"><title>${mmss(r.a.t)}</title>${DOTS[kindOf(r)]}</g>`; };
    return `<svg viewBox="0 0 420 420" class="bd" role="img" aria-label="보스 둘레에서 측후방 기술을 쓴 자리">${sec(-q, q, '#ebe8f0')}${sec(q, 3 * q, '#dfe9fb')}${sec(-3 * q, -q, '#dfe9fb')}${sec(3 * q, 5 * q, '#ffe9cc')}<circle cx="210" cy="210" r="64" fill="#2b2540"/><path d="M210 262l-13-17h26z" fill="#ffcf5c"/><text x="210" y="206" fill="#fff">보스</text><text x="210" y="226" class="s" fill="#d6cff0">보는 쪽</text><text x="210" y="396" fill="#6a6378">정면</text><text x="34" y="215" fill="#23509c" transform="rotate(-90 34 210)">측면</text><text x="386" y="215" fill="#23509c" transform="rotate(90 386 210)">측면</text><text x="210" y="36" fill="#855000">후방</text>${L.filter(r => r.ok).map(dot).join('')}${L.filter(r => !r.ok).map(dot).join('')}</svg>`;
  }
  /* o: { posi, dur, nm(기술) → 이름, icon(기술) → 그림, tn 진북 구간, rw 점수 비중, rp 다시보기 가능 } */
  function html(o) {
    const P = o.posi; if (!P) return '';
    if (P.none) return `<section class="psx"><h3>측후방</h3><p class="nt" style="margin:0">이 보스는 방향이 없어서 어디서 때려도 돼요. 점수에도 안 넣었어요.</p></section>`;
    const ok = P.n - P.bad.length, tnN = P.rows.filter(r => r.ok && r.tnOn).length, X = t => Math.max(0, Math.min(100, t / o.dur * 100)).toFixed(2);
    const G = new Map(); P.rows.forEach(r => { const x = G.get(r.a.g) || { g: r.a.g, need: r.need, n: 0, m: 0 }; x.n++; if (!r.ok) x.m++; G.set(r.a.g, x); });
    const SK = [...G.values()].sort((a, b) => b.n - a.n), W = SK.slice().sort((a, b) => b.m - a.m)[0];
    // 놓친 버릇 한 줄: 「후방 기술을 옆에서」
    const H = new Map(); P.bad.forEach(r => { if (!r.side || r.side === r.need) return; const k = r.need + '|' + r.side; H.set(k, (H.get(k) || 0) + 1); });
    let ht = [...H].sort((a, b) => b[1] - a[1])[0]; if (ht && ht[1] < P.bad.length * .4) ht = null;
    const say = !P.bad.length ? '한 번도 안 놓쳤어요.' : ht ? `${ht[1] === P.bad.length ? P.bad.length === 1 ? '한 번 놓쳤는데, ' : `놓친 ${P.bad.length}번 모두 ` : `놓친 ${P.bad.length}번 중 ${ht[1]}번은 `}<b>${SN[ht[0].split('|')[0]]} 기술을 ${IN[ht[0].split('|')[1]]}</b> 썼어요.` : `${P.bad.length}번 놓쳤어요.`;
    const los = P.exact && P.loss >= .0005 ? `<br>내 딜로 치면 약 <b>${(P.loss * 100).toFixed(1)}%</b> 손해예요.` : '';
    // 놓친 장면 묶기: 12초 안에 이어진 것 · 같은 기믹
    const S = []; P.bad.forEach(r => { const l = S[S.length - 1], n = r.mech ? r.mech.n : ''; if (l && l.n === n && r.a.t - l.e < 12000) { l.L.push(r); l.e = r.a.t; } else S.push({ n, t: r.a.t, e: r.a.t, L: [r] }); });
    const free = S.filter(s => s.L.some(r => r.tnFree)).map(s => mmss((s.L.find(r => r.tnFree) || s).a.t));
    const tip = W && W.m ? `<div class="tip"><b>다음 판에 하나만</b>「${esc(o.nm(W.g))}」${EUN(o.nm(W.g))} ${W.need === 'r' ? '뒤에서 써요. 바로 앞 기술을 쓰면서 보스 뒤로 먼저 움직여요.' : '옆에서 써요. 바로 앞 기술을 쓰면서 보스 옆으로 먼저 움직여요.'}${free.length ? `<br>못 돌 것 같으면 진북을 먼저 눌러요. ${free.slice(0, 3).join(' · ')}에는 쓸 수 있었어요.` : ''}</div>` : '';
    const lane = d => { const L = P.rows.filter(r => r.need === d); return L.length ? `<div class="ln d"><span>${SN[d]}</span><div>${L.map(r => `<i style="left:${X(r.a.t)}%" title="${mmss(r.a.t)} ${esc(o.nm(r.a.g))}">${sv(kindOf(r))}</i>`).join('')}</div></div>` : ''; };
    const gm = []; S.forEach(s => { const m = s.L[0].mech; if (m && !gm.includes(m)) gm.push(m); }); let lastX = -99;
    const st = o.dur > 6e5 ? 12e4 : o.dur > 15e4 ? 6e4 : 3e4, ax = []; for (let t = 0; t <= o.dur - st * .25; t += st) ax.push(t);
    const tnB = (o.tn || []).filter(x => x[1] > 0 && x[0] < o.dur);
    const tl = `<div class="pslw"><div class="pslt">${gm.map(m => `<div class="bn" style="left:calc(58px + (100% - 58px)*${X(m.s - 3500) / 100});width:calc((100% - 58px)*${Math.max(1, X(m.e + 1500) - X(m.s - 3500)) / 100})"></div>`).join('')}
      <div class="ln m"><span>기믹</span><div>${gm.map(m => { const x = Math.max(5, Math.min(95, +X((m.s + m.e) / 2 - 1000))); if (x - lastX < 11) return ''; lastX = x; return `<q style="left:${x}%">${esc(m.n)}</q>`; }).join('')}</div></div>${lane('r')}${lane('f')}${tnB.length ? `<div class="ln n"><span>진북</span><div>${tnB.map(x => `<b style="left:${X(x[0])}%;width:${(X(x[1]) - X(x[0])).toFixed(2)}%"></b>`).join('')}</div></div>` : ''}<div class="ax">${ax.map(t => `<span style="left:${X(t)}%">${mmss(t)}</span>`).join('')}</div></div></div>`;
    const line = s => { const N = new Map(); s.L.forEach(r => { const k = (r.side && r.side !== r.need ? r.side : '') + '|' + r.a.g; N.set(k, 1); }); const by = new Map(); [...N.keys()].forEach(k => { const [d, g] = k.split('|'); (by.get(d) || by.set(d, []).get(d)).push(`「${esc(o.nm(+g))}」`); });
      return [...by].map(([d, L]) => `${L.join(' ')} ${d ? IN[d] + ' 씀' : '경계에서 조금 벗어남'}`).join(' · '); };
    const mv = S.map(s => `<div class="mv"><time>${mmss(s.t)}</time><div class="tx"><b>${esc(s.n || '기믹 없는 때')}</b><span>${line(s)}</span></div><div class="tg">${s.L.some(r => r.half) ? '<span class="pt h">기믹 중 · 반만 감점</span>' : ''}${s.L.some(r => r.tnFree) ? '<span class="pt w">진북 쓸 수 있었음</span>' : ''}</div><strong>${s.L.length}번</strong>${o.rp ? `<button type="button" class="mb" data-rp="${Math.max(0, Math.round(s.t))}">다시보기</button>` : '<span></span>'}</div>`);
    const nt = !P.exact ? '옛 기록이라 서 있던 자리로 어림한 값이에요. 경계 근처는 틀릴 수 있어요.' : !P.use ? `측후방 기술을 ${MIN_N}번도 못 쓴 짧은 판이라 점수에는 안 넣었어요.` : `점수에는 <b>${Math.round(P.sv * 100)}점</b>으로 들어가요 (실행 점수 안 비중 ${o.rw || 10}). 진북을 켜고 쓴 건 성공, 기믹을 피하는 동안 놓친 건 반만 감점해요.`;
    return `<section class="psx"><h3>측후방 <small>${P.n}번 중 ${ok}번 성공${P.exact ? '' : ' · 어림'}</small></h3>
      <div class="g"><div>${board(P.rows)}<div class="lg"><span>${sv('o')}성공 ${ok - tnN}</span>${tnN ? `<span>${sv('n')}진북으로 성공 ${tnN}</span>` : ''}<span>${sv('x')}놓침 ${P.bad.length}</span></div></div>
      <div><div class="big"><b>${Math.round(P.v * 100)}<i>%</i></b><p>${say}${los}</p></div>${SK.map(x => `<div class="sk">${o.icon(x.g) || '<span></span>'}<div class="nm">${esc(o.nm(x.g))}<span class="pt ${x.need}">${SN[x.need]}</span></div><u><i style="width:${((x.n - x.m) / x.n * 100).toFixed(1)}%"></i></u><strong>${x.n - x.m} / ${x.n}</strong></div>`).join('')}${tip}</div></div>
      <h4>언제 놓쳤나</h4>${tl}
      ${S.length ? `<h4>놓친 장면 <small>${S.length}곳</small></h4>${mv.slice(0, 6).join('')}${mv.length > 6 ? `<details class="jmore"><summary>나머지 ${mv.length - 6}곳 더 보기</summary>${mv.slice(6).join('')}</details>` : ''}` : ''}
      <p class="nt">${nt}</p></section>`;
  }
  const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
  window.JamPos = { judge, exact, html, spot, T };
})();
