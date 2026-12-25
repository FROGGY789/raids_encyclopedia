#!/usr/bin/env node
/* tools/mit-check.js — 외생기 시간표(EV) 줄이 맞는 카드 · 장면에 이어졌는지 검사
 * 사용: node tools/mit-check.js [공략 키|all] [--fix]
 *   줄 모양: [페이즈, 초, 기술 이름, 종류, 탱커, 카드 번호(0부터), 장면 번호(1부터 · 0 = 이름으로 찾기), …]
 *   ✖ = 이어진 카드에 그 기술 이름이 없음(또는 카드 번호가 밖) · → 같은 페이즈에서 이름이 있는 카드
 *   --fix = 답이 하나로 정해지는 줄만 notes-*.js 에서 바로 고침 (둘 이상이거나 없는 줄은 사람이 봄) */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..'), WANT = (process.argv[2] || 'all').replace(/^--.*/, 'all'), FIX = process.argv.includes('--fix');
const SKIP = new Set((process.argv.find(a => a.startsWith('--skip=')) || '').slice(7).split(',').filter(Boolean)); // 다른 작업이 고치는 중인 파일
const files = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/notes-[a-z0-9-]+\.js/g).filter((v, i, a) => a.indexOf(v) === i);
const store = {}, ls = { getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k] };
const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, appendChild() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } });
const win = { localStorage: ls, sessionStorage: ls, location: { search: '', hash: '' }, document: { addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }, createElement: el, head: el(), body: el(), documentElement: el() }, addEventListener() {}, navigator: {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
win.window = win; win.console = { log() {}, warn() {}, error() {} }; win.setTimeout = () => 0; win.requestAnimationFrame = () => 0;
const ctx = vm.createContext(win), raw = [], own = {};
for (const f of files) { let code = ''; try { code = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { continue; }
  const n0 = raw.length; try { vm.runInContext(code, ctx, { filename: f }); } catch (e) { console.error('읽기 실패', f, e.message); }
  if (win.JamHW && !win.JamHW.__w) { const o = win.JamHW.add.bind(win.JamHW); win.JamHW.add = d => { let c = d; try { c = JSON.parse(JSON.stringify(d)); } catch (e) {} raw.push(c); return o(d); }; win.JamHW.__w = 1; }
  raw.slice(n0).forEach(d => { if (d && d.key) own[d.key] = f; }); }
const tx = h => String(h == null ? '' : h).replace(/<[^>]+>/g, ''), nz = s => tx(s).replace(/\s+/g, '');
// 기술 이름에서 찾을 말: 괄호를 떼고 · 와 + → 로 나눈 조각(「A · B」 는 하나라도 있으면 됨)
const parts = n => { const b = String(n).replace(/\(.*?\)/g, ' ').replace(/[①-⑳]/g, ' '), P = b.split(/[·+→,/]|\s×/).map(s => s.replace(/\s*\d+(회|번째|차)?\s*$/, '').trim()).filter(s => s.length >= 2); return P.length ? P : [b.trim()]; };
let kept = 0, guess = 0, bad = 0, all = 0, fixed = 0, multi = 0, none = 0; const per = {};
raw.forEach(d => { if (!d || !d.key || !Array.isArray(d.EV) || (WANT !== 'all' && d.key !== WANT)) return;
  if (SKIP.has(own[d.key])) return; let src = null; const f = own[d.key];
  // 카드마다: 장면의 시전 이름(강한 근거) · 카드 글 전체(약한 근거)
  const info = {}; (d.PH || []).forEach(p => info[p.id] = (p.cards || []).map(c => ({ cast: (c.seq || []).map(s => nz(s.cast)), step: (c.steps || []).map(nz), sm: c.seqMap || null, t: nz([c.h, c.cap, c.cast, ...(c.steps || [])].join(' ')) })));
  const seqAt = (c, ps) => { let i = c.cast.findIndex(s => ps.some(q => s && s.includes(nz(q)))); if (i >= 0) return i + 1;
    i = c.step.findIndex(s => ps.some(q => s.startsWith('[') && s.slice(0, s.indexOf(']')).includes(nz(q)))); if (i >= 0) return c.sm ? (c.sm[i] || 0) : i + 1; return 0; };
  // 채우기 값(거의 모든 줄이 「1, 0」 · 「0, 1」)인 공략 = 카드를 안 맞춘 것 → 장면 번호까지 의심. 아니면 사람이 맞춘 것 → 카드가 틀릴 때만
  const LN = d.EV.filter(e => e[5] != null), lazy = LN.length > 1 && LN.filter(e => (e[5] === 1 && !e[6]) || (e[5] === 0 && e[6] === 1)).length >= LN.length * 0.8;
  const sure = {}; // 답이 하나인 줄(시간 순서로 여러 곳 가운데 고를 때 씀)
  const solve = (e, look) => { const [ph, t, name, , , ci, sq] = e, ps = parts(name), L = info[ph]; let H = L.map((x, i) => [i, seqAt(x, ps), ps.some(q => x.t.includes(nz(q)))]).filter(x => x[2]); const st = H.filter(x => x[1]); if (st.length) H = st;
    if (H.length < 2 || !look) return H; const S1 = (sure[ph] || []).filter(x => x[2] !== name), lo = Math.max(-1, ...S1.filter(x => x[0] <= t).map(x => x[1])), hi = Math.min(99, ...S1.filter(x => x[0] >= t).map(x => x[1])), M = H.filter(x => x[0] >= lo && x[0] <= hi); return M.length ? [M[0]] : H; };
  d.EV.forEach(e => { if (e[5] == null || !info[e[0]]) return; const H = solve(e); if (H.length === 1) (sure[e[0]] = sure[e[0]] || []).push([e[1], H[0][0], e[2]]); });
  // 거친 공략 = 채우기 값이거나, 줄이 몇 개 안 되거나, 카드가 틀린 줄이 절반 넘음(번호를 1부터 센 것 등). 아니면 장면 번호까지 적은 줄은 사람이 맞춘 것으로 보고 그대로 둠
  const wrong = LN.filter(e => { const c = (info[e[0]] || [])[e[5]]; return !(c && parts(e[2]).some(q => c.t.includes(nz(q)))); }).length, rough = lazy || LN.length <= 6 || wrong >= LN.length * 0.5;
  d.EV.forEach(e => { const [ph, t, name, kind, tk, ci, sq] = e; all++; if (ci == null || ci < 0 || !info[ph]) return; per[d.key] = per[d.key] || [0, 0]; per[d.key][1]++;
    const ps = parts(name), L = info[ph], c = L[ci], ok = c && ps.some(q => c.t.includes(nz(q))), okSq = ok && (!sq || !c.cast.length || (sq <= c.cast.length && (c.cast[sq - 1] === '' || ps.some(q => c.cast[sq - 1].includes(nz(q)) || (c.step[c.sm ? c.sm.indexOf(sq) : sq - 1] || '').includes(nz(q))))));
    if (ok && (okSq || !lazy)) return; if (!rough && sq) { kept++; return; }
    bad++; per[d.key][0]++; const H = solve(e, true); const pick = ok && seqAt(c, ps) ? [ci, seqAt(c, ps)] : H.length === 1 ? H[0] : H.length ? (guess++, H[0]) : lazy ? [null, 0] : null;
    let tag = pick ? `→ ${pick[0]}, ${pick[1]}` : H.length ? '→ 여러 곳 ' + H.map(x => x[0] + ':' + x[1]).join(' · ') : '→ 이름 있는 카드 없음'; pick ? 0 : H.length ? multi++ : none++;
    if (FIX && pick && f) { src = src || fs.readFileSync(path.join(ROOT, f), 'utf8'); const lit = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), rx = new RegExp(`(\\['${lit(ph)}',\\s*${lit(String(t))},\\s*(['"])${lit(name)}\\2,\\s*'${kind}',\\s*(?:null|'[^']*'),\\s*)${ci}(?:(,\\s*)${sq})?(?=\\s*[,\\]])`), m = src.match(new RegExp(rx, 'g'));
      if (m && m.length === 1) { src = src.replace(rx, `$1${pick[0]}, ${pick[1]}`); fixed++; tag += ' ✔고침'; } else tag += ` (소스에서 ${m ? m.length : 0}곳)`; }
    if (WANT !== 'all' || process.argv.includes('--list')) console.log(`✖ ${d.key} ${ph} ${t}초 「${name}」 지금 ${ci}, ${sq} ${tag}${lazy ? '' : ' (손으로 맞춘 공략)'}`); });
  if (src) fs.writeFileSync(path.join(ROOT, f), src); });
if (WANT === 'all') console.log(Object.entries(per).filter(x => x[1][0]).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' · '));
console.log(`시간표 줄 ${all} · 어긋남 ${bad} (이름 없음 ${none} · 여러 곳에서 고름 ${guess}) · 사람이 맞춘 줄이라 둠 ${kept} · 고침 ${fixed}`); process.exit(bad - fixed ? 1 : 0);
